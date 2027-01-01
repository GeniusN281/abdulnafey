(function () {
  "use strict";
  var W = JSON.parse(document.getElementById("words").textContent), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  document.documentElement.classList.add("js"); STAGE(document.querySelector(".stage"), W, calm, location.hash === "#halogar");
  // the workshop: its rooms light up one after the other when it comes into sight; the room under the pointer stays lit alone
  var shop = document.querySelector(".shop"), lights = all(".shop .light");
  function only(r) { shop.classList.toggle("one", r != null); lights.forEach(function (l) { l.classList.toggle("me", l.dataset.room === r); }); }
  all(".shop [data-room]:not(.light)").forEach(function (a) { ["pointerenter", "focus"].forEach(function (e) { a.addEventListener(e, function (ev) { if (ev.pointerType !== "touch") only(a.dataset.room); }); }); ["pointerleave", "blur"].forEach(function (e) { a.addEventListener(e, function () { only(null); }); }); });
  function wake() { lights.forEach(function (l, i) { setTimeout(function () { l.classList.add("on"); }, calm ? 0 : 160 + i * 240); }); }
  if ("IntersectionObserver" in window && !calm) { var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); wake(); } }, { threshold: .3 }); io.observe(document.querySelector(".shop .house")); } else wake();
  // the little house in the corner: every project you try lights its room, the two statistics projects light the ring; a tap leads back to the rooms
  var mini = document.querySelector(".mini"), works = all(".work"), tried = {}, ring = works.filter(function (w) { return !w.dataset.room; }).length, y0 = scrollY, rest;
  function peek() { mini.classList.add("peek"); clearTimeout(rest); rest = setTimeout(function () { mini.classList.remove("peek"); }, 3200); }
  function lit(w) {
    if (tried[w.id]) return; tried[w.id] = 1; var n = Object.keys(tried).length, l = w.dataset.room && mini.querySelector('[data-room="' + w.dataset.room + '"]'); if (l) l.classList.add("on");
    mini.classList.toggle("ringon", works.filter(function (x) { return !x.dataset.room && tried[x.id]; }).length === ring); mini.querySelector("b").textContent = n + " / " + works.length + " " + W.tried; if (n === works.length) document.querySelector(".dawn").hidden = false; peek();
  }
  works.forEach(function (w) { var b = w.querySelector(".lab"); ["click", "input"].forEach(function (e) { b.addEventListener(e, function (ev) { if (ev.target.closest("button,a,input,svg,.fan,.wave")) lit(w); }); }); var v = w.querySelector("video"); if (v) v.addEventListener("play", function () { lit(w); }); });
  if ("IntersectionObserver" in window) { var on = new IntersectionObserver(function (e) { mini.classList.toggle("here", e[e.length - 1].isIntersecting); }, { rootMargin: "-45% 0px -45% 0px" }); on.observe(document.querySelector(".works")); }
  addEventListener("scroll", function () { if (scrollY < y0 - 6) peek(); y0 = scrollY; }, { passive: true });
  // a welcome for the jury whose form carries this link; only the names written in content.py
  var k = new URLSearchParams(location.search).get("k"), plate = document.querySelector(".plate"); if (k && Object.prototype.hasOwnProperty.call(W.plates, k)) { plate.textContent = W.plates[k]; plate.hidden = false; dispatchEvent(new Event("resize")); }
  // a layer of light comes in whole, never half loaded
  all("img.light,img.ovenlight,img.tvlight").forEach(function (i) { if (i.complete) return; i.classList.add("late"); ["load", "error"].forEach(function (e) { i.addEventListener(e, function () { i.classList.remove("late"); }, { once: true }); }); });
  var m = document.getElementById("mail"), copy = document.querySelector(".copy"); m.href = "mailto:" + m.dataset.a + "@" + m.dataset.b; document.querySelector(".addr").textContent = m.dataset.a + "@" + m.dataset.b;
  if (navigator.clipboard) { copy.hidden = false; copy.addEventListener("click", function () { navigator.clipboard.writeText(m.dataset.a + "@" + m.dataset.b).then(function () { copy.textContent = W.c_copied; setTimeout(function () { copy.textContent = W.c_copy; }, 2600); }); }); }
})();
