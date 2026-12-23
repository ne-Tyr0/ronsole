// The rules of the game. No drawing in here, so bots can play it: see docs/earth-is-full/bots.mjs
// Distances: the thing you launch from has radius 240, and 1080 is far enough to count as gone.
export const PLANET = 240, PAD = 306, EDGE = 1080, HANG = 1.15, RELOAD = 0.45;
export const SPEED = 480, BOOST = 1000, SHIP = 21, NEAR = 27, SPIN = 1.05;
export const LANES = [420, 520, 620, 720, 820, 920];
const TOP = Math.PI / 2;
export const GIFTLANE = 480, GIFTSPIN = .8, GIFTR = 74;

// ---------- Places, smallest to biggest. After the last one you are back at the first, only faster. ----------
const n1 = (v) => v.toFixed(1), whole = (v) => Math.max(1, Math.round(v)).toLocaleString('en-US');
// junk: four lists, from common to legendary. news: the small print on the sign when you arrive.
export const PLACES = [
  { id: 'earth', name: 'Earth', full: 'Earth is full.', one: 'rocket', many: 'rockets', lost: 'You trapped humanity on Earth.', quota: 8, speed: .8, news: 'Please take your rubbish home.',
    gap: (g) => `${n1(g / 20)} m`, junk: [['cone', 'duck', 'sock', 'pizza', 'satellite', 'door'], ['cow', 'piano', 'bus'], ['billboard', 'ufo'], ['toilet']] },
  { id: 'jupiter', name: 'Jupiter', full: 'Jupiter is full.', one: 'Earth', many: 'Earths', lost: 'You buried Jupiter.', quota: 9, speed: .82, gust: 1, news: 'Strong winds. Hold on to your Earths.',
    gap: (g) => `${whole(g * 140)} km`, junk: [['umbrella', 'kite', 'raincloud', 'anchor'], ['plane', 'balloon'], ['bathtub'], ['redspot']] },
  { id: 'solar', name: 'The Solar System', full: 'The Solar System is full.', one: 'Jupiter', many: 'Jupiters', lost: 'You blocked the Solar System.', quota: 10, speed: .86, tilt: 1, comets: 1, news: 'Watch out for comets.',
    gap: (g) => `${whole(g * 2400)} km`, junk: [['moon', 'golf', 'cube', 'half'], ['ringed', 'donut'], ['disco'], ['shades']] },
  { id: 'nursery', name: 'The Star Nursery', full: 'The nursery is full.', one: 'Sun', many: 'Suns', lost: 'You woke up the nursery.', quota: 11, speed: 1.0, fog: 1, news: 'The dust hides things. Shhh.',
    gap: (g) => `${n1(g / 40)} light years`, junk: [['bottle', 'rattle', 'block', 'dummy'], ['teddy', 'star'], ['horse'], ['firststar']] },
  { id: 'galaxy', name: 'The Galaxy', full: 'The galaxy is full.', one: 'star nursery', many: 'star nurseries', lost: 'You clogged up the galaxy.', quota: 12, speed: .98, drift: -14, news: 'The black hole pulls everything in.',
    gap: (g) => `${whole(g * 9)} light years`, junk: [['pulsar', 'nebula', 'magnet', 'jar'], ['wormhole'], ['whale'], ['whitewhale']] },
  { id: 'universe', name: 'The Universe', full: 'The universe is full.', one: 'galaxy', many: 'galaxies', lost: 'You ran out of universe.', quota: 13, speed: 1.12, drift: 15, news: 'Space is growing. Some of it is invisible.',
    gap: (g) => `${n1(g / 8)} million light years`, junk: [['question', 'clock', 'jigsaw', 'bomb'], ['spiral'], ['dark'], ['answer']] },
  { id: 'everything', name: 'Everything', full: 'Everything is full.', one: 'universe', many: 'universes', lost: 'You jammed absolutely everything.', quota: 15, speed: .86, twin: 1, news: 'Now they go up and down.',
    gap: (g) => `${n1(g / 30)} realities`, junk: [['cheese', 'knot', 'flat'], ['tesseract'], ['wrongdoor'], ['rightdoor']] },
  { id: 'room', name: 'Your Room', full: 'Your room is full.', one: 'gumball', many: 'gumballs', lost: "You can't get out of your room.", quota: 14, speed: 1.05, vacuum: 1, news: 'It was in your gumball machine all along.',
    gap: (g) => `${n1(g / 10)} cm`, junk: [['mug', 'book', 'pencil', 'toast', 'dice'], ['pad', 'key'], ['piggy'], ['othersock']] },
  { id: 'globe', name: 'The Snow Globe', full: 'The snow globe is full.', one: 'gumball machine', many: 'gumball machines', lost: 'You cluttered up the snow globe.', quota: 11, speed: .84, flip: 1, news: 'Your house is inside it. Somebody keeps shaking it.',
    gap: (g) => `${n1(g / 20)} mm`, junk: [['snowman', 'bauble', 'candy', 'present'], ['gingerbread', 'bell'], ['sled'], ['flakes']] },
  { id: 'phone', name: 'Your Phone', full: 'Your phone is full.', one: 'snow globe', many: 'snow globes', lost: 'Your phone ran out of space.', quota: 15, speed: 1.2, lag: 1, news: 'You were playing on it all along. It lags a bit.',
    gap: (g) => `${whole(g * 3)} pixels`, junk: [['battery', 'plug', 'envelope', 'cookie'], ['thumb', 'cursor'], ['padlock'], ['grass']] },
];
export const LAP = PLACES.length;
// near: how much a near miss adds to your multiplier. prize: points for finding one, counted in launches.
export const RARITY = [{ name: 'Common', near: 1, prize: 0 }, { name: 'Rare', chance: 1 / 9, near: 2, prize: 2 }, { name: 'Very rare', chance: 1 / 32, near: 4, prize: 8 }, { name: 'Legendary', chance: 1 / 160, near: 10, prize: 40 }];
// Each kind of junk: its name, its size, and anything odd it does.
export const KINDS = {
  booster: { name: 'an empty booster', r: 38 },
  sock: { name: 'a sock', r: 42 }, cone: { name: 'a traffic cone', r: 42 }, duck: { name: 'a rubber duck', r: 46, bob: 70 }, pizza: { name: 'a pizza slice', r: 46 },
  satellite: { name: 'a satellite', r: 54 }, piano: { name: 'a piano', r: 66, slow: .8 }, cow: { name: 'a cow', r: 58, back: 1 }, door: { name: 'a door', r: 54 },
  billboard: { name: 'a billboard', r: 72, slow: .85 }, bus: { name: 'a school bus', r: 66, slow: 1.3 }, ufo: { name: 'a UFO', r: 58, stops: 1 },
  moon: { name: 'a spare moon', r: 58 }, ringed: { name: 'a planet with a ring', r: 70, slow: .85 }, donut: { name: 'a doughnut planet', r: 60 }, golf: { name: 'a golf ball the size of Mars', r: 46, slow: 1.35 },
  cube: { name: 'a cube planet', r: 58 }, half: { name: 'half a planet', r: 62, back: 1 }, disco: { name: 'a disco ball', r: 54, stops: 1 }, comet: { name: 'a comet', r: 46 },
  star: { name: 'a star', r: 54 }, nebula: { name: 'a nebula', r: 70, slow: .75 }, pulsar: { name: 'a pulsar', r: 50, stops: 1 }, wormhole: { name: 'a wormhole', r: 62 }, whale: { name: 'a space whale', r: 78, slow: .75, bob: 45 },
  magnet: { name: 'a giant magnet', r: 58, back: 1 }, jar: { name: 'a star in a jar', r: 52 },
  spiral: { name: 'a loose galaxy', r: 70 }, question: { name: 'a big question', r: 56 }, clock: { name: 'the end of time', r: 58, stops: 1 }, jigsaw: { name: 'the missing piece', r: 56, back: 1 }, bomb: { name: 'a spare Big Bang', r: 54 }, dark: { name: 'dark matter', r: 62, fades: 1 },
  tesseract: { name: 'a cube in a cube', r: 58 }, cheese: { name: 'the cheese universe', r: 60 }, knot: { name: 'a knot in time', r: 60, back: 1 }, balloon: { name: 'a balloon', r: 58, bob: 60 }, flat: { name: 'a flat Earth', r: 60 }, wrongdoor: { name: 'the wrong door', r: 56, stops: 1 },
  toilet: { name: 'a golden toilet', r: 58 },
  umbrella: { name: 'an umbrella', r: 56, bob: 40 }, kite: { name: 'a lost kite', r: 54, bob: 60 }, raincloud: { name: 'a private raincloud', r: 58, slow: .85 }, anchor: { name: 'an anchor', r: 54 }, plane: { name: 'a paper plane', r: 54, slow: 1.35 }, bathtub: { name: 'a bathtub', r: 64, slow: .8 }, redspot: { name: 'the Great Red Spot, loose', r: 66 },
  shades: { name: "the Sun's sunglasses", r: 60 },
  bottle: { name: 'a baby bottle', r: 50 }, rattle: { name: 'a rattle', r: 50, stops: 1 }, block: { name: 'a toy block', r: 50 }, dummy: { name: 'a dummy', r: 50 }, teddy: { name: 'a teddy bear', r: 58 }, horse: { name: 'a rocking horse', r: 62, bob: 45 }, firststar: { name: 'the very first star', r: 58 },
  whitewhale: { name: 'the white whale', r: 80, slow: .75, bob: 45 }, answer: { name: 'the answer', r: 56 }, rightdoor: { name: 'the right door', r: 56 },
  key: { name: 'the key you lost', r: 50 }, piggy: { name: 'a piggy bank', r: 58 }, othersock: { name: 'the other sock', r: 48 },
  snowman: { name: 'a snowman', r: 58 }, bauble: { name: 'a bauble', r: 48 }, candy: { name: 'a candy cane', r: 52 }, present: { name: "somebody else's present", r: 52 }, gingerbread: { name: 'a gingerbread man', r: 54, slow: 1.25 }, bell: { name: 'a bell', r: 54, stops: 1 }, sled: { name: 'a sled', r: 60, slow: 1.2 }, flakes: { name: 'two identical snowflakes', r: 60 },
  battery: { name: 'your last 1%', r: 52 }, plug: { name: 'the wrong charger', r: 52 }, envelope: { name: '9,204 unread emails', r: 56 }, cookie: { name: 'a cookie you accepted', r: 48 }, thumb: { name: 'a thumbs up', r: 56, bob: 50 }, cursor: { name: 'a lost cursor', r: 52, slow: 1.3 }, padlock: { name: 'a password you forgot', r: 54 }, grass: { name: 'some grass to touch', r: 58 },
  pad: { name: 'a game controller', r: 58 }, mug: { name: 'a cold mug of tea', r: 52 }, book: { name: 'overdue homework', r: 58 }, pencil: { name: 'a chewed pencil', r: 58, slow: 1.25 }, toast: { name: 'old toast', r: 52 }, dice: { name: 'a lost dice', r: 46, bob: 50 }, vacuum: { name: 'a robot vacuum', r: 66, slow: .8 },
};
for (const P of PLACES) P.junk.forEach((list, tier) => { for (const k of list) KINDS[k].tier = tier; });
export const FINDS = Object.keys(KINDS).filter((k) => k !== 'booster');

