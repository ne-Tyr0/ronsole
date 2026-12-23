# Ronsole

Static Astro site of small games. See README.md for structure and the look.

- A new game is a folder in `src/games/`; don't add per-game pages or lists.
- Keep a supplied game's behaviour and art unchanged unless asked.
- Run `npm run build` after adding a game.

## Earth Is Full (`src/games/earth-is-full/`, code in `public/games/earth-is-full/`)

- One-tap 3D launch game, plain WebGL2, no libraries, no build step.
- `rules.js` is the whole game with no graphics: ten places that loop, junk in four rarities with real odds, upgrades, difficulty. After changing it run `node docs/earth-is-full/bots.mjs`: careful play must beat mashing and doing nothing, and later places must take more tries.
- `things.js` holds every object, one function each, so the owner can swap in their own art. `docs/earth-is-full/sheet.html` shows them all (copy it into the public folder to open it).
- Backgrounds are pictures, `art/<place>.webp` (1000x1700, launch spot 47% down) and `art/<place>-wide.webp` (1700x1000). The owner can replace any of them. They were painted by the code in `docs/earth-is-full/paint/`: run `node serve.mjs` there and use the page. Moving parts (stars, snow, dust, aurora ripple) are in the `BACK` shader, set per place in `LOOK` in `main.js`.
- Look: realistic settings, bright toys. Interface: each place is a park and you are littering in it. The signs are 3D objects in the scene (`signs.js`), with unseen real buttons over them for touch, keyboard and screen readers. The field guide is a park brochure. National Park font (OFL). Rarity uses trail signs (blue square, black diamond, two diamonds). No pills, glass or cards.
- One crash ends the run and "Try again" starts from Earth at zero. Best score and field guide stay.
- Sound: real recordings only, no synthesised effects. One mp3 per place in `sfx/`, cut positions in `packs.js` (generated). There is no backing track: launches and near misses play the place's tune. Sources and licences are in `docs/earth-is-full/sounds.md`; `docs/earth-is-full/sound/build.py` cuts them and `convert.ps1` makes the mp3s. The originals (198 MB) are not in the repo.
- Keep the whole game under 2 MB (it is 1.9).
- No menus during play: a full place moves on by itself, and upgrades are objects you launch into.
- `warm()` in `main.js` builds shapes ahead of time. Add new objects there or they stutter when they first appear.
- `gl.js` renderer, `shapes.js` shape kit, `sound.js` plays the recordings, `main.js` screen and menus.
- Don't push or publish without the owner's OK.
