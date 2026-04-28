# Security Notes — File Upload Module

## Controls in Place

### Upload Restrictions
- **MIME whitelist** enforced at two layers: Multer `fileFilter` AND Zod schema (`file.schema.js` / `file-upload.schema.ts`). A file is only accepted if its MIME type is in the explicit allow-list of 17 types.
- **File size**: max 100 MB per file, enforced by Multer `limits.fileSize`.
- **File count**: max 10 files per request, enforced by Multer `limits.files`.

### Rate Limiting
- Upload endpoint (`POST /api/files/upload`) is rate-limited to **20 requests per 15 minutes per IP** via `express-rate-limit`.
- No rate limit on read/download/delete endpoints (add if needed for your threat model).

### File Storage
- Uploaded files are stored in `backend/uploads/` — **not** inside `public/` and **not** registered with `express.static`.
- Files are never served directly from disk via Express static middleware; they are streamed through `res.download()` only on explicit `GET /:id/download` requests.

### Path Exposure
- The `path` field (absolute disk path) is **never included in any API response**.
- DB adapters exclude `path` from `saveFiles()` and `listFiles()` returns.
- Only `getFileById()` and `deleteFileById()` return `path`, and only for internal service use (disk unlink / `res.download`).

### Secrets
- `JWT_SECRET` is read from `process.env` — never hardcoded.
- Database credentials are read from `process.env` — never hardcoded.
- `.env` files must be added to `.gitignore` before committing.

### CORS
- Cross-origin requests are restricted to `process.env.CLIENT_URL` only.

### Error Handling
- Multer errors are caught by `err.name === 'MulterError'` (DB-agnostic).
- Invalid ID format returns 400 without leaking internal DB error details.
- Adapter not-found errors return 404 with a generic message.
- Stack traces are logged server-side only; clients never receive stack traces.

---

## Recommendations Before Production

1. Set a strong, random `JWT_SECRET` (min 32 chars).
2. Enable HTTPS and set `secure: true` on any cookies.
3. Add authentication middleware to all routes.
4. Scan uploaded files with ClamAV or similar before saving.
5. Store `uploads/` on object storage (S3, Azure Blob) rather than local disk.
6. Add `.env` to `.gitignore`.
7. Run `npm audit` regularly and pin known-good versions.
