// Makes and checks the streets.   node docs/chismis/make.mjs         writes public/games/chismis/streets.js
//                                 node docs/chismis/make.mjs check   only plays what is there
// Every street is solved exactly, so "the least possible" is true. Bots then play it: mashing must fail, and thinking must pay.
import { writeFileSync } from 'node:fs';
import { bit, count, list, links, start, next, shut, verdict } from '../../public/games/chismis/rules.js';

let seed = 20261229;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];

function reach(near, s) { let h = s.heard, m; while ((m = next(near, { heard: h, shut: s.shut }))) h |= m; return h; }

// Fewest houses that can hear it. Gives up (99) past `most` looks.
export function solve(street, near = links(street), from = start(street), most = 4e5) {
  const seen = new Map(); let looks = 0, best = 99;
  const go = (s) => {
    const n = count(s.heard);
    if (street.not >= 0 && s.heard & bit(street.not)) return;
    const f = next(near, s);
    if (!f) { best = Math.min(best, n); return; }
    if (n + count(f) - 1 >= best) return;
    const key = s.heard + "," + s.shut; if (seen.has(key)) return; seen.set(key, 1);
    if (++looks > most) return;
    const all = list(reach(near, s) & ~s.heard), open = all.filter((i) => i !== street.store); if (open.length < all.length || !open.length) open.push(-1); // -1: a window that changes nothing
    const kids = open.map((i) => { const t = shut(near, s, i); return [count(t.heard) + count(next(near, t)) + count(reach(near, t)) / 50, t]; }).sort((a, b) => a[0] - b[0]);
    for (const [, t] of kids) go(t);
  };
  go(from);
  return looks > most ? 99 : best;
}

function build(cols, rows, houses, cut, slant) {
  let cells = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push([x, y]);
  while (cells.length > houses) cells.splice(Math.floor(rnd() * cells.length), 1);
  const id = new Map(cells.map(([x, y], i) => [x + ',' + y, i])), ways = [];
  const add = (a, b) => { if (a !== undefined && b !== undefined) ways.push([a, b]); };
  for (const [x, y] of cells) {
    const me = id.get(x + ',' + y);
    if (rnd() > cut) add(me, id.get(x + 1 + ',' + y));
    if (rnd() > cut) add(me, id.get(x + ',' + (y + 1)));
    if (rnd() < slant) { if (rnd() < 0.5) add(me, id.get(x + 1 + ',' + (y + 1))); else add(id.get(x + 1 + ',' + y), id.get(x + ',' + (y + 1))); }
  }
  const street = { at: cells, ways, from: [Math.floor(rnd() * cells.length)], not: -1, store: -1, chapel: -1, best: 0, cap: 99 }, near = links(street);
  if (count(reach(near, start(street))) < cells.length) return null; // everyone is on the network
  if (cells.some((_, i) => count(near[i]) > 5) || count(near[street.from[0]]) < 2) return null;
  return street;
}

const can = (street, s) => list(~(s.heard | s.shut) & (bit(street.at.length) - 1)).filter((i) => i !== street.store);
const BOTS = {
  mash: (street, near, s) => pick(can(street, s)),
  nextdoor: (street, near, s) => { const all = can(street, s), n = next(near, s), door = all.filter((i) => n & bit(i)); return pick(door.length ? door : all); }, // shuts someone who is about to hear
  greedy: (street, near, s) => { // looks one turn ahead
    const all = can(street, s).map((i) => { const t = shut(near, s, i); return [street.not >= 0 && t.heard & bit(street.not) ? 999 : count(t.heard) + count(next(near, t)), i]; });
    const low = Math.min(...all.map((a) => a[0])); return pick(all.filter((a) => a[0] === low))?.[1];
  },
};
function rate(street, bot, n) {
  const near = links(street); let ok = 0;
  for (let k = 0; k < n; k++) { let s = start(street), v; while ((v = verdict(street, near, s)) === 'on') s = shut(near, s, BOTS[bot](street, near, s) ?? -1); ok += v === 'quiet'; }
  return ok / n;
}
const turns = (street) => { // how long a best game lasts
  const near = links(street); let s = start(street), n = 0;
  while (next(near, s)) { s = [...list(reach(near, s) & ~s.heard).filter((i) => i !== street.store), -1].map((i) => shut(near, s, i)).find((t) => solve(street, near, t) === street.best); n++; }
  return n;
};
// Puts a special house where it changes the plan: the best game must come out different with it.
function add(street, what) {
  const near = links(street), plain = solve(street, near), all = street.at.map((_, i) => i).filter((i) => !street.from.includes(i) && i !== street.not && i !== street.store && i !== street.chapel);
  const far = all.filter((i) => !street.from.some((f) => near[f] & bit(i)));
  const tries = (what === 'from' ? far : what === 'not' ? far : all).map((i) => { const t = { ...street, [what]: what === 'from' ? [...street.from, i] : i }; t.best = solve(t); return t; });
  const good = tries.filter((t) => t.best < 30 && (what === 'chapel' ? t.best < plain : t.best > plain));
  return good.length ? pick(good) : null;
}

