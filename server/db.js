import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Opens (or creates) the SQLite database and makes sure the notes table exists.
 * Pass ':memory:' for a throwaway database (used by the tests).
 */
export function openDatabase(file = process.env.DB_PATH || 'data/notes.db') {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });

  const db = new Database(file);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT    NOT NULL,
      content    TEXT    NOT NULL DEFAULT '',
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  return db;
}

/** Small data-access layer so the routes never touch SQL directly. */
export function createNotesRepo(db) {
  const columns = 'id, title, content, created_at AS createdAt, updated_at AS updatedAt';

  const stmts = {
    all: db.prepare(`SELECT ${columns} FROM notes ORDER BY updated_at DESC, id DESC`),
    search: db.prepare(
      `SELECT ${columns} FROM notes
       WHERE title LIKE @q ESCAPE '\\' OR content LIKE @q ESCAPE '\\'
       ORDER BY updated_at DESC, id DESC`
    ),
    get: db.prepare(`SELECT ${columns} FROM notes WHERE id = ?`),
    insert: db.prepare('INSERT INTO notes (title, content) VALUES (@title, @content)'),
    update: db.prepare(
      `UPDATE notes
       SET title = @title, content = @content,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = @id`
    ),
    remove: db.prepare('DELETE FROM notes WHERE id = ?'),
  };

  return {
    list(search) {
      if (!search) return stmts.all.all();
      const escaped = search.replace(/[\\%_]/g, (c) => `\\${c}`);
      return stmts.search.all({ q: `%${escaped}%` });
    },
    get: (id) => stmts.get.get(id),
    create({ title, content }) {
      const { lastInsertRowid } = stmts.insert.run({ title, content });
      return stmts.get.get(lastInsertRowid);
    },
    update(id, { title, content }) {
      const { changes } = stmts.update.run({ id, title, content });
      return changes ? stmts.get.get(id) : null;
    },
    remove: (id) => stmts.remove.run(id).changes > 0,
  };
}
