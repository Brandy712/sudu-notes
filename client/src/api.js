// Thin wrapper around fetch for the notes REST API.
// VITE_API_URL can point at a separately hosted backend; by default the
// frontend and API share the same origin.
const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/notes`;

async function request(path = '', options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (res.status === 204) return null;

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body;
}

export const notesApi = {
  list: (search = '') => request(search ? `?search=${encodeURIComponent(search)}` : ''),
  create: (note) => request('', { method: 'POST', body: JSON.stringify(note) }),
  update: (id, note) => request(`/${id}`, { method: 'PUT', body: JSON.stringify(note) }),
  remove: (id) => request(`/${id}`, { method: 'DELETE' }),
};
