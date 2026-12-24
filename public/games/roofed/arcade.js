/* Arcade movement: hand-posed 2D figures with a deep crouch, an explosive jump, a long hang and a one-frame snap.
   Units: 1 = one player's height. Every pose lives in body space, facing +x, origin on the floor under the hips. */
{
const G = window.G, { TAU, clamp, mix, sm } = G;
const A = G.Arc = {};

/* ---- original roster ---- */
A.STARS = [
  { id: 'you', name: 'You', role: 'H', h: 1, hair: 'short', skin: '#c98d62', hc: '#2a1c1a', line: 'The rookie. Works for free.' },
  { id: 'kidlat', name: 'Kidlat', role: 'H', h: 1.02, hair: 'spiky', skin: '#b97a50', hc: '#ffd23f', line: 'Hits first. Thunder comes later.' },
  { id: 'tala', name: 'Tala', role: 'H', h: 1, hair: 'pony', skin: '#d7a077', hc: '#3a2430', line: 'Her run-up starts in another barangay.' },
  { id: 'boom', name: 'Ate Boom', role: 'H', h: 1.06, hair: 'afro', skin: '#8f5a3c', hc: '#23161b', line: 'Breaks floors. Pays for none of them.' },
  { id: 'habagat', name: 'Habagat', role: 'H', h: 1.1, hair: 'long', skin: '#c08a66', hc: '#dfe7f2', line: 'Storm signal number five.' },
  { id: 'jun', name: 'Cousin Jun', role: 'S', h: .98, hair: 'bowl', skin: '#cf9a70', hc: '#2b2024', line: 'Was told there would be food.' },
  { id: 'kamay', name: 'DJ Kamay', role: 'S', h: .99, hair: 'band', skin: '#a86f49', hc: '#1f1a24', line: 'Every set lands on the beat.' },
  { id: 'maestra', name: 'Maestra', role: 'S', h: 1.03, hair: 'bun', skin: '#d9a883', hc: '#5a2b20', line: 'Grades every pass. Nobody passes.' },
  { id: 'tito', name: 'Tito Boy', role: 'L', h: .97, hair: 'cap', skin: '#bd8259', hc: '#33475c', line: 'Played varsity. In 1994.' },
  { id: 'bunso', name: 'Bunso', role: 'L', h: .84, hair: 'spiky', skin: '#cb9268', hc: '#30202a', line: 'Small. Already under it.' },
  { id: 'lola', name: 'Lola Libero', role: 'L', h: .88, hair: 'bun', skin: '#c99a78', hc: '#e4e0da', line: 'Nothing has touched her floor since 1974.' },
  { id: 'kuya', name: 'Tall Neighbour', role: 'B', h: 1.12, hair: 'short', skin: '#c58c63', hc: '#2c2226', line: 'Recruited after the ceiling fan incident.' },
  { id: 'pinto', name: 'Pinto', role: 'B', h: 1.16, hair: 'flat', skin: '#94603f', hc: '#1d171b', line: 'A door that jumps.' },
  { id: 'tore', name: 'Tore', role: 'B', h: 1.26, hair: 'bald', skin: '#a9714c', hc: '#1d171b', line: 'Planes have been asked to go around.' },
  { id: 'amihan', name: 'Amihan', role: 'H', h: 1.08, hair: 'pony', skin: '#e0b592', hc: '#a9d3e8', line: 'The cold wind. Habagat still owes her money.' },
  { id: 'orasan', name: 'Lolo Orasan', role: 'S', h: .97, hair: 'flat', skin: '#b98660', hc: '#e9e4da', line: 'Has not been early or late since 1961.' },
  { id: 'muning', name: 'Muning', role: 'L', h: .9, hair: 'bun', skin: '#a8704a', hc: '#e79a4c', line: 'Always lands on her feet. Naps after.' },
  { id: 'poste', name: 'Poste', role: 'B', h: 1.32, hair: 'spiky', skin: '#c98f66', hc: '#4a3a5c', line: 'Was a street light until last season.' }
];
A.star = id => A.STARS.find(s => s.id === id);

/* ---- poses ---- */
const Q = (px, py, lean, arch, head, hr, hl, fr, fl, tr = 0, tl = 0, er = -1, el = -1) => [px, py, lean, arch, head, ...hr, ...hl, ...fr, ...fl, tr, tl, er, el];
const P = A.P = {
  ready: Q(0, .33, .42, .02, -.25, [.2, -.12], [.23, -.09], [-.14, 0], [.15, 0]),
  load: Q(-.03, .2, 1.02, .05, -.62, [-.25, .08], [-.27, .03], [-.13, 0], [.16, 0]),
  launch: Q(.02, .47, -.02, -.05, -.32, [-.02, .38], [.15, .36], [-.17, -.02], [-.06, .05], -1.1, -.9),
  bow: Q(.05, .45, -.44, -.1, .06, [-.29, .1], [.25, .27], [-.27, .27], [-.2, .11], -1.5, -1.2),
  bow2: Q(.07, .45, -.58, -.14, .16, [-.34, .03], [.24, .29], [-.29, .34], [-.24, .17], -1.7, -1.4),
  hit: Q(.02, .44, .16, .02, -.18, [.16, .37], [.14, -.18], [-.08, .07], [.05, .03], -.6, -.4),
  follow: Q(-.05, .44, .95, .1, -.42, [.13, -.29], [-.18, -.02], [.03, .1], [.2, .19], -.1, .25),
  fall: Q(0, .42, .3, 0, -.12, [.17, 0], [-.19, .02], [-.11, .02], [.09, .07], -.6, -.3),
  land: Q(0, .21, .8, .06, -.5, [.2, -.13], [-.23, .02], [-.16, 0], [.17, 0]),
  passLoad: Q(-.02, .23, .72, .05, -.55, [.24, -.2], [.24, -.19], [-.22, 0], [.2, 0]),
  pass: Q(.03, .33, .4, 0, -.42, [.385, -.03], [.385, -.03], [-.2, 0], [.2, 0], -.4, 0),
  blast: Q(-.08, .24, -.16, -.05, -.05, [.37, .1], [.37, .09], [-.3, 0], [.24, 0], 0, .6),
  setLoad: Q(0, .3, .1, 0, -.5, [.11, .15], [.08, .17], [-.12, 0], [.12, 0]),
  set: Q(.01, .47, -.06, -.04, -.42, [.13, .37], [.08, .385], [-.12, -.01], [.02, .05], -1, -.7),
  blockUp: Q(0, .46, .03, -.03, -.24, [.15, .365], [.09, .385], [-.13, .06], [-.04, .02], -1.1, -.9),
  press: Q(-.04, .45, .28, .04, -.28, [.28, .27], [.24, .31], [.02, .03], [.1, .1], -.6, -.5),
  dive: Q(-.12, .1, 1.38, -.1, -.95, [.375, .1], [.36, .05], [-.55, .2], [-.5, .06], -1.6, -1.5),
  cheer: Q(0, .43, -.12, -.06, -.2, [.2, .33], [-.2, .33], [-.13, 0], [.13, 0], 0, 0),
  sad: Q(-.02, .2, .72, .12, .5, [.05, -.33], [.12, -.31], [-.3, 0], [.12, 0], -1.2, 0)
};
const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const run = (ph, k) => { const F = p => [Math.cos(p) * .25 * k, Math.max(0, -Math.sin(p)) * .19 * k], a = F(ph), b = F(ph + Math.PI), c = Math.cos(ph); return Q(.02, .335 + .018 * Math.cos(ph * 2), mix(.35, .78, k), .03, -.45 * k, [-.2 * c * k + .03, -.13 + .05 * Math.abs(c)], [.2 * c * k + .03, -.13 + .05 * Math.abs(c)], a, b, a[1] > .02 ? -.9 : 0, b[1] > .02 ? -.9 : 0); };

/* ---- timelines, in seconds from ball contact ---- */
const SEQ = {
  hit: [[-.62, 'load'], [-.49, 'load'], [-.43, 'launch'], [-.31, 'launch'], [-.2, 'bow'], [-.035, 'bow2'], [0, 'hit'], [.035, 'hit'], [.12, 'follow'], [.27, 'follow'], [.38, 'fall'], [.48, 'land'], [.6, 'land'], [.82, 'ready']],
  block: [[-.36, 'load'], [-.27, 'load'], [-.21, 'blockUp'], [-.03, 'blockUp'], [.03, 'press'], [.17, 'press'], [.28, 'fall'], [.38, 'land'], [.46, 'land'], [.62, 'ready']],
  set: [[-.26, 'setLoad'], [-.07, 'setLoad'], [.02, 'set'], [.17, 'set'], [.42, 'ready']],
  pass: [[-.3, 'passLoad'], [-.07, 'passLoad'], [.02, 'pass'], [.18, 'pass'], [.42, 'ready']],
  blast: [[-.3, 'passLoad'], [-.02, 'passLoad'], [.03, 'blast'], [.4, 'blast'], [.68, 'ready']],
  dive: [[-.34, 'load'], [-.24, 'load'], [-.06, 'dive'], [.62, 'dive'], [.98, 'ready']]
};
const sample = (k, u) => { const s = SEQ[k]; if (u <= s[0][0]) return P[s[0][1]]; for (let i = 1; i < s.length; i++) if (u <= s[i][0]) { const a = s[i - 1], b = s[i]; if (a[1] === b[1]) return P[a[1]]; const q = (u - a[0]) / (b[0] - a[0]); return lerp(P[a[1]], P[b[1]], b[0] - a[0] < .07 ? q : sm(q)); } return P.ready; };
const out3 = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
const LIFT = {
  hit: (u, J) => u < -.47 ? 0 : u < -.17 ? J * out3((u + .47) / .3) : u < .09 ? J * (1 + .02 * Math.sin((u + .17) * 12)) : Math.max(0, J * (1 - Math.pow((u - .09) / .37, 2))),
  block: (u, J) => u < -.25 ? 0 : u < -.02 ? J * out3((u + .25) / .23) : u < .12 ? J : Math.max(0, J * (1 - Math.pow((u - .12) / .25, 2))),
  set: (u, J) => u < -.06 ? 0 : u < .06 ? J * out3((u + .06) / .12) : Math.max(0, J * (1 - Math.pow((u - .06) / .22, 2)))
};
/* where hands meet the ball, from the floor under the hips, for a player of height h */
A.contact = (kind, h, J = 0) => kind === 'hit' ? [.26 * h, 1.17 * h + J] : kind === 'set' ? [.12 * h, 1.24 * h + J * .75] : kind === 'dive' ? [.62 * h, .3 * h] : [.5 * h, .7 * h];

let uid = 0;
A.Bot = class {
  constructor(o) { Object.assign(this, { x: 0, z: 0, f: 1, home: 0, num: 1, team: 0, y: 0, vx: 0 }, o); this.h = o.h || this.star.h; this.J = o.J || 1.45; this.plan = []; this.ph = 0; this.seed = uid++ * 1.7; this.ghost = []; this.hand = []; this.p = P.ready; this.moodT = 0; this.sq = 0; this.tails = null; this.kick = 0; }
  /* do `kind` so the ball is met at world x `cx`, time t */
  act(kind, t, cx, o = {}) {
    const k = kind === 'blast' ? 'pass' : kind, a = { kind, t, J: o.J == null ? ({ hit: this.J, block: this.J * .7, set: .34 }[kind] || 0) : o.J, u0: SEQ[kind][0][0], u1: SEQ[kind][SEQ[kind].length - 1][0], ...o };
    a.go = kind === 'block' ? cx : cx - this.f * A.contact(k, this.h)[0]; a.from = kind === 'hit' ? a.go - this.f * (o.short ? .35 : .95) : a.go; this.plan.push(a); this.plan.sort((p, q) => p.t - q.t); return a;
  }
  clear(T) { this.plan = this.plan.filter(a => a.t + a.u0 < T && a.t + a.u1 > T); }
  feel(m, d = 1.2) { this.mood = m; this.moodT = d; }
  step(T, dt) {
    while (this.plan.length && this.plan[0].t + this.plan[0].u1 < T) this.plan.shift();
    const a = this.plan[0], u = a ? T - a.t : 0, on = a && u >= a.u0; let want, key, rate = 26; const goal = a ? a.from : this.home; this.moodT -= dt;
    if (on) {
      key = a.kind; want = sample(a.kind, u); rate = u > -.05 && u < .15 ? 90 : 34; this.y = LIFT[a.kind] ? LIFT[a.kind](u, a.J) : 0;
      if (a.kind === 'hit') { const x = u < -.47 ? a.from : u < 0 ? mix(a.from, a.go, sm((u + .47) / .47) * .85 + .15 * clamp((u + .47) / .47, 0, 1)) : a.go + this.f * .22 * sm(u / .46); this.x += (x - this.x) * Math.min(1, dt * (u < -.47 ? 16 : 60)); }
      else if (a.kind === 'blast' && u > 0) { this.x = a.go - this.f * .62 * out3(u / .34); }
      else if (a.kind === 'dive') this.x += (a.go - this.x) * Math.min(1, dt * 15);
      else this.x += (a.go - this.x) * Math.min(1, dt * 20);
      this.vx = 0; const was = a.pu == null ? u - dt : a.pu; a.pu = u;
      const cross = v => was < v && u >= v; if (a.kind === 'hit' && cross(-.45) || a.kind === 'block' && cross(-.24)) { this.sq = .2; if (this.on) this.on('jump', this, a); } if (a.kind === 'hit' && cross(.46) || a.kind === 'block' && cross(.37)) { this.sq = -.2; if (this.on) this.on('land', this, a); }
    } else {
      this.y *= Math.max(0, 1 - dt * 14); const left = a ? Math.max(.04, a.t + a.u0 - T) : 1, d = goal - this.x, sp = Math.abs(d) < .02 ? 0 : clamp(d / Math.min(left, .4), -6.2, 6.2); this.vx += (sp - this.vx) * Math.min(1, dt * 16); this.x += this.vx * dt; const v = Math.abs(this.vx);
      if (v > .5) { key = 'run'; this.ph -= dt * (6 + v * 2.6) * Math.sign(this.vx) * this.f; want = run(this.ph, clamp(v / 3.2, .35, 1)); if (this.vx * this.f < 0) { want = want.slice(); want[2] *= .35; } }
      else if (this.moodT > 0 && this.mood) { key = this.mood; want = P[this.mood]; if (key === 'cheer') { this.y = Math.abs(Math.sin(T * 9 + this.seed)) * .22; } }
      else { key = 'ready'; want = P.ready.slice(); const b = Math.sin(T * 5 + this.seed) * .012; want[1] += b; want[6] -= b; want[8] -= b; }
    }
    this.key = key; this.p = lerp(this.p, want, Math.min(1, dt * rate)); this.sq *= Math.max(0, 1 - dt * 9);
    this.u = on ? u : null; this.kind = on ? a.kind : null;
    /* ghosts on the way up, and the path of the hitting hand */
    if (on && a.kind === 'hit' && u > -.46 && u < -.2) { this.gt = (this.gt || 0) + dt; if (this.gt > .035) { this.gt = 0; this.ghost.push({ p: this.p, x: this.x, y: this.y, a: .5 }); } } this.ghost = this.ghost.filter(g => (g.a -= dt * 1.9) > 0);
    if (on && a.kind === 'hit' && u > -.05 && u < .13) { const j = solve(this.p), s = this.h; this.hand.push([this.x + this.f * j.hr[0] * s, this.y + j.hr[1] * s, this.x + this.f * j.er[0] * s, this.y + j.er[1] * s]); } else if (this.hand.length) this.hand.splice(0, 2); if (this.hand.length > 14) this.hand.shift();
    this.hairStep(dt);
  }
  hairStep(dt) {
    const k = this.star.hair, spec = { pony: [[-.85, .45, 6, .5]], band: [[-1, .1, 4, .42], [-1, -.1, 5, .42]], long: [[-.9, .5, 7, .5], [-.95, .1, 7, .5], [-.7, -.35, 6, .5]] }[k]; if (!spec) return;
    const j = solve(this.p), R = .15 * this.h, hx = this.x + this.f * j.head[0] * this.h, hy = this.y + j.head[1] * this.h; if (!this.tails) this.tails = spec.map(q => Array.from({ length: q[2] }, () => ({ x: hx, y: hy, px: hx, py: hy })));
    const q = Math.min(dt, .025); this.tails.forEach((t, i) => { const [ax, ay, n, l] = spec[i], L = l * R; t[0].x = hx + this.f * ax * R; t[0].y = hy + ay * R; for (let m = 1; m < n; m++) { const p = t[m], vx = (p.x - p.px) * .9, vy = (p.y - p.py) * .9; p.px = p.x; p.py = p.y; p.x += vx - this.f * .25 * q * m * .3; p.y += vy - 7 * q * q; const o = t[m - 1], dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1e-6; p.x = o.x + dx * L / d; p.y = o.y + dy * L / d; } });
  }
};

/* ---- body: two-bone limbs from hand and foot targets ---- */
const TH = .215, SH = .215, UA = .19, FA = .205, TORSO = .27;
const ik = (o, t, a, b, s) => { let dx = t[0] - o[0], dy = t[1] - o[1], d = Math.hypot(dx, dy) || 1e-6; const m = (a + b) * .995; dx /= d; dy /= d; d = Math.min(d, m); const e = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - e * e)) * s; return [[o[0] + dx * e - dy * h, o[1] + dy * e + dx * h], [o[0] + dx * d, o[1] + dy * d]]; };
const solve = A.solve = p => {
  const [px, py, lean, arch, head, hrx, hry, hlx, hly, frx, fry, flx, fly, tr, tl, er, el] = p, sx = Math.sin(lean), cy = Math.cos(lean), neck = [px + sx * TORSO, py + cy * TORSO], mid = [px + sx * TORSO * .5 - cy * arch, py + cy * TORSO * .5 + sx * arch], sh = [neck[0] - sx * .035, neck[1] - cy * .035];
  const ha = lean * .4 + head, hd = [neck[0] + Math.sin(ha) * .125, neck[1] + Math.cos(ha) * .125], [er2, hr] = ik(sh, [sh[0] + hrx, sh[1] + hry], UA, FA, er), [el2, hl] = ik(sh, [sh[0] + hlx, sh[1] + hly], UA, FA, el), [kr, fr] = ik([px, py], [frx, fry + .035], TH, SH, 1), [kl, fl] = ik([px, py], [flx, fly + .035], TH, SH, 1);
  return { hip: [px, py], mid, neck, sh, head: hd, ha, er: er2, hr, el: el2, hl, kr, fr, kl, fl, tr, tl };
};

