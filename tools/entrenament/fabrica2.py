#!/usr/bin/env python3
# La segona orquestra de fabrica.py, feta per als acords que es confonen. Les mateixes 909 cançons de POP909, i ara:
#   · una de cada cinc pulsacions no té la fonamental al baix (inversions que fan caminar el baix, i pedals a la tònica o a la dominant): a Billboard, una de cada dotze
#   · l'acompanyament escrit de POP909 només hi és a 4 de cada 10 cançons. A la resta, instruments que rasguegen, arpegien o fan coixí, i de vegades callen la fonamental
#     o la quinta; guitarres amb distorsió que només fan la fonamental i la quinta; i acords amb setena, sexta o novena
#   · a 7 de cada 10 hi canta una veu: harmònics, vibrat, portaments, formants que canvien a cada síl·laba, i de vegades una segona veu
#   · alguns canvis d'acord cauen mig temps abans, i la meitat de les cançons estan una mica desafinades
# Es fa servir igual, a la mateixa carpeta que fabrica.py (vegeu-ne la capçalera), i al final node R/tools/entrenament/fabrica.js . /tmp/harmonia-fabricades2
#   python3 R/tools/entrenament/fabrica2.py . 0/2 & python3 R/tools/entrenament/fabrica2.py . 1/2
import json, os, random, subprocess, sys
import numpy as np, openpyxl
from scipy.fft import next_fast_len
import fabrica as F1
from fabrica import ARREL, FS, MAX, POP, SO, altaveu, baix, bateria, desa, obre, pistes, quan, trams

F1.NOTES.update({'add9': (0, 4, 7, 2), 'maj9': (0, 4, 7, 11, 2), '9': (0, 4, 7, 10, 2), '13': (0, 4, 7, 10, 9), '11': (0, 7, 10, 2, 5), '7sus4': (0, 5, 7, 10), 'min9': (0, 3, 7, 10, 2), 'min11': (0, 3, 7, 10, 5), 'madd9': (0, 3, 7, 2)}); NOTES = F1.NOTES
MAJ, MIN, SUS = {'maj', 'maj7', 'maj6', '7', 'add9', 'maj9', '9', '13'}, {'min', 'min7', 'min6', 'min9', 'min11', 'madd9'}, {'sus2', 'sus4', '7sus4', '11'}
def classe(a):                                                             # com a fabrica.py
    if not a: return -1
    f, q, b = a; return 24 + f if q in SUS else 24 + (f + 2) % 12 if q in MAJ and b == 2 else 24 + (f + 5) % 12 if q in MIN and b == 5 else f if q in MAJ else 12 + f if q in MIN else -1
def tria(g, P):                                                            # una de les claus de P, amb la probabilitat que diu cada valor
    s = g.random() * sum(P.values())
    for k, p in P.items():
        s -= p
        if s <= 0: return k
    return k

