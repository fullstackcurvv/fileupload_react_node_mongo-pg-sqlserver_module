'use strict';

const mongoose = require('mongoose');
const File = require('../../../models/File.model');

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Convert a Mongoose doc to a plain FileRecord (no path). */
function toRecord(doc) {
  const obj = doc.toObject ? doc.toObject({ virtuals: true }) : doc;
  return {
    id:           String(obj._id || obj.id),
    originalname: obj.originalname,
    filename:     obj.filename,
    mimetype:     obj.mimetype,
    size:         obj.size,
    createdAt:    obj.createdAt instanceof Date ? obj.createdAt.toISOString() : obj.createdAt,
    updatedAt:    obj.updatedAt instanceof Date ? obj.updatedAt.toISOString() : obj.updatedAt,
  };
}

/** Same as toRecord but includes path (for internal service use). */
function toRecordWithPath(doc) {
  const obj = doc.toObject ? doc.toObject({ virtuals: true }) : doc;
  return {
    ...toRecord(doc),
    path: obj.path,
  };
}

// ── Connect ───────────────────────────────────────────────────────────────────

async function connect() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('[mongodb] Connected to', process.env.MONGO_URI);
  } catch (err) {
    console.error('[mongodb] Connection failed:', err.message);
    process.exit(1);
  }
}

// ── FileRepository ────────────────────────────────────────────────────────────

const FileRepository = {
  async saveFiles(files) {
    const docs = files.map((f) => ({
      originalname: f.originalname,
      filename:     f.filename,
      mimetype:     f.mimetype,
      size:         f.size,
      path:         f.path,
    }));
    const inserted = await File.insertMany(docs);
    // Re-fetch without path to return clean records
    const ids = inserted.map((d) => d._id);
    const saved = await File.find({ _id: { $in: ids } });
    return saved.map(toRecord);
  },

  async listFiles() {
    const docs = await File.find().sort({ createdAt: -1 });
    return docs.map(toRecord);
  },

  async getFileById(id) {
    const doc = await File.findById(id).select('+path');
    if (!doc) {
      const err = new Error('File not found');
      err.statusCode = 404;
      throw err;
    }
    return toRecordWithPath(doc);
  },

  async deleteFileById(id) {
    const doc = await File.findById(id).select('+path');
    if (!doc) {
      const err = new Error('File not found');
      err.statusCode = 404;
      throw err;
    }
    await File.deleteOne({ _id: id });
    return toRecordWithPath(doc);
  },

  async deleteAllFiles() {
    const docs = await File.find().select('+path');
    await File.deleteMany({});
    return docs.map(toRecordWithPath);
  },
};

module.exports = { connect, FileRepository };
