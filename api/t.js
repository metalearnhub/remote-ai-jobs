// Visit tracking: the browser posts {kind, slug|page|token, ref, by, vid}; this adds the visitor's country, region
// and city from Vercel's geo headers (the IP itself is never stored) and records it through rj_track.
const RPC = 'https://qbubwemdvwflxvxwesrl.supabase.co/rest/v1/rpc/rj_track';
const KEY = 'sb_publishable_zoqPKy4LSecdPN8d0M0mug_Rrejb0XR';
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegrambot|embedly|headless|lighthouse|pingdom/i;

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  if (BOT.test(req.headers['user-agent'] || '')) { res.statusCode = 204; return res.end(); }
  let b = req.body;
  if (!b || typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch (_) { b = {}; } }
  const h = (k) => { const v = req.headers[k]; try { return v ? decodeURIComponent(String(v)) : ''; } catch (_) { return String(v || ''); } };
  const p = {
    kind: String(b.kind || ''), slug: b.slug, page: b.page, token: b.token, ref: b.ref, by: b.by, vid: b.vid,
    cc: h('x-vercel-ip-country'), rg: h('x-vercel-ip-country-region'), city: h('x-vercel-ip-city'),
  };
  try {
    await fetch(RPC, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p }) });
  } catch (_) { /* tracking is best effort */ }
  res.statusCode = 204; res.end();
};
