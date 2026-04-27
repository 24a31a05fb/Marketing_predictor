from __future__ import annotations

import argparse
import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from xgboost import XGBRegressor


NUM_COLS = [
    "text_length",
    "word_count",
    "has_question",
    "has_exclamation",
    "cta_count",
    "hashtag_count",
    "avg_word_length",
    "sentence_count",
    "uppercase_ratio",
    "digit_count",
    "emoji_count",
    "text_length_squared",
]
CAT_COLS = ["platform", "format", "topic", "sentiment", "phase", "emotion"]
TARGET = "engagement_rate"


def train_model(df: pd.DataFrame) -> tuple[Pipeline, dict[str, float]]:
    X = df[NUM_COLS + CAT_COLS]
    y = df[TARGET].clip(0.0, 0.5)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    preprocessor = ColumnTransformer(
        [
            ("num", "passthrough", NUM_COLS),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CAT_COLS),
        ]
    )
    model = Pipeline(
        [
            ("prep", preprocessor),
            (
                "xgb",
                XGBRegressor(
                    n_estimators=300,
                    max_depth=6,
                    learning_rate=0.05,
                    subsample=0.8,
                    colsample_bytree=0.8,
                    random_state=42,
                ),
            ),
        ]
    )

    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    metrics = {
        "rows": int(len(df)),
        "mae": float(mean_absolute_error(y_test, preds)),
        "r2": float(r2_score(y_test, preds)),
    }
    return model, metrics


def main() -> int:
    parser = argparse.ArgumentParser(description="Train the AdPulse engagement model.")
    parser.add_argument("training_csv", help="Prepared training CSV path.")
    parser.add_argument(
        "--model-out",
        default="engagement_model.joblib",
        help="Where to save the trained model.",
    )
    parser.add_argument(
        "--metrics-out",
        default="training_metrics.json",
        help="Where to save evaluation metrics.",
    )
    args = parser.parse_args()

    df = pd.read_csv(Path(args.training_csv))
    model, metrics = train_model(df)
    joblib.dump(model, args.model_out)
    Path(args.metrics_out).write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    print(f"Model saved to {args.model_out}")
    print(json.dumps(metrics, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
