// Light. Every place has a small picture of how much light falls where, one dot for every 8 units. It is stretched over
// the scene and multiplied, so a lamp costs the same as no lamp. People ask it for the colour of the spot they stand on.
(() => {
  const R = window.RF,
    A = R.art,
    N = 8;
  const maps = {};
  R.onlost.push(() => {
    for (const k in maps) maps[k].id = '';
  });
  // spec: x0, w: the part of the world it covers. amb: [[from, to, [r, g, b]], ...] the light that is everywhere
  // lamps: { x, y, r, k: [r, g, b], in: [from, to], sy } where in keeps it inside one room
  A.light = (name, id, spec) => {
    let m = maps[name];
    if (m && m.id === id) return name === 'house' ? (A.light.last = m) : m;
    const s = typeof spec === 'function' ? spec() : spec;
    if (!m) m = maps[name] = { cv: R.keep(document.createElement('canvas')) };
    Object.assign(m, s, { id, tints: {} });
    const c = m.cv,
      w = Math.ceil(s.w / N),
      h = 90;
    if (c.width !== w) {
      c.width = w;
      c.height = h;
    }
    const g = c.getContext('2d');
    g.setTransform(1 / N, 0, 0, 1 / N, -s.x0 / N, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgb(${s.amb[0][2]})`;
    g.fillRect(s.x0, 0, s.w + N, 720);
    s.amb.forEach(([a, b, k]) => {
      const q = g.createLinearGradient(0, 0, 0, 720),
        f = n => `rgb(${k.map(v => Math.round(Math.min(255, v * n)))})`;
      q.addColorStop(0, f(0.72));
      q.addColorStop(0.5, f(1));
      q.addColorStop(1, f(0.82));
      g.fillStyle = q;
      g.fillRect(a, 0, b - a, 720);
    });
    g.globalCompositeOperation = 'lighter';
    s.lamps.forEach(l => {
      g.save();
      if (l.in) {
        g.beginPath();
        g.rect(l.in[0], 0, l.in[1] - l.in[0], 720);
        g.clip();
      }
      g.translate(l.x, l.y);
      g.scale(1, l.sy || 1);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, l.r),
        f = a => `rgba(${l.k},${a})`;
      q.addColorStop(0, f(1));
      q.addColorStop(0.25, f(0.74));
      q.addColorStop(0.55, f(0.3));
      q.addColorStop(1, f(0));
      g.fillStyle = q;
      g.fillRect(-l.r, -l.r, l.r * 2, l.r * 2);
      g.restore();
    });
    // how bright one spot is, without reading the picture back
    m.at = (x, y) => {
      const a = s.amb.find(q => x >= q[0] && x < q[1]) || s.amb[0],
        v = a[2].slice();
      s.lamps.forEach(l => {
        if (l.in && (x < l.in[0] || x > l.in[1])) return;
        const d = Math.hypot(x - l.x, (y - l.y) / (l.sy || 1)) / l.r;
        if (d >= 1) return;
        const f =
          d < 0.25 ? 1 - d * 1.04 : d < 0.55 ? 0.74 - (d - 0.25) * 1.467 : 0.3 * (1 - (d - 0.55) / 0.45);
        for (let i = 0; i < 3; i++) v[i] += l.k[i] * f;
      });
      return v;
    };
    // the same as a tint for people: brighter than the wall behind them, so they always stand out, in steps so it can be kept
    m.tint = (x, y, gray = 0) => {
      const v = m.at(x, y).map(n => Math.min(15, Math.round((Math.min(255, n) * 0.72 + 74) / 17))),
        k = v.join() + '/' + ((gray * 8) | 0);
      return (
        m.tints[k] ||
        (m.tints[k] = {
          id: 'l' + k,
          v: v.map(n => n * 17),
          g: gray,
        })
      );
    };
    if (name === 'house') A.light.last = m;
    return m;
  };
  // lay the light over what is already painted, from l to r
  A.shine = (c, m, l, r) => {
    const a = Math.max(l, m.x0),
      b = Math.min(r, m.x0 + m.w);
    if (b <= a) return;
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.imageSmoothingQuality = 'high';
    // from the middle of one dot to the middle of the next, so the edge never shows
    c.drawImage(m.cv, (a - m.x0) / N, 0, (b - a) / N, 90, a, 0, b - a, 720);
    c.restore();
  };
})();
