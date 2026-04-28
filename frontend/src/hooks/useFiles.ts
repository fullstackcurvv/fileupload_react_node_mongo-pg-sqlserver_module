import { useState, useCallback, useEffect } from 'react';
import type { UploadedFile } from '@/validators/file-upload.schema';
import * as fileService from '@/services/fileService';

interface UseFilesReturn {
  files:          UploadedFile[];
  loading:        boolean;
  error:          string | null;
  uploadProgress: number | null;
  refresh:        () => Promise<void>;
  uploadFiles:    (files: File[], onProgress?: (pct: number) => void) => Promise<void>;
  downloadFile:   (id: string, originalname: string) => Promise<void>;
  deleteFile:     (id: string) => Promise<void>;
  deleteAllFiles: () => Promise<void>;
  clearError:     () => void;
}

export function useFiles(): UseFilesReturn {
  const [files,          setFiles]          = useState<UploadedFile[]>([]);
  const [loading,        setLoading]        = useState(false);
  const [error,          setError]          = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fileService.listFiles();
      setFiles(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load files');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const uploadFiles = useCallback(async (newFiles: File[], onProgress?: (pct: number) => void) => {
    setLoading(true);
    setError(null);
    setUploadProgress(0);
    try {
      await fileService.uploadFiles(newFiles, (pct) => {
        setUploadProgress(pct);
        onProgress?.(pct);
      });
      await refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setLoading(false);
      setUploadProgress(null);
    }
  }, [refresh]);

  const downloadFile = useCallback(async (id: string, originalname: string) => {
    try {
      await fileService.downloadFile(id, originalname);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Download failed');
    }
  }, []);

  const deleteFile = useCallback(async (id: string) => {
    setError(null);
    try {
      await fileService.deleteFile(id);
      setFiles((prev) => prev.filter((f) => f.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }, []);

  const deleteAllFiles = useCallback(async () => {
    setError(null);
    try {
      await fileService.deleteAllFiles();
      setFiles([]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Delete all failed');
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    files,
    loading,
    error,
    uploadProgress,
    refresh,
    uploadFiles,
    downloadFile,
    deleteFile,
    deleteAllFiles,
    clearError,
  };
}
