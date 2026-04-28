'use strict';

const multer = require('multer');

// ── Global error handler ──────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  // ── Multer errors ─────────────────────────────────────────────────────────
  if (err.name === 'MulterError') {
    const statusMap = {
      LIMIT_FILE_SIZE:  413,
      LIMIT_FILE_COUNT: 400,
      LIMIT_UNEXPECTED_FILE: 415,
    };
    const status = statusMap[err.code] || 400;
    return res.status(status).json({ success: false, message: err.message });
  }

  // ── Adapter not-found (all adapters throw { message, statusCode: 404 }) ──
  if (err.statusCode === 404) {
    return res.status(404).json({ success: false, message: err.message });
  }

  // ── Invalid ID format (DB-agnostic: invalid UUID / ObjectId string) ───────
  if (
    err.message &&
    (err.message.includes('Cast to ObjectId') ||
     err.message.includes('invalid input syntax') ||
     err.message.includes('Invalid file ID') ||
     err.kind === 'ObjectId')
  ) {
    return res.status(400).json({ success: false, message: 'Invalid file ID format' });
  }

  // ── Generic server error ──────────────────────────────────────────────────
  console.error('[errorHandler]', err);
  return res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
}

module.exports = errorHandler;
