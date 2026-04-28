# File Upload Module — Claude Cowork Project Context

> **Read this file first.** It gives Claude the full context of this workspace
> before any task begins.

---

## What This Project Is

A **production-ready, full-stack File Upload module** with a database-agnostic
backend (MongoDB / PostgreSQL / SQL Server — selected via `.env` at runtime).
It provides drag-and-drop file management with a dark-themed table UI (NAME / TYPE /
SIZE / ACTIONS), per-file download and delete, bulk remove-all, animated row
transitions, and upload progress tracking.

This workspace uses a **multi-agent pipeline architecture**: a master Orchestrator
reads a spec and coordinates specialised agents (Validator, Backend, Frontend,
Security, Integration) to build the module end-to-end.

The database layer is **fully abstracted** via an adapter pattern. Switching
databases requires only changing the active `.env` file — zero code changes.

---

## How to Run a Pipeline

```
Run pipeline: .claude/pipelines/file-upload-pipeline.md
```

---

## Workspace Folder Map

```
source code1/
│
├── .claude/                                  ← Claude context (YOU ARE HERE)
│   ├── CLAUDE.md                             ← This file — read first
│   ├── modules/file-upload/
│   │   ├── spec.md                           ← Full module spec (✅ Done)
│   │   └── tasks.md                          ← Phase-by-phase task checklist (✅ Done)
│   ├── pipelines/
│   │   ├── README.md                         ← Pipeline index
│   │   └── file-upload-pipeline.md           ← Auto-executing pipeline trigger
│   └── workflows/
│       └── file-upload-flow.md               ← Execution flow diagram + file tree
│
├── backend/                                  ← Node.js + Express, clean architecture (CJS)
│   ├── server.js                             ← Entry point
│   ├── .env                                  ← Active env (copy from .env.mongodb / .env.postgresql / .env.sqlserver)
│   ├── .env.mongodb                          ← MongoDB preset  (DB_TYPE=mongodb)
│   ├── .env.postgresql                       ← PostgreSQL preset (DB_TYPE=postgresql)
│   ├── .env.sqlserver                        ← SQL Server preset (DB_TYPE=sqlserver)
│   ├── package.json
│   ├── uploads/                              ← Uploaded files (gitignore this)
│   └── src/
│       ├── db/
│       │   ├── index.js                      ← Reads DB_TYPE → exports { connect, FileRepository }
│       │   └── adapters/
│       │       ├── mongodb/index.js          ← Mongoose connect + FileRepository impl
│       │       ├── postgresql/index.js       ← pg Pool + FileRepository impl
│       │       └── sqlserver/index.js        ← mssql ConnectionPool + FileRepository impl
│       ├── config/db.js                      ← Thin shim — calls db/index.js connect() on startup
│       ├── models/File.model.js              ← Mongoose schema (used only by mongodb adapter)
│       ├── controllers/file.controller.js    ← Thin — delegates to service
│       ├── services/file.service.js          ← Business logic; calls FileRepository only
│       ├── middleware/
│       │   ├── upload.js                     ← Multer disk storage + fileFilter
│       │   ├── rateLimiter.js                ← 20 req/15 min on upload only
│       │   └── errorHandler.js              ← Global error handler (Multer + DB-agnostic errors)
│       ├── routes/file.routes.js             ← Mounted at /api/files
│       └── validators/file.schema.js         ← Zod schema (MIME + size constants)
│
├── frontend/                                 ← React 18 + Vite + TypeScript (DB-agnostic — no changes needed)
│   ├── vite.config.ts
│   ├── package.json
│   └── src/
│       ├── main.tsx
│       ├── app/
│       │   ├── App.tsx
│       │   └── components/ui/               ← shadcn primitives (DO NOT modify)
│       ├── components/file-upload/
│       ├── pages/FileUploadPage.tsx
│       ├── services/fileService.ts
│       ├── hooks/useFiles.ts
│       ├── validators/file-upload.schema.ts
│       └── styles/
│
├── README.md
├── SECURITY.md
└── file_upload.jpg
```

