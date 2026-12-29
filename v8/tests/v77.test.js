/* v7/7 · tests/v77.test.js — what v7/7 adds, checked on the core with no browser:
   generated tasks wait for an admin, go live keeps who and why, an alert with under a day of trial stays On trial, a noisy alert is
   acknowledged, a plant that has been Live goes live again without deciding what it ran with, the shadow run and its gate, what a
   sensor sends, the share that follows the library, and the language of the operator's text.
   Usage: TZ=Asia/Calcutta node tests/v77.test.js [-v]     Exit code 0 = pass. */
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const A = path.join(__dirname, '..', 'assets'); const VERBOSE = process.argv.includes('-v');
const g = global; g.window = g; g.V7_NO_V6_SHELL = true; g.addEventListener = () => {}; g.removeEventListener = () => {};
const store = new Map();
g.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
const el = () => ({ classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, removeAttribute() {}, addEventListener() {}, appendChild() {}, remove() {}, querySelector: () => null, querySelectorAll: () => [], style: {}, dataset: {}, innerHTML: '' });
g.document = { querySelector: () => null, querySelectorAll: () => [], createElement: el, body: el(), onkeydown: null };
g.location = { hash: '#/plants', href: 'http://localhost/prototype.html#/plants' }; g.scrollTo = () => {}; g.Blob = g.Blob || function Blob() {}; if (!g.URL) g.URL = {};
for (const f of ['data.js', 'layout-digitalpaani.js', 'catalogue.js', 'flows.js', 'rca.js', 'app.js', 'runtime.js', 'structure73.js', 'nodes73.js', 'uplib79.js', 'names79.js', 'codes711.js', 'sev711.js', 'core7.js', 'shadow77.js', 'lang77.js', 'libadd78.js', 'libtrig78.js', 'libflow7.js', 'ovx78.js', 'upalert78.js', 'crit78.js', 'dyn78.js', 'sev78.js', 'uc711.js', 'own79.js', 'cal78.js', 'guide79.js', 'aid79.js', 'plantlib79.js', 'causes711.js', 'visits711.js', 'msg8.js', 'tell8.js', 'home79.js']) vm.runInThisContext(fs.readFileSync(path.join(A, f), 'utf8'), { filename: f });
const V = g.V7; const SH = g.V7SHADOW; const LG = g.V7LANG; V.boot();
const results = [];
function check(area, name, ok, detail) { results.push(!!ok); if (VERBOSE || !ok) console.log(`${ok ? '  ok  ' : '  FAIL'} [${area}] ${name}${detail ? ' — ' + detail : ''}`); }
const DAY = 24 * 60;

/* generated tasks wait for an admin */
const r0 = V.autoSetup('digitalpaani'); const lr = V.libraryReview('digitalpaani'); const props = [].concat(...lr.map((r) => r.proposals)).filter((p) => !p.blockedBy);
check('drafts', 'set-up by default puts the alerts On trial and accepts no task', r0.ok && r0.alerts > 0 && r0.tasks === 0 && r0.drafted > 0, JSON.stringify(r0));
check('drafts', 'every alert that can be used is decided, and every task still waits', props.filter((p) => p.kind === 'alert').every((p) => p.decided) && props.filter((p) => p.kind !== 'alert').every((p) => !p.decided));
const cl0 = V.checklist('digitalpaani'); const lib0 = cl0.blockers.find((b) => b.id === 'library');
check('drafts', 'the waiting tasks block go live, counted in lines', !!lib0 && lib0.count === cl0.tracks.library.lines && lib0.count <= r0.drafted, lib0 && lib0.text);
check('drafts', 'Activity says the tasks were drafted, not accepted', /drafted from the library/.test(V.activity({ plant: 'digitalpaani', limit: 1 })[0].text));
const acc = V.acceptAllFor('digitalpaani', {});
check('drafts', 'accepting them is one action by a person', acc.ok && acc.tasks === r0.drafted && !V.checklist('digitalpaani').blockers.some((b) => b.id === 'library'), `${acc.tasks} tasks`);

/* the shadow run */
V.reset(); V.autoSetup('vedanta');
check('shadow', 'Vedanta and DigitalPaani have alerting today; Manesar never had a shadow run here', SH.has('vedanta') && SH.open('vedanta') && SH.has('digitalpaani') && !SH.has('manesar'));
const g0 = SH.gate('vedanta'); const rows0 = SH.rows('vedanta');
check('shadow', 'the gate needs 14 days and nothing that matters unexplained', g0.need === 14 && !g0.pass && g0.days > 5 && g0.days < 7 && g0.unexplained > 0, g0.text);
check('shadow', 'every row is matched, differs in severity, or was raised by one side only', rows0.length > 60 && rows0.every((x) => ['matched', 'severity', 'ctl', 'legacy'].includes(x.outcome)) && rows0.some((x) => x.outcome === 'legacy') && rows0.some((x) => x.outcome === 'ctl') && rows0.some((x) => x.outcome === 'severity'));
check('shadow', 'only a Major or Emergency that CloseTheLoop missed or rated lower holds go live', rows0.filter((x) => x.blocks).every((x) => x.serious && (x.outcome === 'legacy' || x.outcome === 'severity')) && rows0.filter((x) => x.outcome === 'ctl' || x.outcome === 'matched').every((x) => !x.blocks));
check('shadow', 'the gate blocks go live from the one checklist', V.checklist('vedanta').blockers.some((b) => b.id === 'shadow') && !V.checklist('vedanta').canGoLive);
const rl = SH.rules('vedanta');
check('shadow', 'legacy rules are matched to alerts, and the unmatched ones are named', rl.mapped.length > 5 && rl.unmapped.length === 2 && rl.unmapped.every((u) => u.rule && u.why) && rl.newCover.length >= 1);
const blk = rows0.filter((x) => x.blocks);
check('shadow', 'a real gap needs a note', !SH.setReason('vedanta', blk[0].id, 'gap', '').ok);
check('shadow', 'a real gap still holds go live until it is fixed', SH.setReason('vedanta', blk[0].id, 'gap', 'Legacy calls Major earlier').ok && SH.rows('vedanta').find((x) => x.id === blk[0].id).blocks);
check('shadow', 'marking it fixed asks for 7 more days', SH.markFixed('vedanta', blk[0].id).ok && !SH.rows('vedanta').find((x) => x.id === blk[0].id).blocks && SH.gate('vedanta').sinceFix != null);
blk.slice(1).forEach((x) => SH.setReason('vedanta', x.id, 'limit', 'On purpose'));
check('shadow', 'with every reason given, only the days are left', SH.gate('vedanta').unexplained === 0 && !SH.gate('vedanta').pass);
V.advance(9 * DAY); SH.rows('vedanta').filter((x) => x.blocks).forEach((x) => SH.setReason('vedanta', x.id, 'hold', 'No hold time in legacy'));
const g1 = SH.gate('vedanta');
check('shadow', 'after 14 days and 7 days since the fix the gate is through', g1.pass && g1.days >= 14 && g1.sinceFix >= 7, g1.text);

/* go live keeps who and why */
const pv = V.goLivePreview('vedanta');
check('go live', 'the checklist lets it through', pv.checklist.canGoLive, pv.checklist.whyNot);
check('go live', 'it needs a reason', V.goLive('vedanta').need === 'reason' && V.plant('vedanta').state === 'commissioning');
check('go live', 'a noisy alert has to be acknowledged', pv.noisy.length >= 1 && V.goLive('vedanta', { reason: 'Gate through' }).need === 'noisy' && V.plant('vedanta').state === 'commissioning', pv.noisy.map((x) => x.name).join());
const gl = V.goLive('vedanta', { reason: 'Gate through, reviewed with the plant team', ackNoisy: true, who: 'Global Admin' }); const pl = V.plant('vedanta'); const a0 = V.activity({ plant: 'vedanta', kind: 'golive', limit: 1 })[0];
check('go live', 'who, when and why are kept on the plant and in Activity', gl.ok && pl.state === 'live' && pl.wentLive && pl.wentLive.who === 'Global Admin' && /reviewed with the plant team/.test(pl.wentLive.reason) && a0.who === 'Global Admin' && /Why: Gate through/.test(a0.text) && /Seen as noisy/.test(a0.text));
check('go live', 'the shadow run closes in the same entry', /Shadow run closed/.test(a0.text) && !SH.open('vedanta'));
/* 24 Dec: at go live each visit starts on one date, so it is told as one thing from the first day */
{ const VS = g.V7VISITS; const tv = V.tasks('vedanta'); const vv = VS.of(tv, 'vedanta').filter((v) => v.jobs.length > 1);
  check('go live', 'each visit of several jobs starts on one date, and the visits are spread over their interval', vv.length >= 10 && vv.every((v) => new Set(v.jobs.map((t) => t.due)).size === 1 && v.jobs.every((t) => t.visit === v.key)) && tv.filter((t) => t.visit).every((t) => t.due != null && t.due > V.now()) && new Set(vv.map((v) => v.due)).size >= vv.length - 2); }

/* an alert with under a day of trial stays On trial */
V.reset(); V.autoSetup('vedanta'); SH.rows('vedanta').filter((x) => x.blocks).forEach((x) => SH.setReason('vedanta', x.id, 'limit', 'x')); V.advance(9 * DAY); SH.rows('vedanta').filter((x) => x.blocks).forEach((x) => SH.setReason('vedanta', x.id, 'limit', 'x'));
const fresh = V.alerts('vedanta').find((a) => /MLSS low/.test(a.name)); V.setAlertState('vedanta', fresh.id, 'off'); V.setAlertState('vedanta', fresh.id, 'trial');
const pv2 = V.goLivePreview('vedanta');
check('trial', 'an alert put On trial moments ago is named', pv2.untried.length === 1 && pv2.untried[0].alertId === fresh.id && /stays On trial for 7 more days/.test(pv2.untriedText));
const gl2 = V.goLive('vedanta', { reason: 'Gate through', ackNoisy: true });
check('trial', 'at go live it stays On trial for 7 days, while the rest turn On', gl2.ok && V.alertState('vedanta', fresh.id) === 'trial' && V.alerts('vedanta').filter((a) => a.id !== fresh.id && a.state !== 'off' && a.state !== 'draft').every((a) => a.state === 'on'));
V.advance(7 * DAY + 60);
check('trial', 'and turns On when the 7 days are over', V.alertState('vedanta', fresh.id) === 'on');

/* a plant that has been Live */
V.reset();
check('again', 'Manesar has been Live', V.plant('manesar').wasLive === true && V.plant('digitalpaani').wasLive === false);
check('again', 'returning it needs a reason', !V.returnToCommissioning('manesar', '').ok && V.returnToCommissioning('manesar', 'Aeration grid rebuild', 'Global Admin').ok);
const clM = V.checklist('manesar');
check('again', 'what it ran with undecided is a gap, not a blocker', !clM.blockers.some((b) => b.id === 'library') && clM.gaps.some((x) => x.id === 'library') && !clM.blockers.some((b) => b.id === 'shadow'), clM.blockers.map((b) => b.id).join());

/* what a sensor sends */
V.reset(); const sDo = V.sensors('manesar', 'at2').find((s) => /oxygen/i.test(s.name));
check('sensor', 'a reading has a valid range and how often it is expected', Array.isArray(sDo.valid) && sDo.reportEvery === 15);
check('sensor', 'the range cannot cut off a limit', !V.setSensorFacts('manesar', sDo.id, { valid: [1.5, 6] }).ok);
const sf = V.setSensorFacts('manesar', sDo.id, { valid: [0, 8], reportEvery: 5 }); const sDo2 = V.sensors('manesar', 'at2').find((s) => s.id === sDo.id);
check('sensor', 'both are saved with the reading and logged', sf.ok && sf.changed && sDo2.valid[1] === 8 && sDo2.reportEvery === 5 && /valid range/.test(V.activity({ plant: 'manesar', limit: 1 })[0].text));

/* the share that follows the library */
const fsM = V.followShare('manesar');
check('follow', 'Manesar: its own values against the ones that follow', fsM.total === fsM.follows + fsM.own && fsM.own > 0 && fsM.pct === Math.round(100 * fsM.follows / fsM.total) && fsM.target === 80, JSON.stringify(fsM));

/* the language of the operator's text */
check('language', 'English, Hindi, Marathi and Tamil', LG.LANGS.map((l) => l.id).join() === 'en,hi,mr,ta' && LG.cur() === 'en' && LG.t('All quiet') === null);
['hi', 'mr', 'ta'].forEach((l) => {
  LG.set(l); const cv = LG.coverage(l);
  check('language', `${l}: card words, names and six flows`, LG.t('All quiet') && LG.t('All quiet') !== 'All quiet' && LG.t('Is the blower running?') && LG.t('Blower · Critical').indexOf(' · ') > 0 && LG.t('In Major') && LG.t('Due: Weekly backwash') && cv.flows === 6 && cv.flowsAll > 300);
  check('language', `${l}: every step of a translated flow has its text, and an untranslated step has none`, g.CTL.S.lib.flows.filter((f) => cv.ids.includes(f.id)).every((f) => f.steps.every((s) => LG.t(s.text))) && LG.t('Soak for 60 minutes') === null);
});
check('language', 'a flow is a draft until someone marks it reviewed', LG.flowState('f_lowdo', 'hi') === 'draft' && LG.review('f_lowdo', 'hi') && LG.flowState('f_lowdo', 'hi') === 'reviewed' && LG.flowState('f_cip', 'hi') === 'none' && LG.flowState('f_lowdo', 'mr') === 'draft');
LG.set('en');

/* v7/8: adding to a library type */
V.reset(); const LA = g.V7LIBADD; const t0 = V.libType('CAVITATOR');
check('add', 'only readings taken on the equipment are offered, and not ones the type has', LA.readingsFor('CAVITATOR').some((r) => r.name === 'Level') && !LA.readingsFor('CAVITATOR').some((r) => r.name === 'Outlet hardness') && !LA.readingsFor('BLW_TWL').some((r) => r.name === 'Motor current'));
check('add', 'a reading on a pipe is refused', !LA.addReading('CAVITATOR', 'Outlet hardness').ok);
check('add', 'a reading is added to the type', LA.addReading('CAVITATOR', 'Level').ok && V.libType('CAVITATOR').readings.length === t0.readings.length + 1);
check('add', 'an alert needs limits in order', !LA.addAlert('CAVITATOR', { reading: 'Level', dir: 'below', name: 'Brine level low', limits: { minor: 15, major: 30 } }).ok && !LA.addAlert('CAVITATOR', { reading: 'Level', dir: 'below', name: 'Brine level low', limits: {} }).ok);
check('add', 'an alert is added with its limits and is not next phase', LA.addAlert('CAVITATOR', { reading: 'Level', dir: 'below', name: 'Brine level low', limits: { minor: 30, major: 15 }, hold: 5, clear: 10 }).ok && V.libType('CAVITATOR').alerts.some((a) => a.name === 'Brine level low' && a.bands.minor === 30 && a.bands.major === 15 && !a.nextPhase));
check('add', 'a plant with the type sees it as a proposal, not as something already on', [].concat(...V.libraryReview('bawal').map((r) => r.proposals)).some((p) => /Brine level low/.test(p.name) && !p.decided));
check('add', 'no task more often than once a day', !LA.addTask('CAVITATOR', { name: 'Look at it', workType: 'routine', every: { n: 4, unit: 'hour' } }).ok && LA.addTask('CAVITATOR', { name: 'Check the brine level', workType: 'pm', every: { n: 1, unit: 'week' } }).ok && V.libType('CAVITATOR').schedules.some((x) => x.name === 'Check the brine level'));
check('add', 'a reading with an alert on it is not removed first', !LA.remove('CAVITATOR', 'reading', 'Level').ok && LA.remove('CAVITATOR', 'alert', 'Brine level low').ok && LA.remove('CAVITATOR', 'reading', 'Level').ok);
const i0 = V.libType('cass').issues.length; const known = LA.issuesFor('cass');
check('add', 'a problem the library knows for another type can be given to this one, with its diagnostic and causes', known.length > 0 && LA.addIssue('cass', { existingId: known[0].id }).ok && V.libType('cass').issues.length === i0 + 1 && V.libType('cass').issues.some((i) => i.id === known[0].id) && !LA.addIssue('cass', { existingId: known[0].id }).ok);
check('add', 'a new problem needs a name, and one found by an alert needs the alert', !LA.addIssue('cass', { name: ' ' }).ok && !LA.addIssue('cass', { name: 'Decanter arm stuck', foundBy: 'sensor', alert: 'No such alert' }).ok && LA.addIssue('cass', { name: 'Decanter arm stuck', foundBy: 'visual' }).ok && V.libType('cass').issues.some((i) => i.name === 'Decanter arm stuck' && i.foundBy.join() === 'visual'));
check('add', 'both are taken off again, and the known problem stays on its own types', LA.remove('cass', 'issue', 'Decanter arm stuck').ok && LA.remove('cass', 'issue', known[0].name).ok && V.libType('cass').issues.length === i0 && g.ISSUES.some((i) => i.id === known[0].id && i.homeTypes.length > 0 && !i.homeTypes.includes('Cyclic activated sludge system')));
check('add', 'what shipped with the library cannot be removed here', !LA.remove('BLW_TWL', 'alert', 'Motor current high').ok);
V.reset();
check('add', 'a reset puts the library back as shipped', V.libType('CAVITATOR').readings.length === t0.readings.length && V.libType('CAVITATOR').schedules.length === t0.schedules.length);

/* v7/8: what a range triggers is set on the type, and plants follow it */
V.reset(); V.autoSetup('vedanta'); const LT = g.V7LIBTRIG; const vb = V.sensors('vedanta').find((x) => x.name === 'Motor current' && x.eqTag === 'BL-1'); const m0 = V.lineWork('manesar').length;
check('trigger', 'Emergency always opens an issue, and a task needs a name', !LT.set('BLW_TWL', 'Motor current', 'above', 'emergency', { name: 'x' }).ok && !LT.set('BLW_TWL', 'Motor current', 'above', 'caution', { name: ' ' }).ok);
const pvT = LT.preview('BLW_TWL', 'Motor current', 'above', 'caution');
check('trigger', 'the type says which plant readings a trigger reaches before it is saved', pvT.follow.some((x) => x.key === 'vedanta' && x.tag === 'BL-1') && pvT.own.some((x) => x.key === 'manesar'), JSON.stringify(pvT));
const st1 = LT.set('BLW_TWL', 'Motor current', 'above', 'caution', { name: 'Clean the intake filter' });
check('trigger', 'a plant reading that follows the library gets the task', st1.ok && st1.reached >= 1 && V.lineWork('vedanta').some((w) => w.eqTag === 'BL-1' && w.band === 'caution' && w.name === 'Clean the intake filter') && LT.source('vedanta', vb.id, 'above', 'caution') === 'lib');
check('trigger', 'a plant that set its own task keeps it', V.lineWork('manesar').length === m0 && V.lineWork('manesar').some((w) => w.eqTag === 'BL-1' && w.name !== 'Clean the intake filter'));
check('trigger', 'renaming it on the type renames it at the plant', LT.set('BLW_TWL', 'Motor current', 'above', 'caution', { name: 'Clean the intake filters' }).ok && V.lineWork('vedanta').some((w) => w.name === 'Clean the intake filters'));
check('trigger', 'a plant can choose an issue after all, and keeps that', V.setLineWork('vedanta', vb.id, 'above', 'caution', { name: null }).ok && V.lineWork('vedanta').length === 0 && LT.source('vedanta', vb.id, 'above', 'caution') === 'own' && !LT.sync() && V.lineWork('vedanta').length === 0);
check('trigger', 'and can go back to the library', LT.backToLib('vedanta', vb.id, 'above', 'caution').ok && V.lineWork('vedanta').length === 1 && LT.source('vedanta', vb.id, 'above', 'caution') === 'lib');
check('trigger', 'taking it off the type takes it off the plants that follow', LT.set('BLW_TWL', 'Motor current', 'above', 'caution', null).ok && V.lineWork('vedanta').length === 0 && V.lineWork('manesar').length === m0);
V.reset();

/* v7/8: a trigger goes through the draft, and a plant's own trigger is a deviation */
V.reset(); V.autoSetup('vedanta'); const vb2 = V.sensors('vedanta').find((x) => x.name === 'Motor current' && x.eqTag === 'BL-1'); const ovM0 = V.overrides({ plant: 'manesar' }).length;
check('draft', 'Emergency cannot raise a task, in the draft either', !V.editLib('BLW_TWL', { trigger: { reading: 'Motor current', dir: 'above', band: 'emergency', name: 'x' } }).ok);
const e1 = V.editLib('BLW_TWL', { trigger: { reading: 'Motor current', dir: 'above', band: 'caution', name: 'Clean the intake filter' } });
check('draft', 'saving a trigger on a type makes a draft, and reaches no plant', e1.ok && e1.draft.diffs.some((d) => d.kind === 'trigger' && d.band === 'caution' && d.to === 'Clean the intake filter') && V.lineWork('vedanta').length === 0 && Object.keys(LT.get('BLW_TWL', 'Motor current', 'above')).length === 0 && LT.get('BLW_TWL', 'Motor current', 'above', { draft: true }).caution.draft === true);
const wl1 = V.whereItLands('BLW_TWL'); const wv = wl1.plants.find((p) => p.key === 'vedanta'); const wm = wl1.plants.find((p) => p.key === 'manesar');
check('draft', 'Where it lands names the reading that follows and the one that keeps its own', wv.follows.some((x) => /BL-1 · Motor current Caution above triggers/.test(x.what) && x.from === 'An issue' && /Clean the intake filter/.test(x.to)) && wm.changedHere.some((x) => /triggers/.test(x.what) && /Clean the blower intake filters/.test(x.plantValue)), wl1.text);
check('draft', 'setting it back to what is published empties the draft', V.editLib('BLW_TWL', { trigger: { reading: 'Motor current', dir: 'above', band: 'caution', name: null } }).ok && V.libDraft('BLW_TWL') === null);
V.editLib('BLW_TWL', { trigger: { reading: 'Motor current', dir: 'above', band: 'caution', name: 'Clean the intake filter' } });
check('draft', 'publishing needs a note', !V.publish('BLW_TWL', {}).ok && V.lineWork('vedanta').length === 0);
const pb = V.publish('BLW_TWL', { note: 'Filters choke before the current limit is reached' });
check('draft', 'publishing puts it on the type and on the plant that follows', pb.ok && LT.get('BLW_TWL', 'Motor current', 'above').caution.name === 'Clean the intake filter' && V.lineWork('vedanta').some((w) => w.eqTag === 'BL-1' && w.name === 'Clean the intake filter') && V.libDraft('BLW_TWL') === null && V.libVersion('BLW_TWL') === 2);
check('draft', 'each plant it reached has a note in its Activity', /Library: Blower, twin lobe v2 published/.test(V.activity({ plant: 'vedanta', kind: 'library', limit: 1 })[0].text));
const ovM = V.overrides({ plant: 'manesar' }).filter((o) => o.target.kind === 'trigger');
check('deviation', 'a task a plant already had is listed as a deviation, its reason not recorded', V.overrides({ plant: 'manesar' }).length === ovM0 + 1 && ovM.length === 1 && ovM[0].reason === 'unrecorded' && /Motor current.*Caution above triggers/.test(ovM[0].what) && /Clean the blower intake filters/.test(ovM[0].plantValue) && /Clean the intake filter/.test(ovM[0].libValue) && ovM[0].tag === 'BL-1', ovM.map((o) => o.what + ' ' + o.plantValue).join());
check('deviation', 'a plant that follows has none', V.overrides({ plant: 'vedanta' }).filter((o) => o.target.kind === 'trigger').length === 0);
check('deviation', 'choosing an issue at a plant is a deviation with its reason', V.setLineWork('vedanta', vb2.id, 'above', 'caution', { name: null, reason: 'tuned', note: 'No spare filters on site yet' }).ok && V.overrides({ plant: 'vedanta' }).some((o) => o.target.kind === 'trigger' && o.plantValue === 'An issue' && o.reason === 'tuned' && o.note === 'No spare filters on site yet' && o.state === 'ok'));
const ovV = V.overrides({ plant: 'vedanta' }).find((o) => o.target.kind === 'trigger');
check('deviation', 'Back to the library value sends it back and ends the deviation', V.revert(ovV.id).ok && V.lineWork('vedanta').some((w) => w.name === 'Clean the intake filter') && LT.source('vedanta', vb2.id, 'above', 'caution') === 'lib' && V.overrides({ plant: 'vedanta' }).filter((o) => o.target.kind === 'trigger').length === 0);
V.editLib('BLW_TWL', { trigger: { reading: 'Motor current', dir: 'above', band: 'caution', name: 'Clean the blower intake filters' } }); V.publish('BLW_TWL', { note: 'One name for the same job' });
check('deviation', 'when the library comes to say the same, the deviation reads as the same', V.overrides({ plant: 'manesar' }).find((o) => o.target.kind === 'trigger').state === 'same');
V.editLib('BLW_TWL', { trigger: { reading: 'Motor current', dir: 'above', band: 'caution', name: null } }); V.publish('BLW_TWL', { note: 'Back to an issue' });
check('deviation', 'when the library stops setting it, nothing differs any more', V.overrides({ plant: 'manesar' }).filter((o) => o.target.kind === 'trigger').length === 0 && V.lineWork('manesar').some((w) => w.eqTag === 'BL-1') && V.lineWork('vedanta').length === 0);
V.reset();

