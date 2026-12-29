#!/usr/bin/env python3
# Entrena les taules del motor (js/motor/taules.js) amb el McGill Billboard: 890 cançons amb el croma ja calculat
# (Chordino) i els acords, els compassos i la tònica anotats per músics. Dades amb llicència CC0.
#
#   git clone --depth 1 https://github.com/boomerr1/The-McGill-Billboard-Project /tmp/billboard
#   python3 tools/entrenament/entrena.py /tmp/billboard            # entrena amb totes i escriu js/motor/taules.js
#   python3 tools/entrenament/entrena.py /tmp/billboard --meitat   # entrena amb la meitat i exporta l'altra per avaluar
#   node tools/entrenament/avalua.js /tmp/harmonia-meitat          # encert amb cançons que no ha vist
#   node tools/entrenament/dubtes.js /tmp/harmonia-meitat          # torna a ajustar els pesos dels dubtes (PES_DUBTE)
#   python3 tools/entrenament/entrena.py /tmp/billboard --altra    # a l'inrevés, a /tmp/harmonia-altra: juntes, les 890 sense haver-les vist
#   python3 tools/entrenament/parts.py /tmp/billboard              # les parts de la cançó (js/motor/taules-parts.js); vegeu aquell fitxer
#
# Què surt de les dades i què està escrit a mà: vegeu «previ», més avall, i tools/entrenament/README.md.
import csv, glob, json, os, re, sys
import numpy as np
from scipy.optimize import minimize

ARREL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
FT = 2048 / 44100          # pas entre frames del croma de Chordino
DEC = 0.17                 # el centre del frame i és a i·FT + 0,186 s; amb 0,17 encaixa millor
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

# ── Lectura del corpus ─────────────────────────────────────
def pc(s):
    v = PC[s[0]]
    for ch in s[1:]: v += 1 if ch == '#' else -1 if ch == 'b' else 0
    return v % 12
def acord(s):              # 0–11 major, 12–23 menor, 24 cap, 25 altres
    if s.startswith('N') or s == 'X': return 24
    r, _, q = s.partition(':'); b = pc(r); q = q.split('/')[0]
    if q == '' or q.startswith(('maj', '7', '9', '11', '13', '6')): return b
    return 12 + b if q.startswith('min') else 25
SEGONA = ('', 'maj', 'maj7', 'maj6', 'maj9')                          # amb la segona al baix són un suspès: Fa/Sol
def classe(s):             # el que aprèn la xarxa: 0–11 major, 12–23 menor, 24–35 suspès (sus4, sus2, 11, Fa/Sol, Re m7/Sol), −1 res de tot això
    if s[0] in 'NX': return -1
    r, _, q = s.partition(':'); q, _, b = q.partition('/'); f = pc(r); q = q.split('(')[0]; menor = q.startswith('min')
    if q in ('sus4', 'sus2', '11'): return 24 + f
    if b == '2' and q in SEGONA: return 24 + (f + 2) % 12
    if b == '4' and menor: return 24 + (f + 5) % 12
    return 12 + f if menor and not q.startswith('minmaj') else f if q in SEGONA + ('7', '9', '13', 'maj11', 'maj13') else -1
INV = {'3': 1, 'b3': 1, '5': 2, 'b5': 2, '#5': 2}
def inversio(s):           # 0 fonamental, 1 tercera, 2 quinta, None una altra nota
    b = s.partition('/')[2]
    return 0 if not b else INV.get(b)
def trets(x, r):           # croma girat perquè la fonamental sigui la columna 0; arrel i norma 1 per meitats
    A = np.sqrt(np.maximum(np.roll(x[:12], -r), 0)); G = np.sqrt(np.maximum(np.roll(x[12:], -r), 0))
    return np.r_[A / (np.linalg.norm(A) + 1e-3), G / (np.linalg.norm(G) + 1e-3)]
