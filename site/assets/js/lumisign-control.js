/* Reclame Fabriek website 2.5 · LumiSign Control page.
   The effect maths is a direct port of LumiSignControlLedNode/components/signage/EffectRenderer.cpp (Compact 1.0.0-rev-e.1),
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
    const make = i => {
      const last=[690,690,490,450,380,930,660,910,680,680][i];
      return { hue:[34,34,36,35,34][i], sat:[44,44,29,39,41][i], fx:0,
        speed:50, palette:0, fine:true, editSat:false, value:i===5?last:0, last, pixels:new Uint8Array(48*3) };
    };
    let selected=5, channels=names.map((_,i)=>make(i)), listener;
    const board = find('[data-lg-stage]'), readout = find('output');
    const studio = root.closest('.lg-workbench');
    const letters = studio.querySelector('[data-lettering]');
    const scenes = studio.querySelectorAll('[data-scene]');
    const original = board.getAttribute('aria-label');
    // The R2 preview starts with the same letter-only scene.
    const family=root.closest('#r10'), tabs=family.querySelectorAll('[data-family]');
    const miniKeys=root.querySelectorAll('[data-r2-key]');
    const miniLevel=find('[data-r2-level]'), miniPush=find('[data-r2-push]');
    const palette=['#009bff','#ff701e','#b428ff','#ffffff'];
    const brand='The Brand';
    let isMini=false, miniListener, word=brand;
    const pins=find('.lg-pins'), map=find('[data-map-ports]');
    const meter=find('[data-front-level]'), fixture=find('.lg-monitor span');
    meter.oninput=()=>{
      if(isMini) {
        r2.levels[r2.port]=Number(meter.value)/10;
        if(r2.port)r2.muted=false;
        miniUpdate();
      } else {
        setScene(null); brightness(+meter.value);update();
      }
    };
    const switches=Array.from(root.querySelectorAll('[data-switch]'));
    const picks=Array.from(root.querySelectorAll('[data-pick]'));
    const pinList=Array.from(pins.querySelectorAll('[data-pin]'));
    const labels=keys.map((_,i)=>find('[data-pick="'+i+'"] span').textContent);
    const painter=storefront(board,find('.lg-repeat'),()=>paint());
    // A separate Raspberry Pi playlist, independent of the ten LED outputs.
    const screen={on:false,index:0,playing:false};
    const power=find('[data-screen-power]'), play=find('[data-play-ads]'), screenPin=find('[data-pin-screen]');
    const paint=()=>painter(word,channels,clock,effects,isMini ? r2 : null,screen);
    let timer;
    function scheduleAds(){
      clearTimeout(timer);
      if(screen.on && screen.playing && !isMini && visible && !d.hidden && !isPaused()) {
        timer=setTimeout(()=>showAd(true,true,screen.index+1),6500);
      }
    }
    function showAd(on,playing=false,index=screen.index){
      screen.on=on;screen.playing=on && playing;screen.index=index%3;
      power.setAttribute('aria-checked',String(on));
      screenPin.setAttribute('aria-pressed',String(on));
      play.textContent=screen.playing?play.dataset.pause:play.dataset.play;
      find('[data-ad-index]').textContent='0'+(screen.index+1)+' / 03';
      scheduleAds();
      paint();
    }
    power.onclick=screenPin.onclick=()=>showAd(!screen.on);
    play.onclick=()=>showAd(true,!screen.playing);
    find('[data-next-ad]').onclick=()=>showAd(true,false,screen.index+1);
    map.onclick=()=>{
      pins.hidden=!pins.hidden;
      map.setAttribute('aria-pressed',String(!pins.hidden));
    };
    function toggle(i){
      selected=i;
      press(0);
    }
    for(const key of switches) key.onclick=()=>toggle(+key.dataset.switch);
    for(const key of picks) key.onclick=()=>select(+key.dataset.pick);
    for(const key of pinList) key.onclick=()=>isMini ? null : toggle(+key.dataset.pin);
    find('[data-all-lights]').onclick=()=>{
      showAd(true,MODE==='full' && !RM && !isPaused());
      setScene(null);
      channels.forEach(c=>{ if(!c.value) c.value=c.last; });
      update();
    };
    find('[data-faces]').onclick=()=>{
      showAd(false);
      channels.forEach((c,i)=>{ c.value=i===5?c.last:0; });
      channels[5].fx=0;
      selected=5; setScene(null); update();
    };
    const plate=new Image();
    plate.onload=()=>{painter.photo=plate;update();};
    plate.src='/assets/lumisign-control/storefront.webp?v=store03';
    const initial=()=>({port:1,levels:[0,90],colour:0,muted:false});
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
      fixture.textContent=i?ui.letters:ui.edge;
      meter.step=20; meter.value=visible[i]*10;
      meter.setAttribute('aria-valuetext',pct);
      paint();
      if(miniListener) miniListener({selected:i,port,pct,mode:i?'PWM':'RGB',detail:i?value+'%':detail,
        value:visible[i]*10,alt:miniPush.textContent});
    }
    const mini={
      select(i){r2.port=i; miniUpdate();},
      turn(side,steps){r2.levels[r2.port]=limit(r2.levels[r2.port]+steps*2,100); miniUpdate();},
      press(){
        if(r2.port) r2.muted=!r2.muted;
        else { r2.colour=(r2.colour+1)%palette.length; if(!r2.levels[0])r2.levels[0]=76; }
        miniUpdate();
      },
      clear(){r2.levels=[0,0]; r2.muted=false; miniUpdate();},
      subscribe(fn){miniListener=fn; miniUpdate();}
    };
    const zoom=studio.querySelector('.lg-zoom'), sign=find('.lg-sign'), enlarge=find('.lg-enlarge');
    enlarge.onclick=()=>{
      zoom.append(sign);
      zoom.showModal();
    };
    zoom.querySelector('button').onclick=()=>zoom.close();
    zoom.onclose=()=>{
      root.prepend(sign);
      enlarge.focus({preventScroll:true});
    };
    const paneButtons=Array.from(root.querySelectorAll('[data-pane]'));
    function showPane(panel) {
      root.dataset.panel=panel;
      paneButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pane===panel)));
      requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
    }
    paneButtons.forEach(b=>b.onclick=()=>showPane(b.dataset.pane));
    function choose(useMini) {
      isMini=useMini;
      scheduleAds();
      meter.max=1000;
      family.classList.toggle('is-mini',isMini);
      showPane(isMini?'effects':'outputs');
      pins.hidden=isMini || map.getAttribute('aria-pressed')!=='true';
      board.parentElement.parentElement.classList.toggle('lg-two',isMini);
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
    find('[data-r2-reset]').onclick=()=>{r2=initial(); letters.value=brand; reletter();};

    let clock=1480, previous=0, frameId=0, visible=true;
    const repeat=find('.lg-repeat');
    function frame(time) {
      frameId=0;
      if (isMini || !visible || d.hidden || MODE!=='full' || isPaused()) { previous=0; return; }
      if (!channels.some((c,i)=>c.fx && c.value)) { previous=0; return; }
      if (!previous || time-previous>=40) {
        if (previous) clock+=Math.min(120,time-previous);
        previous=time;
        paint();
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
      if (!channels[selected].value) brightness(channels[selected].last);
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
      for(const key of switches){
        const i=+key.dataset.switch, active=channels[i].value>0;
        key.setAttribute('aria-checked',String(active));
        key.parentElement.classList.toggle('is-picked',i===selected);
      }
      for(const key of picks) key.setAttribute('aria-pressed',String(+key.dataset.pick===selected));
      for(const pin of pinList) pin.setAttribute('aria-pressed',String(channels[+pin.dataset.pin].value>0));
      fixture.textContent=labels[selected];
      meter.step=1; meter.value=c.value;
      meter.setAttribute('aria-valuetext',pct);
      readout.textContent=port+'   /   '+pct+'   /   '+detail;
      paint();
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
        if (held) {
          const restored=make(selected);
          restored.value=restored.last;
          channels[selected]=restored;
        }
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
        sunsetFx:[[22,32,12,25,38],'gradient',[870,740,880,930,930]],
        iceFx:[[201,201,222,182,193],'sparkle',[980,0,980,420,420]],
        discoFx:[[284,320,350,112,181],'rainbow',[780,640,890,480,480]]
      }[b.dataset.scene];
      channels.forEach((c,i)=>{
        if(i<5) Object.assign(c,{palette:0,speed:50,hue:hues[i],fx:effects.indexOf(fx),sat:96,editSat:false,value:900,last:900});
        else Object.assign(c,{fx:0,value:levels[i-5],last:levels[i-5]||640});
      });
      clock=1480; setScene(b); update();
    });
    function reletter() {
      word=Array.from(letters.value.trim().normalize('NFC')).slice(0,12).join('') || brand;
      board.setAttribute('aria-label',original.replace(brand,()=>word));
      update();
    }
    letters.oninput=reletter;
    letters.onfocus=()=>letters.select();
    board.onclick=e=>{
      const r=board.getBoundingClientRect();
      const x=(e.clientX-r.left)*board.width/r.width, y=(e.clientY-r.top)*board.height/r.height;
      if(isMini){
        const i=y<260+.06*(x-260) && x>450 && x<1640 ? 1 : 0;
        r2.port=i;
        if(i)r2.muted=!r2.muted;
        else r2.levels[0]=r2.levels[0]?0:76;
        return miniUpdate();
      }
      if(x<254 || x>1843) return toggle(x<1000?8:9);
      const top=(x-260)*.11;
      if(y<top+40 || (y<245+top*.55 && (x<315 || x>1780))) return toggle(2);
      if(y<260+top*.55) return toggle(Math.abs(x-1100)<painter.span && Math.abs(y-196-(x-1100)*.083)<57 ? 5 : 6);
      if(x>960 && x<1340) return toggle(3);
      if(y>719-(x-260)*.042) return toggle(4);
      if(x>366 && x<895 && y>325 && y<504) return showAd(!screen.on);
      if(Math.hypot(x-1554,y-466)<103) return toggle(7);
      toggle(x<1000?0:1);
    };
    studio.querySelector('[data-png]').onclick=()=>{
      const a=d.createElement('a');
      a.download='LumiSign-Control.png'; a.href=board.toDataURL('image/png'); a.click();
    };
    find('[data-reset-sign]').onclick=()=>{
      showAd(false,false,0);
      channels=names.map((_,i)=>make(i)); clock=1480; selected=5;
      letters.value=brand; setScene(null); reletter();
    };
    if ('IntersectionObserver' in window) {
      const seen=new Set();
      const observer=new IntersectionObserver(entries=>{
        for(const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
        visible=!!seen.size; refresh();scheduleAds();
      });
      observer.observe(board); observer.observe(repeat);
    }
    const resume=()=>{refresh();scheduleAds();};
    d.addEventListener('visibilitychange',resume);
    new MutationObserver(resume).observe(B,{attributes:true,attributeFilter:['class']});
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

  // Coordinates use the native 1983 × 793 storefront plate. Keep the fixture
  // housings separate from emitted light so the halo also works with P1 off.
  function storefront(board,repeat,redraw) {
    const g=board.getContext('2d'), preview=repeat.getContext('2d');
    const W=board.width,H=board.height;
    function layer(scale=1) {
      const c=d.createElement('canvas');
      c.width=Math.ceil(W*scale); c.height=Math.ceil(H*scale);
      const ctx=c.getContext('2d');
      ctx.scale(scale,scale);
      return ctx;
    }
    const base=layer(), fixtures=layer(), spill=layer(.25), bloom=layer(.25), lights=layer();
    const routes=[
      [[295,289],[938,325]],
      [[1359,349],[1800,372]],
      [[259,757],[259,4],[1837,174],[1837,674]],
      [[982,698],[982,342],[1311,359],[1311,685]],
      [[286,748],[943,720],null,[1351,693],[1810,674]]
    ];
    // Distance along a run excludes the cable joining the two plinths.
    const runs=routes.map(points=>{
      const cuts=[];
      let length=0;
      points.forEach((p,i)=>{
        const q=points[i-1];
        if(!q||!p)return;
        const start=length;
        length+=Math.hypot(p[0]-q[0],p[1]-q[1]);
        cuts.push({p,q,start,end:length});
      });
      return cuts.map(({p,q,start,end})=>({p,q,start:start/length,end:end/length}));
    });
    const rgb=c=>'rgb('+c.join(',')+')';
    function line(ctx,x,y,u,v,col,size) {
      ctx.strokeStyle=col; ctx.lineWidth=size; ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    function wash(ctx,x,y,w,h,tint,level) {
      ctx.save();ctx.translate(x,y);ctx.scale(w,h);
      const gr=ctx.createRadialGradient(0,0,0,0,0,1);
      gr.addColorStop(0,tint);gr.addColorStop(1,'transparent');
      ctx.fillStyle=gr;ctx.globalAlpha=Math.min(1,level);
      ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    // The fascia recedes to the right. Scale each raised letter with its local
    // depth and align its baseline and both mounting rails to the perspective.
    const slope=.083,centre=1100;
    const axis=x=>196+(x-centre)*slope;
    const depth=x=>1-(x-centre)*.00023;
    let previousWord,previousPhoto,glyphs;
    // Use the site's Cyrillic face for custom signage, including its PNG export.
    function signFont(word, size) {
      return /[\u0400-\u04ff]/.test(word) ? '700 '+size+'px "RF Sans",sans-serif' : '900 '+size+'px Arial,sans-serif';
    }
    let typeface;
    function typeset(word){
      typeface=signFont(word,169);
      base.font=typeface;
      const letters=Array.from(word), widths=letters.map(l=>base.measureText(l).width+6);
      const full=widths.reduce((a,b)=>a+b,0),scale=Math.min(1,1110/full);
      const bounds=base.measureText(word);
      const dy=(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)*.5;
      let pen=-full*.5;
      glyphs=letters.map((letter,i)=>{
        const offset=(pen+widths[i]*.5)*scale;
        pen+=widths[i];
        const x=centre+offset/(1+offset*.00023);
        return {x,letter,dy,sx:scale*depth(x)**2};
      });
      draw.span=full*scale*.5;
    }
    function face(ctx,word,dy,col) {
      ctx.save();ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font=typeface;
      for(const {x,letter,dy:baseline,sx} of glyphs){
        ctx.save();
        ctx.transform(sx,sx*slope,0,depth(x),x+dy*.43,axis(x)+dy);
        ctx.fillText(letter,0,baseline);ctx.restore();
      }
      ctx.restore();
    }
    function disc(ctx,r,col) {
      ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(1554,466,r*.87,r,0,0,2*Math.PI);ctx.fill();
    }
    function build(word){
      previousWord=word;previousPhoto=draw.photo;
      base.fillStyle='#19232e';base.fillRect(0,0,W,H);
      if(draw.photo)base.drawImage(draw.photo,0,0,W,H);
      fixtures.clearRect(0,0,W,H);
      typeset(word);
      // A canvas keeps the fallback glyphs until its cached layers are redrawn.
      if (d.fonts && !d.fonts.check(typeface,word)) {
        d.fonts.load(typeface,word).then(faces=>{
          if (!faces.length || previousWord!==word) return;
          previousWord=null; lastAd=''; redraw();
        }).catch(()=>{ /* Keep the browser fallback when offline. */ });
      }
      for(const segments of runs)for(const {p,q} of segments){
        line(base,...q,...p,'#030609bc',6);line(base,...q,...p,'#444a5166',2);
      }
      for(const [x,y,w] of [[171,723,76],[1884,642,35]]){
        base.fillStyle='#151a20';base.fillRect(x-w*.52,y,w*1.04,w*.4);
        base.fillStyle='#4b4e52';base.fillRect(x-w*.46,y,w*.92,3);
      }
      const left=centre-draw.span/(1-draw.span*.00023)-26;
      const right=centre+draw.span/(1+draw.span*.00023)+26;
      for(const off of [-28,37]){
        const a=axis(left)+off*depth(left),b=axis(right)+off*depth(right);
        line(base,left,a+5,right,b+5,'#0007',11);
        line(base,left,a,right,b,'#090d12',10);
        line(base,left,a-4,right,b-4,'#454950',1.5);
      }
      base.save();base.shadowBlur=18;base.shadowColor='#000';face(base,word,17,'#06080b');base.restore();
      for(let y=11;y>=0;y--)face(fixtures,word,y,y===0?'#68717c':y<3?'#3a424c':'#11151b');
      for(const x of [1516,1592])line(base,x,339,x,401,'#090b0e',4);
      disc(base,93,'#04080b');disc(base,89,'#4c565e');disc(base,87,'#11161d');
    }
    function badge(word,value) {
      disc(g,82,'#61666b');
      g.save();g.globalAlpha=value;
      disc(g,82,'#fff5de');g.restore();
      g.save();g.fillStyle='#141b20';g.textAlign='center';
      g.transform(.88,.02,0,1,1554,466);
      const parts=word.split(/\s+/);
      g.font=signFont(word,35);
      if(parts.length>1){
        g.fillText(parts[0],0,-5,115);g.fillText(parts.slice(1).join(' '),0,30,123);
      }else g.fillText(word,0,11,132);
      g.restore();
    }
    // A separate 7 × 2 field of 64 px LED modules behind the left window glass.
    const panel=d.createElement('canvas'); panel.width=448;panel.height=128;
    const ad=panel.getContext('2d');
    const posters=[
      ['#f3bf77','#141618','NEW','ARRIVALS'],
      ['#172631','#bde3ed','AFTER','HOURS'],
      ['#ece8df','#28252a','STUDIO','EDITION']
    ];
    let lastAd='';
    function display(word,screen){
      const [bg,ink,a,b]=posters[screen.index];
      const key=word+'|'+screen.index;
      if(key!==lastAd){
        lastAd=key;
        ad.fillStyle=bg;ad.fillRect(0,0,448,128);
        ad.fillStyle=ink;
        ad.font=signFont(word,30);ad.fillText(word,16,43,142);
        for(let i=0;i<5;i++){
          ad.beginPath();ad.moveTo(16+20*i,107);ad.lineTo(41+20*i,65);
          ad.lineTo(55+20*i,65);ad.lineTo(30+20*i,107);ad.fill();
        }
        ad.fillRect(172,14,2,100);
        ad.font='900 54px Arial,sans-serif';ad.fillText(a,192,60,241);
        ad.fillText(b,192,111,241);
        ad.fillStyle='rgba(0,0,0,.13)';
        for(let y=0;y<128;y+=3)ad.fillRect(0,y,448,1);
        for(let x=0;x<448;x+=3)ad.fillRect(x,0,1,128);
      }
      g.save();
      for(const x of [466,775])line(g,x,282+x*.035,x,375,'#101416',4);
      g.transform(1.09,.041,0,1.10,376,335);
      g.shadowColor='#000b';g.shadowBlur=14;g.shadowOffsetY=9;
      g.fillStyle='#080b0f';g.fillRect(-12,-10,472,149);
      g.shadowBlur=0;g.shadowOffsetY=0;
      g.fillStyle='#35383b';g.fillRect(-10,-8,468,144);
      g.fillStyle='#060b0f';g.fillRect(-9,-7,466,142);
      if(screen.on){
        g.shadowBlur=24;g.shadowColor=bg+'83';
        g.drawImage(panel,0,0);
        g.shadowBlur=0;
      }
      if(draw.photo){
        g.globalCompositeOperation='screen';g.globalAlpha=screen.on ? .15 : .52;
        g.drawImage(draw.photo,376,345,488,140,0,0,448,128);
      }
      g.restore();
      if(screen.on){
        g.save();g.globalCompositeOperation='screen';
        wash(g,613,777,250,59,bg,.16);g.restore();
      }
    }
    const hsv=(hue,sat)=>[5,3,1].map(n=>{
      const k=(n+hue/60)%6;
      return Math.round(255*(1-sat/100*Math.max(0,Math.min(k,4-k,1))));
    });
    const period=(c,fx)=>Math.max(MIN_SPEED[fx]||300,Math.round(SPEED[fx]*Math.pow(2,(50-c.speed)/25)));
    function strip(i,samples,v) {
      const peak=samples.map(c=>Math.max(...c));
      const colors=samples.map((c,j)=>rgb(c.map(n=>Math.round((.42*n+.58*peak[j])*v))));
      const edge=samples.map(c=>rgb(c.map(n=>Math.round(n*v))));
      for(const {q,p,start,end} of runs[i]){
        const grad=lights.createLinearGradient(...q,...p),glow=spill.createLinearGradient(...q,...p);
        for(let k=Math.floor(start*47);k<=Math.ceil(end*47);k++){
          const f=Math.max(0,Math.min(1,(k/47-start)/(end-start)));
          grad.addColorStop(f,colors[k]);glow.addColorStop(f,edge[k]);
        }
        if(i<2){
          // Recessed strip. A graduated beam washes the merchandise below the pelmet.
          spill.save();
          spill.beginPath();spill.moveTo(...q);spill.lineTo(...p);
          spill.lineTo(p[0],686);spill.lineTo(q[0],716);spill.closePath();spill.clip();
          for(let k=0;k<12;k++){
            const offset=12+k*27;
            spill.globalAlpha=.54*Math.exp(-k*.28);
            line(spill,q[0],q[1]+offset,p[0],p[1]+offset,glow,28);
          }
          spill.restore();
          line(lights,...q,...p,grad,3);
        } else {
          line(spill,...q,...p,glow,i===3?11:15);
          line(lights,...q,...p,grad,3.8);
        }
        if(i===4) {
          spill.save();spill.globalAlpha=.44;
          line(spill,q[0],q[1]+32,p[0],p[1]+32,glow,26);spill.restore();
        }
      }
      for(const {p,q,start,end} of runs[i]){
        if(p[0]!==q[0])continue;
        const x=p[0],t=p[1]>q[1]?end:start;
        wash(spill,x,795-x*.045,36,80,edge[Math.round(47*t)],.4);
      }
    }
    function draw(word,channels,t,effects,mini,screen){
      if(previousWord!==word||previousPhoto!==draw.photo)build(word);
      g.drawImage(base.canvas,0,0);
      lights.clearRect(0,0,W,H);spill.clearRect(0,0,W,H);
      const [front,halo,box,left,right]=mini?[mini.muted?0:mini.levels[1]/100,0,0,0,0]:
        channels.slice(5).map((c,i)=>{
          const fx=effects[c.fx];
          return c.value/1000*render(fx,1,t+i*700,period(c,fx),0,C1,C2,c.pixels)/255;
        });
      g.save();g.globalCompositeOperation='screen';
      if(halo){
        g.save();g.globalAlpha=halo;
        for(const blur of [74,36,16]){
          g.shadowColor=blur>40?'#ff9348':'#ffc17c';g.shadowBlur=blur;
          face(g,word,6,'#ffe7c0');
        }
        g.restore();
        wash(g,1095,196,draw.span+190,154,'#ffb772',.19*halo);
      }
      for(const [x,y,w,h,v] of [[171,723,76,710,left],[1884,642,35,488,right]]){
        if(!v)continue;
        g.save();g.beginPath();g.rect(x-w,y-h,w*2,h+4);g.clip();
        wash(g,x,y,w*1.6,h,'#ffb275',.80*v);
        wash(g,x,y,w*.83,h*.68,'#ffe3bd',v);
        wash(g,x,y,w*.62,h*.14,'#fff9e4',v);
        g.restore();
        wash(g,x,y+58,w*1.5,72,'#ffc386',.37*v);
        line(lights,x-w*.44,y,x+w*.44,y,'rgba(255,230,174,'+v+')',4);
      }
      g.restore();g.drawImage(fixtures.canvas,0,0);
      if(front){
        lights.save();lights.globalAlpha=front;
        lights.shadowColor='#fff5dc88';lights.shadowBlur=10;
        face(lights,word,0,'#fffef7');lights.restore();
        wash(spill,992,765,470,52,'#ffe4b9',front*.13);
      }
      if(box){
        wash(spill,1554,466,180,180,'#ffce94',.62*box);
        wash(spill,1554,766,116,70,'#ffbc71',.26*box);
      }
      for(let i=0;i<5;i++){
        const c=channels[i],power=mini?(i===2?mini.levels[0]/100:0):c.value/1000;
        if(!power)continue;
        const fx=effects[c.fx],a=hsv(c.hue,c.sat),b=hsv((c.hue+72)%360,94);
        const first=mini?[[0,155,255],[255,112,30],[180,40,255],[255,255,255]][mini.colour]:c.palette?pal(c.palette,150,a,b):a;
        render(mini?'solid':fx,48,t+i*700,period(c,fx),c.palette,first,b,c.pixels);
        strip(i,Array.from({length:48},(_,k)=>Array.from(c.pixels.subarray(k*3,k*3+3))),power);
      }
      g.save();g.globalCompositeOperation='screen';
      // Blur only the quarter-scale bloom texture, then upscale the result.
      for(const [blur,alpha] of [[9.5,.72],[2.5,.84]]){
        bloom.clearRect(0,0,W,H);
        bloom.filter='blur('+blur+'px)';
        bloom.drawImage(spill.canvas,0,0,W,H);
        g.globalAlpha=alpha;
        g.drawImage(bloom.canvas,0,0,W,H);
      }
      g.globalAlpha=1;
      g.drawImage(lights.canvas,0,0);
      g.restore();
      badge(word,box);
      if(!mini)display(word,screen);
      preview.drawImage(board,0,0,repeat.width,repeat.height);
    }
    return draw;
  }

  function studios(demo) {
    var devices = d.querySelectorAll('.lg-device[data-model]');
    if (!devices.length || !window.WebGL2RenderingContext || !window.IntersectionObserver) return;
    var lazy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        lazy.unobserve(entry.target);
        import('/assets/js/lg-studio.min.js?v=lsstudio2').then(function (viewer) {
          return viewer.mount(entry.target,demo);
        }).catch(function () { entry.target.classList.add('lg-poster'); });
      });
    }, {rootMargin:'280px'});
    devices.forEach(function (device) { lazy.observe(device); });
  }

  reveal(); depth(); studios(remoteSign());
})();

