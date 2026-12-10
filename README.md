# Mini Warehouse Management System (Mini WMS)

A fullstack inventory and warehouse operations management application built with **Node.js, Express, MongoDB/Mongoose, React, Vite, and Tailwind CSS**.

Designed around production-oriented engineering practices: layered backend architecture, JWT authentication with Role-Based Access Control (`ADMIN` / `STAFF`), atomic stock-out operations preventing negative inventory under concurrent requests, immutable audit logging, automated integration tests, Docker Compose, and GitHub Actions CI.

---

## Key Features

- **Authentication & RBAC (`ADMIN` / `STAFF`):**
  - JWT authentication with expiration (`expiresIn`), bcrypt password hashing, active-account verification, and Axios interceptors handling `401` session expiration.
  - `ADMIN` manages SKUs, categories, suppliers, and staff accounts; `STAFF` performs inventory lookups, Stock-In / Stock-Out operations, and audit log exports.
- **Catalog & SKU Management:**
  - Server-side **pagination, debounced search (SKU/name), category filtering, low-stock filtering, and sorting**.
  - Secure multipart image upload (MIME whitelist for JPEG/PNG/WebP, 2MB max size).
  - Soft-delete on SKUs (`isDeleted`) to keep historical movement trails intact.
- **Atomic Stock-In / Stock-Out & Audit Ledger:**
  - Direct edits to SKU stock `quantity` are blocked on product update endpoints; all stock changes must go through `/api/v1/stock/in` or `/api/v1/stock/out`.
  - Stock-Out performs an atomic conditional update (`quantity: { $gte: qty }`) to guarantee stock never goes negative even under concurrent requests.
  - Every operation records an immutable `StockMovement` document (`beforeQty`, `afterQty`, unique `referenceCode`, `performedBy`, `note`) and supports **CSV export** (with spreadsheet formula-injection protection).
- **Real-time Dashboard & Alerts:**
  - MongoDB Aggregation Pipeline calculating total active SKUs, total stock units, cost/retail inventory valuation, low-stock alerts (`quantity <= minStock`), and 7-day Stock-In vs. Stock-Out activity.
- **API Documentation & Testing:**
  - Interactive Swagger UI served at `/api-docs`.
  - Integration test suite powered by **Jest + Supertest + mongodb-memory-server**.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Node.js, Express 4, MongoDB, Mongoose 8, Zod, JWT, Bcrypt, Multer, Helmet, Express Rate Limit, Morgan, Swagger UI |
| **Frontend** | React 19, Vite 6, React Router 6, Tailwind CSS 4, Axios, Lucide React, React Hot Toast |
| **Testing & Quality** | Jest 30, Supertest, `mongodb-memory-server`, ESLint |
| **DevOps** | Docker, Docker Compose, Nginx, GitHub Actions CI |

---

## Demo Accounts (Seeded Data)

After running the seed script (`npm run seed` in `backend/`), you can sign in with:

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
- **Backend API:** `http://localhost:5000/api/v1/health`
- **Swagger Docs:** `http://localhost:5000/api-docs`

To seed demo data inside the running container:

```bash
docker compose exec backend npm run seed
```

### Option 2: Run Locally

#### 1. Backend Setup

```bash
cd backend
cp .env.example .env
# Update CONNECTION_STRING and JWT_SECRET in backend/.env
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

## Running Tests & Linting

### Backend
```bash
cd backend
npm run lint
npm test
```

### Frontend
```bash
cd frontend
npm run lint
npm run build
```

---

## Project Structure

```text
Mini-Warehouse-Management-System/
├── .github/workflows/ci.yml   # GitHub Actions CI pipeline
├── backend/
│   ├── src/
│   │   ├── config/            # Env validation, DB connection, Swagger spec
│   │   ├── constants/         # Roles, movement types, units
│   │   ├── controllers/       # Express route controllers
│   │   ├── middlewares/       # Auth, RBAC, Zod validation, Multer upload, error handler
│   │   ├── models/            # Mongoose schemas & indexes
│   │   ├── routes/            # Versioned /api/v1 routers
│   │   ├── services/          # Business logic & atomic inventory operations
│   │   ├── utils/             # AppError, asyncHandler, apiResponse, csvExporter
│   │   ├── validators/        # Zod request schemas
│   │   ├── app.js             # Express app factory
│   │   └── server.js          # HTTP server entrypoint
│   ├── tests/                 # Jest + Supertest integration tests
│   ├── seed.js                # Database demo seeder
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/               # Axios client with interceptors + API modules
│   │   ├── components/        # Layout, ProtectedRoute, modals, charts, pagination
│   │   ├── context/           # AuthContext provider
│   │   ├── hooks/             # useAuth hook
│   │   ├── pages/             # Login, Dashboard, Products, Stock In/Out, Audit, Admin pages
│   │   └── utils/             # Currency, date, image URL & error formatters
│   ├── nginx.conf
│   └── Dockerfile
└── docker-compose.yml
```
