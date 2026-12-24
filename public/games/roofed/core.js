/* Shared pieces: numbers, saving, the sound switch, particles. */
window.G = window.G || {};
{
const G = window.G;
G.TAU = Math.PI * 2;
G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
G.mix = (a, b, u) => a + (b - a) * u;
G.sm = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
G.rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
G.pick = a => a[Math.floor(Math.random() * a.length)];
G.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
G.fmt = n => {
  if (!isFinite(n)) return 'lots';
  if (n < 0) return '-' + G.fmt(-n);
  if (n < 10 && n % 1 > .04) return n.toFixed(1);
  if (n < 1000) return String(Math.floor(n));
  const e = Math.floor(Math.log10(n) / 3);
  if (e >= SUF.length) return n.toExponential(2).replace('e+', 'e');
  const v = n / Math.pow(1000, e);
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)) + SUF[e];
};

/* ---- saving (this browser only) ---- */
G.save = (k, v) => { try { localStorage.setItem('roofed.' + k, JSON.stringify(v)); } catch (e) { /* private window */ } };
G.load = k => { try { return JSON.parse(localStorage.getItem('roofed.' + k)); } catch (e) { return null; } };

/* ---- sound: only the switch lives here. sound.js plays the recordings and fills in note, chord and thump ---- */
const snd = G.snd = { on: G.load('sound') !== false, ac: null, note() {}, chord() {}, thump() {} };
snd.wake = () => {
  if (!snd.on) return;
  try { if (!snd.ac) snd.ac = snd.early || new (window.AudioContext || window.webkitAudioContext)(); if (snd.ac.state === 'suspended') snd.ac.resume(); } catch (e) { snd.on = false; }
};

/* ---- effects: floating numbers, bits, shake, hit-stop, impact flash ---- */
G.Fx = class {
  constructor() { this.txt = []; this.bits = []; this.rings = []; this.shake = 0; this.stop = 0; this.flash = 0; this.burst = null; }
  say(s, x, y, o = {}) { if (o.big) this.txt = this.txt.filter(p => !p.big || Math.abs(p.y - y) > (p.size + (o.size || 17)) * .55); if (this.txt.length > 42) this.txt.shift(); this.txt.push({ s, x, y, t: 0, life: o.life || .9, size: o.size || 17, col: o.col || null, big: !!o.big, rot: o.rot || 0, vy: o.vy == null ? -46 : o.vy }); }
  spray(x, y, n, col, sp = 220, size = 3) { for (let i = 0; i < n && this.bits.length < 260; i++) { const a = G.rnd(G.TAU), v = G.rnd(.3, 1) * sp; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, t: 0, life: G.rnd(.3, .75), col, r: G.rnd(.5, 1) * size }); } }
  ring(x, y, col, r = 60, w = 4) { this.rings.push({ x, y, col, r, w, t: 0, life: .4 }); }
  hit(stop, shake) { if (G.calm) return; this.stop = Math.max(this.stop, stop); this.shake = Math.max(this.shake, shake); }
  impact(x, y, dur = .16) { this.burst = { x, y, seed: Math.random() * 1e4 | 0, t: 0, dur }; }
  step(dt) {
    this.shake *= Math.pow(.002, dt);
    for (const k of ['txt', 'bits', 'rings']) this[k] = this[k].filter(p => (p.t += dt) < p.life);
    for (const p of this.txt) { p.y += p.vy * dt; p.vy *= Math.pow(.08, dt); }
    for (const p of this.bits) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.vx *= Math.pow(.3, dt); }
    if (this.burst && (this.burst.t += dt) > this.burst.dur) this.burst = null;
  }
  draw(c, fg, bg) {
    for (const p of this.rings) { const u = p.t / p.life; c.globalAlpha = 1 - u; c.strokeStyle = p.col || fg; c.lineWidth = p.w * (1 - u) + .5; c.beginPath(); c.arc(p.x, p.y, p.r * (1 - Math.pow(1 - u, 3)), 0, G.TAU); c.stroke(); }
    for (const p of this.bits) { c.globalAlpha = 1 - p.t / p.life; c.fillStyle = p.col || fg; c.beginPath(); c.arc(p.x, p.y, p.r, 0, G.TAU); c.fill(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const p of this.txt) {
      const u = p.t / p.life, pop = p.big ? 1 + .5 * Math.max(0, 1 - p.t / .1) : 1 + .25 * Math.max(0, 1 - p.t / .08);
      c.save(); c.globalAlpha = u > .65 ? (1 - u) / .35 : 1; c.translate(p.x, p.y); c.rotate(p.rot); c.scale(pop, pop);
      c.font = `${p.size}px ${G.DISPLAY}`;
      c.strokeStyle = bg; c.lineWidth = Math.max(3, p.size * .2); c.strokeText(p.s, 0, 0);
      c.fillStyle = p.col || fg; c.fillText(p.s, 0, 0); c.restore();
    }
    c.globalAlpha = 1;
  }
  /* Manga focus lines: thin, uneven, black and white only. */
  lines(c, W, H, fg) {
    const b = this.burst; if (!b) return;
    let s = b.seed + Math.floor(b.t * 24); const r = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
    const far = Math.hypot(W, H); c.fillStyle = fg;
    for (let i = 0; i < 64; i++) {
      const a = r() * G.TAU, w = .002 + r() * r() * .011, n = far * (.13 + r() * .2);
      c.beginPath(); c.moveTo(b.x + Math.cos(a) * n, b.y + Math.sin(a) * n);
      c.lineTo(b.x + Math.cos(a - w) * far, b.y + Math.sin(a - w) * far); c.lineTo(b.x + Math.cos(a + w) * far, b.y + Math.sin(a + w) * far); c.fill();
    }
  }
};
G.DISPLAY = '"Dela Gothic One", "Arial Black", sans-serif';
G.BODY = '"Atkinson Hyperlegible", "Segoe UI", sans-serif';
}
