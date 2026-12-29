import streets from './streets.js';
import stories from './stories.js';
import { bit, count, list, links, start, next, canShut, shut, verdict } from './rules.js';
import { ready, lay, draw as render, seen, swatch } from './scene.js';
import { sound } from './sound.js';

const $ = (id) => document.getElementById(id), board = $('board'), KEY = 'chismis';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let save = { at: 0, got: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const opened = () => { let n = 0; while (n < streets.length - 1 && save.got[n]) n++; return n; }; // furthest street you may play
const first = (test) => streets.findIndex(test), NEW = { two: first((t) => t.from.length > 1), store: first((t) => t.store >= 0), chapel: first((t) => t.chapel >= 0) };

let n, street, near, story, s, past = [], spots = [], size = 0, houses = [], move = null, raf = 0, timer = 0, hover = -1, nudge = null;
const on = () => verdict(street, near, s) === 'on';

function load(i) {
  drop(); n = Math.max(0, Math.min(opened(), i)); save.at = n; keep();
  street = streets[n]; near = links(street); story = stories[n % stories.length]; s = start(street); past = []; hover = -1;
  houses.forEach((b) => b.remove());
  houses = street.at.map((_, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'house';
    b.onpointerdown = (e) => { if (e.button === 0) tap(k); }; b.onclick = (e) => { if (e.detail === 0) tap(k); }; // detail 0 is the keyboard
    b.onpointerenter = (e) => { if (e.pointerType === 'mouse' && on() && canShut(street, s, k)) { hover = k; frame(); } }; b.onpointerleave = () => { if (hover === k) { hover = -1; frame(); } };
    board.append(b); return b;
  });
  $('num').textContent = n + 1; $('num').setAttribute('aria-label', `Street ${n + 1}, choose a street`); $('prev').disabled = n === 0; $('next').disabled = n >= opened();
  place(); say(false); show();
}

function place() {
  ({ spots, size } = lay(street, n, board.getBoundingClientRect())); const o = board.getBoundingClientRect();
  houses.forEach((b, k) => { b.style.cssText = `left:${spots[k][0] - o.left - size / 2}px;top:${spots[k][1] - o.top - size * 0.86}px;width:${size}px;height:${size * 0.96}px;z-index:${Math.round(spots[k][1])}`; });
}

// ---- What the street looks like right now. Only drawn while something moves.
const out = (t) => 1 - (1 - t) ** 3, clip = (t) => Math.max(0, Math.min(1, t));
const SHUT = 170, RUN = 430, LIGHT = 220; // milliseconds: shutters, gossip on its way, a window lighting up
function frame() { if (!raf) raf = requestAnimationFrame(tick); }
function tick(now) {
  raf = 0; const m = move; if (m && !m.t0) m.t0 = now;
  const t = m ? now - m.t0 : 1e9, wait = m && m.k >= 0 ? SHUT * 0.6 : 0, go = m ? clip((t - wait) / RUN) : 1, lit = m ? clip((t - wait - RUN) / LIGHT) : 1, was = m ? m.was : s, soon = !m && on() ? next(near, s) : 0;
  const runs = []; street.ways.forEach(([a, b], i) => {
    const A = bit(a), B = bit(b); if (was.heard & A && was.heard & B) runs.push([i, 1, 0.8, false]);
    else for (const [X, Y, from, back] of [[A, B, a, false], [B, A, b, true]]) {
      if (!(was.heard & X) || from === street.chapel) continue;
      if (m && m.fresh & Y) runs.push([i, 0.5 + 0.5 * go, 0.5 + 0.3 * go, back]); else if (soon & Y) runs.push([i, 0.5, 0.5, back]);
    }
    if (m && lit > 0 && m.fresh & A && m.fresh & B) runs.push([i, 1, 0.8 * lit, false]);
  });
  let dx = null; if (nudge) { const q = (now - (nudge.t0 ||= now)) / 260; if (q < 1) dx = [nudge.k, Math.sin(q * 19) * (1 - q) * size * 0.04]; else nudge = null; }
  render({ runs, hover: m ? -1 : hover, nudge: dx, heard: houses.map((_, k) => (was.heard & bit(k) ? 1 : m ? (m.fresh & bit(k) ? out(lit) : 0) : 0)), shut: houses.map((_, k) => (m && m.k === k ? out(clip(t / SHUT)) : s.shut & bit(k) ? 1 : 0)) });
  if (m && !m.said && go >= 1) { m.said = true; list(m.fresh).slice(0, 4).forEach((_, j) => sound.play('psst' + (((past.length + j) % 4) + 1), 0.75, 0.94 + j * 0.07, j * 0.07)); }
  if (m && t >= (m.fresh ? wait + RUN + LIGHT : SHUT)) settle(); else if (m || nudge) frame();
}

// Sparks walk the paths from whoever knows to whoever is next. They move by transform only, so they cost the page nothing.
function sparks() {
  board.querySelectorAll('.spark').forEach((e) => e.remove()); if (!on()) return;
  const soon = next(near, s), o = board.getBoundingClientRect();
  street.ways.forEach(([a, b], i) => { for (const [x, y, back] of [[a, b, false], [b, a, true]]) {
    if (!(s.heard & bit(x)) || !(soon & bit(y)) || x === street.chapel) continue;
    const pts = seen(i, back).map(([u, v]) => `translate(${(u - o.left).toFixed(1)}px,${(v - o.top).toFixed(1)}px)`), many = calm.matches ? 3 : 2;
    for (let j = 0; j < many; j++) {
      const e = document.createElement('i'); e.className = 'spark'; board.append(e);
      if (calm.matches) { e.style.transform = `${pts[Math.round((pts.length - 1) * (0.25 + j * 0.25))]} scale(${0.6 + j * 0.25})`; continue; }
      e.animate(pts.map((p, q) => ({ transform: `${p} scale(${0.7 + 0.5 * Math.sin((q / (pts.length - 1)) * Math.PI)})`, opacity: q === 0 || q === pts.length - 1 ? 0 : 1 })), { duration: 1300, iterations: Infinity, delay: -j * 650 });
    }
  } });
}

// ---- Words, lights and signs around it.
const bulbs = (heard, cap) => {
  const all = Math.max(cap, heard), gap = 26, w = all * gap + 20, y = (x) => 6 + 12 * (1 - ((x / w) * 2 - 1) ** 2);
  return `<svg viewBox="0 0 ${w} 44" style="aspect-ratio:${w}/44"><path class="wire" d="M0 ${y(0)}Q${w / 2} 30 ${w} ${y(w)}"/>${Array.from({ length: all }, (_, i) => { const x = 10 + gap * (i + 0.5); return `<g transform="translate(${x} ${y(x)})" class="${i >= cap ? 'over' : i < heard ? 'on' : ''}"><circle class="halo" cy="14" r="15"/><path class="cap" d="M-3.5 0h7v6h-7z"/><path class="bulb" d="M-3.5 5.5C-9 11-8 21 0 21S9 11 3.5 5.5z"/></g>`; }).join('')}</svg>`;
};
function show() {
  const soon = next(near, s), v = verdict(street, near, s), live = v === 'on', heard = count(s.heard);
  houses.forEach((b, k) => {
    const state = s.heard & bit(k) ? 'told' : s.shut & bit(k) ? 'shut' : live && soon & bit(k) ? 'soon' : 'open', can = live && canShut(street, s, k);
    b.classList.toggle('can', can); b.setAttribute('aria-disabled', !can);
    b.setAttribute('aria-label', `${k === street.not ? story.who + '’s house' : k === street.store ? 'The store' : k === street.chapel ? 'The chapel' : 'House ' + (k + 1)}, ${{ told: 'has heard', shut: 'window shut', soon: 'hears it next', open: 'has not heard' }[state]}, paths to ${street.ways.filter((w) => w.includes(k)).map(([a, b]) => (a === k ? b : a) + 1).join(', ')}`);
  });
  $('lights').innerHTML = bulbs(heard, street.cap); $('count').textContent = `${heard} of ${street.cap} heard`;
  $('back').disabled = $('again').disabled = !past.length;
  $('foot').classList.toggle('over', !live); $('tools').inert = !live; $('end').hidden = live;
  sound.talk(live ? clip((heard - street.from.length + 1) / street.cap) : 0);
  if (!live) over(v, heard);
  frame(); sparks();
  if (live && !houses.some((_, k) => canShut(street, s, k))) timer = setTimeout(() => turn(-1), 450); // nothing left to shut: it runs its course
}
function hint() {
  if (past.length) return ''; const { who } = story;
  if (n === 0) return 'Tap a house to shut its window. Then everyone who knows tells the houses on their paths.';
  if (n === NEW.two || n === NEW.two + 1) return 'Two houses know already.';
  if (n === NEW.store || n === NEW.store + 1) return 'The store never shuts.';
  if (n === NEW.chapel || n === NEW.chapel + 1) return 'The chapel listens but never tells.';
  return street.not >= 0 ? `${who} lives under the red star and must not hear.` : '';
}
function say(pop = true) {
  $('say').textContent = `“${story.say[Math.min(past.length, story.say.length - 1)]}”`; $('hint').textContent = hint();
  if (pop && !calm.matches) $('say').animate([{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.16, 1, .3, 1)' });
}
let fresh = false; // a street that just ended by a turn, not by a resize
function over(v, heard) {
  const won = v === 'quiet', least = heard <= street.best, last = n === streets.length - 1;
  $('what').textContent = won ? `Stopped at ${heard}` : v === 'told' ? `${story.who} heard` : `${heard} heard it`;
  $('more').textContent = won ? (least ? 'Nobody can do better.' : `It can be stopped at ${street.best}.`) : v === 'told' ? 'Keep it from the house with the star.' : `This street allows ${street.cap}.`;
  $('on').hidden = !won; $('on').textContent = last ? 'Street 1' : 'Next street'; $('undo').hidden = won;
  $('retry').textContent = won ? (least ? 'Again' : `Try for ${street.best}`) : 'Start over'; $('retry').classList.toggle('main', !won);
  if (won) { save.got[n] = Math.min(heard, save.got[n] || 99); keep(); $('next').disabled = n >= opened(); }
  if (!fresh) return; fresh = false;
  if (won) { sound.play(least ? 'rooster' : 'gecko', least ? 0.55 : 0.8); } else sound.play('crowd', 0.7);
  if (!calm.matches) $('end').animate([{ transform: 'translateY(115%) rotate(-5deg)' }, { transform: 'translateY(-3%) rotate(1.6deg)', offset: 0.55 }, { transform: 'rotate(-.7deg)', offset: 0.78 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.22, .8, .36, 1)' });
  (won ? $('on') : $('undo')).focus({ preventScroll: true });
}

// ---- Turns.
function tap(k) {
  sound.wake(); settle(); if (!on()) return;
  if (!canShut(street, s, k)) { nudge = { k }; frame(); if (!(s.shut & bit(k))) $('hint').textContent = k === street.store ? 'The store never shuts.' : 'Too late, that house already knows.'; return; }
  past.push(s); turn(k); sound.play('shut', 0.9);
}
function turn(k) { clearTimeout(timer); const was = s; s = shut(near, s, k); fresh = true; hover = -1; move = { k, was, fresh: s.heard & ~was.heard }; board.querySelectorAll('.spark').forEach((e) => e.remove()); if (calm.matches) settle(); else frame(); }
// Jump to the end of whatever is moving, so a quick player never waits.
function settle() { if (!move) return; if (calm.matches && move.fresh) sound.play('psst1', 0.7); const spread = move.k >= 0; move = null; if (spread) say(); show(); }
function drop() { clearTimeout(timer); move = null; nudge = null; fresh = false; }
function back() { settle(); if (!past.length) return; drop(); s = past.pop(); sound.play('open', 0.5); say(false); show(); }
function again() { settle(); if (!past.length) return; drop(); s = start(street); past = []; sound.play('open', 0.5); say(false); show(); }

$('back').onclick = back; $('again').onclick = $('retry').onclick = again; $('undo').onclick = () => { back(); $('back').focus({ preventScroll: true }); };
$('on').onclick = () => load(n === streets.length - 1 ? 0 : n + 1); $('prev').onclick = () => load(n - 1); $('next').onclick = () => load(n + 1);
const mute = $('sound'), lit = () => mute.setAttribute('aria-pressed', !sound.muted); lit(); mute.onclick = () => { sound.wake(); sound.mute(!sound.muted); lit(); };

// ---- The two windows: every street, and how to play.
const many = $('streets'), help = $('help');
$('num').onclick = () => {
  const top = opened(); $('all').innerHTML = streets.map((t, i) => { const got = save.got[i]; return `<button type="button" value="${i}" class="${got ? 'done' : ''}${got && got <= t.best ? ' least' : ''}" ${i > top ? 'disabled' : ''} ${i === n ? 'aria-current="true"' : ''} aria-label="Street ${i + 1}${got ? `, stopped at ${got}${got <= t.best ? ', the least possible' : ''}` : i > top ? ', locked' : ''}"><b>${i + 1}</b></button>`; }).join('');
  many.showModal(); $('all').querySelector('[aria-current]')?.focus();
};
$('all').onclick = (e) => { const b = e.target.closest('button'); if (b) { many.close(); load(+b.value); } };
$('ask').onclick = () => help.showModal();
for (const d of [many, help]) { d.onclick = (e) => { if (e.target === d) d.close(); }; d.querySelector('.close').onclick = () => d.close(); }

const turnTo = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || many.open || help.open) return;
  if (e.key === 'u' || e.key === 'Backspace') return back(); if (e.key === 'r') return again();
  const d = turnTo[e.key]; if (!d) return; e.preventDefault();
  const at = houses.indexOf(document.activeElement); if (at < 0) return houses[street.from[0]].focus();
  let to = -1, far = 1e9; spots.forEach(([x, y], k) => { const u = x - spots[at][0], v = y - spots[at][1], go = u * d[0] + v * d[1], off = Math.abs(u * d[1]) + Math.abs(v * d[0]); if (k !== at && go > off * 0.7 && go + off * 2 < far) { far = go + off * 2; to = k; } });
  if (to >= 0) houses[to].focus();
});
ready.then(() => { load(save.at); help.querySelectorAll('[data-pic]').forEach((e) => swatch(e, e.dataset.pic)); document.body.classList.add('up'); let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (w === innerWidth && h === innerHeight) return; w = innerWidth; h = innerHeight; settle(); clearTimeout(timer); place(); show(); }); });
