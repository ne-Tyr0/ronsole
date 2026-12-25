// Audio: plays the score on recorded instruments, the way people do. Nothing is on a grid and no pass repeats.
(() => {
  const R = window.RF,
    A = (R.A = {}),
    Z = R.score,
    BANK = R.BANK,
    rnd = (a, b) => a + Math.random() * (b - a),
    pick = a => a[(Math.random() * a.length) | 0];
  const gauss = s => s * (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
  A.VK = Z.VK;
  // ---- sample bank: fetched early, decoded after the first tap ----
  const ORDER = [
      'kalimba',
      'guitar',
      'perc',
      'piano',
      'bass',
      'glock',
      'strum',
      'harmonica',
      'violin',
      'cello',
      'recorder',
      'fm',
    ],
    raw = {},
    bank = {},
    waits = [];
  const get = n =>
    raw[n] ||
    (raw[n] = window.RF_SND // tools/bundle.py packs the sounds into the page itself
      ? Promise.resolve(Uint8Array.from(atob(RF_SND[n]), c => c.charCodeAt(0)).buffer)
      : fetch('snd/' + n + '.mp3', { priority: 'low' })
          .then(r => {
            if (!r.ok) throw 0;
            return r.arrayBuffer();
          })
          .catch(() => null));
  // the page's own code and letters come first: the sounds wait until the picture is up, or for the first tap
  addEventListener('load', () => setTimeout(() => ORDER.slice(0, 4).forEach(get), 300));
  const has = l => l.every(n => bank[n] !== undefined),
    settle = () => {
      for (let i = waits.length; i--;) if (has(waits[i][0])) waits.splice(i, 1)[0][1]();
    };
  A.need = l =>
    new Promise(r => {
      if (has(l)) r();
      else waits.push([l, r]);
    });
  // mp3 encoders add a little silence in front, and browsers differ on trimming it, so measure it once per file
  const decode = async (ctx, n) => {
    const b = await get(n);
    if (!b) return null;
    const buf = await ctx.decodeAudioData(b.slice(0)),
      d = buf.getChannelData(0),
      sr = buf.sampleRate,
      lim = Math.min(d.length, (sr * 0.6) | 0);
    let pk = 0;
    for (let i = 0; i < lim; i++) pk = Math.max(pk, Math.abs(d[i]));
    let i = 0;
    while (i < lim && Math.abs(d[i]) < pk * 0.06) i++;
    return { buf, sh: Math.max(-0.02, Math.min(0.12, i / sr - BANK[n].g - 0.003)) };
  };
  let x = null,
    G = null,
    timer = 0,
    song = null;
  const loadAll = async () => {
    for (const n of ORDER) {
      try {
        bank[n] = await decode(x, n);
      } catch (e) {
        bank[n] = null;
      }
      raw[n] = null;
      settle();
    }
  };

  // ---- the room: one graph for live sound, another for offline renders ----
  const PART = {
    gtr: [0.66, -0.2, 0.3],
    mel: [0.95, 0.06, 0.42],
    bass: [0.72, 0, 0.1],
    perc: [0.95, 0.14, 0.22],
    pad: [0.42, -0.32, 0.55],
    piano: [0.8, 0.26, 0.4],
    rond: [1.05, 0, 0.4],
    keys: [0.7, 0.22, 0.25],
    air: [0.5, -0.4, 0.7],
    kit: [0.85, 0.3, 0.35],
    fx: [0.9, 0, 0.35],
  };
  const graph = ctx => {
    const out = ctx.createGain(),
      glue = ctx.createDynamicsCompressor(),
      lim = ctx.createDynamicsCompressor(),
      air = ctx.createBiquadFilter(),
      rv = ctx.createConvolver(),
      wet = ctx.createGain(),
      hp = ctx.createBiquadFilter();
    glue.threshold.value = -20;
    glue.ratio.value = 2;
    glue.attack.value = 0.03;
    glue.release.value = 0.3;
    glue.knee.value = 12;
    lim.threshold.value = -3;
    lim.ratio.value = 20;
    lim.attack.value = 0.002;
    lim.release.value = 0.12;
    lim.knee.value = 0;
    air.type = 'highshelf';
    air.frequency.value = 6500;
    air.gain.value = 1.5;
    hp.type = 'highpass';
    hp.frequency.value = 180;
    const mus = ctx.createGain(),
      fx = ctx.createGain();
    mus.gain.value = 0.8;
    mus.connect(glue);
    glue.connect(air);
    air.connect(out);
    fx.connect(out);
    out.connect(lim);
    lim.connect(ctx.destination);
    // a small wooden room: a few early reflections, then a tail that loses its highs first
    const sr = ctx.sampleRate,
      n = (sr * 1.7) | 0,
      ir = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let y = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr,
          a = 0.14 + 0.8 * Math.min(1, t / 0.8);
        y += (1 - a) * (Math.random() * 2 - 1 - y);
        d[i] = t < 0.012 ? 0 : y * Math.exp(-t * 4.2) * (1 + 2 * a);
      }
      [0.013, 0.019, 0.027, 0.034, 0.046].forEach((t, k) => {
        d[((t + c * 0.0023 * (k + 1)) * sr) | 0] += (k % 2 ? -1 : 1) * (0.8 - k * 0.12);
      });
    }
    rv.buffer = ir;
    wet.gain.value = 0.5;
    wet.connect(hp);
    hp.connect(rv);
    rv.connect(mus);
    return { ctx, out, mus, fx, wet };
  };
  // Opening the speakers can hold up the whole page, sometimes for over a second, so it happens before the first tap: made without a
  // device, which is instant, then given the speakers in the background. A browser that can't do that looks for the device first, which
  // makes opening it quicker. x stays empty until the tap, so nothing plays before it. Don't suspend() the early one, it can stay silent.
  let early = null;
  const Ctx = window.AudioContext || window.webkitAudioContext,
    free = !!(Ctx && Ctx.prototype.setSinkId);
  const ahead = () => {
    if (x || early || !Ctx) return;
    try {
      const how = { latencyHint: 'interactive' };
      if (free) how.sinkId = { type: 'none' };
      early = { x: new Ctx(how) };
      if (free) early.x.setSinkId('').catch(() => {});
    } catch (e) {
      return;
    }
    setTimeout(() => {
      if (!x) early.G = graph(early.x);
    }, 60);
  };
  if (free) setTimeout(ahead, 30);
  else {
    const md = navigator.mediaDevices;
    (md && md.enumerateDevices ? md.enumerateDevices() : Promise.resolve()).catch(() => {}).then(ahead);
  }
  A.start = () => {
    if (x) {
      if (x.state === 'suspended' && !document.hidden) x.resume();
      return;
    }
    if (!Ctx) return;
    try {
      x = early ? early.x : new Ctx({ latencyHint: 'interactive' });
    } catch (e) {
      return;
    }
    G = (early && early.G) || graph(x);
    G.out.gain.value = R.S.mute ? 0 : 1;
    x.resume();
    loadAll();
    timer = setInterval(tick, 45);
  };
  A.now = () => (x && x.state === 'running' ? x.currentTime : performance.now() / 1000);
  A.mute = m => {
    R.S.mute = m ? 1 : 0;
    R.save();
    if (x) G.out.gain.setTargetAtTime(m ? 0 : 1, x.currentTime, 0.06);
  };
  document.addEventListener('visibilitychange', () => {
    if (x) document.hidden ? x.suspend() : x.resume();
  });

  // ---- one note ----
  const BOW = { violin: 0.09, cello: 0.13, harmonica: 0.05, recorder: 0.035 },
    TRIM = {
      guitar: 1,
      piano: 1.05,
      strum: 0.62,
      kalimba: 0.8,
      glock: 0.5,
      recorder: 0.62,
      harmonica: 0.7,
      fm: 0.75,
      violin: 0.78,
      cello: 0.85,
      bass: 1.05,
    };
  const voice = (g, ins, n, t, d, v, to, o = {}) => {
    const b = bank[ins],
      m = BANK[ins],
      c = g.ctx;
    if (!b) return;
    const s = c.createBufferSource(),
      a = c.createGain();
    s.buffer = b.buf;
    if (ins === 'perc') {
      const p = m.p[n];
      if (!p) return;
      a.gain.value = v * v * 0.9 + v * 0.1;
      s.playbackRate.value = (o.rate || 1) * rnd(0.985, 1.015);
      s.connect(a);
      a.connect(to);
      s.start(t, p[0] + b.sh, p[1]);
      return;
    }
    // nearest recording; if two are close, take turns
    let k = 0,
      bd = 99;
    m.n.forEach((q, i) => {
      const e = Math.abs(q[0] - n) + (q[0] < n ? 0.1 : 0) + Math.random() * 0.9;
      if (e < bd) {
        bd = e;
        k = i;
      }
    });
    const q = m.n[k],
      rate = 2 ** ((n - q[0] + (q[1] + (o.c || 0) + gauss(2.5)) / 100) / 12),
      bow = BOW[ins],
      lev = Math.pow(v, 1.25) * TRIM[ins],
      len = m.d / rate;
    d = Math.min(d, len - 0.12);
    if (bow && o.mel && d > 0.5 && Math.random() < 0.35) {
      s.playbackRate.setValueAtTime(rate * 0.982, t);
      s.playbackRate.linearRampToValueAtTime(rate, t + 0.09);
    } else s.playbackRate.value = rate;
    const at = bow ? bow * (d < 0.4 ? 0.5 : 1) : 0.002,
      rel = bow ? 0.16 : ins === 'piano' ? 0.22 : ins === 'guitar' ? 0.13 : 0.2,
      gn = a.gain;
    gn.setValueAtTime(0.0001, t);
    if (bow) {
      gn.linearRampToValueAtTime(lev * (o.swell ? 0.55 : 0.8), t + at);
      gn.linearRampToValueAtTime(lev, t + Math.max(at + 0.02, d * 0.45));
      gn.linearRampToValueAtTime(lev * 0.72, t + Math.max(at + 0.04, d));
    } else gn.linearRampToValueAtTime(lev, t + at);
    gn.setTargetAtTime(0.0001, t + d, rel / 2.2);
    s.connect(a);
    if (ins === 'guitar' || ins === 'piano' || ins === 'strum' || ins === 'fm') {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = Math.min(15000, 900 + 8500 * v * v + (n - 40) * 45);
      f.Q.value = 0.3;
      a.connect(f);
      f.connect(to);
    } else a.connect(to);
    s.start(
      t,
      Math.max(0, k * (m.d + m.g) + m.g + b.sh + (bow ? 0.04 : 0)),
      Math.min(len, d + rel * 3) * rate + 0.05,
    );
    s.onended = () => a.disconnect();
  };

  // ---- the performance: bars breathe, players drift a little, the bass sits back ----
  const perform = (p, t0) => {
    const bar = [0],
      rub = p.rub || 0;
    let w = 0;
    for (let i = 0; i <= p.bars; i++) {
      w = w * 0.7 + gauss(0.012);
      const k = i % 8;
      let r = 1;
      if (!p.tight) {
        r +=
          w +
          (k === 7 ? 0.045 : k === 0 ? -0.008 : k === 5 ? -0.014 : 0) +
          rub * [0.03, -0.02, -0.06, 0.07, 0, -0.05, 0.01, 0.13][k];
        if (i === p.bars - 1) r += 0.06;
      }
      bar.push(bar[i] + ((p.meter * 60) / p.bpm) * r);
    }
    const at = b => {
        b = Math.max(0, b);
        const i = Math.min(p.bars, Math.floor(b / p.meter));
        return bar[i] + (bar[i + 1] - bar[i]) * (b / p.meter - i);
      },
      drift = {},
      sc = p.tight ? 0.3 : 1;
    const L = p.o
      .slice()
      .sort((a, b) => a[0] - b[0])
      .map(([b, ins, n, d, v, part, o]) => {
        const q = drift[part] || (drift[part] = { v: 0, b: -9 });
        if (b - q.b > 0.9) {
          q.v = q.v * 0.75 + gauss(0.007);
          q.b = b;
        }
        const lay = part === 'bass' ? 0.01 : part === 'mel' ? 0.007 : 0,
          s = at(b);
        return {
          t: t0 + s + (q.v + gauss(0.0045) + lay) * sc,
          ins,
          n,
          d: at(b + (d || 0)) - s,
          v: v * (1 + gauss(0.055)),
          part,
          o,
        };
      })
      .sort((a, b) => a.t - b.t);
    return { L, end: t0 + bar[p.bars] };
  };
  const make = (name, key, pass) =>
    /^(home|roam|task|dark|tease)$/.test(name) ? Z[name](key, pass) : Z[name](pass);
  const channels = (g, mix = {}) => {
    const bus = g.ctx.createGain();
    bus.connect(g.mus);
    const ch = {};
    return {
      bus,
      ch,
      mix: m => (mix = m),
      get(part, pan) {
        const k = part + (pan || '');
        if (ch[k]) return ch[k].in;
        const [lv, pn, sd] = PART[part] || PART.mel,
          i = g.ctx.createGain(),
          p = g.ctx.createStereoPanner ? g.ctx.createStereoPanner() : g.ctx.createGain(),
          s = g.ctx.createGain();
        i.gain.value = lv * (mix[part] === undefined ? 1 : mix[part]);
        if (p.pan) p.pan.value = pan || pn;
        s.gain.value = sd;
        i.connect(p);
        p.connect(bus);
        p.connect(s);
        s.connect(g.wet);
        ch[k] = { in: i, part, lv };
        return i;
      },
    };
  };
  const tick = () => {
    if (!x || x.state !== 'running') return;
    chirp();
    if (!song) return;
    const T = x.currentTime,
      s = song;
    if (s.i >= s.L.length && !s.once && T > s.end - 1.2) {
      const q = perform(make(s.name, s.key, ++s.pass), s.end);
      s.L = q.L;
      s.end = q.end;
      s.i = 0;
      s.once = !!q.once;
    }
    while (s.i < s.L.length && s.L[s.i].t < T + 0.2) {
      const e = s.L[s.i++];
      if (e.t < T - 0.08 || s.off[e.part]) continue;
      voice(G, e.ins, e.n, Math.max(e.t, T), e.d, e.v, s.c.get(e.part, e.o && e.o.pan), e.o);
    }
  };
  const NEED = {
    home: ['guitar', 'kalimba'],
    sad: ['piano'],
    first: ['piano'],
    hang: ['piano'],
    credits: ['guitar'],
    roam: ['guitar', 'kalimba', 'bass', 'perc'],
    task: ['guitar', 'kalimba', 'bass', 'perc'],
    dark: ['guitar', 'kalimba', 'bass', 'perc'],
    tease: ['piano', 'bass'],
    videoke: ['fm', 'perc', 'bass', 'guitar', 'recorder'],
  };
  let want = 0,
    mix = {};
  // how tense things are, 0 to 1. The games raise it as they go; the next few bars are written to match.
  A.lv = 0;
  A.heat = v => (A.lv = v);
  A.play = (name, key, delay = 0.12) => {
    A.stop(name === 'videoke' ? 0.25 : name === 'task' ? 0.35 : 0.9);
    if (name !== 'roam') mix = {};
    A.lv = 0;
    if (!x) return;
    const id = ++want,
      go = () => {
        const t0 = x.currentTime + delay,
          p = make(name, key, 0),
          q = perform(p, t0);
        song = {
          name,
          key,
          pass: 0,
          L: q.L,
          end: q.end,
          i: 0,
          off: {},
          c: channels(G, mix),
          once: p.once,
          tr: p.tr || 0,
        };
        return t0;
      };
    if (has(NEED[name])) return go();
    song = { name, key, L: [], i: 0, end: 1e12, off: {}, once: 1 };
    A.need(NEED[name]).then(() => {
      if (id === want) go();
    });
  };
  A.home = key => {
    if (!(song && song.name === 'home' && song.key === key)) A.play('home', key);
  };
  A.drop = (...k) => {
    if (!song || !song.c) return;
    k.forEach(p => {
      song.off[p] = 1;
      Object.values(song.c.ch).forEach(c => {
        if (c.part === p) c.in.gain.setTargetAtTime(0.0001, x.currentTime, 0.35);
      });
    });
  };
  // who is in the room: turns parts up or down while the piece keeps going
  A.mix = (m, s = 0.7) => {
    mix = m;
    if (!song || !song.c || song.name !== 'roam') return;
    song.c.mix(m);
    Object.values(song.c.ch).forEach(c => {
      if (!song.off[c.part])
        c.in.gain.setTargetAtTime(c.lv * (m[c.part] === undefined ? 1 : m[c.part]), x.currentTime, s);
    });
  };
  // hold your breath: the whole band drops to v, and comes back with 1
  A.duck = (v, s = 0.05) => {
    if (song && song.c) song.c.bus.gain.setTargetAtTime(Math.max(0.0001, v), x.currentTime, s);
  };
  A.playing = () => song && song.name;
  A.stop = (fade = 0.8) => {
    want++;
    const s = song;
    song = null;
    if (x && s && s.c) {
      s.c.bus.gain.setTargetAtTime(0.0001, x.currentTime, fade / 3.2);
      setTimeout(() => s.c.bus.disconnect(), fade * 1000 + 2600);
    }
  };

  // ---- night air ----
  let amb = 0,
    nx = 0;
  A.ambient = on => {
    amb = on ? 1 : 0;
  };
  const chirp = () => {
    if (!amb || x.currentTime < nx) return;
    nx = x.currentTime + rnd(0.55, 1.5);
    const f = pick([4150, 4420, 4800]),
      t = x.currentTime + 0.05,
      p = x.createStereoPanner ? x.createStereoPanner() : x.createGain(),
      v = rnd(0.006, 0.016);
    if (p.pan) p.pan.value = rnd(-0.8, 0.8);
    p.connect(G.fx);
    for (let i = 0; i < 4; i++) {
      const o = x.createOscillator(),
        g = x.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t + i * 0.042);
      g.gain.linearRampToValueAtTime(v, t + i * 0.042 + 0.008);
      g.gain.linearRampToValueAtTime(0, t + i * 0.042 + 0.026);
      o.connect(g);
      g.connect(p);
      o.start(t + i * 0.042);
      o.stop(t + i * 0.042 + 0.03);
    }
  };

  // ---- sound effects, played on the same instruments and always in the song's key ----
  let fxc = null,
    noise = null;
  const PEN = [62, 64, 66, 69, 71, 74, 76, 78, 81];
  const VO = {
    Andoy: ['guitar', [57, 59, 62, 64, 66]],
    Jepoy: ['strum', [59, 62, 64, 66]],
    Bok: ['bass', [45, 47, 50, 52]],
    Tonyang: ['kalimba', [69, 71, 74, 76]],
    'Aling Nena': ['fm', [62, 64, 66, 69]],
    Buchoy: ['recorder', [81, 83, 86]],
    Nene: ['recorder', [83, 86, 88]],
  };
  const nz = (t, d, v, type, f, q = 1) => {
    if (!noise) {
      noise = x.createBuffer(1, x.sampleRate, x.sampleRate);
      const a = noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    const s = x.createBufferSource(),
      b = x.createBiquadFilter(),
      g = x.createGain();
    s.buffer = noise;
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b);
    b.connect(g);
    g.connect(G.fx);
    s.start(t, Math.random() * 0.5, d + 0.05);
    return b;
  };
  let pi = 4;
  A.sfx = (k, a) => {
    if (!x || x.state !== 'running' || R.S.mute) return;
    if (!fxc) {
      fxc = channels({ ctx: x, mus: G.fx, wet: G.wet });
    }
    const t = x.currentTime + 0.004,
      to = fxc.get('fx'),
      tr = (song && song.tr) || 0,
      V = (i, n, d, v, w = 0, o) => voice(G, i, i === 'perc' ? n : n + tr, t + w, d, v, to, o);
    (
      ({
        tap: () => {
          V('perc', 'tap' + (1 + ((Math.random() * 2) | 0)), 0, 0.42, 0, { rate: 1.5 });
        },
        step: () => V('perc', 'shd' + (1 + ((Math.random() * 2) | 0)), 0, 0.15, 0, { rate: 0.7 }),
        soft: () => nz(t, 0.05, 0.05, 'bandpass', 2400),
        paper: () => {
          const f = rnd(2600, 3600);
          nz(t, 0.1, 0.11, 'bandpass', f, 0.7);
          nz(t + 0.05, 0.09, 0.08, 'highpass', 4600);
          nz(t + 0.1, 0.06, 0.05, 'bandpass', f * 1.3, 0.7);
        },
        talk: () => {
          const [i, s] = VO[a] || VO.Andoy;
          V(i, pick(s), 0.07, i === 'recorder' ? 0.22 : i === 'fm' ? 0.26 : 0.34);
        },
        pop: () => {
          pi = R.clamp(pi + (Math.random() < 0.5 ? -1 : 1) * (1 + ((Math.random() * 2) | 0)), 2, 8);
          V('kalimba', PEN[pi], 0.5, 0.5);
        },
        good: () => {
          [69, 74, 78].forEach((n, i) => V('kalimba', n, 0.7, 0.55, i * 0.06));
          V('glock', 86, 0.9, 0.3, 0.14);
        },
        win: () => {
          [50, 57, 62, 66, 69, 74].forEach((n, i) => V('guitar', n, 1.8, 0.7 - i * 0.03, i * 0.032));
          [86, 90, 93].forEach((n, i) => V('glock', n, 1.2, 0.32, 0.16 + i * 0.09));
          V('perc', 'tree', 0, 0.34, 0.1);
        },
        star: () => {
          V('glock', a || 86, 1, 0.4);
          V('perc', 'tri', 0, 0.3);
        },
        bad: () => {
          V('bass', 39, 0.18, 0.6);
          V('guitar', 51, 0.09, 0.4, 0.015);
        },
        steam: () => {
          nz(t, 0.7, 0.07, 'highpass', 5200);
        },
        whoosh: () => {
          const b = nz(t, 0.34, 0.1, 'bandpass', 500, 0.8);
          b.frequency.exponentialRampToValueAtTime(2600, t + 0.22);
        },
        off: () => {
          const o = x.createOscillator(),
            g = x.createGain();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(118, t);
          o.frequency.exponentialRampToValueAtTime(24, t + 0.9);
          g.gain.setValueAtTime(0.05, t);
          g.gain.linearRampToValueAtTime(0, t + 0.95);
          const f = x.createBiquadFilter();
          f.type = 'lowpass';
          f.frequency.value = 420;
          o.connect(f);
          f.connect(g);
          g.connect(G.fx);
          o.start(t);
          o.stop(t + 1);
          V('perc', 'low1', 0, 0.8, 0.02, { rate: 0.7 });
        },
        buzz: () =>
          [0, 0.3].forEach(d => {
            const o = x.createOscillator(),
              g = x.createGain(),
              f = x.createBiquadFilter();
            o.type = 'square';
            o.frequency.value = 152;
            f.type = 'lowpass';
            f.frequency.value = 340;
            g.gain.setValueAtTime(0, t + d);
            g.gain.linearRampToValueAtTime(0.055, t + d + 0.012);
            g.gain.setValueAtTime(0.055, t + d + 0.17);
            g.gain.linearRampToValueAtTime(0, t + d + 0.19);
            o.connect(f);
            f.connect(g);
            g.connect(G.fx);
            o.start(t + d);
            o.stop(t + d + 0.2);
          }),
        msg: () => {
          V('glock', 81, 1, 0.42);
          V('glock', 90, 1.6, 0.5, 0.17);
        }, // the first two notes of S's tune
        knock: () =>
          [0, 0.36, 0.72].forEach((d, i) =>
            V('perc', 'knock', 0, [0.92, 0.85, 1][i], d + rnd(-0.012, 0.012), { rate: 0.62 }),
          ),
        door: () => {
          for (let i = 0; i < 26; i++) {
            const w = i * 0.052 + rnd(0, 0.02),
              b = nz(
                t + w,
                0.05,
                0.03 + 0.02 * Math.sin(i * 0.5),
                'bandpass',
                300 + i * 15 + rnd(-30, 30),
                9,
              );
            b.gain.value = 0;
          }
          V('perc', 'tap1', 0, 0.7, 0, { rate: 0.8 });
        },
        meow: () => {
          V('violin', 76, 0.16, 0.2, 0, { c: -30 });
          V('violin', 79, 0.24, 0.22, 0.11, { c: -40 });
          V('violin', 74, 0.12, 0.14, 0.3);
        },
        // somebody is about to look: ticks that hurry up
        tense: () => {
          [0, 0.17, 0.32, 0.45, 0.56, 0.65].forEach((w, i) =>
            V('perc', 'rim', 0, 0.3 + i * 0.08, w, { rate: 1.2 }),
          );
          V('cello', 51, 0.8, 0.5, 0, { swell: 1 });
        },
        peek: () => {
          [75, 76].forEach(n => V('violin', n, 1.1, 0.2, 0, { swell: 1 }));
          V('perc', 'low1', 0, 0.8, 0, { rate: 0.6 });
        },
        // something is hidden near here
        glint: () => {
          V('glock', 90, 0.8, 0.2);
          V('kalimba', 85, 0.6, 0.28, 0.12);
        },
        found: () => {
          [66, 71, 74, 78, 81].forEach((n, i) => V('kalimba', n, 0.8, 0.5, i * 0.075));
          V('perc', 'tree', 0, 0.26, 0.2);
          V('glock', 85, 1.4, 0.34, 0.42);
        },
        thump: () => V('perc', 'low1', 0, 0.55, 0, { rate: 0.8 }),
        clack: () => {
          V('perc', 'rim', 0, 0.5, 0, { rate: 0.8 });
          V('perc', 'tap1', 0, 0.5, 0.16, { rate: 0.9 });
        },
        latch: () => V('perc', 'tap2', 0, 0.36, 0, { rate: 0.7 }),
        strum: () => [50, 57, 62, 66].forEach((n, i) => V('guitar', n, 1.2, 0.5, i * 0.04)),
        hum: () => [74, 76, 78, 74].forEach((n, i) => V('harmonica', n, 0.5, 0.2, i * 0.5)),
        // a tricycle going by: a low rattle that comes and goes
        trike: () => {
          for (let i = 0; i < 44; i++) {
            const u = i / 44;
            nz(
              t + i * 0.062,
              0.05,
              0.003 + 0.05 * Math.sin(Math.PI * u) ** 2,
              'bandpass',
              130 + 70 * (1 - u),
              2.5,
            );
          }
        },
        heart: () => {
          V('perc', 'low1', 0, 0.8, 0, { rate: 0.55 });
          V('perc', 'low2', 0, 0.6, 0.22, { rate: 0.5 });
        },
      })[k] || (() => {})
    )();
    if (navigator.vibrate && R.S.buzz !== 0) {
      const h = {
        good: 12,
        win: [18, 40, 26],
        bad: 30,
        star: 14,
        buzz: [180, 120, 180],
        knock: [40, 300, 40, 300, 60],
        pop: 6,
      }[k];
      if (h)
        try {
          navigator.vibrate(h);
        } catch (e) {}
    }
  };
  const mid = n => {
    if (typeof n === 'number') return n;
    const m = /^([A-G])(#?)(\d)$/.exec(n);
    return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1);
  };
  A.live = () => !!x;
  A.note = (n, v = 0.6, i = 'kalimba') => {
    n = mid(n);
    if (x && x.state === 'running' && !R.S.mute) {
      if (!fxc) fxc = channels({ ctx: x, mus: G.fx, wet: G.wet });
      voice(G, i, n + ((song && song.tr) || 0), x.currentTime + 0.004, 1, v, fxc.get('fx'));
    }
  };

  // for checking a mix without speakers: renders a piece to a wav, optionally one part at a time
  A.render = async (name, key, sec, solo, pass = 0) => {
    const c = new OfflineAudioContext(2, sec * 44100, 44100),
      g = graph(c);
    for (const n of ORDER) if (!bank[n]) bank[n] = await decode(c, n);
    const ch = channels(g, name === 'roam' ? R.house.MIX[1] : {});
    let t = 0.1;
    while (t < sec) {
      A.lv = /^(task|dark)$/.test(name) ? Math.min(1, pass / 5) : 0; // as if the player were getting closer
      const p = make(name, key, pass++),
        q = perform(p, t);
      q.L.forEach(e => {
        if (e.t < sec - 0.1 && (!solo || e.part === solo))
          voice(g, e.ins, e.n, e.t, e.d, e.v, ch.get(e.part, e.o && e.o.pan), e.o);
      });
      if (p.once) break;
      t = q.end;
    }
    A.lv = 0;
    const b = await c.startRendering(),
      l = b.getChannelData(0),
      r = b.getChannelData(1),
      o = new Int16Array(l.length * 2);
    for (let i = 0; i < l.length; i++) {
      o[i * 2] = R.clamp(l[i], -1, 1) * 32767;
      o[i * 2 + 1] = R.clamp(r[i], -1, 1) * 32767;
    }
    return o;
  };
})();