// ---------- Upgrades. Three circle you when you reach a new place. Launch into one to keep it. ----------
export const PERKS = {
  spare: { name: 'Airbag', text: 'Survive one crash in every place', max: 2 },
  domino: { name: 'Shoulder barge', text: 'Near misses knock the junk out of the sky', max: 1 },
  plough: { name: 'Snow plough', text: (n) => `Every ${['6th', '5th', '4th'][n]} launch smashes through anything`, max: 3 },
  double: { name: 'Two for one', text: 'Each launch counts twice, but drops two things', max: 1 },
  slow: { name: 'Thick air', text: 'Junk moves 9% slower', max: 4 },
  slim: { name: 'Breathe in', text: 'What you launch is 10% slimmer', max: 4 },
  shave: { name: 'Show-off', text: 'Near misses are easier to get and worth double', max: 3 },
  lucky: { name: 'Lucky sky', text: 'More golden things, and more rare junk', max: 3 },
  fuse: { name: 'No rush', text: '1 more second before it leaves without you', max: 3 },
  tidy: { name: 'Bin day', text: 'Old junk burns up sooner', max: 3 },
  more: { name: 'Pure greed', text: '+10 to your multiplier, right now', max: 1e9 },
};
export const perkText = (id, n) => { const t = PERKS[id].text; return typeof t === 'function' ? t(n) : t; };

