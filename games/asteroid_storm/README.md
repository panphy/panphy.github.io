# Asteroid Storm

The game behind `games/asteroid_storm.html`: a pixel-art dodger with no shooting. Every image, the font, the music
and the sounds are made in code; there are no asset files.

| File | Holds |
| --- | --- |
| `main.js` | The game loop, stages, hazards, capsules, input and layout; the numbers are at its top (`STAGES`, `RAMP`) |
| `art.js`, `title.js`, `pilot.js`, `ship3d.js` | The pixel art, the title, the pilot's face, and the 3D ship of the film |
| `audio.js` | A track for each stage, the film's score and the effects |
| `ending.js` | The ending film, shown when a run reaches 120 s |
| `joystick.js` | The touch pad |
| `trophies.js` | The trophies and their case |
| `leaderboard.js` | The Top Survivors board |

## When you change something

- **Any file:** change the `?v=` version everywhere at once: in `games/asteroid_storm.html` and in the `import` lines
  of the modules. Cloudflare otherwise serves old files for up to four hours.
- **Every device plays the same game.** All controls share one top speed (`SHIP_SPEED`), the world advances in
  fixed 1/120 s steps, and speeds, sizes and hitboxes are in the field's own 360 × 240 pixels.
- **A new hazard** must go through `fair` in `main.js`, which holds back any that would close the ship's last way
  through.
- **Difficulty** (`RAMP` and the hazard intervals) was tuned with a bot that reads the warnings: its median run
  is about 100 seconds.
- **Cheats** make a run unranked: no personal best, no trophies, no submission. Their codes are stored only as
  hashes, and the code around them gives no hint of what they are: keep it so.
- **Trophies** are kept only in the browser (localStorage), never on the server.

## Leaderboard

Survival times in seconds are read from the `dodge_leaderboard` table and written only through the
`submit_dodge_score` function, both in the "PanPhy Games" Supabase project. The function and a table constraint
(`dodge_survival_time_range`) accept 1 to 600 seconds, as `MIN_SCORE` and `MAX_SCORE` in `leaderboard.js` do:
change all three together. `.github/workflows/supabase-keepalive.yml` keeps the project from being paused.

To reset the board after a gameplay change, bump `CACHE_KEY` in `leaderboard.js` and add the old key to
`OLD_CACHE_KEYS` in the same change. Then back the table up, check that the row counts match, and clear it:

```sql
create table backup.dodge_leaderboard_YYYYMMDD as table public.dodge_leaderboard;
delete from public.dodge_leaderboard;
```
