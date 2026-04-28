'use strict';

const { Pool } = require('pg');

let pool;

// ── DDL ───────────────────────────────────────────────────────────────────────

const CREATE_TABLE = `
  CREATE TABLE IF NOT EXISTS files (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    originalname VARCHAR(255) NOT NULL,
    filename     VARCHAR(255) NOT NULL UNIQUE,
    mimetype     VARCHAR(100) NOT NULL,
    size         BIGINT      NOT NULL,
    path         VARCHAR(500) NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function toRecord(row) {
  return {
    id:           String(row.id),
    originalname: row.originalname,
    filename:     row.filename,
    mimetype:     row.mimetype,
    size:         Number(row.size),
    createdAt:    row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updatedAt:    row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  };
}

function toRecordWithPath(row) {
  return { ...toRecord(row), path: row.path };
}

// ── Connect ───────────────────────────────────────────────────────────────────

async function connect() {
  const dbName = process.env.PG_DATABASE;
  const baseOpts = {
    host:     process.env.PG_HOST || 'localhost',
    port:     Number(process.env.PG_PORT) || 5432,
    user:     process.env.PG_USER,
    password: process.env.PG_PASSWORD,
  };

  // Step 1: Connect to the 'postgres' system DB to check/create target DB.
  const sysPool = new Pool({ ...baseOpts, database: 'postgres' });
  try {
    const res = await sysPool.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    if (res.rowCount === 0) {
      await sysPool.query(`CREATE DATABASE "${dbName}"`);
      console.log(`[DB] Created database "${dbName}"`);
    }
  } catch (err) {
    console.error('[postgresql] Failed to ensure database exists:', err.message);
    process.exit(1);
  } finally {
    await sysPool.end();
  }

  // Step 2: Open the main pool against the target DB.
  pool = new Pool({ ...baseOpts, database: dbName });
  try {
    await pool.query('SELECT 1');
    await pool.query(CREATE_TABLE);
    console.log('[postgresql] Connected and table ensured:', dbName);
  } catch (err) {
    console.error('[postgresql] Connection failed:', err.message);
    process.exit(1);
  }
}

// ── FileRepository ────────────────────────────────────────────────────────────

const FileRepository = {
  async saveFiles(files) {
    const records = [];
    for (const f of files) {
      const res = await pool.query(
        `INSERT INTO files (originalname, filename, mimetype, size, path)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, originalname, filename, mimetype, size, created_at, updated_at`,
        [f.originalname, f.filename, f.mimetype, f.size, f.path]
      );
      records.push(toRecord(res.rows[0]));
    }
    return records;
  },

  async listFiles() {
    const res = await pool.query(
      `SELECT id, originalname, filename, mimetype, size, created_at, updated_at
       FROM files ORDER BY created_at DESC`
    );
    return res.rows.map(toRecord);
  },

  async getFileById(id) {
    const res = await pool.query('SELECT * FROM files WHERE id = $1', [id]);
    if (!res.rows.length) {
      const err = new Error('File not found');
      err.statusCode = 404;
      throw err;
    }
    return toRecordWithPath(res.rows[0]);
  },

  async deleteFileById(id) {
    const sel = await pool.query('SELECT * FROM files WHERE id = $1', [id]);
    if (!sel.rows.length) {
      const err = new Error('File not found');
      err.statusCode = 404;
      throw err;
    }
    await pool.query('DELETE FROM files WHERE id = $1', [id]);
    return toRecordWithPath(sel.rows[0]);
  },

  async deleteAllFiles() {
    const sel = await pool.query('SELECT * FROM files');
    await pool.query('DELETE FROM files');
    return sel.rows.map(toRecordWithPath);
  },
};

module.exports = { connect, FileRepository };
