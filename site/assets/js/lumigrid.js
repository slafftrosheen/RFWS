/* Reclame Fabriek website 2.5 · LUMIGRID page.
   The effect maths is a direct port of LumigridLedNode/components/signage/EffectRenderer.cpp (Compact 1.0.0-rev-e.1),
   so the browser shows what the controller computes. No libraries, no network.
   Motion rules: one lit moment per screen; Calm / Off / reduced motion get still frames; the pause button stops everything. */
(function () {
  'use strict';
  var d = document, B = d.body;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MODE = B.classList.contains('motion-off') ? 'off' : B.classList.contains('motion-calm') ? 'calm' : 'full';
  if (RM) MODE = 'off';
  var isPaused = function () { return B.classList.contains('paused'); };

  /* ---------------- firmware renderer (integer maths kept as in C++) ---------------- */
  var u8 = function (v) { return v & 255; };
  var scale8 = function (v, s) { return ((v & 255) * (s & 255) / 255) | 0; };
  var sine8 = function (p) { return (127.5 - 127.5 * Math.cos((p & 255) * (Math.PI / 128))) | 0; };
  var mix8 = function (a, b, t) { return ((a * (255 - t) + b * t) / 255) | 0; };
  var ease8 = function (v) { var x = v & 255; return ((x * x * (765 - 2 * x) + 32512) / 65025) | 0; };
  var WAVE = [0, 2, 10, 21, 37, 57, 79, 103, 128, 152, 176, 198, 218, 234, 245, 253, 255, 253, 245, 234, 218, 198, 176, 152, 128, 103, 79, 57, 37, 21, 10, 2, 0];
  var wave16 = function (p) { p &= 65535; var i = p >> 11, f = p & 2047; return ((WAVE[i] * (2048 - f) + WAVE[i + 1] * f) / 2048) | 0; };
  var cyc = function (t, per) { return (((t % per) * 65536) / per) | 0; };
  var tri16 = function (p) { var dd = p <= 32768 ? p : 65536 - p; return ((dd * 65535) / 32768) | 0; };
  var imul = Math.imul;
  var hash32 = function (v) { v = v >>> 0; v ^= v >>> 16; v = imul(v, 0x7feb352d) >>> 0; v ^= v >>> 15; v = imul(v, 0x846ca68b) >>> 0; return (v ^ (v >>> 16)) >>> 0; };
  var xorshift = function (s) { s.v ^= s.v << 13; s.v >>>= 0; s.v ^= s.v >>> 17; s.v ^= s.v << 5; s.v >>>= 0; return s.v; };
  var noise = function (t, iv, seed) { var tick = Math.floor(t / iv), fr = ease8(((t % iv) * 255 / iv) | 0); return mix8(hash32(tick ^ seed) >>> 24, hash32((tick + 1) ^ seed) >>> 24, fr); };
  var pulse16 = function (p, s, pk, e) { if (p <= s || p >= e) return 0; if (p < pk) return ease8(((p - s) * 255 / (pk - s)) | 0); return 255 - ease8(((p - pk) * 255 / (e - pk)) | 0); };
  var shuffled = function (i) { i &= 255; i ^= i >> 4; i = (i * 45) & 255; i ^= i >> 4; i = (i * 45) & 255; return i ^ (i >> 4); };
  var PAL = [null, null, null, null, null, null,
    [[36, 8, 0], [156, 48, 2], [255, 146, 18], [255, 228, 154]], [[2, 12, 64], [0, 100, 186], [70, 214, 255], [226, 250, 255]],
    [[0, 238, 255], [178, 0, 255], [255, 0, 108], [160, 255, 0]], [[30, 6, 70], [100, 50, 164], [194, 130, 230], [255, 216, 240]],
    [[156, 0, 30], [255, 44, 94], [255, 156, 188], [255, 240, 228]], [[160, 0, 16], [255, 154, 20], [6, 142, 36], [255, 236, 190]],
    [[8, 0, 0], [116, 4, 0], [244, 54, 0], [255, 202, 72]], [[8, 4, 42], [56, 20, 108], [174, 44, 132], [255, 142, 100]]];
  function pal(id, i, c1, c2) {
    i &= 255;
    if (id === 0) return [((c1[0] * (255 - i) + c2[0] * i) / 255) | 0, ((c1[1] * (255 - i) + c2[1] * i) / 255) | 0, ((c1[2] * (255 - i) + c2[2] * i) / 255) | 0];
    if (id === 1) { if (i < 85) return [i * 3, 255 - i * 3, 0]; if (i < 170) { i -= 85; return [255 - i * 3, 0, i * 3]; } i -= 170; return [0, i * 3, 255 - i * 3]; }
    if (id === 2) return [0, 100 + ((i * 155 / 255) | 0), 155 + ((i * 100 / 255) | 0)];
    if (id === 3) return i < 128 ? [127 + i, i, 0] : [255, 127 + (i - 128), i - 128];
    if (id === 4) return [i >> 1, 128 + (i >> 1), i >> 2];
    if (id === 5) return i < 128 ? [255, i * 2, i] : [255 - (i - 128), 255, 128 + (i - 128)];
    var c = PAL[id] || PAL[6], pos = i * 3, seg = Math.min((pos / 255) | 0, 2), fr = pos - seg * 255;
    return [mix8(c[seg][0], c[seg + 1][0], fr), mix8(c[seg][1], c[seg + 1][1], fr), mix8(c[seg][2], c[seg + 1][2], fr)];
  }
  // default parameter per effect (firmware catalogue)
  var PARAM = { solid: 0, breathe: 4, chase: 3, sweep: 0, reveal: 25, sparkle: 2, gradient: 100, strobe: 50, fire: 70, aurora: 120, colorwave: 50, staticpulse: 20,
    rainbow: 1, colorfade: 10, scanner: 6, theater: 6, twinkle: 25, candle: 35, heartbeat: 4, ripple: 8, dissolve: 15, plasma: 3, lightning: 3, confetti: 15 };
  // a comfortable demo speed per effect (ms per cycle at the middle of the slider)
  var SPEED = { solid: 3000, breathe: 4000, chase: 2600, sweep: 3200, reveal: 4000, sparkle: 3000, gradient: 4200, strobe: 1600, fire: 1400, aurora: 6000, colorwave: 5000, staticpulse: 4000,
    rainbow: 5000, colorfade: 5000, scanner: 3000, theater: 2400, twinkle: 3200, candle: 2400, heartbeat: 1700, ripple: 2600, dissolve: 5000, plasma: 6000, lightning: 4000, confetti: 2200 };
  // flashing effects never go faster than this (well under three flashes a second over a large area)
  var MIN_SPEED = { strobe: 1200, lightning: 3200 };

  /** One layer for one output: fills out (Uint8 RGB, n pixels) and returns the PWM level 0-255. */
  function render(fx, n, t, speed, pid, c1, c2, out) {
    var P = PARAM[fx] || 0, sp = speed > 0 ? speed : 1, i, c, pwm = 255;
    t = Math.max(0, Math.floor(t));
    out.fill(0);
    var put = function (px, col, s) { if (px < 0 || px >= n) return; out[px * 3] = scale8(col[0], s); out[px * 3 + 1] = scale8(col[1], s); out[px * 3 + 2] = scale8(col[2], s); };
    var fill = function (col, s) { for (var k = 0; k < n; k++) put(k, col, s); };
    switch (fx) {
      case 'solid': fill(c1, 255); break;
      case 'breathe': { var ph = (((t % sp) * 255) / sp) | 0, sv = sine8(ph), mn = (255 * P / 100) | 0, b = (mn + (sv * (255 - mn)) / 255) | 0; fill(pal(pid, 255 - sv, c1, c2), b); pwm = b; break; }
      case 'chase': { var pos = (((t % sp) * n) / sp) | 0; for (var o = 0; o < P; o++) put(pos - o, pal(pid, ((o * 255) / P) | 0, c1, c2), ((255 * (P - o)) / P) | 0); break; }
      case 'sweep': { var pz = (((t % sp) * n) / sp) | 0; for (i = 0; i <= pz; i++) put(i, c1, 255); break; }
      case 'reveal': { var cp = t % sp, fd = Math.max(1, (sp * P / 100) | 0), f = cp < fd ? ((255 * cp) / fd) | 0 : 255; fill(c1, f); pwm = f; break; }
      case 'sparkle': { fill(c1, 255); var s = { v: (t / 50) | 0 || 1 }; for (i = 0; i < P; i++) { var rv = xorshift(s); put((rv >>> 3) % n, [255, 255, 255], 255); } break; }
      case 'gradient': { var sh = (((t % sp) * 255) / sp) | 0, ct = (P * 255 / 100) | 0; for (i = 0; i < n; i++) { var pp = u8(((i * 255 / n) | 0) + sh), it = 255 - (((255 - sine8(pp)) * ct) / 255 | 0); put(i, pal(pid, pp, c1, c2), it); } break; }
      case 'strobe': { pwm = (t % sp) < ((sp * P) / 100) ? 255 : 0; if (pwm) fill(c1, 255); break; }
      case 'fire': { var sf = { v: (t / ((sp / 10 | 0) + 1)) | 0 || 1 }, fh = (P * 255 / 100) | 0; for (i = 0; i < n; i++) { var heat = xorshift(sf) & 255, hg = ((i * 255) / Math.max(1, n - 1)) | 0; if (hg > fh && fh < 255) heat = ((heat * (255 - hg)) / (255 - fh)) | 0; put(i, pal(pid, heat, c1, c2), heat); } break; }
      case 'aurora': { var ap = ((t * 255) / sp) | 0, rb = 255 - (((255 - sine8(ap)) * P / 255) | 0), gb = 255 - (((255 - sine8(ap + 85)) * P / 255) | 0), bb = 255 - (((255 - sine8(ap + 170)) * P / 255) | 0);
        fill([scale8(c1[0], rb), scale8(c1[1], gb), scale8(c1[2], bb)], 255); pwm = rb; break; }
      case 'colorwave': { var wl = P || 50, cs = ((t * 255) / sp) | 0; for (i = 0; i < n; i++) { var wp = u8(((i * 255) / wl | 0) + cs); put(i, pal(pid, wp, c1, c2), sine8(wp)); } pwm = sine8(cs & 255); break; }
      case 'staticpulse': { var sp8 = (((t % sp) * 255) / sp) | 0, mn2 = (255 * P / 100) | 0, b2 = (mn2 + (sine8(sp8) * (255 - mn2)) / 255) | 0; fill(c1, b2); pwm = b2; break; }
      case 'rainbow': { var rs = ((t * 256) / sp) | 0; for (i = 0; i < n; i++) put(i, pal(1, u8(((i * P * 256) / n | 0) + rs), c1, c2), 255); break; }
      case 'colorfade': { var cph = cyc(t, sp), hold = (P * 65536 / 100) | 0, half = cph & 32767, po = half <= hold ? 0 : (((half - hold) * 255) / (32768 - hold)) | 0; po = ease8(po); if (cph >= 32768) po = 255 - po; fill(pal(pid, po, c1, c2), 255); break; }
      case 'scanner': { var ce = (tri16(cyc(t, sp)) * (n - 1) * 256 / 65535) | 0, rad = P * 128 + 128; for (i = 0; i < n; i++) { var dist = Math.abs(i * 256 - ce); if (dist >= rad) continue; var ed = ((dist * 255) / rad) | 0; put(i, pal(pid, ed, c1, c2), 255 - ease8(ed)); } break; }
      case 'theater': { var tp = cyc(t, sp), spc = P * 256, off = ((tp * spc) / 65536) | 0; for (i = 0; i < n; i++) { var q = (i * 256 + spc - off) % spc, dq = Math.min(q, spc - q); if (dq >= 256) continue; put(i, pal(pid, u8(((i * 255) / n | 0) + (tp >> 8)), c1, c2), 255 - ((dq * 255 / 256) | 0)); } break; }
      case 'twinkle': case 'confetti': {
        var tl = Math.floor(t * 65536 / sp), salt = fx === 'twinkle' ? 0x51ed270b : 0x68bc21eb;
        for (i = 0; i < n; i++) {
          var seed = hash32((i + salt) >>> 0), loc = tl + (seed & 65535), ev = hash32(Math.floor(loc / 65536) ^ seed);
          if (ev % 100 >= P) continue;
          var l16 = loc % 65536, inten = fx === 'twinkle' ? wave16(l16) : (function () { var dc = 255 - (l16 >> 8); return scale8(dc, dc); })();
          put(i, pal(pid, ev >>> 24, c1, c2), inten);
        } break; }
      case 'candle': { var iv = Math.max(1, (sp / 12) | 0), nz = ((noise(t, iv * 3, 0xa341316c) * 3 + noise(t, iv, 0xc8013ea4)) / 4) | 0, dp = (P * 255 / 100) | 0, ci = 255 - scale8(nz, dp); fill(c1, ci); pwm = ci; break; }
      case 'heartbeat': { var hp = cyc(t, sp), a1 = pulse16(hp, 0, 3277, 14418), a2 = scale8(pulse16(hp, 15729, 19661, 32768), 180), fl = (P * 255 / 100) | 0, hi = fl + scale8(Math.max(a1, a2), 255 - fl); fill(c1, hi); pwm = hi; break; }
      case 'ripple': { var rp = cyc(t, sp), cen = (n - 1) * 128, wd = P * 128 + 128, rr = ((rp * (cen + wd)) / 65536) | 0, col = pal(pid, rp >> 8, c1, c2);
        for (i = 0; i < n; i++) { var fc = Math.abs(i * 256 - cen), dr = Math.abs(fc - rr); if (dr >= wd) continue; put(i, col, 255 - ease8(((dr * 255) / wd) | 0)); } break; }
      case 'dissolve': { var so = Math.max(1, (P * 255 / 100) | 0), pr = ((tri16(cyc(t, sp)) * (255 + so)) / 65535) | 0;
        for (i = 0; i < n; i++) { var th = shuffled(i), am = pr <= th ? 0 : Math.min(255, (((pr - th) * 255) / so) | 0); put(i, pal(pid, ease8(am), c1, c2), 255); } break; }
      case 'plasma': { var mo = Math.floor(t * 65536 / sp); for (i = 0; i < n; i++) { var ps = ((i * 65536) / n) | 0, wa = wave16(ps * P + mo), wb = wave16(ps * (P + 1) - mo * 2), wc = wave16(((ps * (P + 2)) / 2 | 0) + (mo / 2 | 0)), itf = ((wa + wb + wc) / 3) | 0; put(i, pal(pid, itf, c1, c2), 96 + scale8(itf, 159)); } break; }
      case 'lightning': { var lp = cyc(t, sp); if (lp >= 32768) { pwm = 0; break; } var bu = lp * P, fl2 = (bu / 32768) | 0, lo = ((bu % 32768) * 2) % 65536,
        stg = fl2 === 0 ? 255 : 180 + scale8(hash32(((t / sp) | 0) ^ imul(fl2, 0x9e3779b9)) >>> 24, 75), li = scale8(pulse16(lo, 0, 2048, 24576), stg); fill(c1, li); pwm = li; break; }
      default: fill(c1, 255);
    }
    return pwm;
  }

  var C1 = [255, 181, 71], C2 = [200, 22, 29];   // Lumen + Fabriek Red as the "Custom" pair

  /* ---------------- drawing helpers ---------------- */
  function dot(ctx, x, y, r, R, G, Bc, a) { ctx.fillStyle = 'rgba(' + R + ',' + G + ',' + Bc + ',' + a + ')'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
  var HAS_FILTER = (function () { try { var c = d.createElement('canvas').getContext('2d'); return c && 'filter' in c; } catch (e) { return false; } })();
  // perceived brightness for drawing (LEDs look brighter than their linear value)
  function lift(v) { return Math.round(255 * Math.pow(v / 255, 0.62)); }
  function glowPass(ctx, src, w, h, px) {
    if (!HAS_FILTER) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = 'blur(' + Math.round(px) + 'px)'; ctx.globalAlpha = .9; ctx.drawImage(src, 0, 0, w, h); ctx.restore();
  }

  /* ---------------- 1 · hero: LUMIGRID in LED pixels (switch on once, then a slow amber flow) ---------------- */
  function hero() {
    var host = d.querySelector('[data-lg-hero]'), cv = host && host.querySelector('[data-lg-word]'), h1 = host && host.querySelector('.lg-h1');
    if (!cv || !cv.getContext) return;
    var word = (h1.textContent || 'LUMIGRID').trim().toUpperCase().slice(0, 14), mark = cv.parentNode;
    var cells = [], cols = 0, rows = 0, pitch = 10, dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, buf = null, off = null, octx = null;
    function layout() {
      var cw = mark.clientWidth || 800; if (!cw) return false;
      rows = cw < 520 ? 15 : cw < 900 ? 19 : 23;                         // dot rows across the cap height
      var probe = d.createElement('canvas'), pc = probe.getContext('2d'), fs = 200, font = '700 ' + fs + 'px "RF Condensed","Barlow Condensed","Arial Narrow",Arial,sans-serif';
      pc.font = font; var tw = Math.ceil(pc.measureText(word).width), capH = fs * .72;
      var cell = capH / rows; cols = Math.ceil(tw / cell) + 2;
      pitch = Math.min(18, cw / cols); W = Math.round(cols * pitch); H = Math.round((rows + 2) * pitch);
      probe.width = Math.ceil(tw + cell * 2); probe.height = Math.ceil(capH + cell * 2);
      pc.font = font; pc.fillStyle = '#fff'; pc.textBaseline = 'alphabetic'; pc.fillText(word, cell, cell + capH);
      var img = pc.getImageData(0, 0, probe.width, probe.height).data; cells = [];
      for (var cx = 0; cx < cols; cx++) {
        var col = [];
        for (var cy = 0; cy < rows + 2; cy++) {
          var sx = Math.min(probe.width - 1, Math.round((cx + .5) * cell)), sy = Math.min(probe.height - 1, Math.round((cy + .5) * cell));
          if (img[(sy * probe.width + sx) * 4 + 3] > 110) col.push([cx, cy]);
        }
        if (cx % 2) col.reverse();                                     // one serpentine strip runs through the letters
        cells = cells.concat(col);
      }
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.aspectRatio = W + ' / ' + H; cv.style.maxWidth = W + 'px';
      off = d.createElement('canvas'); off.width = cv.width; off.height = cv.height; octx = off.getContext('2d');
      buf = new Uint8Array(cells.length * 3);
      return cells.length > 0;
    }
    var ctx = cv.getContext('2d'), IGN = 780, start = 0, raf = 0, visible = true;
    function frame(t, ignite) {
      var n = cells.length; if (!n) return;
      if (ignite && t < IGN) {
        var pos = (t / IGN) * n, ph = 0;
        render('gradient', n, 0, 7000, 6, C1, C2, buf);
        for (var i = 0; i < n; i++) { if (i > pos) { buf[i * 3] = 208; buf[i * 3 + 1] = 104; buf[i * 3 + 2] = 24; } else if (pos - i < 6) { var k = 1 - (pos - i) / 6; buf[i * 3] = Math.min(255, buf[i * 3] + 80 * k); buf[i * 3 + 1] = Math.min(255, buf[i * 3 + 1] + 120 * k); buf[i * 3 + 2] = Math.min(255, buf[i * 3 + 2] + 110 * k); } }
      } else render('gradient', n, ignite ? t - IGN : t, 7000, 6, C1, C2, buf);
      octx.setTransform(dpr, 0, 0, dpr, 0, 0); octx.clearRect(0, 0, W, H);
      var r = pitch * .36;
      for (var j = 0; j < n; j++) {
        var x = (cells[j][0] + .5) * pitch, y = (cells[j][1] + .5) * pitch, R = buf[j * 3], G = buf[j * 3 + 1], Bc = buf[j * 3 + 2];
        if (R < 64) { G = 33 + G * .5; R = 110 + R; Bc = 8; }
        // a floor keeps every lit pixel readable, like a real LED behind a diffuser
        var m = Math.max(R, G, Bc), lf = Math.max(205, lift(m)) / m;
        dot(octx, x, y, r, Math.min(255, R * lf) | 0, Math.min(255, G * lf) | 0, Math.min(255, Bc * lf) | 0, 1);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      glowPass(ctx, off, cv.width, cv.height, pitch * .9 * dpr);
      ctx.drawImage(off, 0, 0);
    }
    function loop(ts) {
      raf = 0; if (!start) start = ts;
      if (!isPaused() && !d.hidden && visible) frame(ts - start, true);
      if (MODE === 'full') raf = requestAnimationFrame(loop);
      else if (MODE === 'calm' && ts - start < IGN + 50) raf = requestAnimationFrame(loop);
    }
    function go() {
      if (!layout()) return;
      frame(0, true);
      host.classList.add('lg-on');
      if (MODE === 'off') { frame(2600, false); return; }
      if (isPaused()) { frame(2600, false); start = performance.now() - IGN - 2600; }
      raf = requestAnimationFrame(loop);
    }
    var ready = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
    ready.then(go, go);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
    var rz = 0; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (layout()) frame(start ? performance.now() - start : 2600, MODE !== 'off'); }, 150); });
  }

  /* ---------------- 2 · effect lab: 5 RMT strips + 5 LEDC channels ---------------- */
  /* ---------------- 3 · board LEDs light once, flow line powers up, icons draw ---------------- */
  function reveal() {
    var board = d.querySelector('[data-lg-board]'), flow = d.querySelector('[data-lg-flow]');
    var els = [].slice.call(d.querySelectorAll('.lg-step, .lg-card'));
    if (MODE === 'off' || !('IntersectionObserver' in window)) { if (board) board.classList.add('lit'); if (flow) flow.classList.add('in'); els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add(e.target === board ? 'lit' : 'in'); io.unobserve(e.target); } }); }, { threshold: .35 });
    if (board) io.observe(board); if (flow) io.observe(flow); els.forEach(function (e) { io.observe(e); });
  }

  d.querySelectorAll('[data-lg-view]').forEach(function (b) {
    b.addEventListener('click', function () {
      d.querySelectorAll('[data-lg-view]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      d.querySelectorAll('[data-lg-image]').forEach(function (im) { im.hidden = im.dataset.lgImage !== b.dataset.lgView; });
    });
  });
  var pilot = d.querySelector('[data-mini-pilot]');
  if (pilot) pilot.addEventListener('click', function () {
    var model = d.querySelector('.lg-request select[name=lg_model]');
    if (model) model.value = 'mini';
  });
  var quantity = d.querySelector('.lg-request input[type=number]');
  if (quantity) {
    var presets = d.querySelectorAll('[data-lg-qty]');
    quantity.addEventListener('input', function () {
      presets.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lgQty === quantity.value)); });
    });
    presets.forEach(function (b) {
      b.addEventListener('click', function () {
        quantity.value = b.dataset.lgQty;
        quantity.dispatchEvent(new Event('input'));
      });
    });
  }
  // The key light follows the pointer. The two products have independent focal planes.
  function depth() {
    if (MODE !== 'full') return;
    var planes = Array.from(d.querySelectorAll('.lg-photos, .lg-device'));
    var raf = 0, active = null, x = 0, y = 0, aimX = 0, aimY = 0;
    function queue() {
      if (!raf && !isPaused() && !d.hidden) raf = requestAnimationFrame(paint);
    }
    function paint() {
      raf = 0;
      if (isPaused() || d.hidden) return;
      x += (aimX - x) * .14; y += (aimY - y) * .14;
      var boxes = planes.map(function (plane) { return plane.getBoundingClientRect(); });
      planes.forEach(function (plane, i) {
        var box = boxes[i];
        if (box.bottom < 0 || box.top > innerHeight) return;
        var travel = (innerHeight - box.top - box.bottom) / (innerHeight + box.height);
        var u = active === plane ? x : 0, v = active === plane ? y : 0;
        plane.style.setProperty('--dx', u.toFixed(3));
        plane.style.setProperty('--dy', v.toFixed(3));
        plane.style.setProperty('--drift', travel.toFixed(3));
      });
      if (Math.abs(aimX - x) + Math.abs(aimY - y) > .003) queue();
    }
    planes.forEach(function (plane) {
      plane.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = plane.getBoundingClientRect();
        active = plane;
        aimX = (e.clientX - r.left) / r.width * 2 - 1;
        aimY = (e.clientY - r.top) / r.height * 2 - 1;
        queue();
      });
      plane.addEventListener('pointerleave', function () { aimX = aimY = 0; queue(); });
    });
    window.addEventListener('scroll', queue, {passive:true});
    window.addEventListener('resize', queue);
    d.addEventListener('visibilitychange', queue);
    new MutationObserver(queue).observe(B, {attributes:true, attributeFilter:['class']});
    queue();
  }
  // The static product shots remain available without WebGL or on a slow connection.

  // The ten independent outputs share the lab's firmware effect renderer.
  // Brightness uses tenths of a percent, including the fine PWM detents.
  function remoteSign() {
    const root = d.querySelector('[data-remote]');
    if (!root) return;
    const find = sel => root.querySelector(sel);
    const ui = JSON.parse(root.dataset.remote);
    const names = ['A1','A2','A3','A4','A5','R','G','B','WW','CW'];
    const cfg = JSON.parse(root.closest('[data-lg-lab]').dataset.cfg), catalogue = cfg.fx;
    const effects = ['solid','colorfade','gradient','rainbow','breathe','chase','sparkle','sweep','colorwave','scanner','fire','plasma','confetti','reveal','aurora','staticpulse','theater','twinkle','candle','heartbeat','ripple','dissolve','strobe','lightning'];
    const fxName = id => (catalogue.find(f => f.id === id) || {}).n || id;
    const level = find('[data-level]'), adjust = find('[data-adjust]'), push = find('[data-push]');
    const keys = Array.from(root.querySelectorAll('[data-channel]'));
    const limit = (x, max) => Math.min(max, Math.max(0, x));
    const make = i => ({
      hue:[300,26,174,186,269][i], sat:99, fx:i===0 || i===3 ? 1 : 0,
      speed:50, palette:0, fine:true, editSat:false, value:i<5?800:640, last:i<5?800:640, pixels:new Uint8Array(48*3)
    });
    let selected=0, channels=names.map((_,i)=>make(i)), listener;
    const board = find('canvas'), readout = find('output');
    const studio = root.closest('.lg-workbench');
    const letters = studio.querySelector('[data-lettering]');
    const scenes = studio.querySelectorAll('[data-scene]');
    const original = board.getAttribute('aria-label');
    // R2 uses the two outputs in its ArtDMX frame. Demo levels start lit.
    const family=root.closest('#r10'), tabs=family.querySelectorAll('[data-family]');
    const miniKeys=root.querySelectorAll('[data-r2-key]');
    const miniLevel=find('[data-r2-level]'), miniPush=find('[data-r2-push]');
    const palette=['#009bff','#ff701e','#b428ff','#ffffff'];
    let isMini=false, miniListener, word='LIGHT';
    const initial=()=>({port:0,levels:[76,58],colour:0,muted:false});
    let r2=initial();
    function miniUpdate() {
      if(!isMini) return;
      const i=r2.port, port=i?'P1':'A1', value=r2.levels[i];
      const detail=i ? (r2.muted ? ui.unmute : ui.mute) : (r2.colour+1)+'/4';
      const visible=[r2.levels[0],r2.muted?0:r2.levels[1]];
      const pct=visible[i]+'%', tint=palette[r2.colour];
      miniKeys.forEach((b,j)=>{
        b.setAttribute('aria-pressed',String(i===j));
        b.querySelector('b').textContent=visible[j]+'%';
      });
      miniLevel.value=value;
      miniLevel.setAttribute('aria-valuetext',value+'%');
      miniPush.textContent=i ? detail : miniPush.dataset.next;
      miniPush.style.setProperty('--swatch',i?'#ffe6ad':tint);
      readout.textContent=port+'   /   '+pct+'   /   '+(i?'PWM':'RGB · '+detail);
      miniSign(board,word,tint,visible);
      if(miniListener) miniListener({selected:i,port,pct,mode:i?'PWM':'RGB',detail:i?value+'%':detail,
        value:visible[i]*10,alt:miniPush.textContent});
    }
    const mini={
      select(i){r2.port=i; miniUpdate();},
      turn(side,steps){r2.levels[r2.port]=limit(r2.levels[r2.port]+steps*2,100); miniUpdate();},
      press(){
        if(r2.port) r2.muted=!r2.muted;
        else r2.colour=(r2.colour+1)%palette.length;
        miniUpdate();
      },
      clear(){r2.levels=[0,0]; r2.muted=false; miniUpdate();},
      subscribe(fn){miniListener=fn; miniUpdate();}
    };
    function choose(useMini) {
      isMini=useMini;
      family.classList.toggle('is-mini',isMini);
      tabs.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.family==='mini')===isMini)));
      const model=d.querySelector('.lg-request select[name=lg_model]');
      if(model) model.value=isMini?'mini':'pair';
      update();
    }
    for(const tab of tabs) tab.onclick=()=>choose(tab.dataset.family==='mini');
    d.querySelector('[data-try-mini]').onclick=()=>choose(true);
    d.querySelector('[data-try-compact]').onclick=()=>choose(false);
    miniKeys.forEach((b,i)=>b.onclick=()=>mini.select(i));
    miniLevel.oninput=()=>{r2.levels[r2.port]=Number(miniLevel.value); miniUpdate();};
    miniPush.onclick=mini.press;
    find('[data-r2-off]').onclick=mini.clear;
    find('[data-r2-reset]').onclick=()=>{r2=initial(); letters.value='LIGHT'; reletter();};
    let paint = neon(board);
    let clock=1480, previous=0, frameId=0, visible=true;
    function frame(time) {
      frameId=0;
      if (isMini || !visible || d.hidden || MODE!=='full' || isPaused()) { previous=0; return; }
      if (!channels.some((c,i)=>c.fx && c.value)) { previous=0; return; }
      if (!previous || time-previous>=40) {
        if (previous) clock+=Math.min(120,time-previous);
        previous=time;
        paint(channels,clock,effects);
      }
      frameId=requestAnimationFrame(frame);
    }
    function refresh() {
      if (!frameId) frameId=requestAnimationFrame(frame);
    }
    const speed=find('[data-lg-speed]');
    const fxKeys=root.querySelectorAll('[data-fx]'), palettes=root.querySelectorAll('[data-pal]');
    function centerRail(button) {
      const row=button.parentElement;
      const r=row.getBoundingClientRect(), b=button.getBoundingClientRect();
      if(b.left<r.left || b.right>r.right) row.scrollLeft+=b.left-r.left+(b.width-r.width)/2;
    }
    root.querySelectorAll('[data-shift]').forEach(b=>b.onclick=()=>{
      const row=b.parentElement.querySelector('div');
      row.scrollBy({left:Number(b.dataset.shift)*row.clientWidth*.8,behavior:MODE==='full'&&!isPaused()?'smooth':'instant'});
    });
    function edit(changes) {
      setScene(null); Object.assign(channels[selected],changes); update();
    }
    fxKeys.forEach(b=>b.onclick=()=>edit({fx:effects.indexOf(b.dataset.fx),editSat:false}));
    palettes.forEach(b=>b.onclick=()=>edit({palette:Number(b.dataset.pal)}));
    speed.oninput=()=>edit({speed:Number(speed.value)});
    function update() {
      if(isMini) return miniUpdate();
      const c=channels[selected], pixel=selected<5, animated=pixel && !!c.fx;
      const pct=(c.value/10)+'%', fx=effects[c.fx];
      const mode=!pixel ? 'trim' : animated ? 'effects' : c.editSat ? 'sat' : 'colour';
      const alt=!pixel ? (c.fine?'1%':'0.1%') : animated ? fxName('solid') : c.editSat ? ui.effects : ui.sat;
      const value=!pixel ? c.value : animated ? c.fx : c.editSat ? c.sat : c.hue;
      const detail=!pixel ? ((c.fx ? fxName(fx)+' ' : '')+(c.fine?'±0.1%':'±1%')) : animated ? fxName(fx) : c.editSat ? c.sat+'%' : c.hue+'°';
      const port=pixel ? names[selected] : 'P'+(selected-4)+' · '+names[selected];
      const meta=catalogue.find(f=>f.id===fx) || {};
      speed.value=c.speed;
      speed.disabled=!c.fx;
      find('[data-lg-name]').textContent=fxName(fx);
      find('[data-lg-desc]').textContent=meta.t || '';
      find('[data-lg-pwm]').textContent=meta.pwm ? cfg.yes : cfg.no;
      fxKeys.forEach(b=>{
        b.disabled=!pixel && !catalogue.find(f=>f.id===b.dataset.fx)?.pwm;
        b.setAttribute('aria-pressed',String(b.dataset.fx===fx));
      });
      palettes.forEach(b=>{
        b.disabled=!pixel || fx==='rainbow';
        b.setAttribute('aria-pressed',String(!b.disabled && Number(b.dataset.pal)===c.palette));
      });
      for(const row of root.querySelectorAll('.lg-rail>div')){
        const active=row.querySelector('[aria-pressed=true]');
        if(active && active!==row.lastActive) centerRail(active);
        row.lastActive=active;
      }
      level.value=c.value;
      level.setAttribute('aria-valuetext',pct);
      adjust.min=animated?1:0;
      adjust.max=!pixel ? 1000 : animated ? Math.max(c.fx,effects.indexOf('strobe')-1) : c.editSat ? 100 : 359;
      adjust.step=!pixel && !c.fine ? 10 : 1;
      adjust.value=value;
      adjust.setAttribute('aria-valuetext',pixel?detail:pct);
      find('[data-mode]').textContent=ui[mode];
      push.textContent=alt;
      find('[data-mute]').textContent=c.value ? ui.mute : ui.unmute;
      keys.forEach((key,i)=>{
        key.setAttribute('aria-pressed',String(i===selected));
        key.classList.toggle('lg-muted',!channels[i].value);
      });
      readout.textContent=port+'   /   '+pct+'   /   '+detail;
      paint(channels,clock,effects);
      refresh();
      if (listener) listener({selected,port,pct,mode:ui[mode],detail,value:c.value,alt});
    }
    function brightness(value) {
      const c=channels[selected];
      c.value=limit(value,1000);
      if (c.value) c.last=c.value;
    }
    function select(i) { selected=i; update(); }
    function press(side,held=false) { setScene(null);
      const c=channels[selected];
      if (side===0) {
        if (held) channels[selected]=make(selected);
        else brightness(c.value ? 0 : c.last);
      } else if (selected>=5) c.fine=!c.fine;
      else if (c.fx) { c.palette=0; c.fx=0; c.editSat=false; }
      else if (!c.editSat) c.editSat=true;
      else { c.editSat=false; c.fx=1; }
      update();
    }
    function turn(side,steps) { setScene(null);
      const c=channels[selected];
      if (side===0 || selected>=5) brightness(c.value+steps*(side===0?20:c.fine?1:10));
      else if (c.fx) {
        // Keep flash patterns opt-in through the labelled effect buttons.
        const count=effects.indexOf('strobe')-1;
        c.fx=1+((c.fx-1+steps)%count+count)%count;
      }
      else if (c.editSat) c.sat=limit(c.sat+steps*2,100);
      else { c.palette=0; c.hue=((c.hue+steps*5)%360+360)%360; }
      update();
    }
    keys.forEach((el,i)=>el.onclick=()=>select(i));
    find('[data-mute]').onclick=()=>press(0);
    push.onclick=()=>press(1);
    level.oninput=()=>{ setScene(null); brightness(+level.value); update(); };
    adjust.oninput=()=>{ setScene(null);
      const c=channels[selected], v=+adjust.value;
      if (selected>=5) brightness(v);
      else if (c.fx) c.fx=v;
      else if (c.editSat) c.sat=v;
      else { c.palette=0; c.hue=v; }
      update();
    };
    const setScene = active => scenes.forEach(b => b.setAttribute('aria-pressed',String(b===active)));
    scenes.forEach(b=>b.onclick=()=>{
      const [hues,fx,levels]={
        sunsetFx:[[340,355,12,25,38],'colorfade',[820,80,40,910,60]],
        iceFx:[[232,210,191,174,157],'sparkle',[0,280,980,0,850]],
        discoFx:[[284,320,350,112,181],'rainbow',[780,640,890,90,160]]
      }[b.dataset.scene];
      channels.forEach((c,i)=>{
        if(i<5) Object.assign(c,{palette:0,speed:50,hue:hues[i],fx:effects.indexOf(fx),sat:96,editSat:false,value:900,last:900});
        else Object.assign(c,{fx:0,value:levels[i-5],last:levels[i-5]||640});
      });
      clock=1480; setScene(b); update();
    });
    function reletter() {
      word=Array.from(letters.value.trim().normalize('NFC').toUpperCase()).slice(0,5).join('') || 'LIGHT';
      board.setAttribute('aria-label',original.replace('LIGHT',()=>word));
      paint=neon(board,word);
      update();
    }
    // Illustrative looks on the existing ten-channel virtual sign.
    const examples = {
      letters: ['OPEN','solid',36,32,50,[0,0,0,640,120]],
      neon: ['CAFE','sweep',193,93,26,[0,0,540,450,0]],
      stage: ['SHOW','chase',25,78,56,[430,0,30,550,0]]
    };
    d.querySelectorAll('[data-try-sign]').forEach(link => {
      link.addEventListener('click', () => {
        choose(false);
        const [word, effect, hue, sat, speed, levels] = examples[link.dataset.trySign];
        channels=names.map((_,i) => Object.assign(make(i), i<5 ?
          {hue,sat,speed,fx:effects.indexOf(effect),value:860,last:860} :
          {value:levels[i-5],last:levels[i-5] || 640}));
        selected=0;
        clock=1480;
        letters.value=word;
        setScene(null);
        reletter();
        studio.closest('#lab').focus({preventScroll:true});
      });
    });
    letters.oninput=reletter;
    letters.onfocus=()=>letters.select();
    board.onclick=e=>{
      const r=board.getBoundingClientRect(), scale=Math.min(r.width/1000,r.height/460);
      const x=(e.clientX-r.left-r.width/2)/scale+500, y=(e.clientY-r.top-r.height/2)/scale+230;
      if(x<0||x>1000||y<0||y>460) return;
      if(isMini) return mini.select(x>105 && x<895 && y>100 && y<360 ? 1 : 0);
      select(limit(Math.round((x-130)/185),4)+(y>318?5:0));
    };
    studio.querySelector('[data-png]').onclick=()=>{
      const a=d.createElement('a');
      a.download='LumiGrid.png'; a.href=board.toDataURL('image/png'); a.click();
    };
    find('[data-reset-sign]').onclick=()=>{
      channels=names.map((_,i)=>make(i)); clock=1480; selected=0;
      letters.value='LIGHT'; setScene(null); reletter();
    };
    if ('IntersectionObserver' in window) new IntersectionObserver(([e])=>{
      visible=e.isIntersecting; refresh();
    }).observe(find('canvas'));
    d.addEventListener('visibilitychange',refresh);
    new MutationObserver(refresh).observe(B,{attributes:true,attributeFilter:['class']});
    update();
    studio.dataset.ready='1';
    studio._lgStats=()=>{
      const px=board.getContext('2d').getImageData(0,0,board.width,board.height).data;
      let lit=0,sum=0;
      for(let i=0;i<px.length;i+=16){
        const v=px[i]+px[i+1]+px[i+2]; sum+=v;
        if(v>120) lit++;
      }
      const c=channels[selected];
      return {lit,sum,fx:effects[c.fx],pal:c.palette,running:!!frameId};
    };
    return {mini,select,press,turn,subscribe(fn){ listener=fn; update(); }};
  }

  // The R2 controls a single, uniform pixel wash around dimmable white letters.
  function miniSign(board,word,tint,[edge,face]) {
    const g=board.getContext('2d');
    g.save();
    const bg=g.createLinearGradient(0,0,0,460);
    bg.addColorStop(0,'#1b2029'); bg.addColorStop(1,'#080a10');
    g.fillStyle=bg; g.fillRect(0,0,1000,460);
    g.strokeStyle='#ffffff0b'; g.lineWidth=2;
    for(let x=0;x<1000;x+=62) g.strokeRect(x,0,62,460);
    const frame=new Path2D();
    frame.roundRect(68,61,864,338,62);
    g.lineWidth=20; g.strokeStyle='#06080c'; g.stroke(frame);
    g.lineWidth=10; g.strokeStyle='#333840'; g.stroke(frame);
    g.save();
    g.globalAlpha=edge/100; g.shadowColor=g.strokeStyle=tint;
    for(const blur of [65,25,9]){g.shadowBlur=blur; g.stroke(frame);}
    g.strokeStyle='#fff'; g.lineWidth=5; g.lineCap='round';
    g.setLineDash([1,15]); g.stroke(frame);
    g.restore();
    g.textAlign='center'; g.textBaseline='alphabetic';
    g.font='900 215px Arial,sans-serif';
    const bounds=g.measureText(word);
    const baseline=230+((bounds.actualBoundingBoxAscent||150)-(bounds.actualBoundingBoxDescent||0))/2;
    g.fillStyle='#050609'; g.fillText(word,500,baseline+10,750);
    g.fillStyle='#36363a'; g.fillText(word,500,baseline,750);
    g.globalAlpha=face/100;
    g.shadowColor='#ffbc63'; g.fillStyle='#ffda91';
    g.shadowBlur=56; g.fillText(word,500,baseline,750);
    g.shadowBlur=18; g.fillStyle='#fff9dc'; g.fillText(word,500,baseline,750);
    g.restore();
  }

  // Sample each bent tube by arc length. The fixed chassis is drawn once.
  function neon(canvas,word='LIGHT') {
    const ctx=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
    const layer=(scale)=>{
      const el=d.createElement('canvas');
      el.width=w*scale; el.height=h*scale;
      const g=el.getContext('2d');
      g.scale(scale,scale);
      g.lineJoin=g.lineCap='round';
      return g;
    };
    const wall=layer(1), tubes=layer(1), halo=layer(.25);
    const paths=[
      'M120 93V265Q120 278 133 278H235',
      'M315 93V278',
      'M550 135C522 64 397 66 397 185C397 305 557 314 557 204H494',
      'M640 93V278M640 185H766M766 93V278',
      'M825 93H960M892 93V278'
    ];
    const points=paths.map(path=>{
      const curve=d.createElementNS('http://www.w3.org/2000/svg','path');
      curve.setAttribute('d',path);
      const length=curve.getTotalLength();
      return Array.from({length:49},(_,i)=>curve.getPointAtLength(i*length/48));
    });
    const colours=[[255,28,12],[23,255,109],[24,96,255],[255,157,48],[162,218,255]];
    const paint=wall.createLinearGradient(0,0,0,h);
    paint.addColorStop(0,'#1c222c'); paint.addColorStop(.72,'#090d14'); paint.addColorStop(1,'#19202a');
    wall.fillStyle=paint; wall.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=25) {
      wall.fillStyle='#02030888'; wall.fillRect(i,0,4,h);
      wall.fillStyle='#ffffff0b'; wall.fillRect(i+4,0,2,h);
    }
    for (const y of [114,256,357]) {
      wall.fillStyle='#05070b'; wall.fillRect(35,y,930,13);
      wall.fillStyle='#303339'; wall.fillRect(35,y,930,2);
      for(const x of [48,952]) dot(wall,x,y+6,3,111,118,123,1);
    }
    wall.translate(-25,0);
    // Custom type uses a cached alpha mask so each glyph stays on the
    // same physical channel while the 48 samples travel down its face.
    const custom=word!=='LIGHT';
    const masks=custom ? layer(1) : null;
    if(custom) {
      const glyphs=Array.from(word);
      for(const g of [wall,masks]){
        g.save();
        if (g===masks) g.translate(-25,0);
        g.font='600 220px Arial, sans-serif';
        g.textAlign='center'; g.textBaseline='alphabetic';
        g.fillStyle=g===wall?'#252d39':'#fff';
        g.strokeStyle='#06080d'; g.lineWidth=13;
        for(let i=0;i<5;i++){
          const glyph=glyphs[i] || '·', x=155+185*i;
          if(g===wall) g.strokeText(glyph,x,273,151);
          g.fillText(glyph,x,268,151);
        }
        g.restore();
      }
    } else paths.forEach(path=>{
      for (const [width,colour,dy] of [[37,'#0009',11],[32,'#080a10',3],[27,'#404650',0],[23,'#1c222c',0]]) {
        wall.lineWidth=width; wall.strokeStyle=colour; wall.translate(0,dy);
        wall.stroke(new Path2D(path)); wall.translate(0,-dy);
      }
    });
    for(let i=0;i<5;i++){
      wall.fillStyle='#030509'; wall.fillRect(82+185*i,340,146,34);
      wall.fillStyle='#363e4a'; wall.fillRect(84+185*i,341,142,3);
      wall.fillStyle='#20262e'; wall.fillRect(90+185*i,349,130,16);
    }
    const hsv=(hue,sat)=>[5,3,1].map(n=>{
      const k=(n+hue/60)%6;
      return Math.round(255*(1-sat/100*Math.max(0,Math.min(k,4-k,1))));
    });
    function light(g,rgb,strength,width,core=false) {
      const col=rgb.map(v=>lift(v*strength));
      if(!core) {
        g.lineWidth=width;
        g.strokeStyle='rgb('+col.join(',')+')';
        g.stroke();
        return;
      }
      g.lineWidth=width*.4;
      const peak=Math.max(...col);
      g.strokeStyle='rgb('+col.map(v=>Math.round(.34*v+.66*peak)).join(',')+')';
      g.stroke();
    }
    const period=(c,fx)=>Math.max(MIN_SPEED[fx]||300,Math.round(SPEED[fx]*Math.pow(2,(50-c.speed)/25)));
    return (channels,t,effects)=>{
      tubes.clearRect(0,0,w,h);
      tubes.save(); tubes.translate(-25,0);
      for(let i=0;i<5;i++) {
        const c=channels[i], fx=effects[c.fx], power=c.value/1000;
        if(power){
          const first=hsv(c.hue,c.sat), second=hsv((c.hue+72)%360,94);
          const primary=c.palette?pal(c.palette,150,first,second):first;
          render(fx,48,t+i*700,period(c,fx),c.palette,primary,second,c.pixels);
          if(custom) {
            const gradient=tubes.createLinearGradient(0,75,0,290);
            for(let j=0;j<48;j++){
              const rgb=Array.from(c.pixels.subarray(j*3,j*3+3),v=>lift(v*power));
              gradient.addColorStop(j/47,'rgb('+rgb.join(',')+')');
            }
            tubes.fillStyle=gradient;
            tubes.fillRect(63+185*i,0,185,320);
          } else for(const core of [false,true]) for(let j=0;j<48;j++){
            const a=points[i][j], b=points[i][j+1];
            if (Math.hypot(a.x-b.x,a.y-b.y)>22) continue;
            const rgb=c.pixels.subarray(j*3,j*3+3);
            if(!(rgb[0]+rgb[1]+rgb[2])) continue;
            tubes.beginPath(); tubes.moveTo(a.x,a.y); tubes.lineTo(b.x,b.y);
            light(tubes,rgb,power,20,core);
          }
        }
        const bar=channels[i+5], pattern=effects[bar.fx];
        const dim=bar.value/1000*render(pattern,1,t+i*700,period(bar,pattern),0,C1,C2,bar.pixels)/255, x=155+185*i;
        if(dim){
          tubes.beginPath(); tubes.moveTo(x-58,357); tubes.lineTo(x+58,357);
          light(tubes,colours[i],dim,15);
          light(tubes,colours[i],dim,15,true);
          const wash=tubes.createLinearGradient(0,365,0,456);
          wash.addColorStop(0,'rgba('+colours[i].join(',')+','+dim*.69+')');
          wash.addColorStop(1,'rgba('+colours[i].join(',')+',0)');
          tubes.fillStyle=wash;
          tubes.beginPath(); tubes.moveTo(x-65,366); tubes.lineTo(x+65,366);
          tubes.lineTo(x+108,456); tubes.lineTo(x-108,456); tubes.fill();
        }
      }
      tubes.restore();
      if(custom) {
        tubes.save();
        tubes.beginPath(); tubes.rect(0,0,w,320); tubes.clip();
        tubes.globalCompositeOperation='destination-in';
        tubes.drawImage(masks.canvas,0,0); tubes.restore();
      }
      ctx.drawImage(wall.canvas,0,0);
      ctx.globalCompositeOperation='lighter';
      for(const blur of [12,4]) {
        halo.clearRect(0,0,w,h);
        if(HAS_FILTER) halo.filter='blur('+blur+'px)';
        halo.drawImage(tubes.canvas,0,0);
        ctx.drawImage(halo.canvas,0,0,w,h);
      }
      ctx.globalCompositeOperation='source-over';
      ctx.drawImage(tubes.canvas,0,0);
    };
  }
  function studios(demo) {
    var devices = d.querySelectorAll('.lg-device[data-model]');
    if (!devices.length || !window.WebGL2RenderingContext || !window.IntersectionObserver) return;
    var lazy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        lazy.unobserve(entry.target);
        import('/assets/js/lg-studio.min.js?v=dual2').then(function (viewer) {
          return viewer.mount(entry.target,demo);
        }).catch(function () { entry.target.classList.add('lg-poster'); });
      });
    }, {rootMargin:'280px'});
    devices.forEach(function (device) { lazy.observe(device); });
  }

  const plans = d.querySelectorAll('[data-sign-plan]');
  plans.forEach(plan => {
    plan.addEventListener('toggle', () => {
      if (!plan.open) return;
      plans.forEach(other => { if (other !== plan) other.open=false; });
      d.querySelectorAll('[data-sign-photo]').forEach(img => {
        img.setAttribute('aria-hidden', String(img.dataset.signPhoto !== plan.dataset.signPlan));
      });
    });
  });
  hero(); reveal(); depth(); studios(remoteSign());
})();
