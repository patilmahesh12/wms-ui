# Warehouse Management System (WMS) - System Design & Architecture

This document details the architectural decisions, data models, concurrency safeguards, validation policies, and engineering trade-offs implemented in the Warehouse Management System.

---

## 1. Problem Interpretation & Key Assumptions

The brief specifies an automated warehouse floor arranged in a **5×5 grid** (columns A–E, rows 1–5, 25 locations total).

### Core Warehouse Assumptions
1. **Transfer Point A1 vs. Storage Cells**:
   - Location **A1 is strictly the transfer point and shuttle docking bay**. It is never treated as a storage location.
   - The remaining **24 locations are storage cells**. Total warehouse storage capacity is permanently **24 pallets**.
   - Storage capacity percentage is calculated as `(occupied / 24) * 100`.
2. **Pallet Lifecycle & Immediate Removal at A1**:
   - Pallet inbound (Load) represents palletization at A1 followed by immediate shuttle transfer to the selected target cell.
   - Pallet outbound (Unload) returns the pallet from its storage cell to A1, where it immediately leaves active warehouse stock (`status = 'removed'`).
   - The brief explicitly notes: *"A1 is a transient transfer point: unloading returns a pallet to A1 and removes it from warehouse stock, without a separate tray-clear operation."*
3. **Auditing & Historical Data Retention**:
   - Unloading a pallet does **not** hard-delete the database record. The pallet's status transitions to `removed`, recording `unloaded_at` and `unloaded_by`, while retaining its original loaded metadata and dwell location.
   - Pallet numbers and barcodes are uniquely constrained **only among active (`in_stock`) pallets**. Once a pallet leaves stock, its identifier can be reused in future business cycles.
4. **Shuttle Model**:
   - The system tracks a single automated shuttle (`SHUTTLE-01`) with battery percentage and operational status (`idle`, `transferring`, `maintenance`). Physical motor integration and route animation are simulated immediately.

---

## 2. System Architecture

The application adopts a decoupled client-server architecture:

```
┌────────────────────────────────────────┐
│        wms-ui (React + TypeScript)     │
│   Tailwind CSS / Lucide / Recharts     │
│       Vite Single-Page Application     │
└───────────────────┬────────────────────┘
                    │  Stateless HTTP / JSON
                    │  Authorization: Token <token>
                    ▼
┌────────────────────────────────────────┐
│          wms-api (Django + DRF)        │
│   TokenAuthentication & Role RBAC      │
│     Pessimistic Locking & Validation   │
└───────────────────┬────────────────────┘
                    │  Relational ORM
                    ▼
┌────────────────────────────────────────┐
│     PostgreSQL (Prod) / SQLite (Dev)   │
│     Partial Unique Constraints         │
│     Check Constraints & Foreign Keys   │
└────────────────────────────────────────┘
```

- **Stateless Authentication**: Django REST Framework's `TokenAuthentication` issues cryptographic tokens upon `/api/auth/login/`. Requests transmit bearer tokens in the `Authorization: Token <token>` HTTP header.
- **CSRF Immune**: Because API interactions rely on stateless token headers rather than ambient browser session cookies, CSRF vulnerabilities are structurally eliminated.
- **Single API Client**: All frontend network requests pass through a centralized API client module (`src/api/client.ts`) that handles token attachment, 60-second timeouts, global 401 session expiration events, and server cold-start error mapping.

---

## 3. Data Model & Integrity Constraints

The relational schema is defined in `wms-api/warehouse/models.py`.

```mermaid
erDiagram
    User ||--o{ Pallet : "loaded_by / unloaded_by"
    User ||--o{ StockEvent : "performed_by"
    Location ||--o{ Pallet : "dwells in"
    Location ||--o{ StockEvent : "at location"
    Pallet ||--o{ StockEvent : "subject of"
    Shuttle }o--|| Location : "current_location"
    OccupancySnapshot

    User {
        int id PK
        string username UK
        string role "admin | auditor | technician"
        boolean is_active
    }

    Location {
        int id PK
        string code UK "e.g. A1, B2"
        string column "A-E"
        int row "1-5"
        boolean is_transfer_point "True for A1"
    }

    Pallet {
        int id PK
        string pallet_number
        string barcode
        string item_name
        int quantity
        string status "in_stock | removed"
        datetime loaded_at
        datetime unloaded_at
    }

    Shuttle {
        int id PK
        string identifier UK
        string status "idle | transferring | maintenance"
        int battery_percent
    }

    OccupancySnapshot {
        int id PK
        date date UK
        int occupied_count
        int free_count
    }

    StockEvent {
        int id PK
        string event_type "LOAD | UNLOAD"
        datetime timestamp
    }
```

