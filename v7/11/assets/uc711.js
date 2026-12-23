/* v7/11 · uc711.js — a stand-in User Center: who is told about an issue, how, and when.
   The product's User Center owns people and how each is reached. This prototype had only a read-only list of them. This file adds
   the part the configuration needs a home for: notifications by role and by severity.
     · Severity is Caution, Minor or Major. Emergency is a class of its own here: a Major issue from an alert marked Emergency.
     · For each of the four, every role has four moments: when the issue opens, when nobody has started it after a time, when it is
       not fixed after a time, and the reminder that repeats after that. At each moment a role is not told, or is told in the app,
       on WhatsApp, by a phone call or by email.
     · The three times (start, fix, repeat) are the severity timeline that sev78.js already keeps: this page is where they are set.
       A plant may still keep its own times on its Alerts & Tasks page.
   Set once, for every plant. Everything else that says who is told reads from here: the issue page, the limits sheet, the help
   beside an alert, the engine's list of people told, and the phone.
   window.V7UC = { ROLES, CLASSES, STEPS, HOW, LABEL, rule(cls), flags(cls), set(cls, role, step, how), setFlag(cls, name, on),
                   reset(cls), changed(cls), told(cls, step) → [{ role, key, name, how }], clause(cls, step), who(cls) } */
