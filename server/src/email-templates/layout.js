// Branded email layout shared by all templates.
const BRAND = {
  name: 'thatDevTerry',
  bg: '#29251c',
  surface: '#201d17',
  pink: '#ff4fa3',
  cream: '#f6f2ed',
  muted: '#b7b0a2',
};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Wrap template body HTML in the branded layout.
 * `appName` is shown as the product name (Forever, Tomato, etc.).
 * `demo` adds a visible test-mode banner.
 */
export function layout({ title, preheader, bodyHtml, appName = '', demo = false }) {
  const banner = demo
    ? `<div style="background:#ff4fa3;color:#29251c;padding:10px 20px;text-align:center;font:700 13px/1.4 Arial,sans-serif;">
         TEST MODE — this is a demonstration email. No payment or real data was processed.
       </div>`
    : '';

  return {
    subject: title,
    html: `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.bg};">
  ${banner}
  <div style="display:none;font-size:1px;color:${BRAND.bg};max-height:0;overflow:hidden;">${esc(preheader || '')}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${BRAND.surface};border-radius:16px;overflow:hidden;">
        <tr><td style="padding:24px 28px;border-bottom:1px solid rgba(255,255,255,.08);">
          <div style="font:800 20px/1.2 Arial,sans-serif;color:${BRAND.cream};">
            ${BRAND.name}${appName ? ` <span style="color:${BRAND.pink}">/ ${esc(appName)}</span>` : ''}
          </div>
        </td></tr>
        <tr><td style="padding:28px;font:15px/1.6 Arial,sans-serif;color:${BRAND.cream};">
          ${bodyHtml}
        </td></tr>
        <tr><td style="padding:20px 28px;border-top:1px solid rgba(255,255,255,.08);font:12px/1.5 Arial,sans-serif;color:${BRAND.muted};">
          Sent by ${BRAND.name} · demo portfolio ecosystem. Please do not reply to this address.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`,
    text: `${title}\n\n${preheader || ''}\n\n${bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}\n\n— ${BRAND.name}${appName ? ` / ${appName}` : ''}`,
  };
}

export function heading(text) {
  return `<h1 style="margin:0 0 16px;font:800 26px/1.25 Arial,sans-serif;color:#f6f2ed;">${esc(text)}</h1>`;
}

export function paragraph(text) {
  return `<p style="margin:0 0 16px;color:#f6f2ed;">${esc(text)}</p>`;
}

export function button(label, url) {
  return `<p style="margin:24px 0;"><a href="${esc(url)}" style="display:inline-block;background:#ff4fa3;color:#29251c;padding:12px 22px;border-radius:999px;font:700 14px/1 Arial,sans-serif;text-decoration:none;">${esc(label)}</a></p>`;
}

export function detailRows(rows) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border-collapse:collapse;">
    ${rows.map(([k, v]) => `<tr><td style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08);color:#b7b0a2;">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08);text-align:right;color:#f6f2ed;">${esc(v)}</td></tr>`).join('')}
  </table>`;
}

export { esc };
