// Draws the cartridge from the game's own figures: node docs/roofed/cart/build.cjs, then python tools/ink.py roofed
// title.json is the word ROOFED! in Dela Gothic One (OFL) as outlines.
const fs = require('fs'), { fig, A, P } = require('./rec.cjs'), T = JSON.parse(fs.readFileSync(__dirname + '/title.json', 'utf8')), n = v => +v.toFixed(1), V = process.argv[2] || 'a';
const LINE = '#1e131f', PRESS = P.press.slice(); PRESS[5] = .325; PRESS[6] = .2; PRESS[7] = .29; PRESS[8] = .245; PRESS[4] = -.2;
/* the title: a pitched roof made of its own letters */
const title = (x0, x1, base, side, peak) => T.shapes.map(s => 'M' + s.map(([u, v]) => { const q = u / T.w, h = side + (peak - side) * (1 - Math.abs(q * 2 - 1)); return n(x0 + q * (x1 - x0)) + ' ' + n(base - (1 - v) * h); }).join('L') + 'z').join('');
const d = title(11, 229, 148, 33, 58);
/* a volleyball: three bands turning round the middle */
const ball = (x, y, r, rot = 0) => { let o = `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${r / 24})"><circle r="24" fill="#fff4e2"/>`; const pt = (a, R) => n(Math.cos(a) * R) + ' ' + n(Math.sin(a) * R); for (let k = 0; k < 3; k++) { const a = k * 2.0944; o += `<path fill="${k === 1 ? '#8fd3ee' : '#2f8fd6'}" d="M${pt(a + .32, 9)}Q${pt(a + .5, 18)} ${pt(a + .95, 24)}A24 24 0 0 1 ${pt(a + 1.62, 24)}Q${pt(a + 1.35, 15)} ${pt(a + 1.5, 7.5)}Q${pt(a + .9, 6)} ${pt(a + .32, 9)}z"/>`; } for (let k = 0; k < 3; k++) { const a = k * 2.0944; o += `<path fill="none" stroke="${LINE}" stroke-width="2" stroke-linecap="round" d="M0 0Q${pt(a + .1, 13)} ${pt(a + .75, 24)}"/>`; } return o + `<circle r="24" fill="none" stroke="${LINE}" stroke-width="4"/><path d="M${pt(3.7, 16)}A16 16 0 0 1 ${pt(4.5, 16)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`; };
const burst = (x, y, R, r, k, rot = 0) => 'M' + Array.from({ length: k * 2 }, (_, i) => { const a = rot + i * Math.PI / k, q = i % 2 ? r : R * (i % 4 ? .82 : 1); return n(x + Math.cos(a) * q) + ' ' + n(y + Math.sin(a) * q); }).join('L') + 'z';
/* ---- the pins and the floor they stand on ---- */
const BALL = [188, 40]; let o = '';
o += `<rect x="40" y="252" width="160" height="47" rx="6" fill="#8c3a26"/><path fill="#fff0cf" d="${Array.from({ length: 8 }, (_, i) => `M${49 + i * 18} 266h14v26h-14z`).join('')}"/>`;
/* ---- antennas ---- */
const ant = x => `<path d="M${x} 118V80" stroke="#fff4e2" stroke-width="6" stroke-linecap="round"/><path d="M${x} 110V82" stroke="#e8433f" stroke-width="6" stroke-dasharray="8 8"/>`;
o += ant(20) + ant(221);
/* the sun going down behind the player */
o += `<circle cx="110" cy="72" r="63" fill="#ef6a48"/><circle cx="110" cy="72" r="50" fill="#f98a55"/>`;
/* ---- the player, up over the net ---- */
const hero = { a: ['habagat', 100, 203, 194], b: ['poste', 104, 196, 206], c: ['kidlat', 104, 196, 206], d: ['boom', 104, 196, 206] }[V];
o += `<path class="a-lit" fill="#ffd64a" d="${burst(...BALL, 47, 28, 11, .2)}"/><path class="a-lit" fill="#fff4e2" d="${burst(...BALL, 37, 24, 11, .45)}"/>`;
/* Habagat's hair on the cartridge is one mane with three pointed locks, not the game's round strands: at this size those read as fingers. In head radii. */
const mane = (ghost, join) => {
  if (hero[0] !== 'habagat') return '';
  const j = A.solve(PRESS), R = .15 * hero[3], hx = hero[1] + j.head[0] * hero[3], hy = hero[2] - j.head[1] * hero[3];
  const at = d => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => n(hx + x * R) + ' ' + n(hy + y * R));
  if (join) return `<path d="${at('M-.3 -1.06C-.7 -1.16 -1.15 -1.12 -1.35 -1.06L-1.3 .3C-1 .36 -.8 .36 -.56 .34L-.5 -.3z')}" fill="#dfe7f2"/><path d="${at('M-.6 -.08C-.85 .15 -1.3 .45 -1.9 .62C-1.5 .8 -.9 .62 -.54 .36z')}" fill="#b3c0d8"/>`; // hides the line between cap and mane
  const shape = at('M.3 -1.1C-.5 -1.42 -1.3 -1.3 -1.9 -.95C-2.35 -.7 -2.8 -.72 -3.15 -.95C-3.05 -.45 -2.7 -.12 -2.25 -.08C-2.6 .16 -2.95 .22 -3.3 .1C-3.05 .62 -2.55 .82 -2.02 .66C-2.2 .95 -2.45 1.12 -2.78 1.18C-2.1 1.62 -1.2 1.42 -.5 .72L.2 0z');
  if (ghost) return `<path d="${shape}" fill="${ghost}" stroke="${ghost}" stroke-width="5" stroke-linejoin="round"/>`;
  const shade = at('M-.5 .1C-1 .4 -1.6 .62 -2.02 .66C-2.2 .95 -2.45 1.12 -2.78 1.18C-2.1 1.62 -1.2 1.42 -.5 .72zM-1.25 -.34C-1.6 -.18 -1.9 -.1 -2.25 -.08C-2.6 .16 -2.95 .22 -3.3 .1C-2.6 .32 -1.8 .22 -1.25 -.34z');
  return `<path d="${shape}" fill="#dfe7f2" stroke="${LINE}" stroke-width="10" stroke-linejoin="round"/><path d="${shape}" fill="#dfe7f2"/><path d="${shade}" fill="#b3c0d8"/><path d="${at('M-1.05 -1.02C-1.5 -.98 -1.85 -.8 -2.3 -.62')}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
};
o += mane('#ffc79c') + fig(hero[0], PRESS, hero[1], hero[2], hero[3], 1, { tails: null, ghost: '#ffc79c' });
o += `<g class="c-lift">${mane()}${fig(hero[0], PRESS, hero[1], hero[2], hero[3], 1, { tails: null })}${mane(null, true)}</g>`;
o += `<g class="c-press">${ball(...BALL, 23, 20)}</g>`;
/* ---- the net: posts, tape, and the evening court behind it ---- */
o += `<path fill="#f2b56b" d="M20 112h200v140H20z"/>`;
o += `<path fill="#f6c47c" d="M26 150h188v40H26z"/><circle cx="76" cy="196" r="27" fill="#ffe0a0"/><circle cx="76" cy="196" r="18" fill="#fff4d2"/>`;
o += `<path fill="#c0655c" d="M26 214q22-20 44-14t38-10 40 6 32-12 34 16v26H26z"/><path fill="#8f4353" d="M26 222q18-9 36-4t42-3 44 2 32-8 34 9v20H26z"/>`;
o += `<path fill="#d66a45" d="M26 228h188v18H26z"/><path fill="#fff4e2" d="M26 233h188v2.500H26z"/>`;
o += fig('kuya', 'sad', 172, 240, 66, -1, { team: 1, mood: null });
/* the net */
{ let m = ''; for (let x = 44; x < 206; x += 11) m += `M${x} 120V190`; for (let y = 157; y < 190; y += 11) m += `M34 ${y}H206`; o += `<path d="${m}" fill="none" stroke="${LINE}" stroke-width="1.600" opacity=".5"/><path fill="#fff4e2" d="M34 188h172v5H34z"/>`; }
/* posts */
o += [12, 206].map(x => `<rect x="${x}" y="104" width="22" height="146" rx="5" fill="#22305f"/><path fill="#35488a" d="M${x + 4} 108h5v138h-5z"/><path fill="#ffc832" d="M${x} 176h22v9h-22zM${x} 190h22v4h-22z"/>`).join('');
o += `<path fill="#fff4e2" d="M12 104h216v17H12z"/><path fill="#d9c7ab" d="M12 116h216v5H12z"/>`;
/* the floor slab */
o += `<path fill="#d66a45" d="M10 244h220a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z"/><path fill="#a94a30" d="M5 256h230v1a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z"/><path fill="#ef8a5f" d="M9 246h222v3H9z"/>`;
/* the name */
o += `<path d="${d}" transform="translate(0 5)" fill="${LINE}" stroke="${LINE}" stroke-width="11" stroke-linejoin="round"/><path d="${d}" fill="${LINE}" stroke="${LINE}" stroke-width="10" stroke-linejoin="round"/><path d="${d}" transform="translate(0 3.500)" fill="#c2452f" fill-rule="evenodd"/><path d="${d}" fill="#ffc832" fill-rule="evenodd"/>`;
fs.writeFileSync(require('path').join(__dirname, '../../../src/games/roofed/cart.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300">${o}</svg>`); console.log(V, o.length);
