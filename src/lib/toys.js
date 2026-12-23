// Every folder in src/games with a meta.json is a toy. No list to maintain.
const metas = import.meta.glob('../games/*/meta.json', { eager: true, import: 'default' });
const pages = import.meta.glob('../games/*/index.html', { eager: true, query: '?raw', import: 'default' });
const components = import.meta.glob('../games/*/Game.{jsx,tsx}');

const COLORS = ['tomato', 'cobalt', 'leaf', 'sun', 'pink'];
const slugOf = (path) => path.split('/').at(-2);

export const toys = Object.entries(metas)
  .map(([path, meta]) => {
    const slug = slugOf(path);
    const html = pages[`../games/${slug}/index.html`];
    const isReact = Object.keys(components).some((p) => slugOf(p) === slug);
    for (const key of ['title', 'blurb', 'added', 'color']) {
      if (!meta[key]) throw new Error(`src/games/${slug}/meta.json is missing "${key}"`);
    }
    if (!COLORS.includes(meta.color)) {
      throw new Error(`src/games/${slug}/meta.json: color must be one of ${COLORS.join(', ')}`);
    }
    if (!html === !isReact) {
      throw new Error(`src/games/${slug} needs exactly one of index.html or Game.jsx`);
    }
    return { ...meta, slug, html };
  })
  .filter((toy) => !toy.draft || import.meta.env.DEV)
  .sort((a, b) => b.added.localeCompare(a.added));
