# Deploy to Vercel

Vercel [Services](https://vercel.com/docs/services) deploy the frontend and backend from this repository under one domain. Vercel currently lists Services as a beta feature. The backend builds the trained model during deployment; PostgreSQL stores recommendation history because Vercel's local filesystem is not persistent.

## 1. Create a PostgreSQL database

Create a hosted PostgreSQL database, such as a Neon database, and copy its connection URL. Keep the URL private.

## 2. Add Vercel environment variables

Import the Git repository into Vercel using the repository root as the project root. Keep the root directory as `.`; the service roots and routes are already configured in `vercel.json`.

Add these variables to the Vercel project before deploying:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | The hosted PostgreSQL connection URL |
| `DJANGO_DEBUG` | `False` |
| `DJANGO_SECRET_KEY` | A new, private random Django secret |
| `DJANGO_ALLOWED_HOSTS` | `.vercel.app` and any custom domain, comma-separated |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | `https://*.vercel.app` and any custom domains as `https://domain`, comma-separated |

Generate a secret locally with `python -c "import secrets; print(secrets.token_urlsafe(50))"` and paste the result into Vercel's environment-variable settings. Do not commit it.

Use separate PostgreSQL databases for Preview and Production deployments where possible. Do not put database URLs or secret keys in source files.

## 3. Deploy

Deploy from the repository root. Vercel builds the React app and trains the crop model as part of the backend service build. The first deployment can take a few minutes while the model is tuned.

The rewrite rules send `/api/`, `/admin/`, and Django admin assets under `/static/admin/` to the backend. React assets under `/static/` and other routes go to the frontend.

## 4. Apply database migrations

Install the backend dependencies locally, link the repository to the Vercel project with the Vercel CLI, then run the production migration:

```powershell
python -m pip install -r backend/requirements.txt
npx vercel@latest link
npx vercel@latest env run -e production -- python backend/manage.py migrate
```

Run this again after deploying future database migrations. Do not use the local SQLite database for production.

## Local development

See [the project README](../README.md) for local setup, model training, and test commands.
