// Every folder in src/games with a meta.json is a cartridge. No list to maintain.
const metas = import.meta.glob('../games/*/meta.json', { eager: true, import: 'default' });
const pages = import.meta.glob('../games/*/index.html', { eager: true, query: '?raw', import: 'default' });
const labels = import.meta.glob('../games/*/label.svg', { eager: true, query: '?raw', import: 'default' });
const carts = import.meta.glob('../games/*/cart.svg', { eager: true, query: '?raw', import: 'default' });
const previews = import.meta.glob('../games/*/preview.webm', { eager: true, query: '?url', import: 'default' });
const components = import.meta.glob('../games/*/Game.{jsx,tsx}');

const slugOf = (path) => path.split('/').at(-2);

export const toys = Object.entries(metas)
  .map(([path, meta]) => {
    const slug = slugOf(path);
    const fail = (why) => { throw new Error(`src/games/${slug}: ${why}`); };
    const html = pages[`../games/${slug}/index.html`];
    const isReact = Object.keys(components).some((p) => slugOf(p) === slug);
    for (const key of ['title', 'blurb', 'added', 'color']) {
      if (!meta[key]) fail(`meta.json is missing "${key}"`);
    }
    if (!/^#[0-9a-f]{6}$/i.test(meta.color)) fail('color must be a hex colour like "#3158ec"');
    if (previews[`../games/${slug}/preview.webm`] && meta.screen?.length !== 4) fail('preview.webm needs "screen": [x, y, width, height], where it plays on cart.svg');
    if (html && isReact) fail('use index.html or Game.jsx, not both');
    if (!html && !isReact) fail('add index.html or Game.jsx');
    return { ...meta, slug, html, isReact, label: labels[`../games/${slug}/label.svg`], cart: carts[`../games/${slug}/cart.svg`], preview: previews[`../games/${slug}/preview.webm`] };
  })
  .filter((toy) => !toy.draft || import.meta.env.DEV)
  .sort((a, b) => b.added.localeCompare(a.added));
