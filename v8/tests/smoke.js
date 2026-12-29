#!/usr/bin/env node
/* v7 smoke harness. Node only, no dependencies.

   Loads every asset in prototype.html's order into one context with a stub DOM, boots V7, then calls every
   registered route's renderFn with sampled params: every plant, equipment (at most 3 per type per plant), alert,
   issue, task and library type, plus every in-app link found in the output (a bounded crawl, so tabs and filters
   are covered too). It fails on: a load error, a throw, a non-string result, banned words or decision IDs in the
   visible text (tags and attribute values stripped first), "undefined"/"NaN"/"[object Object]" on screen, and dead
   links (an href "#/…" no route matches) once every module is present. A second pass re-renders after the story
   clock moves on a day.
   A banned word or ID that sits inside verbatim library or workbook text (ISSUES, ISSUE_TASKS, flows, causes,
   catalogue, readings: e.g. "dead zones", "W1" in a lab step) is reported as a warning ("data-word"), not a failure:
   the words are in the data itself, so rewording them is a content decision, not a page bug.

   The decisions strip (decisions7.js, under each page header) is checked on its own on every render: markerHtml never
   throws for either prototype, the strip is on the page exactly when markerHtml says so, once, between the page
   header and the tabs, never on a Decisions page, and its own words are clean (its card ids are allowed). A third
   pass renders a sample of every route again with the strip on: while no card carries `where`, each card temporarily
   gets the routes of its own links (and every third card the same routes at any plant), so "+n more" shows too.

   Usage   node tests/smoke.js [options]
     --only=<text>     render only routes whose pattern contains <text> (e.g. --only=eq)
     --max=<n>         renders per route pattern (default 600)
     --no-crawl        render the sampled params only, do not follow links
     --no-advance      skip the second pass after V7.advance(1440)
     --strict          missing assets and dead links fail even while modules are missing
     --stub[=<file>]   when core7.js is missing, load this stub instead (default tests/ui7.stub.js)
     --list            list routes and sample counts, then exit
     -v, --verbose     print every failure and warning (default: the first 25 of each)
   Exit code 0 = pass, 1 = failures. Requiring this file exports the checkers {visibleText, scan, BANNED}. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { performance } = require('perf_hooks');

const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const DEFAULT_ORDER = ['data.js', 'layout-digitalpaani.js', 'catalogue.js', 'flows.js', 'rca.js', 'app.js', 'runtime.js',
  'core7.js', 'ui7.js', 'peek74.js', 'plant7.js', 'object7.js', 'lib7.js', 'work7.js', 'decisions7.js'];

/* ── words on screen ───────────────────────────────────────────────────────────────────────── */
const BANNED = [
  ['machine', /\bmachines?\b/i], ['Custom', /\bcustom\b/i], ['widget', /\bwidgets?\b/i], ['estate', /\bestates?\b/i],
  /* v7/3: a range "triggers" an issue or a task, and stages group unit processes */ ['Zones', /\bzones?\b/i], ['Binding', /\bbindings?\b/i], ['Persistence', /\bpersistence\b/i],
  ['Derived', /\bderived\b/i],   /* v7/3 builds unit processes and control groups, so those two words are on screen */
  ['diverged', /\bdiverg(e|ed|es|ing|ence)\b/i], ['stale', /\bstale\b/i],
  ['PRD', /\bPRD\b/], ['AC number', /\bAC-?\d+\b/], ['section number', /§\s*\d/],
];
const IDS = [/\b(CM|C|O)-\d{1,2}\b/, /\bD\d{1,2}\b/, /\bE\d\b/, /\bW\d{1,2}[a-d]?\b/, /\bV7-\d+\b/];
const JUNK = [/\bundefined\b/, /\bNaN\b/, /\[object Object\]/, /Invalid Date/, /\$\{/];

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', mdash: '—', ndash: '–', rarr: '→', larr: '←', hellip: '…', times: '×', bull: '•', rsaquo: '›', lsaquo: '‹', deg: '°', micro: 'µ', copy: '©' };
function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return isFinite(n) ? String.fromCodePoint(n) : m; }
    return ENT[e.toLowerCase()] != null ? ENT[e.toLowerCase()] : m;
  });
}
const TAG = /<\/?[a-zA-Z][^\s>\/]*(?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*\s*\/?>/g;
function visibleText(html) {
  return decode(String(html || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(TAG, ' ')
    .replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ').trim();
}
function context(text, idx, len) { const a = Math.max(0, idx - 40); return (a > 0 ? '…' : '') + text.slice(a, idx + len + 40).trim() + (idx + len + 40 < text.length ? '…' : ''); }
/* The decisions strip (<aside class="dec-mark">, from decisions7.js) is a study note laid over a screen, not the app's
   own words: it names v7's own decision cards by their ids and quotes their text. scan() leaves it out unless {marks:true};
   the smoke run checks the strip on its own (checkMarks: placement, never throws, its own words). */
const MARK_RE = /<aside class="dec-mark"[\s\S]*?<\/aside>/g;
function withoutMarks(html) { return String(html == null ? '' : html).replace(MARK_RE, ' '); }
function markStrips(html) { return String(html == null ? '' : html).match(MARK_RE) || []; }
/* scan(html, {ids:true, marks:false}) → [{kind:'banned'|'id'|'junk', word, ctx}] */
function scan(html, o) {
  const text = visibleText(o && o.marks ? html : withoutMarks(html));
  const out = [];
  const all = (re) => { const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); const r = []; let m; while ((m = g.exec(text)) && r.length < 50) { r.push(m); if (!m[0]) g.lastIndex++; } return r; };
  const fromData = (m) => !!(o && o.isData && o.isData(text, m.index, m[0].length));
  for (const [word, re] of BANNED) {
    const ms = all(re); const ui = ms.find((m) => !fromData(m));
    if (ui) out.push({ kind: 'banned', word, ctx: context(text, ui.index, ui[0].length) });
    else if (ms.length) out.push({ kind: 'data-word', word, ctx: context(text, ms[0].index, ms[0][0].length) });
  }
  if (!o || o.ids !== false) for (const re of IDS) {
    const ms = all(re); const ui = ms.find((m) => !fromData(m));
    if (ui) out.push({ kind: 'id', word: ui[0], ctx: context(text, ui.index, ui[0].length) });
    else if (ms.length) out.push({ kind: 'data-word', word: ms[0][0], ctx: context(text, ms[0].index, ms[0][0].length) });
  }
  for (const re of JUNK) { const m = re.exec(text); if (m) out.push({ kind: 'junk', word: m[0], ctx: context(text, m.index, m[0].length) }); }
  return out;
}
function links(html) {
  const out = new Set();
  const re = /\s(?:href|data-href)\s*=\s*("([^"]*)"|'([^']*)')/gi; let m;
  while ((m = re.exec(String(html || '')))) { const v = decode(m[2] != null ? m[2] : m[3]); if (v[0] === '#') out.add(v); }
  return [...out];
}
/* verbatim data text, to tell UI copy from library/workbook content (and, on the Decisions page, from the cards' quoted text) */
const DATA_GLOBALS = ['ISSUES', 'ISSUE_TASKS', 'SEED', 'CATALOGUE', 'READINGS', 'PLANT_PROFILES', 'NEXT_PHASE_FLOWS', 'NEXT_PHASE_CAUSES', 'RCA_MAPS', 'FORM_RULES', 'SCADA_FORM', 'DB_PALETTE'];
function corpusOf(W, names) {
  const seen = new Set(); const parts = [];
  const walk = (x, d) => {
    if (x == null || d > 8) return;
    if (typeof x === 'string') { if (x.length > 3) parts.push(x.replace(/\s+/g, ' ')); return; }
    if (typeof x !== 'object' || seen.has(x)) return; seen.add(x);
    if (Array.isArray(x)) x.forEach((y) => walk(y, d + 1)); else Object.keys(x).forEach((k) => walk(x[k], d + 1));
  };
  (names || DATA_GLOBALS).forEach((g) => walk(W[g], 0));
  return parts.join('\n');
}
/* isDataIn(corpus) → (text, index, length) → true when the match sits inside verbatim corpus text */
function isDataIn(corpus) {
  return (text, i, len) => {
    if (!corpus) return false;
    const left = text.slice(Math.max(0, i - 16), i + len).trim(); const right = text.slice(i, i + len + 16).trim();
    return (left.length > len + 3 && corpus.includes(left)) || (right.length > len + 3 && corpus.includes(right)) || corpus.includes(text.slice(Math.max(0, i - 6), i + len + 6));
  };
}
/* decisionsCorpus(W): the decision cards' own text (the quoted words, evidence) and the plain words for the quoted IDs */
function decisionsCorpus(W) {
  const dec = W.V7DEC || {};
  const ids = dec.IDS ? Object.keys(dec.IDS).map((k) => dec.IDS[k]) : [];
  return corpusOf({ V7_DECISIONS: W.V7_DECISIONS, IDS: ids }, ['V7_DECISIONS', 'IDS']);
}
module.exports = { visibleText, scan, links, BANNED, IDS, JUNK, decode, installDom, corpusOf, isDataIn, decisionsCorpus, MARK_RE, withoutMarks, markStrips };
if (require.main !== module) return;

/* ── arguments ───────────────────────────────────────────────────────────────────────────────────────────── */
const ARGS = { max: 600, crawl: true, advance: true, strict: false, verbose: false, only: '', stub: null, list: false };
for (const a of process.argv.slice(2)) {
  if (a === '--no-crawl') ARGS.crawl = false;
  else if (a === '--no-advance') ARGS.advance = false;
  else if (a === '--strict') ARGS.strict = true;
  else if (a === '-v' || a === '--verbose') ARGS.verbose = true;
  else if (a === '--list') ARGS.list = true;
  else if (a.startsWith('--only=')) ARGS.only = a.slice(7);
  else if (a.startsWith('--max=')) ARGS.max = Math.max(1, +a.slice(6) || 600);
  else if (a === '--stub') ARGS.stub = path.join(__dirname, 'ui7.stub.js');
  else if (a.startsWith('--stub=')) ARGS.stub = path.resolve(a.slice(7));
  else { console.error('unknown option ' + a); process.exit(2); }
}

/* ── stub DOM: enough for string-rendering routes and for modules that touch the DOM at load ────────────────── */
function installDom() {
  const g = global;
  const classList = () => { const s = new Set(); return { add: (...c) => c.forEach((x) => s.add(x)), remove: (...c) => c.forEach((x) => s.delete(x)), toggle: (c, f) => { const on = f === undefined ? !s.has(c) : !!f; if (on) s.add(c); else s.delete(c); return on; }, contains: (c) => s.has(c), get length() { return s.size; } }; };
  function el(tag) {
    const e = {
      tagName: String(tag || 'div').toUpperCase(), nodeName: String(tag || 'div').toUpperCase(), nodeType: 1, children: [], childNodes: [], style: {}, dataset: {}, attributes: {},
      innerHTML: '', outerHTML: '', textContent: '', innerText: '', value: '', checked: false, disabled: false, className: '', id: '', name: '', type: '',
      classList: classList(), parentNode: null, parentElement: null, firstChild: null, lastChild: null, nextSibling: null, previousSibling: null,
      offsetTop: 0, offsetLeft: 0, offsetHeight: 0, offsetWidth: 0, scrollTop: 0, scrollLeft: 0, scrollHeight: 0, clientHeight: 0, clientWidth: 0,
      setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; },
      hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k); }, removeAttribute(k) { delete this.attributes[k]; }, toggleAttribute() { return false; },
      addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
      appendChild(c) { this.children.push(c); return c; }, removeChild(c) { return c; }, insertBefore(c) { return c; }, replaceChild(c) { return c; },
      append() {}, prepend() {}, after() {}, before() {}, remove() {}, replaceWith() {}, insertAdjacentHTML() {}, insertAdjacentElement() {}, cloneNode() { return el(tag); },
      querySelector() { return null; }, querySelectorAll() { return []; }, getElementsByTagName() { return []; }, getElementsByClassName() { return []; },
      closest() { return null; }, matches() { return false; }, contains() { return false; },
      focus() {}, blur() {}, click() {}, select() {}, scrollIntoView() {}, scrollTo() {}, scrollBy() {}, setSelectionRange() {}, showModal() {}, close() {},
      getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }; }, getClientRects() { return []; },
      animate() { return { finished: Promise.resolve(), cancel() {} }; },
    };
    return e;
  }
  const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] || null, get length() { return m.size; } }; };
  g.window = g; g.self = g; g.globalThis = g;
  const doc = el('#document');
  Object.assign(doc, {
    nodeType: 9, body: el('body'), head: el('head'), documentElement: el('html'), activeElement: null, title: '', cookie: '', readyState: 'complete', hidden: false, visibilityState: 'visible',
    createElement: el, createElementNS: (ns, t) => el(t), createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }), createDocumentFragment: () => el('#fragment'), createRange: () => ({ selectNodeContents() {}, setStart() {}, setEnd() {} }), createTreeWalker: () => ({ nextNode: () => null }),
    getElementById: () => null, getSelection: () => ({ removeAllRanges() {}, addRange() {} }), execCommand: () => false, contains: () => false, hasFocus: () => true,
  });
  g.document = doc;
  g.location = { hash: '#/plants', href: 'http://localhost/prototype.html#/plants', pathname: '/prototype.html', search: '', origin: 'http://localhost', host: 'localhost', protocol: 'http:', reload() {}, assign() {}, replace() {} };
  g.history = { length: 1, state: null, replaceState() {}, pushState() {}, back() {}, forward() {}, go() {} };
  try { Object.defineProperty(g, 'navigator', { value: { userAgent: 'node-smoke', language: 'en-IN', languages: ['en-IN'], clipboard: { writeText: () => Promise.resolve(), readText: () => Promise.resolve('') }, onLine: true }, configurable: true, writable: true }); } catch (e) { /* keep node's */ }
  g.localStorage = store(); g.sessionStorage = store();
  g.addEventListener = () => {}; g.removeEventListener = () => {}; g.dispatchEvent = () => true;
  g.innerWidth = 1280; g.innerHeight = 800; g.devicePixelRatio = 1; g.scrollX = 0; g.scrollY = 0; g.pageYOffset = 0;
  g.scrollTo = () => {}; g.scrollBy = () => {};
  g.matchMedia = () => ({ matches: false, media: '', addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  g.requestAnimationFrame = () => 0; g.cancelAnimationFrame = () => {};
  g.requestIdleCallback = () => 0; g.cancelIdleCallback = () => {};
  g.getComputedStyle = () => ({ getPropertyValue: () => '' });
  g.CSS = { escape: (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, (c) => '\\' + c), supports: () => false };
  g.alert = () => {}; g.confirm = () => true; g.prompt = () => null; g.print = () => {}; g.open = () => null;
  g.Event = g.Event || class Event { constructor(t, o) { this.type = t; Object.assign(this, o || {}); } preventDefault() {} stopPropagation() {} };
  g.CustomEvent = g.CustomEvent || class CustomEvent extends g.Event { constructor(t, o) { super(t, o); this.detail = o && o.detail; } };
  g.MutationObserver = class { observe() {} disconnect() {} takeRecords() { return []; } };
  g.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.HTMLElement = g.HTMLElement || class HTMLElement {};
  g.Element = g.Element || class Element {};
  g.Node = g.Node || class Node {};
  g.Blob = g.Blob || class Blob {};
  if (!g.URL.createObjectURL) g.URL.createObjectURL = () => 'blob:smoke';
  if (!g.URL.revokeObjectURL) g.URL.revokeObjectURL = () => {};
  g.V7_NO_V6_SHELL = true;
}

/* ── run ─────────────────────────────────────────────────────────────────────────────────────────────────── */
const T0 = performance.now();
const FAIL = []; const WARN = [];
const fail = (kind, where, msg, extra) => FAIL.push({ kind, where, msg, extra });
const warn = (kind, where, msg, extra) => WARN.push({ kind, where, msg, extra });
function frame(e) {
  const st = String(e && e.stack || '');
  const line = st.split('\n').find((l) => /[\\/](assets|tests)[\\/][^\\/]+\.js/.test(l));
  const m = line && line.match(/[\\/]((?:assets|tests)[\\/][^\\/:]+\.js):(\d+)/);
  return m ? `${m[1].replace(/\\/g, '/')}:${m[2]}` : '';
}
function errMsg(e) { return `${e && e.name ? e.name + ': ' : ''}${e && e.message ? e.message : String(e)}${frame(e) ? '  (' + frame(e) + ')' : ''}`; }

process.on('uncaughtException', (e) => { fail('async', 'timer or callback', errMsg(e)); });
process.on('unhandledRejection', (e) => { warn('async', 'promise', errMsg(e)); });

installDom();
const consoleErrors = []; let capture = false;
const origError = console.error; const origWarn = console.warn;
console.error = (...a) => { if (capture) consoleErrors.push(a.map((x) => (x && x.message ? x.message : String(x))).join(' ')); else origError(...a); };
console.warn = (...a) => { if (capture) consoleErrors.push('warn: ' + a.map(String).join(' ')); else origWarn(...a); };

function scriptOrder() {
  try {
    const html = fs.readFileSync(path.join(ROOT, 'prototype.html'), 'utf8');
    const re = /<script[^>]*\bsrc\s*=\s*["']assets\/([^"'?]+)(?:\?[^"']*)?["']/gi; const out = []; let m;
    while ((m = re.exec(html))) out.push(m[1]);
    if (out.length >= 7) return { order: out, from: 'prototype.html' };
  } catch (e) { /* fall back */ }
  return { order: DEFAULT_ORDER, from: 'built-in list' };
}
const { order: ORDER, from: ORDER_FROM } = scriptOrder();
const missing = []; const loaded = []; let stubbed = false;
for (const f of ORDER) {
  let file = path.join(ASSETS, f);
  if (!fs.existsSync(file)) {
    if (f === 'core7.js' && ARGS.stub && fs.existsSync(ARGS.stub)) { file = ARGS.stub; stubbed = true; }
    else { missing.push(f); continue; }
  }
  try { vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: file }); loaded.push(f); }
  catch (e) { fail('load', f, errMsg(e)); }
}
const allPresent = missing.length === 0;
const W = global; const UI = W.V7UI; const V7 = W.V7;
if (missing.length) (ARGS.strict ? fail : warn)('missing', 'assets', missing.join(', '));
if (!UI) { fail('load', 'ui7.js', 'window.V7UI is not defined'); return finish(); }
if (!V7) { fail('load', 'core7.js', 'window.V7 is not defined' + (missing.includes('core7.js') ? ' (core7.js missing; try --stub)' : '')); }
if (V7 && typeof V7.boot === 'function') { try { V7.boot(); } catch (e) { fail('boot', 'V7.boot()', errMsg(e)); } }

