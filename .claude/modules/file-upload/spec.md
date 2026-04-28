# Module Spec — File Upload

## Identity

| Field          | Value                                                    |
|----------------|----------------------------------------------------------|
| Domain         | FileUpload                                               |
| Module         | FileUpload                                               |
| Status         | ✅ Done                                                  |
| Backend path   | `source code1/backend/`                                  |
| Frontend path  | `source code1/frontend/src/`                             |
| Frontend route | `/files`                                                 |
| API base       | `/api/files`                                             |

---

## Purpose

Allow users to upload, view, download, and delete files through a dark-themed
table UI. The table displays NAME, TYPE, SIZE, and ACTIONS (download + delete)
for each file. Users can add files via a button trigger or drag-and-drop dropzone,
and remove individual files or all files at once.

---

## UI Reference

UI reference image: `source code1/file_upload.jpg`

### Layout
- **Title**: "File Upload" (top-left, `text-xl font-semibold text-white`)
- **Theme toggle**: sun/moon icon button (top-right)
- **Files counter**: "Files (N)" — updates live as files are added/removed
- **Action buttons**: "Add files" (Ark UI Trigger) + "Remove all" (calls `deleteAllFiles`)
- **Table columns**: NAME | TYPE | SIZE | ACTIONS
- **Per-row**: file-type icon + filename | extension label | formatted size | download + delete icons
- **Empty state**: Ark UI `FileUpload.Dropzone` with dashed border

### Dark Theme Colours (actual Tailwind classes in use)

| Element           | Classes                                                         |
|-------------------|-----------------------------------------------------------------|
| Page background   | `bg-[#0f1117]`                                                  |
| Table container   | `bg-[#161b27]` + `border border-gray-700 rounded-lg`           |
| Table header row  | `bg-[#1a2035]` + `text-gray-400 text-xs uppercase tracking-wide`|
| Table data row    | `border-b border-gray-700 text-gray-100`                        |
| Action icons      | `text-gray-500 hover:text-gray-300` / `hover:text-red-400`      |
| "Add files" btn   | `border-gray-600 bg-transparent text-gray-300 hover:bg-gray-800`|
| "Remove all" btn  | same as "Add files"                                             |
| Dropzone bg       | `bg-[#161b27] hover:bg-[#1a2035]` + `border-dashed border-gray-600` |

### File Type Icons (lucide-react)

