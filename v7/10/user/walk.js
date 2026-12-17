/* v7/10 · user/walk.js — a short video for every step of a fix, made from the fix flow's own steps.
   Nothing is filmed and nothing is written twice. For each step of a flow this file works out:
   - where it happens (the set: taken from the equipment the issue is on, else from the types the flow is written for);
   - which part it is about (from the words of the step, or the kind of reading it asks for);
   - what is done there (lock out, clean, turn, read, wait, photograph and so on, from the step's kind and its first verb);
   - how the picture has changed by then (locked out, stopped, filter lifted, rags cleared), carried from step to step.
   So a flow that is edited, or written tomorrow, has its videos the moment it is saved, in step with its version.
   17 Dec: a video is only something to refer to. On the phone a fix step carries one quiet button, "Watch how"; asked for,
   the step's video shows under it. Nothing waits on it and the person is asked nothing: the step is done on the step.
   window.US_WALK = { isFix, script, clip, inline, mount, EN } */
(function () {
  'use strict';
  const W = window; const ART = () => W.US_ART;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const safe = (fn, d) => { try { const r = fn(); return r == null ? d : r; } catch (e) { return d; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plain = (h) => String(h == null ? '' : h).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const lc = (t) => String(t || '').toLowerCase();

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
    return (CACHE[key] = { shots, n: steps.length });
  }

  /* a flow has videos when a root cause names it as its fix, or the library files it under Fix */
  function isFix(flow, causes) { return !!flow && flow.kind !== 'diagnostic' && arr(flow.steps).length > 0 && (flow.use === 'fix' || arr(causes).some((c) => c && c.fix === flow.id)); }

  /* ── one step's video: the few words the picture carries, and the picture ────────────────────────────── */
  function clip(flow, i, L, ctx) {
    const sh = script(flow, ctx).shots[i]; if (!sh) return ''; const step = flow.steps[i]; const lab = {};
    if (sh.act === 'wait') lab.main = step.minutes ? plain(L.durMin(step.minutes)) : '';
    if (sh.act === 'read') lab.main = step.sensorKind ? plain(safe(() => ctx.unitOf(step.sensorKind), '') || '') : '';
    if (sh.act === 'tell' || sh.act === 'sign' || sh.extra) lab.main = plain(L.T('Lead'));
    return ART().scene(Object.assign({}, sh, { lab, tag: (ctx && ctx.tag) || '' }));
  }
  const IC = {
    play: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    again: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.2-5.1M5 4.5v4h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /* on a fix step of the phone: one button. Asked for, the step's video shows under it and plays once; the round button on the
     picture plays it again. The choice stays as the person left it from step to step. o = { open, still } */
  function inline(flow, i, L, ctx, o) {
    o = o || {}; if (!script(flow, ctx).shots[i]) return '';
    return `<div class="us-vid${o.open ? ' is-open' : ''}"><button type="button" class="us-vid-b" data-act="wt-toggle" aria-expanded="${!!o.open}">${o.open ? IC.x : IC.play}<span>${L.T(o.open ? 'Hide the video' : 'Watch how')}</span></button>`
      + (o.open ? `<div class="us-vid-pic${o.still ? ' wt-still' : ''}" role="img" aria-label="${L.T('Video of this step')}">${clip(flow, i, L, ctx)}<button type="button" class="us-vid-r" data-act="wt-again" aria-label="${L.T('Play again')}">${IC.again}</button></div>` : '') + '</div>';
  }

  /* every step's video of one flow, one at a time: the console's flow page and the review page. o = { L, ctx, i, still, onDraw } */
  const EN = { lang: 'en', miss: 0, T: (t, v) => { let s = esc(t); if (v) Object.keys(v).forEach((k) => { s = s.split('{' + k + '}').join(v[k]); }); return s; }, N: (t) => esc(t), durMin: (m) => (m < 60 ? `${m} min` : m % 1440 === 0 ? `${m / 1440} ${m === 1440 ? 'day' : 'days'}` : `${Math.round(m / 6) / 10} ${m === 60 ? 'hour' : 'hours'}`) };
  function mount(el, flow, o) {
    o = o || {}; let F = flow; let ctx = o.ctx || {}; let i = o.i || 0; const L = () => (typeof o.L === 'function' ? o.L() : o.L) || EN;
    function draw() {
      const n = arr(F.steps).length; i = Math.max(0, Math.min(i, n - 1)); const s = L();
      el.innerHTML = `<div class="wt-view"><div class="wt-view-pic${o.still ? ' wt-still' : ''}" role="img" aria-label="${s.T('Video of this step')}">${clip(F, i, s, ctx)}<button type="button" class="us-vid-r" data-wt="again" aria-label="${s.T('Play again')}">${IC.again}</button></div>`
        + `<p class="wt-view-n">${s.T('Step {n} of {m}', { n: i + 1, m: n })}</p><p class="wt-view-t">${s.N(F.steps[i].text)}</p>`
        + `<div class="wt-view-c"><button type="button" class="wt-view-b" data-wt="prev"${i === 0 ? ' disabled' : ''}>${IC.prev}<span>${s.T('Back')}</span></button><button type="button" class="wt-view-b" data-wt="next"${i >= n - 1 ? ' disabled' : ''}><span>${s.T('Next')}</span>${IC.next}</button></div></div>`;
      if (o.onDraw) o.onDraw(i);
    }
    if (el.addEventListener) el.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-wt]'); if (!b || !el.contains(b) || b.disabled) return; const a = b.getAttribute('data-wt'); if (a === 'prev') i--; if (a === 'next') i++; draw(); });
    draw();
    return { draw, at: () => i, go(k) { i = +k || 0; draw(); }, set(f, c) { F = f; ctx = c || {}; i = 0; draw(); } };
  }

  W.US_WALK = { isFix, script, clip, inline, mount, EN };
})();
