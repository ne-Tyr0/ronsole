// The street at night. Pictures are rendered from the models in docs/chismis/art (pack.py prints ART). Light is the gossip: it pools under
// every house that has heard and runs along the paths. The ground is painted twice, by moon and by lamp, and a light map picks between them.
const ART = {"size":340,"cols":6,"at":{"banana-open":0,"chapel-heard":1,"chapel-open":2,"chapel-shut":3,"green-heard":4,"green-open":5,"green-shut":6,"laundry-open":7,"lilac-heard":8,"lilac-open":9,"lilac-shut":10,"palm-open":11,"pink-heard":12,"pink-open":13,"pink-shut":14,"stilts-heard":15,"stilts-open":16,"stilts-shut":17,"store-heard":18,"store-open":19,"target-heard":20,"target-open":21,"target-shut":22,"teal-heard":23,"teal-open":24,"teal-shut":25,"trike-open":26,"well-open":27,"yellow-heard":28,"yellow-open":29,"yellow-shut":30},"win":{"chapel":[0.268,0.738],"green":[0.224,0.868],"lilac":[0.206,0.753],"pink":[0.341,0.841],"stilts":[0.168,0.671],"target":[0.244,0.762],"teal":[0.209,0.871],"yellow":[0.138,0.774]}};
const HOUSES = ['teal', 'yellow', 'stilts', 'pink', 'green', 'lilac'], PROPS = ['palm', 'banana', 'laundry', 'well', 'banana', 'trike', 'palm'];
const FOOT = 0.735, WIDE = 0.74; // where a house stands in its picture, and how much of the picture's width it fills
const TILE = 4.2 / 2.7;          // the ground picture shows this much more than a house picture
const wave = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5; return v - Math.floor(v); };
const load = (name) => { const i = new Image(); i.src = new URL(name + '.webp', import.meta.url); return i.decode().then(() => createImageBitmap(i)); }; // bitmaps, or the browser unpacks the picture again on every street

const cv = document.getElementById('street'), g = cv.getContext('2d', { alpha: false });
const layer = () => { const c = document.createElement('canvas'); return c.getContext('2d'); };
const moon = layer(), lamp = layer(), glow = layer(), spill = layer(), dirtMap = layer(), SOFT = 8; // by moonlight, by lamplight, the light map, and the light at an eighth of the size: scaling it up makes it soft and costs little
let sheet, ground, dirt, W = 0, H = 0, dpr = 1, size = 100, spots = [], kinds = [], props = [], lines = [], street, lightKey = '', area = [0, 0, 0, 0];

export const ready = Promise.all(['street', 'ground', 'path'].map(load)).then((p) => { [sheet, ground, dirt] = p; });

const LEAST = 160; // pixels
// Works out where everything stands. Streets are drawn tall; in a wide space they lie on their side. Returns the spots, in window pixels.
export function lay(next, n, room, who) {
  // A tab opened in the background or a tiny window can leave no room at all: lay out for a small one, or the loop over the props never ends.
  const box = { left: room.left, top: room.top, width: Math.max(LEAST, room.width), height: Math.max(LEAST, room.height) };
  street = next; const flip = box.width > box.height, at = street.at.map(([x, y]) => (flip ? [y, x] : [x, y]));
  const cols = Math.max(...at.map((a) => a[0])) + 1, rows = Math.max(...at.map((a) => a[1])) + 1;
  size = Math.min(Math.max(190, Math.min(270, innerHeight * 0.2)), (box.width / cols) * 0.88, (box.height / (rows + 0.1)) * 0.87);
  const cw = Math.min(box.width / cols, size * 1.72), ch = Math.min(box.height / rows, size * 1.6), left = box.left + (box.width - cw * cols) / 2, top = box.top + (box.height - ch * rows) / 2;
  const spot = (x, y, k) => [left + (x + 0.5 + (wave(k + n * 31) - 0.5) * 0.1) * cw, top + (y + 0.5) * ch + size * 0.42 + (wave(k * 3 + n) - 0.5) * ch * 0.06];
  spots = at.map(([x, y], k) => spot(x, y, k));
  kinds = at.map(([x, y], k) => (k === street.not ? 'target' : k === street.store ? 'store' : k === street.chapel ? 'chapel' : HOUSES[(x * 2 + y * 3 + n) % 6]));
  lines = street.ways.map(([a, b], i) => { const [x, y] = spots[a], [u, v] = spots[b], bx = (x + u) / 2 + (wave(i + n) - 0.5) * size * 0.34, by = (y + v) / 2 + (wave(i * 7 + n) - 0.5) * size * 0.22;
    return Array.from({ length: 25 }, (_, j) => { const t = j / 24, q = 1 - t; return [q * q * x + 2 * q * t * bx + t * t * u, q * q * y + 2 * q * t * by + t * t * v]; }); });
  const full = new Set(at.map(String)); props = [];
  const ax = Math.ceil(left / cw) + 1, foot = box.top + box.height;
  for (let y = 0; y < rows; y++) for (let x = -ax; x < cols + ax; x++) {
    if (full.has(x + ',' + y)) continue; const inside = x >= 0 && x < cols, k = x * 17 + y * 5 + n * 3 + 400; if (!inside && wave(k) > 0.78) continue;
    const [px, py] = spot(x + (inside ? 0 : (wave(k + 1) - 0.5) * 0.5), y, k); if (py > foot + 4 || px < box.left - size || px > box.left + box.width + size) continue;
    props.push([px, py, PROPS[inside ? k % 7 : [0, 1, 4, 6][k % 4]]]);
  }
  paint(n); return { spots, size };
}

