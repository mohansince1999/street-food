# Street Food Web

**Live:** https://mohansince1999.github.io/street-food/

A scroll-driven site for a pasta house: six plates, each with its own colour and story, served on one turning board. Rebuilt from a screen recording of the design; the plates, ingredients and dining-room photograph were cut out of that recording.

## Run it

Needs Node 20.19 or newer.

```bash
npm install
npm run dev
```

The dev server runs on `http://127.0.0.1:5177`.

```bash
npm run build     # production build into dist/
npm run preview   # serve the build locally
```

The build uses relative paths, so `dist/` can be hosted from any folder.

```bash
npm run deploy    # build, then publish dist/ to the gh-pages branch (the live site)
```

## What is on the page

| Section | What it does |
| --- | --- |
| Hero | Six worlds on a turning board. Scrolling turns it; each stop swaps the giant word, the colours (paint runs down the screen), the copy, the price and the floating ingredients. Tabs, arrows and dragging sideways go to the same stops. |
| La collezione | An intro, then one full-screen panel per plate. Each panel sticks while the next slides up over it. |
| La sala | The dining-room photograph settles as you arrive, the title wipes in, and plates slide along the pass. |
| La tavola | Four numbers count up and the big board turns under its six plates as you scroll. |
| Prenota | Booking form and the practical details. |
| Footer | The wordmark rises into place with a few ingredients drifting past. |

A loader (a turning painted plate) covers the page until the fonts and the six plates are in.

## Structure

```
index.html              markup for every section, plus the inline loader
src/
  main.js               entry: fonts, styles, then each section sets itself up
  data/
    worlds.js           the six pasta worlds: copy, colours, price, ingredients, floats
    site.js             numbers, opening hours, contact details
  lib/
    dom.js              query helpers, small maths helpers, motion preferences
    motion.js           Eased: a value that glides to its target
    scroll.js           Lenis smooth scroll and GSAP ScrollTrigger on one clock
  sections/             one file per section, each exporting an init function
    nav.js  hero.js  collection.js  sala.js  tavola.js  reserve.js  footer.js  loader.js
  styles/               one file per section, pulled together by index.css
    tokens.css  base.css  nav.css  hero.css  collection.css  sala.css  tavola.css  reserve.css  footer.css
public/img/             plates, ingredients, ceramic plate, wood, dining-room photo
tools/                  scripts that produced public/img from the recording
```

## Changing things

- **A dish** (name, copy, price, colours, ingredients, where its ingredients float): `src/data/worlds.js`. The hero, the menu panels, the pass and the table all read from it.
- **Hours, address, phone, the four numbers:** `src/data/site.js`.
- **Colours and type shared by the whole site:** `src/styles/tokens.css`.
- **One section's look or behaviour:** its file in `src/styles/` and `src/sections/`.

## Small screens

Below 860px the header links move into a full-screen menu. On an upright phone the hero stacks: word and board on top, copy underneath, tabs and arrows at the foot. Panels, the table and the booking form each have their own single-column layout. On phones, running text is at least 14px and controls are at least 44px tall. With reduced motion switched on nothing eases, loops or slides.

## Placeholders to replace

- The address ("14 Via del Forno, Your City"), phone number and email are the recording's own stand-ins.
- The booking form has no server behind it: it checks the name and date and confirms on the page.
- Prices are in euros, as in the recording.

## Where the pictures came from

`tools/extract.mjs` saves every frame of the recording (headless Chrome, so no ffmpeg is needed; it has two machine-specific paths to adjust). `tools/cutouts.py` lifts the plates and ingredients off the flat-coloured menu panels as transparent images. `tools/scenery.py` rebuilds the painted plate from its visible half, cleans the copy off the dining-room photograph, and generates the wood of the board.

```bash
node tools/extract.mjs recording.mp4 frames --to 932
python3 tools/cutouts.py frames public/img
python3 tools/scenery.py frames public/img
```

Two things are not from the recording: the wood grain is generated (the original board is never seen without plates on it), and there is no truffle among the loose ingredients (it could not be separated cleanly from its brown background).

## Built with

[Vite](https://vite.dev), [GSAP](https://gsap.com) with ScrollTrigger, [Lenis](https://lenis.darkroom.engineering), and Anton, Fraunces and Space Mono from [Fontsource](https://fontsource.org).