/* which flow a problem or a task uses, chosen on the library type */
V.reset(); { const LF = g.V7LIBFLOW; const bl = V.libType('BLW_TWL'); const is0 = bl.issues[0]; const diag0 = is0.flowId;
  const o = LF.options('task', 'BLW_TWL'); const od = LF.options('issue', 'BLW_TWL'); const other = o.rest[0]; const was = LF.flowOf('task', 'BLW_TWL', 'Blower bearing and belt service');
  check('flow', 'a task says which flow it follows, a problem which diagnostic it starts', !!was && was.id === 'f_blower_pm' && LF.flowOf('issue', 'BLW_TWL', is0.id).id === diag0);
  check('flow', 'the choices are task flows for a task and diagnostic flows for a problem, the type\'s own first', o.near.length > 0 && o.near.every((f) => f.forTypes.includes('Blower, twin lobe')) && o.near.concat(o.rest).every((f) => f.kind !== 'diagnostic' && f.use !== 'fix') && od.near.concat(od.rest).every((f) => f.kind === 'diagnostic'));
  check('flow', 'a task cannot take a diagnostic flow, nor a problem a task flow', !LF.set('task', 'BLW_TWL', 'Blower bearing and belt service', diag0).ok && !LF.set('issue', 'BLW_TWL', is0.id, other.id).ok && LF.flowOf('task', 'BLW_TWL', 'Blower bearing and belt service').id === was.id);
  const a0 = V.activity({ plant: 'manesar', kind: 'library' }).length; const r = LF.set('task', 'BLW_TWL', 'Blower bearing and belt service', other.id);
  check('flow', 'choosing a flow for a task changes the type, and the plants that followed follow', r.ok && r.changed && r.plants.includes('manesar') && V.libType('BLW_TWL').schedules.find((x) => x.name === 'Blower bearing and belt service').flowId === other.id && V.tasks('manesar').filter((t) => t.name === 'Blower bearing and belt service').every((t) => t.flowId === other.id) && V.tasks('manesar').some((t) => t.name === 'Blower bearing and belt service'));
  check('flow', 'each plant it reached has a note in its Activity', V.activity({ plant: 'manesar', kind: 'library' }).length === a0 + 1 && /Blower bearing and belt service.*now follows the flow/.test(V.activity({ plant: 'manesar', kind: 'library', limit: 1 })[0].text));
  check('flow', 'choosing the same flow again changes nothing', LF.set('task', 'BLW_TWL', 'Blower bearing and belt service', other.id).changed === false);
  check('flow', 'a task that came with its steps cannot be left with none', (() => { const x = V.libType('BLW_TWL').schedules.find((y) => y.generalTaskId); return !!x && !LF.set('task', 'BLW_TWL', x.name, null).ok; })());
  const m0 = LF.missing('BLW_TWL').n; const ri = LF.set('issue', 'BLW_TWL', is0.id, null);
  check('flow', 'a problem can be left without a diagnostic, and the type then says what is missing', ri.ok && V.libType('BLW_TWL').issues[0].flowId == null && LF.missing('BLW_TWL').n === m0 + 1 && LF.missing('BLW_TWL').issues[0] === is0.name);
  check('flow', 'a problem takes another diagnostic', LF.set('issue', 'BLW_TWL', is0.id, od.rest[0].id).ok && V.libType('BLW_TWL').issues[0].flowId === od.rest[0].id && LF.missing('BLW_TWL').n === m0);
  check('flow', 'some types have a task without a flow, and the count is per type', V.libTypes().filter((t) => LF.missing(t.code).n > 0).length > 0 && LF.missing('BLW_TWL').tasks.length === 0);
  V.reset();
  check('flow', 'a reset puts every flow back', LF.flowOf('task', 'BLW_TWL', 'Blower bearing and belt service').id === 'f_blower_pm' && V.libType('BLW_TWL').issues[0].flowId === diag0 && V.tasks('manesar').filter((t) => t.name === 'Blower bearing and belt service').every((t) => t.flowId === 'f_blower_pm')); }

/* alerts across a unit process: kinds of reading wherever they sit, clubbed, offered at each plant */
V.reset(); { const UA = g.V7UPALERT; const mo = UA.offers('manesar'); const by = (tag, re) => UA.offers('manesar').find((o) => o.upTag === tag && re.test(o.name));
  check('process', 'an equipment type takes no reading from outside itself; a unit process reads across the step', !UA.saveAlert('BLW_TWL', { name: 'x', when: [{ reading: 'Dissolved oxygen', dir: 'below', limit: 1 }] }).ok && UA.alerts('activated_sludge').length >= 3 && UA.alerts('BLW_TWL').length === 0);
  const hdr = by('AT-1', /header/);
  check('process', 'a plant is offered an alert that reads a pipe and the tank together', !!hdr && !hdr.skipped && hdr.onPipe && hdr.conds.length === 2 && hdr.conds[0].found.length === 2 && hdr.conds[0].found.every((x) => x.onPipe) && hdr.conds[1].found.length === 1 && !hdr.conds[1].found[0].onPipe);
  const ras = by('AT-1', /Return flow/); const eq = by('EQ-1', /Level high/);
  check('process', 'an alert whose kind of reading nothing in the unit process sends is skipped, and says which', ras.skipped && ras.missing.join() === 'Flow' && eq.skipped && eq.missing.join() === 'Motor current' && !UA.decide('manesar', ras.pid, 'applied').ok);
  check('process', 'whether it would fire is worked out on the latest readings', by('AT-2', /Low DO/).now.fires === true && by('AT-1', /Low DO/).now.fires === false && by('MGF-1', /choking/).now.fires === true);
  const a0 = V.activity({ plant: 'manesar' }).length;
  check('process', 'a person applies it or leaves it out, and can undo', !UA.decide('manesar', hdr.pid, 'applied').ok && UA.pick('manesar', hdr.pid, hdr.conds.findIndex((c) => c.found.length > 1), hdr.conds.find((c) => c.found.length > 1).found[0].id).ok && UA.offer('manesar', hdr.pid).conds.find((c) => c.found.length > 1).use.length === 1 && UA.decide('manesar', hdr.pid, 'applied').ok && UA.offer('manesar', hdr.pid).state === 'applied' && UA.decide('manesar', by('AT-1', /Low DO/).pid, 'left').ok && by('AT-1', /Low DO/).state === 'left' && UA.decide('manesar', by('AT-1', /Low DO/).pid, null).ok && by('AT-1', /Low DO/).state === null && V.activity({ plant: 'manesar' }).length === a0 + 4);
  const ve = UA.offers('vedanta').find((o) => o.upTag === 'EQ-1' && /Level high/.test(o.name)); const amps = ve.conds[1].found;
  check('process', 'the same kind of reading on several machines is found on each', amps.length === 3 && ve.conds[1].of === 'all');
  const e1 = UA.edit('vedanta', ve.pid, { match: 'all', band: 'major', hold: 10, when: [{ reading: 'Level', dir: 'above', limit: 80, of: 'any' }, { reading: 'Motor current', dir: 'below', limit: 1, of: 'all', use: amps.filter((x) => !/MX/.test(x.tag)).map((x) => x.id) }, { reading: 'pH', dir: 'above', limit: 9, of: 'any' }] });
  const ve2 = UA.offer('vedanta', ve.pid);
  { const G = global.V7GUIDE; const gk = V.plants().find((p) => V.state(p.key) !== 'live').key; const g0 = G.progress(gk); const lr0 = V.libraryReview(gk); const und0 = lr0.reduce((n, r) => n + r.proposals.filter((p) => !p.blockedBy && !p.decided).length, 0);
    const ua0 = UA.offers(gk).filter((o) => !o.skipped && !o.state).length;
    check('guide', 'Alerts & Tasks in three parts: every undecided line and every undecided alert across readings belongs to exactly one of the first two parts', G.parts.length === 3 && g0.process.left + g0.other.left === und0 + ua0 && g0.process.total >= g0.process.done && !('across' in g0) && G.step(gk) === (g0.process.left ? 0 : g0.other.left ? 1 : 2) && G.go(gk, 9) === 2 && G.go(gk, -2) === 0); }
  check('process', 'no starter alert across a unit process reads one kind of reading on two lines: high and low on one reading are its own limits', V.libTypes().every((t) => UA.alerts(t.code).every((a) => new Set(a.when.map((c) => c.calc || c.reading)).size === a.when.length)) && !UA.alerts('equalization').some((a) => a.when.filter((c) => c.reading === 'pH').length > 1) && V.libType('equalization').alerts.filter((a) => a.reading === 'pH').length === 2);
  check('process', 'at the plant its limit is changed, its sensors are chosen, and another reading from the unit process is added', e1.ok && ve2.own && ve2.conds.length === 3 && ve2.conds[0].limit === 80 && ve2.conds[1].use.length === 2 && UA.alerts('equalization')[0].when[0].limit === 85 && UA.alerts('equalization')[0].when.length === 2);
  check('process', 'a reading the unit process does not send cannot be added there, and a limit must fit the reading', !UA.edit('vedanta', ve.pid, { when: [{ reading: 'Flow', dir: 'below', limit: 5 }] }).ok && !UA.edit('vedanta', ve.pid, { when: [{ reading: 'Level', dir: 'above', limit: 400 }] }).ok);
  check('process', "it can go back to the library's", UA.edit('vedanta', ve.pid, null).ok && !UA.offer('vedanta', ve.pid).own && UA.offer('vedanta', ve.pid).conds.length === 2);
  const n0 = UA.alerts('activated_sludge').length;
  check('process', 'a task or a calibration needs its flow, of the right kind; either may carry the Emergency mark, and only at Major', !UA.saveAlert('activated_sludge', { name: 'T', when: [{ reading: 'MLSS', dir: 'above', limit: 5000 }], starts: { kind: 'task' } }).ok && !UA.saveAlert('activated_sludge', { name: 'T', when: [{ reading: 'MLSS', dir: 'above', limit: 5000 }], starts: { kind: 'calibration', flowId: 'f_lowdo' } }).ok && (() => { const a = UA.saveAlert('activated_sludge', { name: 'T-em', band: 'major', emergency: true, when: [{ reading: 'MLSS', dir: 'above', limit: 5000 }], starts: { kind: 'task', flowId: 'f_backwash' } }); const b = UA.saveAlert('activated_sludge', { name: 'T-min', band: 'minor', emergency: true, when: [{ reading: 'MLSS', dir: 'above', limit: 5000 }], starts: { kind: 'task', flowId: 'f_backwash' } }); const ok = a.ok && a.alert.band === 'major' && a.alert.emergency === true && b.ok && !b.alert.emergency; if (a.ok) UA.removeAlert('activated_sludge', a.alert.id); if (b.ok) UA.removeAlert('activated_sludge', b.alert.id); return ok; })());
  const sv = UA.saveAlert('activated_sludge', { name: 'High MLSS with the header pressure up', match: 'all', band: 'minor', hold: 20, when: [{ reading: 'MLSS', dir: 'above', limit: 4500 }, { reading: 'Line pressure', dir: 'above', limit: 0.7 }], starts: { kind: 'calibration', flowId: 'f_do_cal' } });
  check('process', 'the Global Admin clubs several kinds of reading into one alert that leads to one flow, and plants are offered it', sv.ok && UA.alerts('activated_sludge').length === n0 + 1 && UA.offers('manesar').filter((o) => o.alert.id === sv.alert.id).length === 2 && UA.offers('manesar').filter((o) => o.alert.id === sv.alert.id).every((o) => !o.skipped && o.starts.kind === 'calibration'));
  check('process', 'an alert a plant applied cannot be removed from the library; one nobody took can', !UA.removeAlert('activated_sludge', hdr.alert.id).ok && UA.removeAlert('activated_sludge', sv.alert.id).ok && UA.alerts('activated_sludge').length === n0);
  V.reset(); check('process', 'a reset puts the library and the plants back', UA.offers('manesar').every((o) => !o.state && !o.own) && UA.alerts('activated_sludge').length === n0); }

/* two issues on the same reading; criticality timelines; a unit process's own criticality */
V.reset(); { const UA = g.V7UPALERT; const CR = g.V7CRIT; const LA = g.V7LIBADD;
  const a1 = UA.saveAlert('BLW_TWL', { name: 'Overload', when: [{ reading: 'Motor current', dir: 'above', limit: 5 }], band: 'major', hold: 5, starts: { kind: 'issue' } });
  const a2 = UA.saveAlert('BLW_TWL', { name: 'Bearing drag', when: [{ reading: 'Motor current', dir: 'above', limit: 4 }], band: 'minor', hold: 30, starts: { kind: 'issue' } });
  check('same reading', 'two alerts on the same reading of an equipment type, each with its own name and severity', a1.ok && a2.ok && UA.alerts('BLW_TWL').length === 2 && UA.alerts('BLW_TWL').every((a) => a.when[0].reading === 'Motor current'));
  check('same reading', 'an equipment type reads only what sits on it', !UA.saveAlert('BLW_TWL', { name: 'x', when: [{ reading: 'Dissolved oxygen', dir: 'below', limit: 1 }] }).ok);
  const mo = UA.offers('manesar').filter((o) => o.eq); const one = mo.find((o) => o.upTag === 'BL-1' && o.name === 'Overload');
  check('same reading', 'each plant is offered both, per piece of equipment, on the sensors of that equipment only', mo.length === 4 && !!one && !one.skipped && one.conds[0].found.length === 1 && !one.onPipe);
  check('same reading', 'a person applies one and leaves the other; an applied one cannot be removed from the library', UA.decide('manesar', one.pid, 'applied').ok && UA.offer('manesar', one.pid).state === 'applied' && !UA.removeAlert('BLW_TWL', a1.alert.id).ok && UA.removeAlert('BLW_TWL', a2.alert.id).ok);
  check('same reading', 'two alerts across a unit process may watch the same kinds of reading', UA.saveAlert('mbbr', { name: 'Low DO, second issue', when: [{ reading: 'Dissolved oxygen', dir: 'below', limit: 1 }], band: 'major', hold: 10, starts: { kind: 'issue' } }).ok && UA.alerts('mbbr').filter((a) => a.when.some((c) => c.reading === 'Dissolved oxygen')).length >= 2);
  V.reset();
  check('criticality', 'v8: criticality sets no times. The four hours per criticality are gone', typeof CR.lib === 'undefined' && typeof CR.setLib === 'undefined' && typeof CR.plant === 'undefined' && CR.TIERS.join() === 'A,B,C');
  const u = V.structure('manesar').ups.find((x) => x.members.length || true); const t0 = CR.upTier('manesar', u.id); const other = t0.tier === 'A' ? 'B' : 'A'; const e0 = V.equipment('manesar').map((e) => e.id + e.typeTier).join();
  check('criticality', 'a unit process starts on its library type\'s criticality and a plant changes it', !t0.own && t0.tier === t0.lib && !CR.setUpTier('manesar', u.id, other).ok && CR.setUpTier('manesar', u.id, other, 'It feeds the only train that runs').ok && CR.ownUps('manesar').some((x) => x.upId === u.id && x.note === 'It feeds the only train that runs') && CR.upTier('manesar', u.id).tier === other && CR.upTier('manesar', u.id).own);
  check('criticality', 'the type\'s own criticality is untouched by it', V.equipment('manesar').map((e) => e.id + e.typeTier).join() === e0);
  check('criticality', 'a piece of equipment knows the unit processes it takes part in', CR.upsOfEq('manesar', 'at2').length >= 1 && CR.setUpTier('manesar', u.id, null).ok && !CR.upTier('manesar', u.id).own);
  V.reset(); check('criticality', 'a reset puts all of it back', !CR.upTier('manesar', u.id).own && UA.alerts('BLW_TWL').length === 0); }

/* formulas at four levels, the sensor chosen at the plant, and calculated values */
V.reset(); { const UA = g.V7UPALERT; const DY = g.V7DYN;
  const ga = UA.saveAlert('@group', { name: 'Both of the set stopped', match: 'all', when: [{ reading: 'Trip contact', dir: 'above', limit: null, of: 'all' }], band: 'major', hold: 5, starts: { kind: 'issue' } });
  const pa = UA.saveAlert('@plant', { name: 'Low pressure with a pump on', match: 'all', when: [{ reading: 'Line pressure', dir: 'below', limit: 1 }, { reading: 'Motor current', dir: 'above', limit: 1 }], band: 'major', hold: 5, starts: { kind: 'issue' } });
  const go = UA.offers('manesar').filter((o) => o.sk === 'group' && o.name === 'Both of the set stopped'); const po = UA.offers('manesar').find((o) => o.sk === 'plant' && o.name === 'Low pressure with a pump on');
  check('levels', 'an alert is written for every control group, and each reads only its own members', ga.ok && go.length === 1 && go[0].upTag === 'Air Blowers' && go[0].conds[0].found.length >= 1 && go[0].conds[0].found.every((x) => ['BL-1', 'BL-2'].includes(x.eqTag)));
  check('levels', 'an alert is written for the plant as a whole, and may read any sensor there', pa.ok && !!po && po.conds[0].found.length >= 2 && po.conds[1].found.length >= 1);
  check('levels', 'with several sensors of a kind it waits for a person to choose', po.choose && !UA.decide('manesar', po.pid, 'applied').ok && po.conds[0].choose);
  po.conds.forEach((c, i) => { if (c.found.length > 1) UA.pick('manesar', po.pid, i, c.found[0].id); }); const po2 = UA.offer('manesar', po.pid);
  check('levels', 'the exact sensor is chosen from that kind only, and then it can be applied', !po2.choose && po2.conds[0].use.length === 1 && po2.conds[0].use[0] === po.conds[0].found[0].id && !UA.pick('manesar', po.pid, 0, po.conds[1].found[0].id).ok && UA.decide('manesar', po.pid, 'applied').ok);
  check('levels', 'any one, or every one, may be chosen instead of one sensor', UA.pick('manesar', po.pid, 0, 'all').ok && UA.offer('manesar', po.pid).conds[0].of === 'all' && UA.offer('manesar', po.pid).conds[0].use.length === po.conds[0].found.length);
  check('calculated', 'a formula is read with letters, numbers and brackets, and a bad one is refused', DY.compile('(A − B) ÷ A × 100', 2).fn([10, 4]) === 60 && DY.compile('A + 2 * (B - 1)', 2).fn([1, 3]) === 5 && !!DY.compile('A + C', 2).error && !!DY.compile('A +', 1).error && !!DY.compile('alert(1)', 1).error);
  const d1 = DY.saveDef('@plant', { name: 'Pressure gap', unit: 'bar', inputs: [{ reading: 'Line pressure', label: 'Upstream' }, { reading: 'Line pressure', label: 'Downstream' }], expr: 'A − B' });
  check('calculated', 'the library defines one against kinds of reading, at any level; an equipment type only on its own readings', d1.ok && !DY.saveDef('@plant', { name: 'x', inputs: [{ reading: 'Level' }, { reading: 'pH' }], expr: 'A' }).ok && !DY.saveDef('BLW_TWL', { name: 'x', inputs: [{ reading: 'Dissolved oxygen' }], expr: 'A' }).ok && DY.saveDef('BLW_TWL', { name: 'Half load', unit: 'A', inputs: [{ reading: 'Motor current' }], expr: 'A / 2' }).ok);
  const o1 = DY.offers('manesar').find((o) => o.def.id === d1.def.id);
  check('calculated', 'the plant is offered it and must choose the exact sensor for each letter', !!o1 && o1.choose && o1.value === null && !DY.use('manesar', o1.pid, 'on').ok && o1.inputs.every((q) => q.found.length >= 2));
  DY.pick('manesar', o1.pid, 0, o1.inputs[0].found[0].id); DY.pick('manesar', o1.pid, 1, o1.inputs[1].found[1].id); const o2 = DY.offer('manesar', o1.pid);
  check('calculated', 'once chosen it is worked out on the latest readings, and it is in use only while an alert watches it', !o2.choose && o2.value === Math.round((o1.inputs[0].found[0].v - o1.inputs[1].found[1].v) * 100) / 100 && (() => { const w = UA.saveOwn('manesar', '@plant', { name: 'Gap too wide', when: [{ calc: d1.def.id, dir: 'above', limit: 1e9 }], band: 'minor', hold: 5, starts: { kind: 'issue', flowId: null }, why: 'test' }); const seen = w.ok && DY.watchersOf(UA.offers('manesar'), DY.offer('manesar', o1.pid)).length === 1; return seen && !DY.removeDef('@plant', d1.def.id).ok && UA.removeOwn('manesar', w.pid).ok && DY.watchersOf(UA.offers('manesar'), DY.offer('manesar', o1.pid)).length === 0 && DY.removeDef('@plant', d1.def.id).ok; })());
  const bl = DY.offers('manesar').filter((o) => o.def.name === 'Half load');
  check('calculated', 'an equipment type\'s value is offered per piece of equipment; one with a single sensor needs no choosing', bl.length === 2 && bl.some((o) => !o.choose && !o.missing.length && o.value != null));
  V.reset(); check('calculated', 'a reset puts it back', UA.alerts('@group').every((a) => /^ua_cg_/.test(a.id)) && UA.alerts('@plant').every((a) => /^ua_pl_/.test(a.id)) && UA.alerts('@plant')[0].id === 'ua_pl_flood' && !DY.defs('@plant').some((d) => d.name === 'Pressure gap') && UA.offers('manesar').every((o) => !o.sk || /^ua_(pl|cg)_/.test(o.alert.id))); }

