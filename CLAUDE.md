# Ronsole

Static Astro site of small games. See README.md for structure and the look.

- A new game is a folder in `src/games/`; don't add per-game pages or lists.
- Keep a supplied game's behaviour and art unchanged unless asked.
- Run `npm run build` after adding a game.
- The way home floats in the top left corner of every game: nothing of the game goes there (sizes under Look in README.md).
- Speed rules for games are under Speed in README.md: name every code file in the page, serve fonts from the game's folder.

## Earth Is Full (`src/games/earth-is-full/`, code in `public/games/earth-is-full/`)

- One-tap 3D launch game, plain WebGL2, no libraries, no build step.
- `rules.js` is the whole game with no graphics: ten places that loop, junk in four rarities with real odds, upgrades, difficulty. After changing it run `node docs/earth-is-full/bots.mjs`: careful play must beat mashing and doing nothing, and later places must take more tries.
- `things.js` holds every object, one function each, so the owner can swap in their own art. `docs/earth-is-full/sheet.html` shows them all (copy it into the public folder to open it).
- Backgrounds are pictures, `art/<place>.webp` (1000x1700, launch spot 47% down) and `art/<place>-wide.webp` (1700x1000). The owner can replace any of them. They were painted by the code in `docs/earth-is-full/paint/`: run `node serve.mjs` there and use the page. Moving parts (stars, snow, dust, aurora ripple) are in the `BACK` shader, set per place in `LOOK` in `main.js`.
- `scale()` in `main.js` zooms the whole game on big and very small screens, so signs and style.css only ever see a normal size. The class `big` on `<html>` replaces a width media query, and `--home` keeps the way home clear at its true size.
- Look: realistic settings, bright toys. Interface: each place is a park and you are littering in it. The signs are 3D objects in the scene (`signs.js`), with unseen real buttons over them for touch, keyboard and screen readers. The field guide is a park brochure. National Park font (OFL). Rarity uses trail signs (blue square, black diamond, two diamonds). No pills, glass or cards.
- One crash ends the run and "Try again" starts from Earth at zero. Best score and field guide stay.
- Sound: real recordings only, no synthesised effects. One mp3 per place in `sfx/`, cut positions in `packs.js` (generated). There is no backing track: launches and near misses play the place's tune. Sources and licences are in `docs/earth-is-full/sounds.md`; `docs/earth-is-full/sound/build.py` cuts them and `convert.ps1` makes the mp3s. The originals (198 MB) are not in the repo.
- Keep the whole game under 2 MB (it is 1.9).
- No menus during play: a full place moves on by itself, and upgrades are objects you launch into.
- `warm()` in `main.js` builds shapes ahead of time. Add new objects there or they stutter when they first appear.
- In `gl.js` each look (`pat`) is its own small shader. Don't merge them: as one shader the first visit took over 4 seconds. The constructor starts the ones the first screen needs, `later()` gets the rest ready while nobody is playing: before the first tap, when a place is full, after a crash. Never during play, it stutters. A new `pat` goes in one of those two lists.
- Opening the sound device can freeze the page for over a second, so `sound.ahead()` does it before the first tap. The tap only switches it on. Don't create an AudioContext in the tap.
- `gl.js` renderer, `shapes.js` shape kit, `sound.js` plays the recordings, `main.js` screen and menus.
- Don't push or publish without the owner's OK.

## Roofed! (`src/games/roofed/`, code in `public/games/roofed/`)