const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Tricks that places borrow from each other on later trips, and what the sign calls them.
export const EXTRA = { comets: 'comets', vacuum: 'a robot vacuum', gust: 'wind', fog: 'dust', flip: 'shaking', lag: 'lag' };
export const START = { n: 0, score: 0, combo: 1, perks: {} };
// Start a place. A crash ends the whole run, so a new run is begin(START).
// early: runs in a row that ended on Earth. Every second one earns a free shield there, so nobody stays stuck.
export function begin(from = START, early = 0) {
  const i = from.n % PLACES.length, loop = Math.floor(from.n / PLACES.length), P = PLACES[i];
  const G = { from, n: from.n, i, loop, P, score: from.score, combo: from.combo, perks: { ...from.perks }, mode: 'play', t: 0, sent: 0, out: 0, quota: P.quota + loop * 4, gifts: null,
    pad: 1, fuse: null, fuseMax: 1, junk: [], ships: [], pick: null, pickWait: 5, picked: 0, comet: 12, mercy: from.n ? 0 : Math.min(2, Math.floor(early / 2)), shield: Math.min(2, from.perks.spare || 0) + (from.n ? 0 : Math.min(2, Math.floor(early / 2))), queue: [], events: [], shaves: 0, best: Infinity };
  // On later trips round, places borrow each other's tricks.
  G.rule = { tilt: P.tilt, comets: P.comets, drift: P.drift || 0, twin: P.twin, vacuum: P.vacuum, gust: P.gust, fog: P.fog, flip: P.flip, lag: P.lag };
  G.extra = shuffle(Object.keys(EXTRA).filter((k) => !G.rule[k])).slice(0, Math.min(3, loop)); for (const k of G.extra) G.rule[k] = 1;
  if (G.rule.vacuum) G.junk.push(make(G, 'vacuum', 620, -TOP, 3));
  if (from.gift) G.gifts = offer(G).map((id, k) => { const a = TOP - GIFTSPIN * 2.2 - k * Math.PI * 2 / 3; return { id, a, x: Math.cos(a) * GIFTLANE, y: Math.sin(a) * GIFTLANE }; });
  return G;
}
// Three upgrades you can still use. The first time, one of the easy ones is always there.
function offer(G) {
  const open = shuffle(Object.keys(PERKS).filter((k) => k !== 'more' && (G.perks[k] || 0) < PERKS[k].max)).slice(0, 3);
  while (open.length < 3) open.push('more');
  if (G.n === 1 && !open.includes('spare') && !open.includes('domino')) open[0] = pick(['spare', 'domino']);
  return open;
}
export const pay = (G) => 100 * 10 ** Math.min(G.n, 280);
export const cap = (G) => Math.max(8, 12 + Math.min(20, Math.floor(G.n * .8)) - (G.perks.tidy || 0) - (G.rule.flip ? 4 : 0)); // shaking is hard enough without a full sky
// Further out, launches start dropping extra junk: first every 4th, then every 2nd, then all of them.
const spill = (G) => (G.n < 3 ? 0 : G.n < 7 ? G.sent % 4 === 0 : G.n < 10 ? G.sent % 2 === 0 : G.n < 15 ? 1 : G.n < 20 ? 1 + G.sent % 2 : 2) * 1;
const slow = (G) => .91 ** (G.perks.slow || 0) * G.P.speed * 1.5 ** G.loop * Math.min(1.55, 1 + .02 * G.sent);
// Wind, shaking and lag push all the junk at the same moment. t is seconds since you got here.
export const push = (G, t) => (G.rule.gust ? 1 + 1.15 * Math.max(0, Math.sin(t * .85 - .6)) ** 4 : 1) * (G.rule.flip ? Math.max(-1, Math.min(1, 5 * Math.cos(t * Math.PI / 8.5))) : 1) * (G.rule.lag ? (t % 2.7 < .4 ? 0 : t % 2.7 < .75 ? 2.1 : 1) : 1);
export const pace = (G) => slow(G) * Math.abs(push(G, G.t)); // how fast everything is moving right now
export const shipR = (G) => SHIP * .9 ** (G.perks.slim || 0);
const nearR = (G) => NEAR * (1 + .4 * (G.perks.shave || 0));
const fuseFor = (G) => Math.max(Math.max(1.8, 3.6 - .12 * G.n), 6.5 - .2 * Math.min(14, G.n) - .18 * G.sent) + (G.perks.fuse || 0) + (G.rule.flip ? 1.6 : 0); // shaking can park junk right above you, so wait longer
const ploughEvery = (G) => [0, 6, 5, 4][G.perks.plough || 0];
export const nextIsPlough = (G) => { const e = ploughEvery(G); return !!e && (G.sent + 1) % e === 0; };

