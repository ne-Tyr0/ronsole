# Ronsole

A static site of small games, shown as cartridges on a table. Astro, with React only on pages that need it.
Ron + console. The name and tagline live in `src/site.js`.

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

And its cartridge, `cart.svg`. This is where a game gets its own look: shape, material, lettering, all of it.

- View box `0 0 240 300`. The body ends at y 262; below that are the pins, which go into the console.
- Draw the game's name in the game's own typeface, as paths. Keep it readable at 150 px wide. Don't use ids.
- Then run `python tools/ink.py <slug>`: it draws the inked outline and the shadow. Run it again whenever the art changes.
- For movement on hover, put a class on a group: `a-lit` (lights up; stagger with `transition-delay`), `a-sway`, `c-press` (a button
  going down), `c-lift` (rises), `c-hand` (spins), `c-ring` (blinks), and the pair `c-off` / `c-on` (swaps one for the other).
- Without a `cart.svg` the game gets a plain cartridge in its `color`, with `label.svg` (`0 0 200 140`) on it if there is one.

For a best score on the cartridge, add `best.js`: its default export reads the game's own save from `localStorage` and returns a
few words (`Best 1.2K`), or nothing. The days-in-a-row streak under it needs no file.

For gameplay on hover, add `preview.webm` (silent, a few seconds, under 1 MB) and say where it plays on the cartridge with
`"screen": [x, y, width, height]` in `meta.json`. It is not downloaded before the pointer or keyboard focus gets there.

`"bar": "#0a1230"` in `meta.json` is the colour of the strip above the game that holds the Ronsole home button. Match the top of the game.

Images and sounds too big to inline go in `public/games/<slug>/`, referenced as `/games/<slug>/file.png`.

## Layout

```
src/
  games/<slug>/     one folder per game: meta.json, cart.svg, the game
  parts/            loose parts in the tray (drop in another SVG to add one)
  lib/toys.js       finds and checks the games
  pages/            home, /play/<slug>, /embed/<slug>.html, 404
  components/       cartridge, stage (a game filling the window), wordmark, light, flip board, parts tray, React loader
  scripts/          the show, the toy TV, the dots, previews, flip board, parts tray
  styles/global.css colours, type, spacing, hover motion
design/             the vibe test the look came from
```

## Look

- The home page is a table with cartridges lying on it. Nothing else is on it but the name, the light and the dots.
- A cartridge you have played wears a paper sticker: your best and your streak (`src/scripts/scores.js`). A new visitor's table is bare.
- Black, white and grey only, following the system theme. The bulb overrides it. All colour comes from the games.
- Everything on the table is drawn in the same wobbly ink as the wordmark (`src/components/Wordmark.astro`). Each cartridge is its
  own object and gets that outline from `tools/ink.py`.
- Picking a game: the others leave, a toy TV comes up and bites the cartridge, and its screen grows into the game. Any key or tap
  skips it, and it is quicker from the second time on. Home plays it backwards. `src/scripts/play.js` runs it and
  `src/scripts/machine.js` draws the TV around a screen shaped like the window.
- The address changes to the game's own page, `/play/<slug>/`. A shared link or a refresh opens that page without the show.
- A game's `blurb` shows on hover, and always on touch screens. Keep it under 60 characters.
- The dots behind everything ripple from the cartridge under the pointer (`src/scripts/field.js`).
- The wordmark floats in the top left corner of every game and goes home. There is no bar. Games keep that corner free: 150 by 52 px,
  or 120 by 44 px in windows under 700 wide or 560 high. What a game had there sits under it or beside it.
- The loose parts you can throw live on the 404 page.
- One typeface for the site: Archivo.

## Speed

- Hovering or touching a cartridge fetches the game's page and every script, style and font that page names. A game whose code
  loads more code should name those files too, with `<link rel="modulepreload">` or `<link rel="preload">`.
- The TV shows a game as soon as it has drawn something, not when its last file is in.
- `tools/squeeze.mjs` shrinks the games' scripts and styles in `dist` after a build. The sources stay as written.
- Games serve their own fonts. Waiting for Google's cost Roofed! seconds on a first visit.
- Opening the speakers can freeze the page for over a second. Never make an `AudioContext` in the first tap: make it when the game loads,
  without a device where the browser can, and let the tap only start it. `ahead()` in Earth Is Full's `sound.js` shows how.

## Publishing

A push to `main` builds the site and puts it on GitHub Pages at https://ne-tyr0.github.io/ronsole/ (`.github/workflows/pages.yml`).

## Before moving to a domain

- Register a domain, then set `site` and delete `base` in `astro.config.mjs`. Until then every link starts with `base` from `src/site.js`.
- A game's share picture is `"image": "games/<slug>/share.png"` in its `meta.json`, 1200 by 630. The home page has none yet, and there is no sitemap.
