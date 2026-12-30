from pathlib import Path
import pandas as pd
import numpy as np

URL = "https://raw.githubusercontent.com/IBM/telco-customer-churn-on-icp4d/master/data/Telco-Customer-Churn.csv"
FILE = Path("WA_Fn-UseC_-Telco-Customer-Churn.csv")
NUM = ["tenure", "MonthlyCharges", "TotalCharges"]


def prepare(df):
    if df.customerID.isna().any() or df.customerID.duplicated().any():
        raise ValueError("Expected one unique ID per customer.")
    y = df.Churn.map({"Yes": 1, "No": 0})
    if y.isna().any():
        raise ValueError("Expected Yes or No in Churn.")
    X = df.drop(columns=["customerID", "Churn"]).copy()
    X["TotalCharges"] = pd.to_numeric(X.TotalCharges, errors="coerce")
    return X, y


def load():
    if not FILE.exists():
        from urllib.request import urlopen
        from io import BytesIO
        with urlopen(URL, timeout=30) as response:
            df = pd.read_csv(BytesIO(response.read()))
        prepare(df)
        df.to_csv(FILE, index=False)
    return prepare(pd.read_csv(FILE))


