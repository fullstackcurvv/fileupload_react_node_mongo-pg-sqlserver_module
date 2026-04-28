# Pipelines — File Upload Module (DB-Agnostic)

All auto-executing Claude Cowork pipelines for this project.

---

## How to Run

Paste the one-liner into Claude and press Enter. Claude will auto-execute
all agents in sequence without pausing for confirmation.

```
Run pipeline: .claude/pipelines/file-upload-pipeline.md
```

---

## Available Pipelines

| Pipeline File               | Module       | Status    | Trigger                                                       |
|-----------------------------|--------------|-----------|---------------------------------------------------------------|
| `file-upload-pipeline.md`   | File Upload  | ✅ Done   | `Run pipeline: .claude/pipelines/file-upload-pipeline.md`    |

---

## What the File Upload Pipeline Does

Builds (or rebuilds) the complete File Upload module end-to-end in five phases:

1. **Validator** — Zod schema: 17-MIME whitelist, 100 MB max, 10 file max; written to both BE and FE.

2. **Backend** — Express + Multer + **DB adapter layer**: implements the same 5 REST endpoints
   for MongoDB (Mongoose), PostgreSQL (pg), and SQL Server (mssql). The active database is
   determined solely by `DB_TYPE` in `backend/.env` — no code changes are needed to switch.
   Architecture: `routes → controllers → services → FileRepository (adapter)`.

3. **Frontend** — React components (`FileTable`, `FileTableRow`, `FileTypeIcon`, `FileDropzone`) +
   `FileUploadPage`; wired to `useFiles` hook and Ark UI. Fully DB-agnostic — communicates
   only through the REST API.

4. **Security** — MIME enforcement audit, `path`-exposure check (adapters never leak path
   in list/save responses), rate-limit scope verify; writes `SECURITY.md`.

5. **Integration** — CORS, Vite proxy, uploads/ dir auto-creation, package deps (all three DB
   drivers in backend), end-to-end path verify for each DB type; writes `README.md`.

---

## Context Files Read Before Execution

- `.claude/CLAUDE.md` — project context, adapter pattern, DB schema equivalence, coding rules
- `.claude/modules/file-upload/spec.md` — FileRecord shape, API contract, adapter interface
- `.claude/modules/file-upload/tasks.md` — all phases including adapter tasks (T2.0–T2.0c)
- `.claude/workflows/file-upload-flow.md` — data flow diagram + adapter dispatch + file tree

---

## Output Paths

- `source code1/backend/` — includes `src/db/index.js` + all three adapter implementations
- `source code1/frontend/src/components/file-upload/`
- `source code1/frontend/src/pages/FileUploadPage.tsx`
- `source code1/frontend/src/validators/file-upload.schema.ts`
- `source code1/SECURITY.md`
- `source code1/README.md`

---

## Pre-Flight Checks (Run Before Any Pipeline)

| File                                          | Must exist | Notes                                       |
|-----------------------------------------------|------------|---------------------------------------------|
| `frontend/src/services/fileService.ts`        | ✅         | Axios service — 5 endpoints                 |
| `frontend/src/hooks/useFiles.ts`              | ✅         | State + loading + error wrapper             |
| `frontend/src/app/components/ui/*`            | ✅         | shadcn primitives — do not overwrite        |
| `frontend/vite.config.ts`                     | ✅         | Proxy `/api`→`:5000` + `@` alias            |
| `backend/.env`                                | ✅         | Must contain `DB_TYPE=mongodb|postgresql|sqlserver` |
| `frontend/package.json` has `@ark-ui/react`   | ✅         | v5.x                                        |
| `frontend/package.json` has `motion`          | ✅         | v12 — import from `motion/react`            |
| `frontend/package.json` has `axios`           | ✅         | Added during Phase 5 if missing             |
| `frontend/package.json` has `zod`             | ✅         | Added during Phase 5 if missing             |
| `backend/package.json` has `mongoose`         | ✅         | MongoDB adapter dependency                  |
| `backend/package.json` has `pg`               | ✅         | PostgreSQL adapter dependency               |
| `backend/package.json` has `mssql`            | ✅         | SQL Server adapter dependency               |

---

## Switching Databases

```bash
# No code changes required. Only swap the active .env:
cp backend/.env.mongodb    backend/.env && npm start --prefix backend   # MongoDB
cp backend/.env.postgresql backend/.env && npm start --prefix backend   # PostgreSQL
cp backend/.env.sqlserver  backend/.env && npm start --prefix backend   # SQL Server
```

---

## Adding a New Pipeline

When adding a new module, create:

```
.claude/
├── modules/<domain>/<module>/
│   ├── spec.md       ← UI + API contract + security requirements
│   └── tasks.md      ← Phase-by-phase agent task checklist
├── pipelines/
│   └── <domain>-<module>-pipeline.md   ← One-liner trigger + gate sequence
└── workflows/
    └── <domain>-<module>-flow.md       ← Execution diagram + expected file tree
```

Then add a row to the pipeline table above and update the module status table in `CLAUDE.md`.
