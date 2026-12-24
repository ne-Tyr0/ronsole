// Sound. Every place has its own pack of real recordings: a background, an instrument, and its own knocks, scrapes and crashes.
// There is no backing track. Each launch plays the next note of the place's tune, near misses answer it higher up, and every fourth launch
// moves to the next chord. As the place fills up, the instrument starts to play along. So good play sounds like music, and a crash stops it.
// To swap a sound: docs/earth-is-full/sounds.md lists the recordings and docs/earth-is-full/sound/build.py cuts them.
import { PACKS } from './packs.js';
const { min, max, floor, random, abs, sin, PI } = Math;
// chords: a low note, then three to play with. far: how big the space sounds. alone: the background is played once, not doubled.
const SONGS = [
  { id: 'earth', bpm: 104, far: 1.1, wet: .2, chords: [[55, 67, 71, 74], [52, 64, 67, 71], [48, 64, 67, 72], [50, 66, 69, 74]], end: ['chop2'] },
  { id: 'jupiter', bpm: 92, far: 2.4, wet: .3, chords: [[50, 74, 77, 81], [46, 74, 77, 82], [43, 74, 79, 82], [45, 73, 76, 81]], end: ['thunder'] },
  { id: 'solar', bpm: 84, far: 2.8, wet: .34, chords: [[52, 71, 76, 80], [49, 68, 76, 80], [57, 73, 76, 81], [54, 73, 78, 81]], end: ['boom', 'hum'] },
  { id: 'nursery', bpm: 76, far: 2, wet: .3, chords: [[53, 69, 72, 77], [50, 69, 74, 77], [58, 70, 74, 77], [48, 70, 72, 76]], end: ['plop', 'near'] },
  { id: 'galaxy', bpm: 88, far: 3.4, wet: .38, chords: [[45, 64, 69, 72], [53, 65, 69, 72], [48, 64, 67, 72], [43, 62, 67, 71]], end: ['lake'] },
  { id: 'universe', bpm: 72, far: 3.8, wet: .42, chords: [[60, 67, 71, 74], [62, 66, 69, 74], [64, 67, 71, 76], [59, 66, 71, 74]], end: ['near', 'drop'] },
  { id: 'everything', bpm: 100, far: 1.6, wet: .24, chords: [[49, 64, 68, 73], [45, 64, 69, 73], [52, 64, 68, 71], [47, 63, 66, 71]], end: ['didge', 'near'], call: 'wolf' },
  { id: 'room', bpm: 120, far: .5, wet: .16, alone: 1, chords: [[48, 64, 67, 72], [53, 65, 69, 72], [50, 65, 69, 74], [55, 65, 67, 71]], end: ['slap', 'toot'] },
  { id: 'globe', bpm: 96, far: 1.4, wet: .28, chords: [[79, 86, 91, 95], [76, 88, 91, 95], [84, 88, 91, 96], [86, 90, 93, 98]], end: ['bells', 'drop'] },
  { id: 'phone', bpm: 84, far: 1, wet: .22, chords: [[50, 69, 73, 76], [47, 66, 69, 74], [55, 67, 71, 74], [57, 67, 73, 76]], end: ['whistle'], call: 'loon' },
];
// Junk that has a voice of its own when you drop it: [sound, speed, loudness]
const VOICE = { duck: ['squeak', 1.05, .8], dummy: ['squeak', 1.5, .5], teddy: ['squeak', .8, .4], door: ['creak', 1, .7], wrongdoor: ['creak', .8, .8], rightdoor: ['creak', 1.2, .8], horse: ['creak', 1.4, .6], piano: ['slam', .7, .7], anchor: ['clank', .7, .8], bathtub: ['clank', .6, .8], toilet: ['clank', .85, .7], key: ['clank', 1.6, .5], padlock: ['clank', 1.2, .6], magnet: ['clank', .9, .7], bus: ['clank', .55, .7], clock: ['tick', 1, 1], jar: ['clank', 2, .35], sled: ['creak', 1.7, .4], book: ['slam', 1.2, .5], block: ['chop', 1.7, .5], pencil: ['tap', .8, 1], dice: ['tap', 1.3, 1], cone: ['tap', .5, 1] };
const UP = [0, 1, 2, 3, 2, 4, 3, 1, 0, 2, 3, 5, 4, 3, 2, 1]; // the shape of the tune: steps on the chord
const wild = (r = .05) => 1 + (random() - .5) * 2 * r;

