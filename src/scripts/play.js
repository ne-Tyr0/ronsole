// Opening a game from the table: the others leave, the machine comes out and takes the cartridge, and its
// screen grows into the window. The game starts once it has: a game booting behind the show makes it stutter.
// The address changes to the game's own page, which is what a refresh or a shared link opens.
import { hold } from './field.js';
import { machine, plan } from './machine.js';

const home = document.querySelector('[data-home]');
const games = new Map([...home.querySelectorAll('.game[data-embed]')].map((game) => [game.dataset.slug, game]));
const blank = document.getElementById('stage');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const homeTitle = document.title;
const BACK = 1.7; // closing is the opening played backwards, this much faster
let show = null, launches = 0;

const move = (x, y) => `translate(${x}px, ${y}px)`;
const SOFT = 'cubic-bezier(0.16, 1, 0.3, 1)', IN = 'cubic-bezier(0.7, 0, 1, 0.5)', LEAVE = 'cubic-bezier(0.5, 0, 0.9, 0.4)', GROW = 'cubic-bezier(0.7, 0, 0.2, 1)';

// The steps below were timed for a fast show. This is how long they really take: the bite a third longer, and the fall
// into the screen more than twice as long. The game's files arrive in the meantime.
const DIVE = 790;
const slow = (at) => (at <= DIVE ? at * 1.35 : DIVE * 1.35 + (at - DIVE) * 2.3);

// What happens when, in milliseconds. `ease` on a step is how the next step is reached.
// The cartridge hardly moves. The machine comes up from below, crouches, lunges and bites it. Then we fall into the screen.
const bite = {
  time: 1080,
  run({ step, p, from, others }) {
    const far = Math.max(p.W, p.H) * 1.1;
    others.forEach(({ el, delay, dx, dy }) => step(el, [
      { at: 40 + delay, transform: 'none', ease: 'cubic-bezier(0.6, 0, 1, 0.6)' }, { at: 220 + delay, transform: `${move(dx * far, dy * far)} rotate(${dx * 50}deg)` },
    ]));
    step('header', [{ at: 40, transform: 'none', ease: LEAVE }, { at: 220, transform: 'translateY(-160px)' }]);
    step('cart', [
      { at: 0, translate: from.at, ease: 'ease-out' }, { at: 70, translate: from.at, ease: 'cubic-bezier(0.3, 0, 0.1, 1)' }, { at: 330, translate: '0px 0px' }, { at: 620, translate: '0px 0px', ease: 'ease-out' },
      { at: 675, translate: '0px -11px', ease: 'ease-in' }, { at: 750, translate: '0px 0px' },
    ]);
    step('cart', [{ at: 0, scale: from.scale, ease: 'ease-out' }, { at: 90, scale: from.scale * 1.06, ease: 'ease-in-out' }, { at: 330, scale: 1 }]);
    step('cart', [
      { at: 0, rotate: from.tilt, ease: 'ease-out' }, { at: 330, rotate: '0deg' }, { at: 450, rotate: '0deg' }, { at: 480, rotate: '-2.5deg' }, { at: 510, rotate: '2.5deg' }, { at: 540, rotate: '-2deg' }, { at: 570, rotate: '0deg' },
    ]);
    const gap = p.cw * 0.34;
    step('machine', [
      { at: 180, translate: `0px ${p.H - p.by + p.cw}px`, ease: SOFT }, { at: 440, translate: `0px ${gap}px`, ease: 'ease-in-out' }, { at: 535, translate: `0px ${gap + 20}px`, ease: IN }, { at: 620, translate: '0px 0px', ease: 'ease-out' },
      { at: 675, translate: '0px -11px', ease: 'ease-in' }, { at: 750, translate: '0px 0px' },
    ]);
    step('machine', [{ at: 440, scale: '1 1', ease: 'ease-in-out' }, { at: 535, scale: '1.04 0.92', ease: IN }, { at: 600, scale: '0.97 1.06', ease: 'ease-out' }, { at: 675, scale: '1 1' }]);
    step('cover', [{ at: 700, backgroundColor: p.color }, { at: 800, backgroundColor: p.color }, { at: 960, backgroundColor: p.bar }]);
    step('stage', [{ at: 699, clipPath: p.line, opacity: 0 }, { at: 700, clipPath: p.line, opacity: 1, ease: 'ease-out' }, { at: 780, clipPath: p.round }, { at: 790, clipPath: p.round, ease: GROW }, { at: 1080, clipPath: p.square }]);
    // The camera: the machine grows around its screen exactly as fast as the screen does
    const dive = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16, e = t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
      const k = (1 / p.s) ** e, x = p.sx * (1 - e), y = p.sy * (1 - e);
      return { at: 790 + t * 290, x, y, k };
    });
    step('stage', [{ at: 0, transform: p.small }, ...dive.map(({ at, x, y, k }) => ({ at, transform: `${move(x, y)} scale(${p.s * k})` }))]);
    step('rig', dive.map(({ at, x, y, k }) => ({ at, transform: `${move(x - p.sx * k, y - p.sy * k)} scale(${k})` })));
  },
};