(function () {
  'use strict';
  const W = window; const V = () => W.V7; const arr = (x) => (Array.isArray(x) ? x : []);
  const ROLES = [{ id: 'operator', key: 'l1', name: 'Operator' }, { id: 'lead', key: 'l3', name: 'Lead' }, { id: 'senior', key: 'l4', name: 'Senior Lead' },
    { id: 'nonop', key: 'regular', name: 'Regular Non-op' }, { id: 'seniornonop', key: 'seniornonop', name: 'Senior Non-op' }];
  const CLASSES = ['caution', 'minor', 'major', 'emergency'];
  const LABEL = { caution: 'Caution', minor: 'Minor', major: 'Major', emergency: 'Emergency' };
  const STEPS = ['now', 'start', 'fix', 'repeat'];
  const HOW = ['none', 'app', 'whatsapp', 'call', 'email'];
  const HOW_LABEL = { none: 'Not told', app: 'In the app', whatsapp: 'WhatsApp', call: 'Phone call', email: 'Email' };
  const R = (now, start, fix, repeat) => ({ now: now || 'none', start: start || 'none', fix: fix || 'none', repeat: repeat || 'none' });
  /* the starting set: what the fixed rule said until now, written as a table. A first draft, to confirm */
  const DEF = {
    caution: { operator: R('app'), lead: R('app'), senior: R(), nonop: R(), seniornonop: R() },
    minor: { operator: R('whatsapp'), lead: R('app', 'whatsapp'), senior: R('none', 'none', 'whatsapp', 'whatsapp'), nonop: R('none', 'none', 'email'), seniornonop: R('none', 'none', 'email') },
    major: { operator: R('whatsapp'), lead: R('whatsapp', 'whatsapp'), senior: R('none', 'none', 'whatsapp', 'whatsapp'), nonop: R('none', 'none', 'email'), seniornonop: R('none', 'none', 'email') },
    emergency: { operator: R('call', 'none', 'call'), lead: R('call', 'call', 'call', 'call'), senior: R('call', 'call', 'call', 'call'), nonop: R('none', 'none', 'email'), seniornonop: R('none', 'none', 'email') },
  };
  const FLAG_DEF = { caution: { alarm: false, hooter: false, digest: true }, minor: { alarm: false, hooter: false, digest: false }, major: { alarm: true, hooter: false, digest: false }, emergency: { alarm: true, hooter: true, digest: false } };
  const FLAG_LABEL = { alarm: 'Full-screen alarm on the phone of everyone told when it opens', hooter: 'The plant hooter sounds when it opens', digest: 'It is also listed in the morning email' };
  const hasClock = (cls) => cls !== 'caution';
  function store() { const S = V().S; if (!S.uc || typeof S.uc !== 'object') S.uc = {}; if (!S.uc.rules) S.uc.rules = {}; if (!S.uc.flags) S.uc.flags = {}; return S.uc; }
  const peek = () => { try { return (V().S && V().S.uc) || {}; } catch (e) { return {}; } };
  function rule(cls) { const own = (peek().rules || {})[cls] || {}; const out = {}; ROLES.forEach((r) => { out[r.id] = { ...DEF[cls][r.id], ...(own[r.id] || {}) }; if (!hasClock(cls)) { out[r.id].start = out[r.id].fix = out[r.id].repeat = 'none'; } }); return out; }
  function flags(cls) { return { ...FLAG_DEF[cls], ...((peek().flags || {})[cls] || {}) }; }
  const changed = (cls) => { const u = peek(); return !!((u.rules || {})[cls] && Object.keys(u.rules[cls]).length) || !!((u.flags || {})[cls] && Object.keys(u.flags[cls]).length); };
  const roleOf = (id) => ROLES.find((r) => r.id === id) || null;
  const stepWord = { now: 'when it opens', start: 'when nobody has started it', fix: 'when it is not fixed', repeat: 'on the repeating reminder' };
  function done(text) { try { V().log(null, text, 'config'); if (V().touch) V().touch(); if (V().persist) V().persist(); } catch (e) { /* not saved */ } return { ok: true }; }
  function set(cls, roleId, step, how) {
    const r = roleOf(roleId); if (!CLASSES.includes(cls) || !r || !STEPS.includes(step) || !HOW.includes(how)) return { ok: false, error: 'That is not a notification this page has.' };
    if (!hasClock(cls) && step !== 'now') return { ok: false, error: 'Caution has no clock: it is only told when it opens.' };
    const st = store(); const own = st.rules[cls] = st.rules[cls] || {}; const row = own[roleId] = own[roleId] || {};
    if (how === DEF[cls][roleId][step]) delete row[step]; else row[step] = how;
    if (!Object.keys(row).length) delete own[roleId]; if (!Object.keys(own).length) delete st.rules[cls];
    return done(`User Center, ${LABEL[cls]}: the ${r.name} is ${how === 'none' ? 'not told' : `told ${HOW_WORD[how]}`} ${stepWord[step]}. Every plant has it now`);
  }
  function setFlag(cls, name, on) {
    if (!CLASSES.includes(cls) || !(name in FLAG_DEF[cls])) return { ok: false, error: 'No such setting.' };
    const st = store(); const own = st.flags[cls] = st.flags[cls] || {}; if (!!on === FLAG_DEF[cls][name]) delete own[name]; else own[name] = !!on; if (!Object.keys(own).length) delete st.flags[cls];
    return done(`User Center, ${LABEL[cls]}: ${FLAG_LABEL[name].charAt(0).toLowerCase() + FLAG_LABEL[name].slice(1)} is ${on ? 'on' : 'off'}. Every plant has it now`);
  }
  function reset(cls) { const st = store(); delete st.rules[cls]; delete st.flags[cls]; return done(`User Center, ${LABEL[cls]}: who is told is back to the starting set`); }
  /* who is told at one moment: [{ role, key, name, how }] */
  function told(cls, step) { if (!CLASSES.includes(cls)) return []; const ru = rule(cls); return ROLES.map((r) => ({ role: r.id, key: r.key, name: r.name, how: ru[r.id][step] })).filter((x) => x.how && x.how !== 'none'); }
  const HOW_WORD = { app: 'in the app', whatsapp: 'on WhatsApp', call: 'by a phone call', email: 'by email' };
  const and = (xs) => (xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);
  /* one moment in words, as a clause that can follow a colon: "the Lead is told on WhatsApp, and the Senior Non-op gets an email" */
  function clause(cls, step) {
    const ts = told(cls, step); if (!ts.length) return step === 'repeat' ? 'nobody is reminded' : 'nobody is told';
    const by = {}; ts.forEach((t) => { (by[t.how] = by[t.how] || []).push('the ' + t.name); });
    const part = (how) => { const ns = by[how]; if (!ns) return ''; const one = ns.length === 1; const who = and(ns);
      return how === 'call' ? `${who} ${one ? 'is' : 'are'} called` : how === 'whatsapp' ? `${who} ${one ? 'is' : 'are'} told on WhatsApp` : how === 'app' ? `${who} ${one ? 'sees' : 'see'} it in the app` : `${who} ${one ? 'gets' : 'get'} an email`; };
    let s = ['call', 'whatsapp', 'app', 'email'].map(part).filter(Boolean).join(', and ');
    if (step === 'now') { const f = flags(cls); if (f.alarm) s += ', with a full-screen alarm'; if (f.hooter) s += ', and the plant hooter sounds'; if (f.digest) s += ', and it is listed in the morning email'; }
    return s;
  }
  const capit = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /* the four moments, in the shape the timeline module has always used: `now` starts a sentence, the rest follow a colon */
  const who = (cls) => ({ now: capit(clause(cls, 'now')), start: clause(cls, 'start'), fix: clause(cls, 'fix'), repeat: clause(cls, 'repeat') });
  W.V7UC = { ROLES, CLASSES, STEPS, HOW, HOW_LABEL, LABEL, FLAG_LABEL, DEF, rule, flags, set, setFlag, reset, changed, told, clause, who, hasClock };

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
  function table(cls) {
    const ru = rule(cls); const t = times(cls); const clock = hasClock(cls);
    const tin = (k, label) => `<span class="uc-t"><input type="number" min="0.25" step="0.25" value="${esc(t[k])}" data-act="uc:time" data-cls="${cls}" data-k="${k}" aria-label="${esc(label)}, in hours"> h</span>`;
    const heads = clock
      ? [['now', 'When it opens', ''], ['start', 'Nobody has started after', tin('start', 'Nobody has started after')], ['fix', 'Not fixed after', tin('fix', 'Not fixed after')], ['repeat', 'Then reminded every', tin('repeat', 'Then reminded every')]]
      : [['now', 'When it opens', '']];
    const sel = (r, step) => `<select data-act="uc:set" data-cls="${cls}" data-role="${r.id}" data-step="${step}" aria-label="${esc(`${r.name}, ${stepWord[step]}`)}"${ru[r.id][step] === 'none' ? ' class="is-none"' : ''}>${HOW.map((h) => `<option value="${h}"${ru[r.id][step] === h ? ' selected' : ''}>${esc(HOW_LABEL[h])}</option>`).join('')}</select>`;
    return `<div class="tbl-wrap"><table class="tbl uc-tbl"><thead><tr><th scope="col">Role</th>${heads.map(([, label, input]) => `<th scope="col"${input ? ' class="uc-th-t"' : ''}><span class="uc-h">${esc(label)}</span>${input}</th>`).join('')}</tr></thead>`
      + `<tbody>${ROLES.map((r) => `<tr><th scope="row">${esc(r.name)}</th>${heads.map(([step, label]) => `<td data-label="${esc(label)}">${sel(r, step)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function flagsHtml(cls) {
    const f = flags(cls); const names = cls === 'caution' ? ['digest'] : ['alarm', 'hooter'];
    return `<div class="uc-flags">${names.map((n) => `<label class="uc-flag"><input type="checkbox" data-act="uc:flag" data-cls="${cls}" data-name="${n}"${f[n] ? ' checked' : ''}> <span>${esc(FLAG_LABEL[n])}</span></label>`).join('')}</div>`;
  }
  function reads(cls) {
    const t = times(cls); const w = who(cls);
    const rows = hasClock(cls)
      ? [['When it opens', w.now + '.'], [`Nobody has started after ${fmtH(t.start)}`, capit(w.start) + '.'], [`Not fixed after ${fmtH(t.fix)}`, capit(w.fix) + '.'], [`After that, every ${fmtH(t.repeat)} until it is fixed`, capit(w.repeat) + '.']]
      : [['When it opens', w.now + '.'], ['After that', 'Nothing. Caution has no clock, and it never reminds.']];
    return `<dl class="uc-reads">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  }
  function page(params) {
    const q = (params && params._q) || {}; const cls = CLASSES.includes(q.sev) ? q.sev : 'major'; const v = V();
    const tabs = U.filters(CLASSES.map((c) => ({ label: LABEL[c], href: '#/users?sev=' + c, on: c === cls })));
    const body = U.card({
      title: 'Notifications', sub: 'Who is told about an issue, how, and when. By role and by severity, set once for every plant.', cls: 'uc-card',
      body: tabs + `<div class="uc-cls"><p class="uc-lead">${badge(cls)} ${esc(LEAD[cls])}</p>`
        + table(cls) + flagsHtml(cls)
        + `<h3 class="uc-sub">What this reads as</h3>${reads(cls)}`
        + `<p class="uc-foot">${changed(cls) ? `${chip('Changed', { tone: 'changed' })} ${btn('Back to the starting set', { act: 'uc:reset', data: { cls }, small: true, kind: 'ghost' })}` : `${chip('Starting set', { tone: 'muted' })} <span class="muted small">A first draft, to confirm.</span>`}</p></div>`,
    })
      + U.note('A change here applies at once at every plant. A plant may keep its own three times on its Alerts & Tasks page, under Rules for the whole plant; who is told is the same everywhere. A late task is chased by criticality, which is set in the Library. During set-up nothing is sent at all, except an emergency at a plant that has been Live.', 'quiet')
      + U.section('People', `<div class="p7-cards">${arr(safeCall(() => v.plants(), [])).map((p) => { const ppl = arr(safeCall(() => v.people(p.key), []));
        return U.card({ title: p.name, sub: ppl.length ? `${ppl.length} ${ppl.length === 1 ? 'person' : 'people'}` : 'Nobody is assigned yet', body: ppl.length ? `<ul class="p7-lines">${ppl.map((x) => `<li><b>${esc(x.name)}</b> · ${esc(x.roleLabel || x.role)} <span class="muted">(${x.reachable ? esc(x.channel) : 'no verified phone: in the app only'})</span></li>`).join('')}</ul>` : '', actions: [btn('Open the plant', { href: '#/p/' + encodeURIComponent(p.key), kind: 'ghost', small: true })], cls: 'p7-compact' }); }).join('')}</div>`,
        { sub: 'Who is assigned to each plant and how each is reached. People are added in the product\'s User Center; this prototype only lists them. A person told on WhatsApp who has no verified phone is told in the app instead.' });
    return U.page({ title: 'User Center', sub: 'A stand-in for the product\'s User Center, so that who is told has one place to be set.', body, cls: 'pg-uc' });
  }
  function safeCall(fn, d) { try { const r = fn(); return r == null ? d : r; } catch (e) { return d; } }
  const say = (r, ok) => { U.toast(r.ok ? ok : r.error); return undefined; };
  U.on('uc:set', (el) => { const cls = el.getAttribute('data-cls'); const role = el.getAttribute('data-role'); const step = el.getAttribute('data-step'); const r = set(cls, role, step, el.value); return say(r, `Saved. ${capit(stepWord[step])}: ${clause(cls, step)}.`); });
  U.on('uc:flag', (el) => { const cls = el.getAttribute('data-cls'); return say(setFlag(cls, el.getAttribute('data-name'), el.checked), 'Saved.'); });
  U.on('uc:reset', (el) => { const cls = el.getAttribute('data-cls'); return say(reset(cls), `${LABEL[cls]}: back to the starting set.`); });
  U.on('uc:time', (el) => {
    const cls = el.getAttribute('data-cls'); const k = el.getAttribute('data-k'); const S7 = SV(); if (!S7 || !hasClock(cls)) return false;
    const cur = S7.lib(cls); const next = { start: cur.start, fix: cur.fix, repeat: cur.repeat }; next[k] = el.value;
    const r = S7.setLib(cls, next); if (!r.ok) { U.toast(r.error); return undefined; }
    U.toast(`Saved. ${LABEL[cls]}: ${S7.sentence(cls, S7.lib(cls))}`); return undefined;
  });
  U.route('users', page);
}());
