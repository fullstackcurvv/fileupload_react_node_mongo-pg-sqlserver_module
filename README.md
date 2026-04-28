# File Upload Module

A production-ready, full-stack file upload module built on the MERN stack with a **database-agnostic backend** — switch between MongoDB, PostgreSQL, and SQL Server by changing one `.env` variable.

---

## Features

- Drag-and-drop or button-triggered file upload (up to 10 files, 100 MB each)
- Dark-themed table UI — NAME / TYPE / SIZE / ACTIONS
- Per-file download and delete; bulk "Remove all"
- Animated row transitions (motion v12)
- Upload progress bar via Axios `onUploadProgress`
- Rate limiting: 20 upload requests / 15 min per IP
- MIME whitelist enforced at both Multer and Zod layers
- Files stored on disk — never returned as base64 or served as static

---

## Tech Stack

| Layer    | Technology                                              |
|----------|---------------------------------------------------------|
| Backend  | Node.js 20 + Express 4, clean architecture (CJS)        |
| Database | MongoDB (Mongoose) / PostgreSQL (pg) / SQL Server (mssql) |
| Storage  | Multer — disk storage in `backend/uploads/`             |
| Frontend | React 18 + Vite 6 + TypeScript (strict)                 |
| Styling  | Tailwind CSS v4 (`@tailwindcss/vite` plugin)            |
| UI       | shadcn/ui + Ark UI file upload                          |
| HTTP     | Axios with Vite proxy                                   |
| Animate  | motion v12 (`motion/react`)                             |

---

## Quick Start

### 1. Clone & install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure the database

The active database is set by `DB_TYPE` in `backend/.env`. The repo ships three presets:

```bash
# MongoDB (default — already configured in .env)
cp backend/.env.mongodb backend/.env

# PostgreSQL
cp backend/.env.postgresql backend/.env
# → edit PG_USER and PG_PASSWORD

# SQL Server
cp backend/.env.sqlserver backend/.env
# → edit MSSQL_USER and MSSQL_PASSWORD
```

> **PostgreSQL / SQL Server**: the `files` table is auto-created on first connection — no migration needed.

### 3. Start the servers

```bash
# Terminal 1 — backend
cd backend
npm start        # or: npm run dev  (requires nodemon)

# Terminal 2 — frontend
cd frontend
npm run dev
```

- Backend: http://localhost:5000
- Frontend: http://localhost:5173
- Health check: http://localhost:5000/health

---

## API Reference

All endpoints are at `/api/files`. Responses follow `{ success, data | message }`.

| Method | Endpoint            | Description                          |
|--------|---------------------|--------------------------------------|
| POST   | `/upload`           | Upload 1–10 files (multipart/form-data, field: `files`) |
| GET    | `/`                 | List all files (newest first)         |
| GET    | `/:id/download`     | Download a file as binary attachment  |
| DELETE | `/`                 | Delete all files                      |
| DELETE | `/:id`              | Delete a single file                  |

---

## Project Structure

```
source code1/
├── backend/
│   ├── server.js
│   ├── .env                    ← active config (copy from .env.*)
│   ├── .env.mongodb
│   ├── .env.postgresql
│   ├── .env.sqlserver
│   ├── package.json
│   └── src/
│       ├── config/db.js        ← thin connect() shim
│       ├── db/
│       │   ├── index.js        ← DB_TYPE dispatcher
│       │   └── adapters/
│       │       ├── mongodb/
│       │       ├── postgresql/
│       │       └── sqlserver/
│       ├── models/File.model.js
│       ├── controllers/
│       ├── services/
│       ├── middleware/
│       ├── routes/
│       └── validators/
└── frontend/
    ├── vite.config.ts
    ├── package.json
    └── src/
        ├── app/App.tsx
        ├── components/file-upload/
        ├── pages/FileUploadPage.tsx
        ├── hooks/useFiles.ts
        ├── services/fileService.ts
        └── validators/file-upload.schema.ts
```

---

## Switching Databases (zero code changes)

```bash
cp backend/.env.postgresql backend/.env
# edit credentials, then:
npm start --prefix backend
```

That's it — no code changes required.

---

## Known Issues

### `fdir@6.5.0` — empty ESM dist

Vite may fail with `SyntaxError: The requested module 'fdir' does not provide an export named 'fdir'`.

**Fix** (already in `frontend/package.json`):
```json
"overrides": { "fdir": "6.4.2" }
```
Run `npm install` after adding this — it pins `fdir` to the working version.
# fileupload_react_node_mongo-pg-sqlserver_module
