// The score. "Tono ni S" is a kundiman: the first half (A) is in D minor, the second half (B) turns to D major.
// The nine nights only ever play B. The game keeps A for the ending.
(() => {
  const R = window.RF,
    Z = (R.score = {});
  const N = n => {
    const m = /^([A-G])([#b]?)(\d)$/.exec(n);
    return (
      { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] +
      (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) +
      12 * (+m[3] + 1)
    );
  };
  // chord shapes a guitarist can actually hold: bass string first
  const V = {
    D: [38, 57, 62, 66],
    'D/F#': [42, 57, 62, 66],
    G: [43, 59, 62, 67],
    A7: [45, 55, 61, 64],
    Dh: [50, 57, 62, 66],
    'B7/D#': [51, 57, 59, 66],
    Em: [40, 55, 59, 64],
    'D7/C': [48, 57, 62, 66],
    'G/B': [47, 55, 62, 67],
    'Gm/Bb': [46, 55, 62, 67],
    'D/A': [45, 57, 62, 66],
    B7: [47, 57, 63, 66],
    E7: [40, 56, 62, 64],
    Em7: [40, 55, 62, 64],
    A7s: [45, 55, 62, 64],
    'F#m7': [42, 57, 61, 64],
    Bm: [47, 54, 59, 62],
    'A/G': [43, 57, 61, 64],
    Dm: [50, 57, 62, 65],
    'Dm/C': [48, 57, 62, 65],
    'Gm/Bb2': [46, 55, 62, 67],
    Gm: [43, 55, 58, 62],
    Eo: [40, 55, 58, 62],
    'D7/F#': [42, 57, 60, 62],
    'Dm/A': [45, 57, 62, 65],
    Bb: [46, 53, 58, 62],
  };
  const A_CH = 'Dm Dm/C Gm/Bb2 A7 Dm Gm Eo A7 Dm D7/F# Gm Gm Dm/A Bb A7s:A7 Dm'.split(' '),
    B_CH = 'D D/F# G A7 Dh B7/D# Em A7 D D7/C G/B Gm/Bb D/A B7 Em7:A7 D'.split(' '),
    C_CH = 'G A/G F#m7 Bm Em7 A7s A7 D'.split(' ');
  // melody: [bar, beat, note, beats]. bar -1 is the pick-up
  const m = s =>
    s
      .trim()
      .split(/\s+/)
      .map(q => {
        const [a, b, n, d] = q.split(',');
        return [+a * 3 + +b, N(n), +d];
      });
  const A_M = m(
    '-1,2,A4,1 0,0,F5,2 0,2,E5,.5 0,2.5,D5,.5 1,0,A4,2 1,2.5,A4,.5 2,0,Bb4,1 2,1,D5,1 2,2,G5,1 3,0,F5,.5 3,.5,E5,2 4,0,D5,1.5 4,1.5,E5,.5 4,2,F5,1 5,0,G5,1 5,1,F5,.5 5,1.5,E5,.5 5,2,D5,1 6,0,E5,1 6,1,D5,.5 6,1.5,Bb4,.5 6,2,G4,1 7,0,A4,2 8,0,A5,2 8,2,G5,.5 8,2.5,F5,.5 9,0,A5,1 9,1,F#5,1 9,2,D5,1 10,0,G5,2 10,2,Bb5,1 11,0,A5,.5 11,.5,G5,1.5 11,2,D5,1 12,0,F5,1.5 12,1.5,E5,.5 12,2,D5,1 13,0,Bb4,1 13,1,D5,1 13,2,F5,1 14,0,E5,1 14,1,F5,.5 14,1.5,E5,.5 14,2,C#5,1 15,0,D5,2.6',
  );
  const B_M = m(
    '-1,2,A4,1 0,0,F#5,2 0,2,E5,.5 0,2.5,D5,.5 1,0,A4,2 1,2.5,A4,.5 2,0,B4,1 2,1,D5,1 2,2,G5,1 3,0,F#5,.5 3,.5,E5,2 4,0,D5,1.5 4,1.5,E5,.5 4,2,F#5,1 5,0,A5,2 5,2,F#5,1 6,0,G5,2 6,2,F#5,.5 6,2.5,E5,.5 7,0,C#5,1 7,1,E5,1 7,2,A4,1 8,0,A5,2 8,2,G5,.5 8,2.5,F#5,.5 9,0,A5,1 9,1,F#5,1 9,2,D5,1 10,0,B5,2 10,2,A5,.5 10,2.5,G5,.5 11,0,Bb5,1 11,1,A5,.5 11,1.5,G5,1.5 12,0,F#5,1.5 12,1.5,E5,.5 12,2,D5,1 13,0,F#5,1 13,1,B4,1 13,2,D#5,1 14,0,E5,1 14,1,F#5,.5 14,1.5,E5,.5 14,2,C#5,1 15,0,D5,2.6',
  );
  const B_CELLO = [
      'A3',
      'F#3',
      'G3',
      'G3,2 E3,1',
      'F#3',
      'D#3',
      'E3',
      'G3',
      'F#3',
      'A3',
      'G3',
      'G3',
      'A3',
      'A3,2 F#3,1',
      'G3',
      'F#3',
    ],
    A_CELLO = [
      'A3',
      'A3',
      'G3',
      'G3',
      'F3',
      'G3',
      'Bb3',
      'G3',
      'F3',
      'F#3',
      'G3',
      'Bb3',
      'A3',
      'F3',
      'G3,1.5 E3,1.5',
      'D3',
    ];
  const chords = s => s.split(':').map((n, i, a) => ({ v: V[n], at: i * 1.5, len: 3 / a.length }));
  const rnd = (a, b) => a + Math.random() * (b - a),
    pick = a => a[(Math.random() * a.length) | 0];

  // ---- players ----
  // each returns [beat, instrument, midi, beats, velocity, part, extra]
  const guitar = (o, list, b0, dens, part = 'gtr', hush = 1) => {
    let last = '',
      same = 0;
    list.forEach((s, b) => {
      const cs = chords(s),
        k = b % 8,
        t = (b0 + b) * 3,
        sw = [0.86, 0.84, 0.9, 0.8, 0.88, 0.95, 0.97, 0.74][k] * hush,
        end = b === list.length - 1;
      let st =
        end || k === 7
          ? pick(['held', 'sparse'])
          : dens < 0.4
            ? pick(['sparse', 'sparse', 'arp2', 'held'])
            : dens < 0.75
              ? pick(['arp', 'arp2', 'waltz', 'arp'])
              : pick(['arp', 'waltz', 'arp', 'arp2']);
      if (st === last && ++same > 1) {
        st = st === 'arp' ? 'arp2' : 'arp';
        same = 0;
      }
      last = st;
      cs.forEach((c, ci) => {
        const [B, x, y, z] = c.v,
          T = t + c.at,
          L = c.len,
          p = (at, n, v, d = L - at) =>
            at < L - 0.01 && o.push([T + at, 'guitar', n, Math.max(0.4, d), v * sw, part]),
          roll = (at, ns, v, sp = 0.03) => ns.forEach((n, i) => p(at + i * sp, n, v * (1 - i * 0.05)));
        if (cs.length > 1) {
          p(0, B, 0.85);
          roll(0.5, [x, y, z], 0.5);
          if (ci) p(1, y, 0.4);
          return;
        }
        if (st === 'arp') {
          p(0, B, 0.92);
          p(0.5, x, 0.42);
          p(1, y, 0.58);
          p(1.5, z, 0.66);
          p(2, y, 0.5);
          if (Math.random() < 0.8) p(2.5, x, 0.38);
        } else if (st === 'arp2') {
          p(0, B, 0.9);
          p(0.02, z, 0.5);
          p(0.5, x, 0.4);
          p(1, y, 0.55);
          p(2, z, 0.6);
          if (Math.random() < 0.5) p(2.5, y, 0.36);
        } else if (st === 'waltz') {
          p(0, B, 0.92);
          roll(1, [x, y, z], 0.52, 0.022);
          roll(2, [x, y, z], 0.42, 0.018);
        } else if (st === 'sparse') {
          p(0, B, 0.82);
          roll(1, [y, z], 0.5, 0.05);
        } else roll(0, [B, x, y, z], 0.72, 0.075);
        // a short walk into the next bass note, like a player's thumb would
        const nx = list[b + 1] && chords(list[b + 1])[0].v[0];
        if (nx && dens > 0.5 && Math.abs(nx - B) > 2 && Math.random() < 0.4)
          p(2.5, nx + (nx > B ? -2 : 2), 0.5, 0.5);
      });
    });
  };
  const melody = (o, M, b0, ins, oct = 0, vel = 0.75, part = 'mel', orn = 0.25) =>
    M.forEach(([b, n, d], i) => {
      const t = b0 * 3 + b,
        ph = ((b / 3 + 8) % 8) / 8,
        arch = 0.82 + 0.22 * Math.sin(Math.PI * Math.min(1, ph + 0.1)),
        v = vel * arch * (b % 3 === 0 ? 1.06 : 0.94) * (n > 78 ? 1.04 : 1),
        nx = M[i + 1],
        L = nx ? Math.min(d * 1.02, nx[0] - b + 0.04) : d;
      if (d >= 1.5 && Math.random() < orn)
        o.push([t - 0.13, ins, n + oct + (n % 12 === 2 || n % 12 === 9 ? -2 : -1), 0.16, v * 0.55, part]); // a small grace note leaning in
      o.push([t, ins, n + oct, L, v, part, { mel: 1 }]);
    });
  const tremolo = (o, M, b0, vel, part = 'rond') =>
    M.forEach(([b, n, d]) => {
      const t = b0 * 3 + b;
      [-1, 1].forEach(s => {
        if (d < 1) {
          o.push([t + rnd(0, 0.02), 'strum', n, d, vel * 0.8, part, { pan: s * 0.42, c: s * 5 }]);
          return;
        }
        const k = Math.round(d * rnd(6.4, 7));
        for (let i = 0; i < k; i++) {
          const u = i / k;
          o.push([
            t + ((i + rnd(-0.13, 0.13)) * d) / k,
            'strum',
            n,
            (d / k) * 1.5,
            vel * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.16))) * (i % 2 ? 0.82 : 1),
            part,
            { pan: s * 0.42, c: s * 5 },
          ]);
        }
      });
    });
  const bass = (o, list, b0, vel) =>
    list.forEach((s, b) => {
      const cs = chords(s),
        t = (b0 + b) * 3;
      cs.forEach((c, i) => {
        let n = c.v[0];
        if (n > 49) n -= 12;
        o.push([t + c.at, 'bass', n, c.len * 0.8, vel * (i ? 0.8 : 1), 'bass']);
      });
      if (cs.length === 1 && Math.random() < 0.45) {
        let f = cs[0].v[1];
        while (f > 47) f -= 12;
        o.push([t + 2, 'bass', f, 0.8, vel * 0.6, 'bass']);
      }
    });
  const line = (o, arr, b0, ins, vel, part, oct = 0) =>
    arr.forEach((s, b) => {
      let at = 0;
      s.split(' ').forEach(q => {
        const [n, d] = q.split(','),
          L = +(d || 3);
        o.push([
          (b0 + b) * 3 + at,
          ins,
          N(n) + oct,
          L * 1.03,
          vel * [0.8, 0.85, 0.95, 0.9, 0.85, 0.95, 1, 0.8][b % 8],
          part,
          { swell: 1 },
        ]);
        at += L;
      });
    });
  const comp = (o, list, b0, vel) =>
    list.forEach((s, b) => {
      const c = chords(s)[0].v,
        t = (b0 + b) * 3,
        up = c.slice(1).map(n => (n + 12 > 74 ? n : n + 12));
      if (b % 8 === 7 || b % 8 === 3) {
        [0, 1, 2, 1].forEach((k, i) =>
          o.push([
            t + 1 + i * 0.5,
            'piano',
            up[k] + (i === 3 ? 12 : 0),
            1.4,
            vel * (0.7 + i * 0.08),
            'piano',
          ]),
        );
        return;
      }
      if (Math.random() < 0.28) return;
      [1, 2].forEach(k =>
        up
          .slice(0, 2)
          .forEach((n, i) =>
            o.push([t + k + i * 0.012, 'piano', n, 0.8, vel * (k === 1 ? 0.8 : 0.62), 'piano']),
          ),
      );
    });
  const drums = (o, n, b0, p) => {
    for (let b = 0; b < n; b++) {
      const t = (b0 + b) * 3,
        h = (at, k, v) => o.push([t + at, 'perc', k, 0, v, 'perc']),
        a = () => 1 + ((Math.random() * 2) | 0);
      if (p.low) {
        h(0, 'low' + a(), 0.8 * p.low);
        if (b % 4 === 3) {
          h(2, 'slap' + a(), 0.5 * p.low);
          h(2.5, 'tap' + a(), 0.5 * p.low);
        } else {
          h(1, 'tap' + a(), 0.4 * p.low);
          h(2, 'slap' + a(), 0.34 * p.low);
        }
      }
      if (p.sh)
        for (let i = 0; i < 6; i++)
          h(i / 2, (i % 2 ? 'shu' : 'shd') + a(), p.sh * [0.75, 0.3, 0.5, 0.32, 0.55, 0.36][i]);
      if (p.tb) h(b % 2 ? 1 : 2, 'tamb', 0.3 * p.tb);
      if (p.sl) [0, 1, 2].forEach(i => h(i, 'sleigh' + a(), p.sl * [0.6, 0.34, 0.4][i]));
      if (p.cl && b % 2) {
        h(1, 'clap' + a(), 0.4 * p.cl);
        h(2, 'clap' + a(), 0.5 * p.cl);
      }
    }
  };
  // the lower voice of a duet: nearest chord tone at least a third below
  const under = (M, list) =>
    M.filter(q => q[0] >= 0).map(([b, n, d]) => {
      const c = chords(list[Math.min(15, (b / 3) | 0)])[0].v.map(q => q % 12);
      let k = n - 3;
      while (!c.includes(k % 12)) k--;
      return [b, k, d];
    });

  // ---- how each night is arranged: g guitar density, mel who sings the tune on each time round, then who else is in the room ----
  Z.ARR = {
    // tr moves the whole night to another key, so two nights in a row never sit on the same notes
    title: { bpm: 80, g: 0.55, mel: ['kalimba', '', 'guitar'], fill: 1 },
    0: { bpm: 74, g: 0.2, mel: ['', 'kalimba'], half: 1 },
    1: { bpm: 78, g: 0.5, mel: ['kalimba', 'guitar'], fill: 1 },
    2: { tr: 2, bpm: 82, g: 0.65, mel: ['guitar', 'kalimba'], fill: 1, sh: 0.4, bass: 0.5 },
    3: { tr: -2, bpm: 88, g: 0.7, mel: ['harmonica', 'guitar', 'harmonica'], bass: 0.7, sh: 0.7, low: 0.5 },
    4: { tr: 2, bpm: 92, g: 0.85, mel: ['rond', 'harmonica'], bass: 0.8, sh: 0.8, low: 0.8, tb: 0.7 },
    5: { bpm: 70, g: 0.28, mel: ['kalimba', ''], half: 1 },
    6: {
      tr: 3,
      bpm: 96,
      g: 0.8,
      mel: ['recorder', 'kalimba', 'recorder'],
      bass: 0.7,
      sh: 0.5,
      cl: 0.8,
      tb: 0.6,
    },
    7: { bpm: 90, g: 0.8, mel: ['rond', 'violin'], bass: 0.8, low: 0.8, sh: 0.7, piano: 0.6, cello: 0.5 },
    8: { tr: -2, bpm: 72, g: 0.5, mel: ['cello', 'guitar'], piano: 0.35, fill: 0 },
    9: {
      bpm: 90,
      g: 0.8,
      mel: ['violin', 'rond', 'violin'],
      duet: 1,
      bass: 0.85,
      low: 0.8,
      sh: 0.7,
      sl: 0.7,
      piano: 0.6,
      cello: 0.6,
    },
    tree: { bpm: 84, g: 0.6, mel: ['kalimba', 'violin', ''], bass: 0.5, piano: 0.4, sl: 0.35 },
  };
  const OCT = { cello: -12 },
    MV = { kalimba: 0.8, guitar: 0.95, harmonica: 0.62, recorder: 0.5, violin: 0.62, cello: 0.8, piano: 0.8 };
  const sing = (o, M, b0, who, orn) =>
    who === 'rond'
      ? tremolo(o, M, b0, 0.5)
      : who &&
        melody(
          o,
          M,
          b0,
          who,
          OCT[who] || 0,
          MV[who],
          'mel',
          who === 'kalimba' || who === 'recorder' ? 0 : orn,
        );
  const shift = (o, tr) =>
    tr ? o.map(e => (e[1] === 'perc' ? e : [e[0], e[1], e[2] + tr, ...e.slice(3)])) : o;
  // The bridge: everything drops away, one voice asks a question, then the band builds back up to the tune.
  const E_CH = 'Bm Bm G G Em7 Em7 A7s A7 Bm F#m7 G D/F# Em7 G A7s A7'.split(' '),
    E_M = m(
      '0,0,D5,2 0,2,C#5,1 1,0,B4,2.8 2,0,B4,1 2,1,D5,1 2,2,G5,1 3,0,F#5,2.6 4,0,E5,2 4,2,D5,1 5,0,B4,2.6 6,0,D5,1 6,1,E5,1 6,2,A5,1 7,0,G5,1 7,1,E5,1 7,2,C#5,1 8,0,D5,1 8,1,F#5,1 8,2,B5,1 9,0,A5,2 9,2,C#5,1 10,0,B5,2 10,2,A5,1 11,0,F#5,2 11,2,D5,1 12,0,G5,1 12,1,F#5,1 12,2,E5,1 13,0,B5,2 13,2,G5,1 14,0,A5,2.8 15,0,E5,1 15,1,G5,1 15,2,A5,1',
    );
  const bridge = (a, who) => {
    const o = [],
      late = q => q[0] >= 24;
    guitar(o, E_CH.slice(0, 8), 0, Math.min(0.3, a.g), 'gtr', 0.8);
    guitar(o, E_CH.slice(8), 8, a.g);
    const lead = who || 'kalimba';
    sing(
      o,
      E_M.filter(q => !late(q)),
      0,
      lead === 'rond' ? 'guitar' : lead,
      0.2,
    );
    sing(o, E_M.filter(late), 0, lead, 0.3);
    line(o, 'B3 B3 G3 G3 E3 G3 A3 A3'.split(' '), 0, 'cello', 0.34, 'pad');
    if (a.bass) bass(o, E_CH.slice(8), 8, a.bass);
    if (a.low || a.sh)
      for (let b = 8; b < 16; b++)
        drums(o, 1, b, { sh: 0.25 + (b - 8) * 0.09, low: b > 11 ? a.low : 0, tb: b > 11 ? a.tb : 0 });
    else for (let i = 0; i < 6; i++) o.push([42 + i * 0.5, 'perc', 'shd1', 0, 0.12 + i * 0.05, 'perc']);
    o.push([45, 'perc', 'tree', 0, 0.2, 'perc']);
    return { o, bars: 16, bpm: a.bpm, meter: 3 };
  };
  // One pass of the happy half, then the bridge, then the tune again with someone else singing it.
  // It is written fresh every time round, so it never loops exactly.
  Z.home = (key, turn) => {
    const a = Z.ARR[key],
      pass = turn >> 1;
    if (turn % 2) {
      const e = bridge(a, a.mel[(pass + 1) % a.mel.length]);
      return { ...e, o: shift(e.o, a.tr), tr: a.tr };
    }
    const o = [],
      list = B_CH,
      who = a.mel[pass % a.mel.length];
    let b = pass ? 0 : 2;
    if (!pass) guitar(o, ['Dh', 'A7s'], 0, 0.3);
    guitar(o, list, b, a.g);
    let M = B_M;
    if (a.half) M = M.filter(q => (q[0] + 3) % 24 < 13);
    if (!b) M = M.filter(q => q[0] >= 0); // there is no bar before this one for the pick-up note
    if (who) sing(o, M, b, who, 0.3);
    else if (a.fill !== 0)
      sing(
        o,
        B_M.filter(q => q[0] >= 33),
        b,
        'kalimba',
        0,
      );
    if (a.duet && who === 'violin') melody(o, under(B_M, list), b, 'violin', 0, 0.36, 'pad', 0);
    if (a.bass) bass(o, list, b, a.bass);
    if (a.piano) comp(o, list, b, a.piano);
    if (a.cello) line(o, B_CELLO, b, 'cello', a.cello, 'pad');
    if (a.low || a.sh || a.tb || a.sl || a.cl) drums(o, 16, b, pass ? a : { ...a, low: a.low, sh: a.sh });
    b += 16;
    guitar(o, C_CH, b, a.g * 0.7);
    if (a.bass) bass(o, C_CH, b, a.bass * 0.8);
    if (a.cello)
      line(o, ['B3', 'A3', 'A3', 'F#3', 'G3', 'G3', 'G3,2 E3,1', 'F#3'], b, 'cello', a.cello * 0.9, 'pad');
    if (a.sh) drums(o, 8, b, { sh: a.sh * 0.8, low: (a.low || 0) * 0.5 });
    if (a.fill)
      [
        [1, 81, 78, 76],
        [3, 74, 78, 81],
        [5, 76, 79, 83],
      ].forEach(
        ([q, ...ns]) =>
          Math.random() < 0.75 &&
          ns.forEach((n, i) => o.push([(b + q) * 3 + 1 + i * 0.5, 'kalimba', n, 1, 0.42, 'mel'])),
      );
    return { o: shift(o, a.tr), bars: b + 8, bpm: a.bpm, meter: 3, tr: a.tr };
  };

  // ---- "Ikot": for looking around the house. A question that keeps almost getting its answer. ----
  // Every room hears the same tune, but different players are in the room (see H.mix in house.js).
  const I_CH = 'Bm Bm G G Em7 F#m7 G A7s Bm Bm G G/B Em7 A7s D D'.split(' '),
    I_M = m(
      '0,0,F#5,.5 0,1,D5,.5 0,2,F#5,.5 1,0,A5,1.5 1,2,F#5,.5 2,0,G5,.5 2,1,D5,.5 2,2,G5,.5 3,0,B5,2 4,0,G5,.5 4,1,E5,.5 4,2,G5,.5 5,0,A5,1.5 5,2,E5,.5 6,0,D5,1 6,1,G5,1 6,2,B5,1 7,0,A5,2.5 8,0,F#5,.5 8,1,D5,.5 8,2,F#5,.5 9,0,B5,1.5 9,2,A5,.5 10,0,G5,.5 10,1,D5,.5 10,2,B5,.5 11,0,D6,2 12,0,B5,.5 12,1,G5,.5 12,2,E5,.5 13,0,D5,1 13,1,E5,1 13,2,A5,1 14,0,F#5,2.5',
    );
  Z.roam = (key, pass) => {
    const a = Z.ARR[key] || Z.ARR[1],
      o = [],
      calm = a.half || key === 8,
      // tune, breath, tune with an answer, breath
      k = pass % 4,
      air = k === 1 || k === 3;
    I_CH.forEach((s, b) => {
      const c = V[s],
        t = b * 3,
        lo = c[0] > 49 ? c[0] - 12 : c[0];
      o.push([t, 'bass', lo, 0.7, 0.66, 'bass']);
      if (b % 4 === 3 || Math.random() < 0.3)
        o.push([t + 2.5, 'bass', lo + (lo > 41 ? -2 : 2), 0.4, 0.4, 'bass']);
      // short plucked chords off the beat, like tiptoeing
      (air && b % 2 ? [] : [1, 2]).forEach((w, i) =>
        c.slice(2).forEach((n, j) => o.push([t + w + j * 0.02, 'guitar', n, 0.3, 0.46 - i * 0.08, 'gtr'])),
      );
      o.push([t, 'guitar', c[0], 0.6, 0.6, 'gtr']);
      const h = (w, n, v) => o.push([t + w, 'perc', n, 0, v, 'perc']);
      if (!calm || b % 2) h(1, 'tap' + (1 + (b % 2)), 0.32);
      if (!calm) {
        h(2, 'tap2', 0.22);
        h(2.5, 'rim', b % 4 === 3 ? 0.3 : 0.16);
        if (k > 1)
          [0, 0.5, 1, 1.5, 2, 2.5].forEach((w, i) => h(w, i % 2 ? 'shu1' : 'shd1', i % 2 ? 0.12 : 0.24));
      }
      // the kitchen joins in: a ladle, a lid, a cup
      if (b % 2)
        [
          [0.5, 'rim', 0.4],
          [1.5, 'tri', 0.12],
          [2, 'slap1', 0.34],
        ].forEach(([w, n, v]) => o.push([t + w, 'perc', n, 0, v, 'kit']));
      else o.push([t, 'perc', 'low1', 0, 0.5, 'kit']);
    });
    if (!air) melody(o, I_M, 0, 'kalimba', 0, 0.72, 'mel', 0);
    else {
      // only pieces of the question, with room to listen
      const from = pick([0, 8]);
      melody(
        o,
        I_M.filter(q => q[0] >= from * 3 && q[0] < from * 3 + 12),
        0,
        'kalimba',
        0,
        0.56,
        'mel',
        0,
      );
    }
    if (k === 2)
      melody(
        o,
        I_M.filter(q => q[0] >= 24).map(([b, n, d]) => [b, n - 12, d]),
        0,
        'guitar',
        0,
        0.7,
        'mel',
        0,
      );
    // held notes for outside and for the bedroom
    line(o, 'F#3 F#3 G3 G3 G3 E3 G3 E3 F#3 F#3 G3 G3 G3 E3 F#3 F#3'.split(' '), 0, 'cello', 0.36, 'pad');
    [
      [1, 'D5', 5],
      [5, 'E5', 5],
      [9, 'D5', 5],
      [13, 'C#5', 2.6],
      [14, 'D5', 4],
    ].forEach(([b, n, d]) => o.push([b * 3, 'harmonica', N(n), d, 0.42, 'air', { swell: 1 }]));
    return {
      o: shift(o, a.tr),
      bars: 16,
      bpm: { 5: 88, 8: 84 }[key] || 104 + (key % 3) * 5,
      meter: 3,
      tr: a.tr,
    };
  };

  // ---- "Dali!": for the games against the clock. Four bars at a time; R.A.heat() makes the next four faster and fuller. ----
  const q4 = s =>
    s.split(' ').map(q => {
      const [t, n, d] = q.split(',');
      return [+t, N(n), +d];
    });
  const T_SEC = {
    a: [
      'D D G A7',
      '0,A5,.5 .5,F#5,.5 1,D5,.5 1.5,F#5,.5 2,A5,1 3,B5,.5 3.5,A5,.5 4,F#5,1 5,D5,1 6,E5,.5 6.5,F#5,.5 7,D5,1 8,B5,.5 8.5,G5,.5 9,D5,.5 9.5,G5,.5 10,B5,1 11,D6,.5 11.5,B5,.5 12,A5,1 13,G5,.5 13.5,E5,.5 14,C#5,1 15,E5,1',
    ],
    z: [
      'D Bm G A7:D',
      '0,A5,.5 .5,F#5,.5 1,D5,.5 1.5,F#5,.5 2,A5,1 3,B5,.5 3.5,A5,.5 4,F#5,1 5,D5,1 6,F#5,.5 6.5,A5,.5 7,B5,1 8,D6,.5 8.5,B5,.5 9,G5,.5 9.5,B5,.5 10,D6,1 11,B5,1 12,A5,.5 12.5,G5,.5 13,E5,.5 13.5,C#5,.5 14,D5,1.5',
    ],
    b: [
      'Bm G Em7 A7',
      '0,F#5,1 1,D5,.5 1.5,F#5,.5 2,B5,1.5 3.5,A5,.5 4,G5,1 5,D5,.5 5.5,G5,.5 6,B5,2 8,E5,.5 8.5,G5,.5 9,B5,.5 9.5,G5,.5 10,E5,1 11,G5,1 12,A5,.5 12.5,B5,.5 13,A5,.5 13.5,G5,.5 14,E5,1 15,C#5,1',
    ],
    // the tight corner: repeated notes that climb and stop on the edge
    c: [
      'Em7 Em7 F#m7 A7',
      '0,E5,.5 1,E5,.5 2,G5,.5 2.5,E5,.5 4,E5,.5 5,E5,.5 6,G5,.5 6.5,B5,.5 8,F#5,.5 9,F#5,.5 10,A5,.5 10.5,C#6,.5 12,A5,.5 12.5,B5,.5 13,C#6,.5 13.5,B5,.5 14,C#6,.5 14.5,A5,.5 15,G5,.5 15.5,E5,.5',
    ],
  };
  for (const k in T_SEC) T_SEC[k] = [T_SEC[k][0].split(' '), q4(T_SEC[k][1])];
  const T_WHO = {
    untangle: ['kalimba', 96, 'guitar'],
    puto: ['harmonica', 106, 'kalimba'],
    balot: ['recorder', 108, 'kalimba'],
    sangkap: ['guitar', 112, 'recorder'],
  };
  Z.task = (key, pass) => {
    const h = Math.max(0, Math.min(1, R.A.lv || 0)),
      [who, bpm, who2] = T_WHO[key] || T_WHO.untangle,
      sec = pass ? 'azbczabz'[(pass - 1) % 8] : 'a',
      [CH, M] = T_SEC[sec],
      o = [];
    CH.forEach((s, b) =>
      s.split(':').forEach((n, i, all) => {
        const v = V[n],
          L = 4 / all.length,
          t = b * 4 + i * L;
        let f = v[1];
        while (f > 47) f -= 12;
        for (let k = 0; k < L; k += 2) {
          const lo = v[0] > 49 ? v[0] - 12 : v[0];
          o.push([t + k, 'bass', k % 4 ? f : lo, 0.8, 0.72, 'bass']);
          if (h > 0.55) o.push([t + k + 1.5, 'bass', lo, 0.4, 0.5, 'bass']);
          o.push([t + k, 'guitar', v[0], 0.8, 0.62, 'gtr']);
          v.slice(1).forEach((q, j) => {
            o.push([t + k + 1 + j * 0.014, 'guitar', q, 0.34, 0.56, 'gtr']);
            if (h > 0.3) o.push([t + k + 1.5 + (2 - j) * 0.012, 'guitar', q, 0.26, 0.36, 'gtr']);
          });
        }
      }),
    );
    for (let b = 0; b < 4; b++) {
      const p = (w, n, v) => o.push([b * 4 + w, 'perc', n, 0, v, 'perc']),
        fill = b === 3 && (sec === 'c' || h > 0.6);
      p(0, 'low1', 0.62);
      p(2, 'low2', 0.5);
      p(1, 'tap1', 0.36);
      if (!fill) p(3, 'tap2', 0.4);
      for (let i = 0; i < 8; i++)
        if (i % 2 || h > 0.2) p(i / 2, i % 2 ? 'shu1' : 'shd2', (i % 2 ? 0.2 : 0.3) + h * 0.16);
      if (h > 0.4) {
        p(1, 'clap1', 0.36 + h * 0.1);
        if (!fill) p(3, 'clap2', 0.4 + h * 0.1);
      }
      if (h > 0.75) for (let i = 0; i < 4; i++) p(i, 'sleigh' + (1 + (i % 2)), 0.3);
      if (fill) for (let i = 0; i < 8; i++) p(2 + i / 4, 'snare' + (1 + (i % 2)), 0.14 + i * 0.045);
    }
    // the band starts first; the tune comes in on the second time round
    if (pass) melody(o, M, 0, who, who === 'guitar' ? -12 : 0, MV[who] * 0.95, 'mel', 0);
    if (pass && h > 0.5)
      melody(o, M, 0, who2, who2 === 'recorder' || who2 === 'guitar' ? 0 : -0, MV[who2] * 0.6, 'rond', 0);
    if (sec === 'c') line(o, ['E3,4', 'G3,4', 'F#3,4', 'A3,4'], 0, 'cello', 0.5, 'pad');
    return {
      // line() counts in threes, so put its notes back on fours
      // and the whole band a little softer: it plays under sounds that matter
      o: o.map(e => [e[1] === 'cello' ? (e[0] / 3) * 4 : e[0], e[1], e[2], e[3], e[4] * 0.88, ...e.slice(5)]),
      bars: 4,
      bpm: bpm + h * 26,
      meter: 4,
      tight: 1,
    };
  };

  // ---- "Dahan-dahan": looking for things in the dark. Low plucked steps, long gaps, and something small answering. ----
  Z.dark = (key, pass) => {
    const h = Math.max(0, Math.min(1, R.A.lv || 0)),
      o = [],
      up = pass % 4 === 3 ? 1 : 0,
      step = (t, n, v = 0.7) => {
        o.push([t, 'guitar', n + up, 0.32, v, 'gtr']);
        if (n < 48) o.push([t, 'bass', n + up, 0.3, v * 0.8, 'bass']);
      },
      p = (t, n, v, rate) => o.push([t, 'perc', n, 0, v, 'perc', { rate: rate || 1 }]);
    [
      [0, 40],
      [1, 43],
      [2, 45],
      [2.5, 46],
      [3, 47],
      [4, 40],
      [8, 40],
      [9, 43],
      [10, 45],
      [10.5, 46],
      [11, 47],
      [11.5, 50],
      [12, 47],
      [13, 46],
      [13.5, 45],
      [14, 43],
    ].forEach(([t, n]) => step(t, n));
    const who = pick(['kalimba', 'piano']);
    pick([
      [
        [5, 76],
        [5.5, 75],
        [6, 76],
      ],
      [
        [5.5, 79],
        [6, 78],
        [6.5, 76],
      ],
      [
        [5, 71],
        [6, 75],
      ],
    ]).forEach(([t, n]) => o.push([t, who, n + up, 0.5, 0.5, 'mel']));
    if (Math.random() < 0.6) o.push([15, 'glock', 83 + up, 0.8, 0.26, 'mel']);
    else [15, 15.35].forEach(t => p(t, 'knock', 0.4));
    // the clock ticks all the way through, and a pulse gets closer with every thing found
    for (let i = 0; i < 16; i++) p(i, 'rim', i % 2 ? 0.1 : 0.16, 1.3);
    for (let b = 0; b < 4; b++) {
      p(b * 4, 'low1', 0.4 + h * 0.3, 0.6);
      p(b * 4 + 0.5, 'low2', 0.24 + h * 0.3, 0.55);
      if (h > 0.4) {
        p(b * 4 + 2, 'low1', 0.4, 0.6);
        p(b * 4 + 2.5, 'low2', 0.3, 0.55);
      }
      if (h > 0.2)
        for (let i = 0; i < 8; i++)
          p(b * 4 + i / 2, i % 2 ? 'shu1' : 'shd1', (i % 2 ? 0.1 : 0.18) + h * 0.14);
    }
    [
      [0, 52],
      [8, h > 0.6 ? 58 : 53],
    ].forEach(([t, n]) => o.push([t, 'cello', n + up, 7.6, 0.4 + h * 0.2, 'pad', { swell: 1 }]));
    if (h > 0.6)
      for (let i = 0; i < 24; i++)
        o.push([8 + i / 3, 'violin', 70 + up + (i % 2), 0.22, 0.1 + i * 0.008, 'air']);
    return { o, bars: 4, bpm: 84 + h * 24, meter: 4, tight: 1 };
  };

  // ---- the last thing you hear each night: three notes that stop before the end ----
  const LAST = [
    [69, 74, 73],
    [71, 74, 76],
    [66, 69, 73],
    [74, 73, 69],
    [69, 71, 76],
    [73, 74, 79],
    [78, 76, 73],
    [74, 78, 73],
  ];
  Z.tease = key => {
    const [a, b, c] = LAST[((key || 1) - 1) % 8];
    return {
      o: [
        [0, 'cello', 50, 5.5, 0.42, 'pad', { swell: 1 }],
        [0.5, 'bass', 38, 4, 0.5, 'bass'],
        [1, 'piano', a, 1.6, 0.5, 'mel'],
        [2, 'piano', b, 1.8, 0.56, 'mel'],
        [3.5, 'piano', c, 5, 0.46, 'mel'],
        [6, 'cello', 57, 5, 0.34, 'pad', { swell: 1 }],
        [6, 'bass', 33, 4, 0.44, 'bass'],
      ],
      bars: 4,
      bpm: 58,
      meter: 3,
      once: 1,
    };
  };
  // The half nobody had heard yet: minor, alone at the piano. Cello from the ninth bar. Then the tune they know, with a violin where S should be.
  Z.sad = pass => {
    const o = [],
      A = pass % 2 === 0,
      CH = A ? A_CH : B_CH,
      M = A ? A_M : B_M;
    CH.forEach((s, b) =>
      chords(s).forEach(c => {
        const [B, x, y, z] = c.v,
          t = b * 3 + c.at,
          L = c.len,
          lo = B > 46 ? B - 12 : B;
        o.push([t, 'piano', lo, L * 1.05, 0.55, 'piano']);
        if (L > 2) {
          o.push([t + 1, 'piano', x, 1.9, 0.34, 'piano'], [t + 1.06, 'piano', y, 1.8, 0.3, 'piano']);
          if (b % 4 !== 3) o.push([t + 2, 'piano', z > 66 ? z - 12 : z, 1, 0.28, 'piano']);
        } else o.push([t + 0.75, 'piano', y, 0.8, 0.3, 'piano']);
      }),
    );
    melody(o, M, 0, A ? 'piano' : 'violin', 0, A ? 0.82 : 0.66, 'mel', 0.15);
    if (A)
      line(
        o,
        A_CELLO.map((n, i) => (i < 8 ? '' : n)).map(n => n || 'D3,0'),
        0,
        'cello',
        0.55,
        'pad',
      );
    else {
      line(o, B_CELLO, 0, 'cello', 0.5, 'pad');
      guitar(o, B_CH, 0, 0.3, 'gtr', 0.7);
    }
    return { o: o.filter(e => e[3] > 0.1 || e[1] === 'perc'), bars: 16, bpm: A ? 60 : 66, meter: 3, rub: 1 };
  };
  Z.credits = pass => {
    const o = [];
    guitar(o, B_CH, 0, 0.5);
    melody(o, B_M, 0, pass % 2 ? 'violin' : 'guitar', 0, pass % 2 ? 0.5 : 0.9, 'mel', 0.3);
    if (pass % 2) line(o, B_CELLO, 0, 'cello', 0.4, 'pad');
    return { o, bars: 16, bpm: 74, meter: 3, rub: 0.6 };
  };
  // stops on the dominant with the leading note on top. It wants to go home and doesn't.
  Z.hang = () => ({
    o: [
      [0, 'piano', 33, 6, 0.55, 'piano'],
      [0.5, 'piano', 55, 5, 0.36, 'piano'],
      [1, 'piano', 61, 5, 0.36, 'piano'],
      [1.6, 'piano', 64, 5, 0.4, 'piano'],
      [2.4, 'piano', 76, 1, 0.6, 'mel'],
      [3.4, 'piano', 73, 6, 0.5, 'mel'],
    ],
    bars: 3,
    bpm: 54,
    meter: 3,
    once: 1,
  });
  Z.first = () => ({
    o: A_M.filter(q => q[0] < 6)
      .map(([b, n, d]) => [b + 3, 'piano', n, d * 1.2, 0.6, 'mel'])
      .concat([
        [3, 'piano', 38, 5, 0.45, 'piano'],
        [6, 'piano', 36, 5, 0.4, 'piano'],
      ]),
    bars: 4,
    bpm: 52,
    meter: 3,
    rub: 1,
    once: 1,
  });

  // ---- the videoke song: strict time, because people have to play along ----
  const VC = {
    G: [43, 59, 62, 67],
    Bm7: [47, 57, 62, 66],
    C: [48, 60, 64, 67],
    Cm: [48, 60, 63, 67],
    D: [50, 57, 62, 66],
    Em7: [40, 59, 62, 67],
    Am7: [45, 60, 64, 67],
    D7: [50, 57, 60, 66],
  };
  const VB = 'G Bm7 C Cm G Bm7 C Cm G Bm7 C Cm C D Bm7 Em7 Am7 D7 G G'.split(' ');
  const VM = {
    a: '.5,D5,.5 1,D5,.5 1.5,D5,.5 2,B4,1 3,A4,.5 3.5,G4,.5',
    b: '0,A4,1.5 1.5,B4,.5 2,F#4,1.5',
    c: '.5,E4,.5 1,G4,.5 1.5,A4,.5 2,C5,1 3,B4,.5 3.5,A4,.5',
    d: '0,G4,1.5 1.5,A4,.5 2,Eb5,1 3,D5,1',
    e: '0,E5,1 1,E5,.5 1.5,D5,.5 2,C5,1 3,E5,1',
    f: '0,F#5,1 1,F#5,.5 1.5,E5,.5 2,D5,1 3,A4,1',
    g: '0,D5,1 1,F#5,1 2,B5,1 3,A5,1',
    h: '0,G5,1.5 1.5,F#5,.5 2,E5,2',
    i: '0,E5,1 1,G5,.5 1.5,E5,.5 2,C5,1 3,C5,1',
    j: '0,D5,1 1,F#5,.5 1.5,E5,.5 2,D5,1 3,D5,1',
    k: '0,G5,3',
    l: '2,D5,.5 2.5,E5,.5 3,G5,1',
  };
  Z.VK = {
    bpm: 108,
    bars: 20,
    mel: 'abcdabcdabcdefghijkl'.split('').flatMap((k, b) =>
      VM[k].split(' ').map(q => {
        const [t, n, d] = q.split(',');
        return [b * 4 + +t, N(n), +d];
      }),
    ),
  };
  Z.videoke = () => {
    const o = [];
    Z.VK.mel.forEach(([b, n, d]) => {
      const g = b >= 32 && b < 48;
      o.push(
        [b, 'recorder', n + 12, d * 0.92, g ? 0.16 : 0.34, 'mel'],
        [b, 'fm', n, d, g ? 0.2 : 0.5, 'mel'],
      );
    });
    VB.forEach((s, b) => {
      const c = VC[s],
        t = b * 4,
        thin = b >= 8 && b < 12,
        ch = b >= 12,
        up = c.slice(1).map(n => (n < 60 ? n + 12 : n)),
        h = (at, k, v) => o.push([t + at + (at % 1 ? 0.035 : 0), 'perc', k, 0, v, 'perc']);
      (thin ? [0, 2] : [0, 1.5, 2.5, 3.5]).forEach((k, i) =>
        up.forEach((n, j) =>
          o.push([
            t + k + j * 0.01,
            'fm',
            n,
            thin ? 1.8 : i ? 0.4 : 1.2,
            (i ? 0.34 : 0.42) * (thin ? 0.8 : 1),
            'keys',
          ]),
        ),
      );
      const r = c[0] > 47 ? c[0] - 12 : c[0];
      (thin
        ? [[0, 0, 3]]
        : [
            [0, 0, 1.3],
            [1.5, 0, 0.5],
            [2, 7, 0.9],
            [3.5, 12, 0.4],
          ]
      ).forEach(([k, i, d]) => o.push([t + k, 'bass', r + i, d, k ? 0.62 : 0.8, 'bass']));
      if (thin) {
        [0, 1, 2, 3].forEach(k => h(k, k % 2 ? 'rim' : 'tap1', 0.34));
        return;
      }
      h(0, 'kick', 0.8);
      h(2.5, 'kick', 0.55);
      if (b % 4 === 3) h(3.5, 'kick', 0.5);
      h(1, 'snare' + (1 + (b % 2)), 0.5);
      h(3, 'snare' + (2 - (b % 2)), 0.56);
      for (let k = 0; k < 8; k++)
        h(
          k / 2,
          k === 7 && b % 4 === 3 ? 'hato' : 'hat' + (1 + (k % 2)),
          [0.4, 0.2, 0.34, 0.22, 0.4, 0.2, 0.34, 0.26][k],
        );
      if (b % 4 === 3 && b !== 19)
        [3, 3.25, 3.5, 3.75].forEach((k, i) => h(k, 'snare' + (1 + (i % 2)), 0.22 + i * 0.1));
      if (ch) {
        h(1, 'clap' + (1 + (b % 2)), 0.5);
        h(3, 'clap' + (2 - (b % 2)), 0.55);
        [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach((k, i) => h(k, 'shd' + (1 + (i % 2)), i % 2 ? 0.2 : 0.36));
      }
      if (b > 3)
        [
          [0, 1],
          [1, 0.6],
          [1.5, 0.5],
          [2.5, 0.6],
          [3, 0.7],
          [3.5, 0.5],
        ].forEach(([k, v], i) =>
          (i % 3 === 2 ? [...c].reverse() : c)
            .slice(i ? 1 : 0)
            .forEach((n, j) =>
              o.push([t + k + j * 0.018, 'guitar', n, i ? 0.45 : 0.9, v * 0.4 * (ch ? 1.15 : 1), 'gtr']),
            ),
        );
    });
    o.push(
      [80, 'guitar', 43, 4, 0.6, 'gtr'],
      [80.03, 'guitar', 59, 4, 0.5, 'gtr'],
      [80.06, 'guitar', 62, 4, 0.5, 'gtr'],
      [80.09, 'guitar', 67, 4, 0.5, 'gtr'],
      [80, 'kick', 0, 0, 0, 'perc'],
    );
    return { o: o.filter(e => e[1] !== 'kick'), bars: 21, bpm: Z.VK.bpm, meter: 4, tight: 1, once: 1 };
  };
})();
