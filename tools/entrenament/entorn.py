#!/usr/bin/env python3
# Entrena la xarxa que escolta l'entorn de cada pulsació (js/motor/entorn.js) amb les 890 cançons del McGill Billboard i les 909 que fa fabrica.py.
# Necessita PyTorch (n'hi ha prou amb el processador: mitja hora amb totes les cançons). Abans calen les dues meitats exportades per entrena.py (--meitat i
# --altra) i /tmp/harmonia-fabricades; sense aquesta carpeta, entrena només amb Billboard i ho diu.
#
#   python3 tools/entrenament/entorn.py --meitat     # entrena amb les cançons de /tmp/harmonia-altra i desa els pesos a /tmp/harmonia-meitat/taules.json («entorn»)
#   python3 tools/entrenament/entorn.py --altra      # a l'inrevés. Juntes, les 890 sense haver-les vist
#   python3 tools/entrenament/entorn.py              # entrena amb totes i escriu js/motor/taules-entorn.js
#
# Què mira i per què: capçalera de js/motor/entorn.js. Les dificultats que s'hi afegeixen són les d'entrena.py (guanys a l'atzar, una nota paràsita, sense greus,
# sense la mitjana de la cançó), perquè el croma de Billboard és d'estudi i el que arriba a la pàgina ha passat per un altaveu. I una de cada quatre vegades no
# sap a quin temps del compàs cau cada pulsació, i una de cada dotze li ho diuen malament, perquè el motor també s'hi equivoca.
import json, os, sys, time
import numpy as np
import torch, torch.nn as nn, torch.nn.functional as F

ARREL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); MODE = next((a[2:] for a in sys.argv[1:] if a in ('--meitat', '--altra')), 'tot')
H, FORATS, VOLTES, LOT, FINESTRA = 64, (1, 2, 4, 8), 16, 16, 64            # neurones · distàncies de cada convolució · passades · trossos per pas · pulsacions per tros
CURT, MITJANA_MOBIL = .25, .998                                            # una pulsació pesa (durada del seu acord)^−CURT: els acords curts compten més · els pesos finals són una mitjana mòbil
CANVI, FABRICADES = .5, .7                                                 # pes de la sortida que diu on canvia l'acord · pes d'una cançó fabricada al costat d'una de Billboard
LLINDAR, DIAGONAL = .45, 4                                                 # quan dos llocs s'assemblen: els mateixos valors que a entorn.js
torch.manual_seed(0); r = np.random.default_rng(0); G = np.array([[(f + q) % 12 + 12 * h for h in range(2) for f in range(12)] for q in range(12)]); GIR = torch.tensor(np.concatenate([G, 24 + G, 48 + G], 1)); E = 78

# ── Dades: croma, classe (0–11 major, 12–23 menor, 24–35 suspès, −1 res), acord i durada de cada pulsació, si l'acord hi canvia (c), a quin temps del compàs cau
# (k, de n), i el pes de cada cosa. De les fabricades, fora les que el motor .17 no entenia (nota): la partitura i els acords escrits no quadren ──
def carrega(d):
    M = json.load(open(f'/tmp/harmonia-{d}/cancons.json')); X = np.fromfile(f'/tmp/harmonia-{d}/croma.f32', np.float32).reshape(-1, 24); S = []; pes = FABRICADES if d == 'fabricades' else 1.
    for s in M:
        if s.get('nota', 1) < .5 or len(s['b']) <= 32: continue
        b = s['b']; y = np.array([p[6] for p in b]); w = np.ones(len(y), np.float32); i = 0
        while i < len(y):
            j = i + 1
            while j < len(y) and y[j] == y[i]: j += 1
            w[i:j] = min(j - i, 8) ** -CURT; i = j
        x = X[s['off']:s['off'] + len(b)]; q = np.array([p[5] for p in b]); c = np.concatenate([[0], (q[1:] != q[:-1]).astype(np.float32)]); v = np.concatenate([[0], ((q[1:] < 24) & (q[:-1] < 24)).astype(np.float32)])
        S.append(dict(z=x / (x[:, :12].sum(1, keepdims=True) + 1e-6), y=y, w=w * (y >= 0) * pes, q=q, du=np.array([p[1] for p in b]), c=c, cw=v * pes, k=np.array([p[2] for p in b]), n=np.array([p[3] for p in b])))
    return S
def norma(X):
    A = np.sqrt(np.maximum(X[..., :12], 0)); B = np.sqrt(np.maximum(X[..., 12:], 0))
    return np.concatenate([A / (np.linalg.norm(A, axis=-1, keepdims=True) + 1e-3), B / (np.linalg.norm(B, axis=-1, keepdims=True) + 1e-3)], -1).astype(np.float32)
