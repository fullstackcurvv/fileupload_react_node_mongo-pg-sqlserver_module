# File Upload Flow — Execution Diagram (DB-Agnostic)

## Trigger

```
Run pipeline: .claude/pipelines/file-upload-pipeline.md
```

---

## Data Flow Diagram

```
Browser (React 18 + Vite 6)
  └── FileUploadPage.tsx
        ├── useFiles hook (state manager)
        │     └── fileService.ts (Axios, baseURL: /api)
        │           └── Vite proxy /api → http://localhost:5000
        │                 └── Express server.js
        │                       └── /api/files → file.routes.js
        │                             │
        │                             │   [All routes go through file.service.js]
        │                             │   [file.service.js calls FileRepository only]
        │                             │   [FileRepository is loaded by src/db/index.js]
        │                             │   [DB_TYPE in .env selects the adapter]
        │                             │
        │                             ├── POST /upload
        │                             │     rateLimiter (20/15min)
        │                             │     upload.array('files',10) [Multer]
        │                             │     file.controller.upload
        │                             │     └── file.service.uploadFiles
        │                             │           FileRepository.saveFiles(files)
        │                             │           └── [mongodb]    File.insertMany → MongoDB
        │                             │           └── [postgresql] INSERT INTO files → PostgreSQL
        │                             │           └── [sqlserver]  INSERT INTO files → SQL Server
        │                             │
        │                             ├── GET /
        │                             │     file.controller.list
        │                             │     └── file.service.listFiles
        │                             │           FileRepository.listFiles()
        │                             │           └── newest-first query (all adapters)
        │                             │
        │                             ├── GET /:id/download
        │                             │     file.controller.download
        │                             │     └── file.service.downloadFile(id)
        │                             │           FileRepository.getFileById(id) [path included]
        │                             │           res.download(file.path, ...)
        │                             │           (path never sent to client in JSON)
        │                             │
        │                             ├── DELETE /
        │                             │     file.controller.deleteAll
        │                             │     └── file.service.deleteAllFiles
        │                             │           FileRepository.deleteAllFiles() [paths included]
        │                             │           fs.unlinkSync × N → DB records cleared
        │                             │
        │                             └── DELETE /:id
        │                                   file.controller.deleteOne
        │                                   └── file.service.deleteFileById(id)
        │                                         FileRepository.deleteFileById(id) [path included]
        │                                         fs.unlinkSync → DB record removed
        │
        ├── FileTable.tsx
        │     ├── FileTableRow.tsx (AnimatePresence, motion.div from motion/react)
        │     │     └── FileTypeIcon.tsx (MIME/ext → lucide-react icon)
        │     └── FileDropzone.tsx (Ark UI Dropzone — shown when files=[])
        │
        └── FileUpload.Root (Ark UI)
              key={uploadKey}   ← reset after each upload
              onFileAccept → handleUpload(files)
                └── uploadFiles(files) + setUploadKey(k+1)
```

---

## DB Adapter Dispatch (server startup)

```
server.js starts
    │
    ▼
require('src/config/db.js')
    │
    ▼
db/index.js reads process.env.DB_TYPE
    │
    ├── 'mongodb'    → require('./adapters/mongodb/index.js')
    ├── 'postgresql' → require('./adapters/postgresql/index.js')
    └── 'sqlserver'  → require('./adapters/sqlserver/index.js')
    │
    ▼
adapter.connect() called
    │
    ├── mongodb    → mongoose.connect(MONGO_URI)
    ├── postgresql → pg.Pool created; SELECT 1 test; CREATE TABLE IF NOT EXISTS files (...)
    └── sqlserver  → mssql.connect({...}); CREATE TABLE IF NOT EXISTS files (...)
    │
    ▼
Server ready — FileRepository bound to selected adapter for all requests
```

---

## Request Lifecycle — Upload

```
User picks files
    │
    ▼
Ark UI FileUpload.Root fires onFileAccept({ files })
    │
    ▼
handleUpload(accepted) in FileUploadPage
    ├── calls useFiles.uploadFiles(accepted)
    │     ├── setLoading(true), setUploadProgress(0)
    │     ├── fileService.uploadFiles(files, setUploadProgress)
    │     │     POST /api/files/upload (multipart/form-data)
    │     │     Axios onUploadProgress → setUploadProgress(0–100)
    │     ├── setUploadProgress(null)
    │     └── refresh() → GET /api/files → setFiles(data)
    └── setUploadKey(k+1)  ← resets Ark UI Root so next pick starts fresh
```

