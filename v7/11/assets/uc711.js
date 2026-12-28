/* v7/11 · uc711.js — a stand-in User Center: who is told about an issue, how, and when.
   The product's User Center owns people and how each is reached. This prototype had only a read-only list of them. This file adds
   the part the configuration needs a home for: notifications by role and by severity.
     · Severity is Caution, Minor or Major. Emergency is a class of its own here: a Major issue from an alert marked Emergency.
     · 28 Dec: the starting set is the notification table Mihir gave on that day, with one change of his: a Senior Lead is also told
       when a Major or a Minor issue opens. From that table come
         the roles      Operator, Lead, Senior Lead, Site Admin (a grant, not a role) and Client viewer (a non-op);
         the moments    it opens · nobody has started it · it is overdue (not fixed in time) · it is twice overdue;
         the ways       WhatsApp, SMS, a phone call, the full-screen alarm, the app, email. One moment may use several at once.
       Nothing repeats: after "twice overdue" nobody is told again. The reminder that repeated is gone.
     · The two times (start, fix) are the severity timeline that sev78.js already keeps: this page is where they are set. "Twice
       overdue" is always twice the time to fix. A plant may still keep its own times on its Alerts & Tasks page.
   Set once, for every plant. Everything else that says who is told reads from here: the issue page, the limits sheet, the help
   beside an alert, the engine's list of people told, and the phone.
     · 24 Dec, tasks: a task is told by VISIT, never job by job. Jobs in one place that come round on the same interval fall due on
       one date (core7.js); the visit is what a person is told is due, what is reminded when it is late, and what goes up to the next
       person. Who is told at each of those four moments is set here by role, once for each criticality; the four times are the
       criticality timeline that crit78.js already keeps. Visits due on the same day can come as one message each morning.
   window.V7UC = { ROLES, CLASSES, STEPS, CH, LABEL, rule(cls) → { role: { now, start, fix, twice } } each "whatsapp+sms" or "none",
                   flags(cls), set(cls, role, step, ways), setFlag(cls, name, on), reset(cls), changed(cls),
                   told(cls, step) → [{ role, key, keys, grants, name, how }] one line for each way, cellText(ways, short),
                   clause(cls, step), who(cls) → { now, start, fix, twice },
                   TIERS, TSTEPS, taskRule(tier), setTask(tier, role, step, how), resetTask(tier), taskChanged(tier), taskTold(tier, step),
                   taskClause(tier, step), taskWho(tier), bundle(), setBundle(on) } */
