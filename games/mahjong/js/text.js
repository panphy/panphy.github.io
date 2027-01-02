// Everything the game says, in Traditional Chinese (Hong Kong) and English.
import { nameOf } from './tiles.js';

const WORDS = {
  title: ['打返圈', 'Hong Kong Mahjong'], resume: ['繼續上局', 'Continue'], deal: ['開枱', 'Start'],
  faanTable: ['番數表', 'Faan table'], settings: ['設定', 'Settings'], rules: ['開枱！', 'New game'], back: ['返回', 'Back'],
  menu: ['選單', 'Menu'], full_on: ['全螢幕', 'Full screen'], full_off: ['離開全螢幕', 'Exit full screen'], leave: ['返主頁', 'Main menu'], play: ['繼續打', 'Keep playing'],
  you: ['你', 'You'], dealer: ['莊', 'Dealer'], hand: ['你的牌', 'Your tiles'],
  pass: ['過', 'Pass'], chow: ['上', 'Chow'], pong: ['碰', 'Pong'], kong: ['槓', 'Kong'], win: ['食糊', 'Win'], selfWin: ['自摸', 'Win'], flowerWin: ['食糊', 'Win'],
  waiting: ['叫', 'Waiting'], tooCheap: ['未夠番', 'Not enough faan'], afterChow: ['上完唔可以即刻打呢隻，下次先打得', 'Not straight after a chow. You can throw it next turn.'], afterPong: ['碰完唔可以即刻打呢隻，下次先打得', 'Not straight after a pong. You can throw it next turn.'], draw: ['流局', 'Drawn hand'], next: ['下一局', 'Next hand'], finish: ['睇總分', 'Final scores'], again: ['再打過', 'Play again'],
  table: ['睇枱面', 'See the table'], result: ['睇結果', 'See the result'], total: ['總分', 'Total'], thisHand: ['今局', 'This hand'], limit: ['爆棚', 'Limit'],
  finalScores: ['打完一場', 'Final scores'],
  players: ['牌腳', 'Players'], face: ['頭像', 'Avatar'], pickFace: ['揀頭像', 'Choose an avatar'], random: ['隨機', 'Random'],
  mood: ['枱面', 'Table'], drawing: ['摸牌', 'Draw'], drawAuto: ['自動', 'Automatic'], drawHand: ['自己摸', 'By hand'], take: ['摸', 'Draw'], sayings: ['表情', 'Expressions'],
  say_hurry: ['快啲啦！', 'Hurry up!'], say_nice: ['好嘢！', 'Nice one!'], say_what: ['唔係啩⋯⋯', 'No way...'], say_thanks: ['多謝晒！', 'Thank you!'], say_sorry: ['唔好意思！', 'Sorry!'], say_wait: ['等陣先！', 'Hang on!'],
  sound: ['聲音', 'Sound'], music: ['音樂', 'Music'], on: ['開', 'On'], off: ['關', 'Off'],
  tap: ['出牌', 'Discarding'], oneTap: ['撳一下', 'One tap'], twoTaps: ['撳兩下', 'Two taps'], showWaits: ['叫糊提示', 'Show waits'], count: ['數牌動畫', 'Counting animation'],
  home: ['屋企', 'Home'], cafe: ['冰室', 'Cafe'], parlor: ['麻雀枱', 'Mahjong table'], rooftop: ['天台', 'Rooftop'], store: ['士多', 'Corner store'], stall: ['大排檔', 'Night food stall'],
  front: ['牌面', 'Tile faces'], print: ['經典', 'Classic'], brush: ['毛筆', 'Brush'], city: ['香港', 'Hong Kong'], food: ['美食', 'Food'],
  tiles: ['牌背', 'Tile backs'], classic: ['經典', 'Classic'], bamboo: ['竹背', 'Bamboo'], sky: ['粉藍', 'Sky blue'], rosewood: ['酸枝', 'Rosewood'], pearl: ['貝母', 'Pearl'], orange: ['橙', 'Orange'],
  rounds: ['打幾多圈', 'Rounds'], rounds1: ['一圈', '1'], rounds2: ['兩圈', '2'], rounds4: ['四圈', '4'],
  minFaan: ['起糊', 'Minimum'], faan1: ['一番', '1 faan'], faan3: ['三番', '3 faan'],
  payment: ['出銃', 'Paying for a discard'], full: ['全銃', 'Discarder pays all'], half: ['半銃', 'Shared'],
  fullNote: ['出銃的一家付全數', 'Whoever discards the winning tile pays everything.'], halfNote: ['出銃付一半，其餘兩家各付四分一', 'The discarder pays half, the other two a quarter each.'],
  multipleWins: ['一炮多響', 'Several winners'], single: ['截糊', 'One wins'], several: ['雙響、三響', 'All win'],
  singleNote: ['幾家同時食糊，只計最近出銃者的下家', 'If several can win on a discard, the next in turn does.'], severalNote: ['幾家同時食糊，全部都計', 'Everyone who can win on a discard does.'],
  dealerStaysOnDraw: ['流局之後', 'After a drawn hand'], passes: ['過莊', 'Deal passes'], stays: ['連莊', 'Dealer stays'],
  liability: ['包自摸', 'Liability'], liabilityNote: ['你打嘅牌畀人上或碰成第四組，或者碰齊中發白，之後佢自摸，三家要輸嘅分就由你一個包晒', 'If your discard gives someone their fourth open set, or their third set of dragons, and they then draw the winning tile, you pay for all three losers.'],
  flowerWins: ['花糊', 'Flower wins'], flowerWinsNote: ['摸到七隻或八隻花就可以食糊', 'Seven or eight flowers win.'],
  swapCalls: ['食換', 'Swapping'], notAllowed: ['唔可以', 'Not allowed'], allowed: ['可以', 'Allowed'],
  noSwapNote: ['上完或碰完，唔可以即刻打返同一隻牌，或者嗰組牌另一頭嘅牌', 'Straight after a call, you can’t throw the same tile, or the one at the other end of the run.'], swapNote: ['上完或碰完，打任何一隻都得', 'After a call, you can throw any tile.'],
  level: ['電腦程度', 'Computer players'], easy: ['新手', 'Beginner'], normal: ['普通', 'Normal'], hard: ['高手', 'Expert'],
  confirmNew: ['上局未打完，重新開枱會取代它。', 'This replaces the game you have not finished.'], failed: ['開不到枱，請檢查網絡再試。', 'The table did not load. Check your connection and try again.'], retry: ['再試', 'Try again'],
  alone: ['自己打', 'Play alone'], open: ['開枱', 'Host a table'], join: ['戥腳', 'Join a table'], sit: ['戥腳', 'Join'], name: ['你個名', 'Your name'], code: ['枱號', 'Table'], erase: ['刪除', 'Delete'],
  connecting: ['連線中…', 'Connecting…'], lobby: ['等人齊', 'Waiting to start'], computer: ['電腦', 'Computer'], host: ['枱主', 'Host'], remove: ['請走', 'Remove'], usualRules: ['還原預設', 'Default rules'], ruleSet: ['規則', 'Rules'], invite: ['約朋友', 'Invite friends'], send: ['傳連結', 'Send link'], copy: ['複製連結', 'Copy link'], copied: ['複製咗', 'Copied'], sure: ['確定？', 'Sure?'], qr: ['戥腳二維碼', 'QR code to join'],
  pace: ['限時', 'Time limit'], pace_normal: ['打快啲', 'Quick'], pace_slow: ['慢慢打', 'Slow'], pace_none: ['不限時', 'None'],
  pace_normalNote: ['出牌 20 秒，上、碰、槓、食糊 8 秒', '20 seconds to discard, 8 to claim a tile.'], pace_slowNote: ['出牌 45 秒，上、碰、槓、食糊 20 秒', '45 seconds to discard, 20 to claim a tile.'],
  lost: ['斷咗線，重新連線中…', 'Connection lost. Reconnecting…'], asleep: ['電腦幫緊你打，撳一下自己打返', 'The computer is playing for you. Tap to take over.'], waitHost: ['等枱主批准…', 'Waiting for the host…'], letIn: ['好呀', 'Let them in'], turnAway: ['唔得', 'No'], out: ['電腦代打', 'Computer playing'],
  why_none: ['搵唔到呢張枱，請檢查枱號', 'No table has this code.'], why_full: ['呢張枱已經夠人', 'This table is full.'], why_over: ['呢場已經打完', 'This game is over.'], why_removed: ['枱主請咗你離開', 'The host removed you from the table.'],
  why_closed: ['太耐冇人，張枱已經收咗', 'Nobody was playing, so the table was cleared away.'], why_version: ['遊戲已更新，請重新載入呢一頁', 'The game has been updated. Reload this page.'], why_replaced: ['你已經喺另一個畫面開咗呢張枱', 'This table is open on another page.'],
  why_declined: ['枱主冇批准你戥腳', 'The host said no.'], why_noAnswer: ['枱主冇回覆，請再試', 'The host did not answer. Try again.'], why_empty: ['呢張枱而家冇人', 'Nobody is at this table now.'], why_later: ['而家未可以戥腳，請等一分鐘再試', 'You cannot join just now. Try again in a minute.'],
  why_busy: ['而家開唔到枱，請等一分鐘再試', 'No table can be opened now. Try again in a minute.'], why_offline: ['連唔到線，請檢查網絡再試', 'Could not connect. Check your connection and try again.']
};
// With a name or names in them.
const LINES = {
  waitStart: [(name) => `等 ${name} 開枱`, (name) => `Waiting for ${name} to start`],
  come: [(code) => `打返圈，枱號 ${code}`, (code) => `Hong Kong Mahjong, table ${code}`],
  knock: [(name) => `${name} 想戥腳`, (name) => `${name} wants to join`],
  paused: [(name, host) => `${name} 想戥腳，等 ${host} 決定`, (name, host) => `${name} wants to join. Waiting for ${host}.`],
  waitNext: [(names) => `等 ${names.join('、')}`, (names) => `Waiting for ${names.join(', ')}`]
};
const FAAN = { // concealed and man are no longer counted, but a game saved before 2027-01-02 may show them
  allChows: ['平糊', 'All chows'], selfDraw: ['自摸', 'Self-draw'], concealed: ['門前清', 'Fully concealed'], noFlowers: ['無花', 'No flowers'], ownFlower: ['正花', 'Own flower'],
  seatWind: ['門風', 'Seat wind'], roundWind: ['圈風', 'Round wind'], red: ['紅中', 'Red dragon'], green: ['發財', 'Green dragon'], white: ['白板', 'White dragon'], robKong: ['搶槓', 'Robbing a kong'],
  lastTile: ['海底撈月', 'Last tile'], mixedTerminals: ['花么九', 'Ones, nines and honors'], flowerSet: ['一台花', 'Set of four flowers'], kongDraw: ['槓上開花', 'Win after a kong'],
  allPongs: ['對對糊', 'All pongs'], halfFlush: ['混一色', 'One suit and honors'], sevenFlowers: ['花糊', 'Seven flowers'], smallDragons: ['小三元', 'Small dragons'], smallWinds: ['小四喜', 'Small winds'],
  fullFlush: ['清一色', 'One suit'], bigDragons: ['大三元', 'Big dragons'], doubleKongDraw: ['槓上槓', 'Win after two kongs'], bigWinds: ['大四喜', 'Big winds'], allHonors: ['字一色', 'All honors'],
  allTerminals: ['清么九', 'Ones and nines'], hiddenPongs: ['坎坎糊', 'Four concealed pongs'], nineGates: ['九子連環', 'Nine gates'], fourKongs: ['十八羅漢', 'Four kongs'], thirteenOrphans: ['十三么', 'Thirteen orphans'],
  heaven: ['天糊', 'Heavenly hand'], earth: ['地糊', 'Earthly hand'], man: ['人糊', 'First-draw win'], eightFlowers: ['大花糊', 'Eight flowers']
};
export const FAAN_TABLE = [
  [1, ['allChows', 'selfDraw', 'noFlowers', 'ownFlower', 'flowerSet', 'seatWind', 'roundWind', 'red', 'green', 'white', 'robKong', 'lastTile', 'mixedTerminals']],
  [2, ['kongDraw']], [3, ['allPongs', 'halfFlush', 'sevenFlowers']], [5, ['smallDragons']], [7, ['fullFlush']], [8, ['bigDragons']],
  [10, ['smallWinds', 'bigWinds', 'allHonors', 'allTerminals', 'hiddenPongs', 'nineGates', 'fourKongs', 'doubleKongDraw', 'thirteenOrphans', 'heaven', 'earth', 'eightFlowers']]
];
// How to make each, with an example where tiles say it better: see parse in tiles.js, with a space between sets.
const HOW = {
  allChows: ['四組都係順子，好似一二三，加一對眼。', 'Four runs of three in a suit, and a pair.', '123m 456p 234s 678s 55p'],
  selfDraw: ['食糊嗰隻牌係自己摸返嚟。', 'Draw the winning tile yourself.'],
  noFlowers: ['一隻花都冇摸到。', 'Draw no flower tiles.'],
  ownFlower: ['摸到自己門風嘅花，每隻一番。東係春梅，南係夏蘭，西係秋菊，北係冬竹。', 'Draw a flower of your seat wind, 1 faan each. In order, two each for East, South, West and North:', '春梅 夏蘭 秋菊 冬竹'],
  seatWind: ['三隻或者四隻自己門風。莊家係東，跟住係南、西、北。', 'Three or four of your seat wind. The dealer is East, and the next players in turn are South, West and North.'],
  roundWind: ['三隻或者四隻當時嘅圈風。東風圈係東，跟住係南、西、北。', 'Three or four of the wind of the round: East in the first round, then South, West and North.'],
  red: ['三隻或者四隻紅中。', 'Three or four red dragons.', '中中中'], green: ['三隻或者四隻發財。', 'Three or four green dragons.', '發發發'], white: ['三隻或者四隻白板。', 'Three or four white dragons.', '白白白'],
  robKong: ['人哋碰咗，再摸到第四隻加槓，你就食佢嗰隻。', 'Win on the tile another player adds to an exposed pong to make a kong.'],
  lastTile: ['摸牌牆最後一隻牌自摸。', 'Draw the last tile of the wall and win with it.'],
  mixedTerminals: ['對對糊，全部係一、九同字牌。', 'All pongs, using only ones, nines, winds and dragons. Added to All pongs.', '111m 999p 東東東 發發發 99s'],
  flowerSet: ['摸齊春夏秋冬，或者梅蘭菊竹。自己門風嗰隻再計正花。', 'Draw all four seasons, or all four plants. Your own flower among them counts as well.', '春夏秋冬 梅蘭菊竹'],
  kongDraw: ['開槓之後，補返嚟嗰隻牌自摸。已經計埋自摸。', 'Make a kong, and win with the tile you draw to replace it. Self-draw is included.'],
  allPongs: ['四組都係三隻或者四隻一樣嘅牌，加一對眼。', 'Four pongs or kongs, and a pair.', '222m 555p 888p 333s 77m'],
  halfFlush: ['得一門牌，加字牌。', 'Only one suit, with winds or dragons.', '123p 567p 999p 南南南 中中'],
  sevenFlowers: ['摸到七隻花就食糊。規則要開咗花糊。', 'Draw seven flowers and you win at once, if the rules have flower wins on.'],
  smallDragons: ['中發白，兩款有三隻或者四隻，一款做眼。', 'Two kinds of dragon as pongs or kongs, and the third as the pair.', '中中中 發發發 白白 123m 678p'],
  smallWinds: ['東南西北，三款有三隻或者四隻，一款做眼。', 'Three winds as pongs or kongs, and the fourth as the pair.', '東東東 南南南 西西西 北北 234s'],
  fullFlush: ['全部係同一門牌，冇字牌。', 'Only one suit, with no winds or dragons.', '123s 345s 777s 678s 99s'],
  bigDragons: ['中發白，每款都有三隻或者四隻。', 'All three dragons as pongs or kongs.', '中中中 發發發 白白白 456m 22p'],
  doubleKongDraw: ['開槓補牌，即刻再開槓，再補嗰隻牌自摸。已經計埋自摸。', 'Make a kong, make another with the tile you draw to replace it, and win with the next. Self-draw is included.'],
  bigWinds: ['東南西北，每款都有三隻或者四隻。', 'All four winds as pongs or kongs.', '東東東 南南南 西西西 北北北 55m'],
  allHonors: ['全部係字牌。', 'Only winds and dragons.', '東東東 西西西 中中中 白白白 發發'],
  allTerminals: ['全部係一同九，冇字牌。', 'Only ones and nines.', '111m 999m 111p 999s 11s'],
  hiddenPongs: ['四組都係三隻一樣嘅牌，全部自己摸返嚟，冇開過槓。食人哋打嘅牌，只可以係做眼嗰隻。', 'Four pongs, all drawn yourself, and no kong. Only the pair may be finished with a discard.', '333m 666p 222s 888s 北北'],
  nineGates: ['同一門牌，一同九各三隻，二到八各一隻，再加任何一隻。冇上、碰、槓過。', 'In one suit: three ones, three nines, one of each from two to eight, and any one more. No chow, pong or kong.', '1112345678999m 5m'],
  fourKongs: ['四副槓，加一對眼。', 'Four kongs and a pair.', '3333m 7777p 2222s 東東東東 88s'],
  thirteenOrphans: ['三門牌嘅一同九，加東南西北中發白，每款一隻，其中一款要有兩隻。', 'One of each: the ones and nines of all three suits, every wind and every dragon. Then a second of any of them.', '19m 19p 19s 東南西北 中發白 白'],
  heaven: ['莊家起手十四隻牌就食糊。', 'The dealer wins with the first fourteen tiles.'],
  earth: ['莊家打第一隻牌，閒家即刻食糊。', 'Win on the first discard of the dealer.'],
  eightFlowers: ['摸齊八隻花就食糊。規則要開咗花糊。', 'Draw all eight flowers, if the rules have flower wins on.', '春夏秋冬 梅蘭菊竹']
};
const YOU = ['你', 'You'];
// The computer players are neighbors: a name, and what everyone on the floor calls someone of that age or trade. Some have names of their own kind.
const NEIGHBORS = [
  { names: [['陳', 'Chan'], ['李', 'Lee'], ['張', 'Cheung'], ['黃', 'Wong'], ['何', 'Ho'], ['林', 'Lam'], ['梁', 'Leung'], ['吳', 'Ng'], ['劉', 'Lau'], ['周', 'Chow'], ['鄭', 'Cheng'], ['馮', 'Fung'],
      ['郭', 'Kwok'], ['曾', 'Tsang'], ['鄧', 'Tang'], ['許', 'Hui'], ['蘇', 'So'], ['羅', 'Lo'], ['葉', 'Yip'], ['潘', 'Poon'], ['楊', 'Yeung'], ['謝', 'Tse'], ['徐', 'Tsui'], ['麥', 'Mak'], ['譚', 'Tam'], ['余', 'Yu'], ['胡', 'Wu'], ['廖', 'Liu'], ['雷', 'Lui'], ['歐', 'Au']],
    call: [['師奶', 'Mrs. ', 'sinaai'], ['太', 'Mrs. ', 'taai'], ['生', 'Mr. ', 'saang'], ['伯', 'Uncle ', 'baak'], ['師傅', 'Chef ', 'chyu'], ['姑娘', 'Nurse ', 'gunoeng']] },
  { names: [['芳', 'Fong'], ['玲', 'Ling'], ['英', 'Ying'], ['萍', 'Ping'], ['娟', 'Kuen'], ['珍', 'Chun'], ['蓮', 'Lin'], ['琴', 'Kam'],
      ['霞', 'Ha'], ['娥', 'Ngo'], ['蘭', 'Lan'], ['群', 'Kwan'], ['笑', 'Siu'], ['銀', 'Ngan'], ['月', 'Yuet'], ['燕', 'Yin'], ['嬌', 'Kiu'], ['秀', 'Sau'], ['珠', 'Chu'], ['麗', 'Lai']],
    call: [['姐', '', 'ze'], ['姨', 'Auntie ', 'ji'], ['嬸', 'Auntie ', 'sam']] },
  { names: [['明', 'Ming'], ['強', 'Keung'], ['輝', 'Fai'], ['添', 'Tim'], ['榮', 'Wing'], ['華', 'Wah'], ['雄', 'Hung'], ['標', 'Biu'],
      ['龍', 'Lung'], ['德', 'Tak'], ['貴', 'Kwai'], ['昌', 'Cheong'], ['勝', 'Sing'], ['光', 'Kwong'], ['根', 'Kan'], ['財', 'Choi'], ['九', 'Kau'], ['泉', 'Chuen'], ['忠', 'Chung'], ['海', 'Hoi']],
    call: [['哥', '', 'go'], ['叔', 'Uncle ', 'suk'], ['伯', 'Uncle ', 'baak']] },
  { call: [['', '', 'dei', [['阿牛', 'Ah Ngau'], ['阿炳', 'Ah Bing'], ['阿堅', 'Ah Kin'], ['阿成', 'Ah Shing'], ['阿豪', 'Ah Ho'], ['阿杰', 'Ah Kit'], ['阿興', 'Ah Hing'], ['阿森', 'Ah Sum'], ['阿康', 'Ah Hong'], ['阿超', 'Ah Chiu']]],
    ['', '', 'band', [['Johnny', 'Johnny'], ['Ricky', 'Ricky'], ['Tony', 'Tony'], ['Kenny', 'Kenny'], ['Danny', 'Danny'], ['Sammy', 'Sammy'], ['Eddie', 'Eddie'], ['Jacky', 'Jacky'], ['Billy', 'Billy'], ['Peter', 'Peter']]],
    ['', '', 'disco', [['Mandy', 'Mandy'], ['Cindy', 'Cindy'], ['Wendy', 'Wendy'], ['Judy', 'Judy'], ['Nancy', 'Nancy'], ['Connie', 'Connie'], ['Sandy', 'Sandy'], ['Peggy', 'Peggy'], ['Winnie', 'Winnie'], ['Shirley', 'Shirley']]]] }
];
// These come only when the player asks for them.
const GUESTS = {
  popo: { names: NEIGHBORS[0].names, call: ['婆婆', 'Granny '] }, zai: { names: NEIGHBORS[2].names, call: ['仔', ''] },
  neoi: { names: [['玲玲', 'Ling Ling'], ['芳芳', 'Fong Fong'], ['珍珍', 'Chun Chun'], ['萍萍', 'Ping Ping'], ['欣欣', 'Yan Yan'], ['盈盈', 'Ying Ying'], ['詩詩', 'Sze Sze'], ['美美', 'Mei Mei']], call: ['', ''] },
  bb: { names: [['BB', 'Baby'], ['阿B', 'Ah B'], ['豬豬', 'Chu Chu'], ['豆豆', 'Dau Dau'], ['波波', 'Bo Bo'], ['包包', 'Bau Bau'], ['糖糖', 'Tong Tong'], ['樂樂', 'Lok Lok']], call: ['', ''] }
};
const FACES = {
  sinaai: ['師奶', 'Mrs. in curlers'], taai: ['太太', 'Mrs. in pearls'], ze: ['姐姐', 'Young woman'], ji: ['阿姨', 'Auntie'], saang: ['先生', 'Man in a tie'], go: ['哥哥', 'Young man'],
  suk: ['阿叔', 'Uncle with a pencil'], baak: ['阿伯', 'Old uncle'], popo: ['婆婆', 'Granny'], zai: ['細路仔', 'Boy'], neoi: ['細路女', 'Girl'],
  chyu: ['大廚', 'Chef'], gunoeng: ['護士', 'Nurse'], sam: ['阿嬸', 'Auntie in a straw hat'], dei: ['地盤工友', 'Site worker'], band: ['夾 Band 友', 'Band player'], disco: ['的士高女仔', 'Disco girl'], bb: ['BB', 'Baby']
};
const WINDS = [['東', 'East'], ['南', 'South'], ['西', 'West'], ['北', 'North']];

