#!/usr/bin/env python3
# Ajusta els arbres de js/motor/setimes.js i escriu js/motor/taules-setimes.js. Triga uns tres minuts. Necessita scikit-learn.
#   python3 tools/entrenament/entrena.py /tmp/billboard --meitat
#   python3 tools/entrenament/entrena.py /tmp/billboard --altra
#   python3 tools/entrenament/setimes.py /tmp/billboard
# Tres models de gradient boosting: si un acord major és 7, si és maj7, i si un de menor és 7. Els trets els calcula el mateix codi que es publica.
# La meitat del pes és de les cançons tal com són; l'altra meitat, de les mateixes passades per altaveus inventats (setimes.js, «altaveu»).
# Tot s'ajusta tres vegades: sense les cançons parells (0), sense les senars (1), per avaluar-ho amb cançons no vistes, i amb totes, el que es publica.
# «llindar» surt de les cançons no vistes: el punt a partir del qual coincideix amb l'anotador la part de les vegades que diu ENCERT. No és com dir que
# la resta són errors: quan un músic hi posa la sèptima i un altre hi posa la mateixa tríada, l'altre també la hi posa un 37 % de les vegades (7),
# un 63 % (maj7) i un 64 % (m7), segons les 50 cançons amb quatre anotadors de CASD. El maj7, que s'inventa més, es demana més segur.
import json, os, subprocess, sys
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier

ARREL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); DIR = '/tmp/harmonia-setimes'; ALTAVEUS = 5; ENCERT = dict(major7=.66, maj7=.8, menor7=.67); os.makedirs(DIR, exist_ok=True)
def node(*a):
    r = subprocess.run(['node', os.path.join(ARREL, 'tools', 'entrenament', 'setimes.js'), a[0], sys.argv[1], *a[1:]], capture_output=True, text=True)
    if r.returncode: print(r.stderr); sys.exit(1)
    return r.stdout
m = json.loads(node('trets', DIR, str(ALTAVEUS))); D = [np.fromfile(f'{DIR}/trets-{k}.f32', np.float32).reshape(m['files'], m['columnes']) for k in range(m['copies'])]
y, q, par, w = D[0][:, 0], D[0][:, 1], D[0][:, 2].astype(int) % 2, D[0][:, 3].astype(float); X = [d[:, 4:] for d in D]; print(len(y), 'trossos;', {k: int((y == k).sum()) for k in (0, 1, 2)})
def ajusta(quins, c):      # l'última còpia no s'hi fa servir: és la que serveix per triar el llindar
    n = ALTAVEUS; z = quins & (y >= 0)
    return HistGradientBoostingClassifier(max_iter=100, learning_rate=.15, max_leaf_nodes=12, l2_regularization=5, min_samples_leaf=100, random_state=0).fit(np.concatenate([x[z] for x in X[:n]]), np.tile(y[z] == c, n), sample_weight=np.concatenate([w[z]] + [w[z] / (n - 1)] * (n - 1)))
def branca(n, i=0):        # un arbre: [tret, llindar, si no el passa, si el passa], o el valor d'una fulla
    a = n[i]; return round(float(a['value']), 3) if a['is_leaf'] else [int(a['feature_idx']), float(f"{float(a['num_threshold']):.3g}"), branca(n, a['left']), branca(n, a['right'])]
def llindar(P, c, quins, encert):
    p = np.concatenate([P[0][quins], P[1][quins]]); b = np.tile((y == c)[quins], 2); g = np.tile((y >= 0)[quins], 2); v = np.tile(w[quins], 2); o = np.argsort(-p); d = np.cumsum((v * b)[o]) / np.maximum(np.cumsum((v * g)[o]), 1)
    return float(p[o][np.flatnonzero((d >= encert) & (np.cumsum(v[o]) > 400))[-1]])
T = {k: {} for k in (0, 1, 'totes')}
for nom, menor, c in (('major7', False, 1), ('maj7', False, 2), ('menor7', True, 1)):
    M = (q >= 12) == menor; P = [np.zeros(len(y)), np.zeros(len(y))]; H = {}
    for k in (0, 1):
        H[k] = ajusta(M & (par != k), c)
        for p, x in zip(P, (X[0], X[-1])): z = M & (par == k); p[z] = H[k].decision_function(x[z])
    H['totes'] = ajusta(M, c); l = llindar(P, c, M, ENCERT[nom]); print(nom, 'llindar', round(l, 2), 'probabilitat', round(1 / (1 + np.exp(-l)), 2))
    for k in H: T[k][nom] = dict(llindar=round(l, 2), base=round(float(H[k]._baseline_prediction.ravel()[0]), 3), arbres=[branca(p[0].nodes) for p in H[k]._predictors])
for k, t in T.items(): json.dump(t, open(f'{DIR}/taules-{k}.json', 'w'), separators=(',', ':'))
print(node('avalua', DIR))
js = '// GENERAT per tools/entrenament/setimes.py: no l\'editis a mà.\n// major7, maj7 i menor7: arbres de decisió; cada branca és [tret, llindar, si el tret no el passa, si el passa]. La suma de les fulles i base és el logaritme\n// de la raó de probabilitats que l\'acord porti aquella sèptima; llindar, el que cal per dir-la.\n'
js += '(function (arrel) {\n  var TAULES = ' + json.dumps(T['totes'], separators=(',', ':')).replace('"arbres":[', '"arbres":[\n').replace(']],[', ']],\n[').replace(']},"', ']},\n"') + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = TAULES;\n  else (arrel.HARMONIA = arrel.HARMONIA || {}).taulesSetimes = TAULES;\n})(typeof self !== \'undefined\' ? self : this);\n'
open(os.path.join(ARREL, 'js', 'motor', 'taules-setimes.js'), 'w').write(js); print('escrit js/motor/taules-setimes.js', len(js), 'caràcters')
