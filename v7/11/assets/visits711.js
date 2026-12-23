/* v7/11 · visits711.js — fewer tasks to look at: jobs that fall due together come as one visit.
   A reactor can carry twenty tasks and a blower eleven. Each is right on its own, but a person who opens the equipment sees a wall
   of them. Nothing is taken out here. Jobs are put together instead:
     · tasks on the same equipment (or the same set of equipment, for a shared task) that come round on the same interval are one
       visit: "MBBR-1 · Monthly · 10 jobs". The visit is what a person sees and is reminded of. Its jobs are done one after another,
       each with its own steps and its own record, so nothing is lost for the history of any one job.
     · a task counted in run-hours, or raised by a reading, comes when its meter or its reading says so. It stays on its own.
   The interval decides, not the kind of work: a monthly test and a monthly maintenance check on one reactor are the same walk.
     · 23 Dec, unit processes: a process and the equipment that takes part in it are one place to a person. So a visit is
       drawn around the process: the monthly jobs on a reactor, on its blowers and on its diffusers are one visit to that reactor.
       Equipment that sits in no process keeps visits of its own, and so does a task that spans several processes.
   In this prototype a visit is a way of showing the tasks. The product would raise one task per visit.
   window.V7VISITS = { days(every) → interval in days, label(days), of(tasks) → [{ key, subject, tags, days, label, jobs, kinds, due,
                       overdue }], forType(code) → { tasks, visits, parts: [{ label, n, names }], alone }, summary(key), html(...) } */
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
      const up = ups.length && ups[0] && ups.every((u) => u && u.id === ups[0].id) ? ups[0] : null;
      const subject = t.plantLevel ? '@plant' : up ? `up:${up.id}` : ids.slice().sort().join('+') || '@plant'; const d = calendar(t) ? days(t.every) : null;
      const key2 = d != null ? `${subject}|${d}` : `${subject}|own|${t.id}`; let v = by.get(key2);
      if (!v) { v = { key: key2, subject, up: up ? { id: up.id, tag: up.tag || up.id, name: up.name || '', typeName: up.typeName || '' } : null, tags: [], eqIds: [], plantLevel: !!t.plantLevel, days: d, label: d != null ? label(d) : (t.everyText ? t.everyText.charAt(0).toUpperCase() + t.everyText.slice(1) : 'When it is raised'), jobs: [], kinds: {}, due: null, overdue: false, typeName: t.typeName || '' }; by.set(key2, v); out.push(v); }
      v.jobs.push(t); const k = t.workLabel || t.workType || 'Task'; v.kinds[k] = (v.kinds[k] || 0) + 1;
      if (!t.plantLevel) ids.forEach((id, i) => { if (!v.eqIds.includes(id)) { v.eqIds.push(id); v.tags.push(arr(t.tags)[i] || id); } });
      if (t.due != null && (v.due == null || t.due < v.due)) v.due = t.due; if (t.overdue) v.overdue = true;
    });
    /* in a process visit the process's own jobs come first, then its equipment in the order of their tags */
    out.forEach((v) => { if (!v.up || v.jobs.length < 2) return; const rank = (t) => (arr(t.eqIds).includes(v.up.id) ? '0' : '1') + (arr(t.tags)[0] || ''); v.jobs = v.jobs.map((t, i) => ({ t, i })).sort((a, b) => (rank(a.t) < rank(b.t) ? -1 : rank(a.t) > rank(b.t) ? 1 : a.i - b.i)).map((x) => x.t); });
    return out;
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
  W.V7VISITS = { days, label, of, forType, summary, where, others, homes, isOpen: () => false, html: () => '' };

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
    const lead = `<p class="lead"><b>${plural(tasks.length, 'task')} ${tasks.length === 1 ? 'comes' : 'come'} as ${plural(vs.length, 'visit')}.</b> Jobs in one process that come round on the same interval are done on one visit: the process and the equipment that takes part in it. Equipment that sits in no process keeps visits of its own.${s.most && s.most.tasks > s.most.visits ? ` The most in one place: ${esc(s.most.tag)}, ${plural(s.most.tasks, 'task')} in ${plural(s.most.visits, 'visit')}.` : ''}</p>`;
    const fold = (v) => { const kinds = Object.keys(v.kinds).map((k) => `${v.kinds[k]} ${k.toLowerCase()}`).join(' · '); const o = others(v);
      const eq = o.length ? `<span class="vs-eq">${v.eqIds.includes(v.up.id) ? 'With its equipment' : 'On its equipment'}: ${esc(o.slice(0, 6).join(', '))}${o.length > 6 ? ` and ${o.length - 6} more` : ''}</span>` : '';
      return `<details class="card p7-fold vs-fold" data-vs="${esc(key + ':' + v.key)}"${OPEN[key + ':' + v.key] ? ' open' : ''}><summary class="p7-fold-s"><span class="p7-fold-m"><span class="p7-fold-t">${esc(where(v))}${v.up && v.up.name && v.up.name !== v.up.tag ? ` <span class="vs-nm">${esc(v.up.name)}</span>` : ''} · ${esc(v.label)}</span><span class="p7-fold-d">${plural(v.jobs.length, 'job')} on one visit: ${esc(kinds)}</span>${eq}</span>${live && v.overdue ? chip('Late', { tone: 'bad' }) : ''}</summary><div class="vs-body">${table(v.jobs)}</div></details>`; };
    return lead + (many.length ? U.section(`Visits with several jobs · ${many.length}`, `<div class="vs-list">${many.map(fold).join('')}</div>`, { sub: 'Open one to see its jobs. Each job keeps its own steps, its own interval and its own record.' }) : '')
      + (one.length ? U.card({ title: `On their own · ${one.length}`, sub: 'Nothing else in the same place comes round on the same interval, or the task is counted in run-hours or raised by a reading.', body: table(one.map((v) => v.jobs[0])) }) : '');
  }
  W.V7VISITS.html = html; W.V7VISITS.isOpen = (id) => !!OPEN[id];
  /* a library type's Tasks tab: one line that says how its tasks come due */
  if (U.afterRender) U.afterRender((main, path) => {
    try {
      if (!main) return; const p = String(path || location.hash).replace(/^#?\/?/, '').split('?')[0]; const m = /^library\/([^/]+)\/tasks$/.exec(p); if (!m || main.querySelector('#vs-type') || main.querySelector('.vs-tasks')) return;
      const f = forType(decodeURIComponent(m[1])); if (!f || f.tasks < 2 || f.visits >= f.tasks) return;
      const host = main.querySelector('.pg-main') || main; const first = host.querySelector('section.card, div.card'); if (!first) return;
      const parts = f.parts.map((x) => `<span class="vs-chip" title="${esc(x.names.join('\n'))}"><b>${esc(x.label)}</b> ${x.n}</span>`).join('');
      first.insertAdjacentHTML('beforebegin', `<section class="card vs-type" id="vs-type"><div class="card-b"><p class="vs-type-l"><b>At a plant these ${f.tasks} tasks come as ${plural(f.visits, 'visit')}.</b> Tasks on one piece of equipment that share an interval are done on one visit, whatever kind of work they are.</p><div class="vs-chips">${parts}${f.alone ? `<span class="vs-chip is-own"><b>On their own</b> ${f.alone}</span>` : ''}</div></div></section>`);
    } catch (e) { /* the tab still shows its tasks */ }
  });
}());
