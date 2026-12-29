// Earth Is Full: puts the rules, the 3D view, the sound and the menus together.
import * as R from './rules.js';
import { Stage } from './gl.js';
import { hex } from './shapes.js';
import { THINGS, GLASS, SHIPS, PICKS, ICONS, HOMES, HALOS, landMap } from './things.js';
import { Sound } from './sound.js';
import { Signs } from './signs.js';

const $ = (id) => document.getElementById(id), { sin, cos, PI, abs, min, max, exp, log, hypot, random } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), smooth = (t) => t * t * (3 - 2 * t);
const back = (t) => { t = clamp(t); return 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; }; // grows a little too far, then settles
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// How each place looks. The picture itself is art/<id>.webp (tall screens) and art/<id>-wide.webp: swap in your own, same size.
// tint: colour that bounces onto things. stars: how many, and where the horizon is (0 top, 1 bottom). warp: how much the light ripples.
// fall: snow, dust or cloud: how much, how big, how soft, how strong, colour, and how it drifts.
const SNOW = { fall: [.6, 2.3, .55, .95], c: [1, 1, 1], drift: [10, 46] }, MOTES = { fall: [.3, 1.5, .8, .5], c: [1, .95, .84], drift: [9, -5] }, WISPS = { fall: [.5, 2.1, .95, .6], c: [1, .95, .86], drift: [-70, 6] };
const LOOK = {
  earth: { tint: '#4f8f92', stars: [.95, .66], warp: 16 }, jupiter: { tint: '#c98f63', air: WISPS, shade: .4 }, solar: { tint: '#6f7fb0', stars: [.95, 3] }, nursery: { tint: '#a5707c', stars: [.7, 3], air: MOTES }, galaxy: { tint: '#7f74ac', stars: [.6, 3] },
  universe: { tint: '#8a70ac', stars: [.35, 3] }, everything: { tint: '#9aa8c8', stars: [0, 3], warp: 9 }, room: { tint: '#c0a182', air: MOTES, shade: .6 }, globe: { tint: '#97a5d6', air: SNOW }, phone: { tint: '#d8967a', shade: .4 },
};
for (const L of Object.values(LOOK)) L.tint = hex(L.tint);
const place = (n) => R.PLACES[n % R.LAP], sky = (n) => LOOK[place(n).id].tint;
const SMOKE = [1, .98, .95], FIRE = [[1, .77, .2], [1, .5, .12], [.92, .22, .16], [1, .95, .8]], CHIPS = [[.91, .22, .17], [1, .77, .18], [.18, .44, .9], [1, .98, .95], [.14, .13, .23], [.18, .7, .64]];

