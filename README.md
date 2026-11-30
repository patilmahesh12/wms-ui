# Warehouse Management System (WMS)

A full-stack, enterprise-grade Warehouse Management System (WMS) featuring an interactive **React + TypeScript** single-page application frontend and a robust **Django REST Framework** API backend.

The system models a 5×5 warehouse grid (25 locations, A1–E5). **Location A1 is the designated transfer point / shuttle bay** where pallets enter and exit the warehouse; the remaining **24 cells are storage locations** holding at most one pallet each. Pallet transfers between A1 and storage cells are executed via an automated warehouse shuttle.

---

## Deliverables & Links

- **Hosted Web Application (UI)**: [https://wms-ui-cxm6.onrender.com](https://wms-ui-cxm6.onrender.com)
- **Hosted REST API**: [https://wms-api-xopq.onrender.com](https://wms-api-xopq.onrender.com) (Health check: [`/health/`](https://wms-api-xopq.onrender.com/health/))
- **Frontend Repository (UI)**: [https://github.com/patilmahesh12/wms-ui](https://github.com/patilmahesh12/wms-ui)
- **Backend Repository (API)**: [https://github.com/patilmahesh12/wms-api](https://github.com/patilmahesh12/wms-api)
- **Documentation**:
  - [DESIGN.md](DESIGN.md) - System architecture, data model, concurrency, validation, and engineering trade-offs.
  - [AI_USAGE.md](AI_USAGE.md) - Detailed AI workflow, tool attribution, manual verification, and bug resolutions.
  - [TESTING.md](TESTING.md) - End-to-end Playwright test suite guide and catalog.

> **Credentials & Security Notice**:
> Demo account usernames are `demo_admin`, `demo_auditor`, and `demo_technician`. Hosted passwords for these accounts are disposable, adhere to assessment length and complexity constraints, and are **supplied exclusively through the assessment submission form**. In accordance with strict security requirements, real passwords, database connection strings, and secret keys are never committed to any repository or documentation.

---

## Supported Runtimes

- **Backend (wms-api)**: Python 3.13 (tested on 3.13.2 / 3.13.17)
- **Frontend (wms-ui)**: Node.js 20 or newer (`engines`: `>=20.0.0`, tested on Node v24.21.0)

---

## Local Setup & Execution Guide

Both repositories are designed to run completely standalone with zero manual credential configuration.

### 1. Backend Setup (`wms-api`)

#### Windows PowerShell
```powershell
cd wms-api

# Create and activate Python 3.13 virtual environment
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install pinned dependencies
pip install -r requirements.txt

# Configure evaluation environment variables (placeholders for local evaluation)
$env:DJANGO_DEBUG="true"
$env:SQLITE_PATH="db.sqlite3"
$env:EVAL_ADMIN_USERNAME="demo_admin"
$env:EVAL_ADMIN_PASSWORD="<choose-a-local-admin-password>"
$env:EVAL_AUDITOR_USERNAME="demo_auditor"
$env:EVAL_AUDITOR_PASSWORD="<choose-a-local-auditor-password>"
$env:EVAL_TECHNICIAN_USERNAME="demo_technician"
$env:EVAL_TECHNICIAN_PASSWORD="<choose-a-local-technician-password>"

# Apply database migrations
python manage.py migrate --noinput

# Seed demo users, 25 grid cells, shuttle, sample inventory, and 7-day occupancy snapshots
python manage.py seed_demo

# Start API server on 127.0.0.1:8000
python manage.py runserver 127.0.0.1:8000 --noreload
```

#### Linux / macOS (bash / zsh)
```bash
cd wms-api

# Create and activate Python 3.13 virtual environment
python3.13 -m venv .venv
source .venv/bin/activate

# Install pinned dependencies
pip install -r requirements.txt

# Configure evaluation environment variables (placeholders for local evaluation)
export DJANGO_DEBUG="true"
export SQLITE_PATH="db.sqlite3"
export EVAL_ADMIN_USERNAME="demo_admin"
export EVAL_ADMIN_PASSWORD="<choose-a-local-admin-password>"
export EVAL_AUDITOR_USERNAME="demo_auditor"
export EVAL_AUDITOR_PASSWORD="<choose-a-local-auditor-password>"
export EVAL_TECHNICIAN_USERNAME="demo_technician"
export EVAL_TECHNICIAN_PASSWORD="<choose-a-local-technician-password>"

# Apply database migrations
python manage.py migrate --noinput

# Seed demo users, 25 grid cells, shuttle, sample inventory, and 7-day occupancy snapshots
python manage.py seed_demo

# Start API server on 127.0.0.1:8000
python manage.py runserver 127.0.0.1:8000 --noreload
```

---

### 2. Frontend Setup (`wms-ui`)

#### Windows PowerShell
```powershell
cd wms-ui

# Install dependencies
npm install

# Set local server target (honours HOST and PORT)
$env:HOST="127.0.0.1"
$env:PORT="5173"
$env:API_BASE_URL="http://127.0.0.1:8000"

# Start Vite development server
npm start
```

#### Linux / macOS (bash / zsh)
```bash
cd wms-ui

# Install dependencies
npm install

# Set local server target (honours HOST and PORT)
export HOST="127.0.0.1"
export PORT="5173"
export API_BASE_URL="http://127.0.0.1:8000"

# Start Vite development server
npm start
```

Once running, navigate to `http://127.0.0.1:5173` in any modern web browser.

---

## Environment Variable Reference

### Backend (`wms-api`)
| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `DJANGO_DEBUG` | No | `False` | Enables Django debug mode when `true`/`1`. |
| `DJANGO_SECRET_KEY` | In Prod | Insecure dev key in debug | Secret key used for cryptographic signing. |
| `DJANGO_ALLOWED_HOSTS` | No | `127.0.0.1,localhost` | Comma-separated allowed hostnames. |
| `CORS_ALLOWED_ORIGINS` | No | `""` | Comma-separated allowed browser origins for cross-origin API access. |
| `BEHIND_PROXY` | No | `False` | Sets `SECURE_PROXY_SSL_HEADER` and secure cookies when behind reverse proxies (Render, Nginx). |
| `SQLITE_PATH` | No | `db.sqlite3` | File path for SQLite database when `DATABASE_URL` is unset. |
| `DATABASE_URL` | No | — | PostgreSQL connection string (parsed via `dj-database-url`). |
| `LOGIN_THROTTLE_RATE` | No | `120/min` | DRF IP throttling rate applied to the login endpoint. |
| `EVAL_ADMIN_USERNAME` | No | `demo_admin` | Username for the seeded admin user. |
| `EVAL_ADMIN_PASSWORD` | No | — | Password for the seeded admin user (skipped if omitted). |
| `EVAL_AUDITOR_USERNAME` | No | `demo_auditor` | Username for the seeded auditor user. |
| `EVAL_AUDITOR_PASSWORD` | No | — | Password for the seeded auditor user (skipped if omitted). |
| `EVAL_TECHNICIAN_USERNAME`| No | `demo_technician`| Username for the seeded technician user. |
| `EVAL_TECHNICIAN_PASSWORD`| No | — | Password for the seeded technician user (skipped if omitted). |

### Frontend (`wms-ui`)
| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `HOST` | No | `127.0.0.1` | Host interface for Vite dev server (`npm start`). |
| `PORT` | No | `5173` | Strict port for Vite dev server (`npm start`). |
| `API_BASE_URL` | No | `http://127.0.0.1:8000` | Local API target (also checked: `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`). |
| `UI_BASE_URL` | No | `http://127.0.0.1:5173` | Base URL used by Playwright test runner. |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | No | `test-results/results.json` | Path where the complete Playwright JSON report is saved. |
| `EVAL_ADMIN_USERNAME` | No | `demo_admin` | Username passed to Playwright tests for admin tests. |
| `EVAL_ADMIN_PASSWORD` | Yes (for tests) | — | Admin password used during test execution. |
| `EVAL_AUDITOR_USERNAME` | No | `demo_auditor` | Username passed to Playwright tests for auditor tests. |
| `EVAL_AUDITOR_PASSWORD` | Yes (for tests) | — | Auditor password used during test execution. |
| `EVAL_TECHNICIAN_USERNAME` | No | `demo_technician` | Username passed to Playwright tests for technician tests. |
| `EVAL_TECHNICIAN_PASSWORD` | Yes (for tests) | — | Technician password used during test execution. |

---

## Playwright Automated Tests

The UI repository includes a comprehensive, non-interactive Playwright test suite exercising all 13 core workflows, permissions, and failure modes on Chromium.

### Running the Test Suite
Ensure both the API and UI dev servers are running, then execute:

```powershell
# Windows PowerShell
$env:EVAL_ADMIN_USERNAME="demo_admin"
$env:EVAL_ADMIN_PASSWORD="<ADMIN_PASSWORD>"
$env:EVAL_AUDITOR_USERNAME="demo_auditor"
$env:EVAL_AUDITOR_PASSWORD="<AUDITOR_PASSWORD>"
$env:EVAL_TECHNICIAN_USERNAME="demo_technician"
$env:EVAL_TECHNICIAN_PASSWORD="<TECHNICIAN_PASSWORD>"
$env:API_BASE_URL="http://127.0.0.1:8000"
$env:UI_BASE_URL="http://127.0.0.1:5173"

npm test
```

```bash
# Linux / macOS (bash)
EVAL_ADMIN_USERNAME="demo_admin" \
EVAL_ADMIN_PASSWORD="<ADMIN_PASSWORD>" \
EVAL_AUDITOR_USERNAME="demo_auditor" \
EVAL_AUDITOR_PASSWORD="<AUDITOR_PASSWORD>" \
EVAL_TECHNICIAN_USERNAME="demo_technician" \
EVAL_TECHNICIAN_PASSWORD="<TECHNICIAN_PASSWORD>" \
API_BASE_URL="http://127.0.0.1:8000" \
UI_BASE_URL="http://127.0.0.1:5173" \
npm test
```

### JSON Test Report Location
The full report (containing all passes and failures, never failure-only) is written to:
```
wms-ui/test-results/results.json
```

### Real Test Execution Results
The test suite was executed **twice consecutively** on the running local stack with zero failures, proving complete data isolation, automated cleanup, and repeatability:

```
============================================================
CONSECUTIVE RUN RESULTS SUMMARY
============================================================
Run 1: 30 passed in 1.3m (2026-11-29T21:14:39Z)
Run 2: 30 passed in 1.6m (2026-11-29T21:16:26Z)
Status: 30 passed out of 30 tests (100% pass rate)
Report: expected: 30, skipped: 0, unexpected: 0, flaky: 0
```

---

## Hosted Deployment Notes (Render)

Both applications are configured for deployment on Render's free tier:

1. **API Web Service (Python 3.13)**:
   - **Cold Starts**: Render free instances spin down after 15 minutes of inactivity. The first incoming request triggers a container cold start taking approximately 30–50 seconds. The frontend features a 60-second request timeout and displays an informative banner informing the user that the server is waking up.
   - **Database Lifecycle**: Deployed against a managed Render PostgreSQL instance. Free-tier PostgreSQL instances on Render expire 30 days after creation.
   - **Startup Command**: Because free instances do not support pre-deploy hooks, migrations and demo seeding are combined into the start command:
     ```bash
     python manage.py migrate --noinput && python manage.py seed_demo && gunicorn config.wsgi:application --bind 0.0.0.0:$PORT
     ```
2. **UI Static Site**:
   - Built with `npm run build` with `VITE_API_BASE_URL=https://wms-api-xopq.onrender.com`.
   - The production bundle directly invokes the absolute API URL and eliminates all dev-proxy fallbacks.
   - Deep client-side routes (`/login`, `/dashboard`, `/users`) are supported via an SPA rewrite rule (`/* -> /index.html 200`), provided in both `public/_redirects` and the Render Static Site configuration.

---

## User Guide by Role

### 1. Admin (`demo_admin`)
- **Full System Access**: Can access all navigation items: Warehouse Map, Shuttle Telemetry, Auditor Dashboard, and User Management.
- **Stock Operations**: Full authorization to load pallets into free storage cells and issue unloads.
- **User Management**:
  - Create new staff accounts with assigned roles (Auditor or Technician).
  - Update user roles dynamically via dropdown.
  - Reset any user's password (which immediately revokes existing authentication tokens).
  - Deactivate users (sets `is_active=False` and revokes tokens). Self-deactivation and self-role demotion are blocked by defensive guards.

### 2. Auditor (`demo_auditor`)
- **Read-Only Inventory Inspection**: Can view the warehouse map, inspect pallet contents and quantities, and check shuttle telemetry.
- **Auditor Dashboard**: Inspects real-time warehouse metrics:
  - Current storage occupancy percentage and free cell count.
  - Total inventory units in stock and oldest pallet dwell age (formatted as `4h 24m`, `2d 3h`).
  - 7-day occupancy and free capacity trend chart (Asia/Kolkata timezone).
  - Active in-stock inventory table with search and filtering.
- **Security Boundaries**: Cannot load pallets (no "Load pallet" button) and cannot unload pallets (no "Unload" button). Direct navigation to `/users` displays an Access Denied barrier.

### 3. Technician (`demo_technician`)
- **Stock Inbound (Load)**:
  - Select "Load pallet" on the Warehouse Map or click any free green cell.
  - Enter Pallet Number, Barcode, Product Name, and Quantity (1–100,000).
  - Submitting simulates palletization at A1 followed by automated shuttle transit to the target cell.
- **Stock Outbound (Unload)**:
  - Select any occupied red cell on the map to open the Pallet Details drawer.
  - Click "Unload Pallet" to open the confirmation modal.
  - Confirming dispatches the shuttle to return the pallet to A1, marking it as removed from stock.
- **Security Boundaries**: Technicians cannot access the Auditor Dashboard or User Administration pages. Attempting to visit those routes displays an Access Denied message.
