/* v7/9 · tests/user.test.js — the user screens, checked with no browser (v7/10 adds the walkthrough of a fix):
   a unit process is called a process and "stage" means one of the six stages; filter chips; search from two characters, in four
   languages, over stages, processes and equipment; the plant selector only for a person with more than one plant; the assistant:
   what is most pressing, and what it answers.
   Usage: TZ=Asia/Calcutta node tests/user.test.js [-v]     Exit code 0 = pass. */
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const A = path.join(__dirname, '..', 'assets'); const UD = path.join(__dirname, '..', 'user'); const VERBOSE = process.argv.includes('-v');
const g = global; g.window = g; g.V7_NO_V6_SHELL = true; g.addEventListener = () => {}; g.removeEventListener = () => {};
const store = new Map();
g.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
const el0 = () => ({ classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, removeAttribute() {}, addEventListener() {}, appendChild() {}, remove() {}, querySelector: () => null, querySelectorAll: () => [], style: {}, dataset: {}, innerHTML: '' });
g.document = { querySelector: () => null, querySelectorAll: () => [], createElement: el0, body: el0(), onkeydown: null };
g.location = { hash: '#/plants', href: 'http://localhost/prototype.html#/plants' }; g.scrollTo = () => {}; g.Blob = g.Blob || function Blob() {}; if (!g.URL) g.URL = {};
/* the same files, in the same order, as the console's own test */
const list = eval('[' + fs.readFileSync(path.join(__dirname, 'v77.test.js'), 'utf8').match(/for \(const f of \[([^\]]+)\]/)[1] + ']');
for (const f of list) vm.runInThisContext(fs.readFileSync(path.join(A, f), 'utf8'), { filename: f });
for (const f of ['user-lang.js', 'walk-lang.js', 'find.js', 'assist.js', 'walk-art.js', 'walk.js', 'user.js']) vm.runInThisContext(fs.readFileSync(path.join(UD, f), 'utf8'), { filename: 'user/' + f });
g.V7.boot();
const U = g.USER; const F = g.US_FIND; const AS = g.US_ASSIST;
const results = [];
function check(area, name, ok, detail) { results.push(!!ok); if (VERBOSE || !ok) console.log(`${ok ? '  ok  ' : '  FAIL'} [${area}] ${name}${detail ? ' — ' + detail : ''}`); }
const fake = () => ({ innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], contains: () => true });
const mount = (s) => U.mount(fake(), s, {});
const text = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const said = (html) => text(html) + ' ' + (html.match(/(?:aria-label|title|placeholder)="[^"]*"/g) || []).join(' ');
const count = (html, re) => (html.match(re) || []).length;

const KEYS = U.plants().map((p) => p.key); const D = U.vmOf('digitalpaani'); const PR = U.presets(D);
const SIX = ['preliminary', 'primary', 'secondary', 'tertiary', 'utility', 'sludge'];

/* ── the plant, as the screens read it ── */
check('plant', 'every plant of the console can be shown, each with stages, processes and equipment', KEYS.length === 4 && KEYS.every((k) => { const v = U.vmOf(k); return v.ok && v.ups.length > 0 && v.eqs.length > 0 && v.stages.length > 0; }));
check('plant', 'a stage is one of the six stages, in their order', KEYS.every((k) => { const ks = U.vmOf(k).stages.map((s) => s.key).filter((x) => x !== '@none'); return ks.every((x) => SIX.includes(x)) && ks.join() === SIX.filter((x) => ks.includes(x)).join(); }), D.stages.map((s) => `${s.label} ${s.ups.length}`).join(', '));
check('plant', 'every process sits in one stage, and every stage lists its processes', D.ups.every((u) => D.stages.some((s) => s.key === u.stage && s.ups.includes(u))) && D.stages.reduce((n, s) => n + s.ups.length, 0) === D.ups.length);
check('plant', 'equipment knows its process, its stage, its sensors and whether it runs', D.eqs.length === D.eqCount && D.eqs.some((e) => e.upId !== '@loose' && e.stage) && D.eqs.some((e) => e.run === 'on') && D.eqs.some((e) => e.nSens > 0));

/* ── words: process, not unit process ── */
const frames = Object.keys(PR).map((k) => ({ k, s: PR[k]() }));
const html = {}; frames.forEach(({ k, s }) => { html[k] = mount(s).html(); });
const allEn = Object.keys(html).filter((k) => !/Hi$|Ta$/.test(k)).map((k) => said(html[k])).join(' ');
check('words', 'no screen says "unit process"', !/unit process/i.test(allEn));
check('words', 'the screens say Process and Processes', /Processes · \d+/.test(text(html.today)) && />Process</.test(html.up) && /In no process/.test(allEn));
check('words', '"Stage" is only the label of the six stages', /Stage, process or equipment/.test(said(html.search0)) && /Stages · 1/.test(text(html.searchStage)) && !/\d+ stages? in flow order/i.test(allEn));
const BAN = /\b(machine|custom|widget|estate|zone|binding|persistence|derived|diverg\w*|stale|PRD|next phase)\b/i;
check('words', 'none of the words the console keeps off its screens', !BAN.test(allEn), (allEn.match(BAN) || [''])[0]);
const W3 = g.US_WORDS; const thin = Object.keys(W3).filter((k) => !Array.isArray(W3[k]) || W3[k].length !== 3 || W3[k].some((x) => !x));
check('words', 'every word of the screens has Hindi, Marathi and Tamil', thin.length === 0 && Object.keys(W3).length > 250, thin.slice(0, 3).join(' | '));
['hi', 'mr', 'ta'].forEach((lg) => { const s = PR.today(); s.lang = lg; const h = text(mount(s).html()); const s2 = PR.issues(); s2.lang = lg; const h2 = text(mount(s2).html());
  check('words', `Overview and Issues in ${lg} leave no English label of the screen`, !/Most pressing now|Open issues|Needs attention|Nothing open|Not started|Processes ·|Overview|Tasks today/.test(h + h2)); });
{ const s = PR.today(); s.lang = 'hi'; const h = mount(s).html(); const names = D.ups.map((u) => u.typeName);
  check('words', 'the names of the processes are translated too', names.every((n) => U.word(n, 'hi') && U.word(n, 'mr') && U.word(n, 'ta')) && !new RegExp('us-en[^>]*>(' + names.map((n) => n.replace(/[()]/g, '.')).join('|') + ')<').test(h), names.filter((n) => !U.word(n, 'ta')).join(', ')); }

/* ── search ── */
const ix = F.index(D, U.word); const q = (s) => F.query(ix, s); const ids = (r, lv) => r.by[lv].map((h) => h.id).sort().join();
check('search', 'it looks through stages, processes and equipment, each once', ix.filter((e) => e.level === 'stage').length === D.stages.length && ix.filter((e) => e.level === 'up').length === D.ups.length && ix.filter((e) => e.level === 'eq').length === D.eqs.filter((e) => !e.isUp).length);
check('search', 'nothing is searched under two characters; spaces do not count', !q('').ok && !q('b').ok && !q(' b ').ok && q('b').total === 0 && q('bl').ok && F.MIN === 2 && !F.enough('प') && F.enough('पं'));
const blow = q('blower'); const blowers = D.eqs.filter((e) => !e.isUp && /blower/i.test(e.typeName + ' ' + e.name)).map((e) => e.id).sort().join();
check('search', 'a kind of equipment finds every one of that kind', blow.by.eq.length >= 3 && ids(blow, 'eq') === blowers, `${blow.by.eq.length} blowers`);
check('search', 'the same search typed in Hindi, Marathi or Tamil finds the same equipment', ids(q('ब्लोअर'), 'eq') === blowers && ids(q('ब्लोवर'), 'eq') === blowers && ids(q('ஊதி'), 'eq') === blowers && ids(q('ப்ளோவர்'), 'eq') === blowers);
const fp = ids(q('feed pump'), 'eq');
check('search', 'a name the plant wrote in English only is found from another language, word by word', fp.length > 0 && ids(q('फीड पंप'), 'eq') === fp && ids(q('फ़ीड पम्प'), 'eq') === fp && ids(q('ஃபீட் பம்ப்'), 'eq') === fp && ids(q('pump feed'), 'eq') === fp);
check('search', 'a typed beginning is enough, in any of the four', q('blo').by.eq.length === blow.by.eq.length && q('ब्लो').by.eq.length === blow.by.eq.length);
const sl = q('sludge');
check('search', 'a stage is found by its name, in four languages and by what people call it', sl.by.stage.length === 1 && sl.by.stage[0].id === 'sludge' && q('गाळ').by.stage.some((h) => h.id === 'sludge') && q('स्लज प्रबंधन').by.stage.some((h) => h.id === 'sludge') && q('கசடு').by.stage.some((h) => h.id === 'sludge') && q('biological').by.stage.some((h) => h.id === 'secondary') && q('प्रारंभिक').by.stage.some((h) => h.id === 'preliminary'));
const up0 = D.ups.find((u) => /-\d+$/.test(u.tag)) || D.ups[0]; const tagHit = q(up0.tag);
check('search', 'a tag is found exactly, first, and also typed without its dash', tagHit.hits[0].id === up0.id && q(up0.tag.replace(/[^A-Za-z0-9]/g, '').toLowerCase()).hits.some((h) => h.id === up0.id), up0.tag);
check('search', 'a process is found by the name of its library type in another language', q('अल्ट्राफिल्ट्रेशन').by.up.length === q('ultrafiltration').by.up.length && q('ultrafiltration').by.up.length > 0 && q('குளோரினேற்றம்').by.up.length === q('chlorination').by.up.length);
check('search', 'upper and lower case, accents and the nukta make no difference', ids(q('BLOWER'), 'eq') === blowers && F.norm('फ़ीड') === F.norm('फीड') && F.norm('Équipé') === 'equipe' && F.norm('MBBR - 1') === 'mbbr 1');
check('search', 'every typed word must match', q('feed blower').by.eq.length === 0 && q('conveyor').total === 0);
{ const mk = F.marker('blow'); const m1 = mk('MBBR Air Blower - 1'); const m2 = F.marker('फीड पंप')('Filter Feed Pump - 1'); const m3 = F.marker('zz')('Blower');
  check('search', 'the typed letters are marked in the row, also when typed in another language', /<b class="us-hl">Blow<\/b>er/.test(m1.html) && m1.hit && /<b class="us-hl">Feed<\/b> <b class="us-hl">Pump<\/b>|<b class="us-hl">Feed Pump<\/b>/.test(m2.html) && !m3.hit && m3.html === 'Blower', m2.html); }
{ const I = mount(PR.search1()); const off = I.html(); I.act('q-set', { q: 'bl' }); const on = I.html();
  check('search', 'the Search button is off, with a line that says why, until two characters are typed', /data-act="q-go" disabled/.test(off) && /Type 2 or more letters/.test(text(off)) && !/us-list/.test(off) && !/data-act="q-go" disabled/.test(on) && /us-list/.test(on)); }
{ const I = mount(PR.search()); const h0 = I.html(); const first = (h0.match(/data-act="eq" data-id="([^"]+)"/) || [])[1]; I.act('eq', { id: first }); const h1 = I.html(); I.act('back'); I.act('q-clear');
  check('search', 'a result opens the equipment, and the search is offered again as recent', !!first && /Part of the process|In no process/.test(text(h1)) && I.route()[0] === 'search' && /Recent/.test(text(I.html())) && /data-act="q-set" data-q="blower"/.test(I.html())); }
{ const I = mount(PR.searchStage()); I.act('stage', { id: 'sludge' }); const h = text(I.html());
  check('search', 'a stage opens Overview with that stage chosen', I.route()[0] === 'home' && /Showing \d+ of \d+/.test(h) && /Sludge handling/.test(h) && !/Preliminary \d/.test(h.split('Showing')[1].split('Sludge handling')[0])); }
{ const h = text(html.searchHi); const hT = text(html.searchTa);
  check('search', 'the review frames: Hindi typed on English screens, Tamil on Tamil screens', /Equipment · \d+/.test(h) && /கருவி · \d+/.test(hT)); }
{ const h = text(html.searchNone); check('search', 'nothing found says so, gives examples and offers the assistant', /Nothing matches “conveyor”/.test(h) && /Try a tag/.test(h) && /Ask the assistant/.test(h)); }
{ const s = PR.search0(); s.lang = 'hi'; const I = mount(s); I.act('q-set', { q: 'aeration' }); const h = I.html();
  check('search', 'a match on a word the row does not show says which word matched', /us-via/.test(h) && /aeration/.test(text(h))); }

/* ── filter chips ── */
{ const I = mount(PR.issues()); const h0 = I.html(); I.act('f', { l: 'issues', g: 'sev', v: 'emergency' }); const h1 = I.html(); I.act('f', { l: 'issues', g: 'sev', v: 'major' }); const h2 = I.html(); I.act('f', { l: 'issues', g: 'sev', v: 'major' }); const h3 = I.html(); I.act('f-clear', { l: 'issues' }); const h4 = I.html();
  check('chips', 'a chip is a switch with a tick and a count; chips of one group add up', !/f-clear/.test(h0) && count(h0, /data-act="issue"/g) === 3 && /aria-pressed="true"[^>]*>|aria-pressed="true">/.test(h1) && /Showing 1 of 3/.test(text(h1)) && /Showing 2 of 3/.test(text(h2)) && /Showing 1 of 3/.test(text(h3)) && count(h4, /data-act="issue"/g) === 3 && !/Showing/.test(text(h4)));
  check('chips', 'Clear comes first once anything is chosen', /class="us-fb"[^>]*><button type="button" class="us-fc us-fc-x" data-act="f-clear"/.test(h1) && !/us-fc-x/.test(h4)); }
{ const I = mount(PR.issues()); I.act('issue', { id: 'i1' }); I.act('i-start'); I.act('back'); const h = I.html(); I.act('f', { l: 'issues', g: 'st', v: 'mine' }); I.act('f', { l: 'issues', g: 'sev', v: 'emergency' }); const h2 = I.html();
  check('chips', 'groups narrow each other, and an empty result offers to clear', /data-g="st"/.test(h) && /You are on it/.test(text(h)) && /Nothing matches these filters/.test(text(h2)) && /Clear filters/.test(text(h2))); }
{ const I = mount(PR.today()); const h0 = I.html(); I.act('f', { l: 'home', g: 'att', v: 'y' }); const h1 = text(I.html()); const first = D.stages[0]; I.act('f-clear', { l: 'home' }); I.act('f', { l: 'home', g: 'stage', v: first.key }); const h2 = I.html();
  check('chips', 'Overview filters its processes by what needs attention and by stage', count(h0, /data-act="up"/g) >= D.ups.length && /Needs attention/.test(text(h0)) && /Showing \d+ of 23/.test(h1) && count(h2, /data-act="up" data-id="(?!@)/g) === first.ups.length, `${first.label}: ${first.ups.length}`);
  check('chips', 'a chip that would show nothing is not offered', D.stages.every((sg) => new RegExp(`data-g="stage" data-v="${sg.key}"`).test(h0)) && !/data-g="stage" data-v="utility"/.test(h0)); }
{ const I = mount(PR.tasks()); const h0 = I.html(); I.act('f', { l: 'tasks', g: 'when', v: 'overdue' }); const h1 = I.html();
  check('chips', 'Tasks filter by when, kind of work and stage', /data-g="when"/.test(h0) && /data-g="kind"/.test(h0) && /data-g="stage"/.test(h0) && count(h1, /data-act="task"/g) === 1 && /Showing 1 of 8/.test(text(h1))); }
{ const I = mount(PR.searchLvl()); const h = I.html(); const I2 = mount(PR.searchStage()); const h2 = I2.html(); I2.act('f', { l: 'search', g: 'lvl', v: 'eq', one: '1' }); const h3 = I2.html(); I2.act('f', { l: 'search', g: 'lvl', v: 'up', one: '1' }); const h4 = I2.html(); I2.act('f', { l: 'search', g: 'lvl', v: '', one: '1' }); const h5 = I2.html();
  check('chips', 'search narrows to one level at a time, with All to go back', /data-v="" data-one="1" aria-pressed="true"/.test(h2) && /Stages · 1/.test(text(h2)) && !/Stages · 1/.test(text(h3)) && /Equipment · \d/.test(text(h3)) && !/Equipment · \d/.test(text(h4)) && /Processes · \d/.test(text(h4)) && /Stages · 1/.test(text(h5)) && /Equipment · 26/.test(text(h))); }
{ const I = mount(PR.report()); I.act('f', { l: 'rep', g: 'stage', v: D.stages[0].key }); const h = I.html();
  check('chips', 'Report a problem picks the place from the same list and chips', count(h, /data-act="r-up"/g) === D.stages[0].ups.length); }
{ const h = html.up; const hE = html.eq; const hI = html.issueOpen; const hT = html.taskStart;
  check('chips', 'every fact beside a name is a chip: stage, criticality, counts, status, kind, time', /us-c-what/.test(h) && /us-c-stage/.test(h) && /us-c-crit/.test(h) && /us-c-info/.test(h) && /us-c-what/.test(hE) && /us-c-(on|off)/.test(hE) && /us-c-sev/.test(hI) && /us-c-new/.test(hI) && /us-c-kind/.test(hT) && /us-c-now/.test(hT)); }

/* ── several plants ── */
{ const part = (h) => h.slice(h.indexOf('class="us-sheet"')); const one = html.onePlant; const many = html.manyHome; const sheet = html.plants; const wide = html.plantsWide;
  check('plants', 'with one plant there is no selector, only the name', !/data-act="plants"/.test(one) && /class="us-bar-n">DigitalPaani</.test(one) && !/us-sheet/.test(one));
  check('plants', 'with several, the name is a button that opens the list of their plants', /data-act="plants"/.test(many) && !/us-sheet/.test(many) && /us-sheet/.test(sheet) && count(sheet, /data-act="plant-go"/g) === 4 && /Your plants · 4/.test(text(sheet)));
  check('plants', 'what is open at each plant is shown to a Senior Lead only', !/Open issues: \d/.test(text(part(sheet))) && /Open issues: \d/.test(text(part(wide))) && /data-g="att"/.test(part(wide)) && !/data-g="att"/.test(part(sheet))); }
{ const s = PR.manyHome(); const I = mount(s); I.act('f', { l: 'home', g: 'att', v: 'y' }); I.act('ask'); I.act('ask-send', { text: 'what is due today' }); I.act('nav', { to: 'home' }); I.act('plants'); const open = /us-sheet/.test(I.html()); I.act('plant-go', { id: 'manesar' }); const h = I.html();
  check('plants', 'choosing a plant shows that plant, and drops filters and the assistant\'s conversation', open && I.S.plant === 'manesar' && />Manesar STP</.test(h) && !/us-sheet/.test(h) && !I.S.f.home && I.S.ai.msgs.length === 0 && I.route()[0] === 'home' && count(h, /data-act="up" data-id="(?!@)/g) === U.vmOf('manesar').ups.length);
  I.act('issue', { id: 'i1' }); I.act('i-start'); I.act('nav', { to: 'home' }); I.act('plants'); I.act('plant-go', { id: 'digitalpaani' }); const back = I.html(); I.act('plants'); I.act('plant-go', { id: 'manesar' }); I.act('nav', { to: 'issues' });
  check('plants', 'what a person did at one plant stays with that plant', />DigitalPaani</.test(back) && /You are on it/.test(text(I.html())) && (I.S.by.digitalpaani.ir.i1 || { status: 'open' }).status === 'open'); }
{ const I = mount(PR.today()); I.act('plants'); const h1 = I.html(); I.act('plant-go', { id: 'manesar' });
  check('plants', 'a person with one plant cannot reach another', !/us-sheet/.test(h1) && I.S.plant === 'digitalpaani'); }
{ const I = mount(PR.manyHome()); I.act('go', { to: 'search' }); I.act('q-set', { q: 'manesar' }); const h = I.html(); const I1 = mount(PR.today()); I1.act('go', { to: 'search' }); I1.act('q-set', { q: 'manesar' });
  check('plants', 'search finds a plant by name, only for a person who has several', /Plants · 1/.test(text(h)) && /data-act="plant-go" data-id="manesar"/.test(h) && !/plant-go/.test(I1.html())); }

/* ── the assistant ── */
{ const I = mount(PR.today()); const r = I.pressing(); const h = text(I.html());
  check('assistant', 'most pressing is the worst issue nobody has started', r[0].type === 'issue' && r[0].band === 'emergency' && r[0].fresh && /Most pressing now/.test(h) && /Nobody has started it/.test(h) && /Open the issue/.test(h));
  check('assistant', 'issues come by severity, then a late task before a small issue', r.filter((x) => x.type === 'issue').map((x) => x.band).join() === 'emergency,major,minor' && r.findIndex((x) => x.type === 'task' && x.state === 'overdue') < r.findIndex((x) => x.band === 'minor') && r[r.length - 1].state === 'later', r.map((x) => `${x.type[0]}:${x.band || x.state}:${x.score}`).join(' '));
  I.act('issue', { id: r[0].id }); I.act('i-start'); const r2 = I.pressing(); I.act('nav', { to: 'home' }); const h2 = text(I.html());
  check('assistant', 'once someone is on an issue it still leads for them, and the reason changes', r2[0].id === r[0].id && !r2[0].fresh && /You are on it\. Carry on/.test(h2));
  const L = mount(PR.lead()); const rl = L.pressing(); L.act('issue', { id: rl[0].id }); L.act('i-start'); const rl2 = L.pressing();
  check('assistant', 'for a Lead it is what has slipped: issues nobody started and late tasks', rl.every((x) => x.type === 'issue' || x.state === 'overdue') && rl.length === 4 && rl2[0].id !== rl[0].id && /Slipping · 4/.test(text(html.lead))); }
{ const I = mount(PR.today()); [...D.issues].forEach((x) => { I.act('issue', { id: x.id }); I.act('i-false'); }); D.today.forEach((t) => { I.act('task', { id: t.id }); const f = t.flow; if (!f) { I.act('t-fin'); return; } I.S.by.digitalpaani.tr[t.id].fin = true; }); I.act('nav', { to: 'home' });
  check('assistant', 'with nothing left it says so', I.pressing().length === 0 && /Nothing needs you right now/.test(text(I.html()))); }
const A0 = mount(PR.ask()); const ans = (t, ctx) => { if (ctx !== undefined) A0.S.ai.ctx = ctx; const a = A0.ask(t); A0.S.ai.ctx = null; return a; };
const tagUp = D.ups.find((u) => u.sensors.length > 1 && u.tag.length > 2) || D.ups[0]; const eq1 = D.eqs.find((e) => !e.isUp && /blower/i.test(e.typeName));
const Q = [
  ['What is most pressing?', 'brief'], ['what should I do first', 'brief'], ['अभी सबसे ज़रूरी क्या है', 'brief'], ['आता काय करू', 'brief'], ['இப்போது என்ன செய்ய வேண்டும்', 'brief'],
  ['Which issues are open?', 'issues'], ['कौन सी समस्याएँ खुली हैं?', 'issues'], ['कोणत्या समस्या उघड्या आहेत?', 'issues'], ['எந்தச் சிக்கல்கள் திறந்துள்ளன?', 'issues'],
  ['What is due today?', 'tasks'], ['आज के काम क्या हैं?', 'tasks'], ['आजची कामे', 'tasks'], ['இன்றைய பணிகள்', 'tasks'],
  ['What is late?', 'late'], ['क्या देर से है?', 'late'], ['काय उशिरा आहे?', 'late'], ['எது தாமதமாகியுள்ளது?', 'late'],
  ['Who is told about a major issue?', 'who'], ['किसे बताया जाता है', 'who'], ['कोणाला कळवले जाते', 'who'], ['யாருக்குத் தெரிவிக்கப்படும்', 'who'],
  ['What are the limits on level?', 'limits'], ['स्तर की सीमा क्या है', 'limits'], ['पातळीची मर्यादा', 'limits'], ['மட்டம் வரம்பு', 'limits'],
  [`Readings at ${tagUp.tag}`, 'readings'], ['show the motor current', 'readings'], ['मोटर करंट', 'readings'], ['மட்டம்', 'readings'],
  ['How many processes are there?', 'count'], ['What does criticality mean?', 'explain'], ['what is a major issue', 'explain'], ['गंभीरता का मतलब क्या है', 'explain'],
  [eq1.tag, 'place'], [`tell me about ${tagUp.tag}`, 'place'], ['blower', 'places'], ['ब्लोअर', 'places'], ['how many pumps', 'places'], ['sludge handling', 'place'],
  ['I want to report a problem', 'report'], ['What can you answer?', 'help'], ['What is the weather tomorrow?', 'unknown'], ['x', 'unknown'],
];
const bad = Q.filter(([t, a]) => ans(t).a !== a).map(([t, a]) => `${t} → ${ans(t).a}, not ${a}`);
check('assistant', `it answers ${Q.length} questions asked in English, Hindi, Marathi and Tamil`, bad.length === 0, bad.slice(0, 4).join(' | '));
{ const a1 = ans(`what is open at ${tagUp.tag}`); const a2 = ans('Who is told about a major issue?'); const a3 = ans('emergency'); const a4 = ans(`limits at ${tagUp.tag}`);
  check('assistant', 'it picks out the place, the severity and the reading a question names', a1.a === 'issues' && a1.place && a1.place.id === tagUp.id && a2.band === 'major' && a3.a === 'issues' && a3.band === 'emergency' && a4.a === 'limits' && a4.place.id === tagUp.id && ans('What are the limits on level?').reading === 'Level'); }
{ const t = D.demoTask; const a1 = ans('what are its steps', ['task', t.id]); const a2 = ans('how often is it done', ['task', t.id]); const a3 = ans('why did this open', ['issue', 'i1']); const a4 = ans('what could be the cause', ['issue', 'i1']); const a5 = ans('what is open here', ['up', tagUp.id]); const a6 = ans(`how do I do ${t.name}`);
  check('assistant', 'asked from a task, an issue or a place, "it" and "here" mean that one', a1.a === 'steps' && a1.taskId === t.id && a2.a === 'often' && a3.a === 'why' && a3.issueId === 'i1' && a4.a === 'causes' && a5.a === 'issues' && a5.place.id === tagUp.id && a6.a === 'steps' && a6.taskId === t.id, JSON.stringify(a6)); }
{ const I = mount(PR.today()); I.act('ask'); const h0 = I.html(); I.act('ask-send', { text: 'a' }); const n0 = I.S.ai.msgs.length; I.act('ask-send', { text: 'Which issues are open?' }); const h1 = I.html(); I.act('ask-send', { text: `Readings at ${tagUp.tag}` }); const h2 = I.html(); I.act('ask-send', { text: 'What is the weather tomorrow?' }); const h3 = I.html();
  check('assistant', 'it opens on what is most pressing, and says what it is', I.route()[0] === 'ask' && /Most pressing now/.test(text(h0)) && /Knows DigitalPaani/.test(text(h0)) && /changes nothing by itself/.test(text(h0)) && !/us-fab/.test(h0) && /us-fab/.test(html.today));
  check('assistant', 'a question under two characters is not sent', n0 === 0);
  check('assistant', 'an answer shows the rows, a button that opens the screen, and where it came from', /Open issues: 3/.test(text(h1)) && count(h1.split('us-ai-me')[1], /data-act="issue"/g) === 3 && /us-ai-src/.test(h1.split('us-ai-me')[1]) && /Readings at/.test(text(h2)) && /us-c-sample/.test(h2.split('us-ai-me')[2]));
  check('assistant', 'what it cannot find it says, with what it does know', /I could not find that in DigitalPaani/.test(text(h3)) && /I only read/.test(text(h3)));
  I.act('ask-sg', { i: 0 }); const m = I.S.ai.msgs; check('assistant', 'a suggested question carries its own answer', m[m.length - 2].me === 'What is most pressing?' && m[m.length - 1].ans.a === 'brief'); }
{ const I = mount(PR.issueOpen()); I.act('ask'); const h = text(I.html()); const sg = AS.suggest(D, {}, ['issue', 'i1']).map((s) => s.k); I.act('ask-sg', { i: 0 }); const h2 = I.html();
  check('assistant', 'opened from an issue it offers questions about that issue', I.S.ai.ctx[0] === 'issue' && /Asking about/.test(h) && sg[0] === 'Why did this open?' && /Why did this open\?/.test(h) && /us-bb/.test(h2.split('us-ai-me')[1])); }
{ const s = PR.ask(); s.lang = 'hi'; const I = mount(s); I.act('ask-send', { text: 'आज के काम क्या हैं?' }); const h = text(I.html()); const s2 = PR.ask(); s2.lang = 'ta'; const I2 = mount(s2); I2.act('ask-send', { text: 'Which issues are open?' }); const h2 = text(I2.html());
  check('assistant', 'it answers in the language of the screens, whatever language the question is in', /आज के काम: \d/.test(h) && /सबसे ज़रूरी/.test(h) && /திறந்த சிக்கல்கள்: 3/.test(h2)); }
{ const I = mount(PR.ask()); const before = JSON.stringify([g.V7.libraryReview('digitalpaani').length, g.V7.state('digitalpaani')]); ['Which issues are open?', 'close the emergency issue', 'accept all tasks', 'change the limit on level to 50'].forEach((t) => I.act('ask-send', { text: t })); const st = I.S.by.digitalpaani || { ir: {} };
  check('assistant', 'it reads only: asking it to close, accept or change does nothing to the plant', before === JSON.stringify([g.V7.libraryReview('digitalpaani').length, g.V7.state('digitalpaani')]) && Object.keys(st.ir).every((k) => st.ir[k].status === 'open')); }
{ const I = mount(PR.manyHome()); I.act('ask'); const a = I.ask('manesar'); const b = I.ask('what is open at vedanta');
  check('assistant', 'it knows the plant the person is in, and no other', a.a === 'unknown' && !b.place); }

/* ── everything else still walks ── */
{ const I = mount(PR.taskStart()); I.act('t-start'); const t = D.demoTask; const n = t.flow.steps.length; const R = I.S.by.digitalpaani.tr[t.id]; for (let k = 0; k < n; k++) { const s = t.flow.steps[R.i]; if (s.type === 'reading') R.val[s.id] = '1'; if (s.photo === 'required') R.photo[s.id] = true; if (s.type === 'question') R.ans[s.id] = 'Yes'; if (s.type === 'wait') R.wait[s.id] = true; I.act('next'); }
  check('walk', 'a task is done step by step', R.fin && /Task done/.test(text(I.html()))); }
{ const I = mount(PR.issueOpen()); I.act('i-start'); const x = D.issues.find((q2) => q2.id === 'i1'); const c = x.causes.find((k) => k.fix); I.act('i-cause', { cid: c.id }); const q2 = I.S.by.digitalpaani.ir.i1; for (let k = 0; k < c.fix.steps.length; k++) { const s = c.fix.steps[q2.run.i]; if (s.type === 'reading') q2.run.val[s.id] = '1'; if (s.photo === 'required') q2.run.photo[s.id] = true; if (s.type === 'question') q2.run.ans[s.id] = 'Yes'; if (s.type === 'wait') q2.run.wait[s.id] = true; I.act('next'); } const v = q2.status; I.act('i-close');
  check('walk', 'an issue goes from open to a cause, its fix, the check and closed', v === 'verify' && q2.status === 'closed' && /Issue closed/.test(text(I.html()))); }
{ const I = mount(PR.eq()); const e = I.route()[1]; I.act('r-here', { level: 'eq', id: e }); const h = text(I.html()); const pid = (I.html().match(/data-act="r-pick" data-id="([^"]+)"/) || [])[1]; if (pid) I.act('r-pick', { id: pid });
  check('walk', 'a problem is reported from the equipment it is on, without picking the place again', /What is the problem\?/.test(h) && !!pid && I.route()[0] === 'issue' && I.S.by.digitalpaani.added.length === 1); }
{ const I = mount(PR.today()); I.act('up', { id: D.ups[0].id }); const h = I.html(); const e = (h.match(/data-act="eq" data-id="([^"]+)"/) || [])[1]; I.act('eq', { id: e }); I.act('back'); I.act('back');
  check('walk', 'Overview to a process to its equipment and back', !!e && I.route()[0] === 'home' && I.S.stack.length === 1); }
check('walk', 'every review frame draws', Object.keys(html).every((k) => html[k].length > 500 && /us-nav/.test(html[k])), `${Object.keys(html).length} frames`);

/* ── v7/10: the walkthrough of a fix ── */
{ const K = g.US_WALK; const ART = g.US_ART; const lib = g.CTL.S.lib; const fx = lib.flows.filter((f) => K.isFix(f, lib.causes)); const byId = (id) => lib.flows.find((f) => f.id === id);
  const named = new Set(lib.causes.map((c) => c.fix).filter(Boolean));
  check('walkthrough', 'every flow a root cause names as its fix has one, and no task or diagnostic flow does', fx.length > 200 && fx.every((f) => f.use === 'fix' || named.has(f.id)) && lib.flows.filter((f) => f.kind === 'diagnostic').every((f) => !K.isFix(f, lib.causes)) && lib.flows.some((f) => f.use === 'pm' && !named.has(f.id) && !K.isFix(f, lib.causes)), `${fx.length} flows`);
  let bad = ''; let scenes = 0; let taps = 0; let found = 0;
  fx.forEach((f) => { try { const sc = K.script(f, {}); if (sc.shots.length !== f.steps.length) bad = bad || f.id + ' count'; sc.shots.forEach((sh, i) => { scenes++; if (sh.own) found++; const parts = ART.parts(sh.set, sh.v); if (!parts[sh.focus]) bad = bad || `${f.id} step ${i + 1}: no part ${sh.focus}`;
    ['q', 'play', 'end'].forEach((ph) => { const W1 = K.open(f, i, 'one', {}); W1.phase = ph; const h = K.html(f, W1, K.EN, {}, { still: true }); if (!/<svg class="wt-svg[^>]*viewBox="0 0 320 300"/.test(h) || /undefined|NaN|\[object/.test(h)) bad = bad || `${f.id} step ${i + 1} ${ph}`; }); });
    Object.keys(sc.moments).forEach((k) => { const m = sc.moments[k]; if (m.kind === 'tap') { taps++; if (m.spots.filter((p) => p.ok).length !== 1 || m.spots.length < 2 || m.spots.some((p) => !g.US_WORDS[p.label])) bad = bad || `${f.id} tap ${k}`; } else if (!(m.opts.length === 2 && m.opts[m.ok] && m.why)) bad = bad || `${f.id} check ${k}`; });
    if (sc.end && !(sc.end.opts.length === 2 && sc.end.opts[sc.end.ok] === sc.end.first && f.steps[sc.end.opts[0]] && f.steps[sc.end.opts[1]])) bad = bad || f.id + ' end'; if (!!sc.end !== f.steps.length >= 3) bad = bad || f.id + ' end rule'; } catch (e) { bad = bad || `${f.id}: ${e.message}`; } });
  check('walkthrough', 'every step of every fix draws a scene: before it, playing and done', !bad && scenes > 500, bad || `${scenes} steps`);
  check('walkthrough', 'most steps name the part they are about, and a tap asks for exactly one right part by a name the screens hold', found / scenes > 0.6 && taps > 100, `${found} of ${scenes} steps, ${taps} taps`);
  const mt = byId('f_motor_trip'); const setOf = (type) => { const sh = K.script(mt, { type }).shots[1]; return sh.set + ':' + sh.v; };
  check('walkthrough', 'the picture follows the equipment the issue is on', setOf('Blower') === 'machine:blower' && setOf('Pump') === 'machine:pump' && setOf('Mechanical Screen') === 'screen:' && setOf('Agitator') === 'basin:mix', ['Blower', 'Pump', 'Mechanical Screen', 'Agitator'].map(setOf).join(' '));
  { const sc = K.script(byId('f_blower'), {}); const lk = sc.shots.map((sh) => sh.st.lock).join(); const up = sc.shots.map((sh) => sh.st.flags['out:filter'] || 'no').join(); const run = sc.shots.map((sh) => sh.st.run).join();
    check('walkthrough', 'the picture carries forward: locked out stays locked, a filter lifted out stays out, until the restart', lk === 'in,on,on,on,on,out,no' && up === 'no,in,yes,yes,yes,out,no' && run === 'down,off,off,off,off,up,on', `${lk} | ${up} | ${run}`);
    check('walkthrough', 'a step is read from its own words: the part, and what is done there', sc.shots.map((sh) => `${sh.focus}/${sh.act}`).join() === 'isolator/lock,filter/lift,filter/judge,filter/clean,belt/press,ammeter/read,casing/look', sc.shots.map((sh) => `${sh.focus}/${sh.act}`).join()); }
  { const f = JSON.parse(JSON.stringify(byId('f_screen'))); const a = K.script(f, {}).shots.map((sh) => sh.focus + '/' + sh.act).join(); f.steps[1].text = 'Check the drive chain and the sprocket'; const b = K.script(f, {}).shots.map((sh) => sh.focus + '/' + sh.act).join(); f.steps.push({ id: 5, type: 'wait', minutes: 10, text: 'Let the channel settle' }); const c = K.script(f, {});
    check('walkthrough', 'edit a step and its scene changes with it; add a step and it has a scene', a !== b && /drive\/look/.test(b) && c.shots.length === 5 && c.shots[4].act === 'wait', `${a} → ${b}`); }
  check('walkthrough', 'the small picture is on a fix step and on no task step', /us-wkt/.test(html.fixStep) && /data-act="wt-open" data-mode="one"/.test(html.fixStep) && /data-act="wt-open" data-mode="all"/.test(html.fixStep) && !/us-wkt|wt-open/.test(html.taskStep + html.taskReading + html.taskPhoto + html.taskWait));
  check('walkthrough', 'the small picture does not give the tap away', !/wt-spot/.test(html.fixStep) && /wt-spot/.test(html.wkTap));
  const x1 = D.issues.find((q2) => q2.id === 'i1'); const c1 = x1.causes.find((k) => k.id === PR.fixStep().by.digitalpaani.ir.i1.causeId); const F = c1.fix; const cx = U.walkCtx(D, x1); const sc1 = K.script(F, cx); const tapAt = +Object.keys(sc1.moments).find((k) => sc1.moments[k].kind === 'tap'); const pickAt = +Object.keys(sc1.moments).find((k) => sc1.moments[k].kind === 'pick');
  { const I = mount(PR.fixStep()); const before = JSON.stringify([g.V7.libraryReview('digitalpaani').length, g.V7.state('digitalpaani')]); const R = I.S.by.digitalpaani.ir.i1.run; const at0 = R.i; I.act('wt-open', { mode: 'one' }); const W1 = I.walk(); const m = sc1.moments[tapAt]; const wrong = m.spots.find((p) => !p.ok); const right = m.spots.find((p) => p.ok);
    const s0 = W1 && W1.phase; const h0 = I.html(); I.act('wt-tap', { p: wrong.p }); const h1 = I.html(); const s1 = W1.phase + '/' + W1.tries; I.act('wt-tap', { p: right.p }); const s2 = W1.phase; const h2 = I.html(); I.act('wt-auto'); const s3 = W1.phase; const h3 = I.html(); I.act('wt-again'); const s4 = W1.phase; I.act('wt-x'); const closed = !I.walk() && !/us-wk /.test(I.html());
    check('walkthrough', 'a tap step waits for the person: a miss says so and asks again, the right part plays the step', s0 === 'q' && /Where do you lock out\?/.test(text(h0)) && s1 === 'q/1' && /Not there\. Look again\./.test(text(h1)) && /wt-spot is-miss/.test(h1) && s2 === 'play' && /Right\./.test(text(h2)) && !/wt-spot/.test(h2), `${s0} ${s1} ${s2}`);
    check('walkthrough', 'one step watched from the fix stops on its last picture, with the way back to the step', s3 === 'end' && /Watch again/.test(text(h3)) && /Back to the step/.test(text(h3)) && s4 === 'play' && closed, `${s3} ${s4}`);
    check('walkthrough', 'watching changes nothing: not the fix the person is on, not the plant', R.i === at0 && Object.keys(R.done).length === at0 && before === JSON.stringify([g.V7.libraryReview('digitalpaani').length, g.V7.state('digitalpaani')])); }
  { const I = mount(PR.fixStep()); I.act('wt-open', { mode: 'all' }); const W1 = I.walk(); const seen = []; let guard = 0;
    while (W1 && !W1.fin && guard++ < 60) { const m = sc1.moments[W1.i]; if (W1.phase === 'q') { if (m.kind === 'tap') I.act('wt-tap', { p: m.spots.find((p) => p.ok).p }); else { I.act('wt-pick', { k: 1 - m.ok }); seen.push('miss:' + /Not that one\./.test(text(I.html()))); I.act('wt-pick', { k: m.ok }); } } else { seen.push(W1.i); I.act('wt-auto'); } }
    const hf = I.html(); const wasFin = W1.fin; const e = sc1.end; I.act('wt-end-pick', { k: 1 - e.ok }); const hw = text(I.html()); I.act('wt-end-pick', { k: e.ok }); const hr = text(I.html()); I.act('wt-prev'); const back = !W1.fin && W1.i === F.steps.length - 1;
    check('walkthrough', 'the whole fix plays step after step, stops where the person takes part, and ends', wasFin && seen.filter((v) => typeof v === 'number').join() === F.steps.map((q2, k) => k).join() && seen.includes('miss:true') && /That is the whole fix\./.test(text(hf)), seen.join(' '));
    check('walkthrough', 'it ends on which step comes first, and says the step either way', /Which comes first\?/.test(text(hf)) && new RegExp(`Not yet\\. Step ${e.first + 1} comes first\\.`).test(hw) && new RegExp(`Right\\. That is step ${e.first + 1}\\.`).test(hr) && back); }
  { const I = mount(PR.wkCheck()); const h = text(I.html()); const m = sc1.moments[pickAt]; check('walkthrough', 'a quick check written for a fix asks its own question', /Quick check/.test(h) && h.includes(m.q) && m.opts.every((o) => h.includes(o)), m.q); }
  { const I = mount(PR.taskStep()); I.act('wt-open', { mode: 'one' }); check('walkthrough', 'a task cannot open one', !I.walk()); }
  { const I = mount(PR.wkTap()); I.act('back'); check('walkthrough', 'leaving the fix closes it', !I.walk() && !/us-wk /.test(I.html())); }
  { const s = PR.wkTap(); const h = {}; ['hi', 'mr', 'ta'].forEach((lg) => { const s2 = PR.wkTap(); s2.lang = lg; h[lg] = text(mount(s2).html()); });
    const labels = [].concat.apply([], Object.keys(ART.LABEL).map((k) => Object.values(ART.LABEL[k])));
    check('walkthrough', 'the player and the names of the parts are in the four languages', labels.every((l) => Array.isArray(W3[l]) && W3[l].length === 3) && ['hi', 'mr', 'ta'].every((lg) => !/Your turn|Where do you lock out|Tap it in the picture|Isolator on the panel|Waiting for you|A photo is needed/.test(h[lg])) && /आपकी बारी/.test(h.hi) && /तुमची पाळी/.test(h.mr) && /உங்கள் முறை/.test(h.ta) && !!s, labels.filter((l) => !W3[l]).join(', ')); }
  { const stills = ['wkTap', 'wkMiss', 'wkPlay', 'wkCheck', 'wkFin'].map((k) => html[k]); check('walkthrough', 'a review frame is a still picture: every scene shows its step without motion', stills.every((h) => /class="us-wk [^"]*wt-still/.test(h)) && /wt-seg is-on/.test(html.wkPlay) && /wt-fin-i/.test(html.wkFin)); }
}

const failed = results.filter((x) => !x).length;
console.log(`user screens: ${results.length - failed}/${results.length} checks pass`);
process.exit(failed ? 1 : 0);