# ── Els acords: colors, inversions i pedals. Els mateixos llocs de la cançó hi fan sempre el mateix, com en una de debò ──
COLOR = {'maj': {'maj7': 3, 'add9': 3, 'maj6': 1, 'maj9': 1}, 'min': {'min7': 5, 'min9': 2, 'min11': 1, 'madd9': 1}, 'min7': {'min9': 4, 'min11': 2}, 'maj7': {'maj9': 4}, '7': {'9': 4, '13': 1, '7sus4': 2, '11': 1}}
def rearmonitza(g, A, k0, n, lliure):
    L = len(A); R = []; i = 0                                              # lliure: si no hi ha l'acompanyament escrit, que ja diu quin acord és
    while i < L:
        j = i + 1
        while j < L and A[j] == A[i]: j += 1
        R.append([i, j, A[i]]); i = j
    color, inv = g.choice([0, 0, .4, .8]), g.choice([0, 0, .5, 1]); C = {}; V = {}; S = {}; dolc = g.random() < .35 and lliure; O = []; canviat = np.zeros(L, bool)
    for r in R:                                                            # colors: cada acord, sempre el mateix
        if r[2]:
            f, q, b = r[2]
            if (f, q) not in C: C[f, q] = tria(g, {k: v for k, v in COLOR[q].items() if lliure or k not in SUS}) if q in COLOR and g.random() < color else q
            r[2] = (f, C[f, q], b)
    pb = None
    for z, (i, j, a) in enumerate(R):                                      # inversions: millor si el baix es mou de costat
        ve = next((R[u][2] for u in range(z + 1, len(R)) if R[u][2]), None); va = next((R[u][2] for u in range(z - 1, -1, -1) if R[u][2]), None)
        if not a: O.append((i, j, None)); continue
        f, q, b = a; k = (va, a, ve)
        if k not in V:
            P = {0: 1.}; X = NOTES[q]; P[X[1]] = .22 * inv; P[X[2]] = .13 * inv
            if len(X) > 3 and X[3] in (10, 11): P[X[3]] = .08 * inv
            if q in MAJ and lliure: P[2] = .05 * inv
            for c in P:
                p = (f + c) % 12
                for o, s in ((pb, 1.6 if c == 0 else 2.5), (ve and (ve[0] + ve[2]) % 12, 1.6 if c == 0 else 2.5)):
                    if o is not None and min((p - o) % 12, (o - p) % 12) in (1, 2): P[c] *= s
            V[k] = b if b and g.random() < .7 else tria(g, P)
        O.append((i, j, (f, q, V[k]))); pb = (f + V[k]) % 12; canviat[i:j] |= V[k] != b
    if g.random() < .18:                                                   # pedal: uns quants compassos amb el baix quiet a la tònica o a la dominant (l'arrel més llarga, o la seva quinta)
        T = np.zeros(12)
        for i, j, a in O:
            if a: T[a[0]] += j - i
        p = (int(T.argmax()) + g.choice([0, 0, 7])) % 12
        for _ in range(g.randint(1, 3)):
            u = k0 + n * 4 * g.randrange(max(1, (L - k0) // (4 * n))); v = u + n * g.choice([4, 8])
            O = [(i, j, (a[0], a[1], (p - a[0]) % 12) if a and i >= u and j <= v and (p - a[0]) % 12 in (0, 2, 3, 4, 5, 7, 9, 10, 11) else a) for i, j, a in O]; canviat[u:v] = True
    B = [None] * L
    for i, j, a in O:
        B[i:j] = [a] * (j - i)
        if dolc and a and a[1] in ('maj', '7', 'add9') and j - i >= 4 and g.random() < .3: B[i:i + (j - i) // 2] = [(a[0], 'sus4' if a[1] != '7' else '7sus4', a[2] if a[2] in (0, 7) else 0)] * ((j - i) // 2)     # sus4 que resol
    return B, canviat
def acompanya(g, A, t, k0, n, power):
    com = g.choice(['llarg', 'llarg', 'negres', 'corxeres', 'contratemps', 'arpegi', 'rasgueig', 'rasgueig', 'sincopa']); v = g.randint(55, 98); terra = g.choice([45, 48, 52, 55, 60]); E = []; veu = 'power' if power else g.choice(['tancat', 'tancat', 'obert', 'sense fonamental', 'sense fonamental', 'sense quinta', 'dues mans'])
    RA = {4: ['x.x.xxx.', 'x..xx.x.', 'x.xxx.xx', 'xx.xx.xx', 'x...x.x.'], 3: ['x.x.x.', 'x..xx.', 'x.xxxx']}[n]; ra = g.choice(RA)
    for i, j in trams(A, t, k0, n):
        f, q, b = A[i]; X = list(NOTES[q])
        if veu == 'power': X = [0, 7]
        elif veu == 'sense fonamental' and (len(X) > 3 or b == 0): X = X[1:]
        elif veu == 'sense quinta' and len(X) > 3: X = [x for x in X if x != 7]
        N = sorted({terra + (f + x - terra) % 12 for x in X})
        if veu == 'power': N = [terra + (f - terra) % 12]; N = [N[0], N[0] + 7] + ([N[0] + 12] if g.random() < .6 else [])
        elif veu == 'obert' and len(N) > 2: N[1] += 12; N.sort()
        elif veu == 'dues mans': N = [36 + (f + b) % 12 + (12 if g.random() < .5 else 0)] + N
        elif g.random() < .3: N = N + [N[0] + 12]
        p0 = t[i + 1] - t[i]
        if com == 'llarg': E += [(t[i] + .006 * m, t[j] - t[i], x, v) for m, x in enumerate(N)]; continue
        if com == 'rasgueig':
            for k in range(2 * i, 2 * j):
                if ra[(k - 2 * k0) % (2 * n)] == 'x' or k == 2 * i: E += [(quan(t, k / 2) + .009 * m, .55 * p0, x, v - g.randint(0, 14)) for m, x in enumerate(N if k % 2 == 0 else N[::-1])]
            continue
        if com == 'sincopa': E += [(quan(t, i + x) + .006 * m, .7 * p0, y, v - g.randint(0, 8)) for x in (0, 1.5, 3) if x < j - i for m, y in enumerate(N)]; continue
        for k in range(i, j):
            p = t[k + 1] - t[k]
            if com == 'arpegi': E += [(t[k] + h * p / 2, 1.2 * p, N[(2 * (k - i) + h) % len(N)], v) for h in (0, 1)]
            else: E += [(t[k] + h * p + .008 * m, .4 * p if com != 'negres' else .85 * p, x, v - g.randint(0, 10)) for h in {'negres': (0,), 'corxeres': (0, .5), 'contratemps': (.5,)}[com] for m, x in enumerate(N)]
    return E
def avanca(E, H, t):                                                       # els canvis d'acord de H cauen mig temps abans: el que començava allà, abans, i el que encara sonava, tallat
    for k in H:
        p = t[k] - t[k - 1]; z = t[k] - .5 * p; S = []
        for u, d, x, v in E:
            if abs(u - t[k]) < .1 * p: S.append((u - .5 * p, d + .5 * p, x, v))
            elif z - .1 * p <= u < t[k] - .1 * p: continue
            elif u < z < u + d: S.append((u, z - u, x, v))
            else: S.append((u, d, x, v))
        E = S
    return E

# ── La veu: harmònics amb vibrat, portaments i formants ───
VOCALS = [(800, 1150, 2900, 3900), (400, 1600, 2700, 3300), (350, 1700, 2700, 3700), (450, 800, 2830, 3800), (325, 700, 2530, 3500), (600, 1040, 2250, 2450), (400, 1620, 2400, 2800), (250, 1750, 2600, 3050), (400, 750, 2400, 2600), (250, 595, 2400, 2675)]
def canta(r, E, n, fosc=0.):
    B = 110; m = n // B + 2; tb = np.arange(m) * B / FS; f = np.zeros(m); a = np.zeros(m); vo = np.zeros((m, 4)); E = sorted((e for e in E if e[0] * FS < n and e[1] > .05), key=lambda e: e[0]); so = np.zeros(m); vib, rit = r.uniform(12, 45), r.uniform(4.8, 6.6); puja = r.uniform(.9, 1.2); fa = 0
    for i, (u, d, x, v) in enumerate(E):
        if i + 1 < len(E): d = min(d, max(.05, E[i + 1][0] - u))
        q = (tb >= u) & (tb < u + d)
        if not q.any(): continue
        s = tb[q] - u; lliga = i and u - (E[i - 1][0] + E[i - 1][1]) < .09; de = (E[i - 1][2] - x) if lliga else -r.uniform(0, 2.2) * (r.random() < .5)
        f[q] = x + de * np.exp(-s / r.uniform(.02, .07)) + vib / 100 * np.clip((s - r.uniform(.12, .4)) / .3, 0, 1) * np.sin(2 * np.pi * rit * s + r.uniform(0, 6)) + r.normal(0, .06)
        at, re = r.uniform(.015, .07), r.uniform(.04, .12); a[q] = (.55 + .45 * v / 110) * np.minimum(1, s / at) * np.minimum(1, np.maximum(0, d - s) / re) * (1 - .35 * np.clip(s / 2.5, 0, 1)); vo[q] = np.array(VOCALS[r.integers(len(VOCALS))]) * puja; so[q] = r.random() * (r.random() < .5) * np.exp(-s / .035)
        f[tb >= u + d] = f[q][-1]; vo[tb >= u + d] = vo[q][-1]
        if not fa: f[tb < u] = f[q][0]; vo[tb < u] = vo[q][0]; fa = 1
    if not fa: return np.zeros(n)
    k = np.ones(3) / 3; f = np.convolve(f, k, 'same'); vo = np.stack([np.convolve(vo[:, c], np.ones(5) / 5, 'same') for c in range(4)], 1); f[0], f[-1] = f[1], f[-2]; hz = 440 * 2 ** ((f - 69) / 12); rampa = (np.arange(B, dtype=np.float32) / B)[None]; puja_ = lambda v: (v[:-1, None].astype(np.float32) + (v[1:] - v[:-1])[:, None].astype(np.float32) * rampa).ravel()[:n]; fase = np.cumsum(puja_(hz).astype(np.float64)) / FS; am = puja_(a); y = np.zeros(n, np.float32); pend = r.uniform(.6, 1.15) + fosc
    def guany(w): return sum(g0 / (1 + ((w - vo[:, c]) / bw) ** 2) for c, (g0, bw) in enumerate(((1, 90), (.55, 110), (.28, 170), (.18, 220)))) + .02
    for q in range(1, 26):
        w = q * hz; G = guany(w) * q ** -pend * (w < 5000)
        if not G.any(): break
        c = q * fase; y += puja_(G) * np.sin((2 * np.pi * (c - np.floor(c)) + .3 * q).astype(np.float32))
    so_ = puja_(so); z = r.standard_normal(n, np.float32); z[1:] -= .9 * z[:-1]; al = .035 * r.uniform(.3, 1.6); e = np.sqrt(np.mean((y * am) ** 2)) + 1e-9; return y * am + z * e * (al * am + 1.1 * so_)
def cors(g, E, A, t, abaix):                                               # una segona veu, amb notes de l'acord, a sota (o a sobre) de la que canta
    S = []
    for u, d, x, v in E:
        k = int(np.searchsorted(t, u + .02, 'right')) - 1
        if 0 <= k < len(A) and A[k]: N = {(A[k][0] + q) % 12 for q in NOTES[A[k][1]][:3]}; y = next((x + s * (-1 if abaix else 1) for s in range(3, 10) if (x + s * (-1 if abaix else 1)) % 12 in N), None); y and S.append((u, d, y, v))
    return S

CANTEN, TOQUEN, FAN_FONS, BAIXOS = [52, 53, 54, 40, 56, 64, 65, 66, 73, 80, 81, 85, 26, 27, 11], [0, 0, 0, 1, 2, 4, 4, 5, 24, 25, 25, 26, 27, 27, 28, 7, 16, 17, 18, 19], [48, 49, 50, 50, 61, 62, 63, 88, 89, 90, 91, 92, 94, 95, 16, 18, 19], F1.BAIXOS + [33, 33, 38, 87]
def fes(id, metre, corxeres):
    k = 200006 + int(id); g = random.Random(k); r = np.random.default_rng(k); d = os.path.join(POP, id); fi = os.path.join(SO, id); T = np.loadtxt(os.path.join(d, 'beat_midi.txt')); n = 3 if metre == 3 else 4
    primers = np.flatnonzero(T[:, 1 if n == 3 else 2] == 1)
    if len(primers) < 4: return
    t = np.append(T[:, 0], 2 * T[-1, 0] - T[-2, 0]); L = len(t) - 1; k0 = int(primers[0]); C = [(float(a), float(b), c) for a, b, c in np.loadtxt(os.path.join(d, 'chord_midi.txt'), dtype=str, comments=None)]; A = []
    for i in range(L): c = max(C, key=lambda c: min(c[1], t[i + 1]) - max(c[0], t[i])); a = obre(c[2]) if min(c[1], t[i + 1]) > max(c[0], t[i]) else None; A.append(a if a and a[1] in NOTES else None)
    P = pistes(os.path.join(d, id + '.mid')); lliure = g.random() < .6; A, canviat = rearmonitza(g, A, k0, n, lliure); quin = lambda u: min(L - 1, max(0, int(np.searchsorted(t, u + .03, 'right')) - 1)); net = lambda E: [e for e in E if not (canviat[quin(e[0])] and e[2] < 53)]
    PI = []; canal = 0; puja = g.choice([0, 0, -12]); mel = [(u, x, a + puja, v) for u, x, a, v in P.get('MELODY', [])]; cantada = g.random() < .7; H = []
    if g.random() < .35: H = [i for i in range(1, L) if A[i] and A[i] != A[i - 1] and (i - k0) % n in (0, 2) and i > 1]; dau = {}; H = [i for i in H if dau.setdefault((A[i - 1], A[i]), g.random() < .6)]
    if not cantada: PI.append((0, g.choice(CANTEN), g.randint(95, 127), mel))
    if not lliure:
        PI.append((1, g.choice(TOQUEN), g.randint(60, 110), net(P.get('PIANO', []))))
        if g.random() < .6: PI.append((2, g.choice(FAN_FONS), g.randint(50, 100), net(P.get('BRIDGE', []))))
        H = []
    te_baix = g.random() < (.93 if lliure else .85)
    if te_baix: PI.append((3, g.choice(BAIXOS), g.randint(75, 127), avanca(baix(g, A, t, k0, n), H, t)))
    for c in range(g.choice([1, 2, 2, 3]) if lliure else g.choice([0, 0, 1])):
        power = lliure and c == 0 and g.random() < .22; PI.append((4 + c, g.choice([29, 30, 30]) if power else g.choice(TOQUEN + FAN_FONS), g.randint(50, 75) if power else g.randint(55, 110), avanca(acompanya(g, A, t, k0, n, power), H, t)))
    if g.random() < .8: PI.append((9, None, g.randint(60, 127), bateria(g, t, k0, n, corxeres == 3)))
    desa(PI, fi + '.mid'); subprocess.run([os.path.join(ARREL, 'renderitza'), os.path.join(ARREL, 'TimGM6mb.sf2'), fi + '.mid', fi + '.raw', str(MAX)], check=True)
    x = np.frombuffer(subprocess.run(f'ffmpeg -v error -f f32le -ar 44100 -ac 1 -i "{fi}.raw" -ar {FS} -f f32le -', shell=True, check=True, stdout=subprocess.PIPE).stdout, np.float32).astype(float); os.remove(fi + '.raw'); os.remove(fi + '.mid')
    if cantada:
        x = np.concatenate([x, np.zeros(max(0, int(min(MAX, max([u + e for u, e, _, _ in mel] or [0]) + .3) * FS) - len(x)))]); rm = np.sqrt(np.mean(x * x)) + 1e-9; y = canta(r, mel, len(x)); q = np.abs(y) > 1e-4; y *= rm / (np.sqrt(np.mean(y[q] ** 2)) + 1e-9 if q.any() else 1) * 10 ** (r.uniform(-5, 4) / 20); x = x + y
        if g.random() < .35:
            a, b = sorted((g.random() * len(x) / FS, g.random() * len(x) / FS))
            for abaix in g.choice([(True,), (False,), (True, False)]): z = canta(r, [e for e in cors(g, mel, A, t, abaix) if a <= e[0] < b], len(x), .3); q = np.abs(z) > 1e-4; x = x + z * (rm / (np.sqrt(np.mean(z[q] ** 2)) + 1e-9) * 10 ** (r.uniform(-14, -5) / 20) if q.any() else 0)
    if r.random() < .6: x = altaveu(x, r)
    fac = 1.
    if r.random() < .5:                                                    # desafinada: la mateixa cinta, una mica més de pressa o més a poc a poc
        fac = 2 ** (r.uniform(-45, 45) / 1200); x = np.concatenate([x, np.zeros(next_fast_len(len(x)) - len(x))]); m = next_fast_len(int(len(x) / fac)); m += m % 2; fac = len(x) / m; X = np.fft.rfft(x); Y = np.zeros(m // 2 + 1, complex); q = min(len(X), len(Y)); Y[:q] = X[:q]; x = np.fft.irfft(Y, m) * m / len(x); t = t / fac
    L = min(L, int(np.searchsorted(t, len(x) / FS - .2)) - 1); tard = float(r.normal(0, .02)); K = [classe(a) for a in A]
    b = [[round(float(t[i]) + tard, 4), round(float(t[i + 1] - t[i]), 4), (i - k0) % n, n, -1, 24 if K[i] < 0 else K[i] % 12 if K[i] >= 24 else K[i], K[i]] for i in range(L)]
    (x / (np.abs(x).max() + 1e-9) * .8).astype(np.float32).tofile(fi + '.f32'); json.dump(dict(id='Q' + id, b=b, fi=float(t[L]) + tard), open(fi + '.tmp', 'w')); os.rename(fi + '.tmp', fi + '.json')
if __name__ == '__main__':
    os.makedirs(SO, exist_ok=True); Q = list(openpyxl.load_workbook(os.path.join(POP, 'index.xlsx')).active.values); c = {k: i for i, k in enumerate(Q[0])}
    for i, f in enumerate(Q[1:]):
        if i % F1.PARTS == F1.PART: fes(f[c['song_id']], int(f[c['num_beats_per_measure']]), int(f[c['num_quavers_per_beat']]))
