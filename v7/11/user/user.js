/* v7/9 · user/user.js — what a plant's people see on the phone, drawn from what the configuration console set up.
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
  const V = () => W.V7; const C = () => W.CTL; const F = () => W.US_FIND; const A = () => W.US_ASSIST;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const safe = (fn, d) => { try { const r = fn(); return r == null ? d : r; } catch (e) { return d; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cap = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const TIER = { A: 'Critical', B: 'Essential', C: 'Standard' };
  const KIND = { routine: 'Routine check', work: 'Routine work', test: 'Manual testing', pm: 'Preventive maintenance', calibration: 'Calibration', condition: 'Condition-based' };
  const ROLE = { op: 'Operator', lead: 'Lead', senior: 'Senior Lead' };
  /* v7/11: three lines. An issue the app holds as 'emergency' is a Major issue from an alert marked Emergency: it is shown as Major with the mark */
  const BANDS = ['caution', 'minor', 'major'];
  const SEV_RANK = { emergency: 0, major: 1, minor: 2, caution: 3 };
  const DONE = ['closed', 'false', 'lead'];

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
  /* 24 Dec: who is told about a visit at one step, from the User Center's rules for tasks */
  function taskWhoWord(tier, step, lang) {
    const UC = W.V7UC; if (!UC || !UC.taskTold) return ''; const tr = (x) => word1(x, lang) || x; const ts = UC.taskTold(tier || 'B', step);
    if (!ts.length) return tr(step === 'remind' ? 'Nobody is reminded' : 'Nobody is told');
    const by = {}; ts.forEach((t) => { (by[t.how] = by[t.how] || []).push(tr(t.name)); });
    return ['call', 'whatsapp', 'sms', 'alarm', 'app', 'email'].filter((h) => by[h]).map((h) => `${by[h].join(', ')}: ${tr(WHOW[h])}`).join(' \u00b7 ');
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
  function speaker(lang) {
    const U = (W.US_UNITS || {})[lang] || (W.US_UNITS || {}).en; const o = { lang, miss: 0 };
    /* the screen's own words: always translated; {name} is filled with ready HTML */
    o.T = (text, vars) => { let s = word(text, lang); if (s == null) s = text; s = esc(s); if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(vars[k]); }); return s; };
    /* a name or a sentence that comes from the set-up: shown in English and marked where no translation exists yet */
    o.N = (text) => { if (text == null || text === '') return ''; const s = word(String(text), lang); if (s == null) { if (lang === 'en') return esc(text); o.miss++; return `<span class="us-en" lang="en">${esc(text)}</span>`; } return esc(s); };
    /* the same, for a phrase that starts a line: its first letter is raised after it is translated */
    o.NC = (text) => { if (text == null || text === '') return ''; const s = word(String(text), lang); if (s == null) { if (lang === 'en') return esc(cap(text)); o.miss++; return `<span class="us-en" lang="en">${esc(cap(text))}</span>`; } return esc(cap(s)); };
    const unit = (n, u) => `${n} ${esc(U[u][n === 1 ? 0 : 1])}`;
    o.durMin = (m) => { m = Math.max(1, Math.round(m)); if (m < 60) return unit(m, 'min'); const h = m / 60; if (h >= 48 && Math.round(h) % 24 === 0) return unit(Math.round(h) / 24, 'day'); if (Math.round(h) === 24) return unit(1, 'day'); const hh = Math.floor(h); const mm = m - hh * 60; return unit(hh, 'hour') + (mm && hh < 6 ? ' ' + unit(mm, 'min') : ''); };
    o.dur = (h) => o.durMin(h * 60);
    o.every = (ev, fallback) => { if (!ev || !U[ev.unit]) return o.N(fallback || ''); const n = +ev.n || 1; return n === 1 ? esc(U.every1[ev.unit]) : esc(U.every).replace('{n}', n).replace('{u}', esc(U[ev.unit][1])); };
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
    const sensOf = (ids) => sens.filter((s) => ids.includes(s.eqId)).map((s) => ({ id: s.id, tag: s.tag, name: s.name, unit: s.unit || '', kind: s.kind, v: s.latest ? s.latest.v : null, eqId: s.eqId, eqTag: s.eqTag, onPipe: !!s.onPipe || !!s.nextPhase || (RD[s.name] || {}).where === 'connection' }));
    const runOf = (id) => { const s = sens.find((x) => x.eqId === id && x.kind === 'status' && x.name === 'Run status' && x.latest); return s ? (+s.latest.v ? 'on' : 'off') : null; };
    const eqRow = (id) => { const e = eqBy[id]; if (!e) return null; const up = home[id] || null; return { id, tag: e.tag, name: e.name, typeName: e.typeName, tier: e.tier || null, run: runOf(id), isUp: upIds.has(id), upId: up || '@loose', stage: up ? stageOfUp[up] : null, nSens: sens.filter((s) => s.eqId === id).length }; };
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
    out.crit = (tier) => safe(() => CR.plant(KEY, tier), null) || { remind: 4, repeat: 8, lead: 24, senior: 48 };
    out.sev = (band) => (band === 'caution' ? null : safe(() => SV.plant(KEY, band), null) || { start: 8, fix: 24 });
    out.who = (band) => safe(() => SV.WHO[band], null) || { now: '', start: '', fix: '', twice: '' };
    out.unitOf = (reading) => (RD[reading] ? RD[reading].unit || '' : '');
    out.linkOf = (step) => { const x = step && step.link ? safe(() => C().linkTarget(step.link), null) : null; if (!x) return null; const f = flowById(x.flow); return { name: x.name, steps: f ? arr(f.steps) : [] }; };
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
    { const tier = lateSet.map((t) => t.tier).filter(Boolean).sort()[0] || null; const lateH = out.crit(tier).lead + 1; lateSet.forEach((t) => { t.today = { state: 'overdue', lateH }; }); }
    demoSet.forEach((t) => { t.today = { state: 'now', at: hhmm(now) }; });
    { const slot = {}; let n = 0; rest.forEach((t) => { const k = vkey(t) || t.id; if (!(k in slot)) slot[k] = n++; t.today = { state: 'later', at: hhmm(now + (slot[k] + 1) * 75 * 60000) }; }); }
    out.demoTask = demo; out.lateTask = late; out.lateVisit = lateSet;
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
    const cands = ap.map((p) => { const e = eqBy[p.eqId]; const lt = e ? safe(() => v.libType(e.dbType || e.code), null) : null; const la = lt ? arr(lt.alerts).find((x) => x.name === p.name) : null; const cs = la ? causeList(la.flowId, la.issueTypeId) : []; return { p, e, la, cs, nfix: cs.filter((c) => c.fix).length }; }).filter((x) => x.e && x.nfix >= 1);
    cands.sort((a, b) => ((b.p.decided === 'accepted') - (a.p.decided === 'accepted')) || (b.nfix - a.nfix));
    if (cands[0]) {
      const { p, e, la, cs } = cands[0]; const bands = p.limits.bands; const line = bands.major != null ? 'major' : ['minor', 'caution'].find((b) => bands[b] != null) || 'minor'; const band = line === 'major' && safe(() => v.markOf(KEY, p.sensorId, p.dir).on, false) ? 'emergency' : line;
      const s = sens.find((x) => x.id === p.sensorId) || {}; const valid = arr(s.valid).length === 2 ? s.valid : [0, 100]; const limit = bands[line]; const below = p.dir === 'below';
      const stepV = Math.max(Math.abs(limit) * 0.012, (valid[1] - valid[0]) * 0.008, 0.1); const r1 = (x) => Math.round(x * 10) / 10;
      const inside = (x) => BANDS.every((b) => bands[b] == null || (below ? x > bands[b] : x < bands[b]));
      const cur = s.latest ? s.latest.v : null; const mid = BANDS.map((b) => bands[b]).filter((x) => x != null).reduce((a, b) => (below ? Math.max(a, b) : Math.min(a, b)));
      out.issues.push({ id: 'i1', src: 'limit', title: p.name, band, eqId: p.eqId, tag: e.tag, eqName: e.name, upId: out.homeOf(p.eqId), tier: e.tier || null, reading: p.reading, sTag: s.tag || '', unit: p.limits.unit || '', kindR: p.limits.kind || '', below, limit, val: r1(below ? limit - stepV : limit + stepV), okVal: cur != null && inside(cur) ? cur : r1(below ? mid + (valid[1] - mid) * 0.3 : mid - (mid - valid[0]) * 0.2), bands, valid, hold: la && la.hold != null ? la.hold : 5, causes: cs, openedMin: 12, who: null });
    }
    const xs = offers.filter((o) => !o.skipped && o.state !== 'left' && o.starts && o.starts.kind === 'issue' && o.starts.flowId).map((o) => ({ o, cs: causeList(o.starts.flowId, null) })).filter((x) => x.cs.some((c) => c.fix));
    xs.sort((a, b) => ((b.o.state === 'applied') - (a.o.state === 'applied')) || (SEV_RANK[a.o.emergency ? 'emergency' : a.o.band in SEV_RANK ? a.o.band : 'caution'] - SEV_RANK[b.o.emergency ? 'emergency' : b.o.band in SEV_RANK ? b.o.band : 'caution']));
    out.counts.across = offers.filter((o) => !o.skipped && o.state !== 'left').length; out.counts.acrossApplied = offers.filter((o) => o.state === 'applied').length;
    if (xs[0]) { const { o, cs } = xs[0]; const sv = out.sev(o.band) || { start: 1 }; const isUp = ups.some((u) => u.id === o.upId);
      out.issues.push({ id: 'i2', src: 'across', title: o.name, band: o.emergency ? 'emergency' : o.band, eqId: eqBy[o.upId] ? o.upId : null, tag: o.upTag, eqName: o.upName || '', upId: isUp ? o.upId : out.homeOf(o.upId), tier: tierOf(o.upId) || (isUp ? safe(() => CR.upTier(KEY, o.upId).tier, null) : null), sentence: safe(() => UA.sentence(null, o), ''), hold: o.hold, causes: cs, openedMin: Math.round(sv.start * 60 + 20) }); }
    /* 18 Dec: one from a calculated value past a line of its own limits */
    { const DY = W.V7DYN; const dys = arr(safe(() => DY.offers(KEY), [])).filter((o) => o.lim && !o.missing.length && !o.choose);
      const opens = (o, x) => DY.startsOf(o.def, o.lim, x.dir, x.band).kind === 'issue'; const dc = dys.find((o) => o.hit && opens(o, o.hit)) || dys.find((o) => o.value != null && DY.linesOf(o.lim).some((x) => opens(o, x))) || dys.find((o) => DY.linesOf(o.lim).some((x) => opens(o, x)));
      if (dc) { const l = dc.lim; const lines = DY.linesOf(l).filter((x) => opens(dc, x)); const ln = dc.hit && opens(dc, dc.hit) ? { dir: dc.hit.dir, band: dc.hit.band, v: dc.hit.limit } : lines.find((x) => x.band === 'minor') || lines[0];
        const below = ln.dir === 'below'; const bands = {}; BANDS.forEach((x) => { bands[x] = l[ln.dir][x] != null ? l[ln.dir][x] : null; }); const set = BANDS.map((x) => bands[x]).filter((x) => x != null); const r1 = (x) => Math.round(x * 10) / 10;
        const span = Math.max(Math.max(...set) - Math.min(...set), Math.abs(ln.v) * 0.2, 1); const valid = dc.def.unit === '%' ? [0, 100] : [r1(Math.min(...set) - span), r1(Math.max(...set) + span)];
        const stepV = Math.max(Math.abs(ln.v) * 0.03, 0.1); const val = dc.hit ? dc.value : r1(below ? ln.v - stepV : ln.v + stepV); const inner = below ? Math.max(...set) : Math.min(...set);
        const okVal = dc.value != null && !DY.hitOf(l, dc.value) ? dc.value : r1(below ? inner + (valid[1] - inner) * 0.3 : inner - (inner - valid[0]) * 0.3);
        const isUp = ups.some((u) => u.id === dc.subjId); const st = DY.startsOf(dc.def, l, ln.dir, ln.band); const from = dc.inputs.map((q) => (q.found.find((z) => z.id === q.pick) || {}).tag).filter(Boolean);
        out.issues.push({ id: 'i4', src: 'calc', title: st.name, band: ln.band === 'major' && l.em && l.em[ln.dir] ? 'emergency' : ln.band, eqId: eqBy[dc.subjId] ? dc.subjId : null, tag: dc.tag, eqName: dc.sk === 'plant' ? '' : dc.name || '', upId: isUp ? dc.subjId : eqBy[dc.subjId] ? out.homeOf(dc.subjId) : null, tier: tierOf(dc.subjId) || (isUp ? safe(() => CR.upTier(KEY, dc.subjId).tier, null) : null),
          reading: dc.def.name, sTag: '', from, unit: dc.def.unit || '', kindR: '', below, limit: ln.v, val, okVal, bands, valid, hold: l.hold, causes: st.flowId ? causeList(st.flowId, null) : [], openedMin: 35, who: null }); } }
    const prefer = (e) => (/blower/i.test(e.typeName) ? 0 : 1); let rep = null;
    eqs.slice().sort((a, b) => prefer(a) - prefer(b)).some((e) => arr(W.ISSUES).filter((q) => arr(q.homeTypes).includes(e.typeName)).some((it) => { const cs = causeList(it.flow, it.id); if (!cs.some((c) => c.fix && arr(c.fix.steps).some((s) => s.link))) return false; rep = { e, it, cs }; return true; }));
    if (rep) out.issues.push({ id: 'i3', src: 'reported', title: rep.it.name, band: 'minor', eqId: rep.e.id, tag: rep.e.tag, eqName: rep.e.name, upId: out.homeOf(rep.e.id), tier: rep.e.tier || null, causes: rep.cs, openedMin: 180 });
    const stageAt = (upId) => (upId && stageOfUp[upId] ? stageOfUp[upId] : null);
    const shareOf = (eqId) => (eqId && !upIds.has(eqId) ? out.upsOf(eqId).map((u) => u.id) : []);
    const spread = (x) => { x.stage = stageAt(x.upId); x.upIds = shareOf(x.eqId); x.stages = x.upIds.length > 1 ? [...new Set(x.upIds.map(stageAt).filter(Boolean))] : [x.stage]; return x; };
    out.issues.forEach(spread);
    out.problemsFor = (eqId) => { const e = eqBy[eqId]; if (!e) return []; const u = ups.find((x) => x.id === eqId); const names = [e.typeName, u && u.typeName].filter(Boolean); return arr(W.ISSUES).filter((q) => arr(q.homeTypes).some((t) => names.includes(t))).map((it) => ({ id: it.id, name: it.name, causes: causeList(it.flow, it.id) })); };
    out.reportIssue = (eqId, pr, k) => { const e = eqBy[eqId]; const upId = out.homeOf(eqId); return spread({ id: 'r' + k, src: 'reported', title: pr.name, band: 'minor', eqId, tag: e.tag, eqName: e.name, upId, tier: e.tier || null, causes: pr.causes, openedMin: 0, mine: true }); };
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
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', 18),
    tick: svg('<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>', 14),
    x: svg('<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>', 14),
    clock: svg('<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 14),
    spark: svg('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="currentColor"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" fill="currentColor"/>', 18),
    send: svg('<path d="M4 12l16-7-6 16-2.5-6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>', 20),
  };
  const attrs = (data) => Object.keys(data || {}).map((k) => ` data-${k}="${esc(data[k])}"`).join('');
  const chip = (cls, html, title) => `<span class="us-c ${cls}"${title ? ` title="${title}"` : ''}>${html}</span>`;
  const sevChip = (L, band) => (band === 'emergency' ? chip('us-c-sev us-sev-major', L.T('Major'), L.T('Severity')) + chip('us-c-sev us-sev-em', L.T('Emergency')) : chip(`us-c-sev us-sev-${esc(band)}`, L.T(cap(band)), L.T('Severity')));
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
  const newPlantState = () => ({ tr: {}, ir: {}, added: [], reminded: {}, rep: {} });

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
    const trun = (id) => P().tr[id] || (P().tr[id] = newRun());
    const taskOf = (id) => VM().tasks.find((t) => t.id === id) || null;
    const openIssues = () => issues().filter((x) => !DONE.includes(ir(x.id).status)).sort((a, b) => (SEV_RANK[a.band] - SEV_RANK[b.band]) || (a.openedMin - b.openedMin));
    const todays = () => VM().today.filter((t) => !trun(t.id).fin);
    const route = () => S().stack[S().stack.length - 1];
    const sit = () => ({ role: S().role, issues: issues().map((x) => ({ x, st: ir(x.id) })), tasks: VM().today.map((t) => ({ t, fin: trun(t.id).fin })) });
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
      const sample = chip('us-c-sample', L.T('Sample'));
      if (x.src === 'limit' || x.src === 'calc') {
        const line = L.T(x.below ? '{reading} is below its {band} limit' : '{reading} is above its {band} limit', { reading: `<b>${L.N(x.reading)}</b>`, band: L.T(cap(x.band)) });
        return `<p class="us-fired">${line}</p>${bandBar(x)(x.val)}<dl class="us-kv"><div><dt>${L.T('Now')}</dt><dd class="us-num">${esc(VM().fmtVal(x.val, x.unit, x.kindR))}</dd></div><div><dt>${L.T('Limit')}</dt><dd class="us-num">${esc(VM().fmtVal(x.limit, x.unit, x.kindR))}</dd></div></dl><p class="us-sub">${x.src === 'calc' ? `${infoChip(L.T('Calculated'))}${arr(x.from).map(tag).join('')}` : tag(x.sTag)} ${L.T('held for {t}', { t: L.durMin(x.hold || 1) })} ${sample}</p>`;
      }
      if (x.src === 'across') return `<p class="us-fired">${L.T('Several readings together')}</p><p class="us-cond">${L.N(x.sentence)}</p><p class="us-sub">${L.T('held for {t}', { t: L.durMin(x.hold || 1) })} ${sample}</p>`;
      return `<p class="us-fired">${L.T('Reported by a person')}</p>`;
    }
    const issueState = (x) => { const s = ir(x.id).status; return s === 'open' ? 'new' : DONE.includes(s) ? 'done' : 'mine'; };
    function statusChip(L, x) {
      const r = ir(x.id); const s = issueState(x);
      if (s === 'new') return chip('us-c-new', L.T('Not started'));
      if (s === 'done') return chip('us-c-done', L.T('Closed'));
      const f = r.causeId ? (x.causes.find((c) => c.id === r.causeId) || {}).fix : null;
      return chip('us-c-mine', L.T('You are on it')) + (r.status === 'fixing' && f && r.run ? infoChip(L.T('Step {n} of {m}', { n: Math.min(r.run.i + 1, f.steps.length), m: f.steps.length })) : '');
    }
    /* 18 Dec: what the console picked for this role's home page: the value now, and whether it is inside its limits */
    function homeReadings(L) {
      const vm = VM(); const picked = vm.homeFor(S().role); const list = picked.length ? picked : S().homeSample ? vm.homeSample(S().role) : []; if (!list.length) return '';
      const one = (o) => { const v = o.value == null ? '—' : o.kind === 'calc' ? esc(o.value) : esc(vm.fmtVal(o.value, '', o.kind)); const e = o.placeId ? vm.eqById(o.placeId) : null; const to = e ? [e.isUp ? 'up' : 'eq', e.id] : null;
        const st = o.band ? sevChip(L, o.band) : o.state === 'ok' ? chip('us-c-done', L.T('Within limits')) : '';
        const inner = `<span class="us-rd-n">${L.N(o.name)}</span><span class="us-rd-v"><b class="us-num">${v}</b>${o.unit && o.kind !== 'status' ? `<i>${esc(o.unit)}</i>` : ''}</span><span class="us-row-s">${tag(o.k === 'c' ? o.tag : o.tag || o.where)}${o.k === 'c' ? infoChip(L.T('Calculated')) : ''}${st}</span>`;
        return to ? `<button type="button" class="us-rd-c is-${esc(o.state)}" data-act="${to[0]}" data-id="${esc(to[1])}">${inner}</button>` : `<div class="us-rd-c is-${esc(o.state)}">${inner}</div>`; };
      return `<h2 class="us-h" data-anchor="readings">${L.T('Readings')} · ${list.length}${picked.length ? '' : ' ' + chip('us-c-sample', L.T('Sample'))}</h2><div class="us-rd">${list.map(one).join('')}</div>`;
    }
    const issueRow = (L, x) => row('issue', { id: x.id }, `<span class="us-row-t">${L.N(x.title)}</span><span class="us-row-s">${statusChip(L, x)}${tag(x.tag)}${arr(x.upIds).length > 1 ? infoChip(L.T('In {n} processes', { n: x.upIds.length })) : ''}${critChip(L, x.tier)}${issueState(x) === 'new' ? `<span class="us-ago">${agoText(L, x.openedMin)}</span>` : ''}</span>`, sevChip(L, x.band));
    function dueChip(L, t) { const d = t.today; if (!d) return ''; if (trun(t.id).fin) return chip('us-c-done', L.T('Done')); return d.state === 'overdue' ? chip('us-c-late', L.T('late by {t}', { t: L.dur(d.lateH) })) : d.state === 'now' ? chip('us-c-now', L.T('Due now')) : chip('us-c-time', esc(d.at)); }
    const where = (L, t) => (t.plantLevel ? infoChip(L.T('The whole plant')) : t.tags.length > 2 ? `${tag(t.tags[0])}${infoChip(L.T('On {n} pieces of equipment', { n: t.tags.length }))}` : t.tags.map(tag).join(''));
    /* v7/11: jobs on the same equipment that come round on the same interval are one visit: one line that opens to its jobs.
       A task counted in run-hours or raised by a reading has no visit: it comes on its own */
    const visitKey = (t) => VM().visitKey(t);
    /* 24 Dec: a visit is one thing to do and one thing a person is told about. It counts once, however many jobs it holds */
    const lines = (ts) => VM().lines(ts);
    const visitOf = (t) => { const k = visitKey(t); return k ? VM().today.filter((x) => visitKey(x) === k) : [t]; };
    /* the tasks of the first few lines of a list, so a visit is never cut in half */
    const firstLines = (ts, max) => { const ks = []; const out = []; ts.forEach((t) => { const k = visitKey(t) || t.id; if (!ks.includes(k)) { if (ks.length >= max) return; ks.push(k); } out.push(t); }); return { ts: out, more: lines(ts) - ks.length }; };
    /* where a visit is: the process when it is drawn around one, else the equipment its jobs are on */
    const visitWhere = (L, g) => { const id = /^up:/.test(g.k) ? VM().visitUp(g.ts[0]) : null; const u = id ? VM().upOf(id) : null; if (!u) return where(L, g.ts[0]); const n = new Set([].concat(...g.ts.map((t) => arr(t.eqIds)))).size; return `${tag(u.tag)}${infoChip(L.N(u.typeName))}${n > 1 ? infoChip(L.T('On {n} pieces of equipment', { n })) : ''}`; };
    const visitRows = (L, xs, rowOf, keep) => { const gs = []; xs.forEach((t) => { const k = visitKey(t); let g = k ? gs.find((x) => x.k === k) : null; if (!g) gs.push(g = { k, ts: [] }); g.ts.push(t); });
      return gs.map((g) => (g.ts.length < 2 ? rowOf(g.ts[0]) : `<details class="us-visit"${keep && S().visit === g.k ? ' open' : ''}><summary class="us-visit-s" data-act="visit" data-k="${esc(g.k)}"><span class="us-row-m"><span class="us-row-t">${L.T('One visit: {n} jobs', { n: g.ts.length })}</span><span class="us-row-s">${visitWhere(L, g)}${infoChip(L.every(g.ts[0].every, g.ts[0].everyText))}</span></span><span class="us-row-r">${g.ts.some((t) => t.today && t.today.state === 'overdue') ? chip('us-c-late', L.T('Overdue')) : ''}${ICON.chev}</span></summary><div class="us-visit-b">${g.ts.map(rowOf).join('')}</div></details>`)).join(''); };
    const taskRow = (L, t) => row('task', { id: t.id }, `<span class="us-row-t">${L.N(t.name)}</span><span class="us-row-s">${kindChip(L, t.wt)}${where(L, t)}${critChip(L, t.tier)}</span>`, dueChip(L, t));
    function upRow(L, u, act) {
      const iss = openIssues().filter((x) => issueAt(x, u)); const due = lines(todays().filter((t) => taskAt(t, u.ids)));
      return row(act || 'up', { id: u.id }, `<span class="us-row-t">${tag(u.tag)} ${L.N(u.typeName)}</span><span class="us-row-s">${critChip(L, u.tier)}${infoChip(L.T('{n} equipment', { n: u.ids.length }))}${due ? infoChip(L.T('Tasks today: {n}', { n: due })) : ''}</span>`, iss.length ? sevChip(L, iss[0].band) : chip('us-c-ok', L.T('Nothing open')));
    }
    function eqRowHtml(L, e, act, o) {
      const iss = openIssues().filter((x) => x.eqId === e.id); const up = o && o.where && e.upId && e.upId !== '@loose' ? VM().upOf(e.upId) : null;
      return row(act || 'eq', { id: e.id }, `<span class="us-row-t">${tag(e.tag)} ${L.N(e.typeName)}</span>${e.name && e.name !== e.typeName ? `<span class="us-row-n">${esc(e.name)}</span>` : ''}<span class="us-row-s">${runChip(L, e.run)}${up ? infoChip(L.T('in {where}', { where: esc(up.tag) })) : ''}${critChip(L, e.tier)}${e.nSens ? infoChip(L.T('Sensors: {n}', { n: e.nSens })) : ''}</span>`, iss.length ? sevChip(L, iss[0].band) : '');
    }
    const sensorLi = (L, s) => `<li><span>${tag(s.tag)} ${L.N(s.name)}${s.onPipe ? chip('us-c-pipe', L.T('On a pipe')) : ''}</span><span class="us-num">${s.v == null ? '' : s.kind === 'status' ? chip(+s.v ? 'us-c-on' : 'us-c-off', L.T(+s.v ? 'ON' : 'OFF')) : esc(VM().fmtVal(s.v, s.unit, s.kind))}</span></li>`;

    /* what to do first, and why. The same ranking feeds the card on Overview and the assistant. */
    function whyText(L, r) {
      const vm = VM();
      if (r.type === 'issue') {
        const x = issueOf(r.id); const sv = vm.sev(x.band); const w = vm.who(x.band);
        if (!r.fresh) return L.T('You are on it. Carry on where you stopped.');
        let s = L.T('Nobody has started it.');
        if (sv && w.start) s += ' ' + (r.left > 0 ? L.T('If nobody starts within {t}, {who}.', { t: L.durMin(r.left), who: L.N(w.start) }) : L.T('It should have been started {t} ago: {who}.', { t: L.durMin(Math.max(1, -r.left)), who: L.N(w.start) }));
        return s;
      }
      if (r.state === 'overdue') return (r.n > 1 ? L.T('One visit: {n} jobs', { n: r.n }) + '. ' : '') + L.T('It is late by {t}.', { t: L.dur(r.lateH) }) + ' ' + (r.lateH >= r.leadAt ? L.T('The Lead has been told.') : L.T('The Lead is told when it is {t} late.', { t: L.dur(r.leadAt) }));
      return r.state === 'now' ? L.T('It is due now.') : L.T('It is due today at {t}.', { t: esc(r.at) });
    }
    function briefCard(L) {
      const rk = pressing(); const top = rk[0]; const head = `<p class="us-brief-k">${ICON.spark}<span>${L.T('Most pressing now')}</span></p>`;
      if (!top) return `<section class="us-brief is-calm">${head}<p class="us-brief-t">${L.T(lead() ? 'Nothing has slipped.' : 'Nothing needs you right now.')}</p><div class="us-brief-a"><button type="button" class="us-btn" data-act="ask">${L.T('Ask the assistant')}</button></div></section>`;
      const isI = top.type === 'issue'; const x = isI ? issueOf(top.id) : null; const t = isI ? null : taskOf(top.id);
      const chips = isI ? `${sevChip(L, x.band)}${statusChip(L, x)}${tag(x.tag)}${critChip(L, x.tier)}` : `${kindChip(L, t.wt)}${dueChip(L, t)}${where(L, t)}${critChip(L, t.tier)}`;
      return `<section class="us-brief ${isI ? 'is-' + esc(x.band) : top.state === 'overdue' ? 'is-late' : ''}">${head}<p class="us-brief-t">${L.N(isI ? x.title : t.name)}</p><p class="us-row-s">${chips}</p><p class="us-brief-w">${whyText(L, top)}</p>`
        + `<div class="us-brief-a"><button type="button" class="us-btn us-primary" data-act="${top.type}" data-id="${esc(top.id)}">${L.T(isI ? 'Open the issue' : 'Open the task')}</button>${rk.length > 1 ? `<button type="button" class="us-btn" data-act="ask">${L.T('{n} more', { n: rk.length - 1 })}</button>` : ''}</div></section>`;
    }

    /* one step at a time: an instruction, a reading to enter, a yes/no check, a wait, a photo, or a step that is a task of its own */
    function runner(L, flow, R, o) {
      const st = arr(flow.steps); const n = st.length; const i = Math.max(0, Math.min(R.i || 0, n - 1)); const s = st[i]; const ok = stepOk(s, R); let ctl = '';
      if (s.type === 'reading') { const u = s.sensorKind ? VM().unitOf(s.sensorKind) : ''; ctl += `<label class="us-f"><span class="us-f-l">${L.T('Enter the reading')}${s.sensorKind ? ` · ${L.N(s.sensorKind)}` : ''}</span><span class="us-f-r"><input type="number" inputmode="decimal" step="any" data-in="val" data-sid="${esc(s.id)}" value="${esc(R.val[s.id] == null ? '' : R.val[s.id])}" aria-label="${L.T('Enter the reading')}">${u ? `<span class="us-unit">${esc(u)}</span>` : ''}</span></label>`; }
      if (s.type === 'question') ctl += `<div class="us-yn" role="group">${['Yes', 'No'].map((a) => `<button type="button" class="us-btn us-yn-b" data-act="ans" data-a="${a}" aria-pressed="${R.ans[s.id] === a}">${L.T(a)}</button>`).join('')}</div>`;
      if (s.type === 'wait') ctl += `<div class="us-wait"><span class="us-wait-n">${L.T('Wait {n} minutes', { n: esc(s.minutes || 1) })}</span><button type="button" class="us-btn" data-act="wait" aria-pressed="${!!R.wait[s.id]}">${R.wait[s.id] ? ICON.check + ' ' : ''}${L.T('Time is up')}</button></div>`;
      if (s.photo) ctl += `<div class="us-photo${R.photo[s.id] ? ' is-on' : ''}"><button type="button" class="us-btn" data-act="photo">${ICON.cam} ${R.photo[s.id] ? L.T('Photo added') : s.photo === 'required' ? L.T('Take a photo') : L.T('Photo (optional)')}</button>${R.photo[s.id] ? '<span class="us-thumb" aria-hidden="true"></span>' : ''}</div>`;
      const lk = VM().linkOf(s);
      if (lk) ctl += `<div class="us-link"><p class="us-link-h">${L.T('This step has its own task')}</p><p class="us-link-n">${L.N(lk.name)} · ${L.T('{n} steps', { n: lk.steps.length })}</p>${lk.steps.length ? `<button type="button" class="us-btn us-btn-q" data-act="link">${R.link[s.id] ? L.T('Hide its steps') : L.T('See its steps')}</button>${R.link[s.id] ? `<ol class="us-link-s">${lk.steps.map((q) => `<li>${L.N(q.text)}</li>`).join('')}</ol>` : ''}` : ''}</div>`;
      const all = `<details class="us-all"${S().open.all ? ' open' : ''} data-keep="all"><summary>${L.T('All steps')} · ${n}</summary><ol>${st.map((q, k) => `<li class="${k < i ? 'is-done' : k === i ? 'is-on' : ''}">${k < i ? ICON.check : ''}<span>${L.N(q.text)}</span></li>`).join('')}</ol></details>`;
      return `<div class="us-run"><div class="us-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}"><span style="width:${(i / n) * 100}%"></span></div><p class="us-stepn">${L.T('Step {n} of {m}', { n: i + 1, m: n })}</p><p class="us-step">${L.N(s.text)}</p>${ctl}<p class="us-why" data-why${ok ? ' hidden' : ''}>${stepWhy(L, s, R)}</p>`
        + `<div class="us-foot">${i > 0 ? `<button type="button" class="us-btn" data-act="prev">${L.T('Back')}</button>` : '<span></span>'}<button type="button" class="us-btn us-primary" data-act="next"${ok ? '' : ' disabled'}>${i < n - 1 ? L.T('Next') : o.finish}</button></div>${all}</div>`;
    }

    /* the processes of the plant, in flow order, with the stage named wherever it changes */
    function upList(L, list, act) {
      const vm = VM(); const iss = openIssues(); const td = todays();
      const att = (u) => iss.some((x) => issueAt(x, u)) || td.some((t) => t.today.state !== 'later' && taskAt(t, u.ids));
      const G = [{ g: 'att', label: 'Needs attention', min: 1, of: (u) => (att(u) ? 'y' : null), opts: [{ v: 'y', label: L.T('Needs attention') }] }, stageGroup(L, (u) => u.stage)];
      const shown = facet(list, vm.ups, G); let last = null; let body = '';
      shown.forEach((u) => { if (u.stage !== last) { body += `${last === null ? '' : '</div>'}<h3 class="us-sh">${L.N(vm.stageLabel(u.stage))}</h3><div class="us-list">`; last = u.stage; } body += upRow(L, u, act); });
      if (shown.length) body += '</div>';
      if (vm.loose.eq.length && !factive(list)) body += `<h3 class="us-sh">${L.T('Other equipment')}</h3><div class="us-list">${row(act || 'up', { id: '@loose' }, `<span class="us-row-t">${L.T('Other equipment')}</span><span class="us-row-s">${infoChip(L.T('In no process'))}${infoChip(L.T('{n} equipment', { n: vm.loose.eq.length }))}</span>`, '')}</div>`;
      return fbar(L, list, G, vm.ups.length, shown.length) + (shown.length || !factive(list) ? body : fnone(L, list));
    }
    function slipCards(L) {
      const vm = VM(); const lateT = vm.today.filter((t) => t.today.state === 'overdue' && !trun(t.id).fin); const iss = openIssues().filter((x) => ir(x.id).status === 'open');
      /* 24 Dec: a late visit is one thing that has slipped, and the Lead reminds the Operator of it once */
      const lateV = []; lateT.forEach((t) => { const k = visitKey(t); let g = k ? lateV.find((x) => x.k === k) : null; if (!g) lateV.push(g = { k, ts: [] }); g.ts.push(t); });
      const items = lateV.map((g) => ({ k: 'task', t: g.ts[0], g })).concat(iss.map((x) => ({ k: 'issue', x })));
      const G = [{ g: 'what', label: 'What slipped', of: (it) => it.k, opts: [{ v: 'task', label: L.T('Late tasks') }, { v: 'issue', label: L.T('Issues nobody has started') }] }];
      const shown = facet('slip', items, G);
      const li = (cls, a, b, c) => `<li class="${cls}"><b>${a}</b><span class="us-tl-t">${b}</span><span>${c}</span></li>`;
      const more = (k, inner) => `<details class="us-all" data-keep="${k}"${S().open[k] ? ' open' : ''}><summary>${L.T('How it got here')}</summary>${inner}</details>`;
      const tCard = (t, g) => { const many = !!g && g.ts.length > 1; const tier = many ? vm.visitTier(g.ts) : t.tier; const c = vm.crit(tier); const h = t.today.lateH; const p = (x) => (h >= x ? 'is-past' : 'is-next');
        const rid = many ? 'v:' + g.k : t.id; const UC = W.V7UC; const own = !!(UC && UC.taskChanged && tier && UC.taskChanged(tier)); const who = (step) => taskWhoWord(tier, step, lang());   /* who is told was changed in the User Center */
        const head = many ? `<span class="us-row-t">${L.T('One visit: {n} jobs', { n: g.ts.length })}</span><span class="us-row-s">${chip('us-c-late', L.T('late by {t}', { t: L.dur(h) }))}${visitWhere(L, g)}${infoChip(L.every(t.every, t.everyText))}${critChip(L, tier)}</span>` : `<span class="us-row-t">${L.N(t.name)}</span><span class="us-row-s">${chip('us-c-late', L.T('late by {t}', { t: L.dur(h) }))}${where(L, t)}${critChip(L, t.tier)}</span>`;
        return `<article class="us-card${many ? ' us-card-visit' : ''}"><header>${head}</header><div class="us-card-a"><button type="button" class="us-btn" data-act="remind" data-id="${esc(rid)}"${P().reminded[rid] ? ' disabled' : ''}>${P().reminded[rid] ? L.T('Reminder sent') : L.T('Remind the Operator')}</button>${many ? `<button type="button" class="us-btn us-primary" data-act="visit-go" data-k="${esc(g.k)}">${L.T('Open it')}</button>` : `<button type="button" class="us-btn us-primary" data-act="task" data-id="${t.id}">${L.T('Open it')}</button>`}</div>`
          + (many ? `<p class="us-sub us-one-msg">${L.T('One message each time for the visit, not one for each job.')}</p>` : '')
          + more('sl:' + rid, `<ul class="us-tl us-tl-3">${li('is-past', L.T('When it was due'), '', own ? who('due') : L.T('The Operator sees it as due'))}${li(p(c.remind), L.T('First reminder'), L.T('after {t}', { t: L.dur(c.remind) }), own ? who('remind') : L.T('The Operator is reminded'))}${li('is-rep', '', L.T('every {t}', { t: L.dur(c.repeat) }), own ? who('remind') : L.T('The Operator is reminded again'))}${li(p(c.lead) + (h >= c.lead && h < c.senior ? ' is-you' : ''), own ? '' : L.T('Lead told'), L.T('after {t}', { t: L.dur(c.lead) }), own ? who('lead') : '')}${li(p(c.senior), own ? '' : L.T('Senior Lead told'), L.T('after {t}', { t: L.dur(c.senior) }), own ? who('senior') : '')}</ul><p class="us-sub">${L.T('The times follow its criticality: {tier}.', { tier: L.T(TIER[tier] || 'Standard') })}</p>`) + '</article>'; };
      const iCard = (x) => { const sv = vm.sev(x.band); const w = vm.who(x.band); const h = x.openedMin / 60; const p = (v) => (h >= v ? 'is-past' : 'is-next');
        return `<article class="us-card"><header><span class="us-row-t">${L.N(x.title)}</span><span class="us-row-s">${sevChip(L, x.band)}${chip('us-c-new', L.T('Not started'))}${tag(x.tag)}${critChip(L, x.tier)}<span class="us-ago">${agoText(L, x.openedMin)}</span></span></header><div class="us-card-a us-card-a1"><button type="button" class="us-btn us-primary" data-act="issue" data-id="${x.id}">${L.T('Open it')}</button></div>`
          + more('sl:' + x.id, sv ? `<ul class="us-tl us-tl-3">${li('is-past', L.T('When it opens'), '', L.N(w.now))}${li(p(sv.start), L.T('Not started in {t}', { t: L.dur(sv.start) }), '', L.NC(w.start))}${li(p(sv.fix), L.T('Not fixed in {t}', { t: L.dur(sv.fix) }), '', L.NC(w.fix))}${li(p(sv.fix * 2), L.T('Not fixed in {t}', { t: L.dur(sv.fix * 2) }), '', L.NC(w.twice))}</ul><p class="us-sub">${L.T('The times follow its severity: {band}.', { band: x.band === 'emergency' ? `${L.T('Major')} \u00b7 ${L.T('Emergency')}` : L.T(cap(x.band)) })}</p>` : `<p class="us-note">${L.T('Shown in the app and the morning email. Nobody is reminded.')}</p>`) + '</article>'; };
      return `<h2 class="us-h">${L.T('Slipping')} · ${items.length}</h2>` + (items.length ? fbar(L, 'slip', G, items.length, shown.length) + shown.map((it) => (it.k === 'task' ? tCard(it.t, it.g) : iCard(it.x))).join('') : `<p class="us-quiet">${L.T('Nothing has slipped.')}</p>`);
    }
    /* one process, or one piece of equipment: what is open there, what is due there, what it holds */
    function place(L, level, id) {
      const vm = VM(); const u = level === 'up' ? vm.upOf(id) : null; const e = level === 'eq' ? vm.eqById(id) : null; if (!u && !e) return `<p class="us-quiet">${L.T('This is no longer part of the plant.')}</p>`;
      const ids = u ? u.ids : [e.id]; const loose = u && u.id === '@loose';
      const iss = openIssues().filter((x) => (u ? issueAt(x, u) : x.eqId === e.id)); const td = todays().filter((t) => taskAt(t, ids)); const sens = u ? u.sensors : vm.sensorsAt(ids);
      let head;
      if (loose) head = `<header class="us-pagehead"><h2>${L.T('Other equipment')}</h2><p class="us-row-s">${infoChip(L.T('In no process'))}${infoChip(L.T('{n} equipment', { n: u.eq.length }))}</p></header>`;
      else if (u) head = `<header class="us-pagehead"><h2>${tag(u.tag)} ${L.N(u.typeName)}</h2>${u.name && u.name !== u.typeName ? `<p class="us-row-n">${esc(u.name)}</p>` : ''}<p class="us-row-s">${chip('us-c-what', L.T('Process'))}${stageChip(L, vm, u.stage)}${critChip(L, u.tier)}${infoChip(L.T('{n} equipment', { n: u.ids.length }))}${infoChip(L.T('Sensors: {n}', { n: sens.length }))}</p></header>`;
      else { const inUps = vm.upsOf(e.id); const up = inUps.length > 1 ? null : e.upId && e.upId !== '@loose' && e.upId !== e.id ? vm.upOf(e.upId) : null;
        head = `<header class="us-pagehead"><h2>${tag(e.tag)} ${L.N(e.typeName)}</h2>${e.name && e.name !== e.typeName ? `<p class="us-row-n">${esc(e.name)}</p>` : ''}<p class="us-row-s">${chip('us-c-what', L.T('Equipment'))}${runChip(L, e.run)}${stageChip(L, vm, e.stage)}${critChip(L, e.tier)}${infoChip(L.T('Sensors: {n}', { n: sens.length }))}</p></header>`
          + (up ? `<div class="us-list us-partof">${row('up', { id: up.id }, `<span class="us-row-k">${L.T('Part of the process')}</span><span class="us-row-t">${tag(up.tag)} ${L.N(up.typeName)}</span>`, '')}</div>` : '')
          + (inUps.length > 1 ? `<h3 class="us-h">${L.T('Takes part in')} · ${inUps.length}</h3><div class="us-list us-partof">${inUps.map((q) => row('up', { id: q.id }, `<span class="us-row-t">${tag(q.tag)} ${L.N(q.typeName)}</span>`, '')).join('')}</div>` : ''); }
      const eqs = u ? (u.self ? [u.self] : []).concat(u.eq) : [];
      return head
        + `<h3 class="us-h">${L.T('Open here')} · ${iss.length}</h3>${iss.length ? `<div class="us-list">${iss.map((x) => issueRow(L, x)).join('')}</div>` : `<p class="us-quiet">${L.T('Nothing open here.')}</p>`}`
        + `<h3 class="us-h">${L.T('Due here')} · ${lines(td)}</h3>${td.length ? `<div class="us-list">${visitRows(L, td, (t) => taskRow(L, t))}</div>` : `<p class="us-quiet">${L.T('Nothing is due here today.')}</p>`}`
        + (u ? `<h3 class="us-h">${L.T('Equipment')} · ${eqs.length}</h3><div class="us-list">${eqs.map((q) => eqRowHtml(L, q)).join('')}</div>` : '')
        + `<h3 class="us-h">${L.T('Sensors')} · ${sens.length}</h3>${sens.length ? `<ul class="us-plain">${sens.map((s) => sensorLi(L, s)).join('')}</ul>` : `<p class="us-quiet">${L.T('No sensors here.')}</p>`}`
        + (loose ? '' : `<div class="us-foot us-foot-1"><button type="button" class="us-btn" data-act="r-here" data-level="${level}" data-id="${esc(id)}">${ICON.report} ${L.T('Report a problem here')}</button></div>`);
    }

    /* ── search: runs from two characters, in any of the four languages ── */
    function plantIx() { const k = arr(S().access).join('|'); if (!I.pix || I.pixKey !== k) { const all = plants(); I.pix = F().index({ also: arr(S().access).map((key) => all.find((p) => p.key === key)).filter(Boolean) }, word); I.pixKey = k; } return I.pix; }
    function searchBody(L) {
      const vm = VM(); const q = S().q; const f = F();
      if (!f.enough(q)) {
        const rec = arr(S().recent);
        return `<p class="us-hint" role="status">${L.T('Type 2 or more letters to search.')} ${L.T('It looks in {plant}: its stages, processes and equipment.', { plant: `<b>${esc(vm.plant.name)}</b>` })}</p>`
          + (rec.length ? `<h3 class="us-h">${L.T('Recent')}</h3><div class="us-chips">${rec.map((r) => `<button type="button" class="us-fc" data-act="q-set" data-q="${esc(r)}">${ICON.clock}<span>${esc(r)}</span></button>`).join('')}</div>` : '');
      }
      const hits = f.query(ixOf(vm), q).hits.slice();
      if (many()) f.query(plantIx(), q).hits.forEach((h) => { if (h.id !== vm.key) hits.push(h); });
      if (!hits.length) { const eg = [(vm.ups[0] || {}).tag, (vm.eqs.find((e) => !e.isUp) || {}).typeName, (vm.stages[0] || {}).label].filter(Boolean);
        return `<div class="us-quiet us-none"><p>${L.T('Nothing matches “{q}”', { q: esc(q.trim()) })}</p>${eg.length ? `<p class="us-note">${L.T('Try a tag, a kind of equipment or a stage')}: ${eg.map((x, i) => (i ? L.N(x) : esc(x))).join(', ')}</p>` : ''}<button type="button" class="us-btn" data-act="ask" data-q="${esc(q.trim())}">${ICON.spark} ${L.T('Ask the assistant')}</button></div>`; }
      const G = [{ g: 'lvl', label: 'Search in', one: true, all: true, of: (h) => h.level, opts: [['stage', 'Stages'], ['up', 'Processes'], ['eq', 'Equipment'], ['plant', 'Plants']].map(([v, l]) => ({ v, label: L.T(l) })) }];
      const shown = facet('search', hits, G); const mk = f.marker(q); const sel = fsel('search', 'lvl')[0] || null; const lg = lang();
      const nm = (text) => { const s = word(String(text), lg); const r = mk(s == null ? String(text) : s); if (s == null && lg !== 'en') { L.miss++; return { html: `<span class="us-en" lang="en">${r.html}</span>`, hit: r.hit }; } return r; };
      const via = (h, hit) => (!hit && h.via ? `<span class="us-via">${L.T('Matches “{w}”', { w: esc(h.via.t) })}</span>` : '');
      const one = (h) => {
        if (h.level === 'stage') { const sg = vm.stages.find((x) => x.key === h.id); if (!sg) return ''; const a = nm(sg.label); const neq = sg.ups.reduce((k, u) => k + u.ids.length, 0); const iss = openIssues().filter((x) => x.stage === sg.key);
          return row('stage', { id: sg.key }, `<span class="us-row-t">${a.html}</span><span class="us-row-s">${infoChip(L.T('{n} processes', { n: sg.ups.length }))}${infoChip(L.T('{n} equipment', { n: neq }))}</span>${via(h, a.hit)}`, iss.length ? sevChip(L, iss[0].band) : ''); }
        if (h.level === 'up') { const u = vm.upOf(h.id); if (!u) return ''; const a = mk(u.tag); const b = nm(u.typeName); const c = u.name && u.name !== u.typeName ? mk(u.name) : null; const iss = openIssues().filter((x) => issueAt(x, u));
          return row('up', { id: u.id }, `<span class="us-row-t"><span class="us-tag">${a.html}</span> ${b.html}</span>${c ? `<span class="us-row-n">${c.html}</span>` : ''}<span class="us-row-s">${stageChip(L, vm, u.stage)}${critChip(L, u.tier)}${infoChip(L.T('{n} equipment', { n: u.ids.length }))}</span>${via(h, a.hit || b.hit || !!(c && c.hit))}`, iss.length ? sevChip(L, iss[0].band) : ''); }
        if (h.level === 'eq') { const e = vm.eqById(h.id); if (!e) return ''; const a = mk(e.tag); const b = nm(e.typeName); const c = e.name && e.name !== e.typeName ? mk(e.name) : null; const up = e.upId && e.upId !== '@loose' ? vm.upOf(e.upId) : null; const iss = openIssues().filter((x) => x.eqId === e.id);
          return row('eq', { id: e.id }, `<span class="us-row-t"><span class="us-tag">${a.html}</span> ${b.html}</span>${c ? `<span class="us-row-n">${c.html}</span>` : ''}<span class="us-row-s">${runChip(L, e.run)}${up ? infoChip(L.T('in {where}', { where: esc(up.tag) })) : infoChip(L.T('In no process'))}${stageChip(L, vm, e.stage)}${critChip(L, e.tier)}</span>${via(h, a.hit || b.hit || !!(c && c.hit))}`, iss.length ? sevChip(L, iss[0].band) : ''); }
        const p = plants().find((x) => x.key === h.id); if (!p) return ''; const a = mk(p.name);
        return row('plant-go', { id: p.key }, `<span class="us-row-t">${a.html}</span><span class="us-row-s">${infoChip(esc(p.type))}${chip(p.state === 'live' ? 'us-c-on' : 'us-c-info', L.T(p.state === 'live' ? 'Live' : 'Being set up'))}</span>${via(h, a.hit)}`, '');
      };
      const groups = [['stage', 'Stages'], ['up', 'Processes'], ['eq', 'Equipment'], ['plant', 'Plants']].map(([lv, title]) => {
        const hs = shown.filter((h) => h.level === lv); if (!hs.length) return ''; const k = 's:' + lv; const few = sel ? 60 : 4; const list = S().open[k] ? hs.slice(0, 60) : hs.slice(0, few);
        return `<h3 class="us-h">${L.T(title)} · ${hs.length}</h3><div class="us-list">${list.map(one).join('')}${hs.length > few ? `<button type="button" class="us-more" data-act="more" data-k="${k}">${S().open[k] ? L.T('Show less') : L.T('Show all') + ' · ' + hs.length}</button>` : ''}</div>`; }).join('');
      return fbar(L, 'search', G, hits.length, shown.length, { plain: true }) + `<div class="us-res">${groups}</div>`;
    }

    /* ── the assistant ── */
    function ansHtml(L, a) {
      const vm = VM(); const src = (...ns) => `<p class="us-ai-src"><span>${L.T('From')}</span>${ns.map((n) => chip('us-c-src', L.T(n))).join('')}</p>`;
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
        return `<p>${a.place ? L.T('Due at {where} today: {n}', { where: label(a.place), n: lines(ts) }) : L.T('Tasks today: {n}', { n: lines(ts) })}</p>${ts.length ? `<p class="us-row-s">${n('overdue') ? chip('us-c-late', `${L.T('Overdue')}: ${n('overdue')}`) : ''}${n('now') ? chip('us-c-now', `${L.T('Due now')}: ${n('now')}`) : ''}${n('later') ? chip('us-c-time', `${L.T('Later today')}: ${n('later')}`) : ''}</p>` : ''}${lstT(ts, 5)}` + src('Tasks today');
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
        if (p.level === 'stage') return `<p>${label(p)} ${infoChip(L.T('{n} processes', { n: o.ups.length }))}${infoChip(L.T('{n} equipment', { n: o.ups.reduce((k, u) => k + u.ids.length, 0) }))}</p>${lst(o.ups, 6, (u) => upRow(L, u))}<div class="us-ai-act"><button type="button" class="us-btn" data-act="stage" data-id="${esc(o.key)}">${L.T('Show them on Overview')}</button></div>` + src('Plant structure', 'Open issues');
        const pi = ids(p); const iss = openIssues().filter((x) => (p.level === 'up' ? issueAt(x, o) : x.eqId === o.id)); const td = todays().filter((t) => taskAt(t, pi)); const ss = vm.sensorsAt(pi);
        return `<p>${label(p)}</p><p class="us-row-s">${chip('us-c-what', L.T(p.level === 'up' ? 'Process' : 'Equipment'))}${p.level === 'eq' ? runChip(L, o.run) : ''}${stageChip(L, vm, o.stage)}${critChip(L, o.tier)}${p.level === 'up' ? infoChip(L.T('{n} equipment', { n: o.ids.length })) : ''}${infoChip(L.T('Sensors: {n}', { n: ss.length }))}</p>`
          + `<p>${L.T('Open here')}: ${iss.length} · ${L.T('Due here')}: ${lines(td)}</p>${lst(iss, 2, (x) => issueRow(L, x))}${lstT(td, 2)}`
          + (ss.length ? `<ul class="us-plain">${cut(ss, 4, (s) => sensorLi(L, s))}</ul>` : '')
          + `<div class="us-ai-act"><button type="button" class="us-btn" data-act="${p.level}" data-id="${esc(o.id)}">${L.T('Open it')}</button></div>` + src('Plant structure', 'Readings', 'Open issues', 'Tasks today');
      }
      if (a.a === 'readings') {
        const ss = sensFor(a); if (!ss.length) return `<p>${a.reading ? L.T('No sensor reads {r} there.', { r: `<b>${L.N(a.reading)}</b>` }) : L.T('No sensors there.')}</p>` + src('Plant structure');
        return `<p>${a.place ? L.T('Readings at {where}: {n}', { where: label(a.place), n: ss.length }) : a.reading ? `<b>${L.N(a.reading)}</b> · ${L.T('Sensors: {n}', { n: ss.length })}` : L.T('Sensors: {n}', { n: ss.length })} ${chip('us-c-sample', L.T('Sample'))}</p><ul class="us-plain">${cut(ss, 8, (s) => sensorLi(L, s))}</ul>` + src('Readings');
      }
      if (a.a === 'limits') {
        const ss = sensFor(a).filter((s) => vm.limitsOf(s.id).length); if (!ss.length) return `<p>${L.T('No limits are set there yet.')}</p>` + src('Limits');
        const line = (s, l) => { const st = s.kind === 'status' || l.kind === 'status'; return BANDS.filter((b) => l.bands[b] != null).map((b) => `<span class="us-lim-p">${sevChip(L, b)} <span class="us-num">${st ? L.T(l.below ? 'when OFF' : 'when ON') : L.T(l.below ? 'below {v}' : 'above {v}', { v: esc(vm.fmtVal(l.bands[b], l.unit || s.unit, l.kind || s.kind)) })}</span></span>`).join(''); };
        return `<p>${a.place ? L.T('Limits at {where}', { where: label(a.place) }) : L.T('Limits')}</p><ul class="us-plain us-lim">${cut(ss, 5, (s) => `<li><span>${tag(s.tag)} ${L.N(s.name)}</span><span class="us-lim-b">${vm.limitsOf(s.id).map((l) => `<span>${line(s, l)}</span>`).join('')}</span></li>`)}</ul>` + src('Limits');
      }
      if (a.a === 'who') { const x = a.issueId ? issueOf(a.issueId) : null; const band = x ? x.band : a.band; const w = vm.who(band);
        return `<p>${x ? `${L.N(x.title)} ` : ''}${sevChip(L, band)}</p><p>${L.T('When it opens')}: ${L.N(w.now) || L.T('Shown in the app and the morning email. Nobody is reminded.')}</p>${whoLines(L, { band })}` + src('Who is told and when'); }
      if (a.a === 'steps' || a.a === 'often') { const t = taskOf(a.taskId); if (!t) return `<p>${L.T('I could not find that in {plant}.', { plant: esc(vm.plant.name) })}</p>`; const st = t.flow ? arr(t.flow.steps) : [];
        const often = `<p class="us-row-s">${kindChip(L, t.wt)}${critChip(L, t.tier)}${infoChip(`${L.T('How often')}: ${t.basis === 'calendar' ? L.every(t.every, t.everyText) : L.N(cap(t.everyText))}`)}</p>`;
        return `<p><b>${L.N(t.name)}</b></p>${often}` + (a.a === 'steps' ? (st.length ? `<ol class="us-ai-steps">${cut(st, 12, (s) => `<li>${L.N(s.text)}</li>`)}</ol>` : `<p>${L.T('No steps are written for this task yet.')}</p>`) : '')
          + `<div class="us-ai-act"><button type="button" class="us-btn" data-act="task" data-id="${esc(t.id)}">${L.T('Open the task')}</button></div>` + src('Task steps'); }
      if (a.a === 'why' || a.a === 'causes') { const x = issueOf(a.issueId); if (!x) return `<p>${L.T('I could not find that in {plant}.', { plant: esc(vm.plant.name) })}</p>`;
        const body = a.a === 'why' ? `<div class="us-box">${firedHtml(L, x)}</div>` : (x.causes.length ? `<p>${L.T('Causes to check')}: ${x.causes.length}</p><ul class="us-plain">${cut(x.causes, 6, (c) => `<li><span>${L.N(c.name)}</span>${c.fix ? infoChip(L.T('Fix: {n} steps', { n: c.fix.steps.length })) : ''}</li>`)}</ul>` : `<p>${L.T('No causes are listed for this issue yet. Tell the Lead what you found.')}</p>`);
        return `<p><b>${L.N(x.title)}</b></p><p class="us-row-s">${sevChip(L, x.band)}${statusChip(L, x)}${tag(x.tag)}${critChip(L, x.tier)}</p>${body}<div class="us-ai-act"><button type="button" class="us-btn" data-act="issue" data-id="${esc(x.id)}">${L.T('Open the issue')}</button></div>` + src(a.a === 'why' ? 'Limits' : 'Causes and fixes', 'Open issues'); }
      if (a.a === 'count') { const c = vm.counts;
        return `<p>${L.T('{plant} has:', { plant: `<b>${esc(vm.plant.name)}</b>` })}</p><p class="us-row-s">${infoChip(L.T('Stages: {n}', { n: vm.stages.length }))}${infoChip(L.T('{n} processes', { n: vm.ups.length }))}${infoChip(L.T('{n} equipment', { n: vm.eqCount }))}${infoChip(L.T('Sensors: {n}', { n: vm.sensCount }))}${infoChip(L.T('Tasks set up: {n}', { n: c.taskLines }))}${infoChip(L.T('Alerts set up: {n}', { n: c.alerts + c.across }))}</p>` + src('Plant structure'); }
      if (a.a === 'explain') {
        if (a.what === 'criticality') { const li = ['A', 'B', 'C'].map((tr) => { const c = vm.crit(tr); return `<li><span>${critChip(L, tr)}</span><span class="us-lim-b"><span>${L.T('First reminder')}: ${L.dur(c.remind)}</span><span>${L.T('Lead told')}: ${L.dur(c.lead)}</span></span></li>`; }).join('');
          return `<p>${L.T('Criticality says how much the plant depends on a process or a piece of equipment. It sets how fast a late task is chased.')}</p><ul class="us-plain us-lim">${li}</ul>` + src('Who is told and when'); }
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
        const iss = openIssues(); const td = todays(); const over = lines(td.filter((t) => t.today.state === 'overdue')); const worst = iss[0] || null;
        const sum = (n, label, cls, to) => `<button type="button" class="us-sum-b ${cls}" data-act="nav" data-to="${to}"><b>${n}</b><span>${label}</span></button>`;
        return briefCard(L)
          + `<div class="us-sum">${sum(iss.length, L.T('Open issues'), worst ? 'is-' + worst.band : '', 'issues')}${sum(over, L.T('Overdue'), over ? 'is-late' : '', 'tasks')}${sum(lines(td), L.T('Tasks today'), '', 'tasks')}</div>`
          + homeReadings(L) + (lead() ? slipCards(L) : '')
          + `<h2 class="us-h" data-anchor="proc">${L.T('Processes')} · ${VM().ups.length}</h2>` + upList(L, 'home');
      },
      up(L, id) { return place(L, 'up', id); },
      eq(L, id) { return place(L, 'eq', id); },
      search(L) {
        const q = S().q; const ok = F().enough(q);
        return `<div class="us-searchbox"><div class="us-sf"><span class="us-searchicon">${ICON.search}</span><input type="search" data-in="q" value="${esc(q)}" placeholder="${L.T('Stage, process or equipment')}" aria-label="${L.T('Search')}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" class="us-sx" data-act="q-clear" aria-label="${L.T('Clear')}"${q ? '' : ' hidden'}>${ICON.x}</button></div><button type="button" class="us-sgo" data-act="q-go"${ok ? '' : ' disabled'}>${L.T('Search')}</button></div><div class="us-sbody">${searchBody(L)}</div>`;
      },
      issues(L) {
        const vm = VM(); const all = issues().slice().sort((a, b) => (SEV_RANK[a.band] - SEV_RANK[b.band]) || (a.openedMin - b.openedMin));
        const G = [{ g: 'st', label: 'Status', of: issueState, opts: [{ v: 'new', label: L.T('Not started') }, { v: 'mine', label: L.T('You are on it') }, { v: 'done', label: L.T('Closed') }] },
          { g: 'sev', label: 'Severity', of: (x) => x.band, opts: ['emergency', 'major', 'minor', 'caution'].map((b) => ({ v: b, label: L.T(cap(b)) })) }, stageGroup(L, (x) => x.stages || x.stage)];
        const shown = facet('issues', all, G); const open = shown.filter((x) => issueState(x) !== 'done'); const closed = shown.filter((x) => issueState(x) === 'done');
        if (!all.length) return `<p class="us-quiet">${L.T('No issue is open.')}</p>`;
        return fbar(L, 'issues', G, all.length, shown.length) + (!shown.length ? fnone(L, 'issues')
          : (open.length ? `<div class="us-list">${open.map((x) => issueRow(L, x)).join('')}</div>` : `<p class="us-quiet">${L.T('No issue is open.')}</p>`) + (closed.length ? `<h2 class="us-h">${L.T('Closed')} · ${closed.length}</h2><div class="us-list">${closed.map((x) => issueRow(L, x)).join('')}</div>` : ''));
      },
      issue(L, id) {
        const vm = VM(); const x = issueOf(id); if (!x) return ''; const r = ir(id); const cause = r.causeId ? x.causes.find((c) => c.id === r.causeId) : null;
        const at = x.eqId && vm.eqById(x.eqId) && !vm.eqById(x.eqId).isUp ? ['eq', x.eqId] : x.upId && x.upId !== '@loose' ? ['up', x.upId] : null;
        const head = `<header class="us-pagehead us-ih us-ih-${esc(x.band)}"><p class="us-row-s">${sevChip(L, x.band)}${statusChip(L, x)}<span class="us-ago">${agoText(L, x.openedMin)}</span></p><h2>${L.N(x.title)}</h2><p class="us-row-s">${at ? `<button type="button" class="us-tagb" data-act="${at[0]}" data-id="${esc(at[1])}">${tag(x.tag)}${ICON.chev}</button>` : tag(x.tag)}${stageChip(L, vm, x.stage)}${critChip(L, x.tier)}</p>${x.eqName ? `<p class="us-row-n">${esc(x.eqName)}</p>` : ''}${arr(x.upIds).length > 1 ? `<p class="us-row-s us-serves"><span class="us-row-k">${L.T('Takes part in')}</span>${x.upIds.map((id) => vm.upOf(id)).filter(Boolean).map((u) => `<button type="button" class="us-tagb" data-act="up" data-id="${esc(u.id)}">${tag(u.tag)}</button>`).join('')}</p>` : ''}</header>`;
        if (r.status === 'open') return head + `<h3 class="us-h">${L.T('What fired')}</h3><div class="us-box">${firedHtml(L, x)}</div><h3 class="us-h">${L.T('Who was told')}</h3><div class="us-box"><p>${L.N(vm.who(x.band).now || '') || L.T('Shown in the app and the morning email. Nobody is reminded.')}</p></div><h3 class="us-h">${L.T('If it stays open')}</h3><div class="us-box">${whoLines(L, x)}</div><div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="i-start">${L.T('Start working on it')}</button></div><p class="us-alt"><button type="button" class="us-lnk" data-act="i-false">${L.T('Not a real problem')}</button></p>`;
        if (r.status === 'started') return head + `<h3 class="us-h">${L.T('What did you find?')}</h3>${x.causes.length ? `<p class="us-sub">${L.T('Pick the cause. Its fix steps open next.')}</p><div class="us-list">${x.causes.map((c) => row('i-cause', { cid: c.id }, `<span class="us-row-t">${L.N(c.name)}</span><span class="us-row-s">${c.fix ? infoChip(L.T('Fix: {n} steps', { n: c.fix.steps.length })) : infoChip(L.T('No fix steps written yet'))}</span>`, '')).join('')}${row('i-none', {}, `<span class="us-row-t">${L.T('None of these')}</span>`, '')}</div>` : `<p class="us-quiet">${L.T('No causes are listed for this issue yet. Tell the Lead what you found.')}</p><div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="i-none">${L.T('Done')}</button></div>`}`;
        if (r.status === 'fixing' && cause && cause.fix) return head + `<p class="us-cause"><span>${L.T('Cause')}</span> ${L.N(cause.name)}</p><h3 class="us-h">${L.T('The fix')} · ${String(cause.fix.name).replace(/^Fix:\s*/i, '').trim() === String(cause.name).trim() ? L.T('{n} steps', { n: cause.fix.steps.length }) : L.N(cause.fix.name)}</h3>` + runner(L, cause.fix, r.run, { finish: L.T('Check it worked') });
        if (r.status === 'verify') return head + `<p class="us-cause"><span>${L.T('Cause')}</span> ${cause ? L.N(cause.name) : ''}</p><h3 class="us-h">${L.T('Check it worked')}</h3><div class="us-box">${x.src === 'limit' || x.src === 'calc' ? `${bandBar(x)(x.okVal, 'is-ok')}<dl class="us-kv"><div><dt>${L.T('Now')}</dt><dd class="us-num">${esc(vm.fmtVal(x.okVal, x.unit, x.kindR))}</dd></div><div><dt>${L.T('Limit')}</dt><dd class="us-num">${esc(vm.fmtVal(x.limit, x.unit, x.kindR))}</dd></div></dl><p class="us-okline">${ICON.check} ${L.T('The reading is back inside its limits.')} ${chip('us-c-sample', L.T('Sample'))}</p>` : `<p>${L.T('Is the problem gone?')}</p>`}</div><div class="us-foot"><button type="button" class="us-btn" data-act="i-again">${L.T('Pick another cause')}</button><button type="button" class="us-btn us-primary" data-act="i-close">${L.T('Close the issue')}</button></div>`;
        const sum = cause && cause.fix && r.run ? `<dl class="us-kv us-kv-1"><div><dt>${L.T('Cause')}</dt><dd>${L.N(cause.name)}</dd></div><div><dt>${L.T('Steps done')}</dt><dd class="us-num">${cause.fix.steps.length}</dd></div>${Object.keys(r.run.val).length ? `<div><dt>${L.T('Readings you entered')}</dt><dd class="us-num">${Object.keys(r.run.val).map((k) => esc(r.run.val[k])).join(', ')}</dd></div>` : ''}</dl>` : '';
        return head + `<div class="us-done">${ICON.check}<h3>${r.status === 'false' ? L.T('Closed as a false alarm') : r.status === 'lead' ? L.T('The Lead has been told.') : L.T('Issue closed')}</h3></div>${sum}<div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="nav" data-to="issues">${L.T('Back to issues')}</button></div>`;
      },
      tasks(L) {
        const vm = VM(); const td = vm.today;
        const stateOf = (t) => (trun(t.id).fin ? 'done' : t.today.state);
        const G = [{ g: 'when', label: 'When', of: stateOf, opts: [{ v: 'overdue', label: L.T('Overdue') }, { v: 'now', label: L.T('Due now') }, { v: 'later', label: L.T('Later today') }, { v: 'done', label: L.T('Done') }] },
          { g: 'kind', label: 'Kind of work', of: (t) => t.wt, opts: Object.keys(KIND).map((k) => ({ v: k, label: L.T(KIND[k]) })) }, stageGroup(L, (t) => t.stage)];
        const shown = facet('tasks', td, G);
        const grp = (state, title) => { const xs = shown.filter((t) => stateOf(t) === state); return xs.length ? `<h2 class="us-h">${title} · ${lines(xs)}</h2><div class="us-list">${visitRows(L, xs, (t) => taskRow(L, t), true)}</div>` : ''; };
        const cond = vm.conds.slice(0, 3);
        if (!td.length) return `<p class="us-quiet">${L.T('Nothing is due today.')}</p>`;
        return fbar(L, 'tasks', G, td.length, shown.length) + (shown.length ? grp('overdue', L.T('Overdue')) + grp('now', L.T('Due now')) + grp('later', L.T('Later today')) + grp('done', L.T('Done')) : fnone(L, 'tasks'))
          + (cond.length && !factive('tasks') ? `<h2 class="us-h">${L.T('Raised when a condition holds')}</h2><ul class="us-plain us-conds">${cond.map((c) => `<li><span><span class="us-row-t">${L.N(c.name)}</span><span class="us-row-s">${kindChip(L, 'condition')}${tag(c.upTag)}</span><span class="us-cond">${L.N(c.sentence)}</span></span>${chip('us-c-info', L.T('Watching'))}</li>`).join('')}</ul>` : '');
      },
      task(L, id) {
        const vm = VM(); const t = taskOf(id); if (!t) return ''; const R = trun(id); const f = t.flow; const n = f ? arr(f.steps).length : 0;
        const often = `${L.T('How often')}: ${t.basis === 'calendar' ? L.every(t.every, t.everyText) : L.N(cap(t.everyText))}`;
        const head = `<header class="us-pagehead"><h2>${L.N(t.name)}</h2><p class="us-row-s">${kindChip(L, t.wt)}${dueChip(L, t)}</p><p class="us-row-s">${where(L, t)}${stageChip(L, vm, t.stage)}${critChip(L, t.tier)}${infoChip(often)}</p></header>`;
        if (R.fin) return head + `<div class="us-done">${ICON.check}<h3>${L.T('Task done')}</h3></div>${Object.keys(R.val).length ? `<dl class="us-kv us-kv-1"><div><dt>${L.T('Readings you entered')}</dt><dd class="us-num">${Object.keys(R.val).map((k) => esc(R.val[k])).join(', ')}</dd></div></dl>` : ''}<div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="nav" data-to="tasks">${L.T('Back to tasks')}</button></div>`;
        if (R.started && f && n) return head + runner(L, f, R, { finish: L.T('Finish the task') });
        return head + (f && n ? `<h3 class="us-h">${L.T('Steps')} · ${n}</h3><ol class="us-steps">${f.steps.map((s) => `<li>${L.N(s.text)}${s.type === 'reading' ? ` <span class="us-ty">${L.T('Enter the reading')}</span>` : ''}${s.photo ? ` <span class="us-ty">${L.T(s.photo === 'required' ? 'Take a photo' : 'Photo (optional)')}</span>` : ''}</li>`).join('')}</ol><div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="t-start">${R.i > 0 ? L.T('Continue') : L.T('Start')}</button></div>`
          : `<p class="us-quiet">${L.T('No steps are written for this task yet. Do it, then mark it done.')}</p><div class="us-foot us-foot-1"><button type="button" class="us-btn us-primary" data-act="t-fin">${L.T('Mark it done')}</button></div>`);
      },
      report(L) {
        const vm = VM(); const rp = P().rep || {}; const u = rp.upId ? vm.upOf(rp.upId) : null;
        if (!u) return `<h2 class="us-h">${L.T('Where is the problem?')}</h2>` + upList(L, 'rep', 'r-up');
        if (!rp.eqId) { const eqs = (u.self ? [u.self] : []).concat(u.eq); return `<h2 class="us-h">${L.T('Where is the problem?')}</h2><p class="us-sub">${u.id === '@loose' ? L.T('Other equipment') : tag(u.tag) + ' ' + L.N(u.typeName)}</p><div class="us-list">${eqs.map((e) => eqRowHtml(L, e, 'r-eq')).join('')}</div>`; }
        const e = vm.eq(rp.eqId); const ps = vm.problemsFor(rp.eqId);
        return `<h2 class="us-h">${L.T('What is the problem?')}</h2><p class="us-sub">${tag(e.tag)} ${L.N(e.typeName)}</p>${ps.length ? `<div class="us-list">${ps.map((p) => row('r-pick', { id: p.id }, `<span class="us-row-t">${L.N(p.name)}</span>`, '')).join('')}</div>` : `<p class="us-quiet">${L.T('No known problems are listed for this equipment yet.')}</p>`}`;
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
      const one = ({ p, s }) => `<button type="button" class="us-row us-prow" role="radio" aria-checked="${p.key === S().plant}" data-act="plant-go" data-id="${esc(p.key)}"><span class="us-row-m"><span class="us-row-t">${esc(p.name)}</span><span class="us-row-s">${infoChip(esc(p.type))}${chip(p.state === 'live' ? 'us-c-on' : 'us-c-info', L.T(p.state === 'live' ? 'Live' : 'Being set up'))}${s ? (s.open ? chip(`us-c-sev us-sev-${esc(s.worst)}`, L.T('Open issues: {n}', { n: s.open })) : chip('us-c-ok', L.T('Nothing open'))) + (s.over ? chip('us-c-late', `${L.T('Overdue')}: ${s.over}`) : '') : ''}</span></span><span class="us-row-r">${p.key === S().plant ? ICON.check : ''}</span></button>`;
      return `<div class="us-shade" data-act="sheet-x"></div><section class="us-sheet" role="dialog" aria-modal="true" aria-label="${L.T('Your plants')}"><header><h2>${L.T('Your plants')} · ${mine.length}</h2><button type="button" class="us-ib" data-act="sheet-x" aria-label="${L.T('Close')}">${ICON.x}</button></header>`
        + `<div class="us-sheet-b">${fbar(L, 'plants', G, rows.length, shown.length)}${shown.length ? `<div class="us-list" role="radiogroup">${shown.map(one).join('')}</div>` : fnone(L, 'plants')}<p class="us-note">${L.T(w ? 'You see only the plants you are assigned to, with what is open at each.' : 'You see only the plants you are assigned to.')}</p></div></section>`;
    }

    function draw(o) {
      const keep = !!(o && o.keep); const sc0 = keep ? el.querySelector('.us-scr') : null; const st0 = sc0 ? sc0.scrollTop : 0; const fb0 = keep ? el.querySelector('.us-scr .us-fb') : null; const sl0 = fb0 ? fb0.scrollLeft : 0;
      if (!arr(S().access).includes(S().plant)) S().plant = arr(S().access)[0] || DEFAULT;
      const L = speaker(lang()); const r = route(); const name = r[0]; const vm = VM();
      const body = (SCREEN[name] || SCREEN.home)(L, r[1]);
      const title = { home: esc(vm.plant.name), up: L.T(r[1] === '@loose' ? 'Other equipment' : 'Process'), eq: L.T('Equipment'), search: L.T('Search'), issues: L.T('Issues'), issue: L.T('Issues'), tasks: L.T('Tasks'), task: L.T('Tasks'), report: L.T('Report a problem'), lang: L.T('Language'), ask: L.T('Assistant') }[name] || esc(vm.plant.name);
      const deep = S().stack.length > 1; const tab = S().stack[0][0]; const nI = openIssues().length; const nT = lines(todays()); const m = many();   /* 24 Dec: the badge counts a visit once */
      const nav = (to, icon, label, n) => `<button type="button" class="us-nav-b${tab === to ? ' is-on' : ''}" data-act="nav" data-to="${to}"${tab === to ? ' aria-current="page"' : ''}>${icon}${n ? `<span class="us-nav-n">${n}</span>` : ''}<span>${label}</span></button>`;
      const role = `<span class="us-role">${L.T(ROLE[S().role] || 'Operator')}</span>`;
      const t = name === 'home'
        ? (m ? `<button type="button" class="us-plantb" data-act="plants" aria-haspopup="dialog" aria-label="${L.T('Change plant')}: ${esc(vm.plant.name)}"><span>${title}</span>${ICON.down}</button>${role}` : `<span class="us-bar-n">${title}</span>${role}`)
        : `<span class="us-bar-n">${title}</span>${m ? `<span class="us-bar-p">${esc(vm.plant.name)}</span>` : ''}`;
      const fab = ['ask', 'lang', 'search'].includes(name) || S().sheet ? '' : `<button type="button" class="us-fab" data-act="ask" aria-label="${L.T('Ask the assistant')}">${ICON.spark}<span>${L.T('Ask')}</span></button>`;
      el.innerHTML = `<div class="us-bar${deep ? '' : ' is-root'}">${deep ? `<button type="button" class="us-ib" data-act="back" aria-label="${L.T('Back')}">${ICON.back}</button>` : ''}<span class="us-bar-t">${t}</span><button type="button" class="us-ib" data-act="go" data-to="search" aria-label="${L.T('Search')}">${ICON.search}</button><button type="button" class="us-ib us-lb" data-act="go" data-to="lang" aria-label="${L.T('Language')}">${esc(SHORT[lang()] || 'EN')}</button></div>`
        + `<div class="us-scr us-scr-${name}" lang="${esc(lang())}">${body}${L.miss ? `<p class="us-miss"><span class="us-en">Aa</span> ${L.T('Not translated yet: shown in English')}</p>` : ''}</div>`
        + `<nav class="us-nav">${nav('home', ICON.home, L.T('Overview'), 0)}${nav('issues', ICON.issue, L.T('Issues'), nI)}${nav('tasks', ICON.task, L.T('Tasks'), nT)}${nav('report', ICON.report, L.T('Report'), 0)}</nav>${fab}`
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
    function act(name, d) {
      d = d || {}; const id = d.id; const r = route(); const cr = curRun(); const from = r[0];
      if (name === 'nav') { S().stack = [[d.to]]; S().sheet = null; if (d.to === 'report') P().rep = {}; draw(); top(); return; }
      if (name === 'go') { if (from === d.to) return; go([d.to]); return; }
      if (name === 'back') { if (from === 'report' && P().rep && P().rep.eqId) { P().rep.eqId = null; draw(); return; } if (from === 'report' && P().rep && P().rep.upId) { P().rep = {}; draw(); return; } if (S().stack.length > 1) S().stack.pop(); draw(); top(); return; }
      if (name === 'up' || name === 'eq' || name === 'issue' || name === 'task') { if (from === 'search') remember(); go([name, id]); return; }
      if (name === 'stage') { if (from === 'search') remember(); S().f.home = { stage: [id] }; S().stack = [['home']]; draw(); const sc = el.querySelector('.us-scr'); const h = el.querySelector('[data-anchor="proc"]'); if (sc && h) sc.scrollTop = Math.max(0, h.offsetTop - 8); return; }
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
      if (name === 'setlang') { if (S().lang || I.opts.fixedLang) S().lang = id; else safe(() => W.V7LANG.set(id), null); if (I.opts.onLang) I.opts.onLang(id); draw(); return; }
      if (name === 'remind') { P().reminded[id] = true; draw({ keep: true }); return; }
      if (name === 'ask') { const ctx = ['up', 'eq', 'issue', 'task'].includes(from) ? r.slice() : null; if (from !== 'ask') { S().ai.ctx = ctx; S().stack.push(['ask']); } if (d.q && F().enough(d.q)) say(d.q); draw(); if (d.q) end(); else top(); return; }
      if (name === 'ask-send') { const inp = el.querySelector('[data-in="ask"]'); const text = String(d.text != null ? d.text : inp ? inp.value : '').trim(); if (!F().enough(text)) return; say(text); draw(); end(); const i2 = el.querySelector('[data-in="ask"]'); if (i2 && i2.focus && !I.opts.still) i2.focus(); return; }
      if (name === 'ask-sg') { const sg = A().suggest(VM(), sit(), S().ai.ctx)[+d.i]; if (!sg) return; say(speaker(lang()).T(sg.k).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), sg.ans); draw(); end(); return; }
      if (name === 't-start') { const R = trun(r[1]); R.started = true; draw(); top(); return; }
      if (name === 't-fin') { trun(r[1]).fin = true; draw(); top(); return; }
      if (name === 'i-start') { ir(r[1]).status = 'started'; draw(); top(); return; }
      if (name === 'i-false') { ir(r[1]).status = 'false'; draw(); top(); return; }
      if (name === 'i-none') { ir(r[1]).status = 'lead'; draw(); top(); return; }
      if (name === 'i-cause') { const q = ir(r[1]); const x = issueOf(r[1]); const c = x.causes.find((k) => k.id === d.cid); q.causeId = c.id; if (c.fix && c.fix.steps.length) { q.status = 'fixing'; q.run = newRun(); q.run.started = true; } else q.status = 'verify'; draw(); top(); return; }
      if (name === 'i-again') { const q = ir(r[1]); q.status = 'started'; q.causeId = null; q.run = null; draw(); top(); return; }
      if (name === 'i-close') { ir(r[1]).status = 'closed'; draw(); top(); return; }
      if (name === 'r-up') { P().rep = { upId: id }; draw(); top(); return; }
      if (name === 'r-eq') { P().rep.eqId = id; draw(); top(); return; }
      if (name === 'r-here') { const vm = VM(); if (d.level === 'eq') { const e = vm.eqById(id); if (!e) return; P().rep = { upId: e.isUp ? e.id : e.upId, eqId: e.id }; } else P().rep = { upId: id }; S().stack = [['report']]; draw(); top(); return; }
      if (name === 'r-pick') { const pr = VM().problemsFor(P().rep.eqId).find((p) => p.id === id); if (!pr) return; const x = VM().reportIssue(P().rep.eqId, pr, P().added.length + 1); P().added.push(x); P().rep = {}; S().stack = [['issues'], ['issue', x.id]]; draw(); top(); return; }
      if (!cr) return; const s = curStep(cr); const R = cr.R;
      if (name === 'ans') { R.ans[s.id] = d.a; draw({ keep: true }); return; }
      if (name === 'wait') { R.wait[s.id] = !R.wait[s.id]; draw({ keep: true }); return; }
      if (name === 'photo') { R.photo[s.id] = !R.photo[s.id]; draw({ keep: true }); return; }
      if (name === 'link') { R.link[s.id] = !R.link[s.id]; draw({ keep: true }); return; }
      if (name === 'prev') { R.i = Math.max(0, (R.i || 0) - 1); draw(); top(); return; }
      if (name === 'next') { if (!stepOk(s, R)) return; R.done[s.id] = true; if ((R.i || 0) < cr.flow.steps.length - 1) { R.i = (R.i || 0) + 1; draw(); top(); return; } if (cr.kind === 'task') R.fin = true; else cr.q.status = 'verify'; draw(); top(); }
    }
    el.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-act]'); if (!b || !el.contains(b) || b.disabled) return;
      const d = {}; Array.from(b.attributes).forEach((a) => { if (a.name.indexOf('data-') === 0) d[a.name.slice(5)] = a.value; });
      act(d.act, d);
    });
    el.addEventListener('input', (ev) => {
      const t = ev.target; const k = t.getAttribute && t.getAttribute('data-in'); if (!k) return;
      if (k === 'q') { S().q = t.value; S().f.search = {}; S().open = Object.assign({}, S().open, { 's:stage': false, 's:up': false, 's:eq': false, 's:plant': false }); syncSearch(); return; }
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
    I.ask = (text) => A().ask(ixOf(VM()), VM(), sit(), text, S().ai.ctx, word); I.pressing = pressing;
    draw(); return I;
  }

  /* ── states a reviewer can jump to ────────────────────────────────────────────────────────────────────── */
  const state = (o) => Object.assign({ role: 'op', access: [DEFAULT], plant: DEFAULT, stack: [['home']], q: '', f: {}, open: {}, sheet: null, recent: [], ai: { msgs: [], ctx: null }, by: {}, lang: null, homeSample: false, visit: '' }, o || {});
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
    PR.homeAtt = () => st({ f: { home: { att: ['y'] } } });
    if (VM.stages[0]) PR.homeStage = () => st({ f: { home: { stage: [VM.stages[VM.stages.length > 1 ? 1 : 0].key] } } });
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
    PR.tasksF = () => { const k = (VM.today.find((x) => x.today.state === 'later') || VM.today[0] || {}).wt; return st({ stack: [['tasks']], f: { tasks: k ? { kind: [k] } : {} } }); };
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
    PR.issues = () => st({ stack: [['issues']] });
    PR.issuesF = () => st({ stack: [['issues']], f: { issues: { sev: [(VM.issues.slice().sort((a, b) => SEV_RANK[a.band] - SEV_RANK[b.band])[0] || { band: 'major' }).band] } } });
    if (i1) {
      const at = (status, extra) => { const s = st({ stack: [['issues'], ['issue', i1.id]] }); mine(s).ir[i1.id] = Object.assign({ status, causeId: null, run: null }, extra || {}); return s; };
      PR.issueOpen = () => at('open'); PR.issueCauses = () => at('started');
      if (c1) { PR.fixStep = () => at('fixing', { causeId: c1.id, run: runTo(c1.fix, 0) }); PR.fixReading = () => at('fixing', { causeId: c1.id, run: runTo(c1.fix, idx(c1.fix, (s) => s.type === 'reading', idx(c1.fix, (s, k) => k > 0 && (!!s.photo || s.type === 'question'), Math.min(1, c1.fix.steps.length - 1)))) }); PR.verify = () => at('verify', { causeId: c1.id, run: runTo(c1.fix, c1.fix.steps.length - 1) }); PR.closed = () => at('closed', { causeId: c1.id, run: runTo(c1.fix, c1.fix.steps.length - 1) }); }
    }
    if (i3 && c3) PR.fixLink = () => { const s = st({ stack: [['issues'], ['issue', i3.id]] }); const k = idx(c3.fix, (q) => !!q.link, 0); const R = runTo(c3.fix, k); R.link[c3.fix.steps[k].id] = true; mine(s).ir[i3.id] = { status: 'fixing', causeId: c3.id, run: R }; return s; };
    PR.report = () => st({ stack: [['report']] });
    PR.lead = () => st({ role: 'lead' });
    /* 18 Dec: readings on the home page by role (a sample pick where the console has none yet), a shared blower, a calculated value */
    PR.homeRd = () => st({ homeSample: true }); PR.homeRdLead = () => st({ role: 'lead', homeSample: true }); PR.homeRdSenior = () => st({ role: 'senior', homeSample: true }); PR.homeRdHi = () => { const s = st({ homeSample: true }); s.lang = 'hi'; return s; };
    { const sh = VM.issues.find((x) => arr(x.upIds).length > 1); if (sh) { PR.sharedList = () => st({ stack: [['issues']] }); PR.sharedIssue = () => st({ stack: [['issues'], ['issue', sh.id]] }); if (sh.eqId) PR.sharedEq = () => st({ stack: [['issues'], ['eq', sh.eqId]] }); PR.sharedUp = () => st({ stack: [['home'], ['up', sh.upIds[1]]] }); }
      const ci = VM.issues.find((x) => x.src === 'calc'); if (ci) PR.calcIssue = () => st({ stack: [['issues'], ['issue', ci.id]] }); }
    PR.lang = () => st({ stack: [['home'], ['lang']] });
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

  W.USER = { vm: null, build, vmOf, plants, mount, presets, state, LANGS, ROLE, globalLang, word, KEY: DEFAULT, DEFAULT };
})();
