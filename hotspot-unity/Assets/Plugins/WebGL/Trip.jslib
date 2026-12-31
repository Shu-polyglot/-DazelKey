mergeInto(LibraryManager.library, {
  HsCalm: function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0; },
  HsJapanese: function () { return (navigator.language || "").toLowerCase().indexOf("ja") === 0 ? 1 : 0; },
  HsSay: function (text) { var e = document.getElementById("say"); if (e) e.textContent = UTF8ToString(text); },
  // the page's own limit (see index.html) stays the upper one
  HsSharp: function (dots) { Module.devicePixelRatio = Math.min(window.hsDots || 1.5, dots); },
  HsAsk__deps: ["$stringToNewUTF8"],
  HsAsk: function (text, now) { var old = UTF8ToString(now), got = window.prompt(UTF8ToString(text), old); return stringToNewUTF8(got === null ? old : got); },
  HsReady: function () { if (window.hsReady) window.hsReady(); }
});