// When a game can be seen: its code has run and it has drawn something. Its own "load" comes later, since that
// also waits for every last file, and one slow font server can hold it up for seconds.
const ready = (frame) => new Promise((done) => {
  let loaded = 0;
  frame.addEventListener('load', () => { loaded = performance.now(); });
  requestAnimationFrame(function look() {
    if (!frame.isConnected) return; // closed again before it was ready
    const inside = frame.contentWindow?.performance;
    const ran = inside?.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd > 0;
    if ((ran && inside.getEntriesByName('first-contentful-paint').length) || (loaded && performance.now() - loaded > 1500)) done();
    else requestAnimationFrame(look);
  });
});

function open(game, { push = true, instant = false } = {}) {
  if (push) history.pushState({}, '', game.href);
  launches += 1;
  hold(true);
  const y = scrollY;
  document.documentElement.style.overflow = 'hidden'; // before measuring: it can take the scrollbar away

  const p = plan(innerWidth, innerHeight);
  p.color = game.style.getPropertyValue('--c');
  p.bar = game.style.getPropertyValue('--bar');
  p.small = `${move(p.sx, p.sy)} scale(${p.s})`;
  p.full = `${move(0, 0)} scale(1)`;
  p.line = `inset(49.4% 0% 49.4% 0% round ${12 / p.s}px)`;
  p.round = `inset(0% 0% 0% 0% round ${12 / p.s}px)`;
  p.square = 'inset(0% 0% 0% 0% round 0px)';

  const layer = document.createElement('div');
  layer.className = 'show';
  layer.style.cssText = `--c:${p.color};--bar:${p.bar}`;
  const rig = document.createElement('div');
  rig.className = 'rig';
  const { back, front } = machine(p, p.color);
  const real = game.querySelector('.cart');
  const cart = real.cloneNode(true);
  cart.classList.add('awake');
  cart.querySelector('video')?.remove();
  cart.style.cssText = `left:${p.cx}px;top:${p.cy}px;width:${p.cw}px`;
  rig.append(back, cart, front);
  layer.append(rig, blank.content.cloneNode(true));
  const stage = layer.querySelector('.stage');
  const cover = layer.querySelector('.cover');
  const header = home.querySelector('.top');

  // Where the cartridge is now, seen from where it will end up
  const was = real.getBoundingClientRect(), css = getComputedStyle(real);
  const mid = [was.x + was.width / 2, was.y + was.height / 2];
  const dx = mid[0] - (p.cx + p.cw / 2), dy = mid[1] - (p.cy + p.cw * 0.625);
  const from = {
    at: `${dx}px ${dy}px`,
    scale: (real.offsetWidth / p.cw) * (css.scale === 'none' ? 1 : parseFloat(css.scale)),
    tilt: css.rotate === 'none' ? '0deg' : css.rotate,
    lean: `${Math.max(-9, Math.min(9, -dx / 40))}deg`,
  };
  // The nearest leave first. The ones off screen just wait there.
  const others = [...games.values(), ...home.querySelectorAll('.game:not([data-embed])')].filter((other) => other !== game).map((other) => {
    const box = other.getBoundingClientRect();
    const ox = box.x + box.width / 2 - mid[0], oy = box.y + box.height / 2 - mid[1], far = Math.hypot(ox, oy) || 1;
    return { el: other.parentElement, far, dx: ox / far, dy: oy / far, seen: box.bottom > 0 && box.top < innerHeight };
  }).filter((other) => other.seen).sort((a, b) => a.far - b.far).map((other, i, all) => ({ ...other, delay: all.length > 1 ? (i / (all.length - 1)) * 90 : 0 }));

  document.body.append(layer);
  game.style.visibility = 'hidden';
  home.inert = true;
  document.title = `${game.dataset.title} · ${homeTitle}`;

  const rate = launches > 1 ? 1.25 : 1; // the second time on, get on with it
  const quick = calm.matches;
  const when = quick ? (at) => at : slow;
  const T = when(quick ? 150 : bite.time);
  const parts = { cart: [cart], machine: [back, front], stage: [stage], rig: [rig], cover: [cover], header: [header], shade: cart.querySelectorAll('.shade') };
  const anims = [];
  // Every animation lasts as long as the whole show, so the lot can be skipped or played backwards as one
  const step = (who, steps) => {
    const frames = steps.map(({ at, ease, ...props }) => ({ offset: when(at) / T, easing: ease ?? 'linear', ...props }));
    if (frames[0].offset > 0) frames.unshift({ ...frames[0], offset: 0, easing: 'linear' });
    if (frames.at(-1).offset < 1) frames.push({ ...frames.at(-1), offset: 1 });
    for (const el of parts[who] ?? [who]) anims.push(el.animate(frames, { duration: T, fill: 'both' }));
  };
  if (quick) step('stage', [{ at: 0, opacity: 0 }, { at: 150, opacity: 1 }]);
  else { step('shade', [{ at: 0, opacity: 1 }, { at: 110, opacity: 0 }]); bite.run({ step, p, from, others }); }
  if (quick) rig.hidden = true;
  anims.forEach((a) => a.updatePlaybackRate(rate));
  const clock = anims[0];

  const me = show = { game, layer, anims, clock, y, phase: 'opening', size: [innerWidth, innerHeight], header };

  clock.finished.then(() => {
    if (show !== me || me.phase !== 'opening') return;
    me.phase = 'open';
    layer.classList.add('open');
    home.classList.add('away');
    // The first sound on a page has to wake the computer's audio, which froze games for a third of a second on the
    // first tap. Asking for the list of devices wakes it in the background. It needs no permission.
    // Not during the show: that costs it a few frames.
    navigator.mediaDevices?.enumerateDevices?.().catch(() => {});
    const frame = document.createElement('iframe');
    frame.src = game.dataset.embed;
    frame.title = game.dataset.title;
    frame.allow = 'fullscreen; autoplay; clipboard-write';
    const late = setTimeout(() => {
      if (show === me) cover.insertAdjacentHTML('beforeend', `<a href="${game.href}">Taking a while. Open it on its own page</a>`);
    }, 7000);
    ready(frame).then(() => {
      clearTimeout(late);
      if (show !== me || me.phase !== 'open') return;
      cover.classList.add('gone');
      frame.focus(); // the keys belong to the game
    });
    cover.before(frame);
  }).catch(() => {});
  if (instant) anims.forEach((a) => a.finish());
}

