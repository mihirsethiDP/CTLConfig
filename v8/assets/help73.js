/* v7/3 · help73.js — the helper on every alert, task and library item at a plant: in plain words, what its settings do,
   who is told, and what those people must then do. It is worked out from the same settings the engine reads (the ranges and their
   timing, what each range triggers, the plant's people and how each is reached, the flows), so it changes as they change.
   v8: routine work follows the day. A task's help says the morning message, when the work is late (V7.lateSpanH) and who hears then,
   with the ways set in the User Center (V8TELL.dayRule). Times are written as the User Center writes them (V7SEV.fmt).
   window.V7HELP73 = { alert(key, alertId, {open}) · task(key, taskId, {open}) · proposal(key, p) } → html ('' when there is nothing). */
(function () {
  'use strict';
  const W = window; const UI = W.V7UI; if (!UI) return;
  const V = () => W.V7; const { esc, plural } = UI;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const safe = (fn, fb) => { try { const v = fn(); return v == null ? fb : v; } catch (e) { return fb; } };
  const BANDS = ['caution', 'minor', 'major']; const NAME = { caution: 'Caution', minor: 'Minor', major: 'Major', emergency: 'Major, an emergency' };
  const sev = (b) => (UI.sev ? UI.sev(b) : esc(NAME[b]));
  const enc = encodeURIComponent;
  const ROLE = { l1: 'Operators', l3: 'Leads', l4: 'Senior Leads' };

  /* the plant's people of a role, by name, and how one is reached */
  const peopleOf = (key, role) => arr(safe(() => V().people(key), [])).filter((p) => p.role === role);
  /* how the people of a role are reached: 'channel' is WhatsApp or SMS as each person has it, and the app for a person with no verified phone */
  function byOf(key, role, how) {
    if (how !== 'channel') return how;
    if (key == null) return 'by WhatsApp or SMS, or in the app if they have no verified phone';
    const ps = peopleOf(key, role); const chs = [...new Set(ps.filter((p) => p.reachable).map((p) => p.channel))];
    return [chs.length ? 'by ' + chs.join(' or ') : '', ps.some((p) => !p.reachable) ? 'in the app' : ''].filter(Boolean).join(', or ');
  }
  const noOne = (key, role) => key != null && !peopleOf(key, role).length;
  function who(key, role, how) {
    if (key == null) return `<b>${esc(ROLE[role])}</b> ${esc(byOf(null, role, how))}`;   /* a library type: the roles, at whichever plant has it */
    const ps = peopleOf(key, role);
    if (!ps.length) return `<span class="hp-none">no ${esc(ROLE[role].replace(/s$/, ''))} at this plant</span>`;   /* v8: said shortly; no way of telling follows it */
    const names = ps.length <= 3 ? ps.map((p) => p.name).join(', ') : `${ps.slice(0, 2).map((p) => p.name).join(', ')} and ${ps.length - 2} more`;
    return `<b>${esc(ROLE[role])}</b> (${esc(names)}) ${esc(byOf(key, role, how))}`;
  }
  /* who an issue at this severity reaches on a Live plant (the engine's own rule) */
  function toldFor(key, b) {
    /* v7/11: who is told when it opens is set in the User Center */
    /* 28 Dec: a role may be told several ways at once; each role is one item, with every way it is told */
    if (W.V7UC) { const UC = W.V7UC; const fl = UC.flags(b); const HOWS = { call: 'by phone call', sms: 'by SMS', alarm: 'with a full-screen alarm', app: 'in the app', email: fl.digest ? 'in the morning email' : 'by email' };
      const roles = []; UC.told(b, 'now').forEach((t) => { let g = roles.find((x) => x.role === t.role); if (!g) roles.push(g = { role: t.role, key: t.key, name: t.name, hows: [] }); g.hows.push(t.how); });
      const out = roles.map((g) => { const wa = g.hows.includes('whatsapp'); const rest = g.hows.filter((h) => h !== 'whatsapp' && !(wa && h === 'sms')).map((h) => HOWS[h]);   /* v8: "by WhatsApp or SMS" already says SMS */
        if (['l1', 'l3', 'l4'].includes(g.key)) { if (noOne(key, g.key)) return who(key, g.key, ''); const first = wa ? 'channel' : rest.shift(); return who(key, g.key, first) + (rest.length ? ', ' + rest.map(esc).join(', ') : ''); }
        return `<b>${esc(g.name)}</b> ${[wa ? 'on WhatsApp' : ''].concat(rest).filter(Boolean).map(esc).join(', ')}`; });
      if (fl.hooter) out.push('the plant hooter'); return out.length ? out : ['nobody']; }
    if (b === 'emergency') return [who(key, 'l1', 'by phone call'), who(key, 'l3', 'by phone call'), who(key, 'l4', 'by phone call'), 'a full-screen alarm for each, and the plant hooter'];
    if (b === 'major') return [who(key, 'l1', 'channel'), who(key, 'l3', 'channel'), 'a full-screen alarm for each'];
    if (b === 'minor') return [who(key, 'l1', 'channel'), who(key, 'l3', 'in the app')];
    return [who(key, 'l1', 'in the app and the morning email'), who(key, 'l3', 'in the app and the morning email')];
  }
  /* a length of time, written as the User Center writes it: "8 hours", "1 day", "3 days". A time that is not a whole number of hours is said as "about" */
  const fmtH = (h) => (W.V7SEV && W.V7SEV.fmt ? W.V7SEV.fmt(h) : h >= 48 && h % 24 === 0 ? `${h / 24} days` : h === 24 ? '1 day' : `${h} ${h === 1 ? 'hour' : 'hours'}`);
  const dur = (h) => { h = +h; const r = h >= 48 ? Math.round(h / 24) * 24 : Math.max(1, Math.round(h)); return `${Math.abs(r - h) > 0.01 ? 'about ' : ''}${fmtH(r)}`; };
  const clock = (b, key) => { if (b === 'caution') return 'No deadline: Caution has no clock.'; const t = safe(() => (key != null ? W.V7SEV.plant(key, b) : W.V7SEV.lib(b)), null); return t ? `Start within ${fmtH(t.start)}, fix within ${fmtH(t.fix)}.` : ''; };
  /* v8: "What they must do" is where an alert's times are said, once. A Major line marked Emergency says the Emergency times in words
     ("Marked Emergency: start within 1 hour, fix within 4 hours"), read from the User Center's times for an emergency */
  const lower = (x) => String(x).charAt(0).toLowerCase() + String(x).slice(1);
  const mustLine = (b, marked, key, chip) => (b === 'major' && marked ? `${sev('major')} Marked Emergency: ${esc(lower(clock('emergency', key)))}` : `${chip} ${esc(clock(b, key))}`);
  /* v8: what a plant being set up sends, in the same words on every screen (V7UI.setupLine). A plant that has been Live keeps its Emergencies */
  const setupLine = (key) => (typeof UI.setupLine === 'function' ? UI.setupLine(key) : 'Nothing is sent to anyone until go live.');
  const wasLive = (key) => (typeof UI.wasLive === 'function' ? UI.wasLive(key) : !!safe(() => V().wasLive(key), false));
  /* ── routine work follows the day: who gets it, and who hears once it is late ───────────────────────── */
  const UNIT_H = { hour: 1, day: 24, week: 168, month: 720, year: 8760 };
  /* the hours between two rounds, where they are known: a plant's task carries them; a library task says them, unless it counts run-hours */
  const ivOf = (x) => (!x ? null : x.intervalH ? +x.intervalH : /run-hours/.test(String(x.everyText || x.detail || '')) ? null : x.every && x.every.n && UNIT_H[x.every.unit] ? x.every.n * UNIT_H[x.every.unit] : null);
  const dayHow = (role, slot) => safe(() => W.V8TELL.dayRule()[role][slot], role === 'senior' && slot === 'afternoon' ? 'none' : 'whatsapp');
  const DAYHOW = { whatsapp: 'channel', app: 'in the app', email: 'by email' };
  function dayTold(key, o) {
    const line = !!(o && o.line); const iv = o && o.intervalH; const span = line ? 24 : iv ? safe(() => V().lateSpanH(iv), Math.min(168, Math.max(2, iv * 0.2))) : null;
    const from = line ? 'it was raised' : 'it was due';
    const late = span != null ? `${dur(span)} after ${from}` : 'a fifth of its interval after it was due, and never more than 7 days';
    const twice = span != null ? `${dur(Math.max(2 * span, span + 24))} after ${from}` : 'twice that, and at least a day after the Lead was told';
    /* v8: a role this plant does not have gets a short line of its own, with what then reaches nobody */
    const NONE = { l1: 'nobody gets the day\'s work', l3: 'nobody is told that it is late', l4: 'nobody is told that it is twice late' };
    const missing = (rk) => key != null && !peopleOf(key, rk).length; const noRole = (rk) => `<span class="hp-none">No ${esc(ROLE[rk].replace(/s$/, ''))} at this plant: ${NONE[rk]}.</span>`;
    const row = (role, rk, slot, text, off) => { if (missing(rk)) return noRole(rk); const h = dayHow(role, slot); return h === 'none' ? `<b>${esc(ROLE[rk])}</b>: ${off}` : `${who(key, rk, DAYHOW[h] || 'channel')}: ${text}`; };
    /* the afternoon check is sent its own way (V8TELL.dayRule().operator.afternoon): said only where it differs from the morning's */
    const mh = dayHow('operator', 'morning'); const ah = dayHow('operator', 'afternoon'); const byA = byOf(key, 'l1', DAYHOW[ah] || 'channel');
    const noon = ah === 'none' ? ' The afternoon check is not sent.' : ah === mh ? '' : ` The afternoon check, if it is still left, comes ${esc(byA)}.`;
    const op = missing('l1') ? noRole('l1')
      : mh !== 'none' ? `${who(key, 'l1', DAYHOW[mh] || 'channel')}: in the morning message on the day it is due${ah === mh ? ', and in the afternoon check if it is still left' : ''}.${noon}`
        : ah !== 'none' ? `${who(key, 'l1', DAYHOW[ah] || 'channel')}: only in the afternoon check, if it is still left. The morning message is turned off in the User Center. The work is still on the phone on the day it is due.`
          : `<b>${esc(ROLE.l1)}</b>: not sent. The morning message and the afternoon check are turned off in the User Center. The work is still on the phone on the day it is due.`;
    /* a Lead hears in the next morning message, or the afternoon one too when the process is Critical. A message that is turned off is
       passed over (tell8.js leadAt): with the morning off only late work on a Critical process still reaches a Lead */
    const lm = dayHow('lead', 'morning'); const la = dayHow('lead', 'afternoon');
    const lead = missing('l3') ? noRole('l3')
      : lm !== 'none' ? `${who(key, 'l3', DAYHOW[lm] || 'channel')}: only once it is late, which is ${late}. They are told the next morning${la !== 'none' ? `, or the same afternoon${la !== lm ? ' ' + esc(byOf(key, 'l3', DAYHOW[la] || 'channel')) : ''} when its process is Critical` : ''}.`
        : la !== 'none' ? `<b>${esc(ROLE.l3)}</b>: not told that it is late, unless its process is Critical: then they are told in the afternoon. Their morning message is turned off in the User Center.`
          : `<b>${esc(ROLE.l3)}</b>: not told that it is late. Their message is turned off in the User Center.`;
    return list([
      line ? (missing('l1') ? noRole('l1') : `${who(key, 'l1', 'channel')}: at once, on its own, when the reading raises it. After that it is in the day's work like any other.`) : op,
      lead,
      row('senior', 'l4', 'morning', `only once it is twice late, which is ${twice}. They are told in the morning.`, 'not told that it is twice late. Their message is turned off in the User Center.'),
    ]);
  }
  const list = (xs) => `<ul class="hp-ul">${xs.filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul>`;
  const flowById = (id) => (id ? safe(() => V().flowOf(id), null) : null);
  function stepsLine(f, noun) {
    const st = arr(f && f.steps); if (!st.length) return '';
    const photos = st.filter((s) => s.photo === 'required').length; const reads = st.filter((s) => s.type === 'reading').length;
    const first = st.slice(0, 3).map((s) => esc(String(s.text || '').replace(/[.?]\s*$/, ''))).join('; ');
    return `${plural(st.length, noun)}: ${first}${st.length > 3 ? `; and ${st.length - 3} more` : ''}.${photos ? ` ${plural(photos, 'photo')} required.` : ''}${reads ? ` ${plural(reads, 'reading')} to record.` : ''}`;
  }
  function diagLine(flowId) {
    const f = flowById(flowId);
    if (!f) return 'Say what they found: this alert has no diagnostic flow yet.';
    const causes = [...new Set(arr(f.steps).flatMap((s) => Object.values(s.answers || {}).filter((a) => a && a.t === 'cause').map((a) => a.id)))];
    return `Answer the <a href="#/flows/${esc(enc(f.id))}">${esc(f.name)}</a> questions (${arr(f.steps).length}) until they land on one of ${plural(causes.length, 'root cause')}, do that root cause's fix steps, check the reading is back inside its limits, and close the issue.`;
  }
  const wrap = (title, inner, open, cls) => `<details class="hp${cls ? ' ' + cls : ''}"${open ? ' open' : ''}><summary><span class="hp-q" aria-hidden="true">?</span>${esc(title)}</summary><div class="hp-b">${inner}</div></details>`;
  const part = (k, html) => `<div class="hp-p"><h4>${esc(k)}</h4>${html}</div>`;

  /* ── an alert ──────────────────────────────────────────────────────────────────────────────────────── */
  function alertBody(key, al) {
    const cls = (b) => (b === 'major' && al.emergency ? 'emergency' : b); const sv = (b) => (UI.sev ? UI.sev(b, { emergency: b === 'major' && !!al.emergency }) : sev(b));
    const P = safe(() => V().plant(key), {}); const live = P.state === 'live';
    const fv = (v) => safe(() => V().fmtVal(v, al.unit, al.kind), String(v));
    const set = BANDS.filter((b) => al.bands && al.bands[b] != null);
    const tasks = {}; arr(safe(() => V().lineWork(key, { sensorId: al.sensorId, dir: al.dir }), [])).forEach((w) => { tasks[w.band] = w; });
    const hold = al.hold && al.hold.value != null ? al.hold.value : null; const clear = al.clear && al.clear.value != null ? al.clear.value : null;
    const whenOf = (b) => (al.kind === 'status' ? `reads ${fv(al.bands[b])}` : `${al.dir === 'below' ? 'falls below' : 'rises above'} ${fv(al.bands[b])}`) + ((b === 'major' && al.emergency) || hold === 0 ? ', on the first reading' + (b === 'major' && al.emergency ? ' (it is marked Emergency)' : '') : hold != null ? ` and stays there for ${hold} min` : '');
    const what = !set.length ? '<p class="hp-none">It has no limits yet, so it does nothing.</p>'
      : `<p>It watches <b>${esc(al.sensorName || 'a reading')}</b>${al.eqTag ? ` on <b>${esc(al.eqTag)}</b>` : ''}.</p>` + list(set.map((b) => { const t = tasks[b]; return `${sev(b)} when it ${esc(whenOf(b))}: ${t ? `raises the task <a href="#/p/${esc(enc(key))}/task/${esc(enc(t.id))}">${esc(t.name)}</a> on ${esc(t.eqTag || 'this equipment')}, and opens no issue` : 'opens an issue'}.`; }))
        + (clear != null ? `<p class="hp-s">An issue nobody has started closes by itself once the reading has been back inside its limits for ${clear} min. An issue someone has started closes by itself once the reading has stayed back inside for a day. An Emergency that nobody has started never closes by itself.</p>` : '');   /* v8: as the engine closes them (core7.js), and as the User Center says it */
    let told; let must;
    if (al.state === 'draft' || al.state === 'off') { told = `<p>Nobody: this alert is ${al.state === 'draft' ? 'a draft' : 'Off'}, so it does not watch its reading.</p>`; must = '<p>Nothing, until someone turns it on.</p>'; }
    else if (!live || al.state === 'trial') {
      /* v8: one statement of what a plant being set up sends. An Emergency is the exception at a plant that has been Live, and for an
         alert On trial at a Live plant: the engine still opens an issue for it (core7.js) */
      const emNow = (live || wasLive(key)) && !!al.emergency && set.includes('major') && !tasks.major;
      const first = !live
        ? (emNow ? `<p><b>For now, only the Leads, and only for its Emergency.</b> ${esc(setupLine(key))} This alert is marked Emergency: a reading past its Major line still opens an issue, with no call and no hooter. Its other crossings are kept as trial firings.</p>`
          : `<p><b>Nobody yet.</b> The plant is being set up: each crossing is kept as a trial firing. ${esc(setupLine(key))}</p>`)
        : (emNow ? '<p><b>For now, only for its Emergency.</b> This alert is On trial: each crossing is kept as a trial firing and nothing is sent, except its Emergency, which opens an issue and tells people as it will once the alert is On.</p>'
          : '<p><b>Nobody yet.</b> This alert is On trial: each crossing is kept as a trial firing and nothing is sent.</p>');
      told = `${first}<p class="hp-s">${!live ? 'Once the plant is Live' : 'Once it is On'}:</p>` + list(set.filter((b) => !tasks[b]).map((b) => `${sv(b)} ${toldFor(key, cls(b)).join('; ')}.`));
      must = `<p><b>${emNow ? 'Nothing yet, apart from its Emergency.' : 'Nothing yet.'}</b> ${!live ? 'Once the plant is Live' : 'Once it is On'}:</p>` + list(set.map((b) => (tasks[b] ? `${sev(b)} do the task ${esc(tasks[b].name)}.` : mustLine(b, !!al.emergency, key, sv(b)))).concat(set.some((b) => !tasks[b]) ? [diagLine(al.flowId)] : []));
    } else {
      told = list(set.map((b) => (tasks[b] ? `${sev(b)} ${noOne(key, 'l1') ? `${who(key, 'l1', '')}, so nobody is told of the task` : `${who(key, 'l1', 'channel')}, at once, as a task`}.` : `${sv(b)} ${toldFor(key, cls(b)).join('; ')}.`)));
      must = list(set.map((b) => (tasks[b] ? `${sev(b)} do the task ${esc(tasks[b].name)} and mark it done.` : mustLine(b, !!al.emergency, key, sv(b)))).concat(set.some((b) => !tasks[b]) ? [diagLine(al.flowId)] : []));
    }
    return part('What these settings do', what) + part('Who is told', told) + part('What they must do', must);
  }
  function alert(key, alertId, o) { const al = safe(() => V().alert(key, alertId), null); if (!al) return ''; return wrap('What this alert does, who is told, and what they must do', alertBody(key, al), !!(o && o.open), o && o.cls); }

  /* ── a task ────────────────────────────────────────────────────────────────────────────────────────── */
  function taskBody(key, t) {
    const P = safe(() => V().plant(key), {}); const live = P.state === 'live';
    const where = t.kind === 'group' && arr(t.tags).length > 1 ? `${arr(t.tags).length} pieces of equipment (${esc(arr(t.tags).slice(0, 6).join(', '))}${arr(t.tags).length > 6 ? '…' : ''}), as one task with a line for each` : arr(t.tags).length ? esc(t.tags[0]) : 'the plant as a whole';
    const what = t.kind === 'line'
      ? `<p>It is raised on <b>${where}</b> ${esc(String((t.from || {}).whenText || '').replace(/^When/, 'when'))}. That range opens no issue; the next range out does. Once someone marks it done it waits for the reading to cross again.</p>`
      : `<p>It comes due on <b>${where}</b> ${esc(t.everyText || '')}${t.basis === 'meter' || t.basis === 'either' ? ', counted by the hour meter while the equipment runs' : ''}. The next one is counted ${t.anchor === 'last' ? 'from the day it is done' : 'from its due date, so doing it late does not move the ones after it'}.</p>`;
    const told = (live ? '' : '<p><b>Nobody yet.</b> Tasks start when the plant goes live. Then:</p>') + dayTold(key, { line: t.kind === 'line', intervalH: t.intervalH });
    const f = flowById(t.flowId); const steps = f ? stepsLine(f, 'step') : arr(t.steps).length ? stepsLine({ steps: t.steps }, 'step') : '';
    const must = `<p>${steps ? `Do its ${steps} Tick each one, then mark the task done.` : 'Do the work and mark the task done. It has no written steps yet.'}${f ? ` <a href="#/flows/${esc(enc(f.id))}">Open or edit the steps</a>` : ''}</p>`;
    return part('What these settings do', what) + part('Who is told', told) + part('What they must do', must);
  }
  function task(key, taskId, o) { const t = safe(() => V().task(key, taskId), null); if (!t) return ''; return wrap('What this task does, who is told, and what they must do', taskBody(key, t), !!(o && o.open), o && o.cls); }

  /* ── a library item proposed for this plant (the Library tab) ──────────────────────────────────────── */
  function proposal(key, p) {
    if (!p) return ''; const P = safe(() => V().plant(key), {}); const live = P.state === 'live'; const on = p.eqId === 'plant' ? 'the plant' : p.tag;
    if (p.blockedBy) {
      const why = p.nextPhase ? 'It reads a sensor on a pipe. That sensor takes part in the unit process, so its alert is set there, across the unit process.' : `${esc(p.blockedBy)}.`;
      return wrap('What this would do, and why it can\'t be used yet', part('Why it is not inherited', `<p>${why}</p>`) + part('What that means', `<p>Nothing watches this on ${esc(on)}, and nobody is told. ${p.nextPhase ? '' : 'Add the sensor in the Visualization, read the Visualization again, and it can be accepted here.'}</p>`));
    }
    const acc = p.decided === 'accepted'; const rej = p.decided === 'rejected'; const lead = rej ? `<p><b>Left out at this plant</b>${p.reason ? `: “${esc(p.reason)}”` : ''}. If it were accepted:</p>` : acc ? '' : '<p>If you accept it:</p>';
    if (p.kind === 'alert') {
      const bands = BANDS.filter((b) => new RegExp(NAME[b]).test(p.detail || ''));
      const what = `${lead}<p>It watches <b>${esc(p.reading || p.name)}</b> on <b>${esc(on)}</b> and opens an issue: ${esc(p.detail || '')}. ${live ? 'It runs On trial for 7 days first: crossings are kept as trial firings and nothing is sent.' : `While the plant is being set up it runs On trial: crossings are kept as trial firings. ${esc(setupLine(key))}`}</p>`;
      const told = `<p class="hp-s">Once it is On${live ? '' : ' and the plant is Live'}:</p>` + list(bands.map((b) => `${sev(b)} ${toldFor(key, b).join('; ')}.`));
      const must = list(bands.map((b) => `${sev(b)} ${esc(clock(b, key))}`).concat(['Answer its diagnostic questions to find the root cause, do the fix steps, check the reading, and close the issue.']));
      return wrap('What this would do, who would be told, and what they would do', part('What these settings do', what) + part('Who is told', told) + part('What they must do', must));
    }
    const what = `${lead}<p>The task comes due on <b>${esc(on)}</b>: ${esc(p.detail || '')}. ${live ? 'It starts now.' : 'It starts when the plant goes live, with first due dates spread out.'}</p>`;
    const told = (live ? '' : '<p class="hp-s">Once the plant is Live:</p>') + dayTold(key, { intervalH: ivOf(p) });
    const must = '<p>Do its steps, tick each one, and mark the task done.</p>';
    return wrap('What this would do, who would be told, and what they would do', part('What these settings do', what) + part('Who is told', told) + part('What they must do', must));
  }

  /* ── a library type's alert and task (no plant: roles, not names) ──────────────────────────────────── */
  function typeAlert(lt, x, r, d) {
    const fv = (v) => safe(() => V().fmtVal(v, r.unit, r.kind), String(v)); const bands = (d && d.bands) || {}; const set = BANDS.filter((b) => bands[b] != null);
    const whenOf = (b) => (r.kind === 'status' ? `reads ${fv(bands[b])}` : `${d.dir === 'below' ? 'falls below' : 'rises above'} ${fv(bands[b])}`) + ((b === 'major' && x.emergency) || +x.hold === 0 ? ', on the first reading' + (b === 'major' && x.emergency ? ' (it is marked Emergency)' : '') : x.hold != null ? ` and stays there for ${x.hold} min` : '');
    const what = `<p>At every plant that has a <b>${esc(lt.typeName)}</b> with a <b>${esc(r.name)}</b> reading, and has accepted it:</p>` + (set.length ? list(set.map((b) => `${sev(b)} when it ${esc(whenOf(b))}: opens an issue.`)) : '<p class="hp-none">It has no limits in the library, so it does nothing until a plant sets them.</p>')
      + '<p class="hp-s">A plant that changed a limit keeps its own. A plant can also make a range trigger a task instead.</p>';
    const cls = (b) => (b === 'major' && x.emergency ? 'emergency' : b); const sv = (b) => (UI.sev ? UI.sev(b, { emergency: b === 'major' && !!x.emergency }) : sev(b));
    const told = '<p class="hp-s">On a Live plant. On a new plant nothing is sent.</p>' + list(set.map((b) => `${sv(b)} ${toldFor(null, cls(b)).join('; ')}.`));
    const must = list(set.map((b) => mustLine(b, !!x.emergency, null, sv(b))).concat([diagLine(x.flowId)]));
    return wrap('What this alert does at a plant, who is told, and what they must do', part('What these settings do', what) + part('Who is told', told) + part('What they must do', must));
  }
  function typeTask(lt, x) {
    const shared = ['routine', 'work', 'test'].includes(x.workType);
    const what = `<p>At every plant that has a <b>${esc(lt.typeName)}</b> and has accepted it, the task comes due ${esc(x.everyText || '')}. ${shared ? 'It is one task for the type at the plant, with a line for each piece of equipment.' : 'Each piece of equipment gets its own.'} It starts when the plant goes live.</p>`;
    const told = '<p class="hp-s">On a Live plant. On a new plant nothing is sent.</p>' + dayTold(null, { intervalH: ivOf(x) });
    return wrap('What this task does at a plant, who is told, and what they must do', part('What these settings do', what) + part('Who is told', told) + part('What they must do', '<p>Do its steps, tick each one, and mark the task done.</p>'));
  }
  /* ── a flow ────────────────────────────────────────────────────────────────────────────────────────── */
  function flow(f, used) {
    if (!f) return ''; const st = arr(f.steps); const lines = arr(used && used.lines);
    const usedHtml = lines.length ? list(lines.slice(0, 4).map((x) => esc(x)).concat(lines.length > 4 ? [`and ${lines.length - 4} more`] : [])) : '<p class="hp-none">Nothing starts it yet, so nobody sees it.</p>';
    if (f.kind === 'diagnostic') {
      const ids = [...new Set(st.flatMap((s) => Object.values(s.answers || {}).filter((a) => a && a.t === 'cause').map((a) => a.id)))];
      const what = `<p>It finds the root cause of an issue by asking up to <b>${plural(st.length, 'question')}</b>, one at a time. Each answer leads to the next question or lands on one of <b>${plural(ids.length, 'root cause')}</b>, and a root cause names the fix flow that puts it right.</p>`;
      const told = '<p>Nobody is told by the flow itself. It opens for whoever starts the issue, an Operator or a Lead, on these:</p>' + usedHtml;
      const must = '<p>Check each thing on site and answer. When it lands on a root cause, do that fix flow, check the reading is back inside its limits, and close the issue. If no answer fits, say what was found.</p>';
      return wrap('What this flow does, who uses it, and what they must do', part('What it does', what) + part('Who uses it', told) + part('What they must do', must), true, 'hp-card');
    }
    const fix = f.use === 'fix';
    const what = `<p>It is the steps of ${fix ? 'a fix' : 'a task'}: ${stepsLine(f, 'step') || 'no steps yet.'}</p>`;
    const told = (fix ? '<p>Whoever is fixing the issue, an Operator or a Lead, once the diagnostic flow lands on:</p>' : `<p>${who(null, 'l1', 'on the phone')}, on the day the task is due:</p>`) + usedHtml;
    const must = '<p>Do each step in order and tick it. Take the photo where one is required, and record the reading where one is asked for. Then mark it done.</p>';
    return wrap('What this flow does, who uses it, and what they must do', part('What it does', what) + part('Who uses it', told) + part('What they must do', must), true, 'hp-card');
  }

  W.V7HELP73 = { alert, task, proposal, typeAlert, typeTask, flow };
}());
