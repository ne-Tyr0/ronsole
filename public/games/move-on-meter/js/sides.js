// Small things to do that nobody asks for: three errands, free throws at the court and the cans at the fair.
// They happen in the street itself, without a screen of their own. None of them is needed to finish a night.
(() => {
  const R = window.RF,
    A = R.art,
    P = A.P,
    S = R.S,
    D = R.story,
    H = R.house,
    G = R.games,
    T = R.town;

  // ---- errands: something left in one place that belongs in another. Each one ends with a light that stays on.
  // S.side[id] is 1 while he carries it and 2 when it is where it belongs ----
  D.SIDE = [
    { id: 'hatid', from: 3, take: ['tindahan', 434, 396], give: ['shed', 640, 470] },
    { id: 'ilaw', from: 4, take: ['tindahan', 612, 432], give: ['court', 500, 470] },
    { id: 'sabit', from: 5, take: ['roof', 1330, 566], give: ['kalye', 690, 340] },
  ];
  D.SIDE.forEach(q =>
    ['take', 'give'].forEach(k => {
      const [p, x, y] = q[k];
      q[k] = { id: q.id + k, side: q, kind: k, p, x, y };
    }),
  );
  const had = q => S.side[q.id] || 0;
  H.carry = () => D.SIDE.find(q => had(q) === 1);
  // what there is to tap here. He carries one thing at a time
  H.sides = () => {
    const c = H.carry();
    if (c) return c.give.p === H.place ? [c.give] : [];
    return D.SIDE.filter(q => q.take.p === H.place && S.night >= q.from && !had(q)).map(q => q.take);
  };
  H.errand = async s => {
    S.side[s.side.id] = s.kind === 'take' ? 1 : 2;
    R.save();
    if (s.kind === 'take') R.A.sfx('paper');
    else {
      R.A.sfx('found');
      G.burst(R.W / 2 + (s.x - H.cx) * H.z, 360 + (s.y - H.cy) * H.z, 12);
      H.emote('Andoy', 'note');
    }
    await R.say([['', `side.${s.side.id}.${s.kind}`]]);
  };
  // the three things, small enough for a hand
  const ITEM = {
    hatid: (c, x, y) => A.at(c, x, y, 0.42, () => A.puto(c, 0, 0, 1)),
    ilaw: (c, x, y, on) => {
      if (on) A.glow(c, x, y, 40, '#ffe2a0', 0.9);
      A.C(c, x, y - 4, 9, on ? '#fff3c4' : '#dfe6f2', 1);
      A.B(c, x - 5, y + 3, 10, 9, '#9aa5ad', 1, 1);
    },
    sabit: (c, x, y, on) => A.parol(c, x, y, 0.26, A.DEF, !!on, 0),
  };
  H.hand = () => {
    const q = H.carry();
    return q && !H.phone && !H.dark ? c => ITEM[q.id](c, 0, 62) : null;
  };
  // drawn with the place they are in
  A.sides = (c, id, see) => {
    D.SIDE.forEach(q => {
      const { take: a, give: b } = q,
        k = had(q);
      if (a.p === id && !k && S.night >= q.from && see(a.x - 40, a.x + 40)) ITEM[q.id](c, a.x, a.y);
      if (b.p === id && k === 2 && see(b.x - 260, b.x + 260)) {
        if (q.id === 'hatid') {
          ITEM.hatid(c, b.x + 16, b.y - 6);
          A.B(c, b.x - 40, b.y - 34, 20, 28, '#ffe2a0', 2, 2);
          A.B(c, b.x - 43, b.y - 38, 26, 6, P.wood, 1);
          A.glow(c, b.x - 30, b.y - 20, 110, '#ffc661', 0.7);
        }
        if (q.id === 'ilaw') {
          // over the stage
          A.L(c, 'M410 104 L410 196', '#2b3350', 3);
          ITEM.ilaw(c, 410, 204, 1);
          A.glow(c, 410, 330, 230, '#ffd98a', 0.4);
        }
        if (q.id === 'sabit') {
          ITEM.sabit(c, b.x, b.y, 1);
          A.glow(c, b.x, b.y, 80, '#ffb84a', 0.5);
        }
      }
    });
  };

  // ---- the two games. Both take the picture for a moment and give it back ----
  // step(dt) and draw(c) run every frame, press and lift are a finger, the mouse or the space bar
  const play = (view, goal, g) => {
    if (H.playing || H.hook) return;
    const old = R.goalWas(),
      sleep = R.$('#sleep'),
      slept = sleep.hidden;
    let t = R.t,
      down = 0;
    const hook = (e, x) => {
      if (e === 'down') ((down = 1), g.press());
      if (e === 'up' && down) ((down = 0), g.lift && g.lift());
      if (e === 'key') {
        if (x === 'Escape') end();
        else if (!'Enter e'.split(' ').includes(x) && x !== ' ') return;
        else if (g.lift && down) ((down = 0), g.lift());
        else ((down = 1), g.press());
        return true;
      }
    };
    const over = c => {
      const dt = Math.min(0.05, Math.max(0, R.t - t));
      t = R.t;
      g.step(dt);
      if (H.over === over) H.cam(c, () => g.draw(c));
    };
    const end = () => {
      if (H.hook !== hook) return;
      H.hook = H.over = H.free = H.playing = null;
      sleep.hidden = slept;
      R.goal(...(old || ['']));
    };
    sleep.hidden = true;
    H.goal = null;
    H.hook = hook;
    H.over = over;
    H.free = view;
    H.playing = { auto: () => (g.auto = 1), end };
    R.goal(goal);
    return end;
  };

  // free throws: hold to aim, let go to shoot. Five balls
  const RING = 1483;
  D.PLAY = {};
  D.PLAY.bola = () => {
    let left = 5,
      made = 0,
      v = 0,
      aim = 0,
      fly = null,
      wait = 0.5;
    const ease = S.easy ? 1.7 : 1,
      from = () => [H.ax + 26, 452],
      land = v => from()[0] + (v / 0.72) * (RING - from()[0]),
      at = (u, x) => {
        const [a, b] = from();
        return [a + (x - a) * u, b + (246 - b) * u - Math.sin(u * Math.PI) * 150];
      };
    H.tx = 1236;
    H.run = 1;
    const end = play({ x: 1366, y: 360, z: 1, k: 2.6 }, 'play.hold', {
      press() {
        if (!fly && wait <= 0 && !H.walk) ((aim = 1), (v = 0));
      },
      lift() {
        if (!aim) return;
        aim = 0;
        const x = land(v),
          hit = Math.abs(x - RING) < (S.easy ? 42 : 28);
        fly = { u: 0, x: hit ? RING : x, hit };
        H.arm = -2.6;
        R.A.sfx('whoosh');
      },
      step(dt) {
        wait -= dt;
        H.face = 1;
        if (aim) {
          aim += dt / ease;
          v = 1 - Math.abs(1 - (((aim - 1) / 0.95) % 2));
        }
        if (this.auto && !fly && wait <= 0 && !H.walk) {
          aim = 1;
          v = 0.72;
          this.lift();
        }
        if (fly) {
          fly.u += dt / 0.85;
          const u = Math.min(1, fly.u),
            [x, y] = at(u, fly.x);
          H.ball = { x, y, r: u * 9 };
          if (fly.u >= 1 && !fly.done) {
            fly.done = 1;
            if (fly.hit) {
              made++;
              S.hoops = (S.hoops || 0) + 1;
              R.save();
              R.A.sfx('good');
              H.net = 1;
              R.tw(H, { net: 0 }, 0.8, 'spring');
              G.burst(R.W / 2 + (RING - H.cx) * H.z, 270, 10);
            } else R.A.sfx('clack');
          }
          if (fly.u > 1) H.ball.y = 246 + ((fly.u - 1) / 0.55) ** 2 * 328;
          if (fly.u > 1.55) {
            R.A.sfx('thump');
            fly = null;
            wait = 0.3;
            if (!--left) {
              H.ball = null;
              end();
              R.pop(R.L('play.score', { n: made, m: 5 }));
              if (made > 2) H.emote('Andoy', 'note');
            }
          }
        } else if (H.playing) H.ball = { x: -999, y: 0, r: 0 }; // in his hands: drawn in front of him, below
      },
      draw(c) {
        if (!fly && !H.walk) A.ball(c, from()[0] + 4, from()[1] + 6 - Math.min(1, aim) * 8, 0);
        if (!aim) return;
        const x = land(v);
        for (let i = 1; i < 11; i++) {
          const [a, b] = at(i / 15, x);
          c.globalAlpha = 1 - i * 0.05;
          A.C(c, a, b, 5.5 - i * 0.2, '#ffd24a', 1);
        }
        c.globalAlpha = 1;
      },
    });
  };

  // the cans at the fair: the ball slides along the counter, a tap throws it. Three balls, six cans
  const CANS = [];
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 3 - r; i++)
      CANS.push({ r, i, x: 1381 + (i - (2 - r) / 2) * 36, y: 384 - r * 31, f: 0 });
  const can = (c, q) => {
    if (q.f >= 1) return;
    c.save();
    c.globalAlpha = 1 - q.f * q.f;
    c.translate(q.x + q.f * 26 * (q.i - 0.8), q.y + q.f * q.f * 150);
    c.rotate(q.f * 3 * (q.i - 0.8));
    A.B(c, -14, -15, 28, 30, (q.r + q.i) % 2 ? P.red : '#c9cfdb', 3, 1);
    A.B(c, -14, -4, 28, 8, P.cream, 0, 0);
    c.restore();
  };
  A.cans = c => (H.playing && H.cans ? H.cans : CANS).forEach(q => can(c, q));
  D.PLAY.laruan = () => {
    const cans = (H.cans = CANS.map(q => ({ ...q }))),
      up = () => cans.filter(q => !q.down);
    let left = 3,
      fly = null,
      t = 0,
      wait = 0.5;
    const x = () => 1381 + Math.sin(t * (S.easy ? 1.1 : 1.9)) * 92;
    let bx = 1381;
    H.tx = 1232; // out of the way
    H.run = 1;
    const hit = x => {
      const q = up()
        .filter(q => Math.abs(q.x - x) < 22)
        .sort((a, b) => a.r - b.r || Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (!q) return R.A.sfx('thump');
      q.down = 1;
      // what stood on it comes down too
      for (let r = 1; r < 3; r++)
        up().forEach(a => {
          if (a.r === r && cans.some(b => b.down && b.r === r - 1 && (b.i === a.i || b.i === a.i + 1)))
            a.down = 1;
        });
      R.A.sfx('clack');
      R.shake(0.12);
    };
    const end = play({ x: 1381, y: 372, z: Math.min(1.3, R.W / 300), k: 2.6 }, 'play.throw', {
      press() {
        if (fly || wait > 0) return;
        fly = { x: bx, u: 0 };
        R.A.sfx('whoosh');
      },
      step(dt) {
        wait -= dt;
        cans.forEach(q => q.down && (q.f = Math.min(1, q.f + dt * 1.9)));
        if (!fly) {
          t += dt;
          bx = x();
          const q = this.auto && wait <= 0 && up().find(q => !q.r);
          if (q) ((bx = q.x), this.press());
          return;
        }
        fly.u += dt / 0.26;
        if (fly.u >= 1 && !fly.done) {
          fly.done = 1;
          hit(fly.x);
          left--;
        }
        if (fly.u > 3.4) {
          fly = null;
          const n = 6 - up().length;
          if (n < 6 && left) return;
          end();
          H.cans = null;
          R.pop(R.L('play.score', { n, m: 6 }));
          if (n < 6) return;
          R.A.sfx('good');
          H.emote('Andoy', 'note');
          if (S.bear) return;
          S.bear = 1;
          R.save();
          R.wait(1100).then(() => R.scene === H && !R.busy && !H.hush && R.say([['', 'play.bear']]));
        }
      },
      draw(c) {
        if (fly && fly.u >= 1) return;
        const u = fly ? fly.u : 0;
        A.C(c, fly ? fly.x : bx, 452 - u * 66, 13 - u * 4, P.white, 2);
      },
    });
  };
})();
