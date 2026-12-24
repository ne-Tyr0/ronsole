// The ten rounds. say: how the clock introduces it. run(w) is called when the round starts and returns a function
// that is called every frame with the real seconds. close, early and late: what it says afterwards.
// w is the stopwatch (see main.js). Every trick has to work with the sound off.
const between = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const wrong = () => pick([between(0.8, 0.87), between(1.15, 1.24)]); // how long the clock thinks a second is

const ticking = (w, pace) => { let n = 0; return (t) => { while (t >= pace * (n + 1)) w.tick(++n); }; };

// The hand gets to ten too soon or too late, and hesitates and slips on the way.
const lyingHand = (w, end) => {
  const a = between(0, 6), slipAt = between(4, 6.5); let slipped = false;
  return (t) => {
    let s = t * 10 / end + 0.42 * (Math.sin(t * 1.9 + a) - Math.sin(a));
    if (t > slipAt) { if (!slipped) { slipped = true; w.sound('slip', 0.7); } s -= 1.1 * Math.min(1, (t - slipAt) * 4) * Math.max(0, 1 - (t - slipAt) / 2.2); }
    w.hand(Math.max(0, s));
  };
};

const COUNTS = [
  { pace: 0.93, list: ['1', '2', '3', '4', '5', '7', '8', '9', '10', '11', '12', '13', '14'] },
  { pace: 0.98, list: ['1', '2', '3', '4', '4', '5', '6', '6½', '7', '8', '9', '9½', '9¾', '10', '11'] },
  { pace: 1.05, list: ['3', '1', '4', '1', '5', '9', '2', '6', '5', '3', '5', '8', '9'] },
  { pace: 1.1, list: ['1', '2', '3', '5', '8', '13', '21', '34', '55', '89', '144'] },
  { pace: 0.9, list: ['10', '9', '8', '7', '6', '5', '4', '3', '2', '1', '0', '0', '0'] },
];

const RINGS = ['Ten!', 'Now it’s ten!', 'For real this time!'];
const ringing = (w, times) => { let n = 0, quiet = Infinity; return (t) => {
  if (t >= times[n]) { w.ring(RINGS[n]); quiet = t + 1.3; n++; } else if (t >= quiet) { w.shout(''); quiet = Infinity; }
}; };

const running = (w, far, from = 0.9) => { const a = pick([-1, 1]), k = between(0.92, 1.1); return (t) => {
  const s = Math.max(0, t - from) * k; w.orbit(a * far * (0.7 * Math.sin(s * 0.65) + 0.3 * Math.sin(s * 1.5)));
}; };

export const TRICKS = [
  { say: 'This one is fair. I just hide the time.', run: () => () => {},
    close: 'Good. Now I have to try.', early: 'And that was the easy one.', late: 'And that was the easy one.' },
  { say: 'I’ll tick along, to help.', run: (w) => ticking(w, wrong()),
    close: 'You didn’t listen to me.', early: 'I never said those were seconds.', late: 'I never said those were seconds.' },
  { say: 'Just follow the red hand.', run: (w) => lyingHand(w, pick([between(8, 8.6), between(11.5, 12.3)])),
    close: 'Eyes shut, I take it.', early: 'My hand does what it likes.', late: 'My hand does what it likes.' },
  { say: 'I’ll count for you.', run: (w) => { const c = pick(COUNTS); let n = 0; return (t) => { while (n < c.list.length && t >= c.pace * (n + 1)) { w.shout(c.list[n]); w.sound('tap'); n++; } }; },
    close: 'So you can count without me.', early: 'Some numbers I like more than others.', late: 'Some numbers I like more than others.' },
  { say: 'I’ll ring when it’s ten.', run: (w) => ringing(w, [between(2.6, 3.4), between(5, 5.8), between(7.4, 8.3)]),
    close: 'You ignored a perfectly good bell.', early: 'I rang. I didn’t say I was right.', late: 'Waiting for one more ring?' },
  { say: 'Catch the button.', small: true, run: (w) => { w.letters(true); return running(w, 165); },
    close: 'Fine. You’re quick.', early: 'It just wanted some air.', late: 'It just wanted some air.' },
  { say: 'Three quick sums first.', run: (w) => { w.sums(3); return () => {}; },
    close: 'You can do two things at once. Annoying.', early: 'Right answers, wrong time.', late: 'Right answers, wrong time.' },
  { say: 'Lights out.', anywhere: true, run: (w) => { let next = 1, gap = 1; return (t) => { w.dark(Math.min(1, t / 1.4)); if (t >= next) { w.glow(); gap *= 1.1; next += gap; } }; },
    close: 'Can you see in the dark?', early: 'Time goes funny in the dark.', late: 'Time goes funny in the dark.' },
  { say: 'Fine. Here’s the real time. I promise.', honest: true, run: (w) => { w.lid(true); const tick = ticking(w, 1); return (t) => { w.time(t); w.hand(t); tick(t); }; },
    close: 'See? I can be nice.', early: 'It really was the real time.', late: 'It really was the real time.' },
  { say: 'Everything. All at once.', small: true, run: (w) => {
      w.lid(true); w.letters(true); const k = pick([0.84, 1.18]), blink = between(5.6, 7);
      const all = [ticking(w, wrong()), lyingHand(w, pick([8.3, 11.9])), ringing(w, [between(3.2, 4.4), between(7.6, 8.6)]), running(w, 110, 1.5), (t) => w.time(t * k + 0.7 * Math.sin(t * 1.3)), (t) => w.dark(t > blink && t < blink + 1.3 ? 1 : 0)];
      return (t) => { for (const f of all) f(t); };
    },
    close: 'How did you do that?', early: 'I enjoyed that.', late: 'I enjoyed that.' },
];
