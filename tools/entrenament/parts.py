#!/usr/bin/env python3
# Ajusta els pesos de js/motor/parts.js i escriu js/motor/taules-parts.js. Triga uns deu minuts. Necessita scikit-learn.
#   python3 tools/entrenament/entrena.py /tmp/billboard --meitat
#   python3 tools/entrenament/entrena.py /tmp/billboard --altra
#   python3 tools/entrenament/parts.py /tmp/billboard
# talls: arbres de decisió (gradient boosting) que diuen a quins compassos comença una part. Són dos boscos: un amb els 83 trets del voltant (pes
# 0,65) i un amb els de les repeticions (tretsRepeticions) i els nou del voltant que comparen compassos, sense els quals tallaria els bucles pel mig
# (0,35). Junts encerten més que un de sol amb tots els trets; a parts iguals encerten el mateix, però tornen a tallar bucles.
# noms: regressió logística de set classes sobre les parts trobades, amb el nom que els posen més compassos anotats. Els trets els calcula el mateix
# codi que es publica (parts.js).
# Tot s'ajusta tres vegades: sense les cançons parells (0), sense les senars (1), per avaluar-ho amb cançons no vistes, i amb totes, el que es publica.
import json, os, subprocess, sys
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression

ARREL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); DIR = '/tmp/harmonia-parts'; os.makedirs(DIR, exist_ok=True)
def node(mode):
    r = subprocess.run(['node', os.path.join(ARREL, 'tools', 'entrenament', 'parts.js'), mode, sys.argv[1], DIR], capture_output=True, text=True)
    if r.returncode: print(r.stderr); sys.exit(1)
    return r.stdout
def trets(mode):
    m = json.loads(node(mode)); D = np.fromfile(f'{DIR}/{mode}.f32', np.float32).reshape(m['files'], m['columnes']); return D, D[:, 1].astype(int) % 2
def desa(T):
    for k, t in T.items(): json.dump(t, open(f'{DIR}/taules-{k}.json', 'w'), separators=(',', ':'))
def branca(n, c, w, i=0):  # un arbre: [tret, llindar, si no el passa, si el passa], o el valor d'una fulla, pel pes del seu bosc
    a = n[i]; return round(w * float(a['value']), 3) if a['is_leaf'] else [c[a['feature_idx']], float(f"{float(a['num_threshold']):.4g}"), branca(n, c, w, a['left']), branca(n, c, w, a['right'])]

D, par = trets('talls'); BOSCOS = [(list(range(83)), .65), ([*range(8), 12, *range(83, D.shape[1] - 2)], .35)]; y = D[:, 0] > .5; previ = float(np.log(y.mean() / (1 - y.mean()))); T = {}; print(len(y), 'compassos,', round(100 * float(y.mean()), 1), '% amb tall')
for k, m in ((0, par != 0), (1, par != 1), ('totes', par >= 0)):
    F = [(HistGradientBoostingClassifier(max_iter=60, learning_rate=.15, max_leaf_nodes=12, l2_regularization=5, random_state=0).fit(D[m][:, 2:][:, c], y[m]), c, w) for c, w in BOSCOS]
    T[k] = dict(talls=dict(previ=round(previ, 3), base=round(float(F[0][0]._baseline_prediction.ravel()[0]), 3), arbres=[branca(p[0].nodes, c, w) for H, c, w in F for p in H._predictors]))
desa(T); D, par = trets('noms'); print(len(D), 'parts amb nom')
for k, m in ((0, par != 0), (1, par != 1), ('totes', par >= 0)):
    L = LogisticRegression(C=.3, max_iter=4000).fit(D[m, 3:], D[m, 0].astype(int), sample_weight=D[m, 2]); T[k]['noms'] = np.c_[L.coef_, L.intercept_].round(2).tolist()
desa(T); print(node('avalua'))
js = '// GENERAT per tools/entrenament/parts.py: no l\'editis a mà.\n// talls: arbres de decisió; cada branca és [tret, llindar, si el tret no el passa, si el passa]. La suma de les fulles i base és el logaritme de la raó de\n// probabilitats que en un compàs hi comenci una part; previ, el mateix si no se\'n sap res. noms: un pes per a cada nom i tret, i una constant.\n'
js += '(function (arrel) {\n  var TAULES = ' + json.dumps(T['totes'], separators=(',', ':')).replace('"arbres":[', '"arbres":[\n').replace('],[', '],\n[') .replace('"noms"', '\n"noms"') + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = TAULES;\n  else (arrel.HARMONIA = arrel.HARMONIA || {}).taulesParts = TAULES;\n})(typeof self !== \'undefined\' ? self : this);\n'
open(os.path.join(ARREL, 'js', 'motor', 'taules-parts.js'), 'w').write(js); print('escrit js/motor/taules-parts.js', len(js), 'caràcters')