(function () {
  'use strict';
  const W = window; const V = () => W.V7; const arr = (x) => (Array.isArray(x) ? x : []);
  /* a Site Admin is a person with a grant; a Client viewer is a non-op. keys are the roles people carry in the data */
  const ROLES = [{ id: 'operator', key: 'l1', keys: ['l1'], name: 'Operator' }, { id: 'lead', key: 'l3', keys: ['l3'], name: 'Lead' }, { id: 'senior', key: 'l4', keys: ['l4'], name: 'Senior Lead' },
    { id: 'siteadmin', key: 'siteadmin', keys: [], grants: ['fullsite', 'people'], name: 'Site Admin', note: 'The Full Site Admin or People Admin grant' },
    { id: 'client', key: 'regular', keys: ['regular', 'nonop', 'seniornonop'], name: 'Client viewer', note: 'Regular and Senior Non-op' }];
  const CLASSES = ['caution', 'minor', 'major', 'emergency'];
  const LABEL = { caution: 'Caution', minor: 'Minor', major: 'Major', emergency: 'Emergency' };
  const STEPS = ['now', 'start', 'fix', 'twice'];
  /* the ways a person is reached, in the order they are written: "WhatsApp + SMS, call, alarm" */
  const CH = ['whatsapp', 'sms', 'call', 'alarm', 'app', 'email'];
  const CH_LABEL = { whatsapp: 'WhatsApp', sms: 'SMS', call: 'Phone call', alarm: 'Full-screen alarm on the phone', app: 'In the app', email: 'Email' };
  const CH_SHORT = { whatsapp: 'WhatsApp', sms: 'SMS', call: 'call', alarm: 'alarm', app: 'app', email: 'email' };
  /* a task is told one way at a moment (the table of 28 Dec is about issues) */
  const HOW = ['none', 'app', 'whatsapp', 'call', 'email'];
  const HOW_LABEL = { none: 'Not told', app: 'In the app', whatsapp: 'WhatsApp', call: 'Phone call', email: 'Email' };
  /* one cell: its ways joined with "+", in the order above; "none" when the role is not told. null when a way is not one of ours */
  const norm = (x) => { const xs = (Array.isArray(x) ? x : String(x == null ? '' : x).split('+')).map((y) => String(y).trim()).filter((y) => y && y !== 'none'); if (xs.some((y) => !CH.includes(y))) return null; const out = CH.filter((c) => xs.includes(c)); return out.length ? out.join('+') : 'none'; };
  const list = (x) => (!x || x === 'none' ? [] : String(x).split('+').filter((y) => CH.includes(y)));
  const R = (now, start, fix, twice) => ({ now: norm(now), start: norm(start), fix: norm(fix), twice: norm(twice) });
  const LOUD = 'whatsapp+sms+call+alarm';
  /* the starting set: the table of 28 Dec, cell for cell. Mihir's one change: the Senior Lead is told when a Major or a Minor opens.
     He did not say how; WhatsApp for a Major and the app with an email for a Minor are a first draft */
  const DEF = {
    emergency: { operator: R(LOUD, '', 'whatsapp'), lead: R(LOUD, 'whatsapp', 'whatsapp'), senior: R(LOUD, 'whatsapp', '', 'whatsapp'), siteadmin: R('', '', 'email'), client: R('whatsapp') },
    major: { operator: R('whatsapp+alarm'), lead: R('whatsapp+alarm', 'whatsapp', '', 'whatsapp'), senior: R('whatsapp', '', 'whatsapp', 'whatsapp'), siteadmin: R('', '', 'email'), client: R('', '', 'email') },
    minor: { operator: R('whatsapp'), lead: R('app+email', 'whatsapp', '', 'whatsapp'), senior: R('app+email', '', 'whatsapp', 'whatsapp'), siteadmin: R('', '', 'email'), client: R('', '', 'email') },
    caution: { operator: R('app+email'), lead: R('app+email'), senior: R(), siteadmin: R(), client: R() },
  };
  /* what is not a way of reaching one person: the plant's hooter, and Caution emails kept for one list each morning */
  const FLAG_DEF = { caution: { hooter: false, digest: true }, minor: { hooter: false, digest: false }, major: { hooter: false, digest: false }, emergency: { hooter: true, digest: false } };
  const FLAG_LABEL = { hooter: 'The plant hooter sounds when it opens', digest: 'Emails about a Caution come as one list each morning, not one email each' };
  const hasClock = (cls) => cls !== 'caution';
  function store() { const S = V().S; if (!S.uc || typeof S.uc !== 'object') S.uc = {}; if (!S.uc.rules) S.uc.rules = {}; if (!S.uc.flags) S.uc.flags = {}; if (!S.uc.trules) S.uc.trules = {}; return S.uc; }
  const peek = () => { try { return (V().S && V().S.uc) || {}; } catch (e) { return {}; } };
  /* a rule kept by an earlier build may name a role, a moment or a way this table does not have: it is left out */
  const ownOf = (cls) => { const own = (peek().rules || {})[cls] || {}; const out = {}; ROLES.forEach((r) => { const row = own[r.id]; if (!row) return; STEPS.forEach((st) => { if (row[st] == null) return; const h = norm(row[st]); if (h != null && h !== DEF[cls][r.id][st]) (out[r.id] = out[r.id] || {})[st] = h; }); }); return out; };
  function rule(cls) { const own = ownOf(cls); const out = {}; ROLES.forEach((r) => { out[r.id] = { ...DEF[cls][r.id], ...(own[r.id] || {}) }; if (!hasClock(cls)) { out[r.id].start = out[r.id].fix = out[r.id].twice = 'none'; } }); return out; }
  const ownFlags = (cls) => { const o = (peek().flags || {})[cls] || {}; const out = {}; Object.keys(FLAG_DEF[cls]).forEach((n) => { if (n in o && !!o[n] !== FLAG_DEF[cls][n]) out[n] = !!o[n]; }); return out; };
  function flags(cls) { return { ...FLAG_DEF[cls], ...ownFlags(cls) }; }
  const changed = (cls) => Object.keys(ownOf(cls)).length > 0 || Object.keys(ownFlags(cls)).length > 0;
  const roleOf = (id) => ROLES.find((r) => r.id === id) || null;
  const stepWord = { now: 'when it opens', start: 'when nobody has started it', fix: 'when it is overdue', twice: 'when it is twice overdue' };
  function done(text) { try { V().log(null, text, 'config'); if (V().touch) V().touch(); if (V().persist) V().persist(); } catch (e) { /* not saved */ } return { ok: true }; }
  /* the ways of one cell as they are written: "WhatsApp + SMS, call, alarm" · "app, email" · "Not told" */
  function cellText(x, short) {
    const xs = list(x); if (!xs.length) return short ? 'None' : 'Not told'; const wa = short ? 'WA' : 'WhatsApp'; const out = [];
    if (xs.includes('whatsapp') && xs.includes('sms')) out.push(wa + ' + SMS'); else if (xs.includes('whatsapp')) out.push(wa); else if (xs.includes('sms')) out.push('SMS');
    ['call', 'alarm', 'app', 'email'].forEach((c) => { if (xs.includes(c)) out.push(CH_SHORT[c]); }); return out.join(', ');
  }
  function set(cls, roleId, step, how) {
    const r = roleOf(roleId); const h = norm(how); if (!CLASSES.includes(cls) || !r || !STEPS.includes(step) || h == null) return { ok: false, error: 'That is not a notification this page has.' };
    if (!hasClock(cls) && step !== 'now') return { ok: false, error: 'Caution has no clock: it is only told when it opens.' };
    const st = store(); const own = st.rules[cls] = st.rules[cls] || {}; const row = own[roleId] = own[roleId] || {};
    if (h === DEF[cls][roleId][step]) delete row[step]; else row[step] = h;
    if (!Object.keys(row).length) delete own[roleId]; if (!Object.keys(own).length) delete st.rules[cls];
    return done(`User Center, ${LABEL[cls]}: the ${r.name} is ${h === 'none' ? 'not told' : `told by ${cellText(h)}`} ${stepWord[step]}. Every plant has it now`);
  }
  function setFlag(cls, name, on) {
    if (!CLASSES.includes(cls) || !(name in FLAG_DEF[cls])) return { ok: false, error: 'No such setting.' };
    const st = store(); const own = st.flags[cls] = st.flags[cls] || {}; if (!!on === FLAG_DEF[cls][name]) delete own[name]; else own[name] = !!on; if (!Object.keys(own).length) delete st.flags[cls];
    return done(`User Center, ${LABEL[cls]}: ${FLAG_LABEL[name].charAt(0).toLowerCase() + FLAG_LABEL[name].slice(1)} is ${on ? 'on' : 'off'}. Every plant has it now`);
  }
  function reset(cls) { const st = store(); delete st.rules[cls]; delete st.flags[cls]; return done(`User Center, ${LABEL[cls]}: who is told is back to the starting set`); }
  /* who is told at one moment, one line for each way: [{ role, key, keys, grants, name, how }] */
  function told(cls, step) { if (!CLASSES.includes(cls) || !STEPS.includes(step)) return []; const ru = rule(cls); const out = []; ROLES.forEach((r) => list(ru[r.id][step]).forEach((how) => out.push({ role: r.id, key: r.key, keys: r.keys, grants: r.grants || [], name: r.name, how }))); return out; }
  const HOW_WORD = { app: 'in the app', whatsapp: 'on WhatsApp', sms: 'by SMS', call: 'by a phone call', email: 'by email' };
  const and = (xs) => (xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);
  /* roles told the same ways are said together: "the Operator and the Lead are told on WhatsApp, with a full-screen alarm" */
  function phrase(names, ways) {
    const one = names.length === 1; const who = and(names); const be = one ? 'is' : 'are'; const main = ways.filter((c) => c !== 'alarm'); const alarm = ways.includes('alarm');
    if (!main.length) return `${who} ${one ? 'gets' : 'get'} a full-screen alarm`;
    if (!alarm && main.length === 1) { const c = main[0]; return c === 'call' ? `${who} ${be} called` : c === 'app' ? `${who} ${one ? 'sees' : 'see'} it in the app` : c === 'email' ? `${who} ${one ? 'gets' : 'get'} an email` : `${who} ${be} told ${HOW_WORD[c]}`; }
    return `${who} ${be} told ${and(main.map((c) => HOW_WORD[c]))}${alarm ? ', with a full-screen alarm' : ''}`;
  }
  /* one moment in words, as a clause that can follow a colon */
  function words(ts) {
    const roles = []; ts.forEach((t) => { let g = roles.find((x) => x.role === t.role); if (!g) roles.push(g = { role: t.role, name: 'the ' + t.name, ways: [] }); g.ways.push(t.how); });
    const groups = []; roles.forEach((r) => { const ways = CH.filter((c) => r.ways.includes(c)); const k = ways.join('+'); let g = groups.find((x) => x.k === k); if (!g) groups.push(g = { k, ways, names: [] }); g.names.push(r.name); });
    return groups.map((g) => phrase(g.names, g.ways)).join(', and ');
  }
  function clause(cls, step) {
    const ts = told(cls, step); if (!ts.length) return 'nobody is told';
    let s = words(ts);
    if (step === 'now') { const f = flags(cls); if (f.hooter) s += ', and the plant hooter sounds'; if (f.digest && ts.some((t) => t.how === 'email')) s += ', and the emails come as one list each morning'; }
    return s;
  }
  const capit = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /* the four moments, in the shape the timeline module has always used: `now` starts a sentence, the rest follow a colon */
  const who = (cls) => ({ now: capit(clause(cls, 'now')), start: clause(cls, 'start'), fix: clause(cls, 'fix'), twice: clause(cls, 'twice') });
  /* ── tasks: who is told about a visit, by criticality ───────────────────────────────────────────────────── */
  const TIERS = ['A', 'B', 'C']; const TLABEL = { A: 'Critical', B: 'Essential', C: 'Standard' };
  const TSTEPS = ['due', 'remind', 'lead', 'senior'];
  const T = (due, remind, lead, senior) => ({ due: due || 'none', remind: remind || 'none', lead: lead || 'none', senior: senior || 'none' });
  /* the starting set: what the fixed rule said until now. The Operator sees it, then is reminded; then the Lead; then the Senior Lead */
  const TROW = { operator: T('app', 'whatsapp'), lead: T('none', 'none', 'whatsapp'), senior: T('none', 'none', 'none', 'whatsapp'), siteadmin: T(), client: T() };
  const TDEF = { A: TROW, B: TROW, C: TROW };
  const tstepWord = { due: 'when the visit is due', remind: 'on the reminder', lead: 'when it is still not done', senior: 'when it is still not done after that' };
  function taskRule(tier) { const own = (peek().trules || {})[tier] || {}; const out = {}; ROLES.forEach((r) => { out[r.id] = { ...TDEF[tier][r.id], ...(own[r.id] || {}) }; }); return out; }
  const taskChanged = (tier) => { const o = (peek().trules || {})[tier]; return !!(o && Object.keys(o).length); };
  function setTask(tier, roleId, step, how) {
    const r = roleOf(roleId); if (!TIERS.includes(tier) || !r || !TSTEPS.includes(step) || !HOW.includes(how)) return { ok: false, error: 'That is not a notification this page has.' };
    const st = store(); const own = st.trules[tier] = st.trules[tier] || {}; const row = own[roleId] = own[roleId] || {};
    if (how === TDEF[tier][roleId][step]) delete row[step]; else row[step] = how;
    if (!Object.keys(row).length) delete own[roleId]; if (!Object.keys(own).length) delete st.trules[tier];
    return done(`User Center, tasks on ${TLABEL[tier]} equipment: the ${r.name} is ${how === 'none' ? 'not told' : `told ${HOW_WORD[how]}`} ${tstepWord[step]}. Every plant has it now`);
  }
  function resetTask(tier) { if (!TIERS.includes(tier)) return { ok: false, error: 'No such criticality.' }; const st = store(); delete st.trules[tier]; return done(`User Center, tasks on ${TLABEL[tier]} equipment: who is told is back to the starting set`); }
  function taskTold(tier, step) { if (!TIERS.includes(tier) || !TSTEPS.includes(step)) return []; const ru = taskRule(tier); return ROLES.map((r) => ({ role: r.id, key: r.key, keys: r.keys, grants: r.grants || [], name: r.name, how: ru[r.id][step] })).filter((x) => x.how && x.how !== 'none'); }
  const taskClause = (tier, step) => { const ts = taskTold(tier, step); return ts.length ? words(ts) : step === 'remind' ? 'nobody is reminded' : 'nobody is told'; };
  const taskWho = (tier) => ({ due: capit(taskClause(tier, 'due')), remind: taskClause(tier, 'remind'), lead: taskClause(tier, 'lead'), senior: taskClause(tier, 'senior') });
  /* visits due on the same day: one message each morning, not one message a visit */
  const bundle = () => peek().tbundle !== false;
  function setBundle(on) { const st = store(); if (on) delete st.tbundle; else st.tbundle = false; return done(`User Center, tasks: visits due on the same day come ${on ? 'in one message each morning' : 'as one message each'}. Every plant has it now`); }
  W.V7UC = { ROLES, CLASSES, STEPS, CH, CH_LABEL, HOW, HOW_LABEL, LABEL, FLAG_LABEL, DEF, rule, flags, set, setFlag, reset, changed, told, cellText, clause, who, hasClock,
    TIERS, TLABEL, TSTEPS, TDEF, taskRule, setTask, resetTask, taskChanged, taskTold, taskClause, taskWho, bundle, setBundle };

  /* ── the page ─────────────────────────────────────────────────────────────────────────────────────────── */
  const U = W.V7UI; if (!U || !U.on || !U.route || typeof document === 'undefined') return;
  const esc = U.esc; const btn = U.btn; const chip = U.chip; const SV = () => W.V7SEV;
  const fmtH = (h) => (SV() && SV().fmt ? SV().fmt(h) : `${h} hours`);
  const times = (cls) => (hasClock(cls) && SV() ? SV().lib(cls) : null);
  const badge = (cls) => (cls === 'emergency' ? U.emMark('A Major issue from an alert marked Emergency') : U.sev(cls));
  const LEAD = {
    caution: 'A reading past its Caution line. It has no clock: it is seen, and nobody is chased.',
    minor: 'A reading past its Minor line, or a problem someone reported as Minor.',
    major: 'A reading past its Major line, or a problem someone reported as Major.',
    emergency: 'A Major issue from an alert marked Emergency. It starts on the first reading and has rules of its own, so it can reach more people, faster.',
  };
  /* the whole table on one screen, as it was given: every role against every severity, and inside each the moments that tell them */
  const shortH = (h) => { h = +h; return h >= 48 && h % 24 === 0 ? `${h / 24} d` : h < 1 ? `${Math.round(h * 60)} min` : `${h} h`; };
  const glanceLabel = (cls, step) => (step === 'now' ? 'Opens' : step === 'start' ? (cls === 'emergency' && times(cls) ? shortH(times(cls).start) : 'Not started') : step === 'fix' ? 'Overdue' : '2× overdue');
  function glance() {
    const order = ['emergency', 'major', 'minor', 'caution']; const rules = {}; order.forEach((c) => { rules[c] = rule(c); });
    const cell = (c, r) => { const ls = STEPS.filter((st) => rules[c][r.id][st] !== 'none').map((st) => `<div class="uc-g-l"><b>${esc(glanceLabel(c, st))}:</b> ${esc(cellText(rules[c][r.id][st], true))}</div>`); return ls.length ? ls.join('') : '<span class="uc-g-none">None</span>'; };
    const t = (c) => times(c); const leg = t('major') && t('minor') && t('emergency') ? ` ${shortH(t('emergency').start)} and Not started: nobody has started it after ${fmtH(t('emergency').start)} (Emergency), ${fmtH(t('major').start)} (Major) or ${fmtH(t('minor').start)} (Minor). Overdue: not fixed after ${fmtH(t('emergency').fix)} (Emergency), ${fmtH(t('major').fix)} (Major) or ${fmtH(t('minor').fix)} (Minor). 2× overdue: twice that time. After that nobody is told again.` : '';
    return `<div class="tbl-wrap"><table class="tbl uc-glance"><thead><tr><th scope="col">Role</th>${order.map((c) => `<th scope="col" class="uc-g-${c}"><a href="#/users?sev=${c}" title="Change who is told about ${esc(LABEL[c])}">${badge(c)}</a></th>`).join('')}</tr></thead>`
      + `<tbody>${ROLES.map((r) => `<tr><th scope="row">${esc(r.name)}${r.note ? `<span class="uc-role-n">${esc(r.note)}</span>` : ''}</th>${order.map((c) => `<td data-label="${esc(LABEL[c])}">${cell(c, r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      + `<p class="uc-legend">WA is WhatsApp.${esc(leg)}</p>`;
  }
  function table(cls) {
    const ru = rule(cls); const t = times(cls); const clock = hasClock(cls);
    const tin = (k, label) => `<span class="uc-t"><input type="number" min="0.25" step="0.25" value="${esc(t[k])}" data-act="uc:time" data-cls="${cls}" data-k="${k}" aria-label="${esc(label)}, in hours"> h</span>`;
    const heads = clock
      ? [['now', 'When it opens', ''], ['start', 'Nobody has started after', tin('start', 'Nobody has started after')], ['fix', 'Overdue: not fixed after', tin('fix', 'Overdue: not fixed after')], ['twice', '2× overdue: still not fixed after', `<span class="uc-t uc-t-ro">${esc(fmtH(t.fix * 2))}</span>`]]
      : [['now', 'When it opens', '']];
    const cell = (r, step) => { const x = ru[r.id][step]; return `<button type="button" class="uc-cell${x === 'none' ? ' is-none' : ''}" data-act="uc:cell" data-cls="${cls}" data-role="${r.id}" data-step="${step}" title="Change how the ${esc(r.name)} is told ${esc(stepWord[step])}">${esc(cellText(x))}</button>`; };
    return `<div class="tbl-wrap"><table class="tbl uc-tbl"><thead><tr><th scope="col">Role</th>${heads.map(([, label, input]) => `<th scope="col"${input ? ' class="uc-th-t"' : ''}><span class="uc-h">${esc(label)}</span>${input}</th>`).join('')}</tr></thead>`
      + `<tbody>${ROLES.map((r) => `<tr><th scope="row">${esc(r.name)}${r.note ? `<span class="uc-role-n">${esc(r.note)}</span>` : ''}</th>${heads.map(([step, label]) => `<td data-label="${esc(label)}">${cell(r, step)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function flagsHtml(cls) {
    const f = flags(cls); const names = cls === 'caution' ? ['digest'] : ['hooter'];
    return `<div class="uc-flags">${names.map((n) => `<label class="uc-flag"><input type="checkbox" data-act="uc:flag" data-cls="${cls}" data-name="${n}"${f[n] ? ' checked' : ''}> <span>${esc(FLAG_LABEL[n])}</span></label>`).join('')}</div>`;
  }
  function reads(cls) {
    const t = times(cls); const w = who(cls);
    const rows = hasClock(cls)
      ? [['When it opens', w.now + '.'], [`Nobody has started after ${fmtH(t.start)}`, capit(w.start) + '.'], [`Overdue: not fixed after ${fmtH(t.fix)}`, capit(w.fix) + '.'], [`2× overdue: still not fixed after ${fmtH(t.fix * 2)}`, capit(w.twice) + '. After that nobody is told again.']]
      : [['When it opens', w.now + '.'], ['After that', 'Nothing. Caution has no clock, and nobody is chased.']];
    return `<dl class="uc-reads">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  }
  /* ── tasks, by visit ─────────────────────────────────────────────────────────────────────────────────── */
  const CR = () => W.V7CRIT; const VS = () => W.V7VISITS;
  const ttimes = (tier) => (CR() ? CR().lib(tier) : { remind: 4, repeat: 8, lead: 24, senior: 48 });
  const tbadge = (tier) => chip(TLABEL[tier], { tone: { A: 'warn', B: 'info', C: 'muted' }[tier] });
  const TLEAD = { A: 'A visit that takes in Critical equipment: the plant stops without it.', B: 'A visit whose most critical equipment is Essential.', C: 'A visit to Standard equipment only.' };
  function ttable(tier) {
    const ru = taskRule(tier); const t = ttimes(tier);
    const tin = (k, label) => `<span class="uc-t"><input type="number" min="0.25" step="0.25" value="${esc(t[k])}" data-act="uc:ttime" data-tier="${tier}" data-k="${k}" aria-label="${esc(label)}, in hours"> h</span>`;
    const heads = [['due', 'When the visit is due', ''], ['remind', 'Not done after', tin('remind', 'Not done after') + `<span class="uc-t2">then every ${tin('repeat', 'Then reminded every')}</span>`], ['lead', 'Still not done after', tin('lead', 'Still not done after')], ['senior', 'And still not done after', tin('senior', 'And still not done after')]];
    const sel = (r, step) => `<select data-act="uc:tset" data-tier="${tier}" data-role="${r.id}" data-step="${step}" aria-label="${esc(`${r.name}, ${tstepWord[step]}`)}"${ru[r.id][step] === 'none' ? ' class="is-none"' : ''}>${HOW.map((h) => `<option value="${h}"${ru[r.id][step] === h ? ' selected' : ''}>${esc(HOW_LABEL[h])}</option>`).join('')}</select>`;
    return `<div class="tbl-wrap"><table class="tbl uc-tbl uc-tbl-t"><thead><tr><th scope="col">Role</th>${heads.map(([, label, input]) => `<th scope="col"${input ? ' class="uc-th-t"' : ''}><span class="uc-h">${esc(label)}</span>${input}</th>`).join('')}</tr></thead>`
      + `<tbody>${ROLES.map((r) => `<tr><th scope="row">${esc(r.name)}</th>${heads.map(([step, label]) => `<td data-label="${esc(label)}">${sel(r, step)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const fmtT = (h) => (CR() && CR().fmt ? CR().fmt(h) : `${h} hours`);
  function treads(tier) {
    const t = ttimes(tier); const w = taskWho(tier);
    const out = taskTold(tier, 'due').some((x) => x.how !== 'app');   /* someone is told outside the app that it is due */
    const rows = [['When the visit is due', w.due + '.' + (!out ? ' No message is sent until it is late.' : bundle() ? ' Visits due on the same day come in one message each morning.' : ' One message for each visit.')], [`Not done ${fmtT(t.remind)} after it was due`, capit(w.remind) + `, once for the visit. Then again every ${fmtT(t.repeat)} while a job is left.`], [`Still not done after ${fmtT(t.lead)}`, capit(w.lead) + ', once for the visit.'], [`And still not done after ${fmtT(t.senior)}`, capit(w.senior) + ', once for the visit.']];
    return `<dl class="uc-reads">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  }
  /* what telling by visit saves, plant by plant: the dates a month a person is told about, job by job and by visit */
  function loadTable() {
    const v = V(); const rows = arr(safeCall(() => v.plants(), [])).map((p) => { const l = VS() && VS().load ? safeCall(() => VS().load(p.key), null) : null; return l && l.tasks ? { p, l } : null; }).filter(Boolean);
    if (!rows.length) return '';
    const tr = rows.map(({ p, l }) => `<tr><th scope="row"><a href="#/p/${encodeURIComponent(p.key)}/tasks">${esc(p.name)}</a></th><td data-label="Tasks">${l.tasks}</td><td data-label="Visits">${l.visits}</td><td data-label="Due dates a month, job by job">${l.jobsMonth}</td><td data-label="Due dates a month, by visit"><b>${l.visitsMonth}</b></td></tr>`).join('');
    return U.card({ title: 'What telling by visit saves', sub: 'A due date is one thing a person is told about, and one thing that can be reminded and passed up when it is late. Counted over a month, for the tasks each plant has accepted.', cls: 'uc-card uc-load',
      body: `<div class="tbl-wrap"><table class="tbl uc-load-t"><thead><tr><th scope="col">Plant</th><th scope="col">Tasks</th><th scope="col">Visits</th><th scope="col">Due dates a month, job by job</th><th scope="col">Due dates a month, by visit</th></tr></thead><tbody>${tr}</tbody></table></div><p class="uc-foot muted small">Work counted in run-hours or raised by a reading has no visit: it comes when its meter or its reading says so, and is told on its own.</p>` });
  }
  function taskPanel(tier) {
    const tabs = U.filters(TIERS.map((c) => ({ label: TLABEL[c], href: '#/users?task=' + c, on: c === tier })));
    return tabs + `<div class="uc-cls"><p class="uc-lead">${tbadge(tier)} ${esc(TLEAD[tier])}</p>`
      + `<p class="uc-rule"><b>A task is told by visit, never job by job.</b> Jobs in one place that come round on the same interval fall due on one date. That visit is what a person is told is due, what is reminded when it is late and what goes up to the next person, once each, however many jobs it holds. The reminder says which jobs are left.</p>`
      + ttable(tier)
      + `<div class="uc-flags"><label class="uc-flag"><input type="checkbox" data-act="uc:tbundle"${bundle() ? ' checked' : ''}> <span>Visits due on the same day come in one message each morning, not one message a visit <span class="muted small">(where a role is told on WhatsApp, by a call or by email that a visit is due)</span></span></label></div>`
      + `<h3 class="uc-sub">What this reads as</h3>${treads(tier)}`
      + `<p class="uc-foot">${taskChanged(tier) ? `${chip('Changed', { tone: 'changed' })} ${btn('Back to the starting set', { act: 'uc:treset', data: { tier }, small: true, kind: 'ghost' })}` : `${chip('Starting set', { tone: 'muted' })} <span class="muted small">A first draft, to confirm.</span>`}</p></div>`;
  }
  function page(params) {
    const q = (params && params._q) || {}; const tier = TIERS.includes(q.task) ? q.task : null; const cls = CLASSES.includes(q.sev) ? q.sev : 'major'; const v = V();
    const kinds = `<div class="uc-kind">${U.filters([{ label: 'Issues, by severity', href: '#/users?sev=' + cls, on: !tier }, { label: 'Tasks, by visit', href: '#/users?task=A', on: !!tier }])}</div>`;
    const tabs = U.filters(CLASSES.map((c) => ({ label: LABEL[c], href: '#/users?sev=' + c, on: c === cls })));
    const body = U.card({
      title: 'Notifications', sub: tier ? 'Who is told about a task, how, and when. By role and by the criticality of the equipment, set once for every plant.' : 'Who is told about an issue, how, and when. By role and by severity, set once for every plant.', cls: 'uc-card',
      body: kinds + (tier ? taskPanel(tier) : `<h3 class="uc-sub uc-sub-1">Who is told, at a glance</h3>${glance()}<h3 class="uc-sub">Change one severity</h3>` + tabs + `<div class="uc-cls"><p class="uc-lead">${badge(cls)} ${esc(LEAD[cls])}</p>`
        + table(cls) + flagsHtml(cls)
        + `<h3 class="uc-sub">What this reads as</h3>${reads(cls)}`
        + `<p class="uc-foot">${changed(cls) ? `${chip('Changed', { tone: 'changed' })} ${btn('Back to the starting set', { act: 'uc:reset', data: { cls }, small: true, kind: 'ghost' })}` : `${chip('Starting set', { tone: 'muted' })}${cls === 'major' || cls === 'minor' ? ' <span class="muted small">How the Senior Lead is told when it opens is a first draft.</span>' : ''}`}</p></div>`),
    })
      + (tier ? loadTable() + U.note('A change here applies at once at every plant. A plant may keep its own four times on its Alerts & Tasks page, under Criticality timelines; who is told is the same everywhere. A late visit is chased on the timeline of the most critical equipment that still has a job open. During set-up nothing is sent at all.', 'quiet')
        : U.note('A change here applies at once at every plant. A plant may keep its own two times on its Alerts & Tasks page, under Rules for the whole plant; who is told is the same everywhere. A person told on WhatsApp or by SMS who has no verified phone is told in the app instead. A late task is chased by visit: see Tasks, by visit, above. During set-up nothing is sent at all, except an emergency at a plant that has been Live.', 'quiet'))
      + U.section('People', `<div class="p7-cards">${arr(safeCall(() => v.plants(), [])).map((p) => { const ppl = arr(safeCall(() => v.people(p.key), []));
        return U.card({ title: p.name, sub: ppl.length ? `${ppl.length} ${ppl.length === 1 ? 'person' : 'people'}` : 'Nobody is assigned yet', body: ppl.length ? `<ul class="p7-lines">${ppl.map((x) => `<li><b>${esc(x.name)}</b> · ${esc(x.roleLabel || x.role)} <span class="muted">(${x.reachable ? esc(x.channel) : 'no verified phone: in the app only'})</span></li>`).join('')}</ul>` : '', actions: [btn('Open the plant', { href: '#/p/' + encodeURIComponent(p.key), kind: 'ghost', small: true })], cls: 'p7-compact' }); }).join('')}</div>`,
        { sub: 'Who is assigned to each plant and how each is reached. People are added in the product\'s User Center; this prototype only lists them. A person told on WhatsApp who has no verified phone is told in the app instead.' });
    return U.page({ title: 'User Center', sub: 'A stand-in for the product\'s User Center, so that who is told has one place to be set.', body, cls: 'pg-uc' });
  }
  function safeCall(fn, d) { try { const r = fn(); return r == null ? d : r; } catch (e) { return d; } }
  const say = (r, ok) => { U.toast(r.ok ? ok : r.error); return undefined; };
  /* one cell: every way that role is told at that moment, ticked in a small window */
  let CE = null;
  U.on('uc:cell', (el) => {
    const cls = el.getAttribute('data-cls'); const role = el.getAttribute('data-role'); const step = el.getAttribute('data-step'); const r = roleOf(role); if (!CLASSES.includes(cls) || !r || !STEPS.includes(step)) return false;
    const cur = list(rule(cls)[role][step]); CE = { cls, role, step };
    U.modal({ title: `${r.name} · ${LABEL[cls]} · ${stepWord[step]}`,
      body: `<p class="la-n">How the ${esc(r.name)} is told ${esc(stepWord[step])}. Tick every way that applies. With none ticked the ${esc(r.name)} is not told.</p><div class="uc-chs">${CH.map((c) => `<label class="uc-ch"><input type="checkbox" name="uc-ch" value="${c}"${cur.includes(c) ? ' checked' : ''}> <span>${esc(CH_LABEL[c])}</span></label>`).join('')}</div>`,
      foot: btn('Cancel', { act: 'ui:close', data: { what: 'modal' }, kind: 'ghost' }) + btn('Save', { act: 'uc:cell-save', kind: 'primary' }) });
    return false;
  });
  U.on('uc:cell-save', () => {
    if (!CE) return false; const ways = Array.prototype.slice.call(document.querySelectorAll('input[name="uc-ch"]:checked')).map((e) => e.value); const E = CE; const r = set(E.cls, E.role, E.step, ways);
    if (!r.ok) { U.toast(r.error); return false; } CE = null; U.closeModal(true); U.toast(`Saved. ${capit(stepWord[E.step])}: ${clause(E.cls, E.step)}.`); return undefined;
  });
  U.on('uc:flag', (el) => { const cls = el.getAttribute('data-cls'); return say(setFlag(cls, el.getAttribute('data-name'), el.checked), 'Saved.'); });
  U.on('uc:reset', (el) => { const cls = el.getAttribute('data-cls'); return say(reset(cls), `${LABEL[cls]}: back to the starting set.`); });
  U.on('uc:time', (el) => {
    const cls = el.getAttribute('data-cls'); const k = el.getAttribute('data-k'); const S7 = SV(); if (!S7 || !hasClock(cls)) return false;
    const cur = S7.lib(cls); const next = { start: cur.start, fix: cur.fix }; next[k] = el.value;
    const r = S7.setLib(cls, next); if (!r.ok) { U.toast(r.error); return undefined; }
    U.toast(`Saved. ${LABEL[cls]}: ${S7.sentence(cls, S7.lib(cls))}`); return undefined;
  });
  U.on('uc:tset', (el) => { const tier = el.getAttribute('data-tier'); const step = el.getAttribute('data-step'); const r = setTask(tier, el.getAttribute('data-role'), step, el.value); return say(r, `Saved. ${capit(tstepWord[step])}: ${taskClause(tier, step)}.`); });
  U.on('uc:treset', (el) => { const tier = el.getAttribute('data-tier'); return say(resetTask(tier), `${TLABEL[tier]}: back to the starting set.`); });
  U.on('uc:tbundle', (el) => say(setBundle(el.checked), 'Saved.'));
  U.on('uc:ttime', (el) => {
    const tier = el.getAttribute('data-tier'); const k = el.getAttribute('data-k'); const C7 = CR(); if (!C7 || !TIERS.includes(tier)) return false;
    const cur = C7.lib(tier); const next = { remind: cur.remind, repeat: cur.repeat, lead: cur.lead, senior: cur.senior }; next[k] = el.value;
    const r = C7.setLib(tier, next); if (!r.ok) { U.toast(r.error); return undefined; }
    U.toast(`Saved. ${TLABEL[tier]}: ${C7.sentence(C7.lib(tier))}`); return undefined;
  });
  U.route('users', page);
}());
