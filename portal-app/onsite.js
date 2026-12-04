// On-site tab: AEO changes Octaloop recommends the client make on their own website.
export const OS_CATEGORIES = ['Schema/structured data', 'FAQ & answer content', 'llms.txt & crawlability', 'Page speed/technical', 'Content & entity clarity', 'Internal linking'];
export const OS_PRIORITIES = ['High', 'Medium', 'Low'];
export const OS_STATUSES = ['Suggested', 'In progress', 'Done'];
const PRI_RANK = { High: 0, Medium: 1, Low: 2 };
const ST_RANK = { Suggested: 0, 'In progress': 1, Done: 2 };

const clip = (v, n) => String(v ?? '').trim().slice(0, n);
function isoDate(s) {
  const m = String(s || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return !isNaN(d) && d.toISOString().slice(0, 10) === m[0] ? m[0] : '';
}
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(String(iso).slice(0, 10) + 'T00:00:00Z');
  return isNaN(d) ? String(iso) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};
const missingTable = (e) => /no such table/i.test(String(e && (e.message || e)));

export async function loadOnsite(env, cid) {
  try {
    const r = await env.PORTAL_DB.prepare('SELECT * FROM onsite_recommendations WHERE client_id = ?').bind(cid).all();
    return r.results || [];
  } catch (e) {
    if (missingTable(e)) return null;
    throw e;
  }
}

