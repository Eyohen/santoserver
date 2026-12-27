'use strict';
const { Product, ProductVariant, Category, DeliveryFee, Announcement, HeroSlide, HomeTile } = require('../models');
const { wrap } = require('../middleware/http');
const { currentPrice } = require('../services/pricing');
const { webp } = require('../services/images');

const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

/** The shape the storefront already consumes (see santo/src/api/catalogue.js). */
function serialize(p) {
  const variants = [...(p.variants || [])].sort(
    (a, b) => a.color.localeCompare(b.color) || SIZES.indexOf(a.size) - SIZES.indexOf(b.size),
  );
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: currentPrice(p),
    basePrice: p.price,
    discountType: p.discountType || null,
    discountValue: p.discountValue || null,
    // When discounted, the original price is what gets struck through.
    compareAtPrice: currentPrice(p) < p.price ? p.price : null,
    category: p.categoryRef?.slug ?? null,
    description: p.description,
    fabrics: p.fabrics,
    features: p.features,
    isNew: p.isNew,
    isActive: p.isActive,
    images: p.images,
    imagesByColor: p.imagesByColor,
    variants: variants.map((v) => ({ sku: v.sku, color: v.color, colorHex: v.colorHex, size: v.size, stock: v.stock })),
  };
}

const include = [
  { model: Category, as: 'categoryRef' },
  { model: ProductVariant, as: 'variants' },
];

/** serialize() for the storefront: photos as WebP copies. */
const publicProduct = (p) => {
  const out = serialize(p);
  out.images = (out.images || []).map(webp);
  out.imagesByColor = Object.fromEntries(Object.entries(out.imagesByColor || {}).map(([c, list]) => [c, list.map(webp)]));
  return out;
};

exports.serialize = serialize;
exports.include = include;

exports.listProducts = wrap(async (req, res) => {
  const { category, q, sort = 'featured', maxPrice } = req.query;
  const list = (v) => (v ? String(v).split(',').filter(Boolean) : []);
  const sizes = list(req.query.sizes);
  const colors = list(req.query.colors);
  const term = q?.trim().toLowerCase();

  const rows = await Product.findAll({
    where: { isActive: true },
    include,
    order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']],
  });

  let products = rows.map(publicProduct)
    .filter((p) => !category || p.category === category)
    .filter((p) => !maxPrice || p.price <= Number(maxPrice))
    .filter((p) => !sizes.length || p.variants.some((v) => v.stock > 0 && sizes.includes(v.size)))
    .filter((p) => !colors.length || p.variants.some((v) => colors.includes(v.color)))
    .filter((p) => !term || [p.name, p.category, p.fabrics, p.features, ...p.variants.map((v) => v.color)]
      .join(' ').toLowerCase().includes(term));

  if (sort === 'price-asc') products.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') products.sort((a, b) => b.price - a.price);

  products = products.map(({ isActive, ...rest }) => rest); // eslint-disable-line no-unused-vars
  res.json({ products });
});

exports.getProduct = wrap(async (req, res) => {
  const row = await Product.findOne({ where: { slug: req.params.slug, isActive: true }, include });
  if (!row) return res.status(404).json({ message: 'Product not found.' });
  res.json({ product: publicProduct(row) });
});

exports.listCategories = wrap(async (req, res) => {
  const rows = await Category.findAll({ order: [['sortOrder', 'ASC'], ['name', 'ASC']] });
  const products = await Product.findAll({ where: { isActive: true }, order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']] });
  // A category's tile photo is the one uploaded in admin, else the cover of its first product.
  const imageOf = (c) => c.imageUrl || products.find((p) => p.categoryId === c.id && p.images?.[0])?.images[0] || null;
  res.json({ categories: rows.map((c) => ({ id: c.id, slug: c.slug, name: c.name, image: webp(imageOf(c)) })) });
});

exports.listDeliveryFees = wrap(async (req, res) => {
  const rows = await DeliveryFee.findAll({ where: { isActive: true }, order: [['state', 'ASC']] });
  res.json({ deliveryFees: rows.map((r) => ({ state: r.state, zone: r.zone, fee: r.fee, estimate: r.estimate })) });
});

exports.listAnnouncements = wrap(async (req, res) => {
  const rows = await Announcement.findAll({ where: { isActive: true }, order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']] });
  res.json({ announcements: rows.map((r) => ({ id: r.id, text: r.text, link: r.link })) });
});

exports.listHomeTiles = wrap(async (req, res) => {
  const rows = await HomeTile.findAll({ where: { isActive: true }, order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']] });
  const out = (section) => rows.filter((r) => r.section === section)
    .map((r) => ({ id: r.id, src: webp(r.imageUrl), alt: r.alt, title: r.title, line: r.line, body: r.body }));
  res.json({ pillars: out('pillar'), lookbook: out('lookbook'), custom: out('custom'), about: out('about') });
});

exports.listHeroSlides = wrap(async (req, res) => {
  const rows = await HeroSlide.findAll({ where: { isActive: true }, order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']] });
  res.json({ slides: rows.map((r) => ({ id: r.id, src: webp(r.imageUrl), alt: r.alt, focusX: r.focusX, focusY: r.focusY })) });
});
