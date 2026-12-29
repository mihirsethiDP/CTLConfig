/* v8 · crit78.js: criticality, one per process.
   A process is Critical, Essential or Standard. Its library type says which, and a plant may say otherwise.
   Equipment takes the criticality of the process it takes part in (the most critical one, when it serves several). Equipment in no
   process keeps its type's. A criticality set by hand at the plant wins, and is listed under Deviations.
   What it does, and all it does:
     · it orders work: Critical first, in the morning message and on the phone;
     · late work on a Critical process reaches the Lead the same afternoon, not the next morning (tell8.js).
   It sets no times and no reminders. Who is told about an issue, and how fast, is the issue's severity (uc711.js).
   Gone since v7/11: the role of a piece of equipment in its step (one lower when a standby takes over), the "confirm the role" gap
   before go live, and the four hours per criticality that chased a late task.

   window.V7CRIT = { TIERS, LABEL, upTier(key, upId) → { tier, lib, own }, setUpTier(key, upId, tier | null), upsOfEq(key, eqId),
                     derived(key, eqId) → { tier, from: 'hand' | 'worked' | 'type', typeTier, up, upTier, why }, fmt, trail(key, { eqId }) } */
(function () {
  'use strict';
  const W = window; const V = () => W.V7;
  const TIERS = ['A', 'B', 'C']; const LABEL = { A: 'Critical', B: 'Essential', C: 'Standard' }; const TONE = { A: 'warn', B: 'info', C: 'muted' };
  const WHAT = { A: 'The plant stops, or breaks its consent, without it', B: 'The plant runs worse without it', C: 'The plant runs without it for a while' };
  const arr = (x) => (Array.isArray(x) ? x : []);
  const cat = (code) => (W.CATALOGUE_BY_CODE && W.CATALOGUE_BY_CODE[code]) || null;
  const fmt = (h) => { h = +h; if (h >= 48 && h % 24 === 0) return `${h / 24} days`; if (h === 24) return '1 day'; if (h < 1) return `${Math.round(h * 60)} min`; return `${h} ${h === 1 ? 'hour' : 'hours'}`; };
  function plantRec(key) { return V().S.plants[key] || null; }
  /* processes */
  const ups = (key) => { try { return arr(V().structure(key).ups); } catch (e) { return []; } };
  function upStore(key) { const P = plantRec(key); if (!P) return {}; if (!P.upTier || typeof P.upTier !== 'object') P.upTier = {}; return P.upTier; }
  function upTier(key, upId) { const u = ups(key).find((x) => x.id === upId); if (!u) return null; const l = (cat(u.typeId) || {}).tier || 'B'; const o = upStore(key)[upId]; return { tier: o || l, lib: l, own: !!o && o !== l }; }
  /* why a process differs from its library type at this plant: kept with the plant, and listed with its other differences */
  function noteStore(key) { const P = plantRec(key); if (!P) return {}; if (!P.upTierNote || typeof P.upTierNote !== 'object') P.upTierNote = {}; return P.upTierNote; }
  function setUpTier(key, upId, tier, note) {
    const u = ups(key).find((x) => x.id === upId); if (!u) return { ok: false, error: 'No such process here.' }; const cur = upTier(key, upId); const why = String(note || '').trim();
    if (tier != null && tier !== cur.lib && !TIERS.includes(tier)) return { ok: false, error: 'Pick a criticality: Critical, Essential or Standard.' };
    if (tier != null && tier !== cur.lib && tier !== cur.tier && !why) return { ok: false, error: 'Say why this plant differs from the library.' };
    if (tier == null || tier === cur.lib) { delete upStore(key)[upId]; delete noteStore(key)[upId]; } else { upStore(key)[upId] = tier; if (why) noteStore(key)[upId] = why; }
    const now = upTier(key, upId); if (now.tier !== cur.tier) V().log(key, `Criticality of the process ${u.tag}: ${LABEL[cur.tier]} → ${LABEL[now.tier]}${now.own ? (why ? `. ${why}` : '') : ' (as its library type)'}. Its equipment follows`, 'config'); if (V().touch) V().touch();
    if (V().persist) V().persist(); return { ok: true };
  }
  /* the processes this plant keeps at a criticality of its own, with the reason given */
  const ownUps = (key) => ups(key).map((u) => { const t = upTier(key, u.id); return t && t.own ? { upId: u.id, tag: u.tag, name: u.name, typeName: u.typeName, tier: t.tier, lib: t.lib, note: noteStore(key)[u.id] || '' } : null; }).filter(Boolean);
  const upsOfEq = (key, eqId) => ups(key).filter((u) => u.id === eqId || arr(u.members).some((m) => m.eqId === eqId));
  const RAW = {};
  /* a piece of equipment kept at its type's own criticality by hand, where its process says otherwise. The engine's ledger keeps only
     values that differ from the type, so this choice is kept with the plant */
  function pinStore(key) { const P = plantRec(key); if (!P) return {}; if (!P.eqTierPin || typeof P.eqTierPin !== 'object') P.eqTierPin = {}; return P.eqTierPin; }
  const pinned = (key, eqId) => !!pinStore(key)[eqId];
  /* the pieces of equipment kept at their type's own criticality by hand, where their process says otherwise */
  const pins = (key) => Object.keys(pinStore(key)).map((eqId) => { const e = RAW.eq ? RAW.eq(key, eqId) : null; if (!e) return null; const us = upsOfEq(key, eqId); let best = null; us.forEach((u) => { const t = upTier(key, u.id); if (t && (!best || TIERS.indexOf(t.tier) < TIERS.indexOf(best.tier))) best = { tier: t.tier, tag: u.tag, id: u.id }; }); return { eqId, tag: e.tag, name: e.name, tier: e.tier, up: best, note: pinStore(key)[eqId].note || '' }; }).filter(Boolean);
  function setPin(key, eqId, on, note) {
    const e = RAW.eq ? RAW.eq(key, eqId) : null; if (!e) return { ok: false, error: 'No such equipment.' }; const was = pinned(key, eqId); if (!!on === was) return { ok: true };
    if (on) pinStore(key)[eqId] = { note: String(note || '') }; else delete pinStore(key)[eqId];
    V().log(key, on ? `Criticality of ${e.tag}: kept as its type, ${LABEL[e.tier] || e.tier}, by hand${note ? `. ${note}` : ''}` : `Criticality of ${e.tag}: follows its process again`, 'config'); if (V().touch) V().touch(); if (V().persist) V().persist(); return { ok: true };
  }
  function work(key, e, usAll) {
    const ti = e.tierSource || {}; const typeTier = TIERS.includes(e.typeTier) ? e.typeTier : e.tier;
    if (ti.chip && ti.chip !== 'lib') return { tier: typeTier, from: 'hand', typeTier, up: null, upTier: null, why: ti.chip === 'form' ? 'from the Visualization' : 'set by hand at this plant' };
    if (pinStore(key)[e.id]) return { tier: typeTier, from: 'hand', typeTier, up: null, upTier: null, why: 'set by hand at this plant' };
    const us = usAll.filter((u) => u.id === e.id || arr(u.members).some((m) => m.eqId === e.id)); if (!us.length) return { tier: typeTier, from: 'type', typeTier, up: null, upTier: null, why: `from its type, ${e.typeName}; it is in no process` };
    let best = null; us.forEach((u) => { const t = upTier(key, u.id); if (!t) return; const i = TIERS.indexOf(t.tier); if (!best || i < best.i) best = { i, u, t: t.tier }; });
    if (!best) return { tier: typeTier, from: 'type', typeTier, up: null, upTier: null, why: `from its type, ${e.typeName}` };
    return { tier: TIERS[best.i], from: 'worked', typeTier, up: best.u, upTier: best.t, why: best.u.id === e.id ? `it is the process ${best.u.tag}` : `as its process ${best.u.tag}${us.length > 1 ? `, the most critical of the ${us.length} it serves` : ''}` };
  }
  function derived(key, eqId) { const e = RAW.eq ? RAW.eq(key, eqId) : null; if (!e) return null; return work(key, e, ups(key)); }
  /* every screen reads equipment through these two, so every screen shows the one criticality */
  (function wrap() {
    const v = V(); if (!v || typeof v.equipment !== 'function' || v.equipment._ct) return; let busy = false;
    const dress = (key, e, us) => { if (!e || e._ct) return e; const d = work(key, { ...e, typeTier: e.tier }, us); return { ...e, typeTier: e.tier, tier: d.tier, tierLabel: e.tierLabel != null ? LABEL[d.tier] : e.tierLabel, tierWhy: d.from === 'worked' ? (d.up.id === e.id ? 'set on the process' : `as its process ${d.up.tag}`) : null, tierFrom: d.from, _ct: true }; };
    const e0 = v.equipment; const q0 = v.eq; RAW.equipment = (key) => e0.call(v, key); RAW.eq = (key, id) => (typeof q0 === 'function' ? q0.call(v, key, id) : arr(e0.call(v, key)).find((x) => x.id === id) || null);
    v.equipment = function (key) { const out = e0.apply(this, arguments); if (busy || !Array.isArray(out)) return out; busy = true; try { const us = ups(key); return out.map((e) => dress(key, e, us)); } catch (err) { return out; } finally { busy = false; } };
    v.equipment._ct = true;
    if (typeof q0 === 'function') v.eq = function (key) { const e = q0.apply(this, arguments); if (busy || !e) return e; busy = true; try { return dress(key, e, ups(key)); } catch (err) { return e; } finally { busy = false; } };
  })();
  W.V7CRIT = { TIERS, LABEL, WHAT, upTier, setUpTier, upsOfEq, ownUps, derived, pinned, pins, setPin, fmt, trail: () => '', sheetNote: () => '' };

  /* ── on the page ───────────────────────────────────────────────────────────────────────────────────────── */
  const U = W.V7UI; if (!U || !U.on || typeof document === 'undefined') return;
  const esc = U.esc; const btn = U.btn; const chip = U.chip;
  const lv = (tier, title) => chip(LABEL[tier] || tier, { tone: TONE[tier] || 'muted', title: title || '' });
  const eqs = (key) => { try { return arr(V().equipment(key)); } catch (e) { return []; } };
  const DOES = 'Criticality orders the work, Critical first, and sends late work on a Critical process to the Lead the same afternoon. It sets no times: who is told about an issue is its severity.';

  /* on an equipment page: one line, and one way in */
  function trail(key, o) {
    o = o || {}; const d = o.eqId ? derived(key, o.eqId) : null; const e = d ? eqs(key).find((x) => x.id === o.eqId) : null; if (!e) return '';
    const how = `${d.why.charAt(0).toUpperCase()}${d.why.slice(1)}.`;
    return `<div class="ct-trail ct-one" id="ct-trail" role="group" aria-label="Criticality"><span class="ct-st"><span class="ct-k">Criticality of ${esc(e.tag)}</span><span class="ct-v">${lv(d.tier)} <span class="ct-why">${esc(how)}</span></span></span><span class="ct-go">${btn('Change', { act: 'ct:why', data: { plant: key, eq: e.id }, small: true, kind: 'ghost', title: 'Change the criticality of its process, or set this one by hand' })}</span></div>`;
  }
  W.V7CRIT.trail = trail;
  W.V7CRIT.sheetNote = () => `<p class="la-n">${esc(DOES)}</p>`;

  /* a plant's Alerts & Tasks page: the criticality of each process */
  let OPEN = false;
  function plantCard(key) {
    const us = ups(key); if (!us.length) return '';
    const own = us.filter((u) => (upTier(key, u.id) || {}).own).length; const n = { A: 0, B: 0, C: 0 }; us.forEach((u) => { const t = upTier(key, u.id); if (t) n[t.tier]++; });
    const rows = us.map((u) => { const t = upTier(key, u.id); return `<li><span class="ct-ut"><b>${esc(u.tag)}</b> ${esc(u.name)}</span><button type="button" class="ct-chipb" data-act="ct:up-open" data-plant="${esc(key)}" data-up="${esc(u.id)}" title="Click to change it">${lv(t.tier)}</button>${t.own ? chip('Changed here', { tone: 'warn' }) : ''}</li>`; }).join('');
    return `<details class="card p7-fold ct-card" id="ct-card"${OPEN ? ' open' : ''}><summary class="p7-fold-s"><span class="p7-fold-m"><span class="p7-fold-t">Criticality of the processes</span><span class="p7-fold-d">${n.A} Critical · ${n.B} Essential · ${n.C} Standard. ${own ? `${own} changed for this plant` : 'As the library'}. Open to change one.</span></span></summary><div class="ct-body"><p class="ct-lead">${esc(DOES)} Equipment takes the criticality of the process it takes part in.</p><ul class="ct-upl">${rows}</ul></div></details>`;
  }
  let UE = null;
  const upModal = (key, u, t, note) => U.modal({ title: `Criticality of ${u.tag}`, body: U.field({ label: 'How much the plant depends on this process', hint: `Its library type, ${u.typeName}, is ${LABEL[t.lib]}.`, html: `<select id="ct-up">${TIERS.map((x) => `<option value="${x}"${x === t.tier ? ' selected' : ''}>${LABEL[x]}: ${WHAT[x].charAt(0).toLowerCase()}${WHAT[x].slice(1)}${x === t.lib ? ' (as the library)' : ''}</option>`).join('')}</select>` }) + `<p class="la-n">${esc(DOES)} Every piece of equipment in this process follows it, unless one was set by hand.</p>` + U.field({ label: 'Why this plant differs from the library', hint: 'Needed when it is not as the library. It is listed with the plant\'s other differences.', html: `<textarea id="ct-up-why" rows="2" aria-label="Why this plant differs from the library">${esc((ownUps(key).find((x) => x.upId === u.id) || {}).note || '')}</textarea>` }) + (note || ''),
    foot: btn('Cancel', { act: 'ui:close', data: { what: 'modal' }, kind: 'ghost' }) + btn('Save', { act: 'ct:up-save', kind: 'primary' }) });
  U.on('ct:up-open', (el) => { const key = el.getAttribute('data-plant'); const upId = el.getAttribute('data-up'); const u = ups(key).find((x) => x.id === upId); const t = upTier(key, upId); if (!u || !t) return false; UE = { key, upId }; upModal(key, u, t); return false; });
  U.on('ct:up-save', () => { if (!UE) return false; const e = document.getElementById('ct-up'); const w = document.getElementById('ct-up-why'); const r = setUpTier(UE.key, UE.upId, e ? e.value : null, w ? w.value : '');
    if (!r.ok) { const u = ups(UE.key).find((x) => x.id === UE.upId); const t = upTier(UE.key, UE.upId); if (u && t) upModal(UE.key, u, { ...t, tier: e ? e.value : t.tier }, U.note(esc(r.error), 'bad')); return false; }
    UE = null; U.closeModal(true); U.toast('Saved. Its equipment follows.'); return undefined; });
  /* from a piece of equipment: change its process, or set this one by hand */
  U.on('ct:why', (el) => { const key = el.getAttribute('data-plant'); const eqId = el.getAttribute('data-eq'); const d = derived(key, eqId); const e = eqs(key).find((x) => x.id === eqId); if (!d || !e) return false;
    const hand = btn('Set this one by hand', { act: 'obj:tier', data: { plant: key, eq: eqId }, kind: 'ghost', small: true, title: 'Give this equipment a criticality of its own, with a reason. It is listed under Deviations' });
    if (d.from !== 'worked') { U.modal({ title: `Criticality of ${e.tag}: ${LABEL[d.tier]}`, body: `<p class="la-n">${d.from === 'hand' ? 'This one was set by hand at this plant. Open the sheet to change it or to go back.' : `${esc(e.tag)} is in no process, so it keeps the criticality of its type, ${esc(e.typeName)}. Place it in a process and it follows that process.`}</p><p class="la-n">${esc(DOES)}</p>`, foot: btn('Close', { act: 'ui:close', data: { what: 'modal' }, kind: 'ghost' }) + btn(d.from === 'hand' ? 'Open the sheet' : 'Set it by hand', { act: 'obj:tier', data: { plant: key, eq: eqId }, kind: 'primary' }) }); return false; }
    UE = { key, upId: d.up.id }; upModal(key, d.up, upTier(key, d.up.id), `<p class="la-n">${esc(e.tag)} follows ${esc(d.up.tag)}. ${hand}</p>`); return false; });

  document.addEventListener('toggle', (ev) => { const d = ev.target; if (d && d.id === 'ct-card') OPEN = d.open; }, true);
  if (U.afterRender) U.afterRender((main, path) => {
    try {
      if (!main) return; const p = String(path || location.hash).replace(/^#?\/?/, '').split('?')[0]; let m;
      if ((m = /^p\/([^/]+)\/library$/.exec(p))) { if (main.querySelector('#ct-card')) return; const body = main.querySelector('.pg-main'); const html = plantCard(decodeURIComponent(m[1])); if (body && html) body.insertAdjacentHTML('afterbegin', html); return; }
      /* an equipment page says its criticality once, in the chip in its header (object7.js) */
    } catch (e) { /* the page still shows without it */ }
  });
})();
