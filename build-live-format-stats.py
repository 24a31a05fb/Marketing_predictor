import json
import sys
import zipfile
from pathlib import Path

import pandas as pd


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python build-live-format-stats.py <path-to-archive.zip>")
        return 1

    zip_path = Path(sys.argv[1])
    if not zip_path.exists():
        print(f"Zip file not found: {zip_path}")
        return 1

    with zipfile.ZipFile(zip_path) as zf:
        csv_name = next((name for name in zf.namelist() if name.lower().endswith(".csv")), None)
        if not csv_name:
            print("No CSV file found inside the zip archive.")
            return 1
        with zf.open(csv_name) as f:
            df = pd.read_csv(f)

    status_cols = [c for c in df.columns if c.startswith("status_type_")]
    if not status_cols:
        print("No status_type_* columns found. This dataset is not the expected Live.csv format.")
        return 1

    engagement = df["num_reactions"] + df["num_comments"] + df["num_shares"]
    overall_mean = float(engagement.mean())
    overall_p75 = float(engagement.quantile(0.75))
    overall_p90 = float(engagement.quantile(0.9))
    shrinkage_k = 250

    output = {
        "source": str(zip_path),
        "csv_name": csv_name,
        "overall_mean": overall_mean,
        "overall_p75": overall_p75,
        "overall_p90": overall_p90,
        "shrinkage_k": shrinkage_k,
        "formats": {},
    }

    for col in status_cols:
        name = col.replace("status_type_", "")
        subset = engagement[df[col] > 0.5]
        count = int(subset.shape[0])
        mean = float(subset.mean())
        adjusted_mean = ((mean * count) + (overall_mean * shrinkage_k)) / (count + shrinkage_k)
        score_boost = round((adjusted_mean - overall_mean) * 220, 2)
        output["formats"][name] = {
            "count": count,
            "mean": mean,
            "adjusted_mean": adjusted_mean,
            "score_boost": score_boost,
        }

    print(json.dumps(output, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
