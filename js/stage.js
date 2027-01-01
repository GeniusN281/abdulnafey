// The house on the screen: lamps are layers of light laid over the dark house, the rest (water, drum, air) is drawn on a canvas.
window.STAGE = function (root, W, calm, start) {
  "use strict";
  var q = function (s) { return root.querySelector(s); }, all = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var G = JSON.parse(q(".geo").textContent), cam = q(".cam"), box = q(".frame"), cv = q(".fx"), cx = cv.getContext("2d"), side = q(".side"), mark = q(".mark");
  var s = HOME.fresh(), open = false, show = HOME.remote(q(".rm"), W, tap), link = null, lines = [], phones = {}, timer = null, order = ["oven", "pipe", "tv", "heat", "load", "done", "study"], turn = 0, near = true, back = null, seen = true, told = false, cool = null, wide = matchMedia("(min-width: 62rem)");
  // a tap is always seen: one that solves nothing shows the whole house for a moment, a solved alert is looked at and then left
  function tap(a) { var was = s.ev; if (!was) s.said = null; if (!HOME.act(s, a)) return; clearTimeout(back); near = !!was && !s.ev; back = setTimeout(function () { near = !!s.ev; look(); }, 3600); after(); }
  function after() {
    if (s.ac && s.hot && !cool) cool = setInterval(function () { s.t -= 1; if (s.t <= 24) { s.t = 24; s.hot = 0; clearInterval(cool); cool = null; } paint(); }, 600);
    if (!s.ac && cool) { clearInterval(cool); cool = null; }
    if (s.said) plan(7500); else if (!s.ev) plan(6000);
    paint();
  }
  function plan(ms) { clearTimeout(timer); if (!open) return; timer = setTimeout(next, ms); }
  function next() {
    if (!open || s.ev) return; if (document.hidden || (!seen && !Object.keys(phones).length)) return plan(3000);
    if (turn >= order.length) { if (turn === order.length) { turn++; s.said = "all"; near = false; paint(); } return; }
    var ev = order[turn++]; clearTimeout(back); near = true;
    if ((ev === "done" || ev === "load") && s.wash === "run") ev = "done"; if (ev === "tv" && s.tv >= 0) s.tv = -1; if (ev === "heat") s.ac = 0; if (ev !== "pipe" && !s.water) s.water = 1;
    HOME.begin(s, ev); paint();
  }
  // where the camera looks: the whole house, or the room where something happens
  function look() {
    var room = !open || !near ? null : s.ev ? HOME.EVENTS[s.ev] : s.said ? HOME.EVENTS[s.said] : null, b = box.getBoundingClientRect(), w = cam.offsetWidth, h = cam.offsetHeight, free = wide.matches && open ? b.width - side.offsetWidth - 40 : b.width, k, x, y;
    if (room != null) { var r = G.rooms[room]; k = wide.matches ? Math.min(2.1, free / (w * .3)) : 2.7 * b.width / w; x = (r[0][0] + r[1][0]) / 2; y = b.height / 2 - k * h * (r[0][1] + r[2][1]) / 200; }
    else if (!wide.matches) { k = Math.min((open ? 1.22 : 1.12) * b.width / w, b.height / (h * (open ? .8 : .78))); x = 49.5; y = b.height * (open ? .5 : .47) - k * h * .485; }
    else if (open) { k = Math.min(free / (w * .78), (b.height - (b.height < 752 ? 200 : 235)) / (h * .84)); x = 49.5; y = 52 - k * h * .04; }          // the whole house, room for the QR code below it
    else { var base = Math.min(b.height * .715, b.height - q(".sign").offsetHeight - b.height * .065); k = Math.min(.74, (base - b.height * .075) / (h * .84)); x = 49.5; y = base - k * h * .88; }                      // a small house, its name below it
    cam.style.transform = "translate(" + (free / 2 - k * w * x / 100).toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + k.toFixed(3) + ")";
  }
  function paint() {
    all(".light").forEach(function (l) { l.classList.toggle("on", !!s.l[l.dataset.room]); });
    q(".ovenlight").classList.toggle("on", !!s.oven); all(".tvlight").forEach(function (t, i) { t.classList.toggle("on", s.tv === i); });
    q(".hotair").classList.toggle("on", !!s.hot); q(".coolair").classList.toggle("on", !!s.ac && !s.hot); all(".hit").forEach(function (b, i) { b.setAttribute("aria-pressed", String(!!s.l[i])); });
    var spot = s.ev && { tv: "grandfather", done: "washer", load: "washer", pipe: "pipe", heat: "grandfather" }[s.ev]; mark.hidden = !spot;
    if (spot) { mark.style.left = G.spots[spot][0] + "%"; mark.style.top = G.spots[spot][1] - (spot === "pipe" ? 0 : 6) + "%"; }
    if (s.ev) q(".qr").classList.add("chip"); if (!s.ac) cold = 0; else if (!cold) cold = performance.now();
    show(s); look(); root.classList.toggle("danger", s.ev === "oven" || s.ev === "pipe"); if (link) link.send({ s: s });
    if (busy()) loop(); else if (!running) still();
  }
  // water, the drum and the cold air
  var drops = [], pool = 0, spin = 0, running = false, last = 0, cold = 0, BLOW = 5000, FADE = 1600;
  function busy() { return s.leak || s.wash === "run" || (cold && performance.now() - cold < BLOW + FADE) || pool > .01 || drops.length; }
  function loop() { if (running || calm) { if (calm) still(); return; } running = true; last = performance.now(); requestAnimationFrame(frame); }
  function P(n) { return [G.spots[n][0] / 100 * cv.width, G.spots[n][1] / 100 * cv.height]; }
  function still() { cx.clearRect(0, 0, cv.width, cv.height); if (s.leak) puddle(.8); if (s.wash !== "idle") drum(); }
  // the clothes behind the round glass: at the bottom while the machine waits, tumbling over each other while it washes. Each: colour, size, place at rest (x, y), its own shape
  var CLOTHES = [["#8fb59a", .5, .02, .3, 1], ["#d96f45", .52, -.42, .52, 2], ["#f1ece0", .5, .4, .5, 3], ["#5f8fb8", .46, -.05, .62, 4], ["#e9b04e", .4, .5, .74, 5], ["#b9505e", .42, -.5, .8, 6]];
  function cloth(x, y, r, turn, k) {
    var i, t, v, p = []; for (i = 0; i < 9; i++) { t = turn + i * .698; v = r * (.78 + .3 * Math.sin(i * 2.3 + k * 1.9)); p.push([x + Math.cos(t) * v, y + Math.sin(t) * v * .8]); }
    cx.beginPath(); cx.moveTo((p[8][0] + p[0][0]) / 2, (p[8][1] + p[0][1]) / 2); for (i = 0; i < 9; i++) { var n = p[(i + 1) % 9]; cx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + n[0]) / 2, (p[i][1] + n[1]) / 2); } cx.fill();
    cx.beginPath(); cx.moveTo(x - r * .4, y - r * .1); cx.quadraticCurveTo(x, y + r * .25, x + r * .42, y - r * .16); cx.stroke();
  }
  function drum() {
    var c = P("washer"), R = G.washer_r / 100 * cv.width * .86, run = s.wash === "run"; cx.save(); cx.beginPath(); cx.arc(c[0], c[1], R, 0, 7); cx.clip(); cx.strokeStyle = "rgba(20,25,40,.28)"; cx.lineWidth = Math.max(1, R * .05); cx.lineCap = "round";
    CLOTHES.forEach(function (o, k) { var a = spin * (.9 + k * .045) + k * 1.05, d = R * (.34 + .2 * Math.sin(k * 2.2 + spin * .6)); cx.fillStyle = o[0]; if (run) cloth(c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d * .94 + R * .1, R * o[1], a * 1.4, o[4]); else cloth(c[0] + o[2] * R, c[1] + o[3] * R, R * o[1], o[4] * .7, o[4]); });
    if (run) { cx.fillStyle = "rgba(120,200,225,.34)"; cx.beginPath(); cx.moveTo(c[0] - R, c[1] + R); for (var i = 0; i <= 12; i++) cx.lineTo(c[0] - R + i / 6 * R, c[1] + R * (.18 + .07 * Math.sin(spin * 2.3 + i * .9))); cx.lineTo(c[0] + R, c[1] + R); cx.fill(); }
    cx.strokeStyle = "rgba(255,255,255,.3)"; cx.lineWidth = R * .09; cx.beginPath(); cx.arc(c[0], c[1], R * .78, 3.5, 4.5); cx.stroke(); cx.restore();
  }
  function puddle(a) { var p = P("puddle"), g = cx.createRadialGradient(p[0], p[1], 4, p[0], p[1], cv.width * .09); g.addColorStop(0, "rgba(120,205,235," + .75 * a + ")"); g.addColorStop(.8, "rgba(70,160,205," + .5 * a + ")"); g.addColorStop(1, "rgba(70,160,205,0)"); cx.save(); cx.translate(p[0], p[1]); cx.scale(a, .17 * a); cx.translate(-p[0], -p[1]); cx.fillStyle = g; cx.beginPath(); cx.arc(p[0], p[1], cv.width * .09, 0, 7); cx.fill(); cx.restore(); }
  function frame(now) {
    var d = Math.min(.05, (now - last) / 1000); last = now; cx.clearRect(0, 0, cv.width, cv.height); var i, p = P("pipe"), floor = P("puddle")[1];
    pool += ((s.leak ? 1 : 0) - pool) * d * (s.leak ? .45 : .7); if (pool > .02) puddle(pool);
    if (s.leak) for (i = 0; i < 5; i++) { var an = (i % 2 ? -.4 : -2.7) + (Math.random() - .5) * .8, v = 60 + Math.random() * 130; drops.push([p[0], p[1], Math.cos(an) * v, Math.sin(an) * v, .8 + Math.random() * 1.6]); }
    cx.fillStyle = "rgba(190,235,250,.85)"; drops = drops.filter(function (o) { o[3] += 520 * d; o[0] += o[2] * d; o[1] += o[3] * d; cx.beginPath(); cx.ellipse(o[0], o[1], o[4], o[4] * 1.7, 0, 0, 7); cx.fill(); return o[1] < floor + (o[4] - 1.5) * 7; });
    if (s.wash === "run") spin += d * 3.4; if (s.wash !== "idle") drum();
    var age = now - cold, blow = cold ? Math.max(0, Math.min(1, age / 500, (BLOW + FADE - age) / FADE)) : 0;
    if (blow) { var q2 = P("ac"), u = cv.width / 1440; cx.lineCap = "round"; for (i = 0; i < 16; i++) { var f = (now / 1700 + i * .618) % 1, x0 = q2[0] + (i / 15 - .5) * 100 * u - f * 20 * u, y0 = q2[1] + 4 + f * 52 * u, len = (12 + 10 * Math.sin(Math.PI * f)) * u; cx.lineWidth = 2.2 * u; cx.strokeStyle = "rgba(176,228,255," + .5 * blow * Math.sin(Math.PI * f) + ")"; cx.beginPath(); cx.moveTo(x0, y0); cx.quadraticCurveTo(x0 - len * .1, y0 + len * .55, x0 - len * .34, y0 + len); cx.stroke(); } }
    if (busy()) requestAnimationFrame(frame); else { running = false; still(); }
  }

  function setOpen(v, quiet) {
    open = v; root.classList.toggle("open", v); q(".openit").hidden = v; q(".shut").hidden = !v; side.inert = !v; all(".hit").forEach(function (b) { b.tabIndex = v ? 0 : -1; });
    if (v) { near = true; plan(quiet ? 2500 : 6000); if (!quiet) q(".shut").focus({ preventScroll: true }); pair(); } else { clearTimeout(timer); clearTimeout(back); s = HOME.fresh(); turn = 0; if (slip) slip.remove(); if (link) link.send({ bye: 1 }); var gone = lines; lines = []; link = null; setTimeout(function () { gone.forEach(function (l) { l.close(); }); }, 500); phones = {}; q(".qr").hidden = true; if (!quiet) q(".openit").focus({ preventScroll: true }); }
    paint();
  }
  // the QR code: made here, new for every opening. The second relay joins when the first has not answered within a moment; the one that answers first is kept
  function pair() {
    var card = q(".qr"); if (!wide.matches || !window.LINK || !window.crypto || !crypto.subtle || !window.WebSocket) return;
    var raw = crypto.getRandomValues(new Uint8Array(16)), mine = lines = [];
    function dial(relay) {
      var line = LINK.open(relay, raw, "s", {
        up: function () {
          if (link === line) return; if (link || lines !== mine) return line.close(); link = line; mine.forEach(function (l) { if (l !== line) l.close(); });
          var u = new URL(card.dataset.phone, location.href).href + "#" + W.code + relay + LINK.b64(raw), c = qrcode(0, "M"); c.addData(u); c.make(); card.classList.remove("chip"); card.hidden = false; draw(q(".qr canvas"), c); q(".qr a").href = u;
        },
        msg: function (m, id) { if (!m || link !== line) return; if (m.hi) { phones[id] = 1; root.classList.add("held"); link.send({ s: s }); } else if (m.bye) { delete phones[id]; if (!Object.keys(phones).length) root.classList.remove("held"); } else if (m.a) tap(m.a); },
        down: function () {}, fail: function () { if (link !== line) return; link = null; phones = {}; root.classList.remove("held"); card.hidden = true; dial((relay + 1) % LINK.relays); }
      }); mine.push(line);
    }
    root.classList.remove("held"); dial(0); for (let i = 1; i < LINK.relays; i++) setTimeout(function () { if (!link && lines === mine) dial(i); }, 1300 * i);
  }
  function draw(c, code) { var n = code.getModuleCount(), m = 4, z = Math.max(4, Math.round(c.clientWidth * Math.max(2, devicePixelRatio || 1) / (n + 2 * m))); c.width = c.height = (n + 2 * m) * z; var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#0b2129"; for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (code.isDark(i, j)) g.fillRect((j + m) * z, (i + m) * z, z, z); }

  // whoever scrolls away from the open house has left home with the oven on, and can switch it off from there; once in a visit
  var slip = null;
  function leave() {
    if (!open || told || (s.ev && s.ev !== "oven")) return; told = true; clearTimeout(timer); if (!s.ev) { HOME.begin(s, "oven"); near = true; paint(); }
    slip = HOME.el("div", "slip"); var h = HOME.el("b", "", W.slip[0]), b = HOME.el("button", "btn lampbtn", W.slip[1]), end = setTimeout(function () { slip.remove(); }, 14000); b.type = "button"; slip.setAttribute("role", "status"); slip.append(h, b); document.body.append(slip);
    b.addEventListener("click", function () { tap({ k: "oven" }); clearTimeout(end); h.textContent = W.slip[2]; b.remove(); slip.classList.add("done"); setTimeout(function () { slip.remove(); }, 4200); });
  }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { var r = e[e.length - 1].intersectionRatio; seen = r > .12; if (!seen) leave(); else if (r > .4 && slip) slip.remove(); }, { threshold: [0, .12, .13, .4, .5] }).observe(root);
  q(".qr .small").addEventListener("click", function () { q(".qr").classList.remove("chip"); });
  q(".openit").addEventListener("click", function () { setOpen(true); }); q(".shut").addEventListener("click", function () { setOpen(false); }); q(".fronts").addEventListener("click", function () { if (!open) setOpen(true); });
  all(".hit").forEach(function (b, i) { b.addEventListener("click", function () { tap({ k: "lamp", r: i }); }); b.tabIndex = -1; });
  addEventListener("resize", look); wide.addEventListener("change", look); side.inert = true; q(".qr").hidden = true;
  paint(); requestAnimationFrame(function () { root.classList.add("ready"); });
  if (start) setOpen(true, true);
  return { open: function () { setOpen(true, true); } };
};
