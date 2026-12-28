"""Fit an emission gate to nested out-of-fold predictions. No outer labels enter this script."""
import argparse
from pathlib import Path
import json
from hashlib import sha256
import numpy as np
from scipy.special import expit
from scipy.optimize import minimize

ROOT = Path(__file__).resolve().parents[2]


def objectiu(w, X, A, delta, y, l2=1e-4):
    g = expit(X @ w)
    L = A + g[:, None] * delta
    L -= L.max(axis=1, keepdims=True)
    p = np.exp(L)
    z = p.sum(axis=1)
    idx = np.arange(len(y)), y
    loss = np.mean(np.log(z) - L[idx]) + l2 * (w[1:] @ w[1:])
    p /= z[:, None]
    p[idx] -= 1
    diff = np.einsum('ij,ij->i', p, delta) * g * (1 - g)
    grad = X.T @ diff / len(y)
    grad[1:] += 2 * l2 * w[1:]
    return loss, grad


def fit(out, k):
    source = out / f'oof-{k}.f64'
    info = json.loads(source.with_suffix('.json').read_text())
    if sha256(source.read_bytes()).hexdigest() != info['sha']:
        raise ValueError('OOF data mismatch')
    m = len(info['noms'])
    R = np.fromfile(source, dtype='<f8').reshape(info['n'], 49 + m)
    y = R[:, 0].astype(int)
    if not np.isfinite(R).all() or not np.all((0 <= y) & (y < 24)):
        raise ValueError('Bad samples')
    A = np.ascontiguousarray(R[:, -48:-24])
    delta = R[:, -24:] - A
    F = R[:, 1:1+m]
    mu, sd = F.mean(0), np.maximum(F.std(0), 1e-5)
    X = np.c_[np.ones(len(F)), (F - mu) / sd]
    opt = minimize(objectiu, np.r_[1., np.zeros(m)], args=(X, A, delta, y),
                   method='L-BFGS-B', jac=True, options={'gtol': 1e-7, 'ftol': 1e-11})
    if not opt.success:
        raise ValueError(opt.message)
    w = opt.x[1:] / sd
    model = {k: info[k] for k in ('noms', 'ids', 'n', 'manifest')}
    model.update(beta=[opt.x[0] - w @ mu, *w], loss=opt.fun, l2=1e-4)
    print(k, info['n'], opt.fun, opt.nit, flush=True)
    with (out / f'local-{k}.json').open('x') as h:
        json.dump(model, h, allow_nan=False)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('output', type=Path)
    args = p.parse_args()
    out = args.output.resolve()
    if out == ROOT or ROOT in out.parents:
        raise ValueError('Store experimental weights outside the site')
    for k in range(5):
        fit(out, k)
