/* v7/11 · causes711.js — root causes, as a tab of the Library.
   A diagnostic flow asks its questions until an answer lands on a root cause, and a root cause has a fix flow. Until now the root
   causes could only be met inside a flow. This tab lists every one of them in one place, taken from the diagnostic flows and the
   problems of the workbook:
     · what the root cause is, the part of the equipment it sits on, and the types it applies to
     · where it is reached from: the diagnostic and the answer that lands on it, or the problem a person can pick it under
     · the fix flow it starts, opened as a quick view, or a flag where it has none
   A root cause can be added here and tied to a fix flow, and the fix flow of any root cause can be changed. A new one is tied to a
   problem so that a person can pick it on that problem's issues; a diagnostic's own questions reach it once that diagnostic is
   edited to point an answer at it. What is added is kept with the library (V7.S.lib.rc) and put back at boot and on a reset.
   window.V7CAUSES = { rows(), add(x), remove(id), setFix(id, flowId | null), count(), html(q), view(id) } */
(function () {
  'use strict';
  const W = window; const V = () => W.V7; const C = () => W.CTL; const arr = (x) => (Array.isArray(x) ? x : []);
  const lib = () => (C() && C().S && C().S.lib) || { causes: [], flows: [] };
  const flows = () => arr(lib().flows); const flowById = (id) => (id ? flows().find((f) => f.id === id) || null : null);
  const isDiag = (f) => !!f && f.kind === 'diagnostic'; const isFix = (f) => !!f && f.kind !== 'diagnostic' && f.use === 'fix' && f.status !== 'draft' && !!f.name;
  const typeByName = (n) => (W.CATALOGUE_BY_TYPE || {})[n] || null;
  function store() { const L = V().S.lib; if (!L.rc || typeof L.rc !== 'object') L.rc = {}; if (!Array.isArray(L.rc.added)) L.rc.added = []; if (!L.rc.fix || typeof L.rc.fix !== 'object') L.rc.fix = {}; return L.rc; }
  const peek = () => { try { return (V().S.lib && V().S.lib.rc) || { added: [], fix: {} }; } catch (e) { return { added: [], fix: {} }; } };
  const SHIPPED = {}; arr((W.SEED || {}).causes).forEach((c) => { SHIPPED[c.id] = c.fix || null; });
  /* the library as shipped, with what was added here on top */
  const MINE = new Set();   /* ids this file put on a problem: taken off again when the root cause is no longer kept */
  function sync() {
    const cs = arr(lib().causes); const st = peek(); const kept = new Set(arr(st.added).map((a) => a.id));
    for (let i = cs.length - 1; i >= 0; i--) if (cs[i].added && !kept.has(cs[i].id)) cs.splice(i, 1);
    arr(W.ISSUES).forEach((it) => { if (Array.isArray(it.causes)) it.causes = it.causes.filter((id) => !MINE.has(id) || kept.has(id)); });
    arr(st.added).forEach((a) => {
      if (!cs.some((c) => c.id === a.id)) cs.push({ id: a.id, name: a.name, types: arr(a.types).slice(), fix: a.fix || null, ...(a.part ? { part: a.part } : {}), ...(a.issue ? { issue: a.issue } : {}), added: true });
      const it = a.issue ? arr(W.ISSUES).find((i) => i.id === a.issue) : null; if (it) { it.causes = arr(it.causes); if (!it.causes.includes(a.id)) it.causes.push(a.id); MINE.add(a.id); }
    });
    cs.forEach((c) => { if (c.added) return; c.fix = c.id in (st.fix || {}) ? st.fix[c.id] : (c.id in SHIPPED ? SHIPPED[c.id] : c.fix || null); });
    arr(st.added).forEach((a) => { const c = cs.find((x) => x.id === a.id); if (c) c.fix = a.fix || null; });
  }
  (function hook() { const v = V(); if (!v) return; ['boot', 'reset'].forEach((fn) => { const f0 = v[fn]; if (typeof f0 !== 'function') return; v[fn] = function () { const r = f0.apply(this, arguments); try { sync(); } catch (e) { /* the library stays as shipped */ } return r; }; }); }());

  /* where each root cause is reached from: [{ flow, n (question number), q (its text), a (the answer) }] */
  function reach() {
    const by = {};
    flows().filter(isDiag).forEach((f) => arr(f.steps).forEach((st, i) => Object.entries(st.answers || {}).forEach(([ans, x]) => { if (x && x.t === 'cause' && x.id) (by[x.id] = by[x.id] || []).push({ flow: f, n: i + 1, q: st.text || '', a: ans }); })));
    return by;
  }
  function rows() {
    try { sync(); } catch (e) { /* as shipped */ }
    const by = reach();
    return arr(lib().causes).map((c) => {
      const fix = flowById(c.fix); const it = c.issue ? arr(W.ISSUES).find((i) => i.id === c.issue) || null : null; const from = by[c.id] || [];
      const pf = it && it.flow ? flowById(it.flow) : null;
      const diags = []; from.forEach((r) => { if (!diags.some((d) => d.id === r.flow.id)) diags.push(r.flow); }); if (pf && !diags.some((d) => d.id === pf.id)) diags.push(pf);
      const types = arr(c.types).filter((t) => typeByName(t));
      return { id: c.id, name: c.name, part: c.part || '', types, fix, fixId: c.fix || null, from, diags, problem: it ? { id: it.id, name: it.name } : null,
        source: c.added ? 'Added here' : c.source || c.issue ? 'Workbook' : 'Library', added: !!c.added, sensorFault: !!c.sensorFault, noFault: !!c.noFault, any: !!c.anyType || !!c.plant,
        fixChanged: !c.added && c.id in (peek().fix || {}) };
    });
  }
  const count = () => arr(lib().causes).length;
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'cause';
  function done(text) { try { V().log(null, text, 'library'); if (V().touch) V().touch(); if (V().persist) V().persist(); } catch (e) { /* not saved */ } }
  function add(x) {
    const o = x || {}; const name = String(o.name || '').trim(); if (name.length < 4) return { ok: false, error: 'Say what the root cause is, in a few words.' };
    if (arr(lib().causes).some((c) => c.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: 'The library already has a root cause with this name.' };
    const it = o.issue ? arr(W.ISSUES).find((i) => i.id === o.issue) : null; const cat = o.code ? (W.CATALOGUE_BY_CODE || {})[o.code] : null;
    const types = cat ? [cat.type] : it ? arr(it.homeTypes).filter((t) => typeByName(t)) : []; if (!types.length) return { ok: false, error: 'Say where it applies: choose a type, or the problem it explains.' };
    const fix = o.fix ? flowById(o.fix) : null; if (o.fix && !isFix(fix)) return { ok: false, error: 'Choose its fix from the fix flows.' };
    let id = 'c_add_' + slug(name); for (let k = 2; arr(lib().causes).some((c) => c.id === id); k++) id = 'c_add_' + slug(name) + '_' + k;
    store().added.push({ id, name, types, fix: fix ? fix.id : null, part: String(o.part || '').trim(), issue: it ? it.id : null });
    sync(); done(`Root cause added to the library: ${name}${fix ? `, fixed by ${fix.name}` : ', with no fix flow yet'}${it ? `. A person can pick it on “${it.name}”` : ''}`);
    return { ok: true, id };
  }
  function remove(id) {
    const st = store(); const i = st.added.findIndex((a) => a.id === id); if (i < 0) return { ok: false, error: 'Only a root cause added here can be removed.' };
    const a = st.added[i]; st.added.splice(i, 1); const cs = arr(lib().causes); const k = cs.findIndex((c) => c.id === id); if (k >= 0) cs.splice(k, 1);
    const it = a.issue ? arr(W.ISSUES).find((q) => q.id === a.issue) : null; if (it && Array.isArray(it.causes)) it.causes = it.causes.filter((q) => q !== id);
    done(`Root cause removed from the library: ${a.name}`); return { ok: true };
  }
  function setFix(id, flowId) {
    const c = arr(lib().causes).find((x) => x.id === id); if (!c) return { ok: false, error: 'No such root cause.' };
    const f = flowId ? flowById(flowId) : null; if (flowId && !isFix(f)) return { ok: false, error: 'Choose its fix from the fix flows.' };
    const st = store(); const a = st.added.find((q) => q.id === id);
    if (a) a.fix = f ? f.id : null; else if ((f ? f.id : null) === (SHIPPED[id] || null)) delete st.fix[id]; else st.fix[id] = f ? f.id : null;
    sync(); done(`${c.name}: ${f ? `its fix is now ${f.name}` : 'it has no fix flow now'}. Every plant that follows the library has it`); return { ok: true };
  }
  W.V7CAUSES = { rows, add, remove, setFix, count, sync, html: () => '', view: () => {} };

  /* ── on the Library page ───────────────────────────────────────────────────────────────────────────────── */
  const U = W.V7UI; if (!U || !U.on || typeof document === 'undefined') return;
  const esc = U.esc; const btn = U.btn; const chip = U.chip; const enc = encodeURIComponent; const plural = (n, w) => `${n} ${n === 1 ? w : w + 's'}`;
  const ST = { q: '', show: 'all', open: {} };
  const flowBtn = (f, from) => `<button type="button" class="lf-n lf-view" data-act="lf:view" data-id="${esc(f.id)}"${from ? ` data-from="${esc(from)}"` : ''} title="See its ${isDiag(f) ? 'questions' : 'steps'} here">${esc(f.name)}</button>`;
  const fixCell = (r) => (r.fix ? `<span class="lf">${flowBtn(r.fix)}<span class="lf-c">${plural(arr(r.fix.steps).length, 'step')}</span></span>` : r.sensorFault ? '<span class="muted">The calibration of the reading</span>' : r.noFault ? '<span class="muted">None needed</span>' : '<span class="lf-flag">No fix flow yet</span>');
  const needsFix = (r) => !r.fix && !r.sensorFault && !r.noFault;
  const SHOW = [['all', 'All'], ['nofix', 'No fix flow'], ['loose', 'Not in a diagnostic'], ['added', 'Added here']];
  const showOk = (r, id) => (id === 'nofix' ? needsFix(r) : id === 'loose' ? !r.diags.length : id === 'added' ? r.added : true);
  const hay = (r) => [r.name, r.part, r.types.join(' '), r.diags.map((d) => d.name).join(' '), r.fix ? r.fix.name : '', r.problem ? r.problem.name : ''].join(' ').toLowerCase();
  function row(r) {
    const tn = r.types.length; const where = r.any ? 'Any equipment' : tn ? esc(r.types[0]) + (tn > 1 ? ` <span class="muted">and ${tn - 1} more</span>` : '') : '<span class="muted">No type in this library</span>';
    return `<li class="rc-row"><button type="button" class="rc-n" data-act="rc:view" data-id="${esc(r.id)}" title="Quick view"><b>${esc(r.name)}</b>${r.part ? `<span class="rc-part">${esc(r.part)}</span>` : ''}</button>`
      + `<span class="rc-w">${where}</span><span class="rc-f">${fixCell(r)}</span>`
      + `<span class="rc-a">${r.added ? chip('Added here', { tone: 'info' }) : r.fixChanged ? chip('Fix changed', { tone: 'changed' }) : ''}${btn('Quick view', { act: 'rc:view', data: { id: r.id }, small: true, kind: 'ghost' })}</span></li>`;
  }
  const listHtml = (rs) => `<ul class="rc-list"><li class="rc-row rc-head" aria-hidden="true"><span>Root cause</span><span>Applies to</span><span>Fix flow</span><span></span></li>${rs.map(row).join('')}</ul>`;
  function html() {
    const all = rows(); const needle = ST.q.trim().toLowerCase(); const counts = {}; SHOW.forEach(([id]) => { counts[id] = all.filter((r) => showOk(r, id)).length; });
    const shown = all.filter((r) => showOk(r, ST.show) && (needle.length < 2 || hay(r).includes(needle)));
    const tools = `<div class="lib-tools rc-tools"><input type="search" id="rcSearch" placeholder="Search a root cause, a part, a type or a flow" aria-label="Search the root causes" value="${esc(ST.q)}" data-act="rc:search" data-live autocomplete="off">`
      + U.filters(SHOW.map(([id, label]) => ({ label, act: 'rc:show', data: { show: id }, on: id === ST.show, count: counts[id] }))) + btn('Add a root cause', { act: 'rc:new', kind: 'primary' }) + '</div>';
    let body;
    if (!shown.length) body = U.empty(needle.length >= 2 ? `No root cause matches “${ST.q.trim()}”.` : 'No root cause here with this filter.', btn('Show every root cause', { act: 'rc:clear' }));
    else if (needle.length >= 2 || ST.show !== 'all') body = `<p class="rc-count">${plural(shown.length, 'root cause')}</p>` + listHtml(shown);
    else {
      /* by the diagnostic that leads to them: one fold each, shut until opened */
      const groups = []; const g = (key, f) => { let x = groups.find((y) => y.key === key); if (!x) groups.push(x = { key, f, rows: [] }); return x; };
      shown.forEach((r) => { if (!r.diags.length) g('@loose', null).rows.push(r); else r.diags.forEach((f) => g(f.id, f).rows.push(r)); });
      groups.sort((a, b) => (a.f ? 0 : 1) - (b.f ? 0 : 1) || (a.f && b.f ? a.f.name.localeCompare(b.f.name) : 0));
      body = groups.map((x) => { const nf = x.rows.filter(needsFix).length;
        return `<details class="card p7-fold rc-fold" data-rc="${esc(x.key)}"${ST.open[x.key] ? ' open' : ''}><summary class="p7-fold-s"><span class="p7-fold-m"><span class="p7-fold-t">${esc(x.f ? x.f.name : 'Not reached by any diagnostic')}</span><span class="p7-fold-d">${plural(x.rows.length, 'root cause')}${nf ? ` · ${nf} with no fix flow` : ''}${x.f ? '' : ' · a person picks these by hand, or they wait for a diagnostic'}</span></span></summary>`
          + `<div class="rc-body">${x.f ? `<p class="rc-dia">The diagnostic: ${flowBtn(x.f)} <span class="muted">${plural(arr(x.f.steps).length, 'question')}</span></p>` : ''}${listHtml(x.rows)}</div></details>`; }).join('');
    }
    const nd = new Set([].concat(...all.map((r) => r.diags.map((d) => d.id)))).size;
    return `<p class="lib-howto">${plural(all.length, 'root cause')}, taken from ${plural(nd, 'diagnostic flow')}. Each says where it is reached from and the fix it starts. Open one for a quick view; a flow opens beside it.</p>${tools}<div class="rc-wrap">${body}</div>`;
  }
  W.V7CAUSES.html = html;
  document.addEventListener('toggle', (ev) => { const d = ev.target; if (d && d.classList && d.classList.contains('rc-fold')) ST.open[d.getAttribute('data-rc')] = d.open; }, true);
  U.on('rc:search', (el) => { ST.q = String((el && el.value) || ''); });
  U.on('rc:show', (el) => { ST.show = el.getAttribute('data-show') || 'all'; });
  U.on('rc:clear', () => { ST.q = ''; ST.show = 'all'; });

  /* ── the quick view of one root cause ── */
  function view(id) {
    const r = rows().find((x) => x.id === id); if (!r) { U.toast('That root cause is not in the library any more.'); return; }
    const types = r.any ? '<span class="muted">Any equipment</span>' : r.types.length ? r.types.map((t) => `<a class="rc-type" href="#/library/${enc(typeByName(t).code)}">${esc(t)}</a>`).join('') : '<span class="muted">No type in this library carries it</span>';
    const from = r.from.length ? `<ul class="rc-from">${r.from.map((x) => `<li>${flowBtn(x.flow)}<span class="rc-path">Question ${x.n}: ${esc(x.q)} <b>${esc(x.a)}</b></span></li>`).join('')}</ul>` : '';
    const byHand = r.problem ? `<p class="rc-hand">${r.from.length ? 'Also picked' : 'Picked'} by hand on issues of the problem “${esc(r.problem.name)}”.</p>` : '';
    const none = !r.from.length && !r.problem ? '<p class="rc-hand">No diagnostic lands on it and no problem lists it yet, so nobody is offered it.</p>' : '';
    const steps = r.fix ? `<ol class="fl-steps rc-steps">${arr(r.fix.steps).map((s, i) => `<li class="fl-s"><span class="fl-n">${i + 1}</span><div>${esc(s.text || '')}</div></li>`).join('')}</ol>` : '';
    const opts = flows().filter(isFix).sort((a, b) => a.name.localeCompare(b.name));
    U.openSheet({ title: r.name, sub: `Root cause · ${r.source}${r.part ? ' · ' + r.part : ''}`,
      body: `<div class="rc-qv"><h3 class="rc-h">Applies to</h3><div class="rc-types">${types}</div>`
        + `<h3 class="rc-h">Reached from</h3>${from}${byHand}${none}`
        + `<h3 class="rc-h">Fix flow</h3>${r.fix ? `<p class="rc-fixn">${flowBtn(r.fix)} <span class="muted">${plural(arr(r.fix.steps).length, 'step')}</span></p>${steps}` : `<p class="rc-hand">${r.sensorFault ? 'A reading that looks wrong: the fix is the calibration of that reading.' : r.noFault ? 'Nothing was wrong, so there is nothing to fix.' : 'None yet. A person who lands here is told to describe what they did.'}</p>`}`
        + (r.sensorFault || r.noFault ? '' : `<div class="rc-set"><label class="rc-set-l" for="rc-fix-sel">${r.fix ? 'Change its fix flow' : 'Choose its fix flow'}</label><div class="rc-set-r"><select id="rc-fix-sel"><option value="">No fix flow</option>${opts.map((f) => `<option value="${esc(f.id)}"${r.fixId === f.id ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select>${btn('Save', { act: 'rc:fix-save', data: { id: r.id }, small: true, kind: 'secondary' })}${btn('Write a new fix flow', { act: 'rc:fix-new', data: { id: r.id }, small: true, kind: 'ghost' })}</div><p class="o-hint">It applies at once: every plant that follows the library gets the new fix. Work already started keeps the flow it began with.</p></div>`)
        + '</div>',
      foot: (r.added ? btn('Remove', { act: 'rc:remove', data: { id: r.id }, kind: 'ghost' }) : '') + btn('Close', { act: 'ui:close', data: { what: 'sheet' }, kind: 'ghost' }) });
  }
  W.V7CAUSES.view = view;
  U.on('rc:view', (el) => { view(el.getAttribute('data-id')); return false; });
  U.on('rc:fix-save', (el) => { const id = el.getAttribute('data-id'); const sel = document.getElementById('rc-fix-sel'); const r = setFix(id, sel ? sel.value || null : null); if (!r.ok) { U.toast(r.error); return false; } U.closeSheet(true); U.toast('Saved. Every plant that follows the library has it.'); return undefined; });
  U.on('rc:fix-new', (el) => {
    const id = el.getAttribute('data-id'); const r = rows().find((x) => x.id === id); const LF = W.V7LIBFLOW; if (!r || !LF || !LF.newFlow) { U.toast('The flow editor is not loaded.'); return false; }
    U.closeSheet(true); LF.returning((fid) => { if (fid) { const x = setFix(id, fid); U.toast(x.ok ? 'Saved, and chosen as its fix.' : x.error); U.render(); } view(id); });
    LF.newFlow('fix', r.types.slice(0, 6), null); return false;
  });
  U.on('rc:remove', (el) => { const r = remove(el.getAttribute('data-id')); if (!r.ok) { U.toast(r.error); return false; } U.closeSheet(true); U.toast('Removed. It was added here.'); return undefined; });

  /* ── adding one ── */
  let ED = null;
  function drawNew() {
    const E = ED; const fx = flows().filter(isFix).sort((a, b) => a.name.localeCompare(b.name)); const f = flowById(E.fix);
    const types = arr(safe(() => V().libTypes(), [])); const tOpt = (lb) => types.filter((t) => t.library === lb).map((t) => `<option value="${esc(t.code)}"${E.code === t.code ? ' selected' : ''}>${esc(t.typeName)}</option>`).join('');
    const probs = arr(W.ISSUES).slice().sort((a, b) => a.name.localeCompare(b.name));
    const prev = f ? `<div class="rc-prev"><p class="rc-fixn">${flowBtn(f)} <span class="muted">${plural(arr(f.steps).length, 'step')}</span></p><ol class="fl-steps rc-steps">${arr(f.steps).slice(0, 6).map((s, i) => `<li class="fl-s"><span class="fl-n">${i + 1}</span><div>${esc(s.text || '')}</div></li>`).join('')}</ol>${arr(f.steps).length > 6 ? `<p class="muted small">and ${arr(f.steps).length - 6} more</p>` : ''}</div>` : '<p class="field-h">With no fix flow, a person who lands on it is asked to describe what they did.</p>';
    U.modal({ title: 'Add a root cause', sub: 'It joins the library: every plant that follows the library gets it', wide: true,
      body: U.field({ label: 'Root cause', hint: 'What was wrong, as a person would say it once found. For example: Suction strainer choked with rags.', html: `<input type="text" id="rc-name" value="${esc(E.name)}" maxlength="160" autocomplete="off">` })
        + `<div class="la-2">${U.field({ label: 'Part of the equipment', hint: 'Optional. For example: Impeller, Diffuser grid.', html: `<input type="text" id="rc-part" value="${esc(E.part)}" maxlength="80" autocomplete="off">` })}`
        + `${U.field({ label: 'Where it applies', html: `<select id="rc-code" data-act="rc:new-set"><option value="">The types of its problem</option><optgroup label="Unit processes">${tOpt('process')}</optgroup><optgroup label="Equipment">${tOpt('equipment')}</optgroup></select>` })}</div>`
        + U.field({ label: 'Problem it explains', hint: 'Optional. A person working an issue of this problem can then pick this root cause. To make a diagnostic\'s questions lead to it, edit that diagnostic and point an answer at it.', html: `<select id="rc-issue" data-act="rc:new-set"><option value="">None yet</option>${probs.map((p) => `<option value="${esc(p.id)}"${E.issue === p.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>` })
        + U.field({ label: 'Fix flow', hint: 'The steps a person follows once this root cause is found.', html: `<div class="rc-set-r"><select id="rc-fix" data-act="rc:new-set"><option value="">No fix flow yet</option>${fx.map((x) => `<option value="${esc(x.id)}"${E.fix === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>${btn('Write a new fix flow', { act: 'rc:new-flow', small: true, kind: 'secondary' })}</div>` })
        + prev + (E.err ? U.note(E.err, 'bad') : ''),
      foot: btn('Cancel', { act: 'ui:close', data: { what: 'modal' }, kind: 'ghost' }) + btn('Add to the library', { act: 'rc:save', kind: 'primary' }) });
  }
  function safe(fn, d) { try { const r = fn(); return r == null ? d : r; } catch (e) { return d; } }
  function readNew() { if (!ED) return; const g = (id) => { const e = document.getElementById(id); return e ? e.value : null; }; const n = g('rc-name'); if (n != null) ED.name = n; const p = g('rc-part'); if (p != null) ED.part = p; const c = g('rc-code'); if (c != null) ED.code = c; const i = g('rc-issue'); if (i != null) ED.issue = i; const f = g('rc-fix'); if (f != null) ED.fix = f; }
  U.on('rc:new', () => { ED = { name: '', part: '', code: '', issue: '', fix: '', err: '' }; drawNew(); return false; });
  U.on('rc:new-set', () => { readNew(); if (ED) { ED.err = ''; drawNew(); } return false; });
  U.on('rc:new-flow', () => {
    readNew(); const LF = W.V7LIBFLOW; if (!ED || !LF || !LF.newFlow) { U.toast('The flow editor is not loaded.'); return false; }
    const cat = ED.code ? (W.CATALOGUE_BY_CODE || {})[ED.code] : null; const it = ED.issue ? arr(W.ISSUES).find((i) => i.id === ED.issue) : null; const keep = ED;
    U.closeModal(true); LF.returning((fid) => { ED = keep; if (fid) ED.fix = fid; drawNew(); });
    LF.newFlow('fix', cat ? [cat.type] : it ? arr(it.homeTypes).filter((t) => typeByName(t)) : [], null); return false;
  });
  U.on('rc:save', () => { readNew(); if (!ED) return false; const r = add(ED); if (!r.ok) { ED.err = r.error; drawNew(); return false; } const name = ED.name.trim(); ED = null; ST.show = 'added'; U.closeModal(true); U.toast(`Added: ${name}.`); return undefined; });
}());
