// The sticker on a cartridge: your best in that game, and how many days in a row you've played it.
// All of it is read from this browser's storage. Nothing is sent anywhere.
const bests = import.meta.glob('../games/*/best.js', { eager: true, import: 'default' });

const day = (back) => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString('sv'); };
// The game's page writes this: see pages/embed/[slug].html.js
const streak = (slug) => {
  const [last, n] = JSON.parse(localStorage.getItem(`ronsole.played.${slug}`)) ?? [];
  return (last === day(0) || last === day(1)) && `${n} day streak`;
};
// A save that can't be read costs its line, not the page
const safely = (read) => { try { return read(); } catch { return ''; } };

const paint = () => {
  for (const game of document.querySelectorAll('.home .game')) {
    const slug = game.dataset.slug;
    const lines = [safely(() => bests[`../games/${slug}/best.js`]?.()), safely(() => streak(slug))].filter(Boolean);
    const sticker = game.querySelector('.sticker');
    sticker.replaceChildren(...lines.map((textContent) => Object.assign(document.createElement('span'), { textContent })));
    sticker.hidden = !lines.length;
    game.querySelector('.said').textContent = lines.join(', ');
  }
};

paint();
addEventListener('storage', paint); // the game, in its frame, has saved something
addEventListener('pageshow', paint); // back on this page by the back button
