/* v7/10 · user/walk.js — a walkthrough for every fix, made from the fix flow's own steps.
   Nothing is filmed and nothing is written twice. For each step of a flow this file works out:
   - where it happens (the set: taken from the equipment the issue is on, else from the types the flow is written for);
   - which part it is about (from the words of the step, or the kind of reading it asks for);
   - what is done there (lock out, clean, turn, read, wait, photograph and so on, from the step's kind and its first verb);
   - how the picture has changed by then (locked out, stopped, filter lifted, rags cleared), carried from step to step.
   So a flow that is edited, or written tomorrow, has its walkthrough the moment it is saved, in step with its version.
   The person takes part: on some steps the picture stops and asks them to tap the part ("Where do you lock out?"), a few
   steps carry a quick check written for that flow (CHECKS), and a fix of three steps or more ends on "Which comes first?".
   window.US_WALK = { isFix, script, tile, html, open, reduce, host, mount, secs, CHECKS, PLAY_MS } */
(function () {
  'use strict';
  const W = window; const ART = () => W.US_ART;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const safe = (fn, d) => { try { const r = fn(); return r == null ? d : r; } catch (e) { return d; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plain = (h) => String(h == null ? '' : h).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const lc = (t) => String(t || '').toLowerCase();
  const PLAY_MS = 5600;            /* how long one step plays */

  /* ── where a fix happens ─────────────────────────────────────────────────────────────────────────────── */
  const FAMILY = [
    [/screen|rotary drum/i, 'screen', ''],
    [/blower|compressor/i, 'machine', 'blower'],
    [/mbbr|moving bed/i, 'basin', 'aer', { media: true }],
    [/diffuser|\bsbr\b|sequencing|cass|cyclic|aeration|activated sludge|\bmbr\b|bioreactor/i, 'basin', 'aer'],
    [/tube settl/i, 'basin', 'clar', { tubes: true }],
    [/clarif|flotation|floatation|grease|grit/i, 'basin', 'clar'],
    [/dosing/i, 'basin', 'dose'],
    [/anaerobic|digest/i, 'basin', 'dig'],
    [/agitator|mixer|mixing|floccul/i, 'basin', 'mix'],
    [/submersible|skeleton|sump/i, 'basin', 'sump'],
    [/softn|soften/i, 'vessel', 'soft'],
    [/ozon|\buv\b/i, 'vessel', 'ozone'],
    [/tonner/i, 'vessel', 'tonner'],
    [/acf|mgf|filtration|filter|membrane|^ro$|osmosis|cartridge|cyclone|evaporator|cooling|brine/i, 'vessel', 'filter'],
    [/valve/i, 'line', ''],
    [/pump|motor|cavitator|press|classifier/i, 'machine', 'pump'],
  ];
  const BY_FLOW = { f_ph_corr: ['basin', 'dose'], f_mixer_restart: ['basin', 'mix'], f_poly_jar_test: ['bench', ''], f_surge_mgmt: ['basin', 'sump'], f_float_check: ['basin', 'sump'], f_pump_lift: ['basin', 'sump'], f_probe_clean: ['basin', 'dose'], f_valve_check: ['line', ''], f_mcc_reset: ['panel', ''], f_power_restore: ['panel', ''] };
  const fam = (name) => FAMILY.find((f) => f[0].test(name)) || null;
  const allText = (flow) => lc(flow.name + ' ' + arr(flow.steps).map((s) => s.text).join(' '));
  function setFor(flow, ctx) {
    const by = BY_FLOW[flow.id]; if (by) return { set: by[0], v: by[1], opt: {} };
    const types = arr(flow.forTypes); let f = null;
    if (ctx && ctx.type && (!types.length || types.includes(ctx.type))) f = fam(ctx.type);
    if (!f) for (let i = 0; i < types.length && !f; i++) f = fam(types[i]);
    if (!f) { const t = allText(flow); f = /mcc|incomer|phase|\bdg\b|power|mains/.test(t) ? [0, 'panel', ''] : /valve/.test(t) ? [0, 'line', ''] : /probe|sensor/.test(t) ? [0, 'basin', 'dose'] : [0, 'machine', 'pump']; }
    return { set: f[1], v: f[2], opt: f[3] || {} };
  }
  /* a step done somewhere else: at the bench, or at the MCC */
  function stepSet(base, t) {
    if (base.set !== 'bench' && /\bsv30\b|jar test|in a jar|test n and p|microscop|settleab|\blab\b/.test(t)) return { set: 'bench', v: '', opt: {} };
    if (base.set !== 'panel' && /incomer|three phases|single phasing|earth.?fault|megger|voltage|nameplate|overload setting|\bdg\b/.test(t)) return { set: 'panel', v: '', opt: {} };
    return base;
  }

  /* ── which part a step is about: the first of the set's parts whose words the step uses ───────────────── */
  const PAT = {
    machine: [['isolator', /lock.?out|isolat|\bmcc\b|hang the tag/], ['reset', /reset|overload|relay|trip/], ['ammeter', /current|\bamps?\b/], ['filter', /filter|intake|strainer/], ['suction', /suction|strainer/], ['belt', /belt|pulley|tension|align/], ['coupling', /coupling|align/],
      ['bearing', /bearing|greas|lubric|\boil\b/], ['valve', /valve|air release|prim|\bvent\b|non-return|\bnrv\b/], ['gauge', /pressure|gauge/], ['motor', /motor|heat|smell|winding|insulation|ventilat|temperature/], ['casing', /shaft|by hand|impeller|rotor|lobe|casing|volute|silencer/], ['start', /start|\brun\b|stop/]],
    basin: [['isolator', /lock.?out|isolat/], ['reset', /reset|overload|trip/], ['ammeter', /current|\bamps?\b/], ['pump2', /second|standby|another pump/], ['probe', /\bprobe\b|dissolved oxygen|\bph\b|\borp\b|sensor/], ['float', /float/], ['level', /\blevel\b/], ['blanket', /blanket|sludge (depth|level|judge)/],
      ['waste', /wast(e|ing)|sludge age|mlss|\bras\b|return sludge|desludg|withdraw/], ['foam', /foam|scum|skim/], ['doser', /dos(e|ing)|hypo|bicarbonate|urea|\bdap\b|alkalin|nutrient|polymer|coagul|alum|lime|caustic|chemical|chlorin/], ['sieve', /sieve|retention/], ['media', /media|carrier|biofilm/],
      ['airvalve', /header|air valve/], ['diffuser', /diffus|bubble|air distribution|lateral|aerat|air (flow|supply|rate)|blower/], ['tubes', /tube|module|settler/], ['prop', /propeller|agitator|mixer|shaft|rags|impeller/], ['motor', /motor|gearbox|scraper|drive chain|skimmer/], ['pump', /pump|impeller|rags|seal|pedestal/],
      ['inlet', /inflow|inlet|influent|feed|load|bypass|divert|equalis|gate|source/], ['outlet', /outlet|effluent|launder|weir|overflow|carry.?over/], ['start', /start|panel|\brun\b|stop/]],
    screen: [['isolator', /lock.?out|isolat/], ['reset', /reset|overload|torque|trip/], ['timer', /timer|cycle|frequency|interval|differential|every \d/], ['level', /level|upstream|downstream|both sides|head.?loss/], ['drive', /drive|motor|chain|sprocket|gear|travel|limit switch|shear pin/],
      ['rake', /rake arm|rake teeth|comb|tines/], ['bars', /rake|screenings|debris|rags|chok|bar|clean|clear|blind/], ['skip', /skip|\bbin\b|conveyor|dispos/], ['start', /start|\brun\b|stop/]],
    panel: [['meters', /phase|volt|meter/], ['lamps', /earth|indicat|lamp|fault|alert/], ['relay', /overload setting|relay|nameplate|megger|current/], ['reset', /reset/], ['feeders', /start|in order|feeder/], ['dg', /\bdg\b|generator|mains|changeover|power|outage/], ['isolator', /lock.?out|isolat|breaker|incomer/]],
    line: [['card', /card|p&id|walk/], ['valve2', /valve/], ['source', /source/], ['dest', /destin/]],
    'vessel:filter': [['controller', /controller|counter|cycle|regenerat|timer/], ['outlet', /outlet|sample|\btap\b|rinse|hardness/], ['brine', /brine|salt/], ['gauge', /pressure|gauge|differential/], ['valve', /valve|isolate|vent|drain/], ['media', /media|cartridge|resin|membrane|element|lamp|sleeve/]],
    'vessel:ozone': [['reset', /reset|trip/], ['dryer', /dryer|dew/], ['trap', /trap|drain|moisture/], ['gauge', /output|ozone|watch/], ['start', /start/]],
    'vessel:tonner': [['mask', /mask|\bppe\b|upwind/], ['alarm', /alarm/], ['bottle', /ammonia|smoke/], ['gasket', /gasket|yoke|hammer/], ['valve', /valve/]],
    bench: [['cylinder', /sv30|settl|cylinder/], ['kit', /test kit|n and p|reagent/], ['jar', /jar|polymer|floc|stir|dose/], ['bottle', /sample|take/], ['clipboard', /record|log|note/]],
  };
  const CONTROL = { start: 1, reset: 1, isolator: 1, controller: 1, feeders: 1, pump2: 1 };
  const patKey = (sv) => (sv.set === 'vessel' ? 'vessel:' + (sv.v === 'ozone' || sv.v === 'tonner' ? sv.v : 'filter') : sv.set);
  const HOME = { machine: 'casing', basin: 'water', screen: 'bars', panel: 'meters', line: 'card', 'vessel:filter': 'vessel', 'vessel:ozone': 'cabinet', 'vessel:tonner': 'tonner', bench: 'jar' };
  const kindParts = (k) => { k = lc(k); return /current/.test(k) ? ['ammeter', 'relay'] : /level/.test(k) ? ['level', 'water'] : /blanket/.test(k) ? ['blanket'] : /pressure/.test(k) ? ['gauge'] : ['probe', 'blanket', 'outlet']; };
  function focusOf(sv, step, t, prev) {
    const pts = ART().parts(sv.set, sv.v); const pk = patKey(sv);
    if (step.type === 'reading' && step.sensorKind) { const k = kindParts(step.sensorKind).find((x) => pts[x]); if (k) return { p: k, own: true }; }
    if (sv.set === 'basin' && pts.probe && /\bDO\b/.test(step.text) && !/lock.?out/.test(t)) return { p: 'probe', own: true };
    const hit = (PAT[pk] || []).find(([k, re]) => pts[k] && re.test(t));
    if (hit) return { p: hit[0], own: true };
    if (prev && pts[prev] && !CONTROL[prev] && prev !== 'ammeter') return { p: prev, own: false };   /* still at the part the last step was about */
    return { p: HOME[pk], own: false };
  }

  /* ── what is done there: the step's kind first, then its first verb ───────────────────────────────────── */
  const V = (act, dir, words) => words.split(' ').map((w) => [w, [act, dir || null]]);
  const VERB = Object.fromEntries([].concat(
    V('stop', 'down', 'stop shut'), V('start', 'up', 'start restart run resume'), V('reset', null, 'reset'),
    V('clean', null, 'clean flush clear rake skim desilt hose wash brush remove descale scrape wipe purge backwash bump drain'),
    V('swap', null, 'replace fit repair install change rewind re-tension tension align grease lubricate tighten reseat fix seal rebuild overhaul renew provide cover reconnect service'),
    V('look', null, 'check inspect confirm ensure see look find identify review cross-check megger-test verify examine trace walk watch monitor compare expect consider investigate observe assess'),
    V('note', null, 'record log note'), V('read', null, 'measure test read'),
    V('turn', 'up', 'open turn rotate bypass'), V('turn', 'down', 'close throttle divert'),
    V('dial', 'up', 'raise increase lengthen speed restore return adjust set control balance equalise equalize correct improve maintain keep optimise tune trim'), V('dial', 'down', 'reduce decrease lower halve shorten slow limit'),
    V('dose', null, 'dose add spray seed reseed top inject apply use'), V('sample', null, 'take collect draw'), V('lift', null, 'lift pull withdraw'),
    V('tell', null, 'tell call inform report alert escalate'), V('wait', null, 'wait let hold allow leave'), V('photo', null, 'photograph')));
  function verbOf(text) {
    const first = (x) => { const w = (x.match(/^[a-z][a-z-]*/) || [''])[0]; return VERB[w] ? w : VERB[w.replace(/^re-/, '')] ? w.replace(/^re-/, '') : w.split('/')[0]; };
    let t = lc(text).replace(/^(if|when|where|once)\b[^,]*,\s*/, '').replace(/^(then|and|also|always|never|do not)\s+/, '');
    if (!VERB[first(t)]) t = t.replace(/^[^:]{0,28}:\s+/, '');           /* "Mechanical screens: shorten the cycle" */
    return first(t);
  }
  const VALVEY = { waste: 1, inlet: 1, airvalve: 1, valve: 1, doser: 1, outlet: 1, valve1: 1, valve2: 1, valve3: 1, trap: 1 };
  const LIFTS = { 'machine:blower': { filter: 1 }, 'basin:sump': { pump: 1, float: 1 } };
  const DIRTY = { filter: 1, suction: 1, diffuser: 1, sieve: 1, tubes: 1, float: 1, prop: 1, pump: 1, bars: 1, media: 1 };
  const HUD = { read: 1, wait: 1, photo: 1, tell: 1, sign: 1, note: 1, judge: 1, reset: 1 };

  function actOf(sv, step, t, foc) {
    const pts = ART().parts(sv.set, sv.v); const lifts = LIFTS[sv.set + ':' + sv.v] || {}; let p = foc.p; let act; let dir = null;
    const w = verbOf(step.text); const vb = VERB[w] || ['do', null];
    if (step.type === 'wait') act = 'wait';
    else if (step.type === 'reading') act = 'read';
    else if (step.type === 'question') act = 'judge';
    else if (/remove the lock.?out|unlock/.test(t)) act = 'unlock';
    else if (/lock.?out|hang the tag/.test(t)) act = 'lock';
    else if (/raise a repair|repair issue/.test(t) || (/tell the lead|tell the client/.test(t) && !foc.own)) act = 'tell';
    else if (/^photograph/.test(lc(step.text))) act = 'photo';
    else { act = vb[0]; dir = vb[1]; }
    if (act === 'note' && step.type !== 'reading' && !/record|log/.test(w)) act = 'look';
    if ((w === 'lift' || w === 'pull' || w === 'withdraw' || w === 'remove' || w === 'take') && lifts[p] && act !== 'lock') act = 'lift';
    if (w === 'lower' && lifts[p]) act = 'lower';
    if (act === 'lift' && !lifts[p]) act = 'do';
    if (act === 'lock' || act === 'unlock') p = pts.isolator ? 'isolator' : p;
    if (act === 'start' || act === 'stop') {
      if (VALVEY[p]) { dir = act === 'stop' ? 'down' : 'up'; act = 'turn'; } else if (!CONTROL[p] || (p === 'start' && act === 'stop')) p = act === 'stop' && pts.reset ? 'reset' : pts.start ? 'start' : pts.feeders ? 'feeders' : p;
    }
    if (act === 'reset' && pts.reset) p = 'reset';
    if (p === 'belt' && /tension|deflect/.test(t) && (act === 'look' || act === 'do')) act = 'press';
    return { act, dir, p };
  }

  /* ── the whole flow, step by step, with the picture carried forward ───────────────────────────────────── */
  const CACHE = {};
  function script(flow, ctx) {
    ctx = ctx || {}; let hsh = 0; arr(flow.steps).forEach((s) => { const t = `${s.type}|${s.text}|${s.sensorKind || ''}|${s.photo || ''}|${s.approve ? 1 : 0}`; for (let k = 0; k < t.length; k++) hsh = (hsh * 31 + t.charCodeAt(k)) | 0; });
    const key = [flow.id, flow.version || 1, ctx.type || '', arr(flow.steps).length, hsh, arr(flow.forTypes).join(',')].join('|');
    if (CACHE[key]) return CACHE[key];
    const A = ART(); const steps = arr(flow.steps); const base = setFor(flow, ctx); const all = allText(flow);
    /* 1. where, which part and what, for every step */
    const plan = []; let prev = null;
    steps.forEach((step, i) => { const t = lc(step.text); const sv = stepSet(base, t); const foc = focusOf(sv, step, t, plan[i - 1] && plan[i - 1].sv.set === sv.set ? prev : null); const a = actOf(sv, step, t, foc); prev = a.p; plan.push({ sv, t, own: foc.own || a.p !== foc.p, act: a.act, dir: a.dir, p: a.p }); });
    /* 2. the picture as the fix finds it */
    const ST = {}; const st0 = (sv) => { const k = sv.set + ':' + sv.v; if (ST[k]) return ST[k];
      const firstStop = plan.find((x) => x.sv.set === sv.set && (x.act === 'stop' || x.act === 'lock' || x.act === 'start')); const off = /trip|restart|reset|power|restore|not running/.test(lc(flow.name) + ' ' + lc(flow.id)) && !(firstStop && firstStop.act === 'stop');
      const s = { run: off ? 'off' : 'on', lock: 'no', flags: {}, dirt: {} };
      plan.forEach((x) => { if (x.sv.set === sv.set && (x.act === 'clean' || x.act === 'swap') && DIRTY[x.p]) s.dirt[x.p] = 'yes'; });
      const f = s.flags;
      if (sv.set === 'basin') { if (/foam|scum/.test(all)) f.foam = 'yes'; if (sv.v === 'clar' && /blanket/.test(all)) f.bhigh = 'yes'; if (sv.v === 'sump' && /level|surge|inflow|flood|overflow|float/.test(all)) f.high = 'yes'; if (sv.v === 'dose' || /dos(e|ing)/.test(all)) f.dosing = sv.v === 'dose' ? 'yes' : 'no'; }
      if (sv.set === 'line' && /wrong|closed|position/.test(all)) f.wrong = 'yes';
      if (sv.set === 'vessel' && sv.v === 'tonner' && /leak/.test(all)) f.leak = 'yes';
      if (sv.set === 'vessel' && sv.v === 'ozone') { if (/trip/.test(all)) f.trip = 'yes'; if (/dew|moisture/.test(all)) f.wet = 'yes'; }
      if (sv.set === 'panel') { if (/trip|reset|overload|earth/.test(all)) f.trip = 'yes'; if (/power|\bdg\b|outage/.test(all)) { f.nopower = 'yes'; s.run = 'off'; } }
      if ((sv.set === 'machine' || sv.set === 'screen') && /trip|overload/.test(all)) f.trip = 'yes';
      if (sv.set === 'machine' && /heat|temperature|hot\b/.test(lc(flow.name))) f.hot = 'yes';
      if (sv.set === 'bench') s.run = 'on';
      ST[k] = s; return s; };
    const snap = (s) => ({ run: s.run, lock: s.lock, flags: Object.assign({}, s.flags), dirt: Object.assign({}, s.dirt) });
    const settle = (s) => { if (s.run === 'up') s.run = 'on'; if (s.run === 'down') s.run = 'off'; if (s.lock === 'in') s.lock = 'on'; if (s.lock === 'out') s.lock = 'no';
      [s.flags, s.dirt].forEach((m) => Object.keys(m).forEach((k) => { if (m[k] === 'in') m[k] = 'yes'; if (m[k] === 'out') m[k] = 'no'; })); ['vent', 'rinse', 'drain', 'bottle'].forEach((k) => { if (s.flags[k] === 'yes') s.flags[k] = 'out'; }); };
    /* 3. what each step changes */
    const shots = plan.map((x, i) => { const step = steps[i]; const s = st0(x.sv); const f = s.flags; const lifted = Object.keys(f).filter((k) => /^out:/.test(k) && f[k] === 'yes');
      const starts = x.act === 'start' || x.act === 'unlock' || (/\b(re)?starts?\b|\bresume\b/.test(x.t) && !/^if\b/.test(x.t) && ['read', 'reset', 'lift', 'look', 'do'].includes(x.act));
      if (x.act === 'lock') { s.lock = 'in'; if (s.run === 'on') s.run = 'down'; }
      if (x.act === 'unlock') { if (s.lock === 'on') s.lock = 'out'; else { x.act = 'look'; x.p = HOME[patKey(x.sv)]; x.own = false; } }
      if (x.act === 'stop' && s.run === 'on') s.run = 'down';
      if (starts) { if (s.run === 'off') s.run = 'up'; if (s.lock === 'on') s.lock = 'out'; lifted.forEach((k) => { f[k] = 'out'; }); if (f.high === 'yes' && x.sv.v === 'sump') f.high = 'out'; }
      if ((x.act === 'clean' || x.act === 'swap') && s.dirt[x.p] === 'yes') s.dirt[x.p] = 'out';
      if (x.act === 'clean' && x.p === 'foam' && f.foam === 'yes') f.foam = 'out';
      if (x.act === 'lift') f['out:' + x.p] = 'in';
      if (x.act === 'lower' && f['out:' + x.p] === 'yes') f['out:' + x.p] = 'out';
      if (x.act === 'dose') { if (f.dosing !== 'yes') f.dosing = 'in'; if (x.sv.set === 'bench') f.floc = 'in'; }
      if (x.act === 'dial' && x.p === 'doser' && f.dosing !== 'yes') f.dosing = 'in';
      if (x.act === 'sample' && x.sv.set === 'bench') f.settle = 'in';
      if (x.sv.set === 'bench' && x.p === 'cylinder' && !f.settle) f.settle = 'in';
      if (x.sv.set === 'bench' && x.p === 'kit') f.kit = 'in';
      if (x.act === 'wait') { if (f.bhigh === 'yes') f.bhigh = 'out'; if (f.high === 'yes') f.high = 'out'; }
      if (x.act === 'turn' || x.act === 'dial') { if (x.sv.set === 'line' && f.wrong === 'yes') f.wrong = 'out'; if (x.sv.set === 'machine' && x.sv.v === 'pump' && x.p === 'valve') f.vent = 'in'; if (x.sv.v === 'tonner' && x.p === 'valve' && f.leak === 'yes') f.leak = 'out'; }
      if (x.act === 'reset' && f.trip === 'yes') f.trip = 'out';
      if (x.sv.set === 'panel' && x.p === 'feeders') f.order = 'in';
      if (x.sv.set === 'panel' && x.p === 'dg') { if (f.nopower === 'yes') f.nopower = 'out'; f.dg = 'yes'; }
      if (x.sv.v === 'tonner' && x.p === 'mask' && !f.mask) f.mask = 'in';
      if (x.sv.v === 'tonner' && x.p === 'bottle') f.bottle = 'in';
      if (x.sv.v === 'ozone' && (x.p === 'trap' || x.p === 'dryer')) { f.drain = 'in'; if (f.wet === 'yes') f.wet = 'out'; }
      if (patKey(x.sv) === 'vessel:filter' && x.p === 'outlet') f.rinse = 'in';
      if (x.sv.v === 'soft' && x.p === 'brine' && /top up/.test(x.t)) f.salt = 'in';
      const extra = HUD[x.act] ? null : step.approve ? 'sign' : /tell the lead|tell the client/.test(x.t) ? 'tell' : null;
      const sh = { i, set: x.sv.set, v: x.sv.v, opt: x.sv.opt, focus: x.p, own: x.own, act: x.act, dir: x.dir, extra, st: snap(s), zoom: ['water', 'vessel', 'tonner', 'cabinet', 'feeders', 'meters'].includes(x.p) ? 1.3 : 1.75 };
      settle(s); return sh; });
    /* 4. where the person takes part */
    const moments = {}; const lab = (sh) => safe(() => A.LABEL[sh.set][sh.focus], null); const checks = CHECKS[flow.id] || {};
    const canTap = (sh) => !!lab(sh) && sh.own && !['wait', 'tell', 'sign', 'note', 'judge', 'photo', 'sample'].includes(sh.act);
    const want = []; const add = (sh) => { if (sh && !want.includes(sh.i) && !checks[sh.i + 1] && want.length < (steps.length <= 2 ? 1 : 2)) want.push(sh.i); };
    add(shots.find((sh) => sh.act === 'lock' && canTap(sh))); add(shots.find((sh) => sh.act === 'read' && steps[sh.i].sensorKind && canTap(sh))); add(shots.find((sh) => canTap(sh) && sh.act !== 'do'));
    want.forEach((i) => { const sh = shots[i]; const pts = A.parts(sh.set, sh.v); const f = pts[sh.focus]; const names = A.LABEL[sh.set];
      const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); const pool = Object.keys(names).filter((k) => pts[k] && k !== sh.focus && far(pts[k], f) >= 58);
      const picks = []; pool.sort((a, b) => far(pts[b], f) - far(pts[a], f)); if (pool[0]) picks.push(pool[0]);
      const second = pool.filter((k) => k !== picks[0] && far(pts[k], pts[picks[0]]) >= 58 && names[k] !== names[picks[0]])[0]; if (second) picks.push(second);
      if (!picks.length) return;
      const spots = [sh.focus].concat(picks).sort((a, b) => (pts[a][0] - pts[b][0]) || (pts[a][1] - pts[b][1])).map((p) => ({ p, label: names[p], ok: p === sh.focus }));
      moments[i] = { kind: 'tap', q: sh.act === 'lock' ? 'Where do you lock out?' : sh.act === 'read' ? 'Where is this reading taken?' : 'Where is this step done?', spots, hint: sh.act === 'lock' ? 'Lock out at the isolator, before touching the equipment.' : '' }; });
    Object.keys(checks).forEach((n) => { const i = +n - 1; if (steps[i]) moments[i] = Object.assign({ kind: 'pick' }, checks[n]); });
    let end = null;
    if (steps.length >= 3) { const a = shots.findIndex((sh) => sh.act === 'lock'); const x = a >= 0 && a < steps.length - 1 ? a : 0; const y = a >= 0 && a < steps.length - 1 ? a + 1 : steps.length - 1;
      const flip = (flow.id.length + steps.length) % 2 === 1; end = { opts: flip ? [y, x] : [x, y], ok: flip ? 1 : 0, first: x }; }
    return (CACHE[key] = { shots, moments, end, n: steps.length });
  }
  /* a quick check written for one step of one flow. The words are the library's own: shown in English, marked, until translated */
  const CHECKS = {
    f_motor_trip: { 5: { q: 'The overload trips again after one reset. What now?', opts: ['Reset it again', 'Stop and raise a repair'], ok: 1, why: 'A second trip is a repair, not a reset.' } },
    f_pump_lift: { 2: { q: 'How many people lift the pump?', opts: ['One', 'Two'], ok: 1, why: 'Two people: one guides the pump on the rails.' } },
    f_cl_leak: { 1: { q: 'What comes before going in?', opts: ['Canister mask on', 'Close the tonner valve'], ok: 0, why: 'Mask first. Everyone else stays out and upwind.' } },
    f_bulking_control: { 4: { q: 'Where does the hypochlorite go?', opts: ['Into the basin', 'Into the return sludge line'], ok: 1, why: 'Only the return sludge line. Never the basin.' } },
    f_foam_control: { 2: { q: 'Where does the skimmed foam go?', opts: ['To the scum pit', 'Back to the basin'], ok: 0, why: 'To the scum pit. Returned foam comes straight back.' } },
    f_mcc_reset: { 3: { q: 'When do you reset?', opts: ['Straight away', 'Once, after the cause is known'], ok: 1, why: 'Once only, and only after the cause is known.' } },
    f_blower: { 5: { q: 'How far should the belt give under your thumb?', opts: ['About 10 mm', 'About 40 mm'], ok: 0, why: '10 mm. More than that and the belt is slipping.' } },
    f_power_restore: { 2: { q: 'What do you restart first?', opts: ['Dosing', 'Pumps'], ok: 1, why: 'Pumps, then blowers, then dosing.' } },
    f_poly_jar_test: { 2: { q: 'How is the polymer added?', opts: ['All at once', 'In steps, stirring each time'], ok: 1, why: 'In steps, so you see the dose where flocs form.' } },
  };

  /* a flow is walked through when a root cause names it as its fix, or the library files it under Fix */
  function isFix(flow, causes) { return !!flow && flow.kind !== 'diagnostic' && arr(flow.steps).length > 0 && (flow.use === 'fix' || arr(causes).some((c) => c && c.fix === flow.id)); }
  function secs(flow, ctx) { const sc = script(flow, ctx); return Math.round((sc.n * PLAY_MS / 1000 + Object.keys(sc.moments).length * 4 + (sc.end ? 4 : 0)) / 5) * 5; }
  const long = (L, s) => (s < 90 ? L.T('About {n} seconds', { n: s }) : L.T('About {t}', { t: L.durMin(Math.round(s / 60)) }));

  /* ── the words a scene carries, and the scene itself ─────────────────────────────────────────────────── */
  function shotOf(flow, i, L, ctx, phase, Wk) {
    const sc = script(flow, ctx); const sh = sc.shots[i]; const step = flow.steps[i]; const m = sc.moments[i]; const lab = {};
    if (sh.act === 'wait') lab.main = step.minutes ? plain(L.durMin(step.minutes)) : '';
    if (sh.act === 'read') lab.main = step.sensorKind ? plain(safe(() => ctx.unitOf(step.sensorKind), '') || '') : '';
    if (sh.act === 'tell' || sh.act === 'sign' || sh.extra) lab.main = plain(L.T('Lead'));
    const o = Object.assign({}, sh, { phase, lab, tag: (ctx && ctx.tag) || '' });
    if (phase === 'q' && m && m.kind === 'tap') o.spots = m.spots.map((p) => ({ p: p.p, label: plain(L.T(p.label)), miss: !!(Wk && Wk.miss && Wk.miss[p.p]), hit: !!(Wk && Wk.tries >= 2 && p.ok) }));
    return o;
  }
  const IC = {
    play: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    again: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.2-5.1M5 4.5v4h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    hand: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10l5.2 1.2a2 2 0 0 1 1.5 2.3l-.8 4.3A3 3 0 0 1 15 20h-3.2a3 3 0 0 1-2.4-1.2L6 14.2a1.4 1.4 0 0 1 2.1-1.8z" fill="currentColor"/></svg>',
    ok: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const needs = (L, s) => [s.photo === 'required' ? L.T('A photo is needed') : s.photo ? L.T('Photo (optional)') : '', s.type === 'reading' ? L.T('Enter the reading') : '', s.type === 'question' ? L.T('Answer yes or no') : '', s.type === 'wait' && s.minutes ? L.T('Wait {n} minutes', { n: esc(s.minutes) }) : '', s.approve ? L.T('The Lead signs this step') : ''].filter(Boolean);

  /* the small picture on a fix step that opens the walkthrough */
  function tile(flow, i, L, ctx) {
    const sc = script(flow, ctx); const m = sc.moments[i]; const pic = ART().scene(Object.assign(shotOf(flow, i, L, ctx, m ? 'q' : 'end', null), { spots: [], quiet: true }));   /* the picture as the step finds it: it does not give the tap away */
    return `<div class="us-wkt"><button type="button" class="us-wkt-b" data-act="wt-open" data-mode="one"><span class="us-wkt-pic wt-still${m ? '' : ' wt-end'}">${pic}<span class="us-wkt-play">${IC.play}</span></span>`
      + `<span class="us-wkt-t"><b>${L.T('Watch this step')}</b><span class="us-wkt-s">${L.T('About {n} seconds', { n: Math.round(PLAY_MS / 1000) })}${m ? ` · ${L.T('You take part')}` : ''}</span></span></button>`
      + (sc.n > 1 ? `<button type="button" class="us-lnk us-wkt-all" data-act="wt-open" data-mode="all">${L.T('Watch the whole fix')} · ${L.T('{n} steps', { n: sc.n })} · ${long(L, secs(flow, ctx))}</button>` : '') + '</div>';
  }

  /* the player */
  function html(flow, Wk, L, ctx, o) {
    o = o || {}; const sc = script(flow, ctx); const n = sc.n; const i = Math.max(0, Math.min(Wk.i, n - 1)); const step = flow.steps[i]; const m = sc.moments[i];
    const segs = `<div class="wt-segs" role="tablist" aria-label="${L.T('Steps')}">${flow.steps.map((s, k) => `<button type="button" role="tab" class="wt-seg${Wk.fin || k < i ? ' is-done' : k === i ? ' is-on' : ''}" data-act="wt-go" data-i="${k}" aria-selected="${!Wk.fin && k === i}" aria-label="${L.T('Step {n} of {m}', { n: k + 1, m: n })}"><span></span></button>`).join('')}</div>`;
    const head = `<div class="wt-head"><span class="wt-ttl">${L.N(String(flow.name).replace(/^Fix:\s*/i, ''))}</span>${o.noClose ? '' : `<button type="button" class="wt-ib" data-act="wt-x" aria-label="${L.T('Close')}">${IC.x}</button>`}</div>`;
    if (Wk.fin) {
      const e = sc.end; const pk = Wk.endPick; const right = e && pk === e.ok;
      const check = e ? `<div class="wt-mo"><p class="wt-mo-k">${IC.hand}<span>${L.T('Quick check')}</span></p><p class="wt-mo-q">${L.T('Which comes first?')}</p><div class="wt-opts">${e.opts.map((si, k) => `<button type="button" class="wt-opt${pk === k ? (k === e.ok ? ' is-ok' : ' is-no') : ''}" data-act="wt-end-pick" data-k="${k}" aria-pressed="${pk === k}">${L.N(flow.steps[si].text)}</button>`).join('')}</div>${pk == null ? '' : `<p class="wt-fb ${right ? 'is-ok' : 'is-no'}" role="status">${right ? IC.ok : ''}${L.T(right ? 'Right. That is step {n}.' : 'Not yet. Step {n} comes first.', { n: e.first + 1 })}</p>`}</div>` : '';
      return `<section class="us-wk is-fin${o.still ? ' wt-still' : ''}" role="dialog" aria-modal="true" aria-label="${L.T('Walkthrough')}" data-wk><div class="wt-top">${segs}${head}</div><div class="wt-finb"><div class="wt-fin-i">${IC.ok}</div><h3>${L.T('That is the whole fix.')}</h3><p>${L.T('{n} steps', { n })} · ${L.N(String(flow.name).replace(/^Fix:\s*/i, ''))}</p>${check}</div>`
        + `<div class="wt-ctl wt-ctl-2"><button type="button" class="us-btn wt-b" data-act="wt-again">${IC.again} ${L.T('Watch again')}</button>${o.noClose ? '' : `<button type="button" class="us-btn us-primary" data-act="wt-x">${L.T('Back to the fix')}</button>`}</div></section>`;
    }
    const phase = Wk.idle ? 'end' : Wk.phase; const q = phase === 'q' && m;
    const pic = ART().scene(Wk.idle && m ? Object.assign(shotOf(flow, i, L, ctx, 'q', null), { spots: [], quiet: true }) : shotOf(flow, i, L, ctx, q ? 'q' : phase, Wk));
    const chips = needs(L, step).map((t) => `<span class="wt-chip">${t}</span>`).join('');
    let mo = '';
    if (q && m.kind === 'tap') {
      const fb = Wk.tries >= 2 ? `<p class="wt-fb is-show" role="status">${L.T('It is here. Tap it to go on.')}</p>` : Wk.tries ? `<p class="wt-fb is-no" role="status">${L.T('Not there. Look again.')}${m.hint ? ' ' + L.T(m.hint) : ''}</p>` : '';
      mo = `<div class="wt-mo"><p class="wt-mo-k">${IC.hand}<span>${L.T('Your turn')}</span></p><p class="wt-mo-q">${L.T(m.q)}</p><p class="wt-mo-s">${L.T('Tap it in the picture, or pick its name.')}</p><div class="wt-opts wt-opts-n">${m.spots.map((p, k) => `<button type="button" class="wt-opt${Wk.miss && Wk.miss[p.p] ? ' is-no' : Wk.tries >= 2 && p.ok ? ' is-ok' : ''}" data-act="wt-tap" data-p="${esc(p.p)}"${Wk.miss && Wk.miss[p.p] ? ' disabled' : ''}><span class="wt-opt-n">${k + 1}</span>${L.T(p.label)}</button>`).join('')}</div>${fb}</div>`;
    }
    if (q && m.kind === 'pick') {
      const fb = Wk.tries ? `<p class="wt-fb is-no" role="status">${L.T('Not that one.')} ${L.N(m.why)}</p>` : '';
      mo = `<div class="wt-mo"><p class="wt-mo-k">${IC.hand}<span>${L.T('Quick check')}</span></p><p class="wt-mo-q">${L.N(m.q)}</p><div class="wt-opts">${m.opts.map((t, k) => `<button type="button" class="wt-opt${Wk.miss && Wk.miss[k] ? ' is-no' : ''}" data-act="wt-pick" data-k="${k}"${Wk.miss && Wk.miss[k] ? ' disabled' : ''}>${L.N(t)}</button>`).join('')}</div>${fb}</div>`;
    }
    const good = !q && m && Wk.done[i] && Wk.good ? `<p class="wt-fb is-ok" role="status">${IC.ok}${L.T('Right.')}${m.kind === 'pick' ? ' ' + L.N(m.why) : ''}</p>` : '';
    const zones = q ? '' : `<button type="button" class="wt-zone wt-zone-l" data-act="wt-prev" aria-label="${L.T('Previous step')}"${i === 0 ? ' disabled' : ''}></button><button type="button" class="wt-zone wt-zone-r" data-act="wt-next" aria-label="${L.T('Next step')}"></button>`;
    const big = Wk.idle ? `<button type="button" class="wt-start" data-act="wt-start" aria-label="${L.T('Play')}">${IC.play}</button>` : !q && phase === 'play' ? `<span class="wt-big" aria-hidden="true">${i + 1}</span>` : '';
    const ended = phase === 'end' && !Wk.idle;
    const ctl = ended && Wk.mode === 'one'
      ? `<div class="wt-ctl wt-ctl-2"><button type="button" class="us-btn wt-b" data-act="wt-again">${IC.again} ${L.T('Watch again')}</button>${o.noClose ? `<button type="button" class="us-btn us-primary" data-act="wt-next">${L.T('Next step')}</button>` : `<button type="button" class="us-btn us-primary" data-act="wt-x">${L.T('Back to the step')}</button>`}</div>`
      : `<div class="wt-ctl"><button type="button" class="wt-ib" data-act="wt-prev" aria-label="${L.T('Previous step')}"${i === 0 ? ' disabled' : ''}>${IC.prev}</button>${q ? `<span class="wt-hold">${L.T('Waiting for you')}</span>` : ended ? `<button type="button" class="wt-pp" data-act="wt-again" aria-label="${L.T('Watch again')}">${IC.again}</button>` : `<button type="button" class="wt-pp" data-act="${Wk.idle ? 'wt-start' : 'wt-pause'}" aria-label="${L.T(Wk.paused || Wk.idle ? 'Play' : 'Pause')}" aria-pressed="${!!Wk.paused}">${Wk.paused || Wk.idle ? IC.play : IC.pause}</button>`}<button type="button" class="wt-ib" data-act="wt-next" aria-label="${L.T('Next step')}">${IC.next}</button></div>`;
    return `<section class="us-wk is-${q ? 'q' : phase}${Wk.paused ? ' is-paused' : ''}${o.still || Wk.idle || ended ? ' wt-still' : ''}${ended || Wk.idle ? ' wt-end' : ''}" role="dialog" aria-modal="true" aria-label="${L.T('Walkthrough')}" data-wk style="--wt-d:${PLAY_MS}ms">`
      + `<div class="wt-top">${segs}${head}</div><div class="wt-stage">${pic}${zones}${big}</div>`
      + `<div class="wt-cap"><p class="wt-n">${L.T('Step {n} of {m}', { n: i + 1, m: n })}${chips}</p><p class="wt-text">${L.N(step.text)}</p>${mo}${good}</div>${ctl}</section>`;
  }

  /* ── what a tap does to the player ───────────────────────────────────────────────────────────────────── */
  const phaseAt = (Wk, sc, i) => (sc.moments[i] && !Wk.done[i] ? 'q' : 'play');
  const to = (Wk, sc, i) => { Wk.i = i; Wk.fin = false; Wk.tries = 0; Wk.miss = null; Wk.good = false; Wk.paused = false; Wk.left = null; Wk.phase = phaseAt(Wk, sc, i); };
  function open(flow, i, mode, ctx, o) { const sc = script(flow, ctx); const Wk = { id: flow.id, i: 0, mode: mode === 'all' ? 'all' : 'one', phase: 'play', done: {}, miss: null, tries: 0, good: false, paused: false, fin: false, endPick: null, left: null, idle: !!(o && o.idle) }; to(Wk, sc, Math.max(0, Math.min(mode === 'all' ? 0 : i || 0, sc.n - 1))); return Wk; }
  /* returns 'draw' (show it again), 'class' (only paused or not changed), 'close', or null */
  function reduce(Wk, flow, ctx, name, d) {
    const sc = script(flow, ctx); d = d || {}; const n = sc.n; const m = sc.moments[Wk.i];
    if (name === 'wt-x') return 'close';
    if (name === 'wt-start') { Wk.idle = false; to(Wk, sc, Wk.i); return 'draw'; }
    if (name === 'wt-tap' || name === 'wt-pick') {
      if (Wk.fin || Wk.phase !== 'q' || !m) return null;
      const ok = m.kind === 'tap' ? name === 'wt-tap' && m.spots.some((p) => p.ok && p.p === d.p) : name === 'wt-pick' && +d.k === m.ok;
      if (ok) { Wk.done[Wk.i] = true; Wk.good = true; Wk.miss = null; Wk.phase = 'play'; Wk.left = null; return 'draw'; }
      const k = m.kind === 'tap' ? d.p : +d.k; if (m.kind === 'tap' && !m.spots.some((p) => p.p === k)) return null;
      Wk.miss = Object.assign({}, Wk.miss); Wk.miss[k] = true; Wk.tries++; return 'draw';
    }
    if (name === 'wt-end-pick') { if (!Wk.fin || !sc.end) return null; Wk.endPick = +d.k; return 'draw'; }
    if (name === 'wt-pause') { if (Wk.fin || Wk.phase !== 'play') return null; Wk.paused = !Wk.paused; return 'class'; }
    if (name === 'wt-again') { if (Wk.fin) { Wk.endPick = null; to(Wk, sc, 0); } else { Wk.phase = 'play'; Wk.paused = false; Wk.left = null; Wk.good = false; } return 'draw'; }
    if (name === 'wt-go') { const k = +d.i; if (!(k >= 0 && k < n)) return null; to(Wk, sc, k); return 'draw'; }
    if (name === 'wt-prev') { if (Wk.fin) { to(Wk, sc, n - 1); return 'draw'; } if (Wk.i === 0) return null; to(Wk, sc, Wk.i - 1); return 'draw'; }
    if (name === 'wt-next' || name === 'wt-auto') {
      if (Wk.fin) return null;
      if (name === 'wt-auto' && (Wk.phase !== 'play' || Wk.paused)) return null;
      if (name === 'wt-auto' && Wk.mode === 'one') { Wk.phase = 'end'; return 'draw'; }
      if (Wk.i < n - 1) { to(Wk, sc, Wk.i + 1); return 'draw'; }
      if (Wk.mode === 'all' || name === 'wt-next') { Wk.fin = true; Wk.paused = false; return 'draw'; }
      Wk.phase = 'end'; return 'draw';
    }
    return null;
  }

  /* the clock behind a player that is on screen: plays a step for PLAY_MS, then moves on. o = { wk(), flow(), ctx(), draw(), root(), close(), still } */
  function host(o) {
    let timer = null; const now = () => Date.now(); const stop = () => { if (timer) clearTimeout(timer); timer = null; };
    function arm() {
      stop(); const Wk = o.wk(); if (!Wk || o.still || Wk.idle || Wk.paused || Wk.fin || Wk.phase !== 'play') return;
      const left = Wk.left != null ? Wk.left : PLAY_MS; Wk.t0 = now() - (PLAY_MS - left); Wk.left = null;
      timer = setTimeout(() => { timer = null; const cur = o.wk(); if (!cur) return; if (reduce(cur, o.flow(), o.ctx(), 'wt-auto')) o.draw(); }, left);
    }
    function act(name, d) {
      const Wk = o.wk(); if (!Wk) return; const was = Wk.paused; const r = reduce(Wk, o.flow(), o.ctx(), name, d);
      if (r === 'close') { stop(); o.close(); return; }
      if (r === 'class') { const el = safe(() => o.root(), null);
        if (Wk.paused && !was) { Wk.left = Math.max(300, PLAY_MS - (now() - (Wk.t0 || now()))); stop(); if (el && el.classList) el.classList.add('is-paused'); else o.draw(); }
        else if (el && el.classList) { el.classList.remove('is-paused'); arm(); } else o.draw();
        const b = el && el.querySelector ? el.querySelector('.wt-pp') : null; if (b) { b.innerHTML = Wk.paused ? IC.play : IC.pause; b.setAttribute('aria-pressed', String(!!Wk.paused)); }
        return; }
      if (r === 'draw') o.draw();
    }
    return { arm, act, stop };
  }

  /* a player on its own (the console's flow page, the review page): the same pictures, with English words unless told otherwise */
  const EN = { lang: 'en', miss: 0, T: (t, v) => { let s = esc(t); if (v) Object.keys(v).forEach((k) => { s = s.split('{' + k + '}').join(v[k]); }); return s; }, N: (t) => esc(t), durMin: (m) => (m < 60 ? `${m} min` : m % 1440 === 0 ? `${m / 1440} ${m === 1440 ? 'day' : 'days'}` : `${Math.round(m / 6) / 10} ${m === 60 ? 'hour' : 'hours'}`) };
  function mount(el, flow, o) {
    o = o || {}; let F = flow; let ctx = o.ctx || {}; let Wk = open(F, o.i || 0, o.mode || 'all', ctx, { idle: o.idle !== false });
    const L = () => (typeof o.L === 'function' ? o.L() : o.L) || EN;
    const H = host({ wk: () => Wk, flow: () => F, ctx: () => ctx, still: !!o.still, root: () => el.querySelector('.us-wk'), close: () => { if (o.onClose) o.onClose(); }, draw });
    function draw() { el.innerHTML = html(F, Wk, L(), ctx, { still: !!o.still, noClose: !o.onClose }); H.arm(); if (o.onDraw) o.onDraw(Wk); }
    const go = (ev) => { const b = ev.target.closest && ev.target.closest('[data-act]'); if (!b || !el.contains(b) || b.disabled) return false; const d = {}; Array.from(b.attributes).forEach((a) => { if (a.name.indexOf('data-') === 0) d[a.name.slice(5)] = a.value; }); H.act(d.act, d); return true; };
    if (el.addEventListener) { el.addEventListener('click', (ev) => { if (go(ev) && ev.stopPropagation) ev.stopPropagation(); });   /* the page around it has its own buttons */ el.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.getAttribute && ev.target.getAttribute('role') === 'button') { if (go(ev)) ev.preventDefault(); } }); }
    draw();
    return { stop: H.stop, state: () => Wk, act: H.act, set(f, c) { H.stop(); F = f; ctx = c || {}; Wk = open(F, 0, o.mode || 'all', ctx, { idle: o.idle !== false }); draw(); }, draw };
  }

  W.US_WALK = { isFix, script, tile, html, open, reduce, host, mount, secs, long, CHECKS, PLAY_MS, EN };
})();
