// The remote on a phone. With a key in the address it runs the house on the screen; without one, or when the screen can't be reached, it runs by itself.
(function () {
  "use strict";
  var all = JSON.parse(document.getElementById("words").textContent), h = /^#([te])(\d)([\w-]{20,24})$/.exec(location.hash), L = h ? (h[1] === "t" ? 0 : 1) : /^tr/i.test(navigator.language) ? 0 : 1, W = all[L];
  W.ev.all[1] = W.p_all; document.documentElement.lang = L ? "en" : "tr"; document.title = W.p_title; var bar = document.querySelector(".pbar"), site = document.querySelector(".psite"); site.textContent = W.p_site; site.href = L ? "../en/" : "../";
  function say(t, cls) { bar.textContent = t; bar.className = "pbar " + (cls || ""); }
  var link = null, last = null, alone = null, s = null, got = false, show = HOME.remote(document.querySelector(".rm"), W, function (a) {
    if (alone) { if (HOME.act(s, a)) { if (s.said) setTimeout(next, 8000); if (s.ac) { s.t = 24; s.hot = 0; } show(s); } } else if (link) link.send({ a: a });
  });
  function next() { if (s.ev) return; var k = ["oven", "pipe", "tv", "heat", "load", "done"]; alone = alone % k.length; HOME.begin(s, k[alone]); alone += 1; show(s); buzz(); }
  function buzz() { if (navigator.vibrate) try { navigator.vibrate([90, 60, 90]); } catch (e) {} }
  function solo(t) { if (alone) return; if (link) link.close(); link = null; alone = 1; s = HOME.fresh(); show(s); say(t, "off"); setTimeout(function () { alone = 0; next(); alone = 1; }, 5000); }
  show(HOME.fresh());
  if (!h || !window.crypto || !crypto.subtle) return solo(W.p_own);
  say(W.p_wait); var wait = setTimeout(function () { if (!got) solo(W.p_own); }, 14000);
  link = LINK.open(Math.min(+h[2], LINK.relays - 1), LINK.un64(h[3]), "p", {
    up: function () { link.send({ hi: 1 }); }, down: function () { say(W.p_wait); }, fail: function () { solo(W.p_own); },
    msg: function (m) { if (!m) return; if (m.bye) return solo(W.p_lost); if (m.s && Array.isArray(m.s.l)) { got = true; clearTimeout(wait); say(W.p_ok, "ok"); if (m.s.ev && m.s.ev !== last) buzz(); last = m.s.ev; show(m.s); } }
  });
  addEventListener("pagehide", function () { if (link) link.send({ bye: 1 }); });
})();
