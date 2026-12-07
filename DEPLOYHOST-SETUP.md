# LamigLumina — DeployHost deployment

This project now follows the same deployment layout and database-configuration contract as the working LockerLumina template.

## Required layout

Keep the project folders at the repository root:
- `frontend/dist/` — production React build served by the host
- `api/` — PHP API endpoints
- `database.sql` — LamigLumina database schema and sample data

Do not deploy only `frontend/`; the `api/` folder must remain beside it.

## Database configuration

Every database-backed API endpoint loads `api/db.php`. That helper first reads the DeployHost-provided `../../config.php`, exactly like LockerLumina. Do not upload a separate hardcoded `config/database.php` and do not change the host-provided `config.php`.

For local XAMPP only, copy `api/config.local.example.php` to `api/config.local.php` and set your local database values. Both files use the same flat keys as the LockerLumina template.

## Database setup

Create/select the database assigned to this project in DeployHost, then import `database.sql` into that database. Do not import LockerLumina's schema; this is the LamigLumina database.

## Build the frontend before publishing changes

From the `frontend` folder run:

```bash
npm install
npm run build
```

Commit/deploy the generated `frontend/dist/` folder together with `api/` and `database.sql`.

## Verify after deployment

Open `/api/health.php`. The expected response has `api: "ok"` and `db: "ok"`. If `db` is `error`, check the database assigned by DeployHost and whether `database.sql` was imported. If the page returns a PHP error, inspect the DeployHost PHP error log.

The React app uses the relative `/api` path and same-origin session cookies, matching the LockerLumina template's hosting pattern.