/* a calculated value inside an alert's condition */
V.reset(); { const UA = g.V7UPALERT; const DY = g.V7DYN;
  const d = DY.saveDef('@plant', { name: 'Pressure gap', unit: 'bar', inputs: [{ reading: 'Line pressure', label: 'Upstream' }, { reading: 'Line pressure', label: 'Downstream' }], expr: 'A − B' });
  const a = UA.saveAlert('@plant', { name: 'Pressure gap too wide', match: 'all', when: [{ calc: d.def.id, dir: 'above', limit: 0.2 }, { reading: 'Motor current', dir: 'above', limit: 1 }], band: 'major', hold: 5, starts: { kind: 'issue' } });
  check('calc in alert', 'an alert watches a calculated value of its own type, beside a reading', a.ok && a.alert.when[0].calc === d.def.id && UA.alerts('@plant').find((q) => q.name === 'Pressure gap too wide').when[0].reading === 'Pressure gap' && /Pressure gap is above 0.2 bar and Motor current is above 1 A/.test(UA.sentence(UA.alerts('@plant').find((q) => q.name === 'Pressure gap too wide'), null)));
  check('calc in alert', 'one from another type, or with no limit, is refused', !UA.saveAlert('@group', { name: 'x', when: [{ calc: d.def.id, dir: 'above', limit: 1 }] }).ok && !UA.saveAlert('@plant', { name: 'y', when: [{ calc: d.def.id, dir: 'above', limit: '' }] }).ok);
  const o = UA.offers('manesar').find((x) => x.sk === 'plant' && x.name === 'Pressure gap too wide'); const dp = o.conds[0].dyn;
  check('calc in alert', 'at the plant it waits until the sensors behind the value are chosen', o.conds[0].calc === d.def.id && o.choose && !UA.decide('manesar', o.pid, 'applied').ok && !o.now.fires);
  DY.pick('manesar', dp.pid, 0, dp.inputs[0].found[0].id); DY.pick('manesar', dp.pid, 1, dp.inputs[1].found[1].id); const o2 = UA.offer('manesar', o.pid); const gap = Math.round((dp.inputs[0].found[0].v - dp.inputs[1].found[1].v) * 100) / 100;
  check('calc in alert', 'then it is worked out on the latest readings and the alert fires on it', !o2.choose && o2.conds[0].found[0].v === gap && o2.now.parts[0].ok === (gap > 0.2) && UA.decide('manesar', o.pid, 'applied').ok);
  check('calc in alert', 'the plant can change the limit on it; the library value cannot be removed while an alert watches it', UA.edit('manesar', o.pid, { match: 'all', band: 'major', hold: 5, when: [{ calc: d.def.id, dir: 'above', limit: 5 }] }).ok && UA.offer('manesar', o.pid).conds[0].limit === 5 && UA.offer('manesar', o.pid).now.fires === (gap > 5) && !DY.removeDef('@plant', d.def.id).ok);
  check('calc in alert', 'renaming the value renames it on the alert', DY.saveDef('@plant', { ...d.def, name: 'Header gap' }).ok && UA.alerts('@plant').find((q) => q.name === 'Pressure gap too wide').when[0].reading === 'Header gap');
  const h = DY.saveDef('BLW_TWL', { name: 'Half load', unit: 'A', inputs: [{ reading: 'Motor current' }], expr: 'A / 2' }); const ha = UA.saveAlert('BLW_TWL', { name: 'Half load high', when: [{ calc: h.def.id, dir: 'above', limit: 10 }], band: 'minor', hold: 5, starts: { kind: 'issue' } }); const ho = UA.offers('manesar').find((x) => x.upTag === 'BL-1' && x.name === 'Half load high'); const ho2 = UA.offers('manesar').find((x) => x.upTag === 'BL-2' && x.name === 'Half load high');
  check('calc in alert', 'an equipment type does the same on its own readings; equipment without the sensor is skipped', h.ok && ha.ok && !!ho && !ho.skipped && !ho.choose && ho.now.fires === (ho.conds[0].found[0].v > 10) && ho2.skipped);
  V.reset(); }

/* severity timelines, and calibration on a reading */
V.reset(); { const SV = g.V7SEV; const CAL = g.V7CAL; const C = g.CTL;
  check('severity', 'each severity has a timeline: time to start, time to fix, and one last step at twice that; nothing repeats', SV.lib('major').start === 8 && SV.lib('major').fix === 24 && SV.lib('major').repeat === undefined && SV.lib('emergency').start === 1 && SV.lib('emergency').fix === 4 && /Twice overdue, still not fixed after 6 days/.test(SV.sentence('minor', SV.lib('minor'))) && !/every|remind/i.test(SV.sentence('minor', SV.lib('minor'))) && /Twice overdue, still not fixed after 2 days/.test(SV.sentence('major', SV.lib('major'))));
  check('severity', 'the library changes it, and a bad one is refused', SV.setLib('major', { start: 4, fix: 12, repeat: 6 }).ok && SV.lib('major').fix === 12 && !SV.setLib('major', { start: 10, fix: 5, repeat: 1 }).ok && !SV.setLib('caution', { start: 1, fix: 2, repeat: 1 }).ok && !SV.setLib('major', { start: 0, fix: 5, repeat: 1 }).ok);
  check('severity', 'a plant follows the library until it keeps its own', SV.plant('manesar', 'major').fix === 12 && !SV.plant('manesar', 'major').own && SV.setPlant('manesar', 'major', { start: 2, fix: 6, repeat: 2 }).ok && SV.plant('manesar', 'major').own && SV.plant('manesar', 'major').fix === 6 && SV.plant('digitalpaani', 'major').fix === 12);
  check('severity', 'the words everywhere follow it', /4 h/.test(V.sevClock('major')) && /12 h/.test(V.sevClock('major')) && C.SEV_CLOCK.major[0] === 4 && C.SEV_CLOCK.caution[0] == null);
  const is = V.issues('manesar', {}).find((i) => !i.closed && i.status !== 'closed' && SV.BANDS.includes(i.band)); const st = is ? SV.steps('manesar', is) : [];
  check('severity', 'an open issue lists its steps with their times: started, overdue, and twice overdue', !!is && st.length === 3 && st.map((x) => x.id).join() === 'start,fix,twice' && st[1].at === is.opened + SV.plant('manesar', is.band).fix * 3600000 && st[2].at === is.opened + 2 * SV.plant('manesar', is.band).fix * 3600000 && st[2].count === undefined && (is.status === 'open' || st[0].state === 'skip'));
  check('severity', 'back to the library, and a reset puts it back', SV.setPlant('manesar', 'major', null).ok && !SV.plant('manesar', 'major').own && (V.reset(), SV.lib('major').fix === 24));
  const dl = CAL.lib('OS_TANK_DF', 'Dissolved oxygen'); const bp = V.libType('BLW_TWL').readings.find((r) => r.kind === 'process');
  check('calibration', 'a probe is calibrated every month with its flow unless the library says otherwise; other readings have none', !!dl && dl.n === 1 && dl.unit === 'month' && dl.flowId === 'f_do_cal' && !dl.set && !!bp && CAL.lib('BLW_TWL', bp.name) === null && CAL.lib('BLW_TWL', 'Run status') === null);
  const sc0 = C.S.plants.manesar.d.schedules.find((x) => x.workType === 'calibration' && x.probe === 'at2_do');
  check('calibration', 'the library sets how often and which flow, and the task at a plant takes it', !!sc0 && CAL.setLib('OS_TANK_DF', 'Dissolved oxygen', { n: 2, unit: 'week', flowId: 'f_probe_cal' }).ok && sc0.every.n === 2 && sc0.every.unit === 'week' && sc0.flow === 'f_probe_cal' && CAL.plant('manesar', 'at2_do').n === 2 && !CAL.plant('manesar', 'at2_do').own);
  check('calibration', 'a bad interval or a flow that is not a calibration is refused', !CAL.setLib('OS_TANK_DF', 'Dissolved oxygen', { n: 0, unit: 'week' }).ok && !CAL.setLib('OS_TANK_DF', 'Dissolved oxygen', { n: 1, unit: 'hour' }).ok && !CAL.setLib('OS_TANK_DF', 'Dissolved oxygen', { n: 1, unit: 'month', flowId: 'd_mb_blower' }).ok && !CAL.setLib('BLW_TWL', 'Run status', { n: 1, unit: 'month' }).ok);
  check('calibration', 'a plant keeps its own for one sensor, and goes back', CAL.setPlant('manesar', 'at2_do', { n: 3, unit: 'month', flowId: 'f_do_cal' }).ok && CAL.plant('manesar', 'at2_do').own && sc0.every.n === 3 && sc0.flow === 'f_do_cal' && CAL.setPlant('manesar', 'at2_do', null).ok && !CAL.plant('manesar', 'at2_do').own && sc0.every.n === 2);
  const before = V.libraryReview('manesar').reduce((n, r) => n + r.proposals.filter((p) => / calibration$/.test(p.name)).length, 0);
  const okP = CAL.setLib('BLW_TWL', bp.name, { n: 6, unit: 'month', flowId: 'f_probe_cal' }).ok; const after = V.libraryReview('manesar').reduce((n, r) => n + r.proposals.filter((p) => / calibration$/.test(p.name)).length, 0);
  check('calibration', 'calibration added to a reading that had none is offered to plants as a task', okP && CAL.lib('BLW_TWL', bp.name).n === 6 && after > before && V.libraryReview('manesar').some((r) => r.proposals.some((p) => p.name === bp.name + ' calibration')));
  check('calibration', 'switching it off takes the offer away again, and a reset puts everything back', CAL.setLib('BLW_TWL', bp.name, null).ok && CAL.lib('BLW_TWL', bp.name) === null && V.libraryReview('manesar').reduce((n, r) => n + r.proposals.filter((p) => / calibration$/.test(p.name)).length, 0) === before && (V.reset(), CAL.lib('OS_TANK_DF', 'Dissolved oxygen').n === 1)); }

/* one worked-out criticality per piece of equipment */
V.reset(); { const CR = g.V7CRIT; const k = 'manesar'; const st = V.structure(k); const grp = st.cgs.find((c) => c.memberIds.length > 1); const b1 = grp.memberIds[0]; const u = st.ups.find((x) => x.members.some((m) => m.eqId === b1));
  const d0 = CR.derived(k, b1); const T = CR.TIERS;
  check('worked out', 'v8: equipment takes the criticality of its process, and every screen reads that one value', !!u && d0.from === 'worked' && d0.tier === CR.upTier(k, u.id).tier && V.equipment(k).find((e) => e.id === b1).tier === d0.tier && V.eq(k, b1).tier === d0.tier && V.eq(k, b1).typeTier === d0.typeTier);
  check('worked out', 'the step itself carries its unit process\'s criticality', st.ups.filter((x) => V.equipment(k).some((e) => e.id === x.id)).every((x) => CR.derived(k, x.id).tier === CR.upTier(k, x.id).tier));
  check('worked out', 'v8: there is no role in the step any more, so nothing is lowered and nothing waits to be confirmed', typeof CR.setRole === 'undefined' && typeof CR.role === 'undefined' && typeof CR.toConfirm === 'undefined' && !V.checklist(k).gaps.some((x) => x.id === 'roles'));
  check('worked out', 'the process changes every piece of equipment in it', CR.setUpTier(k, u.id, 'A', 'The whole plant waits on it').ok && CR.derived(k, b1).tier === 'A' && CR.derived(k, u.id).tier === 'A' && CR.setUpTier(k, u.id, null).ok && CR.derived(k, b1).tier === d0.tier);
  const lone = V.equipment(k).find((e) => !CR.upsOfEq(k, e.id).length);
  check('worked out', 'equipment in no unit process keeps its type\'s criticality', !lone || (CR.derived(k, lone.id).from === 'type' && lone.tier === lone.typeTier));
  check('worked out', 'every piece of equipment has one of the three, and a reset puts it back', V.equipment(k).every((e) => T.includes(e.tier)) && (V.reset(), CR.derived(k, b1).tier === d0.tier)); }

/* Emergency at a plant, and a calculated value under an alert */
V.reset(); { const SV = g.V7SEV; check('severity', 'a plant may tighten Emergency and never loosen it', !SV.setPlant('manesar', 'emergency', { start: 2, fix: 4 }).ok && !SV.setPlant('manesar', 'emergency', { start: 1, fix: 6 }).ok && SV.setPlant('manesar', 'emergency', { start: 0.5, fix: 2 }).ok && SV.plant('manesar', 'emergency').own && SV.setPlant('manesar', 'major', { start: 12, fix: 48, repeat: 12 }).ok); V.reset(); }

/* deviations, changes waiting to publish, roles to confirm, and alerts across readings that open issues */
V.reset(); { const CR = g.V7CRIT; const SV = g.V7SEV; const CAL = g.V7CAL; const PD = g.V7PEND; const UA = g.V7UPALERT; const k = 'manesar';
  const ovs = () => V.overrides({ plant: k }); const n0 = ovs().length;
  const okS = SV.setPlant(k, 'major', { start: 4, fix: 12, repeat: 6 }, { reason: 'tuned', note: 'Client asks for a faster start.' }).ok; const okC = CAL.setPlant(k, 'at2_do', { n: 2, unit: 'week', flowId: 'f_do_cal' }, { reason: 'tuned', note: 'Probe drifts fast in this basin.' }).ok; const d3 = ovs().find((o) => o.target.kind === 'cal');
  check('deviation', 'so are its own severity timeline and its own calibration, and going back ends each', okS && okC && ovs().some((o) => o.target.kind === 'sevtime') && !!d3 && d3.tag === 'AT-2' && /calibration/.test(d3.what) && SV.setPlant(k, 'major', null).ok && CAL.setPlant(k, 'at2_do', null).ok && ovs().length === n0);
  check('waiting', 'a library change to a timeline or to calibration waits until it is published', PD.stage('sev', ['major', { start: 4, fix: 12, repeat: 6 }], 'y').ok && PD.stage('cal', ['OS_TANK_DF', 'Dissolved oxygen', { n: 2, unit: 'week', flowId: 'f_do_cal' }], 'z').ok && PD.list().length === 2 && SV.lib('major').fix === 24 && CAL.lib('OS_TANK_DF', 'Dissolved oxygen').n === 1 && /plants? follow/.test(PD.list()[0].lands));
  check('waiting', 'a bad one is refused, staging the library\'s own value leaves nothing waiting, and one can be dropped', !PD.stage('sev', ['minor', { start: 80, fix: 12 }], 'x').ok && PD.stage('sev', ['minor', SV.lib('minor')], 'same').same === true && PD.list().length === 2 && PD.discard('sev:major').ok && PD.list().length === 1);
  check('waiting', 'publishing needs a note and then every follower has it', !PD.publish('').ok && PD.publish('Reviewed with operations.').ok && PD.list().length === 0 && CAL.lib('OS_TANK_DF', 'Dissolved oxygen').n === 2 && SV.lib('major').fix === 24);
  V.reset();
  check('worked out', 'v8: there is no "confirm the role" gap before go live', !V.checklist(k).gaps.some((x) => x.id === 'roles') && !V.checklist(k).blockers.some((b) => b.id === 'roles'));
  V.reset(); const i0 = V.issues(k, {}).length; const offs = UA.offers(k).filter((o) => !o.skipped && !o.choose && o.now && o.now.fires && !(o.starts && o.starts.kind === 'task'));
  const quiet = UA.offers(k).find((o) => !o.skipped && !o.choose && o.now && !o.now.fires && !(o.starts && o.starts.kind === 'task'));
  check('levels', 'an applied alert whose condition does not hold opens nothing', !!quiet && UA.decide(k, quiet.pid, 'applied').ok && UA.run(k) === 0 && V.issues(k, {}).length === i0);
  if (offs.length) { const o = offs[0]; const okD = UA.decide(k, o.pid, 'applied').ok; const n = UA.run(k); const is = V.issues(k, {}).find((i) => i.uaPid === o.pid);
    check('levels', 'at a Live plant an applied alert whose condition holds opens one issue, tells people, and does not open a second', okD && n === 1 && !!is && is.band === o.band && is.status === 'open' && is.told.length > 0 && UA.run(k) === 0 && V.issues(k, {}).length === i0 + 1);
  } else check('levels', 'at a Live plant an applied alert whose condition holds opens one issue (no sample alert holds right now)', true);
  const dq = UA.offers('digitalpaani').find((o) => !o.skipped && !o.choose && !(o.starts && o.starts.kind === 'task')); const j0 = V.issues('digitalpaani', {}).length;
  check('levels', 'at a plant being set up it opens nothing: it starts at go live', !dq || (UA.decide('digitalpaani', dq.pid, 'applied').ok && UA.run('digitalpaani') === 0 && V.issues('digitalpaani', {}).length === j0));
  V.reset(); }

/* v7/9: what one plant adds for itself, with the library left exactly as it is */
V.reset(); { const UA = g.V7UPALERT; const DY = g.V7DYN; const OW = g.V7OWN; const k = 'manesar'; UA.offers(k); DY.offers(k); const lib0 = JSON.stringify(V.S.lib);
  const t0 = V.tasks(k).length;
  const bad = V.saveOwnTask(k, { name: 'Check the totaliser against the bill', workType: 'routine', every: { n: 1, unit: 'month' } });
  const ok = V.saveOwnTask(k, { name: 'Check the totaliser against the bill', workType: 'routine', every: { n: 1, unit: 'month' }, why: 'The contract asks for it.' });
  const mine = V.tasks(k).find((t) => t.id === ok.id);
  check('plant only', 'a task added at a plant asks why, and then is a task like any other', !bad.ok && ok.ok && V.tasks(k).length === t0 + 1 && !!mine && mine.plantLevel && mine.due != null && V.ownTasks(k).length === 1 && /this plant only/.test(V.activity({ plant: k, limit: 1 })[0].text));
  check('plant only', 'nothing more often than daily, no second one of the same name, and a work level never trims it', !V.saveOwnTask(k, { name: 'x', every: { n: 1, unit: 'hour' }, why: 'y' }).ok && !V.saveOwnTask(k, { name: 'check the totaliser against the bill', every: { n: 1, unit: 'week' }, why: 'y' }).ok && V.setWorkLevel(k, 1).ok && V.tasks(k).some((t) => t.id === ok.id) && V.setWorkLevel(k, 3).ok);
  const e1 = V.equipment(k)[0]; const ok2 = V.saveOwnTask(k, { name: 'Wipe the sight glass', eqId: e1.id, workType: 'routine', every: { n: 2, unit: 'week' }, why: 'It fogs here.' }); const t2 = V.tasks(k).find((t) => t.id === ok2.id);
  check('plant only', 'on a piece of equipment it is that equipment\'s own task, never merged into a shared one', ok2.ok && !!t2 && t2.kind === 'single' && t2.eqIds.length === 1 && t2.eqIds[0] === e1.id);
  check('plant only', 'it can be changed and removed', V.saveOwnTask(k, { id: ok.id, name: 'Check the totaliser', workType: 'work', every: { n: 2, unit: 'month' } }).ok && V.ownTasks(k).find((t) => t.id === ok.id).every.n === 2 && V.removeOwnTask(k, ok.id).ok && V.removeOwnTask(k, ok2.id).ok && V.tasks(k).length === t0 && V.ownTasks(k).length === 0);
  /* a calculated value */
  const pl = DY.ownPlaces(k).find((u) => u.sk === 'plant'); const sc = UA.scopeAny(k, pl.id, pl.sk); const num = sc.filter((s) => g.READINGS[s.name] && s.v != null && Number.isFinite(+s.v)); const a = num[0]; const b = num.find((s) => s.id !== a.id) || a;
  const n0 = DY.offers(k).length; const dv = DY.saveOwn(k, pl.id, { name: 'Client ratio', unit: '%', inputs: [{ reading: a.name, sensor: a.id }, { reading: b.name, sensor: b.id }], expr: 'A + B', why: 'Reported monthly.' }); const o = dv.ok ? DY.offer(k, dv.pid) : null;
  check('plant only', 'a formula written at a plant is worked out on its chosen sensors at once', dv.ok && !!o && o.mine && o.state === 'on' && o.value === Math.round((+a.v + +b.v) * 100) / 100 && DY.offers(k).length === n0 + 1, dv.error || (o && String(o.value)));
  check('plant only', 'a formula that cannot be read, or with no reason, is refused', !DY.saveOwn(k, pl.id, { name: 'Bad', inputs: [{ reading: a.name, sensor: a.id }], expr: 'A +', why: 'x' }).ok && !DY.saveOwn(k, pl.id, { name: 'No why', inputs: [{ reading: a.name, sensor: a.id }], expr: 'A' }).ok);
  /* an alert, watching the formula */
  const i0 = V.issues(k, {}).length; const al = UA.saveOwn(k, pl.id, { name: 'Client ratio is high', match: 'all', when: [{ calc: dv.def.id, dir: 'above', limit: -1e9 }], band: 'minor', hold: 5, starts: { kind: 'issue', flowId: null }, why: 'The client wants to know.' }); const ao = al.ok ? UA.offer(k, al.pid) : null;
  check('plant only', 'an alert written at a plant is applied at once and may watch that formula', al.ok && !!ao && ao.mine && !ao.own && ao.state === 'applied' && ao.now.fires && !UA.saveOwn(k, pl.id, { name: 'No why', when: [{ calc: dv.def.id, dir: 'above', limit: 1 }], band: 'minor', hold: 5 }).ok, al.error);
  const n = UA.run(k); const is = V.issues(k, {}).find((i) => i.uaPid === al.pid);
  check('plant only', 'at a Live plant it opens one issue when its condition holds', n === 1 && !!is && is.band === 'minor' && V.issues(k, {}).length === i0 + 1);
  check('plant only', 'the formula cannot be removed while the alert watches it, nor the alert while its issue is open', !DY.removeOwn(k, dv.pid).ok && !UA.removeOwn(k, al.pid).ok);
  const L = OW.list(k); check('plant only', 'one list holds what the plant added', L.alerts.length === 1 && L.values.length === 1 && L.tasks.length === 0);
  const lib1 = JSON.stringify(V.S.lib); check('plant only', 'the library is exactly as it was, and no other plant is offered any of it', (lib1 === lib0 || (console.log(Object.keys(V.S.lib).filter((q) => JSON.stringify(V.S.lib[q]) !== JSON.stringify(JSON.parse(lib0)[q]))), false)) && !UA.offers('digitalpaani').some((x) => x.mine) && !DY.offers('digitalpaani').some((x) => x.mine) && V.ownTasks('digitalpaani').length === 0);
  /* a plant being set up */
  const d = 'digitalpaani'; const dt = V.saveOwnTask(d, { name: 'Client walk-round', workType: 'routine', every: { n: 1, unit: 'week' }, why: 'Agreed at hand-over.' });
  check('plant only', 'at a plant being set up a task waits for go live', dt.ok && V.ownTasks(d).length === 1 && V.state(d) !== 'live' && V.tasks(d).find((t) => t.id === dt.id).due == null);
  V.reset(); }

/* every action that changes something is behind a permission */

