# Mini Warehouse Management System (Mini WMS)

[![CI](https://github.com/TrungKien1601/Mini-Warehouse-Management-System/actions/workflows/ci.yml/badge.svg)](https://github.com/TrungKien1601/Mini-Warehouse-Management-System/actions/workflows/ci.yml)

A fullstack inventory and warehouse operations management system built with **Node.js, Express, MongoDB/Mongoose, React, Vite, and Tailwind CSS**.

Designed around real-world production engineering practices: layered backend architecture, JWT authentication with Role-Based Access Control (`ADMIN` / `STAFF`), MongoDB transactions & atomic concurrency guards preventing negative inventory, bulk CSV SKU import, printable warehouse vouchers, automated integration tests, Docker Compose, and GitHub Actions CI.

---

## Key Features

- **Authentication & RBAC (`ADMIN` / `STAFF`):**
  - JWT authentication (`expiresIn`), bcrypt password hashing, active-user check on every request, rate-limited login, and Axios interceptors handling `401` session expiration.
  - `ADMIN` manages SKUs, categories, suppliers, staff accounts, bulk CSV imports, and stocktake adjustments; `STAFF` performs inventory lookups, Stock-In / Stock-Out, slip printing, and CSV audit exports.
- **Catalog, Bulk Import & Image Storage:**
  - Server-side **pagination, debounced search (SKU/name), category filtering, low-stock filtering, and sorting**.
  - **Bulk CSV SKU Import** (`/api/v1/products/import-csv`) with downloadable template, Zod row-level validation, auto-resolved categories/suppliers, and per-row error reporting.
  - **Upload Adapter:** Persists validated images (JPEG/PNG/WebP, 2MB max) to **Cloudinary** via signed REST upload when credentials are configured, or falls back cleanly to local disk storage.
  - **Soft Delete** (`isDeleted`) preserves referential integrity for historical audit logs.
- **Atomic Stock-In / Stock-Out, Stocktake Adjust & Printable Slips:**
  - Direct edits to SKU `quantity` are blocked on product update endpoints; all changes flow through `/api/v1/stock/*`.
  - **Stock-Out** uses atomic conditional updates (`quantity: { $gte: qty }`) inside an optional MongoDB Replica-Set Transaction (`runInTransaction`) so inventory never goes negative under concurrent requests.
  - **Admin Stocktake Adjustment** (`/api/v1/stock/adjust`) reconciles physical counts using optimistic concurrency (`quantity: beforeQty`) and records `ADJUST` movements.
  - Immutable `StockMovement` ledger with **CSV Export** (protected against spreadsheet formula injection) and **Printable Goods Receipt / Dispatch / Adjustment Slips**.
- **Dashboard & Analytics:**
  - MongoDB Aggregation Pipeline calculating total active SKUs, total stock units, cost/retail valuation, low-stock alerts (`quantity <= minStock`), and 7-day Stock-In vs. Stock-Out activity.

---

## Architecture & Core Flows

```mermaid
flowchart LR
    UI["React + Vite + Tailwind"] -->|"Bearer JWT + Axios"| API["Express API v1 (Helmet, CORS, Rate Limit)"]
    API --> MW["Auth & RBAC & Zod Validation"]
    MW --> SVC["Service Layer (Atomic Ops & Transactions)"]
    SVC --> DB[("MongoDB")]
    SVC -->|"Optional Signed Upload"| CLD["Cloudinary / Local Disk"]
```

### Engineering Decisions & Trade-offs

1. **Preventing Negative Stock & Race Conditions:** Instead of `read -> if (qty >= out) -> save` (which breaks under concurrent requests), `stock.service.js` executes an atomic `findOneAndUpdate({ _id, isDeleted: false, quantity: { $gte: qty } }, { $inc: { quantity: -qty } })`. When connected to a Replica Set (e.g., MongoDB Atlas), `runInTransaction` wraps the product update and `StockMovement` creation in an ACID transaction, while gracefully falling back on standalone local `mongod`.
2. **Immutable Audit Trail vs. Direct Edits:** Blocking `quantity` in `updateProductBodySchema` forces every stock change to generate a `referenceCode`, `beforeQty`, `afterQty`, operator, and reason.
3. **CSV Security:** `csvExporter.js` neutralizes formula-injection prefixes (`=`, `+`, `-`, `@`) before exporting audit reports to Excel.
4. **Ephemeral Cloud Filesystems:** `upload.service.js` validates files in memory first (preventing orphaned files on validation errors) and supports signed Cloudinary uploads for stateless deployments like Render.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Node.js, Express 4, MongoDB, Mongoose 8, Zod, JWT, Bcrypt, Multer, Helmet, Express Rate Limit, Morgan, Swagger UI |
| **Frontend** | React 19, Vite 6, React Router 6, Tailwind CSS 4, Axios, Lucide React, React Hot Toast |
| **Testing & Quality** | Jest 30, Supertest, `mongodb-memory-server`, ESLint |
| **DevOps & Deploy** | Docker, Docker Compose, Nginx, GitHub Actions CI, Render Blueprint (`render.yaml`), Vercel (`vercel.json`) |

---

## Demo Accounts (Seeded Data)

After running `npm run seed` in `backend/` (or clicking the quick-fill buttons on `/login`):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@wms.local` | `Admin@123` |
| **Staff** | `staff@wms.local` | `Staff@123` |

---

## Quick Start

### Option 1: Run with Docker Compose

```bash
docker compose up --build
```

- **Frontend UI:** `http://localhost:5173`
- **Backend Health:** `http://localhost:5000/api/v1/health`
- **Swagger Docs:** `http://localhost:5000/api-docs`

Seed demo data inside the container:

```bash
docker compose exec backend npm run seed
```

### Option 2: Run Locally

#### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Set CONNECTION_STRING and JWT_SECRET in backend/.env
npm install
npm run seed
npm run dev
```

#### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

---

## Cloud Deployment (Free Tier)

1. **Database (MongoDB Atlas):** Create a free M0 cluster, copy the connection string, and allow network access as needed.
2. **Backend (Render):** Use the included [render.yaml](render.yaml) Blueprint (set `CONNECTION_STRING`, `CLIENT_URL`, and optional Cloudinary keys). Once deployed, run `npm run seed` once in Render Shell to populate demo data.
3. **Frontend (Vercel):** Import the `frontend/` directory on Vercel (routing handled by [frontend/vercel.json](frontend/vercel.json)) and set `VITE_API_URL=https://<your-render-service>.onrender.com/api/v1`.

---

## Running Tests & Linting

```bash
# Backend
cd backend
npm run lint
npm test

# Frontend
cd frontend
npm run lint
npm run build
```

---

## Project Structure

```text
Mini-Warehouse-Management-System/
├── .github/workflows/ci.yml   # GitHub Actions CI pipeline
├── render.yaml                # Render backend deployment blueprint
├── docker-compose.yml         # MongoDB + Backend + Frontend stack
├── backend/
│   ├── src/
│   │   ├── config/            # Env validation, DB connection, Swagger spec
│   │   ├── constants/         # Roles, movement types, product units
│   │   ├── controllers/       # HTTP request/response handlers
│   │   ├── middlewares/       # Auth, RBAC, Zod validation, Multer memory upload, error handler
│   │   ├── models/            # User, Category, Supplier, Product, StockMovement
│   │   ├── routes/            # Versioned /api/v1 routers
│   │   ├── services/          # Business logic, Cloudinary/disk upload, CSV import
│   │   ├── utils/             # AppError, asyncHandler, transactionHelper, csvParser, csvExporter
│   │   ├── validators/        # Zod request schemas
│   │   ├── app.js             # Express app factory
│   │   └── server.js          # HTTP server entrypoint
│   ├── tests/                 # Jest + Supertest integration & upload tests
│   ├── seed.js                # Database demo seeder
│   └── Dockerfile
└── frontend/
    ├── src/
    │   ├── api/               # Axios client with interceptors + API modules
    │   ├── components/        # Layout, ProtectedRoute, modals, CSV import, print slip, chart
    │   ├── context/           # AuthContext provider
    │   ├── hooks/             # useAuth hook
    │   ├── pages/             # Login, Dashboard, Products, Stock Ops, Audit History, Admin pages
    │   └── utils/             # Formatters & badge helpers
    ├── nginx.conf
    ├── vercel.json
    └── Dockerfile
```
