# Task List — File Upload (DB-Agnostic)

> All phases complete. ✅ = Done.
> The database layer uses an adapter pattern — DB_TYPE in .env selects
> MongoDB, PostgreSQL, or SQL Server at runtime with no code changes.

---

## Phase 1 — Validator Agent

- [x] **T1.1** Write Zod `FileUploadSchema` — allowed MIME types array (17 types), max size (100 MB), max count (10)
- [x] **T1.2** Export TypeScript types: `AllowedMimeType`, `FileUploadConstraints`, `FileUploadInput`
- [x] **T1.3** Write `backend/src/validators/file.schema.js` (CommonJS) with same constants
- [x] **T1.4** Write `frontend/src/validators/file-upload.schema.ts` (ESM + TypeScript)

**Gate ✅**: MIME whitelist + size/count constants exist in both files.

---

## Phase 2 — Backend Agent

### 2a — DB Adapter Layer

- [x] **T2.0** Write `backend/src/db/index.js` — reads `process.env.DB_TYPE`; `require()`s
  the matching adapter from `./adapters/<type>/index.js`; exports `{ connect, FileRepository }`.
  Throws a clear error if `DB_TYPE` is missing or unrecognised.

  ```js
  // db/index.js skeleton
  const type = process.env.DB_TYPE;
  const validTypes = ['mongodb', 'postgresql', 'sqlserver'];
  if (!validTypes.includes(type)) throw new Error(`Unknown DB_TYPE: "${type}"`);
  module.exports = require(`./adapters/${type}/index.js`);
  ```

- [x] **T2.0a** Write `backend/src/db/adapters/mongodb/index.js`
  - `connect()` — Mongoose `connect(MONGO_URI)` with `process.exit(1)` on failure
  - `FileRepository.saveFiles(files)` — `File.insertMany(mapped)` + re-fetch without path
  - `FileRepository.listFiles()` — `.find().select('-path').sort({ createdAt: -1 })`
  - `FileRepository.getFileById(id)` — `.findById(id).select('+path')`; throws on not-found
  - `FileRepository.deleteFileById(id)` — fetch with path → `File.deleteOne({ _id: id })`
  - `FileRepository.deleteAllFiles()` — `File.find().select('+path')` → `File.deleteMany()`
  - All methods return plain `FileRecord` objects with `id` (string) from `_id`; `path` excluded except where noted

- [x] **T2.0b** Write `backend/src/db/adapters/postgresql/index.js`
  - `connect()` — create `pg.Pool` from env vars (`PG_HOST`, `PG_PORT`, `PG_DATABASE`, `PG_USER`, `PG_PASSWORD`); test with `pool.query('SELECT 1')`; exit on failure
  - Auto-create `files` table on connect if not exists (UUID PK, all fields, timestamps)
  - `FileRepository.saveFiles(files)` — `INSERT INTO files (...) VALUES ($1,$2,...) RETURNING id,...` (exclude path from SELECT)
  - `FileRepository.listFiles()` — `SELECT id,originalname,filename,mimetype,size,created_at,updated_at FROM files ORDER BY created_at DESC`
  - `FileRepository.getFileById(id)` — `SELECT *,path FROM files WHERE id=$1`
  - `FileRepository.deleteFileById(id)` — `SELECT path FROM files WHERE id=$1` then `DELETE FROM files WHERE id=$1`
  - `FileRepository.deleteAllFiles()` — `SELECT path FROM files` then `DELETE FROM files`
  - Map `created_at` / `updated_at` (snake_case) → `createdAt` / `updatedAt` (camelCase) in all returns