### Database Integrity Enforcement
Business rules are enforced at the database engine level via constraints, preventing corrupted state even in concurrent race conditions:

1. **One In-Stock Pallet per Location (Partial Unique Index)**:
   ```python
   models.UniqueConstraint(
       fields=['location'],
       condition=models.Q(status=PalletStatus.IN_STOCK),
       name='unique_pallet_location_in_stock'
   )
   ```
2. **Unique Pallet Number among In-Stock Pallets**:
   ```python
   models.UniqueConstraint(
       fields=['pallet_number'],
       condition=models.Q(status=PalletStatus.IN_STOCK),
       name='unique_pallet_number_in_stock'
   )
   ```
3. **Unique Barcode among In-Stock Pallets**:
   ```python
   models.UniqueConstraint(
       fields=['barcode'],
       condition=models.Q(status=PalletStatus.IN_STOCK),
       name='unique_pallet_barcode_in_stock'
   )
   ```
4. **Positive Quantity Check Constraint**:
   ```python
   models.CheckConstraint(
       condition=models.Q(quantity__gt=0),
       name='check_pallet_quantity_positive'
   )
   ```
5. **In-Stock Location Required Check Constraint**:
   ```python
   models.CheckConstraint(
       condition=models.Q(status=PalletStatus.REMOVED) | models.Q(location__isnull=False),
       name='check_pallet_instock_has_location'
   )
   ```

---

## 4. Roles & Permission Classes

A custom user model (`warehouse.User`) extends Django's `AbstractUser` with a `role` field (`admin`, `auditor`, `technician`).

| Role | Permitted Actions | Prohibited Actions |
| :--- | :--- | :--- |
| **Admin** | Full system access: load/unload pallets, view dashboard, manage users, set passwords, deactivate users. | None. |
| **Auditor** | Read-only inspection: warehouse map, pallet details, shuttle telemetry, 7-day occupancy dashboard. | Cannot load (`403`), cannot unload (`403`), cannot access users (`403`). |
| **Technician** | Warehouse floor operations: view map, pallet details, shuttle telemetry, execute load and unload. | Cannot access dashboard (`403`), cannot access users (`403`). |

### Backend Permission Classes (`warehouse/permissions.py`)
- `IsAdmin`: `request.user.role == 'admin'`
- `IsAuditorOrAdmin`: `request.user.role in ('auditor', 'admin')`
- `IsTechnicianOrAdmin`: `request.user.role in ('technician', 'admin')`
- All endpoints apply `IsAuthenticated` by default; only `/health/` and `/api/auth/login/` permit unauthenticated access.

---

## 5. Unified Error Response Shape & Validation Policy

Every API error response across all endpoints strictly adheres to a uniform JSON contract:

```json
{
  "error": {
    "code": "error_identifier",
    "message": "Human readable error description.",
    "fields": {
      "quantity": ["Quantity must be an integer between 1 and 100,000."]
    }
  }
}
```

### HTTP Status Code Conventions
- `200 OK`: Request succeeded.
- `201 Created`: Pallet loaded or staff user created.
- `400 Bad Request`: Field validation failure (invalid quantity, strings exceeding length limits, load to A1).
- `401 Unauthorized`: Missing, expired, or invalid auth token; deactivated account.
- `403 Forbidden`: Authenticated user role lacks endpoint authorization.
- `404 Not Found`: Target location, pallet, or user resource does not exist.
- `409 Conflict`: Business rule collisions:
  - `location_occupied`: Attempting to load into an occupied storage cell.
  - `duplicate_pallet_number` / `duplicate_barcode`: Collision with an existing in-stock pallet.
  - `location_empty`: Attempting to unload an already empty cell.
  - `self_deactivation_blocked` / `self_demotion_blocked`: Admin attempting to remove their own administrative authority.

---

## 6. Concurrency & Race Condition Safeguards

To maintain integrity when multiple operators work simultaneously:

