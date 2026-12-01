from contextlib import asynccontextmanager

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .data import FEATURES, MODEL, ROOT, load_sales


@asynccontextmanager
async def lifespan(app):
    data = load_sales()
    app.state.options = {c: set(data[c]) for c in FEATURES[1:]}
    app.state.releases = data.drop(columns="Rank").to_json(orient="split", index=False)
    app.state.artifact = joblib.load(MODEL) if MODEL.exists() else None
    yield


app = FastAPI(title="Sales Atlas", lifespan=lifespan)


class Profile(BaseModel):
    Year: int = Field(ge=1980, le=2100)
    Platform: str
    Genre: str
    Publisher: str


@app.get("/api/releases")
def releases():
    return Response(app.state.releases, media_type="application/json")


@app.post("/api/predict")
def predict(profile: Profile):
    for field, choices in app.state.options.items():
        if getattr(profile, field) not in choices:
            raise HTTPException(422, f"Unknown {field.lower()}")
    artifact = app.state.artifact
    if artifact is None:
        raise HTTPException(503, "Train the model and restart the server.")
    row = pd.DataFrame([profile.model_dump()], columns=FEATURES)
    return {"sales": float(artifact["model"].predict(row)[0]), "scores": artifact["scores"]}


dist = ROOT / "frontend" / "dist"
if dist.exists():
    app.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
