import { Router } from 'express';

export const TITLE_MAX = 120;
export const CONTENT_MAX = 20000;

/** Checks the request body and returns either { data } or { error }. */
function validateNote(body) {
  if (!body || typeof body !== 'object') return { error: 'Request body must be JSON.' };

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const content = typeof body.content === 'string' ? body.content : '';

  if (!title) return { error: 'Title is required.' };
  if (title.length > TITLE_MAX) return { error: `Title must be ${TITLE_MAX} characters or fewer.` };
  if (body.content !== undefined && typeof body.content !== 'string') {
    return { error: 'Content must be text.' };
  }
  if (content.length > CONTENT_MAX) {
    return { error: `Content must be ${CONTENT_MAX} characters or fewer.` };
  }
  return { data: { title, content } };
}

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function notesRouter(repo) {
  const router = Router();

  // GET /api/notes?search=term
  router.get('/', (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    res.json(repo.list(search));
  });

  // GET /api/notes/:id
  router.get('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const note = id && repo.get(id);
    if (!note) return res.status(404).json({ error: 'Note not found.' });
    res.json(note);
  });

  // POST /api/notes
  router.post('/', (req, res) => {
    const { data, error } = validateNote(req.body);
    if (error) return res.status(400).json({ error });
    res.status(201).json(repo.create(data));
  });

  // PUT /api/notes/:id
  router.put('/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ error: 'Note not found.' });
    const { data, error } = validateNote(req.body);
    if (error) return res.status(400).json({ error });
    const note = repo.update(id, data);
    if (!note) return res.status(404).json({ error: 'Note not found.' });
    res.json(note);
  });

  // DELETE /api/notes/:id
  router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id || !repo.remove(id)) return res.status(404).json({ error: 'Note not found.' });
    res.status(204).end();
  });

  return router;
}
