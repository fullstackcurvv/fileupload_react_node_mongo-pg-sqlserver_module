'use strict';

const fs = require('fs');
const { FileRepository } = require('../db/index');

// ── Upload ────────────────────────────────────────────────────────────────────

async function uploadFiles(files) {
  if (!files || files.length === 0) {
    const err = new Error('No files provided');
    err.status = 400;
    throw err;
  }
  return FileRepository.saveFiles(files);
}

// ── List ──────────────────────────────────────────────────────────────────────

async function listFiles() {
  return FileRepository.listFiles();
}

// ── Download ──────────────────────────────────────────────────────────────────

async function downloadFile(id) {
  // getFileById returns path for internal use only
  return FileRepository.getFileById(id);
}

// ── Delete one ────────────────────────────────────────────────────────────────

async function deleteFileById(id) {
  const record = await FileRepository.deleteFileById(id);
  try {
    fs.unlinkSync(record.path);
  } catch (e) {
    if (e.code !== 'ENOENT') throw e; // ignore "file already gone"
  }
}

// ── Delete all ────────────────────────────────────────────────────────────────

async function deleteAllFiles() {
  const records = await FileRepository.deleteAllFiles();
  for (const record of records) {
    try {
      fs.unlinkSync(record.path);
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
    }
  }
}

module.exports = { uploadFiles, listFiles, downloadFile, deleteFileById, deleteAllFiles };
