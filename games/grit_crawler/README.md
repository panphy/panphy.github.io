# Grit Crawler

The game behind `games/grit_crawler.html`. A small RC truck crawls a trail of twelve obstacles, dealt fresh for every run,
through four of six lands, and wins a trophy for each one it clears (37 in all). Time Trials are one long course on each of five maps, with flag gates and a
ghost of the best run. It runs on WebGPU, or WebGL 2 where that is missing, with Three.js from jsDelivr (the version is
in the page's import map).

| File | Holds |
| --- | --- |
| `src/main.js` | The game loop, input, camera, menus and saving |
| `src/loader.js` | The loading screen, where the truck is built part by part |
| `src/physics.js`, `src/rig.js` | The truck's physics, and its 3D model following them |
| `src/trail.js` | The trail and its obstacles, each in a natural gap that cannot be driven round |
| `src/pool.js` | The trails a run can deal, all checked to be drivable. Each is a seed, a map of softened obstacles, the twelve obstacles and the four lands |
| `src/trial.js` | A Time Trial: gates in order, 2 seconds for a flag touched, and the recording for the ghost |
| `src/world.js`, `src/maps.js`, `src/beach.js`, `src/garden.js` | The ground, the five Time Trials maps, and their gates (`COURSES`). Summer Beach and Back Garden have files of their own for the land |
| `src/scene.js`, `src/scene2.js`, `src/scene3.js`, `src/scene4.js`, `src/scene5.js`, `src/props.js`, `src/see.js` | The scenery and what is drawn |
| `src/loose.js`, `src/things.js` | The loose things on the Time Trials maps (cones, boxes, firewood, stones): where they lie (`LAYOUT`), what they weigh (`KIND`), and how they are drawn |
| `src/topple.js` | The gnomes, which fall over but never slow the truck |
| `src/cloth.js` | The beach towels, which the tires press down, drag and ruck up |
| `src/dirt.js` | The dust, splashes and snow that the truck's body picks up, and what water and knocks take off again |
| `src/tiles.js` | Cuts the great heaps of plants, stones and grass into squares, so that only what is in view is drawn, and thins far grass |
| `src/splash.js` | The pool and pond in the Back Garden: waves worked out on a grid (`Basin`), what the wheels do to them, and the duck |
| `src/sound.js`, `src/badges.js`, `src/foil.js`, `src/credits.js` | Sound and music, trophies and their foil, credits |
| `*.glb`, `tex/`, `*.hdr` | The truck, the scenery, their textures and the skies |
| `img/`, `snd/` | Menu, loading and trophy pictures, and the music |
| [`tools/`](tools/README.md) | The test driver, and the scripts that made the songs, truck, scenery and pictures. The game never loads them |
| `*.bin`, `src/shapes.js`, `src/shapes2.js` | The shapes of the scanned rocks and props, for the physics |

## When you change something

- **Any script:** change the `?v=` version everywhere at once, in `games/grit_crawler.html` and in the `import` lines.
- **Showers:** about half of the Trophy Hunt trails see a shower pass over (`src/weather.js` has the timing, `rainy` in
  `main.js` the odds), never with the fast graphics. It follows the clock, not the land, and falls as snow in the snow.
  It changes the look and the sound, not the grip, so the trails in `pool.js` stay valid.
- **The raft:** it rests on a bank when an end dips far enough, and its floats are solid, so the truck cannot get under
  the deck.
- **An obstacle:** a trail in `pool.js` was tested with the obstacles as they are now. Drive it again with `tools/drive.mjs`
  before keeping a change. After adding one, deal new trails with `tools/pool.mjs`.
- **A Time Trials gate:** drive the course again with `tools/course.mjs`. Moving a gate clears the best times on that
  map, because they were set on another course.
- **Progress** (settings, trophies and best times) is kept only in the browser, under the localStorage key
  `gritCrawler`, and each ghost under `gritGhost.` and the map's name. The save
  code in the trophy case carries trophies to another device.
- **New music, pictures or models:** add them to `credits.js`. The music is played on
  Fluid R3 recordings (CC BY 3.0), so that credit must stay.
- **No way round:** in `trail.js` the ground rises on both sides of an obstacle's lane, `side` sets stones right on its
  edges, `wide` lets it fill the trail, and `on` says when the truck is still on a bridge or ledge. Going another way
  does not count until the driver backs up and tries again.
- **Large pictures:** iPads and the lighter graphics use the copies in `tex/small/` (1024 px, backgrounds 2048). When a
  picture there changes, run `tools/small-pictures.py`; the list is `SMALL` in `src/scene.js`.
- **A new song:** write it in `tools/music/songs.py` or bring your own, put it in `snd/` and name it in `SONGS` (`src/sound.js`), where the Trophy Hunt and the Time Trials each have a list, played in a shuffled order.
- **Testing:** `?seed=2` deals one fixed trail, `&lands=4531` picks its four lands (0 wood, 1 canyon, 2 snow, 3 lava, 4 beach, 5 garden), `?map=wood`, `canyon`, `shop`, `beach` or `garden` opens a Time Trials map, `&rain=1` brings a shower within seconds and `0` keeps it dry, `?q=low` uses
  the lighter graphics, and `?webgl=1` forces WebGL 2.
