// Vercel Function: sends the enquiry form directly to the Elferhütte mailbox via its own SMTP server (A1).
// Required environment variables (Vercel → Project → Settings → Environment Variables):
//   SMTP_USER, SMTP_PASS              mailbox login (e.g. haas@elferhuette.at)
// Optional:
//   SMTP_HOST (bsmtp.a1.net = A1 Business Mail), SMTP_PORT (587; 465 = implicit TLS)
//   INQUIRY_TO (haas@elferhuette.at)  recipient
//   INQUIRY_FROM (SMTP_USER)          sender; must be an @elferhuette.at address (SPF, DMARC p=reject)
import nodemailer from 'nodemailer';

const MAX_FIELDS = 20;
const MAX_VALUE = 4000;
const MAX_TOTAL = 12000;
const MIN_FILL_MS = 3000;
const ALLOWED_ORIGIN = /^https:\/\/(www\.)?elferhuette\.at$|^https:\/\/[a-z0-9-]+\.vercel\.app$|^http:\/\/localhost(:\d+)?$/;
const REPLY_PAGE = 'https://www.elferhuette.at/antwort/';
const ROOMS = ['double', 'quad', 'five', 'eight', 'other'];
const BOARDS = ['breakfast', 'halfBoard'];
const EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/;

/** Removes line breaks and control characters so values cannot inject mail headers. */
const singleLine = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const text = (value) => String(value ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();

const escapeHtml = (value) =>
  value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

/**
 * Links to the reply page with the enquiry filled in; null if the stay details are missing or invalid.
 * The data comes after the #, so browsers do not send it to the web server.
 */
function replyLinks(stay, { name, email, language }) {
  const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
  const isCount = (value) => Number.isInteger(value) && value >= 0 && value <= 50;
  if (!stay || typeof stay !== 'object') return null;
  if (!isDate(stay.arrival) || !isDate(stay.departure) || !isCount(stay.adults) || !isCount(stay.children)) return null;
  if (!ROOMS.includes(stay.room) || !BOARDS.includes(stay.board)) return null;
  const data = Buffer.from(
    JSON.stringify({
      l: language,
      n: name,
      e: email,
      a: stay.arrival,
      d: stay.departure,
      p: stay.adults,
      c: stay.children,
      g: singleLine(stay.childAges, 100),
      r: stay.room,
      b: stay.board,
    }),
  ).toString('base64url');
  return { offer: `${REPLY_PAGE}#angebot.${data}`, confirmation: `${REPLY_PAGE}#bestaetigung.${data}` };
}

function inquiryHtml(fields, links, note) {
  const font = "font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:22px;color:#172019;";
  const rows = fields.map(
    ([label, value]) =>
      `<tr><td style="${font}padding:4px 18px 4px 0;color:#627063;vertical-align:top;">${escapeHtml(label)}</td>` +
      `<td style="${font}padding:4px 0;vertical-align:top;">${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`,
  );
  const button = (label, href) =>
    `<td bgcolor="#1b3024" style="background:#1b3024;padding:11px 20px;"><a href="${href}" style="${font}color:#ffffff;font-weight:bold;text-decoration:none;">${label}</a></td>`;
  const buttons = links
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 8px;"><tr>${button('Angebot erstellen', links.offer)}<td width="12"></td>${button('Bestätigung erstellen', links.confirmation)}</tr></table>` +
      `<p style="${font}margin:0 0 18px;font-size:13px;color:#627063;">Öffnet die fertig ausgefüllte E-Mail zum Prüfen. Es wird nichts automatisch gesendet.</p>`
    : '';
  return (
    `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:16px;background:#ffffff;">` +
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0">${rows.join('')}</table>${buttons}` +
    `<p style="${font}margin:18px 0 0;font-size:13px;color:#627063;">${escapeHtml(note)}</p></body></html>`
  );
}

/** Validates the request body; returns { error }, { spam } or the mail content. */
export function buildInquiry(body) {
  if (!body || typeof body !== 'object') return { error: 'invalid' };
  // Honeypot field that is invisible for people; bots fill it in.
  if (body.website) return { spam: true };
  if (typeof body.elapsedMs === 'number' && body.elapsedMs < MIN_FILL_MS) return { spam: true };

  const email = singleLine(body.email, 254);
  const name = singleLine(body.name, 120);
  if (!EMAIL.test(email) || !name) return { error: 'invalid' };
  if (!Array.isArray(body.fields) || body.fields.length === 0 || body.fields.length > MAX_FIELDS) return { error: 'invalid' };

  const lines = [];
  const fields = [];
  let total = 0;
  for (const field of body.fields) {
    if (!Array.isArray(field) || field.length !== 2) return { error: 'invalid' };
    const label = singleLine(field[0], 80);
    const value = text(field[1]).slice(0, MAX_VALUE);
    if (!label || !value) continue;
    total += value.length;
    fields.push([label, value]);
    lines.push(value.includes('\n') ? `${label}:\n${value}` : `${label}: ${value}`);
  }
  if (lines.length === 0 || total > MAX_TOTAL) return { error: 'invalid' };

  const subject = singleLine(body.subject, 150) || 'Anfrage Elferhütte';
  const language = singleLine(body.lang, 5);
  const links = replyLinks(body.stay, { name, email, language });
  const note = `Anfrage über www.elferhuette.at${language ? ` (${language})` : ''}. „Antworten“ schreibt direkt an ${email}.`;
  const linkText = links ? `\n\nAngebot erstellen:\n${links.offer}\n\nBestätigung erstellen:\n${links.confirmation}` : '';
  return {
    email,
    name,
    subject: `${subject} – ${name}`,
    text: `${lines.join('\n')}${linkText}\n\n—\n${note}\n`,
    html: inquiryHtml(fields, links, note),
  };
}

export function createTransport(env = process.env) {
  const port = Number(env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: env.SMTP_HOST || 'bsmtp.a1.net',
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
}

export async function sendInquiry(inquiry, transport, env = process.env) {
  return transport.sendMail({
    from: { name: 'Website Elferhütte', address: env.INQUIRY_FROM || env.SMTP_USER },
    to: env.INQUIRY_TO || 'haas@elferhuette.at',
    replyTo: { name: inquiry.name, address: inquiry.email },
    subject: inquiry.subject,
    text: inquiry.text,
    html: inquiry.html,
    headers: { 'X-Elferhuette-Inquiry': 'website' },
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGIN.test(origin)) {
    return res.status(403).json({ ok: false, error: 'origin' });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }

  const inquiry = buildInquiry(body);
  if (inquiry.spam) return res.status(200).json({ ok: true });
  if (inquiry.error) return res.status(400).json({ ok: false, error: inquiry.error });
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error('Enquiry not sent: SMTP_USER / SMTP_PASS are not configured.');
    return res.status(503).json({ ok: false, error: 'not-configured' });
  }

  try {
    await sendInquiry(inquiry, createTransport());
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Enquiry could not be sent:', error?.message ?? error);
    // Short code only (e.g. EAUTH = login rejected); the full server answer stays in the log.
    return res.status(502).json({ ok: false, error: 'send-failed', code: error?.code });
  }
}
