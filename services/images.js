'use strict';
// Photos on Cloudinary are uploaded at full camera resolution. The storefront gets a WebP copy, at most 2000px,
// from Cloudinary's delivery URL (a ~1.5 MB PNG becomes ~50 KB). Admin keeps the plain URL so that saving a
// product never stores the transformed one. Already-resized links, GIFs and files on other hosts pass through.
const PLAIN = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/.+\.(?:png|jpe?g|webp))$/i;

const webp = (url) => (typeof url === 'string' ? url.replace(PLAIN, '$1c_limit,w_2000,h_2000,q_auto,f_webp/$2') : url);

module.exports = { webp };
