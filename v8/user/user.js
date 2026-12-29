/* v8 · user/user.js: what a plant's people see on the phone, drawn from what the configuration console set up.
   v8: the action comes first on an issue; a row says what, where and one state, with one pill; starting an issue asks the
   library's own questions one at a time; home differs by role (Operator, Lead, Senior Lead, Client viewer); search and language
   are reached from the first screen of a tab; the assistant is one row on Overview; routine work follows the day.
   After the second review: the role that started an issue, handed it over, asked for help or sent it back is kept, and each screen
   is worded for the person reading it; a sample issue and the readings shown at its place agree while it is open.
   Nothing here is typed in by hand for a screen: the stages, the processes, the equipment and its criticality, the tasks and
   their flows, the limits an alert fires on, who is told and when, and the root causes with their fix flows are all read from
   the same saved state the console writes (same browser, same origin). Accept a task in the console and it appears here; change
   a limit, a timeline or the flow a task follows and these screens change with it.
   What a person does on these screens (ticking a step, picking a cause, asking the assistant) is kept on this page only. It is
   never written back. While a plant is still being set up nothing is sent to anyone, so due times, the firing reading and who is
   on an issue are sample values, and the page says so.
   29 Nov: one plant at a time, any of the plants a person is assigned to (a selector, only for people with more than one);
   a unit process is called a process on these screens and "stage" means one of the six stages; every list has filter chips;
   search runs from two characters and in four languages (find.js); the assistant says what is most pressing and answers
   questions about the plant (assist.js).
   window.USER = { build(key), vmOf(key), plants(), mount(el, state, opts), presets(vm), state(o) } */
