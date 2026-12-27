'use strict';
// Through the real routes: the storefront gets WebP copies, the admin keeps the plain upload URL.
require('dotenv').config();
process.env.DB_NAME = 'santo-veste-test-img';
process.env.JWT_SECRET = 'test-secret';
process.env.FRONTEND_URL = 'http://localhost:5173';
delete process.env.DATABASE_URL;
process.env.CLOUDINARY_CLOUD_NAME = '';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Client } = require('pg');

const plain = 'https://res.cloudinary.com/demo/image/upload/v1/santo-veste/a.png';
const copy = 'https://res.cloudinary.com/demo/image/upload/c_limit,w_2000,h_2000,q_auto,f_webp/v1/santo-veste/a.png';
let db; let server; let base; let auth;

test.before(async () => {
  const c = new Client({ host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: 'postgres' });
  await c.connect();
  if (!(await c.query('select 1 from pg_database where datname = $1', [process.env.DB_NAME])).rowCount) await c.query(`create database "${process.env.DB_NAME}"`);
  await c.end();
  db = require('../models');
  await db.sequelize.sync({ force: true });
  const admin = await db.User.create({ name: 'Admin', email: 'admin@x.com', role: 'admin', passwordHash: await db.User.hash('Passw0rd!x') });
  auth = { authorization: `Bearer ${require('../middleware/auth').sign(admin)}` };
  const cat = await db.Category.create({ slug: 'polos', name: 'Polos', imageUrl: plain });
  await db.Product.create({ slug: 'p', name: 'P', price: 1, categoryId: cat.id, images: [plain, '/local.webp'], imagesByColor: { Cream: [plain] } });
  await db.HeroSlide.create({ imageUrl: plain, alt: '' });
  const { app } = require('../server');
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
test.after(async () => { server.close(); await db.sequelize.close(); });

const get = async (p, headers) => (await fetch(base + p, { headers })).json();

test('storefront endpoints serve WebP copies', async () => {
  const { products } = await get('/products');
  assert.deepEqual(products[0].images, [copy, '/local.webp']);
  assert.deepEqual(products[0].imagesByColor, { Cream: [copy] });
  assert.deepEqual((await get('/products/p')).product.images, [copy, '/local.webp']);
  assert.equal((await get('/categories')).categories[0].image, copy);
  assert.equal((await get('/hero-slides')).slides[0].src, copy);
});

test('admin keeps the plain URL, so saving never stores the copy', async () => {
  assert.deepEqual((await get('/admin/products', auth)).products[0].images, [plain, '/local.webp']);
  assert.equal((await get('/admin/categories', auth)).categories[0].imageUrl, plain);
});
