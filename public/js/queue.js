/* Five messages wait in line behind the pointer, on Syncro's page only. Every few seconds one of them drops by itself and is
   sent again, which is what the page is about: every message arrives at least once. A click delivers the first in line. */
(() => {
  const SIZE = 6, GAP = 11, INK = '#ecdfd3', STALK = '#c6cd98', ROSE = '#e0a096', DARK = '#1d151be6';
  const page = document.querySelector('main[data-page=syncro]'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return; // nothing to follow on a touch screen
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;

  let cv, c, W = 0, H = 0, raf = 0, last = 0, next = 1.6, show = 0;
  const mouse = { x: 0, y: 0, moved: -1e9, speed: 0, busy: false }, trail = [];
  const all = Array.from({ length: 5 }, () => ({ x: 0, y: 0, turn: 0, is: 'waiting', t: 0, said: 0 })); let line = [...all];

  const fit = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.scale(d, d); };
  function open() {
    if (!cv) { cv = Object.assign(document.createElement('canvas'), { id: 'queue' }); cv.setAttribute('aria-hidden', 'true'); c = cv.getContext('2d'); document.body.append(cv); fit(); addEventListener('resize', fit); }
    if (!raf) { last = 0; raf = requestAnimationFrame(draw); }
  }

  // The place a certain distance back along the way the pointer came
  const behind = far => {
    let { x, y } = mouse;
    for (const p of trail) {
      const d = Math.hypot(p.x - x, p.y - y); if (d >= far) return { x: mix(x, p.x, far / d), y: mix(y, p.y, far / d) };
      far -= d; ({ x, y } = p);
    }
    return { x: x - far, y };
  };
  const square = (m, fill, scale = 1, alpha = 1) => {
    c.save(); c.globalAlpha = alpha * show; c.translate(m.x, m.y); c.rotate(m.turn); c.scale(scale, scale);
    c.fillStyle = DARK; c.fillRect(-SIZE / 2 - 1, -SIZE / 2 - 1, SIZE + 2, SIZE + 2);
    c.fillStyle = fill; c.fillRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE); c.restore();
  };
  const word = (text, m, fill, alpha) => {
    c.save(); c.globalAlpha = clamp(alpha) * show; c.font = '450 13px "Montagu Slab"'; const w = c.measureText(text).width + 12, x = Math.min(m.x + 8, W - w - 4);
    c.fillStyle = DARK; c.beginPath(); c.roundRect(x, m.y - 10, w, 20, 3); c.fill(); c.fillStyle = fill; c.fillText(text, x + 6, m.y + 4.5); c.restore();
  };
  const rejoin = (m, said) => { Object.assign(m, { is: 'waiting', t: 0, said }); line.push(m); };

  const MOVES = {
    waiting(m, dt) { square(m, line[0] === m || m.said > 0 ? STALK : INK); if (m.said > 0) { word('sent again', m, STALK, m.said * 2); m.said -= dt; } },
    dropped(m, dt) {
      m.vy += 900 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.turn += m.spin * dt;
      if (m.y > m.floor) { m.y = m.floor; m.vy *= -.32; m.vx *= .5; m.spin *= .3; }
      square(m, ROSE); word('dropped', m, ROSE, Math.min((m.t - .3) * 5, (1.7 - m.t) * 5));
      if (m.t > 1.7) Object.assign(m, { is: 'returning', t: 0, from: { ...m } });
    },
    returning(m) {
      const e = clamp(m.t / .6), s = e * e * (3 - 2 * e), end = line.at(-1) || mouse;
      m.x = mix(m.from.x, end.x, s); m.y = mix(m.from.y, end.y, s) - Math.sin(e * Math.PI) * 26; m.turn = m.from.turn * (1 - s);
      square(m, STALK); if (e === 1) rejoin(m, 1.5);
    },
    delivered(m) {
      const e = clamp(m.t / .2), s = 1 - (1 - e) ** 3; m.x = mix(m.from.x, m.to.x, s); m.y = mix(m.from.y, m.to.y - scrollY, s); m.turn = 0;
      square(m, STALK, e === 1 ? 1 + 1.1 * Math.exp(-(m.t - .2) * 9) : 1, 1 - clamp((m.t - .45) / .3));
      if (m.t > .8) { const end = line.at(-1) || mouse; m.x = end.x; m.y = end.y + 16; rejoin(m, 0); }
    },
  };

  function draw(now) {
    const dt = Math.min(.04, last ? (now - last) / 1000 : .016), idle = performance.now() - mouse.moved, rest = idle > 420; last = now;
    c.clearRect(0, 0, W, H); mouse.speed *= Math.exp(-dt * 6);
    // Out of the way over a film and Syncro's door, and after a few seconds without a movement
    const wanted = !page.hidden && !calm.matches && !mouse.busy && idle < 4000 && !document.querySelector('dialog[open]');
    show += (wanted - show) * (1 - Math.exp(-dt * 7));
    if (page.hidden || !wanted && show < .02) { show = 0; raf = 0; return; } raf = requestAnimationFrame(draw);

    if (wanted && idle < 200 && mouse.speed > 60) next -= dt;
    if (next <= 0 && line.length === all.length) {
      const [m] = line.splice(2, 1); next = 6 + Math.random() * 3;
      Object.assign(m, { is: 'dropped', t: 0, said: 0, vx: (Math.random() - .5) * 90, vy: -110, floor: Math.min(H - 12, m.y + 74), spin: (Math.random() - .5) * 14 });
    }
    line.forEach((m, i) => {
      const to = rest ? { x: mouse.x + 15 + i * (SIZE + 4), y: mouse.y + 21 } : behind(20 + i * GAP), k = 1 - Math.exp(-dt * (rest ? 10 : 22)), { x, y } = m;
      m.x += (to.x - x) * k; m.y += (to.y - y) * k;
      // A square looks the same every quarter turn, so it only ever turns by the shortest way
      const lean = Math.hypot(m.x - x, m.y - y) / dt > 60 ? Math.atan2(m.y - y, m.x - x) : 0, by = (lean - m.turn) * 4;
      m.turn += Math.atan2(Math.sin(by), Math.cos(by)) / 4 * (1 - Math.exp(-dt * 12));
    });
    for (const m of all) { m.t += dt; MOVES[m.is](m, dt); }
  }

  addEventListener('pointermove', e => {
    if (page.hidden || calm.matches || e.pointerType !== 'mouse') return;
    const now = performance.now(), far = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y), back = !raf && show === 0;
    mouse.speed = mix(mouse.speed, far / Math.max(4, now - mouse.moved) * 1000, .4); mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = now;
    mouse.busy = !!e.target.closest?.('.win,#lane');
    if (back) { trail.length = 0; line = [...all]; all.forEach((m, i) => Object.assign(m, { x: mouse.x - 14 - i * GAP, y: mouse.y + 14, is: 'waiting', t: 0, said: 0 })); }
    if (!trail[0] || Math.hypot(trail[0].x - mouse.x, trail[0].y - mouse.y) > 3) { trail.unshift({ x: mouse.x, y: mouse.y }); trail.length = Math.min(trail.length, 90); }
    if (!mouse.busy) open();
  }, { passive: true });
  addEventListener('pointerdown', e => {
    if (!raf || mouse.busy || !line.length) return;
    const m = line.shift(); Object.assign(m, { is: 'delivered', t: 0, from: { ...m }, to: { x: e.clientX, y: e.clientY + scrollY } });
  }, { passive: true });
})();
