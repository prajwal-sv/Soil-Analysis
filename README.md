# Crop Recommendation

A small web application that uses soil and climate measurements to recommend a crop. It compares and tunes several machine-learning classifiers using the bundled dataset, then serves the selected model through a Django API and React form.

## Project structure

```text
backend/
  api/
    data/Crop_recommendation.csv
    ml/
      features.py       # Input columns used by training and prediction
      train.py          # Compare models, tune parameters, and save reports
      predictor.py      # Load the selected model for the API
    models.py            # Saves recommendation history
    views.py             # Crop recommendation API
  soil_analysis/
    settings.py
frontend/
  src/
    components/SoilForm.js
    components/Results.js
```

## How model selection works

The CSV contains 2,200 examples, seven numeric measurements, and 22 crop labels. Training uses:

1. A stratified 80/20 train/test split, so each crop is represented in both sets.
2. A simple most-frequent baseline, plus Logistic Regression, K-Nearest Neighbors, Support Vector Machine, Random Forest, Extra Trees, and Histogram Gradient Boosting.
3. `GridSearchCV` with stratified 5-fold cross-validation to tune each model's parameters.
4. Macro-F1 to select the best model, with accuracy used to break ties. The test set is held back until final evaluation.
5. Scikit-learn `Pipeline`s. Scalers are fitted inside each training fold for algorithms that need them, preventing data leakage.

Macro-F1 scores each crop class equally. This dataset is balanced, so accuracy is also useful to review. A high score on this dataset does not guarantee accuracy on different farms or regions; evaluate with representative local data before relying on recommendations.

The current reproducible run selected Random Forest (150 trees): 0.9937 mean cross-validation macro-F1 and 0.9955 accuracy on the held-out 440-row test set. These are results on the bundled dataset, not a guarantee of field accuracy.

## Run locally

Use Python 3.11 or newer and Node.js 16 or newer.

### 1. Install and start the backend

```powershell
cd backend
$env:DJANGO_DEBUG = "true"
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python -m api.ml.train
python manage.py runserver
```

The first training run compares the candidate models and saves the best model plus `model_comparison.csv` and `training_report.json` in `backend/api/ml/artifacts/`. It takes a few minutes. If you have limited memory, train with one worker:

```powershell
python -m api.ml.train --jobs 1
```

The API runs at `http://127.0.0.1:8000`.

### 2. Start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm start
```

The frontend runs at `http://localhost:5000` and proxies API requests to Django. To use a separately hosted API, set `REACT_APP_API_BASE_URL` before building the frontend.

## API

`POST /api/recommend-crop/` accepts JSON measurements:

```json
{
  "nitrogen": 90,
  "phosphorus": 42,
  "potassium": 43,
  "ph": 6.5,
  "rainfall": 203,
  "humidity": 82,
  "temperature": 21
}
```

Example response:

```json
{
  "recommended_crop": "rice",
  "model_name": "K-Nearest Neighbors"
}
```

## Run tests

```powershell
cd backend
$env:DJANGO_DEBUG = "true"
python manage.py check
python manage.py test api
python manage.py makemigrations --check --dry-run
```

## Deployment

SQLite is suitable for local development but not persistent production storage. Before deployment, configure a persistent database and set `DJANGO_DEBUG=False`, `DJANGO_SECRET_KEY`, and `DJANGO_ALLOWED_HOSTS`. The existing Vercel configuration has not been verified as a production deployment.
