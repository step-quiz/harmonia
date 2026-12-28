"""Standard-library tests for the partitioner. Run without NumPy, SciPy or Billboard."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools' / 'entrenament'))
from particions import agrupa, particions


def row(i):
    return dict(id=str(i), titol=f'T{i}', artista='A', chordino=f'F{i}', croma=f'X{i}')


class Particions(unittest.TestCase):
    def setUp(self):
        self.rows = [row(i) for i in range(10)]
        self.rows[1]['titol'] = self.rows[0]['titol']
        self.rows[2]['chordino'] = self.rows[1]['chordino']
        self.rows[3]['croma'] = self.rows[2]['croma']
        self.rows[4]['titol'] = self.rows[0]['titol']
        self.rows[4]['artista'] = 'B'

    def test_components(self):
        a = agrupa(self.rows)
        self.assertEqual(a, list(reversed(agrupa(self.rows[::-1]))))
        self.assertEqual([x['grup'] for x in a[:5]], ['0', '0', '0', '0', '4'])
        self.assertEqual(len({x['bloc'] for x in a[:4]}), 1)
        self.assertRaises(ValueError, agrupa, self.rows + [row(3)])
        self.assertRaises(ValueError, agrupa, self.rows[:4])

    def test_roles(self):
        a = agrupa(self.rows)
        g = {s['id']: s['grup'] for s in a}
        all_test = []
        all_cal = []
        for k in range(5):
            p = particions(a, k)
            fit, cal, test = [{g[i] for i in p[role]} for role in ('ajust', 'calibratge', 'prova')]
            self.assertFalse(fit & cal or fit & test or cal & test)
            self.assertEqual(fit | cal | test, set(g.values()))
            self.assertEqual(len(fit), len(p['ajust']))
            all_test.extend(p['prova'])
            all_cal.extend(p['calibratge'])
        self.assertCountEqual(all_test, g)
        self.assertCountEqual(all_cal, set(g.values()))
        a[1]['bloc'] = (a[0]['bloc'] + 1) % 5
        self.assertRaises(ValueError, particions, a, a[1]['bloc'])


if __name__ == '__main__':
    unittest.main()