const grow = (G) => 1 + .012 * Math.min(25, G.n); // junk gets a little bigger each place
function make(G, kind, lane, a, age = 0) {
  const K = KINDS[kind];
  return { kind, K, lane, a, age, r: lane, R: K.r * grow(G) * .8, size: K.r * grow(G), dir: K.back ? -1 : 1, v: (K.slow || 1) * rnd(1.1, .9), ecc: G.rule.tilt ? rnd(.26, .08) * (lane > 500 ? 1 : .4) : 0, peri: a, x: 0, y: lane, id: Math.random(), special: kind === 'vacuum', t: G.t };
}
// Move one piece of junk. Also used to look ahead, so it must only touch j.
export function move(G, j, dt) {
  j.age += dt; j.t += dt;
  if (j.fly) { j.x += j.vx * dt; j.r = Math.hypot(j.x, j.y); return; }
  const start = Math.min(1, .12 + .88 * j.age / HANG);
  if (j.fall) { j.fall += dt; j.lane -= (120 + j.fall * 900) * dt; }
  else if (G.rule.drift && !j.special && j.age > HANG) j.lane += G.rule.drift * dt;
  j.peri += j.ecc ? .22 * dt : 0;
  const base = j.lane * (1 - j.ecc + j.ecc * Math.cos(j.a - j.peri));
  const w = j.dir * SPIN * (LANES[0] / Math.max(200, j.lane)) ** 1.5 * j.v * slow(G) * (j.special ? 1 : push(G, j.t)) * (j.K.stops ? 1 + 1.1 * Math.sin(j.age * 2.6) : 1) * (j.lane / base) ** 1.2;
  j.a += w * start * dt;
  j.r = base + (j.K.bob ? Math.sin(j.age * 2.2) * j.K.bob : 0) + (j.special ? Math.sin(j.age * .45) * 190 : 0);
  j.x = Math.cos(j.a) * j.r; j.y = Math.sin(j.a) * j.r;
}
// The real chance of the next piece of junk being this one.
const luck = (G) => 1 + .5 * (G.perks.lucky || 0);
export function odds(G, kind) { const t = KINDS[kind].tier; return t ? RARITY[t].chance * luck(G) / G.P.junk[t].length : 0; }
function nextKind(G) {
  if ((G.n === 0 && G.sent <= 2) || G.sent % 5 === 0) return 'booster';
  let x = Math.random() / luck(G); for (let t = 3; t > 0; t--) { if (x < RARITY[t].chance) return pick(G.P.junk[t]); x -= RARITY[t].chance; }
  if (!G.queue.length) G.queue = shuffle(G.loop ? [...G.P.junk[0], ...pick(PLACES).junk[0]] : G.P.junk[0]);
  return G.queue.shift();
}
function freeLane(G, skip) {
  let best = 1e9, lane = LANES[0];
  LANES.forEach((l, i) => { if (skip?.includes(l) || (G.n === 0 && G.sent <= 2 && i === 0)) return; const v = G.junk.filter((j) => !j.fall && Math.abs(j.lane - l) < 55).length + Math.random() + (i > 3 ? .25 : 0); if (v < best) { best = v; lane = l; } });
  return lane;
}
export function launch(G, auto = false) {
  if (G.mode !== 'play' || G.pad < RELOAD) return false;
  const plough = nextIsPlough(G);
  G.pad = 0; G.sent++; G.fuse = G.fuseMax = fuseFor(G);
  for (const dir of G.rule.twin ? [1, -1] : [1]) {
    const drops = [], lane = freeLane(G); drops.push({ kind: nextKind(G), lane });
    for (let k = spill(G) + (G.perks.double ? 1 : 0); k > 0; k--) drops.push({ kind: nextKind(G), lane: freeLane(G, drops.map((d) => d.lane)) });
    G.ships.push({ dir, r: PAD, v: SPEED, auto, plough, drops, mine: new Set(), near: new Map(), t: 0 });
  }
  if (auto) G.combo = Math.max(1, Math.floor(G.combo / 2));
  G.events.push({ type: 'launch', auto, plough });
  return true;
}
const say = (G, type, o) => G.events.push({ type, ...o });
function knock(G, j, how) { if (j.fall) return; j.fall = .001; say(G, 'fall', { j, how }); }
function step(G, dt) {
  G.t += dt; G.pad += dt;
  if (G.fuse !== null) { G.fuse -= dt; if (G.fuse <= 0) launch(G, true); }
  for (const j of G.junk) move(G, j, dt);
  // Junk that has fallen in, drifted off or flown past is gone.
  for (const j of G.junk) if (j.fly ? Math.abs(j.x) > 1700 : j.lane < PLANET - 10 && !j.special) { j.gone = true; if (!j.fly) say(G, 'burn', { j }); } else if (j.lane > EDGE + 40) j.gone = true;
  const live = G.junk.filter((j) => !j.gone && !j.fall && !j.special && !j.fly);
  if (live.length > cap(G)) knock(G, live[0], 'old');
  const vac = G.junk.find((j) => j.kind === 'vacuum');
  if (vac) { vac.full = Math.max(0, (vac.full || 0) - dt); if (!vac.full) { const m = live.find((j) => j.age > 2 && Math.hypot(j.x - vac.x, j.y - vac.y) < j.R + vac.R); if (m) { m.gone = true; vac.full = 1.5; say(G, 'eaten', { j: m, vac }); } } }
  if (G.rule.comets && G.sent > 1) { G.comet -= dt; if (G.comet <= 0) { G.comet = G.loop ? rnd(10, 6) : rnd(15, 11); const s = pick([1, -1]), c = make(G, 'comet', pick([560, 680, 800]), 0); Object.assign(c, { fly: true, x: -1650 * s, y: c.lane, vx: 760 * s }); G.junk.push(c); say(G, 'comet', { y: c.y, s }); } }
  G.junk = G.junk.filter((j) => !j.gone);
  // Golden things: the only ones you want to hit.
  for (const g of G.gifts || []) { g.a += GIFTSPIN * dt; g.x = Math.cos(g.a) * GIFTLANE; g.y = Math.sin(g.a) * GIFTLANE; }
  if (G.pick) {
    const p = G.pick; p.age += dt; p.a += p.w * dt; p.x = Math.cos(p.a) * p.lane; p.y = Math.sin(p.a) * p.lane; if (p.age > 15) G.pick = null;
  } else if (!G.gifts && G.sent > (G.n ? 1 : 2) && (G.pickWait -= dt * (1 + .5 * (G.perks.lucky || 0))) <= 0) {
    const k = G.picked === 0 ? 'gold' : Math.random() < .55 ? 'gold' : live.length > 7 && Math.random() < .55 ? 'sweep' : G.shield < 1 + (G.perks.spare || 0) ? 'shield' : 'gold';
    const lane = pick(LANES.slice(0, 4)); G.pick = { kind: k, lane, a: rnd(-.4, -2.6), w: pick([1, -1]) * rnd(1.05, .8), age: 0, x: 0, y: -lane }; say(G, 'offer', { pick: G.pick }); G.pickWait = 4;
  }
  for (const k of G.ships) {
    k.t += dt; k.v += BOOST * dt; k.r += k.v * dt; const y = k.r * k.dir;
    while (k.drops.length && k.drops.some((d) => k.r > d.lane)) {
      const d = k.drops.splice(k.drops.findIndex((q) => k.r > q.lane), 1)[0], j = make(G, d.kind, d.lane, TOP * k.dir); j.y = d.lane * k.dir; G.junk.push(j); k.mine.add(j); const prize = pay(G) * G.combo * RARITY[j.K.tier || 0].prize; G.score += prize; say(G, 'drop', { j, prize });
    }
    const p = G.pick; if (p && Math.hypot(p.x, p.y - y) < 66 + shipR(G)) { G.pick = null; G.picked++; take(G, p, k); }
    const g = G.gifts?.find((g) => Math.hypot(g.x, g.y - y) < GIFTR + shipR(G)); if (g) keep(G, g);
    for (const j of G.junk) {
      if (k.mine.has(j) || j.fall) continue;
      const gap = Math.hypot(j.x, j.y - y) - j.R - shipR(G);
      if (gap < 0) {
        if (k.plough) { j.gone = true; say(G, 'smash', { j }); G.score += pay(G) * G.combo; continue; }
        if (G.shield > 0) { G.shield--; j.gone = true; say(G, 'saved', { j }); continue; }
        k.dead = true; G.mode = 'over'; G.by = j; say(G, 'crash', { j, y, k }); return;
      }
      const q = k.near.get(j) || { min: Infinity };
      if (gap < q.min) q.min = gap;
      else if (!q.done && q.min < nearR(G) && gap > q.min + 3) {
        q.done = true; const thin = q.min < 7, add = (thin ? 2 : 1) * (1 + (G.perks.shave || 0)) * RARITY[j.K.tier || 0].near;
        if (!k.auto) { G.combo += add; G.shaves++; G.best = Math.min(G.best, q.min); say(G, 'shave', { j, k, gap: Math.max(1, q.min), thin, add }); if (G.perks.domino) knock(G, j, 'barge'); }
      }
      k.near.set(j, q);
    }
    if (k.r > EDGE) {
      k.gone = true;
      if (k.auto) { say(G, 'wasted', { k }); continue; }
      const each = G.perks.double ? 2 : 1, was = G.out; G.out += each;
      const won = pay(G) * G.combo * each; G.score += won; say(G, 'out', { won, dir: k.dir });
      if (was < G.quota && G.out >= G.quota) { // full: whatever is still flying makes it too
        for (const o of G.ships) if (!o.gone && !o.auto) G.score += pay(G) * G.combo * each;
        G.mode = 'full'; say(G, 'full'); return;
      }
    }
  }
  G.junk = G.junk.filter((j) => !j.gone); G.ships = G.ships.filter((k) => !k.gone);
}
function keep(G, g) {
  const n = G.perks[g.id] || 0, rest = G.gifts.filter((o) => o !== g); G.gifts = null; let combo = G.from.combo;
  if (g.id === 'more') { G.combo += 10; combo += 10; } else G.perks[g.id] = n + 1;
  if (g.id === 'spare') G.shield++;
  G.from = { ...G.from, combo, perks: { ...G.perks }, gift: false }; // still yours if you close the page and come back
  say(G, 'gift', { gift: g, rest, n });
}
function take(G, p, k) {
  let won = 0;
  if (p.kind === 'gold') { won = pay(G) * G.combo * 5; G.score += won; }
  if (p.kind === 'shield') G.shield++;
  if (p.kind === 'sweep') for (const j of G.junk) if (!j.special && !j.fly) knock(G, j, 'sweep');
  say(G, 'take', { pick: p, won });
}
export function advance(G, dt) { while (dt > 1e-6 && G.mode === 'play') { const d = Math.min(dt, 1 / 120); step(G, d); dt -= d; } }

// Where you go once a place is full.
export const next = (G) => ({ n: G.n + 1, score: G.score, combo: G.combo, perks: { ...G.perks }, gift: true });
// 12345678 -> "12.3 million". Exact below a million.
const BIG = ['million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];
export function words(v) {
  if (v < 1e6) return Math.round(v).toLocaleString('en-US');
  const e = Math.min(BIG.length - 1, Math.floor(Math.log10(v) / 3 + 1e-9) - 2), m = v / 10 ** (6 + 3 * e);
  return m >= 1e4 ? `${m.toExponential(1).replace('e+', ' × 10^')} ${BIG[e]}` : `${m >= 100 ? Math.round(m) : m.toFixed(1)} ${BIG[e]}`;
}
