import unittest,tempfile,sys,subprocess,json
from pathlib import Path
import timevolt_decisions as tv
root=Path(__file__).resolve().parent
class Records(unittest.TestCase):
    def test_roundtrip(self):
        with tempfile.TemporaryDirectory() as t:
            a,b=[Path(t)/f for f in ('input','review')]
            a.write_bytes(b'abc')
            b.write_bytes(b'xyz')
            d=tv.build([a,b],'Hold release')
            saved=tv.save(d,t)
            self.assertEqual(saved.read_bytes(),tv.encode(d))
            with self.assertRaises(FileExistsError):tv.save(d,t)
            next_record=tv.build([a],'Change',previous=saved)
            self.assertEqual(next_record['previous'],tv.describe(saved)['sha256'])
            self.assertEqual([r['status'] for r in tv.compare(d,[a,b])],['match','match'])
            a.write_bytes(b'new')
            self.assertEqual([r['status'] for r in tv.compare(d,[a,saved])],['changed','missing','extra'])
            with self.assertRaises(ValueError):tv.build([a,a],'Duplicate')
            with self.assertRaises(ValueError):tv.build([],'Empty')
            with self.assertRaises(ValueError):tv.build([a],'   ')
if __name__=='__main__':unittest.main()
