// Real recordings, cut by docs/stop-at-ten/sound.py. For each: where it starts and how long it is, in seconds.
const CUTS = {"tick": [0.4, 0.2], "tock": [0.68, 0.2], "push": [0.96, 0.3], "bell": [1.34, 2.0], "slip": [3.42, 0.7], "slap": [4.2, 0.2], "squeak": [4.48, 0.42], "tap": [4.98, 0.1], "lid": [5.16, 0.4], "good": [5.64, 1.2], "low": [6.92, 0.6], "gong": [7.6, 2.2]};
const KEY = 'stop-at-ten-muted';
let ctx, buf, skip = 0, muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch {}

export const sound = {
  get muted() { return muted; },
  // Browsers only allow sound after a press, so this is called on the first one.
  wake() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
    ctx = new Audio();
    fetch(new URL('sfx.mp3', import.meta.url)).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then((b) => {
      const d = b.getChannelData(0), n = b.sampleRate * 0.25; let top = 0; // a click at 0.05 s shows how much silence the mp3 added
      for (let i = 0; i < n; i++) if (Math.abs(d[i]) > top) { top = Math.abs(d[i]); skip = i / b.sampleRate - 0.05; }
      buf = b;
    }).catch(() => {});
  },
  play(name, vol = 1, rate = 1) {
    if (muted || !buf) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), [at, len] = CUTS[name];
    s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(ctx.destination); s.start(0, at + skip, len);
  },
  mute(on) { muted = on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} },
};
