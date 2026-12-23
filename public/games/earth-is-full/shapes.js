// A small kit for building solid toy-like shapes out of triangles. Every shape is { p, n, i }: points, normals, triangles.
export const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);
const { sin, cos, PI, hypot, max, min, sign } = Math, TAU = PI * 2;

function grid(nu, nv, f) { // f(u, v) -> [x,y,z, nx,ny,nz]
  const p = [], n = [], i = [];
  for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) { const q = f(a / nu, b / nv); p.push(q[0], q[1], q[2]); n.push(q[3], q[4], q[5]); }
  for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const k = a * (nv + 1) + b; i.push(k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2); }
  return { p, n, i };
}
export const ball = (r = 1, s = 20, ry = r, rz = r) => grid(s, max(6, s >> 1), (u, v) => { const a = u * TAU, b = (v - .5) * PI, x = cos(b) * cos(a), y = sin(b), z = -cos(b) * sin(a), nx = x / r, ny = y / ry, nz = z / rz, l = hypot(nx, ny, nz); return [x * r, y * ry, z * rz, nx / l, ny / l, nz / l]; });
export const ring = (R, r, s = 28, t = 10, arc = TAU, flat = 1) => grid(s, t, (u, v) => { const a = u * arc, b = v * TAU, c = cos(b), d = sin(b); return [cos(a) * (R + r * c), sin(a) * (R + r * c), d * r * flat, cos(a) * c, sin(a) * c, d]; });
// Box with rounded edges.
export function box(w, h, d, r = .12, k = 2) {
  const H = [w / 2, h / 2, d / 2]; r = min(r, ...H); const p = [], n = [], i = [];
  const axis = (l) => { const o = []; for (let q = 0; q <= k; q++) o.push(-l + r * (1 - cos(q / k * PI / 2) * 1) * 1); const m = o.map((v) => -v).reverse(); return [...o, ...m]; };
  for (let f = 0; f < 3; f++) for (const s of [-1, 1]) {
    const u = (f + 1) % 3, v = (f + 2) % 3, A = axis(H[u]), B = axis(H[v]), base = p.length / 3;
    for (const a of A) for (const b of B) {
      const q = [0, 0, 0]; q[f] = s * H[f]; q[u] = a; q[v] = b;
      const c = q.map((x, m) => max(-H[m] + r, min(H[m] - r, x))), e = q.map((x, m) => x - c[m]), l = hypot(...e) || 1;
      for (let m = 0; m < 3; m++) { p.push(c[m] + e[m] / l * r); n.push(e[m] / l); }
    }
    const nb = B.length; for (let a = 0; a < A.length - 1; a++) for (let b = 0; b < nb - 1; b++) { const q = base + a * nb + b; s > 0 ? i.push(q, q + nb, q + 1, q + 1, q + nb, q + nb + 1) : i.push(q, q + 1, q + nb, q + 1, q + nb + 1, q + nb); }
  }
  return { p, n, i };
}
// Spin a side view [[radius, height], ...] around the up axis. Corners stay crisp, unless smooth.
export function turn(side, s = 24, smooth = false) {
  const p = [], n = [], i = [], N = side.length;
  const nor = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
  const row = (pt, m) => { for (let a = 0; a <= s; a++) { const t = a / s * TAU; p.push(pt[0] * cos(t), pt[1], pt[0] * sin(t)); n.push(m[0] * cos(t), m[1], m[0] * sin(t)); } };
  for (let k = 0; k < N - 1; k++) {
    const m = nor(side[k], side[k + 1]); let m0 = m, m1 = m;
    if (smooth) { const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = hypot(x, y) || 1; return [x / l, y / l]; }; if (k) m0 = avg(nor(side[k - 1], side[k]), m); if (k < N - 2) m1 = avg(m, nor(side[k + 1], side[k + 2])); }
    const b = p.length / 3; row(side[k], m0); row(side[k + 1], m1);
    for (let a = 0; a < s; a++) i.push(b + a, b + s + 1 + a, b + a + 1, b + a + 1, b + s + 1 + a, b + s + 2 + a);
  }
  return { p, n, i };
}
export const can = (r, h, r2 = r, s = 24, b = .06) => turn([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r2, h / 2 - b], [max(0, r2 - b), h / 2], [0, h / 2]], s);
// A flat outline given thickness, with a soft edge. Points go anticlockwise.
export function slab(pts, d = .3, b = .05) {
  let area = 0; pts.forEach(([x, y], k) => { const q = pts[(k + 1) % pts.length]; area += x * q[1] - q[0] * y; }); if (area < 0) pts = pts.slice().reverse();
  const N = pts.length, p = [], n = [], i = [], edge = pts.map((a, k) => { const q = pts[(k + 1) % N], l = hypot(q[0] - a[0], q[1] - a[1]) || 1; return [(q[1] - a[1]) / l, -(q[0] - a[0]) / l]; });
  const inn = pts.map((a, k) => { const e = edge[(k + N - 1) % N], f = edge[k], x = e[0] + f[0], y = e[1] + f[1], l = max(.35, (x * x + y * y) / 2); return [a[0] - x / l * b, a[1] - y / l * b]; });
  const tri = ears(inn);
  for (const s of [1, -1]) { const base = p.length / 3; for (const q of inn) { p.push(q[0], q[1], s * d / 2); n.push(0, 0, s); } for (const [a, c, e] of tri) s > 0 ? i.push(base + a, base + c, base + e) : i.push(base + a, base + e, base + c); }
  const strip = (A, za, B, zb, nz) => { for (let k = 0; k < N; k++) { const m = (k + 1) % N, q = p.length / 3, e = edge[k], h = hypot(1, nz); for (const [P, z] of [[A[k], za], [A[m], za], [B[k], zb], [B[m], zb]]) { p.push(P[0], P[1], z); n.push(e[0] / h, e[1] / h, nz / h); } i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } };
  strip(inn, d / 2, pts, d / 2 - b, 1); strip(pts, d / 2 - b, pts, -d / 2 + b, 0); strip(pts, -d / 2 + b, inn, -d / 2, -1);
  return { p, n, i };
}
function ears(pts) {
  const v = pts.map((_, k) => k), out = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; v.length > 3 && guard < 4000; guard++) {
    let done = false;
    for (let k = 0; k < v.length; k++) {
      const a = v[(k + v.length - 1) % v.length], b = v[k], c = v[(k + 1) % v.length], A = pts[a], B = pts[b], C = pts[c];
      if (cr(A, B, C) <= 1e-9) continue;
      if (v.some((q) => q !== a && q !== b && q !== c && cr(A, B, pts[q]) >= 0 && cr(B, C, pts[q]) >= 0 && cr(C, A, pts[q]) >= 0)) continue;
      out.push([a, b, c]); v.splice(k, 1); done = true; break;
    }
    if (!done) break;
  }
  if (v.length === 3) out.push(v); return out;
}
// A round bar along a path of points.
export function bar(path, r = .12, t = 10, closed = false) {
  const N = path.length, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tan = path.map((q, k) => norm(sub(path[closed ? (k + 1) % N : min(N - 1, k + 1)], path[closed ? (k + N - 1) % N : max(0, k - 1)])));
  let u = norm(cross(tan[0], Math.abs(tan[0][2]) < .9 ? [0, 0, 1] : [0, 1, 0])); const fr = tan.map((T) => { const d = u[0] * T[0] + u[1] * T[1] + u[2] * T[2]; u = norm(u.map((x, k) => x - T[k] * d)); return [u, cross(T, u)]; });
  const M = closed ? N : N - 1, body = grid(M, t, (a, b) => { const k = Math.round(a * M) % N, [x, y] = fr[k], c = cos(-b * TAU), d = sin(-b * TAU), m = [0, 1, 2].map((q) => x[q] * c + y[q] * d); return [...path[k].map((q, e) => q + m[e] * r), ...m]; });
  return closed ? body : join(body, shift(ball(r, 12), path[0]), shift(ball(r, 12), path[N - 1]));
}
export const shift = (g, [x, y, z]) => ({ p: g.p.map((v, k) => v + [x, y, z][k % 3]), n: g.n, i: g.i });
export function join(...gs) { const o = { p: [], n: [], i: [] }; for (const g of gs) { const b = o.p.length / 3; for (const v of g.p) o.p.push(v); for (const v of g.n) o.n.push(v); for (const v of g.i) o.i.push(v + b); } return o; }
export const arc = (r, a0, a1, k = 14, x = 0, y = 0) => Array.from({ length: k + 1 }, (_, q) => { const a = a0 + (a1 - a0) * q / k; return [x + r * cos(a), y + r * sin(a), 0]; });
export const starPts = (k, R, r, off = PI / 2) => Array.from({ length: k * 2 }, (_, q) => { const a = off + q * PI / k, l = q % 2 ? r : R; return [cos(a) * l, sin(a) * l]; });

