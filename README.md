# Marketing Predictor (AdPulse)

AdPulse is a browser-based app for reviewing social media ad drafts. It gives a deterministic score, a bounded engagement estimate, platform-fit suggestions, and optional AI rewrite help.

The app is useful as a demo and decision-support tool, but it is not a validated production prediction system.

Current status:

- The heuristic model is the only fully working prediction path out of the box.
- The ML backend files are included as a future upgrade path, but the frontend currently uses the heuristic model only.

## What It Does

- Scores ad drafts with a transparent heuristic model.
- Estimates engagement using score plus reference baselines.
- Uses real `Live.csv` averages to calibrate post-format impact for `video`, `photo`, `status`, and `link`.
- Recommends better platform fit using the same scoring logic shown in the UI.
- Stores users, history, and API key locally in the browser.
- Supports AI rewrite suggestions and AI-generated tips with an Anthropic API key.

## Project Files

- `index.html`
  Redirect entry point for the project folder.
- `marketing-predictor (1).html`
  Main application file containing the full UI, styles, and client-side logic.
- `evaluate-predictor.js`
  Local sanity-check script for the scoring logic.
- `build-live-format-stats.py`
  Script for rebuilding post-format calibration stats from the zipped `Live.csv` dataset.
- `ml_utils.py`
  Shared text-feature helpers for ML data preparation.
- `prepare_training_data.py`
  Converts a labeled raw CSV into a prepared training dataset with engineered features.
- `train_model.py`
  Trains an XGBoost regressor and writes a `.joblib` model plus metrics JSON.
- `ml_api_server.py`
  FastAPI server that loads the trained model and exposes `POST /predict`.
- `requirements.txt`
  Python dependencies for the ML training and serving path.
- `README.md`
  Project documentation.

## How To Run

1. Open `index.html` inside the `Marketing_predictor` folder.
2. Or open `marketing-predictor (1).html` directly in a browser.
3. Sign in or use the demo login.
4. Open the **Ad Predictor** page.
5. Fill in the ad details and run a prediction.

You can also open the workspace-level `index.html` if you want to launch the project from the repository root.

## Predictor Model

The current model is partly heuristic and partly dataset-calibrated.

- Heuristic factors:
  platform, topic, sentiment, campaign phase, emotion, text length, question usage, CTA usage, and hashtag balance
- Dataset-backed factor:
  post format from `Live.csv` for Facebook-calibrated format behavior only

Implementation note:

- Topic-platform fit is handled with an explicit heuristic map instead of a hidden global bonus, so recommendations remain consistent with the score logic.
- Negative sentiment is still scored slightly above neutral because problem-solving content can attract attention on social platforms.
- The engagement estimate is bounded and intentionally conservative, but it now reacts a bit more strongly to score changes than before.

Important limitation:

- The provided dataset does not contain all app inputs together, such as full ad text, platform, topic, and labeled outcomes in one training table.
- Because of that, the full predictor is not a fully trained ML model yet.
- The UI intentionally avoids claiming validated accuracy.
- `Live.csv` is used only as a Facebook-derived format reference. It is not treated as a universal calibration source for all platforms.

The project now includes the full ML upgrade scaffold from the upgrade guide:

- labeled data preparation
- feature engineering
- XGBoost training
- FastAPI serving
- frontend ML API integration with heuristic fallback

## Dataset Support

The project currently uses the zipped dataset you provided:

- Source example:
  `c:\Users\Polak\Downloads\archive (3).zip`
- CSV inside archive:
  `Live.csv`

That dataset is used to calibrate format performance with shrinkage so very small categories do not dominate the score.

The notebook file you shared is useful for exploration, but it references a different dataset structure and is not used directly by the app.

## Local Checks

Run the predictor sanity checks:

```bash
node evaluate-predictor.js
```

This verifies behaviors such as:

- improved copy should score above a weaker baseline
- too many hashtags should be penalized
- platform recommendations should match the displayed scoring logic
- video should score above photo for the same draft when format is the main difference
- Facebook-derived format boosts should not leak into other platforms

## ML Upgrade Workflow

### 1. Install Python dependencies

```bash
pip install -r requirements.txt
```

### 2. Prepare labeled training data

Your raw CSV should include at least:

- `ad_text`
- `platform`
- `format`
- `topic`
- `sentiment`
- `phase`
- `emotion`
- `engagement_rate`

Optional:

- `hashtags`

Prepare the feature dataset:

```bash
python prepare_training_data.py raw_labeled_posts.csv training_data.csv
```

### 3. Train the ML model

```bash
python train_model.py training_data.csv
```

This writes:

- `engagement_model.joblib`
- `training_metrics.json`

### 4. Start the local ML API

```bash
uvicorn ml_api_server:app --reload
```

Default local endpoint:

- `http://127.0.0.1:8000/predict`

### 5. Connect the frontend

The frontend is not currently wired to call the ML API.

If you want to enable the ML path later, use the backend files in this project as the starting point and connect the browser app to `POST /predict`.

## Rebuild Format Stats

To regenerate the format calibration values from the zip dataset:

```bash
python build-live-format-stats.py "c:\Users\Polak\Downloads\archive (3).zip"
```

The script prints JSON with:

- overall engagement summary
- per-format counts
- raw means
- shrinkage-adjusted means
- score boosts used by the app

## ML API Contract

The frontend sends these fields to `POST /predict`:

- `platform`
- `format`
- `topic`
- `sentiment`
- `phase`
- `emotion`
- `text_length`
- `word_count`
- `has_question`
- `has_exclamation`
- `cta_count`
- `hashtag_count`
- `avg_word_length`
- `sentence_count`
- `uppercase_ratio`
- `digit_count`
- `emoji_count`
- `text_length_squared`

The API returns:

```json
{ "engagement_rate": 0.1234 }
```


## AI Features

The app supports:

- `Generate AI Improvement`
- `Generate Personalized AI Tips`

To use them:

1. Enter an Anthropic API key in the app.
2. Run the AI action you want.

Notes:

- The key is stored in browser `localStorage`.
- This is convenient for local testing, but not suitable for production security.
- For production use, AI requests should go through a backend.

## Troubleshooting

### The page does not open

- Open `Marketing_predictor/index.html`.
- If needed, open `marketing-predictor (1).html` directly.

### The score looks unchanged

- Change at least one meaningful input such as platform, format, topic, ad text, CTA wording, or hashtags.

### AI requests fail

- Check the API key.
- Check internet access.
- Check whether browser or network policy is blocking the request.

### ML API requests fail

- Check that `uvicorn ml_api_server:app --reload` is running.
- Check that `engagement_model.joblib` exists.
- Check that the `ML API URL` field points to the correct server.
- If the ML API is down, the app should continue working with heuristic fallback.

## Security Notes

- This is a client-side demo project.
- Browser-side API requests expose request context to the client.
- Do not hardcode secrets into source files.

## Future Improvements

- Move AI calls to a backend service.
- Add export and import for analysis history.
- Add UI explanations for score breakdowns.
- Collect more labeled post data and improve model quality over time.
- Add A/B evaluation comparing heuristic vs ML predictions on held-out real posts.
