/* v7/9 · home79.js — what opens the phone's home page, by role (18 Dec).
   A plant's people do not all need the same numbers in front of them. For each role, whoever sets the plant up picks the
   readings and calculated values that sit at the top of that role's home page on the phone: a short list, in the order
   chosen. Nothing is shown to a role until something is picked for it. The choice is the plant's: the library is not changed.

   A pick is a sensor of this plant, or a calculated value in use at this plant. On the phone each shows its name, its value
   now and whether it is inside its limits, in the colour of the line it is past.

   window.V7HOME
     ROLES [{ id: 'op' | 'lead' | 'senior', name }] · MAX
     options(key) → [{ k: 'r' | 'c', id, name, tag, where, unit }]      everything that can be picked
     picks(key, role) → [{ k, id }]                                     as stored
     view(key, role) → [{ k, id, name, tag, where, placeId, value, unit, kind, band, state: 'ok' | band | 'none', gone }]
     add(key, role, k, id) · remove(key, role, k, id) · up(key, role, k, id) · copy(key, from, to) */
(function () {
  'use strict';
  const W = window; const V = () => W.V7; const DY = () => W.V7DYN;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const ROLES = [{ id: 'op', name: 'Operator' }, { id: 'lead', name: 'Lead' }, { id: 'senior', name: 'Senior Lead' }]; const MAX = 6;
  const BANDS = ['caution', 'minor', 'major', 'emergency'];
  const roleOf = (id) => ROLES.find((r) => r.id === id) || null;
  function store(key, make) { const P = V().S.plants[key]; if (!P) return null; if (!P.home || typeof P.home !== 'object') { if (!make) return {}; P.home = {}; } return P.home; }
  const picks = (key, role) => arr((store(key) || {})[role]).map((p) => ({ k: p.k, id: p.id }));
  const sensors = (key) => { try { return arr(V().sensors(key)); } catch (e) { return []; } };
  const calcs = (key) => { try { return DY() ? arr(DY().offers(key)).filter((o) => !o.missing.length && !o.choose) : []; } catch (e) { return []; } };
  /* the furthest line a reading is past now, over every side it has limits on */
  function bandOfSensor(key, s) {
    if (!s.latest || s.kind === 'status') return { band: null, has: false }; let band = null; let has = false; const v = +s.latest.v;
    arr(s.dirs).forEach((dir) => { let L = null; try { L = V().limitsOf(key, s.id, dir); } catch (e) { L = null; } const b = (L && L.bands) || {};
      BANDS.forEach((x) => { if (b[x] == null) return; has = true; if (dir === 'below' ? v < b[x] : v > b[x]) { if (band == null || BANDS.indexOf(x) > BANDS.indexOf(band)) band = x; } }); });
    return { band, has };
  }
  const rItem = (key, s) => { const st = bandOfSensor(key, s); return { k: 'r', id: s.id, name: s.name, tag: s.tag || '', where: s.eqTag || '', placeId: s.eqId || null, value: s.latest ? s.latest.v : null, unit: s.unit || '', kind: s.kind || '', band: st.band, state: st.band || (st.has ? 'ok' : 'none') }; };
  const cItem = (o) => ({ k: 'c', id: o.pid, name: o.def.name, tag: o.tag, where: o.tag, placeId: o.sk === 'plant' || o.sk === 'group' ? null : o.subjId, value: o.value, unit: o.def.unit || '', kind: 'calc', band: o.hit ? o.hit.band : null, state: o.hit ? o.hit.band : o.lim ? 'ok' : 'none' });
  function options(key) { return sensors(key).filter((s) => !String(s.id).startsWith('m:')).map((s) => rItem(key, s)).concat(calcs(key).map(cItem)); }
  function view(key, role) {
    const all = options(key); return picks(key, role).map((p) => all.find((o) => o.k === p.k && o.id === p.id) || { k: p.k, id: p.id, name: p.k === 'c' ? 'A calculated value that is no longer here' : 'A sensor that is no longer here', tag: '', where: '', placeId: null, value: null, unit: '', kind: '', band: null, state: 'none', gone: true });
  }
  const label = (o) => `${o.name}${o.tag && o.k === 'r' ? ` (${o.tag})` : o.k === 'c' ? ` at ${o.tag}` : ''}`;
  function done(key, text) { V().log(key, text, 'config'); if (V().persist) V().persist(); return { ok: true }; }
  function add(key, role, k, id) {
    const r = roleOf(role); if (!r || !V().S.plants[key]) return { ok: false, error: 'No such role here.' }; const o = options(key).find((x) => x.k === k && x.id === id); if (!o) return { ok: false, error: 'Choose a reading or a calculated value of this plant.' };
    const st = store(key, true); const list = arr(st[role]); if (list.some((p) => p.k === k && p.id === id)) return { ok: false, error: `${r.name} already has it on the home page.` };
    if (list.length >= MAX) return { ok: false, error: `${MAX} is the most for one role: a home page is read at a glance. Take one off first.` };
    list.push({ k, id }); st[role] = list; return done(key, `Home page of the phone, ${r.name}: added ${label(o)}`);
  }
  function remove(key, role, k, id) {
    const r = roleOf(role); const st = store(key, true); if (!r || !st) return { ok: false, error: 'No such role here.' }; const list = arr(st[role]); const i = list.findIndex((p) => p.k === k && p.id === id); if (i < 0) return { ok: false, error: 'It is not on that home page.' };
    const o = view(key, role)[i]; list.splice(i, 1); if (list.length) st[role] = list; else delete st[role]; return done(key, `Home page of the phone, ${r.name}: took off ${label(o)}`);
  }
  function up(key, role, k, id) {
    const st = store(key, true); const list = arr(st && st[role]); const i = list.findIndex((p) => p.k === k && p.id === id); if (i < 1) return { ok: true, changed: false };
    const [x] = list.splice(i, 1); list.splice(i - 1, 0, x); if (V().persist) V().persist(); return { ok: true, changed: true };
  }
  function copy(key, from, to) {
    const a = roleOf(from); const b = roleOf(to); const st = store(key, true); if (!a || !b || !st || from === to) return { ok: false, error: 'Choose two different roles.' }; const src = arr(st[from]); if (!src.length) return { ok: false, error: `${a.name} has nothing picked yet.` };
    st[to] = src.map((p) => ({ k: p.k, id: p.id })); return done(key, `Home page of the phone, ${b.name}: now the same as ${a.name} (${src.length})`);
  }
  W.V7HOME = { ROLES, MAX, options, picks, view, add, remove, up, copy };

  /* ── on the plant's Readings page ───────────────────────────────────────────────────────────────────────── */
  const U = W.V7UI; if (!U || !U.on || typeof document === 'undefined') return;
  const esc = U.esc; const btn = U.btn; const chip = U.chip; let OPEN = false;
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b || a + 's'}`;
  const val = (o) => (o.value == null ? '—' : o.kind === 'calc' ? `${o.value}${o.unit ? ' ' + o.unit : ''}` : V().fmtVal(o.value, o.unit, o.kind));
  const stateChip = (o) => (o.gone ? chip('No longer here', { tone: 'warn' }) : o.band ? U.sev(o.band) : o.state === 'ok' ? chip('Inside its limits', { tone: 'ok' }) : o.kind === 'status' ? '' : chip('No limits', { tone: 'muted', title: 'It shows its value. It has no limits to be inside or past' }));
  function card(key) {
    const all = options(key); const ps = ROLES.map((r) => ({ r, list: view(key, r.id) })); const total = ps.reduce((n, p) => n + p.list.length, 0);
    const line = total ? ps.map((p) => `${p.r.name}: ${p.list.length ? plural(p.list.length, 'value') : 'nothing yet'}`).join(' · ') : 'Nothing picked yet. Pick the readings and calculated values each role sees first when they open the phone.';
    const part = ({ r, list }) => {
      const taken = new Set(list.map((o) => o.k + '|' + o.id)); const free = all.filter((o) => !taken.has(o.k + '|' + o.id)); const groups = {}; free.filter((o) => o.k === 'r').forEach((o) => { (groups[o.where || 'On the plant'] = groups[o.where || 'On the plant'] || []).push(o); });
      const cv = free.filter((o) => o.k === 'c');
      const rows = list.map((o, i) => `<li class="ua-row"><div class="ua-main"><div class="ua-t"><b>${esc(o.name)}</b> ${o.k === 'c' ? chip('Calculated', { tone: 'info' }) : ''} ${stateChip(o)}</div><div class="ua-w">${esc(o.k === 'c' ? o.tag : [o.tag, o.where].filter(Boolean).join(' on '))}${o.gone ? '' : ` · <b>${esc(val(o))}</b> now`}</div></div><div class="ua-acts">${i ? btn('Move up', { act: 'hp:up', data: { plant: key, role: r.id, k: o.k, id: o.id }, small: true, kind: 'ghost' }) : ''}${btn('Take off', { act: 'hp:remove', data: { plant: key, role: r.id, k: o.k, id: o.id }, small: true, kind: 'ghost' })}</div></li>`).join('');
      const others = ps.filter((p) => p.r.id !== r.id && p.list.length);
      const addSel = list.length >= MAX ? `<span class="muted">${MAX} is the most for one role.</span>` : `<select data-act="hp:add" data-plant="${esc(key)}" data-role="${r.id}" aria-label="Add to the home page of ${esc(r.name)}"><option value="">Add a reading or a calculated value…</option>${cv.length ? `<optgroup label="Calculated values">${cv.map((o) => `<option value="c|${esc(o.id)}">${esc(o.name)} · ${esc(o.tag)}</option>`).join('')}</optgroup>` : ''}${Object.keys(groups).map((g) => `<optgroup label="${esc(g)}">${groups[g].map((o) => `<option value="r|${esc(o.id)}">${esc(o.name)}${o.tag ? ' · ' + esc(o.tag) : ''}</option>`).join('')}</optgroup>`).join('')}</select>`;
      const copyB = !list.length && others.length ? others.map((p) => btn(`Same as ${p.r.name}`, { act: 'hp:copy', data: { plant: key, from: p.r.id, to: r.id }, small: true, kind: 'ghost' })).join('') : '';
      return `<section class="ow-part hp-part"><header class="ow-h"><h4>${esc(r.name)}</h4><span class="ov-n">${list.length} of ${MAX}</span></header>${rows ? `<ul class="ua-rows">${rows}</ul>` : `<p class="ov-none">Nothing picked: the home page of ${esc(r.name === 'Operator' ? 'an' : 'a')} ${esc(r.name)} opens on issues and tasks only.</p>`}<div class="hp-add">${addSel}${copyB}</div></section>`;
    };
    return `<details class="card p7-fold hp-card" id="hp-card"${OPEN ? ' open' : ''}><summary class="p7-fold-s"><span class="p7-fold-m"><span class="p7-fold-t">On the phone's home page</span><span class="p7-fold-d">${esc(line)}</span></span></summary><div class="ow-body"><p class="ow-lead">For each role, the readings and calculated values that sit at the top of the home page on the phone, in this order. Each shows its value now and, where it has limits, whether it is inside them. ${plural(all.length, 'value')} can be picked here. <a href="user/index.html#s-home">See it on the phone →</a></p>${ps.map(part).join('')}</div></details>`;
  }
  W.V7HOME.card = card;
  document.addEventListener('toggle', (ev) => { const d = ev.target; if (d && d.id === 'hp-card') OPEN = d.open; }, true);
  const split = (v) => { const s = String(v || ''); const i = s.indexOf('|'); return i < 0 ? null : { k: s.slice(0, i), id: s.slice(i + 1) }; };
  U.on('hp:add', (el) => { const p = split(el.value); if (!p) return false; OPEN = true; const r = add(el.getAttribute('data-plant'), el.getAttribute('data-role'), p.k, p.id); U.toast(r.ok ? 'On the home page now.' : r.error); return undefined; });
  U.on('hp:remove', (el) => { OPEN = true; const r = remove(el.getAttribute('data-plant'), el.getAttribute('data-role'), el.getAttribute('data-k'), el.getAttribute('data-id')); U.toast(r.ok ? 'Taken off the home page.' : r.error); return undefined; });
  U.on('hp:up', (el) => { OPEN = true; up(el.getAttribute('data-plant'), el.getAttribute('data-role'), el.getAttribute('data-k'), el.getAttribute('data-id')); return undefined; });
  U.on('hp:copy', (el) => { OPEN = true; const r = copy(el.getAttribute('data-plant'), el.getAttribute('data-from'), el.getAttribute('data-to')); U.toast(r.ok ? 'Copied. Change it from here.' : r.error); return undefined; });
  if (U.afterRender) U.afterRender((main, path) => {
    try {
      if (!main) return; const p = String(path || location.hash).replace(/^#?\/?/, '').split('?')[0]; const m = /^p\/([^/]+)\/readings$/.exec(p); if (!m || main.querySelector('#hp-card')) return;
      const body = main.querySelector('.pg-main'); if (body) body.insertAdjacentHTML('afterbegin', card(decodeURIComponent(m[1])));
    } catch (e) { /* the page still shows without it */ }
  });
})();
