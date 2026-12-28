// 島民的信仰 (v308).
//
// Left to themselves, the islanders of a satellite island begin to tell stories: about the oldest tree, the thing with
// the big teeth, the hand that always helps. What the island is, what has happened there and what the player gave them
// decide which belief wins. It starts as a rumour and grows into a faith, a fellowship, a cult with a small shrine and
// at last a tradition, and on the way it picks up rites, customs and legends. A legend begins as what really happened
// to someone on that island and gets less accurate each time it is told.
//
// The player can advise (which rite, which rule) and leave an offering once a day, but nobody waits for them for long.
// isle2.js calls note() when something happens and hour() once an hour; nothing here knows about the rest of the island.
const HOUR = 3600000, DAY = 24 * HOUR, TZ = 8 * HOUR;
export const STAGES = ['傳聞', '民間信仰', '講社', '祭祀', '傳承'], NEED = [0, 15, 60, 150, 320];
// How many rites and customs an island of each stage has settled on.
const RITES_AT = [0, 1, 2, 4, 5], EVERY = [1, 3, 7, 2, 4], CUSTOMS_AT = [0, 0, 1, 2, 3], ASK_REST = 8 * HOUR;
export const FOLK_MIN = 3, ASK_HOURS = 24, MYTHS = 8, RETELL = 1.5 * DAY, RITE_HOURS = 2;