---

## Tech Stack

| Layer         | Technology                                                                 |
|---------------|----------------------------------------------------------------------------|
| Backend       | Node.js 20 + Express 4, clean architecture (CJS)                          |
| Database      | **Adapter pattern** — MongoDB (Mongoose 8) / PostgreSQL (pg) / SQL Server (mssql) |
| DB selection  | `DB_TYPE` env var → `src/db/index.js` → loads correct adapter at runtime  |
| Storage       | Multer 1.x — disk storage in `backend/uploads/`                            |
| Validation    | Zod 3 — one schema shared between BE and FE                               |
| Security      | express-rate-limit (20 req/15 min, upload only)                           |
| Frontend      | React 18 + Vite 6 + TypeScript (strict mode, no `any`)                    |
| Styling       | **Tailwind CSS v4** (`@tailwindcss/vite` plugin)                          |
| UI primitives | shadcn/ui → `src/app/components/ui/`                                       |
| File UX       | `@ark-ui/react/file-upload` — Root, Trigger, Dropzone                     |
| Icons         | `lucide-react` 0.487                                                       |
| HTTP          | Axios 1.x — `baseURL: '/api'`, 2 min timeout                              |
| Animation     | **`motion` v12** (formerly framer-motion) — `motion/react`                |
| Routing       | `react-router` v7 — BrowserRouter                                         |

> ⚠️ The animation package is **`motion`** (not `framer-motion`).
> Import from `motion/react`, not `framer-motion`.
>
> ⚠️ Tailwind is **v4**, not v3. Config is handled via the Vite plugin —
> there is no `tailwind.config.js` file.

---

## Database Adapter Pattern

### How DB Selection Works

1. `backend/.env` contains `DB_TYPE=mongodb` (or `postgresql` / `sqlserver`).
2. `src/db/index.js` reads `process.env.DB_TYPE` at startup and `require()`s the matching adapter.
3. The adapter exports exactly two things: `connect()` and `FileRepository`.
4. `config/db.js` calls `connect()` on startup — it never knows which DB it is connecting to.
5. `services/file.service.js` imports `FileRepository` from `src/db/index.js` and calls its methods — it never touches the underlying DB client directly.

### Database Auto-Creation Rule

Each adapter's `connect()` function MUST ensure the target database exists before opening the main connection or pool. This is the **only** place this logic lives — never in service, controller, or frontend layers.

| Database   | Behavior inside `connect()`                                                                                                                                         |
|------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| MongoDB    | No action needed — Mongoose creates the database implicitly on the first write                                                                                      |
| PostgreSQL | Connect to the `postgres` system DB → `SELECT 1 FROM pg_database WHERE datname = $1` → `CREATE DATABASE` if missing → then open the app pool against the target DB |
| SQL Server | Connect to `master` → `SELECT name FROM sys.databases WHERE name = N'...'` → `CREATE DATABASE` if missing → then open the app pool against the target DB           |

**Rules:**
- Logic lives exclusively inside each adapter's `connect()` — no helper modules, no new abstractions.
- Read the DB name from the same env var the adapter already uses (`MONGO_URI` / `PG_DATABASE` / `MSSQL_DATABASE`).
- Log a clear message when a database is auto-created (e.g. `[DB] Created database "file_upload_pg"`).
- If creation fails, log the error and `process.exit(1)` — same pattern as a failed connection.

**Verification** — after switching `.env` presets the server must:
1. Auto-create the target database if it does not exist.
2. Start without any manual DB setup.
3. Accept file uploads immediately after startup.

### FileRepository Interface (every adapter must implement)

