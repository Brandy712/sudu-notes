import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../server/db.js';
import { createApp } from '../server/app.js';

let server;
let base;

before(async () => {
  const app = createApp(openDatabase(':memory:'));
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api/notes`;
});

after(() => server.close());

const json = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

test('full CRUD cycle', async () => {
  // Create
  let res = await fetch(base, json('POST', { title: '  Groceries ', content: 'Milk, eggs' }));
  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.title, 'Groceries', 'title is trimmed');
  assert.ok(created.id && created.createdAt && created.updatedAt);

  // Read one + list
  res = await fetch(`${base}/${created.id}`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).content, 'Milk, eggs');
  res = await fetch(base);
  assert.equal((await res.json()).length, 1);

  // Update
  res = await fetch(`${base}/${created.id}`, json('PUT', { title: 'Groceries', content: 'Milk, eggs, bread' }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).content, 'Milk, eggs, bread');

  // Delete
  res = await fetch(`${base}/${created.id}`, { method: 'DELETE' });
  assert.equal(res.status, 204);
  res = await fetch(`${base}/${created.id}`);
  assert.equal(res.status, 404);
});

test('search matches title or content, and treats % literally', async () => {
  await fetch(base, json('POST', { title: 'Meeting notes', content: 'Discuss budget' }));
  await fetch(base, json('POST', { title: 'Shopping', content: '50% off sale' }));

  let res = await fetch(`${base}?search=budget`);
  assert.deepEqual((await res.json()).map((n) => n.title), ['Meeting notes']);

  res = await fetch(`${base}?search=${encodeURIComponent('%')}`);
  assert.deepEqual((await res.json()).map((n) => n.title), ['Shopping']);
});

test('validation errors return 400', async () => {
  let res = await fetch(base, json('POST', { title: '   ' }));
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /Title is required/);

  res = await fetch(base, json('POST', { title: 'x'.repeat(121) }));
  assert.equal(res.status, 400);

  res = await fetch(base, json('POST', { title: 'ok', content: 42 }));
  assert.equal(res.status, 400);

  res = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  assert.equal(res.status, 400);
});

test('unknown ids return 404', async () => {
  for (const id of ['999999', 'abc', '-1']) {
    assert.equal((await fetch(`${base}/${id}`)).status, 404);
    assert.equal((await fetch(`${base}/${id}`, json('PUT', { title: 'x' }))).status, 404);
    assert.equal((await fetch(`${base}/${id}`, { method: 'DELETE' })).status, 404);
  }
});
