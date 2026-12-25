// The ending: the star, the turn, the memories, the credits, the message at midnight.
(() => {
  const R = window.RF,
    A = R.art,
    P = A.P,
    S = R.S,
    D = R.story,
    H = R.house,
    G = R.games,
    $ = R.$;
  const line = $('#line'),
    tag = $('#tag');
  const on = (id, v) => $(id).classList.toggle('on', !!v);
  let skip = null; // skippable waits: the button resolves whichever wait is running
  const pause = ms =>
    new Promise(r => {
      const t = setTimeout(() => {
        skip = null;
        r();
      }, ms / R.speed);
      skip = () => {
        clearTimeout(t);
        skip = null;
        r();
      };
    });
  const next = (label, show = true) => {
    const b = $('#skip');
    b.hidden = !show;
    b.style.zIndex = 34;
    if (show) {
      b.textContent = R.L(label);
      b.onclick = () => skip && skip();
      b.focus({ preventScroll: true });
    }
  };
  const tell = async (s, ms) => {
    line.classList.remove('on');
    await pause(420);
    line.textContent = R.L(s);
    line.classList.add('on');
    await pause(ms);
  };
  const hush = () => line.classList.remove('on');

  const placeStar = () =>
    new Promise(res => {
      const T = [985, 262];
      let sx = 985 + Math.min(120, R.W * 0.27),
        sy = 500,
        held = false,
        ok = false;
      H.free = { x: 985, y: 360, z: Math.min(1.12, R.W / 330), k: 3 };
      H.tx = H.ax = 985 - Math.min(150, R.W * 0.33);
      H.face = 1;
      H.ax = H.tx;
      const w = (x, y) => [H.cx + (x - R.W / 2) / H.z, H.cy + (y - 360) / H.z];
      R.goal('ending.drag');
      const put = () => {
        if (ok) return;
        ok = true;
        H.over = H.hook = null;
        S.star = 1;
        R.goal('');
        res();
      };
      H.over = c =>
        H.cam(c, () => {
          A.glow(c, T[0], T[1], 60 + Math.sin(R.t * 4) * 10, '#ffd24a', 0.5);
          A.star(c, sx, sy, held ? 1.15 : 1, Math.sin(R.t * 3) * 0.12);
        });
      H.hook = (e, x, y) => {
        if (e === 'key') {
          if (x === 'Enter' || x === ' ') {
            put();
            return true;
          }
          return;
        }
        const [a, b] = w(x, y);
        if (e === 'down') held = Math.hypot(a - sx, b - sy) < 80;
        if (held && e !== 'up') {
          sx = a;
          sy = b;
          if (Math.hypot(sx - T[0], sy - T[1]) < 34) put();
        }
        if (e === 'up') {
          held = false;
          if (Math.hypot(sx - T[0], sy - T[1]) < 70) put();
        }
      };
      H.auto = put;
    });

  // ---- the nine memories: the same house the player decorated, with S cut out of every picture ----
  const pc = $('#pc').getContext('2d');
  const hold = f => ({ hold: f });
  const MEM = [
    {
      x: 850,
      all: 0,
      put: c => {
        A.person(c, 780, 600, 'Andoy', { mood: 1, arm: -1.1 });
        A.person(c, 916, 600, 'S', { face: -1, arm: -1.1 });
      },
      top: c => A.string(c, 822, 470, 874, 470, 26, 7, true),
    },
    {
      x: 806,
      all: 1,
      put: c => {
        A.person(c, 700, 600, 'Andoy', { mood: 1, arm: -1.4 });
        A.person(c, 912, 600, 'S', { face: -1, arm: -1.4 });
      },
      top: c => {
        const q = S.parol || { c: A.DEF, b: 0 };
        A.parol(c, 806, 440, 0.78, q.c, true, q.b);
      },
    },
    {
      x: 330,
      all: 2,
      stall: 1,
      put: c => {
        A.person(c, 420, 600, 'Andoy', { mood: 1, arm: -1.3 });
        A.person(c, 530, 600, 'S', { face: -1, arm: -1.3 });
        A.puto(c, 474, 478, 0.9);
      },
    },
    {
      x: 1080,
      all: 3,
      put: c => {
        A.person(c, 1010, 600, 'Andoy', { mood: 1, arm: -2, talk: 1 });
        A.person(c, 1110, 600, 'S', { face: -1, arm: -2 });
      },
    },
    {
      x: 768,
      all: 4,
      off: 1,
      warm: 0.02,
      put: c => {
        A.person(c, 712, 560, 'Andoy', { mood: 0.8, sit: 1 });
        A.person(c, 822, 560, 'S', { sit: 1, face: -1 });
      },
      top: c => A.candle(c, 768, 600, 1),
    },
    {
      x: 960,
      all: 5,
      put: c => {
        A.person(c, 860, 600, 'Andoy', { mood: 1, arm: -1.2 });
        A.person(c, 1080, 600, 'S', { face: -1, arm: -1.2 });
        A.gift(c, 1000, 500, 44, 36, P.white, P.red, 1);
      },
    },
    {
      x: 1516,
      all: 7,
      put: c => {
        ['Tonyang', 'Jepoy', 'Bok', 'Aling Nena'].forEach((w, i) =>
          A.person(c, 1350 + i * 74, 566, w, { mood: 1, s: 0.94 }),
        );
        A.person(c, 1250, 600, 'Andoy', { mood: 1 });
        A.person(c, 1670, 600, 'S', { face: -1 });
      },
    },
    {
      x: 2040,
      all: 8,
      put: c => {
        A.person(c, 1950, 566, 'Andoy', { mood: 0.9, sit: 1, shut: 1 });
        A.person(c, 2084, 566, 'S', { sit: 1, face: -1 });
      },
    },
    {
      x: 985,
      all: 9,
      put: c => {
        A.person(c, 850, 600, 'Andoy', { mood: 1, cheer: 1 });
        A.person(c, 1066, 540, 'S', { face: -1, arm: -2.7 });
        A.B(c, 1036, 542, 62, 52, P.wood, 3);
      },
      star: 1,
    },
  ];
  const mem = k => {
    const m = MEM[k],
      c = pc;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#14263d';
    c.fillRect(0, 0, 720, 516);
    c.translate(360 - m.x, -126);
    H.world(c, m.x, 720, {
      all: Math.max(0.5, m.all),
      orn: m.all,
      warm: m.warm === undefined ? 0.95 : m.warm,
      stall: m.stall,
      noNena: 0,
      noCast: 1,
      nogift: 1,
      star: m.star,
      off: m.off,
      mid: m.put,
      top: m.top,
    });
  };

  const credits = () => {
    const c = Object.values(S.clues).filter(Boolean).length,
      sc = Object.values(S.played).filter(v => v > 0),
      av = sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : 0;
    const rows = [
      ['credits.him', 'Andoy'],
      ['credits.barkada', 'Jepoy, Tonyang, Bok'],
      ['credits.godkids', 'Buchoy, Nene'],
      ['credits.awake', 'Aling Nena'],
      ['credits.knew', 'Muning'],
      ['credits.missing', 'S'],
      ['credits.helped', 'credits.you'],
      ['credits.signs', R.L('credits.signs-n', { n: c })],
      ['credits.tasks', `${av}%`],
      ['credits.song', H.song ? 'credits.song-lifetime' : 'credits.song-tune'],
      ['credits.instruments', 'credits.instruments-list'],
      ['credits.game-by', 'Ronsole'],
    ];
    $('#roll').replaceChildren(
      R.el('h2', { textContent: R.L('ui.subtitle') }),
      ...rows.map(([a, b]) => R.el('p', {}, R.el('b', { textContent: R.L(a) }), R.L(b))),
      R.el(
        'p',
        { className: 'hl' },
        R.el('b', {
          textContent: R.L('credits.listen'),
        }),
        ...R.help(),
      ),
    );
  };

  // ---- midnight ----
  const midnight = async () => {
    const ms = $('#ms'),
      st = $('#pS'),
      f = $('#pF'),
      add = (cl, s, tg = 'div') => {
        const e = R.el(tg, { className: cl, textContent: R.L(s) });
        ms.append(e);
        return e;
      },
      dots = () => {
        const d = R.el('div', { className: 's dots', innerHTML: '<i></i><i></i><i></i>' });
        ms.append(d);
        return d;
      };
    ms.textContent = f.textContent = '';
    st.className = '';
    st.textContent = R.L('phone.last-active');
    add('', 'phone.last-year', 'time');
    add('me', 'phone.home');
    add('me', 'phone.light');
    add('', 'phone.seen', 'small');
    next('', false);
    on('#phone', 1);
    R.A.ambient(1);
    await R.wait(4300);
    add('', 'phone.today', 'time');
    await R.wait(1700);
    st.className = 'a';
    st.textContent = R.L('phone.active');
    R.A.sfx('soft');
    await R.wait(2100);
    let d = dots();
    await R.wait(2700);
    d.remove();
    await R.wait(2300);
    d = dots();
    await R.wait(1900);
    d.remove();
    const msg = s => {
      add('s', s);
      R.A.sfx('msg');
      R.caption('caption.buzz');
      R.A.sfx('buzz');
      $('#ph').classList.remove('buzz');
      void $('#ph').offsetWidth;
      $('#ph').classList.add('buzz');
    };
    msg('phone.awake');
    await R.wait(2500);
    d = dots();
    await R.wait(2300);
    d.remove();
    msg('phone.lights');
    await R.wait(3000);
    R.A.sfx('knock');
    R.caption('caption.knock');
    R.shake(0.5);
    await R.wait(2300);
    msg('phone.outside');
    await R.wait(1300);
    $('#sub').hidden = true;
    const k = await new Promise(r => {
      f.append(
        R.btn('phone.open', () => r(1), 'go'),
        R.btn('phone.dont', () => r(0)),
      );
      f.firstChild.focus({ preventScroll: true });
    });
    f.textContent = '';
    $('#sub').hidden = true;
    S.door = k ? 'open' : 'closed';
    R.save();
    // the door. Either way we cut before anyone gets an answer.
    let u = 0,
      turn = 0,
      t = 0;
    R.go({
      update(dt) {
        t += dt;
        // slow at first, then it swings; the creak below starts on the same moment
        const swing = (from, secs, most) => {
          const v = R.clamp((t - from) / secs, 0, 1);
          return most * v * v * (3 - 2 * v);
        };
        if (k) {
          turn = R.clamp((t - 0.7) * 3, 0, 1) * (t < 1.4 ? 0.6 : 0.6 * Math.max(0, 1 - (t - 1.4) * 2));
          u = swing(1.1, 2.5, 1);
        } else {
          turn = t > 2.4 ? Math.sin((t - 2.4) * 7) * 0.5 * Math.max(0, 1 - Math.max(0, t - 3.4) * 2) : 0;
          u = swing(3.4, 1.8, 0.3);
        }
      },
      draw(c) {
        c.fillStyle = '#0a0d18';
        c.fillRect(0, 0, R.W, 720);
        const s = 1.75,
          x = R.W / 2;
        c.save();
        c.translate(x, 655);
        c.scale(s, s);
        A.B(c, -70, -314, 140, 318, '#4a2c22', 3);
        c.fillStyle = '#16284e';
        c.fillRect(-52, -296, 104, 296);
        if (u > 0.02) {
          c.save();
          c.beginPath();
          c.rect(-52, -296, 104, 296);
          c.clip();
          A.glow(c, 10, -290, 190, '#ffc661', 0.95);
          c.fillStyle = '#4b566e';
          c.fillRect(-52, -22, 104, 22);
          A.person(c, 12, -4, 'S', { s: 0.94, arm: 0 });
          c.restore();
        }
        A.leaf(c, -52, 0, u, ['#6d3d28', '#5d3322', '#42231a'], turn);
        if (!u) A.glow(c, 0, 0, 70, '#ffc661', 0.55);
        c.restore();
        if (u) A.glow(c, x + 60, 300, 420 * u + 60, '#ffd98a', 0.4);
      },
    });
    on('#phone', 0);
    if (k) await R.wait(1100);
    else {
      await R.wait(800);
      R.A.sfx('knock');
      R.caption('caption.knock');
      await R.wait(2600);
    }
    R.A.sfx('door');
    R.caption('caption.door');
    await R.wait(k ? 2900 : 1900);
    $('#last').style.transition = 'none';
    on('#last', 1);
    R.scene = null;
    R.A.ambient(0);
    $('#lH').textContent = $('#lP').textContent = '';
    await R.wait(2600);
    $('#lH').textContent = R.L('ending.question');
    R.A.play('first', 0, 0.3);
    await R.wait(6200);
    $('#lP').textContent = R.L('ending.continued');
    await R.wait(3000);
  };

  R.ending = async ok => {
    H.fast = 1;
    H.nozoom = 1;
    await placeStar();
    if (!ok()) return;
    // 1. the happiest moment in the game
    R.A.home(9);
    R.A.sfx('win');
    R.shake(0.55);
    R.freeze(0.12);
    R.meter(100);
    R.pop('ending.moved-on');
    H.mood = 1;
    H.cheer = 1;
    H.warmTo = 1;
    H.free = { x: 985, y: 360, z: 1, k: 2 };
    for (let i = 0; i < 4; i++) setTimeout(() => G.burst(R.W * (0.2 + i * 0.2), 240, 20), i * 260);
    await R.wait(3600);
    if (!ok()) return;
    H.cheer = 0;
    H.free = null;
    await R.say([
      ['Jepoy', 'ending.proud'],
      ['Tonyang', 'ending.leaving'],
      ['Andoy', 'ending.safe'],
    ]);
    if (!ok()) return;
    H.npc.forEach(p => {
      p.go = 628;
      p.out = 1;
    });
    await R.wait(2600);
    if (!ok()) return;
    H.npc = [];
    R.A.drop('perc');
    await R.say([
      ['Andoy', 'ending.thanks'],
      ['Andoy', 'ending.every-light'],
    ]);
    if (!ok()) return;
    S.played[9] = 100;
    R.save();
    // 2. the turn
    next('ui.skip', !!S.done);
    H.nozoom = 0;
    H.fixcat = 1;
    tag.style.zIndex = 28;
    H.ct = 700;
    H.free = { x: 985, y: 300, z: 2.1, k: 1.1 };
    await tell('ending.star-back', 3000);
    if (!ok()) return;
    hush();
    tag.replaceChildren(
      ...R.L('ending.note')
        .split('\n')
        .flatMap((s, i) => (i ? [document.createElement('br'), s] : [s])),
      R.el('em', { textContent: 'S' }),
    );
    tag.classList.add('on');
    R.A.sfx('paper');
    await pause(6800);
    if (!ok()) return;
    tag.classList.remove('on');
    const beats = [
      ['ending.lights', 806, 214, 1.7, ['pad', 'rond'], 0.3],
      ['ending.parol', 806, 260, 2.3, ['piano'], 0.5],
      ['ending.orders', 290, 440, 1.6, ['bass'], 0.7],
      ['ending.plate', 1516, 430, Math.min(2, R.W / 240), ['gtr'], 0.9],
    ];
    H.mood = -0.4;
    H.tx = H.ax = 720;
    H.face = -1;
    for (const [s, x, y, z, k, gr] of beats) {
      H.free = { x, y, z, k: 3.2 };
      R.A.drop(...k);
      R.A.sfx('heart');
      R.shake(0.16);
      H.gray = gr;
      await tell(s, 1750);
      if (!ok()) return;
    }
    H.free = { x: 690, y: 420, z: 1.35, k: 1.3 };
    H.gray = 1;
    H.catF = -1;
    H.mood = -1;
    H.tear = 1;
    H.warmTo = 0.3;
    hush();
    await pause(900);
    R.A.drop('mel');
    await pause(900);
    const m = $('#meter');
    m.classList.add('peel');
    R.A.sfx('paper');
    await pause(1300);
    m.className = 'true';
    $('#mL').textContent = R.L('ending.waiting');
    $('#mV').textContent = R.L('ending.days');
    R.A.stop(1.5);
    R.A.sfx('heart');
    await pause(2300);
    if (!ok()) return;
    await tell('ending.not-moving', 3600);
    if (!ok()) return;
    R.A.play('first', 0, 0.6);
    await tell('ending.wait', 4800);
    if (!ok()) return;
    const q = Object.values(S.ask).filter(v => v === 0).length;
    await tell(q > 1 ? 'ending.asked-many' : q ? 'ending.asked-once' : 'ending.asked-never', 4200);
    if (!ok()) return;
    hush();
    // the town goes to sleep, and one light does not
    const night = { a: 0, u: 0 };
    H.over = c => {
      if (night.a > 0.5) A.townSleep(c, night.u);
      c.fillStyle = '#0a1026';
      c.globalAlpha = 1 - Math.abs(night.a * 2 - 1);
      c.fillRect(0, 0, R.W, 720);
      c.globalAlpha = 1;
    };
    R.tw(night, { a: 1 }, 2, 'lin');
    await pause(2300);
    R.tw(night, { u: 1 }, 7, 'lin');
    await tell('ending.town', 3600);
    if (!ok()) return;
    await tell(Object.values(S.side).includes(2) ? 'ending.town-lit' : 'ending.town-one', 4600);
    if (!ok()) return;
    hush();
    R.A.sfx('heart');
    on('#black', 1);
    await pause(3800);
    H.over = null;
    R.A.stop();
    R.hud(false);
    next('', false);
    if (!ok()) return;
    await memories(ok);
  };
  // also reachable on its own from the title once the game is finished
  const memories = (R.memories = async ok => {
    on('#song', 1);
    await R.wait(700);
    on('#black', 0);
    H.song = await new Promise(r => {
      $('#sOn').onclick = () => {
        R.A.start();
        r(1);
      };
      $('#sOff').focus({ preventScroll: true });
      $('#sOff').onclick = () => {
        R.A.start();
        r(0);
      };
    });
    if (!H.song) R.A.play('sad', null, 1.2);
    else R.A.stop();
    let cur = 0;
    H.dark = 0;
    mem(0);
    R.go({ fps: 30, draw: () => mem(cur) });
    on('#mont', 1);
    await R.wait(900);
    on('#song', 0);
    const po = $('#pola');
    next('ui.next');
    for (let k = 0; k < 9; k++) {
      po.classList.remove('on');
      $('#mL2').textContent = '';
      await R.wait(520);
      cur = k;
      mem(k);
      po.style.transform = `rotate(${[-2.5, 1.8, -1.2, 2.6, -2, 1.4, -1.6, 2.2, -1][k]}deg)`;
      $('#pD').textContent = R.L('memory.date', { d: 16 + k });
      $('#pN').textContent = R.L(S.clues[k + 1] ? 'memory.noticed' : 'memory.missed');
      po.classList.add('on');
      await pause(900);
      $('#mL2').textContent = R.L(D.TRUTH[k]());
      await pause(6000);
      if (!ok()) return;
    }
    po.classList.remove('on');
    if (!H.song) R.A.play('hang', null, 1);
    $('#mL2').textContent = R.L('ending.merry');
    await pause(7200);
    next('', false);
    credits();
    const ro = $('#roll');
    ro.classList.remove('go');
    on('#cred', 1);
    void ro.offsetWidth;
    ro.classList.add('go');
    await R.wait(900);
    on('#mont', 0);
    R.scene = null;
    if (!H.song) R.A.play('credits', null, 1.4);
    next('ui.skip');
    $('#skip').classList.add('t');
    await (R.calm ? pause(16000) : pause(34000));
    next('', false);
    $('#skip').classList.remove('t');
    on('#cred', 0);
    R.A.stop(2.5);
    if (!ok()) return;
    await midnight();
    if (!ok()) return;
    S.done = 1;
    R.save();
    H.gray = H.tear = H.fast = H.nozoom = 0;
    $('#last').style.transition = '';
    $('#skip').style.zIndex = '';
    await R.tree.reward();
  });
  R.cineOff = () => {
    ['#black', '#song', '#mont', '#cred', '#phone', '#last'].forEach(i => on(i, 0));
    hush();
    tag.classList.remove('on');
    $('#skip').classList.remove('t');
    H.gray = H.tear = H.fast = 0;
    $('#skip').style.zIndex = '';
  };
})();
