// The town. One entry for each place: how wide it is, when it opens, where its ways out lead, and what is in it.
// Every position is counted from the place's own left edge. The drawings are in art-town.js.
// The house is a place too: its four rooms, its things to tap and its drawing stay in house.js and story.js.
(() => {
  const R = window.RF,
    A = R.art,
    D = R.story;
  // w: width. l, r: how far he can walk. from: the night it opens. x: where he stands when the map brings him.
  // mix: who plays (see MIX in house.js). What the light does here is in A.townLight, art-town.js.
  // named: its name is already painted on it, so it needs no tag once it is open.
  // out: ways out. x, y is the door, at is where he comes out on the other side, dir is -1 left, 1 right, 0 straight in.
  // mid: how fast the sheet behind the street slides against it, 0 not at all, 1 together with it.
  // spots: things to tap, l lines are [from night, name, to night] as in story.js.
  // folk: who is there on which night before the lights go out: [who, x, line].
  D.PLACES = {
    bahay: {
      w: 2400,
      l: 30,
      r: 2370,
      from: 1,
      x: 520,
      out: [
        { to: 'kalye', x: 26, y: 508, at: 1770, dir: -1 },
        { to: 'tindahan', x: 170, y: 500, at: 210, dir: 0, named: 1 },
      ],
    },
    tindahan: {
      w: 820,
      l: 60,
      r: 760,
      from: 1,
      x: 210,
      inside: 1,
      mix: { gtr: 0.9, bass: 0.8, perc: 0.7, mel: 0.6, pad: 0, air: 0, kit: 0.6 },
      out: [{ to: 'bahay', x: 40, y: 470, at: 300, dir: -1 }],
      spots: [
        {
          id: 'lista',
          x: 653,
          y: 440,
          l: [
            [1, 'spot.lista.1', 9],
            [2, 'spot.lista.2', 9],
            [6, 'spot.lista.3', 9],
          ],
        },
        { id: 'garapon', x: 330, y: 372, l: [[1, 'spot.garapon.1', 9]] },
        {
          id: 'radyo',
          x: 536,
          y: 376,
          l: [
            [1, 'spot.radyo.1', 9],
            [4, 'spot.radyo.2', 9],
          ],
        },
        { id: 'bentilador', x: 210, y: 430, l: [[2, 'spot.bentilador.1', 9]] },
        { id: 'freezer', x: 762, y: 452, l: [[3, 'spot.freezer.1', 9]] },
      ],
      folk: {
        1: [['Aling Nena', 456, 'town.1.nena']],
        2: [['Aling Nena', 456, 'town.2.nena']],
      },
    },
    kalye: {
      w: 2000,
      l: 40,
      r: 1960,
      from: 2,
      x: 1560,
      mix: { gtr: 0.7, bass: 0.6, perc: 0.5, mel: 0.8, pad: 0.6, air: 1, kit: 0 },
      mid: 0.6,
      out: [
        { to: 'bahay', x: 1956, y: 486, at: 300, dir: 1 },
        { to: 'shed', x: 44, y: 486, at: 1470, dir: -1 },
        { to: 'court', x: 512, y: 450, at: 270, dir: 0, named: 1 },
        { to: 'roof', x: 1212, y: 440, at: 280, dir: 0 },
      ],
      spots: [
        {
          id: 'paligsahan',
          x: 731,
          y: 246,
          l: [
            [2, 'spot.paligsahan.1', 9],
            [5, 'spot.paligsahan.2', 8],
            [8, 'spot.paligsahan.3', 9],
            [9, 'spot.paligsahan.4', 9],
          ],
        },
        {
          id: 'madilim',
          x: 1003,
          y: 400,
          l: [
            [2, 'spot.madilim.1', 9],
            [5, 'spot.madilim.2', 9],
            [8, 'spot.madilim.3', 9],
          ],
        },
        {
          id: 'kapitbahay',
          x: 222,
          y: 392,
          l: [
            [2, 'spot.kapitbahay.1', 9],
            [6, 'spot.kapitbahay.2', 9],
          ],
        },
        {
          id: 'trike',
          x: 1650,
          y: 440,
          l: [
            [2, 'spot.trike.1', 9],
            [4, 'spot.trike.2', 9],
          ],
        },
        { id: 'poste', x: 1526, y: 190, l: [[3, 'spot.poste.1', 9]] },
      ],
      folk: {
        2: [
          ['Buchoy', 1100, 'town.2.buchoy'],
          ['Nene', 820, 'town.2.nene'],
        ],
        3: [['Nene', 690, 'town.3.nene']],
        7: [
          ['Buchoy', 650, 'town.7.buchoy'],
          ['Nene', 720, 'town.7.nene'],
        ],
      },
    },
    shed: {
      w: 1700,
      l: 40,
      r: 1660,
      from: 3,
      x: 1180,
      mix: { gtr: 0.6, bass: 0.4, perc: 0.2, mel: 0.9, pad: 0.9, air: 1, kit: 0 },
      mid: 0.5,
      out: [
        { to: 'kalye', x: 1656, y: 486, at: 260, dir: 1 },
        { to: 'perya', x: 44, y: 486, at: 1670, dir: -1 },
      ],
      spots: [
        {
          id: 'bangko',
          x: 770,
          y: 466,
          l: [
            [3, 'spot.bangko.1', 8],
            [5, 'spot.bangko.2', 8],
            [8, 'spot.bangko.3', 8],
            [9, 'spot.bangko.4', 9],
          ],
        },
        {
          id: 'ruta',
          x: 1204,
          y: 330,
          l: [
            [3, 'spot.ruta.1', 9],
            [6, 'spot.ruta.2', 9],
          ],
        },
        {
          id: 'kalsada',
          x: 1376,
          y: 610,
          l: [
            [3, 'spot.kalsada.1', 9],
            [7, 'spot.kalsada.2', 9],
          ],
        },
        { id: 'puno', x: 330, y: 250, l: [[3, 'spot.puno.1', 9]] },
        { id: 'bagahe', x: 1130, y: 470, need: 5, l: [[5, 'spot.bagahe.1', 9]] },
      ],
      folk: {
        3: [['Bok', 980, 'town.3.bok']],
        6: [['Jepoy', 1290, 'town.6.jepoy']],
      },
    },
    court: {
      w: 1700,
      l: 60,
      r: 1620,
      from: 4,
      x: 1080,
      mix: { gtr: 0.9, bass: 1, perc: 1, mel: 0.7, pad: 0.2, air: 0.4, kit: 0.4 },
      mid: 0.6,
      out: [{ to: 'kalye', x: 54, y: 486, at: 630, dir: -1 }],
      spots: [
        { id: 'bola', x: 1124, y: 548, l: [[4, 'spot.bola.1', 9]] },
        {
          id: 'upuan',
          x: 1262,
          y: 462,
          l: [
            [4, 'spot.upuan.1', 9],
            [7, 'spot.upuan.2', 9],
          ],
        },
        { id: 'iskor', x: 1287, y: 292, l: [[4, 'spot.iskor.1', 9]] },
        {
          id: 'entablado',
          x: 330,
          y: 400,
          l: [
            [4, 'spot.entablado.1', 9],
            [6, 'spot.entablado.2', 9],
          ],
        },
      ],
      folk: {
        4: [
          ['Buchoy', 1010, 'town.4.buchoy'],
          ['Nene', 800, 'town.4.nene'],
        ],
        5: [
          ['Jepoy', 990, 'town.5.jepoy'],
          ['Bok', 780, 'town.5.bok'],
        ],
        8: [['Bok', 940, 'town.8.bok']],
      },
    },
    roof: {
      w: 1700,
      l: 120,
      r: 1640,
      from: 5,
      x: 470,
      mix: { gtr: 0.35, bass: 0.3, perc: 0, mel: 0.9, pad: 1, air: 0.7, kit: 0 },
      mid: 0.35,
      out: [{ to: 'kalye', x: 118, y: 440, at: 1330, dir: 0 }],
      spots: [
        {
          id: 'tanaw',
          x: 480,
          y: 420,
          l: [
            [5, 'spot.tanaw.1', 9],
            [7, 'spot.tanaw.2', 9],
            [8, 'spot.tanaw.3', 9],
          ],
        },
        { id: 'silya', x: 690, y: 480, l: [[5, 'spot.silya.1', 9]] },
        { id: 'sampayan', x: 1076, y: 390, l: [[5, 'spot.sampayan.1', 9]] },
        { id: 'tangke', x: 1490, y: 290, l: [[6, 'spot.tangke.1', 9]] },
      ],
      folk: {
        5: [['Tonyang', 790, 'town.5.tonyang']],
        8: [['Tonyang', 790, 'town.8.tonyang']],
      },
    },
    perya: {
      w: 1900,
      l: 60,
      r: 1860,
      from: 6,
      x: 1610,
      mix: { gtr: 0.8, bass: 1, perc: 1, mel: 1, pad: 0.4, air: 0.3, kit: 0.5 },
      mid: 0.5,
      out: [{ to: 'shed', x: 1856, y: 486, at: 260, dir: 1 }],
      spots: [
        {
          id: 'ruweda',
          x: 950,
          y: 296,
          l: [
            [6, 'spot.ruweda.1', 9],
            [8, 'spot.ruweda.2', 9],
          ],
        },
        {
          id: 'laruan',
          x: 1414,
          y: 300,
          l: [
            [6, 'spot.laruan.1', 9],
            [8, 'spot.laruan.2', 9],
          ],
        },
        { id: 'kabayo', x: 510, y: 420, l: [[6, 'spot.kabayo.1', 9]] },
        { id: 'popcorn', x: 208, y: 440, l: [[6, 'spot.popcorn.1', 9]] },
      ],
      folk: {
        6: [
          ['Tonyang', 1130, 'town.6.tonyang'],
          ['Bok', 730, 'town.6.bok'],
        ],
        8: [
          ['Buchoy', 1180, 'town.8.buchoy'],
          ['Nene', 1110, 'town.8.nene'],
        ],
      },
    },
  };
  const PL = D.PLACES;
  // does a place open on this very night?
  D.PLACES_NEW = n => n > 1 && Object.values(PL).some(p => p.from === n);
  for (const id in PL) {
    PL[id].id = id;
    // ways out can be tapped like anything else
    PL[id].out.forEach(e => Object.assign(e, { id: 'to-' + e.to, way: 1 }));
  }

  const T = (R.town = { at: id => PL[id] });
  // these four stand in one line, so he can walk from one to the next without a cut
  T.LINE = ['perya', 'shed', 'kalye', 'bahay'];
  // the place next to this one on that side, if it is open tonight
  T.next = (id, dir) => {
    const i = T.LINE.indexOf(id),
      q = i < 0 ? undefined : T.LINE[i + dir];
    return q && T.open(q) ? q : '';
  };
  T.open = (id, n = R.S.night) => n >= PL[id].from;
  // the first step on the shortest way from one place to another
  T.way = (from, to) => {
    const seen = { [from]: 1 },
      q = [[from, null]];
    while (q.length) {
      const [id, first] = q.shift();
      if (id === to) return first;
      PL[id].out.forEach(e => {
        if (!seen[e.to]) {
          seen[e.to] = 1;
          q.push([e.to, first || e]);
        }
      });
    }
  };
  // who is out in the town tonight. After supper on night 7 and all of night 9 everyone is at his house
  T.folk = (n, done) =>
    Object.keys(PL).flatMap(id =>
      ((PL[id].folk || {})[n] || []).map(([w, x, l], i) => ({
        w,
        x,
        y: 588 + (i % 3) * 5,
        at: id,
        l: [[n, l, n]],
      })),
    );

  // ---- painted sheets: far, mid and main are painted once and copied. Only the places around him are kept ----
  let sheets = {},
    jobs = {},
    stamp = '';
  const KIND = ['mid', 'main'];
  const wide = (id, kind) => {
    const p = PL[id];
    return kind === 'main' ? p.w : Math.ceil(R.W * (1 - p[kind]) + Math.max(p.w, R.W) * p[kind]) + 40;
  };
  const check = () => {
    const s = Math.min(R.K, 1.6).toFixed(2) + ':' + (R.W | 0) + ':' + R.S.night;
    if (s === stamp) return;
    stamp = s;
    sheets = {};
    jobs = {};
  };
  R.onlost.push(() => ((sheets = {}), (jobs = {})));
  const light = id => A.light(id, String(R.S.night), () => A.townLight[id](R.S.night));
  T.light = light;
  // the finished sheet. some: only one more strip of it, and nothing yet if that was not the last
  const paint = (id, kind, some) => {
    const f = A.PLACE[id][kind],
      key = id + kind;
    if (!f || sheets[key]) return sheets[key];
    const z = Math.min(R.K, 1.6),
      w = wide(id, kind),
      h = kind === 'main' ? 720 : 570,
      j =
        jobs[key] ||
        (jobs[key] = A.sheet({
          w: Math.ceil(w * z),
          h: Math.ceil(h * z),
          z,
          draw: g => f(g, w),
          // tonight's light is part of the picture, so it costs nothing to draw
          light: kind === 'main' && (g => A.shine(g, light(id), 0, w + 6)),
          grain: kind === 'main',
          town: A.TOWNX[id],
        }));
    let done;
    do done = j.step();
    while (!done && !some);
    if (!done) return;
    delete jobs[key];
    return (sheets[key] = { s: j.s, w, h, z });
  };
  // paint a little more of a place, for as long as a fast frame can spare. True when it is all there
  T.ready = id => {
    if (id === 'bahay') return A.roomsReady();
    check();
    const t = performance.now();
    do {
      const k = KIND.find(k => A.PLACE[id][k] && !sheets[id + k]);
      if (!k) return true;
      paint(id, k, 1);
    } while (performance.now() - t < 3);
    return false;
  };
  // keep this place and the streets that touch it. What is behind a door is painted when he gets near the door:
  // old phones close pages that hold too many big pictures
  T.tidy = id => {
    const near = [id, T.next(id, -1), T.next(id, 1)].filter(Boolean);
    if (!near.includes('bahay') && id !== 'tindahan') A.roomsDrop();
    for (const k in sheets)
      if (!near.some(n => k.startsWith(n))) {
        sheets[k].s.width = 0;
        delete sheets[k];
      }
    for (const k in jobs)
      if (!near.some(n => k.startsWith(n))) {
        jobs[k].s.width = 0;
        delete jobs[k];
      }
  };
  // copy only the part that is on the screen
  const copy = (c, sh, x, l, r) => {
    const a = Math.max(0, l - x),
      b = Math.min(sh.w, r - x);
    if (b > a) c.drawImage(sh.s, a * sh.z, 0, (b - a) * sh.z, sh.h * sh.z, x + a, 0, b - a, sh.h);
  };

  // ---- draw a place for the camera at cx, w units wide. up is how far it has unfolded, 1 is standing ----
  // o.people(c) draws whoever is there, o.signs(c) the ways out
  T.draw = (c, id, cx, w, o = {}) => {
    check();
    const p = PL[id],
      n = R.S.night,
      l = cx - w / 2 - 14,
      r = cx + w / 2 + 14,
      up = o.up === undefined ? 1 : o.up,
      // the back of the scene stands up first, like the pages of a pop-up book
      fold = (k, f) => {
        const s = up >= 1 ? up : Math.min(1, up * k);
        if (s === 1) return f();
        c.save();
        c.translate(0, 590);
        c.scale(1, Math.max(0.001, s));
        c.translate(0, -590);
        f();
        c.restore();
      },
      see = (a, b) => b > l && a < r,
      lm = light(id),
      st = { lm, n, see, t: R.t, poke: o.poke, ball: o.ball, net: o.net, wheel: o.wheel };
    if (p.inside) {
      // a room smaller than the screen: the dark around it is the box it stands in
      c.fillStyle = '#1b1430';
      c.fillRect(l, -60, r - l, 860);
    } else {
      if (!o.nosky) A.sky(c, l, r, A.TOWNX[id] + l);
      const m = A.PLACE[id].mid && paint(id, 'mid');
      if (m)
        fold(1.3, () => {
          const x = l * (1 - p.mid);
          c.save();
          if (o.strip) {
            c.beginPath();
            c.rect(0, -60, p.w, 860);
            c.clip();
          }
          copy(c, m, x, l, r);
          const f = A.LIVE[id + 'Mid'];
          if (f) {
            c.translate(x, 0);
            f(c, { ...st, mw: m.w });
          }
          c.restore();
        });
    }
    fold(1, () => {
      const m = paint(id, 'main');
      copy(c, m, 0, l, r);
      // a screen wider than the street: carry its two edges on
      if (!p.inside && !o.strip && l < 0) c.drawImage(m.s, 0, 0, 2, m.s.height, l, 0, -l + 1, 720);
      if (!p.inside && !o.strip && r > p.w)
        c.drawImage(m.s, m.s.width - 3, 0, 2, m.s.height, p.w - 1, 0, r - p.w + 1, 720);
      if (p.inside) {
        c.fillStyle = '#d9b27c';
        [-8, p.w - 1].forEach(x => c.fillRect(x, 0, 9, 720));
      }
      A.LIVE[id](c, st);
      A.setTint({ ...lm.tint(R.clamp(cx, 0, p.w), 440), at: (x, y) => lm.tint(x, y) });
      A.sides(c, id, see);
      A.setTint(null);
      if (o.signs) o.signs(c);
      A.setTint({ ...lm.tint(R.clamp(cx, 0, p.w), 480), at: (x, y) => lm.tint(x, y) });
      if (o.people) o.people(c, see);
      A.setTint(null);
      // now and then something drives past, between him and us
      if (o.car > 0 && (id === 'shed' || id === 'kalye')) {
        const u = 1 - o.car,
          x = o.side > 0 ? l - 260 + u * (r - l + 520) : r + 260 - u * (r - l + 520);
        if (id === 'shed') A.jeep(c, x, 716 + Math.sin(R.t * 17) * 1.5, 1.1, o.side);
        else {
          c.save();
          c.translate(x, 0);
          c.scale(o.side, 1);
          A.trikeCar(c, 0, 712 + Math.sin(R.t * 19) * 1.5, 1);
          A.glow(c, 110, 640, 90, '#fff0c0', 0.8);
          c.restore();
        }
      }
    });
    if (up < 1) {
      c.fillStyle = `rgba(14,10,34,${0.55 * (1 - R.clamp(up, 0, 1))})`;
      c.fillRect(l, -60, r - l, 860);
    }
  };
})();