```js
// src/db/adapters/<type>/index.js must export:
module.exports = {
  connect,          // async () → void — establishes DB connection, exits on failure
  FileRepository: {
    saveFiles,      // async (files: MulterFile[]) → FileRecord[]  (path excluded)
    listFiles,      // async ()                   → FileRecord[]  (path excluded, newest first)
    getFileById,    // async (id: string)         → FileRecord    (path INCLUDED — internal only)
    deleteFileById, // async (id: string)         → FileRecord    (path INCLUDED — for disk unlink)
    deleteAllFiles, // async ()                   → FileRecord[]  (paths INCLUDED — for disk unlink)
  }
};
```

### FileRecord Shape (universal — all adapters return this exact shape)

```js
{
  id:           String,   // DB identifier cast to string (ObjectId string / UUID / int string)
  originalname: String,
  filename:     String,
  mimetype:     String,
  size:         Number,
  createdAt:    String,   // ISO 8601
  updatedAt:    String,   // ISO 8601
  // `path` ONLY present when returned by getFileById() or deleteFileById()
}
```

### Switching Databases (zero code changes)

```bash
# Switch to PostgreSQL:
cp backend/.env.postgresql backend/.env && npm start --prefix backend

# Switch to SQL Server:
cp backend/.env.sqlserver backend/.env && npm start --prefix backend

# Switch back to MongoDB:
cp backend/.env.mongodb backend/.env && npm start --prefix backend
```

### Adapter Responsibility Boundaries

| Concern                        | Adapter | Service | Controller |
|--------------------------------|---------|---------|------------|
| DB connection lifecycle        | ✅      | ❌      | ❌         |
| **Auto-create DB if missing**  | ✅      | ❌      | ❌         |
| SQL / query / ODM logic        | ✅      | ❌      | ❌         |
| Returning FileRecord shape     | ✅      | ❌      | ❌         |
| Excluding `path` from outputs  | ✅      | ❌      | ❌         |
| Disk file operations (unlink)  | ❌      | ✅      | ❌         |
| Business rule / error mapping  | ❌      | ✅      | ❌         |
| HTTP response shaping          | ❌      | ❌      | ✅         |

### Schema Equivalence Across DBs

| Logical field | MongoDB       | PostgreSQL                        | SQL Server                     |
|---------------|---------------|-----------------------------------|--------------------------------|
| id            | ObjectId      | UUID (gen_random_uuid())          | UNIQUEIDENTIFIER (NEWID())     |
| originalname  | String        | VARCHAR(255) NOT NULL             | NVARCHAR(255) NOT NULL         |
| filename      | String UNIQUE | VARCHAR(255) NOT NULL UNIQUE      | NVARCHAR(255) NOT NULL UNIQUE  |
| mimetype      | String        | VARCHAR(100) NOT NULL             | NVARCHAR(100) NOT NULL         |
| size          | Number        | BIGINT NOT NULL                   | BIGINT NOT NULL                |
| path          | String        | VARCHAR(500) NOT NULL             | NVARCHAR(500) NOT NULL         |
| created_at    | timestamps    | TIMESTAMPTZ DEFAULT NOW()         | DATETIME2 DEFAULT GETUTCDATE() |
| updated_at    | timestamps    | TIMESTAMPTZ DEFAULT NOW()         | DATETIME2 DEFAULT GETUTCDATE() |

---

## Environment Variables

Copy the appropriate preset to `backend/.env` before starting the server.
No manual database creation is required — each adapter's `connect()` creates the target database automatically if it does not exist.

### `.env.mongodb`
```
DB_TYPE=mongodb
MONGO_URI=mongodb://localhost:27017/file_upload_mongo
PORT=5000
JWT_SECRET=<secret>
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
UPLOAD_DIR=./uploads
```

### `.env.postgresql`
```
DB_TYPE=postgresql
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=file_upload_pg
PG_USER=postgres
PG_PASSWORD=password
PORT=5000
JWT_SECRET=<secret>
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
UPLOAD_DIR=./uploads
```

