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
  const tc = f => {
    if (!tint || f[0] !== '#' || f.length !== 7) return f;
    const id = f + tint.id;
    if (tcache[id]) return tcache[id];
    const v = [1, 3, 5].map((i, j) => (parseInt(f.slice(i, i + 2), 16) * tint.v[j]) / 255),
      y = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11;
    return (tcache[id] = `rgb(${v.map(n => Math.round(n + (y - n) * (tint.g || 0)))})`);
  };
  const Q = (A.Q = (c, s, f, d = 3) => {
    const p = typeof s === 'string' ? path(s) : s;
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
    Q(c, p, f, d);
  });
  const C = (A.C = (c, x, y, r, f, d = 3, ry) => {
    const p = new Path2D();
    p.ellipse(x, y, r, ry || r, 0, 0, TAU);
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
        c.globalAlpha = ga * 0.75 * lum[g];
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
    if (on) A.glow(c, x, y, r * 4.6, col, 0.75 * l);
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
  A.parol = (c, x, y, s, cols, on, blink = 0) =>
    at(c, x, y, s, () => {
      cols = cols || A.DEF;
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
      if (on) A.glow(c, 0, 0, 190, '#ffb84a', 0.55);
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

  // ---- people: paper puppets. S is only ever a person-shaped hole. ----
  const WHO = (A.WHO = {
    Andoy: { skin: '#d59a6a', hair: '#2a1c22', shirt: '#3f6fb5', pants: '#3a3550', cut: 0 },
    Jepoy: { skin: '#c08454', hair: '#1f171c', shirt: '#ff8438', pants: '#40506a', cut: 1 },
    Tonyang: { skin: '#e2b080', hair: '#3a2320', shirt: '#e23c74', pants: '#4b3a66', cut: 2 },
    Bok: { skin: '#b57a4c', hair: '#241a1e', shirt: '#3a9d5d', pants: '#5a4a3a', cut: 3 },
    'Aling Nena': { skin: '#cf9668', hair: '#6b5b62', shirt: '#8a56c2', pants: '#c9648a', cut: 4 },
    Buchoy: { skin: '#c98d5e', hair: '#20171b', shirt: '#ffc23d', pants: '#3f6fb5', cut: 1, s: 0.64 },
    Nene: { skin: '#dba877', hair: '#2d1d20', shirt: '#ff7aa8', pants: '#ff7aa8', cut: 2, s: 0.58 },
  });
  A.person = (c, x, y, who, o = {}) => {
    const hole = who === 'S',
      w = hole ? { cut: 5 } : WHO[who],
      t = R.t + (x || 0) * 0.01,
      wk = o.walk || 0,
      ph = Math.sin(t * 11) * wk,
      m = o.mood === undefined ? 0.3 : o.mood,
      face = o.face || 1,
      s = (o.s || 1) * (w.s || 1),
      f = k => (hole ? P.white : k),
      d = hole ? 0 : 3;
    c.save();
    c.translate(x, y - (o.hop || 0));
    const sq = o.q || 0;
    c.scale(s * face * (1 + sq * 0.07), s * (1 - sq * 0.09));
    if (!hole && !o.sit && !o.noshade) C(c, 0, 2, 38, 'rgba(24,10,36,.26)', 0, 7);
    const bob = wk ? Math.abs(Math.sin(t * 11)) * 5 : Math.sin(t * 2.1) * 1.3,
      slump = (1 - R.clamp(m, -1, 1)) * 0.045;
    [-1, 1].forEach(k => {
      c.save();
      c.translate(k * 13, -66);
      if (o.sit) {
        B(c, -9, -8, 46, 19, f(w.pants), d, 1);
        c.translate(30, 2);
        B(c, 0, 0, 17, 56, f(w.pants), d, 1);
        B(c, -2, 52, 28, 12, f('#2b2030'), d, 1);
      } else {
        c.rotate(k * ph * 0.5);
        B(c, -10, 0, 20, 58, f(w.pants), d, 1);
        B(c, -11, 54, 29, 12, f('#2b2030'), d, 1);
      }
      c.restore();
    });
    c.translate(0, -64 - bob);
    c.rotate(slump);
    const arm = (k, a) => {
      c.save();
      c.translate(k * 25, -66);
      c.rotate(a);
      B(c, -8, -4, 16, 50, f(w.shirt), d, 1);
      C(c, 0, 52, 8.5, f(w.skin), hole ? 0 : 2);
      if (o.hold && k > 0) o.hold(c);
      c.restore();
    };
    arm(-1, 0.16 - ph * 0.5 + (o.cheer ? 2.5 + Math.sin(t * 9) * 0.2 : 0));
    Q(
      c,
      w.cut === 4 || who === 'Nene'
        ? 'M-36 14 L-26 -72 Q0 -84 26 -72 L36 14 Z'
        : 'M-31 8 L-28 -72 Q0 -84 28 -72 L31 8 Z',
      f(w.shirt),
      d,
    );
    if (!hole) {
      c.fillStyle = 'rgba(24,8,44,.14)';
      c.fill(
        path(
          w.cut === 4 || who === 'Nene'
            ? 'M6 -80 Q18 -78 26 -72 L36 14 L10 14 Z'
            : 'M8 -80 Q20 -78 28 -72 L31 8 L8 8 Z',
        ),
      );
    }
    if (!hole && who === 'Andoy') {
      if (w.hood) {
        Q(c, 'M-24 -74 Q0 -52 24 -74 L20 -88 L-20 -88 Z', '#5f6a8c', 2);
        L(c, 'M-6 -62 L-8 -40 M6 -62 L8 -40', P.cream, 2.6);
        B(c, -17, -30, 34, 22, '#6b7699', 1, 1);
      } else {
        B(c, -31, -40, 62, 8, '#ffffff4d', 0, 1);
        B(c, -31, -24, 62, 8, '#ffffff4d', 0, 1);
        Q(c, 'M-11 -78 Q0 -68 11 -78 Q0 -84 -11 -78 Z', w.skin, 0);
      }
    }
    if (who === 'Jepoy') {
      c.save();
      c.scale(face, 1);
      A.X(c, '23', 0, -38, 25, '#fff4dd', { f: 's' });
      c.restore();
    }
    if (who === 'Bok') {
      B(c, -20, -56, 40, 58, '#ffffff22', 0, 1);
    }
    if (who === 'Tonyang') {
      A.heart(c, 0, -42, 0.7, '#ffd1e0', 0);
    }
    if (!hole && w.cut === 4)
      for (let i = 0; i < 6; i++) C(c, -18 + (i % 3) * 18, -52 + ((i / 3) | 0) * 28, 4, '#ffd9ec', 0);
    c.save();
    c.translate(0, -78);
    c.rotate((o.tilt || 0) + slump * 2.4 + (o.talk ? Math.sin(t * 9) * 0.025 : 0));
    B(c, -8, -12, 16, 18, f(w.skin), 0, 1);
    if (!hole) B(c, -8, -9, 16, 7, 'rgba(24,8,44,.2)', 0, 0);
    c.translate(0, -44);
    if (w.cut === 2) Q(c, 'M-40 -6 Q-42 48 -28 56 L28 56 Q42 48 38 -6 Z', f(w.hair), d);
    if (w.cut === 5) Q(c, 'M-37 -8 Q-40 30 -30 38 L28 38 Q38 30 36 -8 Z', f(''), 0);
    C(c, 0, 0, 36, f(w.skin), d, 35);
    C(c, -35, 5, 7, f(w.skin), hole ? 0 : 1);
    if (!hole) {
      C(c, -35, 6, 3.5, 'rgba(120,40,40,.28)', 0);
      c.save();
      c.beginPath();
      c.ellipse(0, 0, 36, 35, 0, 0, TAU);
      c.clip();
      c.fillStyle = 'rgba(24,8,44,.1)';
      c.beginPath();
      c.arc(-7, -9, 40, 0, TAU);
      c.rect(60, -60, -120, 120);
      c.fill('evenodd');
      c.restore();
    }
    Q(
      c,
      [
        'M-38 4 Q-46 -44 0 -44 Q44 -44 38 -6 Q26 -26 4 -22 Q-22 -20 -28 6 Z',
        'M-37 0 Q-42 -46 2 -44 Q42 -42 36 -10 L20 -26 L10 -14 L-2 -28 L-14 -14 L-28 -24 Z',
        'M-39 8 Q-46 -46 0 -45 Q46 -44 39 6 Q30 -26 0 -24 Q-26 -22 -39 8 Z',
        'M-36 -6 Q-40 -42 0 -43 Q40 -42 36 -8 Q0 -26 -36 -6 Z',
        'M-38 4 Q-44 -42 0 -42 Q44 -42 38 2 Q20 -24 -4 -22 Q-26 -20 -38 4 Z',
        'M-38 4 Q-46 -46 0 -46 Q46 -46 38 4 Z',
      ][w.cut],
      f(w.hair),
      d,
    );
    if (!hole) L(c, 'M-26 -26 Q-16 -38 0 -39', 'rgba(255,255,255,.2)', 4);
    if (w.cut === 4) C(c, -6, -46, 15, f(w.hair), d);
    if (w.cut === 0 && !hole) L(c, 'M-10 -43 Q-6 -56 4 -54 M4 -43 Q12 -54 18 -48', w.hair, 5);
    if (!hole) {
      const bl = (t * 0.37 + x * 0.13) % 1 < 0.035,
        hp = m > 0.75,
        e = P.ink;
      if (hp) L(c, 'M-6 2 Q-1 -5 4 2 M15 2 Q20 -5 25 2', e, 3.4);
      else if (bl || o.shut) L(c, 'M-6 2 L4 2 M15 2 L25 2', e, 3);
      else {
        const lk = o.look || 0;
        C(c, -1 + lk, 1, 3.9, e, 0, 5);
        C(c, 20 + lk, 1, 3.9, e, 0, 5);
        c.fillStyle = '#ffffffd0';
        c.fillRect(lk - 0.6, -2.4, 2, 2.2);
        c.fillRect(20.4 + lk, -2.4, 2, 2.2);
      }
      L(c, 'M9 4 Q14 8 9 9', 'rgba(120,50,40,.45)', 2);
      const b = Math.min(0, m) * 5;
      L(
        c,
        poly([
          [-8, -11 - b * 0.2],
          [5, -11 + b],
          [-8, -11 - b * 0.2],
        ]),
        w.hair,
        3,
      );
      L(
        c,
        poly([
          [14, -11 + b],
          [27, -11 - b * 0.2],
          [14, -11 + b],
        ]),
        w.hair,
        3,
      );
      c.fillStyle = '#e8587a44';
      c.beginPath();
      c.ellipse(-9, 12, 7, 4.5, 0, 0, TAU);
      c.ellipse(28, 12, 6, 4.5, 0, 0, TAU);
      c.fill();
      if (o.talk && Math.sin(t * 17) > 0) C(c, 10, 17, 5, '#7a2c3a', 0);
      else {
        const p = new Path2D();
        p.moveTo(2, 17 - m * 2);
        p.quadraticCurveTo(10, 17 + m * 9, 18, 17 - m * 2);
        L(c, p, '#7a2c3a', 3.2);
      }
      if (o.tear) {
        const u = (R.t * 0.55) % 1;
        c.globalAlpha = 1 - u;
        C(c, -3, 9 + u * 24, 3.4, '#8fd0ff', 0, 5);
        c.globalAlpha = 1;
      }
      if (o.hat) {
        Q(c, 'M-30 -30 L4 -88 L34 -26 Q0 -40 -30 -30 Z', [P.red, P.teal, P.gold][(o.hat - 1) % 3], 3);
        C(c, 4, -88, 8, P.white, 2);
      }
    }
    c.restore();
    arm(1, -0.16 + ph * 0.5 + (o.arm || 0) - (o.cheer ? 2.5 + Math.sin(t * 9 + 1) * 0.2 : 0));
    c.restore();
  };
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
    grain.width = grain.height = 160;
    const g = grain.getContext('2d'),
      d = g.createImageData(160, 160);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = 118 + Math.random() * 60;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 26;
    }
    g.putImageData(d, 0, 0);
    g.strokeStyle = '#ffffff12';
    for (let i = 0; i < 60; i++) {
      g.beginPath();
      const x = Math.random() * 160,
        y = Math.random() * 160;
      g.moveTo(x, y);
      g.lineTo(x + Math.random() * 18 - 9, y + Math.random() * 8 - 4);
      g.stroke();
    }
  };
  fibre();
  const floor = (c, x, w, a, b) => {
    B(c, x - 4, 540, w + 8, 190, a, 0, 0);
    c.save();
    c.globalAlpha = 0.5;
    for (let i = 0; i <= w / 60 + 2; i++) {
      const u = x + i * 60;
      L(
        c,
        poly([
          [u, 540],
          [u + (u - x - w / 2) * 0.4, 724],
          [u, 540],
        ]),
        b,
        2,
      );
    }
    [566, 604, 660].forEach(y =>
      L(
        c,
        poly([
          [x, y],
          [x + w, y],
          [x, y],
        ]),
        b,
        2,
      ),
    );
    c.restore();
    B(c, x - 4, 530, w + 8, 12, '#00000026', 0, 0);
  };
  const win = (c, x, y, w, h, capiz) => {
    B(c, x - 13, y - 13, w + 26, h + 26, P.wood, 4);
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#152752');
    g.addColorStop(1, '#3d5a94');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    c.fillStyle = '#fff';
    for (let i = 0; i < 12; i++) {
      c.globalAlpha = 0.4 + 0.4 * Math.abs(wob(i, 1));
      c.fillRect(x + w * (wob(i, 7) + 0.5), y + h * 0.6 * (wob(i, 9) + 0.5), 2.2, 2.2);
    }
    c.globalAlpha = 1;
    if (capiz) {
      c.fillStyle = '#fff6e033';
      for (let i = 0; i < w / 27; i++)
        for (let j = 0; j < 2; j++) c.fillRect(x + i * 27 + 2, y + h - 52 + j * 26 + 2, 23, 22);
      L(
        c,
        poly([
          [x, y + h - 54],
          [x + w, y + h - 54],
          [x, y + h - 54],
        ]),
        P.wood,
        6,
      );
    }
    L(
      c,
      poly([
        [x + w / 2, y],
        [x + w / 2, y + h],
        [x + w / 2, y],
      ]),
      P.wood,
      7,
    );
  };
  const ROOMS = [
    c => {
      // Labas
      const g = c.createLinearGradient(0, 0, 0, 560);
      g.addColorStop(0, '#13244f');
      g.addColorStop(0.7, '#37508c');
      g.addColorStop(1, '#6b7fb8');
      c.fillStyle = g;
      c.fillRect(-10, 0, 620, 560);
      c.fillStyle = '#fff';
      for (let i = 0; i < 46; i++) {
        c.globalAlpha = 0.35 + Math.abs(wob(i, 5));
        c.beginPath();
        c.arc((wob(i, 2) + 0.5) * 600, (wob(i, 4) + 0.5) * 300, 0.8 + Math.abs(wob(i, 6)) * 2, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;

      Q(c, 'M-10 420 Q80 330 190 400 Q300 330 420 410 L620 380 L620 560 L-10 560 Z', '#2c4a72', 4);
      [
        [40, 400, 90, 150],
        [150, 430, 70, 120],
        [236, 394, 84, 160],
      ].forEach(([x, y, w, h], i) => {
        B(c, x, y, w, h, ['#355c80', '#2f5476', '#3a6488'][i]);
        Q(
          c,
          poly([
            [x - 10, y + 2],
            [x + w / 2, y - 36],
            [x + w + 10, y + 2],
          ]),
          '#274865',
          3,
        );
        B(c, x + 14, y + 26, 18, 22, '#1d3a58', 0);
        B(c, x + w - 34, y + 26, 18, 22, '#1d3a58', 0);
      });
      B(c, 344, 120, 10, 440, '#5d4a44');
      B(c, 318, 146, 62, 7, '#5d4a44');
      L(
        c,
        'M-10 170 Q160 230 322 150 M-10 196 Q170 260 326 152 M-10 150 Q150 214 340 146 M376 150 Q470 190 620 120 M372 152 Q480 214 620 146',
        '#1c2440',
        2.4,
      );
      B(c, -10, 540, 620, 190, '#6a7386', 0, 0);
      B(c, -10, 556, 620, 6, '#868fa3', 0, 0);
      for (let i = 0; i < 5; i++) B(c, 10 + i * 128, 660, 70, 7, '#e9e2c8', 0);
      // sari-sari store
      B(c, 14, 300, 214, 250, '#3f8f86', 4);
      B(c, 30, 340, 182, 118, '#ffe6a6', 0);
      for (let i = 0; i < 9; i++) {
        const k = A.PAPEL[i % 7];
        B(c, 38 + i * 19, 344, 14, 24, k, 1);
        B(c, 38 + i * 19, 372, 14, 22, A.PAPEL[(i + 3) % 7], 1);
      }
      B(c, 34, 426, 174, 8, P.wood, 1);
      [44, 66, 90, 152, 176].forEach((x, i) => B(c, x, 400, 16, 26, A.PAPEL[(i * 2) % 7], 1));
      for (let i = 0; i < 10; i++)
        L(
          c,
          poly([
            [34 + i * 20, 340],
            [34 + i * 20, 458],
            [34 + i * 20, 340],
          ]),
          '#2a5f59',
          2,
        );
      B(c, 22, 458, 198, 14, P.wood);
      Q(c, 'M0 302 L18 262 L224 262 L242 302 Z', P.pink, 5);
      for (let i = 0; i < 6; i++)
        Q(
          c,
          poly([
            [10 + i * 38, 302],
            [24 + i * 32, 262],
            [40 + i * 32, 262],
            [29 + i * 38, 302],
          ]),
          P.cream,
          0,
        );
      B(c, 50, 268, 142, 28, P.cream, 2);
      X(c, 'Aling Nena', 121, 283, 20, P.ink, { f: 's' });
      // front of Andoy's house
      B(c, 404, 190, 210, 366, '#e2a567', 5);
      for (let i = 0; i < 9; i++)
        L(
          c,
          poly([
            [404, 226 + i * 38],
            [614, 226 + i * 38],
            [404, 226 + i * 38],
          ]),
          '#c98a4e',
          2,
        );
      Q(c, 'M376 198 L420 116 L640 116 L640 198 Z', '#a0483c', 6);
      for (let i = 0; i < 6; i++)
        L(
          c,
          poly([
            [402 + i * 40, 196],
            [436 + i * 36, 118],
            [402 + i * 40, 196],
          ]),
          '#87392f',
          3,
        );
      B(c, 474, 552, 134, 16, '#a9b0bd', 2);
      B(c, 500, 556, 82, 10, '#b5673e', 1);
      X(c, 'Tuloy', 541, 561, 9, P.cream);
      B(c, 424, 512, 34, 42, '#b5583c');
      Q(
        c,
        'M440 514 Q404 470 416 442 Q434 470 440 498 Q436 446 452 424 Q460 466 446 502 Q464 474 480 470 Q474 498 444 514 Z',
        P.green,
        3,
      );
    },
    c => {
      // Sala
      B(c, 596, -10, 650, 550, '#86c9b0', 0, 0);
      for (let i = 0; i < 17; i++) B(c, 604 + i * 38, 0, 13, 420, '#93d3ba', 0, 1);
      B(c, 596, 420, 650, 114, '#d9805a', 0, 0);
      B(c, 596, 412, 650, 10, P.cream, 2, 0);
      floor(c, 600, 640, '#c65f44', '#a84b34');
      win(c, 716, 150, 178, 196, 1);
      Q(c, 'M690 128 L744 128 Q742 250 700 372 L686 368 Z', P.pink, 4);
      Q(c, 'M920 128 L866 128 Q868 250 910 372 L924 368 Z', P.pink, 4);
      B(c, 678, 120, 254, 11, P.wood);
      B(c, 1130, 432, 110, 116, P.wood, 4);
      B(c, 1140, 446, 88, 40, P.wood2, 0);
      B(c, 1140, 494, 88, 40, P.wood2, 0);
      B(c, 1034, 150, 62, 74, P.cream, 3);
      B(c, 1034, 150, 62, 19, P.red, 0, 1);
      X(c, 'DISYEMBRE', 1065, 160, 9, '#fff');
      for (let i = 0; i < 28; i++) {
        c.fillStyle = '#b7a68b';
        c.fillRect(1040 + (i % 7) * 7.6, 175 + ((i / 7) | 0) * 11, 4, 4);
      }
      L(
        c,
        (() => {
          const p = new Path2D();
          p.arc(1072.5, 210, 7, 0, TAU);
          return p;
        })(),
        P.red,
        2.4,
      );
      B(c, 1112, 196, 56, 68, P.wood, 3);
      B(c, 1118, 202, 44, 56, '#cfe6ee', 0);
      X(c, 'Barkada', 1140, 251, 9, P.ink, { f: 's' });
      [
        [1128, 226],
        [1140, 222],
        [1152, 227],
      ].forEach(([x, y], i) => {
        C(c, x, y, 6, ['#c08454', '#e2b080', '#b57a4c'][i], 0);
        B(c, x - 6, y + 6, 12, 12, A.PAPEL[i], 0, 1);
      });
      B(c, 1184, 214, 44, 56, P.wood, 3);
      B(c, 1189, 219, 34, 46, '#6b4a3a', 0);
      B(c, 660, 440, 208, 74, '#c98a4e', 4);
      B(c, 648, 420, 24, 128, P.wood, 4);
      B(c, 856, 420, 24, 128, P.wood, 4);
      B(c, 676, 430, 86, 62, '#f2c14e', 3);
      B(c, 766, 430, 86, 62, '#f2c14e', 3);
      B(c, 672, 492, 184, 28, '#e8a93c', 3);
      [676, 846].forEach(x => B(c, x, 518, 10, 32, P.wood2));
    },
    c => {
      // Kusina
      B(c, 1236, -10, 590, 550, '#f4b48e', 0, 0);
      for (let i = 0; i < 15; i++)
        for (let j = 0; j < 3; j++)
          B(c, 1244 + i * 40, 420 + j * 40, 37, 37, (i + j) % 2 ? '#fdf0d8' : '#e6d3b4', 0, 1);
      floor(c, 1240, 580, '#8a9aa6', '#6f7f8c');
      win(c, 1650, 164, 130, 128);
      at(c, 1452, 232, 1, () => {
        C(c, -34, -58, 21, P.wood, 4, 32);
        B(c, -40, -32, 12, 122, P.wood, 3);
        L(c, 'M22 -90 L22 -50 M34 -90 L34 -50 M46 -90 L46 -50', P.wood, 7);
        Q(c, 'M16 -52 L52 -52 L42 -26 L42 90 L28 90 L28 -26 Z', P.wood, 3);
      });
      B(c, 1264, 226, 106, 324, '#e9eef0', 5);
      L(c, 'M1264 336 L1370 336', '#b7c0c6', 3);
      B(c, 1354, 262, 7, 48, '#9aa5ad', 1);
      B(c, 1354, 354, 7, 80, '#9aa5ad', 1);
      [
        [1284, 252, 0],
        [1306, 268, 2],
        [1282, 288, 4],
      ].forEach(([x, y, k]) => C(c, x, y, 6, A.PAPEL[k], 1));
      B(c, 1306, 366, 34, 40, P.white, 1);
      L(c, 'M1312 376 L1334 376 M1312 384 L1330 384 M1312 392 L1333 392', '#b7a68b', 2);
      B(c, 1664, 404, 156, 146, '#c0683f', 4);
      B(c, 1656, 394, 170, 14, '#efe7d8', 3);
      B(c, 1674, 420, 62, 120, '#a9562f', 2);
      B(c, 1746, 420, 62, 120, '#a9562f', 2);
      B(c, 1690, 380, 104, 15, '#4a4655', 2);
      [
        [1396, 0],
        [1590, 1],
      ].forEach(([x, k]) => {
        B(c, x, 420, 44, 64, k ? P.blue : P.pink, 3);
        B(c, x - 4, 484, 52, 11, k ? P.blue : P.pink, 3);
        B(c, x - 2, 494, 7, 56, k ? '#386cb2' : '#b82c5b', 1);
        B(c, x + 39, 494, 7, 56, k ? '#386cb2' : '#b82c5b', 1);
      });
      B(c, 1410, 460, 214, 13, '#fffaf0', 3);
      Q(
        c,
        'M1410 472 L1624 472 L1618 500 L1596 488 L1574 500 L1552 488 L1530 500 L1508 488 L1486 500 L1464 488 L1442 500 L1418 490 Z',
        '#e8587a',
        2,
      );
      B(c, 1426, 484, 10, 78, P.wood2);
      B(c, 1598, 484, 10, 78, P.wood2);
    },
    c => {
      // Kwarto
      B(c, 1816, -10, 600, 550, '#a99ad6', 0, 0);
      for (let i = 0; i < 40; i++)
        A.star(c, 1838 + (i % 8) * 76 + (((i / 8) | 0) % 2) * 38, 60 + ((i / 8) | 0) * 82, 0.16, 0, 0);
      floor(c, 1820, 580, '#b27a4e', '#966239');
      win(c, 1958, 150, 150, 160);
      B(c, 1852, 128, 74, 100, '#2e3f6e', 3);
      X(c, 'Tugtog', 1889, 158, 17, P.gold, { f: 's' });
      C(c, 1889, 206, 10, P.pink, 0);
      B(c, 1846, 440, 18, 114, P.wood, 3);
      B(c, 1858, 480, 264, 48, '#e9dfd0', 4);
      B(c, 1864, 450, 72, 34, P.white, 3);
      Q(c, 'M1930 470 L2126 474 L2126 532 L1926 530 Z', P.blue, 3);
      for (let i = 0; i < 4; i++) B(c, 1950 + i * 44, 474, 16, 56, '#6da0e6', 0);
      B(c, 2116, 462, 16, 92, P.wood, 3);
      B(c, 1866, 528, 254, 14, P.wood2, 2);
      B(c, 2150, 446, 74, 106, P.wood, 4);
      B(c, 2158, 462, 58, 36, P.wood2, 0);
      C(c, 2187, 480, 4, P.gold, 0);
      B(c, 2146, 438, 82, 10, P.wood2, 2);
      B(c, 2198, 398, 6, 40, '#c98f3a', 1);
      Q(c, 'M2180 400 L2188 366 L2214 366 L2222 400 Z', P.gold, 3);
      B(c, 2252, 210, 136, 344, '#c98a4e', 5);
      B(c, 2262, 222, 56, 316, '#b97a40', 2);
      B(c, 2324, 222, 56, 316, '#b97a40', 2);
      C(c, 2312, 390, 5, P.gold, 1);
      C(c, 2330, 390, 5, P.gold, 1);
    },
  ];
  // corners and ceilings fall into shadow, and each room gets a cut cardboard edge, like looking into a box
  const shade = (c, i) => {
    const a = X0[i],
      b = X0[i + 1],
      G = (x0, y0, x1, y1, st) => {
        const g = c.createLinearGradient(x0, y0, x1, y1);
        st.forEach(([k, q]) => g.addColorStop(k, `rgba(22,8,38,${q})`));
        return g;
      };
    if (i) {
      c.fillStyle = G(0, 0, 0, 150, [
        [0, 0.34],
        [1, 0],
      ]);
      c.fillRect(a, 0, b - a, 150);
      c.fillStyle = G(a, 0, a + 110, 0, [
        [0, 0.3],
        [1, 0],
      ]);
      c.fillRect(a, 0, 110, 720);
      c.fillStyle = G(b - 110, 0, b, 0, [
        [0, 0],
        [1, 0.3],
      ]);
      c.fillRect(b - 110, 0, 110, 720);
    }
    c.fillStyle = G(0, 470, 0, 541, [
      [0, 0],
      [1, 0.2],
    ]);
    c.fillRect(a, 470, b - a, 71);
    c.fillStyle = G(0, 541, 0, 590, [
      [0, 0.3],
      [1, 0],
    ]);
    c.fillRect(a, 541, b - a, 49);
    c.fillStyle = G(0, 600, 0, 730, [
      [0, 0],
      [1, 0.34],
    ]);
    c.fillRect(a, 600, b - a, 130);
    if (i) {
      c.fillStyle = '#d9b27c';
      c.fillRect(a - 1, 0, 9, 541);
      c.fillStyle = '#b98c55';
      for (let y = 0; y < 541; y += 7) c.fillRect(a + 1, y + wob(y, i) * 2, 5, 3);
      c.fillStyle = '#f0d4a4';
      c.fillRect(a - 1, 0, 1.6, 541);
      c.fillStyle = 'rgba(22,8,38,.35)';
      c.fillRect(a + 8, 0, 5, 541);
    }
  };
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
      A.tree(g, 985, 586, 0.8, 0);
      at(g, 985, 586, 0.8, () =>
        A.NINE.slice(0, Math.min(11, k + (k > 7 ? 3 : k > 3 ? 1 : 0))).forEach(([x, y, i, col]) =>
          A.orn(g, i, x, y, col, 0.95),
        ),
      );
    }
    c.drawImage(dc, 820, 210, 330, 400);
  };
  const X0 = (A.X0 = [0, 600, 1240, 1820, 2400]);
  let baked = [],
    bk = 0;
  A.bake = () => {
    const k = Math.min(R.K, 1.6);
    if (Math.abs(k - bk) < 0.06 && baked.length) return;
    bk = k;
    baked = [];
  };
  R.onsize.push(() => A.bake());
  R.onlost.push(() => {
    fibre();
    baked = [];
    dk = '';
  });
  A.room = (c, i) => {
    if (!bk) A.bake();
    if (!baked[i]) {
      const w = X0[i + 1] - X0[i] + 2,
        s = R.keep(document.createElement('canvas'));
      s.width = (w * bk) | 0;
      s.height = (720 * bk) | 0;
      const g = s.getContext('2d');
      g.setTransform(bk, 0, 0, bk, -X0[i] * bk, 0);
      ROOMS[i](g);
      shade(g, i);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = g.createPattern(grain, 'repeat');
      g.globalCompositeOperation = 'overlay';
      g.globalAlpha = 0.9;
      g.fillRect(0, 0, s.width, s.height);
      baked[i] = { s, w };
    }
    c.drawImage(baked[i].s, X0[i], 0, baked[i].w, 720);
  };
  // pictures for the word cards, 180 by 130. Built from the same drawings as the scenes, so new art shows up here too
  const sky = (c, a, b) => {
    c.fillStyle = a;
    c.fillRect(0, 0, 180, 130);
    c.fillStyle = b;
    c.fillRect(0, 104, 180, 26);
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
  A.poly = poly;
  A.path = path;
  A.STAR = STAR;
})();
