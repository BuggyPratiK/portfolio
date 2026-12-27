/* Wheel and touchpad scrolling with some weight to it: the page follows the wheel on a soft spring, so it eases in,
   travels a little slower than usual and comes to rest. Touch screens, keys and the scrollbar keep the browser's own scrolling. */
(() => {
  const SPEED = .8; // how far the page goes for each step of the wheel. 1 is the browser's own distance
  const PULL = 8; // how firmly the page follows. Lower is slower and softer
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), root = document.documentElement;
  let y = 0, to = 0, speed = 0, end = 0, then = 0, set = 0, frame = 0;

  const measure = () => { const was = end; end = root.scrollHeight - innerHeight; if (frame && to >= was) to = end; }; // on its way to the bottom, it goes to the new bottom
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  const clamp = v => Math.max(0, Math.min(end, v));
  // Something inside the page that can scroll by itself keeps the wheel
  const inner = e => { for (; e && e !== document.body && e !== root; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return true; return false; };

  const step = now => {
    // Something else moved the page. A small nudge is the browser keeping its place when a part above changes height; more than that isn't ours to undo
    const nudge = scrollY - set; if (Math.abs(nudge) > 200) return stop(); if (Math.abs(nudge) > 2) { y += nudge; to += nudge; }
    // A critically damped spring, solved exactly, so it feels the same at 60 and at 144 pictures a second and never overshoots
    const dt = Math.min(.05, Math.max(0, now - then) / 1000), off = y - (to = clamp(to)), c = speed + PULL * off, fade = Math.exp(-PULL * dt); then = now;
    y = to + (off + c * dt) * fade; speed = (speed - PULL * c * dt) * fade;
    const rest = Math.abs(to - y) < .4 && Math.abs(speed) < 12; if (rest) y = to;
    scrollTo({ top: y, behavior: 'instant' }); set = scrollY;
    if (rest) stop(); else frame = requestAnimationFrame(step);
  };

  addEventListener('wheel', e => {
    // Zooming, sideways scrolling and the open resume are left alone
    if (e.defaultPrevented || !e.cancelable || e.ctrlKey || e.metaKey || e.shiftKey || calm.matches || Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.querySelector('dialog[open]') || inner(e.target)) return stop();
    const by = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight * .9 : 1) * SPEED; // some browsers count in lines or pages
    if (!frame) { measure(); y = to = set = scrollY; speed = 0; }
    const next = clamp(to + by); if (!frame && next === to) return; // already at the end
    e.preventDefault(); to = next;
    if (!frame) { then = performance.now(); frame = requestAnimationFrame(step); }
  }, { passive: false });
  // Pressing anything, or going to another page, catches the page where it is
  addEventListener('pointerdown', stop, true); addEventListener('hashchange', stop);
  addEventListener('keydown', e => { if (!['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) stop(); }, true);
  addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body);
})();