// v337: every rite has several ways of being held. v: [name, what is written in the diary]; which one it is changes from time to time.
export const RITES = {
  ring: { name: '圓圈舞', desc: '手牽手圍著祭壇轉圈，轉到月亮出來為止。', at: 18, v: [['圓圈舞', '大家手牽手，圍著祭壇跳起了圓圈舞。'], ['雙圈舞', '大家分成內圈和外圈，反方向轉著跳，轉到都笑出來。'], ['扇子舞', '大家打開扇子，圍著祭壇跳舞，遠看像一朵會開合的花。'], ['花環舞', '大家戴著花、撒著花瓣，圍著祭壇跳舞。']] },
  lantern: { name: '放燈', desc: '把寫了名字的燈放出去，看它漂遠。', at: 19, v: [['放水燈', '大家走到海邊，把寫了名字的燈一盞一盞放到水上。'], ['放天燈', '大家在海邊一起放手，寫了願望的天燈慢慢升上天空。'], ['放花船', '大家折了小船，裝滿花瓣，從海邊送了出去。']] },
  stack: { name: '疊石', desc: '每個人放一顆石頭，疊得越高，來年越平安。', at: 9, v: [['疊石', '大家輪流在祭壇前放上一顆石頭，疊得高高的。'], ['疊貝殼', '大家把撿來的貝殼一片一片疊在祭壇前。'], ['疊米糕', '大家把圓圓的米糕疊在祭壇前，最上面放了一顆橘子。']] },
  feast: { name: '共食', desc: '大家坐成一圈，第一口留給神明。', at: 12, v: [['共食', '大家坐成一圈吃飯，第一口留給了神明。'], ['茶會', '大家坐成一圈喝茶，第一杯倒給了神明。'], ['湯鍋會', '大家圍著一鍋熱湯坐下，第一碗先端給神明。'], ['月見團子', '大家把團子疊成小山，一起看月亮。']] },
  march: { name: '繞島', desc: '扛著神像繞島一圈，讓神明看看自己的家。', at: 15, v: [['繞島', '大家扛起神像，熱熱鬧鬧地繞了島一圈。'], ['火把行', '大家舉著火把，護著神像繞了島一圈。'], ['花轎行', '大家把神轎插滿了花，一路灑著花瓣繞了島一圈。'], ['紙傘行', '大家撐著紙傘，陪神像繞了島一圈。']] },
  hush: { name: '靜默', desc: '什麼話都不說，只聽風和海的聲音。', at: 6, v: [['靜默', '大家一句話都不說，靜靜地坐在祭壇前。'], ['守燭', '每個人面前點了一根蠟燭，大家靜靜地守著。'], ['觀星', '大家躺在祭壇旁邊，誰也不說話，只看著天空。']] },
  mask: { name: '假面舞', desc: '戴上面具，今晚誰都可以是神明。', at: 20, v: [['假面舞', '大家戴上面具跳舞，誰也認不出誰。'], ['百獸舞', '大家戴上動物的耳朵和臉，學牠們跳舞。'], ['鬼面舞', '大家戴上紅鬼和青鬼的面具，把壞東西嚇跑。']] },
  leap: { name: '跳火', desc: '一個一個跳過去，把壞運氣留在另一邊。', at: 21, v: [['跳火', '大家一個一個跳過火堆，把壞運氣留在了另一邊。'], ['跳青焰', '大家在火裡撒了鹽，跳過青色的火焰。'], ['跳花圈', '大家一個一個跳過花圈，跳過去的人要說一件好事。']] },
  chant: { name: '海歌', desc: '對著遠方唱一首沒有歌詞的歌。', at: 17, v: [['海歌', '大家對著遠方，唱起了沒有歌詞的歌。'], ['吹海螺', '大家對著遠方吹響了海螺，隔了好一會兒才有回音。'], ['搖鈴唱', '大家搖著小鈴，對著遠方唱歌。']] },
  drum: { name: '迎神鼓', desc: '敲到神明醒來，或是鄰居來抗議。', at: 10, v: [['迎神鼓', '大家敲起了鼓，要請神明起床。'], ['對鼓', '兩面鼓一問一答，大家在旁邊打著拍子。'], ['竹筒鼓', '大家敲著長長短短的竹筒，敲出了一首曲子。']] },
  mochi: { name: '搗米糕', desc: '一個人搗、一個人翻，搗好先請神明吃。', at: 11, v: [['搗米糕', '大家輪流搗米糕，第一塊放到了祭壇上。'], ['搗草糕', '大家搗了綠色的草糕，整座島都是青草香。'], ['搗紅豆糕', '大家搗了紅豆糕，慶祝最近的好事。']] },
  rope: { name: '拔河', desc: '分成兩邊拔河，贏的那邊今年收成好。', at: 16, v: [['拔草繩', '大家分成兩邊拔草繩，喊得比海浪還大聲。'], ['拔彩繩', '大家拔一條五色的繩子，拔完一人剪一段帶回家。'], ['拔藤', '大家上山砍了一條長藤，分成兩邊拔到太陽下山。']] },
  pole: { name: '繞彩竿', desc: '拉著彩帶繞著竿子走，編出來的花紋就是今年的運勢。', at: 13, v: [['五色竿', '大家拉著五色彩帶繞竿子，編出了一條長長的辮子。'], ['花藤竿', '大家拉著花藤繞竿子，竿子上開滿了花。'], ['銀鈴竿', '大家拉著繫了銀鈴的帶子繞竿子，叮叮噹噹響了一下午。']] },
  kite: { name: '放風箏', desc: '把願望寫在風箏上，讓風帶去給神明看。', at: 14, v: [['菱形風箏', '大家把願望寫在風箏上，一起放上了天。'], ['鯉魚風箏', '大家放起了鯉魚風箏，天空像一片海。'], ['燕子風箏', '大家放起了燕子風箏，連真的鳥都飛過來看。']] },
  tale: { name: '說故事', desc: '長老說一段島上的傳說，大家圍著聽。', at: 20, v: [['說故事', '長老說起了島上的傳說，孩子們聽得忘了回家。'], ['皮影戲', '大家在布幕後面點了燈，用影子演出島上的傳說。'], ['布偶戲', '長老搬出布偶，演了一段島上的傳說。']] },
  wash: { name: '灑淨', desc: '把祭壇洗乾淨，也把自己洗乾淨。', at: 7, v: [['灑清水', '大家舀起清水，把祭壇洗得亮晶晶的。'], ['灑花瓣', '大家繞著祭壇灑花瓣，走過的地方都是香的。'], ['薰香', '大家拿著香爐繞祭壇走，煙慢慢飄到了天上。']] },
};
// v344 應事祭: what has just happened is answered with a rite of its own, on the evening of the same day. [rite, form, name, diary]
export const ANSWERS = {
  sick: ['hush', 1, '守夜燭', '有人生病了，大家輪流守著蠟燭，一直亮到天亮。'], hurt: ['feast', 2, '補湯會', '有人受了傷，大家燉了一鍋補湯，最大塊的肉留給他。'], birth: ['kite', 1, '報喜風箏', '島上多了一個孩子，大家放起鯉魚風箏，告訴全世界。'],
  death: ['lantern', 1, '送別燈', '大家放了一盞天燈，看著它變成一顆星星。'], gone: ['chant', 1, '喚歸螺', '大家對著海吹了一整晚的海螺，希望走丟的人聽得見。'], storm: ['rope', 0, '補橋繩', '暴風雨過後，大家一起搓了新的繩子，把橋綁得更牢。'],
  shark: ['mask', 2, '嚇鯊舞', '大家戴上鬼面在岸邊跳舞，想把鯊魚嚇走。'], fire: ['wash', 2, '謝火香', '火熄了以後，大家點了香，請火回去睡覺。'], harvest: ['mochi', 0, '謝田糕', '收成太好了，大家搗了米糕，第一塊埋回田裡。'], quarrel: ['feast', 1, '和解茶', '吵架的兩個人被拉到同一張桌子前，喝完茶就笑了。'],
  name: ['stack', 0, '立碑祭', '大家把新的島名刻在石頭上，每個人都伸手摸了一下。'], // v355
  yokai: ['drum', 1, '趕妖鼓', '大家對著山敲了一整晚的鼓，妖怪嫌吵，搬走了。'], famine: ['feast', 0, '分粥會', '米不多了，大家把粥分成一樣多的碗。'], sea: ['lantern', 0, '謝海燈', '落海的人平安回來了，大家放了水燈謝謝大海。'], lost: ['march', 1, '引路火', '大家舉著火把繞島一圈，讓迷路的人看得見家。'], fest: ['ring', 1, '餘興舞', '祭典結束了，可是誰也不想回家，又跳了一輪。'],
};
// Two beliefs that cannot stand each other, and two that get along.
const FEUDS = { flame: ['tide', 'snow', 'spring'], tide: ['flame'], snow: ['flame'], spring: ['flame'], cat: ['shark'], shark: ['cat', 'hand'], wind: ['stone'], stone: ['wind'], box: ['tree', 'spore'], tree: ['box'], spore: ['box'], elder: ['sweet'], sweet: ['elder'], star: ['heart'], heart: ['star'], hand: ['shark'], grain: [], cradle: [] };
const ALLIES = { tide: ['star', 'spring', 'shark'], star: ['tide', 'box'], tree: ['spring', 'spore', 'wind'], spring: ['tree', 'tide', 'grain'], grain: ['spring', 'flame', 'cradle'], flame: ['grain', 'sweet'], stone: ['heart', 'elder'], heart: ['stone', 'cradle'], elder: ['stone', 'cat'], cat: ['elder', 'sweet'], cradle: ['grain', 'heart', 'hand'], hand: ['cradle', 'wind'], wind: ['tree', 'hand'], spore: ['tree', 'snow'], snow: ['spore'], sweet: ['cat', 'flame'], shark: ['tide'], box: ['star'] };
const said = (r, v) => (RITES[r].v[v] || RITES[r].v[0])[1];
// core: island kinds that lean this way; ev: things that happen; likes: what they are glad to find on the altar.
export const BELIEFS = {
  tree: { names: ['千葉爺爺', '綠蔭婆婆', '最老的那棵樹'], origin: '島上最老的樹從來沒有倒過，島民說，是有人住在裡面。', custom: '砍樹之前要先問三聲「可以嗎」。', rites: ['ring', 'hush', 'march', 'feast'], core: ['meadow', 'sakura', 'bamboo', 'forest', 'rainforest', 'nordic'], ev: {}, likes: ['nature'] },
  stone: { names: ['不說話的石頭', '山腹公公', '坐著的那位'], origin: '有塊石頭不管怎麼搬，隔天都會回到原來的地方。', custom: '搬石頭的時候要說「借過」。', rites: ['stack', 'hush', 'drum', 'march'], core: ['crystal', 'mountain', 'peaks', 'rapanui', 'olympus', 'astral'], ev: { hurt: 2 }, likes: ['stone', 'solemn'] },
  tide: { names: ['潮音姥姥', '白浪娘娘', '海底的鼓手'], origin: '夜裡退潮的時候，聽得見有人在海底打拍子。', custom: '退潮時撿到的東西，一半要還給海。', rites: ['lantern', 'chant', 'drum', 'feast'], core: ['tide', 'coral', 'seabed', 'aegean', 'sea'], ev: { sea: 5 }, likes: ['water'] },
  shark: { names: ['大牙大人', '背鰭公公', '深水裡的影子'], origin: '海裡的大傢伙會把人帶走，與其害怕，不如好好招待牠。', custom: '每次出海，先丟一條最大的魚給牠。', rites: ['drum', 'mask', 'lantern', 'feast'], core: [], ev: { shark: 6, gone: 2 }, likes: ['water', 'solemn'] },
  star: { names: ['遠方的客人', '放星星的牧人', '第七顆星'], origin: '有顆星星每天晚上都停在島的正上方，像在看大家睡著了沒有。', custom: '孩子的名字要在晚上取，這樣星星才聽得到。', rites: ['chant', 'hush', 'lantern', 'ring'], core: ['starry', 'alien', 'stellar'], ev: { lost: 2 }, likes: ['tech', 'solemn'] },
  cat: { names: ['三花大人', '打呼嚕的神', '夜裡的綠眼睛'], origin: '每次要出事之前，貓都會先坐到門口。', custom: '貓睡著的地方，誰都不可以叫牠起來。', rites: ['feast', 'mask', 'hush', 'march'], core: ['cat'], ev: {}, likes: ['playful', 'water'] },
  flame: { names: ['不滅的火種', '灶頭娘娘', '紅舌頭公公'], origin: '第一晚升起的那堆火，到現在都沒有熄過。', custom: '灶裡的火要留一點給明天。', rites: ['leap', 'drum', 'feast', 'mask'], core: ['ember', 'festival', 'volcano', 'desert'], ev: { fire: 5, fest: 2 }, likes: ['festive'] },
  wind: { names: ['借風婆婆', '掀屋頂的那位', '北風童子'], origin: '暴風來的前一天，總有個老婆婆的聲音叫大家收衣服。', custom: '聽見風叫名字，千萬不要回頭。', rites: ['chant', 'march', 'ring', 'drum'], core: ['sky', 'cloud'], ev: { storm: 6 }, likes: ['playful', 'nature'] },
  grain: { names: ['第一粒米', '稻穗娘娘', '田裡的小老人'], origin: '播下去的第一粒米，長出了整座島的飯。', custom: '碗裡不能剩下一粒米。', rites: ['feast', 'drum', 'ring', 'march'], core: ['paddy', 'rice'], ev: { harvest: 4, famine: 4 }, likes: ['nature', 'festive'] },
  elder: { names: ['先人的燈', '海邊的爺爺奶奶', '記得名字的人'], origin: '離開的人沒有走遠，晚上海邊會多出幾盞燈。', custom: '團圓飯要多擺一副碗筷。', rites: ['lantern', 'hush', 'chant', 'feast'], core: ['yokai', 'jiufen'], ev: { death: 4, gone: 3 }, likes: ['solemn', 'stone'] },
  cradle: { names: ['搖籃婆婆', '送孩子的鳥', '第一聲哭'], origin: '島上第一個孩子出生那天，海安靜了一整天。', custom: '孩子出生，就在祭壇前種一朵花。', rites: ['ring', 'feast', 'lantern', 'chant'], core: [], ev: { birth: 6 }, likes: ['playful', 'nature'] },
  heart: { names: ['島的心', '會發光的蛋', '地底下的脈搏'], origin: '島會自己長大，因為底下有一顆心在跳。', custom: '每天早上把手放在地上，聽一聽島的心跳。', rites: ['drum', 'ring', 'hush', 'march'], core: ['formosa', 'city', 'divine'], ev: {}, likes: ['tech', 'stone'] },
  hand: { names: ['看不見的手', '雲上的鄰居', '肯幫忙的那位'], origin: '每次撐不下去的時候，總有一隻看不見的手推大家一把。', custom: '受了幫忙，要對著天空說謝謝。', rites: ['ring', 'march', 'chant', 'feast'], core: [], ev: { help: 2.2, gift: 1.6 }, likes: ['festive', 'solemn'] },
  box: { names: ['會想事情的盒子', '零號大人', '一直亮著的燈'], origin: '那個盒子沒有人修過，卻從來沒有壞掉，它一定在想事情。', custom: '經過的時候要小聲說話，不要打斷它想事情。', rites: ['hush', 'drum', 'mask', 'chant'], core: ['neon', 'future'], ev: {}, likes: ['tech'] },
  spore: { names: ['菇婆婆', '打傘的小神', '發光的鄰居'], origin: '下過雨的早上，蘑菇會排成一圈，中間剛好空出一個位子。', custom: '不可以踩進蘑菇圈，除非它請你進去。', rites: ['ring', 'mask', 'chant', 'hush'], core: ['mushroom'], ev: { lost: 1 }, likes: ['nature', 'playful'] },
  sweet: { names: ['糖的記憶', '甜嘴童子', '棉花雲娘娘'], origin: '聽說很久以前下過一場糖的雨，所以這裡的土是甜的。', custom: '吵架的兩個人，要分吃同一顆糖。', rites: ['feast', 'mask', 'ring', 'march'], core: ['candy'], ev: { quarrel: 3 }, likes: ['playful', 'festive'] },
  snow: { names: ['睡在雪裡的人', '白眉公公', '腳印的主人'], origin: '每年第一場雪的早上，都有一排腳印，只有來，沒有回去。', custom: '第一場雪要留一塊地不去踩。', rites: ['leap', 'hush', 'lantern', 'stack'], core: ['snow'], ev: { sick: 1.5 }, likes: ['festive', 'nature'] },
  spring: { names: ['泉眼娘娘', '井底的月亮', '水的奶奶'], origin: '水從來不乾，丟進去的願望也從沒有浮上來過。', custom: '喝第一口水之前，先灑三滴在地上。', rites: ['lantern', 'chant', 'stack', 'feast'], core: ['oasis', 'onsen'], ev: { sick: 2, bath: .5 }, likes: ['water', 'nature'] },
};
const MORE = { tree: ['pole', 'tale', 'wash'], stone: ['rope', 'tale', 'mochi'], tide: ['kite', 'wash', 'rope'], shark: ['rope', 'tale', 'chant'], star: ['kite', 'tale', 'pole'], cat: ['tale', 'kite', 'mochi'], flame: ['mochi', 'rope', 'tale'], wind: ['kite', 'pole', 'wash'], grain: ['mochi', 'rope', 'pole'], elder: ['tale', 'wash', 'mochi'], cradle: ['kite', 'tale', 'pole'], heart: ['wash', 'pole', 'rope'], hand: ['rope', 'mochi', 'wash'], box: ['kite', 'tale', 'wash'], spore: ['pole', 'tale', 'mochi'], sweet: ['mochi', 'pole', 'kite'], snow: ['mochi', 'rope', 'tale'], spring: ['wash', 'mochi', 'kite'] };
for (const [k, L] of Object.entries(MORE)) BELIEFS[k].rites.push(...L.filter(r => !BELIEFS[k].rites.includes(r)));
export const CUSTOMS = ['吃飯前先敲三下碗。', '出門要先踩左腳。', '不能對著海吹口哨。', '撿到的第一個貝殼要放回去。', '下雨天不吵架。', '月圓的晚上要把門打開一條縫。', '新蓋的屋子要先讓小孩進去跑一圈。', '說完悄悄話要摸一下木頭。', '借了鹽要還糖。', '睡前要跟島說晚安。'];
// Each legend is told three ways: what happened, what people remember, and what it has become. w: who, g: the god.
export const LEGENDS = {
  sick: ['退燒的那一夜', (w, g) => w + ' 發了高燒，躺了一整夜，天亮就好了。', (w, g) => w + ' 發燒那一夜，聽見門外有人煮藥，那是' + g + '。', (w, g) => g + '把病裝進葫蘆，丟到海的另一邊去了，那是為了' + w + '。'],
  hurt: ['借來的骨頭', (w, g) => w + ' 工作時受了傷，後來慢慢好了。', (w, g) => w + ' 的傷好得特別快，因為吹了一口氣的是' + g + '。', (w, g) => g + '拿自己的一根骨頭，換給了' + w + '。'],
  lost: ['霧裡的燈', (w, g) => w + ' 在霧裡迷了路，最後自己走了回來。', (w, g) => w + ' 迷路的時候，前面一直有一盞燈，提燈的是' + g + '。', (w, g) => g + '把整座島的霧一口一口吃掉，才找到了' + w + '。'],
  gone: ['沒有回來的人', (w, g) => w + ' 出去以後，就再也沒有回來。', (w, g) => w + ' 沒有走丟，是被請去作客了，主人是' + g + '。', (w, g) => w + ' 現在是划船的人，起風的晚上會回來看看，船上坐著' + g + '。'],
  sea: ['浪上的手', (w, g) => w + ' 從橋上掉進海裡，又被救了上來。', (w, g) => w + ' 落海的時候，有一個浪把人托了起來，那是' + g + '。', (w, g) => g + '和大海猜拳，連贏三次，才要回了' + w + '。'],
  fire: ['燒不掉的屋子', (w, g) => w + ' 的小屋失火了，大家提水救了一個晚上。', (w, g) => w + ' 的小屋失火時，往屋頂上一坐，把火坐熄的是' + g + '。', (w, g) => g + '打了個噴嚏才燒起那場火，後來賠了一整座山的木頭給' + w + '。'],
  yokai: ['贏回來的人', (w, g) => w + ' 被妖怪帶走，過幾天又回來了。', (w, g) => w + ' 被妖怪帶走以後，親自上門去討人的是' + g + '。', (w, g) => g + '跟妖怪下了三天三夜的棋，贏回了' + w + '。'],
  quarrel: ['換過來的碗', (w, g) => w + ' 和鄰居大吵了一架，後來又和好了。', (w, g) => w + ' 和鄰居吵架那天，半夜把兩家的碗全部換過來的是' + g + '。', (w, g) => g + '把吵架的聲音變成了鳥叫，第一個聽懂的是' + w + '。'],
  famine: ['最後一鍋飯', (w, g) => '存糧快吃完的時候，大家分著吃，撐過去了。', (w, g) => '存糧吃完那天，鍋底還剩一口飯，說「再挖挖看」的是' + g + '。', (w, g) => g + '把影子剪下來煮成粥，餵飽了整座島，所以到現在都沒有影子。'],
  storm: ['九十九個結', (w, g) => '暴風雨打了一整夜，大家守著橋到天亮。', (w, g) => '暴風雨那一夜，站在橋中間拉住欄杆的是' + g + '。', (w, g) => g + '拿自己的頭髮把橋綁在海底，綁了九十九個結。'],
  shark: ['海裡的那張嘴', (w, g) => w + ' 在岸邊遇到了鯊魚，平安回來了。', (w, g) => w + ' 遇到鯊魚那天，海面突然安靜下來，在跟牠說話的是' + g + '。', (w, g) => g + '養的狗就是那條鯊魚，忘了先打招呼的是' + w + '。'],
  birth: ['搖籃邊的花', (w, g) => w + ' 出生了，大家高興了好幾天。', (w, g) => w + ' 出生的時候，在門口放了一朵花的是' + g + '。', (w, g) => g + '從海上撿到一顆會笑的蛋，裡面睡著' + w + '。'],
  death: ['海邊的碑', (w, g) => w + ' 走完了一生，大家在海邊立了碑。', (w, g) => w + ' 走的那天，來帶路的是' + g + '。', (w, g) => w + ' 沒有離開，只是搬了家，新的鄰居是' + g + '。'],
  harvest: ['比屋頂還高的稻子', (w, g) => '那一年豐收，倉庫都裝不下。', (w, g) => '豐收那年，半夜偷偷幫大家插秧的是' + g + '。', (w, g) => g + '在田裡睡了一覺，醒來的時候，稻子已經長得比屋頂還高。'],
  gift: ['從天上來的東西', (w, g) => w + ' 收到一份遠方來的禮物。', (w, g) => w + ' 的禮物是有人託來的，託的人是' + g + '。', (w, g) => g + '每個月都到天上那座大神社去挑禮物，挑給' + w + '。'],
  fest: ['有兩個晚上那麼長', (w, g) => '那一次的祭典，大家玩到天亮。', (w, g) => '祭典跳到一半，隊伍裡多了一個人，大家都說那是' + g + '。', (w, g) => g + '玩得太高興，把太陽藏了起來，那天晚上有兩個晚上那麼長。'],
};
const TELL = ['', '長老又把這個故事說了一遍，和上次有點不一樣：', '這個故事已經變成了傳說：'];

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const stageOf = f => { let s = 0; NEED.forEach((n, i) => { if ((f?.dev || 0) >= n) s = i; }); return s; };
const hourOf = t => Math.floor((t + TZ) % DAY / HOUR), dayOf = t => Math.floor((t + TZ) / DAY);

