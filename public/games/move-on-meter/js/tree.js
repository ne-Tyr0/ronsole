// The reward: your own tree. The whole design is packed into the link, so sharing needs no account and no server.
(() => {
  const R = window.RF,
    A = R.art,
    P = A.P,
    S = R.S,
    D = R.story,
    H = R.house,
    $ = R.$,
    T = (R.tree = {});
  const HOME = 'https://claude.ai/artifact/GMuAoybiDm44cxUpz7UnMU',
    CH = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    MAX = 24,
    FULL = 31;
  const TOPS = ['top.star', 'top.parol', 'top.heart', 'top.cat'],
    MODES = ['blink.steady', 'blink.twinkle', 'blink.chase', 'blink.pulse'],
    BGS = [
      'bg.living',
      'bg.outside',
      'bg.bedroom',
      'bg.pink',
      'bg.marigold',
      'bg.teal',
      'bg.night',
      'bg.cream',
    ],
    BGC = [0, 0, 0, '#e8638c', '#f5b13a', '#1f8d8a', '#1d2f5c', '#f3dfb8'];
  const blank = () => ({ k: 0, b: 0, m: 1, t: 0, g: 0, i: '', o: [] });
  const starter = () => {
    const t = blank();
    t.o = A.NINE.slice(0, 9).map(([x, y, k, c]) => [
      k,
      c,
      Math.round(((x + 140) / 280) * 63),
      Math.round(((y + 420) / 430) * 127),
    ]);
    return t;
  };
  T.pack = t => {
    let n = 1n;
    const p = (v, b) => {
      n = (n << BigInt(b)) | BigInt(v & ((1 << b) - 1));
    };
    p(t.k, 2);
    p(t.b, 3);
    p(t.m, 2);
    p(t.t, 2);
    p(t.g, 3);
    for (let i = 0; i < 3; i++) {
      const c = (t.i || '').toUpperCase().charCodeAt(i) - 64;
      p(c >= 1 && c <= 26 ? c : 0, 5);
    }
    p(t.o.length, 5);
    t.o.forEach(([k, c, x, y]) => {
      p(k, 4);
      p(c, 3);
      p(x, 6);
      p(y, 7);
    });
    let s = '';
    while (n > 0n) {
      s = CH[Number(n % 62n)] + s;
      n /= 62n;
    }
    return s;
  };
  T.unpack = s => {
    try {
      if (!/^[0-9A-Za-z]{4,140}$/.test(s)) return null;
      let n = 0n;
      for (const c of s) n = n * 62n + BigInt(CH.indexOf(c));
      const b = n.toString(2).slice(1);
      let i = 0;
      const r = k => {
        if (i + k > b.length) throw 0;
        const v = parseInt(b.slice(i, i + k), 2);
        i += k;
        return v;
      };
      const t = { k: Math.min(2, r(2)), b: r(3), m: r(2), t: r(2), g: r(3), i: '', o: [] };
      for (let q = 0; q < 3; q++) {
        const c = r(5);
        if (c >= 1 && c <= 26) t.i += String.fromCharCode(64 + c);
      }
      const m = r(5);
      for (let q = 0; q < m; q++) t.o.push([r(4), r(3), r(6), r(7)]);
      return i === b.length ? t : null;
    } catch (e) {
      return null;
    }
  };
  // Ronsole runs the game in a frame, so a link has to open the page around it. Another site's page can't be read.
  const page = () => {
    try {
      return parent.location.origin + parent.location.pathname;
    } catch (e) {
      return location.origin + location.pathname;
    }
  };
  const link = t =>
    (/claude/.test(location.hostname) || location.protocol === 'file:' ? HOME : page()) +
    '#puno-' +
    T.pack(t);
  const pos = o => [(o[2] / 63) * 280 - 140, (o[3] / 127) * 430 - 420];

  const paint = (T.paint = (c, t, w, h, cx, base, s) => {
    c.fillStyle = '#14263d';
    c.fillRect(0, 0, w, h);
    if (t.b < 3) {
      const r = [1, 0, 3][t.b],
        z = Math.max(base / 592, h / 1100),
        q = Math.max(cx / z, Math.min([870, 300, 2050][t.b], 2400 - (w - cx) / z)),
        oy = base - 592 * z;
      c.fillStyle = ['#13244f', '#13244f', '#a99ad6'][t.b];
      c.fillRect(0, 0, w, h);
      c.save();
      c.translate(cx, oy);
      c.scale(z, z);
      // the tree can stand left of the middle, so count from the real edges of the screen
      const l = q - cx / z,
        e = q + (w - cx) / z;
      c.translate(-q, 0);
      for (let i = 0; i < 4; i++) if (A.X0[i] < e && A.X0[i + 1] > l) A.room(c, i);
      c.fillStyle = '#16244a';
      c.globalAlpha = 0.28;
      c.fillRect(l - 4, 0, e - l + 8, 720);
      c.globalAlpha = 1;
      c.restore();
    } else {
      c.fillStyle = BGC[t.b];
      c.fillRect(0, 0, w, h);
      const dark = t.b !== 7;
      for (let i = 0; i < 26; i++) {
        const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * w,
          y = (Math.sin(i * 47.3) * 0.5 + 0.5) * h * 0.9;
        c.globalAlpha = 0.2;
        A.star(c, x, y, 0.24 + (i % 3) * 0.12, i, 0);
      }
      c.globalAlpha = 1;
      c.fillStyle = dark ? '#0000002e' : '#b98a4a55';
      c.fillRect(0, base - 26 * s, w, h);
    }
    A.tree(c, cx, base, s, t.k);
    A.treeLights(c, cx, base, s, true, t.m);
    A.at(c, cx, base, s, () => {
      t.o.forEach((o, i) => {
        const [x, y] = pos(o),
          sw = Math.sin(R.t * 1.8 + i) * 0.05;
        A.at(c, x, y - 20, 1, () => A.orn(c, o[0], 0, 20, o[1], i === T.held ? 1.5 : 1.25), sw);
      });
      [
        () => A.star(c, 0, -404, 1, 0, t.b < 3 || t.b === 6 ? 1 : 0.22),
        () => A.parol(c, 0, -408, 0.32, S.parol && !T.guest ? S.parol.c : A.DEF, true, 0),
        () => {
          A.heart(c, 0, -404, 1.9, P.pink, 4);
          A.glow(c, 0, -404, 70, '#ff7aa8', 0.6);
        },
        () => A.cat(c, -6, -384, { sit: 1 }),
      ][t.t]();
    });
  });
  const scene = () => ({
    get fps() {
      return T.held >= 0 || T.held === undefined ? 0 : 30;
    },
    fit() {
      const wide = innerWidth >= 900 || (innerWidth >= 660 && innerHeight <= 520),
        low = wide
          ? 22
          : (T.panel ? $('#studio').offsetHeight : $('#vis').hidden ? 20 : $('#vis').offsetHeight + 26) *
            R.px,
        top = 74;
      this.base = 720 - low - 16;
      this.s = Math.min((this.base - top) / 440, (R.W - 24) / 300);
      this.cx =
        wide && T.panel
          ? (R.W - ($('#studio').offsetWidth + 20) * R.px) / 2
          : wide && !$('#vis').hidden
            ? (R.W - ($('#vis').offsetWidth + 40) * R.px) / 2
            : R.W / 2;
    },
    draw(c) {
      this.fit();
      paint(c, T.t, R.W, 720, this.cx, this.base, this.s);
      if (T.drag) {
        A.orn(c, T.drag.k, T.drag.x, T.drag.y, T.drag.c, this.s * 1.6);
      }
      if (!T.panel || T.t.i)
        R.games.chip(c, R.L(D.GREET[T.t.g]) + (T.t.i ? '  ' + T.t.i : ''), this.cx, 42, P.cream, P.ink, 17);
      R.games.drawBits(c);
    },
    loc(x, y) {
      return [(x - this.cx) / this.s, (y - this.base) / this.s];
    },
    on(x, y) {
      const [a, b] = this.loc(x, y);
      return Math.abs(a) < 160 && b > -440 && b < 24;
    },
    pack(x, y) {
      const [a, b] = this.loc(x, y);
      return [
        Math.round(R.clamp((a + 140) / 280, 0, 1) * 63),
        Math.round(R.clamp((b + 420) / 430, 0, 1) * 127),
      ];
    },
    down(x, y) {
      if (!T.panel) return;
      T.held = -1;
      let b = 30;
      const [a, q] = this.loc(x, y);
      T.t.o.forEach((o, i) => {
        if (T.guest && i !== T.mine) return;
        const p = pos(o),
          d = Math.hypot(p[0] - a, p[1] - q);
        if (d < b) {
          b = d;
          T.held = i;
        }
      });
      T.from = [x, y];
      T.moved = 0;
      if (T.held >= 0) {
        snap();
        R.A.sfx('pop');
      }
    },
    move(x, y) {
      if (!(T.held >= 0)) return;
      if (Math.hypot(x - T.from[0], y - T.from[1]) > 7) T.moved = 1;
      if (T.moved) {
        const o = T.t.o[T.held],
          p = this.pack(x, y);
        o[2] = p[0];
        o[3] = p[1];
        T.last = [x, y];
      }
    },
    up(x, y) {
      if (!(T.held >= 0)) return;
      const i = T.held;
      T.held = -1;
      if (!T.moved) {
        T.t.o[i][1] = (T.t.o[i][1] + 1) % 8;
        R.A.note('G5', 0.5);
      } else if (!this.on(x, y) && !T.guest) {
        T.t.o.splice(i, 1);
        R.A.sfx('steam');
      } else R.A.note('D6', 0.5);
      keep();
    },
  });
  const undo = [];
  const snap = () => {
    undo.push(JSON.stringify(T.t));
    if (undo.length > 40) undo.shift();
  };
  const keep = () => {
    if (!T.guest) {
      S.tree = T.t;
      R.save();
    }
  };
  const addOrn = (k, c, x, y) => {
    const cap = T.guest ? FULL : MAX;
    if (T.guest && T.mine >= 0) {
      T.t.o[T.mine] = [k, c, x, y];
      R.A.sfx('good');
      btns();
      return;
    }
    if (T.t.o.length >= cap) {
      R.pop('studio.full');
      return;
    }
    snap();
    T.t.o.push([k, c, x, y]);
    if (T.guest) T.mine = T.t.o.length - 1;
    R.A.sfx('good');
    keep();
    btns();
  };
  const spot = () => {
    let b = null,
      bd = -1;
    for (let i = 0; i < 30; i++) {
      const y = -350 + Math.random() * 290,
        w = 18 + (y + 380) * 0.3,
        x = (Math.random() * 2 - 1) * w,
        d = Math.min(
          ...T.t.o.map(o => {
            const p = pos(o);
            return Math.hypot(p[0] - x, p[1] - y);
          }),
          200,
        );
      if (d > bd) {
        bd = d;
        b = [x, y];
      }
    }
    return [Math.round(((b[0] + 140) / 280) * 63), Math.round(((b[1] + 420) / 430) * 127)];
  };

  let tab = 0;
  const TABS = [
    'studio.ornaments',
    'studio.tree',
    'studio.lights',
    'studio.topper',
    'studio.backdrop',
    'studio.greeting',
  ];
  const drawTabs = () => {
    $('#seg').hidden = !!T.guest;
    $('#seg').replaceChildren(
      ...TABS.map((s, i) =>
        R.btn(
          s,
          () => {
            tab = i;
            drawTabs();
          },
          i === tab ? 'on' : '',
        ),
      ),
    );
    tray();
  };
  const choice = (list, key) =>
    list.map((s, i) =>
      R.btn(
        s,
        () => {
          snap();
          T.t[key] = i;
          keep();
          tray();
        },
        't' + (T.t[key] === i ? ' on' : ''),
      ),
    );
  const tray = () => {
    const e = $('#tray');
    if (T.guest || tab === 0)
      e.replaceChildren(
        ...A.ORN.map((nm, k) => {
          const col = [0, 2, 0, 6, 1, 4, 5, 2, 3, 0, 3, 5, 2, 0, 4, 2][k],
            cv = R.pic(100, 100, g => {
              g.translate(50, 54);
              g.scale(2, 2);
              A.orn(g, k, 0, 0, col);
            });
          const b = R.el('button', { title: R.L(nm) }, cv);
          b.setAttribute('aria-label', R.L(nm));
          let st = null,
            moved = false;
          const xy = ev => [(ev.clientX / innerWidth) * R.W, (ev.clientY / innerHeight) * 720];
          b.onpointerdown = ev => {
            st = [ev.clientX, ev.clientY];
            moved = false;
          };
          b.onpointermove = ev => {
            if (!st) return;
            if (
              !T.drag &&
              Math.abs(ev.clientY - st[1]) > 9 &&
              Math.abs(ev.clientY - st[1]) > Math.abs(ev.clientX - st[0])
            ) {
              try {
                b.setPointerCapture(ev.pointerId);
              } catch (x) {}
              T.drag = { k, c: col };
              moved = true;
            }
            if (T.drag) [T.drag.x, T.drag.y] = xy(ev);
          };
          b.onpointerup = ev => {
            st = null;
            if (T.drag) {
              const [x, y] = xy(ev),
                sc = R.scene;
              T.drag = null;
              if (sc.on(x, y)) addOrn(k, col, ...sc.pack(x, y));
            }
          };
          b.onpointercancel = () => {
            st = null;
            T.drag = null;
          };
          b.onclick = () => {
            if (moved) {
              moved = false;
              return;
            }
            addOrn(k, col, ...spot());
          };
          return b;
        }),
      );
    else if (tab === 1) e.replaceChildren(...choice(A.TREES, 'k'));
    else if (tab === 2) e.replaceChildren(...choice(MODES, 'm'));
    else if (tab === 3) e.replaceChildren(...choice(TOPS, 't'));
    else if (tab === 4) e.replaceChildren(...choice(BGS, 'b'));
    else {
      const inp = R.el('input', {
        id: 'ini',
        maxLength: 3,
        value: T.t.i,
        autocomplete: 'off',
        placeholder: 'ABC',
      });
      inp.oninput = () => {
        inp.value = inp.value.replace(/[^a-z]/gi, '').toUpperCase();
        T.t.i = inp.value;
        keep();
      };
      e.replaceChildren(
        R.el('label', { htmlFor: 'ini', textContent: R.L('studio.initials') }),
        inp,
        ...choice(D.GREET, 'g'),
      );
    }
  };
  const btns = () => {
    const x = $('#stX'),
      u = $('#stU'),
      s = $('#stS');
    x.textContent = R.L(T.guest ? 'ui.back' : 'ui.done');
    x.onclick = () => {
      R.A.sfx('tap');
      T.guest ? T.visit(T.orig) : R.cut(R.title);
    };
    u.textContent = R.L('ui.undo');
    u.hidden = !!T.guest;
    u.disabled = !undo.length;
    u.onclick = () => {
      if (undo.length) {
        T.t = JSON.parse(undo.pop());
        keep();
        drawTabs();
        btns();
        R.A.sfx('paper');
      }
    };
    s.textContent = R.L(T.guest ? 'studio.send-back' : 'studio.share');
    s.disabled = !!T.guest && !(T.mine >= 0);
    s.onclick = () => {
      R.A.sfx('tap');
      T.share();
    };
  };
  const show = on => {
    T.panel = on;
    $('#studio').hidden = !on;
  };
  T.close = () => {
    show(false);
    $('#vis').hidden = true;
    T.held = -1;
    T.drag = null;
  };
  const music = () => R.A.home('tree');
  T.studio = () => {
    T.close();
    T.guest = 0;
    T.t = S.tree || starter();
    T.held = -1;
    undo.length = 0;
    tab = 0;
    show(true);
    drawTabs();
    btns();
    R.go(scene());
    music();
  };

  const image = () => {
    const cv = R.el('canvas', { width: 1080, height: 1350 }),
      c = cv.getContext('2d');
    paint(c, T.t, 1080, 1350, 540, 1130, 2.18);
    A.B(c, 90, 1180, 900, 120, P.cream, 9, 5);
    A.X(c, R.L(D.GREET[T.t.g]) + (T.t.i ? '  ' + T.t.i : ''), 540, 1226, 46, P.ink, { f: 's' });
    A.X(c, R.L('share.by'), 540, 1272, 26, '#6b5878', { w: 600 });
    return cv;
  };
  const copy = async (s, b) => {
    try {
      await navigator.clipboard.writeText(s);
      b.textContent = R.L('share.copied');
    } catch (e) {
      const a = $('#shl');
      a.focus();
      a.select();
      b.textContent = R.L('share.select');
    }
    setTimeout(() => {
      b.textContent = R.L('share.copy');
    }, 2200);
  };
  T.share = () => {
    const u = link(T.t),
      ta = R.el('textarea', { id: 'shl', readOnly: true, value: u });
    ta.onclick = () => ta.select();
    ta.setAttribute('aria-label', 'Link');
    const cb = R.btn('share.copy', () => copy(u, cb), 'go'),
      sv = R.btn('share.save', async () => {
        const cv = image();
        let ok = false;
        try {
          const d = window.claude && (await Promise.race([window.claude.use('downloads'), R.wait(1500)]));
          if (d) {
            const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
            await d.save({ filename: 'christmas-tree.png', data: blob });
            ok = true;
          }
        } catch (e) {
          ok = e && /declin|cancel/i.test(e.code || e.message || '');
        }
        if (!ok) {
          const im = R.el('img', {
            src: cv.toDataURL('image/png'),
            alt: R.L('share.alt'),
          });
          R.open(
            'share.save-title',
            im,
            R.el('p', {
              textContent: R.L('share.save-how'),
            }),
          );
        }
      });
    R.open(
      T.guest ? 'share.title-back' : 'share.title',
      R.el('p', {
        textContent: R.L(T.guest ? 'share.text-back' : 'share.text'),
        style: 'margin-bottom:12px',
      }),
      ta,
      R.el('div', { className: 'row', style: 'margin-top:12px' }, cb, sv),
    );
  };
  const panel = (h, p, ...b) => {
    $('#vis').hidden = false;
    $('#vH').textContent = R.L(h);
    $('#vP').textContent = R.L(p);
    $('#vB').replaceChildren(...b);
  };
  T.visit = t => {
    T.close();
    R.cineOff();
    $('#title').hidden = true;
    T.guest = 1;
    T.orig = t;
    T.t = JSON.parse(JSON.stringify(t));
    T.mine = -1;
    T.held = -1;
    R.go(scene());
    const n = t.o.length;
    panel(
      t.i ? R.L('visit.from', { name: t.i }) : 'visit.someone',
      n >= FULL ? 'visit.is-full' : 'visit.text',
      ...(n >= FULL
        ? []
        : [
            R.btn('visit.hang', () => {
              R.A.start();
              music();
              $('#vis').hidden = true;
              show(true);
              drawTabs();
              btns();
            }),
          ]),
      R.btn(
        'visit.play',
        () => {
          R.A.start();
          R.cut(R.title);
        },
        'go',
      ),
    );
  };
  T.reward = async () => {
    T.close();
    T.guest = 0;
    T.t = S.tree || starter();
    R.go(scene());
    music();
    await R.wait(300);
    R.cineOff();
    await R.wait(900);
    R.games.burst(R.W / 2, 240, 40);
    R.A.sfx('win');
    const c = Object.values(S.clues).filter(Boolean).length;
    panel(
      'reward.title',
      R.L('reward.text', { n: c }),
      R.btn('reward.decorate', () => T.studio(), 'go'),
      R.btn('ui.main-menu', () => R.title()),
    );
  };
  T.fromHash = () => {
    const m = /^#puno-(\w+)$/.exec(location.hash);
    return m ? T.unpack(m[1]) : null;
  };
})();
