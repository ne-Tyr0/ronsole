// The sky over the whole town. One sheet for every place outdoors, so walking from street to street never changes it.
(() => {
  const R = window.RF,
    A = R.art,
    { Q, B, C, at, poly } = A,
    SLOW = 0.06, // how much of a step the sky moves
    LONG = 8000; // every outdoor place end to end
  const sd = (i, k = 1) => {
    const v = Math.sin(i * 91.7 + k * 217.3) * 43758.5453;
    return v - Math.floor(v);
  };
  const cloud = (c, x, y, s, k, d) =>
    at(c, x, y, s, () =>
      Q(
        c,
        'M-150 12 C-150 -8 -122 -16 -104 -8 C-100 -34 -58 -42 -40 -20 C-26 -46 26 -46 36 -18 C54 -34 88 -28 92 -6 C118 -14 148 -4 150 12 C110 20 -110 20 -150 12 Z',
        k,
        d,
      ),
    );
  const paint = (c, w) => {
    const g = c.createLinearGradient(0, 0, 0, 560);
    [
      [0, '#0a1233'],
      [0.35, '#152a63'],
      [0.7, '#37529a'],
      [1, '#8a93cc'],
    ].forEach(([k, q]) => g.addColorStop(k, q));
    c.fillStyle = g;
    c.fillRect(0, 0, w, 600);
    // a pale band of far stars across it
    for (let i = 0; i < 9; i++) {
      const x = (i / 8) * w,
        y = 190 - Math.sin((i / 8) * 3) * 120,
        q = c.createRadialGradient(x, y, 0, x, y, 170);
      q.addColorStop(0, 'rgba(170,190,255,.11)');
      q.addColorStop(1, 'rgba(170,190,255,0)');
      c.fillStyle = q;
      c.fillRect(x - 170, y - 170, 340, 340);
    }
    for (let i = 0; i < w * 0.16; i++) {
      const r = 0.5 + sd(i, 4) ** 4 * 2;
      c.globalAlpha = 0.25 + sd(i, 3) * 0.7;
      c.fillStyle = i % 7 ? '#fff' : i % 2 ? '#ffe3b8' : '#bcd4ff';
      c.beginPath();
      c.arc(sd(i, 1) * w, sd(i, 2) ** 1.3 * 380, r, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    // cloud strips, the nearer ones lighter
    for (let i = 0; i < w / 240; i++) {
      cloud(c, i * 260 + 120 + sd(i, 14) * 90, 350 + sd(i, 15) * 50, 0.7 + sd(i, 16) * 0.6, '#4a65ab', 4);
    }
    // three ridges and the lights of somewhere else
    const ridge = (y, h, k, seed) => {
      const p = new Path2D();
      p.moveTo(-10, 620);
      p.lineTo(-10, y);
      for (let x = -10, i = 0; x < w; x += 170, i++)
        p.quadraticCurveTo(x + 85, y - h * (0.5 + sd(i, seed)), x + 170, y - h * 0.4 * sd(i, seed + 1));
      p.lineTo(w + 200, 620);
      p.closePath();
      Q(c, p, k, 4);
    };
    ridge(424, 90, '#3d5796', 21);
    ridge(462, 60, '#2d4680', 31);
    for (let i = 0; i < w / 9; i++) {
      c.fillStyle = ['#ffd98a', '#ffc661', '#fff0cf'][i % 3];
      c.globalAlpha = 0.35 + sd(i, 41) * 0.6;
      c.fillRect(sd(i, 42) * w, 448 + sd(i, 43) * 40, 2, 2);
    }
    c.globalAlpha = 1;
    ridge(500, 36, '#203768', 51);
  };
  let sheet = null,
    id = '';
  R.onlost.push(() => (sheet = null));
  // where each place stands in the town, counted from the far end of the fair
  A.TOWNX = { perya: 0, shed: 1900, kalye: 3600, bahay: 5600, court: 4100, roof: 4800 };
  // fills l to r; x is where l stands in the town
  A.sky = (c, l, r, x) => {
    // as big as the screen when it can be: a copy that is not stretched costs a fraction of one that is
    const k = R.K <= 2.4 ? R.K : 0.96,
      w = Math.ceil(R.W * 1.05 + 60 + LONG * SLOW),
      key = k.toFixed(2) + w;
    if (!sheet || id !== key) {
      id = key;
      sheet = R.keep(document.createElement('canvas'));
      sheet.width = Math.ceil(w * k);
      sheet.height = Math.ceil(600 * k);
      const g = sheet.getContext('2d');
      g.setTransform(k, 0, 0, k, 0, 0);
      A.rich(k, () => paint(g, w));
    }
    const from = R.clamp(x + 700, 0, LONG) * SLOW,
      sw = Math.min(r - l, w - from);
    const at = c.getTransform();
    if (Math.abs(at.a - k) < 1e-4 && !at.b) {
      const pw = Math.min(Math.ceil(sw * k) + 1, sheet.width - Math.round(from * k));
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(
        sheet,
        Math.round(from * k),
        0,
        pw,
        sheet.height,
        Math.round(at.e + l * k),
        Math.round(at.f),
        pw,
        sheet.height,
      );
      c.restore();
    } else c.drawImage(sheet, from * k, 0, sw * k, 600 * k, l, 0, sw, 600);
    if (sw < r - l) c.drawImage(sheet, (w - 3) * k, 0, 2 * k, 600 * k, l + sw - 1, 0, r - l - sw + 1, 600);
    // over the fair it turns violet
    const mid = x + (r - l) / 2,
      v = R.clamp((2500 - mid) / 1100, 0, 1);
    if (v > 0) {
      const g = c.createLinearGradient(0, 0, 0, 600);
      g.addColorStop(0, `rgba(40,10,70,${0.5 * v})`);
      g.addColorStop(1, `rgba(196,70,150,${0.5 * v})`);
      c.fillStyle = g;
      c.fillRect(l, 0, r - l, 600);
    }
    // the moon grows a little every night
    const n = R.S.night || 1,
      m = R.clamp(0.12 + n * 0.095, 0, 1),
      mx = l + (r - l) * 0.24 - (mid - 5900) * 0.07,
      my = 138 - n * 4;
    if (mx > l - 96 && mx < r + 96) {
      A.stamp(c, 'moon' + n, mx - 96, my - 96, 192, 192, g => {
        C(g, mx, my, 31, '#fff1c4', 0);
        [
          [-9, -7, 5],
          [9, 9, 7],
          [11, -11, 3.5],
          [-4, 13, 3],
        ].forEach(([a, b, q]) => C(g, mx + a, my + b, q, '#ecd99c', 0));
        if (m < 1) {
          g.globalCompositeOperation = 'destination-out';
          C(g, mx - 64 * m, my - 3, 33, '#000', 0);
          // the dark side is only just there
          g.globalCompositeOperation = 'destination-over';
          C(g, mx, my, 31, 'rgba(60,82,150,.55)', 0);
        }
        // its halo is in the same picture
        g.globalCompositeOperation = 'destination-over';
        const q = g.createRadialGradient(mx, my, 24, mx, my, 96),
          a = 0.3 + n * 0.02;
        q.addColorStop(0, `rgba(255,241,196,${a})`);
        q.addColorStop(0.35, `rgba(255,241,196,${a * 0.4})`);
        q.addColorStop(1, 'rgba(255,241,196,0)');
        g.fillStyle = q;
        g.fillRect(mx - 96, my - 96, 192, 192);
        g.globalCompositeOperation = 'source-over';
      });
    }
  };
})();
