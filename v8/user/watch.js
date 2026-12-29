/* v7/10 · user/watch.js — "Watch how" on a fix step: which real video the step shows, and the button that shows it.

   A video here is real footage of the job being done, published on YouTube by someone else and played from YouTube in its own
   player (user/videos.js is the list). It is only something to refer to: one picture with a play mark on the step, the video
   under it if the person taps it, and nothing else. It never holds the step back and asks the person nothing. A step with no
   real video of its job has no button at all: nothing is drawn or made up to fill the gap.

   Which video a step gets is worked out from the step's own words, and falls back on the fix it belongs to:
     1. a fix that is one job from start to finish (a backwash, a tonner change) shows that job's video on every step;
     2. otherwise the step's words name the job (grease, megger, belt, impeller …);
     3. otherwise the fix's own job, where it has one;
     4. otherwise no video.
   The person gets the video spoken in their own language where one was found, then one with no known speech, then Hindi for a
   Marathi speaker, then English. The spoken language is shown on the button in its own script.

   window.US_WATCH = { isFix, jobOf, pick, videoOf, inline, frame, card, coverage, time, LANG } */
(function () {
  'use strict';
  const W = window; const arr = (x) => (Array.isArray(x) ? x : []);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const JOBS = () => (W.US_VIDEOS && W.US_VIDEOS.jobs) || {};

  /* a fix that is one job from its first step to its last */
  const WHOLE = {
    f_backwash: 'backwash', f_softener_regen: 'softener', f_cartridge_replace: 'cartridge', f_ro_cip: 'ro_cip', f_cip: 'mbr_cip', f_uv_lamp: 'uv',
    f_tonner_change: 'tonner', f_cl_leak: 'cl_leak', f_cloth_change: 'filter_press', f_dose_cal: 'dosing_cal', f_poly_jar_test: 'jar_test',
    f_pc_pump_pm: 'pc_pump', f_tube_clean: 'tube_clean', f_diffuser_clean: 'diffuser', f_probe_clean: 'probe_clean', f_pump_prime: 'prime',
    f_float_check: 'float', f_foam_control: 'foam', f_compressor_pm: 'compressor', f_ct_clean: 'cooling_tower', f_ogt_pm: 'oil_skimmer',
  };
  /* a fix's own job, for the steps whose words name no other */
  const MAIN = { f_blower: 'blower_filter', f_blower_pm: 'blower_service', f_motor_trip: 'overload', f_pump_lift: 'pump_lift', f_scraper_pm: 'scraper', f_valve_stroke: 'valve', f_dosing_pump_pm: 'dosing_diaphragm' };

  const onBlower = (f) => arr(f.forTypes).some((t) => /blower/i.test(t));
  /* a step that advises a change to the plant is not a job to be shown */
  const ADVICE = /^(consider|review|add|provide|install|plan|set up|set a|expect|enforce|give|run awareness|keep a|include|usually|see)\b/i;
  /* the first rule a step's words meet names its job: [job, words, only where] */
  const RULES = [
    ['megger', /megger|insulation resistance/i],
    ['phases', /all three phases|on all phases|supply voltage/i],
    ['overload', /overload (relay|setting|indications)|reset(ting)? the overload|torque limiter|panel for trip/i],
    ['dg', /DG has taken load/],
    ['confined', /gas detector/i],
    ['conveyor_belt', /align the belt/i],
    ['belt', /\bbelts?\b/i, onBlower],
    ['blower_filter', /(intake|suction) filters?/i],
    ['blower_oil', /\boil\b(?! &)/i, onBlower],
    ['gear_oil', /gearbox oil|the oil level/i],
    ['bearing_replace', /replace bearings|bearings for noise/i],
    ['chain', /chain tension|replace the chain/i],
    ['valve', /exercise valves|stroke the valve/i],
    ['seal_oil', /seal chamber|oil chamber|replace the seal per/i],
    ['grease', /^grease\b|\bgrease (both|the)\b|lubricate\b/i],
    ['nrv', /\bNRV\b|non-return valve/],
    ['air_leak', /soap test/i],
    ['diffuser', /diffuser/i],
    ['pump_lift', /lift the pump|clean the impeller|clean impeller|rags from the impeller/i],
    ['mech_seal', /mechanical seal/i],
    ['prime', /prime the pump|air release valve/i],
    ['alignment', /realign the pump/i],
    ['impeller_replace', /replace the impeller/i],
    ['pc_pump', /\bstator\b/i],
    ['float', /\bfloat\b/i],
    ['dosing_cal', /drawdown|calibration column/i],
    ['dosing_diaphragm', /diaphragm/i],
    ['chem_transfer', /drum pump/i],
    ['ph_cal', /buffers/i],
    ['do_read', /portable DO meter|DO at several points/],
    ['do_probe', /sensor tip/i],
    ['do_cal', /recalibrate/i, (f) => /_do_/.test(f.id)],
    ['sv30', /SV-?30/i],
    ['jar_test', /jar test/i],
    ['tube_clean', /clean (the )?tube|clean deposits from tubes/i],
    ['clarifier_clean', /v-notches|launders/i],
    ['blanket', /blanket depth/i],
    ['rotameter', /rotameter/i],
    ['foam', /anti-?foam|water sprays|remove foam/i],
    ['screen_run', /full cycles|free travel/i],
    ['loto', /lock.?out|\bLOTO\b|hang the tag/i],
  ];

  function isFix(flow, causes) { return !!flow && flow.kind !== 'diagnostic' && arr(flow.steps).length > 0 && (flow.use === 'fix' || arr(causes).some((c) => c && c.fix === flow.id)); }

  /* the job a step shows, '' for none; and how it was reached: 'fix' (the whole fix is one job), 'words' or 'own' (the fix's own job) */
  function reach(flow, i) {
    const s = flow && arr(flow.steps)[i]; if (!s) return ['', '']; const J = JOBS(); const has = (k) => !!(k && J[k] && J[k].v.length);
    if (has(WHOLE[flow.id])) return [WHOLE[flow.id], 'fix'];
    const text = String(s.text || '').replace(/\(see [^)]*\)/gi, ' ').trim();
    if (!ADVICE.test(text)) { for (const [job, re, only] of RULES) { if (re.test(text) && (!only || only(flow)) && has(job)) return [job, 'words']; } }
    if (has(MAIN[flow.id])) return [MAIN[flow.id], 'own'];
    return ['', ''];
  }
  const jobOf = (flow, i) => reach(flow, i)[0];

  /* the video of a job for a person: their own language first */
  const ORDER = { en: ['en', '', 'hi'], hi: ['hi', '', 'en'], mr: ['mr', 'hi', '', 'en'], ta: ['ta', '', 'en', 'hi'] };
  function pick(job, lang) { const j = JOBS()[job]; if (!j || !j.v.length) return null; const want = ORDER[lang] || ORDER.en; for (const l of want) { const v = j.v.find((x) => x.lang === l); if (v) return v; } return j.v[0]; }
  function videoOf(flow, i, lang) { const job = jobOf(flow, i); const v = job ? pick(job, lang) : null; return v ? { job, name: JOBS()[job].name, v } : null; }

  const LANG = { en: 'English', hi: 'हिन्दी', mr: 'मराठी', ta: 'தமிழ்' };
  const time = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const thumb = (v) => `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;
  const player = (v, lang) => `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&playsinline=1&rel=0&hl=${lang || 'en'}`;
  const link = (v) => `https://www.youtube.com/watch?v=${v.id}`;
  const IC = {
    play: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  };
  const facts = (v) => `<span class="us-vid-f"><span>${time(v.s)}</span>${v.lang && LANG[v.lang] ? `<span lang="${v.lang}">${LANG[v.lang]}</span>` : ''}</span>`;

  /* on a fix step of the phone. Not asked for: one button, a picture from the video with a play mark, its length and its spoken
     language. Asked for: the video in YouTube's player, and a button that puts it away. o = { open, still }; a still frame (a
     frame of the review page's gallery, before anyone has tapped it) shows the picture in place of the player, so a page of
     frames loads no player; the picture is itself a button, and tapping it plays the video there. */
  function inline(flow, i, L, o) {
    o = o || {}; const hit = videoOf(flow, i, L.lang); if (!hit) return ''; const v = hit.v;
    if (!o.open) return `<div class="us-vid"><button type="button" class="us-vid-b" data-act="wt-toggle" aria-expanded="false"><span class="us-vid-th"><img src="${thumb(v)}" alt="" loading="lazy" width="320" height="180"><span class="us-vid-pl">${IC.play}</span></span><span class="us-vid-tx"><b>${L.T('Watch how')}</b>${facts(v)}</span></button></div>`;
    const pic = o.still ? `<button type="button" class="us-vid-go" data-act="wt-play" aria-label="${L.T('Watch how')}"><img src="${thumb(v)}" alt="" loading="lazy" width="320" height="180"><span class="us-vid-pl">${IC.play}</span></button>`
      : `<iframe src="${player(v, L.lang)}" title="${L.T('Video of this step')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    return `<div class="us-vid is-open"><div class="us-vid-pic${v.tall ? ' is-tall' : ''}" data-video="${v.id}">${pic}</div><button type="button" class="us-vid-x" data-act="wt-toggle" aria-expanded="true">${IC.x}<span>${L.T('Hide the video')}</span></button></div>`;
  }

  /* a video as a small picture: the console's flow page and the review page. Tapped, it plays in place, under its row (place()
     below); the link to YouTube is what a new tab or a page without scripts falls back on. */
  function frame(v) { return `<a class="wt-th${v.tall ? ' is-tall' : ''}" href="${link(v)}" target="_blank" rel="noopener" data-wt-video="${v.id}"${v.tall ? ' data-wt-tall="1"' : ''} title="Play it here"><img src="${thumb(v)}" alt="" loading="lazy" width="320" height="180"><span class="us-vid-pl">${IC.play}</span></a>`; }
  function playing(id, tall) { return `<div class="wt-play${tall ? ' is-tall' : ''}" data-wt-playing="${id}"><div class="wt-play-pic"><iframe src="${player({ id }, 'en')}" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><div class="wt-play-b"><button type="button" data-wt-close>${IC.x}<span>Hide the video</span></button><a href="${link({ id })}" target="_blank" rel="noopener">Open on YouTube</a></div></div>`; }
  /* one video plays at a time on a page: tapping a small picture puts the player under that picture's row */
  function place(a) {
    const id = a.getAttribute('data-wt-video'); const row = a.closest('.wt-vs') || a.parentNode; const was = document.querySelector('[data-wt-playing]'); const same = was && was.getAttribute('data-wt-playing') === id && was.previousElementSibling === row;
    if (was) was.remove(); if (same) return; row.insertAdjacentHTML('afterend', playing(id, a.hasAttribute('data-wt-tall')));
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', (ev) => {
    const t = ev.target; if (!t || !t.closest) return;
    const shut = t.closest('[data-wt-close]'); if (shut) { const p = shut.closest('[data-wt-playing]'); if (p) p.remove(); return; }
    const a = t.closest('a[data-wt-video]'); if (!a || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault(); place(a);
  });
  const spoken = (v) => (v.lang ? { en: 'English', hi: 'Hindi', mr: 'Marathi', ta: 'Tamil' }[v.lang] : 'language not known');

  /* a fix flow's steps and the video each shows, in every language one was found in: the console's flow page */
  function card(flow) {
    const J = JOBS(); const rows = arr(flow.steps).map((s, i) => { const job = jobOf(flow, i); const j = job && J[job];
      return `<li class="wt-row${j ? '' : ' is-none'}"><span class="wt-n">${i + 1}</span><div class="wt-b"><p class="wt-s">${esc(s.text)}</p>${j ? `<p class="wt-j">${esc(j.name)}</p><div class="wt-vs">${j.v.map((v) => `<div class="wt-v">${frame(v)}<span>${time(v.s)} · ${spoken(v)}</span><span class="wt-by">${esc(v.by)}</span></div>`).join('')}</div>` : '<p class="wt-j">No video for this step</p>'}</div></li>`; });
    return `<ol class="wt-list">${rows.join('')}</ol>`;
  }

  /* how far the videos reach over a library: fixes, steps, and for each job the steps that show it */
  function coverage(lib) {
    const fx = arr(lib.flows).filter((f) => isFix(f, lib.causes)); const by = {}; let steps = 0; let withV = 0; let fixes = 0;
    fx.forEach((f) => { let any = false; arr(f.steps).forEach((s, i) => { steps++; const [job, how] = reach(f, i); if (!job) return; withV++; any = true; (by[job] = by[job] || []).push({ flow: f.id, i, how }); }); if (any) fixes++; });
    return { fixes: fx.length, fixesWith: fixes, steps, stepsWith: withV, by };
  }

  W.US_WATCH = { isFix, jobOf, reach, pick, videoOf, inline, frame, playing, card, coverage, time, LANG, spoken, link };
})();