def semblants(z):                                                          # la mitjana de cada pulsació i dels llocs que s'hi assemblen, i log2 de quants són (entorn.js)
    f = norma(z); f = f - f.mean(0); f /= np.sqrt((f ** 2).sum(1, keepdims=True)) + 1e-6; c = f @ f.T; T = len(c); d = np.zeros((T, T), np.float32); n = np.zeros((T, T), np.float32)
    for j in range(-DIAGONAL, DIAGONAL + 1):
        a, b = max(0, -j), min(T, T - j)
        if b > a: d[a:b, a:b] += c[a + j:b + j, a + j:b + j]; n[a:b, a:b] += 1
    w = np.maximum((d / n - LLINDAR) / (1 - LLINDAR), 0); i = np.arange(T); w[np.abs(i[:, None] - i) <= DIAGONAL] = 0; w[i, i] = 1; q = w.sum(1, keepdims=True); return np.concatenate([w @ z / q, np.log2(q) / 3], 1).astype(np.float32)
def posicio(k, n):                                                         # cinc entrades: el temps del compàs (4) i si el compàs és de 3
    P = np.zeros((len(k), 5), np.float32); P[np.arange(len(k)), np.minimum(k, 3)] = 1; P[:, 4] = n == 3; return P
def aTrossos(z): n = int(r.integers(80, 240)); return np.concatenate([semblants(z[i:i + n]) for i in range(0, len(z), n)])       # com si s'hagués gravat un minut o dos

class Xarxa(nn.Module):
    def __init__(s): super().__init__(); s.a = nn.Linear(E, H); s.c = nn.ModuleList([nn.Conv1d(H, H, 3, padding=k, dilation=k) for k in FORATS]); s.m = nn.ModuleList([nn.Conv1d(H, H, 1) for _ in FORATS]); s.d = nn.Dropout(.1); s.o = nn.Linear(H, 3); s.u = nn.Linear(2 * H, 32); s.v = nn.Linear(32, 1)
    def forward(s, x):                                                     # lot × temps × E → lot × temps × 36, vist des de cada una de les 12 fonamentals, i lot × temps: si l'acord canvia
        B, T, _ = x.shape; y = F.relu(s.a(torch.cat([x[:, :, GIR], x[:, :, None, 72:].expand(B, T, 12, E - 72)], 3).permute(0, 2, 1, 3).reshape(B * 12, T, E))).transpose(1, 2)
        for c, m in zip(s.c, s.m): y = y + s.d(m(F.relu(c(y))))
        y = y.transpose(1, 2); t = y.reshape(B, 12, T, H); return s.o(y).view(B, 12, T, 3).permute(0, 2, 3, 1).reshape(B, T, 36), s.v(F.relu(s.u(torch.cat([t.mean(1), t.amax(1)], -1)))).squeeze(-1)

def prova(m, P):                                                           # encert per pulsació, sense gramàtica: només per veure com va
    m.eval(); e = []
    with torch.no_grad():
        for s in P:
            R = semblants(s['z']); x = np.concatenate([norma(s['z']), np.repeat(norma(s['z'].mean(0))[None], len(R), 0), norma(R[:, :24]), R[:, 24:], posicio(s['k'], s['n'])], 1); y = x.copy(); y[:, 24:48] = 0; a, b = (torch.log_softmax(m(torch.tensor(v[None]))[0][0], -1).numpy() for v in (x, y)); p = np.exp(.25 * a + .75 * b)
            p = np.concatenate([p[:, :12] + .61 * p[:, 24:], p[:, 12:24]], 1); v = s['q'] < 24
            if v.any(): e.append(((p.argmax(1) == s['q']) * s['du'])[v].sum() / s['du'][v].sum())
    m.train(); return 100 * np.mean(e)

