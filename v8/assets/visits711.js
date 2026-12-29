/* v7/11 · visits711.js: fewer tasks to look at: jobs that fall due together come as one visit.
   A reactor can carry twenty tasks and a blower eleven. Each is right on its own, but a person who opens the equipment sees a wall
   of them. Nothing is taken out here. Jobs are put together instead:
     · tasks on the same equipment (or the same set of equipment, for a shared task) that come round on the same interval are one
       visit: "MBBR-1 · Monthly · 10 jobs". The visit is what a person sees and is told about. Its jobs are done one after another,
       each with its own steps and its own record, so nothing is lost for the history of any one job.
     · a task counted in run-hours, or raised by a reading, comes when its meter or its reading says so. It stays on its own.
   The interval decides, not the kind of work: a monthly test and a monthly maintenance check on one reactor are the same walk.
     · 23 Dec, unit processes: a process and the equipment that takes part in it are one place to a person. So a visit is
       drawn around the process: the monthly jobs on a reactor, on its blowers and on its diffusers are one visit to that reactor.
       Equipment that sits in no process keeps visits of its own, and so does a task that spans several processes.
     · 24 Dec, notifications: the point of a visit is what a person is TOLD, not only what is listed. So a visit is real in the
       engine: its jobs fall due on one date (core7.js gives each job its `visit`), and the visit is what is due and what is late.
     · v8: work is told by the day (tell8.js), not visit by visit. An Operator gets one message each morning that counts the
       places with work due, and one check in the afternoon when work due that day is left. A Lead is told once when a place's
       work has become late, a Senior Lead once when it is twice late. Nothing repeats, and nobody is told by criticality:
       criticality only orders the work and brings late work on a Critical process to the Lead the same afternoon (crit78.js).
       chase(key, visit) is where a visit stands, as V8TELL.visitState gives it: late or not, and who was told or will be.
       toldLine(state, fmt) says that in words, the same for a visit of one job as for a visit of several. lateWords(key) gives
       each job that is past its time its word, "Late" or "Twice late" ("Overdue" is the word of an issue, never of work).
       load(key) counts the due dates a month, job by job and by visit.
   The jobs underneath keep their own steps and their own record. The product would raise one task per visit.
   window.V7VISITS = { days(every) → interval in days, label(days), of(tasks) → [{ key, subject, tags, days, label, jobs, kinds, due,
                       overdue }], forType(code) → { tasks, visits, parts: [{ label, n, names }], alone }, summary(key), chase(key, visit),
                       toldLine(state, fmt) → text, lateWords(key) → { taskId: 'Late' | 'Twice late' }, typeNote(code) → html,
                       jobNote(key, taskId) → html, html(...) } */
