/* v8 · tell8.js: what each person is sent, and when.
   Two kinds of message reach a person.
     · About an issue: when it opens, and at three later moments if it stays open (core7.js records each with the names, and keeps
       with each what the message said at that moment). The table of who is told lives in the User Center (uc711.js).
     · About routine work: it follows the day, not a ladder of reminders. An Operator gets ONE message each morning with the day's
       work and, only when work due today is left, ONE check in the afternoon. A Lead hears of a place once, when its work has
       become late: in the next morning's message (the same afternoon when the process is Critical). A Senior Lead hears of it
       once, when it has become twice late. Nothing about routine work repeats.
       Work a reading raises is told to the Operator at once, on its own.
   Late: not done a fifth of its interval after it was due, never more than 7 days (core7.js, one rule), and never before an
   Operator has had it in a morning message. Twice late: twice that, and at least a day after the Lead was told.
   Everything sent is kept as it was sent, so a plant has a page that shows what each person received in the last 7 days. A plant
   being set up sends nothing: its page shows what the alerts on trial would have sent.
   window.V8TELL = { DAY_ROLES, SLOTS, dayRule(), setDay(role, slot, how), dayTime(slot), setDayTime(slot, 'HH:MM'), dayChanged(), resetDay(),
                     dayWhat(role, slot), settle(key), sent(key, { days }), would(key, days), byPerson(key, days, list), nobody(key),
                     nextStep(key, iss), issueVars(key, iss, lang, entry), visits(key), visitState(key, v), countBetween(key, from, to),
                     issueCard(key, iss) } */
