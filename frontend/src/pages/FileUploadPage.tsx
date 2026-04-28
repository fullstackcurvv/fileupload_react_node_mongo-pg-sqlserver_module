import { useState } from 'react';
import { FileUpload } from '@ark-ui/react/file-upload';
import { motion, AnimatePresence } from 'motion/react';
import { Sun, Moon, UploadCloud, Trash2 } from 'lucide-react';
import { FileTable } from '@/components/file-upload/FileTable';
import { useFiles } from '@/hooks/useFiles';
import { ALLOWED_MIMES, MAX_FILE_SIZE, MAX_FILES } from '@/validators/file-upload.schema';

export default function FileUploadPage() {
  const {
    files,
    loading,
    error,
    uploadProgress,
    uploadFiles,
    downloadFile,
    deleteFile,
    deleteAllFiles,
    clearError,
  } = useFiles();

  const [uploadKey,  setUploadKey]  = useState(0);
  const [darkMode,   setDarkMode]   = useState(true);

  async function handleUpload(accepted: File[]) {
    if (!accepted.length) return;
    await uploadFiles(accepted);
    setUploadKey((k) => k + 1); // reset Ark UI internal state
  }

  return (
    <div className={`min-h-screen px-8 py-8 ${darkMode ? 'bg-[#0f1117]' : 'bg-gray-100'}`}>
      <div className="max-w-5xl mx-auto">

        {/* ── Header ───────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between mb-8">
          <h1 className={`text-xl font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            File Upload
          </h1>
          <button
            onClick={() => setDarkMode((d) => !d)}
            className="p-2 rounded-lg border border-gray-600 text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
            title="Toggle theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* ── Error banner ─────────────────────────────────────────────────── */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-4 px-4 py-3 rounded-lg bg-red-950 border border-red-800 text-red-300 text-sm flex items-center justify-between"
            >
              <span>{error}</span>
              <button onClick={clearError} className="ml-4 text-red-400 hover:text-red-200 font-bold">✕</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Upload progress bar ───────────────────────────────────────────── */}
        <AnimatePresence>
          {uploadProgress !== null && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mb-4"
            >
              <div className="h-1.5 w-full rounded-full bg-gray-700 overflow-hidden">
                <motion.div
                  className="h-full bg-blue-500 rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ width: `${uploadProgress}%` }}
                  transition={{ ease: 'easeOut', duration: 0.3 }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">{uploadProgress}% uploaded</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Files counter + action buttons ───────────────────────────────── */}
        <div className="flex items-center justify-between mb-4">
          <span className={`text-sm font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Files ({files.length})
          </span>

          <div className="flex gap-2">
            {/* Ark UI trigger — shows file picker */}
            <FileUpload.Root
              key={uploadKey}
              maxFiles={MAX_FILES}
              maxFileSize={MAX_FILE_SIZE}
              accept={ALLOWED_MIMES.join(',')}
              onFileAccept={(d) => void handleUpload(d.files)}
            >
              <FileUpload.Trigger asChild>
                <button
                  disabled={loading}
                  className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg border border-gray-600 bg-transparent text-gray-300 hover:bg-gray-800 disabled:opacity-50 transition-colors"
                >
                  <UploadCloud className="w-4 h-4" />
                  Add files
                </button>
              </FileUpload.Trigger>
              <FileUpload.HiddenInput />
            </FileUpload.Root>

            {files.length > 0 && (
              <button
                onClick={() => void deleteAllFiles()}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg border border-gray-600 bg-transparent text-gray-300 hover:bg-gray-800 disabled:opacity-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Remove all
              </button>
            )}
          </div>
        </div>

        {/* ── File table / dropzone ─────────────────────────────────────────── */}
        {loading && files.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <FileTable
            files={files}
            uploadKey={uploadKey}
            onUpload={(f) => void handleUpload(f)}
            onDownload={(id, name) => void downloadFile(id, name)}
            onDelete={(id) => void deleteFile(id)}
          />
        )}

      </div>
    </div>
  );
}
