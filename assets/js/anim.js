// Thermoka Green Energy: hand-drawn canvas animations.
// 1. Thermoka 2.2 day-night thermal loop (home hero)
// 2. SPECTRA-SYNC twisted-light beam (home + innovations)
// Each canvas pauses when off screen. With reduced motion, one still frame is drawn.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GOLD = '#f2a93b', GREEN = '#2ed573', BLUE = '#62b8f2', WHITE = '#ffffff';

  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function mix(a, b, t) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    var r = Math.round((x >> 16 & 255) * (1 - t) + (y >> 16 & 255) * t);
    var g = Math.round((x >> 8 & 255) * (1 - t) + (y >> 8 & 255) * t);
    var bl = Math.round((x & 255) * (1 - t) + (y & 255) * t);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function label(ctx, txt, x, y, col, align, size) {
    ctx.font = '700 ' + (size || 10) + 'px "DM Sans", Arial, sans-serif';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.6px';
    ctx.fillStyle = col; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(txt.toUpperCase(), x, y);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }

  // Runs a draw(t, ctx, W, H) function on a canvas with a fixed logical size per breakpoint.
  function stage(canvas, sizeFor, draw) {
    var ctx = canvas.getContext('2d'), W, H, dpr, running = false, visible = false, t0 = performance.now(), raf;
    function fit() {
      var cw = canvas.clientWidth || canvas.parentNode.clientWidth;
      var s = sizeFor(cw); W = s[0]; H = s[1];
      canvas.style.aspectRatio = W + ' / ' + H;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var ch = cw * H / W;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    }
    function frame(now) {
      ctx.clearRect(0, 0, W, H);
      draw((now - t0) / 1000, ctx, W, H);
      if (running && visible) raf = requestAnimationFrame(frame);
    }
    fit();
    if (reduce) { draw(4.2, ctx, W, H); window.addEventListener('resize', function () { fit(); ctx.clearRect(0, 0, W, H); draw(4.2, ctx, W, H); }); return; }
    running = true;
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(frame);
    }, { rootMargin: '80px' }).observe(canvas);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fit, 120); });
    document.addEventListener('visibilitychange', function () { running = !document.hidden; if (running && visible) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } });
  }

  /* ---------- 1. Thermoka day-night thermal loop ---------- */
  var loop = document.getElementById('thermoka-loop');
  if (loop) {
    var DAY = 16; // seconds for one day-night cycle
    var charge = 0.55, lastT = 0;
    // pipes as polylines: [points], kind
    var pipes = [
      { p: [[150, 196], [205, 196], [205, 150], [262, 150]], from: GOLD, to: GOLD, solar: true },
      { p: [[388, 150], [452, 150]], from: GOLD, to: GREEN },
      { p: [[566, 196], [566, 262]], from: GREEN, to: BLUE },
      { p: [[566, 330], [566, 384]], from: BLUE, to: BLUE }
    ];
    pipes.forEach(function (pp) {
      var L = 0; pp.seg = [];
      for (var i = 1; i < pp.p.length; i++) { var dx = pp.p[i][0] - pp.p[i - 1][0], dy = pp.p[i][1] - pp.p[i - 1][1], l = Math.hypot(dx, dy); pp.seg.push(l); L += l; }
      pp.len = L;
    });
    function at(pp, d) {
      for (var i = 0; i < pp.seg.length; i++) {
        if (d <= pp.seg[i]) { var a = pp.p[i], b = pp.p[i + 1], k = d / pp.seg[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
        d -= pp.seg[i];
      }
      return pp.p[pp.p.length - 1];
    }
    stage(loop, function () { return [640, 540]; }, function (t, ctx) {
      var sm = loop.clientWidth < 520, fz = sm ? 15 : 10;
      var ph = (t % DAY) / DAY;                       // 0..1 through the day
      var sunUp = Math.max(0, Math.sin(ph * Math.PI * 2)); // daytime for first half
      var dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      charge += (sunUp * 0.11 - 0.035) * dt * (reduce ? 0 : 1);
      charge = Math.max(0.12, Math.min(0.96, charge));
      var night = 1 - Math.min(1, sunUp * 3);

      // sky arc and sun or moon
      var cx = 90 + ph * 2 * 120, sx = Math.min(cx, 330), sy = 92 - sunUp * 40;
      ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.setLineDash([2, 6]); ctx.beginPath();
      ctx.arc(210, 150, 130, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); ctx.setLineDash([]);
      if (sunUp > 0.01) {
        var g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 60);
        g.addColorStop(0, rgba(GOLD, .55 * sunUp)); g.addColorStop(1, rgba(GOLD, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 60, 0, 7); ctx.fill();
        ctx.fillStyle = rgba('#ffd27a', .95 * sunUp + .05); ctx.beginPath(); ctx.arc(sx, sy, 15, 0, 7); ctx.fill();
        // rays to collector
        ctx.lineWidth = 1.5;
        for (var r = 0; r < 5; r++) {
          var tx = 50 + r * 24, ty = 178 - r * 4;
          var grd = ctx.createLinearGradient(sx, sy, tx, ty); grd.addColorStop(0, rgba(GOLD, .5 * sunUp)); grd.addColorStop(1, rgba(GOLD, 0));
          ctx.strokeStyle = grd; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -t * 30;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
        }
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = 'rgba(220,235,255,.85)'; ctx.beginPath(); ctx.arc(300, 64, 11, 0, 7); ctx.fill();
        ctx.fillStyle = '#123524'; ctx.beginPath(); ctx.arc(305, 60, 10, 0, 7); ctx.fill();
        for (var st = 0; st < 9; st++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.25 * Math.sin(t * 2 + st)) + ')'; ctx.fillRect(40 + st * 37 % 300, 30 + (st * 53) % 70, 2, 2); }
      }
      label(ctx, sunUp > 0.01 ? (sm ? 'Day · charging' : 'Day · charging the hot store') : (sm ? 'Night · stored heat' : 'Night · running on stored heat'), 30, 28, sunUp > 0.01 ? GOLD : 'rgba(255,255,255,.75)', 'left', fz);

      // collector
      ctx.save(); ctx.translate(40, 172); ctx.transform(1, 0, -0.35, 1, 0, 0);
      rr(ctx, 0, 0, 120, 30, 4); ctx.fillStyle = mix('#173a28', '#5a4316', sunUp); ctx.fill();
      ctx.strokeStyle = rgba(GOLD, .55 + .4 * sunUp); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1;
      for (var c = 1; c < 6; c++) { ctx.beginPath(); ctx.moveTo(c * 20, 0); ctx.lineTo(c * 20, 30); ctx.stroke(); }
      ctx.restore();
      label(ctx, sm ? 'Collector' : 'Solar collector', 30, 232, 'rgba(255,255,255,.62)', 'left', fz);

      // pipes + particles
      pipes.forEach(function (pp, idx) {
        ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.beginPath();
        ctx.moveTo(pp.p[0][0], pp.p[0][1]); for (var i = 1; i < pp.p.length; i++) ctx.lineTo(pp.p[i][0], pp.p[i][1]); ctx.stroke();
        var flow = pp.solar ? sunUp : 0.75;
        if (flow < 0.02) return;
        var n = Math.round(pp.len / 22), speed = 46 * (0.4 + flow);
        for (var k = 0; k < n; k++) {
          var d = ((t * speed + k * (pp.len / n)) % pp.len);
          var q = at(pp, d), col = mix(pp.from, pp.to, d / pp.len);
          ctx.fillStyle = rgba(col, .2 * flow); ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, 7); ctx.fill();
          ctx.fillStyle = rgba(col, .95 * Math.max(.35, flow)); ctx.beginPath(); ctx.arc(q[0], q[1], 2.4, 0, 7); ctx.fill();
        }
      });

      // hot store
      rr(ctx, 262, 108, 126, 86, 14); ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fill();
      ctx.save(); rr(ctx, 262, 108, 126, 86, 14); ctx.clip();
      var lvl = 194 - 86 * charge, wave = Math.sin(t * 2.2) * 2.5;
      var hg = ctx.createLinearGradient(0, lvl, 0, 194); hg.addColorStop(0, rgba(GOLD, .85)); hg.addColorStop(1, rgba('#b8621b', .85));
      ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(262, lvl + wave);
      for (var x = 262; x <= 388; x += 6) ctx.lineTo(x, lvl + Math.sin(x * .08 + t * 2.4) * 2.5);
      ctx.lineTo(388, 194); ctx.lineTo(262, 194); ctx.closePath(); ctx.fill(); ctx.restore();
      rr(ctx, 262, 108, 126, 86, 14); ctx.strokeStyle = rgba(GOLD, .7); ctx.lineWidth = 1.5; ctx.stroke();
      label(ctx, 'Hot store', 262, 92, 'rgba(255,255,255,.62)', 'left', fz);
      if (sm) label(ctx, Math.round(charge * 100) + '%', 325, 172, '#ffffff', 'center', fz + 2); else label(ctx, Math.round(charge * 100) + '%', 388, 92, GOLD, 'right', fz + 1);

      // absorption cycle: generator + absorber with turning arrows
      [[480, 160], [538, 160]].forEach(function (v, i) {
        rr(ctx, v[0] - 22, v[1] - 40, 44, 78, 18); ctx.fillStyle = i ? rgba(GREEN, .12) : rgba(GOLD, .12); ctx.fill();
        ctx.strokeStyle = i ? rgba(GREEN, .8) : rgba(GOLD, .8); ctx.lineWidth = 1.5; ctx.stroke();
      });
      ctx.save(); ctx.translate(509, 160); ctx.rotate(t * 1.4);
      ctx.strokeStyle = rgba(WHITE, .5); ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      label(ctx, sm ? 'Absorption' : 'Absorption cycle', 452, 92, 'rgba(255,255,255,.62)', 'left', fz);
      if (!sm) label(ctx, 'LiBr · H₂O · no compressor', 452, 212, 'rgba(255,255,255,.4)', 'left', 9);

      // cold store
      rr(ctx, 500, 262, 132, 68, 14); ctx.fillStyle = rgba(BLUE, .14); ctx.fill();
      ctx.strokeStyle = rgba(BLUE, .8); ctx.lineWidth = 1.5; ctx.stroke();
      for (var f = 0; f < 6; f++) {
        var fy = 276 + ((t * 10 + f * 9) % 44), fx = 512 + f * 20;
        ctx.fillStyle = rgba(BLUE, .55); ctx.beginPath(); ctx.arc(fx, fy, 2, 0, 7); ctx.fill();
      }
      label(ctx, 'Cold store', 632, 246, 'rgba(255,255,255,.62)', 'right', fz);

      // vaccine chamber
      rr(ctx, 420, 384, 200, 128, 16); ctx.fillStyle = 'rgba(98,184,242,.08)'; ctx.fill();
      ctx.strokeStyle = rgba(BLUE, .9); ctx.lineWidth = 1.8; ctx.stroke();
      for (var row = 0; row < 2; row++) for (var col = 0; col < 7; col++) {
        var vx = 438 + col * 18, vy = 436 + row * 30;
        rr(ctx, vx, vy, 10, 24, 3); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
        ctx.fillStyle = rgba(BLUE, .9); ctx.fillRect(vx, vy, 10, 6);
      }
      var temp = 5.0 + Math.sin(t * .6) * .9 + night * .3;
      ctx.font = '400 ' + (sm ? 44 : 38) + 'px "Bebas Neue", "Arial Narrow", sans-serif'; ctx.fillStyle = WHITE; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(temp.toFixed(1) + '°C', 606, 424);
      label(ctx, sm ? 'Vaccines' : 'Vaccine chamber · 2–8 °C', 420, 370, 'rgba(255,255,255,.62)', 'left', fz);
      // safe band gauge
      var gx = 438, gw = 164, gy = 500;
      ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(gx, gy, gw, 3);
      ctx.fillStyle = rgba(GREEN, .7); ctx.fillRect(gx + gw * .2, gy, gw * .6, 3);
      var mk = gx + gw * (0.2 + 0.6 * (temp - 2) / 6);
      ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(mk, gy + 1.5, 4, 0, 7); ctx.fill();
    });
  }

  /* ---------- 2. SPECTRA-SYNC twisted light ---------- */
  function noise(x, t, s) { return Math.sin(x * .021 + t * 1.3 + s) * .6 + Math.sin(x * .053 - t * 2.1 + s * 2) * .3 + Math.sin(x * .11 + t * 3.7 + s * 3) * .15; }
  document.querySelectorAll('canvas.spectra-anim').forEach(function (cv) {
    var COLS = [GREEN, BLUE, '#b9f6ca'];
    stage(cv, function (w) { return w < 700 ? [480, 380] : [1200, 420]; }, function (t, ctx, W, H) {
      var small = W < 1000, cy = H * (small ? .5 : .47), x0 = small ? 44 : 110, x1 = W - (small ? 44 : 110);
      var tz0 = W * .3, tz1 = W * .6, cz0 = W * .62, cz1 = W * .74;
      function turb(x) {
        if (x < tz0) return 0;
        if (x < tz0 + 60) return (x - tz0) / 60;
        if (x < cz0) return 1;
        if (x < cz1) return 1 - (x - cz0) / (cz1 - cz0);
        return 0;
      }
      // turbulence haze
      for (var b = 0; b < 7; b++) {
        var bx = tz0 + ((b * 137 + t * 22) % (tz1 - tz0 + 40)), by = cy + Math.sin(t * .7 + b) * H * .22, br = 50 + 30 * Math.sin(b + t * .5);
        var hg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        hg.addColorStop(0, 'rgba(242,169,59,.10)'); hg.addColorStop(1, 'rgba(242,169,59,0)');
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill();
      }
      // correction scan
      var scan = cz0 + ((t * 60) % (cz1 - cz0));
      ctx.fillStyle = 'rgba(46,213,115,.05)'; ctx.fillRect(cz0, cy - H * .34, cz1 - cz0, H * .62);
      ctx.strokeStyle = 'rgba(46,213,115,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(scan, cy - H * .34); ctx.lineTo(scan, cy + H * .28); ctx.stroke();
      ctx.strokeStyle = 'rgba(46,213,115,.25)'; ctx.setLineDash([3, 5]);
      [cz0, cz1].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, cy - H * .34); ctx.lineTo(x, cy + H * .28); ctx.stroke(); });
      ctx.setLineDash([]);

      // helix strands (back half first, then front half for depth)
      var A = H * (small ? .12 : .14), k = small ? .06 : .036, sp = 3.2;
      for (var pass = 0; pass < 2; pass++) {
        for (var s = 0; s < 3; s++) {
          var off = s * Math.PI * 2 / 3;
          for (var x = x0; x < x1; x += 2) {
            var tb = turb(x), th = x * k - t * sp + off + tb * 2.2 * noise(x, t, s);
            var depth = Math.cos(th), front = depth > 0;
            if ((pass === 0) === front) continue;
            var y = cy + A * (1 + tb * .55 * noise(x + 40, t, s + 1)) * Math.sin(th) + tb * 18 * noise(x, t * .8, s + 2);
            var col = tb > .05 ? mix(COLS[s], GOLD, Math.min(1, tb * .85)) : COLS[s];
            var a = (front ? .95 : .28) * (1 - tb * .35);
            ctx.fillStyle = rgba(col, a); ctx.beginPath(); ctx.arc(x, y, front ? 2.2 : 1.5, 0, 7); ctx.fill();
          }
        }
      }
      // photons running along the beam axis
      for (var p = 0; p < 14; p++) {
        var px = x0 + ((t * 140 + p * (x1 - x0) / 14) % (x1 - x0)), tb2 = turb(px);
        var py = cy + tb2 * 22 * noise(px, t, p);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.8 - tb2 * .4) + ')'; ctx.beginPath(); ctx.arc(px, py, 2.6, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(px, py, 8, 0, 7); ctx.fill();
      }
      // RF link along the bottom
      var ry = H * (small ? .86 : .84);
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.setLineDash([4, 6]); ctx.lineDashOffset = -t * 40; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x0, ry); ctx.lineTo(x1, ry); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(98,184,242,.55)'; ctx.lineWidth = 1.4; ctx.beginPath();
      for (var rx = x0; rx <= x1; rx += 3) { var yy = ry + Math.sin(rx * .09 - t * 6) * 5; if (rx === x0) ctx.moveTo(rx, yy); else ctx.lineTo(rx, yy); }
      ctx.stroke();
      // RF feeds the correction stage
      ctx.strokeStyle = 'rgba(46,213,115,.4)'; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo((cz0 + cz1) / 2, ry - 6); ctx.lineTo((cz0 + cz1) / 2, cy + H * .28); ctx.stroke(); ctx.setLineDash([]);

      // terminals
      [[x0, 'Transmitter'], [x1, 'Receiver']].forEach(function (e, i) {
        rr(ctx, e[0] - 16, cy - 34, 32, 68, 8); ctx.fillStyle = '#0d2017'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = i ? GREEN : WHITE; ctx.beginPath(); ctx.arc(e[0], cy, 4, 0, 7); ctx.fill();
        label(ctx, small ? (i ? 'RX' : 'TX') : e[1], e[0], cy - 50, 'rgba(255,255,255,.7)', 'center', small ? 13 : 10);
        rr(ctx, e[0] - 10, ry - 9, 20, 18, 4); ctx.fillStyle = '#0d2017'; ctx.fill(); ctx.strokeStyle = 'rgba(98,184,242,.6)'; ctx.stroke();
      });
      var ly = H * .07, fs = small ? 13 : 10;
      if (small) {
        label(ctx, 'Turbulence', (tz0 + cz0) / 2, ly, GOLD, 'center', fs);
        label(ctx, 'Correction', (cz0 + cz1) / 2 + 18, ly + 20, GREEN, 'center', fs);
      } else {
        label(ctx, 'Clean twisted beam', (x0 + tz0) / 2, ly, 'rgba(255,255,255,.55)', 'center', fs);
        label(ctx, 'Atmospheric turbulence', (tz0 + cz0) / 2, ly, GOLD, 'center', fs);
        label(ctx, 'Software correction', (cz0 + cz1) / 2, ly, GREEN, 'center', fs);
        label(ctx, 'Recovered', (cz1 + x1) / 2, ly, 'rgba(255,255,255,.55)', 'center', fs);
      }
      label(ctx, small ? 'Radio link' : 'Radio link · timing and state', x0 + 26, ry + 22, 'rgba(98,184,242,.8)', 'left', fs);
    });
  });
})();
