/* The idea: thirteen letters, thirteen weeks. Each letter of the name is as heavy as one week on GitHub. */
const Name = (() => {
  const TEXT = 'PratikMahajan', FIRST = 6, N = TEXT.length, DAY = 864e5;
  const $ = i => document.getElementById(i);
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const toDay = s => Date.parse(s + 'T00:00Z') / DAY;
  const date = (d, year) => new Date(d * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(year && { year: 'numeric' }), timeZone: 'UTC' });

  // ---- Weeks run Sunday to Saturday, the same columns GitHub draws
  let days, weeks, start, end, total, busiest;
  function load(d) {
    days = new Map(Object.entries(d.days).map(([k, n]) => [toDay(k), n])); total = d.total; end = toDay(d.to);
    const sunday = end - (end + 4) % 7; start = sunday - 52 * 7;
    weeks = Array.from({ length: 53 }, (_, w) => { let n = 0; for (let k = 0; k < 7; k++) n += days.get(start + w * 7 + k) || 0; return n; });
    busiest = Math.max(20, ...weeks);
  }
  // Counts range from 1 to over 100, so weight follows their logarithm
  // The window's size and scroll are kept here, because reading them while the letters change makes the browser lay the page out again
  let vw = innerWidth, vh = innerHeight, sy = scrollY; const thin = () => vw < 620 ? 150 : 100;
  addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; }); addEventListener('scroll', () => { sy = scrollY; }, { passive: true });
  const weigh = n => { const lo = thin(); return lo + (700 - lo) * Math.pow(Math.log1p(n) / Math.log1p(busiest), .9); };
  const at = w => { const a = Math.floor(w), f = w - a, g = i => weigh(weeks[i] || 0); return g(a) * (1 - f) + g(a + 1) * f; };
  const say = (w, short) => { const a = start + w * 7, n = weeks[w], now = w === 52; return `${now ? 'This week' : date(a) + ' to ' + date(a + 6)}: <b>${n || 'no'} contribution${n === 1 ? '' : 's'}</b>${now ? ' so far' : ''}`; };
  // As a letter gets heavier it also gets a touch darker, so the big ones never glare
  const tint = w => { const t = (w - 100) / 600; return `rgb(${[240, 228, 217].map((c, i) => Math.round(c - t * [14, 20, 22][i])).join(' ')})`; };

  // ---- The name on the first screen
  const h = $('name'), read = $('read');
  h.innerHTML = [TEXT.slice(0, FIRST), TEXT.slice(FIRST)].map(p => `<span aria-hidden="true">${[...p].map(c => `<i>${c}</i>`).join('')}</span>`).join('');
  const L = [...h.querySelectorAll('i')], top = h.firstElementChild;
  const REST = "Each letter is a week on GitHub, and it's bolder when I pushed more. Drag the frame to go back.", NOW = 53 - N;
  let pos = NOW, cur = NOW, playing = 0, room = [1e9, 1e9]; // pos is the first week in the frame, cur glides towards it, room is how wide each line may get
  let size = 200;
  const set = first => {
    const at1 = h.classList.contains('at'), line = [0, 0];
    L.forEach((e, i) => { const w = Math.round(at(first + i) / 3) * 3; if (e.w !== w || e.at1 !== at1) { e.w = w; e.at1 = at1; e.style.fontWeight = w; e.style.color = at1 ? '' : tint(w); } line[+(i >= FIRST)] += wide(i, w); });
    const r = first === NOW ? 1 : Math.min(1, room[0] / (line[0] * size), room[1] / (line[1] * size)), t = r < 1 ? `scale(${r.toFixed(3)})` : ''; if (h.style.transform !== t) h.style.transform = t;
  };
  // How wide each letter is, in ems, in Montagu Slab at three weights. Knowing this up front means the first screen has its final layout before the font has arrived, and nothing is measured while the letters move. A different font or name needs new numbers.
  const EMS = { 100: [.626, .4041, .523, .416, .231, .551, .901, .562, .548, .543, .1941, .562, .552], 150: [.6302, .4093, .53, .4201, .238, .557, .9042, .568, .553, .5491, .2013, .568, .557], 700: [.688, .4841, .6251, .476, .3301, .642, .9441, .6501, .622, .633, .297, .6501, .628] };
  const wide = (i, w) => { const lo = thin(), a = EMS[lo][i]; return a + (EMS[700][i] - a) * (w - lo) / (700 - lo); };

  function fit() {
    const box = h.parentElement, W = box.clientWidth - 2 * parseFloat(getComputedStyle(box).paddingLeft);
    h.style.transform = ''; const line = (i, n) => { let x = 0; for (; i < n; i++) x += wide(i, at(NOW + i)); return x; }, a = line(0, FIRST), b = line(FIRST, N);
    // The introduction sits beside the name when there's room for it, and under the name when there isn't
    const GAP = 44, MIN = 322, full = W / b, tall = Math.max(innerHeight - 254, 300) / 1.87, intro = box.querySelector('.intro'), page = document.body.classList;
    const beside = f => {
      const wide = (w, under) => { box.style.setProperty('--iw', Math.min(430, w) + 'px'); box.style.setProperty('--rw', under); return w >= MIN; }; page.remove('stack');
      return (next = wide(W - a * f - GAP, 'none') && intro.offsetHeight < f * .95) || wide(W - b * f - GAP, b * f + 'px'); // next to "Pratik" if it's short enough, else clear of both lines
    };
    let next = false; // the introduction is next to "Pratik"
    let fs = Math.min(full, tall), broad = innerWidth >= 900 || innerWidth > 640 && innerHeight < 520, side = broad && beside(fs); // broad: a laptop, or a phone on its side
    if (!side && broad && 262 + full * 1.87 > innerHeight) { fs = Math.min(tall, (W - GAP - MIN) / b); side = beside(fs); }
    if (!side) fs = full;
    // A little under the largest size that fits, so the first screen has room and the next heading shows whole
    if (side) { next = false; fs *= .93; side = beside(fs); }
    page.toggle('stack', !side); page.toggle('slim', side && !next && b * fs < 580); // slim: the words go under the strip, not beside it
    h.style.setProperty('--fs', fs + 'px'); size = fs;
    if (side) box.style.setProperty('--it', top.getBoundingClientRect().top - box.getBoundingClientRect().top + fs * .1 + 'px');
    room = side ? [next ? W - Math.min(430, W - a * fs - GAP) - 22 : b * fs + 20, next ? W * 1.004 : b * fs + 20] : [W, W * 1.004]; set(cur);
  }
  const span = a => { const n = weeks.slice(a, a + N).reduce((x, y) => x + y, 0); return `${date(start + a * 7)} to ${date(Math.min(end, start + a * 7 + 90))}: <b>${n || 'no'} contribution${n === 1 ? '' : 's'}</b>`; };
  let told = ''; const tell = t => { if (t !== told) read.innerHTML = told = t; };
  const rest = () => { tell(Math.round(pos) === NOW ? REST : span(Math.round(pos))); $('today').hidden = Math.round(pos) === NOW; };
  // On load the frame slides up the year to today, and the name puts on weight as it goes
  function play() {
    const T = 2800, t0 = performance.now(), id = ++playing, back = NOW - 13;
    const step = t => {
      if (id !== playing) return; const p = Math.min(1, Math.max(0, (t - t0) / T)), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      cur = back + 13 * e; place(); tell(span(Math.round(cur)));
      if (p < 1) requestAnimationFrame(step); else { cur = NOW; place(); rest(); }
    };
    requestAnimationFrame(step);
  }
  const settle = () => { if (cur !== pos) { playing++; cur = pos; place(); } };
  const point = e => {
    const i = L.indexOf(document.elementFromPoint(e.clientX, e.clientY)); if (i < 0) return leave(); settle();
    h.classList.add('at'); set(cur); L.forEach((l, k) => l.classList.toggle('on', k === i)); tell(say(Math.round(pos) + i));
  };
  const leave = () => { if (!h.classList.contains('at')) return; h.classList.remove('at'); L.forEach(l => l.classList.remove('on')); set(cur); rest(); };
  h.addEventListener('pointermove', e => { if (cur === pos || e.pointerType === 'mouse' && NOW - cur < .2) point(e); });
  h.addEventListener('pointerdown', point); h.addEventListener('pointerleave', leave);

  // ---- The strip under the name: 53 weeks as strokes, and a frame over the thirteen that set the name
  const strip = $('strip'); let sc = 10, stems = [], spoken = -1;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], month = w => new Date((start + w * 7) * DAY).getUTCMonth();
  function ribbon() {
    const W = strip.clientWidth; if (!W) return; sc = W / 53; const lo = thin(), quarters = weeks.map((_, w) => w && month(w) !== month(w - 1) && month(w) % 3 === 0 ? `<text class="mo" x="${(w + .5) * sc}" y="70">${MONTHS[month(w)]}</text>` : '').join('');
    strip.innerHTML = `<svg viewBox="0 0 ${W} 76" height="76" aria-hidden="true">${quarters}${weeks.map((n, w) => `<line x1="${(w + .5) * sc}" x2="${(w + .5) * sc}" y1="12" y2="40" stroke-width="${n ? (1.4 + (weigh(n) - lo) / (700 - lo) * (sc * .8 - 1.4)).toFixed(2) : 1}"/>`).join('')}<g id="hold"><rect x="0" y="4" width="${sc * N}" height="44" rx="4"/>${[-4, 0, 4].map(k => `<line class="grip" x1="${sc * N / 2 + k}" x2="${sc * N / 2 + k}" y1="43" y2="52"/>`).join('')}</g></svg>`;
    stems = [...strip.querySelectorAll('svg > line')];
  }
  // Let go while it moves and the frame carries on a little. Pull past either end and it gives, then comes back.
  let trail = [], ease = .22, slip = 0, give = 0;
  const track = x => { const t = performance.now(); trail.push([t, x]); while (trail.length > 2 && t - trail[0][0] > 90) trail.shift(); };
  const thrown = () => { const [a, b] = [trail[0], trail[trail.length - 1]], v = a && b[0] > a[0] && performance.now() - b[0] < 60 ? (b[1] - a[1]) / (b[0] - a[0]) : 0; trail = []; return Math.max(-14, Math.min(14, v * 190)); };
  let held = null, near = true; // near: the big graph is on screen, or about to be
  new IntersectionObserver(e => { near = e[e.length - 1].isIntersecting; if (near) place(); }, { rootMargin: '300px' }).observe($('graph'));
  strip.onpointerdown = e => { settle(); leave(); const x = (e.clientX - strip.getBoundingClientRect().left) / sc; held = x >= cur && x <= cur + N ? x - cur : N / 2; strip.setPointerCapture(e.pointerId); strip.classList.add('held'); if (held === N / 2) move(x - held, 0); };
  strip.onpointermove = e => { if (held !== null) { const x = (e.clientX - strip.getBoundingClientRect().left) / sc; track(x); move(x - held, 0); } };
  strip.onpointerup = strip.onpointercancel = () => { if (held !== null) { held = null; strip.classList.remove('held'); const t = thrown(); move(Math.round(pos + t), 0, t); } };
  strip.onkeydown = e => { const k = KEYS[e.key]; if (k) { e.preventDefault(); settle(); move(Math.round(pos) + k, 0); } };
  $('today').onclick = () => { move(NOW, 0); strip.focus({ preventScroll: true }); };

  // ---- The year, with a frame of thirteen weeks that can be dragged along it
  const g = $('graph'), svgNS = 'http://www.w3.org/2000/svg'; const KEYS = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -4, PageUp: 4, Home: -99, End: 99 }; let col = 20, from = 0, raf = 0, letters = [];
  function graph() {
    const W = g.clientWidth; if (!W) return;
    const n = W < 560 ? 26 : W < 900 ? 39 : 53; from = 53 - n; col = W / n; const rowH = Math.max(15, Math.min(17, col * 1.02)), y0 = col * 1.9 + 14, H = y0 + rowH * 7;
    let s = '', last = -99, mo = -1;
    for (let w = from; w < 53; w++) {
      const x = (w - from + .5) * col, m = month(w);
      if (m !== mo) { if (w > from && x - last > 40) { s += `<text class="mo" x="${x - col * .3}" y="${H + 30}">${MONTHS[m]}</text>`; last = x; } mo = m; }
      for (let k = 0; k < 7; k++) {
        const d = start + w * 7 + k; if (d > end) break; const c = days.get(d) || 0, y = y0 + k * rowH, t = c ? Math.log1p(c) / Math.log1p(81) : 0;
        s += `<line x1="${x}" x2="${x}" y1="${y + rowH * .13}" y2="${y + rowH * .87}" stroke-width="${c ? Math.min(col * .84, 1.6 + t * col * .74).toFixed(2) : 1}" opacity="${c ? .95 : .3}"></line>`;
      }
    }
    const top = y0 - 9;
    s += `<g id="frame" tabindex="0" role="slider" aria-label="Thirteen weeks that set the name" aria-valuemin="${from}" aria-valuemax="40"><rect x="0" y="${top}" width="${col * 13}" height="${rowH * 7 + 18}" rx="4"/>${[-4, 0, 4].map(k => `<line class="grip" x1="${col * 6.5 + k}" x2="${col * 6.5 + k}" y1="${top + rowH * 7 + 13}" y2="${top + rowH * 7 + 23}"/>`).join('')}${[...TEXT].map((c, i) => `<text x="${(i + .5) * col}" y="${top - 13}" font-size="${(col * (c === 'M' ? 1.04 : 1.16)).toFixed(1)}">${c}</text>`).join('')}</g><rect id="day" width="${col}" height="${rowH}" rx="3" visibility="hidden"/>`; cell = { y0, rowH };
    g.innerHTML = `<svg viewBox="0 0 ${W} ${H + 36}" height="${H + 36}" role="group" aria-label="GitHub contributions by day, ${total} in the last year">${s}</svg>`;
    letters = [...g.querySelectorAll('#frame text')]; place(true); bind();
  }
  let drawn = NOW; addEventListener('scroll', () => { if (drawn !== cur && sy < vh * 1.2) set(drawn = cur); }, { passive: true }); // and catches up when you scroll back to it
  function place(redrawn) {
    const f = $('frame'), c = Math.max(from, cur), a = Math.round(cur), seen = sy < vh * 1.2;
    if (seen) set(drawn = cur); // the big name only does the work while it can be seen
    const s = $('hold'); if (s) { s.setAttribute('transform', `translate(${(cur + slip) * sc} 0)`); stems.forEach((l, w) => l.classList.toggle('in', w >= cur - .5 && w < cur + N - .5)); if (a !== spoken) { spoken = a; strip.setAttribute('aria-valuenow', a); strip.setAttribute('aria-valuetext', span(a).replace(/<.?b>/g, '')); } }
    if (!f || (!near && !redrawn)) return; f.setAttribute('transform', `translate(${(c + slip - from) * col} 0)`);
    letters.forEach((l, i) => { l.style.fontWeight = at(c + i).toFixed(0); });
    const b = Math.round(c), txt = b === NOW ? 'The frame is on the last thirteen weeks, which is how my name looks today.' : span(b).replace(/<.?b>/g, '') + '.';
    if (grab !== null || !hovered) $('frame-read').textContent = txt;
    f.setAttribute('aria-valuenow', b); f.setAttribute('aria-valuetext', txt);
  }
  const glide = () => { cancelAnimationFrame(raf); if (calm.matches) { cur = pos; slip = 0; return place(); } const go = () => { cur += (pos - cur) * ease; slip += (give - slip) * .22; if (Math.abs(pos - cur) < .004) cur = pos; if (Math.abs(give - slip) < .004) slip = give; place(); if (held !== null) tell(span(Math.round(cur))); if (cur !== pos || slip !== give) raf = requestAnimationFrame(go); }; go(); };
  const move = (p, least = from, flung = 0) => { playing++; pos = Math.max(least, Math.min(NOW, p)); const over = held !== null || grab !== null ? p - pos : 0; give = over / (1 + Math.abs(over) * .55); ease = flung ? .1 : .22; glide(); rest(); };
  let grab = null, hovered = false, cell = {};
  function bind() {
    $('frame').onkeydown = e => { const k = KEYS[e.key]; if (k) { e.preventDefault(); move(Math.round(pos) + k); } };
  }
  g.onpointerdown = e => { const x = (e.clientX - g.getBoundingClientRect().left) / col + from; settle(); const c = Math.max(from, cur); grab = x >= c && x <= c + 13 ? x - c : 6.5; g.setPointerCapture(e.pointerId); day(); if (grab === 6.5) move(x - 6.5); };
  g.onpointermove = e => { const o = g.getBoundingClientRect(); if (grab !== null) { const x = (e.clientX - o.left) / col; track(x); return move(x + from - grab); } if (e.pointerType === 'mouse') day(e.clientX - o.left, e.clientY - o.top); };
  // Point at a day to read it
  function day(x, y) {
    const w = Math.floor(x / col), k = Math.floor((y - cell.y0) / cell.rowH), d = start + (w + from) * 7 + k, m = $('day'), ok = w >= 0 && w + from < 53 && k >= 0 && k < 7 && d <= end; if (ok === hovered && !ok) return; hovered = ok; m.setAttribute('visibility', ok ? 'visible' : 'hidden'); if (!ok) return place();
    const c = days.get(d) || 0; m.setAttribute('x', w * col); m.setAttribute('y', cell.y0 + k * cell.rowH); $('frame-read').innerHTML = `${date(d, true)}: <b>${c || 'no'} contribution${c === 1 ? '' : 's'}</b>`;
  }
  g.onpointerleave = () => day();
  g.onpointerup = g.onpointercancel = () => { if (grab !== null) { grab = null; const t = thrown(); move(Math.round(pos + t), from, t); } };

  const mini = () => $('mini').innerHTML = [...TEXT].map((c, i) => `${i === FIRST ? ' ' : ''}<span style="font-weight:${Math.max(180, at(40 + i)).toFixed(0)}">${c}</span>`).join('');
  function draw() {
    fit(); ribbon(); graph(); mini(); place(); $('total').textContent = total;
    own.mine(); const [d, n] = [...days].reduce((a, b) => b[1] > a[1] ? b : a); $('best').textContent = `My busiest day was ${date(d)}, with ${n}.`;
  }

  // ---- Anyone's GitHub name, weighed the same way
  const API = u => fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(u)}?y=last`).then(r => r.ok ? r.json() : Promise.reject(r.status));
  function yours() {
    const f = $('yours'), who = $('who'), out = $('who-name'), told = $('who-say'), HOW = 'It works the same way as mine, with one letter for each week.'; let turn = 0, shown = '', now = null;
    const spell = t => { if (t === shown) return; shown = t; out.innerHTML = [...t].map(c => `<i>${c.replace(/[^\w-]/, '')}</i>`).join(''); out.style.setProperty('--n', Math.max(9, t.length)); };
    const weighed = (list, sum, name) => {
      const last = list.slice(-Math.max(1, name.length)), top = Math.max(20, ...list), lo = thin(); spell(name); void out.offsetWidth;
      [...out.children].forEach((e, i) => { const n = last[i + last.length - name.length] || 0; e.style.transitionDelay = i * 28 + 'ms'; e.style.fontWeight = Math.round(lo + (700 - lo) * Math.pow(Math.log1p(n) / Math.log1p(top), .9)); });
      $('keep').hidden = !name; now = { name, sum };
      told.innerHTML = `<b>${sum.toLocaleString('en-IN')} contribution${sum === 1 ? '' : 's'}</b> in a year, and the last letter is this week.`;
    };
    // Mine waits until somebody gets here, so it doesn't slow the first screen down
    let here = false; const mine = () => weighed(weeks, total, GITHUB.user);
    new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); here = true; if (!turn) { out.classList.add('calm'); mine(); } } }, { threshold: .5 }).observe(f); spell(GITHUB.user);
    who.oninput = () => { turn++; out.classList.remove('calm'); $('keep').hidden = true; const t = who.value.trim().replace(/^@/, ''); spell(t); [...out.children].forEach(e => { e.style.transitionDelay = ''; e.style.fontWeight = thin(); }); told.textContent = HOW; };
    // The weighed name as a 1200 by 630 picture, drawn letter by letter
    $('keep').onclick = () => {
      const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 }), x = c.getContext('2d'), ls = [...out.children].map(e => [e.textContent, e.style.fontWeight]); x.fillStyle = '#2a1f27'; x.fillRect(0, 0, 1200, 630); x.textBaseline = 'alphabetic';
      const font = (w, s) => { x.font = `${w} ${s}px "Montagu Slab"`; }, long = s => ls.reduce((a, [t, w]) => { font(w, s); return a + x.measureText(t).width * .975; }, 0), size = Math.min(260, 200 * 1056 / long(200)); let at = 72;
      x.fillStyle = '#ecdfd3'; for (const [t, w] of ls) { font(w, size); x.fillText(t, at, 330 + size * .2); at += x.measureText(t).width * .975; }
      x.fillStyle = '#b9a8a6'; font(400, 30); x.fillText(`${now.sum.toLocaleString('en-IN')} contributions in a year on GitHub, with one letter for each week.`, 72, 560);
      c.toBlob(b => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: `${now.name}-weighed.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
    };
    who.onfocus = () => who.select();
    f.onsubmit = e => {
      e.preventDefault(); const name = who.value.trim().replace(/^@/, ''), id = ++turn; if (!name) { told.textContent = 'Type a GitHub username first.'; return who.focus(); }
      if (name.toLowerCase() === GITHUB.user.toLowerCase()) return mine(); told.textContent = 'Getting the numbers…';
      API(name).then(j => { if (id !== turn) return; const c = j.contributions, byWeek = []; c.forEach(x => { const d = toDay(x.date), w = Math.floor((d + 4) / 7); byWeek[w] = (byWeek[w] || 0) + +x.count; }); const list = Object.values(byWeek); weighed(list, +j.total.lastYear || c.reduce((a, x) => a + +x.count, 0), name); })
        .catch(s => { if (id === turn) told.textContent = s === 404 ? `There's no GitHub user called ${name}.` : 'The numbers didn\'t load. The service they come from may be busy, or your browser may be blocking it, so try again in a minute.'; });
    };
    return { mine: () => { if (here && !turn) mine(); } };
  }
  // The tab's icon is a P, as heavy as this week
  const tab = () => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d'); if (!x) return; x.fillStyle = '#2a1f27'; x.beginPath(); x.roundRect?.(0, 0, 64, 64, 10); x.fill(); x.fillStyle = '#c6cd98'; x.font = `${Math.max(250, Math.round(weigh(weeks[52])))} 56px "Montagu Slab"`; x.textAlign = 'center'; x.fillText('P', 32, 52); document.querySelector('link[rel=icon]').href = c.toDataURL(); };

  load(GITHUB); const own = yours(); setTimeout(() => font.then(() => { try { tab(); } catch { /* the drawn icon stays */ } }), 4200); $('saved').textContent = `Saved copy from ${GITHUB.savedOn}.`;
  h.classList.add('wait'); rest();
  const font = Promise.race([Promise.all([100, 700].map(w => document.fonts.load(`${w} 200px "Montagu Slab"`, TEXT))), new Promise(r => setTimeout(r, 1800))]).catch(() => {});
  const run = !calm.matches && !location.hash; if (run) cur = NOW - 13; draw();
  // The typeface has a sturdier cut for small text. A browser that doesn't pick it by itself gets told to
  const cut = () => { const e = document.body.appendChild(document.createElement('span')); e.style.cssText = 'position:absolute;top:0;visibility:hidden;white-space:nowrap;font:340 17px var(--face)'; e.textContent = 'backends in TypeScript and Python'; const w = e.offsetWidth; e.style.fontVariationSettings = '"opsz" 17'; document.documentElement.classList.toggle('sized', Math.abs(e.offsetWidth - w) > w * .04); e.remove(); };
  font.then(() => { cut(); fit(); place(); h.classList.remove('wait'); if (run) play(); let W = innerWidth, H = innerHeight; addEventListener('resize', () => { if (innerWidth === W && Math.abs(innerHeight - H) < 120) return; W = innerWidth; H = innerHeight; draw(); }); });
  API(GITHUB.user).then(j => {
    const c = j.contributions; if (!Array.isArray(c) || !c.length) return;
    load({ total: +j.total.lastYear || 0, to: c[c.length - 1].date, days: Object.fromEntries(c.filter(x => x.count > 0).map(x => [x.date, +x.count])) });
    $('saved').hidden = true; font.then(draw); dispatchEvent(new Event('weighed'));
  }).catch(() => {});
  return {
    draw, letters: L, lines: [L.slice(0, FIRST), L.slice(FIRST)],
    heavy: () => Math.pow(Math.log1p(weeks[52]) / Math.log1p(busiest), .9), // this week, from 0 to 1
    moving: () => cur !== pos || held !== null || h.classList.contains('wait'),
  };
})();
