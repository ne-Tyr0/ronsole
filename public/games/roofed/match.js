/* RALLY LEAGUE: Endless Rally's growing rally inside The League's matches, on the arcade movement.
   Every touch feeds the pot and pays you; win the point and you bank the pot. Tap at the top of a jump: to hit, or to roof. */
{
const G = window.G, A = G.Arc, { TAU, clamp, mix, sm } = G, NET = 1.52, BR = .15, HALF = 4.6, TO = 5;
const ROLE = { H: 'Hitter', S: 'Setter', L: 'Digger', B: 'Blocker' };
const LADDER = { H: [['you', 10, 0], ['kidlat', 48, 260], ['tala', 260, 1.4e4], ['boom', 1500, 9e5], ['habagat', 9e3, 7e7]], S: [['jun', 10, 0], ['kamay', 60, 480], ['maestra', 1100, 4e5]], L: [['tito', 10, 0], ['bunso', 60, 420], ['lola', 1000, 3.6e5]], B: [['kuya', 10, 0], ['pinto', 70, 620], ['tore', 1300, 6e5]] };
const BALLX = [1, 2, 4, 8, 16, 32, 64, 128, 300], BALL$ = [0, 200, 3e3, 5e4, 7e5, 1e7, 1.6e8, 2.5e9, 4e10];
const HAIR = ['short', 'cap', 'bald', 'bun', 'spiky', 'band', 'pony', 'flat', 'afro', 'bowl', 'long'];
const CLUBS = [
  { n: 'Titos of Block 7', q: 'Knees: retired.', h: .98, j: 1.05, hair: [2, 1, 0, 2], kit: ['#e8e2d8', '#5c3b2a'], bg: 'gym' },
  { n: 'Office Interns', q: 'Here for the free shirts.', h: 1, j: 1.3, hair: [0, 9, 3, 5], kit: ['#9fd3e6', '#27384d'], bg: 'gym' },
  { n: 'Varsity Tryouts', q: 'Stretched for an hour.', h: 1.04, j: 1.5, hair: [4, 5, 6, 0], kit: ['#8fd694', '#1d4a35'], bg: 'gym' },
  { n: 'The Twin Towers', q: 'Nobody told them to stop growing.', h: 1.62, j: .8, hair: [9, 7, 9, 7], kit: ['#c9ccd6', '#3a3f55'], bg: 'arena' },
  { n: 'Night Shift', q: 'Forgot to pay the light bill.', h: 1.05, j: 1.55, hair: [4, 1, 5, 10], kit: ['#5d6b8c', '#1c2234'], bg: 'arena', dark: 1 },
  { n: 'The Ankle Biters', q: 'Small. Fast. Everywhere.', h: .56, j: 2.2, hair: [4, 4, 6, 4], kit: ['#ff8f6b', '#6d1f2b'], bg: 'arena' },
  { n: 'Moon Base Reserves', q: 'Hang time: yes.', h: 1.05, j: 2.3, hair: [2, 2, 5, 2], kit: ['#f3f4f8', '#7a8299'], bg: 'moon', g: 5.2 },
  { n: 'Mirror FC', q: 'You, but they practise.', mirror: 1, kit: ['#22305f', '#ffc832'], bg: 'arena' },
  { n: 'Upside Down Under', q: 'Gravity is their home court.', h: 1.03, j: 1.6, hair: [10, 8, 6, 1], kit: ['#ffd9a0', '#1f6a4a'], bg: 'gym', flip: 1 },
  { n: 'Event Horizon', q: 'They have never given a ball back.', h: 1.14, j: 1.9, hair: [10, 4, 3, 5], kit: ['#241a33', '#ff9d45'], bg: 'moon', dark: 1, g: 7.4 }
];
const club = n => { if (n < 10) return CLUBS[n]; const a = CLUBS[(n * 7) % 10], b = CLUBS[(n * 3 + 1) % 10]; return { ...a, n: a.n + ' ' + ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][Math.min(7, Math.floor(n / 10) - 1)], g: a.g || b.g, dark: a.dark || b.dark, flip: a.flip || b.flip, mirror: 0, bg: b.bg, h: b.h || a.h || 1.05, j: b.j || a.j || 1.5, hair: a.hair || b.hair || [4, 5, 6, 0] }; };
const oppPower = n => 7.5 * Math.pow(1.8, n), HOME = { H: [2.7, .75], S: [1.25, -.55], L: [3.7, .1], B: [.62, .25] };
const kmhText = v => v >= 1235 ? `MACH ${(v / 1235).toFixed(1)}` : `${v.toFixed(1)} km/h`;
const fresh = () => ({ cash: 0, stage: 0, fans: 12, sets: 0, roofs: 0, sign: { H: 'you', S: 'jun', L: 'tito', B: 'kuya' }, lv: { H: 1, S: 1, L: 1, B: 1 }, balls: ['worn'], ball: 'worn', seats: 0, best: 0, top: 0, pot: 0, earned: 0, time: 0 });

