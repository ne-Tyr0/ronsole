// Mini-games. Each is a scene: G.name(done) and done({score}) when finished. All work with touch, mouse and keyboard.
(() => {
  const R = window.RF,
    A = R.art,
    P = A.P,
    S = R.S,
    $ = R.$,
    G = (R.games = {}),
    TAU = Math.PI * 2;
  let skipT = 0;
  const skipOn = fn => {
    clearTimeout(skipT);
    const b = $('#skip');
    b.hidden = true;
    b.textContent = R.L('ui.skip');
    b.onclick = () => {
      R.A.sfx('tap');
      fn();
    };
    used = 0;
    skipT = setTimeout(() => {
      b.hidden = false;
    }, 18000 / R.speed);
  };
  const skipOff = () => {
    clearTimeout(skipT);
    $('#skip').hidden = true;
  };
  R.skipOff = skipOff;
  const back = (c, room, wx, dim = '#132039', a = 0.45) => {
    wx = R.clamp(wx, Math.min(1200, R.W / 2), Math.max(1200, 2400 - R.W / 2));
    c.fillStyle = '#14263d';
    c.fillRect(0, 0, R.W, 720);
    c.save();
    c.translate(R.W / 2 - wx, 0);
    for (let i = 0; i < 4; i++) {
      const l = wx - R.W / 2,
        r = wx + R.W / 2;
      if (A.X0[i] < r && A.X0[i + 1] > l) A.room(c, i);
    }
    c.restore();
    c.fillStyle = dim;
    c.globalAlpha = a;
    c.fillRect(0, 0, R.W, 720);
    c.globalAlpha = 1;
  };
  let used = 0;
  const touch = () => {
    used = 1;
  }; // a hint shows until the first real input
  const bits = [];
  const burst = (x, y, n = 12, cols = A.PAPEL) => {
    if (R.calm) return;
    for (let i = 0; i < n; i++)
      bits.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 420,
        vy: -Math.random() * 380 - 60,
        r: Math.random() * 6,
        k: cols[i % cols.length],
        l: 1,
      });
  };
  const drawBits = (c, dt = 0.016) => {
    for (let i = bits.length; i--;) {
      const b = bits[i];
      b.l -= dt * 0.9;
      if (b.l <= 0) {
        bits.splice(i, 1);
        continue;
      }
      b.vy += 760 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r += dt * 7;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.r);
      c.fillStyle = b.k;
      c.globalAlpha = Math.min(1, b.l * 2);
      c.fillRect(-5, -3, 10, 6);
      c.restore();
    }
  };
  G.burst = burst;
  G.drawBits = drawBits;
  // canvas text in scene units, never smaller than 13 real pixels, and bigger if the player asked for it
  const fs = (R.fs = (sz, most = 99) => Math.min(most, Math.max(sz, 13 * R.px) * R.ts));
  // the size at which a line fits in a width
  const fit = (c, s, z, w) => {
    c.font = `800 ${z}px Figtree,sans-serif`;
    return Math.min(z, (z * w) / c.measureText(s).width);
  };
  const chip = (c, s, x, y, f = P.cream, k = P.ink, sz = 17) => {
    sz = fs(sz);
    c.font = `800 ${sz}px Figtree,sans-serif`;
    let w = c.measureText(s).width;
    const room = 2 * Math.min(x, R.W - x) - 36;
    if (w > room) {
      sz *= room / w;
      w = room;
    }
    const h = sz * 2;
    A.B(c, x - w / 2 - 13, y - h / 2, w + 26, h, f, 3, 3);
    A.X(c, s, x, y + 1, sz, k);
    return h;
  };
  G.chip = chip;

  // 1. Untangle the lights
  G.untangle = done => {
    let n,
      E,
      V,
      lit,
      W = [],
      PV = [],
      T0 = R.t,
      round = 0,
      held = -1,
      sel = 0,
      end = 0,
      x0,
      x1;
    const Y0 = 185,
      Y1 = 610;
    const cross = (a, b, c, d) => {
      const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
    };
    const check = () => {
      lit = Array(n).fill(true);
      let k = 0;
      for (let i = 0; i < E.length; i++)
        for (let j = i + 1; j < E.length; j++) {
          const [a, b] = E[i],
            [c, d] = E[j];
          if (a === c || a === d || b === c || b === d) continue;
          if (cross(V[a], V[b], V[c], V[d])) {
            k++;
            lit[a] = lit[b] = lit[c] = lit[d] = false;
          }
        }
      return k;
    };
    const make = () => {
      n = [6, 8, 9][round];
      E = [];
      for (let i = 0; i < n; i++) E.push([i, (i + 1) % n]);
      if (round) E.push([0, 3]);
      if (round) E.push([4, n - 1]);
      if (round > 1) E.push([0, 4]);
      const w = Math.min(R.W - 76, 560);
      x0 = R.W / 2 - w / 2;
      x1 = R.W / 2 + w / 2;
      const cx = R.W / 2,
        cy = (Y0 + Y1) / 2;
      let t = 0;
      do {
        const p = R.shuffle([...Array(n).keys()]);
        V = [];
        p.forEach((k, i) => {
          const a = (i / n) * TAU + 0.3;
          V[k] = [cx + Math.cos(a) * w * 0.43, cy + Math.sin(a) * 178];
        });
      } while (check() < [2, 4, 5][round] && ++t < 60);
      check();
      end = 0;
      W = E.map(() => ({ y: 10, v: 0 }));
      PV = V.map(() => 1);
    };
    const fin = s => {
      skipOff();
      done({ score: s });
    };
    const settle = () => {
      if (end || check()) return;
      end = R.t + 1.3;
      R.A.sfx('win');
      V.forEach(p => burst(p[0], p[1], 4));
      R.A.heat((round + 1) / 3);
      R.pop(['untangle.there', 'untangle.more', 'untangle.works'][round]);
    };
    return {
      enter() {
        make();
        skipOn(() => fin(60));
      },
      update(dt) {
        W.forEach(w => {
          w.v += (10 - w.y) * 190 * dt;
          w.v *= Math.exp(-dt * 5);
          w.y += w.v * dt;
        });
        PV = PV.map(v => R.lerp(v, 1, Math.min(1, dt * 7)));
        if (end && R.t > end) {
          if (++round > 2) {
            fin(Math.round(R.clamp(118 - (R.t - T0) * (S.easy ? 0.2 : 0.5), 55, 100)));
            end = 1e9;
          } else make();
        }
      },
      draw(c) {
        back(c, 1, 900);
        chip(c, R.L('untangle.rule') + `  ${Math.min(round + 1, 3)}/3`, R.W / 2, 146, P.cream, P.ink, 15);
        E.forEach(([a, b], ei) => {
          const ok = lit[a] && lit[b],
            [p, q] = [V[a], V[b]],
            u = new Path2D();
          u.moveTo(...p);
          u.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + W[ei].y * 1.6, ...q);
          A.L(c, u, '#1a0f26aa', 8);
          A.L(c, u, ok ? '#5fc48c' : '#d8c9b4', 4);
        });
        V.forEach((p, i) => {
          const k = A.LC[i % 4];
          if (lit[i]) A.glow(c, p[0], p[1], 74, k, 0.55 + 0.25 * Math.sin(R.t * 3 + i));
          const z = PV[i];
          c.save();
          c.translate(p[0], p[1]);
          c.scale(z, z);
          c.translate(-p[0], -p[1]);
          A.C(c, p[0], p[1], held === i ? 27 : 23, P.cream, held === i ? 9 : 4);
          A.B(c, p[0] - 7, p[1] - 17, 14, 9, '#5a4a66', 0, 1);
          A.C(c, p[0], p[1] + 3, 12, lit[i] ? k : '#8c8296', 0, 14);
          if (this.kb && sel === i) {
            c.strokeStyle = P.gold;
            c.lineWidth = 4;
            c.beginPath();
            c.arc(p[0], p[1], 32, 0, TAU);
            c.stroke();
          }
          c.restore();
        });
        if (!used && R.t - T0 > 1.2) {
          let i = 0;
          V.forEach((p, k) => {
            if (!lit[k]) i = k;
          });
          R.hint(c, [V[i], [R.W / 2 + (V[i][0] > R.W / 2 ? 90 : -90), V[i][1] > 400 ? 300 : 520]]);
        }
        drawBits(c);
        R.floats(c);
      },
      down(x, y) {
        if (end) return;
        let b = 52 ** 2;
        held = -1;
        V.forEach((p, i) => {
          const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
          if (d < b) {
            b = d;
            held = i;
          }
        });
        if (held >= 0) {
          touch();
          PV[held] = 1.35;
          R.A.sfx('pop');
          this.kb = false;
        }
      },
      move(x, y) {
        if (held < 0) return;
        const m = y - V[held][1];
        E.forEach((e, i) => {
          if (e.includes(held)) W[i].v -= m * 9;
        });
        V[held] = [R.clamp(x, x0 - 8, x1 + 8), R.clamp(y, Y0, Y1)];
        const was = lit.filter(Boolean).length;
        check();
        const now = lit.filter(Boolean).length;
        if (now > was) {
          R.A.note([69, 71, 74, 76, 78, 81, 83, 86, 90][Math.min(8, now)], 0.5);
          lit.forEach((q, i) => {
            if (q) PV[i] = Math.max(PV[i], 1.18);
          });
        }
      },
      up() {
        if (held >= 0) {
          held = -1;
          settle();
        }
      },
      key(k) {
        if (end) return;
        const d = R.dir(k)
          ? [R.dir(k) * 22, 0]
          : { ArrowUp: [0, -22], w: [0, -22], ArrowDown: [0, 22], s: [0, 22] }[k];
        if (k === ' ') {
          sel = (sel + 1) % n;
          this.kb = true;
          return true;
        }
        if (d) {
          this.kb = true;
          V[sel] = [R.clamp(V[sel][0] + d[0], x0, x1), R.clamp(V[sel][1] + d[1], Y0, Y1)];
          settle();
          return true;
        }
      },
      solve() {
        const cx = R.W / 2;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          V[i] = [cx + Math.cos(a) * 130, 400 + Math.sin(a) * 160];
        }
        settle();
      },
    };
  };

  // 2. Build the parol: 13 pieces of paper, any colors
  G.parol = done => {
    let col = 0,
      cols = Array(13).fill(-1),
      on = 0,
      blink = 0,
      last = -1,
      pop = Array(13).fill(0),
      wig = 0;
    const cx = () => R.W / 2,
      cy = 338,
      sc = () => Math.min(R.W / 212, 1.72);
    const pal = $('#pal'),
      act = $('#act');
    const acts = () => {
      const full = cols.every(k => k >= 0);
      act.hidden = false;
      act.replaceChildren(
        ...(on
          ? [
              R.btn('parol.blink', () => {
                blink = (blink + 1) % 3;
                R.A.sfx('good');
              }),
              R.btn(
                'parol.hang',
                () => {
                  S.parol = { c: cols, b: blink };
                  pal.hidden = act.hidden = true;
                  done({ score: 100 });
                },
                'go',
              ),
            ]
          : [
              R.btn('parol.surprise', () => {
                const a = R.shuffle([0, 1, 2, 3, 4, 5, 6]);
                cols = cols.map((_, i) => (i > 10 ? a[2] : i === 10 ? a[3] : a[i % 2]));
                pop.fill(1);
                R.A.sfx('paper');
                acts();
              }),
              Object.assign(
                R.btn(
                  'parol.light',
                  () => {
                    on = 1;
                    pal.hidden = true;
                    R.A.sfx('win');
                    R.shake(0.35);
                    R.freeze(0.09);
                    burst(cx(), cy, 40);
                    acts();
                  },
                  'go',
                ),
                { disabled: !full },
              ),
            ]),
      );
    };
    const hit = (x, y) => {
      const s = sc(),
        px = (x - cx()) / s,
        py = (y - cy) / s,
        g = R.g;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      let r = -1;
      for (const i of [10, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12])
        if (g.isPointInPath(A.PAROL[i], px, py)) {
          r = i;
          break;
        }
      g.restore();
      return r;
    };
    const paint = (x, y) => {
      touch();
      const i = hit(x, y);
      if (i < 0 || i === last) return;
      last = i;
      if (cols[i] !== col) {
        cols[i] = col;
        pop[i] = 1;
        wig = 1;
        R.A.sfx('paper');
        R.A.note(['G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G5', 'D5', 'B4'][i], 0.4);
        acts();
      }
    };
    let held = false;
    return {
      enter() {
        used = 0;
        pal.hidden = false;
        pal.replaceChildren(
          ...A.PAPEL.map((k, i) => {
            const b = R.el('button', {
              onclick: () => {
                col = i;
                [...pal.children].forEach((e, j) => e.classList.toggle('on', j === i));
                R.A.sfx('tap');
              },
            });
            b.style.background = k;
            b.setAttribute('aria-label', R.L(A.PNAME[i]));
            b.classList.toggle('on', !i);
            return b;
          }),
        );
        acts();
      },
      update(dt) {
        pop = pop.map(v => Math.max(0, v - dt * 4));
        wig = Math.max(0, wig - dt * 2);
      },
      draw(c) {
        back(c, 1, 806, '#132039', on ? 0.62 : 0.5);
        const s = sc();
        c.save();
        c.translate(cx(), cy - 150 * s);
        c.rotate(Math.sin(R.t * (wig ? 14 : 1.4)) * (0.012 + wig * 0.03));
        c.translate(-cx(), -(cy - 150 * s));
        A.parol(c, cx(), cy, s * (1 + wig * 0.02), cols, on, blink);
        c.restore();
        if (!on && !used)
          R.hint(c, [
            [cx() - 20 * s, cy - 50 * s],
            [cx() + 45 * s, cy - 10 * s],
            [cx() + 15 * s, cy + 45 * s],
            [cx() - 40 * s, cy + 10 * s],
          ]);
        if (!on) chip(c, `${cols.filter(k => k >= 0).length}/13`, cx(), 146);
        drawBits(c);
      },
      down(x, y) {
        if (on) {
          blink = (blink + 1) % 3;
          return;
        }
        held = true;
        last = -1;
        paint(x, y);
      },
      move(x, y) {
        if (held && !on) paint(x, y);
      },
      up() {
        held = false;
      },
      key(k) {
        if (k >= '1' && k <= '8') {
          pal.children[k - 1].click();
          return true;
        }
        if (k === ' ' && !on) {
          const i = cols.indexOf(-1);
          if (i >= 0) {
            cols[i] = col;
            pop[i] = 1;
            R.A.sfx('paper');
            acts();
          }
          return true;
        }
      },
      leave() {
        pal.hidden = act.hidden = true;
      },
      solve() {
        cols = cols.map((_, i) => [0, 2, 4][i % 3]);
        acts();
      },
    };
  };

  // 3. Puto bumbong: lift each tube while the steam is purple
  G.puto = done => {
    const tb = [0, 1, 2].map(i => ({ p: -i * 0.35, v: 0.3 + i * 0.05, m: '', mt: 0 })),
      NEED = 9;
    let got = 0,
      tries = 0,
      over = 0,
      row = 0;
    const LO = S.easy ? 0.62 : 0.7,
      HI = S.easy ? 0.97 : 0.92;
    const gap = () => Math.min(R.W * 0.29, 170),
      X = i => R.W / 2 + (i - 1) * gap();
    const lift = i => {
      const t = tb[i];
      if (over || t.p < 0.06) return;
      tries++;
      touch();
      if (t.p < LO) {
        t.m = 'puto.early';
        t.p = Math.max(0.05, t.p - 0.22);
        row = 0;
        R.A.sfx('bad');
        R.shake(0.18);
      } else if (t.p > HI) {
        t.m = 'puto.late';
        t.p = -0.2;
        row = 0;
        R.A.sfx('bad');
        R.shake(0.18);
      } else {
        row++;
        if (row > 1) R.float(`${row}x`, X(i), 250, P.gold, 30 + Math.min(18, row * 2));
        R.shake(0.1);
        R.freeze(0.035);
        t.m = R.pick(['puto.perfect', 'puto.smell', 'puto.nice']);
        got++;
        R.A.heat(got / NEED);
        t.p = -0.15 - Math.random() * 0.3;
        t.v = 0.32 + got * 0.022 + Math.random() * 0.1;
        R.A.sfx('good');
        burst(X(i), 330, 9, ['#8a56c2', '#6d3a9c', '#fffaf0']);
        if (got >= NEED) {
          over = R.t + 1.2;
          R.A.sfx('win');
        }
      }
      t.mt = 1;
    };
    const fin = s => {
      skipOff();
      done({ score: s });
    };
    return {
      enter() {
        skipOn(() => fin(60));
      },
      update(dt) {
        if (over) {
          if (R.t > over) {
            over = 1e9;
            fin(Math.round((100 * NEED) / Math.max(NEED, tries)));
          }
          return;
        }
        tb.forEach(t => {
          t.p += t.v * dt * (S.easy ? 0.6 : 1);
          t.mt = Math.max(0, t.mt - dt * 0.9);
          if (t.p > 1.25) {
            t.m = 'puto.late';
            t.mt = 1;
            t.p = -0.3;
            R.A.sfx('steam');
          }
        });
      },
      draw(c) {
        back(c, 0, 250, '#132039', 0.5);
        chip(c, `${R.L('puto.served')} ${got}/${NEED}`, R.W / 2, 146);
        const w = gap() * 3 + 20;
        A.B(c, R.W / 2 - w / 2, 470, w, 104, '#8f97a5', 6);
        A.B(c, R.W / 2 - w / 2 + 10, 482, w - 20, 24, '#737b8a', 0);
        A.B(c, R.W / 2 - w / 2 - 10, 566, w + 20, 34, P.wood, 4);
        for (let i = 0; i < 3; i++) {
          const t = tb[i],
            x = X(i),
            p = R.clamp(t.p, 0, 1.2),
            good = p >= LO && p <= HI,
            lo = Math.min(40, gap() * 0.3);
          for (let k = 0; k < 4; k++) {
            const u = (R.t * 0.6 + k * 0.25 + i * 0.1) % 1;
            c.globalAlpha = (1 - u) * 0.5 * Math.min(1, p * 1.6 + 0.1);
            A.C(
              c,
              x - 12 + Math.sin(u * 6 + k + i) * 13,
              300 - u * 130,
              13 + u * 20,
              good ? '#c08cff' : p > HI ? '#8a8490' : '#ffffff',
              0,
            );
          }
          c.globalAlpha = 1;
          A.B(c, x - 12 - lo / 2, 306, lo, 176, '#c9a25a', 4);
          [340, 398, 452].forEach(y => A.B(c, x - 14 - lo / 2, y, lo + 4, 6, '#a17a37', 0, 1));
          A.C(c, x - 12, 308, lo / 2, good ? '#7d46b0' : '#efe2bd', 1, 9);
          const gx = x + lo / 2 + 1;
          A.B(c, gx, 300, 17, 172, P.cream, 3, 1);
          c.fillStyle = '#8a56c2';
          c.fillRect(gx + 2, 470 - (168 * HI) / 1.2, 13, (168 * (HI - LO)) / 1.2);
          const y = 470 - (168 * p) / 1.2;
          A.Q(
            c,
            A.poly([
              [gx - 9, y - 9],
              [gx + 7, y],
              [gx - 9, y + 9],
            ]),
            P.pink,
            1,
          );
          if (t.mt > 0) {
            c.globalAlpha = Math.min(1, t.mt * 2);
            chip(c, R.L(t.m), x, 268 - (1 - t.mt) * 26, P.cream, P.ink, 15);
            c.globalAlpha = 1;
          }
        }
        if (!used) {
          const b = tb.reduce((a, t, i) => (t.p > tb[a].p ? i : a), 0);
          if (tb[b].p > 0.6 && tb[b].p < 0.95) R.hint(c, [[X(b), 400]], 'tap');
        }
        R.floats(c);
        for (let k = 0; k < got; k++)
          A.puto(c, R.W / 2 + (k - (NEED - 1) / 2) * Math.min(38, R.W / 11), 632, 0.5);
        drawBits(c);
      },
      down(x, y) {
        if (y < 230) return;
        lift(R.clamp(Math.round((x - R.W / 2) / gap()) + 1, 0, 2));
      },
      key(k, f) {
        const i = { 1: 0, 2: 1, 3: 2, a: 0, s: 1, d: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 }[k];
        if (i !== undefined && f) {
          lift(i);
          return true;
        }
      },
      auto() {
        tb.forEach((t, i) => {
          if (t.p > 0.75 && t.p < 0.9) lift(i);
        });
      },
    };
  };

  // 4. Videoke: three lanes in time with an original song. The second voice stays empty.
  G.videoke = done => {
    const V = R.A.VK,
      sp = 60 / V.bpm,
      ND = [];
    let t0 = null,
      st = R.t,
      lastB = -9,
      pulse = 0,
      hits = 0,
      combo = 0,
      best = 0,
      over = false,
      fl = [0, 0, 0],
      prev = -1,
      msg = '',
      mt = 0;
    V.mel.forEach(([b, n, l]) => {
      const ln = n < 70 ? 0 : n < 75 ? 1 : 2,
        k = b % 4;
      if (b % 1 || (k % 2 && ln === prev && b < 48)) return;
      prev = ln;
      ND.push({ b, ln, g: b >= 32 && b < 48, s: 0, l });
    });
    const real = ND.filter(n => !n.g).length,
      Y = 580,
      LW = () => Math.min(R.W / 3.25, 130),
      LX = i => R.W / 2 + (i - 1) * LW(),
      beat = () => (t0 === null ? -4 : (R.A.now() - t0) / sp);
    const tap = i => {
      fl[i] = 1;
      touch();
      const b = beat();
      let m = null,
        d = S.easy ? 0.85 : 0.55;
      const best0 = S.easy ? 0.36 : 0.22;
      for (const n of ND) {
        if (n.s || n.g || n.ln !== i) continue;
        const e = Math.abs(n.b - b);
        if (e < d) {
          d = e;
          m = n;
        }
      }
      if (m) {
        m.s = 1;
        hits += d < best0 ? 1 : 0.8;
        combo++;
        best = Math.max(best, combo);
        msg = d < best0 ? 'videoke.perfect' : 'videoke.good';
        mt = 1;
        burst(LX(i), Y, d < best0 ? 9 : 4);
        if (combo % 10 === 0) {
          R.float(`${combo} combo!`, R.W / 2, 420, P.gold, 40);
          R.shake(0.25);
          R.A.sfx('star', 86);
        }
      }
    };
    const fin = s => {
      if (over) return;
      over = true;
      skipOff();
      R.A.stop();
      done({ score: s });
    };
    return {
      enter() {
        R.A.stop(0.3);
        skipOn(() => fin(75));
        const go = () => {
          if (t0 === null && !over) t0 = R.A.play('videoke', null, 2.4) || R.A.now() + 2.4;
        };
        if (R.A.live()) {
          R.A.need(['fm', 'perc', 'bass', 'guitar', 'recorder']).then(go);
          setTimeout(go, 7000);
        } else go();
      },
      update(dt) {
        if (Math.floor(beat()) !== lastB) {
          lastB = Math.floor(beat());
          pulse = 1;
        }
        pulse *= Math.exp(-dt * 7);
        fl = fl.map(v => Math.max(0, v - dt * 5));
        mt = Math.max(0, mt - dt * 1.6);
        const b = beat();
        ND.forEach(n => {
          if (!n.s && n.b < b - (S.easy ? 0.9 : 0.6)) {
            n.s = 2;
            if (!n.g) combo = 0;
          }
        });
        if (b > V.bars * 4 + 2) fin(Math.round(60 + (40 * hits) / real));
      },
      draw(c) {
        back(c, 1, 1186, '#1b1038', 0.72);
        const b = beat(),
          w = Math.min(R.W - 24, 520),
          x = R.W / 2,
          two = b >= 31 && b < 47.5;
        for (let i = 0; i < 6; i++) {
          const a = Math.sin(R.t * 0.7 + i * 1.7) * 0.5;
          c.save();
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = (0.07 + pulse * 0.07) * (two ? 0.3 : 1);
          c.fillStyle = A.PAPEL[i];
          c.translate(x + (i - 2.5) * R.W * 0.22, -40);
          c.rotate(a);
          c.beginPath();
          c.moveTo(-6, 0);
          c.lineTo(6, 0);
          c.lineTo(110, 900);
          c.lineTo(-110, 900);
          c.fill();
          c.restore();
        }
        c.save();
        c.beginPath();
        c.rect(0, 0, R.W, 128);
        c.clip();
        [
          ['Bok', -1.35],
          ['Jepoy', -0.45],
          ['Tonyang', 0.45],
          ['Nene', 1.3],
        ].forEach(([q, d], i) =>
          A.person(
            c,
            x + d * Math.min(R.W * 0.26, 118),
            246 - Math.abs(Math.sin((b * Math.PI) / 2 + i * 0.4)) * (two ? 2 : 13) + (q === 'Nene' ? -12 : 0),
            q,
            {
              s: q === 'Nene' ? 1.15 : 0.78,
              mood: two ? 0.1 : 1,
              tilt: Math.sin((b * Math.PI) / 2 + i) * 0.09,
              noshade: 1,
              face: d > 0 ? -1 : 1,
            },
          ),
        );
        c.restore();
        A.B(c, x - w / 2, 124, w, 148, '#17121f', 6 + pulse * 3);
        A.B(c, x - w / 2 + 9, 133, w - 18, 130, two ? '#233a5e' : '#15565a', 0);
        const ly = R.story.LYR.filter(l => l[0] <= b + 1.5).pop();
        if (ly) {
          const s = R.L(ly[1]);
          const z = fit(c, s, fs(24, 34), w - 36);
          const tw = c.measureText(s).width;
          A.X(c, s, x, 200, z, ly[2] ? '#a9bfe0' : '#fff');
          if (!ly[2]) {
            c.save();
            c.beginPath();
            c.rect(x - tw / 2, 180, tw * R.clamp((b - ly[0]) / 15, 0, 1), 44);
            c.clip();
            A.X(c, s, x, 200, z, P.gold);
            c.restore();
          }
        } else
          A.X(c, t0 === null ? '...' : Math.max(1, Math.ceil(-b)), x, 200, 58 + pulse * 12, P.gold, {
            f: 's',
          });
        const low = two ? R.L('videoke.voice2') : `Combo ${combo}`,
          nob = R.L('videoke.nobody');
        A.X(c, low, x, 246, fit(c, low, fs(14, 24), w - 36), '#d5e6e6');
        if (two) A.X(c, nob, x, 158, fit(c, nob, fs(14, 24), w - 36), '#a9bfe0');
        const lw = LW();
        for (let i = 0; i < 3; i++) {
          c.globalAlpha = 0.34 + fl[i] * 0.4;
          A.B(c, LX(i) - lw / 2 + 4, 286, lw - 8, 400, [P.pink, P.gold, P.teal][i], 0);
          c.globalAlpha = 1;
          A.lane(c, i, LX(i), Y, 34 - fl[i] * 6 + pulse * 2.5, P.cream, 4);
          A.lane(c, i, LX(i), Y, 24 - fl[i] * 5, [P.pink, P.gold, P.teal][i], 0);
        }
        c.save();
        c.beginPath();
        c.rect(0, 286, R.W, 434);
        c.clip();
        ND.forEach(n => {
          if (n.s === 1) return;
          const y = Y - (n.b - b) * 96;
          if (y < 250 || y > 740) return;
          if (n.g) {
            c.setLineDash([6, 6]);
            c.strokeStyle = '#cfe0ff';
            c.lineWidth = 3;
            c.beginPath();
            c.arc(LX(n.ln), y, 23, 0, TAU);
            c.stroke();
            c.setLineDash([]);
          } else {
            c.globalAlpha = n.s ? 0.3 : 1;
            A.lane(c, n.ln, LX(n.ln), y, 24, [P.pink, P.gold, P.teal][n.ln], 4);
            A.lane(c, n.ln, LX(n.ln), y, 10, P.white, 0);
            c.globalAlpha = 1;
          }
        });
        c.restore();
        if (mt > 0) {
          c.globalAlpha = Math.min(1, mt * 2);
          A.X(c, R.L(msg), x, 512 - (1 - mt) * 22, 30, P.white, { f: 's' });
          c.globalAlpha = 1;
        }
        drawBits(c);
      },
      down(x) {
        tap(R.clamp(Math.round((x - R.W / 2) / LW()) + 1, 0, 2));
      },
      key(k, f) {
        const i = { a: 0, s: 1, d: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2, 1: 0, 2: 1, 3: 2 }[k];
        if (i !== undefined && f) {
          tap(i);
          return true;
        }
      },
      auto() {
        const b = beat();
        ND.forEach(n => {
          if (!n.s && !n.g && Math.abs(n.b - b) < 0.15) tap(n.ln);
        });
      },
    };
  };

  // 6. Wrap the gifts before the kids see: hold to wrap, let go when they peek
  G.balot = done => {
    let hold = false,
      p = 0,
      n = 0,
      st = 0,
      tm = 2.2,
      caught = 0,
      side = 0,
      msg = '',
      mt = 0,
      over = 0;
    const NEED = 5,
      COL = [P.pink, P.teal, P.gold, P.violet, P.white];
    const fin = s => {
        skipOff();
        done({ score: s });
      },
      say = s => {
        msg = s;
        mt = 1.2;
      };
    return {
      enter() {
        skipOn(() => fin(70));
      },
      update(dt) {
        mt = Math.max(0, mt - dt);
        if (over) {
          if (R.t > over) {
            over = 1e9;
            fin(Math.max(50, 100 - caught * 10));
          }
          return;
        }
        tm -= dt;
        if (tm < 0) {
          if (st === 1 && n > 1 && Math.random() < 0.28) st = 2;
          st = (st + 1) % 3;
          if (st === 1) {
            tm = S.easy ? 1.6 : 0.75;
            side = (Math.random() * 3) | 0;
            R.A.sfx('talk', 'Buchoy');
            R.A.sfx('tense');
            R.A.duck(0.3);
          } else if (st === 2) {
            tm = 1 + Math.random() * 0.8;
            R.A.sfx('peek');
            R.A.duck(0, 0.02);
          } else {
            tm = 1.1 + Math.random() * 2;
            R.A.duck(1, 0.12);
          }
        }
        if (hold && st === 2) {
          caught++;
          hold = false;
          p = Math.max(0, p - 0.45);
          R.shake(0.45);
          R.freeze(0.08);
          say(R.pick(['gifts.what', 'gifts.is-it', 'gifts.saw']));
          R.A.sfx('bad');
        }
        if (hold) {
          const o = p;
          p += dt * 0.42;
          if (((o * 6) | 0) !== ((p * 6) | 0)) R.A.sfx('paper');
          if (p >= 1) {
            p = 0;
            n++;
            R.A.heat(n / NEED);
            R.shake(0.14);
            burst(R.W / 2 + 80, 520, 18);
            R.A.sfx('good');
            if (n >= NEED) {
              over = R.t + 1.2;
              hold = false;
              R.A.duck(1);
              R.A.sfx('win');
            }
          }
        }
      },
      draw(c) {
        back(c, 1, 806, '#132039', 0.12);
        const x = R.W / 2,
          up = st === 1 ? 0.35 : st === 2 ? 1 : 0;
        this.u = R.lerp(this.u || 0, up, 0.25);
        c.save();
        c.beginPath();
        c.rect(x - 90, 150, 178, 196);
        c.clip();
        const hs =
          side === 2
            ? [
                ['Buchoy', -40],
                ['Nene', 42],
              ]
            : [[side ? 'Nene' : 'Buchoy', side ? 40 : -40]];
        hs.forEach(([w, dx]) =>
          A.person(c, x + dx, (w === 'Nene' ? 520 : 536) - this.u * 142, w, {
            s: 1.6,
            mood: 1,
            talk: st === 2,
            arm: -0.2,
          }),
        );
        c.restore();
        A.string(c, x - 128, 134, x + 124, 134, 8, 10, 1);
        if (st === 1) chip(c, R.L('gifts.giggle'), x, 368, P.gold);
        if (st === 2) chip(c, R.L('gifts.peek'), x, 368, P.pink, '#fff');
        A.person(c, x, 672, 'Andoy', {
          s: 1.08,
          mood: st === 2 ? 0.95 : 0.5,
          arm: hold ? -0.7 + Math.sin(R.t * 16) * 0.12 : 0,
          tilt: st === 2 ? 0.12 : 0,
        });
        const w = Math.min(R.W - 30, 420);
        A.B(c, x - w / 2, 580, w, 26, P.wood, 6);
        A.B(c, x - w / 2 + 14, 604, 16, 120, P.wood2);
        A.B(c, x + w / 2 - 30, 604, 16, 120, P.wood2);
        for (let i = 0; i < n; i++)
          A.gift(c, x - w / 2 + 16 + i * 44, 544, 36, 34, COL[i], i === 4 ? P.pink : P.cream);
        if (n < NEED) {
          const gx = x + w / 2 - 112;
          A.B(c, gx, 512, 84, 66, P.kraft, 4);
          c.save();
          c.beginPath();
          c.rect(gx - 3, 508, 90 * p, 76);
          c.clip();
          A.gift(c, gx, 512, 84, 66, COL[n], n === 4 ? P.pink : P.cream);
          c.restore();
          if (hold) A.X(c, '~', gx + 84 * p, 500, 30, P.cream);
        }
        const h = chip(c, `${R.L('gifts.wrapped')} ${n}/${NEED}`, x, 146);
        if (mt > 0) chip(c, R.L(msg), x, 152 + h, P.cream, P.ink, 16);
        if (!used && !st) R.hint(c, [[x + w / 2 - 70, 546]], 'hold');
        drawBits(c);
      },
      down() {
        hold = true;
        touch();
      },
      up() {
        hold = false;
      },
      key(k, f) {
        if (k === ' ' || k === 'Enter') {
          if (f) hold = true;
          return true;
        }
      },
      keyup(k) {
        if (k === ' ' || k === 'Enter' || k === '*') hold = false;
      },
      auto() {
        hold = st === 0;
      },
    };
  };

  // 7. Catch the ingredients. Muning pushes everything else off the shelf.
  const ING = {
    pasta: c => {
      A.B(c, -22, -9, 44, 18, '#f2d27a');
      A.L(c, 'M-20 -4 L20 -4 M-20 1 L20 1 M-20 5 L20 5', '#d9b04e', 1.5);
      A.B(c, -4, -11, 9, 22, P.red, 0, 1);
    },
    hotdog: c => {
      A.L(c, 'M-15 5 Q0 13 15 -5', 'rgba(24,10,36,.3)', 16);
      A.L(c, 'M-16 3 Q0 11 14 -7', '#d8452e', 14);
      A.L(c, 'M-10 1 L-6 7 M0 1 L4 6', '#a83020', 2);
    },
    keso: c => {
      A.Q(c, 'M-21 11 L-21 -3 L15 -15 L21 -3 L21 11 Z', P.gold);
      A.C(c, -8, 4, 4, '#e09a1f', 0);
      A.C(c, 9, 2, 3, '#e09a1f', 0);
    },
    ketsap: c => {
      A.B(c, -9, -10, 18, 31, P.red);
      A.Q(c, 'M-8 -10 L-3 -25 L3 -25 L8 -10 Z', P.cream, 2);
      A.B(c, -7, -2, 14, 13, P.cream, 0, 1);
    },
    gatas: c => {
      A.B(c, -13, -15, 26, 31, '#5b8fd6');
      A.B(c, -13, -6, 26, 14, P.white, 0, 1);
      A.C(c, 0, -15, 13, '#cfd6dd', 0, 4);
    },
    tsinelas: c => A.orn(c, 11, 0, 0, 5, 1.1),
    sili: c => {
      A.Q(c, 'M-4 -13 Q17 -8 9 21 Q4 4 -9 -4 Z', P.red);
      A.L(c, 'M-5 -13 L-10 -21', P.green, 4);
    },
    medyas: c => A.Q(c, 'M-8 -20 L8 -20 L8 2 Q21 7 19 16 L-2 16 Q-10 12 -8 -20 Z', P.teal),
    bola: c => {
      A.C(c, 0, 0, 15, P.violet);
      A.L(c, 'M-13 -5 Q0 2 13 -5', P.cream, 2);
    },
  };
  const GOOD = ['pasta', 'hotdog', 'keso', 'ketsap', 'gatas'],
    BAD = ['tsinelas', 'sili', 'medyas', 'bola'];
  G.sangkap = done => {
    let px = R.W / 2,
      lx = px,
      tilt = 0,
      sq = 0,
      chain = 0,
      F = [],
      got = {},
      bad = 0,
      tm = 0.6,
      cat = R.W / 2,
      ct = R.W / 2,
      over = 0,
      sh = 0,
      dir = 0;
    GOOD.forEach(k => (got[k] = 0));
    const NEED = 3,
      total = () => GOOD.reduce((a, k) => a + got[k], 0);
    const fin = s => {
        skipOff();
        done({ score: s });
      },
      lim = () => Math.min(R.W / 2 - 66, 330);
    return {
      enter() {
        skipOn(() => fin(70));
      },
      update(dt) {
        if (over) {
          if (R.t > over) {
            over = 1e9;
            fin(Math.max(50, 100 - bad * 7));
          }
          return;
        }
        sh = Math.max(0, sh - dt * 4);
        tilt = R.lerp(tilt, R.clamp((px - lx) * 0.02, -0.22, 0.22), Math.min(1, dt * 12));
        lx = px;
        sq *= Math.exp(-dt * 8);
        px = R.clamp(px + dir * 480 * dt, R.W / 2 - lim(), R.W / 2 + lim());
        cat = R.lerp(cat, ct, Math.min(1, dt * 5));
        tm -= dt;
        if (Math.abs(cat - ct) < 9) ct = R.W / 2 + (Math.random() * 2 - 1) * lim();
        if (tm < 0) {
          tm = Math.max(0.52, 1 - total() * 0.032) * (S.easy ? 1.5 : 1);
          const need = GOOD.filter(k => got[k] < NEED);
          F.push({
            k: Math.random() < 0.69 ? R.pick(need) : R.pick(BAD),
            x: R.clamp(cat + 14, R.W / 2 - lim(), R.W / 2 + lim()),
            y: 276,
            v: (175 + total() * 9) * (S.easy ? 0.6 : 1),
            r: 0,
            s: Math.random() * 4 - 2,
          });
        }
        for (let i = F.length; i--;) {
          const f = F[i];
          f.y += f.v * dt;
          f.v += (S.easy ? 40 : 90) * dt;
          f.r += f.s * dt;
          if (f.y > 556 && f.y < 602 && Math.abs(f.x - px) < 60) {
            F.splice(i, 1);
            if (got[f.k] !== undefined) {
              if (got[f.k] < NEED) got[f.k]++;
              R.A.heat(total() / (NEED * 5));
              chain++;
              sq = 1;
              R.A.note([69, 71, 74, 76, 78, 81, 83, 86][Math.min(7, chain - 1)], 0.6);
              burst(px, 556, 8);
              R.freeze(0.02);
              if (chain > 2) R.float(`${chain}x`, px, 510, P.gold, 24 + Math.min(20, chain * 2));
              if (total() >= NEED * 5) {
                over = R.t + 1.3;
                R.A.sfx('win');
                R.pop('cook.done');
              }
            } else {
              bad++;
              chain = 0;
              sh = 1;
              R.shake(0.4);
              R.freeze(0.06);
              R.float('cook.oops', px, 510, P.pink, 30);
              R.A.sfx('bad');
              R.A.sfx('meow');
            }
          } else if (f.y > 760) F.splice(i, 1);
        }
      },
      draw(c) {
        back(c, 2, 1530, '#3a1f2a', 0.22);
        c.save();
        c.translate(Math.sin(R.t * 60) * sh * 5, 0);
        A.B(c, R.W / 2 - lim() - 30, 262, lim() * 2 + 60, 15, P.wood, 5);
        A.cat(c, cat, 262, { walk: Math.abs(cat - ct) > 14, face: ct > cat ? 1 : -1 });
        F.forEach(f => A.at(c, f.x, f.y, 1.12, () => ING[f.k](c), f.r));
        const lv = total() / (NEED * 5);
        c.save();
        c.translate(px, 600);
        c.rotate(tilt);
        c.scale(1 + sq * 0.1, 1 - sq * 0.13);
        c.translate(-px, -600);
        A.C(c, px, 562, 62, '#5c6070', 5, 15);
        A.C(c, px, 562, 53, lv ? '#d8452e' : '#3a3d49', 0, 11);
        if (lv)
          for (let i = 0; i < 4; i++)
            A.C(c, px - 28 + i * 19, 561 + Math.sin(R.t * 5 + i * 2) * 2, 4 + lv * 4, '#ff8f66', 0, 3);
        A.Q(
          c,
          A.poly([
            [px - 62, 563],
            [px + 62, 563],
            [px + 52, 634],
            [px - 52, 634],
          ]),
          '#6b7080',
          5,
        );
        A.B(c, px - 82, 580, 24, 10, '#3a3d49', 2);
        A.B(c, px + 58, 580, 24, 10, '#3a3d49', 2);
        c.restore();
        const z = Math.min(fs(15) / 15, (R.W - 20) / 320),
          w = Math.min(R.W - 20, 400 * z),
          s = w / 5;
        A.B(c, R.W / 2 - w / 2, 149 - 27 * z, w, 54 * z, P.cream, 4);
        GOOD.forEach((k, i) => {
          const x = R.W / 2 - w / 2 + s * (i + 0.5);
          c.globalAlpha = got[k] >= NEED ? 0.4 : 1;
          A.at(c, x - 14 * z, 149, 0.62 * z, () => ING[k](c));
          c.globalAlpha = 1;
          A.X(
            c,
            got[k] >= NEED ? 'OK' : `${got[k]}/${NEED}`,
            x + 17 * z,
            150,
            15 * z,
            got[k] >= NEED ? P.leaf : P.ink,
          );
        });
        c.restore();
        if (!used)
          R.hint(c, [
            [R.W / 2 - 90, 590],
            [R.W / 2 + 90, 590],
          ]);
        drawBits(c);
        R.floats(c);
      },
      down(x) {
        px = x;
        touch();
      },
      move(x) {
        if (Math.abs(x - px) > 3) touch();
        px = R.clamp(x, R.W / 2 - lim(), R.W / 2 + lim());
      },
      key(k) {
        if (R.dir(k)) {
          dir = R.dir(k);
          touch();
          return true;
        }
      },
      keyup(k) {
        if (k === '*' || R.dir(k) === dir) dir = 0;
      },
      auto() {
        const f = F.filter(f => got[f.k] !== undefined && f.y < 556).sort((a, b) => b.y - a.y)[0];
        if (f) px = f.x;
      },
    };
  };

  // 8. S's box: keep or let go
  const KEEP = (A.KEEP = {
    tiket: c => {
      A.at(
        c,
        -12,
        -8,
        1,
        () => {
          A.B(c, -44, -22, 88, 44, '#ff9d76');
          A.X(c, 'SINE', 0, 0, 20, P.ink);
        },
        -0.14,
      );
      A.at(
        c,
        10,
        14,
        1,
        () => {
          A.B(c, -44, -22, 88, 44, P.gold);
          A.X(c, 'SINE', 0, 0, 20, P.ink);
        },
        0.1,
      );
    },
    hoodie: c => {
      A.Q(
        c,
        'M-34 -34 L-60 -12 L-52 22 L-38 14 L-38 50 L38 50 L38 14 L52 22 L60 -12 L34 -34 Q0 -14 -34 -34 Z',
        '#7a86a8',
        4,
      );
      A.Q(c, 'M-24 -34 Q0 -62 24 -34 Q0 -14 -24 -34 Z', '#5f6a8c', 2);
      A.L(c, 'M-6 -22 L-8 4 M6 -22 L8 4', P.cream, 3);
      A.B(c, -20, 16, 40, 20, '#6b7699', 1);
    },
    earphones: c => {
      A.L(c, 'M-30 -26 Q-30 22 0 24 Q30 22 30 -26 M0 24 Q-6 48 20 50', '#fff', 4);
      A.C(c, -30, -30, 11, P.white);
      A.C(c, 30, -30, 11, '#b8b2c0');
      A.L(c, 'M23 -37 L37 -23', P.red, 3);
    },
    laruan: c => {
      A.C(c, 0, 22, 28, '#c98a5a', 4);
      A.C(c, -17, -34, 10, '#c98a5a');
      A.C(c, 17, -34, 10, '#c98a5a');
      A.C(c, 0, -16, 24, '#d69a6a', 3);
      A.C(c, -8, -18, 3, P.ink, 0);
      A.C(c, 8, -18, 3, P.ink, 0);
      A.C(c, 0, -8, 7, P.cream, 0, 5);
      A.heart(c, 0, 24, 0.8, P.pink);
    },
    mug: c => {
      A.L(c, 'M26 -14 Q54 -10 48 12 Q42 28 24 22', P.teal, 9);
      A.B(c, -32, -34, 62, 70, P.teal, 4);
      A.Q(c, 'M30 8 C6 -14 14 -28 30 -14 Z', P.cream, 0);
    },
    sulat: c => {
      A.B(c, -52, -32, 104, 66, P.white, 4);
      A.L(c, 'M-50 -30 L0 10 L50 -30', '#c9b896', 3);
      A.heart(c, 0, 8, 0.8, P.red);
    },
    susi: c => {
      A.C(c, -28, 0, 20, P.gold, 4);
      A.C(c, -28, 0, 9, '#b98420', 0);
      A.B(c, -10, -5, 60, 10, P.gold, 3, 1);
      A.B(c, 32, 4, 8, 14, P.gold, 2, 1);
      A.B(c, 44, 4, 7, 10, P.gold, 2, 1);
    },
  });
  G.kahon = done => {
    const B = R.story.BOX;
    let i = 0,
      dx = 0,
      sx = null,
      fly = 0,
      fx = 0;
    const cap = $('#cap'),
      act = $('#act');
    const show = () => {
      cap.hidden = act.hidden = false;
      cap.firstElementChild.textContent = R.L(B[i].t);
      act.replaceChildren(
        R.btn('box.keep', () => choose(1)),
        R.btn('box.let-go', () => choose(0), 'go'),
      );
    };
    const choose = k => {
      if (fly) return;
      S.keep[B[i].id] = k;
      touch();
      fly = 1;
      fx = k ? -1 : 1;
      R.A.sfx(k ? 'paper' : 'steam');
      R.A.note(k ? 'D5' : 'G5', 0.7);
    };
    return {
      enter() {
        S.keep = {};
        used = 0;
        show();
      },
      update(dt) {
        if (fly) {
          dx += fx * dt * 1500;
          if (Math.abs(dx) > R.W) {
            fly = 0;
            dx = 0;
            if (++i >= B.length) {
              fly = 1e9;
              cap.hidden = act.hidden = true;
              done({ score: 100 });
            } else show();
          }
        } else if (sx === null) dx *= 0.8;
      },
      draw(c) {
        back(c, 3, 2040, '#1d1838', 0.5);
        const x = R.W / 2,
          y = 350,
          bx = Math.min(R.W * 0.34, 260);
        A.B(c, x - bx - 52, 206, 104, 66, P.kraft, 5);
        A.Q(
          c,
          A.poly([
            [x - bx - 52, 206],
            [x - bx - 66, 186],
            [x - bx - 8, 192],
            [x - bx, 206],
          ]),
          '#c4914f',
          2,
        );
        chip(c, R.L('box.keep'), x - bx, 243, P.cream, P.ink, 14);
        A.C(c, x + bx, 236, 44, '#203a63', 0);
        A.star(c, x + bx + 17, 218, 0.26, 0);
        A.star(c, x + bx - 21, 212, 0.18, 0);
        chip(c, R.L('box.let-go'), x + bx, 243, P.pink, '#fff', 14);
        if (i < B.length) {
          if (i + 1 < B.length) A.B(c, x - 104, y - 48, 208, 210, P.kraft, 4, 4);
          c.save();
          c.translate(x + dx, y + 56);
          c.rotate(dx * 0.0014);
          A.B(c, -110, -108, 220, 216, P.cream, 7, 4);
          A.at(c, 0, 0, 1.42, () => KEEP[B[i].id](c));
          c.restore();
        }
        chip(c, `${Math.min(i + 1, B.length)}/${B.length}`, x, 146);
        if (!used)
          R.hint(c, [
            [x - 70, y + 80],
            [x + 80, y + 80],
          ]);
      },
      down(x) {
        if (!fly) sx = x;
      },
      move(x) {
        if (sx !== null) dx = x - sx;
      },
      up() {
        if (sx === null) return;
        sx = null;
        if (dx < -80) choose(1);
        else if (dx > 80) choose(0);
      },
      key(k, f) {
        if (f && R.dir(k) < 0) {
          choose(1);
          return true;
        }
        if (f && R.dir(k) > 0) {
          choose(0);
          return true;
        }
      },
      leave() {
        cap.hidden = act.hidden = true;
      },
      auto() {
        if (!fly && i < B.length) choose(i % 3 ? 0 : 1);
      },
    };
  };

  G.INFO = {
    untangle: ['how.untangle', 'how.untangle.text', 'how.untangle.keys'],
    parol: ['how.parol', 'how.parol.text', 'how.parol.keys'],
    puto: ['how.puto', 'how.puto.text', 'how.puto.keys'],
    videoke: ['how.videoke', 'how.videoke.text', 'how.videoke.keys'],
    balot: ['how.balot', 'how.balot.text', 'how.balot.keys'],
    sangkap: ['how.sangkap', 'how.sangkap.text', 'how.sangkap.keys'],
  };
})();
