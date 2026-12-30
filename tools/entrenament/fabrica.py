#!/usr/bin/env python3
# Fabrica gravacions amb els acords sabuts, per entrenar la xarxa d'entorn.js: les 909 cançons de POP909 (MIDI amb les pulsacions, els compassos i els acords;
# llicència MIT) tocades per una orquestra inventada, amb instruments, volums, baix, bateria i acompanyament a l'atzar, i 7 de cada 10 passades per un altaveu,
# una sala i un soroll també inventats. Al revés que a Billboard, el croma el farà el nostre senyal.js, com el d'una gravació de debò (fabrica.js).
# Tres quarts d'hora amb dos processadors. En una carpeta buida (R: l'arrel d'aquest repositori):
#
#   git clone --depth 1 https://github.com/music-x-lab/POP909-Dataset; git clone --depth 1 https://github.com/schellingb/TinySoundFont
#   (i TimGM6mb.sf2, que és al repositori craffel/pretty-midi: llicència GPL, només es fa servir per tocar)
#   gcc -O2 -I TinySoundFont -o renderitza R/tools/entrenament/renderitza.c -lm; pip install mido openpyxl
#   python3 R/tools/entrenament/fabrica.py . 0/2 & python3 R/tools/entrenament/fabrica.py . 1/2 & node R/tools/entrenament/fabrica.js .
#
# Escriu so/<número>.f32 (mono, 11.025 Hz, 4 minuts com a molt) i so/<número>.json, que fabrica.js va recollint i esborrant. Cada pulsació, com a cancons.json:
# [temps, durada, temps del compàs, compàs, −1, tríada, classe]. L'atzar surt del número de la cançó: es repeteix igual
import json, os, random, subprocess, sys
import mido, numpy as np, openpyxl

ARREL = os.path.abspath(sys.argv[1]); POP = os.path.join(ARREL, 'POP909-Dataset', 'POP909'); SO = os.path.join(ARREL, 'so'); PART, PARTS = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/')); FS, MAX = 11025, 240

