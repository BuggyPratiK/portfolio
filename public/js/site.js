/* Icons, lists, small controls and pages. */
(() => {
  const $ = i => document.getElementById(i), all = (q, e = document) => [...e.querySelectorAll(q)];
  Object.assign(ICONS, {
    calendar: 'M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5 9v10h14V9zM7 11h4v4H7z',
    live: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-2.95a15.7 15.7 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.92 8ZM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82A14 14 0 0 1 12 4.04ZM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.6 16.6 0 0 0 0 4H4.26Zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A8 8 0 0 1 5.08 16Zm2.95-8H5.08a8 8 0 0 1 4.33-3.56A15.7 15.7 0 0 0 8.03 8ZM12 19.96A14 14 0 0 1 10.09 16h3.82A14 14 0 0 1 12 19.96ZM14.34 14H9.66a14.6 14.6 0 0 1 0-4h4.68a14.6 14.6 0 0 1 0 4Zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56ZM16.36 14a16.6 16.6 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38Z',
    file: 'M6 2h8.5L19 6.5V22H6zm1.6 1.6v16.8h9.8V8h-4.2V3.6zm7.2.7v2.2h2.1zM9.4 11h6.2v1.4H9.4zm0 3h6.2v1.4H9.4zm0 3h4v1.4h-4z',
    more: 'M5 3h14v18H5zM6.6 4.6v14.8h10.8V4.6zM8.6 8h6.8v1.5H8.6zm0 3.4h6.8v1.5H8.6zm0 3.4h4.4v1.5H8.6z',
  });
  const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[k]}"/></svg>`;
  const names = { syncro: 'Syncro', boomstack: 'BOOM STACK', 'cloud-build': 'Cloud build system', proof: 'Proof of work', decisions: 'Design decisions' };
  const heavy = t => `<span class="w" data-t="${t}">${t}</span>`;
  all('[data-i]').forEach(e => e.insertAdjacentHTML('afterbegin', icon(e.dataset.i)));
  all('nav a').forEach(a => { a.innerHTML = heavy(a.textContent); });

  // Skills
  const parse = s => s.split(',').map(x => x.trim().split(':'));
  const OF = { s: 'Syncro', b: 'BOOM STACK', c: 'the cloud build system', p: 'this site' };
  const skill = ([k, n, u = '']) => `<span class="sk" data-u="${u}" style="--w:${[300, 470, 620, 700][u.length]}">${icon(k)}${heavy(n)}</span>`; // the more projects use it, the heavier it is
  $('list').innerHTML = Object.entries(SKILLS).map(([g, s]) => `<div><dt>${g}</dt><dd>${parse(s).map(skill).join('')}</dd></div>`).join('');
  const RULE = 'The bolder a word is, the more of my projects use it.', sayUse = (n, u) => `${n} is used in ${[...u].map(k => OF[k]).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`;
  let hint = RULE; const told = $('skill-read'); told.textContent = hint;
  const ask = e => { const s = e.target.closest('.sk'); told.textContent = s?.dataset.u ? sayUse(s.textContent.trim(), s.dataset.u) : hint; };
  $('list').onpointerover = ask; $('list').onpointerdown = ask; $('list').onpointerleave = e => { if (e.pointerType === 'mouse') told.textContent = hint; };
  $('use').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
    all('button', $('use')).forEach(x => x.setAttribute('aria-pressed', x === b)); $('list').classList.toggle('some', !!k);
    const sk = all('.sk', $('list')); sk.forEach(s => s.classList.toggle('on', !!k && !!s.dataset.u?.includes(k)));
    hint = k ? `The bold ones are used in ${OF[k]}.` : RULE; told.textContent = hint;
  };
  all('[data-uses]').forEach(e => { e.innerHTML = Object.values(SKILLS).flatMap(parse).filter(s => s[2]?.includes(e.dataset.uses) && s[0] !== 'git').map(skill).join(''); });

  // Trailer windows: a poster and a play button. The film itself is only fetched when somebody presses play.
  const disc = '<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="25"/><path d="M20 15.5v19L35.5 25z"/></svg>';
  all('.win').forEach(e => {
    const k = e.dataset.trailer, t = TRAILERS[k];
    if (!t) { e.insertAdjacentHTML('afterbegin', `<span class="cap" aria-hidden="true">${e.dataset.cap}</span>` + (k ? '<div class="soon">Trailer soon</div>' : '')); return; }
    e.classList.add('film'); e.innerHTML = `<img src="${t.poster}" alt="${t.alt}" width="1280" height="720" loading="lazy" decoding="async"><button class="play" aria-label="Play trailer ${t.length}, ${names[k]}"><span>${disc}<span>Play trailer<br>${t.length}</span></span></button>`;
    const still = [...e.children]; // comes back when the film ends
    if (t.note) { const c = e.parentElement.querySelector('figcaption') || e.parentElement.appendChild(document.createElement('figcaption')); c.insertAdjacentHTML('beforeend', `<p>${t.note}</p>`); }
    // Rest the pointer on a poster and it moves: a few silent seconds, about 110 KB. Only with a mouse, and never with reduced motion or data saving on.
    if (t.peek && matchMedia('(hover:hover)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches && !navigator.connection?.saveData) {
      const zone = e.closest('.card') || e; let wait, v;
      zone.addEventListener('pointerenter', () => { wait = setTimeout(() => { if (e.classList.contains('playing')) return; if (!v) { v = Object.assign(document.createElement('video'), { src: t.peek, muted: true, loop: true, playsInline: true, className: 'peek' }); v.setAttribute('aria-hidden', 'true'); v.onplaying = () => v.classList.add('on'); still[0].after(v); } v.currentTime = 0; v.play().catch(() => {}); }, 160); });
      zone.addEventListener('pointerleave', () => { clearTimeout(wait); if (v) { v.classList.remove('on'); setTimeout(() => { if (!v.classList.contains('on')) v.pause(); }, 350); } });
    }
    e.querySelector('.play').onclick = () => { const v = Object.assign(document.createElement('video'), { src: t.video, poster: t.poster, controls: true, playsInline: true }); e.classList.add('playing'); e.replaceChildren(v); v.focus(); v.play().catch(() => {}); v.onended = () => { if (document.fullscreenElement === v) document.exitFullscreen(); e.classList.remove('playing'); e.replaceChildren(...still); }; };
  });
  const hush = keep => all('video:not(.peek)').forEach(v => { if (v !== keep) v.pause(); }); // one film at a time
  document.addEventListener('play', e => { if (!e.target.muted) hush(e.target); }, true);

  // The resume opens on the page, whole, because a browser's own PDF view often starts with only the top half.
  // Without scripts, or with a new-tab click, the link still leads to the PDF.
  {
    const cv = $('cv'), sheet = $('cv-sheet'), pic = sheet.firstElementChild, btn = $('cv-zoom');
    const zoom = (on, x = 0, y = 0) => { // x and y: the spot on the page, from 0 to 1, that should end up in the middle
      sheet.classList.toggle('near', on); btn.textContent = on ? 'Zoom out' : 'Zoom in';
      sheet.scrollTo({ left: x * pic.offsetWidth - sheet.clientWidth / 2, top: y * pic.offsetHeight - sheet.clientHeight / 2, behavior: 'instant' });
    };
    all('[data-cv]').forEach(a => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); hush(); cv.showModal(); zoom(false); }));
    btn.onclick = () => zoom(!sheet.classList.contains('near'));
    sheet.onclick = e => { if (e.target !== pic) return cv.close(); const r = pic.getBoundingClientRect(); zoom(!sheet.classList.contains('near'), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
    $('cv-close').onclick = () => cv.close(); addEventListener('hashchange', () => cv.close());
  }

  // Proof of work
  $('glyphs').innerHTML = POSTS.map(p => `<a href="#${p.id}"><span class="gl" aria-hidden="true">${p.g}</span>${p.t}</a>`).join('');
  $('posts').innerHTML = POSTS.map(p => `<article class="post" id="${p.id}"><div><span class="gl" aria-hidden="true">${p.g}</span></div><div><h2>${p.t}</h2><p class="by">${p.p}, <a href="${p.c}">commit ${p.c.slice(-7)}</a></p>${p.x ? p.b.replace('<pre>', `<div class="try"><div class="row" role="group" aria-label="Before or after the fix"><button class="btn" aria-pressed="true">Before</button><button class="btn" aria-pressed="false">After the fix</button></div><div class="stage" aria-hidden="true">${p.x[0]}</div><p class="tells" aria-live="polite">${p.x[1]}</p>${p.x[3] ? `<p class="note">${p.x[3]}</p>` : ''}</div><pre>`) : p.b}</div></article>`).join('');
  $('posts').onclick = e => {
    const b = e.target.closest('.try .btn'); if (!b) return; const t = b.closest('.try'), both = all('.btn', t), k = both.indexOf(b);
    both.forEach(x => x.setAttribute('aria-pressed', x === b)); t.classList.toggle('fixed', !!k); t.querySelector('.tells').textContent = POSTS.find(p => p.id === t.closest('.post').id).x[1 + k];
  };
  all('[data-rel]').forEach(e => { e.innerHTML = POSTS.filter(p => p.p === e.dataset.rel).map(p => `<a href="#${p.id}"><span aria-hidden="true">${p.g}</span><span>${p.t}</span></a>`).join(''); });

  // One letter off: a small version of BOOM STACK's name check
  const KNOWN = 'express react lodash axios chalk moment webpack eslint typescript jest vue next vite dotenv commander debug uuid cors mongoose prettier rollup nodemon socket.io jsonwebtoken'.split(' ');
  function diff(a, b) { // edit distance, plus which letters of a are the odd ones
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    const odd = new Set(); let i = a.length, j = b.length;
    while (i || j) { if (i && j && d[i][j] === d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])) { if (a[i - 1] !== b[j - 1]) odd.add(i - 1); i--; j--; } else if (i && d[i][j] === d[i - 1][j] + 1) { odd.add(i - 1); i--; } else { odd.add(Math.max(0, i - 1)); j--; } }
    return { n: d[a.length][b.length], odd };
  }
  const pkg = $('pkg'), check = () => {
    const v = pkg.value.trim().toLowerCase(), out = $('typo'), say = $('typo-say'); out.textContent = '';
    if (!v) { say.textContent = 'Try typing reakt or axos.'; return; }
    const best = KNOWN.map(k => ({ k, ...diff(v, k) })).sort((a, b) => a.n - b.n)[0], near = best.n === 1;
    [...v].forEach((c, i) => { const e = document.createElement(near && best.odd.has(i) ? 'b' : 'span'); e.textContent = c; out.append(e); });
    say.textContent = best.n === 0 ? `That's the real ${best.k}.` : near ? `One letter off ${best.k}, so BOOM STACK adds to its score.` : "That isn't one letter off any name on this short list.";
  };
  pkg.oninput = check; check();

  $('copy').onclick = async e => { const b = e.currentTarget, a = 'pratikmahajan6424@gmail.com', [ask, done] = b.children; try { await navigator.clipboard.writeText(a); done.textContent = 'Copied'; } catch { done.textContent = a; } b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 3200); };

  // The scanner's score: drag it and the verdict changes weight. The three real scans sit where they scored.
  {
    const wedge = $('wedge'), word = $('word'), num = $('num'), say = $('score-say'), rep = $('report'), box = $('score'); let v = SCANS[1].score, now = v, raf = 0, W = 0, drag = false;
    const verdict = s => s >= .75 ? 'Block' : s >= .4 ? 'Warn' : 'Allow', at = s => SCANS.find(x => Math.abs(x.score - s) < .005);
    $('scans').innerHTML = SCANS.map((x, i) => `<button class="btn" data-n="${i}">${x.name}</button>`).join('');
    const paint = () => {
      const s = now, w = verdict(s); word.textContent = w; word.style.fontWeight = Math.round(100 + 600 * s); num.textContent = s.toFixed(2); box.dataset.v = w;
      const f = wedge.querySelector('.lit rect'), h = wedge.querySelector('.knob'); if (f) { f.setAttribute('width', s * W); h.setAttribute('transform', `translate(${s * W} 0)`); }
    };
    const tell = () => {
      const x = at(v), w = verdict(v); [...$('scans').children].forEach((b, i) => b.setAttribute('aria-pressed', SCANS[i] === x)); box.classList.toggle('none', !x);
      say.textContent = x ? x.says : `None of the three packages scored ${v.toFixed(2)}, but a score like that would be ${w === 'Allow' ? 'an Allow' : 'a ' + w}.`; if (x) rep.innerHTML = x.report;
      wedge.setAttribute('aria-valuenow', Math.round(v * 100)); wedge.setAttribute('aria-valuetext', `${v.toFixed(2)}, ${w}${x ? ', ' + x.name : ''}`);
    };
    const to = (s, snap = .018) => { s = Math.max(0, Math.min(1, s)); const n = SCANS.find(x => Math.abs(x.score - s) < snap); v = Math.round((n ? n.score : s) * 100) / 100; tell(); cancelAnimationFrame(raf); if (reduced) { now = v; return paint(); } const go = () => { now += (v - now) * (drag ? .45 : .16); if (Math.abs(v - now) < .002) now = v; paint(); if (now !== v) raf = requestAnimationFrame(go); }; go(); };
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const draw = () => {
      W = wedge.clientWidth; if (!W) return; const y = 27, a = .8, b = 15, shape = `<path d="M0 ${y - a}L${W} ${y - b}V${y + b}L0 ${y + a}Z"/>`;
      wedge.innerHTML = `<svg viewBox="0 0 ${W} 84" height="84" aria-hidden="true"><defs><clipPath id="wedge-lit" class="lit"><rect width="0" height="54"/></clipPath></defs><g class="all">${shape}</g><g class="on" clip-path="url(#wedge-lit)">${shape}</g>${(W < 520 ? [[.4, 'Warn 0.40'], [.75, 'Block 0.75']] : [[.4, 'Warns at 0.40'], [.75, 'Blocks at 0.75']]).map(([s, t]) => `<line x1="${s * W}" x2="${s * W}" y1="6" y2="54"/><text x="${s * W}" y="76">${t}</text>`).join('')}${SCANS.map(x => `<circle cx="${x.score * W}" cy="${y}" r="3"/>`).join('')}<g class="knob"><rect x="-8" y="4" width="16" height="46" rx="4"/><path d="M-2.500 21v12M2.500 21v12"/></g></svg>`; paint();
    };
    const x = e => (e.clientX - wedge.getBoundingClientRect().left) / W;
    wedge.onpointerdown = e => { drag = true; wedge.setPointerCapture(e.pointerId); wedge.classList.add('held'); to(x(e)); }; wedge.onpointermove = e => { if (drag) to(x(e)); }; wedge.onpointerup = wedge.onpointercancel = () => { drag = false; wedge.classList.remove('held'); };
    wedge.onkeydown = e => { const k = { ArrowLeft: -.01, ArrowDown: -.01, ArrowRight: .01, ArrowUp: .01, PageDown: -.1, PageUp: .1, Home: -1, End: 1 }[e.key]; if (k) { e.preventDefault(); to(v + k, .004); } };
    $('scans').onclick = e => { const b = e.target.closest('button'); if (b) to(SCANS[b.dataset.n].score); };
    new ResizeObserver(draw).observe(wedge); tell(); paint();
    // The first time you reach it, the handle slides up to its score by itself, so it's clear that it moves
    if (!reduced) { now = 0; paint(); new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); if (now === 0) to(v); } }, { threshold: 1 }).observe(wedge); }
  }

  // Syncro's front door, with its real limits: room for 20 requests, and 2 more places every second. Hold the button and it floods.
  {
    const PLACES = 20, PER_SECOND = 2, knock = $('knock'), lane = $('lane'), say = $('door-say'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, NS = 'http://www.w3.org/2000/svg', HINT = 'Press it once, or hold it down to send a flood.';
    let free = PLACES, then = 0, raf = 0, counts = [0, 0], W = 0, svg, bars = [], hold = 0, wait = 0, x1 = 0, x2 = 0;
    const tell = t => { if (say.textContent !== t) say.textContent = t; }; tell(HINT);
    const fill = () => { const t = performance.now(); free = Math.min(PLACES, free + (t - then) / 1000 * PER_SECOND); then = t; };
    const paint = () => bars.forEach((b, i) => { const n = Math.max(0, Math.min(1, free - (PLACES - 1 - i))); b.style.strokeWidth = 1 + n * b.fat; b.style.opacity = .35 + n * .6; });
    const run = () => { cancelAnimationFrame(raf); const go = () => { fill(); paint(); if (free < PLACES) raf = requestAnimationFrame(go); else if (!hold) tell(HINT); }; go(); };
    const count = (i, n) => { const b = $(i ? 'sent-off' : 'let-in'); b.textContent = n; b.style.fontWeight = Math.round(100 + 600 * Math.min(1, Math.log1p(n) / Math.log1p(150))); };
    const fly = ok => {
      if (still || !svg || svg.querySelectorAll('.req').length > 40) return; const r = document.createElementNS(NS, 'rect'), y = 30 + (Math.random() - .5) * 26, at = (x, y, a) => ({ transform: `translate(${x}px,${y}px) rotate(${a}deg)` });
      for (const [k, v] of Object.entries({ class: 'req', x: -5, y: -5, width: 10, height: 10, rx: 1.5 })) r.setAttribute(k, v); svg.append(r);
      const T = ok ? 760 : 820, far = x1 - 30 - Math.random() * Math.min(120, x1 * .7);
      r.animate(ok ? [{ ...at(0, y, 0), opacity: 0, fill: '#ecdfd3' }, { opacity: 1, offset: .08 }, { fill: '#ecdfd3', offset: .45 }, { fill: '#c5cf94', offset: .6 }, { ...at(W, y, 0), opacity: 1, fill: '#c5cf94', offset: .92 }, { ...at(W, y, 0), opacity: 0, fill: '#c5cf94' }]
        : [{ ...at(0, y, 0), opacity: 0, fill: '#ecdfd3' }, { opacity: 1, offset: .08 }, { ...at(x1 - 8, y, 0), fill: '#ecdfd3', offset: .42, easing: 'cubic-bezier(.2,.8,.4,1)' }, { fill: '#d99c92', offset: .46 }, { ...at(far, y + 16, -140), opacity: 1, fill: '#d99c92', offset: .8 }, { ...at(far - 8, 62, -190), opacity: 0, fill: '#d99c92' }], { duration: T, easing: ok ? 'cubic-bezier(.4,.1,.5,1)' : 'cubic-bezier(.4,.1,.7,1)' }).finished.then(() => r.remove(), () => r.remove());
    };
    const send = () => { fill(); const ok = free >= 1; if (ok) free--; count(+!ok, ++counts[+!ok]); fly(ok); tell(ok ? 'This one got in, so the handler checks its signature.' : 'Turned away with a 429, so the handler never runs.'); run(); };
    const stop = () => { clearTimeout(wait); clearInterval(hold); hold = wait = 0; };
    knock.onpointerdown = e => { if (e.button) return; stop(); send(); wait = setTimeout(() => { hold = setInterval(send, 70); }, 260); knock.setPointerCapture(e.pointerId); };
    knock.onpointerup = knock.onpointercancel = knock.onlostpointercapture = stop; knock.oncontextmenu = e => e.preventDefault(); knock.onclick = e => { if (!e.detail) send(); }; // the keyboard only clicks
    addEventListener('blur', stop); addEventListener('hashchange', stop);
    const draw = () => {
      W = lane.clientWidth; if (!W) return; const gap = Math.min(15, W * .46 / PLACES); x1 = W * .5 - gap * 9.5; x2 = W * .5 + gap * 9.5;
      lane.innerHTML = `<svg viewBox="0 0 ${W} 92" height="92" aria-hidden="true">${Array.from({ length: PLACES }, (_, i) => `<line x1="${x1 + i * gap}" x2="${x1 + i * gap}" y1="8" y2="52"/>`).join('')}<text y="82">${W < 640 ? 'Outside' : 'The internet'}</text><text x="${W / 2}" y="82" text-anchor="middle">${W < 640 ? 'API Gateway' : 'API Gateway, with room for twenty'}</text><text x="${W}" y="82" text-anchor="end">${W < 640 ? 'Handler' : 'Webhook handler'}</text></svg>`;
      svg = lane.firstElementChild; bars = [...svg.querySelectorAll('line')]; bars.forEach(b => { b.fat = gap * .62 - 1; }); paint();
    };
    new ResizeObserver(draw).observe(lane);
  }

  // Code that runs past its box fades out at the right edge, until you've scrolled to its end
  const edge = e => { e.classList.toggle('more', e.scrollWidth - e.clientWidth - e.scrollLeft > 4); if (e.id) return; if (e.scrollWidth > e.clientWidth) { e.tabIndex = 0; e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Code'); } else ['tabindex', 'role', 'aria-label'].forEach(a => e.removeAttribute(a)); }, // a box that scrolls can be reached with the keyboard
     boxes = new ResizeObserver(x => x.forEach(y => edge(y.target)));
  all('pre').forEach(e => { boxes.observe(e); e.addEventListener('scroll', () => edge(e), { passive: true }); new MutationObserver(() => { e.scrollLeft = 0; edge(e); }).observe(e, { childList: true }); });

  $('skip').onclick = () => { const m = document.querySelector('main:not([hidden])'); m.tabIndex = -1; m.focus({ preventScroll: true }); m.scrollIntoView(); };

  // Pages: each has its own address, such as #syncro, and the back button works
  const mains = all('main'), HOME = document.title;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let page = 'home', clicked = false; const seen = {}; // how far down each page the visitor was, for the back button
  const title = p => p === 'home' ? null : document.querySelector(`main[data-page="${p}"] h1`), cardTitle = p => document.querySelector(`[data-card="${p}"] h3`);
  // Tells the private visit counter which page was opened, once per page. Reloads, automated browsers
  // and the owner's own browser (marked by /stats) are left out. A blocked request changes nothing.
  const counted = new Set(), counts = (() => {
    try { if (localStorage.getItem('uncounted')) return false; } catch { /* storage is switched off */ }
    return !navigator.webdriver && performance.getEntriesByType('navigation')[0]?.type === 'navigate';
  })();
  const count = p => {
    if (!counts || counted.has(p)) return;
    const visit = !counted.size; counted.add(p);
    fetch('/api/visit', { method: 'POST', keepalive: true, body: JSON.stringify({ page: p, visit }) }).catch(() => {});
  };
  const show = p => { page = p; count(p); hush(); document.body.dataset.page = document.documentElement.dataset.page = p; document.querySelector('meta[name=theme-color]').content = { syncro: '#2b2a3c', boomstack: '#292b21' }[p] || '#2a1f27'; mains.forEach(m => { m.hidden = m.dataset.page !== p; }); document.title = names[p] ? `${names[p]}, Pratik Mahajan` : HOME; all('nav a').forEach(a => a.hash === '#' + p && p === 'proof' ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); if (p === 'home') Name.draw(); };
  const go = first => {
    const h = location.hash.slice(1), el = h ? $(h) : null, to = names[h] ? h : h === 'contact' ? (first ? 'home' : page) : el?.closest('main')?.dataset.page || 'home', old = page, changed = to !== page;
    const back = !clicked && !first; clicked = false;
    const place = () => { if (changed && !first && (document.activeElement === document.body || document.activeElement.closest('main[hidden]'))) { const t = title(to) || document.querySelector('main:not([hidden]) h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } } // a screen reader carries on from the new page's title
      if (back && changed && to in seen) return scrollTo({ top: seen[to], behavior: 'instant' }); const t = names[h] || !el || h === 'home' ? null : el, o = { behavior: changed || first ? 'instant' : undefined }; t ? t.scrollIntoView(o) : scrollTo({ top: 0, ...o }); };
    if (!changed && !first) return place();
    if (first || calm || !document.startViewTransition) { show(to); if (h) place(); return; }
    // The project's name and film travel from the card to the page, and back again
    const film = p => p === 'home' ? null : document.querySelector(`main[data-page="${p}"] .win`), cardFilm = p => document.querySelector(`[data-card="${p}"] .win`), home = to === 'home', near = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight ? e : null; };
    const pairs = home ? [['title', near(title(old)), cardTitle(old)], ['film', near(film(old)), cardFilm(old)]] : [['title', via || near(cardTitle(to)), title(to)], ['film', via || old !== 'home' ? null : near(cardFilm(to)), film(to)]]; via = null;
    const used = pairs.filter(([, a, b]) => a && b), mark = (i, on) => used.forEach(p => { p[i].style.viewTransitionName = on ? p[0] : ''; }); mark(1, true);
    const vt = document.startViewTransition(() => { mark(1, false); show(to); place(); mark(2, true); }); vt.ready.catch(() => {}); vt.finished.finally(() => mark(2, false)); // a quick second click skips the first change
  };
  let via = null; addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { clicked = true; via = a.matches('.next') ? a.querySelector('b') : null; } }, true);
  // The menu comes back when you scroll up, and its words get heavier for the part of the page you're in
  const nav = document.querySelector('nav'); let last = 0;
  addEventListener('scroll', () => { const y = seen[page] = scrollY; if (y < 90) nav.className = ''; else if (y < last - 4) nav.className = 'stick up'; else if (y > last + 4) nav.className = nav.className && 'stick'; last = y; nav.toggleAttribute('data-end', y + innerHeight > document.documentElement.scrollHeight - 60); }, { passive: true });
  const parts = all('#projects,#skills,.proofs,#contact').map(e => [e, nav.querySelector(`[href="#${e.id || 'proof'}"]`)]).filter(p => p[1]);
  const spy = () => { const at = innerHeight * .2; parts.forEach(([e, a]) => { const r = e.getBoundingClientRect(); a.classList.toggle('here', r.height > 0 && scrollY > 0 && r.top <= at && r.bottom > at); }); };
  addEventListener('scroll', spy, { passive: true }); addEventListener('hashchange', () => setTimeout(spy, 80));

  // A write-up's character gets heavier as you read down it
  $('rail').innerHTML = POSTS.map(p => `<a href="#${p.id}" aria-label="${p.t}"><i aria-hidden="true">${p.g}</i><span aria-hidden="true">${p.t}</span></a>`).join('');
  { const gl = all('.post .gl'), rail = all('#rail i'), read = () => { if (page !== 'proof') return; const H = innerHeight; let at = 0; gl.forEach((e, i) => { const r = e.closest('.post').getBoundingClientRect(); if (r.top < H * .45) at = i; const p = Math.max(0, Math.min(1, (H * .62 - r.top) / Math.min(r.height * .9, H * .8))), w = Math.round((150 + 550 * p) / 10) * 10; if (e.w !== w) e.style.fontWeight = rail[i].style.fontWeight = e.w = w; }); rail.forEach((e, i) => e.parentElement.classList.toggle('now', i === at)); $('rail').classList.toggle('off', $('contact').getBoundingClientRect().top < H * .75); };
    addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); addEventListener('hashchange', () => setTimeout(read, 60)); setTimeout(read, 60); }

  // Rest on the cloud build card and the stamp lifts, waits a moment and comes down again, never at quite the same angle.
  // A press always finishes: coming back in the middle of one doesn't start another, so it can't stutter.
  {
    const st = document.querySelector('.stamp'), card = st?.closest('.card'); let press;
    if (card && !calm && matchMedia('(hover:hover)').matches) card.addEventListener('pointerenter', () => {
      if (press?.playState === 'running' || st.closest('.thin')) return;
      const a = -6 - Math.random() * 9, down = `rotate(${a}deg)`, up = `rotate(${a + 4}deg) scale(1.13)`;
      press = st.animate([
        { transform: getComputedStyle(st).transform, easing: 'cubic-bezier(.4,0,.3,1)' },
        { transform: up, offset: .48 },
        { transform: up, offset: .56, easing: 'cubic-bezier(.55,0,.8,.5)' },
        { transform: `${down} scale(.985)`, offset: .82, easing: 'cubic-bezier(.3,0,.3,1)' },
        { transform: down },
      ], { duration: 1150 });
      st.style.transform = down;
    });
  }

  // For whoever opens the console
  console.log('%cPratik %cMahajan%c\n\nEach letter on the first screen is one week on GitHub. The page is plain HTML, CSS and JavaScript with no build step, so what you see in the source is all there is.\nMy email is under "Let\'s talk".', 'font:300 34px Georgia,serif', 'font:700 34px Georgia,serif', 'font:14px/1.5 Georgia,serif');

  // Titles put on their weight as they come into view
  if (!calm) { const come = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.remove('thin'); come.unobserve(x.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: .4 }); all('.card,.next,.contact h2,.seal').forEach(e => { e.classList.add('thin'); come.observe(e); }); }

  // The time where I am
  $('year').textContent = new Date().toLocaleDateString('en-GB', { year: 'numeric', timeZone: 'Asia/Kolkata' }); // the year in the HTML is only for visitors without JavaScript
  const tick = () => { $('clock').textContent = `It's ${new Date().toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })} here in Pune.`; }; tick(); setInterval(tick, 20000);

  addEventListener('hashchange', () => go(false)); go(true); document.documentElement.classList.remove('wait');
})();
