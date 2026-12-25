// Art: everything is cut paper drawn from flat shapes. Rooms are painted once to an offscreen sheet, then only copied each frame.
(() => {
  const R = window.RF,
    A = (R.art = {}),
    TAU = Math.PI * 2;
  const P = (A.P = {
    ink: '#2b1a3a',
    cream: '#fff4dd',
    kraft: '#d9a96c',
    wood: '#9a5f3c',
    wood2: '#7a4730',
    pink: '#e23c74',
    orange: '#ff8438',
    gold: '#ffc23d',
    teal: '#1a9a94',
    green: '#3a9d5d',
    leaf: '#1f6b4c',
    blue: '#4a86d8',
    violet: '#8a56c2',
    red: '#d63a3a',
    white: '#fffaf0',
  });
  A.PAPEL = ['#e23c74', '#ff8438', '#ffc23d', '#3a9d5d', '#1a9a94', '#4a86d8', '#8a56c2', '#fffaf0'];
  A.PNAME = [
    'color.pink',
    'color.orange',
    'color.yellow',
    'color.green',
    'color.teal',
    'color.blue',
    'color.purple',
    'color.white',
  ];
  const cache = {},
    path = s => cache[s] || (cache[s] = new Path2D(s));
  const SH = 'rgba(24,10,36,.3)',
    HI = 'rgba(255,255,255,.2)';
  // seeded wobble so straight cuts look scissored, not machined
  const wob = (a, b) => {
    const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return v - Math.floor(v) - 0.5;
  };
  // people are tinted shape by shape, so they can stand in front of the lights without a second full-screen pass
  let tint = null,
    tcache = {};
  A.setTint = k => {
    tint = k;
  };
  A.getTint = () => tint;
  const tc = f => {
    if (!tint || f[0] !== '#' || f.length !== 7) return f;
    const id = f + tint.id;
    if (tcache[id]) return tcache[id];
    const v = [1, 3, 5].map((i, j) => (parseInt(f.slice(i, i + 2), 16) * tint.v[j]) / 255),
      y = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11;
    return (tcache[id] = `rgb(${v.map(n => Math.round(n + (y - n) * (tint.g || 0)))})`);
  };
  A.flat = tc;
  // ---- paper. Two ways to cut a shape:
  // live, every frame: a flat fill, a small shadow and a light edge
  // rich, once, on a sheet that is kept: a soft shadow that grows with the height of the paper, light falling from
  // above, and a cut edge that is bright on top and dark underneath. A.rich(k, f) paints f that way, k pixels a unit.
  // soft: for people. No cut edges, and shadows only fall on what is already painted
  let rich = 0,
    soft = false;
  A.rich = (k, f, s = false) => {
    const o = rich,
      q = soft;
    rich = k;
    soft = s;
    try {
      f();
    } finally {
      rich = o;
      soft = q;
    }
  };
  A.isRich = () => rich;
  // the box around a path written as text, or around a shape made by B, C or poly
  const boxes = new WeakMap(),
    bounds = s => {
      const p = typeof s === 'string' ? path(s) : s;
      let b = boxes.get(p);
      if (!b && typeof s === 'string') {
        const n = (s.match(/-?\d*\.?\d+/g) || []).map(Number);
        let x0 = 1e9,
          x1 = -1e9,
          y0 = 1e9,
          y1 = -1e9;
        for (let i = 0; i + 1 < n.length; i += 2) {
          x0 = Math.min(x0, n[i]);
          x1 = Math.max(x1, n[i]);
          y0 = Math.min(y0, n[i + 1]);
          y1 = Math.max(y1, n[i + 1]);
        }
        boxes.set(p, (b = [x0, y0, x1, y1]));
      }
      return b;
    };
  const boxed = (p, x0, y0, x1, y1) => (boxes.set(p, [x0, y0, x1, y1]), p);
  // while a big sheet is painted strip by strip, shapes that miss the strip are left out
  let strips = false;
  const misses = (c, s, p) => {
    if (typeof s === 'string' && !/^[MLQCZ\d\s.,-]+$/.test(s)) return false; // its box is only a guess
    const b = bounds(s);
    if (!b) return false;
    const m = c.getTransform(),
      q = [
        m.a * b[0] + m.c * b[1],
        m.a * b[2] + m.c * b[1],
        m.a * b[0] + m.c * b[3],
        m.a * b[2] + m.c * b[3],
      ],
      pad = 40 * rich;
    return Math.max(...q) + m.e < -pad || Math.min(...q) + m.e > c.canvas.width + pad;
  };
  const cut = (c, s, p, f, d) => {
    if (strips && misses(c, s, p)) return;
    c.save();
    if (soft) c.globalCompositeOperation = 'source-atop';
    c.shadowColor = soft ? 'rgba(40,8,40,.3)' : 'rgba(14,4,32,.4)';
    c.shadowBlur = (1.5 + d * 2.1) * rich;
    c.shadowOffsetX = d * 0.55 * rich;
    c.shadowOffsetY = d * 1.25 * rich;
    c.fillStyle = tc(f);
    c.fill(p);
    c.restore();
    c.save();
    if (soft) {
      c.fillStyle = tc(f);
      c.fill(p);
    }
    c.clip(p);
    const b = bounds(s);
    if (b && b[3] - b[1] > 14) {
      const g = c.createLinearGradient(b[0], b[1], b[0] + (b[2] - b[0]) * 0.25, b[3]);
      g.addColorStop(0, 'rgba(255,246,224,.13)');
      g.addColorStop(0.45, 'rgba(255,246,224,0)');
      g.addColorStop(1, 'rgba(26,6,52,.2)');
      c.fillStyle = g;
      c.fillRect(b[0] - 4, b[1] - 4, b[2] - b[0] + 8, b[3] - b[1] + 8);
    }
    if (soft) return c.restore();
    const w = Math.min(2.4, 1.1 + d * 0.28);
    c.lineWidth = w;
    c.translate(-w * 0.3, -w * 0.42);
    c.strokeStyle = 'rgba(26,6,48,.26)';
    c.stroke(p);
    c.translate(w * 0.66, w * 0.9);
    c.strokeStyle = 'rgba(255,250,236,.2)';
    c.stroke(p);
    c.restore();
  };
  // mix two colours, #rrggbb each. dim and lit are the usual ways: towards night, towards lamplight
  const mixes = {};
  A.mixc = (a, b, t) => {
    const id = a + b + t;
    return (
      mixes[id] ||
      (mixes[id] =
        '#' +
        [1, 3, 5]
          .map(i => {
            const u = parseInt(a.slice(i, i + 2), 16),
              v = parseInt(b.slice(i, i + 2), 16);
            return Math.round(u + (v - u) * t)
              .toString(16)
              .padStart(2, '0');
          })
          .join(''))
    );
  };
  A.dim = (a, t = 0.25) => A.mixc(a, '#1d0f38', t);
  A.lit = (a, t = 0.25) => A.mixc(a, '#fff0cf', t);
  const Q = (A.Q = (c, s, f, d = 3) => {
    const p = typeof s === 'string' ? path(s) : s;
    if (d && rich && f[0] === '#' && f.length === 7) return cut(c, s, p, f, d);
    if (d) {
      c.save();
      c.translate(d * 0.7, d);
      c.fillStyle = SH;
      c.fill(p);
      c.restore();
    }
    c.fillStyle = tc(f);
    c.fill(p);
    if (d) {
      c.strokeStyle = HI;
      c.lineWidth = 1;
      c.stroke(p);
    }
  });
  const B = (A.B = (c, x, y, w, h, f, d = 3, j = 2) => {
    const p = new Path2D(),
      k = (a, b) => wob(a, b) * j;
    p.moveTo(x + k(x, y), y + k(y, x));
    p.lineTo(x + w + k(x + w, y), y + k(y, w));
    p.lineTo(x + w + k(w, h), y + h + k(h, w));
    p.lineTo(x + k(x, h), y + h + k(h, y));
    p.closePath();
    if (rich) boxed(p, x, y, x + w, y + h);
    Q(c, p, f, d);
  });
  const C = (A.C = (c, x, y, r, f, d = 3, ry) => {
    const p = new Path2D();
    p.ellipse(x, y, r, ry || r, 0, 0, TAU);
    if (rich) boxed(p, x - r, y - (ry || r), x + r, y + (ry || r));
    Q(c, p, f, d);
  });
  const L = (A.L = (c, s, k, w = 3, cap = 'round') => {
    c.strokeStyle = tc(k);
    c.lineWidth = w;
    c.lineCap = cap;
    c.lineJoin = 'round';
    c.stroke(typeof s === 'string' ? path(s) : s);
  });
  const X = (A.X = (c, s, x, y, sz, f, o = {}) => {
    c.save();
    c.translate(x, y);
    if (o.r) c.rotate(o.r);
    c.fillStyle = f;
    c.textAlign = o.a || 'center';
    c.textBaseline = 'middle';
    c.font = `${o.w || 800} ${sz}px ${o.f === 'h' ? 'Caveat,cursive' : o.f === 's' ? '"Sansita Swashed",serif' : 'Figtree,sans-serif'}`;
    c.fillText(s, 0, 0);
    c.restore();
  });
  const at = (c, x, y, s, f, r = 0) => {
    c.save();
    c.translate(x, y);
    if (r) c.rotate(r);
    c.scale(s, s);
    f();
    c.restore();
  };
  A.at = at;
  // something that never changes shape: painted once as rich paper, then stamped. (x, y, w, h) is the box f draws in
  let stamps = {};
  R.onlost.push(() => (stamps = {}));
  // to: where to put it, if that is somewhere else
  A.stamp = (c, id, x, y, w, h, f, tx = x, ty = y) => {
    const z = Math.min(2.2, Math.max(1, R.K * 1.15)),
      key = id + z.toFixed(1);
    let s = stamps[key];
    if (!s) {
      s = stamps[key] = R.keep(document.createElement('canvas'));
      s.width = Math.ceil(w * z);
      s.height = Math.ceil(h * z);
      const g = s.getContext('2d'),
        t = tint;
      tint = null;
      g.setTransform(z, 0, 0, z, -x * z, -y * z);
      A.rich(z, () => f(g));
      tint = t;
    }
    c.drawImage(s, tx, ty, w, h);
  };

  // ---- light: soft sprites made once, added on top ----
  let glows = {};
  R.onlost.push(() => (glows = {}));
  const glowPic = col => {
    if (glows[col]) return glows[col];
    const s = (glows[col] = R.keep(document.createElement('canvas')));
    s.width = s.height = 96;
    const g = s.getContext('2d'),
      k = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    k.addColorStop(0, col);
    k.addColorStop(0.35, col + '66');
    k.addColorStop(1, col + '00');
    g.fillStyle = k;
    g.fillRect(0, 0, 96, 96);
    return s;
  };
  A.glow = (c, x, y, r, col, a = 1) => {
    if (A.noglow) return;
    const o = c.globalCompositeOperation,
      ga = c.globalAlpha;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = ga * a;
    c.drawImage(glowPic(col), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = ga;
    c.globalCompositeOperation = o;
  };
  // the light under a lamp: strongest in the middle, with no edge anywhere. w: half as wide as it is at the bottom
  let beam = null;
  R.onlost.push(() => (beam = null));
  A.cone = (c, x, y, w, h, a) => {
    if (A.noglow) return;
    if (!beam) {
      beam = R.keep(document.createElement('canvas'));
      beam.width = beam.height = 128;
      const g = beam.getContext('2d');
      for (let j = 0; j < 128; j++) {
        const u = j / 127,
          r = 10 + 54 * u,
          k = g.createLinearGradient(64 - r, 0, 64 + r, 0),
          v = Math.min(1, u * 5) * (1 - u) ** 1.2;
        [0, 0.15, 0.35, 0.65, 0.85, 1].forEach((q, i) =>
          k.addColorStop(q, `rgba(255,222,150,${v * [0, 0.16, 0.8, 0.8, 0.16, 0][i]})`),
        );
        g.fillStyle = k;
        g.fillRect(64 - r, j, r * 2, 1);
      }
    }
    const o = c.globalCompositeOperation,
      ga = c.globalAlpha;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = ga * a;
    c.drawImage(beam, x - w * 1.3, y, w * 2.6, h);
    c.globalAlpha = ga;
    c.globalCompositeOperation = o;
  };
  // a lit window: warm, a little darker at the top and at the sides where the curtains hang, behind its own bars
  A.pane = (c, x, y, w, h) =>
    A.stamp(
      c,
      `pane${w},${h}`,
      0,
      0,
      w,
      h,
      g => {
        let k = g.createLinearGradient(0, 0, 0, h);
        k.addColorStop(0, '#d9964c');
        k.addColorStop(0.55, '#f7c871');
        k.addColorStop(1, '#ffdf98');
        g.fillStyle = k;
        g.fillRect(0, 0, w, h);
        k = g.createLinearGradient(0, 0, w, 0);
        [0, 0.24, 0.32, 0.68, 0.76, 1].forEach((q, i) =>
          k.addColorStop(q, `rgba(150,72,36,${[0.42, 0.24, 0, 0, 0.24, 0.42][i]})`),
        );
        g.fillStyle = k;
        g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(96,48,34,.85)';
        g.fillRect(w / 2 - 1.8, 0, 3.6, h);
        g.fillRect(0, h * 0.42, w, 3.4);
      },
      x,
      y,
    );
  // a soft shadow on the floor, painted once
  let shadow = null;
  R.onlost.push(() => (shadow = null));
  A.shade = (c, x, y, rx, ry, a) => {
    if (!shadow) {
      shadow = R.keep(document.createElement('canvas'));
      shadow.width = shadow.height = 64;
      const g = shadow.getContext('2d'),
        k = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      [0, 0.4, 0.7, 1].forEach((u, i) => k.addColorStop(u, `rgba(16,4,34,${[1, 0.72, 0.24, 0][i]})`));
      g.fillStyle = k;
      g.fillRect(0, 0, 64, 64);
    }
    const ga = c.globalAlpha;
    c.globalAlpha = ga * a;
    c.drawImage(shadow, x - rx, y - ry, rx * 2, ry * 2);
    c.globalAlpha = ga;
  };
  const LC = (A.LC = ['#ff5470', '#ffd24a', '#54d98a', '#56b4ff']);
  // a string of lights along a sagging line; mode 0 steady, 1 twinkle, 2 chase, 3 all together
  // All the glows of a string are one soft picture per group of bulbs that blink together, so a string costs two
  // copies instead of one for every bulb. Many small copies were the slowest thing in the house.
  let hung = {},
    nhung = 0;
  R.onlost.push(() => (hung = {}));
  // wires: [x1, y1, x2, y2, sag, bulbs, first colour]
  const hang = (id, wires) => {
    if (hung[id]) return hung[id];
    if (++nhung > 60) {
      hung = {};
      nhung = 1;
    }
    const wire = new Path2D(),
      at4 = [[], [], [], []];
    wires.forEach(([x1, y1, x2, y2, sag, n, k0]) => {
      const mx = (x1 + x2) / 2,
        my = (y1 + y2) / 2 + sag * 2;
      wire.moveTo(x1, y1);
      wire.quadraticCurveTo(mx, my, x2, y2);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n,
          v = 1 - u;
        at4[(i + k0) % 4].push([
          v * v * x1 + 2 * v * u * mx + u * u * x2,
          v * v * y1 + 2 * v * u * my + u * u * y2 + 3,
        ]);
      }
    });
    const all = at4.flat(),
      x = Math.min(...all.map(q => q[0])) - 20,
      y = Math.min(...all.map(q => q[1])) - 20;
    return (hung[id] = {
      wire,
      at4,
      x,
      y,
      w: Math.max(...all.map(q => q[0])) + 20 - x,
      h: Math.max(...all.map(q => q[1])) + 20 - y,
      glow: {},
      bulbs: at4.map(l => {
        const p = new Path2D();
        l.forEach(([bx, by]) => {
          p.moveTo(bx + 3.36, by);
          p.ellipse(bx, by, 3.36, 4.83, 0, 0, TAU);
        });
        return p;
      }),
    });
  };
  const lights = (c, h, on, mode) => {
    L(c, h.wire, '#33263f', 1.6);
    const ga = c.globalAlpha;
    if (!on) {
      c.fillStyle = '#5b5068';
      h.bulbs.forEach(p => c.fill(p));
      return;
    }
    // how many groups blink on their own: a chase needs all four colours, a twinkle two, the rest move together
    const n = mode === 2 ? 4 : mode === 1 ? 2 : 1,
      lum = [...Array(n).keys()].map(g => A.lum(g, mode));
    h.bulbs.forEach((p, k) => {
      c.fillStyle = LC[k];
      c.globalAlpha = ga * (0.5 + 0.5 * lum[k % n]);
      c.fill(p);
    });
    if (!A.noglow) {
      const op = c.globalCompositeOperation;
      c.globalCompositeOperation = 'lighter';
      for (let g = 0; g < n; g++) {
        const id = n + '-' + g;
        let s = h.glow[id];
        if (!s) {
          s = h.glow[id] = R.keep(document.createElement('canvas'));
          s.width = Math.ceil(h.w);
          s.height = Math.ceil(h.h);
          const q = s.getContext('2d');
          q.globalCompositeOperation = 'lighter';
          h.at4.forEach((l, k) => {
            if (k % n === g)
              l.forEach(([x, y]) => q.drawImage(glowPic(LC[k]), x - h.x - 19.3, y - h.y - 19.3, 38.6, 38.6));
          });
        }
        c.globalAlpha = ga * 0.5 * lum[g];
        c.drawImage(s, h.x, h.y, s.width, s.height);
      }
      c.globalCompositeOperation = op;
    }
    c.globalAlpha = ga;
  };
  A.string = (c, x1, y1, x2, y2, sag, n, on, mode = 1, k0 = 0) =>
    lights(c, hang(`${x1},${y1},${x2},${y2},${sag},${n},${k0}`, [[x1, y1, x2, y2, sag, n, k0]]), on, mode);
  A.lum = (i, mode) =>
    mode === 0
      ? 1
      : mode === 2
        ? (Math.floor(R.t * 5) + i) % 4
          ? 0.28
          : 1
        : mode === 3
          ? 0.55 + 0.45 * Math.sin(R.t * 3)
          : 0.62 + 0.38 * Math.sin(R.t * 2.4 + i * 1.9);
  A.bulb = (c, x, y, i, on, mode = 1, r = 4.2, col) => {
    col = col || LC[i % 4];
    const l = on ? A.lum(i, mode) : 0;
    c.fillStyle = on ? col : '#5b5068';
    c.globalAlpha = on ? 0.5 + 0.5 * l : 1;
    c.beginPath();
    c.ellipse(x, y, r * 0.8, r * 1.15, 0, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    if (on) A.glow(c, x, y, r * 4.6, col, 0.5 * l);
  };

  // ---- props ----
  const STAR = (r1, r2, n = 5, off = -Math.PI / 2) => {
    const a = [];
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? r2 : r1,
        t = off + (i * Math.PI) / n;
      a.push([Math.cos(t) * r, Math.sin(t) * r]);
    }
    return a;
  };
  const poly = a => {
    const p = new Path2D();
    a.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q)));
    p.closePath();
    if (rich)
      boxed(
        p,
        Math.min(...a.map(q => q[0])),
        Math.min(...a.map(q => q[1])),
        Math.max(...a.map(q => q[0])),
        Math.max(...a.map(q => q[1])),
      );
    return p;
  };
  const SP = STAR(100, 44);
  // parol parts: 0 to 9 half points, 10 centre, 11 and 12 tails
  A.PAROL = [...Array(10).keys()].map(i => {
    const tip = Math.floor(i / 2) * 2,
      left = i % 2 === 0,
      side = SP[(tip + (left ? 9 : 1)) % 10];
    return poly([SP[tip], side, [0, 0]]);
  });
  A.PAROL.push(poly(STAR(32, 32, 5)));
  A.PAROL.push(
    path('M-62 84 L-46 78 L-38 128 L-46 176 L-56 152 L-66 178 L-72 130 Z'),
    path('M62 84 L46 78 L38 128 L46 176 L56 152 L66 178 L72 130 Z'),
  );
  A.DEF = [0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 1, 4, 4];
  // the paper of a parol is painted once for each set of colours, and its light is a second picture that comes and goes
  let stars = [];
  R.onlost.push(() => (stars = []));
  const LIT = [1, 5, 2]; // how many parts blink on their own, for each way of blinking
  const part = (i, blink) => (blink === 1 ? (i > 9 ? -1 : (i / 2) | 0) : blink === 2 ? i % 2 : 0);
  const starPic = (cols, on, blink, s) => {
    const z = R.K * s > 1.3 ? 2.2 : R.K * s > 0.6 ? 1.2 : 0.6,
      id = cols + '/' + on + blink + z;
    let e = stars.find(q => q.id === id);
    if (e) return e;
    if (stars.length > 7) stars.shift().pics.forEach(p => (p.width = 0));
    const pic = f => {
      const p = R.keep(document.createElement('canvas')),
        g = p.getContext('2d');
      p.width = Math.ceil(260 * z);
      p.height = Math.ceil(400 * z);
      g.setTransform(z, 0, 0, z, 130 * z, 155 * z);
      f(g);
      return p;
    };
    const t = tint;
    tint = null;
    const paper = pic(g =>
      A.rich(z, () => {
        L(g, 'M0 -100 L0 -150', '#e8d9c0', 3);
        [11, 12, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach(i =>
          Q(g, A.PAROL[i], cols[i] == null || cols[i] < 0 ? '#ead9b6' : A.PAPEL[cols[i]], i > 9 ? 4 : 2),
        );
        L(g, poly(SP), '#8a5a36', 4);
        for (let i = 0; i < 10; i++) L(g, poly([SP[i], [0, 0]]), '#8a5a3699', 2);
      }),
    );
    const light = !on
      ? []
      : Array.from({ length: LIT[blink] }, (_, k) =>
          pic(g => {
            g.fillStyle = '#fff7d0';
            for (let i = 0; i < 13; i++) {
              const q = part(i, blink);
              if (cols[i] >= 0 && cols[i] != null && (q === k || q < 0)) g.fill(A.PAROL[i]);
            }
          }),
        );
    tint = t;
    e = { id, z, pics: [paper, ...light] };
    stars.push(e);
    return e;
  };
  A.parol = (c, x, y, s, cols, on, blink = 0) =>
    at(c, x, y, s, () => {
      cols = cols || A.DEF;
      if (!rich && !tint) {
        const e = starPic(cols, !!on, blink, s),
          ga = c.globalAlpha,
          put = p => c.drawImage(p, -130, -155, 260, 400);
        put(e.pics[0]);
        for (let k = 1; k < e.pics.length; k++) {
          const v =
            blink === 0
              ? 0.55 + 0.45 * Math.sin(R.t * 2.2)
              : blink === 1
                ? ((R.t * 4) | 0) % 5 === k - 1
                  ? 1
                  : 0.15
                : ((R.t * 2.4) | 0) % 2 === k - 1
                  ? 1
                  : 0.15;
          c.globalAlpha = ga * 0.42 * v;
          put(e.pics[k]);
        }
        c.globalAlpha = ga;
        if (on) A.glow(c, 0, 0, 170, '#ffb84a', 0.36);
        return;
      }
      L(c, 'M0 -100 L0 -150', '#e8d9c0', 3);
      [11, 12, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach(i => {
        const k = cols[i],
          f = k == null || k < 0 ? '#ead9b6' : A.PAPEL[k];
        Q(c, A.PAROL[i], f, i > 9 ? 4 : 2);
        if (on && k >= 0) {
          const g = (i / 2) | 0,
            v =
              blink === 0
                ? 0.55 + 0.45 * Math.sin(R.t * 2.2)
                : blink === 1
                  ? ((R.t * 4) | 0) % 5 === g || i > 9
                    ? 1
                    : 0.15
                  : ((R.t * 2.4) | 0) % 2 === i % 2
                    ? 1
                    : 0.15;
          c.save();
          c.globalAlpha = 0.42 * v;
          c.fillStyle = '#fff7d0';
          c.fill(A.PAROL[i]);
          c.restore();
        }
      });
      L(c, poly(SP), '#8a5a36', 4);
      for (let i = 0; i < 10; i++) L(c, poly([SP[i], [0, 0]]), '#8a5a3699', 2);
      if (on) A.glow(c, 0, 0, 170, '#ffb84a', 0.36);
    });
  A.star = (c, x, y, s, r = 0, on = 1) =>
    at(
      c,
      x,
      y,
      s,
      () => {
        Q(c, poly(STAR(30, 13)), P.gold, 4);
        L(
          c,
          poly([
            [0, -30],
            [0, 0],
            [-29, -9],
          ]),
          '#e09a1f',
          2,
        );
        L(c, 'M0 0 L18 24 M0 0 L-18 24 M0 0 L29 -9', '#e09a1f', 2);
        if (on) A.glow(c, 0, 0, 82, '#ffd24a', 0.8 * on);
      },
      r,
    );
  A.gift = (c, x, y, w, h, f, rb, tag) => {
    B(c, x, y, w, h, f);
    B(c, x + w / 2 - 5, y, 10, h, rb, 0, 1);
    B(c, x, y + h / 2 - 4, w, 8, rb, 0, 1);
    at(c, x + w / 2, y, 1, () => {
      Q(c, 'M0 0 Q-20 -22 -24 -6 Q-20 6 0 0 Q20 -22 24 -6 Q20 6 0 0 Z', rb, 2);
    });
    if (tag)
      at(c, x + w - 6, y + 8, 1, () => {
        Q(c, 'M0 0 L26 -8 L32 6 L6 16 Z', P.cream, 2);
        L(c, 'M11 6 L24 2', '#b9a98a', 1.5);
      });
  };
  A.heart = (c, x, y, s, f, d = 2) =>
    at(c, x, y, s, () => Q(c, 'M0 14 C-22 -4 -12 -18 0 -7 C12 -18 22 -4 0 14 Z', f, d));
  A.plate = (c, x, y, s = 1, food) =>
    at(c, x, y, s, () => {
      C(c, 0, 0, 24, P.white, 2, 7);
      if (food === 1) {
        C(c, 0, -5, 16, '#e0512c', 1, 7);
        L(c, 'M-10 -6 Q-4 -13 2 -6 T12 -6', '#f6b08a', 2.4);
        C(c, 4, -10, 3, '#b83a26', 0);
        C(c, -5, -9, 3, '#b83a26', 0);
      }
    });
  A.puto = (c, x, y, s = 1) =>
    at(c, x, y, s, () => {
      Q(c, 'M-34 4 Q0 -10 36 2 Q4 18 -34 4 Z', P.leaf, 2);
      B(c, -20, -8, 38, 7, '#6d3a9c', 2, 1);
      B(c, -16, -15, 36, 7, '#7d46b0', 2, 1);
      L(c, 'M-12 -18 L14 -19 M-4 -21 L8 -22', P.white, 3);
      C(c, 18, -12, 4, '#e8b04a', 1);
    });
  A.candle = (c, x, y, s = 1) =>
    at(c, x, y, s, () => {
      B(c, -7, -34, 14, 36, P.cream);
      C(c, 0, 3, 17, '#c98f3a', 2, 5);
      const f = Math.sin(R.t * 11) * 1.6;
      Q(c, 'M0 -58 Q9 -44 0 -36 Q-9 -44 0 -58 Z', P.orange, 0);
      A.glow(c, f, -46, 120, '#ff9a3c', 0.62);
    });

  // ---- tree ornaments: 16 kinds in a 40-unit box ----
  A.ORN = [
    'orn.ball',
    'orn.parol',
    'orn.candy',
    'orn.puto',
    'orn.mic',
    'orn.candle',
    'orn.gift',
    'orn.fork',
    'orn.box',
    'orn.heart',
    'orn.jeep',
    'orn.slipper',
    'orn.tarsier',
    'orn.cat',
    'orn.photo',
    'orn.key',
  ];
  A.orn = (c, k, x, y, col, s = 1) =>
    at(c, x, y, s, () => {
      const f = A.PAPEL[col] || P.pink;
      L(c, 'M0 -16 L0 -23', '#e8d9c0', 1.6);
      [
        () => {
          C(c, 0, 0, 15, f);
          C(c, -5, -5, 4, '#ffffff66', 0);
          B(c, -4, -18, 8, 5, P.gold, 1, 1);
        },
        () => {
          c.scale(0.17, 0.17);
          [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(i => Q(c, A.PAROL[i], i % 2 ? f : P.cream, 0));
          Q(c, A.PAROL[11], f, 0);
          Q(c, A.PAROL[12], f, 0);
        },
        () => {
          L(c, 'M4 18 L4 -8 Q4 -18 -6 -16 Q-12 -14 -11 -6', SH, 9);
          L(c, 'M3 16 L3 -9 Q3 -19 -7 -17 Q-13 -15 -12 -7', P.white, 8);
          c.setLineDash([5, 6]);
          L(c, 'M3 16 L3 -9 Q3 -19 -7 -17 Q-13 -15 -12 -7', f, 8, 'butt');
          c.setLineDash([]);
        },
        () => A.puto(c, 0, 8, 0.6),
        () => {
          B(c, -4, -2, 8, 20, P.ink, 2, 1);
          C(c, 0, -8, 10, f);
          L(c, 'M-8 -10 L8 -10 M-9 -5 L9 -5', '#ffffff77', 1.5);
        },
        () => {
          B(c, -6, -5, 12, 22, f, 2, 1);
          Q(c, 'M0 -19 Q6 -11 0 -6 Q-6 -11 0 -19 Z', P.orange, 0);
          A.glow(c, 0, -12, 22, '#ff9a3c', 0.7);
        },
        () => A.gift(c, -13, -9, 26, 22, f, P.cream),
        () => {
          L(c, 'M0 18 L0 0', f, 6);
          L(c, 'M-7 -15 L-7 -3 Q0 5 7 -3 L7 -15 M0 -15 L0 2', f, 4);
        },
        () => {
          B(c, -14, -6, 28, 20, P.kraft);
          Q(c, 'M-14 -6 L-20 -14 L-3 -12 L0 -6 Z M14 -6 L20 -14 L4 -12 L0 -6 Z', f, 1);
        },
        () => A.heart(c, 0, 0, 1.05, f, 3),
        () => {
          B(c, -19, -6, 38, 16, f);
          B(c, -15, -14, 28, 9, P.cream, 2, 1);
          [-10, 0, 9].forEach(v => B(c, v - 3.5, -4, 7, 5, '#26354f', 0, 1));
          C(c, -10, 11, 4.5, P.ink, 0);
          C(c, 11, 11, 4.5, P.ink, 0);
        },
        () => {
          Q(c, 'M-7 -14 Q8 -20 9 -2 Q11 18 0 18 Q-11 17 -8 0 Z', f);
          L(c, 'M1 -9 L-5 2 M1 -9 L7 1', P.cream, 2.6);
        },
        () => {
          C(c, 0, 6, 11, '#b98d62');
          C(c, -14, -11, 6, '#b98d62', 1);
          C(c, 14, -11, 6, '#b98d62', 1);
          C(c, 0, -5, 14, '#c79a6d', 2, 12);
          C(c, -6, -5, 6.4, P.gold, 0);
          C(c, 6, -5, 6.4, P.gold, 0);
          C(c, -6, -5, 2.6, P.ink, 0);
          C(c, 6, -5, 2.6, P.ink, 0);
          L(c, 'M-3 3 Q0 5 3 3', P.ink, 1.3);
          B(c, -9, 7, 18, 4, f, 0, 1);
        },
        () => {
          Q(c, 'M-13 -4 L-12 -18 L-4 -11 L4 -11 L12 -18 L13 -4 Q12 9 0 9 Q-12 9 -13 -4 Z', '#4b4152');
          C(c, -5, -3, 2.6, P.gold, 0);
          C(c, 5, -3, 2.6, P.gold, 0);
          L(c, 'M-3 3 L0 5 L3 3', P.cream, 1.2);
          B(c, -9, 8, 18, 4.5, f, 1, 1);
        },
        () => {
          B(c, -13, -15, 26, 31, P.white);
          B(c, -10, -12, 20, 18, f, 0, 1);
          A.heart(c, 0, -3, 0.4, P.white, 0);
        },
        () => {
          C(c, 0, -8, 9, f);
          C(c, 0, -8, 4, '#2b1a3a88', 0);
          B(c, -3, 0, 6, 19, f, 1, 1);
          B(c, 2, 9, 7, 4, f, 0, 1);
          B(c, 2, 15, 6, 4, f, 0, 1);
        },
      ][k]();
    });
  // tree kinds: pine, white tinsel, walis tingting
  A.TREES = ['tree.pine', 'tree.white', 'tree.broom'];
  A.tree = (c, x, y, s, kind = 0) =>
    at(c, x, y, s, () => {
      C(c, 6, 4, 96, 'rgba(24,10,36,.25)', 0, 12);
      Q(c, 'M-34 0 L-26 -40 L26 -40 L34 0 Z', [P.red, '#3f7fc0', P.orange][kind], 4);
      B(c, -10, -76, 20, 40, P.wood2);
      if (kind === 2) {
        for (let i = 0; i < 46; i++) {
          const u = i / 45,
            yy = -390 + u * 320,
            w = 12 + u * 118,
            k = wob(i, 3) * 26;
          L(
            c,
            poly([
              [0, yy + 34],
              [-w, yy + 44 + k * 0.4],
              [0, yy + 34],
            ]),
            i % 2 ? '#c89552' : '#a9743b',
            3,
          );
          L(
            c,
            poly([
              [0, yy + 34],
              [w, yy + 44 - k * 0.4],
              [0, yy + 34],
            ]),
            i % 2 ? '#b9843f' : '#d5a566',
            3,
          );
        }
        B(c, -5, -396, 10, 340, P.wood2, 2, 2);
        return;
      }
      const a = kind ? '#eef2f5' : '#2f8a5b',
        b = kind ? '#cfd9e3' : '#226d49';
      [
        [
          'M0 -210 L58 -160 L38 -158 L104 -98 L80 -98 L132 -52 Q0 -30 -132 -52 L-80 -98 L-104 -98 L-38 -158 L-58 -160 Z',
        ],
        [
          'M0 -312 L46 -262 L30 -260 L84 -200 L62 -200 L106 -150 Q0 -128 -106 -150 L-62 -200 L-84 -200 L-30 -260 L-46 -262 Z',
        ],
        [
          'M0 -400 L34 -356 L22 -354 L62 -300 L44 -300 L76 -252 Q0 -232 -76 -252 L-44 -300 L-62 -300 L-22 -354 L-34 -356 Z',
        ],
      ].forEach(([d], i) => {
        Q(c, d, a, 5);
        c.save();
        c.clip(path(d));
        c.fillStyle = b;
        c.beginPath();
        c.moveTo(0, -420);
        c.lineTo(-150, -420);
        c.lineTo(-150, 0);
        c.lineTo(-20 - i * 4, 0);
        c.closePath();
        c.fill();
        c.restore();
      });
    });
  A.treeLights = (c, x, y, s, on, mode) =>
    at(c, x, y, s, () =>
      lights(
        c,
        hang(
          'tree',
          [
            [-34, -330, 34, 20],
            [-52, -272, 52, 24],
            [-64, -218, 64, 24],
            [-88, -164, 88, 26],
            [-86, -118, 86, 26],
            [-112, -68, 112, 24],
          ].map(([a, yy, b, sg], i) => [a, yy, b, yy, sg / 2, 5 + i, i * 3]),
        ),
        on,
        mode,
      ),
    );
  // where the nine nights' ornaments hang
  A.NINE = [
    [-22, -306, 1, 0],
    [30, -272, 0, 2],
    [-34, -226, 3, 0],
    [38, -196, 4, 5],
    [0, -238, 5, 1],
    [-64, -136, 6, 0],
    [60, -118, 7, 2],
    [-6, -152, 8, 1],
    [-78, -74, 9, 0],
    [4, -92, 2, 0],
    [80, -70, 0, 4],
  ];

  // Muning the cat. She always knows which way the door is.
  A.cat = (c, x, y, o = {}) => {
    const t = R.t,
      w = o.walk ? Math.sin(t * 12) * 5 : 0;
    c.save();
    c.translate(x, y);
    c.scale((o.face || 1) * 0.95, 0.95);
    C(c, 0, 1, 30, 'rgba(24,10,36,.24)', 0, 5);
    const tail = new Path2D();
    tail.moveTo(-22, -16);
    tail.quadraticCurveTo(-46, -20, -42, -46 + Math.sin(t * 1.7) * 7);
    L(c, tail, '#4b4152', 8);
    if (o.sit) Q(c, 'M-24 0 Q-26 -40 4 -46 Q22 -40 20 0 Z', '#4b4152');
    else {
      Q(c, 'M-28 -10 Q-26 -34 4 -32 Q26 -32 24 -10 Z', '#4b4152');
      [-20, -10, 10, 19].forEach((k, i) => B(c, k - 3 + (i % 2 ? w : -w), -13, 7, 14, '#4b4152', 1, 1));
    }
    c.translate(o.sit ? 8 : 24, o.sit ? -56 : -36);
    Q(c, 'M-18 2 L-17 -24 L-7 -15 L7 -15 L17 -24 L18 2 Q15 15 0 15 Q-15 15 -18 2 Z', '#564b5e');
    const bl = (t * 0.3) % 1 < 0.04;
    if (bl) L(c, 'M-9 0 L-3 0 M5 0 L11 0', P.gold, 2);
    else {
      C(c, -5, -1, 3.8, P.gold, 0);
      C(c, 8, -1, 3.8, P.gold, 0);
      C(c, -4, -1, 1.6, P.ink, 0, 3);
      C(c, 9, -1, 1.6, P.ink, 0, 3);
    }
    L(c, 'M-1 6 L2 8 L5 6', P.cream, 1.5);
    c.restore();
  };
  // A door leaf, hinged on its left edge at (x, y = floor), 104 by 296. It swings away from us, so the far edge
  // gets shorter as well as narrower. k = [leaf, panel, edge] colours, turn = angle of the handle.
  A.leaf = (c, x, y, open, k, turn) => {
    const a = open * 1.36,
      w = 104 * Math.cos(a),
      far = 1 - 0.17 * Math.sin(a),
      // u across the leaf, v up from the floor, both 0 to 1
      at2 = (u, v) => {
        const s = 1 + (far - 1) * u;
        return [x + w * u, y - 296 * (0.52 + (v - 0.52) * s)];
      },
      quad = (u, v, u2, v2) => poly([at2(u, v), at2(u2, v), at2(u2, v2), at2(u, v2)]);
    Q(c, quad(0, 0, 1, 1), k[0], open ? 1 : 3);
    Q(c, quad(0.16, 0.57, 0.84, 0.92), k[1], 1);
    Q(c, quad(0.16, 0.1, 0.84, 0.5), k[1], 1);
    if (open > 0.03) {
      // the thickness of the wood shows once it is ajar
      const [ex, ey] = at2(1, 1),
        [, fy] = at2(1, 0),
        t = 7 * Math.sin(a);
      Q(
        c,
        poly([
          [ex, ey],
          [ex + t, ey + 1],
          [ex + t, fy - 1],
          [ex, fy],
        ]),
        k[2],
        0,
      );
    }
    const [hx, hy] = at2(0.87, 0.505);
    if (turn === undefined) C(c, hx, hy, 6.5 * Math.max(0.5, Math.cos(a)), P.gold, 2, 6.5);
    else at(c, hx, hy, 1, () => B(c, -9, -4, 18, 8, P.gold, 2, 1), turn);
  };
  A.door = (c, x, y, open = 0) => {
    B(c, x - 62, y - 306, 124, 308, P.wood2, 4);
    c.fillStyle = tc('#16284e');
    c.fillRect(x - 52, y - 296, 104, 297);
    if (open > 0.02) {
      // the street outside: night sky, the neighbours' roofs, light from the porch lamp on the step
      c.save();
      c.beginPath();
      c.rect(x - 52, y - 296, 104, 297);
      c.clip();
      c.fillStyle = tc('#37508c');
      c.fillRect(x - 52, y - 150, 104, 80);
      Q(
        c,
        poly([
          [x - 60, y - 92],
          [x - 14, y - 126],
          [x + 30, y - 92],
          [x + 60, y - 112],
          [x + 60, y - 40],
          [x - 60, y - 40],
        ]),
        '#274865',
        0,
      );
      B(c, x - 56, y - 44, 112, 48, '#6a7386', 0, 0);
      B(c, x - 40, y - 12, 84, 10, '#a9b0bd', 0, 1);
      c.restore();
      A.glow(c, x + 14, y - 270, 120, '#ffc661', 0.5 * open);
    }
    A.leaf(c, x - 52, y + 1, open, ['#b5673e', '#a3582f', '#7d3f22']);
  };
  // the whole photo, 320 by 200, in eight torn pieces; has(i) says which are found. S is cut out of it.
  A.photo = (c, has) => {
    const pic = () => {
      B(c, 0, 0, 320, 200, '#1b2f61', 0, 0);
      C(c, 38, 34, 15, '#fff1c4', 0);
      for (let i = 0; i < 9; i++) C(c, (i * 47) % 150, 12 + ((i * 31) % 70), 1.1, '#fff', 0);
      B(c, 96, 62, 224, 118, '#e2a567', 0, 0);
      Q(c, 'M70 64 L112 26 L330 26 L330 64 Z', '#a0483c', 2);
      B(c, 0, 176, 320, 30, '#6a7386', 0, 0);
      A.string(c, 76, 66, 318, 66, 7, 13, true, 0);
      A.parol(c, 198, 72, 0.24, A.DEF, true, 0);
      B(c, 268, 72, 10, 5, P.ink, 0);
      B(c, 267, 77, 12, 13, '#ffe9a8', 0);
      A.glow(c, 273, 88, 46, '#ffc661', 0.8);
      B(c, 124, 168, 164, 12, '#a9b0bd', 1);
      B(c, 118, 180, 176, 12, '#8f97a5', 1);
      A.cat(c, 48, 190, { sit: 1, face: 1 });
      A.person(c, 124, 200, 'Andoy', { s: 0.56, sit: 1, mood: 1, still: 1 });
      A.person(c, 200, 200, 'S', { s: 0.56, sit: 1, still: 1 });
      [252, 264, 282, 294].forEach((x, i) => C(c, x, 194, 5, i < 2 ? P.red : P.teal, 0, 3));
    };
    for (let i = 0; i < 8; i++) {
      const x = (i % 4) * 80,
        y = i > 3 ? 100 : 0,
        // torn edges: the same wobble on both sides of a tear, so the pieces fit
        e = (k, u, v) => (k ? wob(u, v) * 9 : 0),
        p = poly([
          [x, y],
          [x + 28, y + e(y, x, 1)],
          [x + 55, y + e(y, x, 2)],
          [x + 80, y],
          [x + 80 + e(x < 240, x + 80, y + 3), y + 35],
          [x + 80 + e(x < 240, x + 80, y + 4), y + 68],
          [x + 80, y + 100],
          [x + 55, y + 100 + e(!y, x, 2)],
          [x + 28, y + 100 + e(!y, x, 1)],
          [x, y + 100],
          [x + e(x, x, y + 4), y + 68],
          [x + e(x, x, y + 3), y + 35],
        ]);
      if (has(i)) {
        c.save();
        c.clip(p);
        pic();
        c.restore();
        L(c, p, '#fffaf0', 2.4);
      } else {
        c.save();
        c.setLineDash([5, 6]);
        L(c, p, '#2b1a3a44', 1.6);
        c.restore();
        X(c, '?', x + 40, y + 52, 30, '#2b1a3a44');
      }
    }
  };
  // what is on television: 1 cooking, 2 dancing, 3 a drama
  A.tv = (c, x, y, ch) => {
    c.save();
    c.beginPath();
    c.rect(x, y, 86, 66);
    c.clip();
    c.fillStyle = ['#4f97b0', '#e6a24a', '#6a3fa0', '#7a2f4a'][ch];
    c.fillRect(x, y, 86, 66);
    const t = R.t;
    if (ch === 1) {
      B(c, x + 26, y + 36, 34, 18, '#5c6070', 0);
      for (let i = 0; i < 3; i++)
        C(c, x + 34 + i * 9 + Math.sin(t * 3 + i) * 2, y + 28 - ((t * 9 + i * 7) % 20), 4, '#fff4dd', 0);
    } else if (ch === 2)
      for (let i = 0; i < 3; i++) {
        const h = Math.abs(Math.sin(t * 6 + i)) * 9;
        C(c, x + 20 + i * 23, y + 30 - h, 6, '#ffd9a8', 0);
        B(c, x + 14 + i * 23, y + 37 - h, 12, 18, A.PAPEL[i], 0);
      }
    else if (ch === 3) {
      B(c, x + 54, y + 10, 24, 56, '#ffe9a8', 0);
      C(c, x + 30, y + 30, 9, '#2b1a3a', 0);
      B(c, x + 20, y + 40, 21, 30, '#2b1a3a', 0);
    }
    c.restore();
  };
  // a torn piece of a photo, sticking out from wherever it was hidden
  A.scrap = (c, x, y, r) =>
    at(
      c,
      x,
      y,
      1,
      () => {
        Q(c, 'M-15 -11 L13 -12 L15 2 L9 4 L11 9 L3 8 L-1 12 L-7 9 L-14 11 Z', P.white, 3);
        c.fillStyle = tc('#24407a');
        c.fillRect(-11, -8, 21, 12);
        c.fillStyle = tc('#ffb347');
        c.fillRect(-11, -2, 9, 6);
      },
      r,
    );

  // ---- rooms (static layers). World is 2400 wide, floor at y 590 ----
  const grain = R.keep(document.createElement('canvas'));
  const fibre = () => {
    const N = 320;
    grain.width = grain.height = N;
    const g = grain.getContext('2d'),
      d = g.createImageData(N, N);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = 104 + Math.random() * 84;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 30;
    }
    g.putImageData(d, 0, 0);
    // cloudy patches, then loose fibres lying in every direction, wrapped so the tile has no seam
    const wrap = f =>
      [0, -N, N].forEach(a =>
        [0, -N, N].forEach(b => {
          g.save();
          g.translate(a, b);
          f();
          g.restore();
        }),
      );
    for (let i = 0; i < 16; i++) {
      const x = Math.random() * N,
        y = Math.random() * N,
        r = 26 + Math.random() * 50,
        k = i % 2 ? '255,255,255' : '40,30,60';
      wrap(() => {
        const q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, `rgba(${k},.07)`);
        q.addColorStop(1, `rgba(${k},0)`);
        g.fillStyle = q;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 150; i++) {
      const x = Math.random() * N,
        y = Math.random() * N,
        a = Math.random() * TAU,
        l = 5 + Math.random() * 16,
        bend = Math.random() * 8 - 4;
      wrap(() => {
        g.strokeStyle = i % 3 ? 'rgba(255,255,255,.13)' : 'rgba(40,20,60,.12)';
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + Math.cos(a) * l * 0.5 + bend,
          y + Math.sin(a) * l * 0.5 - bend,
          x + Math.cos(a) * l,
          y + Math.sin(a) * l,
        );
        g.stroke();
      });
    }
  };
  fibre();
  // the sala tree with its ornaments only changes once a night, so it is painted once and stamped
  let dk = '',
    dc;
  A.decked = (c, k) => {
    const z = Math.min(R.K * 1.1, 2),
      key = k + ':' + z.toFixed(2) + ':' + document.fonts.status;
    if (dk !== key) {
      dk = key;
      dc = dc || R.keep(document.createElement('canvas'));
      dc.width = (330 * z) | 0;
      dc.height = (400 * z) | 0;
      const g = dc.getContext('2d');
      g.setTransform(z, 0, 0, z, -820 * z, -210 * z);
      A.rich(z, () => {
        A.tree(g, 985, 586, 0.8, 0);
        at(g, 985, 586, 0.8, () =>
          A.NINE.slice(0, Math.min(11, k + (k > 7 ? 3 : k > 3 ? 1 : 0))).forEach(([x, y, i, col]) =>
            A.orn(g, i, x, y, col, 0.95),
          ),
        );
      });
    }
    c.drawImage(dc, 820, 210, 330, 400);
  };
  const X0 = (A.X0 = [0, 600, 1240, 1820, 2400]);
  let baked = [],
    making = [],
    bk = 0;
  A.bake = () => {
    const k = Math.min(R.K, 1.6);
    if (Math.abs(k - bk) < 0.06 && baked.length) return;
    bk = k;
    baked = [];
    making = [];
  };
  R.onsize.push(() => A.bake());
  R.onlost.push(() => {
    fibre();
    baked = [];
    making = [];
    dk = '';
    lit0 = { id: '' };
  });
  // paper grain over a finished sheet
  A.grain = (g, x = 0) => {
    g.setTransform(1, 0, 0, 1, -x, 0);
    g.fillStyle = g.createPattern(grain, 'repeat');
    g.globalCompositeOperation = 'overlay';
    g.globalAlpha = 0.9;
    g.fillRect(x, 0, g.canvas.width, g.canvas.height);
  };
  // a big sheet of rich paper, painted a strip at a time, so a slow phone never stops to wait for a whole street.
  // w, h: its size in pixels. z: pixels per unit. x0: where it starts. draw(g) paints everything, light(g) the light on it
  let desk = null;
  const OUTDOORS = 0.9; // how strongly the light works out on the street. The same everywhere, or the joins show
  R.onlost.push(() => (desk = null));
  // town: where it stands in the town, so the paper grain runs on from one street into the next
  A.sheet = ({ w, h, z, x0 = 0, town = 0, draw, light, grain = true }) => {
    const s = R.keep(document.createElement('canvas'));
    s.width = w;
    s.height = h;
    const out = s.getContext('2d'),
      step = Math.round(150 * z);
    let x = 0;
    const next = () => {
      x += step;
      if (x < w) return false;
      desk.forEach(d => (d.width = d.height = 1));
      return true;
    };
    return {
      s,
      // paints one strip. True when that was the last one
      step() {
        if (!desk) desk = [0, 1].map(() => document.createElement('canvas'));
        desk.forEach(d => {
          d.width = step;
          d.height = h;
        });
        const [a, b] = desk.map(d => d.getContext('2d')),
          o = strips;
        a.setTransform(z, 0, 0, z, -x0 * z - x, 0);
        strips = true;
        try {
          A.rich(z, () => draw(a));
        } finally {
          strips = o;
        }
        if (!grain) {
          out.drawImage(desk[0], x, 0);
          return next();
        }
        // grain and light only where there is paper, not on the holes the sky shows through
        b.fillStyle = '#000';
        b.fillRect(0, 0, step, h);
        b.drawImage(desk[0], 0, 0);
        A.grain(b, x + (Math.round(town * z) % 320));
        if (light) {
          b.setTransform(z, 0, 0, z, -x0 * z - x, 0);
          b.globalAlpha = OUTDOORS;
          light(b);
        }
        b.setTransform(1, 0, 0, 1, 0, 0);
        b.globalAlpha = 1;
        b.globalCompositeOperation = 'destination-in';
        b.drawImage(desk[0], 0, 0);
        out.drawImage(desk[1], x, 0);
        return next();
      },
    };
  };
  // the rooms indoors, one at a time: let go while he is far from home, painted again on the way back
  A.roomsReady = () => {
    if (!bk) A.bake();
    const i = [1, 2, 3].find(i => !baked[i]);
    if (i) roomStep(i);
    return !i;
  };
  A.roomsDrop = () =>
    [1, 2, 3].forEach(i => {
      [baked, making].forEach(l => {
        if (l[i]) l[i].s.width = 0;
        delete l[i];
      });
    });
  const roomStep = i => {
    const w = X0[i + 1] - X0[i] + 2,
      j =
        making[i] ||
        (making[i] = A.sheet({
          w: (w * bk) | 0,
          h: (720 * bk) | 0,
          z: bk,
          x0: X0[i],
          town: A.TOWNX.bahay + X0[i],
          draw: g => {
            A.ROOMS[i](g);
            A.roomShade(g, i);
          },
        }));
    if (!j.step()) return false;
    delete making[i];
    baked[i] = { s: j.s, w };
    return true;
  };
  A.room = (c, i) => {
    if (!bk) A.bake();
    if (!baked[i]) while (!roomStep(i));
    c.drawImage(baked[i].s, X0[i], 0, baked[i].w, 720);
  };
  // pictures for the word cards, 180 by 130. Built from the same drawings as the scenes, so new art shows up here too
  const sky = (c, a, b) => {
    c.fillStyle = a;
    c.fillRect(0, 0, 180, 130);
    c.fillStyle = b;
    c.fillRect(0, 104, 180, 26);
  };
  // the first room has the sky behind it, so its light is painted into the paper and not over the picture
  let lit0 = { id: '' };
  A.room0 = (c, lm) => {
    const id = lm.id + bk;
    if (lit0.id !== id || !baked[0]) {
      c.save();
      c.beginPath();
      c.rect(0, 0, 0, 0);
      c.clip();
      A.room(c, 0);
      c.restore();
      const b = baked[0],
        s = lit0.s || R.keep(document.createElement('canvas')),
        g = s.getContext('2d');
      s.width = b.s.width;
      s.height = b.s.height;
      g.fillStyle = '#000';
      g.fillRect(0, 0, s.width, s.height);
      g.drawImage(b.s, 0, 0);
      g.setTransform(bk, 0, 0, bk, 0, 0);
      g.globalAlpha = OUTDOORS;
      A.shine(g, lm, 0, b.w);
      g.globalAlpha = 1;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(b.s, 0, 0);
      lit0 = { id: lm.id + bk, s };
    }
    c.drawImage(lit0.s, 0, 0, baked[0].w, 720);
  };
  // the rooms between l and r, with the night sky behind the first one
  A.rooms = (c, l, r) => {
    if (l < 604) A.sky(c, l, Math.min(r, 610), A.TOWNX.bahay + l);
    for (let i = 0; i < 4; i++) if (A.X0[i] < r && A.X0[i + 1] > l) A.room(c, i);
  };
  A.WORD = {
    barkada: c => {
      sky(c, '#5fa79b', '#b5583f');
      ['Tonyang', 'Jepoy', 'Bok'].forEach((w, i) =>
        A.person(c, 42 + i * 48, 232, w, { s: 0.85, mood: 1, noshade: 1, face: i === 2 ? -1 : 1 }),
      );
    },
    parol: c => {
      sky(c, '#1d2f5c', '#1d2f5c');
      A.parol(c, 90, 64, 0.52, A.DEF, true, 0);
    },
    puto: c => {
      sky(c, '#f1c46c', '#9a5f3c');
      [52, 128].forEach(x => {
        B(c, x - 9, 8, 18, 74, '#c9a25a', 3);
        [28, 56].forEach(y => B(c, x - 11, y, 22, 4, '#a17a37', 0, 1));
      });
      A.puto(c, 90, 98, 1.5);
    },
    videoke: c => {
      sky(c, '#3a2560', '#251640');
      B(c, 34, 14, 112, 66, '#17121f', 4);
      B(c, 40, 20, 100, 54, '#15565a', 0);
      X(c, '98', 90, 48, 34, P.gold, { f: 's' });
      A.orn(c, 4, 90, 100, 0, 1.3);
    },
    ninong: c => {
      sky(c, '#5fa79b', '#b5583f');
      A.person(c, 62, 236, 'Andoy', { s: 0.9, mood: 1, noshade: 1 });
      A.person(c, 128, 206, 'Buchoy', { s: 1.25, mood: 1, noshade: 1, face: -1 });
    },
    aling: c => {
      sky(c, '#1c7f7a', '#0f5b57');
      A.person(c, 90, 258, 'Aling Nena', { s: 1, mood: 0.9, noshade: 1 });
    },
    brownout: c => {
      sky(c, '#0d1328', '#080c1c');
      A.candle(c, 90, 96, 1);
    },
    spaghetti: c => {
      sky(c, '#e9a07c', '#c9405f');
      A.plate(c, 90, 82, 2.5, 1);
    },
  };
  // one shape per lane, so the lanes can be told apart without their colours: circle, diamond, triangle
  A.lane = (c, i, x, y, r, f, d) => {
    if (!i) return C(c, x, y, r, f, d);
    const k = r * 1.2;
    Q(
      c,
      poly(
        i === 1
          ? [
              [x, y - k],
              [x + k, y],
              [x, y + k],
              [x - k, y],
            ]
          : [
              [x, y - k],
              [x + k * 1.05, y + k * 0.72],
              [x - k * 1.05, y + k * 0.72],
            ],
      ),
      f,
      d,
    );
  };
  A.wob = wob;
  A.poly = poly;
  A.path = path;
  A.STAR = STAR;
})();
