// Loose parts you can drag and throw. They slide, bounce off the walls and knock each other.
// They start above the tray and slide in the first time it comes into view.
const tray = document.querySelector('.tray');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const parts = [...tray.querySelectorAll('.part')].map((el, i, all) => ({
  el, x: 0, y: 0, vx: 0, vy: 0, held: false,
  angle: ((i * 47) % 50) - 25,
  u: (i + 0.5) / all.length,
  v: [0.62, 0.8, 0.55, 0.78, 0.6, 0.82, 0.58][i % 7],
}));
let size = 0, width = 0, frame = 0, before = 0, arrived = still;
const DRAG = 0.955;

const place = (p) => { p.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.angle}deg)`; };

function wall(p) {
  const maxX = width - size, maxY = tray.clientHeight - size;
  if (p.x < 0 || p.x > maxX) { p.x = clamp(p.x, 0, maxX); p.vx *= -0.7; }
  if (p.entering && p.y < 0) return;
  if (p.y < 0 || p.y > maxY) { p.y = clamp(p.y, 0, maxY); p.vy *= -0.7; }
}

function collide() {
  const reach = size * 0.8;
  parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    if (d >= reach || a.entering || b.entering) return;
    const nx = dx / d, ny = dy / d, push = (reach - d) / 2;
    if (!a.held) { a.x -= nx * push; a.y -= ny * push; }
    if (!b.held) { b.x += nx * push; b.y += ny * push; }
    const hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (hit <= 0) return;
    if (!a.held) { a.vx -= hit * nx * 0.9; a.vy -= hit * ny * 0.9; }
    if (!b.held) { b.vx += hit * nx * 0.9; b.vy += hit * ny * 0.9; }
  }));
}

function tick(now) {
  const dt = Math.min(48, now - before) / 16.7;
  before = now;
  let live = false;
  for (const p of parts) {
    if (p.held) { live = true; continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.vx * dt * 0.5;
    p.vx *= DRAG ** dt;
    p.vy *= DRAG ** dt;
    if (Math.hypot(p.vx, p.vy) > 0.08) live = true;
    else { p.vx = p.vy = 0; p.entering = false; }
  }
  collide();
  parts.forEach((p) => { wall(p); place(p); });
  frame = live ? requestAnimationFrame(tick) : 0;
}
function wake() {
  if (frame) return;
  before = performance.now();
  frame = requestAnimationFrame(tick);
}

for (const p of parts) {
  let lastX, lastY, lastT;
  p.el.addEventListener('pointerdown', (e) => {
    p.el.setPointerCapture(e.pointerId);
    p.held = true;
    p.entering = false;
    p.vx = p.vy = 0;
    [lastX, lastY, lastT] = [e.clientX, e.clientY, e.timeStamp];
    wake();
  });
  p.el.addEventListener('pointermove', (e) => {
    if (!p.held) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY, dt = Math.max(4, e.timeStamp - lastT) / 16.7;
    [lastX, lastY, lastT] = [e.clientX, e.clientY, e.timeStamp];
    p.x += dx;
    p.y += dy;
    p.vx = clamp(p.vx * 0.4 + (dx / dt) * 0.6, -45, 45);
    p.vy = clamp(p.vy * 0.4 + (dy / dt) * 0.6, -45, 45);
    wall(p);
    place(p);
  });
  const release = (e) => {
    if (!p.held) return;
    p.held = false;
    if (still || e.timeStamp - lastT > 90) p.vx = p.vy = 0;
    wake();
  };
  p.el.addEventListener('pointerup', release);
  p.el.addEventListener('pointercancel', release);
  p.el.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way) return;
    e.preventDefault();
    if (still) { p.x += way[0] * 30; p.y += way[1] * 30; } else { p.vx += way[0] * 9; p.vy += way[1] * 9; }
    wake();
  });
}

new ResizeObserver(() => {
  if (tray.clientWidth === width) return;
  width = tray.clientWidth;
  size = parts[0]?.el.offsetWidth ?? 0;
  const small = width < 720;
  parts.forEach((p, i) => {
    p.x = (small ? ((i % 3) + 0.5) / 3 : p.u) * width - size / 2;
    p.y = (small ? 0.53 + Math.floor(i / 3) * 0.19 : p.v) * tray.clientHeight - size / 2;
    p.vx = p.vy = 0;
    wall(p);
    if (!arrived) { p.drop = p.y + size * 1.2; p.y -= p.drop; p.el.style.opacity = 0; }
    place(p);
  });
}).observe(tray);

// Each part gets just enough push to coast to its resting place
const arrival = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting || !width || arrived) return;
  arrived = true;
  arrival.disconnect();
  parts.forEach((p, i) => setTimeout(() => {
    p.el.style.opacity = 1;
    p.entering = true;
    p.vy = p.drop * -Math.log(DRAG);
    p.vx = (i % 2 ? 1 : -1) * 1.5;
    wake();
  }, i * 90));
}, { rootMargin: '0px 0px -22% 0px' });
arrival.observe(tray);