// ---------- Saved progress ----------
const KEY = 'earth-is-full';
let save = { from: R.START, best: 0, crashes: 0, tries: 0, far: 0, found: [], seen: {}, sound: true };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.from && Number.isInteger(s.from.n) && s.from.n >= 0) save = { ...save, ...s, from: { ...R.START, ...s.from, perks: { ...s.from.perks } }, found: Array.isArray(s.found) ? s.found : [], seen: { ...s.seen } }; } catch {}
const found = new Set(save.found.filter((k) => R.KINDS[k]));
for (const k of found) save.seen[k] ||= 1; // how many times each has turned up
const keep = () => { save.found = [...found]; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// ---------- 3D ----------
let stage; try { stage = new Stage($('c')); } catch (e) { $('sorry').hidden = false; throw e; }
stage.picture(landMap());
// The interface is made of real objects too. See signs.js.
const signs = new Signs(stage, { calm: () => calm.matches, thud(x, y, w) { fx.shake = max(fx.shake, .5); sound.thud(); buzz(14); for (let k = -2; k < 3; k++) puff((x + k * w * .22 - view.x) / view.s, (view.y - y) / view.s + 20, 4, { size: 26 / view.s * .6, speed: 130 / view.s * .6, wide: 2, life: .7 }); } });
const made = new Map(), mesh = (set, name, part) => { const k = `${part || ''}${name}`; let m = made.get(k); if (m === undefined) { const f = set[name]; m = f ? stage.mesh(f()) : null; made.set(k, m); } return m; };
const homes = {}; const home = (id) => homes[id] ||= Object.fromEntries(Object.entries(HOMES[id]).map(([k, v]) => [k, typeof v === 'function' ? stage.mesh(v()) : v]));
function putHome(id, o, spin = 0) { // o: x y size group squash
  const h = home(id), stand = id === 'room' || id === 'globe' || id === 'phone', q = o.squash || 0, size = [o.size * (1 + q * .5), o.size * (1 - q), o.size], y = o.y - q * o.size * .6, b = { x: o.x, y, z: o.z || 0, size, group: o.group, noShadow: o.noShadow };
  stage.put(h.body, { ...b, pat: h.pat, rot: stand ? [.12, id === 'room' ? 0 : sin(spin * 2.2) * .22, 0] : [.22, spin, 0] });
  if (h.extra) stage.put(h.extra, { ...b, rot: h.pat === 2 ? [0, 0, spin * .4] : stand ? [.12, 0, 0] : [0, 0, 0] });
  if (h.disk) stage.put(h.disk, { ...b, pat: 3, rot: [.3, 0, -.16] }); if (h.glass) stage.put(h.glass, { ...b, glass: 1, rot: [0, 0, 0] });
}
const SHIPSIZE = 62;
function putShip(n, o) { // the thing you launch is the place you were in before
  const s = o.size * SHIPSIZE, up = o.dir < 0 ? PI : 0, base = { x: o.x || 0, y: o.y, z: o.z ?? 6, group: o.group, noShadow: o.noShadow };
  if (n % R.LAP === 0) stage.put(mesh(SHIPS, 'rocket'), { ...base, size: s, rot: [.1, o.spin || 0, up + (o.lean || 0)] });
  else { putHome(place(n - 1).id, { ...base, size: s * .74 }, o.spin || 0); stage.put(mesh(SHIPS, 'kit'), { ...base, size: s * .96, rot: [.16, 0, up + (o.lean || 0)] }); }
  if (o.plough) stage.put(mesh(SHIPS, 'plough', 'ship-'), { ...base, y: o.y + s * .42 * (o.dir || 1), z: 20, size: s * 1.05, rot: [0, 0, up] });
  if (o.bubble) stage.put(mesh(PICKS, 'gold') && ballMesh(), { ...base, size: s * 1.42, glass: 1 });
}
// Build shapes before they are needed, a few milliseconds at a time, so nothing stutters mid-launch.
let todo = [], warming = 0;
const finds = (P) => [...P.junk.flat(), ...(P.comets ? ['comet'] : []), ...(P.vacuum ? ['vacuum'] : [])];
function warm(n) {
  const P = place(n); sound.ready(n % R.LAP); const jobs = [() => home(P.id), () => mesh(SHIPS, n % R.LAP ? 'kit' : 'rocket'), () => mesh(SHIPS, 'flame')]; scene(n); if (n % R.LAP) jobs.push(() => home(place(n - 1).id));
  for (const k of ['booster', ...finds(P)]) jobs.push(() => mesh(THINGS, k), () => GLASS[k] && mesh(GLASS, k, 'glass-'));
  for (const k of [1, 2, 3]) jobs.push(() => mesh(HALOS, k, 'halo-')); for (const k of ['gold', 'sweep', 'shield']) jobs.push(() => mesh(PICKS, k, 'pick-')); if (n) for (const k of Object.keys(ICONS)) jobs.push(() => mesh(ICONS, k, 'icon-'));
  todo = jobs; if (!warming) warming = setTimeout(warmMore, 60);
}
function warmMore() { const t = performance.now(); while (todo.length && performance.now() - t < 6) todo.shift()(); warming = todo.length ? setTimeout(warmMore, 24) : 0; }
let _ball; const ballMesh = () => _ball ||= stage.mesh(HOMES.earth.body());

// ---------- The scene behind ----------
const scenes = new Map(), homeY = (P, twin) => (twin || P.id === 'room' || P.id === 'globe' ? .5 : .53);
const homeView = (P, twin) => ({ x: W / 2, y: H * homeY(P, twin), s: min(W * 1.72, H * .9) / 2000 }), artName = (n) => `${place(n).id}${W > H ? '-wide' : ''}`;
// The picture for a place, or nothing while it is still loading.
function scene(n) {
  const k = artName(n); let S = scenes.get(k); if (!S) { S = { id: place(n).id, wide: W > H, a: 0 }; scenes.set(k, S); const i = new Image(); i.onload = () => { S.w = i.naturalWidth; S.h = i.naturalHeight; if (scenes.get(k) === S) { S.cv = i; stage.layer(S); } }; i.src = `../games/earth-is-full/art/${k}.webp`; }
  return S.t ? S : null;
}
const tidyScenes = (...keepers) => { const names = keepers.map(artName); for (const [k, S] of scenes) if (!names.includes(k)) { if (S.t) stage.drop(S); scenes.delete(k); } };
// Fill the screen, with the launch spot in the picture (halfway across, 47% down) behind the real one. It follows the camera a little.
// The room is different: its furniture is drawn to size, so it stays locked to the game.
function fit(S, cam, v, grow = 1) {
  if (!S) return null; const locked = S.id === 'room', pull = locked ? 1 : .1, full = locked ? v.s * (S.wide ? 2350 : 2750) / S.h : 0, k = max(full, v.x / (S.w * .5), v.y / (S.h * .47), (H - v.y) / (S.h * .53)) * (full ? 1 : 1.04) * mix(1, cam.s / v.s, pull) * grow, sx = mix(v.x, cam.x, pull), sy = mix(v.y, cam.y, pull), a = 1 / (k * S.w), d = 1 / (k * S.h);
  S.m = new Float32Array([a, 0, 0, 0, d, 0, .5 - sx * a, .47 - sy * d, 1]); return S;
}

// ---------- State ----------
let G, view = null, W = 0, H = 0, clock = 0, menuOpen = false;
const fx = { balls: [], chips: [], thump: 0, kick: 0, shake: 0, slow: 0, freeze: 0, pop: 0, over: 0, warn: null, zoom: null, spinHome: 0, booms: null, blow: [0, 0], push: 1, dust: 0 };
const sound = new Sound(save.sound);

function start(from, go) {
  G = R.begin(from, save.tries); fx.over = fx.full = 0; fx.zoom = fx.booms = fx.warn = null; fx.slow = fx.freeze = fx.shake = 0; fx.leaving = []; fx.next = null; fx.balls = fx.balls.filter((b) => b.smoke); fx.chips = [];
  $('end').hidden = true; signs.pull(signs.board); signs.hang(); $('tap').setAttribute('aria-label', `Launch ${an(G.P.one)}`); $('tap').tabIndex = 0;
  if (G.rule.vacuum) spot('vacuum'); sound.play(G.i); hud(true); $('hint').hidden = !!go || !!G.gifts; hush(); quiet(); if (go) press(); else if (!G.n) tell('Earth Is Full', 'Launch rockets. Miss your own junk.', 1e9);
  if (G.mercy) note(G.mercy > 1 ? 'Two free shields' : 'Free shield', 0, 560, 'big', 0, 1.8);
}
const spot = (k) => { const fresh = !found.has(k); found.add(k); save.seen[k] = (save.seen[k] || 0) + 1; return fresh; };
const an = (w) => (/^[AEIO]/i.test(w) && !/^uni/.test(w) ? `an ${w}` : `a ${w}`);

// ---------- Particles ----------
const room = (a, n) => max(0, min(n, 420 - a.length));
function puff(x, y, n, { c = SMOKE, speed = 200, size = 20, life = .6, up = 0, wide = 1 } = {}) { for (let i = room(fx.balls, calm.matches ? n / 3 : n); i > 0; i--) { const a = random() * 7, s = speed * (.3 + random() * .9); fx.balls.push({ x, y, z: random() * 40 - 10, vx: cos(a) * s * wide, vy: sin(a) * s + up, s0: size * (.5 + random() * .8), t: 0, life: life * (.6 + random() * .7), c: Array.isArray(c[0]) ? c[Math.floor(random() * c.length)] : c, shine: .1, smoke: true }); } }
function chips(x, y, n, stay) { for (let i = room(fx.chips, n); i > 0; i--) { const a = random() * 7, s = 150 + random() * 520, c = CHIPS[Math.floor(random() * CHIPS.length)], o = { x, y, z: random() * 60 - 20, s0: 5 + random() * 11, t: 0, c, shine: .5, a: random() * 6, b: random() * 6, va: random() * 8 - 4, vb: random() * 8 - 4, vx: cos(a) * s, vy: sin(a) * s, life: .7 + random() * .5 }; if (stay) Object.assign(o, { orbit: 340 + random() * 660, an: Math.atan2(y, x), ra: hypot(x, y), w: (random() < .8 ? 1 : -1) * (.15 + random() * .6), life: 1e9 }); fx.chips.push(o); } }
function moveBits(dt) {
  for (const a of [fx.balls, fx.chips]) for (const b of a) {
    b.t += dt; if (b.orbit) { b.ra += (b.orbit - b.ra) * min(1, dt * 2.6); b.an += b.w * dt; b.x = cos(b.an) * b.ra; b.y = sin(b.an) * b.ra; } else { b.x += b.vx * dt; b.y += b.vy * dt; const d = exp(-dt * 2.6); b.vx *= d; b.vy *= d; }
    b.s = b.s0 * (b.orbit ? min(1, b.t * 5) : b.smoke ? min(1, b.t * 14 + .3) * (1 - (b.t / b.life) ** 2) : 1 - (b.t / b.life) ** 3); if (b.va !== undefined) { b.a += b.va * dt; b.b += b.vb * dt; }
  }
  fx.balls = fx.balls.filter((b) => b.t < b.life); fx.chips = fx.chips.filter((b) => b.t < b.life);
}

// ---------- Words on the screen ----------
const screen = (x, y) => { const v = G.mode === 'play' ? aim() : view; return [v.x + x * v.s, v.y - y * v.s]; }; // aim at where the camera will settle
function note(text, x, y, cls = '', side = 0, life = 1.3) {
  const e = document.createElement('span'), box = $('notes'); if (cls.includes('shave')) { const w = text.split(' '), k = w[1].length < 3 ? 2 : 1, b = document.createElement('b'); b.textContent = w.slice(0, k).join('\u00a0'); e.append(b, w.slice(k).join(' ')); } else e.textContent = text; e.className = cls; box.append(e); if (box.childElementCount > 9) box.firstChild.remove();
  let [a, b] = screen(x, y); const w = e.offsetWidth, h = e.offsetHeight; a = side < 0 ? a - w : side > 0 ? a : a - w / 2; a = clamp(a, 8, W - w - 8); b = clamp(b - h / 2, W < 760 || H < 481 ? 86 : 104, H - h - 8); const at = (dy, s) => `translate(${a}px, ${b + dy}px) scale(${s})`;
  const k = calm.matches ? [{ transform: at(0, 1), opacity: 1 }, { transform: at(0, 1), opacity: 1 }] : [{ transform: at(10, .5), opacity: 0 }, { transform: at(0, 1.08), opacity: 1, offset: .1 }, { transform: at(0, 1), offset: .18 }, { transform: at(-14, 1), opacity: 1, offset: .75 }, { transform: at(-26, 1), opacity: 0 }];
  e.animate(k, { duration: life * 1000, easing: 'ease-out', fill: 'both' }).onfinish = () => e.remove();
  return e;
}
// The wooden sign at the bottom. It drops in, stays for some seconds, then goes.
function tell(big, small = '', secs = 2.6, cls = '') { fx.until = clock + secs; signs.say(big, small, cls === 'gift'); }
function quiet() { fx.until = 0; signs.hush(); }
// Rarity uses the signs for how hard a trail is: green circle, blue square, black diamond, two black diamonds.
const SHAPE = ['<circle cx="10" cy="10" r="7.5" fill="#2e8b4a"/>', '<path d="M3 3h14v14H3z" fill="#2b66c4"/>', '<path d="M10 1.5l8.5 8.5-8.5 8.5L1.5 10z" fill="#17131a"/>', '<path d="M10 1.5l8.5 8.5-8.5 8.5L1.5 10zM27 1.5l8.5 8.5-8.5 8.5-8.5-8.5z" fill="#17131a"/>'];
const mark = (t) => `<svg class="mark" viewBox="0 0 ${t > 2 ? 37 : 20} 20" height="1em" stroke="#fff8e6" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${SHAPE[t]}</svg>`;
const title = (w) => { const q = w.replace(/^(a|an|some) /, ''); return q[0].toUpperCase() + q.slice(1); };
const chance = (o) => `1 in ${Math.round(1 / o).toLocaleString('en-US')}`;
// What just got dropped. It sits under the planet, away from where you are aiming.
function label(j, fresh, prize) {
  const e = $('label'), t = j.K.tier || 0, o = R.odds(G, j.kind), under = document.createElement('small'); e.innerHTML = t ? mark(t) : ''; e.append(`${fresh ? 'New: ' : ''}${j.K.name}`); if (t) { under.textContent = `${R.RARITY[t].name}${o ? `, ${chance(o)}` : ''}. +${R.words(prize)}`; e.append(under); }
  e.className = t ? 'rare' : fresh ? 'fresh' : ''; e.style.top = `${view.y + (G.rule.twin ? 1000 : { room: 505, globe: 385 }[G.P.id] || 335) * view.s}px`; for (const a of e.getAnimations()) a.cancel(); e.animate([{ opacity: 0, scale: calm.matches ? 1 : .7 }, { opacity: 1, scale: 1, offset: .12 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: t ? 2600 : fresh ? 2200 : 1300, easing: 'ease-out', fill: 'both' });
}
const hush = () => { $('notes').textContent = ''; for (const a of $('label').getAnimations()) a.cancel(); };
let shown = 0;
function hud(now) {
  shown = now ? G.score : mix(shown, G.score, .22); if (G.score - shown < G.score * .002 + .6) shown = G.score;
  signs.score(R.words(shown), G.combo > 1 ? `×${G.combo.toLocaleString('en-US')}` : ''); signs.count(String(max(0, G.quota - G.out)));
}
const say = (t) => { $('say').textContent = t; };
function showSound() { signs.speaker(save.sound); $('sound').setAttribute('aria-label', save.sound ? 'Turn sound off' : 'Turn sound on'); }
$('sound').onclick = () => { save.sound = !save.sound; sound.wake(); sound.mute(save.sound); showSound(); keep(); };
showSound();
const buzz = (ms) => { if (save.sound && !calm.matches && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate(ms); } catch {} };

// ---------- What happens when the rules say so ----------
const hear = {
  launch(e) { fx.thump = 1; fx.kick = 1; sound.launch(G.sent, e.auto); buzz(8); signs.hud.tip.v += 1.3; signs.sound.swing.v += (random() - .5) * .8; for (const d of G.rule.twin ? [1, -1] : [1]) puff(0, 262 * d, 12, { speed: 300, size: 24, wide: 1.5, life: .5 }); $('hint').hidden = true; if (!G.n && G.sent === 1) quiet(); if (e.auto) note("Left without you. Doesn't count!", 0, 470, 'shave', 0, 1.5); },
  drop({ j, prize }) {
    sound.drop(j.kind); j.born = clock; j.rx = random() * 6; puff(j.x, j.y, 4, { size: 12, speed: 120, life: .35 }); if (j.kind === 'booster') return;
    const fresh = spot(j.kind), t = j.K.tier || 0; if (fresh) keep(); label(j, fresh, prize); if (!t) return;
    sound.find(t); buzz(12 * t); puff(j.x, j.y, 6 * t, { c: t > 1 ? [FIRE[0], FIRE[3]] : SMOKE, size: 9 + 3 * t, speed: 240 + 90 * t, life: .6 });
    if (t === 3) { if (!calm.matches) fx.slow = 1.1; chips(j.x, j.y, 30); tell(`${j.K.name[0].toUpperCase()}${j.K.name.slice(1)}!`, `Legendary. You had a ${chance(R.odds(G, j.kind))} chance.`, 3); say(`Legendary find: ${j.K.name}.`); }
  },
  shave({ j, k, gap, thin, add }) { sound.shave(thin); buzz(thin ? 22 : 12); if (!calm.matches) fx.slow = max(fx.slow, thin ? .26 : .13); j.jolt = 1; signs.jolt(thin ? .35 : .12); if (thin) sound.sway(.3); closest(k, gap, j, thin); if (add) puff(0, j.y, 5, { c: FIRE, size: 9, speed: 260, life: .3 }); },
  fall({ j, how }) { if (how !== 'old') puff(j.x, j.y, 5, { size: 14, speed: 160 }); },
  burn({ j }) { puff(j.x, j.y, 6, { c: FIRE, size: 16, speed: 140, life: .4 }); if (!j.fall && G.P.id === 'galaxy') note('Gulp', j.x, j.y, '', 0, .8); sound.pop(); },
  eaten({ j }) { puff(j.x, j.y, 7, { size: 14, speed: 130 }); note('Slurp', j.x, j.y, '', 0, .8); sound.pop(); },
  comet({ y, s }) { spot('comet'); fx.warn = { y, s, t: 0 }; sound.whistle(s); },
  offer({ pick }) { if (G.picked === 0 && G.n === 0) pick.tell = true; },
  take({ pick, won }) { sound.take(); buzz(18); fx.pop = 1; puff(pick.x, pick.y, 18, { c: [FIRE[0], FIRE[3]], size: 16, speed: 420, life: .55 }); note(pick.kind === 'gold' ? `+${R.words(won)}` : pick.kind === 'sweep' ? 'Clean sweep!' : 'Shield up', pick.x, pick.y, 'big', 0, 1.5); },
  smash({ j }) { sound.smash(); buzz(25); fx.shake = .5; signs.jolt(.7); chips(j.x, j.y, 16); puff(j.x, j.y, 8, { c: FIRE, size: 22 }); note('Smash!', j.x - 60, j.y, 'thin', -1, 1); },
  saved({ j }) { sound.smash(); buzz(30); fx.shake = .7; signs.jolt(1); chips(j.x, j.y, 20); puff(j.x, j.y, 10); note('Saved by the shield', 0, min(j.y + 60, 640), 'big', 0, 1.6); },
  wasted() {},
  out({ won, dir }) { sound.out(G.out); fx.pop = 1; const y = min(1000, (view.y - 100) / view.s); earn(dir, `+${R.words(won)}`, dir > 0 ? 26 : 60, dir > 0 ? y : -y * .7); },
  gift({ gift, rest, n }) {
    save.from = G.from; keep(); sound.take(); buzz(18); fx.pop = 1; fx.leaving = rest.map((g) => ({ ...g, t: 0 })); puff(gift.x, gift.y, 18, { c: [FIRE[0], FIRE[3]], size: 16, speed: 420, life: .55 });
    note('Yours', gift.x + 60, gift.y, 'big', 1, 1.2); tell(perkName(gift.id, n), R.perkText(gift.id, n), 1.8, 'gift'); say(`You got ${R.PERKS[gift.id].name}. ${R.perkText(gift.id, n)}.`);
  },
  full() { // straight on to the next place, no button
    save.from = R.next(G); save.tries = 0; save.far = max(save.far, G.n + 1); scene(G.n + 1); if (G.score > save.best) save.best = G.score; keep(); warm(G.n + 1);
    sound.full(); buzz([20, 40, 20]); fx.thump = 1; hush(); tell(G.P.full, '', 9); say(G.P.full);
  },
  crash({ j, y, k }) {
    sound.crash(j.kind === 'piano'); sound.stop(); hush(); quiet(); signs.jolt(1.5); signs.snap(); sound.snap(); buzz([60, 30, 90]); fx.over = 0; fx.shake = 1; fx.freeze = calm.matches ? 0 : .09; $('hint').hidden = true;
    puff(0, y, 26, { c: FIRE, size: 34, speed: 460, life: .8 }); puff(0, y, 14, { size: 40, speed: 260, life: 1.1 }); chips(0, y, 24, true); j.jolt = 1; G.ships = [];
    fx.booms = G.junk.filter((q) => q !== j).map((q) => ({ j: q, t: .16 + hypot(q.x - j.x, q.y - j.y) / 1400 }));
    // One crash ends the run: the next one starts from Earth. Your best score and the field guide stay.
    save.crashes++; save.tries = G.n ? 0 : save.tries + 1; save.from = R.START; const best = G.score > save.best; if (best) save.best = G.score; keep(); tidyScenes(G.n, 0); scene(0);
    const left = G.quota - G.out, who = j.K.name[0].toUpperCase() + j.K.name.slice(1); fx.board = { title: G.P.lost, why: `${who} got in the way, ${left}\u00a0${left === 1 ? G.P.one : G.P.many} short.`,
      total: best ? `${R.words(G.score)} points, your best yet.` : `${R.words(G.score)} points. Your best is ${R.words(save.best)}.`, guide: `Field guide, ${found.size} of ${R.FINDS.length}`, share: 'Share', ship: (x, y, z, P) => { fx.seat = [x, y, z]; if (!fx.flown) putShip(0, { x, y: y + 5 - P.push.a * 4, z: z + 26, size: .62, lean: -.32 + .05 * sin(clock * 3), spin: clock * .5 }); } };
    fx.flown = null; $('lost').textContent = fx.board.title; $('why').textContent = fx.board.why; $('total').textContent = fx.board.total; $('mess').textContent = fx.board.guide; $('share').textContent = 'Share';
    $('tap').setAttribute('aria-label', 'Try again from Earth'); $('tap').tabIndex = -1; say(`${fx.board.title} ${fx.board.why} ${fx.board.total} Try again starts from Earth.`);
  },
};
// One measurement at a time each way, and only the closest of each launch, so the sky stays readable.
const near = {}; function closest(k, gap, j, thin) { const c = near[k.dir]; if (c && c.k === k && gap >= c.gap) return; c?.e.remove(); const g = G.P.gap(gap); near[k.dir] = { k, gap, e: note(/^\S+ \S{1,2}$/.test(g) ? `${g} from ${j.K.name}` : g, -26, j.y, thin ? 'shave thin' : 'shave', -1, thin ? 1.9 : 1.5) }; }
let paid = {}; const earn = (dir, text, x, y) => { paid[dir]?.remove(); paid[dir] = note(text, x, y, 'won', 1, .9); };
const perkName = (id, n) => R.PERKS[id].name + (n && id !== 'more' ? ` ${n + 1}` : '');

// The notice board, and the real buttons that sit on its planks.
function showBoard() { signs.notice(fx.board); signs.fall(); $('end').hidden = false; seat(); }
function seat() { if ($('end').hidden || !signs.buttons) return; for (const [id, P] of Object.entries(signs.buttons)) { const b = signs.rect(P); for (const k in b) $(id).style[k] = `${b[k]}px`; } }
for (const id of ['again', 'mess', 'share', 'sound']) { const e = $(id), hold = (on) => () => { const P = id === 'sound' ? signs.sound : signs.buttons?.[id]; if (P) { if (on && !P.held) sound.press(); P.held = on; } }; e.addEventListener('pointerdown', hold(true)); for (const k of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) e.addEventListener(k, hold(false)); }

// ---------- Zooming out ----------
function go() {
  const old = G; quiet(); sound.zoom(); start(save.from); $('hint').hidden = true; sound.playing = false; fx.zoom = { old, t: 0, len: calm.matches ? .01 : 2.4 };
}
function arrive() {
  fx.zoom = null; tidyScenes(G.n, G.n + 1); fx.thump = 1; puff(0, R.PAD, 16, { speed: 260, size: 22 }); sound.play(G.i); const again = G.loop ? `${G.P.name}${', again'.repeat(min(2, G.loop))}` : G.P.name, extra = G.extra.map((k) => R.EXTRA[k]), more = extra.length ? ` Now with ${extra.length > 1 ? `${extra.slice(0, -1).join(', ')} and ${extra[extra.length - 1]}` : extra[0]}.` : '', news = (G.loop && !G.i ? 'This Earth is the one on your phone.' : G.P.news) + more; tell(again, news, more ? 3.6 : 3);
  say(`${again}. ${news} Now launching ${G.P.many}. Launch into one of the three upgrades to keep it.`);
}
const shots = {}, portrait = (k, known) => shots[`${k}${known}`] ||= stage.photo((s) => { const o = { size: .95, rot: [.18, -.35, 0], mix: known ? undefined : [.76, .69, .57, 1] }; s.put(mesh(THINGS, k), o); if (known && GLASS[k]) s.put(mesh(GLASS, k, 'glass-'), { ...o, glass: 1 }); }, 192, [.96, .94, .89], 0);

// ---------- Your mess: everything found so far ----------
$('mess').onclick = () => {
  menuOpen = true; const g = $('grid'), jobs = []; g.textContent = ''; $('shelf').hidden = false; $('shelf').scrollTop = 0; $('tally').textContent = `${found.size} of ${R.FINDS.length} found`;
  $('key').innerHTML = R.RARITY.map((q, t) => (t ? `<li>${mark(t)}${q.name}<small>Near misses ×${q.near}</small></li>` : '')).join('');
  R.PLACES.forEach((P, i) => {
    const top = document.createElement('header'), h = document.createElement('h3'), tot = document.createElement('p'), d = document.createElement('div'), all = finds(P), been = save.far >= i || all.some((k) => found.has(k)); h.textContent = been ? P.name : 'Somewhere bigger'; tot.textContent = been ? `${all.filter((k) => found.has(k)).length} of ${all.length}` : ''; top.className = been ? 'place' : 'place far'; if (been) top.style.backgroundImage = `url(../games/earth-is-full/art/${P.id}-wide.webp)`; top.append(h, tot); d.className = 'things'; g.append(top, d);
    for (const k of all) { const K = R.KINDS[k], t = K.tier || 0, known = found.has(k), f = document.createElement('figure'), im = new Image(), c = document.createElement('figcaption'), n = document.createElement('small'), o = t ? R.RARITY[t].chance / P.junk[t].length : 0; im.alt = ''; im.width = im.height = Math.round(44 + K.r * .75); c.innerHTML = t ? mark(t) : ''; c.append(known ? title(K.name) : 'Not found yet'); n.textContent = [o && chance(o), known && `seen ${save.seen[k] === 1 ? 'once' : `${save.seen[k].toLocaleString('en-US')} times`}`].filter(Boolean).join(', '); c.append(n); f.className = known ? '' : 'unknown'; f.append(im, c); d.append(f); jobs.push(() => { im.src = portrait(k, known); }); }
  });
  const run = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 14) jobs.shift()(); if (jobs.length && menuOpen) setTimeout(run, 4); }; run(); $('close').focus();
};
$('close').onclick = () => { menuOpen = false; $('shelf').hidden = true; $('mess').focus(); };
$('share').onclick = async () => {
  const full = ['Earth', 'Jupiter', 'the Solar System', 'a star nursery', 'the galaxy', 'the universe', 'everything', 'my own room', 'a snow globe', 'my phone'], laps = Math.floor(G.n / R.LAP), done = laps ? `all of existence ${laps === 1 ? 'once' : `${laps} times`}` : G.n > 1 ? `everything from Earth to ${full[G.n - 1]}` : G.n ? 'Earth' : '';
  const text = `${done ? `I filled ${done} with junk. Then` : `I launched ${G.out} rocket${G.out === 1 ? '' : 's'}. Then`} I got blocked by ${G.by.K.name}. ${R.words(G.score)} points. #YourOwnMess`;
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); $('share').textContent = fx.board.share = 'Copied'; signs.notice(fx.board); } } catch {}
};

