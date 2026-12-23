// Presentation: paper grain, star-shaped scene changes, live portraits, the title lettering, result cards, hints and little emotes.
(() => {
  const R = window.RF,
    A = R.art,
    P = A.P,
    S = R.S,
    $ = R.$,
    L = R.L,
    TAU = Math.PI * 2;
  // paper fibres, drawn once and reused by every sheet and button
  {
    const c = document.createElement('canvas');
    c.width = c.height = 150;
    const g = c.getContext('2d'),
      d = g.createImageData(150, 150);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() < 0.5 ? 0 : 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = Math.random() * 9;
    }
    g.putImageData(d, 0, 0);
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = i % 2 ? '#7a4a2016' : '#ffffff38';
      g.beginPath();
      const x = Math.random() * 150,
        y = Math.random() * 150;
      g.moveTo(x, y);
      g.quadraticCurveTo(
        x + 8,
        y + Math.random() * 10 - 5,
        x + 8 + Math.random() * 18,
        y + Math.random() * 14 - 7,
      );
      g.stroke();
    }
    document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);
  }

  // ---- scene change: a parol-shaped hole closes, the new scene loads behind it, it opens again ----
  const ir = $('#ir'),
    ic = ir.getContext('2d');
  let token = 0;
  const hole = (u, r) => {
    const w = ir.width,
      h = ir.height,
      m = Math.hypot(w, h) * 1.35 * u;
    ic.clearRect(0, 0, w, h);
    if (u >= 1) return;
    const st = (k, a) => {
      ic.beginPath();
      for (let i = 0; i < 10; i++) {
        const q = k * (i % 2 ? 0.5 : 1),
          t = a - Math.PI / 2 + (i * Math.PI) / 5;
        ic[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(t) * q, h / 2 + Math.sin(t) * q);
      }
      ic.closePath();
    };
    ic.fillStyle = '#e23c74';
    ic.fillRect(0, 0, w, h);
    if (m > 0) {
      ic.globalCompositeOperation = 'source-over';
      st(m * 1.16, r + 0.1);
      ic.fillStyle = '#ffc23d';
      ic.fill();
      st(m * 1.07, r + 0.04);
      ic.fillStyle = '#1a9a94';
      ic.fill();
      ic.globalCompositeOperation = 'destination-out';
      st(m, r);
      ic.fill();
      ic.globalCompositeOperation = 'source-over';
    }
  };
  const run = (a, b, ms, t) =>
    new Promise(r => {
      const t0 = performance.now(),
        f = n => {
          if (t !== token) return r();
          const u = Math.min(1, ((n - t0) * R.speed) / ms),
            e = a > b ? 1 - (1 - u) ** 2.2 : u ** 2.2,
            v = a + (b - a) * e;
          hole(v, v * 1.1);
          if (u < 1) requestAnimationFrame(f);
          else r();
        };
      requestAnimationFrame(f);
    });
  R.cut = async fn => {
    const t = ++token;
    if (R.calm) {
      fn();
      return;
    }
    const k = Math.min(1, 900 / innerHeight);
    ir.width = innerWidth * k;
    ir.height = innerHeight * k;
    ir.style.display = 'block';
    R.A.sfx('whoosh');
    await run(1, 0, 420, t);
    fn();
    await R.wait(90);
    if (t !== token) return;
    await run(0, 1, 520, t);
    if (t === token) ir.style.display = 'none';
  };

  // ---- portraits: the same puppets, cropped, alive while they talk ----
  const COL = {
    Andoy: ['#ffc23d', '#2f6db3'],
    Jepoy: ['#2f8f88', '#d9641c'],
    Tonyang: ['#ffd9a0', '#c9265b'],
    Bok: ['#f0a85a', '#2c7d49'],
    'Aling Nena': ['#ffc7dc', '#7443a8'],
    Buchoy: ['#7fc6ff', '#b57500'],
    Nene: ['#c9f0d6', '#d1487c'],
  };
  const fc = $('#face').getContext('2d');
  let fw = null,
    fm = 0.5,
    ft = 0;
  const face = () => {
    if ($('#dlg').hidden || !fw) return;
    const c = fc,
      [bg, nm] = COL[fw] || COL.Andoy;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 224, 280);
    c.setTransform(2, 0, 0, 2, 0, 0);
    const y = 84;
    c.save();
    c.beginPath();
    c.rect(0, 0, 112, 78);
    c.arc(56, y, 50, 0, Math.PI);
    c.closePath();
    c.save();
    c.translate(56, y);
    for (let i = 0; i < 14; i++) {
      c.rotate(TAU / 14);
      A.C(c, 47, 0, 8.5, bg, 2);
    }
    A.C(c, 0, 0, 48, bg, 0);
    c.restore();
    c.clip();
    const k = fw === 'Buchoy' || fw === 'Nene' ? 1.75 : 1.06;
    A.person(c, 48, 268 + (k > 1.5 ? 8 : 0), fw, { s: k, mood: fm, talk: R.typing, noshade: 1, arm: 0 });
    c.restore();
    $('#dlg').style.setProperty('--w', nm);
  };
  R.portrait = (who, mood) => {
    fw = who;
    fm = mood !== undefined ? mood : who === 'Andoy' ? Math.max(-0.6, R.house.mood) : 0.85;
    face();
    clearInterval(ft);
    if (who) ft = setInterval(() => ($('#dlg').hidden ? clearInterval(ft) : face()), 66);
  };

  // ---- title lettering: every letter is its own piece of paper ----
  {
    const lg = $('#logo'),
      rot = [-5, 3, -3, 4, 0, 0, 4, -4, 3, -2, 5, -3];
    let k = 0;
    const row = (w, cl) => {
      const b = R.el('b', { className: cl || '', ariaHidden: 'true' });
      [...w].forEach(ch => {
        if (ch === '*') {
          const c = R.el('canvas', { width: 220, height: 268 });
          b.append(c);
          R.logoParol = c.getContext('2d');
        } else {
          const s = R.el('span', { textContent: ch });
          s.style.setProperty('--r', rot[k % 12] + 'deg');
          s.style.setProperty('--y', [0, 0.02, -0.02, 0.03][k % 4] + 'em');
          s.style.setProperty('--k', k);
          b.append(s);
        }
        k++;
      });
      return b;
    };
    lg.append(row('Move*On'), row('Meter'));
  }
  R.logo = () => {
    const c = R.logoParol;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 220, 268);
    c.translate(110, 112);
    c.rotate(Math.sin(R.t * 1.1) * 0.06);
    A.noglow = 1;
    A.parol(c, 0, 0, 1.02, (S.parol && S.parol.c) || A.DEF, true, 0);
    A.noglow = 0;
  };

  // ---- result card ----
  const starCv = on =>
    R.pic(176, 176, g => {
      g.scale(2, 2);
      g.translate(44, 46);
      g.scale(1.22, 1.22);
      if (on) A.star(g, 0, 0, 1, 0, 0);
      else A.Q(g, A.poly(A.STAR(30, 13)), '#e5d2a8', 2);
    });
  R.stars = v => (v >= 90 ? 3 : v >= 68 ? 2 : 1);
  R.result = (n, score) =>
    new Promise(done => {
      const k = R.stars(score),
        r = R.story.RES[n],
        b = $('#rB');
      $('#rT').textContent = L(['result.1', 'result.2', 'result.3'][k - 1]);
      $('#rS').replaceChildren(
        ...[1, 2, 3].map((i, j) => {
          const c = starCv(i <= k);
          c.style.setProperty('--k', j);
          return c;
        }),
      );
      $('#rP').textContent = L(r[1]);
      const oc = R.pic(124, 124, g => {
        g.scale(2, 2);
        g.translate(31, 34);
        A.orn(g, r[0], 0, 0, r[2], 1.15);
      });
      $('#rO').replaceChildren(
        oc,
        R.el('div', {}, L('result.ornament'), R.el('b', { textContent: L(A.ORN[r[0]]) })),
      );
      $('#rO').hidden = !!r[3];
      b.textContent = L('ui.continue');
      $('#res').hidden = false;
      const sh = $('#res .sheet');
      sh.style.animation = 'none';
      void sh.offsetWidth;
      sh.style.animation = '';
      [86, 90, 93].slice(0, k).forEach((m, i) =>
        setTimeout(
          () => {
            if (!$('#res').hidden) R.A.sfx('star', m);
          },
          (480 + i * 340) / R.speed,
        ),
      );
      b.focus({ preventScroll: true });
      b.onclick = () => {
        R.A.sfx('tap');
        $('#res').hidden = true;
        done();
      };
    });

  // ---- a paper hand that shows the gesture until the player tries it ----
  A.hand = (c, x, y, down) =>
    A.at(c, x, y, down ? 0.92 : 1, () => {
      A.Q(
        c,
        'M-6 4 Q-10 -6 -2 -8 L4 -8 L4 30 Q12 22 18 27 Q22 32 14 40 L2 60 Q-4 70 -20 70 L-36 68 Q-48 64 -48 48 L-48 30 Q-48 22 -40 23 Q-40 16 -31 18 Q-29 11 -20 14 L-16 15 L-16 -4 Q-15 -14 -6 -12 Z',
        P.cream,
        5,
      );
      A.L(c, 'M-16 16 L-16 32 M-28 19 L-28 32 M-40 24 L-40 34', '#c9b48a', 2);
    });
  // pts: path in scene units. mode 'drag' follows it, 'tap' pulses at the first point, 'hold' presses for longer
  R.hint = (c, pts, mode = 'drag') => {
    const t = R.t % 2.3,
      a = Math.min(1, t * 4, (2.3 - t) * 4);
    c.save();
    c.globalAlpha = Math.max(0, a);
    if (mode === 'drag') {
      const u = R.ease.inout(R.clamp((t - 0.45) / 1.2, 0, 1)),
        i = Math.min(pts.length - 2, (u * (pts.length - 1)) | 0),
        f = u * (pts.length - 1) - i,
        x = R.lerp(pts[i][0], pts[i + 1][0], f),
        y = R.lerp(pts[i][1], pts[i + 1][1], f);
      if (t > 0.35 && t < 1.8) {
        c.strokeStyle = '#fff';
        c.lineWidth = 4;
        c.globalAlpha *= 0.7;
        c.beginPath();
        c.arc(x, y, 25, 0, TAU);
        c.stroke();
        c.globalAlpha = Math.max(0, a);
      }
      A.hand(c, x + 8, y + 6, t > 0.35 && t < 1.8);
    } else {
      const d = mode === 'hold' ? t > 0.4 && t < 1.8 : t % 0.75 > 0.4,
        k = mode === 'hold' ? R.clamp((t - 0.4) / 1.3, 0, 1) : (t % 0.75) / 0.75;
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(pts[0][0], pts[0][1], 16 + k * 26, 0, TAU);
      c.globalAlpha *= mode === 'hold' ? 0.8 : 1 - k;
      c.stroke();
      c.globalAlpha = Math.max(0, a);
      A.hand(c, pts[0][0] + 8, pts[0][1] + 6, d);
    }
    c.restore();
  };

  // ---- floating words and emotes ----
  const FL = [];
  R.float = (s, x, y, col = P.cream, sz = 26) => {
    FL.push({ s: L(s), x, y, k: 0, col, sz });
    if (FL.length > 14) FL.shift();
  };
  R.floats = (c, dt = 0.016) => {
    for (let i = FL.length; i--;) {
      const f = FL[i];
      f.k += dt * 1.25;
      if (f.k >= 1) {
        FL.splice(i, 1);
        continue;
      }
      const u = R.ease.back(Math.min(1, f.k * 4));
      c.globalAlpha = Math.min(1, (1 - f.k) * 3);
      A.at(c, f.x, f.y - f.k * 46, u, () => {
        A.X(c, f.s, 0, 2.5, f.sz, '#00000066', { f: 's' });
        A.X(c, f.s, 0, 0, f.sz, f.col, { f: 's' });
      });
      c.globalAlpha = 1;
    }
  };
  A.emote = (c, x, y, kind, k) =>
    A.at(c, x, y, R.ease.back(R.clamp(k * 5, 0, 1)) * (k > 0.88 ? (1 - k) / 0.12 : 1), () => {
      A.Q(
        c,
        'M-27 -52 Q-29 -78 0 -78 Q29 -78 27 -52 Q28 -28 6 -27 L-4 -12 L-6 -27 Q-28 -28 -27 -52 Z',
        P.white,
        4,
      );
      const w = Math.sin(R.t * 7) * 2;
      (
        ({
          '!': () => {
            A.B(c, -4, -71, 8, 24, P.pink, 0, 1);
            A.C(c, 0, -39, 4.5, P.pink, 0);
          },
          '?': () => A.X(c, '?', 0, -52, 36, P.blue, { f: 's' }),
          note: () => {
            A.L(c, `M-5 ${-39 + w} L-5 ${-66 + w} L12 ${-70 + w} L12 ${-44 + w}`, P.violet, 3.5);
            A.C(c, -9, -38 + w, 5, P.violet, 0);
            A.C(c, 8, -43 + w, 5, P.violet, 0);
          },
          heart: () => A.heart(c, 0, -52, 1 + w * 0.04, P.pink, 0),
          dots: () =>
            [-12, 0, 12].forEach((d, i) => A.C(c, d, -52 + Math.sin(R.t * 6 + i) * 3, 4, '#6b5878', 0)),
          sweat: () => A.Q(c, 'M0 -70 Q13 -50 0 -40 Q-13 -50 0 -70 Z', P.blue, 0),
        })[kind] || (() => {})
      )();
    });

  // ---- light, dust and depth ----
  // the dark edge is a layer the browser composites, so it costs nothing per frame
  const vg = $('#vg');
  let va = 0;
  A.vignette = (c, a = 1) => {
    if (Math.abs(a - va) > 0.01) {
      va = a;
      vg.style.opacity = a;
    }
  };
  const go = R.go;
  R.go = s => {
    A.vignette(0, 0);
    return go(s);
  };
  const DU = Array.from({ length: 16 }, (_, i) => ({
    a: i * 2.4,
    x: (i * 137) % 700,
    y: 90 + ((i * 71) % 420),
    s: 0.5 + (i % 5) * 0.3,
  }));
  A.dust = (c, cx) => {
    if (R.calm || S.low) return;
    c.fillStyle = '#ffe9b8';
    for (const d of DU) {
      const x =
          ((((d.x + Math.sin(R.t * 0.22 + d.a) * 40 - cx * 0.9 + R.t * 5) % (R.W + 40)) + R.W + 40) %
            (R.W + 40)) -
          20,
        y = d.y + Math.sin(R.t * 0.4 + d.a) * 22;
      c.globalAlpha = 0.1 + 0.16 * (1 + Math.sin(R.t * 0.9 + d.a));
      c.beginPath();
      c.arc(x, y, 1 + d.s, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  };
})();
