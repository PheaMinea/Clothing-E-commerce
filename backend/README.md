# Backend operations

## Local setup

Create `backend/.env` from `.env.example` and set local values. Keep `.env` out
of source control. Production startup requires explicit database, JWT, payment,
frontend, and CORS configuration.

## Database migrations

Schema changes are not run when `app.main` is imported. After reviewing the
target database and taking the deployment's normal backup, run
`python run_migrations.py` from `backend/`. The script refuses to run unless the
connected MySQL database is `ecommerce_db`, and applies numbered SQL files from
`migrations/` in filename order. It is an operator command, not an app startup
hook. Do not run it against a database whose target/schema has not been checked.

## Admin provisioning

Existing admin accounts are left untouched. To create an initial account on
purpose, set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then run
`python bootstrap_admin.py` from `backend/`. The script does not change an
existing account.

## Run the API

After the schema is prepared and environment values are set, run
`python -m uvicorn app.main:app --reload --port 8000` from `backend/`.

KHQR webhook processing remains disabled until the merchant's official
signature contract is available and implemented. Payment verification only
finalizes orders when the provider response includes matching amount and USD
currency fields.