| MIME / Extension           | Icon             |
|----------------------------|------------------|
| PDF / DOC / DOCX           | `FileText`       |
| ZIP / RAR / x-zip          | `FileArchive`    |
| XLS / XLSX / spreadsheetml | `FileSpreadsheet`|
| video/* / .mp4 / .mov      | `Video`          |
| audio/* / .mp3 / .wav      | `Headphones`     |
| image/*                    | `Image`          |
| Default                    | `File`           |

---

## Backend — File Record (Database-Agnostic)

All database adapters persist the same logical fields and return a uniform
`FileRecord` shape. The underlying storage mechanism differs per adapter
(document / row / record), but the service and controller always see the same object.

```js
// FileRecord — returned by every adapter method (path excluded except where noted)
{
  id:           String,   // DB identifier as string (ObjectId / UUID / int)
  originalname: String,   // original filename from browser (trimmed)
  filename:     String,   // multer-generated unique name (unique across all records)
  mimetype:     String,   // MIME type string
  size:         Number,   // file size in bytes
  createdAt:    String,   // ISO 8601 timestamp
  updatedAt:    String,   // ISO 8601 timestamp
  // `path` present ONLY in getFileById() and deleteFileById() — never in list/save
}
```

### DB Adapter Location

```
backend/src/db/
├── index.js                  ← reads DB_TYPE env var; exports { connect, FileRepository }
└── adapters/
    ├── mongodb/index.js      ← Mongoose implementation
    ├── postgresql/index.js   ← pg (node-postgres) implementation
    └── sqlserver/index.js    ← mssql implementation
```

Each adapter implements the same `FileRepository` interface:

```js
FileRepository.saveFiles(files)        // MulterFile[] → FileRecord[]    (no path)
FileRepository.listFiles()             //             → FileRecord[]    (no path, newest first)
FileRepository.getFileById(id)         // string     → FileRecord      (WITH path)
FileRepository.deleteFileById(id)      // string     → FileRecord      (WITH path for disk unlink)
FileRepository.deleteAllFiles()        //             → FileRecord[]   (WITH paths for disk unlink)
```

`file.service.js` calls these methods exclusively — it never imports a DB client directly.

---

## API Contract

### POST `/api/files/upload`

**Request**: `multipart/form-data`, field name `files`, up to 10 files, max 100 MB each.

**Success `201`**:
```json
{
  "success": true,
  "data": [
    {
      "id": "string",
      "originalname": "string",
      "filename": "string",
      "mimetype": "string",
      "size": 1024,
      "createdAt": "ISO string",
      "updatedAt": "ISO string"
    }
  ]
}
```

**Error responses**:
| Status | Code / Condition             | Trigger                      |
|--------|------------------------------|------------------------------|
| 400    | LIMIT_FILE_COUNT             | More than 10 files           |
| 400    | —                            | No files in request          |
| 400    | Invalid ID format            | Non-parseable ID in route    |
| 413    | LIMIT_FILE_SIZE              | File exceeds 100 MB          |
| 415    | LIMIT_UNEXPECTED_FILE        | MIME type not in whitelist   |
| 500    | —                            | Disk or DB error             |

---

### GET `/api/files`

Returns all files, newest first. `path` is never included in any response.

**Success `200`**: `{ "success": true, "data": [ ...FileRecord ] }`

---

### GET `/api/files/:id/download`

Streams the file as a binary download. Sets `Content-Disposition: attachment`.
The adapter fetches `path` internally; it is never sent to the client.

**Success `200`**: binary stream
**Error `404`**: file not found in DB or on disk

---

### DELETE `/api/files/:id`

Service calls `FileRepository.deleteFileById(id)` → gets path → `fs.unlinkSync` → record removed.

**Success `200`**: `{ "success": true, "message": "File deleted" }`
**Error `404`**: file not found

---

### DELETE `/api/files`

Service calls `FileRepository.deleteAllFiles()` → gets paths → unlinks each → all records removed.

**Success `200`**: `{ "success": true, "message": "All files deleted" }`

---

## Zod Validation Schema

Defined in two mirrored files — **keep them in sync**:
- `backend/src/validators/file.schema.js` (CommonJS)
- `frontend/src/validators/file-upload.schema.ts` (ESM, TypeScript)

```ts
const ALLOWED_MIMES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf',
  'application/zip', 'application/x-zip-compressed',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'audio/mpeg', 'audio/wav',
  'video/mp4', 'video/quicktime',
  'text/plain', 'text/csv',
];

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
const MAX_FILES     = 10;
```

These constants are the **single source of truth** for both Multer `fileFilter`/`limits`
and the Zod schema. Never hardcode them elsewhere.

---

## UX Flow

1. Page loads → `useFiles` hook calls `GET /api/files` → populates table.
2. User clicks "Add files" → Ark UI `FileUpload.Trigger` opens file picker.
3. Files accepted → `onFileAccept` fires → `handleUpload(accepted)` called.
4. `handleUpload` calls `useFiles.uploadFiles()` then increments `uploadKey` to reset Ark UI's internal state.
5. Upload progress bar animates from 0 → 100% via Axios `onUploadProgress`.
6. On success → table refreshes; new rows fade in via `motion` `AnimatePresence`.
7. User clicks download icon → `GET /api/files/:id/download` → blob → `<a>` click.
8. User clicks delete icon → `DELETE /api/files/:id` → row fades out.
9. User clicks "Remove all" → `DELETE /api/files` → table clears → dropzone shown.
10. Errors shown via inline red banner (not a toast).

---

## Security Requirements (All Implemented)

- Rate limit: 20 req / 15 min per IP on upload endpoint only.
- MIME whitelist enforced by Multer `fileFilter` AND Zod (double enforcement).
- Max 10 files per request, max 100 MB per file (Multer `limits`).
- Files stored in `backend/uploads/` — not in `public/`, not served as static.
- `path` never exposed in any API response — excluded in every adapter's public methods.
- Multer errors caught by name (`err.name === 'MulterError'`) in `errorHandler.js`.
- Invalid ID format → 400 (handled by errorHandler, DB-agnostic).
- CORS restricted to `CLIENT_URL` env var only.
