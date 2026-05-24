/**
 * better-sqlite3-compatible wrapper using Node's built-in `node:sqlite`.
 * No native compilation — works with Node 22+ / 24 on Windows without Visual Studio.
 */
const { DatabaseSync } = require('node:sqlite');

class Statement {
  constructor(stmt) {
    this._stmt = stmt;
  }

  get(...args) {
    const row = this._stmt.get(...normalizeArgs(args));
    return row === undefined ? undefined : row;
  }

  all(...args) {
    return this._stmt.all(...normalizeArgs(args));
  }

  run(...args) {
    const result = this._stmt.run(...normalizeArgs(args));
    return {
      changes: result.changes,
      lastInsertRowid: Number(result.lastInsertRowid),
    };
  }
}

function normalizeArgs(args) {
  if (args.length === 1 && args[0] !== null && typeof args[0] === 'object' && !Array.isArray(args[0])) {
    return [args[0]];
  }
  return args;
}

class Database {
  constructor(filename) {
    this._db = new DatabaseSync(filename);
  }

  pragma(setting) {
    this._db.exec(`PRAGMA ${setting}`);
  }

  exec(sql) {
    this._db.exec(sql);
  }

  prepare(sql) {
    return new Statement(this._db.prepare(sql));
  }
}

module.exports = Database;
