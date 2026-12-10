'use strict';
// Branded customer emails. Table layout + inline styles only, so it renders in Gmail, Outlook and Apple Mail.
// Palette from the brand guideline: Onyx, Bone, Sand, Stone, Gold.

const SITE = (process.env.SITE_URL || 'https://www.santoveste.com').replace(/\/+$/, '');
const C = { onyx: '#0B0B0B', bone: '#F8F7F2', sand: '#E8DCC6', stone: '#C9BDA7', gold: '#D4A84A', muted: '#625A4F', line: '#E3DCCD' };
const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif";
const DISPLAY = "'Syncopate','Arial Black',Arial,sans-serif";

const naira = (n) => `₦${Number(n).toLocaleString('en-NG')}`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const abs = (u) => (!u ? null : /^https?:\/\//.test(u) ? u : `${SITE}/${String(u).replace(/^\/+/, '')}`);

const button = (href, label) => `
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 4px"><tr>
    <td style="background:${C.onyx}"><a href="${esc(href)}" style="display:inline-block;padding:15px 34px;font:700 12px ${FONT};letter-spacing:2px;text-transform:uppercase;color:${C.bone};text-decoration:none">${esc(label)}</a></td>
  </tr></table>`;

/** The shared frame: logo header, gold rule, content card, dark footer with contact details. */
function layout({ preheader, eyebrow, title, intro, body }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>${esc(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Syncopate:wght@700&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:${C.sand};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.sand}">${esc(preheader)}&#8199;&zwnj;&#8199;&zwnj;&#8199;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sand}"><tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
    <tr><td align="center" style="background:${C.onyx};padding:30px 24px">
      <a href="${SITE}"><img src="${SITE}/brand/lockup-horizontal-white.png" width="190" alt="Santo Veste" style="display:block;border:0;height:auto"></a>
    </td></tr>
    <tr><td style="background:${C.gold};height:3px;line-height:3px;font-size:0">&nbsp;</td></tr>
    <tr><td style="background:${C.bone};padding:40px 36px 36px;font-family:${FONT};color:${C.onyx}">
      <p style="margin:0 0 14px;font:700 11px ${FONT};letter-spacing:3px;text-transform:uppercase;color:${C.gold}">${esc(eyebrow)}</p>
      <h1 style="margin:0 0 16px;font:700 24px/1.25 ${DISPLAY};letter-spacing:1px;text-transform:uppercase;color:${C.onyx}">${esc(title)}</h1>
      <p style="margin:0 0 8px;font:400 16px/1.6 ${FONT};color:${C.muted}">${intro}</p>
      ${body}
    </td></tr>
    <tr><td align="center" style="background:${C.onyx};padding:30px 24px;font-family:${FONT}">
      <p style="margin:0 0 6px;font:700 11px ${DISPLAY};letter-spacing:3px;color:${C.gold};text-transform:uppercase">Driven by belief.</p>
      <p style="margin:14px 0 0;font:400 13px/1.7 ${FONT};color:${C.stone}">2C Fagbile, off Clegg Street, Surulere, Lagos<br>
        <a href="tel:+2348102205566" style="color:${C.stone};text-decoration:none">+234 810 220 5566</a> &nbsp;·&nbsp;
        <a href="mailto:info@santoveste.com" style="color:${C.stone};text-decoration:none">info@santoveste.com</a><br>
        <a href="https://instagram.com/SantoVeste" style="color:${C.stone};text-decoration:none">@SantoVeste</a></p>
    </td></tr>
  </table>
</td></tr></table></body></html>`;
}

const sectionLabel = (t) => `<p style="margin:30px 0 10px;font:700 11px ${FONT};letter-spacing:2px;text-transform:uppercase;color:${C.onyx}">${esc(t)}</p>`;

const addressBlock = (o) => `
  <p style="margin:0;font:400 15px/1.7 ${FONT};color:${C.onyx}"><b>${esc(o.customerName)}</b><br>${esc(o.shippingAddress)}<br>${esc(o.shippingCity)}, ${esc(o.shippingState)}</p>`;

function receipt(order) {
  const items = order.items.map((i) => {
    const img = abs(i.image);
    return `<tr>
      <td width="76" style="padding:14px 0;border-bottom:1px solid ${C.line};vertical-align:top">${
        img ? `<img src="${esc(img)}" width="64" height="64" alt="" style="display:block;border:0;object-fit:cover;background:${C.sand}">`
            : `<div style="width:64px;height:64px;background:${C.sand}"></div>`}</td>
      <td style="padding:14px 8px;border-bottom:1px solid ${C.line};vertical-align:top;font:400 14px/1.5 ${FONT};color:${C.onyx}">
        <b>${esc(i.productName)}</b><br><span style="color:${C.muted}">${esc([i.color, i.size].filter(Boolean).join(' · '))} &nbsp;×&nbsp; ${i.quantity}</span></td>
      <td align="right" style="padding:14px 0;border-bottom:1px solid ${C.line};vertical-align:top;font:700 14px ${FONT};color:${C.onyx}">${naira(i.lineTotal)}</td></tr>`;
  }).join('');
  const row = (l, v, strong) => `<tr><td style="padding:5px 0;font:${strong ? 700 : 400} ${strong ? 16 : 14}px ${FONT};color:${strong ? C.onyx : C.muted}">${l}</td>
    <td align="right" style="padding:5px 0;font:${strong ? 700 : 400} ${strong ? 16 : 14}px ${FONT};color:${C.onyx}">${v}</td></tr>`;
  return {
    subject: `Order confirmed: ${order.orderNumber}`,
    html: layout({
      preheader: `We've received your payment for ${order.orderNumber}.`,
      eyebrow: `Order ${order.orderNumber}`,
      title: 'Thank you',
      intro: `Hi ${esc(String(order.customerName).split(' ')[0])}, your payment is confirmed and we're getting your order ready. We'll email you again the moment it ships.`,
      body: `${sectionLabel('Your order')}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}</table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px">
          ${row('Subtotal', naira(order.subtotal))}
          ${order.discountAmount ? row('Discount', `-${naira(order.discountAmount)}`) : ''}
          ${row('Delivery', order.shippingFee ? naira(order.shippingFee) : 'Free')}
          <tr><td colspan="2" style="border-top:2px solid ${C.onyx};font-size:0;height:8px">&nbsp;</td></tr>
          ${row('Total paid', naira(order.total), true)}</table>
        ${sectionLabel('Delivering to')}${addressBlock(order)}
        ${button(SITE, 'Continue shopping')}`,
    }),
  };
}