function close({ push = false, instant = false } = {}) {
  const me = show;
  if (!me || me.phase === 'closing') return;
  if (push) history.pushState({}, '', home.dataset.home);
  me.phase = 'closing';
  home.classList.remove('away');
  me.layer.classList.remove('open');
  scrollTo(0, me.y);
  const done = () => {
    if (show !== me) return;
    show = null;
    hold(false);
    me.anims.forEach((a) => a.cancel());
    me.layer.remove();
    me.game.style.visibility = '';
    home.inert = false;
    document.documentElement.style.overflow = '';
    document.title = homeTitle;
    scrollTo(0, me.y);
    me.game.focus({ preventScroll: true });
  };
  // Backwards only makes sense in a window of the same size
  if (instant) return done();
  if (me.size[0] !== innerWidth || me.size[1] !== innerHeight) {
    me.anims.forEach((a) => a.finish());
    me.layer.animate({ opacity: [1, 0] }, 160).finished.then(done);
    return;
  }
  // Cover the game and stop it first, for the same reason it starts last
  const frame = me.layer.querySelector('iframe');
  me.layer.querySelector('.cover').classList.remove('gone');
  setTimeout(() => {
    if (show !== me) return;
    frame?.remove();
    // Taking a big game down can cost a frame or two. Let that pass before anything moves.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (show !== me) return;
      me.anims.forEach((a) => { a.updatePlaybackRate(-BACK); a.play(); });
      me.clock.finished.then(done).catch(() => {});
    }));
  }, frame ? 100 : 0);
}

