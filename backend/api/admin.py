from django.contrib import admin
from .models import CropRecommendation


@admin.register(CropRecommendation)
class CropRecommendationAdmin(admin.ModelAdmin):
    list_display = ('id', 'recommended_crop', 'model_name', 'created_at')
    list_filter = ('recommended_crop', 'model_name', 'created_at')
    search_fields = ('recommended_crop', 'model_name')
    readonly_fields = ('created_at',)
