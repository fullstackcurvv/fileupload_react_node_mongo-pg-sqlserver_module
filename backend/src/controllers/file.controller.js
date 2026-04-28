'use strict';

const fileService = require('../services/file.service');

// ── POST /api/files/upload ────────────────────────────────────────────────────
async function upload(req, res, next) {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files in request' });
    }
    const data = await fileService.uploadFiles(req.files);
    return res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/files ────────────────────────────────────────────────────────────
async function list(req, res, next) {
  try {
    const data = await fileService.listFiles();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/files/:id/download ───────────────────────────────────────────────
async function download(req, res, next) {
  try {
    const file = await fileService.downloadFile(req.params.id);
    res.setHeader('Content-Disposition', `attachment; filename="${file.originalname}"`);
    return res.download(file.path, file.originalname, (err) => {
      if (err) next(err);
    });
  } catch (err) {
    next(err);
  }
}

// ── DELETE /api/files ─────────────────────────────────────────────────────────
async function deleteAll(req, res, next) {
  try {
    await fileService.deleteAllFiles();
    return res.status(200).json({ success: true, message: 'All files deleted' });
  } catch (err) {
    next(err);
  }
}

// ── DELETE /api/files/:id ─────────────────────────────────────────────────────
async function deleteOne(req, res, next) {
  try {
    await fileService.deleteFileById(req.params.id);
    return res.status(200).json({ success: true, message: 'File deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { upload, list, download, deleteAll, deleteOne };
