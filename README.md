# Soil Analysis — Crop Recommendation

An explainable crop-recommendation demo: enter seven soil and climate measurements, get the crop label predicted by a trained classifier, and inspect how the candidate models were evaluated.

> **Important:** The scores below describe the bundled dataset and a fixed test split. They do not guarantee accuracy, yield, or profitability on a real farm. Validate with representative local field data before using recommendations to make planting decisions.

## What the project does

- Accepts nitrogen, phosphorus, potassium, temperature, humidity, soil pH, and rainfall values.
- Predicts one of 22 crop labels with a trained scikit-learn model.
- Shows the training dataset, model comparison, cross-validation results, and feature importance in the frontend.
- Stores submitted recommendations through a Django API.

## Current model result

The bundled CSV has **2,200 rows**: 22 crop classes with 100 examples per class. With the current training code and seed (`42`), the selected Random Forest achieved:

- **438 / 440 correct** on the stratified held-out test split: **99.55% accuracy** and **99.55% macro-F1**.
- **99.37% mean macro-F1** and **99.38% mean accuracy** across stratified 5-fold cross-validation on the training split.
- A most-frequent baseline of **4.55% cross-validation accuracy** on the balanced 22-class dataset.

The hold-out result means the model got 438 of those 440 rows right. It is not a promise that 99.55% of recommendations will be correct for new locations, seasons, measurement methods, or crop varieties. The test score can also change if the CSV, code, library versions, or random seed changes.

### Results for every candidate

The table reports each candidate's **mean cross-validation scores** on the training split; parameterized candidates show their best settings. Accuracy is the share of rows classified correctly. Macro-F1 computes an F1 score for each crop and gives every crop equal weight. Only the selected model is evaluated on the held-out split; the test data is kept as a final check, not another tuning metric.

| Candidate | CV accuracy | CV macro-F1 | Best parameters found |
| --- | ---: | ---: | --- |
| Random Forest | 99.38% | 99.37% | `n_estimators=150`, `max_depth=None`, `max_features=sqrt`, `min_samples_leaf=1` |
| Extra Trees | 99.26% | 99.26% | `n_estimators=300`, `max_depth=None`, `max_features=sqrt`, `min_samples_leaf=1` |
| Histogram Gradient Boosting | 99.20% | 99.21% | `learning_rate=0.05`, `max_iter=100`, `max_leaf_nodes=31` |
| Support Vector Machine | 98.58% | 98.57% | `kernel=linear`, `C=10` |
| Logistic Regression | 97.73% | 97.70% | `C=10` |
| K-Nearest Neighbors | 97.56% | 97.54% | `n_neighbors=5`, `weights=distance`, `p=1` |
| Baseline (most frequent) | 4.55% | 0.40% | No tunable parameters |

`max_depth=None` lets the tree grow without a preset depth limit. `max_features=sqrt` considers a square-root-sized subset of features at each split. `min_samples_leaf=1` allows a leaf to represent one training example. For K-Nearest Neighbors, `p=1` is Manhattan distance; distance weighting gives closer neighbors more influence. `C` controls regularization for Logistic Regression and the SVM.

These are the best values found **inside the search spaces below**, not proof that they are universally optimal:

| Candidate | Parameters searched |
| --- | --- |
| Logistic Regression | `C`: 0.1, 1, 10 |
| K-Nearest Neighbors | `n_neighbors`: 3, 5, 7, 9; `weights`: uniform or distance; `p`: 1 or 2 |
| Support Vector Machine | RBF or linear kernel; `C`: 0.1, 1, 10, 100; RBF `gamma`: scale or auto |
| Random Forest / Extra Trees | `n_estimators`: 150 or 300; `max_depth`: unlimited or 20; `min_samples_leaf`: 1 or 2; `max_features`: sqrt |
| Histogram Gradient Boosting | `max_iter`: 100 or 200; `learning_rate`: 0.05 or 0.1; `max_leaf_nodes`: 15 or 31 |
| Baseline | Fixed most-frequent-class prediction |

Random Forest won because it had the highest mean cross-validation macro-F1. Macro-F1 is the selection metric; cross-validation accuracy only breaks a tie. Its 150 trees combine different decision trees' votes, while the tuned split settings control tree growth and feature sampling.

Why is the score so high? In this benchmark, the seven measurements carry strong patterns associated with the dataset's crop labels, and the tuned Random Forest can represent nonlinear combinations of those measurements. The balanced class counts and duplicate checks rule out a majority-class shortcut or identical train/test rows as the explanation. The result is still an in-source random-split score; it can be much lower on genuinely different farms or seasons.

### How the evaluation works

```mermaid
flowchart LR
    D["2,200 labelled rows"] --> S{"Stratified 80/20 split"}
    S --> T["1,760 training rows"]
    S --> H["440 held-out rows"]
    T --> CV["Stratified 5-fold cross-validation"]
    CV --> G["Tune 7 candidate algorithms"]
    G --> W["Select by mean CV macro-F1"]
    W --> F["Refit winner on training rows"] --> E["Evaluate winner on held-out rows"]
    H --> E
```

