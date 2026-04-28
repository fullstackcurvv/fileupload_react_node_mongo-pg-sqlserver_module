import { AnimatePresence } from 'motion/react';
import { FileTableRow } from './FileTableRow';
import { FileDropzone } from './FileDropzone';
import type { UploadedFile } from '@/validators/file-upload.schema';

type Props = {
  files:       UploadedFile[];
  uploadKey:   number;
  onUpload:    (files: File[]) => void;
  onDownload:  (id: string, originalname: string) => void;
  onDelete:    (id: string) => void;
};

export function FileTable({ files, uploadKey, onUpload, onDownload, onDelete }: Props) {
  if (files.length === 0) {
    return <FileDropzone onFilesAccepted={onUpload} uploadKey={uploadKey} />;
  }

  return (
    <div className="rounded-lg border border-gray-700 overflow-hidden bg-[#161b27]">
      <table className="w-full">
        <thead>
          <tr className="bg-[#1a2035] text-gray-400 text-xs uppercase tracking-wide">
            <th className="px-4 py-3 text-left font-medium">Name</th>
            <th className="px-4 py-3 text-left font-medium">Type</th>
            <th className="px-4 py-3 text-left font-medium">Size</th>
            <th className="px-4 py-3 text-left font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          <AnimatePresence initial={false}>
            {files.map((file) => (
              <FileTableRow
                key={file.id}
                file={file}
                onDownload={onDownload}
                onDelete={onDelete}
              />
            ))}
          </AnimatePresence>
        </tbody>
      </table>
    </div>
  );
}
