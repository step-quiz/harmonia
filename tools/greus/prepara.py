"""Build inner OOF chord models using existing 002 feature exports, with no site writes."""
from hashlib import sha256
from pathlib import Path
from itertools import combinations
import argparse
import json
import sys
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools' / 'entrenament'))
import entrena as E
from particions import write, particions, agrupa


def sha(path):
    return sha256(path.read_bytes()).hexdigest()


def read_data(folder):
    man = json.loads((folder / 'manifest.json').read_text())
    rows = man['files']
    if rows != agrupa(rows) or man['rondes'] != [particions(rows, k) for k in range(5)]:
        raise ValueError('Inconsistent 002 partition')
    index = {x['id']: x for x in rows}
    data = {}
    for k, parts in enumerate(man['rondes']):
        sub = folder / f'ronda-{k}'
        source = json.loads((sub / 'origen.json').read_text())
        if source['ajust'] != parts['ajust'] or sha(sub / 'cancons.json') != source['cancons']:
            raise ValueError('Wrong export')
        X = np.fromfile(sub / 'croma.f32', dtype='<f4').reshape(-1, 24)
        songs = json.loads((sub / 'cancons.json').read_text())
        if [s['id'] for s in songs] != parts['calibratge'] + parts['prova']:
            raise ValueError('Wrong IDs')
        for s in songs:
            if s['us'] != 'prova':
                continue
            i = s['id']
            s['X'] = X[s['off']:s['off'] + len(s['b'])]
            if sha256(s['X'].tobytes()).hexdigest() != index[i]['croma'] or i in data:
                raise ValueError('Wrong chroma')
            data[i] = s
    if data.keys() != index.keys():
        raise ValueError('Not all songs present')
    return man, data


def bass_role(name, q):
    """Report pitch class relative to the triad. E.inversio keeps its separate 002 convention."""
    suffix = name.partition('/')[2]
    if not suffix:
        return 0
    import re
    match = re.fullmatch(r'([b#]*)([1-9][0-9]*)', suffix)
    if not match:
        return None
    acc, degree = match.groups()
    interval = ([0, 2, 4, 5, 7, 9, 11][(int(degree) - 1) % 7]
                + acc.count('#') - acc.count('b')) % 12
    return {0: 0, (3 if q >= 12 else 4): 3, 7: 5}.get(interval, 'altre')


def extended_labels(root, row, song):
    """Distinguish an explicitly annotated off-triad bass from unknown/unscored."""
    file = root / 'billboard-2.0.1-lab' / row['id'] / 'full.lab'
    if sha(file) != row['lab']:
        raise ValueError('Wrong Billboard annotations')
    lab = [(float(a), float(b), name) for a, b, name in
           (s.split('\t') for s in file.read_text().splitlines() if s.strip())]
    out, j = [], 0
    for t, dur, _, _, _, q in song['b']:
        while j < len(lab) and lab[j][1] <= t:
            j += 1
        val = None
        for a, b, name in lab[j:]:
            if a >= t + dur or q >= 24:
                break
            if min(t + dur, b) - max(t, a) > dur / 2 and E.acord(name) == q:
                val = bass_role(name, q)
                break
        out.append(val)
    return out


def build(folder, root, out):
    if out == ROOT or ROOT in out.parents:
        raise ValueError('Write experiment files outside the site')
    man, data = read_data(folder)
    out.mkdir(parents=True, exist_ok=False)
    write(out / 'baix.json', {r['id']: extended_labels(root, r, data[r['id']]) for r in man['files']})
    # Source order is the same as the outer fit order. No inner pair trains on its target block.
    for a, b in combinations(range(5), 2):
        ids = [r['id'] for r in man['files'] if r['id'] == r['grup'] and r['bloc'] in (a, b)]
        net = E.arrodoneix(E.xarxa([data[i] for i in ids]), 3)
        write(out / f'parell-{a}-{b}.json', dict(ajust=ids, xarxa=net,
              manifest=sha(folder / 'manifest.json')))
        print(a, b, len(ids), flush=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    for key in ('folds', 'billboard', 'output'):
        p.add_argument(key, type=Path)
    args = p.parse_args()
    build(args.folds.resolve(), args.billboard.resolve(), args.output.resolve())
