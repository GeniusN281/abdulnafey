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
  var m = document.getElementById("mail"); m.href = "mailto:" + m.dataset.a + "@" + m.dataset.b; document.querySelector(".addr").textContent = m.dataset.a + "@" + m.dataset.b;
})();