1. **Pessimistic Row Locking (`select_for_update`)**:
   - In `POST /api/pallets/load/`: The target `Location` row is locked inside an atomic transaction:
     ```python
     with transaction.atomic():
         location = Location.objects.select_for_update().get(code=dest_code)
         if Pallet.objects.filter(location=location, status=PalletStatus.IN_STOCK).exists():
             raise APIError("Location is already occupied.", code="location_occupied", status_code=409)
     ```
   - In `POST /api/locations/<code/unload/`: The dwelling `Pallet` row is locked via `select_for_update()` before updating status to `removed`.
2. **Database Constraint Fallback**:
   - If two requests bypass application-level checks concurrently, the underlying partial unique database constraints raise an `IntegrityError`.
   - The custom exception handler intercepts this error and transforms it into a clean `409 Conflict` response with an actionable message.

---

## 7. 7-Day History Definition & Analytics

The auditor dashboard returns a 7-day capacity history ending today (`T-6` through `T-0`), ordered chronologically:

1. **Timezone Anchor (`Asia/Kolkata`)**:
   - All calendar dates and day boundaries are evaluated in `Asia/Kolkata` using `timezone.localdate()`.
   - End-of-day cutoff is defined as `23:59:59.999999 IST`.
2. **Historical Days (`T-6` through `T-1`)**:
   - Checked against persistent `OccupancySnapshot` records.
   - **Backfill Algorithm**: If no snapshot exists for a historical date, the system queries the pallet stock ledger:
     $$\text{loaded\_at} \le \text{end\_of\_day}(D) \quad\text{and}\quad (\text{unloaded\_at is null} \;\lor\; \text{unloaded\_at} > \text{end\_of\_day}(D))$$
     excluding transfer point A1.
   - The computed counts are persisted via `OccupancySnapshot.objects.update_or_create` so the backfill runs only once.
3. **Today (`T-0`)**:
   - Always evaluated **live** from current in-stock storage cells.
4. **Capacity Invariant**:
   - Every returned historical and current day strictly satisfies $\text{occupied} + \text{free} = 24$.

---

## 8. Real-Time Synchronization (5-Second Rule)

The brief requires state changes made in another session to reflect within **five seconds**.

- **Mechanism**: The `useWarehouseMap` hook implements automated polling at **3-second intervals** (`setInterval`) using an active-document check (`document.visibilityState === 'visible'`).
- **Non-Destructive Background Sync**:
  - Polling silently updates background map occupancy and count badges.
  - Open modals (`LoadPalletDialog`, `UnloadConfirmDialog`) maintain their active input states and entered data across polls using React ref guards (`wasOpenRef`).
  - Active pallet details drawers automatically detect remote unloads and update their action buttons without dismissing.

---

## 9. Security & Administrative Defenses

1. **Token Invalidation on Credential Change**:
   - Resetting a user's password or deactivating their account deletes all active `authtoken_token` records for that user, terminating all existing browser sessions immediately.
2. **Login Rate Throttling**:
   - A dedicated `LoginRateThrottle` limits login attempts per IP (default `120/min`, configurable via `LOGIN_THROTTLE_RATE`).
3. **Admin Self-Protection**:
   - An administrator cannot deactivate their own account or demote their own role away from admin.

---

## 10. Known Limitations & Trade-Offs

1. **Unreachable Last-Active-Admin Guard**:
   - The user administration view contains logic preventing deactivation of the last active administrator:
     ```python
     if target_user.role == UserRole.ADMIN and target_user.is_active:
         if User.objects.filter(role=UserRole.ADMIN, is_active=True).count() <= 1:
             raise APIError("Cannot deactivate the only active administrator.", code="last_admin", status_code=409)
     ```
   - *Honest Reality*: This guard is practically unreachable through standard API calls because an admin attempting to deactivate themselves is halted first by the self-deactivation guard (`target_user == request.user`), and non-admin users receive `403 Forbidden`. It remains as a defensive safety net against future batch operations or direct script invocations.
2. **Synchronous Shuttle Dispatch**:
   - Operations complete synchronously in the HTTP request-response cycle. In a production physical facility, shuttle movement would be queued as an asynchronous task (e.g. Celery + Redis) with real-time WebSocket progress updates.
3. **Database Polling vs. WebSockets**:
   - Polling every 3 seconds easily satisfies the 5-second freshness requirement without complex server infrastructure, but introduces redundant HTTP traffic compared to server-sent events (SSE) or WebSockets under high concurrency.
