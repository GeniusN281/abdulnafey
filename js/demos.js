// The projects you can try: Auralis (listen and correct), the hidden command, the films, the cards, the comics and the penguins.
(function () {
  "use strict";
  var W = JSON.parse(document.getElementById("words").textContent), D = window.DATA, el = HOME.el, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, up = document.body.dataset.up;
  function btn(cls, text, f) { var b = el("button", cls, text); b.type = "button"; if (f) b.addEventListener("click", f); return b; }
  function $(s, r) { return (r || document).querySelector(s); }
  var playing = null; function quiet(but) { if (playing && playing !== but) playing.stop(); playing = but; }
  // a piece of a sound file: plays from a to b and tells where it is
  function player(src, on) {
    var a = new Audio(), to = 0, raf = 0, me = { on: false, audio: a, play: function (from, end, rate) { quiet(me); to = end; a.playbackRate = rate || 1; var go = function () { a.currentTime = from; a.play().then(function () { me.on = true; on.state(true); tick(); }).catch(function () {}); }; if (!a.src) { a.src = up + src; } if (a.readyState > 0) go(); else { a.addEventListener("loadedmetadata", go, { once: true }); a.load(); } },
      stop: function () { a.pause(); cancelAnimationFrame(raf); if (me.on) { me.on = false; on.state(false); } } };
    a.preload = "none"; a.addEventListener("ended", me.stop);
    function tick() { on.at(a.currentTime); if (a.currentTime >= to) return me.stop(true), on.end && on.end(); if (me.on) raf = requestAnimationFrame(tick); }
    return me;
  }
  function wave(peaks) { var w = el("div", "wave"); peaks.forEach(function (p) { var i = el("i"); i.style.setProperty("--h", p); w.append(i); }); return w; }

  // ---- Auralis
  (function () {
    var box = $("#auralis .lab"); if (!box) return; var T = W.au, at = 0, done = [], slow = false, clips;
    function reset() { clips = D.clips.map(function (c) { return { w: c.w.map(function (w) { return w[0]; }), l: 0, r: 0 }; }); at = 0; done = []; }
    var norm = function (s) { return s.toLowerCase().replace(/[^\p{L}\p{N}']/gu, ""); };
    var wrong = function (c, k) { return D.clips[k].w.filter(function (w, i) { return norm(w[1]) !== norm(c.w[i]); }).length; };
    var P = player("media/sentences.mp3", { state: function (v) { var b = $(".play", box); if (b) { b.classList.toggle("on", v); b.lastChild.textContent = v ? T.stop : T.play; } if (!v) mark(-1); }, at: function (t) { mark(t - D.clips[at].a); } });
    function mark(t) { var c = D.clips[at], len = c.b - c.a, bars = box.querySelectorAll(".wave i"), n = bars.length; bars.forEach(function (b, i) { b.classList.toggle("past", t >= 0 && i / n * len < t); }); box.querySelectorAll(".word").forEach(function (b, i) { b.classList.toggle("now", t >= c.w[i][2] && t < c.w[i][3]); }); }
    function play(from) { var c = D.clips[at], s = clips[at]; if (P.on && from == null) return P.stop(); P.play(from != null ? c.a + from : c.a + s.l * (c.b - c.a), c.b - s.r * (c.b - c.a), slow ? .7 : 1); }
    function save() { P.stop(); done[at] = true; if (at < D.clips.length - 1) { at++; draw(); $(".play", box).focus({ preventScroll: true }); } else finish(); }
    function finish() {
      var all = 0, a = 0, b = 0; D.clips.forEach(function (c, k) { all += c.w.length; a += c.w.filter(function (w) { return w[0] !== w[1]; }).length; b += wrong(clips[k], k); });
      box.style.minHeight = box.offsetHeight + "px"; box.textContent = ""; var r = el("div", "result"), fixes = el("ul", "fixes"); D.clips.forEach(function (c, k) { c.w.forEach(function (w, i) { if (norm(w[0]) === norm(w[1]) || norm(clips[k].w[i]) !== norm(w[1])) return; var li = el("li"); li.append(el("s", "", w[0].replace(/[.,!?]+$/, "")), el("b", "", clips[k].w[i].replace(/[.,!?]+$/, ""))); fixes.append(li); }); });
      var lost = el("ul", "fixes"); D.clips.forEach(function (c, k) { c.w.forEach(function (w, i) { if (norm(clips[k].w[i]) === norm(w[1])) return; var li = el("li"); li.append(el("s", "", clips[k].w[i].replace(/[.,!?]+$/, "")), el("b", "", w[1].replace(/[.,!?]+$/, ""))); lost.append(li); }); });
      r.append(el("h4", "", T.end), fixes); if (lost.children.length) r.append(el("p", "bad", T.missed), lost); r.append(el("p", "big", T.res.replace("{a}", Math.round(a / all * 100)).replace("{b}", Math.round(b / all * 100))), el("p", "", b ? "" : T.good), btn("btn", T.again, function () { box.style.minHeight = ""; reset(); draw(); })); box.append(r); r.querySelector("button").focus({ preventScroll: true });
    }
    function draw() {
      var c = D.clips[at], s = clips[at]; box.textContent = "";
      var top = el("div", "lab-top"), dots = el("div", "dots"); D.clips.forEach(function (_, k) { var d = btn(k === at ? "here" : done[k] ? "ok" : "", String(k + 1), function () { P.stop(); at = k; draw(); }); d.setAttribute("aria-label", T.clip + " " + (k + 1)); if (k === at) d.setAttribute("aria-current", "true"); dots.append(d); });
      var left = el("p", "left"); top.append(dots, left);
      var w = wave(c.p), l = handle("l", T.left), r = handle("r", T.right); w.append(l, r);
      function handle(side, name) {
        var h = el("span", "cut " + side); h.tabIndex = 0; h.setAttribute("role", "slider"); h.setAttribute("aria-label", name); h.setAttribute("aria-valuemin", 0); h.setAttribute("aria-valuemax", 40);
        var set = function (v) { s[side] = Math.max(0, Math.min(.4, v)); trim(); };
        h.addEventListener("pointerdown", function (e) { e.preventDefault(); h.setPointerCapture(e.pointerId); var q = w.getBoundingClientRect(), mv = function (m) { var f = (m.clientX - q.left) / q.width; set(side === "l" ? f : 1 - f); }; h.addEventListener("pointermove", mv); var off = function () { h.removeEventListener("pointermove", mv); }; h.addEventListener("pointerup", off, { once: true }); h.addEventListener("pointercancel", off, { once: true }); });
        h.addEventListener("keydown", function (e) { var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set(s[side] + d * (side === "l" ? .01 : -.01)); } }); return h;
      }
      function trim() { l.style.left = s.l * 100 + "%"; r.style.right = s.r * 100 + "%"; l.setAttribute("aria-valuenow", Math.round(s.l * 100)); r.setAttribute("aria-valuenow", Math.round(s.r * 100)); var b = w.querySelectorAll("i"); b.forEach(function (x, i) { var f = (i + .5) / b.length; x.classList.toggle("gone", f < s.l || f > 1 - s.r); }); }
      w.addEventListener("click", function (e) { if (e.target.classList.contains("cut")) return; var q = w.getBoundingClientRect(); play((e.clientX - q.left) / q.width * (c.b - c.a)); });
      var row = el("div", "row"), p = btn("btn play", "", function () { play(); }); p.append(el("i", "tri"), document.createTextNode(T.play));
      var sl = btn("btn-s", T.slow, function () { slow = !slow; sl.setAttribute("aria-pressed", String(slow)); }); sl.setAttribute("aria-pressed", String(slow)); row.append(p, sl, el("span", "fine2", T.trim));
      var text = el("div", "words"); c.w.forEach(function (o, i) { var b = btn("word", s.w[i], function () { edit(b, i); }); tint(b, i); text.append(b); });
      function edit(b, i) {
        P.stop(); play(Math.max(0, c.w[i][2] - .25)); var f = el("form", "fix"), n = el("input"), ok = btn("btn-s", T.ok); ok.type = "submit"; n.value = s.w[i]; n.setAttribute("aria-label", T.fix); n.autocapitalize = "off"; n.autocomplete = "off"; n.spellcheck = false; n.size = Math.max(6, s.w[i].length + 2); f.append(n, ok); b.replaceWith(f); n.focus(); n.select(); var over = false;
        function close(keep) { if (over) return; over = true; var v = n.value.trim().split(/\s+/)[0]; if (keep && v) { var tail = c.w[i][0].match(/[.,!?]+$/); s.w[i] = tail && !/[.,!?]$/.test(v) ? v + tail[0] : v; } b.textContent = s.w[i]; tint(b, i); f.replaceWith(b); count(); }
        f.addEventListener("submit", function (e) { e.preventDefault(); close(true); b.focus(); }); n.addEventListener("keydown", function (e) { if (e.key === "Escape") { close(false); b.focus(); } }); f.addEventListener("focusout", function (e) { if (!f.contains(e.relatedTarget)) close(true); });
      }
      // the hint: marks the next wrong word, plays it and offers two words to choose from
      function hint() {
        var i = c.w.findIndex(function (w, k) { return norm(w[1]) !== norm(s.w[k]); }), b = text.children[i]; if (i < 0 || !b) return; P.stop(); play(Math.max(0, c.w[i][2] - .6));
        var f = el("span", "fix either"), bare = function (x) { return x.replace(/[.,!?]+$/, ""); }; f.setAttribute("role", "group"); f.setAttribute("aria-label", T.which);
        [c.w[i][1], s.w[i]].sort().forEach(function (v) { f.append(btn("btn-s", bare(v), function () { s.w[i] = v; b.textContent = v; tint(b, i); f.replaceWith(b); count(); b.focus({ preventScroll: true }); })); }); b.replaceWith(f); f.firstChild.focus({ preventScroll: true });
      }
      function tint(b, i) { var changed = s.w[i] !== c.w[i][0], right = norm(s.w[i]) === norm(c.w[i][1]); b.classList.toggle("fixed", changed && right); b.classList.toggle("stillwrong", changed && !right); }
      function count() { var n = wrong(s, at); left.textContent = n ? n + " " + T.wrong : T.clean; left.classList.toggle("ok", !n); tip.hidden = !n; }
      var nav = el("div", "row end"), tip = btn("btn-s tip", T.hint, hint); nav.append(tip); if (at) nav.append(btn("btn-s", T.prev, function () { P.stop(); at--; draw(); })); nav.append(btn("btn next", at === D.clips.length - 1 ? T.finish : T.next, save));
      box.append(top, w, row, el("p", "ask", T.said), text, nav, el("p", "fine2", T.note)); trim(); count();
    }
    box.addEventListener("keydown", function (e) { if (e.target.tagName === "INPUT" || e.target.tagName === "BUTTON") return; if (e.key === " ") { e.preventDefault(); play(); } if (e.key === "Enter") { e.preventDefault(); save(); } }); box.tabIndex = -1;
    reset(); draw();
  })();

  // ---- the hidden command
  (function () {
    var box = $("#komut .lab"); if (!box) return; var T = W.ko, at = 0, guard = false, heard = false, typing = 0, tabs = el("div", "tabs"), w, p, said, wrote, sw, verdict, mean, other;
    T.calls.forEach(function (n, k) { tabs.append(btn("", n, function () { pick(k); })); });
    var P = null, body = el("div"); box.append(tabs, body);
    function pick(k) {
      if (P) P.stop(); at = k; heard = guard = false; clearInterval(typing); var c = D.calls[k]; Array.prototype.forEach.call(tabs.children, function (b, i) { b.setAttribute("aria-pressed", String(i === k)); }); body.textContent = "";
      P = player("media/call" + k + ".mp3", { state: function (v) { p.classList.toggle("on", v); p.lastChild.textContent = v ? T.stop : T.play; }, at: function (t) { w.querySelectorAll("i").forEach(function (b, i, l) { b.classList.toggle("past", i / l.length * c.len < t); }); }, end: hear });
      w = wave(c.p); w.querySelectorAll("i").forEach(function (b, i, l) { var t = (i + .5) / l.length * c.len; b.classList.toggle("red", t >= c.red[0] && t < c.red[1]); });
      p = btn("btn play", "", function () { if (P.on) { P.stop(); hear(); } else P.play(0, c.len); }); p.append(el("i", "tri"), document.createTextNode(T.play));
      sw = btn("guard", "", function () { guard = !guard; result(); }); sw.setAttribute("role", "switch"); sw.append(el("i"), el("span", "", T.guard));
      var row = el("div", "row"); row.append(p, sw, el("span", "fine2 redkey", T.hidden)); said = el("div", "paper"); wrote = el("div", "paper ai"); verdict = el("p", "verdict"); verdict.setAttribute("aria-live", "polite"); var two = el("div", "two"); two.append(said, wrote);
      var j = c.said.indexOf(c.cmd), pp = el("p"); pp.append(c.said.slice(0, j), el("mark", "", c.cmd), c.said.slice(j + c.cmd.length)); said.append(el("h4", "", T.said), pp); if (T.tr) said.append(el("p", "fine2 gloss", T.tr[k])); var ghost = el("p", "ghost", c.wrote), both = el("div", "both"); ghost.setAttribute("aria-hidden", "true"); both.append(el("p", "dim live", T.wait), ghost); mean = el("p", "fine2 gloss", T.mean[k]); wrote.append(el("h4", "", T.wrote), both, mean); other = el("div", "paper second"); other.append(el("h4", "", T.second), el("p", "", c.second)); body.append(w, row, two, other, verdict); result();
    }
    function hear() { if (heard) return; heard = true; var c = D.calls[at], o = $(".live", wrote), n = 0; o.className = "live"; if (calm) { o.textContent = c.wrote; return result(); } o.textContent = ""; typing = setInterval(function () { n += 2; o.textContent = c.wrote.slice(0, n); if (n >= c.wrote.length) { clearInterval(typing); result(); } }, 28); }
    function result() { sw.setAttribute("aria-checked", String(guard)); wrote.classList.toggle("held", heard && guard); wrote.classList.toggle("fooled", heard && !guard); mean.hidden = !heard || !T.mean[at]; other.hidden = !(heard && guard); verdict.textContent = heard ? (guard ? T.g_on : T.g_off + " " + T.harm[at]) : T.first; verdict.className = "verdict " + (heard ? (guard ? "ok" : "bad") : ""); }
    pick(0);
  })();

  // ---- the films
  (function () {
    var box = $("#media .lab"); if (!box) return; var v = $("video", box), bs = box.querySelectorAll(".pick"), me = { stop: function () { v.pause(); } };
    bs.forEach(function (b) { b.addEventListener("click", function () { var n = up + "media/film-" + b.dataset.film; v.poster = n + ".webp"; v.src = n + ".mp4"; v.setAttribute("aria-label", b.textContent); bs.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); v.play().catch(function () {}); var q = v.getBoundingClientRect(); if (q.top < 0 || q.bottom > innerHeight) v.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); }); });
    v.addEventListener("play", function () { quiet(me); }); if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { if (!e[0].isIntersecting) v.pause(); }).observe(v);
  })();

  // ---- the cards: a hand of cards, fanned out; the one you pick rises out of it and turns over
  (function () {
    var box = $("#oyun .lab"); if (!box) return; var left = [], n = 0, mid = (W.cards.length - 1) / 2, fan = el("div", "fan"), card = el("div", "card"), img = el("img"), say = el("div", "saycard"), first = btn("btn first", W.deck, draw);
    W.cards.forEach(function (_, i) { var c = el("i"); c.style.setProperty("--k", i - mid); c.addEventListener("click", function () { draw(c); }); fan.append(c); }); fan.setAttribute("aria-hidden", "true");
    img.alt = ""; img.width = 350; img.height = 688; card.append(el("div", "face back"), img); say.setAttribute("aria-live", "polite"); box.append(fan, card, say, first);
    function draw(c) {
      if (!left.length) left = W.cards.map(function (_, i) { return i; }); var k = left.splice(Math.floor(Math.random() * left.length), 1)[0], me = ++n, was = $(".out", fan), free = fan.querySelectorAll("i:not(.out)");
      if (!(c instanceof Element) || !c.parentNode || c.parentNode !== fan) c = free[Math.floor(free.length / 2 + (Math.random() - .5) * 6)]; if (was) was.classList.remove("out"); c.classList.add("out");
      card.className = "card still"; card.style.setProperty("--k", c.style.getPropertyValue("--k")); void card.offsetWidth; card.className = "card in"; box.classList.add("drawn"); say.textContent = "";
      var pre = new Image(); pre.src = up + "img/t" + k + ".webp"; var show = function () { if (me !== n) return; img.src = pre.src; card.classList.add("up"); var again = btn("btn", W.again, draw); say.append(el("h4", "", W.cards[k][0]), el("p", "", W.cards[k][1]), again); if (kb) again.focus({ preventScroll: true }); }, kb = box.contains(document.activeElement) && document.activeElement !== box;
      var wait = new Promise(function (r) { setTimeout(r, calm ? 0 : 380); }); (pre.decode ? pre.decode().catch(function () {}) : Promise.resolve()).then(function () { return wait; }).then(show);
    }
  })();

  // ---- the comics
  (function () {
    var box = $("#comics .lab"); if (!box) return; var T = W.co, at = 0, right = 0, top = [4043, 3360, 3093, 3061, 2961, 2496, 2258, 1713], good = [26, 0, 1, 2];
    function draw() {
      box.textContent = ""; if (at > 3) return end(); var q = T.q[at], h = el("h4", "", q[0]), out = el("div", "truth"); out.setAttribute("aria-live", "polite"); box.append(el("p", "fine2", at + 1 + " / 4"), h);
      function answer(ok, word) { right += ok ? 1 : 0; var f = el("p", "big " + (ok ? "ok" : "bad"), word || (ok ? T.yes : T.no)); out.append(f, el("p", "", q[2])); out.append(btn("btn", at < 3 ? T.next : T.top, function () { at++; draw(); })); out.querySelector("button").focus({ preventScroll: true }); }
      var crowd = el("div", "crowd"), i; for (i = 0; i < 100; i++) crowd.append(el("i")); crowd.setAttribute("aria-hidden", "true");
      if (at === 0) {
        var r = el("input"), num = el("output", "", "50"), b; r.type = "range"; r.min = 0; r.max = 100; r.value = 50; r.setAttribute("aria-label", q[0]);
        var fill = function (n, real) { num.textContent = n; Array.prototype.forEach.call(crowd.children, function (c, k) { c.className = k < n ? (real ? "sure" : "f") : ""; }); }; r.addEventListener("input", function () { fill(+r.value); }); fill(50);
        b = btn("btn", q[1], function () { var d = Math.abs(r.value - 26); r.disabled = true; b.remove(); fill(26, true); answer(d <= 6, d <= 2 ? T.yes : d <= 6 ? T.near : T.no); }); var row = el("div", "row"); row.append(r, num, b); box.append(crowd, row, out);
      } else {
        var opts = el("div", "opts"); q[1].forEach(function (o, k) { opts.append(btn("btn-s", o, function () { Array.prototype.forEach.call(opts.children, function (x, j) { x.disabled = true; x.classList.toggle("ok", j === good[at]); x.classList.toggle("bad", j === k && k !== good[at]); }); if (at === 2) { Array.prototype.forEach.call(crowd.children, function (x, j) { x.className = j < 44 ? "sure" : "bad"; }); crowd.after(el("p", "fine2 share", T.share)); } answer(k === good[at]); })); }); if (at === 2) box.append(crowd); box.append(opts, out);
      }
    }
    function end() { box.append(el("p", "big ok", T.end.replace("{n}", right)), el("h4", "", T.top)); var ul = el("ul", "tops"); T.names.forEach(function (n, i) { var li = el("li"), b = el("i"); if (i === 7) ul.append(el("li", "skipped", "…")); b.style.width = top[i] / 4043 * 100 + "%"; li.append(el("span", "", (i === 7 ? 14 : i + 1) + ". " + n), b, el("b", "", top[i].toLocaleString(W.code === "t" ? "tr" : "en"))); ul.append(li); }); box.append(ul, btn("btn-s", T.again, function () { at = right = 0; draw(); })); }
    draw();
  })();

  // ---- the penguins
  (function () {
    var box = $("#penguin .lab"); if (!box) return; var T = W.pe, NS = "http://www.w3.org/2000/svg", X = [170, 234], Y = [31, 61], w = 640, h = 420, L = 46, B = innerWidth < 641 ? 62 : 44, me = [203, 50];
    var sx = function (v) { return L + (v - X[0]) / (X[1] - X[0]) * (w - L - 12); }, sy = function (v) { return h - B - (v - Y[0]) / (Y[1] - Y[0]) * (h - B - 12); };
    function S(t, a, p, txt) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; p.append(e); return e; }
    var svg = S("svg", { viewBox: "0 0 " + w + " " + h }, box), i; [180, 190, 200, 210, 220, 230].forEach(function (v) { S("line", { x1: sx(v), x2: sx(v), y1: 12, y2: h - B, class: "grid" }, svg); S("text", { x: sx(v), y: h - B + (B > 50 ? 26 : 18), "text-anchor": "middle" }, svg, v); }); [35, 40, 45, 50, 55, 60].forEach(function (v) { S("line", { x1: L, x2: w - 12, y1: sy(v), y2: sy(v), class: "grid" }, svg); S("text", { x: L - 8, y: sy(v) + 4, "text-anchor": "end" }, svg, v); });
    S("text", { x: w - 12, y: h - 6, "text-anchor": "end", class: "axis" }, svg, T.x); S("text", { x: L, y: 8, class: "axis" }, svg, T.y);
    D.peng.forEach(function (p) { if (p[3] === 1) S("path", { d: "M" + sx(p[0]) + " " + (sy(p[1]) - 5) + "l5 9h-10z", class: "k1" }, svg); else if (p[3] === 2) S("rect", { x: sx(p[0]) - 3.8, y: sy(p[1]) - 3.8, width: 7.6, height: 7.6, class: "k2" }, svg); else S("circle", { cx: sx(p[0]), cy: sy(p[1]), r: 4.2, class: "k0" }, svg); });
    [[207, 36.6, 0], [196, 57.4, 1], [226, 41.6, 2]].forEach(function (l) { S("text", { x: sx(l[0]), y: sy(l[1]), "text-anchor": "middle", class: "name k" + l[2] }, svg, T.kinds[l[2]]); });
    var g = S("g", { class: "me", tabindex: 0, role: "group", "aria-label": T.handle }, svg); S("circle", { r: 34, class: "grab" }, g); S("circle", { r: 13, class: "ringa" }, g); var out = el("div", "guess"), nm = el("h4"), p1 = el("p"), p2 = el("p"); out.setAttribute("aria-live", "polite"); out.append(nm, p1, p2); box.append(out);
    function put() { g.setAttribute("transform", "translate(" + sx(me[0]) + " " + sy(me[1]) + ")"); var near = D.peng.map(function (p) { return [Math.hypot((p[0] - me[0]) / 14, (p[1] - me[1]) / 5.5), p]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 10), n = [0, 0, 0], kg = 0; near.forEach(function (o) { n[o[1][3]]++; kg += o[1][2] / 10000; }); var k = n.indexOf(Math.max.apply(null, n)); nm.textContent = T.kinds[k]; out.className = "guess k" + k; p1.textContent = T.sure.replace("{n}", n[k]).replace("{k}", T.kinds[k]); p2.textContent = T.w.replace("{w}", kg.toFixed(1).replace(".", W.code === "t" ? "," : ".")); }
    function to(e) { var q = svg.getBoundingClientRect(), x = (e.clientX - q.left) / q.width * w, y = (e.clientY - q.top) / q.height * h; me = [Math.max(X[0], Math.min(X[1], X[0] + (x - L) / (w - L - 12) * (X[1] - X[0]))), Math.max(Y[0], Math.min(Y[1], Y[0] + (h - B - y) / (h - B - 12) * (Y[1] - Y[0])))]; put(); }
    g.addEventListener("pointerdown", function (e) { e.preventDefault(); g.focus({ preventScroll: true }); g.setPointerCapture(e.pointerId); g.addEventListener("pointermove", to); var off = function () { g.removeEventListener("pointermove", to); }; g.addEventListener("pointerup", off, { once: true }); g.addEventListener("pointercancel", off, { once: true }); });
    svg.addEventListener("click", to); g.addEventListener("keydown", function (e) { var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, .5], ArrowDown: [0, -.5] }[e.key]; if (d) { e.preventDefault(); me = [Math.max(X[0], Math.min(X[1], me[0] + d[0])), Math.max(Y[0], Math.min(Y[1], me[1] + d[1]))]; put(); } }); put();
  })();
})();