### `.env.sqlserver`
```
DB_TYPE=sqlserver
MSSQL_SERVER=localhost
MSSQL_PORT=1433
MSSQL_DATABASE=file_upload_mssql
MSSQL_USER=sa
MSSQL_PASSWORD=<password>
PORT=5000
JWT_SECRET=<secret>
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
UPLOAD_DIR=./uploads
```

> `JWT_SECRET` and `JWT_EXPIRES_IN` are reserved for future Auth module integration.
> Do not remove them.

---

## API Contract

All endpoints are mounted at `/api/files` in `server.js`. The contract is
**identical regardless of which database is active**.

| Method | Endpoint              | Auth | Rate limited | Description              |
|--------|-----------------------|------|--------------|--------------------------|
| POST   | `/upload`             | —    | ✅ 20/15min  | Upload 1–10 files        |
| GET    | `/`                   | —    | —            | List all (newest first)  |
| GET    | `/:id/download`       | —    | —            | Stream file to browser   |
| DELETE | `/`                   | —    | —            | Delete all files         |
| DELETE | `/:id`                | —    | —            | Delete single file       |

**Standard response envelope:**
```json
{ "success": true, "data": <payload> }
{ "success": false, "message": "<error string>" }
```

**Upload constraints:** max 10 files, max 100 MB each, MIME whitelist (17 types).

---

## Coding Patterns (Always Follow)

### Backend

1. **Separation of concerns** — `routes → controllers → services → db adapter`
2. **Thin controllers** — no business logic; only extract params, call service, send response
3. **Zod as single validation source** — `file.schema.js` constants feed both Multer `fileFilter` and Zod; never duplicate
4. **`path` is internal only** — adapters never include `path` in `saveFiles()` / `listFiles()` returns; service accesses it only through `getFileById()` / `deleteFileById()` for disk operations
5. **Async errors** — always `try/catch → next(err)`; `errorHandler.js` handles Multer by `err.name === 'MulterError'`; maps invalid/not-found IDs to 400/404
6. **Env vars only** — no hardcoded ports, URLs, secrets, paths, or connection strings
7. **No DB logic in service** — `file.service.js` calls only `FileRepository` methods; never imports `mongoose`, `pg`, or `mssql` directly

### Frontend

8. **TypeScript strict mode** — no `any`; all component props fully typed
9. **`@` alias** resolves to `frontend/src/` — use `@/` for all internal imports
10. **Ark UI reset pattern** — reset `FileUpload.Root` with `key={uploadKey}`; increment after each successful upload
11. **`motion/react` imports** — use `motion`, `AnimatePresence` from `motion/react`; never from `framer-motion`
12. **shadcn primitives** at `src/app/components/ui/` — **do not overwrite or move them**
13. **Module components** go in `src/components/<module-name>/` — separate from shadcn

---

## Known Issues & Workarounds

### `fdir@6.5.0` — Empty ESM dist file

Causes Vite startup failure: `SyntaxError: The requested module 'fdir' does not provide an export named 'fdir'`

**Fix** — overwrite `node_modules/fdir/dist/index.mjs`:
```js
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { fdir } = require('./index.cjs');
export { fdir };
```

**Permanent fix** — add to `frontend/package.json`:
```json
"overrides": { "fdir": "6.4.2" }
```

---

## Module Status

| Module      | Status   | Pipeline                  | Route   |
|-------------|----------|---------------------------|---------|
| File Upload | ✅ Done  | `file-upload-pipeline.md` | `/files`|
| Auth/Login  | 🔲 Planned | —                       | —       |
| RBAC        | 🔲 Planned | —                       | —       |
| Billing     | 🔲 Planned | —                       | —       |

---

## Agent Execution Order (Always)

```
Validator → Backend → Frontend (Component → Page → Service) → Security → Integration
```

Never reorder. Never skip a phase. Check the gate condition after each phase.
