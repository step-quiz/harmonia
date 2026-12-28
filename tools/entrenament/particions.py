"""Build the historical control and five folds in a new directory outside the site."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

K = 5
SEED = 'harmonia-002'
ROOT = Path(__file__).resolve().parents[2]


def agrupa(rows):
    """Transitive closure of exact metadata or identical chroma. Stable group ID = min ID."""
    parent = {s['id']: s['id'] for s in rows}
    if len(parent) != len(rows):
        raise ValueError('Duplicate ID')

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    seen = {}
    for s in rows:
        for key in (('song', s['titol'], s['artista']), ('file', s['chordino']), ('beats', s['croma'])):
            a = find(s['id'])
            b = find(seen.setdefault(key, s['id']))
            parent[max(a, b)] = min(a, b)

    gids = {find(i) for i in parent}
    if len(gids) < K:
        raise ValueError('Insufficient independent groups')
    ordre = sorted(gids, key=lambda g: sha256((SEED + '/' + g).encode()).digest())
    fold = {g: j % K for j, g in enumerate(ordre)}
    return [dict(s, grup=find(s['id']), bloc=fold[find(s['id'])]) for s in rows]


def particions(rows, k):
    # One representative per group for fitting and calibration. Test every available ID.
    cal = (k + 1) % K
    parts = {'ajust': [], 'calibratge': [], 'prova': []}
    for s in rows:
        if s['bloc'] == k:
            parts['prova'].append(s['id'])
        elif s['id'] == s['grup']:
            parts['calibratge' if s['bloc'] == cal else 'ajust'].append(s['id'])
    index = {s['id']: s for s in rows}
    for field in ('grup', 'chordino', 'croma', 'canço'):
        def key(i):
            s = index[i]
            return (s['titol'], s['artista']) if field == 'canço' else s[field]
        a, b, c = ({key(i) for i in v} for v in parts.values())
        if not (a and b and c) or a & b or b & c or a & c:
            raise ValueError(f'Empty or overlapping split for {field} in fold {k}')
    return parts


def baixos(root, s, E):
    """Bass classes for evaluation only. Keep the trainer's triad and require majority support."""
    lab = (root / 'billboard-2.0.1-lab' / s['id'] / 'full.lab').read_text().splitlines()
    intervals = [(float(a), float(b), x) for a, b, x in
                 (line.split('\t') for line in lab if line.strip())]
    out = []
    j = 0
    for t, dur, _, _, _, q in s['b']:
        while j < len(intervals) and intervals[j][1] <= t:
            j += 1
        bass = None
        for i in range(j, len(intervals)):
            a, b, x = intervals[i]
            if a >= t + dur:
                break
            if min(t + dur, b) - max(t, a) > dur / 2 and q < 24 and E.acord(x) == q:
                bass = {0: 0, 1: 3, 2: 5}.get(E.inversio(x))
                break
        out.append(bass)
    return out


def exporta(folder, parts, index, E):
    import numpy as np
    folder.mkdir()
    fit = [index[i] for i in parts['ajust']]
    tables = E.pesos(fit)
    tables['baix'] = E.pesosBaix(fit)
    tables['graus'] = E.graus(fit)
    write(folder / 'taules.json', E.arrodoneix(tables, 2))
    songs = []
    offset = 0
    with (folder / 'croma.f32').open('wb') as f:
        for role in ('calibratge', 'prova'):
            for i in parts[role]:
                s = index[i]
                songs.append(dict(id=i, titol=s['titol'], artista=s['artista'], off=offset,
                                  b=s['b'], baix=s['baix'], us=role))
                s['X'].astype('<f4', copy=False).tofile(f)
                offset += len(s['b'])
    write(folder / 'cancons.json', songs)
    # Bind the actual training IDs and weights to this export, independent of the split fingerprint.
    write(folder / 'origen.json', dict(ajust=parts['ajust'],
        taules=sha256((folder / 'taules.json').read_bytes()).hexdigest(),
        cancons=sha256((folder / 'cancons.json').read_bytes()).hexdigest()))
    print(folder.name, {role: len(ids) for role, ids in parts.items()}, flush=True)


def write(file, obj):
    file.write_text(json.dumps(obj, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf8')


def build(root, out):
    import entrena as E
    if out == ROOT or ROOT in out.parents:
        raise ValueError('Use a new output directory outside the web root')
    out.mkdir(parents=True, exist_ok=False)
    songs = E.carrega(str(root))
    rows = []
    for s in songs:
        file = root / 'billboard-2.0-chordino' / s['id'] / 'bothchroma.csv'
        lab = root / 'billboard-2.0.1-lab' / s['id'] / 'full.lab'
        bars = root / 'billboard-2.0-salami_chords' / s['id'] / 'salami_chords.txt'
        rows.append(dict(id=s['id'], titol=s['titol'], artista=s['artista'],
                         chordino=sha256(file.read_bytes()).hexdigest(),
                         lab=sha256(lab.read_bytes()).hexdigest(),
                         salami=sha256(bars.read_bytes()).hexdigest(),
                         croma=sha256(s['X'].astype('<f4', copy=False).tobytes()).hexdigest()))
        s['baix'] = baixos(root, s, E)
    rows = agrupa(rows)
    index = {s['id']: s for s in songs}
    hist = dict(ajust=list(index)[::2], calibratge=[], prova=list(index)[1::2])
    folds = [particions(rows, k) for k in range(K)]
    write(out / 'manifest.json', dict(seed=SEED, files=rows, historica=hist, rondes=folds))
    print(len(rows), 'IDs,', len({s['grup'] for s in rows}), 'groups', flush=True)
    exporta(out / 'historica', hist, index, E)
    for k, parts in enumerate(folds):
        exporta(out / f'ronda-{k}', parts, index, E)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('billboard', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build(args.billboard.resolve(), args.output.resolve())