- One-tap volleyball on a 2D canvas, no libraries, no build step. Win a match, pick one of three rewards, train the team, play the next of 30 clubs (three stars each). Practice earns slowly between matches.
- The owner approved the match feel, the players' style and the colours. Don't change timing, shots, or how players move and look without asking.
- `match.js` ball, players and referee; `play.js` clubs, the timing ring, rewards and money; `play-ui.js` screens, input and the loop; `scene.js` the painted places; `arcade.js` the figures; `balls.js`, `sound.js`, `core.js` (save, `roofed.league`).
- After changing clubs, prices or ring timing run `node docs/roofed/balance.cjs grid`: doing nothing must never win, and reading the defence must beat smashing every ball.
- Upgrades happen only between matches. Nothing but the score and the pause button is on screen during a rally.
- Figures: one outline round the whole body, no lines inside, depth by tone. They are drawn from a sheet of ready-made parts (`doll` in `arcade.js`), three times faster than stroking them. `G.Arc.slow = 1` in the console switches to the slow way, to compare.
- The canvas gets softer by itself on slow machines and goes back if that didn't help. Check speed at a full 1920x970 window, not only at phone size.
- Signs are painted into the scenery, so the title font must load first; the game waits up to 1.2 s and repaints if it is late. Fonts (Dela Gothic One, Atkinson Hyperlegible, both OFL) are in `fonts/`, latin letters only.
- Layouts: phone, wide window, and a phone held sideways (`max-height: 560px`). Check all three. `scale()` in `play-ui.js` zooms the whole game on big and very small screens, so style.css only ever sees a normal size; `--home` and `--under` keep the way home clear at its true size.
- Music: five Komiku songs (CC0), each a calm and a loud version that must keep the same length and line up on the beat. Menus play calm, matches play loud. `SONGS` in `sound.js`.
- Sound effects and jingles: real recordings only, no tone generators. `docs/roofed/sounds.md` lists sources, licences and how to rebuild. `docs/roofed/sound/cut_audio.py` cuts them, `pack.py` joins the short ones in `audio/hits.bin` and prints their cut positions (`PACK` in `sound.js`). Ask the owner before downloading new ones.
- All players and clubs are invented. Don't add real athletes, or names that play on theirs.
- Cartridge: `node docs/roofed/cart/build.cjs`, then `python tools/ink.py roofed`.

## Stop at Ten (`src/games/stop-at-ten/`, code in `public/games/stop-at-ten/`)

- Ten rounds: stop a hidden clock at ten seconds while it cheats. `tricks.js` holds the ten tricks and everything the clock says, `main.js` runs the rounds and moves the stopwatch, `sound.js` plays the cuts.
- Every trick must work with the sound off, by touch and by keyboard. In the runaway-button rounds the button shows a letter to press when you play by keyboard.
- Round 9 tells the truth on purpose. It is left out of the average at the end.
- Pressing counts on the way down, not on release.
- Sizes in style.css follow the window with no upper limit. The words are sized by their own column (`cqw`), and on tall screens the stopwatch gives way so they never reach the way home (`--home`).
- The stopwatch is the one on the cartridge. The clock talks in short, dry lines.
- Sounds are real recordings: `docs/stop-at-ten/sounds.md`.

## Chismis (`src/games/chismis/`, code in `public/games/chismis/`)

- Gossip spreads one house along every path each turn, and you shut one window a turn. Sixty streets, opened one after the other.
- `rules.js` is the whole game with no graphics. `streets.js` is generated: `node docs/chismis/make.mjs` makes and exactly solves every street, adding `check` only tests them. Mashing must fail and thinking ahead must pay.
- `stories.js` is the gossip: seven lines a story, worse each turn. Invented people only.
- Streets are drawn tall and lie on their side in wide windows. Check phone, wide, and a phone held sideways.
- Look: a barangay at night seen from above, light only where the gossip is. Signs are painted jeepney boards. `scene.js` draws it on one canvas and only while something moves; the sparks on the paths are page elements.
- The houses are 3D renders packed in `street.webp`: `docs/chismis/art/barangay.py` (Blender), then `docs/chismis/art/pack.py`, which prints the `ART` line for `scene.js`.
- In `scene.js` only the lit part of the window is repainted (`area`) and the light map is an eighth of the size. Check speed at a full 1920x970 window.
- Cartridge: `python docs/chismis/cart.py`, then `python tools/ink.py chismis`. Sounds, pictures and licences: `docs/chismis/sounds.md`. Real recordings only.

## Thwip (`src/games/thwip/`, code in `public/games/thwip/`)

- Plays by mouse and keyboard, or by touch. The last pointer used decides which (`T.touch`), live. With a mouse nothing may look or play differently than before touch was added.
- Touch: slide the left pad to run, buttons for jump and slow, tap and hold a ring to swing. Aim help on touch is its own setting (`touchAssist`, Standard); on PC it stays off.
- Phones send no click for a second finger, so buttons used during play also listen to `touchend`.
- Panels zoom with the window (`--z`, `--vw`, `--vh`, set by `typeScale()`). Check phone, sideways phone, tablet and wide.
- After changing `thwip.js`, change the `?` part of its address in `index.html`, or browsers keep the old one.
