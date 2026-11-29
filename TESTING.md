# WMS UI End-to-End Test Suite Documentation

This document describes the Playwright end-to-end (E2E) automated test suite for the Warehouse Management System (WMS) UI frontend (`wms-ui`).

---

## 1. Quick Start & Execution

### Prerequisites
- **Node.js**: v20 or newer (`node -v`)
- **API Server**: Running at `http://127.0.0.1:8000` (or `API_BASE_URL`)
- **UI Dev Server**: Running at `http://127.0.0.1:5173` (or `UI_BASE_URL`)
- **Chromium Browser**: Installed via `npm run test:install` (`npx playwright install chromium`)

### Environment Variables
The test runner authenticates against the live API and UI using environment variables. Credentials are never hardcoded or logged.

| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `API_BASE_URL` | No | `http://127.0.0.1:8000` | Base URL of the Django backend API |
| `UI_BASE_URL` | No | `http://127.0.0.1:5173` | Base URL of the Vite UI frontend |
| `EVAL_ADMIN_USERNAME` | No | `demo_admin` | Admin username |
| `EVAL_ADMIN_PASSWORD` | **Yes** | — | Admin password |
| `EVAL_AUDITOR_USERNAME` | No | `demo_auditor` | Auditor username |
| `EVAL_AUDITOR_PASSWORD` | **Yes** | — | Auditor password |
| `EVAL_TECHNICIAN_USERNAME` | No | `demo_technician` | Technician username |
| `EVAL_TECHNICIAN_PASSWORD` | **Yes** | — | Technician password |
| `PLAYWRIGHT_JSON_OUTPUT_FILE`| No | `test-results/results.json` | Path for the JSON test report |

> **Note**: If any required password variable is missing, tests fail immediately with an explicit error naming the missing environment variable.

---

### Running Tests

#### Windows PowerShell
```powershell
# 1. Install dependencies and browser binary (one time)
npm install
npm run test:install

# 2. Set credentials and base URLs
$env:EVAL_ADMIN_USERNAME="demo_admin"
$env:EVAL_ADMIN_PASSWORD="<ADMIN_PASSWORD>"
$env:EVAL_AUDITOR_USERNAME="demo_auditor"
$env:EVAL_AUDITOR_PASSWORD="<AUDITOR_PASSWORD>"
$env:EVAL_TECHNICIAN_USERNAME="demo_technician"
$env:EVAL_TECHNICIAN_PASSWORD="<TECHNICIAN_PASSWORD>"
$env:API_BASE_URL="http://127.0.0.1:8000"
$env:UI_BASE_URL="http://127.0.0.1:5173"

# 3. Run all end-to-end tests
npm test
```

