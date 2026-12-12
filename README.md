# 🗂️ Notebox: Simple File Management System

A full-stack notes manager built for the SuDu AI Intern Full Stack Web Developer pre-task. Users can **create, view, edit, search and delete** text notes (title + content). Notes are stored in a SQLite database behind a RESTful Express API, with a responsive Vue 3 frontend.

**Live demo:** https://notebox-sudu.onrender.com (free tier: the first load after it has been idle can take about 30 seconds)

![Notebox desktop screenshot](docs/screenshot.png)

## Features

- **Create** a note with a title and content (title is required; limits are checked on both client and server)
- **View** all notes in a responsive card grid, newest activity first
- **Update** a note by clicking its card or the ✏️ button
- **Delete** a note after a confirmation dialog
- **Search** titles and content (server-side, debounced while typing)
- **Sort** by last updated, newest, or title A–Z
- Loading skeletons, empty states, error state with retry, and toast notifications
- Keyboard shortcuts: `N` new note, `Ctrl/⌘ + Enter` save, `Esc` close
- Accessible dialogs (ARIA roles, focus handling) and `prefers-reduced-motion` support
- Glassmorphism UI with gradient accents, hover lifts and list animations

<img src="docs/mobile.png" alt="Notebox on mobile" width="260" />

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Vue 3 (Composition API, `<script setup>`), Vite, plain CSS |
| Backend | Node.js + Express 5 (REST API) |
| Database | SQLite via `better-sqlite3` |
| Tests | Node's built-in test runner (`node:test`) |
| Bonus | Dockerfile + docker-compose |

## Getting started

Requires **Node.js 18+**.

```bash
git clone https://github.com/Brandy712/sudu-notes.git
cd sudu-notes
npm install
```

**Development** (API on :3000 and Vite on :5173 with hot reload; API calls are proxied):

```bash
npm run dev
```

Open http://localhost:5173.

**Production build** (Express serves the built Vue app and the API from one port):

```bash
npm run build
npm start
```

Open http://localhost:3000.

**Docker:**

```bash
docker compose up --build
```

Open http://localhost:3000. Notes persist in the `notes-data` volume.

**Tests:**

```bash
npm test
```

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port for the Express server |
| `DB_PATH` | `data/notes.db` | SQLite file location (created automatically) |
| `VITE_API_URL` | _(empty)_ | Only needed if the frontend is hosted separately from the API |

## REST API

Base path: `/api/notes`. All bodies are JSON.

| Method | Endpoint | Description | Success |
|---|---|---|---|
| `GET` | `/api/notes?search=term` | List notes (optional search on title/content) | `200` array |
| `GET` | `/api/notes/:id` | Get one note | `200` note |
| `POST` | `/api/notes` | Create `{ title, content }` | `201` note |
| `PUT` | `/api/notes/:id` | Update `{ title, content }` | `200` note |
| `DELETE` | `/api/notes/:id` | Delete a note | `204` |
| `GET` | `/api/health` | Health check | `200 { ok: true }` |

Errors return `{ "error": "message" }` with `400` (validation or bad JSON) or `404` (unknown id or route).

Example note:

```json
{
  "id": 1,
  "title": "Sprint planning",
  "content": "Review last sprint, pick tickets",
  "createdAt": "2026-12-11T08:55:58.976Z",
  "updatedAt": "2026-12-11T08:55:58.976Z"
}
```

## Project structure

```
├── client/                 # Vue 3 frontend (Vite root)
│   ├── index.html
│   └── src/
│       ├── App.vue         # page state, CRUD calls, search & sort
│       ├── api.js          # fetch wrapper (async/await)
│       ├── style.css
│       └── components/
│           ├── NoteCard.vue
│           ├── NoteEditor.vue      # create/edit modal with validation
│           ├── ConfirmDialog.vue   # delete confirmation
│           └── ToastStack.vue
├── server/
│   ├── index.js            # starts the server
│   ├── app.js              # Express app (API + static frontend)
│   ├── db.js               # SQLite setup + data-access functions
│   └── routes/notes.js     # REST routes + validation
├── tests/api.test.js       # API tests (CRUD, search, validation, 404s)
├── Dockerfile
├── docker-compose.yml
└── render.yaml             # Render deployment config
```

## Design decisions

- **One deployable service.** In production Express serves the built Vue files, so the app runs on a single URL with no CORS setup. The API still works separately (CORS is enabled) for anyone who wants to host the frontend elsewhere.
- **Data-access layer.** Routes call `repo.create()`, `repo.update()` and so on, never raw SQL, so swapping SQLite for MySQL later only touches `db.js`.
- **Prepared statements everywhere**, so user input never ends up inside SQL. Search escapes `%` and `_` so they are matched literally.
- **Validation on both sides.** The form gives instant feedback, but the API re-checks everything because clients can't be trusted.
- **Testable app factory.** `createApp(db)` takes a database, so tests run against an in-memory SQLite database without touching real data.

## Development Process

I used **Claude** (Anthropic's AI assistant) throughout this project, as the brief encourages. Below are three examples showing the prompt, what the AI produced, and how it was checked or changed.

### 1. Scaffolding the full stack

- **Prompt:** "Build a notes CRUD app for this pre-task: Vue 3 frontend, Express REST API, SQLite. Include validation, a delete confirmation, search, tests, a Dockerfile and a README."
- **AI output:** The Express app (`app.js`, `routes/notes.js`, `db.js`), the Vue components, and an API test file covering create, read, update, delete, search, validation and 404 cases.
- **How it was verified:** Ran `npm test` and drove the UI end to end in a headless browser (create → edit → delete → search) on desktop and mobile viewports.
- **What changed and why:** The first `npm test` script (`node --test tests/`) failed on Node 22, which doesn't accept a bare folder there. It was changed to `node --test tests/*.test.js`. Also, `vue` was first installed as a dev dependency, then moved to `dependencies` because it's part of the shipped app, even though Vite bundles it.

### 2. Making search safe

- **Prompt:** "Add server-side search on title and content."
- **AI output:** A `LIKE '%term%'` query using a prepared statement.
- **How it was verified:** A test searches for the literal character `%`. Without escaping, `%` is a SQL wildcard, so the search would return every note.
- **What changed and why:** Added escaping for `%`, `_` and `\` with `ESCAPE '\'`, so users can search for "50%" and get only the matching note. The test now checks that only "Shopping" (which contains "50% off") is returned.

### 3. Choosing the UI style

- **Prompt:** "Suggest a modern, slightly fancy design for a note-taking app: color scheme, card layout and animations, without a CSS framework."
- **AI output:** A dark glassmorphism theme with a violet-to-pink gradient, frosted cards, hover lift, and Vue `<TransitionGroup>` animations for adding and removing cards.
- **How it was verified:** Took screenshots at 1280px and 390px widths to check layout, readability and the modals.
- **What changed and why:** Kept the gradient but gave each card its own accent stripe so the grid isn't one flat color. Added a `prefers-reduced-motion` rule that turns animations off for users who ask for less motion. Kept plain CSS instead of Tailwind to avoid an extra build dependency for a small app.

## Notes and limitations

- On Render's free tier the server sleeps when idle, so the first request can take around 30 seconds, and the disk isn't persistent, so notes may reset after a redeploy. Locally and with Docker, data is kept in `data/notes.db`.
- There is no authentication; all visitors share one set of notes, as the brief doesn't require user accounts.
