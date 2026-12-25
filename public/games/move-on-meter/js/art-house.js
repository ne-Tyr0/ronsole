// Andoy's house: the four rooms as they are painted once (outside, living room, kitchen, bedroom) and the lamps in them.
// Everything that moves or changes from night to night is drawn over this by H.world in house.js.
(() => {
  const R = window.RF,
    A = R.art,
    { P, Q, B, C, L, X, at, dim, lit, mixc } = A,
    TAU = Math.PI * 2,
    X0 = A.X0,
    wob = A.wob,
    poly = A.poly;
  const line = (c, a, k, w) => {
    const p = new Path2D();
    a.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q)));
    L(c, p, k, w);
  };
  const clip = (c, p, f) => {
    c.save();
    c.clip(typeof p === 'string' ? A.path(p) : p);
    f();
    c.restore();
  };
  const rect = (x, y, w, h) => {
    const p = new Path2D();
    p.rect(x, y, w, h);
    return p;
  };

  // ---- shared pieces ----
  // floorboards running towards us: rows get taller as they come closer, joints lean away from the middle
  const ROWS = [540, 551, 566, 586, 612, 646, 690, 740];
  const boards = (A.boards = (c, x, w, k, seed = 1) => {
    c.fillStyle = k;
    c.fillRect(x, 538, w, 200);
    const mid = x + w / 2;
    for (let r = 0; r < 7; r++) {
      const y0 = ROWS[r],
        y1 = ROWS[r + 1],
        n = Math.ceil(w / 150) + 2;
      for (let i = -1; i < n; i++) {
        const a = x + (i + (r % 2 ? 0.5 : 0) + wob(i + seed, r) * 0.3) * 150,
          b = x + (i + 1 + (r % 2 ? 0.5 : 0) + wob(i + 1 + seed, r) * 0.3) * 150,
          lean = (q, y) => mid + (q - mid) * (1 + (y - 540) * 0.0011),
          v = wob(i * 3 + seed, r * 7);
        c.fillStyle = v > 0 ? lit(k, v * 0.22) : dim(k, -v * 0.3);
        c.fill(
          poly([
            [lean(a, y0), y0],
            [lean(b, y0), y0],
            [lean(b, y1), y1],
            [lean(a, y1), y1],
          ]),
        );
        c.strokeStyle = dim(k, 0.42);
        c.lineWidth = 0.7 + r * 0.2;
        c.beginPath();
        c.moveTo(lean(b, y0), y0);
        c.lineTo(lean(b, y1), y1);
        c.stroke();
      }
      c.fillStyle = dim(k, 0.46);
      c.fillRect(x, y0, w, 0.8 + r * 0.22);
      c.fillStyle = 'rgba(255,240,210,.12)';
      c.fillRect(x, y0 + 1.4 + r * 0.2, w, 1);
    }
  });
  const tiles = (c, x, w, a, b) => {
    c.fillStyle = a;
    c.fillRect(x, 538, w, 200);
    const mid = x + w / 2,
      lean = (q, y) => mid + (q - mid) * (1 + (y - 540) * 0.0016);
    for (let r = 0; r < 7; r++)
      for (let i = -2; i < w / 62 + 2; i++) {
        const p = x + i * 62,
          y0 = ROWS[r],
          y1 = ROWS[r + 1];
        c.fillStyle =
          (i + r) % 2 ? mixc(a, '#ffffff', 0.05 + 0.05 * wob(i, r)) : dim(b, 0.06 + 0.08 * wob(r, i));
        c.fill(
          poly([
            [lean(p, y0), y0],
            [lean(p + 62, y0), y0],
            [lean(p + 62, y1), y1],
            [lean(p, y1), y1],
          ]),
        );
        c.strokeStyle = 'rgba(30,12,50,.22)';
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,.12)';
        c.fill(
          poly([
            [lean(p + 5, y0 + 2), y0 + 2],
            [lean(p + 30, y0 + 2), y0 + 2],
            [lean(p + 12, y1 - 3), y1 - 3],
            [lean(p + 4, y1 - 3), y1 - 3],
          ]),
        );
      }
  };
  // skirting board and the shadow where the wall meets the floor
  const skirt = (c, x, w, k) => {
    B(c, x - 6, 522, w + 12, 18, k, 2, 0);
    B(c, x - 6, 519, w + 12, 5, lit(k, 0.35), 1, 0);
    const g = c.createLinearGradient(0, 538, 0, 580);
    g.addColorStop(0, 'rgba(20,4,40,.42)');
    g.addColorStop(1, 'rgba(20,4,40,0)');
    c.fillStyle = g;
    c.fillRect(x, 540, w, 42);
  };
  // the soft dark patch a thing leaves on the floor under it
  const under = (A.under = (c, x, w, y = 548, a = 0.36) => {
    c.save();
    c.translate(x + w / 2, y);
    c.scale(1, 0.13);
    const g = c.createRadialGradient(0, 0, w * 0.2, 0, 0, w * 0.62);
    g.addColorStop(0, `rgba(16,2,34,${a})`);
    g.addColorStop(1, 'rgba(16,2,34,0)');
    c.fillStyle = g;
    c.fillRect(-w, -w, w * 2, w * 2);
    c.restore();
  });
  // night behind glass: sky, a far hill, a few windows that are still awake
  const view = (c, x, y, w, h, seed) =>
    clip(c, rect(x, y, w, h), () => {
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#0d1c48');
      g.addColorStop(0.7, '#345595');
      g.addColorStop(1, '#6a86c4');
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
      c.fillStyle = '#fff';
      for (let i = 0; i < 26; i++) {
        c.globalAlpha = 0.3 + Math.abs(wob(i, seed)) * 1.2;
        c.beginPath();
        c.arc(
          x + w * (wob(i, 7 + seed) + 0.5),
          y + h * 0.7 * (wob(i, 9 + seed) + 0.5),
          0.6 + Math.abs(wob(i, 3)) * 1.8,
          0,
          TAU,
        );
        c.fill();
      }
      c.globalAlpha = 1;
      const b = y + h;
      Q(
        c,
        `M${x - 10} ${b - 34} C${x + w * 0.25} ${b - 66} ${x + w * 0.45} ${b - 30} ${x + w * 0.62} ${b - 44} S${x + w} ${b - 60} ${x + w + 10} ${b - 40} L${x + w + 10} ${b + 6} L${x - 10} ${b + 6} Z`,
        '#24427a',
        2,
      );
      [0.12, 0.34, 0.71].forEach((u, i) => {
        const hx = x + w * u,
          hh = 22 + i * 6;
        B(c, hx, b - hh, 30, hh + 4, '#1b3363', 1);
        Q(
          c,
          poly([
            [hx - 5, b - hh + 1],
            [hx + 15, b - hh - 13],
            [hx + 35, b - hh + 1],
          ]),
          '#152a55',
          1,
        );
        B(c, hx + 10, b - hh + 7, 7, 8, '#ffd98a', 0, 0.5);
      });
    });
  const FR = '#8a4f33';
  // a sliding window with shell panes: x, y, w, h is the opening. open: the clear part in the middle
  const capiz = (c, x, y, w, h, seed, open = 0.5) => {
    B(c, x - 20, y - 20, w + 40, h + 38, dim(FR, 0.1), 6);
    B(c, x - 13, y - 13, w + 26, h + 26, FR, 2);
    view(c, x, y, w, h, seed);
    const pw = (w * (1 - open)) / 2;
    [x, x + w - pw].forEach((a, k) => {
      B(c, a, y, pw, h, '#d8c8a8', 4, 0.6);
      const nx = Math.max(2, Math.round(pw / 17)),
        ny = Math.round(h / 19),
        cw = (pw - 6) / nx,
        ch = (h - 6) / ny;
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const v = wob(i + k * 9 + seed, j);
          c.fillStyle = mixc('#cfd9ee', '#fff3d6', 0.5 + v * 0.9 > 0 ? Math.min(1, 0.5 + v * 0.9) : 0);
          c.globalAlpha = 0.86;
          c.fillRect(a + 3 + i * cw + 1, y + 3 + j * ch + 1, cw - 2, ch - 2);
          c.globalAlpha = 0.35;
          c.fillStyle = '#fff';
          c.fillRect(a + 3 + i * cw + 2, y + 3 + j * ch + 2, cw * 0.4, 2);
        }
      c.globalAlpha = 1;
    });
    // the shade the frame throws on the glass
    const g = c.createLinearGradient(0, y, 0, y + 26);
    g.addColorStop(0, 'rgba(10,2,30,.5)');
    g.addColorStop(1, 'rgba(10,2,30,0)');
    c.fillStyle = g;
    c.fillRect(x, y, w, 26);
    B(c, x - 26, y + h + 10, w + 52, 14, lit(FR, 0.16), 5);
  };
  // one side of a pair of curtains, gathered with a cord. s: 1 hangs on the left, -1 on the right
  const curtain = (c, x, y, h, k, s, w = 58) =>
    at(c, x, y, 1, () => {
      c.scale(s, 1);
      const d = `M-4 0 L${w} 0 C${w + 2} ${h * 0.3} ${w * 0.7} ${h * 0.5} ${w * 0.24} ${h * 0.62} C${w * 0.42} ${h * 0.74} ${w * 0.4} ${h * 0.9} ${w * 0.44} ${h} C${w * 0.3} ${h + 6} ${w * 0.1} ${h + 6} -8 ${h} C-10 ${h * 0.7} -4 ${h * 0.3} -4 0 Z`;
      Q(c, d, k, 5);
      clip(c, d, () => {
        for (let i = 0; i < 6; i++) {
          const u = i * w * 0.2;
          L(
            c,
            `M${u} -4 C${u} ${h * 0.3} ${u * 0.5 + 2} ${h * 0.5} ${u * 0.2 + 1} ${h * 0.62} C${u * 0.34} ${h * 0.75} ${u * 0.38} ${h * 0.9} ${u * 0.42 - 4} ${h + 8}`,
            i % 2 ? 'rgba(255,230,236,.2)' : 'rgba(40,0,40,.3)',
            i % 2 ? 4 : 6,
          );
        }
        B(c, -20, h - 16, w + 20, 5, 'rgba(255,240,220,.5)', 0, 1);
      });
      Q(
        c,
        `M-7 ${h * 0.59} C${w * 0.1} ${h * 0.65} ${w * 0.2} ${h * 0.65} ${w * 0.3} ${h * 0.6} L${w * 0.32} ${h * 0.635} C${w * 0.2} ${h * 0.69} ${w * 0.08} ${h * 0.69} -7 ${h * 0.63} Z`,
        P.gold,
        2,
      );
      L(c, `M2 ${h * 0.65} C-2 ${h * 0.7} 2 ${h * 0.74} 0 ${h * 0.78}`, P.gold, 4);
    });
  const frame = (c, x, y, w, h, k, f, r = 0) =>
    at(
      c,
      x + w / 2,
      y + h / 2,
      1,
      () => {
        B(c, -w / 2, -h / 2, w, h, k, 5, 1);
        B(c, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, '#fff3dc', 1, 0.6);
        clip(c, rect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18), () => f(w - 18, h - 18));
        Q(
          c,
          poly([
            [-w / 2 + 9, -h / 2 + 9],
            [-w / 2 + w * 0.42, -h / 2 + 9],
            [-w / 2 + 9, -h / 2 + h * 0.5],
          ]),
          'rgba(255,255,255,.16)',
          0,
        );
      },
      r,
    );
  const pot = (c, x, y, k, s = 1) =>
    at(c, x, y, s, () => {
      Q(c, 'M-17 -30 L17 -30 L13 0 L-13 0 Z', k, 3);
      B(c, -20, -37, 40, 10, lit(k, 0.14), 2, 1);
    });
  const leafy = (c, x, y, s, k = '#2f8a55') =>
    at(c, x, y, s, () => {
      [
        [-1.15, 62, 0.3],
        [1.1, 60, 0.3],
        [-0.75, 84, 0.15],
        [0.7, 80, 0.15],
        [-0.34, 100, 0],
        [0.3, 94, 0.05],
        [0, 108, 0.1],
      ].forEach(([a, l, t], i) =>
        at(
          c,
          0,
          0,
          1,
          () => {
            Q(
              c,
              `M0 0 C-15 ${-l * 0.35} -12 ${-l * 0.75} 0 ${-l} C13 ${-l * 0.72} 14 ${-l * 0.32} 0 0 Z`,
              i % 2 ? lit(k, 0.1 + t) : dim(k, 0.12),
              3,
            );
            L(c, `M0 -4 L0 ${-l * 0.86}`, dim(k, 0.36), 1.6);
          },
          a,
        ),
      );
    });
  A.leafy = leafy;
  A.pot = pot;
  // the cut end of a wall between two rooms: card, corrugated core, card
  const post = (c, x) => {
    B(c, x - 9, -10, 22, 552, '#c79a62', 5, 0);
    c.fillStyle = '#f3dcb2';
    c.fillRect(x - 9, 0, 3, 541);
    c.fillRect(x + 9, 0, 3.4, 541);
    c.strokeStyle = '#8f6a3e';
    c.lineWidth = 1.6;
    c.beginPath();
    for (let y = -4; y < 545; y += 9) {
      c.moveTo(x - 5, y);
      c.quadraticCurveTo(x + 9, y + 2, x + 8, y + 4.5);
      c.quadraticCurveTo(x - 6, y + 5, x - 5, y + 9);
    }
    c.stroke();
    B(c, x - 13, 536, 30, 10, '#a87b48', 3, 0);
  };
  // the ceiling, seen from just below
  const ceiling = (c, x, w, k) => {
    B(c, x - 6, -14, w + 12, 24, dim(k, 0.1), 6, 0);
    B(c, x - 6, 8, w + 12, 6, lit(k, 0.3), 3, 0);
  };

  // ---- the rooms ----
  const ROOMS = [
    // outside. The sky is not here: it is shared with the rest of the town, see sky.js
    c => {
      // the neighbours at the back
      [
        [250, 404, 78, 150, '#3a6590'],
        [322, 380, 92, 170, '#335a83'],
        [-20, 372, 70, 180, '#2f5479'],
      ].forEach(([x, y, w, h, k], i) => {
        B(c, x, y, w, h, k, 4);
        Q(
          c,
          poly([
            [x - 12, y + 3],
            [x + w * 0.5, y - 40],
            [x + w + 12, y + 3],
          ]),
          dim(k, 0.3),
          4,
        );
        for (let j = 0; j < 4; j++)
          L(c, `M${x + 2} ${y + 30 + j * 26} L${x + w - 2} ${y + 30 + j * 26}`, dim(k, 0.14), 1.4);
        B(c, x + 12, y + 22, 18, 22, '#16294d', 1);
        B(c, x + w - 32, y + 22, 18, 22, '#16294d', 1);
        if (i < 2) B(c, x + w / 2 - 11, y + h - 58, 22, 56, dim(k, 0.4), 1);
      });
      // electric post
      B(c, 344, 90, 12, 466, '#6a5147', 4);
      B(c, 308, 122, 84, 9, '#5d463d', 3);
      B(c, 318, 146, 64, 7, '#5d463d', 2);
      [314, 334, 366, 384].forEach(x => B(c, x, 113, 7, 10, '#cfd6e2', 1));
      Q(c, 'M362 158 L388 158 L390 206 L362 206 Z', '#7d8798', 3);
      L(
        c,
        'M-202 98 Q60 190 316 116 M-154 98 Q90 226 326 148 M368 116 C440 180 520 170 620 120 M378 148 C460 214 540 190 620 146',
        '#141b3a',
        2.4,
      );
      A.street(c, 606, { x: -10, wet: [[300, 650, 100]] });
      // the store: corrugated roof, a counter behind bars, goods up to the ceiling
      under(c, 6, 230, 552);
      B(c, 14, 296, 214, 256, '#3c948a', 6);
      for (let i = 0; i < 8; i++)
        line(
          c,
          [
            [16, 480 + i * 9],
            [226, 480 + i * 9],
          ],
          '#2c776f',
          1.4,
        );
      B(c, 24, 334, 194, 130, '#22524e', 2);
      c.fillStyle = '#ffdf9a';
      c.fillRect(30, 340, 182, 118);
      [366, 396].forEach((y, r) => {
        for (let i = 0; i < 12; i++) {
          const w = 9 + Math.abs(wob(i, r)) * 8,
            h = 15 + Math.abs(wob(r, i)) * 14,
            x = 34 + i * 15;
          B(c, x, y - h, w, h, A.PAPEL[(i * 3 + r * 2) % 8], 1, 0.6);
          c.fillStyle = 'rgba(255,255,255,.5)';
          c.fillRect(x + 2, y - h + 4, w - 4, 3);
        }
        B(c, 30, y, 182, 4, FR, 1, 0);
      });
      for (let i = 0; i < 10; i++)
        line(
          c,
          [
            [34 + i * 20, 338],
            [34 + i * 20, 460],
          ],
          '#1f5c55',
          2.6,
        );
      [378, 418].forEach(y =>
        line(
          c,
          [
            [30, y],
            [212, y],
          ],
          '#1f5c55',
          2,
        ),
      );
      B(c, 14, 458, 214, 16, '#a4633c', 5);
      B(c, 14, 456, 214, 5, '#c98a56', 0, 0);
      [44, 70].forEach((x, i) => {
        B(c, x, 434, 18, 24, i ? '#ffd0dc' : '#d9f2ea', 1);
        B(c, x - 1, 429, 20, 7, i ? P.red : P.teal, 1);
      });
      Q(
        c,
        'M-4 306 L20 256 L222 256 L246 306 C236 316 226 316 216 306 C206 316 196 316 186 306 C176 316 166 316 156 306 C146 316 136 316 126 306 C116 316 106 316 96 306 C86 316 76 316 66 306 C56 316 46 316 36 306 C26 316 8 316 -4 306 Z',
        '#d9336b',
        7,
      );
      for (let i = 0; i < 4; i++)
        Q(
          c,
          poly([
            [6 + i * 60, 307],
            [30 + i * 52, 257],
            [56 + i * 52, 257],
            [36 + i * 60, 307],
          ]),
          '#ffe9cf',
          0,
        );
      B(c, 44, 262, 154, 32, P.cream, 4);
      X(c, 'Aling Nena', 121, 279, 22, '#7a1f4a', { f: 's' });
      B(c, 136, 474, 66, 78, '#1f5c55', 2);
      B(c, 142, 479, 54, 73, '#b06d42', 3);
      B(c, 149, 487, 40, 24, '#8d5232', 1, 1);
      B(c, 149, 518, 40, 26, '#8d5232', 1, 1);
      C(c, 189, 514, 3.6, P.gold, 1);
      B(c, 40, 486, 72, 48, '#ffeccb', 2);
      X(c, 'LOAD', 76, 502, 14, '#b5305c');
      X(c, 'YELO  2', 76, 521, 12, '#2c5a86');
      B(c, 26, 540, 90, 14, '#8f6a4c', 3);
      // Andoy's house front
      under(c, 396, 214, 552);
      B(c, 404, 180, 216, 374, '#e3a868', 7);
      for (let i = 0; i < 12; i++) {
        line(
          c,
          [
            [404, 212 + i * 29],
            [618, 212 + i * 29],
          ],
          '#b9783f',
          2,
        );
        line(
          c,
          [
            [404, 214.5 + i * 29],
            [618, 214.5 + i * 29],
          ],
          '#f6cf97',
          1.2,
        );
      }
      B(c, 400, 180, 14, 374, '#f3d3a4', 3);
      B(c, 408, 318, 0.1, 0.1, FR, 0);
      // roof with overlapping tiles
      Q(c, 'M364 202 L414 96 L650 96 L650 202 Z', '#8f3b32', 9);
      clip(c, 'M364 202 L414 96 L650 96 L650 202 Z', () => {
        for (let r = 0; r < 5; r++)
          for (let i = -1; i < 15; i++) {
            const x = 356 + i * 21 + (r % 2) * 10 + (4 - r) * 9,
              y = 102 + r * 21;
            Q(
              c,
              `M${x} ${y - 8} L${x + 20} ${y - 8} L${x + 20} ${y + 10} C${x + 16} ${y + 19} ${x + 4} ${y + 19} ${x} ${y + 10} Z`,
              mixc('#b5503f', '#93402f', 0.5 + wob(i, r)),
              1.6,
            );
          }
      });
      B(c, 356, 196, 270, 11, '#f3d3a4', 5);
      // step, mat, plants
      B(c, 470, 548, 146, 20, '#b9c0ce', 4);
      B(c, 470, 546, 146, 6, '#d6dbe5', 0, 0);
      Q(c, 'M498 552 L588 552 L594 566 L492 566 Z', '#a8553a', 2);
      X(c, 'TULOY', 543, 560, 10, P.cream);
      leafy(c, 440, 514, 0.82, '#2f8a55');
      pot(c, 440, 552, '#c0603f', 1.15);
      B(c, 420, 300, 0.1, 0.1, FR, 0);
    },
    // living room
    c => {
      const w0 = '#4fa093';
      c.fillStyle = w0;
      c.fillRect(596, 0, 650, 540);
      // wallpaper: wide stripes with a small parol flower
      for (let i = 0; i < 11; i++) {
        c.fillStyle = i % 2 ? '#58ab9d' : '#4b998d';
        c.fillRect(600 + i * 60, 0, 60, 420);
        c.fillStyle = 'rgba(255,255,255,.12)';
        c.fillRect(600 + i * 60, 0, 1.6, 420);
        for (let j = 0; j < 7; j++) {
          const x = 630 + i * 60,
            y = 50 + j * 62 + (i % 2) * 31;
          c.fillStyle = 'rgba(255,238,200,.11)';
          at(c, x, y, 0.1, () => c.fill(poly(A.STAR(100, 44))));
          c.fillStyle = 'rgba(20,60,60,.2)';
          c.beginPath();
          c.arc(x, y + 17, 1.6, 0, TAU);
          c.fill();
        }
      }
      ceiling(c, 600, 640, '#cfe3d2');
      // where another parol used to hang
      c.fillStyle = 'rgba(255,248,214,.26)';
      at(c, 944, 292, 0.44, () => c.fill(poly(A.STAR(100, 44))));
      // wainscot
      B(c, 596, 418, 650, 124, '#b9583f', 0, 0);
      for (let i = 0; i < 9; i++) {
        B(c, 606 + i * 72, 438, 60, 76, '#a94c36', 2, 0.6);
        B(c, 613 + i * 72, 445, 46, 62, '#c26448', 2, 0.6);
      }
      B(c, 594, 410, 654, 12, '#f0d9b4', 4, 0);
      boards(c, 600, 640, '#a4583c', 2);
      skirt(c, 600, 640, '#7f3a2c');
      capiz(c, 716, 150, 178, 196, 1, 0.56);
      B(c, 672, 116, 268, 10, '#6d3a26', 5);
      C(c, 670, 121, 9, P.gold, 3);
      C(c, 942, 121, 9, P.gold, 3);
      curtain(c, 690, 124, 256, '#c72b62', 1, 62);
      curtain(c, 922, 124, 256, '#c72b62', -1, 62);
      Q(
        c,
        'M684 122 L928 122 L926 144 C912 158 898 158 886 146 C874 160 858 160 846 146 C834 160 818 160 806 146 C794 160 778 160 766 146 C754 160 738 160 726 146 C714 158 700 158 686 144 Z',
        '#dd4278',
        4,
      );
      // calendar
      at(
        c,
        1065,
        187,
        1,
        () => {
          B(c, -32, -38, 64, 78, '#fff6e2', 4, 1);
          B(c, -32, -38, 64, 21, '#cf2f35', 1, 1);
          L(c, 'M-18 -42 L-18 -34 M18 -42 L18 -34', '#3a2a3a', 3);
          X(c, 'DISYEMBRE', 0, -27, 9, '#fff');
          for (let i = 0; i < 28; i++) {
            c.fillStyle = i % 7 === 0 ? '#cf2f35' : '#9c8a78';
            c.fillRect(-25 + (i % 7) * 7.6, -11 + ((i / 7) | 0) * 11, 4, 4);
          }
          const p = new Path2D();
          p.arc(7.5, 24, 7, 0, TAU);
          L(c, p, P.red, 2.4);
        },
        -0.02,
      );
      // friends
      frame(
        c,
        1108,
        192,
        64,
        76,
        '#8a4f33',
        () => {
          c.fillStyle = '#9fd0dc';
          c.fillRect(-40, -40, 80, 80);
          [
            [-13, 4, '#c08454', '#f27a30', '#241a20'],
            [1, 0, '#e2b080', '#dc3a70', '#4a2b26'],
            [15, 5, '#b57a4c', '#3a9d5d', '#2a1e22'],
          ].forEach(([x, y, s, k, h]) => {
            Q(c, `M${x - 9} ${y + 32} C${x - 9} ${y + 8} ${x + 9} ${y + 8} ${x + 9} ${y + 32} Z`, k, 1);
            C(c, x, y - 1, 7.5, h, 0);
            C(c, x, y + 1.5, 6.4, s, 0);
            L(c, `M${x - 2.5} ${y + 4} Q${x} ${y + 6} ${x + 2.5} ${y + 4}`, '#6d1f33', 1.2);
          });
          B(c, -30, 21, 60, 12, '#fff3dc', 0, 0);
          X(c, 'Barkada', 0, 27, 10, P.ink, { f: 's' });
        },
        0.02,
      );
      // the frame that has been empty for a year
      frame(c, 1181, 210, 50, 64, '#6d3a26', () => {
        c.fillStyle = '#5a4038';
        c.fillRect(-40, -40, 80, 80);
        L(c, 'M-13 -20 L13 20 M13 -20 L-13 20', '#6f5146', 1.6);
      });
      // bench with cane back and cushions
      under(c, 642, 246, 551, 0.45);
      B(c, 656, 418, 218, 96, '#9c5b36', 5);
      for (let k = 0; k < 2; k++) {
        const x = 668 + k * 100;
        B(c, x, 428, 94, 62, '#e8c990', 1, 0.6);
        clip(c, rect(x, 428, 94, 62), () => {
          c.strokeStyle = '#b98a52';
          c.lineWidth = 1.3;
          c.beginPath();
          for (let i = -8; i < 18; i++) {
            c.moveTo(x + i * 9, 428);
            c.lineTo(x + i * 9 + 62, 490);
            c.moveTo(x + i * 9 + 62, 428);
            c.lineTo(x + i * 9, 490);
          }
          c.stroke();
        });
      }
      [644, 858].forEach(x => {
        B(c, x, 452, 28, 98, '#8a4f33', 4);
        Q(
          c,
          `M${x - 6} 456 C${x - 6} 444 ${x + 34} 444 ${x + 34} 456 L${x + 32} 464 L${x - 4} 464 Z`,
          '#b06d42',
          3,
        );
      });
      Q(
        c,
        'M676 488 C676 480 684 478 700 478 L752 478 C764 478 768 482 768 490 L768 514 L676 514 Z',
        '#eab94a',
        4,
      );
      Q(
        c,
        'M768 490 C768 482 774 478 788 478 L836 478 C850 478 856 480 856 488 L856 514 L768 514 Z',
        '#e2ad3c',
        4,
      );
      at(
        c,
        700,
        456,
        1,
        () => {
          Q(
            c,
            'M-24 -22 C-8 -18 8 -18 24 -22 C20 -8 20 8 24 22 C8 18 -8 18 -24 22 C-20 8 -20 -8 -24 -22 Z',
            '#cf3b6c',
            4,
          );
          Q(c, poly(A.STAR(12, 5.4)), '#ffe0a8', 0);
        },
        -0.16,
      );
      at(
        c,
        830,
        458,
        0.94,
        () =>
          Q(
            c,
            'M-24 -22 C-8 -18 8 -18 24 -22 C20 -8 20 8 24 22 C8 18 -8 18 -24 22 C-20 8 -20 -8 -24 -22 Z',
            '#2f8f88',
            4,
          ),
        0.2,
      );
      B(c, 668, 512, 194, 12, '#8a4f33', 3);
      // woven rug
      Q(c, 'M790 604 L1130 604 L1172 668 L748 668 Z', '#d8a24e', 3);
      clip(c, 'M790 604 L1130 604 L1172 668 L748 668 Z', () => {
        [
          [608, 5, '#c72b62'],
          [619, 3, '#fff0cf'],
          [627, 13, '#2f8f88'],
          [646, 4, '#fff0cf'],
          [655, 7, '#c72b62'],
        ].forEach(([y, h, k]) => {
          c.fillStyle = k;
          c.fillRect(740, y, 440, h);
        });
        for (let i = 0; i < 24; i++) {
          c.fillStyle = '#ffd98a';
          c.fill(
            poly([
              [760 + i * 18, 633.5],
              [766 + i * 18, 629],
              [772 + i * 18, 633.5],
              [766 + i * 18, 638],
            ]),
          );
        }
      });
      for (let i = 0; i < 20; i++)
        line(
          c,
          [
            [750 + i * 22, 668],
            [748 + i * 22.2, 675],
          ],
          '#d8a24e',
          2,
        );
      // cabinet under the television
      under(c, 1122, 118, 550, 0.45);
      B(c, 1128, 430, 114, 118, '#9c5b36', 6);
      B(c, 1122, 424, 124, 11, '#b97548', 4);
      Q(
        c,
        'M1136 433 L1232 433 L1226 446 L1214 437 L1202 446 L1190 437 L1178 446 L1166 437 L1154 446 L1142 437 Z',
        '#fff3dc',
        1,
      );
      B(c, 1136, 452, 47, 84, '#83482d', 2);
      B(c, 1187, 452, 47, 84, '#83482d', 2);
      B(c, 1142, 459, 35, 70, '#9c5b36', 1);
      B(c, 1193, 459, 35, 70, '#9c5b36', 1);
      C(c, 1179, 494, 3, P.gold, 1);
      C(c, 1191, 494, 3, P.gold, 1);
    },
    // kitchen
    c => {
      c.fillStyle = '#e39a6f';
      c.fillRect(1236, 0, 590, 540);
      for (let i = 0; i < 24; i++) {
        c.fillStyle = i % 2 ? 'rgba(255,240,210,.07)' : 'rgba(110,30,30,.05)';
        c.fillRect(1240 + i * 25, 0, 25, 400);
      }
      ceiling(c, 1240, 580, '#f4d8b2');
      // tiles up to the elbow
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 4; j++) {
          const x = 1240 + i * 38,
            y = 392 + j * 36;
          B(c, x, y, 36, 34, (i + j) % 2 ? '#fbf0da' : '#8fc7bd', 1, 0.6);
          c.fillStyle = 'rgba(255,255,255,.4)';
          c.fillRect(x + 4, y + 4, 14, 2.4);
          if ((i + j) % 2 === 0 && (i * 3 + j) % 4 === 0) {
            c.fillStyle = '#fbf0da';
            at(c, x + 18, y + 17, 0.1, () => c.fill(poly(A.STAR(100, 44, 4))));
          }
        }
      B(c, 1236, 382, 592, 11, '#c9603f', 3, 0);
      tiles(c, 1240, 580, '#d9cdb4', '#7f97a2');
      skirt(c, 1240, 580, '#8d5232');
      // window over the stove, with a short curtain
      capiz(c, 1650, 164, 130, 128, 5, 0.6);
      B(c, 1628, 150, 174, 7, '#6d3a26', 3);
      Q(
        c,
        'M1634 152 L1796 152 L1794 186 C1782 194 1774 194 1762 184 C1750 194 1738 194 1726 184 C1714 194 1702 194 1690 184 C1678 194 1664 194 1652 184 C1646 192 1640 192 1636 186 Z',
        '#fff0cf',
        3,
      );
      for (let i = 0; i < 9; i++) C(c, 1644 + i * 18, 170, 3, '#d9336b', 0);
      leafy(c, 1786, 278, 0.4, '#3a9d5d');
      pot(c, 1786, 300, '#c0603f', 0.62);
      // the giant spoon and fork every house has
      [
        [1424, 0],
        [1484, 1],
      ].forEach(([x, k]) =>
        at(
          c,
          x,
          226,
          1,
          () => {
            const wd = '#8a4f33';
            if (!k) {
              Q(
                c,
                'M0 -96 C24 -96 28 -58 14 -36 C10 -28 8 -24 7 -10 L9 96 L-9 96 L-7 -10 C-8 -24 -10 -28 -14 -36 C-28 -58 -24 -96 0 -96 Z',
                wd,
                5,
              );
              Q(
                c,
                'M0 -88 C16 -88 19 -60 9 -44 C4 -36 -4 -36 -9 -44 C-19 -60 -16 -88 0 -88 Z',
                dim(wd, 0.26),
                0,
              );
            } else
              Q(
                c,
                'M-22 -96 C-20 -98 -15 -98 -14 -96 L-12 -58 L-7 -58 L-5 -97 C-3 -99 3 -99 5 -97 L7 -58 L12 -58 L14 -96 C15 -98 20 -98 22 -96 C24 -60 20 -44 10 -34 L8 -10 L9 96 L-9 96 L-8 -10 L-10 -34 C-20 -44 -24 -60 -22 -96 Z',
                wd,
                5,
              );
            L(c, 'M0 0 C-3 30 3 60 0 88', dim(wd, 0.3), 1.6);
          },
          k ? 0.04 : -0.04,
        ),
      );
      // shelf with jars
      B(c, 1544, 296, 86, 9, '#a4633c', 5);
      [
        [1550, 26, '#e8b04a'],
        [1574, 34, '#c9405f'],
        [1600, 24, '#6fa05a'],
      ].forEach(([x, h, k]) => {
        B(c, x, 296 - h, 20, h, '#dff0ee', 2, 0.6);
        B(c, x + 2, 296 - h * 0.64, 16, h * 0.6, k, 0, 0.6);
        B(c, x - 1, 290 - h, 22, 7, '#8a4f33', 1, 0.6);
      });
      // refrigerator
      under(c, 1256, 124, 551, 0.45);
      Q(
        c,
        'M1264 236 C1264 226 1270 222 1280 222 L1356 222 C1366 222 1372 226 1372 236 L1372 550 L1264 550 Z',
        '#dfe9ea',
        7,
      );
      L(c, 'M1266 332 L1370 332', '#9fb0b6', 3.4);
      L(c, 'M1266 335 L1370 335', '#ffffff', 1.4);
      Q(
        c,
        'M1268 240 C1268 232 1272 228 1280 228 L1290 228 L1290 546 L1268 546 Z',
        'rgba(255,255,255,.4)',
        0,
      );
      [
        [262, 44],
        [350, 84],
      ].forEach(([y, h]) => B(c, 1352, y, 9, h, '#8e9ca6', 3, 0.6));
      B(c, 1262, 548, 112, 6, '#5a6470', 1, 0);
      [
        [1286, 252, 0],
        [1308, 268, 2],
        [1284, 290, 4],
      ].forEach(([x, y, k]) =>
        k === 2 ? A.star(c, x, y, 0.26, 0.2, 0) : A.heart(c, x, y, 0.44, A.PAPEL[k], 1),
      );
      B(c, 1304, 364, 38, 46, '#fff6c9', 2);
      C(c, 1323, 366, 4, P.red, 1);
      L(c, 'M1310 378 L1336 378 M1310 387 L1331 387 M1310 396 L1334 396', '#9c8a78', 2);
      // stove and cupboards
      under(c, 1656, 168, 551, 0.45);
      B(c, 1662, 402, 162, 150, '#3f8f86', 6);
      B(c, 1652, 390, 178, 16, '#fbf0da', 5);
      [
        [1672, 418, 64],
        [1748, 418, 64],
      ].forEach(([x, y, w]) => {
        B(c, x, y, w, 122, '#2f7a72', 2);
        B(c, x + 7, y + 7, w - 14, 108, '#48a096', 2);
        C(c, x === 1672 ? x + w - 13 : x + 13, y + 60, 3.6, P.gold, 1);
      });
      B(c, 1684, 378, 122, 14, '#3b3850', 3);
      [1706, 1782].forEach(x => C(c, x, 385, 4, '#e6e6ea', 1));
      B(c, 1690, 372, 48, 6, '#22202f', 1);
      B(c, 1756, 372, 44, 6, '#22202f', 1);
      // chairs, table with a cloth
      [
        [1390, '#c72b62'],
        [1594, '#3f78c4'],
      ].forEach(([x, k]) => {
        under(c, x - 6, 62, 551, 0.3);
        Q(c, `M${x} 414 C${x + 10} 408 ${x + 38} 408 ${x + 48} 414 L${x + 46} 486 L${x + 2} 486 Z`, k, 4);
        for (let i = 0; i < 3; i++) B(c, x + 9 + i * 11, 424, 7, 48, dim(k, 0.3), 0, 0.6);
        B(c, x - 4, 482, 56, 12, lit(k, 0.12), 4);
        B(c, x - 1, 493, 8, 58, dim(k, 0.16), 2);
        B(c, x + 41, 493, 8, 58, dim(k, 0.16), 2);
      });
      under(c, 1412, 210, 558, 0.42);
      B(c, 1424, 480, 13, 82, '#7a4730', 3);
      B(c, 1597, 480, 13, 82, '#7a4730', 3);
      Q(
        c,
        'M1406 458 L1628 458 C1630 480 1632 496 1628 508 C1616 520 1604 516 1596 506 C1584 520 1566 518 1556 506 C1544 520 1526 518 1516 506 C1504 520 1486 518 1476 506 C1464 520 1448 518 1438 506 C1428 518 1414 518 1406 508 C1402 496 1404 480 1406 458 Z',
        '#e4557c',
        5,
      );
      clip(
        c,
        'M1406 458 L1628 458 C1630 480 1632 496 1628 508 C1616 520 1604 516 1596 506 C1584 520 1566 518 1556 506 C1544 520 1526 518 1516 506 C1504 520 1486 518 1476 506 C1464 520 1448 518 1438 506 C1428 518 1414 518 1406 508 C1402 496 1404 480 1406 458 Z',
        () => {
          for (let i = 0; i < 12; i++) {
            c.fillStyle = 'rgba(255,240,226,.34)';
            c.fillRect(1408 + i * 20, 458, 9, 70);
          }
          c.fillRect(1400, 478, 240, 7);
        },
      );
      B(c, 1402, 452, 230, 13, '#fff0dc', 4);
    },
    // bedroom
    c => {
      c.fillStyle = '#7465ad';
      c.fillRect(1816, 0, 600, 540);
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i % 2 ? '#7d6eb6' : '#6f60a7';
        c.fillRect(1820 + i * 60, 0, 60, 540);
      }
      for (let i = 0; i < 60; i++) {
        c.fillStyle = `rgba(255,232,190,${0.12 + Math.abs(wob(i, 4)) * 0.3})`;
        at(
          c,
          1836 + (i % 10) * 60 + wob(i, 1) * 20,
          44 + ((i / 10) | 0) * 72 + wob(i, 2) * 26,
          0.055 + Math.abs(wob(i, 3)) * 0.05,
          () => c.fill(poly(A.STAR(100, 44))),
        );
      }
      ceiling(c, 1820, 580, '#c4b8e4');
      boards(c, 1820, 580, '#9a6440', 7);
      skirt(c, 1820, 580, '#5a4686');
      capiz(c, 1958, 150, 150, 160, 9, 0.6);
      B(c, 1926, 124, 214, 8, '#4d3a73', 4);
      curtain(c, 1938, 128, 214, '#4f7fd0', 1, 46);
      curtain(c, 2128, 128, 214, '#4f7fd0', -1, 46);
      at(
        c,
        1888,
        178,
        1,
        () => {
          B(c, -38, -52, 76, 104, '#22325f', 4);
          C(c, 0, 10, 26, '#101b3c', 1);
          [20, 15, 10].forEach(r => {
            const p = new Path2D();
            p.arc(0, 10, r, 0, TAU);
            L(c, p, '#2f4279', 1);
          });
          C(c, 0, 10, 8, P.pink, 0);
          C(c, 0, 10, 2, '#22325f', 0);
          X(c, 'Tugtog', 0, -34, 19, P.gold, { f: 's' });
        },
        -0.03,
      );
      // photos pegged to a line; one peg has nothing on it
      L(c, 'M2144 172 Q2196 194 2248 170', '#fff0cf', 1.8);
      [
        [2158, 179, '#e8a24e'],
        [2184, 184, '#4a9d8f'],
        [2234, 177, '#c9587c'],
      ].forEach(([x, y, k], i) => {
        at(
          c,
          x,
          y,
          1,
          () => {
            B(c, -9, 0, 18, 22, '#fff6e2', 2, 0.6);
            c.fillStyle = k;
            c.fillRect(-7, 2, 14, 13);
            B(c, -1.5, -4, 3, 7, '#a4633c', 0, 0);
          },
          [-0.06, 0.05, -0.08][i],
        );
      });
      B(c, 2208.5, 180, 3, 7, '#a4633c', 0, 0);
      // bed
      under(c, 1838, 300, 553, 0.45);
      Q(c, 'M1842 430 C1842 418 1866 418 1866 430 L1866 552 L1842 552 Z', '#7a4730', 5);
      Q(c, 'M2112 456 C2112 446 2136 446 2136 456 L2136 552 L2112 552 Z', '#7a4730', 5);
      B(c, 1858, 524, 264, 20, '#8a4f33', 4);
      Q(c, 'M1860 484 C1880 476 2090 476 2118 484 L2118 526 L1860 526 Z', '#efe4d2', 4);
      Q(
        c,
        'M1866 474 C1862 452 1876 444 1900 446 C1930 444 1942 452 1940 472 C1938 486 1870 488 1866 474 Z',
        '#fff8ea',
        4,
      );
      L(c, 'M1880 470 C1888 464 1896 464 1902 456 M1926 472 C1920 464 1918 460 1920 454', '#d8c8b8', 2);
      const quilt =
        'M1934 478 C1980 466 2070 470 2124 480 C2130 500 2130 520 2126 540 C2112 546 2104 538 2094 540 C2080 546 2070 538 2058 541 C2044 546 2034 538 2022 541 C2008 546 1998 538 1986 541 C1972 546 1962 540 1950 542 C1936 544 1926 520 1934 478 Z';
      Q(c, quilt, '#3f78c4', 5);
      clip(c, quilt, () => {
        for (let i = 0; i < 11; i++)
          for (let j = 0; j < 5; j++) {
            c.fillStyle = ['#3f78c4', '#6fa3e4', '#f2c14e', '#3f78c4', '#d9507f'][(i * 2 + j * 3) % 5];
            c.fillRect(1928 + i * 19, 464 + j * 17, 18, 16);
          }
        L(
          c,
          'M1960 470 C1964 500 1956 520 1962 546 M2050 468 C2046 500 2056 520 2050 546',
          'rgba(20,10,60,.24)',
          5,
        );
      });
      // bedside
      under(c, 2142, 92, 551, 0.42);
      B(c, 2148, 444, 80, 108, '#8a4f33', 5);
      B(c, 2142, 436, 92, 11, '#a4633c', 4);
      B(c, 2156, 456, 64, 38, '#74402a', 2);
      B(c, 2156, 500, 64, 42, '#74402a', 2);
      C(c, 2188, 475, 4, P.gold, 1);
      C(c, 2188, 520, 4, P.gold, 1);
      C(c, 2201, 434, 15, '#c98f3a', 2, 5);
      B(c, 2198, 402, 6, 32, '#c98f3a', 1);
      // wardrobe
      under(c, 2246, 150, 552, 0.45);
      B(c, 2250, 212, 142, 340, '#a4663c', 7);
      B(c, 2242, 202, 158, 14, '#bf8050', 5);
      [2260, 2324].forEach(x => {
        B(c, x, 226, 58, 312, '#8f5430', 2);
        B(c, x + 7, 234, 44, 130, '#a4663c', 2);
        B(c, x + 7, 374, 44, 156, '#a4663c', 2);
        for (let i = 0; i < 9; i++)
          line(
            c,
            [
              [x + 10, 246 + i * 12],
              [x + 48, 246 + i * 12],
            ],
            '#84492a',
            2,
          );
      });
      C(c, 2313, 390, 4.6, P.gold, 1);
      C(c, 2329, 390, 4.6, P.gold, 1);
      // rug
      C(c, 2050, 634, 170, '#c9587c', 2, 26);
      C(c, 2050, 634, 146, '#f0d9b4', 0, 21);
      C(c, 2050, 634, 124, '#5a7fc4', 0, 17);
      C(c, 2050, 634, 70, '#f0d9b4', 0, 9);
      B(c, 1886, 562, 30, 9, '#2f8f88', 2, 1);
      B(c, 1922, 566, 30, 9, '#2f8f88', 2, 1);
    },
  ];
  A.ROOMS = ROOMS;
  // corners fall into shadow; a wall's cut edge stands between two rooms
  A.roomShade = (c, i) => {
    const a = X0[i],
      b = X0[i + 1],
      grad = (x0, y0, x1, y1, st) => {
        const g = c.createLinearGradient(x0, y0, x1, y1);
        st.forEach(([k, q]) => g.addColorStop(k, `rgba(18,4,38,${q})`));
        return g;
      };
    if (i) {
      c.fillStyle = grad(0, 10, 0, 120, [
        [0, 0.3],
        [1, 0],
      ]);
      c.fillRect(a, 10, b - a, 110);
      c.fillStyle = grad(a, 0, a + 90, 0, [
        [0, 0.26],
        [1, 0],
      ]);
      c.fillRect(a, 0, 90, 720);
      c.fillStyle = grad(b - 80, 0, b, 0, [
        [0, 0],
        [1, 0.24],
      ]);
      c.fillRect(b - 80, 0, 80, 720);
    }
    if (i) {
      c.fillStyle = grad(0, 640, 0, 730, [
        [0, 0],
        [1, 0.2],
      ]);
      c.fillRect(a, 640, b - a, 90);
      // the cut edge of the floor, down to the bottom of the box
      B(c, a - 4, 540, 12, 190, i === 1 ? '#8a5638' : '#6d4532', 5, 0);
      post(c, a + 4);
    }
  };

  // ---- the lamps of the house. k: 0 he is low, 1 the house is full. n: night. has(i): night i is done ----
  A.houseLight = (k, n, on, has) => {
    const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k),
      sala = [600, 1240],
      kusina = [1240, 1820],
      kwarto = [1820, 2400],
      lamps = [];
    const add = (x, y, r, c, a, room, sy) =>
      a > 0 && lamps.push({ x, y, r, k: c.map(v => Math.round(v * a)), in: room, sy });
    const street = A.outside(n);
    if (on) {
      add(462, 300, 300, [168, 116, 58], 1);
      add(121, 400, 230, [168, 132, 76], 1);
      add(884, 120, 470, [215, 158, 88], 0.42 + k * 0.4, sala);
      add(1185, 390, 250, [40, 92, 130], 0.8, sala);
      add(1516, 170, 440, [235, 176, 96], 0.72 + k * 0.28, kusina);
      add(2201, 400, 340, [225, 150, 76], 0.72 + k * 0.28, kwarto);
      if (n >= 3) add(292, 350, 230, [225, 150, 70], 0.9);
      if (has(1)) {
        add(985, 420, 270, [120, 84, 66], 0.8, sala);
        add(806, 150, 200, [90, 62, 50], 0.7, sala);
        add(510, 214, 190, [90, 62, 56], 0.7);
      }
      if (has(2)) add(805, 256, 250, [190, 120, 50], 0.7, sala);
      if (has(3)) {
        add(920, 40, 420, [80, 56, 52], 0.8, sala, 0.5);
        add(1530, 40, 400, [80, 56, 52], 0.8, kusina, 0.5);
      }
      if (has(5)) add(2110, 50, 400, [84, 58, 60], 0.9, kwarto, 0.5);
    }
    if (has(5)) add(1218, 420, 170, [190, 104, 44], 0.7, sala);
    const inn = on ? mix([70, 78, 146], [166, 134, 140]) : [44, 50, 104];
    return {
      x0: 0,
      w: 2400,
      amb: [
        [-60, 604, street],
        [604, 1244, inn],
        [1244, 1824, inn.map((v, i) => v + [10, 2, -12][i])],
        [1824, 2460, inn.map((v, i) => v + [-6, -2, 14][i])],
      ],
      lamps,
    };
  };
})();
