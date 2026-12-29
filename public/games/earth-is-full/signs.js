// The interface, as real objects: wooden signs that hang, stand, swing, get hit, and collect snow. Lit by the same light as the toys.
// Everything is in css pixels, measured from the middle of the screen, up is positive. The page keeps invisible real buttons on top.
import { Toy, ball, slab, turn, ring, can, shift, join, spin } from './shapes.js';
const { sin, cos, PI, abs, min, max, ceil, round, exp, random } = Math;
const col = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255), mix = (a, b, t) => a + (b - a) * t;
export const CREAM = col('#fdeec8'), YELLOW = col('#f7bd3c'), BURNT = col('#2b1409'), PAINT = [...col('#f5b52e'), 1];
const font = (px, bold = true) => `${bold ? 700 : 400} ${px}px Park, "Trebuchet MS", sans-serif`, THICK = 13; let RES = 2; // dots per pixel of the lettering
const pen = document.createElement('canvas').getContext('2d');
const wide = (t, f) => { pen.font = f; return pen.measureText(t).width; };
// Break text into lines that fit, then even the lines out.
function wrap(text, f, most) {
  const words = text.split(' '), go = (w) => { const out = ['']; for (const q of words) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${q}` : q; if (wide(t, f) > w && out[out.length - 1]) out.push(q); else out[out.length - 1] = t; } return out; };
  let best = go(most); for (let w = most - 8; w > 60; w -= 8) { const t = go(w); if (t.length > best.length || t.some((l) => wide(l, f) > w)) break; best = t; } return best;
}
const seeded = (s) => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
// The outline of a hand-sawn plank. arrow: how far the right end comes to a point.
function sawn(w, h, seed, arrow = 0) {
  const r = seeded(seed * 97 + w * 3 + h), a = w / 2, b = h / 2, R = 1.3, j = (v = R) => (r() - .5) * 2 * v, p = [], n = max(3, round(w / 34)), right = a - arrow;
  p.push([-a + 3, -b + j(.5)]); for (let k = 1; k < n; k++) p.push([mix(-a, right, k / n) + j(5), -b + j()]); p.push([right - 3, -b + j(.5)]);
  if (arrow) p.push([a - 3, -3.5], [a, 0], [a - 3, 3.5]); else p.push([a + j(.6), -b + 3], [a + j(1.6), j(b * .4)], [a + j(.6), b - 3]);
  p.push([right - 3, b + j(.5)]); for (let k = n - 1; k > 0; k--) p.push([mix(-a, right, k / n) + j(5), b + j()]); p.push([-a + 3, b + j(.5)], [-a + j(.6), b - 3], [-a + j(1.6), j(b * .4)], [-a + j(.6), -b + 3]);
  return p;
}
// Which part of the wood picture a plank is cut from, so no plank crosses the picture's edge.
const grainAt = (w, h, seed) => { const a = min(.5, (w / 2 + 10) / 760), b = min(.5, (h / 2 + 16) / 439); return [mix(a, 1 - a, .39 * seed % 1), mix(b, 1 - b, .62 * seed % 1)]; };
const spring = (o, to, dt, stiff = 90, damp = 7) => { o.v += ((to - o.a) * stiff - o.v * damp) * dt; o.a += o.v * dt; };

export class Signs {
  // world: { thud(x, y, power), knock(power), calm() }
  constructor(stage, world) {
    this.stage = stage; this.world = world; this.meshes = new Map(); this.W = this.H = 0; this.t = 0; this.snow = 0; this.snowing = false; this.wind = 0; this.all = [];
    this.hud = { key: '', text: '', combo: '', swing: { a: 0, v: 0 }, tip: { a: 0, v: 0 }, y: 0, vy: 0, broken: 0, pop: 0 };
    this.sound = { on: true, swing: { a: 0, v: 0 }, push: { a: 0, v: 0 } }; this.mark = { n: '', a: 0, show: 0, pop: 0, x: 0, y: 0, r: 60 };
    this.words = this.stand(); this.board = this.stand(); const i = new Image(); i.onload = () => { stage.ink(stage.wood, i, true); }; i.src = '../games/earth-is-full/art/wood.webp';
  }
  mesh(k, f) { let m = this.meshes.get(k); if (!m) { m = this.stage.mesh(f()); this.meshes.set(k, m); } return m; }
  plankMesh(w, h, seed, arrow) { return this.mesh(`p${w}|${h}|${seed}|${arrow || 0}`, () => new Toy().add(slab(sawn(w, h, seed, arrow), THICK, 2.6), '#ffffff')); }
  // Draw letters for a sign. Red is the first colour, green the second.
  face(o, w, h, draw) { const c = o.cv ||= document.createElement('canvas'), x = c.getContext('2d'); c.width = round(w * RES); c.height = round(h * RES); x.setTransform(RES, 0, 0, RES, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = '#f00'; x.textBaseline = 'alphabetic'; draw(x, w, h); o.ink = this.stage.ink(o.ink, c); }
  // One plank with writing on it. rows: [text, size, bold, green?]
  plank({ rows = [], w = 0, h = 0, padx = 22, pady = 13, align = 'center', frame, seed = 1, arrow = 0, gap = 1.12, ...o }) {
    let tall = 0, broad = 0; for (const q of rows) { q.w = wide(q[0], font(q[1], q[2])); broad = max(broad, q.w); tall += q[1] * gap; } w = ceil(max(w, broad + padx * 2) / 8) * 8; h = ceil(max(h, tall + pady * 2) / 4) * 4;
    const P = { w, h, seed, arrow, wob: { a: 0, v: 0 }, push: { a: 0, v: 0 }, x: 0, y: 0, z: 0, tilt: 0, ...o }; P.mesh = this.plankMesh(w, h, seed, arrow);
    if (rows.length) this.face(P, w, h, (x) => {
      if (frame) { x.lineWidth = 1.6; x.strokeRect(8, 8, w - 16, h - 16); } let y = (h - tall) / 2; for (const q of rows) { x.font = font(q[1], q[2]); x.fillStyle = q[3] ? '#0f0' : '#f00'; x.fillText(q[0], align === 'left' ? padx : (w - arrow * .6) / 2 - q.w / 2, y + q[1] * (gap * .5 + .345)); y += q[1] * gap; }
    }); return P;
  }
  // Draw a plank with its shadow and nails. at: where and how its sign is standing.
  putPlank(P, at, z = 0) {
    const S = this.stage, rot = [at.rx || 0, at.ry || 0, (at.rz || 0) + P.tilt + P.wob.a], m = spin([at.rx || 0, at.ry || 0, at.rz || 0]), q = [P.x, P.y, P.z + z - P.push.a * 7], x = at.x + m[0] * q[0] + m[3] * q[1] + m[6] * q[2], y = at.y + m[1] * q[0] + m[4] * q[1] + m[7] * q[2], Z = m[2] * q[0] + m[5] * q[1] + m[8] * q[2], s = 1 - P.push.a * .035, seed = P.seed;
    S.put(P.mesh, { x, y: y - P.push.a * 3, z: Z, size: s, rot, pat: 10, board: [P.w, P.h, ...grainAt(P.w, P.h, seed)], face: THICK / 2, ink: P.ink, pen: P.pen || CREAM, pen2: P.pen2 || YELLOW, paint: P.paint });
    const lift = (at.lift ?? 1) * (1 - P.push.a * .7), soft = 7 + 9 * lift; S.put(this.quad(), { x: x + 5 * lift, y: y - 5 - 11 * lift, z: Z - THICK / 2 - 1, size: [P.w - P.arrow * .5 + soft * 2, P.h + soft * 2, 1], rot, pat: 12, board: [P.w - P.arrow * .5, P.h, soft, 4], alpha: .58 });
    for (const [a, b] of P.nails || []) { const c = cos(rot[2]), d = sin(rot[2]); S.put(this.nail(), { x: x + a * c - b * d, y: y + a * d + b * c, z: Z + THICK / 2, size: 2.9, rot }); }
    if (this.snow > .02 && P.snow) S.put(this.cap(P.w, seed), { x: x - sin(rot[2]) * (P.h / 2 - 1), y: y + cos(rot[2]) * (P.h / 2 - 1), z: Z, size: [1, this.snow, 1], rot });
    return [x, y, Z];
  }
  quad() { return this.mesh('quad', () => { const t = new Toy(); t.add({ p: [-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], i: [0, 1, 2, 0, 2, 3] }, '#ffffff'); return t; }); }
  nail() { return this.mesh('nail', () => new Toy().add(ball(1, 12, 1, .6), '#9a9aa4', undefined, undefined, .9)); }
  cap(w, seed) { return this.mesh(`c${w}|${seed}`, () => { const r = seeded(seed * 31 + w), n = max(4, round(w / 22)), p = [[-w / 2 + 2, -2], [w / 2 - 2, -2]]; for (let k = n; k >= 0; k--) p.push([mix(-w / 2 - 1, w / 2 + 1, k / n), (k === 0 || k === n ? 3 : 7 + r() * 6)]); return new Toy().add(slab(p, THICK + 7, 3), '#ffffff', undefined, undefined, .25); }); }
  chain() { return this.mesh('chain', () => { const t = new Toy(); for (let k = 0; k < 16; k++) t.add(ring(4.2, 1.35, 16, 8), '#6d6a72', [0, k * 6.3 + 4, 0], [0, k % 2 ? PI / 2 : .25, 0], .9, [.78, 1.12, 1]); return t; }); }
  slice() { return this.mesh('slice', () => { const N = 64, p = []; for (let k = 0; k < N; k++) { const a = k / N * PI * 2, r = 1 + .013 * sin(a * 5 + 1) + .01 * sin(a * 11); p.push([cos(a) * r, sin(a) * r]); } return new Toy().add(slab(p, .16, .035), '#ffffff'); }); }
  post(h) { return this.mesh(`post${h}`, () => new Toy().add(can(8.5, h, 8, 16, 2.5), '#ffffff')); }

  // ---------- Signs on two posts ----------
  stand() { return { planks: [], posts: [], up: false, y: 0, vy: 0, sway: { a: 0, v: 0 }, lean: { a: 0, v: 0 }, x: 0, base: 0, w: 0, h: 0, gone: true }; }
  // Drop a sign in from above, or change the writing on one that is already standing.
  plant(S, build) {
    const fresh = S.gone || S.leaving; for (const P of S.planks) if (P.ink) this.stage.g.deleteTexture(P.ink); S.build = build; this.lay(S); S.leaving = false; S.gone = false;
    if (this.world.calm()) { S.y = 0; S.up = true; return; }
    if (fresh) { S.y = this.H * .5 + 200; S.vy = -1500; S.up = false; S.sway.a = (random() - .5) * .1; S.sway.v = 0; } else { S.lean.v += 5; for (const P of S.planks) P.wob.v += (random() - .5) * 1.6; }
  }
  lay(S) { if (!S.build) return; const o = S.build(); S.planks = o.planks; S.x = o.x; S.base = o.base; S.w = o.w; S.h = o.h; S.posts = o.posts; S.done = o.done; }
  pull(S) { if (S.gone || S.leaving) return; if (this.world.calm()) { S.gone = true; return; } S.leaving = true; S.vy = 160; }
  moveStand(S, dt) {
    if (S.gone) return;
    if (S.leaving) { S.vy -= 5200 * dt; S.y += S.vy * dt; S.sway.a += dt * .25; if (S.y < -S.h - 90) { S.gone = true; S.leaving = false; } }
    else if (!S.up) { S.vy -= 5200 * dt; S.y += S.vy * dt; if (S.y <= 0) { S.y = 0; S.up = true; S.lean.v = 1.6; for (const P of S.planks) P.wob.v = (random() < .5 ? -1 : 1) * (.5 + random() * .9); this.world.thud(S.x + this.W / 2, this.H / 2 - S.base, S.w); this.jolt(.5, S); S.done?.(); } }
    spring(S.sway, this.wind * .006, dt, 130, 7); spring(S.lean, 0, dt, 150, 9); for (const P of S.planks) { spring(P.wob, 0, dt, 260, 9); spring(P.push, P.held ? 1 : 0, dt, 700, 32); }
  }
  putStand(S) {
    if (S.gone) return; const at = { x: S.x, y: S.base + S.y, rx: S.lean.a * .5, rz: S.sway.a, lift: .55 }, m = spin([at.rx, 0, at.rz]);
    for (const [x, h] of S.posts) { const y = h / 2 - 60, q = [x, y, -17]; this.stage.put(this.post(h), { x: at.x + m[0] * q[0] + m[3] * q[1], y: at.y + m[1] * q[0] + m[4] * q[1], z: q[2], rot: [at.rx, 0, at.rz], pat: 10, board: [0, 0, -.5, x > 0 ? .3 : .62], face: 30, pen: CREAM }); this.stage.put(this.quad(), { x: at.x + m[0] * q[0] + m[3] * q[1] + 5, y: at.y + m[1] * q[0] + m[4] * q[1] - 6, z: -27, size: [36, h + 20, 1], rot: [at.rx, 0, at.rz], pat: 12, board: [16, h, 10, 4], alpha: .5 }); }
    for (const P of S.planks) { const [x, y, z] = this.putPlank(P, at); P.top?.(x, y + P.h / 2, z + 4, P); }
  }
  // The sign that says where you are: a big plank, and a small one under it.
  say(big, small, gift) {
    const S = this.words; if (!S.gone && !S.leaving && S.key === `${big}|${small}`) return; S.key = `${big}|${small}`;
    this.plant(S, () => {
      const W = this.W, H = this.H, land = W >= 560 && W > H, low = H <= 480 && land, side = max(14, W >= 760 && !low ? 30 : 16), most = land ? min(430, low ? max(262, W * .34) : W * .38) : min(520, W - side * 2), f1 = land ? (low ? 25 : min(42, max(26, W * .035))) * (gift ? .74 : 1) : min(46, max(28, W * .084)) * (gift ? .78 : 1), f2 = low ? 15 : W >= 760 && H > 480 ? 20 : 17.5;
      const r1 = wrap(big, font(f1), most - 72), r2 = small ? wrap(small, font(f2, false), most - 88) : [], broad = max(...r1.map((t) => wide(t, font(f1)) + 72), ...r2.map((t) => wide(t, font(f2, false)) + 80)); // both planks share the posts, so they are about as wide as each other and no nail lands on a letter
      const A = this.plank({ rows: r1.map((t) => [t, f1, true]), w: broad, padx: 36, pady: low ? 11 : 15, frame: true, seed: 3, gap: 1.06, snow: true, tilt: -.006 }), B = small ? this.plank({ rows: r2.map((t) => [t, f2, false]), padx: 36, pady: 9, seed: 5, gap: 1.2, tilt: .008, w: broad - 8 }) : null;
      const foot = low ? 12 : land ? 34 : 30, w = max(A.w, B?.w || 0), gapY = 5; let y = foot; if (B) { B.y = y + B.h / 2; y += B.h + gapY; } A.y = y + A.h / 2; y += A.h;
      const px = min(A.w, B?.w || 1e9) / 2 - 20, x = land ? -W / 2 + side + w / 2 : 0; for (const P of [A, B]) if (P) P.nails = [[-px, P.h * .27], [-px, -P.h * .27], [px, P.h * .27], [px, -P.h * .27]];
      return { planks: B ? [B, A] : [A], posts: [[-px, ceil((y + 72) / 8) * 8], [px, ceil((y + 72) / 8) * 8]], x, base: -H / 2, w, h: y + 20 };
    });
  }
  hush() { this.words.key = ''; this.pull(this.words); }
  // The notice board after a crash. o: { title, why, total, guide, share, ship(x, y, z), done }
  notice(o) {
    this.plant(this.board, () => {
      const W = this.W, H = this.H, land = W >= 560 && W > H, low = H <= 480 && land, B = land ? low ? max(300, W * .46) : min(440, W * .46) : min(W - 20, 440), tiny = !land && H < 600, ft = low ? 22 : min(34, max(25, B * .078)), fw = low ? 15 : 17.5, foot = low ? 6 : 16, gap = 5, U = [];
      const small = (t, seed, w) => this.plank({ rows: [[t, low ? 15 : 17, true]], w, h: 46, padx: 10, seed }), half = (B - gap) / 2, g = small(o.guide, 7, 0), s = small(o.share, 8, 0); if (g.w + s.w + gap > B) s.w = max(80, B - g.w - gap);
      const wide1 = round((B - gap) * .66 / 8) * 8, G = small(o.guide, 7, max(wide1, g.w)), Sh = small(o.share, 8, B - gap - max(wide1, g.w) - 7);
      const again = this.plank({ rows: [['Try again', low ? 24 : 29, true]], w: B, h: low ? 54 : 70, padx: 24, align: 'left', seed: 11, arrow: 36, paint: PAINT, pen: BURNT, tilt: .006, top: (x, y, z, P) => o.ship(x + P.w / 2 - (low ? 74 : 84), y - P.h / 2, z, P) });
      const info = this.plank({ rows: [...wrap(o.why, font(fw, false), B - 76).map((t) => [t, fw, false]), ...wrap(o.total, font(fw), B - 76).map((t) => [t, fw, true, true])], w: B - 8, pady: low ? 8 : 11, seed: 4, gap: 1.22, tilt: -.004 });
      const head = this.plank({ rows: wrap(o.title, font(ft), B - 80).map((t) => [t, ft, true]), w: B, padx: 24, pady: low ? 9 : tiny ? 12 : 16, frame: true, seed: 2, gap: 1.06, snow: true, tilt: .003 });
      let y = foot; G.y = Sh.y = y + 23; G.x = -B / 2 + G.w / 2; Sh.x = G.x + G.w / 2 + gap + Sh.w / 2; y += 46 + gap; again.y = y + again.h / 2; y += again.h + (low ? 12 : 16); info.y = y + info.h / 2; y += info.h + gap; head.y = y + head.h / 2; y += head.h;
      const px = B / 2 - 24; for (const P of [info, head]) P.nails = [[-px, P.h * .3], [-px, -P.h * .3], [px, P.h * .3], [px, -P.h * .3]]; again.nails = [[-px + 11, again.h * .3], [-px + 11, -again.h * .3], [px - 20, 0]]; G.nails = [[-G.w / 2 + 9, 0]]; Sh.nails = [[Sh.w / 2 - 9, 0]];
      this.buttons = { again, mess: G, share: Sh }; const x = land ? -W / 2 + 14 + B / 2 : 0;
      return { planks: [G, Sh, again, info, head], posts: [[-px, ceil((y + 78) / 8) * 8], [px, ceil((y + 78) / 8) * 8]], x, base: -H / 2, w: B, h: y + 18, done: o.done };
    });
  }
  // Where the real button for a plank goes, in page pixels.
  rect(P, S = this.board) { return { left: this.W / 2 + S.x + P.x - P.w / 2, top: this.H / 2 - S.base - P.y - P.h / 2, width: P.w, height: P.h }; }

  // ---------- Hanging things ----------
  score(text, combo) {
    const h = this.hud, big = this.W >= 760 && this.H > 480, f = big ? 34 : 26, key = `${text}|${combo}|${f}|${this.loaded}`; if (key === h.key) return; if (combo !== h.combo && combo) { h.pop = 1; h.tip.v += 3.2; } h.key = key; h.combo = combo;
    const a = wide(text, font(f)), fc = f * .8, b = combo ? wide(combo, font(fc)) + f * .42 : 0, w = ceil(max(a + b + 34, 92) / 24) * 24, H = round(f * 1.24 / 2 + 11) * 2; h.w = w; h.h = H; h.f = f;
    this.face(h, w, H, (x) => { const l = (w - a - b) / 2, y = H / 2 + f * .345; x.font = font(f); x.fillText(text, l, y); if (combo) { x.fillStyle = '#0f0'; x.font = font(fc); x.fillText(combo, l + a + f * .42, y); } });
  }
  count(n) { const m = this.mark; if (n === m.n) return; const first = m.n === ''; m.n = n; m.pop = 1; if (first || this.world.calm()) this.drawMark(); else { m.turn = 1; m.due = true; } }
  drawMark() { const m = this.mark; m.due = false; this.face(m, 210, 210, (x) => { x.textAlign = 'center'; x.font = font(m.n.length > 2 ? 78 : 104); x.fillText(m.n, 105, 127); x.font = font(30); x.fillText('to go', 105, 164); x.lineWidth = 5; x.beginPath(); x.arc(105, 105, 86, 0, 7); x.stroke(); }); }
  speaker(on) { const s = this.sound; s.on = on; this.face(s, 64, 64, (x) => { x.translate(12, 12); x.scale(1.67, 1.67); x.lineWidth = 2.3; x.lineCap = x.lineJoin = 'round'; const a = new Path2D('M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z'); x.fill(a); x.stroke(a); x.stroke(new Path2D(on ? 'M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11' : 'M16 9.5l5 5M21 9.5l-5 5')); }); }
  // Something heavy happened: everything on a chain swings, everything nailed on rattles.
  jolt(p, but) { if (this.world.calm()) return; const d = random() < .5 ? -1 : 1; this.hud.swing.v += d * 1.5 * p; this.hud.tip.v += 3 * p; this.sound.swing.v -= d * 4 * p; for (const S of [this.words, this.board]) if (S !== but && !S.gone) { S.sway.v += d * .35 * p; for (const P of S.planks) P.wob.v += (random() - .5) * 2 * p; } if (p > .8) this.shed(); }
  shed() { if (this.snow > .3) this.fell = this.snow; this.snow *= .15; }
  snap() { if (!this.world.calm() && !this.hud.broken) { this.hud.broken = 1; this.hud.swing.v -= 2; } } // one chain breaks
  fall() { const h = this.hud; if (h.broken < 2) { h.broken = 2; h.vy = 120; } }
  hang() { const h = this.hud; if (h.broken) { h.broken = 0; h.swing.a = 0; h.swing.v = 0; h.y = this.world.calm() ? 0 : 130; h.vy = 0; } }

  update(dt, { wind = 0, snowing = false } = {}) {
    dt = min(dt, .05); this.t += dt; this.wind = wind; const calm = this.world.calm(), h = this.hud, s = this.sound, m = this.mark; this.snow = calm ? (snowing ? 1 : 0) : max(0, min(1, this.snow + (snowing ? dt * .09 : -dt * .7)));
    for (let left = dt; left > 1e-5; left -= 1 / 120) {
      const d = min(left, 1 / 120); this.moveStand(this.words, d); this.moveStand(this.board, d); if (calm) { h.y = h.broken > 1 ? 400 : 0; continue; }
      spring(h.swing, h.broken ? -1.02 : wind * .02 + sin(this.t * 1.1) * .008, d, h.broken ? 34 : 46, 1.9); spring(h.tip, 0, d, 90, 5); if (h.broken > 1) { h.vy -= 2600 * d; h.y += h.vy * d; } else if (h.y) { h.vy -= 3000 * d; h.y += h.vy * d; if (h.y < 0) { h.y = 0; h.vy = 0; h.tip.v += 5; h.swing.v += 1; } }
      spring(s.swing, -wind * .03 + sin(this.t * 1.3 + 2) * .012, d, 60, 2.4); spring(s.push, s.held ? 1 : 0, d, 700, 30);
    }
    h.pop = max(0, h.pop - dt * 4); m.pop = max(0, m.pop - dt * 4); m.show = calm ? (m.on ? 1 : 0) : mix(m.show, m.on ? 1 : 0, 1 - exp(-dt * 16)); if (m.turn > 0) { m.turn = max(0, m.turn - dt * 3.6); if (m.due && m.turn < .5) this.drawMark(); }
  }
  put(top = 0) {
    const S = this.stage, { W, H, hud: h, sound: s, mark: m } = this, big = W >= 760 && H > 480, side = big ? 30 : 16;
    if (m.show > .02 && m.ink) { // the marker nailed to the planet: it turns over when the number changes
      const flip = m.turn ? (1 - m.turn) * PI : 0, ry = flip > PI / 2 ? flip - PI : flip, r = m.r * m.show * (1 + .1 * m.pop); S.put(this.slice(), { x: m.x - W / 2, y: H / 2 - m.y, z: 20, size: [r, r, r], rot: [0, ry, 0], pat: 11, board: [2, 2, .3, 0], face: .08, ink: m.ink, pen: BURNT }); const q = r * .16; S.put(this.quad(), { x: m.x - W / 2 + q * .35, y: H / 2 - m.y - q, z: -r - 4, size: [(r * 2 * max(.1, cos(ry)) + q * 2), r * 2 + q * 2, 1], pat: 12, board: [r * 2 * max(.1, cos(ry)), r * 2, q, r * max(.1, cos(ry))], alpha: .62 });
    }
    if (h.ink && h.y > -H) { // the score, on two chains
      const py = H / 2 + 26 - top, cx = -W / 2 + side + h.w / 2, arm = h.w / 2 - 17, one = h.broken ? 1 : 0, a = h.swing.a, len = 26 + (big ? 58 : 50) + h.h / 2, at = { x: cx - (one ? arm : 0), y: py + h.y, rz: a, rx: h.tip.a * .5, lift: 1.5 };
      const P = { mesh: this.plankMesh(h.w, h.h, 6, 0), w: h.w, h: h.h, seed: 6, arrow: 0, x: one ? arm : 0, y: -len, z: 0, tilt: 0, wob: { a: 0 }, push: { a: 0 }, ink: h.ink, snow: true, nails: [[-arm, h.h / 2 - 7], [arm, h.h / 2 - 7]] }; this.putPlank(P, at); const M = spin([at.rx, 0, a]);
      for (const k of one ? [-1] : [-1, 1]) { const q = [P.x + k * arm, -len + h.h / 2 - 7, 2]; S.put(this.chain(), { x: at.x + M[0] * q[0] + M[3] * q[1], y: at.y + M[1] * q[0] + M[4] * q[1], z: 4, rot: [at.rx, 0, a * (one ? .25 : 1)] }); }
    }
    if (s.ink) { // sound on or off, on a short chain
      const r = 24, py = H / 2 + 26 - top, x = W / 2 - side - 25, a = s.swing.a, len = 26 + 14 + r, X = x + sin(a) * len, Y = py - cos(a) * len, z = 6 - s.push.a * 5, k = r * (1 - s.push.a * .07); s.at = [X + W / 2, H / 2 - Y];
      S.put(this.slice(), { x: X, y: Y, z, size: [k, k, 40], rot: [0, a * .8, a], pat: 11, board: [2, 2, .7, 0], face: .08, ink: s.ink, pen: BURNT }); S.put(this.chain(), { x: x + sin(a) * (len - r + 3), y: py - cos(a) * (len - r + 3), z: 2, rot: [0, 0, a] }); S.put(this.quad(), { x: X + 5, y: Y - 12, z: -30, size: [r * 2 + 28, r * 2 + 28, 1], pat: 12, board: [r * 2, r * 2, 14, r], alpha: .55 });
    }
    this.putStand(this.words); this.putStand(this.board);
  }
  resize(W, H, res) { if (W === this.W && H === this.H && res === RES) return; RES = res; this.W = W; this.H = H; this.hud.key = ''; this.redo(); }
  redo() { for (const S of [this.words, this.board]) if (!S.gone && !S.leaving && S.build) { for (const P of S.planks) if (P.ink) this.stage.g.deleteTexture(P.ink); this.lay(S); } if (this.mark.n !== '') this.drawMark(); this.speaker(this.sound.on); }
}
