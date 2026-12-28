/* The dot of the i, and the puppy that looks after it. There is only one dot, and it does one thing at a time: it rests in its
   place, hops along the letters after the pointer, or is the puppy's ball. It falls off once by itself, so everybody finds out.
   Both are decoration: they're hidden from screen readers, never take a click, and stay still for people who want less motion. */
(() => {
  const hero = document.getElementById('home'), strip = document.getElementById('strip'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const HOME = 4; // the i of Pratik
  const FUR = [201, 143, 88], SHADE = [156, 106, 63], CREAM = [240, 220, 192], NIGHT = '#2a1a18', STALK = '#c6cd98', PAPER = '#2a1f27';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, { cos, sin, abs, sign, hypot, exp, PI } = Math;
  const rgb = (a, b = a, t = 0) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t)))})`, soft = (rate, dt) => 1 - exp(-rate * dt);

  // ---- Where things can stand. Everything is measured from the page, because the letters change their weight

  // The outline of a letter, drawn at 200px: how high its ink reaches in each column, and its dot. In ems
  const shapes = new Map(); let pad;
  function shape(letter, weight) {
    const key = letter + Math.round(weight / 6), old = shapes.get(key); if (old) return old;
    const W = 260, H = 270, BASE = 200, LEFT = 10;
    pad ??= Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
    pad.clearRect(0, 0, W, H); pad.font = `${weight} 200px "Montagu Slab"`; pad.fillText(letter, LEFT, BASE);
    const px = pad.getImageData(0, 0, W, H).data, ink = (x, y) => px[(y * W + x) * 4 + 3] > 120, m = pad.measureText(letter);
    const rows = Array.from({ length: BASE }, (_, y) => { let a = -1, b = -1; for (let x = 0; x < W; x++) if (ink(x, y)) { if (a < 0) a = x; b = x; } return a < 0 ? null : [a, b]; });
    let dot = null, from = 0;
    if (letter === 'i') {
      const top = rows.findIndex(Boolean); from = top; while (rows[from]) from++;
      const [a, b] = rows[(top + from) >> 1]; dot = { x: ((a + b + 1) / 2 - LEFT) / 200, y: (BASE - (top + from) / 2) / 200, r: Math.max(b - a + 1, from - top) / 400 };
    }
    const tops = Array.from({ length: W }, (_, x) => { for (let y = from; y < BASE; y++) if (ink(x, y)) return (BASE - y) / 200; return 0; });
    const s = { dot, tops, left: LEFT, up: m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) }; shapes.set(key, s); return s;
  }
  let em = 200, shrunk = 1, lines = []; // shrunk: the name gets a little smaller while heavy weeks pass through it
  const place = (e, box = hero.getBoundingClientRect()) => {
    const r = e.getBoundingClientRect(), weight = +e.style.fontWeight || 400, s = shape(e.textContent, weight), size = em * shrunk;
    return { e, s, size, weight, x: r.left - box.left, end: r.right - box.left, base: r.top - box.top + s.up * r.height };
  };
    const measure = () => { const box = hero.getBoundingClientRect(), name = Name.letters[0].closest('h1'); shrunk = name.getBoundingClientRect().width / (name.offsetWidth || 1); lines = Name.lines.map(l => l.map(e => place(e, box))); };
  const topOf = (line, x) => {
    const row = lines[line], l = row.find(l => x < l.end) || row.at(-1), at = Math.round((x - l.x) / l.size * 200 + l.s.left);
    return { l, y: l.base - Math.max(0, ...l.s.tops.slice(clamp(at - 4, 0, 250), clamp(at + 5, 5, 260))) * l.size };
  };
  const homeOf = () => { const l = place(Name.letters[HOME]), d = l.s.dot; return { x: l.x + d.x * l.size, y: l.base - d.y * l.size, r: d.r * l.size }; };
  // The puppy's line: just above the words and the strip where they share a row, and along the frame where the strip has its own
  const floorOf = () => {
    const box = hero.getBoundingClientRect(), s = strip.getBoundingClientRect(), y = s.top - box.top;
    return s.left - box.left > hero.clientWidth * .3 ? y + 6 : y + 3;
  };
  // A thin letter gives a little under the dot, a heavy one doesn't. Under 3px, so it never counts as a layout shift
  const dip = l => l.e.animate([{ top: 0 }, { top: `${mix(2.8, .3, clamp((l.weight - 100) / 600))}px`, offset: .3 }, { top: 0 }], { duration: 260, easing: 'ease-out' });

  // ---- The puppy. A skeleton with a little depth: u runs from the tail to the nose, w from the far side to the near side.
  // Turning goes through the front view, so nothing is ever mirrored. A pose is a list of numbers, and it glides from one to the next

  //           hip       shoulder  head: u v tilt   feet     eye tail
  const POSES = {
    stand: [54, 97, 124, 93, 156, 50, 0, 124, 52, 1, 0],
    run: [52, 95, 124, 92, 162, 58, .05, 124, 52, 1, .25],
    sit: [66, 122, 119, 80, 142, 38, -.04, 124, 90, 1, -.5],
    sleep: [54, 129, 122, 131, 158, 121, .16, 164, 86, 0, -1.2],
    wake: [54, 129, 122, 126, 152, 86, 0, 160, 86, 1, -.9],
    dip: [52, 90, 120, 106, 158, 104, .45, 128, 50, 1, .3],
    toss: [56, 100, 124, 88, 154, 36, -.6, 124, 54, 1, .2],
  };
  const TRUNK = 'M-55 0C-57 -22 -29 -26 1 -23C23 -22 37 -34 53 -28C69 -18 63 14 47 22C23 32 7 18 -15 24C-39 29 -54 20 -55 0Z';
  const BELLY = 'M10 22C24 25 40 23 50 13C57 3 60 -8 56 -13C50 5 29 14 10 22Z', EAR = 'M10 8C-2 12 -14 6 -18 -4C-24 -20 -18 -32 -8 -28C4 -24 10 -12 10 8Z';
  const trunk = new Path2D(TRUNK), belly = new Path2D(BELLY), flap = new Path2D(EAR);

  const pup = { is: 'sleep', t: 0, x: 0, v: 0, pose: [...POSES.sleep], face: 1, side: 1, other: 0, head: { a: 0, v: 0 }, body: { a: 0, v: 0 }, step: 0, wag: 0, breath: 0, flop: 0, look: 0 };
  const dot = { is: 'home', t: 0, x: 0, y: 0, vx: 0, vy: 0, r: 8, line: 0, wait: .8, squash: 0, bounce: 0, awake: 0, glow: 0, out: 0, lookX: 0, lookY: 0, hop: null };
  const act = is => { pup.is = is; pup.t = 0; };
  let cv, c, W = 0, H = 0, raf = 0, last = 0, frame = 0, seen = false, ready = false, first = 1.5;
  const mouse = { x: 0, y: 0, moved: -1e9, here: false };

  function drawPuppy(k, floor) {
    const [hipU, hipV, shU, shV, headU, headV, tilt, front, back, eye, tail] = pup.pose;
    const C = cos(pup.body.a), D = sin(pup.body.a), Ch = cos(pup.head.a), Dh = sin(pup.head.a);
    const run = clamp(abs(pup.v) / (k * 420)), stride = run > .04 ? mix(10, 31, run) : 0, shuffle = clamp(abs(pup.body.v) / 9) * 9;
    const bob = sin(pup.step * 2) * 2.5 * run - shuffle * .25, fold = clamp((hipV - 104) / 18), flat = (u, w = 0) => (u - 90) * C - w * D;
    const ellipse = (x, y, rx, ry, fill, a = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); };

    c.save(); c.translate(pup.x, floor); c.scale(k, k); c.translate(0, -150); c.lineCap = c.lineJoin = 'round';
    const lean = Math.atan2(shV - hipV, shU - hipU) + .057 + sin(pup.step + .6) * .09 * run, midU = (hipU + shU) / 2, midV = (hipV + shV) / 2 + bob;
    const at = (a, b) => [midU + cos(lean) * a - sin(lean) * b, midV + sin(lean) * a + cos(lean) * b], hip = at(-36, 4), shoulder = at(35, 6);
    ellipse(0, 151, mix(32, 60, abs(C)), 5, '#0003');

    // A leg is bent in the side view, two bones between a joint and a foot, and then turned with the body. Far legs are darker
    const leg = (joint, foot, beat, w, hind, i) => {
      const a = pup.step + beat, lift = Math.max(0, sin(a)) * 20 * run + Math.max(0, sin(pup.body.a * 3 + i * 1.6)) * shuffle;
      const footU = foot - cos(a) * stride, footV = 148 - lift, du = footU - joint[0], dv = footV - joint[1], q = hypot(du, dv) || 1;
      const bone = hind ? (fold > .4 ? 19 : 30) : 28, d = Math.min(2 * bone - .1, q), h = Math.sqrt(bone * bone - d * d / 4) * (hind && fold <= .4 ? 1 : -1);
      const near = clamp(w * C / 20 + .5 + D * .35), shift = -w * C * .45, X = u => flat(u, w) + shift;
      const line = (width, ink, ...points) => { c.lineWidth = width; c.strokeStyle = ink; c.beginPath(); points.forEach(([u, v]) => c.lineTo(X(u), v)); c.stroke(); };
      return {
        depth: (joint[0] - 90) * D * .6 + w * C,
        draw() {
          line(13.5, rgb(SHADE, FUR, near), joint, [joint[0] + du / q * d / 2 - dv / q * h, joint[1] + dv / q * d / 2 + du / q * h], [joint[0] + du / q * d, joint[1] + dv / q * d]);
          line(12, rgb(SHADE, CREAM, near), [footU, footV - 5], [footU + 4, footV - 1]);
        },
      };
    };
    const legs = [leg(shoulder, front, 3.1, 10, false, 0), leg(shoulder, front, 2.6, -10, false, 1), leg(hip, back, 0, 10, true, 2), leg(hip, back, .5, -10, true, 3)]
      .sort((a, b) => a.depth - b.depth);

    const root = at(-50, -12), fur = rgb(FUR), dark = rgb(SHADE), cream = rgb(CREAM);
    c.save(); c.translate(flat(root[0]), root[1]); c.scale(C, 1); c.rotate(tail * .8 + sin(pup.wag) * (eye > .5 ? .34 : 0)); c.strokeStyle = fur; c.lineWidth = 12;
    c.beginPath(); c.moveTo(4, 4); c.bezierCurveTo(-20, -2, -28, -34, -8, -42); c.bezierCurveTo(6, -47, 12, -33, 1, -29); c.stroke(); c.restore();

    // The body: a flat side view that gets narrower in the turn, over two round ends that don't
    legs.filter(l => l.depth < 0).forEach(l => l.draw()); const puff = 1 + sin(pup.breath) * .025;
    ellipse(flat(hip[0]), hip[1] - 4, 21, 21 * puff, fur); ellipse(flat(shoulder[0]), shoulder[1] - 4, 22, 22 * puff, fur);
    c.save(); c.scale(C, 1); c.translate(midU - 90, midV); c.rotate(lean); c.scale(1, puff); c.fill(trunk); c.fillStyle = cream; c.fill(belly); c.restore();
    if (fold > .05) {
      c.globalAlpha = fold; ellipse(flat(hip[0] + 4), hip[1] + 4, 24, 21, fur);
      c.globalAlpha = fold * abs(C); c.save(); c.scale(C, 1); c.strokeStyle = dark; c.lineWidth = 2.5; c.beginPath(); c.arc(hip[0] - 85, hip[1] + 6, 21, -1.5, .5); c.stroke(); c.restore(); c.globalAlpha = 1;
    }
    legs.filter(l => l.depth >= 0).forEach(l => l.draw());
    if (D > .02) { c.globalAlpha = D; ellipse(flat(shoulder[0]), shoulder[1] - 4, 11, 16, cream); c.globalAlpha = 1; }

    const neck = at(40, -10), neckX = flat(neck[0]), headX = neckX + (headU - neck[0]) * Ch, headY = headV + bob * 1.3;
    c.strokeStyle = fur; c.lineWidth = 32; c.beginPath(); c.moveTo(neckX, neck[1]); c.lineTo(headX - 4 * Ch, headY + 6); c.stroke();
    c.save(); c.translate(mix(neckX, headX, .1), mix(neck[1], headY, .1) + 4 * D); c.rotate(Math.atan2(headY - neck[1], headX - neckX));
    c.strokeStyle = STALK; c.lineWidth = 8; c.beginPath(); c.moveTo(0, -17); c.quadraticCurveTo(-6 * D, 0, 0, 17); c.stroke(); c.restore();

    // The head is a ball, and the face sits on its surface
    c.save(); c.translate(headX, headY); c.rotate((tilt + pup.look * eye) * Ch);
    const ear = (w, alpha) => {
      if (alpha <= 0) return; c.save(); c.globalAlpha = alpha; c.translate(2 * Ch - w * mix(12, 20, Dh), -20);
      c.scale(w * mix(.78, 1, clamp(w * Ch + 1 + Dh)), mix(.86, 1, clamp(w * Ch + 1))); c.rotate(pup.flop); c.fillStyle = dark; c.fill(flap); c.restore();
    };
    ear(1, 1); ear(-1, 1); ellipse(0, 0, 30, 30, fur); ear(1, clamp(Ch * 2.5)); ear(-1, clamp(-Ch * 2.5));
    ellipse(24 * Ch, 13, mix(20, 16, Dh), 13.5, cream, -.12 * Ch);
    c.strokeStyle = NIGHT; c.lineWidth = 2.6;
    for (const w of [1, -1]) {
      c.globalAlpha = clamp((14 * Dh + w * 10 * Ch + 3) / 8); c.beginPath(); c.moveTo(29 * Ch, 19); c.quadraticCurveTo(21 * Ch - w * 6 * Dh, 25, 14 * Ch - w * 11 * Dh, 18); c.stroke();
    }
    c.globalAlpha = 1; ellipse(39 * Ch, 6, 6.5, 5.3, NIGHT);
    for (const w of [1, -1]) {
      const near = clamp((14 * Dh + w * 18 * Ch) / 14), x = 12 * Ch - w * 15 * Dh; if (near < .3) continue; c.globalAlpha = clamp((near - .3) * 4);
      if (eye > .4) { ellipse(x, -6, 5.4 * near, 5.8 * eye, NIGHT); ellipse(x + 2 * near, -8, 1.8 * near, 1.8, '#fff'); }
      else { c.lineWidth = 3; c.beginPath(); c.arc(x, -7, 6 * near, .3, 2.8); c.stroke(); }
    }
    c.globalAlpha = 1; if (dot.is === 'mouth') ellipse(37 * Ch, 19, dot.r / k * .8, dot.r / k * .8, STALK);
    c.restore(); c.restore();
  }

  // ---- What they do

  const loose = () => ['home', 'perch', 'hop'].includes(dot.is);
  function toss(x, floor) {
    const from = dot.is === 'home' ? homeOf() : dot, g = 1500, up = 330, T = (up + Math.sqrt(up * up + 2 * g * Math.max(10, floor - from.y))) / g;
    Object.assign(dot, { is: 'fly', x: from.x, y: from.y, vx: (clamp(x, 40, W - 40) - from.x) / T / 1.16, vy: -up }); first = 0; act('up');
  }

  // Letter by letter towards the pointer, or back home. True while somebody is playing with it
  function hopping(dt, home, now) {
    const ends = lines.map(l => [l[0].x + 6, l.at(-1).end - 6]), [top, low] = lines.map(l => l[0].base);
    const near = !calm.matches && mouse.here && now - mouse.moved < 2400 && first <= 0 && !Name.moving() && ['sit', 'sleep'].includes(pup.is)
      && mouse.y > top - em * .8 && mouse.y < low + 12 && mouse.x < Math.max(ends[0][1], ends[1][1]) + 24;
    const goal = near && mouse.y > top + 4 ? 1 : 0, aim = near ? clamp(mouse.x - (sign(mouse.x - dot.x) || 1) * 34, ...ends[goal]) : home.x;
    if (dot.is === 'home') Object.assign(dot, { x: home.x, y: home.y, line: 0 });
    if (dot.is === 'perch') dot.y = topOf(dot.line, dot.x).y - dot.r;
    dot.wait -= dt;

    if (dot.is !== 'hop' && dot.wait <= 0) {
      const far = abs(aim - dot.x); let to = null;
      if (near ? far > 30 || goal !== dot.line : dot.is === 'perch') {
        const line = far < 260 ? goal : dot.line, last = !near && dot.line === 0 && far < 120;
        to = { last, line, x: last ? home.x : clamp(dot.x + clamp(aim - dot.x, -92, 92), ...ends[line]) };
      }
      if (to) { const d = hypot(to.x - dot.x, to.line === dot.line ? 0 : 120); dot.hop = { ...to, x0: dot.x, y0: dot.y, t: 0, T: .32 + d * .0015, up: 18 + d * .24 }; dot.is = 'hop'; dot.bounce = -5; }
    }
    if (dot.is === 'hop') {
      const h = dot.hop, land = h.last ? home : topOf(h.line, h.x), e = clamp((h.t += dt) / h.T);
      dot.x = mix(h.x0, h.last ? home.x : h.x, e); dot.y = mix(h.y0, h.last ? home.y : land.y - dot.r, e) - 4 * h.up * e * (1 - e);
      if (e === 1) { dot.line = h.line; dot.is = h.last ? 'home' : 'perch'; dot.bounce = 9; dot.wait = h.last ? .7 : .1; if (!h.last) dip(land.l); }
    }
    return near;
  }

  // One entry for everything the puppy can be doing. Each returns its pose, and maybe where it wants to go
  const LIFE = {
    sleep: ({ still, gap }) => { if (!calm.matches && (dot.out > .5 || still < 300 && gap < 130)) act('up'); return { pose: 'sleep', joy: 0 }; },
    up: () => { if (pup.t > .5) act(dot.is === 'fly' ? 'chase' : 'sit'); return { pose: pup.t < .28 ? 'wake' : 'stand', joy: 1 }; },
    chase({ reach, floor }) {
      if (pup.t < .02) pup.side = sign(dot.x - pup.x) || 1; if ((dot.x - pup.x) * pup.side < -reach * .5) pup.side *= -1; // it ran past the ball
      const to = dot.x - pup.side * reach; if (abs(to - pup.x) < 5 && dot.y > floor - dot.r - 3 && cos(pup.head.a) * pup.side > .9) act('grab');
      return { to, speed: 1, joy: .6 };
    },
    grab: () => { if (pup.t > .16) dot.is = 'mouth'; if (pup.t > .34) act('carry'); return { pose: 'dip', joy: .6 }; },
    carry({ reach, home }) {
      if (pup.t < .02) pup.side = sign(home.x - pup.x) || 1;
      const to = home.x - pup.side * reach * .9; if (abs(to - pup.x) < 5 && cos(pup.body.a) * pup.side > .9) act('give');
      return { to, speed: .8, joy: .6 };
    },
    give({ reach, floor, k }) {
      if (pup.t > .3 && dot.is === 'mouth') Object.assign(dot, { is: 'up', t: 0, x0: pup.x + pup.face * reach, y0: floor - 136 * k });
      if (pup.t > .8 && dot.is !== 'up') act('sit'); return { pose: pup.t < .22 ? 'dip' : 'toss', joy: 1 };
    },
    sit({ still, gap }) {
      const out = dot.out > 0;
      if (!out && dot.wait <= 0 && mouse.here && still > 650 && still < 7000 && abs(mouse.x - pup.x) > 90) act('come'); else if (!out && pup.t > 7 && still > 8000) act('sleep');
      return { pose: 'sit', joy: out ? .45 : pup.t < 3 || gap < 90 ? 1 : 0 };
    },
    come({ playing }) {
      const to = clamp(mouse.x - sign(mouse.x - pup.x) * 34, 30, W - 30); if (abs(to - pup.x) < 6 || !mouse.here || playing) act('sit');
      return { to, speed: .45, joy: 0 };
    },
  };

  // A spring without overshoot: it starts and ends softly, and can be sent back halfway
  const ease = (o, to, time, dt) => { const w = 2 / time, e = exp(-w * dt), d = o.a - to, q = (o.v + w * d) * dt; o.v = (o.v - w * q) * e; o.a = to + (d + q) * e; };

  function movePuppy(dt, now, home, floor, k, playing) {
    const reach = 100 * k, still = now - mouse.moved, gap = mouse.here ? hypot(mouse.x - pup.x, mouse.y - floor) : 1e9; pup.t += dt;
    const { pose = 'stand', to = null, speed = 0, joy } = LIFE[pup.is]({ still, gap, reach, floor, home, k, playing });
    const eyes = ['perch', 'hop', 'fly', 'up'].includes(dot.is) ? dot : mouse.here ? mouse : null, dx = eyes ? eyes.x - pup.x : 0, seated = pup.is === 'sit';

    // Which way it faces. While it sits, the target has to be clearly on the other side for a moment, so it never flickers around the middle
    let want = pup.face;
    if (pup.is === 'chase' || pup.is === 'carry') want = to !== null && abs(to - pup.x) > reach * 1.3 ? sign(to - pup.x) : pup.side;
    else if (pup.is === 'come') want = sign(to - pup.x) || want;
    else if (seated && abs(dx) > k * 110) want = sign(dx);
    pup.other = want === pup.face ? 0 : pup.other + dt; if (pup.other > (seated ? .11 : 0)) { pup.face = want; pup.other = 0; }
    // The head turns first and the body follows it
    const goal = pup.face > 0 ? 0 : PI, quick = seated ? 1 : .6, { head, body } = pup; ease(head, goal, .26 * quick, dt);
    ease(body, body.a + clamp(head.a - body.a, -1.5, 1.5) * (seated ? clamp((abs(head.a - body.a) + abs(goal - body.a) * .35) * 1.4) : 1), .16 * quick, dt);

    // It only picks up speed once it has mostly turned, and slows down before it arrives
    const top = k * 1250 * speed, off = to === null ? 0 : to - pup.x, turned = clamp(cos(body.a) * sign(off) + .35, abs(off) < reach * 1.3 ? .35 : 0, 1);
    pup.v += (clamp(off * 7, -top, top) * turned - pup.v) * soft(11, dt); if (to === null && abs(pup.v) < 6) pup.v = 0; pup.x += pup.v * dt;

    const pace = clamp(abs(pup.v) / (k * 420)); pup.step += pup.v * (sign(cos(body.a)) || 1) / k / mix(12, 30, pace) * dt;
    pup.wag += dt * mix(3, 21, joy); pup.breath += dt * (pup.is === 'sleep' ? 2.1 : 4);
    pup.flop += (clamp(-abs(pup.v) / k / 1500, -.6, 0) + sin(pup.step * 2) * .12 * clamp(abs(pup.v) / 90) - clamp(abs(head.v) / 30, 0, .3) - pup.flop) * soft(13, dt);
    pup.look += ((eyes && seated ? clamp(Math.atan2(eyes.y - floor + 28, abs(dx) + 60) * .5, -.42, .15) : 0) - pup.look) * soft(7, dt);
    const next = POSES[abs(pup.v) > k * 130 && pose === 'stand' ? 'run' : pose], q = soft(pup.is === 'sleep' ? 4 : seated ? 9 : 13, dt); pup.pose = pup.pose.map((a, i) => a + (next[i] - a) * q);
  }

  function moveDot(dt, home, floor) {
    if (dot.is === 'fly') {
      dot.vy += 1500 * dt; dot.x += dot.vx * dt; dot.y += dot.vy * dt; const ground = floor - dot.r;
      if (dot.y > ground) { dot.y = ground; dot.vy = dot.vy > 90 ? dot.vy * -.46 : 0; dot.vx *= .66; }
      if (dot.x < 26 || dot.x > W - 26) { dot.x = clamp(dot.x, 26, W - 26); dot.vx *= -.5; }
    } else if (dot.is === 'up') {
      const e = clamp((dot.t += dt) / .72); dot.x = mix(dot.x0, home.x, e); dot.y = mix(dot.y0, home.y, 1 - (1 - e) ** 2);
      if (e === 1) { Object.assign(dot, { is: 'home', wait: 1, bounce: 7, glow: 1 }); dip(place(Name.letters[HOME])); }
    }
  }

  function drawDot(dt, now, home, playing) {
    dot.glow = Math.max(0, dot.glow - dt * 1.4); dot.awake += ((playing || dot.out ? 1 : 0) - dot.awake) * soft(6, dt);
    dot.bounce += (-dot.squash * 420 - dot.bounce * 17) * dt; dot.squash += dot.bounce * dt; const still = dot.is === 'home' && abs(dot.squash) < .02;
    // The letter keeps its own dot, so while ours is away the ground is painted over it
    if (!still) { c.fillStyle = PAPER; c.beginPath(); c.arc(home.x, home.y, home.r + 2, 0, 7); c.fill(); }
    const show = dot.is === 'home' ? Math.max(dot.awake, dot.glow) : 1; if (dot.is === 'mouth' || still && show < .02) return;
    const s = clamp(dot.squash, -.35, .35), { r } = dot, look = v => clamp(v / 90, -1, 1);
    dot.lookX += (look(mouse.x - dot.x) - dot.lookX) * soft(10, dt); dot.lookY += (look(mouse.y - dot.y) - dot.lookY) * soft(10, dt);
    c.save(); c.translate(dot.x, dot.y + s * r); c.scale(1 + s, 1 - s); c.globalAlpha = still ? show : 1; c.fillStyle = STALK; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    if (dot.awake > .05) {
      c.globalAlpha = dot.awake; c.fillStyle = '#241a21'; const blink = sin(now / 610) > .985 ? .15 : 1;
      for (const e of [-.33, .33]) { c.beginPath(); c.ellipse(dot.lookX * r * .32 + e * r, dot.lookY * r * .28, r * .15, r * .2 * blink, 0, 0, 7); c.fill(); }
    }
    c.restore();
  }

  // ---- The clock. It stops when the first screen is out of sight, and when the puppy has been asleep for a while

  const start = () => { if (ready && seen && !raf) { last = 0; raf = requestAnimationFrame(tick); } };
  function tick(t) {
    raf = 0; if (!seen || !W) return;
    const asleep = pup.is === 'sleep' && dot.is === 'home' && !dot.glow && dot.awake < .02 && pup.t > 1 && first <= 0;
    if (asleep && pup.t > (calm.matches ? 1 : 20)) return; raf = requestAnimationFrame(tick);
    if (asleep && t - last < 60) return; // breathing needs no more than 15 pictures a second
    const dt = Math.min(asleep ? .1 : .04, last ? (t - last) / 1000 : .016), now = performance.now(), box = hero.getBoundingClientRect(); last = t;
    mouse.x = mouse.left - box.left; mouse.y = mouse.top - box.top;
    if (frame++ % 5 === 0 || dot.is === 'hop') measure();
    const home = homeOf(), floor = floorOf(), k = clamp(em * .00095, .145, .255), size = Math.min(home.r, k * 25); // as big as the name allows
    if (first > 0 && !Name.moving() && (first -= dt) <= 0) toss(home.x + Math.min(330, W * .3), floor);

    const playing = loose() && hopping(dt, home, now), away = dot.is === 'perch' || dot.is === 'hop'; dot.out = away ? dot.out + dt : 0;
    dot.r += ((dot.is === 'home' || dot.is === 'up' ? home.r : away ? size : size * .68) - dot.r) * soft(10, dt);
    movePuppy(dt, now, home, floor, k, playing); moveDot(dt, home, floor);
    c.clearRect(0, 0, W, H); drawPuppy(k, floor); drawDot(dt, now, home, playing);
    if (cv.dataset.puppy !== pup.is) cv.dataset.puppy = pup.is; if (cv.dataset.dot !== dot.is) cv.dataset.dot = dot.is; // what's going on, in words, for tests
  }

  function begin() {
    if (!shape('i', 400).dot || shape('i', 400).dot.r > .15) return; // the browser hides what is on a canvas, so the letters can't be measured
    cv = Object.assign(document.createElement('canvas'), { id: 'yard' }); cv.setAttribute('aria-hidden', 'true'); c = cv.getContext('2d'); hero.append(cv);
    const fit = () => {
      if (!cv.clientWidth) return; const d = Math.min(2, devicePixelRatio || 1), share = W ? pup.x / W : 0; W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); em = parseFloat(getComputedStyle(Name.letters[0]).fontSize);
      measure(); pup.x = share ? share * W : homeOf().x + 4; if (calm.matches) first = 0; if (pup.is === 'sleep') pup.t = Math.min(pup.t, .5); start();
    };
    new ResizeObserver(fit).observe(cv); fit(); ready = true;
    new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (pup.is === 'sleep') pup.t = Math.min(pup.t, .5); start(); }).observe(cv);
    const stir = () => { if (pup.is === 'sleep') pup.t = Math.min(pup.t, 1.1); start(); };
    addEventListener('weighed', stir);
    hero.addEventListener('pointermove', stir, { passive: true });
    hero.addEventListener('click', e => {
      // Only an empty spot throws the ball. With a finger, a letter is for the dot to hop to
      if (calm.matches || !loose() || !['sleep', 'sit', 'come'].includes(pup.is) || Name.moving() || e.target.closest('a,button,p,#strip')) return;
      if (e.pointerType === 'touch' && e.target.closest('#name i')) return;
      stir(); toss(e.clientX - hero.getBoundingClientRect().left, floorOf());
    });
  }
  const track = e => { mouse.left = e.clientX; mouse.top = e.clientY; mouse.moved = performance.now(); mouse.here = true; }; mouse.left = mouse.top = 0;
  addEventListener('pointermove', track, { passive: true }); addEventListener('pointerdown', e => { track(e); start(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') mouse.here = false; });
  // After everything else on the page, and only once the typeface is there to be measured
  addEventListener('load', () => document.fonts.load('400 200px "Montagu Slab"', 'i').then(f => { if (f.length) (window.requestIdleCallback || setTimeout)(() => { try { begin(); } catch { cv?.remove(); } }); }));
})();