/* ---- world-space effects, so they stay put while the camera moves ---- */
class Wfx {
  constructor() { this.a = []; this.shake = 0; this.stop = 0; this.flash = null; }
  add(k, o) { this.a.push({ k, t: 0, life: .5, ...o }); if (this.a.length > 140) this.a.shift(); }
  hit(stop, shake) { this.stop = Math.max(this.stop, G.calm ? stop * .5 : stop); if (!G.calm) this.shake = Math.max(this.shake, shake); }
  step(dt) { this.shake *= Math.pow(.0015, dt); this.a = this.a.filter(e => (e.t += dt) < e.life); if (this.flash && (this.flash.t += dt) > this.flash.dur) this.flash = null; for (const e of this.a) if (e.k === 'dot') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy -= e.g * dt; if (e.y < .02) { e.y = .02; e.vy *= -.4; e.vx *= .6; } } }
  dust(x, z, n, f = 0) { for (let i = 0; i < n; i++) this.add('dot', { x: x + G.rnd(-.28, .28), z, y: G.rnd(.02, .12), vx: G.rnd(-1.6, 1.6) + f, vy: G.rnd(.3, 1.6), g: 4, r: G.rnd(.03, .085), life: G.rnd(.3, .6), soft: 1 }); }
  spark(x, y, z, n, col, sp = 5) { for (let i = 0; i < n; i++) { const q = G.rnd(TAU), v = G.rnd(.4, 1) * sp; this.add('dot', { x, y, z, vx: Math.cos(q) * v, vy: Math.sin(q) * v, g: 7, r: G.rnd(.025, .06), col, life: G.rnd(.25, .6) }); } }
  /* things that lie on the floor are drawn before the players */
  draw(c, cam, fg, bg, floor) {
    for (const e of this.a) {
      const u = e.t / e.life, z = e.z || 0, x = cam.X(e.x, z), y = cam.Y(e.y || 0, z), s = cam.s, low = e.k === 'ring' && e.floor || e.k === 'crack' || e.k === 'burst'; if (low !== floor) continue;
      if (e.k === 'crack') { c.strokeStyle = e.col || fg; c.globalAlpha = 1 - Math.max(0, u - .6) / .4; c.lineWidth = Math.max(1.5, s * .025); for (const l of e.lines) { c.beginPath(); l.forEach((p, i) => { const X = x + p[0] * s, Y = y + p[1] * s * .34; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); } }
      else if (e.k === 'ring') { const q = .22 + .78 * (1 - Math.pow(1 - u, 3)); c.strokeStyle = e.col || fg; c.globalAlpha = 1 - u; c.lineWidth = Math.max(1, s * (e.w || .06) * (1 - u)); c.beginPath(); c.ellipse(x, y, Math.max(.1, s * e.r * q * (e.thin || 1)), Math.max(.1, s * e.r * q * (e.floor ? .26 : 1)), e.ang || 0, 0, TAU); c.stroke(); }
      else if (e.k === 'dot') { c.fillStyle = e.col || fg; c.globalAlpha = (e.soft ? .55 : 1) * (1 - u); c.beginPath(); c.arc(x, y, e.r * s * (e.soft ? 1 + u : 1 - u * .5), 0, TAU); c.fill(); }
      else if (e.k === 'beam') { const a = clamp(e.t / e.fly, 0, 1), b = clamp((e.t - e.fly * .35) / (e.life - e.fly * .35), 0, 1), P = q => [cam.X(mix(e.x, e.x2, q), z), cam.Y(mix(e.y, e.y2, q), z)], [x0, y0] = P(b), [x1, y1] = P(a), L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) continue; const nx = -(y1 - y0) / L, ny = (x1 - x0) / L; for (const [w, col, al] of [[e.w, e.col || fg, .55], [e.w * .45, e.core || fg, .95]]) { c.fillStyle = col; c.globalAlpha = al * (1 - b * .4); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 + nx * w * s, y1 + ny * w * s); c.lineTo(x1 - nx * w * s, y1 - ny * w * s); c.fill(); } }
      else if (e.k === 'burst') { c.fillStyle = e.col || fg; c.globalAlpha = 1 - u * u; c.beginPath(); const n = 11, R = e.r * s * (.5 + .6 * Math.sqrt(u)); for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU + e.ang, q = i % 2 ? R * .32 : R * (.65 + .35 * Math.abs(Math.sin(i * 7.3 + e.ang * 9))); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
      else if (e.k === 'say') { const pop = 1 + .7 * Math.max(0, 1 - e.t / .09); c.font = `${e.size}px ${G.DISPLAY}`; const half = c.measureText(e.s).width / 2 + 10; c.save(); c.translate(cam.W > half * 2 ? clamp(x, half, cam.W - half) : cam.W / 2, Math.max(e.size, y - e.t * (e.rise == null ? 26 : e.rise))); c.scale(pop, pop); c.rotate(e.rot || 0); c.globalAlpha = u > .7 ? (1 - u) / .3 : 1; c.font = `${e.size}px ${G.DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = bg; c.lineWidth = Math.max(4, e.size * .22); c.strokeText(e.s, 0, 0); c.fillStyle = e.col || fg; c.fillText(e.s, 0, 0); c.restore(); }
      c.globalAlpha = 1;
    }
  }
}

/* ---- halls: one wide strip per hall and look, slid behind the court ---- */
let tall = 0, dim = 0; /* upright screens get more stands, so the hall is full instead of empty wall */
const strips = new Map(), stripId = (bg, key, H, frame) => [bg, key, H | 0, frame, tall, dim].join();
const strip = (bg, key, L, H, frame) => {
  const id = stripId(bg, key, H, frame), had = strips.get(id); if (had) { strips.delete(id); strips.set(id, had); return had; } if (strips.size > 7) strips.delete(strips.keys().next().value);
  const W = Math.round(H * 2.4), cv = document.createElement('canvas'); strips.set(id, cv); cv.width = W; cv.height = H; const c = cv.getContext('2d', { alpha: false }); let sd = 11; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; const ink = L.ink, fg = key === 'flip' ? G.INK : L.fg, back = key === 'flip' ? G.PAPER : L.bg, al = v => { c.globalAlpha = v; };
  c.fillStyle = ink ? back : bg === 'moon' ? '#15132b' : L.wall; c.fillRect(0, 0, W, H); c.strokeStyle = c.fillStyle = fg; c.lineCap = 'round';
  const ln = (...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  if (bg === 'moon') {
    for (let i = 0; i < 150; i++) { al(r() * .9); const q = 1 + r() * r() * 2.2; c.fillRect(r() * W, r() * H * .9, q, q); } al(1); const x = W * .7, y = H * .3, R = H * .13; c.fillStyle = ink ? fg : '#6fc3df'; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.fillStyle = ink ? back : '#15132b'; c.beginPath(); c.arc(x + R * .5, y - R * .2, R * .96, 0, TAU); c.fill();
    c.fillStyle = ink ? back : '#3b3860'; c.strokeStyle = fg; al(ink ? 1 : 1); c.lineWidth = 2; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 24; i++) c.lineTo(W * i / 24, H - H * (.08 + .12 * Math.abs(Math.sin(i % 24 * 1.9) * Math.cos(i % 24 * .7)))); c.lineTo(W, H); c.fill(); if (ink) { al(.4); c.stroke(); }
  } else {
    const rows = bg === 'arena' ? 5 + tall * 2 : 3 + tall * 4, rh = H * (bg === 'arena' ? .085 : .075), top = H - rows * rh - H * .09;
    if (bg === 'gym') { al(ink ? .2 : .5); if (!ink) c.strokeStyle = '#6a5680'; c.lineWidth = 2.5; const y = H * .2, n = 12; ln(0, y, W, y); ln(0, y - H * .09, W, y - H * .09); for (let i = 0; i < n; i++) { const a = W * i / n, d = W / n; ln(a, y, a + d / 2, y - H * .09, a + d, y); } c.lineWidth = 6; for (let i = 0; i < 4; i++) ln(W * (i + .5) / 4, y, W * (i + .5) / 4, H); }
    else { for (let i = 0; i < 6; i++) { const x = W * (i + .5) / 6; al(ink ? .07 : .1); c.fillStyle = fg; c.beginPath(); c.moveTo(x - 6, 0); c.lineTo(x + 6, 0); c.lineTo(x + H * .17, H); c.lineTo(x - H * .17, H); c.fill(); al(.95); c.fillRect(x - 12, 0, 24, 6); } }
    /* stands and crowd; two frames alternate so the crowd can bounce */
    for (let q = 0; q < rows; q++) { const y = top + q * rh; al(1); c.fillStyle = ink ? back : L.stand[q % 3]; c.fillRect(0, y, W, rh + 1); al(ink ? .3 : .25); c.strokeStyle = fg; c.lineWidth = 1.2; ln(0, y + rh, W, y + rh); for (let x = rh * .4; x < W; x += rh * .62) { if (r() < .22) { r(); r(); continue; } const hue = r(), b = frame && (Math.round(x) + q) % 2 ? rh * .2 : 0, X = x + r() * 4; al(ink ? .2 + hue * .22 : 1); c.fillStyle = ink ? fg : L.crowd[hue * 6 | 0]; c.beginPath(); c.arc(X, y + rh * .5 - b, rh * .17, 0, TAU); c.fill(); c.beginPath(); c.ellipse(X, y + rh * .98 - b, rh * .27, rh * .3, 0, Math.PI, TAU); c.fill(); if (frame && b) { c.strokeStyle = c.fillStyle; c.lineWidth = rh * .1; ln(X - rh * .2, y + rh * .8 - b, X - rh * .3, y + rh * .25 - b); ln(X + rh * .2, y + rh * .8 - b, X + rh * .3, y + rh * .25 - b); } } }
    if (dim && !ink) { al(.42); c.fillStyle = L.wall; c.fillRect(0, top, W, rows * rh); }
    al(1); c.fillStyle = ink ? back : '#241b30'; c.fillRect(0, H - H * .09, W, H * .09); c.fillStyle = c.strokeStyle = fg; al(ink ? .5 : .3); c.lineWidth = 2; ln(0, H - H * .09, W, H - H * .09); const words = ['ROOFED!', 'BAWAL MAG-DRIBBLE', 'BRGY. LIGA', 'NO DUNKING PO']; c.font = `${H * .045}px ${G.DISPLAY}`; c.textBaseline = 'middle'; c.textAlign = 'center'; al(ink ? .5 : .8); words.forEach((w, i) => c.fillText(w, W * (i + .5) / 4, H - H * .043));
  }
  return cv;
};

G.Cup = {
  meta: { LADDER, ROLE, club, oppPower, BALLX, Wfx, kmhText }, view: null, /* view: { floor, unit } lets a UI place the court; it also takes over the score, pot and speed readouts */
  id: 'cup', name: 'Rally League', how: 'Tap (or Space) when the ring closes. White ring: smash it. Red ring: roof them.', howShort: 'Tap when the ring closes. Red ring: block!',
  init() { this.s = Object.assign(fresh(), G.load('cup') || {}); delete this.s.look; this.fx = new Wfx(); this.T = 0; this.ev = []; this.recent = []; this.clock = 0; this.bots = []; this.spin = 0; this.C = { x: -1.5, z: 1, y: 0 }; this.trail = []; this.hype = 0; this.start(.3); G.warmBalls(this.s.balls); },
  reset() { G.save('cup', null); this.s = fresh(); this.bots = []; this.recent = []; this.start(.3); }, tick() { G.save('cup', this.s); },
  base(r) { return LADDER[r].find(x => x[0] === this.s.sign[r])[1]; }, pw(r) { return this.base(r) * (1 + .35 * (this.s.lv[r] - 1)); }, power() { return 'HSLB'.split('').reduce((a, r) => a + this.pw(r), 0) / 4; }, stat(k, r) { return k ? oppPower(this.s.stage) : this.pw(r); },
  ballx() { return BALLX[G.BALLS.findIndex(b => b.id === this.s.ball)]; }, base$() { return 1.1 * Math.pow(1.72, this.s.stage) * this.ballx(); }, gate() { return this.s.fans * .1 * Math.pow(1.6, this.s.seats) * this.ballx(); }, mult() { return 1 + .12 * this.n; },
  rate() { return this.gate() + this.recent.reduce((a, x) => a + x[1], 0) / 25; }, col() { return this.s.ball === 'worn' ? null : G.ballById(this.s.ball).col; },
  earn(v) { this.s.cash += v; this.s.earned += v; this.recent.push([this.clock, v]); },
  after(d, fn) { this.ev.push({ t: this.T + d, fn }); this.ev.sort((a, b) => a.t - b.t); }, bot(k, r) { return this.bots.find(b => b.team === k && b.r === r); },
  start(wait) { this.club = club(this.s.stage); this.score = [0, 0]; this.ev = []; this.win = null; this.seg = null; this.rest = null; this.pot = 0; this.n = 0; this.roles(); this.intro = 2.1; this.after(wait, () => this.serve(this.s.sets ? (Math.random() < .5 ? 0 : 1) : 0)); },
  roles() {
    const k = this.club, old = this.bots; this.bots = [0, 1].flatMap(t => ['H', 'S', 'L', 'B'].map((r, i) => {
      const f = t ? -1 : 1, star = !t || k.mirror ? A.star(this.s.sign[r]) : { id: 'opp', role: r, h: k.h, hair: HAIR[k.hair[i]], skin: ['#c58c63', '#9c6644', '#d7a077', '#7f4f35'][i], hc: ['#2b2024', '#4a2d22', '#1d171b', '#6b4a33'][i] }; let b = old.find(o => o.team === t && o.r === r && o.star.id === star.id && o.h === star.h && o.star.hair === star.hair);
      if (!b) b = new A.Bot({ star, f, team: t, x: f * -5.6, num: t ? i * 3 + 2 : A.STARS.indexOf(star) + 1 }); b.r = r; b.J = t && !k.mirror ? k.j : 1.42 + Math.min(.55, .06 * Math.log2(1 + this.pw(r) / 10)); b.home = f * -HOME[r][0]; b.z = HOME[r][1]; b.on = (what, q) => this.step_(what, q); return b;
    })); this.bots.forEach(b => b.clear(this.T));
  },
  step_(what, b) { if (what === 'jump') { this.fx.add('ring', { x: b.x, z: b.z, y: 0, r: 1.05, floor: 1, w: .1, life: .42 }); this.fx.dust(b.x, b.z, 7); G.snd.thump(.22, 150, .4); if (G.sfx && this.pan) G.sfx('jump', { g: b.team ? .35 : .55, pan: this.pan(b.x) }); } else { this.fx.dust(b.x, b.z, 5); G.snd.thump(.12, 90, .4); if (G.sfx && this.pan) G.sfx('land', { g: b.team ? .35 : .55, pan: this.pan(b.x) }); } },
  g() { return this.club.g || 9.2; },
  /* ball flight: arcs fall under gravity, smashes go dead straight */
  fly(a, b, T, straight) { this.seg = { a, b, t0: this.T, t1: this.T + T, straight }; this.rest = null; }, arc(y0, y1, ap) { const g = this.g(), q = Math.max(ap, y0 + .15, y1 + .15); return Math.min(1.7, Math.sqrt(2 * (q - y0) / g) + Math.sqrt(2 * (q - y1) / g)); },
  touch(k, b, p) { this.n++; const v = this.base$() * this.mult(); this.pot += v * 1.6; if (!k) { this.earn(v); this.fx.add('say', { s: '+' + G.fmt(v), x: b.x, y: -.2, z: b.z, size: 14, life: .8, rise: 8 }); } this.s.best = Math.max(this.s.best, this.n); },
  serve(k) {
    const f = k ? -1 : 1, b = this.bot(k, 'H'); this.n = 0; this.pot = 0; this.rest = null; this.side = k; const t = this.T + 1.35, cx = f * -4.1, h = A.contact('hit', b.h, b.J * .8); b.act('hit', t, cx, { J: b.J * .8 }); this.held = { b, until: t - .85 }; const at = [cx, h[1], b.z];
    this.after(.5, () => { this.held = null; this.fly([cx - f * .7, .9, b.z], at, .85); }); if (k === 0) this.after(1.35 - .45, () => { this.win = { t, pos: at, k: 0, tap: 0, serve: 1 }; });
    this.after(1.35, () => this.contact(k, b, at, 1));
  },
  contact(k, b, at, serve) { const f = k ? -1 : 1, fx = this.fx, w = this.win, big = w && w.k === 0 && w.tap === 2 && !serve && k === 0; if (big && (this.score[0] === TO - 1 || this.n >= 9 || !this.cutAt) && this.clock - (this.cutAt || -99) > 14) { this.cutAt = this.clock; this.cut = { b, t: 0, life: G.calm ? .45 : .7 }; G.snd.chord(8); } G.snd.thump(.8, 105, .9); G.snd.note(9, .12); this.seg = null; this.stuck = at; fx.hit(.07, 5); this.after(.03, () => this.resolve(k, b, at, serve)); },
  receive(k, from, T, fail, word, kmh, straight, cx) {
    const L = this.bot(k, 'L'), f = L.f, col = this.col(); cx = cx == null ? f * -G.rnd(2.5, 4) : cx; const t = this.T + T;
    if (fail) { const x = clamp(cx + G.rnd(-.8, .8), -4.4, 4.4); L.act('dive', t + .06, x - f * .1); this.fly(from, [x, BR, L.z + .25], T, straight); this.after(T, () => { const lines = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU + G.rnd(.5), q = G.rnd(.5, 1.1); return [[0, 0], [Math.cos(a) * q * .5 + G.rnd(-.1, .1), Math.sin(a) * q * .5], [Math.cos(a + .2) * q, Math.sin(a + .2) * q]]; }); if (kmh > 85) this.fx.add('crack', { x, z: L.z + .25, y: 0, lines, life: 2.2 }); this.fx.add('ring', { x, z: L.z + .25, y: 0, r: 1.7, floor: 1, w: .16, life: .5, col }); this.fx.dust(x, L.z + .25, 14); this.fx.hit(.05, 9); this.point(1 - k, word, [x, 0, L.z + .25]); }); return; }
    const hard = kmh > 75, c = A.contact('pass', L.h), p = [cx, c[1], L.z]; L.act(hard ? 'blast' : 'pass', t, cx); this.fly(from, p, T, straight);
    this.after(T, () => { if (hard) { this.fx.add('ring', { x: p[0], y: p[1], z: p[2], r: .8, w: .08, life: .3 }); this.fx.dust(L.x, L.z, 9, -f * 1.2); this.fx.hit(.03, 4); } G.snd.thump(.4, 180, .4); G.snd.note(1 + Math.min(12, this.n), .12); this.touch(k, L, p); this.build(k, p); });
  },
  build(k, from) {
    const f = k ? -1 : 1, S = this.bot(k, 'S'), kind = Math.random(), quick = kind < .24, pipe = kind > .74, H = this.bot(k, quick ? 'B' : 'H'), decoy = this.bot(k, quick ? 'H' : 'B'), sx = f * -G.rnd(.95, 1.35), sj = .34, sc = A.contact('set', S.h, sj), T1 = this.arc(from[1], sc[1], 3.1), J = H.J * (quick ? .85 : 1), hc = A.contact('hit', H.h, J), hx = f * (quick ? -.5 : pipe ? -1.7 : -.72), T2 = quick ? .5 : Math.max(.86, this.arc(sc[1], hc[1], Math.max(3.5, hc[1] + .55))), p1 = [sx, sc[1], S.z], hit = [hx, hc[1], H.z], t2 = this.T + T1, t3 = t2 + T2;
    S.act('set', t2, sx, { J: sj }); this.fly(from, p1, T1); H.act('hit', t3, hx, { J, short: quick }); if (Math.random() < .8 && !pipe) decoy.act('hit', t3 - (quick ? -.1 : .28), f * (quick ? -1.9 : -.6), { J: decoy.J * .8, short: 1 }); this.side = k;
    this.after(T1, () => { this.touch(k, S, p1); G.snd.thump(.2, 260, .15); G.snd.note(4 + Math.min(12, this.n), .12); this.fly(p1, hit, T2); });
    const bl = this.bot(1 - k, 'B'), bs = this.bot(1 - k, 'S'); bl.act('block', t3 + .05, f * .42, { J: Math.max(bl.J * .72, hit[1] - 1.45 * bl.h) * .92 }); if (Math.random() < .6) bs.act('block', t3 + .09, f * .72);
    this.after(T1 + T2 - .46, () => { this.win = { t: t3, pos: hit, k, tap: 0, b: H }; }); this.after(T1 + T2, () => { this.touch(k, H, hit); this.contact(k, H, hit); });
  },
  resolve(k, b, at, serve) {
    const s = this.s, fx = this.fx, f = k ? -1 : 1, d = 1 - k, w = this.win, tap = w && w.k === k ? w.tap : 0, col = this.col(); this.win = null; this.stuck = null;
    let atk = this.stat(k, 'H') * .65 + this.stat(k, 'S') * .35, blk = this.stat(d, 'B'), dig = this.stat(d, 'L') * 1.1; if (k === 0) atk *= [1, 1.7, 3][tap]; const pow = Math.pow(atk / 10, .27), kmh = 58 * pow * (serve ? .9 : 1) * G.rnd(.96, 1.05); if (!k) s.top = Math.max(s.top, kmh);
    const hard = tap === 2 && k === 0; this.kmh = { v: kmh, m: at[1] * 1.75, t: 1.6, hot: hard };
    fx.add('burst', { x: at[0], y: at[1], z: at[2], r: hard ? 1.5 : .8, ang: G.rnd(6), life: hard ? .3 : .2, col: hard ? col : null }); if (hard) { fx.hit(.13, 16); fx.flash = { t: 0, dur: .16, x: at[0], y: at[1], z: at[2] }; G.snd.chord(6 + Math.min(6, this.n)); this.hype = Math.min(1, this.hype + .3); }
    const straightTo = (to, T) => { fx.add('beam', { x: at[0], y: at[1], x2: to[0], y2: to[1], z: at[2], fly: T, life: T + .34, w: .1 + .05 * Math.min(4, pow), col: hard || k === 0 ? col : null }); const a = Math.atan2(to[1] - at[1], to[0] - at[0]); for (const [q, r] of hard ? [[.14, 1.05], [.34, .75], [.55, .5]] : [[.2, .6]]) fx.add('ring', { x: mix(at[0], to[0], q), y: mix(at[1], to[1], q), z: at[2], r, thin: .3, ang: -a * 1, w: .09, life: .36 }); };
    if (!serve) {
      let roof = clamp(.15 * blk / atk, .02, .4); if (k === 1) { if (tap === 2) roof = 1; else if (tap === 1) roof = .6; } else if (tap) roof *= .2;
      if (Math.random() < roof) {
        const x = f * -G.rnd(.7, 1.5), to = [x, BR, at[2] + .1], mine = d === 0; at = [f * .05, at[1] - .12, at[2]]; straightTo(to, .2); this.fly(at, to, .2, 1); if (mine) { s.roofs++; this.hype = 1; }
        fx.flash = { t: 0, dur: mine && tap ? .32 : .12, x: at[0], y: at[1], z: at[2] }; fx.hit(mine && tap ? .2 : .07, mine && tap ? 22 : 10); fx.add('burst', { x: at[0], y: at[1], z: at[2], r: 1.7, ang: G.rnd(6), life: .34, col: mine ? col : null }); this.big('ROOFED!', mine ? col : null, mine && tap ? 1.25 : .9); G.snd.thump(1, 75, 1); if (mine) G.snd.chord(9);
        this.after(.2, () => { fx.add('ring', { x, z: at[2], y: 0, r: 1.8, floor: 1, w: .16, life: .5 }); fx.dust(x, at[2], 14); this.point(d, '', to, tap === 2 ? 2.5 : 1); }); return;
      }
    }
    const kill = Math.random() < (serve ? clamp(.22 * atk / (atk + dig * 2) * (tap === 2 ? 1.5 : 1), .02, .4) : clamp(atk / (atk + dig * 1.25) + (this.n > 24 ? .15 : 0) - .06, .1, .94)), deep = f * G.rnd(serve ? 2.7 : 1.9, 4.1), T = serve ? clamp(.72 / pow, .4, .72) : clamp(.32 / Math.sqrt(pow), .15, .32), land = [deep, kill ? BR : .75, .3]; if (!serve || hard) straightTo(land, T);
    this.receive(d, at, T, kill, serve ? 'ACE!' : G.pick(['KILL!', 'BOOM!', 'DOWN!', 'BAGSAK!']), kmh, !serve || hard, deep);
  },
  big(s, col, k = 1) { this.banner = { s, col, k, t: 0, life: 1.05 }; },
  point(k, word, at, bonus = 1) {
    const s = this.s; this.score[k]++; this.seg = null; this.rest = { p: [at[0], BR, at[2]], v: 4.2, vx: (at[0] < 0 ? -1 : 1) * 1.6 }; if (word) this.big(word, k ? null : this.col(), .8); G.snd.thump(.7, 80, .7);
    if (k === 0) { const v = this.pot * bonus; this.earn(v); s.pot = Math.max(s.pot, v); this.bank = { v, t: 0 }; this.hype = Math.min(1, this.hype + .35); } else this.bank = { v: 0, t: 0 };
    this.bots.forEach(b => { b.plan = b.plan.filter(a => a.t + a.u0 < this.T && a.t < this.T + .2); if (Math.random() < .8) b.feel(b.team === k ? 'cheer' : 'sad', 1.25); }); this.win = null; this.ev = [];
    if (this.score[k] >= TO) this.after(1, () => this.finish(k)); else this.after(1.35, () => this.serve(k));
  },
  finish(k) { const s = this.s; s.sets++; if (!k) { const v = this.base$() * 30, f = Math.round(14 * Math.pow(1.45, s.stage)); this.earn(v); s.fans += f; s.stage++; this.big('SET WON', this.col(), 1); this.note = { s: `+$${G.fmt(v)} and ${G.fmt(f)} new fans`, t: 2.2 }; G.snd.chord(7); } else { this.big('SET LOST', null, .9); this.note = { s: 'Train someone and run it back', t: 2.2 }; G.snd.note(0, .2); } this.after(1.9, () => this.start(.7)); },
  tap() {
    G.snd.wake(); const w = this.win; if (!w || w.used) return; const off = w.t - this.T; w.used = 1; const a = Math.abs(off); w.tap = a < .07 ? 2 : a < .15 ? 1 : 0;
    if (w.tap) { this.fx.add('ring', { x: w.pos[0], y: w.pos[1], z: w.pos[2], r: 1.1, w: .12, life: .3, col: this.col() }); if (w.tap === 2) this.fx.add('say', { s: 'PERFECT', x: w.pos[0], y: w.pos[1] + .7, z: w.pos[2], size: 22, life: .7, col: this.col() }); } else this.fx.add('say', { s: 'early', x: w.pos[0], y: w.pos[1] + .6, z: w.pos[2], size: 16, life: .5 });
  },
  update(dt) {
    const s = this.s, fx = this.fx; this.clock += dt; s.time += dt; this.earn2(this.gate() * dt); fx.step(dt); this.intro -= dt; this.hype *= Math.pow(.82, dt); for (const k of ['banner', 'bank']) if (this[k]) this[k].t += dt; if (this.kmh) this.kmh.t -= dt; if (this.note && (this.note.t -= dt) < 0) this.note = null; while (this.recent.length && this.recent[0][0] < this.clock - 25) this.recent.shift();
    if (this.cut) { this.cut.t += dt; if (this.cut.t > this.cut.life) this.cut = null; this.camera(dt); return; } this.camera(dt); if (fx.stop > 0) { fx.stop -= dt; return; }
    /* time stretches at the top of a jump you can act on */
    let d = dt; const w = this.win; if (w) { const l = w.t - this.T; if (l < .3 && l > .015) d *= w.used ? .6 : .46; } this.T += d;
    while (this.ev.length && this.ev[0].t <= this.T) this.ev.shift().fn();
    if (this.rest) { const r = this.rest; r.v -= this.g() * d; r.p[1] += r.v * d; r.p[0] += r.vx * d; if (r.p[1] < BR) { r.p[1] = BR; r.v *= -.55; r.vx *= .8; } }
    this.bots.forEach(b => { if (!b.plan.length) b.z += (HOME[b.r][1] - b.z) * Math.min(1, d * 3); b.step(this.T, Math.max(d, 1e-4)); });
  },
  earn2(v) { this.s.cash += v; this.s.earned += v; },
  pos() { const T = this.T, q = this.seg; if (this.stuck) return this.stuck; if (q) { const D = q.t1 - q.t0, u = clamp(T - q.t0, 0, D), g = this.g(); return q.a.map((v, i) => i === 1 && !q.straight ? v + ((q.b[1] - v) / D + g * D / 2) * u - g * u * u / 2 : v + (q.b[i] - v) * u / D); } if (this.rest) return this.rest.p; if (this.held) { const b = this.held.b, j = A.solve(b.p); return [b.x + b.f * (j.hl[0] + .09) * b.h, b.y + (j.hl[1] + .06) * b.h, b.z]; } return null; },
  /* chase the ball; push in on the player hanging in the air */
  camera(dt) { const C = this.C, p = this.pos(), w = this.win, l = w ? w.t - this.T : 9; let x = p ? p[0] * .62 : 0, z = 1, y = 0, k = 4.2; if (w && l < .42) { x = mix(p ? p[0] : 0, w.pos[0], .7) * .85; z = 1.34; y = .8; k = 6; } if (this.seg && this.seg.straight) k = 9; if (this.fx.stop > .02) { z = 1.45; k = 12; } const q = 1 - Math.exp(-k * dt); const ox = C.x; C.x += (x - C.x) * q; C.z += (z - C.z) * (1 - Math.exp(-(z > C.z ? 5 : 3.4) * dt)); C.y += (y - C.y) * (1 - Math.exp(-4 * dt)); C.v = (C.x - ox) / Math.max(dt, .001); },
  draw(c, W, H) {
    const s = this.s, k = this.club, L = A.LOOKS.colour, fx = this.fx, C = this.C, ink = L.ink, base = this.view && this.view.unit ? this.view.unit : clamp(W / 9.6, H / 9.4, H / 6.9), S = base * C.z, lim = this.mode === 'lobby' && this.view && this.view.free ? 5 : Math.max(0, 5.9 - W / S / 2), cx = clamp(C.x, -lim, lim), floorY = H * ((this.view && this.view.floor || .79) + .1 * (C.z - 1)) + C.y * S * .55 + (C.z - 1) * S * .5, flip = !!(ink && fx.flash && fx.flash.t < Math.min(.12, fx.flash.dur * .6)), fg = flip ? G.INK : L.fg, bg = flip ? G.PAPER : L.bg, col = this.col() || fg;
    const camAt = cx => ({ s: S, W, H, k: z => 1 + z * .045, X: (x, z = 0) => W / 2 + (x - cx) * S * (1 + z * .045), Y: (y, z = 0) => floorY + z * S * .3 - y * S * (1 + z * .045), x0: cx - W / S / 2, x1: cx + W / S / 2 }), cam = this.cam = camAt(cx), still = this.mode === 'lobby' && this.view && this.view.free; /* the stands stay put when the court is moved aside on the home screen */
    c.save(); if (fx.shake > .4) c.translate(G.rnd(-1, 1) * fx.shake, G.rnd(-1, 1) * fx.shake * .7); c.save(); if (k.flip) { c.translate(0, H); c.scale(1, -1); }
    /* hall */
    const SC = this.place && !k.plain && G.Scene; if (SC) SC.back(c, still ? camAt(0) : cam, W, H, { club: k, clock: this.clock, hype: this.hype, zoom: C.z, unit: this.view && this.view.ref || base, cx: still ? 0 : cx, court: cam }); else {
    tall = this.view && H > W * 1.2 ? 1 : 0; dim = this.view ? 1 : 0; const hz = cam.Y(0, -1.75), sh = Math.round(H * .86 / 40) * 40, img = strip(k.bg, flip ? 'flip' : 'colour', L, sh, this.hype > .3 && Math.sin(this.clock * 13) > 0 ? 1 : 0), zz = 1 + (C.z - 1) * .55, iw = img.width * zz, ih = img.height * zz; c.fillStyle = ink ? bg : k.bg === 'moon' ? '#15132b' : L.wall; c.fillRect(-30, -30, W + 60, H + 60); let ix = ((-cx * S * .42 + W / 2 - iw / 2) % iw + iw) % iw - iw; for (; ix < W + 30; ix += iw) if (ix + iw > -30) c.drawImage(img, ix, hz - ih, iw + 1, ih);
    /* floor and court lines */
    const quad = (x0, x1, z0, z1, fill) => { c.beginPath(); c.moveTo(cam.X(x0, z0), cam.Y(0, z0)); c.lineTo(cam.X(x1, z0), cam.Y(0, z0)); c.lineTo(cam.X(x1, z1), cam.Y(0, z1)); c.lineTo(cam.X(x0, z1), cam.Y(0, z1)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } }; const moon = k.bg === 'moon';
    c.fillStyle = ink ? bg : moon ? '#2a2850' : L.out; c.fillRect(-30, hz, W + 60, H - hz + 60); if (ink) { quad(-HALF, HALF, -1.05, 1.15, flip ? '#dcd6ca' : '#1b1b20'); } else { quad(-HALF, HALF, -1.05, 1.15, moon ? '#56508c' : L.court); quad(-1.55, 1.55, -1.05, 1.15, moon ? '#4b457d' : L.court2); }
    c.strokeStyle = fg; c.lineJoin = 'round'; c.lineWidth = Math.max(2, S * .036); quad(-HALF, HALF, -1.05, 1.15); c.stroke(); for (const x of [-1.55, 1.55, 0]) { c.beginPath(); c.moveTo(cam.X(x, -1.05), cam.Y(0, -1.05)); c.lineTo(cam.X(x, 1.15), cam.Y(0, 1.15)); c.stroke(); } if (ink) { c.globalAlpha = .4; c.beginPath(); c.moveTo(-30, hz); c.lineTo(W + 30, hz); c.stroke(); c.globalAlpha = 1; } }
    fx.draw(c, cam, fg, bg, true); if (this.under) this.under(c, cam);
    if (fx.flash) { const e = fx.flash, x = cam.X(e.x, e.z), y = cam.Y(e.y, e.z), far = W + H; let sd = 77; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; c.fillStyle = fg; c.globalAlpha = ink ? .95 : .6; for (let i = 0; i < 46; i++) { const a = r() * TAU, w = .002 + r() * r() * .012, n = S * (1.6 + r() * 1.6); c.beginPath(); c.moveTo(x + Math.cos(a) * n, y + Math.sin(a) * n); c.lineTo(x + Math.cos(a - w) * far, y + Math.sin(a - w) * far); c.lineTo(x + Math.cos(a + w) * far, y + Math.sin(a + w) * far); c.fill(); } c.globalAlpha = 1; }
    /* players around the net, back to front */
    const o = { look: L, flip, ghost: ink ? (flip ? 'rgba(14,14,17,.8)' : 'rgba(241,236,226,.85)') : 'rgba(255,244,226,.85)', kit: k.kit }, net = () => { const x0 = cam.X(0, -1.05), x1 = cam.X(0, 1.15), t0 = cam.Y(NET, -1.05), t1 = cam.Y(NET, 1.15), b0 = cam.Y(NET - .62, -1.05), b1 = cam.Y(NET - .62, 1.15), wd = Math.max(5, S * .09); c.strokeStyle = fg; c.lineCap = 'round'; c.globalAlpha = .5; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const u = i / 8; c.beginPath(); c.moveTo(mix(x0, x1, u) - wd * .3, mix(t0, t1, u)); c.lineTo(mix(x0, x1, u) - wd * .3, mix(b0, b1, u)); c.stroke(); } c.globalAlpha = 1; const post = (x, t, f2) => { c.strokeStyle = ink ? fg : '#22305f'; c.lineWidth = wd; c.beginPath(); c.moveTo(x, t); c.lineTo(x, f2); c.stroke(); }; post(x0, t0, cam.Y(0, -1.05)); c.strokeStyle = fg; c.lineWidth = wd * .8; c.beginPath(); c.moveTo(x0, t0); c.lineTo(x1, t1); c.stroke(); post(x1, t1, cam.Y(0, 1.15)); };
    const order = [...this.bots].sort((a, b) => a.z - b.z), p = this.pos(); let netted = false;
    if (SC) { /* players and net go on their own sheet, so the light can fall on them alone */
      SC.cast(c, cam, this.bots, o, W, H); const lay = SC.sheet(this, c, cam, W, H), q = this.sheet;
      for (const b of order) { if (!netted && b.z > .5) { SC.net(q, cam); netted = true; } A.draw(q, cam, b, o); } if (!netted) SC.net(q, cam); lay();
    } else { for (const b of order) { if (!netted && b.z > .5) { net(); netted = true; } A.draw(c, cam, b, o); } if (!netted) net(); }
    if (p) {
      const x = cam.X(p[0], p[2]), y = cam.Y(p[1], p[2]), r = BR * S, rank = G.BALLS.findIndex(b => b.id === s.ball); this.spin += this.seg && this.seg.straight ? .5 : .09; c.fillStyle = ink ? 'rgba(241,236,226,.25)' : 'rgba(20,8,20,.35)'; c.beginPath(); c.ellipse(x, cam.Y(0, p[2]), r * 1.1, r * .3, 0, 0, TAU); c.fill();
      const tr = this.trail; tr.push([p[0], p[1], p[2]]); if (tr.length > 11) tr.shift(); if (!(this.seg && this.seg.straight)) for (let i = 1; i < tr.length; i++) { const q = tr[i]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 3) continue; c.globalAlpha = i / tr.length * .32; c.fillStyle = rank ? col : fg; c.beginPath(); c.arc(cam.X(q[0], q[2]), cam.Y(q[1], q[2]), r * (.25 + .6 * i / tr.length), 0, TAU); c.fill(); } c.globalAlpha = 1;
      if (k.dark && !flip) { const g = c.createRadialGradient(x, y, S * .7, x, y, S * 2.7); g.addColorStop(0, 'rgba(6,5,12,0)'); g.addColorStop(1, `rgba(6,5,12,${this.darkA == null ? .93 : this.darkA})`); c.fillStyle = g; c.fillRect(-30, -30, W + 60, H + 60); } if ((rank || k.dark) && ink) G.ballLight(c, W, H, s.ball, x, y, S * (1.5 + rank * .16), clamp(.35 + rank * .08, 0, 1)); if (this.halo) this.halo(c, x, y, r); G.drawBall(c, s.ball, x, y, r, this.spin, this.clock);
      if (y < 0) { c.fillStyle = col; c.beginPath(); c.moveTo(x, 6); c.lineTo(x - 9, 20); c.lineTo(x + 9, 20); c.fill(); }
    }
    if (SC) SC.over(c, cam, W, H, { cx, clock: this.clock, });
    fx.draw(c, cam, fg, bg, false);
    const w = this.win; if (this.drawRing) this.drawRing(c, cam, S, fg, bg); else if (w && !w.used) { const l = w.t - this.T; if (l > -.08) { const u = clamp(l / .46, 0, 1), x = cam.X(w.pos[0], w.pos[2]), y = cam.Y(w.pos[1], w.pos[2]), r = BR * S * 1.35, hot = l < .07, main = w.k ? '#ff3b30' : hot ? col : fg; c.strokeStyle = bg; c.lineWidth = 8; c.beginPath(); c.arc(x, y, r + u * S * .85, 0, TAU); c.stroke(); c.strokeStyle = main; c.lineWidth = hot ? 6 : 4; c.stroke(); c.globalAlpha = .55; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
    c.restore(); c.restore();
    this.idle = (this.idle || 0) + 1; if (!SC && this.idle % 6 === 0 && !this.win && !fx.flash) for (const [key, fr] of ink ? [['colour', 0], ['colour', 1], ['flip', 0], ['flip', 1]] : [['colour', 0], ['colour', 1]]) if (!strips.has(stripId(k.bg, key, sh, fr))) { strip(k.bg, key, L, sh, fr); break; }
    if (this.cut) this.drawCut(c, W, H, L);
    this.hud(c, W, H, fg, bg, L, col);
  },
  drawCut(c, W, H, L) {
    const e = this.cut, u = e.t / e.life, ink = L.ink, open = Math.min(1, e.t / .09) * Math.min(1, (e.life - e.t) / .07), slide = G.calm ? 0 : Math.pow(1 - Math.min(1, e.t / .22), 3), hh = Math.min(H * .23, 170) * open, band = ink ? G.PAPER : this.col() || '#ffc832', dark = ink ? G.INK : L.line; if (hh < 1) return;
    c.save(); c.fillStyle = ink ? 'rgba(14,14,17,.72)' : 'rgba(30,19,31,.66)'; c.fillRect(-30, -30, W + 60, H + 60); c.translate(W / 2, H * .47); c.rotate(-.09); c.beginPath(); c.rect(-W, -hh, W * 2, hh * 2); c.fillStyle = band; c.fill(); c.lineWidth = 5; c.strokeStyle = dark; c.stroke(); c.clip();
    let sd = 31; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; c.fillStyle = dark; for (let i = 0; i < 26; i++) { const y = (r() * 2 - 1) * hh, w = W * (.3 + r() * .7), x = ((r() * 3 - 1.5) * W - e.t * W * (G.calm ? 0 : 2.2 + r())) % (W * 1.5); c.globalAlpha = .1 + r() * .22; c.beginPath(); c.moveTo(x, y - 1.5 - r() * 3); c.lineTo(x + w, y); c.lineTo(x, y + 2); c.fill(); } c.globalAlpha = 1;
    const S = Math.min(H * .23, 170, W * .2) * 4.1, p = A.P.bow2, j = A.solve(p), b = e.b, ox = -W * .2 - slide * W * .5 - u * 10 - j.head[0] * S, oy = S * j.head[1] + S * .045, hx = ox + j.head[0] * S, hy = oy - j.head[1] * S, R = .15 * S, spec = { pony: [[-.85, .45]], band: [[-1, .1], [-1, -.1]], long: [[-.9, .5], [-.95, .1], [-.7, -.35]] }[b.star.hair];
    A.paint(c, p, ox, oy, S, 1, b.star, { look: L, flip: ink, num: b.num, mood: 'fierce', tails: spec && spec.map(([q, w], i) => [0, 1, 2, 3, 4].map(n => [hx + q * R - n * R * .5, hy - w * R + Math.sin(e.t * 16 - n + i) * R * .1 * n]) ) });
    const tx = ox + (j.hl[0] + .075) * S + slide * W * .4 + 10, room = W * .5 - Math.max(0, tx - slide * W * .4) - 12; let z = Math.min(64, W * .085); const name = b.star.name.toUpperCase(); c.font = `${z}px ${G.DISPLAY}`; while (c.measureText(name).width > room && z > 15) c.font = `${z -= 2}px ${G.DISPLAY}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = dark; c.fillText(name, tx, -z * .1); c.font = `700 ${Math.max(14, z * .32)}px ${G.BODY}`; c.fillText(`Rally ${this.n}, power ${G.fmt(this.pw(b.r))}`, tx + 2, z * .72); c.restore();
  },
  hud(c, W, H, fg, bg, L, col) {
    const small = W < 560, f1 = small ? 28 : 42, cx = W / 2, sx = small ? W * .74 : cx; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const say = (t, x, y, z, fill, al = 'center', font = G.DISPLAY, w = '') => { c.font = `${w}${z}px ${font}`; c.textAlign = al; c.strokeStyle = bg; c.lineWidth = Math.max(4, z * .2); c.strokeText(t, x, y); c.fillStyle = fill; c.fillText(t, x, y); return c.measureText(t).width; };
    if (!this.view) {
    const top = small ? 18 : 0; say(this.score[0], sx - 14, top + f1 + 6, f1, fg, 'right'); const w2 = say(this.score[1], sx + 14, top + f1 + 6, f1, fg, 'left'); c.font = `700 15px ${G.BODY}`; if (small) say(this.club.n, sx, 17, 13, fg, 'center', G.BODY, '700 '); else if (cx + 26 + w2 + c.measureText(this.club.n).width < W - 8) say(this.club.n, cx + 26 + w2, top + f1 - 4, 15, fg, 'left', G.BODY, '700 ');
    if (this.pot && !(this.bank && this.bank.t < 1.3)) say(`pot $${G.fmt(this.pot)}`, sx, top + f1 + (small ? 26 : 32), small ? 15 : 20, col); if (!small && this.n > 2 && !(this.bank && this.bank.t < 1.3)) say(`rally ${this.n}, touches pay x${this.mult().toFixed(1)}`, cx, top + f1 + 52, 14, fg, 'center', G.BODY, '700 ');
    if (this.bank && this.bank.t < 1.3 && !this.note) say(this.bank.v ? `${small ? '' : 'banked '}+$${G.fmt(this.bank.v)}` : 'pot lost', sx, top + f1 + (small ? 28 : 34), this.bank.v ? (small ? 19 : 24) : (small ? 15 : 17), this.bank.v ? col : fg);
    if (this.kmh && this.kmh.t > 0) { const q = this.kmh, z = (small ? 19 : 26) * (q.hot ? 1.25 : 1), y = H - (small ? 64 : 70); c.globalAlpha = clamp(q.t * 2, 0, 1); say(kmhText(q.v), 14, y, z, q.hot ? col : fg, 'left'); say(`${q.m.toFixed(2)} m high`, 14, y + 20, 14, fg, 'left', G.BODY, '700 '); c.globalAlpha = 1; }
    }
    const b = this.banner; if (b && b.t < b.life) { const z = Math.min(92, W * .15) * b.k, pop = 1 + .8 * Math.max(0, 1 - b.t / .08), al = b.t > b.life - .2 ? (b.life - b.t) / .2 : 1; c.save(); c.globalAlpha = al; c.translate(cx, H * (small ? .52 : .4)); c.rotate(-.07); c.scale(pop, pop); say(b.s, 0, 0, z, b.col || fg); c.restore(); }
    if (this.note) say(this.note.s, cx, H * (small ? .52 : .4) + 40, small ? 15 : 19, fg);
    if (this.intro > 0) { const a = clamp(this.intro * 3, 0, 1) * clamp((2.1 - this.intro) * 7, 0, 1); c.globalAlpha = a; c.save(); c.translate(cx, H * .44); c.rotate(-.05); c.fillStyle = fg; c.fillRect(-W, -46, W * 2, 92); let z = Math.min(40, W * .08); c.fillStyle = bg; c.textAlign = 'center'; c.font = `${z}px ${G.DISPLAY}`; while (c.measureText(this.club.n).width > W - 28 && z > 14) c.font = `${z -= 2}px ${G.DISPLAY}`; c.fillText(this.club.n, 0, 6); c.font = `16px ${G.BODY}`; c.fillText(this.club.q, 0, 32); c.restore(); c.globalAlpha = 1; }
  },
  /* swap one signing in without stopping the rally */
  seat(r) { const b = this.bot(0, r), st = A.star(this.s.sign[r]); b.star = st; b.h = st.h; b.num = A.STARS.indexOf(st) + 1; b.tails = null; b.J = 1.42 + Math.min(.55, .06 * Math.log2(1 + this.pw(r) / 10)); }
};
}
