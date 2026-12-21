# Worldfall

The game behind `fun/worldfall.html`: a reaction-time test on seven worlds, from the Moon to Jupiter. A ball falls
0.5 m at that world's g, and the player catches it before it lands. The result is the median of the seven times.
It is network-only, needs no build step and has no online leaderboard. Three.js comes from jsDelivr.

| File | Holds |
| --- | --- |
| `game.js` | The worlds (`WORLDS`), the scene, timing, input and results |
| `rig.js` | The drop stand |
| `music.js`, `sfx.js` | The score and effects, synthesized |
| `maps/` | One surface map per world, from NASA missions, credited on the world's card |

- **Timing:** the measurement rules are in the comment at the top of `game.js`. Keep them intact: they are what
  makes the result a reaction time.
- **Sound must never cue a reaction:** effects play only after the response.
- **Touch times step by a frame** in browsers that stamp touches with the display frame (Safari on an iPad), so
  repeated equal times there are expected.
- **The boarding passes' barcodes are real** Code 128, drawn so that a phone can scan them. Keep each secret in
  `WORLDS` to about 11 characters, or it does not fit.
- **Only the current and next maps** stay on the GPU, or phones run out of memory.