export class Sound {
  constructor(on) { this.on = on; this.i = 0; this.song = SONGS[0]; this.level = 0; this.playing = false; this.n = 0; this.bar = 0; this.beat = 0; this.next = 0; this.top = 2; this.packs = {}; this.last = {}; this.load('common'); }
  // Fetch and unpack a place's sounds ahead of time. Works before the first tap.
  load(id) {
    if (this.packs[id]) return; const p = this.packs[id] = {}, O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return;
    p.done = fetch(`../games/earth-is-full/sfx/${id}.mp3`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { const q = new O(1, 1, 44100).decodeAudioData(b, ok, no); q?.catch?.(no); })).then((buf) => {
      const d = buf.getChannelData(0), r = buf.sampleRate; let m = 0, k = 0; for (let j = 0; j < r * .16; j++) if (abs(d[j]) > m) { m = abs(d[j]); k = j; } // the click that marks the start
      p.off = m > .1 ? k / r - .05 : 0; p.buf = buf; if (this.x && id === this.song.id) this.air();
    }).catch(() => { delete this.packs[id]; });
  }
  ready(i) { const id = SONGS[i % SONGS.length].id; this.load(id); for (const k in this.packs) if (!['common', 'earth', id, this.song.id].includes(k)) delete this.packs[k]; }
  // Opening the sound device can hold up the whole page, sometimes for over a second. So it happens before the first tap, and in the
  // background where the browser can: made without a device first, then given the speakers. Nothing is played before the tap. (Don't suspend() it here: with the speakers still on their way it can stay silent.)
  ahead() {
    const free = !!window.AudioContext?.prototype.setSinkId, go = () => {
      if (this.x || !this.build(null, free ? { sinkId: { type: 'none' } } : undefined)) return;
      if (free) this.made.setSinkId('').catch(() => {}); setTimeout(() => { if (!this.x) this.echo(); }, 60);
    };
    if (free) go(); else (navigator.mediaDevices?.enumerateDevices?.() || Promise.resolve()).catch(() => {}).then(go); // looking for the device first makes opening it quicker
  }
  build(x, how) {
    const A = window.AudioContext || window.webkitAudioContext; if (!x && !A) return; x = this.made = x || new A(how); const g = (v, to) => { const n = x.createGain(); n.gain.value = v; n.connect(to); return n; };
    const c = x.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 4; c.attack.value = .004; c.release.value = .2; c.connect(g(.7, x.destination)); this.master = g(this.on ? 1 : 0, c); this.dry = g(.95, this.master); this.back = g(1, this.master);
    this.room = x.createConvolver(); this.wet = g(.2, this.room); this.room.connect(g(1, this.master)); return x;
  }
  wake(x) {
    if (!this.x) {
      if (!this.made && !this.build(x)) return; this.x = this.made; this.master.gain.value = this.on ? 1 : 0; if (this.heard !== this.song) this.echo(); this.air(); this.x.resume?.()?.catch?.(() => {});
    } else if (this.x.state === 'suspended') this.x.resume?.();
  }
  mute(on) { this.on = on; if (this.x) this.master.gain.setTargetAtTime(on ? 1 : 0, this.x.currentTime, .02); }
  // How the place echoes, and its background.
  place() { this.echo(); this.air(); }
  echo() {
    const x = this.made, S = this.heard = this.song, r = x.sampleRate, n = floor(r * S.far), b = x.createBuffer(2, n, r); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let q = 0; for (let k = 0; k < n; k++) { const t = k / n; q += ((random() * 2 - 1) - q) * (.62 - .5 * t); d[k] = q * (1 - t) ** 3.2 * min(1, k / (r * .012)); } }
    this.room.buffer = b; this.wet.gain.value = S.wet * 2.2;
  }
  air() {
    const x = this.x, p = this.packs[this.song.id], t = x.currentTime; if (this.sky?.id === this.song.id && this.sky.on) return;
    if (this.sky) { const o = this.sky; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .5); o.src.forEach((s) => s.stop(t + 3)); } this.sky = null; if (!p?.buf) return;
    const g = x.createGain(), [s, l] = PACKS[this.song.id].a, src = []; g.gain.value = 0; g.gain.setTargetAtTime(this.low ? .5 : 1, t, .7); g.connect(this.back);
    // Two copies at slightly different speeds, left and right: wide, and it never seems to repeat.
    for (const [rate, side] of this.song.alone ? [[1, 0]] : [[1, -.7], [.91, .7]]) { const o = x.createBufferSource(); o.buffer = p.buf; o.loop = true; o.loopStart = p.off + s; o.loopEnd = p.off + s + l; o.playbackRate.value = rate; let to = g; if (side && x.createStereoPanner) { to = x.createStereoPanner(); to.pan.value = side; to.connect(g); } o.connect(to); o.start(t, p.off + s + random() * l * (this.song.alone ? 0 : 1)); src.push(o); }
    this.sky = { id: this.song.id, g, src, on: 1 };
  }
  swell(k, up, down) { const g = this.sky?.g.gain, t = this.x.currentTime; if (!g) return; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, up); g.setTargetAtTime(this.low ? .5 : 1, t + up * 3, down); }
  // Play one cut. rate: speed and pitch. echo: how much of it goes into the room.
  cut(id, name, gain = 1, { rate = 1, at = 0, pan = 0, echo = 1, len, to } = {}) {
    const x = this.x, p = this.packs[id], c = PACKS[id]?.[name]; if (!x || !p?.buf || !c) return; this.raw(p, c, gain, rate, x.currentTime + at, pan, echo, len, to);
  }
  raw(p, [s, l], gain, rate, t, pan, echo, len = l, slide) {
    const x = this.x, o = x.createBufferSource(), g = x.createGain(); o.buffer = p.buf; o.playbackRate.setValueAtTime(rate, t); if (slide) o.playbackRate.exponentialRampToValueAtTime(slide, t + l / rate); g.gain.setValueAtTime(gain, t); if (len < l) g.gain.setTargetAtTime(0, t + len / rate, .06);
    o.connect(g); let out = g; if (pan && x.createStereoPanner) { out = x.createStereoPanner(); out.pan.value = pan; g.connect(out); } out.connect(this.dry); if (echo) { const e = x.createGain(); e.gain.value = echo; out.connect(e).connect(this.wet); } o.start(t, p.off + s, l);
  }
  own(name, gain, o) { this.cut(this.song.id, name, gain, o); }
  all(name, gain, o) { this.cut('common', name, gain, o); }
  // A note on this place's instrument, from whichever recorded note is closest.
  note(m, gain = 1, at = 0, pan = 0, echo = 1) {
    const x = this.x, p = this.packs[this.song.id], N = PACKS[this.song.id].n; if (!x || !p?.buf) return; let b = N[0]; for (const q of N) if (abs(q[2] - m) < abs(b[2] - m)) b = q; this.raw(p, b, gain * wild(.06), 2 ** ((m - b[2]) / 12), x.currentTime + at, pan, echo);
  }
  chord() { return this.song.chords[floor(max(0, this.n - 1) / 4) % 4]; }
  step(k) { const c = this.chord(), q = max(0, k); return c[1 + q % 3] + 12 * floor(q / 3); }

  play(i) {
    const S = SONGS[i % SONGS.length], same = S === this.song; this.song = S; this.playing = true; this.level = 0; this.n = 0; this.beat = 0; this.low = false; this.load(S.id); if (!this.x) return; this.next = this.x.currentTime + .1; if (same && this.sky) this.swell(1, .1, .4); else this.place();
  }
  stop() { this.playing = false; this.low = true; if (this.x) this.swell(.12, .05, 1.4); }
  // The instrument playing along, booked a little ahead of time. It joins in bit by bit as the place fills up.
  tick(ahead = .14) {
    if (!this.x || !this.playing) return; const now = this.x.currentTime; if (this.next < now - .3) this.next = now + .03;
    while (this.next < now + ahead) { this.along(this.next - now, this.beat++ % 16); this.next += 30 / this.song.bpm; }
  }
  along(at, k) {
    const L = this.level, c = this.chord(), soft = .16 + .035 * L, late = max(0, at + random() * .012); if (L < 1) return;
    if (k % 8 === 0) this.note(c[0], .4 + .05 * L, late); if (L > 1 && k % 2 === 0 && k % 8) this.note(c[1 + (k / 2 + (k > 8 ? 1 : 0)) % 3], soft, late, k % 4 ? -.35 : .35);
    if (L > 2 && k % 4 === 2) this.own('drop', .16, { at: late, rate: wild(.03), pan: .2, echo: .4 }); if (L > 2 && k === 11) this.note(c[2] + 12, soft * .8, late, .4); if (L > 3) { if (k % 8 === 0) this.all('cajon', .22, { at: late, rate: .8, echo: .3 }); if (k % 8 === 5) this.note(c[3] + 12, soft * .8, late, -.4); }
  }
  // ---------- What you do ----------
  launch(n, auto) {
    if (!this.x) return; this.all('steam', auto ? .5 : .34, { rate: wild(.06) * (auto ? .6 : 1), echo: .5 }); this.all('cajon', .5, { rate: .72 * wild(.04), echo: .3 }); if (auto) { this.all('creak', .3); return; }
    this.n++; this.top = UP[(this.n - 1) % 16]; this.note(this.step(this.top), .95); if (this.level > 2) this.note(this.step(this.top) - 12, .3, .01);
  }
  shave(thin) { if (!this.x) return; this.top++; this.note(this.step(this.top + 1), .5, 0, -.25); this.own('near', thin ? .75 : .4, { rate: wild(.05), pan: -.3 }); if (thin) { this.note(this.step(this.top + 2), .5, .085, .1); this.note(this.step(this.top + 4), .45, .17, .3); } }
  out(n) { if (!this.x) return; this.note(this.step(3 + n % 2), .3, 0, .2, 1.6); this.note(this.step(4 + n % 2), .26, .09, .3, 1.6); }
  drop(kind) { if (!this.x) return; const v = VOICE[kind], k = PACKS[this.song.id].drop2 && random() < .5 ? 'drop2' : 'drop'; if (v) this.all(v[0], v[2] * .8, { rate: v[1] * wild(.06) }); this.own(k, v ? .25 : .5, { rate: wild(.09) }); }
  take() { if (!this.x) return; for (let k = 0; k < 5; k++) this.note(this.step(k + 1), .55, k * .06, k * .15 - .3); this.own('near', .6, { at: .05 }); }
  find(tier) { if (!this.x) return; const n = [0, 3, 5, 9][tier]; for (let k = 0; k < n; k++) this.note(this.step(k), .4 + .04 * tier, .1 + k * .085, (k % 3 - 1) * .4, 1.4); if (tier > 1) { this.all('gong', .12 * tier, { rate: 1.3, at: .05 }); if (this.song.call) this.own(this.song.call, .7, { at: .5, echo: 1.6 }); } if (tier > 2) this.chord().forEach((m) => this.note(m, .6, 1)); }
  full() { if (!this.x) return; this.all('low', .7); const c = this.chord(); [c[0], c[1], c[2], c[3], c[1] + 12, c[2] + 12].forEach((m, k) => this.note(m, .6, k * .075, k * .15 - .4, 1.5)); this.own('near', .5, { at: .4 }); }
  zoom() { // a gong played backwards, rising into the next place
    const p = this.packs.common; if (!this.x || !p?.buf) return; if (!this.rev) { const [s, l] = PACKS.common.gong, r = p.buf.sampleRate, a = p.buf.getChannelData(0).slice(floor((p.off + s) * r), floor((p.off + s + l) * r)).reverse(); this.rev = { off: 0, buf: this.x.createBuffer(1, a.length, r) }; this.rev.buf.getChannelData(0).set(a); }
    this.raw(this.rev, [0, 2.15], .6, .95, this.x.currentTime, 0, .6); this.all('steam', .4, { rate: .45, echo: 1.2 }); this.all('low', .5, { at: 2.3 });
  }
  // ---------- What goes wrong ----------
  smash() { if (!this.x) return; this.all(random() < .5 ? 'chop' : 'chop2', .7, { rate: wild(.15) }); this.all('clank', .3, { rate: wild(.2) }); }
  crash(piano) { if (!this.x) return; this.all('split', 1); this.all('low', .9, { rate: .8 }); this.all('cymbal', .3, { rate: .8 }); this.song.end.forEach((k, i) => this.own(k, .9, { at: .05 + i * .12, echo: 1.5 })); this.all('slam', .5, { at: .12, rate: .7 }); if (piano || this.song.id === 'room') for (const m of [36, 43, 49, 54, 61, 66, 73]) piano && this.song.id !== 'room' ? this.note(m + 12, .22, random() * .05) : this.note(m, .3, random() * .05); }
  gust() { this.x && this.swell(2.6, .35, .5); }
  rattle() { if (!this.x) return; if (this.song.id === 'globe') { this.own('bells', .7); this.own('rub', .5, { at: .1 }); } else { this.all('clank', .35, { rate: 1.5 }); this.all('creak', .4); } }
  pop() { if (!this.x) return; if (this.song.id === 'nursery') this.own('plop', .7, { rate: wild(.2) }); else if (this.song.id === 'room') this.own('vac', .5, { rate: wild(.08) }); else this.all('tap', .5, { rate: .7 * wild(.2) }); }
  whistle(s = 1) { this.x && this.all('steam', .5, { rate: 1.5, to: .55, pan: -.6 * s, echo: 1.4 }); }
  tock() { this.x && this.all('tick', .6, { echo: .2 }); }
  // ---------- The signs ----------
  thud() { if (!this.x) return; this.all('low', .75, { rate: 1.15 }); this.all('chop', .45, { rate: .7 }); this.all('creak', .22, { at: .1, rate: 1.2 * wild(.1) }); }
  press() { this.x && this.all('tap2', .8, { rate: wild(.1), echo: .2 }); }
  snap() { if (!this.x) return; this.all('clank', .5, { rate: 1.4, pan: -.6 }); this.all('creak', .4, { at: .15, pan: -.6 }); }
  sway(p) { const t = this.x?.currentTime; if (!this.x || t - (this.last.sway || -9) < 1.4) return; this.last.sway = t; this.all('creak', .1 + .12 * p, { rate: 1.3 * wild(.2), pan: -.7, echo: .4, len: .4 }); }
}
