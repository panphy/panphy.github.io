// The small print of the calendar on the start screen, as [Chinese, English]. Everything else on its pages is the real almanac.
export const JOKES = [
  ['「打埋呢圈就走」，信佢一成', '“Just one more round.” Nobody believes it'], ['阿媽話食飯，即刻食飯', 'Mom says dinner. That means now.'],
  ['上家話唔識打，小心佢', 'The “beginner” on your left is a shark'], ['「我差一隻咋」，次次都差一隻', '“One tile away!” Always one tile away.'],
  ['諗一隻牌三分鐘，飯都涼埋', 'Think any longer and dinner goes cold.'], ['出門記得熄爐', 'Did you turn the stove off?'],
  ['詐糊一次，笑足三年', 'One false win, three years of teasing.'], ['落雨先收衫，再食糊', 'Rain? Laundry first, then win.'],
  ['輸咗唔好賴張凳', 'Lost? Don’t blame the stool.'], ['洗牌洗得靚，摸牌未必靚', 'Lovely shuffling. Shame about the draw.'],
  ['話「求其打吓」嗰個最認真', '“Just for fun” means deadly serious.'], ['買餸記得攞葱', 'At the market, remember the spring onions.'],
  ['今晚飯後邊個洗碗？', 'Who is washing up tonight?'], ['電視較細聲啲，聽唔到人碰', 'TV down, please. We can’t hear “Pong!”'],
  ['摸到花唔使笑得咁大聲', 'It’s only a flower. No need to cheer.'], ['糖水未煲好，唔准散', 'Nobody leaves before the sweet soup.'],
  ['鄰居敲門，係想戥腳', 'A knock? The neighbor wants to join.'], ['唔見咗隻牌？睇吓枱底', 'Tile missing? Look under the table.']
];
export const DAYS = {
  元旦: ['今年一定早瞓（舊年都係咁講）', 'New Year: early to bed (like last year)'], 年初一: ['利是唔好即刻拆', 'Lunar New Year: save the red packets'],
  年初二: ['開年飯食飽先開枱', 'Lunar New Year: eat first, then play'], 年初三: ['今日唔拜年，喺屋企打牌', 'No visits today. Mahjong at home.'],
  聖誕節: ['交換禮物，又係毛巾', 'Christmas: another towel. How lovely.'], 聖誕節翌日: ['火雞仲未食完', 'Boxing Day: still eating that turkey'],
  中秋節翌日: ['月餅仲有成盒', 'Mid-Autumn: a whole box of mooncakes left'], 端午節: ['食咗三隻糭，坐低先', 'Dragon Boat Festival: three dumplings in'],
  中秋節後第二日: ['月餅仲有半盒', 'Mid-Autumn: half a box of mooncakes left'],
  勞動節: ['今日邊個都唔使洗碗', 'Labor Day: nobody washes up']
};
export const DONT = [['詐糊', 'False wins'], ['遲到', 'Being late'], ['拗番數', 'Arguing faan'], ['掛住睇戲', 'Watching TV'], ['臨時甩底', 'Backing out'], ['扮晒高手', 'Showing off'], ['催人出牌', 'Rushing people'], ['發脾氣', 'Sulking']];
export const GOOD = [['近風扇', 'by the fan'], ['對住電視', 'facing the TV'], ['近零食', 'by the snacks'], ['近窗口', 'by the window']];
export const BAD = [['近廁所', 'by the toilet'], ['對正廚房', 'by the kitchen'], ['電話隔籬', 'by the phone'], ['凳腳唔平', 'wobbly stool']];
const NAMES = { 元旦: 'New Year’s Day', 年初一: 'Lunar New Year’s Day', 年初二: 'Second day of Lunar New Year', 年初三: 'Third day of Lunar New Year', 年初四: 'Fourth day of Lunar New Year', 清明節: 'Ching Ming Festival', 耶穌受難節: 'Good Friday', 受難節翌日: 'The day after Good Friday', 復活節: 'Easter Monday', 勞動節: 'Labor Day', 佛誕: 'The Birthday of the Buddha', 端午節: 'Dragon Boat Festival', 回歸紀念日: 'HKSAR Establishment Day', 中秋節翌日: 'The day after Mid-Autumn Festival', 中秋節後第二日: 'Second day after Mid-Autumn Festival', 國慶日: 'National Day', 重陽節: 'Chung Yeung Festival', 聖誕節: 'Christmas Day', 聖誕節翌日: 'Boxing Day' };
export const holidayName = (name) => NAMES[name] ?? `The day after ${NAMES[name.replace(/翌日$/, '')] ?? 'a holiday'}`;
export const ANIMAL = { 鼠: 'Rat', 牛: 'Ox', 虎: 'Tiger', 兔: 'Rabbit', 龍: 'Dragon', 蛇: 'Snake', 馬: 'Horse', 羊: 'Goat', 猴: 'Monkey', 雞: 'Rooster', 狗: 'Dog', 豬: 'Pig' };
