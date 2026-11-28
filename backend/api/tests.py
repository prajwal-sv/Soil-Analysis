import json
import os
import tempfile
from pathlib import Path
from unittest.mock import patch

import joblib
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from .models import CropRecommendation
from .ml.features import FEATURE_COLUMNS
from .ml.predictor import (
    load_model,
    load_training_report,
    recommend_crop as predict_crop,
)


class CropRecommendationAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.recommendation_url = reverse('recommend_crop')
        self.valid_measurements = {
            'nitrogen': 90,
            'phosphorus': 42,
            'potassium': 43,
            'ph': 6.5,
            'rainfall': 203,
            'humidity': 82,
            'temperature': 21,
        }

    @patch('api.views.recommend_crop', return_value=('rice', 'K-Nearest Neighbors'))
    def test_valid_measurements_return_and_save_crop(self, recommend_crop):
        response = self.client.post(
            self.recommendation_url,
            self.valid_measurements,
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data,
            {
                'recommended_crop': 'rice',
                'model_name': 'K-Nearest Neighbors',
            },
        )
        recommend_crop.assert_called_once()
        analysis = CropRecommendation.objects.get()
        self.assertEqual(analysis.recommended_crop, 'rice')
        self.assertEqual(analysis.model_name, 'K-Nearest Neighbors')

    @patch(
        'api.views.recommend_crop',
        side_effect=FileNotFoundError('Train the model before requesting recommendations.'),
    )
    def test_missing_trained_model_returns_actionable_error(self, recommend_crop):
        response = self.client.post(
            self.recommendation_url,
            self.valid_measurements,
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertIn('Train the model', response.data['detail'])
        self.assertFalse(CropRecommendation.objects.exists())

    def test_missing_or_out_of_range_measurements_are_rejected(self):
        missing_field_response = self.client.post(
            self.recommendation_url,
            {'nitrogen': 40},
            format='json',
        )
        invalid_value_response = self.client.post(
            self.recommendation_url,
            {**self.valid_measurements, 'humidity': 101},
            format='json',
        )

        self.assertEqual(missing_field_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(invalid_value_response.status_code, status.HTTP_400_BAD_REQUEST)

    @patch('api.ml.predictor.load_model')
    def test_predictor_uses_training_feature_order(self, load_model):
        class FakeModel:
            def predict(self, features):
                self.features = features.copy()
                return ['rice']

        model = FakeModel()
        load_model.return_value = {
            'model': model,
            'model_name': 'test model',
            'feature_columns': list(FEATURE_COLUMNS),
        }

        crop, _ = predict_crop(self.valid_measurements)

        self.assertEqual(crop, 'rice')
        self.assertEqual(
            list(model.features.columns),
            ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'],
        )
        self.assertEqual(
            model.features.iloc[0].tolist(),
            [90, 42, 43, 21, 82, 6.5, 203],
        )

    @patch(
        'api.views.load_training_report',
        return_value={
            'selected_model': 'Random Forest',
            'dataset': {'rows': 2200, 'crop_count': 22},
            'model_comparison': [],
        },
    )
    def test_model_overview_returns_training_report(self, load_training_report):
        response = self.client.get(reverse('model_overview'))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['selected_model'], 'Random Forest')
        self.assertEqual(response.data['dataset']['rows'], 2200)
        load_training_report.assert_called_once()

    def test_training_report_refreshes_after_a_retrain(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            report_path = Path(temporary_directory) / 'training_report.json'
            with patch('api.ml.predictor.DEFAULT_REPORT_PATH', report_path):
                report_path.write_text(
                    json.dumps({'selected_model': 'first', 'model_comparison': []}),
                    encoding='utf-8',
                )
                self.assertEqual(load_training_report()['selected_model'], 'first')
                report_path.write_text(
                    json.dumps({'selected_model': 'updated', 'model_comparison': []}),
                    encoding='utf-8',
                )
                self.assertEqual(load_training_report()['selected_model'], 'updated')

    def test_model_cache_refreshes_when_training_replaces_the_artifact(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            model_path = Path(temporary_directory) / 'crop_recommender.joblib'
            artifact = {'feature_columns': list(FEATURE_COLUMNS), 'model_name': 'first'}
            joblib.dump(artifact, model_path)
            with patch.dict(os.environ, {'CROP_MODEL_PATH': str(model_path)}):
                self.assertEqual(load_model()['model_name'], 'first')
                modified_ns = model_path.stat().st_mtime_ns + 1_000_000_000
                joblib.dump({**artifact, 'model_name': 'updated'}, model_path)
                os.utime(model_path, ns=(modified_ns, modified_ns))
                self.assertEqual(load_model()['model_name'], 'updated')

    @patch(
        'api.views.load_training_report',
        side_effect=FileNotFoundError('Train the model first.'),
    )
    def test_missing_model_report_returns_actionable_error(self, load_training_report):
        response = self.client.get(reverse('model_overview'))

        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(response.data['detail'], 'Train the model first.')
        load_training_report.assert_called_once()
