// Draws the toy TV around a screen of any shape, in the same wobbly line as the wordmark.
// The screen has the proportions of the window, so it can grow into it: wide on a laptop, tall on a phone.
const AIR = 110; // room around the body for its ears, feet and shadow
const wordmark = document.querySelector('.top .wordmark');

function loop(points) {
  const n = points.length, f = (v) => v.toFixed(1);
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  points.forEach((p1, i) => {
    const [p0, p2, p3] = [points[(i + n - 1) % n], points[(i + 1) % n], points[(i + 2) % n]];
    const t = 0.166;
    d += `C${f(p1[0] + (p2[0] - p0[0]) * t)} ${f(p1[1] + (p2[1] - p0[1]) * t)} ${f(p2[0] - (p3[0] - p1[0]) * t)} ${f(p2[1] - (p3[1] - p1[1]) * t)} ${f(p2[0])} ${f(p2[1])}`;
  });
  return `${d}z`;
}

// A rounded box by an unsteady hand. The same seed always gives the same box.
function box(x, y, w, h, r, seed, shake = 1.7) {
  let s = seed * 9301 + 49297;
  const wob = () => { s = (s * 9301 + 49297) % 233280; return (s / 233280 - 0.5) * 2 * shake; };
  const points = [];
  const side = (x1, y1, x2, y2) => {
    const steps = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 90));
    for (let i = 0; i <= steps; i++) points.push([x1 + ((x2 - x1) * i) / steps + wob(), y1 + ((y2 - y1) * i) / steps + wob()]);
  };
  const corner = (cx, cy, from) => { for (const a of [30, 60]) { const t = ((from + a) * Math.PI) / 180; points.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } };
  side(x + r, y, x + w - r, y); corner(x + w - r, y + r, -90);
  side(x + w, y + r, x + w, y + h - r); corner(x + w - r, y + h - r, 0);
  side(x + w - r, y + h, x + r, y + h); corner(x + r, y + h - r, 90);
  side(x, y + h - r, x, y + r); corner(x + r, y + r, 180);
  return loop(points);
}

// Where everything goes, in window pixels. The cartridge's place is where it ends up, sunk into the slot.
export function plan(W, H) {
  const sh = Math.min(H * 0.42, 400, W * 0.6 * (H / W));
  const sw = sh * (W / H);
  const side = Math.max(24, Math.min(40, sw * 0.07));
  const brow = 26, chin = Math.max(62, Math.min(84, sh * 0.23)), lip = 13;
  const bw = sw + side * 2, bh = brow + sh + chin;
  const cw = Math.min(sh * 0.62, bw * 0.7, 240);
  const shown = cw * (248 / 240); // the rest of the cartridge is inside the machine
  const bx = (W - bw) / 2, by = (H - (shown + lip + bh + 16)) / 2 + shown + lip;
  return { W, H, sw, sh, sx: bx + side, sy: by + brow, s: sw / W, bw, bh, bx, by, brow, chin, side, lip, cw, cx: (W - cw) / 2, cy: by - lip - shown };
}

export function machine(p, color) {
  const { bw, bh, sw, sh, brow, chin, side, lip, cw } = p;
  const mw = cw * 1.12, mx = (bw - mw) / 2; // the mouth
  const base = brow + sh + 12, room = chin - 14, mid = base + room / 2 - 1;
  const logo = Math.min(bw * 0.42, room * 2.7);
  const knob = Math.min(19, room * 0.33);
  const holes = [];
  const from = side + logo + 26, to = bw - side - knob * 2 - 62;
  for (let x = from; x < to; x += 13) for (const y of [-13, 0, 13]) holes.push(`<circle class="none" cx="${x}" cy="${mid + y}" r="3.2" fill="var(--ink)"/>`);
  const svg = (inner) => {
    const el = document.createElement('div');
    el.innerHTML = `<svg class="machine" width="${bw + AIR * 2}" height="${bh + AIR * 2}" viewBox="${-AIR} ${-AIR} ${bw + AIR * 2} ${bh + AIR * 2}" style="left:${p.bx - AIR}px;top:${p.by - AIR}px" aria-hidden="true">${inner}</svg>`;
    return el.firstChild;
  };
  const body = box(0, 0, bw, bh, 34, 3);
  const ear = Math.min(92, bw * 0.16);
  const back = svg(`
    ${bw > 330 ? `<path d="M${bw - 74} 4C${bw - 62} -30 ${bw - 48} -${ear * 0.7} ${bw - 30} -${ear}" fill="none"/><circle cx="${bw - 29}" cy="-${ear + 5}" r="8" fill="var(--body)"/>
    <path d="M74 4C66 -24 52 -${ear * 0.55} 38 -${ear * 0.78}" fill="none"/><circle cx="36" cy="-${ear * 0.78 + 5}" r="8" fill="var(--body)"/>` : ''}
    <path d="${box(mx, -lip - 12, mw, 40, 9, 5, 1)}" fill="#0c0c0c"/>`);
  const front = svg(`
    <path class="none" d="${box(12, 16, bw, bh + 8, 34, 3)}" fill="var(--shade)"/>
    <path d="${box(bw * 0.13, bh - 12, 62, 28, 8, 7, 1)}" fill="var(--side)"/><path d="${box(bw * 0.87 - 62, bh - 12, 62, 28, 8, 8, 1)}" fill="var(--side)"/>
    <path d="${body}" fill="var(--side)"/>
    <path class="none" d="${box(3, 3, bw - 6, bh - 14, 31, 3)}" fill="var(--body)"/>
    <path d="${box(mx, -lip, mw, lip + 12, 7, 6, 1)}" fill="var(--body)"/><path class="none" d="${box(mx + 4, 2, mw - 8, 14, 3, 6, 0.4)}" fill="var(--body)"/>
    <path d="${box(side - 11, brow - 11, sw + 22, sh + 22, 20, 11, 1.4)}" fill="#0c0c0c"/>
    ${holes.join('')}
    <circle class="none lamp" cx="${bw > 330 ? bw - side - knob * 2 - 24 : (side + logo + bw - side - knob * 2) / 2}" cy="${mid}" r="6.500" fill="${color}"/>
    <circle cx="${bw - side - knob}" cy="${mid}" r="${knob}" fill="var(--ground)"/><path d="M${bw - side - knob} ${mid - 3}L${bw - side - knob + 5} ${mid - knob + 5}"/>`);
  const name = wordmark.cloneNode(true);
  name.setAttribute('x', side - 2);
  name.setAttribute('y', mid - logo * 0.139);
  name.setAttribute('width', logo);
  name.setAttribute('height', logo * 0.278);
  name.style.cssText = `width:${logo}px;height:${logo * 0.278}px`;
  front.append(name);
  return { back, front };
}
