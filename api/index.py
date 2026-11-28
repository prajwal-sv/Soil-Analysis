import os
import sys
from pathlib import Path

backend_directory = Path(__file__).resolve().parent.parent / 'backend'
sys.path.insert(0, str(backend_directory))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'soil_analysis.settings')

from django.core.wsgi import get_wsgi_application

app = get_wsgi_application()
