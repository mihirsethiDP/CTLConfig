/* v7/11 · codes711.js — the library on the new code list.
   The equipment library is now the 93 equipment codes of the list, and the unit-process library its 69 unit-process codes
   (52 types: a collection tank is one type whether it is drawn open, closed or as a plain tank).
     · An equipment code is a kind of equipment and, where it matters for the work, its sub-type: PMP_CEN is a pump, centrifugal.
       Each starts from the type of the earlier library it replaces and says what differs. The earlier types are gone from the library.
     · A unit-process type keeps its content and takes the name and the codes of the list.
     · A code that is in both lists (a treated water tank, a clarifier, a flash mixer) is the body of a step: it gets the unit-process
       library when other equipment takes part in it, and its own equipment type when it stands alone.
       A code that is only in the unit-process list (an MBBR, a UV system, a screw press) is always a unit process.
     · A drawing made with the earlier codes is still read: PMP, BLW, VALVE_2, OS_TANK and the rest are read to a code of the list,
       from the answers on the node's form and from its name. Where neither says, the commonest sub-type is assumed and marked so.
   Runs once, after the library is built and its tasks are named (nodes73.js, uplib79.js, names79.js) and before any plant reads it.
   Replaces on window.V7NODES: EQ, KINDS, readCode, atomic, plan, apply, about, resolve. Wraps window.detectDbType. */
