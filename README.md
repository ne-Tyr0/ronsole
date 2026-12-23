# Ronsole

A static site of small games, shown as cartridges on a shelf. Astro, with React only on pages that need it.
Ron + console. The name, tagline and highlighted letters live in `src/site.js`, and the flip board follows.

```
npm install
npm run dev      # http://localhost:4321/ronsole/
npm run build    # static files in dist/
```

## Add a game

Make a folder `src/games/<slug>/` (the slug becomes the URL: `/play/<slug>`) with a `meta.json`:

```json
{ "title": "My Game", "blurb": "One sentence.", "added": "2026-12-23", "color": "#3158ec" }
```

`color` is the plastic of the cartridge, any hex. Pick a bright or mid tone. Add `"draft": true` to show it only in `npm run dev`.

Then add the game, one of:

| You have | Save it as | Notes |
|---|---|---|
| A single HTML file | `index.html` | Runs in its own frame, so its styles can't clash with the site. No edits needed. |
| A React component | `Game.jsx` or `Game.tsx` | Needs a default export. Install any extra packages it imports. Tailwind is not set up. |

And its label art, `label.svg`, with a `0 0 200 140` view box. Don't use ids inside it. For movement on hover, put one of these
classes on a group: `a-turn`, `a-spin`, `a-rain`, `a-left`, `a-right`, `a-sway`, `a-shake`, `a-draw`, `a-lit` (see `global.css`).
Without a label the cartridge is plain plastic with its title.

For gameplay on hover, add `preview.webm`: silent, a few seconds, 480 by 336 (the label's shape at twice its size), under 1 MB.
It loops over the label while the pointer or keyboard focus is on the cartridge and is not downloaded before that.

Images and sounds too big to inline go in `public/games/<slug>/`, referenced as `/games/<slug>/file.png`.

## Sample cartridges

Games with `"sample": true` are placeholders with no game behind them. Turn a sample into a real one by adding the game file
and deleting that line. `showSamples` in `src/site.js` hides or shows the rest.

## Layout

```
src/
  games/<slug>/     one folder per game: meta.json, label.svg, the game
  parts/            loose parts in the tray (drop in another SVG to add one)
  lib/toys.js       finds and checks the games
  pages/            home, /play/<slug>, /embed/<slug>.html, 404
  components/       cartridge, shelf, flip board, parts tray, light switch, React loader
  scripts/          flip board and parts tray behaviour
  styles/global.css colours, type, spacing, hover motion
design/             the vibe test the look came from
```

## Look

- The site is neutral and follows the system theme: off-black or off-white. The Lights switch overrides it. Colour only comes from the games.
- Cartridges sit in slots. Hover lifts one so its pins show and its label moves; pressing pushes it in.
- The flip board flips to the games' colours when touched. The same discs dissolve the shelf into the parts tray.
- Faint scanlines over the site, never over a running game.
- One typeface: Archivo, wide and heavy for titles.
- On a game page the game fills the screen; everything else sits below it.

## Publishing

A push to `main` builds the site and puts it on GitHub Pages at https://ne-tyr0.github.io/ronsole/ (`.github/workflows/pages.yml`).

## Before moving to a domain

- Register a domain, then set `site` and delete `base` in `astro.config.mjs`. Until then every link starts with `base` from `src/site.js`.
- Samples show only in `npm run dev` (`showSamples` in `src/site.js`).
- A game's share picture is `"image": "games/<slug>/share.png"` in its `meta.json`, 1200 by 630. The home page has none yet, and there is no sitemap.
