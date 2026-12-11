// Private, read-only list of every live role with Dijae's referral link, for his own AI assistant's browser.
// URL: /agent/<key>  (HTML)  ·  .md (Markdown)  ·  .json (JSON)  ·  .xml (RSS)
// The key lives in rj_config.agent_key; change it there to cut off access. Never indexed.
const RPC = 'https://qbubwemdvwflxvxwesrl.supabase.co/rest/v1/rpc/rj_agent_feed';
const KEY = 'sb_publishable_zoqPKy4LSecdPN8d0M0mug_Rrejb0XR';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = (a) => (Array.isArray(a) ? a : []).filter(Boolean);

module.exports = async (req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'private, no-store');
  const raw = String((req.query && req.query.k) || '');
  const m = raw.match(/^([a-f0-9]{32,64})(?:\.(md|json|txt|xml|rss))?$/);
  if (!m) { res.statusCode = 404; return res.end('Not found'); }
  const fmt = m[2] || 'html';
  let d;
  try {
    const r = await fetch(RPC, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_key: m[1] }) });
    if (!r.ok) { res.statusCode = 404; return res.end('Not found'); }
    d = await r.json();
  } catch (_) { res.statusCode = 502; return res.end('Try again in a moment.'); }
  const site = (d.site || 'https://jobs.dijaedadula.com').replace(/\/$/, '');
  const jobs = d.jobs || [];
  const intro = `Private list of ${jobs.length} open remote AI roles that Dijae Dadula refers people to (micro1 referral partner). Each role has: its public page on ${site} (share this one), and Dijae's direct micro1 referral link (use when someone is ready to apply). Pay and openings are as posted on micro1 and can change. "Who can apply" says whether a role is limited to certain countries. Updated ${new Date(d.generated_at).toUTCString()}.`;

  if (fmt === 'xml' || fmt === 'rss') {
    // RSS 2.0: newest roles first; each item links to the public page, with the referral link and details inside.
    const x = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
    const items = jobs.map((j) => { const e = j.eligibility || {}; const body = `${j.domain} · ${j.pay_text || 'pay as posted'} · ${j.job_type || 'Remote'}${j.openings ? ' · ' + j.openings : ''}\nWho can apply: ${e.label || 'not stated'}\nSkills: ${list(j.tags).join(', ')}\nReferral link (apply): ${j.referral_url || '—'}\n\n${j.about || ''}`;
      return `<item><title>${x(j.title)}${j.pay_text ? ' · ' + x(j.pay_text) : ''}</title><link>${x(site + '/j/' + j.slug)}</link><guid isPermaLink="false">${x(j.slug)}</guid>${j.published_at ? `<pubDate>${new Date(j.published_at).toUTCString()}</pubDate>` : ''}<category>${x(j.domain)}</category><description>${x(body)}</description></item>`; }).join('');
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    return res.end(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Open remote AI roles (private referral list)</title><link>${x(site)}</link><description>${x(intro)}</description><lastBuildDate>${new Date(d.generated_at).toUTCString()}</lastBuildDate>${items}</channel></rss>`);
  }
  if (fmt === 'json') { res.setHeader('Content-Type', 'application/json; charset=utf-8'); return res.end(JSON.stringify({ about: intro, ...d, jobs: jobs.map((j) => ({ ...j, page_url: `${site}/j/${j.slug}` })) }, null, 2)); }

  if (fmt === 'md' || fmt === 'txt') {
    const md = [`# Open remote AI roles (Dijae's referral list)`, '', intro, ''];
    for (const j of jobs) {
      const e = j.eligibility || {};
      md.push(`## ${j.title}`, `- Field: ${j.domain}`, `- Pay: ${j.pay_text || 'as posted'} · ${j.job_type || 'Remote'}${j.openings ? ' · ' + j.openings : ''}`, `- Who can apply: ${e.label || 'not stated'}${e.note ? ' (' + e.note + ')' : ''}`,
        `- Skills: ${list(j.tags).join(', ') || '—'}`, `- Public page: ${site}/j/${j.slug}`, `- Referral link (apply): ${j.referral_url || '—'}`, '', j.about || '', '');
      if (list(j.scope).length) md.push('What the work is:', ...list(j.scope).map((s) => `- ${s}`), '');
      if (list(j.preferred).length) md.push('What they look for:', ...list(j.preferred).map((s) => `- ${s}`), '');
    }
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    return res.end(md.join('\n'));
  }

  const base = req.url.split('?')[0].replace(/\.(md|json|txt|xml|rss)$/, '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Open roles · referral list</title>
<style>body{font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:860px;margin:0 auto;padding:16px;color:#14171c;background:#fff}h1{font-size:1.5rem;margin:.2em 0}article{border:1px solid #e3e6ea;border-radius:12px;padding:14px 16px;margin:12px 0}h2{font-size:1.15rem;margin:0 0 6px}.m{color:#555c67;font-size:.92rem}.w{display:inline-block;font-weight:700;font-size:.85rem;padding:2px 9px;border-radius:99px;background:#eef3ff;margin:4px 0}a{color:#4b2ee8;word-break:break-all}ul{margin:.3em 0 .6em;padding-left:1.2em}@media(prefers-color-scheme:dark){body{background:#0f1115;color:#eceff4}article{border-color:#2a2f39}.m{color:#a1a9b6}.w{background:#1d2129}a{color:#9d8cff}}</style></head><body>
<h1>Open remote AI roles · ${jobs.length}</h1><p class="m">${esc(intro)}</p><p class="m">Also as <a href="${esc(base)}.md">Markdown</a> · <a href="${esc(base)}.json">JSON</a> · <a href="${esc(base)}.xml">RSS</a></p>
${jobs.map((j) => { const e = j.eligibility || {}; return `<article id="${esc(j.slug)}"><h2>${esc(j.title)}</h2><div class="m">${esc(j.domain)} · ${esc(j.pay_text || 'pay as posted')} · ${esc(j.job_type || 'Remote')}${j.openings ? ' · ' + esc(j.openings) : ''}</div>
<div class="w">Who can apply: ${esc(e.label || 'not stated')}</div>${e.note ? `<div class="m">${esc(e.note)}</div>` : ''}
<p>${esc(j.about || '')}</p>${list(j.scope).length ? `<b>What the work is</b><ul>${list(j.scope).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}${list(j.preferred).length ? `<b>What they look for</b><ul>${list(j.preferred).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
<div class="m">Skills: ${esc(list(j.tags).join(', ') || '—')}</div>
<p>Public page: <a href="${esc(site)}/j/${esc(j.slug)}">${esc(site)}/j/${esc(j.slug)}</a><br>Referral link (apply): ${j.referral_url ? `<a href="${esc(j.referral_url)}">${esc(j.referral_url)}</a>` : '—'}</p></article>`; }).join('')}
</body></html>`);
};
