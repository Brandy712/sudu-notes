import express from 'express';
import cors from 'cors';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createNotesRepo } from './db.js';
import { notesRouter } from './routes/notes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, '..', 'dist');

/** Builds the Express app. Kept separate from index.js so tests can use it. */
export function createApp(db) {
  const app = express();
  const repo = createNotesRepo(db);

  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/notes', notesRouter(repo));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Route not found.' }));

  // In production the built Vue app is served from the same origin.
  if (existsSync(DIST)) {
    app.use(express.static(DIST));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(join(DIST, 'index.html')));
  }

  // Malformed JSON and any unexpected errors end up here.
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  return app;
}
