// A board of two-sided discs. data-board="TEXT" spells the text in ink.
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
// The page has no colour of its own, so the waves are greys that show on light and dark
const colors = ['#6b6b6b', '#8c8c8c', '#adadad', '#cfcfcf', '#adadad', '#8c8c8c'];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function start(canvas) {
  const ctx = canvas.getContext('2d');
  const text = (canvas.dataset.board ?? '').toUpperCase();
  let cols, rows, pitch, base, from, to, progress, poked, pokeColor;
  let theme, themeUntil = 0, frame = 0, visible = true, before = 0;

  const readTheme = () => {
    const css = getComputedStyle(canvas);
    theme = [css.getPropertyValue('--dot'), css.getPropertyValue('--ink'), ...colors];
  };

  function layout() {
    const width = canvas.clientWidth;
    if (!width) return;
    const words = text.split(' ');
    const lines = width >= 720 ? [text] : words;
    const longest = Math.max(0, ...lines.map((l) => l.length * 6 - 1));
    cols = Math.max(longest + (width >= 720 ? 14 : 4), Math.ceil(width / 18));
    rows = lines.length * 9 + (width >= 720 ? 2 : 4);
    const scale = Math.min(2, devicePixelRatio || 1);
    pitch = (width / cols) * scale;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(pitch * rows);
    canvas.style.height = `${canvas.height / scale}px`;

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
        for (let x = 0; x < 5; x++) if (bits & (16 >> x)) base[(top + l * 9 + y) * cols + left + c * 6 + x] = 1;
      }));
    });
    if (still) to.set(base);
    wave(0, rows / 2, 22);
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
    const ms = Math.min(50, Math.max(8, now - before));
    const step = Math.min(1, ms / FLIP_MS);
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
      const x = ((i % cols) + 0.5) * pitch;
      const y = (Math.floor(i / cols) + 0.5) * pitch;
      const squash = Math.max(0.1, Math.abs(Math.cos(progress[i] * Math.PI)));
      const side = progress[i] < 0.5 ? from[i] : to[i];
      const face = faces[side];
      const r = pitch * 0.42;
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

document.querySelectorAll('[data-board]').forEach(start);