(function () {
  'use strict';
  const W = window; const DEFAULT = 'digitalpaani';
  const V = () => W.V7; const C = () => W.CTL; const F = () => W.US_FIND; const A = () => W.US_ASSIST; const WK = () => W.US_WATCH;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const safe = (fn, d) => { try { const r = fn(); return r == null ? d : r; } catch (e) { return d; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cap = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const TIER = { A: 'Critical', B: 'Essential', C: 'Standard' };
  const KIND = { routine: 'Routine check', work: 'Routine work', test: 'Manual testing', pm: 'Preventive maintenance', calibration: 'Calibration', condition: 'Condition-based' };
  const ROLE = { op: 'Operator', lead: 'Lead', senior: 'Senior Lead', client: 'Client viewer' };
  /* v8: "Not a real problem" asks why */
  const WHY = [['sensor', 'The sensor reads wrong'], ['fixed', 'It was already fixed'], ['planned', 'Planned work or shutdown'], ['other', 'Something else']];
  /* v7/11: three lines. An issue the app holds as 'emergency' is a Major issue from an alert marked Emergency: it is shown as Major with the mark */
  const BANDS = ['caution', 'minor', 'major'];
  const SEV_RANK = { emergency: 0, major: 1, minor: 2, caution: 3 };
  /* an issue with the Lead ('lead') is still open: it waits for the Lead to close it or send it back */
  const DONE = ['closed', 'false'];
  /* what a Client viewer can open, and the only taps that do anything for one */
  const CLIENT_SEES = ['home', 'issues', 'issue', 'lang'];
  const CLIENT_DOES = ['nav', 'go', 'back', 'issue', 'f', 'f-clear', 'more', 'setlang', 'plants', 'sheet-x', 'plant-go'];
  /* a diagnostic flow whose every question is "Is this the cause? ..." is only the list of causes read out */
  const readOut = (f) => arr(f && f.steps).length > 0 && f.steps.every((s) => /^\s*Is this the cause\?/i.test(String(s.text || '')));

  /* ── language ─────────────────────────────────────────────────────────────────────────────────────────── */
  const LANGS = safe(() => W.V7LANG.LANGS, null) || [{ id: 'en', name: 'English', own: 'English' }];
  const SHORT = { en: 'EN', hi: 'हि', mr: 'म', ta: 'த' };
  const IX = { hi: 0, mr: 1, ta: 2 };
  const globalLang = () => { const l = safe(() => W.V7LANG.cur(), 'en'); return LANGS.some((x) => x.id === l) ? l : 'en'; };
  const WHOW = { call: 'Phone call', whatsapp: 'WhatsApp', sms: 'SMS', alarm: 'Full-screen alarm', app: 'In the app', email: 'Email' };
  const word1 = (text, lang) => { const d = (W.US_WORDS || {})[text]; if (d && d[IX[lang]]) return d[IX[lang]]; const t = safe(() => W.V7LANG.t(text, lang), null); return t == null ? null : t; };
  /* v7/11: who is told comes from the User Center as a sentence in English. Here it is said as a list, built from words the app has */
  function whoWord(text, lang) {
    const UC = W.V7UC; if (!UC) return null; const t0 = String(text).toLowerCase(); const tr = (s) => word1(s, lang) || s;
    for (const cls of UC.CLASSES) for (const step of UC.STEPS) {
      if (UC.clause(cls, step).toLowerCase() !== t0) continue;
      const ts = UC.told(cls, step); if (!ts.length) return tr('Nobody is told');
      /* 28 Dec: a role may be told several ways at once, so the list is by way: who gets a call, who a WhatsApp, who the alarm */
      const by = {}; ts.forEach((t) => { (by[t.how] = by[t.how] || []).push(tr(t.name)); });
      let s = ['call', 'whatsapp', 'sms', 'alarm', 'app', 'email'].filter((h) => by[h]).map((h) => `${by[h].join(', ')}: ${tr(WHOW[h])}`).join(' \u00b7 ');
      if (step === 'now') { const f = UC.flags(cls); if (f.hooter) s += ' \u00b7 ' + tr('Plant hooter'); if (f.digest && by.email) s += ' \u00b7 ' + tr('Morning email'); }
      return s;
    }
    return null;
  }
  /* a name: as written; then with the capitals an older list used; then, for "Pump, centrifugal", part by part */
  function word(text, lang) {
    if (lang === 'en') return text; let t = word1(text, lang); if (t != null) return t;
    const s = String(text); const alt = [s.replace(/\b([a-z])/g, (m) => m.toUpperCase()), s.charAt(0).toLowerCase() + s.slice(1), s.charAt(0).toUpperCase() + s.slice(1)];
    for (const a of alt) { if (a !== s) { t = word1(a, lang); if (t != null) return t; } }
    t = whoWord(s, lang); if (t != null) return t;
    if (s.indexOf(', ') > 0) { const ps = s.split(', ').map((p) => word(p, lang)); if (ps.every((p) => p != null)) return ps.join(', '); }
    return null;
  }
  /* what an alert across several readings read, said in words from its own parts: one short line for each part, never a sensor code.
     English always has the words. Another language has them only when every word of a line is held; if not this gives null, and
     the screen says "Several readings together" */
  const AND = { en: 'and', hi: 'और', mr: 'आणि', ta: 'மற்றும்' };
  function saidOf(x, lang) {
    const ps = arr(x && x.parts); if (!ps.length || !AND[lang]) return null; const en = lang === 'en';
    const name = (s) => (en ? String(s) : word(String(s), lang)); const low = (s) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
    const fmt = (p) => safe(() => V().fmtVal(p.limit, p.unit, ''), `${p.limit}${p.unit ? ' ' + p.unit : ''}`);
    const lines = (x.anyPart ? ps.slice(0, 1) : ps).map((p) => {
      const many = p.all && p.n > 1; let key; const vars = {};
      if (p.status && many && arr(p.kinds).length >= 1 && p.kinds.length <= 2) { key = p.below ? 'Every {thing} reads OFF' : 'Every {thing} reads ON'; const ks = p.kinds.map((k) => (en ? low(k) : word(k, lang))); vars.thing = ks.some((k) => k == null) ? null : ks.join(` ${AND[lang]} `); }
      else if (p.status) { key = many ? (p.below ? 'Every {reading} reading is OFF' : 'Every {reading} reading is ON') : (p.below ? '{reading} is OFF' : '{reading} is ON'); vars.reading = name(p.reading); }
      else { key = many ? (p.below ? 'Every {reading} reading is below {v}' : 'Every {reading} reading is above {v}') : (p.below ? '{reading} is below {v}' : '{reading} is above {v}'); vars.reading = name(p.reading); vars.v = fmt(p); }
      let t = en ? key : word1(key, lang); if (t == null || Object.keys(vars).some((k) => vars[k] == null)) return null;
      Object.keys(vars).forEach((k) => { t = t.split('{' + k + '}').join(vars[k]); }); return t; });
    return lines.some((t) => t == null) ? null : lines;
  }
  function speaker(lang) {
    const U = (W.US_UNITS || {})[lang] || (W.US_UNITS || {}).en; const o = { lang, miss: 0 };
    /* the screen's own words: always translated; {name} is filled with ready HTML */
    const ONE = { steps: 'step', processes: 'process', jobs: 'job', places: 'place', issues: 'issue', tasks: 'task', readings: 'reading', causes: 'cause', plants: 'plant', videos: 'video' };
    /* English counts equipment in pieces: 1 piece of equipment, 66 pieces of equipment */
    o.T = (text, vars) => { let s = word(text, lang); if (s == null) s = text; s = esc(s); if (lang === 'en' && vars && text === '{n} equipment') s = +vars.n === 1 ? '{n} piece of equipment' : '{n} pieces of equipment'; if (lang === 'en' && vars && +vars.n === 1) s = s.replace(/\{n\} ([a-z]+)\b/, (m, w) => (ONE[w] ? '{n} ' + ONE[w] : m)); if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(vars[k]); }); return s; };
    /* a name or a sentence that comes from the set-up: shown in English and marked where no translation exists yet */
    o.N = (text) => { if (text == null || text === '') return ''; const s = word(String(text), lang); if (s == null) { if (lang === 'en') return esc(text); o.miss++; return `<span class="us-en" lang="en">${esc(text)}</span>`; } return esc(s); };
    /* the same, for a phrase that starts a line: its first letter is raised after it is translated */
    o.NC = (text) => { if (text == null || text === '') return ''; const s = word(String(text), lang); if (s == null) { if (lang === 'en') return esc(cap(text)); o.miss++; return `<span class="us-en" lang="en">${esc(cap(text))}</span>`; } return esc(cap(s)); };
    const unit = (n, u) => `${n} ${esc(U[u][n === 1 ? 0 : 1])}`;
    o.durMin = (m) => { m = Math.max(1, Math.round(m)); if (m < 60) return unit(m, 'min'); const h = m / 60; if (h >= 48 && Math.round(h) % 24 === 0) return unit(Math.round(h) / 24, 'day'); if (Math.round(h) === 24) return unit(1, 'day'); const hh = Math.floor(h); const mm = m - hh * 60; return unit(hh, 'hour') + (mm && hh < 6 ? ' ' + unit(mm, 'min') : ''); };
    o.dur = (h) => o.durMin(h * 60);
    /* 24 hours is said as a day and 7 days as a week. A whole number of 30 days is said in months, and 365 days or 12 months as a year */
    o.every = (ev, fallback) => { if (!ev || !U[ev.unit]) return o.N(fallback || ''); let n = +ev.n || 1; let u = ev.unit; if (u === 'hour' && n % 24 === 0) { n /= 24; u = 'day'; }
      if (u === 'day' && n % 365 === 0) { n /= 365; u = 'year'; } else if (u === 'day' && n % 30 === 0) { n /= 30; u = 'month'; } else if (u === 'day' && n % 7 === 0) { n /= 7; u = 'week'; }
      if (u === 'month' && n % 12 === 0) { n /= 12; u = 'year'; }
      return n === 1 ? esc(U.every1[u]) : esc(U.every).replace('{n}', n).replace('{u}', esc(U[u][1])); };
    return o;
  }

  /* ── what the console set up for one plant, read once ─────────────────────────────────────────────────── */
  function build(KEY) {
    const v = V(); const out = { ok: !!v, key: KEY };
    if (!v) return out;
    const plants = arr(safe(() => v.plants(), [])); const P = plants.find((p) => p.key === KEY) || { key: KEY, name: KEY, state: 'commissioning', type: 'STP' };
    out.plant = { key: KEY, name: P.name, state: safe(() => v.state(KEY), P.state), type: P.type || 'STP' };
    const st = safe(() => v.structure(KEY), null) || { ups: [], cgs: [], unplaced: [] };
    const eqs = arr(safe(() => v.equipment(KEY), [])); const eqBy = {}; eqs.forEach((e) => { eqBy[e.id] = e; });
    const sens = arr(safe(() => v.sensors(KEY), [])); const RD = W.READINGS || {};
    const flows = arr(safe(() => C().S.lib.flows, [])); const flowById = (id) => (id ? flows.find((f) => f.id === id) || null : null);
    const CR = W.V7CRIT; const SV = W.V7SEV;
    const tierOf = (id) => (eqBy[id] && eqBy[id].tier ? eqBy[id].tier : null);
    const ups = arr(st.ups); const home = {}; const upIds = new Set(ups.map((u) => u.id)); const stageOfUp = {};
    ups.forEach((u) => { if (!home[u.id]) home[u.id] = u.id; stageOfUp[u.id] = u.stage || '@none'; });
    ups.forEach((u) => arr(u.members).forEach((m) => { if (!home[m.eqId]) home[m.eqId] = u.id; }));
    /* the value a sample issue fired on is the value every screen shows for that sensor. A calculated value is kept under 'c:' and its id */
    const shown = {}; out.shownVal = (sid) => shown[sid] || null;
    const show = (sid, rec) => { shown[sid] = rec; arr(out.ups).concat(out.loose ? [out.loose] : []).forEach((u) => u.sensors.forEach((q) => { if (q.id === sid) q.v = rec.v; })); };
    const sensOf = (ids) => sens.filter((s) => ids.includes(s.eqId)).map((s) => ({ id: s.id, tag: s.tag, name: s.name, unit: s.unit || '', kind: s.kind, v: shown[s.id] ? shown[s.id].v : s.latest ? s.latest.v : null, eqId: s.eqId, eqTag: s.eqTag, onPipe: !!s.onPipe || !!s.nextPhase || (RD[s.name] || {}).where === 'connection' }));
    const runS = (id) => sens.find((x) => x.eqId === id && x.kind === 'status' && x.name === 'Run status' && x.latest) || null;
    const runOf = (id) => { const s = runS(id); return s ? (+s.latest.v ? 'on' : 'off') : null; };
    const eqRow = (id) => { const e = eqBy[id]; if (!e) return null; const up = home[id] || null; const rs = runS(id); return { id, tag: e.tag, name: e.name, typeName: e.typeName, tier: e.tier || null, run: runOf(id), runSid: rs ? rs.id : null, isUp: upIds.has(id), upId: up || '@loose', stage: up ? stageOfUp[up] : null, nSens: sens.filter((s) => s.eqId === id).length }; };
    out.ups = ups.map((u) => { const mem = [...new Set(arr(u.members).map((m) => m.eqId))].filter((id) => id !== u.id && eqBy[id]); const ids = [u.id].concat(mem);
      return { id: u.id, tag: u.tag, name: u.name, typeName: u.typeName, stage: stageOfUp[u.id], tier: safe(() => CR.upTier(KEY, u.id).tier, null) || tierOf(u.id), self: eqRow(u.id), eq: mem.map(eqRow).filter(Boolean), ids, sensors: sensOf(ids) }; });
    /* the six stages, in their order; only those this plant has */
    const SG = arr(W.V7_STAGES).filter((g) => g.key).map((g) => ({ key: g.key, label: g.label })).concat([{ key: '@none', label: 'No stage' }]);
    out.stages = SG.map((g) => ({ key: g.key, label: g.label, ups: out.ups.filter((u) => u.stage === g.key) })).filter((g) => g.ups.length);
    out.stageLabel = (key) => (SG.find((g) => g.key === key) || { label: '' }).label;
    const placed = new Set([].concat(...out.ups.map((u) => u.ids))); const looseIds = eqs.filter((e) => !placed.has(e.id)).map((e) => e.id);
    out.loose = { id: '@loose', tag: '', name: '', typeName: '', stage: null, tier: null, self: null, eq: looseIds.map(eqRow), ids: looseIds, sensors: sensOf(looseIds) };
    out.upOf = (id) => (id === '@loose' ? out.loose : out.ups.find((u) => u.id === id) || null);
    out.homeOf = (eqId) => home[eqId] || (looseIds.includes(eqId) ? '@loose' : null);
    out.eqs = eqs.map((e) => eqRow(e.id)); out.eqById = (id) => out.eqs.find((e) => e.id === id) || null;
    out.eq = eqRow; out.flowById = flowById; out.eqCount = eqs.length; out.sensCount = sens.length;
    /* 18 Dec: equipment such as a blower may take part in several processes. Every one of them is named, not only the first */
    out.upsOf = (eqId) => out.ups.filter((u) => u.id !== eqId && u.ids.includes(eqId));
    /* 18 Dec: the readings and calculated values picked for a role's home page in the console (home79.js) */
    out.homeFor = (role) => arr(safe(() => W.V7HOME.view(KEY, role), [])).filter((o) => !o.gone);
    out.homeSample = (role) => { const all = arr(safe(() => W.V7HOME.options(KEY), [])); const rs = all.filter((o) => o.k === 'r' && o.value != null);
      const pool = rs.filter((o) => o.state !== 'none').concat(rs.filter((o) => o.state === 'none' && o.kind !== 'status')).concat(rs.filter((o) => o.kind === 'status')); const seen = new Set(); const kinds = pool.filter((o) => { if (seen.has(o.name)) return false; seen.add(o.name); return true; });
      const cs = all.filter((o) => o.k === 'c' && o.value != null); return role === 'op' ? kinds.slice(0, 4) : role === 'lead' ? cs.slice(0, 2).concat(kinds.slice(0, 2)) : cs.slice(0, 3).concat(kinds.slice(0, 1)); };
    out.sensorsAt = (ids) => sensOf(ids); out.readingNames = [...new Set(sens.map((s) => s.name))];
    /* v8: no ladder of reminders. Routine work follows the day; what is left of the old shape says when a Lead hears of late work */
    out.crit = (tier) => ({ remind: 0, repeat: 0, lead: 24, senior: 48, tier });
    out.lateSpanH = (t) => { const h = t && t.every ? ({ hour: 1, day: 24, week: 168, month: 720, year: 8760 }[t.every.unit] || 24) * (+t.every.n || 1) : 24; return safe(() => v.lateSpanH(h), Math.min(168, Math.max(2, h * 0.2))); };
    /* the one rule, counted in hours from when the work was due: late after the span, twice late after twice the span and at least a day after it became late */
    out.twiceLateH = (t) => { const span = out.lateSpanH(t); return Math.max(2 * span, span + 24); };
    out.sev = (band) => (band === 'caution' ? null : safe(() => SV.plant(KEY, band), null) || { start: 8, fix: 24 });
    out.who = (band) => safe(() => SV.WHO[band], null) || { now: '', start: '', fix: '', twice: '' };
    out.unitOf = (reading) => (RD[reading] ? RD[reading].unit || '' : '');
    out.linkOf = (step) => { const x = step && step.link ? safe(() => C().linkTarget(step.link), null) : null; if (!x) return null; const f = flowById(x.flow); const steps = f ? arr(f.steps) : []; const issue = readOut(f) || x.kind === 'issue';
      return { name: x.name, issue, steps: issue ? steps.map((q) => Object.assign({}, q, { text: String(q.text || '').replace(/^\s*Is this the cause\?\s*/i, '') })) : steps }; };
    out.fmtVal = (val, unit, kind) => safe(() => v.fmtVal(val, unit, kind), `${val}${unit ? ' ' + unit : ''}`);

    /* tasks: every line the plant has accepted from the library; until one is accepted, the lines the library drafts for it */
    const lr = arr(safe(() => v.libraryReview(KEY), [])); const props = [].concat(...lr.map((r) => arr(r.proposals)));
    const tp = props.filter((p) => p.kind === 'task' && !p.blockedBy && p.decided !== 'rejected');
    const accT = tp.filter((p) => p.decided === 'accepted'); const use = accT.length ? accT : tp; const LF = W.V7LIBFLOW;
    const flowForTask = (p) => {
      if (p.eqId === 'plant' || p.pipeCal) { const prof = (W.PLANT_PROFILES || {})[out.plant.type] || (W.PLANT_PROFILES || {}).STP; const r = prof ? arr(prof.rounds).find((x) => x.name === p.name) : null; return flowById(r && r.flow); }
      const e = eqBy[p.eqId]; const code = e ? e.dbType || e.code : null; let f = code && LF ? safe(() => LF.flowOf('task', code, p.name), null) : null;
      if (!f && LF) { const u = ups.find((x) => x.id === p.eqId); if (u) f = safe(() => LF.flowOf('task', u.typeId, p.name), null); }
      return f ? flowById(f.id) || f : null;
    };
    const groups = new Map();
    use.forEach((p) => { const shared = p.eqId !== 'plant' && ['routine', 'work', 'test'].includes(p.workType); const k = shared ? `${p.typeName}|${p.name}` : p.pid; let g = groups.get(k);
      if (!g) { g = { name: p.name, wt: p.workType, every: p.every || null, everyText: p.everyText || '', basis: p.basis || 'calendar', eqIds: [], plantLevel: p.eqId === 'plant', p0: p }; groups.set(k, g); }
      if (p.eqId !== 'plant') g.eqIds.push(p.eqId); });
    let n = 0;
    out.tasks = [...groups.values()].map((g) => { const tiers = g.eqIds.map(tierOf).filter(Boolean).sort(); const upId = g.eqIds.length ? out.homeOf(g.eqIds[0]) : null;
      return { id: 't' + (n++), name: g.name, wt: KIND[g.wt] ? g.wt : 'pm', every: g.every, everyText: g.everyText, basis: g.basis, eqIds: g.eqIds, tags: g.eqIds.map((id) => (eqBy[id] ? eqBy[id].tag : '')).filter(Boolean), plantLevel: g.plantLevel, tier: tiers[0] || null, upId, stage: upId && stageOfUp[upId] ? stageOfUp[upId] : null, flow: flowForTask(g.p0), today: null }; });
    const hasTr = (f) => safe(() => W.V7LANG.flowState(f.id, 'hi') !== 'none', false);
    const score = (t) => { if (!t.flow) return -1; const s = arr(t.flow.steps); return (hasTr(t.flow) ? 8 : 0) + (s.some((x) => x.type === 'reading') ? 4 : 0) + (s.some((x) => x.photo) ? 2 : 0) + (s.some((x) => x.type === 'wait' || x.type === 'question') ? 1 : 0); };
    const demo = out.tasks.slice().sort((a, b) => score(b) - score(a))[0] || null;
    let late = out.tasks.filter((t) => t !== demo && t.flow && t.tier).sort((a, b) => (a.tier < b.tier ? -1 : a.tier > b.tier ? 1 : 0))[0] || null;
    const hash = (s) => { let h = 7; for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) >>> 0; return h; };
    const days = (ev) => (ev ? ({ hour: 1, day: 1, week: 7, month: 30, year: 365 }[ev.unit] || 30) * (+ev.n || 1) : 30);
    /* v7/11: jobs of one visit fall due together, so a task that is due today brings the other jobs of its visit with it */
    /* 23 Dec: a visit is drawn around the process. A task whose equipment all sits in one process joins that process's visit */
    out.visitUp = (t) => { if (t.plantLevel || !arr(t.eqIds).length) return null; const hs = t.eqIds.map((id) => out.homeOf(id)); return hs[0] && hs[0] !== '@loose' && hs.every((h) => h === hs[0]) ? hs[0] : null; };
    out.visitKey = (t) => { const VS = W.V7VISITS; const d = VS && (t.basis || 'calendar') === 'calendar' ? VS.days(t.every) : null; if (d == null) return null; const up = out.visitUp(t); return `${t.plantLevel ? '@plant' : up ? 'up:' + up : arr(t.eqIds).slice().sort().join('+')}|${d}`; };
    const vkey = out.visitKey;
    /* 24 Dec: a visit falls due whole, because it is what a person is told about. So the late job's visit is late with it, and
       the job that is due now brings the other jobs of its visit */
    const mates = (t) => { const k = t ? vkey(t) : null; return !t ? [] : k ? out.tasks.filter((x) => vkey(x) === k) : [t]; };
    if (late && demo && vkey(demo) && vkey(late) === vkey(demo)) late = out.tasks.filter((t) => t.flow && t.tier && vkey(t) !== vkey(demo)).sort((a, b) => (a.tier < b.tier ? -1 : a.tier > b.tier ? 1 : 0))[0] || null;
    const lateSet = late ? [late].concat(mates(late).filter((x) => x !== late)) : []; const demoSet = demo ? [demo].concat(mates(demo).filter((x) => x !== demo && !lateSet.includes(x))) : [];
    const taken = (x) => lateSet.includes(x) || demoSet.includes(x);
    const picked = out.tasks.filter((t) => !taken(t) && hash(t.name + '|' + t.tags.join(',')) % Math.max(1, Math.round(days(t.every))) === 0).slice(0, 6);
    const rest = []; picked.forEach((t) => { mates(t).forEach((x) => { if (!taken(x) && !rest.includes(x)) rest.push(x); }); });
    const now = safe(() => v.now(), Date.now()); const hhmm = (ms) => { const d = new Date(ms + 330 * 60000); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
    out.clock = hhmm(now);
    /* the sample late visit is late by the rule: lateH is the hours since it was due, a day past the time it became late */
    { const span = late ? out.lateSpanH(late) : 24; const lateH = span >= 48 ? (Math.ceil(span / 24) + 1) * 24 : Math.round(span) + 24; lateSet.forEach((t) => { t.today = { state: 'overdue', lateH }; }); }
    demoSet.forEach((t) => { t.today = { state: 'now', at: hhmm(now) }; });
    { const slot = {}; let n = 0; rest.forEach((t) => { const k = vkey(t) || t.id; if (!(k in slot)) slot[k] = n++; t.today = { state: 'later', at: hhmm(now + (slot[k] + 1) * 75 * 60000) }; }); }
    out.demoTask = demo; out.lateTask = late; out.lateVisit = lateSet;
    /* v8: Lead sign-off. On a step it is the step's own mark; on the whole task it is the flow's, or the round's in the plant's profile */
    { const prof = (W.PLANT_PROFILES || {})[out.plant.type] || (W.PLANT_PROFILES || {}).STP; out.tasks.forEach((t) => { const r = t.plantLevel && prof ? arr(prof.rounds).find((x) => x.name === t.name) : null; t.signoff = !!((t.flow && t.flow.signoff) || (r && r.verify)); }); }
    { const so = (t) => (t.flow ? arr(t.flow.steps).findIndex((s) => s.approve) : -1); const c = out.tasks.filter((t) => t !== demo && so(t) >= 0); const mid = (t) => so(t) < t.flow.steps.length - 1;
      out.signTask = c.find((t) => t.today && mid(t)) || c.find((t) => t.today) || c.find(mid) || c[0] || null; }
    out.today = lateSet.concat(demoSet, rest);
    /* the criticality a visit is chased on: its most critical job. And one count for a visit, however many jobs it holds */
    out.visitTier = (ts) => arr(ts).map((t) => t.tier).filter(Boolean).sort()[0] || null;
    out.lines = (ts) => new Set(arr(ts).map((t) => vkey(t) || t.id)).size;
    out.counts = { tasks: tp.length, tasksAccepted: accT.length, taskLines: use.length };

    /* tasks that come on a condition, not on a date */
    const UA = W.V7UPALERT; const offers = arr(safe(() => UA.offers(KEY), []));
    out.conds = offers.filter((o) => !o.skipped && o.state !== 'left' && o.starts && o.starts.kind !== 'issue').map((o) => { const f = flowById(o.starts.flowId); return { name: f ? f.name : o.name, cond: o.name, sentence: safe(() => UA.sentence(null, o), ''), band: o.band, upTag: o.upTag, applied: o.state === 'applied', hold: o.hold }; });

    /* issues: one from a limit on a reading, one from several readings together, one a person reported */
    const causes = arr(safe(() => C().S.lib.causes, [])); const causeBy = (id) => causes.find((c) => c.id === id) || null;
    const causeList = (flowId, typeId) => { const ids = []; const f = flowById(flowId); if (f) arr(f.steps).forEach((s) => Object.values(s.answers || {}).forEach((x) => { if (x && x.t === 'cause' && !ids.includes(x.id)) ids.push(x.id); }));
      const it = typeId ? arr(W.ISSUES).find((q) => q.id === typeId) : null; arr(it && it.causes).forEach((id) => { if (!ids.includes(id)) ids.push(id); });
      return ids.map(causeBy).filter(Boolean).map((c) => ({ id: c.id, name: c.name, fix: flowById(c.fix) })); };
    out.issues = [];
    const ap = props.filter((p) => p.kind === 'alert' && !p.blockedBy && p.decided !== 'rejected' && p.limits && p.limits.bands);
    out.counts.alerts = ap.length; out.counts.alertsAccepted = ap.filter((p) => p.decided === 'accepted').length;
    /* the limits each sensor carries: read by the assistant */
    const lim = {}; ap.forEach((p) => { if (!p.sensorId) return; (lim[p.sensorId] = lim[p.sensorId] || []).push({ name: p.name, below: p.dir === 'below', bands: p.limits.bands, unit: p.limits.unit || '', kind: p.limits.kind || '' }); });
    out.limitsOf = (sid) => lim[sid] || [];
    /* the worst line of its own limits that a value is past, or null */
    out.bandAt = (sid, val) => { let best = null; (lim[sid] || []).forEach((l) => { if (l.kind === 'status' || val == null) return; ['major', 'minor', 'caution'].some((b) => { const at = l.bands[b]; if (at == null || !(l.below ? val <= at : val >= at)) return false; if (!best || SEV_RANK[b] < SEV_RANK[best]) best = b; return true; }); }); return best; };
    const cands = ap.map((p) => { const e = eqBy[p.eqId]; const lt = e ? safe(() => v.libType(e.dbType || e.code), null) : null; const la = lt ? arr(lt.alerts).find((x) => x.name === p.name) : null; const cs = la ? causeList(la.flowId, la.issueTypeId) : []; return { p, e, la, cs, nfix: cs.filter((c) => c.fix).length }; }).filter((x) => x.e && x.nfix >= 1);
    cands.sort((a, b) => ((b.p.decided === 'accepted') - (a.p.decided === 'accepted')) || (b.nfix - a.nfix));
    if (cands[0]) {
      const { p, e, la, cs } = cands[0]; const bands = p.limits.bands; const line = bands.major != null ? 'major' : ['minor', 'caution'].find((b) => bands[b] != null) || 'minor'; const band = line === 'major' && safe(() => v.markOf(KEY, p.sensorId, p.dir).on, false) ? 'emergency' : line;
      const s = sens.find((x) => x.id === p.sensorId) || {}; const valid = arr(s.valid).length === 2 ? s.valid : [0, 100]; const limit = bands[line]; const below = p.dir === 'below';
      const stepV = Math.max(Math.abs(limit) * 0.012, (valid[1] - valid[0]) * 0.008, 0.1); const r1 = (x) => Math.round(x * 10) / 10;
      const inside = (x) => BANDS.every((b) => bands[b] == null || (below ? x > bands[b] : x < bands[b]));
      const cur = s.latest ? s.latest.v : null; const mid = BANDS.map((b) => bands[b]).filter((x) => x != null).reduce((a, b) => (below ? Math.max(a, b) : Math.min(a, b)));
      out.issues.push({ id: 'i1', src: 'limit', title: p.name, band, eqId: p.eqId, tag: e.tag, eqName: e.name, upId: out.homeOf(p.eqId), tier: e.tier || null, reading: p.reading, sTag: s.tag || '', unit: p.limits.unit || '', kindR: p.limits.kind || '', below, limit, val: r1(below ? limit - stepV : limit + stepV), okVal: cur != null && inside(cur) ? cur : r1(below ? mid + (valid[1] - mid) * 0.3 : mid - (mid - valid[0]) * 0.2), bands, valid, hold: la && la.hold != null ? la.hold : 5, causes: cs, diag: la ? flowById(la.flowId) : null, openedMin: 12, who: null });
      if (p.sensorId) { const x1 = out.issues[out.issues.length - 1]; show(p.sensorId, { v: x1.val, band: x1.band, ok: x1.okVal, issue: x1.id }); }
    }
    const xs = offers.filter((o) => !o.skipped && o.state !== 'left' && o.starts && o.starts.kind === 'issue' && o.starts.flowId).map((o) => ({ o, cs: causeList(o.starts.flowId, null) })).filter((x) => x.cs.some((c) => c.fix));
    xs.sort((a, b) => ((b.o.state === 'applied') - (a.o.state === 'applied')) || (SEV_RANK[a.o.emergency ? 'emergency' : a.o.band in SEV_RANK ? a.o.band : 'caution'] - SEV_RANK[b.o.emergency ? 'emergency' : b.o.band in SEV_RANK ? b.o.band : 'caution']));
    out.counts.across = offers.filter((o) => !o.skipped && o.state !== 'left').length; out.counts.acrossApplied = offers.filter((o) => o.state === 'applied').length;
    if (xs[0]) { const { o, cs } = xs[0]; const sv = out.sev(o.emergency ? 'emergency' : o.band) || { start: 1 };   /* v8: the clock of its own class */ const isUp = ups.some((u) => u.id === o.upId);
      /* what the alert reads, part by part: the reading, the rule, and the kinds of equipment its sensors sit on. The phone says what
         was read from these parts, in words and with no sensor code. An alert with a part that cannot be said this way has none */
      const conds = arr(o.conds); const stat = (c) => c.kind === 'status' || (RD[c.reading] || {}).kind === 'status'; const used = (c) => arr(c.found).filter((s) => arr(c.use).includes(s.id));
      const kindOf = (s) => { const q = sens.find((y) => y.id === s.id); const e = q && !s.onPipe && !upIds.has(q.eqId) ? eqBy[q.eqId] : null; return e && e.typeName ? String(e.typeName).split(', ')[0] : null; };
      const parts = conds.length && conds.every((c) => !c.calc && used(c).length && (stat(c) || c.limit != null)) ? conds.map((c) => { const ss = used(c); const ks = ss.map(kindOf); return { reading: c.reading, status: stat(c), below: c.dir === 'below', limit: c.limit, unit: c.unit || '', all: c.of === 'all', n: ss.length, kinds: ks.every(Boolean) ? [...new Set(ks)] : [] }; }) : null;
      out.issues.push({ id: 'i2', src: 'across', title: o.name, band: o.emergency ? 'emergency' : o.band, eqId: eqBy[o.upId] ? o.upId : null, tag: o.upTag, eqName: o.upName || '', upId: isUp ? o.upId : out.homeOf(o.upId), tier: tierOf(o.upId) || (isUp ? safe(() => CR.upTier(KEY, o.upId).tier, null) : null), sentence: safe(() => UA.sentence(null, o), ''), parts, anyPart: o.match === 'any', hold: o.hold, causes: cs, diag: flowById(o.starts.flowId), openedMin: Math.round(sv.start * 60 + 20) });
      /* the readings it joins show what it fired on while the issue is open, and a state that does not fire once the fix is checked.
         "make" are the parts that do not hold on the latest readings and are made to; "undo" are the parts that hold and must stop */
      { const r1 = (n) => Math.round(n * 10) / 10; const step = (c) => Math.max(Math.abs(+c.limit || 0) * 0.05, 0.1);
        const passes = (c, val) => (val == null ? false : stat(c) ? (c.dir === 'below' ? +val === 0 : +val === 1) : c.dir === 'below' ? val < c.limit : val > c.limit);
        const fireV = (c) => (stat(c) ? (c.dir === 'below' ? 0 : 1) : r1(c.dir === 'below' ? c.limit - step(c) : c.limit + step(c)));
        const calmV = (c) => (stat(c) ? (c.dir === 'below' ? 1 : 0) : r1(c.dir === 'below' ? c.limit + step(c) : c.limit - step(c)));
        const holds = (c) => { const ss = used(c); const hit = ss.filter((s) => passes(c, s.v)); return c.of === 'all' ? hit.length === ss.length : hit.length > 0; };
        const live = conds.filter((c) => !c.calc && used(c).length && (stat(c) || c.limit != null)); const anyM = o.match === 'any';
        const make = anyM ? (live.some(holds) ? [] : live.slice(0, 1)) : live.filter((c) => !holds(c)); const undo = anyM ? live.filter(holds) : make.length ? [] : live.slice(0, 1);
        const put = (s, rec) => { if (!shown[s.id]) show(s.id, Object.assign({ issue: 'i2', plain: true }, rec)); };
        make.forEach((c) => { const ss = used(c); (c.of === 'all' ? ss.filter((s) => !passes(c, s.v)) : ss.slice(0, 1)).forEach((s) => put(s, { v: fireV(c), ok: s.v != null ? s.v : calmV(c) })); });
        undo.forEach((c) => { const ss = used(c).filter((s) => passes(c, s.v)); (c.of === 'all' ? ss.slice(0, 1) : ss).forEach((s) => put(s, { v: s.v, ok: calmV(c) })); }); } }
    /* 18 Dec: one from a calculated value past a line of its own limits */
    { const DY = W.V7DYN; const dys = arr(safe(() => DY.offers(KEY), [])).filter((o) => o.lim && !o.missing.length && !o.choose);
      const opens = (o, x) => DY.startsOf(o.def, o.lim, x.dir, x.band).kind === 'issue'; const dc = dys.find((o) => o.hit && opens(o, o.hit)) || dys.find((o) => o.value != null && DY.linesOf(o.lim).some((x) => opens(o, x))) || dys.find((o) => DY.linesOf(o.lim).some((x) => opens(o, x)));
      if (dc) { const l = dc.lim; const lines = DY.linesOf(l).filter((x) => opens(dc, x)); const ln = dc.hit && opens(dc, dc.hit) ? { dir: dc.hit.dir, band: dc.hit.band, v: dc.hit.limit } : lines.find((x) => x.band === 'minor') || lines[0];
        const below = ln.dir === 'below'; const bands = {}; BANDS.forEach((x) => { bands[x] = l[ln.dir][x] != null ? l[ln.dir][x] : null; }); const set = BANDS.map((x) => bands[x]).filter((x) => x != null); const r1 = (x) => Math.round(x * 10) / 10;
        const span = Math.max(Math.max(...set) - Math.min(...set), Math.abs(ln.v) * 0.2, 1); const valid = dc.def.unit === '%' ? [0, 100] : [r1(Math.min(...set) - span), r1(Math.max(...set) + span)];
        const stepV = Math.max(Math.abs(ln.v) * 0.03, 0.1); let val = dc.hit ? dc.value : r1(below ? ln.v - stepV : ln.v + stepV); const inner = below ? Math.max(...set) : Math.min(...set);
        let okVal = dc.value != null && !DY.hitOf(l, dc.value) ? dc.value : r1(below ? inner + (valid[1] - inner) * 0.3 : inner - (inner - valid[0]) * 0.3);
        /* the readings it is worked out from show values that give the fired value while the issue is open, and the value back inside its
           limits once the fix is checked. One of its readings is moved, by as much as the formula needs; the others stay as they are */
        let moved = null;
        { const ins = dc.inputs.map((q) => arr(q.found).find((z) => z.id === q.pick) || null); const kc = safe(() => DY.compile(dc.def.expr, dc.inputs.length), null);
          const i0 = kc && kc.fn && ins.every((s) => s && s.v != null) ? ins.findIndex((s, i) => (!kc.used || !kc.used.has || kc.used.has(i)) && !shown[s.id]) : -1;
          if (i0 >= 0) { const s0 = ins[i0]; const raw = sens.find((y) => y.id === s0.id) || {}; const rng = arr(raw.valid).length === 2 ? raw.valid : [0, Math.max(100, Math.abs(+s0.v) * 2)]; const r2 = (x) => Math.round(x * 100) / 100;
            const at = (a) => kc.fn(ins.map((s, i) => (i === i0 ? a : +s.v)));
            const solve = (target) => { let lo = rng[0]; let hi = rng[1]; let flo = at(lo) - target; const fhi = at(hi) - target; if (!isFinite(flo) || !isFinite(fhi) || flo * fhi > 0) return null; for (let n = 0; n < 50; n++) { const mid = (lo + hi) / 2; const fm = at(mid) - target; if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; } } return r1((lo + hi) / 2); };
            const openV = dc.hit ? +s0.v : solve(val); const okV = dc.value != null && okVal === dc.value ? +s0.v : solve(okVal);
            if (openV != null && okV != null) { const v2 = r2(at(openV)); const o2 = r2(at(okV)); if ((below ? v2 <= ln.v : v2 >= ln.v) && !DY.hitOf(l, o2)) { val = v2; okVal = o2; if (openV !== +s0.v || okV !== +s0.v) moved = { id: s0.id, v: openV, ok: okV }; } } } }
        const isUp = ups.some((u) => u.id === dc.subjId); const st = DY.startsOf(dc.def, l, ln.dir, ln.band); const from = dc.inputs.map((q) => (q.found.find((z) => z.id === q.pick) || {}).tag).filter(Boolean);
        const band4 = ln.band === 'major' && l.em && l.em[ln.dir] ? 'emergency' : ln.band;
        out.issues.push({ id: 'i4', src: 'calc', title: st.name, band: band4, eqId: eqBy[dc.subjId] ? dc.subjId : null, tag: dc.tag, eqName: dc.sk === 'plant' ? '' : dc.name || '', upId: isUp ? dc.subjId : eqBy[dc.subjId] ? out.homeOf(dc.subjId) : null, tier: tierOf(dc.subjId) || (isUp ? safe(() => CR.upTier(KEY, dc.subjId).tier, null) : null),
          reading: dc.def.name, sTag: '', from, fromNames: [...new Set(dc.inputs.map((q) => q.reading).filter(Boolean))], unit: dc.def.unit || '', kindR: '', below, limit: ln.v, val, okVal, bands, valid, hold: l.hold, causes: st.flowId ? causeList(st.flowId, null) : [], diag: flowById(st.flowId), openedMin: 35, who: null });
        if (moved) show(moved.id, { v: moved.v, ok: moved.ok, issue: 'i4', plain: true });
        shown['c:' + dc.pid] = { v: val, band: band4, ok: okVal, issue: 'i4' }; } }
    const prefer = (e) => (/blower/i.test(e.typeName) ? 0 : 1); let rep = null;
    eqs.slice().sort((a, b) => prefer(a) - prefer(b)).some((e) => arr(W.ISSUES).filter((q) => arr(q.homeTypes).includes(e.typeName)).some((it) => { const cs = causeList(it.flow, it.id); if (!cs.some((c) => c.fix && arr(c.fix.steps).some((s) => s.link))) return false; rep = { e, it, cs }; return true; }));
    if (rep) out.issues.push({ id: 'i3', src: 'reported', title: rep.it.name, band: 'minor', eqId: rep.e.id, tag: rep.e.tag, eqName: rep.e.name, upId: out.homeOf(rep.e.id), tier: rep.e.tier || null, causes: rep.cs, openedMin: 180 });
    const stageAt = (upId) => (upId && stageOfUp[upId] ? stageOfUp[upId] : null);
    const shareOf = (eqId) => (eqId && !upIds.has(eqId) ? out.upsOf(eqId).map((u) => u.id) : []);
    const spread = (x) => { x.stage = stageAt(x.upId); x.upIds = shareOf(x.eqId); x.stages = x.upIds.length > 1 ? [...new Set(x.upIds.map(stageAt).filter(Boolean))] : [x.stage]; return x; };
    out.issues.forEach(spread);
    out.problemsFor = (eqId) => { const e = eqBy[eqId]; if (!e) return []; const u = ups.find((x) => x.id === eqId); const names = [e.typeName, u && u.typeName].filter(Boolean); return arr(W.ISSUES).filter((q) => arr(q.homeTypes).some((t) => names.includes(t))).map((it) => ({ id: it.id, name: it.name, causes: causeList(it.flow, it.id), flowId: it.flow })); };
    out.reportIssue = (eqId, pr, k) => { const e = eqBy[eqId]; const upId = out.homeOf(eqId); return spread({ id: 'r' + k, src: 'reported', title: pr.name, band: 'minor', eqId, tag: e.tag, eqName: e.name, upId, tier: e.tier || null, causes: pr.causes, diag: flowById(pr.flowId), openedMin: 0, mine: true }); };
    return out;
  }
  const VMS = {};
  const vmOf = (key) => VMS[key] || (VMS[key] = build(key));
  const plants = () => arr(safe(() => V().plants(), [])).map((p) => ({ key: p.key, name: p.name, type: p.type || '', state: safe(() => V().state(p.key), p.state) }));
  const ixOf = (vm) => vm._ix || (vm._ix = F().index(vm, word));

  /* ── small pieces ─────────────────────────────────────────────────────────────────────────────────────── */
  const svg = (d, w, extra) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" aria-hidden="true"${extra || ''}>${d}</svg>`;
  const ICON = {
    back: svg('<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 22),
    search: svg('<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', 20),
    home: svg('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>', 22),
    issue: svg('<path d="M12 4l9 16H3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 10v4.5M12 17.2v.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', 22),
    task: svg('<rect x="5" y="4" width="14" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 12.5l2.4 2.4 4.6-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>', 22),
    report: svg('<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', 22),
    chev: svg('<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 18),
    down: svg('<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>', 16),
    cam: svg('<path d="M4 8h3l1.5-2h7L17 8h3v11H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/>', 20),
    mic: svg('<rect x="9" y="3.5" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>', 20),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', 18),
    tick: svg('<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>', 14),
    x: svg('<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>', 14),
    clock: svg('<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 14),
    spark: svg('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="currentColor"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" fill="currentColor"/>', 18),
    send: svg('<path d="M4 12l16-7-6 16-2.5-6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>', 20),
  };
  const attrs = (data) => Object.keys(data || {}).map((k) => ` data-${k}="${esc(data[k])}"`).join('');
  const chip = (cls, html, title) => `<span class="us-c ${cls}"${title ? ` title="${title}"` : ''}>${html}</span>`;
  /* v8: one pill. An issue from an alert marked Emergency says Emergency, in place of Major */
  const sevChip = (L, band) => (band === 'emergency' ? chip('us-c-sev us-sev-em', L.T('Emergency'), L.T('Severity')) : chip(`us-c-sev us-sev-${esc(band)}`, L.T(cap(band)), L.T('Severity')));
  const critChip = (L, tier) => (tier && TIER[tier] ? chip(`us-c-crit us-crit-${esc(tier)}`, L.T(TIER[tier]), L.T('Criticality')) : '');
  const kindChip = (L, wt) => chip('us-c-kind', L.T(KIND[wt] || 'Task'), L.T('Kind of work'));
  const stageChip = (L, vm, key) => (key && key !== '@none' ? chip('us-c-stage', L.N(vm.stageLabel(key)), L.T('Stage')) : '');
  const infoChip = (html, cls) => chip('us-c-info' + (cls ? ' ' + cls : ''), html);
  const runChip = (L, run) => (run ? chip(run === 'on' ? 'us-c-on' : 'us-c-off', L.T(run === 'on' ? 'Running' : 'Stopped')) : '');
  const tag = (t) => (t ? `<span class="us-tag">${esc(t)}</span>` : '');
  const row = (act, data, main, right, cls) => `<button type="button" class="us-row${cls ? ' ' + cls : ''}" data-act="${act}"${attrs(data)}><span class="us-row-m">${main}</span><span class="us-row-r">${right || ''}${ICON.chev}</span></button>`;
  const agoText = (L, min) => (min <= 0 ? L.T('Now') : L.T('{t} ago', { t: L.durMin(min) }));
  const newRun = () => ({ started: false, i: 0, done: {}, val: {}, photo: {}, ans: {}, wait: {}, link: {}, fin: false });
  const stepOk = (s, R) => { if (!s) return true; if (s.photo === 'required' && !R.photo[s.id]) return false; if (s.type === 'reading') return R.val[s.id] !== '' && R.val[s.id] != null && isFinite(+R.val[s.id]); if (s.type === 'question') return !!R.ans[s.id]; if (s.type === 'wait') return !!R.wait[s.id]; return true; };
  const stepWhy = (L, s, R) => (s.photo === 'required' && !R.photo[s.id] ? L.T('A photo is needed for this step') : s.type === 'reading' ? L.T('Enter a number') : s.type === 'question' ? L.T('Answer yes or no') : s.type === 'wait' ? L.T('Wait until the time is up') : '');
  const newPlantState = () => ({ tr: {}, ir: {}, added: [], rep: {} });
  /* a photo and a voice note a person may add when they hand an issue over or report something the list does not have.
     A tap adds. A second tap does nothing: taking it off is its own small link */
  const addOne = (L, on, act, icon, off, done, thumb) => `<div class="us-photo${on ? ' is-on' : ''}"><button type="button" class="us-btn" data-act="${act}" aria-pressed="${!!on}">${icon} ${L.T(on ? done : off)}</button>${on ? `${thumb ? '<span class="us-thumb" aria-hidden="true"></span>' : ''}<button type="button" class="us-lnk" data-act="${act}-x">${L.T('Remove')}</button>` : ''}</div>`;
  const addBoth = (L, o) => `<div class="us-run">${addOne(L, o.photo, 'add-photo', ICON.cam, 'Take a photo', 'Photo added', true)}${addOne(L, o.voice, 'add-voice', ICON.mic, 'Record a voice note', 'Voice note added', false)}</div>`;
  const addedHtml = (L, a) => (a && (a.photo || a.voice) ? `<p class="us-row-s">${a.photo ? chip('us-c-info', L.T('With a photo')) : ''}${a.voice ? chip('us-c-info', L.T('With a voice note')) : ''}</p>` : '');

  /* ── the screens ──────────────────────────────────────────────────────────────────────────────────────── */
  function App(el, S0, opts) {
    const I = { el, S: S0, opts: opts || {} };
    const S = () => I.S; const lang = () => S().lang || globalLang();
    const VM = () => vmOf(S().plant);
    const P = () => S().by[S().plant] || (S().by[S().plant] = newPlantState());
    const many = () => arr(S().access).length > 1;      /* the plant selector is only for people assigned to more than one plant */
    const lead = () => S().role !== 'op';
    const wide = () => S().role === 'senior';           /* sees what is open at each of their plants, in the selector */
    const issues = () => VM().issues.concat(arr(P().added));
    const issueOf = (id) => issues().find((x) => x.id === id) || null;
    const ir = (id) => P().ir[id] || (P().ir[id] = { status: 'open', causeId: null, run: null });
    /* who did what on an issue is kept: the role that started it (by), the role that handed it over (handBy), the roles that asked
       for help (helpBy) and the role that sent it back (backBy). Each screen is then worded for the person reading it.
       A state with no record of who started it, or who asked for help, was the Operator's */
    const me = () => S().role; const ABOVE = { op: 0, lead: 1, senior: 2 };
    const starter = (q) => q.by || 'op';
    const helpers = (q) => (arr(q.helpBy).length ? q.helpBy : q.help ? ['op'] : []);
    const askedBelow = (q) => (me() in ABOVE ? helpers(q).filter((r) => ABOVE[r] < ABOVE[me()]) : []);   /* the roles under the reader that asked for help */
    const IS_ON = { op: 'The Operator is on it', lead: 'The Lead is on it', senior: 'The Senior Lead is on it' };   /* on a chip */
    const IS_ON_S = { op: 'The Operator is on it.', lead: 'The Lead is on it.', senior: 'The Senior Lead is on it.' };   /* as a sentence */
    const ASKED = { op: 'The Operator asked for help.', lead: 'The Lead asked for help.' };
    /* does the alarm reach the signed-in role for this severity? Read from the User Center: the cell "when it opens" must hold the alarm.
       With no User Center loaded, a Major or an Emergency raises it for an Operator and a Lead, as the starting table does */
    const UC_ROW = { op: 'operator', lead: 'lead', senior: 'senior', client: 'client' };
    const alarmFor = (band) => { const cell = safe(() => W.V7UC.rule(band)[UC_ROW[me()]].now, null); return cell == null ? (band === 'major' || band === 'emergency') && (me() === 'op' || me() === 'lead') : String(cell).split('+').includes('alarm'); };
    /* an Operator's call for help goes to the Lead, a Lead's to the Senior Lead. A Senior Lead has nobody above to ask */
    const askHelp = (q) => { if (me() !== 'op' && me() !== 'lead') return false; const hs = helpers(q); q.help = true; q.helpBy = hs.filter((r) => r !== me()).concat([me()]); return true; };
    const trun = (id) => P().tr[id] || (P().tr[id] = newRun());
    const taskOf = (id) => VM().tasks.find((t) => t.id === id) || null;
    const openIssues = () => issues().filter((x) => !DONE.includes(ir(x.id).status)).sort((a, b) => (SEV_RANK[a.band] - SEV_RANK[b.band]) || (a.openedMin - b.openedMin));
    const todays = () => VM().today.filter((t) => !trun(t.id).fin);
    const route = () => S().stack[S().stack.length - 1];
    const sit = () => ({ role: S().role, issues: issues().map((x) => ({ x, st: ir(x.id) })), tasks: VM().today.map((t) => ({ t, fin: trun(t.id).fin || (!!trun(t.id).sign && S().role === 'op') })) });   /* v8: work that waits for the Lead's sign-off is not the Operator's to do */
    const pressing = () => A().rank(VM(), sit());
    const taskAt = (t, ids) => t.eqIds.some((id) => ids.includes(id));
    const issueAt = (x, u) => x.upId === u.id || (x.eqId && u.ids.includes(x.eqId));

    /* ── filter chips ──
       One row above the list it filters. A chip is a switch: on shows a tick. Chips of one group add up (Major or Emergency);
       groups narrow each other (Major and Not started). Each chip says how many it would show, and one that would show none
       is not offered. "Clear" comes first once anything is chosen, and the list says how many of how many it shows. */
    const fsel = (list, g) => arr((S().f[list] || {})[g]);
    const factive = (list) => Object.values(S().f[list] || {}).some((v) => arr(v).length);
    function facet(list, items, groups) {
      const pass = (it, skip) => groups.every((G) => { if (G.g === skip) return true; const sel = fsel(list, G.g); return !sel.length || [].concat(G.of(it)).some((v) => sel.includes(v)); });
      groups.forEach((G) => { G.counts = {}; let n = 0; items.forEach((it) => { if (!pass(it, G.g)) return; n++; [].concat(G.of(it)).forEach((v) => { if (v != null) G.counts[v] = (G.counts[v] || 0) + 1; }); }); G.total = n; });
      return items.filter((it) => pass(it));
    }
    function fbar(L, list, groups, total, shown, o) {
      const plain = o && o.plain;
      const parts = groups.map((G) => {
        const sel = fsel(list, G.g); const os = G.opts.filter((x) => (G.counts[x.v] || 0) > 0 || sel.includes(x.v));
        if (os.length < (G.min || 2) && !sel.length) return '';
        const one = (v, label, n, on) => `<button type="button" class="us-fc" data-act="f" data-l="${list}" data-g="${G.g}" data-v="${esc(v)}"${G.one ? ' data-one="1"' : ''} aria-pressed="${on}">${on ? ICON.tick : ''}<span>${label}</span><span class="us-fc-n">${n}</span></button>`;
        return `<span class="us-fg" role="group" aria-label="${L.T(G.label)}">${G.all ? one('', L.T('All'), G.total, !sel.length) : ''}${os.map((x) => one(x.v, x.label, G.counts[x.v] || 0, sel.includes(x.v))).join('')}</span>`;
      }).filter(Boolean);
      if (!parts.length) return '';
      const on = factive(list) && !plain;
      return `<div class="us-fb" role="toolbar" aria-label="${L.T('Filters')}">${on ? `<button type="button" class="us-fc us-fc-x" data-act="f-clear" data-l="${list}">${ICON.x}<span>${L.T('Clear')}</span></button>` : ''}${parts.join('<span class="us-fb-sep" aria-hidden="true"></span>')}</div>`
        + (on ? `<p class="us-fb-n" role="status">${L.T('Showing {n} of {m}', { n: shown, m: total })}</p>` : '');
    }
    const fnone = (L, list) => `<div class="us-quiet us-none"><p>${L.T('Nothing matches these filters.')}</p><button type="button" class="us-btn" data-act="f-clear" data-l="${list}">${L.T('Clear filters')}</button></div>`;
    const stageGroup = (L, of) => ({ g: 'stage', label: 'Stage', of, opts: VM().stages.map((sg) => ({ v: sg.key, label: L.N(sg.label) })) });

    function whoLines(L, x) {
      const sv = VM().sev(x.band); const w = VM().who(x.band);
      if (!sv) return `<p class="us-note">${L.T('Shown in the app and the morning email. Nobody is reminded.')}</p>`;
      return `<ul class="us-tl"><li><b>${L.T('Not started in {t}', { t: L.dur(sv.start) })}</b><span>${L.NC(w.start)}</span></li><li><b>${L.T('Not fixed in {t}', { t: L.dur(sv.fix) })}</b><span>${L.NC(w.fix)}</span></li><li><b>${L.T('Not fixed in {t}', { t: L.dur(sv.fix * 2) })}</b><span>${L.NC(w.twice)}</span></li></ul>`;
    }
    function bandBar(x) {
      const lo = x.valid[0]; const hi = x.valid[1]; const span = hi - lo || 1; const pos = (val) => Math.max(0, Math.min(100, ((val - lo) / span) * 100));
      const set = BANDS.filter((b) => x.bands[b] != null); const segs = set.map((b, i) => { const a = x.bands[b]; const nx = set[i + 1] != null ? x.bands[set[i + 1]] : (x.below ? lo : hi); const l = pos(Math.min(a, nx)); const r = pos(Math.max(a, nx)); return `<span class="us-bb-s us-bb-${b}" style="left:${l}%;width:${Math.max(1.5, r - l)}%"></span>`; }).join('');
      return (val, cls) => `<div class="us-bb" aria-hidden="true">${segs}<span class="us-bb-v ${cls || ''}" style="left:${pos(val)}%"></span></div>`;
    }
    function firedHtml(L, x) {
      const sample = '';   /* v8: that the readings are samples is said once, beside the phone, not on every screen */
      /* a status reading has no limit to be past: it is ON or it is OFF */
      if (x.kindR === 'status') return `<p class="us-fired">${L.T(x.below ? '{reading} is OFF' : '{reading} is ON', { reading: `<b>${L.N(x.reading)}</b>` })}</p><p class="us-sub">${L.T('held for {t}', { t: L.durMin(x.hold || 1) })}</p>`;
      if (x.src === 'limit' || x.src === 'calc') {
        const line = L.T(x.below ? '{reading} is below its {band} limit' : '{reading} is above its {band} limit', { reading: `<b>${L.N(x.reading)}</b>`, band: L.T(cap(x.band)) });
        /* a calculated value says which readings it is worked out from by their names. Their sensor codes are for a Lead only: an Operator and a client never see one */
        const from = x.src !== 'calc' ? '' : infoChip(L.T('Calculated')) + (me() === 'lead' || me() === 'senior' ? arr(x.from).map(tag).join('') : arr(x.fromNames).map((n) => infoChip(L.N(n))).join(''));
        return `<p class="us-fired">${line}</p>${bandBar(x)(x.val)}<dl class="us-kv"><div><dt>${L.T('Now')}</dt><dd class="us-num">${esc(VM().fmtVal(x.val, x.unit, x.kindR))}</dd></div><div><dt>${L.T('Limit')}</dt><dd class="us-num">${esc(VM().fmtVal(x.limit, x.unit, x.kindR))}</dd></div></dl><p class="us-sub">${from} ${L.T('held for {t}', { t: L.durMin(x.hold || 1) })} ${sample}</p>`;
      }
      /* the console's condition sentence carries sensor codes: it is not said on the phone. What was read is said from the alert's own
         parts where they allow it, one line for each; where they do not, or a word is not held in this language, it says only that
         several readings fired together */
      if (x.src === 'across') { const said = saidOf(x, L.lang); return `${said ? said.map((s) => `<p class="us-fired">${esc(s)}</p>`).join('') : `<p class="us-fired">${L.T('Several readings together')}</p>`}<p class="us-sub">${L.T('held for {t}', { t: L.durMin(x.hold || 1) })} ${sample}</p>`; }
      return `<p class="us-fired">${L.T('Reported by a person')}</p>`;
    }
    /* the sensor a sample issue fired on shows the fired value until the fix is checked, then the value back inside its limits */
    const fixedAt = (ov) => ['verify', 'closed'].includes(((P().ir || {})[ov.issue] || {}).status);
    const issueState = (x) => { const s = ir(x.id).status; return s === 'open' ? 'new' : s === 'lead' ? 'lead' : DONE.includes(s) ? 'done' : 'mine'; };
    /* bare: the head of the issue page, where the step is said by the step itself */
    function statusChip(L, x, bare) {
      const r = ir(x.id); const s = issueState(x);
      if (s === 'new') return chip('us-c-new', L.T('Not started'));
      if (s === 'lead') return chip('us-c-mine', L.T('With the Lead'));
      if (s === 'done') return chip('us-c-done', L.T('Closed'));
      const f = r.causeId ? (x.causes.find((c) => c.id === r.causeId) || {}).fix : null;
      /* "You are on it" is said only to the role that started it. The others read who is */
      return chip('us-c-mine', L.T(starter(r) === me() ? 'You are on it' : IS_ON[starter(r)] || IS_ON.op)) + (!bare && r.status === 'fixing' && f && r.run ? infoChip(L.T('Step {n} of {m}', { n: Math.min(r.run.i + 1, f.steps.length), m: f.steps.length })) : '');
    }
    /* 18 Dec: what the console picked for this role's home page: the value now, and whether it is inside its limits */
    function homeReadings(L) {
      const vm = VM(); const picked = vm.homeFor(S().role); const list = picked.length ? picked : S().homeSample ? vm.homeSample(S().role) : []; if (!list.length) return '';
      /* a reading is named by the equipment it is on, never by its sensor code; a client can look and cannot open the place */
      /* a reading or a calculated value that an open sample issue fired on shows what fired, then the value back inside its limits.
         A reading that only takes part in such an issue (plain) shows its value there, and is marked by its own limits, if it has any */
      const one = (o0) => { const ov = vm.shownVal(o0.k === 'r' ? o0.id : 'c:' + o0.id); const fx = ov ? fixedAt(ov) : false; let o = o0;
        if (ov && ov.plain) { const val = fx ? ov.ok : ov.v; const st0 = o0.kind === 'status'; const b = st0 ? o0.band : vm.bandAt(o0.id, val); o = Object.assign({}, o0, { value: val, band: b, state: st0 ? o0.state : b || (o0.state === 'none' ? 'none' : 'ok') }); }
        else if (ov) o = Object.assign({}, o0, fx ? { value: ov.ok, band: null, state: 'ok' } : { value: ov.v, band: ov.band, state: ov.band });
        /* a status reading says ON or OFF in the reader's language */
        const v = o.value == null ? '—' : o.kind === 'calc' ? esc(o.value) : o.kind === 'status' ? L.T(+o.value ? 'ON' : 'OFF') : esc(vm.fmtVal(o.value, '', o.kind)); const e = o.placeId ? vm.eqById(o.placeId) : null; const to = e && S().role !== 'client' ? [e.isUp ? 'up' : 'eq', e.id] : null;
        const st = o.band ? sevChip(L, o.band) : o.state === 'ok' ? chip('us-c-done', L.T('Within limits')) : '';
        const inner = `<span class="us-rd-n">${L.N(o.name)}</span><span class="us-rd-v"><b class="us-num">${v}</b>${o.unit && o.kind !== 'status' ? `<i>${esc(o.unit)}</i>` : ''}</span><span class="us-row-s">${tag(o.k === 'c' ? o.tag : o.where || (e ? e.tag : ''))}${o.k === 'c' ? infoChip(L.T('Calculated')) : ''}${st}</span>`;
        return to ? `<button type="button" class="us-rd-c is-${esc(o.state)}" data-act="${to[0]}" data-id="${esc(to[1])}">${inner}</button>` : `<div class="us-rd-c is-${esc(o.state)}">${inner}</div>`; };
      return `<h2 class="us-h" data-anchor="readings">${L.T('Readings')} · ${list.length}</h2><div class="us-rd">${list.map(one).join('')}</div>`;
    }
    /* a client's row says whether the team is on it, never who: the same chips on Overview and on Issues */
    const clientRow = (L, x) => { const s = issueState(x); return row('issue', { id: x.id }, `<span class="us-row-t">${L.N(x.title)}</span><span class="us-row-s">${tag(x.tag)}${s === 'done' ? chip('us-c-done', L.T('Closed')) : chip(s === 'new' ? 'us-c-new' : 'us-c-mine', L.T(s === 'new' ? 'Not started' : 'The team is on it')) + `<span class="us-ago">${agoText(L, x.openedMin)}</span>`}</span>`, sevChip(L, x.band)); };
    /* someone under the reader asked for help on it: a Lead sees it on the row */
    const helpChip = (L, x) => { const q = ir(x.id); return !DONE.includes(q.status) && askedBelow(q).length ? chip('us-c-help', L.T('Help asked')) : ''; };
    /* v8: a row says what, where and one state. One pill on the right */
    const issueRow = (L, x) => (me() === 'client' ? clientRow(L, x) : row('issue', { id: x.id }, `<span class="us-row-t">${L.N(x.title)}</span><span class="us-row-s">${tag(x.tag)}${statusChip(L, x)}${helpChip(L, x)}${issueState(x) === 'new' ? `<span class="us-ago">${agoText(L, x.openedMin)}</span>` : ''}</span>`, sevChip(L, x.band)));
    /* the run state a sample issue fired on is what the equipment's row says while that issue is open */
    const runNow = (e) => { const ov = e && e.runSid ? VM().shownVal(e.runSid) : null; return !e ? null : !ov ? e.run : +(fixedAt(ov) ? ov.ok : ov.v) ? 'on' : 'off'; };
    function dueChip(L, t) { const d = t.today; if (!d) return ''; if (trun(t.id).fin) return chip('us-c-done', L.T('Done')); if (trun(t.id).sign) return chip('us-c-time', L.T('Waiting for sign-off')); return d.state === 'overdue' ? chip('us-c-late', L.T('late by {t}', { t: L.dur(d.lateH) })) : d.state === 'now' ? chip('us-c-now', L.T('Due now')) : chip('us-c-time', esc(d.at)); }
    const where = (L, t) => (t.plantLevel ? infoChip(L.T('The whole plant')) : t.tags.length > 2 ? `${tag(t.tags[0])}${infoChip(L.T('On {n} pieces of equipment', { n: t.tags.length }))}` : t.tags.map(tag).join(''));
    /* v7/11: jobs on the same equipment that come round on the same interval are one visit: one line that opens to its jobs.
       A task counted in run-hours or raised by a reading has no visit: it comes on its own */
    const visitKey = (t) => VM().visitKey(t);
    /* 24 Dec: a visit is one thing to do and one thing a person is told about. It counts once, however many jobs it holds */
    const lines = (ts) => VM().lines(ts);
    const visitOf = (t) => { const k = visitKey(t); return k ? VM().today.filter((x) => visitKey(x) === k) : [t]; };
    /* a visit on a Critical process: its late work reaches the Lead the same afternoon, not the next morning */
    const dayLead = () => safe(() => W.V8TELL.dayRule().lead, { morning: 'whatsapp', afternoon: 'whatsapp' });
    const critical = (t) => !!t && VM().visitTier(visitOf(t)) === 'A' && dayLead().afternoon !== 'none';
    const leadOff = (t) => dayLead().morning === 'none' && !critical(t);   /* the Lead's message about late work is turned off */
    /* the tasks of the first few lines of a list, so a visit is never cut in half */
    const firstLines = (ts, max) => { const ks = []; const out = []; ts.forEach((t) => { const k = visitKey(t) || t.id; if (!ks.includes(k)) { if (ks.length >= max) return; ks.push(k); } out.push(t); }); return { ts: out, more: lines(ts) - ks.length }; };
    /* where a visit is: the process when it is drawn around one, else the equipment its jobs are on */
    const visitWhere = (L, g) => { const id = /^up:/.test(g.k) ? VM().visitUp(g.ts[0]) : null; const u = id ? VM().upOf(id) : null; if (!u) return where(L, g.ts[0]); return `${tag(u.tag)}<span class="us-row-pn">${u.name && u.name !== u.tag ? esc(u.name) : L.N(u.typeName)}</span>`; };
    /* a visit opens to its jobs wherever it is drawn: Overview, a process page, an answer of the assistant, Tasks. Which one is open is kept (S.visit), because the tap draws the screen again */
    const visitRows = (L, xs, rowOf) => { const gs = []; xs.forEach((t) => { const k = visitKey(t); let g = k ? gs.find((x) => x.k === k) : null; if (!g) gs.push(g = { k, ts: [] }); g.ts.push(t); });
      return gs.map((g) => (g.ts.length < 2 ? rowOf(g.ts[0]) : `<details class="us-visit"${S().visit === g.k ? ' open' : ''}><summary class="us-visit-s" data-act="visit" data-k="${esc(g.k)}"><span class="us-row-m"><span class="us-row-t">${L.T('One visit: {n} jobs', { n: g.ts.length })}</span><span class="us-row-s">${visitWhere(L, g)}${infoChip(L.every(g.ts[0].every, g.ts[0].everyText))}</span></span><span class="us-row-r">${g.ts.some((t) => t.today && t.today.state === 'overdue' && !trun(t.id).fin) ? chip('us-c-late', L.T('Late')) : ''}${ICON.chev}</span></summary><div class="us-visit-b">${g.ts.map(rowOf).join('')}</div></details>`)).join(''); };
    const taskRow = (L, t) => row('task', { id: t.id }, `<span class="us-row-t">${L.N(t.name)}</span><span class="us-row-s">${where(L, t)}</span>`, dueChip(L, t));
    function upRow(L, u, act) {
      const iss = openIssues().filter((x) => issueAt(x, u)); const due = lines(todays().filter((t) => taskAt(t, u.ids)));
      return row(act || 'up', { id: u.id }, `<span class="us-row-t">${tag(u.tag)} ${u.name && u.name !== u.tag ? esc(u.name) : L.N(u.typeName)}</span><span class="us-row-s">${u.name && u.name !== u.tag && u.name !== u.typeName ? `<span class="us-row-pn">${L.N(u.typeName)}</span>` : ''}${due ? infoChip(L.T('Tasks today: {n}', { n: due })) : ''}</span>`, iss.length ? sevChip(L, iss[0].band) : chip('us-c-ok', L.T('Nothing open')));
    }
    function eqRowHtml(L, e, act, o) {
      const iss = openIssues().filter((x) => x.eqId === e.id); const up = o && o.where && e.upId && e.upId !== '@loose' ? VM().upOf(e.upId) : null;
      return row(act || 'eq', { id: e.id }, `<span class="us-row-t">${tag(e.tag)} ${L.N(e.typeName)}</span>${e.name && e.name !== e.typeName ? `<span class="us-row-n">${esc(e.name)}</span>` : ''}<span class="us-row-s">${runChip(L, runNow(e))}${up ? infoChip(L.T('in {where}', { where: esc(up.tag) })) : ''}</span>`, iss.length ? sevChip(L, iss[0].band) : '');
    }
    const sensorLi = (L, s0, withTag) => { const ov = VM().shownVal(s0.id); const s = ov && fixedAt(ov) ? Object.assign({}, s0, { v: ov.ok }) : s0;
      return `<li><span>${withTag ? tag(s.eqTag) + ' ' : ''}${L.N(s.name)}</span><span class="us-num">${s.v == null ? '' : s.kind === 'status' ? chip(+s.v ? 'us-c-on' : 'us-c-off', L.T(+s.v ? 'ON' : 'OFF')) : esc(VM().fmtVal(s.v, s.unit, s.kind))}</span></li>`; };

    /* v8: a client sees how the plant stands, and nothing to do. The headline is counted from the rows under it, so it is always
       true of them: how many are open, how many are being worked on, how many are not started. An Emergency that nobody has
       started is said first. Nothing here speaks of "you": the work is the plant team's */
    function clientHome(L) {
      const iss = openIssues(); const worst = iss[0] || null; const idle = iss.filter((x) => issueState(x) === 'new'); const n = { n: iss.length, a: iss.length - idle.length, b: idle.length };
      const emIdle = idle.some((x) => x.band === 'emergency');
      const state = !iss.length ? `<section class="us-brief is-calm us-client"><p class="us-brief-t">${L.T('The plant is running with nothing open.')}</p></section>`
        : `<section class="us-brief is-${esc(worst.band)} us-client"><p class="us-brief-t">${emIdle ? L.T('An Emergency is not started yet.') : L.T('Open issues: {n}', n)}</p><p class="us-brief-w">${emIdle ? L.T('Open issues: {n}. Being worked on: {a}. Not started: {b}.', n) : L.T('Being worked on: {a}. Not started: {b}.', n)}</p></section>`;
      return state + (iss.length ? `<h2 class="us-h">${L.T('Open issues')} · ${iss.length}</h2><div class="us-list">${iss.map((x) => clientRow(L, x)).join('')}</div>` : '') + homeReadings(L)
        + `<p class="us-note">${L.T('This screen shows how the plant stands. Work is done by the plant team.')}</p>`;
    }
    /* a Senior Lead with several plants: the plants come first, each with what is open and late there */
    function plantsInline(L) {
      const all = plants(); const mine = arr(S().access).map((k) => all.find((p) => p.key === k)).filter(Boolean);
      const one = (p) => { const s = sumOf(p.key); return `<button type="button" class="us-row us-prow" data-act="plant-go" data-id="${esc(p.key)}"${p.key === S().plant ? ' aria-current="true"' : ''}><span class="us-row-m"><span class="us-row-t">${esc(p.name)}</span><span class="us-row-s">${s.open ? chip(`us-c-sev us-sev-${s.worst === 'emergency' ? 'em' : esc(s.worst)}`, L.T('Open issues: {n}', { n: s.open })) : chip('us-c-ok', L.T('Nothing open'))}${s.over ? chip('us-c-late', `${L.T('Late')}: ${s.over}`) : ''}</span></span><span class="us-row-r">${p.key === S().plant ? ICON.check : ICON.chev}</span></button>`; };
      return `<h2 class="us-h">${L.T('Your plants')} · ${mine.length}</h2><div class="us-list">${mine.map(one).join('')}</div>`;
    }
    /* what to do first, and why. The same ranking feeds the card on Overview and the assistant. */
    function whyText(L, r) {
      const vm = VM();
      if (r.type === 'issue') {
        const x = issueOf(r.id); const sv = vm.sev(x.band); const w = vm.who(x.band); const q = ir(x.id);
        /* said for the reader: a call for help from someone under them comes first; a hand-over is "to you" only for the Lead */
        const asked = askedBelow(q).map((k) => L.T(ASKED[k])).join(' '); const pre = asked ? asked + ' ' : '';
        if (r.handed) return L.T(me() === 'senior' ? 'The Operator handed this to the Lead.' : 'The Operator handed this to you.');
        if (!r.fresh) return pre + L.T(starter(q) === me() ? 'You are on it. Carry on where you stopped.' : IS_ON_S[starter(q)] || IS_ON_S.op);
        let s = pre + L.T('Nobody has started it.');
        if (sv && w.start) s += ' ' + (r.left > 0 ? L.T('If nobody starts within {t}, {who}.', { t: L.durMin(r.left), who: L.N(w.start) }) : L.T('It should have been started {t} ago: {who}.', { t: L.durMin(Math.max(1, -r.left)), who: L.N(w.start).replace(/\bis told\b/g, 'was told').replace(/\bare told\b/g, 'were told').replace(/\bgets? an email\b/g, 'got an email') }));
        return s;
      }
      /* late work reaches the Lead the next morning, or the same afternoon when the visit's process is Critical. Only the Lead is spoken to as the one who was told */
      if (r.state === 'overdue') { const crit = critical(taskOf(r.id));
        return L.T('It is late by {t}.', { t: L.dur(r.lateH) }) + ' ' + L.T(leadOff(taskOf(r.id)) ? 'The Lead is not told: that message is turned off.' : me() === 'lead' ? (crit ? 'You were told the same afternoon it became late.' : 'It was in this morning’s message to you.') : crit ? 'The Lead was told the same afternoon it became late.' : 'The Lead was told this morning.'); }
      return r.state === 'now' ? L.T('It is due now.') : L.T('It is due today at {t}.', { t: esc(r.at) });
    }
    function briefCard(L) {
      const rk = pressing(); const top = rk[0]; const head = `<p class="us-brief-k">${ICON.spark}<span>${L.T(lead() ? 'Needs you first' : 'Do this first')}</span></p>`;
      if (!top) return `<section class="us-brief is-calm">${head}<p class="us-brief-t">${L.T(lead() ? 'Nothing has slipped.' : 'Nothing needs you right now.')}</p></section>`;
      const isI = top.type === 'issue'; const x = isI ? issueOf(top.id) : null; const t = isI ? null : taskOf(top.id);
      /* v8: one pill and the place. The rest is on the page it opens. A visit of several jobs is one card that opens the visit */
      const vis = !isI && top.n > 1 && top.visit ? { k: top.visit, ts: visitOf(t).filter((q) => !trun(q.id).fin) } : null;
      const chips = isI ? `${sevChip(L, x.band)}${tag(x.tag)}` : `${dueChip(L, t)}${vis ? visitWhere(L, vis) : where(L, t)}`;
      const btn = vis ? `<button type="button" class="us-btn us-primary" data-act="visit-go" data-k="${esc(vis.k)}">${L.T('Open it')}</button>` : `<button type="button" class="us-btn us-primary" data-act="${top.type}" data-id="${esc(top.id)}">${L.T(isI ? 'Open the issue' : 'Open the task')}</button>`;
      return `<section class="us-brief ${isI ? 'is-' + esc(x.band) : top.state === 'overdue' ? 'is-late' : ''}">${head}<p class="us-brief-t">${isI ? L.N(x.title) : vis ? L.T('One visit: {n} jobs', { n: top.n }) : L.N(t.name)}</p><p class="us-row-s">${chips}</p><p class="us-brief-w">${whyText(L, top)}</p>`
        + `<div class="us-brief-a">${btn}</div></section>`;
    }

    /* one step at a time: an instruction, a reading to enter, a yes/no check, a wait, a photo, or a step that is a task of its own */
    function runner(L, flow, R, o) {
      const st = arr(flow.steps); const n = st.length; const i = Math.max(0, Math.min(R.i || 0, n - 1)); const s = st[i]; const ok = stepOk(s, R); let ctl = '';
      if (s.type === 'reading') { const u = s.sensorKind ? VM().unitOf(s.sensorKind) : ''; ctl += `<label class="us-f"><span class="us-f-l">${L.T('Enter the reading')}${s.sensorKind ? ` · ${L.N(s.sensorKind)}` : ''}</span><span class="us-f-r"><input type="number" inputmode="decimal" step="any" data-in="val" data-sid="${esc(s.id)}" value="${esc(R.val[s.id] == null ? '' : R.val[s.id])}" aria-label="${L.T('Enter the reading')}">${u ? `<span class="us-unit">${esc(u)}</span>` : ''}</span></label>`; }
      if (s.type === 'question') ctl += `<div class="us-yn" role="group">${['Yes', 'No'].map((a) => `<button type="button" class="us-btn us-yn-b" data-act="ans" data-a="${a}" aria-pressed="${R.ans[s.id] === a}">${L.T(a)}</button>`).join('')}</div>`;
      /* the length of a wait is said the way the phone says any time: 8 min, 2 hours, 1 day */
      if (s.type === 'wait') ctl += `<div class="us-wait"><span class="us-wait-n">${L.T('Wait {t}', { t: L.durMin(+s.minutes || 1) })}</span><button type="button" class="us-btn" data-act="wait" aria-pressed="${!!R.wait[s.id]}">${R.wait[s.id] ? ICON.check + ' ' : ''}${L.T('Time is up')}</button></div>`;
      if (s.photo) ctl += addOne(L, R.photo[s.id], 'photo', ICON.cam, s.photo === 'required' ? 'Take a photo' : 'Photo (optional)', 'Photo added', true);
      const lk = VM().linkOf(s);
      if (lk) ctl += `<div class="us-link"><p class="us-link-h">${L.T(lk.issue ? 'This step points to another problem' : 'This step has its own task')}</p><p class="us-link-n">${L.N(lk.name)} · ${lk.issue ? `${L.T('Causes to check')}: ${lk.steps.length}` : L.T('{n} steps', { n: lk.steps.length })}</p>${lk.steps.length ? `<button type="button" class="us-btn us-btn-q" data-act="link">${R.link[s.id] ? L.T(lk.issue ? 'Hide the causes' : 'Hide its steps') : L.T(lk.issue ? 'See the causes' : 'See its steps')}</button>${R.link[s.id] ? `<ol class="us-link-s">${lk.steps.map((q) => `<li>${L.N(q.text)}</li>`).join('')}</ol>` : ''}` : ''}</div>`;
      /* v8: Lead sign-off. For an Operator the step ends by going to the Lead; a Lead doing the task signs by doing it */
      const T0 = o.task || null; const sgd = R.signed || {}; const toLead = !!T0 && me() === 'op' && ((s.approve && !sgd[s.id]) || (i === n - 1 && T0.signoff && !s.approve));
      if (T0 && s.approve && !sgd[s.id]) ctl += `<p class="us-note us-so-n">${ICON.clock} ${L.T('This step needs the Lead’s sign-off')}</p>`;
      const bk = T0 && R.back && (R.back.whole ? i === n - 1 : String(R.back.sid) === String(s.id)) ? `<p class="us-note us-so-b">${L.T(R.back.whole ? 'The Lead sent the task back. Check it, then finish it again.' : 'The Lead sent this step back. Do it again.')}</p>` : '';
      const okd = T0 && me() === 'op' && R.last && R.last.ok && !R.last.whole && i === R.last.i + 1 ? `<p class="us-okline">${ICON.check} ${L.T('The Lead signed off step {n}.', { n: R.last.i + 1 })}</p>` : '';
      const all = `<details class="us-all"${S().open.all ? ' open' : ''} data-keep="all"><summary>${L.T('All steps')} · ${n}</summary><ol>${st.map((q, k) => `<li class="${k < i ? 'is-done' : k === i ? 'is-on' : ''}">${k < i ? ICON.check : ''}<span>${L.N(q.text)}</span></li>`).join('')}</ol></details>`;
      return `<div class="us-run"><div class="us-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}"><span style="width:${(i / n) * 100}%"></span></div><p class="us-stepn">${L.T('Step {n} of {m}', { n: i + 1, m: n })}</p>${okd}${bk}<p class="us-step">${L.N(s.text)}</p>${o.watch && WK() ? WK().inline(flow, i, L, { open: S().watch === flow.id + ':' + i, still: !!I.opts.still && !S().tapped }) : ''}${ctl}<p class="us-why" data-why${ok ? ' hidden' : ''}>${stepWhy(L, s, R)}</p>`
        + `<div class="us-foot">${i > 0 ? `<button type="button" class="us-btn" data-act="prev">${L.T('Previous step')}</button>` : '<span></span>'}<button type="button" class="us-btn us-primary" data-act="next"${ok ? '' : ' disabled'}>${toLead ? L.T('Send for sign-off') : i < n - 1 ? L.T('Next') : o.finish}</button></div>${all}</div>`;
    }
    /* v8: a task that waits for the Lead's sign-off. The Operator reads that it is paused and where it goes on from;
       a Lead (or a Senior Lead) reads what was done and gives one of two answers */
    function signPanel(L, t, f, R) {
      const sg = R.sign; const st = f ? arr(f.steps) : []; const n = st.length; const k = sg.whole ? n : (sg.i || 0) + 1; const s = sg.whole ? null : st[sg.i || 0]; const mid = !!s && k < n;
      const prog = n ? `<div class="us-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${k}"><span style="width:${(k / n) * 100}%"></span></div>` : '';
      if (me() === 'op') return `<div class="us-run">${prog}<div class="us-box us-sign"><h3>${ICON.clock} ${L.T('Waiting for the Lead’s sign-off')}</h3><p>${s ? L.T('Step {n} is done.', { n: k }) + ' ' : ''}${mid ? L.T('You carry on from step {m} once the Lead signs it off.', { m: k + 1 }) : L.T('The task is done once the Lead signs it off.')}</p></div><div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="nav" data-to="tasks">${L.T('Back to tasks')}</button></div></div>`;
      const u = s && s.type === 'reading' ? (s.unit || (s.sensorKind ? VM().unitOf(s.sensorKind) : '')) : ''; const proof = s ? `${s.type === 'reading' && R.val[s.id] != null && R.val[s.id] !== '' ? `<dl class="us-kv us-kv-1"><div><dt>${L.N(s.sensorKind || s.text)}</dt><dd class="us-num">${esc(R.val[s.id])}${u ? ' ' + esc(u) : ''}</dd></div></dl>` : ''}${R.photo[s.id] ? `<p class="us-row-s">${chip('us-c-info', L.T('With a photo'))}</p>` : ''}` : entered(L, f, R);
      return `<div class="us-run">${prog}<div class="us-box us-sign"><h3>${L.T('Waiting for your sign-off')}</h3><p>${s ? L.T('The Operator finished step {n} of {m}.', { n: k, m: n }) : L.T('The Operator finished the task.')}</p></div>${s ? `<p class="us-step">${L.N(s.text)}</p>` : ''}${proof}<div class="us-foot"><button type="button" class="us-btn" data-act="so-back">${L.T('Send it back')}</button><button type="button" class="us-btn us-primary" data-act="so-ok">${L.T('Sign off')}</button></div></div>`;
    }

    /* what a person entered while doing the steps, on the Done screen: each reading with its name and its unit. A step that names no
       kind of reading is called by its own words, and its unit is the one those words end with: "... from the gauge (bar)" */
    const entered = (L, flow, R) => { const rows = arr(flow && flow.steps).filter((s) => s.type === 'reading' && R && R.val && R.val[s.id] != null && R.val[s.id] !== '').map((s) => { const u = s.unit || (s.sensorKind ? VM().unitOf(s.sensorKind) : (/\(([^()]{1,14})\)\s*$/.exec(String(s.text || '')) || [])[1] || '');
      return `<li><span>${L.N(s.sensorKind || s.text)}</span><span class="us-num">${esc(R.val[s.id])}${u ? ' ' + esc(u) : ''}</span></li>`; });
      return rows.length ? `<h3 class="us-h">${L.T('Readings you entered')}</h3><ul class="us-plain us-entered">${rows.join('')}</ul>` : ''; };

    /* the processes of the plant, grouped by stage in the order of the stages: each stage is named once */
    function upList(L, list, act) {
      const vm = VM(); const iss = openIssues(); const td = todays();
      const att = (u) => iss.some((x) => issueAt(x, u)) || td.some((t) => t.today.state !== 'later' && taskAt(t, u.ids));
      const G = [{ g: 'att', label: 'Needs attention', min: 1, of: (u) => (att(u) ? 'y' : null), opts: [{ v: 'y', label: L.T('Needs attention') }] }, stageGroup(L, (u) => u.stage)];
      const hit = facet(list, vm.ups, G); const shown = [].concat(...vm.stages.map((sg) => hit.filter((u) => u.stage === sg.key)), hit.filter((u) => !vm.stages.some((sg) => sg.key === u.stage))); let last = null; let body = '';
      shown.forEach((u) => { if (u.stage !== last) { body += `${last === null ? '' : '</div>'}<h3 class="us-sh">${L.N(vm.stageLabel(u.stage))}</h3><div class="us-list">`; last = u.stage; } body += upRow(L, u, act); });
      if (shown.length) body += '</div>';
      if (vm.loose.eq.length && !factive(list)) body += `<h3 class="us-sh">${L.T('Other equipment')}</h3><div class="us-list">${row(act || 'up', { id: '@loose' }, `<span class="us-row-t">${L.T('Other equipment')}</span><span class="us-row-s">${infoChip(L.T('In no process'))}${infoChip(L.T('{n} equipment', { n: vm.loose.eq.length }))}</span>`, '')}</div>`;
      return fbar(L, list, G, vm.ups.length, shown.length) + (shown.length || !factive(list) ? body : fnone(L, list));
    }
    function slipCards(L) {
      /* an issue has slipped only once its time to start has passed with nobody on it. A Caution has no such time, so it never slips */
      const vm = VM(); const lateT = vm.today.filter((t) => t.today.state === 'overdue' && !trun(t.id).fin); const iss = openIssues().filter((x) => { const sv = vm.sev(x.band); return ir(x.id).status === 'open' && !!sv && x.openedMin >= sv.start * 60; });
      /* 24 Dec: a late visit is one thing that has slipped */
      const lateV = []; lateT.forEach((t) => { const k = visitKey(t); let g = k ? lateV.find((x) => x.k === k) : null; if (!g) lateV.push(g = { k, ts: [] }); g.ts.push(t); });
      const items = lateV.map((g) => ({ k: 'task', t: g.ts[0], g })).concat(iss.map((x) => ({ k: 'issue', x })));
      const G = [{ g: 'what', label: 'What slipped', of: (it) => it.k, opts: [{ v: 'task', label: L.T('Late tasks') }, { v: 'issue', label: L.T('Issues nobody has started') }] }];
      const shown = facet('slip', items, G);
      const li = (cls, a, b, c) => `<li class="${cls}"><b>${a}</b><span class="us-tl-t">${b}</span><span>${c}</span></li>`;
      const more = (k, inner) => `<details class="us-all" data-keep="${k}"${S().open[k] ? ' open' : ''}><summary>${L.T('How it got here')}</summary>${inner}</details>`;
      /* v8: routine work follows the day. A late visit was in the Operator's morning message; the Lead hears the next morning, or
         the same afternoon when the visit's process is Critical; the Senior Lead once it is twice late. There is no ladder of reminders */
      /* every time on this card is counted from when the work was due: how late it is, when it became late, when it is twice late */
      const tCard = (t, g) => { const many = !!g && g.ts.length > 1; const h = t.today.lateH; const span = vm.lateSpanH(t); const twice = vm.twiceLateH(t);
        const rid = many ? 'v:' + g.k : t.id;
        const head = many ? `<span class="us-row-t">${L.T('One visit: {n} jobs', { n: g.ts.length })}</span><span class="us-row-s">${chip('us-c-late', L.T('late by {t}', { t: L.dur(h) }))}${visitWhere(L, g)}</span>` : `<span class="us-row-t">${L.N(t.name)}</span><span class="us-row-s">${chip('us-c-late', L.T('late by {t}', { t: L.dur(h) }))}${where(L, t)}</span>`;
        return `<article class="us-card${many ? ' us-card-visit' : ''}"><header>${head}</header><div class="us-card-a us-card-a1">${many ? `<button type="button" class="us-btn us-primary" data-act="visit-go" data-k="${esc(g.k)}">${L.T('Open it')}</button>` : `<button type="button" class="us-btn us-primary" data-act="task" data-id="${t.id}">${L.T('Open it')}</button>`}</div>`
          + more('sl:' + rid, `<ul class="us-tl us-tl-3">${li('is-past', L.T('In the Operator’s morning message'), '', '')}${li(h >= span ? 'is-past is-you' : 'is-next', L.T('Late'), L.T('{t} after it was due', { t: L.dur(span) }), L.T(leadOff(t) ? 'The Lead is not told: that message is turned off.' : critical(t) ? 'The Lead is told the same afternoon' : 'The Lead is told the next morning'))}${li(h >= twice ? 'is-past' : 'is-next', L.T('Twice late'), L.T('{t} after it was due', { t: L.dur(twice) }), L.T('The Senior Lead is told'))}</ul><p class="us-sub">${L.T('Nothing else reminds: one message in the morning, one check in the afternoon.')}</p>`) + '</article>'; };
      const iCard = (x) => { const sv = vm.sev(x.band); const w = vm.who(x.band); const h = x.openedMin / 60; const p = (v) => (h >= v ? 'is-past' : 'is-next');
        return `<article class="us-card"><header><span class="us-row-t">${L.N(x.title)}</span><span class="us-row-s">${sevChip(L, x.band)}${chip('us-c-new', L.T('Not started'))}${helpChip(L, x)}${tag(x.tag)}<span class="us-ago">${agoText(L, x.openedMin)}</span></span></header><div class="us-card-a us-card-a1"><button type="button" class="us-btn us-primary" data-act="issue" data-id="${x.id}">${L.T('Open it')}</button></div>`
          + more('sl:' + x.id, sv ? `<ul class="us-tl us-tl-3">${li('is-past', L.T('When it opens'), '', L.N(w.now))}${li(p(sv.start), L.T('Not started in {t}', { t: L.dur(sv.start) }), '', L.NC(w.start))}${li(p(sv.fix), L.T('Not fixed in {t}', { t: L.dur(sv.fix) }), '', L.NC(w.fix))}${li(p(sv.fix * 2), L.T('Not fixed in {t}', { t: L.dur(sv.fix * 2) }), '', L.NC(w.twice))}</ul><p class="us-sub">${L.T('The times follow its severity: {band}.', { band: x.band === 'emergency' ? `${L.T('Major')} \u00b7 ${L.T('Emergency')}` : L.T(cap(x.band)) })}</p>` : `<p class="us-note">${L.T('Shown in the app and the morning email. Nobody is reminded.')}</p>`) + '</article>'; };
      return `<h2 class="us-h">${L.T('Slipping')} · ${items.length}</h2>` + (items.length ? fbar(L, 'slip', G, items.length, shown.length) + shown.map((it) => (it.k === 'task' ? tCard(it.t, it.g) : iCard(it.x))).join('') : `<p class="us-quiet">${L.T('Nothing has slipped.')}</p>`);
    }
    /* one process, or one piece of equipment: what is open there, what is due there, what it holds */
    function place(L, level, id) {
      const vm = VM(); const u = level === 'up' ? vm.upOf(id) : null; const e = level === 'eq' ? vm.eqById(id) : null; if (!u && !e) return `<p class="us-quiet">${L.T('This is no longer part of the plant.')}</p>`;
      const ids = u ? u.ids : [e.id]; const loose = u && u.id === '@loose';
      const iss = openIssues().filter((x) => (u ? issueAt(x, u) : x.eqId === e.id)); const td = todays().filter((t) => taskAt(t, ids));
      /* on a process the equipment list already says Running or Stopped, so Run status is not listed again, and each reading names its equipment */
      const sens = u ? u.sensors.filter((s) => !(s.kind === 'status' && s.name === 'Run status')) : vm.sensorsAt(ids);
      let head;
      if (loose) head = `<header class="us-pagehead"><h2>${L.T('Other equipment')}</h2><p class="us-row-s">${infoChip(L.T('In no process'))}${infoChip(L.T('{n} equipment', { n: u.eq.length }))}</p></header>`;
      else if (u) head = `<header class="us-pagehead"><h2>${tag(u.tag)} ${L.N(u.typeName)}</h2>${u.name && u.name !== u.typeName ? `<p class="us-row-n">${esc(u.name)}</p>` : ''}<p class="us-row-s">${chip('us-c-what', L.T('Process'))}${stageChip(L, vm, u.stage)}</p></header>`;
      else { const inUps = vm.upsOf(e.id); const up = inUps.length > 1 ? null : e.upId && e.upId !== '@loose' && e.upId !== e.id ? vm.upOf(e.upId) : null;
        head = `<header class="us-pagehead"><h2>${tag(e.tag)} ${L.N(e.typeName)}</h2>${e.name && e.name !== e.typeName ? `<p class="us-row-n">${esc(e.name)}</p>` : ''}<p class="us-row-s">${chip('us-c-what', L.T('Equipment'))}${runChip(L, runNow(e))}</p></header>`
          + (up ? `<div class="us-list us-partof">${row('up', { id: up.id }, `<span class="us-row-k">${L.T('Part of the process')}</span><span class="us-row-t">${tag(up.tag)} ${L.N(up.typeName)}</span>`, '')}</div>` : '')
          + (inUps.length > 1 ? `<h3 class="us-h">${L.T('Takes part in')} · ${inUps.length}</h3><div class="us-list us-partof">${inUps.map((q) => row('up', { id: q.id }, `<span class="us-row-t">${tag(q.tag)} ${L.N(q.typeName)}</span>`, '')).join('')}</div>` : ''); }
      const eqs = u ? (u.self ? [u.self] : []).concat(u.eq) : [];
      return head
        + `<h3 class="us-h">${L.T('Open here')} · ${iss.length}</h3>${iss.length ? `<div class="us-list">${iss.map((x) => issueRow(L, x)).join('')}</div>` : `<p class="us-quiet">${L.T('Nothing open here.')}</p>`}`
        + `<h3 class="us-h">${L.T('Due here')} · ${lines(td)}</h3>${td.length ? `<div class="us-list">${visitRows(L, td, (t) => taskRow(L, t))}</div>` : `<p class="us-quiet">${L.T('Nothing is due here today.')}</p>`}`
        + (u ? `<h3 class="us-h">${L.T('Equipment')} · ${eqs.length}</h3><div class="us-list">${eqs.map((q) => eqRowHtml(L, q)).join('')}</div>` : '')
        + `<h3 class="us-h">${L.T('Readings here')} · ${sens.length}</h3>${sens.length ? `<ul class="us-plain">${sens.map((s) => sensorLi(L, s, !!u)).join('')}</ul>` : `<p class="us-quiet">${L.T(u && u.sensors.length ? 'No other readings here.' : 'No sensors here.')}</p>`}`
        + (loose ? '' : `<div class="us-foot us-foot-1"><button type="button" class="us-btn" data-act="r-here" data-level="${level}" data-id="${esc(id)}">${ICON.report} ${L.T('Report a problem here')}</button></div>`);
    }

    /* ── search: runs from two characters, in any of the four languages ── */
    function plantIx() { const k = arr(S().access).join('|'); if (!I.pix || I.pixKey !== k) { const all = plants(); I.pix = F().index({ also: arr(S().access).map((key) => all.find((p) => p.key === key)).filter(Boolean) }, word); I.pixKey = k; } return I.pix; }
    function searchBody(L) {
      const vm = VM(); const q = S().q; const f = F();
      if (!f.enough(q)) {
        const rec = arr(S().recent);
        return `<p class="us-hint" role="status">${L.T('Type 2 or more letters to search.')} ${L.T('It looks in {plant}: its open issues, stages, processes and equipment.', { plant: `<b>${esc(vm.plant.name)}</b>` })}</p>`
          + (rec.length ? `<h3 class="us-h">${L.T('Recent')}</h3><div class="us-chips">${rec.map((r) => `<button type="button" class="us-fc" data-act="q-set" data-q="${esc(r)}">${ICON.clock}<span>${esc(r)}</span></button>`).join('')}</div>` : '');
      }
      /* an open issue is found by its title, as written or as the screens say it in another language. Issues are listed first */
      const titles = (x) => [x.title].concat(['hi', 'mr', 'ta'].map((l) => word(String(x.title), l)).filter(Boolean));
      const hits = openIssues().filter((x) => f.holds(q, titles(x))).map((x) => ({ level: 'issue', id: x.id })).concat(f.query(ixOf(vm), q).hits);
      if (many()) f.query(plantIx(), q).hits.forEach((h) => { if (h.id !== vm.key) hits.push(h); });
      if (!hits.length) { const eg = [(vm.ups[0] || {}).tag, (vm.eqs.find((e) => !e.isUp) || {}).typeName, (vm.stages[0] || {}).label].filter(Boolean);
        return `<div class="us-quiet us-none"><p>${L.T('Nothing matches “{q}”', { q: esc(q.trim()) })}</p>${eg.length ? `<p class="us-note">${L.T('Try a tag, a kind of equipment or a stage')}: ${eg.map((x, i) => (i ? L.N(x) : esc(x))).join(', ')}</p>` : ''}<button type="button" class="us-btn" data-act="ask" data-q="${esc(q.trim())}">${ICON.spark} ${L.T('Ask the assistant')}</button></div>`; }
      const LEVELS = [['issue', 'Issues'], ['stage', 'Stages'], ['up', 'Processes'], ['eq', 'Equipment'], ['plant', 'Plants']];
      const G = [{ g: 'lvl', label: 'Search in', one: true, all: true, of: (h) => h.level, opts: LEVELS.map(([v, l]) => ({ v, label: L.T(l) })) }];
      const shown = facet('search', hits, G); const mk = f.marker(q); const sel = fsel('search', 'lvl')[0] || null; const lg = lang();
      const nm = (text) => { const s = word(String(text), lg); const r = mk(s == null ? String(text) : s); if (s == null && lg !== 'en') { L.miss++; return { html: `<span class="us-en" lang="en">${r.html}</span>`, hit: r.hit }; } return r; };
      const op = S().role === 'op';   /* stage and criticality are not on an Operator's rows */
      const via = (h, hit) => (!hit && h.via ? `<span class="us-via">${L.T('Matches “{w}”', { w: esc(h.via.t) })}</span>` : '');
      const one = (h) => {
        if (h.level === 'issue') { const x = issueOf(h.id); if (!x) return ''; const a = nm(x.title); return row('issue', { id: x.id }, `<span class="us-row-t">${a.html}</span><span class="us-row-s">${tag(x.tag)}${statusChip(L, x)}${helpChip(L, x)}</span>`, sevChip(L, x.band)); }
        if (h.level === 'stage') { const sg = vm.stages.find((x) => x.key === h.id); if (!sg) return ''; const a = nm(sg.label); const neq = new Set(sg.ups.flatMap((u) => u.ids)).size; const iss = openIssues().filter((x) => x.stage === sg.key);
          return row('stage', { id: sg.key }, `<span class="us-row-t">${a.html}</span><span class="us-row-s">${infoChip(L.T('{n} processes', { n: sg.ups.length }))}${infoChip(L.T('{n} equipment', { n: neq }))}</span>${via(h, a.hit)}`, iss.length ? sevChip(L, iss[0].band) : ''); }
        if (h.level === 'up') { const u = vm.upOf(h.id); if (!u) return ''; const a = mk(u.tag); const b = nm(u.typeName); const c = u.name && u.name !== u.typeName ? mk(u.name) : null; const iss = openIssues().filter((x) => issueAt(x, u));
          return row('up', { id: u.id }, `<span class="us-row-t"><span class="us-tag">${a.html}</span> ${b.html}</span>${c ? `<span class="us-row-n">${c.html}</span>` : ''}<span class="us-row-s">${op ? '' : stageChip(L, vm, u.stage) + critChip(L, u.tier)}${infoChip(L.T('{n} equipment', { n: u.ids.length }))}</span>${via(h, a.hit || b.hit || !!(c && c.hit))}`, iss.length ? sevChip(L, iss[0].band) : ''); }
        if (h.level === 'eq') { const e = vm.eqById(h.id); if (!e) return ''; const a = mk(e.tag); const b = nm(e.typeName); const c = e.name && e.name !== e.typeName ? mk(e.name) : null; const up = e.upId && e.upId !== '@loose' ? vm.upOf(e.upId) : null; const iss = openIssues().filter((x) => x.eqId === e.id);
          return row('eq', { id: e.id }, `<span class="us-row-t"><span class="us-tag">${a.html}</span> ${b.html}</span>${c ? `<span class="us-row-n">${c.html}</span>` : ''}<span class="us-row-s">${runChip(L, runNow(e))}${up ? infoChip(L.T('in {where}', { where: esc(up.tag) })) : infoChip(L.T('In no process'))}${op ? '' : stageChip(L, vm, e.stage) + critChip(L, e.tier)}</span>${via(h, a.hit || b.hit || !!(c && c.hit))}`, iss.length ? sevChip(L, iss[0].band) : ''); }
        const p = plants().find((x) => x.key === h.id); if (!p) return ''; const a = mk(p.name);
        return row('plant-go', { id: p.key }, `<span class="us-row-t">${a.html}</span><span class="us-row-s">${infoChip(esc(p.type))}${chip(p.state === 'live' ? 'us-c-on' : 'us-c-info', L.T(p.state === 'live' ? 'Live' : 'Being set up'))}</span>${via(h, a.hit)}`, '');
      };
      const groups = LEVELS.map(([lv, title]) => {
        const hs = shown.filter((h) => h.level === lv); if (!hs.length) return ''; const k = 's:' + lv; const few = sel ? 60 : 4; const list = S().open[k] ? hs.slice(0, 60) : hs.slice(0, few);
        return `<h3 class="us-h">${L.T(title)} · ${hs.length}</h3><div class="us-list">${list.map(one).join('')}${hs.length > few ? `<button type="button" class="us-more" data-act="more" data-k="${k}">${S().open[k] ? L.T('Show less') : L.T('Show all') + ' · ' + hs.length}</button>` : ''}</div>`; }).join('');
      /* a search that found an issue can be put to the assistant as it is: it answers with that issue */
      const ask = shown.some((h) => h.level === 'issue') ? `<p class="us-alt"><button type="button" class="us-lnk" data-act="ask" data-q="${esc(q.trim())}">${L.T('Ask the assistant')}</button></p>` : '';
      return fbar(L, 'search', G, hits.length, shown.length, { plain: true }) + `<div class="us-res">${groups}</div>${ask}`;
    }

    /* ── the assistant ── */
    function ansHtml(L, a) {
      const vm = VM(); const op = S().role === 'op';   /* stage, criticality and kind of work are not on an Operator's rows */
      const src = (...ns) => `<p class="us-ai-src"><span>${L.T('From')}</span>${ns.map((n) => chip('us-c-src', L.T(n))).join('')}</p>`;
      const cut = (xs, max, fn) => xs.slice(0, max).map(fn).join('') + (xs.length > max ? `<p class="us-ai-more">${L.T('and {n} more', { n: xs.length - max })}</p>` : '');
      const lst = (xs, max, fn) => (xs.length ? `<div class="us-list">${xs.slice(0, max).map(fn).join('')}</div>${xs.length > max ? `<p class="us-ai-more">${L.T('and {n} more', { n: xs.length - max })}</p>` : ''}` : '');
      const obj = (p) => (!p ? null : p.level === 'up' ? vm.upOf(p.id) : p.level === 'eq' ? vm.eqById(p.id) : p.level === 'stage' ? vm.stages.find((s) => s.key === p.id) || null : null);
      const ids = (p) => { const o = obj(p); if (!o) return null; return p.level === 'up' ? o.ids : p.level === 'eq' ? [o.id] : [].concat(...o.ups.map((u) => u.ids)); };
      const label = (p) => { const o = obj(p); return !o ? '' : p.level === 'stage' ? `<b>${L.N(o.label)}</b>` : `${tag(o.tag)} <b>${L.N(o.typeName)}</b>`; };
      const sensFor = (b) => { let ss = []; if (b.place) ss = vm.sensorsAt(ids(b.place) || []); else if (b.places) ss = vm.sensorsAt([].concat(...b.places.map((p) => ids(p) || []))); else ss = vm.sensorsAt(vm.eqs.map((e) => e.id)); return b.reading ? ss.filter((s) => s.name === b.reading) : ss; };
      const one = (r) => (r.type === 'issue' ? issueRow(L, issueOf(r.id)) : r.n > 1 ? visitRows(L, visitOf(taskOf(r.id)).filter((t) => !trun(t.id).fin), (t) => taskRow(L, t)) : taskRow(L, taskOf(r.id)));
      const lstT = (ts, max) => { const f = firstLines(ts, max); return ts.length ? `<div class="us-list">${visitRows(L, f.ts, (t) => taskRow(L, t))}</div>${f.more > 0 ? `<p class="us-ai-more">${L.T('and {n} more', { n: f.more })}</p>` : ''}` : ''; };
      const helpText = `<p>${L.T('I know {plant}: its stages, processes, equipment and sensors, what is open and what is due, the steps of each task, the limits on each reading, and who is told when something slips.', { plant: `<b>${esc(vm.plant.name)}</b>` })}</p><p class="us-note">${L.T('I only read. I change nothing by myself: where there is something to do, I give you the button that opens it.')}</p>`;
      if (a.a === 'brief') {
        const rk = pressing(); if (!rk.length) return `<p>${L.T(lead() ? 'Nothing has slipped.' : 'Nothing needs you right now.')}</p>` + src('Open issues', 'Tasks today');
        return `<p class="us-ai-k">${L.T('Most pressing now')}</p><div class="us-list">${one(rk[0])}</div><p>${whyText(L, rk[0])}</p>` + (rk.length > 1 ? `<p class="us-ai-k">${L.T('After that')}</p>${lst(rk.slice(1), 3, one)}` : '') + src('Open issues', 'Tasks today', 'Who is told and when');
      }
      if (a.a === 'issues') {
        let xs = openIssues(); if (a.band) xs = xs.filter((x) => x.band === a.band); const pi = ids(a.place);
        if (a.place) xs = xs.filter((x) => (pi && x.eqId && pi.includes(x.eqId)) || (a.place.level === 'up' && x.upId === a.place.id) || (a.place.level === 'stage' && x.stage === a.place.id));
        const headTxt = a.place ? L.T('Open at {where}: {n}', { where: label(a.place), n: xs.length }) : a.band ? `${sevChip(L, a.band)} ${L.T('Open issues: {n}', { n: xs.length })}` : L.T('Open issues: {n}', { n: xs.length });
        return `<p>${headTxt}</p>${lst(xs, 5, (x) => issueRow(L, x))}` + src('Open issues');
      }
      if (a.a === 'tasks') {
        let ts = todays(); const pi = ids(a.place); if (pi) ts = ts.filter((t) => taskAt(t, pi)); const n = (s) => lines(ts.filter((t) => t.today.state === s));
        return `<p>${a.place ? L.T('Due at {where} today: {n}', { where: label(a.place), n: lines(ts) }) : L.T('Tasks today: {n}', { n: lines(ts) })}</p>${ts.length ? `<p class="us-row-s">${n('overdue') ? chip('us-c-late', `${L.T('Late')}: ${n('overdue')}`) : ''}${n('now') ? chip('us-c-now', `${L.T('Due now')}: ${n('now')}`) : ''}${n('later') ? chip('us-c-time', `${L.T('Later today')}: ${n('later')}`) : ''}</p>` : ''}${lstT(ts, 5)}` + src('Tasks today');
      }
      if (a.a === 'late') {
        const lt = todays().filter((t) => t.today.state === 'overdue'); const is = openIssues().filter((x) => { const sv = vm.sev(x.band); return ir(x.id).status === 'open' && sv && x.openedMin >= sv.start * 60; });
        if (!lt.length && !is.length) return `<p>${L.T('Nothing is late.')}</p>` + src('Tasks today', 'Who is told and when');
        return (lt.length ? `<p>${L.T('Late tasks')}: ${lines(lt)}</p>${lstT(lt, 4)}` : '') + (is.length ? `<p>${L.T('Issues past the time they should have been started')}: ${is.length}</p>${lst(is, 4, (x) => issueRow(L, x))}` : '') + src('Tasks today', 'Open issues', 'Who is told and when');
      }
      if (a.a === 'place' || a.a === 'places') {
        if (a.a === 'places') { const os = a.places.map((p) => ({ p, o: obj(p) })).filter((x) => x.o);
          return `<p>${L.T('That matches more than one')}: ${os.length + (a.more || 0)}</p><div class="us-list">${os.slice(0, 8).map(({ p, o }) => (p.level === 'eq' ? eqRowHtml(L, o, 'eq', { where: true }) : p.level === 'up' ? upRow(L, o) : row('stage', { id: o.key }, `<span class="us-row-t">${L.N(o.label)}</span><span class="us-row-s">${infoChip(L.T('{n} processes', { n: o.ups.length }))}</span>`, ''))).join('')}</div>${os.length + (a.more || 0) > 8 ? `<p class="us-ai-more">${L.T('and {n} more', { n: os.length + (a.more || 0) - 8 })}</p>` : ''}` + src('Plant structure'); }
        const p = a.place; const o = obj(p); if (!o) return `<p>${L.T('I could not find that in {plant}.', { plant: esc(vm.plant.name) })}</p>`;
        if (p.level === 'stage') return `<p>${label(p)} ${infoChip(L.T('{n} processes', { n: o.ups.length }))}${infoChip(L.T('{n} equipment', { n: new Set(o.ups.flatMap((u) => u.ids)).size }))}</p>${lst(o.ups, 6, (u) => upRow(L, u))}<div class="us-ai-act"><button type="button" class="us-btn" data-act="stage" data-id="${esc(o.key)}">${L.T('Show them in the plant')}</button></div>` + src('Plant structure', 'Open issues');
        const pi = ids(p); const iss = openIssues().filter((x) => (p.level === 'up' ? issueAt(x, o) : x.eqId === o.id)); const td = todays().filter((t) => taskAt(t, pi)); const ss = vm.sensorsAt(pi);
        return `<p>${label(p)}</p><p class="us-row-s">${chip('us-c-what', L.T(p.level === 'up' ? 'Process' : 'Equipment'))}${p.level === 'eq' ? runChip(L, runNow(o)) : ''}${op ? '' : stageChip(L, vm, o.stage) + critChip(L, o.tier)}${p.level === 'up' ? infoChip(L.T('{n} equipment', { n: o.ids.length })) : ''}${infoChip(L.T('Sensors: {n}', { n: ss.length }))}</p>`
          + `<p>${L.T('Open here')}: ${iss.length} · ${L.T('Due here')}: ${lines(td)}</p>${lst(iss, 2, (x) => issueRow(L, x))}${lstT(td, 2)}`
          + (ss.length ? `<ul class="us-plain">${cut(ss, 4, (s) => sensorLi(L, s, p.level === 'up'))}</ul>` : '')
          + `<div class="us-ai-act"><button type="button" class="us-btn" data-act="${p.level}" data-id="${esc(o.id)}">${L.T('Open it')}</button></div>` + src('Plant structure', 'Readings', 'Open issues', 'Tasks today');
      }
      if (a.a === 'readings') {
        const ss = sensFor(a); if (!ss.length) return `<p>${a.reading ? L.T('No sensor reads {r} there.', { r: `<b>${L.N(a.reading)}</b>` }) : L.T('No sensors there.')}</p>` + src('Plant structure');
        return `<p>${a.place ? L.T('Readings at {where}: {n}', { where: label(a.place), n: ss.length }) : a.reading ? `<b>${L.N(a.reading)}</b> · ${L.T('Sensors: {n}', { n: ss.length })}` : L.T('Sensors: {n}', { n: ss.length })} ${chip('us-c-sample', L.T('Sample'))}</p><ul class="us-plain">${cut(ss, 8, (s) => sensorLi(L, s, !(a.place && a.place.level === 'eq')))}</ul>` + src('Readings');
      }
      if (a.a === 'limits') {
        const ss = sensFor(a).filter((s) => vm.limitsOf(s.id).length); if (!ss.length) return `<p>${L.T('No limits are set there yet.')}</p>` + src('Limits');
        const line = (s, l) => { const st = s.kind === 'status' || l.kind === 'status'; return BANDS.filter((b) => l.bands[b] != null).map((b) => `<span class="us-lim-p">${sevChip(L, b)} <span class="us-num">${st ? L.T(l.below ? 'when OFF' : 'when ON') : L.T(l.below ? 'below {v}' : 'above {v}', { v: esc(vm.fmtVal(l.bands[b], l.unit || s.unit, l.kind || s.kind)) })}</span></span>`).join(''); };
        return `<p>${a.place ? L.T('Limits at {where}', { where: label(a.place) }) : L.T('Limits')}</p><ul class="us-plain us-lim">${cut(ss, 5, (s) => `<li><span>${tag(s.eqTag)} ${L.N(s.name)}</span><span class="us-lim-b">${vm.limitsOf(s.id).map((l) => `<span>${line(s, l)}</span>`).join('')}</span></li>`)}</ul>` + src('Limits');
      }
      if (a.a === 'who') { const x = a.issueId ? issueOf(a.issueId) : null; const band = x ? x.band : a.band; const w = vm.who(band);
        return `<p>${x ? `${L.N(x.title)} ` : ''}${sevChip(L, band)}</p><p>${L.T('When it opens')}: ${L.N(w.now) || L.T('Shown in the app and the morning email. Nobody is reminded.')}</p>${whoLines(L, { band })}` + src('Who is told and when'); }
      if (a.a === 'steps' || a.a === 'often') { const t = taskOf(a.taskId); if (!t) return `<p>${L.T('I could not find that in {plant}.', { plant: esc(vm.plant.name) })}</p>`; const st = t.flow ? arr(t.flow.steps) : [];
        const often = `<p class="us-row-s">${op ? '' : kindChip(L, t.wt) + critChip(L, t.tier)}${infoChip(`${L.T('How often')}: ${t.basis === 'calendar' ? L.every(t.every, t.everyText) : L.N(cap(t.everyText))}`)}</p>`;
        return `<p><b>${L.N(t.name)}</b></p>${often}` + (a.a === 'steps' ? (st.length ? `<ol class="us-ai-steps">${cut(st, 12, (s) => `<li>${L.N(s.text)}</li>`)}</ol>` : `<p>${L.T('No steps are written for this task yet.')}</p>`) : '')
          + `<div class="us-ai-act"><button type="button" class="us-btn" data-act="task" data-id="${esc(t.id)}">${L.T('Open the task')}</button></div>` + src('Task steps'); }
      if (a.a === 'why' || a.a === 'causes') { const x = issueOf(a.issueId); if (!x) return `<p>${L.T('I could not find that in {plant}.', { plant: esc(vm.plant.name) })}</p>`;
        const body = a.a === 'why' ? `<div class="us-box">${firedHtml(L, x)}</div>` : (x.causes.length ? `<p>${L.T('Causes to check')}: ${x.causes.length}</p><ul class="us-plain">${cut(x.causes, 6, (c) => `<li><span>${L.N(c.name)}</span>${c.fix ? infoChip(L.T('Fix: {n} steps', { n: c.fix.steps.length })) : ''}</li>`)}</ul>` : `<p>${L.T(lead() ? 'No causes are listed for this issue yet.' : 'No causes are listed for this issue yet. Tell the Lead what you found.')}</p>`);   /* a Lead is not told to tell the Lead */
        return `<p><b>${L.N(x.title)}</b></p><p class="us-row-s">${sevChip(L, x.band)}${statusChip(L, x)}${tag(x.tag)}${op ? '' : critChip(L, x.tier)}</p>${body}<div class="us-ai-act"><button type="button" class="us-btn" data-act="issue" data-id="${esc(x.id)}">${L.T('Open the issue')}</button></div>` + src(a.a === 'why' ? 'Limits' : 'Causes and fixes', 'Open issues'); }
      if (a.a === 'count') { const c = vm.counts;
        return `<p>${L.T('{plant} has:', { plant: `<b>${esc(vm.plant.name)}</b>` })}</p><p class="us-row-s">${infoChip(L.T('Stages: {n}', { n: vm.stages.length }))}${infoChip(L.T('{n} processes', { n: vm.ups.length }))}${infoChip(L.T('{n} equipment', { n: vm.eqCount }))}${infoChip(L.T('Sensors: {n}', { n: vm.sensCount }))}${infoChip(L.T('Tasks set up: {n}', { n: c.taskLines }))}${infoChip(L.T('Alerts set up: {n}', { n: c.alerts + c.across }))}</p>` + src('Plant structure'); }
      if (a.a === 'explain') {
        if (a.what === 'criticality') return `<p>${L.T('Criticality says how much the plant depends on a process. Work on a Critical process comes first, and if it is late the Lead hears the same afternoon.')}</p>` + src('Who is told and when');
        const li = ['emergency', 'major', 'minor', 'caution'].map((b) => { const sv = vm.sev(b); return `<li><span>${sevChip(L, b)}</span><span class="us-lim-b">${sv ? `<span>${L.T('Not started in {t}', { t: L.dur(sv.start) })}</span><span>${L.T('Not fixed in {t}', { t: L.dur(sv.fix) })}</span>` : `<span>${L.T('Nobody is reminded')}</span>`}</span></li>`; }).join('');
        return `<p>${L.T('Severity says how bad a problem is. It comes from the limit that was crossed, and it sets who is told and how fast.')}</p><ul class="us-plain us-lim">${li}</ul>` + src('Who is told and when');
      }
      if (a.a === 'report') return `<p>${L.T('You can report a problem yourself. Pick where it is, then what you see.')}</p><div class="us-ai-act">${a.place && obj(a.place) && a.place.level !== 'stage' ? `<button type="button" class="us-btn us-primary" data-act="r-here" data-level="${a.place.level}" data-id="${esc(a.place.id)}">${L.T('Report a problem here')}</button>` : `<button type="button" class="us-btn us-primary" data-act="nav" data-to="report">${L.T('Report a problem')}</button>`}</div>`;
      if (a.a === 'help') return helpText;
      return `<p>${L.T('I could not find that in {plant}.', { plant: `<b>${esc(vm.plant.name)}</b>` })}</p>${helpText}`;
    }
    function ctxLabel(L) {
      const c = S().ai.ctx; const vm = VM(); if (!c) return '';
      if (c[0] === 'up') { const u = vm.upOf(c[1]); return u && u.id !== '@loose' ? `${tag(u.tag)} ${L.N(u.typeName)}` : ''; }
      if (c[0] === 'eq') { const e = vm.eqById(c[1]); return e ? `${tag(e.tag)} ${L.N(e.typeName)}` : ''; }
      if (c[0] === 'issue') { const x = issueOf(c[1]); return x ? L.N(x.title) : ''; }
      if (c[0] === 'task') { const t = taskOf(c[1]); return t ? L.N(t.name) : ''; }
      return '';
    }

    const SCREEN = {
      home(L) {
        const vm = VM(); const iss = openIssues(); const td = todays(); const role = S().role;
        if (role === 'client') return clientHome(L);
        const more = (to, n) => (n > 0 ? `<button type="button" class="us-morel" data-act="nav" data-to="${to}">${L.T('{n} more', { n })}${ICON.chev}</button>` : '');
        /* v8: the plant itself is one row away, not the home page. So is the assistant */
        const plantRow = `<div class="us-list us-plantrow">${row('go', { to: 'plant' }, `<span class="us-row-t">${L.T('The plant')}</span><span class="us-row-s">${infoChip(L.T('{n} processes', { n: vm.ups.length }))}${infoChip(L.T('{n} equipment', { n: vm.eqCount }))}</span>`, '')}${row('ask', {}, `<span class="us-row-t">${L.T('Ask about this plant')}</span>`, '')}</div>`;
        const issList = iss.length ? `<h2 class="us-h">${L.T('Open issues')} · ${iss.length}</h2><div class="us-list">${iss.slice(0, 3).map((x) => issueRow(L, x)).join('')}</div>${more('issues', iss.length - 3)}` : '';
        /* a Lead: what an Operator handed over and what someone asked help on come first, then what is past its time, then what is open.
           A Senior Lead reads that a handed-over issue is with the Lead, not that it was handed to them. With several plants: the plants first */
        const handed = iss.filter((x) => ir(x.id).status === 'lead');
        const handList = handed.length ? `<h2 class="us-h">${L.T(me() === 'senior' ? 'With the Lead' : 'Handed to you')} · ${handed.length}</h2><div class="us-list">${handed.map((x) => issueRow(L, x)).join('')}</div>` : '';
        const asked = iss.filter((x) => ir(x.id).status !== 'lead' && askedBelow(ir(x.id)).length);
        const askList = asked.length ? `<h2 class="us-h">${L.T('Help asked')} · ${asked.length}</h2><div class="us-list">${asked.map((x) => issueRow(L, x)).join('')}</div>` : '';
        const so = lead() ? vm.tasks.filter((t) => trun(t.id).sign) : [];
        const soList = so.length ? `<h2 class="us-h">${L.T('Waiting for your sign-off')} · ${so.length}</h2><div class="us-list">${so.map((t) => { const sg = trun(t.id).sign; const nS = t.flow ? arr(t.flow.steps).length : 0; return row('task', { id: t.id }, `<span class="us-row-t">${L.N(t.name)}</span><span class="us-row-s">${where(L, t)}${!sg.whole && nS ? infoChip(L.T('Step {n} of {m}', { n: (sg.i || 0) + 1, m: nS })) : ''}</span>`, ''); }).join('')}</div>` : '';
        if (lead()) return (wide() && many() ? plantsInline(L) : '') + briefCard(L) + soList + handList + askList + slipCards(L) + issList + homeReadings(L) + plantRow;
        /* an Operator: one thing first, then today */
        const fl = firstLines(td, 5);
        const today = td.length ? `<h2 class="us-h">${L.T('Today')} · ${lines(td)}</h2><div class="us-list">${visitRows(L, fl.ts, (t) => taskRow(L, t))}</div>${more('tasks', fl.more)}` : `<h2 class="us-h">${L.T('Today')}</h2><p class="us-quiet">${L.T('Nothing is due today.')}</p>`;
        return briefCard(L) + today + issList + homeReadings(L) + plantRow;
      },
      /* the plant as a person walks it: its processes by stage */
      plant(L) { return `<h2 class="us-h" data-anchor="proc">${L.T('Processes')} · ${VM().ups.length}</h2>` + upList(L, 'home'); },
      /* the full-screen alarm a Major or an Emergency raises on the phone */
      alarm(L, id) {
        const x = issueOf(id); if (!x) return ''; const vm = VM(); const e = x.eqId ? vm.eqById(x.eqId) : null; const name = e && e.name && e.name !== e.typeName ? e.name : x.eqName || '';
        return `<section class="us-alarm us-alarm-${esc(x.band)}" role="alertdialog" aria-label="${L.T('Alarm')}"><p class="us-alarm-k">${sevChip(L, x.band)}</p><h2>${L.N(x.title)}</h2><p class="us-alarm-w">${tag(x.tag)}${name ? ` <span>${esc(name)}</span>` : ''}</p><div class="us-alarm-f">${firedHtml(L, x)}</div>`
          + `<div class="us-alarm-a"><button type="button" class="us-btn us-primary us-big" data-act="alarm-ack" data-id="${esc(x.id)}">${L.T('I am on it')}</button>${me() === 'senior' ? '' : `<button type="button" class="us-btn us-big" data-act="alarm-help" data-id="${esc(x.id)}">${L.T('I need help')}</button>`}<button type="button" class="us-lnk" data-act="alarm-open" data-id="${esc(x.id)}">${L.T('Open the issue')}</button></div></section>`;
      },
      up(L, id) { return place(L, 'up', id); },
      eq(L, id) { return place(L, 'eq', id); },
      search(L) {
        const q = S().q; const ok = F().enough(q);
        return `<div class="us-searchbox"><div class="us-sf"><span class="us-searchicon">${ICON.search}</span><input type="search" data-in="q" value="${esc(q)}" placeholder="${L.T('Stage, process or equipment')}" aria-label="${L.T('Search')}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" class="us-sx" data-act="q-clear" aria-label="${L.T('Clear')}"${q ? '' : ' hidden'}>${ICON.x}</button></div><button type="button" class="us-sgo" data-act="q-go"${ok ? '' : ' disabled'}>${L.T('Search')}</button></div><div class="us-sbody">${searchBody(L)}</div>`;
      },
      issues(L) {
        const all = issues().slice().sort((a, b) => (SEV_RANK[a.band] - SEV_RANK[b.band]) || (a.openedMin - b.openedMin));
        /* "You are on it" holds only what the reader's own role started. A client is told whether the team is on it, never who */
        const cl = me() === 'client'; const stOf = (x) => { const s = issueState(x); return cl ? (s === 'new' || s === 'done' ? s : 'team') : s === 'mine' && starter(ir(x.id)) !== me() ? 'theirs' : s; };
        const G = [{ g: 'st', label: 'Status', of: stOf, opts: cl ? [{ v: 'new', label: L.T('Not started') }, { v: 'team', label: L.T('The team is on it') }, { v: 'done', label: L.T('Closed') }] : [{ v: 'new', label: L.T('Not started') }, { v: 'mine', label: L.T('You are on it') }, { v: 'theirs', label: L.T('Someone else is on it') }, { v: 'lead', label: L.T('With the Lead') }, { v: 'done', label: L.T('Closed') }] },
          { g: 'sev', label: 'Severity', of: (x) => x.band, opts: ['emergency', 'major', 'minor', 'caution'].map((b) => ({ v: b, label: L.T(cap(b)) })) }];
        /* v8: a short list needs no filter row */
        const bar = all.length > 6 || factive('issues'); const shown = bar ? facet('issues', all, G) : all; const open = shown.filter((x) => issueState(x) !== 'done'); const closed = shown.filter((x) => issueState(x) === 'done');
        if (!all.length) return `<p class="us-quiet">${L.T('No issue is open.')}</p>`;
        return (bar ? fbar(L, 'issues', G, all.length, shown.length) : '') + (!shown.length ? fnone(L, 'issues')
          : (open.length ? `<div class="us-list">${open.map((x) => issueRow(L, x)).join('')}</div>` : `<p class="us-quiet">${L.T('No issue is open.')}</p>`) + (closed.length ? `<h2 class="us-h">${L.T('Closed')} · ${closed.length}</h2><div class="us-list">${closed.map((x) => issueRow(L, x)).join('')}</div>` : ''));
      },
      issue(L, id) {
        const vm = VM(); const x = issueOf(id); if (!x) return ''; const r = ir(id); const cause = r.causeId ? x.causes.find((c) => c.id === r.causeId) : null; const ro = S().role === 'client';
        const at = x.eqId && vm.eqById(x.eqId) && !vm.eqById(x.eqId).isUp ? ['eq', x.eqId] : x.upId && x.upId !== '@loose' ? ['up', x.upId] : null;
        const eName = x.eqName && x.eqName !== x.tag ? x.eqName : '';
        /* v8: the problem, where it is, one pill. Stage, criticality and codes are not what an Operator acts on */
        /* the time in the head is when the issue opened, and it says so; the step of a fix is said by the step, not here */
        const opened = x.openedMin <= 0 ? L.T('Opened now') : L.T('Opened {t} ago', { t: L.durMin(x.openedMin) });
        const head0 = `<header class="us-pagehead us-ih us-ih-${esc(x.band)}"><p class="us-row-s">${sevChip(L, x.band)}${ro ? '' : statusChip(L, x, true)}<span class="us-ago">${opened}</span></p><h2>${L.N(x.title)}</h2><p class="us-row-s">${at && !ro ? `<button type="button" class="us-tagb" data-act="${at[0]}" data-id="${esc(at[1])}">${tag(x.tag)}${ICON.chev}</button>` : tag(x.tag)}</p>${eName ? `<p class="us-row-n">${L.N(eName)}</p>` : ''}${arr(x.upIds).length > 1 ? `<p class="us-row-s us-serves"><span class="us-row-k">${L.T('Takes part in')}</span>${x.upIds.map((q) => vm.upOf(q)).filter(Boolean).map((u) => (ro ? tag(u.tag) : `<button type="button" class="us-tagb" data-act="up" data-id="${esc(u.id)}">${tag(u.tag)}</button>`)).join('')}</p>` : ''}</header>`;
        if (ro) return head0 + `<div class="us-box">${firedHtml(L, x)}</div><p class="us-note">${L.T(r.status === 'open' ? 'The plant team has been told.' : DONE.includes(r.status) ? 'This issue is closed.' : 'The plant team is working on it.')}</p>`;
        /* someone under the reader asked for help: it is said under the head in words about them, never as the reader's own line */
        const head = head0 + (DONE.includes(r.status) ? '' : askedBelow(r).map((k) => `<p class="us-okline us-asked">${L.T(ASKED[k])}</p>`).join(''));
        /* who knows and what happens next is one tap away for an Operator, and open for a Lead */
        const told = `<details class="us-all us-told" data-keep="told:${esc(id)}"${S().open['told:' + id] || lead() ? ' open' : ''}><summary>${L.T('Who knows, and what happens next')}</summary><div class="us-box"><p>${L.N(vm.who(x.band).now || '') || L.T('Shown in the app and the morning email. Nobody is reminded.')}</p></div>${whoLines(L, x)}</details>`;
        /* "I need help" goes one step up: an Operator's to the Lead, a Lead's to the Senior Lead. A Senior Lead is not offered it.
           Each role asks for itself, so a Lead can still ask on an issue the Operator asked help on */
        const canAsk = me() === 'op' || me() === 'lead'; const iAsked = helpers(r).includes(me());
        const helpBtn = (cls) => (canAsk ? `<button type="button" class="${cls}" data-act="i-help"${iAsked ? ' disabled' : ''}>${L.T(iAsked ? 'Help asked for' : 'I need help')}</button>` : '');
        /* who is above the person asking, by the plant's own people. A plant with nobody on record (a sample) reads as one that has them */
        const ppl = arr(safe(() => W.V7.people(S().plant), [])); const hasRole = (rr) => !ppl.length || ppl.some((p) => p.role === rr);
        const above = me() === 'lead' ? (hasRole('l4') ? 'senior' : null) : hasRole('l3') ? 'lead' : hasRole('l4') ? 'senior' : null;
        const helpSaid = canAsk && iAsked ? `<p class="us-okline">${ICON.check} ${L.T(above === 'senior' ? 'The Senior Lead has been told that you need help.' : above === 'lead' ? 'The Lead has been told that you need help.' : me() === 'lead' ? 'This plant has no Senior Lead, so nobody else was told.' : 'This plant has no Lead or Senior Lead, so nobody was told.')}</p>` : '';
        const helpLink = (canAsk ? `<p class="us-alt">${helpBtn('us-lnk')}</p>` : '') + helpSaid;
        /* "Not a real problem" asks why first. The issue stays Not started until a reason is picked. Picked by a Lead or a Senior Lead it
           closes at once; picked by an Operator on a Major or an Emergency it goes to the Lead to confirm */
        if (r.status === 'open' && r.asking) return head + `<h3 class="us-h">${L.T('Why is it not a real problem?')}</h3><div class="us-list">${WHY.map((w) => row('i-why', { why: w[0] }, `<span class="us-row-t">${L.T(w[1])}</span>`, '')).join('')}</div>${!lead() && (x.band === 'major' || x.band === 'emergency') ? `<p class="us-note">${L.T('This one goes to the Lead to confirm before it closes.')}</p>` : ''}<p class="us-alt"><button type="button" class="us-lnk" data-act="i-back">${L.T('It is a real problem')}</button></p>`;
        /* who sent it back is said for the reader too */
        const backLine = r.back ? `<p class="us-note">${L.T(r.backBy && r.backBy === me() ? 'You sent this back.' : r.backBy === 'senior' ? 'The Senior Lead sent this back.' : 'The Lead sent this back.')}</p>` : '';
        if (r.status === 'open') return head + backLine + `<div class="us-box">${firedHtml(L, x)}${addedHtml(L, r.added)}</div>`
          + `<div class="us-foot${canAsk ? '' : ' us-foot-1'}">${helpBtn('us-btn')}<button type="button" class="us-btn us-primary" data-act="i-start">${L.T('Start working on it')}</button></div>`
          + helpSaid
          + `<p class="us-alt"><button type="button" class="us-lnk" data-act="i-false">${L.T('Not a real problem')}</button></p>` + told;
        /* with the Lead: it is still open, and only an Operator's action puts it there. The Operator sees what was sent and has nothing to
           do; the Lead closes it or sends it back. A Senior Lead reads that it was handed to the Lead, and may still act on it */
        if (r.status === 'lead') {
          const why = r.confirm ? (WHY.find((w) => w[0] === r.why) || [])[1] : null;
          const what = `${r.confirm ? `<p>${L.T('Not a real problem')}${why ? `: ${L.T(why)}` : ''}</p>` : ''}${cause ? `<p><span class="us-row-k">${L.T('Cause')}</span> ${L.N(cause.name)}</p>` : ''}${r.sent === 'nofix' ? `<p>${L.T('No fix steps are written for this cause yet.')}</p>` : r.sent === 'nocause' ? `<p>${L.T('No causes are listed for this issue yet.')}</p>` : ''}${addedHtml(L, r.added)}`; const sent = what ? `<div class="us-box">${what}</div>` : '';
          if (lead()) return head + `<p class="us-okline">${L.T(me() === 'senior' ? 'The Operator handed this to the Lead.' : 'The Operator handed this to you.')}</p>${sent}<div class="us-box">${firedHtml(L, x)}</div>`
            + `<div class="us-foot${r.confirm ? ' us-foot-col' : ''}"><button type="button" class="us-btn" data-act="l-back">${L.T(r.confirm ? 'It is real: send it back' : 'Send it back')}</button><button type="button" class="us-btn us-primary" data-act="l-close">${L.T(r.confirm ? 'Close it: not a real problem' : 'Close it')}</button></div>` + told;
          return head + `<div class="us-done">${ICON.check}<h3>${L.T(r.confirm ? 'Sent to the Lead to confirm' : 'The Lead has been told.')}</h3></div>${sent}<div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="nav" data-to="issues">${L.T('Back to issues')}</button></div>`;
        }
        if (r.status === 'started') {
          /* v8: the library's own questions, one at a time, land on the cause. The list of causes is there for someone who knows already.
             A flow that only reads the list of causes out as questions is not asked: the list opens, and nothing else is offered */
          const f0 = x.diag && arr(x.diag.steps).length ? x.diag : null; const f = f0 && !readOut(f0) ? f0 : null; const D = r.diag || (r.diag = { at: f ? f.steps[0].id : null, n: 0, list: !f, path: [] });
          /* before it goes to the Lead: one small screen that asks what was found. A photo and a voice note are both optional, and one
             the issue already carries is there from the start. A Lead or a Senior Lead has nobody to send it to: for them the same
             screen asks what they found, and closes the issue or goes back */
          const hand = (h) => head + (cause && h.line === 'nofix' ? `<p class="us-cause"><span>${L.T('Cause')}</span> ${L.N(cause.name)}</p>` : '') + `<h3 class="us-h">${L.T(lead() ? 'What did you find?' : 'Tell the Lead what you found')}</h3>${h.line === 'nofix' ? `<p class="us-note">${L.T('No fix steps are written for this cause yet.')}</p>` : h.line === 'nocause' ? `<p class="us-note">${L.T('No causes are listed for this issue yet.')}</p>` : ''}${addBoth(L, h)}`
            + (lead() ? `<div class="us-foot"><button type="button" class="us-btn" data-act="h-back">${L.T('Go back')}</button><button type="button" class="us-btn us-primary" data-act="h-close">${L.T('Close the issue')}</button></div>`
              : `<div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="h-send">${L.T('Send to the Lead')}</button></div>${h.line === 'nocause' ? '' : `<p class="us-alt"><button type="button" class="us-lnk" data-act="h-back">${L.T('Go back')}</button></p>`}`);
          if (r.hand) return hand(r.hand);
          const cur = f && !D.list ? f.steps.find((s) => String(s.id) === String(D.at)) : null; const keys = cur && cur.answers ? Object.keys(cur.answers) : [];
          if (cur && keys.length) { const u = cur.unit || (cur.sensorKind ? vm.unitOf(cur.sensorKind) : ''); const lab = (k) => (k === 'Above' || k === 'Below' ? `${L.T(k)} ${esc(cur.split != null ? cur.split : '')}${u ? ' ' + esc(u) : ''}` : L.T(k));
            return head + `<h3 class="us-h">${L.T('Find the cause')} · ${L.T('Question {n}', { n: D.n + 1 })}</h3><div class="us-box us-q"><p class="us-q-t">${L.N(cur.text)}</p></div><div class="us-foot ${keys.length > 2 ? 'us-foot-col' : 'us-foot-eq'}">${keys.map((k) => `<button type="button" class="us-btn us-ans" data-act="i-ans" data-a="${esc(k)}">${lab(k)}</button>`).join('')}</div>`
              + `<p class="us-alt">${D.n > 0 && arr(D.path).length ? `<button type="button" class="us-lnk" data-act="i-qprev">${L.T('Previous question')}</button> · ` : ''}${D.n > 1 ? `<button type="button" class="us-lnk" data-act="i-qback">${L.T('Start the questions again')}</button> · ` : ''}<button type="button" class="us-lnk" data-act="i-list">${L.T('I know the cause')}</button></p>` + helpLink; }
          if (!x.causes.length) return hand(r.hand = newHand('nocause', r));
          return head + `<h3 class="us-h">${L.T('What did you find?')}</h3><p class="us-sub">${L.T('Pick the cause. Its fix steps open next.')}</p><div class="us-list">${x.causes.map((c) => row('i-cause', { cid: c.id }, `<span class="us-row-t">${L.N(c.name)}</span><span class="us-row-s">${c.fix && c.fix.steps.length ? infoChip(L.T('Fix: {n} steps', { n: c.fix.steps.length })) : infoChip(L.T('No fix steps written yet'))}</span>`, '')).join('')}${row('i-none', {}, `<span class="us-row-t">${L.T('None of these')}</span>`, '')}</div>${f ? `<p class="us-alt"><button type="button" class="us-lnk" data-act="i-qback">${L.T('Answer the questions instead')}</button></p>` : ''}` + helpLink;
        }
        if (r.status === 'fixing' && cause && cause.fix) return head + `<p class="us-cause"><span>${L.T('Cause')}</span> ${L.N(cause.name)}</p><h3 class="us-h">${L.T('The fix')} · ${String(cause.fix.name).replace(/^Fix:\s*/i, '').trim() === String(cause.name).trim() ? L.T('{n} steps', { n: cause.fix.steps.length }) : L.N(cause.fix.name)}</h3>` + runner(L, cause.fix, r.run, { finish: L.T('Check it worked'), watch: true })
          + `<p class="us-alt"><button type="button" class="us-lnk" data-act="i-notcause">${L.T('Not this cause')}</button></p>` + helpLink;
        if (r.status === 'verify') { const okBox = x.kindR === 'status' ? `<p class="us-okline">${ICON.check} ${L.T(x.below ? '{reading} is ON' : '{reading} is OFF', { reading: `<b>${L.N(x.reading)}</b>` })}</p>`
          : x.src === 'limit' || x.src === 'calc' ? `${bandBar(x)(x.okVal, 'is-ok')}<dl class="us-kv"><div><dt>${L.T('Now')}</dt><dd class="us-num">${esc(vm.fmtVal(x.okVal, x.unit, x.kindR))}</dd></div><div><dt>${L.T('Limit')}</dt><dd class="us-num">${esc(vm.fmtVal(x.limit, x.unit, x.kindR))}</dd></div></dl><p class="us-okline">${ICON.check} ${L.T('The reading is back inside its limits.')}</p>` : `<p>${L.T('Is the problem gone?')}</p>`;
          return head + `<p class="us-cause"><span>${L.T('Cause')}</span> ${cause ? L.N(cause.name) : ''}</p><h3 class="us-h">${L.T('Check it worked')}</h3><div class="us-box">${okBox}</div><div class="us-foot"><button type="button" class="us-btn" data-act="i-again">${L.T('Pick another cause')}</button><button type="button" class="us-btn us-primary" data-act="i-close">${L.T('Close the issue')}</button></div>` + helpLink; }
        const sum = cause && cause.fix && r.run ? `<dl class="us-kv us-kv-1"><div><dt>${L.T('Cause')}</dt><dd>${L.N(cause.name)}</dd></div><div><dt>${L.T('Steps done')}</dt><dd class="us-num">${cause.fix.steps.length}</dd></div></dl>${entered(L, cause.fix, r.run)}` : '';
        /* an issue closed as not a real problem says why, to everyone who opens it. What was added to it along the way stays on it */
        const whyNot = r.status === 'false' ? (WHY.find((w) => w[0] === r.why) || [])[1] : null;
        return head + `<div class="us-done">${ICON.check}<h3>${r.status === 'false' ? L.T('Closed as not a real problem') + (whyNot ? `: ${L.T(whyNot)}` : '') : L.T('Issue closed')}</h3></div>${sum}${addedHtml(L, r.added)}<div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="nav" data-to="issues">${L.T('Back to issues')}</button></div>`;
      },
      tasks(L) {
        const vm = VM(); const td = vm.today;
        const stateOf = (t) => (trun(t.id).fin ? 'done' : trun(t.id).sign ? 'sign' : t.today.state);
        /* v8: one word for late, and a filter row only when the list is long */
        const G = [{ g: 'when', label: 'When', of: stateOf, opts: [{ v: 'overdue', label: L.T('Late') }, { v: 'now', label: L.T('Due now') }, { v: 'later', label: L.T('Later today') }, { v: 'sign', label: L.T('Waiting for sign-off') }, { v: 'done', label: L.T('Done') }] }];
        const bar = lines(td) > 8 || factive('tasks'); const shown = bar ? facet('tasks', td, G) : td;
        /* the chips and "Showing n of m" count visits, as the headings and the badge do: a visit counts once, however many jobs it holds */
        G[0].counts = {}; G[0].opts.forEach((o) => { G[0].counts[o.v] = lines(td.filter((t) => stateOf(t) === o.v)); }); G[0].total = lines(td);
        const grp = (state, title) => { const xs = shown.filter((t) => stateOf(t) === state); return xs.length ? `<h2 class="us-h">${title} · ${lines(xs)}</h2><div class="us-list">${visitRows(L, xs, (t) => taskRow(L, t))}</div>` : ''; };
        if (!td.length) return `<p class="us-quiet">${L.T('Nothing is due today.')}</p>`;
        return (bar ? fbar(L, 'tasks', G, lines(td), lines(shown)) : '') + (shown.length ? grp('overdue', L.T('Late')) + grp('now', L.T('Due now')) + grp('later', L.T('Later today')) + grp('sign', L.T('Waiting for the Lead’s sign-off')) + grp('done', L.T('Done')) : fnone(L, 'tasks'));
      },
      task(L, id) {
        const t = taskOf(id); if (!t) return ''; const R = trun(id); const f = t.flow; const n = f ? arr(f.steps).length : 0;
        const often = `${L.T('How often')}: ${t.basis === 'calendar' ? L.every(t.every, t.everyText) : L.N(cap(t.everyText))}`;
        const head = `<header class="us-pagehead"><h2>${L.N(t.name)}</h2><p class="us-row-s">${dueChip(L, t)}${where(L, t)}</p><p class="us-row-s">${infoChip(often)}</p></header>`;
        const soNote = R.last && me() !== 'op' && !R.sign ? `<p class="us-okline">${R.last.ok ? `${ICON.check} ${L.T('Signed off.')}${R.fin ? '' : ' ' + L.T('The Operator carries on from step {n}.', { n: R.last.i + 2 })}` : L.T('Sent back to the Operator.')}</p>` : '';
        if (R.sign) return head + signPanel(L, t, f, R);
        if (R.fin) return head + `<div class="us-done">${ICON.check}<h3>${L.T('Task done')}</h3></div>${R.last && R.last.ok ? `<p class="us-row-s us-so-by">${chip('us-c-info', L.T('Signed off by the Lead'))}</p>` : ''}${entered(L, f, R)}<div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="nav" data-to="tasks">${L.T('Back to tasks')}</button></div>`;
        if (R.started && f && n) return head + soNote + runner(L, f, R, { finish: L.T('Finish the task'), task: t });
        const soWhole = t.signoff && !(f && n && f.steps[n - 1].approve) ? `<p class="us-note us-so-n">${ICON.clock} ${L.T('The task is done once the Lead signs it off.')}</p>` : '';
        return head + (f && n ? `<h3 class="us-h">${L.T('Steps')} · ${n}</h3><ol class="us-steps">${f.steps.map((s) => `<li>${L.N(s.text)}${s.type === 'reading' ? ` <span class="us-ty">${L.T('Enter the reading')}</span>` : ''}${s.photo ? ` <span class="us-ty">${L.T(s.photo === 'required' ? 'Take a photo' : 'Photo (optional)')}</span>` : ''}${s.approve ? ` <span class="us-ty us-ty-so">${L.T('Lead sign-off')}</span>` : ''}</li>`).join('')}</ol>${soWhole}<div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="t-start">${R.i > 0 ? L.T('Continue') : L.T('Start')}</button></div>`
          : `<p class="us-quiet">${L.T('No steps are written for this task yet. Do it, then mark it done.')}</p>${soWhole}<div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="t-fin">${L.T('Mark it done')}</button></div>`);
      },
      report(L) {
        const vm = VM(); const rp = P().rep || {}; const u = rp.upId ? vm.upOf(rp.upId) : null;
        if (rp.sent) return `<div class="us-done">${ICON.check}<h3>${L.T('Sent')}</h3></div><p class="us-note">${L.T('The plant team can see it under Issues.')}</p><div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="issue" data-id="${esc(rp.sent)}">${L.T('Open the issue')}</button></div>`;
        if (!u) return `<h2 class="us-h">${L.T('Where is the problem?')}</h2>` + upList(L, 'rep', 'r-up');
        if (!rp.eqId) { const eqs = (u.self ? [u.self] : []).concat(u.eq); return `<h2 class="us-h">${L.T('Where is the problem?')}</h2><p class="us-sub">${u.id === '@loose' ? L.T('Other equipment') : tag(u.tag) + ' ' + L.N(u.typeName)}</p><div class="us-list">${eqs.map((e) => eqRowHtml(L, e, 'r-eq')).join('')}</div>`; }
        const e = vm.eq(rp.eqId); const ps = vm.problemsFor(rp.eqId);
        /* "Something else" asks what is wrong before it is sent: a photo and a voice note, both optional */
        if (rp.other) return `<h2 class="us-h">${L.T('What is wrong?')}</h2><p class="us-sub">${tag(e.tag)} ${L.N(e.typeName)}</p>${addBoth(L, rp.other)}<div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="r-send">${L.T('Send')}</button></div>`;
        /* v8: there is always a way to say something the list does not have */
        return `<h2 class="us-h">${L.T('What is the problem?')}</h2><p class="us-sub">${tag(e.tag)} ${L.N(e.typeName)}</p><div class="us-list">${ps.map((p) => row('r-pick', { id: p.id }, `<span class="us-row-t">${L.N(p.name)}</span>`, '')).join('')}${row('r-pick', { id: '@other' }, `<span class="us-row-t">${L.T('Something else')}</span>`, '')}</div>`;
      },
      ask(L) {
        const vm = VM(); const ai = S().ai; const sg = A().suggest(vm, sit(), ai.ctx); const about = ctxLabel(L);
        const thread = ai.msgs.map((m) => (m.me != null ? `<div class="us-ai-msg us-ai-me"><p>${esc(m.me)}</p></div>` : `<div class="us-ai-msg us-ai-a">${ansHtml(L, m.ans)}</div>`)).join('');
        return `<p class="us-ai-scope">${chip('us-c-what', `${ICON.spark} ${L.T('Knows {plant}', { plant: esc(vm.plant.name) })}`)}${about ? chip('us-c-info', `${L.T('Asking about')}: ${about}`) : ''}</p><p class="us-note us-ai-rule">${L.T('It answers from this plant’s set-up and readings. It changes nothing by itself.')}</p>`
          + `<div class="us-ai-msg us-ai-a">${ansHtml(L, { a: 'brief' })}</div>${thread}`
          + `<div class="us-ai-end" data-anchor="end"></div><div class="us-ai-dock"><div class="us-chips us-ai-sg" role="group" aria-label="${L.T('Questions you can ask')}">${sg.map((s, i) => `<button type="button" class="us-fc" data-act="ask-sg" data-i="${i}"><span>${L.T(s.k)}</span></button>`).join('')}</div>`
          + `<div class="us-ai-in"><input type="text" data-in="ask" placeholder="${L.T('Ask about {plant}', { plant: esc(vm.plant.name) })}" aria-label="${L.T('Ask about {plant}', { plant: esc(vm.plant.name) })}" autocomplete="off" enterkeyhint="send"><button type="button" class="us-ai-send" data-act="ask-send" aria-label="${L.T('Send')}" disabled>${ICON.send}</button></div></div>`;
      },
      lang(L) { const cur = lang(); return `<h2 class="us-h">${L.T('Language')}</h2><div class="us-list" role="radiogroup">${LANGS.map((x) => `<button type="button" class="us-row us-lang" role="radio" aria-checked="${x.id === cur}" data-act="setlang" data-id="${x.id}"><span class="us-row-m"><span class="us-row-t">${esc(x.own)}</span><span class="us-row-s">${esc(x.name)}</span></span><span class="us-row-r">${x.id === cur ? ICON.check : ''}</span></button>`).join('')}</div>${cur === 'en' ? '' : `<p class="us-draft">${L.T('This text is a first draft. A native speaker has not read it yet.')}</p>`}`; },
    };

    /* the list of plants, for a person assigned to more than one */
    function sumOf(key) {
      const vm = vmOf(key); const st = S().by[key] || newPlantState();
      const open = vm.issues.concat(arr(st.added)).filter((x) => !DONE.includes((st.ir[x.id] || { status: 'open' }).status)).sort((a, b) => SEV_RANK[a.band] - SEV_RANK[b.band]);
      const over = vm.lines(vm.today.filter((t) => t.today.state === 'overdue' && !(st.tr[t.id] || {}).fin));
      return { open: open.length, worst: open[0] ? open[0].band : null, over };
    }
    function plantSheet(L) {
      const all = plants(); const mine = arr(S().access).map((k) => all.find((p) => p.key === k)).filter(Boolean); const w = wide();
      const rows = mine.map((p) => ({ p, s: w ? sumOf(p.key) : null }));
      const G = [{ g: 'att', label: 'Needs attention', min: 1, of: (r) => (r.s && (r.s.open || r.s.over) ? 'y' : null), opts: [{ v: 'y', label: L.T('Needs attention') }] },
        { g: 'kind', label: 'Kind of plant', of: (r) => r.p.type, opts: [...new Set(mine.map((p) => p.type))].map((t) => ({ v: t, label: esc(t) })) },
        { g: 'state', label: 'Status', of: (r) => r.p.state === 'live' ? 'live' : 'setup', opts: [{ v: 'live', label: L.T('Live') }, { v: 'setup', label: L.T('Being set up') }] }];
      const shown = facet('plants', rows, G);
      const one = ({ p, s }) => `<button type="button" class="us-row us-prow" role="radio" aria-checked="${p.key === S().plant}" data-act="plant-go" data-id="${esc(p.key)}"><span class="us-row-m"><span class="us-row-t">${esc(p.name)}</span><span class="us-row-s">${infoChip(esc(p.type))}${chip(p.state === 'live' ? 'us-c-on' : 'us-c-info', L.T(p.state === 'live' ? 'Live' : 'Being set up'))}${s ? (s.open ? chip(`us-c-sev us-sev-${esc(s.worst)}`, L.T('Open issues: {n}', { n: s.open })) : chip('us-c-ok', L.T('Nothing open'))) + (s.over ? chip('us-c-late', `${L.T('Late')}: ${s.over}`) : '') : ''}</span></span><span class="us-row-r">${p.key === S().plant ? ICON.check : ''}</span></button>`;
      return `<div class="us-shade" data-act="sheet-x"></div><section class="us-sheet" role="dialog" aria-modal="true" aria-label="${L.T('Your plants')}"><header><h2>${L.T('Your plants')} · ${mine.length}</h2><button type="button" class="us-ib" data-act="sheet-x" aria-label="${L.T('Close')}">${ICON.x}</button></header>`
        + `<div class="us-sheet-b">${fbar(L, 'plants', G, rows.length, shown.length)}${shown.length ? `<div class="us-list" role="radiogroup">${shown.map(one).join('')}</div>` : fnone(L, 'plants')}<p class="us-note">${L.T(w ? 'You see only the plants you are assigned to, with what is open at each.' : 'You see only the plants you are assigned to.')}</p></div></section>`;
    }

    function draw(o) {
      const keep = !!(o && o.keep); const sc0 = keep ? el.querySelector('.us-scr') : null; const st0 = sc0 ? sc0.scrollTop : 0; const fb0 = keep ? el.querySelector('.us-scr .us-fb') : null; const sl0 = fb0 ? fb0.scrollLeft : 0;
      if (!arr(S().access).includes(S().plant)) S().plant = arr(S().access)[0] || DEFAULT;
      /* a Client viewer sees how the plant stands and its issues, however the state was reached (a link in a message, for example) */
      if (S().role === 'client' && !CLIENT_SEES.includes(route()[0])) S().stack = [['home']];
      /* the full-screen alarm is only for a role whose cell of the User Center's table holds the alarm for that severity. For anyone else the issue opens */
      if (route()[0] === 'alarm') { const ax = issueOf(route()[1]); if (!ax || !alarmFor(ax.band)) S().stack = ax ? [['issues'], ['issue', ax.id]] : [['home']]; }
      const L = speaker(lang()); const r = route(); const name = r[0]; const vm = VM(); const client = S().role === 'client';
      const body = (SCREEN[name] || SCREEN.home)(L, r[1]);
      /* v8: an inner screen is named by the thing that is open */
      const thing = () => { if (name === 'issue') { const x = issueOf(r[1]); return x ? esc(x.tag || '') || L.T('Issues') : L.T('Issues'); } if (name === 'task') { const t = taskOf(r[1]); return t && !t.plantLevel && t.tags[0] ? esc(t.tags[0]) : L.T('Tasks'); } if (name === 'up') { const u = vm.upOf(r[1]); return u && u.id !== '@loose' ? esc(u.tag) : L.T('Other equipment'); } if (name === 'eq') { const e = vm.eqById(r[1]); return e ? esc(e.tag) : L.T('Equipment'); } return null; };
      const title = thing() || { home: esc(vm.plant.name), plant: L.T('The plant'), search: L.T('Search'), issues: L.T('Issues'), tasks: L.T('Tasks'), report: L.T('Report a problem'), lang: L.T('Language'), ask: L.T('Assistant') }[name] || esc(vm.plant.name);
      /* Report a problem steps back through its own steps, so its second and third step carry the Back arrow too */
      const rp = name === 'report' ? P().rep || {} : {}; const deep = S().stack.length > 1 || (!!rp.upId && !rp.sent); const tab = S().stack[0][0]; const nI = openIssues().length; const nT = lines(todays()); const m = many();   /* 24 Dec: the badge counts a visit once */
      const nav = (to, icon, label, n) => `<button type="button" class="us-nav-b${tab === to ? ' is-on' : ''}" data-act="nav" data-to="${to}"${tab === to ? ' aria-current="page"' : ''}>${icon}${n ? `<span class="us-nav-n">${n}</span>` : ''}<span>${label}</span></button>`;
      const role = `<span class="us-role">${L.T(ROLE[S().role] || 'Operator')}</span>`;
      const t = name === 'home'
        ? (m ? `<button type="button" class="us-plantb" data-act="plants" aria-haspopup="dialog" aria-label="${L.T('Change plant')}: ${esc(vm.plant.name)}"><span>${title}</span>${ICON.down}</button>${role}` : `<span class="us-bar-n">${title}</span>${role}`)
        : `<span class="us-bar-n">${title}</span>${m ? `<span class="us-bar-p">${esc(vm.plant.name)}</span>` : ''}`;
      I.miss = L.miss || 0;
      if (name === 'alarm') { el.innerHTML = `<div class="us-scr us-scr-alarm" lang="${esc(lang())}">${body}</div>`; if (I.opts.onDraw) I.opts.onDraw(I); return; }
      /* search and the language are reached from the first screen of a tab; deeper, the bar is the way back and the name */
      const tools = deep ? '' : `${client ? '' : `<button type="button" class="us-ib" data-act="go" data-to="search" aria-label="${L.T('Search')}">${ICON.search}</button>`}<button type="button" class="us-ib us-lb" data-act="go" data-to="lang" aria-label="${L.T('Language')}">${esc(SHORT[lang()] || 'EN')}</button>`;
      el.innerHTML = `<div class="us-bar${deep ? '' : ' is-root'}">${deep ? `<button type="button" class="us-ib" data-act="back" aria-label="${L.T('Back')}">${ICON.back}</button>` : ''}<span class="us-bar-t">${t}</span>${tools}</div>`
        + `<div class="us-scr us-scr-${name}" lang="${esc(lang())}">${body}</div>`
        + `<nav class="us-nav${client ? ' us-nav-2' : ''}">${nav('home', ICON.home, L.T('Overview'), 0)}${nav('issues', ICON.issue, L.T('Issues'), nI)}${client ? '' : nav('tasks', ICON.task, L.T('Tasks'), nT) + nav('report', ICON.report, L.T('Report'), 0)}</nav>`
        + (S().sheet === 'plants' && m ? plantSheet(L) : '');
      if (keep) { const sc = el.querySelector('.us-scr'); if (sc) sc.scrollTop = st0; const fb = el.querySelector('.us-scr .us-fb'); if (fb) fb.scrollLeft = sl0; }
      if (I.opts.onDraw) I.opts.onDraw(I);
    }
    const top = () => { const s = el.querySelector('.us-scr'); if (s) s.scrollTop = 0; };
    const end = () => { const s = el.querySelector('.us-scr'); if (s) s.scrollTop = s.scrollHeight; };
    const go = (r) => { S().stack.push(r); draw(); top(); };
    const curRun = () => { const r = route(); if (r[0] === 'task') { const t = taskOf(r[1]); return t && t.flow ? { R: trun(r[1]), flow: t.flow, kind: 'task' } : null; } if (r[0] === 'issue') { const x = issueOf(r[1]); const q = ir(r[1]); const c = x && q.causeId ? x.causes.find((k) => k.id === q.causeId) : null; return q.status === 'fixing' && c && c.fix ? { R: q.run, flow: c.fix, kind: 'fix', q } : null; } return null; };
    const curStep = (cr) => arr(cr.flow.steps)[Math.max(0, Math.min(cr.R.i || 0, cr.flow.steps.length - 1))];
    const remember = () => { const q = String(S().q || '').trim(); if (!F().enough(q)) return; S().recent = [q].concat(arr(S().recent).filter((x) => x !== q)).slice(0, 5); };
    function syncSearch() {
      const q = S().q; const x = el.querySelector('[data-act="q-clear"]'); if (x) x.hidden = !q; const g = el.querySelector('[data-act="q-go"]'); if (g) g.disabled = !F().enough(q);
      const b = el.querySelector('.us-sbody'); if (b) b.innerHTML = searchBody(speaker(lang()));
    }
    function say(text, ans) {
      const ai = S().ai; ai.msgs.push({ me: text }, { ans: ans || A().ask(ixOf(VM()), VM(), sit(), text, ai.ctx, word) });
      if (ai.msgs.length > 40) ai.msgs.splice(0, ai.msgs.length - 40);
    }
    /* the screen that asks what was found starts from what the issue already carries: a photo or a voice note added when it was
       reported is there from the start. On send it is merged into what the issue carries, so nothing added earlier is lost */
    const newHand = (line, q) => ({ line: line || null, photo: !!(q && q.added && q.added.photo), voice: !!(q && q.added && q.added.voice) });
    const keepAdded = (q, h) => { const a = q.added || {}; q.added = { photo: !!(a.photo || (h && h.photo)), voice: !!(a.voice || (h && h.voice)) }; };
    /* a cause with fix steps opens them; a cause with none is handed to the Lead, never sent to "Check it worked" */
    const toCause = (q, c) => { q.causeId = c.id; if (c.fix && arr(c.fix.steps).length) { q.status = 'fixing'; q.run = newRun(); q.run.started = true; } else q.hand = newHand('nofix', q); };
    function act(name, d) {
      d = d || {}; const id = d.id; const r = route(); const cr = curRun(); const from = r[0];
      /* a Client viewer can look, move between Overview and Issues, filter and choose a language. Nothing else is done, whoever asks */
      if (S().role === 'client' && (!CLIENT_DOES.includes(name) || (name === 'nav' && !CLIENT_SEES.includes(d.to)) || (name === 'go' && d.to !== 'lang'))) return;
      if (name === 'wt-toggle') { if (!WK() || !cr || cr.kind !== 'fix') return; const at = Math.max(0, Math.min(cr.R.i || 0, cr.flow.steps.length - 1)); if (!WK().videoOf(cr.flow, at, lang())) return; const k = cr.flow.id + ':' + at; S().watch = S().watch === k ? '' : k; S().tapped = true; draw({ keep: true }); return; }
      if (name === 'wt-play') { if (!WK() || !cr || cr.kind !== 'fix' || !S().watch) return; S().tapped = true; draw({ keep: true }); return; }
      if (name === 'nav') { S().stack = [[d.to]]; S().sheet = null; if (d.to === 'report') P().rep = {}; draw(); top(); return; }
      if (name === 'go') { if (from === d.to) return; go([d.to]); return; }
      /* Report a problem steps back one step at a time. Opened from a process or a piece of equipment (rep.here), its first step goes back to that page */
      if (name === 'back') { const rp = from === 'report' && P().rep && !P().rep.sent ? P().rep : null;
        if (rp && rp.other) { rp.other = null; draw(); top(); return; } if (rp && rp.eqId && rp.here !== 'eq') { rp.eqId = null; draw(); top(); return; } if (rp && rp.upId && !rp.here) { P().rep = {}; draw(); top(); return; }
        if (S().stack.length > 1) S().stack.pop(); draw(); top(); return; }
      if (name === 'up' || name === 'eq' || name === 'issue' || name === 'task') { if (from === 'search') remember(); if (name === 'issue' && P().ir[id]) P().ir[id].asking = false; go([name, id]); return; }
      if (name === 'stage') { if (from === 'search') remember(); S().f.home = { stage: [id] }; if (from !== 'plant') S().stack.push(['plant']); draw(); const sc = el.querySelector('.us-scr'); const h = el.querySelector('[data-anchor="proc"]'); if (sc && h) sc.scrollTop = Math.max(0, h.offsetTop - 8); return; }
      if (name === 'f') { const f = S().f[d.l] || (S().f[d.l] = {}); const cur = arr(f[d.g]); f[d.g] = !d.v ? [] : d.one ? (cur.includes(d.v) ? [] : [d.v]) : cur.includes(d.v) ? cur.filter((x) => x !== d.v) : cur.concat([d.v]); draw({ keep: true }); return; }
      if (name === 'f-clear') { S().f[d.l] = {}; draw({ keep: true }); return; }
      if (name === 'visit') { S().visit = S().visit === d.k ? '' : d.k; draw({ keep: true }); return; }
      if (name === 'visit-go') { S().visit = d.k; go(['tasks']); return; }   /* 24 Dec: from a late visit to its jobs */   /* v7/11: a visit opens to its jobs */
      if (name === 'more') { S().open[d.k] = !S().open[d.k]; if (from === 'search') syncSearch(); else draw({ keep: true }); return; }
      if (name === 'q-clear') { S().q = ''; S().f.search = {}; draw(); const inp = el.querySelector('[data-in="q"]'); if (inp && inp.focus) inp.focus(); return; }
      if (name === 'q-set') { S().q = d.q || ''; S().f.search = {}; draw(); return; }
      if (name === 'q-go') { if (!F().enough(S().q)) return; remember(); const inp = el.querySelector('[data-in="q"]'); if (inp && inp.blur) inp.blur(); return; }
      if (name === 'plants') { if (many()) { S().sheet = 'plants'; draw({ keep: true }); } return; }
      if (name === 'sheet-x') { S().sheet = null; draw({ keep: true }); return; }
      if (name === 'plant-go') { if (!arr(S().access).includes(id)) return; if (from === 'search') remember(); S().plant = id; S().sheet = null; S().stack = [['home']]; S().q = ''; S().f = {}; S().open = {}; S().ai = { msgs: [], ctx: null }; draw(); top(); return; }
      if (name === 'setlang') { if (S().lang || I.opts.fixedLang) S().lang = id; else safe(() => W.V7LANG.set(id), null); if (I.opts.onLang) I.opts.onLang(id); if (from === 'lang' && S().stack.length > 1) S().stack.pop(); draw(); return; }   /* v8: back to where the person was */
      if (name === 'ask') { const ctx = ['up', 'eq', 'issue', 'task'].includes(from) ? r.slice() : null; if (from !== 'ask') { S().ai.ctx = ctx; S().stack.push(['ask']); } if (d.q && F().enough(d.q)) say(d.q); draw(); if (d.q) end(); else top(); return; }
      if (name === 'ask-send') { const inp = el.querySelector('[data-in="ask"]'); const text = String(d.text != null ? d.text : inp ? inp.value : '').trim(); if (!F().enough(text)) return; say(text); draw(); end(); const i2 = el.querySelector('[data-in="ask"]'); if (i2 && i2.focus && !I.opts.still) i2.focus(); return; }
      if (name === 'ask-sg') { const sg = A().suggest(VM(), sit(), S().ai.ctx)[+d.i]; if (!sg) return; say(speaker(lang()).T(sg.k).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), sg.ans); draw(); end(); return; }
      if (name === 't-start') { const R = trun(r[1]); R.started = true; draw(); top(); return; }
      if (name === 't-fin') { const t = taskOf(r[1]); const R = trun(r[1]); if (t && t.signoff && me() === 'op') { R.sign = { whole: true, i: 0 }; delete R.back; delete R.last; } else R.fin = true; draw(); top(); return; }
      /* v8: the Lead's two answers. Signed off: the Operator carries on from the next step, or the task is done. Sent back: that step again */
      if (name === 'so-ok' || name === 'so-back') { if (r[0] !== 'task' || me() === 'op') return; const R = trun(r[1]); const sg = R.sign; if (!sg) return; const t = taskOf(r[1]); const nS = t && t.flow ? arr(t.flow.steps).length : 0; R.sign = null;
        if (name === 'so-ok') { if (!sg.whole) (R.signed = R.signed || {})[sg.sid] = true; delete R.back; R.last = { ok: true, i: sg.i || 0, whole: !!sg.whole, by: me() }; if (sg.whole || (sg.i || 0) >= nS - 1) R.fin = true; else R.i = (sg.i || 0) + 1; }
        else { R.back = { sid: sg.sid, whole: !!sg.whole, by: me() }; R.last = { ok: false, i: sg.i || 0, whole: !!sg.whole, by: me() }; if (!sg.whole) delete R.done[sg.sid]; R.i = sg.whole ? Math.max(0, nS - 1) : sg.i || 0; }
        draw(); top(); return; }
      if (name === 'i-start') { Object.assign(ir(r[1]), { status: 'started', asking: false, back: false, by: me() }); draw(); top(); return; }   /* the role that started it is kept */
      /* asking why is held beside the issue, not as its status: until a reason is picked the issue is still Not started */
      if (name === 'i-false') { ir(r[1]).asking = true; draw(); top(); return; }
      if (name === 'i-back') { ir(r[1]).asking = false; draw(); top(); return; }
      /* picked by a Lead or a Senior Lead it closes at once, whatever the severity. Picked by an Operator, a Major or an Emergency
         goes to the Lead to confirm, and a Minor or a Caution closes */
      if (name === 'i-why') { const q = ir(r[1]); const x = issueOf(r[1]); q.asking = false; q.why = d.why; if (!lead() && x && (x.band === 'major' || x.band === 'emergency')) { q.status = 'lead'; q.confirm = true; q.handBy = me(); } else q.status = 'false'; draw(); top(); return; }
      if (name === 'i-help') { if (askHelp(ir(r[1]))) draw({ keep: true }); return; }
      if (name === 'i-list') { const q = ir(r[1]); q.diag = Object.assign(q.diag || { at: null, n: 0 }, { list: true }); draw(); top(); return; }
      if (name === 'i-qback') { ir(r[1]).diag = null; draw(); top(); return; }
      /* one question back: the path of the questions already answered is kept */
      if (name === 'i-qprev') { const dg = ir(r[1]).diag; if (dg && arr(dg.path).length) { dg.at = dg.path.pop(); dg.n = Math.max(0, (dg.n || 1) - 1); } draw(); top(); return; }
      if (name === 'i-ans') { const q = ir(r[1]); const x = issueOf(r[1]); const f = x && x.diag; const cur = f && q.diag ? arr(f.steps).find((st) => String(st.id) === String(q.diag.at)) : null; const dest = cur && cur.answers ? cur.answers[d.a] : null;
        if (!dest || dest.t === 'open') q.hand = newHand(null, q);
        else if (dest.t === 'step') { (q.diag.path = arr(q.diag.path)).push(q.diag.at); q.diag.at = dest.id; q.diag.n = (q.diag.n || 0) + 1; }
        else { const c = x.causes.find((k) => k.id === dest.id); if (!c) q.hand = newHand(null, q); else toCause(q, c); }
        draw(); top(); return; }
      if (name === 'alarm-ack') { Object.assign(ir(id), { asking: false, status: 'started', by: me() }); S().stack = [['issues'], ['issue', id]]; draw(); top(); return; }
      if (name === 'alarm-help') { askHelp(ir(id)); S().stack = [['issues'], ['issue', id]]; draw(); top(); return; }
      if (name === 'alarm-open') { S().stack = [['issues'], ['issue', id]]; draw(); top(); return; }
      /* handing over asks what was found first: the issue goes to the Lead when the person sends it, with what they added */
      if (name === 'i-none') { const q = ir(r[1]); q.hand = newHand(null, q); draw(); top(); return; }
      if (name === 'i-cause') { const q = ir(r[1]); const x = issueOf(r[1]); const c = x && x.causes.find((k) => k.id === d.cid); if (!c) return; toCause(q, c); draw(); top(); return; }
      if (name === 'i-again') { const q = ir(r[1]); q.status = 'started'; q.causeId = null; q.run = null; q.hand = null; q.diag = { at: null, n: 0, list: true }; draw(); top(); return; }
      /* a wrong cause: back to the question or the list it was picked from */
      if (name === 'i-notcause') { const q = ir(r[1]); if (q.status !== 'fixing') return; q.status = 'started'; q.causeId = null; q.run = null; S().watch = ''; draw(); top(); return; }
      if (name === 'i-close') { ir(r[1]).status = 'closed'; draw(); top(); return; }
      /* Go back returns to the question or the list it came from. An issue with no causes has neither: there a Lead who started it
         goes back to the issue as it was before, and a Lead looking at an issue someone else is on goes back one screen */
      if (name === 'h-back') { const q = ir(r[1]); const none = !!q.hand && q.hand.line === 'nocause'; q.hand = null; q.causeId = null;
        if (none && lead()) { if (starter(q) === me()) Object.assign(q, { status: 'open', by: null, diag: null }); else if (S().stack.length > 1) S().stack.pop(); }
        draw(); top(); return; }
      /* only an Operator hands an issue to the Lead, and who did is kept */
      if (name === 'h-send') { const q = ir(r[1]); if (!q.hand || lead()) return; keepAdded(q, q.hand); q.sent = q.hand.line || ''; q.hand = null; q.confirm = false; q.back = false; q.handBy = me(); q.status = 'lead'; draw(); top(); return; }
      /* a Lead or a Senior Lead has nobody to hand it to: the same screen closes the issue, with what they found */
      if (name === 'h-close') { const q = ir(r[1]); if (!q.hand || !lead()) return; keepAdded(q, q.hand); q.sent = q.hand.line || ''; q.hand = null; q.status = 'closed'; draw(); top(); return; }
      /* a photo or a voice note, on the hand-over or on "Something else". A tap adds; only its own Remove link takes it off */
      if (/^add-(photo|voice)(-x)?$/.test(name)) { const o = from === 'issue' ? ir(r[1]).hand : from === 'report' ? (P().rep || {}).other : null; if (!o) return; o[name.split('-')[1]] = !/-x$/.test(name); draw({ keep: true }); return; }
      /* the Lead's two answers to an issue handed over: close it, or send it back to be worked on */
      if (name === 'l-close' || name === 'l-back') { const q = ir(r[1]); if (!lead() || q.status !== 'lead') return;
        if (name === 'l-close') q.status = q.confirm ? 'false' : 'closed'; else Object.assign(q, { status: 'open', confirm: false, why: null, asking: false, hand: null, sent: '', causeId: null, run: null, diag: null, back: true, backBy: me(), by: null, handBy: null });
        draw(); top(); return; }
      if (name === 'r-up') { P().rep = { upId: id }; draw(); top(); return; }
      if (name === 'r-eq') { P().rep.eqId = id; draw(); top(); return; }
      if (name === 'r-here') { const vm = VM(); if (d.level === 'eq') { const e = vm.eqById(id); if (!e) return; P().rep = { upId: e.isUp ? e.id : e.upId, eqId: e.id, here: 'eq' }; } else P().rep = { upId: id, here: 'up' }; if (from === 'report') draw(); else go(['report']); top(); return; }   /* Back returns to the page it was opened from */
      /* "Something else" asks what is wrong before it is sent; what was added stays with the issue */
      if (name === 'r-pick' && id === '@other') { if (!P().rep.eqId) return; P().rep.other = newHand(); draw(); top(); return; }
      if (name === 'r-pick' || name === 'r-send') { const o = name === 'r-send' ? P().rep.other : null; if (name === 'r-send' && !o) return; const pr = o ? { id: '@other', name: 'Something else', causes: [], flowId: null } : VM().problemsFor(P().rep.eqId).find((p) => p.id === id); if (!pr) return; const x = VM().reportIssue(P().rep.eqId, pr, P().added.length + 1); x.reportedBy = me(); P().added.push(x); if (o) ir(x.id).added = { photo: !!o.photo, voice: !!o.voice }; P().rep = { sent: x.id }; draw(); top(); return; }   /* v8: it says Sent, and stays where the person was. The role that reported it is kept */
      if (!cr) return; const s = curStep(cr); const R = cr.R;
      if (name === 'ans') { R.ans[s.id] = d.a; draw({ keep: true }); return; }
      if (name === 'wait') { if (R.wait[s.id]) return; R.wait[s.id] = true; draw({ keep: true }); return; }   /* a second tap does not un-press it */
      if (name === 'photo' || name === 'photo-x') { R.photo[s.id] = name === 'photo'; draw({ keep: true }); return; }   /* a second tap does not undo: Remove does */
      if (name === 'link') { R.link[s.id] = !R.link[s.id]; draw({ keep: true }); return; }
      if (name === 'prev') { R.i = Math.max(0, (R.i || 0) - 1); draw(); top(); return; }
      if (name === 'next') { if (!stepOk(s, R)) return; R.done[s.id] = true; const i0 = R.i || 0; const lastI = i0 >= cr.flow.steps.length - 1;
        /* v8: a step that needs the Lead's sign-off pauses the task for an Operator, and so does the end of a task that needs it whole */
        if (cr.kind === 'task') { const t = taskOf(r[1]); const sgd = R.signed || (R.signed = {});
          if (s.approve && !sgd[s.id]) { if (me() === 'op') { R.sign = { sid: s.id, i: i0 }; delete R.back; delete R.last; draw(); top(); return; } sgd[s.id] = true; }
          if (lastI && t && t.signoff && !s.approve && me() === 'op') { R.sign = { whole: true, i: i0 }; delete R.back; delete R.last; draw(); top(); return; } }
        if (!lastI) { R.i = i0 + 1; draw(); top(); return; } if (cr.kind === 'task') R.fin = true; else cr.q.status = 'verify'; draw(); top(); }
    }
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-act]'); if (!b || !el.contains(b) || b.disabled) return;
      const d = {}; Array.from(b.attributes).forEach((a) => { if (a.name.indexOf('data-') === 0) d[a.name.slice(5)] = a.value; });
      act(d.act, d);
    });
    el.addEventListener('input', (ev) => {
      const t = ev.target; const k = t.getAttribute && t.getAttribute('data-in'); if (!k) return;
      if (k === 'q') { S().q = t.value; S().f.search = {}; S().open = Object.assign({}, S().open, { 's:issue': false, 's:stage': false, 's:up': false, 's:eq': false, 's:plant': false }); syncSearch(); return; }
      if (k === 'ask') { const b = el.querySelector('[data-act="ask-send"]'); if (b) b.disabled = !F().enough(t.value); return; }
      const cr = curRun(); if (!cr) return; const s = curStep(cr); cr.R.val[s.id] = t.value; const ok = stepOk(s, cr.R); const nx = el.querySelector('[data-act="next"]'); if (nx) nx.disabled = !ok; const why = el.querySelector('[data-why]'); if (why) { why.hidden = ok; why.innerHTML = stepWhy(speaker(lang()), s, cr.R); }
    });
    el.addEventListener('keydown', (ev) => {
      const t = ev.target; const k = t.getAttribute && t.getAttribute('data-in');
      if (ev.key === 'Escape' && S().sheet) { act('sheet-x'); return; }
      if (ev.key !== 'Enter' || !k) return;
      if (k === 'q') { ev.preventDefault(); act('q-go'); } else if (k === 'ask') { ev.preventDefault(); act('ask-send'); }
    });
    el.addEventListener('toggle', (ev) => { const d = ev.target; const k = d && d.getAttribute && d.getAttribute('data-keep'); if (k) S().open[k] = d.open; }, true);
    I.draw = draw; I.set = (s) => { I.S = s; draw(); top(); }; I.route = route; I.lang = lang; I.act = act; I.vm = VM; I.html = () => el.innerHTML;
    I.watching = () => S().watch || '';
    I.ask = (text) => A().ask(ixOf(VM()), VM(), sit(), text, S().ai.ctx, word); I.pressing = pressing;
    draw(); return I;
  }

  /* ── states a reviewer can jump to ────────────────────────────────────────────────────────────────────── */
  const state = (o) => Object.assign({ role: 'op', access: [DEFAULT], plant: DEFAULT, stack: [['home']], q: '', f: {}, open: {}, sheet: null, recent: [], ai: { msgs: [], ctx: null }, by: {}, lang: null, homeSample: false, visit: '', watch: '', tapped: false }, o || {});
  const mine = (s) => s.by[s.plant] || (s.by[s.plant] = newPlantState());
  function runTo(flow, k) { const R = newRun(); R.started = true; R.i = k; arr(flow.steps).slice(0, k).forEach((s) => { R.done[s.id] = true; if (s.type === 'reading') R.val[s.id] = '0.4'; if (s.photo) R.photo[s.id] = true; if (s.type === 'question') R.ans[s.id] = 'Yes'; if (s.type === 'wait') R.wait[s.id] = true; }); return R; }
  function presets(VM) {
    const PR = {}; const key = VM.key; const st = (o) => state(Object.assign({ plant: key, access: [key] }, o || {}));
    const t = VM.demoTask; const f = t && t.flow; const idx = (fl, fn, d) => { const k = arr(fl && fl.steps).findIndex(fn); return k < 0 ? d : k; };
    const i1 = VM.issues.find((x) => x.id === 'i1') || VM.issues[0] || null; const i3 = VM.issues.find((x) => x.id === 'i3') || null;
    const richest = (x) => (x ? x.causes.filter((c) => c.fix).sort((a, b) => { const sc = (c) => arr(c.fix.steps).reduce((n, s) => n + (s.type === 'reading' ? 3 : 0) + (s.photo ? 2 : 0) + (s.type === 'question' ? 1 : 0), 0); return sc(b) - sc(a); })[0] || null : null);
    const c1 = richest(i1); const c3 = i3 ? i3.causes.find((c) => c.fix && arr(c.fix.steps).some((s) => s.link)) : null;
    const all = plants().map((p) => p.key); const several = all.includes(key) ? [key].concat(all.filter((k) => k !== key)) : all;
    const rich = (u) => u.sensors.length + u.eq.length * 2 + (VM.issues.some((x) => x.upId === u.id) ? 20 : 0) + (VM.today.some((q) => q.eqIds.some((id) => u.ids.includes(id))) ? 6 : 0);
    const upDemo = VM.ups.slice().sort((a, b) => rich(b) - rich(a))[0] || null;
    const eqDemo = (i3 && VM.eqById(i3.eqId)) || VM.eqs.find((e) => !e.isUp && e.nSens) || VM.eqs[0] || null;
    const has = (re) => VM.eqs.some((e) => re.test(e.typeName));
    PR.today = () => st();
    PR.plant = () => st({ stack: [['home'], ['plant']] });
    PR.homeAtt = () => st({ stack: [['home'], ['plant']], f: { home: { att: ['y'] } } });
    if (VM.stages[0]) PR.homeStage = () => st({ stack: [['home'], ['plant']], f: { home: { stage: [VM.stages[VM.stages.length > 1 ? 1 : 0].key] } } });
    if (upDemo) PR.up = () => st({ stack: [['home'], ['up', upDemo.id]] });
    if (eqDemo) PR.eq = () => st({ stack: [['home'], ['up', eqDemo.upId], ['eq', eqDemo.id]].filter((r) => r[1] !== '@loose') });
    PR.search0 = () => st({ stack: [['home'], ['search']], q: '' });
    PR.search1 = () => st({ stack: [['home'], ['search']], q: 'b' });
    PR.search = () => st({ stack: [['home'], ['search']], q: has(/blower/i) ? 'blower' : has(/pump/i) ? 'pump' : ((VM.ups[0] || {}).tag || 'tank').slice(0, 3).toLowerCase() });
    PR.searchHi = () => st({ stack: [['home'], ['search']], q: has(/pump/i) ? 'फीड पंप' : 'टैंक' });
    PR.searchTa = () => st({ stack: [['home'], ['search']], q: 'பம்ப்', lang: 'ta' });
    PR.searchLvl = () => st({ stack: [['home'], ['search']], q: has(/pump/i) ? 'pump' : 'tank', f: { search: { lvl: ['eq'] } } });
    if (VM.stages[0]) PR.searchStage = () => st({ stack: [['home'], ['search']], q: String(VM.stages[VM.stages.length - 1].label).slice(0, 5).toLowerCase() });
    PR.searchNone = () => st({ stack: [['home'], ['search']], q: 'conveyor' });
    PR.tasks = () => st({ stack: [['tasks']] });
    PR.tasksF = () => st({ stack: [['tasks']], f: { tasks: { when: ['later'] } } });
    if (t) {
      PR.taskStart = () => st({ stack: [['tasks'], ['task', t.id]] });
      if (f) {
        const run = (k) => { const s = st({ stack: [['tasks'], ['task', t.id]] }); mine(s).tr[t.id] = runTo(f, k); return s; };
        PR.taskStep = () => run(0);
        PR.taskReading = () => run(idx(f, (s) => s.type === 'reading', 0));
        PR.taskPhoto = () => run(idx(f, (s) => !!s.photo, f.steps.length - 1));
        PR.taskWait = () => run(idx(f, (s) => s.type === 'wait' || s.type === 'question', 0));
        PR.taskDone = () => { const s = run(f.steps.length - 1); const R = mine(s).tr[t.id]; R.fin = true; R.i = f.steps.length - 1; arr(f.steps).forEach((q) => { if (q.type === 'reading') R.val[q.id] = '0.4'; }); return s; };
      }
    }
    { const tS = VM.signTask; const fS = tS && tS.flow; const kS = fS ? arr(fS.steps).findIndex((q) => q.approve) : -1;
      if (tS && kS >= 0) { const at = (role, fn) => { const s = st({ role, stack: role === 'op' ? [['tasks'], ['task', tS.id]] : [['home'], ['task', tS.id]] }); const R = runTo(fS, kS); if (fn) fn(R, s); mine(s).tr[tS.id] = R; return s; };
        const wait = (R) => { const q = fS.steps[kS]; R.done[q.id] = true; if (q.photo) R.photo[q.id] = true; if (q.type === 'reading') R.val[q.id] = '0.4'; R.sign = { sid: q.id, i: kS }; };
        PR.signStep = () => at('op', (R) => { const q = fS.steps[kS]; if (q.photo) R.photo[q.id] = true; if (q.type === 'reading') R.val[q.id] = '0.4'; });
        PR.signWait = () => at('op', wait);
        PR.signList = () => { const s = at('op', wait); s.stack = [['tasks']]; return s; };
        PR.signLead = () => { const s = at('lead', wait); s.stack = [['home']]; return s; };
        PR.signLeadOpen = () => at('lead', wait);
        PR.signOn = () => at('op', (R) => { const q = fS.steps[kS]; R.done[q.id] = true; (R.signed = {})[q.id] = true; R.last = { ok: true, i: kS, whole: false, by: 'lead' }; if (kS < fS.steps.length - 1) R.i = kS + 1; else R.fin = true; });
        PR.signBack = () => at('op', (R) => { const q = fS.steps[kS]; R.back = { sid: q.id, whole: false, by: 'lead' }; R.last = { ok: false, i: kS, whole: false, by: 'lead' }; }); } }
    PR.issues = () => st({ stack: [['issues']] });
    PR.issuesF = () => st({ stack: [['issues']], f: { issues: { sev: [(VM.issues.slice().sort((a, b) => SEV_RANK[a.band] - SEV_RANK[b.band])[0] || { band: 'major' }).band] } } });
    if (i1) {
      const at = (status, extra) => { const s = st({ stack: [['issues'], ['issue', i1.id]] }); mine(s).ir[i1.id] = Object.assign({ status, causeId: null, run: null }, extra || {}); return s; };
      PR.issueOpen = () => at('open'); PR.issueCauses = () => at('started');
      /* v8: the list of causes for someone who knows already, asking for help, and why it is not a real problem */
      PR.issueList = () => at('started', { diag: { at: null, n: 0, list: true } }); PR.issueHelp = () => at('open', { help: true, helpBy: ['op'] }); PR.issueWhy = () => at('open', { asking: true });
      /* handing over: the small screen that asks what was found, what the Operator then sees, and what the Lead gets */
      PR.issueHand = () => at('started', { diag: { at: null, n: 0, list: true }, hand: { line: null, photo: true, voice: false } });
      PR.issueWithLead = () => at('lead', { sent: '', added: { photo: true, voice: false }, handBy: 'op' });
      PR.leadHanded = () => { const s = at('lead', { confirm: true, why: 'sensor', handBy: 'op' }); s.role = 'lead'; s.stack = [['home']]; return s; };
      PR.leadConfirm = () => { const s = at('lead', { confirm: true, why: 'sensor', handBy: 'op' }); s.role = 'lead'; return s; };
      /* what a Lead sees when the Operator asked for help: on Overview, and inside the issue */
      PR.leadHelp = () => { const s = at('open', { help: true, helpBy: ['op'] }); s.role = 'lead'; s.stack = [['home']]; return s; };
      PR.leadHelpIssue = () => { const s = at('open', { help: true, helpBy: ['op'] }); s.role = 'lead'; return s; };
      if (c1) { PR.fixStep = () => at('fixing', { causeId: c1.id, run: runTo(c1.fix, 0) }); PR.fixReading = () => at('fixing', { causeId: c1.id, run: runTo(c1.fix, idx(c1.fix, (s) => s.type === 'reading', idx(c1.fix, (s, k) => k > 0 && (!!s.photo || s.type === 'question'), Math.min(1, c1.fix.steps.length - 1)))) }); PR.verify = () => at('verify', { causeId: c1.id, run: runTo(c1.fix, c1.fix.steps.length - 1) }); PR.closed = () => at('closed', { causeId: c1.id, run: runTo(c1.fix, c1.fix.steps.length - 1) });
        if (W.US_WATCH) { const K = W.US_WATCH; const has = (k) => !!K.videoOf(c1.fix, k, 'en'); const mid = idx(c1.fix, (q, k) => k > 0 && has(k), idx(c1.fix, (q, k) => has(k), 0)); const other = idx(c1.fix, (q, k) => k > mid && has(k) && K.jobOf(c1.fix, k) !== K.jobOf(c1.fix, mid), mid);
          const on = (k, lang) => { const s = at('fixing', { causeId: c1.id, run: runTo(c1.fix, k) }); s.watch = c1.fix.id + ':' + k; if (lang) s.lang = lang; return s; };
          PR.vidOff = () => at('fixing', { causeId: c1.id, run: runTo(c1.fix, mid) }); PR.vidOn = () => on(mid); PR.vidOther = () => on(other);
          PR.vidHi = () => { const s = PR.vidOff(); s.lang = 'hi'; return s; }; PR.vidHiOn = () => on(mid, 'hi'); PR.vidTa = () => { const s = PR.vidOff(); s.lang = 'ta'; return s; }; }
      }
    }
    if (i3 && c3) PR.fixLink = () => { const s = st({ stack: [['issues'], ['issue', i3.id]] }); const k = idx(c3.fix, (q) => !!q.link, 0); const R = runTo(c3.fix, k); R.link[c3.fix.steps[k].id] = true; mine(s).ir[i3.id] = { status: 'fixing', causeId: c3.id, run: R }; return s; };
    PR.report = () => st({ stack: [['report']] });
    if (eqDemo) PR.reportOther = () => { const s = st({ stack: [['report']] }); mine(s).rep = { upId: eqDemo.isUp ? eqDemo.id : eqDemo.upId, eqId: eqDemo.id, other: { photo: false, voice: true } }; return s; };
    PR.lead = () => st({ role: 'lead' });
    /* 18 Dec: readings on the home page by role (a sample pick where the console has none yet), a shared blower, a calculated value */
    PR.homeRd = () => st({ homeSample: true }); PR.homeRdLead = () => st({ role: 'lead', homeSample: true }); PR.homeRdSenior = () => st({ role: 'senior', homeSample: true }); PR.homeRdHi = () => { const s = st({ homeSample: true }); s.lang = 'hi'; return s; };
    { const sh = VM.issues.find((x) => arr(x.upIds).length > 1); if (sh) { PR.sharedList = () => st({ stack: [['issues']] }); PR.sharedIssue = () => st({ stack: [['issues'], ['issue', sh.id]] }); if (sh.eqId) PR.sharedEq = () => st({ stack: [['issues'], ['eq', sh.eqId]] }); PR.sharedUp = () => st({ stack: [['home'], ['up', sh.upIds[1]]] }); }
      const ci = VM.issues.find((x) => x.src === 'calc'); if (ci) PR.calcIssue = () => st({ stack: [['issues'], ['issue', ci.id]] }); }
    PR.lang = () => st({ stack: [['home'], ['lang']] });
    /* v8: the alarm a Major raises on the phone, and what a client sees */
    if (i1) PR.alarm = () => st({ stack: [['home'], ['alarm', i1.id]] });
    PR.client = () => st({ role: 'client' });
    /* several plants */
    PR.onePlant = () => st();
    PR.manyHome = () => st({ access: several });
    PR.plants = () => st({ access: several, sheet: 'plants' });
    PR.plantsWide = () => st({ access: several, sheet: 'plants', role: 'senior' });
    if (several.length > 1) PR.otherPlant = () => state({ access: several, plant: several.find((k) => safe(() => vmOf(k).plant.state, '') === 'live') || several[1], role: 'senior' });
    PR.searchPlant = () => st({ access: several, stack: [['home'], ['search']], q: 'stp' });
    /* the assistant */
    const talk = (o, pairs) => { const s = st(Object.assign({ stack: [['home'], ['ask']] }, o || {})); s.ai = { msgs: [], ctx: (o && o.ctx) || null }; s.say = pairs; return s; };
    PR.ask = () => talk();
    if (upDemo) PR.askPlace = () => talk({}, [`Readings at ${upDemo.tag}`]);
    PR.askLimits = () => talk({}, [VM.readingNames.includes('Level') ? 'What are the limits on level?' : 'What are the limits?']);
    PR.askHi = () => talk({ lang: 'hi' }, ['आज के काम क्या हैं?']);
    PR.askWho = () => talk({}, ['Who is told about a major issue?']);
    PR.askUnknown = () => talk({}, ['What is the weather tomorrow?']);
    if (i1) PR.askIssue = () => talk({ stack: [['issues'], ['issue', i1.id], ['ask']], ctx: ['issue', i1.id] }, ['Why did this open?']);
    return PR;
  }
  /* a state may carry questions to put to the assistant once it is on screen (used by the review page and the tests) */
  function mount(el, s, opts) { const pending = arr(s.say); delete s.say; const I = App(el, s, Object.assign({ still: true }, opts || {})); if (pending.length) { pending.forEach((q) => I.act('ask-send', { text: q })); } const set0 = I.set; I.set = (n) => { const p = arr(n.say); delete n.say; set0(n); p.forEach((q) => I.act('ask-send', { text: q })); }; return I; }

  W.USER = { vm: null, build, vmOf, plants, mount, presets, state, LANGS, ROLE, globalLang, word, speaker, said: saidOf, KEY: DEFAULT, DEFAULT };
})();
