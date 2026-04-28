import { motion } from 'motion/react';
import { Download, Trash2 } from 'lucide-react';
import { FileTypeIcon } from './FileTypeIcon';
import type { UploadedFile } from '@/validators/file-upload.schema';

type Props = {
  file:       UploadedFile;
  onDownload: (id: string, originalname: string) => void;
  onDelete:   (id: string) => void;
};

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k     = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i     = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function getExtLabel(file: UploadedFile): string {
  const ext = file.originalname.split('.').pop()?.toUpperCase();
  return ext ?? file.mimetype.split('/')[1]?.toUpperCase() ?? '—';
}

export function FileTableRow({ file, onDownload, onDelete }: Props) {
  return (
    <motion.tr
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
      className="border-b border-gray-700 text-gray-100 hover:bg-[#1a2035] transition-colors"
    >
      {/* NAME */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-gray-400 flex-shrink-0">
            <FileTypeIcon file={file} className="w-4 h-4" />
          </span>
          <span className="text-sm truncate max-w-[320px]" title={file.originalname}>
            {file.originalname}
          </span>
        </div>
      </td>

      {/* TYPE */}
      <td className="px-4 py-3 text-sm text-gray-300">
        {getExtLabel(file)}
      </td>

      {/* SIZE */}
      <td className="px-4 py-3 text-sm text-gray-300">
        {formatBytes(file.size)}
      </td>

      {/* ACTIONS */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onDownload(file.id, file.originalname)}
            title="Download"
            className="text-gray-500 hover:text-gray-300 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(file.id)}
            title="Delete"
            className="text-gray-500 hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </motion.tr>
  );
}
