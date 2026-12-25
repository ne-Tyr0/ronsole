// The people. Head, hair and body are painted once as soft paper and tinted once for the light they stand in. Arms and
// legs are drawn live, each as one smooth shape that bends, so no joint ever shows.
// S is only ever a person-shaped hole.
(() => {
  const R = window.RF,
    A = R.art,
    { P, Q, C, L } = A,
    TAU = Math.PI * 2,
    dim = A.dim,
    lit = A.lit;
  const WHO = (A.WHO = {
    Andoy: { skin: '#d59a6a', hair: '#33222b', shirt: '#3f6fb5', pants: '#3b3658', shoe: '#efe3cf' },
    Jepoy: { skin: '#c08454', hair: '#241a20', shirt: '#f27a30', pants: '#3f5272', shoe: '#d63a3a' },
    Tonyang: { skin: '#e2b080', hair: '#4a2b26', shirt: '#dc3a70', pants: '#4d3d6c', shoe: '#fff4dd' },
    Bok: { skin: '#b57a4c', hair: '#2a1e22', shirt: '#3a9d5d', pants: '#6a5744', shoe: '#40506a' },
    'Aling Nena': {
      skin: '#cf9668',
      hair: '#766670',
      shirt: '#8a56c2',
      pants: '#8a56c2',
      shoe: '#e23c74',
      dress: 40,
    },
    Buchoy: {
      skin: '#c98d5e',
      hair: '#251a1f',
      shirt: '#ffc23d',
      pants: '#3f6fb5',
      shoe: '#e6502f',
      s: 0.64,
    },
    Nene: {
      skin: '#dba877',
      hair: '#35222a',
      shirt: '#ff7aa8',
      pants: '#ff7aa8',
      shoe: '#8a56c2',
      s: 0.58,
      dress: 30,
    },
    S: { hole: 1 },
  });

  // ---- the shapes that never bend, as seen when facing right ----
  const HEAD =
    'M-34 -6 C-36 -28 -20 -38 2 -38 C25 -38 37 -25 37 -4 C38 8 35 20 27 28 C20 35 12 37 3 37 C-10 37 -22 32 -29 21 C-33 14 -34 4 -34 -6 Z';
  // around the ankle, the floor is 9 under it
  const SHOE =
      'M-9.500 -5 C-12.500 1 -13 6 -11 10 L19 10 C24 9 22.500 2 15 0 C11 -1 9.500 -3 8.500 -6 C3 -8 -5 -8 -9.500 -5 Z',
    SOLE =
      'M-12.200 6.500 C-2 7.200 12 7.200 22 6.500 C22.500 9 21.500 10.500 19 10.500 L-9.500 10.500 C-12 10.500 -12.700 9 -12.200 6.500 Z',
    BODY =
      'M-12 -80 C-20 -76 -33 -76 -34 -62 L-30 -32 C-30 -18 -32 -6 -33 7 C-18 13 18 13 33 7 C32 -6 30 -18 30 -32 L34 -62 C33 -76 20 -76 12 -80 C7 -74 -7 -74 -12 -80 Z';
  const dress = h => {
    const x = 36 + h * 0.12;
    return `M-12 -80 C-20 -76 -32 -76 -33 -62 L-26 -34 C-31 -10 -37 14 -${x} ${h} C-20 ${h + 7} 20 ${h + 7} ${x} ${h} C37 14 31 -10 26 -34 L33 -62 C32 -76 20 -76 12 -80 C7 -74 -7 -74 -12 -80 Z`;
  };

  // hair, front part, painted on the head sheet. The lines are locks, the last one is the shine
  const HAIR = {
    Andoy(c, k) {
      Q(c, 'M-10 -44 C-15 -58 -3 -67 9 -62 C2 -58 2 -52 8 -46 Z', k, 2);
      Q(c, 'M4 -45 C5 -56 16 -60 25 -53 C18 -52 14 -48 15 -43 Z', k, 2);
      Q(
        c,
        'M-36 10 C-46 -14 -39 -41 -12 -47 C2 -52 14 -49 20 -45 C36 -42 45 -24 38 -4 C35 -11 32 -16 27 -20 C22 -13 13 -12 5 -16 C8 -20 9 -23 9 -27 C1 -16 -13 -13 -22 -16 C-27 -10 -29 -2 -28 9 C-31 13 -34 13 -36 10 Z',
        k,
        3,
      );
      L(
        c,
        'M-24 -20 C-18 -24 -12 -31 -9 -38 M9 -27 C11 -33 11 -38 9 -43 M27 -20 C27 -28 24 -36 19 -41',
        dim(k, 0.45),
        2,
      );
      L(c, 'M-31 -22 C-28 -34 -18 -41 -6 -43', lit(k, 0.3), 3.4);
    },
    Jepoy(c, k) {
      Q(c, 'M-35 8 C-42 -8 -38 -26 -30 -32 L-22 -14 C-28 -8 -29 0 -28 8 Z', dim(k, 0.2), 1);
      Q(
        c,
        'M-34 -12 C-42 -32 -30 -45 -16 -46 L-14 -55 L-4 -48 L4 -58 L11 -48 L22 -53 L24 -43 C36 -38 41 -24 37 -8 L29 -23 L22 -11 L12 -25 L3 -11 L-7 -26 L-15 -12 L-25 -22 Z',
        k,
        3,
      );
      L(c, 'M-7 -26 L-5 -38 M12 -25 L12 -37 M29 -23 L25 -34', dim(k, 0.45), 2);
      L(c, 'M-29 -26 C-25 -36 -16 -40 -8 -41', lit(k, 0.3), 3.2);
    },
    Tonyang(c, k) {
      Q(
        c,
        'M-39 16 C-48 -18 -36 -46 0 -47 C36 -48 47 -20 40 12 C37 6 35 -4 32 -13 C24 -11 14 -15 8 -24 C-2 -12 -18 -8 -29 -9 C-31 0 -32 10 -33 18 C-36 20 -38 19 -39 16 Z',
        k,
        3,
      );
      L(
        c,
        'M8 -24 C3 -30 0 -37 1 -44 M8 -24 C14 -30 17 -36 17 -43 M-29 -9 C-26 -19 -20 -27 -14 -32',
        dim(k, 0.4),
        2,
      );
      L(c, 'M-34 -16 C-31 -32 -20 -40 -7 -42', lit(k, 0.32), 3.6);
      Q(
        c,
        'M-30 -30 C-38 -38 -40 -26 -32 -24 C-42 -20 -34 -12 -28 -20 C-22 -14 -16 -24 -25 -26 C-20 -34 -28 -38 -30 -30 Z',
        P.gold,
        1,
      );
    },
    Bok(c, k) {
      Q(
        c,
        'M-35 0 C-42 -26 -28 -43 0 -43 C28 -43 41 -28 37 -4 C35 -12 33 -17 29 -20 C16 -26 -8 -27 -22 -21 C-27 -15 -29 -8 -29 0 C-31 4 -34 4 -35 0 Z',
        k,
        3,
      );
      L(c, 'M-18 -23 L-14 -29 M-6 -26 L-3 -32 M8 -26 L10 -32 M20 -23 L21 -29', dim(k, 0.4), 2);
      L(c, 'M-28 -24 C-22 -34 -12 -38 0 -38', lit(k, 0.24), 3.4);
    },
    'Aling Nena'(c, k) {
      C(c, -10, -50, 16, k, 3, 14);
      L(c, 'M-21 -52 C-16 -60 -4 -60 1 -52 M-19 -46 C-14 -52 -7 -52 -2 -47', dim(k, 0.3), 2);
      Q(
        c,
        'M-36 10 C-44 -20 -32 -43 0 -43 C32 -43 44 -20 38 6 C33 -6 26 -15 14 -21 C2 -18 -14 -16 -26 -10 C-29 -3 -30 4 -30 10 C-32 14 -35 14 -36 10 Z',
        k,
        3,
      );
      L(c, 'M14 -21 C6 -27 -2 -34 -6 -41 M14 -21 C22 -27 26 -32 26 -37', dim(k, 0.35), 2);
      L(c, 'M14 -21 C9 -29 7 -36 8 -42', '#d9cfd6', 3.4);
      L(c, 'M-31 -18 C-28 -30 -20 -37 -10 -39', lit(k, 0.35), 3.2);
    },
    Buchoy(c, k) {
      Q(c, 'M-6 -42 C-8 -56 6 -62 16 -54 C9 -53 7 -48 10 -42 Z', k, 2);
      Q(
        c,
        'M-36 2 C-44 -26 -28 -45 0 -45 C28 -45 42 -28 37 -6 C31 -19 22 -24 14 -25 L8 -15 L0 -26 L-8 -15 L-14 -25 C-22 -22 -28 -12 -29 2 C-31 6 -35 6 -36 2 Z',
        k,
        3,
      );
      L(c, 'M-29 -24 C-24 -35 -14 -40 -4 -41', lit(k, 0.28), 3.4);
    },
    Nene(c, k) {
      Q(
        c,
        'M-37 6 C-45 -22 -32 -46 0 -46 C32 -46 45 -24 38 4 C36 -6 33 -13 29 -17 C14 -11 -8 -10 -24 -15 C-28 -8 -30 0 -30 6 C-32 10 -36 10 -37 6 Z',
        k,
        3,
      );
      L(c, 'M-12 -13 L-11 -24 M2 -12 L2 -24 M16 -13 L15 -24', dim(k, 0.4), 2);
      L(c, 'M-31 -20 C-28 -33 -18 -40 -6 -41', lit(k, 0.3), 3.4);
    },
  };
  // what hangs behind the head
  const BACK = {
    Tonyang(c, k) {
      Q(c, 'M-40 -12 C-46 20 -46 46 -36 66 C-24 74 20 74 32 64 C42 44 42 18 39 -10 Z', dim(k, 0.18), 3);
      L(
        c,
        'M-32 14 C-35 34 -33 48 -28 60 M-18 30 C-19 44 -16 56 -12 66 M24 30 C27 44 25 54 22 62',
        dim(k, 0.45),
        2,
      );
    },
    Nene(c, k) {
      [-1, 1].forEach(q => {
        Q(
          c,
          q < 0
            ? 'M-30 0 C-46 -6 -58 6 -56 24 C-54 38 -46 46 -42 48 C-40 34 -36 20 -28 14 Z'
            : 'M30 0 C46 -6 58 6 56 24 C54 38 46 46 42 48 C40 34 36 20 28 14 Z',
          k,
          2,
        );
        C(c, q * 35, 4, 6.5, P.gold, 1);
      });
    },
  };
  // the front of the shirt
  const BODYART = {
    Andoy(c, w) {
      if (w.hood) {
        Q(c, 'M-18 -28 C-10 -34 10 -34 18 -28 L20 -8 C8 -4 -8 -4 -20 -8 Z', lit(w.shirt, 0.12), 1.5);
        Q(c, 'M-24 -74 C-20 -58 20 -58 24 -74 C16 -86 -16 -86 -24 -74 Z', dim(w.shirt, 0.24), 2);
        L(c, 'M-8 -62 C-9 -54 -8 -48 -9 -42 M8 -62 C9 -55 8 -50 9 -45', P.cream, 2.4);
        return;
      }
      const k = lit(w.shirt, 0.42);
      Q(c, 'M-30 -41 C-12 -36 12 -36 30 -41 L29.500 -32 C12 -27 -12 -27 -29.500 -32 Z', k, 0);
      Q(c, 'M-30 -24 C-12 -19 12 -19 30 -24 L30 -15 C12 -10 -12 -10 -30 -15 Z', k, 0);
    },
    Jepoy() {},
    Tonyang(c) {
      A.heart(c, 0, -40, 0.72, '#ffd1e0', 1.5);
      L(c, 'M-31 5 C-16 11 16 11 31 5', '#ffffff55', 2);
    },
    Bok(c, w) {
      Q(c, 'M-9 -71 L0 -50 L9 -71 L6 -36 L-6 -36 Z', lit(w.shirt, 0.22), 1);
      [-46, -40].forEach(y => C(c, 0, y, 1.6, P.cream, 0));
      Q(c, 'M10 -50 L22 -50 L21 -38 L16 -35 L11 -38 Z', lit(w.shirt, 0.2), 1);
    },
    'Aling Nena'(c) {
      for (let i = 0; i < 14; i++) {
        const x = -24 + ((i * 17) % 50),
          y = -58 + i * 7;
        for (let j = 0; j < 5; j++)
          C(c, x + Math.cos(j * 1.257) * 3, y + Math.sin(j * 1.257) * 3, 2, '#ffd9ec', 0);
        C(c, x, y, 1.7, P.gold, 0);
      }
      Q(c, 'M-13 -73 C-8 -60 8 -60 13 -73 L18 -70 C12 -50 -12 -50 -18 -70 Z', '#ffd9ec', 1);
      L(c, 'M-26 -34 C-10 -29 10 -29 26 -34', '#6d3f9e', 3);
    },
    Buchoy(c) {
      Q(
        c,
        A.poly(
          Array.from({ length: 10 }, (_, i) => {
            const a = (i * Math.PI) / 5 - Math.PI / 2,
              r = i % 2 ? 5.4 : 12;
            return [Math.cos(a) * r, -36 + Math.sin(a) * r];
          }),
        ),
        P.white,
        0,
      );
    },
    Nene(c) {
      Q(c, 'M-14 -73 C-8 -58 8 -58 14 -73 L19 -69 C13 -50 -13 -50 -19 -69 Z', P.white, 1);
      L(c, 'M-25 -34 C-10 -29 10 -29 25 -34', P.white, 4);
      for (let i = 0; i < 9; i++) C(c, -22 + ((i * 19) % 46), -20 + i * 5.4, 2.2, '#ffd0e0', 0);
    },
  };
  const neck = (c, w) => {
    Q(c, 'M-8 -86 L-9 -77 C-6 -68 6 -68 9 -77 L8 -86 Z', w.skin, 0);
    const g = c.createLinearGradient(0, -82, 0, -70);
    g.addColorStop(0, 'rgba(70,16,40,.34)');
    g.addColorStop(1, 'rgba(70,16,40,0)');
    c.fillStyle = g;
    c.fill(A.path('M-8 -86 L-9 -77 C-6 -68 6 -68 9 -77 L8 -86 Z'));
  };
  const PARTS = {
    back(c, w, n) {
      if (BACK[n]) BACK[n](c, w.hair);
    },
    head(c, w, n) {
      Q(c, 'M-28 -2 C-38 -6 -43 4 -39 12 C-36 18 -29 17 -27 13 Z', w.skin, 1.5);
      L(c, 'M-36 5 C-33 2 -31 6 -33 10', dim(w.skin, 0.4), 1.8);
      Q(c, HEAD, w.skin, 0);
      // the cheeks and the chin turn away from the light, slowly
      const g = c.createRadialGradient(7, -8, 12, 3, -2, 45);
      g.addColorStop(0, 'rgba(120,34,48,0)');
      g.addColorStop(0.55, 'rgba(120,34,48,.03)');
      g.addColorStop(1, 'rgba(120,34,48,.24)');
      c.fillStyle = g;
      c.fill(A.path(HEAD));
      HAIR[n](c, w.hair);
      if (n === 'Nene') C(c, 26, -34, 5, P.gold, 1);
    },
    body(c, w, n) {
      const d = A.path(w.dress ? dress(w.dress) : BODY);
      if (w.dress) neck(c, w);
      // flat at the shoulders, so the sleeves can flow into it
      Q(c, d, w.shirt, 0);
      c.save();
      c.clip(d);
      BODYART[n](c, w);
      const g = c.createRadialGradient(-20, -66, 26, -14, -56, 100);
      g.addColorStop(0, 'rgba(34,8,60,0)');
      g.addColorStop(0.45, 'rgba(34,8,60,.06)');
      g.addColorStop(1, 'rgba(34,8,60,.3)');
      c.fillStyle = g;
      c.fillRect(-60, -90, 120, 150);
      c.restore();
      if (!w.dress && !w.hood) {
        neck(c, w);
        L(c, 'M-10.500 -77 C-7 -67 7 -67 10.500 -77', lit(w.shirt, 0.22), 3);
      }
    },
  };
  // where each part sits on the sheet: x, y of its joint
  const AT = { head: [66, 72], back: [196, 40], body: [320, 96] },
    BOX = {
      head: [-60, -70, 122, 118],
      back: [-64, -26, 128, 112],
      body: [-52, -92, 104, 146],
    },
    SW = 380,
    SH = 152;
  const sheet = z => {
    const s = R.keep(document.createElement('canvas'));
    s.width = Math.ceil(SW * z);
    s.height = Math.ceil(SH * z);
    return s;
  };
  // the line around a person
  const LINE = 1.5,
    EDGE = 'rgba(34,10,46,.42)';
  let sheets = {},
    tinted = {};
  R.onlost.push(() => ((sheets = {}), (tinted = {})));
  // how much of each box really has paper on it, for each person. Copying empty paper costs as much as copying a face
  const snug = {};
  const trim = (n, sh) => {
    if (snug[n]) return snug[n];
    const N = 4,
      w = SW / N,
      h = Math.ceil(SH / N),
      c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(sh, 0, 0, SW / N, SH / N);
    const d = g.getImageData(0, 0, w, h).data,
      out = {};
    for (const k in BOX) {
      const [a, b] = AT[k],
        [bx, by, bw, bh] = BOX[k];
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1,
        y1 = -1;
      for (let y = Math.floor((b + by) / N); y < (b + by + bh) / N; y++)
        for (let x = Math.floor((a + bx) / N); x < (a + bx + bw) / N; x++)
          if (d[(y * w + x) * 4 + 3]) {
            x0 = Math.min(x0, x);
            x1 = Math.max(x1, x);
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
          }
      if (x1 < 0) {
        out[k] = null;
        continue;
      }
      // one step wider on every side, never past the box
      const l = Math.max(bx, (x0 - 1) * N - a),
        t = Math.max(by, (y0 - 1) * N - b);
      out[k] = [l, t, Math.min(bx + bw, (x1 + 2) * N - a) - l, Math.min(by + bh, (y1 + 2) * N - b) - t];
    }
    return (snug[n] = out);
  };
  // every part of one person at one size, in plain light
  const parts = (n, z) => {
    const w = WHO[n],
      id = n + z + w.shirt + (w.hood ? 'h' : '');
    if (sheets[id]) return sheets[id];
    for (const k in sheets) if (k.startsWith(n + z + '#')) delete sheets[k]; // yesterday's shirt
    const s = (sheets[id] = sheet(z)),
      g = s.getContext('2d'),
      t = A.getTint();
    A.setTint(null);
    g.setTransform(z, 0, 0, z, 0, 0);
    A.rich(
      z,
      () => {
        for (const k in AT) {
          g.save();
          g.translate(...AT[k]);
          PARTS[k](g, w, n);
          g.restore();
        }
      },
      true,
    );
    // one soft line around each part: the same picture moved a little every way, in one dark colour, underneath
    const o = document.createElement('canvas');
    o.width = s.width;
    o.height = s.height;
    const q = o.getContext('2d');
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      q.drawImage(s, Math.cos(a) * LINE * z, Math.sin(a) * LINE * z);
    }
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = EDGE;
    q.fillRect(0, 0, o.width, o.height);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(o, 0, 0);
    A.setTint(t);
    return s;
  };
  // people who have not been drawn for a while give their sheets back: phones close pages that hold too many pictures
  let swept = 0;
  const sweep = () => {
    const now = performance.now();
    if (now - swept < 2000) return;
    swept = now;
    for (const k in sheets)
      if (now - sheets[k].used > 8000) {
        sheets[k].width = 0;
        delete sheets[k];
      }
    for (const n in tinted)
      tinted[n] = tinted[n].filter(e => {
        if (now - e.s.used < 8000) return true;
        e.s.width = 0;
        return false;
      });
  };
  // the same sheet in the colour of the light they stand in. The last two lights are kept
  const lightOn = (n, z) => {
    sweep();
    const s = parts(n, z),
      t = A.getTint();
    s.used = performance.now();
    if (!t) return s;
    const w = WHO[n],
      list = tinted[n] || (tinted[n] = []),
      id = t.id + z + w.shirt + (w.hood ? 'h' : '');
    let e = list.find(q => q.id === id);
    if (e) {
      e.s.used = s.used;
      return e.s;
    }
    e = list.length > 1 ? list.shift() : { s: sheet(z) };
    if (e.s.width !== s.width) e.s = sheet(z);
    e.id = id;
    e.s.used = s.used;
    list.push(e);
    const g = e.s.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    // on black first: light must not brighten the soft edges of the shadows
    g.globalCompositeOperation = 'copy';
    g.fillStyle = '#000';
    g.fillRect(0, 0, s.width, s.height);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(s, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = `rgb(${t.v.map(Math.round)})`;
    g.fillRect(0, 0, s.width, s.height);
    if (t.g) {
      g.globalCompositeOperation = 'saturation';
      g.globalAlpha = t.g;
      g.fillStyle = '#808080';
      g.fillRect(0, 0, s.width, s.height);
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(s, 0, 0);
    g.globalCompositeOperation = 'source-over';
    return e.s;
  };
  // S: the same person as one white shape, with no features at all
  const HOLE = {
    head: c =>
      c.fill(
        A.path('M-37 8 C-46 -20 -34 -46 0 -47 C34 -48 46 -22 38 6 C38 22 24 37 3 37 C-18 37 -32 26 -37 8 Z'),
      ),
    back: () => {},
    body: c => (c.fill(A.path(BODY)), c.fillRect(-9, -90, 18, 20), c.fillRect(-13, -79, 26, 14)),
  };

  // ---- arms and legs ----
  // the line down the middle: from a towards b, round the corner, on to e. r: how early the corner starts
  const spine = (a, b, e, r) => {
    const unit = (p, q) => {
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        return [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
      },
      u = unit(b, a),
      v = unit(b, e),
      p = [b[0] + u[0] * r, b[1] + u[1] * r],
      q = [b[0] + v[0] * r, b[1] + v[1] * r],
      out = [{ x: a[0], y: a[1], t: [-u[0], -u[1]], l: 0 }],
      add = (x, y, t) => {
        const o = out[out.length - 1];
        out.push({ x, y, t, l: o.l + Math.hypot(x - o.x, y - o.y) });
      };
    for (let i = 0; i <= 6; i++) {
      const k = i / 6,
        m = 1 - k,
        t = unit([0, 0], [-u[0] * m + v[0] * k, -u[1] * m + v[1] * k]);
      add(m * m * p[0] + 2 * m * k * b[0] + k * k * q[0], m * m * p[1] + 2 * m * k * b[1] + k * k * q[1], t);
    }
    add(e[0], e[1], v);
    return out;
  };
  // the skin around that line, from length f to length g. w(l): half as wide as it is there.
  // open: only its two sides, for a line that must not cross the shoulder
  const hull = (s, f, g, w, open) => {
    const n = s.length,
      at = l => {
        let i = 1;
        while (i < n - 1 && s[i].l < l) i++;
        const a = s[i - 1],
          b = s[i],
          k = R.clamp((l - a.l) / (b.l - a.l || 1), 0, 1);
        return {
          x: a.x + (b.x - a.x) * k,
          y: a.y + (b.y - a.y) * k,
          t: [a.t[0] + (b.t[0] - a.t[0]) * k, a.t[1] + (b.t[1] - a.t[1]) * k],
          l,
        };
      },
      q = [at(f), ...s.filter(o => o.l > f + 0.5 && o.l < g - 0.5), at(g)],
      p = new Path2D(),
      side = (o, d) => [o.x + o.t[1] * w(o.l) * d, o.y - o.t[0] * w(o.l) * d];
    q.forEach((o, i) => p[i ? 'lineTo' : 'moveTo'](...side(o, 1)));
    if (open) p.moveTo(...side(q[q.length - 1], -1));
    for (let i = q.length - 1; i >= 0; i--) p.lineTo(...side(q[i], -1));
    if (!open) p.closePath();
    return p;
  };
  const ball = (p, x, y, rx, ry = rx, r = 0) => {
    p.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r));
    p.ellipse(x, y, rx, ry, r, 0, TAU);
  };
  const edge = (c, p) => {
    c.strokeStyle = EDGE;
    c.lineWidth = LINE * 2;
    c.lineJoin = 'round';
    c.lineCap = 'butt';
    c.stroke(p);
  };
  const ease = (a, b, k) => a + (b - a) * R.clamp(k, 0, 1);

  // ---- the face, drawn live so it can blink, look and talk ----
  const face = (c, n, m, o, t, x) => {
    const w = WHO[n],
      e = '#2b1626',
      kid = w.s,
      happy = m > 0.75 && !o.talk,
      blink = (t * 0.27 + x * 0.013) % 1 < 0.03 || o.shut,
      lx = (o.look || 0) * 1.1,
      ey = kid ? 4 : 2,
      eyes = [-1.5, 20.5];
    // cheeks
    c.fillStyle = 'rgba(232,80,96,.24)';
    c.beginPath();
    c.ellipse(-10, 14, 7.5, 5, 0, 0, TAU);
    c.ellipse(29, 14, 6, 5, 0, 0, TAU);
    c.fill();
    if (happy && !o.open)
      L(
        c,
        `M-7 ${ey + 1} Q-1.500 ${ey - 7} 4 ${ey + 1} M15.500 ${ey + 1} Q21 ${ey - 7} 26 ${ey + 1}`,
        e,
        3.4,
      );
    else if (blink)
      L(c, `M-7 ${ey + 1} Q-1.500 ${ey + 4} 4 ${ey + 1} M15.500 ${ey + 1} Q21 ${ey + 4} 26 ${ey + 1}`, e, 3);
    else {
      const low = R.clamp(-m, 0, 1);
      eyes.forEach((q, i) => {
        C(c, q + lx, ey, 4.5, e, 0, 6.2);
        c.fillStyle = 'rgba(255,255,255,.92)';
        c.beginPath();
        c.arc(q + lx + 1.4, ey - 2.4, 1.7, 0, TAU);
        c.fill();
        c.globalAlpha *= 0.45;
        c.beginPath();
        c.arc(q + lx - 1.5, ey + 2.6, 1.1, 0, TAU);
        c.fill();
        c.globalAlpha /= 0.45;
        // the lid comes down when he is low, on the outside first
        if (low > 0.05) {
          const s = i ? 1 : -1,
            h = ease(0.6, 1.2, low);
          c.save();
          c.translate(q + lx, ey);
          c.rotate(s * 0.2);
          c.fillStyle = A.flat(w.skin);
          c.beginPath();
          c.ellipse(0, 0, 5.6, 7.4, 0, -Math.PI / 2 - h, -Math.PI / 2 + h);
          c.fill();
          const y = -7.4 * Math.cos(h),
            x = 5.6 * Math.sin(h);
          L(
            c,
            `M${(-x - 0.6).toFixed(2)} ${(y + 0.6).toFixed(2)} Q0 ${(y - 1.8).toFixed(2)} ${(x + 0.6).toFixed(2)} ${(y + 0.6).toFixed(2)}`,
            e,
            1.9,
          );
          c.restore();
        }
        if (n === 'Tonyang' || n === 'Nene' || n === 'Aling Nena') {
          const s = i ? 1 : -1,
            x = q + lx;
          c.strokeStyle = e;
          c.lineWidth = 2;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(x - s * 1.5, ey - 6.2);
          c.quadraticCurveTo(x + s * 3.6, ey - 6, x + s * 6.8, ey - 4.2);
          c.stroke();
        }
      });
    }
    // brows: up and level when glad, inner ends up when sad
    const b = R.clamp(-m, 0.16, 1) * 4.6,
      by = ey - 14.5 - (happy ? 2 : 0) - Math.max(0, m) * 1.5,
      bk = n === 'Aling Nena' ? '#6b5b62' : w.hair,
      br = new Path2D();
    br.moveTo(-9, by + b * 0.55);
    br.quadraticCurveTo(-3, by - 3.4, 5, by - b * 0.8);
    br.moveTo(15, by - b * 0.8);
    br.quadraticCurveTo(23, by - 3.4, 28, by + b * 0.55);
    L(c, br, bk, kid ? 2.6 : 3.2);
    L(c, 'M11 7 Q15.500 10 10.500 12.500', A.dim(w.skin, 0.4), 2.2);
    if (n === 'Aling Nena') {
      c.lineWidth = 2;
      c.strokeStyle = '#5b3a2c';
      c.beginPath();
      c.arc(-1.5, ey + 1, 9.4, 0, TAU);
      c.moveTo(30, ey + 1);
      c.arc(20.5, ey + 1, 9.4, 0, TAU);
      c.moveTo(8, ey);
      c.lineTo(11, ey);
      c.stroke();
    }
    const mp = new Path2D(),
      my = 21;
    if (o.talk) {
      const v = Math.abs(Math.sin(t * 13) * Math.sin(t * 7.3 + 1));
      if (v > 0.12) {
        const h = 2.5 + v * 6.5,
          ww = 7.5 - v * 1.5;
        C(c, 10, my, ww, '#6d1f33', 0, h);
        if (v > 0.45) {
          c.save();
          c.beginPath();
          c.ellipse(10, my, ww, h, 0, 0, TAU);
          c.clip();
          C(c, 10, my + h, ww * 0.8, '#e06a78', 0, h * 0.6);
          c.restore();
        }
        return;
      }
      L(c, `M4 ${my} Q10 ${my + 2 + m * 2} 16 ${my}`, '#6d1f33', 3);
      return;
    }
    if (happy) {
      Q(
        c,
        `M0 ${my - 3} Q10 ${my - 0.5} 20 ${my - 3} Q18 ${my + 9} 10 ${my + 9} Q2 ${my + 9} 0 ${my - 3} Z`,
        '#6d1f33',
        0,
      );
      Q(
        c,
        `M2 ${my - 2.4} Q10 ${my - 0.2} 18 ${my - 2.4} L17 ${my + 1} Q10 ${my + 2.6} 3 ${my + 1} Z`,
        '#fffaf0',
        0,
      );
      if (n === 'Buchoy')
        Q(c, `M11 ${my - 1.6} L15 ${my - 2} L14.500 ${my + 1.8} L11 ${my + 2.2} Z`, '#6d1f33', 0);
      return;
    }
    mp.moveTo(2.5, my - m * 2.4);
    mp.quadraticCurveTo(10, my + m * 9, 17.5, my - m * 2.4);
    L(c, mp, '#6d1f33', 3.1);
  };

  // ---- the puppet ----
  // o: walk, run, face, mood, talk, sit, cheer, arm (turns the front arm), hold(c) in the front hand, tilt, look, hop,
  // q (squash), s (size), shut, tear, hat, still, noshade
  // the tint may depend on where they stand: { at(x, y) } gives the colour of the light there
  const turns = new WeakMap();
  A.person = (c, x, y, who, o = {}) => {
    const t = A.getTint();
    if (!t || !t.at) return puppet(c, x, y, who, o);
    A.setTint(t.at(x, y - 130));
    puppet(c, x, y, who, o);
    A.setTint(t);
  };
  const puppet = (c, x, y, who, o) => {
    const hole = who === 'S',
      w = WHO[who],
      m = R.clamp(o.mood === undefined ? 0.3 : o.mood, -1, 1),
      s = (o.s || 1) * (w.s || 1),
      seed = who.length * 1.7,
      t = o.still ? 0 : R.t + seed,
      wk = o.walk || 0,
      run = o.run ? 1.35 : 1,
      sp = (w.s ? 15 : 12.4) * run,
      ph = t * sp;
    // turning round: the paper flips over, edge on for a moment
    let f = o.face || 1;
    if (!o.still) {
      let m2 = turns.get(c);
      if (!m2) turns.set(c, (m2 = {}));
      const q = m2[who] || (m2[who] = { v: f, t: R.t });
      const d = Math.min(0.1, Math.max(0, R.t - q.t));
      if (R.t - q.t > 0.4 || R.t < q.t) q.v = f;
      q.t = R.t;
      q.v += R.clamp(f - q.v, -d * 13, d * 13);
      f = Math.abs(q.v) < 0.14 ? 0.14 * (q.v < 0 ? -1 : 1) : q.v;
    }
    c.save();
    c.translate(x, y - (o.hop || 0));
    const sq = o.q || 0;
    c.scale(s * f * (1 + sq * 0.07), s * (1 - sq * 0.09));
    // how big is this really? portraits are drawn much larger than people in a room
    const tr = c.getTransform(),
      need = Math.hypot(tr.c, tr.d) / (w.s || 1),
      base = R.clamp(R.K * 1.2, 1, 2.2),
      z = +(need > base * 1.35 ? Math.min(3, Math.ceil(need * 2) / 2) : base).toFixed(2);
    let sh = null,
      box = null;
    if (!hole) {
      sh = lightOn(who, z);
      box = trim(who, sh);
      if (!o.sit && !o.noshade) {
        const k = 1 - Math.min(0.5, (o.hop || 0) / 60);
        A.shade(c, 3, 1, 52 * k, 10 * k, 0.5);
      }
    } else c.fillStyle = P.white;
    const put = k => {
      if (hole) return HOLE[k](c);
      const fit = box[k];
      if (!fit) return;
      const [a, b] = AT[k],
        [bx, by, bw, bh] = fit;
      c.drawImage(sh, (a + bx) * z, (b + by) * z, bw * z, bh * z, bx, by, bw, bh);
    };
    const slump = (1 - m) * 0.05,
      step = Math.sin(ph),
      breath = Math.sin(t * 2.1),
      hipY = o.sit ? -66 : -70 + (wk ? Math.abs(Math.cos(ph)) * -3.4 + 4.6 : 0.4),
      sway = wk ? 0 : Math.sin(t * 0.83) * 1.1;
    const paint = (p, k) => {
      c.fillStyle = hole ? P.white : A.flat(k);
      c.fill(p);
    };
    // a leg: the foot has a place to be, the knee bends to reach it
    const leg = (side, far) => {
      const hx = (far ? 7 : -7) + sway * 0.6,
        skin = far ? dim(w.skin || P.white, 0.24) : w.skin,
        cloth = far ? dim(w.pants || P.white, 0.26) : w.pants,
        shoe = far ? dim(w.shoe || P.white, 0.24) : w.shoe;
      let knee, foot, turn;
      if (o.sit) {
        const q = o.still ? 0 : Math.sin(t * 1.3 + side) * 0.03;
        knee = [33.6, 5];
        foot = [33.6 - Math.sin(q) * 41, 46];
        turn = q;
      } else {
        const a = ph + (far ? Math.PI : 0),
          reach = wk ? 27 * Math.min(1.25, run) : 0,
          fx = wk ? Math.cos(a) * reach - hx * 0.5 : (far ? 4 : -4) - sway * 0.6,
          lift = wk ? Math.max(0, -Math.sin(a)) * (12 * run) : 0,
          dy = -hipY - lift,
          d = Math.min(69.6, Math.hypot(fx, dy)),
          // both halves are 34 and 36 long
          k = Math.acos(R.clamp((34 * 34 + d * d - 36 * 36) / (2 * 34 * d), -1, 1)),
          a1 = Math.atan2(fx, dy) + k,
          a2 = Math.atan2(fx - Math.sin(a1) * 34, dy - Math.cos(a1) * 34);
        knee = [Math.sin(a1) * 34, Math.cos(a1) * 34];
        foot = [knee[0] + Math.sin(a2) * 27, knee[1] + Math.cos(a2) * 27];
        // flat while he stands on it, heel first when it leaves the floor
        turn = -a2 * (0.16 + 0.84 * Math.min(1, lift / 8));
      }
      c.save();
      c.translate(hx, hipY);
      const s = spine([0, 0], knee, foot, 15),
        len = s[s.length - 1].l,
        bare = w.dress,
        wide = l => (bare ? ease(9, 7, l / len) : ease(11.4, 9.6, l / len)),
        p = hull(s, 0, len + 2, wide);
      ball(p, 0, 0, wide(0));
      if (!bare)
        ball(p, foot[0], foot[1] + 1, wide(len) - 0.2, 3, -Math.atan2(foot[0] - knee[0], foot[1] - knee[1]));
      // the shoe first: the trousers fall over it
      const boot = () => {
        c.save();
        c.translate(...foot);
        c.rotate(turn);
        if (!hole) edge(c, A.path(SHOE));
        paint(A.path(SHOE), shoe);
        if (!hole) paint(A.path(SOLE), dim(shoe, 0.36));
        c.restore();
      };
      if (!bare) boot();
      if (!hole) edge(c, p);
      paint(p, bare ? skin : cloth);
      if (bare) {
        if (who === 'Nene')
          paint(
            hull(s, len - 9, len + 2, l => wide(l) + 0.4),
            far ? dim(P.white, 0.24) : P.white,
          );
        boot();
      }
      c.restore();
    };
    // an arm: a turns the shoulder, e bends the elbow. The sleeve is part of the shirt: no line where they meet
    const arm = (far, a, e, under) => {
      const back = far && !(extra < -0.02 || o.hold),
        at = [far ? 25 : -25, -65],
        elbow = [at[0] - Math.sin(a) * 25, at[1] + Math.cos(a) * 25],
        b = a + e,
        dir = [-Math.sin(b), Math.cos(b)],
        wrist = [elbow[0] + dir[0] * 20, elbow[1] + dir[1] * 20],
        s = spine(at, elbow, wrist, 13),
        len = s[s.length - 1].l,
        long = w.hood || hole,
        end = long ? len : 24,
        sw = l => (long ? ease(10.5, 8, l / len) : ease(10.5, 11.4, l / end)),
        sleeve = hull(s, 0, end, sw);
      ball(sleeve, at[0], at[1], 10.5);
      // the hem is round, like cloth around an arm
      const last = s.reduce((q, o) => (o.l <= end ? o : q)),
        u = end - last.l;
      ball(
        sleeve,
        last.x + last.t[0] * u,
        last.y + last.t[1] * u,
        sw(end) - 0.2,
        3.4,
        Math.atan2(last.t[1], last.t[0]) - Math.PI / 2,
      );
      const cloth = hole ? P.white : back ? dim(w.shirt, 0.26) : w.shirt;
      if (under) {
        // what of it shows from behind the shoulder
        if (!hole) edge(c, sleeve);
        return;
      }
      const skin = hull(s, end - 6, len + 3, l => ease(7.4, 6, l / len)),
        // across the hand, and along it
        put2 = (x, y, rx, ry, r) =>
          ball(skin, wrist[0] + dir[0] * y + dir[1] * x, wrist[1] + dir[1] * y - dir[0] * x, rx, ry, b + r);
      put2(0.6, 7, 7.8, 9, 0);
      put2(6.6, 3.4, 3.7, 5.6, 0.5);
      if (!hole) edge(c, skin);
      paint(skin, hole ? P.white : back ? dim(w.skin, 0.24) : w.skin);
      if (!hole) {
        edge(c, back ? sleeve : hull(s, 11, end, sw, true));
      }
      paint(sleeve, cloth);
      if (far && o.hold) {
        // things in the hand are drawn as if the arm hung straight, 52 long
        c.save();
        c.translate(...elbow);
        c.rotate(b);
        c.translate(0, -26);
        o.hold(c);
        c.restore();
      }
    };
    const swing = step * wk * 0.62 * run,
      idle = breath * 0.025,
      talk = o.talk ? 1 : 0,
      up = o.cheer ? 1 : 0,
      wave = Math.sin(t * 9) * 0.22,
      extra = o.arm || 0;
    leg(1, 1);
    c.save();
    c.translate(sway, hipY + 4);
    c.rotate(slump * 0.8 + (wk ? 0.045 * run : 0) + breath * 0.006);
    c.scale(1, 1 + breath * 0.008);
    if (who !== 'S') {
      // hair that falls behind the shoulders
      c.save();
      c.translate(0, -118);
      c.rotate((o.tilt || 0) + slump * 1.6 + step * wk * 0.05);
      put('back');
      c.restore();
    }
    // the arm on his far side is the one that lifts and holds things: it comes in front of him when it does
    const lift = extra < -0.02 || o.hold,
      far = under =>
        arm(
          1,
          -0.14 + swing * (lift ? 0.2 : 1) + idle + extra * (extra < -1.8 ? 0.9 : 0.42) - up * (2.3 + wave),
          -0.16 - Math.max(0, swing) * 0.7 + (extra < -1.8 ? extra * 0.1 : extra * 0.95) - up * 0.2,
          under,
        ),
      near = under =>
        arm(
          0,
          0.14 - swing - idle + up * (2.5 - wave),
          -0.2 - Math.max(0, -swing) * 0.7 + up * 0.25 - talk * (0.75 + Math.sin(t * 4.3) * 0.2),
          under,
        );
    if (!lift) far();
    c.restore();
    if (!o.sit) leg(-1, 0);
    c.save();
    c.translate(sway, hipY + 4);
    c.rotate(slump * 0.8 + (wk ? 0.045 * run : 0) + breath * 0.006);
    c.scale(1, 1 + breath * 0.008);
    near(1);
    if (lift) far(1);
    put('body');
    if (who === 'Jepoy') {
      c.save();
      c.scale(Math.sign(f), 1);
      A.X(c, '23', 0, -36, 25, '#fff4dd', { f: 's' });
      c.restore();
    }
    c.save();
    c.translate(0, -78);
    c.rotate(
      (o.tilt || 0) +
        slump * 2.2 +
        Math.sin(t * 1.1) * 0.014 +
        talk * Math.sin(t * 6.1) * 0.035 -
        step * wk * 0.03,
    );
    c.translate(0, -39 + (wk ? Math.abs(Math.sin(ph)) * 1.4 : 0) + talk * Math.abs(Math.sin(t * 6.1)) * -1.2);
    put('head');
    if (!hole) {
      face(c, who, m, o, t, seed);
      if (o.tear) {
        const u = (R.t * 0.5) % 1;
        c.globalAlpha = 1 - u * u;
        Q(
          c,
          `M-4 ${8 + u * 22} C-8 ${15 + u * 22} -5 ${19 + u * 22} -3 ${19 + u * 22} C0 ${19 + u * 22} 1 ${15 + u * 22} -4 ${8 + u * 22} Z`,
          '#a9dcff',
          0,
        );
        c.globalAlpha = 1;
      }
      if (o.hat) {
        const k = [P.red, P.teal, P.gold][(o.hat - 1) % 3];
        Q(c, 'M-30 -30 C-14 -44 -6 -70 5 -90 C14 -68 24 -46 34 -27 C14 -40 -10 -41 -30 -30 Z', k, 2);
        L(c, 'M-21 -40 C-6 -48 14 -48 27 -38 M-10 -58 C0 -62 10 -62 17 -57', lit(k, 0.5), 4);
        C(c, 5, -90, 8, P.white, 1.5);
      }
    }
    c.restore();
    if (lift) far();
    if (o.sit) {
      c.save();
      c.rotate(-slump * 0.8);
      c.translate(-sway, -hipY - 4);
      leg(-1, 0);
      c.restore();
      // the shirt falls over his lap
      c.save();
      c.clip(A.path('M-60 -60 L50 -60 L50 -20 C26 -20 8 -12 3 16 L-60 16 Z'));
      put('body');
      c.restore();
    }
    near();
    c.restore();
    c.restore();
  };
})();