#### Linux / macOS (bash / zsh)
```bash
# 1. Install dependencies and browser binary (one time)
npm install
npm run test:install

# 2. Run all end-to-end tests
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

---

## 2. Test Suite Catalog & Coverage

The test suite consists of 13 modular test files located in `tests/`, covering 30 distinct test cases across all roles, workflows, edge cases, and viewport configurations:

| # | Spec File | Tests | Coverage |
| :-: | :--- | :-: | :--- |
| **01** | `01-auth.spec.ts` | 6 | Valid/invalid login credentials, role-based navigation item visibility (technician, auditor, admin), session revocation on logout, unauthenticated route protection and redirects. |
| **02** | `02-role-enforcement-ui.spec.ts` | 3 | UI-level role guards: direct URL navigation to `/dashboard` and `/users` displays Access Denied for unauthorized roles; auditors see no load button and no unload action in the details panel. |
| **03** | `03-role-enforcement-api.spec.ts` | 3 | API-level permission classes: technician tokens rejected with 403 on `/api/dashboard/` and `/api/users/`; auditor tokens rejected with 403 on `/api/pallets/load/` and unload; unauthenticated requests return 401. |
| **04** | `04-load-workflow.spec.ts` | 1 | Full end-to-end technician loading flow: opening dialog, selecting dynamically queried free cell, entering metadata, submitting, verifying toast, cell occupation highlight, count deltas (`occupied + 1`, `free - 1`), and detail panel contents. |
| **05** | `05-unload-workflow.spec.ts` | 1 | Full end-to-end technician unloading flow: selecting occupied cell, opening confirmation modal, confirming unload, verifying toast, cell reversion to free state, count deltas (`occupied - 1`, `free + 1`), and details panel reset. |
| **06** | `06-load-failures.spec.ts` | 4 | Client and server validation on pallet load: empty required field validation, invalid quantity rejection (`0`, decimals), duplicate barcode 409 conflict banner with value preservation, and race condition conflict when a cell is occupied by another session during entry. |
| **07** | `07-unload-conflicts.spec.ts` | 2 | Unload race conditions and conflict resolution: double unload API rejection (409 `location_empty`), and live UI synchronization when a pallet is unloaded by another session while details panel is open. |
| **08** | `08-multi-session-sync.spec.ts` | 1 | Real-time cross-client synchronization: two concurrent browser contexts (technician performing loads/unloads and auditor viewing map); asserts auditor view automatically reflects changes within 5 seconds without manual refresh. |
| **09** | `09-shuttle.spec.ts` | 3 | Shuttle telemetry page accessible to all three authenticated roles: asserts shuttle status pill, current position, battery level gauge, maintenance alerts, and recent movement logs render. |
| **10** | `10-dashboard.spec.ts` | 2 | Auditor & Admin analytics dashboard: asserts capacity cards (current occupancy %, free cells, total storage), 7-day occupancy trend chart, and in-stock active pallet inventory table. |
| **11** | `11-user-admin.spec.ts` | 1 | Complete user lifecycle management (Admin only): creates staff member, logs in as new user, promotes role, resets password, verifies old password rejection / new password login, deactivates account, and asserts immediate login denial. |
| **12** | `12-mobile.spec.ts` | 2 | Mobile responsiveness: verifies Map page and Auditor Dashboard render cleanly on 360×740 viewport with zero horizontal overflow and full touch tap target availability. |
| **13** | `13-transfer-point.spec.ts` | 1 | Location A1 business rules: asserts A1 displays as transfer point / shuttle bay, cannot be selected for pallet loading, and cannot be unloaded. |

---

## 3. Data Isolation, Repeatability & Cleanup

All test suites are designed to run deterministically and idempotently against any seeded warehouse database:

1. **Zero Hardcoded Locations**:
   - Tests never hardcode storage cells (such as `B2` or `C3`).
   - Every load test dynamically queries the live map (`GET /api/map/`) via the `getFreeCell(request, token)` helper to pick an available cell at runtime.
2. **Guaranteed Unique Identifiers**:
   - Pallet numbers, barcodes, and usernames are generated with the `generateId('PW-...')` helper using a timestamp and high-entropy random suffix (e.g. `PW-PLT-1732912345678-abc12`).
   - This ensures tests never collide with seeded demo records or each other across repeated executions.
3. **Automated Teardown & Cleanup**:
   - Every test that loads a pallet or creates a user wraps the workflow in `try ... finally` blocks.
   - Any loaded pallet is explicitly unloaded via `apiUnload(request, token, cell)` in the `finally` block, leaving the storage cell free for subsequent tests.
   - Any created test user is deactivated immediately upon test completion.
4. **Idempotent Multi-Run Verification**:
   - The test suite was verified by running `npm test` twice consecutively without reseeding or restarting the server. Both runs completed with 100% pass rates (30/30 passed).

---

## 4. Verification & Test Execution Results

### Execution Summary
- **Browser**: Chromium (Playwright headless)
- **Reporter**: List console reporter + Full JSON report (`test-results/results.json`)
- **Total Tests**: 30
- **Total Specs**: 13

#### Consecutive Execution Log
| Run | Status | Passed | Failed | Skipped | Flaky | Duration | Completed At |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Run 1** | **PASS** | 30 | 0 | 0 | 0 | ~78s (1.3m) | 2026-11-29T21:14:39Z |
| **Run 2** | **PASS** | 30 | 0 | 0 | 0 | ~94s (1.6m) | 2026-11-29T21:16:26Z |

### JSON Stats Output (`test-results/results.json`)
```json
{
  "startTime": "2026-11-29T21:14:52.548Z",
  "duration": 93806.12,
  "expected": 30,
  "skipped": 0,
  "unexpected": 0,
  "flaky": 0
}
```