---

## Error Handling Chain

```
Multer rejects file (size/count/MIME)
    → MulterError thrown
    → errorHandler.js (err.name === 'MulterError')
    → 413 / 400 / 415 JSON response

Invalid ID format (non-parseable string passed as :id)
    → errorHandler.js catches and maps to 400
    → { success: false, message: 'Invalid file ID format' }
    (This check is DB-agnostic — no dependency on Mongoose CastError)

Adapter not-found (all adapters throw { message, statusCode: 404 } on missing record)
    → errorHandler.js catches err.statusCode === 404
    → 404 JSON response

Any other error
    → errorHandler.js
    → 500 { success: false, message: err.message }

Frontend Axios error
    → useFiles withLoading catch
    → setError(err.message)
    → FileUploadPage renders inline red banner
```

---

## Expected File Tree (Actual — Post Build)

```
source code1/
├── README.md
├── SECURITY.md
├── file_upload.jpg
│
├── .claude/
│   ├── CLAUDE.md
│   ├── modules/file-upload/
│   │   ├── spec.md
│   │   └── tasks.md
│   ├── pipelines/
│   │   ├── README.md
│   │   └── file-upload-pipeline.md
│   └── workflows/
│       └── file-upload-flow.md
│
├── backend/
│   ├── server.js
│   ├── .env                            ← active env (copy from .env.*)
│   ├── .env.mongodb                    ← DB_TYPE=mongodb + MONGO_URI
│   ├── .env.postgresql                 ← DB_TYPE=postgresql + PG_* vars
│   ├── .env.sqlserver                  ← DB_TYPE=sqlserver + MSSQL_* vars
│   ├── package.json                    ← includes mongoose + pg + mssql
│   ├── uploads/                        ← auto-created on startup (gitignore)
│   └── src/
│       ├── db/
│       │   ├── index.js                ← DB_TYPE dispatcher
│       │   └── adapters/
│       │       ├── mongodb/
│       │       │   └── index.js        ← Mongoose adapter
│       │       ├── postgresql/
│       │       │   └── index.js        ← pg adapter + auto DDL
│       │       └── sqlserver/
│       │           └── index.js        ← mssql adapter + auto DDL
│       ├── config/db.js                ← thin shim → db/index.js connect()
│       ├── models/File.model.js        ← Mongoose schema (mongodb adapter only)
│       ├── controllers/file.controller.js
│       ├── services/file.service.js    ← calls FileRepository only
│       ├── middleware/
│       │   ├── errorHandler.js         ← DB-agnostic error mapping
│       │   ├── rateLimiter.js
│       │   └── upload.js
│       ├── routes/file.routes.js
│       └── validators/file.schema.js
│
└── frontend/
    ├── vite.config.ts                  ← proxy + @ alias
    ├── package.json
    └── src/
        ├── main.tsx
        ├── app/
        │   ├── App.tsx
        │   └── components/
        │       └── ui/                 ← shadcn primitives (DO NOT modify)
        ├── components/
        │   └── file-upload/
        │       ├── FileDropzone.tsx
        │       ├── FileTable.tsx
        │       ├── FileTableRow.tsx
        │       └── FileTypeIcon.tsx
        ├── pages/
        │   └── FileUploadPage.tsx
        ├── services/
        │   └── fileService.ts
        ├── hooks/
        │   └── useFiles.ts
        ├── validators/
        │   └── file-upload.schema.ts
        └── styles/
            ├── index.css
            ├── fonts.css
            ├── tailwind.css
            └── theme.css
```

---

## Dark Theme Colour Reference

| Element           | Tailwind classes                                                |
|-------------------|-----------------------------------------------------------------|
| Page bg           | `bg-[#0f1117]`                                                  |
| Table container   | `bg-[#161b27]` + `border border-gray-700 rounded-lg`           |
| Table header row  | `bg-[#1a2035]` + `text-gray-400 text-xs uppercase tracking-wide`|
| Table data row    | `border-b border-gray-700 text-gray-100`                        |
| Action icons      | `text-gray-500 hover:text-gray-300` / `hover:text-red-400`     |
| Buttons           | `border-gray-600 bg-transparent text-gray-300 hover:bg-gray-800`|
| Dropzone          | `bg-[#161b27] hover:bg-[#1a2035] border-dashed border-gray-600`|
| Error banner      | `bg-red-950 border border-red-800 text-red-300`                 |
| Progress bar bg   | `bg-gray-700`                                                   |
| Progress bar fill | `bg-blue-500`                                                   |
