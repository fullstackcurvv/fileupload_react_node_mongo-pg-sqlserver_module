'use strict';

const { Router } = require('express');
const upload      = require('../middleware/upload');
const rateLimiter = require('../middleware/rateLimiter');
const ctrl        = require('../controllers/file.controller');

const router = Router();

// POST   /api/files/upload
router.post('/upload', rateLimiter, upload.array('files', 10), ctrl.upload);

// GET    /api/files
router.get('/', ctrl.list);

// GET    /api/files/:id/download
router.get('/:id/download', ctrl.download);

// DELETE /api/files          — must be before DELETE /:id to avoid ambiguity
router.delete('/', ctrl.deleteAll);

// DELETE /api/files/:id
router.delete('/:id', ctrl.deleteOne);

module.exports = router;
