import { z } from 'zod';

// ── Constants (mirrors backend/src/validators/file.schema.js) ─────────────────

export const ALLOWED_MIMES = [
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
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIMES)[number];

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
export const MAX_FILES     = 10;

// ── Zod schema ────────────────────────────────────────────────────────────────

export const FileUploadSchema = z.object({
  type: z.enum(ALLOWED_MIMES),
  size: z.number().max(MAX_FILE_SIZE),
});

export type FileUploadInput = z.infer<typeof FileUploadSchema>;

// ── Uploaded file type (returned from API) ────────────────────────────────────

export interface UploadedFile {
  id:           string;
  originalname: string;
  filename:     string;
  mimetype:     string;
  size:         number;
  createdAt:    string;
  updatedAt:    string;
}