export const everyLetter = () => [...new Set(JSON.stringify([WORDS, FAAN, YOU, NEIGHBORS, GUESTS, FACES, WINDS, Object.values(LINES).flat().map(String)]) + '0123456789+−圈連莊餘隻番')].join('');
export const howLetters = () => Object.values(HOW).map((how) => how[0]).join(''); // only on paper, in the handwriting font

let lang = 0;
export const setLanguage = (code) => { lang = code === 'en' ? 1 : 0; };
export const english = () => lang === 1;
export const t = (key, other) => (WORDS[key] ?? LINES[key] ?? WORDS[other])[lang];
export const faceName = (face) => FACES[face][lang];
export const faanName = (key) => FAAN[key][lang];
export const faanHow = (key) => [HOW[key][lang], HOW[key][2]]; // the words, and the example or undefined
/* Four neighbors, one for each seat a computer may take, as [name, English name, face]: no name or title twice. The same seed gives the same
   four, so a table with friends goes by its code. faces: whoever has been chosen for a seat; seat 0 is the player's own, which nobody else gets. */
export function neighbors(seed, faces = []) {
  let n = 0x811c9dc5; for (const c of `${seed}`) n = Math.imul(n ^ c.charCodeAt(0), 0x01000193);
  const below = (k) => { n = (n + 0x6d2b79f5) | 0; let x = Math.imul(n ^ (n >>> 15), n | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) % k; };
  const kinds = [...NEIGHBORS]; for (let i = 3; i; i--) { const j = below(i + 1); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  const used = new Set(faces); const left = (list) => list.filter(([zh, , face]) => !used.has(face ?? zh));
  const pick = (list) => { const free = left(list); const one = free[below(free.length)]; used.add(one[2] ?? one[0]); return one; };
  return kinds.map((kind, seat) => {
    const face = seat ? faces[seat] : null; const own = face && (GUESTS[face] ?? NEIGHBORS.find((k) => k.call.some((c) => c[2] === face)));
    const from = own || (left(kind.call).length ? kind : NEIGHBORS.find((k) => left(k.call).length));
    const title = !own ? pick(from.call) : GUESTS[face]?.call ?? own.call.find((c) => c[2] === face); const name = pick(title[3] ?? from.names);
    return [name[0] + title[0], title[1] + name[1], face || title[2]];
  });
}
// Who sits where at a table with friends: a name, or the number of a computer player. null: a game against the computer.
let people = null; let crowd = neighbors(0); let from = '';
export const setPeople = (list, seed, faces = []) => { people = list; const is = `${seed} ${faces}`; if (is !== from) { from = is; crowd = neighbors(seed, faces); } };
// The face of a computer player; null for a friend.
export const crowdFace = (seat) => (!people ? crowd[seat][2] : typeof people[seat] === 'number' ? crowd[people[seat]][2] : null);
export const playerName = (seat) => (seat === 0 ? YOU : !people ? crowd[seat] : typeof people[seat] === 'number' ? crowd[people[seat]] : [people[seat], people[seat]])[lang];
export const windName = (wind) => WINDS[wind][lang];
export const roundName = (round) => (lang ? `${WINDS[round][1]} round` : `${WINDS[round][0]}風圈`);
export const dealerLine = (round, seat, repeats) => (lang
  ? `${roundName(round)}, ${seat ? `${playerName(seat)} deals` : 'you deal'}${repeats ? ` again (${repeats + 1})` : ''}`
  : `${roundName(round)}，${playerName(seat)}${repeats ? `連${repeats}` : '做莊'}`);
export const count = (n) => (lang ? `${n} left` : `餘 ${n} 隻`);
export const faanCount = (n) => (lang ? `${n} faan` : `${n} 番`);

const SUITS = ['Characters', 'Dots', 'Bamboo'];
const HONORS = ['East', 'South', 'West', 'North', 'Red dragon', 'Green dragon', 'White dragon', 'Spring', 'Summer', 'Autumn', 'Winter', 'Plum', 'Orchid', 'Chrysanthemum', 'Bamboo flower'];
export const tileName = (kind) => (lang ? (kind < 27 ? `${(kind % 9) + 1} ${SUITS[Math.floor(kind / 9)]}` : HONORS[kind - 27]) : nameOf(kind));