function paint(n) {
  W = Math.max(LEAST, innerWidth); H = Math.max(LEAST, innerHeight); dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(2.6e6 / (W * H)) + 0.01);
  const w = Math.round(W * dpr), h = Math.round(H * dpr); lightKey = '';
  if (cv.width !== w || cv.height !== h) { for (const c of [g, moon, lamp, glow]) { c.canvas.width = w; c.canvas.height = h; } spill.canvas.width = Math.ceil(W / SOFT); spill.canvas.height = Math.ceil(H / SOFT); g.imageSmoothingQuality = 'high'; }
  glow.setTransform(1, 0, 0, 1, 0, 0); glow.globalCompositeOperation = 'source-over'; glow.clearRect(0, 0, w, h);
  // The part of the window that light can reach, in whole steps of the small light map. Nothing outside it is ever repainted.
  const xs = spots.map((p) => p[0]), ys = spots.map((p) => p[1]), down = (v) => Math.max(0, Math.floor(v / SOFT)), up = (v, top) => Math.min(top, Math.ceil(v / SOFT));
  const x0 = down(Math.min(...xs) - size * 1.1), y0 = down(Math.min(...ys) - size), x1 = up(Math.max(...xs) + size * 1.1, spill.canvas.width), y1 = up(Math.max(...ys) + size, spill.canvas.height); area = [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)];
  const pic = size / WIDE, tile = (img, squash, zoom) => { const p = moon.createPattern(img, 'repeat'), k = (pic * TILE * zoom) / img.width; p.setTransform(new DOMMatrix([k * dpr, 0, 0, k * dpr * squash, n * 97, n * 53])); return p; };
  moon.setTransform(1, 0, 0, 1, 0, 0); moon.fillStyle = tile(ground, 0.84, 1); moon.fillRect(0, 0, cv.width, cv.height);
  // Quieter grass, with the moon coming through in patches.
  moon.fillStyle = 'rgba(17,40,40,.5)'; moon.fillRect(0, 0, cv.width, cv.height); moon.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (let i = 0; i < 9; i++) { const x = wave(i + n) * W, y = wave(i * 5 + n) * H, r = size * (1.6 + wave(i * 9) * 1.6), q = moon.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? 'rgba(96,150,150,.2)' : 'rgba(4,14,18,.42)'); q.addColorStop(1, 'rgba(60,110,110,0)'); moon.fillStyle = q; moon.fillRect(x - r, y - r, r * 2, r * 2); }
  moon.setTransform(1, 0, 0, 1, 0, 0);
  // Worn dirt: a rough line, then filled with the picture of the path.
  const p = dirtMap, big = area.map((q) => q * SOFT * dpr), half = dpr / 2; // at half size: the dirt is soft-edged anyway, and it is four times less to fill
  p.canvas.width = Math.ceil(big[2] / 2); p.canvas.height = Math.ceil(big[3] / 2); p.setTransform(half, 0, 0, half, -big[0] / 2, -big[1] / 2); p.lineCap = p.lineJoin = 'round'; p.strokeStyle = p.fillStyle = '#000';
  for (const [w, a] of [[0.33, 0.25], [0.26, 0.45], [0.2, 1]]) lines.forEach((l, i) => {
    p.globalAlpha = a; for (let j = 0; j < 24; j += 3) { p.lineWidth = size * w * (0.82 + wave(j + i * 40 + w * 90) * 0.36); p.beginPath(); p.moveTo(...l[j]); p.lineTo(...l[j + 1]); p.lineTo(...l[j + 2]); p.lineTo(...l[j + 3]); p.stroke(); }
  });
  for (const [x, y] of spots) { p.globalAlpha = 0.4; p.beginPath(); p.ellipse(x, y, size * 0.4, size * 0.16, 0, 0, 7); p.fill(); }
  p.globalAlpha = 1; p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'source-in'; p.fillStyle = tile(dirt, 0.84, 0.4); p.fillRect(0, 0, p.canvas.width, p.canvas.height);
  p.globalCompositeOperation = 'source-atop'; p.fillStyle = 'rgba(122,104,82,.5)'; p.fillRect(0, 0, p.canvas.width, p.canvas.height); moon.drawImage(p.canvas, ...big);
  // The same ground by lamplight.
  lamp.globalCompositeOperation = 'copy'; lamp.drawImage(moon.canvas, 0, 0); lamp.globalCompositeOperation = 'lighter'; lamp.drawImage(moon.canvas, 0, 0); lamp.drawImage(moon.canvas, 0, 0); lamp.drawImage(moon.canvas, 0, 0);
  lamp.globalCompositeOperation = 'multiply'; lamp.fillStyle = '#ffb04e'; lamp.fillRect(0, 0, cv.width, cv.height); lamp.globalCompositeOperation = 'lighter'; lamp.fillStyle = '#2e1500'; lamp.fillRect(0, 0, cv.width, cv.height);
}

