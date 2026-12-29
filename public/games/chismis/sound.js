// Real recordings, cut by docs/chismis/sound.py (sources in docs/chismis/sounds.md). For each: where it starts and how long it is, in seconds.
const CUTS = {"shut": [0.4, 0.84], "open": [1.36, 0.8], "psst1": [2.28, 0.65], "psst2": [3.05, 0.65], "psst3": [3.82, 0.65], "psst4": [4.59, 0.65], "gecko": [5.36, 3.1], "rooster": [8.58, 1.5], "crowd": [10.2, 2.8], "talk": [13.12, 7.0], "night": [20.24, 12.0]};
const KEY = 'chismis-muted';
let ctx, buf, skip = 0, muted = false, beds = null, chatter = 0;
const Audio = window.AudioContext || window.webkitAudioContext, free = !!Audio?.prototype.setSinkId;
try { muted = localStorage.getItem(KEY) === '1'; } catch {}

// Opening the speakers can hold up the whole page, sometimes for over a second, so it happens when the game loads and not in the first press:
// made without a device, which is instant, then given the speakers in the background. A browser that can't do that looks for the device first,
// which makes opening it quicker. Don't suspend() it here, it can stay silent.
function open(ahead) {
  if (ctx || !Audio) return;
  ctx = new Audio(ahead && free ? { sinkId: { type: 'none' } } : undefined); if (ahead && free) ctx.setSinkId('').catch(() => {});
  fetch(new URL('sfx.mp3', import.meta.url)).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then((b) => {
    const d = b.getChannelData(0), n = b.sampleRate * 0.25; let top = 0; // a click at 0.05 s shows how much silence the mp3 added
    for (let i = 0; i < n; i++) if (Math.abs(d[i]) > top) { top = Math.abs(d[i]); skip = i / b.sampleRate - 0.05; }
    buf = b; bed();
  }).catch(() => {});
}
if (free) setTimeout(open, 30, true); else (navigator.mediaDevices?.enumerateDevices?.() || Promise.resolve()).catch(() => {}).then(() => open(true));

// Two loops under everything: the night, and people talking, louder the more houses have heard.
function bed() {
  if (!buf || beds || ctx.state !== 'running') return;
  const loop = (name) => { const s = ctx.createBufferSource(), g = ctx.createGain(), [at, len] = CUTS[name]; s.buffer = buf; s.loop = true; s.loopStart = at + skip; s.loopEnd = at + skip + len; g.gain.value = 0; s.connect(g).connect(ctx.destination); s.start(0, at + skip); return g.gain; };
  beds = { night: loop('night'), talk: loop('talk') }; level();
}
function level() { if (beds) { const t = ctx.currentTime; beds.night.setTargetAtTime(muted ? 0 : 0.3, t, 0.4); beds.talk.setTargetAtTime(muted ? 0 : chatter * 0.4, t, 0.25); } }
document.addEventListener('visibilitychange', () => { if (beds) document.hidden ? ctx.suspend() : ctx.resume(); });

export const sound = {
  get muted() { return muted; },
  // Browsers only allow sound after a press, so this is called on the first one.
  wake() { open(false); if (ctx?.state === 'suspended') ctx.resume().then(bed); else if (ctx) bed(); },
  play(name, vol = 1, rate = 1, wait = 0) {
    if (muted || !buf || ctx.state !== 'running') return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), [at, len] = CUTS[name];
    s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(ctx.destination); s.start(ctx.currentTime + wait, at + skip, len);
  },
  talk(much) { chatter = much; level(); },
  mute(on) { muted = on; level(); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} },
};
