// Private access to the micro1 lead-magnet landing page (the same page as /vault/micro1-funnel: micro1's referral
// job board embedded full-screen with its own search box, plus the interview-guide opt-in) and the full guide,
// for Dijae's own AI assistant's browser. No sign-in; the access code in the URL is the key.
//   /m/<code>        → landing page + embedded job board
//   /m/<code>/guide  → "How I Prepared for the micro1 AI Interview"
// The code is rj_config.agent_key; change it there to cut off access.
const RPC = 'https://qbubwemdvwflxvxwesrl.supabase.co/rest/v1/rpc/rj_agent_page';
const KEY = 'sb_publishable_zoqPKy4LSecdPN8d0M0mug_Rrejb0XR';

module.exports = async (req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'private, no-store');
  const k = String((req.query && req.query.k) || '');
  const guide = String((req.query && req.query.p) || '') === 'guide';
  if (!/^[a-f0-9]{32,64}$/.test(k)) { res.statusCode = 404; return res.end('Not found'); }
  let html = null;
  try {
    const r = await fetch(RPC, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_key: k, p_slug: guide ? 'zara-interview' : 'micro1-funnel' }) });
    if (r.ok) html = await r.json();
  } catch (_) { html = null; }
  if (typeof html !== 'string' || !html) { res.statusCode = 404; return res.end('Not found'); }
  // The guide button on the landing page opens the guide through the same access code.
  html = html.split('https://jobs.dijaedadula.com/vault/zara-interview').join(`/m/${k}/guide`);
  if (!/name="robots"/i.test(html)) html = html.replace(/<head>/i, '<head><meta name="robots" content="noindex,nofollow">');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(html);
};
