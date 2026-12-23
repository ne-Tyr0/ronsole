// Boards of two-sided discs that flip to the games' colours.
// data-board="TEXT" spells the text in neutral, with its first data-highlight letters in colour. data-dissolve grows discs from nothing into a solid
// field of the tray's colour, and scrolling past sends a band of colour through it. The canvas carries on
// below the tray's top edge, where only the coloured discs are drawn, shrinking away to nothing.
const FONT = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 17, 17, 17, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 6, 8, 16, 31],
  3: [30, 1, 1, 14, 1, 1, 30], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14],
  6: [14, 16, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
};
const FLIP_MS = 170;
const ABOVE = 18; // dissolve rows above the tray's edge
const BELOW = 3; // and below it. Must stay above the tray's heading (.tray-text padding)
const FADE = 9; // from this row the coloured discs shrink, reaching nothing at the last row
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function start(canvas) {
  const ctx = canvas.getContext('2d');
  const dissolve = 'dissolve' in canvas.dataset;
  const text = (canvas.dataset.board ?? '').toUpperCase();
  const colors = canvas.dataset.colors.split(',').filter(Boolean);
  // Greys would read as switched off, so highlighted letters only use the vivid colours
  const vivid = colors.map((_, i) => i).filter((i) => {
    const rgb = [1, 3, 5].map((at) => parseInt(colors[i].slice(at, at + 2), 16));
    return Math.max(...rgb) - Math.min(...rgb) > 80;
  });
  const highlight = vivid.length ? Number(canvas.dataset.highlight ?? 0) : 0;
  let cols, rows, pitch, base, from, to, progress, poked, pokeColor;
  let theme, themeUntil = 0, front = 0, frame = 0, visible = true, before = 0;

  const readTheme = () => {
    const css = getComputedStyle(canvas);
    theme = [css.getPropertyValue(dissolve ? '--raised' : '--dot'), css.getPropertyValue('--ink'), ...colors];
  };

  function layout() {
    const width = canvas.clientWidth;
    if (!width) return;
    const words = text.split(' ');
    const lines = dissolve ? [] : width >= 720 ? [text] : words;
    const longest = Math.max(0, ...lines.map((l) => l.length * 6 - 1));
    cols = Math.max(longest + (width >= 720 ? 14 : 4), Math.ceil(width / (dissolve ? 16 : 18)));
    rows = dissolve ? ABOVE + BELOW : lines.length * 9 + (width >= 720 ? 10 : 12);
    const scale = Math.min(2, devicePixelRatio || 1);
    pitch = (width / cols) * scale;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(pitch * rows);
    canvas.style.height = `${canvas.height / scale}px`;
    if (dissolve) canvas.style.top = `${(-ABOVE * pitch) / scale}px`;

    const n = cols * rows;
    base = new Uint8Array(n);
    from = new Uint8Array(n);
    to = new Uint8Array(n);
    pokeColor = new Uint8Array(n);
    progress = new Float32Array(n).fill(1);
    poked = new Float64Array(n);
    const top = Math.round((rows - (lines.length * 9 - 2)) / 2);
    lines.forEach((line, l) => {
      const left = Math.round((cols - (line.length * 6 - 1)) / 2);
      [...line].forEach((char, c) => FONT[char]?.forEach((bits, y) => {
        for (let x = 0; x < 5; x++) if (bits & (16 >> x)) base[(top + l * 9 + y) * cols + left + c * 6 + x] = l === 0 && c < highlight ? 2 + vivid[(c + 1) % vivid.length] : 1;
      }));
    });
    if (still) to.set(base);
    if (dissolve) { front = frontRow(); wake(); } else wave(0, rows / 2, 22);
  }

  // How far the colour band has travelled, in rows. It enters with the canvas and leaves as the tray fills the screen.
  function frontRow() {
    const box = canvas.getBoundingClientRect();
    return ((innerHeight - box.top) / (box.height + innerHeight * 0.45)) * (rows + 12) - 6;
  }
  function sweep() {
    const next = frontRow();
    const [lo, hi] = next > front ? [front, next] : [next, front];
    front = next;
    const now = performance.now();
    for (let i = 0; i < base.length; i++) {
      const x = i % cols, y = Math.floor(i / cols);
      const reach = y + 2.4 * Math.sin(x * 0.31) + 1.8 * Math.sin(x * 0.12 + 2);
      if (reach < lo || reach >= hi) continue;
      const lane = ((x + Math.sin(y * 1.7) * 1.2) / cols) * colors.length;
      poke(i, 2 + Math.max(0, Math.min(colors.length - 1, Math.floor(lane))), now + 420);
    }
    wake();
  }

  // A ring of colour that travels outwards. Pass speed 0 dots away for an instant patch.
  function wave(cx, cy, msPerDot) {
    if (still) return wake();
    const now = performance.now();
    const color = 2 + Math.floor(Math.random() * colors.length);
    for (let i = 0; i < base.length; i++) {
      const d = Math.hypot((i % cols) - cx, Math.floor(i / cols) - cy);
      waves.push([now + d * msPerDot, i, color]);
    }
    waves.sort((a, b) => a[0] - b[0]);
    wake();
  }
  const waves = [];

  function poke(i, color, until) {
    pokeColor[i] = color;
    poked[i] = until;
  }

  function draw(now) {
    frame = 0;
    if (!visible || !base) return;
    const step = Math.min(1, Math.max(8, now - before) / FLIP_MS);
    before = now;
    // Stays pending while off screen, so the last read always happens after the fade
    const fading = now < themeUntil;
    if (themeUntil) { readTheme(); if (!fading) themeUntil = 0; }
    let done = 0;
    while (done < waves.length && waves[done][0] <= now) {
      const [, i, color] = waves[done++];
      poke(i, color, now + 260);
    }
    if (done) waves.splice(0, done);

    let live = waves.length > 0 || fading;
    const faces = theme.map(() => new Path2D());
    for (let i = 0; i < base.length; i++) {
      const isPoked = poked[i] > now;
      const want = isPoked ? pokeColor[i] : base[i];
      if (progress[i] >= 1 && to[i] !== want) {
        from[i] = to[i];
        to[i] = want;
        progress[i] = 0;
      }
      if (progress[i] < 1) progress[i] = Math.min(1, progress[i] + step);
      if (isPoked || progress[i] < 1) live = true;
      // Discs in the dissolve grow row by row until they overlap into one solid field
      const x = ((i % cols) + 0.5) * pitch;
      const y = (Math.floor(i / cols) + 0.5) * pitch;
      const squash = Math.max(0.1, Math.abs(Math.cos(progress[i] * Math.PI)));
      const side = progress[i] < 0.5 ? from[i] : to[i];
      const face = faces[side];
      let r = pitch * 0.42;
      if (dissolve) {
        const row = Math.floor(i / cols);
        r = pitch * 0.74 * Math.min(1, (row + 0.6) / (ABOVE - 2)) ** 0.85;
        if (row >= FADE) {
          // The neutral field stays put behind the coloured discs, so flips never punch holes in it
          if (row < ABOVE) {
            faces[0].moveTo(x + r, y);
            faces[0].arc(x, y, r, 0, Math.PI * 2);
          }
          if (side === 0) continue;
          r *= Math.max(0, 1 - (row - FADE) / (rows - FADE)) ** 0.8;
        }
      }
      face.moveTo(x + r, y);
      face.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    faces.forEach((path, i) => { ctx.fillStyle = theme[i]; ctx.fill(path); });
    if (live) wake();
  }
  function wake() { if (!frame) frame = requestAnimationFrame(draw); }

  const at = (event) => {
    const box = canvas.getBoundingClientRect();
    return [((event.clientX - box.x) / box.width) * cols, ((event.clientY - box.y) / box.height) * rows];
  };
  canvas.addEventListener('pointermove', (event) => {
    if (!base) return;
    const [px, py] = at(event);
    const now = performance.now();
    const color = 2 + (Math.floor(px / 7) % Math.max(1, colors.length));
    for (let y = Math.max(0, Math.floor(py - 3)); y < Math.min(rows, py + 3); y++) {
      for (let x = Math.max(0, Math.floor(px - 3)); x < Math.min(cols, px + 3); x++) {
        const d = Math.hypot(x + 0.5 - px, y + 0.5 - py);
        if (d < 2.5) poke(y * cols + x, color, now + 700 + d * 140);
      }
    }
    wake();
  });
  canvas.addEventListener('click', (event) => wave(...at(event), 16));
  if (dissolve && !still) addEventListener('scroll', () => { if (visible && base) sweep(); }, { passive: true });
  // The colours fade in CSS, so keep reading them until the fade is over
  addEventListener('themechange', () => { themeUntil = performance.now() + 500; wake(); });

  readTheme();
  let lastWidth = 0;
  new ResizeObserver(() => {
    if (canvas.clientWidth === lastWidth) return;
    lastWidth = canvas.clientWidth;
    waves.length = 0;
    layout();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); }).observe(canvas);
}

document.querySelectorAll('[data-board], [data-dissolve]').forEach(start);