/* 27 Nov: closing gaps */
V.reset(); { const UA = g.V7UPALERT; const C9 = g.CTL; const FA = g.V7FLOWAID;
  const fl = UA.offers('manesar').find((o) => o.alert.id === 'ua_pl_flood');
  check('gaps', 'the whole plant ships a flooding sensor alert: Major, marked Emergency, and it reads every flooding sensor the plant has', !!fl && fl.sk === 'plant' && fl.band === 'major' && fl.emergency === true && !fl.skipped && fl.conds[0].found.length >= 1 && fl.starts.kind === 'issue');
  const lrM = V.libraryReview('manesar'); const plantRow = lrM.find((r) => r.eqId === 'plant'); const pc = [].concat(...lrM.filter((r) => r.eqId !== 'plant').map((r) => r.proposals.filter((p) => p.pipeCal)));
  check('gaps', 'calibrating flow meters, pressure gauges and level sensors is not a round of the plant: it sits on the unit process that holds them', !plantRow.proposals.some((p) => /Calibration of flow meter/.test(p.name)) && pc.length >= 2 && pc.every((p) => p.workType === 'calibration' && p.forTags.length >= 1) && pc.some((p) => /Flow meter and pressure gauges$/.test(p.name) && p.forTags.some((t) => /PRESS|DP|PIN/.test(t))) && pc.some((p) => /Level sensors$/.test(p.name) && p.forTags.some((t) => /LVL/.test(t))));
  { const p0 = pc.find((p) => !p.decided); const r0 = p0 ? V.decide('manesar', p0.pid, 'accept') : { ok: false }; const p1 = p0 ? [].concat(...V.libraryReview('manesar').map((r) => r.proposals)).find((p) => p.pid === p0.pid) : null;
    check('gaps', 'such a calibration is accepted on its unit process like any other task', !!p0 && r0.ok && !!p1 && p1.decided === 'accepted'); }
  check('gaps', 'a manual test names the sensor that makes it unnecessary', V.manualTestSensor('Manual testing - BOD test - MBBR inlet and tube settler outlet') === 'BOD' && V.manualTestSensor('Manual testing - COD test - MBBR inlet and tube settler outlet') === 'COD' && V.manualTestSensor('Manual testing - SV-30 test (settled sludge volume)') === null && V.manualTestSensor('Manual testing - Oxygen Uptake Rate (OUR) test') === null);
  { const key = 'digitalpaani'; const row0 = V.libraryReview(key).find((r) => r.proposals.some((p) => /COD test/.test(p.name)));
    const n0 = row0 ? row0.proposals.filter((p) => p.workType === 'test').length : 0;
    if (row0) C9.withPlant(key, () => { const d = C9.D(); d.sensors.push({ ...d.sensors[0], id: 'tmp_cod', name: 'Online COD', tag: 'COD-TMP', kind: 'analytical', on: 'eq:' + row0.eqId, nextPhase: true }); }); V.touch();
    const row1 = row0 ? V.libraryReview(key).find((r) => r.eqId === row0.eqId) : null;
    check('gaps', 'a manual test is not offered where a sensor of the same purpose sits in the unit process, and the page can say which sensor', !!row1 && row1.proposals.filter((p) => p.workType === 'test').length === n0 - 1 && !row1.proposals.some((p) => /COD test/.test(p.name)) && row1.proposals.some((p) => /BOD test/.test(p.name)) && row1.covered.length === 1 && row1.covered[0].tag === 'COD-TMP');
    if (row0) C9.withPlant(key, () => { const d = C9.D(); const i = d.sensors.findIndex((x) => x.id === 'tmp_cod'); if (i >= 0) d.sensors.splice(i, 1); }); V.touch(); }
  { const o = UA.offers('digitalpaani').find((x) => !x.skipped && x.conds.some((c) => !c.calc && c.found.length > 2)); const i = o ? o.conds.findIndex((c) => !c.calc && c.found.length > 2) : -1; const c = o ? o.conds[i] : null;
    const two = c ? [c.found[0].id, c.found[2].id] : []; const r = o ? UA.pickSet('digitalpaani', o.pid, i, two) : { ok: false }; const o2 = o ? UA.offer('digitalpaani', o.pid) : null; const lib = o ? (o.alert.when[i].of === 'all' ? 'all' : 'any') : 'any';
    check('gaps', 'a plant ticks some of the sensors of a purpose: the alert reads those only, and keeps the library rule for any one or every one', !!o && c.choose && r.ok && o2.conds[i].use.length === 2 && o2.conds[i].use.join() === two.join() && !o2.conds[i].choose && o2.conds[i].of === lib && UA.pickSet('digitalpaani', o.pid, i, two, lib === 'all' ? 'any' : 'all').ok && UA.offer('digitalpaani', o.pid).conds[i].of !== lib);
    check('gaps', 'with its sensors ticked it can be applied, and unticking all asks again', !!o && (o2.choose || UA.decide('digitalpaani', o.pid, 'applied').ok) && UA.pickSet('digitalpaani', o.pid, i, []).none && UA.offer('digitalpaani', o.pid).conds[i].choose); }
  { const t = UA.saveAlert('mbbr', { name: 'DO stays low', match: 'all', when: [{ reading: 'Dissolved oxygen', dir: 'below', limit: 1.2 }], band: 'minor', hold: 10, starts: { kind: 'task', flowId: 'f_backwash' } });
    check('gaps', 'a condition-based task is an alert that raises a task: it needs a task flow, and it may carry the Emergency mark', t.ok && t.alert.starts.kind === 'task' && !UA.saveAlert('mbbr', { name: 'x1', when: [{ reading: 'Dissolved oxygen', dir: 'below', limit: 1 }], band: 'minor', starts: { kind: 'task' } }).ok && (() => { const x2 = UA.saveAlert('mbbr', { name: 'x2', when: [{ reading: 'Dissolved oxygen', dir: 'below', limit: 1 }], band: 'major', emergency: true, starts: { kind: 'task', flowId: 'f_backwash' } }); const ok = x2.ok && x2.alert.emergency === true; if (x2.ok) UA.removeAlert('mbbr', x2.alert.id); return ok; })()); }
  { const fd = C9.S.lib.flows.find((f) => f.kind === 'diagnostic' && f.steps.length > 2); const ft = C9.S.lib.flows.find((f) => f.kind !== 'diagnostic' && f.steps.length > 2);
    check('gaps', 'a flow is said in one line: questions and root causes for a diagnostic, steps for a task', !!FA && /question/.test(FA.describe(fd)) && /root cause/.test(FA.describe(fd)) && new RegExp('^' + ft.steps.length + ' steps').test(FA.describe(ft))); }
  { const src = fs.readFileSync(path.join(A, 'object7.js'), 'utf8'); const shown = ['plant7.js', 'object7.js', 'lib7.js', 'peek74.js', 'ui7.js', 'ingestui73.js', 'libadd78.js', 'runtime.js', 'upalert78.js', 'dyn78.js', 'guide79.js', 'aid79.js', 'core7.js', 'help73.js', 'shadow77.js', 'app.js', 'catalogue.js', 'flows.js', 'nodes73.js', 'work7.js', 'own79.js', 'cal78.js', 'crit78.js', 'sev78.js', 'uc711.js', 'ovx78.js', 'lang77.js', 'struct73.js', 'flows73.js'].map((f) => fs.readFileSync(path.join(A, f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    check('gaps', 'limits and times are changed in one sheet, and no screen says "next phase" any more', /data-time="\$\{f\}"/.test(src) && /Save limits and times/.test(src) && !/btn\('Change times'/.test(src) && !/next phase/i.test(shown.replace(/\/next phase\|[^/]*\//, ''))); }
}
V.reset();

/* QA 27 Nov: a unit-process type's own tasks reach the plant */
V.reset(); { const LA = g.V7LIBADD; const r = LA.addTask('tube_settling', { name: 'QA step task', workType: 'pm', every: { n: 1, unit: 'month' } });
  const lr = V.libraryReview('digitalpaani'); const rows = lr.filter((x) => x.proposals.some((p) => p.name === 'QA step task')); const p0 = rows[0] ? rows[0].proposals.find((p) => p.name === 'QA step task') : null;
  const names = lr.map((x) => x.proposals.map((p) => p.name)); const dup = names.some((ns) => new Set(ns).size !== ns.length);
  check('qa', 'a task added to a unit-process type is offered on each such unit process at a plant, once, and no line is listed twice', r.ok && rows.length >= 1 && rows.every((x) => /^TS-/.test(x.tag)) && !!p0 && !dup);
  check('qa', 'it is accepted like any other task', !!p0 && V.decide('digitalpaani', p0.pid, 'accept').ok && V.libraryReview('digitalpaani').find((x) => x.eqId === rows[0].eqId).proposals.find((p) => p.pid === p0.pid).decided === 'accepted'); }
V.reset();

/* 27 Nov: the unit-process library, enriched now that a sensor on a pipe takes part in its unit process */
V.reset(); { const UA = g.V7UPALERT; const DY = g.V7DYN; const R = g.READINGS; const flows = g.CTL.S.lib.flows; const procs = V.libTypes().filter((t) => t.library !== 'equipment').map((t) => t.code).concat(['@group', '@plant']);
  const all = [].concat(...procs.map((c) => UA.alerts(c).map((a) => ({ c, a })))); const bad = [];
  all.forEach(({ c, a }) => { const f = a.starts.flowId ? flows.find((x) => x.id === a.starts.flowId) : null;
    if (a.starts.kind !== 'issue' && !UA.flowFits(a.starts.kind, f)) bad.push(`${c}/${a.id}: no flow for its ${a.starts.kind}`);
    if (a.starts.kind === 'issue' && a.starts.flowId && !UA.flowFits('issue', f)) bad.push(`${c}/${a.id}: not a diagnostic`);
    if (a.band === 'emergency' && a.starts.kind !== 'issue') bad.push(`${c}/${a.id}: an Emergency that is not an issue`);
    a.when.forEach((w) => { if (w.calc) { if (!DY.defs(c).some((d) => d.id === w.calc)) bad.push(`${c}/${a.id}: no such calculated value`); return; } const r = R[w.reading]; if (!r) { bad.push(`${c}/${a.id}: no reading ${w.reading}`); return; } if (r.kind === 'meter') bad.push(`${c}/${a.id}: a counter`); if (r.kind !== 'status' && !(w.limit >= r.valid[0] && w.limit <= r.valid[1])) bad.push(`${c}/${a.id}: ${w.reading} ${w.limit} is outside its range`); }); });
  if (bad.length) console.log('   ' + bad.join('\n   '));
  const ids = procs.every((c) => new Set(UA.alerts(c).map((a) => a.id)).size === UA.alerts(c).length && new Set(UA.alerts(c).map((a) => a.name)).size === UA.alerts(c).length);
  const withAny = procs.filter((c) => UA.alerts(c).length).length; const onPipe = all.filter(({ a }) => a.when.some((w) => !w.calc && R[w.reading] && R[w.reading].where === 'connection')).length;
  const kinds = { issue: 0, task: 0, calibration: 0 }; all.forEach(({ a }) => { kinds[a.starts.kind]++; });
  check('enrich', 'every starter alert across readings is sound: its readings exist, its limits are in range, a task or calibration has a flow that fits, an Emergency opens an issue', bad.length === 0 && ids);
  check('enrich', 'the unit-process library is rich: most types carry alerts, most alerts read a sensor on a pipe, and all three outcomes are used', withAny >= 38 && all.length >= 85 && onPipe >= 60 && kinds.issue >= 40 && kinds.task >= 20 && kinds.calibration >= 5);
  const dOk = procs.every((c) => DY.defs(c).every((d) => !DY.compile(d.expr, d.inputs.length).error && d.inputs.every((q) => !!R[q.reading])));
  check('enrich', 'calculated values that need two sensors of one purpose are shipped and compile', dOk && DY.defs('mbbr').some((d) => d.inputs.length === 2 && d.inputs[0].reading === d.inputs[1].reading) && DY.defs('media_filtration').length === 1);
  const UL = g.V7UPLIB; check('enrich', 'each unit-process type names the sensors on pipes that take part in it, and every pipe purpose an alert reads is named on its type', !!UL && UL.pipes('equalization').some((x) => x.name === 'Flow') && UL.pipes('mbbr').some((x) => x.name === 'Line pressure') && all.every(({ c, a }) => c[0] === '@' || a.when.every((w) => w.calc || !R[w.reading] || R[w.reading].where !== 'connection' || UL.pipes(c).some((x) => x.name === w.reading))));
  const mo = UA.offers('manesar'); check('enrich', 'at a plant the new alerts are offered where the sensors are, and skipped with the missing reading named where they are not', mo.some((o) => /^ua_(noflow|dry|eq_block)/.test(o.alert.id)) && mo.filter((o) => o.skipped).every((o) => o.missing.length > 0) && mo.some((o) => !o.skipped && o.onPipe));
}
V.reset();

/* 27 Nov: the plant library: one generic set for every plant */
V.reset(); { const PL = g.V7PLANTLIB; const UA = g.V7UPALERT; const DY = g.V7DYN; const names = PL.tasks().map((r) => r.name);
  check('plant library', 'six tasks are generic: every kind of plant carries each of them, with a flow', names.length === 6 && Object.keys(g.PLANT_PROFILES).every((k) => names.every((n) => g.PLANT_PROFILES[k].rounds.some((r) => r.name === n))) && PL.tasks().every((r) => !!r.flow && g.CTL.S.lib.flows.some((f) => f.id === r.flow)));
  check('plant library', 'what only one kind of plant needs is listed apart, and the instrument calibration moved to unit processes is not in it', PL.extras().some((x) => x.type === 'WTP' && x.tasks.some((r) => /bacteriological/.test(r.name))) && PL.extras().every((x) => x.tasks.every((r) => !/Calibration of flow meter/.test(r.name) && !names.includes(r.name))));
  check('plant library', 'it ships alerts across the plant, calculated values and control-group alerts, the flooding sensor among them', UA.alerts('@plant').length >= 5 && UA.alerts('@plant').some((a) => a.id === 'ua_pl_flood') && DY.defs('@plant').length >= 2 && UA.alerts('@group').length >= 2);
  const ok = V.plants().every((p) => { const row = V.libraryReview(p.key).find((r) => r.eqId === 'plant'); return !!row && names.every((n) => row.proposals.some((x) => x.name === n)); });
  const wk = V.plants().find((p) => { const row = V.libraryReview(p.key).find((r) => r.eqId === 'plant'); return row.proposals.some((x) => !x.decided); }); const row = wk ? V.libraryReview(wk.key).find((r) => r.eqId === 'plant') : null; const p0 = row ? row.proposals.find((x) => !x.decided) : null;
  check('plant library', 'every plant is offered the generic tasks under the plant itself, and one is accepted like any other', ok && (!p0 || (V.decide(wk.key, p0.pid, 'accept').ok && V.libraryReview(wk.key).find((r) => r.eqId === 'plant').proposals.find((x) => x.pid === p0.pid).decided === 'accepted'))); }
V.reset();

/* 28 Nov: the two decisions, built. A sensor on a pipe takes limits directly; a task takes its flow's name */
V.reset(); { const UL = g.V7UPLIB; const N = g.V7NAMES; const UA = g.V7UPALERT; const C9 = g.CTL;
  const lt = V.libType('activated_sludge'); const lp = lt.readings.find((r) => r.name === 'Line pressure');
  check('pipe limits', 'a unit-process type lists its pipe sensors as readings, each with where it sits, and they carry limits', !!lp && lp.pipe && /air header/.test(lp.pipeNote) && lt.alerts.some((a) => a.reading === 'Line pressure' && a.bands.minor != null) && UL.isPipe('activated_sludge', 'Line pressure') && !UL.isPipe('activated_sludge', 'Dissolved oxygen'));
  const ss = V.sensors('manesar').filter((s) => s.onPipe);
  check('pipe limits', 'at a plant a sensor on a pipe is an ordinary reading: it takes limits, follows the library, and nothing is held back', ss.length >= 5 && ss.every((s) => !s.nextPhase && s.takesLimits) && ss.filter((s) => { const l = V.limitsOf('manesar', s.id, s.dirs[0]); return !!l && Object.values(l.bands).some((v) => v != null) && l.perBand.minor.chip !== 'next'; }).length >= 5);
  const all = [].concat(...V.libraryReview('manesar').map((r) => r.proposals)); const pp = all.find((p) => p.kind === 'alert' && !p.decided && !p.blockedBy && ss.some((x) => x.id === p.sensorId));
  check('pipe limits', 'its alert is offered like any other and goes On trial when accepted', !!pp && V.decide('manesar', pp.pid, 'accept').ok && V.alerts('manesar', { sensorId: pp.sensorId }).some((a) => ['trial', 'on'].includes(a.state)));
  const s1 = ss.find((s) => s.id !== (pp && pp.sensorId) && V.limitsOf('manesar', s.id, s.dirs[0]).bands.minor != null); const d1 = s1.dirs[0]; const b0 = V.limitsOf('manesar', s1.id, d1).bands; const mine = { ...b0, minor: Math.round(b0.minor * (d1 === 'above' ? 0.95 : 1.05) * 1000) / 1000 };
  const r0 = V.setLimits('manesar', s1.id, d1, mine); const r1 = V.setLimits('manesar', s1.id, d1, mine, { reason: 'tuned', note: 'the gauge sits after the bend' });
  check('pipe limits', 'a plant can keep its own limit on a pipe sensor, and is asked why', !r0.ok && !!r0.needsReason && r1.ok && V.limitsOf('manesar', s1.id, d1).bands.minor === mine.minor && V.limitsOf('manesar', s1.id, d1).perBand.minor.chip === 'changed');
  check('pipe limits', 'nothing at any plant is listed as waiting on a pipe', V.plants().every((p) => [].concat(...V.libraryReview(p.key).map((r) => r.proposals)).every((x) => !x.nextPhase && !/Reads a pipe/.test(x.blockedBy || ''))));
  check('pipe limits', 'a condition across readings on an equipment type still reads only what sits on the equipment', !UA.saveAlert('BLW_TWL', { name: 'x9', when: [{ reading: 'Line pressure', dir: 'above', limit: 1 }], band: 'minor', starts: { kind: 'issue' } }).ok);
  const flowName = (id) => (C9.S.lib.flows.find((f) => f.id === id) || {}).name;
  check('names', 'every library task that has a flow carries that flow\'s name', N.check().length === 0 && C9.S.lib.standardSets.every((t) => t.schedules.every((s) => !s.flow || flowName(s.flow) === s.name)));
  check('names', '64 tasks took their flow\'s name, and 25 that shared a flow got one of their own, named after them', N.renamed.length === 64 && N.split.length === 25 && N.split.every((x) => flowName(x.flow) === x.task) && N.renamed.every((r) => r.from !== r.to));
  const bl = V.libraryReview('manesar').find((r) => r.tag === 'BL-1');
  check('names', 'a plant that already had the task keeps it, under the new name', bl.proposals.some((p) => p.name === 'Blower bearing and belt service' && p.decided === 'accepted') && !bl.proposals.some((p) => p.name === 'Bearing service') && !V.libType('BLW_TWL').schedules.some((s) => s.name === 'Bearing service'));
}
/* 27 Nov: six stages only, and everything about sludge under sludge handling */
V.reset(); { const N6 = g.V7NODES; const want = ['Preliminary', 'Primary', 'Secondary/Biological', 'Tertiary', 'Utility', 'Sludge handling']; const by = (k) => N6.UP.filter((p) => p.group === k).map((p) => p.stored);
  check('stages', 'the unit-process library has six stages, in the order a plant runs', N6.GROUPS.map((x) => x.label).join('|') === want.join('|') && N6.UP.length === 52 && N6.UP.every((p) => N6.GROUPS.some((x) => x.key === p.group) && want.includes(p.groupLabel)));
  check('stages', 'everything about sludge is under sludge handling; the two activated sludge processes stay the biological steps they are', N6.UP.filter((p) => /sludge|thicken|dewater|drying|digestion/i.test(p.name) && !/activated sludge/i.test(p.name)).every((p) => p.group === 'sludge') && by('sludge').length === 15 && by('sludge').includes('sludge_holding') && N6.upByKey.activated_sludge.group === 'secondary' && N6.upByKey.cass.group === 'secondary');
  check('stages', 'a holding tank takes the stage of the step it serves', ['collection', 'equalization'].every((k) => N6.upByKey[k].group === 'preliminary') && ['filter_feed', 'filtered_water', 'treated_water', 'brine_concentration'].every((k) => N6.upByKey[k].group === 'tertiary') && N6.upByKey.recirculation_holding.group === 'secondary' && by('utility').join() === 'cooling,unspecified' && by('preliminary').length === 8 && by('primary').length === 4 && by('secondary').length === 10 && by('tertiary').length === 13);
  const fl = N6.upByKey.flocculation; const lt = V.libTypes().find((t) => t.code === 'flocculation');
  check('stages', 'a type that can sit in two stages is listed under both: flocculation is primary and tertiary, and no other type is doubled', fl.groups.join() === 'primary,tertiary' && fl.stagesLabel === 'Primary and Tertiary' && lt.families.join() === 'Primary,Tertiary' && lt.family === 'Primary and Tertiary' && N6.UP.filter((p) => p.groups.length > 1).length === 1 && g.V7_UP_TYPES.find((t) => t.id === 'flocculation').stages.length === 2);
  { const eq = V.equipment('manesar').find((e) => !V.structure('manesar').ups.some((u) => u.id === e.id) && !/pump|blower|valve/i.test(e.typeName || '')); const a1 = eq ? V.addUnitProcess('manesar', { eqId: eq.id, typeId: 'flocculation', reason: 'test' }) : { ok: false }; const u0 = eq ? V.structure('manesar').ups.find((u) => u.id === eq.id) : null; const s0 = u0 && u0.stage;
    const r1 = eq ? V.setUnitProcess('manesar', eq.id, { stage: 'tertiary', reason: 'it polishes after the membranes' }) : { ok: false }; const u1 = eq ? V.structure('manesar').ups.find((u) => u.id === eq.id) : null; const r2 = eq ? V.setUnitProcess('manesar', eq.id, { stage: 'sludge', reason: 'x' }) : {};
    check('stages', 'at a plant such a unit process starts under the first stage, and a person can place it under the other, and under no third', !!eq && a1.ok && s0 === 'primary' && r1.ok && u1.stage === 'tertiary' && u1.stageLabel === 'Tertiary' && !!r2.nothing && V.structure('manesar').ups.find((u) => u.id === eq.id).stage === 'tertiary'); }
  const fams = [...new Set([].concat(...V.libTypes().filter((t) => g.V7NODES.upByKey[t.code]).map((t) => t.families || [t.family])))];
  check('stages', 'the library lists its unit-process types under those six headings and no other, and a plant\'s unit processes carry them', fams.length === 6 && fams.every((f) => want.includes(f)) && g.V7_STAGES.filter((x) => x.key).length === 6 && Object.values(g.V7_STRUCTURE).every((st) => st.ups.every((u) => !u.stage || want.includes(u.stageLabel))));
}
/* 27 Nov: what a plant adds at a unit process is listed once, also where the unit process carries its tank's id */
V.reset(); { const UA9 = g.V7UPALERT; const DY9 = g.V7DYN; const up = V.structure('vedanta').ups.find((u) => u.tag === 'EQ-1'); const places = UA9.ownPlaces('vedanta');
  check('own', 'a place is offered once to put an alert of the plant\'s own, though its tank is also a piece of equipment', UA9.isTwin('vedanta', up.id) && places.filter((x) => x.id === up.id).length === 1 && DY9.ownPlaces('vedanta').filter((x) => x.id === up.id).length === 1);
  const amp = UA9.scopeAny('vedanta', up.id).filter((q) => q.name === 'Motor current'); const r = UA9.saveOwn('vedanta', up.id, { name: 'Both sump pumps drawing high current', when: [{ reading: 'Motor current', dir: 'above', limit: 30, of: 'all', use: amp.slice(0, 2).map((q) => q.id) }], band: 'major', hold: 10, starts: { kind: 'issue' }, why: 'the rising main chokes here' });
  check('own', 'one alert added there is one alert, applied, and it reads only the sensors ticked', amp.length >= 2 && r.ok && UA9.offers('vedanta').filter((o) => o.pid === r.pid).length === 1 && UA9.offer('vedanta', r.pid).state === 'applied' && UA9.offer('vedanta', r.pid).conds[0].use.length === 2 && !UA9.saveOwn('vedanta', up.id, { name: 'No reason given', when: [{ reading: 'Motor current', dir: 'above', limit: 30 }], band: 'minor', hold: 5, starts: { kind: 'issue' } }).ok);
}
/* 27 Nov: limits and times from the first save; an ON/OFF tag takes an alert for the state that fires it, not limits */
V.reset(); { const nm = V.libNewAlertName('Outlet turbidity', 'above'); const fr = { reading: 'Outlet turbidity', dir: 'above' };
  const t0 = V.editLib('CLARIFIER', { alert: nm, hold: 15, clear: 20, fresh: fr }); const l1 = V.editLib('CLARIFIER', { reading: 'Outlet turbidity', dir: 'above', bands: { minor: 20 } }); const t1 = V.editLib('CLARIFIER', { alert: nm, hold: 15, clear: 20, fresh: fr });
  const said = V.libDraft('CLARIFIER').diffs.map((d) => d.text).join(' | '); const p1 = V.publish('CLARIFIER', { note: 'first limits on the outlet turbidity' }); const a1 = V.libType('CLARIFIER').alerts.find((a) => a.reading === 'Outlet turbidity');
  check('times', 'a reading\'s first limits and its times are saved together: the times wait in the draft, and the alert starts with them', !t0.ok && /Set a limit first/.test(t0.error) && l1.ok && t1.ok && /must hold for 15 min/.test(said) && !/null/.test(said) && p1.ok && !!a1 && a1.name === 'Outlet turbidity high' && a1.bands.minor === 20 && a1.hold === 15 && a1.clear === 20);
  const off = V.libNewAlertName('Run status', 'below'); const b1 = V.editLib('CLARIFIER', { reading: 'Run status', dir: 'below', bands: { minor: 0 } }); const dd = V.libType('CLARIFIER').readings.find((r) => r.name === 'Run status').dirs.map((d) => d.dir);
  const b2 = V.editLib('CLARIFIER', { alert: off, hold: 30, fresh: { reading: 'Run status', dir: 'below' } }); const p2 = V.publish('CLARIFIER', { note: 'the scraper must not stand still' }); const a2 = V.libType('CLARIFIER').alerts.find((a) => a.reading === 'Run status');
  check('times', 'an ON/OFF tag takes no limits: it takes an alert for the state that fires it, here OFF for 30 minutes', off === 'Run status OFF' && V.libNewAlertName('Run status', 'above') === 'Run status ON' && b1.ok && dd.includes('below') && b2.ok && p2.ok && !!a2 && a2.name === 'Run status OFF' && a2.dir === 'below' && a2.bands.minor === 0 && a2.hold === 30 && a2.clear === 10);
  const l3 = V.editLib('CLARIFIER', { reading: 'Outlet turbidity', dir: 'below', bands: { minor: 1 } }); const t3 = V.editLib('CLARIFIER', { alert: V.libNewAlertName('Outlet turbidity', 'below'), hold: 9, fresh: { reading: 'Outlet turbidity', dir: 'below' } }); const l4 = V.editLib('CLARIFIER', { reading: 'Outlet turbidity', dir: 'below', bands: {} });
  check('times', 'taking the first limits back out of the draft takes their times with them', l3.ok && t3.ok && l4.ok && !V.libDraft('CLARIFIER'));
}
/* ── 18 Dec: limits on a calculated value, and what opens the phone's home page by role ── */
V.reset(); { const DY = g.V7DYN; const k = 'manesar'; g.V7UPALERT.offers(k); DY.offers(k); DY.offers('vedanta'); const lib0 = JSON.stringify(V.S.lib); const o = DY.offers(k).find((x) => x.def.id === 'dy_spare'); const pid = o.pid; const flows = g.CTL.S.lib.flows; const taskFlow = flows.find((f) => f.kind !== 'diagnostic' && f.use !== 'fix'); const diag = flows.find((f) => f.kind === 'diagnostic');
  check('calc limits', 'a library value comes to the plant with its limits, on a low side or a high side or both', !!o && o.limSrc === 'lib' && o.lim.below.minor === 15 && Object.keys(o.lim.above).length === 0 && o.lim.hold === 10 && DY.offers(k).some((x) => x.def.id === 'dy_mf_drop' && x.lim.above.minor === 0.8 && x.lim.work['above:minor'] === 'f_backwash'), DY.limText(o.lim, '%'));
  check('calc limits', 'the furthest line the value is past is the one that counts; inside its lines nothing is', o.hit === null && DY.hitOf(o.lim, 20).band === 'caution' && DY.hitOf(o.lim, 9).band === 'minor' && DY.hitOf(o.lim, 2).band === 'major' && DY.hitOf(o.lim, 2).dir === 'below' && DY.hitOf(o.lim, 60) === null);
  const bad1 = DY.setLimits(k, pid, { below: { caution: 10, minor: 20 } }); const bad2 = DY.setLimits(k, pid, { below: { minor: 50 }, above: { minor: 40 } }); const bad3 = DY.setLimits(k, pid, { above: { minor: 80 }, work: { 'above:minor': diag.id } });
  check('calc limits', 'each line goes further out than the one before, the two sides do not cross, and a task is a task flow', !bad1.ok && /further out/.test(bad1.error) && !bad2.ok && /low side must end below/.test(bad2.error) && !bad3.ok && /task flows/.test(bad3.error));
  const ok = DY.setLimits(k, pid, { below: { minor: 60, major: 40 }, above: { caution: 90 }, hold: 20, work: { 'below:minor': taskFlow.id }, flow: diag.id }); const o2 = DY.offer(k, pid);
  check('calc limits', 'a plant sets its own limits: the library is not changed, and no other plant sees them', ok.ok && o2.limSrc === 'own' && o2.lim.below.minor === 60 && o2.lim.hold === 20 && o2.limLib.below.minor === 15 && JSON.stringify(V.S.lib) === lib0 && DY.offers('vedanta').every((x) => x.limSrc !== 'own'));
  const st1 = DY.startsOf(o2.def, o2.lim, 'below', 'minor'); const st2 = DY.startsOf(o2.def, o2.lim, 'below', 'major'); const st3 = DY.startsOf(o2.def, o2.lim, 'above', 'caution');
  check('calc limits', 'a line opens an issue named after the value and its side, or raises a task instead', o2.hit && o2.hit.band === 'minor' && st1.kind === 'task' && st1.name === taskFlow.name && st2.kind === 'issue' && st2.name === 'Spare room in the tank low' && st2.flowId === diag.id && st3.name === 'Spare room in the tank high');
  const none = DY.setLimits(k, pid, {}); const o3 = DY.offer(k, pid); const back = DY.limitsBack(k, pid); const o4 = DY.offer(k, pid);
  check('calc limits', 'a plant can take the lines off, and go back to the library values', none.ok && o3.lim === null && o3.limSrc === 'own' && back.ok && back.changed && o4.limSrc === 'lib' && o4.lim.below.minor === 15 && !DY.limitsBack(k, pid).changed);
  const mine = DY.saveOwn(k, '@plant', { name: 'Blower load', unit: 'A', inputs: [{ reading: DY.offers(k)[0].inputs[0].reading, sensor: DY.offers(k)[0].inputs[0].pick }], expr: 'A * 2', why: 'Asked for by the client' });
  const own = mine.ok ? DY.offer(k, mine.pid) : null; const setOwn = own ? DY.setLimits(k, mine.pid, { above: { minor: 1, major: 5 } }) : { ok: false };
  check('calc limits', 'a value written at one plant takes limits the same way; the library has none for it', !!own && own.limSrc === null && own.limLib === null && setOwn.ok && DY.offer(k, mine.pid).limSrc === 'own' && JSON.stringify(V.S.lib) === lib0, mine.ok ? '' : mine.error);
  const ls = DY.saveLimits('equalization', 'dy_spare', { below: { minor: 12 }, hold: 5 }); const lsBad = DY.saveLimits('equalization', 'nope', { below: { minor: 12 } }); const edited = DY.saveDef('equalization', { ...DY.defs('equalization').find((d) => d.id === 'dy_spare'), name: 'Spare room' });
  check('calc limits', 'the library sets the limits plants start from, and editing the value keeps them', ls.ok && !lsBad.ok && DY.offer(k, pid).lim.below.minor === 12 && DY.offer(k, pid).lim.hold === 5 && edited.ok && DY.defs('equalization').find((d) => d.id === 'dy_spare').lim.below.minor === 12);
  const acts = V.activity({ plant: k }).map((a) => a.text).join(' | '); check('calc limits', 'each change is written to Activity', /limits on "Spare room in the tank" set here/.test(acts) && /follow the library again/.test(acts)); }
V.reset(); { const H = g.V7HOME; const DY = g.V7DYN; const k = 'manesar'; g.V7UPALERT.offers(k); DY.offers(k); H.options('vedanta'); const lib0 = JSON.stringify(V.S.lib); const opts = H.options(k); const r1 = opts.find((o) => o.k === 'r' && o.state !== 'none'); const r2 = opts.filter((o) => o.k === 'r')[3]; const c1 = opts.find((o) => o.k === 'c');
  check('home page', 'every sensor and every calculated value that can be worked out here can be picked', opts.filter((o) => o.k === 'r').length === V.sensors(k).filter((s) => !String(s.id).startsWith('m:')).length && !!c1 && opts.filter((o) => o.k === 'c').length === DY.offers(k).filter((o) => !o.missing.length && !o.choose).length, `${opts.length} values`);
  check('home page', 'nothing is shown to a role until something is picked for it', H.ROLES.map((r) => r.id).join() === 'op,lead,senior' && H.ROLES.every((r) => H.view(k, r.id).length === 0));
  const a1 = H.add(k, 'op', 'r', r1.id); const a2 = H.add(k, 'op', 'c', c1.id); const a3 = H.add(k, 'op', 'r', r2.id); const dup = H.add(k, 'op', 'r', r1.id); const no = H.add(k, 'op', 'r', 'nope'); const v = H.view(k, 'op');
  check('home page', 'a pick shows its value now and whether it is inside its limits, in the order chosen', a1.ok && a2.ok && a3.ok && !dup.ok && !no.ok && v.map((o) => o.id).join() === [r1.id, c1.id, r2.id].join() && v[0].value != null && ['ok', 'caution', 'minor', 'major', 'emergency'].includes(v[0].state) && v[1].kind === 'calc' && H.view(k, 'lead').length === 0, v.map((o) => `${o.name} ${o.value} ${o.state}`).join(' · '));
  H.up(k, 'op', 'r', r2.id); const moved = H.view(k, 'op').map((o) => o.id).join() === [r1.id, r2.id, c1.id].join(); const cp = H.copy(k, 'op', 'lead'); const rm = H.remove(k, 'lead', 'c', c1.id);
  check('home page', 'the order can be changed, a role can start from another role\'s picks, and each role then keeps its own', moved && cp.ok && rm.ok && H.view(k, 'lead').length === 2 && H.view(k, 'op').length === 3 && !H.copy(k, 'senior', 'op').ok);
  opts.filter((o) => o.k === 'r').slice(4, 12).forEach((o) => H.add(k, 'senior', 'r', o.id)); check('home page', 'six is the most for one role', H.view(k, 'senior').length === H.MAX && H.MAX === 6 && /most for one role/.test(H.add(k, 'senior', 'r', opts.filter((o) => o.k === 'r')[13].id).error || ''));
  check('home page', 'the choice is the plant\'s: the library is not changed, other plants have none, and it is written to Activity', JSON.stringify(V.S.lib) === lib0 && H.view('vedanta', 'op').length === 0 && /Home page of the phone, Operator: added/.test(V.activity({ plant: k }).map((a) => a.text).join(' | '))); }
V.reset();

/* ── v7/11 ─────────────────────────────────────────────────────────────────────────────────────────────────── */
/* three lines, and Emergency as a mark */
V.reset(); {
  const all = V.libTypes().map((t) => V.libType(t.code)); const alerts = [].concat(...all.map((t) => t.alerts.map((a) => ({ t, a }))));
  check('three lines', 'no library alert carries a fourth line; an alert has one, two or all three of Caution, Minor and Major', alerts.length > 150 && alerts.every(({ a }) => a.bands.emergency == null && ['caution', 'minor', 'major'].some((b) => a.bands[b] != null)) && [1, 2, 3].every((n) => alerts.some(({ a }) => ['caution', 'minor', 'major'].filter((b) => a.bands[b] != null).length === n)));
  const marked = alerts.filter(({ a }) => a.emergency);
  check('three lines', 'an alert whose only line was Emergency keeps it as Major and is marked; one that had other lines lost the value and is listed', marked.length >= 10 && marked.every(({ a }) => a.bands.major != null) && ['Blower tripped', 'Sump flooding', 'Chlorine leak', 'Aerator tripped'].every((n) => marked.some(({ a }) => a.name === n)) && g.V7SEV3.dropped.length >= 5 && g.V7SEV3.dropped.every((d) => /DO/.test(d.where) && d.value === 0.5) && !alerts.some(({ a }) => a.name === 'DO low' && a.emergency));
  const trip = V.alerts('manesar').find((a) => /Blower tripped/.test(a.name)); const tm = V.replay('manesar', trip.id, { days: 1 }).terms;
  check('three lines', 'the engine reads a marked Major line as its deepest band, so it starts on the first reading; the screens still see three lines', trip.emergency === true && trip.bands.major === 1 && trip.bands.emergency == null && tm.bands.emergency === 1 && tm.bands.major == null && trip.hold.value === 0);
  const lvl = V.sensors('manesar').find((x) => x.name === 'Level'); const a0 = V.alerts('manesar').find((a) => !a.emergency && a.bands.major != null); const m0 = V.markOf('manesar', a0.sensorId, a0.dir);
  const r1 = V.setMark('manesar', a0.sensorId, a0.dir, true, { reason: 'It reaches the road' }); const m1 = V.markOf('manesar', a0.sensorId, a0.dir); const al = V.alert('manesar', a0.id);
  check('three lines', 'a plant marks one of its own alerts, and it is the plant\'s own until it goes back to the library', !m0.on && !m0.lib && m0.can && r1.ok && m1.on && m1.own && al.emergency === true && V.replay('manesar', a0.id, { days: 1 }).terms.bands.emergency === a0.bands.major && V.setMark('manesar', a0.sensorId, a0.dir, null).ok && !V.markOf('manesar', a0.sensorId, a0.dir).own && !V.markOf('manesar', a0.sensorId, a0.dir).on, a0.name);
  const lib0 = V.libLimits('Blower, twin lobe', 'Motor current', 'above').emergency; const bad1 = V.setLibMark('BLW_TWL', 'Motor current', 'above', true);
  check('three lines', 'the mark applies at the Major line: an alert with no Major line cannot be marked, in the library or at a plant', lib0 === false && !bad1.ok && /Major line/.test(bad1.error) && V.setLibMark('OS_TANK_EQT', 'Level', 'above', true).ok && V.libLimits('Open surface tank, equalization tank', 'Level', 'above').emergency === true && V.libType('OS_TANK_EQT').alerts.find((a) => a.name === 'Level high').emergency === true);
  const eqt = V.equipment('manesar').find((e) => e.code === 'OS_TANK_EQT'); const s2 = eqt ? V.sensors('manesar').find((x) => x.eqId === eqt.id && x.name === 'Level') : null;
  check('three lines', 'a plant that follows the library has the mark too', !!s2 && V.markOf('manesar', s2.id, 'above').on && V.markOf('manesar', s2.id, 'above').lib && !V.markOf('manesar', s2.id, 'above').own);
  check('three lines', 'a fourth line is not taken when limits are saved', V.setLimits('manesar', lvl.id, 'above', { caution: 85, major: 95, emergency: 99 }, { reason: 'tuned', note: 'test' }).ok !== undefined && V.limitsOf('manesar', lvl.id, 'above').bands.emergency == null);
  const UA9 = g.V7UPALERT; const fl = UA9.alerts('@plant').find((a) => a.id === 'ua_pl_flood'); const DY9 = g.V7DYN;
  check('three lines', 'alerts across readings and calculated values follow: severity is one of three, and the mark is separate', fl.band === 'major' && fl.emergency === true && [].concat(...V.libTypes().map((t) => UA9.alerts(t.code))).every((a) => ['caution', 'minor', 'major'].includes(a.band)) && DY9.BANDS.join() === 'caution,minor,major' && DY9.normLim({ below: { major: 5 }, em: { below: true } }).em.below === true && !DY9.normLim({ below: { minor: 5 }, em: { below: true } }).em.below && DY9.hitOf(DY9.normLim({ below: { major: 5 }, em: { below: true } }), 2).emergency === true);
}
/* the new code list */
V.reset(); {
  const N9 = g.V7NODES; const lt = V.libTypes(); const eq = lt.filter((t) => t.library === 'equipment'); const heads = [...new Set(eq.map((t) => t.family))];
  check('codes', 'the equipment library is the list: 93 codes under 11 headings, and none of the earlier types', eq.length === 93 && heads.length === 11 && heads.join('|') === N9.HEADINGS.join('|') && ['PMP', 'BLW', 'VALVE_2', 'OS_TANK', 'MBBR', 'TANK', 'SOFTNER', 'STATIC_MIXER'].every((c) => V.libType(c) === null) && ['PMP_CEN', 'SUB_PMP_VTB', 'BLW_TRB', 'VALVE_3_SOL', 'OS_TANK_FIRE', 'TANK_BRN', 'SURFACE_AERATOR_FLT_BLW', 'MIXER_STATIC', 'AIR_COMPRESSOR'].every((c) => V.libType(c) && V.libType(c).library === 'equipment'));
  const names = (c) => V.libType(c).schedules.map((x) => x.name).join('|'); const rd = (c) => V.libType(c).readings.map((x) => x.name);
  check('codes', 'a sub-type starts from the earlier type and says what differs: a turbo blower has no belt or oiling tasks, an air-operated pump no motor current, a hand valve sends nothing', /belt/i.test(names('BLW_TWL')) && !/belt|Oiling|greasing/i.test(names('BLW_TRB')) && /Turbo blower inlet filter/.test(names('BLW_TRB')) && rd('PMP_CEN').includes('Motor current') && !rd('PMP_DIA').includes('Motor current') && !V.libType('PMP_DIA').alerts.some((a) => a.reading === 'Motor current') && rd('VALVE_2_MOT').includes('Valve position') && !rd('VALVE_2_HND').includes('Valve position') && N9.about('BLW_TRB').startsFrom === 'Blower' && /Oil-free/.test(N9.about('BLW_TRB').differs));
  check('codes', 'a tank takes its readings and alerts from what it holds and its cleaning from how it is built', V.libType('OS_TANK_TWT').alerts.map((a) => a.name).join() === V.libType('CP_TANK_TWT').alerts.map((a) => a.name).join() && /Open tank cleaning/.test(names('OS_TANK_TWT')) && /^Tank cleaning|\|Tank cleaning/.test(names('CP_TANK_TWT')) && V.libType('OS_TANK_FIRE').alerts.some((a) => a.name === 'Fire water running low' && a.dir === 'below') && N9.about('OS_TANK_FIRE').newHere === true);
  check('codes', 'a unit process lists every code that draws it and the earlier codes read to it', N9.upByKey.collection.detect.join() === 'OS_TANK_CT,CP_TANK_CT,OP_TANK_CT,TANK_CT' && N9.upByKey.collection.name === 'Collection tank' && N9.upByKey.media_filtration.detect.join() === 'MF' && N9.upByKey.media_filtration.existing.join() === 'ACF_MGF' && N9.upByKey.mbbr.eq === null && N9.upByKey.clarification.eq === 'CLARIFIER' && !N9.upByKey.membrane_filtration && V.libType('membrane_filtration') === null);
  check('codes', 'flows, root causes and problems written for an earlier type follow the types that replace it', g.CTL.S.lib.flows.find((f) => f.id === 'f_pump_pm').forTypes.includes('Pump, centrifugal') && !g.CTL.S.lib.flows.find((f) => f.id === 'f_pump_pm').forTypes.includes('Pump') && g.CTL.S.lib.causes.find((c) => c.id === 'c_pump_seal').types.includes('Submersible pump, cutter') && V.libType('BLW_SCR').issues.length === V.libType('BLW_TWL').issues.length && V.libType('BLW_TWL').issues.length >= 1);
  check('codes', 'every piece of equipment at the four plants is on the list, and where a sub-type was assumed it says so', V.plants().every((p) => V.equipment(p.key).every((e) => !e.notInDb && V.libType(e.code))) && V.equipment('digitalpaani').filter((e) => e.subtype && e.subtype.sure === false).length > 20 && V.equipment('digitalpaani').some((e) => e.typeName === 'Pump, centrifugal' && e.subtype && /form says/.test(e.subtype.why || '')));
  { const S = g.V7NODES.successor; const b = S('BLW'); const t = S('T_SETTLER'); check('codes', 'a link to an earlier code opens the type it now reads to, and says when the kind was taken as the commonest', !!b && b.code === 'BLW_TWL' && b.sure === false && !!t && t.code === 'tube_settling' && t.sure === true && S('BLW_TWL') === null && S('NOPE') === null && !!V.libType(b.code) && !!V.libType(t.code)); }
}
/* the User Center */
V.reset(); {
  const UC = g.V7UC; const SV9 = g.V7SEV;
  check('user center', 'four classes, the five roles of the table and four moments; Caution has no clock', UC.CLASSES.join() === 'caution,minor,major,emergency' && UC.ROLES.map((r) => r.name).join() === 'Operator,Lead,Senior Lead,Site Admin,Client viewer' && UC.STEPS.join() === 'now,start,fix,twice' && UC.CH.join() === 'whatsapp,sms,call,alarm,app,email' && UC.told('caution', 'start').length === 0 && !UC.set('caution', 'lead', 'start', 'call').ok);
  /* 28 Dec: the notification table, cell for cell. Each cell: Opens / not started (1 h for an emergency) / Overdue / 2× overdue */
  { const T = (cls) => UC.ROLES.map((r) => UC.STEPS.map((st) => UC.cellText(UC.rule(cls)[r.id][st], true)).join(' | ')).join('\n'); const LOUD = 'WA + SMS, call, alarm';
    check('user center', 'the starting set is the table of 28 Dec for an emergency and for a caution', T('emergency') === [`${LOUD} | None | WA | None`, `${LOUD} | WA | WA | None`, `${LOUD} | WA | None | WA`, 'None | None | email | None', 'WA | None | None | None'].join('\n') && T('caution') === ['app, email | None | None | None', 'app, email | None | None | None', 'None | None | None | None', 'None | None | None | None', 'None | None | None | None'].join('\n'));
    check('user center', 'and for a Major and a Minor, with the one change: the Senior Lead is told when it opens', T('major') === ['WA, alarm | None | None | None', 'WA, alarm | WA | None | WA', 'WA | None | WA | WA', 'None | None | email | None', 'None | None | email | None'].join('\n') && T('minor') === ['WA | None | None | None', 'app, email | WA | None | WA', 'app, email | None | WA | WA', 'None | None | email | None', 'None | None | email | None'].join('\n')
      && UC.told('major', 'now').some((t) => t.role === 'senior') && UC.told('minor', 'now').some((t) => t.role === 'senior') && !UC.told('caution', 'now').some((t) => t.role === 'senior')); }
  check('user center', 'it reads as sentences: roles told the same ways are said together, and nothing repeats', UC.who('major').now === 'The Operator and the Lead are told on WhatsApp, with a full-screen alarm, and the Senior Lead is told on WhatsApp' && /^The Operator, the Lead and the Senior Lead are told on WhatsApp, by SMS and by a phone call, with a full-screen alarm, and the Client viewer is told on WhatsApp, and the plant hooter sounds$/.test(UC.who('emergency').now) && UC.who('minor').start === 'the Lead is told on WhatsApp' && UC.who('major').fix === 'the Senior Lead is told on WhatsApp, and the Site Admin and the Client viewer get an email' && UC.who('major').twice === 'the Lead and the Senior Lead are told on WhatsApp' && UC.who('major').repeat === undefined && /told in the app and by email, and the emails come as one list each morning/.test(UC.who('caution').now));
  const t0 = V.tellList('manesar', 'major', false, 0).map((x) => x.who + ':' + x.how); const te = V.tellList('manesar', 'emergency', false, 0).map((x) => x.who + ':' + x.how);
  check('user center', 'the engine tells each person every way their role is told: WhatsApp, SMS, a call and the alarm for an emergency', t0.includes('Sunny Verma:WhatsApp') && !t0.includes('Sunny Verma:full-screen alarm') && t0.some((x) => /:full-screen alarm$/.test(x)) && ['WhatsApp', 'SMS', 'phone call', 'full-screen alarm'].every((h) => te.includes('Sunny Verma:' + h)) && te.includes('Plant hooter:hooter') && new Set(te).size === te.length && /^Called .*\. Told .* by WhatsApp; .* by SMS; the alarm for .*; the plant hooter$/.test(V.toldText({ told: V.tellList('manesar', 'emergency', false, 0), band: 'emergency' })));
  const r = UC.set('major', 'senior', 'now', ['sms', 'whatsapp']); const t1 = V.tellList('manesar', 'major', false, 0).map((x) => x.who + ':' + x.how);
  check('user center', 'a change reaches the engine\'s list of people told, the timeline\'s words and the count of what changed', r.ok && UC.rule('major').senior.now === 'whatsapp+sms' && t1.includes('Sunny Verma:SMS') && t1.includes('Sunny Verma:WhatsApp') && /Senior Lead is told on WhatsApp and by SMS/.test(SV9.WHO.major.now) && UC.changed('major') && !UC.changed('minor') && !UC.set('major', 'senior', 'now', 'pager').ok && !UC.set('major', 'nonop', 'now', 'app').ok && !UC.set('major', 'senior', 'repeat', 'app').ok);
  check('user center', 'a role can be left out, the hooter turned on, and the class put back', UC.set('major', 'operator', 'now', 'none').ok && !UC.told('major', 'now').some((t) => t.role === 'operator') && UC.set('major', 'lead', 'now', []).ok && UC.rule('major').lead.now === 'none' && UC.setFlag('major', 'hooter', true).ok && /hooter/.test(UC.who('major').now) && !UC.setFlag('major', 'alarm', false).ok && UC.reset('major').ok && !UC.changed('major') && UC.who('major').now === 'The Operator and the Lead are told on WhatsApp, with a full-screen alarm, and the Senior Lead is told on WhatsApp');
  check('user center', 'a rule kept by the build before, for a role or a moment the table does not have, is left out', (() => { V.S.uc = { rules: { major: { nonop: { now: 'call' }, senior: { repeat: 'call' } } }, flags: { major: { alarm: false } } }; const ok = !UC.changed('major') && UC.rule('major').senior.repeat === undefined && UC.rule('major').senior.now === 'whatsapp'; V.S.uc = {}; return ok; })());
  check('user center', 'the two times are the severity timeline, set from the same page', SV9.setLib('major', { start: 4, fix: 12 }).ok && SV9.lib('major').start === 4 && /Start within 4 h/.test(String(V.sevClock('major'))) && SV9.setLib('major', { start: 8, fix: 24 }).ok);
}
/* root causes */
V.reset(); {
  const RC = g.V7CAUSES; const rs = RC.rows(); const fix = g.CTL.S.lib.flows.find((f) => f.use === 'fix' && f.status !== 'draft');
  check('root causes', 'every root cause of the library is listed with where it is reached from and the fix it starts', rs.length === g.CTL.S.lib.causes.length && rs.length > 200 && rs.filter((r) => r.diags.length).length > 180 && rs.filter((r) => r.fix).length > 200 && rs.some((r) => r.from.length && r.from[0].q && r.from[0].a));
  const a = RC.add({ name: 'Suction strainer choked with rags', part: 'Strainer', code: 'PMP_CEN', fix: fix.id }); const row = RC.rows().find((r) => r.id === a.id);
  check('root causes', 'one is added, tied to a fix flow, and the core finds it and its fix', a.ok && !!row && row.added && row.fix.id === fix.id && row.types.join() === 'Pump, centrifugal' && V.causeOf(a.id).name === 'Suction strainer choked with rags' && V.fixFlowFor(a.id).id === fix.id && !RC.add({ name: 'Suction strainer choked with rags', code: 'PMP_CEN' }).ok && !RC.add({ name: 'No place for it' }).ok);
  const it = g.ISSUES[0]; const b = RC.add({ name: 'Added under a problem for the test', issue: it.id });
  check('root causes', 'one added under a problem can be picked on that problem\'s issues', b.ok && g.ISSUES[0].causes.includes(b.id) && RC.rows().find((r) => r.id === b.id).problem.id === it.id);
  const one = rs.find((r) => r.fix && !r.added); const f2 = g.CTL.S.lib.flows.find((f) => f.use === 'fix' && f.status !== 'draft' && f.id !== one.fixId);
  check('root causes', 'the fix flow of a shipped root cause can be changed and put back', RC.setFix(one.id, f2.id).ok && V.fixFlowFor(one.id).id === f2.id && RC.rows().find((r) => r.id === one.id).fixChanged && RC.setFix(one.id, one.fixId).ok && !RC.rows().find((r) => r.id === one.id).fixChanged && !RC.setFix(one.id, 'f_lowdo').ok);
  check('root causes', 'only what was added can be removed, and a problem is left as it was', !RC.remove(one.id).ok && RC.remove(a.id).ok && RC.remove(b.id).ok && RC.count() === rs.length && !g.ISSUES[0].causes.includes(b.id));
}
/* visits */
V.reset(); {
  const VS = g.V7VISITS; const k = 'digitalpaani'; V.autoSetup(k); V.acceptAllFor(k, {}); const ts = V.tasks(k); const vs = VS.of(ts); const vp = VS.of(ts, k); const s = VS.summary(k); const st = V.structure(k); const home = VS.homes(k);
  check('visits', 'the same interval written two ways is one visit: 6 months and 180 days, 12 months and 365 days', VS.days({ n: 6, unit: 'month' }) === 180 && VS.days({ n: 180, unit: 'day' }) === 180 && VS.days({ n: 12, unit: 'month' }) === 365 && VS.days({ n: 24, unit: 'hour' }) === 1 && VS.days({ n: 4, unit: 'hour' }) === null && VS.label(30) === 'Monthly');
  check('visits', 'no task is lost: every task sits in exactly one visit, and there are fewer visits than tasks', vs.reduce((n, v) => n + v.jobs.length, 0) === ts.length && new Set([].concat(...vs.map((v) => v.jobs.map((t) => t.id)))).size === ts.length && vs.length < ts.length * 0.8 && s.tasks === ts.length && s.byEquipment === vs.length);
  check('visits', 'jobs in one visit share the equipment and the interval; a task in run-hours or raised by a reading stays on its own', vs.filter((v) => v.jobs.length > 1).every((v) => v.days != null && v.jobs.every((t) => VS.days(t.every) === v.days && (t.plantLevel ? '@plant' : t.eqIds.slice().sort().join('+')) === v.subject)) && vs.filter((v) => v.days == null).every((v) => v.jobs.length === 1));
  /* 23 Dec: the same for unit processes. A visit is drawn around the process and takes in the equipment that takes part in it */
  check('visits', 'at a plant a visit is drawn around the process: no task is lost, and there are fewer visits than by equipment alone', vp.reduce((n, v) => n + v.jobs.length, 0) === ts.length && new Set([].concat(...vp.map((v) => v.jobs.map((t) => t.id)))).size === ts.length && s.visits === vp.length && vp.length < vs.length * 0.85, `${ts.length} tasks, ${vs.length} by equipment, ${vp.length} by process`);
  check('visits', 'a process visit holds only jobs whose equipment all sits in that process, on one interval; its own jobs come first', vp.filter((v) => v.up).length > 10 && vp.filter((v) => v.up).every((v) => st.ups.some((u) => u.id === v.up.id) && v.jobs.every((t) => t.eqIds.length && t.eqIds.every((id) => home[id] && home[id].id === v.up.id) && (v.days == null || VS.days(t.every) === v.days)) && (() => { const own = v.jobs.map((t) => t.eqIds.includes(v.up.id)); return own.lastIndexOf(true) < (own.indexOf(false) < 0 ? own.length : own.indexOf(false)); })()));
  check('visits', 'equipment in no process keeps visits of its own, and so does a task that spans several processes', vp.filter((v) => !v.up && !v.plantLevel).length > 0 && vp.filter((v) => !v.up && !v.plantLevel).every((v) => v.jobs.every((t) => !t.eqIds.every((id) => home[id] && home[id].id === (home[t.eqIds[0]] || {}).id))) && vp.filter((v) => !v.up && !v.plantLevel && v.jobs.length > 1).every((v) => v.jobs.every((t) => t.eqIds.slice().sort().join('+') === v.subject)));
  { const one = vp.filter((v) => v.up).sort((a, b) => b.jobs.length - a.jobs.length)[0]; const inEq = vs.filter((v) => v.jobs.some((t) => one.jobs.includes(t))).length;
    check('visits', 'a process with its equipment comes as far fewer visits', !!s.most && s.most.process && s.most.tasks >= 25 && s.most.visits <= Math.ceil(s.most.tasks / 3) && VS.others(one).length >= 1 && inEq > 1 && s.inProcesses.tasks > s.inProcesses.visits * 2, JSON.stringify(s.most) + ' ' + JSON.stringify(s.inProcesses)); }
  const f = VS.forType('mbbr');
  check('visits', 'a library type says how its tasks come due', f.tasks >= 20 && f.visits <= 6 && f.parts.some((p) => p.label === 'Monthly' && p.n >= 8) && f.parts.reduce((n, p) => n + p.n, 0) + f.alone === f.tasks);
}
/* 24 Dec: a visit is what falls due, and what people are told about */
V.reset(); {
  const VS = g.V7VISITS; const UC = g.V7UC; const CR = g.V7CRIT; const k = 'bawal'; const ts = V.tasks(k); const vs = VS.of(ts, k); const multi = vs.filter((v) => v.jobs.length > 1);
  const oneDate = (v) => new Set(v.jobs.map((t) => t.due)).size === 1; const visitNow = (key) => VS.of(V.tasks(k), k).find((v) => v.key === key);
  check('told by visit', 'at a live plant the jobs of a visit fall due on one date, and each job names its visit', multi.length >= 10 && multi.every((v) => oneDate(v) && v.jobs.every((t) => t.visit === v.key)) && ts.some((t) => t.visit == null) && ts.filter((t) => t.kind === 'line' || t.runHours).every((t) => t.visit == null) && vs.reduce((n, v) => n + v.jobs.length, 0) === ts.length);
  const late = multi.find((v) => v.open); const c = late ? VS.chase(k, late) : null;
  check('told by visit', 'the story has a late visit of several jobs: it is late once, as one thing', !!late && late.jobs.length >= 3 && late.left.length === late.jobs.length && c.open && c.late && !c.twice && c.lateAt < V.now() && c.twiceAt > c.lateAt && c.left === late.jobs.length && c.tier === VS.tierOf(k, late));
  const l = VS.load(k);
  check('told by visit', 'over a month there are far fewer due dates by visit than job by job', l.tasks === ts.length && l.visits === vs.length && l.visitsMonth > 0 && l.visitsMonth < l.jobsMonth * 0.6 && VS.load('manesar').visitsMonth <= VS.load('manesar').jobsMonth);
  const d0 = late.due; const r1 = V.doneTask(k, late.jobs[0].id); const v1 = visitNow(late.key); const c1 = VS.chase(k, v1);
  check('told by visit', 'a job that is done leaves the visit on its date, with one job fewer to do', r1.ok && v1.due === d0 && v1.open && v1.left.length === late.jobs.length - 1 && v1.doneN === 1 && c1.late && c1.left === late.jobs.length - 1);
  v1.left.forEach((t) => V.doneTask(k, t.id)); const v2 = visitNow(late.key);
  check('told by visit', 'when the last job is done the whole visit moves on together, and nothing is left to tell', oneDate(v2) && v2.due > d0 && !v2.open && v2.left.length === v2.jobs.length && v2.doneN === 0 && !VS.chase(k, v2).open && !VS.chase(k, v2).late);
  /* a job that joins a visit already running takes the visit's date */
  const wk = multi.find((v) => v.up && !v.open && v.days === 7 && v.key !== late.key) || multi.find((v) => v.up && !v.open && v.key !== late.key); const n0 = wk.jobs.length;
  const add = V.saveOwnTask(k, { name: 'Check the guard rail', workType: 'routine', every: { n: wk.days === 7 ? 1 : wk.days, unit: wk.days === 7 ? 'week' : 'day' }, eqId: wk.up.id, why: 'Asked for at the audit' }); const w1 = visitNow(wk.key); const mine = add.ok ? V.tasks(k).find((t) => t.id === add.id) : null;
  check('told by visit', 'a task added in a place that already has a visit on that interval joins it, on the visit\'s date', add.ok && !!mine && mine.visit === wk.key && w1.jobs.length === n0 + 1 && oneDate(w1) && w1.due === wk.due);
  /* a last-done date on one job: the visit comes on the date of its earliest job, and stays one date */
  const job = w1.jobs[0]; const I = job.intervalH * 3600000; const sd = V.setLastDone(k, job.id, new Date(V.now() - 0.9 * I)); const w2 = visitNow(wk.key);
  check('told by visit', 'the visit comes on the date of its earliest job, so no job waits longer than its interval', sd.ok && oneDate(w2) && w2.due <= w1.due && w2.left.length === w2.jobs.length);
  /* who is told, by role and by criticality */
  const TLL = g.V8TELL; const dr = TLL.dayRule();
  check('told by the day', 'routine work follows the day: an Operator gets a morning message and an afternoon check, a Lead and a Senior Lead only hear of late work', dr.operator.morning === 'whatsapp' && dr.operator.afternoon === 'whatsapp' && dr.lead.morning === 'whatsapp' && dr.senior.afternoon === 'none' && TLL.dayTime('morning') === '07:00' && TLL.dayTime('afternoon') === '15:00' && typeof UC.setTask === 'undefined' && typeof UC.taskRule === 'undefined' && typeof UC.bundle === 'undefined');
  check('told by the day', 'the two messages can be set by role and by time, a bad one is refused, and it can go back', TLL.setDay('lead', 'afternoon', 'none').ok && TLL.dayRule().lead.afternoon === 'none' && TLL.dayChanged() && !TLL.setDay('senior', 'afternoon', 'whatsapp').ok && !TLL.setDay('client', 'morning', 'whatsapp').ok && !TLL.setDay('lead', 'morning', 'call').ok && TLL.setDayTime('morning', '06:30').ok && TLL.dayTime('morning') === '06:30' && !TLL.setDayTime('morning', '16:00').ok && !TLL.setDayTime('afternoon', '25:00').ok && TLL.resetDay().ok && !TLL.dayChanged() && TLL.dayTime('morning') === '07:00');
  /* a state saved by the build before this one has the jobs of a visit on dates of their own. Loading puts each visit on one date */
  { const v0 = VS.of(V.tasks(k), k).find((v) => v.jobs.length > 2 && !v.open); v0.jobs.forEach((x, i) => { V.S.plants[k].tasks[x.id].due = v0.due + i * 5 * 3600000; }); V.touch();
    const scattered = new Set(V.tasks(k).filter((x) => x.visit === v0.key).map((x) => x.due)).size; const saved = V.persist(); V.boot(); const v3 = visitNow(v0.key);
    check('told by visit', 'a state saved before this build is put right on load: each visit comes back on one date, that of its earliest job', scattered === v0.jobs.length && saved !== false && oneDate(v3) && v3.due === v0.due && v3.left.length === v3.jobs.length && VS.of(V.tasks(k), k).filter((v) => v.jobs.length > 1).every(oneDate)); }
}
V.reset();

/* v8: every step of telling is recorded; a message can be answered; a closing line; the day's messages; the message list */
V.reset(); {
  const k = 'manesar'; const UC = g.V7UC; const TLL = g.V8TELL; const H = 3600000;
  const e = V.equipment(k)[0]; const it = V.issueTypes(e.typeName)[0] || V.issueTypes()[0];
  const r = V.report(k, e.id, it.id, { band: 'major' }); const get = () => V.issue(k, r.id); const steps = () => get().told.filter((x) => x.step).map((x) => x.step);
  const t0 = V.now(); const tm = V.stepTimes(k, get());
  check('v8 steps', 'a reported Major has its three later moments at 8 hours, 1 day and 2 days from opening', r.ok && tm.start === t0 + 8 * H && tm.fix === t0 + 24 * H && tm.twice === t0 + 48 * H && steps().length === 0);
  V.advance(9 * 60); const s1 = get().told.filter((x) => x.step === 'start');
  check('v8 steps', 'nobody started in time: the people of that step are recorded by name, at the time it fell due, once', s1.length >= 1 && s1.every((x) => x.at === tm.start && x.role === 'Lead') && get().log.some((l) => /^Nobody had started it after 8 hours\. Told /.test(l.text) && l.at === tm.start) && (V.advance(60), get().told.filter((x) => x.step === 'start').length === s1.length));
  V.advance(40 * 60);
  check('v8 steps', 'overdue and twice overdue are recorded too, and then nothing repeats', steps().includes('fix') && steps().includes('twice') && get().stepsTold.twice === tm.twice && (() => { const n = get().told.length; V.advance(72 * 60); return get().told.length === n; })());
  check('v8 steps', 'the line about who was told when it opened speaks of the opening only', V.toldText(get()) === V.toldText({ ...get(), told: get().told.filter((x) => !x.step) }) && get().log.every((l, i, a) => i === 0 || a[i - 1].at <= l.at));
  const nTold = new Set(get().told.filter((x) => x.how !== 'hooter').map((x) => x.who)).size; const c0 = V.close(k, r.id, { note: 'Screen cleared' }); const cl = get().told.filter((x) => x.step === 'closed');
  check('v8 closing', 'when a Major closes, everyone who was told gets one line, never a call or the alarm', c0.ok && cl.length === nTold && new Set(cl.map((x) => x.who)).size === cl.length && cl.every((x) => ['WhatsApp', 'SMS', 'email', 'in the app'].includes(x.how)) && get().log.some((l) => /^Told that it is closed/.test(l.text)));
  const r2 = V.report(k, e.id, it.id, { band: 'minor' }); V.close(k, r2.id, { note: 'x' });
  check('v8 closing', 'a Minor closes quietly unless the User Center says otherwise', V.issue(k, r2.id).told.filter((x) => x.step === 'closed').length === 0 && UC.flags('major').closed === true && UC.flags('minor').closed === false && UC.setFlag('minor', 'closed', true).ok && (() => { const r3 = V.report(k, e.id, it.id, { band: 'minor' }); V.close(k, r3.id, { note: 'x' }); return V.issue(k, r3.id).told.some((x) => x.step === 'closed'); })() && UC.reset('minor').ok && UC.flags('minor').closed === false);
  const r4 = V.report(k, e.id, it.id, { band: 'major' }); const a4 = V.ack(k, r4.id, 'Dheeraj Kumar', 'WhatsApp'); V.advance(9 * 60);
  check('v8 answer', '"I am on it" starts the issue in that person\'s name, and nobody is chased for "not started"', a4.ok && V.issue(k, r4.id).status !== 'open' && V.issue(k, r4.id).ackBy === 'Dheeraj Kumar' && !V.issue(k, r4.id).told.some((x) => x.step === 'start') && V.issue(k, r4.id).stepsTold.start === 0);
  const r5 = V.report(k, e.id, it.id, { band: 'major' }); const h5 = V.askHelp(k, r5.id, 'Dheeraj Kumar', 'WhatsApp'); const hp = V.issue(k, r5.id).told.filter((x) => x.step === 'help');
  check('v8 answer', '"I need help" tells the people of the next step at once, once', h5.ok && hp.length >= 1 && hp.every((x) => x.who !== 'Dheeraj Kumar' && x.at === V.now()) && V.askHelp(k, r5.id, 'Dheeraj Kumar').already === true && V.issue(k, r5.id).told.filter((x) => x.step === 'help').length === hp.length && V.issue(k, r5.id).helpTold.lead === V.now() && !V.askHelp(k, V.report(k, e.id, it.id, { band: 'caution' }).id, 'Dheeraj Kumar').ok);
  const i5 = V.issue(k, r5.id); const up = V.now() + 2 * H; i5.bandAt = up;
  check('v8 steps', 'after a step up in severity the clock counts from the step up', V.stepTimes(k, i5).start === up + 8 * H && V.stepTimes(k, i5).twice === up + 48 * H);
  const r6 = V.report(k, e.id, it.id, { band: 'major' }); const i6 = V.issue(k, r6.id); i6.log.push({ at: V.now() + H, text: 'Back inside the limits for 15 min (sample)' }); V.advance(30 * 60);
  const none6 = !V.issue(k, r6.id).told.some((x) => x.step); const tf = V.now(); V.issue(k, r6.id).log.push({ at: tf, text: 'Fired again: sample (Major)' }); V.advance(60); const at6 = (st) => (V.issue(k, r6.id).told.find((x) => x.step === st) || {}).at; const now6 = at6('start') === tf && at6('fix') == null; V.advance(40 * 60);
  /* "nobody has started it" fell due while the reading was back inside, so it waited for the crossing; the next two keep the rule's gaps from it */
  check('v8 steps', 'a late moment is told only while the reading is past its limits: one that fell due while it was back inside waits for the next crossing', none6 && now6 && at6('fix') === tf + 16 * H && at6('twice') === tf + 40 * H && V.pausesOf(V.issue(k, r6.id)).length === 1 && V.stepTimes(k, { ...V.issue(k, 'is_3h'), stepsTold: {}, log: [{ at: 0, text: 'Back inside the limits for 15 min (sample)' }] }).fix === Infinity);
  { const i8 = V.report(k, e.id, it.id, { band: 'major' }); const x8 = V.issue(k, i8.id); x8.log.push({ at: V.now() + H, text: 'Back inside the limits for 15 min (sample)' }); V.advance(80 * 60); const q8 = !x8.told.some((x) => x.step); x8.log.push({ at: V.now(), text: 'Fired again: sample (Major)' }); V.advance(60 * 60); const f8 = x8.told.find((x) => x.step === 'fix'); const t8 = x8.told.find((x) => x.step === 'twice');
    check('v8 steps', 'after a long quiet stretch "overdue" and "twice overdue" never fall in the same minute', q8 && !!f8 && !!t8 && t8.at - f8.at === 24 * H && f8.at - x8.told.find((x) => x.step === 'start').at === 16 * H); }
  { const pr = V.people('vedanta').find((p) => !p.reachable); const ways = pr ? V.tellList('vedanta', 'emergency', false, V.now()).filter((x) => x.who === pr.name).map((x) => x.how) : [];
    check('v8 ways', 'a person with no verified phone is never recorded as called: they are told in the app', !!pr && ways.includes('in the app') && !ways.includes('phone call') && !ways.includes('WhatsApp') && !ways.includes('SMS')); }
  check('v8 ways', 'an email can be chosen only for a moment that has one: when it opens, and when it is overdue', !UC.set('major', 'lead', 'start', 'email').ok && !UC.set('major', 'lead', 'twice', 'whatsapp+email').ok && UC.set('major', 'lead', 'fix', 'email').ok && UC.set('major', 'lead', 'now', 'whatsapp+email').ok && UC.reset('major').ok && !UC.set('major', 'operator', 'now').ok && UC.waysOf('lead', 'start', 'major').join() === 'whatsapp,sms,alarm,app' && UC.waysOf('lead', 'fix').includes('email'));
  check('v8 ways', 'a way is offered only where words exist: a call for an Emergency opening, a Caution in the app and by email, a client on WhatsApp only for an Emergency', !UC.set('major', 'lead', 'now', 'whatsapp+call').ok && !UC.set('emergency', 'lead', 'start', 'call').ok && UC.waysOf('lead', 'now', 'emergency').includes('call') && !UC.set('caution', 'operator', 'now', 'whatsapp').ok && UC.waysOf('operator', 'now', 'caution').join() === 'app,email' && !UC.set('major', 'client', 'now', 'whatsapp').ok && UC.waysOf('client', 'now', 'emergency').includes('whatsapp') && UC.waysOf('client', 'fix', 'major').join() === 'app,email' && ['caution', 'minor', 'major', 'emergency'].every((c) => UC.ROLES.every((ro) => UC.STEPS.every((st) => { const cell = UC.DEF[c][ro.id][st]; return cell === 'none' || String(cell).split('+').every((w) => UC.waysOf(ro.id, st, c).includes(w)); }))) && g.V8MSG.forIssue('start', 'major', 'phone call', 'lead') === null && g.V8MSG.forIssue('now', 'emergency', 'phone call', 'lead') === 'ctl_call_emergency');
  check('v8 ways', 'a Site Admin and a Client viewer are never called and never get the alarm', !UC.set('major', 'client', 'now', 'call').ok && !UC.set('emergency', 'siteadmin', 'now', 'whatsapp+alarm').ok && UC.set('major', 'client', 'now', 'app+email').ok && UC.reset('major').ok && UC.set('emergency', 'client', 'now', 'whatsapp+sms').ok && UC.reset('emergency').ok && UC.waysOf('operator').length === 6 && UC.waysOf('client').join() === 'whatsapp,sms,app,email');
  check('v8 late', 'late is a fifth of the interval, at least 2 hours and never more than 7 days', Math.abs(V.lateSpanH(24) - 4.8) < 1e-9 && Math.abs(V.lateSpanH(168) - 33.6) < 1e-9 && V.lateSpanH(24 * 365) === 168 && V.lateSpanH(4) === 2);
}
V.reset(); {
  const k = 'bawal'; const TLL = g.V8TELL; const MS = g.V8MSG;
  check('v8 late', 'the sample starts with work that is due, and at most one late visit, set on purpose', ['manesar', 'bawal'].every((k2) => TLL.visits(k2).map((v) => TLL.visitState(k2, v)).filter((s) => s && s.late).length <= 1));
  const day0 = TLL.sent(k, { days: 7 }).filter((x) => x.kind === 'day');
  check('v8 day', 'the sample starts with a week of the day\'s messages, at the two times of day', day0.length > 0 && day0.filter((x) => x.slot === 'morning').every((x) => /07:00$/.test(V.fmt(x.at))) && day0.filter((x) => x.slot === 'afternoon').every((x) => /15:00$/.test(V.fmt(x.at))));
  V.advance(3 * 24 * 60); const s1 = TLL.sent(k, { days: 3 }).filter((x) => x.kind === 'day' && x.slot !== 'raised'); const per = {}; s1.forEach((x) => { const d = x.who + '|' + V.fmtDay(x.at); per[d] = (per[d] || 0) + 1; });
  check('v8 day', 'nobody gets more than two messages a day about routine work, however many jobs fall due', s1.length > 0 && Object.values(per).every((n) => n <= 2));
  check('v8 day', 'an Operator gets the list; a Lead only hears of late work; a Senior Lead only of work twice late', s1.some((x) => x.msg === 'ctl_day_morning' && x.role === 'Operator') && s1.filter((x) => x.role === 'Lead').length > 0 && s1.filter((x) => x.role === 'Lead').every((x) => x.msg === 'ctl_work_late') && s1.filter((x) => x.msg === 'ctl_work_twice_late').every((x) => x.role === 'Senior Lead') && s1.filter((x) => x.role === 'Operator').every((x) => /^ctl_day_/.test(x.msg)));
  const bp = TLL.byPerson(k, 7);
  check('v8 messages page', 'a plant can see what each person was sent, day by day', bp.days.length === 7 && bp.rows.length === V.people(k).length && bp.rows.every((r) => r.perDay.length === 7 && r.total === r.perDay.reduce((a, b) => a + b, 0)) && bp.rows.some((r) => r.total > 0));
  check('v8 messages page', 'rows of the User Center table that reach nobody at a plant are named', TLL.nobody(k).map((x) => x.role).join() === 'Senior Lead,Site Admin,Client viewer' && TLL.nobody('manesar').length === 0);
  const w = TLL.would('vedanta', 7);
  check('v8 messages page', 'a plant being set up sends nothing, and shows what its alerts on trial would have sent', TLL.sent('vedanta', { days: 7 }).filter((x) => x.kind === 'day').length === 0 && w.length > 0 && w.every((x) => x.would === true));
  const bad = []; const LS = ['en', 'hi', 'mr', 'ta'];
  MS.LIST.forEach((m) => { LS.forEach((L) => { if (!m.body[L]) { bad.push(`${m.id}:${L}:missing`); return; } const b = MS.numbered(m.id, L).trim(); if (/^\{\{/.test(b) || /\}\}[^\p{L}\p{N}]*$/u.test(b)) bad.push(`${m.id}:${L}:edge`);   /* a variable followed only by punctuation counts as the end */ if (/\}\}[^\p{L}\p{N}]*\{\{/u.test(b)) bad.push(`${m.id}:${L}:adjacent`);   /* two values with only punctuation between them count as side by side */ if (m.sms && m.sms[L]) { const sb = MS.numbered(m.id, L, 'sms'); const sn = [...new Set((sb.match(/\{\{(\d+)\}\}/g) || []).map((x) => +x.slice(2, -2)))].sort((p, q) => p - q); if (sn.join() !== MS.names(m, 'sms').map((_, i) => i + 1).join() || /\{[a-z_]+\}/.test(sb)) bad.push(`${m.id}:${L}:sms-numbers`); } const ns = [...new Set((b.match(/\{\{(\d+)\}\}/g) || []).map((x) => +x.slice(2, -2)))].sort((a, c) => a - c); if (ns.join() !== m.vars.map((_, i) => i + 1).join()) bad.push(`${m.id}:${L}:vars`); { const first = []; (b.match(/\{\{(\d+)\}\}/g) || []).forEach((x) => { const k = +x.slice(2, -2); if (!first.includes(k)) first.push(k); }); if (first.join() !== first.slice().sort((p, q) => p - q).join() || MS.order(m, L).length !== m.vars.length) bad.push(`${m.id}:${L}:order`); }   /* numbered in the order of its own text */ if (/\{[a-z_]+\}/.test(b)) bad.push(`${m.id}:${L}:unfilled`); if (b.length > 1024) bad.push(`${m.id}:${L}:long`); if (b.split(/\s+/).filter((x) => !/\{\{\d+\}\}/.test(x)).length < 2 * m.vars.length + 1) bad.push(`${m.id}:${L}:words`); if (m.sms && !m.sms[L]) bad.push(`${m.id}:${L}:sms`); });
    (m.buttons || []).forEach((bt) => LS.forEach((L) => { const t = MS.BTN[bt] && MS.BTN[bt][L]; if (!t || [...t].length > 20) bad.push(`${m.id}:${bt}:${L}:button`); })); });
  if (bad.length) console.log('   messages:', bad.join(' '));
  check('v8 messages', 'every message has four languages, uses each of its variables, and none sits at the start, at the end or beside another', bad.length === 0 && MS.LIST.length >= 15);
  check('v8 messages', 'each step of an issue has its message, by the way a person is told', MS.forIssue('now', 'emergency', 'WhatsApp', 'Operator') === 'ctl_emergency_opened' && MS.forIssue('now', 'emergency', 'WhatsApp', 'Client viewer') === 'ctl_emergency_client' && MS.forIssue('now', 'emergency', 'phone call') === 'ctl_call_emergency' && MS.forIssue('start', 'major', 'WhatsApp') === 'ctl_issue_not_started' && MS.forIssue('fix', 'major', 'email') === 'ctl_email_issue_overdue' && MS.forIssue('twice', 'minor', 'WhatsApp') === 'ctl_issue_twice_overdue' && MS.forIssue('closed', 'major', 'SMS') === 'ctl_issue_closed' && MS.forIssue('help', 'major', 'WhatsApp') === 'ctl_issue_help' && MS.forDay('morning', 'operator') === 'ctl_day_morning' && MS.forDay('morning', 'senior') === 'ctl_work_twice_late');
  check('v8 messages', 'a message is filled in the reader\'s language, with nothing left in braces', LS.every((L) => { const x = MS.render('ctl_issue_opened_major', { plant: 'Bawal', title: 'DO low', place: 'AT-2', reading: 'DO 0.9 mg/L', start: MS.dur(8, L), fix: MS.dur(24, L) }, L); return x && !/[{}]/.test(x.body) && x.buttons.length === 2 && /Bawal/.test(x.body); }) && MS.dur(24, 'en') === '1 day' && MS.dur(0.5, 'en') === '30 min');
}
/* v8, after the QA pass: a message is kept as it was sent; the day's messages hold to their rules; the forecast carries its own values */
V.reset(); {
  const k = 'manesar'; const UC = g.V7UC; const TLL = g.V8TELL; const MS = g.V8MSG; const SV = g.V7SEV; const H = 3600000; const DAYMS = 24 * H;
  const e = V.equipment(k)[0]; const it = V.issueTypes(e.typeName)[0] || V.issueTypes()[0];
  const r = V.report(k, e.id, it.id, { band: 'major' }); const iss = () => V.issue(k, r.id);
  const text = (step) => { const x = TLL.sent(k, { days: 7 }).find((y) => y.issueId === r.id && y.step === step && y.how === 'WhatsApp'); return x && x.msg ? MS.render(x.msg, TLL.issueVars(k, iss(), 'en', x.entry), 'en').body : null; };
  const open0 = text('now');
  V.advance(9 * 60); const start0 = text('start');
  /* later: the times change, someone starts it, it closes with a cause */
  SV.setLib('major', { start: 2, fix: 6 }); V.ack(k, r.id, 'Dheeraj Kumar', 'WhatsApp'); V.advance(20 * 60); const over0 = text('fix'); V.close(k, r.id, { note: 'Diffusers cleaned' });
  check('v8 record', 'a message is kept as it was sent: later changes to the issue or to the times do not rewrite it', !!open0 && /Start work within 8 hours and fix it within 1 day/.test(open0) && text('now') === open0 && !!start0 && /nobody has started/.test(start0) && text('start') === start0);
  check('v8 record', 'each later message says how things stood at its own moment', !!over0 && /Dheeraj Kumar started it/.test(over0) && text('fix') === over0 && /Closed at /.test(text('closed') || '') && /Dheeraj Kumar|closed/i.test(text('closed') || ''));
  check('v8 record', 'every person told carries the row of the User Center that reached them, and the record of that moment', iss().told.filter((x) => x.who && x.how !== 'hooter').every((x) => ['operator', 'lead', 'senior', 'siteadmin', 'client'].includes(x.rid) && x.s != null && !!iss().snaps[x.s]));
  SV.setLib('major', { start: 8, fix: 24 });
  check('v8 ways', 'changed times count as a change, so "Back to the starting set" is offered', (SV.setLib('minor', { start: 12, fix: 72 }), UC.changed('minor') === true) && (SV.setLib('minor', SV.DEF.minor), UC.changed('minor') === false));
}
V.reset(); {
  const k = 'bawal'; const TLL = g.V8TELL; const H = 3600000;
  const e = V.equipment(k)[0]; const it = V.issueTypes(e.typeName)[0] || V.issueTypes()[0]; const r = V.report(k, e.id, it.id, { band: 'major' }); V.advance(26 * 60); const m = V.issue(k, r.id).missed || [];
  check('v8 steps', 'a moment that reaches nobody at a plant is kept on the issue, with the roles that are missing', m.some((x) => x.step === 'fix' && x.roles.includes('Senior Lead')) && V.activity(k).some((a) => /nobody/i.test(a.text || '')));
}
V.reset(); {
  const k = 'manesar'; const TLL = g.V8TELL; const H = 3600000; const DAYMS = 24 * H; const P = V.S.plants[k]; const key = (x) => [x.at, x.who, x.msg, JSON.stringify(x.vars)].join('|');
  for (let i = 0; i < 6 * 24; i++) V.advance(60); const told = (PX) => JSON.stringify(PX.issues.map((i) => [i.opened, i.title, (i.told || []).map((x) => [x.who, x.how, x.step || '', x.at])]).sort((a, b) => a[0] - b[0] || String(a[1]).localeCompare(String(b[1]))));   /* by time: one long move makes the same issues in another order */
  const hourly = (P.daySent || []).map(key); const toldH = told(P);
  V.reset(); V.advance(6 * 24 * 60); const P2 = V.S.plants[k]; const jump = (P2.daySent || []).map(key); const toldJ = told(P2);
  check('v8 day', 'one long move of the clock records the same messages as the same stretch in hourly moves', hourly.length > 0 && hourly.length === jump.length && hourly.every((x, i) => x === jump[i]) && toldH === toldJ && hourly.every((x, i) => i === 0 || +hourly[i - 1].split('|')[0] <= +x.split('|')[0]));
  V.advance(8 * 24 * 60); const d = V.S.plants[k].daySent || []; const lead = d.filter((x) => x.rid === 'lead'); const sen = d.filter((x) => x.rid === 'senior'); const ops = d.filter((x) => x.rid === 'operator');
  /* nobody works in this run, so a place that became late stays late: each place may be named to a person once and no more */
  const once = (xs) => { const seen = new Set(); return xs.every((x) => x.vars.places.length > 0 && x.vars.places.every((p) => { const q = x.who + '|' + p; if (seen.has(q)) return false; seen.add(q); return true; })); };
  const latePlaces = new Set(TLL.visits(k).map((v) => TLL.visitState(k, v)).filter((st) => st && st.late).map((st) => st.place)).size; const lastLead = lead[lead.length - 1];
  check('v8 day', 'a Lead is told once about a place, when its work becomes late: every place added is named, and the count is of places', lead.length > 0 && once(lead) && lead.every((x) => x.msg === 'ctl_work_late' && x.vars.n_late >= x.vars.places.length) && !!lastLead && lastLead.vars.n_late <= latePlaces && new Set(lead.filter((x) => x.who === lead[0].who).flatMap((x) => x.vars.places)).size === lastLead.vars.n_late);
  check('v8 day', 'a Senior Lead is told once about a place, at least a day after the Lead was told of it', sen.length > 0 && once(sen) && sen.every((x) => x.msg === 'ctl_work_twice_late' && x.vars.n >= x.vars.places.length && x.vars.places.every((p) => lead.some((l) => l.vars.places.includes(p) && l.at + DAYMS <= x.at))));
  { const vsNow = TLL.visits(k).map((v) => TLL.visitState(k, v)).filter(Boolean); const toldL = vsNow.filter((st) => st.leadTold); check('v8 day', 'where a visit stands is said from what was recorded: told, with the time, only when a message went', toldL.length > 0 && toldL.every((st) => lead.some((l) => l.at === st.leadToldAt)) && vsNow.every((st) => st.leadTold || st.leadToldAt === null) && (TLL.setDay('lead', 'morning', 'none'), TLL.setDay('lead', 'afternoon', 'none'), TLL.visits(k).map((v) => TLL.visitState(k, v)).filter(Boolean).every((st) => st.leadOff === true && st.leadAt === null)) && TLL.resetDay().ok); }
  const mor = {}; ops.filter((x) => x.slot === 'morning').forEach((x) => { mor[x.who + '|' + V.fmtDay(x.at)] = x.vars; }); const aft = ops.filter((x) => x.slot === 'afternoon');
  check('v8 day', 'the afternoon check is only about work that fell due earlier that day, so it does not come every day', aft.length > 0 && aft.length < ops.filter((x) => x.slot === 'morning').length && aft.every((x) => x.vars.n_left >= 1 && !!mor[x.who + '|' + V.fmtDay(x.at)]));
  check('v8 day', 'the morning message counts places, each once: those with work due, and apart from them those with only work left from before', ops.filter((x) => x.slot === 'morning').every((x) => x.vars.n_today + x.vars.n_left <= new Set(TLL.visits(k).map((v) => TLL.visitState(k, v)).filter(Boolean).map((st) => st.place)).size) && ops.some((x) => x.slot === 'morning' && x.vars.n_left > 0));
  V.reset(); const t0 = V.now(); const r1 = TLL.setDayTime('morning', '10:00'); V.advance(30 * 60); const mm = (V.S.plants[k].daySent || []).filter((x) => x.slot === 'morning' && x.at > t0).map((x) => V.fmt(x.at)); const bad1 = TLL.setDayTime('morning', '16:00'); TLL.resetDay();
  check('v8 day', 'a time of day changed during a day applies from the next day: nothing is sent twice, nothing is skipped', r1.ok && mm.length > 0 && mm.every((x) => /10:00$/.test(x)) && !mm.some((x) => x.startsWith(V.fmtDay(t0).slice(0, 10)) ) && bad1.ok === false && TLL.dayTime('morning') === '07:00');
  V.reset(); const out = V.advance(24 * 60); const live = V.plants().filter((p) => p.state === 'live').map((p) => p.key);
  const listed = live.reduce((n, kk) => n + TLL.sent(kk, { days: 7 }).filter((x) => !x.quiet && x.at > out.from && x.at <= out.to).length, 0);
  check('v8 messages page', 'the notice after a move of the clock counts messages the way the Messages page does', typeof out.sentN === 'number' && out.sentN === listed && out.sentN === live.reduce((n, kk) => n + TLL.countBetween(kk, out.from, out.to), 0) && (out.sentN === 0 || new RegExp(`${out.sentN} messages? sent`).test(out.summary || '')));
  const s7 = TLL.sent(k, { days: 7 }); const bp = TLL.byPerson(k, 7, s7);
  check('v8 messages page', 'the table covers the 7 days on the calendar, and the alarm and lines in the app are not counted as messages', bp.days.length === 7 && s7.every((x) => x.at >= bp.days[0]) && bp.rows.every((rw) => rw.total === rw.wa + rw.calls + rw.emails) && s7.filter((x) => x.quiet).every((x) => ['in the app', 'full-screen alarm'].includes(x.how)) && bp.rows.reduce((n, rw) => n + rw.total, 0) === s7.filter((x) => !x.quiet).length);
  const w = TLL.would('vedanta', 7).filter((x) => x.fire);
  check('v8 messages page', 'a forecast row carries its own values: the place, what was read and the line it crossed', w.length > 0 && w.every((x) => x.fire.title && x.fire.val != null && x.fire.lim != null && (x.kind === 'digest' || x.fire.at === x.at)) && new Set(w.map((x) => x.fire.title + '|' + x.fire.val)).size > 1 && w.some((x) => x.fire.eq && x.fire.eq.tag));
  { const rz = (V.S.plants.manesar.daySent || []).find((x) => x.slot === 'raised') || (V.advance(6 * 24 * 60), (V.S.plants.manesar.daySent || []).find((x) => x.slot === 'raised'));
    check('v8 day', 'work a reading raises is told with the reading by name, its value and the line it passed', !!rz && rz.msg === 'ctl_task_raised' && !!rz.vars.raw && rz.vars.raw.name.length > 0 && /\d/.test(rz.vars.raw.val) && ['caution', 'minor', 'major'].includes(rz.vars.raw.band) && !!rz.vars.first); }
  check('v8 messages page', 'the day\'s work that reaches nobody at a plant is named too', TLL.nobody('bawal').some((x) => x.role === 'Senior Lead' && x.cells.includes('work that is twice late')) && TLL.DAY_ROLES.length === 3 && !TLL.HOWS.includes('email') && TLL.setDay('lead', 'morning', 'email').ok === false);
}
/* v8, after the second review: what a change of settings or of a plant's state must never do, and how an issue ends */
V.reset(); {
  const k = 'manesar'; const UC = g.V7UC; const TLL = g.V8TELL; const MS = g.V8MSG; const SV = g.V7SEV; const H = 3600000; const P = () => V.S.plants[k];
  const e = V.equipment(k)[0]; const it = V.issueTypes(e.typeName)[0] || V.issueTypes()[0]; const nTold = () => P().issues.reduce((n, i) => n + i.told.length, 0);
  const n0 = nTold(); const s0 = TLL.sent(k, { days: 60 }).length; SV.setLib('minor', { start: 1, fix: 3 }); const out1 = V.advance(60); V.persist(); V.boot();
  check('v8 change', 'making a time shorter tells nobody about an issue that has closed, on the next move of the clock or on a reload', nTold() === n0 && TLL.sent(k, { days: 60 }).length === s0 && out1.sentN === 0);
  SV.setLib('minor', SV.DEF.minor);
  const r = V.report(k, e.id, it.id, { band: 'major' }); V.advance(600); const sp = SV.setPlant(k, 'major', { start: 1, fix: 2 }, 'A trial of shorter times'); const out2 = V.advance(1); const st = () => V.issue(k, r.id).told.filter((x) => x.step); const at = (s) => (st().find((x) => x.step === s) || {}).at;
  const one = at('fix') === V.now() - 60000 && at('twice') == null; V.advance(180);
  check('v8 change', 'on an open issue a shorter time tells one moment now and the next after its gap, never two together', one && at('twice') - at('fix') === 2 * H && sp.ok && sp.sent > 0 && out2.sentN === 0 && V.issue(k, r.id).log.every((l, i, a) => i === 0 || a[i - 1].at <= l.at));
  SV.setPlant(k, 'major', null);
}
V.reset(); {
  const k = 'bawal'; const TLL = g.V8TELL; const H = 3600000;
  V.setLimits(k, 'sc_uf1_REC', 'below', { caution: 94, minor: 93, major: 90 }, { reason: 'tuned', note: 'for the check' }); let id = null; for (let i = 0; i < 40 && !id; i++) { V.advance(60); const x = V.issues(k, {}).find((y) => /Recovery/.test(y.title) && y.status !== 'closed' && y.band === 'major'); if (x) id = x.id; }
  if (id) V.ack(k, id, 'Asha Verma', 'WhatsApp'); for (let i = 0; i < 96; i++) V.advance(60); const iss = id ? V.issue(k, id) : null; const ups = iss ? iss.log.filter((l) => /^Stepped up/.test(l.text)) : [];
  check('v8 steps', 'a severity only goes up: a reading that crosses again is not told as a step up, and the clock is not started again', !!iss && iss.band === 'major' && ups.filter((l) => /to Major/.test(l.text)).length === 1 && !ups.some((l) => l.at > iss.bandAt) && iss.told.filter((x) => !x.step && x.at > iss.bandAt).length === 0 && (iss.missed || []).some((m) => m.step === 'fix') && iss.told.some((x) => x.step === 'twice'));
  V.reset(); V.setLimits(k, 'sc_uf1_REC', 'below', { minor: 93, major: 90 }, { reason: 'tuned', note: 'for the check' }); V.advance(930); const m = V.issues(k, {}).find((y) => /Recovery/.test(y.title) && y.status !== 'closed'); if (m) V.close(k, m.id, { note: 'Backwash done' }); V.advance(120); const nx = V.issues(k, {}).filter((y) => /Recovery/.test(y.title) && m && y.opened > m.opened);
  check('v8 steps', 'an issue a person closed while its reading was still past the line: when the reading crosses the next line a new issue opens and people are told', !!m && m.band === 'minor' && nx.length === 1 && nx[0].band === 'major' && nx[0].told.length > 0);
}
V.reset(); {
  const k = 'manesar'; const TLL = g.V8TELL; const MS = g.V8MSG; const H = 3600000;
  const e = V.equipment(k)[0]; const it = V.issueTypes(e.typeName)[0] || V.issueTypes()[0]; const r = V.report(k, e.id, it.id, { band: 'major' }); V.advance(60);
  const back = V.returnToCommissioning(k, 'A pump is being replaced'); for (let i = 0; i < 4; i++) V.advance(720); const quiet = !V.issue(k, r.id).told.some((x) => x.step); const live = V.goLive(k, { reason: 'The pump is in', ackNoisy: true }); const t0 = V.now(); V.advance(1);
  const none = !V.issue(k, r.id).told.some((x) => x.step); V.advance(8 * 60); const s1 = V.issue(k, r.id).told.filter((x) => x.step);
  check('v8 change', 'a plant made Live again does not tell the moments it missed: each open issue counts from the go-live', back.ok && live.ok && quiet && none && s1.length > 0 && s1.every((x) => x.step === 'start' && x.at === t0 + 8 * H) && V.wasLive(k) === true && V.wasLive('vedanta') === false);
}
V.reset(); {
  const k = 'manesar'; const TLL = g.V8TELL; const MS = g.V8MSG; const UC = g.V7UC; const H = 3600000; const i3 = () => V.issue(k, 'is_3h');
  const wait = TLL.nextStep(k, i3()); V.advance(2 * 1440); const closed = i3().status === 'closed' && i3().closedHow === 'reading' && /back inside the limits for 1 day/.test(i3().log.map((l) => l.text).join(' ')) && i3().told.some((x) => x.step === 'closed');
  V.advance(12 * 1440); const later = V.issues(k, {}).filter((y) => /DO low/.test(y.title) && y.opened > i3().closed);
  check('v8 steps', 'a started issue ends: after a day with its reading back inside the limits it closes by itself, and the next crossing opens a new issue and tells people', !!wait && closed && later.length >= 1 && later.every((y) => y.told.length > 0));
  const e = V.equipment(k)[0]; const it = V.issueTypes(e.typeName)[0] || V.issueTypes()[0];
  const a = V.report(k, e.id, it.id, { band: 'major' }); V.advance(540); const h1 = V.askHelp(k, a.id, 'Dheeraj Kumar', 'WhatsApp'); const hp = V.issue(k, a.id).told.filter((x) => x.step === 'help');
  const b = V.report(k, e.id, it.id, { band: 'major' }); V.askHelp(k, b.id, 'Kishore Reddy', 'WhatsApp'); const hp2 = V.issue(k, b.id).told.filter((x) => x.step === 'help');
  check('v8 answer', '"I need help" goes one level up, by a way that has words: an Operator\'s call to the Leads, a Lead\'s to the Senior Lead; never an email, never the client', h1.ok && hp.length > 0 && hp.every((x) => x.role === 'Lead' && ['WhatsApp', 'SMS', 'in the app'].includes(x.how)) && hp2.length > 0 && hp2.every((x) => x.role === 'Senior Lead') && hp.concat(hp2).every((x) => !!MS.forIssue('help', 'major', x.how, x.rid) || x.how === 'in the app'));
  const rb = V.report('bawal', V.equipment('bawal')[0].id, (V.issueTypes(V.equipment('bawal')[0].typeName)[0] || V.issueTypes()[0]).id, { band: 'major' }); V.askHelp('bawal', rb.id, 'Rohit Jain', 'WhatsApp');
  const c = V.report(k, e.id, it.id, { band: 'minor', by: 'Dheeraj Kumar' });
  check('v8 answer', 'where nobody is above, the record says so; and the person who reports a problem is not told about it', /Nobody could be told: this plant has no Senior Lead/.test(V.issue('bawal', rb.id).log.slice(-1)[0].text) && !V.issue(k, c.id).told.some((x) => x.who === 'Dheeraj Kumar') && V.issue(k, c.id).told.some((x) => x.who === 'Nagesh Patil') && /^Reported by Dheeraj Kumar/.test(V.issue(k, c.id).log[0].text));
}
V.reset(); {
  const k = 'manesar'; const TLL = g.V8TELL; const MS = g.V8MSG; const UC = g.V7UC;
  /* the day's messages after a change of time, with pages being opened in between */
  TLL.visits('bawal').forEach((v) => TLL.visitState('bawal', v)); TLL.setDayTime('morning', '08:00'); TLL.visits('bawal').forEach((v) => TLL.visitState('bawal', v)); const t0 = V.now(); for (let i = 0; i < 9; i++) { V.advance(1440); TLL.visits('bawal').forEach((v) => TLL.visitState('bawal', v)); }
  const times = (kk) => [...new Set((V.S.plants[kk].daySent || []).filter((x) => x.slot === 'morning' && x.rid === 'operator' && x.at > t0).map((x) => V.fmt(x.at).slice(-5)))];
  check('v8 day', 'a changed time of day applies from the next day, on every day and at every plant, whatever page is opened meanwhile', times('manesar').join() === '08:00' && times('bawal').join() === '08:00' && TLL.resetDay().ok);
  V.reset(); TLL.setDay('lead', 'afternoon', 'none'); V.advance(7 * 1440); const lm = (V.S.plants[k].daySent || []).filter((x) => x.rid === 'lead'); const crit = TLL.visits(k).find((v) => { const st = TLL.visitState(k, v); return st && st.critical && st.late; });
  check('v8 day', 'with the Lead\'s afternoon message off, late work on a Critical process is told the next morning, not dropped', lm.length > 0 && lm.every((x) => x.slot === 'morning') && !!crit && TLL.visitState(k, crit).leadTold === true && TLL.resetDay().ok);
  V.reset(); const rows = TLL.sent(k, { days: 7 }); const mail = rows.filter((x) => x.kind === 'digest');
  const w = TLL.would('vedanta', 7); const ww = w.filter((x) => x.fire && x.kind !== 'digest');
  check('v8 messages page', 'the forecast tells each firing at the severity it had then: an opening at its first severity, a step up at its own time', ww.length > 0 && ww.every((x) => ['now', 'up'].includes(x.step) && x.fire.at === x.at) && ww.filter((x) => x.step === 'now').every((x) => x.fire.lim != null));
  const back = V.returnToCommissioning(k, 'A pump is being replaced'); const real = TLL.sent(k, { days: 7 });
  check('v8 messages page', 'a plant that has been Live keeps the record of what was sent while it is set up again', back.ok && real.filter((x) => !x.quiet).length > 0 && V.wasLive(k));
  { const HOW = { whatsapp: 'WhatsApp', sms: 'SMS', call: 'phone call', email: 'email' }; const missing = []; let n = 0; UC.CLASSES.forEach((c) => UC.ROLES.forEach((ro) => UC.STEPS.forEach((st) => { if (c === 'caution' && st !== 'now') return; UC.waysOf(ro.id, st, c).forEach((w) => { if (!HOW[w]) return; n++; if (!MS.forIssue(st, c, w === 'email' && c === 'caution' ? 'morning email' : HOW[w], ro.id)) missing.push([c, ro.id, st, w].join('/')); }); })));
    if (missing.length) console.log('   no message for:', missing.join(' '));
    check('v8 ways', 'every way the User Center offers, for every role, severity and moment, has a message behind it', n > 100 && missing.length === 0); }
  check('v8 messages', 'dates are said the reader\'s way, roles have their words, and a reading\'s name is not said twice', MS.when(Date.UTC(2026, 9, 29, 2, 10), 'en') === 'Thu 29 Oct, 07:40' && MS.when(Date.UTC(2026, 9, 29, 2, 10), 'hi') === '29/10, 07:40' && MS.when(Date.UTC(2026, 9, 27, 2, 10), 'ta', true) === '27/10' && MS.role('Senior Lead', 'hi') === 'सीनियर लीड' && MS.role('Lead', 'en') === 'Lead' && MS.say('reading', 'en', { name: 'pH', value: 'pH 3.7', limit: 'pH 4.0' }) === 'pH 3.7, limit pH 4.0' && MS.dur(1, 'hi') === '1 घंटा' && MS.say('and_more', 'en', { list: 'A, B', n: 2 }) === 'A, B and 2 more' && ['ctl_work_late', 'ctl_work_twice_late'].every((id) => !MS.names(MS.get(id)).includes('due')));
}
/* v8, after the third review: the side paths */
V.reset(); {
  const k = 'manesar'; const TLL = g.V8TELL; const MS = g.V8MSG; const SV = g.V7SEV; const UA = g.V7UPALERT; const H = 3600000;
  const e = V.equipment(k)[0]; const it = V.issueTypes(e.typeName)[0] || V.issueTypes()[0];
  /* help is by level: an Operator's call reaches the Leads, then a Lead's the Senior Lead; a second call at a level adds nothing */
  const a = V.report(k, e.id, it.id, { band: 'major' }); const h1 = V.askHelp(k, a.id, 'Dheeraj Kumar', 'WhatsApp'); const h2 = V.askHelp(k, a.id, 'Kishore Reddy', 'WhatsApp'); const h3 = V.askHelp(k, a.id, 'Nagesh Patil', 'WhatsApp'); const hp = V.issue(k, a.id).told.filter((x) => x.step === 'help');
  check('v8 answer', 'each level is called once: a Lead\'s call after an Operator\'s still reaches the Senior Lead, and a second call at a level adds nothing', h1.ok && h1.told > 0 && h2.ok && h2.told > 0 && h3.already === true && hp.some((x) => x.role === 'Lead') && hp.some((x) => x.role === 'Senior Lead') && hp.every((x) => x.role !== 'Client viewer' && x.how !== 'email'));
  const em = V.report(k, e.id, it.id, { band: 'emergency' }); V.advance(10); V.askHelp(k, em.id, 'Dheeraj Kumar', 'WhatsApp'); V.advance(60); const st = V.issue(k, em.id).told.filter((x) => x.step === 'start');
  check('v8 answer', 'after an Operator\'s call for help on an Emergency only the Leads are spared "nobody has started it": the Senior Lead is still told on time', st.length > 0 && st.every((x) => x.role === 'Senior Lead') && st[0].at === V.issue(k, em.id).opened + H);
  /* a time made shorter while the reading is back inside tells nobody; the save itself settles what is due */
  V.reset(); V.advance(120); const before = V.issue(k, 'is_3h').told.length; const sv = SV.setLib('major', { start: 1, fix: 2 }); V.persist(); V.boot(); const o1 = V.advance(60);
  check('v8 change', 'a time made shorter tells nobody about a started issue whose reading is back inside its limits, on the save, on a reload or on the next move', sv.ok && sv.sent === 0 && V.issue(k, 'is_3h').told.length === before && o1.sentN === 0 && TLL.nextStep(k, V.issue(k, 'is_3h')).paused === true);
  SV.setLib('major', SV.DEF.major);
}
V.reset(); {
  const k = 'bawal'; const TLL = g.V8TELL; const H = 3600000;
  /* a plant being set up again: a step up tells nobody unless it is to Emergency, and no Caution list goes out */
  V.setLimits(k, 'sc_uf1_REC', 'below', { minor: 93, major: 90 }, { reason: 'tuned', note: 'for the check' }); let m = null; for (let i = 0; i < 30 && !m; i++) { V.advance(60); m = V.issues(k, {}).find((y) => /Recovery/.test(y.title) && y.status !== 'closed') || null; }
  const back = V.returnToCommissioning(k, 'Membrane change'); const n0 = m ? m.told.length : 0; for (let i = 0; i < 6; i++) V.advance(60); const mm = m ? V.issue(k, m.id) : null;
  check('v8 change', 'at a plant being set up again an issue that becomes more severe tells nobody (only an Emergency reaches the Leads), and the record says so', !!mm && back.ok && (mm.band !== 'major' || (mm.told.length === n0 && mm.log.some((l) => /Nobody was told: the plant is being set up/.test(l.text)))));
  /* an issue that opened during set-up joins the rules at go-live */
  V.reset(); V.setLimits(k, 'sc_uf1_REC', 'below', { major: 93.25 }, { reason: 'tuned', note: 'for the check' }); V.setMark(k, 'sc_uf1_REC', 'below', true, { reason: 'for the check' }); V.returnToCommissioning(k, 'Membrane change'); V.advance(60); const ce = V.issues(k, {}).find((y) => y.commissioning && y.status !== 'closed');
  const gl = V.goLive(k, { reason: 'Back in service', ackNoisy: true }); const t0 = V.now(); const after = ce ? V.issue(k, ce.id) : null; V.advance(61); const st = after ? V.issue(k, ce.id).told.filter((x) => x.step === 'start') : [];
  check('v8 change', 'an issue that opened while the plant was being set up joins the rules at go-live: its people are told once, and an Emergency nobody starts is told on time', !!ce && gl.ok && after.commissioning === false && after.told.some((x) => x.live && x.role === 'Operator') && after.bandAt === t0 && st.length > 0 && st.every((x) => x.at === t0 + H) && TLL.sent(k, { days: 7 }).some((x) => x.issueId === ce.id && x.entry.live && x.step === 'now'));
  const em = V.issues(k, {}).find((y) => y.band === 'emergency' && y.terms); const tm = em ? V.issueTerms(k, em.id) : null;
  check('v8 change', 'an issue that opened as an Emergency does not say its limit was changed when nothing was', !!tm && tm.changed === false);
}
V.reset(); {
  const k = 'manesar'; const TLL = g.V8TELL; const UA = g.V7UPALERT; const H = 3600000;
  /* an issue from an alert across readings follows the same rules, looked at each time the clock moves */
  const o = UA.offers(k).filter((x) => x.now && x.now.fires).find((x) => x.starts && x.starts.kind === 'issue'); if (o) { UA.decide(k, o.pid, 'applied'); UA.run(k); } const iu = () => V.S.plants[k].issues.find((i) => o && i.uaPid === o.pid);
  const opened = !!iu() && iu().told.length > 0 && iu().told.every((x) => x.s != null); V.advance(1440); const c1 = iu() && iu().status === 'closed' && iu().closedHow === 'reading' && !iu().told.some((x) => ['start', 'fix', 'twice'].includes(x.step));
  check('v8 steps', 'an issue from an alert across readings keeps its first message as sent, is not chased across a stretch nobody looked at, and closes when its condition no longer holds', opened && c1);
  /* a place whose late work was done is told again when it falls late another time, whatever the hour the work was done */
  V.reset(); const lead = () => [...new Set((V.S.plants[k].daySent || []).filter((x) => x.rid === 'lead' && x.vars.places.includes('@plant')).map((x) => x.at))];   /* the mornings on which the Leads were told of the plant's own round */ V.advance(22 * 60); const n1 = lead().length; V.advance(9 * 60); const r = V.doneTask ? V.doneTask(k, 's_logbook') : { ok: false }; V.advance(40 * 60); const n2 = lead().length;
  check('v8 day', 'a place whose late work is done is forgotten at once, so the Lead is told again when it falls late another time', n1 === 1 && (!r || r.ok !== false) && n2 === 2);
  /* a round over several processes has each of them as a place */
  const fake = { id: 'vx', plantLevel: false, up: null, tags: ['AT-1', 'AT-2'], jobs: [], due: V.now() - 50 * H, days: 1, left: [] }; const st = TLL.visitState(k, fake);
  check('v8 day', 'a round that goes over several processes counts each as a place, never two tags in one name', !!st && st.place === 't:AT-1');
}
V.reset();

/* ── v8: a plant's people are kept in the console: who, role, how each is reached, the language of their messages ── */
{
  V.reset(); const k = 'manesar'; const n0 = V.people(k).length; const P0 = V.people(k);
  check('v8 people', 'every person has a way and a language, and the starting people read English', P0.every((p) => ['whatsapp', 'sms', 'app'].includes(p.way) && p.lang === 'en') && P0.find((p) => p.name === 'Devid Toppo').way === 'sms' && P0.find((p) => p.name === 'Amit Rao').way === 'app');
  const bad = [V.savePerson(k, null, { name: '  ', role: 'l1' }), V.savePerson(k, null, { name: 'dheeraj kumar', role: 'l1' }), V.savePerson(k, null, { name: 'New One', role: 'boss' }), V.savePerson(k, null, { name: 'New One', role: 'l1', way: 'fax' }), V.savePerson(k, null, { name: 'New One', role: 'l1', lang: 'fr' }), V.savePerson(k, null, { name: 'New One', role: 'regular', admin: true }), V.savePerson(k, 'nobody', { name: 'New One' }), V.savePerson('nowhere', null, { name: 'New One', role: 'l1' })];
  check('v8 people', 'a person needs a name used once at the plant, a known role, way and language; a Client viewer is never a Site Admin', bad.every((r) => r && r.ok === false && !!r.error) && V.people(k).length === n0, JSON.stringify(bad.map((r) => r.ok)));
  const a = V.savePerson(k, null, { name: ' Lakshmi   Iyer ', role: 'l3', way: 'sms', lang: 'ta', admin: true }); const p = V.people(k).find((x) => x.id === a.id);
  check('v8 people', 'a person is added with a role, a way, a language and the Site Admin grant', a.ok && !!p && p.name === 'Lakshmi Iyer' && p.role === 'l3' && p.roleLabel === 'Lead' && p.grant === 'fullsite' && p.way === 'sms' && p.channel === 'SMS' && p.reachable && p.lang === 'ta' && V.people(k).length === n0 + 1, JSON.stringify(p));
  const tl = V.tellList(k, 'major', false, V.now()).filter((x) => x.who === 'Lakshmi Iyer');
  check('v8 people', 'the engine tells the new person the way they are reached, by their role', tl.length >= 1 && tl.some((x) => x.how === 'SMS') && !tl.some((x) => x.how === 'WhatsApp'), JSON.stringify(tl));
  check('v8 people', 'adding is on the Activity with the role, the way and the language', V.activity({ plant: k, limit: 3 }).some((x) => x.text === 'Added Lakshmi Iyer to the people of this plant: Lead and Site Admin, reached by SMS, reads Tamil'));
  const c = V.savePerson(k, a.id, { way: 'app', admin: false }); const p2 = V.people(k).find((x) => x.id === a.id);
  check('v8 people', 'a change keeps what was not given, and a person reached in the app only gets no WhatsApp, SMS or call', c.ok && p2.name === 'Lakshmi Iyer' && p2.role === 'l3' && p2.lang === 'ta' && !p2.grant && p2.way === 'app' && !p2.reachable && V.tellList(k, 'emergency', false, V.now()).filter((x) => x.who === 'Lakshmi Iyer').every((x) => !/whatsapp|sms|call/i.test(x.how)), JSON.stringify(V.tellList(k, 'emergency', false, V.now()).filter((x) => x.who === 'Lakshmi Iyer')));
  const la = V.activity({ plant: k, limit: 1 })[0];
  check('v8 people', 'a change says what it was before', /^Lakshmi Iyer: Lead, told in the app only, reads Tamil \(was Lead and Site Admin, reached by SMS, reads Tamil\)$/.test(la.text), la.text);
  const an = V.activity({ plant: k }).length; const same = V.savePerson(k, a.id, {});
  check('v8 people', 'saving with nothing changed writes nothing to the Activity', same.ok && V.activity({ plant: k }).length === an);
  const keep = V.savePerson(k, 'p4', { lang: 'hi' }); const p4 = V.people(k).find((x) => x.id === 'p4');
  check('v8 people', 'a People Admin keeps that grant when something else about them changes', keep.ok && p4.grant === 'people' && p4.lang === 'hi' && p4.way === 'whatsapp');
  const rm = V.removePerson(k, a.id); const rm2 = V.removePerson(k, a.id);
  check('v8 people', 'a person taken off the plant is told nothing more, and it is on the Activity', rm.ok && rm2.ok === false && V.people(k).length === n0 && !V.tellList(k, 'major', false, V.now()).some((x) => x.who === 'Lakshmi Iyer') && /^Took Lakshmi Iyer \(Lead\) off the people of this plant/.test(V.activity({ plant: k, limit: 1 })[0].text));
  /* a plant with nobody: the people added here are what lets it go Live */
  V.reset(); const before = V.checklist('vedanta').tracks.people; V.people('vedanta').forEach((x) => V.removePerson('vedanta', x.id)); const none = V.checklist('vedanta').tracks.people;
  V.savePerson('vedanta', null, { name: 'Op One', role: 'l1', way: 'whatsapp' }); V.savePerson('vedanta', null, { name: 'Lead One', role: 'l3', way: 'app' }); const half = V.checklist('vedanta').tracks.people;
  V.savePerson('vedanta', V.people('vedanta').find((x) => x.name === 'Lead One').id, { way: 'sms' }); const full = V.checklist('vedanta').tracks.people;
  check('v8 people', 'go live counts the people added here: an Operator and a Lead, each reached on WhatsApp or SMS', before.done === 2 && none.done === 0 && half.done === 1 && full.done === 2, JSON.stringify([before.done, none.done, half.done, full.done]));
  if (g.V7UC && g.V7UC.toldBy) { const t = g.V7UC.toldBy('l1', false); check('v8 people', 'what a person is told is read from the role\'s rows', /Opens/.test(t) && /Routine work/.test(t)); }
}
V.reset();

/* ── v8: Lead sign-off, on a step of a task or on the whole task ── */
{
  V.reset(); const k = 'manesar'; const cip = V.task(k, 's_mbr_cip'); const ids = cip.steps.map((s) => s.id); const ap = cip.steps.map((s, i) => (s.approve ? i : -1)).filter((i) => i >= 0);
  check('v8 sign-off', 'a task says which of its steps need the Lead, and whether the whole task does', ap.join() === '1,6' && cip.signoff === true && cip.sign === null && V.tasks(k).some((t) => t.steps.length && !t.steps.some((s) => s.approve) && !t.signoff), JSON.stringify(ap));
  const s1 = V.doTaskStep(k, cip.id, ids[0]); const s2 = V.doTaskStep(k, cip.id, ids[1], 'Nagesh Patil'); let t = V.task(k, cip.id);
  check('v8 sign-off', 'ticking a sign-off step pauses the task: it waits for the Lead, in the name of who did the step', s1.ok && !s1.waiting && s2.ok && s2.waiting === true && t.status === 'doing' && t.statusLabel === 'Waiting for the Lead' && !!t.sign && t.sign.stepId === ids[1] && t.sign.by === 'Nagesh Patil' && t.sign.at === V.now());
  const no = [V.doTaskStep(k, cip.id, ids[2]), V.doTaskStep(k, cip.id, ids[1]), V.doneTask(k, cip.id)];
  check('v8 sign-off', 'while it waits nothing more is ticked, nothing is un-ticked and it cannot be marked done', no.every((r) => r.ok === false && /Waiting for the Lead's sign-off/.test(r.error)) && V.task(k, cip.id).done.length === 2);
  const who = [V.signOff(k, cip.id, 'Dheeraj Kumar'), V.sendBack(k, cip.id, 'Amit Rao'), V.signOff(k, cip.id, 'Nobody Here')];
  check('v8 sign-off', 'only a Lead or a Senior Lead of the plant answers a sign-off', who.every((r) => r.ok === false) && !!V.task(k, cip.id).sign);
  const bk = V.sendBack(k, cip.id, 'Kishore Reddy', '  the photo does not   show the drum '); t = V.task(k, cip.id);
  check('v8 sign-off', 'sent back: the step is to be done again, with the Lead\'s words, and the task is the Operator\'s once more', bk.ok && bk.by === 'Kishore Reddy' && !t.sign && t.statusLabel === 'In progress' && t.done.map(String).join() === String(ids[0]) && t.back && t.back.stepId === ids[1] && t.back.note === 'the photo does not show the drum' && t.signLog.length === 1 && t.signLog[0].ok === false);
  V.doTaskStep(k, cip.id, ids[1]); const ok = V.signOff(k, cip.id); t = V.task(k, cip.id);
  check('v8 sign-off', 'signed off: the work goes on from the next step, and the wait and the sending back are gone', ok.ok && ok.done === false && ok.next === 3 && ok.by === 'Kishore Reddy' && !t.sign && !t.back && t.signed.map(String).join() === String(ids[1]) && t.status === 'doing' && t.signLog.length === 2 && t.signLog[1].ok === true && t.signLog[1].askedBy === 'Dheeraj Kumar');
  ids.slice(2, 6).forEach((id) => V.doTaskStep(k, cip.id, id)); const lastT = V.doTaskStep(k, cip.id, ids[6]); const h0 = V.task(k, cip.id).history.length;
  const fin = V.signOff(k, cip.id, 'Sunny Verma'); t = V.task(k, cip.id);
  check('v8 sign-off', 'a sign-off on the last step ends the task: it is done when the Lead signs, in their name, and nobody is asked twice', lastT.waiting === true && fin.ok && fin.done === true && !fin.waiting && t.status === 'upcoming' && !t.sign && t.signed.length === 0 && t.done.length === 0 && t.history.length === h0 + 1 && t.history[t.history.length - 1].signedBy === 'Sunny Verma' && t.lastDone === V.now());
  /* marked done from the console with a sign-off step nobody signed: it goes to the Lead whole */
  V.reset(); const d1 = V.doneTask(k, 's_mbr_cip'); t = V.task(k, 's_mbr_cip'); const d2 = V.signOff(k, 's_mbr_cip'); const t2 = V.task(k, 's_mbr_cip');
  check('v8 sign-off', 'a task marked done with a sign-off still owed is not done: it waits for the Lead, whole, and is done once signed', d1.ok && d1.waiting === true && !!t.sign && t.sign.whole === true && t.lastDone !== V.now() && d2.ok && d2.done === true && !t2.sign && t2.lastDone === V.now() && t2.history[t2.history.length - 1].signedBy === 'Kishore Reddy');
  /* a task with no sign-off is done at once, as before */
  V.reset(); const plain = V.tasks(k).find((x) => !x.signoff && !x.steps.some((s) => s.approve) && x.kind !== 'line'); const dp = V.doneTask(k, plain.id);
  check('v8 sign-off', 'a task that asks for no sign-off is done at once, as before', !!plain && dp.ok && !dp.waiting && !V.task(k, plain.id).sign && V.task(k, plain.id).lastDone === V.now());
  /* the whole task, set on the steps' own page */
  V.reset(); const pf = V.tasks(k).find((x) => x.flowId && x.steps.length && !x.signoff && !x.steps.some((q) => q.approve)); const F = pf ? g.CTL.flow(pf.flowId) : null; const plainId = pf ? pf.id : null;
  check('v8 sign-off', 'the sample has a task with steps and no sign-off to try the whole-task switch on', !!F);
  if (F) { F.signoff = true; V.touch && V.touch(); const tw = V.task(k, plainId); const w1 = V.doneTask(k, plainId); const tw2 = V.task(k, plainId); const bk2 = V.sendBack(k, plainId, null, ''); const tw3 = V.task(k, plainId); V.doneTask(k, plainId); const w2 = V.signOff(k, plainId); delete F.signoff; V.touch && V.touch();
    check('v8 sign-off', 'a sign-off on the whole task: after the last step it waits for the Lead, can be sent back, and is done only once signed', tw.signoff === true && w1.waiting === true && tw2.sign && tw2.sign.whole && tw2.lastDone !== V.now() && bk2.ok && !tw3.sign && tw3.back && tw3.back.whole && w2.ok && w2.done === true && V.task(k, plainId).lastDone === V.now()); }
  /* the day: work that waits for the Lead is not chased with the Operator, and is still open work */
  V.reset(); const TLL = g.V8TELL; const P = V.S.plants[k]; const vs0 = TLL.visits(k); const vv = vs0.find((v) => v.jobs.some((j) => j.id === 's_mbr_cip'));
  check('v8 sign-off', 'the sample has the visit of the task with a sign-off', !!vv);
  if (vv) { const js = vv.jobs; js.forEach((j) => { P.tasks[j.id].due = V.now() - 2 * 3600000; P.tasks[j.id].status = 'due'; }); V.touch && V.touch();
    js.filter((j) => j.id !== 's_mbr_cip').forEach((j) => { V.doneTask(k, j.id); if (V.task(k, j.id).sign) V.signOff(k, j.id); }); V.doTaskStep(k, 's_mbr_cip', 1); V.doTaskStep(k, 's_mbr_cip', 2);
    const v2 = TLL.visits(k).find((v) => v.jobs.some((j) => j.id === 's_mbr_cip')); const stt = TLL.visitState(k, v2);
    check('v8 sign-off', 'a place whose open work all waits for the Lead is still open work, so it can become late and the Lead is told', !!V.task(k, 's_mbr_cip').sign && !!stt && stt.open === true); }
}
V.reset();

const bad = results.filter((x) => !x).length;
console.log(`v77.test · ${results.length - bad}/${results.length} checks pass · RESULT: ${bad ? 'FAIL' : 'PASS'}`);
process.exit(bad ? 1 : 0);
