// Stop at Ten: runs the rounds and moves the stopwatch. What the clock does to you is in tricks.js.
import { TRICKS } from './tricks.js';
import { sound } from './sound.js';

const TEN = 10, GIVE_UP = 20, $ = (id) => document.getElementById(id), root = document.documentElement;
const push = $('push'), say = $('say'), sub = $('sub'), quiz = $('quiz'), hand = $('hand'), orbit = $('orbit'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let state = 'title', round = 0, stops = [], began = 0, frame = null, raf = 0, timer = 0, locked = false, letter = '', letterAt = 0, useLetters = false, keys = false, pressedAt = 0;

/* The stopwatch */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const digits = [...document.querySelectorAll('#digits g')], numbers = [...document.querySelectorAll('#numbers text')];
const spin = (s) => { hand.style.transform = `rotate(${s * 36}deg)`; };
const restart = (el, name) => { el.classList.remove(name); void el.getBoundingClientRect(); el.classList.add(name); };
const watch = {
  sound: (...a) => sound.play(...a),
  hand(s) { hand.classList.remove('sweep', 'away'); spin(s); },
  time(s) { const t = Math.min(99.99, Math.max(0, s)).toFixed(2).padStart(5, ' ').replace('.', ''); digits.forEach((d, i) => { if (d.dataset.v !== t[i]) { d.dataset.v = t[i]; const on = SEG[t[i]] || ''; for (const p of d.children) p.classList.toggle('on', on.includes(p.dataset.s)); } }); },
  lid(open) { root.classList.toggle('open', open); },
  tick(n) { sound.play(n % 2 ? 'tick' : 'tock', 0.9); numbers.forEach((x, i) => x.classList.toggle('lit', i === (n - 1) % 10)); restart($('body'), n % 2 ? 'left' : 'right'); },
  shout(text) { say.textContent = text || TRICKS[round].say; root.classList.toggle('shout', !!text); root.classList.toggle('long', text.length > 5); if (text) restart(say, 'pop'); },
  ring(text) { sound.play('bell', 0.8); restart($('watch'), 'shake'); watch.shout(text); },
  orbit(deg) { orbit.style.transform = `rotate(${deg}deg)`; },
  dark(k) { $('dark').style.opacity = k; },
  glow() { sound.play('tick', 0.5, 0.8); restart($('glow'), 'pulse'); },
  letters(on) { useLetters = on; },
  sums(n) {
    locked = true; label('Wait');
    const ask = () => {
      const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7), right = a + b, others = [right - 1, right + 1, right + 2, right - 2, right + 10].sort(() => Math.random() - 0.5).slice(0, 2);
      watch.shout(`${a}+${b}`); quiz.hidden = false; quiz.replaceChildren(...[right, ...others].sort(() => Math.random() - 0.5).map((v) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.onclick = () => {
          if (state !== 'run') return;
          if (v !== right) { sound.play('slap'); restart(quiz, 'no'); return ask(); }
          sound.play('tap'); if (--n) ask(); else { quiz.hidden = true; locked = false; label('Stop'); watch.shout(''); }
        }; return b;
      }));
    };
    ask();
  },
};
function label(text) { $('label').textContent = text; push.setAttribute('aria-label', text === 'Wait' ? 'Stop, locked until the sums are done' : letter ? `Stop, press ${letter}` : text); root.classList.toggle('locked', text === 'Wait'); }
function words(big, small = '') { root.classList.remove('shout', 'long'); say.textContent = big; sub.textContent = small; restart(say, 'in'); }
function pin(s, now) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', 'M0-94V-73'); p.setAttribute('transform', `rotate(${s * 36})`); p.setAttribute('class', now ? 'now' : ''); $('pins').querySelector('.now')?.classList.remove('now'); $('pins').append(p); }

/* The rounds */
function ready() {
  state = 'ready'; clearTimeout(timer); const t = TRICKS[round];
  words(t.say); $('count').textContent = `${round + 1} of 10`; label('Start'); root.classList.toggle('small', !!t.small);
}
function start() {
  state = 'run'; const t = TRICKS[round]; sub.textContent = ''; label('Stop'); root.classList.add('running'); root.classList.toggle('anywhere', !!t.anywhere);
  watch.lid(false); hand.classList.add('away'); began = performance.now(); frame = t.run(watch); raf = requestAnimationFrame(loop);
}
function loop() {
  if (state !== 'run') return; const now = performance.now(), t = (now - began) / 1000; frame(t);
  if (useLetters && keys && now > letterAt) { letterAt = now + 1500; let l; do l = 'ADFHJKLMR'[Math.floor(Math.random() * 9)]; while (l === letter); letter = l; label(l); }
  if (t >= GIVE_UP) return stop(GIVE_UP); raf = requestAnimationFrame(loop);
}
function tidy() { // put everything a trick may have moved back in its place
  cancelAnimationFrame(raf); frame = null; locked = false; useLetters = false; letter = ''; letterAt = 0; quiz.hidden = true; watch.orbit(0); watch.dark(0); numbers.forEach((x) => x.classList.remove('lit')); root.classList.remove('running', 'anywhere', 'shout', 'long', 'locked');
}
function stop(s = (performance.now() - began) / 1000) {
  state = 'shown'; tidy(); const off = Math.abs(s - TEN), t = TRICKS[round]; stops.push(s);
  watch.time(s); watch.lid(true); sound.play('lid', 0.7); hand.classList.remove('away'); hand.classList.add('sweep'); spin(s); pin(s, true);
  if (s >= GIVE_UP) words('Twenty seconds.', 'I got bored and stopped myself.');
  else { words(off < 0.005 ? 'Exactly ten.' : `${off.toFixed(2)} ${s < TEN ? 'early' : 'late'}`, off < 0.3 ? t.close : s < TEN ? t.early : t.late); if (off < 0.3) sound.play('good', 0.7); else sound.play('low', 0.5); }
  label(round < 9 ? 'Next' : 'Finish');
}
function next() { round++; if (round > 9) return end(); ready(); }