const pool = (c, x, y, r, a, flat) => { c.save(); c.translate(x, y); c.scale(1, flat); const q = c.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(255,190,100,${a})`); q.addColorStop(0.45, `rgba(255,170,80,${a * 0.5})`); q.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = q; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
function streak(c, line, from, to, a, back) {
  const pts = back ? [...line].reverse() : line, end = to * 24;
  for (const [w, k] of [[0.95, 0.07], [0.72, 0.12], [0.5, 0.2], [0.3, 0.26], [0.14, 0.26]]) { c.strokeStyle = `rgba(255,180,90,${a * k})`; c.lineWidth = size * w; c.beginPath(); c.moveTo(...pts[Math.round(from * 24)]);
    for (let j = Math.round(from * 24) + 1; j <= end; j++) c.lineTo(...pts[j]); const j = Math.floor(end), f = end - j; if (f > 0 && j < 24) c.lineTo(pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f); c.stroke(); }
}

// v: { heard: how lit each house is 0..1, shut: how far each window is closed 0..1, runs: [path, how far, strength, backwards], hover, nudge: [house, pixels] }
export function draw(v) {
  if (!W) return;
  const key = v.heard.join() + v.runs.join('|');
  const big = area.map((q) => q * SOFT * dpr);
  if (key !== lightKey) {
    lightKey = key; const s = spill, c = glow; s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, W, H); s.setTransform(1 / SOFT, 0, 0, 1 / SOFT, 0, 0); s.lineCap = s.lineJoin = 'round';
    v.runs.forEach(([i, t, a, back]) => t > 0 && streak(s, lines[i], 0, t, a, back));
    v.heard.forEach((a, k) => a > 0 && pool(s, spots[k][0], spots[k][1] + size * 0.05, size * 0.95, a, 0.62));
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(...big); c.clip(); c.clearRect(...big); c.drawImage(s.canvas, ...area, ...big);
    c.globalCompositeOperation = 'source-in'; c.drawImage(lamp.canvas, 0, 0); c.restore();
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(moon.canvas, 0, 0); g.save(); g.beginPath(); g.rect(...big); g.clip(); g.drawImage(glow.canvas, 0, 0); g.restore(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pic = size / WIDE, s = ART.size;
  const put = (name, x, y, z = 1, a = 1, l = 0, r = 1) => { const i = ART.at[name], p = pic * z; g.globalAlpha = a; g.drawImage(sheet, (i % ART.cols + l) * s, Math.floor(i / ART.cols) * s, s * (r - l), s, x - p / 2 + p * l, y - p * FOOT, p * (r - l), p); g.globalAlpha = 1; };
  const all = props.map(([x, y, name]) => [y, () => put(name + '-open', x, y, 0.94)]);
  spots.forEach(([x, y], k) => all.push([y, () => {
    const name = kinds[k], z = v.hover === k ? 1.05 : 1, dx = v.nudge && v.nudge[0] === k ? v.nudge[1] : 0, c = v.shut[k];
    put(name + (c >= 1 ? '-shut' : '-open'), x + dx, y, z);
    if (c > 0 && c < 1) { const [l, r] = ART.win[name], half = ((r - l) / 2) * c; put(name + '-shut', x + dx, y, z, 1, l, l + half); put(name + '-shut', x + dx, y, z, 1, r - half, r); }
    if (v.heard[k] > 0) { put(name + '-heard', x + dx, y, z, v.heard[k]); g.globalCompositeOperation = 'screen'; pool(g, x + dx, y - size * 0.2, size * 0.62, v.heard[k] * 0.34, 0.8); g.globalCompositeOperation = 'source-over'; }
  }]));
  all.sort((a, b) => a[0] - b[0]).forEach((a) => a[1]());
}

// The part of a path you can see, as points, leaving out what is behind a house.
export function seen(i, back) {
  const pts = (back ? [...lines[i]].reverse() : lines[i]).filter(([x, y]) => !spots.some(([u, v]) => Math.abs(x - u) < size * 0.46 && y < v + size * 0.04 && y > v - size * 0.8));
  return pts.length > 3 ? pts : (back ? [...lines[i]].reverse() : lines[i]).slice(9, 16);
}
// A picture from the sheet as a CSS background, for the help.
export const swatch = (el, name) => { // drawn here and not as a page background, which would show up late
  const c = document.createElement('canvas'), i = ART.at[name], s = ART.size; c.width = 184; c.height = 148; c.getContext('2d').drawImage(sheet, (i % ART.cols) * s, Math.floor(i / ART.cols) * s, s, s * 0.8, 0, 0, 184, 147); el.replaceChildren(c);
};