(function () {
  'use strict';
  const W = window; const V = () => W.V7; const arr = (x) => (Array.isArray(x) ? x : []);
  const UNIT = { hour: 1 / 24, day: 1, week: 7, month: 30, year: 365 };
  /* one number of days for "every 6 months" and "every 180 days" alike, so the two are the same visit */
  function days(every) { if (!every || !every.n || !UNIT[every.unit]) return null; let d = Math.round(every.n * UNIT[every.unit] * 100) / 100; if (d >= 360 && d <= 366) d = 365; return d >= 1 ? Math.round(d) : null; }
  const NAMES = { 1: 'Daily', 7: 'Weekly', 14: 'Every 2 weeks', 15: 'Twice a month', 30: 'Monthly', 60: 'Every 2 months', 90: 'Every 3 months', 180: 'Every 6 months', 365: 'Yearly', 730: 'Every 2 years' };
  const label = (d) => NAMES[d] || `Every ${d} days`;
  const calendar = (t) => (t.basis || 'calendar') === 'calendar' && t.kind !== 'line' && !t.meter && !t.runHours && days(t.every) != null;
  /* which process a piece of equipment belongs to at a plant: the process itself, else the first process that lists it */
  function homes(key) {
    const h = {}; if (!key) return h; let st = null; try { st = V().structure(key); } catch (e) { st = null; } const ups = arr(st && st.ups);
    ups.forEach((u) => { h[u.id] = u; });
    ups.forEach((u) => arr(u.members).forEach((m) => { if (m && m.eqId && !h[m.eqId]) h[m.eqId] = u; }));
    const S73 = W.V7STRUCT73; const hand = (id) => { try { const x = S73 && S73.upsOfEq ? S73.upsOfEq(key, id) : []; return x && x[0] ? x[0] : null; } catch (e) { return null; } };
    return new Proxy(h, { get: (o, id) => (id in o ? o[id] : (o[id] = hand(id))) });
  }
  /* tasks → visits. A task that cannot join one is a visit of one job. With a plant's key, a visit is drawn around the process */
  function of(tasks, key) {
    const by = new Map(); const out = []; const home = homes(key);
    arr(tasks).forEach((t) => {
      const ids = arr(t.eqIds); const ups = key && !t.plantLevel && ids.length ? ids.map((id) => home[id] || null) : [];
      let up = ups.length && ups[0] && ups.every((u) => u && u.id === ups[0].id) ? ups[0] : null;
      let subject = t.plantLevel ? '@plant' : up ? `up:${up.id}` : ids.slice().sort().join('+') || '@plant'; let d = calendar(t) ? days(t.every) : null;
      /* 24 Dec: at a plant the engine has already said which visit a job falls due with. That is the visit shown */
      if (key && typeof t.visit === 'string') { const i = t.visit.lastIndexOf('|'); subject = t.visit.slice(0, i); d = Number(t.visit.slice(i + 1)); up = /^up:/.test(subject) ? home[subject.slice(3)] || null : null; } else if (key && t.visit === null) d = null;
      const key2 = d != null ? `${subject}|${d}` : `${subject}|own|${t.id}`; let v = by.get(key2);
      if (!v) { v = { key: key2, subject, up: up ? { id: up.id, tag: up.tag || up.id, name: up.name || '', typeName: up.typeName || '' } : null, tags: [], eqIds: [], plantLevel: !!t.plantLevel, days: d, label: d != null ? label(d) : (t.everyText ? t.everyText.charAt(0).toUpperCase() + t.everyText.slice(1) : 'When it is raised'), jobs: [], kinds: {}, due: null, overdue: false, typeName: t.typeName || '' }; by.set(key2, v); out.push(v); }
      v.jobs.push(t); const k = t.workLabel || t.workType || 'Task'; v.kinds[k] = (v.kinds[k] || 0) + 1;
      if (!t.plantLevel) ids.forEach((id, i) => { if (!v.eqIds.includes(id)) { v.eqIds.push(id); v.tags.push(arr(t.tags)[i] || id); } });
      if (t.due != null && (v.due == null || t.due < v.due)) v.due = t.due; if (t.overdue) v.overdue = true;
    });
    /* in a process visit the process's own jobs come first, then its equipment in the order of their tags */
    out.forEach((v) => { if (!v.up || v.jobs.length < 2) return; const rank = (t) => (arr(t.eqIds).includes(v.up.id) ? '0' : '1') + (arr(t.tags)[0] || ''); v.jobs = v.jobs.map((t, i) => ({ t, i })).sort((a, b) => (rank(a.t) < rank(b.t) ? -1 : rank(a.t) > rank(b.t) ? 1 : a.i - b.i)).map((x) => x.t); });
    /* 24 Dec: the round a visit is in. Its date is the date of its earliest job; a job still on that date is left to do, a job
       already done sits a whole interval later */
    const NOW = nowMs();
    out.forEach((v) => { const ds = v.jobs.map((t) => t.due).filter((x) => x != null); v.due = ds.length ? Math.min(...ds) : null;
      v.left = v.due == null ? v.jobs.slice() : v.jobs.filter((t) => t.due != null && t.due <= v.due + 60000); v.doneN = v.jobs.length - v.left.length; v.open = v.due != null && v.due <= NOW; });
    return out;
  }
  const nowMs = () => { try { return V().now(); } catch (e) { return Date.now(); } };
  /* the criticality of a visit: the most critical equipment that still has a job open. A round of the whole plant: Essential */
  function tierOf(key, v) { let best = null; (v.left && v.left.length ? v.left : v.jobs).forEach((t) => arr(t.eqIds).forEach((id) => { let e = null; try { e = V().eq(key, id); } catch (x) { e = null; } const tr = e && e.tier; if (tr && (!best || tr < best)) best = tr; })); return best || 'B'; }
  /* v8: where a visit stands. Routine work follows the day (tell8.js): it sits in the Operator's morning message, a Lead hears once
     it is late, a Senior Lead once it is twice late. There is no ladder of reminders any more */
  function chase(key, v) { const T = W.V8TELL; if (!T || !v || v.due == null) return null; const st = T.visitState(key, v); return st ? { ...st, tier: tierOf(key, v) } : null; }
  /* v8: where a visit that is due stands, in words, from what tell8.js recorded. The Lead comes first. Once the Lead's part is
     settled (told, turned off, or no Lead here) the same is said of the Senior Lead. at(ms) writes a time. A field the engine
     does not give reads as not set, so the line falls back to the time the telling is planned for */
  function toldLine(c, at) {
    if (!c) return ''; const f = typeof at === 'function' ? at : (ms) => { try { return V().fmt(ms); } catch (e) { return ''; } };
    if (!c.late) return `In the Operator's list today. It is late if it is still not done at ${f(c.lateAt)}.`;
    const lead = !c.hasLead ? 'This plant has no Lead, so nobody is told that it is late.'
      : c.leadOff ? 'The Lead\'s message about late work is turned off in the User Center.'
        /* a Lead is told once about a place: work that became late there afterwards rides on that telling */
        : c.leadTold ? (c.leadToldAt != null && c.leadToldAt < c.lateAt ? `The Lead already knows this place has late work: told on ${f(c.leadToldAt)}.` : `The Lead was told on ${f(c.leadToldAt != null ? c.leadToldAt : c.leadAt)}.`)
          : `The Lead is told on ${f(c.leadAt)} if it is still not done.`;
    const settled = !c.hasLead || !!c.leadOff || !!c.leadTold;
    const senior = !settled ? '' : !c.hasSenior ? 'This plant has no Senior Lead, so nobody is told that it is twice late.'
      : c.seniorOff ? 'The Senior Lead\'s message about twice late work is turned off in the User Center.'
        : c.seniorTold ? (c.seniorToldAt != null && c.twiceAt != null && c.seniorToldAt < c.twiceAt ? `The Senior Lead already knows this place has work twice late: told on ${f(c.seniorToldAt)}.` : `The Senior Lead was told on ${f(c.seniorToldAt != null ? c.seniorToldAt : c.seniorAt)}.`)
          : `The Senior Lead is told on ${f(c.seniorAt)} if it is still not done.`;
    return `Late since ${f(c.lateAt)}. ${lead}${senior ? ' ' + senior : ''}`;
  }
  /* the word of a job that is past its time: "Late", or "Twice late" once its visit is. The same rule as the visit's own chip.
     It is the visit's own state that counts (twice), not whether the Senior Lead has heard of the place for another visit */
  const lateWord = (c) => (c && c.twice ? 'Twice late' : 'Late');
  function lateWords(key) {
    const out = {}; let ts = []; try { ts = arr(V().tasks(key)); } catch (e) { ts = []; }
    of(ts, key).forEach((v) => { const late = v.jobs.filter((t) => t.overdue); if (!late.length) return; let c = null; try { c = chase(key, v); } catch (e) { c = null; } const w = lateWord(c); late.forEach((t) => { out[t.id] = w; }); });
    return out;
  }
  /* the due dates a month, counted job by job and counted by visit. Work with no visit of several jobs counts once either way */
  function load(key) {
    let ts = []; try { ts = arr(V().tasks(key)); } catch (e) { ts = []; } const vs = of(ts, key); const cal = vs.filter((v) => v.days != null); const m = (d) => (d ? 30 / d : 0);
    return { tasks: ts.length, visits: vs.length, alone: vs.length - cal.length, jobsMonth: Math.round(cal.reduce((x, v) => x + v.jobs.length * m(v.days), 0)), visitsMonth: Math.round(cal.reduce((x, v) => x + m(v.days), 0)) };
  }
  /* the equipment a process visit takes in beside the process itself */
  const others = (v) => (v.up ? v.tags.filter((_, i) => v.eqIds[i] !== v.up.id) : []);
  const where = (v) => (v.plantLevel ? 'The plant' : v.up ? v.up.tag : v.tags.length <= 2 ? v.tags.join(' and ') : `${v.tags.length} ${v.typeName ? v.typeName.toLowerCase() : 'pieces'}`);
  /* a library type: how its tasks would come due at a plant */
  function forType(code) {
    let lt = null; try { lt = V().libType(code); } catch (e) { lt = null; } if (!lt) return null;
    const parts = []; let alone = 0;
    arr(lt.schedules).forEach((s) => { const d = (s.every && (s.every.unit !== 'hour' || s.every.n >= 24)) && !/run-hours/.test(s.everyText || '') ? days(s.every) : null; if (d == null) { alone++; return; } let p = parts.find((x) => x.days === d); if (!p) parts.push(p = { days: d, label: label(d), n: 0, names: [] }); p.n++; p.names.push(s.name); });
    parts.sort((a, b) => a.days - b.days);
    return { tasks: arr(lt.schedules).length, visits: parts.length + alone, parts, alone, process: lt.library === 'process' };
  }
  function summary(key) {
    let ts = []; try { ts = arr(V().tasks(key)); } catch (e) { ts = []; } const vs = of(ts, key);
    /* where the most tasks sit: a process with its equipment, or one piece of equipment outside any process */
    const at = {}; vs.filter((v) => !v.plantLevel).forEach((v) => { const ids = v.up ? [`up:${v.up.id}`] : v.eqIds; ids.forEach((id) => { const x = at[id] = at[id] || { tag: v.up ? v.up.tag : v.tags[v.eqIds.indexOf(id)] || id, process: !!v.up, tasks: 0, visits: 0 }; x.tasks += v.jobs.length; x.visits += 1; }); });
    const most = Object.values(at).sort((a, b) => b.tasks - a.tasks)[0] || null;
    const inUp = vs.filter((v) => v.up); const eqOnly = of(ts);
    return { tasks: ts.length, visits: vs.length, most, processes: new Set(inUp.map((v) => v.up.id)).size, inProcesses: { tasks: inUp.reduce((n, v) => n + v.jobs.length, 0), visits: inUp.length }, byEquipment: eqOnly.length };
  }
  W.V7VISITS = { days, label, of, forType, summary, where, others, homes, chase, toldLine, lateWords, load, tierOf, isOpen: () => false, html: () => '', typeNote: () => '', jobNote: () => '' };

  /* ── on the page ───────────────────────────────────────────────────────────────────────────────────────── */
  const U = W.V7UI; if (!U || !U.on || typeof document === 'undefined') return;
  const esc = U.esc; const chip = U.chip; const plural = (n, w) => `${n} ${n === 1 ? w : w + 's'}`;
  const OPEN = {};
  document.addEventListener('toggle', (ev) => { const d = ev.target; if (d && d.classList && d.classList.contains('vs-fold')) OPEN[d.getAttribute('data-vs')] = d.open; }, true);
  /* the plant's Tasks page, by visit. table(jobs) draws the jobs the way the page already draws tasks */
  function html(key, tasks, live, table) {
    const vs = of(tasks, key); const one = vs.filter((v) => v.jobs.length === 1);
    /* one place's visits sit together, shortest interval first: the processes in the plant's own order, then equipment outside any, then the plant */
    const order = (() => { let st = null; try { st = V().structure(key); } catch (e) { st = null; } const ix = {}; arr(st && st.ups).forEach((u, i) => { ix[u.id] = i; }); return (v) => (v.up ? (v.up.id in ix ? ix[v.up.id] : 500) : v.plantLevel ? 2000 : 1000); })();
    const many = vs.filter((v) => v.jobs.length > 1).sort((a, b) => order(a) - order(b) || (a.up || a.plantLevel ? 0 : String(a.tags[0] || '').localeCompare(String(b.tags[0] || ''))) || (a.days || 0) - (b.days || 0));
    const s = summary(key);
    const lead = `<p class="lead"><b>${plural(tasks.length, 'task')} ${tasks.length === 1 ? 'comes' : 'come'} as ${plural(vs.length, 'visit')}.</b> Jobs in one process that come round on the same interval are done on one visit: the process and the equipment that takes part in it. Equipment that sits in no process keeps visits of its own.${s.most && s.most.tasks > s.most.visits ? ` The most in one place: ${esc(s.most.tag)}, ${plural(s.most.tasks, 'task')} in ${plural(s.most.visits, 'visit')}.` : ''}</p>`
      + (() => { const l = load(key); if (!l.jobsMonth || l.jobsMonth <= l.visitsMonth) return ''; return U.note(`<b>Work is told by the day.</b> An Operator gets one message each morning with the places that have work due, and one check in the afternoon only when work due that day is left. A Lead is told once about a place, when its work has become late. <a href="#/users?view=day">The day's work, in the User Center</a>`, 'info'); })();
    const fmtDay = (ms) => { try { return V().fmtDay(ms); } catch (e) { return ''; } }; const fmtAt = (ms) => { try { return V().fmt(ms); } catch (e) { return ''; } };
    /* a live visit: when it comes, or what is left of it and who has been told so far. v8: the words come from toldLine(), which
       reads what tell8.js recorded, and a visit of one job carries the same line as a visit of several */
    const state = (v) => { if (!live || v.due == null) return { chip: '', line: '' }; const c = chase(key, v); const single = v.jobs.length === 1;
      if (!v.open || !c || (single && !c.open)) return { chip: chip(`Due ${fmtDay(v.due)}`, { tone: 'muted' }), line: v.doneN ? `<span class="vs-told">${v.doneN} of ${plural(v.jobs.length, 'job')} done early. The rest come on ${esc(fmtDay(v.due))}.</span>` : '' };
      const left = single ? '' : `<b>${v.left.length} of ${v.jobs.length} jobs left.</b> `;
      return { chip: chip(c.late ? lateWord(c) : 'Due now', { tone: c.late ? 'bad' : 'warn' }), line: `<span class="vs-told">${left}${esc(toldLine(c, fmtAt))}</span>` }; };
    /* a visit of one job is a row in a table: its line sits under the task's name */
    const ownLine = (() => { const by = {}; one.forEach((v) => { by[v.jobs[0].id] = v; }); return (t) => { const v = by[t.id]; return v ? state(v).line : ''; }; })();
    const fold = (v) => { const kinds = Object.keys(v.kinds).map((k) => `${v.kinds[k]} ${k.toLowerCase()}`).join(' · '); const o = others(v);
      const eq = o.length ? `<span class="vs-eq">${v.eqIds.includes(v.up.id) ? 'With its equipment' : 'On its equipment'}: ${esc(o.slice(0, 6).join(', '))}${o.length > 6 ? ` and ${o.length - 6} more` : ''}</span>` : '';
      return `<details class="card p7-fold vs-fold" data-vs="${esc(key + ':' + v.key)}"${OPEN[key + ':' + v.key] ? ' open' : ''}><summary class="p7-fold-s"><span class="p7-fold-m"><span class="p7-fold-t">${esc(where(v))}${v.up && v.up.name && v.up.name !== v.up.tag ? ` <span class="vs-nm">${esc(v.up.name)}</span>` : ''} · ${esc(v.label)}</span><span class="p7-fold-d">${plural(v.jobs.length, 'job')} on one visit: ${esc(kinds)}</span>${eq}${state(v).line}</span>${state(v).chip}</summary><div class="vs-body">${table(v.jobs)}</div></details>`; };
    return lead + (many.length ? U.section(`Visits with several jobs · ${many.length}`, `<div class="vs-list">${many.map(fold).join('')}</div>`, { sub: 'Open one to see its jobs. Each job keeps its own steps, its own interval and its own record.' }) : '')
      + (one.length ? U.card({ title: `On their own · ${one.length}`, sub: 'Nothing else in the same place comes round on the same interval, or the task is counted in run-hours or raised by a reading.', body: table(one.map((v) => v.jobs[0]), ownLine) }) : '');
  }
  W.V7VISITS.html = html; W.V7VISITS.isOpen = (id) => !!OPEN[id];
  /* a library type's Tasks tab: one line that says how its tasks come due. v8: the day's message counts places and has no line
     for each visit, so the note says the visit is one of the places counted */
  function typeNote(code) {
    const f = forType(code); if (!f || f.tasks < 2 || f.visits >= f.tasks) return '';
    const parts = f.parts.map((x) => `<span class="vs-chip" title="${esc(x.names.join('\n'))}"><b>${esc(x.label)}</b> ${x.n}</span>`).join('');
    return `<section class="card vs-type" id="vs-type"><div class="card-b"><p class="vs-type-l"><b>At a plant these ${f.tasks} tasks come as ${plural(f.visits, 'visit')}.</b> Tasks on one piece of equipment that share an interval are done on one visit, whatever kind of work they are. A visit falls due on one date, and it is one of the places counted in the day's message.</p><div class="vs-chips">${parts}${f.alone ? `<span class="vs-chip is-own"><b>On their own</b> ${f.alone}</span>` : ''}</div></div></section>`;
  }
  if (U.afterRender) U.afterRender((main, path) => {
    try {
      if (!main) return; const p = String(path || location.hash).replace(/^#?\/?/, '').split('?')[0]; const m = /^library\/([^/]+)\/tasks$/.exec(p); if (!m || main.querySelector('#vs-type') || main.querySelector('.vs-tasks')) return;
      const html2 = typeNote(decodeURIComponent(m[1])); if (!html2) return;
      const host = main.querySelector('.pg-main') || main; const first = host.querySelector('section.card, div.card'); if (!first) return;
      first.insertAdjacentHTML('beforebegin', html2);
    } catch (e) { /* the tab still shows its tasks */ }
  });
  /* 24 Dec: a job's own page says which visit it falls due with, so nobody reads it as a thing that is told on its own */
  function jobNote(key, taskId) {
    const t = V().task(key, taskId); if (!t || !t.visit) return '';
    const v = of(arr(V().tasks(key)), key).find((x) => x.key === t.visit); if (!v || v.jobs.length < 2) return ''; const c = chase(key, v); const n = v.jobs.length - 1;
    return `<div class="note note-info" id="vs-job">One of ${plural(v.jobs.length, 'job')} on the visit <b>${esc(where(v))} · ${esc(v.label)}</b>. It falls due with the other ${n === 1 ? 'job' : n + ' jobs'}${v.due != null ? `, ${v.open ? 'and the visit is due now' : 'next on ' + esc(V().fmtDay(v.due))}` : ''}. Nobody is told about a job on its own: the visit is one of the places counted in the day's message${c && c.late ? ', and it is late' : ''}. <a href="#/p/${encodeURIComponent(key)}/tasks">See the visit</a> · <a href="#/users?view=day">The day's work</a></div>`;
  }
  if (U.afterRender) U.afterRender((main, path) => {
    try {
      if (!main || main.querySelector('#vs-job')) return; const p = String(path || location.hash).replace(/^#?\/?/, '').split('?')[0]; const m = /^p\/([^/]+)\/task\/([^/]+)$/.exec(p); if (!m) return;
      const html2 = jobNote(decodeURIComponent(m[1]), decodeURIComponent(m[2])); if (!html2) return;
      const head = main.querySelector('.ph'); if (!head) return;
      head.insertAdjacentHTML('afterend', html2);
    } catch (e) { /* the page still shows the task */ }
  });
  W.V7VISITS.typeNote = typeNote; W.V7VISITS.jobNote = jobNote;
}());
