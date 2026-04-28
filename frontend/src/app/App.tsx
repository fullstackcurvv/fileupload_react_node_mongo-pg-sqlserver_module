import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import FileUploadPage from '@/pages/FileUploadPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/files" element={<FileUploadPage />} />
        <Route path="*"      element={<Navigate to="/files" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
