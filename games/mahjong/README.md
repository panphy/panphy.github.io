# 打返圈 (Hong Kong Mahjong)

A Hong Kong mahjong game against three computer players, or with up to three friends, in Traditional Chinese or English, for phones, tablets and computers. The page is `../mahjong.html`. Points only, never money.

| File | What it does |
| --- | --- |
| `js/tiles.js` | The 144 tiles, shuffling |
| `js/score.js` | Winning hands, faan, points |
| `js/game.js` | One table: dealing, calls, payment, the deal passing on. Its header lists the functions |
| `js/open.js` | Before the first hand, the dice thrown for the first dealer (擲莊). Opening the wall: the dealer throws three dice once, and their total picks the wall and the pair the deal starts from. Also who takes which tiles, and how long the page takes over each part, which the table server waits for |
| `js/bot.js` | The computer player. It is given only what a person in its seat could see |
| `js/help.js` | The 叫糊 hint, and which tiles may not go out |
| `js/main.js` | The page: runs a game or follows one on the table server, buttons, results, menus, saving |
| `js/remote.js` | The connection to the table server: comes back after a dropout, and turns the seats so that the player is seat 0 |
| `js/friends.js` | The sheets for a name, a code, an invitation and the table before the start |
| `js/qr.js`, `js/qrtile.js` | A QR code for a table's link, and its picture as a mahjong tile, with every module kept. After a change to it, scan it with real phones |
| `js/rules.js` | The house rules as choices, and the button back to the defaults |
| `js/layout.js` | Where every tile goes: the walls, the hands, and the discards in a pile in the middle of the walls, the latest raised above the rest. `WALLS` runs clockwise from the player's own right-hand end, and `drawnAt` says where the n-th tile drawn stands, after the dice; what replaces a flower or completes a kong comes off its end, and `undone` in a state counts those not taken yet |
| `js/scatter.js` | The places in that pile, none touching, made by `node games/mahjong/art/scatter.mjs` |
| `js/table3d.js` | Draws the table with Three.js |
| `js/moods.js` | The six tables: light and colors |
| `js/patterns.js` | What the tabletops and the six tile backs look like, as shader code, and the names of the four fronts |
| `js/props3d.js` | The things on each table, modeled from simple solids |
| `js/text.js` | All wording, in both languages, how to make each hand in the 番數表 (`HOW`), and the neighbors whose names the computer players take |
| `js/home.js`, `js/almanac.js`, `js/print.js`, `js/paper.js`, `js/jokes.js` | The start screen, see below |
| `js/faces.js` | The eighteen portraits, drawn in code. An expression is a set of numbers that ease from one to the next |
| `js/cast.js` | Whose portrait is where, and what each one makes of the game, from what everyone at the table can see |
| `js/talk.js` | At a table with friends, the phrases behind the player's own portrait, and the speech bubbles |
| `img/tiles*.webp` | The faces of the tiles: 經典, and `-brush` (毛筆), `-city` (香港) and `-food` (美食). In English (`-en`) the 萬 tiles have a number in the corner and the winds a letter |
| `img/slip.webp` | The creased paper of the how-to slips and the cards on the table; `torn` in `js/ui.js` draws their torn edges |
| `img/flowers*.svg` | The simplified flowers on the small tiles beside a name, drawn by hand; 香港 and 美食 have their own |
| `js/ui.js`, `js/sound.js`, `style.css` | Painted pieces, sheets and tile pictures, sounds, styles |
| `js/clack.js` | How tiles sound: hits built to match measurements of real tiles, with no recordings |
| `js/music.js`, `audio/` | The music: four original tunes in random order, each with its own flourish for a win, played by instruments made in code, with no recordings |
| `js/wash.js` | Washing the tiles: they collide, and palms press, drag them across and lift; each hard bump is also heard |
| `js/dice.js` | The dice: a small simulation of three dice thrown on the table, turned so that they end on the numbers already rolled |
| `js/pieces.js` | Where each button, disc, cube, calendar and object is in its picture |
| `server/` | The table server for playing with friends, see below |
| `art/` | The drawings behind `img/`; `node games/mahjong/art/make.mjs` makes the images again |

The start screen is a room with a tear-off calendar floating over it. `js/home.js` lays it out, for a phone or a tablet, and runs it only while it is on screen. `img/home/room.webp` (2532 × 2400) is the room; the middle 390 of its 800 base pixels hold everything that matters. `tv.webp` (40 pictures) and `fan.webp` (33 angles, 3 turns of the blades) move over it. The tile with 文A on it is painted in the room, and the real language button (`.language` in `style.css`) lies over it. The full screen button shows only where the browser offers it, so not on an iPhone; on an iPad the page keeps clear of Safari's own ✕ (`fullscreen-inset-top`).