// Something happened on the island: it counts towards what they come to believe in, and it may become a legend.
export function note(I, t, ev, who = '') {
  const F = I.folk ||= { ev: {}, tales: [] }; (F.recent ||= []).push({ ev, who, t }); if (F.recent.length > 10) F.recent.shift(); F.ev ||= {}; F.ev[ev] = Math.min(60, (F.ev[ev] || 0) + 1);
  if (!has(LEGENDS, ev)) return;
  if (!F.k) { (F.tales ||= []).push({ ev, who, t }); if (F.tales.length > 6) F.tales.shift(); return; }
  F.dev = (F.dev || 0) + (ev === 'gift' ? 1 : 3); tell(I, t, ev, who);
}
function tell(I, t, ev, who) {
  const F = I.folk, L = F.myths ||= [], same = L.filter(m => m.ev === ev), alone = ['famine', 'storm', 'harvest', 'fest'].includes(ev);
  // Storms and harvests are told about once; for people there may be two stories of a kind, the finished one giving way.
  if (same.length && (alone || same.some(m => m.who === who || m.v < 2))) return null; if (same.length >= 2) L.splice(L.indexOf(same[0]), 1);
  const m = { ev, who, at: t, told: t, v: 0 }; L.push(m);
  // The oldest legend that never grew is the first to be forgotten.
  if (L.length > MYTHS) { const i = L.findIndex(q => q.v < 2 && q !== m); L.splice(i >= 0 ? i : 0, 1); }
  return m;
}
export function mythText(m, name) { const L = LEGENDS[m.ev]; return L ? L[1 + Math.min(2, m.v)](m.who || '島民', name) : ''; }