function shipped(order) {
  const tracking = order.trackingNumber ? `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:26px 0 4px;background:${C.sand}"><tr><td align="center" style="padding:24px 16px">
      <p style="margin:0 0 8px;font:700 11px ${FONT};letter-spacing:3px;text-transform:uppercase;color:${C.muted}">Tracking number</p>
      <p style="margin:0;font:700 22px ${DISPLAY};letter-spacing:2px;color:${C.onyx}">${esc(order.trackingNumber)}</p>
    </td></tr></table>` : '';
  return {
    subject: `Your order ${order.orderNumber} is on its way`,
    html: layout({
      preheader: `Order ${order.orderNumber} has shipped.${order.trackingNumber ? ` Tracking: ${order.trackingNumber}` : ''}`,
      eyebrow: `Order ${order.orderNumber}`,
      title: 'On its way',
      intro: `Hi ${esc(String(order.customerName).split(' ')[0])}, good news. Your order has left us and is heading to you.`,
      body: `${tracking}${sectionLabel('Delivering to')}${addressBlock(order)}
        <p style="margin:26px 0 0;font:400 14px/1.6 ${FONT};color:${C.muted}">Questions about your delivery? Just reply to this email, or call +234 810 220 5566, and quote ${esc(order.orderNumber)}.</p>`,
    }),
  };
}

module.exports = { receipt, shipped, layout };
