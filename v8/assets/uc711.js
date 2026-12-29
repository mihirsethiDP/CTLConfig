/* v8 · uc711.js: the User Center: who is told, how, and when. Set once, for every plant.
   Who is told, how and when, by role; and a plant's people: who, role, how each is reached, the language of their messages.
     · ISSUES, by role and by severity: the notification table of 28 Dec, cell for cell, with one change made that day (a Senior
       Lead is also told when a Major or a Minor opens). Severity is Caution, Minor or Major; Emergency is a class of its own: a Major
       issue from an alert marked Emergency. Four moments: it opens · nobody has started it · it is overdue · it is twice overdue.
       Nothing repeats after that. The two times (start, fix) are kept by sev78.js and set here.
       v8: every one of those moments is recorded on the issue with the names (core7.js), a Major or an Emergency tells the same
       people when it closes, and a Site Admin or a Client viewer is never called and never gets the alarm.
     · THE DAY'S WORK (tell8.js): routine work follows the day. One morning message, one afternoon check, a Lead hears of late work
       the next morning. The table of v7/11 (three criticalities by four steps by five roles, with a reminder that repeated with
       no end) is gone.
     · MESSAGES (msg8.js): the words of every message, in four languages, as they land on a phone.
   Everything else that says who is told reads from here: the issue page, the limits sheet, the help beside an alert, the engine.
   window.V7UC = { ROLES, CLASSES, STEPS, CH, LABEL, rule(cls) → { role: { now, start, fix, twice } } each "whatsapp+sms" or "none",
                   flags(cls) → { hooter, digest, closed }, set(cls, role, step, ways), setFlag(cls, name, on), reset(cls), changed(cls),
                   told(cls, step) → [{ role, key, keys, grants, name, how }] one line for each way, cellText(ways, short),
                   clause(cls, step), who(cls) → { now, start, fix, twice }, waysOf(role) } */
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
  /* one cell: its ways joined with "+", in the order above; "none" when the role is not told. null when a way is not one of ours */
  const norm = (x) => { const xs = (Array.isArray(x) ? x : String(x == null ? '' : x).split('+')).map((y) => String(y).trim()).filter((y) => y && y !== 'none'); if (xs.some((y) => !CH.includes(y))) return null; const out = CH.filter((c) => xs.includes(c)); return out.length ? out.join('+') : 'none'; };
  const list = (x) => (!x || x === 'none' ? [] : String(x).split('+').filter((y) => CH.includes(y)));
  const R = (now, start, fix, twice) => ({ now: norm(now), start: norm(start), fix: norm(fix), twice: norm(twice) });
  const LOUD = 'whatsapp+sms+call+alarm';
  /* the starting set: the table of 28 Dec, cell for cell. One change made that day: the Senior Lead is told when a Major or a Minor opens.
     How was not said: WhatsApp for a Major, and the app with an email for a Minor, are this build's choice, listed on the landing page */
  const DEF = {
    emergency: { operator: R(LOUD, '', 'whatsapp'), lead: R(LOUD, 'whatsapp', 'whatsapp'), senior: R(LOUD, 'whatsapp', '', 'whatsapp'), siteadmin: R('', '', 'email'), client: R('whatsapp') },
    major: { operator: R('whatsapp+alarm'), lead: R('whatsapp+alarm', 'whatsapp', '', 'whatsapp'), senior: R('whatsapp', '', 'whatsapp', 'whatsapp'), siteadmin: R('', '', 'email'), client: R('', '', 'email') },
    minor: { operator: R('whatsapp'), lead: R('app+email', 'whatsapp', '', 'whatsapp'), senior: R('app+email', '', 'whatsapp', 'whatsapp'), siteadmin: R('', '', 'email'), client: R('', '', 'email') },
    caution: { operator: R('app+email'), lead: R('app+email'), senior: R(), siteadmin: R(), client: R() },
  };
  /* what is not a way of reaching one person: the plant's hooter, and Caution emails kept for one list each morning */
  const FLAG_DEF = { caution: { hooter: false, digest: true, closed: false }, minor: { hooter: false, digest: false, closed: false }, major: { hooter: false, digest: false, closed: true }, emergency: { hooter: true, digest: false, closed: true } };
  const FLAG_LABEL = { hooter: 'The plant hooter sounds when it opens', digest: 'Emails about a Caution come as one list each morning, not one email each', closed: 'When it closes, everyone who was told about it gets one line saying so' };
  const hasClock = (cls) => cls !== 'caution';
  function store() { const S = V().S; if (!S.uc || typeof S.uc !== 'object') S.uc = {}; if (!S.uc.rules) S.uc.rules = {}; if (!S.uc.flags) S.uc.flags = {}; return S.uc; }
  const peek = () => { try { return (V().S && V().S.uc) || {}; } catch (e) { return {}; } };
  /* a rule kept by an earlier build may name a role, a moment or a way this table does not have: it is left out */
  const ownOf = (cls) => { const own = (peek().rules || {})[cls] || {}; const out = {}; ROLES.forEach((r) => { const row = own[r.id]; if (!row) return; STEPS.forEach((st) => { if (row[st] == null) return; const h = norm(row[st]); if (h != null && h !== DEF[cls][r.id][st]) (out[r.id] = out[r.id] || {})[st] = h; }); }); return out; };
  function rule(cls) { const own = ownOf(cls); const out = {}; ROLES.forEach((r) => { out[r.id] = { ...DEF[cls][r.id], ...(own[r.id] || {}) }; if (!hasClock(cls)) { out[r.id].start = out[r.id].fix = out[r.id].twice = 'none'; }
    STEPS.forEach((st) => { const ok = waysOf(r.id, st, cls); const xs = list(out[r.id][st]); if (xs.some((c) => !ok.includes(c))) out[r.id][st] = norm(xs.filter((c) => ok.includes(c))) || 'none'; }); }); return out; }
  const ownFlags = (cls) => { const o = (peek().flags || {})[cls] || {}; const out = {}; Object.keys(FLAG_DEF[cls]).forEach((n) => { if (n in o && !!o[n] !== FLAG_DEF[cls][n]) out[n] = !!o[n]; }); return out; };
  function flags(cls) { return { ...FLAG_DEF[cls], ...ownFlags(cls) }; }
  const timesChanged = (cls) => { try { const S7 = W.V7SEV; if (!S7 || !hasClock(cls)) return false; const a = S7.lib(cls); const b = S7.DEF[cls]; return +a.start !== +b.start || +a.fix !== +b.fix; } catch (e) { return false; } };
  const changed = (cls) => Object.keys(ownOf(cls)).length > 0 || Object.keys(ownFlags(cls)).length > 0 || timesChanged(cls);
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
    if (how === undefined) return { ok: false, error: 'Say how: one or more ways, or none.' };
    { const bad = list(h).find((c) => !waysOf(roleId, step, cls).includes(c)); if (bad) return { ok: false, error: (WAYS_OF[roleId] || CH).includes(bad) ? whyNot(roleId, step, cls, bad) : `A ${r.name} is not reached by ${CH_SHORT[bad] === 'call' ? 'a phone call' : 'the alarm'}.` }; }
    const st = store(); const own = st.rules[cls] = st.rules[cls] || {}; const row = own[roleId] = own[roleId] || {};
    if (h === DEF[cls][roleId][step]) delete row[step]; else row[step] = h;
    if (!Object.keys(row).length) delete own[roleId]; if (!Object.keys(own).length) delete st.rules[cls];
    const SAID = { whatsapp: 'on WhatsApp', sms: 'by SMS', call: 'by a phone call', alarm: 'with the full-screen alarm', app: 'in the app', email: 'by email' }; const said = list(h).map((c) => SAID[c]); const how2 = said.length <= 1 ? said.join('') : said.slice(0, -1).join(', ') + ' and ' + said[said.length - 1];
    return done(`User Center, ${LABEL[cls]}: ${stepWord[step]} the ${r.name} is ${h === 'none' ? 'not told' : `told ${how2}`}. Every plant has it now`);
  }
  function setFlag(cls, name, on) {
    if (!CLASSES.includes(cls) || !(name in FLAG_DEF[cls])) return { ok: false, error: 'No such setting.' };
    const st = store(); const own = st.flags[cls] = st.flags[cls] || {}; if (!!on === FLAG_DEF[cls][name]) delete own[name]; else own[name] = !!on; if (!Object.keys(own).length) delete st.flags[cls];
    const SAID = { hooter: ['the plant hooter now sounds when it opens', 'the plant hooter no longer sounds when it opens'], digest: ['emails about a Caution now come as one list each morning', 'each Caution now sends its own email'], closed: ['everyone who was told about it now gets one line when it closes', 'nobody is told when it closes'] };
    return done(`User Center, ${LABEL[cls]}: ${SAID[name][on ? 0 : 1]}. Every plant has it now`);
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
  /* v8: the ways a role can be reached. A Site Admin and a Client viewer are never called and never get the alarm: they are not
     the people who walk to the equipment */
  const WAYS_OF = { siteadmin: ['whatsapp', 'sms', 'app', 'email'], client: ['whatsapp', 'sms', 'app', 'email'] };
  /* an email exists for two moments only (it opens, it is overdue), so Email is offered only there */
  /* a way is offered only where words exist for it:
       · an email for two moments, when it opens and when it is overdue;
       · a phone call for one, an Emergency when it opens (the one script there is);
       · a Caution in the app and by email only: it is the quiet severity, and no WhatsApp or SMS message is written for it;
       · a Client viewer on WhatsApp or SMS only when an Emergency opens (the one message written for a client) */
  const waysOf = (roleId, step, cls) => (WAYS_OF[roleId] || CH).filter((c) => {
    if (c === 'email' && step && step !== 'now' && step !== 'fix') return false;
    if (c === 'call' && ((cls && cls !== 'emergency') || (step && step !== 'now'))) return false;
    if (cls === 'caution' && !['app', 'email'].includes(c)) return false;
    if (roleId === 'client' && (c === 'whatsapp' || c === 'sms') && ((cls && cls !== 'emergency') || (step && step !== 'now'))) return false;
    return true; });
  const whyNot = (roleId, step, cls, c) => (c === 'email' ? 'There is no email for this moment: an email exists for when it opens and for when it is overdue.' : c === 'call' ? 'A phone call is made for one moment only: an Emergency when it opens.' : cls === 'caution' ? 'A Caution is told in the app and by email only.' : roleId === 'client' ? 'A Client viewer is messaged for one moment only: an Emergency when it opens. Otherwise the app or an email.' : `A ${roleOf(roleId).name} is not reached that way.`);
  W.V7UC = { ROLES, CLASSES, STEPS, CH, CH_LABEL, LABEL, FLAG_LABEL, DEF, rule, flags, set, setFlag, reset, changed, told, cellText, clause, who, hasClock, waysOf };

  /* ── the page ─────────────────────────────────────────────────────────────────────────────────────────── */
  const U = W.V7UI; if (!U || !U.on || !U.route || typeof document === 'undefined') return;
  const esc = U.esc; const btn = U.btn; const chip = U.chip; const SV = () => W.V7SEV; const TL = () => W.V8TELL; const MS = () => W.V8MSG;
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
  const glanceLabel = (cls, step) => (step === 'now' ? 'Opens' : step === 'start' ? 'Not started' : step === 'fix' ? 'Overdue' : 'Twice overdue');
  function glance() {
    const order = ['emergency', 'major', 'minor', 'caution']; const rules = {}; order.forEach((c) => { rules[c] = rule(c); });
    const cell = (c, r) => { const ls = STEPS.filter((st) => rules[c][r.id][st] !== 'none').map((st) => `<div class="uc-g-l"><b>${esc(glanceLabel(c, st))}:</b> ${esc(cellText(rules[c][r.id][st], true))}</div>`); return ls.length ? ls.join('') : '<span class="uc-g-none">None</span>'; };
    const t = (c) => times(c); const leg = t('major') && t('minor') && t('emergency') ? ` Not started: nobody has started it after ${fmtH(t('emergency').start)} (Emergency), ${fmtH(t('major').start)} (Major) or ${fmtH(t('minor').start)} (Minor). Overdue: not fixed after ${fmtH(t('emergency').fix)} (Emergency), ${fmtH(t('major').fix)} (Major) or ${fmtH(t('minor').fix)} (Minor). Twice overdue: twice that time. After that nobody is told again.` : '';
    return `<div class="tbl-wrap"><table class="tbl uc-glance"><thead><tr><th scope="col">Role</th>${order.map((c) => `<th scope="col" class="uc-g-${c}"><a href="#/users?sev=${c}" title="Change who is told about ${esc(LABEL[c])}">${badge(c)}</a></th>`).join('')}</tr></thead>`
      + `<tbody>${ROLES.map((r) => `<tr><th scope="row">${esc(r.name)}${r.note ? `<span class="uc-role-n">${esc(r.note)}</span>` : ''}</th>${order.map((c) => `<td data-label="${esc(LABEL[c])}">${cell(c, r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      + `<p class="uc-legend">WA is WhatsApp.${esc(leg)}</p>`;
  }
  function table(cls) {
    const ru = rule(cls); const t = times(cls); const clock = hasClock(cls);
    const tin = (k, label) => `<span class="uc-t"><input type="number" min="0.25" step="0.25" value="${esc(t[k])}" data-act="uc:time" data-cls="${cls}" data-k="${k}" aria-label="${esc(label)}, in hours"> h</span>`;
    const heads = clock
      ? [['now', 'When it opens', ''], ['start', 'Nobody has started after', tin('start', 'Nobody has started after')], ['fix', 'Overdue: not fixed after', tin('fix', 'Overdue: not fixed after')], ['twice', 'Twice overdue: still not fixed after', `<span class="uc-t uc-t-ro">${esc(fmtH(t.fix * 2))}</span>`]]
      : [['now', 'When it opens', '']];
    const cell = (r, step) => { const x = ru[r.id][step]; return `<button type="button" class="uc-cell${x === 'none' ? ' is-none' : ''}" data-act="uc:cell" data-cls="${cls}" data-role="${r.id}" data-step="${step}" title="Change how the ${esc(r.name)} is told ${esc(stepWord[step])}">${esc(cellText(x))}</button>`; };
    return `<div class="tbl-wrap"><table class="tbl uc-tbl"><thead><tr><th scope="col">Role</th>${heads.map(([, label, input]) => `<th scope="col"${input ? ' class="uc-th-t"' : ''}><span class="uc-h">${esc(label)}</span>${input}</th>`).join('')}</tr></thead>`
      + `<tbody>${ROLES.map((r) => `<tr><th scope="row">${esc(r.name)}${r.note ? `<span class="uc-role-n">${esc(r.note)}</span>` : ''}</th>${heads.map(([step, label]) => `<td data-label="${esc(label)}">${cell(r, step)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function flagsHtml(cls) {
    const f = flags(cls); const names = cls === 'caution' ? ['digest'] : ['hooter', 'closed'];
    return `<div class="uc-flags">${names.map((n) => `<label class="uc-flag"><input type="checkbox" data-act="uc:flag" data-cls="${cls}" data-name="${n}"${f[n] ? ' checked' : ''}> <span>${esc(FLAG_LABEL[n])}</span></label>`).join('')}</div>`;
  }
  function reads(cls) {
    const t = times(cls); const w = who(cls); const f = flags(cls);
    const rows = hasClock(cls)
      ? [['When it opens', w.now + '.'], [`Nobody has started after ${fmtH(t.start)}`, capit(w.start) + '.'], [`Overdue: not fixed after ${fmtH(t.fix)}`, capit(w.fix) + '.'], [`Twice overdue: still not fixed after ${fmtH(t.fix * 2)}`, capit(w.twice) + '. After that nobody is told again.'], ['When it closes', f.closed ? 'Everyone who was told about it gets one line saying so: on WhatsApp or SMS if that is how they were reached, otherwise by email, otherwise in the app. Never a call or the alarm.' : 'Nobody is told.']]
      : [['When it opens', w.now + '.'], ['After that', 'Nothing. Caution has no clock, and nobody is chased.']];
    return `<dl class="uc-reads">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`
      + (hasClock(cls) ? '<ul class="uc-rules"><li><b>Each moment is told once</b> and kept on the issue with the names, so anyone can see who knew, and when.</li><li><b>A late moment is told only while the reading is past its limits.</b> One that falls due while the reading is back inside waits for the next crossing. An Emergency that nobody has started is told on time, whatever the reading does.</li><li><b>A started issue whose reading has stayed back inside its limits for a day closes by itself.</b> The next crossing opens a new issue.</li><li><b>If the issue becomes more severe</b> the people for that severity are told, and the clock counts from that moment.</li><li><b>A message can be answered.</b> "I am on it" starts the issue in that person\'s name. "I need help" tells the level above at once: an Operator\'s call reaches the Leads, a Lead\'s call the Senior Lead.</li><li><b>A person with no verified phone</b> is told in the app: no WhatsApp, no SMS, no call.</li></ul>' : '')
      + (hasClock(cls) && !told(cls, 'now').length ? U.note(`<b>${cls === 'emergency' ? 'An' : 'A'} ${esc(LABEL[cls])} now opens with nobody told.</b> Every way is switched off for every role at "When it opens". ${flags(cls).hooter ? 'Only the plant hooter would sound' : 'An issue would open in silence'} until its next moment.`, 'warn') : '');
  }
  /* ── the day's work ───────────────────────────────────────────────────────────────────────────────────── */
  const VSS = () => W.V7VISITS;
  function dayPanel() {
    const T = TL(); if (!T) return U.note('The day\'s messages are not loaded.', 'warn'); const ru = T.dayRule();
    const tin = (slot) => `<span class="uc-t"><input type="time" value="${esc(T.dayTime(slot))}" data-act="uc:daytime" data-slot="${slot}" aria-label="${esc(T.SLOT_LABEL[slot])}, time of day"></span>`;
    const sel = (r, slot) => (r.id === 'senior' && slot === 'afternoon' ? '<span class="uc-g-none">Not sent</span>' : `<select data-act="uc:day" data-role="${r.id}" data-slot="${slot}" aria-label="${esc(`${r.name}, ${T.SLOT_LABEL[slot]}`)}"${ru[r.id][slot] === 'none' ? ' class="is-none"' : ''}>${T.HOWS.map((h) => `<option value="${h}"${ru[r.id][slot] === h ? ' selected' : ''}>${esc(T.HOW_LABEL[h])}</option>`).join('')}</select>`);
    const tbl = `<div class="tbl-wrap"><table class="tbl uc-tbl uc-day"><thead><tr><th scope="col">Role</th>${T.SLOTS.map((s) => `<th scope="col" class="uc-th-t"><span class="uc-h">${esc(T.SLOT_LABEL[s])}</span>${tin(s)}</th>`).join('')}</tr></thead>`
      + `<tbody>${T.DAY_ROLES.map((r) => `<tr><th scope="row">${esc(r.name)}</th>${T.SLOTS.map((s) => `<td data-label="${esc(T.SLOT_LABEL[s])}">${sel(r, s)}<span class="uc-day-w">${esc(T.dayWhat(r.id, s))}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const rules = '<ul class="uc-rules"><li><b>An Operator gets two messages a day at most about routine work</b>, however many jobs fall due, plus one for each task a reading raises. Jobs in one place that come round together are one visit, and the day\'s visits are one message.</li>'
      + '<li><b>Late</b> means not done a fifth of its interval after it was due, and never more than 7 days: a daily round after about 5 hours, a weekly one after a day and a half, a monthly one after 6 days. <b>Twice late</b> is twice that, and at least a day after the Lead was told.</li>'
      + '<li><b>Work that waits for the Lead\'s sign-off is not chased with the Operator.</b> A place whose open work all waits for a sign-off is left out of the morning message and the afternoon check. It is still open work, so it can become late, and then the Lead is the one told.</li>'
      + '<li><b>A Lead is told once about a place</b>, when its work has become late, and never before an Operator has had it in a morning message. A Senior Lead is told once, when it has become twice late. Nothing about routine work repeats.</li>'
      + '<li><b>A time changed here</b> applies from the next day.</li>'
      + '<li><b>Work a reading raises</b> is told to the Operator at once, on its own, and then sits in the day\'s list like any other.</li>'
      + '<li><b>A Site Admin and a Client viewer</b> get nothing about routine work.</li></ul>';
    return `<div class="uc-cls"><p class="uc-lead">Routine work follows the day. An Operator gets one message in the morning with the day's work and, only when something is left, one check in the afternoon. Nothing else reminds.</p>${tbl}<h3 class="uc-sub">What this reads as</h3>${rules}`
      + `<p class="uc-foot">${T.dayChanged() ? `${chip('Changed', { tone: 'changed' })} ${btn('Back to the starting set', { act: 'uc:dayreset', small: true, kind: 'ghost' })}` : `${chip('Starting set', { tone: 'muted' })}`}</p></div>`;
  }
  /* ── the messages themselves ──────────────────────────────────────────────────────────────────────────── */
  function msgPanel(lang) {
    const m = MS(); if (!m) return U.note('The message list is not loaded.', 'warn');
    const tabs = U.filters(m.LANGS.map(([id, name]) => ({ label: name, href: '#/users?view=messages&lang=' + id, on: id === lang })));
    const ways = (x) => arr(x.ways).map((w) => chip(CH_LABEL[w] || w, { tone: 'muted' })).join(' ');
    const one = (x) => `<li class="uc-m"><div class="uc-m-h"><b>${esc(x.when)}</b><span class="uc-m-to">to ${esc(x.to)}</span>${ways(x)}</div>${m.bubble(x.id, null, lang)}${x.sms ? `<details class="uc-m-sms"><summary>As an SMS</summary>${m.bubble(x.id, null, lang, { way: 'sms' })}</details>` : ''}</li>`;
    const groups = []; m.LIST.forEach((x) => { let g = groups.find((y) => y.name === x.group); if (!g) groups.push(g = { name: x.group, xs: [] }); g.xs.push(x); });
    const call = `<li class="uc-m"><div class="uc-m-h"><b>${esc(m.VOICE.when)}: the phone call</b><span class="uc-m-to">to ${esc(m.VOICE.to)}</span></div>${m.bubble(m.VOICE.id, null, lang)}<p class="muted small">Said twice. A key press does what the reply buttons do.</p></li>`;
    const mails = m.EMAIL.map((x) => `<li class="uc-m"><div class="uc-m-h"><b>${esc(x.when)}</b><span class="uc-m-to">to ${esc(x.to)}</span>${chip('Email', { tone: 'muted' })}</div>${m.bubble(x.id, null, 'en')}</li>`).join('');
    return `<div class="uc-cls"><p class="uc-lead">The words of every message, as they land on a phone. The values shown are samples; real ones are filled in when it is sent. A person gets it in the language they chose.</p>${tabs}`
      + groups.map((g) => `<h3 class="uc-sub">${esc(g.name)}</h3><ul class="uc-ms">${g.xs.map(one).join('')}${g.name === 'Issue' ? call : ''}</ul>`).join('')
      + `<h3 class="uc-sub">By email</h3><ul class="uc-ms">${mails}</ul>`
      + `<p class="uc-foot muted small">${lang === 'en' ? '' : 'This translation is a first draft: it needs a native reader before it is submitted. '}Every WhatsApp message here is a Utility template: it is about the reader's own plant, says what happened and what to do, and carries nothing else. Emails are in English for now.</p></div>`;
  }
  /* ── people ───────────────────────────────────────────────────────────────────────────────────────────── */
  /* ── v8: People. A plant's people are kept here: who, role, how each is reached, the language of their messages ── */
  const P_ROLES = [['l1', 'Operator'], ['l3', 'Lead'], ['l4', 'Senior Lead'], ['regular', 'Client viewer']];
  const P_WAYS = [['whatsapp', 'WhatsApp', 'On WhatsApp'], ['sms', 'SMS', 'By SMS'], ['app', 'In the app only', 'In the app only']];
  const P_LANGS = [['en', 'English'], ['hi', 'Hindi'], ['mr', 'Marathi'], ['ta', 'Tamil']];
  const pLabel = (set, id) => (set.find((x) => x[0] === id) || [])[1] || id;
  const isAdmin = (x) => !!x && arr((ROLES.find((r) => r.id === 'siteadmin') || {}).grants).includes(x.grant);
  /* what a person is told follows from the role: one line for each severity, and one for routine work */
  function toldBy(roleKey, admin) {
    const ids = ROLES.filter((r) => arr(r.keys).includes(roleKey)).map((r) => r.id); if (admin && roleKey !== 'regular') ids.push('siteadmin'); if (!ids.length) return '';
    const lines = ['emergency', 'major', 'minor', 'caution'].map((c) => { const ru = rule(c);
      const ms = STEPS.map((st) => { const ways = []; ids.forEach((id) => list(ru[id][st]).forEach((w) => { if (!ways.includes(w)) ways.push(w); })); return ways.length ? `${glanceLabel(c, st)}: ${cellText(ways.join('+'), false)}` : null; }).filter(Boolean);
      return `<li>${badge(c)} <span>${ms.length ? esc(ms.join(' · ')) : '<span class="muted">Not told</span>'}</span></li>`; });
    const T = TL(); const dr = T && arr(T.DAY_ROLES).find((r) => r.key === roleKey); let day = '';
    if (T && dr) { const ru = T.dayRule()[dr.id] || {}; const on = arr(T.SLOTS).filter((s) => ru[s] && ru[s] !== 'none' && !(dr.id === 'senior' && s === 'afternoon')).map((s) => `${T.SLOT_LABEL[s]}: ${ru[s] === 'app' ? 'in the app' : 'WhatsApp or SMS'}`); day = `<li><b class="pp-day">Routine work</b> <span>${on.length ? esc(on.join(' · ')) : '<span class="muted">Not told</span>'}</span></li>`; }
    return `<ul class="pp-told">${lines.join('')}${day}</ul>`;
  }
  const toldNote = (roleKey, admin) => `<p class="pp-h">What ${esc(pLabel(P_ROLES, roleKey) === 'Operator' ? 'an' : 'a')} ${esc(pLabel(P_ROLES, roleKey))}${admin && roleKey !== 'regular' ? ' who is also a Site Admin' : ''} is told</p>${toldBy(roleKey, admin)}<p class="muted small">Set by role, for every plant: change it under <a href="#/users">Issues</a> and <a href="#/users?view=day">The day's work</a>. Where the role is told on WhatsApp or SMS, this person gets it the way chosen above.</p>`;
  function peoplePanel(focus) {
    const v = V(); let plants = arr(safeCall(() => v.plants(), [])); if (focus && plants.some((p) => p.key === focus)) plants = plants.filter((p) => p.key === focus).concat(plants.filter((p) => p.key !== focus));
    const row = (key, x) => `<tr><th scope="row">${esc(x.name)}${x.sample ? ` ${chip('Sample', { tone: 'muted', title: 'Added to stand in for a real person. Change the name, or take them off' })}` : ''}</th><td data-label="Role">${esc(x.roleLabel || x.role)}${isAdmin(x) ? ', and Site Admin' : ''}</td><td data-label="Reached">${esc((P_WAYS.find((w) => w[0] === x.way) || P_WAYS[2])[2])}</td><td data-label="Language">${esc(pLabel(P_LANGS, x.lang))}</td><td class="pp-act">${btn('Change', { act: 'uc:pp-edit', data: { plant: key, id: x.id }, small: true, kind: 'ghost', title: `Change ${x.name}` })}</td></tr>`;
    const cards = plants.map((p) => { const ppl = arr(safeCall(() => v.people(p.key), [])); const gap = TL() ? arr(safeCall(() => TL().nobody(p.key), [])) : [];
      const tbl = ppl.length ? `<div class="tbl-wrap"><table class="tbl pp-tbl"><thead><tr><th scope="col">Person</th><th scope="col">Role</th><th scope="col">Reached</th><th scope="col">Language</th><th scope="col"><span class="sr-only">Change</span></th></tr></thead><tbody>${ppl.map((x) => row(p.key, x)).join('')}</tbody></table></div>` : '<p class="ov-none">Nobody yet. A plant needs an Operator and a Lead who can be reached before it can go Live.</p>';
      return U.card({ title: p.name, sub: ppl.length ? `${ppl.length} ${ppl.length === 1 ? 'person' : 'people'}` : 'Nobody is assigned yet', body: tbl + (gap.length ? `<p class="uc-gap">${chip('Reaches nobody here', { tone: 'warn' })} ${esc(gap.map((g) => `no ${g.role}`).join(', '))}. ${gap.reduce((n, g) => n + g.cells.length, 0)} moments tell nobody at this plant.</p>` : ''),
        actions: [btn('Add a person', { act: 'uc:pp-edit', data: { plant: p.key }, kind: 'secondary', small: true }), btn('What they were sent', { href: '#/p/' + encodeURIComponent(p.key) + '/messages', kind: 'ghost', small: true })], cls: 'p7-compact pp-card' + (p.key === focus ? ' is-focus' : '') }); }).join('');
    return `<div class="uc-cls"><p class="uc-lead">Who is at each plant, how each is reached and the language of their messages. What a person is told follows from their role, so it is set once under Issues and The day's work, and a person only needs a role here.</p><div class="p7-cards pp-cards">${cards}</div></div>`;
  }
  W.V7UC.toldBy = toldBy;
  const VIEWS = [['issues', 'Issues'], ['day', 'The day\'s work'], ['messages', 'Messages'], ['people', 'People']];
  function page(params) {
    const q = (params && params._q) || {}; const cls = CLASSES.includes(q.sev) ? q.sev : 'major'; const view = VIEWS.some((x) => x[0] === q.view) ? q.view : 'issues';
    const lang = MS() && MS().LANGS.some((l) => l[0] === q.lang) ? q.lang : 'en';
    const kinds = `<div class="uc-kind">${U.filters(VIEWS.map(([id, label]) => ({ label, href: id === 'issues' ? '#/users?sev=' + cls : '#/users?view=' + id, on: id === view })))}</div>`;
    const tabs = U.filters(CLASSES.map((c) => ({ label: LABEL[c], href: '#/users?sev=' + c, on: c === cls })));
    const SUB = { issues: 'Who is told about an issue, how, and when. By role and by severity.', day: 'What a person is sent about routine work, and when.', messages: 'What each message says.', people: 'Who is at each plant, how each is reached, and in which language.' };
    const inner = view === 'day' ? dayPanel() : view === 'messages' ? msgPanel(lang) : view === 'people' ? peoplePanel(q.plant || null)
      : `<h3 class="uc-sub uc-sub-1">Who is told, at a glance</h3>${glance()}<h3 class="uc-sub">Change one severity</h3>` + tabs + `<div class="uc-cls"><p class="uc-lead">${badge(cls)} ${esc(LEAD[cls])}</p>`
        + table(cls) + flagsHtml(cls)
        + `<h3 class="uc-sub">What this reads as</h3>${reads(cls)}`
        + `<p class="uc-foot">${changed(cls) ? `${chip('Changed', { tone: 'changed' })} ${btn('Back to the starting set', { act: 'uc:reset', data: { cls }, small: true, kind: 'ghost' })}` : `${chip('Starting set', { tone: 'muted' })}`}</p></div>`;
    const body = U.card({ title: 'Notifications', sub: SUB[view], cls: 'uc-card', body: kinds + inner })
      + (view === 'issues' ? U.note('A change here applies at once at every plant. A plant may keep its own two times on its Alerts & Tasks page; who is told is the same everywhere. A person told on WhatsApp or by SMS who has no verified phone is told in the app instead. During set-up nothing is sent at all, except an Emergency at a plant that has been Live, which still reaches its Leads. To see what a plant\'s people were actually sent, open its Messages page.', 'quiet') : '');
    return U.page({ title: 'User Center', sub: 'Who is told, how, and when. Set once, for every plant. Only a Global Admin changes it.', body, cls: 'pg-uc' });
  }
  function safeCall(fn, d) { try { const r = fn(); return r == null ? d : r; } catch (e) { return d; } }
  const say = (r, ok) => { U.toast(r.ok ? ok : r.error); return undefined; };
  /* one cell: every way that role is told at that moment, ticked in a small window */
  let CE = null;
  U.on('uc:cell', (el) => {
    const cls = el.getAttribute('data-cls'); const role = el.getAttribute('data-role'); const step = el.getAttribute('data-step'); const r = roleOf(role); if (!CLASSES.includes(cls) || !r || !STEPS.includes(step)) return false;
    const cur = list(rule(cls)[role][step]); CE = { cls, role, step }; const offered = waysOf(role, step, cls); const gone = (WAYS_OF[role] || CH).filter((c) => !offered.includes(c)); const whys = [...new Set(gone.map((c) => whyNot(role, step, cls, c)))];
    U.modal({ title: `${r.name} · ${LABEL[cls]} · ${stepWord[step]}`,
      body: `<p class="la-n">How the ${esc(r.name)} is told ${esc(stepWord[step])}. Tick every way that applies. With none ticked the ${esc(r.name)} is not told.${(WAYS_OF[role] || CH).length < CH.length ? ` A ${esc(r.name)} is never called and never gets the alarm.` : ''}</p>${whys.length ? `<p class="la-n muted">${esc(whys.join(' '))}</p>` : ''}<div class="uc-chs">${offered.map((c) => `<label class="uc-ch"><input type="checkbox" name="uc-ch" value="${c}"${cur.includes(c) ? ' checked' : ''}> <span>${esc(CH_LABEL[c])}</span></label>`).join('')}</div>`,
      foot: btn('Cancel', { act: 'ui:close', data: { what: 'modal' }, kind: 'ghost' }) + btn('Save', { act: 'uc:cell-save', kind: 'primary' }) });
    return false;
  });
  U.on('uc:cell-save', () => {
    if (!CE) return false; const ways = Array.prototype.slice.call(document.querySelectorAll('input[name="uc-ch"]:checked')).map((e) => e.value); const E = CE; const r = set(E.cls, E.role, E.step, ways);
    if (!r.ok) { U.toast(r.error); return false; } CE = null; U.closeModal(true); U.toast(`Saved. ${capit(stepWord[E.step])}: ${clause(E.cls, E.step)}.`); return undefined;
  });
  U.on('uc:flag', (el) => { const cls = el.getAttribute('data-cls'); return say(setFlag(cls, el.getAttribute('data-name'), el.checked), 'Saved.'); });
  /* back to the starting set: who is told, the settings under the table, and the two times */
  U.on('uc:reset', (el) => { const cls = el.getAttribute('data-cls'); const r = reset(cls); if (r.ok && timesChanged(cls) && SV() && SV().DEF && SV().DEF[cls]) SV().setLib(cls, SV().DEF[cls]); return say(r, `${LABEL[cls]}: back to the starting set, times included.`); });
  U.on('uc:time', (el) => {
    const cls = el.getAttribute('data-cls'); const k = el.getAttribute('data-k'); const S7 = SV(); if (!S7 || !hasClock(cls)) return false;
    const cur = S7.lib(cls); const next = { start: cur.start, fix: cur.fix }; next[k] = el.value;
    const r = S7.setLib(cls, next); if (!r.ok) { U.toast(r.error); return undefined; }
    U.toast(`Saved. ${LABEL[cls]}: ${S7.sentence(cls, S7.lib(cls))}${S7.saidNow ? S7.saidNow(r.sent) : ''}`); return undefined;
  });
  U.on('uc:day', (el) => say(TL().setDay(el.getAttribute('data-role'), el.getAttribute('data-slot'), el.value), 'Saved. Every plant has it now.'));
  U.on('uc:daytime', (el) => say(TL().setDayTime(el.getAttribute('data-slot'), el.value), 'Saved. Every plant has it now.'));
  U.on('uc:dayreset', () => say(TL().resetDay(), 'The day\'s work: back to the starting set.'));
  /* v8: a person of a plant, added or changed in a small window */
  let PE = null;
  const ppVals = () => { const g = (id) => document.getElementById(id); const way = document.querySelector('input[name="pp-way"]:checked'); return { name: g('pp-name') ? g('pp-name').value : '', role: g('pp-role') ? g('pp-role').value : 'l1', admin: !!(g('pp-admin') && g('pp-admin').checked), way: way ? way.value : 'whatsapp', lang: g('pp-lang') ? g('pp-lang').value : 'en' }; };
  U.on('uc:pp-edit', (el) => {
    const key = el.getAttribute('data-plant'); const id = el.getAttribute('data-id') || null; const v = V(); const pl = arr(safeCall(() => v.plants(), [])).find((p) => p.key === key); if (!pl) return false;
    const cur = id ? arr(safeCall(() => v.people(key), [])).find((x) => x.id === id) : null; if (id && !cur) return false; PE = { key, id, name: cur ? cur.name : null, plant: pl.name };
    const x = cur || { name: '', role: 'l1', way: 'whatsapp', lang: 'en' }; const adm = isAdmin(cur);
    const body = U.field({ label: 'Name', html: `<input type="text" id="pp-name" value="${esc(x.name)}" maxlength="60" autocomplete="off">`, hint: 'As it is written in messages and on an issue.' })
      + U.field({ label: 'Role', html: `<select id="pp-role" data-act="uc:pp-role">${P_ROLES.map(([k, n]) => `<option value="${k}"${x.role === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` })
      + `<label class="uc-ch pp-adm"><input type="checkbox" id="pp-admin" data-act="uc:pp-role"${adm ? ' checked' : ''}> <span>Also a Site Admin<span class="pp-sub">Told what the Site Admin row says as well. Not for a Client viewer.</span></span></label>`
      + U.field({ label: 'Reached', html: `<div class="uc-chs" role="radiogroup" aria-label="Reached">${P_WAYS.map(([k, n]) => `<label class="uc-ch"><input type="radio" name="pp-way" value="${k}"${x.way === k ? ' checked' : ''}> <span>${esc(n)}</span></label>`).join('')}</div>`, hint: 'The phone number and its check are held with the person\'s account. A person reached in the app only gets every message there, with no WhatsApp, SMS or call.' })
      + U.field({ label: 'Language of their messages', html: `<select id="pp-lang">${P_LANGS.map(([k, n]) => `<option value="${k}"${x.lang === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`, hint: 'WhatsApp, SMS and calls go out in this language. Emails are in English.' })
      + `<div class="pp-box" id="pp-told">${toldNote(x.role, adm)}</div>`;
    U.modal({ title: cur ? `${cur.name} · ${pl.name}` : `Add a person to ${pl.name}`, body,
      foot: (cur ? btn('Take off this plant', { act: 'uc:pp-remove', kind: 'ghost', cls: 'pp-rm' }) : '') + btn('Cancel', { act: 'ui:close', data: { what: 'modal' }, kind: 'ghost' }) + btn(cur ? 'Save' : 'Add', { act: 'uc:pp-save', kind: 'primary' }) });
    return false;
  });
  U.on('uc:pp-role', () => { const box = document.getElementById('pp-told'); const o = ppVals(); const a = document.getElementById('pp-admin'); if (a) { a.disabled = o.role === 'regular'; if (a.disabled) a.checked = false; } if (box) box.innerHTML = toldNote(o.role, o.admin && o.role !== 'regular'); return false; });
  const gapSaid = (key) => { const gap = TL() ? arr(safeCall(() => TL().nobody(key), [])) : []; return gap.length ? ` This plant now has ${gap.map((g) => `no ${g.role}`).join(' and ')} to tell.` : ''; };
  U.on('uc:pp-save', () => {
    if (!PE) return false; const E = PE; const o = ppVals(); const r = V().savePerson(E.key, E.id, o); if (!r.ok) { U.toast(r.error); return false; }
    PE = null; U.closeModal(true); U.toast(`${E.id ? 'Saved' : 'Added'}. ${o.name.replace(/\s+/g, ' ').trim()}: ${pLabel(P_ROLES, o.role)}${o.admin ? ' and Site Admin' : ''} at ${E.plant}, ${(P_WAYS.find((w) => w[0] === o.way) || P_WAYS[2])[2].toLowerCase().replace('whatsapp', 'WhatsApp').replace('sms', 'SMS')}, in ${pLabel(P_LANGS, o.lang)}.${gapSaid(E.key)}`); return undefined;
  });
  U.on('uc:pp-remove', () => {
    if (!PE || !PE.id) return false; const E = PE;
    U.confirm({ title: `Take ${E.name} off ${E.plant}?`, body: `${E.name} is told nothing more from this plant, and is no longer offered as the person who started or closed an issue. What they were sent, and what they did, stays on record.`, ok: 'Take off this plant', kind: 'danger',
      onOk: () => { const r = V().removePerson(E.key, E.id); PE = null; U.toast(r.ok ? `${E.name} is off ${E.plant}.${gapSaid(E.key)}` : r.error); } });
    return false;
  });
  U.route('users', page);
}());
