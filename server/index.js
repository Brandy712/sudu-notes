import { openDatabase } from './db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3000;
const db = openDatabase();
const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`Notes API running on http://localhost:${PORT}`);
});

// Close the database cleanly when the process is stopped.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
}