The calendar shows the real day in Hong Kong: red on Sundays and general holidays, green on others. `js/almanac.js` works out the lunar date, solar terms and holidays itself, because browsers put some lunar months a day off. `js/print.js` prints the page, with the menu under 宜 and jokes from `js/jokes.js`, and `js/paper.js` bends it with WebGL 2. `base00.webp` to `base12.webp` are the pad under it, thinner as the year goes, and `top00.webp` to `top12.webp` the torn stubs. The first look at a new day tears off the page before. A device that asks for less motion gets a still picture. All of it is modeled in Blender, like the other pictures.

The buttons, name plates, score paper and things on the table are pictures too, modeled in Blender and drawn four pixels to a base pixel. `buttons.webp` and `buttons-en.webp` have the same layout, with the words painted on, so new wording needs a new picture. `plate*`, `key*`, `tray` and `paper` stretch in the middle (`border-image`). `tile.webp` has a row for each tile set, in the order of `MAKES` in `js/patterns.js`: face, then back. The rest of the lettering is Chiron GoRound TC, from Google Fonts. `js/fonts.js` asks for the Chinese fonts by the letter, only those on the screen, which saves about 9 MB on a first visit; canvas and HTML text in a new font has to go through it.

Chinese on notebook paper is 隨峰體Plus ([The Peak Font Plus 1.002](https://cjkfonts.io/blog/ThePeakFontPlus), SIL OFL 1.1, `fonts/hand-license.txt`). `fonts/hand.ttf` holds only the characters in the game. `fonts/hand-names.ttf`, made the same way, has common characters for players' names, and a browser fetches it only for a name that needs it; any others fall back to Iansui. English on paper is Caveat, from Google Fonts; it is small for its size, so `:lang(en)` rules make it larger. `tests/font.test.mjs` fails when new wording needs a character it lacks. Then make it again from the full font, with the characters `everyLetter()` and `howLetters()` in `js/text.js` give, and those the font already has, in `chars.txt`:

    hb-subset ThePeakFontPlus-Regular.ttf --text-file=chars.txt --no-hinting --name-IDs=0,13,14 --layout-features='' -o games/mahjong/fonts/hand.ttf

All the modules carry one version in the import map of `mahjong.html`, with `style.css` and `main.js`: raise it everywhere after a change, or a returning player gets old and new files together. `tests/page.test.mjs` checks this.

The page shows only what `view` and `eventsFor` give seat 0, from the game in the page or from the table server. The screen is composed at 844 × 390 (`--u` is one of those pixels); held upright, the page only asks to be turned (`.upright` in `style.css`), with the table ready behind it. A taller screen gets a deeper table and a steeper view of it, so the table always reaches from the names to the player's own tiles: `resize` in `table3d.js` works out the depth (`table.deep`), and `layout.js` moves the others' tiles out and spreads the discards (`js/settle.js`) to match. A phone on its side has depth 0. Nothing may move the page itself: `main.js` stops every drag outside a long sheet, and puts back a page that an iPhone's keyboard pushed up. The game in progress is saved after every move as `panphy-mahjong-game` in local storage, and the settings as `panphy-mahjong-settings`.

`tiles.js`, `open.js`, `score.js`, `game.js`, `bot.js` and `help.js` have no screen, clock or network, so the browser and a table server can run the same rules. `game.js` holds every hand: send a player only `view` and `eventsFor`.

    node --test games/mahjong/tests/*.test.mjs
    node games/mahjong/tests/simulate.mjs 100 1 '{"minFaan":1}'
    node games/mahjong/tests/levels.mjs hard normal 600

The second plays whole games between computer players and checks the table after every move. Pull request checks run only the first, so run both after a change. The third shows which of two computer levels is stronger (`steady` is the one that stands in for people who drop out), for changes to `bot.js`; a few hundred games are needed to tell.

## Table server

For up to four people with a six-digit code; `mahjong.html?table=482915` opens the page with the code filled in. It runs on Cloudflare's free plan as the Worker `panphy-mahjong`. `SERVER` in `js/remote.js` says which server a page uses: the live one on `panphy.app`, one on this computer when the page is opened here, and none elsewhere, where only 自己打 works. `server/room.js` holds a table's seats, clocks and dropouts, with no network, and its header lists the functions. `server/worker.js` runs it on Cloudflare, one Durable Object to a table, and lists the messages. `server/wrangler.jsonc` names the pages allowed to connect.

- A dropped player keeps the seat; a computer player moves for them after a few seconds. The game stands still when nobody is awake.
- A player's avatar travels as a short word (`face`), so a new portrait needs no change to the server. Friends on a server or page that says nothing of it get one picked from their name.
- A table is closed after two hours without a move, also where there is no time limit.
- A connection has ten seconds to say who it is, a table holds eight that have not, and the changes of face, rules or drawing by hand at a table are limited to one every four seconds after the first forty.
- Whoever left during a game and comes back, with 繼續上局 or the code, is at once in their own seat with the same hand and score. That seat is the last to be given to anybody else, and a game everybody has left is kept for half an hour.
- Somebody new needs the host's word once a game has started. The game and its clocks stand still meanwhile, for 30 seconds at most, and a table that has been asked four times in a row can be asked once a minute. They take over a computer player at once, with its hand and score.
- When only computer players could call a tile and none does, nobody is told that one could have: `silence()` in `server/room.js`.
- The free plan's limits are 100,000 saved rows and 13,000 GB-s awake a day. Every move is saved before anyone is shown it, so a restart by Cloudflare takes nothing back. A four-round game takes about 1,700 to 2,200 rows and at most about 110 GB-s, so about 45 games a day; if all four draw by hand it takes up to 3,500, so about 30.

The live server changes only when it is deployed, with `npx wrangler deploy -c games/mahjong/server/wrangler.jsonc`. Deploy a changed `server/`, `game.js`, `open.js`, `score.js`, `bot.js` or `tiles.js` together with the page, and raise `PROTOCOL` in both `room.js` and `remote.js` when old pages could not follow the new messages.

To run it on this computer, with Wrangler installed in `.tmp/`:

    npx wrangler dev -c games/mahjong/server/wrangler.jsonc --port 8791 --var "ORIGINS:http://localhost:8000"

Then open `http://localhost:8000/games/mahjong.html`; each player needs a separate browser profile, because a browser has one seat.

## Rules

They follow this edition of the Hong Kong Mahjong Association's general rules ([香港麻雀總例](https://docs.google.com/document/d/1TgdYpE_5Qiht_lBco3BqN_ijZJDRWugwzRzv946raq0/edit), 2025; a copy may be in `reference/`, which stays local because the association holds the copyright), with 半辣上 points at half its scale and 10 faan as the limit. The association's 2026 tournament edition differs in places. Rules that differ between tables are the options in `DEFAULTS` (`game.js`).

| Faan | Hands |
| --- | --- |
| 1 | 平糊, 自摸, 無花, each 正花, 一台花 (正花 added), 門風, 圈風, 中, 發, 白, 搶槓, 海底撈月, 花么九 (added to 對對糊) |
| 2 | 槓上開花 (自摸 included) |
| 3 | 對對糊, 混一色, 花糊 (seven flowers) |
| 5 | 小三元 (dragons included) |
| 7 | 清一色 |
| 8 | 大三元 (dragons included) |
| 10 | 小四喜, 大四喜, 字一色, 清么九, 坎坎糊, 九子連環, 十八羅漢, 槓上槓, 十三么, 天糊, 地糊, 大花糊 |

Cases that are easy to get wrong:

- 過水: a tile let go, or drawn and thrown, cannot be won on until that player next draws. Other tiles can. It can still be called, unless that would make somebody liable under 包自摸.
- 食換 is not allowed, unless the house rule `swapCalls` is on: after 上 or 碰, the tile taken, or the one at the other end of the run, cannot go straight out. These tiles turn gray, and touching one says why.
- No 槓 straight after 上 or 碰, nor when the wall is empty.
- 槓上開花 does not count if a flower came between the kong and the winning tile.
- 海底撈月 is for drawing the last tile, not for winning on the last discard.
- 坎坎糊 may take a discard only to complete the pair, and has no kong, not even 暗槓. 九子連環 may take one only when waiting on all nine tiles.
- 搶槓 is paid as a self-draw, all of it by the player who made the kong. Only 十三么 may rob a 暗槓, which lies open for all to see.
- 包自摸 covers the fourth set on the table and the third set of dragons. A 暗槓 counts as one of them, but nobody is liable for it. A later one replaces an earlier one.
- 花糊 may add 海底撈月 or 槓上開花 (one faan here), but not 自摸.
- 七對子 and 人糊 are not used, 門前清 is only for games without flowers, and the dealer gets no extra faan.

© PanPhy Labs. All rights reserved.
