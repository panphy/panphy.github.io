# PanPhy Games

Games made just for play, at [panphy.app/games](https://panphy.app/games/). Games that teach physics belong in `fun/`.

| Path | Contents |
| --- | --- |
| `index.html` | The landing page: one game's clip fills the page, and the posters switch between games |
| `assets/` | The landing page's title, logos, posters, clips and pixel font |
| `assets/icons/` | The landing page's and each game's icon: `<name>.png` for the home screen (192px, square, opaque) and `<name>-tab.png` for browser tabs (96px, rounded, drawn larger) |
| `grit_crawler.html`, `grit_crawler/` | [Grit Crawler](grit_crawler/README.md), a 3D RC truck driving game |
| `asteroid_storm.html`, `asteroid_storm/` | [Asteroid Storm](asteroid_storm/README.md), a pixel-art dodging game |
| `mahjong.html`, `mahjong/` | [打返圈](mahjong/README.md), Hong Kong Mahjong alone or with friends |

Everything here is network-only. The games are not listed on the PanPhy Labs homepage.

## The landing page

- Each game keeps its own lettering, colors and button style in its panel.
- The panels share one grid cell, so the page keeps its height and the footer stays in view when the game changes.
- Only the chosen game's clip is downloaded. Its poster is the clip's first frame, and stays when the visitor prefers
  reduced motion.
- Play opens the game in full screen, in a frame (`#game`) over the page, because a browser leaves full screen when it
  changes page. The games look for that frame and use this page's full screen. Where full screen is not possible, Play
  is a plain link.
- While a game is open the rest of this page is not drawn (`.playing .page`), because macOS can flash a hidden video
  over the game.
- The footer blurs the clip behind it, an exception to the rule that apps never blur over live content.

## Adding a game

1. Put it in `<game>.html` and `<game>/`, with its own README, the copyright line and a link back to `/games/`. A full screen button should use
   the parent page's document inside the landing page's frame, as the games here do.
2. In `index.html`, add a clip, a panel, a poster button and an entry in the JSON-LD list. The row of posters suits up
   to about six games.
3. Make the clip from real gameplay: silent, 8 to 10 seconds like the others, H.264, about 2 MB at most, with its
   first frame saved as a WebP poster. Keep it fast: straight cuts between moments of action, at full view, in
   different places. Add a smaller one (`data-small`) if it is heavy for a phone. When you replace a clip, raise the
   `?v=` on its links so visitors do not get the old one.
4. Give it both icons in `assets/icons/`, linked from its head like the others.
5. Follow the skill `publish-app` for the sitemap, `llms.txt` and the link-preview card, skipping the homepage.
