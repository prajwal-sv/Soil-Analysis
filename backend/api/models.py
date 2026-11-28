from django.db import models


class CropRecommendation(models.Model):
    """A saved crop recommendation and the measurements used to produce it."""

    nitrogen = models.FloatField()
    phosphorus = models.FloatField()
    potassium = models.FloatField()
    ph = models.FloatField()
    rainfall = models.FloatField()
    humidity = models.FloatField()
    temperature = models.FloatField()
    
    recommended_crop = models.CharField(max_length=100)
    model_name = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Recommended Crop: {self.recommended_crop}"
