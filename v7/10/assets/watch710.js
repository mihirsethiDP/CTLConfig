/* v7/10 · watch710.js — the videos of a fix flow, on the flow's own page.
   On the phone a fix step carries one button, "Watch how", where a real video of that step's job was found; the video plays
   from YouTube under it if the person asks. A flow that a root cause names as its fix (or that the library files under Fix)
   gets a card beside its steps: each step, and the video it shows in every language one was found in; a picture plays its video in the card. A step whose job has no
   real video shows none. The match is worked out from the step's words by user/watch.js, so a changed step is matched again
   when it is saved. Nothing is stored for it. The card is not shown while the flow is being edited. */
(function () {
  'use strict';
  const W = window; const U = W.V7UI; if (!U || !U.afterRender || typeof document === 'undefined') return;
  const K = () => W.US_WATCH; const C = () => W.CTL; const esc = U.esc; const enc = encodeURIComponent;
  const lib = () => (C() && C().S && C().S.lib) || { flows: (W.SEED && W.SEED.flows) || [], causes: (W.SEED && W.SEED.causes) || [] };
  U.afterRender((main, path) => {
    try {
      const m = /^flows\/([^/?]+)/.exec(String(path || '').replace(/^#?\/?/, '')); if (!m || !main || !K()) return;
      const f = (lib().flows || []).find((x) => x.id === decodeURIComponent(m[1])); if (!f || !K().isFix(f, lib().causes)) return;
      const col = main.querySelector('.fl-cols > div:last-child'); if (!col || col.querySelector('.wt-card')) return;
      const n = f.steps.filter((s, i) => K().jobOf(f, i)).length;
      const sec = document.createElement('section'); sec.className = 'card wt-card';
      sec.innerHTML = `<header class="card-h"><div class="card-hl"><h2 class="card-t">Videos on the phone</h2><p class="card-s">${n ? `${n} of ${f.steps.length} steps show "Watch how": real footage of the job, played from YouTube. Tap a picture to play it here.` : 'No step of this fix has a video: no real footage of its work was found.'}</p></div></header>`
        + `<div class="card-b">${n ? K().card(f) : ''}<p class="small" style="margin-top:10px"><a href="user/index.html#watch=${esc(enc(f.id))}">Where the videos come from →</a></p></div>`;
      col.insertBefore(sec, col.firstChild);
    } catch (e) { /* the flow page still shows without it */ }
  });
})();
