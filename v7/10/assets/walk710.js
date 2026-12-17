/* v7/10 · walk710.js — the videos of a fix flow, on the flow's own page.
   On the phone a fix step carries one quiet button, "Watch how", and the step's video shows under it if the person asks.
   A flow that a root cause names as its fix (or that the library files under Fix) gets a card beside its steps with the same
   videos, a step at a time. They are drawn from the steps on the page by user/walk.js, so they need no set-up and follow
   every edit: save a changed step and its video changes with it. Nothing is stored for them and there is nothing to
   switch on. The card is not shown while the flow is being edited. */
(function () {
  'use strict';
  const W = window; const U = W.V7UI; if (!U || !U.afterRender || typeof document === 'undefined') return;
  const K = () => W.US_WALK; const C = () => W.CTL; const esc = U.esc; const enc = encodeURIComponent;
  const lib = () => (C() && C().S && C().S.lib) || { flows: (W.SEED && W.SEED.flows) || [], causes: (W.SEED && W.SEED.causes) || [] };
  U.afterRender((main, path) => {
    try {
      const m = /^flows\/([^/?]+)/.exec(String(path || '').replace(/^#?\/?/, '')); if (!m || !main || !K()) return;
      const f = (lib().flows || []).find((x) => x.id === decodeURIComponent(m[1])); if (!f || !K().isFix(f, lib().causes)) return;
      const col = main.querySelector('.fl-cols > div:last-child'); if (!col || col.querySelector('.wt-card')) return;
      const sec = document.createElement('section'); sec.className = 'card wt-card';
      sec.innerHTML = '<header class="card-h"><div class="card-hl"><h2 class="card-t">A video for each step</h2><p class="card-s">Optional help on the phone: a person doing this fix can ask to see a step done. Each video is drawn from the step on this page, so a changed step changes its video.</p></div></header>'
        + `<div class="card-b"><div data-wt-view></div><p class="small" style="margin-top:10px"><a href="user/index.html#watch=${esc(enc(f.id))}">How each video was worked out →</a></p></div>`;
      col.insertBefore(sec, col.firstChild);
      K().mount(sec.querySelector('[data-wt-view]'), f, { ctx: {} });
    } catch (e) { /* the flow page still shows without it */ }
  });
})();
