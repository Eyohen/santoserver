'use strict';
const nodemailer = require('nodemailer');

let transporter;
function getTransporter() {
  if (transporter !== undefined) return transporter;
  const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS, EMAIL_PORT } = process.env;
  transporter = EMAIL_HOST && EMAIL_USER && EMAIL_PASS
    ? nodemailer.createTransport({
        host: EMAIL_HOST,
        port: Number(EMAIL_PORT) || 587,
        secure: Number(EMAIL_PORT) === 465,
        auth: { user: EMAIL_USER, pass: EMAIL_PASS },
      })
    : null;
  return transporter;
}


const maskEmail = (e) => String(e).replace(/^(.).*(@.*)$/, '$1***$2');
const fromAddress = () => process.env.EMAIL_FROM || process.env.EMAIL_USER;

/** Resend (RESEND_API_KEY) is used when set; otherwise SMTP. Email failures must never fail an order, so this is best-effort. */
async function send({ to, subject, html }) {
  const from = `Santo Veste <${fromAddress()}>`;
  if (process.env.RESEND_API_KEY) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject, html }),
      });
      if (!r.ok) {
        const detail = await r.json().catch(() => ({}));
        console.error(`[mail] Resend rejected "${subject}" to ${maskEmail(to)}: ${r.status} ${String(detail.name || detail.message || '').slice(0, 80)}`);
      }
    } catch (err) {
      console.error('[mail] failed:', err.message);
    }
    return;
  }
  const t = getTransporter();
  if (!t) return console.log(`[mail] not configured, skipped "${subject}" to ${maskEmail(to)}`);
  try {
    await t.sendMail({ from, to, subject, html });
  } catch (err) {
    console.error('[mail] failed:', err.message);
  }
}

const templates = require('./emailTemplates');

const sendReceipt = (order) => send({ to: order.email, ...templates.receipt(order) });
const sendShipped = (order) => send({ to: order.email, ...templates.shipped(order) });

function notifyStore(subject, html) {
  const to = process.env.STORE_NOTIFY_EMAIL || process.env.EMAIL_FROM || process.env.EMAIL_USER;
  return to ? send({ to, subject, html }) : undefined;
}

module.exports = { sendReceipt, sendShipped, notifyStore, send };
