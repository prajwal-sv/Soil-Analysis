import logging

from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .ml.predictor import load_training_report, recommend_crop
from .models import CropRecommendation
from .serializers import (
    CropRecommendationRequestSerializer,
    CropRecommendationResponseSerializer,
)

logger = logging.getLogger(__name__)


class CropRecommendationView(APIView):
    parser_classes = (JSONParser, FormParser, MultiPartParser)

    def post(self, request, format=None):
        request_serializer = CropRecommendationRequestSerializer(data=request.data)
        if not request_serializer.is_valid():
            return Response(
                {
                    'detail': 'Invalid soil measurements.',
                    'errors': request_serializer.errors,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        measurements = request_serializer.validated_data
        try:
            recommended_crop, model_name = recommend_crop(measurements)
            CropRecommendation.objects.create(
                **measurements,
                recommended_crop=recommended_crop,
                model_name=model_name,
            )
        except FileNotFoundError as error:
            return Response(
                {'detail': str(error)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except Exception:
            logger.exception('Could not generate crop recommendation')
            return Response(
                {'detail': 'Could not generate a crop recommendation.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        response_serializer = CropRecommendationResponseSerializer(
            data={
                'recommended_crop': recommended_crop,
                'model_name': model_name,
            }
        )
        if not response_serializer.is_valid():
            logger.error('Crop recommendation response was invalid: %s', response_serializer.errors)
            return Response(
                {'detail': 'Could not format crop recommendation.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        return Response(response_serializer.data, status=status.HTTP_200_OK)


class ModelOverviewView(APIView):
    def get(self, request, format=None):
        try:
            report = load_training_report()
        except FileNotFoundError as error:
            return Response(
                {'detail': str(error)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except (OSError, ValueError):
            logger.exception('Could not load crop model evaluation report')
            return Response(
                {'detail': 'Could not load model performance information.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(report, status=status.HTTP_200_OK)