1. The split is stratified so all 22 crop labels are represented in training and test data.
2. Grid search tunes each parameterized candidate using only the training split and the same five stratified folds; the fixed baseline is scored on those folds too.
3. Preprocessing for Logistic Regression, K-Nearest Neighbors, and SVM is inside a scikit-learn pipeline, so scaling is fit within each training fold.
4. The model with the highest mean CV macro-F1 is selected; CV accuracy is the tie-breaker.
5. The selected model is evaluated on the held-out test rows after tuning. The current report records **438 correct predictions out of 440**.

The training report also checks duplicate rows and identical measurement vectors. In the current CSV, there are no duplicate full rows, no repeated measurement vectors, and no identical feature vectors shared between the training and held-out splits. These checks reduce one common source of inflated test scores; they do not prove that the dataset represents real-world farming conditions.

The held-out rows are sampled from the same source dataset as the training rows. This checks performance on unseen rows from a similar distribution, not on a new farm or season. A stronger field validation should hold out entire farms, regions, or seasons and compare predictions with expert-labelled outcomes.

The fixed `random_state=42` makes the split, folds, and seeded classifiers repeatable for the same data and software environment. To produce a fresh report and model, run:

```powershell
cd backend
$env:DJANGO_DEBUG = "true"
python -m api.ml.train --jobs 1
```

The generated `training_report.json`, `model_comparison.csv`, and `crop_recommender.joblib` are written to `backend/api/ml/artifacts/`. These are generated files; the build/training command recreates them from the bundled CSV.

## Dataset inputs and observed ranges

The frontend displays these observed min–max values and an example for each input. **Observed ranges are not agronomic target ranges or hard validation limits.** Values outside them may be unfamiliar to the model. Enter nutrient measurements using the same units as the source dataset.

| Input | Observed dataset range | Example |
| --- | ---: | ---: |
| Nitrogen (N) | 0–140 | 90 |
| Phosphorus (P) | 5–145 | 42 |
| Potassium (K) | 5–205 | 43 |
| Temperature | 8.83–43.68 °C | 21 °C |
| Humidity | 14.26–99.98% | 82% |
| Soil pH | 3.50–9.94 | 6.5 |
| Rainfall | 20.21–298.56 mm | 203 mm |

The API also checks basic input bounds: N/P/K/rainfall must be non-negative; temperature must be between -50 and 60 °C; humidity between 0 and 100%; and pH between 0 and 14. These checks do not imply that every accepted value is represented by the training data.

## Project structure

```text
backend/
  api/
    data/                # Bundled labelled training CSV
    migrations/          # Database schema history
    ml/                  # Training, prediction, report generation
    models.py            # Saved recommendation records
    views.py             # Django API endpoints
  soil_analysis/         # Django settings, URLs, and WSGI entry point
  manage.py
  requirements.txt
frontend/
  public/
  src/
    components/          # Soil form, result, shared layout and cards
    pages/               # Recommend, Dataset, Model, and How it works routes
    services/            # API client
docs/
  DEPLOYMENT.md          # Vercel and PostgreSQL setup
vercel.json              # Vercel frontend/backend services and routes
```

## Run locally

Use Python 3.11 or newer and Node.js 16 or newer. Open two PowerShell terminals from the repository root.

### 1. Set up and start the backend

In the first terminal:

```powershell
cd backend
$env:DJANGO_DEBUG = "true"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
```

Train the model once if `backend/api/ml/artifacts/crop_recommender.joblib` is missing. This compares the candidates and may take a few minutes:

```powershell
python -m api.ml.train --jobs 1
```

Then start Django:

```powershell
python manage.py runserver
```

The API is available at `http://127.0.0.1:8000`.

### 2. Set up and start the frontend

In the second terminal:

```powershell
cd frontend
npm install
npm start
```

Open `http://localhost:5000`. The development server proxies API requests to Django. If PowerShell blocks virtual-environment activation, allow it for the current terminal only with `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`, then activate again.

## API example

`POST /api/recommend-crop/` accepts seven numeric measurements:

```json
{
  "nitrogen": 90,
  "phosphorus": 42,
  "potassium": 43,
  "temperature": 21,
  "humidity": 82,
  "ph": 6.5,
  "rainfall": 203
}
```

Example response:

```json
{
  "recommended_crop": "rice",
  "model_name": "Random Forest"
}
```

`GET /api/model-overview/` returns the generated dataset summary, feature ranges, cross-validation comparison, selected-model test metrics, best parameters, and (when supported by the selected estimator) feature importances.

## Tests

From the repository root:

```powershell
cd backend
$env:DJANGO_DEBUG = "true"
python manage.py check
python manage.py test api
python manage.py makemigrations --check --dry-run
```

## Deployment

The project is configured for Vercel Services, with React frontend and Django API services. Production recommendation history uses PostgreSQL; local development uses SQLite. See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for environment variables, database setup, deployment, and migrations.
