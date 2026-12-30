# Presentation edition of the two studios (14 Dec 2026)

For the committee presentation (8-9 Jan 2027). The live studios, the pipeline and the GitHub sites are not changed.

Output, both self-contained and offline, in `../../../09_REPORT WRITING/`:

- `MPOB_Mandate_Decision_Studio_user_level_presentation.html`
- `MPOB_Mandate_Decision_Studio_developer_level_presentation.html` (keeps the hover card, voice, Explain and Detail cards)

```
node build.mjs              # rebuild both (run this after Run All; Run All does not do it)
node shoot.mjs <folder>     # open live and presentation side by side; every value on 104 screens must match
node make-libs.mjs          # only when a library changes
```

`NO3D=1 node shoot.mjs <folder>` checks a computer without 3D graphics. It reports three.js's own "no WebGL" messages;
that is expected, as long as no value differs.

## How it is made

`app.js`, `model.js`, `motion.js` and the styles come unchanged from `STUDIO_USER_LEVEL` / `STUDIO_DEVELOPER_LEVEL`,
so the steps, sliders and numbers are the studio's own. This folder adds:

| File | What it does |
|---|---|
| `world.js` | The 3D plant: one station per tab, drawn in ink, filled with the studio's values |
| `arbor.js` | The palm estate that opens Home: painted palms, fruit and lights in 3D, walked by scrolling |
| `hero.js` | Home show: ink strokes change from fruit bunch to oil drop, fuel pump, tanker and the plant; `scrub` follows the scroll |
| `sky.js` | The sky behind the plant: sun, clouds and birds in the light theme; moon and stars in the dark theme |
| `present.js` | Joins them to the studio: labels on the plant, Home, tour, light and dark theme, sound |
| `present.css` | Paper and ink look |

Libraries (offline, in `vendor/`): three.js, GSAP, Matter.js, Flubber.

Present from your own laptop with the lid-open screen at 1366 x 768 or larger. If Windows "Animation effects" is off,
the pages open still; press Play on Home to start the motion.

## Home: one scroll, one picture

- `.ph` is a tall page with a pinned stage. The first 1.6 screens walk the estate freely.
- From the estate's end on, one wheel notch, one key (Page Down/Up, arrows, Space) or one dot slides to the next stop at one
  speed (1.8 s), however hard the wheel is spun. `REST` in `present.js` lists the stops.
- `paint(at)` reads everything off the scroll position: the estate fades while the ink gathers, each drawing morphs into the
  next, and at the last stop the stations rise from the ground. Nothing cuts over.
- Touch screens still scroll freely, so a hard swipe can pass several pictures.
- Speed: `arbor.js` draws the estate at 1x screen scale (1.25x cost a third more graphics time) and follows the scroll with no
  smoothing of its own; `present.js` smooths once, faster inside the estate.
- The GitHub copy of the two pages is `mukhrizizraf/mpob26-interim-report-dashboard` (public, GitHub Pages): copy the two HTML
  files there and push to update it.

## Day and night

- The light theme is day and the dark theme is night. The studio follows the laptop until the sun or moon button is pressed, then remembers the choice.
- Night adds lit windows, street lamps, headlights, lanterns and fireflies (`world.js`, the light kit); `night.k` switches them on one by one.
- `NIGHT=1 node shoot.mjs` runs the checks with the laptop in dark theme.
