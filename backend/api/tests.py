from unittest.mock import patch

from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from .models import CropRecommendation
from .ml.features import FEATURE_COLUMNS
from .ml.predictor import recommend_crop as predict_crop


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
