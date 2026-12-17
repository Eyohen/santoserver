'use strict';
// Category tile images: admin can upload + save one, the public list serves it, and products are the fallback.
require('dotenv').config();
process.env.DB_NAME = 'santo-veste-test-cat';
process.env.JWT_SECRET = 'test-secret';
process.env.FRONTEND_URL = 'http://localhost:5173';
delete process.env.DATABASE_URL;
process.env.CLOUDINARY_CLOUD_NAME = ''; // empty (not deleted: dotenv would refill it), so uploads go to disk, never to the real Cloudinary

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

let db; let server; let base; let auth; const written = [];

test.before(async () => {
  const c = new Client({ host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: 'postgres' });
  await c.connect();
  if (!(await c.query('select 1 from pg_database where datname = $1', [process.env.DB_NAME])).rowCount) await c.query(`create database "${process.env.DB_NAME}"`);
  await c.end();
  db = require('../models');
  await db.sequelize.sync({ force: true });
  const admin = await db.User.create({ name: 'Admin', email: 'admin@x.com', role: 'admin', passwordHash: await db.User.hash('Passw0rd!x') });
  auth = { authorization: `Bearer ${require('../middleware/auth').sign(admin)}` };
  const { app } = require('../server');
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
test.after(async () => {
  server.close(); await db.sequelize.close();
  written.forEach((f) => fs.rmSync(f, { force: true }));
});

const j = async (method, p, body) => {
  const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json', ...auth }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const upload = async (buf, type, name) => {
  const f = new FormData(); f.append('image', new Blob([buf], { type }), name);
  const r = await fetch(`${base}/admin/uploads`, { method: 'POST', headers: auth, body: f });
  const body = await r.json();
  if (body.url) written.push(path.join(__dirname, '..', 'uploads', body.url.split('/uploads/')[1]));
  return { status: r.status, body };
};

test('upload accepts PNG and GIF, rejects a fake GIF', async () => {
  assert.equal((await upload(PNG, 'image/png', 'a.png')).status, 201);
  const gif = await upload(GIF, 'image/gif', 'a.gif');
  assert.equal(gif.status, 201);
  assert.match(gif.body.url, /\.gif$/);
  assert.equal((await upload(PNG, 'image/gif', 'fake.gif')).status, 400);
});

test('a new category keeps its uploaded image, and the public list serves it', async () => {
  const { body: { url } } = await upload(PNG, 'image/png', 'cat.png');
  const created = await j('POST', '/admin/categories', { name: 'Hoodies', sortOrder: 1, imageUrl: url });
  assert.equal(created.status, 201);
  assert.equal(created.body.category.imageUrl, url);
  const pub = await j('GET', '/categories');
  assert.equal(pub.body.categories.find((c) => c.slug === 'hoodies').image, url);
  const adminList = await j('GET', '/admin/categories');
  assert.equal(adminList.body.categories.find((c) => c.slug === 'hoodies').imageUrl, url);
});

test('editing replaces or clears the image; the product photo is the fallback', async () => {
  const cat = await db.Category.findOne({ where: { slug: 'hoodies' } });
  await db.Product.create({ slug: 'h1', name: 'H', price: 1, categoryId: cat.id, images: ['/product-cover.webp'] });
  const swapped = await j('PUT', `/admin/categories/${cat.id}`, { name: 'Hoodies', sortOrder: 1, imageUrl: 'https://img.test/new.jpg' });
  assert.equal(swapped.body.category.imageUrl, 'https://img.test/new.jpg');
  assert.equal((await j('GET', '/categories')).body.categories.find((c) => c.slug === 'hoodies').image, 'https://img.test/new.jpg');
  await j('PUT', `/admin/categories/${cat.id}`, { name: 'Hoodies', sortOrder: 1, imageUrl: '' });
  assert.equal((await j('GET', '/categories')).body.categories.find((c) => c.slug === 'hoodies').image, '/product-cover.webp');
});

test('image upload requires admin', async () => {
  const f = new FormData(); f.append('image', new Blob([PNG], { type: 'image/png' }), 'a.png');
  assert.equal((await fetch(`${base}/admin/uploads`, { method: 'POST', body: f })).status, 401);
});
