// The wire between the house on a screen and the remote on a phone. GitHub Pages only hands out files, so the two meet at a public
// message relay (MQTT over WebSocket). Everything is encrypted with a key that exists only in the QR code; the relay sees noise.
window.LINK = (function () {
  "use strict";
  var RELAYS = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"], enc = new TextEncoder(), dec = new TextDecoder();
  var b64 = function (u) { return btoa(String.fromCharCode.apply(null, u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  var un64 = function (s) { return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), function (c) { return c.charCodeAt(0); }); };
  function str(s) { var b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
  function packet(type, body) { var n = body.length, len = []; do { var d = n % 128; n = Math.floor(n / 128); len.push(n ? d | 128 : d); } while (n); return new Uint8Array([type].concat(len, body)); }
  async function keys(raw) {
    var h = new Uint8Array(await crypto.subtle.digest("SHA-256", raw));
    return { key: await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]), room: "halogar-demo/" + b64(h.slice(0, 15)) };
  }
  // side: "s" (screen) or "p" (phone). on.up(relay), on.msg(object), on.down()
  function open(relay, raw, side, on) {
    var ws, ping, dead = false, live = false, tries = 0, K, seen = {}, me = Date.now(), id = b64(crypto.getRandomValues(new Uint8Array(6))), again;
    async function start() {
      K = K || await keys(raw); if (dead) return;
      ws = new WebSocket(RELAYS[relay], "mqtt"); ws.binaryType = "arraybuffer"; var buf = new Uint8Array(0), slow = setTimeout(function () { ws.close(); }, 6000);
      ws.onopen = function () { ws.send(packet(0x10, [0, 4, 77, 81, 84, 84, 4, 2, 0, 50].concat(str("hg" + b64(crypto.getRandomValues(new Uint8Array(12))))))); };
      ws.onmessage = function (e) {
        var u = new Uint8Array(e.data), j = new Uint8Array(buf.length + u.length); j.set(buf); j.set(u, buf.length); buf = j;
        while (buf.length > 1) {
          var i = 1, n = 0, m = 1, d; do { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * m; m *= 128; } while (d & 128 && i < 5);
          if (buf.length < i + n) return; if (n > 4096) return ws.close();
          take(buf[0] >> 4, buf.slice(i, i + n)); buf = buf.slice(i + n);
        }
      };
      function take(type, b) {
        if (type === 2) { if (b[1]) return ws.close(); ws.send(packet(0x82, [0, 1].concat(str(K.room + (side === "s" ? "/p" : "/s")), [0]))); }
        else if (type === 9) { clearTimeout(slow); live = true; tries = 0; ping = setInterval(function () { ws.send(new Uint8Array([0xc0, 0])); }, 40000); on.up(relay); }
        else if (type === 3) read(b.slice(2 + (b[0] << 8 | b[1])));
      }
      ws.onclose = function () { clearTimeout(slow); clearInterval(ping); var was = live; live = false; if (dead) return; if (was) on.down(); if (++tries > 4) { dead = true; return on.fail && on.fail(); } again = setTimeout(start, 600 * tries); };
    }
    async function read(b) {
      try {
        var o = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12), additionalData: enc.encode(side === "s" ? "p" : "s") }, K.key, b.slice(12))));
        if (typeof o.n !== "number" || typeof o.i !== "string" || o.n <= (seen[o.i] || 0)) return; seen[o.i] = o.n; on.msg(o.m, o.i);          // an old message played again is not obeyed
      } catch (e) { /* not ours */ }
    }
    async function send(m) {
      if (!live) return; var iv = crypto.getRandomValues(new Uint8Array(12)); me = Math.max(me + 1, Date.now());
      var c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: enc.encode(side) }, K.key, enc.encode(JSON.stringify({ i: id, n: me, m: m })))), t = str(K.room + "/" + side);
      if (live && ws.readyState === 1) ws.send(packet(0x30, t.concat(Array.from(iv), Array.from(c))));
    }
    start().catch(function () { on.fail && on.fail(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden && !dead && ws && ws.readyState > 1) { clearTimeout(again); start(); } });
    return { send: send, close: function () { dead = true; if (ws) ws.close(); } };
  }
  return { open: open, b64: b64, un64: un64, relays: RELAYS.length };
})();
