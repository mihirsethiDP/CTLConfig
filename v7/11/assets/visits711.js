/* v7/11 · visits711.js — fewer tasks to look at: jobs that fall due together come as one visit.
   A reactor can carry twenty tasks and a blower eleven. Each is right on its own, but a person who opens the equipment sees a wall
   of them. Nothing is taken out here. Jobs are put together instead:
     · tasks on the same equipment (or the same set of equipment, for a shared task) that come round on the same interval are one
       visit: "MBBR-1 · Monthly · 10 jobs". The visit is what a person sees and is reminded of. Its jobs are done one after another,
       each with its own steps and its own record, so nothing is lost for the history of any one job.
     · a task counted in run-hours, or raised by a reading, comes when its meter or its reading says so. It stays on its own.
   The interval decides, not the kind of work: a monthly test and a monthly maintenance check on one reactor are the same walk.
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
  /* tasks → visits. A task that cannot join one is a visit of one job */
  function of(tasks) {
    const by = new Map(); const out = [];
    arr(tasks).forEach((t) => {
      const subject = t.plantLevel ? '@plant' : arr(t.eqIds).slice().sort().join('+') || '@plant'; const d = calendar(t) ? days(t.every) : null;
      const key = d != null ? `${subject}|${d}` : `${subject}|own|${t.id}`; let v = by.get(key);
      if (!v) { v = { key, subject, tags: t.plantLevel ? [] : arr(t.tags).slice(), plantLevel: !!t.plantLevel, days: d, label: d != null ? label(d) : (t.everyText ? t.everyText.charAt(0).toUpperCase() + t.everyText.slice(1) : 'When it is raised'), jobs: [], kinds: {}, due: null, overdue: false, typeName: t.typeName || '' }; by.set(key, v); out.push(v); }
      v.jobs.push(t); const k = t.workLabel || t.workType || 'Task'; v.kinds[k] = (v.kinds[k] || 0) + 1;
      if (t.due != null && (v.due == null || t.due < v.due)) v.due = t.due; if (t.overdue) v.overdue = true;
    });
    return out;
  }
  const where = (v) => (v.plantLevel ? 'The plant' : v.tags.length <= 2 ? v.tags.join(' and ') : `${v.tags.length} ${v.typeName ? v.typeName.toLowerCase() : 'pieces'}`);
  /* a library type: how its tasks would come due at a plant */
  function forType(code) {
    let lt = null; try { lt = V().libType(code); } catch (e) { lt = null; } if (!lt) return null;
    const parts = []; let alone = 0;
    arr(lt.schedules).forEach((s) => { const d = (s.every && (s.every.unit !== 'hour' || s.every.n >= 24)) && !/run-hours/.test(s.everyText || '') ? days(s.every) : null; if (d == null) { alone++; return; } let p = parts.find((x) => x.days === d); if (!p) parts.push(p = { days: d, label: label(d), n: 0, names: [] }); p.n++; p.names.push(s.name); });
    parts.sort((a, b) => a.days - b.days);
    return { tasks: arr(lt.schedules).length, visits: parts.length + alone, parts, alone };
  }
  function summary(key) {
    let ts = []; try { ts = arr(V().tasks(key)); } catch (e) { ts = []; } const vs = of(ts);
    const perEq = (list, jobsOf) => { const n = {}; list.forEach((x) => arr(jobsOf ? x.jobs[0].eqIds : x.eqIds).forEach((id) => { n[id] = (n[id] || 0) + 1; })); return n; };
    const before = perEq(ts.filter((t) => !t.plantLevel)); const after = perEq(vs.filter((v) => !v.plantLevel), true);
    const top = (n) => Object.entries(n).sort((a, b) => b[1] - a[1])[0] || null; const tb = top(before);
    const tagOf = (id) => { try { return (V().eq(key, id) || {}).tag || id; } catch (e) { return id; } };
    return { tasks: ts.length, visits: vs.length, most: tb ? { tag: tagOf(tb[0]), tasks: tb[1], visits: after[tb[0]] || 0 } : null };
  }
  W.V7VISITS = { days, label, of, forType, summary, where, html: () => '' };

  /* ── on the page ───────────────────────────────────────────────────────────────────────────────────────── */
  const U = W.V7UI; if (!U || !U.on || typeof document === 'undefined') return;
  const esc = U.esc; const chip = U.chip; const plural = (n, w) => `${n} ${n === 1 ? w : w + 's'}`;
  const OPEN = {};
  document.addEventListener('toggle', (ev) => { const d = ev.target; if (d && d.classList && d.classList.contains('vs-fold')) OPEN[d.getAttribute('data-vs')] = d.open; }, true);
  /* the plant's Tasks page, by visit. table(jobs) draws the jobs the way the page already draws tasks */
  function html(key, tasks, live, table) {
    const vs = of(tasks); const many = vs.filter((v) => v.jobs.length > 1).sort((a, b) => b.jobs.length - a.jobs.length); const one = vs.filter((v) => v.jobs.length === 1);
    const s = summary(key);
    const lead = `<p class="lead"><b>${plural(tasks.length, 'task')} ${tasks.length === 1 ? 'comes' : 'come'} as ${plural(vs.length, 'visit')}.</b> Jobs on the same equipment that come round on the same interval are done on one visit.${s.most && s.most.tasks > s.most.visits ? ` The most on one piece of equipment: ${esc(s.most.tag)}, ${plural(s.most.tasks, 'task')} in ${plural(s.most.visits, 'visit')}.` : ''}</p>`;
    const fold = (v) => { const kinds = Object.keys(v.kinds).map((k) => `${v.kinds[k]} ${k.toLowerCase()}`).join(' · ');
      return `<details class="card p7-fold vs-fold" data-vs="${esc(key + ':' + v.key)}"${OPEN[key + ':' + v.key] ? ' open' : ''}><summary class="p7-fold-s"><span class="p7-fold-m"><span class="p7-fold-t">${esc(where(v))} · ${esc(v.label)}</span><span class="p7-fold-d">${plural(v.jobs.length, 'job')} on one visit: ${esc(kinds)}</span></span>${live && v.overdue ? chip('Late', { tone: 'bad' }) : ''}</summary><div class="vs-body">${table(v.jobs)}</div></details>`; };
    return lead + (many.length ? U.section(`Visits with several jobs · ${many.length}`, `<div class="vs-list">${many.map(fold).join('')}</div>`, { sub: 'Open one to see its jobs. Each job keeps its own steps, its own interval and its own record.' }) : '')
      + (one.length ? U.card({ title: `On their own · ${one.length}`, sub: 'Nothing else on the same equipment comes round on the same interval, or the task is counted in run-hours or raised by a reading.', body: table(one.map((v) => v.jobs[0])) }) : '');
  }
  W.V7VISITS.html = html;
  /* a library type's Tasks tab: one line that says how its tasks come due */
  if (U.afterRender) U.afterRender((main, path) => {
    try {
      if (!main) return; const p = String(path || location.hash).replace(/^#?\/?/, '').split('?')[0]; const m = /^library\/([^/]+)\/tasks$/.exec(p); if (!m || main.querySelector('#vs-type')) return;
      const f = forType(decodeURIComponent(m[1])); if (!f || f.tasks < 2 || f.visits >= f.tasks) return;
      const host = main.querySelector('.pg-main') || main; const first = host.querySelector('section.card, div.card'); if (!first) return;
      const parts = f.parts.map((x) => `<span class="vs-chip" title="${esc(x.names.join('\n'))}"><b>${esc(x.label)}</b> ${x.n}</span>`).join('');
      first.insertAdjacentHTML('beforebegin', `<section class="card vs-type" id="vs-type"><div class="card-b"><p class="vs-type-l"><b>At a plant these ${f.tasks} tasks come as ${plural(f.visits, 'visit')}.</b> Tasks on one piece of equipment that share an interval are done on one visit, whatever kind of work they are.</p><div class="vs-chips">${parts}${f.alone ? `<span class="vs-chip is-own"><b>On their own</b> ${f.alone}</span>` : ''}</div></div></section>`);
    } catch (e) { /* the tab still shows its tasks */ }
  });
}());