const CORPUS = corpusOf(W);
const isData = isDataIn(CORPUS);
/* The Decisions page quotes the earlier drafts and v6 in order to decide on their words: a banned
   word inside a card's own text is a warning there; the page's own copy is still checked. */
const DEC_CORPUS = decisionsCorpus(W);
const isDecData = isDataIn(DEC_CORPUS);
const isDataOnDecisions = (text, i, len) => isData(text, i, len) || isDecData(text, i, len);
const call = (fn, fb) => { try { const v = fn(); return v == null ? fb : v; } catch (e) { return fb; } };
const arr = (x) => (Array.isArray(x) ? x : []);
function plantKeys() { return arr(call(() => V7.plants(), [])).map((p) => p && p.key).filter(Boolean); }
const SAMPLED_EQ = new Map();          // plant → Set(eqId) actually rendered
function sampleEq(key) {
  const groups = new Map();
  for (const e of arr(call(() => V7.equipment(key), []))) {
    if (!e || e.id == null) continue;
    const t = e.type || e.typeName || e.dbType || e.code || '?';
    if (!groups.has(t)) groups.set(t, []);
    if (groups.get(t).length < 3) groups.get(t).push(String(e.id));
  }
  const ids = [].concat(...groups.values());
  SAMPLED_EQ.set(key, new Set(ids));
  return ids;
}
const idsOf = (list) => arr(list).map((x) => x && (x.id != null ? x.id : x.pid)).filter((x) => x != null).map(String);
function libCodes() { const c = idsOf(arr(call(() => V7.libTypes(), [])).map((t) => ({ id: t && (t.code || t.id) }))); return c.length ? c : arr(W.CATALOGUE).map((t) => t.code); }
function decisionIds() { const d = arr(W.V7_DECISIONS).map((x) => x && x.id).filter(Boolean); return d.length ? d : Array.from({ length: 21 }, (_, i) => 'D' + (i + 1)); }
const HARVEST = new Map();               // `${pattern}|${param}` → Set(values) seen in links
const UNSAMPLED = new Set();
function sample(param, prevLit, bound, pattern, optional) {
  const key = bound.plant || bound.key || bound.plantKey;
  const p = String(param);
  if (/^(plant|key|plantKey)$/.test(p)) return plantKeys();
  if (prevLit === 'eq' || /^eq(Id)?$/.test(p)) return key ? sampleEq(key) : [];
  if (prevLit === 'alert' || p === 'alertId') return key ? idsOf(call(() => V7.alerts(key, {}), [])) : [];
  if (prevLit === 'issue' || p === 'issueId') return key ? idsOf(call(() => V7.issues(key, {}), [])) : [];
  if (prevLit === 'task' || p === 'taskId') { if (!key) return []; const t = idsOf(call(() => V7.tasks(key, {}), [])); return t.length ? t : idsOf(call(() => V7.schedules(key, {}), [])); }
  if (prevLit === 'library' || p === 'code' || p === 'typeCode') return libCodes();
  if (prevLit === 'decisions') return decisionIds();
  const h = HARVEST.get(pattern + '|' + p);
  if (h && h.size) return [...h];
  if (!optional) UNSAMPLED.add(`${pattern} :${p}`);
  return [];
}
function expand(r) {
  let combos = [{ parts: [], bound: {} }];
  r.segs.forEach((s, i) => {
    const prevLit = i > 0 && r.segs[i - 1].lit ? r.segs[i - 1].lit : null;
    const next = [];
    for (const c of combos) {
      if (s.lit) { next.push({ parts: c.parts.concat(s.lit), bound: c.bound }); continue; }
      if (s.opt) next.push(c);
      for (const v of sample(s.param, prevLit, c.bound, r.pattern, s.opt)) next.push({ parts: c.parts.concat(encodeURIComponent(v)), bound: Object.assign({}, c.bound, { [s.param]: v }) });
    }
    combos = next;
  });
  return combos.map((c) => c.parts.join('/'));
}

