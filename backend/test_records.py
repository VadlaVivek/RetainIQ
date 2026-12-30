import unittest
from io import StringIO
from records import prepare, pd

# Two IBM sample rows, restricted to fields used in these checks.
DATA = """customerID,tenure,MonthlyCharges,TotalCharges,Churn
7590-VHVEG,1,29.85,29.85,No
3668-QPYBK,2,53.85,108.15,Yes
"""

class Cleaning(unittest.TestCase):
    def test_labels_and_columns(self):
        X, y = prepare(pd.read_csv(StringIO(DATA)))
        self.assertEqual(y.tolist(), [0, 1])
        self.assertEqual(list(X), ["tenure", "MonthlyCharges", "TotalCharges"])
        self.assertAlmostEqual(X.TotalCharges.iloc[1], 108.15)

    def test_blank(self):
        X, _ = prepare(pd.read_csv(StringIO(DATA.replace("108.15", " "))))
        self.assertTrue(pd.isna(X.TotalCharges.iloc[1]))

    def test_duplicate(self):
        with self.assertRaises(ValueError):
            prepare(pd.read_csv(StringIO(DATA.replace("3668-QPYBK", "7590-VHVEG"))))

    def test_unknown_label(self):
        with self.assertRaises(ValueError):
            prepare(pd.read_csv(StringIO(DATA.replace("Yes", "Maybe"))))
