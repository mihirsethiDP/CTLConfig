/* v7/10 · walk710.js — the walkthrough of a fix, on the flow's own page.
   A flow that a root cause names as its fix (or that the library files under Fix) gets a card beside its steps: the same
   walkthrough the person sees on the phone while doing the fix, played here. It is drawn from the steps on the page by
   user/walk.js, so it needs no set-up and follows every edit: save a changed step and its scene changes with it.
   Nothing is stored for it and there is nothing to switch on. It is not shown while the flow is being edited. */
(function () {
  'use strict';
  const W = window; const U = W.V7UI; if (!U || !U.afterRender || typeof document === 'undefined') return;
  const K = () => W.US_WALK; const C = () => W.CTL; const esc = U.esc; const enc = encodeURIComponent;
  const lib = () => (C() && C().S && C().S.lib) || { flows: (W.SEED && W.SEED.flows) || [], causes: (W.SEED && W.SEED.causes) || [] };
  let player = null;
  U.afterRender((main, path) => {
    try {
      if (player) { player.stop(); player = null; }
      const m = /^flows\/([^/?]+)/.exec(String(path || '').replace(/^#?\/?/, '')); if (!m || !main || !K()) return;
      const f = (lib().flows || []).find((x) => x.id === decodeURIComponent(m[1])); if (!f || !K().isFix(f, lib().causes)) return;
      const col = main.querySelector('.fl-cols > div:last-child'); if (!col || col.querySelector('.wt-card')) return;
      const sc = K().script(f, {}); const n = Object.keys(sc.moments).length + (sc.end ? 1 : 0);
      const sec = document.createElement('section'); sec.className = 'card wt-card';
      sec.innerHTML = '<header class="card-h"><div class="card-hl"><h2 class="card-t">Walkthrough</h2><p class="card-s">What the person can watch on the phone while doing this fix. It is drawn from the steps on this page: change a step and its scene changes with it.</p></div></header>'
        + `<div class="card-b"><div class="wt-box" data-wt-box></div><p class="muted small wt-card-n">${sc.n} ${sc.n === 1 ? 'scene' : 'scenes'} · ${esc(K().long(K().EN, K().secs(f, {})).toLowerCase())}${n ? ` · the person takes part ${n === 1 ? 'once' : n + ' times'}` : ''}</p><p class="small"><a href="user/index.html#watch=${esc(enc(f.id))}">How each scene was worked out →</a></p></div>`;
      col.insertBefore(sec, col.firstChild);
      player = K().mount(sec.querySelector('[data-wt-box]'), f, { mode: 'all', ctx: {} });
    } catch (e) { /* the flow page still shows without it */ }
  });
})();