(function () {
  'use strict';
  const W = window; const N = W.V7NODES; if (!N || !W.CATALOGUE || !W.SEED || !W.READINGS) return;
  const arr = (x) => (Array.isArray(x) ? x : []);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const R = W.READINGS; const BY = W.CATALOGUE_BY_CODE; const BYT = W.CATALOGUE_BY_TYPE; const SEED = W.SEED;
  const setOf = (typeName) => SEED.standardSets.find((t) => t.type === typeName) || null;
  const S = (name, o) => { const r = R[name], x = o || {}; const s = { name, tag: r.tag, unit: r.unit, kind: r.kind, valid: (x.valid || r.valid).slice(), direction: 'direction' in x ? x.direction : r.direction, reading: 'reading' in x ? x.reading : name === 'Run status' ? 1 : r.kind === 'meter' ? 120 : 0 }; if (r.expr) s.expr = r.expr; return s; };
  const AL = (n, sensorKind, direction, limits, extra) => ({ name: n, sensorKind, direction, limits, ...(extra || {}) });
  const PM = (n, every, unit, meterHours, flow) => ({ name: n, workType: 'pm', basis: meterHours ? 'either' : 'calendar', every: { n: every, unit }, ...(meterHours ? { meterHours } : {}), ...(flow ? { flow } : {}) });
  const RT = (n, every, unit, flow) => ({ name: n, workType: 'routine', basis: 'calendar', every: { n: every, unit }, ...(flow ? { flow } : {}) });

  /* ── 1. What a sub-type changes on the type it starts from ── */
  const re = (x) => (x instanceof RegExp ? x : new RegExp('^' + String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
  const dropSensor = (name) => (cat, set) => { cat.sensors = cat.sensors.filter((s) => s.name !== name); set.alerts = set.alerts.filter((a) => a.sensorKind !== name); };
  const dropTask = (m) => (cat, set) => { set.schedules = set.schedules.filter((t) => !re(m).test(t.name)); };
  /* a task written for one sub-type has no flow yet: the steps of the general one would mislead */
  const MISS = [];
  const task = (m, name, every) => (cat, set) => { const t = set.schedules.find((x) => re(m).test(x.name) || (x.was && re(m).test(x.was))); if (!t) { MISS.push(`${cat.code || ''}: no task like ${m}`); return; } t.was = t.name; t.name = name; delete t.flow; delete t.task; if (every) { t.every = { n: every[0], unit: every[1] }; if (!every[2]) { delete t.meterHours; t.basis = 'calendar'; } else t.meterHours = every[2]; } };
  const addTask = (t) => (cat, set) => { if (!set.schedules.some((x) => x.name === t.name)) set.schedules.push(t); };
  const addSensor = (s) => (cat) => { if (!cat.sensors.some((x) => x.name === s.name)) cat.sensors.push(s); };
  const addAlert = (a) => (cat, set) => { if (!set.alerts.some((x) => x.name === a.name)) set.alerts.push(a); };
  const BELT = /belt tension|Replace belts/i;

  /* ── 2. The equipment list: code, name, kind of equipment, the type of the earlier library it starts from, earlier codes that read
        to it, what differs (a list of changes), and a line that says so ── */
  const HEAD = { Pump: 'Pumps', 'Submersible pump': 'Pumps', 'Booster pump': 'Pumps', 'Dosing pump': 'Dosing', 'Dosing tank': 'Dosing',
    Blower: 'Blowers, aerators and compressors', 'Mini blower': 'Blowers, aerators and compressors', 'Surface aerator': 'Blowers, aerators and compressors', 'Air compressor': 'Blowers, aerators and compressors',
    'Agitator tank': 'Mixers', 'Flash mixer': 'Mixers', Flocculation: 'Mixers', Mixer: 'Mixers', 'Two-way valve': 'Valves', 'Three-way valve': 'Valves',
    'Open surface tank': 'Open surface tanks', 'Closed process tank': 'Closed process tanks', 'Open process tank': 'Open process tanks', Tank: 'Tanks',
    Sump: 'Other tanks', 'Diffuser tank': 'Other tanks', 'Overhead tank': 'Other tanks', Clarifier: 'Other tanks',
    Motor: 'Other equipment', 'Chlorine gas tonner': 'Other equipment', Ozonator: 'Other equipment', Cavitator: 'Other equipment', 'Cartridge filter': 'Other equipment' };
  const HEADINGS = ['Pumps', 'Dosing', 'Blowers, aerators and compressors', 'Mixers', 'Valves', 'Open surface tanks', 'Closed process tanks', 'Open process tanks', 'Tanks', 'Other tanks', 'Other equipment'];
  const AXIS = { Pump: 'Type', 'Submersible pump': 'Type', 'Dosing pump': 'Type', Blower: 'Type', 'Agitator tank': 'Mixer', 'Surface aerator': 'Mounting and blower', 'Two-way valve': 'Type', 'Three-way valve': 'Type',
    'Open surface tank': 'Use', 'Closed process tank': 'Use', 'Open process tank': 'Use', Tank: 'Use', 'Dosing tank': 'Mixer', Mixer: 'Type' };
  const L = [];
  const eq = (code, name, kind, from, was, changes, says) => L.push({ code, name, kind, from, was: was || [], changes: changes || [], says: says || '' });

  eq('PMP_CEN', 'Pump, centrifugal', 'Pump', 'PMP', ['PMP']);
  eq('PMP_PCV', 'Pump, progressive cavity', 'Pump', 'PMP', ['PMP'], [task(/seal, bearing and coupling/, 'Stator, rotor and drive joint check')], 'The stator and rotor wear, not a seal: the service checks them and the drive joints.');
  eq('PMP_ASC', 'Pump, Archimedean screw', 'Pump', 'PMP', ['PMP'], [task(/seal, bearing and coupling/, 'Lower bearing greasing and screw-to-trough gap check', [3, 'month'])], 'An open screw: the lower bearing and the gap to the trough are what is looked after, every 3 months.');
  eq('PMP_DIA', 'Pump, air-operated diaphragm', 'Pump', 'PMP', ['PMP'], [dropSensor('Motor current'), dropSensor('Speed'), dropTask(/megger/i), task(/seal, bearing and coupling/, 'Diaphragm, ball, seat and air valve check', [6, 'month'])], 'Driven by air, not a motor: no motor current, no speed and no insulation test. The service is the diaphragms, balls, seats and air valve.');
  eq('PMP_PER', 'Pump, peristaltic (hose)', 'Pump', 'PMP', ['PMP'], [task(/seal, bearing and coupling/, 'Hose replacement and lubricant top-up', [6, 'month', 2000])], 'The hose is the wearing part: replaced every 6 months or 2000 run-hours.');
  eq('PMP_VTB', 'Pump, vertical turbine', 'Pump', 'PMP', ['PMP'], [task(/seal, bearing and coupling/, 'Line-shaft bearing, column and stuffing box check')], 'The service is the line-shaft bearings, the column and the stuffing box.');
  eq('SUB_PMP_CUT', 'Submersible pump, cutter', 'Submersible pump', 'SUB_PMP', ['SUB_PMP'], [task(/lift and inspect/, 'Pump lift, cutter and wear-plate check')], 'Lifted like any submersible, and the cutter and wear plate are checked on the same lift.');
  eq('SUB_PMP_NCT', 'Submersible pump, non-cutter', 'Submersible pump', 'SUB_PMP', ['SUB_PMP']);
  eq('SUB_PMP_VTB', 'Submersible pump, borewell', 'Submersible pump', 'SUB_PMP', ['SUB_PMP'], [task(/lift and inspect/, 'Borewell yield, drawdown and cable check', [12, 'month'])], 'A borewell pump is not lifted as routine: its yield, drawdown and cable are checked once a year instead.');
  eq('BT_PMP', 'Booster pump', 'Booster pump', 'BT_PMP', ['BT_PMP']);
  eq('D_PMP_DIA', 'Dosing pump, diaphragm', 'Dosing pump', 'D_PMP', ['D_PMP']);
  eq('D_PMP_PER', 'Dosing pump, peristaltic', 'Dosing pump', 'D_PMP', ['D_PMP'], [dropTask(/Diaphragm replacement/), task(/diaphragm and check-valve/, 'Dosing pump tube and roller check')], 'No diaphragm: the tube and rollers are checked, and the yearly diaphragm replacement is left out.');
  eq('D_PMP_PCV', 'Dosing pump, progressive cavity', 'Dosing pump', 'D_PMP', ['D_PMP'], [dropTask(/Diaphragm replacement/), task(/diaphragm and check-valve/, 'Dosing pump stator and rotor check')], 'No diaphragm: the stator and rotor are checked, and the yearly diaphragm replacement is left out.');
  eq('BLW_TWL', 'Blower, twin lobe', 'Blower', 'BLW', ['BLW']);
  eq('BLW_TRL', 'Blower, tri lobe', 'Blower', 'BLW', ['BLW']);
  eq('BLW_SCR', 'Blower, screw', 'Blower', 'BLW', ['BLW'], [dropTask(BELT), task(/bearing and belt service/, 'Blower bearing and oil-system service', [6, 'month', 500])], 'No belt drive: the belt tasks are left out and the service is the bearings and the oil system.');
  eq('BLW_CEN', 'Blower, centrifugal', 'Blower', 'BLW', ['BLW'], [dropTask(BELT), task(/bearing and belt service/, 'Blower bearing and coupling service', [6, 'month', 500])], 'Direct coupled: the belt tasks are left out and the service is the bearings and the coupling.');
  eq('BLW_MSC', 'Blower, multistage centrifugal', 'Blower', 'BLW', ['BLW'], [dropTask(BELT), task(/bearing and belt service/, 'Blower bearing and coupling service', [6, 'month', 500])], 'Direct coupled: the belt tasks are left out and the service is the bearings and the coupling.');
  eq('BLW_TRB', 'Blower, turbo', 'Blower', 'BLW', ['BLW'], [dropTask(BELT), dropTask(/Oiling and Lubrication/i), dropTask(/bearing greasing/i), task(/bearing and belt service/, 'Turbo blower inlet filter and controller check', [6, 'month'])], 'Oil-free bearings and no belt: the oiling, greasing and belt tasks are left out. The service is the inlet filter and the controller.');
  eq('M_BLW', 'Mini blower', 'Mini blower', 'M_BLW', ['M_BLW']);
  eq('OS_TANK_AG', 'Agitator tank, agitator', 'Agitator tank', 'OS_TANK_AG', ['OS_TANK_AG'], [], 'An agitator has its motor outside the tank.');
  eq('OS_TANK_AG_SUB', 'Agitator tank, submersible mixer', 'Agitator tank', 'OS_TANK_AG', ['OS_TANK_AG'], [task(/Gearbox and bearing/, 'Submersible mixer lift, seal and cable check')], 'The motor sits in the water: the mixer is lifted and its seal and cable are checked.');
  eq('CLARIFIER', 'Clarifier', 'Clarifier', 'CLARIFIER', ['CLARIFIER'], [], 'What needs work on a clarifier is the skimmer, its motor and the scraper.');
  eq('FLASH_MIXER', 'Flash mixer', 'Flash mixer', 'FLASH_MIXER', ['FLASH_MIXER'], [], 'Taken to be an agitator: the motor is outside the tank.');
  eq('FLOCCULATION', 'Flocculation', 'Flocculation', 'FLOCCULATION', ['FLOCCULATION'], [], 'Taken to be an agitator: the motor is outside the tank.');
  eq('SURFACE_AERATOR_FIX', 'Surface aerator, fixed, without blower', 'Surface aerator', 'SURF-AER', [], [task(/Impeller and mooring/, 'Impeller and mounting check', [1, 'month'])]);
  eq('SURFACE_AERATOR_FIX_BLW', 'Surface aerator, fixed, with blower', 'Surface aerator', 'SURF-AER', [], [task(/Impeller and mooring/, 'Impeller, mounting and blower filter check', [1, 'month'])], 'The blower\'s air filter is looked at on the same monthly check.');
  eq('SURFACE_AERATOR_FLT', 'Surface aerator, floating, without blower', 'Surface aerator', 'SURF-AER', [], [task(/Impeller and mooring/, 'Impeller, float and mooring check', [1, 'month'])]);
  eq('SURFACE_AERATOR_FLT_BLW', 'Surface aerator, floating, with blower', 'Surface aerator', 'SURF-AER', [], [task(/Impeller and mooring/, 'Impeller, float, mooring and blower filter check', [1, 'month'])], 'The blower\'s air filter is looked at on the same monthly check.');
  [['VALVE_2', 'Two-way valve'], ['VALVE_3', 'Three-way valve']].forEach(([c, kind]) => {
    eq(c + '_PNU', kind + ', pneumatic', kind, c, [c], [task(/stroke and seal/, 'Valve stroke, seal and air-supply check', [3, 'month'])], 'Moved by air: the air supply to the actuator is part of the check.');
    eq(c + '_HND', kind + ', manual', kind, c, [c], [dropSensor('Valve position'), task(/stroke and seal/, 'Valve exercise and gland check', [6, 'month'])], 'Moved by hand: it sends no position, and it is worked through its travel twice a year so it does not seize.');
    eq(c + '_SOL', kind + ', solenoid', kind, c, [c], [task(/stroke and seal/, 'Valve coil, plunger and seat check', [3, 'month'])], 'The coil and plunger are what fail on a solenoid valve.');
    eq(c + '_MOT', kind + ', motorized', kind, c, [c], [task(/stroke and seal/, 'Valve stroke, limit switch and actuator check', [3, 'month'])], 'The actuator and its limit switches are part of the check.');
  });

  /* tanks: what the tank is used for decides its readings, alerts and tasks; how it is built decides its code and its cleaning */
  const LEVEL_HIGH = () => AL('Level high', 'Level', 'above', { caution: 85, major: 95 }, { flow: 'f_eq_level' });
  const LOW = (n, lim) => AL(n, 'Level', 'below', lim || { caution: 20, minor: 10 });
  const USE = {   /* key: [words in the name, earlier type it starts from, or a definition of its own] */
    TWT: ['treated water tank', 'TW-TANK'], CCT: ['chlorine contact tank', 'CCT'], EQT: ['equalization tank', 'EQ-TANK'], CT: ['collection tank', 'COL-TANK'], SHT: ['sludge holding tank', 'SLH-TANK'],
    FFT: ['filter feed tank', 'FF-TANK'], FWT: ['filtered water tank', 'FW-TANK'], RHT: ['recirculation holding tank', 'RC-TANK'], ANX: ['anoxic tank', 'ANX-TANK'], AER: ['aeration tank', 'AER-TANK'],
    FIRE: ['fire water tank', { tier: 'B', prefix: 'FWR', expects: ['cleaning'], sensors: [S('Level', { direction: 'below', reading: 96 })], alerts: [LOW('Fire water running low', { caution: 90, minor: 75, major: 50 })], tasks: [RT('Fire water level and make-up check', 1, 'week')], says: 'New in this list. A fire water tank must stay full: low limits at 90%, 75% and 50%, a weekly level and make-up check, and a clean once a year.', clean: 12 }],
    BWT: ['backwash tank', { tier: 'C', prefix: 'BWT', expects: ['cleaning'], sensors: [S('Level', { reading: 70 })], alerts: [LEVEL_HIGH(), LOW('Backwash water running low', { caution: 30, minor: 15 })], tasks: [], says: 'New in this list. High limits at 85% and 95%, low limits at 30% and 15% (no water left for a backwash), and a clean every 6 months.' }],
    CIP: ['clean-in-place tank', { tier: 'C', prefix: 'CIP', expects: ['cleaning'], sensors: [S('Level', { reading: 40 })], alerts: [LEVEL_HIGH()], tasks: [], says: 'New in this list. High limits at 85% and 95%, and the tank and its chemical lines are cleaned every 3 months.', clean: 3 }],
    CEB: ['chemically enhanced backwash tank', { tier: 'C', prefix: 'CEB', expects: ['cleaning'], sensors: [S('Level', { direction: 'below', reading: 60 })], alerts: [LOW('Backwash chemical running low', { caution: 25, minor: 10 })], tasks: [], says: 'New in this list. Low limits at 25% and 10% (no chemical for the next backwash), and the tank and its chemical lines are cleaned every 3 months.', clean: 3 }],
    BRN: ['brine tank', { tier: 'C', prefix: 'BRN', expects: ['cleaning'], sensors: [S('Level', { direction: 'below', reading: 65 })], alerts: [LOW('Brine running low', { caution: 25, minor: 10 })], tasks: [RT('Salt top-up and brine strength check', 1, 'week')], says: 'New in this list. Low limits at 25% and 10% (no brine for the next regeneration), a weekly salt top-up and strength check, and a clean every 6 months.' }],
  };
  const FORMS = [['OS_TANK', 'Open surface tank', ['OS_TANK']], ['CP_TANK', 'Closed process tank', ['CP_TANK']], ['OP_TANK', 'Open process tank', ['OP_TANK']], ['TANK', 'Tank', ['TANK', 'TANK_2']]];
  const ANY_TANK = ['OS_TANK', 'CP_TANK', 'OP_TANK', 'TANK', 'TANK_2'];
  /* which builds each use is listed with (all four unless said), and the earlier codes that read to a code when they are not its own */
  const REST = ['CP_TANK', 'OP_TANK', 'TANK', 'TANK_2'];
  const ONLY = { TWT: ['OS_TANK', 'CP_TANK'], CCT: ['OS_TANK', 'CP_TANK'], FFT: ['OS_TANK', 'CP_TANK'], FWT: ['OS_TANK', 'CP_TANK'], ANX: ['OS_TANK'], AER: ['OS_TANK'], FIRE: ['OS_TANK'] };
  const WAS = { OS_TANK_TWT: ['OS_TANK_TW', 'OS_TANK'], CP_TANK_TWT: REST, CP_TANK_CCT: REST, CP_TANK_FFT: REST, OS_TANK_FWT: ['OS_TANK_FW', 'OS_TANK'], CP_TANK_FWT: REST, OS_TANK_SHT: ['OS_TANK_SH', 'OS_TANK'], OS_TANK_RHT: ['OS_TANK_REC', 'OS_TANK'],
    OS_TANK_ANX: ANY_TANK, OS_TANK_AER: ANY_TANK, OS_TANK_FIRE: ANY_TANK };
  const ORDER = ['TWT', 'CCT', 'EQT', 'CT', 'SHT', 'FFT', 'FWT', 'RHT', 'ANX', 'AER', 'FIRE', 'BWT', 'CIP', 'CEB', 'BRN'];
  const cleanTask = (form, months) => (form === 'OS_TANK' ? PM('Open tank cleaning', months, 'month', null, 'f_eq_clean') : PM('Tank cleaning', months, 'month', null, 'f_tank_clean'));
  const TANKS = {};   /* use → { build → code } */
  FORMS.forEach(([form, formName, own]) => ORDER.forEach((u) => {
    if (ONLY[u] && !ONLY[u].includes(form)) return;
    const code = form + '_' + u; const def = USE[u][1]; const fresh = typeof def === 'object';
    (TANKS[u] = TANKS[u] || {})[form] = code;
    /* the cleaning follows the build: an open tank is pumped down and washed, a closed one is isolated and drained */
    const cleaning = (cat, set) => { const i = set.schedules.findIndex((t) => /^(Open tank|Tank) cleaning$/.test(t.name)); const t = cleanTask(form, (fresh && def.clean) || (i >= 0 && set.schedules[i].every ? set.schedules[i].every.n : 6)); if (i >= 0) set.schedules[i] = t; else if (fresh) set.schedules.push(t); };
    const level = (cat, set) => { set.alerts.forEach((a) => { if (a.name === 'Level high' && !a.flow) a.flow = 'f_eq_level'; }); };
    eq(code, `${formName}, ${USE[u][0]}`, formName, def, WAS[code] || own, [cleaning, level], fresh ? def.says : '');
    L[L.length - 1].build = form;
  }));
  eq('DOS_TANK', 'Dosing tank, no agitator', 'Dosing tank', 'DOS_TANK', ['DOS_TANK']);
  eq('DOS_TANK_SUB', 'Dosing tank, submersible mixer', 'Dosing tank', 'DOS_TANK', ['DOS_TANK'], [addSensor(S('Run status')), addTask(PM('Submersible mixer lift, seal and cable check', 6, 'month'))], 'The mixer in the tank adds a run status and a lift, seal and cable check every 6 months.');
  eq('DOS_TANK_PDL', 'Dosing tank, paddle mixer', 'Dosing tank', 'DOS_TANK', ['DOS_TANK'], [addSensor(S('Run status')), addSensor(S('Motor current', { valid: [0, 30], reading: 4 })), addAlert(AL('Motor current high', 'Motor current', 'above', { minor: 24 }, { flow: 'f_rotating_current' })), addTask(PM('Gearbox and bearing service', 6, 'month', null, 'f_gearbox_pm'))], 'The paddle mixer adds a run status, a motor current with a limit at 24 A, and a gearbox and bearing service every 6 months.');
  eq('OS_TANK_SP', 'Sump', 'Sump', 'OS_TANK_SP', ['OS_TANK_SP']);
  eq('OS_TANK_DF', 'Diffuser tank', 'Diffuser tank', 'OS_TANK_DF', ['OS_TANK_DF']);
  eq('AIR_COMPRESSOR', 'Air compressor', 'Air compressor', 'AIR_COMPRESSURE', ['AIR_COMPRESSURE']);
  eq('MOTOR', 'Motor', 'Motor', 'MOTOR', ['MOTOR']);
  eq('GAS_TONNER', 'Chlorine gas tonner', 'Chlorine gas tonner', 'GAS_TONNER', ['GAS_TONNER']);
  eq('OZONATOR', 'Ozonator', 'Ozonator', 'OZONATOR', ['OZONATOR']);
  eq('CAVITATOR', 'Cavitator', 'Cavitator', 'CAVITATOR', ['CAVITATOR']);
  eq('CARTRIDGE_FILTER', 'Cartridge filter', 'Cartridge filter', 'CARTRIDGE_FILTER', ['CARTRIDGE_FILTER']);
  eq('OVERHEAD_T', 'Overhead tank', 'Overhead tank', 'OVERHEAD_T', ['OVERHEAD_T']);
  eq('MIXER_STATIC', 'Mixer, static', 'Mixer', 'STATIC_MIXER', ['STATIC_MIXER']);
  /* the list's own order: by heading, then as listed */
  L.sort((a, b) => HEADINGS.indexOf(HEAD[a.kind]) - HEADINGS.indexOf(HEAD[b.kind]));

  /* ── 3. Build each from the type it starts from, while the earlier library is still whole ── */
  const built = L.map((x) => {
    let cat, set, fromName = null;
    if (typeof x.from === 'string') {
      const b = BY[x.from]; if (!b) throw new Error('codes711: no earlier type ' + x.from + ' for ' + x.code);
      const s = setOf(b.type) || { alerts: [], schedules: [] }; cat = clone(b); set = { alerts: clone(s.alerts), schedules: clone(s.schedules) }; fromName = b.type;
    } else { const d = x.from; cat = { archetype: 'vessel', tier: d.tier, expects: d.expects.slice(), prefix: d.prefix, sensors: clone(d.sensors), nextPhase: { readings: [], alerts: [], work: [] } }; set = { alerts: clone(d.alerts), schedules: clone(d.tasks) }; }
    x.changes.forEach((fn) => fn(cat, set));
    ['library', 'families', 'group', 'node', 'addedBy', 'copiedFrom'].forEach((k) => { delete cat[k]; });
    Object.assign(cat, { code: x.code, type: x.name, family: HEAD[x.kind], kindOf: x.kind, was: x.was.slice(), ...(fromName ? { startsFrom: fromName, startsFromCode: x.from } : { newHere: true }) });
    if (x.says) { cat.differs = x.says; if (!fromName) cat.confirm = 'New type, content guessed: ' + x.says.replace(/^New in this list\.\s*/, ''); }
    return { x, cat, set, fromName };
  });

  /* ── 4. The earlier equipment types leave the library. A drawing may still carry their codes: section 7 reads them ── */
  const gone = W.CATALOGUE.filter((c) => c.library !== 'process'); const goneNames = new Set(gone.map((c) => c.type));
  const OLD = {}; gone.forEach((c) => { OLD[c.code] = c.type; });
  for (let i = W.CATALOGUE.length - 1; i >= 0; i--) if (W.CATALOGUE[i].library !== 'process') W.CATALOGUE.splice(i, 1);
  gone.forEach((c) => { delete BY[c.code]; delete BYT[c.type]; });
  for (let i = SEED.standardSets.length - 1; i >= 0; i--) if (goneNames.has(SEED.standardSets[i].type)) SEED.standardSets.splice(i, 1);
  const firstProcess = W.CATALOGUE.findIndex((c) => c.library === 'process');

  /* ── 5. The new equipment types, ahead of the unit processes as before ── */
  const follows = {};   /* earlier type name → the names that take over its flows, root causes, problems and tasks */
  built.forEach(({ x, cat, set, fromName }, i) => {
    W.CATALOGUE.splice((firstProcess < 0 ? W.CATALOGUE.length : firstProcess) + i, 0, cat); BY[x.code] = cat; BYT[x.name] = cat;
    const row = W.DB_BY_CODE[x.code]; if (row) { row.name = x.name; row.kind = 'equipment'; row.category = 'equipment'; } else { const r = { code: x.code, name: x.name, category: 'equipment', kind: 'equipment', questions: 0 }; W.DB_PALETTE.push(r); W.DB_BY_CODE[x.code] = r; }
    SEED.standardSets.push({ id: 't_' + x.code.toLowerCase().replace(/[^a-z0-9]+/g, '_'), type: x.name, usedAt: 0, alerts: set.alerts, schedules: set.schedules });
    if (fromName) (follows[fromName] = follows[fromName] || []).push(x.name);
    const builtAs = x.build ? OLD[x.build] : null; if (builtAs) (follows[builtAs] = follows[builtAs] || []).push(x.name);   /* a tank also takes what was written for its build */
  });
  const lists = () => { const out = []; arr(SEED.flows).forEach((f) => out.push(f.forTypes)); arr(SEED.causes).forEach((c) => out.push(c.types)); arr(W.ISSUES).forEach((i) => out.push(i.homeTypes)); arr(W.ISSUE_TASKS).forEach((t) => out.push(t.types)); return out.filter(Array.isArray); };
  lists().forEach((list) => Object.keys(follows).forEach((b) => { if (list.includes(b)) follows[b].forEach((n) => { if (!list.includes(n)) list.push(n); }); }));
  lists().forEach((list) => { for (let i = list.length - 1; i >= 0; i--) if (goneNames.has(list[i]) && !BYT[list[i]]) list.splice(i, 1); });

  /* ── 6. Unit processes take the names and codes of the list ── */
  const TANK4 = (u) => ['OS_TANK_' + u, 'CP_TANK_' + u, 'OP_TANK_' + u, 'TANK_' + u]; const TANK2 = (u) => ['OS_TANK_' + u, 'CP_TANK_' + u];
  /* stored value → [name, codes that draw it, earlier codes, its name in the list when the library says it differently] */
  const UPN = {
    screening: ['Screening (manual)', ['OS_TANK_SC'], ['OS_TANK_SC']], mechanical_screening: ['Mechanical screening', ['MECHANICAL_SCREEN'], ['MECHANICAL_SCREEN']], rotary_drum_screening: ['Rotary drum screening', ['ROTARY_DRUM'], ['ROTARY_DRUM']],
    grit_removal: ['Grit removal', ['GRIT'], ['GRIT_CHAMBER', 'GRIT_CLASSIFIER', 'VTG_CHAMBER']], oil_grease_removal: ['Oil and grease removal', ['SH_TANK'], ['SH_TANK', 'OIL_GREASE_TRAP']], hydrocyclone_separation: ['Hydrocyclone separation', ['HYDROCYCLONE'], ['HYDROCYCLONE']],
    flash_mixing: ['Flash mixing', ['FLASH_MIXER'], ['FLASH_MIXER']], flocculation: ['Flocculation process', ['FLOCCULATION'], ['FLOCCULATION'], 'Flocculation'],
    dissolved_air_flotation: ['Dissolved air flotation', ['DAF'], ['DAF']], tube_settling: ['Tube settling', ['T_SETTLER'], ['T_SETTLER']],
    anoxic_treatment: ['Anoxic treatment', ['OS_TANK_ANX'], ANY_TANK], activated_sludge: ['Activated sludge', ['OS_TANK_AER'], ANY_TANK],
    mbr: ['Membrane bioreactor', ['MBR'], ['MBR']], mbbr: ['Moving bed biofilm reactor', ['MBBR'], ['MBBR']], sbr: ['Sequencing batch reactor', ['SBR_TANK'], ['SBR_TANK']], cass: ['Cyclic activated sludge system', ['CASS_BASIN'], ['CASS_BASIN']],
    sabre: ['SABRE', ['BIG_SABRE', 'MINI_SABRE'], ['BIG_SABRE', 'MINI_SABRE']], cascade_aeration: ['Cascade aeration', ['CASCADE_AERATOR'], ['CASCADE_AREATOR']], anaerobic_treatment: ['Anaerobic treatment', ['ANAEROBIC'], []],
    media_filtration: ['Media filtration', ['MF'], ['ACF_MGF']], microfiltration: ['Microfiltration', ['MF-MEM'], []], ultrafiltration: ['Ultrafiltration', ['UF_MEM'], ['UF_MEM']], nanofiltration: ['Nanofiltration', ['NF-MEM'], []],
    ro_desalination: ['Reverse osmosis', ['RO'], ['RO', 'RO_MEM']], uv_disinfection: ['UV disinfection', ['UV'], ['UV']], chlorination: ['Chlorination', TANK2('CCT'), ANY_TANK], dechlorination: ['Dechlorination', ['DECHLOR'], []],
    softening: ['Softening', ['SOFTENER'], ['SOFTNER']], brine_concentration: ['Brine concentration', ['QUADSON_EVAPORATOR'], ['QUADSON_EVAPORATOR']], cooling: ['Cooling', ['COOLING_TOWER'], ['COOLING_TOWER']],
    collection: ['Collection tank', TANK4('CT'), ANY_TANK], sludge_holding: ['Sludge holding tank', TANK4('SHT'), ['OS_TANK_SH'].concat(ANY_TANK)], treated_water: ['Treated water tank', TANK2('TWT'), ['OS_TANK_TW'].concat(ANY_TANK)],
    equalization: ['Equalization tank', TANK4('EQT'), ANY_TANK], filter_feed: ['Filter feed tank', TANK2('FFT'), ANY_TANK], filtered_water: ['Filtered water tank', TANK2('FWT'), ['OS_TANK_FW'].concat(ANY_TANK)],
    recirculation_holding: ['Recirculation holding tank', TANK4('RHT'), ['OS_TANK_REC'].concat(ANY_TANK)], clarification: ['Clarification', ['CLARIFIER'], ['CLARIFIER']],
    gravity_thickening: ['Gravity thickening', ['GRAV-THICK'], ['GRAVITY_THICKENER']], daf_thickening: ['DAF thickening', ['DAF-THICK'], ['DAF_THICKENER']], gravity_belt_thickening: ['Gravity belt thickening', ['GBT'], ['GBT']],
    rotary_drum_thickening: ['Rotary drum thickening', ['RDT'], ['RDT']], centrifuge_thickening: ['Centrifuge thickening', ['CENT-THICK'], ['CENTRIFUGE_T']], belt_filter_press_dewatering: ['Belt filter press', ['F_PRESS'], ['F_PRESS', 'BFP']],
    plate_frame_filtration: ['Plate-and-frame filter press', ['PF-PRESS'], ['PF_PRESS']], centrifuge_dewatering: ['Centrifuge (decanter) dewatering', ['DECANTER'], ['DECANTER']], screw_press_dewatering: ['Screw press', ['SC_PRESS'], ['SC_PRESS']],
    sludge_digestion: ['Sludge digestion', ['ANAEROBIC_TANK'], ['ANAEROBIC_TANK']], thermal_drying: ['Thermal drying', ['THERMAL-DRYER'], ['THERMAL_DRYER']], solar_drying: ['Solar drying', ['SOLAR-DRYER'], ['SOLAR_DRYER']],
    sludge_drying_bed: ['Sludge drying beds', ['DRYING-BED'], []], unspecified: ['Unspecified', ['OTHER'], []],
  };
  const renamed = {};   /* earlier unit-process name → its name now */
  for (let i = N.UP.length - 1; i >= 0; i--) {
    const p = N.UP[i]; const n = UPN[p.stored]; const cat = BY[p.stored];
    if (!n) {   /* not in the list: it leaves the library */
      N.UP.splice(i, 1); delete N.upByKey[p.stored];
      if (cat) { const k = W.CATALOGUE.indexOf(cat); if (k >= 0) W.CATALOGUE.splice(k, 1); delete BY[p.stored]; delete BYT[cat.type]; const s = SEED.standardSets.findIndex((t) => t.type === cat.type); if (s >= 0) SEED.standardSets.splice(s, 1); }
      continue;
    }
    const [name, codes, was, listName] = n; const old = p.name;
    p.name = name; p.code = codes[0]; p.detect = codes.slice(); p.existing = was.slice(); p.axes = []; p.eq = codes.find((c) => BY[c] && BY[c].library !== 'process') || null; p.both = !!p.eq;
    if (listName) p.sub = listName; else delete p.sub;
    if (cat) {
      if (old !== name) { const s = setOf(old); if (s) s.type = name; delete BYT[old]; cat.type = name; BYT[name] = cat; renamed[old] = name; }
      cat.node = p.eq; cat.codes = codes.slice(); cat.was = was.slice();
      const own = p.eq ? BY[p.eq].type : null;
      cat.confirm = own ? `A first draft for this unit process: what the ${own.replace(/^.*?, /, '')} carries on its own, plus the work of the step. Confirm it.` : 'A first draft for this unit process: its readings, alerts and tasks, and the work of the step. Confirm it.';
    }
  }
  lists().forEach((list) => Object.keys(renamed).forEach((o) => { const i = list.indexOf(o); if (i >= 0) { if (list.includes(renamed[o])) list.splice(i, 1); else list[i] = renamed[o]; } }));
  arr(W.V7_UP_TYPES).splice(0, arr(W.V7_UP_TYPES).length, ...N.UP.map((p) => ({ id: p.stored, name: p.name, stage: p.group, stages: p.groups, code: p.detect.join(', '), node: p.eq, tank: p.tank, both: p.both, ...(p.subgroup ? { subgroup: p.subgroup } : {}) })));
  Object.values(W.V7_STRUCTURE || {}).forEach((st) => { st.ups = arr(st.ups).filter((u) => N.upByKey[u.typeId]); st.ups.forEach((u) => { const p = N.upByKey[u.typeId]; u.typeName = p.name; }); });

  /* ── 7. Reading a node: which code of the list it is ── */
  const byCode = {}; L.forEach((x) => { byCode[x.code] = x; });
  const upByCode = {}; N.UP.forEach((p) => p.detect.forEach((c) => { upByCode[c] = p; }));
  const TANK_CODE = { OS_TANK: 1, OS_TANK_DF: 1, CP_TANK: 1, OP_TANK: 1, TANK: 1, TANK_2: 1, OS_TANK_TW: 1, OS_TANK_FW: 1, OS_TANK_SH: 1, OS_TANK_REC: 1 };
  const upByOld = {}; N.UP.forEach((p) => p.existing.forEach((c) => { if (!TANK_CODE[c] && !upByOld[c]) upByOld[c] = p; }));
  const SERVICE_WORDS = [['SHT', ['sludge holding', 'sludge pit', 'sludge tank']], ['FFT', ['filter feed']], ['FWT', ['filtered water']], ['TWT', ['treated water', 'soft water', 'uf water', 'permeate tank']], ['CCT', ['chlorine contact']],
    ['EQT', ['equalization', 'equalisation', 'eqt']], ['CT', ['collection', 'sump pit', 'raw sewage', 'inlet chamber']], ['RHT', ['recirculation', 're-circulation']], ['ANX', ['anoxic']], ['AER', ['aeration']],
    ['FIRE', ['fire']], ['CEB', ['ceb', 'chemically enhanced']], ['CIP', ['cip', 'clean in place', 'clean-in-place']], ['BWT', ['backwash']], ['BRN', ['brine']]];
  const SERVICE_OF_UP = { sludge_holding: 'SHT', filter_feed: 'FFT', filtered_water: 'FWT', treated_water: 'TWT', chlorination: 'CCT', equalization: 'EQT', collection: 'CT', recirculation_holding: 'RHT', anoxic_treatment: 'ANX', activated_sludge: 'AER' };
  const FORM_OF = { OS_TANK: 'OS_TANK', OS_TANK_DF: 'OS_TANK', CP_TANK: 'CP_TANK', OP_TANK: 'OP_TANK', TANK: 'TANK', TANK_2: 'TANK', OS_TANK_TW: 'OS_TANK', OS_TANK_FW: 'OS_TANK', OS_TANK_SH: 'OS_TANK', OS_TANK_REC: 'OS_TANK' };
  const FIXED_USE = { OS_TANK_TW: 'TWT', OS_TANK_FW: 'FWT', OS_TANK_SH: 'SHT', OS_TANK_REC: 'RHT' };
  const SAME = { BT_PMP: 'BT_PMP', M_BLW: 'M_BLW', CLARIFIER: 'CLARIFIER', FLASH_MIXER: 'FLASH_MIXER', FLOCCULATION: 'FLOCCULATION', OS_TANK_SP: 'OS_TANK_SP', OS_TANK_DF: 'OS_TANK_DF', OVERHEAD_T: 'OVERHEAD_T', AIR_COMPRESSURE: 'AIR_COMPRESSOR',
    STATIC_MIXER: 'MIXER_STATIC', MOTOR: 'MOTOR', GAS_TONNER: 'GAS_TONNER', OZONATOR: 'OZONATOR', CAVITATOR: 'CAVITATOR', CARTRIDGE_FILTER: 'CARTRIDGE_FILTER' };
  const ctx = new WeakMap();   /* node → what the rest of its drawing says: is there an air compressor, which step is it the body of */
  const note = (model, struct) => { if (!model) return; const air = arr(model.equipment).some((e) => /^AIR_COMPRESS/.test(e.equipmentType || e.code || '')); const ups = {}; arr(struct && struct.ups).forEach((u) => { ups[u.id] = u; }); arr(model.equipment).forEach((e) => { if (e && typeof e === 'object') ctx.set(e, { air, up: ups[e.id] || (ctx.get(e) || {}).up || null }); }); };
  const answer = (node, keys) => { const f = node.form || {}; for (const k of keys) if (f[k] != null && String(f[k]).trim()) return String(f[k]); return ''; };
  /* an earlier code, read to a code of the list → { code, sure, why } or null */
  function fromOld(node) {
    const stored = node.equipmentType || node.code; const label = String(node.label || '').toLowerCase(); const c = ctx.get(node) || {};
    const sure = (code, why) => ({ code, sure: true, why }); const guess = (code, why) => ({ code, sure: false, why });
    if (SAME[stored]) return sure(SAME[stored], 'The same kind of equipment in the list');
    if (stored === 'PMP') { const t = answer(node, ['Type']); if (/screw|progress/i.test(t)) return sure('PMP_PCV', `Its form says “${t}”`); if (/diaphragm|aod/i.test(t)) return sure('PMP_DIA', `Its form says “${t}”`); if (/perist|hose/i.test(t)) return sure('PMP_PER', `Its form says “${t}”`); if (t) return sure('PMP_CEN', `Its form says “${t}”`); return guess('PMP_CEN', 'The drawing says only “Pump”: taken to be centrifugal, the commonest'); }
    if (stored === 'SUB_PMP') { const t = answer(node, ['Type']); if (/bore\s*well/.test(label)) return sure('SUB_PMP_VTB', 'Its name says borewell'); if (/non/i.test(t)) return sure('SUB_PMP_NCT', `Its form says “${t}”`); if (/cutter/i.test(t)) return sure('SUB_PMP_CUT', `Its form says “${t}”`); return guess('SUB_PMP_NCT', 'The drawing says only “Submersible pump”: taken to be non-cutter'); }
    if (stored === 'D_PMP') { const t = answer(node, ['Type']); if (/perist/i.test(t)) return sure('D_PMP_PER', `Its form says “${t}”`); if (/screw|progress/i.test(t)) return sure('D_PMP_PCV', `Its form says “${t}”`); return guess('D_PMP_DIA', 'The drawing says only “Dosing pump”: taken to be a diaphragm pump, the commonest'); }
    if (stored === 'BLW') { const t = answer(node, ['Type', 'Blower Type']); if (/tri/i.test(t)) return sure('BLW_TRL', `Its form says “${t}”`); if (/screw/i.test(t)) return sure('BLW_SCR', `Its form says “${t}”`); if (/turbo/i.test(t)) return sure('BLW_TRB', `Its form says “${t}”`); if (/multi/i.test(t)) return sure('BLW_MSC', `Its form says “${t}”`); if (/centrif/i.test(t)) return sure('BLW_CEN', `Its form says “${t}”`); if (/twin|lobe|roots/i.test(t)) return sure('BLW_TWL', `Its form says “${t}”`); return guess('BLW_TWL', 'The drawing says only “Blower”: taken to be twin lobe, the commonest'); }
    if (stored === 'OS_TANK_AG') return /submers/.test(label) ? sure('OS_TANK_AG_SUB', 'Its name says submersible') : guess('OS_TANK_AG', 'Taken to be an agitator: the motor is outside the tank');
    if (stored === 'VALVE_2' || stored === 'VALVE_3') { const t = answer(node, ['Type of Valve', 'Type']); const k = /pneu/i.test(t) ? 'PNU' : /solen/i.test(t) ? 'SOL' : /motor/i.test(t) ? 'MOT' : /manual|hand/i.test(t) ? 'HND' : null; if (k) return sure(`${stored}_${k}`, `Its form says “${t}”`); return c.air ? guess(`${stored}_PNU`, 'No type on its form. The plant has an air compressor, so it is taken to be pneumatic') : guess(`${stored}_MOT`, 'No type on its form and no air compressor at the plant, so it is taken to be motorized'); }
    if (stored === 'DOS_TANK') { const a = answer(node, ['Agitator', 'Mixer']); if (/submers/i.test(a)) return sure('DOS_TANK_SUB', `Its form says “${a}”`); if (/yes|paddle/i.test(a)) return guess('DOS_TANK_PDL', 'Its form says it has an agitator: taken to be a paddle mixer'); if (/no/i.test(a)) return sure('DOS_TANK', 'Its form says it has no agitator'); return guess('DOS_TANK', 'The drawing does not say whether it has an agitator: taken to have none'); }
    if (FORM_OF[stored] && (stored !== 'OS_TANK_DF' || node.equipmentType)) {
      const hit = SERVICE_WORDS.find(([, words]) => words.some((w) => label.includes(w))); const use = FIXED_USE[stored] || (hit ? hit[0] : c.up ? SERVICE_OF_UP[c.up.typeId] : null); if (!use) return null;
      const want = FORM_OF[stored]; const have = TANKS[use] || {}; const code = have[want] || (want === 'OS_TANK' ? have.OS_TANK : have.CP_TANK) || have.OS_TANK;
      const said = FIXED_USE[stored] ? 'Its earlier code says what it holds' : hit ? `Its name says “${hit[1].find((w) => label.includes(w))}”` : 'Its place in the plant says what it holds';
      return code ? { code, sure: code === have[want], why: said + (code === have[want] ? '' : `. The list has no ${FORMS.find((f) => f[0] === want)[1].toLowerCase()} for this use, so the nearest build is taken`) } : null;
    }
    return null;
  }
  /* → { eq (its own equipment code, or null), p (the step it is the body of, or null), sure, why, via } or null: not in the list */
  function resolve(node) {
    if (!node) return null; const stored = node.equipmentType || node.code;
    if (N.upByKey[stored]) return { eq: null, p: N.upByKey[stored], sure: true, why: 'Stored on the node as this unit process', via: 'stored' };
    if (byCode[stored] || upByCode[stored]) return { eq: byCode[stored] ? stored : null, p: upByCode[stored] || null, sure: true, why: 'Its code is in the list', via: 'code' };
    if (upByOld[stored]) return { eq: null, p: upByOld[stored], sure: true, why: `An earlier code for ${upByOld[stored].name}`, via: 'earlier' };
    const o = fromOld(node); if (o) return { eq: o.code, p: upByCode[o.code] || null, sure: o.sure, why: o.why, via: 'earlier' };
    if (node.code && node.code !== stored && (byCode[node.code] || upByCode[node.code] || upByOld[node.code])) return resolve({ ...node, equipmentType: null });
    return null;
  }
  const subWords = (code, sure) => { const x = byCode[code]; if (!x) return []; const i = x.name.indexOf(', '); if (i < 0) return []; return [{ axis: AXIS[x.kind] || 'Type', values: [x.name.slice(i + 2) + (sure ? '' : ' (assumed)')] }]; };
  function readCode(raw) {
    const code = String(raw == null ? '' : raw).trim(); if (!code) return null; const x = byCode[code]; const p = upByCode[code];
    if (!x && !p) return null;
    return { code, kind: x ? 'equipment' : 'process', type: x ? { name: x.kind, code: x.code } : p, values: {}, words: x ? subWords(code, true) : [], unknown: [], missing: [], lib: x ? code : p.stored, ...(x && p ? { process: p.stored } : {}) };
  }
  function atomic(node, up) {
    const r = resolve(node); const p = (r && r.p) || (up && N.upByKey[up.typeId]) || null; if (!p) return null;
    return { p, eq: r ? r.eq : null, via: r && r.p ? r.via : 'position', why: r && r.p ? (r.eq ? `${BY[r.eq].type} is the body of this step` : `${p.name} is a step by its code`) : (up && up.why) || 'Its place in the Visualization', sure: r ? r.sure : true, read: r };
  }
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + 's')}`;
  function plan(model, struct) {
    if (!model) return []; note(model, struct); const eqs = arr(model.equipment); const byId = {}; eqs.forEach((e) => { byId[e.id] = e; });
    const ups = {}; arr(struct && struct.ups).forEach((u) => { ups[u.id] = u; });
    const found = {}; eqs.forEach((e) => { const a = atomic(e, ups[e.id]); if (a) found[e.id] = a; });
    const near = {}; arr(model.links).forEach((l) => { const a = Array.isArray(l) ? l[0] : l && (l.from || l.source); const b = Array.isArray(l) ? l[1] : l && (l.to || l.target); if (!byId[a] || !byId[b] || a === b) return; (near[a] = near[a] || new Set()).add(b); (near[b] = near[b] || new Set()).add(a); });
    return eqs.filter((e) => found[e.id]).map((e) => {
      const a = found[e.id]; const u = ups[e.id];
      const members = u ? arr(u.members).filter((m) => byId[m.eqId]).map((m) => ({ eqId: m.eqId, tag: m.tag || byId[m.eqId].tag, role: m.role || '' }))
        : [...(near[e.id] || [])].filter((id) => !found[id]).map((id) => ({ eqId: id, tag: byId[id].tag, role: 'Piped to it' }));
      const proc = !a.eq || members.length > 0; const eqType = a.eq ? BY[a.eq].type : null;
      return { eqId: e.id, tag: e.tag, label: e.label, process: a.p.stored, processName: a.p.name, eq: a.eq, eqName: eqType, via: a.via, why: a.why, members, library: proc ? 'process' : 'equipment', code: proc ? a.p.stored : a.eq, typeName: proc ? a.p.name : eqType,
        reason: !a.eq ? 'It is a step whether or not other equipment takes part in it' : proc ? `${plural(members.length, 'piece')} of equipment ${members.length === 1 ? 'takes' : 'take'} part in it` : 'No other equipment takes part in it',
        ...(a.eq && subWords(a.eq, a.sure).length ? { words: subWords(a.eq, a.sure) } : {}) };
    });
  }
  function apply(model, struct) {
    if (!model) return []; const offers = plan(model, struct); const by = {}; offers.forEach((o) => { by[o.eqId] = o; });
    arr(model.equipment).forEach((e) => { const o = by[e.id]; if (o) e.offer = { code: o.code, library: o.library, process: o.process, eq: o.eq, via: o.via, why: o.why, reason: o.reason, members: o.members.length, ...(o.words ? { words: o.words } : {}) }; else delete e.offer; });
    if (struct) {
      offers.forEach((o) => {
        const p = N.upByKey[o.process]; let u = arr(struct.ups).find((x) => x.id === o.eqId);
        if (!u) { u = { id: o.eqId, tag: o.tag, name: o.label, why: o.why, members: o.members.map((m) => ({ eqId: m.eqId, tag: m.tag, role: m.role })) }; struct.ups.push(u); if (struct.state === 'none') struct.state = 'open'; }
        else if (u.typeId !== p.stored) u.why = o.why;
        u.typeId = p.stored; u.typeName = p.name; if (!u.stage || !arr(p.groups).includes(u.stage)) { u.stage = p.group; u.stageLabel = p.groupLabel; }
      });
      const placed = new Set(); arr(struct.ups).forEach((u) => { placed.add(u.id); arr(u.members).forEach((m) => placed.add(m.eqId)); });
      struct.unplaced = arr(struct.unplaced).filter((id) => !placed.has(id));
    }
    return offers;
  }

  /* ── 8. Detection: an offered library wins; any other node is read to its code of the list ── */
  const raw = function (node) {   /* the one rule of catalogue.js: what is stored on the node wins over how it was drawn */
    const code = node.code, dbType = node.equipmentType || code, row = W.DB_BY_CODE[dbType];
    if (row && row.kind !== 'equipment') return { code, dbType, kind: row.kind, entry: null };
    const entry = BY[dbType] || null, drawn = W.DB_BY_CODE[code];
    return { code, dbType, kind: 'equipment', entry, type: entry ? entry.type : 'not in the database', ...(entry ? {} : { notInDb: true }), ...(dbType !== code ? { drawnAs: OLD[code] || (drawn ? drawn.name : code) } : {}) };
  };
  W.detectDbType = function (node) {
    if (!node) return raw(node);
    const stored = node.equipmentType || node.code; const row = W.DB_BY_CODE[stored];
    if (row && row.kind !== 'equipment') return raw(node);
    if (node.offer && BY[node.offer.code]) { const r = raw({ ...node, equipmentType: node.offer.code }); r.offer = node.offer; if (arr(node.offer.words).length) r.read = { type: (byCode[node.offer.eq] || {}).kind || '', words: node.offer.words, unknown: [], missing: [] }; return r; }
    const x = resolve(node); if (!x) return raw(node);
    const code = x.eq || x.p.stored; const r = raw({ ...node, equipmentType: code });
    const words = x.eq ? subWords(x.eq, x.sure) : []; if (words.length || !x.sure) r.read = { type: x.eq ? byCode[x.eq].kind : x.p.name, words, unknown: [], missing: [], sure: x.sure, why: x.why };
    return r;
  };

  /* ── 9. What a library page says about a type ── */
  const KINDS = []; L.forEach((x) => { let k = KINDS.find((y) => y.name === x.kind); if (!k) KINDS.push(k = { name: x.kind, heading: HEAD[x.kind], axis: AXIS[x.kind] || null, codes: [], was: [] }); k.codes.push(x.code); x.was.forEach((c) => { if (!k.was.includes(c)) k.was.push(c); }); });
  const EQ = KINDS.map((k) => ({ kind: 'equipment', code: k.codes[0], name: k.name, stored: k.name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), group: k.heading, existing: k.was.slice(), axes: [], types: k.codes.slice(), lib: () => k.codes[0] }));
  function about(code) {
    const cat = BY[code]; if (!cat) return null;
    if (cat.library === 'process') { const p = N.upByKey[code]; return { library: 'process', name: cat.type, p, group: p.stagesLabel, subgroup: p.subgroup || null, code: p.code, existing: p.existing, labels: [], axes: [], tank: p.tank, node: p.eq ? { code: p.eq, name: BY[p.eq].type } : null, nodes: p.detect.filter((c) => BY[c] && BY[c].library !== 'process').map((c) => ({ code: c, name: BY[c].type })), both: p.both, sub: p.sub || null }; }
    const x = byCode[code]; if (!x) return null; const k = KINDS.find((y) => y.name === x.kind); const p = upByCode[code] || null;
    return { library: 'equipment', name: cat.type, t: null, sets: [], kind: x.kind, heading: HEAD[x.kind], axis: k.axis, siblings: k.codes.filter((c) => c !== code).map((c) => ({ code: c, name: BY[c].type })), was: x.was.slice(), startsFrom: cat.startsFrom || null, differs: cat.differs || '',
      newHere: !!cat.newHere, processes: p ? [{ key: p.stored, name: p.name }] : [], added: false, copiedFrom: null };
  }
  /* An earlier code that is no longer a type of its own: the type of the list it now reads to. A link written
     against the earlier library (the Decisions page keeps its own) then still opens a type page. */
  function successor(code) {
    if (!code || BY[code] || !OLD[code]) return null;
    const r = (() => { try { return readCode(code); } catch (e) { return null; } })(); if (r && r.lib && BY[r.lib]) return { code: r.lib, was: OLD[code], sure: true };
    const s = (() => { try { return resolve({ code, name: '' }); } catch (e) { return null; } })(); if (!s) return null;
    const to = s.eq || (s.p && s.p.stored) || null; return to && BY[to] ? { code: to, was: OLD[code], sure: s.sure !== false, why: s.why || '' } : null;
  }
  Object.assign(N, { EQ, KINDS, HEADINGS, LIST: L.map((x) => ({ code: x.code, name: x.name, kind: x.kind, heading: HEAD[x.kind], was: x.was.slice() })), OLD, readCode, resolve, successor, atomic, plan, apply, about, GENERIC_TANK: ANY_TANK.slice(), LABEL_RULES: [] });

  /* ── 10. The plants already here: each drawing is noted, and the plant being set up gets the rule ── */
  Object.keys(W.SCADA_SAMPLES || {}).forEach((k) => note(W.SCADA_SAMPLES[k], W.V7_STRUCTURE && W.V7_STRUCTURE[k]));
  Object.keys(W.SCADA_DELTAS || {}).forEach((k) => note(W.SCADA_DELTAS[k], null));
  if (W.SCADA_SAMPLES && W.SCADA_SAMPLES[N.PLANT]) apply(W.SCADA_SAMPLES[N.PLANT], W.V7_STRUCTURE && W.V7_STRUCTURE[N.PLANT]);
  W.V7CODES = { misses: MISS, equipment: L.length, kinds: KINDS.length, processes: N.UP.length, processCodes: N.UP.reduce((n, p) => n + p.detect.length, 0), gone: gone.length, renamed };
}());
