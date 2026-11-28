from rest_framework import serializers


class CropRecommendationRequestSerializer(serializers.Serializer):
    nitrogen = serializers.FloatField(min_value=0)
    phosphorus = serializers.FloatField(min_value=0)
    potassium = serializers.FloatField(min_value=0)
    ph = serializers.FloatField(min_value=0, max_value=14)
    rainfall = serializers.FloatField(min_value=0)
    humidity = serializers.FloatField(min_value=0, max_value=100)
    temperature = serializers.FloatField(min_value=-50, max_value=60)


class CropRecommendationResponseSerializer(serializers.Serializer):
    recommended_crop = serializers.CharField()
    model_name = serializers.CharField()
