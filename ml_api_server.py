from __future__ import annotations

import os
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field


MODEL_PATH = Path(os.getenv("ADPULSE_MODEL_PATH", "engagement_model.joblib"))
app = FastAPI(title="AdPulse ML API")
model = joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None


class AdInput(BaseModel):
    platform: str
    format: str
    topic: str
    sentiment: str
    phase: str
    emotion: str
    text_length: int = Field(ge=0)
    word_count: int = Field(ge=0)
    has_question: int = Field(ge=0, le=1)
    has_exclamation: int = Field(ge=0, le=1)
    cta_count: int = Field(ge=0)
    hashtag_count: int = Field(ge=0)
    avg_word_length: float = Field(ge=0)
    sentence_count: int = Field(ge=0)
    uppercase_ratio: float = Field(ge=0)
    digit_count: int = Field(ge=0)
    emoji_count: int = Field(ge=0)
    text_length_squared: int = Field(ge=0)


@app.get("/health")
async def health() -> dict[str, object]:
    return {"ok": model is not None, "model_path": str(MODEL_PATH)}


@app.post("/predict")
async def predict(ad: AdInput) -> dict[str, float]:
    if model is None:
        raise RuntimeError(
            f"Model file not found at {MODEL_PATH}. Train a model before serving predictions."
        )
    df = pd.DataFrame([ad.model_dump()])
    score = float(model.predict(df)[0])
    engagement_rate = max(0.03, min(0.5, score))
    return {"engagement_rate": round(engagement_rate, 4)}
