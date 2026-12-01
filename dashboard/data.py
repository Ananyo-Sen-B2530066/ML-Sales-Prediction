from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / "dashboard" / "sales_model.joblib"
FEATURES = ["Year", "Platform", "Genre", "Publisher"]


def load_sales():
    data = pd.read_csv(ROOT / "vgsales.csv")
    data["Publisher"] = data["Publisher"].fillna("Unknown")
    return data