/* The ending: how fast your inner clock runs. The honest round and rounds nobody stopped don't count. */
const NAMES = ['', 'my ticking', 'my hand', 'my counting', 'my bell', 'the runaway button', 'the sums', 'the dark', 'the truth', 'everything at once'];
export function verdict(all) {
  const own = all.map((s, i) => ({ s, i })).filter((x) => !TRICKS[x.i].honest && x.s < GIVE_UP); if (own.length < 3) return null;
  const mean = own.reduce((a, x) => a + x.s, 0) / own.length, worst = own.reduce((a, x) => (Math.abs(x.s - TEN) > Math.abs(a.s - TEN) ? x : a)), months = Math.round(80 * 12 * TEN / mean);
  return { mean, worst, years: Math.floor(months / 12), months: months % 12, honest: all[TRICKS.findIndex((t) => t.honest)] };
}
function end() {
  state = 'end'; root.classList.remove('small'); root.classList.add('end'); $('count').textContent = 'on average'; sound.play('gong', 0.7); const v = verdict(stops); label('Again');
  if (!v) { words('Were you even there?', 'I stopped myself most of the time.'); return; }
  // The best run so far, for the cartridge's sticker: the average miss in every round but the honest one
  const lied = stops.filter((s, i) => !TRICKS[i].honest), miss = lied.reduce((a, s) => a + Math.abs(s - TEN), 0) / lied.length;
  try { const old = localStorage.getItem('stop-at-ten.best'); if (old === null || miss < +old) localStorage.setItem('stop-at-ten.best', miss); } catch {}
  watch.time(v.mean); spin(v.mean); const off = (s) => `${Math.abs(s - TEN).toFixed(2)} ${s < TEN ? 'early' : 'late'}`, age = `${v.years} years${v.months ? ` and ${v.months} month${v.months > 1 ? 's' : ''}` : ''}`;
  words(Math.abs(v.mean - TEN) < 0.05 ? 'Your ten seconds is ten seconds.' : `Your ten seconds is ${v.mean.toFixed(2)}.`);
  const lines = [Math.abs(v.mean - TEN) < 0.05 ? 'Are you a clock?' : `On your 80th birthday, the clock in your head will say ${age}.`, v.worst.i ? `What got you most: ${NAMES[v.worst.i]}. ${off(v.worst.s)}.` : `You did worst when I left you alone. ${off(v.worst.s)}.`];
  if (v.honest !== undefined && v.honest < GIVE_UP) lines.push(Math.abs(v.honest - TEN) < 0.3 ? 'You trusted me the one time I told the truth.' : `The one time I told the truth, you were ${off(v.honest)}.`);
  sub.replaceChildren(...lines.map((l) => Object.assign(document.createElement('span'), { textContent: l })));
}
function again() { round = 0; stops = []; $('pins').replaceChildren(); root.classList.remove('end'); watch.time(10); hand.classList.add('sweep'); spin(0); ready(); }

/* Pressing: on the way down, so the time is the moment you decided */
function press() {
  const now = performance.now(); if (now - pressedAt < (state === 'shown' ? 450 : 120)) return; if (state === 'run' && now - began < 250) return; pressedAt = now;
  sound.wake(); if (state === 'run' && locked) { sound.play('squeak', 0.6); return; }
  restart(push, 'down'); sound.play('push', 0.8);
  if (state === 'run') stop((now - began) / 1000); else ({ title: ready, ready: start, shown: next, end: again })[state]();
}
push.addEventListener('pointerdown', (e) => { if (e.button) return; keys = false; e.preventDefault(); press(); });
push.addEventListener('click', (e) => { if (e.detail === 0) press(); }); // screen readers and switches
addEventListener('pointerdown', (e) => { if (state === 'run' && TRICKS[round].anywhere && !e.target.closest('button')) { keys = false; press(); } });
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toUpperCase();
  if (state === 'run' && !quiz.hidden && '123'.includes(k)) { keys = true; quiz.children[+k - 1].click(); return; }
  if (state === 'run' && letter && k.length === 1 && k !== ' ') { if (k === letter) press(); else sound.play('squeak', 0.6); return; }
  if (k !== ' ' && k !== 'ENTER') return; if (e.target.closest?.('button') && e.target !== push) return;
  e.preventDefault(); keys = true; if (state === 'run' && letter) { sound.play('squeak', 0.6); return; } press();
});
addEventListener('keyup', (e) => { if (e.key === ' ' && e.target === push) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'run') { tidy(); watch.time(0); hand.classList.remove('away'); ready(); sub.textContent = 'You left, so that one didn’t count.'; } });
const speaker = $('sound'), mark = () => { speaker.setAttribute('aria-pressed', !sound.muted); };
speaker.addEventListener('click', () => { sound.mute(!sound.muted); sound.wake(); mark(); }); mark();
watch.time(10);
