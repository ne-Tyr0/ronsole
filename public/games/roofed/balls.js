/* Balls: a pattern is computed on a sphere once, then spun under fixed lighting. Colour lives here and nowhere else. */
{
const G = window.G, N = 168, R = N / 2;
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, z) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi), m = G.mix;
  const c = (a, b, d) => hash(xi + a, yi + b, zi + d);
  return m(m(m(c(0, 0, 0), c(1, 0, 0), u), m(c(0, 1, 0), c(1, 1, 0), u), v), m(m(c(0, 0, 1), c(1, 0, 1), u), m(c(0, 1, 1), c(1, 1, 1), u), v), w);
};
const fbm = (x, y, z, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s; };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix3 = (a, b, u) => { u = G.clamp(u, 0, 1); return [G.mix(a[0], b[0], u), G.mix(a[1], b[1], u), G.mix(a[2], b[2], u)]; };
const ramp = (stops, u) => { u = G.clamp(u, 0, .9999) * (stops.length - 1); const i = Math.floor(u); return mix3(stops[i], stops[i + 1], u - i); };
/* 18-panel volleyball: six cube faces, three strips each, neighbours turned 90 degrees. */
const panels = (x, y, z) => {
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z); let u, v, face;
  if (ax >= ay && ax >= az) { face = 0; u = y / ax; v = z / ax; } else if (ay >= az) { face = 1; u = z / ay; v = x / ay; } else { face = 2; u = x / az; v = y / az; }
  const s = (u + 1) * 1.5, strip = Math.min(2, Math.floor(s)), e = Math.min(Math.abs(s - Math.round(s)) / 1.5, 1 - Math.abs(u), 1 - Math.abs(v));
  return { strip, face, seam: e < .045 };
};
const volley = (a, b, c, line) => (x, y, z) => { const p = panels(x, y, z); return p.seam ? line : [a, b, c][(p.strip + p.face) % 3]; };
const stop = s => s.split(' ').map(hex);
const FIRE = stop('#5a0d00 #c62800 #ff6a00 #ffc02e #fff3b0'), GAL = stop('#120a35 #2b1a7a #6a2bd6 #e24fc4 #ffb7d6 #ffffff');

