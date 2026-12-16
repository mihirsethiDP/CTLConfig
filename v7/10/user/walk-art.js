/* v7/10 · user/walk-art.js — the pictures of a fix walkthrough.
   A walkthrough is not filmed. Each step of a fix flow is drawn as a short animated scene: the equipment the fix is on, the
   part the step is about, and what is done to it. This file holds the drawings only:
   - seven sets (the place a step happens): equipment on a skid, a tank, a screen channel, the MCC, a pipe line, a vessel, the bench;
   - the parts of each set, with where they sit, so a scene can point at one and a person can be asked to tap it;
   - the motions (lock out, clean, turn, read, wait, photograph and so on) that play over a part.
   Every scene is one SVG, 320 by 300. Motion is CSS only (walk.css): an element's drawn state is how the step ENDS, and the
   animation runs up to it, so a scene with motion switched off still shows the step done.
   window.US_ART = { scene(shot) → svg string, parts(set, v) → {key: [x, y]}, LABEL, SETS } */
(function () {
  'use strict';
  const W = window;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = (x, y, w, h, c, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx == null ? 3 : rx}" class="${c}"/>`;
  const C = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`;
  const E = (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="${c}"/>`;
  const Ln = (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${c}"/>`;
  const P = (d, c) => `<path d="${d}" class="${c}"/>`;
  const Tx = (x, y, t, c) => `<text x="${x}" y="${y}" class="${c || 'tx'}">${esc(t)}</text>`;
  const at = (x, y, inner, cls) => `<g${cls ? ` class="${cls}"` : ''} transform="translate(${x} ${y})">${inner}</g>`;
  /* a group that turns about a point of the picture */
  const piv = (cx, cy, cls, inner) => `<g class="${cls}" style="transform-origin:${cx}px ${cy}px">${inner}</g>`;
  /* something that is there (yes), arrives during the step (in) or leaves during it (out) */
  const vis = (state, inner, cls) => (!state || state === 'no' ? '' : `<g class="${cls || ''}${state === 'in' ? ' wt-in' : state === 'out' ? ' wt-out' : ''}">${inner}</g>`);
  /* something lifted clear by dy: lifted (yes), being lifted (in), being put back (out) */
  const lift = (state, dy, inner) => `<g class="${state === 'in' ? 'wt-up wt-up-in' : state === 'yes' ? 'wt-up' : state === 'out' ? 'wt-up-out' : 'wt-up0'}" style="--dy:${-dy}px">${inner}</g>`;

  /* ── small shared drawings ───────────────────────────────────────────────────────────────────────────── */
  const floor = () => R(0, 250, 320, 50, 'fl', 0) + Ln(0, 250, 320, 250, 'fll');
  const wheel = (cx, cy, r, on) => piv(cx, cy, 'wt-whl' + (on ? ' wt-turn' : ''), C(cx, cy, r, 'whl') + Ln(cx - r, cy, cx + r, cy, 'spk') + Ln(cx, cy - r, cx, cy + r, 'spk')) + C(cx, cy, 1.6, 'ndlc');
  const bow = (cx, cy, w, h, c) => P(`M${cx - w} ${cy - h}L${cx + w} ${cy + h}V${cy - h}L${cx - w} ${cy + h}Z`, c || 'vlv');
  const dial = (cx, cy, r, cls) => C(cx, cy, r, 'dial') + piv(cx, cy, 'wt-ndl' + (cls ? ' ' + cls : ''), Ln(cx, cy, cx, cy - r + 2.5, 'ndl')) + C(cx, cy, 1.5, 'ndlc');
  const padlock = () => P('M3 8V5.5a5 5 0 0 1 10 0V8', 'pad-s') + R(0, 8, 16, 12, 'pad-b', 3) + C(8, 14, 1.8, 'pad-k') + Ln(8, 20, 8, 25, 'tag-s') + R(3.5, 25, 9, 11, 'tag-r', 2);
  const drops = (x, y, n, cls) => `<g class="wt-drops${cls ? ' ' + cls : ''}">${Array.from({ length: n || 3 }, (_, i) => `<path d="M${x} ${y}q-3.2 5 0 7.4q3.2 -2.4 0 -7.4z" class="dr d${i + 1}"/>`).join('')}</g>`;
  const bubbles = (x, y0, cls) => `<g class="wt-bub${cls ? ' ' + cls : ''}">${[0, 1, 2, 3].map((i) => C(x + (i % 2 ? 3 : -3), y0 - 8 - i * 4, 2 + (i % 2), 'bb b' + (i + 1))).join('')}</g>`;
  const wave = (x1, x2, y) => { let d = `M${x1} ${y}`; for (let x = x1; x < x2; x += 20) d += `q5 -3 10 0t10 0`; return d; };
  const lobe = (cx, cy) => P(`M${cx} ${cy - 10}C${cx + 7} ${cy - 10} ${cx + 4} ${cy - 3} ${cx + 3} ${cy}C${cx + 4} ${cy + 3} ${cx + 7} ${cy + 10} ${cx} ${cy + 10}C${cx - 7} ${cy + 10} ${cx - 4} ${cy + 3} ${cx - 3} ${cy}C${cx - 4} ${cy - 3} ${cx - 7} ${cy - 10} ${cx} ${cy - 10}Z`, 'lobe');
  const imp = (cx, cy, r) => [0, 120, 240].map((a) => `<path d="M${cx} ${cy}q${r * 0.6} ${-r * 0.2} ${r * 0.7} ${-r * 0.8}" class="blade" transform="rotate(${a} ${cx} ${cy})"/>`).join('') + C(cx, cy, 2.4, 'ndlc');
  const rags = (x, y) => P(`M${x - 8} ${y - 2}q4 -7 8 -1t8 2q-3 6 -8 3t-8 -4z`, 'rag') + P(`M${x - 2} ${y + 3}q5 4 9 -1`, 'rag2');
  const person = (x, y, c) => C(x, y, 9, c || 'skin') + P(`M${x - 16} ${y + 44}v-18a16 14 0 0 1 32 0v18z`, 'suit');

  /* the local control panel: isolator, a dial, start and stop, a lamp. 46 wide, 96 tall. */
  function lp(x, y, s, o) {
    o = o || {}; const ix = x + 23; const iy = y + 20; const k = s.lock;
    let h = (o.legs ? R(x + 6, y + 94, 5, o.legs + 2, 'k2', 0) + R(x + 35, y + 94, 5, o.legs + 2, 'k2', 0) : '') + R(x, y, 46, 96, 'k2', 5) + R(x + 4, y + 4, 38, 88, 'k3', 3);
    h += C(ix, iy, 10.5, 'm') + piv(ix, iy, 'wt-iso' + (k === 'in' ? ' is-off wt-iso-in' : k === 'out' ? ' wt-iso-out' : k === 'on' ? ' is-off' : ''), R(ix - 2.6, iy - 9, 5.2, 18, 'iso', 2));
    h += dial(ix, y + 48, 10, s.run === 'off' || s.run === 'down' ? 'is-low' : '');
    h += C(x + 14, y + 74, 5.5, 'gn') + C(x + 32, y + 74, 5.5, 'rd') + C(ix, y + 88, 2.6, 'lamp' + (s.flag('trip') === 'yes' || s.flag('trip') === 'out' ? ' on' : ''));
    if (k !== 'no') h += at(ix + 5, iy, `<g class="wt-pad${k === 'in' ? ' wt-pad-in' : k === 'out' ? ' wt-out' : ''}">${padlock()}</g>`);
    return h;
  }
  const LP = (x, y) => ({ isolator: [x + 23, y + 20], ammeter: [x + 23, y + 48], start: [x + 14, y + 74], reset: [x + 32, y + 74] });

  /* ── set 1: equipment on a skid (a blower or a pump) with its motor and panel ─────────────────────────── */
  function machine(s) {
    const pump = s.v === 'pump'; let h = floor() + lp(12, 130, s, { legs: 24 }) + R(92, 238, 216, 12, 'k2', 3);
    h += R(100, 192, 9, 36, 'b2', 3) + R(108, 186, 62, 46, 'b', 9) + [118, 128, 138, 148, 158].map((x) => Ln(x, 191, x, 227, 'fin')).join('') + R(126, 176, 24, 12, 'b2', 3) + R(114, 232, 12, 6, 'k2', 0) + R(152, 232, 12, 6, 'k2', 0) + R(170, 204, 12, 9, 'm', 2);
    h += vis(s.flag('hot'), P('M124 170q4 -5 0 -10q-4 -5 0 -10M139 170q4 -5 0 -10q-4 -5 0 -10M154 170q4 -5 0 -10q-4 -5 0 -10', 'heat'), 'wt-heat');
    if (!pump) {
      h += piv(186, 208, 'wt-spin', C(186, 208, 9, 'm') + Ln(186, 201, 186, 215, 'spk') + Ln(179, 208, 193, 208, 'spk')) + piv(218, 201, 'wt-spin', C(218, 201, 13, 'm') + Ln(218, 190, 218, 212, 'spk') + Ln(207, 201, 229, 201, 'spk'));
      h += P('M186 199L218 188M186 217L218 214', 'belt' + (s.focus === 'belt' && s.act === 'press' ? ' wt-belt-press' : '')) + R(174, 182, 60, 40, 'guard', 9);
      h += R(234, 172, 64, 58, 'b', 12) + R(241, 180, 50, 42, 'k', 10) + piv(255, 201, 'wt-spin', lobe(255, 201)) + piv(277, 201, 'wt-spin rev', lobe(277, 201)) + R(298, 192, 8, 18, 'm', 2);
      /* intake filter: a can on top, with the element that lifts out */
      h += R(243, 150, 10, 24, 'm', 0) + R(231, 108, 34, 44, 'b2', 7);
      h += lift(s.flag('out:filter'), LIFT['machine:blower'].filter, R(236, 113, 24, 34, 'flt', 4) + [120, 127, 134, 141].map((y) => Ln(238, y, 258, y, 'rib')).join('') + vis(s.dirt('filter'), [[241, 118], [252, 124], [245, 131], [255, 138], [240, 141], [249, 116]].map((p) => C(p[0], p[1], 2.2, 'dirt')).join('')));
      /* discharge with its valve and gauge */
      h += R(280, 116, 10, 58, 'm', 0) + R(280, 106, 40, 10, 'm', 0) + bow(304, 111, 6, 5) + Ln(304, 106, 304, 98, 'stem') + wheel(304, 95, 7, s.turn === 'valve') + R(290, 136, 6, 3, 'm', 0) + dial(304, 137, 8, s.run === 'off' || s.run === 'down' ? 'is-low' : '');
      h += P('M285 172V111H320', 'flow');
    } else {
      h += R(182, 199, 22, 20, 'guard2', 4) + R(204, 198, 14, 22, 'm', 2) + C(246, 208, 27, 'b') + C(246, 208, 14, 'k') + piv(246, 208, 'wt-spin', imp(246, 208, 13));
      h += R(238, 112, 16, 72, 'm', 0) + R(238, 100, 82, 14, 'm', 0) + R(254, 150, 9, 6, 'm', 0) + wheel(268, 153, 6, s.turn === 'valve') + vis(s.flag('vent'), drops(268, 160, 3), 'wt-vent');
      h += R(272, 202, 48, 14, 'm', 0) + R(292, 198, 9, 22, 'b2', 2) + vis(s.dirt('suction'), rags(296, 209)) + R(283, 91, 4, 9, 'm', 0) + dial(285, 84, 8, s.run === 'off' || s.run === 'down' ? 'is-low' : '');
      h += P('M320 209H274M246 182V107H320', 'flow');
    }
    return h + Tx(200, 247, s.tag || '', 'tag');
  }
  const P_MACHINE = (v) => Object.assign(LP(12, 130), { motor: [139, 209] }, v === 'pump'
    ? { coupling: [193, 209], bearing: [211, 209], casing: [246, 208], valve: [268, 153], suction: [296, 209], gauge: [285, 84] }
    : { belt: [203, 203], casing: [266, 201], bearing: [302, 201], filter: [248, 128], valve: [304, 100], gauge: [304, 137] });

  /* ── set 2: a tank seen from the side: aeration, clarifier, sump, dosing, digester or a mixed tank ────── */
  function basin(s) {
    const v = s.v; const o = s.opt; const wl = v === 'clar' ? 122 : v === 'dig' ? 128 : 136; let h = floor();
    const bridge = v !== 'sump' && v !== 'mix';
    h += lp(8, 134, s, { legs: 20 });
    if (bridge) h += Ln(104, 98, 104, 80, 'post') + Ln(288, 98, 288, 80, 'post') + Ln(104, 80, 288, 80, 'post') + R(100, 98, 192, 5, 'm', 1);
    /* inflow with its gate */
    h += R(0, 92, 84, 8, 'm', 0) + bow(40, 96, 6, 5) + Ln(40, 91, 40, 86, 'stem') + wheel(40, 82, 7, s.turn === 'inlet') + P(`M82 100V${wl}`, 'pour' + (s.flag('shut') === 'yes' ? ' is-off' : ''));
    /* water */
    const hi = s.flag('high');
    h += `<g class="wt-water${hi === 'yes' ? ' wt-high' : hi === 'out' ? ' wt-high-out' : hi === 'in' ? ' wt-high wt-high-in' : ''}" style="transform-origin:0 244px">${R(72, wl, 212, 244 - wl, 'w', 0)}${P(wave(72, 284, wl), 'wv')}</g>`;
    if (v === 'aer') {
      h += R(0, 58, 81, 6, 'air', 0) + R(76, 58, 5, 180, 'air', 0) + bow(24, 61, 6, 5) + Ln(24, 56, 24, 52, 'stem') + wheel(24, 48, 7, s.turn === 'airvalve');
      h += R(84, 236, 188, 4, 'm', 2) + [100, 140, 180, 220, 260].map((x) => E(x, 234, 12, 3, 'm')).join('');
      const ch = s.dirt('diffuser');
      h += [100, 140, 180, 220, 260].map((x, i) => (i % 2 && ch === 'yes' ? '' : i % 2 && ch === 'out' ? vis('in', bubbles(x, 230)) : bubbles(x, 230))).join('');
      if (o.media) {
        const pile = s.dirt('sieve');
        h += `<g class="wt-drift">${[[96, 160], [118, 200], [142, 170], [150, 218], [170, 150], [188, 196], [206, 168], [214, 214], [236, 184], [252, 156], [258, 208], [128, 226]].map((p) => C(p[0], p[1], 3.6, 'med')).join('')}</g>`;
        h += R(278, 150, 6, 58, 'sieve', 1) + [158, 168, 178, 188, 198].map((y) => Ln(279, y, 283, y, 'rib')).join('') + vis(pile, [[272, 160], [270, 170], [273, 180], [270, 190], [272, 200], [266, 176], [266, 188]].map((p) => C(p[0], p[1], 3.6, 'med')).join(''));
      }
      h += R(292, 232, 28, 7, 'm', 0) + bow(306, 235, 6, 5) + Ln(306, 230, 306, 226, 'stem') + wheel(306, 222, 6, s.turn === 'waste');
    }
    if (v === 'clar') {
      const bh = s.flag('bhigh');
      h += `<g class="wt-blanket${bh === 'yes' ? ' wt-bl-high' : bh === 'out' ? ' wt-bl-out' : ''}" style="transform-origin:0 244px">${P('M72 244V214q26 -8 53 0t53 0t53 0t53 0V244Z', 'sl')}</g>`;
      if (o.tubes) h += `<g class="tubes">${P('M150 190L170 146H270L250 190Z', 'tb')}${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => Ln(162 + i * 12, 190, 182 + i * 12, 146, 'rib')).join('')}${vis(s.dirt('tubes'), [[172, 178], [196, 170], [220, 180], [244, 166], [208, 156]].map((p) => C(p[0], p[1], 3, 'dirt')).join(''))}</g>`;
      h += Ln(128, 80, 128, 232, 'stick') + R(125, 76, 6, 8, 'm', 1);
      h += R(164, 62, 28, 36, 'b', 6) + [72, 80, 88].map((y) => Ln(168, y, 188, y, 'fin')).join('') + R(176, 103, 4, 134, 'm', 0) + piv(178, 238, 'wt-prop slow', R(108, 236, 140, 4, 'm', 2));
      h += R(292, 226, 6, 6, 'm', 0) + R(301, 150, 7, 66, 'm', 0) + C(304, 226, 11, 'b') + piv(304, 226, 'wt-spin', imp(304, 226, 8));
    }
    if (v === 'aer' || v === 'clar' || v === 'dose' || v === 'dig') {
      const dy = v === 'dig' ? -22 : 0;
      /* the probe and its transmitter */
      if (v !== 'clar') h += Ln(128, 76 + dy, 128, 152, 'cab') + R(124, 150, 8, 26, 'pr', 3) + C(128, 178, 2.2, 'prt') + R(114, 54 + dy, 28, 22, 'k2', 4) + R(118, 58 + dy, 20, 9, 'scr', 2);
      /* the dosing skid: a day tank, a dosing pump, a line to the water */
      h += Ln(216, 74 + dy, 216, 98, 'post') + Ln(280, 74 + dy, 280, 98, 'post') + R(246, 28 + dy, 38, 46, 'b2', 6) + R(250, 48 + dy, 30, 22, 'chem', 3) + R(212, 56 + dy, 26, 18, 'b', 4) + wheel(225, 65 + dy, 5, s.turn === 'doser') + P(`M225 ${74 + dy}V${v === 'dig' ? 96 : 110}`, 'tube');
      h += vis(s.flag('dosing'), drops(225, v === 'dig' ? 100 : 112, 3), 'wt-dose');
    }
    if (v === 'dig') h += P('M64 104Q178 50 292 104', 'dome') + R(172, 44, 12, 20, 'm', 0) + R(160, 38, 36, 8, 'm', 3) + bubbles(120, 230, 'slow') + bubbles(210, 230, 'slow');
    if (v === 'sump') {
      h += R(140, 66, 70, 5, 'm', 1) + Ln(160, 71, 160, 240, 'rail') + Ln(190, 71, 190, 240, 'rail') + R(196, 84, 124, 8, 'm', 0) + R(196, 90, 8, 128, 'm', 0);
      h += R(92, 216, 26, 26, 'b2', 5) + R(102, 206, 6, 12, 'm', 0) + vis(s.flag('pump2'), C(105, 229, 7, 'gn') + piv(105, 229, 'wt-spin2', imp(105, 229, 6)));
      h += lift(s.flag('out:pump'), LIFT['basin:sump'].pump, Ln(175, 71, 175, 206, 'chain') + R(156, 206, 38, 34, 'b', 7) + R(162, 240, 26, 4, 'k2', 1) + C(175, 226, 9, 'k') + piv(175, 226, 'wt-spin', imp(175, 226, 8)) + R(190, 212, 8, 8, 'm', 1) + vis(s.dirt('pump'), rags(175, 226)));
      const fu = s.flag('out:float');
      h += Ln(240, 104, 240, wl - 6, 'cab') + R(232, 100, 16, 5, 'm', 1) + vis(s.dirt('float'), rags(240, wl - 14)) + piv(240, wl - 6, 'wt-float' + (fu === 'in' ? ' wt-float-in' : fu === 'yes' ? ' is-up' : ''), E(240, wl + 4, 6, 10, 'flo'));
      h += R(271, 112, 7, 128, 'staff', 1) + [124, 140, 156, 172, 188, 204, 220].map((y) => Ln(271, y, 275, y, 'rib')).join('');
    }
    if (v === 'mix') {
      h += R(120, 96, 116, 6, 'm', 1) + R(164, 56, 28, 40, 'b', 6) + [66, 74, 82].map((y) => Ln(168, y, 188, y, 'fin')).join('') + R(176, 102, 4, 110, 'm', 0);
      h += piv(178, 214, 'wt-prop', E(166, 214, 12, 4.5, 'm') + E(190, 214, 12, 4.5, 'm')) + C(178, 214, 4, 'm') + vis(s.dirt('prop'), rags(178, 214)) + P('M120 180q18 10 36 0M200 180q18 10 36 0M130 232q20 -8 40 0', 'swirl');
    }
    h += vis(s.flag('foam'), [84, 104, 126, 150, 172, 196, 218, 242, 264].map((x, i) => E(x, wl - 2, 13, 5 + (i % 3), 'foam')).join(''), 'wt-foam');
    /* the walls are drawn over the water */
    h += R(64, 104, 8, 146, 'cw', 0) + R(284, 104, 8, 146, 'cw', 0) + R(64, 244, 228, 8, 'cw', 0);
    if (v !== 'clar' && v !== 'sump') h += R(284, wl - 2, 8, 7, 'w', 0);
    h += R(292, wl - 4, 28, 11, 'cw2', 0);
    return h + Tx(178, 264, s.tag || '', 'tag');
  }
  const P_BASIN = (v) => { const wl = v === 'clar' ? 122 : v === 'dig' ? 128 : 136; const dy = v === 'dig' ? -22 : 0;
    const p = Object.assign(LP(8, 134), { water: [178, wl + 44], inlet: [40, 90], outlet: [304, wl + 2] });
    if (v === 'aer') Object.assign(p, { probe: [128, 163], doser: [225, 65], diffuser: [180, 232], airvalve: [24, 52], foam: [196, wl - 2], media: [206, 190], sieve: [281, 178], waste: [306, 226] });
    if (v === 'clar') Object.assign(p, { blanket: [128, 212], tubes: [212, 168], pump: [304, 226], doser: [225, 65], foam: [196, wl - 2], motor: [178, 80] });
    if (v === 'dose') Object.assign(p, { probe: [128, 163], doser: [225, 65], chem: [265, 52] });
    if (v === 'dig') Object.assign(p, { probe: [128, 163], doser: [225, 65 + dy], gas: [178, 44] });
    if (v === 'sump') Object.assign(p, { pump: [175, 224], float: [240, wl + 2], level: [274, 160], pump2: [105, 229] });
    if (v === 'mix') Object.assign(p, { motor: [178, 76], prop: [178, 214] });
    return p; };

  /* ── set 3: a screen in its channel, with the rake, the drive and the skip ────────────────────────────── */
  function screen(s) {
    const ch = s.dirt('bars'); let h = R(0, 244, 320, 56, 'fl', 0);
    /* downstream water, then upstream: higher while the screen is choked */
    h += P('M163 204H320V244H150Z', 'w');
    h += `<g class="wt-water${ch === 'yes' ? ' wt-high' : ch === 'out' ? ' wt-high-out' : ''}" style="transform-origin:0 244px;--hi:1.7">${P('M0 204H164L150 244H0Z', 'w')}${P(wave(0, 160, 204), 'wv')}</g>`;
    h += R(0, 244, 320, 8, 'cw', 0) + R(0, 120, 96, 6, 'm', 1) + Ln(96, 126, 96, 244, 'post') + lp(10, 24, s);
    /* the screen: bars from the channel floor up to the head */
    h += P('M144 244L200 84L212 88L156 244Z', 'bars') + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => Ln(149 + i * 5.6, 232 - i * 16, 157 + i * 5.6, 235 - i * 16, 'rib')).join('');
    h += vis(ch, rags(158, 226) + rags(166, 204) + rags(172, 186) + rags(161, 214), 'wt-deb');
    h += `<g class="wt-rake${s.run === 'on' || s.run === 'up' ? ' is-on' : ''}${s.focus === 'bars' && s.act === 'clean' ? ' wt-rake-go' : ''}">${P('M150 222l14 5l-2 6l-14 -5z', 'ac')}</g>`;
    h += R(204, 60, 32, 22, 'b', 6) + piv(206, 88, 'wt-spin', C(206, 88, 8, 'm') + Ln(199, 88, 213, 88, 'spk') + Ln(206, 81, 206, 95, 'spk'));
    /* chute and skip */
    h += P('M214 92L246 118', 'chute') + R(226, 160, 94, 6, 'm', 1) + Ln(232, 166, 232, 244, 'post') + P('M238 122H300L292 160H246Z', 'b2') + vis(s.flag('skipfull'), rags(262, 134) + rags(278, 128) + rags(270, 146));
    h += R(116, 150, 6, 90, 'staff', 1) + R(258, 150, 6, 90, 'staff', 1);
    return h + Tx(60, 290, s.tag || '', 'tag');
  }
  const P_SCREEN = () => Object.assign(LP(10, 24), { timer: [33, 72], bars: [166, 200], rake: [186, 138], drive: [220, 72], skip: [268, 140], level: [119, 186] });

  /* ── set 4: the MCC: incomer meters and lamps, the main breaker, the overload relay, three feeders ────── */
  function panel(s) {
    const k = s.lock; const trip = s.flag('trip'); const pw = s.flag('nopower');
    let h = floor() + R(36, 30, 248, 220, 'k2', 7) + R(44, 38, 232, 98, 'k3', 4);
    h += [80, 124, 168].map((x, i) => dial(x, 74, 15, pw === 'yes' ? 'is-low' : pw === 'out' ? 'is-low wt-ndl-up' : i === 1 && s.flag('phase') === 'yes' ? 'is-low' : '') + Tx(x, 102, ['R', 'Y', 'B'][i], 'tx sm')).join('');
    h += C(212, 62, 6, 'lamp' + (s.flag('earth') === 'yes' ? ' on' : '')) + C(234, 62, 6, 'lamp red' + (trip === 'yes' ? ' on' : trip === 'out' ? ' on wt-lamp-out' : '')) + C(258, 62, 7, 'bl');
    h += R(196, 84, 72, 40, 'b', 5) + piv(232, 104, 'wt-iso' + (k === 'in' ? ' is-off wt-iso-in' : k === 'out' ? ' wt-iso-out' : k === 'on' ? ' is-off' : ''), R(228, 90, 8, 28, 'iso', 3));
    if (k !== 'no') h += at(244, 96, `<g class="wt-pad${k === 'in' ? ' wt-pad-in' : k === 'out' ? ' wt-out' : ''}">${padlock()}</g>`);
    h += R(56, 112, 96, 18, 'b', 4) + C(72, 121, 6, 'dial') + Tx(110, 125, 'A', 'tx sm');
    const fd = s.flag('order');
    h += [0, 1, 2].map((i) => { const x = 44 + i * 80; const on = fd === 'yes' || fd === 'in';
      return R(x, 146, 72, 94, 'k3', 4) + (i === 0 ? C(x + 36, 176, 13, 'b') + piv(x + 36, 176, 'wt-spin', imp(x + 36, 176, 10)) : i === 1 ? R(x + 18, 163, 36, 26, 'b', 8) + piv(x + 28, 176, 'wt-spin', lobe(x + 28, 176).replace('lobe', 'lobe sm')) + piv(x + 44, 176, 'wt-spin rev', lobe(x + 44, 176).replace('lobe', 'lobe sm')) : P(`M${x + 36} 162q-12 16 0 24q12 -8 0 -24z`, 'chem'))
        + C(x + 22, 216, 6, 'gn') + C(x + 50, 216, 6, 'rd') + (on ? `<g class="${fd === 'in' ? 'wt-in wt-o' + (i + 1) : ''}">${C(x + 60, 158, 8, 'ac')}${Tx(x + 60, 162, String(i + 1), 'tx num')}</g>` : ''); }).join('');
    h += R(290, 196, 28, 36, 'b', 4) + R(296, 186, 5, 12, 'm', 1) + P('M297 214q4 -6 7 0t7 0', 'spk') + vis(s.flag('dg'), C(304, 176, 4, 'smoke') + C(308, 166, 5, 'smoke') + C(304, 154, 6, 'smoke'), 'wt-smoke');
    return h + Tx(160, 264, s.tag || '', 'tag');
  }
  const P_PANEL = () => ({ meters: [124, 74], lamps: [223, 62], reset: [258, 62], isolator: [232, 104], relay: [72, 121], feeders: [160, 194], feeder1: [80, 194], feeder2: [160, 194], feeder3: [240, 194], dg: [304, 214] });

  /* ── set 5: a line of pipe with its valves, checked against the line card ─────────────────────────────── */
  function line(s) {
    const wr = s.flag('wrong'); let h = floor();
    h += R(8, 126, 52, 124, 'cw', 2) + R(12, 150, 44, 96, 'w', 0) + R(260, 160, 52, 90, 'cw', 2) + R(264, 196, 44, 50, 'w', 0);
    h += R(60, 196, 200, 12, 'm', 0) + P('M62 202H258', 'flow' + (wr === 'yes' ? ' is-off' : wr === 'out' ? ' wt-flow-in' : ''));
    h += [104, 160, 216].map((x, i) => { const bad = i === 1 && (wr === 'yes' || wr === 'out');
      return bow(x, 202, 9, 8, 'vlv' + (bad ? ' bad' + (wr === 'out' ? ' wt-bad-out' : '') : '')) + Ln(x, 194, x, 182, 'stem') + wheel(x, 176, 9, s.turn === 'valve' + (i + 1)) + Tx(x, 232, String(i + 1), 'tx sm'); }).join('');
    /* the line card: the same three valves, with the position each should be in */
    h += R(112, 34, 96, 76, 'card', 6) + R(146, 28, 28, 10, 'm', 3) + Ln(124, 70, 196, 70, 'cl') + [136, 160, 184].map((x) => bow(x, 70, 5, 4, 'cv') + P(`M${x - 4} 90l3 3l6 -7`, 'tick')).join('');
    return h + Tx(160, 264, s.tag || '', 'tag');
  }
  const P_LINE = () => ({ card: [160, 72], valve1: [104, 180], valve2: [160, 180], valve3: [216, 180], source: [34, 180], dest: [286, 206] });

  /* ── set 6: a vessel: a filter or softener, an ozonator with its air dryer, a chlorine tonner ─────────── */
  function vessel(s) {
    const v = s.v; let h = floor();
    if (v === 'ozone') {
      h += R(60, 130, 70, 120, 'b', 9) + C(95, 162, 10, s.flag('wet') === 'yes' ? 'dew wet' : s.flag('wet') === 'out' ? 'dew wt-dew-out' : 'dew') + R(88, 232, 14, 12, 'gl', 3) + vis(s.flag('drain'), drops(95, 246, 3), 'wt-vent') + R(130, 180, 40, 7, 'air', 0);
      h += R(170, 78, 112, 172, 'k2', 7) + R(182, 150, 88, 84, 'k', 6) + [196, 214, 232, 250].map((x) => R(x, 160, 8, 64, 'tube2', 4)).join('') + dial(250, 112, 13, s.run === 'off' || s.run === 'down' ? 'is-low' : '') + C(200, 104, 5, 'lamp red' + (s.flag('trip') === 'yes' ? ' on' : s.flag('trip') === 'out' ? ' on wt-lamp-out' : '')) + C(200, 124, 6, 'bl') + C(222, 124, 6, 'gn');
      return h + Tx(226, 264, s.tag || '', 'tag');
    }
    if (v === 'tonner') {
      const lk = s.flag('leak'); const mk = s.flag('mask');
      h += Ln(60, 40, 60, 250, 'post') + R(56, 110, 8, 60, 'm', 1) + person(26, 150) + vis(mk, P('M17 150q9 10 18 0v6q-9 9 -18 0z', 'mask') + C(26, 160, 3, 'ndlc'));
      h += R(96, 224, 14, 26, 'k2', 2) + R(226, 224, 14, 26, 'k2', 2) + R(84, 150, 176, 76, 'b', 38) + Ln(120, 152, 120, 224, 'fin') + Ln(224, 152, 224, 224, 'fin');
      h += R(260, 166, 14, 10, 'm', 2) + wheel(282, 171, 7, s.turn === 'valve') + R(260, 196, 14, 10, 'm', 2) + C(282, 201, 6, 'whl') + C(262, 186, 4, 'gasket');
      h += vis(lk, C(292, 156, 8, 'gas') + C(302, 144, 10, 'gas') + C(290, 134, 7, 'gas'), 'wt-gas');
      h += C(170, 56, 9, 'lamp red' + (lk === 'yes' ? ' on wt-blink' : lk === 'out' ? ' on wt-lamp-out' : '')) + R(160, 66, 20, 6, 'k2', 2);
      h += vis(s.flag('bottle'), R(292, 100, 12, 20, 'gl', 3) + R(295, 94, 6, 7, 'm', 1) + C(286, 122, 5, 'smoke') + C(280, 114, 6, 'smoke') + C(286, 106, 4, 'smoke'), 'wt-bottle');
      return h + Tx(172, 264, s.tag || '', 'tag');
    }
    /* a pressure vessel: inlet with valve and gauge, the head on top, a sample tap, and for a softener the brine tank */
    h += R(118, 240, 8, 10, 'k2', 0) + R(164, 240, 8, 10, 'k2', 0) + R(110, 70, 70, 172, 'b', 32) + R(132, 116, 26, 84, 'k', 5) + vis('yes', [[138, 190], [146, 186], [152, 192], [140, 178], [149, 174], [143, 166], [151, 162], [139, 154], [147, 148]].map((p) => C(p[0], p[1], 3, 'med2')).join(''));
    h += vis(s.dirt('media'), [[140, 136], [150, 128], [144, 122]].map((p) => C(p[0], p[1], 2.6, 'dirt')).join(''));
    h += R(128, 46, 34, 26, 'k2', 5) + R(133, 51, 24, 10, 'scr', 2) + C(145, 66, 2.4, 'gn');
    h += R(40, 94, 72, 9, 'm', 0) + bow(70, 98, 6, 5) + Ln(70, 93, 70, 88, 'stem') + wheel(70, 84, 7, s.turn === 'valve') + R(90, 86, 3, 9, 'm', 0) + dial(92, 78, 8);
    h += R(40, 222, 72, 8, 'm', 0) + R(48, 230, 6, 8, 'm', 0) + vis(s.flag('rinse'), drops(51, 240, 3), 'wt-vent');
    if (v === 'soft') {
      h += R(236, 140, 62, 110, 'b2', 7) + R(240, 196, 54, 50, 'brine', 3) + vis(s.flag('salt') === 'no' ? 'yes' : s.flag('salt'), P('M244 196q10 -16 22 -6t24 6z', 'salt')) + Ln(240, 176, 250, 176, 'mark') + P('M180 120H212V150H236', 'tube');
    }
    return h + Tx(145, 264, s.tag || '', 'tag');
  }
  const P_VESSEL = (v) => (v === 'ozone' ? { dryer: [95, 162], trap: [95, 240], cabinet: [226, 190], gauge: [250, 112], reset: [200, 124], start: [222, 124] }
    : v === 'tonner' ? { mask: [26, 154], valve: [282, 171], gasket: [262, 186], bottle: [292, 112], alarm: [170, 56], tonner: [172, 188] }
      : Object.assign({ vessel: [145, 156], controller: [145, 58], valve: [70, 88], gauge: [92, 78], outlet: [51, 232], media: [145, 150] }, v === 'soft' ? { brine: [267, 196] } : {}));

  /* ── set 7: the bench: the settling cylinder, the jars, a test kit and the record sheet ───────────────── */
  function bench(s) {
    const st = s.flag('settle'); let h = R(0, 216, 320, 84, 'fl', 0) + R(12, 206, 296, 10, 'm', 2);
    h += R(22, 100, 34, 50, 'card', 4) + [112, 122, 132].map((y, i) => Ln(28, y, 50, y, 'cl' + (s.flag('note') !== 'no' && i < 2 ? ' wt-line' : ''))).join('');
    h += R(62, 96, 32, 110, 'gl', 4) + R(64, 110, 28, 94, 'murk', 2) + `<g class="wt-settle${st === 'in' ? ' wt-settle-in' : st === 'yes' ? '' : ' is-top'}" style="transform-origin:0 204px">${R(64, 166, 28, 38, 'sl', 2)}</g>` + [120, 140, 160, 180].map((y) => Ln(62, y, 68, y, 'rib')).join('');
    h += R(108, 178, 18, 28, 'gl', 4) + R(110, 188, 14, 16, 'murk', 2) + R(112, 172, 10, 7, 'm', 2);
    h += [150, 200, 250].map((x, i) => R(x, 150, 40, 56, 'gl', 4) + R(x + 2, 166, 36, 38, i === 1 && s.flag('floc') !== 'no' ? 'clear' : 'murk', 2) + Ln(x + 20, 132, x + 20, 190, 'stem') + piv(x + 20, 192, 'wt-prop', E(x + 12, 192, 8, 3, 'm') + E(x + 28, 192, 8, 3, 'm'))
      + (i === 1 ? vis(s.flag('floc'), [[x + 10, 198], [x + 18, 200], [x + 26, 197], [x + 32, 200], [x + 14, 194]].map((p) => C(p[0], p[1], 2.6, 'sl')).join('')) : '')).join('');
    h += vis(s.flag('dosing'), drops(220, 138, 3), 'wt-dose') + R(214, 110, 12, 24, 'gl', 3) + R(217, 104, 6, 8, 'm', 1);
    h += R(276, 104, 30, 34, 'k2', 4) + R(281, 110, 8, 22, s.flag('kit') !== 'no' ? 'kitc on' : 'kitc', 3) + R(293, 110, 8, 22, 'kitc', 3);
    return h + Tx(160, 250, s.tag || '', 'tag');
  }
  const P_BENCH = () => ({ cylinder: [78, 156], bottle: [117, 190], jar: [220, 178], kit: [291, 121], clipboard: [39, 124] });

  /* how far a part travels when it is lifted clear */
  const LIFT = { 'machine:blower': { filter: 44 }, 'basin:sump': { pump: 104 } };
  const SETS = { machine: [machine, P_MACHINE], basin: [basin, P_BASIN], screen: [screen, P_SCREEN], panel: [panel, P_PANEL], line: [line, P_LINE], vessel: [vessel, P_VESSEL], bench: [bench, P_BENCH] };
  const parts = (set, v) => (SETS[set] ? SETS[set][1](v) : {});

  /* the parts a person can be asked to find, by the name the screen gives them */
  const LABEL = {
    machine: { isolator: 'Isolator on the panel', ammeter: 'Ammeter on the panel', start: 'Start button', reset: 'Stop and reset button', motor: 'Motor', belt: 'Belt', coupling: 'Coupling', bearing: 'Bearing', filter: 'Intake filter', suction: 'Suction line', valve: 'Valve', gauge: 'Pressure gauge', casing: 'Casing' },
    basin: { isolator: 'Isolator on the panel', ammeter: 'Ammeter on the panel', start: 'Start button', reset: 'Stop and reset button', probe: 'Probe', doser: 'Dosing pump', diffuser: 'Diffusers', airvalve: 'Air valve', inlet: 'Inlet gate', outlet: 'Outlet', pump: 'Pump', float: 'Float switch', level: 'Level gauge', blanket: 'Sludge blanket', prop: 'Propeller', motor: 'Motor', waste: 'Sludge valve', sieve: 'Outlet sieve', tubes: 'Tube modules', foam: 'Water surface' },
    screen: { isolator: 'Isolator on the panel', start: 'Start button', reset: 'Stop and reset button', timer: 'Cycle timer', bars: 'Screen bars', rake: 'Rake', drive: 'Drive', skip: 'Skip', level: 'Level gauge' },
    panel: { meters: 'Phase meters', lamps: 'Fault lamps', reset: 'Reset button', isolator: 'Main breaker', relay: 'Overload relay', feeders: 'Feeders', dg: 'Generator' },
    line: { card: 'Line card', valve1: 'Valve 1', valve2: 'Valve 2', valve3: 'Valve 3', source: 'Source tank', dest: 'Receiving tank' },
    vessel: { vessel: 'Vessel', controller: 'Controller', valve: 'Valve', gauge: 'Pressure gauge', outlet: 'Sample tap', brine: 'Brine tank', dryer: 'Air dryer', trap: 'Moisture trap', cabinet: 'Cabinet', reset: 'Reset button', mask: 'Mask', gasket: 'Gasket', alarm: 'Leak alarm', tonner: 'Tonner' },
    bench: { cylinder: 'Settling cylinder', bottle: 'Sample bottle', jar: 'Jar', kit: 'Test kit', clipboard: 'Record sheet' },
  };

  /* ── what is done to a part: drawn over it (cam) or in the corner of the picture (hud) ────────────────── */
  function motif(act, x, y, sh) {
    const lab = sh.lab || {}; let cam = ''; let hud = '';
    const card = (inner) => `<g class="wt-hud">${R(196, 10, 114, 56, 'hudc', 14)}${inner}</g>`;
    const txt = (t, sub) => Tx(250, sub ? 36 : 44, t || '', 'tx hud') + (sub ? Tx(250, 52, sub, 'tx huds') : '');
    if (act === 'look' || act === 'judge') cam += at(x, y, `<g class="orb">${C(0, 0, 12, 'mg')}${Ln(8.5, 8.5, 18, 18, 'mgh')}</g>`, 'wt-m wt-look');
    if (act === 'judge') hud += card(`<g class="wt-ask">${Tx(224, 49, '?', 'tx big')}</g><g class="wt-yn">${C(250, 38, 11, 'gn')}${P('M245 38l4 4l7 -8', 'tickw')}${C(282, 38, 11, 'rd')}${P('M277 33l10 10M287 33l-10 10', 'tickw')}</g>`);
    if (act === 'clean') cam += at(x, y, [[-22, -8], [-24, 2], [-20, 12]].map((p, i) => Ln(p[0], p[1], p[0] + 12, p[1], 'jet j' + (i + 1))).join('') + [[10, -12], [16, 0], [12, 12], [4, -18], [20, 10], [6, 18]].map((p, i) => C(p[0], p[1], 2, 'pt p' + (i + 1))).join('') + P('M14 -16l2 5l5 2l-5 2l-2 5l-2 -5l-5 -2l5 -2z', 'spark s1') + P('M-10 -20l1.5 3.5l3.5 1.5l-3.5 1.5l-1.5 3.5l-1.5 -3.5l-3.5 -1.5l3.5 -1.5z', 'spark s2'), 'wt-m wt-clean');
    if (act === 'swap') cam += at(x, y, C(0, 0, 17, 'new') + `<g class="wr">${Ln(-13, 13, 1, -1, 'wrl')}${P('M0 -1a7.5 7.5 0 1 0 9 -9l-5 5l-4 -1z', 'wrh')}</g>`, 'wt-m wt-swap');
    if (act === 'turn') cam += at(x, y, `<g class="arw${sh.dir === 'down' ? ' ccw' : ''}">${P('M-17 0A17 17 0 1 1 0 17', 'arc')}${P('M0 17l7 -5M0 17l5 7', 'arc')}</g>`, 'wt-m wt-turna');
    if (act === 'dial') cam += at(x + 22, y, [0, 1, 2].map((i) => P(sh.dir === 'down' ? `M-6 ${-8 + i * 8}l6 6l6 -6` : `M-6 ${8 - i * 8}l6 -6l6 6`, 'chev c' + (i + 1))).join(''), 'wt-m wt-dial ' + (sh.dir === 'down' ? 'dn' : 'up'));
    if (act === 'dose') cam += at(x, y - 30, drops(0, 0, 3, 'big'), 'wt-m wt-dosem');
    if (act === 'press' || act === 'start' || act === 'stop' || act === 'reset' || act === 'do') cam += at(x, y, C(0, 0, 9, 'rip r1') + C(0, 0, 9, 'rip r2') + C(0, 0, 4.5, 'tip'), 'wt-m wt-press ' + (act === 'start' ? 'go' : act === 'stop' ? 'halt' : act === 'reset' ? 'once' : 'do'));
    if (act === 'reset') hud += card(Tx(224, 49, '1×', 'tx big') + txt(lab.main, lab.sub));
    if (act === 'sample') cam += at(x, y - 34, `<g class="dip">${Ln(0, -30, 0, 0, 'cab')}${R(-5, 0, 10, 16, 'gl', 3)}${R(-3.5, 6, 7, 9, 'murk', 2)}</g>`, 'wt-m wt-sample');
    if (act === 'read') { cam += at(x, y, C(0, 0, 8, 'rip r1') + C(0, 0, 8, 'rip r2'), 'wt-m wt-sense'); hud += card(C(224, 38, 17, 'dial') + piv(224, 38, 'wt-sweep', Ln(224, 38, 224, 24, 'ndl')) + C(224, 38, 2, 'ndlc') + txt(lab.main, lab.sub)); }
    if (act === 'wait') hud += card(C(224, 38, 17, 'dial') + piv(224, 38, 'wt-hand h1', Ln(224, 38, 224, 25, 'ndl')) + piv(224, 38, 'wt-hand h2', Ln(224, 38, 233, 38, 'ndl2')) + C(224, 38, 2, 'ndlc') + txt(lab.main, lab.sub));
    if (act === 'photo') hud += `<g class="wt-shot">${P('M108 96h-10v10M212 96h10v10M108 204h-10v-10M212 204h10v-10', 'vf')}${R(0, 0, 320, 300, 'flash', 0)}</g>` + card(P('M212 28h6l3 -4h10l3 4h6v20h-28z', 'cam') + C(226, 38, 6, 'caml') + txt(lab.main, lab.sub));
    if (act === 'tell') hud += card(R(214, 22, 20, 32, 'ph', 5) + P('M240 30q5 8 0 16M245 25q9 13 0 26', 'wavep') + txt(lab.main, lab.sub).replace(/x="250"/g, 'x="262"'));
    if (act === 'sign') hud += card(P('M206 46q6 -18 10 -6t8 -4t8 6t10 -8', 'sig') + Ln(206, 54, 244, 54, 'cl') + txt(lab.main, lab.sub).replace(/x="250"/g, 'x="270"'));
    if (act === 'note') hud += card(R(212, 20, 24, 36, 'card', 4) + [29, 37, 45].map((yy, i) => Ln(217, yy, 231, yy, 'cl wt-line l' + (i + 1))).join('') + txt(lab.main, lab.sub));
    return { cam, hud };
  }

  /* ── one scene ───────────────────────────────────────────────────────────────────────────────────────── */
  function scene(sh) {
    const S = SETS[sh.set] || SETS.machine; const pts = S[1](sh.v); const before = sh.phase === 'q'; let f = pts[sh.focus] || [160, 150];
    const up = ((sh.st || {}).flags || {})['out:' + sh.focus]; const dy = (LIFT[sh.set + ':' + sh.v] || {})[sh.focus] || 0;
    if (dy && (up === 'yes' || (up === 'in' && !before) || (up === 'out' && before))) f = [f[0], f[1] - dy];                         /* asked before the step is shown: the picture is as the step finds it */
    const pre = (v) => (before ? (v === 'in' ? 'no' : v === 'out' ? 'yes' : v) : v);
    const st = sh.st || {}; const run = before ? (st.run === 'up' ? 'off' : st.run === 'down' ? 'on' : st.run || 'off') : st.run || 'off';
    const s = { v: sh.v, opt: sh.opt || {}, tag: sh.tag || '', run, lock: pre(st.lock || 'no'), focus: sh.focus, act: before ? null : sh.act, turn: !before && (sh.act === 'turn' || sh.act === 'dial') ? sh.focus : null,
      flag: (k) => pre((st.flags || {})[k] || 'no'), dirt: (k) => pre((st.dirt || {})[k] || 'no') };
    const z = sh.zoom || 1.75; const tx = Math.max(320 - 320 * z, Math.min(0, 160 - z * f[0])); const ty = Math.max(300 - 300 * z, Math.min(0, 138 - z * f[1]));
    const m = before ? { cam: '', hud: '' } : motif(sh.act, f[0], f[1], sh);
    if (!before && sh.extra) m.hud += motif(sh.extra, f[0], f[1], sh).hud;   /* a step the Lead signs, or is told about */
    const ring = before ? '' : at(f[0], f[1], C(0, 0, 21, 'rg') + C(0, 0, 21, 'rg rg2'), 'wt-ring');
    const spots = before ? (sh.spots || []).map((p, i) => { const a0 = pts[p.p] || [0, 0]; const a = [Math.max(22, Math.min(298, a0[0])), Math.max(24, Math.min(276, a0[1]))]; return `<g class="wt-spot${p.miss ? ' is-miss' : ''}${p.hit ? ' is-hit' : ''}" data-act="wt-tap" data-p="${esc(p.p)}" role="button" tabindex="0" aria-label="${esc(p.label || '')}" transform="translate(${a[0]} ${a[1]})">${C(0, 0, 19, 'sp0')}${C(0, 0, 19, 'sp1')}${C(13, -13, 8.5, 'spn')}${Tx(13, -9.6, String(i + 1), 'tx num')}</g>`; }).join('') : '';
    return `<svg class="wt-svg run-${run}" viewBox="0 0 320 300" preserveAspectRatio="xMidYMid slice" aria-hidden="${before && !sh.quiet ? 'false' : 'true'}" focusable="false">`
      + `<defs><linearGradient id="wkbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26403d"/><stop offset="1" stop-color="#162321"/></linearGradient></defs>${R(0, 0, 320, 300, 'bg', 0)}`
      + `<g class="wt-cam" style="--cam:${before ? 'none' : `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${z})`}">${S[0](s)}${m.cam}${ring}</g>${m.hud}${spots}</svg>`;
  }

  W.US_ART = { scene, parts, LABEL, SETS: Object.keys(SETS) };
})();
