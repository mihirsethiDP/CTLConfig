/* v7/7 and v7/8 · sev78.js: severity timelines: what happens when an issue stays open.
   An issue's severity sets two clocks, counted from when it opened or last became more severe (they wait while the reading is
   back inside its limits):
     nobody has started after `start` hours · overdue, not fixed after `fix` hours · and once more at twice the time to fix.
   28 Dec: nothing repeats. After "twice overdue" nobody is told again (the notification table of that day has no repeating reminder).
   Who is told at each step is set in the User Center. The hours are set once per severity, and a plant may keep its own.
   Caution has no clock: it is shown in the app and by email, and nobody is chased.
   Criticality plays no part here: it orders the work and sets no times (crit78.js).

   window.V7SEV:
     lib(band) → { start, fix }      setLib(band, vals)
     plant(key, band) → { start, fix, own }      setPlant(key, band, vals | null)
     sentence(band, vals) · steps(key, issue) → the steps of one open issue with their times · plantCard(key) → html
   The words everywhere ("Start within 8 hours, fix within 1 day") follow the timeline, because the engine's own table reads it.
   This prototype shows each step's time on the issue; it does not play the reminders back as messages. */
(function () {
  'use strict';
  const W = window; const V = () => W.V7; const C = W.CTL;
  const BANDS = ['emergency', 'major', 'minor']; const LABEL = { emergency: 'Emergency', major: 'Major', minor: 'Minor', caution: 'Caution' };
  const BASE = {}; BANDS.forEach((b) => { const c = (C && C.SEV_CLOCK && C.SEV_CLOCK[b]) || []; BASE[b] = [c[0], c[1]]; });
  const DEF = { emergency: { start: BASE.emergency[0] || 1, fix: BASE.emergency[1] || 4 }, major: { start: BASE.major[0] || 8, fix: BASE.major[1] || 24 }, minor: { start: BASE.minor[0] || 24, fix: BASE.minor[1] || 72 } };
  const FIELDS = [['start', 'Nobody has started after'], ['fix', 'Overdue: not fixed after']];
  /* a time kept by an earlier build may still carry the repeat it had: only the two clocks are read */
  const two = (x) => (x ? { start: x.start, fix: x.fix } : null);
  /* v7/11: who is told at each step is set in the User Center (uc711.js), by role. These are what it starts from, and what is read
     when that file is not loaded. "Emergency" here is the class of a Major issue from an alert marked Emergency. */
  const WHO0 = {
    emergency: { now: 'Everyone at the plant is called, the hooter sounds', start: 'the Lead and the Senior Lead are told', fix: 'the Operator and the Lead are told, and the Site Admin gets an email', twice: 'the Senior Lead is told' },
    major: { now: 'The Operator, the Lead and the Senior Lead are told', start: 'the Lead is told', fix: 'the Senior Lead is told, and the Site Admin and the client get an email', twice: 'the Lead and the Senior Lead are told' },
    minor: { now: 'The Operator is told, the Lead and the Senior Lead see it in the app', start: 'the Lead is told', fix: 'the Senior Lead is told, and the Site Admin and the client get an email', twice: 'the Lead and the Senior Lead are told' },
  };
  const WHO = {}; Object.keys(WHO0).forEach((b) => Object.defineProperty(WHO, b, { enumerable: true, get() { try { return W.V7UC ? W.V7UC.who(b) : WHO0[b]; } catch (e) { return WHO0[b]; } } }));
  const arr = (x) => (Array.isArray(x) ? x : []);
  const fmt = (h) => { h = +h; if (h >= 48 && h % 24 === 0) return `${h / 24} days`; if (h === 24) return '1 day'; if (h < 1) return `${Math.round(h * 60)} min`; return `${h} ${h === 1 ? 'hour' : 'hours'}`; };
  function libStore() { const L = V().S.lib; if (!L.sevTimes || typeof L.sevTimes !== 'object') L.sevTimes = {}; return L.sevTimes; }
  const plantRec = (key) => { try { return V().S.plants[key] || null; } catch (e) { return null; } };
  function plantStore(key) { const P = plantRec(key); if (!P) return {}; if (!P.sevTimes || typeof P.sevTimes !== 'object') P.sevTimes = {}; return P.sevTimes; }
  const lib = (b) => ({ ...DEF[b], ...(two(libStore()[b]) || {}) });
  function plant(key, b) { const o = two(plantStore(key)[b]); return o ? { ...o, own: true } : { ...lib(b), own: false }; }
  function clean(x) {
    const out = {};
    for (const [k, label] of FIELDS) { const v = Number(x && x[k]); if (!(x && x[k] !== '' && x[k] != null) || !Number.isFinite(v) || v <= 0) return { error: `${label}: give a number of hours above 0.` }; if (v > 24 * 60) return { error: `${label}: 60 days is the most.` }; out[k] = Math.round(v * 100) / 100; }
    if (out.fix < out.start) return { error: 'The time to fix it comes after the time to start, not before.' };
    return out;
  }
  const sentence = (b, t) => (b === 'caution' ? `${W.V7UC ? W.V7UC.who('caution').now : 'Shown in the app and the morning email'}. No clock, and it never reminds.` : `Nobody has started after ${fmt(t.start)}: ${WHO[b].start}. Overdue, not fixed after ${fmt(t.fix)}: ${WHO[b].fix}. Twice overdue, still not fixed after ${fmt(t.fix * 2)}: ${WHO[b].twice}.`);
  const same = (a, b) => FIELDS.every(([k]) => +a[k] === +b[k]);
  function setLib(b, x) {
    if (!BANDS.includes(b)) return { ok: false, error: b === 'caution' ? 'Caution has no clock.' : 'No such severity.' }; const k = clean(x); if (k.error) return { ok: false, error: k.error };
    if (same(k, DEF[b])) delete libStore()[b]; else libStore()[b] = k;
    V().log(null, `User Center, ${LABEL[b]}: the times are now these. ${sentence(b, k)} Every plant that keeps the User Center's times has it now`, 'config'); if (V().persist) V().persist(); return { ok: true, sent: settle() };
  }
  /* a time changed: what the change makes due is settled now, so a reload never sends it later. The count is of messages */
  const settle = () => { try { const T = W.V8TELL; const tot = () => (T && T.countBetween ? arr(V().plants()).reduce((x, p) => x + T.countBetween(p.key, -Infinity, V().now()), 0) : 0); const b = tot(); if (V().settleNow) V().settleNow(); return Math.max(0, tot() - b); } catch (e) { return 0; } };
  const SAID_NOW = (k) => (k ? ` ${k} ${k === 1 ? 'message was' : 'messages were'} sent now: a moment of an open issue was already past its new time.` : '');
  const SVT = (band) => ({ kind: 'sevtime', band });
  function setPlant(key, b, x, why) {
    if (!plantRec(key)) return { ok: false, error: 'No such plant.' }; if (!BANDS.includes(b)) return { ok: false, error: b === 'caution' ? 'Caution has no clock.' : 'No such severity.' }; const st = plantStore(key);
    if (x == null) { delete st[b]; if (W.V7OVX) W.V7OVX.end(key, SVT(b)); V().log(key, `Times for a ${LABEL[b]}: this plant follows the User Center again`, 'config'); if (V().persist) V().persist(); return { ok: true, sent: settle() }; }
    const k = clean(x); if (k.error) return { ok: false, error: k.error };
    if (b === 'emergency') { const L = lib(b); const over = FIELDS.find(([f]) => k[f] > L[f]); if (over) return { ok: false, error: `Emergency can be made tighter at a plant, never looser. "${over[1]}" is ${fmt(L[over[0]])} in the User Center.` }; }
    if (same(k, lib(b))) delete st[b]; else st[b] = k;
    if (W.V7OVX) { if (st[b]) W.V7OVX.record(key, SVT(b), sentence(b, k), sentence(b, lib(b)), why); else W.V7OVX.end(key, SVT(b), 'Now the same as the User Center'); }
    V().log(key, `Times for a ${LABEL[b]}, kept by this plant: ${sentence(b, k)}`, 'config'); if (V().persist) V().persist(); return { ok: true, sent: settle() };
  }
  /* the steps of one issue, with the time each falls due */
  function steps(key, iss) {
    if (!iss || iss.closed || iss.status === 'closed' || !BANDS.includes(iss.band) || iss.commissioning) return [];
    const t = plant(key, iss.band); const H = 3600000; const now = V().now(); const o = +iss.opened; const fixAt = o + t.fix * H;
    const started = iss.status !== 'open';
    return [
      { id: 'start', what: 'Nobody has started', who: WHO[iss.band].start, at: o + t.start * H, state: started ? 'skip' : now >= o + t.start * H ? 'past' : 'ahead' },
      { id: 'fix', what: 'Overdue: not fixed', who: WHO[iss.band].fix, at: fixAt, state: now >= fixAt ? 'past' : 'ahead' },
      { id: 'twice', what: 'Twice overdue: still not fixed', who: WHO[iss.band].twice, at: o + 2 * t.fix * H, state: now >= o + 2 * t.fix * H ? 'past' : 'ahead' },
    ];
  }
  /* the engine's own table reads the timeline: on a plant's pages that plant's, elsewhere the library's */
  const keyNow = () => { try { const m = /^#\/p\/([^/?]+)/.exec(location.hash || ''); const k = m ? decodeURIComponent(m[1]) : null; return k && plantRec(k) ? k : null; } catch (e) { return null; } };
  if (C && C.SEV_CLOCK) BANDS.forEach((b) => { try { Object.defineProperty(C.SEV_CLOCK, b, { enumerable: true, configurable: true, get() { try { const k = keyNow(); const t = k ? plant(k, b) : lib(b); return [t.start, t.fix]; } catch (e) { return BASE[b].slice(); } } }); } catch (e) { /* the fixed table stays */ } });
  if (W.V7OVX) W.V7OVX.register('sevtime', { base: (key, t) => sentence(t.band, lib(t.band)), what: (key, t) => ({ what: `${LABEL[t.band]} issues · when one stays open` }), back: (key, t) => { delete plantStore(key)[t.band]; } });
  const landsText = (b) => { const ps = arr((() => { try { return V().plants(); } catch (e) { return []; } })()); const own = ps.filter((p) => !!plantStore(p.key)[b]).length; return `Once published: ${ps.length - own} ${ps.length - own === 1 ? 'plant follows' : 'plants follow'} it${own ? `, ${own} ${own === 1 ? 'keeps its' : 'keep their'} own` : ''}.`; };
  if (W.V7PEND) W.V7PEND.register('sev', { id: (a) => a[0], check: (a) => (BANDS.includes(a[0]) ? clean(a[1]).error || null : 'No such severity.'), same: (a) => { const k = clean(a[1]); return !k.error && same(k, lib(a[0])); }, apply: (a) => setLib(a[0], a[1]), lands: (a) => landsText(a[0]) });
  W.V7SEV = { BANDS, LABEL, DEF, WHO, lib, setLib, plant, setPlant, sentence, steps, saidNow: SAID_NOW, fmt };

  /* ── on the page ───────────────────────────────────────────────────────────────────────────────────────── */
  const U = W.V7UI; if (!U || !U.on || typeof document === 'undefined') return;
  const esc = U.esc; const btn = U.btn; const chip = U.chip; const enc = encodeURIComponent; const cap = (x) => String(x).charAt(0).toUpperCase() + String(x).slice(1);
  function rowsHtml(key) {
    const counts = {}; if (key) { try { arr(V().issues(key, {})).filter((i) => !i.closed && i.status !== 'closed').forEach((i) => { counts[i.band] = (counts[i.band] || 0) + 1; }); } catch (e) { /* no count */ } }
    const row = (b) => { const v = key ? plant(key, b) : lib(b); const n = counts[b] || 0;
      return `<li class="ct-row"><div class="ct-rl">${b === 'emergency' ? U.emMark('A Major issue from an alert marked Emergency') : U.sev(b)}${key ? `<span class="ct-n">${n} open ${n === 1 ? 'issue' : 'issues'}</span>` : ''}</div><div class="ct-rm"><dl class="sv-lines"><div><dt>When it opens</dt><dd>${esc(WHO[b].now)}.</dd></div><div><dt>Nobody has started after ${esc(fmt(v.start))}</dt><dd>${esc(cap(WHO[b].start))}.</dd></div><div><dt>Overdue: not fixed after ${esc(fmt(v.fix))}</dt><dd>${esc(cap(WHO[b].fix))}.</dd></div><div><dt>Twice overdue: still not fixed after ${esc(fmt(v.fix * 2))}</dt><dd>${esc(cap(WHO[b].twice))}. After that nobody is told again.</dd></div></dl>${!key && W.V7PEND && W.V7PEND.get('sev', b) ? `<div class="pd-next">${W.V7PEND.chip()} ${esc(sentence(b, W.V7PEND.get('sev', b).args[1]))}</div>` : ''}</div><div class="ct-ra">${key ? (v.own ? chip('Changed here', { tone: 'warn', title: 'This plant keeps its own times. The User Center keeps its own' }) : chip('As the User Center', { tone: 'muted' })) : ''}${!key && !libStore()[b] ? chip('Starter value', { tone: 'muted', title: 'Shipped as a first guess. Not reviewed with operations yet' }) : ''}${btn('Edit', { act: key ? 'sv:open' : 'sv:lib-open', data: key ? { plant: key, band: b } : { band: b }, small: true, title: `Change the ${LABEL[b]} times${key ? ' for this plant' : ' in the library'}` })}</div></li>`; };
    return BANDS.map(row).join('') + `<li class="ct-row"><div class="ct-rl">${U.sev('caution')}</div><div class="ct-rm">${esc(sentence('caution'))}</div><div class="ct-ra"></div></li>`;
  }
  let OPEN = false; const short = (get) => BANDS.map((b) => `${LABEL[b]} ${fmt(get(b).start)}`).join(' · ');
  const fold = (line, inner) => `<details class="card p7-fold ct-card sv-card" id="sv-card"${OPEN ? ' open' : ''}><summary class="p7-fold-s"><span class="p7-fold-m"><span class="p7-fold-t">Severity timelines</span><span class="p7-fold-d">${esc(line)}</span></span></summary><div class="ct-body">${inner}</div></details>`;
  const CLOCK = 'Hours are counted from when the issue opened or last became more severe. A late moment is told only while the reading is past its limits: one that falls due while the reading is back inside waits for the next crossing.';
  const lead = (tail) => `<p class="ct-lead">When an issue stays open: the three moments, and who is told at each. ${CLOCK} ${tail}</p>`;
  const libCard = () => fold(`Nobody has started after: ${short(lib)}. Open to see who is told and the time to fix.`, `${lead('Set once for each severity. Every plant follows it unless it keeps its own.')}<ul class="ct-rows">${rowsHtml(null)}</ul>`);
  function plantCard(key) { const own = BANDS.filter((b) => plant(key, b).own).length; return fold(`Nobody has started after: ${short((b) => plant(key, b))}. ${own ? `${own} changed for this plant` : 'As the User Center'}. Open to change it.`, `${lead('The times come from the User Center, one set per severity. This plant may keep its own.')}<ul class="ct-rows">${rowsHtml(key)}</ul>`); }

  /* on an open issue: the steps ahead of it */
  function nextCard(key, iss) {
    const ss = steps(key, iss); const fmtT = (ms) => (U.fmt ? U.fmt(ms) : new Date(ms).toISOString());
    if (!ss.length) { if (iss && !iss.closed && iss.status !== 'closed' && iss.band === 'caution') return `<section class="card wk-aside sv-next" id="sv-next"><header class="card-h"><div class="card-hl"><h2 class="card-t">If it stays open</h2></div></header><div class="card-b"><p class="muted small">Caution has no clock. It is shown in the app and by email, and nobody is chased.</p></div></section>`; return ''; }
    const t = plant(key, iss.band); const now = V().now(); const away = (ms) => { const h = ms / 3600000; return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? fmt(Math.round(h)) : `${Math.round(h / 24)} days`; };
    const li = (s) => { const st = s.state === 'skip' ? chip('Started, so not needed', { tone: 'ok' }) : s.state === 'past' ? chip('Time passed', { tone: 'warn' }) : chip(`In ${away(s.at - now)}`, { tone: 'muted' });
      if (s.state === 'skip') return `<li class="sv-st is-skip"><div class="sv-sw"><b>${esc(s.what)}</b> ${st}</div><div class="sv-sp">Someone has started, so nobody is chased for this.</div></li>`;
      return `<li class="sv-st is-${s.state}"><div class="sv-sw"><b>${esc(s.what)}</b> ${st}</div><div class="sv-sp">${esc(fmtT(s.at))}: ${esc(s.who)}.${s.id === 'twice' ? ' After that nobody is told again.' : ''}</div></li>`; };
    return `<section class="card wk-aside sv-next" id="sv-next"><header class="card-h"><div class="card-hl"><h2 class="card-t">If it stays open</h2></div></header><div class="card-b"><ol class="sv-steps">${ss.map(li).join('')}</ol><p class="muted small">From the ${esc(LABEL[iss.band])} rule ${t.own ? 'with the times this plant keeps' : 'in the User Center'}. Who is told is set in the <a href="#/users?sev=${esc(iss.band)}">User Center</a>; this plant's own times under <a href="#/p/${esc(enc(key))}/library">Alerts &amp; Tasks</a>. This prototype shows the times; it does not send the reminders.</p></div></section>`;
  }
  W.V7SEV.nextCard = nextCard; W.V7SEV.plantCard = plantCard;   /* plantCard(key) → html, so a test can read the card */

  let ED = null;
  function drawEd() {
    const E = ED; const f = ([k, label]) => U.field({ label: `${label} (hours)`, hint: `Then ${WHO[E.band][k]}.`, html: `<input type="number" min="0.25" step="0.25" id="sv-${k}" value="${esc(E.vals[k])}">` });
    U.modal({ title: `${LABEL[E.band]}: when an issue stays open${E.key ? ', at this plant' : ''}`,
      body: `<p class="la-n">${esc(CLOCK)} 24 is a day.</p><div class="la-2">${f(FIELDS[0])}${f(FIELDS[1])}</div><p class="la-n"><b>Twice overdue: still not fixed after</b> twice the time to fix. Then ${esc(WHO[E.band].twice)}. After that nobody is told again.</p><p class="la-n">${E.key ? `This changes the times at this plant only. The User Center keeps its own.${E.band === 'emergency' ? ' Emergency can be made tighter here, never looser.' : ''}` : 'It waits with the other library changes until you publish it. Then every plant that follows the library has it; a plant that keeps its own times is left alone.'} Who is told at each moment comes from the User Center.</p>${E.key && W.V7OVX ? W.V7OVX.whyHtml('the User Center') : ''}`,
      foot: (E.key && E.own ? btn('Back to the User Center\'s', { act: 'sv:reset', kind: 'ghost' }) : '') + btn('Cancel', { act: 'ui:close', data: { what: 'modal' }, kind: 'ghost' }) + btn(E.key ? 'Save for this plant' : 'Save', { act: E.key ? 'sv:save' : 'sv:lib-save', kind: 'primary' }) });
  }
  const opener = (el) => { const key = el.getAttribute('data-plant') || null; const b = el.getAttribute('data-band'); if (!BANDS.includes(b)) return false; const pv = !key && W.V7PEND ? W.V7PEND.get('sev', b) : null; const v = key ? plant(key, b) : pv ? pv.args[1] : lib(b); ED = { key, band: b, own: !!v.own, vals: { start: v.start, fix: v.fix } }; drawEd(); return false; };
  U.on('sv:open', opener); U.on('sv:lib-open', opener);
  const saver = () => { if (!ED) return false; const x = {}; FIELDS.forEach(([k]) => { const e = document.getElementById('sv-' + k); x[k] = e ? e.value : ''; }); let why = null; if (ED.key && W.V7OVX) { const w = W.V7OVX.readWhy(); if (!w.ok) { U.toast(w.error); return false; } why = w.opts; } const kk = clean(x); const stg = !ED.key && !!W.V7PEND && !kk.error; const r = ED.key ? setPlant(ED.key, ED.band, x, why) : stg ? W.V7PEND.stage('sev', [ED.band, kk], `Severity timeline, ${LABEL[ED.band]}: ${sentence(ED.band, kk)}`) : setLib(ED.band, x); if (!r.ok) { U.toast(r.error); return false; } const key = ED.key; ED = null; U.closeModal(true); U.toast((key ? 'Saved for this plant. It is listed under Deviations.' : stg ? W.V7PEND.saved(r) : 'Saved. Plants that keep the User Center\'s times have it now.') + SAID_NOW(r.sent)); return undefined; };
  U.on('sv:save', saver); U.on('sv:lib-save', saver);
  U.on('sv:reset', () => { if (!ED || !ED.key) return false; const r = setPlant(ED.key, ED.band, null); ED = null; U.closeModal(true); U.toast(r.ok ? 'It follows the User Center again.' : r.error); return undefined; });

  document.addEventListener('toggle', (ev) => { const d = ev.target; if (d && d.id === 'sv-card') OPEN = d.open; }, true);
  if (U.afterRender) U.afterRender((main, path) => {
    try {
      if (!main) return; const p = String(path || location.hash).replace(/^#?\/?/, '').split('?')[0]; let m;
      const put = (html) => { if (main.querySelector('#sv-card')) return; const after = main.querySelector('#ct-card'); if (after) after.insertAdjacentHTML('afterend', html); else { const body = main.querySelector('.pg-main'); if (body) body.insertAdjacentHTML('afterbegin', html); } };
      if (p === 'library') return;   /* v7/11: the times and who is told are set in the User Center, not on the Library page */
      if ((m = /^p\/([^/]+)\/library$/.exec(p))) return put(plantCard(decodeURIComponent(m[1])));
      if (!W.V8TELL && (m = /^p\/([^/]+)\/issue\/([^/]+)$/.exec(p))) {   /* v8: the issue's own card says who is next */
        if (main.querySelector('#sv-next')) return; const key = decodeURIComponent(m[1]); const id = decodeURIComponent(m[2]); const iss = arr(V().issues(key, {})).find((i) => i.id === id); const html = iss ? nextCard(key, iss) : ''; if (!html) return;
        const cards = Array.prototype.slice.call(main.querySelectorAll('.wk-aside')); const told = cards.find((c) => { const h = c.querySelector('.card-t'); return h && /Who was told/.test(h.textContent || ''); });
        if (told) told.insertAdjacentHTML('afterend', html); else if (cards.length) cards[cards.length - 1].insertAdjacentHTML('afterend', html);
      }
    } catch (e) { /* the page still shows without it */ }
  });
})();
