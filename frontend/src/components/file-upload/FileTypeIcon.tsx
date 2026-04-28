import { File, FileText, FileArchive, FileSpreadsheet, Video, Headphones, Image } from 'lucide-react';
import type { UploadedFile } from '@/validators/file-upload.schema';

type Props = {
  file: Pick<UploadedFile, 'originalname' | 'mimetype'>;
  className?: string;
};

export function FileTypeIcon({ file, className = 'w-4 h-4' }: Props) {
  const { mimetype, originalname } = file;
  const ext = originalname.split('.').pop()?.toLowerCase() ?? '';

  if (mimetype === 'application/pdf' || mimetype.includes('word') || ext === 'doc' || ext === 'docx') {
    return <FileText className={className} />;
  }
  if (mimetype === 'application/zip' || mimetype === 'application/x-zip-compressed' || ext === 'zip' || ext === 'rar') {
    return <FileArchive className={className} />;
  }
  if (mimetype.includes('spreadsheetml') || mimetype === 'application/vnd.ms-excel' || ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
    return <FileSpreadsheet className={className} />;
  }
  if (mimetype.startsWith('video/') || ext === 'mp4' || ext === 'mov') {
    return <Video className={className} />;
  }
  if (mimetype.startsWith('audio/') || ext === 'mp3' || ext === 'wav') {
    return <Headphones className={className} />;
  }
  if (mimetype.startsWith('image/')) {
    return <Image className={className} />;
  }
  return <File className={className} />;
}
