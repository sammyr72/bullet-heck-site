/* Bullet Heck, Baglunch Games. No libraries, no cookies, nothing sent anywhere. */
(function () {
  'use strict';

  /* ---- STORE LINK: the one line to edit when the listing is live.
     Paste the Meta Horizon Store address between the quotes, without a region such as /en-gb/ in it.
     While it is empty the button reads "Coming to Meta Quest" and is not a link. */
  var STORE_URL = '';

  document.querySelectorAll('[data-store-link]').forEach(function (el) {
    if (!STORE_URL) return;
    var a = document.createElement('a');
    a.className = el.className; a.href = STORE_URL; a.textContent = 'Get it on Meta Quest';
    el.replaceWith(a);
  });

  /* ---- The table at the top: the game in miniature. They march, the yellow suit mows, and it all stays. ---- */
  var canvas = document.getElementById('table');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d'), mess = document.createElement('canvas'), wet = mess.getContext('2d');
  var sign = document.querySelector('.sign'), ruin = document.getElementById('ruin');
  var pauseButton = document.getElementById('pause'), cleanButton = document.getElementById('clean');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var shapes = Array.prototype.map.call(document.querySelectorAll('.defs path'), function (p) { return new Path2D(p.getAttribute('d')); });

  /* Cells of img/table.webp, 4 pixels to a millimetre. ax, ay is where the feet stand. */
  var kinds = {
    goblin:    { y: 0,   w: 142, h: 150, ax: 73,    ay: 125,   pace: 25, health: 1, wide: 13, blood: '#8a1fd6', dark: '#6512a3' },
    kobold:    { y: 150, w: 110, h: 131, ax: 58,    ay: 109.5, pace: 58, health: 1, wide: 11, blood: '#1b49e6', dark: '#1233ab' },
    hobgoblin: { y: 281, w: 180, h: 228, ax: 107.5, ay: 189.5, pace: 36, health: 2, wide: 14, blood: '#3da418', dark: '#2a7a0e' },
    bugbear:   { y: 509, w: 258, h: 245, ax: 170.5, ay: 200.5, pace: 24, health: 6, wide: 20, blood: '#e0560c', dark: '#a93d05' }
  };
  var suit = { y: 754, w: 128, h: 201, ax: 58.5, ay: 192.5 };
  var parade = ['goblin', 'goblin', 'kobold', 'goblin', 'hobgoblin', 'goblin', 'bugbear', 'kobold', 'hobgoblin'];

  var art = new Image(), ready = false;
  var W = 0, H = 0, dpr = 1, left = 0, top = 0, feet = 0, mm = 1.6;      // the field, where you stand, and how many pixels a millimetre is
  var horde = [], shots = [], drops = [], stains = [], you = { x: 0, aim: -Math.PI / 2 };
  var rank = 0, rankIn = 0, fireIn = 0, aimAt = null, aimFor = 0, wipe = -1, paused = false, seen = true, last = 0;
  var COLS = 60, ROWS = 36, grid = new Uint8Array(COLS * ROWS), covered = 0;
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function depth(y) { return 0.78 + 0.4 * Math.max(0, Math.min(1, (y - top) / (H - top))); }

  function measure() {
    var box = canvas.getBoundingClientRect(), s = sign.getBoundingClientRect();
    var beside = getComputedStyle(sign).position === 'absolute';
    W = box.width; H = box.height; dpr = Math.min(2, window.devicePixelRatio || 1);
    left = beside ? s.right - box.left + 24 : 0;
    top = beside ? 0 : s.bottom - box.top + 4;
    feet = document.querySelector('.mop').getBoundingClientRect().top - box.top - 16;
    mm = Math.max(1.15, Math.min(1.9, (W - left) / 400));
    canvas.width = mess.width = Math.round(W * dpr); canvas.height = mess.height = Math.round(H * dpr);
    you.x = Math.max(left + 40, Math.min(W - 40, you.x || (left + W) / 2));
    stains.forEach(paint);
  }

  /* One splash: a darker lip under it, the shape, and a streak the way the shot was going. */
  function paint(s) {
    var x = s.u * W, y = s.v * H, r = s.size * mm;
    for (var pass = 0; pass < 2; pass++) {
      wet.setTransform(dpr, 0, 0, dpr, 0, 0);
      wet.fillStyle = pass ? s.kind.blood : s.kind.dark;
      wet.translate(x, y + (pass ? 0 : 1.6)); wet.scale(1, 0.82); wet.rotate(s.turn);
      wet.save(); wet.scale(r, r); wet.fill(shapes[s.shape]); wet.restore();
      wet.beginPath(); wet.moveTo(0, -r * 0.16); wet.quadraticCurveTo(r * 1.5, -r * 0.1, r * s.streak, 0); wet.quadraticCurveTo(r * 1.5, r * 0.1, 0, r * 0.16); wet.fill();
    }
  }

  function spill(x, y, kind, turn) {
    var s = { u: x / W, v: y / H, kind: kind, turn: turn, shape: Math.floor(rnd() * shapes.length), size: kind.wide * (1.5 + rnd() * 0.9), streak: 1.6 + rnd() * 1.6 };
    stains.push(s); if (stains.length > 900) stains.shift();
    paint(s);
    /* The percentage comes from a small grid, as it does in the game. */
    var r = s.size * mm * 0.55, fw = (W - left) / COLS, fh = (H - top) / ROWS;
    for (var j = Math.floor((y - r - top) / fh); j <= (y + r - top) / fh; j++)
      for (var i = Math.floor((x - r - left) / fw); i <= (x + r - left) / fw; i++)
        if (i >= 0 && j >= 0 && i < COLS && j < ROWS && !grid[j * COLS + i]) { grid[j * COLS + i] = 1; covered++; }
    for (var d = 0; d < 6; d++) drops.push({ x: x, y: y - 14 * mm, vx: Math.cos(turn) * 90 + (rnd() - 0.5) * 190, vy: Math.sin(turn) * 70 + (rnd() - 0.5) * 120, z: 0, vz: 60 + rnd() * 130, kind: kind, r: 1.5 + rnd() * 2.4 });
  }

  function arrive() {
    var name = parade[rank % parade.length], k = kinds[name], room = W - left, gap = k.wide * mm * (name === 'bugbear' ? 6 : 3.5);
    var n = Math.max(2, Math.floor((room - 30) / gap)), shift = rank % 2 ? gap * 0.25 : -gap * 0.25;
    for (var i = 0; i < n; i++) horde.push({ kind: k, x: left + room / 2 + (i - (n - 1) / 2) * gap + shift, y: top - 8, health: k.health, step: rnd() * 4 });
    rank++; rankIn = name === 'kobold' ? 1.0 : 1.6;
  }

  function hit(m, turn) {
    if (--m.health > 0) { m.lit = 0.07; return; }
    m.dead = true; spill(m.x, m.y, m.kind, turn);
  }

  function tick(dt) {
    if ((rankIn -= dt) <= 0) arrive();
    horde.forEach(function (m) { m.y += m.kind.pace * mm * 0.55 * dt; m.step += dt * (m.kind.pace > 40 ? 9 : 5); m.lit = Math.max(0, (m.lit || 0) - dt); });

    /* Aim: where you point, or else at whoever is nearest. */
    var gy = feet, hold = top + (feet - top) * 0.34, target = null;     // let them come a third of the way first
    if (aimAt && (aimFor -= dt) > 0) target = aimAt;
    else horde.forEach(function (m) {
      if (m.y < hold) return;
      var d = Math.hypot((m.x - you.x) * 0.8, m.y - gy); if (!target || d < target.d) target = { x: m.x, y: m.y - 10 * mm, d: d };
    });
    if (target) {
      var want = Math.atan2(target.y - (gy - 16 * mm), target.x - you.x), turn = Math.atan2(Math.sin(want - you.aim), Math.cos(want - you.aim));
      you.aim += Math.max(-9 * dt, Math.min(9 * dt, turn));
      you.x += Math.max(-70 * dt, Math.min(70 * dt, (target.x - you.x) * 0.5 * dt * 4));
      you.x = Math.max(left + 24, Math.min(W - 24, you.x));
      if ((fireIn -= dt) <= 0) { fireIn = 0.1; var a = you.aim + (rnd() - 0.5) * 0.16; shots.push({ x: you.x + Math.cos(a) * 16 * mm, y: gy - 18 * mm + Math.sin(a) * 12 * mm, vx: Math.cos(a) * 820, vy: Math.sin(a) * 820 }); }
    }
    for (var part = 0; part < 2; part++) shots.forEach(function (s) {
      if (s.gone) return;
      s.x += s.vx * dt / 2; s.y += s.vy * dt / 2;
      if (s.y < top - 30 || s.x < left - 60 || s.x > W + 30 || s.y > H) { s.gone = true; return; }
      for (var i = 0; i < horde.length; i++) {
        var m = horde[i], r = m.kind.wide * mm * depth(m.y);
        if (!m.dead && Math.abs(s.x - m.x) < r && Math.abs(s.y - (m.y - r)) < r * 1.15) { s.gone = true; hit(m, Math.atan2(s.vy, s.vx)); return; }
      }
    });
    drops.forEach(function (d) { d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 620 * dt; });
    drops = drops.filter(function (d) {
      if (d.z > -14 * mm) return true;
      wet.setTransform(dpr, 0, 0, dpr, 0, 0); wet.fillStyle = d.kind.blood; wet.beginPath(); wet.ellipse(d.x, d.y + 14 * mm, d.r * 1.5, d.r, 0, 0, 7); wet.fill();
      return false;
    });
    horde = horde.filter(function (m) { return !m.dead && m.y < H + 60; });
    shots = shots.filter(function (s) { return !s.gone; });
  }

  function stamp(c, pose, x, y, size) {
    var k = size * mm / 4;
    ctx.drawImage(art, pose * c.w, c.y, c.w, c.h, x - c.ax * k, y - c.ay * k, c.w * k, c.h * k);
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (wipe >= 0) {
      /* Cleaning up: a squeegee from left to right. */
      var edge = wipe * canvas.width * 1.05;
      wet.setTransform(1, 0, 0, 1, 0, 0); wet.clearRect(0, 0, edge, mess.height);
      ctx.drawImage(mess, 0, 0); ctx.fillStyle = '#141210'; ctx.fillRect(edge - 5 * dpr, top * dpr, 10 * dpr, canvas.height);
    } else ctx.drawImage(mess, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#141210';
    horde.forEach(function (m) { var r = m.kind.wide * mm * depth(m.y); ctx.beginPath(); ctx.ellipse(m.x, m.y, r, r * 0.5, 0, 0, 7); ctx.fill(); });
    ctx.beginPath(); ctx.ellipse(you.x, feet, 15 * mm, 7.5 * mm, 0, 0, 7); ctx.fill();
    horde.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (m) {
      if (m.lit) ctx.filter = 'brightness(1.7)';
      stamp(m.kind, Math.floor(m.step) % 4, m.x, m.y, depth(m.y));
      if (m.lit) ctx.filter = 'none';
    });
    drops.forEach(function (d) { ctx.fillStyle = d.kind.blood; ctx.beginPath(); ctx.arc(d.x, d.y - d.z, d.r, 0, 7); ctx.fill(); });
    ctx.lineCap = 'round'; ctx.lineWidth = 4.5; ctx.strokeStyle = '#f0a000';
    ctx.beginPath(); shots.forEach(function (s) { ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.02, s.y - s.vy * 0.02); }); ctx.stroke();
    ctx.save(); if (Math.cos(you.aim) < 0) { ctx.translate(you.x * 2, 0); ctx.scale(-1, 1); }
    stamp(suit, 0, you.x, feet, 1.15); ctx.restore();
    ruin.textContent = Math.round(100 * covered / grid.length) + '% of this table is ruined';
  }

  function frame(now) {
    if (paused || !seen || document.hidden || !ready) { last = 0; return; }
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    if (wipe >= 0 && (wipe += dt / 0.55) >= 1) { wipe = -1; wet.setTransform(1, 0, 0, 1, 0, 0); wet.clearRect(0, 0, mess.width, mess.height); }
    tick(dt); draw(); requestAnimationFrame(frame);
  }
  function wake() { last = 0; if (ready && !paused && seen && !document.hidden) requestAnimationFrame(frame); }

  function setPaused(to) { paused = to; pauseButton.textContent = paused ? 'Play' : 'Pause'; if (!paused) wake(); }
  pauseButton.addEventListener('click', function () { setPaused(!paused); });
  cleanButton.addEventListener('click', function () {
    stains = []; drops = []; grid.fill(0); covered = 0;
    if (paused) { wet.setTransform(1, 0, 0, 1, 0, 0); wet.clearRect(0, 0, mess.width, mess.height); draw(); } else wipe = 0;
  });

  function point(e) { var b = canvas.getBoundingClientRect(); aimAt = { x: e.clientX - b.left, y: e.clientY - b.top }; aimFor = 1.4; }
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', function (e) {
    point(e);
    if (!paused) return;
    /* Standing still, a click pops whoever is under it. */
    horde.forEach(function (m) { if (Math.hypot(m.x - aimAt.x, m.y - m.kind.wide * mm - aimAt.y) < 34) { m.health = 1; hit(m, -Math.PI / 2 + (rnd() - 0.5) * 2); } });
    horde = horde.filter(function (m) { return !m.dead; }); drops = []; draw();
  });

  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  var resizing = 0;
  new ResizeObserver(function () { clearTimeout(resizing); resizing = setTimeout(function () { if (!ready) return; measure(); draw(); }, 80); }).observe(canvas);

  art.onload = function () {
    measure(); ready = true;
    for (var t = 0; t < 60 * 24; t++) tick(1 / 60);          // open on a table that is already in trouble
    draw();
    if (still) setPaused(true); else wake();
  };
  art.src = 'img/table.webp';
})();
