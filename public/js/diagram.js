/* Architecture diagrams. Boxes are plain text on a grid, the wires are measured and drawn to fit. Data is in content.js. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', narrow = matchMedia('(max-width:899px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const split = w => { const [ends, wide, phone, skip] = w.split(' '), [f, t] = ends.split('>'); return { id: ends, f, t, wide, phone, skip }; };

  document.querySelectorAll('[data-map]').forEach(root => {
    const { nodes, wires, cases } = DIAGRAMS[root.dataset.map], list = wires.map(split);
    root.innerHTML = `<div class="board"><svg class="wires" aria-hidden="true"></svg>${Object.entries(nodes).map(([id, n]) => `<div class="node${n.own ? ' own' : ''}" data-n="${id}" style="--a:${n.at};--p:${n.phone}"><b>${n.name}</b><span>${n.says}</span></div>`).join('')}</div>
      ${cases[1] ? `<p class="ask">Pick something that goes wrong and see where it stops.</p><div class="row cases" role="group" aria-label="What happens when">${cases.map((c, i) => `<button class="btn" aria-pressed="${!i}">${c.name}</button>`).join('')}</div><p class="case" aria-live="polite">${cases[0].says}</p>` : ''}`;
    const board = root.firstElementChild, svg = board.firstElementChild, el = id => board.querySelector(`[data-n="${id}"]`), say = root.lastElementChild;
    let now = cases[0]; const STEP = Math.max(110, 260 - 12 * list.length); // longer routes run a little faster

    // Where a wire leaves or meets a box: r and l are beside the name, t and b are above and below the whole box
    function route(w) {
      const o = board.getBoundingClientRect(), way = narrow.matches ? w.phone : w.wide;
      const box = id => { const e = el(id), r = e.getBoundingClientRect(), n = e.firstElementChild.getClientRects()[0]; return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, nr: n.right - o.left, y: n.top - o.top + n.height * .54 }; };
      const a = box(w.f), z = box(w.t), G = 9, IN = 9;
      if (way === 'rl' || way === 'lr') {
        const s = way === 'rl' ? 1 : -1, x1 = s > 0 ? a.nr + 12 : a.l - 10, x2 = s > 0 ? z.l - 12 : z.nr + 12;
        return { d: Math.abs(a.y - z.y) < 5 ? `M${x1} ${a.y}H${x2}` : `M${x1} ${a.y}H${x2 - s * 12}V${z.y}H${x2}`, x: x2, y: Math.abs(a.y - z.y) < 5 ? a.y : z.y, dx: s, dy: 0 };
      }
      if (way === 'll') { const x = Math.min(a.l, z.l) - 13; return { d: `M${a.l - 4} ${a.y}H${x}V${z.y}H${z.l - 5}`, x: z.l - 5, y: z.y, dx: 1, dy: 0 }; }
      if (way === 'tt') { const x1 = a.nr - 14, x2 = z.l + IN, y = Math.min(a.t, z.t); return { d: `M${x1} ${a.t - 6}V${y - 17}H${x2}V${z.t - 7}`, x: x2, y: z.t - 7, dx: 0, dy: 1 }; }
      if (way === 'tb') { const x = a.l + IN; return { d: `M${x} ${a.t - G + 2}V${z.b + G}`, x, y: z.b + G, dx: 0, dy: -1 }; }
      const x2 = z.l + IN, x1 = x2 >= a.l && x2 <= a.r ? x2 : a.l + IN, y1 = a.b + G - 2, y2 = z.t - G + 1; // 'bt'
      return { d: x1 === x2 ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}V${y1 + (y2 - y1) * .4}H${x2}V${y2}`, x: x2, y: y2, dx: 0, dy: 1 };
    }
    function draw() {
      if (!board.clientWidth) return;
      svg.innerHTML = list.map(w => { const p = route(w), h = 6, { x, y, dx, dy } = p; return `<g data-w="${w.id}"${w.skip ? ' class="skip"' : ''}><path d="${p.d}"/><path d="M${x - dx * h - dy * h} ${y - dy * h - dx * h}L${x} ${y}L${x - dx * h + dy * h} ${y - dy * h + dx * h}"/></g>`; }).join('');
      light();
    }
    // "on" lists the wires that carry the event, in order. A ! marks the one that fails.
    let timer; function light(play) {
      clearTimeout(timer); const later = play && !calm.matches;
      svg.querySelectorAll('.pkt').forEach(p => p.remove()); if (!play && now.bad) packet(now.on.split(' ').findIndex(k => k.endsWith('!')), false);
      const ids = now.on.split(' '), lit = new Set([now.stop, now.bad].filter(Boolean)); board.classList.toggle('some', !now.rest);
      svg.querySelectorAll('g').forEach(g => { const i = ids.findIndex(k => k.replace('!', '') === g.dataset.w), no = i >= 0 && ids[i].endsWith('!'); g.classList.toggle('on', i >= 0 && !no); g.classList.toggle('no', no); if (i < 0) return;
        g.dataset.w.split('>').forEach(n => lit.add(n)); if (!play || calm.matches) return;
        const [line, head] = g.children, len = line.getTotalLength(), t = { duration: 300, delay: i * STEP, fill: 'backwards', easing: 'cubic-bezier(.4,.1,.3,1)' };
        packet(i, true); if (no) line.animate([{ opacity: 0 }, { opacity: 1 }], t); else line.animate([{ strokeDasharray: `${len} ${len + 9}`, strokeDashoffset: len + 4 }, { strokeDasharray: `${len} ${len + 9}`, strokeDashoffset: 0 }], t);
        head.animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], t);
      });
      if (play && !calm.matches) feel(ids);
      board.querySelectorAll('.node').forEach(n => { const id = n.dataset.n; n.classList.toggle('on', lit.has(id)); n.classList.toggle('stop', id === now.stop && !later); n.classList.toggle('bad', id === now.bad && !later); });
      // While it plays, the box that stops or breaks only turns rose once the event has got there
      if (later) timer = setTimeout(() => { if (now.stop) el(now.stop).classList.add('stop'); if (now.bad) el(now.bad).classList.add('bad'); }, (now.bad ? ids.findIndex(k => k.endsWith('!')) : ids.length - 1) * STEP + 330);
    }
    // The event itself: a small square that rides the wires in order. Where a wire fails, it turns rose and stays stuck.
    function packet(i, play) {
      const key = now.on.split(' ')[i]; if (!key || !CSS.supports('offset-path', 'path("M0 0H1")')) return; const no = key.endsWith('!'), g = svg.querySelector(`[data-w="${key.replace('!', '')}"]`); if (!g) return;
      const p = document.createElementNS(NS, 'rect'), t = { duration: no ? 520 : 300, delay: i * STEP, fill: 'both', easing: no ? 'cubic-bezier(.2,.7,.3,1)' : 'cubic-bezier(.4,.1,.3,1)' };
      for (const [k, v] of Object.entries({ x: -5, y: -5, width: 10, height: 10, rx: 1.5, class: 'pkt' + (no ? ' stuck' : '') })) p.setAttribute(k, v); p.style.offsetPath = `path("${g.firstElementChild.getAttribute('d')}")`; svg.append(p);
      if (no) { p.style.offsetDistance = '55%'; if (play) p.animate([{ offsetDistance: '0%', opacity: 0, fill: '#ecdfd3' }, { opacity: 1, offset: .1 }, { offsetDistance: '66%', fill: '#ecdfd3', offset: .6 }, { offsetDistance: '55%', opacity: 1, fill: '#d99c92' }], t); }
      else p.style.opacity = 0, p.animate([{ offsetDistance: '0%', opacity: 1 }, { offsetDistance: '100%', opacity: 1, offset: .96 }, { offsetDistance: '100%', opacity: 0 }], { ...t, fill: 'none' }).finished.then(() => p.remove(), () => {});
    }
    // Point at a box, or tap it, and only its own wires stay lit
    const look = id => { board.classList.toggle('look', !!id); if (!id) return; const near = new Set([id]); svg.querySelectorAll('g').forEach(g => { const ends = g.dataset.w.split('>'), mine = ends.includes(id) && !(g.matches('.skip') && !g.matches('.on')); g.classList.toggle('near', mine); if (mine) ends.forEach(n => near.add(n)); }); board.querySelectorAll('.node').forEach(n => n.classList.toggle('near', near.has(n.dataset.n))); };
    let wait; board.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; clearTimeout(wait); const n = e.target.closest('.node')?.dataset.n; wait = setTimeout(() => look(n), n ? 90 : 160); });
    board.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(wait); look(); } });
    board.addEventListener('click', e => { if (matchMedia('(hover:hover)').matches) return; const n = e.target.closest('.node'); look(n && !(board.matches('.look') && n.matches('.at')) ? n.dataset.n : null); board.querySelectorAll('.node').forEach(x => x.classList.toggle('at', x === n && board.matches('.look'))); });

    // Each name puts on weight for a moment as the event reaches it
    function feel(ids) {
      const met = new Set(); ids.forEach((k, i) => k.replace('!', '').split('>').forEach((id, end) => {
        if (met.has(id)) return; met.add(id); const b = el(id).firstElementChild; if (b.getClientRects().length === 1) b.style.whiteSpace = 'nowrap'; // a name that fits on one line stays on it while it's heavy
        const w = +getComputedStyle(b).fontWeight, up = w > 500 ? 700 : 480;
        b.animate([{ fontWeight: w }, { fontWeight: up, color: k.endsWith('!') && end ? '#d99c92' : '#c6cd98', offset: .3 }, { fontWeight: w }], { duration: 760, delay: i * STEP + (end ? 230 : 0), easing: 'ease-out' });
      }));
    }
    if (cases[1]) root.querySelector('.cases').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const all = [...b.parentElement.children]; now = cases[all.indexOf(b)];
      all.forEach(x => x.setAttribute('aria-pressed', x === b)); say.textContent = now.says; look(); light(true);
      if (narrow.matches) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    };
    new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting) && svg.childElementCount) { o.disconnect(); light(true); } }, { threshold: .55 }).observe(board); // the first run plays when the diagram comes into view
    new ResizeObserver(draw).observe(board); document.fonts.ready.then(draw);
  });
})();
