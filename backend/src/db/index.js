'use strict';

const type = process.env.DB_TYPE;
const validTypes = ['mongodb', 'postgresql', 'sqlserver'];

if (!type || !validTypes.includes(type)) {
  throw new Error(
    `[db] Unknown or missing DB_TYPE: "${type}". ` +
    `Must be one of: ${validTypes.join(', ')}.`
  );
}

module.exports = require(`./adapters/${type}/index.js`);