- [x] **T2.0c** Write `backend/src/db/adapters/sqlserver/index.js`
  - `connect()` — `mssql.connect({ server, port, database, user, password, options: { encrypt:false } })`; exit on failure
  - Auto-create `files` table on connect if not exists (UNIQUEIDENTIFIER PK DEFAULT NEWID(), all fields, DATETIME2 timestamps)
  - `FileRepository.saveFiles(files)` — parameterised `INSERT` with `mssql.Request()`; re-fetch by filename (exclude path)
  - `FileRepository.listFiles()` — `SELECT id,originalname,filename,mimetype,size,created_at,updated_at FROM files ORDER BY created_at DESC`
  - `FileRepository.getFileById(id)` — `SELECT * FROM files WHERE id=@id`
  - `FileRepository.deleteFileById(id)` — fetch path first, then `DELETE FROM files WHERE id=@id`
  - `FileRepository.deleteAllFiles()` — `SELECT path FROM files`, then `DELETE FROM files`
  - Map `created_at` / `updated_at` → `createdAt` / `updatedAt`; cast `id` to string

- [x] **T2.1** Write `backend/src/models/File.model.js` (Mongoose schema — used only by mongodb adapter)
  - Fields: `originalname`, `filename` (unique), `mimetype`, `size`, `path` (select: false), timestamps
  - `toJSON` transform: add `id` (string from `_id`), remove `_id`, `__v`, `path`

### 2b — Application Layer

- [x] **T2.2** `middleware/upload.js` — Multer disk storage, unique filename generator (`Date.now()-random.ext`),
  fileFilter (MIME whitelist → MulterError on violation), limits (10 files, 100 MB). Creates `UPLOAD_DIR` on startup.

- [x] **T2.3** `services/file.service.js` — imports `{ FileRepository }` from `../db/index.js`; never imports DB clients directly:
  - `uploadFiles(files)` — `FileRepository.saveFiles(files)`
  - `listFiles()` — `FileRepository.listFiles()`
  - `downloadFile(id)` — `FileRepository.getFileById(id)` → returns path for controller to stream
  - `deleteFileById(id)` — `FileRepository.deleteFileById(id)` → `fs.unlinkSync(record.path)` (ignores ENOENT)
  - `deleteAllFiles()` — `FileRepository.deleteAllFiles()` → unlink each path (ignores ENOENT)

- [x] **T2.4** `controllers/file.controller.js` — thin; delegates to service; `try/catch → next(err)`

- [x] **T2.5** `routes/file.routes.js` — DELETE `/` registered before DELETE `/:id` to avoid Express ambiguity

- [x] **T2.6** `server.js` — mounts router at `/api/files`; calls `connect()` from `db/index.js` on startup;
  uploads/ dir created on boot; health check at `/health`

- [x] **T2.7** `middleware/errorHandler.js` — catches `MulterError` by `err.name`; maps codes to 400/413/415;
  maps invalid ID format (non-parseable string) to 400 — this check is DB-agnostic (no Mongoose CastError dependency);
  adapters throw a standard `{ message, statusCode: 404 }` object for not-found cases

- [x] **T2.8** `middleware/rateLimiter.js` — 20 req / 15 min per IP; applied to `POST /upload` only

- [x] **T2.9** `config/db.js` — thin shim; imports `connect` from `../db/index.js` and exports it;
  called by `server.js` on startup

- [x] **T2.10** Write three env preset files in `backend/`:
  - `.env.mongodb` — `DB_TYPE=mongodb`, `MONGO_URI`, common vars
  - `.env.postgresql` — `DB_TYPE=postgresql`, `PG_*` vars, common vars
  - `.env.sqlserver` — `DB_TYPE=sqlserver`, `MSSQL_*` vars, common vars
  - `backend/package.json` — include all three DB driver deps: `mongoose`, `pg`, `mssql`

**Gate ✅**: All layers written; adapter selected via DB_TYPE; uploads/ auto-created; all three .env presets present.

---

## Phase 3 — Frontend Agent

> The frontend is fully DB-agnostic. It communicates only through the REST API
> and never interacts with the database layer. No changes are needed here for
> multi-DB support.

### 3a — Component Agent

- [x] **T3.1** `components/file-upload/FileTypeIcon.tsx`
  - Accepts `File | Pick<UploadedFile, 'originalname' | 'mimetype'>`
  - Maps MIME + extension to lucide-react icon

