# File Upload Pipeline — Full Stack Auto-Executor (DB-Agnostic)

## ONE-LINER TRIGGER

```
Run pipeline: .claude/pipelines/file-upload-pipeline.md
```

---

## Auto-Execution Instructions for Claude

When triggered, Claude MUST read these files first WITHOUT pausing:

1. `.claude/CLAUDE.md`                          ← project context, tech stack, adapter pattern, coding rules
2. `.claude/modules/file-upload/spec.md`        ← full module spec, FileRecord shape, API contract
3. `.claude/modules/file-upload/tasks.md`       ← phase-by-phase task checklist (adapter tasks included)
4. `.claude/workflows/file-upload-flow.md`      ← execution diagram and expected file tree

Then execute every task in `tasks.md` in strict phase order.
Check the gate condition after each phase — fix before advancing, never skip.

---

## Module Summary

| Field      | Value                                                  |
|------------|--------------------------------------------------------|
| Domain     | FileUpload                                             |
| Module     | FileUpload                                             |
| Route      | `/files`                                               |
| Endpoints  | `POST /api/files/upload`                               |
|            | `GET /api/files`                                       |
|            | `GET /api/files/:id/download`                          |
|            | `DELETE /api/files/:id`                                |
|            | `DELETE /api/files`                                    |
| DB support | MongoDB / PostgreSQL / SQL Server (via DB_TYPE env var)|
| BE output  | `source code1/backend/`                                |
| FE output  | `source code1/frontend/src/`                           |

---

## Pre-Flight Checks

Verify these exist before Phase 1. Do NOT recreate them:

| File                                          | Expected status       |
|-----------------------------------------------|-----------------------|
| `frontend/src/services/fileService.ts`        | ✅ exists             |
| `frontend/src/hooks/useFiles.ts`              | ✅ exists             |
| `frontend/src/app/components/ui/*`            | ✅ exists             |
| `frontend/vite.config.ts`                     | ✅ proxy + alias      |
| `backend/.env`                                | ✅ has DB_TYPE set    |

Verify `frontend/package.json` contains:
- `@ark-ui/react` ✅
- `motion` ✅ (v12 — **not** `framer-motion`)
- `lucide-react` ✅
- `axios` ✅
- `zod` ✅

Verify `backend/package.json` contains all three DB drivers:
- `mongoose` ✅ (for MongoDB adapter)
- `pg` ✅ (for PostgreSQL adapter)
- `mssql` ✅ (for SQL Server adapter)

If `axios` or `zod` are missing from the frontend, add them in the Integration phase.
If any DB driver is missing from the backend, add it in the Backend phase.

---

## Gate Sequence

