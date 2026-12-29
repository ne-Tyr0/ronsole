// The whole game with no pictures. A street is houses joined by paths. Each turn you shut one window, then everyone who has heard tells
// every open house on their paths. Houses are bits in a number, so a street has 30 at most.
// street: { at: [[column, row]], ways: [[a, b]], from: [who starts it], not: who must not hear it (-1 for nobody), best: least possible, cap: most allowed,
//           store: the shop, which can never be shut (or -1), chapel: hears it like anyone but never tells (or -1) }
export const bit = (i) => 1 << i;
export const count = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
export const list = (m) => { const out = []; for (let i = 0; m; i++, m >>>= 1) if (m & 1) out.push(i); return out; };

export function links(street) {
  const near = street.at.map(() => 0);
  for (const [a, b] of street.ways) { near[a] |= bit(b); near[b] |= bit(a); }
  if (street.chapel >= 0) near[street.chapel] = 0; // nobody hears it from the chapel
  return near;
}
export const start = (street) => ({ heard: street.from.reduce((m, i) => m | bit(i), 0), shut: 0 });

// Who hears it next if nothing changes.
export function next(near, s) {
  let m = 0;
  for (let h = s.heard; h; h &= h - 1) m |= near[31 - Math.clz32(h & -h)];
  return m & ~s.heard & ~s.shut;
}
export const canShut = (street, s, i) => i !== street.store && !((s.heard | s.shut) & bit(i));
// i is -1 when there is no window left to shut.
export function shut(near, s, i) {
  const t = { heard: s.heard, shut: i < 0 ? s.shut : s.shut | bit(i) };
  return { heard: t.heard | next(near, t), shut: t.shut };
}
// 'on' while it can still spread, then 'quiet' or what went wrong.
export function verdict(street, near, s) {
  if (street.not >= 0 && s.heard & bit(street.not)) return 'told';
  if (count(s.heard) > street.cap) return 'many';
  return next(near, s) ? 'on' : 'quiet';
}
