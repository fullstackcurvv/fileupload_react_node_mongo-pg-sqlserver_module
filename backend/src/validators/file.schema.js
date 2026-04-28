'use strict';

const { z } = require('zod');

// ── Constants (single source of truth for Multer + Zod) ──────────────────────

const ALLOWED_MIMES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'audio/mpeg',
  'audio/wav',
  'video/mp4',
  'video/quicktime',
  'text/plain',
  'text/csv',
];

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
const MAX_FILES     = 10;

// ── Zod schema ────────────────────────────────────────────────────────────────

const FileUploadSchema = z.object({
  mimetype: z.enum(ALLOWED_MIMES),
  size:     z.number().max(MAX_FILE_SIZE),
});

module.exports = { ALLOWED_MIMES, MAX_FILE_SIZE, MAX_FILES, FileUploadSchema };
