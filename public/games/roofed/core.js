/* Shared pieces: numbers, saving, a small built-in synth (used until the sound files are in), particles. */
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

/* ---- sound: every touch is a note, so a long rally plays itself a tune ---- */
const SCALE = [0, 3, 5, 7, 10];
const snd = G.snd = { on: G.load('sound') !== false, ac: null, last: 0 };
snd.wake = () => {
  if (!snd.on) return;
  try {
    if (!snd.ac) {
      const ac = snd.ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); snd.out = ac.createGain(); snd.out.gain.value = .5;
      snd.out.connect(comp); comp.connect(ac.destination);
      const len = ac.sampleRate * .25, b = snd.noise = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (snd.ac.state === 'suspended') snd.ac.resume();
  } catch (e) { snd.on = false; }
};
const live = () => snd.on && snd.ac && snd.ac.state === 'running';
snd.note = (step, vol = .2, type = 'triangle', dur = .35) => {
  if (!live()) return;
  const ac = snd.ac, t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  const s = Math.max(0, Math.min(24, Math.round(step)));
  o.type = type; o.frequency.value = 220 * Math.pow(2, (SCALE[s % 5] + 12 * Math.floor(s / 5)) / 12);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g); g.connect(snd.out); o.start(t); o.stop(t + dur + .02);
};
snd.thump = (vol = .5, f = 150, noise = .3) => {
  if (!live()) return;
  const ac = snd.ac, t = ac.currentTime;
  if (t - snd.last < .018) return; snd.last = t;
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .35, t + .1);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .14);
  o.connect(g); g.connect(snd.out); o.start(t); o.stop(t + .16);
  if (noise > 0) {
    const n = ac.createBufferSource(), ng = ac.createGain(), lp = ac.createBiquadFilter();
    n.buffer = snd.noise; lp.type = 'bandpass'; lp.frequency.value = f * 9; lp.Q.value = .7;
    ng.gain.setValueAtTime(vol * noise, t); ng.gain.exponentialRampToValueAtTime(.001, t + .07);
    n.connect(lp); lp.connect(ng); ng.connect(snd.out); n.start(t); n.stop(t + .09);
  }
};
snd.chord = (root = 5) => [0, 2, 4, 7].forEach((s, i) => setTimeout(() => snd.note(root + s, .16, 'triangle', .7), i * 55));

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
