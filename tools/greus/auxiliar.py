"""Separate comparator. Train a shared hidden layer with a bass loss at the true root."""
from pathlib import Path
import argparse
import json
import numpy as np
from prepara import read_data, E, ROOT, sha

ALPHA = .25


def network(songs, alpha):
    # Match entrena.xarxa's data order, dropout, RNG stream and float32 operations.
    X = np.concatenate([s['X'][[b[5] < 24 for b in s['b']]] for s in songs])
    y = np.array([b[5] for s in songs for b in s['b'] if b[5] < 24])
    inv = np.array([{0: 0, 3: 1, 5: 2}.get(v, -1) for s in songs
                    for b, v in zip(s['b'], s['baix'], strict=True) if b[5] < 24])
    rng = np.random.default_rng(0)
    n, d, h, size = len(X), 24, E.NEURONES, E.LOT
    labels = np.eye(24, dtype=np.float32)
    P = [rng.normal(0, 1.5 / np.sqrt(d), (d, h)).astype(np.float32), np.zeros(h, np.float32),
         rng.normal(0, .1, (h, 2)).astype(np.float32), np.zeros(2, np.float32),
         np.zeros((h, 3), np.float32), np.zeros(3, np.float32)]
    m, v = [np.zeros_like(x) for x in P], [np.zeros_like(x) for x in P]
    step = 0
    for epoch in range(E.VOLTES):
        order = rng.permutation(n)
        rate = 1e-3 * (1 + np.cos(np.pi * epoch / E.VOLTES)) + 2e-5
        for i in range(0, n - size + 1, size):
            j = order[i:i + size]
            F = E.norma(X[j] * np.exp(rng.normal(0, E.EQ, (size, d))).astype(np.float32))
            drop = rng.random(size) < E.SENSE
            F[drop, 12:] = 0
            R = F[:, E.GIR].reshape(-1, d)
            H = np.maximum(R @ P[0] + P[1], 0)
            q = (H @ P[2] + P[3]).reshape(size, 12, 2).transpose(0, 2, 1).reshape(size, 24)
            q = np.exp(q - q.max(1, keepdims=True))
            q /= q.sum(1, keepdims=True)
            g = ((q - labels[y[j]]) / size).reshape(size, 2, 12).transpose(0, 2, 1).reshape(-1, 2).astype(np.float32)
            gh = g @ P[2].T
            if alpha:
                rows = np.flatnonzero(~drop & (inv[j] >= 0))
                sel = 12 * rows + (y[j[rows]] % 12)
                Z = H[sel]
                p = Z @ P[4] + P[5]
                p = np.exp(p - p.max(axis=1, keepdims=True))
                p /= p.sum(axis=1, keepdims=True)
                p[np.arange(len(sel)), inv[j[rows]]] -= 1
                p *= alpha / size
                gh[sel] += p @ P[4].T
            gh *= H > 0
            gradients = [R.T @ gh, gh.sum(0), H.T @ g, g.sum(0)]
            if alpha:
                gradients.extend([Z.T @ p, p.sum(0)])
            step += 1
            for k, grad in enumerate(gradients):
                m[k] = .9 * m[k] + .1 * grad
                v[k] = .999 * v[k] + .001 * grad ** 2
                adam = m[k] / (1 - .9 ** step) / (np.sqrt(v[k] / (1 - .999 ** step)) + 1e-8)
                P[k] -= (rate * (adam + (E.L2 * P[k] if k in (0, 2, 4) else 0))).astype(np.float32)
    return E.arrodoneix(dict(w=P[0], b=P[1], v=P[2], c=P[3]), 3)


def run(folder, out):
    if out == ROOT or ROOT in out.parents:
        raise ValueError('Store experimental weights outside the site')
    man, data = read_data(folder)
    for k, parts in enumerate(man['rondes']):
        songs = [data[i] for i in parts['ajust']]
        ref = json.loads((folder / f'ronda-{k}' / 'taules.json').read_text())
        if network(songs, 0) != ref['xarxa']:
            raise ValueError(f'Zero-loss comparator disagrees with control at {k}')
        print(k, 'alpha=0 verified', flush=True)
        aux = network(songs, ALPHA)
        with (out / f'aux-{k}.json').open('x') as f:
            json.dump(dict(ids=sorted(parts['ajust']), xarxa=aux, alpha=ALPHA,
                           manifest=sha(folder / 'manifest.json')), f, allow_nan=False)
        print(k, 'alpha', ALPHA, 'ready', flush=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('folds', type=Path)
    p.add_argument('output', type=Path)
    args = p.parse_args()
    run(args.folds.resolve(), args.output.resolve())
