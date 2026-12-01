"""Train and evaluate the dashboard model: python -m dashboard.train."""
import os
from tempfile import NamedTemporaryFile

import joblib
import numpy as np
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder

from .data import FEATURES, MODEL, load_sales


def train():
    data = load_sales().dropna(subset=["Year"])
    cutoff = int(data.Year.quantile(0.8))
    earlier = data[data.Year < cutoff]
    later = data[data.Year >= cutoff]
    encode = ColumnTransformer(
        [("categories", OneHotEncoder(handle_unknown="ignore", min_frequency=5), FEATURES[1:])],
        remainder="passthrough",
    )
    model = TransformedTargetRegressor(
        regressor=make_pipeline(encode, RandomForestRegressor(
            n_estimators=80, min_samples_leaf=8, random_state=42, n_jobs=-1
        )),
        func=np.log1p, inverse_func=np.expm1,
    )
    model.fit(earlier[FEATURES], earlier.Global_Sales)
    scores = {
        "from": cutoff, "to": int(later.Year.max()), "count": len(later),
        "mae": mean_absolute_error(later.Global_Sales, model.predict(later[FEATURES])),
        "baseline": float((later.Global_Sales - earlier.Global_Sales.median()).abs().mean()),
    }
    print(scores)
    model.fit(data[FEATURES], data.Global_Sales)
    with NamedTemporaryFile(dir=MODEL.parent, delete=False) as temp:
        joblib.dump({"model": model, "scores": scores}, temp, compress=3)
    os.replace(temp.name, MODEL)


if __name__ == "__main__":
    train()
