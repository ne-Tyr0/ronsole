/* SOUND. Plays the files in audio/. The short ones are all in hits.bin: MP3 files end to end, cut at PACK below. Hits have several takes that never repeat back to back, and move left and right with the ball.
   Every touch in a rally also rings a cowbell one step higher than the last, so a long rally plays a tune.
   Each song comes as a calm and a loud version of the same length. The menus play the calm one, a match swaps to the loud one at the same beat.
   All of it is cut from real recordings: docs/roofed/sounds.md lists where each one comes from. Until a file has loaded the game is simply quiet. */
{
const G = window.G, S = G.snd, DIR = new URL('audio/', document.currentScript.src).href, old = { wake: S.wake };
const TAKES = { spike: 5, smash: 3, serve: 3, set: 5, pass: 5, dig: 3, roof: 3, tip: 3, bounce: 5, floor: 3, wall: 3, net: 2, jump: 3, land: 4, dive: 3, squeak: 5, cheer: 3, aww: 2 };
const ONCE = ['whistle-1', 'whistle-2', 'star-1', 'star-2', 'star-3', 'win-crowd', 'gasp', 'note', 'tap', 'coin', 'train', 'join', 'no', 'pick', 'unlock', 'win', 'lose', 'match-point', 'fire', 'swish'];
const LOOP = { 'amb-hall': 24, 'amb-day': 24, 'amb-night': 24, 'amb-rain': 24, 'amb-sea': 24, 'amb-moon': 24 }, WRAP = .2;
/* the songs: name, seconds in one loop, and how many half steps the jingles move from F to sit in its key */
const SONGS = [['Road 1', 107.52, 2], ['Road 2', 68, 2], ['Road 3', 106.6667, -3], ['Road 4', 88, -3], ['Cliff Road', 88, -2]], TUNED = new Set(['note', 'coin', 'train', 'join', 'star-1', 'star-2', 'star-3', 'pick', 'unlock', 'win', 'lose', 'match-point', 'no', 'fire']);
SONGS.forEach((s, i) => { LOOP[`song-${i + 1}-chill`] = LOOP[`song-${i + 1}-fight`] = s[1]; });
/* how loud each kind sits in the mix */
const MIX = { spike: .95, smash: 1.05, serve: .9, set: 1.15, pass: 1.05, dig: 1, roof: 1.05, tip: 1, bounce: .75, floor: .9, wall: .8, jump: .4, land: .38, dive: .7, squeak: .5, cheer: .75, aww: .6, note: .5, tap: .6, coin: .6, train: .7, 'win-crowd': .8 };
/* what is in hits.bin, in order: name and size in bytes */
const PACK = 'note 7630, tap 3874, whistle-1 13577, spike-1 7317, spike-2 7317, smash-1 7004, serve-1 7317, set-1 5752, set-2 4500, pass-1 7004, pass-2 7004, floor-1 8569, jump-1 3561, land-1 3874, cheer-1 27662, aww-1 22967, aww-2 24219, bounce-1 8882, bounce-2 8882, bounce-3 8882, bounce-4 8882, bounce-5 8882, cheer-2 27662, cheer-3 27662, coin 11073, dig-1 5752, dig-2 4500, dig-3 4500, dive-1 8569, dive-2 8569, dive-3 8569, fire 21089, floor-2 8569, floor-3 7004, gasp 15768, join 16394, jump-2 3561, jump-3 3561, land-2 3874, land-3 3874, land-4 3874, lose 24219, match-point 14829, net-1 6065, net-2 6065, no 7317, pass-3 7004, pass-4 7004, pass-5 7004, pick 13264, roof-1 9821, roof-2 9821, roof-3 9821, serve-2 7317, serve-3 7317, set-3 4500, set-4 4500, set-5 4500, smash-2 8569, smash-3 8569, spike-3 7317, spike-4 7317, spike-5 7317, squeak-1 4187, squeak-2 6065, squeak-3 6065, squeak-4 6378, squeak-5 5439, star-1 9508, star-2 11073, star-3 17020, swish 4813, tip-1 3874, tip-2 3874, tip-3 3874, train 14516, unlock 26723, wall-1 3874, wall-2 3874, wall-3 3874, whistle-2 25158, win-crowd 62405, win 37991'.split(', ').map(e => e.split(' '));
const names = [...ONCE, ...Object.keys(TAKES).flatMap(k => Array.from({ length: TAKES[k] }, (_, i) => `${k}-${i + 1}`))], buf = {}, wait = {}, lastTake = {};
let bus = null, off = null, want = { music: '', bed: '' }, on = {}, muffled = false, lift = 0;
S.music = G.load('music') !== false; { const q = G.load('song'); S.song = SONGS[q] ? +q : 2; /* Road 3, the fastest */ }; S.songName = () => SONGS[S.song][0]; S.ready = false; S.state = () => ({ files: Object.keys(buf).length, of: names.length, playing: Object.values(on).map(q => q.name), ctx: S.ac ? S.ac.state : 'none' });

/* ---- files. decoded before the first tap where the browser allows it ---- */
const decode = data => { if (!off) off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); return new Promise((ok, no) => { const p = off.decodeAudioData(data, ok, no); if (p && p.catch) p.catch(no); }); };
/* MP3 adds a sliver of silence at the front; a hit must sound on the frame it lands */
const onset = b => { const d = b.getChannelData(0); let top = 0; for (let i = 0; i < d.length; i += 4) top = Math.max(top, Math.abs(d[i])); const gate = top * .03; let i = 0; while (i < d.length && Math.abs(d[i]) < gate) i++; return Math.max(0, i / b.sampleRate - .002); };
const keep = (name, data) => decode(data).then(b => { b.at = name in LOOP ? 0 : onset(b); buf[name] = b; return b; }).catch(() => null);
/* loops are fetched when a place first needs them */
const get = name => wait[name] || (wait[name] = fetch(`${DIR}${name}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(d => keep(name, d)).catch(() => { delete wait[name]; return null; }));
/* the short sounds are decoded as they arrive, a few at a time, so the game never hitches */
const unpack = async () => {
  const size = PACK.reduce((n, e) => n + +e[1], 0), r = await fetch(`${DIR}hits.bin?${size}`); /* the size in the address keeps a browser from pairing an old pack with this list */ if (!r.ok) throw Error(r.status); const all = new Uint8Array(size), rd = r.body && r.body.getReader(); let got = 0, at = 0, i = 0;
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
/* opening the speakers can hold up the whole page, sometimes for over a second, so it happens before the first tap: made without a device, which is instant, then given the speakers in the background.
   a browser that can't do that looks for the device first, which makes opening it quicker. S.ac stays empty until the tap, so nothing plays before it. don't suspend() the early one, it can stay silent */
const AC = window.AudioContext || window.webkitAudioContext, free = !!(AC && AC.prototype.setSinkId), early = () => { if (S.ac || S.early || !AC) return; try { S.early = new AC(free ? { sinkId: { type: 'none' } } : undefined); if (free) S.early.setSinkId('').catch(() => {}); } catch (e) { /* the tap opens it */ } };
if (free) setTimeout(early, 30); else (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices ? navigator.mediaDevices.enumerateDevices() : Promise.resolve()).catch(() => {}).then(early);
S.wake = () => { old.wake(); if (!S.ac) return; if (!bus) wire(); if (S.ac.state === 'running') { play(); } else if (S.ac.resume) S.ac.resume().then(play, () => {}); };
/* phones only unlock sound on the way up, so listen for both */
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (S.on && (!S.ac || S.ac.state !== 'running')) S.wake(); }, { capture: true, passive: true });

/* ---- one-shots ---- */
G.sfx = (name, o = {}) => {
  if (!S.on || !bus || S.ac.state !== 'running') return false; const n = TAKES[name]; let id = name; if (n) { const have = []; for (let i = 1; i <= n; i++) if (buf[`${name}-${i}`] && i !== lastTake[name]) have.push(i); if (!have.length && buf[`${name}-${lastTake[name]}`]) have.push(lastTake[name]); if (!have.length) return false; const t = lastTake[name] = have[Math.random() * have.length | 0]; id = `${name}-${t}`; }
  const b = buf[id]; if (!b) return false; const ac = S.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (TUNED.has(name) ? Math.pow(2, SONGS[S.song][2] / 12) : 1) * (n ? .96 + Math.random() * .08 : 1); g.gain.value = (o.g == null ? 1 : o.g) * (MIX[name] || .8); s.connect(g);
  if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(bus.sfx); } else g.connect(bus.sfx); s.start(ac.currentTime + (o.delay || 0), b.at); return true;
};
/* F major pentatonic, the same key as the music. the file is an F5. a cowbell gets shrill, so it stops climbing two octaves up */
const FIVE = [0, 2, 4, 7, 9], semi = k => { k = Math.max(0, Math.round(k)); return 65 + 12 * Math.floor(k / 5) + FIVE[k % 5]; };
S.note = (step, vol = .2) => { if (buf.note && bus) G.sfx('note', { rate: Math.pow(2, (Math.min(89, semi(step)) - 77) / 12), g: vol * 4 }); };
S.chord = (root = 5) => { if (buf.note && bus) [0, 2, 4, 5].forEach((q, i) => G.sfx('note', { rate: Math.pow(2, (Math.min(89, semi(root + q)) - 77) / 12), g: .62, delay: i * .07 })); };

/* ---- loops: music, the place, the crowd ---- */
const songFile = () => want.music ? `song-${S.song + 1}-${want.music === 'match' ? 'fight' : 'chill'}` : '', due = kind => kind === 'music' ? (S.music ? songFile() : '') : want[kind] || '';
const start = (kind, name, g, to, pos = 0, t = 1.4) => { const ac = S.ac, s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf[name]; s.loop = true; s.loopStart = WRAP; s.loopEnd = WRAP + LOOP[name]; v.gain.value = 0; s.connect(v); v.connect(to); s.start(0, WRAP + pos); on[kind] = { name, s, v, t0: ac.currentTime - pos }; ease(v.gain, g, t); };
const stop = (kind, t = .7) => { const q = on[kind]; if (!q) return; delete on[kind]; ease(q.v.gain, 0, t); q.s.stop(S.ac.currentTime + t * 2 + .2); };
const VOL = { chill: .42, fight: .42, 'amb-hall': .3, 'amb-rain': .5, 'amb-sea': .5, 'amb-day': .42, 'amb-night': .42, 'amb-moon': .42 };
const swap = (kind, to) => {
  const name = due(kind); if ((on[kind] ? on[kind].name : '') === name) return; if (!name) return stop(kind);
  get(name).then(b => {
    if (!b || !bus || !S.on || due(kind) !== name || (on[kind] && on[kind].name === name)) return; const q = on[kind], pair = q && kind === 'music' && q.name.slice(0, 6) === name.slice(0, 6), pos = pair ? (S.ac.currentTime - q.t0) % LOOP[name] : 0, loud = name.endsWith('fight');
    stop(kind, pair ? (loud ? .15 : .9) : .7); start(kind, name, VOL[name.slice(7)] || VOL[name] || .4, to, pos, pair ? (loud ? .1 : .9) : 1.4);
    /* the other half of the pair comes in quietly behind, and songs no longer in use give their memory back */
    if (kind === 'music') { get(name.slice(0, 7) + (loud ? 'chill' : 'fight')); for (const k of Object.keys(buf)) if (k.startsWith('song-') && k.slice(0, 6) !== name.slice(0, 6)) { delete buf[k]; delete wait[k]; } }
  });
};
function play() { if (!bus || !S.on || location.protocol === 'file:') return; if (S.ac.state !== 'running') return; swap('music', bus.music); swap('bed', bus.bed); want.crowd = 'amb-hall'; swap('crowd', bus.crowd); }
G.tune = name => { want.music = name || ''; play(); };
S.nextSong = () => { S.song = (S.song + 1) % SONGS.length; G.save('song', S.song); play(); return S.songName(); };
G.bed = name => { want.bed = name === 'amb-hall' ? '' : name || ''; play(); };
/* the stands get louder as a rally goes on */
G.crowd = v => { if (!bus || Math.abs(v - lift) < .03) return; lift = v; ease(bus.crowd.gain, v, .5); };
G.muffle = m => { if (m === muffled) return; muffled = m; if (bus) { ease(bus.lp.frequency, m ? 480 : 18000, .3); } };
S.set = v => { S.on = v; G.save('sound', v); if (v) S.wake(); if (bus) ease(bus.master.gain, v ? .9 : 0, .15); };
S.setMusic = v => { S.music = v; G.save('music', v); if (bus) ease(bus.music.gain, v ? 1 : 0, .3); play(); };
document.addEventListener('visibilitychange', () => { if (!S.ac) return; if (document.hidden) S.ac.suspend(); else if (S.on) S.ac.resume().then(play, () => {}); });
}
