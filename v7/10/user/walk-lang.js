/* v7/10 · user/walk-lang.js — the words of a fix step's video, in the four languages the operator can choose.
   One row per English string: [Hindi, Marathi, Tamil], added to the words of the user screens (user-lang.js).
   Every translation here is a first draft. None has been read by a native speaker. */
(function () {
  'use strict';
  const ADD = {
    'Watch how': ['देखें कैसे करें', 'कसे करायचे ते पाहा', 'எப்படிச் செய்வது என்று பாருங்கள்'],
    'Hide the video': ['वीडियो छिपाएँ', 'व्हिडिओ लपवा', 'வீடியோவை மறை'],
    'Play again': ['फिर से चलाएँ', 'पुन्हा चालवा', 'மீண்டும் இயக்கு'],
    'Video of this step': ['इस चरण का वीडियो', 'या पायरीचा व्हिडिओ', 'இந்தப் படியின் வீடியோ'],
  };
  const WORDS = window.US_WORDS || (window.US_WORDS = {});
  Object.keys(ADD).forEach((k) => { if (!WORDS[k]) WORDS[k] = ADD[k]; });
  window.US_WALK_WORDS = Object.keys(ADD);
})();