```
Context files read (CLAUDE.md + spec + tasks + workflow)
    │
    ▼
[Phase 1] Validator Agent
  ├── backend/src/validators/file.schema.js (CJS)
  └── frontend/src/validators/file-upload.schema.ts (ESM)
    │ GATE: ALLOWED_MIMES (17 types) + MAX_FILE_SIZE + MAX_FILES in both ✓
    ▼
[Phase 2] Backend Agent
  │
  ├── [2a] DB Adapter Layer
  │     ├── src/db/index.js                  (reads DB_TYPE; dispatches to adapter)
  │     ├── src/db/adapters/mongodb/index.js  (Mongoose — connect + FileRepository)
  │     ├── src/db/adapters/postgresql/index.js (pg — connect + FileRepository + auto DDL)
  │     └── src/db/adapters/sqlserver/index.js  (mssql — connect + FileRepository + auto DDL)
  │
  ├── [2b] Application Layer
  │     ├── models/File.model.js             (Mongoose schema — mongodb adapter only)
  │     ├── config/db.js                     (thin shim — calls db/index.js connect())
  │     ├── middleware/upload.js             (Multer: diskStorage + fileFilter + limits)
  │     ├── middleware/rateLimiter.js        (20 req/15 min — upload only)
  │     ├── middleware/errorHandler.js       (MulterError by err.name; DB-agnostic 404/400)
  │     ├── services/file.service.js         (calls FileRepository only — no DB imports)
  │     ├── controllers/file.controller.js   (thin — delegates to service)
  │     ├── routes/file.routes.js            (DELETE / before DELETE /:id)
  │     ├── server.js                        (CORS from CLIENT_URL; uploads/ auto-created)
  │     ├── .env.mongodb / .env.postgresql / .env.sqlserver
  │     └── package.json                     (includes mongoose + pg + mssql)
  │
  │ GATE: db/index.js dispatches correctly; all three adapters implement FileRepository;
  │       uploads/ auto-created; all .env presets present; package.json complete ✓
    ▼
[Phase 3a] Component Agent
  ├── components/file-upload/FileTypeIcon.tsx   (MIME/ext → lucide icon)
  ├── components/file-upload/FileDropzone.tsx   (Ark UI Dropzone — empty state)
  ├── components/file-upload/FileTableRow.tsx   (motion.div fade-in/out)
  └── components/file-upload/FileTable.tsx      (header + rows + dropzone switch)
    │ GATE: no unresolved imports; all props typed; imports from motion/react ✓
    ▼
[Phase 3b] Page Agent
  ├── pages/FileUploadPage.tsx
  │     ├── uploadKey state (reset Ark UI after each upload)
  │     ├── FileUpload.Root key={uploadKey} onFileAccept → handleUpload
  │     ├── progress bar via motion.div width animation
  │     └── error inline banner
  └── src/app/App.tsx updated (BrowserRouter + /files route + * redirect)
    │ GATE: page compiles; useFiles wired; handleUpload resets uploadKey ✓
    ▼
[Phase 3c] Service Agent
  ├── Confirm fileService.ts exports: uploadFiles/listFiles/downloadFile/deleteFile/deleteAllFiles
  └── Confirm useFiles.ts imported at @/hooks/useFiles in FileUploadPage.tsx
    │ GATE: onFileAccept → handleUpload → uploadFiles; hook state flows to page ✓
    ▼
[Phase 4] Security Agent
  ├── MIME whitelist: Multer fileFilter AND Zod (double enforcement)
  ├── path never in responses: adapters exclude it from saveFiles/listFiles; internal only in get/delete methods
  ├── Rate limit: POST /upload only
  ├── Multer limits from constants (not hardcoded)
  ├── uploads/ not in public/ and not served as express.static
  ├── errorHandler catches by err.name === 'MulterError' (DB-agnostic)
  └── Write SECURITY.md
    │ GATE: all 6 controls confirmed; SECURITY.md written ✓
    ▼
[Phase 5] Integration Agent
  ├── vite.config.ts: /api → http://localhost:5000
  ├── @ alias → ./src
  ├── CORS uses process.env.CLIENT_URL
  ├── Axios baseURL: '/api'
  ├── uploads/ created on server startup
  ├── Package deps present (all three DB drivers in BE; axios+zod in FE)
  ├── Write README.md (include DB-switching instructions)
  └── Verify end-to-end for each DB: upload → list → download → delete
    │ GATE: end-to-end verified across all three adapters ✓
    ▼
OUTPUT ✅
  source code1/backend/
  source code1/frontend/src/
  source code1/SECURITY.md
  source code1/README.md
```

---

## Final Status Print

```
✅ Pipeline Complete — File Upload (DB-Agnostic)
Backend  : source code1/backend/
           ├── src/db/index.js
           ├── src/db/adapters/mongodb/index.js
           ├── src/db/adapters/postgresql/index.js
           └── src/db/adapters/sqlserver/index.js
Frontend : source code1/frontend/src/components/file-upload/
           source code1/frontend/src/pages/FileUploadPage.tsx
           source code1/frontend/src/validators/file-upload.schema.ts
Security : source code1/SECURITY.md
Docs     : source code1/README.md

DB switch: cp backend/.env.<mongodb|postgresql|sqlserver> backend/.env && npm start
```
