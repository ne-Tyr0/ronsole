// The house: one long paper diorama you can walk through, plus the flow of each night.
(() => {
  const R = window.RF,
    A = R.art,
    P = A.P,
    S = R.S,
    D = R.story,
    G = R.games,
    $ = R.$,
    H = (R.house = { ax: 900, tx: 900, cx: 900, z: 1, cy: 360, npc: [], cat: 760, ct: 760, mood: -0.2 });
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

  // ---- draw the world for any camera; o overrides state (used by the title and the memories) ----
  H.world = (c, cx, w, o = {}) => {
    const l = cx - w / 2 - 20,
      r = cx + w / 2 + 20,
      see = (a, b) => b > l && a < r,
      X = A.X0,
      n = o.all || S.night,
      on = !((H.dark || H.unlit) && !o.all) && !o.off,
      warm = o.warm === undefined ? H.warm : o.warm;
    for (let i = 0; i < 4; i++) if (see(X[i], X[i + 1])) A.room(c, i);
    if (l < 0) {
      c.fillStyle = '#13244f';
      c.fillRect(l - 40, -60, -l + 42, 860);
    }
    if (r > 2400) {
      c.fillStyle = '#8f80bd';
      c.fillRect(2398, -60, r - 2360, 860);
    }
    if (see(0, 320)) {
      const m = R.clamp(0.12 + n * 0.095, 0, 1),
        mx = 70 + n * 9,
        my = 142 - n * 5;
      c.save();
      c.beginPath();
      c.arc(mx, my, 31, 0, 7);
      c.clip();
      c.fillStyle = '#fff1c4';
      c.fillRect(mx - 40, my - 40, 80, 80);
      c.fillStyle = '#ecd99c';
      [
        [-9, -7, 5],
        [9, 9, 7],
        [11, -11, 3.5],
      ].forEach(([a, b, q]) => {
        c.beginPath();
        c.arc(mx + a, my + b, q, 0, 7);
        c.fill();
      });
      if (m < 1) {
        c.fillStyle = '#1c3164';
        c.beginPath();
        c.arc(mx - 64 * m, my - 3, 33, 0, 7);
        c.fill();
      }
      c.restore();
      // the street wakes up along with him
      [
        [54, 426],
        [96, 426],
        [164, 456],
        [186, 456],
        [250, 420],
        [286, 420],
      ].forEach(([a, b], i) => {
        if (i < Math.ceil(n * 0.7)) A.B(c, a, b, 18, 22, '#ffd98a', 0);
      });
    }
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
    if (see(560, 690)) {
      const d = o.all ? o.door || 0 : H.door || 0;
      A.door(c, 628, 546, d * d * (3 - 2 * d));
    }
    // headlights of something going by, sliding over the wall
    if (H.car > 0 && !o.all && see(600, 1240)) {
      const u = 1 - H.car,
        x = 640 + u * 620;
      c.save();
      c.globalAlpha = 0.34 * Math.sin(Math.PI * u);
      A.Q(
        c,
        A.poly([
          [x - 60, 40],
          [x + 70, 60],
          [x + 120, 400],
          [x - 90, 400],
        ]),
        '#ffe9b0',
        0,
      );
      c.restore();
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
      c.fillStyle = on ? (Math.sin(R.t * 3) > 0 ? '#5aa7b8' : '#4f97b0') : '#15131a';
      c.fillRect(1142, 348, 86, 66);
      if (n >= 4) {
        if (on) {
          c.fillStyle = '#ffffffaa';
          c.fillRect(1154, 368, 62, 6);
          c.fillStyle = P.gold;
          c.fillRect(1162, 382, 46, 6);
        }
        A.B(c, 1098, 536, 42, 9, P.teal, 2);
        A.B(c, 1098, 529, 42, 7, P.cream, 1);
      }
      if (on && H.ch && !o.all) A.tv(c, 1142, 348, H.ch);
      if (has(5, o)) A.candle(c, 1218, 427, 0.5);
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
    // evening tint: cold when he's low, warm as the house fills up
    const k = Math.round(R.clamp(warm, 0, 1) * 24) / 24,
      mix = (a, b) => Math.round(a + (b - a) * k),
      tv = [mix(104, 255), mix(118, 238), mix(186, 214)];
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = `rgb(${tv})`;
    c.fillRect(l, -60, r - l, 860);
    c.restore();
    if (H.gray && !o.all) {
      c.save();
      c.globalCompositeOperation = 'saturation';
      c.globalAlpha = H.gray;
      c.fillStyle = '#808080';
      c.fillRect(l, -60, r - l, 860);
      c.restore();
    }
    if (on && see(1380, 1660)) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const q = Math.sin(R.t * 0.9) * 8,
        g = c.createLinearGradient(0, 130, 0, 590);
      g.addColorStop(0, 'rgba(255,205,120,.3)');
      g.addColorStop(1, 'rgba(255,205,120,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(1476 - q * 0.4, 130);
      c.lineTo(1556 - q * 0.4, 130);
      c.lineTo(1690 - q, 590);
      c.lineTo(1342 - q, 590);
      c.fill();
      c.restore();
      A.glow(c, 1516, 128, 90, '#ffd98a', 0.6);
    }
    if (see(0, 300)) A.glow(c, 70 + n * 9, 142 - n * 5, 90 + n * 6, '#fff1c4', 0.22 + n * 0.02);
    // things that make their own light go on top of the tint
    if (see(380, 540)) {
      A.B(c, 452, 238, 20, 8, P.ink, 2);
      A.Q(c, 'M450 246 L474 246 L470 272 L454 272 Z', on ? '#ffe9a8' : '#6b6578', 2);
      if (on) {
        A.glow(c, 462, 262, 150, '#ffc661', 0.75);
        A.glow(c, 462, 420, 210, '#ffb84a', 0.28);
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
    if (on && see(1100, 1260)) A.glow(c, 1185, 380, 110, '#6fd0ff', 0.35);
    if (see(2100, 2240)) A.glow(c, 2166, 428, 46, '#8fd0ff', 0.35 + 0.25 * Math.sin(R.t * 2));
    if (on && see(2150, 2250)) A.glow(c, 2201, 392, 120, '#ffc661', 0.45);
    A.setTint({
      id: k + (H.gray && !o.all ? 'g' + ((H.gray * 8) | 0) : ''),
      v: tv,
      g: o.all ? 0 : H.gray || 0,
    });
    if (o.mid) o.mid(c);
    if (!o.noCast) {
      const cast = H.npc.map(p => ({ ...p, k: 0 }));
      cast.push({ w: 'Andoy', x: H.ax, y: 596, me: 1 });
      cast.sort((a, b) => a.y - b.y);
      cast.forEach(p => {
        if (!see(p.x - 60, p.x + 60)) return;
        if (p.me)
          A.person(c, H.ax, 596, 'Andoy', {
            walk: H.walk,
            face: H.face,
            mood: H.mood,
            tear: H.tear,
            tilt: H.tilt || 0,
            talk: R.typing && R.speaking === 'Andoy',
            cheer: H.cheer,
            arm: H.arm || 0,
            q: H.q || 0,
            look: H.look || 0,
            hold: H.phone
              ? g => {
                  A.B(g, -8, 50, 15, 23, P.ink, 1, 1);
                  g.fillStyle = '#bfe6ff';
                  g.fillRect(-6, 53, 11, 16);
                }
              : null,
          });
        else
          A.person(c, p.x, p.y, p.w, {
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
      if (H.em && see(H.em.x - 80, H.em.x + 80)) A.emote(c, H.em.x, H.em.y, H.em.k, H.em.t);
      if (H.phone) A.glow(c, H.ax + H.face * 58, 470, 74, '#8fd0ff', 0.5);
      if (see(H.cat - 60, H.cat + 60))
        A.cat(c, H.cat, 604 - (H.hop || 0), {
          walk: Math.abs(H.cat - H.ct) > 4,
          sit: Math.abs(H.cat - H.ct) <= 4,
          face: Math.abs(H.cat - H.ct) > 4 ? Math.sign(H.ct - H.cat) : H.catF || -1,
        });
    }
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
    return D.SPOTS.concat(EXTRA).filter(
      s => (!s.need || n >= s.need) && (!s.only || (s.only === n && !done)) && (!s.after || has(s.need)),
    );
  };
  const bits = () => Object.keys(S.bits).length,
    whole = () =>
      H.pic ||
      (H.pic = R.pic(320, 200, c => {
        A.photo(c, () => 1);
      }));
  // pieces of the photo that are out there tonight
  const scraps = () => (H.dark ? [] : D.BITS.filter((b, i) => i < S.night && !S.bits[i]));
  // a line that hasn't been read yet and fits tonight
  const fresh = l => (l || []).find(q => !S.heard[q[1]] && S.night >= q[0] && S.night <= q[2]);
  const px = s => (s.cat ? H.cat : s.x),
    isTask = s => H.task === s.id,
    isClue = s => {
      const k = D.CLUES[S.night];
      return has(S.night) && k.at === s.id && !S.clues[S.night];
    };
  const mark = (c, s) => {
    const x = px(s),
      y = s.y - 6;
    if (isTask(s)) {
      const b = Math.sin(R.t * 5) * 6;
      A.glow(c, x, y - 30, 66, '#ffd24a', 0.6);
      A.star(c, x, y - 34 + b, 0.82, Math.sin(R.t * 2) * 0.15, 0);
      return;
    }
    if (isClue(s)) {
      A.star(c, x, y, 0.36 + Math.sin(R.t * 4) * 0.06, R.t * 0.6, 0);
      return;
    }
    // a dot means there is something new to read here; no dot, nothing new
    if (!fresh(s.w ? CHAT[s.w] : s.l)) return;
    c.globalAlpha = 0.75 + 0.25 * Math.sin(R.t * 3 + x);
    A.C(c, x, y, 6.5, P.cream, 2);
    c.globalAlpha = 1;
  };
  // things do something when they are touched, even after they have run out of lines
  const puff = (s, cols, n = 8) => {
    const x = R.W / 2 + (px(s) - H.cx) * H.z,
      y = 360 + (s.y - H.cy) * H.z;
    G.burst(x, y, n, cols);
  };
  const REACT = {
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
  const hear = async (who, l) => {
    const q = fresh(l);
    if (!q) return false;
    S.heard[q[1]] = 1;
    R.save();
    await R.say([[who, q[1]]]);
    return true;
  };
  const talkTo = async s => {
    if (isTask(s)) {
      const f = H.onTask;
      H.task = '';
      H.onTask = null;
      f && f();
      return;
    }
    if (s.w) {
      if (!(await hear(s.w, CHAT[s.w]))) H.emote(s.w, R.pick(['note', 'heart']));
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
          : 2 + (uses[s.id + S.night] || 0) + (s.r || fresh(s.w ? CHAT[s.w] : s.l) ? 0 : 5);
    return spots()
      .concat(scraps())
      .concat(H.npc.map(p => Object.assign(p, { id: p.w })))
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
  const scrapArt = c => {
    if (H.free && !H.unlit) return;
    scraps().forEach((b, i) => {
      if (Math.abs(b.x - H.cx) > R.W) return;
      A.scrap(c, b.x, b.y, b.r);
      const g = Math.max(0, Math.sin(R.t * 1.4 + i * 2)) ** 10;
      if (g > 0.03) A.glow(c, b.x, b.y, 44, '#fff4dd', 0.7 * g);
    });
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
      return H.dark || H.walk || H.fast || R.busy || H.npc.length || H.car > 0 || (H.door > 0 && H.door < 1)
        ? 0
        : 30;
    },
    emote(w, k) {
      const p = w === 'Andoy' ? { x: H.ax } : H.npc.find(q => q.w === w);
      if (p) {
        H.em = { x: p.x + 26, y: w === 'Buchoy' || w === 'Nene' ? 446 : 348, k, t: 0 };
        R.A.sfx('pop');
      }
    },
    update(dt) {
      // a held key walks for as long as it is down, and picks up speed after a moment
      if (H.held && (R.busy || H.free || H.hook || H.hush)) H.held = 0;
      H.heldT = H.held ? (H.heldT || 0) + dt : 0;
      if (H.held && H.dark) {
        flash.x = R.clamp(flash.x + H.held * 560 * dt, 0, R.W);
        flash.on = 1;
      } else if (H.held) {
        H.goal = null;
        H.run = 0;
        H.tx = R.clamp(H.ax + H.held * 60, 30, 2370);
      }
      const d = H.tx - H.ax,
        sp = H.run ? 980 : H.held ? 330 + R.clamp((H.heldT - 0.6) * 400, 0, 240) : 330;
      H.walk = Math.abs(d) > 5 ? 1 : 0;
      if (H.walk) {
        H.ax += Math.sign(d) * Math.min(Math.abs(d), sp * dt);
        H.face = d > 0 ? 1 : -1;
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
      // left alone, he checks his phone, then looks at the door
      const ph = H.idle > 7 && H.idle % 15 < 6;
      if (ph && !H.phone) H.emote('Andoy', 'dots');
      H.phone = ph;
      H.arm = R.lerp(H.arm || 0, ph ? -1.35 : 0, Math.min(1, dt * 7));
      H.tilt = R.lerp(H.tilt || 0, ph ? 0.13 : 0, Math.min(1, dt * 5));
      if (H.idle > 7 && H.idle % 15 > 8 && H.idle % 15 < 13) H.face = H.ax > 630 ? -1 : 1;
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
          (H.doorT > R.t || (H.walk && !H.run && thru(H.ax)) || H.npc.some(p => p.go && thru(p.x)));
      if (open && !H.door) R.A.sfx('latch');
      H.door = R.clamp((H.door || 0) + (open ? 3 : -2.2) * dt, 0, 1);
      if (H.car > 0) H.car = Math.max(0, H.car - dt / 2.4);
      // now and then something drives by while he looks around
      if (H.roam && !R.busy) {
        H.next = (H.next || 14) - dt;
        if (H.next < 0) {
          H.next = 24 + Math.random() * 26;
          H.car = 1;
          R.A.sfx('trike');
        }
        const g = scraps().find(b => Math.abs(b.x - H.ax) < 150 && !H.told[b.id]);
        if (g) {
          H.told[g.id] = 1;
          R.A.sfx('glint');
        }
      }
      const cd = H.ct - H.cat;
      if (Math.abs(cd) > 4) H.cat += Math.sign(cd) * 150 * dt;
      else if (!H.fixcat && Math.random() < dt * 0.12)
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
          who = sp && H.npc.find(p => p.w === R.speaking),
          nena = sp && !who && R.speaking === 'Aling Nena',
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
        const hw = R.W / 2 / H.z;
        want = R.clamp(want, hw, 2400 - hw);
        H.cx = R.lerp(H.cx, want, Math.min(1, dt * (H.run ? 9 : 3.4)));
        H.cy = R.lerp(H.cy, sp ? 402 : 360, Math.min(1, dt * 3));
        H.z = R.lerp(H.z, tz, Math.min(1, dt * 3));
      }
      H.warm = R.lerp(H.warm || 0, H.warmTo || 0, dt * 1.2);
      const i = A.X0.findIndex((x, j) => H.ax < A.X0[j + 1]);
      if (i !== H.rm) {
        H.rm = i;
        R.A.mix(MIX[i] || MIX[1]);
        [...$('#tabs').children].forEach((b, j) => b.classList.toggle('on', j === i));
      }
    },
    draw(c) {
      c.fillStyle = '#14263d';
      c.fillRect(0, 0, R.W, 720);
      H.cam(c, w => {
        H.world(c, H.cx, w, { mid: scrapArt });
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
          H.npc.forEach(p => mark(c, { id: p.w, x: p.x, y: tall(p) }));
          const s = H.kb && !H.walk && near();
          if (s) {
            c.strokeStyle = P.gold;
            c.lineWidth = 4;
            c.beginPath();
            c.arc(px(s), (s.w ? tall(s) : s.y) - 6 - (isTask(s) ? 34 : 0), 26, 0, 7);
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
      // the task is off screen: a pointer at the edge, which can be tapped
      H.edge = 0;
      if (H.task && !R.busy && !H.free && !H.dark) {
        const t = spots().find(isTask),
          sx = R.W / 2 + (px(t) - H.cx);
        if (sx < 24 || sx > R.W - 24) {
          const d = sx < 24 ? -1 : 1,
            ex = d < 0 ? 40 : R.W - 40,
            b = Math.sin(R.t * 5) * 5 * d;
          H.edge = ex;
          A.C(c, ex + b, 330, 30, P.gold, 5);
          A.Q(
            c,
            A.poly([
              [ex + b + d * 15, 330],
              [ex + b - d * 8, 314],
              [ex + b - d * 8, 346],
            ]),
            P.ink,
            0,
          );
        }
      }
      if (!H.dark) {
        A.dust(c, H.cx);
      }
      A.vignette(c, H.dark ? 0.5 : 0.85);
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
      if (H.edge && Math.hypot(x - H.edge, y - 330) < 48) {
        const t = spots().find(isTask);
        R.A.sfx('tap');
        H.goal = t;
        H.run = Math.abs(t.x - H.ax) > 700 ? 1 : 0;
        H.tx = t.x + (t.x > H.ax ? -46 : 46);
        return;
      }
      const wx = H.cx + (x - R.W / 2) / H.z,
        wy = H.cy + (y - 360) / H.z;
      let best = null,
        b = 72;
      spots()
        .concat(scraps())
        .concat(H.npc.map(p => ({ w: p.w, x: p.x, y: 400, id: p.w, p })))
        .forEach(s => {
          const d = Math.hypot(px(s) - wx, (s.y - 6 - wy) * (s.w ? 0.4 : 0.8)) - (isTask(s) ? 26 : 0);
          if (d < b) {
            b = d;
            best = s;
          }
        });
      R.A.sfx('tap');
      if (best) {
        H.goal = best.w ? Object.assign(best.p, { id: best.id }) : best;
        H.tx = R.clamp(px(best) + (px(best) > H.ax ? -46 : 46), 30, 2370);
        if (Math.abs(px(best) - H.ax) < 70) H.tx = H.ax;
      } else {
        H.goal = null;
        H.tx = R.clamp(wx, 30, 2370);
      }
    },
    move(x, y) {
      if (H.hook) return H.hook('move', x, y);
      if (H.dark) {
        flash.x = x;
        flash.y = y;
        flash.on = 1;
      }
    },
    up(x, y) {
      if (H.hook) return H.hook('up', x, y);
      flash.on = 0;
    },
    key(k, f) {
      if (H.hook) return H.hook('key', k);
      if (R.busy || H.free || H.hush) return;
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
      if (!H.dark) H.tx = R.clamp(H.ax + H.held * (H.heldT < 0.12 ? 60 : 20), 30, 2370);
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
  const tabs = on => {
    const t = $('#tabs');
    t.hidden = !on;
    if (on)
      t.replaceChildren(
        ...['room.outside', 'room.living', 'room.kitchen', 'room.bedroom'].map((s, i) =>
          R.btn(
            s,
            () => {
              if (R.busy) return;
              H.goal = null;
              H.run = 1;
              H.tx = [330, 900, 1530, 2090][i];
              H.dx = H.tx;
            },
            i === H.rm ? 'on' : '',
          ),
        ),
      );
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
    H.hush = 1;
    H.goal = null;
    tabs(false);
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
        ax: n === 8 ? 1900 : 900,
        tx: n === 8 ? 1900 : 900,
        cx: n === 8 ? 1900 : 900,
        cy: 360,
        z: 1,
        cat: 760,
        ct: 760,
        mood: -0.55 + n * 0.15,
        warmTo: 0.16 + n * 0.085,
        warm: 0.1 + n * 0.08,
        npc: crowd(n, false),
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
      H.npc = crowd(n, true);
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
    R.A.mix(MIX[H.rm] || MIX[1], 0.05);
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
