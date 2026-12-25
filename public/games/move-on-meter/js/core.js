// Core: saved state, language, canvas loop with a quality governor, input, dialogue and small UI helpers.
window.RF = (() => {
  const $ = s => document.querySelector(s);
  const KEY = 'ronfun-pasko-v2';
  const fresh = () => ({
    v: 2,
    night: 1,
    played: {},
    clues: {},
    seen: {},
    heard: {}, // lines already read, so the house never repeats itself while it still has something new
    bits: {}, // pieces of the torn photo
    hoops: 0, // balls through the ring at the court
    side: {}, // errands: 1 he is carrying it, 2 it is where it belongs
    bear: 0, // won at the fair
    parol: null,
    keep: {},
    done: 0,
    door: '',
    tree: null,
    lang: '', // empty until the player picks one on the first screen
    mute: 0,
    low: 0,
    best: {},
    ask: {},
    words: {},
    size: 0,
    easy: 0,
    caps: 1,
  });
  const S = fresh();
  try {
    Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  };
  const restart = keep => {
    const f = fresh();
    for (const k of 'lang mute low done tree door best buzz words size easy caps'.split(' ')) f[k] = S[k];
    if (!keep) {
      f.best = {};
      f.done = 0;
      f.tree = null;
      f.door = '';
      f.words = {};
    }
    Object.assign(S, f);
    save();
  };

  // ---- words: every line has a name, and js/lang/<code>.js says what it is in that language ----
  const TXT = window.RF_LANG,
    guess = (navigator.languages || [navigator.language]).some(l => /^(tl|fil)\b/i.test(l)) ? 'tl' : 'en',
    MARK = /\[([^\]:]+)(?::(\w+))?\]/g;
  const raw = (k, v, lang = S.lang || guess) => {
    const own = Object.hasOwn(TXT[lang] || {}, k) ? TXT[lang][k] : TXT.en[k];
    if (typeof own !== 'string') return String(k); // not a name, so it is already words
    return v ? own.replace(/\{(\w+)\}/g, (m, n) => (n in v ? v[n] : m)) : own;
  };
  const L = (k, v, lang) => raw(k, v, lang).replace(MARK, '$1');
  // the same line in pieces: [text, card], where card is set for a word the player can look up
  const rich = k => {
    const s = raw(k),
      out = [];
    let at = 0;
    for (const m of s.matchAll(MARK)) {
      if (m.index > at) out.push([s.slice(at, m.index)]);
      out.push([m[1], m[2] || m[1].toLowerCase()]);
      at = m.index + m[0].length;
    }
    if (at < s.length || !out.length) out.push([s.slice(at)]);
    return out;
  };
  const texts = () => {
    const d = document.documentElement;
    d.lang = S.lang || guess;
    d.style.setProperty('--ts', (R.ts = [1, 1.2, 1.4][S.size] || 1));
    document.title = L('ui.doc-title');
    document.querySelectorAll('[data-t]').forEach(e => {
      e.textContent = L(e.dataset.t);
    });
    document.querySelectorAll('[data-a]').forEach(e => e.setAttribute('aria-label', L(e.dataset.a)));
    if (goal && !$('#goal').hidden) $('#goal').textContent = L(...goal);
  };
  let goal = null;

  // ---- canvas ----
  const cv = $('#cv'),
    g = cv.getContext('2d', { alpha: false });
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const R = {
    $,
    S,
    save,
    restart,
    L,
    texts,
    langs: Object.keys(TXT),
    guess,
    ts: 1,
    g,
    W: 400,
    H: 720,
    K: 1,
    t: 0,
    scene: null,
    speed: 1,
    calm,
    onsize: [],
  };
  let trauma = 0,
    hold = 0;
  const TW = [];
  R.shake = v => {
    trauma = Math.min(1, trauma + v);
  };
  R.freeze = s => {
    if (!calm) hold = Math.max(hold, s);
  };
  // tweens: R.tw(object, {prop: to}, seconds, ease, delay)
  const back = u => 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2;
  R.ease = {
    out: u => 1 - (1 - u) ** 3,
    inout: u => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2),
    back,
    lin: u => u,
    spring: u => 1 - Math.cos(u * 11) * Math.exp(-u * 5.5),
  };
  R.tw = (o, to, sec, ease = 'out', delay = 0) =>
    new Promise(done => {
      for (let i = TW.length; i--;) if (TW[i].o === o) for (const k in to) delete TW[i].to[k];
      TW.push({ o, to: { ...to }, s: sec, e: R.ease[ease], t: -delay, from: null, done });
    });
  const tweens = dt => {
    for (let i = TW.length; i--;) {
      const w = TW[i];
      w.t += dt;
      if (w.t < 0) continue;
      if (!w.from) {
        w.from = {};
        for (const k in w.to) w.from[k] = w.o[k] || 0;
      }
      const u = Math.min(1, w.t / w.s),
        v = w.e(u);
      for (const k in w.to) w.o[k] = w.from[k] + (w.to[k] - w.from[k]) * v;
      if (u === 1) {
        TW.splice(i, 1);
        w.done();
      }
    }
  };
  let q = 2,
    last = 0,
    acc = 0,
    cnt = 0;
  const size = () => {
    const w = innerWidth,
      h = innerHeight;
    let d = Math.min(devicePixelRatio || 1, S.low ? 1 : q);
    const px = w * h * d * d,
      cap = S.low ? 8e5 : 2e6;
    if (px > cap) d *= Math.sqrt(cap / px);
    cv.width = Math.max(1, (w * d) | 0);
    cv.height = Math.max(1, (h * d) | 0);
    R.K = cv.height / 720;
    R.W = cv.width / R.K;
    R.px = 720 / h;
    R.onsize.forEach(f => f());
  };
  addEventListener('resize', size);
  R.size = size;
  // A device can throw away every painted canvas when its graphics reset (low memory, sleep, a driver restart).
  // R.keep(canvas) watches one. When it comes back empty, everything that was painted once is painted again.
  R.onlost = [];
  let lostT = 0;
  const lost = () => {
    clearTimeout(lostT);
    lostT = setTimeout(() => R.onlost.forEach(f => f()), 0);
  };
  R.keep = c => {
    c.addEventListener('contextrestored', lost);
    return c;
  };
  R.keep(cv);
  // a small picture inside the page that repaints itself after a reset
  R.pic = (w, h, paint) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
      f = () => {
        const q = c.getContext('2d');
        q.setTransform(1, 0, 0, 1, 0, 0);
        q.clearRect(0, 0, w, h);
        paint(q);
      };
    c.addEventListener('contextrestored', f);
    f();
    return c;
  };
  const loop = n => {
    requestAnimationFrame(loop);
    if (document.hidden || !R.scene) {
      last = n;
      return;
    }
    const gap = S.low || R.scene.fps === 30 ? 30 : 0;
    if (n - last < gap) return;
    const raw = n - last,
      real = Math.min(0.05, raw / 1000) * R.speed;
    last = n;
    R.t += real;
    tweens(real);
    hold = Math.max(0, hold - real);
    const dt = hold ? real * 0.06 : real;
    if (R.scene.update && $('#modal').hidden) R.scene.update(dt); // the menu pauses the game
    if (!R.scene) return;
    g.setTransform(R.K, 0, 0, R.K, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // shake: trauma decays, strength is its square, driven by smooth waves so it never buzzes
    trauma = Math.max(0, trauma - real * 1.35);
    if (trauma && !calm) {
      const k = trauma * trauma,
        t = R.t * 31;
      g.translate(
        (Math.sin(t) + Math.sin(t * 1.7 + 1)) * 5.5 * k,
        (Math.sin(t * 1.3 + 2) + Math.sin(t * 0.8)) * 4.5 * k,
      );
    }
    R.scene.draw(g);
    // if the device can't keep up, lower the resolution instead of dropping frames
    if (raw < 200) {
      acc += raw / (gap ? 42 : 23);
      if (++cnt === 60) {
        if (acc / cnt > 1 && q > 0.8) {
          q = Math.max(0.8, q - 0.4);
          size();
        }
        acc = cnt = 0;
      }
    }
  };
  R.boot = () => {
    size();
    requestAnimationFrame(loop);
  };
  R.go = sc => {
    if (R.scene && R.scene.leave) R.scene.leave();
    R.scene = sc;
    if (sc && sc.enter) sc.enter();
  };

  // ---- input, in scene coordinates ----
  const pt = e => {
    const b = cv.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * R.W, ((e.clientY - b.top) / b.height) * 720];
  };
  cv.addEventListener('pointerdown', e => {
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (x) {}
    const s = R.scene;
    if (s && s.down) s.down(...pt(e), e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    const s = R.scene;
    if (s && s.move) s.move(...pt(e), e.pointerId);
  });
  for (const n of ['pointerup', 'pointercancel'])
    cv.addEventListener(n, e => {
      const s = R.scene;
      if (s && s.up) s.up(...pt(e), e.pointerId);
    });
  // A and D work like the arrow keys, with or without caps lock
  const letter = k => (k.length === 1 ? k.toLowerCase() : k);
  R.dir = k => ({ ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 })[k] || 0;
  // the panel on top, if any: Tab stays inside it
  const top = () => ['#modal', '#how', '#res'].map($).find(e => !e.hidden);
  addEventListener('keydown', e => {
    if (e.key === 'Tab' && top()) {
      const f = [...top().querySelectorAll('button:not(:disabled),a,input,textarea')].filter(
          b => b.offsetParent,
        ),
        i = f.indexOf(document.activeElement);
      if (f.length && (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1))) {
        e.preventDefault();
        f[e.shiftKey ? f.length - 1 : 0].focus();
      }
      return;
    }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (!$('#modal').hidden) {
      if (e.key === 'Escape') R.close();
      return;
    }
    if (e.key === 'Escape' && !$('#hud').hidden && !top()) {
      $('#bMenu').click();
      return;
    }
    if (!$('#opts').hidden && !$('#dlg').hidden && /^Arrow(Up|Down)$/.test(e.key)) {
      const b = [...$('#opts').children],
        i = b.indexOf(document.activeElement);
      b[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : b.length - 1)) % b.length].focus();
      e.preventDefault();
      return;
    }
    if (!$('#dlg').hidden && (e.key === 'Enter' || e.key === ' ')) {
      if (e.target.closest && e.target.closest('#opts,.word')) return;
      e.preventDefault();
      $('#dlg').click();
      return;
    }
    if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    const s = R.scene;
    if (s && s.key && !e.ctrlKey && !e.metaKey && !e.altKey && s.key(letter(e.key), !e.repeat, e))
      e.preventDefault();
  });
  addEventListener('keyup', e => {
    const s = R.scene;
    if (s && s.keyup) s.keyup(letter(e.key), e);
  });
  // a key that is still down when the window loses focus never sends its "up"
  addEventListener('blur', () => R.scene && R.scene.keyup && R.scene.keyup('*'));

  // ---- timing ----
  R.wait = ms => new Promise(r => setTimeout(r, ms / R.speed));
  R.lerp = (a, b, k) => a + (b - a) * k;
  R.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  R.pick = a => a[(Math.random() * a.length) | 0];
  R.shuffle = a => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // ---- dialogue: say([[who, "tl|en", options, mood], ...]) resolves after the last line ----
  let adv = null;
  $('#dlg').addEventListener('click', e => {
    if (!e.target.closest('#opts') && adv) adv();
  });
  const one = (who, s, opts, mood) =>
    new Promise(done => {
      const d = $('#dlg'),
        tx = $('#txt'),
        op = $('#opts'),
        parts = rich(s),
        full = parts.map(p => p[0]).join(''),
        fresh = d.hidden || R.speaking !== who;
      let i = 0,
        tm,
        stop = false;
      d.hidden = false;
      d.classList.toggle('nar', !who);
      d.classList.toggle('pick', !!opts);
      $('#who').hidden = !who;
      $('#who').textContent = who;
      op.hidden = true;
      op.textContent = '';
      $('#nx').textContent = '';
      R.speaking = who;
      R.typing = true;
      if (R.portrait) R.portrait(who, mood);
      if (fresh) {
        const sh = d.querySelector('.sheet'),
          fc = $('#face');
        for (const e of [sh, fc]) {
          e.style.animation = 'none';
          void e.offsetWidth;
          e.style.animation = '';
        }
      }
      // words with a card are real buttons, underlined until their card has been opened
      let from = 0;
      const bits = parts.map(([t, w]) => {
        const a = from;
        from += t.length;
        if (!w) return [document.createTextNode(''), a, from];
        const b = R.el('button', { className: 'word' + (S.words[w] ? ' got' : '') });
        b.onclick = e => {
          e.stopPropagation();
          if (!stop) fin();
          b.classList.add('got');
          R.word(w);
        };
        return [b, a, from];
      });
      tx.replaceChildren(...bits.map(b => b[0]));
      const show = n =>
        bits.forEach(([e, a, z]) => {
          e.textContent = full.slice(a, Math.max(a, Math.min(z, n)));
        });
      const fin = () => {
        clearTimeout(tm);
        stop = true;
        show(full.length);
        R.typing = false;
        if (!opts) {
          $('#nx').innerHTML = '<i>▾</i>';
          $('#nx').setAttribute('aria-label', L('ui.tap-on'));
          return;
        }
        op.hidden = false;
        opts.forEach((o, k) => {
          const b = document.createElement('button');
          b.textContent = L(o);
          b.style.setProperty('--k', k);
          b.onclick = () => {
            R.A.sfx('good');
            adv = null;
            op.hidden = true;
            done(k);
          };
          op.append(b);
        });
      };
      // reveal at speaking pace: a breath at commas, a longer one at full stops, a sound on each syllable
      const step = () => {
        if (stop) return;
        const ch = full[i++];
        show(i);
        if (i >= full.length) return fin();
        if (who && /[aeiou]/i.test(ch) && !/[aeiou]/i.test(full[i] || '')) R.A.sfx('talk', who);
        tm = setTimeout(
          step,
          (/[.!?]/.test(ch) && /\s/.test(full[i]) ? 260 : ch === ',' ? 130 : 21) / R.speed,
        );
      };
      step();
      adv = () => {
        if (!stop) return fin();
        if (opts) return;
        R.A.sfx('soft');
        adv = null;
        done();
      };
    });
  R.busy = 0;
  const shut = () => {
    $('#dlg').hidden = true;
    R.speaking = null;
    R.typing = false;
  };
  R.say = async lines => {
    R.busy++;
    for (const l of lines) if (l) await one(l[0], l[1], l[2], l[3]);
    shut();
    R.busy--;
  };
  R.ask = async (who, s, opts, mood) => {
    R.busy++;
    const k = await one(who, s, opts, mood);
    shut();
    R.busy--;
    return k;
  };

  // ---- small UI ----
  R.pop = s => {
    const p = $('#pop');
    p.textContent = L(s);
    p.classList.remove('on');
    void p.offsetWidth;
    p.classList.add('on');
  };
  R.goal = (s, v) => {
    const g = $('#goal');
    goal = s ? [s, v] : null;
    if (!s) {
      g.hidden = true;
      return;
    }
    const t = L(s, v);
    if (g.hidden || g.dataset.k !== s) {
      g.style.animation = 'none';
      void g.offsetWidth;
      g.style.animation = '';
      R.A.sfx('paper');
    }
    g.dataset.k = s;
    g.hidden = false;
    if (g.textContent !== t) g.textContent = t;
  };
  R.goalWas = () => goal;
  R.goalNow = () => (goal && !$('#goal').hidden ? L(...goal) : '');
  // the meter is a string of nine lights, one for each night
  {
    const C = ['#ff4f78', '#ffb62e', '#2fbf74', '#3f9bff'],
      n = 9;
    let h = '<path d="M2 4 Q75 17 150 7 T298 4"/>';
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        x = 2 + u * 296,
        y =
          u < 0.5
            ? 4 + Math.sin(u * 2 * Math.PI) * 6 + u * 6
            : 7 - Math.sin((u - 0.5) * 2 * Math.PI) * 5.5 - (u - 0.5) * 6;
      h += `<ellipse cx="${x.toFixed(1)}" cy="${(y + 9.5).toFixed(1)}" rx="5.4" ry="7.6" style="--c:${C[i % 4]}"/>`;
    }
    $('#bulbs').innerHTML = h;
  }
  // a sound that matters, in words, for anyone who can't hear it
  let capT = 0;
  R.caption = k => {
    if (!S.caps) return;
    const e = $('#sub');
    clearTimeout(capT);
    e.textContent = L(k);
    e.hidden = false;
    capT = setTimeout(() => (e.hidden = true), 2400 / R.speed);
  };
  let mv = 0;
  R.meter = v => {
    const k = v >= 99 ? 9 : Math.round(v / 11.1),
      e = $('#bulbs').querySelectorAll('ellipse');
    e.forEach((b, i) => {
      b.classList.toggle('new', i < k && !b.classList.contains('on') && v > mv);
      b.classList.toggle('on', i < k);
    });
    mv = v;
    $('#mV').textContent = v + '%';
  };
  const keys = matchMedia('(hover:hover) and (pointer:fine)').matches;
  R.keys = keys;
  R.how = (t, p, b, k) =>
    new Promise(r => {
      $('#hK').hidden = !(k && keys);
      if (k) $('#hK').textContent = L(k);
      $('#hT').textContent = L(t);
      $('#hP').textContent = L(p);
      $('#hB').textContent = L(b || 'ui.start');
      $('#how').hidden = false;
      $('#hB').focus({ preventScroll: true });
      $('#hB').onclick = () => {
        R.A.sfx('tap');
        $('#how').hidden = true;
        r();
      };
    });
  R.el = (tag, props, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids.filter(k => k != null));
    return e;
  };
  let prev = null;
  R.open = (t, ...kids) => {
    prev = prev || document.activeElement;
    $('#oT').textContent = L(t);
    $('#oB').replaceChildren(...kids);
    $('#modal').hidden = false;
    $('#modal .sheet').scrollTop = 0;
    $('#oX').focus({ preventScroll: true });
  };
  R.close = () => {
    $('#modal').hidden = true;
    if (prev && prev.focus) prev.focus({ preventScroll: true });
    prev = null;
  };
  $('#oX').onclick = () => R.close();
  $('#modal').addEventListener('click', e => {
    if (e.target === $('#modal')) R.close();
  });
  R.row = (t, sub, btn) =>
    R.el(
      'div',
      { className: 'li' },
      R.el('div', {}, L(t), sub ? R.el('small', { textContent: L(sub) }) : null),
      btn || null,
    );
  R.btn = (t, fn, cls) =>
    R.el('button', {
      textContent: L(t),
      onclick: () => {
        R.A.sfx('tap');
        fn();
      },
      className: cls || '',
    });
  R.hud = on => {
    $('#hud').hidden = !on;
    $('#hud').classList.remove('up');
  };
  R.hudUp = v => $('#hud').classList.toggle('up', !!v);
  return R;
})();