export function onsiteVals(f, safeUrl) {
  const title = clip(f.get('title'), 200);
  const category = OS_CATEGORIES.includes(clip(f.get('category'), 80)) ? clip(f.get('category'), 80) : '';
  const priority = OS_PRIORITIES.includes(clip(f.get('priority'), 20)) ? clip(f.get('priority'), 20) : '';
  const status = OS_STATUSES.includes(clip(f.get('status'), 20)) ? clip(f.get('status'), 20) : '';
  const rawDate = clip(f.get('added_on'), 10);
  const added_on = rawDate ? isoDate(rawDate) : today();
  const why = clip(f.get('why'), 800);
  const how_to = clip(f.get('how_to'), 1500);
  const lines = String(f.get('pages') || '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 20);
  const pages = [];
  for (const line of lines) {
    const u = safeUrl(line);
    if (!u) return { error: 'Each affected page must be a full http or https URL, one per line.' };
    if (!pages.includes(u)) pages.push(u);
  }
  if (!title) return { error: 'Title is required.' };
  if (!category) return { error: 'Choose a category.' };
  if (!priority) return { error: 'Choose a priority.' };
  if (!status) return { error: 'Choose a status.' };
  if (!added_on) return { error: 'Date added must be a real date.' };
  if (!why) return { error: 'Say why this matters for AEO.' };
  if (!how_to) return { error: 'Add short steps for how to implement it.' };
  return { title, category, priority, status, added_on, why, how_to, pages: pages.join('\n') };
}

export const ONSITE_CSS = `
.os-tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 4px}
.os-tools .pills{margin:0;padding-bottom:0;flex:1 1 220px;flex-wrap:wrap;overflow:visible}
.os-sum{background:var(--c2);border:1px solid var(--line);border-top:3px solid var(--g);border-radius:12px;padding:16px 18px;margin-bottom:16px}
.os-sum-h{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:baseline}
.os-sum-h b{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:32px;line-height:1}
.os-bar{height:10px;background:#222;border-radius:999px;overflow:hidden;margin-top:12px}
.os-bar span{display:block;height:100%;background:var(--g);border-radius:999px}
.os-group{margin:8px 0 4px}
.os-group h3{margin:16px 0 10px}
.os-item{background:var(--c2);border:1px solid var(--line);border-left:4px solid var(--g);border-radius:12px;padding:16px 16px 14px;margin-bottom:12px}
.os-item.high{border-left-color:#f08a8a}.os-item.medium{border-left-color:var(--g)}.os-item.low{border-left-color:rgba(255,255,255,.35)}
.os-meta{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px}
.os-meta time{margin-left:auto;color:var(--mut);font-size:12px}
.os-item h3{font-size:26px;margin:0 0 8px}
.os-why{margin:0 0 10px}
.os-how{background:#0a0a0a;border:1px solid var(--line);border-radius:10px;padding:10px 12px 10px 14px;margin:0 0 10px}
.os-how b{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--g);margin-bottom:4px}
.os-how ol{margin:0;padding-left:18px}.os-how li{margin:2px 0}
.os-pages{font-size:14px}.os-pages a{display:inline-block;margin-right:10px}
.os-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.pill.hi{background:#2a1212;color:#f08a8a}.pill.md{background:rgba(255,176,1,.18);color:var(--g)}.pill.lo{background:#222;color:#ddd}
.pill.st-sug{background:#222;color:#ddd}.pill.st-ip{background:#12222a;color:#8fd0f0}.pill.st-done{background:rgba(255,176,1,.18);color:var(--g)}
.os-empty{text-align:left}.os-empty p{max-width:62ch}
form.os-form{grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.os-admin{border:1px solid var(--line);border-radius:12px;padding:14px;margin:0 0 14px;background:var(--c2)}
.os-admin h3{margin:0 0 10px;font-size:22px}
@media(max-width:760px){
 .os-sum-h b{font-size:28px}.os-item h3{font-size:24px}.os-meta time{margin-left:0;width:100%}
 .os-actions{flex-direction:column;align-items:stretch}.os-actions form{display:flex}.os-actions button{width:100%}
}
`;

function pageLinks(esc, pages) {
  const urls = String(pages || '').split('\n').map((s) => s.trim()).filter(Boolean);
  if (!urls.length) return '<span class="muted">Sitewide</span>';
  return urls.map((u) => {
    let label = u;
    try { const x = new URL(u); label = (x.pathname && x.pathname !== '/') ? x.host + x.pathname : x.host; } catch (e) {}
    return `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  }).join(' ');
}
function stepsHtml(esc, how) {
  const lines = String(how || '').split('\n').map((s) => s.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  if (!lines.length) return '';
  if (lines.length === 1) return `<p>${esc(lines[0])}</p>`;
  return `<ol>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ol>`;
}
function sortRows(rows, sort) {
  const copy = [...rows];
  const byAdded = (a, b) => String(b.added_on || '').localeCompare(String(a.added_on || '')) || b.id - a.id;
  if (sort === 'added') copy.sort(byAdded);
  else if (sort === 'status') copy.sort((a, b) => (ST_RANK[a.status] ?? 9) - (ST_RANK[b.status] ?? 9) || (PRI_RANK[a.priority] ?? 9) - (PRI_RANK[b.priority] ?? 9) || byAdded(a, b));
  else copy.sort((a, b) => (PRI_RANK[a.priority] ?? 9) - (PRI_RANK[b.priority] ?? 9) || (ST_RANK[a.status] ?? 9) - (ST_RANK[b.status] ?? 9) || byAdded(a, b));
  return copy;
}
const priClass = (p) => (p === 'High' ? 'high' : p === 'Low' ? 'low' : 'medium');
const priPill = (p) => (p === 'High' ? 'hi' : p === 'Low' ? 'lo' : 'md');
const stPill = (s) => (s === 'Done' ? 'st-done' : s === 'In progress' ? 'st-ip' : 'st-sug');

function statusForms(esc, r, action, csrf, sort) {
  const btn = (value, label, cls) => `<form method="post" action="${esc(action)}">${csrf}<input type="hidden" name="sort" value="${esc(sort)}"><button class="sm ${cls}" name="status" value="${esc(value)}">${label}</button></form>`;
  if (r.status === 'Done') return btn('In progress', 'Reopen', 'o');
  if (r.status === 'In progress') return btn('Done', 'Mark done', '') + btn('Suggested', 'Move back to suggested', 'o');
  return btn('In progress', 'Mark in progress', '') + btn('Done', 'Mark done', 'o');
}

function card(esc, r, opts) {
  return `<article class="os-item ${priClass(r.priority)}">
    <div class="os-meta"><span class="pill ${priPill(r.priority)}">${esc(r.priority)}</span><span class="pill">${esc(r.category)}</span><span class="pill ${stPill(r.status)}">${esc(r.status)}</span><time datetime="${esc(r.added_on)}">Added ${esc(fmtDate(r.added_on))}</time></div>
    <h3>${esc(r.title)}</h3>
    <p class="os-why"><b>Why it matters. </b>${esc(r.why)}</p>
    <div class="os-how"><b>How to implement</b>${stepsHtml(esc, r.how_to)}</div>
    <div class="os-pages"><span class="muted">Pages: </span>${pageLinks(esc, r.pages)}</div>
    <div class="os-actions">${statusForms(esc, r, opts.action(r.id), opts.csrf, opts.sort)}</div>
  </article>`;
}

export function onsiteView(esc, rows, base, opts) {
  const sort = ['priority', 'added', 'status'].includes(opts.sort) ? opts.sort : 'priority';
  const href = (k) => `${base}${base.includes('?') ? '&' : '?'}tab=onsite&sort=${k}`;
  const lead = `<div class="eb">On-site</div><h2>Changes on your website</h2>
    <p class="muted">Octaloop recommends these changes on your own site so AI answers (ChatGPT, Perplexity, Google AI) can find, understand and cite you. Mark an item in progress when you start, and done when it is live.</p>`;
  if (rows == null) return `<section class="card">${lead}<p class="muted">On-site recommendations are not available yet.</p></section>`;
  if (!rows.length) return `<section class="card"><div class="eb">On-site</div><h2>Changes on your website</h2>
    <div class="os-empty"><h3>Nothing to do here yet</h3><p>When we find changes that would make your site more likely to show up in AI answers, they will be listed here with a priority, the pages to edit, and short steps. You can track each one from suggested to done.</p></div></section>`;
  const done = rows.filter((r) => r.status === 'Done').length;
  const prog = rows.filter((r) => r.status === 'In progress').length;
  const sug = rows.length - done - prog;
  const pct = Math.round((done / rows.length) * 100);
  const noun = rows.length === 1 ? 'recommendation' : 'recommendations';
  const bits = [prog ? `${prog} in progress` : '', sug ? `${sug} suggested` : ''].filter(Boolean).join(' · ');
  const summary = `<div class="os-sum"><div class="os-sum-h"><b>${done} of ${rows.length} done</b><span class="muted">${bits || `All ${rows.length} ${noun} are done`}</span></div>
    <div class="os-bar" role="progressbar" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${rows.length}" aria-label="${done} of ${rows.length} ${noun} done"><span style="width:${pct}%"></span></div></div>`;
  const sortNav = `<div class="os-tools"><span class="muted">Sort by</span><nav class="pills" aria-label="Sort recommendations">${[['priority', 'Priority'], ['added', 'Date added'], ['status', 'Status']].map(([k, l]) => `<a class="${sort === k ? 'on' : ''}" href="${href(k)}">${l}</a>`).join('')}</nav></div>`;
  const list = sortRows(rows, sort);
  let body;
  if (sort === 'added') body = list.map((r) => card(esc, r, { ...opts, sort })).join('');
  else {
    const key = sort === 'status' ? 'status' : 'priority';
    const order = sort === 'status' ? OS_STATUSES : OS_PRIORITIES;
    body = order.map((g) => {
      const items = list.filter((r) => r[key] === g);
      if (!items.length) return '';
      const label = key === 'priority' ? `${g} priority` : g;
      return `<div class="os-group"><h3>${esc(label)}</h3>${items.map((r) => card(esc, r, { ...opts, sort })).join('')}</div>`;
    }).join('');
  }
  return `<section class="card">${lead}${summary}${sortNav}${body}</section>`;
}

const opt = (esc, arr, cur) => arr.map((s) => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('');

function fields(esc, C, r) {
  const v = r || { title: '', category: OS_CATEGORIES[0], priority: 'High', status: 'Suggested', added_on: today(), pages: '', why: '', how_to: '' };
  return `${C}
    <div style="grid-column:1 / -1"><label>Title</label><input name="title" value="${esc(v.title)}" required maxlength="200"></div>
    <div><label>Category</label><select name="category">${opt(esc, OS_CATEGORIES, v.category)}</select></div>
    <div><label>Priority</label><select name="priority">${opt(esc, OS_PRIORITIES, v.priority)}</select></div>
    <div><label>Status</label><select name="status">${opt(esc, OS_STATUSES, v.status)}</select></div>
    <div><label>Date added</label><input name="added_on" type="date" value="${esc(v.added_on)}" required></div>
    <div style="grid-column:1 / -1"><label>Affected page URLs (one http(s) URL per line; leave blank if sitewide)</label><textarea name="pages" rows="2" maxlength="2000">${esc(v.pages)}</textarea></div>
    <div style="grid-column:1 / -1"><label>Why it matters for AEO</label><textarea name="why" rows="3" required maxlength="800">${esc(v.why)}</textarea></div>
    <div style="grid-column:1 / -1"><label>How to implement (one step per line)</label><textarea name="how_to" rows="4" required maxlength="1500">${esc(v.how_to)}</textarea></div>`;
}

export function adminOnsiteSection(esc, C, P, rows) {
  if (rows == null) return `<section class="card" id="onsite"><h2>On-site recommendations</h2><p class="note">The onsite_recommendations table is not in this database yet. Apply migration 004 before adding recommendations.</p></section>`;
  const edits = rows.map((r) => `<div class="os-admin"><h3>${esc(r.title)}</h3><form method="post" action="${P}/onsite/${r.id}" class="grid os-form">${fields(esc, C, r)}
    <div class="inline"><button class="sm" name="op" value="save">Save</button><button class="sm danger" name="op" value="delete">Delete</button></div></form></div>`).join('');
  return `<section class="card" id="onsite"><h2>On-site recommendations</h2>
   <p class="note">Changes the client should make on their own website. They can mark an item in progress or done from their On-site tab. Priority, category and the steps are yours to edit.</p>
   <h3>Add recommendation</h3><form method="post" action="${P}/onsite" class="grid os-form" id="onsite-add">${fields(esc, C, null)}<div><button>Add</button></div></form>
   <h3 style="margin-top:20px">Edit recommendations</h3>
   ${edits || '<p class="muted">No recommendations yet.</p>'}</section>`;
}

export async function adminOnsitePost(env, sess, cid, sub, form, h) {
  const db = env.PORTAL_DB;
  const { P, flashTo, safeUrl, audit } = h;
  const back = (msg) => flashTo(P, msg);
  try {
    if (!sub) {
      const v = onsiteVals(form, safeUrl);
      if (v.error) return back(`Error: ${v.error}`);
      await db.prepare(`INSERT INTO onsite_recommendations (client_id, title, category, priority, pages, why, how_to, status, added_on) VALUES (?,?,?,?,?,?,?,?,?)`)
        .bind(cid, v.title, v.category, v.priority, v.pages, v.why, v.how_to, v.status, v.added_on).run();
      await audit(env, sess, 'onsite_create', `${cid}:${v.title}`);
      return back('On-site recommendation added.');
    }
    if (!/^\d+$/.test(sub)) return null;
    const row = await db.prepare('SELECT id, title FROM onsite_recommendations WHERE id = ? AND client_id = ?').bind(+sub, cid).first();
    if (!row) return back('Error: that recommendation was not found for this client.');
    if (form.get('op') === 'delete') {
      await db.prepare('DELETE FROM onsite_recommendations WHERE id = ? AND client_id = ?').bind(+sub, cid).run();
      await audit(env, sess, 'onsite_delete', `${cid}:${sub}:${row.title}`);
      return back('Recommendation deleted.');
    }
    const v = onsiteVals(form, safeUrl);
    if (v.error) return back(`Error: ${v.error}`);
    await db.prepare(`UPDATE onsite_recommendations SET title=?, category=?, priority=?, pages=?, why=?, how_to=?, status=?, added_on=?, updated_at=datetime('now') WHERE id = ? AND client_id = ?`)
      .bind(v.title, v.category, v.priority, v.pages, v.why, v.how_to, v.status, v.added_on, +sub, cid).run();
    await audit(env, sess, 'onsite_update', `${cid}:${sub}:${v.status}`);
    return back('Recommendation saved.');
  } catch (e) {
    if (missingTable(e)) return back('Error: on-site recommendations are not set up on this database yet.');
    throw e;
  }
}

// Client (or an admin previewing that client) may only change status, and only on their own row.
export async function clientOnsiteStatus(env, cid, id, status) {
  if (!OS_STATUSES.includes(status)) return { error: 'Choose a valid status.' };
  const db = env.PORTAL_DB;
  try {
    const row = await db.prepare('SELECT id, status FROM onsite_recommendations WHERE id = ? AND client_id = ?').bind(id, cid).first();
    if (!row) return { missing: true };
    if (row.status !== status) {
      const res = await db.prepare("UPDATE onsite_recommendations SET status = ?, updated_at = datetime('now') WHERE id = ? AND client_id = ?").bind(status, id, cid).run();
      if (res.meta && res.meta.changes === 0) return { missing: true };
    }
    return { ok: true, from: row.status, to: status };
  } catch (e) {
    if (missingTable(e)) return { error: 'On-site recommendations are not set up on this database yet.' };
    throw e;
  }
}