/* ---- colours ---- */
A.LOOKS = {
  colour: { bg: '#33283f', fg: '#fff4e2', line: '#1e131f', wall: '#3d3050', stand: ['#54416a', '#4a395f', '#403253'], crowd: ['#8d6f98', '#c98d7a', '#6f7fae', '#d9b38c', '#7d5f8a', '#a8566a'], out: '#1d6a70', court: '#d66a45', court2: '#c65b3a', kit: [['#ffc832', '#22305f'], ['#e9e4dc', '#6a2239']] }
};
/* ---- paper dolls ----
   Stroking hundreds of round lines a frame is slow on laptop graphics. So every limb, head and shirt number is painted once into one
   sheet of parts, and a figure is then only parts being moved and turned. It looks the same and costs a fraction. */
const PARTS = { W: 2048, H: 1024, STEP: 1.12, PAD: 2, GAP: 3, c: null, map: new Map(), rows: [], y: 0 };
/* reading from a frozen copy is quicker than from a live canvas, so one is taken whenever the sheet has been quiet for a moment */
const stale = () => { const b = PARTS.bmp; PARTS.bmp = null; if (b) b.close(); PARTS.v = (PARTS.v || 0) + 1; clearTimeout(PARTS.wait); if (window.createImageBitmap) PARTS.wait = setTimeout(() => { const v = PARTS.v; createImageBitmap(PARTS.c.canvas).then(n => { if (v === PARTS.v) PARTS.bmp = n; else n.close(); }, () => {}); }, 160); };
const part = (key, w, h, fn) => {
  let q = PARTS.map.get(key); if (q) return q; if (!PARTS.c) { const cv = document.createElement('canvas'); cv.width = PARTS.W; cv.height = PARTS.H; PARTS.c = cv.getContext('2d'); } w = Math.ceil(w); h = Math.ceil(h);
  let row = PARTS.rows.find(r => r.h >= h && r.h <= h * 1.35 + 2 && r.x + w + PARTS.GAP <= PARTS.W); if (!row) { if (PARTS.y + h + PARTS.GAP > PARTS.H) { A.freshParts(); return part(key, w, h, fn); } row = { x: PARTS.GAP, y: PARTS.y + PARTS.GAP, h }; PARTS.y += h + PARTS.GAP; PARTS.rows.push(row); }
  q = { x: row.x, y: row.y, w, h }; row.x += w + PARTS.GAP; const c = PARTS.c; c.save(); c.setTransform(1, 0, 0, 1, q.x, q.y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); fn(c, q); c.restore(); PARTS.map.set(key, q); stale(); return q;
};
/* forget every part: when the sheet is full, or when the shirt font has just arrived */
A.PARTS = PARTS; A.freshParts = () => { stale(); PARTS.map.clear(); PARTS.rows = []; PARTS.y = 0; if (PARTS.c) { PARTS.c.setTransform(1, 0, 0, 1, 0, 0); PARTS.c.clearRect(0, 0, PARTS.W, PARTS.H); } };
const size = v => Math.pow(PARTS.STEP, Math.ceil(Math.log(Math.max(2, v)) / Math.log(PARTS.STEP) - .001));
const doll = (c, ops, X, Y, S, f, star, j, H, L, num, short) => {
  const m = c.getTransform(), px = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1, { lw, ghost } = H, R = PARTS.PAD, list = [], r0 = .15 * S;
  /* a round-ended line from the sheet. bones keep their length, so one part fits; the rest stretch it by a hair */
  const line = (pts, w, col) => { const b = size(w * px), k = w / b, st = Math.max(2, b * .08); for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), n = d / k, long = Math.round(n / st), len = long * st, q = part(col + b.toFixed(1) + '/' + long, R * 2 + b + len, b + R * 2, g => { g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = b; g.beginPath(); g.moveTo(R + b / 2, R + b / 2); g.lineTo(R + b / 2 + len + .01, R + b / 2); g.stroke(); }); list.push(q, q.w, q.h, d ? dx / d * k : k, d ? dy / d * k : 0, x0, y0, -R - b / 2, -R - b / 2, long ? n / len : 1); } };
  const pix = o => o.map(q => [X(q), Y(q)]), bend = o => o.curve ? [0, .25, .5, .75, 1].map(u => { const [a, b, e] = o.curve, v = 1 - u; return [v * v * a[0] + 2 * v * u * b[0] + u * u * e[0], v * v * a[1] + 2 * v * u * b[1] + u * u * e[1]]; }) : pix(o.pts);
  const head = pass => {
    if (H.tails) for (const t of H.tails) line(t, r0 * (star.hair === 'band' ? .22 : star.hair === 'long' ? .55 : .5) + (pass === 'line' ? lw * 2 : 0), pass === 'line' ? L.line : ghost || (star.hair === 'band' ? H.kit : H.hair));
    const b = size(r0 * px), k = r0 / b, w = b * 4.4, a = j.ha * f * .8, q = part(['h', star.hair, H.skin, H.hair, H.kit, ghost, pass, H.mood, Math.round(lw / r0 * 30), b.toFixed(1)].join(), w, w, g => { g.lineCap = g.lineJoin = 'round'; if (pass === 'line') g.strokeStyle = L.line; A.head(g, w / 2, w / 2, b, 1, 0, star, { ...H, tails: null, lw: lw / k, pass }); }), co = Math.cos(a) * k, si = Math.sin(a) * k; list.push(q, q.w, q.h, co, si, X(j.head), Y(j.head), -w / 2, -w / 2, f);
  };
  if (!ghost && !H.flat) for (const o of ops) if (o.head) head('line'); else if (!o.num) line(bend(o), o.w + lw * 2, L.line);
  for (const o of ops) if (o.head) head('fill'); else if (o.num) { if (ghost) continue; const z = size(.1 * S * px), k = .1 * S / z, w = z * 2.6, h = z * 1.5, q = part(['n', num, short, z.toFixed(1)].join(), w, h, g => { g.fillStyle = short; g.font = `${z}px ${G.DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, w / 2, h / 2); }), a = Math.atan2(j.neck[0] - j.hip[0], j.neck[1] - j.hip[1]) * f; list.push(q, q.w, q.h, Math.cos(a) * k, Math.sin(a) * k, X(j.mid) - f * .012 * S, Y(j.mid) - .02 * S, -w / 2, -h / 2, 1); } else line(bend(o), o.w, ghost || o.col);
  /* every part exists now, so the sheet is not written to again while it is being read */
  const img = PARTS.bmp || PARTS.c.canvas; for (let i = 0; i < list.length; i += 10) { const q = list[i], w = list[i + 1], h = list[i + 2], ux = list[i + 3], uy = list[i + 4], x = list[i + 5], y = list[i + 6], s = list[i + 9]; c.setTransform((m.a * ux + m.c * uy) * s, (m.b * ux + m.d * uy) * s, m.c * ux - m.a * uy, m.d * ux - m.b * uy, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f); c.drawImage(img, q.x, q.y, w, h, list[i + 7], list[i + 8], w, h); } c.setTransform(m);
};
/* paint one figure. S = pixels per body height, (ox, oy) = floor point under the hips.
   Two passes: one outline round the whole silhouette, then flat colour on top, so no limb draws a border over another.
   Depth comes from tone alone: far limbs are darkest, the shirt sits a step behind the near sleeve. No lines inside the body. */
const tones = new Map();
const dim = (hex, k = .27) => { const id = hex + k; let v = tones.get(id); if (!v) { const n = parseInt(hex.slice(1), 16), q = [30, 19, 31]; v = '#' + [n >> 16, n >> 8 & 255, n & 255].map((a, i) => Math.round(mix(a, q[i], k)).toString(16).padStart(2, '0')).join(''); tones.set(id, v); } return v; };
A.paint = (c, p, ox, oy, S, f, star, o = {}) => {
  const L = o.look, j = solve(p), kx = 1 - (o.sq || 0) * .55, ky = 1 + (o.sq || 0), X = q => ox + f * q[0] * S * kx, Y = q => oy - q[1] * S * ky, lw = Math.max(1.2, S * .027), ghost = o.ghost, k = o.kit || L.kit[o.team || 0], skin = star.skin || '#c58c63', hair = star.hc || '#2b2024', [kit, short] = k, ops = [];
  const seg = (pts, w, col) => ops.push({ pts, w: w * S, col }), at = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
  const leg = (n, ft, toe, t) => {
    const a = toe * .9, tip = [ft[0] + Math.cos(a) * .085, ft[1] + Math.sin(a) * .085 - .012], heel = [ft[0] - Math.cos(a) * .025, ft[1] - Math.sin(a) * .025 - .012];
    seg([j.hip, n, ft], .068, t(skin)); seg([at(n, ft, .5), ft], .072, t(kit)); seg([heel, tip], .07, t(short)); seg([at(n, j.hip, .1), at(n, ft, .12)], .088, t('#3b3046')); seg([j.hip, at(j.hip, n, .56)], .112, t(short));
  };
  const arm = (e, h, t) => { seg([j.sh, e, h], .055, t(skin)); seg([h, h], .074, t(skin)); seg([j.sh, at(j.sh, e, .55)], .078, t(kit)); };
  const same = v => v, up = p[6] > .2 || p[5] < -.15;
  arm(j.el, j.hl, dim); leg(j.kl, j.fl, j.tl, dim);
  /* torso with a real curve through the spine */
  const bow = [[X(j.hip), Y(j.hip)], [X(j.mid) * 2 - (X(j.hip) + X(j.neck)) / 2, Y(j.mid) * 2 - (Y(j.hip) + Y(j.neck)) / 2], [X(j.sh), Y(j.sh)]]; ops.push({ w: .15 * S, col: dim(kit, .1), curve: bow, path: () => { c.moveTo(X(j.hip), Y(j.hip)); c.quadraticCurveTo(X(j.mid) * 2 - (X(j.hip) + X(j.neck)) / 2, Y(j.mid) * 2 - (Y(j.hip) + Y(j.neck)) / 2, X(j.sh), Y(j.sh)); } }); seg([j.hip, at(j.hip, j.mid, .22)], .158, short); leg(j.kr, j.fr, j.tr, same);
  if (o.num && S > 44) ops.push({ num: 1 });
  /* a raised near arm passes behind the face, so it drops half a tone */
  if (up) arm(j.er, j.hr, v => dim(v, .13)); ops.push({ head: 1 }); if (!up) arm(j.er, j.hr, same);
  const trace = q => { c.beginPath(); if (q.path) q.path(); else { c.moveTo(X(q.pts[0]), Y(q.pts[0])); for (let i = 1; i < q.pts.length; i++) c.lineTo(X(q.pts[i]), Y(q.pts[i])); } }, H = { skin, hair, kit, lw, ghost, mood: o.mood, tails: o.tails, flat: o.flat }, hd = pass => A.head(c, X(j.head), Y(j.head), .15 * S, f, j.ha, star, { ...H, pass });
  if (o.fast) return doll(c, ops, X, Y, S, f, star, j, H, L, o.num, short);
  c.save(); c.lineCap = c.lineJoin = 'round';
  if (!ghost) { c.strokeStyle = L.line; for (const q of ops) if (q.head) { hd('line'); c.strokeStyle = L.line; } else if (!q.num) { trace(q); c.lineWidth = q.w + lw * 2; c.stroke(); } }
  for (const q of ops) {
    if (q.head) hd('fill');
    else if (q.num) { if (ghost) continue; const m = j.mid; c.save(); c.translate(X(m) - f * .012 * S, Y(m) - .02 * S); c.rotate(Math.atan2(j.neck[0] - j.hip[0], j.neck[1] - j.hip[1]) * f); c.fillStyle = short; c.font = `${.1 * S}px ${G.DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.num, 0, 0); c.restore(); }
    else { trace(q); c.strokeStyle = ghost || q.col; c.lineWidth = q.w; c.stroke(); }
  }
  c.restore();
};
/* head shapes in units of the head's radius: [colour, path]. Everything before 'face' sits behind the front hair */
const crown = (c, front, back, up) => { c.moveTo(.86, front); c.quadraticCurveTo(.5, front - .34, .1, front - .02); c.quadraticCurveTo(-.25, front + .1, -.42, -.02); c.lineTo(-.52, back); c.quadraticCurveTo(-1.06, back - .1, -1.06, -.3); c.quadraticCurveTo(-1.02, -up, 0, -up); c.quadraticCurveTo(1, -up + .02, .98, -.42); c.closePath(); };
const poly = (...q) => c => { q.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.closePath(); };
/* jaw is a touch narrower than the skull, so the head has a direction */
const SKULL = c => { c.moveTo(-.86, -.2); c.quadraticCurveTo(-.9, -1, 0, -1); c.quadraticCurveTo(.92, -.98, .92, -.05); c.quadraticCurveTo(.94, .72, .42, .96); c.quadraticCurveTo(-.1, 1.06, -.52, .7); c.quadraticCurveTo(-.86, .42, -.86, -.2); };
const BACK = { afro: [['hair', c => c.arc(-.16, -.34, 1.5, 0, TAU)]], bun: [['hairDim', c => c.arc(-.72, -1.02, .5, 0, TAU)]] };
const FRONT = {
  short: [['hair', c => crown(c, -.42, .3, 1.2)]], pony: [['hair', c => crown(c, -.36, .42, 1.22)]],
  spiky: [['hair', poly([.9, -.34], [1.28, -.92], [.74, -.98], [.86, -1.7], [.26, -1.22], [.02, -1.98], [-.36, -1.24], [-.98, -1.76], [-.92, -.98], [-1.62, -1.02], [-1.14, -.44], [-1.52, -.02], [-.98, .1], [-1.02, .5], [-.56, .3], [-.44, -.06], [-.12, -.34], [.02, -.06], [.28, -.44], [.46, -.14], [.62, -.46])]],
  bowl: [['hair', c => { c.moveTo(1.04, -.16); c.quadraticCurveTo(.2, -.36, -.42, -.1); c.lineTo(-.46, .36); c.quadraticCurveTo(-1.16, .46, -1.18, -.18); c.quadraticCurveTo(-1.14, -1.3, 0, -1.3); c.quadraticCurveTo(1.14, -1.28, 1.04, -.16); }]],
  afro: [['hair', c => { c.moveTo(.9, -.46); c.quadraticCurveTo(.3, -.66, -.2, -.38); c.quadraticCurveTo(-.5, -.1, -.6, .4); c.lineTo(-1.2, .2); c.lineTo(-.8, -1); c.lineTo(.6, -1.2); c.closePath(); }]],
  flat: [['hair', poly([.9, -.44], [.98, -1.52], [-.86, -1.62], [-1.02, -.3], [-.86, .34], [-.5, .26], [-.4, -.34])]],
  cap: [['hair', c => { c.moveTo(1.02, -.34); c.lineTo(-1.02, -.2); c.quadraticCurveTo(-1.12, -1.26, 0, -1.28); c.quadraticCurveTo(1.04, -1.24, 1.02, -.34); }], ['hairDim', c => { c.moveTo(.6, -.52); c.quadraticCurveTo(1.5, -.56, 1.86, -.22); c.quadraticCurveTo(1.4, -.2, .64, -.24); c.closePath(); }]],
  band: [['hair', c => crown(c, -.5, .34, 1.26)], ['kit', c => { c.moveTo(.98, -.5); c.quadraticCurveTo(0, -.72, -1.06, -.3); c.lineTo(-1.06, -.02); c.quadraticCurveTo(0, -.42, .98, -.22); c.closePath(); }]], bald: []
};
FRONT.bun = FRONT.long = FRONT.pony;
A.head = (c, x, y, r, f, ang, star, o) => {
  const k = star.hair, { ghost, lw } = o, line = o.pass === 'line', col = { skin: o.skin, hair: o.hair, hairDim: dim(o.hair, .3), kit: o.kit }, back = BACK[k] || [], front = FRONT[k] || [];
  if (o.tails) for (const t of o.tails) { c.beginPath(); t.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = r * (k === 'band' ? .22 : k === 'long' ? .55 : .5) + (line ? lw * 2 : 0); if (!line) c.strokeStyle = ghost || (k === 'band' ? o.kit : o.hair); c.stroke(); }
  c.save(); c.translate(x, y); c.rotate(ang * f * .8); c.scale(f * r, r);
  if (line) { c.lineWidth = lw * 2 / r; for (const [, fn] of [...back, ['skin', SKULL], ...front]) { c.beginPath(); fn(c); c.stroke(); } c.restore(); return; }
  const fill = ([key, fn]) => { c.beginPath(); fn(c); c.fillStyle = ghost || col[key]; c.fill(); };
  back.forEach(fill); fill(['skin', SKULL]);
  if (!ghost) {
    c.fillStyle = '#17121a'; for (const ex of [.24, .68]) { c.beginPath(); c.ellipse(ex, .12, .085, o.mood === 'happy' ? .06 : .2, 0, 0, TAU); c.fill(); } c.strokeStyle = '#17121a'; c.lineWidth = .1; c.beginPath(); if (o.mood === 'fierce') { c.moveTo(.06, -.28); c.lineTo(.4, -.12); c.moveTo(.88, -.26); c.lineTo(.6, -.12); } else { c.moveTo(.1, -.2); c.lineTo(.36, -.22); c.moveTo(.58, -.22); c.lineTo(.82, -.18); } c.stroke(); if (o.mood === 'happy' || o.mood === 'fierce') { c.beginPath(); c.ellipse(.5, .56, .16, o.mood === 'happy' ? .13 : .09, 0, 0, TAU); c.fill(); }
    if (k === 'bald') { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = .13; c.beginPath(); c.arc(-.1, -.3, .5, 3.7, 4.6); c.stroke(); }
  }
  front.forEach(fill); c.restore();
};
/* a jump's afterimage: painted once as a flat shape, then only faded, so overlapping limbs don't show through */
const pool = Array.from({ length: 28 }, () => null); let poolAt = 0;
const ghostImage = (g, S, f, star, look) => { const i = poolAt++ % pool.length, cv = pool[i] = pool[i] || document.createElement('canvas'), w = Math.ceil(S * .9), h = Math.ceil(S * .9); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(.5, 0, 0, .5, 0, 0); A.paint(x, g.p, S * .9, S * 1.6, S, f, star, { look, ghost: '#fff4e2' }); return cv; };
/* the world-space wrapper used in matches */
A.draw = (c, cam, b, o) => {
  const S = cam.s * cam.k(b.z) * b.h, ox = cam.X(b.x, b.z), oy = cam.Y(b.y, b.z), mood = b.kind === 'hit' && b.u > -.3 && b.u < .2 || b.kind === 'block' ? 'fierce' : b.key === 'cheer' ? 'happy' : null;
  if (b.x < cam.x0 - 1 || b.x > cam.x1 + 1) return;
  const sh = 1 - clamp(b.y / 3, 0, .6); c.fillStyle = o.look.ink ? (o.flip ? 'rgba(0,0,0,.16)' : 'rgba(241,236,226,.17)') : 'rgba(20,8,20,.32)'; c.beginPath(); c.ellipse(ox, cam.Y(0, b.z), S * .24 * sh, S * .045 * sh, 0, 0, TAU); c.fill();
  for (const g of b.ghost) { if (!g.img) { g.img = ghostImage(g, S, b.f, b.star, o.look); g.S = S; } const q = S / g.S * 2; c.globalAlpha = g.a * .8; c.drawImage(g.img, cam.X(g.x, b.z) - S * .9, cam.Y(g.y, b.z) - S * 1.6, g.img.width * q, g.img.height * q); } c.globalAlpha = 1;
  if (b.hand.length > 2) { const q = b.hand; c.fillStyle = o.ghost; c.globalAlpha = .75; c.beginPath(); q.forEach((h, i) => { const u = i / (q.length - 1), x = mix(h[2], h[0], 1.12), y = mix(h[3], h[1], 1.12); i ? c.lineTo(cam.X(x, b.z), cam.Y(y, b.z)) : c.moveTo(cam.X(x, b.z), cam.Y(y, b.z)); }); for (let i = q.length - 1; i >= 0; i--) { const h = q[i], u = 1 - .85 * i / (q.length - 1); c.lineTo(cam.X(mix(h[0], h[2], 1.2 * (1 - u)), b.z), cam.Y(mix(h[1], h[3], 1.2 * (1 - u)), b.z)); } c.fill(); c.globalAlpha = 1; }
  const tails = b.tails && b.tails.map(t => t.map(p => [cam.X(p.x, b.z), cam.Y(p.y, b.z)]));
  A.paint(c, b.p, ox, oy, S, b.f, b.star, { fast: !A.slow, look: o.look, team: b.team, kit: o.kit && b.team ? o.kit : null, num: b.num, sq: b.sq, tails, mood, flip: o.flip });
};
/* shop portrait: head and shoulders */
A.portrait = (star, look) => (c, w, h) => { if (!look.ink) { c.fillStyle = '#7a6796'; c.beginPath(); c.roundRect(0, 3, w, h - 6, 8); c.fill(); c.clip(); } const S = h * 1.62, p = ({ H: P.bow2, S: P.set, L: P.passLoad, B: P.blockUp })[star.role], j = solve(p), cx = mix(j.head[0], j.hip[0], .3), cy = mix(j.head[1], j.hip[1], .2); const ox = w / 2 - cx * S, oy = h * .5 + cy * S, spec = { pony: [[-.85, .45]], band: [[-1, .1], [-1, -.1]], long: [[-.9, .5], [-.95, .1], [-.7, -.35]] }[star.hair], hx = ox + j.head[0] * S, hy = oy - j.head[1] * S, r = .15 * S; A.paint(c, p, ox, oy, S, 1, star, { look, team: 0, mood: star.role === 'H' || star.role === 'B' ? 'fierce' : null, tails: spec && spec.map(([a, b], i) => [0, 1, 2, 3].map(n => [hx + a * r - n * r * .42, hy - b * r + n * n * r * .09 + n * i * r * .12])) }); };
}
