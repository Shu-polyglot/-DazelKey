mergeInto(LibraryManager.library, {
  HsCalm: function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0; },
  // the page's own limit (see index.html) stays the upper one
  HsSharp: function (dots) { Module.devicePixelRatio = Math.min(window.hsDots || 1.5, dots); },
  HsReady: function () { if (window.hsReady) window.hsReady(); },
  HsPlace: function (inside) { if (window.hsPlace) window.hsPlace(inside === 1); }
});
