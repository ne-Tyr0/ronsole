// Test helpers, loaded by hand in the browser. They overwrite the saved game, so use http://[::1]:4329, not localhost. Lets a careful bot play the real page quickly.
window.M = mess; M.freeze(true); const nap = (ms) => new Promise((r) => setTimeout(r, ms));
window.gapNow = (G) => { const R = M.R, js = G.junk.filter((j) => !j.fall).map((j) => ({ ...j })); let r = R.PAD, v = R.SPEED, m = 1e9; while (r < R.EDGE) { for (let i = 0; i < 3; i++) { v += R.BOOST / 120; r += v / 120; } for (const j of js) { R.move(G, j, 3 / 120); for (const d of G.rule.twin ? [1, -1] : [1]) m = Math.min(m, Math.hypot(j.x, j.y - d * r) - j.R - R.shipR(G)); } } return m; };
window.auto = (until, max = 3000) => { let k = 0; while (!until(M.G) && k++ < max && M.G.mode === 'play') { if (!M.fx.zoom && (!M.G.sent || (M.G.pad > .65 && gapNow(M.G) > 10))) M.press(); M.step(1 / 30, k % 6 === 0); } return [M.G.mode, M.G.n, M.G.out, M.R.words(M.G.score), M.G.combo]; };
window.get = (until, tries = 25) => { let a; do { if (M.G.mode === 'over') M.start(window.back || M.R.START); a = auto(until); } while (M.G.mode === 'over' && tries-- > 0); return a; };
window.run = (s) => { for (let i = 0; i < s * 30; i++) M.step(1 / 30, i % 6 === 0); M.step(1 / 60); };
window.go = (n, perks = {}, combo = 8, gift = false) => { M.save.tries = 0; M.save.from = { n, score: n ? 5 * 10 ** (n + 3) : 0, combo, perks, gift }; window.back = M.save.from; M.start(M.save.from); M.step(1 / 30); };
window.crashNow = () => { let k = 0; while (M.G.mode === 'play' && k++ < 6000) { M.press(); M.step(1 / 30, k % 6 === 0); } return M.G.mode; };
// Draw a few frames in real time, so page animations keep up, then stop for a picture.
window.pose = async (ms = 600) => { const t = performance.now(); while (performance.now() - t < ms) { await nap(16); M.step(1 / 60); } };
// Play place n until a few have got out, and stop for a picture.
window.look = async (n, out = 5, ms = 500, perks = {}) => { go(n, perks); for (let i = 0; i < 40 && !M.has(n); i++) await nap(50); const a = get((G) => G.out >= out && G.ships.length); await pose(ms); return a; };