(function () {
  'use strict';
  const W = window; const V = () => W.V7; const M = () => W.V8MSG; const arr = (x) => (Array.isArray(x) ? x : []);
  const MIN = 60000; const HOUR = 3600000; const DAY = 86400000; const OFF = 5.5 * HOUR;   /* the plants keep Indian time */
  const call = (fn, d) => { try { const r = fn(); return r == null ? d : r; } catch (e) { return d; } };
  /* a place is said as its tag and the plant's own name for it, unless the name is only the tag again ("UF-1", "UF - 1") */
  const plain = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); const tagName = (tag, name) => `${tag}${name && plain(name) !== plain(tag) ? ` (${name})` : ''}`;

  /* ── the day's two messages: who gets them, how, and at what time ─────────────────────────────────────── */
  const DAY_ROLES = [{ id: 'operator', key: 'l1', name: 'Operator' }, { id: 'lead', key: 'l3', name: 'Lead' }, { id: 'senior', key: 'l4', name: 'Senior Lead' }];
  const SLOTS = ['morning', 'afternoon']; const SLOT_LABEL = { morning: 'Morning message', afternoon: 'Afternoon check' };
  /* no email here: there is no email of the day's work, and a way with no words behind it is not offered */
  const HOWS = ['none', 'app', 'whatsapp']; const HOW_LABEL = { none: 'Not sent', app: 'In the app', whatsapp: 'WhatsApp, or SMS where that is how the person is reached' };
  const DEF = { operator: { morning: 'whatsapp', afternoon: 'whatsapp' }, lead: { morning: 'whatsapp', afternoon: 'whatsapp' }, senior: { morning: 'whatsapp', afternoon: 'none' } };
  const TIME_DEF = { morning: '07:00', afternoon: '15:00' };
  const WHAT = {
    operator: { morning: 'The places with work due today, what is left from before, and how many issues are open. Not sent on a day with nothing to do.', afternoon: 'What is left of the work due today. Sent only when something is left.' },
    lead: { morning: 'A place whose work has become late since the last message. Told once for each place.', afternoon: 'Work on a Critical process that became late today. Sent only then.' },
    senior: { morning: 'A place whose work has become twice late. Told once for each place.', afternoon: 'Nothing: a Senior Lead hears of routine work in the morning only.' },
  };
  const store = () => { const S = V().S; if (!S.uc || typeof S.uc !== 'object') S.uc = {}; if (!S.uc.day || typeof S.uc.day !== 'object') S.uc.day = { rules: {}, times: {} }; if (!S.uc.day.rules) S.uc.day.rules = {}; if (!S.uc.day.times) S.uc.day.times = {}; return S.uc.day; };
  const peek = () => call(() => (V().S.uc && V().S.uc.day) || {}, {});
  function dayRule() { const own = peek().rules || {}; const out = {}; DAY_ROLES.forEach((r) => { out[r.id] = { ...DEF[r.id] }; SLOTS.forEach((s) => { const x = (own[r.id] || {})[s]; if (HOWS.includes(x)) out[r.id][s] = x; }); }); out.senior.afternoon = 'none'; return out; }
  const okTime = (x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || ''));
  const dayTime = (slot) => { const t = (peek().times || {})[slot]; return okTime(t) ? t : TIME_DEF[slot]; };
  const hm = (slot) => { const [h, m] = dayTime(slot).split(':').map(Number); return h * HOUR + m * MIN; };
  const dayChanged = () => { const d = peek(); return Object.keys(d.rules || {}).some((r) => Object.keys(d.rules[r] || {}).length) || Object.keys(d.times || {}).length > 0; };
  const saved = (text) => { call(() => { V().log(null, text, 'config'); if (V().touch) V().touch(); if (V().persist) V().persist(); }); return { ok: true }; };
  function setDay(role, slot, how) {
    const r = DAY_ROLES.find((x) => x.id === role); if (!r || !SLOTS.includes(slot) || !HOWS.includes(how)) return { ok: false, error: 'That is not a message this page has.' };
    if (role === 'senior' && slot === 'afternoon') return { ok: false, error: 'A Senior Lead hears of routine work in the morning only.' };
    const st = store(); const row = st.rules[role] = st.rules[role] || {}; if (how === DEF[role][slot]) delete row[slot]; else row[slot] = how; if (!Object.keys(row).length) delete st.rules[role];
    return saved(`User Center, the day's work: the ${r.name} ${how === 'none' ? `no longer gets the ${SLOT_LABEL[slot].toLowerCase()}` : `gets the ${SLOT_LABEL[slot].toLowerCase()} ${how === 'app' ? 'in the app' : 'on WhatsApp'}`}. Every plant has it now`);
  }
  function setDayTime(slot, t) {
    if (!SLOTS.includes(slot) || !okTime(t)) return { ok: false, error: 'Give a time of day, like 07:00.' };
    const other = slot === 'morning' ? dayTime('afternoon') : dayTime('morning'); if ((slot === 'morning' && t >= other) || (slot === 'afternoon' && t <= other)) return { ok: false, error: 'The morning message comes before the afternoon check.' };
    const st = store(); if (t === TIME_DEF[slot]) delete st.times[slot]; else st.times[slot] = t;
    return saved(`User Center, the day's work: from tomorrow the ${SLOT_LABEL[slot].toLowerCase()} goes out at ${t}. Every plant has it`);
  }
  function resetDay() { const st = store(); st.rules = {}; st.times = {}; return saved('User Center, the day\'s work: back to the starting set'); }
  const dayWhat = (role, slot) => (WHAT[role] && WHAT[role][slot]) || '';

  /* ── a plant's work as visits, and where each stands ──────────────────────────────────────────────────── */
  const VS = () => W.V7VISITS; const lateSpan = (hours) => call(() => V().lateSpanH(hours), Math.min(168, Math.max(2, hours * 0.2))) * HOUR;
  function visits(key) { const ts = arr(call(() => V().tasks(key), [])); return VS() ? arr(call(() => VS().of(ts, key), [])) : []; }
  const spanOf = (v) => (v.days != null ? lateSpan(v.days * 24) : (v.jobs[0] && v.jobs[0].kind === 'line' ? 24 * HOUR : lateSpan((v.jobs[0] && v.jobs[0].intervalH) || 24)));
  const pending = (v) => v.due != null && arr(v.left && v.left.length ? v.left : v.jobs).some((t) => t.status === 'due' || t.status === 'doing');
  /* v8: every job still open at the place waits for the Lead's sign-off, so there is nothing there for an Operator to do */
  const withLead = (v) => { const js = arr(v.left && v.left.length ? v.left : v.jobs).filter((t) => t.status === 'due' || t.status === 'doing'); return js.length > 0 && js.every((t) => !!t.sign); };
  /* a place is what the day's messages count and name: a process, a piece of equipment that is in none, or the plant itself.
     Several visits can fall at one place (its daily round and its monthly one): it is still one place. A round that goes over
     several processes has each of them as a place, so nothing is counted twice and no name holds two tags */
  const pkeys = (v) => (v.plantLevel ? ['@plant'] : v.up ? ['t:' + v.up.tag] : arr(v.tags).length ? v.tags.map((t) => 't:' + t) : ['v:' + v.id]);
  const nameOfTag = (key, tag) => { const e = arr(call(() => V().equipment(key), [])).find((x) => x.tag === tag); return e ? tagName(tag, e.name) : tag; };
  const pnames = (key, v) => (v.plantLevel ? ['@plant'] : v.up ? [tagName(v.up.tag, v.up.name)] : arr(v.tags).length ? v.tags.map((t) => nameOfTag(key, t)) : ['@plant']);
  const placeOf = (v) => (v.plantLevel ? null : v.up ? tagName(v.up.tag, v.up.name) : arr(v.tags)[0] || null);
  const placeKey = (v) => pkeys(v)[0];
  const tierOf = (key, v) => (VS() && VS().tierOf ? call(() => VS().tierOf(key, v), 'B') : 'B');
  const plantRec = (key) => call(() => V().S.plants[key], null);
  const dayStart = (t) => Math.floor((t + OFF) / DAY) * DAY - OFF;
  /* when the plant went Live. A plant that came Live with no date on record has been Live for as long as anyone looks back */
  const liveAt = (P) => (P.goLiveAt != null ? P.goLiveAt : -Infinity);
  /* the two times of a day. A day's times are fixed when that day is settled (write), so a time changed during a day applies from
     the next day. Looking ahead only reads: a day that has not begun takes the setting as it stands, and nothing is stored */
  function slotTimes(P, d, write) { const T = P.dayT && P.dayT[d]; if (T) return T; const cur = [hm('morning'), hm('afternoon')]; if (write) { if (!P.dayT || typeof P.dayT !== 'object') P.dayT = {}; P.dayT[d] = cur; } return cur; }
  const slotAt = (P, d, slot) => d + slotTimes(P, d)[slot === 'morning' ? 0 : 1];
  const morningAtOrAfter = (P, t) => { let d = dayStart(t); let m = slotAt(P, d, 'morning'); while (m < t) { d += DAY; m = slotAt(P, d, 'morning'); } return m; };
  /* the first of the given kinds of message at or after t (kinds: { morning: bool, afternoon: bool }); Infinity when neither goes out */
  const slotAtOrAfter = (P, t, kinds) => { if (!kinds.morning && !kinds.afternoon) return Infinity; let d = dayStart(t); for (let i = 0; i < 6; i++) { if (kinds.morning) { const m = slotAt(P, d, 'morning'); if (m >= t) { const a = kinds.afternoon ? slotAt(P, d, 'afternoon') : Infinity; return a >= t && a < m ? a : m; } } if (kinds.afternoon) { const a = slotAt(P, d, 'afternoon'); if (a >= t) return a; } d += DAY; } return Infinity; };
  /* when an Operator first had a visit in a morning message: the morning whose day holds its due date, if the plant was Live then */
  function seenAt(P, v, live) { const d = dayStart(v.due); let m = slotAt(P, d, 'morning'); if (v.due < m) m = slotAt(P, d - DAY, 'morning'); if (m < live) m = morningAtOrAfter(P, Math.max(v.due, live)); return m; }
  /* the message in which a Lead hears that a visit is late: the next morning message, or the afternoon one too when its process is
     Critical. A message the User Center has turned off is passed over; with both off the Lead is not told (Infinity) */
  function leadAt(P, key, v, live, rule) { const r = (rule || dayRule()).lead; const c = Math.max(v.due + spanOf(v), seenAt(P, v, live) + MIN); return slotAtOrAfter(P, c, { morning: r.morning !== 'none', afternoon: r.afternoon !== 'none' && tierOf(key, v) === 'A' }); }
  /* and the Senior Lead: a morning, twice the late time after it was due and at least a day after the Lead was told */
  function seniorAt(P, key, v, live, rule, leadTold) { const rr = rule || dayRule(); if (rr.senior.morning === 'none') return Infinity; const la = leadTold != null ? leadTold : leadAt(P, key, v, live, rr); return morningAtOrAfter(P, Math.max(v.due + 2 * spanOf(v), (Number.isFinite(la) ? la : v.due + spanOf(v)) + DAY)); }
  const hasRole = (key, r) => arr(call(() => V().people(key), [])).some((p) => p.role === r);
  /* who has been told that a place has late work: kept by place, so a Lead hears of a place once, whatever is late there */
  const toldStore = (P) => { if (!P.lateTold || typeof P.lateTold !== 'object') P.lateTold = {}; return P.lateTold; };
  /* what was told about a visit: told only when every one of its places was, at the latest of those times */
  const toldOf = (P, v) => { const T = P.lateTold || {}; const ks = pkeys(v); const got = (f) => (ks.every((k) => T[k] && T[k][f] != null) ? Math.max(...ks.map((k) => T[k][f])) : null); return { lead: got('lead'), senior: got('senior') }; };
  /* where a visit stands now: is it late, and who has heard. leadTold and seniorTold are what was recorded, not what the clock implies */
  function visitState(key, v) {
    if (!v || v.due == null) return null; const P = plantRec(key); if (!P) return null; const now = V().now(); const span = spanOf(v); const open = pending(v) && v.due <= now; const live = liveAt(P); const rule = dayRule();
    const lateAt = v.due + span; const rec = toldOf(P, v); const la = leadAt(P, key, v, live, rule); const sa = seniorAt(P, key, v, live, rule, rec.lead); const twiceAt = Math.max(v.due + 2 * span, lateAt + DAY);
    return { open, late: open && now >= lateAt, twice: open && now >= twiceAt, lateAt, twiceAt, span, critical: tierOf(key, v) === 'A', left: arr(v.left).length, jobs: v.jobs.length, place: placeKey(v),
      hasLead: hasRole(key, 'l3'), leadOff: !Number.isFinite(la), leadAt: Number.isFinite(la) ? la : null, leadTold: open && rec.lead != null, leadToldAt: open && rec.lead != null ? rec.lead : null,
      hasSenior: hasRole(key, 'l4'), seniorOff: !Number.isFinite(sa), seniorAt: Number.isFinite(sa) ? sa : null, seniorTold: open && rec.senior != null, seniorToldAt: open && rec.senior != null ? rec.senior : null };
  }

  /* ── the day's messages, worked out for the stretch of clock that just passed ─────────────────────────── */
  const howOf = (p, rule) => (rule === 'none' ? null : rule === 'app' ? 'in the app' : p.reachable ? p.channel : 'in the app');
  const TIERS = ['A', 'B', 'C'];
  function daySettle(key) {
    const P = plantRec(key); if (!P || P.state !== 'live') return 0; const now = V().now(); const live = liveAt(P);
    const from = Math.max(P.dayAt != null ? P.dayAt : now - 7 * DAY, live); if (from >= now) { P.dayAt = now; return 0; }
    /* the days of this stretch get their two times now; days long past are let go */
    for (let d = dayStart(from); d <= now; d += DAY) slotTimes(P, d, true);
    Object.keys(P.dayT || {}).forEach((k) => { if (+k < dayStart(now) - 40 * DAY) delete P.dayT[k]; });
    const slots = []; for (let d = dayStart(from); d <= now; d += DAY) SLOTS.forEach((slot) => { const at = slotAt(P, d, slot); if (at > from && at <= now) slots.push({ slot, at, day: d }); }); slots.sort((a, b) => a.at - b.at);
    const rule = dayRule(); const ppl = arr(call(() => V().people(key), [])); const vs = visits(key).filter((v) => v.due != null); const told = toldStore(P);
    const iss = arr(call(() => V().issues(key, {}), [])).filter((i) => !i.commissioning); const out = P.daySent || (P.daySent = []); let n = 0;
    /* a visit's earlier rounds are taken as done on the day they were due; the round it is in now is open until someone does it.
       A round already done before the morning (a job done early the evening before) is not work due that day */
    const round = (v, a, b) => { if (v.due >= a && v.due < b) return pending(v) || v.due > now; if (v.days == null || v.due < b) return false; const I = v.days * DAY; const k = Math.floor((v.due - a) / I); const R = v.due - k * I; if (!(k >= 1 && R >= a && R < b && R >= live)) return false; const ld = Math.max(0, ...v.jobs.map((t) => t.lastDone || 0)); return !(ld && ld < a && ld > R - I); };
    const open = (v) => pending(v);
    const places = (xs) => [...new Set(xs.flatMap(pkeys))];
    const fresh = (v, f) => pkeys(v).some((k) => (told[k] || {})[f] == null); const mark = (v, f, T) => pkeys(v).forEach((k) => { const r = told[k] = told[k] || {}; if (r[f] == null) r[f] = T; });
    /* where to start: the place on the most critical process, and the one waiting longest among equals */
    const order = (xs) => xs.slice().sort((a, b) => (TIERS.indexOf(tierOf(key, a)) - TIERS.indexOf(tierOf(key, b))) || (a.due - b.due));
    const where = (v) => { if (!v) return { first: '', firstKey: 'open_issues' }; const nm = pnames(key, v)[0]; return nm && nm !== '@plant' ? { first: nm } : { first: '', firstKey: 'the_plant' }; };
    const push = (role, slot, at, vars, msg) => { const how = rule[role][slot]; if (!how || how === 'none') return 0; let k = 0; ppl.filter((p) => p.role === DAY_ROLES.find((r) => r.id === role).key).forEach((p) => { const h = howOf(p, how); if (!h) return; out.push({ at, slot, who: p.name, role: p.roleLabel || role, rid: role, how: h, msg, vars }); n++; k++; }); return k; };
    /* the places told to a Lead (or a Senior Lead) in one message: every place added, the most critical first */
    const named = (vsAdded, f) => { const seen = new Set(); const xs = []; order(vsAdded).forEach((v) => { const ks = pkeys(v); const ns = pnames(key, v); ks.forEach((k, i) => { if (seen.has(k) || (told[k] || {})[f] != null) return; seen.add(k); xs.push(ns[i] || ns[0]); }); }); return xs; };
    /* a place whose late work is done is forgotten, so that it is told again if it falls late another time. Work is marked done
       between moves of the clock, so the start of the stretch is looked at too, not only the message times */
    const forget = (T) => { const still = new Set(vs.filter((v) => open(v) && v.due + spanOf(v) <= T).flatMap(pkeys)); Object.keys(told).forEach((k) => { if (!still.has(k)) delete told[k]; }); };
    forget(from);
    slots.forEach((s) => {
      const T = s.at; const openIss = iss.filter((i) => i.opened <= T && (i.closed == null || i.closed > T)).length;
      /* a place whose late work is done is forgotten, so that it is told again if it falls late another time */
      forget(T);
      if (s.slot === 'morning') {
        /* "left from before" was in an earlier morning message; work that fell due before this plant's first message counts as due */
        const left = vs.filter((v) => open(v) && !withLead(v) && v.due < T && seenAt(P, v, live) < T); const today = vs.filter((v) => !withLead(v) && (round(v, T, T + DAY) || (open(v) && v.due < T && seenAt(P, v, live) >= T)));
        const pToday = places(today); const pLeft = places(left).filter((k) => !pToday.includes(k));
        if (pToday.length + pLeft.length + openIss > 0) push('operator', 'morning', T, { n_today: pToday.length, n_left: pLeft.length, n_issues: openIss, ...where(order(left.concat(today))[0]) }, 'ctl_day_morning');
        /* a Senior Lead is told once about a place, when its work is twice late */
        const twice = vs.filter((v) => open(v) && seniorAt(P, key, v, live, rule, toldOf(P, v).lead) <= T); const added = twice.filter((v) => fresh(v, 'senior'));
        if (added.length && push('senior', 'morning', T, { n: places(twice).length, places: named(added, 'senior') }, 'ctl_work_twice_late')) added.forEach((v) => mark(v, 'senior', T));
      } else {
        /* the afternoon check is about work that fell due earlier today and is not done. Older work is not chased here */
        /* work a reading raised was told on its own when it was raised: it is not counted here */
        const still = vs.filter((v) => open(v) && !withLead(v) && v.due >= s.day && v.due <= T && !arr(v.jobs).every((j) => j.kind === 'line')); if (still.length) push('operator', 'afternoon', T, { n_left: places(still).length, ...where(still.slice().sort((a, b) => a.due - b.due)[0]) }, 'ctl_day_afternoon');
      }
      /* a Lead is told once about a place: in the first message after its work became late (a morning; an afternoon too for a
         Critical process), and never before an Operator has had that work in a morning message */
      const late = vs.filter((v) => open(v) && leadAt(P, key, v, live, rule) <= T); const added = late.filter((v) => fresh(v, 'lead'));
      if (added.length && push('lead', s.slot, T, { n_late: places(late).length, places: named(added, 'lead') }, 'ctl_work_late')) added.forEach((v) => mark(v, 'lead', T));
    });
    /* work a reading raised in this stretch: told to the Operator at once, and named at the place the day's list will show it under */
    arr(call(() => V().tasks(key), [])).filter((t) => t.kind === 'line').forEach((t) => {
      const times = arr(t.history).map((h) => ({ at: h.due, v: h.raisedBy })).concat(t.raisedAt != null ? [{ at: t.raisedAt, v: t.raisedBy }] : []);
      const e = arr(t.eqIds)[0] ? call(() => V().eq(key, t.eqIds[0]), null) : null; const sid = t.sensorId || (t.from && t.from.sensorId) || null; const s = sid ? call(() => arr(V().sensors(key)).find((x) => x.id === sid), null) : null;
      const vt = visits(key).find((v) => arr(v.jobs).some((j) => j.id === t.id)) || null; const at = vt ? placeOf(vt) : null; const eqSaid = e ? tagName(e.tag, e.name) : arr(t.tags)[0] || '';
      const first = at || eqSaid; const task = at && e && at.indexOf(e.tag) !== 0 ? `${t.name}, ${e.tag}` : t.name;
      times.filter((x) => x.at != null && x.at > from && x.at <= now).forEach((x) => { ppl.filter((p) => p.role === 'l1').forEach((p) => { out.push({ at: x.at, slot: 'raised', who: p.name, role: p.roleLabel || 'Operator', rid: 'operator', how: p.reachable ? p.channel : 'in the app', msg: 'ctl_task_raised',
        vars: { task, first, firstKey: first ? null : 'the_plant', raw: { name: s ? s.name : (t.reading || ''), val: x.v && x.v.value != null ? call(() => V().fmtVal(x.v.value, s ? s.unit : (t.unit || ''), s ? s.kind : ''), String(x.v.value)) : '', band: x.v ? x.v.band : null } } }); n++; }); });
    });
    out.sort((a, b) => a.at - b.at);   /* kept in the order of the clock, however the clock was moved */
    if (out.length > 800) P.daySent = out.slice(out.length - 800);
    P.dayAt = now; return n;
  }
  /* keep every plant's record up to the clock */
  let BUSY = false;
  function settle(key) { if (BUSY) return 0; BUSY = true; try { let n = 0; (key ? [key] : arr(call(() => V().plants(), [])).map((p) => p.key)).forEach((k) => { n += call(() => daySettle(k), 0); }); if (n) call(() => { if (V().persist) V().persist(); }); return n; } finally { BUSY = false; } }
  /* what counts as a message: WhatsApp, SMS, a call, an email. The alarm on the phone and a line in the app are not sent to anyone */
  const QUIET = ['in the app', 'full-screen alarm', 'hooter'];
  /* the morning list of Cautions goes out with the morning message. A reading that became more severe before the list went out was
     told on its own, so it is not on the list */
  const listAt = (P, iss, x) => { const at = morningAtOrAfter(P, x.at + MIN); if (iss.bandAt != null && iss.bandAt > x.at && iss.bandAt <= at) return null; return P.state !== 'live' && Number.isFinite(P.since) && at > P.since ? null : at; };   /* nor on a morning the plant is being set up */
  function countBetween(key, from, to) {
    const P = plantRec(key); if (!P) return 0; let n = 0; const seen = {};
    arr(P.issues).forEach((iss) => { arr(iss.told).forEach((x) => { if (!x.who || QUIET.includes(x.how)) return; let at = x.at; if (x.how === 'morning email') { at = listAt(P, iss, x); if (at == null) return; const k = x.who + '|' + at; if (seen[k]) return; seen[k] = 1; } if (at > from && at <= to) n++; }); });
    arr(P.daySent).forEach((d) => { if (d.at > from && d.at <= to && !QUIET.includes(d.how)) n++; }); return n;
  }
  (function wrap() { const v = V(); if (!v || v.advance._tell) return;
    /* the notice after a move of the clock counts what the move added to the record, however the rows are dated */
    const total = () => arr(call(() => v.plants(), [])).reduce((x, p) => x + countBetween(p.key, -Infinity, v.now()), 0);
    const a0 = v.advance; v.advance = function () { const before = call(total, 0); const out = a0.apply(this, arguments); try { settle(null); const n = Math.max(0, call(total, 0) - before); if (out) { out.sentN = n; if (n && typeof out.summary === 'string') out.summary = out.summary.replace(/\.$/, '') + `. ${n} ${n === 1 ? 'message' : 'messages'} sent.`; } } catch (e) { /* the clock still moved */ } return out; }; v.advance._tell = true;
    ['reset', 'boot'].forEach((fn) => { const f0 = v[fn]; if (typeof f0 !== 'function') return; v[fn] = function () { const r = f0.apply(this, arguments); try { settle(null); } catch (e) { /* the record is filled on the next look */ } return r; }; });
  }());

  /* ── what a message said, from what was kept with it ──────────────────────────────────────────────────── */
  const eqOf = (key, id) => (id ? call(() => V().eq(key, id), null) : null);
  /* a name in the reader's language where one is held: the console's own table first, then the phone's (user/content-lang.js) */
  const IXL = { hi: 0, mr: 1, ta: 2 };
  const tr = (text, lang) => { if (!lang || lang === 'en') return text; const a = call(() => W.V7LANG.t(text, lang), null); if (a) return a; const u = W.US_WORDS && W.US_WORDS[text]; return (Array.isArray(u) && u[IXL[lang]]) || text; };
  const bare = (title, e) => { const t = String(title || ''); const m = /^(.*?)\s+[\u2014\u2013-]\s+(\S+)$/.exec(t); return m && e && m[2] === e.tag ? m[1] : t; };   /* a title that ends in its tag ("DO low", a dash, "AT-2") is said "DO low" beside its place */
  const placeOfEq = (e, lang) => (e ? tagName(e.tag, e.name) : (M() ? M().say('the_plant', lang) : 'the plant'));
  function issueVars(key, iss, lang, x) {
    const L = lang || 'en'; const m = M(); const p = call(() => V().plant(key), null) || {}; const at2 = (ms) => (m && m.when ? m.when(ms, L) : V().fmt(ms)); const sn = x && x.s != null && iss.snaps ? iss.snaps[x.s] || null : null; const band = sn ? sn.band : iss.band;
    const SV = W.V7SEV; const now = SV && SV.BANDS.includes(band) ? call(() => SV.plant(key, band), null) : null; const st = sn ? sn.start : now ? now.start : null; const fx = sn ? sn.fix : now ? now.fix : null;
    const s = iss.sensorId ? arr(call(() => V().sensors(key), [])).find((y) => y.id === iss.sensorId) : null; const tm = iss.terms; const e = eqOf(key, iss.eqId); const unit = tm ? tm.unit : s && s.unit; const kind = s && s.kind;
    const val = sn ? sn.val : iss.peak; const lim = sn ? sn.lim : tm ? (tm.bands && tm.bands[band] != null ? tm.bands[band] : tm.limit) : null; const fv = (n) => call(() => V().fmtVal(n, unit, kind), String(n));
    const rep = (sn && sn.rep) || (arr(iss.log)[0] && (String(arr(iss.log)[0].text).match(/^Reported by (.+?)(?: on |:)/) || [])[1]) || null;
    const reading = !m ? '' : tm && val != null ? (kind === 'status' ? m.say('reading_state', L, { name: tr(s ? s.name : '', L), value: fv(val) }) : m.say('reading', L, { name: tr(s ? s.name : '', L), value: fv(val), limit: fv(lim) })) : iss.reported ? (rep ? m.say('reported_by', L, { who: rep }) : m.say('reported', L)) : m.say('several', L);
    const began = sn ? sn.began : call(() => V().startedOf(iss), null); const by = sn ? sn.by : (iss.ackBy || null);
    const state = !m ? '' : began != null ? (by ? m.say('started', L, { who: by, time: at2(began) }) : m.say('started_anon', L, { time: at2(began) })) : m.say('not_started', L);
    const at = x ? x.at : iss.closed != null ? iss.closed : V().now(); const hw = sn && sn.how ? sn.how : iss.closedHow; const who = (sn && sn.closedBy) || iss.closedBy || ''; const cause = sn ? sn.cause : null;
    const how = !m ? '' : hw === 'reading' ? (sn && sn.stayed && sn.cleared != null ? m.say('closed_stayed', L, { time: at2(sn.cleared) }) : m.say('closed_reading', L, { time: at2(at) })) : hw === 'false alarm' ? m.say('closed_false', L, { who, time: at2(at) }) : cause ? m.say('closed_cause', L, { who, time: at2(at), cause: String(tr(cause, L)).replace(/[.\u0964]+\s*$/, '') }) : m.say('closed_fixed', L, { who, time: at2(at) });
    const since = sn ? sn.since : (iss.bandAt != null ? iss.bandAt : iss.opened);
    return { plant: p.name || key, title: tr(bare(iss.title, e), L), place: placeOfEq(e, L), reading, severity: m ? m.sev(band, L) : band, start: st != null && m ? m.dur(st, L) : '', fix: fx != null && m ? m.dur(fx, L) : '',
      since: at2(since), time: at2(since), fix_by: fx != null ? at2(since + fx * HOUR) : '', opened: at2(iss.opened), closed: iss.closed != null ? at2(iss.closed) : '', state, how, who: (sn && sn.helpBy) || iss.helpBy || '',
      clock: m ? (st != null ? m.say('clock', 'en', { start: m.dur(st, 'en'), fix: m.dur(fx, 'en') }) : m.say('no_clock', 'en')) : '', link: '(link)', _band: band };
  }
  const stepOf = (iss, x) => { if (x.live) return 'now';   /* told as an opening, when the plant went Live with the issue open */ const sn = x.s != null && iss.snaps ? iss.snaps[x.s] : null; return x.step || (sn && sn.up ? 'up' : x.at > iss.opened + MIN ? 'up' : 'now'); };
  const bandOf = (iss, x) => { const sn = x.s != null && iss.snaps ? iss.snaps[x.s] : null; return sn ? sn.band : iss.band; };
  /* the morning list of Cautions is one email a person a morning, however many it holds: one line for each reading, with a count */
  function digest(out, who) {
    const seen = {}; const res = []; out.forEach((x) => { if (x.how !== 'morning email') { res.push(x); return; } const k = x.who + '|' + x.at; let g = seen[k]; if (!g) { g = seen[k] = { ...x, kind: 'digest', how: 'email', items: {} }; res.push(g); } const t = x.line || x.title; g.items[t] = (g.items[t] || 0) + 1; });
    res.forEach((g) => { if (g.kind === 'digest') { const ks = Object.keys(g.items); g.n = ks.length; g.lines = ks.map((t) => (g.items[t] > 1 && M() ? M().say('times', 'en', { title: t, n: g.items[t] }) : t)); } });
    return res.filter((x) => !who || x.who === who).sort((a, b) => b.at - a.at);
  }
  /* 7 days means the 7 days on the calendar, today among them: the table and the list count the same stretch */
  const windowStart = (days) => dayStart(V().now()) - ((days || 7) - 1) * DAY;
  function sent(key, opts) {
    const o = opts || {}; const P = plantRec(key); if (!P) return []; settle(key); const now = V().now(); const since = windowStart(o.days); const out = []; const m = M();
    arr(call(() => V().issues(key, {}), [])).forEach((iss) => { const e = eqOf(key, iss.eqId);
      arr(iss.told).forEach((x) => { if (!x.who || x.how === 'hooter') return; let at = x.at; if (x.how === 'morning email') { at = listAt(P, iss, x); if (at == null || at > now) return; }
        if (at < since || at > now) return; const step = stepOf(iss, x); const band = bandOf(iss, x);
        out.push({ at, who: x.who, role: x.role, rid: x.rid, how: x.how, kind: 'issue', step, issueId: iss.id, title: iss.title, line: `${bare(iss.title, e)} at ${placeOfEq(e, 'en')}`, band, open: iss.status !== 'closed', quiet: QUIET.includes(x.how), msg: m ? m.forIssue(step, band, x.how, x.rid) : null, entry: x }); }); });
    arr(P.daySent).forEach((d) => { if (d.at < since || d.at > now) return; out.push({ at: d.at, who: d.who, role: d.role, rid: d.rid, how: d.how, kind: 'day', slot: d.slot, msg: d.msg, vars: d.vars, quiet: QUIET.includes(d.how) }); });
    return digest(out, o.who);
  }
  /* what the alerts on trial would have sent, had the plant been Live (a plant being set up sends nothing). Each row carries its
     own values, from the firing itself: the place, what was read, the line it crossed */
  function would(key, days) {
    const P = plantRec(key); if (!P) return []; const now = V().now(); const since = windowStart(days); const out = []; const m = M(); const SV = W.V7SEV;
    arr(P.trialLog).forEach((r) => { const al = call(() => V().alert(key, r.alertId), null); const e = al ? eqOf(key, al.eqId) : null;
      const s = al ? arr(call(() => V().sensors(key), [])).find((y) => y.id === al.sensorId) : null; const steps = arr(r.steps); const band0 = r.firstBand || r.band;
      /* a firing that became more severe: its first severity at the start, with the line it crossed then, and each step up at its own time */
      const moments = [{ step: 'now', band: band0, at: r.start, val: steps.length && r.firstPeak != null ? r.firstPeak : (steps.length ? r.limit : r.peak), lim: r.limit, until: steps.length ? steps[0].t : Infinity }].concat(steps.map((st, i) => ({ step: 'up', band: st.band, at: st.t, val: st.value != null ? st.value : r.peak, lim: st.limit != null ? st.limit : (al && al.bands && al.bands[st.band] != null ? al.bands[st.band] : r.limit), until: steps[i + 1] ? steps[i + 1].t : Infinity })));
      moments.forEach((mo) => { const t = SV && SV.BANDS.includes(mo.band) ? call(() => SV.plant(key, mo.band), null) : null; const told = arr(call(() => V().tellList(key, mo.band, false, mo.at), []));
        const fire = { title: bare(al ? al.name : 'An alert on trial', e), eq: e, name: s ? s.name : (al && al.sensorName) || '', unit: s ? s.unit : '', kind: s ? s.kind : '', val: mo.val, lim: mo.lim, start: t ? t.start : null, fix: t ? t.fix : null, at: mo.at };
        told.forEach((x) => { if (x.how === 'hooter') return; let at = mo.at; if (x.how === 'morning email') { at = morningAtOrAfter(P, mo.at + MIN); if (at > now || mo.until <= at) return; } if (at < since || at > now) return;
          out.push({ at, who: x.who, role: x.role, rid: x.rid, how: x.how, kind: 'issue', step: mo.step, title: al ? al.name : 'An alert on trial', line: `${fire.title} at ${placeOfEq(e, 'en')}`, band: mo.band, would: true, quiet: QUIET.includes(x.how), msg: m ? m.forIssue(mo.step, mo.band, x.how, x.rid) : null, alertId: r.alertId, fire }); }); }); });
    return digest(out, null);
  }
  function byPerson(key, days, list) {
    const n = days || 7; const d0 = windowStart(n); const xs = list || sent(key, { days: n }); const ppl = arr(call(() => V().people(key), [])); const rows = {};
    const row = (who, role) => rows[who] || (rows[who] = { who, role, perDay: new Array(n).fill(0), total: 0, wa: 0, calls: 0, emails: 0, alarms: 0, app: 0 });
    ppl.forEach((p) => row(p.name, p.roleLabel || p.role));
    xs.forEach((x) => { const r = row(x.who, x.role); const i = Math.floor((x.at - d0) / DAY); if (i < 0 || i >= n) return;
      if (x.how === 'in the app') { r.app++; return; } if (x.how === 'full-screen alarm') { r.alarms++; return; }
      r.perDay[i]++; r.total++; if (x.how === 'phone call') r.calls++; else if (/email/.test(x.how)) r.emails++; else r.wa++; });
    return { days: Array.from({ length: n }, (_, i) => d0 + i * DAY), rows: Object.values(rows) };
  }
  /* rows of the User Center that reach nobody at this plant: the issue table, and the day's work */
  function nobody(key) {
    const UC = W.V7UC; if (!UC) return []; const ppl = arr(call(() => V().people(key), [])); const rule = dayRule(); const DAYW = { operator: 'the day\'s work', lead: 'late work', senior: 'work that is twice late' };
    return UC.ROLES.map((r) => { if (ppl.some((p) => (r.keys || [r.key]).includes(p.role) || arr(r.grants).includes(p.grant))) return null; const cells = [];
      UC.CLASSES.forEach((c) => UC.STEPS.forEach((st) => { if (UC.rule(c)[r.id][st] !== 'none') cells.push(`${UC.LABEL[c]}, ${st === 'now' ? 'when it opens' : st === 'start' ? 'not started' : st === 'fix' ? 'overdue' : 'twice overdue'}`); }));
      if (rule[r.id] && (rule[r.id].morning !== 'none' || rule[r.id].afternoon !== 'none')) cells.unshift(DAYW[r.id]);   /* first, so the short form on a page shows it */
      return cells.length ? { role: r.name, cells, work: !!rule[r.id] } : null; }).filter(Boolean);
  }
  /* the step ahead of an open issue */
  function nextStep(key, iss) {
    if (!iss || iss.status === 'closed' || iss.commissioning) return null; const P = plantRec(key);
    if (P && P.state !== 'live') return { none: true, text: 'Nothing is sent while the plant is being set up.' };
    const tm = call(() => V().stepTimes(key, iss), null);
    if (!tm) return { none: true, text: iss.band === 'caution' ? 'Caution has no clock. It is seen in the app and in the morning email, and nobody is chased.' : '' };
    const done = iss.stepsTold || {}; const began = call(() => V().startedOf(iss), null); const st = ['start', 'fix', 'twice'].find((s) => done[s] == null && !(s === 'start' && began != null));
    if (!st) return { none: true, text: 'Every moment has been told. Nobody is told again as time passes.' };
    const told = arr(call(() => V().tellList(key, iss.band, false, V().now(), st), [])).filter((x) => x.how !== 'hooter'); const waiting = !Number.isFinite(tm[st]) || (tm.waiting && tm[st] <= V().now());   /* due, but the reading is back inside: it waits for the next crossing */
    return { step: st, at: tm[st], told, paused: waiting, started: began != null, text: waiting ? 'The reading is back inside its limits, so nobody else is told while it stays there. If it stays there for a day, the issue closes by itself.' : '' };
  }
  W.V8TELL = { DAY_ROLES, SLOTS, SLOT_LABEL, HOWS, HOW_LABEL, DEF, TIME_DEF, dayRule, setDay, dayTime, setDayTime, dayChanged, resetDay, dayWhat, settle, sent, would, byPerson, nobody, nextStep, issueVars, visits, visitState, placeOf, countBetween, issueCard: () => '' };

  /* ── on the page ──────────────────────────────────────────────────────────────────────────────────────── */
  const U = W.V7UI; if (!U || !U.on || typeof document === 'undefined') return;
  const esc = U.esc; const chip = U.chip; const btn = U.btn; const enc = encodeURIComponent; const pl = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + 's'}`;
  const langNow = () => call(() => (W.V7LANG && W.V7LANG.cur && W.V7LANG.cur()) || 'en', 'en');
  const WAY = { WhatsApp: ['WhatsApp', 'ok'], SMS: ['SMS', 'ok'], 'phone call': ['Call', 'bad'], 'full-screen alarm': ['Alarm', 'warn'], 'in the app': ['In the app', 'muted'], email: ['Email', 'info'], 'morning email': ['Morning email', 'info'] };
  const wayChip = (h) => { const w = WAY[h] || [h, 'muted']; return chip(w[0], { tone: w[1] }); };
  const STEP_HEAD = { live: 'When the plant went Live', now: 'When it opened', up: 'It became more severe', start: 'Nobody had started it', fix: 'Overdue: not fixed', twice: 'Twice overdue', help: 'Help was asked for', closed: 'When it closed' };
  const STEP_NEXT = { start: 'if nobody has started it', fix: 'if it is still not fixed', twice: 'if it is still not fixed' };
  const and = (xs) => (xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);
  const or = (xs) => (xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' or ' + xs[xs.length - 1]);
  const ROLE_AS = { siteadmin: 'Site Admin' };
  const people = (told) => { const by = {}; const order = []; told.forEach((x) => { if (!by[x.who]) { by[x.who] = { who: x.who, role: x.role, as: null, hows: [] }; order.push(x.who); } if (!by[x.who].hows.includes(x.how)) by[x.who].hows.push(x.how); if (ROLE_AS[x.rid] && ROLE_AS[x.rid] !== x.role) by[x.who].as = ROLE_AS[x.rid]; }); return order.map((w) => by[w]); };
  const WAY_SAID = { WhatsApp: 'WhatsApp', SMS: 'SMS', 'phone call': 'a call', 'full-screen alarm': 'the alarm', 'in the app': 'in the app', email: 'email', 'morning email': 'the morning email' };
  const wayWords = (hows) => and(hows.map((h) => WAY_SAID[h] || h));
  /* the words of one message, in the reader's language. An email is in English, with every value in English */
  function messageText(key, x, lang) {
    const m = M(); if (!m) return { body: x.title || '' }; const plant = (call(() => V().plant(key), {}) || {}).name || key;
    if (x.kind === 'digest') return m.render('ctl_email_caution_list', { plant, date: V().fmtDay(x.at), n: x.n, lines: arr(x.lines).join('\n'), link: '(link)' }, 'en');
    if (!x.msg) return null; const email = !!(m.get(x.msg) && m.get(x.msg).subject); const L = email ? 'en' : lang; const way = x.how === 'SMS' ? 'sms' : null;
    if (x.kind === 'day') { const v = x.vars || {}; const raw = v.raw || null;
      /* a Lead's message names the places that were added: two by name, the rest as a count */
      const ps = arr(v.places).map((q) => (q === '@plant' ? m.say('the_plant', L) : q)); const first = ps.length ? (ps.length > 2 ? m.say('and_more', L, { list: ps.slice(0, 2).join(', '), n: ps.length - 2 }) : ps.join(', ')) : v.firstKey ? m.say(v.firstKey, L) : v.first;
      return m.render(x.msg, { plant, ...v, task: v.task != null ? tr(v.task, L) : v.task, first, place: first, reading: raw ? (raw.band ? m.say('past_line', L, { name: tr(raw.name, L), value: raw.val, band: m.sev(raw.band, L) }) : m.say('several', L)) : v.reading }, L, way); }
    if (x.fire) { const f = x.fire; const fv = (n) => call(() => V().fmtVal(n, f.unit, f.kind), String(n));
      return m.render(x.msg, { plant, title: tr(f.title, L), place: placeOfEq(f.eq, L), reading: f.val != null ? (f.kind === 'status' ? m.say('reading_state', L, { name: tr(f.name, L), value: fv(f.val) }) : m.say('reading', L, { name: tr(f.name, L), value: fv(f.val), limit: fv(f.lim) })) : m.say('several', L), severity: m.sev(x.band, L), start: f.start != null ? m.dur(f.start, L) : '', fix: f.fix != null ? m.dur(f.fix, L) : '', time: m.when ? m.when(f.at, L) : V().fmt(f.at), opened: m.when ? m.when(f.at, L) : V().fmt(f.at), since: m.when ? m.when(f.at, L) : V().fmt(f.at), clock: f.start != null ? m.say('clock', 'en', { start: m.dur(f.start, 'en'), fix: m.dur(f.fix, 'en') }) : m.say('no_clock', 'en'), link: '(link)' }, L, way); }
    const iss = x.issueId ? call(() => V().issue(key, x.issueId), null) : null; if (!iss) return null;
    return m.render(x.msg, issueVars(key, iss, L, x.entry), L, way);
  }
  /* an issue: everyone told so far, moment by moment, with what the message said then, and who is next */
  const same = (a, b) => Math.abs(a - b) < MIN;
  function issueCard(key, iss) {
    const told = arr(iss.told); const groups = []; const m = M();
    told.forEach((x) => { const st = x.live ? 'live' : stepOf(iss, x); let g = groups.find((y) => y.step === st && same(y.at, x.at)); if (!g) groups.push(g = { step: st, at: x.at, told: [], hooter: false }); if (x.how === 'hooter') g.hooter = true; else g.told.push(x); });
    arr(iss.missed).forEach((x) => groups.push({ step: x.step, at: x.at, told: [], missed: arr(x.roles) }));
    groups.sort((a, b) => a.at - b.at);
    const li = (g) => { if (g.missed) return `<li class="t8-step is-missed"><div class="t8-h"><b>${esc(STEP_HEAD[g.step] || g.step)}</b><span class="t8-at">${esc(V().fmt(g.at))}</span></div><p class="t8-miss">${chip('Nobody was told', { tone: 'warn' })} This plant has no ${esc(or(g.missed))}. Add one in the User Center, or change who is told at this moment.</p></li>`;
      const ps = people(g.told); const first = g.told.find((x) => /WhatsApp|SMS/.test(x.how)) || g.told.find((x) => x.how === 'email') || null; const id = first && m ? m.forIssue(g.step === 'live' ? 'now' : g.step, bandOf(iss, first), first.how, first.rid) : null;
      const list = g.told.some((x) => x.how === 'morning email') ? '<p class="t8-miss muted">By email it goes in the next morning\'s list of Cautions, not on its own.</p>' : '';
      const preview = id ? `<details class="t8-msg"><summary>The message, as it was sent</summary>${m.bubble(id, issueVars(key, iss, 'en', first), 'en', { way: first.how === 'SMS' ? 'sms' : null })}</details>` : '';
      return `<li class="t8-step"><div class="t8-h"><b>${esc(STEP_HEAD[g.step] || g.step)}</b><span class="t8-at">${esc(V().fmt(g.at))}</span></div><ul class="t8-ppl">${ps.map((p) => `<li><span class="t8-who">${esc(p.who)}</span>${p.role ? `<span class="t8-role">${esc(p.role)}${p.as ? `, as ${esc(p.as)}` : ''}</span>` : ''}<span class="t8-how">${esc(wayWords(p.hows))}</span></li>`).join('')}${g.hooter ? '<li><span class="t8-who">The plant hooter</span><span class="t8-how">sounded</span></li>' : ''}</ul>${list}${preview}</li>`; };
    const nx = nextStep(key, iss); let next = '';
    if (iss.commissioning) next = '<p class="t8-next muted">Opened while the plant was being set up: only the Leads were told, and nobody is chased.</p>';
    else if (nx && nx.none) next = nx.text ? `<p class="t8-next muted">${esc(nx.text)}</p>` : '';
    else if (nx) { const ps = people(nx.told); next = `<div class="t8-next${nx.paused ? ' is-paused' : ''}"><b>Next</b> ${nx.paused ? esc(nx.text) : `${esc(V().fmt(nx.at))}, ${esc(STEP_NEXT[nx.step])}: ${ps.length ? esc(and(ps.map((p) => `${p.who} (${wayWords(p.hows)})`))) : 'nobody at this plant is set to be told'}.`}${nx.started && nx.step !== 'start' && !nx.paused ? ' <span class="muted">Someone has started, so nobody is chased for "not started".</span>' : ''}</div>`; }
    const none = !groups.length ? `<p class="muted">${esc(call(() => V().toldText(iss), 'Nobody was told'))}.</p>` : '';
    /* the two answers a message carries. A Caution sends no message with answers, and chases nobody */
    const can = iss.status !== 'closed' && !iss.commissioning && iss.band !== 'caution';
    const acts = can && (iss.status === 'open' || iss.helpAt == null) ? `<div class="t8-acts">${iss.status === 'open' ? btn('Answer "I am on it"', { act: 't8:ack', data: { plant: key, issue: iss.id }, small: true, title: 'What the reply button on the message does: the issue starts in that person\'s name' }) : ''}${!(iss.helpTold && iss.helpTold.lead != null) && iss.helpAt == null ? btn('Answer "I need help"', { act: 't8:help', data: { plant: key, issue: iss.id }, small: true, kind: 'ghost', title: 'What the second reply button does: the level above is told at once. An Operator\'s call reaches the Leads, a Lead\'s call the Senior Lead' }) : ''}</div>` : '';
    return U.card({ title: 'Told so far, and who is next', body: `${none}<ol class="t8-steps">${groups.map(li).join('')}</ol>${next}${acts}<p class="muted small">Who is told at each moment is set in the <a href="#/users?sev=${esc(iss.band)}">User Center</a>. A message shown here is as it was sent: later changes do not rewrite it.</p>`, cls: 'wk-aside t8-card' });
  }
  W.V8TELL.issueCard = issueCard;
  const firstOperator = (key) => { const p = arr(call(() => V().people(key), [])).find((x) => x.role === 'l1'); return p ? p.name : null; };
  U.on('t8:ack', (el) => { const key = el.getAttribute('data-plant'); const r = V().ack(key, el.getAttribute('data-issue'), el.getAttribute('data-who') || firstOperator(key) || undefined, 'WhatsApp'); U.toast(r.ok ? 'Started in their name. Nobody is chased for "not started".' : r.error); return undefined; });
  U.on('t8:help', (el) => { const key = el.getAttribute('data-plant'); const r = V().askHelp(key, el.getAttribute('data-issue'), el.getAttribute('data-who') || firstOperator(key) || undefined, 'WhatsApp'); U.toast(r.ok ? (r.told ? `${pl(r.told, 'person', 'people')} told at once.` : 'Nobody else at this plant could be told.') : r.error); return undefined; });

  /* a plant's Messages page */
  const fmtD = (ms) => { const s = V().fmtDay(ms); return s.replace(/,? \d{4}$/, ''); };
  let FILTER = {};
  /* one record as two cards: who got how many, day by day, and the messages themselves */
  function cards(key, all, o) {
    const bp = byPerson(key, 7, all); const who = FILTER[key] || ''; const list = all.filter((x) => !x.quiet); const lang = langNow(); const reads = {}; arr(call(() => V().people(key), [])).forEach((p) => { reads[p.name] = p.lang; }); const LN = { hi: 'Hindi', mr: 'Marathi', ta: 'Tamil' };
    const inLang = (x) => { const l = reads[x.who]; return LN[l] && l !== lang && /whatsapp|sms|call/i.test(x.how || '') ? chip(`In ${LN[l]}`, { tone: 'muted', title: `${x.who} reads ${LN[l]}, so this went out in ${LN[l]}. It is shown here in the language of the console` }) : ''; };
    const max = bp.rows.reduce((mx, r) => { r.perDay.forEach((n, i) => { if (n > mx.n) mx = { n, who: r.who, day: bp.days[i] }; }); return mx; }, { n: 0 });
    const head = `<thead><tr><th scope="col">Person</th>${bp.days.map((d) => `<th scope="col" class="num" title="${esc(fmtD(d))}">${esc(fmtD(d).replace(/ [A-Za-z]{3}$/, ''))}</th>`).join('')}<th scope="col" class="num">7 days</th><th scope="col">Of which</th></tr></thead>`;
    const rows = bp.rows.map((r) => `<tr${who === r.who ? ' class="is-on"' : ''}><th scope="row"><button type="button" class="t8-p" data-act="t8:who" data-plant="${esc(key)}" data-who="${esc(r.who)}" title="Show only what ${esc(r.who)} was sent">${esc(r.who)}</button><span class="t8-role">${esc(r.role || '')}</span></th>${r.perDay.map((n) => `<td class="num${n >= 10 ? ' t8-hot' : ''}">${n || '<span class="muted">·</span>'}</td>`).join('')}<td class="num"><b>${r.total}</b></td><td class="t8-of">${[r.wa ? `${r.wa} WhatsApp or SMS` : '', r.calls ? pl(r.calls, 'call') : '', r.emails ? pl(r.emails, 'email') : ''].filter(Boolean).join(' · ') || '<span class="muted">nothing</span>'}${r.alarms ? `<span class="t8-alarm">and the alarm on the phone ${r.alarms === 1 ? 'once' : r.alarms + ' times'}</span>` : ''}</td></tr>`).join('');
    const tot = bp.rows.reduce((n, r) => n + r.total, 0);
    const table = bp.rows.length ? `<div class="tbl-wrap"><table class="tbl t8-tbl">${head}<tbody>${rows}</tbody></table></div><p class="muted small">Counted: WhatsApp, SMS, calls and emails, over the 7 days shown. The alarm on the phone and a line in the app are not messages and are not counted.${max.n >= 10 ? ` <b class="t8-warn">${esc(max.who)} got ${max.n} on ${esc(fmtD(max.day))}.</b> Ten or more in a day usually means one alert is firing too often: look at the alerts ${o.would ? 'on trial that fire the most' : 'that opened the most issues'} and raise "must hold for" or the limit.` : ''}</p>` : U.note('Nobody is assigned to this plant yet, so nobody would be told. People are added under User Center, People.', 'warn');
    const mine = list.filter((x) => !who || x.who === who); const shown = mine.slice(0, 80);
    const item = (x) => { const r = messageText(key, x, lang); const text = !r ? (x.title || '') : (r.subject ? r.subject + ' · ' : '') + r.body; const link = x.issueId ? `#/p/${enc(key)}/issue/${enc(x.issueId)}` : x.alertId ? `#/p/${enc(key)}/alert/${enc(x.alertId)}` : '';
      return `<li class="t8-item"><div class="t8-il"><span class="t8-at">${esc(V().fmt(x.at))}</span><b>${esc(x.who)}</b><span class="t8-role">${esc(x.role || '')}${ROLE_AS[x.rid] && ROLE_AS[x.rid] !== x.role ? `, as ${esc(ROLE_AS[x.rid])}` : ''}</span>${wayChip(x.how)}${inLang(x)}${x.kind === 'issue' && x.band ? (x.band === 'emergency' ? U.emMark('') : U.sev(x.band)) : ''}</div><div class="t8-ib">${esc(text)}${link ? ` <a href="${esc(link)}">${x.would ? 'The alert' : 'The issue'}</a>` : ''}</div></li>`; };
    const sub = typeof o.sub === 'function' ? o.sub(tot, bp.rows.filter((r) => r.total).length) : o.sub;
    return { n: list.length,
      table: U.card({ title: o.title, sub, body: table + (o.foot || ''), cls: 't8-card' }),
      list: U.card({ title: who ? `${o.listTitle}: ${who}` : o.listTitle, sub: `Newest first${shown.length < mine.length ? `, the last ${shown.length} of ${mine.length}` : ''}. ${o.would ? 'Each is shown as it would have been sent' : 'Each is shown as it was sent'}. In ${esc((M() && M().LANGS.find((l) => l[0] === lang) || [0, 'English'])[1])}: a person gets them in the language they chose.`, actions: who ? [btn('Everyone', { act: 't8:who', data: { plant: key, who: '' }, small: true, kind: 'ghost' })] : [], body: shown.length ? `<ol class="t8-list">${shown.map(item).join('')}</ol>` : `<p class="muted">${esc(o.empty)}</p>`, cls: 't8-card' }) };
  }
  function page(params) {
    const key = params.plant; const p = call(() => V().plant(key), null); const PF = W.V7PLANT;
    if (!p || !PF || !PF.frame) return U.page({ title: 'Messages', body: U.empty ? U.empty('No such plant.') : '' });
    const live = p.state === 'live'; const P = plantRec(key) || {}; const was = call(() => V().wasLive(key), false); const gap = nobody(key);
    /* what the User Center sends that reaches nobody here: the day's work first, then the moments of an issue */
    const gapNote = gap.length ? U.note(`<b>Some of what the User Center sends reaches nobody here.</b> ${gap.map((g) => `No ${esc(g.role)} at this plant (${esc(g.cells.slice(0, 3).join('; '))}${g.cells.length > 3 ? `, and ${g.cells.length - 3} more` : ''}).`).join(' ')} Add the people in the User Center, or leave it so on purpose.`, 'warn') : '';
    let body = '';
    if (live) {
      const c = cards(key, sent(key, { days: 7 }), { title: 'What each person was sent in the last 7 days', sub: (tot, n) => `${pl(tot, 'message')} to ${pl(n, 'person', 'people')}. Click a name to see only theirs.`, listTitle: 'The messages', empty: P.goLiveAt != null && P.goLiveAt > windowStart(7) ? `Nothing has been sent since the plant went Live on ${V().fmt(P.goLiveAt)}.` : 'Nothing was sent in the last 7 days.' });
      body = c.table + gapNote + c.list;
    } else {
      /* a plant that has been Live keeps its record, and an Emergency still reaches its Leads while it is set up again */
      const real = was ? sent(key, { days: 7 }) : []; const rc = real.length ? cards(key, real, { title: 'What was sent in the last 7 days', sub: 'This plant has been Live. While it is being set up again nothing is sent, except an Emergency, which still reaches the Leads. This is what went out.', listTitle: 'Sent', empty: 'Nothing went out in the last 7 days.' }) : null;
      const fc = cards(key, would(key, 7), { would: true, title: 'What each person would have been sent in the last 7 days', sub: was ? 'What the alerts on trial would have sent when each fired, had the plant stayed Live.' : 'Nothing is sent while a plant is set up. This is what the alerts on trial would have sent when each fired, had the plant been Live.', listTitle: 'Would have been sent', empty: 'No alert on trial fired in the last 7 days.',
        foot: '<p class="muted small">Once the plant is Live each Operator also gets the morning message and, when work that fell due that day is not done, the afternoon check. Those are not counted here.</p>' });
      body = (rc ? rc.table + rc.list : '') + fc.table + gapNote + fc.list;
    }
    return PF.frame(key, 'messages', body, { title: `${p.name} · Messages`, crumbs: [{ label: 'Messages' }] });
  }
  U.on('t8:who', (el) => { FILTER[el.getAttribute('data-plant')] = el.getAttribute('data-who') || ''; return undefined; });
  U.route('p/:plant/messages', page);
}());
