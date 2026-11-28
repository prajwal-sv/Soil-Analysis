import os
from functools import lru_cache
from pathlib import Path

import joblib
import pandas as pd

from .features import FEATURE_COLUMNS, REQUEST_TO_FEATURE

DEFAULT_MODEL_PATH = Path(__file__).parent / 'artifacts' / 'crop_recommender.joblib'


@lru_cache(maxsize=1)
def load_model():
    """Load the selected, tuned model once per server process."""
    model_path = Path(os.environ.get('CROP_MODEL_PATH', DEFAULT_MODEL_PATH))
    if not model_path.is_file():
        raise FileNotFoundError(
            'Trained crop model not found. Run "python -m api.ml.train" from the backend folder.'
        )

    artifact = joblib.load(model_path)
    if artifact.get('feature_columns') != list(FEATURE_COLUMNS):
        raise ValueError('Trained crop model feature order does not match the application.')
    return artifact


def recommend_crop(request_data):
    """Predict the crop label for one validated request."""
    artifact = load_model()
    row = {
        feature: request_data[request_field]
        for feature, request_field in REQUEST_TO_FEATURE.items()
    }
    features = pd.DataFrame([row], columns=FEATURE_COLUMNS)
    return str(artifact['model'].predict(features)[0]), artifact['model_name']