/* id, name, colour used to light the world, pattern, and how it plays: mult = pay, g = gravity, wild = harder to control */
G.BALLS = [
  { id: 'worn', name: 'Taped-up ball', col: '#cfc8bb', mult: 1, g: 9.8, wild: 1, cost: 0, blurb: 'Half leather, half duct tape.', f: (x, y, z) => { const p = panels(x, y, z); if (Math.abs(y - x * .35 - .12) < .17 && z > -.2) return [168, 163, 153]; return p.seam ? [70, 67, 62] : mix3([205, 198, 184], [172, 165, 152], fbm(x * 4 + 9, y * 4, z * 4) * 1.4 - .3); } },
  { id: 'match', name: 'Match ball', col: '#ff6b57', mult: 3, g: 9.8, wild: .9, cost: 90, blurb: 'Finally, one that is round.', f: volley(hex('#ff5d49'), hex('#fff1de'), hex('#12b3a4'), hex('#3a1512')) },
  { id: 'beach', name: 'Beach ball', col: '#ffd23f', mult: 8, g: 4.6, wild: .7, cost: 1.2e3, blurb: 'Floats. Slow rallies, almost impossible to drop.', f: (x, y, z) => { const a = Math.atan2(z * .8 + x * .6, y * .95 + z * .3), i = Math.floor((a + Math.PI) / G.TAU * 6) % 6, c = x * .8 - z * .6; return Math.abs(c) > .93 ? [255, 255, 255] : [hex('#ff4f5e'), hex('#fffaf0'), hex('#ffd23f'), hex('#fffaf0'), hex('#1fa8e0'), hex('#fffaf0')][i]; } },
  { id: 'basket', name: 'Basketball', col: '#ff8a2b', mult: 24, g: 13, wild: 1.5, cost: 1.8e4, blurb: 'Wrong sport. Hurts. Pays.', f: (x, y, z) => { const l = .035; if (Math.abs(x) < l || Math.abs(y) < l || Math.abs(Math.abs(x) - .58 - .28 * y * y) < l) return [38, 20, 12]; const n = noise(x * 34, y * 34, z * 34); return mix3([232, 112, 32], [196, 82, 18], n); } },
  { id: 'bowling', name: 'Bowling ball', col: '#4d7dff', mult: 75, g: 17, wild: 2, cost: 2.6e5, blurb: 'Sixteen pounds. Say sorry to your forearms.', f: (x, y, z) => { for (const [a, b] of [[-.2, .42], [.14, .5], [-.02, .12]]) if ((x - a) ** 2 + (y - b) ** 2 < .0085 && z > 0) return [4, 6, 18]; const n = fbm(x * 2.4 + 3, y * 2.4, z * 2.4 + fbm(x * 3, y * 3, z * 3) * 2); return ramp(stop('#0a1440 #1c3aa8 #4d7dff #b9d0ff'), (n - .22) * 1.9); }, gloss: 1.5 },
  { id: 'disco', name: 'Disco ball', col: '#7df3e1', mult: 260, g: 9, wild: 1.1, cost: 4e6, blurb: 'Every touch is a drop.', f: (x, y, z) => { const la = Math.asin(G.clamp(y, -1, 1)) * 7.2, i = Math.floor(la), m = Math.max(4, Math.round(26 * Math.cos((i + .5) / 7.2))), lo = (Math.atan2(x, z) / G.TAU + .5) * m, j = Math.floor(lo); if (la - i < .12 || lo - j < .12) return [24, 28, 38]; const h = hash(i + 40, j, m); return h > .86 ? [255, 255, 255] : h > .7 ? hex('#ff7ad9') : h > .55 ? hex('#7df3e1') : mix3([70, 84, 108], [196, 212, 232], h * 1.7); }, beams: 1 },
  { id: 'sun', name: 'Pocket sun', col: '#ffb02e', mult: 1000, g: 8, wild: 1.4, cost: 7e7, blurb: 'Do not look at it. Do not let it touch the floor.', f: (x, y, z) => { const n = fbm(x * 3.1, y * 3.1 + fbm(x * 5, y * 5, z * 5) * 1.6, z * 3.1, 5); return ramp(FIRE, (n - .24) * 2.1 + z * .18); }, glow: 1, flat: 1 },
  { id: 'galaxy', name: 'Galaxy ball', col: '#c86bff', mult: 4500, g: 6.5, wild: 1.2, cost: 1.4e9, blurb: 'Two hundred billion stars. Regulation size.', f: (x, y, z) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), arm = Math.pow(.5 + .5 * Math.cos(2 * a - r * 9), 2), n = fbm(x * 4, y * 4, z * 4, 5); let u = .1 + (1 - r) * .55 * (.4 + arm) + arm * n * .45 + Math.max(0, .24 - r) * 2.6; const st = hash(Math.round(x * 46), Math.round(y * 46), Math.round(z * 46)); return st > .982 ? [255, 255, 255] : ramp(GAL, u); }, glow: .8, flat: 1 },
  { id: 'hole', name: 'Black hole ball', col: '#ff9d45', mult: 24000, g: 11, wild: 1.8, cost: 3e10, blurb: 'It keeps the ball. It keeps everything.', f: () => [0, 0, 0], hole: 1, glow: .9 }
];
G.ballById = id => G.BALLS.find(b => b.id === id);
/* extra surfaces only Ball Pit uses */
G.PITSKINS = {
  pingpong: { col: '#fff6e6', f: (x, y) => Math.abs(y) < .03 ? [214, 205, 190] : [255, 248, 234] },
  tennis: { col: '#d8f23a', f: (x, y, z) => { const a = Math.atan2(z, x), c = .44 * Math.sin(2 * a); return Math.abs(y - c) < .055 ? [250, 250, 240] : mix3([206, 232, 46], [168, 204, 28], noise(x * 22, y * 22, z * 22)); } },
  moon: { col: '#d9d6cc', f: (x, y, z) => { let v = .62 + (fbm(x * 2.2 + 5, y * 2.2, z * 2.2) - .47) * 1.1; for (let i = 0; i < 9; i++) { const a = hash(i, 3, 1) * 2 - 1, b = hash(i, 7, 2) * 2 - 1, r = .08 + hash(i, 1, 9) * .17, d = Math.hypot(x - a * .85, y - b * .85) / r; if (d < 1) v += d > .8 ? .12 : -.13; } return [232 * v + 24, 228 * v + 22, 216 * v + 20]; } }
};