function choose(I, taken, rnd) {
  const ev = I.folk?.ev || {}, seed = hash(I.side + (I.made || 0)); let best = 'heart', top = -1;
  for (const [k, B] of Object.entries(BELIEFS)) {
    let s = B.core.includes(I.type) ? 7 : 0; for (const [e, w] of Object.entries(B.ev)) s += Math.min(6, ev[e] || 0) * w;
    for (const c of I.cells) if (c && c.o && (c.o === 'catTower' && k === 'cat' || c.o === 'grave' && k === 'elder' || c.o === 'well' && k === 'spring' || c.o === 'hokora' && k === 'elder')) s += .5;
    if (k === 'heart') s += 3; s += (hash(k + seed) % 100) / 25 + rnd.int(0, 100) / 60; if (taken.includes(k)) s -= 9;
    if (s > top) { top = s; best = k; }
  }
  return best;
}
// Begin: `log` writes to the island's diary, `taken` lists what the player's other islands believe in.
export function begin(I, t, rnd, log, taken = [], head = 0, force) {
  const old = I.folk || {}, k = force && has(BELIEFS, force) ? force : choose(I, taken, rnd), B = BELIEFS[k], order = [...B.rites];
  I.folk = { k, name: B.names[rnd.int(0, B.names.length)], dev: head, born: t, ev: old.ev || {}, recent: old.recent || [], myths: [], rites: [], customs: [], order, offers: 0 };
  for (const q of (old.tales || []).slice(-3)) { const m = tell(I, q.t, q.ev, q.who); if (m) m.told = t; }
  log('folk', '島上開始流傳一個說法：' + B.origin + '大家把那位叫做「' + I.folk.name + '」。');
  // An island that has been lived on for a while has long made up its mind about most things, except for one question.
  const F = I.folk, s = F.stage = stageOf(F); while (F.rites.length < RITES_AT[s] - 1) F.rites.push(optionsOf(I, 'rite')[0]); while (F.customs.length < CUSTOMS_AT[s]) F.customs.push(optionsOf(I, 'custom')[0]);
  return F;
}
function optionsOf(I, kind) {
  const F = I.folk, B = BELIEFS[F.k];
  if (kind === 'rite') return [...new Set([...F.order, ...B.rites])].filter(r => !F.rites.includes(r) && has(RITES, r)).slice(0, 3); // (order: written down before there were more kinds)
  const own = F.customs.includes(B.custom) ? [] : [B.custom], rest = CUSTOMS.filter(c => !F.customs.includes(c)), s = hash(F.name + F.customs.length + I.side) % rest.length;
  return [...own, ...rest.slice(s), ...rest.slice(0, s)].slice(0, 3);
}
function settleAsk(I, pick, log, own) {
  const F = I.folk, a = F.ask; if (!a) return ''; delete F.ask; const o = a.opts[pick] ?? a.opts[0]; F.dev += 4;
  if (a.kind === 'rite') { F.rites.push(o); const s = (own ? '島民等不到你的回答，自己決定了：' : '島民聽了你的意見，') + '以後要用「' + RITES[o].name + '」來祭拜' + F.name + '。'; log('folk', s); return s; }
  F.customs.push(o); const s = (own ? '島民等不到你的回答，自己定下了規矩：' : '島民聽了你的意見，定下了規矩：') + o; log('folk', s); return s;
}
function ask(I, t, kind) { const opts = optionsOf(I, kind); if (opts.length) { I.folk.asked = t; I.folk.ask = { kind, opts, at: t, until: t + ASK_HOURS * HOUR }; } }
// The altar stands on open ground a little way from the core; `spots` are free cells, best first.
export function needsAltar(I) { return !!I.folk?.k && stageOf(I.folk) >= 1 && !I.cells.some(a => a && a.o === 'folk'); }

