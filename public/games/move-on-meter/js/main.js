// Title, seasons, chapter select, settings and start-up.
(() => {
  const R = window.RF,
    A = R.art,
    S = R.S,
    D = R.story,
    H = R.house,
    $ = R.$,
    L = R.L;
  // ---- seasons: open and close by the visitor's own calendar ----
  const now = () => R.today || new Date(),
    num = (m, d) => m * 100 + d;
  const isOpen = s => {
    const t = now(),
      n = num(t.getMonth() + 1, t.getDate()),
      a = num(...s.from),
      b = num(...s.to);
    return a <= b ? n >= a && n <= b : n >= a || n <= b;
  };
  const until = s => {
    const t = now(),
      d = new Date(t.getFullYear(), s.from[0] - 1, s.from[1]),
      z = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    if (d <= z) d.setFullYear(d.getFullYear() + 1);
    return Math.round((d - z) / 864e5);
  };
  R.season = () => D.SEASONS.find(s => s.ready && isOpen(s));
  const date = ([m, d]) => L('ui.date', { month: L('month.' + m), d });
  const seasons = () =>
    R.open(
      'seasons.title',
      ...D.SEASONS.map(s => {
        const op = isOpen(s),
          n = until(s),
          when = op
            ? s.ready
              ? L('seasons.open-until', { date: date(s.to) })
              : L('seasons.being-made')
            : n === 1
              ? L('seasons.tomorrow')
              : L('seasons.opens', { date: date(s.from), n });
        const e = R.row(
          s.name,
          `${L(s.sub)} ${when}`,
          op && s.ready
            ? R.btn(
                'ui.play',
                () => {
                  R.close();
                  start();
                },
                'go',
              )
            : null,
        );
        if (!(op && s.ready)) e.classList.add('off');
        return e;
      }),
    );

  // ---- title ----
  const titleScene = {
    fps: 30,
    x: 640,
    update(dt) {
      this.x = R.W > 900 ? 700 : 800 + Math.cos(R.t * 0.11) * 150;
      H.ax = H.tx = 940;
      H.face = -1;
      H.mood = 0.4;
      H.walk = 0;
      H.dress(1);
      H.phone = 0;
      H.arm = H.tilt = 0;
      H.em = null;
      H.npc = [];
      H.cat = H.ct = 720;
      H.catF = -1;
    },
    draw(c) {
      R.logo();
      c.save();
      const z = R.W > 900 ? 1.08 : 1,
        cy = R.W > 900 ? 336 : 400;
      c.fillStyle = '#14263d';
      c.fillRect(0, 0, R.W, 720);
      c.translate(R.W / 2, 360);
      c.scale(z, z);
      c.translate(-this.x, -cy);
      H.world(c, this.x, R.W / z, { all: 6, orn: 7, warm: 0.62, star: 0 });
      c.fillStyle = '#2b3350';
      c.fillRect(this.x - R.W, 716, R.W * 2, 200);
      c.restore();
      A.dust(c, this.x);
      A.vignette(c, 0.7);
    },
  };
  R.title = () => {
    H.quit();
    R.cineOff();
    R.tree.close();
    $('#title').hidden = false;
    $('#menu').hidden = !S.lang;
    $('#langs').hidden = !!S.lang;
    R.go(titleScene);
    const s = R.season(),
      prog = S.night > 1 || S.played[1];
    $('#bStart').textContent = L(
      !s
        ? 'title.closed'
        : S.done && (S.night === 9 || !prog)
          ? 'title.again'
          : prog
            ? R.L('title.continue', { n: S.night })
            : 'ui.start',
    );
    $('#bTree').disabled = !S.done;
    $('#bNights').disabled = !(prog || S.done);
    $('#bGames').disabled = !Object.keys(S.best).length;
    R.A.home('title');
  };
  const begin = n => {
    R.tree.close();
    H.night(n);
  };
  // any task that has been finished once can be replayed for stars
  const games = () => {
    const G = R.games.INFO;
    R.open(
      'games.title',
      ...Object.keys(G)
        .filter(k => k !== 'parol')
        .map(k => {
          const b = S.best[k],
            n = b ? R.stars(b) : 0,
            e = R.row(G[k][0], b ? '' : 'games.locked', b ? R.btn('games.play', () => solo(k)) : null);
          if (b)
            e.firstChild.append(
              R.el('div', { className: 'sr', textContent: '★'.repeat(n) + '☆'.repeat(3 - n) + '  ' + b }),
            );
          else e.classList.add('off');
          return e;
        }),
    );
  };
  const solo = async k => {
    R.close();
    R.A.start();
    const N = D.NIGHTS.findIndex(q => q && q.game === k);
    const I = R.games.INFO[k];
    await R.how(I[0], I[1], '', I[2]);
    H.quit();
    $('#title').hidden = true;
    if (k === 'videoke') R.A.stop(0.6);
    else R.A.home(N);
    R.hud(true);
    const sc = await H.playGame(N, k);
    if ($('#title').hidden === false) return;
    R.skipOff();
    S.best[k] = Math.max(S.best[k] || 0, sc);
    R.save();
    const r = D.RES[N];
    r[3] = 1;
    await R.result(N, sc);
    r[3] = 0;
    await R.cut(R.title);
    games();
  };
  const start = async () => {
    R.A.start();
    if (!R.season()) return seasons();
    if (S.done && (S.night === 9 || S.played[9])) {
      R.restart(true);
    }
    if (S.night === 1 && !S.played[1]) {
      await R.how('before.title', 'before.text', 'before.go');
    }
    begin(S.night);
  };
  const nights = () => {
    const top = S.done ? 9 : S.night;
    R.open(
      'nights.title',
      R.el('p', {
        textContent: L('nights.intro'),
      }),
      ...D.NIGHTS.slice(1, top + 1).map((n, i) =>
        R.row(
          n.t,
          R.L('nights.date', { d: 16 + i }),
          R.btn('ui.play', () => {
            if (!R.season()) return seasons();
            R.close();
            R.A.start();
            begin(i + 1);
          }),
        ),
      ),
      S.done
        ? R.row(
            'nights.memories',
            'nights.memories-sub',
            R.btn('nights.watch', () => {
              R.close();
              $('#title').hidden = true;
              H.quit();
              R.A.stop();
              R.memories(() => true);
            }),
          )
        : null,
    );
  };
  // Who can help right now. The nearest line goes first, but both always show: a guess from the clock can be wrong.
  R.help = () => {
    const ph =
        S.lang === 'tl' ||
        /-PH$/i.test(navigator.language) ||
        /Manila/.test(Intl.DateTimeFormat().resolvedOptions().timeZone),
      a = R.el('p', { textContent: L('settings.help-ncmh') }),
      b = R.el(
        'p',
        {},
        L('settings.help-world') + ' ',
        R.el('a', {
          href: 'https://findahelpline.com',
          target: '_blank',
          rel: 'noopener',
          textContent: 'findahelpline.com',
        }),
      );
    return ph ? [a, b] : [b, a];
  };
  const settings = () => {
    const sw = (t, sub, v, f) => {
      const b = R.btn(v() ? 'ui.on' : 'ui.off', () => {
        f();
        b.textContent = L(v() ? 'ui.on' : 'ui.off');
        b.setAttribute('aria-pressed', !!v());
      });
      b.setAttribute('aria-pressed', !!v());
      return R.row(t, sub, b);
    };
    const inGame = $('#title').hidden,
      wipe = R.btn('settings.erase', () => {
        if (wipe.dataset.s) {
          R.restart(false);
          R.close();
          R.title();
        } else {
          wipe.dataset.s = 1;
          wipe.textContent = L('ui.sure');
        }
      });
    const sh = R.el('claude-share', {}, R.el('button', { textContent: L('ui.open') }));
    sh.hidden = true;
    R.open(
      inGame ? 'settings.paused' : 'settings.title',
      ...[
        inGame
          ? R.row(
              'settings.leave',
              'settings.leave-sub',
              R.btn(
                'settings.leave-go',
                () => {
                  R.close();
                  R.cut(R.title);
                },
                'go',
              ),
            )
          : null,
        R.row(
          'settings.language',
          '',
          R.btn(L('name'), () => {
            S.lang = R.langs[(R.langs.indexOf(S.lang) + 1) % R.langs.length];
            R.save();
            R.texts();
            if (!inGame) R.title();
            else H.tabs(!$('#tabs').hidden);
            settings();
          }),
        ),
        sw(
          'settings.sound',
          '',
          () => !S.mute,
          () => R.A.mute(!S.mute),
        ),
        sw(
          'settings.captions',
          'settings.captions-sub',
          () => S.caps,
          () => {
            S.caps = S.caps ? 0 : 1;
            R.save();
          },
        ),
        R.row(
          'settings.size',
          '',
          R.btn('settings.size.' + S.size, () => {
            S.size = (S.size + 1) % 3;
            R.save();
            R.texts();
            settings();
          }),
        ),
        sw(
          'settings.easy',
          'settings.easy-sub',
          () => S.easy,
          () => {
            S.easy = S.easy ? 0 : 1;
            R.save();
          },
        ),
        navigator.vibrate
          ? sw(
              'settings.vibration',
              '',
              () => S.buzz !== 0,
              () => {
                S.buzz = S.buzz === 0 ? 1 : 0;
                R.save();
              },
            )
          : null,
        sw(
          'settings.saver',
          'settings.saver-sub',
          () => S.low,
          () => {
            S.low = S.low ? 0 : 1;
            R.save();
            R.size();
          },
        ),
        R.row('settings.erase-all', 'settings.erase-all-sub', wipe),
        R.keys ? R.row('settings.keys', 'settings.keys-sub') : null,
        R.el('div', { className: 'li hl' }, R.el('div', {}, L('settings.help'), ...R.help())),
        sh,
      ].filter(Boolean),
    );
  };
  $('#bStart').onclick = () => {
    R.A.start();
    R.A.sfx('tap');
    start();
  };
  $('#bTree').onclick = () => {
    R.A.start();
    R.A.sfx('tap');
    R.cut(() => {
      $('#title').hidden = true;
      R.tree.studio();
    });
  };
  $('#bGames').onclick = () => {
    R.A.start();
    R.A.sfx('tap');
    games();
  };
  $('#bBook').onclick = () => {
    R.A.sfx('paper');
    R.book();
  };
  $('#bSeasons').onclick = () => {
    R.A.start();
    seasons();
  };
  $('#bNights').onclick = () => {
    R.A.start();
    nights();
  };
  $('#bSet').onclick = $('#bMenu').onclick = () => {
    R.A.start();
    settings();
  };
  $('#title').addEventListener(
    'pointerdown',
    () => {
      R.A.start();
      if (!R.A.playing()) R.A.home('title');
    },
    { once: true },
  );

  R.texts();
  R.boot();
  const land = () => {
    const t = R.tree.fromHash();
    if (t) {
      H.quit();
      R.tree.visit(t);
      return true;
    }
  };
  // the very first screen: pick a language. The browser's own language is only a suggestion.
  $('#langs').append(
    ...R.langs
      .slice()
      .sort((a, b) => (b === R.guess) - (a === R.guess))
      .map(c => {
        const b = R.el(
          'button',
          {
            className: c === R.guess ? 'go' : '',
            lang: c,
            onclick: () => {
              S.lang = c;
              R.save();
              R.A.start();
              R.A.sfx('good');
              R.texts();
              if (!land()) R.title();
            },
          },
          L('name', null, c),
          R.el('small', { textContent: L('lang.play', null, c) }),
        );
        return b;
      }),
    R.el('small', { textContent: L('lang.later') }),
  );
  if (!S.lang || !land()) R.title();
  addEventListener('hashchange', () => S.lang && land());
})();
