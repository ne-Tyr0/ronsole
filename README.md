# Odd Drawer

A static site of small games and toys. Astro, with React only on pages that need it.
"Odd Drawer" is a working name: change it in `src/site.js`.

```
npm install
npm run dev      # http://localhost:4321
npm run build    # static files in dist/
```

## Add a game

Make a folder `src/games/<slug>/` (the slug becomes the URL: `/play/<slug>`) with a `meta.json`:

```json
{ "title": "My Game", "blurb": "One sentence.", "added": "2026-12-23", "color": "sun" }
```

`color` is `tomato`, `cobalt`, `leaf`, `sun` or `pink`. Add `"draft": true` to show it only in `npm run dev`.

Then add the game, one of:

| You have | Save it as | Notes |
|---|---|---|
| A single HTML file | `index.html` | Runs in its own frame, so its styles can't clash with the site. No edits needed. |
| A React component | `Game.jsx` or `Game.tsx` | Needs a default export. Install any extra packages it imports. Tailwind is not set up. |

Images and sounds too big to inline go in `public/games/<slug>/`, referenced as `/games/<slug>/file.png`.

The homepage, game page and newest-first order update on their own. A broken `meta.json` fails the build with a message.

## Layout

```
src/
  games/<slug>/     one folder per game
  lib/toys.js       finds and checks the games
  pages/            home, /play/<slug>, /embed/<slug>.html, 404
  layouts/          shared <head>
  components/       tile, React loader
  styles/global.css colours, type, spacing
```

## Look

- The page is quiet (cool off-white, near-black text); each game owns one loud colour.
- One typeface: Bricolage Grotesque, served from the site.
- The newest game gets a full-width tile.
- On a game page the game fills the screen; everything else sits below it.
- Copy is short and plain. No accounts, pop-ups or ads in the way of playing.

## Before launch

- Pick the real name and domain, then set `site` in `astro.config.mjs`.
- Add a share image (Open Graph) and a sitemap.