// One hour. env: { people (healthy count), rnd, log(k,text), cheer(n), faith(n) → how much was really given, place() }
export function hour(I, t, env) {
  const F = I.folk; if (!F?.k) return;
  const before = stageOf(F); F.dev = (F.dev || 0) + env.people * .04;
  if (F.ask && F.ask.until <= t) settleAsk(I, env.rnd.int(0, F.ask.opts.length), env.log, true);
  if (F.now && F.now.until <= t) delete F.now;
  // Legends change a little every time somebody tells them.
  const m = (F.myths || []).find(q => q.v < 2 && t - q.told >= RETELL);
  if (m && env.rnd.int(0, 100) < 12) { m.v++; m.told = t; F.dev += 1; env.log('folk', TELL[m.v] + mythText(m, F.name)); }
  const h = hourOf(t), d = dayOf(t);
  if (!F.now && env.people >= 2 && F.rites?.length) {
    // The first rite is held every day, the second every third day, the great one once a week, the fourth every other day, the fifth every fourth.
    const which = F.rites.map((r, i) => [r, i]).reverse().find(([r, i]) => RITES[r].at === h && F.last?.[r] !== d && d % (EVERY[i] || 7) === hash(F.name) % (EVERY[i] || 7));
    if (which) {
      const [r, i] = which, big = i === 2, n = RITES[r].v.length, v = (hash(F.name + r) + Math.floor(d / (EVERY[i] || 7))) % n; (F.last ||= {})[r] = d; F.now = { k: r, v, at: t, until: t + RITE_HOURS * HOUR, big }; F.held = (F.held || 0) + 1; F.dev += big ? 6 : 2; env.cheer(big ? 6 : 2);
      const g = before >= 2 ? env.faith(big ? Math.min(12, env.people * 2) : Math.min(4, env.people)) : 0;
      env.log('folk', (big ? '今天是「' + F.name + '」的大祭。' : '') + said(r, v) + (g ? '獻上 ' + g + ' 信仰值。' : ''));
    }
  }
  // What happened today is answered the same evening, once.
  if (!F.now && before >= 1 && env.people >= 2 && h >= 16 && h <= 21) {
    const e = (F.recent || []).slice().reverse().find(q => !q.done && t - q.t < 30 * HOUR && has(ANSWERS, q.ev) && !(F.recent.some(o => o.ev === q.ev && o.done && t - o.t < 3 * DAY)));
    if (e && env.rnd.int(0, 100) < 45) { const [k, v, n, text] = ANSWERS[e.ev]; e.done = 1; F.now = { k, v, at: t, until: t + RITE_HOURS * HOUR, big: false, n, why: e.ev }; F.held = (F.held || 0) + 1; F.dev += 3; env.cheer(3); env.log('folk', '「' + n + '」：' + text); }
    // Or they hold what they have learnt from the shrine island.
    else if (!e && F.learnt?.length && h === 19 && d % 3 === hash(F.name + 'l') % 3 && F.lastLearnt !== d) { const q = F.learnt[Math.floor(d / 3) % F.learnt.length]; F.lastLearnt = d; F.now = { k: q.kind, v: hash(q.k) % RITES[q.kind].v.length, at: t, until: t + RITE_HOURS * HOUR, big: false, n: q.name }; F.held = (F.held || 0) + 1; F.dev += 3; env.cheer(3); env.log('folk', '大家照著神社島的樣子，辦了一場小小的「' + q.name + '」。'); }
  }
  // A great rite is heard across the water: some neighbours bring fruit, others close their windows.
  if (F.now?.big && F.now.at === t) for (const o of env.others || []) { const G = o.I.folk; if (!G?.k) continue; if (FEUDS[F.k]?.includes(G.k)) { G.dev = Math.max(0, (G.dev || 0) - 2); G.feud = { k: F.k, t }; o.log('folk', '對岸「' + F.name + '」的大祭吵了一整天，' + G.name + '的信徒把窗戶都關上了。'); } else if (ALLIES[F.k]?.includes(G.k)) { G.dev = (G.dev || 0) + 2; F.dev += 2; o.log('folk', '聽說對岸在辦「' + F.name + '」的大祭，' + G.name + '的信徒送了一籃水果過去。'); } }
  const after = stageOf(F);
  if (after > (F.stage || 0)) {
    F.stage = (F.stage || 0) + 1; const s = F.stage;
    env.log('folk', ['', '越來越多人相信' + F.name + '，島上圍出了一座小祭壇。', F.name + '的信徒組成了講社，每個月輪流打掃祭壇。', '島民替' + F.name + '蓋了一間小祠，從此有了自己的祭典。', F.name + '的祭典成了這座島的傳統，孩子們都會背祂的故事。'][s]);
  }
  const s = F.stage || 0; if (!F.ask && t - (F.asked || 0) >= ASK_REST) { if (F.rites.length < RITES_AT[s]) ask(I, t, 'rite'); else if (F.customs.length < CUSTOMS_AT[s]) ask(I, t, 'custom'); }
  if (needsAltar(I)) env.place();
}
export function answer(I, pick, log, ensure) { const F = I.folk; ensure(F?.ask, '這件事已經決定好了'); const n = Number(pick); ensure(Number.isInteger(n) && n >= 0 && n < F.ask.opts.length, '沒有這個選項'); return settleAsk(I, n, log, false); }
// An offering for the altar, once a day. trait is what kind of block it is.
export function offer(I, day, trait, itemName, log, ensure) {
  const F = I.folk; ensure(F?.k, '這座島還沒有自己的信仰'); ensure(F.offered !== day, '今天已經供奉過了，明天再來');
  const liked = BELIEFS[F.k].likes.includes(trait); F.offered = day; F.offers = (F.offers || 0) + 1; F.dev += liked ? 9 : 5;
  const text = '長老把「' + itemName + '」放在' + F.name + '面前，' + (liked ? '大家都說，今晚一定會作好夢。' : '大家圍過來看了好久。'); log('folk', text); return { liked, text };
}
export function view(I, now, day) {
  const F = I.folk; if (!F?.k) return null; const s = Math.min(F.stage || 0, stageOf(F)), B = BELIEFS[F.k];
  return { k: F.k, name: F.name, origin: B.origin, stage: F.stage || 0, stageName: STAGES[F.stage || 0], dev: Math.floor(F.dev || 0), from: NEED[s], next: NEED[s + 1] || 0, born: F.born, held: F.held || 0, offers: F.offers || 0, offered: F.offered === day, likes: B.likes,
    rites: (F.rites || []).map((r, i) => ({ k: r, name: RITES[r].name, desc: RITES[r].desc, at: RITES[r].at, every: EVERY[i] || 7, v: RITES[r].v.map(x => x[0]) })), customs: F.customs || [],
    myths: (F.myths || []).slice().reverse().map(m => ({ title: LEGENDS[m.ev][0], text: mythText(m, F.name), v: m.v, at: m.at })),
    now: F.now && F.now.until > now ? { k: F.now.k, v: F.now.v || 0, until: F.now.until, big: !!F.now.big, n: F.now.n || '', why: F.now.why || '' } : null, learnt: (F.learnt || []).map(q => q.name), feud: F.feud && now - F.feud.t < 3 * DAY && BELIEFS[F.feud.k] ? F.feud.k : '',
    ask: F.ask ? { kind: F.ask.kind, until: F.ask.until, opts: F.ask.opts.map(o => F.ask.kind === 'rite' ? { k: o, name: RITES[o].name, desc: RITES[o].desc } : { name: o }) } : null };
}
export const small = I => I.folk?.k ? { k: I.folk.k, name: I.folk.name, stage: I.folk.stage || 0 } : null;
export function letter(I, isle) { const F = I.folk; return { title: '島上有了新的信仰', body: '島主好：\n\n' + BELIEFS[F.k].origin + '\n大家把那位叫做「' + F.name + '」，最近常常有人偷偷去拜。\n\n有空的話，來' + isle + '看看我們。\n\n島上的長老 敬上' }; }
export function rewind(I, ms) { const F = I.folk; if (!F) return; for (const q of F.tales || []) q.t -= ms; for (const m of F.myths || []) { m.at -= ms; m.told -= ms; } if (F.born) F.born -= ms; if (F.now) { F.now.at -= ms; F.now.until -= ms; } if (F.ask) { F.ask.at -= ms; F.ask.until -= ms; } if (F.asked) F.asked -= ms; for (const q of F.recent || []) q.t -= ms; delete F.offered; delete F.last; }
// v337 聯合儀式: taking part in one (joint.js) deepens the faith of an island that has one.
// v344: a rite of the shrine island is heard of here. o: { k, name, kind, a (aspect), about, echo, teach, ex }.
const SOLO = { fire: 'leap', dance: 'ring', table: 'feast', sky: 'lantern', gods: 'march', tug: 'rope', drums: 'drum', pole: 'pole' };
export function heard(I, now, o, name) {
  const F = I.folk; if (!F?.k) return null; let text = '', learnt = false; const kind = SOLO[o.kind] || o.kind;
  if (o.k === 'sharkoff' && F.k === 'shark') { F.dev = Math.max(0, F.dev - 5); return { text: F.name + '的信徒聽說神社島在趕鯊魚，整天都不跟人說話。' }; }
  if (o.k === 'sharkgod' && F.k === 'shark') { F.dev += 10; text = '神社島替' + F.name + '辦了一場祭典，信徒們感動得說不出話。'; }
  if (o.teach && has(RITES, kind) && !(F.learnt || []).some(q => q.k === o.k)) { (F.learnt ||= []).push({ k: o.k, name: o.name, kind, t: now }); if (F.learnt.length > 6) F.learnt.shift(); F.dev += 6; learnt = true; text = '島民把神社島的「' + o.name + '」學回來了，以後也會照著辦。'; }
  else if (o.echo) { F.dev += 4; text ||= '神社島辦「' + o.name + '」的時候，這邊也跟著一起，兩座島像是在對唱。'; }
  return text ? { text, learnt } : null;
}
export function together(I) { const F = I.folk; if (!F?.k) return; F.dev = (F.dev || 0) + 6; F.shared = (F.shared || 0) + 1; }
