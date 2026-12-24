/* SOUND. Plays the files in audio/. The short ones are all in hits.bin: MP3 files end to end, cut at PACK below. Hits have several takes that never repeat back to back, and move left and right with the ball.
   Every touch in a rally also rings a soft kalimba note one step higher than the last, so a long rally plays a tune.
   If a file is missing or blocked, core.js's small built-in synth carries on instead. */
{
const G = window.G, S = G.snd, DIR = new URL('audio/', document.currentScript.src).href, old = { note: S.note, chord: S.chord, thump: S.thump, wake: S.wake };
const TAKES = { spike: 5, smash: 3, serve: 3, set: 5, pass: 5, dig: 3, roof: 3, tip: 3, bounce: 5, floor: 3, wall: 3, net: 2, jump: 3, land: 4, dive: 3, squeak: 5, cheer: 3, aww: 2 };
const ONCE = ['whistle-1', 'whistle-2', 'star-1', 'star-2', 'star-3', 'win-crowd', 'gasp', 'note', 'tap', 'coin', 'train', 'join', 'no', 'pick', 'unlock', 'win', 'lose', 'match-point', 'fire', 'swish'];
const LOOP = { 'amb-hall': 16, 'amb-day': 16, 'amb-night': 16, 'amb-rain': 16, 'amb-sea': 16, 'amb-moon': 16, 'music-home': 45.7143, 'music-match': 36.9231 }, WRAP = .2;
/* how loud each kind sits in the mix */
const MIX = { spike: .95, smash: 1.05, serve: .9, set: 1.15, pass: 1.05, dig: 1, roof: 1.05, tip: 1, bounce: .75, floor: .9, wall: .8, jump: .4, land: .38, dive: .7, squeak: .5, cheer: .75, aww: .6, note: .5, tap: .6, coin: .6, train: .7, 'win-crowd': .8 };
/* what is in hits.bin, in order: name and size in bytes */
const PACK = 'note 16707, tap 3561, whistle-1 15768, spike-1 10760, spike-2 10760, smash-1 16081, serve-1 13264, set-1 10760, set-2 10760, pass-1 10760, pass-2 9508, floor-1 15455, jump-1 9821, land-1 11073, cheer-1 31105, aww-1 26410, aww-2 26410, bounce-1 10760, bounce-2 10760, bounce-3 10760, bounce-4 10760, bounce-5 10760, cheer-2 31105, cheer-3 31105, coin 17959, dig-1 11386, dig-2 11386, dig-3 11386, dive-1 16081, dive-2 16081, dive-3 16081, fire 17959, floor-2 15455, floor-3 15455, gasp 16394, join 29227, jump-2 9821, jump-3 9821, land-2 11073, land-3 11073, land-4 11073, lose 42373, match-point 22967, net-1 10447, net-2 10447, no 2622, pass-3 10760, pass-4 10760, pass-5 10760, pick 23906, roof-1 17959, roof-2 17959, roof-3 17959, serve-2 12012, serve-3 13264, set-3 10760, set-4 10760, set-5 10760, smash-2 16081, smash-3 16081, spike-3 10760, spike-4 10760, spike-5 10760, squeak-1 7943, squeak-2 8569, squeak-3 8882, squeak-4 8256, squeak-5 7630, star-1 22967, star-2 22967, star-3 22967, swish 6378, tip-1 9508, tip-2 9508, tip-3 9508, train 19837, unlock 33609, wall-1 8256, wall-2 8256, wall-3 8256, whistle-2 24532, win-crowd 62092, win 38930'.split(', ').map(e => e.split(' '));
const names = [...ONCE, ...Object.keys(TAKES).flatMap(k => Array.from({ length: TAKES[k] }, (_, i) => `${k}-${i + 1}`))], buf = {}, wait = {}, lastTake = {};
let bus = null, off = null, want = { music: '', bed: '' }, on = {}, muffled = false, lift = 0;
S.music = G.load('music') !== false; S.ready = false; S.state = () => ({ files: Object.keys(buf).length, of: names.length, playing: Object.keys(on), ctx: S.ac ? S.ac.state : 'none' });

/* ---- files. decoded before the first tap where the browser allows it ---- */
const decode = data => { if (!off) off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); return new Promise((ok, no) => { const p = off.decodeAudioData(data, ok, no); if (p && p.catch) p.catch(no); }); };
/* MP3 adds a sliver of silence at the front; a hit must sound on the frame it lands */
const onset = b => { const d = b.getChannelData(0); let top = 0; for (let i = 0; i < d.length; i += 4) top = Math.max(top, Math.abs(d[i])); const gate = top * .03; let i = 0; while (i < d.length && Math.abs(d[i]) < gate) i++; return Math.max(0, i / b.sampleRate - .002); };
const keep = (name, data) => decode(data).then(b => { b.at = name in LOOP ? 0 : onset(b); buf[name] = b; return b; }).catch(() => null);
/* loops are fetched when a place first needs them */
const get = name => wait[name] || (wait[name] = fetch(`${DIR}${name}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(d => keep(name, d)).catch(() => { delete wait[name]; return null; }));
/* the short sounds are decoded as they arrive, a few at a time, so the game never hitches */
const unpack = async () => {
  const r = await fetch(DIR + 'hits.bin'); if (!r.ok) throw Error(r.status); const all = new Uint8Array(PACK.reduce((n, e) => n + +e[1], 0)), rd = r.body && r.body.getReader(); let got = 0, at = 0, i = 0;
  const cut = async () => { while (i < PACK.length && at + +PACK[i][1] <= got) { const [name, n] = PACK[i++], d = all.slice(at, at += +n).buffer; await keep(name, d); if (!S.ready && buf.note && buf['spike-1'] && buf['set-1'] && buf['pass-1']) S.ready = true; } };
  if (!rd) { all.set(new Uint8Array(await r.arrayBuffer()).subarray(0, all.length)); got = all.length; return cut(); }
  let busy = Promise.resolve(); for (;;) { const { done, value } = await rd.read(); if (done) break; all.set(value.subarray(0, all.length - got), got); got = Math.min(all.length, got + value.length); busy = busy.then(cut); } return busy;
};
if (location.protocol !== 'file:') unpack().catch(() => {});

/* ---- mixer ---- */
const wire = () => {
  const ac = S.ac, node = (g, to) => { const n = ac.createGain(); n.gain.value = g; n.connect(to); return n; }, out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3.5; out.attack.value = .004; out.release.value = .16;
  /* the loudest pile-ups round off softly instead of crackling */
  const half = node(.5, ac.destination), lim = ac.createWaveShaper(), n = 2049, curve = new Float32Array(n); half.disconnect(); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); } lim.curve = curve; out.connect(half); half.connect(lim); lim.connect(ac.destination);
  const master = node(S.on ? .9 : 0, out), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.connect(master); bus = { ac, master, lp, sfx: node(1, master), music: node(S.music ? 1 : 0, lp), bed: node(1, lp), crowd: null }; bus.crowd = node(0, bus.bed);
};
const ease = (p, v, t = .4) => { const n = bus.ac.currentTime; p.cancelScheduledValues(n); p.setTargetAtTime(v, n, t / 3); };
S.wake = () => { old.wake(); if (!S.ac) return; if (!bus) wire(); if (S.ac.state === 'running') { play(); } else if (S.ac.resume) S.ac.resume().then(play, () => {}); };
/* phones only unlock sound on the way up, so listen for both */
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (S.on && (!S.ac || S.ac.state !== 'running')) S.wake(); }, { capture: true, passive: true });

/* ---- one-shots ---- */
G.sfx = (name, o = {}) => {
  if (!S.on || !bus || S.ac.state !== 'running') return false; const n = TAKES[name]; let id = name; if (n) { const have = []; for (let i = 1; i <= n; i++) if (buf[`${name}-${i}`] && i !== lastTake[name]) have.push(i); if (!have.length && buf[`${name}-${lastTake[name]}`]) have.push(lastTake[name]); if (!have.length) return false; const t = lastTake[name] = have[Math.random() * have.length | 0]; id = `${name}-${t}`; }
  const b = buf[id]; if (!b) return false; const ac = S.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (n ? .96 + Math.random() * .08 : 1); g.gain.value = (o.g == null ? 1 : o.g) * (MIX[name] || .8); s.connect(g);
  if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(bus.sfx); } else g.connect(bus.sfx); s.start(ac.currentTime + (o.delay || 0), b.at); return true;
};
/* F major pentatonic, the same key as the music. the file is an F5 */
const FIVE = [0, 2, 4, 7, 9], semi = k => { k = Math.max(0, Math.round(k)); return 65 + 12 * Math.floor(k / 5) + FIVE[k % 5]; };
S.note = (step, vol = .2) => { if (buf.note && bus) G.sfx('note', { rate: Math.pow(2, (Math.min(101, semi(step)) - 77) / 12), g: vol * 4 }); else old.note(step, vol); };
S.chord = (root = 5) => { if (buf.note && bus) [0, 2, 4, 5].forEach((q, i) => G.sfx('note', { rate: Math.pow(2, (Math.min(101, semi(root + q)) - 77) / 12), g: .62, delay: i * .07 })); else old.chord(root); };
S.thump = (...a) => { if (!S.ready) old.thump(...a); };

/* ---- loops: music, the place, the crowd ---- */
const start = (kind, name, g, to) => { const ac = S.ac, s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf[name]; s.loop = true; s.loopStart = WRAP; s.loopEnd = WRAP + LOOP[name]; v.gain.value = 0; s.connect(v); v.connect(to); s.start(0, WRAP); on[kind] = { name, s, v }; ease(v.gain, g, 1.4); };
const stop = kind => { const q = on[kind]; if (!q) return; delete on[kind]; ease(q.v.gain, 0, .7); q.s.stop(S.ac.currentTime + 1.6); };
const VOL = { 'music-home': .5, 'music-match': .34, 'amb-hall': .3, 'amb-rain': .5, 'amb-sea': .5, 'amb-day': .42, 'amb-night': .42, 'amb-moon': .42 };
const swap = (kind, name, to) => { if ((on[kind] ? on[kind].name : '') === name) return; if (!name) return stop(kind); get(name).then(b => { if (!b || !bus || !S.on || want[kind] !== name || (on[kind] && on[kind].name === name)) return; stop(kind); start(kind, name, VOL[name] || .4, to); }); };
function play() { if (!bus || !S.on || location.protocol === 'file:') return; if (S.ac.state !== 'running') return; swap('music', S.music ? want.music : '', bus.music); swap('bed', want.bed, bus.bed); if (!on.crowd) { want.crowd = 'amb-hall'; swap('crowd', 'amb-hall', bus.crowd); } }
G.tune = name => { want.music = name ? 'music-' + name : ''; play(); };
G.bed = name => { want.bed = name === 'amb-hall' ? '' : name || ''; play(); };
/* the stands get louder as a rally goes on */
G.crowd = v => { if (!bus || Math.abs(v - lift) < .03) return; lift = v; ease(bus.crowd.gain, v, .5); };
G.muffle = m => { if (m === muffled) return; muffled = m; if (bus) { ease(bus.lp.frequency, m ? 480 : 18000, .3); } };
S.set = v => { S.on = v; G.save('sound', v); if (v) S.wake(); if (bus) ease(bus.master.gain, v ? .9 : 0, .15); };
S.setMusic = v => { S.music = v; G.save('music', v); if (bus) ease(bus.music.gain, v ? 1 : 0, .3); play(); };
document.addEventListener('visibilitychange', () => { if (!S.ac) return; if (document.hidden) S.ac.suspend(); else if (S.on) S.ac.resume().then(play, () => {}); });
}