// ---------- Input ----------
$('again').onclick = () => press();
// The rocket on the sign takes off, the board drops away, and a new run starts from Earth.
function again() { warm(0); if (fx.seat && !signs.board.gone && !calm.matches) fx.flown = { x: fx.seat[0], y: fx.seat[1] + 5, z: 40, v: 260 }; signs.board.sway.v += .8; start(R.START, true); tidyScenes(0, 1); }
function press() {
  sound.wake(); if (fx.zoom) { if (fx.zoom.t > .5) fx.zoom.t = max(fx.zoom.t, fx.zoom.len - .25); return; }
  if (G.mode === 'over') { if (fx.over > .95) again(); return; } R.launch(G);
}
let byPointer = false;
$('tap').addEventListener('pointerdown', (e) => { if (e.button) return; byPointer = true; press(); });
$('tap').addEventListener('click', () => { if (!byPointer) press(); byPointer = false; });
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { byPointer = false; }, 60));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) $('close').click(); if ((e.key === ' ' || e.key === 'Enter') && e.target === document.body && !e.repeat) { e.preventDefault(); press(); } });

// ---------- Each frame ----------
let dprs = [2, 1.6, 1.25, 1, .8], q = 0, slowFrames = 0;
// The signs and words keep one readable size, so on tablets and big windows the whole page is zoomed up, and down on very small phones. W and H are the size before zooming.
function scale() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return 1; const z = w > h ? min(3, h < 370 ? h / 370 : max(1, min(w / 1180, h / 720))) : w < 320 ? w / 320 : min(3, max(1, min(w / 440, h / 780))), e = document.documentElement;
  document.body.style.zoom = z; e.style.setProperty('--home', `${(w <= 480 ? 122 : 156) / z}px`); e.classList.toggle('big', w / z >= 760 && h / z > 480); return z;
}
function size() { const was = `${W} ${H}`, z = scale(), dpr = min(devicePixelRatio || 1, dprs[q]); W = $('c').clientWidth; H = $('c').clientHeight; if (!W || !H) return; stage.size(W, H, dpr * z); if (was !== `${W} ${H}`) tidyScenes(G.n, G.mode === 'over' ? 0 : G.n + 1); signs.resize(W, H, max(2, z * min(devicePixelRatio || 1, 2))); fx.top = $('sound').offsetTop - 12; seat(); view = aim(); draw(0); }
function aim() {
  const v = homeView(G.P, G.rule.twin), s = v.s;
  if (G.mode === 'over' && !$('end').hidden) { const e = signs.board, side = W >= 560 && W > H, l = side ? e.w + 14 : 0, w = W - l, h = side ? H : max(150, H - e.h), z = max(s * 1.25, min(w, h) / 560); return { x: l + w / 2 - G.by.x * z, y: h * .54 + G.by.y * z, s: z }; }
  return v;
}
function update(dt) {
  clock += dt; for (const k of ['thump', 'kick', 'pop', 'shake']) fx[k] = max(0, fx[k] - dt * { thump: 4.5, kick: 3.4, pop: 4, shake: 2 }[k]);
  fx.spinHome += dt * .16; if (fx.warn && (fx.warn.t += dt) > 2.3) fx.warn = null;
  // Weather: wind, shaking and lag, so you can see and hear what is pushing the junk.
  const air = LOOK[G.P.id].air || (G.rule.gust ? WISPS : G.rule.flip ? SNOW : MOTES), push = G.mode === 'play' && !fx.zoom ? R.push(G, G.t) : 1, wind = G.rule.gust ? 1 + 9 * max(0, abs(push) - 1) : 1; fx.blow[0] += (air.drift[0] * wind + (G.rule.flip ? -170 * push : 0)) * dt; fx.blow[1] += air.drift[1] * dt;
  if (G.mode === 'play' && !fx.zoom && G.sent) { if (G.rule.gust && abs(push) > 1.2 && !fx.windy) { fx.windy = true; sound.gust(); } if (abs(push) < 1.05) fx.windy = false; if (G.rule.flip && push * fx.push < 0) { fx.shake = max(fx.shake, .75); sound.rattle(); signs.jolt(.9); buzz([15, 25, 15]); } } if (push) fx.push = push; fx.dust = mix(fx.dust, G.rule.fog && G.mode !== 'over' && !fx.zoom ? 1 : 0, min(1, dt * 3));
  if (fx.zoom) { fx.zoom.t += dt; for (const j of fx.zoom.old.junk) R.move(fx.zoom.old, j, dt); if (fx.zoom.t >= fx.zoom.len) arrive(); }
  else if (G.mode === 'over') {
    fx.over += dt; for (const j of G.junk) { if (j !== G.by) { j.a += .25 * dt * j.dir; j.x = cos(j.a) * j.r; j.y = sin(j.a) * j.r; } }
    for (const b of fx.booms || []) if (!b.done && fx.over > b.t) { b.done = true; b.j.loose = 1; b.j.jolt = 1; chips(b.j.x, b.j.y, 7, true); puff(b.j.x, b.j.y, 5, { c: FIRE, size: 20, life: .4 }); if (random() < .4) sound.smash(); if (b.j.kind === 'booster') b.j.gone = true; }
    G.junk = G.junk.filter((j) => !j.gone); if (fx.over > .7 && $('end').hidden) showBoard();
  } else if (G.mode === 'play' && !menuOpen) {
    const f0 = G.fuse; let left = dt; while (left > 1e-6) { const d = min(left, 1 / 60); R.advance(G, d); left -= d; for (const e of G.events.splice(0)) hear[e.type]?.(e); }
    if (G.fuse !== null && f0 !== null && G.fuse < 1.3 && Math.ceil(f0 * 4) !== Math.ceil(G.fuse * 4)) sound.tock();
    sound.level = G.sent ? min(4, 1 + Math.floor(G.out / G.quota * 3.4)) : 0;
    for (const k of G.ships) if (random() < dt * 70) fx.balls.push({ x: random() * 12 - 6, y: (k.r - 72) * k.dir, z: 0, vx: random() * 40 - 20, vy: -60 * k.dir, s0: 11 + random() * 9, t: 0, life: .42, c: k.plough ? FIRE[0] : SMOKE, shine: .1, smoke: true });
    for (const j of G.junk) { if (j.fall && random() < dt * 34) fx.balls.push({ x: j.x, y: j.y, z: -20, vx: 0, vy: 0, s0: 16, t: 0, life: .35, c: FIRE[Math.floor(random() * 3)], shine: 2, smoke: true }); if (j.fly && random() < dt * 60) fx.balls.push({ x: j.x, y: j.y + random() * 40 - 20, z: -20, vx: 0, vy: random() * 30 - 15, s0: 20 + random() * 12, t: 0, life: .8, c: [.86, .97, 1], shine: .3, smoke: true }); }
    if (G.gifts && clock > fx.until) { let near, d = 9; for (const g of G.gifts) { const a = ((PI / 2 - g.a + .16) % (PI * 2) + PI * 2) % (PI * 2); if (a < d) { d = a; near = g; } } const n = G.perks[near.id] || 0; if (!fx.next && save.far < 3) note('Launch into one to keep it', 0, 640, 'how', 0, 3.4); fx.next = near; tell(perkName(near.id, n), R.perkText(near.id, n), 0, 'gift'); }
    else if (!G.gifts && fx.until && clock > fx.until) quiet();
  } else if (G.mode === 'full') {
    const t = fx.full; fx.full += dt; for (const j of G.junk) if (!j.fly) R.move(G, j, dt); for (const k of G.ships) { k.v += R.BOOST * dt; k.r += k.v * dt; }
    if (fx.full > 1.25) go();
  }
  for (const g of fx.leaving) { g.t += dt; g.a += R.GIFTSPIN * dt; } fx.leaving = fx.leaving.filter((g) => g.t < .6);
  moveBits(dt); sound.tick(); signs.update(dt, { wind: G.rule.gust ? 9 * max(0, abs(push) - 1) : 0, snowing: G.P.id === 'globe' && !fx.zoom });
  if (fx.flown) { const f = fx.flown; f.v += 1500 * dt; f.y += f.v * dt; if (f.y > H) fx.flown = null; }
}
// In the star nursery the dust hides junk just before it reaches the launch path.
function hidden(j) { if (fx.dust < .02 || j.fly || (j.y < 0 && !G.rule.twin)) return 0; let a = Math.atan2(abs(j.y), j.y < 0 ? -j.x : j.x); if (j.dir < 0) a = PI - a; return smooth(clamp((a - .3) / .22)) * smooth(clamp((1.14 - a) / .2)) * fx.dust; }
function putJunk(j, o = {}) {
  const age = clock - (j.born ?? -9), grow = j.born === undefined ? 1 : back(age / .3), jolt = j.jolt ? (j.jolt = max(0, j.jolt - .03)) : 0; let s = j.size * 1.14 * grow * (1 + jolt * .22 * sin(clock * 40)) * (o.shrink ?? 1), T = clock * (j.loose ? 2.4 : .8) + (j.rx || 0);
  if (j === G.by && G.mode === 'over') s *= 1 + .45 * back(fx.over * 3);
  const flat = j.kind === 'vacuum', rot = flat ? [0, 0, j.a + (j.dir > 0 ? 0 : PI)] : j.loose ? [T, T * .7, T * .4] : [.14 + .22 * sin(T * .9), .55 * sin(T * .7), .32 * sin(T * 1.1)], alpha = (j.K.fades && G.mode === 'play' ? clamp(.52 + .62 * sin(j.age * 1.5 + 1.4), .1, 1) : 1) * (1 - .84 * hidden(j)), tier = j.K.tier;
  if (tier && !j.fall && alpha > .3) stage.put(mesh(HALOS, tier, 'halo-'), { x: j.x, y: j.y, z: -30, size: s * 1.02, rot: [.25 * sin(T * .8), .25 * sin(T * .6), clock * (tier > 2 ? .9 : .4)], group: o.group, noShadow: 1 });
  const p = { x: j.x, y: j.y, z: j === G.by ? 60 : 0, size: s, rot, alpha, group: o.group, mix: j.fall ? [1, .5, .1, clamp(j.fall * 3, 0, .75)] : undefined, noShadow: alpha < .5 };
  stage.put(mesh(THINGS, j.kind), p); if (GLASS[j.kind]) stage.put(mesh(GLASS, j.kind, 'glass-'), { ...p, glass: 1 });
}
function putGift(g) {
  const out = g.t ? smooth(g.t / .6) : 0, r = R.GIFTLANE * (1 + out * .5), s = (1 - out) * back(G.t * 2.2 - .2) * (g.big = mix(g.big || 1, g === fx.next ? 1.32 : .92, .12)) * (1 + .03 * sin(clock * 5 + g.a)); if (s < .02) return;
  const p = { x: cos(g.a) * r, y: sin(g.a) * r, z: 14 }; stage.put(mesh(ICONS, g.id, 'icon-'), { ...p, size: 50 * s, rot: [.2, sin(clock * 1.6 + g.a) * .6, 0] }); stage.put(ballMesh(), { ...p, size: R.GIFTR * s, glass: 1 });
}
function draw(dt) {
  const goal = aim(); if (!view) view = { ...goal }; const e = calm.matches ? 1 : 1 - exp(-dt * (G.mode === 'over' ? 5 : 7)); for (const k of ['x', 'y', 's']) view[k] = mix(view[k], goal[k], e);
  const sh = calm.matches ? 0 : fx.shake ** 2 * 15, kick = calm.matches ? 0 : fx.kick, cam = { x: view.x + (random() - .5) * sh, y: view.y + (random() - .5) * sh + smooth(kick) * 7, s: view.s * (1 - smooth(kick) * .012) }, L = LOOK[G.P.id], air = L.air || (G.rule.gust ? WISPS : G.rule.flip ? SNOW : null), look = { t: clock % 1000, bg: sky(G.n), rings: 1, flow: 0, stars: [...(L.stars || [0, 3]), 0], warp: calm.matches ? 0 : L.warp || 0, shade: L.shade ?? .3, blow: fx.blow, both: G.rule.twin }, home = homeView(G.P, G.rule.twin); if (air) { look.fall = air.fall; look.fallc = air.c; } if (fx.dust > .01) look.dust = [.62, .40, .42, .8 * fx.dust];
  const Z = fx.zoom; look.flow = G.rule.drift ? ((G.t * G.rule.drift / 100) % 1 + 1) % 1 : 0;
  if (Z) {
    const t = smooth(clamp(Z.t / Z.len)), k = smooth(t), a = exp(mix(0, log(SHIPSIZE * .74 / R.PLANET), k)), b = exp(mix(log(26), 0, k)), oy = mix(0, R.PAD, k), old = { x: 0, y: oy, s: a }, now = { x: 0, y: oy - R.PAD * b, s: b };
    look.bg = sky(Z.old.n).map((v, i) => mix(v, sky(G.n)[i], smooth(clamp(k * 1.5 - .15)))); look.rings = smooth(clamp(k * 3 - 2)); look.group = now;
    look.was = fit(scene(Z.old.n), cam, homeView(Z.old.P, Z.old.rule.twin), mix(1, .93, k)); look.now = fit(scene(G.n), cam, home, mix(1.5, 1, k)); look.cross = smooth(clamp(k * 1.8 - .35)); look.stars[0] *= look.cross; look.warp = 0; if (look.fall) look.fall = [...look.fall.slice(0, 3), look.fall[3] * look.cross]; putHome(Z.old.P.id, { x: 0, y: 0, size: R.PLANET, group: old }, fx.spinHome); const shrink = 1 - smooth(clamp(k * 1.5 - .5)); if (shrink > .02) for (const j of Z.old.junk) if (!j.fly) putJunk(j, { group: old, shrink });
    putHome(G.P.id, { x: 0, y: 0, size: R.PLANET, group: now, z: -40 }, fx.spinHome); if (k > .8 && G.i) stage.put(mesh(SHIPS, 'kit'), { x: 0, y: oy, z: 6, size: SHIPSIZE * .96 * back((k - .8) / .2), rot: [.16, 0, 0] });
  } else {
    const S = look.now = fit(scene(G.n), cam, home); if (S) look.has = S.a = min(1, S.a + dt * 4);
    putHome(G.P.id, { x: 0, y: 0, size: R.PLANET, squash: smooth(fx.thump) * .035 }, fx.spinHome);
    for (const j of G.junk) putJunk(j);
    for (const g of [...(G.gifts || []), ...fx.leaving]) putGift(g);
    if (G.mode === 'full') for (const k of G.ships) putShip(G.n, { y: k.r * k.dir, dir: k.dir, spin: clock * 2, size: 1.1 });
    if (G.mode === 'play') {
      const up = back(clamp((G.pad - .06) / (R.RELOAD - .02))), ready = G.pad > .08 || !G.sent, bob = G.sent ? 0 : sin(clock * 5) * 7, hurry = G.fuse !== null && G.fuse < 1.3 ? sin(clock * 60) * 2.5 : 0;
      if (ready) for (const d of G.rule.twin ? [1, -1] : [1]) putShip(G.n, { x: hurry, y: d * (mix(R.PLANET - 40, R.PAD, up) + bob), dir: d, size: max(.05, up), spin: clock * .6, plough: R.nextIsPlough(G), bubble: G.shield > 0 });
      for (const k of G.ships) { const y = k.r * k.dir, fl = 34 + random() * 14; putShip(G.n, { y, dir: k.dir, size: 1 + .12 * max(0, 1 - k.t * 4), spin: clock * 2, plough: k.plough, bubble: G.shield > 0 }); for (const x of G.i ? [-55, 55] : [0]) stage.put(mesh(SHIPS, 'flame'), { x, y: y - (G.i ? 48 : 52) * k.dir, z: 0, size: [G.i ? 34 : 50, fl * (G.i ? 1.2 : 1.7), 40], rot: [0, 0, k.dir < 0 ? PI : 0], noShadow: 1 }); }
      const p = G.pick; if (p) { const s = back(p.age / .35) * (p.age > 13 ? clamp((15 - p.age) / 2) : 1) * (1 + .06 * sin(clock * 6)); stage.put(mesh(PICKS, p.kind, 'pick-'), { x: p.x, y: p.y, z: 10, size: 46 * s, rot: [.1, sin(clock * 2.4) * .9, 0] }); stage.put(ballMesh(), { x: p.x, y: p.y, z: 10, size: 70 * s, glass: 1 }); if (p.tell && p.age > .4 && p.y > 40 && view) { p.tell = false; note('Hit the gold one!', p.x, p.y, 'big', 0, 2.4); } }
      if (G.fuse !== null) look.fuse = [clamp(G.fuse / G.fuseMax), G.fuse < 1.3 ? .5 + .5 * sin(clock * 24) : 0];
    }
    if (fx.warn && G.mode === 'play') look.warn = [clock * 2.2, fx.warn.y, fx.warn.s, clamp(min(fx.warn.t * 6, (2.1 - fx.warn.t) * 4))];
  }
  const m = signs.mark, low = G.P.id === 'globe'; m.on = !Z && G.mode === 'play'; m.r = max(26, 103 * view.s) * (low ? .8 : 1) * (1 + (calm.matches ? 0 : fx.pop * .1)); m.x = cam.x; m.y = cam.y + (low ? 262 * view.s : 0) + fx.thump * 5 * view.s;
  const world = stage.list; stage.list = []; signs.put(fx.top || 0); if (fx.flown) { const f = fx.flown; putShip(0, { x: f.x, y: f.y, z: f.z, size: .68, spin: clock * 3 }); stage.put(mesh(SHIPS, 'flame'), { x: f.x, y: f.y - 28, z: f.z - 4, size: [27, 40 + random() * 18, 24], rot: [0, 0, 0] }); } const front = stage.list; stage.list = world;
  stage.draw(cam, look, { ball: fx.balls, chip: fx.chips }, front);
  if (!$('hint').hidden) $('hint').style.top = `${view.y - (R.PAD + 84) * view.s}px`; hud();
}
function step(dt, paint = true) { let d = dt; if (fx.freeze > 0) { fx.freeze -= dt; d = 0; } else if (fx.slow > 0) { fx.slow -= dt; d *= .28; } update(d); if (paint) draw(dt); }
let last = 0;
function frame(now) {
  requestAnimationFrame(frame); if (stage.lost) { location.reload(); stage.lost = false; return; } const ms = last ? now - last : 0; last = now; if (frame.off) return;
  if (menuOpen) return; step(min(ms / 1000, .1));
  if (ms > 27 && ms < 200) slowFrames++; else slowFrames = max(0, slowFrames - .5); if (slowFrames > 45 && q < dprs.length - 1) { q++; slowFrames = 0; size(); }
}
document.addEventListener('visibilitychange', () => { last = 0; if (sound.x) document.hidden ? sound.x.suspend() : sound.x.resume(); });
addEventListener('resize', size);
view = homeView(place(save.from.n), false); start(save.from); size(); if (G.n) arrive(); warm(G.n); requestAnimationFrame(frame); setTimeout(() => sound.ahead(), 30);
// Making the looks of the places ahead can hold up the page, so never while someone is playing: only before the first tap, when a place is full
// and after a crash. It starts late because leaving has to wait for the one being made, and people who leave at once shouldn't.
stage.busy = () => G.mode === 'play' && G.sent > 0; setTimeout(() => stage.later(), 1200);
if (document.fonts) Promise.all(['700 30px Park', '400 18px Park'].map((f) => document.fonts.load(f))).then(() => { signs.loaded = 1; signs.redo(); });
window.mess = { R, step, press, start, stage, fx, save, sound, signs, freeze: (v) => { frame.off = v; }, has: (n) => !!scene(n), say: hear, get G() { return G; }, get view() { return view; } }; // for tests