const plain = (e) => !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
home.addEventListener('click', (e) => {
  const game = e.target.closest('.game[data-embed]');
  if (!game || !plain(e)) return;
  e.preventDefault();
  if (!show) open(game);
});
addEventListener('click', (e) => {
  if (!show || !plain(e) || !e.target.closest?.('.show .home-button')) return;
  e.preventDefault();
  close({ push: true });
});

// A tap or a key skips to the game
const skip = (e) => {
  if (show?.phase !== 'opening' || e.repeat || e.target.closest?.('.home-button')) return;
  show.anims.forEach((a) => a.finish());
};
addEventListener('pointerdown', skip);
addEventListener('keydown', skip);
for (const type of ['wheel', 'touchmove']) addEventListener(type, (e) => show && e.cancelable && e.preventDefault(), { passive: false });

// Start fetching the game as soon as someone looks interested: its page and every file the page names, so it is
// all there by the time the machine has the cartridge.
const warm = new Set();
const fetchAll = async (url) => {
  const text = await (await fetch(url)).text();
  const page = new DOMParser().parseFromString(text, 'text/html');
  const from = new URL(page.querySelector('base')?.getAttribute('href') ?? '', new URL(url, location));
  for (const el of page.querySelectorAll('script[src], link[rel="stylesheet"], link[rel="modulepreload"], link[rel="preload"]')) {
    const file = new URL(el.getAttribute('src') ?? el.getAttribute('href'), from);
    if (file.origin === location.origin) fetch(file).then((r) => r.blob()).catch(() => {});
  }
};
for (const game of games.values()) {
  const fetchIt = () => {
    if (warm.has(game) || navigator.connection?.saveData) return;
    warm.add(game);
    fetchAll(game.dataset.embed).catch(() => warm.delete(game));
  };
  for (const type of ['pointerenter', 'pointerdown', 'focus']) game.addEventListener(type, fetchIt);
}

// Back and forward: whatever the address says is what should be showing
function sync(e) {
  const slug = location.pathname.match(/\/play\/([^/]+)\/?$/)?.[1];
  const game = games.get(slug);
  if (!game) return close({ instant: e.hasUAVisualTransition });
  if (show?.game === game && show.phase !== 'closing') return;
  if (show) { show.phase = 'open'; close({ instant: true }); }
  open(game, { push: false, instant: true });
}
addEventListener('popstate', sync);
addEventListener('pageshow', (e) => e.persisted && sync(e));
