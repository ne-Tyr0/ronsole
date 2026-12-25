// Art for the town: the six places outside the house. Each place has up to three sheets that are painted once:
// far (sky and hills), mid (what stands behind the street) and main (the place itself). LIVE is what moves or glows.
// Positions are counted from the place's own left edge. People stand at y 590.
(() => {
  const R = window.RF,
    A = R.art,
    { P, Q, B, C, L, X, at, poly, glow } = A;
  // a steady dice: the same place looks the same every time it is painted
  const sd = (i, k = 1) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const ln = (c, pts, k, w = 3) => {
    const p = new Path2D();
    pts.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q)));
    L(c, p, k, w);
  };
  const hills = (c, w, y, k, seed, h = 60) => {
    const p = new Path2D();
    p.moveTo(-10, 560);
    p.lineTo(-10, y);
    for (let x = 0; x < w + 200; x += 200)
      p.quadraticCurveTo(x + 100, y - h * (0.4 + sd(x, seed)), x + 200, y - h * 0.3 * sd(x, seed + 1));
    p.lineTo(w + 210, 720);
    p.lineTo(-10, 720);
    Q(c, p, k, 3);
  };
  // a row of small houses far away. Returns their windows, so they can light up one by one
  const row = (c, w, y, wall, roof, dark, seed, s = 1) => {
    const win = [];
    for (let x = -30, i = 0; x < w; i++) {
      const bw = (70 + sd(i, seed) * 60) * s,
        bh = (70 + sd(i, seed + 1) * 70) * s,
        top = y - bh;
      if (c) {
        B(c, x, top, bw, bh + 120, wall[i % wall.length], 3);
        Q(
          c,
          sd(i, seed + 2) > 0.3
            ? poly([
                [x - 9 * s, top + 2],
                [x + bw / 2, top - 34 * s],
                [x + bw + 9 * s, top + 2],
              ])
            : poly([
                [x - 6 * s, top + 2],
                [x - 6 * s, top - 11 * s],
                [x + bw + 6 * s, top - 11 * s],
                [x + bw + 6 * s, top + 2],
              ]),
          roof,
          2,
        );
      }
      for (let k = 0; k < 2; k++) {
        const q = [x + bw * (0.2 + k * 0.42), top + 20 * s, 15 * s, 19 * s];
        if (c) B(c, ...q, dark, 0, 1);
        win.push(q);
      }
      x += bw + (6 + sd(i, seed + 3) * 26) * s;
    }
    return win;
  };
  const palm = (c, x, y, h, k, lean = 20) => {
    L(c, `M${x} ${y} Q${x + lean * 0.2} ${y - h * 0.5} ${x + lean} ${y - h}`, k, 11);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI,
        l = 74 + sd(i, x) * 20,
        ex = x + lean + Math.cos(a) * l,
        ey = y - h + Math.sin(a) * l * 0.5 + 24;
      Q(
        c,
        `M${x + lean} ${y - h} Q${(x + lean + ex) / 2} ${ey - 50} ${ex} ${ey} Q${(x + lean + ex) / 2} ${ey - 26} ${x + lean} ${y - h} Z`,
        k,
        0,
      );
    }
  };
  const pot = (c, x, y, k = '#b5583c', s = 1) =>
    at(c, x, y, s, () => {
      Q(
        c,
        'M0 -26 Q-34 -62 -22 -88 Q-6 -66 -2 -40 Q-6 -86 8 -104 Q16 -70 6 -40 Q22 -66 36 -70 Q30 -42 6 -24 Z',
        P.green,
        2,
      );
      Q(c, 'M-17 -30 L17 -30 L12 0 L-12 0 Z', k, 3);
      B(c, -19, -34, 38, 8, k, 1, 1);
    });
  // the ground you walk on: slabs, a kerb, the road with its patches and wet places
  const street = (A.street = (c, w, o = {}) => {
    const x0 = o.x || -10,
      k = o.walk || '#7f88a6',
      road = '#454c6b';
    c.fillStyle = k;
    c.fillRect(x0, 538, w - x0 + 10, 72);
    for (let r = 0; r < 3; r++) {
      const y0 = [538, 556, 580][r],
        y1 = [556, 580, 610][r],
        e = 74 + r * 8;
      for (let i = -1; i * e < w - x0 + e; i++) {
        const x = x0 + i * e + (r % 2) * 38,
          v = sd(i + r * 31, 6);
        c.fillStyle = v > 0.5 ? A.lit(k, (v - 0.5) * 0.24) : A.dim(k, (0.5 - v) * 0.36);
        c.fill(
          poly([
            [x, y0],
            [x + e, y0],
            [x + e - 6, y1],
            [x - 6, y1],
          ]),
        );
        c.strokeStyle = A.dim(k, 0.4);
        c.lineWidth = 1.2;
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,.12)';
        c.fillRect(x + 1, y0 + 1, e - 3, 1.4);
      }
    }
    const g = c.createLinearGradient(0, 538, 0, 572);
    g.addColorStop(0, 'rgba(14,4,36,.42)');
    g.addColorStop(1, 'rgba(14,4,36,0)');
    c.fillStyle = g;
    c.fillRect(x0, 538, w - x0 + 10, 34);
    // kerb stones
    for (let i = 0; i * 96 < w - x0 + 96; i++)
      B(c, x0 + i * 96, 606, 95, 15, i % 2 ? '#b3bacd' : '#a3abc2', 2, 0.4);
    const q = c.createLinearGradient(0, 620, 0, 725);
    q.addColorStop(0, A.dim(road, 0.3));
    q.addColorStop(0.3, road);
    q.addColorStop(1, A.dim(road, 0.4));
    c.fillStyle = q;
    c.fillRect(x0, 621, w - x0 + 10, 110);
    for (let x = x0 + 40; x < w; x += 170)
      Q(
        c,
        poly([
          [x, 672],
          [x + 84, 672],
          [x + 80, 681],
          [x - 5, 681],
        ]),
        '#d6cfae',
        0.4,
      );
    // puddles, for the lights to fall into
    (o.wet || []).forEach(([x, y, r]) => {
      C(c, x, y, r, '#2d3557', 0, r * 0.17);
      C(c, x - r * 0.1, y - 1, r * 0.82, '#53618f', 0, r * 0.12);
      C(c, x - r * 0.3, y - 3, r * 0.34, '#7f90bf', 0, r * 0.04);
    });
  });
  // corrugated roof between two corners
  const tin = (c, x, y, w, h, k, k2) => {
    const n = Math.round(w / 17),
      p = poly([
        [x - 16, y + h],
        [x + 14, y],
        [x + w - 14, y],
        [x + w + 16, y + h],
      ]);
    Q(c, p, k, 7);
    c.save();
    c.clip(p);
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = x + 14 + (w - 28) * u,
        b = x - 16 + (w + 32) * u;
      ln(
        c,
        [
          [a, y],
          [b, y + h],
        ],
        k2,
        5,
      );
      ln(
        c,
        [
          [a + 4.5, y],
          [b + 5.5, y + h],
        ],
        'rgba(255,245,225,.2)',
        2.2,
      );
    }
    // two sheets overlap halfway down
    c.fillStyle = 'rgba(14,4,36,.3)';
    c.fillRect(x - 20, y + h * 0.5, w + 40, 2.4);
    c.restore();
    B(c, x + 8, y - 5, w - 16, 9, A.lit(k, 0.12), 3, 0);
    B(c, x - 18, y + h - 3, w + 36, 8, A.dim(k, 0.16), 4, 0);
  };
  // the shade a roof or a balcony throws on the wall under it
  const eave = (c, x, y, w, h = 46) => {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(14,4,36,.52)');
    g.addColorStop(1, 'rgba(14,4,36,0)');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
  };
  // a window with a frame, a sill and curtains. The light behind it is drawn by lit()
  const wnd = (c, x, y, w, h, k = P.wood2, bars = 0) => {
    B(c, x - 11, y - 11, w + 22, h + 20, A.dim(k, 0.22), 4);
    B(c, x - 7, y - 7, w + 14, h + 13, k, 2);
    c.fillStyle = '#16244a';
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(150,180,240,.16)';
    c.fill(
      poly([
        [x + w * 0.1, y + h],
        [x + w * 0.46, y],
        [x + w * 0.68, y],
        [x + w * 0.32, y + h],
      ]),
    );
    B(c, x + w / 2 - 2, y, 4, h, k, 1, 0);
    B(c, x, y + h * 0.42, w, 4, k, 1, 0);
    if (bars)
      for (let i = 1; i < bars * 2; i++) B(c, x + (w * i) / bars / 2 - 1.2, y, 2.4, h, A.dim(k, 0.3), 1, 0);
    B(c, x - 14, y + h + 6, w + 28, 9, A.lit(k, 0.16), 4, 0.6);
  };
  const boards = (c, x, y, w, h, k, step = 26) => {
    for (let j = step; j < h; j += step) {
      ln(
        c,
        [
          [x, y + j],
          [x + w, y + j],
        ],
        k,
        2.4,
      );
      ln(
        c,
        [
          [x, y + j + 2.4],
          [x + w, y + j + 2.4],
        ],
        'rgba(255,245,225,.16)',
        1.3,
      );
    }
  };
  const door = (c, x, y, k, k2) => {
    B(c, x - 11, y - 222, 108, 222, A.dim(k2, 0.25), 4, 0.6);
    B(c, x, y - 210, 86, 212, k, 3, 0.6);
    [
      [12, -196, 28, 78],
      [46, -196, 28, 78],
      [12, -104, 62, 86],
    ].forEach(([a, b, w, h]) => {
      B(c, x + a, y + b, w, h, k2, 0, 0.6);
      B(c, x + a + 5, y + b + 5, w - 10, h - 10, A.lit(k, 0.1), 1.6, 0.6);
    });
    C(c, x + 74, y - 110, 5, P.gold, 1.4);
    B(c, x - 16, y - 2, 118, 10, '#b3bacd', 3, 0.6);
  };
  const lamp = (c, x, y = 545, top = 196) => {
    B(c, x - 5, top, 10, y - top, '#39415e', 4, 0.4);
    B(c, x - 9, y - 34, 18, 36, '#2f3652', 3, 0.4);
    B(c, x - 7, y - 40, 14, 6, '#59617f', 2, 0);
    L(c, `M${x} ${top + 6} Q${x} ${top - 16} ${x + 34} ${top - 14}`, '#39415e', 7);
    Q(
      c,
      `M${x + 20} ${top - 14} C${x + 22} ${top - 28} ${x + 54} ${top - 28} ${x + 58} ${top - 12} Z`,
      '#2a3150',
      3,
    );
  };
  const flags = (c, x1, y1, x2, y2, sag, n) => {
    const mx = (x1 + x2) / 2,
      my = (y1 + y2) / 2 + sag * 2;
    L(c, `M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`, '#d9cbb2', 1.6);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        v = 1 - u,
        x = v * v * x1 + 2 * v * u * mx + u * u * x2,
        y = v * v * y1 + 2 * v * u * my + u * u * y2;
      Q(
        c,
        poly([
          [x - 9, y],
          [x + 9, y],
          [x, y + 20],
        ]),
        A.PAPEL[i % 7],
        1,
      );
    }
  };
  // a mass of leaves: one cut shape, then rows of small leaves on it, lighter towards the top
  const leaves = (c, x, y, a, b, k, seed) => {
    const p = new Path2D(),
      n = 14;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2,
        q = 0.94 + sd(i % n, seed) * 0.12,
        px = x + Math.cos(t) * a * q,
        py = y + Math.sin(t) * b * q;
      if (!i) p.moveTo(px, py);
      else {
        const m = ((i - 0.5) / n) * Math.PI * 2;
        p.quadraticCurveTo(x + Math.cos(m) * a * 1.16, y + Math.sin(m) * b * 1.2, px, py);
      }
    }
    p.closePath();
    Q(c, p, k, 7);
    c.save();
    c.clip(p);
    for (let i = 0; i < (a * b) / 95; i++) {
      const px = x + (sd(i, seed + 3) * 2 - 1) * a,
        v = sd(i, seed + 4) * 2 - 1,
        py = y + v * b;
      at(
        c,
        px,
        py,
        0.8 + sd(i, seed + 5) * 0.5,
        () => {
          c.fillStyle = v < 0 ? A.lit(k, 0.06 - v * 0.16) : A.dim(k, v * 0.3);
          c.beginPath();
          c.moveTo(0, -8);
          c.quadraticCurveTo(7, 0, 0, 9);
          c.quadraticCurveTo(-7, 0, 0, -8);
          c.fill();
        },
        sd(i, seed + 6) * 6,
      );
    }
    c.restore();
  };
  A.leaves = leaves;
  const chair = (c, x, y, k) => {
    B(c, x - 24, y - 92, 48, 46, k, 3);
    [-12, 0, 12].forEach(d => B(c, x + d - 2.5, y - 86, 5, 32, '#00000022', 0, 0));
    B(c, x - 28, y - 48, 56, 9, k, 3);
    [-24, 18].forEach(d => B(c, x + d, y - 40, 7, 42, k, 2, 1));
  };
  const bear = (A.bear = (c, x, y, s) =>
    at(c, x, y, s, () => {
      C(c, 0, 22, 28, '#c98a5a', 3);
      C(c, -17, -34, 10, '#c98a5a', 2);
      C(c, 17, -34, 10, '#c98a5a', 2);
      C(c, 0, -16, 24, '#d69a6a', 2);
      C(c, -8, -18, 3, P.ink, 0);
      C(c, 8, -18, 3, P.ink, 0);
      C(c, 0, -8, 7, P.cream, 0, 5);
      A.heart(c, 0, 24, 0.8, P.pink, 0);
    }));

  // ---- things that drive by ----
  A.jeep = (c, x, y, s = 1, face = 1) =>
    at(c, x, y, s, () => {
      c.scale(face, 1);
      C(c, 0, 4, 190, 'rgba(12,8,30,.32)', 0, 12);
      Q(
        c,
        'M-176 -40 L-176 -142 Q-176 -156 -160 -156 L70 -156 L92 -104 L160 -96 Q178 -94 178 -76 L178 -30 L-176 -30 Z',
        '#d9dde6',
        5,
      );
      B(c, -178, -168, 262, 16, P.red, 3);
      for (let i = 0; i < 9; i++) B(c, -172 + i * 28, -164, 16, 7, A.PAPEL[(i * 2) % 7], 0, 1);
      B(c, -168, -92, 240, 26, P.teal, 1);
      for (let i = 0; i < 7; i++) A.star(c, -150 + i * 34, -79, 0.32, 0, 0);
      B(c, -168, -58, 338, 12, P.gold, 1);
      B(c, -168, -44, 338, 8, P.pink, 1);
      B(c, -166, -140, 224, 42, '#2a2547', 0, 1);
      // people on their way home, seen from the back of the seats
      ['#c08454', '#e2b080', '#b57a4c', '#d59a6a', '#c98d5e'].forEach((k, i) => {
        C(c, -140 + i * 42, -112, 13, k, 0);
        Q(
          c,
          `M${-154 + i * 42} -112 Q${-140 + i * 42} -134 ${-126 + i * 42} -112 Z`,
          ['#241a1e', '#3a2320'][i % 2],
          0,
        );
      });
      [-112, -58, -4].forEach(d => B(c, d, -140, 5, 42, '#d9dde6', 0, 0));
      Q(c, 'M66 -140 L82 -104 L64 -104 Z', '#2a2547', 0);
      C(c, 172, -72, 9, '#fff3c0', 1);
      A.parol(c, 126, -122, 0.16, A.DEF, true, 0);
      [-116, 116].forEach(d => {
        C(c, d, -26, 30, '#1d1830', 3);
        C(c, d, -26, 13, '#c9cfdb', 0);
      });
      glow(c, 200, -70, 110, '#fff0c0', 0.8);
    });
  A.trikeCar = (c, x, y, s = 1) =>
    at(c, x, y, s, () => {
      C(c, 0, 3, 116, 'rgba(12,8,30,.3)', 0, 9);
      Q(c, 'M-104 -34 L-104 -112 Q-102 -146 -66 -148 L-8 -148 Q6 -146 6 -130 L6 -34 Z', P.blue, 5);
      Q(c, 'M-90 -92 L-90 -116 Q-88 -134 -66 -134 L-14 -134 L-14 -92 Z', '#22305a', 0);
      B(c, -104, -82, 110, 10, P.gold, 1);
      X(c, 'PANGALAWANG', -49, -61, 11, P.cream);
      X(c, 'PAGKAKATAON', -49, -47, 11, P.cream);
      Q(c, 'M10 -60 Q34 -74 60 -64 L88 -58 L84 -44 L16 -42 Z', P.red, 3);
      L(c, 'M84 -56 L74 -100 L58 -106', '#c9cfdb', 6);
      C(c, 84, -76, 8, '#fff3c0', 1);
      [
        [-52, 20],
        [24, 24],
        [92, 24],
      ].forEach(([d, r]) => {
        C(c, d, -r, r, '#1d1830', 3);
        C(c, d, -r, r * 0.42, '#c9cfdb', 0);
      });
    });

  // ---- a small paper tag at a way out. It is only there when he is near: a is how much of it shows ----
  A.tag = (c, x, y, label, note, a) => {
    if (a <= 0.01) return;
    const sz = R.fs(22),
      q = R.fs(14);
    c.save();
    c.globalAlpha = a;
    c.font = `600 ${sz}px Caveat,cursive`;
    const w = c.measureText(label).width;
    c.font = `600 ${q}px Figtree,sans-serif`;
    const w2 = Math.max(w, note ? c.measureText(note).width : 0) + 28,
      h = sz + 12 + (note ? q + 5 : 0);
    c.translate(x, y + (1 - a) * 12);
    c.rotate(Math.sin(R.t * 1.4 + x) * 0.02 - 0.02);
    L(c, `M0 ${-h / 2 - 18} L0 ${-h / 2 + 4}`, '#d9cbb2', 1.6);
    Q(
      c,
      poly([
        [-w2 / 2 + 9, -h / 2],
        [w2 / 2, -h / 2 + 1],
        [w2 / 2 + 1, h / 2],
        [-w2 / 2, h / 2 - 1],
        [-w2 / 2, -h / 2 + 8],
      ]),
      '#fff1d2',
      3,
    );
    C(c, 0, -h / 2 + 5, 2.4, '#8a6a4a', 0);
    X(c, label, 0, note ? -q / 2 : 1, sz, P.ink, { f: 'h' });
    if (note) {
      c.font = `600 ${q}px Figtree,sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#7a6480';
      c.fillText(note, 0, h / 2 - q / 2 - 5);
    }
    c.restore();
  };
  // ---- what stands where two streets meet, so the join never shows: a tree with its feet in the pavement ----
  const SEAM = [
    null, // the gate of the fair does it
    { k: ['#1f4a58', '#255a5c', '#1b4150', '#2b6662'], t: '#45384e', h: 30 },
    { k: ['#6b2f62', '#2a5f5c', '#a83f7c', '#255450'], t: '#46384e', h: 60, x: 96 },
  ];
  A.seam = (c, x, i) => {
    if (!SEAM[i]) return;
    x -= SEAM[i].x || 0;
    A.stamp(c, 'seam' + i, x - 190, 90, 380, 480, g => {
      const { k, t, h } = SEAM[i];
      Q(
        g,
        `M${x - 34} 556 Q${x - 14} 470 ${x - 22} ${330 + h} L${x + 20} ${330 + h} Q${x + 14} 470 ${x + 38} 556 Q${x} 548 ${x - 34} 556 Z`,
        t,
        5,
      );
      L(
        g,
        `M${x - 6} ${350 + h} Q${x} 450 ${x - 12} 546 M${x + 8} ${350 + h} Q${x + 6} 460 ${x + 16} 544`,
        A.dim(t, 0.4),
        2.6,
      );
      [
        [-84, 268, 92, 62, 0],
        [82, 256, 96, 66, 1],
        [-4, 206, 118, 78, 2],
        [-46, 306, 74, 44, 3],
        [52, 310, 80, 42, 0],
      ].forEach(([a, b, w, q, j], n) => A.leaves(g, x + a, b + h, w, q, k[j % 4], n + i * 7));
      for (let j = 0; j < 12; j++)
        L(
          g,
          `M${x - 48 + j * 9} 556 q${(j % 5) - 2} -12 ${((j * 7) % 13) - 6} -20`,
          j % 2 ? '#28655a' : '#1d4a4c',
          2.6,
        );
    });
  };
  // ---- paper closing over the picture from both sides. u: 0 open, 1 shut ----
  A.flaps = (c, w, h, u) => {
    if (u <= 0.001) return;
    const S = h / 720;
    [['#1b2a5c', 1.04]].forEach(([k, m], j) => {
      const e = R.clamp(u * m * 1.04 - j * 0.045 * (1 - u), 0, 1.06) * (w / 2 + 26 * S);
      if (e <= 0) return;
      [0, 1].forEach(side => {
        const p = new Path2D(),
          q = new Path2D(),
          X0 = v => (side ? w - v : v);
        p.moveTo(X0(-20), -10);
        q.moveTo(X0(-20), -10);
        for (let i = 0; i <= 16; i++) {
          const y = (i / 16) * (h + 20) - 10,
            v = e + (sd(i, 7 + j * 3 + side) - 0.5) * 20 * S;
          p.lineTo(X0(v), y);
          q.lineTo(X0(v + (4 + sd(i, 9 + j) * 7) * S), y);
        }
        p.lineTo(X0(-20), h + 10);
        q.lineTo(X0(-20), h + 10);
        c.save();
        c.translate((side ? -5 : 5) * S, 5 * S);
        c.fillStyle = 'rgba(8,4,26,.3)';
        c.fill(q);
        c.restore();
        // the torn edge shows the white inside of the paper
        c.fillStyle = '#fff1d6';
        c.fill(q);
        c.fillStyle = k;
        c.fill(p);
      });
    });
  };
  // ---- light rain: one stroke for each drop, and rings where they land on the road ----
  A.rain = (c, l, r) => {
    const n = Math.min(110, ((r - l) / 11) | 0);
    if (n < 1) return;
    c.save();
    c.strokeStyle = 'rgba(200,216,255,.3)';
    c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const u = (R.t * (1.1 + sd(i, 3) * 0.5) + sd(i, 5)) % 1,
        x = l + ((sd(i, 7) + ((R.t * 0.07) % 1)) % 1) * (r - l) - u * 40,
        y = u * 640 - 20,
        h = 18 + sd(i, 9) * 14;
      if (x < l) continue;
      c.moveTo(x, y);
      c.lineTo(x - h * 0.16, y + h);
    }
    c.stroke();
    c.lineWidth = 1.2;
    for (let i = 0; i < n / 7; i++) {
      const u = (R.t * 1.3 + sd(i, 11)) % 1,
        k = Math.floor(R.t * 1.3 + sd(i, 11));
      c.globalAlpha = (1 - u) * 0.6;
      c.beginPath();
      c.ellipse(l + sd(i + k, 13) * (r - l), 632 + sd(i + k, 17) * 74, 3 + u * 13, 1 + u * 3.6, 0, 0, 7);
      c.stroke();
    }
    c.restore();
  };
  // ---- the whole town from above, for the ending. u: how many houses have gone to bed. His own never does ----
  A.townSleep = (c, u) => {
    A.sky(c, -10, R.W + 10, 5600);
    const rows = [
        [430, 74, '#24407a', 21],
        [520, 92, '#1f3568', 31],
        [622, 112, '#1a2a56', 41],
      ],
      wide = R.W + 160,
      each = f =>
        rows.forEach(([y, w, k, s], j) => {
          for (let i = 0; i * w * 0.92 < wide; i++) {
            const x = -60 + i * w * 0.92 + sd(i, s) * 14,
              h = w * (0.72 + sd(i, s + 1) * 0.5);
            if (j < 2 || Math.abs(x + w / 2 - R.W / 2) > w * 0.95) f(x, y, w, h, k, i, s);
          }
        });
    A.stamp(c, 'sleep' + (R.W | 0), -20, 250, R.W + 40, 480, g => {
      rows.forEach(([y], j) => B(g, -20, y - 4, R.W + 40, 300, ['#213a70', '#1c305f', '#16244c'][j], 0, 0));
      each((x, y, w, h, k) => {
        B(g, x, y - h, w * 0.86, h + 8, k, 4);
        Q(
          g,
          poly([
            [x - 7, y - h + 3],
            [x + w * 0.43, y - h - w * 0.28],
            [x + w * 0.86 + 7, y - h + 3],
          ]),
          A.dim(k, 0.25),
          3,
        );
      });
      const x = R.W / 2;
      B(g, x - 62, 528, 124, 104, '#c98a4e', 5);
      Q(
        g,
        poly([
          [x - 76, 532],
          [x, 478],
          [x + 76, 532],
        ]),
        '#8a3b34',
        5,
      );
      B(g, x - 16, 572, 32, 60, '#6d3d28', 2);
    });
    each((x, y, w, h, k, i, s) => {
      const t = 0.08 + sd(i, s + 2) * 0.84;
      if (u > t + 0.02) return;
      c.fillStyle = '#ffd98a';
      c.globalAlpha = u > t ? 0.4 : 0.95;
      c.fillRect(x + w * 0.16, y - h * 0.72, w * 0.18, w * 0.18);
      if (sd(i, s + 3) > 0.35) c.fillRect(x + w * 0.5, y - h * 0.72, w * 0.18, w * 0.18);
    });
    c.globalAlpha = 1;
    const x = R.W / 2;
    c.fillStyle = '#ffd98a';
    [-46, 24].forEach(d => c.fillRect(x + d, 556, 22, 22));
    A.glow(c, x, 560, 150 + Math.sin(R.t * 1.7) * 6, '#ffc661', 0.6 + 0.35 * u);
    A.parol(c, x, 546, 0.24, A.DEF, true, 0);
  };
  // ---- the star of tonight's task ----
  const STAR =
    'M0 -21 C2 -21 3 -19 4 -17 L8 -9 L17 -7.500 C21 -7 22 -4 19 -1 L13 5 L14.500 14 C15 18 12 20 8.500 18 L0 14 L-8.500 18 C-12 20 -15 18 -14.500 14 L-13 5 L-19 -1 C-22 -4 -21 -7 -17 -7.500 L-8 -9 L-4 -17 C-3 -19 -2 -21 0 -21 Z';
  A.badge = (c, x, y, s) =>
    A.stamp(
      c,
      'badge' + s,
      -32,
      -32,
      64,
      66,
      g =>
        at(g, 0, 0, s, () => {
          g.strokeStyle = '#7a3d12';
          g.lineWidth = 5;
          g.lineJoin = 'round';
          g.stroke(A.path(STAR));
          Q(g, STAR, '#ffc93d', 3);
          L(g, 'M-6 -7 C-4 -9 -3 -12 -1.500 -14', '#fff3c0', 3);
        }),
      x - 32,
      y - 32,
    );
  // the same star on a paper tab at the edge of the screen. dir: -1 left, 1 right. b: how far it leans out
  A.edge = (c, dir, y, a, b) => {
    const x = dir < 0 ? -30 + a * 30 : R.W + 30 - a * 30,
      q = x - dir * (4 - b * 5);
    c.save();
    c.globalAlpha = a;
    c.fillStyle = 'rgba(20,8,36,.28)';
    c.beginPath();
    c.arc(q, y + 4, 50, 0, 7);
    c.fill();
    c.fillStyle = P.cream;
    c.beginPath();
    c.arc(q, y, 48, 0, 7);
    c.fill();
    A.badge(c, q - dir * 21, y, 0.86);
    c.restore();
  };
  // a glint on something he has not looked at yet
  A.glint = (c, x, y, a, k = '#fff8e2', s = 1) => {
    if (a < 0.03) return;
    glow(c, x, y, 26 * s, k, a * 0.6);
    c.globalAlpha = a;
    const r = 13 * s * (0.6 + a * 0.4),
      q = r * 0.16;
    c.fillStyle = '#fffdf4';
    c.fill(
      new Path2D(
        `M${x} ${y - r} L${x + q} ${y - q} L${x + r * 0.7} ${y} L${x + q} ${y + q} L${x} ${y + r} L${x - q} ${y + q} L${x - r * 0.7} ${y} L${x - q} ${y - q} Z`,
      ),
    );
    c.globalAlpha = 1;
  };

  // ---- light from the windows: [x, y, w, h, the night it comes on] ----
  const lit = (c, o, list) =>
    list.forEach(([x, y, w, h, n]) => {
      if (o.n < n || !o.see(x - 60, x + w + 60)) return;
      A.pane(c, x, y, w, h);
      glow(c, x + w / 2, y + h / 2, w * 0.95 + 30, '#ffb95a', 0.13);
    });
  // the same light again, squashed into a puddle
  const pool = (c, x, y, r, k, a = 0.5) => {
    c.save();
    c.translate(x, y);
    c.scale(1, 0.18);
    glow(c, 0, 0, r, k, a);
    c.restore();
  };
  const cone = (c, x, y, w, a) => A.cone(c, x, y, w, 600 - y, a);
  // moths, wherever a lamp is on
  const moths = (c, x, y, n = 3) => {
    for (let i = 0; i < n; i++) {
      const t = R.t * (1.7 + i * 0.5) + i * 9;
      C(c, x + Math.cos(t) * (18 + i * 9), y + 14 + Math.sin(t * 1.6) * 14, 2.4, '#fff4dd', 0);
    }
  };

  // things that move but do not shine: drawn in the light of the spot they are in
  const inLight = (c, o, x, y, f) => {
    const t = A.getTint();
    if (o.lm) A.setTint(o.lm.tint(x, y));
    f();
    A.setTint(t);
  };
  const PLACE = (A.PLACE = {});
  const LIVE = (A.LIVE = {});

  // ======== Neighbours' street, 2000 wide ========
  const KWIN = [
    [170, 158, 62, 84, 2],
    [246, 158, 62, 84, 2],
    [322, 158, 62, 84, 5],
    [176, 352, 92, 80, 3],
    [636, 372, 78, 74, 2],
    [1286, 150, 74, 84, 4],
    [1384, 150, 74, 84, 6],
    [1386, 356, 74, 78, 4],
    [1532, 142, 70, 88, 3],
    [1700, 142, 70, 88, 7],
  ];
  PLACE.kalye = {
    mid: (c, w) => {
      row(c, w, 470, ['#355c80', '#2f5476', '#3a6488', '#31597c'], '#274865', '#1d3a58', 11, 1.25);
      [0.16, 0.52, 0.86].forEach(u => palm(c, w * u, 500, 250, '#213c5a', 24));
    },
    main: c => {
      street(c, 2000, {
        wet: [
          [330, 640, 90],
          [760, 662, 120],
          [1370, 646, 100],
          [1680, 668, 80],
        ],
      });
      // a low wall with plants, and the way to the road
      B(c, -10, 440, 150, 106, '#7884a6', 5);
      B(c, -10, 430, 156, 14, '#8f99b5', 2);
      [30, 76, 118].forEach((x, i) => pot(c, x, 434, ['#b5583c', '#d9a96c', '#3f7fc0'][i], 0.62));
      // 1: two floors, capiz upstairs
      B(c, 150, 300, 280, 246, '#43988e', 6);
      B(c, 150, 478, 280, 68, '#357a72', 2, 0);
      boards(c, 150, 478, 280, 68, '#2b655e', 17);
      eave(c, 150, 304, 280, 54);
      B(c, 140, 120, 300, 184, '#bd6d42', 8);
      boards(c, 140, 120, 300, 184, '#94502d', 18);
      B(c, 136, 118, 12, 186, '#8a4a2b', 3, 0.6);
      B(c, 432, 118, 12, 186, '#8a4a2b', 3, 0.6);
      B(c, 132, 290, 316, 17, '#8a4a2b', 5, 0.6);
      for (let i = 0; i < 9; i++)
        Q(
          c,
          poly([
            [146 + i * 34, 306],
            [156 + i * 34, 306],
            [146 + i * 34, 320],
          ]),
          '#6e3a22',
          2,
        );
      tin(c, 134, 52, 312, 74, '#b04f40', '#8a3b30');
      eave(c, 148, 130, 284, 26);
      B(c, 158, 146, 238, 108, '#7a4128', 3, 0.6);
      [170, 246, 322].forEach(x => {
        wnd(c, x, 158, 62, 84);
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 4; j++) {
            c.fillStyle = `rgba(255,246,224,${0.12 + sd(i, j) * 0.16})`;
            c.fillRect(x + i * 21 + 2, 158 + j * 21 + 2, 17, 17);
          }
      });
      wnd(c, 176, 352, 92, 80, '#2f6f68', 3);
      B(c, 166, 336, 112, 8, P.cream, 4, 0.6);
      door(c, 316, 546, '#9a5f3c', '#7a4730');
      pot(c, 172, 552, '#b5583c', 0.7);
      // the alley to the court: it goes back a long way
      c.fillStyle = '#1c2b52';
      c.fillRect(446, 250, 132, 294);
      B(c, 446, 250, 40, 294, '#33456f', 0, 0);
      B(c, 538, 250, 40, 294, '#2c3c64', 0, 0);
      Q(c, 'M446 250 L486 270 L486 470 L446 546 Z', '#3f5480', 2);
      Q(c, 'M578 250 L538 270 L538 470 L578 546 Z', '#354870', 2);
      Q(c, 'M446 546 L486 468 L538 468 L578 546 Z', '#6a759a', 0);
      [490, 508, 528].forEach((y, i) =>
        ln(
          c,
          [
            [474 - i * 12, y],
            [550 + i * 12, y],
          ],
          '#4d5780',
          1.6,
        ),
      );
      B(c, 486, 330, 52, 140, '#3b5a78', 0, 0);
      Q(c, 'M480 336 Q512 296 544 336 Z', '#2f7d5e', 2);
      B(c, 496, 356, 32, 24, P.white, 1, 0.6);
      L(c, 'M504 384 L520 384', '#e0512c', 3);
      flags(c, 450, 262, 574, 262, 14, 8);
      [440, 574].forEach(x => B(c, x, 236, 14, 310, '#8a4a2b', 5, 0.6));
      B(c, 432, 212, 164, 36, P.wood, 6);
      B(c, 440, 219, 148, 22, '#8a4a2b', 0, 0.6);
      X(c, 'COURT', 514, 231, 20, P.cream, { f: 's' });
      // 2: a small yellow house with too many plants
      B(c, 596, 318, 270, 228, '#ebc05c', 6);
      B(c, 596, 484, 270, 62, '#c98f3a', 1, 0.4);
      for (let i = 0; i < 9; i++) B(c, 598 + i * 30, 488, 27, 26, i % 2 ? '#d9a04a' : '#c08433', 1, 0.4);
      tin(c, 590, 246, 282, 78, '#33909a', '#246d75');
      eave(c, 596, 326, 270, 44);
      wnd(c, 636, 372, 78, 74, P.cream, 2);
      Q(
        c,
        'M628 366 L722 366 L716 380 L704 370 L692 382 L680 370 L668 382 L656 370 L644 382 Z',
        '#ff9fb8',
        2,
      );
      door(c, 752, 546, '#dd6a52', '#b84a38');
      L(c, 'M620 330 L620 346 M700 330 L700 344', '#3a2c30', 1.6);
      [
        [620, 372],
        [724, 366],
      ].forEach(([x, y], i) => pot(c, x, y, i ? '#d9a96c' : '#b5583c', 0.42));
      [612, 650, 694, 734].forEach((x, i) =>
        pot(c, x, 552, ['#b5583c', '#3f7fc0', '#b5583c', '#8a56c2'][i], 0.74 + sd(i) * 0.3),
      );
      // 3: the dark one
      B(c, 890, 300, 226, 246, '#4d5680', 6);
      eave(c, 890, 306, 226, 60);
      B(c, 882, 128, 242, 176, '#454d74', 8);
      boards(c, 882, 128, 242, 176, '#373f62', 18);
      B(c, 876, 294, 254, 14, '#343a58', 4, 0.6);
      tin(c, 876, 62, 254, 72, '#3c4366', '#2b304b');
      eave(c, 882, 138, 242, 26);
      [912, 1022].forEach(x => {
        B(c, x - 6, 166, 82, 96, '#2d3350', 3);
        [0, 37].forEach(d => {
          B(c, x + d, 172, 34, 84, '#5d668e', 2);
          for (let j = 0; j < 9; j++) B(c, x + d + 4, 177 + j * 8.6, 26, 5, '#434b70', 1, 0);
        });
      });
      door(c, 960, 546, '#3f4768', '#30364f');
      [
        [886, 58],
        [1062, 58],
      ].forEach(([x, w]) => {
        for (let i = 0; i < 6; i++) {
          B(c, x + i * (w / 5) - 2, 452, 4, 96, '#262c45', 2, 0);
          Q(
            c,
            poly([
              [x + i * (w / 5) - 4, 453],
              [x + i * (w / 5), 442],
              [x + i * (w / 5) + 4, 453],
            ]),
            '#262c45',
            1,
          );
        }
        B(c, x - 3, 464, w + 6, 5, '#262c45', 2, 0);
        B(c, x - 3, 524, w + 6, 5, '#262c45', 2, 0);
      });
      B(c, 1084, 416, 26, 20, '#5d6688', 3);
      L(c, 'M1088 424 L1106 424', '#2d3350', 2.4);
      // 4: three floors, with stairs on the outside
      B(c, 1146, 34, 330, 512, '#dd7884', 8);
      B(c, 1138, 24, 346, 14, '#b8545f', 4, 0.6);
      [92, 300].forEach(y => {
        B(c, 1140, y, 342, 14, '#b8545f', 4, 0.6);
        eave(c, 1146, y + 14, 330, 30);
      });
      [1286, 1384].forEach(x => wnd(c, x, 150, 74, 84, P.cream, 0));
      wnd(c, 1386, 356, 74, 78, P.cream, 2);
      B(c, 1160, 314, 104, 232, '#8d3f4c', 0, 0);
      for (let i = 0; i < 11; i++) {
        B(c, 1168 + i * 4, 530 - i * 20, 88 - i * 4, 15, i % 2 ? '#c9cfdb' : '#b4bccd', 3, 0.5);
        c.fillStyle = 'rgba(14,4,36,.3)';
        c.fillRect(1168 + i * 4, 541 - i * 20, 88 - i * 4, 5);
      }
      for (let i = 0; i < 6; i++)
        L(c, `M${1168 + i * 8} ${524 - i * 40} L${1168 + i * 8} ${476 - i * 40}`, '#7c3640', 3);
      L(c, 'M1166 474 L1212 250 M1260 474 L1260 250', '#7c3640', 6);
      door(c, 1284, 546, '#4a8bd0', '#326a9f');
      // 5: a balcony, and a tricycle in the garage
      B(c, 1500, 300, 300, 246, '#6fb070', 6);
      eave(c, 1500, 306, 300, 40);
      B(c, 1492, 104, 316, 200, '#8ac782', 8);
      tin(c, 1486, 38, 328, 72, '#9560cf', '#7244a5');
      eave(c, 1492, 114, 316, 28);
      [1532, 1700].forEach(x => wnd(c, x, 142, 70, 88, P.cream, 0));
      pot(c, 1650, 240, '#b5583c', 0.5);
      B(c, 1480, 290, 340, 18, '#4f8a53', 6, 0.6);
      for (let i = 0; i < 17; i++) {
        B(c, 1492 + i * 19.4, 246, 5, 46, P.cream, 2, 0);
        C(c, 1494.5 + i * 19.4, 268, 4, P.cream, 1);
      }
      B(c, 1484, 238, 332, 10, P.cream, 4, 0.6);
      B(c, 1534, 330, 244, 216, '#4f8a53', 2, 0.6);
      c.fillStyle = '#26334f';
      c.fillRect(1540, 336, 232, 210);
      for (let i = 0; i < 6; i++) B(c, 1540, 336 + i * 9, 232, 8, i % 2 ? '#8f99b5' : '#a3abc2', 1, 0);
      A.trikeCar(c, 1650, 544, 0.92);
      // the last stretch before home
      B(c, 1816, 440, 200, 106, '#b08065', 6);
      B(c, 1810, 428, 210, 16, '#c89a7c', 4);
      [1850, 1900].forEach((x, i) => pot(c, x, 432, i ? '#3f7fc0' : '#b5583c', 0.7));
      // posts and wires
      [590, 1136, 1822].forEach(x => {
        B(c, x - 6, 70, 12, 478, '#6a5147', 5, 0.6);
        B(c, x - 34, 96, 68, 7, '#5a443c', 3, 0.6);
        [-30, -14, 14, 28].forEach(d => B(c, x + d - 3, 88, 6, 9, '#cfd6e2', 1, 0));
      });
      B(c, 1108, 150, 30, 48, '#7d8798', 5, 0.6);
      [150, 158, 166].forEach((y, i) => C(c, 1123, 172, 15 - i * 3, i % 2 ? '#c9cfdb' : '#59617f', 0));
      L(
        c,
        'M-104 118 Q230 190 566 98 Q860 170 1112 98 Q1480 170 1798 98 Q2060 190 2316 116 M-44 118 Q280 216 614 98 Q860 200 1160 98 Q1480 196 1846 98 Q2090 226 2326 148',
        '#1c2440',
        2.4,
      );
      lamp(c, 468, 545, 176);
      lamp(c, 1486, 545, 176);
      // the contest
      Q(c, 'M600 168 Q730 192 862 168 L862 212 Q730 236 600 212 Z', P.cream, 4);
      [600, 862].forEach(x => C(c, x, 190, 5, P.gold, 1));
      X(c, 'PAROL CONTEST', 731, 202, 24, P.pink, { f: 's' });
    },
  };
  const KPAR = [
    [285, 288, 0.36, [0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 1, 0, 0], 2],
    [828, 344, 0.3, [4, 7, 4, 7, 4, 7, 4, 7, 4, 7, 2, 4, 4], 2],
    [1372, 306, 0.3, [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 0, 1, 1], 3],
    [1652, 232, 0.5, [6, 0, 5, 3, 2, 1, 6, 0, 5, 3, 2, 6, 0], 2],
  ];
  LIVE.kalye = (c, o) => {
    lit(c, o, KWIN);
    if (o.see(440, 580)) glow(c, 512, 380, 90, '#ffd98a', o.n >= 4 ? 0.6 : 0.14);
    KPAR.forEach(([x, y, s, k, n], i) => {
      if (o.see(x - 90, x + 90)) {
        A.parol(c, x, y, s, k, o.n >= n, o.poke === 'paligsahan' ? 2 : i % 3 === 1 ? 1 : 0);
        if (o.n >= n) pool(c, x, 652, 150 * s + 60, '#ffb84a', 0.5);
      }
    });
    // someone tied a small one to the dark house's gate
    if (o.n >= 5 && o.see(860, 960))
      A.parol(c, 902, 486, 0.14, [7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 2, 7, 7], false, 0);
    if (o.n >= 4 && o.see(130, 450)) A.string(c, 140, 126, 440, 126, 9, 15, true, 1);
    if (o.n >= 6 && o.see(590, 880)) A.string(c, 592, 326, 870, 326, 10, 14, true, 1, 2);
    if (o.n >= 5 && o.see(1480, 1820)) A.string(c, 1488, 250, 1812, 250, 10, 17, true, 2);
    if (o.n >= 7 && o.see(1140, 1490)) A.string(c, 1148, 106, 1474, 106, 9, 16, true, 1, 1);
    [508, 1526].forEach((x, i) => {
      if (!o.see(x - 160, x + 160)) return;
      const a = i && Math.sin(R.t * 19) > 0.985 ? 0.3 : 1;
      cone(c, x, 168, 110, 0.17 * a);
      glow(c, x, 170, 56, '#ffe0a0', 0.6 * a);
      moths(c, x, 172);
    });
  };

  // ======== Waiting shed by the road, 1700 wide ========
  PLACE.shed = {
    mid: (c, w) => {
      Q(c, `M-10 470 Q${w * 0.3} 452 ${w * 0.6} 468 T${w + 20} 462 L${w + 20} 560 L-10 560 Z`, '#2d5a5a', 2);
      for (let i = 0; i < 9; i++)
        L(c, `M-10 ${486 + i * 8} Q${w / 2} ${472 + i * 9} ${w + 10} ${482 + i * 8}`, '#3a6b64', 2);
      [0.08, 0.3, 0.34, 0.66, 0.9].forEach((u, i) =>
        palm(c, w * u, 480, 200 + sd(i) * 90, '#1d3f4e', i % 2 ? -26 : 30),
      );
      B(c, w * 0.47, 410, 92, 66, '#1f3d55', 2);
      Q(c, `M${w * 0.47 - 12} 412 L${w * 0.47 + 46} 374 L${w * 0.47 + 104} 412 Z`, '#18324a', 2);
    },
    main: c => {
      street(c, 1700, {
        wet: [
          [560, 652, 80],
          [880, 660, 140],
          [1330, 648, 90],
        ],
      });
      // grass behind the pavement
      for (let i = 0; i < 90; i++) {
        const x = i * 19 + sd(i) * 12;
        L(
          c,
          `M${x} 542 Q${x + 2} 526 ${x + sd(i, 2) * 14 - 7} ${516 + sd(i, 3) * 10}`,
          i % 3 ? '#2f6b52' : '#3f8060',
          3,
        );
      }
      // the old tree
      Q(
        c,
        'M300 546 Q326 430 300 330 Q270 280 220 250 L240 236 Q300 262 328 300 Q344 240 400 208 L416 226 Q368 262 362 340 Q356 440 392 546 Z',
        '#5a4038',
        5,
      );
      [
        [180, 190, 118, 72],
        [330, 130, 158, 92],
        [470, 200, 116, 66],
        [260, 236, 110, 48],
        [410, 244, 104, 44],
      ].forEach(([x, y, a, b], i) =>
        leaves(c, x, y, a, b, ['#235a48', '#2b6b52', '#1f5142', '#2f7459', '#276049'][i], i),
      );
      // roots, and a tyre someone hung there years ago
      L(
        c,
        'M306 520 C292 536 270 540 250 552 M386 524 C398 540 420 542 436 552 M344 530 C342 542 336 548 330 556',
        '#5a4038',
        11,
      );
      L(c, 'M332 330 C330 380 336 440 330 500 M352 340 C350 400 356 450 366 520', '#432e2a', 2.6);
      // the shed
      B(c, 664, 286, 380, 110, '#3d4d7c', 0, 0);
      for (let i = 0; i < 6; i++) B(c, 664 + i * 74, 280, 8, 116, '#8f866f', 2, 0);
      B(c, 664, 392, 380, 154, '#e6dcc6', 5);
      B(c, 664, 484, 380, 60, '#2a8f8a', 0, 0);
      B(c, 664, 478, 380, 8, P.cream, 0, 0);
      for (let i = 0; i < 6; i++) A.star(c, 700 + i * 62, 516, 0.36, 0, 0);
      B(c, 640, 236, 22, 310, '#b9ae98', 5);
      B(c, 1046, 236, 22, 310, '#b9ae98', 5);
      Q(c, 'M596 250 Q854 168 1112 250 L1112 272 Q854 196 596 272 Z', '#c9483c', 6);
      Q(c, 'M596 272 Q854 196 1112 272 L1100 284 Q854 212 608 284 Z', '#8f2f2a', 0);
      Q(c, 'M728 222 L980 222 L972 258 L736 258 Z', P.cream, 4);
      X(c, 'WAITING SHED', 854, 241, 23, P.ink, { f: 's' });
      A.under(c, 690, 330, 552, 0.4);
      B(c, 700, 484, 308, 9, A.lit(P.wood, 0.14), 3);
      B(c, 700, 494, 308, 8, P.wood, 4);
      X(c, 'A', 742, 512, 9, P.ink, { f: 'h' });
      [716, 846, 974].forEach(x => B(c, x, 498, 16, 48, P.wood2, 2));
      B(c, 820, 406, 68, 42, P.white, 2);
      L(c, 'M828 418 L880 418 M828 427 L872 427 M828 436 L878 436', '#b7a68b', 2.4);
      // which way is where
      B(c, 1196, 262, 12, 284, '#4d4048', 3);
      Q(c, 'M1140 280 L1262 280 L1284 300 L1262 320 L1140 320 Z', '#2f7d5e', 4);
      X(c, 'BAYAN', 1204, 301, 20, P.cream);
      Q(c, 'M1268 332 L1146 332 L1124 352 L1146 372 L1268 372 Z', '#2f7d5e', 4);
      X(c, 'MALAYO', 1204, 353, 20, P.cream);
      // kilometre stone
      Q(c, 'M1408 546 L1408 494 Q1430 470 1452 494 L1452 546 Z', '#f2d06a', 4);
      X(c, 'KM', 1430, 506, 13, P.ink);
      X(c, '24', 1430, 526, 20, P.ink);
      [1500, 1560].forEach((x, i) => pot(c, x, 546, '#b5583c', 0.8 + i * 0.2));
      lamp(c, 560, 545, 180);
      lamp(c, 1340, 545, 180);
      [94, 1626].forEach(x => {
        B(c, x - 6, 90, 12, 458, '#6a5147', 5, 0.6);
        B(c, x - 34, 116, 68, 7, '#5a443c', 3, 0.6);
        [-30, -14, 14, 28].forEach(d => B(c, x + d - 3, 108, 6, 9, '#cfd6e2', 1, 0));
      });
      L(
        c,
        'M64 118 Q840 40 1596 118 Q1930 190 2266 98 M124 118 Q860 70 1656 118 Q1980 216 2314 98',
        '#1c2440',
        2.4,
      );
    },
  };
  const HANG = [
    [150, 258, 0],
    [214, 286, 1],
    [268, 300, 2],
    [420, 296, 3],
    [476, 262, 4],
    [530, 240, 0],
  ];
  LIVE.shed = (c, o) => {
    if (o.see(100, 580))
      HANG.forEach(([x, y, k], i) => {
        const a = Math.sin(R.t * 1.1 + i) * 5;
        ln(
          c,
          [
            [x, y - 66],
            [x + a, y],
          ],
          '#3a2c30',
          1.6,
        );
        C(c, x + a, y + 12, 15, ['#ffd98a', '#ffb0a0', '#ffe9b0', '#a8e6cf', '#ffd0e0'][k], 2);
        L(
          c,
          `M${x + a - 14} ${y + 12} L${x + a + 14} ${y + 12} M${x + a} ${y - 2} L${x + a} ${y + 26}`,
          '#c98f3a',
          1.4,
        );
        glow(c, x + a, y + 12, 52, '#ffc661', 0.5 + 0.15 * Math.sin(R.t * 2 + i));
      });
    if (o.see(560, 1160)) {
      B(c, 780, 268, 148, 9, '#f4fbff', 1);
      glow(c, 854, 284, 180, '#cfe6ff', 0.24);
      cone(c, 854, 276, 200, 0.07);
      pool(c, 854, 660, 190, '#cfe6ff', 0.4);
      if (o.n >= 3) A.string(c, 604, 276, 1104, 276, -24, 24, true, 1);
    }
    [600, 1380].forEach((x, i) => {
      if (!o.see(x - 160, x + 160)) return;
      cone(c, x, 172, 110, 0.17);
      glow(c, x, 174, 56, '#ffe0a0', 0.6);
      moths(c, x, 176, 2 + i);
      pool(c, x, 652, 120, '#ffd98a', 0.45);
    });
    // boxes for someone's whole family
    if (o.n >= 5 && o.see(1060, 1200))
      inLight(c, o, 1128, 500, () => {
        B(c, 1082, 478, 92, 72, P.kraft, 4);
        L(c, 'M1128 478 L1128 550 M1082 512 L1174 512', '#8a5a36', 4);
        B(c, 1096, 424, 66, 54, '#c98f52', 4);
        L(c, 'M1129 424 L1129 478 M1096 450 L1162 450', '#8a5a36', 4);
        X(c, 'PAMILYA', 1105, 531, 10, P.ink, { a: 'left' });
      });
  };

  // ======== Covered court, 1700 wide ========
  PLACE.court = {
    mid: (c, w) => {
      row(c, w, 440, ['#355c80', '#2f5476', '#3a6488'], '#274865', '#ffd98a', 23, 1);
    },
    main: c => {
      // the floor, with its lines
      B(c, -10, 536, 1720, 200, '#2f7d5e', 0, 0);
      Q(c, 'M1180 536 L1720 536 L1720 730 L1080 730 Z', '#c9623c', 0);
      L(c, 'M-10 556 L1710 556 M-10 700 L1710 700', '#e9e2c8', 5);
      L(c, 'M1180 556 L1086 700 M760 556 L700 700', '#e9e2c8', 5);
      Q(c, 'M596 628 Q604 582 730 580 Q858 582 864 628 Q858 676 730 678 Q604 676 596 628 Z', '#3a9170', 0);
      for (let i = 0; i < 28; i++)
        ln(
          c,
          [
            [i * 64, 538],
            [i * 64 - 22, 730],
          ],
          '#0000000f',
          2,
        );
      eave(c, -10, 538, 1720, 34);
      // a painted wall at the back
      B(c, -10, 432, 1720, 106, '#3f7fb5', 3);
      for (let i = 0; i < 18; i++)
        Q(
          c,
          poly([
            [i * 100 - 10, 538],
            [i * 100 + 40, 470],
            [i * 100 + 90, 538],
          ]),
          A.PAPEL[i % 7],
          0,
        );
      B(c, -10, 424, 1720, 12, P.cream, 2);
      // steps to sit on
      [0, 1, 2].forEach(i =>
        B(c, 690 - i * -14, 440 + i * 34, 450 - i * 28 + i * 28, 36, ['#8a5a44', '#9a684e', '#ad775a'][i], 4),
      );
      // posts and the roof they hold up
      [90, 620, 1180, 1640].forEach(x => {
        B(c, x - 13, 70, 26, 470, '#8f9ab5', 5);
        B(c, x - 13, 470, 26, 70, P.gold, 0, 0);
        [0, 1].forEach(i =>
          Q(
            c,
            `M${x - 13} ${486 + i * 28} L${x + 13} ${474 + i * 28} L${x + 13} ${486 + i * 28} L${x - 13} ${498 + i * 28} Z`,
            P.ink,
            0,
          ),
        );
      });
      B(c, -10, -10, 1720, 58, '#26304c', 5);
      B(c, -10, 96, 1720, 12, '#55617f', 3);
      for (let x = -10; x < 1710; x += 86) L(c, `M${x} 48 L${x + 43} 98 L${x + 86} 48`, '#55617f', 6);
      [
        [90, 620],
        [620, 1180],
        [1180, 1640],
      ].forEach(([a, b]) => flags(c, a, 114, b, 114, 26, 18));
      // the small stage
      B(c, 180, 492, 300, 50, P.wood, 4);
      Q(c, 'M170 190 L490 190 L490 330 L170 330 Z', P.pink, 4);
      B(c, 180, 200, 300, 120, '#c9265b', 0, 1);
      X(c, 'PASKO SA', 330, 236, 30, P.cream, { f: 's' });
      X(c, 'KALYE', 330, 280, 46, P.gold, { f: 's' });
      B(c, 210, 372, 98, 122, '#2b2630', 4);
      B(c, 220, 382, 78, 52, '#15565a', 0, 1);
      [0, 1].forEach(i => C(c, 240 + i * 38, 464, 14, '#4b4356', 1));
      B(c, 408, 372, 5, 122, P.ink, 1);
      C(c, 410, 366, 11, '#9aa5ad', 2);
      // a bench with two names on it
      B(c, 520, 482, 92, 14, '#c98a4e', 3);
      B(c, 1196, 480, 176, 16, '#c98a4e', 4);
      [1212, 1342].forEach(x => B(c, x, 494, 14, 52, P.wood2, 2));
      X(c, 'Andoy', 1240, 488, 13, '#7a4730', { f: 'h', r: -0.04 });
      L(c, 'M1280 488 l5 -4 l5 7 l5 -8 l4 8 l6 -5', '#7a473099', 1.6);
      // the score
      B(c, 1212, 176, 150, 92, '#1f2438', 5);
      B(c, 1212, 176, 150, 26, P.red, 0, 1);
      X(c, 'SCORE', 1287, 190, 15, P.cream);
      B(c, 1282, 108, 6, 70, '#55617f', 1);
      // the ring
      B(c, 1560, 150, 16, 396, '#c9cfdb', 4);
      B(c, 1540, 524, 58, 22, '#7b849c', 3);
      L(c, 'M1566 190 L1510 214', '#c9cfdb', 9);
      B(c, 1424, 150, 118, 92, P.white, 5);
      B(c, 1430, 156, 106, 80, '#e6ebf2', 0, 0);
      L(c, 'M1460 178 L1506 178 L1506 214 L1460 214 Z', P.red, 4);
    },
  };
  LIVE.court = (c, o) => {
    [340, 900, 1410].forEach((x, i) => {
      if (!o.see(x - 260, x + 260)) return;
      const a = i === 1 && o.n < 6 && Math.sin(R.t * 13) + Math.sin(R.t * 3.7) > 1.6 ? 0.25 : 1;
      B(c, x - 34, 104, 68, 13, '#2b3350', 2);
      cone(c, x, 118, 230, 0.13 * a);
      glow(c, x, 122, 84, '#ffe9b8', 0.55 * a);
    });
    if (o.see(200, 330)) glow(c, 259, 408, 74, '#6fd0ff', 0.45);
    if (o.see(1210, 1370)) {
      const h = R.S.hoops || 0;
      X(c, String(Math.min(99, h)).padStart(2, '0'), 1287, 236, 46, '#ffd24a', { f: 's' });
    }
    if (o.see(1400, 1540)) {
      // the ball goes behind the front of the rim, so the net is drawn in two parts
      const s = o.net || 0;
      L(c, 'M1450 250 Q1483 236 1516 250', '#e0512c', 6);
      if (o.ball && o.ball.y < 252) A.ball(c, o.ball.x, o.ball.y, o.ball.r);
      L(
        c,
        `M1452 252 L${1464 + s * 4} 302 M1467 257 L${1474 + s * 6} 304 M1483 259 L${1483 + s * 8} 306 M1499 257 L${1493 + s * 6} 304 M1514 252 L${1503 + s * 4} 302 M1457 272 L1509 272 M1461 288 L1505 288`,
        '#f4f4f4',
        2,
      );
      if (o.ball && o.ball.y >= 252) A.ball(c, o.ball.x, o.ball.y, o.ball.r);
      L(c, 'M1450 250 Q1483 266 1516 250', '#ff6a3c', 6);
    } else if (o.ball) A.ball(c, o.ball.x, o.ball.y, o.ball.r);
    if (!o.ball && o.see(1090, 1160)) A.ball(c, 1124, 574, 0);
  };
  A.ball = (c, x, y, r) =>
    at(
      c,
      x,
      y,
      1,
      () => {
        C(c, 0, 0, 17, '#e07a34', 2);
        L(c, 'M-17 0 L17 0 M0 -17 L0 17 M-12 -12 Q-3 0 -12 12 M12 -12 Q3 0 12 12', '#6b2f14', 1.8);
      },
      r || 0,
    );

  // ======== Rooftop, 1700 wide ========
  // the town below. Its windows come on as the nights go by
  let below = null;
  PLACE.roof = {
    mid: (c, w) => {
      below = null;
      row(c, w, 392, ['#2f5074', '#294868'], '#223d5c', '#1a3150', 31, 0.62);
      row(c, w, 470, ['#3a6488', '#335a7c', '#41708f'], '#28486a', '#1b3553', 47, 0.95);
      const x = w * 0.5;
      // one of them is his
      B(c, x, 404, 92, 120, '#93695f', 3);
      Q(c, `M${x - 12} 406 L${x + 10} 366 L${x + 104} 366 L${x + 104} 406 Z`, '#6e3a48', 3);
      B(c, x + 52, 430, 26, 60, '#5c3a48', 1);
      B(c, x + 14, 432, 22, 24, '#1c2c52', 0, 1);
    },
    main: c => {
      B(c, -10, 536, 1720, 200, '#a37a68', 0, 0);
      for (let i = 0; i < 20; i++)
        ln(
          c,
          [
            [i * 90, 540],
            [i * 90 - 30, 730],
          ],
          '#8c6555',
          2,
        );
      [590, 656].forEach(y =>
        ln(
          c,
          [
            [-10, y],
            [1710, y],
          ],
          '#8c6555',
          2,
        ),
      );
      eave(c, -10, 540, 1720, 34);
      // the wall at the edge
      B(c, 210, 462, 1500, 78, '#8f7fa8', 4);
      for (let i = 0; i < 25; i++) B(c, 226 + i * 60, 482, 34, 38, '#7a6b94', 0, 1);
      B(c, 204, 450, 1510, 16, '#b3a4cb', 4);
      // where the stairs come up
      B(c, -10, 236, 220, 306, '#c9717c', 5);
      B(c, -18, 218, 236, 24, '#a9505b', 5);
      B(c, 66, 316, 104, 228, '#2a2547', 0, 0);
      [0, 1, 2, 3].forEach(i =>
        B(c, 72 + i * 4, 526 - i * 18, 92 - i * 8, 14, ['#c9cfdb', '#a9b0c5', '#8088a5', '#5b6286'][i], 0, 1),
      );
      // plants on the wall
      [300, 372, 1090].forEach((x, i) =>
        pot(c, x, 452, ['#b5583c', '#3f7fc0', '#d9a96c'][i], 0.66 + i * 0.08),
      );
      // two chairs, one of them folded
      chair(c, 640, 590, P.white);
      Q(c, 'M716 590 L740 494 L752 494 L736 590 Z', '#e6e6ea', 3);
      Q(c, 'M730 588 L754 506 L762 508 L746 590 Z', '#cfd3dd', 2);
      B(c, 562, 548, 52, 42, P.red, 3);
      B(c, 558, 540, 60, 12, P.white, 2);
      // poles for the washing and the lights
      [860, 1290].forEach(x => {
        B(c, x - 5, 226, 10, 340, '#6b7690', 3);
        B(c, x - 24, 236, 48, 6, '#6b7690', 2);
      });
      // the water tank
      [1424, 1540].forEach(x => B(c, x, 420, 14, 124, '#55607f', 3));
      L(c, 'M1430 440 L1546 530 M1546 440 L1430 530', '#55607f', 5);
      B(c, 1400, 408, 180, 16, '#6b7690', 3);
      B(c, 1412, 236, 156, 176, '#4a86d8', 5);
      C(c, 1490, 238, 78, '#6ba0e6', 2, 14);
      [282, 350, 398].forEach(y => B(c, 1412, y, 156, 6, '#3b70ba', 0, 0));
      C(c, 1464, 312, 6, P.ink, 0);
      C(c, 1516, 312, 6, P.ink, 0);
      L(c, 'M1456 330 Q1490 362 1524 330', P.ink, 6);
      L(c, 'M1650 530 L1650 240 M1610 262 L1690 262 M1620 284 L1680 284 M1630 306 L1670 306', '#c9cfdb', 5);
    },
  };
  LIVE.roofMid = (c, o) => {
    if (!below) {
      const a = row(null, o.mw, 392, [1], 0, 0, 31, 0.62),
        b = row(null, o.mw, 470, [1], 0, 0, 47, 0.95);
      below = [a, b].map(l =>
        [...Array(9)].map((_, n) => {
          const p = new Path2D();
          l.forEach((q, i) => ((i * 5) % 9 === n ? p.rect(...q) : 0));
          return p;
        }),
      );
    }
    below.forEach((l, k) =>
      l.forEach((p, i) => {
        if (i >= o.n) return;
        c.fillStyle = ['#ffd98a', '#ffc661', '#ffe9b0'][(i + k) % 3];
        c.globalAlpha = 0.86 + 0.14 * Math.sin(R.t * 1.1 + i * 2);
        c.fill(p);
      }),
    );
    c.globalAlpha = 1;
    const x = o.mw * 0.5;
    c.fillStyle = '#ffd98a';
    c.fillRect(x + 14, 432, 22, 24);
    A.string(c, x - 10, 408, x + 102, 408, 5, 9, true, 1);
    B(c, x + 84, 420, 7, 9, '#fff3c0', 0, 0);
    glow(c, x + 87, 425, 84 + Math.sin(R.t * 1.4) * 5, '#ffc661', 0.55);
    glow(c, x + 87, 425, 22, '#fff3c0', 0.6);
  };
  LIVE.roof = (c, o) => {
    if (o.see(840, 1310))
      inLight(c, o, 1075, 320, () => {
        L(c, 'M860 254 Q1075 290 1290 254', '#d9cbb2', 2);
        const W = [
          [890, '#e23c74', 0],
          [958, '#fffaf0', 1],
          [1030, '#ffc23d', 0],
          [1104, '#1a9a94', 1],
          [1176, '#fffaf0', 2],
          [1240, '#ff8438', 0],
        ];
        W.forEach(([x, k, t], i) => {
          const y = 256 + 18 * (1 - ((x - 1075) / 215) ** 2),
            s = Math.sin(R.t * 1.6 + i * 0.7) * (o.poke === 'sampayan' ? 0.3 : 0.08);
          at(
            c,
            x,
            y,
            1,
            () => {
              if (t === 0)
                Q(c, 'M-22 0 L22 0 L36 20 L24 30 L20 22 L20 68 L-20 68 L-20 22 L-24 30 L-36 20 Z', k, 3);
              else if (t === 1) Q(c, 'M-24 0 L24 0 L26 96 L-26 98 Z', k, 3);
              else Q(c, 'M-18 0 L18 0 L22 72 L5 72 L0 26 L-5 72 L-22 72 Z', k, 3);
              [-14, 14].forEach(d => B(c, d - 2, -5, 5, 11, P.wood, 0, 0));
            },
            s,
          );
        });
        A.string(c, 860, 230, 1290, 230, 16, 22, true, 1);
      });
    if (o.see(190, 870)) A.string(c, 212, 244, 860, 230, 34, 32, true, 1, 1);
    if (o.see(40, 200)) glow(c, 118, 330, 90, '#ffd98a', 0.4);
  };

  // ======== The fair, 1900 wide ========
  PLACE.perya = {
    mid: (c, w) => {
      for (let i = 0, x = -40; x < w; i++) {
        const s = 150 + sd(i, 5) * 90,
          y = 420 - sd(i, 6) * 40,
          k = A.PAPEL[(i * 3) % 7];
        Q(
          c,
          `M${x} ${y} L${x + s / 2} ${y - 90} L${x + s} ${y} L${x + s - 12} 560 L${x + 12} 560 Z`,
          '#553377',
          3,
        );
        Q(
          c,
          `M${x + s * 0.36} ${y} L${x + s / 2} ${y - 90} L${x + s * 0.64} ${y} L${x + s * 0.66} 560 L${x + s * 0.34} 560 Z`,
          '#6b3f8d',
          0,
        );
        Q(c, `M${x + s / 2} ${y - 90} L${x + s / 2 + 22} ${y - 100} L${x + s / 2} ${y - 110} Z`, k, 0);
        x += s + 30;
      }
    },
    main: c => {
      c.fillStyle = '#94665c';
      c.fillRect(-10, 536, 1930, 200);
      for (let i = 0; i < 26; i++)
        C(
          c,
          sd(i, 90) * 1900,
          556 + sd(i, 91) * 150,
          50 + sd(i, 92) * 90,
          i % 2 ? 'rgba(60,20,40,.1)' : 'rgba(255,220,180,.07)',
          0,
          10,
        );
      eave(c, -10, 536, 1920, 36);
      // the road ends here, at the edge of the grass
      c.save();
      c.clip(
        new Path2D(
          'M1910 530 L1800 536 C1770 560 1806 580 1782 604 C1764 626 1796 650 1770 676 C1756 700 1772 716 1760 740 L1910 740 Z',
        ),
      );
      street(c, 1910, { x: 1700 });
      c.restore();
      for (let i = 0; i < 30; i++) {
        const y = 540 + i * 6.4,
          x = 1786 + Math.sin(y * 0.06) * 14 - i * 0.6;
        L(
          c,
          `M${x} ${y} q-4 -9 ${-9 + sd(i, 96) * 6} -13 M${x + 4} ${y} q2 -9 ${4 + sd(i, 97) * 6} -12`,
          i % 2 ? '#3f8060' : '#2f6b52',
          2.4,
        );
      }
      // popcorn
      B(c, 150, 378, 116, 118, '#cfe6ee', 4);
      B(c, 158, 432, 100, 60, '#fff0b8', 0, 1);
      for (let i = 0; i < 26; i++)
        C(c, 166 + sd(i, 7) * 84, 428 + sd(i, 8) * 56, 7, i % 3 ? '#fff7d8' : '#ffe08a', 0);
      Q(c, 'M134 380 L150 338 L266 338 L282 380 Z', P.red, 5);
      [0, 1, 2].forEach(i =>
        Q(
          c,
          `M${156 + i * 42} 380 L${164 + i * 36} 338 L${182 + i * 36} 338 L${177 + i * 42} 380 Z`,
          P.cream,
          0,
        ),
      );
      B(c, 144, 492, 128, 40, P.red, 4);
      X(c, 'POPCORN', 208, 512, 17, P.cream, { f: 's' });
      [166, 250].forEach(x => {
        C(c, x, 540, 18, P.ink, 2);
        C(c, x, 540, 7, P.gold, 0);
      });
      // the round floor the horses run on
      B(c, 352, 506, 316, 40, '#8a56c2', 5);
      for (let i = 0; i < 10; i++) A.star(c, 372 + i * 31, 526, 0.3, 0, 0);
      // the legs of the big wheel
      L(c, 'M950 290 L836 546 M950 290 L1064 546', '#c9cfdb', 14);
      L(c, 'M886 434 L1014 434', '#c9cfdb', 8);
      B(c, 804, 536, 292, 14, '#6b4a8a', 3);
      // knock down the cans
      B(c, 1216, 252, 330, 294, '#5a2f6a', 5);
      B(c, 1230, 398, 302, 10, P.wood, 2);
      B(c, 1230, 320, 302, 6, P.wood, 2);
      B(c, 1204, 462, 354, 84, P.teal, 5);
      B(c, 1196, 452, 370, 16, P.cream, 4);
      for (let i = 0; i < 6; i++) C(c, 1236 + i * 58, 506, 15, A.PAPEL[i], 2);
      Q(c, 'M1190 256 L1222 190 L1540 190 L1572 256 Z', P.gold, 5);
      for (let i = 0; i < 5; i++)
        Q(
          c,
          poly([
            [1190 + i * 76.4 + 38, 256],
            [1222 + i * 63.6 + 32, 190],
            [1222 + i * 63.6 + 63, 190],
            [1190 + i * 76.4 + 76, 256],
          ]),
          P.pink,
          0,
        );
      [0, 1, 2, 3].forEach(i => {
        const x = 1262 + i * 76;
        ln(
          c,
          [
            [x, 262],
            [x, 276],
          ],
          P.cream,
          2.4,
        );
        // one hook has nothing on it
        if (i !== 2) bear(c, x, 296, 0.44);
        else L(c, `M${x} 276 q0 10 -7 9`, P.cream, 3);
      });
      // the way in
      [1696, 1884].forEach(x => {
        B(c, x - 16, 200, 32, 346, P.red, 5);
        [0, 1, 2, 3, 4].forEach(i =>
          Q(
            c,
            `M${x - 16} ${240 + i * 62} L${x + 16} ${216 + i * 62} L${x + 16} ${240 + i * 62} L${x - 16} ${264 + i * 62} Z`,
            P.cream,
            0,
          ),
        );
      });
      Q(c, 'M1664 214 Q1790 96 1916 214 L1916 254 Q1790 146 1664 254 Z', P.gold, 6);
      'PERYA'.split('').forEach((l, i) => {
        const u = (i - 2) / 2.7;
        X(c, l, 1790 + u * 92, 176 + u * u * 26, 34, P.ink, { f: 's', r: u * 0.36 });
      });
      flags(c, 266, 300, 690, 250, 26, 14);
      flags(c, 1090, 220, 1660, 206, 24, 17);
      B(c, 684, 240, 8, 306, '#6b7690', 3);
    },
  };
  LIVE.perya = (c, o) => {
    // the wheel
    if (o.see(680, 1220)) {
      const a = o.wheel || 0,
        r = 218;
      glow(c, 950, 290, 170, '#c06aff', 0.4);
      const ring = new Path2D();
      ring.arc(950, 290, r, 0, 7);
      L(c, ring, '#e9e2f4', 9);
      const inner = new Path2D();
      inner.arc(950, 290, r * 0.62, 0, 7);
      L(c, inner, '#b9a4d8', 4);
      const sp = new Path2D(),
        pt = (i, q) => [950 + Math.cos(a + (i * Math.PI) / 4) * q, 290 + Math.sin(a + (i * Math.PI) / 4) * q];
      for (let i = 0; i < 8; i++) {
        sp.moveTo(950, 290);
        sp.lineTo(...pt(i, r));
      }
      L(c, sp, '#b9a4d8', 4);
      for (let i = 0; i < 24; i++) {
        const t = a + (i * Math.PI) / 12;
        c.fillStyle = A.LC[i % 4];
        c.globalAlpha = 0.45 + 0.55 * A.lum(i, 2);
        c.beginPath();
        c.arc(950 + Math.cos(t) * r, 290 + Math.sin(t) * r, 5, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 8; i++) {
        const [x, y] = pt(i, r),
          k = A.PAPEL[i % 7];
        at(
          c,
          x,
          y,
          1,
          () => {
            L(c, 'M0 0 L-19 26 M0 0 L19 26', '#e9e2f4', 3);
            Q(c, 'M-25 26 L25 26 L20 52 L-20 52 Z', k, 3);
            Q(c, 'M-28 8 Q0 -10 28 8 Z', k, 2);
          },
          Math.sin(R.t * 1.5 + i) * 0.05,
        );
      }
      C(c, 950, 290, 24, P.gold, 4);
      A.star(c, 950, 290, 0.6, a, 1);
      pool(c, 950, 640, 260, '#c06aff', 0.4);
    }
    // the horses
    if (o.see(330, 700))
      inLight(c, o, 510, 400, () => {
        const t = R.t * (o.poke === 'kabayo' ? 1.6 : 0.6);
        B(c, 498, 300, 24, 210, P.gold, 3);
        [...Array(5).keys()]
          .map(i => {
            const q = t + (i * Math.PI * 2) / 5;
            return [510 + Math.cos(q) * 118, Math.sin(q), i];
          })
          .sort((a, b) => a[1] - b[1])
          .forEach(([x, z, i]) => {
            const y = 456 + z * 12 + Math.sin(R.t * 3 + i * 2) * 9,
              s = 0.84 + z * 0.12,
              f = z > 0 ? -1 : 1;
            B(c, x - 2, 304, 4, 210 + z * 10, '#f4e3b0', 0, 0);
            at(c, x, y, s, () => {
              c.scale(f, 1);
              L(c, 'M-22 14 L-32 38 M-14 16 L-10 40 M18 14 L30 34 M12 16 L10 40', A.PAPEL[(i * 2) % 7], 7);
              Q(
                c,
                'M-32 -4 Q-30 -18 0 -14 Q16 -16 24 -36 L30 -48 L36 -38 L50 -26 L46 -18 L34 -20 Q36 10 18 16 L-20 16 Q-34 12 -32 -4 Z',
                A.PAPEL[(i * 2) % 7],
                3,
              );
              L(c, 'M-32 -4 Q-48 2 -44 20', P.cream, 6);
              Q(c, 'M-10 -16 L12 -16 L8 -4 L-6 -4 Z', P.gold, 1);
              C(c, 37, -30, 2.4, P.ink, 0);
            });
          });
        Q(
          c,
          'M336 310 Q400 232 510 196 Q620 232 684 310 Q640 326 596 310 Q552 328 510 310 Q468 328 424 310 Q380 326 336 310 Z',
          P.pink,
          6,
        );
        Q(c, 'M424 310 Q440 240 510 196 Q580 240 596 310 Q552 328 510 310 Q468 328 424 310 Z', P.cream, 0);
        Q(c, 'M486 312 Q492 240 510 196 Q528 240 534 312 Q522 318 510 310 Q498 318 486 312 Z', P.pink, 0);
        C(c, 510, 192, 10, P.gold, 2);
        A.string(c, 340, 316, 680, 316, 5, 18, true, 2);
        pool(c, 510, 630, 170, '#ff8ab0', 0.4);
      });
    if (o.see(130, 290)) {
      glow(c, 208, 440, 90, '#ffd98a', 0.6);
      for (let i = 0; i < 4; i++) {
        const u = (R.t * 1.3 + i * 0.27) % 1;
        C(c, 176 + i * 21, 430 - Math.sin(u * Math.PI) * 34, 6, '#fff7d8', 0);
      }
    }
    if (o.see(1180, 1580)) {
      A.string(c, 1196, 262, 1566, 262, 8, 20, true, 1);
      glow(c, 1381, 340, 200, '#ffd98a', 0.3);
      A.cans(c);
    }
    if (o.see(1640, 1900)) {
      for (let i = 0; i < 13; i++) {
        const u = i / 12,
          v = 1 - u;
        A.bulb(
          c,
          v * v * 1667 + 2 * v * u * 1790 + u * u * 1913,
          v * v * 222 + 2 * v * u * 104 + u * u * 222,
          i,
          true,
          2,
          5,
        );
      }
    }
    if (o.see(260, 700)) A.string(c, 266, 290, 690, 240, 24, 22, true, 1);
    if (o.see(1080, 1670)) A.string(c, 1090, 210, 1660, 196, 22, 30, true, 1, 2);
  };

  // ======== Inside Aling Nena's store, 820 wide ========
  const goods = (c, x, y, w, seed, h = 40) => {
    for (let i = 0, q = x; q < x + w - 14; i++) {
      const g = 16 + sd(i, seed) * 14,
        t = h * (0.6 + sd(i, seed + 1) * 0.4),
        k = A.PAPEL[(i * 3 + seed) % 8];
      if (q + g > x + w) break;
      if (sd(i, seed + 2) > 0.6) {
        B(c, q, y - t * 0.8, g, t * 0.8, k, 2, 1);
        C(c, q + g / 2, y - t * 0.8, g / 2, '#c9cfdb', 0, 3);
      } else {
        B(c, q, y - t, g, t, k, 2, 1);
        B(c, q + 3, y - t * 0.62, g - 6, t * 0.26, '#ffffffb0', 0, 0);
      }
      q += g + 3;
    }
  };
  PLACE.tindahan = {
    main: c => {
      B(c, -10, -10, 840, 560, '#4aa197', 0, 0);
      for (let i = 0; i < 24; i++) B(c, i * 36, -10, 3, 560, '#3f8f86', 0, 0);
      B(c, -10, 536, 840, 200, '#b0704a', 0, 0);
      for (let i = 0; i < 14; i++)
        ln(
          c,
          [
            [i * 66, 540],
            [i * 66 + (i - 6.5) * 24, 730],
          ],
          '#96593a',
          2,
        );
      [574, 630].forEach(y =>
        ln(
          c,
          [
            [-10, y],
            [830, y],
          ],
          '#96593a',
          2,
        ),
      );
      eave(c, -10, 540, 840, 40);
      // the window she sells through, from the inside
      B(c, 268, 176, 304, 220, P.wood, 5);
      const g = c.createLinearGradient(0, 188, 0, 384);
      g.addColorStop(0, '#152752');
      g.addColorStop(1, '#4a66a0');
      c.fillStyle = g;
      c.fillRect(280, 188, 280, 196);
      Q(
        c,
        'M280 384 L280 330 L330 300 L380 330 L420 316 L470 288 L520 320 L560 310 L560 384 Z',
        '#2c4a72',
        0,
      );
      [
        [312, 342],
        [454, 330],
        [500, 334],
      ].forEach(([x, y]) => B(c, x, y, 14, 17, '#ffd98a', 0, 0));
      for (let i = 0; i <= 10; i++)
        ln(
          c,
          [
            [280 + i * 28, 188],
            [280 + i * 28, 384],
          ],
          '#2a5f59',
          4,
        );
      [250, 320].forEach(y =>
        ln(
          c,
          [
            [280, y],
            [560, y],
          ],
          '#2a5f59',
          4,
        ),
      );
      // shelves on both sides
      [
        [40, 206],
        [596, 186],
      ].forEach(([x, w], k) => {
        B(c, x - 8, 150, w + 16, 250, '#2f7068', 2);
        [208, 270, 332, 394].forEach((y, i) => {
          goods(c, x, y, w, 3 + i * 4 + k * 17, 48);
          B(c, x - 8, y, w + 16, 9, P.wood, 3);
        });
      });
      // things that hang in strips
      B(c, 262, 128, 316, 9, P.wood, 3);
      for (let i = 0; i < 11; i++)
        for (let j = 0; j < 2 + (i % 2); j++)
          B(c, 270 + i * 28, 138 + j * 22, 20, 20, A.PAPEL[(i * 2 + j) % 8], 1, 1);
      // the counter and its jars
      B(c, 250, 424, 340, 122, P.wood, 5);
      for (let i = 0; i < 5; i++) B(c, 262 + i * 66, 440, 54, 92, P.wood2, 0, 1);
      B(c, 240, 410, 360, 18, '#c98a4e', 4);
      [276, 330, 384].forEach((x, i) => {
        Q(
          c,
          `M${x - 21} 410 L${x - 21} 368 Q${x - 21} 358 ${x - 13} 356 L${x + 13} 356 Q${x + 21} 358 ${x + 21} 368 L${x + 21} 410 Z`,
          '#dff1f5',
          2,
        );
        for (let j = 0; j < 13; j++)
          C(c, x - 13 + (j % 4) * 9, 404 - ((j / 4) | 0) * 9, 5, A.PAPEL[(j * 2 + i * 3) % 7], 0);
        B(c, x - 17, 346, 34, 12, [P.red, P.gold, P.blue][i], 2);
      });
      // the radio
      B(c, 494, 366, 84, 44, P.red, 4);
      C(c, 516, 388, 14, '#2b2630', 0);
      B(c, 538, 376, 32, 12, P.cream, 0, 1);
      L(c, 'M566 366 L584 322', '#c9cfdb', 3);
      // the list
      B(c, 622, 414, 62, 84, P.white, 3);
      X(c, 'LISTA', 653, 426, 12, P.red);
      [438, 449, 460, 471].forEach((y, i) => {
        L(c, `M630 ${y} L${664 + (i % 2) * 10} ${y}`, '#8f8577', 2.4);
        L(c, `M627 ${y + 1} L${672 + (i % 2) * 6} ${y - 1}`, P.red, 1.6);
      });
      X(c, 'S', 634, 486, 15, P.ink, { f: 'h' });
      L(c, 'M644 486 L672 486', '#8f8577', 2.4);
      // rice, and the freezer
      [
        [52, 0.94],
        [104, 1.06],
      ].forEach(([x, s]) =>
        at(c, x + 20, 588, s, () => {
          Q(c, 'M-34 0 Q-44 -56 -30 -84 Q0 -96 30 -84 Q44 -56 34 0 Z', '#e9dfc4', 4);
          Q(c, 'M-28 -84 Q0 -100 28 -84 Q0 -74 -28 -84 Z', '#fffaf0', 0);
          X(c, 'BIGAS', 0, -40, 15, '#8a6a4a');
        }),
      );
      B(c, 698, 452, 128, 96, '#eef3f6', 5);
      B(c, 692, 440, 140, 16, '#cfdbe3', 4);
      X(c, 'ICE CANDY', 762, 500, 16, P.blue, { f: 's' });
    },
  };
  LIVE.tindahan = (c, o) => {
    const s = Math.sin(R.t * 0.8) * 0.02;
    at(
      c,
      420,
      -6,
      1,
      () => {
        L(c, 'M0 0 L0 70', '#33263f', 3);
        C(c, 0, 82, 13, '#fff3c0', 0);
      },
      s,
    );
    cone(c, 420, 78, 280, 0.12);
    glow(c, 420, 78, 90, '#ffd98a', 0.55);
    A.string(c, 20, 118, 800, 118, 12, 30, true, 1);
    // the fan looks left and right, all night long
    const f = Math.sin(R.t * 0.7);
    B(c, 206, 466, 8, 74, '#7b849c', 2);
    C(c, 210, 544, 26, '#7b849c', 2, 7);
    at(c, 210, 446, 1, () => {
      c.scale(0.5 + 0.5 * Math.abs(Math.cos(f * 1.1)), 1);
      C(c, 0, 0, 36, '#e6ebf2', 3);
      C(c, 0, 0, 31, '#8fb8c9', 0);
      c.rotate(R.t * 14);
      [0, 1, 2].forEach(i => {
        c.rotate((Math.PI * 2) / 3);
        C(c, 13, 0, 12, '#dfeef4', 0, 8);
      });
      C(c, 0, 0, 6, P.red, 0);
    });
  };

  // ---- the light in each place on night n: see light.js ----
  const WARM = [222, 160, 82],
    one = (p, k, amb, lamps) => ({
      x0: 0,
      w: (A.TOWNX[p] === undefined ? 820 : { perya: 1900, kalye: 2000 }[p] || 1700) + 8, // a little past the edge of the paper
      amb: Array.isArray(amb[0]) ? amb : [[-60, 2100, amb]],
      lamps,
    }),
    dimmer = (k, a) => k.map(v => Math.round(v * a)),
    strung = (x1, x2, y, k, r = 230) =>
      Array.from({ length: Math.ceil((x2 - x1) / 170) }, (_, i) => ({ x: x1 + 85 + i * 170, y, r, k }));
  // the street is the same night everywhere, a little warmer as the days go by
  A.outside = n => [84 + n * 3, 98 + n * 2, 166 - n];
  A.townLight = {
    kalye: n =>
      one('kalye', 0, A.outside(n), [
        { x: 508, y: 200, r: 330, k: dimmer(WARM, 0.8), sy: 1.35 },
        { x: 1526, y: 200, r: 330, k: dimmer(WARM, 0.8), sy: 1.35 },
        { x: 2121, y: 400, r: 230, k: [168, 132, 76] }, // Aling Nena's, just over the edge
        { x: 512, y: 400, r: 130, k: dimmer(WARM, n >= 4 ? 0.7 : 0.25) },
        ...KWIN.filter(q => n >= q[4]).map(([x, y, w, h]) => ({
          x: x + w / 2,
          y: y + h * 0.7,
          r: 150,
          k: [104, 72, 34],
        })),
        ...KPAR.filter(q => n >= q[4]).map(([x, y, s]) => ({
          x,
          y: y + 20,
          r: 150 + s * 200,
          k: [140, 82, 44],
        })),
        ...(n >= 4 ? strung(140, 440, 150, [70, 46, 40]) : []),
        ...(n >= 6 ? strung(592, 870, 350, [90, 58, 48]) : []),
        ...(n >= 5 ? strung(1488, 1812, 270, [80, 54, 48]) : []),
        ...(n >= 7 ? strung(1148, 1474, 130, [80, 54, 48]) : []),
      ]),
    shed: n =>
      one('shed', 0, A.outside(n), [
        { x: 600, y: 200, r: 320, k: dimmer(WARM, 0.8), sy: 1.35 },
        { x: 1380, y: 200, r: 320, k: dimmer(WARM, 0.8), sy: 1.35 },
        ...(n >= 6 ? [{ x: -127, y: 190, r: 270, k: [180, 126, 90] }] : []), // the gate of the fair
        { x: 854, y: 300, r: 330, k: [160, 178, 196] },
        ...HANG.map(([x, y]) => ({ x, y: y + 12, r: 150, k: [130, 88, 40] })),
        ...strung(620, 1100, 290, [60, 42, 44], 200),
      ]),
    court: n =>
      one(
        'court',
        0,
        A.outside(n).map(v => v + 22),
        [
          ...[340, 900, 1410].map(x => ({ x, y: 150, r: 430, k: [196, 176, 130], sy: 1.25 })),
          { x: 259, y: 408, r: 150, k: [30, 90, 120] },
        ],
      ),
    roof: n =>
      one('roof', 0, A.outside(n), [
        ...strung(212, 860, 260, [130, 92, 66], 270),
        ...strung(860, 1290, 240, [130, 92, 66], 270),
        { x: 118, y: 340, r: 230, k: [190, 134, 70] },
      ]),
    perya: n =>
      one(
        'perya',
        0,
        // purple in the middle of the fair, and the night of the street where the street begins
        Array.from({ length: 63 }, (_, i) => {
          const u = R.clamp((i - 1) / 60, 0, 1) ** 2;
          return [
            i ? 1392 + i * 8 : -60,
            i === 62 ? 2100 : 1400 + i * 8,
            A.outside(n).map((v, j) => Math.round([112, 88, 160][j] * (1 - u) + v * u)),
          ];
        }),
        [
          { x: 510, y: 330, r: 330, k: [220, 140, 130] },
          { x: 950, y: 300, r: 420, k: [130, 80, 170] },
          { x: 208, y: 430, r: 210, k: [220, 168, 96] },
          { x: 1381, y: 330, r: 330, k: [216, 160, 100] },
          { x: 1773, y: 190, r: 270, k: [180, 126, 90] },
          ...strung(1090, 1660, 220, [90, 60, 60]),
          ...strung(266, 690, 280, [90, 60, 60]),
        ],
      ),
    tindahan: () =>
      one(
        'tindahan',
        0,
        [104, 92, 112],
        [{ x: 420, y: 110, r: 640, k: [190, 148, 92] }, ...strung(20, 800, 130, [60, 40, 40])],
      ),
  };

  // small pictures of the places, 120 by 90, for the map
  const ground = (c, a, b, y = 66) => {
    c.fillStyle = a;
    c.fillRect(0, 0, 120, 90);
    c.fillStyle = b;
    c.fillRect(0, y, 120, 90 - y);
  };
  A.MAP = {
    bahay: c => {
      ground(c, '#37508c', '#6a7386');
      B(c, 28, 34, 64, 34, '#e2a567', 2);
      Q(c, 'M20 36 L34 14 L86 14 L100 36 Z', '#a0483c', 3);
      B(c, 62, 42, 17, 26, '#b5673e', 1);
      B(c, 36, 43, 17, 14, '#ffd98a', 0);
      glow(c, 86, 44, 30, '#ffc661', 1);
      C(c, 86, 44, 4, '#fff3c0', 0);
    },
    tindahan: c => {
      ground(c, '#37508c', '#6a7386');
      B(c, 28, 36, 64, 34, '#3f8f86', 2);
      B(c, 35, 42, 50, 15, '#ffe6a6', 0);
      Q(c, 'M22 36 L32 20 L88 20 L98 36 Z', P.pink, 3);
      [0, 1, 2].forEach(i =>
        Q(c, `M${34 + i * 25} 36 L${40 + i * 19} 20 L${49 + i * 19} 20 L${46 + i * 25} 36 Z`, P.cream, 0),
      );
    },
    kalye: c => {
      ground(c, '#37508c', '#6a7386');
      [
        [8, 30, 30, '#3f8f86', '#a0483c'],
        [44, 38, 32, '#e2b54f', '#2f7f86'],
        [82, 24, 30, '#d9717c', '#8a56c2'],
      ].forEach(([x, y, w, k, r]) => {
        B(c, x, y, w, 68 - y, k, 2);
        Q(c, `M${x - 4} ${y + 1} L${x + 4} ${y - 12} L${x + w - 4} ${y - 12} L${x + w + 4} ${y + 1} Z`, r, 2);
        B(c, x + w / 2 - 5, y + 9, 10, 11, '#ffd98a', 0);
      });
    },
    shed: c => {
      ground(c, '#29437f', '#474e68');
      B(c, 30, 42, 60, 26, '#ded5c0', 2);
      [28, 86].forEach(x => B(c, x, 28, 6, 40, '#b9ae98', 1));
      Q(c, 'M18 32 Q60 12 102 32 L102 38 Q60 20 18 38 Z', '#c9483c', 3);
      B(c, 38, 54, 44, 5, P.wood, 1);
    },
    court: c => {
      ground(c, '#37508c', '#2f7d5e', 60);
      Q(c, 'M4 30 Q60 -4 116 30 L116 36 Q60 4 4 36 Z', '#55617f', 2);
      [10, 104].forEach(x => B(c, x, 32, 6, 34, '#8f9ab5', 1));
      B(c, 48, 28, 24, 18, P.white, 2);
      L(c, 'M54 50 L66 50', '#e0512c', 4);
      A.ball(c, 60, 72, 0);
    },
    roof: c => {
      ground(c, '#223a78', '#a37a68', 64);
      C(c, 92, 20, 9, '#fff1c4', 0);
      for (let i = 0; i < 6; i++) B(c, 6 + i * 19, 44 + (i % 3) * 4, 15, 20, '#3a6488', 1);
      for (let i = 0; i < 6; i++) B(c, 11 + i * 19, 50 + (i % 3) * 4, 5, 6, '#ffd98a', 0, 0);
      B(c, -4, 58, 128, 9, '#b3a4cb', 2);
    },
    perya: c => {
      ground(c, '#43286e', '#8a5f58');
      const p = new Path2D();
      p.arc(60, 38, 28, 0, 7);
      L(c, 'M60 38 L44 72 M60 38 L76 72', '#c9cfdb', 4);
      L(c, p, '#e9e2f4', 3);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        L(
          c,
          poly([
            [60, 38],
            [60 + Math.cos(a) * 28, 38 + Math.sin(a) * 28],
            [60, 38],
          ]),
          '#b9a4d8',
          1.4,
        );
        C(c, 60 + Math.cos(a) * 28, 38 + Math.sin(a) * 28, 5, A.PAPEL[i % 7], 1);
      }
    },
  };
  Object.assign(A.WORD, {
    sarisari: c =>
      at(c, 0, 0, 1.5, () => {
        c.translate(0, -2);
        A.MAP.tindahan(c);
      }),
    jeepney: c => {
      c.fillStyle = '#29437f';
      c.fillRect(0, 0, 180, 130);
      c.fillStyle = '#474e68';
      c.fillRect(0, 98, 180, 32);
      A.jeep(c, 88, 112, 0.42);
    },
    perya: c => at(c, 0, -2, 1.5, () => A.MAP.perya(c)),
  });
})();
