// Halogar's house: what is on (the state), what a tap changes, and the remote that shows it. The page and the phone use the same file.
window.HOME = (function () {
  "use strict";
  var EVENTS = { oven: 3, tv: 5, done: 4, pipe: 4, heat: 5, load: 4, study: 2 };        // what can happen, and in which room
  function fresh() { return { l: [1, 1, 1, 1, 1, 1], oven: 0, tv: -1, ac: 0, hot: 0, t: 24, wash: "idle", leak: 0, water: 1, ev: null, said: null }; }
  function begin(s, ev) {
    if (ev === "oven") s.oven = 1; else if (ev === "tv") s.tv = -1; else if (ev === "done") s.wash = "done"; else if (ev === "load") s.wash = "loaded";
    else if (ev === "pipe") { s.leak = 1; s.water = 1; } else if (ev === "heat") { s.hot = 1; s.t = 31; s.ac = 0; } else if (ev === "study") s.l[2] = 1;
    s.ev = ev; s.said = null;
  }
  function solved(s) { return { oven: !s.oven, tv: s.tv >= 0, done: s.wash === "idle", load: s.wash === "run", pipe: !s.water, heat: !!s.ac, study: !s.l[2] }[s.ev]; }
  // Every tap goes through here, also the ones that come from a phone: anything it does not know is ignored.
  function act(s, a) {
    if (!a || typeof a !== "object") return false;
    var v = a.v;
    if (a.k === "lamp" && Number.isInteger(a.r) && a.r >= 0 && a.r < 6) s.l[a.r] = s.l[a.r] ? 0 : 1;
    else if (a.k === "all") { var any = s.l.some(Boolean); s.l = s.l.map(function () { return any ? 0 : 1; }); }
    else if (a.k === "oven") s.oven = 0;
    else if (a.k === "tv" && Number.isInteger(v) && v >= -1 && v < 3) s.tv = v;
    else if (a.k === "ac") { s.ac = s.ac ? 0 : 1; }
    else if (a.k === "wash" && Number.isInteger(v) && v >= 0 && v < 3 && s.water) s.wash = "run";
    else if (a.k === "washoff") s.wash = "idle";
    else if (a.k === "water") { s.water = s.water ? 0 : 1; if (!s.water && s.leak) s.leak = 0; if (!s.water && s.wash === "run") s.wash = "idle"; }
    else return false;
    if (s.ev && solved(s)) { s.said = s.ev; s.ev = null; }
    return true;
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  // Builds the remote into `box`; send(action) is called for every tap. Returns the function that shows a state.
  function remote(box, W, send) {
    box.textContent = "";
    var note = el("div", "note"), dot = el("i", "dot"), h = el("h3"), p = el("p"), btns = el("div", "btns"); note.setAttribute("role", "status"); note.tabIndex = -1; note.append(dot, h, p, btns);
    var grid = el("div", "tiles"), tiles = W.rooms.map(function (n, i) { var b = el("button", "tile"); b.type = "button"; b.append(el("i", "bulb"), el("span", "", n)); b.setAttribute("aria-label", n + ", " + W.lamp); b.onclick = function () { send({ k: "lamp", r: i }); }; grid.append(b); return b; });
    var all = el("button", "all"); all.type = "button"; all.onclick = function () { send({ k: "all" }); };
    var list = el("ul", "things");
    function thing(name) { var li = el("li"), a = el("div"), st = el("span", "st"), c = el("div", "ctl"); a.append(el("b", "", name), st); li.append(a, c); list.append(li); return { li: li, st: st, c: c, key: null }; }
    var T = { oven: thing(W.oven), tv: thing(W.tv), ac: thing(W.ac), wash: thing(W.wash), water: thing(W.water) };
    function put(t, state, hot, key, make) { t.st.textContent = state; t.li.classList.toggle("hot", !!hot); if (t.key !== key) { var mine = t.c.contains(document.activeElement); t.key = key; t.c.textContent = ""; make().forEach(function (x) { t.c.append(x); }); if (mine) (t.c.querySelector("button") || note).focus({ preventScroll: true }); } }
    function b(text, a, cls) { var x = el("button", "btn-s " + (cls || ""), text); x.type = "button"; x.onclick = function () { send(a); }; return x; }
    box.append(note, el("h4", "", W.lamps), grid, all, el("h4", "", W.things), list);
    var shown = "";
    return function (s) {
      var had = btns.contains(document.activeElement), key = s.ev ? "e" + s.ev : s.said ? "s" + s.said : "calm";
      if (key !== shown) {
        shown = key; btns.textContent = ""; note.className = "note " + (s.ev ? "alert " + s.ev : s.said ? "good" : "calm");
        if (s.ev) {
          var e = W.ev[s.ev]; h.textContent = e[0]; p.textContent = e[1];
          var A = { oven: { k: "oven" }, done: { k: "washoff" }, pipe: { k: "water" }, heat: { k: "ac" }, study: { k: "lamp", r: 2 } }[s.ev];
          if (s.ev === "tv") W.ch.forEach(function (c, i) { btns.append(b(c, { k: "tv", v: i }, "act")); });
          else if (s.ev === "load") W.prog.forEach(function (c, i) { btns.append(b(c, { k: "wash", v: i }, "act")); });
          else btns.append(b(e[2], A, "act"));
        } else if (s.said) { h.textContent = W.ev[s.said][3]; p.textContent = s.said === "all" ? W.ev.all[1] : ""; } else { h.textContent = W.calm; p.textContent = W.calm2; }
      }
      if (had && !btns.contains(document.activeElement)) (btns.querySelector("button") || note).focus({ preventScroll: true });
      tiles.forEach(function (t, i) { t.setAttribute("aria-pressed", String(!!s.l[i])); });
      all.textContent = s.l.some(Boolean) ? W.alloff : W.allon;
      put(T.oven, s.oven ? "220 °C" : W.off, s.oven, "o" + s.oven, function () { return s.oven ? [b(W.do.off, { k: "oven" })] : []; });
      put(T.tv, s.tv < 0 ? W.off : W.ch[s.tv], 0, "t" + s.tv, function () { return W.ch.map(function (c, i) { var x = b(c, { k: "tv", v: i }); x.setAttribute("aria-pressed", String(s.tv === i)); return x; }).concat(s.tv < 0 ? [] : [b(W.do.off, { k: "tv", v: -1 })]); });
      put(T.ac, (s.ac ? W.on : W.off) + ", " + s.t + " °C", s.hot && !s.ac, "a" + s.ac, function () { return [b(s.ac ? W.do.off : W.do.on, { k: "ac" })]; });
      put(T.wash, W.st[s.wash], 0, "w" + s.wash + s.water, function () { return s.wash === "run" || s.wash === "done" ? [b(W.do.off, { k: "washoff" })] : s.water ? W.prog.map(function (c, i) { return b(c, { k: "wash", v: i }); }) : []; });
      put(T.water, s.leak ? W.st.leak : s.water ? W.st.ok : W.st.shut, s.leak, "u" + s.water, function () { return [b(s.water ? W.do.shut : W.do.open, { k: "water" })]; });
    };
  }
  return { EVENTS: EVENTS, fresh: fresh, begin: begin, act: act, remote: remote, el: el };
})();
