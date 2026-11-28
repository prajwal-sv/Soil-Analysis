import json
import os
from functools import lru_cache
from pathlib import Path

import joblib
import pandas as pd

from .features import FEATURE_COLUMNS, REQUEST_TO_FEATURE

DEFAULT_MODEL_PATH = Path(__file__).parent / 'artifacts' / 'crop_recommender.joblib'
DEFAULT_REPORT_PATH = Path(__file__).parent / 'artifacts' / 'training_report.json'


@lru_cache(maxsize=1)
def _load_model_cached(model_path, modified_ns):
    """Cache the model artifact until its file changes."""
    model_path = Path(model_path)
    artifact = joblib.load(model_path)
    if artifact.get('feature_columns') != list(FEATURE_COLUMNS):
        raise ValueError('Trained crop model feature order does not match the application.')
    return artifact


def load_model():
    """Load the selected model, refreshing the cache when training replaces it."""
    model_path = Path(os.environ.get('CROP_MODEL_PATH', DEFAULT_MODEL_PATH))
    if not model_path.is_file():
        raise FileNotFoundError(
            'Trained crop model not found. Run "python -m api.ml.train" from the backend folder.'
        )
    return _load_model_cached(str(model_path.resolve()), model_path.stat().st_mtime_ns)


def load_training_report():
    """Load the latest report produced by model training."""
    if not DEFAULT_REPORT_PATH.is_file():
        raise FileNotFoundError(
            'Model evaluation report not found. Run "python -m api.ml.train" from the backend folder.'
        )

    with DEFAULT_REPORT_PATH.open(encoding='utf-8') as report_file:
        report = json.load(report_file)
    if not isinstance(report, dict) or 'model_comparison' not in report:
        raise ValueError('Model evaluation report has an invalid format.')
    return report


def recommend_crop(request_data):
    """Predict the crop label for one validated request."""
    artifact = load_model()
    row = {
        feature: request_data[request_field]
        for feature, request_field in REQUEST_TO_FEATURE.items()
    }
    features = pd.DataFrame([row], columns=FEATURE_COLUMNS)
    return str(artifact['model'].predict(features)[0]), artifact['model_name']
