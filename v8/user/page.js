/* v8 · user/page.js: the page around the phone: the live phone, the message that brings a person to each screen, where each
   screen is set in the console, and every screen at a glance. */
(function () {
  'use strict';
  const W = window; const U = W.USER; const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CON = '../prototype.html#'; const plural = (n, a, b) => `${n} ${n === 1 ? a : b || a + 's'}`;
  const link = (label, route) => `<a href="${CON}${route}">${esc(label)}</a>`;
  const followers = [];

  /* where in the console the screen the live phone shows is set */
  function drives(I) {
    const r = I.route(); const P = '/p/' + I.S.plant; const role = I.S.role; const home = r[0] === 'home' ? (role === 'client' ? 'client' : role !== 'op' ? 'lead' : 'home') : r[0];
    const D = {
      home: ['An Operator\'s day', [['Today\'s work: the tasks the plant accepted, put together as visits', 'Tasks', P + '/tasks'], ['What is open: the alerts the plant accepted', 'Alerts & Tasks', P + '/library'], ['The morning message and the afternoon check', 'User Center', '/users?view=day'], ['Readings picked for the role', 'Readings', P + '/readings']]],
      lead: ['What a Lead is told, and when', [['Late work: a fifth of the interval after it was due, in the next morning\'s message, or the same afternoon for a Critical process', 'User Center', '/users?view=day'], ['An issue nobody has started: times and who is told, by severity', 'User Center', '/users'], ['What this plant\'s people were actually sent', 'Messages', P + '/messages']]],
      client: ['What a client sees', [['Who a client is, and what they are told about', 'User Center', '/users'], ['The readings picked for them', 'Readings', P + '/readings']]],
      plant: ['The plant, as a person walks it', [['The stages, the processes in each (the console calls them unit processes) and their equipment', 'Structure', P + '/structure'], ['The plant\'s own names', 'Equipment', P + '/equipment']]],
      up: ['One process', [['Its equipment and the readings that take part in it', 'Structure', P + '/structure'], ['The readings and their limits', 'Readings', P + '/readings']]],
      eq: ['One piece of equipment', [['The process it is part of, or every process it takes part in', 'Structure', P + '/structure'], ['The tasks and alerts accepted for it', 'Alerts & Tasks', P + '/library']]],
      search: ['Search', [['Finds the open issues by their title, and the stages, the processes and the equipment as the console placed them', 'Structure', P + '/structure'], ['Names in Hindi, Marathi and Tamil come from the operator text kept per language', 'Languages', '/languages']]],
      tasks: ['Tasks', [['Each line is a task the plant accepted, and jobs in one place that come round together are one visit', 'Tasks', P + '/tasks'], ['Late: not done a fifth of its interval after it was due, never more than 7 days', 'User Center', '/users?view=day']]],
      task: ['A task and its flow', [['The steps are the flow linked to the task in the library', 'Flows', '/flows'], ['The words in other languages are kept with the flow', 'Languages', '/languages']]],
      issues: ['Issues', [['An issue opens when an accepted alert fires: a reading past a limit, or several readings together', 'Alerts & Tasks', P + '/library'], ['Its severity is the limit that was crossed; Emergency is a mark on an alert', 'Readings', P + '/readings']]],
      issue: ['An issue, its cause and its fix', [['What fired: the limits and the hold time set on the reading', 'Readings', P + '/readings'], ['Who is told at each moment, and how', 'User Center', '/users'], ['The questions that find the cause, and the fix flow each cause opens', 'Flows', '/flows?kind=diagnostic'], ['The causes themselves', 'Root causes', '/library?lib=causes']]],
      alarm: ['The alarm', [['Which severities raise the full-screen alarm, and for whom', 'User Center', '/users'], ['Which alerts are marked Emergency', 'Readings', P + '/readings']]],
      report: ['Report a problem', [['The known problems listed for the equipment\'s type', 'Library', '/library']]],
      ask: ['The assistant', [['It reads what the console set up for this plant, and nothing else', 'Structure', P + '/structure'], ['Who is told and when', 'User Center', '/users']]],
      lang: ['Language', [['The four languages of the operator\'s text, each a draft until someone marks it read', 'Languages', '/languages']]],
    };
    const d = D[home] || D.home;
    return `<h3>${esc(d[0])}</h3><ul>${d[1].map((x) => `<li>${esc(x[0])}. <span class="pg-where">Set in ${link(x[1], x[2])}</span></li>`).join('')}</ul>` + (I.S.sheet === 'plants' ? '<p class="pg-drv-n">The list of plants is the person\'s assignment. It is kept with their roles, not in this console.</p>' : '');
  }
  /* v8: the message that brings a person to the screen the phone shows, by the way the User Center's table reaches that role.
     Its two replies do what the phone's buttons do */
  function msgHtml(I) {
    const M = W.V8MSG; const UC = W.V7UC; if (!M) return ''; const r = I.route(); const vm = I.vm(); const lang = I.lang(); const role = I.S.role; const plant = vm.plant.name; const by = I.S.by[I.S.plant] || {};
    const note = (t) => `<p class="pg-ctl-n">${esc(t)}</p>`; const RID = { op: 'operator', lead: 'lead', senior: 'senior', client: 'client' }; const RNAME = { op: 'An Operator', lead: 'A Lead', senior: 'A Senior Lead', client: 'A Client viewer' };
    const plain = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); const nameOf = (id, tag, fallback) => { const e = id ? vm.eqById(id) : null; const n = e && e.name && e.name !== e.typeName ? e.name : fallback || ''; return `${tag}${n && plain(n) !== plain(tag) ? ` (${n})` : ''}`; };
    const SEVW = { emergency: 'an Emergency', major: 'a Major', minor: 'a Minor', caution: 'a Caution' };
    /* a name as the phone screen says it: the screens' own words first, then the console's table */
    const trn = (t, L) => { if (!L || L === 'en') return t; try { return (W.USER && W.USER.word && W.USER.word(t, L)) || W.V7LANG.t(t, L) || t; } catch (e) { return t; } };
    /* a word as the phone screen says it in that language, or as it is written where the phone holds no translation */
    const asPhone = (t, L) => { if (!L || L === 'en') return t; try { return (U.word && U.word(String(t), L)) || t; } catch (e) { return t; } };
    /* the first person of a role at this plant, for a message that names who asked. The plant's people are the console's */
    const person = (key, label) => { try { const p = (W.V7.people(I.S.plant) || []).find((y) => y.role === key || y.roleLabel === label); return p && p.name ? p.name : null; } catch (e) { return null; } };
    if (r[0] === 'issue' || r[0] === 'alarm') {
      const x = vm.issues.concat(by.added || []).find((y) => y.id === r[1]); if (!x) return ''; const st = (by.ir || {})[x.id] || { status: 'open' };
      /* an issue an Operator handed over, or asked help on, brings the Lead here with the help message. A Lead's own call for help
         brings the Senior Lead. It is sent at once, whatever the table says of the moment the issue opened */
      const helpers = Array.isArray(st.helpBy) && st.helpBy.length ? st.helpBy : st.help ? ['op'] : []; const done = ['closed', 'false'].includes(st.status);
      const asker = r[0] !== 'issue' || done ? null : role === 'lead' && (st.status === 'lead' || helpers.includes('op')) ? 'op' : role === 'senior' && helpers.includes('lead') ? 'lead' : null;
      if (asker) { const who = (asker === 'op' ? person('l1', 'Operator') : person('l3', 'Lead')) || (lang === 'en' ? (asker === 'op' ? 'The Operator' : 'The Lead') : asPhone(asker === 'op' ? 'Operator' : 'Lead', lang)); const acts = st.status === 'open' ? { ack: 'data-us="ack"' } : null;
        const helpB = M.bubble('ctl_issue_help', { plant, who, title: trn(x.title, lang), place: nameOf(x.eqId, x.tag, x.eqName), severity: M.sev ? M.sev(x.band, lang) : x.band }, lang, { acts });
        if (helpB) return helpB + note(`Sent at once when someone asks for help or hands an issue over.${acts ? ' Its reply does what the button on the phone does: try it.' : ''}`); }   /* with no such message in the catalogue, the panel shows what the table gives */
      /* only the person who reported a problem gets no message about it. Every other role is told as the table says */
      if (x.src === 'reported' && x.mine && (x.reportedBy || 'op') === role) return note('The person who reports a problem gets no message about it. The others are told as the table says.');
      const cell = UC ? UC.rule(x.band)[RID[role]].now : 'whatsapp'; const ways = cell === 'none' ? [] : String(cell).split('+'); const said = UC ? UC.cellText(cell) : 'WhatsApp';
      if (!ways.length) return note(`${RNAME[role]} is not told when ${SEVW[x.band]} opens.${role === 'client' && x.band !== 'emergency' ? ' They get an email if it is overdue.' : ''}`);
      const sv = vm.sev(x.band); const status = x.kindR === 'status'; const openedAt = (() => { try { return W.V7.now() - (+x.openedMin || 0) * 60000; } catch (e) { return null; } })(); const at = (L) => (openedAt != null && M.when ? M.when(openedAt, L) : vm.clock);
      /* the reading is named as the phone screen names it in that language. A value that already carries the name ("pH 3.7") is not given it again */
      const val = vm.fmtVal(x.val, x.unit, x.kindR); const rname = (L) => (String(val).toLowerCase().indexOf(String(x.reading).toLowerCase() + ' ') === 0 ? '' : asPhone(x.reading, L));
      /* several readings together: what was read, in words from the alert's own parts, where the phone can say it in that language */
      const across = (L) => { const s = U.said ? U.said(x, L) : null; return s && s.length ? s.join('. ') : M.say('several', L); };
      const reporter = x.src === 'reported' && x.mine ? person({ op: 'l1', lead: 'l3', senior: 'l4' }[x.reportedBy || 'op'], '') : null;
      const reading = (L) => (x.src === 'limit' || x.src === 'calc' ? (status ? M.say('reading_state', L, { name: rname(L), value: val }) : M.say('reading', L, { name: rname(L), value: val, limit: vm.fmtVal(x.limit, x.unit, x.kindR) })) : x.src === 'across' ? across(L) : (reporter && M.say('reported_by', L, { who: reporter })) || M.say('reported', L));
      const vars = (L) => ({ plant, title: trn(x.title, L), place: nameOf(x.eqId, x.tag, x.eqName), reading: reading(L), start: sv ? M.dur(sv.start, L) : '', fix: sv ? M.dur(sv.fix, L) : '', time: at(L), since: at(L), opened: at('en'), severity: M.sev(x.band, L), clock: sv ? M.say('clock', 'en', { start: M.dur(sv.start, 'en'), fix: M.dur(sv.fix, 'en') }) : M.say('no_clock', 'en'), link: '(link)' });
      const phone = ways.includes('whatsapp') || ways.includes('sms'); const id = phone ? M.forIssue('now', x.band, ways.includes('whatsapp') ? 'WhatsApp' : 'SMS', RID[role]) : ways.includes('email') ? (x.band === 'caution' && UC && UC.flags('caution').digest ? null : 'ctl_email_issue_opened') : null;
      const how = `${RNAME[role]} is told of ${SEVW[x.band]} this way: ${said}.`;
      if (!id) return note(x.band === 'caution' ? `${how} The email comes in one list each morning, not on its own.` : `${how} No message goes to their phone.`);
      /* a Senior Lead has nobody above to ask, so "I need help" is not a live reply for one */
      const acts = phone && st.status === 'open' && role !== 'client' ? (role === 'senior' ? { ack: 'data-us="ack"' } : { ack: 'data-us="ack"', help: 'data-us="help"' }) : null; const email = id === 'ctl_email_issue_opened';
      return M.bubble(id, vars(email ? 'en' : lang), email ? 'en' : lang, { acts, way: !ways.includes('whatsapp') && ways.includes('sms') ? 'sms' : null }) + note(`${how}${!acts ? '' : acts.help ? ' The two replies do what the buttons on the phone do: try them.' : ' The reply "I am on it" does what the button on the phone does: try it.'}`);
    }
    if (r[0] === 'home' || r[0] === 'tasks' || r[0] === 'task') {
      if (role === 'client') return note('A client gets no message about routine work.');
      /* the engine's rule, followed here: "Places with work due" counts the places of today's lines that are not late, the work due from
         this morning on. "Left from before" counts the places of the late lines, the work that fell due before this morning's message
         and is still not done. A place is counted once, and one with work due today is not counted again as left, so the two never
         overlap. A place is a process, equipment that is in none, or the whole plant */
      const isLate = (t) => t.today.state === 'overdue'; const late = vm.today.filter(isLate); const due = vm.today.filter((t) => !isLate(t));
      const open = vm.issues.filter((x) => !['closed', 'false'].includes(((by.ir || {})[x.id] || { status: 'open' }).status)).length;
      const upOf = (t) => { const uid = vm.visitUp ? vm.visitUp(t) : null; return uid ? vm.upOf(uid) : null; };
      const placeKey = (t) => (t.plantLevel ? '@plant' : upOf(t) ? 'u:' + upOf(t).id : 't:' + (t.tags[0] || t.id)); const places = (ts) => [...new Set(ts.map(placeKey))];
      const pDue = places(due); const pLeft = places(late).filter((k) => !pDue.includes(k));
      /* a place is named as the engine names it: the process a visit is drawn around, else the tags of its equipment, else the whole plant */
      const placeOf = (t) => { if (!t) return M.say('open_issues', lang); if (t.plantLevel) return M.say('the_plant', lang); const u = upOf(t); return u ? nameOf(u.id, u.tag, u.name) : t.tags.slice(0, 2).join(', ') || nameOf(t.eqIds[0], t.tags[0]); };
      /* "Start with" names the place on the most critical process among them, the one waiting longest first within one criticality */
      const tierOf = (t) => { const k = vm.visitKey ? vm.visitKey(t) : null; return (vm.visitTier ? vm.visitTier(k ? vm.today.filter((y) => vm.visitKey(y) === k) : [t]) : t.tier) || 'B'; };
      const hm = (s) => { const k = /^(\d+):(\d+)$/.exec(String(s || '')); return k ? +k[1] * 60 + +k[2] : 0; };
      const dueIn = (t) => (isLate(t) ? -(+t.today.lateH || 0) * 60 : t.today.state === 'now' ? 0 : ((hm(t.today.at) - hm(vm.clock)) + 1440) % 1440);
      const order = (ts) => ts.slice().sort((a, b) => (tierOf(a) < tierOf(b) ? -1 : tierOf(a) > tierOf(b) ? 1 : dueIn(a) - dueIn(b)));
      if (role === 'op') return M.bubble('ctl_day_morning', { plant, n_today: pDue.length, n_left: pLeft.length, n_issues: open, first: placeOf(order(vm.today)[0]) }, lang) + note('On WhatsApp, once each morning. One more in the afternoon only if work due today is left. Nothing else reminds.');
      const dueDay = (t) => { try { const ms = W.V7.now() - (t.today.lateH || 24) * 3600000; return M.when ? M.when(ms, lang, true) : W.V7.fmtDay(ms); } catch (e) { return ''; } };
      /* the Lead's message names the places that became late, the most critical first: up to two by name, then how many more */
      const named = []; order(late).forEach((t) => { const p = placeOf(t); if (!named.includes(p)) named.push(p); });
      const addedSaid = named.length > 2 ? (M.say('and_more', lang, { list: named.slice(0, 2).join(', '), n: named.length - 2 }) || `${named.slice(0, 2).join(', ')} and ${named.length - 2} more`) : named.join(', ');
      /* late work reaches a Lead the next morning, or the same afternoon when the visit's process is Critical */
      if (role === 'lead') return late.length ? M.bubble('ctl_work_late', { plant, n_late: places(late).length, first: addedSaid, due: dueDay(order(late)[0]) }, lang) + note(tierOf(order(late)[0]) === 'A' ? 'On WhatsApp, the same afternoon a place on a Critical process became late. Told once for each place.' : 'On WhatsApp, in the morning after a place became late. Told once for each place.') : note('Nothing is late, so a Lead got no message about routine work this morning.');
      return note('Nothing is twice late, so a Senior Lead got no message about routine work this morning.');
    }
    return note('No message leads to this screen: the person opened it themselves.');
  }
  /* what this page is showing, said plainly, for the plant the live phone is in */
  function stateHtml(VM) {
    const c = VM.counts; const live = VM.plant.state === 'live';
    return `<p><b>${esc(VM.plant.name)} is ${live ? 'Live' : 'still being set up'} in the console.</b> ${live ? 'These screens are drawn from its accepted set-up.' : 'Nothing is sent to anyone until go live, so these screens show what its people will get on the day it goes live.'} `
      + (c.tasksAccepted ? `The task lists use the ${plural(c.tasksAccepted, 'task line')} accepted so far, out of ${c.tasks} the library drafts.` : `No task is accepted yet, so the task lists use all ${plural(c.tasks, 'task line')} the library drafts for the plant.`)
      + ` The issues are made from its alerts: ${c.alerts} on a reading${c.alertsAccepted ? ` (${c.alertsAccepted} accepted)` : ''} and ${c.across} across readings${c.acrossApplied ? ` (${c.acrossApplied} applied)` : ''}. Accept or leave out lines in the console and this page follows.`
      + `</p><p><b>Sample values.</b> Due times, the reading that fires, how long ago an issue opened and who is on it are made up for the walk-through: this page runs no clock and no sensors. Everything else is read from the set-up: the stages, the processes, the equipment, the tasks and their steps, the limits, who is told and when, the questions that find a cause, and the fix flows.</p>`;
  }

  function start() {
    const root = $('#us-root');
    if (!W.V7 || !U || !W.US_FIND || !W.US_ASSIST) { root.innerHTML = '<p class="pg-fail">The console\'s data did not load, so there is nothing to show. Open this page from the same site as the prototype.</p>'; return; }
    try { W.V7.boot(); } catch (e) { /* the set-up it has is used */ }
    const VM = U.vm = U.vmOf(U.DEFAULT);
    if (!VM.ok || !VM.ups || !VM.ups.length) { root.innerHTML = '<p class="pg-fail">The plant has not been read into the console yet, so there is nothing to show. Open the prototype, read the plant in, and come back.</p>'; return; }
    const PR = U.presets(VM); const all = U.plants().map((p) => p.key);
    const several = (cur) => [cur].concat(all.filter((k) => k !== cur));
    const cfg = { role: 'op', many: false };

    /* the live phone */
    const liveEl = $('#us-live'); const drv = $('#us-drives'); const stEl = $('#us-state'); let shown = null;
    const sync = (inst) => {
      drv.innerHTML = drives(inst);
      { const mEl = $('#us-msg'); if (mEl) mEl.innerHTML = msgHtml(inst); const ms = $('#us-miss'); if (ms) { ms.hidden = !inst.miss; ms.textContent = inst.miss ? 'Some names on this screen are not translated yet and show in English.' : ''; } }
      document.querySelectorAll('[data-role]').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-role') === inst.S.role)));
      const many = inst.S.access.length > 1;
      document.querySelectorAll('[data-many]').forEach((b) => { b.setAttribute('aria-pressed', String((b.getAttribute('data-many') === '1') === many)); b.disabled = inst.S.role === 'senior' && b.getAttribute('data-many') === '0'; });
      if (shown !== inst.S.plant) { shown = inst.S.plant; stEl.innerHTML = stateHtml(inst.vm()); }
    };
    const I = U.mount(liveEl, PR.today(), { onDraw: sync, onLang: syncLang, still: false });
    function syncLang() { const sel = $('#us-lang'); if (sel) sel.value = U.globalLang(); followers.forEach((f) => { if (!f.S.lang) f.draw({ keep: true }); }); }
    const sel = $('#us-lang'); sel.innerHTML = U.LANGS.map((l) => `<option value="${l.id}">${esc(l.own)}${l.own === l.name ? '' : ' · ' + esc(l.name)}</option>`).join(''); sel.value = U.globalLang();
    sel.addEventListener('change', () => { try { W.V7LANG.set(sel.value); } catch (e) { /* stays as it was */ } I.draw({ keep: true }); syncLang(); });
    /* who is signed in, and how many plants they are assigned to: kept while the reviewer jumps around */
    const dress = (s, k) => {
      if (cfg.role === 'client' && s.role === 'op') cfg.role = 'op';   /* a client has no tasks and no fixes to jump to */
      if (k === 'onePlant') { cfg.many = false; if (cfg.role === 'senior') cfg.role = 'lead'; }
      if (s.role !== 'op') cfg.role = s.role; else s.role = cfg.role;
      if (s.access.length > 1) cfg.many = true; else if (cfg.many || cfg.role === 'senior') s.access = several(s.plant);
      if (cfg.role === 'senior') cfg.many = true;
      /* a jump puts the signed-in person at that screen, so an issue the screen shows as started is one they started */
      const ps = s.by[s.plant]; if (ps && ps.ir && s.role !== 'client') Object.keys(ps.ir).forEach((id) => { const q = ps.ir[id]; if (['started', 'fixing', 'verify'].includes(q.status) && !q.by) q.by = s.role; });
      return s;
    };
    document.addEventListener('click', (ev) => {
      /* a reply on the message does what the phone's own button does */
      const rb = ev.target.closest('#us-msg [data-us]'); if (rb) { const r0 = I.route(); const k = rb.getAttribute('data-us'); if (r0[0] === 'alarm') I.act(k === 'ack' ? 'alarm-ack' : 'alarm-help', { id: r0[1] }); else if (r0[0] === 'issue') I.act(k === 'ack' ? 'i-start' : 'i-help'); return; }
      const b = ev.target.closest('[data-role], [data-many], [data-jump], [data-reset]'); if (!b || b.disabled) return;
      if (b.hasAttribute('data-role')) { cfg.role = b.getAttribute('data-role'); if (cfg.role === 'senior') cfg.many = true; I.S.role = cfg.role; if (cfg.many && I.S.access.length < 2) I.S.access = several(I.S.plant); if (cfg.role === 'client') I.S.stack = [['home']]; I.draw(); return; }
      if (b.hasAttribute('data-many')) { cfg.many = b.getAttribute('data-many') === '1'; I.S.access = cfg.many ? several(I.S.plant) : [I.S.plant]; if (!cfg.many) I.S.sheet = null; I.draw(); return; }
      if (b.hasAttribute('data-reset')) { cfg.role = 'op'; cfg.many = false; I.set(PR.today()); return; }
      const k = b.getAttribute('data-jump'); if (PR[k]) { I.set(dress(PR[k](), k)); if (b.closest('.pg-group')) $('#live').scrollIntoView({ block: 'start' }); }
    });

    /* every screen at a glance: each frame is the same app, started at one state */
    const fr = (cap, key, lang) => ({ cap, key, lang });
    const G = [
      ['s-today', '1 · Today', 'What an Operator opens the app to. One thing first, with the reason and one button. Then today\'s work, the open issues, and the readings picked for them. The plant itself is one row away.', 'today',
        [fr('Overview', 'today'), fr('The plant, by stage', 'plant'), fr('Only what needs attention', 'homeAtt'), fr('A process', 'up'), fr('A piece of equipment', 'eq')]],
      ['s-alarm', '2 · The alarm', 'A Major or an Emergency takes the whole screen, for the roles the User Center gives the alarm to. For anyone else the issue opens. Two answers: I am on it, which starts the issue in that person\'s name, and I need help, which tells the next people at once. The same two answers are the reply buttons on the WhatsApp message.', 'alarm',
        [fr('The alarm', 'alarm'), fr('After "I need help"', 'issueHelp')]],
      ['s-issue', '3 · An issue', 'What happened, where, one pill, and the buttons. Who knows and what happens next is one tap below for an Operator, and open for a Lead.', 'issueOpen',
        [fr('Issues, worst first', 'issues'), fr('An issue: the action comes first', 'issueOpen'), fr('"Not a real problem" asks why', 'issueWhy'), fr('Opened by a calculated value', 'calcIssue'), fr('Equipment that serves several processes', 'sharedIssue')]],
      ['s-cause', '4 · Find the cause', 'Starting an issue asks the library\'s own questions, one at a time, and lands on the cause and its fix. Where the library holds no real questions, the list of causes opens at once. "None of these" asks what was found and hands the issue to the Lead.', 'issueCauses',
        [fr('One question at a time', 'issueCauses'), fr('Or pick the cause', 'issueList'), fr('"None of these": say what was found', 'issueHand'), fr('With the Lead', 'issueWithLead')]],
      ['s-fix', '5 · The fix', 'The cause opens its fix flow: one step at a time. A fix step can be a task of its own. The last step checks it worked, then the issue closes.', 'fixStep',
        [fr('First fix step', 'fixStep'), fr('A reading or a photo inside the fix', 'fixReading'), fr('A fix step that is a task of its own', 'fixLink'), fr('Check it worked', 'verify'), fr('Closed', 'closed')]],
      ['s-walk', '5b · A video on a fix step, if wanted', 'Where real footage of a step\'s job was found, the step carries one button. Tapped, the video plays under the step, from YouTube. It is only something to refer to: nothing waits on it.', 'vidOn',
        [fr('A fix step: one more button', 'vidOff'), fr('Tapped: the video is under the step', 'vidOn'), fr('A Hindi speaker gets the Hindi video', 'vidHi'), fr('Tamil: none found for this job yet', 'vidTa')]],
      ['s-task', '6 · A task and its flow', 'Today\'s work is one list, late first. Jobs in one place that come round together are one visit. Opening a job shows its steps; Start walks them one at a time.', 'taskStart',
        [fr('Tasks today', 'tasks'), fr('Before starting', 'taskStart'), fr('An instruction', 'taskStep'), fr('A wait, or a yes or no check', 'taskWait'), fr('A reading to enter', 'taskReading'), fr('A photo', 'taskPhoto'), fr('Done', 'taskDone')]],
      ['s-sign', '6b · Lead sign-off', 'A step of a task, or the whole task, can need the Lead\'s sign-off. The task then pauses for the Operator and sits in the Lead\'s list. Signed off, the Operator carries on from the next step; sent back, that step is done again. A task that needs it whole is done only once the Lead has signed.', 'signWait',
        [fr('The step that needs it', 'signStep'), fr('Paused: waiting for the Lead', 'signWait'), fr('In the Operator\'s list', 'signList'), fr('The Lead\'s home', 'signLead'), fr('The Lead: sign off or send back', 'signLeadOpen'), fr('Signed off: the Operator carries on', 'signOn'), fr('Sent back: the step again', 'signBack')]],
      ['s-lead', '7 · What a Lead sees', 'What an Operator handed to them or asked help on, and what is past its time: work that is late and issues nobody has started. Then what is open. The first card goes by severity, and a handed-over issue comes first within its own severity. How it got there is one tap away.', 'lead',
        [fr('A Lead', 'lead'), fr('Handed to the Lead', 'leadHanded'), fr('"Not a real problem" on a Major: the Lead confirms', 'leadConfirm'), fr('The Operator asked for help', 'leadHelp'), fr('A Lead, with readings picked', 'homeRdLead'), fr('A Senior Lead: the plants first', 'plantsWide')]],
      ['s-client', '8 · What a client sees', 'How the plant stands, and nothing to do: how many issues are open, how many are being worked on and how many are not started, counted from the rows under it. No tasks, no Report, no buttons on an issue.', 'client',
        [fr('A client', 'client')]],
      ['s-plants', '9 · Several plants', 'A person assigned to one plant sees its name and nothing to choose. With more than one, the name is a button that opens the list.', 'plants',
        [fr('One plant: the name, no selector', 'onePlant'), fr('Several plants: the name is a button', 'manyHome'), fr('The list of plants', 'plants'), fr('After choosing another plant', 'otherPlant')]],
      ['s-find', '10 · Find it', 'Search looks through the open issues, the stages, the processes and the equipment of the plant, from two characters, in any of the four languages. Issues come first. Reporting a problem picks the place from the same list.', 'search',
        [fr('Two or more characters: results by level', 'search'), fr('Typed in Hindi', 'searchHi'), fr('Nothing matches', 'searchNone'), fr('Report a problem', 'report'), fr('Report: something else', 'reportOther')]],
      ['s-ask', '11 · Ask', 'One row on Overview. It answers questions about the plant the person is in, reads only, and says where each answer came from.', 'ask',
        [fr('It opens on what is most pressing', 'ask'), fr('Limits on a reading', 'askLimits'), fr('Who is told', 'askWho'), fr('Asked in Hindi', 'askHi'), fr('Something it does not know', 'askUnknown')]],
      ['s-lang', '12 · Language', 'Every screen can be read in English, Hindi, Marathi or Tamil. Names and steps from the set-up are translated where a translation is held.', 'lang',
        [fr('English', 'issueOpen', 'en'), fr('Hindi', 'issueOpen', 'hi'), fr('Marathi', 'issueOpen', 'mr'), fr('Tamil', 'issueOpen', 'ta'), fr('Overview in Hindi', 'today', 'hi'), fr('Choosing the language', 'lang')]],
    ];
    $('#us-gallery').innerHTML = G.map(([id, title, lede, jump, frames]) => { const fs = frames.filter((f) => PR[f.key]);
      return `<section class="pg-group" id="${id}"><header><h2>${esc(title)}</h2><p>${esc(lede)}</p><button type="button" class="pg-btn" data-jump="${jump}">Show it in the live phone ↑</button></header><div class="pg-frames">${fs.map((f, i) => `<figure class="pg-fr"><figcaption>${esc(f.cap)}</figcaption><div class="us-ph"><div class="us-app" data-g="${id}:${i}"></div></div></figure>`).join('')}</div></section>`; }).join('');
    G.forEach(([id, , , , frames]) => frames.filter((f) => PR[f.key]).forEach((f, i) => { const el = document.querySelector(`[data-g="${id}:${i}"]`); const s = PR[f.key](); if (f.lang) s.lang = f.lang; const inst = U.mount(el, s, { fixedLang: !!(f.lang || s.lang) }); followers.push(inst); }));
    document.querySelectorAll('[data-jump]').forEach((b) => { if (!PR[b.getAttribute('data-jump')]) b.hidden = true; });
    /* which fix steps have a video: the jobs and their videos, then any fix flow of the library, step by step */
    const K = W.US_WATCH; const jobsEl = $('#wt-jobs'); const pick = $('#wt-pick');
    if (K && jobsEl && pick) {
      const lib = W.CTL.S.lib; const J = (W.US_VIDEOS || { jobs: {} }).jobs; const cov = K.coverage(lib); const fx = lib.flows.filter((f) => K.isFix(f, lib.causes)); const nm = (f) => String(f.name).replace(/^Fix:\s*/i, '');
      const all = Object.keys(J).reduce((a, k) => a.concat(J[k].v), []); const n = (l) => all.filter((v) => v.lang === l).length;
      $('#wt-sum').innerHTML = `<b>${cov.stepsWith} of ${cov.steps}</b> fix steps, in <b>${cov.fixesWith} of ${cov.fixes}</b> fixes, show a video. The rest have no button: most of them change a setting or a dose, and no real footage of that work was found. <b>${Object.keys(J).length}</b> kinds of job, <b>${all.length}</b> videos: ${n('hi')} spoken in Hindi, ${n('en')} in English, ${n('ta')} in Tamil, ${n('mr')} in Marathi, ${n('')} with no speech or none that could be told. Found on ${esc((W.US_VIDEOS || {}).found || '')}.`;
      const keys = Object.keys(J).sort((a, b) => (cov.by[b] || []).length - (cov.by[a] || []).length || J[a].name.localeCompare(J[b].name));
      jobsEl.innerHTML = `<table><thead><tr><th>Job</th><th>Videos</th><th>Shown on</th></tr></thead><tbody>${keys.map((k) => { const hits = cov.by[k] || []; const flows = new Set(hits.map((h) => h.flow)).size;
        return `<tr><td><b>${esc(J[k].name)}</b></td><td><div class="wt-vs">${J[k].v.map((v) => `<div class="wt-v">${K.frame(v)}<span>${K.time(v.s)} · ${K.spoken(v)}</span><span class="wt-by">${esc(v.by)}</span></div>`).join('')}</div></td><td>${plural(hits.length, 'step')}<br><span class="pg-dim">in ${plural(flows, 'fix', 'fixes')}</span></td></tr>`; }).join('')}</tbody></table>`;
      const count = (f) => f.steps.filter((q, i) => K.jobOf(f, i)).length; const withV = fx.filter((f) => count(f)); const none = fx.filter((f) => !count(f));
      const opt = (f) => `<option value="${esc(f.id)}">${esc(nm(f).length > 80 ? nm(f).slice(0, 78) + '…' : nm(f))} · ${count(f)}/${f.steps.length}</option>`;
      pick.innerHTML = `<optgroup label="With a video on at least one step · ${withV.length}">${withV.map(opt).join('')}</optgroup><optgroup label="No video · ${none.length}">${none.map(opt).join('')}</optgroup>`;
      const wanted = () => decodeURIComponent((location.hash.match(/watch=([^&]+)/) || [])[1] || '');
      let cur = fx.find((f) => f.id === wanted()) || fx.find((f) => f.id === 'f_blower') || withV[0] || fx[0];
      const show = (f) => { cur = f; pick.value = f.id; const c = count(f);
        $('#wt-about').textContent = `${plural(f.steps.length, 'step')}, ${c ? `${c} with a video` : 'none with a video'} · written for ${(f.forTypes || []).slice(0, 3).join(', ') || 'any equipment'}${(f.forTypes || []).length > 3 ? ' and more' : ''}.`;
        $('#wt-open').href = `${CON}/flows/${encodeURIComponent(f.id)}`; $('#wt-how').innerHTML = K.card(f); };
      const step = (d) => { const i = fx.indexOf(cur); show(fx[(i + d + fx.length) % fx.length]); };
      pick.addEventListener('change', () => { const f = fx.find((x) => x.id === pick.value); if (f) show(f); });
      $('#wt-prev').addEventListener('click', () => step(-1)); $('#wt-next').addEventListener('click', () => step(1));
      show(cur); if (wanted()) $('#s-lib').scrollIntoView({ block: 'start' });
      W.addEventListener('hashchange', () => { const f = fx.find((x) => x.id === wanted()); if (f) { show(f); $('#s-lib').scrollIntoView({ block: 'start' }); } });
    }
    $('#us-loaded').textContent = `Read from ${W.US_LOAD ? W.US_LOAD.from : 'the console'}${W.US_LOAD && W.US_LOAD.missing.length ? `; ${W.US_LOAD.missing.length} file(s) did not load` : ''}.`;
    /* the set-up changed in the console (another tab): offer to draw again */
    W.addEventListener('storage', (ev) => { if (!ev.key || ev.key === 'ctl8.lang') { I.draw(); syncLang(); return; } const n = $('#us-changed'); if (n) n.hidden = false; });
    W.USER.live = I;
  }
  /* the two panels beside the phone can be worked out with no page around them, so a test can read what they would say */
  W.US_PAGE = { msgHtml, drives };
  if ($('#us-root')) start();
})();
