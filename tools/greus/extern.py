"""Refit two full-data networks only for external recordings. Never score these on Billboard."""
import argparse
import json
from pathlib import Path
from auxiliar import network, ALPHA
from prepara import read_data, ROOT, sha


def run(folder, out):
    if out == ROOT or ROOT in out.parents:
        raise ValueError('Store experimental weights outside the site')
    man, data = read_data(folder)
    songs = [data[r['id']] for r in man['files']]
    for name, alpha in [('base', 0), ('aux', ALPHA)]:
        obj = dict(xarxa=network(songs, alpha), n=len(songs), alpha=alpha,
                   manifest=sha(folder / 'manifest.json'))
        with (out / f'extern-{name}.json').open('x') as h:
            json.dump(obj, h, allow_nan=False)
        print(name, len(songs), flush=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('folds', type=Path)
    p.add_argument('output', type=Path)
    args = p.parse_args()
    run(args.folds.resolve(), args.output.resolve())