const cache = {};
const shade = {};
function lightMap(gloss) {
  if (shade[gloss]) return shade[gloss];
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d');
  c.beginPath(); c.arc(R, R, R - .5, 0, G.TAU); c.clip();
  let g = c.createRadialGradient(R * .66, R * .56, R * .1, R * .84, R * .84, R * 1.34); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,10,.12)'); g.addColorStop(.8, 'rgba(0,0,12,.5)'); g.addColorStop(1, 'rgba(0,0,14,.82)'); c.fillStyle = g; c.fillRect(0, 0, N, N);
  g = c.createRadialGradient(R * .62, R * .5, 0, R * .62, R * .5, R * .5); g.addColorStop(0, `rgba(255,255,255,${Math.min(.95, .55 * gloss)})`); g.addColorStop(.35, `rgba(255,255,255,${.16 * gloss})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, N, N);
  return shade[gloss] = cv;
}
function skin(id) {
  if (cache[id]) return cache[id];
  const b = G.ballById(id) || G.PITSKINS[id], cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d'), im = c.createImageData(N, N), d = im.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + .5 - R) / (R - 1), y = (R - j - .5) / (R - 1), q = x * x + y * y, k = (j * N + i) * 4; if (q > 1) continue;
    const z = Math.sqrt(1 - q), p = b.f(x * .92 + z * .28, y * .96 + z * .18, z * .9 - x * .26 - y * .16);
    d[k] = p[0]; d[k + 1] = p[1]; d[k + 2] = p[2]; d[k + 3] = 255 * G.clamp((1 - Math.sqrt(q)) * (R - 1), 0, 1);
  }
  c.putImageData(im, 0, 0); return cache[id] = cv;
}
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
G.rgba = rgba;
function disc(c, r, t, front) {
  c.save(); c.rotate(-.32); c.scale(1, .27);
  const g = c.createRadialGradient(0, 0, r * 1.12, 0, 0, r * 2.3); g.addColorStop(0, 'rgba(255,250,232,.98)'); g.addColorStop(.22, 'rgba(255,186,84,.95)'); g.addColorStop(.6, 'rgba(236,84,24,.6)'); g.addColorStop(1, 'rgba(120,20,40,0)');
  c.beginPath(); c.arc(0, 0, r * 2.3, front ? 0 : Math.PI, front ? Math.PI : G.TAU); c.arc(0, 0, r * 1.12, front ? Math.PI : G.TAU, front ? 0 : Math.PI, true); c.closePath(); c.fillStyle = g; c.fill();
  c.lineWidth = r * .05; for (let i = 0; i < 5; i++) { const q = r * (1.3 + i * .2), a = t * (5 - i * .7) + i * 2; c.strokeStyle = `rgba(255,240,205,${.5 - i * .08})`; c.save(); c.beginPath(); c.rect(-r * 3, front ? 0 : -r * 9, r * 6, r * 9); c.clip(); c.beginPath(); c.arc(0, 0, q, a, a + 1.1); c.stroke(); c.restore(); }
  c.restore();
}
G.drawBall = (c, id, x, y, r, spin = 0, t = 0) => {
  const b = G.ballById(id) || G.PITSKINS[id];
  c.save(); c.translate(x, y);
  if (b.glow) { const g = c.createRadialGradient(0, 0, r * .8, 0, 0, r * 2.7); g.addColorStop(0, rgba(b.col, .55 * b.glow)); g.addColorStop(1, rgba(b.col, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 2.7, 0, G.TAU); c.fill(); }
  if (b.beams && !G.calm) { c.globalAlpha = .2; for (let i = 0; i < 9; i++) { const a = i * .698 + t * .7; c.fillStyle = ['#7df3e1', '#ff7ad9', '#ffffff'][i % 3]; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 9, Math.sin(a) * r * 9); c.lineTo(Math.cos(a + .06) * r * 9, Math.sin(a + .06) * r * 9); c.fill(); } c.globalAlpha = 1; }
  if (b.hole) {
    disc(c, r, t, false); c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, r * 1.02, 0, G.TAU); c.fill();
    c.lineWidth = r * .1; c.strokeStyle = 'rgba(255,226,170,.95)'; c.beginPath(); c.arc(0, 0, r * 1.06, 0, G.TAU); c.stroke();
    c.lineWidth = r * .26; c.strokeStyle = 'rgba(255,150,60,.35)'; c.beginPath(); c.arc(0, 0, r * 1.2, Math.PI * 1.02, Math.PI * 1.9); c.stroke(); disc(c, r, t, true);
  } else {
    c.save(); c.rotate(spin); c.drawImage(skin(id), -r, -r, r * 2, r * 2); c.restore();
    if (b.flat) c.globalAlpha = .28; c.drawImage(lightMap(b.gloss || 1), -r, -r, r * 2, r * 2); c.globalAlpha = 1;
  }
  c.restore();
};
/* The ball lights the ink world: tint white shapes near it, lift the dark a little. */
/* The ball lights the ink world. Glows are drawn once per colour, then stamped, so this stays cheap on phones. */
const glows = {};
const glow = (col, mid) => {
  const key = col + mid; if (glows[key]) return glows[key];
  const cv = glows[key] = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, rgba(col, 1)); g.addColorStop(.45, rgba(col, mid)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return cv;
};
G.ballLight = (c, W, H, id, x, y, reach, k = 1) => {
  if (x + reach < 0 || y + reach < 0 || x - reach > W || y - reach > H) return;
  const col = (G.ballById(id) || G.PITSKINS[id]).col;
  c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = Math.min(1, .95 * k); c.drawImage(glow(col, .6), x - reach, y - reach, reach * 2, reach * 2);
  c.globalCompositeOperation = 'screen'; c.globalAlpha = Math.min(1, .42 * k); c.drawImage(glow(col, .36), x - reach, y - reach, reach * 2, reach * 2); c.restore();
};
G.warmBalls = ids => ids.forEach((id, i) => setTimeout(() => skin(id), 60 * i));
}
