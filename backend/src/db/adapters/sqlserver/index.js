'use strict';

const mssql = require('mssql');

let pool;

// ── DDL ───────────────────────────────────────────────────────────────────────

const CREATE_TABLE = `
  IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='files' AND xtype='U')
  CREATE TABLE files (
    id           UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    originalname NVARCHAR(255)    NOT NULL,
    filename     NVARCHAR(255)    NOT NULL UNIQUE,
    mimetype     NVARCHAR(100)    NOT NULL,
    size         BIGINT           NOT NULL,
    path         NVARCHAR(500)    NOT NULL,
    created_at   DATETIME2        NOT NULL DEFAULT GETUTCDATE(),
    updated_at   DATETIME2        NOT NULL DEFAULT GETUTCDATE()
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
  const dbName = process.env.MSSQL_DATABASE;
  const baseConfig = {
    server:   process.env.MSSQL_SERVER || 'localhost',
    port:     Number(process.env.MSSQL_PORT) || 1433,
    user:     process.env.MSSQL_USER,
    password: process.env.MSSQL_PASSWORD,
    options:  { encrypt: false, trustServerCertificate: true },
  };

  // Step 1: Connect to 'master' to check/create target DB.
  try {
    const masterPool = new mssql.ConnectionPool({ ...baseConfig, database: 'master' });
    await masterPool.connect();
    const res = await masterPool.request()
      .input('dbName', mssql.NVarChar, dbName)
      .query('SELECT name FROM sys.databases WHERE name = @dbName');
    if (!res.recordset.length) {
      await masterPool.request().query(`CREATE DATABASE [${dbName}]`);
      console.log(`[DB] Created database "${dbName}"`);
    }
    await masterPool.close();
  } catch (err) {
    console.error('[sqlserver] Failed to ensure database exists:', err.message);
    process.exit(1);
  }

  // Step 2: Open the main pool against the target DB.
  try {
    pool = new mssql.ConnectionPool({ ...baseConfig, database: dbName });
    await pool.connect();
    await pool.request().query(CREATE_TABLE);
    console.log('[sqlserver] Connected and table ensured:', dbName);
  } catch (err) {
    console.error('[sqlserver] Connection failed:', err.message);
    process.exit(1);
  }
}

// ── FileRepository ────────────────────────────────────────────────────────────

const FileRepository = {
  async saveFiles(files) {
    const records = [];
    for (const f of files) {
      await pool.request()
        .input('originalname', mssql.NVarChar(255), f.originalname)
        .input('filename',     mssql.NVarChar(255), f.filename)
        .input('mimetype',     mssql.NVarChar(100), f.mimetype)
        .input('size',         mssql.BigInt,        f.size)
        .input('path',         mssql.NVarChar(500), f.path)
        .query(`INSERT INTO files (originalname, filename, mimetype, size, path)
                VALUES (@originalname, @filename, @mimetype, @size, @path)`);

      const res = await pool.request()
        .input('filename', mssql.NVarChar(255), f.filename)
        .query(`SELECT id, originalname, filename, mimetype, size, created_at, updated_at
                FROM files WHERE filename = @filename`);
      records.push(toRecord(res.recordset[0]));
    }
    return records;
  },

  async listFiles() {
    const res = await pool.request().query(
      `SELECT id, originalname, filename, mimetype, size, created_at, updated_at
       FROM files ORDER BY created_at DESC`
    );
    return res.recordset.map(toRecord);
  },

  async getFileById(id) {
    const res = await pool.request()
      .input('id', mssql.UniqueIdentifier, id)
      .query('SELECT * FROM files WHERE id = @id');
    if (!res.recordset.length) {
      const err = new Error('File not found');
      err.statusCode = 404;
      throw err;
    }
    return toRecordWithPath(res.recordset[0]);
  },

  async deleteFileById(id) {
    const sel = await pool.request()
      .input('id', mssql.UniqueIdentifier, id)
      .query('SELECT * FROM files WHERE id = @id');
    if (!sel.recordset.length) {
      const err = new Error('File not found');
      err.statusCode = 404;
      throw err;
    }
    await pool.request()
      .input('id', mssql.UniqueIdentifier, id)
      .query('DELETE FROM files WHERE id = @id');
    return toRecordWithPath(sel.recordset[0]);
  },

  async deleteAllFiles() {
    const sel = await pool.request().query('SELECT * FROM files');
    await pool.request().query('DELETE FROM files');
    return sel.recordset.map(toRecordWithPath);
  },
};

module.exports = { connect, FileRepository };