const STATS = new Map(); const RENDERED = new Set(); const QUEUE = []; const DEAD = new Map();
let pass = 'start'; let renders = 0;
const stat = (pattern) => { if (!STATS.has(pattern)) STATS.set(pattern, { n: 0, fail: 0, ms: 0, slow: '' }); return STATS.get(pattern); };
function isSampledEq(m) {
  const segs = m.route.segs; const params = m.params;
  for (let i = 1; i < segs.length; i++) if (!segs[i].lit && segs[i - 1].lit === 'eq') {
    const key = params.plant || params.key; const id = params[segs[i].param];
    if (key && id != null) { if (!SAMPLED_EQ.has(key)) sampleEq(key); return SAMPLED_EQ.get(key).has(String(id)); }
  }
  return true;
}
function checkLinks(html, where) {
  for (const href of links(html)) {
    if (href === '#' || href === '#/') { warn('link', where, `bare "${href}" link (use data-act or a route)`); continue; }
    if (!href.startsWith('#/')) continue;
    if (/^#\/p\/[^/]+\/eq\/[^/?]+\/phone\b/.test(href)) fail('old-phone', where, `link to the phone view that v8 took out: ${href}`);
    const m = UI.match(href);
    if (!m) { if (!DEAD.has(href)) DEAD.set(href, where); continue; }
    if (!ARGS.crawl || pass !== 'start') continue;
    const p = href.slice(2);
    if (RENDERED.has(p)) continue;
    if (ARGS.only && !m.pattern.includes(ARGS.only)) continue;
    m.route.segs.forEach((s) => { if (!s.lit && m.params[s.param] != null) { const k = m.pattern + '|' + s.param; if (!HARVEST.has(k)) HARVEST.set(k, new Set()); HARVEST.get(k).add(m.params[s.param]); } });
    if (!isSampledEq(m)) continue;
    QUEUE.push(p);
  }
}
/* v8, second round: sentences the fixes took out. A page that carries one again fails, whatever route it is on */
const GONE = [
  [/there is nothing to set here|Start by \/ fix by follow the severity/, 'an alert page states its times a second time'],
  [/one line in the day(?:'|&#39;)s message|people are told once for it/, 'a visit is one of the places counted in the day\'s message, not a line of it'],
  [/Unless it is an emergency|nothing is sent, an emergency included|trial firings, Emergencies included|During Commissioning no alert opens|On a new plant nothing is sent, Emergencies included/, 'a plant being set up says what it sends in one statement'],
  [/task intervals and criticalities follow/, 'what follows the library is limits and task intervals'],
  [/content guessed/, '"To confirm" reads as a sentence'],
  [/nobody else hears of it|Overdue since/, 'work that is past its time is Late, and the line under it is said from what was recorded'],
  [/at this plant yet \(add one in the User Center\)/, 'a role the plant does not have is said in a short line of its own'],
];
function checkHtml(html, where, pattern) {
  const ids = !/^decisions/.test(pattern || '');
  for (const f of scan(html, { ids, isData: ids ? isData : isDataOnDecisions })) {
    if (f.kind === 'data-word' && !ids) { warn('quoted', where, `"${f.word}" quoted in a decision card`, f.ctx); continue; }
    if (f.kind === 'data-word') { warn('data-word', where, `"${f.word}" inside verbatim library or workbook text`, f.ctx); continue; }
    fail(f.kind, where, `"${f.word}"`, f.ctx);
  }
  if (/data-act="(p7|work):usercenter"/.test(html)) fail('v8', where, 'a User Center button that only shows a message: it should be a link');
  /* v8, second round: words that were taken out stay out, on every page the run draws */
  for (const [gone, why] of GONE) if (gone.test(html)) fail('v8', where, why);
  if (/^library\/:code/.test(pattern || '') && /Follows the library/.test(html)) fail('v8', where, 'a library type\'s own page carries a "Follows the library" chip');
  if (/^p\/:plant\/(tasks|task\/:id)$/.test(pattern || '') && /\bOverdue\b/.test(visibleText(html))) fail('v8', where, 'work that is past its time is Late: Overdue is the word of an issue');
  checkLinks(html, where);
}
function renderOne(p) {
  if (RENDERED.has(p + '@' + pass)) return;
  RENDERED.add(p + '@' + pass); if (pass === 'start') RENDERED.add(p);
  const m = UI.match('#/' + p);
  if (!m) { warn('route', '#/' + p, 'no route matches'); return; }
  const st = stat(m.pattern);
  if (st.n >= ARGS.max) return;
  st.n++; renders++;
  W.location.hash = '#/' + p; W.location.href = 'http://localhost/prototype.html#/' + p;
  const where = '#/' + p + (pass === 'start' ? '' : '  [' + pass + ']');
  consoleErrors.length = 0; capture = true;
  const t = performance.now(); let out; let err = null;
  try { out = m.route.fn(m.params); } catch (e) { err = e; }
  const ms = performance.now() - t; capture = false;
  if (ms > st.ms) { st.ms = ms; st.slow = p; }
  if (ms > 1500) warn('slow', where, `${Math.round(ms)} ms`);
  consoleErrors.splice(0).forEach((e) => warn('console', where, e));
  if (err) { st.fail++; fail('throw', where, errMsg(err)); return; }
  if (typeof out !== 'string') { st.fail++; fail('type', where, `renderFn returned ${out === null ? 'null' : typeof out}, not an html string`); return; }
  if (!out.trim()) warn('empty', where, 'rendered an empty string');
  const before = FAIL.length;
  checkHtml(out, where, m.pattern);
  checkMarks(out, p, where, m.pattern);
  if (FAIL.length > before) st.fail++;
}
/* the decisions strip on this render: never throws (either prototype), on the page exactly when markerHtml says so, once,
   after the page header and before the tabs, never on a Decisions page; its own words clean, card text quoted */
const MARKS = { pages: 0, fixture: 0, more: 0 };
function checkMarks(html, p, where, pattern) {
  const D = W.V7DEC;
  if (!D || typeof D.markerHtml !== 'function') return;
  const v = W.V7_VARIANT == null ? '1' : String(W.V7_VARIANT);
  let mine = '';
  for (const variant of ['1', '2']) {
    let m;
    try { m = D.markerHtml(variant, p); } catch (e) { fail('marks', where, `the decisions strip threw (prototype ${variant}): ${errMsg(e)}`); continue; }
    if (typeof m !== 'string') { fail('marks', where, `markerHtml returned ${m === null ? 'null' : typeof m}, not a string`); continue; }
    if (variant === v) mine = m;
  }
  const strips = markStrips(html);
  if (/^decisions/.test(pattern || '')) { if (strips.length || mine) fail('marks', where, 'a Decisions page carries the decisions strip'); return; }
  if (!mine) { if (strips.length) fail('marks', where, 'the page carries a strip that markerHtml does not give'); return; }
  if (strips.length !== 1 || strips[0] !== mine) { fail('marks', where, `${strips.length} strips on the page, want exactly the one markerHtml gives`); return; }
  MARKS.pages++; if (pass === 'strip') { MARKS.fixture++; if (/class="dm dm-more"/.test(mine)) MARKS.more++; }
  const at = html.indexOf(mine); const head = html.indexOf('<header class="ph">'); const tabs = html.indexOf('<nav class="tabs"');
  if (head >= 0 && at < html.indexOf('</header>', head)) fail('marks', where, 'the strip sits inside or before the page header');
  if (tabs >= 0 && at > tabs) fail('marks', where, 'the strip sits after the tabs');
  for (const f of scan(mine, { ids: false, marks: true, isData: isDataOnDecisions })) {
    if (f.kind === 'data-word') { warn('quoted', where + ' (decisions strip)', `"${f.word}" quoted in a decision card`, f.ctx); continue; }
    fail(f.kind, where + ' (decisions strip)', `"${f.word}"`, f.ctx);
  }
}

const ROUTES = UI.routes();
if (ARGS.list) {
  for (const r of ROUTES) console.log(`${r.pattern.padEnd(34)} ${expand(r).length} sampled`);
  process.exit(0);
}
// shell chrome (top bar and the sample clock's bar)
for (const p of ['plants', 'p/digitalpaani', 'p/vedanta', 'p/manesar', 'library', 'differences']) {
  let html = '';
  try { html = UI.chromeHtml(p); } catch (e) { fail('throw', 'shell ' + p, errMsg(e)); }
  checkHtml(html, 'shell (top bar and sample clock) at #/' + p, 'shell');
}

// pass 1: sampled params, then the crawl
for (const r of ROUTES) { if (ARGS.only && !r.pattern.includes(ARGS.only)) continue; for (const p of expand(r)) QUEUE.push(p); }
while (QUEUE.length && renders < 20000) renderOne(QUEUE.shift());
const pass1 = { renders, ms: performance.now() - T0 };

// unknown route falls back to All Plants
try { const html = UI.renderPath('#/no/such/page'); if (!/All Plants/.test(visibleText(html))) fail('router', '#/no/such/page', 'unknown route did not fall back to All Plants'); } catch (e) { fail('throw', '#/no/such/page', errMsg(e)); }

// v8: what the console says about the day's work, criticality and who is told, checked against the engine that decides it
if (V7 && !ARGS.only) {
  const v8 = (name, ok, detail) => { if (!ok) fail('v8', name, detail || 'not as expected'); };
  const text = (html) => visibleText(String(html || '')).replace(/\s+/g, ' ');
  const page = (p) => { try { return String(UI.renderPath('#/' + p) || ''); } catch (e) { fail('throw', '#/' + p, errMsg(e)); return ''; } };
  const fmtH = (h) => { const r = h >= 48 ? Math.round(h / 24) * 24 : Math.max(1, Math.round(h)); return (Math.abs(r - h) > 0.01 ? 'about ' : '') + W.V7SEV.fmt(r); };
  const caught = (what, fn) => { const keep = UI[what]; let got = null; UI[what] = (o) => { got = o; return null; }; try { fn(); } catch (e) { fail('throw', what, errMsg(e)); } finally { UI[what] = keep; } return got; };
  const live = call(() => V7.plants(), []).filter((p) => p.state === 'live').map((p) => p.key);
  try {
    // the old phone view of one piece of equipment is gone; the Languages page points at the phone itself
    v8('no route draws a phone view of one piece of equipment', !UI.routes().some((r) => /\/phone\b/.test(r.pattern)));
    const lg = page('languages');
    v8('the Languages page links to the phone, and to no phone card', /href="user\/index\.html#live"/.test(lg) && /See it on the phone/.test(text(lg)) && !/phone card/i.test(text(lg)) && !/\/phone"/.test(lg));

    // a task's help follows the day: the morning message, late by the engine's own rule, in the User Center's way of writing a time
    const H = W.V7HELP73; const T = W.V8TELL; const SV = W.V7SEV;
    if (H && T && SV && live.length) {
      const all = live.flatMap((k) => call(() => V7.tasks(k), []).map((t) => ({ k, t })));
      const cal = all.filter((x) => x.t.kind !== 'line' && x.t.intervalH); const year = cal.find((x) => x.t.intervalH >= 8640); const day = cal.find((x) => x.t.intervalH === 24); const line = all.find((x) => x.t.kind === 'line');
      v8('the sample plants have a daily and a yearly task to check the help on', !!year && !!day);
      [year, day].filter(Boolean).forEach((x) => { const s = text(H.task(x.k, x.t.id)); const span = V7.lateSpanH(x.t.intervalH);
        v8(`task help, ${x.t.everyText}: the morning message, and late ${fmtH(span)} after it was due`, /in the morning message on the day it is due/.test(s) && s.includes(`only once it is late, which is ${fmtH(span)} after it was due`) && (call(() => V7.people(x.k), []).some((p) => p.role === 'l4') ? s.includes(`twice late, which is ${fmtH(Math.max(2 * span, span + 24))} after it was due`) : s.includes('No Senior Lead at this plant: nobody is told that it is twice late.')), s.slice(0, 400));
        v8(`task help, ${x.t.everyText}: nothing of the old model`, !/in the app, when it is due|Overdue|Tasks tab|7[23] days/.test(s), s.slice(0, 400)); });
      if (year) v8('a yearly task is late after 7 days, never more', /which is 7 days after it was due/.test(text(H.task(year.k, year.t.id))));
      if (line) { const s = text(H.task(line.k, line.t.id)); v8('work a reading raises: told at once, late a day after it was raised', /at once, on its own, when the reading raises it/.test(s) && /only once it is late, which is 1 day after it was raised/.test(s), s.slice(0, 400)); }
      if (day) { const before = text(H.task(day.k, day.t.id)); T.setDay('lead', 'morning', 'none'); const off = text(H.task(day.k, day.t.id)); T.resetDay(); const back = text(H.task(day.k, day.t.id));
        v8('the task help changes when the day\'s messages change in the User Center', /Leads\s*: not told that it is late/.test(off) && !/not told that it is late/.test(before) && back === before, off.slice(0, 300)); }
      const lt = call(() => V7.libTypes(), []).map((t) => call(() => V7.libType(t.code), null)).find((t) => t && arr(t.schedules).some((x) => x.every && !/run-hours/.test(x.everyText || '')));
      v8('the library has a task on a calendar interval to check the help on', !!lt);
      if (lt) { const x = lt.schedules.find((y) => y.every && !/run-hours/.test(y.everyText || '')); const s = text(H.typeTask(lt, x)); v8('a library task says the same rule', /in the morning message on the day it is due/.test(s) && /only once it is late, which is /.test(s) && !/in the app, when it is due|Overdue/.test(s), s.slice(0, 300)); }
      // times are written as the User Center writes them
      const al = live.flatMap((k) => call(() => V7.alerts(k, {}), []).filter((a) => a.state === 'on' && a.bands && (a.bands.major != null || a.bands.minor != null)).map((a) => ({ k, a })))[0];
      if (al) { const s = text(H.alert(al.k, al.a.id)); const b = al.a.bands.major != null ? 'major' : 'minor'; const em = b === 'major' && !!al.a.emergency; const t = SV.plant(al.k, em ? 'emergency' : b);
        v8('alert help writes hours in full, from the User Center\'s times', (s.includes(em ? `Marked Emergency: start within ${SV.fmt(t.start)}, fix within ${SV.fmt(t.fix)}.` : `Start within ${SV.fmt(t.start)}, fix within ${SV.fmt(t.fix)}.`) || /raises the task/.test(s)) && !/\b\d+(\.\d+)? h\b/.test(s), s.slice(0, 500));
        v8('the alert page writes hours in full too', !/within \d+(\.\d+)? h\b/.test(text(page(`p/${al.k}/alert/${encodeURIComponent(al.a.id)}`)))); }
    }

    // criticality: what it does, and a chip that says where the value comes from
    const OB = W.V7OBJ;
    if (OB && OB.openTier && OB._test && live.length) {
      const hit = live.flatMap((k) => call(() => V7.equipment(k), []).map((e) => ({ k, e }))).find((x) => x.e.tierFrom === 'worked' && x.e.tierSource && x.e.tierSource.libValue && x.e.tierSource.libValue !== x.e.tier);
      v8('the sample plants have equipment whose process differs from its type, to check the criticality sheet on', !!hit);
      if (hit) {
        const sh = caught('openSheet', () => OB.openTier(hit.k, hit.e.id)); const body = text(sh && sh.body); const st = OB._test.getVS();
        v8('the criticality sheet says what criticality does in v8', /orders the work, Critical first/.test(body) && /the Lead the same afternoon/.test(body) && /It sets no times and no reminders/.test(body) && !/late task is reminded|who is told next/.test(body), body.slice(0, 400));
        const row = st ? OB._test.vsState(st).rows.tier : null;
        v8('its chip says the equipment follows its process, not the library', !!row && /As its process /.test(text(row.chip)) && !/Follows the library/.test(text(row.chip)) && row.ref === '' && row.back === false, row ? text(row.chip) + ' | ' + row.ref : 'no sheet');
        if (st) { st.vals.tier = hit.e.tierSource.libValue; st.note = ''; const r0 = OB._test.saveTier(); const asked = r0 === false && /Say why this one differs from its process/.test(String(st.err || ''));
          st.err = null; st.note = 'It feeds the only train that runs'; OB._test.saveTier(); const now = call(() => V7.eq(hit.k, hit.e.id), {});
          v8('equipment can be kept at its type\'s own criticality by hand, with a reason, where its process says otherwise', asked && now.tier === hit.e.tierSource.libValue && now.tierFrom === 'hand' && W.V7CRIT.pinned(hit.k, hit.e.id) === true, `${asked} ${now.tier} ${now.tierFrom}`);
          caught('openSheet', () => OB.openTier(hit.k, hit.e.id)); const st2 = OB._test.getVS(); const row2 = st2 ? OB._test.vsState(st2).rows.tier : null; if (st2) { st2.vals.tier = st2.lib.tier; OB._test.saveTier(); } const back = call(() => V7.eq(hit.k, hit.e.id), {});
          v8('"Back to its process" takes a value set by hand off again', !!st2 && st2.hand === true && !!row2 && !/As its process /.test(text(row2.chip)) && back.tier === hit.e.tier && back.tierFrom === 'worked' && W.V7CRIT.pinned(hit.k, hit.e.id) === false, `${back.tier} ${back.tierFrom}`); }
      }
    }

    // Report a problem: who is told comes from the User Center's table
    const WK = W.V7WORK; const UC = W.V7UC;
    if (WK && WK._reportBody && UC && live.length) {
      const k = live[0]; const e = call(() => V7.equipment(k), []).find((x) => call(() => V7.issueTypes(x.type), []).length);
      if (e) { const capF = (s) => s.charAt(0).toUpperCase() + s.slice(1); const s1 = text(WK._reportBody(k, e.id));
        v8('Report a problem says who is told in the table\'s own words', ['minor', 'major', 'emergency'].every((b) => s1.includes(capF(UC.clause(b, 'now')))) && !/Operators by WhatsApp; Leads in the app/.test(s1), s1.slice(-500));
        const lead = arr(UC.ROLES).find((r) => r.name === 'Lead'); const was = UC.clause('minor', 'now'); const r = lead ? UC.set('minor', lead.id, 'now', 'none') : { ok: false }; const s2 = text(WK._reportBody(k, e.id)); UC.reset('minor');
        v8('and it changes when the table changes', !!r.ok && UC.clause('minor', 'now') === was && !s2.includes(capF(was)) && s1.includes(capF(was)), s2.slice(-400)); }
    }

    // a plant's own times for its issues: the User Center's names for the moments, and the clock as it runs
    if (W.V7SEV && W.V7SEV.plantCard && live.length) { const s = text(W.V7SEV.plantCard(live[0])); const t = W.V7SEV.plant(live[0], 'major');
      v8('the Severity timelines card uses the User Center\'s names for the moments', s.includes(`Nobody has started after ${W.V7SEV.fmt(t.start)}`) && s.includes(`Overdue: not fixed after ${W.V7SEV.fmt(t.fix)}`) && s.includes(`Twice overdue: still not fixed after ${W.V7SEV.fmt(t.fix * 2)}`) && !/Not started in|Not fixed in|is chased/.test(s), s.slice(0, 400));
      v8('and says how the clock counts', /opened or last became more severe/.test(s) && /told only while the reading is past its limits/.test(s) && !/The clock waits/.test(s));
      const open = UI._handlers && UI._handlers['sv:open']; const md = open ? caught('modal', () => open({ getAttribute: (a) => ({ 'data-plant': live[0], 'data-band': 'major' })[a] || null })) : null; const d = text(md && md.body);
      v8('its dialog says the same', !!md && /opened or last became more severe/.test(d) && /Twice overdue: still not fixed after/.test(d) && /differs from the User Center/.test(d) && !/The library keeps its own/.test(d), d.slice(0, 400)); }

    // links that used to be buttons with a message, and words v8 took out
    const setup = call(() => V7.plants(), []).filter((p) => p.state !== 'live').map((p) => p.key);
    setup.forEach((k) => { const h = page('p/' + k); if (/User Center/.test(text(h))) v8(`#/p/${k}: the User Center controls go to its People view`, /href="#\/users\?view=people[&"]/.test(h) && !/href="#\/users"/.test(h)); });
    /* v8: Lead sign-off, on a step or on the whole task */
    { const fl = text(page('flows/f_cip')); v8('#/flows/f_cip: the steps that need the Lead say so', (fl.match(/Lead sign-off/g) || []).length === 2, fl.slice(0, 200));
      const lk = live.find((k) => call(() => V7.task(k, 's_mbr_cip'), null));
      if (lk) { const tp = text(page('p/' + lk + '/task/s_mbr_cip')); v8('a task page says where the Lead signs off, and shows no wait until one is asked', /Lead sign-off\s*On step 2 and 7 of 7/.test(tp) && !/Waiting for the Lead/.test(tp), tp.slice(0, 300)); }
      const dy = text(page('users?view=day')); v8('#/users?view=day: work that waits for a sign-off is not chased with the Operator', /waits for the Lead\'s sign-off is not chased with the Operator/.test(dy), ''); }
    { const h = page('users?view=people'); const s = text(h); const ks = call(() => V7.plants(), []).map((p) => p.key);
      v8('#/users?view=people: every plant has its people with role, way and language, and a person can be added and changed', ks.every((k) => h.includes('data-act="uc:pp-edit" data-plant="' + k + '"')) && /Add a person/.test(s) && /Language/.test(s) && /Reached/.test(s) && !/only lists/.test(s) && call(() => V7.people(ks[0]), []).every((p) => h.includes('data-id="' + p.id + '"')), s.slice(0, 200));
      const f = page('users?view=people&plant=' + ks[ks.length - 1]); v8('#/users?view=people&plant=…: the plant asked for comes first', new RegExp('pp-card is-focus').test(f) && f.indexOf('is-focus') < f.indexOf('data-plant="' + ks[0] + '"'), ''); }
    if (live.length) { const s = text(page(`p/${live[0]}/task/no-such-task`)); v8('a task that is not there: no word of the story', /sample plants start again/.test(s) && !/\bstory\b/.test(s), s.slice(0, 300)); }
    ['library', 'library?lib=process', 'library?lib=plant', 'library?lib=causes'].forEach((p) => { const h = page(p); const m = /<p class="pg-sub[^"]*">([\s\S]*?)<\/p>/.exec(h); const s = text(h);
      v8(`#/${p}: the lead names what its tabs hold`, !/\b(Two|Three) libraries\b/.test(s) && /equipment types, \d+ unit-process types/.test(s) && (!/>Flows</.test(h) && !/Flows/.test(s) || /and the flows\./.test(s)), m ? text(m[1]) : s.slice(0, 200)); });
    { const ing = page('ingest'); v8('the ingest page: no word of the story', /Read the equipment/.test(text(ing)) && !/\bthe story\b|Decisions page/.test(text(ing)), text(ing).slice(0, 300)); }
    const fl = call(() => V7.alert('manesar', 'a_flood'), null); if (fl) { const s = text(page('activity')); const m = /Sump flooding[^·]*·\s*([^.]{0,80})/.exec(s);
      v8('the Activity line for the flood alert agrees with the alert', !!m && (fl.emergency ? true : !/Emergency/.test(m[1])) && /Major when it reads ON/.test(m[1]), m ? m[0] : 'no line'); }
  } catch (e) { fail('throw', 'v8 console checks', errMsg(e)); }
}

// v8, the second round of fixes: one or more checks for each decision on the console (C1 to C16). Every scenario starts from the
// sample plants as they begin (V7.reset), and they are put back at the end, so the passes that follow start clean.
if (V7 && !ARGS.only) {
  const v8 = (name, ok, detail) => { if (!ok) fail('v8', name, detail || 'not as expected'); };
  const text = (html) => visibleText(String(html || '')).replace(/\s+/g, ' ');
  const page = (p) => { try { W.location.hash = '#/' + p; W.location.href = 'http://localhost/prototype.html#/' + p; return String(UI.renderPath('#/' + p) || ''); } catch (e) { fail('throw', '#/' + p, errMsg(e)); return ''; } };
  const caught = (what, fn) => { const keep = UI[what]; let got = null; UI[what] = (o) => { got = o; return null; }; try { fn(); } catch (e) { fail('throw', what, errMsg(e)); } finally { UI[what] = keep; } return got; };
  const el = (data) => ({ getAttribute: (a) => (Object.prototype.hasOwnProperty.call(data, a) ? data[a] : null) });
  const act = (name, data) => { const fn = UI._handlers && UI._handlers[name]; if (!fn) { fail('v8', name, 'no such handler'); return undefined; } return fn(el(data)); };
  const src = (f) => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } };
  const rows = (html) => String(html).split('<li class="dif').slice(1).map((x) => '<li class="dif' + x.split('</li>')[0]);
  const fresh = () => { try { V7.reset(); } catch (e) { fail('throw', 'V7.reset()', errMsg(e)); } };
  const H = W.V7HELP73; const T = W.V8TELL; const SV = W.V7SEV; const VS = W.V7VISITS; const CT = W.V7CRIT; const PL = W.V7PLANT; const TL = { A: 'Critical', B: 'Essential', C: 'Standard' };
  const NEVER = 'Nothing is sent to anyone until go live.'; const WAS = 'Nothing is sent while the plant is being set up, except an Emergency, which still reaches the Leads.';
  const re = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  try {
    fresh();
    const all = call(() => V7.plants(), []).map((p) => p.key); const live = call(() => V7.plants(), []).filter((p) => p.state === 'live').map((p) => p.key);
    v8('second round: the modules the checks read are loaded', !!(H && T && SV && VS && CT && PL && live.length && typeof V7.wasLive === 'function'));
    const firstProblem = (k) => { for (const e of call(() => V7.equipment(k), [])) { const its = call(() => V7.issueTypes(e.type), []); if (its.length) return { e, it: its[0] }; } return null; };
    /* the process a piece of equipment follows: the most critical one it takes part in */
    const procOf = (k, id) => { let best = null; call(() => CT.upsOfEq(k, id), []).forEach((u) => { const t = CT.upTier(k, u.id); if (t && (!best || 'ABC'.indexOf(t.tier) < 'ABC'.indexOf(best.tier))) best = { tier: t.tier, tag: u.tag, id: u.id }; }); return best; };
    const difTab = (k) => (PL.tabs(k).find((t) => t.id === 'differences') || {}).count || 0;

    /* ── C1: one statement of what a plant being set up sends, on every screen of that plant ─────────────── */
    const setupSays = (k, line, other, tag) => {
      const home = text(page('p/' + k));
      v8(`C1 ${tag}: the plant header says it`, new RegExp('Being set up since [^.]*\\. ' + re(line)).test(home) && !home.includes(other) && !/Unless it is an emergency/.test(home), home.slice(0, 300));
      if (/The trial so far/.test(home)) v8(`C1 ${tag}: the trial card on the home says it`, new RegExp('The trial so far Since [^.]*\\. ' + re(line)).test(home), (/The trial so far.{0,300}/.exec(home) || [''])[0]);
      const iss = text(page(`p/${k}/issues`));
      v8(`C1 ${tag}: the Issues page says it`, iss.includes(`${line} A person can report a problem at any time.`) && !iss.includes(other) && !/Emergencies included|no alert opens one/.test(iss), iss.slice(0, 400));
      const als = call(() => V7.alerts(k, {}), []).filter((a) => a.state === 'trial' && a.bands && a.bands.major != null); const marked = als.find((a) => a.emergency); const plain = als.find((a) => !a.emergency);
      [marked, plain].filter(Boolean).forEach((a) => { const s = text(H.alert(k, a.id)); v8(`C1 ${tag}: the help of an alert ${a.emergency ? 'marked Emergency' : 'that is not marked'} says it`, s.includes(line) && !s.includes(other) && !/an emergency included/.test(s), s.slice(0, 600)); });
      const x = firstProblem(k); const rep = x ? call(() => V7.report(k, x.e.id, x.it.id, { band: 'minor' }), null) : null; const s = rep && rep.ok ? text(page(`p/${k}/issue/${rep.id}`)) : '';
      v8(`C1 ${tag}: the note on an issue page says it`, s.includes(`Opened during the Commissioning trial. ${line} It stays out of the counts.`), s.slice(0, 300));
      return { marked, plain };
    };
    const never = all.filter((k) => !live.includes(k) && !V7.wasLive(k)); let newMarked = false;
    v8('C1: the sample has a plant that was never Live', never.length > 0);
    never.forEach((k) => { const r = setupSays(k, NEVER, 'except an Emergency', `#/p/${k} (never Live)`);
      if (r.marked) { newMarked = true; const s = text(H.alert(k, r.marked.id)); v8(`C1 #/p/${k}: on a new plant an alert marked Emergency tells nobody yet`, /Nobody yet\./.test(s) && !/still opens an issue/.test(s), s.slice(0, 400)); } });
    v8('C1: a new plant has an alert marked Emergency to read the help of', newMarked);
    fresh();
    { const kw = live.find((k) => call(() => V7.alerts(k, {}), []).some((a) => a.emergency)) || live[0]; const ret = call(() => V7.returnToCommissioning(kw, 'smoke: set up again'), null);
      v8('C1: a Live plant returned to set-up has been Live', !!ret && ret.ok && V7.wasLive(kw) && V7.plant(kw).state === 'commissioning');
      const r = setupSays(kw, WAS, NEVER, `#/p/${kw} (Live before)`); const home = text(page('p/' + kw));
      v8(`C1 #/p/${kw}: the foot of the home agrees with its header`, /An Emergency still opens an issue and reaches the Leads/.test(home) && !/an Emergency too/.test(home), (/While the plant is being set up.{0,260}/.exec(home) || [''])[0]);
      v8('C1: the plant returned to set-up has an alert marked Emergency', !!r.marked);
      if (r.marked) { const s = text(H.alert(kw, r.marked.id)); v8('C1: there an alert marked Emergency still tells the Leads, and its help says so', /For now, only the Leads, and only for its Emergency\./.test(s) && /still opens an issue, with no call and no hooter/.test(s) && !/Nobody yet\./.test(s), s.slice(0, 500));
        const ap = text(page(`p/${kw}/alert/${encodeURIComponent(r.marked.id)}`)); v8('C1: and its page says the statement in the same words', ap.includes(`apart from its Emergency. ${WAS}`), ap.slice(0, 400)); } }

    /* ── C2: criticality on the Deviations page is measured against the process ──────────────────────────── */
    fresh();
    { const ov = live.flatMap((k) => call(() => V7.overrides({ plant: k }), []).filter((o) => o.target && o.target.kind === 'tier').map((o) => ({ k, o, up: procOf(k, o.eqId) }))).find((x) => x.up && TL[x.up.tier] !== x.o.plantValue);
      v8('C2: the sample has a criticality set by hand on equipment that follows a process', !!ov);
      if (ov) { const { k, o, up } = ov; const li = rows(page(`p/${k}/differences`)).find((x) => x.includes(`>${o.tag} · criticality<`)) || ''; const s = text(li);
        v8('C2: its row reads "Here ... · Its process ...", with "Back to its process"', s.includes(`Here ${o.plantValue}`) && s.includes(`Its process ${up.tag}: ${TL[up.tier]}`) && /Back to its process/.test(s) && !/Library (Critical|Essential|Standard)/.test(s) && !/Back to the library value/.test(s), s);
        const det = text(page(`p/${k}/eq/${encodeURIComponent(o.eqId)}/details`));
        v8('C2: the equipment\'s own list of deviations measures it the same way', det.includes(`${o.tag} · criticality ${o.plantValue} Its process ${up.tag}: ${TL[up.tier]}`), (/Deviations from the library.{0,260}/.exec(det) || [''])[0]);
        const dl = caught('confirm', () => act('lib:revert', { 'data-id': o.id })); const body = text(dl && dl.body);
        v8('C2: the dialog states the true result', !!dl && dl.title === 'Back to its process?' && dl.ok === 'Follow its process' && body.includes(`goes from ${o.plantValue} to ${TL[up.tier]}, the criticality of its process ${up.tag}.`) && !/library's/.test(body), body);
        const toast = dl ? caught('toast', () => dl.onOk()) : ''; const e = call(() => V7.eq(k, o.eqId), {});
        v8('C2: and so does the toast, and the equipment then follows its process', String(toast).includes(`${o.tag} follows its process ${up.tag} again: ${TL[up.tier]}.`) && e.tier === up.tier && e.tierFrom === 'worked' && !rows(page(`p/${k}/differences`)).some((x) => x.includes(`>${o.tag} · criticality<`)), `${toast} | ${e.tier} ${e.tierFrom}`); } }
    fresh();
    { const hit = live.flatMap((k) => call(() => V7.equipment(k), []).map((e) => ({ k, e }))).find((x) => x.e.tierFrom === 'worked' && x.e.tierSource && x.e.tierSource.libValue && x.e.tierSource.libValue !== x.e.tier);
      v8('C2: the sample has equipment whose process differs from its type', !!hit);
      if (hit) { const { k, e } = hit; const up = procOf(k, e.id); const own = e.tierSource.libValue; const n0 = difTab(k); const why = 'It feeds the only train that runs';
        const before = text(page(`p/${k}/eq/${encodeURIComponent(e.id)}`));
        CT.setPin(k, e.id, true, why);
        const html = page(`p/${k}/differences`); const li = rows(html).find((x) => x.includes('data-crit="pin"') && x.includes(`>${e.tag} · criticality<`)) || ''; const s = text(li);
        v8('C2: equipment kept at its type\'s value by hand is a row of its own, with its reason and a way back', s.includes(`Here ${TL[own]}`) && s.includes(`Its process ${up.tag}: ${TL[up.tier]}`) && s.includes(why) && /Back to its process/.test(s), s || 'no row');
        v8('C2: it counts in the tab\'s number, in the page\'s own count, on the home and on All Plants', difTab(k) === n0 + 1 && new RegExp(`All ${n0 + 1}\\b`).test(text(html)) && text(page('p/' + k)).includes(`${n0 + 1} deviations from the library`) && text(page('plants')).includes(`${n0 + 1} deviations`), `${n0} → ${difTab(k)}`);
        const chipNow = text(page(`p/${k}/eq/${encodeURIComponent(e.id)}`));
        v8('C2: on its page the chip says it was set at this plant, not "from its type"', chipNow.includes(`Criticality: ${TL[own]} set at this plant`) && !/Criticality: \w+ from its type/.test(chipNow) && before.includes(`Criticality: ${TL[up.tier]} as its process ${up.tag}`), (/Criticality: .{0,60}/.exec(chipNow) || [''])[0]);
        const dl = caught('confirm', () => act('lib:pin-back', { 'data-plant': k, 'data-eq': e.id })); const body = text(dl && dl.body);
        const toast = dl ? caught('toast', () => dl.onOk()) : '';
        v8('C2: its way back says the true result and takes it off the list', !!dl && body.includes(`goes from ${TL[own]} to ${TL[up.tier]}, the criticality of its process ${up.tag}.`) && String(toast).includes(`${e.tag} follows its process ${up.tag} again: ${TL[up.tier]}.`) && CT.pinned(k, e.id) === false && difTab(k) === n0, `${body} | ${toast}`);
        const u = call(() => V7.structure(k).ups, [])[0]; const t0 = u ? CT.upTier(k, u.id) : null;
        if (u && t0) { const to = t0.lib === 'A' ? 'B' : 'A'; const why2 = 'The only one of its kind at this plant'; CT.setUpTier(k, u.id, to, why2);
          const li2 = rows(page(`p/${k}/differences`)).find((x) => x.includes('data-crit="up"') && x.includes(`>${u.tag} · criticality of the process<`)) || ''; const s2 = text(li2);
          v8('C2: a process changed for the plant is a row of its own, with its reason and a way back, and counts', s2.includes(`Here ${TL[to]}`) && s2.includes(`Library ${TL[t0.lib]}`) && s2.includes(why2) && /Back to the library value/.test(s2) && difTab(k) === n0 + 1, s2 || 'no row');
          const d2 = caught('confirm', () => act('lib:up-back', { 'data-plant': k, 'data-up': u.id })); const b2 = text(d2 && d2.body); const t2 = d2 ? caught('toast', () => d2.onOk()) : '';
          v8('C2: its way back puts the process back to its library type', !!d2 && b2.includes(`goes from ${TL[to]} to the library's ${TL[t0.lib]}.`) && String(t2).includes(`the process ${u.tag} is back to the library value, ${TL[t0.lib]}.`) && CT.ownUps(k).length === 0 && difTab(k) === n0, `${b2} | ${t2}`); } } }

    /* ── C6: a plant's own two times are measured against the User Center ────────────────────────────────── */
    fresh();
    { const k = live[0]; const lib = SV.lib('major'); const r = SV.setPlant(k, 'major', { start: Math.max(1, lib.start / 4), fix: Math.max(2, lib.fix / 4) }, { reason: 'tuned', note: 'Short staffed at night' });
      const o = call(() => V7.overrides({ plant: k }), []).find((x) => x.target && x.target.kind === 'sevtime'); const li = o ? rows(page(`p/${k}/differences`)).find((x) => x.includes('when one stays open')) || '' : ''; const s = text(li);
      v8('C6: on Deviations the reference of a plant\'s own times is labelled "User Center"', !!r.ok && !!o && s.includes(`User Center Nobody has started after ${SV.fmt(lib.start)}`) && !/Library Nobody has started/.test(s) && /Back to the User Center's times/.test(s) && !/Back to the library value/.test(s), s.slice(0, 500));
      const dl = o ? caught('confirm', () => act('lib:revert', { 'data-id': o.id })) : null; const body = text(dl && dl.body);
      v8('C6: and its way back names the User Center too', !!dl && dl.title === 'Back to the User Center\'s times?' && dl.ok === 'Use the User Center\'s times' && /to the User Center's: Nobody has started after/.test(body) && !/the library's/.test(body), body.slice(0, 300)); }

    /* ── C3: the line under a visit is said from what was recorded (V8TELL.visitState) ───────────────────── */
    fresh();
    { const f = (ms) => `<${ms}>`; const b = { open: true, late: true, lateAt: 1, hasLead: true, hasSenior: true, leadAt: 2, seniorAt: 3 }; const L = (o) => VS.toldLine(o, f);
      v8('C3: a visit that is not late', L({ ...b, late: false }) === 'In the Operator\'s list today. It is late if it is still not done at <1>.', L({ ...b, late: false }));
      v8('C3: late, at a plant with no Lead', L({ ...b, hasLead: false }) === 'Late since <1>. This plant has no Lead, so nobody is told that it is late. The Senior Lead is told on <3> if it is still not done.', L({ ...b, hasLead: false }));
      v8('C3: late, the Lead\'s message turned off', L({ ...b, leadOff: true, leadAt: null }) === 'Late since <1>. The Lead\'s message about late work is turned off in the User Center. The Senior Lead is told on <3> if it is still not done.', L({ ...b, leadOff: true, leadAt: null }));
      v8('C3: late, the Lead told: the time is the time it was recorded', L({ ...b, leadTold: true, leadToldAt: 5 }) === 'Late since <1>. The Lead was told on <5>. The Senior Lead is told on <3> if it is still not done.' && L({ ...b, leadTold: true }) === 'Late since <1>. The Lead was told on <2>. The Senior Lead is told on <3> if it is still not done.', L({ ...b, leadTold: true, leadToldAt: 5 }));
      v8('C3: late, the Lead not told yet: nothing is said of the Senior Lead', L(b) === 'Late since <1>. The Lead is told on <2> if it is still not done.', L(b));
      const t = { ...b, leadTold: true, leadToldAt: 5 };
      v8('C3: the same four for the Senior Lead, with "twice late"', L({ ...t, hasSenior: false }) === 'Late since <1>. The Lead was told on <5>. This plant has no Senior Lead, so nobody is told that it is twice late.' && L({ ...t, seniorOff: true, seniorAt: null }) === 'Late since <1>. The Lead was told on <5>. The Senior Lead\'s message about twice late work is turned off in the User Center.' && L({ ...t, seniorTold: true, seniorToldAt: 7 }) === 'Late since <1>. The Lead was told on <5>. The Senior Lead was told on <7>.', L({ ...t, hasSenior: false }));
      /* on the page: every visit that is due carries that line, a visit of one job as well as one of several */
      const linesOk = (tag) => { let many = 0; let one = 0; const bad = [];
        live.forEach((k) => { const ts = V7.tasks(k); const own = {}; const html = VS.html(k, ts, true, (jobs, extra) => jobs.map((j) => { const x = extra ? extra(j) || '' : ''; if (extra) own[j.id] = x; return x; }).join(''));
          VS.of(ts, k).filter((v) => v.due != null && v.open).forEach((v) => { const c = VS.chase(k, v); if (!c || !c.open) return; const want = UI.esc(VS.toldLine(c, (ms) => V7.fmt(ms)));
            if (v.jobs.length > 1) { many++; if (!html.includes(want)) bad.push(`${k} ${v.key}: ${want}`); } else { one++; if (!String(own[v.jobs[0].id] || '').includes(want)) bad.push(`${k} ${v.key} (one job): ${want} / ${own[v.jobs[0].id]}`); } });
          const pg = text(page(`p/${k}/tasks`)); if (/\bOverdue\b/.test(pg)) bad.push(`${k}: the Tasks page says Overdue`); });
        v8(`C3 ${tag}: each visit that is due carries the line, one job or several, and no row says Overdue`, many > 0 && one > 0 && !bad.length, `${many} of several, ${one} of one · ${bad.slice(0, 3).join(' || ')}`); return { many, one }; };
      linesOk('at the start'); V7.advance(7 * 1440); linesOk('seven days on');
      /* the word on a late row: Late, or Twice late once the visit is */
      const words = live.map((k) => ({ k, w: VS.lateWords(k), late: V7.tasks(k).filter((x) => x.overdue) }));
      v8('C3: every late job has its word, Late or Twice late, and both occur after a week with nothing done', words.every((x) => x.late.length > 0 && x.late.every((j) => ['Late', 'Twice late'].includes(x.w[j.id])) && Object.keys(x.w).length === x.late.length) && words.some((x) => Object.values(x.w).includes('Twice late')) && words.some((x) => Object.values(x.w).includes('Late')), words.map((x) => `${x.k} ${x.late.length}/${Object.keys(x.w).length}`).join(' '));
      words.forEach((x) => { const html = page(`p/${x.k}/tasks?show=all`); const n = (html.match(/<div class="p7-sub tx-bad">(Late|Twice late)<\/div>/g) || []).length; const twice = (html.match(/<div class="p7-sub tx-bad">Twice late<\/div>/g) || []).length;
        v8(`C3 #/p/${x.k}/tasks: a late row is marked Late or Twice late`, n >= x.late.length && twice >= Object.values(x.w).filter((w) => w === 'Twice late').length && !/tx-bad">Overdue/.test(html), `${n} marks for ${x.late.length} late jobs`); });
      /* the Lead's message turned off: the page says so, and never "The Lead was told" */
      fresh(); T.setDay('lead', 'morning', 'none'); T.setDay('lead', 'afternoon', 'none'); V7.advance(3 * 1440);
      { let off = 0; let known = 0; const bad = []; live.forEach((k) => { if (!call(() => V7.people(k), []).some((p) => p.role === 'l3')) return; const pg = text(page(`p/${k}/tasks`)); if (/The Lead was told on/.test(pg)) bad.push(k + ': says the Lead was told');
          VS.of(V7.tasks(k), k).filter((v) => v.due != null && v.open).forEach((v) => { const c = VS.chase(k, v); if (c && c.open && c.late && typeof c.leadOff === 'boolean') known++; if (c && c.open && c.late && c.leadOff === true) { off++; if (!pg.includes('The Lead\'s message about late work is turned off in the User Center.')) bad.push(k + ': does not say it is turned off'); } }); });
        /* the engine says a message is off in visitState().leadOff; where a build does not give that field the page falls back, and only the second half is checked */
        v8('C3: with the Lead\'s messages turned off the line says so, and nothing says the Lead was told', (off > 0 || known === 0) && !bad.length, `${off} late visits · ${bad.join(' || ')}`); }
      fresh();
      /* the two notes, and the header of the file */
      const code = call(() => V7.libTypes(), []).map((x) => x.code).find((c) => VS.typeNote(c)); const tn = code ? text(VS.typeNote(code)) : '';
      v8('C3: a library type\'s Tasks tab says a visit is one of the places counted in the day\'s message', /it is one of the places counted in the day's message\./.test(tn) && !/one line in the day's message/.test(tn), tn);
      const job = live.flatMap((k) => VS.of(V7.tasks(k), k).filter((v) => v.jobs.length > 1).map((v) => ({ k, id: v.jobs[0].id })))[0]; const jn = job ? text(VS.jobNote(job.k, job.id)) : '';
      v8('C3: a job\'s page says the same of its visit', /the visit is one of the places counted in the day's message/.test(jn) && !/one line in the day's message/.test(jn), jn);
      const s0 = src('assets/visits711.js'); const head = s0.slice(0, s0.indexOf('*/'));
      v8('C3: the header of visits711.js says what v8 does, with no em dash', head.length > 500 && /work is told by the day/.test(head) && /nobody is told by criticality/.test(head) && !/\u2014/.test(head) && !/reminded/.test(head) && !/criticality of the most critical equipment/.test(head)); }

    /* ── C4: work past its time is Late on every console screen; Overdue is an issue's word ──────────────── */
    fresh(); V7.advance(4 * 1440);
    { const bad = []; let jobs = 0; let eqs = 0;
      live.forEach((k) => { const w = VS.lateWords(k); const late = V7.tasks(k).filter((x) => x.overdue);
        late.slice(0, 6).forEach((j) => { jobs++; const s = text(page(`p/${k}/task/${encodeURIComponent(j.id)}`)); if (!s.includes(`${w[j.id]}: ${j.kind === 'line' ? 'raised' : 'it was due'} ${V7.fmt(j.due)}.`)) bad.push(`${k}/${j.id}: no "${w[j.id]}: it was due"`); if (/\bOverdue\b/.test(s)) bad.push(`${k}/${j.id}: the job page says Overdue`); });
        const j1 = late.find((x) => x.eqIds && x.eqIds.length === 1 && !x.plantLevel); if (j1) { eqs++; const s = text(page(`p/${k}/eq/${encodeURIComponent(j1.eqIds[0])}/tasks`)); if (!/Late: (it was due|raised) /.test(s) || /\bOverdue\b/.test(s)) bad.push(`${k}: the equipment's Tasks tab`); }
        ['', '?show=all', '?show=shared', '?show=each'].forEach((q) => { if (/\bOverdue\b/.test(text(page(`p/${k}/tasks${q}`)))) bad.push(`${k}/tasks${q}`); });
        V7.tasks(k).slice(0, 40).forEach((j) => { if (/\bOverdue\b/.test(text(H.task(k, j.id)))) bad.push(`${k}: the help of ${j.id}`); }); });
      v8('C4: the job page says "Late: it was due ...", and no task screen or task help says Overdue', jobs > 0 && eqs > 0 && !bad.length, bad.slice(0, 4).join(' || ')); }

    /* ── C5: task help: a role the plant does not have, and the afternoon check's own way ────────────────── */
    fresh();
    { const k = live.find((x) => !call(() => V7.people(x), []).some((p) => p.role === 'l4')); const j = k ? V7.tasks(k).find((x) => x.kind !== 'line' && x.intervalH) : null;
      v8('C5: the sample has a Live plant with no Senior Lead', !!j);
      if (j) { const s = text(H.task(k, j.id)); v8('C5: a role the plant does not have gets its own short line', s.includes('No Senior Lead at this plant: nobody is told that it is twice late.') && !/twice late, which is/.test(s) && !/at this plant yet/.test(s), s.slice(0, 700)); }
      const k2 = live[0]; const j2 = V7.tasks(k2).find((x) => x.kind !== 'line' && x.intervalH === 24) || V7.tasks(k2).find((x) => x.kind !== 'line' && x.intervalH); const help = () => text(H.task(k2, j2.id));
      const same = help(); T.setDay('operator', 'afternoon', 'app'); const app = help(); T.setDay('operator', 'afternoon', 'none'); const none = help(); T.resetDay();
      v8('C5: the afternoon check is said by its own way', /, and in the afternoon check if it is still left\./.test(same) && /The afternoon check, if it is still left, comes in the app\./.test(app) && !/and in the afternoon check if it is still left/.test(app) && /The afternoon check is not sent\./.test(none) && help() === same, app.slice(0, 500)); }

    /* ── C7 and C13: a closed issue page ─────────────────────────────────────────────────────────────────── */
    fresh();
    { let done = null;
      for (const k of live) { for (const e of call(() => V7.equipment(k), [])) { const its = call(() => V7.issueTypes(e.type), []); if (!its.length) continue; const r = V7.report(k, e.id, its[0].id, { band: 'minor' }); if (!r || !r.ok) continue;
          const c = call(() => V7.causesFor(k, r.id), []).find((x) => /\.\s*$/.test(String(x.name))); if (!c) { V7.close(k, r.id, { note: 'smoke' }); continue; }
          V7.chooseCause(k, r.id, c.id); V7.close(k, r.id, { note: 'smoke' }); done = { k, id: r.id, name: String(c.name) }; break; } if (done) break; }
      v8('C7: the library has a cause whose name ends in a full stop', !!done);
      if (done) { const html = page(`p/${done.k}/issue/${done.id}`); const s = text(html); const bare = done.name.replace(/[.\s]+$/, '');
        v8('C7: the closed line of an issue page ends in one full stop', s.includes(`Closed: ${bare}. Took `) && !s.includes(`${bare}.. `), (/Closed: .{0,200}/.exec(s) || [''])[0]);
        const skip = html.split('<section class="wk-st is-skip').slice(1).map((x) => x.split('</section>')[0]);
        v8('C13: a step that was skipped is marked with the word Skipped, not with a dash', skip.length > 0 && skip.every((x) => /<span class="wk-n" aria-hidden="true"><\/span>/.test(x) && />Skipped</.test(x) && !/[\u2013\u2014]/.test(text(x))), text(skip[0] || '')); }
      const first = src('assets/ui7.js').split('\n')[0]; v8('C13: the first comment line of ui7.js has no em dash', /^\/\* v8/.test(first) && !/\u2014/.test(first), first);
      /* the reading also closes an issue someone had started, after a day back inside: the closed line then says so, in the engine's own words */
      fresh(); V7.advance(5 * 1440);
      const byReading = live.flatMap((k) => call(() => V7.issues(k, {}), []).filter((i) => i.closedHow === 'reading').map((i) => ({ k, i, line: (arr(i.log).slice().reverse().find((y) => /^Closed by the reading/.test(String(y.text))) || {}).text || '' })));
      const startedOne = byReading.find((x) => /had started it/.test(x.line)); const unstarted = byReading.find((x) => /nobody had started it/.test(x.line));
      [startedOne, unstarted].filter(Boolean).forEach((x) => { const s = text(page(`p/${x.k}/issue/${encodeURIComponent(x.i.id)}`));
        v8(`C7: an issue closed by the reading says how, ${x === startedOne ? 'when someone had started it' : 'when nobody had'}`, s.includes(`${x.line.replace(/[.\s]+$/, '')}. Took `) && (x !== startedOne || !/before anyone started it/.test(s)), (/Closed by the reading.{0,200}/.exec(s) || [''])[0]); });
      v8('C7: the sample has an issue the reading closed', byReading.length > 0); }

    /* ── C8: an alert's page states its times once ───────────────────────────────────────────────────────── */
    fresh();
    { const als = live.flatMap((k) => call(() => V7.alerts(k, {}), []).filter((a) => a.state === 'on' && a.bands && a.bands.major != null).map((a) => ({ k, a }))); const marked = als.find((x) => x.a.emergency); const plain = als.find((x) => !x.a.emergency && !call(() => V7.lineWork(x.k, { sensorId: x.a.sensorId, dir: x.a.dir }), []).length);
      v8('C8: the Live plants have an alert marked Emergency and one that is not', !!marked && !!plain);
      const count = (s, x) => s.split(x).length - 1;
      if (marked) { const html = page(`p/${marked.k}/alert/${encodeURIComponent(marked.a.id)}`); const s = text(html); const em = SV.plant(marked.k, 'emergency'); const mj = SV.plant(marked.k, 'major'); const want = `Marked Emergency: start within ${SV.fmt(em.start)}, fix within ${SV.fmt(em.fix)}.`;
        v8('C8: a marked alert says the Emergency times on its Major line, once, and no other clock for that line', count(s, want) === 1 && count(s, `fix within ${SV.fmt(mj.fix)}`) === (SV.fmt(mj.fix) === SV.fmt(em.fix) ? 1 : 0) && !/nothing to set here|Start by \/ fix by/.test(s) && html.includes('href="#/users?sev=emergency"'), (/What they must do.{0,300}/.exec(s) || [''])[0]); }
      if (plain) { const html = page(`p/${plain.k}/alert/${encodeURIComponent(plain.a.id)}`); const s = text(html); const set = ['minor', 'major'].filter((b) => plain.a.bands[b] != null);
        v8('C8: any other alert says the times of each of its severities once', set.every((b) => { const t = SV.plant(plain.k, b); return count(s, `Start within ${SV.fmt(t.start)}, fix within ${SV.fmt(t.fix)}.`) === 1; }) && count(s, 'fix within') === set.length && !/nothing to set here/.test(s) && html.includes('href="#/users?sev=major"'), (/What they must do.{0,300}/.exec(s) || [''])[0]); } }

    /* ── C9: the Library ─────────────────────────────────────────────────────────────────────────────────── */
    { const lt = call(() => V7.libTypes(), []).map((x) => call(() => V7.libType(x.code), null)).find((x) => x && /^New type, content guessed/.test(String(x.confirm || '')));
      v8('C9: the library has a type that is new and still to confirm', !!lt);
      if (lt) { const s = text(page(`library/${encodeURIComponent(lt.code)}/details`)); v8('C9: "To confirm" reads as a sentence', /To confirm: a new type, with content proposed from similar types: /.test(s) && !/content guessed/.test(s), (/To confirm.{0,200}/.exec(s) || [''])[0]); }
      const codes = call(() => V7.libTypes(), []).map((x) => x.code).slice(0, 12); const chips = codes.flatMap((c) => ['', '/issues', '/tasks', '/details'].map((t) => `library/${encodeURIComponent(c)}${t}`)).filter((p) => /Follows the library/.test(page(p)));
      v8('C9: no "Follows the library" chip on a library type\'s own page', codes.length > 0 && !chips.length, chips.slice(0, 3).join(', '));
      const never2 = all.filter((k) => !live.includes(k)); never2.forEach((k) => { const html = page('p/' + k); v8(`C9 #/p/${k}: the link to its Readings page is labelled Readings`, new RegExp(`/readings">Readings</a>`).test(html) && !/>Limits<\/a>/.test(html)); }); }

    /* ── C10: what follows the library is limits and task intervals ──────────────────────────────────────── */
    { const k = live.find((x) => call(() => V7.followShare(x), null)) || live[0]; const a = text(page('p/' + k)); const b = text(page(`p/${k}/differences`));
      v8('C10: the share that follows the library is said of limits and task intervals', /% of [\d,]+ limits and task intervals follow the library\./.test(b) && !/criticalities/.test(a + b), (/\d+% of.{0,80}/.exec(b) || [''])[0]);
      /* the sample Activity lines kept in data.js: the one about the Blower inspection steps says what the flow's own page says */
      const act = text(page('activity')); const ff = call(() => V7.fixFlowFor('c_intake', null), null); const job = call(() => V7.task('manesar', 'lw_bl1_filter'), null);
      v8('C10: the sample Activity line about the Blower inspection steps agrees with what follows those steps', /Updated the Blower inspection steps · The fix for a blocked intake filter follows it/.test(act) && !!ff && /Blower inspection/.test(ff.name) && (!/intake filter job on BL-1 runs it/.test(act) || !!(job && job.flowId)), (/Updated the Blower inspection.{0,90}/.exec(act) || [''])[0]); }

    /* ── C11: the go-live dialog names the roles nobody holds ────────────────────────────────────────────── */
    fresh();
    { const gap = all.find((k) => call(() => T.nobody(k), []).length); const full = all.find((k) => !call(() => T.nobody(k), []).length);
      v8('C11: the sample has a plant where a role is held by nobody', !!gap);
      if (gap) { const html = PL.nobodyLine(gap); const s = text(html); const gs = T.nobody(gap);
        v8('C11: the warning names each role and what it would have been told, with a link to the people', gs.every((g) => s.includes(`${g.role} (`)) && /What (that role|they) would have been told reaches nobody\./.test(s) && html.includes('href="#/users?view=people"') && (!gs.some((g) => g.cells.some((c) => !/, /.test(c))) || gs.some((g) => g.cells.filter((c) => !/, /.test(c)).every((c) => s.includes(c)))), s); }
      if (full) v8('C11: a plant where every role is held gets no warning', PL.nobodyLine(full) === '');
      const kl = live.find((k) => call(() => T.nobody(k), []).length);
      if (kl) { V7.returnToCommissioning(kl, 'smoke: go live again'); const can = !!call(() => V7.checklist(kl).canGoLive, false); const md = can ? caught('modal', () => PL.openGoLive(kl)) : null;
        v8('C11: the go-live dialog carries it', !can || (!!md && text(md.body).includes(text(PL.nobodyLine(kl))) && /reaches nobody/.test(text(md.body))), md ? text(md.body).slice(0, 300) : 'no dialog'); } }

    /* ── C12 and C14: what the files themselves hold ─────────────────────────────────────────────────────── */
    { const files = ['assets/struct73.js', 'assets/structure73.js', 'assets/object7.css', 'assets/plant7.css', 'tests/v73.test.js', 'assets/plant7.js', 'assets/work7.js', 'assets/help73.js', 'assets/object7.js', 'assets/lib7.js', 'assets/visits711.js', 'assets/home79.js', 'assets/data.js', 'assets/ovx78.js', 'assets/ui7.js', 'tests/ingest73.test.js'];
      const hits = files.filter((f) => /\bcard D\d|\(D\d{1,2}[):]|\/\* D\d{1,2}:|\(D\d{1,2}\b[^']/.test(src(f)));
      v8('C12: no comment names a decision card', files.every((f) => src(f).length > 0) && !hits.length, hits.join(', '));
      const mine = ['assets/plant7.js', 'assets/work7.js', 'assets/help73.js', 'assets/object7.js', 'assets/lib7.js', 'assets/visits711.js', 'assets/ui7.js', 'assets/home79.js', 'assets/ovx78.js'].filter((f) => /still not fixed|twice overdue:/i.test(src(f)));
      v8('C14: no console page file builds the line of a later moment of an issue: it is the engine\'s', !mine.length, mine.join(', ')); }

    /* ── C15: a count of places that are late counts places ──────────────────────────────────────────────── */
    fresh(); V7.advance(7 * 1440);
    { const bad = []; live.forEach((k) => { const vs = VS.of(V7.tasks(k), k).filter((v) => v.due != null && v.open).map((v) => ({ v, c: VS.chase(k, v) })).filter((x) => x.c && x.c.late); const places = new Set(vs.map((x) => x.c.place || T.placeOf(x.v) || '@plant')).size;
        const said = [text(page(`p/${k}/tasks`))].concat(V7.tasks(k).slice(0, 12).map((j) => text(H.task(k, j.id)))).join(' '); const m = said.match(/\b\d+ (?:late )?places?\b[^.]*\blate\b|\blate\b[^.]*\b\d+ places?\b/g) || [];
        m.forEach((x) => { const n = +(/(\d+) (?:late )?places?/.exec(x) || [])[1]; if (n !== places) bad.push(`${k}: "${x}" but ${places} places are late (${vs.length} visits)`); }); });
      v8('C15: where the Tasks page or the task help counts late places, it counts distinct places', !bad.length, bad.join(' || ')); }

    /* ── C16: the help of a task and of an alert describes v8 and nothing before it ──────────────────────── */
    fresh();
    { const OLD = /\breminder|\breminded|\bladder of|\bchased? by|by criticality|escalat|job by job|told by visit|at this plant yet|shows as Overdue|in the app, when it is due/i; const bad = [];
      /* a task's steps are the library's own words, so its help is read up to them */
      all.forEach((k) => { call(() => V7.tasks(k), []).forEach((j) => { const s = text(H.task(k, j.id)).split('What they must do')[0]; if (OLD.test(s)) bad.push(`${k} task ${j.id}: ${(OLD.exec(s) || [''])[0]}`); }); call(() => V7.alerts(k, {}), []).forEach((a) => { const s = text(H.alert(k, a.id)); if (OLD.test(s)) bad.push(`${k} alert ${a.id}: ${(OLD.exec(s) || [''])[0]}`); }); });
      v8('C16: no task help and no alert help carries a word of an earlier build', !bad.length, bad.slice(0, 4).join(' || '));
      const k = live[0]; const j = V7.tasks(k).find((x) => x.kind !== 'line' && x.intervalH); T.setDay('lead', 'morning', 'none'); const a = text(H.task(k, j.id)); T.setDay('lead', 'afternoon', 'none'); const b = text(H.task(k, j.id)); T.resetDay();
      v8('C16: the task help follows the engine when a Lead\'s morning message is off: only a Critical process still reaches a Lead', /Leads\s*: not told that it is late, unless its process is Critical: then they are told in the afternoon\./.test(a) && /Leads\s*: not told that it is late\. Their message is turned off in the User Center\./.test(b), a.slice(0, 500));
      const st = live.flatMap((x) => V7.tasks(x).filter((y) => y.statutory).map((y) => ({ k: x, id: y.id })))[0]; if (st) v8('C16: the Compliance chip of a task claims no rule of its own for late work', !/a late one reaches the Senior Lead/.test(page(`p/${st.k}/task/${encodeURIComponent(st.id)}`)));
      /* how an issue ends by itself: the alert help says what the User Center says (a started issue closes after a day back inside) */
      { const uc = text(page('users')); const a1 = live.flatMap((x) => call(() => V7.alerts(x, {}), []).filter((y) => y.clear && y.clear.value != null && y.bands && (y.bands.major != null || y.bands.minor != null)).map((y) => text(H.alert(x, y.id))))[0] || '';
        if (/stayed back inside its limits for a day closes by itself/.test(uc)) v8('C16: the alert help says how a started issue ends, as the User Center does', /An issue someone has started closes by itself once the reading has stayed back inside for a day\./.test(a1) && /An Emergency that nobody has started never closes by itself\./.test(a1) && !/An emergency never closes by itself/i.test(a1), a1.slice(0, 500)); }
      /* an alert On trial at a Live plant: the engine still opens an issue for an Emergency, so its help does not say "an emergency included" */
      const on = live.flatMap((x) => call(() => V7.alerts(x, {}), []).filter((y) => y.state === 'on' && y.bands && y.bands.major != null).map((y) => ({ k: x, a: y }))); const toTrial = (x) => { V7.setAlertState(x.k, x.a.id, 'off', { note: 'smoke' }); V7.setAlertState(x.k, x.a.id, 'trial'); return call(() => V7.alert(x.k, x.a.id), {}).state === 'trial' ? text(H.alert(x.k, x.a.id)) : null; };
      const m1 = on.find((x) => x.a.emergency); const p1 = on.find((x) => !x.a.emergency); const sm = m1 ? toTrial(m1) : null; const sp = p1 ? toTrial(p1) : null;
      v8('C16: an alert On trial at a Live plant sends nothing, except its Emergency when it is marked', sm != null && sp != null && /For now, only for its Emergency\./.test(sm) && /nothing is sent, except its Emergency, which opens an issue/.test(sm) && /Nobody yet\. This alert is On trial: each crossing is kept as a trial firing and nothing is sent\./.test(sp) && !/an emergency included/.test(sm + sp), String(sm).slice(0, 400)); }
  } catch (e) { fail('throw', 'v8 second-round checks', errMsg(e)); }
  fresh();
}

// pass 2: after the story clock moves on a day
let pass2 = null;
if (ARGS.advance && V7 && typeof V7.advance === 'function') {
  const t2 = performance.now(); const r0 = renders;
  let res = null;
  try { res = V7.advance(1440); } catch (e) { fail('throw', 'V7.advance(1440)', errMsg(e)); }
  pass = '+1 day'; STATS.forEach((s) => { s.n2 = s.n; });
  const cap = ARGS.max; ARGS.max = cap * 2;
  for (const r of ROUTES) {
    if (ARGS.only && !r.pattern.includes(ARGS.only)) continue;
    if (!r.segs.some((s) => !s.lit)) { renderOne(r.pattern); continue; }
    expand(r).slice(0, 150).forEach(renderOne);
  }
  for (const p of ['plants', 'p/digitalpaani', 'p/vedanta', 'p/manesar', 'p/bawal']) try { checkHtml(UI.chromeHtml(p), 'shell [+1 day]', 'shell'); } catch (e) { fail('throw', 'shell [+1 day]', errMsg(e)); }
  ARGS.max = cap;
  pass2 = { renders: renders - r0, ms: performance.now() - t2, res: res ? Object.keys(res).filter((k) => Array.isArray(res[k])).map((k) => `${k} ${res[k].length}`).join(', ') : '' };
}

// pass 3: the decisions strip on a sample of every route. While no card carries `where` yet, each card gets the routes of
// its own links for this pass (every third card also the same routes at any plant, so "+n more" shows); restored after.
let pass3 = null;
if (W.V7DEC && Array.isArray(W.V7_DECISIONS) && W.V7_DECISIONS.length) {
  const cards = W.V7_DECISIONS; const t3 = performance.now(); const r0 = renders;
  const fixture = !cards.some((d) => d && d.where);
  const saved = cards.map((d) => (d && Object.prototype.hasOwnProperty.call(d, 'where') ? { v: d.where } : null));
  if (fixture) {
    cards.forEach((d, k) => {
      if (!d) return;
      const ps = arr(d.links).map((l) => String((l && l.href) || '').replace(/^#\/?/, '').split('?')[0]).filter(Boolean);
      d.where = { 1: ps.concat(k % 3 === 0 ? ps.map((x) => x.replace(/^p\/[^/]+/, 'p/:plant')) : []), 2: ps };
    });
  }
  pass = 'strip'; const cap = ARGS.max; ARGS.max = Infinity;
  try {
    for (const r of ROUTES) {
      if (ARGS.only && !r.pattern.includes(ARGS.only)) continue;
      if (!r.segs.some((s) => !s.lit)) { renderOne(r.pattern); continue; }
      expand(r).slice(0, 40).forEach(renderOne);
    }
  } finally {
    ARGS.max = cap;
    if (fixture) cards.forEach((d, k) => { if (!d) return; if (saved[k]) d.where = saved[k].v; else delete d.where; });
  }
  pass3 = { renders: renders - r0, ms: performance.now() - t3, fixture };
}

// last, because it leaves the export in the page's boxes: the ingest page once the built-in export is read. What was pasted is the
// file's own text, so the boxes are left out; every word the page itself says about it is checked.
if (V7 && !ARGS.only && UI._handlers && UI._handlers['in:sample']) {
  pass = 'export read';
  try { UI._handlers['in:sample']({}); if (UI._handlers['in:same']) UI._handlers['in:same']({ value: 'own' });   /* and the box for a separate sensor list open */
    const html = String(UI.renderPath('#/ingest') || '');
    if (!/Also on the drawing, and not equipment/.test(visibleText(html))) fail('v8', '#/ingest', 'the built-in export was not read');
    if (!/LV_OS_TANK_CCT_1:DP/.test(html) || new RegExp(':U' + 'PT').test(html)) fail('v8', '#/ingest', 'the sample sensor tag does not end in the neutral suffix');
    checkHtml(html.replace(/<textarea[\s\S]*?<\/textarea>/g, ''), '#/ingest  [export read]', 'ingest');
  } catch (e) { fail('throw', '#/ingest  [export read]', errMsg(e)); }
}

// dead links, grouped by shape (#/p/*/alert/*) so a missing module reads as one line
const KEYS = new Set(plantKeys());
const AFTER_ID = new Set(['eq', 'alert', 'issue', 'task', 'library', 'decisions', 'activity']);
function shape(href) {
  const [p, q] = href.slice(2).split('?');
  const segs = p.split('/').map((s, i, a) => (KEYS.has(s) || /\d/.test(s) || (i > 0 && AFTER_ID.has(a[i - 1])) ? '*' : s));
  return '#/' + segs.join('/') + (q ? '?…' : '');
}
const SHAPES = new Map();
DEAD.forEach((where, href) => { const k = shape(href); if (!SHAPES.has(k)) SHAPES.set(k, { n: 0, eg: [], where }); const s = SHAPES.get(k); s.n++; if (s.eg.length < 2) s.eg.push(href); });
SHAPES.forEach((s, k) => ((allPresent || ARGS.strict) ? fail : warn)('dead-link', s.where, `${k}  (${s.n} link${s.n > 1 ? 's' : ''}, e.g. ${s.eg.join(', ')})`));
for (const u of UNSAMPLED) warn('unsampled', u, 'no values found for this param');
const soft = arr(UI._soft);
if (soft.length) warn('soft', 'V7 calls caught by ui7', [...new Set(soft)].slice(0, 6).join(' | '));
finish();

function finish() {
  const out = [];
  const t = (performance.now() - T0) / 1000;
  out.push(`v7 smoke · ${loaded.length}/${ORDER.length} assets loaded (order from ${ORDER_FROM})${missing.length ? ' · missing: ' + missing.join(', ') : ''}${stubbed ? ' · core7.js STUBBED' : ''}`);
  if (UI) {
    out.push(`routes: ${STATS.size} rendered of ${UI.routes().length} registered · pass 1: ${pass1Text()}${pass2Text()}`);
    if (typeof pass3 !== 'undefined' && pass3) out.push(`decisions strip: on ${MARKS.pages - MARKS.fixture} page renders from the live cards · pass 3 (${pass3.fixture ? 'fixture from each card\'s links' : 'the live cards'}): ${pass3.renders} renders, ${MARKS.fixture} with a strip, ${MARKS.more} with "+n more"`);
    const rows = [...STATS.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const w = Math.max(10, ...rows.map(([p]) => p.length));
    rows.forEach(([p, s]) => out.push(`  ${p.padEnd(w)}  ${String(s.n).padStart(4)}  ${s.fail ? ('FAIL ' + s.fail).padEnd(9) : 'ok'.padEnd(9)} slowest ${Math.round(s.ms)} ms`));
    const never = UI.routes().filter((r) => !STATS.has(r.pattern) && (!ARGS.only || r.pattern.includes(ARGS.only)));
    if (never.length) out.push(`  not rendered (no sample values): ${never.map((r) => r.pattern).join(', ')}`);
  }
  const group = (list) => { const g = new Map(); list.forEach((x) => { const k = x.kind; if (!g.has(k)) g.set(k, []); g.get(k).push(x); }); return g; };
  const lim = ARGS.verbose ? Infinity : 25;
  const show = (title, list) => {
    if (!list.length) return;
    const g = group(list);
    // de-duplicate identical messages across routes
    const seen = new Map();
    list.forEach((x) => { const key = x.kind + '|' + x.msg + '|' + (x.extra || ''); if (!seen.has(key)) seen.set(key, { x, n: 0 }); seen.get(key).n++; });
    out.push(`${title} (${list.length}, ${seen.size} distinct): ` + [...g.entries()].map(([k, v]) => `${k} ${v.length}`).join(', '));
    [...seen.values()].slice(0, lim).forEach(({ x, n }) => out.push(`  [${x.kind}] ${x.where}${n > 1 ? `  (+${n - 1} more)` : ''}\n      ${x.msg}${x.extra ? '\n      ' + x.extra : ''}`));
    if (seen.size > lim) out.push(`  … ${seen.size - lim} more distinct (use -v)`);
  };
  show('FAILURES', FAIL);
  show('warnings', WARN);
  out.push(`${FAIL.length ? 'RESULT: FAIL' : 'RESULT: PASS'} · ${FAIL.length} failures · ${WARN.length} warnings · ${t.toFixed(1)} s`);
  console.log(out.join('\n'));
  process.exit(FAIL.length ? 1 : 0);
}
function pass1Text() { return pass1 ? `${pass1.renders} renders in ${(pass1.ms / 1000).toFixed(1)} s` : 'not run'; }
function pass2Text() { return pass2 ? ` · pass 2 (+1 day: ${pass2.res || 'advanced'}): ${pass2.renders} renders` : ''; }
