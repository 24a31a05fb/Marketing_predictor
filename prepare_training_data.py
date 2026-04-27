from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd

from ml_utils import compute_text_features, clip_rate


REQUIRED_COLUMNS = [
    "ad_text",
    "platform",
    "format",
    "topic",
    "sentiment",
    "phase",
    "emotion",
    "engagement_rate",
]


def prepare_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    missing = [column for column in REQUIRED_COLUMNS if column not in df.columns]
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(missing)}")

    if "hashtags" not in df.columns:
        df["hashtags"] = ""

    feature_rows = [
        compute_text_features(str(row.get("ad_text", "")), str(row.get("hashtags", "")))
        for _, row in df.iterrows()
    ]
    features = pd.DataFrame(feature_rows)
    prepared = pd.concat([df.reset_index(drop=True), features], axis=1)
    prepared["engagement_rate"] = prepared["engagement_rate"].astype(float).map(clip_rate)
    return prepared


def main() -> int:
    parser = argparse.ArgumentParser(description="Prepare labeled AdPulse training data.")
    parser.add_argument("input_csv", help="Path to the raw labeled CSV file.")
    parser.add_argument("output_csv", help="Path to write the prepared feature CSV file.")
    args = parser.parse_args()

    input_path = Path(args.input_csv)
    output_path = Path(args.output_csv)

    df = pd.read_csv(input_path)
    prepared = prepare_dataframe(df)
    prepared.to_csv(output_path, index=False)
    print(f"Prepared {len(prepared)} rows -> {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