def linies(t):             # (temps, tònica, metre, nombre de compassos) de cada línia anotada
    ton = met = None; L = []
    for ln in t.split('\n'):
        ln = ln.strip(); m = re.match(r'# tonic: (\S+)', ln)
        if m: ton = pc(m.group(1)); continue
        m = re.match(r'# metre: (\S+)', ln)
        if m: met = m.group(1); continue
        if not ln or ln[0] == '#': continue
        a = ln.split(None, 1); rest = a[1] if len(a) > 1 else ''; n = 0
        if '|' in rest:
            n = rest[rest.index('|'):rest.rindex('|') + 1].count('|') - 1; m = re.search(r'\|\s*x(\d+)', rest)
            if m: n *= int(m.group(1))
        L.append((float(a[0]), ton, met, n))
    return L
def carrega(R):
    S = []
    idx = {r['id']: r for r in csv.DictReader(open(os.path.join(R, 'billboard-2.0-index.csv')))}
    for d in sorted(glob.glob(os.path.join(R, 'billboard-2.0-chordino', '*'))):
        k = os.path.basename(d); L = linies(open(f'{R}/billboard-2.0-salami_chords/{k}/salami_chords.txt').read())
        lab = [x.split('\t') for x in open(f'{R}/billboard-2.0.1-lab/{k}/full.lab').read().split('\n') if x.strip()]
        brut = lab; lab = [(float(a), float(b), acord(c), classe(c)) for a, b, c in lab]
        c = np.loadtxt(f'{d}/bothchroma.csv', delimiter=',', usecols=range(1, 26), dtype=np.float32)
        c = np.concatenate([np.roll(c[:, 13:25], -3, axis=1), np.roll(c[:, 1:13], -3, axis=1)], axis=1)   # aguts, greus; Do = 0
        I = []                                                        # per al baix: (trets, classe, menor) de cada acord de 0,6 s o més
        for (t0, t1, q, _), (_, _, nom) in zip(lab, brut):
            v = inversio(nom)
            if q < 24 and v is not None and t1 - t0 >= .6:
                i0 = max(0, int((t0 - DEC) / FT)); i1 = min(len(c), int((t1 - DEC) / FT) + 1)
                if i1 - i0 >= 4: I.append((trets(c[i0:i1].mean(0), q % 12), v, q // 12))
        P = []
        for a, b in zip(L, L[1:]):
            for j in range(a[3]):
                t0 = a[0] + j * (b[0] - a[0]) / a[3]; du = (b[0] - a[0]) / a[3]; x, y = map(int, a[2].split('/'))
                n = {(4, 4): 4, (3, 4): 3, (12, 8): 4, (6, 8): 2}.get((x, y), x)
                P += [(t0 + i * du / n, du / n, i, n, -1 if a[1] is None else a[1]) for i in range(n)]
        B = []; X = []
        for t, du, i, n, ton in P:
            millor = (0, 24, -1)
            for a, b, q, cl in lab:
                if b <= t: continue
                if a >= t + du: break
                s = min(b, t + du) - max(a, t)
                if s > millor[0]: millor = (s, q, cl)
            i0 = max(0, min(len(c) - 1, int(np.ceil((t - DEC) / FT)))); i1 = max(i0 + 1, min(len(c), int(np.floor((t + du - DEC) / FT)) + 1))
            X.append(c[i0:i1].mean(0)); B.append((round(t, 3), round(du, 3), i, n, ton, *(millor[1:] if millor[0] > du / 2 else (25, -1))))
        if len(B) > 40: S.append(dict(id=k, titol=idx[str(int(k))]['title'], artista=idx[str(int(k))]['artist'], b=B, X=np.array(X, np.float32), inv=I))
    return S

# ── Pesos del centre: regressió logística lligada per rotació (25 pesos per a major i 25 per a menor) ──
def norma(X):
    A = np.sqrt(np.maximum(X[:, :12], 0)); G = np.sqrt(np.maximum(X[:, 12:], 0))
    return np.concatenate([A / (np.linalg.norm(A, axis=1, keepdims=True) + 1e-3), G / (np.linalg.norm(G, axis=1, keepdims=True) + 1e-3)], axis=1).astype(np.float32)
GIR = np.array([[(f + r) % 12 for f in range(12)] + [12 + (f + r) % 12 for f in range(12)] for r in range(12)])
def ajusta(F, y, l2, it):
    n = len(y); R = np.concatenate([F[:, GIR], np.ones((n, 12, 1), np.float32)], axis=2).reshape(-1, 25); P0 = np.zeros((n, 24), np.float32); P0[np.arange(n), y] = 1
    def f(w):
        s = (R @ w.reshape(2, 25).astype(np.float32).T).reshape(n, 12, 2).transpose(0, 2, 1).reshape(n, 24); m = s.max(1, keepdims=True); e = np.exp(s - m); z = e.sum(1, keepdims=True)
        g = (e / z - P0).reshape(n, 2, 12).transpose(0, 2, 1).reshape(-1, 2)
        return float(-(s[np.arange(n), y] - m[:, 0] - np.log(z[:, 0])).mean()) + l2 * float((w ** 2).sum()), ((R.T @ g).T / n).ravel().astype(np.float64) + 2 * l2 * w
    return minimize(f, np.zeros(50), jac=True, method='L-BFGS-B', options=dict(maxiter=it)).x.reshape(2, 25)
def mode(b):               # major o menor segons quina tríada de tònica dura més
    M = sum(x[1] for x in b if x[4] >= 0 and x[5] == x[4]); m = sum(x[1] for x in b if x[4] >= 0 and x[5] == x[4] + 12)
    return (0 if M >= m else 1), M + m
def pesos(S):
    ce = []; yc = []
    for s in S:
        F = norma(s['X']); b = s['b']; mo, w = mode(b)
        if w < 8: continue
        for t in range(8, len(b) - 8, 6):
            ton = b[t][4]
            if ton >= 0 and b[t - 8][4] == ton and b[t + 7][4] == ton: ce.append(F[t - 8:t + 9].mean(0)); yc.append(ton + 12 * mo)
    ce = np.array(ce, np.float32); yc = np.array(yc)
    def sg(E): E = E.copy(); E[:, 12:] = 0; return E                      # el joc de pesos per a gravacions sense greus
    return dict(centre=ajusta(ce, yc, 3e-4, 100), centreSG=ajusta(sg(ce), yc, 3e-4, 100), xarxa=xarxa(S))

# ── Acords: una xarxa petita que mira la pulsació i la mitjana de la cançó des de cada fonamental (24 + 24 entrades girades → NEURONES → major, menor,
# suspès) i softmax dels 36. Descens per gradient (Adam) amb dificultats afegides, perquè el croma d'una gravació no és el de Chordino:
#   EQ        guanys a l'atzar a cada nota, a cada mostra
#   EQ_CANÇO  guanys que duren tota la cançó: els mateixos a la pulsació i a la mitjana. Així aprèn a comparar-les
#   PARASITA  a la meitat de les cançons, una nota que hi és sempre, sobretot al baix: el bombo en un altaveu que ressona
#   SENSE     mostres sense greus, perquè serveixi quan un altaveu petit no en fa
#   SOLA      mostres sense la mitjana de la cançó: el motor la mira de les dues maneres (PES_CONTEXT, a descodifica.js)
NEURONES, VOLTES, LOT, EQ, EQ_CANÇO, PARASITA, SENSE, SOLA, L2 = 96, 60, 1024, .3, .3, .5, .2, .5, 1e-3
GIR2 = np.concatenate([GIR, 24 + GIR], axis=1)
def xarxa(S):
    hi = [np.array([b[6] >= 0 for b in s['b']]) for s in S]; Z = [s['X'] / (s['X'][:, :12].sum(1, keepdims=True) + 1e-6) for s in S]
    X = np.concatenate([z[h] for z, h in zip(Z, hi)]); M = np.stack([z.mean(0) for z in Z]); de = np.repeat(np.arange(len(S)), [h.sum() for h in hi]); y = np.array([b[6] for s in S for b in s['b'] if b[6] >= 0])
    r = np.random.default_rng(0); n = len(X); I = np.eye(36, dtype=np.float32); d, h = 48, NEURONES
    P = [r.normal(0, 1.5 / np.sqrt(d), (d, h)).astype(np.float32), np.zeros(h, np.float32), r.normal(0, .1, (h, 3)).astype(np.float32), np.array([0, 0, -1.5], np.float32)]
    m = [np.zeros_like(x) for x in P]; v = [np.zeros_like(x) for x in P]; t = 0
    for e in range(VOLTES):
        o = r.permutation(n); pas = 1e-3 * (1 + np.cos(np.pi * e / VOLTES)) + 2e-5
        gc = np.exp(r.normal(0, EQ_CANÇO, (len(S), 24))).astype(np.float32); pn = r.integers(0, 12, len(S)); pf = np.where(r.random(len(S)) < .5, r.uniform(0, PARASITA, len(S)), 0).astype(np.float32)
        for i in range(0, n - LOT + 1, LOT):
            j = o[i:i + LOT]; s = de[j]; A = X[j] * gc[s]; C = M[s] * gc[s]; k = np.arange(LOT); p = pn[s]; f = pf[s] * r.uniform(.4, 1.3, LOT).astype(np.float32)
            A[k, 12 + p] += f * A[:, 12:].max(1); A[k, p] += .5 * f * A[:, :12].max(1); C[k, 12 + p] += .85 * pf[s] * C[:, 12:].max(1); C[k, p] += .43 * pf[s] * C[:, :12].max(1)
            F = np.concatenate([norma(A * np.exp(r.normal(0, EQ, (LOT, 24))).astype(np.float32)), norma(C)], axis=1); g = r.random(LOT) < SENSE; F[g, 12:24] = 0; F[g, 36:] = 0; F[r.random(LOT) < SOLA, 24:] = 0
            R = F[:, GIR2].reshape(-1, d); H = np.maximum(R @ P[0] + P[1], 0); q = (H @ P[2] + P[3]).reshape(LOT, 12, 3).transpose(0, 2, 1).reshape(LOT, 36)
            q = np.exp(q - q.max(1, keepdims=True)); q /= q.sum(1, keepdims=True); g = ((q - I[y[j]]) / LOT).reshape(LOT, 3, 12).transpose(0, 2, 1).reshape(-1, 3).astype(np.float32); gh = (g @ P[2].T) * (H > 0)
            t += 1
            for k, G in enumerate([R.T @ gh, gh.sum(0), H.T @ g, g.sum(0)]):
                m[k] = .9 * m[k] + .1 * G; v[k] = .999 * v[k] + .001 * G ** 2
                P[k] -= (pas * (m[k] / (1 - .9 ** t) / (np.sqrt(v[k] / (1 - .999 ** t)) + 1e-8) + (L2 * P[k] if k in (0, 2) else 0))).astype(np.float32)
    return dict(w=P[0], b=P[1], v=P[2], c=P[3])

# ── Baix: fonamental, tercera o quinta. Regressió logística de 3 classes: 24 trets, els mateixos × menor, constant i menor ──
def files(I): X = np.array([i[0] for i in I]); m = np.array([i[2] for i in I]); return np.c_[X, X * m[:, None], np.ones(len(X)), m], np.array([i[1] for i in I])
def pesosBaix(S):
    Z, y = files([i for s in S for i in s['inv']]); Y = np.eye(3)[y]
    def f(w):
        q = Z @ w.reshape(3, -1).T; q -= q.max(1, keepdims=True); p = np.exp(q); p /= p.sum(1, keepdims=True)
        return -np.log((p * Y).sum(1) + 1e-12).mean() + 1e-4 * (w @ w), ((p - Y).T @ Z / len(y)).ravel() + 2e-4 * w
    return minimize(f, np.zeros(3 * Z.shape[1]), jac=True, method='L-BFGS-B', options=dict(maxiter=200)).x.reshape(3, -1)
def provaBaix(W, S, llindar=.3):
    Z, y = files([i for s in S for i in s['inv']]); q = Z @ W.T; p = np.exp(q - q.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); d = np.where(p[:, 1:].max(1) > llindar, 1 + p[:, 1:].argmax(1), 0)
    print(f'baix: proposa una inversió al {100 * (d > 0).mean():.1f} % dels acords, i encerta el {100 * (d[d > 0] == y[d > 0]).mean():.0f} %; troba el {100 * (d[y > 0] == y[y > 0]).mean():.0f} % de les que hi ha')

# ── Graus: el que es compta al corpus i el que s'hi posa a mà ───────────────
RN = ['I', 'bII', 'II', 'bIII', 'III', 'IV', '#IV', 'V', 'bVI', 'VI', 'bVII', 'VII']
def g(s): n = s.rstrip('m'); return RN.index(n) + (12 if s.endswith('m') else 0)
# Pes de cada grau en el pop-soul d'ara, per temps («m» = acord menor). Els graus menors van comptats des de la tònica menor.
MA = {'I': 28, 'IV': 21, 'V': 18, 'VIm': 15, 'IIm': 7, 'IIIm': 4, 'bVII': 2.2, 'II': 1, 'III': 1, 'IVm': 1, 'VI': .6, 'bVI': .6, 'bIII': .5, 'Vm': .7, 'VII': .25, 'Im': .4, 'bII': .15}
MI = {'Im': 31, 'bVI': 18, 'bVII': 14, 'bIII': 10, 'IVm': 9, 'V': 5, 'Vm': 5, 'IV': 3, 'I': .8, 'II': .4, 'bII': .6, 'IIm': .6, 'VIm': .2, 'bVIIm': .15}
# Canvis que la teoria reforça: (de, a, factor)
RA = [('V', 'I', 2), ('V', 'VIm', 1.6), ('IIm', 'V', 2.5), ('IIm', 'I', .5), ('II', 'V', 5), ('III', 'VIm', 5), ('VI', 'IIm', 9), ('VII', 'IIIm', 12), ('IVm', 'I', 2.5), ('IV', 'IVm', 4), ('IV', 'V', 1.5), ('bVII', 'IV', 2), ('bVI', 'bVII', 14), ('bVII', 'I', 1.5), ('IIIm', 'VIm', 2), ('IIIm', 'IV', 1.8), ('I', 'V', 1.2), ('VIm', 'IV', 1.4)]
RI = [('V', 'Im', 2), ('V', 'bVI', 1.6), ('bVII', 'Im', 1.4), ('bVII', 'bIII', 2), ('bVI', 'bVII', 1.8), ('bIII', 'bVII', 1.6), ('IVm', 'V', 2), ('IVm', 'Im', 1.3), ('II', 'V', 6), ('I', 'IVm', 6), ('bVI', 'V', 1.6)]
# Primer acord d'una estrofa o d'una tornada
PR = [{'I': 52, 'IV': 17, 'VIm': 14, 'V': 6, 'IIm': 6, 'IIIm': 2}, {'Im': 64, 'bVI': 17, 'IVm': 6, 'bIII': 3, 'bVII': 3, 'V': 1}]
PES_CORPUS = 0.6           # 1: només el corpus (1958–1991); 0: només el que hi ha escrit aquí
def graus(S):
    fc = np.zeros((2, 24)); tc = np.zeros((2, 24, 24)); fp = np.full((2, 24), .02); tp = np.zeros((2, 24, 24)); pr = np.full((2, 24), .3)
    for s in S:
        mo, w = mode(s['b']); ant = None
        if not w: continue
        for x in s['b']:
            if x[4] < 0 or x[5] >= 24: ant = None; continue
            d = (x[5] % 12 - x[4]) % 12 + (12 if x[5] >= 12 else 0); fc[mo, d] += 1
            if ant is not None and ant != d: tc[mo, ant, d] += 1
            ant = d
    for m, (D, R) in enumerate([(MA, RA), (MI, RI)]):
        for k, x in D.items(): fp[m, g(k)] = x
        F = np.ones((24, 24))
        for a, b, x in R: F[g(a), g(b)] = x
        for a in range(24): q = fp[m] * F[a]; q[a] = 0; tp[m, a] = q / q.sum() * fp[m, a]
        fp[m] /= fp[m].sum(); tp[m] /= tp[m].sum()
        for k, x in PR[m].items(): pr[m, g(k)] = x
    l = PES_CORPUS; fr = (1 - l) * fp + l * fc / fc.sum(1, keepdims=True); tr = ((1 - l) * tp + l * tc / tc.sum((1, 2), keepdims=True)) * 20000; pis = 2e-4
    T = np.zeros((2, 24, 24))
    for m in range(2):
        for a in range(24): q = fr[m].copy(); q[a] = 0; q /= q.sum(); x = tr[m, a] + 30 * q; x[a] = 0; T[m, a] = np.log(x / x.sum() * (1 - 24 * pis) + pis)
    return dict(ini=np.log(fr / fr.sum(1, keepdims=True) * (1 - 24 * pis) + pis), primer=np.log(pr / pr.sum(1, keepdims=True)), tr=T)

def arrodoneix(x, d):
    if isinstance(x, dict): return {k: arrodoneix(v, 3 if k == 'xarxa' else d) for k, v in x.items()}
    return (np.round(np.asarray(x, float), d) + 0.0).tolist()
def main():
    S = carrega(sys.argv[1]); print(len(S), 'cançons')
    if '--meitat' in sys.argv or '--altra' in sys.argv:                   # entrena amb una meitat i exporta l'altra
        k = 1 if '--altra' in sys.argv else 0; E, P = S[k::2], S[1 - k::2]; T = pesos(E); T['baix'] = pesosBaix(E); provaBaix(T['baix'], P); T['graus'] = graus(E); d = '/tmp/harmonia-' + ('altra' if k else 'meitat'); os.makedirs(d, exist_ok=True); off = 0; M = []
        json.dump(arrodoneix(T, 2), open(d + '/taules.json', 'w'))
        for s in P: M.append(dict(titol=s['titol'], artista=s['artista'], id=s['id'], off=off, b=s['b'])); off += len(s['b'])
        np.concatenate([s['X'] for s in P]).tofile(d + '/croma.f32'); json.dump(M, open(d + '/cancons.json', 'w')); print('exportades', len(P), 'cançons a', d); return
    T = pesos(S); T['baix'] = pesosBaix(S); T['graus'] = graus(S); T = arrodoneix(T, 2)
    cap = '// GENERAT per tools/entrenament/entrena.py: no l\'editis a mà.\n// centre: [major, menor] × (12 pesos d\'aguts, 12 de greus, 1 constant), des de la tònica. SG: sense greus.\n// xarxa: acords. w[entrada][neurona], b[neurona], v[neurona][major, menor, suspès], c[major, menor, suspès]; 48 entrades des de la fonamental: 12 d\'aguts i 12 de greus de la pulsació, i els mateixos de la mitjana de la cançó.\n// baix: [fonamental, tercera, quinta] × (24 trets, 24 trets si és menor, constant, menor).\n// graus (logaritmes de probabilitat): ini[mode][grau], primer[mode][grau], tr[mode][de][a]; grau = semitons des de la tònica + 12·(acord menor).\n'
    js = cap + '(function (arrel) {\n  var TAULES = ' + json.dumps(T, separators=(',', ':')).replace('"graus"', '\n"graus"').replace('"baix"', '\n"baix"').replace('"xarxa"', '\n"xarxa"').replace('"tr"', '\n"tr"').replace(']],"', ']],\n"') + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = TAULES;\n  else (arrel.HARMONIA = arrel.HARMONIA || {}).taules = TAULES;\n})(typeof self !== \'undefined\' ? self : this);\n'
    open(os.path.join(ARREL, 'js', 'motor', 'taules.js'), 'w').write(js); print('escrit js/motor/taules.js', len(js), 'caràcters')
if __name__ == '__main__': main()