export function spin([rx, ry, rz]) { // turn about x, then y, then z
  const [a, b, c, d, e, f] = [cos(rx), sin(rx), cos(ry), sin(ry), cos(rz), sin(rz)];
  return [c * e, c * f, -d, b * d * e - a * f, b * d * f + a * e, b * c, a * d * e + b * f, a * d * f - b * e, a * c];
}
// Collects painted shapes into one mesh. colour: '#rrggbb' or a function of (x, y, z). shine: 0 dull to 1 glossy, 2 glows.
export class Toy {
  constructor() { this.v = []; this.i = []; }
  add(g, colour, at = [0, 0, 0], rot = [0, 0, 0], shine = .45, size = 1) {
    const m = spin(rot), base = this.v.length / 10, s = typeof size === 'number' ? [size, size, size] : size, fn = typeof colour === 'function';
    const flat = fn ? null : hex(colour);
    for (let k = 0; k < g.p.length; k += 3) {
      const [x, y, z] = [g.p[k] * s[0], g.p[k + 1] * s[1], g.p[k + 2] * s[2]]; let [a, b, c] = [g.n[k] / s[0], g.n[k + 1] / s[1], g.n[k + 2] / s[2]]; const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
      let q = flat, sh = shine; if (fn) { const r = colour(g.p[k], g.p[k + 1], g.p[k + 2]); q = hex(r); }
      this.v.push(m[0] * x + m[3] * y + m[6] * z + at[0], m[1] * x + m[4] * y + m[7] * z + at[1], m[2] * x + m[5] * y + m[8] * z + at[2], m[0] * a + m[3] * b + m[6] * c, m[1] * a + m[4] * b + m[7] * c, m[2] * a + m[5] * b + m[8] * c, ...q, sh);
    }
    for (let k = 0; k < g.i.length; k += 3) { // make every triangle face the way its normals point
      const [A, B, C] = [0, 1, 2].map((q) => (base + g.i[k + q]) * 10), v = this.v, u = [0, 1, 2].map((q) => v[B + q] - v[A + q]), w = [0, 1, 2].map((q) => v[C + q] - v[A + q]);
      const f = (u[1] * w[2] - u[2] * w[1]) * (v[A + 3] + v[B + 3] + v[C + 3]) + (u[2] * w[0] - u[0] * w[2]) * (v[A + 4] + v[B + 4] + v[C + 4]) + (u[0] * w[1] - u[1] * w[0]) * (v[A + 5] + v[B + 5] + v[C + 5]);
      f < 0 ? this.i.push(A / 10, C / 10, B / 10) : this.i.push(A / 10, B / 10, C / 10);
    }
    return this;
  }
}
