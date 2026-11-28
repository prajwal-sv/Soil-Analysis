# Deployment notes

The app now serves a trained scikit-learn crop recommendation pipeline. The selected model is written to `backend/api/ml/artifacts/crop_recommender.joblib`, which is ignored by Git. Train it in the deployment build, or provide it through `CROP_MODEL_PATH`.

The current SQLite database is a local file and is not appropriate for persistent production history. Configure a persistent database, set `DJANGO_DEBUG=False`, `DJANGO_SECRET_KEY`, and `DJANGO_ALLOWED_HOSTS`, and validate the frontend/API URLs on the selected host before deployment.

See [README.md](./README.md) for model training and local run instructions. The existing Vercel configuration is not verified.
