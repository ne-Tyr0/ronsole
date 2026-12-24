// A drawing context that writes SVG: exports the game's own figures as vector art.
const fs = require('fs'), vm = require('vm');
const M = require('path').join(__dirname, '../../../public/games/roofed/');
const r = v => +v.toFixed(1);
class Rec {
  constructor() { this.m = [1, 0, 0, 1, 0, 0]; this.st = []; this.out = []; this.d = ''; Object.assign(this, { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, lineCap: 'butt', lineJoin: 'miter' }); }
  save() { this.st.push({ m: this.m.slice(), f: this.fillStyle, s: this.strokeStyle, w: this.lineWidth, a: this.globalAlpha, c: this.lineCap, j: this.lineJoin }); }
  restore() { const q = this.st.pop(); this.m = q.m; this.fillStyle = q.f; this.strokeStyle = q.s; this.lineWidth = q.w; this.globalAlpha = q.a; this.lineCap = q.c; this.lineJoin = q.j; }
  mul(a, b, c, d, e, f) { const [A, B, C, D, E, F] = this.m; this.m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; }
  translate(x, y) { this.mul(1, 0, 0, 1, x, y); } scale(x, y) { this.mul(x, 0, 0, y, 0, 0); } rotate(t) { const c = Math.cos(t), s = Math.sin(t); this.mul(c, s, -s, c, 0, 0); }
  P(x, y) { const [a, b, c, d, e, f] = this.m; return r(a * x + c * y + e) + ' ' + r(b * x + d * y + f); }
  beginPath() { this.d = ''; } moveTo(x, y) { this.d += 'M' + this.P(x, y); } lineTo(x, y) { this.d += (this.d ? 'L' : 'M') + this.P(x, y); } closePath() { this.d += 'z'; }
  quadraticCurveTo(a, b, x, y) { this.d += 'Q' + this.P(a, b) + ' ' + this.P(x, y); } bezierCurveTo(a, b, c, d, x, y) { this.d += 'C' + this.P(a, b) + ' ' + this.P(c, d) + ' ' + this.P(x, y); }
  ellipse(x, y, rx, ry, rot, a0, a1) { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2) - 1e-6)), st = (a1 - a0) / n, k = 4 / 3 * Math.tan(st / 4); let a = a0; const q = (t, dx, dy) => [x + rx * (Math.cos(t) + dx), y + ry * (Math.sin(t) + dy)]; (this.d ? this.lineTo : this.moveTo).call(this, ...q(a, 0, 0)); for (let i = 0; i < n; i++) { const b = a + st; this.bezierCurveTo(...q(a, -k * Math.sin(a), k * Math.cos(a)), ...q(b, k * Math.sin(b), -k * Math.cos(b)), ...q(b, 0, 0)); a = b; } }
  arc(x, y, R, a, b) { this.ellipse(x, y, R, R, 0, a, b); }
  sc() { const [a, b, c, d] = this.m; return Math.sqrt(Math.abs(a * d - b * c)); }
  al() { return this.globalAlpha < 1 ? ` opacity="${r(this.globalAlpha)}"` : ''; }
  col(k, v) { const m = /rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/.exec(v); return m ? `${k}="rgb(${m[1]},${m[2]},${m[3]})" ${k}-opacity="${m[4]}"` : `${k}="${v}"`; }
  fill() { this.out.push(`<path d="${this.d}" ${this.col('fill', this.fillStyle)}${this.al()}/>`); }
  stroke() { this.out.push(`<path d="${this.d}" fill="none" ${this.col('stroke', this.strokeStyle)} stroke-width="${r(this.lineWidth * this.sc())}"${this.lineCap === 'round' ? ' stroke-linecap="round" stroke-linejoin="round"' : ''}${this.al()}/>`); }
  fillText() {}
  toString() { return this.out.join(''); }
}
const ctx = { console, Math, performance: { now: () => 0 }, document: { createElement: () => ({ getContext: () => new Rec() }), querySelector: () => null, addEventListener() {} }, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, matchMedia: () => ({ matches: false, addEventListener() {} }), Image: class {}, location: { protocol: 'file:' } }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['core', 'balls', 'arcade']) vm.runInContext(fs.readFileSync(M + f + '.js', 'utf8'), ctx, { filename: f });
const A = ctx.G.Arc, LOOK = A.LOOKS.colour;
const tails = (star, p, ox, oy, S, f, wind = .42, drop = .09) => { const j = A.solve(p), spec = { pony: [[-.85, .45]], band: [[-1, .1], [-1, -.1]], long: [[-.9, .5], [-.95, .1], [-.7, -.35]] }[star.hair]; if (!spec) return null; const hx = ox + f * j.head[0] * S, hy = oy - j.head[1] * S, R = .15 * S; return spec.map(([a, b], i) => [0, 1, 2, 3, 4].map(n => [hx + f * (a * R - n * R * wind), hy - b * R + n * n * R * drop + n * i * R * .12])); };
exports.fig = (id, pose, ox, oy, S, f = 1, o = {}) => { const c = new Rec(), star = { ...A.star(id), ...(o.star || {}) }, p = Array.isArray(pose) ? pose : A.P[pose]; A.paint(c, p, ox, oy, S, f, star, { look: LOOK, team: 0, mood: o.mood === undefined ? 'fierce' : o.mood, tails: tails(star, p, ox, oy, S, f, o.wind, o.drop), ...o, star: undefined }); return c.toString(); };
exports.Rec = Rec; exports.A = A; exports.G = ctx.G; exports.P = A.P;
