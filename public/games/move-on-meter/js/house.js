// The house: one long paper diorama you can walk through, plus the flow of each night.
(() => {
  const R = window.RF,
    A = R.art,
    P = A.P,
    S = R.S,
    D = R.story,
    G = R.games,
    T = R.town,
    $ = R.$,
    H = (R.house = {
      place: 'bahay',
      ax: 900,
      tx: 900,
      cx: 900,
      z: 1,
      cy: 360,
      npc: [],
      cat: 760,
      ct: 760,
      mood: -0.2,
      wheel: 0,
    });
  const here = () => T.at(H.place),
    home = () => H.place === 'bahay',
    // the people who are where he is
    folk = (id = H.place) => H.npc.filter(p => (p.at || 'bahay') === id),
    // the street next door, when he could walk on into it
    next = d => (H.dark ? '' : T.next(H.place, d)),
    // a way out that is simply more street, with no door
    onward = e => e.dir && next(e.dir) === e.to,
    walkTo = x => R.clamp(x, next(-1) ? -420 : here().l, next(1) ? here().w + 420 : here().r);
  const has = (n, o) => (o && o.all ? n <= o.all : !!S.played[n]);
  const EXTRA = [
    { id: 'ilaw', x: 905, y: 560, only: 1, l: [[1, 'spot.ilaw.1', 9]] },
    { id: 'mesita', x: 770, y: 560, only: 6, l: [[1, 'spot.mesita.1', 9]] },
    {
      id: 'regalo',
      x: 1036,
      y: 566,
      need: 6,
      after: 1,
      l: [[1, 'spot.regalo.1', 9]],
    },
  ];
  const CHAT = {
    Jepoy: [
      [1, 'chat.jepoy.1', 9],
      [7, 'chat.jepoy.2', 9],
      [7, 'chat.jepoy.3', 9],
      [9, 'chat.jepoy.4', 9],
    ],
    Tonyang: [
      [1, 'chat.tonyang.1', 9],
      [7, 'chat.tonyang.2', 9],
      [9, 'chat.tonyang.3', 9],
    ],
    Bok: [
      [7, 'chat.bok.1', 9],
      [1, 'chat.bok.2', 9],
      [9, 'chat.bok.3', 9],
    ],
    'Aling Nena': [
      [1, 'chat.nena.1', 9],
      [1, 'chat.nena.2', 9],
      [9, 'chat.nena.3', 9],
    ],
    Buchoy: [
      [1, 'chat.buchoy.1', 9],
      [6, 'chat.buchoy.2', 9],
      [9, 'chat.buchoy.3', 9],
    ],
    Nene: [
      [1, 'chat.nene.1', 9],
      [6, 'chat.nene.2', 9],
      [9, 'chat.nene.3', 9],
    ],
  };

  const me = c =>
    A.person(c, H.ax, H.sit ? 566 : 596, 'Andoy', {
      sit: H.sit,
      walk: H.walk,
      face: H.face,
      mood: H.mood,
      tear: H.tear,
      tilt: H.tilt || 0,
      talk: R.typing && R.speaking === 'Andoy',
      cheer: H.cheer,
      arm: H.arm || (H.hand() ? -0.7 : 0),
      q: H.q || 0,
      look: H.look || 0,
      run: H.run || H.heldT > 0.9,
      hold: H.phone
        ? g => {
            A.B(g, -8, 50, 15, 23, P.ink, 1, 1);
            g.fillStyle = '#bfe6ff';
            g.fillRect(-6, 53, 11, 16);
          }
        : H.hand(),
    });

  // copies a finished picture to the screen without stretching it, when it is as big as it will be shown
  const blit = (c, cv, x, y, z) => {
    const m = c.getTransform();
    if (Math.abs(m.a - z) < 1e-4 && !m.b) {
      c.save();
      c.setTransform(1, 0, 0, 1, Math.round(m.e + x * z), Math.round(m.f + y * z));
      c.drawImage(cv, 0, 0);
      c.restore();
    } else c.drawImage(cv, x, y, cv.width / z, cv.height / z);
  };
  // someone who only stands there is kept as one small picture and drawn again ten times a second, like a paper puppet
  // in a stop-motion film. With seven people in the room this is what keeps an old phone from slowing down
  let stood = {},
    drew = -1; // only one of them is drawn again in the same frame
  R.onlost.push(() => (stood = {}));
  const puppet = (c, p, o) => {
    const t = A.getTint();
    if (o.walk || o.talk || o.cheer || o.sit || o.hop || !t || R.calm) return A.person(c, p.x, p.y, p.w, o);
    const z = Math.min(R.K, 2.4),
      s = stood[p.w] || (stood[p.w] = { cv: R.keep(document.createElement('canvas')), t: -1 }),
      id = [z, p.x | 0, p.y | 0, o.face, o.mood, (t.at ? t.at(p.x, p.y - 120) : t).id].join();
    if (s.id !== id || (drew !== R.t && R.t - s.t > 0.1) || R.t < s.t) {
      drew = R.t;
      const w = Math.ceil(140 * z),
        h = Math.ceil(330 * z),
        g = s.cv.getContext('2d');
      if (s.cv.width !== w || s.cv.height !== h) {
        s.cv.width = w;
        s.cv.height = h;
      } else {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, w, h);
      }
      g.setTransform(z, 0, 0, z, (70 - p.x) * z, (300 - p.y) * z);
      A.person(g, p.x, p.y, p.w, o);
      s.id = id;
      s.t = R.t;
    }
    s.used = performance.now();
    blit(c, s.cv, p.x - 70, p.y - 300, z);
  };

  // ---- everyone who is there, back to front. o.noMe leaves Andoy out ----
  const people = (c, see, o = {}) => {
    const at = o.at || 'bahay',
      cast = folk(at).map(p => ({ ...p, k: 0 }));
    if (!o.noMe) cast.push({ w: 'Andoy', x: H.ax, y: 596, me: 1 });
    cast.sort((a, b) => a.y - b.y);
    cast.forEach(p => {
      if (!see(p.x - 60, p.x + 60)) return;
      if (p.me) me(c);
      else
        puppet(c, p, {
          q: Math.sin(R.t * 3.1 + p.x) * 0.16,
          hop: H.cheer ? Math.abs(Math.sin(R.t * 6 + p.x)) * 12 : 0,
          talk: R.typing && R.speaking === p.w,
          mood: 0.9,
          face: p.f || (p.x > H.ax ? -1 : 1),
          cheer: H.cheer,
          walk: p.go ? 1 : 0,
          hat: S.night === 9 ? 1 + (p.w.length % 3) : 0,
        });
    });
    if (H.em && !o.noMe && see(H.em.x - 80, H.em.x + 80)) A.emote(c, H.em.x, H.em.y, H.em.k, H.em.t);
    if (H.phone && !o.noMe) A.glow(c, H.ax + H.face * 58, 470, 74, '#8fd0ff', 0.5);
    if (at === 'bahay' && see(H.cat - 60, H.cat + 60))
      A.cat(c, H.cat, 604 - (H.hop || 0), {
        walk: Math.abs(H.cat - H.ct) > 4,
        sit: Math.abs(H.cat - H.ct) <= 4,
        face: Math.abs(H.cat - H.ct) > 4 ? Math.sign(H.ct - H.cat) : H.catF || -1,
      });
  };

  // everything indoors that does not move, before the light falls on it
  const stands = (c, see, n, on, o) => {
    if (see(930, 1020)) {
      const h = 20 + (n / 9) * 3.98,
        a = (h / 12) * Math.PI * 2,
        b = (h % 1) * Math.PI * 2;
      A.C(c, 975, 116, 27, P.wood, 4);
      A.C(c, 975, 116, 22, P.cream, 0);
      [
        [a, 11, 3.4],
        [b, 17, 2.2],
      ].forEach(([q, l, w]) =>
        A.L(
          c,
          A.poly([
            [975, 116],
            [975 + Math.sin(q) * l, 116 - Math.cos(q) * l],
            [975, 116],
          ]),
          P.ink,
          w,
        ),
      );
      A.C(c, 975, 116, 2.4, P.pink, 0);
    }
    // all eight pieces found: the photo goes back on the wall
    if (!o.all && see(1160, 1240) && bits() === 8)
      A.at(
        c,
        1207,
        242,
        0.18,
        () => {
          A.B(c, -174, -114, 348, 228, P.cream, 6);
          c.drawImage(whole(), -160, -100, 320, 200);
        },
        0.05,
      );
    if (see(900, 1130)) {
      if (n === 1 && !has(1, o) && !o.all) {
        A.B(c, 872, 540, 66, 44, P.kraft, 4);
        A.Q(c, 'M872 540 L856 524 L900 528 L905 540 Z', '#c4914f', 2);
        A.string(c, 878, 536, 932, 534, 9, 5, false);
      }
      A.decked(c, o.orn === undefined ? Object.keys(S.played).length : o.orn);
      if (has(6, o) && !o.nogift) A.gift(c, 1016, 556, 42, 34, P.white, P.red, 1);
    }
    if (see(1120, 1250)) {
      A.B(c, 1134, 340, 102, 90, '#2b2630', 4);
      if (n >= 4) {
        A.B(c, 1098, 536, 42, 9, P.teal, 2);
        A.B(c, 1098, 529, 42, 7, P.cream, 1);
      }
    }
    if (n === 6 && !has(6, o) && !o.all && see(700, 850)) {
      A.B(c, 716, 544, 112, 12, P.wood, 4);
      A.B(c, 726, 554, 8, 32, P.wood2);
      A.B(c, 810, 554, 8, 32, P.wood2);
      A.C(c, 746, 530, 15, P.orange);
      A.B(c, 768, 518, 30, 26, P.blue);
    }
    if (see(1390, 1650)) {
      if (has(7, o)) for (let i = 0; i < 6; i++) A.plate(c, 1434 + i * 33, 454, 0.62, 1);
      else if (n === 3 && has(3, o)) {
        A.Q(c, 'M1466 458 Q1496 448 1526 458 Q1500 468 1466 458 Z', P.leaf, 2);
        A.puto(c, 1566, 454, 0.72);
        A.Q(c, 'M1536 458 Q1566 414 1598 458 Z', '#ffffff66', 0);
      }
    }
    if (see(1690, 1810)) {
      A.B(c, 1700, 356, 48, 28, '#6b7080', 3);
      A.B(c, 1762, 366, 17, 20, P.teal, 2);
      A.B(c, 1784, 366, 17, 20, P.pink, 2);
    }
    if (see(2030, 2240)) {
      A.B(c, 2036, 548, 76, 36, P.kraft, 4);
      A.X(c, 'S', 2074, 567, 20, P.ink, { f: 'h' });
      A.B(c, 2150, 430, 32, 9, P.ink, 2);
    }
  };
  // one finished picture for each room in sight, exactly as big as on the screen: copying it is the cheapest thing there is
  const kept = {};
  R.onlost.push(() => {
    for (const i in kept) delete kept[i];
  });
  // rooms he left, and people who are not in sight any more, give their memory back after a few seconds
  const forget = () => {
    const now = performance.now();
    for (const box of [kept, stood])
      for (const k in box)
        if (now - box[k].used > 4000) {
          box[k].cv.width = 0;
          delete box[k];
        }
  };
  const still = (c, i, key, paint) => {
    const z = Math.min(R.K, 2.4),
      X = A.X0,
      now = performance.now(),
      s = kept[i] || (kept[i] = { cv: R.keep(document.createElement('canvas')) }),
      w = Math.ceil((X[i + 1] - X[i] + 2) * z),
      h = Math.ceil(720 * z);
    if (s.id !== key + z) {
      if (s.cv.width !== w || s.cv.height !== h) {
        s.cv.width = w;
        s.cv.height = h;
      }
      const g = s.cv.getContext('2d'),
        t = A.getTint();
      A.setTint(null);
      g.setTransform(z, 0, 0, z, -X[i] * z, 0);
      paint(g);
      A.setTint(t);
      s.id = key + z;
    }
    s.used = now;
    blit(c, s.cv, X[i], 0, z);
  };

  // ---- draw the house for any camera; o overrides state (used by the title and the memories) ----
  H.world = (c, cx, w, o = {}) => {
    const l = Math.max(cx - w / 2 - 20, o.strip ? 0 : -1e9),
      r = cx + w / 2 + 20,
      see = (a, b) => b > l && a < r,
      X = A.X0,
      n = o.all || S.night,
      on = !((H.dark || H.unlit) && !o.all) && !o.off,
      warm = o.warm === undefined ? H.warm : o.warm;
    // the light: cold when he's low, warm as the house fills up
    const k = Math.round(R.clamp(warm, 0, 1) * 24) / 24,
      nights = [1, 2, 3, 5].map(i => (has(i, o) ? 1 : 0)).join(''),
      lm = A.light(o.all ? 'memory' : 'house', [k, n, on, nights].join('/'), () =>
        A.houseLight(k, n, on, i => has(i, o)),
      );
    if (l < X[1] + 4) {
      if (!o.nosky) A.sky(c, l, Math.min(r, X[1] + 10), A.TOWNX.bahay + l);
      A.room0(c, lm);
    }
    // the rooms, what stands in them and the light on it are one picture, painted again only when something changes
    const key = [
      lm.id,
      o.orn === undefined ? Object.keys(S.played).length : o.orn,
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => (has(i, o) ? 1 : 0)).join(''),
      !o.all && bits() === 8 ? 1 : 0,
      document.fonts.status, // the writing on the walls waits for its letters
      o.nogift ? 1 : 0,
      o.all ? 1 : 0,
    ].join('|');
    for (let i = 1; i < 4; i++)
      if (see(X[i], X[i + 1]))
        still(c, i, key, g => {
          A.room(g, i);
          stands(g, (a, b) => b > X[i] - 20 && a < X[i + 1] + 20, n, on, o);
          A.shine(g, lm, X[i], X[i + 1] + 2);
        });
    if (l < 0 && !o.strip) {
      // a screen wider than the street: the pavement goes on
      c.save();
      c.translate(-2000, 0);
      T.draw(c, 'kalye', 2000 + cx, w, { strip: 1, nosky: 1 });
      c.restore();
    }
    if (r > 2400) {
      c.fillStyle = '#2a2147';
      c.fillRect(2398, -60, r - 2360, 860);
    }
    if (see(0, 420))
      // the street wakes up along with him
      [
        [262, 426],
        [296, 426],
        [334, 402],
        [382, 402],
      ].forEach(([a, b], i) => {
        if (i < Math.ceil(n * 0.45)) A.B(c, a, b, 18, 22, '#ffd98a', 0);
      });
    // out on the street things are drawn in the light they stand in, indoors the light is already in the picture
    A.setTint({ ...lm.tint(292, 470), at: (x, y) => lm.tint(x, y) });
    if (see(0, 240)) {
      c.save();
      c.beginPath();
      c.rect(30, 340, 182, 116);
      c.clip();
      if (n < 3 || o.nena)
        A.person(c, 121, 606, 'Aling Nena', { mood: 0.7, talk: R.typing && R.speaking === 'Aling Nena' });
      c.restore();
    }
    if (see(190, 400) && (n >= 3 || o.stall)) {
      A.B(c, 288, 306, 8, 200, P.wood);
      A.Q(c, 'M204 326 Q292 236 380 326 L351 317 L322 328 L292 317 L262 328 L233 317 Z', P.orange, 5);
      A.Q(c, 'M262 328 Q272 270 292 262 Q312 270 322 328 L292 317 Z', P.cream, 0);
      if (!o.noNena)
        A.person(c, 246, 592, 'Aling Nena', {
          mood: 0.8,
          talk: R.typing && R.speaking === 'Aling Nena',
          q: Math.sin(R.t * 3) * 0.12,
        });
      A.B(c, 214, 476, 158, 80, P.pink, 5);
      A.B(c, 206, 466, 174, 13, P.cream, 3);
      A.X(c, 'PUTO BUMBONG', 293, 516, 15, '#fff');
      A.puto(c, 252, 462, 0.55);
      A.puto(c, 300, 462, 0.55);
      [336, 352].forEach(x => A.B(c, x, 426, 10, 42, '#c9a25a', 2));
    }
    A.setTint(null);
    A.setTint(lm.tint(1516, 100));
    if (see(1430, 1600)) {
      const q = Math.sin(R.t * 0.9) * 0.03 + (H.swing ? Math.sin(R.t * 5) * 0.12 * H.swing : 0);
      A.at(
        c,
        1516,
        -6,
        1,
        () => {
          A.L(c, 'M0 0 L0 96', '#4b3a4e', 3);
          A.Q(c, 'M-15 94 L15 94 L46 132 L-46 132 Z', P.red, 4);
          A.C(c, 0, 134, 12, on ? '#fff3c0' : '#7a7284', 0);
        },
        q,
      );
    }
    A.setTint(null);
    if (see(1120, 1250)) {
      c.fillStyle = on ? (Math.sin(R.t * 3) > 0 ? '#5aa7b8' : '#4f97b0') : '#15131a';
      c.fillRect(1142, 348, 86, 66);
      if (n >= 4) {
        if (on) {
          c.fillStyle = '#ffffffaa';
          c.fillRect(1154, 368, 62, 6);
          c.fillStyle = P.gold;
          c.fillRect(1162, 382, 46, 6);
        }
      }
      if (on && H.ch && !o.all) A.tv(c, 1142, 348, H.ch);
      if (has(5, o)) A.candle(c, 1218, 427, 0.5);
    }
    // headlights of something going by, sliding over the wall
    if (H.car > 0 && !o.all && see(600, 1240)) {
      const u = 1 - H.car,
        x = 640 + u * 620;
      A.glow(c, x, 230, 190, '#ffe9b0', 0.3 * Math.sin(Math.PI * u));
    }
    A.setTint(lm.tint(640, 420));
    if (see(560, 690)) {
      const d = o.all ? o.door || 0 : H.door || 0;
      A.door(c, 628, 546, d * d * (3 - 2 * d));
    }
    A.setTint(null);
    if (H.gray && !o.all) {
      c.save();
      c.globalCompositeOperation = 'saturation';
      c.globalAlpha = H.gray;
      c.fillStyle = '#808080';
      c.fillRect(l, -60, r - l, 860);
      c.restore();
    }
    if (on && see(1380, 1660)) {
      A.cone(c, 1516 - Math.sin(R.t * 0.9) * 5, 132, 170, 440, 0.13);
      A.glow(c, 1516, 132, 64, '#ffd98a', 0.45);
    }
    // things that make their own light go on top of the tint
    if (see(380, 540)) {
      A.B(c, 452, 238, 20, 8, P.ink, 2);
      A.Q(c, 'M450 246 L474 246 L470 272 L454 272 Z', on ? '#ffe9a8' : '#6b6578', 2);
      if (on) {
        A.glow(c, 462, 264, 100, '#ffc661', 0.42);
      }
    }
    if (has(1, o)) {
      if (see(400, 620)) A.string(c, 398, 202, 636, 202, 12, 13, on, 1);
      if (see(690, 930)) A.string(c, 690, 132, 922, 132, 13, 12, on, 1, 2);
      if (see(880, 1090)) A.treeLights(c, 985, 586, 0.8, on, 1);
    }
    if (has(3, o)) {
      if (see(1240, 1820)) A.string(c, 1244, 44, 1816, 44, 26, 24, on, 1);
      if (see(600, 1240)) A.string(c, 606, 36, 1236, 36, 26, 26, on, 1, 1);
    }
    if (has(5, o) && see(1820, 2400)) A.string(c, 1824, 48, 2396, 48, 26, 24, on, 1, 3);
    if (has(2, o) && see(690, 930)) {
      const q = o.parol || S.parol || { c: A.DEF, b: 0 };
      A.parol(c, 805, 246, 0.5, q.c, on, q.b);
    }
    if ((o.all ? o.star : S.star) && see(900, 1070)) A.star(c, 985, 262, 0.9, 0, on);
    if (on && see(1100, 1260)) A.glow(c, 1185, 380, 110, '#6fd0ff', 0.2);
    if (see(2100, 2240)) A.glow(c, 2166, 428, 46, '#8fd0ff', 0.35 + 0.25 * Math.sin(R.t * 2));
    if (on && see(2150, 2250)) A.glow(c, 2201, 392, 100, '#ffc661', 0.3);
    const gr = o.all ? 0 : H.gray || 0,
      base = lm.tint(R.clamp(cx, 0, 2400), 480, gr);
    A.setTint({ ...base, at: (x, y) => lm.tint(x, y, gr) });
    if (S.bear && !o.all && see(660, 760)) A.bear(c, 700, 510, 0.62);
    if (o.mid) o.mid(c);
    if (!o.noCast) people(c, see, o);
    A.setTint(null);
    if (o.top) o.top(c);
  };
  H.cam = (c, f) => {
    c.save();
    c.translate(R.W / 2, 360);
    c.scale(H.z, H.z);
    c.translate(-H.cx, -H.cy);
    f(R.W / H.z);
    c.restore();
  };

  R.onlost.push(() => (H.hole = null));

  // ---- the walking scene ----
  const spots = () => {
    const n = S.night,
      done = has(n);
    return (home() ? D.SPOTS.concat(EXTRA) : here().spots)
      .filter(
        s => (!s.need || n >= s.need) && (!s.only || (s.only === n && !done)) && (!s.after || has(s.need)),
      )
      .concat(H.dark ? [] : H.sides())
      .concat(here().out.filter(e => !onward(e)));
  };
  const bits = () => Object.keys(S.bits).length,
    whole = () =>
      H.pic ||
      (H.pic = R.pic(320, 200, c => {
        A.photo(c, () => 1);
      }));
  // pieces of the photo that are out there tonight
  const scraps = () => (H.dark || !home() ? [] : D.BITS.filter((b, i) => i < S.night && !S.bits[i]));
  // a line that hasn't been read yet and fits tonight
  const fresh = l => (l || []).find(q => !S.heard[q[1]] && S.night >= q[0] && S.night <= q[2]);
  const px = s => (s.cat ? H.cat : s.x),
    // the task, or the way home to it
    isTask = s => !!H.task && (H.task === s.id || (s.way && !home() && T.way(H.place, 'bahay') === s)),
    lines = s => s.l || CHAT[s.w],
    isClue = s => {
      const k = D.CLUES[S.night];
      return has(S.night) && k.at === s.id && !S.clues[S.night];
    };
  // how near he is to something: 1 beside it, 0 from three steps away
  const nigh = (x, d = 330) => R.clamp((d - Math.abs(x - H.ax)) / (d - 130), 0, 1);
  // tonight's task has a warm light on it and a paper star above it, the same star as on the note. A clue and anything he
  // has not looked at yet only catch the light for a moment as he passes
  const mark = (c, s) => {
    const x = px(s),
      y = s.y - 6;
    if (isTask(s)) {
      const b = 0.5 + 0.5 * Math.sin(R.t * 2.2);
      A.glow(c, x, y, 104 + b * 10, '#ffcf6a', 0.34 + b * 0.12);
      A.badge(c, x, Math.max(150, y - 88) - b * 9, 1.2);
      return;
    }
    // where the thing in his hand belongs
    if (s.kind === 'give') A.glow(c, x, y, 70, '#ffcf6a', 0.16 + 0.1 * Math.sin(R.t * 1.7) + 0.2 * nigh(x));
    if (s.way) return;
    const clue = isClue(s);
    if (!clue && s.kind !== 'take' && !fresh(lines(s))) return;
    const u = (R.t * (clue ? 0.42 : 0.3) + ((x * 0.137) % 1)) % 1;
    if (u < 0.24)
      A.glint(
        c,
        x,
        y,
        Math.sin((u / 0.24) * Math.PI) * nigh(x),
        clue ? '#ffd24a' : '#fff8e2',
        clue ? 1.25 : 1,
      );
  };
  // things do something when they are touched, even after they have run out of lines
  const puff = (s, cols, n = 8) => {
    const x = R.W / 2 + (px(s) - H.cx) * H.z,
      y = 360 + (s.y - H.cy) * H.z;
    G.burst(x, y, n, cols);
  };
  const REACT = {
    // in the town
    lista: () => R.A.sfx('paper'),
    garapon: s => {
      puff(s, ['#e23c74', '#ffc23d', '#54d98a'], 7);
      R.A.sfx('clack');
    },
    radyo: () => R.A.sfx('strum'),
    bentilador: () => R.A.sfx('whoosh'),
    freezer: () => R.A.sfx('latch'),
    paligsahan: s => {
      poke(s, 3);
      R.A.sfx('star', R.pick([83, 86, 90]));
    },
    madilim: () => R.A.sfx('soft'),
    kapitbahay: () => R.A.sfx('steam'),
    trike: () => R.A.sfx('thump'),
    poste: () => R.A.sfx('glint'),
    // he sits down on the left. He always does
    bangko: () => {
      H.ax = H.tx = 762;
      H.face = 1;
      H.sit = 1;
      R.A.sfx('thump');
      drive(3.4);
    },
    ruta: () => R.A.sfx('clack'),
    kalsada: () => drive(0),
    puno: s => {
      puff(s, ['#ffd98a', '#a8e6cf', '#ffd0e0'], 9);
      R.A.sfx('glint');
    },
    bagahe: () => R.A.sfx('thump'),
    upuan: () => R.A.sfx('soft'),
    iskor: () => R.A.sfx('clack'),
    entablado: () => R.A.sfx('hum'),
    tanaw: () => R.A.sfx('glint'),
    silya: () => R.A.sfx('clack'),
    sampayan: s => {
      poke(s, 2.6);
      R.A.sfx('whoosh');
    },
    tangke: () => R.A.sfx('knock'),
    ruweda: s => {
      H.spin = 1;
      R.tw(H, { spin: 0 }, 5);
      puff(s, ['#ff5470', '#ffd24a', '#56b4ff'], 10);
      R.A.sfx('star', 90);
    },
    kabayo: s => {
      poke(s, 4);
      R.A.sfx('pop');
    },
    popcorn: s => {
      puff(s, ['#fff7d8', '#ffe08a'], 12);
      R.A.sfx('pop');
    },
    pinto: () => {
      R.A.sfx('door');
      H.doorT = R.t + 2.6;
    },
    tv: () => {
      H.ch = ((H.ch || 0) + 1) % 4;
      R.A.sfx('clack');
    },
    muning: () => {
      R.A.sfx('meow');
      H.hop = 26;
      R.tw(H, { hop: 0 }, 0.5, 'spring');
    },
    mesa: () => {
      H.swing = 1;
      R.tw(H, { swing: 0 }, 2.4);
      R.A.sfx('thump');
    },
    tree: s => {
      puff(s, ['#ffd24a', '#54d98a', '#fff']);
      R.A.sfx('star', 86);
    },
    paso: s => {
      puff(s, ['#3a9d5d', '#1f6b4c'], 6);
      R.A.sfx('paper');
    },
    stall: s => {
      puff(s, ['#8a56c2', '#fffaf0']);
      R.A.sfx('steam');
    },
    kalan: () => R.A.sfx('steam'),
    songbook: () => R.A.sfx('strum'),
    kutsara: () => R.A.sfx('clack'),
    ref: () => R.A.sfx('latch'),
    sofa: () => R.A.sfx('thump'),
    kama: () => R.A.sfx('thump'),
    aparador: () => R.A.sfx('door'),
    kahon: () => R.A.sfx('paper'),
    litrato: () => R.A.sfx('paper'),
    kalendaryo: () => R.A.sfx('paper'),
    tindahan: () => R.A.sfx('talk', 'Aling Nena'),
    bintana: () => {
      R.A.sfx('trike');
      H.car = 1;
    },
  };
  // a thing in the town goes on moving for a moment after it is touched
  const poke = (s, sec) => {
    H.poke = s.id;
    H.pokeT = R.t + sec;
  };
  // something passes on the road, from either side
  const drive = wait => {
    if (H.car > 0) return;
    H.next = wait;
    if (!wait) {
      H.car = 1;
      H.side = Math.random() < 0.5 ? -1 : 1;
      R.A.sfx('trike');
    }
  };
  const hear = async (who, l) => {
    const q = fresh(l);
    if (!q) return false;
    S.heard[q[1]] = 1;
    R.save();
    await R.say([[who, q[1]]]);
    return true;
  };
  const talkTo = async s => {
    if (s.way) {
      if (T.open(s.to)) return onward(s) ? (H.tx = walkTo(s.dir * 9e3)) : H.go(s.to, s.at, s.x);
      R.A.sfx('latch');
      H.emote('Andoy', 'dots');
      return R.say([['', 'closed.' + s.to]]);
    }
    if (isTask(s)) {
      const f = H.onTask;
      H.task = '';
      H.lost = 0;
      H.onTask = null;
      f && f();
      return;
    }
    if (s.w) {
      if (!(await hear(s.w, lines(s)))) H.emote(s.w, R.pick(['note', 'heart']));
      return;
    }
    if (isClue(s)) {
      S.clues[S.night] = 1;
      R.save();
      $('#bBook').classList.add('n');
      R.A.sfx('star', 90);
      H.emote('Andoy', 'dots');
      await R.say([['', D.CLUES[S.night].t]]);
      return;
    }
    const b = D.BITS.indexOf(s);
    if (b >= 0) {
      S.bits[b] = 1;
      R.save();
      $('#bBook').classList.add('n');
      R.A.sfx('found');
      puff(s, ['#fffaf0', '#ffd24a', '#8fd0ff'], 14);
      H.emote('Andoy', bits() === 8 ? 'heart' : 'dots');
      const say = [['', 'bit.' + (b + 1)]];
      if (bits() === 8) say.push(['', 'bit.all']);
      await R.say(say);
      if (!$('#sleep').hidden) look();
      return;
    }
    if (s.side) return H.errand(s);
    if (REACT[s.id]) REACT[s.id](s);
    if (s.id === 'litrato' && bits() === 8 && !S.heard['bit.wall']) {
      S.heard['bit.wall'] = 1;
      R.save();
      await R.say([['', 'bit.wall']]);
      return;
    }
    // she knows where things are
    if (s.cat && !S.heard['spot.muning.4'] && scraps().some(q => q.floor && Math.abs(q.x - H.cat) < 60)) {
      S.heard['spot.muning.4'] = 1;
      R.save();
      await R.say([['', 'spot.muning.4']]);
      return;
    }
    await hear('', s.l);
    if (D.PLAY[s.id] && !R.busy && !H.hush && R.scene === H) D.PLAY[s.id]();
  };
  const look = () => (bits() ? R.goal('ui.look-photo', { n: bits() }) : R.goal('ui.look-around'));
  // what Enter would look at: the task first, then a clue, then whatever is close and hasn't been picked yet
  const uses = {};
  const near = () => {
    const rank = s =>
      isTask(s)
        ? 0
        : isClue(s)
          ? 1
          : 2 + (uses[s.id + S.night] || 0) + (s.r || s.way || fresh(lines(s)) ? 0 : 5);
    return spots()
      .concat(scraps())
      .concat(folk().map(p => Object.assign(p, { id: p.w })))
      .filter(s => Math.abs(px(s) - H.ax) < 130)
      .sort((a, b) => rank(a) - rank(b) || Math.abs(px(a) - H.ax) - Math.abs(px(b) - H.ax))[0];
  };
  const tall = p => (p.w === 'Buchoy' || p.w === 'Nene' ? 430 : 338);
  const flash = { x: 200, y: 360 },
    LOOK = ['Enter', ' ', 'e', 'ArrowUp', 'w'];
  // who plays in which room while he looks around: outside, living room, kitchen, bedroom
  const MIX = [
    { gtr: 0.5, bass: 0.5, perc: 0.35, mel: 0.6, pad: 0.7, air: 1, kit: 0 },
    { gtr: 1, bass: 1, perc: 1, mel: 1, pad: 0.35, air: 0, kit: 0 },
    { gtr: 0.8, bass: 1, perc: 1, mel: 0.7, pad: 0, air: 0, kit: 1 },
    { gtr: 0.25, bass: 0.3, perc: 0, mel: 0.75, pad: 1, air: 0, kit: 0 },
  ];
  H.MIX = MIX;
  const mix = () => (home() ? MIX[H.rm] || MIX[1] : here().mix);
  const scrapArt = c => {
    if (H.free && !H.unlit) return;
    scraps().forEach((b, i) => {
      if (Math.abs(b.x - H.cx) > R.W) return;
      A.scrap(c, b.x, b.y, b.r);
      const g = Math.max(0, Math.sin(R.t * 1.4 + i * 2)) ** 10;
      if (g > 0.03) A.glow(c, b.x, b.y, 44, '#fff4dd', 0.7 * g);
    });
  };
  // ---- the ways out: a tag at each when he is near, and one street running into the next ----
  const tags = c =>
    here().out.forEach(e => {
      const open = T.open(e.to);
      if (onward(e) || (open && e.named)) return;
      A.tag(
        c,
        e.x + (e.dir < 0 ? 70 : e.dir > 0 ? -70 : 0),
        e.dir ? 330 : e.y - 120,
        R.L('place.' + e.to),
        open ? '' : R.L('place.opens', { n: T.at(e.to).from }),
        R.clamp((250 - Math.abs(e.x - H.ax)) / 50, 0, 1),
      );
    });
  const DOOR = 0.86; // seconds, both halves together
  // go into another place through its door, or to one far away from the map. x: where he comes out, dx: where the door is
  H.go = async (to, x, dx) => {
    if (H.pop || to === H.place) return;
    const p = (H.pop = { u: 0, to, x, dx: dx === undefined ? H.ax : dx, z: H.z, cx: H.cx, cy: H.cy }),
      hush = H.hush;
    H.hush = 1;
    H.goal = H.ball = null;
    H.held = H.sit = H.car = H.run = 0;
    H.tx = dx === undefined ? H.ax : R.clamp(dx, H.ax - 60, H.ax + 60);
    while (!T.ready(to));
    R.A.sfx('paper');
    R.A.sfx('whoosh');
    await R.tw(p, { u: 1 }, R.calm ? 0.3 : DOOR, 'lin');
    if (H.pop !== p) return; // left for the title in the middle of it
    land(p);
    H.pop = null;
    H.hush = hush;
    H.idle = 0;
  };
  // from here on he is in the other place
  const land = p => {
    if (p.done) return;
    p.done = 1;
    H.place = p.to;
    H.ax = H.tx = p.x === undefined ? here().x : p.x;
    H.z = 1;
    H.cy = 360;
    H.cx = aim(H.ax);
    arrive();
  };
  const arrive = () => {
    H.next = here().id === 'shed' ? 5 : 14;
    H.rm = -1;
    H.em = null;
    T.tidy(H.place);
    if (!$('#tabs').hidden) H.tabs(true);
  };
  // he walked over the line between two streets: the same spot, counted from the next one's edge
  const cross = () => {
    const d = H.ax < 0 ? -1 : H.ax > here().w ? 1 : 0,
      to = d && next(d);
    if (!to) return;
    const s = A.TOWNX[H.place] - A.TOWNX[to];
    H.place = to;
    H.ax += s;
    H.tx += s;
    H.cx += s;
    if (H.free) H.free.x += s;
    H.goal = null;
    arrive();
  };
  // the middle of the picture when he stands at x. It stops at the end of the street, unless there is another one there.
  // A place smaller than the screen sits in the middle of it
  const aim = x => {
    const hw = R.W / 2 / H.z,
      w = here().w;
    return w < hw * 2 && !next(-1) && !next(1)
      ? w / 2
      : R.clamp(x, next(-1) ? -1e9 : hw, next(1) ? 1e9 : Math.max(hw, w - hw));
  };
  // draw wherever he is, and whatever of the next street can be seen from there
  const scene = (c, w, noMe) => {
    forget();
    const id = H.place,
      line = T.LINE.includes(id),
      l = H.cx - w / 2 - 20,
      r = H.cx + w / 2 + 20,
      free = !(H.free && !H.pop),
      page = (id, me) => {
        const dx = me ? 0 : A.TOWNX[id] - A.TOWNX[H.place],
          o = {
            strip: line,
            nosky: line,
            people: (q, see) => people(q, see, { noMe: noMe || !me, at: id }),
          };
        c.save();
        c.translate(dx, 0);
        if (id === 'bahay')
          H.world(c, H.cx - dx, w, {
            strip: 1,
            nosky: 1,
            noMe: o.noMe || noMe || !me,
            mid: q => (scrapArt(q), me && !H.dark && free && tags(q)),
          });
        else {
          if (me)
            Object.assign(o, {
              signs: H.dark || !free ? null : tags,
              poke: H.pokeT > R.t ? H.poke : '',
              ball: H.ball,
              net: H.net,
              car: H.car,
              side: H.side || 1,
            });
          o.wheel = H.wheel;
          T.draw(c, id, H.cx - dx, w, o);
        }
        c.restore();
      };
    if (!line) return page(id, 1);
    // the sky first, once for all of them. Indoors there is none to see
    if (id !== 'bahay' || l < 610) A.sky(c, l, id === 'bahay' ? Math.min(r, 612) : r, A.TOWNX[id] + l);
    const L0 = l < 0 && next(-1),
      R0 = r > here().w && next(1);
    // a hair of road under each join, so nothing shines through it
    c.fillStyle = '#23294a';
    if (L0) c.fillRect(-2, 540, 4, 180);
    if (R0) c.fillRect(here().w - 2, 540, 4, 180);
    if (L0) page(L0);
    if (R0) page(R0);
    page(id, 1);
    // on the third night it rains
    if (S.night === 3 && !H.dark)
      A.rain(c, l, id === 'bahay' ? Math.min(r, 600) : R0 === 'bahay' ? Math.min(r, here().w + 600) : r);
    // a tree stands on every line between two streets, behind whoever walks past
    [
      [L0, 0, -1],
      [R0, here().w, 0],
    ].forEach(([q, x, d]) => {
      if (!q) return;
      A.seam(c, x, T.LINE.indexOf(id) + d);
      if (!noMe && Math.abs(H.ax - x) < 240) {
        const lm = id === 'bahay' ? A.light.last : T.light(id);
        A.setTint(lm.tint(R.clamp(H.ax, 0, here().w), 480));
        me(c);
        A.setTint(null);
      }
    });
  };
  // the task, counted from the edge of the place he is in. Away from home it is wherever the way home is
  const target = () => {
    if (home()) return spots().find(isTask) && { x: px(spots().find(isTask)) };
    if (T.LINE.includes(H.place)) return { x: A.TOWNX.bahay - A.TOWNX[H.place] + 300 };
    return { x: T.way(H.place, 'bahay').x };
  };
  // the star says where to go. If he still does not, Muning walks over there and waits
  const lead = t => {
    if (!home() || H.lost < 20 || H.fixcat || H.led === S.night) return;
    H.led = S.night;
    // she starts from where he can see her
    if (Math.abs(H.cat - H.cx) > R.W / 2 + 60)
      H.cat = R.clamp(H.cx - Math.sign(t.x - H.ax) * (R.W / 2 + 50), 20, 2380);
    H.ct = R.clamp(t.x + (t.x > H.ax ? -60 : 60), 40, 2360);
    R.A.sfx('meow');
  };
  // on a computer: which keys walk, until they have been used once
  const keycaps = c => {
    const x = H.ax,
      y = 540;
    [
      [-92, 'A'],
      [92, 'D'],
    ].forEach(([d, k]) => {
      A.B(c, x + d - 17, y - 17, 34, 32, P.cream, 4);
      A.X(c, k, x + d, y, 18, P.ink);
      A.Q(
        c,
        A.poly([
          [x + d * 1.42, y],
          [x + d * 1.28, y - 9],
          [x + d * 1.28, y + 9],
        ]),
        P.cream,
        2,
      );
    });
    A.X(c, R.L('ui.walk-keys'), x, 626, R.fs(15), P.cream);
  };
  Object.assign(H, {
    get fps() {
      return H.dark ||
        H.walk ||
        H.fast ||
        H.pop ||
        H.ball ||
        R.busy ||
        folk().length ||
        H.car > 0 ||
        (H.door > 0 && H.door < 1)
        ? 0
        : 30;
    },
    emote(w, k) {
      const p = w === 'Andoy' ? { x: H.ax } : folk().find(q => q.w === w);
      if (p) {
        H.em = { x: p.x + 26, y: w === 'Buchoy' || w === 'Nene' ? 446 : 348, k, t: 0 };
        R.A.sfx('pop');
      }
    },
    update(dt) {
      if (H.pop && H.pop.u >= 0.5) land(H.pop);
      if (H.ball && H.ball.step) H.ball.step();
      if (!home()) H.wheel = (H.wheel + dt * (0.16 + (H.spin || 0) * 1.5)) % (Math.PI * 2);
      if (!H.held) H.push = 0;
      // paint the next place while he is still on his way to it, one sheet a frame, so the door never waits
      if (!H.pop && !H.dark && !H.hush && !H.fast) {
        const e = here().out.find(
          q => T.open(q.to) && Math.abs(q.x - H.ax) < (onward(q) ? R.W / 2 + 620 : 300) && !T.ready(q.to),
        );
        if (e) H.next = Math.max(H.next || 0, 1); // no car in the same moment
      }
      if (H.sit && (H.tx !== H.ax || H.held || H.pop)) H.sit = 0;
      // a held key walks for as long as it is down, and picks up speed after a moment
      if (H.held && (R.busy || H.free || H.hook || H.hush)) H.held = 0;
      H.heldT = H.held ? (H.heldT || 0) + dt : 0;
      if (H.held && H.dark) {
        flash.x = R.clamp(flash.x + H.held * 560 * dt, 0, R.W);
        flash.on = 1;
      } else if (H.held) {
        H.goal = null;
        H.run = 0;
        H.tx = walkTo(H.ax + H.held * 60);
        // walking on at the end of the street takes the way out that is there
        const e =
          Math.abs(H.tx - H.ax) < 1 &&
          spots().find(q => q.way && q.dir === H.held && Math.abs(q.x - H.ax) < 60);
        if (e && H.push !== H.held) {
          H.push = H.held;
          H.held = 0;
          talkTo(e);
        }
      }
      // a finger held down keeps him walking towards it
      if (H.drag) {
        H.drag.t += dt;
        if (R.busy || H.free || H.hook || H.hush || H.dark) H.drag = null;
        else if (H.drag.t > 0.28) {
          H.goal = null;
          H.run = 0;
          const x = H.cx + (H.drag.x - R.W / 2) / H.z;
          if (Math.abs(x - H.ax) > 30) H.tx = walkTo(x + Math.sign(x - H.ax) * 60);
        }
      }
      const d = H.tx - H.ax,
        sp = H.run ? 980 : H.held ? 330 + R.clamp((H.heldT - 0.6) * 400, 0, 240) : 330;
      H.walk = Math.abs(d) > 5 ? 1 : 0;
      if (H.walk) {
        H.ax += Math.sign(d) * Math.min(Math.abs(d), sp * dt);
        H.face = d > 0 ? 1 : -1;
        if (!H.pop) cross();
      } else {
        if (H.was) {
          H.q = 1;
          R.tw(H, { q: 0 }, 0.7, 'spring');
        }
        H.run = 0;
        if (H.goal) {
          const s = H.goal;
          H.goal = null;
          talkTo(s);
        }
      }
      if (H.walk) {
        H.idle = 0;
        H.st = (H.st || 0) - dt;
        if (H.st < 0) {
          H.st = H.run ? 0.13 : 0.27;
          R.A.sfx('step');
        }
      } else H.idle = R.busy || H.dark || H.free ? 0 : (H.idle || 0) + dt;
      H.was = H.walk;
      // where the task is from here: -1 or 1 when it is off the screen, 0 when he can see it
      const T0 = H.task && !R.busy && !H.free && !H.dark && target();
      H.lost = T0 ? (H.lost || 0) + dt * (H.walk && Math.sign(T0.x - H.ax) === H.face ? 0.3 : 1) : 0;
      // on a wide screen his door is in view long before he is home: out on the street it keeps leading
      const out = T0 && !home() && T.LINE.includes(H.place);
      H.way = T0 && (out || Math.abs(T0.x - H.cx) > R.W / 2 - 40) ? Math.sign(T0.x - (out ? H.ax : H.cx)) : 0;
      if (T0) lead(T0);
      // left alone, he checks his phone, then looks at the door
      const ph = H.idle > 9 && H.idle % 15 < 6;
      if (ph && !H.phone) H.emote('Andoy', 'dots');
      H.phone = ph;
      H.arm = R.lerp(H.arm || 0, ph ? -1.35 : 0, Math.min(1, dt * 7));
      H.tilt = R.lerp(H.tilt || 0, ph ? 0.13 : 0, Math.min(1, dt * 5));
      // with something to do he glances that way. With nothing to do he looks at the door
      const gl = H.idle > 2.2 && !ph && H.idle % 5 < 1.7;
      if (gl) {
        const d = T0 ? Math.sign(T0.x - H.ax) : H.idle > 7 ? (home() ? (H.ax > 630 ? -1 : 1) : 1) : 0;
        if (d) H.face = d;
      }
      H.look = R.lerp(H.look || 0, gl ? 2.4 : 0, Math.min(1, dt * 6));
      if (H.em) {
        H.em.t += dt * 0.55;
        if (H.em.t >= 1) H.em = null;
      }
      H.npc.forEach(p => {
        if (p.go !== undefined && p.go !== null) {
          const q = p.go - p.x;
          p.f = Math.sign(q);
          p.x += Math.sign(q) * Math.min(Math.abs(q), 300 * dt);
          if (Math.abs(q) < 4) p.go = null;
        }
      });
      H.npc = H.npc.filter(p => !(p.out && p.go === null));
      // the front door opens for whoever walks through it, and closes behind them
      const thru = x => Math.abs(x - 628) < 84,
        open =
          !H.dark &&
          home() &&
          (H.doorT > R.t || (H.walk && !H.run && thru(H.ax)) || folk().some(p => p.go && thru(p.x)));
      if (open && !H.door) R.A.sfx('latch');
      H.door = R.clamp((H.door || 0) + (open ? 3 : -2.2) * dt, 0, 1);
      if (H.car > 0) H.car = Math.max(0, H.car - dt / 2.4);
      // now and then something drives by while he looks around
      if ((H.roam || (!home() && !H.pop)) && !R.busy) {
        H.next = (H.next || 14) - dt;
        if (H.next < 0) {
          drive(0);
          H.next = H.place === 'shed' ? 9 + Math.random() * 9 : 24 + Math.random() * 26;
        }
        const g = scraps().find(b => Math.abs(b.x - H.ax) < 150 && !H.told[b.id]);
        if (g) {
          H.told[g.id] = 1;
          R.A.sfx('glint');
        }
      }
      const cd = H.ct - H.cat;
      if (Math.abs(cd) > 4) H.cat += Math.sign(cd) * 150 * dt;
      else if (!H.fixcat && !(H.lost > 20 && home()) && Math.random() < dt * 0.12)
        H.ct =
          S.night > 7
            ? 690
            : R.pick([
                690,
                760,
                1080,
                1420,
                1900,
                1330,
                ...scraps().flatMap(b => (b.floor ? [b.x + 38, b.x + 38, b.x + 38] : [])),
              ]);
      if (H.free) {
        const e = H.free,
          k = Math.min(1, dt * (e.k || 1.6));
        H.cx = R.lerp(H.cx, e.x, k);
        H.cy = R.lerp(H.cy, e.y, k);
        H.z = R.lerp(H.z, e.z, k);
      } else {
        const sp = !H.dark && R.busy && !H.nozoom,
          who = sp && folk().find(p => p.w === R.speaking),
          nena = sp && !who && home() && R.speaking === 'Aling Nena',
          tz = sp ? 1.15 : 1;
        let want = H.dark
          ? H.dx
          : who
            ? who.x * 0.62 + H.ax * 0.38
            : nena
              ? S.night > 2
                ? 270
                : 200
              : H.ax + (H.walk ? H.face * 52 : 0);
        if (H.dark) {
          const u = flash.x / R.W;
          if (flash.on && u < 0.17) H.dx -= 420 * dt;
          if (flash.on && u > 0.83) H.dx += 420 * dt;
          H.dx = R.clamp(H.dx, 600 + R.W / 2, Math.max(600 + R.W / 2, 2400 - R.W / 2));
          H.tx = H.dx;
        }
        want = aim(want);
        H.cx = R.lerp(H.cx, want, Math.min(1, dt * (H.run ? 9 : 3.4)));
        H.cy = R.lerp(H.cy, sp ? 402 : 360, Math.min(1, dt * 3));
        H.z = R.lerp(H.z, tz, Math.min(1, dt * 3));
      }
      H.warm = R.lerp(H.warm || 0, H.warmTo || 0, dt * 1.2);
      // which room he is in; -2 anywhere in the town
      const i = home() ? A.X0.findIndex((x, j) => H.ax < A.X0[j + 1]) : -2;
      if (i !== H.rm) {
        H.rm = i;
        R.A.mix(mix());
      }
    },
    draw(c) {
      c.fillStyle = '#14263d';
      c.fillRect(0, 0, R.W, 720);
      if (H.pop) {
        // the picture moves in on the door, paper closes over it, and opens again on the other side
        const p = H.pop,
          u = R.clamp(p.u, 0, 1),
          a = R.ease.inout(R.clamp(u * 2, 0, 1)),
          b = 1 - (1 - R.clamp(u * 2 - 1, 0, 1)) ** 3,
          keep = [H.z, H.cx, H.cy];
        if (!R.calm) {
          if (!p.done) {
            H.z = p.z + 0.42 * a;
            H.cx = R.lerp(p.cx, p.dx, a * 0.8);
            H.cy = R.lerp(p.cy, 440, a * 0.7);
          } else {
            H.z = 1.16 - 0.16 * b;
            H.cy = 360 + 24 * (1 - b);
          }
        }
        H.cam(c, w => scene(c, w));
        [H.z, H.cx, H.cy] = keep;
        if (R.calm) {
          c.fillStyle = `rgba(16,20,42,${1 - Math.abs(u * 2 - 1)})`;
          c.fillRect(0, 0, R.W, 720);
        } else
          A.flaps(
            c,
            R.W,
            720,
            u < 0.5 ? R.clamp(u * 2.5 - 0.2, 0, 1) ** 1.6 : 1 - R.clamp(u * 2.5 - 1.35, 0, 1) ** 0.7,
          );
        A.vignette(c, 0.45);
        return;
      }
      H.cam(c, w => {
        scene(c, w);
        if (H.dark)
          D.FIND.forEach(f => {
            if (H.got[f.id]) return;
            const k = f.id;
            if (k === 'kandila') A.candle(c, f.x, f.y, 0.5);
            if (k === 'posporo') {
              A.B(c, f.x - 13, f.y - 8, 26, 16, P.red, 2);
              A.B(c, f.x - 8, f.y - 4, 16, 8, P.cream, 0);
            }
            if (k === 'baterya')
              [0, 13].forEach(d => {
                A.B(c, f.x + d - 8, f.y - 12, 10, 24, P.gold, 2, 1);
                A.B(c, f.x + d - 8, f.y - 12, 10, 8, P.ink, 0, 1);
              });
            if (k === 'radyo') {
              A.B(c, f.x - 24, f.y - 18, 48, 32, P.teal, 3);
              A.C(c, f.x - 9, f.y - 2, 9, P.cream, 0);
              A.L(c, `M${f.x + 14} ${f.y - 18} L${f.x + 26} ${f.y - 42}`, P.cream, 2);
            }
          });
        else if (!R.busy && !H.free) {
          spots().forEach(s => mark(c, s));
          if (R.keys && !H.keyed && H.task && S.night < 3) keycaps(c);
          folk().forEach(p => mark(c, { id: p.w, w: p.w, l: p.l, x: p.x, y: tall(p) }));
          const s = H.kb && !H.walk && near();
          if (s) {
            c.strokeStyle = '#ffe3a0cc';
            c.lineWidth = 2.6;
            c.beginPath();
            c.arc(px(s), (s.w ? tall(s) : s.y) - 6, 24, 0, 7);
            c.stroke();
          }
        }
      });
      if (H.dark) {
        const r = 270 - (Math.sin(R.t * 23) > 0.97 ? 46 : 0),
          x = Math.round(flash.x),
          y = Math.round(flash.y);
        if (!H.hole) {
          const h = (H.hole = R.keep(document.createElement('canvas')));
          h.width = h.height = 128;
          const g = h.getContext('2d'),
            q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
          q.addColorStop(0, 'rgba(8,10,24,0)');
          q.addColorStop(0.45, 'rgba(8,10,24,.12)');
          q.addColorStop(0.72, 'rgba(8,10,24,.86)');
          q.addColorStop(1, 'rgba(8,10,24,.955)');
          g.fillStyle = q;
          g.fillRect(0, 0, 128, 128);
        }
        c.fillStyle = 'rgba(8,10,24,.955)';
        c.fillRect(0, 0, R.W, Math.max(0, y - r + 0.6));
        c.fillRect(0, y + r - 0.6, R.W, 720);
        c.fillRect(0, y - r, Math.max(0, x - r + 0.6), r * 2);
        c.fillRect(x + r - 0.6, y - r, R.W, r * 2);
        c.drawImage(H.hole, x - r, y - r, r * 2, r * 2);
        A.glow(c, x, y, 190, '#ffe9b0', 0.16);
      }
      // the task is somewhere past the edge of the screen: its star waits on that side
      if (H.way && !R.busy && !H.pop) {
        const a = R.clamp(H.lost - 0.4, 0, 1),
          b = R.ease.out(0.5 + 0.5 * Math.sin(R.t * 3));
        A.edge(c, H.way, 300, a, b);
      }
      if (!H.dark && home()) A.dust(c, H.cx);
      A.vignette(c, 0.45);
      if (H.over) H.over(c);
      G.drawBits(c);
      R.floats(c);
    },
    down(x, y) {
      if (H.hook) return H.hook('down', x, y);
      if (R.busy || H.free || H.hush) return;
      H.kb = 0;
      if (H.dark) {
        flash.x = x;
        flash.y = y;
        flash.on = 1;
        const wx = H.cx + (x - R.W / 2),
          wy = H.cy + (y - 360);
        const f = D.FIND.find(f => !H.got[f.id] && Math.hypot(f.x - wx, f.y - wy) < 58);
        if (f) H.found(f);
        return;
      }
      H.drag = { x, t: 0 };
      const wx = H.cx + (x - R.W / 2) / H.z,
        wy = H.cy + (y - 360) / H.z;
      let best = null,
        b = 72;
      spots()
        .concat(scraps())
        .concat(folk().map(p => ({ w: p.w, x: p.x, y: 400, id: p.w, p })))
        .forEach(s => {
          const d = Math.hypot(px(s) - wx, (s.y - 6 - wy) * (s.w ? 0.4 : 0.8)) - (isTask(s) ? 26 : 0);
          if (d < b) {
            b = d;
            best = s;
          }
        });
      R.A.sfx('tap');
      // a tap past the end of the street means: go there
      if (!best)
        best =
          spots().find(e => (e.dir < 0 && wx < here().l + 30) || (e.dir > 0 && wx > here().r - 30)) || null;
      if (best) {
        H.goal = best.w ? Object.assign(best.p, { id: best.id }) : best;
        H.tx = walkTo(px(best) + (px(best) > H.ax ? -1 : 1) * (best.w ? 112 : 46));
        if (Math.abs(px(best) - H.ax) < 70) H.tx = H.ax;
      } else {
        H.goal = null;
        H.tx = walkTo(wx);
      }
    },
    move(x, y) {
      if (H.hook) return H.hook('move', x, y);
      if (H.drag) H.drag.x = x;
      if (H.dark) {
        flash.x = x;
        flash.y = y;
        flash.on = 1;
      }
    },
    up(x, y) {
      if (H.hook) return H.hook('up', x, y);
      if (H.drag && H.drag.t > 0.28) H.tx = H.ax + (H.walk ? H.face * 16 : 0);
      H.drag = null;
      flash.on = 0;
    },
    key(k, f) {
      if (H.hook) return H.hook('key', k);
      if (R.busy || H.free || H.hush) return;
      if (k === 'm' && f && !H.dark && !$('#tabs').hidden) {
        H.map();
        return true;
      }
      if (R.dir(k)) {
        H.kb = H.keyed = 1;
        H.held = R.dir(k);
        return true;
      }
      if (H.dark) {
        const d = { ArrowUp: [0, -34], w: [0, -34], ArrowDown: [0, 34], s: [0, 34] }[k];
        if (d) {
          flash.x = R.clamp(flash.x + d[0], 0, R.W);
          flash.y = R.clamp(flash.y + d[1], 60, 700);
          flash.on = 1;
          clearTimeout(flash.t);
          flash.t = setTimeout(() => {
            flash.on = 0;
          }, 260);
          return true;
        }
        if (LOOK.includes(k)) {
          H.down(flash.x, flash.y);
          flash.on = 0;
          return true;
        }
        return;
      }
      if (LOOK.includes(k) && f) {
        const s = near();
        H.kb = 1;
        if (s) {
          uses[s.id + S.night] = (uses[s.id + S.night] || 0) + 1;
          H.goal = s;
          H.tx = H.ax;
        }
        return true;
      }
    },
    keyup(k) {
      if (!H.held || (k !== '*' && R.dir(k) !== H.held)) return;
      // one short press is still a step
      if (!H.dark) H.tx = walkTo(H.ax + H.held * (H.heldT < 0.12 ? 60 : 20));
      H.held = flash.on = 0;
    },
  });

  // ---- the flow of one night ----
  let run = 0;
  const PRE = [0, 0, 1, 2, 3, 4, 4, 6, 8, 9],
    SHIRT = [
      0,
      '#3f6fb5',
      '#3f6fb5',
      '#2f8f88',
      '#d9641c',
      '#6b5fb0',
      '#2c8a50',
      '#c9405f',
      '#3f6fb5',
      '#7a86a8',
    ];
  const crowd = (n, done) =>
    (
      ({
        4: [
          ['Jepoy', 1085],
          ['Tonyang', 1005],
          ['Bok', 850],
        ],
        6: done
          ? [
              ['Buchoy', 1080],
              ['Nene', 860],
            ]
          : [
              ['Buchoy', 500],
              ['Nene', 560],
            ],
        7: done
          ? [
              ['Jepoy', 1395],
              ['Tonyang', 1475],
              ['Bok', 1650],
              ['Aling Nena', 1330],
            ]
          : [],
        9: [
          ['Jepoy', 1098],
          ['Tonyang', 1168],
          ['Bok', 830],
          ['Aling Nena', 748],
          ['Buchoy', 900],
          ['Nene', 1056],
        ],
      })[n] || []
    ).map(([w, x], i) => ({ w, x, y: 590 + (i % 3) * 5 }));
  H.dress = n => {
    A.WHO.Andoy.shirt = SHIRT[n] || SHIRT[1];
    A.WHO.Andoy.hood = n === 9;
  };
  H.quit = () => {
    run++;
    R.busy = H.hush = 0;
    H.dark = 0;
    H.place = 'bahay';
    if (H.playing) H.playing.end();
    H.pop = H.ball = H.drag = null;
    H.sit = H.lost = H.way = 0;
    H.free = H.hook = H.over = H.em = null;
    H.task = '';
    H.goal = null;
    H.phone = 0;
    H.held = H.unlit = H.roam = H.doorT = H.car = 0;
    H.arm = H.tilt = 0;
    H.nozoom = 0;
    R.speaking = null;
    R.typing = false;
    R.skipOff();
    R.A.ambient(0);
    for (const i of ['dlg', 'tabs', 'sleep', 'how', 'card', 'pal', 'act', 'cap', 'skip', 'res'])
      $('#' + i).hidden = true;
    R.goal('');
    R.hud(false);
  };
  const MAP_ICON =
    '<svg class="i" viewBox="0 0 24 24"><path d="M3.500 6.500l5.500-2.500 6 2.500 5.500-2.500v13.500L15 20l-6-2.500L3.500 20zM9 4v13.500M15 6.500V20"/></svg>';
  const tabs = on => {
    const t = $('#tabs');
    t.hidden = !on;
    if (!on) return;
    const map = R.btn('', () => H.map(), 'map');
    map.innerHTML = MAP_ICON;
    map.setAttribute('aria-label', R.L('map.title'));
    // a dot on it when a place has opened since the last look
    map.classList.toggle('n', D.PLACES_NEW(S.night) && S.seen.map !== S.night);
    t.replaceChildren(...(H.dark ? [] : [map]));
  };
  // the paper map: every place he could go. A closed one says which night it opens
  H.map = () => {
    if (R.busy || H.hush || H.dark) return;
    S.seen.map = S.night;
    R.save();
    tabs(true);
    R.A.sfx('paper');
    const cell = {
        perya: [1, 2],
        shed: [2, 2],
        court: [2, 1],
        kalye: [3, 2],
        roof: [3, 1],
        bahay: [4, 2],
        tindahan: [4, 3],
      },
      g = R.el('div', { id: 'map' });
    g.innerHTML =
      '<svg viewBox="0 0 4 3" preserveAspectRatio="none" aria-hidden="true"><path d="M.5 1.5H3.500V2.500M2.500 1.500V.5M2.500 1.500L1.500 .5"/></svg>';
    for (const id in cell) {
      const open = T.open(id),
        me = id === H.place,
        b = R.btn('', () => {
          R.close();
          H.go(id);
        });
      b.style.gridArea = `${cell[id][1]} / ${cell[id][0]}`;
      b.disabled = !open || me;
      b.className = me ? 'me' : open ? '' : 'shut';
      const pic = R.pic(240, 180, c => {
        c.scale(2, 2);
        if (open) A.MAP[id](c);
        else {
          c.fillStyle = '#d9c49a';
          c.fillRect(0, 0, 120, 90);
          A.X(c, '?', 60, 47, 44, '#a08a62', { f: 's' });
        }
        if (me) {
          A.C(c, 60, 45, 26, P.cream, 3);
          c.save();
          c.beginPath();
          c.arc(60, 45, 24, 0, 7);
          c.clip();
          A.person(c, 57, 156, 'Andoy', { s: 0.58, mood: 0.8, noshade: 1 });
          c.restore();
        }
      });
      b.append(
        pic,
        R.el('b', { textContent: R.L('place.' + id) }),
        R.el('small', {
          textContent: R.L(me ? 'map.here' : open ? 'map.go' : 'place.opens', { n: T.at(id).from }),
        }),
      );
      g.append(b);
    }
    // and the four rooms of the house, when he is in it
    const rooms = home()
      ? R.el(
          'div',
          { id: 'rooms' },
          ...['room.outside', 'room.living', 'room.kitchen', 'room.bedroom'].map((s, i) =>
            R.btn(
              s,
              () => {
                R.close();
                H.goal = null;
                H.run = 1;
                H.tx = [330, 900, 1530, 2090][i];
              },
              i === H.rm ? 'on' : '',
            ),
          ),
        )
      : '';
    R.open('map.title', R.el('p', { textContent: R.L('map.intro') }), g, rooms);
  };
  H.tabs = tabs;
  // tear yesterday off the calendar
  const card = async n => {
    const e = $('#card'),
      day = k =>
        R.el('div', {}, R.el('b', { textContent: R.L('ui.december') }), R.el('i', { textContent: 15 + k }));
    const cal = R.el('div', { id: 'cal' }, day(n));
    if (n > 1) {
      const o = day(n - 1);
      o.className = 'old';
      cal.append(o);
      setTimeout(() => R.A.sfx('paper'), 620 / R.speed);
    }
    e.replaceChildren(
      R.el(
        'div',
        {},
        cal,
        R.el('h2', { textContent: R.L(D.NIGHTS[n].t) }),
        R.el('p', { textContent: R.L('ui.night-of', { n }) }),
      ),
    );
    e.hidden = false;
  };
  const play = (n, name) =>
    new Promise(res =>
      R.cut(() => {
        R.goal('');
        if (/untangle|puto|balot|sangkap/.test(name)) R.A.play('task', name, 0.4);
        R.go(G[name](r => setTimeout(() => res(r.score), 420 / R.speed)));
      }),
    );
  H.playGame = play;
  // the end of a night: everyone goes home, the lights go out, and one small thing happens
  const dusk = async (n, ok) => {
    H.goal = null;
    tabs(false);
    // out in the town: he walks home first
    if (!home()) {
      await H.go('bahay', 520);
      if (!ok()) return;
      await R.wait(300);
    }
    H.hush = 1;
    H.npc = folk();
    H.sit = 0;
    R.goal('');
    R.A.play('tease', n, 1.2);
    H.npc.forEach((p, i) => {
      p.go = 600 - i * 26;
      p.out = 1;
    });
    H.run = 0;
    H.tx = H.ax < 1500 ? H.ax + 700 : 2100;
    H.free = { x: 700, y: 400, z: 1.24, k: 2.4 };
    await R.wait(H.npc.length ? 2300 : 1100);
    if (!ok()) return;
    R.A.sfx('latch');
    H.unlit = 1;
    H.warmTo = 0;
    await R.wait(1000);
    if (!ok()) return;
    R.A.sfx(D.LAST[n - 1]);
    if (n === 1) H.car = 1;
    if (n === 7) H.doorT = R.t + 1.2;
    if (n === 8) H.hop = 0;
    await R.wait(500);
    if (!ok()) return;
    await R.say([['', 'last.' + n]]);
  };
  // where he stands when a night begins. On night 1 the box of lights must not be behind him
  const from = n => (n === 8 ? 1900 : n === 1 ? 780 : 900);
  H.night = async n => {
    const k = ++run,
      ok = () => k === run,
      N = D.NIGHTS[n];
    S.night = n;
    for (let i = n; i < 10; i++) {
      delete S.played[i];
      delete S.clues[i];
      delete S.ask[i];
    }
    S.star = 0;
    R.save();
    await R.cut(() => {
      $('#title').hidden = true;
      tabs(false);
      $('#sleep').hidden = true;
      R.goal('');
      R.hud(false);
      if (H.playing) H.playing.end();
      H.dark = H.gray = 0;
      H.free = H.hook = H.over = H.em = null;
      H.fixcat = 0;
      H.catF = -1;
      H.task = '';
      H.goal = null;
      H.tear = 0;
      H.cheer = 0;
      H.idle = 0;
      H.phone = 0;
      H.nozoom = 0;
      H.held = H.unlit = H.roam = H.doorT = H.car = H.door = H.ch = 0;
      H.told = {};
      H.dress(n);
      $('#meter').className = '';
      $('#mL').textContent = 'Move-On';
      Object.assign(H, {
        ax: from(n),
        tx: from(n),
        cx: from(n),
        cy: 360,
        z: 1,
        cat: 760,
        ct: 760,
        mood: -0.55 + n * 0.15,
        warmTo: 0.16 + n * 0.085,
        warm: 0.1 + n * 0.08,
        place: 'bahay',
        pop: null,
        ball: null,
        sit: 0,
        npc: crowd(n, false).concat(T.folk(n)),
        rm: -1,
      });
      card(n);
      R.scene = null;
      R.A.home(PRE[n]);
      R.meter((n - 1) * 11);
    });
    if (!ok()) return;
    await R.wait(n > 1 ? 2300 : 2000);
    if (!ok()) return;
    await R.cut(() => {
      $('#card').hidden = true;
      R.go(H);
      R.hud(true);
      H.hush = 1; // nothing can be tapped until the story has started
    });
    if (!ok()) return;
    if (N.dark) {
      await R.wait(600);
      if (!ok()) return;
      R.A.sfx('off');
      R.caption('caption.power');
      R.shake(0.5);
      R.A.stop(0.3);
      H.dark = 1;
      H.dx = 900;
      H.got = {};
      flash.x = R.W / 2;
      flash.y = 380;
      R.A.ambient(1);
      R.A.play('dark', 0, 2.6);
      await R.wait(900);
      if (!ok()) return;
    }
    if (n === 6) {
      H.emote('Buchoy', '!');
    }
    if (n === 4 || n === 9) H.emote('Jepoy', n === 9 ? 'heart' : 'note');
    await R.wait(420);
    if (!ok()) return;
    H.hush = 0;
    await R.say(N.intro);
    if (!ok()) return;
    R.goal(N.goal);
    tabs(true);
    let score = 100;
    if (N.dark) {
      const t0 = R.t;
      await new Promise(res => {
        const up = () => R.goal('n5.find', { n: Object.keys(H.got).length });
        up();
        let f = 0;
        H.found = async it => {
          if (!it || H.got[it.id] || R.busy) return;
          H.got[it.id] = 1;
          f++;
          R.A.heat(f / 4);
          R.A.sfx('good');
          R.shake(0.12);
          G.burst(flash.x, flash.y, 12, ['#ffe9a8', '#fff', '#ffc23d']);
          up();
          await R.say([['', it.t]]);
          if (f === 4) res();
        };
        const b = $('#skip');
        setTimeout(() => {
          if (ok() && H.dark) {
            b.textContent = R.L('ui.hint');
            b.hidden = false;
            b.style.bottom = 'calc(74px + var(--sb))';
            b.onclick = () => {
              H.hinted = 1;
              const it = D.FIND.find(q => !H.got[q.id]);
              if (it) {
                H.dx = it.x;
                H.run = 1;
                flash.x = R.W / 2;
                flash.y = it.y - 12;
              }
            };
          }
        }, 15000 / R.speed);
      });
      $('#skip').hidden = true;
      $('#skip').style.bottom = '';
      if (!ok()) return;
      score = Math.round(R.clamp(112 - (R.t - t0) * (S.easy ? 0.2 : 0.55), 60, 100)) - (H.hinted ? 12 : 0);
      H.hinted = 0;
      H.dark = 0;
      R.A.ambient(0);
      R.A.sfx('win');
      R.shake(0.2);
    } else {
      await new Promise(res => {
        H.task = N.task;
        H.onTask = res;
      });
      if (!ok()) return;
      tabs(false);
      if (N.pre) await R.say(N.pre);
      if (!ok()) return;
      R.goal('');
      if (N.game === 'star') {
        delete S.played[9];
        return R.ending(ok);
      }
      const I = G.INFO[N.game];
      if (N.game !== 'videoke') R.A.home(n);
      if (I) await R.how(I[0], I[1], '', I[2]);
      if (!ok()) return;
      if (N.game === 'videoke') {
        R.A.stop(0.8);
      }
      score = await play(n, N.game);
      if (!ok()) return;
      R.skipOff();
    }
    S.played[n] = score;
    S.best[N.game] = Math.max(S.best[N.game] || 0, score);
    R.save();
    const land = () => {
      R.hud(true);
      R.go(H);
      H.npc = crowd(n, true).concat(T.folk(n));
      H.mood = Math.min(1, -0.35 + n * 0.16);
      H.warmTo = 0.24 + n * 0.085;
      H.idle = 0;
      if (n === 7) {
        H.ax = H.tx = 1560;
        H.cx = 1560;
      }
      R.meter((n - 1) * 11);
    };
    if (N.dark) land();
    else await R.cut(land);
    if (!ok()) return;
    R.A.home(n);
    await R.wait(350);
    if (!ok()) return;
    await R.result(n, score);
    if (!ok()) return;
    R.meter(n * 11);
    R.A.sfx('good');
    G.burst(R.W / 2, 250, 26);
    H.q = 1;
    R.tw(H, { q: 0 }, 0.8, 'spring');
    H.emote('Andoy', n === 8 ? 'dots' : n === 3 ? 'heart' : 'note');
    await R.wait(900);
    if (!ok()) return;
    await R.say(N.post);
    if (!ok()) return;
    const Q = D.ASK[n];
    if (Q) {
      const a = await R.ask(Q[0], Q[1], Q[2]);
      if (!ok()) return;
      S.ask[n] = a;
      R.save();
      if (a === 0) H.emote('Andoy', 'sweat');
      await R.say([Q[3][a]]);
      if (!ok()) return;
    }
    tabs(true);
    look();
    H.roam = 1;
    H.next = 12;
    R.A.play('roam', n, 0.8);
    R.A.mix(mix(), 0.05);
    const b = $('#sleep');
    b.hidden = false;
    await new Promise(res => {
      b.onclick = () => {
        if (R.busy) return;
        R.A.sfx('tap');
        res();
      };
    });
    if (!ok()) return;
    b.hidden = true;
    H.roam = 0;
    await dusk(n, ok);
    if (!ok()) return;
    H.night(n + 1);
  };
  // the notebook keeps what the player noticed, in their own words and nobody else's
  R.book = () => {
    const b = $('#bBook');
    b.classList.remove('n');
    const days = Array.from({ length: S.done ? 9 : S.night }, (_, i) => i + 1),
      missed = days.filter(n => !S.clues[n] && (n < S.night || S.played[n] || S.done));
    R.open(
      'book.title',
      ...(R.goalNow() ? [R.el('p', { className: 'now', textContent: R.goalNow() })] : []),
      R.el('p', {
        textContent: R.L('book.intro'),
        style: 'margin-bottom:8px',
      }),
      ...(bits()
        ? [
            R.el(
              'div',
              { className: 'photo' },
              R.pic(660, 420, c => {
                c.scale(2, 2);
                c.translate(5, 5);
                A.photo(c, i => S.bits[i]);
              }),
              R.el(
                'p',
                {},
                R.el('b', { textContent: R.L('book.photo') }),
                ' ',
                R.L('book.photo-sub', { n: bits() }),
              ),
            ),
          ]
        : []),
      ...days
        .filter(n => S.clues[n])
        .map(n => R.el('div', { className: 'nb' }, R.el('b', { textContent: 15 + n }), R.L(D.CLUES[n].t))),
      // the nights that went unnoticed share one line instead of repeating it
      ...(missed.length
        ? [
            R.el(
              'div',
              { className: 'nb q' },
              R.el('b', { textContent: '?' }),
              R.L('book.missed', { days: missed.map(n => 15 + n).join(', ') }),
            ),
          ]
        : []),
      ...(D.WORDS.some(w => S.words[w])
        ? [
            R.el('h3', { textContent: R.L('book.words') }),
            ...D.WORDS.filter(w => S.words[w]).map(w =>
              R.el(
                'div',
                { className: 'wl' },
                wordPic(w),
                R.el('p', {}, R.el('b', { textContent: R.L('word.' + w) }), ' ', R.L(`word.${w}.text`)),
              ),
            ),
          ]
        : []),
    );
  };
  // a word card: what a Filipino word means, in a line or two. Opened by tapping the word; kept in the notebook.
  const wordPic = id =>
    Object.assign(
      R.pic(360, 260, c => {
        c.scale(2, 2);
        A.WORD[id](c);
      }),
      { className: 'wp' },
    );
  R.word = id => {
    if (!S.words[id]) $('#bBook').classList.add('n');
    S.words[id] = 1;
    R.save();
    R.A.sfx('paper');
    document.activeElement.blur();
    R.open(
      'word.' + id,
      wordPic(id),
      R.el('p', { className: 'wt', textContent: R.L(`word.${id}.text`) }),
      R.el('small', { textContent: R.L('word.saved') }),
    );
  };
  H.crowd = crowd;
  H.has = has;
})();
