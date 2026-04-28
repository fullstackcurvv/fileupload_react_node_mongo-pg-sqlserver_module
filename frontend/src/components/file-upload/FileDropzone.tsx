import { FileUpload } from '@ark-ui/react/file-upload';
import { UploadCloud } from 'lucide-react';
import { ALLOWED_MIMES, MAX_FILE_SIZE, MAX_FILES } from '@/validators/file-upload.schema';

type Props = {
  onFilesAccepted: (files: File[]) => void;
  uploadKey: number;
};

export function FileDropzone({ onFilesAccepted, uploadKey }: Props) {
  return (
    <FileUpload.Root
      key={uploadKey}
      maxFiles={MAX_FILES}
      maxFileSize={MAX_FILE_SIZE}
      accept={ALLOWED_MIMES.join(',')}
      onFileAccept={(details) => onFilesAccepted(details.files)}
      className="w-full"
    >
      <FileUpload.Dropzone className="flex flex-col items-center justify-center gap-4 p-16 rounded-lg border-2 border-dashed border-gray-600 bg-[#161b27] hover:bg-[#1a2035] transition-colors cursor-pointer min-h-[280px]">
        <UploadCloud className="w-12 h-12 text-gray-500" />
        <div className="text-center">
          <p className="text-gray-300 text-sm font-medium">Drop files here or</p>
          <FileUpload.Trigger asChild>
            <button className="mt-2 text-blue-400 hover:text-blue-300 text-sm underline underline-offset-2">
              browse to upload
            </button>
          </FileUpload.Trigger>
        </div>
        <p className="text-xs text-gray-500">
          Up to {MAX_FILES} files · Max 100 MB each
        </p>
        <FileUpload.HiddenInput />
      </FileUpload.Dropzone>
    </FileUpload.Root>
  );
}