# ── Els acords escrits: «B:min7/b7» → fonamental, qualitat i baix (semitons per sobre de la fonamental) ──
NOTES = {'maj': (0, 4, 7), 'min': (0, 3, 7), 'min7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), '7': (0, 4, 7, 10), 'sus2': (0, 2, 7), 'sus4': (0, 5, 7), 'dim': (0, 3, 6), 'hdim7': (0, 3, 6, 10), 'dim7': (0, 3, 6, 9), 'aug': (0, 4, 8), 'maj6': (0, 4, 7, 9), 'min6': (0, 3, 7, 9), 'minmaj7': (0, 3, 7, 11)}
GRAU = {'2': 2, 'b3': 3, '3': 4, '4': 5, 'b5': 6, '5': 7, 'b6': 8, '6': 9, 'b7': 10, '7': 11}
def obre(s):
    if s[0] in 'NX': return None
    r, _, q = s.partition(':'); q, _, b = q.partition('/'); return ({'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[r[0]] + r.count('#') - r.count('b')) % 12, q.split('(')[0], GRAU.get(b, 0)
def classe(a):                                                             # com a entrena.py: 0–11 major, 12–23 menor, 24–35 suspès (sus, Fa/Sol i Re m7/Sol), −1 res de tot això
    if not a: return -1
    f, q, b = a; major = q in ('maj', 'maj7', 'maj6', '7'); menor = q in ('min', 'min7', 'min6')
    return 24 + f if q in ('sus2', 'sus4') else 24 + (f + 2) % 12 if major and b == 2 else 24 + (f + 5) % 12 if menor and b == 5 else f if major else 12 + f if menor else -1

# ── L'orquestra. Tot són notes [segon, durada, altura, força]. A: l'acord de cada pulsació; t: quan cauen; k0: la primera que comença compàs; n: el compàs ──
def trams(A, t, k0, n):                                                    # el mateix acord, dins d'un compàs
    i = 0; L = len(t) - 1
    while i < L:
        j = i + 1
        while j < L and A[j] == A[i] and (j - k0) % n: j += 1
        if A[i]: yield i, j
        i = j
def quan(t, x): i = min(len(t) - 2, int(x)); return t[i] + (x - i) * (t[i + 1] - t[i])
def baix(g, A, t, k0, n):
    com = g.choice(['llarg', 'llarg', 'negres', 'corxeres', 'quinta', 'sincopa', 'octaves', 'camina']); v = g.randint(80, 118); terra = g.choice([24, 36]); E = []
    def nota(p): x = terra + p % 12; return x + 12 if x < 28 else x
    for i, j in trams(A, t, k0, n):
        f, q, b = A[i]; r, ter, cinc = nota(f + b), nota(f + NOTES[q][1]), nota(f + NOTES[q][2]); p = t[i + 1] - t[i]
        if com == 'llarg': E.append((t[i], t[j] - t[i], r, v))
        elif com == 'negres': E += [(t[k], .9 * p, r, v) for k in range(i, j)]
        elif com == 'quinta': E += [(t[k], .9 * p, r if (k - i) % 4 < 2 else cinc, v) for k in range(i, j)]
        elif com == 'corxeres': E += [(quan(t, k / 2), .45 * p, r, v - 8 * (k % 2)) for k in range(2 * i, 2 * j)]
        elif com == 'octaves': E += [(quan(t, k / 2), .4 * p, r + 12 * (k % 2), v) for k in range(2 * i, 2 * j)]
        elif com == 'sincopa': E += [(quan(t, i + x), .5 * p, r, v) for x in (0, 1.5, 2, 3.5) if x < j - i]
        else:                                                              # camina: fonamental, tercera, quinta i, de vegades, el semitò de sota de l'acord que ve
            for k in range(i, j):
                x = (r, ter, cinc, r)[(k - i) % 4]; ve = j < len(A) and A[j] and nota(A[j][0] + A[j][2])
                E.append((t[k], .9 * p, ve - 1 if k == j - 1 > i and ve and ve != r and g.random() < .6 else x, v - g.randint(0, 10)))
    return E
def acompanya(g, A, t, k0, n):
    com = g.choice(['llarg', 'llarg', 'negres', 'corxeres', 'contratemps', 'arpegi']); v = g.randint(55, 95); terra = g.choice([48, 52, 55, 60]); E = []
    for i, j in trams(A, t, k0, n):
        f, q, _ = A[i]; N = sorted({terra + (f + x - terra) % 12 for x in NOTES[q]}); N += [N[0] + 12] if g.random() < .3 else []
        if com == 'llarg': E += [(t[i], t[j] - t[i], x, v) for x in N]; continue
        for k in range(i, j):
            p = t[k + 1] - t[k]
            if com == 'arpegi': E += [(t[k] + h * p / 2, .5 * p, N[(2 * (k - i) + h) % len(N)], v) for h in (0, 1)]
            else: E += [(t[k] + h * p + .008 * m, .4 * p if com != 'negres' else .85 * p, x, v - g.randint(0, 10)) for h in {'negres': (0,), 'corxeres': (0, .5), 'contratemps': (.5,)}[com] for m, x in enumerate(N)]
    return E
# Bateria: un compàs, en caselles (x: cop). Bombo i caixa, triats per separat; el plat, un cop cada tantes caselles; i un redoble de tant en tant
BOMBO = {16: ['x.......x.......', 'x.......x.x.....', 'x.....x...x.....', 'x...x...x...x...', 'x..x......x..x..', 'x.....x.x.......'], 12: ['x...........', 'x.........x.', 'x.....x.....'], 24: ['x...........x...........', 'x.........x.x...........']}
CAIXA = {16: ['....x.......x...', '....x.......x...', '........x.......', '....x..x....x...'], 12: ['....x...x...', '........x...', '....x.......'], 24: ['......x...........x.....', '............x...........']}
def bateria(g, t, k0, n, ternari):
    c = 12 if n == 3 else 24 if ternari else 16; B, C = g.choice(BOMBO[c]), g.choice(CAIXA[c]); caixa = g.choice([38, 40, 37]); plat, cada, fort = g.choice([42, 42, 46, 51, 70]), g.choice([2, 2, 4, 4, 1] if c != 24 else [2, 6]), g.choice([45, 60, 75]); entra, para = g.choice([0, 0, 4, 8, 16]), g.choice([0, 0, 0, 16, 32]); E = []
    for b, k in enumerate(range(k0, len(t) - n - 1, n)):
        if b < entra or (para and b % para >= para - 4): continue
        redoble = b % 4 == 3 and g.random() < .3; cop = lambda s, a, v: E.append((quan(t, k + s * n / c), .08, a, max(1, min(127, v + g.randint(-12, 8)))))
        for s in range(c):
            if redoble and s >= c - c // n:
                if s % (c // n // 2) == 0: cop(s, g.choice([38, 41, 45, 48, 50]), 98)
                continue
            if B[s] == 'x': cop(s, 36, 104)
            if C[s] == 'x': cop(s, caixa, 98)
            if s % cada == 0: cop(s, plat, fort)
        if b % 8 == 0 and g.random() < .5: E.append((t[k], .5, 49, g.randint(70, 110)))
    return E

# ── El so ─────────────────────────────────────────────────
def altaveu(x, r):                                                         # greus que falten, ressonàncies, saturació, sala i soroll. Tot a l'atzar
    n = len(x); M = 1 << int(np.ceil(np.log2(n + FS))); lf = np.log2(np.maximum(np.fft.rfftfreq(M, 1 / FS), 20)); g = -r.uniform(12, 30) * np.maximum(0, np.log2(np.exp(r.uniform(np.log(45), np.log(200)))) - lf)
    for _ in range(r.integers(1, 4)): g += r.uniform(3, 13) * np.exp(-.5 * ((lf - r.uniform(6.3, 9)) / r.uniform(.08, .4)) ** 2)
    g += np.interp(lf, np.linspace(np.log2(40), np.log2(5600), 40), r.normal(0, 3, 40)) - r.uniform(0, 4) * np.maximum(0, lf - np.log2(2500)); x = np.fft.irfft(np.fft.rfft(x, M) * 10 ** (g / 20), M)[:n]; x /= np.sqrt(np.mean(x * x)) + 1e-9
    if r.random() < .5: s = r.uniform(.1, .5); x = np.tanh(s * x) / s
    m = int(r.uniform(.08, .45) * FS); h = r.normal(0, 1, m) * 10 ** (-3 * np.arange(m) / m); h[0] = 0; h *= 10 ** (r.uniform(-14, -3) / 20) / np.sqrt(np.sum(h * h)); h[0] = 1; x = np.fft.irfft(np.fft.rfft(x, M) * np.fft.rfft(h, M), M)[:n]
    w = np.fft.rfft(r.normal(0, 1, M)); w = np.fft.irfft(w / np.sqrt(np.maximum(np.arange(len(w)), 1)), M)[:n]; return x + w * np.sqrt(np.mean(x * x) / np.mean(w * w)) * 10 ** (r.uniform(-50, -22) / 20)
def desa(PI, fitxer):                                                      # PI: [(canal, programa o None, volum, notes)] → MIDI amb un tic per mil·lisegon
    m = mido.MidiFile(ticks_per_beat=500)
    for c, prog, vol, E in PI:
        tr = mido.MidiTrack(); m.tracks.append(tr); a = 0; T = sorted(e for u, d, x, v in E for e in ((round(1000 * max(0, u)), 1, x, max(1, min(127, v))), (round(1000 * max(0, u + d)), 0, x, 0)))
        if prog is not None: tr.append(mido.Message('program_change', channel=c, program=prog))
        tr.append(mido.Message('control_change', channel=c, control=7, value=vol))
        for u, on, x, v in T: tr.append(mido.Message('note_on' if on else 'note_off', channel=c, note=x, velocity=v, time=u - a)); a = u
    m.save(fitxer)
def pistes(fitxer):                                                        # les notes de cada pista de POP909, en segons
    m = mido.MidiFile(fitxer); C = [(0, 500000)]; R = {}
    for tr in m.tracks:
        a = 0
        for e in tr:
            a += e.time
            if e.type == 'set_tempo': C.append((a, e.tempo))
    C.sort(key=lambda c: c[0]); S = [0.]
    for (a, q), (b, _) in zip(C, C[1:]): S.append(S[-1] + (b - a) * q / 1e6 / m.ticks_per_beat)
    T = np.array([a for a, _ in C]); segon = lambda a: S[i := int(np.searchsorted(T, a, 'right')) - 1] + (a - C[i][0]) * C[i][1] / 1e6 / m.ticks_per_beat
    for tr in m.tracks:
        a = 0; obertes = {}; E = R.setdefault(tr.name, [])
        for e in tr:
            a += e.time
            if e.type == 'note_on' and e.velocity: obertes[e.note] = (segon(a), e.velocity)
            elif e.type in ('note_on', 'note_off') and e.note in obertes: u, v = obertes.pop(e.note); E.append((u, segon(a) - u, e.note, v))
    return R

CANTEN, TOQUEN, FAN_FONS, BAIXOS = [52, 53, 54, 40, 41, 56, 64, 65, 66, 68, 71, 73, 73, 80, 81, 82, 85, 4, 26, 27], [0, 0, 0, 1, 2, 4, 5, 24, 25, 26, 27, 6, 16, 18, 48, 89], [48, 49, 50, 61, 73, 4, 24, 11, 89, 90, 26, 62], [32, 33, 33, 34, 35, 38, 39]
def fes(id, metre, corxeres):
    g = random.Random(int(id)); r = np.random.default_rng(int(id)); d = os.path.join(POP, id); fi = os.path.join(SO, id); T = np.loadtxt(os.path.join(d, 'beat_midi.txt')); n = 3 if metre == 3 else 4
    primers = np.flatnonzero(T[:, 1 if n == 3 else 2] == 1)                # els primers temps són a la columna 2 si el compàs és de 3, i a la 3 si és de 4 o de 6/8
    if len(primers) < 4: return
    t = np.append(T[:, 0], 2 * T[-1, 0] - T[-2, 0]); L = len(t) - 1; k0 = int(primers[0]); C = [(float(a), float(b), c) for a, b, c in np.loadtxt(os.path.join(d, 'chord_midi.txt'), dtype=str, comments=None)]; A = []
    for i in range(L): c = max(C, key=lambda c: min(c[1], t[i + 1]) - max(c[0], t[i])); a = obre(c[2]) if min(c[1], t[i + 1]) > max(c[0], t[i]) else None; A.append(a if a and a[1] in NOTES else None)
    P = pistes(os.path.join(d, id + '.mid')); PI = []; puja = g.choice([0, 0, -12]); PI.append((0, g.choice(CANTEN), g.randint(95, 127), [(u, x, max(0, a + puja), v) for u, x, a, v in P.get('MELODY', [])]))
    PI.append((1, g.choice(TOQUEN), 25 if g.random() < .08 else g.randint(60, 110), P.get('PIANO', [])))
    if g.random() < .65: PI.append((2, g.choice(FAN_FONS), g.randint(50, 100), P.get('BRIDGE', [])))
    if g.random() < .8: PI.append((3, g.choice(BAIXOS), g.randint(75, 127), baix(g, A, t, k0, n)))
    if g.random() < .5: PI.append((4, g.choice(TOQUEN + FAN_FONS), g.randint(45, 100), acompanya(g, A, t, k0, n)))
    if g.random() < .75: PI.append((9, None, g.randint(60, 127), bateria(g, t, k0, n, corxeres == 3)))
    desa(PI, fi + '.mid'); subprocess.run([os.path.join(ARREL, 'renderitza'), os.path.join(ARREL, 'TimGM6mb.sf2'), fi + '.mid', fi + '.raw', str(MAX)], check=True)
    x = np.frombuffer(subprocess.run(f'ffmpeg -v error -f f32le -ar 44100 -ac 1 -i "{fi}.raw" -ar {FS} -f f32le -', shell=True, check=True, stdout=subprocess.PIPE).stdout, np.float32).astype(float); os.remove(fi + '.raw'); os.remove(fi + '.mid')
    if r.random() < .7: x = altaveu(x, r)
    L = min(L, int(np.searchsorted(t, len(x) / FS - .2)) - 1); tard = float(r.normal(0, .02)); K = [classe(a) for a in A]     # el motor tampoc no clava les pulsacions
    b = [[round(float(t[i]) + tard, 4), round(float(t[i + 1] - t[i]), 4), (i - k0) % n, n, -1, 24 if K[i] < 0 else K[i] % 12 if K[i] >= 24 else K[i], K[i]] for i in range(L)]
    (x / (np.abs(x).max() + 1e-9) * .8).astype(np.float32).tofile(fi + '.f32'); json.dump(dict(id='P' + id, b=b, fi=float(t[L]) + tard), open(fi + '.tmp', 'w')); os.rename(fi + '.tmp', fi + '.json')
if __name__ == '__main__':
    os.makedirs(SO, exist_ok=True); F = list(openpyxl.load_workbook(os.path.join(POP, 'index.xlsx')).active.values); c = {k: i for i, k in enumerate(F[0])}
    for i, f in enumerate(F[1:]):
        if i % PARTS == PART: fes(f[c['song_id']], int(f[c['num_beats_per_measure']]), int(f[c['num_quavers_per_beat']]))
