"""Numerical checks for the offline 003 gate fit. Requires NumPy and SciPy."""
from pathlib import Path
import sys
import unittest
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools' / 'greus'))
from ajusta import objectiu
from prepara import bass_role


class Local(unittest.TestCase):
    def test_derivative(self):
        gen = np.random.default_rng(16)
        n = 15
        X = np.c_[np.ones(n), gen.normal(size=(n, 9))]
        A, delta = gen.normal(size=(2, n, 24))
        y = gen.integers(0, 24, size=n)
        w = gen.normal(size=X.shape[1])
        def loss(u):
            return objectiu(u, X, A, delta, y)
        steps = np.eye(len(w)) * 1e-5
        grad = np.array([(loss(w + s)[0] - loss(w - s)[0]) / 2e-5 for s in steps])
        np.testing.assert_allclose(loss(w)[1], grad, atol=1e-8)

    def test_bass(self):
        for label, q, cls in [('C:maj', 0, 0), ('C:maj/1', 0, 0), ('C:min/b3', 12, 3),
                              ('C:maj/3', 0, 3), ('C:7/5', 0, 5), ('C:7/b7', 0, 'altre'),
                              ('C:min/3', 12, 'altre'), ('C:maj/b5', 0, 'altre'),
                              ('C:maj/2', 0, 'altre'), ('C:maj/?', 0, None)]:
            self.assertEqual(bass_role(label, q), cls)


if __name__ == '__main__':
    unittest.main()