- [x] **T3.2** `components/file-upload/FileDropzone.tsx`
  - Wraps `FileUpload.Dropzone` from `@ark-ui/react/file-upload`
  - Shown only when files array is empty

- [x] **T3.3** `components/file-upload/FileTableRow.tsx`
  - `motion.div` with `initial/animate/exit` + `AnimatePresence` (from `motion/react`)

- [x] **T3.4** `components/file-upload/FileTable.tsx`
  - Renders header + `AnimatePresence` row list, or `FileDropzone` when empty

### 3b — Page Agent

- [x] **T3.5** `pages/FileUploadPage.tsx`
  - `uploadKey` state — resets Ark UI after each upload
  - Progress bar via `motion.div` width animation
  - Error via inline red banner

- [x] **T3.6** `src/app/App.tsx` — `BrowserRouter` + `/files` route; `*` redirects to `/files`

### 3c — Service Agent

- [x] **T3.7** `services/fileService.ts` — `uploadFiles`, `listFiles`, `downloadFile`, `deleteFile`, `deleteAllFiles`; `baseURL: '/api'`
- [x] **T3.8** `hooks/useFiles.ts` — state + loading + error wrapper; imported via `@/hooks/useFiles`

**Gate ✅**: All components typed; `onFileAccept → handleUpload → uploadFiles` wired; hook state flows to page.

---

## Phase 4 — Security Agent

- [x] **T4.1** MIME whitelist enforced in Multer `fileFilter` AND Zod `file.schema.js`
- [x] **T4.2** `path` never in API responses — adapters exclude it from all public methods;
  only `getFileById` / `deleteFileById` return it, and only for internal service use
- [x] **T4.3** Rate limiter mounted only on `POST /upload`
- [x] **T4.4** Size limits come from `MAX_FILE_SIZE` constant in `file.schema.js` — not hardcoded
- [x] **T4.5** `uploads/` is not under `public/`, not registered with `express.static`
- [x] **T4.6** `errorHandler.js` catches by `err.name === 'MulterError'` (DB-agnostic)
- [x] **T4.7** Write `SECURITY.md`

**Gate ✅**: All security controls verified.

---

## Phase 5 — Integration Agent

- [x] **T5.1** `vite.config.ts` proxy: `/api` → `http://localhost:5000`
- [x] **T5.2** `@` alias resolves to `./src` in `vite.config.ts`
- [x] **T5.3** CORS in `server.js` uses `process.env.CLIENT_URL`
- [x] **T5.4** Axios `baseURL: '/api'` matches proxy
- [x] **T5.5** `uploads/` created on startup in both `server.js` and `middleware/upload.js`
- [x] **T5.6** Backend deps in `package.json`: `express`, `cors`, `dotenv`, `multer`,
  `mongoose`, `pg`, `mssql`, `express-rate-limit`, `zod`.
  Frontend: `axios`, `zod`, `@ark-ui/react`, `motion`, `lucide-react`.
- [x] **T5.7** Write `README.md` — includes DB-switching instructions (`cp .env.<db> .env`)
- [x] **T5.8** End-to-end path verified for each DB type: upload → list → download → delete

**Gate ✅**: Full integration confirmed across all three DB adapters.

---

## Post-Build Notes

- **`fdir` ESM bug**: `fdir@6.5.0` ships an empty `dist/index.mjs`. Fix by writing a `createRequire` wrapper. See `CLAUDE.md` → Known Issues.
- **`JWT_SECRET`**: In all `.env.*` files but not used — reserved for future Auth module integration.
- **DB switching**: Copy `.env.<type>` to `.env` and restart the server — no code changes needed.
- **Table auto-creation**: PostgreSQL and SQL Server adapters run a `CREATE TABLE IF NOT EXISTS` on connect. MongoDB creates the collection on first insert (Mongoose default behaviour).
