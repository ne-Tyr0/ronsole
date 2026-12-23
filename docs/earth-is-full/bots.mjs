// Plays the game with no graphics, to check that good play beats button mashing and doing nothing.
// Run: node docs/earth-is-full/bots.mjs [seconds] [player] [places]
import * as R from '../../public/games/earth-is-full/rules.js';
const gauss = () => Math.sqrt(-2 * Math.log(Math.random() + 1e-9)) * Math.cos(6.283 * Math.random());
// The smallest gap a rocket launched now would have. This is what a person judges by eye.
function gapNow(G) {
  const js = G.junk.filter((j) => !j.fall).map((j) => ({ ...j })); let r = R.PAD, v = R.SPEED, m = 1e9;
  while (r < R.EDGE) { for (let i = 0; i < 3; i++) { v += R.BOOST / 120; r += v / 120; } for (const j of js) { R.move(G, j, 3 / 120); for (const d of G.rule.twin ? [1, -1] : [1]) m = Math.min(m, Math.hypot(j.x, j.y - d * r) - j.R - R.shipR(G)); } }
  return m;
}
// see: how far off their eye is, which gets worse as junk speeds up. lag: how late they tap.
const BOTS = { idle: { idle: 1 }, masher: { mash: .2 }, clumsy: { see: 100, margin: 14, lag: .35, look: .6 }, new: { see: 55, margin: 14, lag: .22, look: .85 }, ok: { see: 28, margin: 14, lag: .11, look: .7 }, good: { see: 12, margin: 14, lag: .05, look: .65 } };
let missed = 0, got = 0;
function place(from, b, tries = 0) {
  const G = R.begin(from, tries); let due = null, wait = 0; const dt = .05;
  while (G.t < 240) {
    if (G.mode === 'full') { G.from.gift ? missed++ : G.n && got++; return { G, next: R.next(G) }; }
    if (G.mode !== 'play') break;
    if (!G.sent) R.launch(G);
    else if (b.mash) { wait += dt; if (wait > b.mash) { R.launch(G); wait = 0; } }
    else if (!b.idle && G.pad > b.look) { if (due === null && gapNow(G) + gauss() * b.see * R.pace(G) / .8 > b.margin) due = G.t + Math.abs(gauss() * b.lag); if (due !== null && G.t >= due) { R.launch(G); due = null; } }
    R.advance(G, dt); G.events.length = 0;
  }
  if (G.from.gift) missed++;
  return { G, from: G.from };
}
// Whole runs, the way people play them: Earth first, and one crash ends it.
const secs = Number(process.argv[2] || 9), only = process.argv[3], q = (a, p) => a.length ? a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)] : '-';
for (const [name, b] of Object.entries(BOTS).filter(([k]) => !only || k === only)) {
  const stop = Date.now() + secs * 1000, far = [], time = [], lost = {}, came = {}; let early = 0;
  while (Date.now() < stop) {
    let from = R.START, t = 0;
    for (;;) { const { G, next } = place(from, b, early); t += G.t; came[G.n] = (came[G.n] || 0) + 1; if (next && next.n < 40) { from = next; continue; } if (!next) lost[G.n] = (lost[G.n] || 0) + 1; far.push(G.n + (next ? 1 : 0)); early = G.n ? 0 : early + 1; break; }
    time.push(t);
  }
  console.log(name.padEnd(7), 'runs', String(far.length).padEnd(5), '| places filled: bad run', q(far, .1), 'normal', q(far, .5), 'good run', q(far, .9), 'best', Math.max(...far), '| secs per run', Math.round(q(time, .5)), 'long', Math.round(q(time, .9)), '| % lost in each place', Object.keys(came).slice(0, 14).map((n) => Math.round((lost[n] || 0) / came[n] * 100)).join(' '), '| upgrades missed', missed, 'of', missed + got); missed = got = 0;
}
