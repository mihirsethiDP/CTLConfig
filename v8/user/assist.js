/* v7/9 · user/assist.js: the assistant: what is most pressing, and answers about the plant a person is in.
   It knows one plant at a time, and only what that plant's set-up and readings hold: the stages, the processes, the equipment
   and the sensors with their limits, what is open and what is due, the steps of each task, the causes and fixes of each issue,
   and who is told when something slips. It reads. It never changes anything: an answer can offer a button that opens a screen,
   and the person acts there.
   In this prototype there is no language model behind it. A question is matched to one of a fixed set of things it can answer
   (the words it listens for are in US_ASK, user-lang.js, in the four languages) and the answer is put together from the plant's
   data. The product would put a language model in the same place, held to the same data and the same rule of reading only.
   window.US_ASSIST = { rank(vm, sit), ask(ix, vm, sit, text, ctx, tr), suggest(vm, sit, ctx) } */
(function () {
  'use strict';
  const W = window; const F = () => W.US_FIND;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const SEVW = { emergency: 100, major: 70, minor: 40, caution: 15 }; const CRW = { A: 15, B: 8, C: 0 };
  const BANDS = ['emergency', 'major', 'minor', 'caution'];
  /* an issue with the Lead ('lead') is still open, so it is not in this list */
  const DONE = ['closed', 'false'];

  /* What needs a person first. sit = { role, issues: [{ x, st }], tasks: [{ t, fin }] }.
     An issue weighs by its severity, then the criticality of where it is, then whether anyone has started and how close the
     next person is to being told. A task weighs by how late it is against its criticality. A Lead is shown what has slipped:
     issues nobody has started and tasks that are late. An issue an Operator handed to the Lead is not the Operator's to do any
     more, so it is not ranked for an Operator. For a Lead it comes first within its own severity, with the reason that it was
     handed over: severity still leads, so an Emergency or a Major that nobody has started outranks a handed-over Minor.
     An issue that another role has started is theirs to carry on, so it drops for everyone else. */
  const HANDED = 34;   /* more than anything else adds within one severity (15 + 10 + 8), and still under an unstarted issue of the next severity (its 25 or 30 more, plus 10) */
  function rank(vm, sit) {
    const lead = sit.role !== 'op'; const out = [];
    arr(sit.issues).forEach(({ x, st }) => {
      if (DONE.includes(st.status)) return;
      if (st.status === 'lead') { if (lead) out.push({ type: 'issue', id: x.id, score: SEVW[x.band] + HANDED, fresh: false, handed: true, left: null, band: x.band }); return; }
      const sv = vm.sev(x.band); const fresh = st.status === 'open';
      const left = sv ? Math.round(sv.start * 60 - x.openedMin) : null;
      let s = SEVW[x.band] + (CRW[x.tier] || 0) + (fresh ? 10 : 4);
      if (fresh && left != null) s += left <= 0 ? 8 : left <= 60 ? 5 : 0;
      if (!fresh && (lead || (st.by || 'op') !== sit.role)) s -= 40;
      out.push({ type: 'issue', id: x.id, score: s, fresh, left, band: x.band });
    });
    /* 24 Dec: a visit is one thing to do and one thing a person is told about, so it is ranked once, however many jobs it holds */
    const seen = {};
    arr(sit.tasks).forEach(({ t, fin }) => {
      if (fin || !t.today) return; const d = t.today; const c = vm.crit(t.tier);
      if (lead && d.state !== 'overdue') return;
      const vk = vm.visitKey ? vm.visitKey(t) : null; if (vk && seen[vk]) { seen[vk].n++; return; }
      const s = d.state === 'overdue' ? 45 + (CRW[t.tier] || 0) + (d.lateH >= c.lead ? 10 : 0) : d.state === 'now' ? 30 + (CRW[t.tier] || 0) / 2 : 5;
      const e = { type: 'task', id: t.id, score: s, state: d.state, lateH: d.lateH || 0, leadAt: c.lead, at: d.at || '', visit: vk, n: 1 }; if (vk) seen[vk] = e; out.push(e);
    });
    return out.sort((a, b) => b.score - a.score);
  }

  /* the words it listens for, made ready for comparing once */
  let KW = null;
  function kw() { if (KW) return KW; KW = {}; const src = W.US_ASK || {}; Object.keys(src).forEach((k) => { KW[k] = arr(src[k]).map((w) => F().norm(w)).filter(Boolean); }); return KW; }

  /* names a question may hold: readings and tasks, in the four languages */
  function names(vm, tr) {
    if (vm._ask) return vm._ask; const f = F(); const LG = ['hi', 'mr', 'ta'];
    const forms = (text) => { const out = [f.norm(text)]; LG.forEach((l) => { const x = tr ? tr(text, l) : null; if (x) out.push(f.norm(x)); }); return out.filter((n) => n.length >= 2); };
    /* every reading the library knows, so a question about one this plant does not have is answered "no sensor reads it here" */
    const known = [...new Set(arr(vm.readingNames).concat(Object.keys(W.READINGS || {})))];
    const rd = []; known.forEach((name) => forms(name).forEach((n) => rd.push([n, name])));
    arr((W.US_ALIAS || {})['@readings']).forEach(([a, name]) => { if (known.includes(name)) rd.push([f.norm(a), name]); });
    const tk = []; arr(vm.tasks).forEach((t) => forms(t.name).forEach((n) => { if (n.length >= 6) tk.push([n, t.id]); }));
    const longest = (a, b) => b[0].length - a[0].length; rd.sort(longest); tk.sort(longest);
    vm._ask = { rd, tk }; return vm._ask;
  }

  function ask(ix, vm, sit, text, ctx, tr) {
    const f = F(); const nq = f.norm(text); const pad = ' ' + nq + ' '; const K = kw();
    const has = (name) => arr(K[name]).some((k) => pad.includes(' ' + k));
    if (!f.enough(text)) return { a: 'unknown' };
    const N = names(vm, tr);
    /* places: what the question names in full. listed: those, and every kind of equipment one of its words names ("pumps") */
    const found = f.mention(ix, text).filter((m) => m.level !== 'plant'); const asPlace = (m) => ({ level: m.level, id: m.id });
    const places = found.filter((m) => !m.loose).map(asPlace); const listed = found.map(asPlace);
    const list = (ps) => ({ a: 'places', places: ps.slice(0, 12), more: Math.max(0, ps.length - 12) });
    const ctxPlace = ctx && (ctx[0] === 'up' || ctx[0] === 'eq') ? { level: ctx[0], id: ctx[1] } : null;
    const place = places.length === 1 ? places[0] : null;
    const at = place || (places.length ? null : ctxPlace);
    const whole = (name) => arr(K[name]).some((k) => pad.includes(' ' + k + ' '));   /* a severity is named by its whole word */
    const band = BANDS.find((b) => whole('sev_' + b)) || null;
    const rdHit = N.rd.find(([n]) => pad.includes(' ' + n + ' ')); const reading = rdHit ? rdHit[1] : null;
    const tkHit = N.tk.find(([n]) => pad.includes(' ' + n + ' ')); const taskId = tkHit ? tkHit[1] : ctx && ctx[0] === 'task' ? ctx[1] : null;
    const open = arr(sit.issues).filter(({ st }) => !DONE.includes(st.status));
    const named = arr(sit.issues).find(({ x }) => { const n = f.norm(x.title); return n.length >= 6 && pad.includes(' ' + n + ' '); });
    const issueId = named ? named.x.id : ctx && ctx[0] === 'issue' ? ctx[1] : null;

    if (has('help')) return { a: 'help' };
    if (has('mean') && (has('crit') || has('sev') || band)) return { a: 'explain', what: has('crit') ? 'criticality' : 'severity' };
    if (has('who')) { const b = band || (issueId ? (arr(sit.issues).find(({ x }) => x.id === issueId) || { x: {} }).x.band : null) || (open[0] ? open.slice().sort((p, q) => SEVW[q.x.band] - SEVW[p.x.band])[0].x.band : 'major'); return { a: 'who', band: b, issueId: band ? null : issueId }; }
    if (has('limit')) return { a: 'limits', reading, place: at, places: at ? null : places.length ? places : null };
    if (has('steps') && taskId) return { a: 'steps', taskId };
    if (has('often') && taskId) return { a: 'often', taskId };
    if (has('why') && issueId) return { a: 'why', issueId };
    if ((has('cause') || has('steps')) && issueId) return { a: 'causes', issueId };
    if (has('report')) return { a: 'report', place: at };
    if (has('late')) return { a: 'late' };
    if (has('brief')) return { a: 'brief' };
    if (has('count') && !has('issue') && !has('task')) return listed.length > 1 ? list(listed) : listed.length === 1 ? { a: 'place', place: listed[0] } : { a: 'count' };
    /* an issue named by its title is the answer, before the reading or the equipment its title happens to hold ("level high", "no blower running") */
    if (named && !has('reading') && !has('task')) return { a: 'why', issueId: named.x.id };
    if (has('reading') || reading) return { a: 'readings', reading, place: at, places: at ? null : places.length ? places : null };
    if (has('issue')) return { a: 'issues', band, place: at };
    if (has('task')) return { a: 'tasks', place: at };
    if (place && listed.length === 1) return { a: 'place', place };
    if (places.length) return list(listed);
    if (tkHit) return { a: 'steps', taskId };
    if (named) return { a: 'why', issueId };
    if (band) return { a: 'issues', band };
    if (listed.length) return listed.length === 1 ? { a: 'place', place: listed[0] } : list(listed);
    return { a: 'unknown' };
  }

  /* questions offered as chips, by where the person is. Each carries its answer, so a tap never depends on wording. */
  function suggest(vm, sit, ctx) {
    const out = []; const c = ctx || ['home'];
    if (c[0] === 'issue') out.push({ k: 'Why did this open?', ans: { a: 'why', issueId: c[1] } }, { k: 'Who is told about it?', ans: { a: 'who', issueId: c[1] } }, { k: 'What could be the cause?', ans: { a: 'causes', issueId: c[1] } });
    if (c[0] === 'task') out.push({ k: 'What are its steps?', ans: { a: 'steps', taskId: c[1] } }, { k: 'How often is it done?', ans: { a: 'often', taskId: c[1] } });
    if (c[0] === 'up' || c[0] === 'eq') { const p = { level: c[0], id: c[1] }; out.push({ k: 'What is open here?', ans: { a: 'issues', place: p } }, { k: 'What is due here?', ans: { a: 'tasks', place: p } }, { k: 'Show its readings', ans: { a: 'readings', place: p } }, { k: 'What are its limits?', ans: { a: 'limits', place: p } }); }
    out.push({ k: 'What is most pressing?', ans: { a: 'brief' } });
    if (c[0] !== 'task') out.push({ k: 'What is due today?', ans: { a: 'tasks' } });
    if (c[0] !== 'issue') out.push({ k: 'Which issues are open?', ans: { a: 'issues' } });
    out.push({ k: 'What is late?', ans: { a: 'late' } }, { k: 'What can you answer?', ans: { a: 'help' } });
    return out.slice(0, 6);
  }

  W.US_ASSIST = { rank, ask, suggest, DONE };
})();
