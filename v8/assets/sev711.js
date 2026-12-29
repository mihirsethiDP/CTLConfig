/* v7/11 · sev711.js — severity has three lines, and Emergency is a mark.
   Until now a reading could carry four lines: Caution, Minor, Major and Emergency. Now it carries up to three (any one, two or
   all three of Caution, Minor and Major), and the safe range is whatever lies inside the first line that is set.
   Emergency is no longer a line. It is a mark on an alert: a marked alert is an emergency when it reaches its Major line.
   This file moves the library as shipped, and the sample plants' own limits, onto that, before any plant reads them:
     - an alert whose only line was Emergency (a trip, a flood switch, a gas leak) keeps that line as Major and is marked Emergency
     - an alert that had an Emergency line beyond other lines keeps the other lines; the Emergency value is taken out and listed
       in window.V7SEV3.dropped, because nobody has said yet whether that alert should be marked
   window.V7SEV3 = { LINES, moved: [where], dropped: [{ where, value }] } */
(function () {
  'use strict';
  const W = window; const SEED = W.SEED; const LINES = ['caution', 'minor', 'major'];
  const moved = []; const dropped = []; const arr = (x) => (Array.isArray(x) ? x : []);
  function fold(lim, holder, where) {
    if (!lim || lim.emergency == null) return;
    if (!LINES.some((b) => lim[b] != null)) { lim.major = lim.emergency; if (holder) holder.emergency = true; moved.push(where); }
    else dropped.push({ where, value: lim.emergency });
    lim.emergency = null;
  }
  if (SEED) {
    arr(SEED.standardSets).forEach((t) => arr(t.alerts).forEach((a) => fold(a.limits, a, `${t.type} \u00b7 ${a.name}`)));
    arr(SEED.sensors).forEach((s) => fold(s.limits, null, `sample plant \u00b7 ${s.tag || s.name}`));
    arr(SEED.alerts).forEach((a) => { if (a.custom && typeof a.custom === 'object') fold(a.custom, a, `sample plant \u00b7 ${a.name}`); });
  }
  arr(W.CATALOGUE).forEach((c) => arr(c.nextPhase && c.nextPhase.alerts).forEach((a) => fold(a.limits, a, `${c.type} \u00b7 ${a.name}`)));
  W.V7SEV3 = { LINES, moved, dropped };
}());
