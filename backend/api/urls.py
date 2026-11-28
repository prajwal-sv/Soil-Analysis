from django.urls import path
from .views import CropRecommendationView, ModelOverviewView

urlpatterns = [
    path('recommend-crop/', CropRecommendationView.as_view(), name='recommend_crop'),
    path('model-overview/', ModelOverviewView.as_view(), name='model_overview'),
]
