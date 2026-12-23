// The dots behind everything. A wave crosses them on load and on scroll, and rings run out from
// whichever cartridge is picked up.
const canvas = document.querySelector('[data-field]');
const ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PITCH = 24, SMALL = 1.7, BIG = 5.4;
const rings = [];
let width = 0, height = 0, scale = 1, colors = [], frame = 0, before = 0, themeUntil = 0, roll = 0, phase = 0, held = false;

const readTheme = () => {
  const css = getComputedStyle(canvas);
  colors = [css.getPropertyValue('--dot'), css.getPropertyValue('--wave')];
};

function draw(now) {
  frame = 0;
  if (held) return;
  const ms = Math.min(50, now - before);
  before = now;
  if (themeUntil) { readTheme(); if (now > themeUntil) themeUntil = 0; }
  for (let i = rings.length - 1; i >= 0; i--) {
    rings[i].r += ms * rings[i].speed;
    if (rings[i].r > rings[i].reach) rings.splice(i, 1);
  }
  roll = roll < 0.01 ? 0 : roll * 0.996 ** ms;
  phase += ms * 0.006;

  const calm = new Path2D(), raised = new Path2D();
  for (let y = PITCH / 2; y < height; y += PITCH) {
    for (let x = PITCH / 2; x < width; x += PITCH) {
      let lift = roll && roll * Math.max(0, Math.sin(x * 0.011 + Math.sin(y * 0.013) - phase)) ** 3;
      for (const ring of rings) {
        const off = (Math.hypot(x - ring.x, y - ring.y) - ring.r) / ring.band;
        if (off > -2.4 && off < 2.4) lift += ring.power * (1 - ring.r / ring.reach) * Math.exp(-off * off);
      }
      const r = SMALL + (BIG - SMALL) * Math.min(1, lift);
      const path = lift > 0.12 ? raised : calm;
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, 7);
    }
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = colors[0];
  ctx.fill(calm);
  ctx.fillStyle = colors[1];
  ctx.fill(raised);
  if (rings.length || roll || themeUntil) wake();
}
function wake() {
  if (frame || held) return;
  if (performance.now() - before > 100) before = performance.now();
  frame = requestAnimationFrame(draw);
}

// The dots stand still while a game is being opened or played
export function hold(on) {
  held = on;
  rings.length = roll = 0;
  wake();
}

function ring(x, y, power = 0.8, speed = 0.9, reach = 760, band = 34) {
  if (still) return;
  rings.push({ x, y, r: 0, power, speed, reach, band });
  if (rings.length > 6) rings.shift();
  wake();
}

new ResizeObserver(() => {
  if (!canvas.clientWidth) return;
  const first = !width;
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  scale = Math.min(2, devicePixelRatio || 1);
  canvas.width = width * scale;
  canvas.height = height * scale;
  if (first) { readTheme(); ring(-120, height + 160, 1.3, 1.15, Math.hypot(width, height) + 500, 80); }
  wake();
}).observe(canvas);
addEventListener('themechange', () => { themeUntil = performance.now() + 500; wake(); });
for (const type of ['scroll', 'wheel']) addEventListener(type, () => { if (!still) { roll = 0.8; wake(); } }, { passive: true });

for (const game of document.querySelectorAll('.game')) {
  const answer = () => {
    const box = game.getBoundingClientRect();
    ring(box.x + box.width / 2, box.y + box.height / 2);
  };
  game.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && answer());
  game.addEventListener('focus', () => game.matches(':focus-visible') && answer());
}
