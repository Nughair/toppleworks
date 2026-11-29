# TOPPLEWORKS — Physics Sandbox Lab

A complete physics sandbox game for the desktop browser: sixteen buildable
parts, real rigid-body physics (vendored matter-js), a full build toolbar,
and three star-rated challenges on top of free play. No network, no build
step — open `game/index.html` and play.

## Play

Serve the game folder with any static server, or:

```
node serve.ts        # http://localhost:8080
```

- **Place**: pick a part in the left palette (or keys `1`–`0`, `Q`–`Y`),
  then click the world. Mouse wheel rotates the ghost.
- **Tools**: Drag (physics shove), Rotate, Delete, Freeze, Blast.
- **Parts**: planks, crates, steel beams, stone, glass (it shatters), ice,
  steel and rubber balls, wheels, motor wheels, balloons that lift, rockets
  that fly, pogo springs, magnets that pull steel, bombs, and a ready-made
  car kit.
- **Modes**: Free Build, plus Topple the Tower, Bridge the Gap and Egg
  Drop — each pays 1–3 stars for solving it with fewer parts.
- **Save / Load** keeps your build in the browser; Pause and Slow-Mo are in
  the top bar. Sound is synthesised live with WebAudio — no audio files.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — the page; `game/src/` — the game, one job per file:
  world, factory, behaviours, renderer, effects, sound, UI, tools,
  challenges, save/load, screenshot scenes.
- `game/vendor/matter.min.js` — matter-js 0.19.0 (MIT), the physics engine.
- `screenshots/` — four renders of the game itself, staged deterministically
  by `game/src/demo-scenes.js` through `?shot=cover|build|challenge|blast`.

MIT licensed (see LICENSE).
