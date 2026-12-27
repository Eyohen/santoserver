'use strict';
// Storefront photos are served as WebP copies; everything else passes through untouched.
const test = require('node:test');
const assert = require('node:assert/strict');
const { webp } = require('../services/images');

const base = 'https://res.cloudinary.com/demo/image/upload';

test('Cloudinary photos become size-limited WebP copies', () => {
  assert.equal(webp(`${base}/v12/santo-veste/a.png`), `${base}/c_limit,w_2000,h_2000,q_auto,f_webp/v12/santo-veste/a.png`);
  assert.equal(webp(`${base}/v12/santo-veste/a.JPG`), `${base}/c_limit,w_2000,h_2000,q_auto,f_webp/v12/santo-veste/a.JPG`);
});

test('GIFs, resized links, local files and empty values are left alone', () => {
  const resized = webp(`${base}/v12/santo-veste/a.png`);
  for (const u of [`${base}/v1/santo-veste/a.gif`, resized, '/products/x.webp', 'https://img.test/a.png', '', null, undefined]) {
    assert.equal(webp(u), u);
  }
});
