from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0001_initial'),
    ]

    operations = [
        migrations.RenameModel(
            old_name='SoilAnalysis',
            new_name='CropRecommendation',
        ),
        migrations.RemoveField(
            model_name='croprecommendation',
            name='soil_image',
        ),
        migrations.RemoveField(
            model_name='croprecommendation',
            name='soil_type',
        ),
        migrations.AddField(
            model_name='croprecommendation',
            name='model_name',
            field=models.CharField(default='Unknown', max_length=100),
            preserve_default=False,
        ),
    ]
