/* Proxy giấu khóa Google Gemini API. Khóa nằm trong biến môi trường GEMINI_API_KEY (có thể nhiều khóa, cách nhau dấu phẩy). */
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const MAX_BODY = 4 * 1024 * 1024;
const hits = new Map(); // giới hạn nhẹ theo IP (mỗi instance)

function json(status, obj) {
  return { statusCode: status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) };
}
function keys() { return String(process.env.GEMINI_API_KEY || '').split(',').map(s => s.trim()).filter(Boolean); }
function sameOrigin(h) {
  const o = h.origin || h.referer; if (!o) return true;
  try { const u = new URL(o); const allow = String(process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    return u.host === h.host || allow.includes(u.origin); } catch (e) { return false; }
}
function limited(ip) {
  const now = Date.now(), lim = parseInt(process.env.RATE_PER_MIN || '90', 10);
  const a = (hits.get(ip) || []).filter(t => now - t < 60000); a.push(now); hits.set(ip, a);
  if (hits.size > 500) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 60000) hits.delete(k);
  return a.length > lim;
}

exports.handler = async (event) => {
  const h = {}; for (const k in event.headers || {}) h[k.toLowerCase()] = event.headers[k];
  const ks = keys();
  if (event.httpMethod === 'GET') return json(200, { ok: true, key: ks.length > 0 });
  if (event.httpMethod !== 'POST') return json(405, { error: 'method' });
  if (!sameOrigin(h)) return json(403, { error: 'origin' });
  if (!ks.length) return json(503, { error: 'no_key' });
  const ip = h['x-nf-client-connection-ip'] || h['x-forwarded-for'] || 'x';
  if (limited(ip)) return json(429, { error: 'slow_down' });

  const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : (event.body || '');
  if (raw.length > MAX_BODY) return json(413, { error: 'too_large' });
  let req; try { req = JSON.parse(raw); } catch (e) { return json(400, { error: 'bad_json' }); }
  const kind = req.kind, model = String(req.model || '');
  if (!/^(gemini|gemma)[a-z0-9.\-_]{1,60}$/.test(model)) return json(400, { error: 'bad_model' });
  if (!req.body || typeof req.body !== 'object') return json(400, { error: 'no_body' });

  let url, body = req.body;
  if (kind === 'generate') url = `${BASE}/models/${model}:generateContent`;
  else if (kind === 'interactions') { url = `${BASE}/interactions`; body = Object.assign({}, body, { model }); }
  else return json(400, { error: 'bad_kind' });

  const order = ks.slice().sort(() => Math.random() - .5);
  let last = null;
  for (const key of order.slice(0, 3)) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 9000);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: ac.signal });
      const text = await r.text();
      if (r.status === 429 && order.length > 1) { last = { statusCode: 429, headers: { 'Content-Type': 'application/json' }, body: text }; continue; }
      return { statusCode: r.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: text };
    } catch (e) {
      last = json(e.name === 'AbortError' ? 504 : 502, { error: e.name === 'AbortError' ? 'timeout' : 'upstream' });
    } finally { clearTimeout(tm); }
  }
  return last || json(502, { error: 'upstream' });
};
