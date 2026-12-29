/* Screens: home (Team Cards), match, result, practice. One canvas behind all of them. */
{
const G = window.G, A = G.Arc, g = G.Play, D = G.Drill, LOOK = A.LOOKS.colour, M = g.meta, { ROLE, JOB, JOBTIP, SKILLS, BALLS, LAST } = M, R4 = ['H', 'B', 'S', 'L'], fmt = G.fmt, now = () => performance.now() / 1000;
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], money = v => '$' + fmt(Math.floor(v)), esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

/* ---- icons: one filled set ---- */
const svg = (d, c = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${c}">${d}</svg>`;
const ICON = {
  team: svg('<path d="M8.300 3 3 5.700l1.900 5.200 2.300-.8V21h9.600V10.100l2.300.8L21 5.700 15.700 3c-.6 1.500-1.800 2.300-3.700 2.300S8.900 4.500 8.300 3z"/>'),
  clubs: svg('<path d="M7 3h10v2.500h3.700c0 4-1.500 6.500-4.600 7a5.400 5.400 0 0 1-2.800 2.300V18h3.200v3H7.500v-3h3.200v-3.200a5.400 5.400 0 0 1-2.800-2.300c-3.100-.5-4.600-3-4.600-7H7z"/>'),
  balls: svg('<circle cx="12" cy="12" r="9.500"/><path d="M12 2.500c-1.500 4-1.200 7 0 9.500m0 0c3 .6 6.500.2 9-1.900M12 12c-2.600 1.600-4.700 4.200-5.300 7.700M4.300 6.300c1 3 2.900 5 5.300 6.300M13.600 12c1.900 2 2.500 5 1.900 8.700" fill="none" stroke="var(--cut)" stroke-width="1.700" stroke-linecap="round"/>'),
  practice: svg('<path d="M2.500 3.500h8v4h-8zm0 5.500h4v4h-4zm5.500 0h3.500v4H8zM2.500 14.500h8v4h-8z"/><circle cx="17.500" cy="10" r="4"/>'),
  lock: svg('<path d="M7 10V7.500a5 5 0 0 1 10 0V10h1.500v11h-13V10zm2.700 0h4.600V7.500a2.300 2.300 0 0 0-4.600 0z"/>'),
  star: svg('<path d="m12 2.300 3 6.300 6.900.9-5 4.800 1.200 6.900L12 17.900l-6.100 3.300 1.200-6.900-5-4.800 6.900-.9z"/>'),
  close: svg('<path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  pause: svg('<path d="M6 4.500h4.300v15H6zm7.700 0H18v15h-4.300z"/>'), gear: svg('<path d="M4 6.500h9M17.500 6.500H20M4 17.500h2.500M11 17.500h9M4 12h3M11.500 12H20" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><circle cx="15.300" cy="6.500" r="2.500"/><circle cx="9" cy="12" r="2.500"/><circle cx="8.700" cy="17.500" r="2.500"/>')
};
const shirt = kit => `<svg class="shirt" viewBox="0 0 34 32" aria-hidden="true"><path d="M11 3 3 7l2.600 7.500 3.400-1.200V29h16V13.300l3.400 1.200L31 7l-8-4c-1 2.200-3 3.300-6 3.300S12 5.200 11 3z" fill="${kit[0]}" stroke="#1e131f" stroke-width="2.400" stroke-linejoin="round"/><path d="M9 21h16v4H9z" fill="${kit[1]}"/></svg>`;
/* a hand doing the gesture */
const hand = k => `<span class="hand ${k}" aria-hidden="true"><i></i></span>`;
const stars = (bits, cls = '') => `<span class="stars ${cls}" role="img" aria-label="${M.bits(bits)} of 3 stars">${[1, 2, 4].map(b => `<i class="${bits & b ? 'on' : ''}">${ICON.star}</i>`).join('')}</span>`;
/* the menus take their colours from the place you play next */
const dress = () => { const v = G.Scene.V[g.club.at] || G.Scene.V.court, [a, b] = (tab === 'practice' ? G.Scene.V.yard : v).ui; frame.style.setProperty('--ground', a); frame.style.setProperty('--bar', b); };
const sfx = (n, o) => G.sfx(n, o), air = () => { const p = screen === 'home' && tab === 'practice'; G.tune(screen === 'match' ? 'match' : 'home'); G.bed((G.Scene.V[p ? 'yard' : g.club.at] || {}).amb); };
const goals = c => ['Win', 'Lose 2 points or fewer', c.goal[2]];

const frame = $('#frame'), cv = $('#game'), ctx = cv.getContext('2d');
let DPR = 1;
/* the whole game is laid out for a phone or a laptop and enlarged from there, so a tablet or a big window gets the same picture, bigger. the way home keeps its own size, so the room for it (--home, --under) is worked out in real pixels */
function scale() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return; const z = Math.min(3, w > h ? (w < 640 ? w / 640 : Math.max(1, Math.min(w / 1280, h / 760))) : w < 320 ? w / 320 : Math.max(1, Math.min(w / 540, h / 900)));
  DPR = Math.min(2, devicePixelRatio || 1) * z; frame.style.zoom = z; frame.style.setProperty('--home', (w < 700 || h < 560 ? 122 : 156) / z + 'px'); frame.style.setProperty('--under', (w < 700 || h < 560 ? 50 : 60) / z + 'px');
}
scale();
let screen = '', tab = 'team', W = 0, H = 0, res = DPR, quality = 1, before = 0, settled = false, narrow = true, paused = false, view = { floor: .66, unit: 60, lx: 1.9, vw: 6 }, homeKey = '', shown = 0, res0 = null;

/* ---- things that move on the page ---- */
const zoom = () => frame.getBoundingClientRect().width / frame.offsetWidth || 1, at = el => { const f = frame.getBoundingClientRect(), r = el.getBoundingClientRect(), z = zoom(); return [(r.left + r.width / 2 - f.left) / z, (r.top + r.height / 2 - f.top) / z]; };
function rise(el, txt) { if (!el || !el.isConnected) return; const [x, y] = at(el), e = document.createElement('span'); e.className = 'rise'; e.textContent = txt; frame.append(e); const w = e.offsetWidth / 2 + 6; e.style.left = Math.min(frame.clientWidth - w, Math.max(w, x)) + 'px'; e.style.top = y + 'px'; e.animate(G.calm ? [{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }] : [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,-130%) scale(1.08)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-160%)', offset: .65 }, { opacity: 0, transform: 'translate(-50%,-210%)' }], { duration: 850, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => e.remove(); }
function fly(from) { const m = $('#coins'); if (!m || G.calm || !from) return; const [x0, y0] = at(from), [x1, y1] = at(m); for (let i = 0; i < 7; i++) { const e = document.createElement('i'), a = i * .9; e.className = 'coin'; frame.append(e); e.animate([{ transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x0 + Math.cos(a) * 44}px,${y0 + Math.sin(a) * 30}px)`, opacity: 1, offset: .3, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: `translate(${x1}px,${y1}px) scale(.7)`, opacity: 1 }], { duration: 520 + i * 45, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }).onfinish = () => e.remove(); } }
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, 4200); }

/* ---- home ---- */
const buy = (act, verb, cost, cls = '') => { const c = g.s.coins, ok = c >= cost; return `<button class="buy ${cls} ${ok ? 'ok' : ''}" data-act="${act}" aria-disabled="${!ok}" style="--p:${ok ? 1 : (c / cost).toFixed(3)}"><span class="v">${verb}</span><span class="c">${money(cost)}</span></button>`; };
const skillTag = r => { const k = g.s.skill[r]; return k ? `<span class="skill">${SKILLS[k[0]].n}${k[1] > 1 ? ' ' + ['', 'II', 'III'][k[1] - 1] : ''}</span>` : ''; };
const PANEL = {
  team: () => `<ul class="cards">${R4.map(r => { const s = A.star(g.s.sign[r]), n = g.nextSign(r); return `<li class="card r${r}"><button class="art" data-act="who:${r}" aria-label="About ${s.name}"><span class="num">${A.STARS.indexOf(s) + 1}</span><canvas class="fig" data-fig="${r}" aria-hidden="true"></canvas>${skillTag(r)}</button><div class="plate"><b>${s.name}</b><i>Lv ${g.s.lv[r]}</i><span>${JOB[r]} <strong>${fmt(g.pw(r))}</strong></span></div><div class="acts">${buy('train:' + r, 'Train', g.trainCost(r))}${n ? `<button class="buy scout ${g.s.coins >= n.cost ? 'ok' : ''}" data-act="who:${r}" aria-label="Scout ${n.star.name}, ${money(n.cost)}" style="--p:${Math.min(1, g.s.coins / n.cost).toFixed(3)}"><canvas class="head" data-head="${n.id}" aria-hidden="true"></canvas><span class="c">${money(n.cost)}</span></button>` : ''}</div></li>`; }).join('')}</ul>`,
  clubs: () => `<ol class="rows">${Array.from({ length: Math.max(LAST, g.s.top + 2) }, (_, n) => { const c = M.club(n), open = n <= g.s.top; return `<li class="${n === g.s.at ? 'at' : ''} ${open ? '' : 'shut'}"><span class="pic"><canvas data-place="${c.at}" aria-hidden="true"></canvas>${shirt(c.kit)}</span><div><b>${c.n}</b>${c.boss ? '<em>Boss</em>' : ''}<span>${open ? c.q : `Beat ${M.club(n - 1).n} first`}</span></div>${open ? `<div class="go">${stars(g.s.stars[n] || 0)}<button data-act="pick:${n}">${n === g.s.at ? 'Next up' : 'Choose'}</button></div>` : `<span class="lk">${ICON.lock}</span>`}</li>`; }).join('')}</ol>`,
  balls: () => { const T = g.total(); return `<ul class="balls">${BALLS.map(([id, need, line]) => { const b = G.ballById(id), own = T >= need, on = g.s.ball === id; return `<li class="${own ? '' : 'shut'}"><canvas class="ballcv" data-ball="${own ? id : '?'}" aria-hidden="true"></canvas><b>${b.name}</b><span>${line}</span>${own ? `<button class="${on ? 'on' : ''}" data-act="ball:${id}" ${on ? 'aria-pressed="true"' : ''}>${on ? 'In play' : 'Use'}</button>` : `<p>${ICON.star}${need} stars</p>`}</li>`; }).join('')}</ul>`; },
  practice: () => { const w = g.s.drill === 'wall', a = A.star(g.s.sign.H).name, b = A.star(g.s.sign.L).name; return `<div class="drill"><div><b>${w ? `${a} against the wall` : `${a} and ${b}, pepper`}</b><span><strong id="run">0</strong> in a row, best <strong id="runbest">${g.s.drillBest}</strong></span><span>Earns ${money2(g.rate() * 60)} a minute. Beating ${M.club(g.s.top).n} pays ${money(M.prize(g.s.top))}.</span></div><div class="seg" role="group" aria-label="Drill"><button data-act="drill:wall" aria-pressed="${w}">Wall</button><button data-act="drill:pepper" aria-pressed="${!w}">Pepper</button></div></div>`; }
};
const money2 = v => '$' + (v < 10 ? v.toFixed(1) : fmt(v));
const odds = () => { const q = g.power() / g.opp(); return q > 1.25 ? ['Weaker team', 'up'] : q > .85 ? ['Even match', ''] : q > .65 ? ['Stronger team', 'down'] : ['Much stronger', 'down']; };
const cost0 = () => Math.min(...R4.map(r => g.trainCost(r)));
function home(force) {
  const s = g.s, c = g.club, key = [tab, s.at, s.top, s.ball, s.drill, Math.floor(s.coins), JSON.stringify([s.sign, s.lv, s.skill, s.stars])].join(); if (key === homeKey && !force) return; const full = !homeKey || homeKey.split(',')[0] !== tab || force; homeKey = key;
  if (full || tab !== 'practice') { const P = $('#panel'), y = P.scrollTop; P.className = 'p-' + tab; P.innerHTML = PANEL[tab](); P.scrollTop = full ? 0 : y; if (full && tab === 'clubs') { const a = $('.at', P); if (a) P.scrollTop = a.offsetTop - 90; } }
  const [o, oc] = odds(); $('#next').innerHTML = `${shirt(c.kit)}<div><b>${c.n}</b><span class="trick">${c.q}</span><span class="meta">${stars(s.stars[s.at] || 0)}<em class="${oc}">${o}</em></span></div><button class="play" data-act="play">Play</button>`;
  $$('#tabs button').forEach(b => b.setAttribute('aria-current', String(b.dataset.tab === tab))); const dot = { team: s.coins >= cost0(), balls: BALLS.some(b => g.total() >= b[1] && !(s.seenBalls || ['worn']).includes(b[0])) }; $$('#tabs [data-dot]').forEach(e => { e.hidden = !dot[e.dataset.dot] || tab === e.dataset.dot; }); $('#total').textContent = g.total(); dress(); stills();
}
const tick = () => { const c = g.s.coins; if (Math.abs(shown - c) > .5) shown += (c - shown) * .2; else shown = c; const e = $('#coins'), t = money(shown + .001); if (e.textContent !== t) e.textContent = t; };

/* ---- art inside the page ---- */
const fit = c => { const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return null; const a = Math.round(w * DPR), b = Math.round(h * DPR); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } const q = c.getContext('2d'); q.setTransform(DPR, 0, 0, DPR, 0, 0); q.clearRect(0, 0, w, h); return [q, w, h]; };
const ACT = { H: 'bow2', S: 'set', L: 'passLoad', B: 'blockUp' }, HANG = { pony: [[-.85, .45]], band: [[-1, .1], [-1, -.1]], long: [[-.9, .5], [-.95, .1], [-.7, -.35]] }, hop = {};
function figure(el, tm) {
  const f = fit(el); if (!f) return; const [c, w, h] = f, id = el.dataset.fig, star = id.length === 1 ? A.star(g.s.sign[id]) : A.star(id), r = star.role, q = tm - (hop[r] || -9), up = q >= 0 && q < .5 && !G.calm ? Math.sin(q / .5 * Math.PI) : 0, wob = G.calm ? 0 : Math.sin(tm * 2.6 + r.charCodeAt(0)), p = (up ? A.P.cheer : A.P[ACT[r]]).slice(); p[2] += wob * .015;
  const S = h / 1.22 * Math.min(1.06, star.h), ox = w * .5, oy = h * 1.02 - up * h * .1, j = A.solve(p), hx = ox + j.head[0] * S, hy = oy - j.head[1] * S, R = .15 * S, tails = HANG[star.hair] && HANG[star.hair].map(([a, b], i) => [0, 1, 2, 3, 4].map(n => [hx + a * R - n * R * .42, hy - b * R + n * R * .12 + Math.sin(tm * 3 - n * .8 + i) * n * R * .04])); A.paint(c, p, ox, oy, S, 1, star, { look: LOOK, num: A.STARS.indexOf(star) + 1, mood: up ? 'happy' : 'HB'.includes(r) ? 'fierce' : null, tails }); { const l = c.createLinearGradient(0, 0, w * .9, h); l.addColorStop(0, 'rgba(255,226,160,.42)'); l.addColorStop(.45, 'rgba(255,200,140,.06)'); l.addColorStop(1, 'rgba(50,16,60,.34)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = l; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
}
let painting = 0; const paintPlaces = () => { const el = $$('[data-place]').find(e => !e._s); if (!el) { painting = 0; return; } painting = 1; const id = el.dataset.place, pic = G.Scene.thumb(id); $$(`[data-place="${id}"]`).forEach(e => { if (e._s) return; const w = e.clientWidth * DPR, h = e.clientHeight * DPR; e._s = 1; if (!w) return; e.width = w; e.height = h; const k = Math.max(w / 260, h / 260); e.getContext('2d').drawImage(pic, (w - 260 * k) / 2, h - 260 * k, 260 * k, 260 * k); }); setTimeout(paintPlaces, 30); };
function stills() {
  if (!painting) paintPlaces();
  $$('[data-head]').forEach(el => { const s = A.star(el.dataset.head), k = s.id + el.clientWidth; if (el._s === k) return; const f = fit(el); if (!f) return; f[0].save(); A.portrait(s, LOOK)(...f); f[0].restore(); el._s = k; });
  $$('[data-ball]').forEach(el => { const id = el.dataset.ball, k = id + el.clientWidth; if (el._s === k) return; const f = fit(el); if (!f) return; const [c, w, h] = f, r = Math.min(w, h) * (id === 'hole' ? .26 : id === 'sun' || id === 'galaxy' ? .36 : .42); if (id !== '?') G.drawBall(c, id, w / 2, h / 2, r, -.3, 1); else { c.fillStyle = 'rgba(30,19,31,.4)'; c.beginPath(); c.arc(w / 2, h / 2, Math.min(w, h) * .4, 0, 7); c.fill(); } el._s = k; });
}

/* ---- sheets: one player, pause, settings, result ---- */
const GUIDE = [['tap', 'Tap', 'Smash, serve or block. Best when the net is open.', 'Space'], ['up', 'Swipe up', 'Tip it over their hands when they stand far back.', 'Up arrow'], ['side', 'Swipe across', 'Go long when they stand close.', 'Right arrow'], ['down', 'Swipe down', 'Save a tip. Their ring is dotted.', 'Down arrow']];
const guide = () => `<ul class="guide">${GUIDE.map(([k, a, b, key]) => `<li>${hand(k)}<div><b>${a}</b><span>${b}</span></div><kbd>${key}</kbd></li>`).join('')}</ul>`;
let back = null; function sheet(html, cls = '', label = '') { const e = $('#sheet'); back = back || document.activeElement; e.innerHTML = `<div class="box ${cls}" role="dialog" aria-modal="true" aria-label="${label}" tabindex="-1">${html}</div>`; e.hidden = false; stills(); $('.box', e).focus({ preventScroll: true }); }
function shut() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; }
const X = `<button class="x" data-act="shut" aria-label="Close">${ICON.close}</button>`;
function who(r) {
  const s = A.star(g.s.sign[r]), n = g.nextSign(r), k = g.s.skill[r];
  sheet(`<header><h2>${s.name}</h2>${X}</header><p class="joke">${s.line}</p><dl><dt>${JOB[r]} ${fmt(g.pw(r))}</dt><dd>${JOBTIP[r]}.</dd>${k ? `<dt>${SKILLS[k[0]].n}${k[1] > 1 ? ' ' + ['II', 'III'][k[1] - 2] : ''}</dt><dd>${SKILLS[k[0]].t(k[1] - 1)}.</dd>` : `<dt>No skill yet</dt><dd>Win stars and pick one after the match.</dd>`}</dl>${n ? `<div class="offer r${r}"><div class="art"><canvas class="fig" data-fig="${n.id}" aria-hidden="true"></canvas></div><div><b>${n.star.name} can join</b><p>${n.star.line}</p><p><strong>${JOB[r]} ${fmt(g.pw(r))} to ${fmt(n.pw)}</strong>. Keeps level and skill.</p>${buy('sign:' + r, 'Sign', n.cost)}</div></div>` : `<p class="joke">Nobody better is out there.</p>`}`, 'who', s.name);
}
const sound = () => [['sound', 'Sound', G.snd.on], ['music', 'Music', G.snd.music]].map(([a, t, v]) => `<button class="line" data-act="${a}" aria-pressed="${!!v}">${t} <b>${v ? 'On' : 'Off'}</b></button>`).join('') + (G.snd.songName ? `<button class="line" data-act="song">Song <b>${G.snd.songName()}</b></button>` : '');
const flip = (b, v) => { b.setAttribute('aria-pressed', String(!!v)); $('b', b).textContent = v ? 'On' : 'Off'; };
function settings() { sheet(`<header><h2>How to play</h2>${X}</header><p class="joke">Look for the empty floor, then hit it there as the ring closes.</p>${guide()}${sound()}<button class="line" data-act="wipe">Start over <b>Erase everything</b></button>`, '', 'How to play'); }
function pause(on = true) { if (screen !== 'match' || g.mode !== 'match') return; paused = on; G.muffle(on); if (on) sheet(`<header><h2>Paused</h2></header>${guide()}${sound()}<div class="two"><button class="main" data-act="resume">Resume</button><button data-act="leave">Leave match</button></div>`, '', 'Paused'); else shut(); }
const COACH = { roofed: 'You got roofed. When their hands go up, swipe up or across.', floor: 'They were standing there. Aim for the empty half of the floor.', out: 'The wind took it out. Go long only when it blows toward you.', fooled: 'You jumped at tips. A dotted ring means swipe down.', idle: 'Some chances went by. Tap when the ring closes.', early: 'You were early. Let the ring touch the ball.', copy: 'They had seen that shot. Change it every time.', soft: 'Their hits got through. Better blocks and saves would help.', serve: 'Their serve got you. Tap the red ring as the server hits the ball.' };
const card = (p, i) => {
  if (p.kind === 'skill') { const k = SKILLS[p.id], s = A.star(g.s.sign[p.r]); return `<button class="pick r${p.r}" data-act="take:${i}"><canvas class="head" data-head="${s.id}" aria-hidden="true"></canvas><b>${k.n}${p.k ? ' ' + ['II', 'III'][p.k - 1] : ''}</b><span>${k.t(p.k)}</span><em>${p.swap ? `Replaces ${SKILLS[p.swap].n}` : `For ${s.name}`}</em></button>`; }
  if (p.kind === 'train') { const s = A.star(g.s.sign[p.r]); return `<button class="pick r${p.r}" data-act="take:${i}"><canvas class="head" data-head="${s.id}" aria-hidden="true"></canvas><b>+${p.k} levels</b><span>${JOB[p.r]} ${fmt(g.pw(p.r))} to ${fmt(g.pw(p.r, g.s.lv[p.r] + p.k))}</span><em>For ${s.name}</em></button>`; }
  return `<button class="pick cash" data-act="take:${i}"><span class="pile" aria-hidden="true"><i></i><i></i><i></i></span><b>${money(p.v)}</b><span>Spend it on anyone</span><em>For the club</em></button>`;
};
function result(r) {
  res0 = r; const c = M.club(r.n), G3 = goals(c), next = r.won && r.n + 1 <= g.s.top; if (!r.did[2]) G3[2] += ` (${r.goal} of ${c.goal[1]})`;
  const head = `<h2>${r.won ? 'Set won' : 'Set lost'} <span>${r.score[0]}<i></i>${r.score[1]}</span></h2>`, st = `<ul class="earn">${G3.map((t, i) => `<li class="${(r.had | r.did.reduce((a, d, k) => a | (d ? 1 << k : 0), 0)) & 1 << i ? 'on' : ''} ${r.did[i] && !(r.had & 1 << i) ? 'new' : ''}" style="--i:${i}">${ICON.star}<span>${t}</span></li>`).join('')}</ul>`;
  sheet(`${head}${r.won ? st : `<p class="coach">${COACH[r.why] || 'So close. One more try.'}${r.weak ? ' They are also stronger than you, so train someone first.' : ''}</p>`}<p class="paid"><b id="paid">${money(r.pay)}</b> earned</p>${r.picks ? `<h3>Pick one</h3><div class="picks">${r.picks.map(card).join('')}</div>` : `<div class="two">${r.won ? `<button class="main" data-act="${next ? 'nextclub' : 'again'}">${next ? 'Next club' : 'Play again'}</button>` : '<button class="main" data-act="again">Try again</button>'}<button data-act="team">Team</button></div>`}`, 'result ' + (r.won ? 'won' : 'lost'), r.won ? 'Set won' : 'Set lost');
  if (r.won) r.did.forEach((d, i) => { if (d && !(r.had & 1 << i)) sfx('star-' + (i + 1), { delay: .4 + i * .26 }); }); if (r.opened) sfx('unlock', { delay: 1.3, g: .8 }); sfx('coin', { delay: .15, g: .7 });
}

/* ---- moving between screens ---- */
function go(to, n) {
  screen = to; document.body.dataset.screen = to; paused = false; G.muffle(false); $('#lesson').hidden = true; if (to === 'match') { shut(); g.begin(n == null ? g.s.at : n); score(); } else { homeKey = ''; if (g.mode !== 'lobby' || g.n0 !== g.s.at) g.lobby(g.s.at); if (tab === 'practice') drill(); home(true); }
  air();
}
const drill = () => { if (D.mode !== g.s.drill || !D.on) { D.start(g.s.drill, g); D.on = 1; } };
function setTab(t) { if (t !== tab) sfx('tap'); tab = t; if (t === 'practice') drill(); else D.on = 0; if (t === 'balls') { g.s.seenBalls = BALLS.filter(b => g.total() >= b[1]).map(b => b[0]); } document.body.dataset.tab = t; home(true); air(); }
const score = k => { const [a, b] = $$('#score b'), s = g.score; for (const [e, v, i] of [[a, s[0], 0], [b, s[1], 1]]) { e.textContent = v; if (k === i && !G.calm) e.animate([{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' }); } b.style.background = g.club.kit[0]; b.style.color = lum(g.club.kit[0]) > .3 ? '#1e131f' : '#fff4e2'; $('#score').setAttribute('aria-label', `You ${s[0]}, ${g.club.n} ${s[1]}`); };
const lum = h => { const n = parseInt(h.slice(1), 16), f = v => { v /= 255; return v < .04 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); };
const LESSON = { serve: ['tap', 'Tap when the ring closes', 'Space'], smash: ['tap', 'Net is open. Tap to smash', 'Space'], tip: ['up', 'Hands are up. Swipe up to tip it over', 'Up arrow'], long: ['side', 'They stand close. Swipe across to go long', 'Right arrow'], block: ['tap', 'Red ring, their hit. Tap to block', 'Space'], save: ['down', 'Dotted ring, a tip. Swipe down to save it', 'Down arrow'], recv: ['tap', 'Red ring on their serve. Tap to pass it', 'Space'] };
g.onScore = score; g.onEnd = r => setTimeout(() => { if (screen === 'match') result(r); }, 900);
g.onLesson = (l, nag) => { const e = $('#lesson'); if (!l) { e.hidden = true; return; } const [k, t, key] = LESSON[l.id], turn = g.club.flip && k !== 'tap' && k !== 'side' ? (k === 'up' ? 'down' : 'up') : k; if (!nag) { e.innerHTML = `${hand(turn)}<div><b>${t}</b><span class="key">or press ${key}</span></div>`; e.hidden = false; } else if (!G.calm) e.animate([{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0' }], { duration: 180 }); };
const done = r => { g.s.at = r.won && r.n + 1 <= g.s.top ? r.n + 1 : r.n; };
let armed = 0;
const ACTS = {
  play: () => go('match'), stop: () => pause(true), pick: n => { g.lobby(+n); setTab('team'); g.keep(); }, who: r => who(r), shut: () => { if (paused) pause(false); else shut(); }, resume: () => pause(false), leave: () => { shut(); go('home'); }, settings, sound: b => { G.snd.set(!G.snd.on); flip(b, G.snd.on); sfx('tap'); }, music: b => { G.snd.setMusic(!G.snd.music); flip(b, G.snd.music); sfx('tap'); }, song: b => { $('b', b).textContent = G.snd.nextSong(); G.muffle(false); if (!G.snd.music) { G.snd.setMusic(true); const m = $('[data-act="music"]'); if (m) flip(m, true); } },
  train: (r, b) => { const v = g.pw(r); if (g.train(r)) bought(r, b, `+${fmt(g.pw(r) - v)} ${JOB[r].toLowerCase()}`); else no(b); }, sign: (r, b) => { if (g.signUp(r)) { shut(); bought(r, $(`[data-act="who:${r}"]`), A.star(g.s.sign[r]).name + ' joins', 'join'); } else no(b); },
  ball: id => { g.s.ball = id; G.warmBalls([id]); g.keep(); sfx('bounce'); home(); }, drill: m => { g.s.drill = m; drill(); home(true); },
  take: (i, b) => { const p = res0.picks[+i]; g.take(p); sfx('pick'); done(res0); if (p.kind === 'coins') { fly(b); sfx('coin', { delay: .4 }); } const r = p.r; b.classList.add('taken'); setTimeout(() => { shut(); tab = 'team'; document.body.dataset.tab = tab; go('home'); if (r) { hop[r] = now(); rise($(`.r${r} .plate`), p.kind === 'skill' ? SKILLS[p.id].n : `+${p.k} levels`); } }, G.calm ? 60 : 320); },
  nextclub: () => { done(res0); go('match', g.s.at); }, again: () => go('match', res0.n), team: () => { done(res0); shut(); setTab('team'); go('home'); },
  wipe: b => { if (now() - armed > 3) { armed = now(); $('b', b).textContent = 'Tap again to erase'; return; } armed = 0; shut(); g.wipe(); shown = 0; tab = 'team'; document.body.dataset.tab = tab; go('match', 0); }
};
const no = b => { sfx('no'); if (!G.calm) b.animate([{ transform: 'none' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 160 }); };
const bought = (r, b, t, snd = 'train') => { hop[r] = now(); G.snd.wake(); sfx(snd); G.snd.thump(.25, 320, .2); g.keep(); rise(b, t); home(); };
frame.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { const [k, a] = b.dataset.act.split(':'); if (a == null) ACTS[k](b); else ACTS[k](a, b); return; } const q = e.target.closest('[data-tab]'); if (q && q.closest('#tabs')) setTab(q.dataset.tab); else if (e.target.id === 'sheet' && $('.x', e.target)) ACTS.shut(); });
cv.addEventListener('pointerdown', e => { if (screen !== 'match' || paused) return; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } const z = zoom(); g.press(e.clientX / z, e.clientY / z); }); cv.addEventListener('pointermove', e => { const z = zoom(); g.drag(e.clientX / z, e.clientY / z); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => g.lift());
const KEYS = { Space: '', Enter: '', ArrowUp: 'up', ArrowRight: 'side', ArrowLeft: 'side', ArrowDown: 'down', KeyW: 'up', KeyD: 'side', KeyS: 'down' };
addEventListener('keydown', e => {
  const open = !$('#sheet').hidden; if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'match' && g.mode === 'match') pause(!paused); else if (open && $('#sheet .x')) shut(); return; }
  if (open) { if (e.code === 'Tab') { const f = $$('#sheet button'), a = document.activeElement; if (f.length && (e.shiftKey ? a === f[0] || !f.includes(a) : a === f[f.length - 1])) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } const n = +e.key; if (n && res0 && res0.picks && $('#sheet .picks')) { const b = $$('#sheet .pick')[n - 1]; if (b) b.click(); } return; }
  if (screen === 'match' && e.code in KEYS && !(e.target.closest && e.target.closest('button') && (e.code === 'Enter' || e.code === 'Space'))) { e.preventDefault(); if (!e.repeat) g.key(KEYS[e.code]); }
});

/* ---- layout and loop ---- */
function place() { scale(); const w = frame.clientWidth, h = frame.clientHeight; if (!w || !h) return; W = w; H = h; narrow = w < 700; res = Math.max(W > 1000 ? .62 : 1, Math.min(DPR, Math.sqrt(2.6e6 / (W * H))) * quality); cv.width = Math.round(W * res); cv.height = Math.round(H * res); aim(1); $$('canvas', frame).forEach(c => { if (c !== cv) c._s = null; }); if (screen === 'home') stills(); }
function aim(k) {
  const flat = H < 560 && W >= 540; /* a phone held sideways */ let f, u, lx = 1.9; view.free = false; view.side = flat ? (430 - W / 2) / Math.min(W / 6.4, H / 5.4) + 1.2 : narrow ? -.25 : -.5; if (screen === 'match') { f = narrow ? .79 : .78; u = narrow ? Math.min(W / 6.2, H / 7.2) : Math.min(W / 9.4, H / 6.6); } else if (tab === 'practice') { f = .64; u = narrow && !flat ? W / 4.1 : Math.min(W / 6.4, H / 5.4); } else { const top = $('#next').offsetTop; f = narrow ? (top - 26) / H : (H - 330) / H; u = narrow ? Math.min(W / 6, top / 3.7) : Math.min(W / 9.5, (H - 330) / 3.6); lx = narrow ? 1.9 : 1.15; if (flat) { f = 112 / H; u = 62; lx = 0; } /* wide windows have room to stand the court beside the Play card */ else if (W >= 1280) { u = Math.min(u, (W - 470) / 9.9); lx = (W / 2 - 470) / u - 4.9; view.free = true; } }
  for (const [n, v] of [['floor', f], ['unit', u], ['lx', lx]]) view[n] += (v - view[n]) * k; view.vw = W / view.unit; view.ref = narrow ? Math.min(W / 6.2, H / 7.2) : Math.min(W / 9.4, H / 6.6); g.view = view;
}
let last = 0, avg = 1 / 60, seen = 0, uiT = 0, figT = 0, keepT = 0;
function loop(ts) {
  requestAnimationFrame(loop); const raw = (ts - last) / 1000 || 0, dt = Math.min(.05, raw); last = ts; if (!W) return; if (raw < .2 && !document.hidden) { avg += (Math.min(raw, .05) - avg) * .03; /* too slow for this screen: a little softer, but on time. if softer was no quicker, the picture is not what is slow, so take it back */
  if (++seen > 90 && !settled) { seen = 0; if (before && avg > before * .93) { quality /= .85; settled = true; place(); } else if (avg > .0225 && quality > .4) { before = avg; quality *= .85; place(); } else before = 0; avg = 1 / 60; } }
  aim(1 - Math.exp(-9 * dt)); const drilling = screen === 'home' && tab === 'practice'; if (!paused) { if (drilling) { D.update(dt); g.s.coins += g.rate() * dt; } else g.update(dt); }
  ctx.save(); ctx.setTransform(res, 0, 0, res, 0, 0); if (drilling) D.draw(ctx, W, H, { ...view, dx: view.side }); else g.draw(ctx, W, H); ctx.restore();
  G.crowd(screen === 'match' ? Math.min(1, .3 + g.hype * .5 + Math.min(.35, g.n * .014)) : drilling ? 0 : .14);
  if (screen === 'match') { const q = $('#heat'), v = g.fire ? 1 : Math.min(1, g.streak / (g.mod().fire || 6)); q.style.transform = `scaleX(${v})`; $('#score').classList.toggle('fire', !!g.fire); }
  else { tick(); if ((uiT += dt) > .3) { uiT = 0; home(); if (drilling) { const a = $('#run'); if (a) { a.textContent = D.run; $('#runbest').textContent = g.s.drillBest; } } } }
  if ((figT += dt) > (G.calm ? .5 : .07)) { figT = 0; const t = now(); $$('[data-fig]').forEach(c => figure(c, t)); } if ((keepT += dt) > 4) { keepT = 0; stamp(); }
}
/* the gym stays open for an hour after you leave, at half pay */
const stamp = () => { g.s.last = Date.now(); g.keep(); };
function welcome() { const s = g.s, m = s.last ? Math.min(60, (Date.now() - s.last) / 60000) : 0; if (m > 2 && s.played) { const v = Math.max(1, Math.round(g.rate() * 30 * m)); s.coins += v; toast(`${A.star(s.sign.H).name} practised while you were away: +${money(v)}`); } stamp(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { stamp(); if (screen === 'match') pause(true); } else welcome(); }); addEventListener('pagehide', stamp); addEventListener('blur', () => { if (g.pend) g.lift(); });
addEventListener('resize', place); new ResizeObserver(place).observe(frame);

{ const s = G.load('sound'), m = G.load('music'); if (s !== null) G.snd.on = s; if (m !== null) G.snd.music = m; } $$('[data-icon]').forEach(e => { e.insertAdjacentHTML('afterbegin', ICON[e.dataset.icon]); }); g.init(); shown = g.s.coins; document.body.dataset.tab = tab; welcome();
/* the signs in the stands are painted with the title font, so give it a moment. without it the game starts anyway and repaints later */
const letters = !document.fonts ? Promise.resolve() : Promise.all(['20px "Dela Gothic One"', '16px "Atkinson Hyperlegible"', '700 16px "Atkinson Hyperlegible"'].map(f => document.fonts.load(f))).catch(() => {});
let begun = false; const begin = () => { if (begun) return; begun = true; if (g.s.played) go('home'); else go('match', 0); place(); requestAnimationFrame(loop); };
letters.then(() => { if (begun) { G.Scene.fresh(); A.freshParts(); homeKey = ''; $$('canvas', frame).forEach(c => { c._s = null; }); } begin(); }); setTimeout(begin, 1200);
G.rl = { g, D, go, setTab, result, pause, view };
}