// columns, rows, houses, share of paths missing, share of slanted paths, special houses, how many streets, houses over the least that still pass
const PLAN = [
  [3, 3, 8, 0.2, 0, '', 3, 1], [3, 4, 11, 0.2, 0.1, '', 4, 1], [3, 4, 12, 0.2, 0.15, 'not', 4, 1],
  [4, 4, 14, 0.25, 0.15, 'store', 6, 1], [4, 4, 15, 0.25, 0.15, 'chapel', 6, 1], [4, 5, 17, 0.28, 0.2, 'chapel store', 7, 1],
  [4, 5, 18, 0.35, 0.15, 'from', 7, 1], [5, 5, 21, 0.3, 0.2, 'store not', 7, 0], [5, 5, 22, 0.34, 0.15, 'from chapel', 8, 0], [5, 6, 25, 0.4, 0.1, 'chapel store', 8, 0],
];

if (process.argv[2] !== 'check') {
  const out = [];
  for (const [cols, rows, houses, cut, slant, extra, many, slack] of PLAN) {
    const found = []; let tries = 0; const until = Date.now() + 9000;
    while (found.length < many * 5 && tries++ < 40000 && Date.now() < until) {
      let street = build(cols, rows, houses, cut, slant); if (!street) continue;
      street.best = solve(street); if (street.best > 30) continue;
      for (const what of extra.split(' ')) if (what && street) street = add(street, what);
      if (!street || street.best < 3 || street.best > houses * 0.72) continue;
      street.cap = street.best + slack;
      const n = turns(street); if (n < (houses < 10 ? 2 : 3)) continue;
      const easy = rate(street, 'nextdoor', 120), greedy = rate({ ...street, cap: street.best }, 'greedy', 40);
      if (houses > 11 && greedy > 0.6) continue; // the obvious move must not find the best
      found.push({ street, hard: -easy - greedy * 0.4 + n / 40 });
    }
    found.sort((a, b) => a.hard - b.hard);
    const from = houses < 10 ? 0 : Math.floor(found.length * 0.3); // skip the softest
    for (let k = 0; k < many; k++) out.push(found[Math.min(found.length - 1, from + Math.floor((k + 0.5) * (found.length - from) / many))].street);
    console.log(`${houses} houses ${extra}: ${found.length} good ones in ${tries} tries`);
  }
  writeFileSync('public/games/chismis/streets.js', '// Made and solved by docs/chismis/make.mjs. The fields are explained in rules.js.\nexport default [\n' + out.map((s) => '  ' + JSON.stringify(s).replace(/"(\w+)":/g, '$1:')).join(',\n') + ',\n];\n');
}

const { default: streets } = await import('../../public/games/chismis/streets.js');
console.log(`${streets.length} streets. Share of games passed:`);
console.log('streets   houses  least  mash  next door  one turn ahead  (for the least)');
for (let i = 0; i < streets.length; i += 10) {
  const set = streets.slice(i, i + 10), avg = (f) => set.reduce((a, s) => a + f(s), 0) / set.length, pc = (x) => (Math.round(x * 100) + '%').padStart(5);
  console.log(`${String(i + 1).padStart(3)}-${String(i + set.length).padEnd(3)} ${avg((s) => s.at.length).toFixed(0).padStart(7)} ${avg((s) => s.best).toFixed(1).padStart(6)} ${pc(avg((s) => rate(s, 'mash', 200)))} ${pc(avg((s) => rate(s, 'nextdoor', 200)))} ${pc(avg((s) => rate(s, 'greedy', 60)))}          ${pc(avg((s) => rate({ ...s, cap: s.best }, 'greedy', 60)))}`);
}
const wrong = streets.filter((s) => solve(s, links(s), start(s), 3e6) !== s.best).length;
if (wrong) { console.log(`${wrong} streets have the wrong least`); process.exit(1); }
console.log('Every least is right.');
