import axios from 'axios';
import type { UploadedFile } from '@/validators/file-upload.schema';

const api = axios.create({
  baseURL: '/api',
  timeout: 2 * 60 * 1000, // 2 minutes
});

// ── Upload ────────────────────────────────────────────────────────────────────

export async function uploadFiles(
  files: File[],
  onProgress?: (pct: number) => void
): Promise<UploadedFile[]> {
  const form = new FormData();
  files.forEach((f) => form.append('files', f));

  const { data } = await api.post<{ success: boolean; data: UploadedFile[] }>(
    '/files/upload',
    form,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress(evt) {
        if (evt.total && onProgress) {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      },
    }
  );
  return data.data;
}

// ── List ──────────────────────────────────────────────────────────────────────

export async function listFiles(): Promise<UploadedFile[]> {
  const { data } = await api.get<{ success: boolean; data: UploadedFile[] }>('/files');
  return data.data;
}

// ── Download ──────────────────────────────────────────────────────────────────

export async function downloadFile(id: string, originalname: string): Promise<void> {
  const response = await api.get(`/files/${id}/download`, { responseType: 'blob' });
  const url  = URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href     = url;
  link.download = originalname;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// ── Delete one ────────────────────────────────────────────────────────────────

export async function deleteFile(id: string): Promise<void> {
  await api.delete(`/files/${id}`);
}

// ── Delete all ────────────────────────────────────────────────────────────────

export async function deleteAllFiles(): Promise<void> {
  await api.delete('/files');
}