def entrena(S):
    MI = [s['z'].mean(0) for s in S]; SE = [semblants(s['z']) for s in S]; ST = [aTrossos(s['z']) for s in S]; n = len(S); m = Xarxa(); L = FINESTRA; opt = torch.optim.AdamW(m.parameters(), 2e-3, weight_decay=1e-3)
    fin = [(i, t) for i, s in enumerate(S) for t in range(0, max(1, len(s['y']) - L // 2), L)]; ritme = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, total_steps=VOLTES * (len(fin) // LOT), pct_start=.2); gros = [p.detach().clone() for p in m.parameters()]; pas = 0; t0 = time.time()
    for e in range(VOLTES):
        r.shuffle(fin); gc = np.exp(r.normal(0, .3, (n, 24))).astype(np.float32); pn = r.integers(0, 12, n); pf = np.where(r.random(n) < .5, r.uniform(0, .5, n), 0).astype(np.float32); err = 0
        for i in range(0, len(fin) - LOT + 1, LOT):
            X = np.zeros((LOT, L, E), np.float32); Y = np.zeros((LOT, L), np.int64); W, K, KW = np.zeros((3, LOT, L), np.float32)
            for j, (s, t) in enumerate(fin[i:i + LOT]):
                z = S[s]['z']; t = max(0, min(len(z) - L, t + r.integers(-L // 2, L // 2))); Q = (SE if r.random() < .5 else ST)[s][t:t + L]; A = z[t:t + L] * gc[s]; C = MI[s] * gc[s]; R = Q[:, :24] * gc[s]; f = pf[s] * r.uniform(.4, 1.3, len(A)).astype(np.float32); p = pn[s]
                A[:, 12 + p] += f * A[:, 12:].max(1); A[:, p] += .5 * f * A[:, :12].max(1); C[12 + p] += .85 * pf[s] * C[12:].max(); C[p] += .43 * pf[s] * C[:12].max(); R[:, 12 + p] += .85 * pf[s] * R[:, 12:].max(1); R[:, p] += .43 * pf[s] * R[:, :12].max(1)
                A = norma(A * np.exp(r.normal(0, .3, A.shape)).astype(np.float32)); C = norma(C); R = norma(R * np.exp(r.normal(0, .1, R.shape)).astype(np.float32))
                if r.random() < .2: A[:, 12:] = 0; C[12:] = 0; R[:, 12:] = 0
                if r.random() < .5: C[:] = 0
                k = len(A); X[j, :k, :24] = A; X[j, :k, 24:48] = C; X[j, :k, 48:72] = R; X[j, :k, 72] = Q[:, 24]; Y[j, :k] = np.maximum(S[s]['y'][t:t + L], 0); W[j, :k] = S[s]['w'][t:t + L]; K[j, :k] = S[s]['c'][t:t + L]; KW[j, :k] = S[s]['cw'][t:t + L]; KW[j, 0] = 0
                if r.random() < .75: b, v = S[s]['k'][t:t + L], S[s]['n'][t:t + L]; X[j, :k, 73:] = posicio((b + (r.integers(1, 4) if r.random() < .08 else 0)) % np.maximum(v, 1), v)
            p, q = m(torch.tensor(X)); w = torch.tensor(W).view(-1); v = torch.tensor(KW); l = (F.cross_entropy(p.view(-1, 36), torch.tensor(Y).view(-1), reduction='none') * w).sum() / w.sum() + CANVI * (F.binary_cross_entropy_with_logits(q, torch.tensor(K), reduction='none') * v).sum() / v.sum(); opt.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(m.parameters(), 1.); opt.step(); ritme.step(); pas += 1; err += l.item()
            for g, q in zip(gros, m.parameters()): g.lerp_(q.detach(), 1 - min(MITJANA_MOBIL, pas / (pas + 9)))
        print(f'volta {e + 1} de {VOLTES}: error {err / (len(fin) // LOT):.3f}, {time.time() - t0:.0f} s', flush=True)
    for g, q in zip(gros, m.parameters()): q.data.copy_(g)
    return m

# ── Els pesos en text, 12 bits cadascun: el valor més gran de cada capa i dues lletres per pes ──
B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def text(m):
    W = {}
    for k, v in m.state_dict().items(): v = v.numpy().ravel(); e = float(np.abs(v).max()) + 1e-9; q = np.round(v / e * 2047).astype(int) + 2048; W[k] = [float(f'{e:.6g}'), ''.join(B64[x >> 6] + B64[x & 63] for x in q)]
    return dict(h=H, K=list(FORATS), w=W)
def main():
    altra = {'meitat': 'altra', 'altra': 'meitat'}.get(MODE); fab = carrega('fabricades') if os.path.exists('/tmp/harmonia-fabricades/cancons.json') else []; print(len(fab), 'cançons fabricades' if fab else 'cançons fabricades: només Billboard', flush=True)
    m = entrena((carrega(altra) if altra else carrega('meitat') + carrega('altra')) + fab); N = text(m)
    if altra:
        f = f'/tmp/harmonia-{MODE}/taules.json'; T = json.load(open(f)); T['entorn'] = N; json.dump(T, open(f, 'w')); print(f'{MODE}: encert per pulsació, sense gramàtica i amb cançons no vistes, {prova(m, carrega(MODE)):.2f} %'); return
    cap = '// GENERAT per tools/entrenament/entorn.py: no l\'editis a mà. Els pesos de js/motor/entorn.js: 12 bits cadascun, en dues lletres; davant, el valor més gran de la capa.\n'
    js = cap + '(function (arrel) {\n  var N = ' + json.dumps(N, separators=(',', ':')).replace('],"', '],\n"') + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = N;\n  else arrel.HARMONIA.taules.entorn = N;\n})(typeof self !== \'undefined\' ? self : this);\n'
    open(os.path.join(ARREL, 'js', 'motor', 'taules-entorn.js'), 'w').write(js); print('escrit js/motor/taules-entorn.js', len(js), 'caràcters')
if __name__ == '__main__': main()
