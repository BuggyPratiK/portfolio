/* The mouse pointer, cut like the typeface. These are real system pointers: each one is drawn once and handed to the browser
   as a picture, so it can't lag behind the hand. This file only draws them into CSS variables, and site.css says where each
   one shows. Without this script, every rule falls back to the system's own pointer. */
(() => {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(forced-colors:active)').matches) return;
  const SIZE = .74, INK = '#ecdfd3', SKIN = '#241a21', STALK = '#c6cd98';
  const mix = (a, b, t) => a + (b - a) * t;

  // Browsers that protect against fingerprinting may hand back noise instead of the picture. Then the system's pointer is better
  const honest = () => {
    const c = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d'); if (!c) return false;
    c.fillStyle = '#ff0000'; c.fillRect(0, 0, 8, 8);
    return c.getImageData(0, 0, 8, 8).data.every((v, i) => Math.abs(v - (i % 4 === 0 || i % 4 === 3 ? 255 : 0)) < 12);
  };

  // x and y are the tip of the pointer, on a drawing of w by h
  function cast(name, w, h, x, y, plain, draw) {
    const picture = scale => {
      const cv = document.createElement('canvas'), c = cv.getContext('2d');
      cv.width = Math.round(w * SIZE) * scale; cv.height = Math.round(h * SIZE) * scale;
      c.scale(scale * SIZE, scale * SIZE); c.lineJoin = 'round'; draw(c); return `url(${cv.toDataURL()})`;
    };
    const rest = `${Math.round(x * SIZE)} ${Math.round(y * SIZE)},${plain}`, sharp = `-webkit-image-set(${picture(2)} 2x) ${rest}`;
    document.documentElement.style.setProperty(name, CSS.supports('cursor', sharp) ? sharp : `${picture(1)} ${rest}`);
  }
  const shape = (c, path, fill, width = 1.5) => {
    const p = new Path2D(path); c.lineWidth = width * 2; c.strokeStyle = SKIN; c.stroke(p); c.fillStyle = fill; c.fill(p); return p;
  };
  const lines = (c, paths) => paths.forEach(p => c.stroke(new Path2D(p)));

  // A stem with a slab at its foot. The hollow in the head closes as this week gets heavier, like a letter of the name
  const arrow = w => c => {
    const p = shape(c, 'M3 2.5V23.5L8.2 18.8L11.7 26.6L9.3 27.7L10.4 30.3L18.6 26.6L17.4 24L15.2 25L11.8 17.3L18.9 16.9Z', INK);
    if (w > .9) return;
    const x = 3 + mix(1.5, 3.6, w), top = 2.5 + mix(4, 8.6, w), end = 23.5 - mix(4, 9, w);
    c.clip(p); c.fillStyle = SKIN; c.fill(new Path2D(`M${x} ${top}V${end}L${18.9 - mix(4.4, 9.4, w)} ${16.9 - mix(1.4, 2.6, w)}Z`));
  };
  const beam = w => c => {
    const s = mix(1.1, 3, w) / 2, f = mix(1.3, 2.6, w);
    shape(c, `M4 3H14V${3 + f}H${9 + s}V${29 - f}H14V29H4V${29 - f}H${9 - s}V${3 + f}H4Z`, INK, 1.3);
  };
  // A printer's fist, the pointing hand of old type cases, turned to where a finger comes from
  const fist = c => {
    c.translate(4, 4); c.rotate(.74); c.translate(-2, -9.5);
    shape(c, 'M39.6 1.8H45.2V24.4H39.6Z', STALK, 1.6);
    shape(c, 'M2 9.5C2 7.3 3.6 6 5.8 6H23C21.5 3.7 21.9 1.2 24.3 .8C27.2 .4 29.8 2.7 33.2 3.4C35.6 3.9 37.6 4 39.6 4V22.2'
      + 'C36.8 22.2 34.8 24.4 31.4 25C27.4 25.7 23.4 25.6 20.6 24.9C18.2 24.3 17.9 22.4 18.7 21.3C16.4 20.7 16 18.5 17.1 17.2'
      + 'C15.2 16.4 15.1 14.2 16.5 13H5.8C3.6 13 2 11.7 2 9.5Z', INK, 1.6);
    c.strokeStyle = c.fillStyle = SKIN; c.lineWidth = 1.25; c.lineCap = 'round';
    lines(c, ['M16.5 13H23.5C25.7 13.2 26 16.7 23.8 17.1L17.6 17.2', 'M23.8 17.1C25.7 17.7 25.5 20.9 23.6 21.2L18.9 21.3',
      'M23.6 21.2C25 21.9 24.8 24 23.4 24.9', 'M23 6C24.6 7.8 27.6 8.7 30.4 8.5', 'M4 7.9C4.7 8.7 4.7 10.3 4 11.1', 'M39.6 4V22.2']);
    for (const y of [8.6, 17.6]) { c.beginPath(); c.arc(42.4, y, 1.05, 0, 7); c.fill(); }
  };
  // The frame of the year strip, with its grip
  const frame = held => c => {
    const p = new Path2D('M14 5H26A3 3 0 0 1 29 8V24A3 3 0 0 1 26 27H14A3 3 0 0 1 11 24V8A3 3 0 0 1 14 5Z');
    c.lineWidth = 5; c.strokeStyle = SKIN; c.stroke(p); c.fillStyle = held ? STALK : SKIN; c.fill(p);
    c.lineWidth = 2; c.strokeStyle = STALK; c.stroke(p);
    c.strokeStyle = held ? SKIN : STALK; c.lineCap = 'round'; lines(c, ['M16.5 12V20', 'M20 12V20', 'M23.5 12V20']);
    for (const s of [-1, 1]) shape(c, `M${20 + s * 12.5} 11L${20 + s * 18} 16L${20 + s * 12.5} 21Z`, STALK, 1.2);
  };
  const play = c => shape(c, 'M9 5H15L33 17.3V22.7L15 35H9V32H11V8H9Z', INK);

  const weigh = () => {
    const w = Name.heavy();
    cast('--arrow', 26, 34, 3, 2, 'default', arrow(w)); cast('--beam', 18, 32, 9, 16, 'text', beam(w));
  };
  try {
    if (!honest()) return;
    weigh(); addEventListener('weighed', weigh);
    cast('--fist', 44, 44, 4, 4, 'pointer', fist); cast('--film', 40, 40, 20, 20, 'pointer', play);
    cast('--grab', 40, 32, 20, 16, 'grab', frame(false)); cast('--held', 40, 32, 20, 16, 'grabbing', frame(true));
  } catch { /* the system's own pointers stay */ }
})();
