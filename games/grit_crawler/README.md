# Grit Crawler

The game behind `games/grit_crawler.html`: a small RC truck crawls a trail of twelve obstacles, dealt fresh for
every run, and wins a trophy for each hard side. In a Grit Run only the hard side is open, a reset or a rollover costs
one of three trucks, and it gets tougher until they are gone. Time Trials are one long course on each of three maps,
with flag gates and a ghost of the best run, or no clock at all. It runs on WebGPU, or WebGL 2 where that is missing, with Three.js
from jsDelivr (the version is in the page's import map).

| File | Holds |
| --- | --- |
| `src/main.js` | The game loop, input, camera, menus and saving |
| `src/loader.js` | The loading screen, where the truck is built part by part |
| `src/physics.js`, `src/rig.js` | The truck's physics, and its 3D model following them |
| `src/trail.js` | The trail and its obstacles, each with an easy and a hard side |
| `src/pool.js` | The trails a run can deal, all checked to be drivable on both sides |
| `src/grit.js` | The trails of a Grit Run in three stages, each tougher than the last, checked on the hard side |
| `src/foil.js` | The moving hologram foil of the Pure Grit trophy, won by clearing 20 obstacles in one Grit Run |
| `src/trial.js` | A Time Trial: gates in order, 2 seconds for a flag touched, and the recording for the ghost |
| `src/world.js`, `src/maps.js` | The ground, the three Time Trials maps, and their gates (`COURSES`) |
| `src/scene.js`, `src/scene2.js`, `src/scene3.js`, `src/props.js`, `src/see.js` | The scenery and what is drawn |
| `src/sound.js`, `src/badges.js`, `src/credits.js` | Sound and music, trophies, credits |
| `*.glb`, `tex/`, `*.hdr` | The truck, the scenery, their textures and the skies |
| `img/`, `snd/` | Menu, loading and trophy pictures, and the music |
| [`tools/`](tools/README.md) | The test driver, and the scripts that made the songs, truck, scenery and pictures. The game never loads them |
| `*.bin`, `src/shapes.js`, `src/shapes2.js` | The shapes of the scanned rocks and props, for the physics |

## When you change something

- **Any script:** change the `?v=` version everywhere at once, in `games/grit_crawler.html` and in the `import` lines.
- **The raft:** it rests on a bank when an end dips far enough, and its floats are solid, so the truck cannot get under
  the deck.
- **An obstacle:** a trail in `pool.js` or `grit.js` was tested with the obstacles as they are now. Drive both sides again with
  `tools/drive.mjs`, and the Grit Run trails with `--grit`, before keeping a change.
- **A Time Trials gate:** drive the course again with `tools/course.mjs`. Moving a gate clears the best times on that
  map, because they were set on another course.
- **Progress** (settings, trophies and best times) is kept only in the browser, under the localStorage key
  `gritCrawler`, and each ghost under `gritGhost.` and the map's name. The save
  code in the trophy case carries trophies to another device.
- **New music, pictures or models:** add them to `credits.js`. The music is played on
  Fluid R3 recordings (CC BY 3.0), so that credit must stay.
- **No way round:** in `trail.js`, `side` closes the edges of a hard lane with stones, and `on` says when the truck is
  still on it. Off a bridge or below the shelf there is no trophy until the driver backs up and tries again.
- **Large pictures:** iPads and the lighter graphics use the copies in `tex/small/` (1024 px, backgrounds 2048). When a
  picture there changes, run `tools/small-pictures.py`; the list is `SMALL` in `src/scene.js`.
- **A new song:** write it in `tools/music/songs.py` or bring your own, put it in `snd/` and name it in `SONGS` (`src/sound.js`), which plays them all in a shuffled order.
- **Testing:** `?seed=2` deals one fixed trail, `?map=wood`, `canyon` or `shop` opens a Time Trials map, `?q=low` uses
  the lighter graphics, and `?webgl=1` forces WebGL 2.
