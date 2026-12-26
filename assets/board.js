(function () {
  const FN = window.RJ_FN;
  const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const list = document.getElementById('list');
  const qs = new URLSearchParams(location.search);
  const CAT = window.RJ_CAT || null;
  // Where filter: '' (all), 'open' (worldwide or no country limit), or a country/region name.
  let W = new URLSearchParams(location.search).get('w') || '';
  const whereOf = (j) => (j.eligibility && j.eligibility.label ? j.eligibility : null);
  const whereCls = (e) => (e.kind === 'countries' ? 'wc' : e.kind === 'worldwide' ? 'ww' : 'wr');
  const whereKeys = (j) => { const e = whereOf(j); if (!e) return ['open']; if (e.kind !== 'countries') return ['open']; return [e.short.replace(/ only$/, '')]; };
  // Switches: "Open to all countries" (no country limit and no U.S.-only credential) and "Hide US-only".
  const usTied = (j) => { const e = whereOf(j); if (!e) return false; return (e.countries || []).includes('United States') || /U\.S\./.test(e.label || '') || /U\.S\. (bar|law|military)|eligible to work in the U\.S/.test(e.note || ''); };
  const openAll = (j) => { const e = whereOf(j); return !e || (e.kind !== 'countries' && !usTied(j)); };
  // "Easy to start": roles most people can apply to without years of experience, a licence or a degree
  // (generalist, annotation, rating, phone/video recording, student roles).
  const EASY_YES = /generalist|recorder|recording|gravador|data collect|data entry|data contributor|annotat|label(l)?er|labeling|college students|\bstudents\b|evaluator|rater|transcri|smartphone|iphone/i;
  const EASY_NO = /\b\d+\+?\s*(years|yrs)\b|licen[cs]ed|board[- ]certif|\bphd\b|master'?s degree|\bbs in\b|bachelor'?s degree in|attorney|physician|\bsenior\b|\blead\b|principal|python|top-ranked|professional photographer|tax return|law school|\bexpert\b|manager|loan/i;
  const EASY = new Map();
  const isEasy = (j) => { if (EASY.has(j.slug)) return EASY.get(j.slug); const t = j.title + ' | ' + (j.preferred || []).join(' | ') + ' | ' + (j.scope || []).join(' | ');
    const v = (j.domain === 'Generalist' || EASY_YES.test(j.title)) && !EASY_NO.test(t); EASY.set(j.slug, v); return v; };
  const needsKit = (j) => /smartphone|iphone|pixel|galaxy|camera|insta360|360°|gopro|head strap|phone mount/i.test(j.title + ' ' + (j.preferred || []).join(' '));
  let EZ = qs.get('easy') === '1';
  let OPEN = qs.get('open') === '1' || W === 'open', NOUS = qs.get('nous') === '1';
  if (W === 'open') W = '';
  const whereOk = (j) => (!EZ || isEasy(j)) && (!W || whereKeys(j).includes(W)) && (!OPEN || openAll(j)) && (!NOUS || !usTied(j));
  let D = CAT ? (CAT.k === 'd' ? CAT.v : '') : qs.get('d') || '', S = CAT ? (CAT.k === 's' ? CAT.v : '') : qs.get('s') || '', JOBS = [], TAX = { domains: [], skills: [] };
  // ---- Search: every word must match somewhere (title, skills, field, who can apply, type, description).
  // Results come as the single best match, all relevant roles, and grouped by field.
  let Q = qs.get('q') || '', G = qs.get('g') === '1' ? true : qs.get('g') === '0' ? false : null; // G null = automatic (grouped while searching)
  const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9+#.\s-]/g, ' ');
  const SYN = { dev: ['developer', 'development', 'engineer'], developer: ['developer', 'engineer', 'software'], coder: ['software', 'developer', 'engineer'], programmer: ['software', 'developer', 'engineer'], swe: ['software'], ml: ['machine learning', 'ml'], ai: ['ai', 'llm', 'machine learning'], law: ['legal', 'law', 'attorney'], lawyer: ['legal', 'attorney', 'lawyer'], doctor: ['physician', 'medical', 'doctor', 'medicine'], nurse: ['nurse', 'nursing', 'clinical'], medical: ['medical', 'medicine', 'physician', 'clinical', 'healthcare'], teacher: ['teacher', 'teaching', 'education', 'tutor'], tutor: ['tutor', 'teacher', 'education'], writer: ['writer', 'writing', 'editor', 'language'], math: ['math', 'mathematics'], finance: ['finance', 'financial', 'accounting'], accountant: ['accounting', 'accountant', 'finance'], design: ['design', 'designer', 'ux', 'ui'], designer: ['designer', 'design', 'ux'], ph: ['philippines'], pinoy: ['philippines'], filipino: ['philippines'], us: ['united states', 'us only', 'u.s.'], usa: ['united states', 'us only'], uk: ['united kingdom', 'uk'], latam: ['latin america'], worldwide: ['worldwide', 'no country limit', 'any country', 'open'], anywhere: ['worldwide', 'no country limit', 'any country'], fulltime: ['full-time'], parttime: ['part-time'], music: ['music', 'audio', 'sound'], video: ['video', 'recorder'], game: ['game', 'gaming'], data: ['data'], crm: ['crm'], support: ['support', 'customer'] };
  const fieldsOf = (j) => { const e = whereOf(j) || {}; return [
    [norm(j.title), 10], [norm(tagsOf(j).concat(j.skills || []).join(' | ')), 6], [norm(j.domain), 5],
    [norm([e.label, e.short, (e.countries || []).join(' '), e.note].join(' ')), 4], [norm(j.job_type + ' ' + (j.pay_text || '')), 3],
    [norm([j.about, (j.scope || []).join(' '), (j.preferred || []).join(' ')].join(' ')), 1]]; };
  const IDX = new Map();
  function score(j, words) {
    let f = IDX.get(j.slug); if (!f) { f = fieldsOf(j); IDX.set(j.slug, f); }
    let total = 0;
    for (const w of words) {
      const alts = [w].concat(SYN[w] || []);
      let best = 0;
      for (const [txt, wt] of f) for (const a of alts) {
        const i = txt.indexOf(a); if (i < 0) continue;
        const start = i === 0 || /[\s|(/-]/.test(txt[i - 1]), whole = start && !/[a-z0-9]/.test(txt[i + a.length] || '');
        const v = wt * (whole ? 1.5 : start ? 1.2 : 0.6) * (a === w ? 1 : 0.85);
        if (v > best) best = v;
      }
      if (!best) return 0; // every word has to match somewhere
      total += best;
    }
    return total;
  }
  const qWords = () => Array.from(new Set(norm(Q).split(/\s+/).filter((w) => w.length > 1 || /\d/.test(w)))).slice(0, 8);
  const mark = (txt, words) => { let h = esc(txt); if (!words.length) return h; const re = new RegExp('(' + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi'); return h.replace(re, '<mark>$1</mark>'); };
  const slugify = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  const shareBtn = document.getElementById('share');
  function setShare() {
    if (!shareBtn || CAT) return;
    const v = S || D; shareBtn.hidden = !v && !EZ;
    if (!v && EZ) { shareBtn.dataset.url = location.origin + '/?easy=1'; shareBtn.dataset.title = 'Easy-to-start remote AI roles'; return; }
    if (v) { shareBtn.dataset.url = location.origin + '/c/' + slugify(v); shareBtn.dataset.title = 'Remote AI roles in ' + v; }
  }
  if (shareBtn) shareBtn.addEventListener('click', async () => {
    const url = window.RJ_LINK ? window.RJ_LINK(shareBtn.dataset.url, 'share-list') : shareBtn.dataset.url, title = shareBtn.dataset.title;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); } catch (e) { window.prompt('Copy this link:', url); return; }
    const t = shareBtn.textContent; shareBtn.textContent = 'Link copied ✓'; setTimeout(() => (shareBtn.textContent = t), 1600);
  });
  const cut = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n); return c.slice(0, c.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…'; };
  const tagsOf = (j) => (j.tags && j.tags.length ? j.tags : (j.skills || []).slice(0, 3));
  function sync() {
    if (CAT) { const u = new URL(location.href); Q ? u.searchParams.set('q', Q) : u.searchParams.delete('q'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); return; }
    const u = new URL(location.href); D ? u.searchParams.set('d', D) : u.searchParams.delete('d'); S ? u.searchParams.set('s', S) : u.searchParams.delete('s'); W ? u.searchParams.set('w', W) : u.searchParams.delete('w'); OPEN ? u.searchParams.set('open', '1') : u.searchParams.delete('open'); EZ ? u.searchParams.set('easy', '1') : u.searchParams.delete('easy'); NOUS ? u.searchParams.set('nous', '1') : u.searchParams.delete('nous'); Q ? u.searchParams.set('q', Q) : u.searchParams.delete('q'); G === null ? u.searchParams.delete('g') : u.searchParams.set('g', G ? '1' : '0');
    history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
  }
  function chip(label, n, on, kind) { return `<button type="button" class="fchip${on ? ' on' : ''}" data-k="${kind}" data-v="${esc(label)}" aria-pressed="${on}">${esc(label)}${n != null ? ` <i>${n}</i>` : ''}</button>`; }
  function card(j, words, top) {
    return `<a class="card${top ? ' topcard' : ''}" href="/j/${esc(j.slug)}"><div>${top ? '<div class="topbadge">★ Best match</div>' : ''}${isEasy(j) ? `<div class="ezbadge">🌱 Easy to start${needsKit(j) ? ' · 📱 needs your phone/camera' : ''}</div>` : ''}${whereOf(j) ? `<div class="where ${whereCls(whereOf(j))}"><b>${esc(whereOf(j).label)}</b></div>` : ''}<div class="chips" style="margin:0"><span class="chip dom">${esc(j.domain)}</span><span class="chip">${esc(j.job_type || 'Remote')}</span></div>
      <h3>${mark(j.title, words)}</h3><span class="muted small">${esc(cut(j.about, 160))}</span>
      ${tagsOf(j).length ? `<div class="tags">${tagsOf(j).slice(0, 4).map((t) => `<span>${mark(t, words)}</span>`).join('')}</div>` : ''}</div>
      <div class="pay">${esc(j.pay_text || '')}<small>as posted · ${esc(j.company || '')}</small></div></a>`;
  }
  function searchBar() {
    const fl = document.getElementById('filters'); if (!fl || document.getElementById('qbox')) return;
    const box = document.createElement('div'); box.className = 'qbox'; box.id = 'qbox';
    box.innerHTML = `<label class="qin"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="q" placeholder="Search roles, skills, fields, countries…" aria-label="Search roles" autocomplete="off" enterkeyhint="search"><button type="button" class="qx" id="qx" aria-label="Clear search" hidden>✕</button></label>
      <div class="qview" role="group" aria-label="Show results"><button type="button" data-g="0">List</button><button type="button" data-g="1">Fields</button></div>`;
    fl.parentNode.insertBefore(box, fl);
    const inp = document.getElementById('q'); inp.value = Q;
    let t; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { Q = inp.value.trim(); sync(); draw(); }, 140); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } if (e.key === 'Escape') { inp.value = ''; Q = ''; sync(); draw(); } });
    document.getElementById('qx').onclick = () => { inp.value = ''; Q = ''; sync(); draw(); inp.focus(); };
    box.querySelector('.qview').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; G = b.dataset.g === '1'; sync(); draw(); });
  }
  // Layout: list (one per row) or grid (3 columns on wide screens); remembered on this device.
  let LAY = (() => { try { return localStorage.getItem('rj_layout') || 'list'; } catch (e) { return 'list'; } })();
  function layoutCtl() {
    list.classList.toggle('grid', LAY === 'grid');
    if (document.getElementById('lay')) { document.querySelectorAll('#lay [data-lay]').forEach((b) => { const on = b.dataset.lay === LAY; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); return; }
    const cnt = document.getElementById('count'); if (!cnt) return;
    const g = document.createElement('div'); g.id = 'lay'; g.className = 'qview lay'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Layout');
    g.innerHTML = '<button type="button" data-lay="list" title="List view" aria-label="List view"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button><button type="button" data-lay="grid" title="Grid view" aria-label="Grid view"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg></button>';
    cnt.parentNode.insertBefore(g, cnt.nextSibling);
    g.addEventListener('click', (e) => { const b = e.target.closest('[data-lay]'); if (!b) return; LAY = b.dataset.lay; try { localStorage.setItem('rj_layout', LAY); } catch (x) {} layoutCtl(); });
    layoutCtl();
  }
  layoutCtl();
  function draw() {
    searchBar(); layoutCtl();
    const words = qWords();
    const inD = JOBS.filter((j) => !D || j.domain === D);
    const filtered = inD.filter((j) => (!S || tagsOf(j).includes(S)) && whereOk(j));
    let shown = filtered, scores = new Map();
    if (words.length) { filtered.forEach((j) => { const v = score(j, words); if (v) scores.set(j.slug, v); }); shown = filtered.filter((j) => scores.has(j.slug)).sort((a, b) => scores.get(b.slug) - scores.get(a.slug)); }
    const grouped = G === null ? words.length > 0 && !D : G;
    const qx = document.getElementById('qx'); if (qx) qx.hidden = !Q;
    // While searching, field and skill chips step aside (matching fields show above the results instead).
    const flx = document.getElementById('filters'); if (flx) flx.classList.toggle('qon', words.length > 0);
    document.querySelectorAll('.qview [data-g]').forEach((b) => { const on = (b.dataset.g === '1') === grouped; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const fw = document.getElementById('fwhere');
    if (fw) {
      let sw = document.getElementById('fsw');
      if (!sw) { sw = document.createElement('div'); sw.id = 'fsw'; sw.className = 'frow swrow'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Where you can apply from'); fw.parentNode.insertBefore(sw, fw); }
      const nOpen = inD.filter(openAll).length, nUS = inD.filter(usTied).length;
      const nEasy = inD.filter((j) => isEasy(j) && (!OPEN || openAll(j)) && (!NOUS || !usTied(j))).length;
      sw.innerHTML = (nEasy || EZ ? `<label class="sw ez"><input type="checkbox" data-sw="easy"${EZ ? ' checked' : ''}><span class="tr" aria-hidden="true"></span>🌱 Easy to start <i>${nEasy}</i></label>` : '')
        + `<label class="sw"><input type="checkbox" data-sw="open"${OPEN ? ' checked' : ''}><span class="tr" aria-hidden="true"></span>🌍 Open to all <i>${nOpen}</i></label>`
        + (nUS && !OPEN ? `<label class="sw"><input type="checkbox" data-sw="nous"${NOUS ? ' checked' : ''}><span class="tr" aria-hidden="true"></span>Hide US-only <i>${nUS}</i></label>` : '');
      const pool = inD.filter((j) => (!EZ || isEasy(j)) && (!OPEN || openAll(j)) && (!NOUS || !usTied(j)));
      const wc = {}; pool.forEach((j) => whereKeys(j).forEach((k) => (wc[k] = (wc[k] || 0) + 1)));
      const keys = Object.keys(wc).filter((k) => k !== 'open').sort((a, b) => wc[b] - wc[a]);
      fw.innerHTML = keys.length || W ? `<span class="muted small">Only from:</span>` + chip('Anywhere', null, !W, 'w') + keys.map((k) => chip(k, wc[k], W === k, 'w')).join('') + (W && !wc[W] ? chip(W, 0, true, 'w') : '') : '';
    }
    const fd = document.getElementById('fdom'), fs = document.getElementById('fskill'), fl = document.getElementById('filters');
    const doms = TAX.domains.length ? TAX.domains : Array.from(new Set(JOBS.map((j) => j.domain))).map((name) => ({ name, count: JOBS.filter((j) => j.domain === name).length }));
    if (fd) fd.innerHTML = chip('All fields', JOBS.length, !D, 'd') + doms.map((d) => chip(d.name, d.count, D === d.name, 'd')).join('');
    const sc = {}; inD.forEach((j) => tagsOf(j).forEach((t) => (sc[t] = (sc[t] || 0) + 1)));
    const skills = Object.entries(sc).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
    if (fs) fs.innerHTML = skills.length > 1 || S ? `<span class="muted small">Skills:</span>` + skills.map(([n, c]) => chip(n, c, S === n, 's')).join('') + (S && !sc[S] ? chip(S, 0, true, 's') : '') : '';
    if (fl) fl.hidden = JOBS.length < 2;
    document.getElementById('count').innerHTML = `${shown.length} role${shown.length === 1 ? '' : 's'}${words.length ? ` for “${esc(Q)}”` : ''}${(!CAT && (D || S)) || W || OPEN || NOUS || EZ || Q ? ' · <a href="/" id="clr">clear</a>' : ''}`;
    setShare();
    const clr = document.getElementById('clr'); if (clr) clr.onclick = (e) => { e.preventDefault(); if (!CAT) D = S = ''; W = ''; OPEN = NOUS = EZ = false; Q = ''; const qi = document.getElementById('q'); if (qi) qi.value = ''; sync(); draw(); };
    if (!shown.length) {
      // Nothing matches: say so, and offer the closest fields and the same search without filters.
      const anyAll = words.length ? JOBS.filter((j) => score(j, words)).length : 0;
      list.innerHTML = words.length ? `<div class="empty">No open roles match <b>“${esc(Q)}”</b>${filtered.length !== JOBS.length ? ' with these filters' : ''}.${anyAll && filtered.length !== JOBS.length ? ` <a href="#" id="qall">See ${anyAll} match${anyAll === 1 ? '' : 'es'} without filters</a>.` : ''} Try a shorter word, a skill or a field, or leave your email above to hear when one opens.</div>`
        : CAT ? '<div class="empty">Nothing open here right now. Leave your email above to hear when the next one opens, or <a href="/">see all roles</a>.</div>' : '<div class="empty">No open roles match this filter right now. <a href="/">See all roles</a> or leave your email above to hear when one opens.</div>';
      const qa = document.getElementById('qall'); if (qa) qa.onclick = (e) => { e.preventDefault(); if (!CAT) D = S = ''; W = ''; OPEN = NOUS = EZ = false; sync(); draw(); };
      return;
    }
    let html = '';
    // Single best match: shown on its own when it clearly beats the rest.
    let rest = shown;
    if (words.length) {
      const s0 = scores.get(shown[0].slug), s1 = shown[1] ? scores.get(shown[1].slug) : 0;
      if (shown.length === 1 || s0 >= s1 * 1.35) { html += card(shown[0], words, true); rest = shown.slice(1); }
      // Fields that match the search, as quick filters
      const fc = {}; shown.forEach((j) => (fc[j.domain] = (fc[j.domain] || 0) + 1));
      const fk = Object.keys(fc).sort((a, b) => fc[b] - fc[a]);
      if (fk.length > 1 && !D && !CAT) html = `<div class="qfields"><span class="muted small">In fields:</span>${fk.map((k) => `<button type="button" class="fchip" data-k="d" data-v="${esc(k)}">${esc(k)} <i>${fc[k]}</i></button>`).join('')}</div>` + html;
    }
    if (grouped && rest.length) {
      const by = {}; rest.forEach((j) => (by[j.domain] = by[j.domain] || []).push(j));
      const order = Object.keys(by).sort((a, b) => (words.length ? Math.max(...by[b].map((j) => scores.get(j.slug))) - Math.max(...by[a].map((j) => scores.get(j.slug))) : 0) || by[b].length - by[a].length || a.localeCompare(b));
      html += order.map((k) => `<section class="grp"><div class="ghead"><h3>${esc(k)} <i>${by[k].length}</i></h3>${!CAT && !D ? `<button type="button" class="linkish" data-k="d" data-v="${esc(k)}">See only these →</button>` : ''}</div>${by[k].map((j) => card(j, words)).join('')}</section>`).join('');
    } else if (rest.length) {
      html += (words.length && rest.length !== shown.length ? `<div class="ghead"><h3>More matches <i>${rest.length}</i></h3></div>` : '') + rest.map((j) => card(j, words)).join('');
    }
    list.innerHTML = html;
  }
  const flEl = document.getElementById('filters');
  if (flEl) flEl.addEventListener('change', (e) => {
    const c = e.target.closest('input[data-sw]'); if (!c) return;
    if (c.dataset.sw === 'easy') { EZ = c.checked; } else if (c.dataset.sw === 'open') { OPEN = c.checked; if (OPEN) NOUS = false; } else { NOUS = c.checked; }
    sync(); draw();
  });
  if (flEl) flEl.addEventListener('click', (e) => {
    const b = e.target.closest('.fchip'); if (!b) return;
    if (b.dataset.k === 'w') { W = b.dataset.v === 'Anywhere' ? '' : (W === b.dataset.v ? '' : b.dataset.v); sync(); draw(); return; }
    if (b.dataset.k === 'd') { D = b.dataset.v === 'All fields' ? '' : (D === b.dataset.v ? '' : b.dataset.v); S = ''; }
    else S = S === b.dataset.v ? '' : b.dataset.v;
    sync(); draw();
  });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k="d"]'); if (!b || CAT) return;
    e.preventDefault(); D = b.dataset.v; S = ''; sync(); draw(); document.getElementById('filters').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  Promise.all([fetch(FN + '?a=list').then((r) => r.json()), fetch(FN + '?a=taxonomy').then((r) => r.json()).catch(() => ({}))]).then(([d, t]) => {
    JOBS = d.jobs || []; TAX = { domains: (t && t.domains) || [], skills: (t && t.skills) || [] };
    if (!JOBS.length) { list.innerHTML = '<div class="empty">No roles open right now. Leave your email above and you\'ll hear first when one opens.</div>'; return; }
    draw();
  }).catch(() => { list.innerHTML = '<div class="empty">Couldn\'t load roles. Refresh in a moment.</div>'; });

  const f = document.getElementById('sub');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const er = document.getElementById('err'); er.hidden = true;
    const email = document.getElementById('email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { er.textContent = 'Enter a valid email address.'; er.hidden = false; return; }
    if (!document.getElementById('alerts').checked) { er.textContent = 'Tick the box so I can send you alerts.'; er.hidden = false; return; }
    const b = document.getElementById('subBtn'); b.disabled = true; b.textContent = 'One moment…';
    try {
      const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'capture', email, alerts: true, website: document.getElementById('website').value, ref: new URLSearchParams(location.search).get('ref') || (CAT ? 'c-' + CAT.slug : 'board'), by: window.RJ_BY ? window.RJ_BY() : '' }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Something went wrong.');
      const v = JSON.stringify({ token: d.token, email, code: d.code });
      if (window.RJ_SET_LEAD) window.RJ_SET_LEAD({ token: d.token, email, code: d.code }); else { try { localStorage.setItem('rj_lead', v); } catch (x) {} document.cookie = `rj_lead=${encodeURIComponent(v)}; Max-Age=${365 * 86400}; Path=/; SameSite=Lax; Secure`; }
      const dq = CAT && CAT.k === 'd' ? '?d=' + encodeURIComponent(CAT.v) : D ? '?d=' + encodeURIComponent(D) : '';
      f.innerHTML = `<b>You're on the list ✓</b><span class="muted small">Check your inbox for the free guide. Any role page now opens with one click.</span><a class="btn primary block" href="/alerts${dq}#t=${encodeURIComponent(d.token)}">⚙️ Customize my alerts</a><span class="muted small">Only want certain fields, open-to-all roles or one type of work? Pick them now, or any time from the link in your emails.</span><a class="btn ghost block" href="/guide">Open the guide now</a>`;
    } catch (x) { b.disabled = false; b.textContent = 'Send me alerts'; er.textContent = x.message; er.hidden = false; }
  });
})();
