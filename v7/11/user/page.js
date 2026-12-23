/* v7/9 · user/page.js — the review page around the phone: the live phone, what drives each screen, and every screen at a glance. */
(function () {
  'use strict';
  const W = window; const U = W.USER; const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CON = '../prototype.html#'; const plural = (n, a, b) => `${n} ${n === 1 ? a : b || a + 's'}`;
  const link = (label, route) => `<a href="${CON}${route}">${esc(label)}</a>`;
  const followers = [];

  /* which console setting stands behind the screen the live phone shows */
  function drives(I) {
    const r = I.route(); const P = '/p/' + I.S.plant; const lead = I.S.role !== 'op' && r[0] === 'home';
    const D = {
      home: ['The plant, at a glance', [['The stages, the processes in each (the console calls them unit processes) and their equipment', 'Structure', P + '/structure'], ['The criticality beside each: its process, lowered where the process keeps running without the equipment', 'Equipment', P + '/equipment'], ['What is open and what is due: the alerts and tasks the plant accepted', 'Alerts & Tasks', P + '/library'], ['Most pressing now: an issue weighs by its severity, a late task by its criticality', 'Alerts & Tasks', P + '/library'], ['The readings at the top: picked for each role under "On the phone\'s home page"', 'Readings', P + '/readings']]],
      lead: ['What the Lead is told, and when', [['A late task: reminder times set per criticality', 'Criticality timelines', P + '/library'], ['An issue nobody has started: times and who is told, set per severity', 'Severity timelines', P + '/library'], ['The library holds the starting values; a plant may keep its own', 'Library', '/library']]],
      up: ['One process', [['Its stage, its equipment and the sensors that take part in it, on equipment or on a pipe', 'Structure', P + '/structure'], ['The readings and their limits', 'Readings', P + '/readings'], ['Its criticality, from its library type', 'Alerts & Tasks', P + '/library']]],
      eq: ['One piece of equipment', [['The process it is part of, or every process it takes part in, and its sensors', 'Structure', P + '/structure'], ['Its criticality: its process, lowered where the process keeps running without it', 'Equipment', P + '/equipment'], ['The tasks and alerts accepted for it', 'Alerts & Tasks', P + '/library']]],
      search: ['Search', [['Finds the stages, the processes and the equipment as the console placed them', 'Structure', P + '/structure'], ['Names in Hindi, Marathi and Tamil come from the operator text kept per language', 'Languages', '/languages']]],
      tasks: ['Tasks', [['Each line is a task the plant accepted from the library, with its kind and how often', 'Alerts & Tasks', P + '/library'], ['A task on a condition comes from an alert that raises a task', 'Alerts & Tasks', P + '/library'], ['The reminder when one runs late follows the equipment\'s criticality', 'Criticality timelines', P + '/library']]],
      task: ['A task and its flow', [['The steps are the flow linked to the task in the library', 'Flows', '/flows'], ['A step is an instruction, a reading to enter, a yes or no check or a wait, and may ask for a photo', 'Flows', '/flows'], ['The words in other languages are kept with the flow', 'Languages', '/languages']]],
      issues: ['Issues', [['An issue opens when an accepted alert fires: a reading past a limit, or several readings together', 'Alerts & Tasks', P + '/library'], ['Its severity is the limit that was crossed', 'Readings', P + '/readings'], ['A person can also report a known problem of the equipment\'s type', 'Library', '/library']]],
      issue: ['An issue, its cause and its fix', [['What fired: the limits and the hold time set on the reading', 'Readings', P + '/readings'], ['Who is told and when: the severity timeline', 'Severity timelines', P + '/library'], ['The causes to pick from, and the fix flow each one opens', 'Flows', '/flows'], ['A fix step can point at a task of the library', 'Flows', '/flows'], ['A calculated value with limits opens an issue as a reading does', 'Alerts & Tasks', P + '/library'], ['Equipment that takes part in several processes is named under each', 'Structure', P + '/structure']]],
      report: ['Report a problem', [['The known problems listed for the equipment\'s type', 'Library', '/library']]],
      ask: ['The assistant', [['It reads what the console set up for this plant, and nothing else', 'Structure', P + '/structure'], ['Limits and readings', 'Readings', P + '/readings'], ['Tasks, their steps, causes and fixes', 'Flows', '/flows'], ['Who is told and when', 'Severity timelines', P + '/library']]],
      lang: ['Language', [['The four languages of the operator\'s text, each a draft until someone marks it read', 'Languages', '/languages']]],
    };
    const d = D[lead ? 'lead' : r[0]] || D.home;
    return `<h3>${esc(d[0])}</h3><ul>${d[1].map((x) => `<li>${esc(x[0])}. <span class="pg-where">Set in ${link(x[1], x[2])}</span></li>`).join('')}</ul>` + (I.S.sheet === 'plants' ? '<p class="pg-drv-n">The list of plants is the person\'s assignment. It comes with the roles work, not from this console.</p>' : '');
  }
  /* what this page is showing, said plainly, for the plant the live phone is in */
  function stateHtml(VM) {
    const c = VM.counts; const live = VM.plant.state === 'live';
    return `<p><b>${esc(VM.plant.name)} is ${live ? 'Live' : 'still being set up'} in the console.</b> ${live ? 'These screens are drawn from its accepted set-up.' : 'Nothing is sent to anyone until go live, so these screens show what its people will get on the day it goes live.'} `
      + (c.tasksAccepted ? `The task lists use the ${plural(c.tasksAccepted, 'task line')} accepted so far, out of ${c.tasks} the library drafts.` : `No task is accepted yet, so the task lists use all ${plural(c.tasks, 'task line')} the library drafts for the plant.`)
      + ` The issues are made from its alerts: ${c.alerts} on a reading${c.alertsAccepted ? ` (${c.alertsAccepted} accepted)` : ''} and ${c.across} across readings${c.acrossApplied ? ` (${c.acrossApplied} applied)` : ''}. Accept or leave out lines in the console and this page follows.`
      + `</p><p><b>Sample values.</b> Due times, the reading that fires, how long ago an issue opened and who is on it are made up for the walk-through: this page runs no clock and no sensors. Everything else is read from the set-up: the stages, the processes, the equipment and its criticality, the tasks and their steps, the limits, who is told and when, the causes and their fix flows.</p>`;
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
      if (k === 'onePlant') { cfg.many = false; if (cfg.role === 'senior') cfg.role = 'lead'; }
      if (s.role !== 'op') cfg.role = s.role; else s.role = cfg.role;
      if (s.access.length > 1) cfg.many = true; else if (cfg.many || cfg.role === 'senior') s.access = several(s.plant);
      if (cfg.role === 'senior') cfg.many = true;
      return s;
    };
    document.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-role], [data-many], [data-jump], [data-reset]'); if (!b || b.disabled) return;
      if (b.hasAttribute('data-role')) { cfg.role = b.getAttribute('data-role'); if (cfg.role === 'senior') cfg.many = true; I.S.role = cfg.role; if (cfg.many && I.S.access.length < 2) I.S.access = several(I.S.plant); I.draw(); return; }
      if (b.hasAttribute('data-many')) { cfg.many = b.getAttribute('data-many') === '1'; I.S.access = cfg.many ? several(I.S.plant) : [I.S.plant]; if (!cfg.many) I.S.sheet = null; I.draw(); return; }
      if (b.hasAttribute('data-reset')) { cfg.role = 'op'; cfg.many = false; I.set(PR.today()); return; }
      const k = b.getAttribute('data-jump'); if (PR[k]) { I.set(dress(PR[k](), k)); if (b.closest('.pg-group')) $('#live').scrollIntoView({ block: 'start' }); }
    });

    /* every screen at a glance: each frame is the same app, started at one state */
    const fr = (cap, key, lang) => ({ cap, key, lang });
    const G = [
      ['s-today', '1 · Today at the plant', 'What a person opens the app to. First the one thing that needs them most, with the reason and one button. Then the plant as its processes in flow order, with the stage named wherever it changes. Every fact beside a name is a chip: criticality, how much equipment, what is due, what is open.', 'today',
        [fr('Overview', 'today'), fr('Filter: only what needs attention', 'homeAtt'), fr('Filter: one stage', 'homeStage'), fr('A process', 'up'), fr('A piece of equipment', 'eq')]],
      ['s-find', '2 · Find it: search and filter chips', 'Search looks through the stages, the processes and the equipment of the plant. It stays off until two characters are typed. It finds a name typed in English, Hindi, Marathi or Tamil whatever language the screens are in. The chips under the field narrow the result to one level.', 'search',
        [fr('One character: search is still off', 'search1'), fr('Two or more: results by level', 'search'), fr('Typed in Hindi, the plant\'s names are in English', 'searchHi'), fr('Typed in Tamil, screens in Tamil', 'searchTa'), fr('Chip: equipment only', 'searchLvl'), fr('A stage', 'searchStage'), fr('Nothing matches', 'searchNone'), fr('Report a problem: the same list and chips', 'report')]],
      ['s-task', '3 · A task and its flow', 'Tasks are listed time first. The chips filter by when it is due, the kind of work and the stage. Opening one shows its steps; Start walks them one at a time.', 'taskStart',
        [fr('Tasks today', 'tasks'), fr('Filter: one kind of work', 'tasksF'), fr('Before starting', 'taskStart'), fr('An instruction', 'taskStep'), fr('A wait, or a yes or no check', 'taskWait'), fr('A reading to enter', 'taskReading'), fr('A photo', 'taskPhoto'), fr('Done', 'taskDone')]],
      ['s-issue', '4 · An alert becomes an issue', 'An accepted alert that fires opens an issue with the severity of the limit that was crossed. The chips filter by status, severity and stage. The issue says what fired, who was told, and what happens if nobody starts.', 'issueOpen',
        [fr('Issues, worst first', 'issues'), fr('Filter: one severity', 'issuesF'), fr('What fired, who was told', 'issueOpen'), fr('What did you find? The causes to pick from', 'issueCauses'), fr('Opened by a calculated value past its own limit', 'calcIssue')]],
      ['s-fix', '5 · The fix flow', 'Picking a cause opens its fix flow: the same step-by-step screen as a task. A fix step can be a task of its own. The last step checks it worked, then the issue closes.', 'fixStep',
        [fr('First fix step', 'fixStep'), fr('A reading or a photo inside the fix', 'fixReading'), fr('A fix step that is a task of its own', 'fixLink'), fr('Check it worked', 'verify'), fr('Closed', 'closed')]],
      ['s-lead', '6 · What the Lead sees', 'The same Overview, with what has slipped: tasks that are late and issues nobody has started. How it got there is one tap away. How late, and who is told next, follows the equipment\'s criticality for a task and the issue\'s severity for an issue.', 'lead',
        [fr('Most pressing for the Lead, and what is slipping', 'lead')]],
      ['s-plants', '7 · Several plants', 'A person assigned to one plant sees its name and nothing to choose. A person assigned to more than one sees the name as a button: it opens the list of their plants. A Senior Lead also sees what is open at each. Everything else on the phone is about the one plant chosen.', 'plants',
        [fr('One plant: the name, no selector', 'onePlant'), fr('Several plants: the name is a button', 'manyHome'), fr('The list of plants', 'plants'), fr('A Senior Lead sees what is open at each', 'plantsWide'), fr('After choosing another plant', 'otherPlant'), fr('Search also finds a plant by name', 'searchPlant')]],
      ['s-ask', '8 · The assistant', 'One button on every screen. It opens on what is most pressing and why, then answers questions about the plant the person is in: what is open, what is due, readings, limits, steps, causes, who is told. It reads only: where there is something to do it gives the button that opens it. Each answer says where it came from.', 'ask',
        [fr('It opens on what is most pressing', 'ask'), fr('A question about a process', 'askPlace'), fr('Limits on a reading', 'askLimits'), fr('Who is told', 'askWho'), fr('Asked from an issue', 'askIssue'), fr('Asked in Hindi', 'askHi'), fr('Something it does not know', 'askUnknown')]],
      ['s-home', '9 · Readings on the home page, by role', 'In the console, on the plant\'s Readings page, a short list of readings and calculated values is picked for each role. They sit at the top of that role\'s Overview: the name, the value now, and whether it is inside its limits, in the colour of the line it is past. Nothing is shown to a role until something is picked for it. These frames carry a sample pick, marked Sample, until the console has a real one.', 'homeRd',
        [fr('Operator', 'homeRd'), fr('Lead', 'homeRdLead'), fr('Senior Lead', 'homeRdSenior'), fr('Operator, in Hindi', 'homeRdHi')]],
      ['s-shared', '10 · Equipment that takes part in several processes', 'A blower may feed two tanks. Its issue is one issue, on the blower, and is listed once. The list says how many processes it takes part in, the issue names each of them, and every one of those processes shows it as open. The blower\'s own page lists the processes too.', 'sharedIssue',
        [fr('Listed once, with how many processes', 'sharedList'), fr('The issue names each process', 'sharedIssue'), fr('The blower\'s own page', 'sharedEq'), fr('Open on the second process too', 'sharedUp')]],
      ['s-lang', '11 · Language', 'Every screen can be read in English, Hindi, Marathi or Tamil. The words of the screen are always translated. Names and steps from the set-up are translated where a translation is held, and shown in English, marked, where it is not yet.', 'lang',
        [fr('English', 'taskStep', 'en'), fr('Hindi', 'taskStep', 'hi'), fr('Marathi', 'taskStep', 'mr'), fr('Tamil', 'taskStep', 'ta'), fr('Overview in Hindi', 'today', 'hi'), fr('Choosing the language', 'lang')]],
    ];
    $('#us-gallery').innerHTML = G.map(([id, title, lede, jump, frames]) => { const fs = frames.filter((f) => PR[f.key]);
      return `<section class="pg-group" id="${id}"><header><h2>${esc(title)}</h2><p>${esc(lede)}</p><button type="button" class="pg-btn" data-jump="${jump}">Show it in the live phone ↑</button></header><div class="pg-frames">${fs.map((f, i) => `<figure class="pg-fr"><figcaption>${esc(f.cap)}</figcaption><div class="us-ph"><div class="us-app" data-g="${id}:${i}"></div></div></figure>`).join('')}</div></section>`; }).join('');
    G.forEach(([id, , , , frames]) => frames.filter((f) => PR[f.key]).forEach((f, i) => { const el = document.querySelector(`[data-g="${id}:${i}"]`); const s = PR[f.key](); if (f.lang) s.lang = f.lang; const inst = U.mount(el, s, { fixedLang: !!(f.lang || s.lang) }); followers.push(inst); }));
    document.querySelectorAll('[data-jump]').forEach((b) => { if (!PR[b.getAttribute('data-jump')]) b.hidden = true; });
    $('#us-loaded').textContent = `Read from ${W.US_LOAD ? W.US_LOAD.from : 'the console'}${W.US_LOAD && W.US_LOAD.missing.length ? `; ${W.US_LOAD.missing.length} file(s) did not load` : ''}.`;
    /* the set-up changed in the console (another tab): offer to draw again */
    W.addEventListener('storage', (ev) => { if (!ev.key || ev.key === 'ctl711.lang') { I.draw(); syncLang(); return; } const n = $('#us-changed'); if (n) n.hidden = false; });
    W.USER.live = I;
  }
  start();
})();
