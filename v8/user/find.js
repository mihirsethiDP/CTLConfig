/* v7/9 · user/find.js: search inside one plant: its stages, its processes and its equipment, in the four languages.
   What is searched is built from the plant's set-up: every stage, process and piece of equipment is listed with its tag, the
   name the plant gave it and the name of its library type, each in English, Hindi, Marathi and Tamil where a translation exists.
   A person may type in any of the four, whatever language the screens are in. Words a plant writes in English only
   ("Filter Feed Pump - 1") are still found from Hindi, Marathi or Tamil: each typed word is also looked up in a small word list
   (US_LEX in user-lang.js) and matched as its English word.
   The rule for when search runs is here too: nothing is searched until two characters are typed.
   window.US_FIND = { MIN, enough, norm, index(vm, tr), query(ix, q), holds(q, texts), mention(ix, text), marker(q) } */
(function () {
  'use strict';
  const W = window; const MIN = 2;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STOP = new Set(['and', 'the', 'of', 'और', 'व', 'आणि', 'மற்றும்']);

  /* one written form for comparing: lower case, accents and the nukta dropped, joiners dropped, every sign and space one space.
     map[i] is the place in the text as written that the i-th compared character came from, so a match can be marked. */
  function normMap(s) {
    s = String(s == null ? '' : s); let n = ''; const map = [];
    for (let i = 0; i < s.length;) {
      const ch = String.fromCodePoint(s.codePointAt(i));
      let x = ch.normalize('NFKD').toLowerCase().replace(/[̀-ͯ​-‍﻿़]/g, '').replace(/ँ/g, 'ं');
      x = x.replace(/[^\p{L}\p{M}\p{N}]/gu, ' ');
      for (const c of x) { if (c === ' ' && (n === '' || n[n.length - 1] === ' ')) continue; n += c; for (let k = 0; k < c.length; k++) map.push(i); }
      i += ch.length;
    }
    return { n, map, s };
  }
  const norm = (s) => normMap(s).n.trim();
  const chars = (s) => Array.from(String(s == null ? '' : s).replace(/\s/g, '')).length;
  const enough = (s) => chars(s) >= MIN;

  /* typed word → the English words it can stand for (a typed beginning counts: "ब्लो" stands for blower) */
  let REV = null;
  function rev() {
    if (REV) return REV; REV = [];
    const lex = W.US_LEX || {}; Object.keys(lex).forEach((en) => arr(lex[en]).forEach((f) => { const n = norm(f); if (n) REV.push([n, norm(en)]); }));
    return REV;
  }
  const xl = (tok, exact) => { if (chars(tok) < MIN) return []; const out = []; rev().forEach(([f, en]) => { if ((exact ? f === tok : f.startsWith(tok)) && !out.includes(en)) out.push(en); }); return out; };

  /* everything that can be found in one plant. tr(text, lang) gives a name in another language, or null. */
  function index(vm, tr) {
    const LG = ['hi', 'mr', 'ta']; const E = []; const alias = W.US_ALIAS || {};
    const names = (text, kind) => { if (!text) return []; const out = [{ t: text, kind, lang: 'en' }];
      LG.forEach((l) => { const x = tr ? tr(text, l) : null; if (x && x !== text) out.push({ t: x, kind, lang: l }); });
      arr(alias[text]).forEach((a) => out.push({ t: a, kind: 'alias', lang: '' }));
      /* v7/11: "Blower, twin lobe" is also found as a blower, and "Open surface tank, treated water tank" as either part */
      if (String(text).indexOf(', ') > 0) String(text).split(', ').forEach((part) => names(part, kind).forEach((x) => out.push(x)));
      return out; };
    const add = (level, id, order, keys, more) => { const ks = []; keys.forEach((k) => { if (!k || !k.t) return; const n = norm(k.t); if (!n || ks.some((q) => q.n === n)) return; ks.push({ t: k.t, kind: k.kind, lang: k.lang, n, c: n.replace(/ /g, '') }); });
      E.push(Object.assign({ level, id, order, keys: ks }, more || {})); };
    arr(vm.also).forEach((p, i) => add('plant', p.key, i, [{ t: p.name, kind: 'name', lang: '' }].concat(names(p.type, 'type'))));
    arr(vm.stages).forEach((sg, i) => add('stage', sg.key, i, names(sg.label, 'name')));
    arr(vm.ups).forEach((u, i) => add('up', u.id, i, [{ t: u.tag, kind: 'tag', lang: '' }].concat(names(u.typeName, 'type'), names(u.name, 'name'), u.self ? names(u.self.typeName, 'name') : [])));
    arr(vm.eqs).filter((e) => !e.isUp).forEach((e, i) => add('eq', e.id, i, [{ t: e.tag, kind: 'tag', lang: '' }].concat(names(e.typeName, 'type'), names(e.name, 'name'))));
    return E;
  }

  function parse(q) {
    const nq = norm(q); const toks = nq.split(' ').filter((t) => t && !STOP.has(t)); const cq = nq.replace(/ /g, '');
    return { nq, cq, toks, alt: toks.map((t) => xl(t, false)) };
  }

  /* what matches. Every typed word must be found in the item, as typed or as its English word; "mbbr1" also finds "MBBR-1". */
  function query(ix, q) {
    const out = { q: String(q || '').trim(), ok: enough(q), hits: [], by: { plant: [], stage: [], up: [], eq: [] }, total: 0 };
    if (!out.ok) return out;
    const p = parse(q); if (!p.toks.length) { out.ok = false; return out; }
    arr(ix).forEach((e) => {
      const has = (w) => e.keys.some((k) => k.n.includes(w));
      const tokOk = p.toks.every((t, i) => has(t) || p.alt[i].some(has));
      const compOk = p.cq.length >= MIN && e.keys.some((k) => k.c.includes(p.cq));
      if (!tokOk && !compOk) return;
      let best = 0; let via = null;
      e.keys.forEach((k) => {
        let s = 0;
        if (k.n === p.nq || k.c === p.cq) s = 100;
        else if (k.n.startsWith(p.nq) || k.c.startsWith(p.cq)) s = 80;
        else if ((' ' + k.n).includes(' ' + p.toks[0])) s = 60;
        else if (k.n.includes(p.toks[0]) || k.c.includes(p.cq)) s = 40;
        else if (p.alt[0].some((w) => (' ' + k.n).includes(' ' + w))) s = 50;
        if (s && k.kind === 'tag') s += 10;
        if (s > best) { best = s; via = k; }
      });
      out.hits.push({ e, level: e.level, id: e.id, score: best || 20, via });
    });
    out.hits.sort((a, b) => (b.score - a.score) || (a.e.order - b.e.order));
    out.hits.forEach((h) => { out.by[h.level].push(h); }); out.total = out.hits.length;
    return out;
  }

  /* does one of these texts hold every typed word, as typed or as its English word? For what is not in the index: an issue's title. */
  function holds(q, texts) {
    if (!enough(q)) return false; const p = parse(q); if (!p.toks.length) return false;
    const ks = arr(texts).map(norm).filter(Boolean); const has = (w) => ks.some((k) => k.includes(w));
    return p.toks.every((t, i) => has(t) || p.alt[i].some(has));
  }

  /* marks, in a text as written, the letters that matched. Returns { html, hit }. */
  function marker(q) {
    const p = parse(q); const needles = []; if (enough(q)) { p.toks.forEach((t, i) => { if (chars(t) >= 1) needles.push(t); p.alt[i].forEach((w) => needles.push(w)); }); }
    return (text) => {
      const m = normMap(text); if (!needles.length || !m.n) return { html: esc(text), hit: false };
      const on = new Array(m.s.length).fill(false); let hit = false;
      const paint = (a, b) => { hit = true; const from = m.map[a]; const to = b < m.map.length ? m.map[b] : m.s.length; for (let k = from; k < to; k++) on[k] = true; };
      needles.forEach((nd) => { let at = m.n.indexOf(nd); while (at >= 0) { paint(at, at + nd.length); at = m.n.indexOf(nd, at + nd.length); } });
      if (!hit && p.cq.length >= MIN) { /* typed without the space or dash: mark the whole run that holds it */
        let c = ''; const pos = []; for (let k = 0; k < m.n.length; k++) { if (m.n[k] !== ' ') { c += m.n[k]; pos.push(k); } }
        const at = c.indexOf(p.cq); if (at >= 0) paint(pos[at], pos[at + p.cq.length - 1] + 1);
      }
      if (!hit) return { html: esc(text), hit: false };
      let html = ''; let k = 0;
      while (k < m.s.length) { let j = k; while (j < m.s.length && on[j] === on[k]) j++; const part = esc(m.s.slice(k, j)); html += on[k] ? `<b class="us-hl">${part}</b>` : part; k = j; }
      return { html, hit: true };
    };
  }

  /* the stages, processes and equipment a sentence names. Used by the assistant. Most exact first.
     A kind of equipment is also named by any one word of its type: "pumps" names "Dosing pump, diaphragm" as well as "Pump,
     centrifugal". Such a match is marked loose. The assistant counts and lists by it, and never takes it as the one place a
     question is about, because a word like "open" is also part of a type's name. A loose match is dropped when its word belongs
     to a longer name the sentence gave in full ("sludge handling" names the stage, not everything with "sludge" in its type). */
  function mention(ix, text) {
    const n = norm(text); if (!n) return [];
    const toks = n.split(' '); const sing = (t) => (/^[a-z]{4,}s$/.test(t) ? t.slice(0, -1) : t);
    const en = toks.map((t) => { const x = xl(t, true); return x.length ? x[0] : sing(t); });
    const A = ' ' + n + ' '; const B = ' ' + en.join(' ') + ' '; const out = []; const said = (w) => toks.includes(w) || en.includes(w);
    arr(ix).forEach((e) => {
      let best = null; let part = null;
      e.keys.forEach((k) => {
        if (k.n.length < (k.kind === 'tag' ? 2 : 3)) return;
        const pad = ' ' + k.n + ' '; const ok = A.includes(pad) || B.includes(pad) || (k.kind === 'tag' && k.c.length >= 3 && toks.includes(k.c));
        if (ok && (!best || (k.kind === 'tag' && best.kind !== 'tag') || (k.kind === best.kind && k.n.length > best.n.length))) best = k;
        if (!ok && !part && k.kind === 'type') { const ws = k.n.split(' ').filter((w) => w.length >= 3 && !STOP.has(w) && said(w)); if (ws.length) part = { k, ws }; }
      });
      if (best) out.push({ e, level: e.level, id: e.id, key: best });
      else if (part) out.push({ e, level: e.level, id: e.id, key: part.k, loose: true, words: part.ws });
    });
    const covered = new Set(); out.forEach((m) => { if (!m.loose && m.key.n.indexOf(' ') > 0) m.key.n.split(' ').forEach((w) => covered.add(w)); });
    const kept = out.filter((m) => !m.loose || !m.words.every((w) => covered.has(w)));
    const rank = (m) => (m.key.kind === 'tag' ? 0 : m.loose ? 2 : 1); const lv = { eq: 0, up: 1, stage: 2, plant: 3 };
    kept.sort((a, b) => (rank(a) - rank(b)) || (b.key.n.length - a.key.n.length) || (lv[a.level] - lv[b.level]) || (a.e.order - b.e.order));
    /* a tag that was named wins over everything found only by a general word */
    return kept.some((m) => m.key.kind === 'tag') ? kept.filter((m) => m.key.kind === 'tag') : kept;
  }

  W.US_FIND = { MIN, enough, chars, norm, index, query, holds, marker, mention, xl };
})();
