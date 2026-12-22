# KeyFire

A typing game played like a rail shooter: five stages, and physics words typed to shoot down what jumps out.
Its page is `fun/keyfire.html`. Like everything in `fun/` it is network-only, with no build step.

```sh
node --test fun/keyfire/tests/*.test.mjs
```

`stage-preview.html` is a development page: it builds any stage, flies through it and shows the hiding spots,
the triangle count and the draw calls. Its lighting is approximate.

## Where things are

Each file in `src/` says at its top what it does. The main ones:

| Files | Hold |
| --- | --- |
| `main.js` | The game: stages, ambushes, bosses, life, ranks, input |
| `stages.js`, `stage-kits.js`, `stage-dressing.js`, `chapters.js` | The route, each place's scenery, and its colors |
| `difficulty.js` | Word lengths, monster counts and the boss fights, as tables |
| `question-bank.js`, `prompt-utils.js`, `word-decks.js` | The words, accepted spellings, and how words are picked |
| `story.js`, `storyteller.js`, `story-scenes.js` | The story, the people who tell it, and how it is staged |
| `audio.js` | All music and sound, synthesized |
| `ending-cinematic.js` | The ending film |
| `lighting.js`, `visuals.js`, `sky-layers.js`, `detail.js`, `warm-up.js` | The look, and what keeps it fast |

## When you change something

- **Any file:** bump the shared `?v=` in `fun/keyfire.html` and in every import, so a new page never loads old
  code.
- **Spelling:** the UI, terms and definitions use British English; typed answers accept both spellings.
- **The camera never moves.** `stageRig` moves the stage so that the current point of the route is at the
  origin, facing −z; hiding spots are written in those coordinates.
- **Add no lights.** Glows are emissive materials.
- **A new kind of monster or prop** goes in `warmUp` (`main.js`), or its first appearance stalls a frame.
- **Anything new in the sky** takes a layer from `sky-layers.js` (`keepInSky`).
- **The ending film and its score** share one bar grid (`ENDING_TIMELINE` and `buildVictoryScore`): change the
  two together.
- **To test,** `skipAhead` in `main.js` goes on to the next boss, stage or the ending.
- **Cheats** make a run unranked. Their codes are stored only as hashes, and the code around them gives no hint
  of what they are: keep it so.

## Leaderboard

- Scores are read from the `keyfire_leaderboard` table and written only through the `submit_keyfire_score`
  function, which allows each network address five a minute (`keyfire_submit_log`). All of it is in the
  Supabase project "PanPhy Games", not in this repository.
- `MAX_SCORE` in `src/leaderboard.js` must match the server's range check (`keyfire_score_range`). Raise both
  together if a legitimate run could pass it, or high scores are rejected.
- `.github/workflows/supabase-keepalive.yml` queries this table and Asteroid Storm's twice a week, so the
  free-tier project is not paused. It has a copy of the public anon key: update it there too if that changes.
- **Reset the board after any gameplay change** (speed, timing, damage, scoring, ranks, stages, bosses or the
  question bank), so old scores never compete with new rules; for a small fairness fix, ask first whether to
  keep the scores instead. To reset: in the same pull request, bump `CACHE_KEY` in
  `src/leaderboard.js` and add the old key to `OLD_CACHE_KEYS`. Once the change is live, back the table up,
  check that the row counts match, then clear it:

```sql
create table backup.keyfire_leaderboard_YYYYMMDD as table public.keyfire_leaderboard;
delete from public.keyfire_leaderboard;
-- to restore a backup:
insert into public.keyfire_leaderboard select * from backup.keyfire_leaderboard_YYYYMMDD;
```
