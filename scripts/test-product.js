'use strict';
// Dummy ₦100 product for Paystack test payments.
//   node scripts/test-product.js           create it (safe to re-run)
//   node scripts/test-product.js --remove  delete it again
// Target database: the one in .env, or DATABASE_URL (+ DB_SSL=true) for Railway.
require('dotenv').config();
const db = require('../models');

const { sequelize, Category, Product, ProductVariant } = db;
const SLUG = 'paystack-test-item';

(async () => {
  await sequelize.authenticate();
  const target = sequelize.config.host || 'database';
  const existing = await Product.findOne({ where: { slug: SLUG } });

  if (process.argv.includes('--remove')) {
    if (existing) await existing.destroy(); // variants cascade
    console.log(existing ? `Removed test product from ${target}.` : `No test product on ${target}.`);
    return sequelize.close();
  }
  if (existing) {
    console.log(`Test product already exists on ${target} (₦${existing.price}).`);
    return sequelize.close();
  }

  const [cat] = await Category.findOrCreate({ where: { slug: 'test' }, defaults: { name: 'Test', sortOrder: 99 } });
  const p = await Product.create({
    slug: SLUG, name: 'Paystack Test Item', description: 'Dummy product for testing payments. Not for sale.',
    price: 100, categoryId: cat.id, images: [], imagesByColor: {}, isNew: false, sortOrder: 999,
  });
  await ProductVariant.create({ productId: p.id, sku: 'TEST-BLK-M', color: 'Black', colorHex: '#000000', size: 'M', stock: 100 });
  console.log(`Created "${p.name}" (₦${p.price}, slug: ${SLUG}) on ${target}.`);
  await sequelize.close();
})().catch((err) => { console.error(err); process.exit(1); });
