/* Gib Jam, Baglunch Games. No libraries, no cookies, nothing sent anywhere. */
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

  /* ---- The table at the top: the game in miniature. They come from every side, the yellow suit mows, it all stays where it lands,
     and when the room is clear the map rolls out over the mess and takes it away. ---- */
  var canvas = document.getElementById('table');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d'), mess = document.createElement('canvas'), wet = mess.getContext('2d');
  var sign = document.querySelector('.sign'), ruin = document.getElementById('ruin');
  var pauseButton = document.getElementById('pause'), cleanButton = document.getElementById('clean');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var shapes = Array.prototype.map.call(document.querySelectorAll('.defs path'), function (p) { return new Path2D(p.getAttribute('d')); });

  /* Cells of img/table.webp, two to a row: walking, and about to strike. SHEET pixels to a millimetre. ax, ay is where the feet stand. */
  var SHEET = 2.33;
  var kinds = {
    goblin:    { y: 0,   w: 80,  h: 96,  ax: 48, ay: 92,  pace: 26, health: 1, wide: 13, blood: '#cf1a20', dark: '#8f0e13' },
    kobold:    { y: 96,  w: 62,  h: 71,  ax: 36, ay: 67,  pace: 50, health: 1, wide: 10, blood: '#cf1a20', dark: '#8f0e13' },
    spider:    { y: 167, w: 162, h: 102, ax: 81, ay: 90,  pace: 46, health: 2, wide: 16, blood: '#1f7f96', dark: '#145a6b' },
    hobgoblin: { y: 269, w: 112, h: 131, ax: 58, ay: 127, pace: 30, health: 2, wide: 13, blood: '#b3151b', dark: '#7c0b10' },
    cultist:   { y: 400, w: 83,  h: 142, ax: 32, ay: 138, pace: 26, health: 1, wide: 11, blood: '#b3151b', dark: '#7c0b10' },
    bandit:    { y: 542, w: 88,  h: 155, ax: 32, ay: 151, pace: 40, health: 2, wide: 11, blood: '#b3151b', dark: '#7c0b10' },
    bugbear:   { y: 697, w: 150, h: 189, ax: 78, ay: 185, pace: 24, health: 6, wide: 18, blood: '#9c1116', dark: '#690a0e' }
  };
  var suit = { y: 887, w: 155, h: 264, ax: 68, ay: 256, mm: 4.8 };        // drawn larger than the rest
  var parade = ['goblin', 'cultist', 'goblin', 'kobold', 'hobgoblin', 'bandit', 'goblin', 'spider', 'kobold', 'bugbear', 'cultist'];

  var art = new Image(), ready = false;
  var W = 0, H = 0, dpr = 1, left = 0, top = 0, bottom = 0, mm = 1.6;      // the field, and how many pixels a millimetre is
  var horde = [], shots = [], drops = [], stains = [], you = { x: 0, y: 0, aim: 0, hurt: 0 };
  var toCome = 0, group = 0, groupIn = 0, fireIn = 0, aimAt = null, aimFor = 0, clearFor = 0, paused = false, seen = true, last = 0;
  var map = null;                                                         // the parchment: how long it has been out, and what is drawn on it
  var COLS = 60, ROWS = 36, grid = new Uint8Array(COLS * ROWS), covered = 0;
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function depth(y) { return 0.8 + 0.35 * Math.max(0, Math.min(1, (y - top) / (H - top))); }

  function measure() {
    var box = canvas.getBoundingClientRect(), s = sign.getBoundingClientRect();
    var beside = getComputedStyle(sign).position === 'absolute';
    var w = W, h = H;
    W = box.width; H = box.height; dpr = Math.min(2, window.devicePixelRatio || 1);
    left = beside ? s.right - box.left + 24 : 0;
    top = beside ? 0 : s.bottom - box.top + 4;
    bottom = document.querySelector('.mop').getBoundingClientRect().top - box.top - 10;
    mm = Math.max(1.05, Math.min(1.75, (W - left) / 430));
    canvas.width = mess.width = Math.round(W * dpr); canvas.height = mess.height = Math.round(H * dpr);
    if (w) { horde.forEach(function (m) { m.x *= W / w; m.y *= H / h; }); you.x *= W / w; you.y *= H / h; }
    else { you.x = (left + W) / 2; you.y = (top + bottom) / 2 + 20; }
    stay();
    stains.forEach(paint);
  }
  function stay() {
    you.x = Math.max(left + 60, Math.min(W - 60, you.x)); you.y = Math.max(top + 80, Math.min(bottom - 10, you.y));
  }

  /* One splash: a darker lip under it, the shape, and a streak the way the shot was going. */
  function paint(s) {
    var x = s.u * W, y = s.v * H, r = s.size * mm;
    for (var pass = 0; pass < 2; pass++) {
      wet.setTransform(dpr, 0, 0, dpr, 0, 0);
      wet.fillStyle = pass ? s.kind.blood : s.kind.dark;
      wet.translate(x, y + (pass ? 0 : 1.4)); wet.scale(1, 0.82); wet.rotate(s.turn);
      wet.save(); wet.scale(r, r); wet.fill(shapes[s.shape]); wet.restore();
      wet.beginPath(); wet.moveTo(0, -r * 0.14); wet.quadraticCurveTo(r * 1.4, -r * 0.09, r * s.streak, 0); wet.quadraticCurveTo(r * 1.4, r * 0.09, 0, r * 0.14); wet.fill();
    }
  }

  function spill(x, y, kind, turn) {
    var s = { u: x / W, v: y / H, kind: kind, turn: turn, shape: Math.floor(rnd() * shapes.length), size: kind.wide * (1.15 + rnd() * 0.7), streak: 1.4 + rnd() * 1.2 };
    stains.push(s); if (stains.length > 500) stains.shift();
    paint(s);
    /* The percentage comes from a small grid, as it does in the game. */
    var r = s.size * mm * 0.55, fw = (W - left) / COLS, fh = (H - top) / ROWS;
    for (var j = Math.floor((y - r - top) / fh); j <= (y + r - top) / fh; j++)
      for (var i = Math.floor((x - r - left) / fw); i <= (x + r - left) / fw; i++)
        if (i >= 0 && j >= 0 && i < COLS && j < ROWS && !grid[j * COLS + i]) { grid[j * COLS + i] = 1; covered++; }
    for (var d = 0; d < 5; d++) drops.push({ x: x, y: y - 12 * mm, vx: Math.cos(turn) * 80 + (rnd() - 0.5) * 170, vy: Math.sin(turn) * 60 + (rnd() - 0.5) * 110, z: 0, vz: 60 + rnd() * 120, kind: kind, r: 1.2 + rnd() * 2 });
  }

  function newRoom() { toCome = Math.max(26, Math.min(84, Math.round((W - left) * (bottom - top) / 5500))); groupIn = 0.4; clearFor = 0; }

  /* A rank of one kind, over one edge of the table. Every edge gets its turn. */
  function arrive() {
    var k = kinds[parade[group % parade.length]], edge = [0, 1, 2, 3, 1, 0, 3, 2][group % 8], gap = k.wide * mm * 2.9;
    var n = Math.min(toCome, k.health > 3 ? 2 : k.pace > 40 ? 7 : 5), along = edge % 2 ? H - top : W - left, mid = along * (0.3 + rnd() * 0.4);
    for (var i = 0; i < n; i++) {
      var a = Math.max(20, Math.min(along - 20, mid + (i - (n - 1) / 2) * gap)), back = rnd() * 26;
      horde.push({ kind: k, health: k.health, step: rnd() * 6, lit: 0, vx: 0, vy: 0, face: 1,
        x: edge === 1 ? W + 24 + back : edge === 3 ? left - 24 - back : left + a, y: edge === 0 ? top - 6 - back : edge === 2 ? H + 40 + back : top + a });
    }
    toCome -= n; group++; groupIn = 0.8;
  }

  function hit(m, turn) {
    if (--m.health > 0) { m.lit = 0.07; m.vx += Math.cos(turn) * 60; m.vy += Math.sin(turn) * 60; return; }
    m.dead = true; spill(m.x, m.y, m.kind, turn);
  }

  /* The map: rolls out left to right over everything, a red line goes to the next room, and it rolls up again off a clean table. */
  var OUT = 0.8, HOLD = 1.7;
  function rollOut() {
    if (map) return;
    var rows = 3, cols = 6, at = [], blots = [];
    for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) at.push({ u: (c + 0.5 + (rnd() - 0.5) * 0.3) / cols, v: (r + 0.6 + (rnd() - 0.5) * 0.3) / (rows + 0.2), mark: Math.floor(rnd() * 3) });
    for (var b = 0; b < 4; b++) blots.push({ u: 0.1 + rnd() * 0.8, v: 0.15 + rnd() * 0.7, shape: Math.floor(rnd() * shapes.length), size: 16 + rnd() * 16, turn: rnd() * 6 });
    map = { t: 0, at: at, rows: rows, cols: cols, blots: blots, from: 3 + Math.floor(rnd() * 3), step: Math.floor(rnd() * 2) };
  }
  function wipe() { stains = []; drops = []; shots = []; horde = []; grid.fill(0); covered = 0; wet.setTransform(1, 0, 0, 1, 0, 0); wet.clearRect(0, 0, mess.width, mess.height); }
  function edgeOfMap() { var t = map.t; return t < OUT ? ease(t / OUT) : t < OUT + HOLD ? 1 : 1 - ease((t - OUT - HOLD) / OUT); }
  function ease(p) { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }

  function tick(dt) {
    if (map) {
      var was = map.t; map.t += dt;
      if (was < OUT && map.t >= OUT) wipe();
      if (map.t >= OUT * 2 + HOLD) { map = null; newRoom(); }
      return;
    }
    if (toCome > 0) { if ((groupIn -= dt) <= 0) arrive(); }
    else if (!horde.length && (clearFor += dt) > 1.1) { rollOut(); return; }

    var px = 0, py = 0, bitten = false;
    horde.forEach(function (m, i) {
      var dx = you.x - m.x, dy = you.y - m.y, d = Math.hypot(dx, dy) || 1, v = m.kind.pace * mm * 0.62, reach = (m.kind.wide + 8) * mm;
      var sx = dx / d * v, sy = dy / d * v;
      for (var j = 0; j < horde.length; j++) {
        if (j === i) continue;
        var o = horde[j], ex = m.x - o.x, ey = (m.y - o.y) * 1.3, e = Math.hypot(ex, ey) || 1, room = (m.kind.wide + o.kind.wide) * mm;
        if (e < room) { sx += ex / e * (room - e) * 5; sy += ey / e * (room - e) * 5; }
      }
      m.x += (sx + m.vx) * dt; m.y += (sy + m.vy) * dt; m.vx *= Math.exp(-6 * dt); m.vy *= Math.exp(-6 * dt);
      m.step += dt * (m.kind.pace > 40 ? 15 : 9); m.lit = Math.max(0, m.lit - dt); m.near = d < reach * 2.1;
      if (Math.abs(dx) > 6) m.face = dx < 0 ? 1 : -1;
      if (d < 130 * mm) { px -= dx / d / d; py -= dy / d / d; }
      if (d < reach) bitten = true;
    });
    you.hurt = Math.max(0, you.hurt - dt);
    /* A bite throws everything near you back, as it does in the game. */
    if (bitten && !you.hurt) { you.hurt = 0.6; horde.forEach(function (m) { var dx = m.x - you.x, dy = m.y - you.y, d = Math.hypot(dx, dy) || 1; if (d < 90 * mm) { m.vx += dx / d * 520; m.vy += dy / d * 520; } }); }

    /* Aim: where you point, or else at whoever is nearest. */
    var target = null, chest = 13 * mm;
    if (aimAt && (aimFor -= dt) > 0) target = aimAt;
    else horde.forEach(function (m) {
      if (m.x < left + 50 || m.x > W - 50 || m.y < top + 60 || m.y > H - 20) return;      // let them get well onto the table
      var d = Math.hypot(m.x - you.x, m.y - you.y); if (!target || d < target.d) target = { x: m.x, y: m.y - m.kind.wide * mm * 0.8, d: d };
    });
    you.x += ((left + W) / 2 - you.x) * 0.25 * dt; you.y += ((top + bottom) / 2 + 20 - you.y) * 0.25 * dt;
    var p = Math.hypot(px, py); if (p > 0.004) { you.x -= px / p * 34 * dt; you.y -= py / p * 34 * dt; }
    stay();
    if (target) {
      var want = Math.atan2(target.y - (you.y - chest), target.x - you.x), turn = Math.atan2(Math.sin(want - you.aim), Math.cos(want - you.aim));
      you.aim += Math.max(-11 * dt, Math.min(11 * dt, turn));
      if ((fireIn -= dt) <= 0 && Math.abs(turn) < 0.5) { fireIn = 0.12; var a = you.aim + (rnd() - 0.5) * 0.14; shots.push({ x: you.x + Math.cos(a) * 15 * mm, y: you.y - chest + Math.sin(a) * 9 * mm, vx: Math.cos(a) * 780, vy: Math.sin(a) * 780 }); }
    }
    for (var part = 0; part < 2; part++) shots.forEach(function (s) {
      if (s.gone) return;
      s.x += s.vx * dt / 2; s.y += s.vy * dt / 2;
      if (s.y < top - 30 || s.x < left - 60 || s.x > W + 30 || s.y > H + 20) { s.gone = true; return; }
      for (var i = 0; i < horde.length; i++) {
        var m = horde[i], r = m.kind.wide * mm * depth(m.y);
        if (!m.dead && Math.abs(s.x - m.x) < r && Math.abs(s.y - (m.y - r)) < r * 1.2) { s.gone = true; hit(m, Math.atan2(s.vy, s.vx)); return; }
      }
    });
    drops.forEach(function (d) { d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 620 * dt; });
    drops = drops.filter(function (d) {
      if (d.z > -12 * mm) return true;
      wet.setTransform(dpr, 0, 0, dpr, 0, 0); wet.fillStyle = d.kind.blood; wet.beginPath(); wet.ellipse(d.x, d.y + 12 * mm, d.r * 1.5, d.r, 0, 0, 7); wet.fill();
      return false;
    });
    horde = horde.filter(function (m) { return !m.dead; });
    shots = shots.filter(function (s) { return !s.gone; });
  }

  function stamp(c, pose, x, y, k, flip, lean) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(lean || 0); ctx.scale(flip * k, k);
    ctx.drawImage(art, pose * c.w, c.y, c.w, c.h, -c.ax, -c.ay, c.w, c.h);
    ctx.restore();
  }

  function drawMap() {
    var p = edgeOfMap(), e = p * (W + 20), fw = W - left, fh = bottom - top, red = map.t < OUT ? 0 : ease((map.t - OUT - 0.2) / 0.9);
    ctx.save(); ctx.beginPath(); ctx.rect(0, top, e, H - top); ctx.clip();
    ctx.fillStyle = '#dcc894'; ctx.fillRect(0, top, W, H - top);
    ctx.strokeStyle = '#6b4f2a'; ctx.lineWidth = 2; ctx.strokeRect(10, top + 10, W - 20, H - top - 20);
    function X(n) { return left + n.u * fw; } function Y(n) { return top + n.v * fh; }
    map.blots.forEach(function (b, i) {
      ctx.save(); ctx.globalAlpha = 0.85 * ease((map.t - OUT * 0.7 - i * 0.18) / 0.8); ctx.fillStyle = '#7d1014'; ctx.translate(left + b.u * fw, top + b.v * fh); ctx.scale(b.size * mm, b.size * mm * 0.8); ctx.rotate(b.turn); ctx.fill(shapes[b.shape]); ctx.restore();
    });
    ctx.setLineDash([5, 6]); ctx.lineWidth = 1.6; ctx.beginPath();
    for (var c = 0; c < map.cols - 1; c++) for (var r = 0; r < map.rows; r++) for (var q = 0; q < 2; q++) {
      var a = map.at[c * map.rows + r], b = map.at[(c + 1) * map.rows + (r + q) % map.rows];
      ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(b), Y(b));
    }
    ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    map.at.forEach(function (n) {
      var x = X(n), y = Y(n);
      ctx.fillStyle = '#dcc894'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill(); ctx.beginPath();
      if (n.mark === 0) for (var i = -1; i < 2; i++) { ctx.moveTo(x + i * 6 + 3, y - 8); ctx.lineTo(x + i * 6 - 3, y + 8); }                  // claws: a horde
      else if (n.mark === 1) { ctx.moveTo(x - 10, y - 8); ctx.quadraticCurveTo(x - 8, y, x, y); ctx.quadraticCurveTo(x + 8, y, x + 10, y - 8); ctx.moveTo(x - 4, y + 1); ctx.lineTo(x, y + 9); ctx.lineTo(x + 4, y + 1); }   // horns: something big
      else { ctx.moveTo(x - 5, y - 5); ctx.quadraticCurveTo(x, y - 12, x + 5, y - 5); ctx.quadraticCurveTo(x + 5, y, x, y + 2); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 8.5); }                                       // a question mark
      ctx.stroke();
    });
    var from = map.at[map.from], to = map.at[(Math.floor(map.from / map.rows) + 1) * map.rows + (map.from + map.step) % map.rows];
    if (red > 0) {
      ctx.strokeStyle = '#b3121a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(from), Y(from)); ctx.lineTo(X(from) + (X(to) - X(from)) * red, Y(from) + (Y(to) - Y(from)) * red); ctx.stroke();
      if (red === 1) { ctx.beginPath(); ctx.ellipse(X(to), Y(to), 21, 18, 0, 0, 7); ctx.stroke(); }
    }
    ctx.restore();
    /* the roll itself */
    if (p > 0 && p < 1) {
      var g = ctx.createLinearGradient(e - 14, 0, e + 14, 0); g.addColorStop(0, '#a98f58'); g.addColorStop(0.4, '#ecdcae'); g.addColorStop(1, '#8a7142');
      ctx.fillStyle = 'rgb(20 18 16 / .25)'; ctx.fillRect(e + 12, top, 8, H - top); ctx.fillStyle = g; ctx.fillRect(e - 14, top, 28, H - top);
    }
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(mess, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#141210';
    horde.forEach(function (m) { var r = m.kind.wide * mm * depth(m.y); ctx.beginPath(); ctx.ellipse(m.x, m.y, r, r * 0.5, 0, 0, 7); ctx.fill(); });
    ctx.beginPath(); ctx.ellipse(you.x, you.y, 14 * mm, 7 * mm, 0, 0, 7); ctx.fill();
    if (you.hurt > 0.3) { ctx.strokeStyle = 'rgb(20 18 16 / ' + (you.hurt - 0.3) * 1.6 + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(you.x, you.y, (0.6 - you.hurt) * 300 * mm, (0.6 - you.hurt) * 170 * mm, 0, 0, 7); ctx.stroke(); }
    var all = horde.concat([you]).sort(function (a, b) { return a.y - b.y; });
    all.forEach(function (m) {
      if (m === you) { var s = Math.cos(you.aim) < 0 ? -1 : 1; stamp(suit, 0, you.x, you.y, mm / suit.mm * depth(you.y), s, 0); return; }
      if (m.lit) ctx.filter = 'brightness(1.7)';
      stamp(m.kind, m.near ? 1 : 0, m.x, m.y - Math.abs(Math.sin(m.step)) * 2.4 * mm, mm / SHEET * depth(m.y), m.face, Math.sin(m.step) * 0.08);
      if (m.lit) ctx.filter = 'none';
    });
    drops.forEach(function (d) { ctx.fillStyle = d.kind.blood; ctx.beginPath(); ctx.arc(d.x, d.y - d.z, d.r, 0, 7); ctx.fill(); });
    ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#f0a000';
    ctx.beginPath(); shots.forEach(function (s) { ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.02, s.y - s.vy * 0.02); }); ctx.stroke();
    if (map) drawMap();
    ruin.textContent = Math.round(100 * covered / grid.length) + '% of this table is ruined';
  }

  var next = 0;                                                           // the frame that is due, so that there is never more than one
  function frame(now) {
    next = 0;
    if (paused || !seen || document.hidden || !ready) { last = 0; return; }
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    tick(dt); draw(); next = requestAnimationFrame(frame);
  }
  function wake() { if (next || !ready || paused || !seen || document.hidden) return; last = 0; next = requestAnimationFrame(frame); }

  function setPaused(to) { if (paused === to) return; paused = to; pauseButton.textContent = paused ? 'Play' : 'Pause'; if (!paused) wake(); }
  pauseButton.addEventListener('click', function () { setPaused(!paused); });
  cleanButton.addEventListener('click', function () {
    if (!ready) return;
    if (paused) { map = null; wipe(); newRoom(); draw(); } else rollOut();
  });

  function point(e) { var b = canvas.getBoundingClientRect(); aimAt = { x: e.clientX - b.left, y: e.clientY - b.top }; aimFor = 1.4; }
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', function (e) {
    point(e);
    if (!paused || map) return;
    /* Standing still, a click pops whoever is under it. */
    horde.forEach(function (m) { if (Math.hypot(m.x - aimAt.x, m.y - m.kind.wide * mm - aimAt.y) < 34) { m.health = 1; hit(m, -Math.PI / 2 + (rnd() - 0.5) * 2); } });
    horde = horde.filter(function (m) { return !m.dead; }); drops = []; draw();
  });

  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  var resizing = 0;
  new ResizeObserver(function () { clearTimeout(resizing); resizing = setTimeout(function () { if (!ready) return; measure(); draw(); }, 80); }).observe(canvas);

  art.onload = function () {
    measure(); newRoom(); ready = true;
    for (var t = 0; t < 60 * 6; t++) tick(1 / 60);           // open on a room that has already started
    draw();
    if (still) setPaused(true); else wake();
  };
  art.src = 'img/table.webp';
})();
