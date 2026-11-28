"""
URL configuration for soil_analysis project.
"""
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse

# Simple view to handle the root URL
def home_view(request):
    return JsonResponse({
        "status": "success",
        "message": "Crop Recommendation API is running",
        "endpoints": {
            "recommend_crop": "/api/recommend-crop/",
            "admin": "/admin/"
        }
    })

urlpatterns = [
    path('', home_view, name='home'),
    path('admin/', admin.site.urls),
    path('api/', include('api.urls')),
]
