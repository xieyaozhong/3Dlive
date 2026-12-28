// v345 島民的心事: who is fond of whom, what they ask the deity about it, and how it ends.
// A story runs by itself, a step every few hours: it opens, somebody else turns up (a rival, an admirer, the one the beloved is really
// looking at), and two or three times the lover comes to the shrine and asks what to do. The player picks one of a few ways, wise or
// foolish; how it goes depends on what the beloved is like. However it ends, the lover comes back to the shrine to give thanks.
// Children never take part. State: p.hearts { list, album, next, n, you }. Texts are templates: {a} the lover, {b} the beloved, {c} the other one, {d} yet another.
import * as C from './core.js';
import * as I2 from './isle2.js';
import * as BD from './bonds.js';

const HOUR = 3600000, DAY = 24 * HOUR, OPEN = 3, ASK = 2 * DAY, THANKS = 4 * DAY, ALBUM = 24;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const TYPES = {
  crush: ['單戀', '只有一個人知道的喜歡。', 26], mad: ['迷戀', '眼睛裡只看得到一個人。', 34], hot: ['熱戀', '一天不見就要寫三封信。', 58], plato: ['柏拉圖式', '不牽手，也不用解釋。', 46],
};
// What the beloved is like decides which way works.
export const TEMPER = {
  shy: ['害羞', '怕吵，太大的驚喜會讓人躲起來。'], lively: ['活潑', '喜歡熱鬧，最怕無聊。'], steady: ['穩重', '看重說到做到，不愛花言巧語。'], dreamy: ['愛作夢', '喜歡故事、星星和不實際的事。'], proud: ['好強', '不肯先低頭，但很吃誠意。'],
};
const TK = Object.keys(TEMPER), temperOf = x => TK[hash('t' + x.id + x.name) % TK.length];
// ---- the ways: [name, what it means, how likely it is to go well, liking by temper (shy lively steady dreamy proud), what it adds, good, bad]
const W = {
  letter: ['寫一封信', '字好不好看不要緊。', 52, [18, -6, 6, 16, 0], 16, '{b} 把信讀了四遍，摺好，放進枕頭底下。', '{a} 寫得太長，{b} 讀到第七頁就睡著了。'],
  gift: ['送親手做的東西', '歪歪的也沒關係。', 54, [10, 2, 12, 6, 2], 15, '{b} 每天都把那個歪歪的東西帶在身上。', '{b} 收下以後很客氣地問：「請問這是什麼？」'],
  cook: ['煮一頓飯', '先填飽肚子再說。', 55, [4, 10, 14, -4, 4], 16, '{b} 添了三碗飯，走的時候說：「明天也來好嗎？」', '鍋子燒黑了，兩個人一起吃了冷飯糰。'],
  help: ['默默幫忙', '什麼都不說，只是做。', 56, [14, -8, 20, 0, 6], 14, '{b} 早就發現柴火每天早上都會自己變多。', '{b} 以為是神社的功勞，還特地去參拜道謝。'],
  song: ['到窗下唱歌', '音不準也要唱完。', 42, [-20, 20, -8, 16, 2], 22, '{b} 推開窗，跟著唱了第二段。', '唱到一半，整排鄰居都把窗戶關上了。'],
  star: ['約去看星星', '帶一條毯子。', 50, [10, 0, -2, 26, -2], 20, '兩個人給同一顆星星取了名字，誰也沒有告訴別人。', '那天晚上全是雲。{b} 打了一百二十個噴嚏。'],
  friend: ['先好好做朋友', '不急，慢慢來。', 64, [16, 2, 14, 4, 4], 11, '{b} 開始什麼事都第一個告訴 {a}。', '{b} 說：「有你這個朋友真好。」{a} 笑了一整天，晚上才開始難過。'],
  bold: ['當著大家的面說出來', '一口氣，不要停。', 40, [-28, 20, 2, 4, 14], 28, '全島安靜了三秒，然後 {b} 笑著點了頭。', '{b} 紅著臉跑掉了，跑得比山豬還快。'],
  tea: ['請情敵喝杯茶', '看看對方是什麼樣的人。', 58, [6, 2, 12, 4, 8], 12, '一壺茶喝完，{c} 說：「你比我想的好。我們公平競爭吧。」', '兩個人聊得太開心，把 {b} 的事忘得一乾二淨。', 'c'],
  duel: ['和情敵比一場相撲', '輸的人幫忙挑水一個月。', 46, [-14, 18, -10, 0, 16], 20, '{a} 贏了，伸手把 {c} 拉起來。{b} 看見了那隻手。', '兩個人一起掉進海裡，{b} 只好拿毛巾來。', 'c'],
  rumor: ['說情敵的壞話', '只說一點點應該沒關係。', 20, [-16, -6, -28, -10, -12], 18, '居然有人信了。可是 {a} 那天晚上睡得很不好。', '話傳了一圈，傳回 {b} 耳朵裡，還多了好幾句。', 'c'],
  spy: ['跟在後面看一整天', '了解對方的喜好。', 24, [-24, -4, -14, 0, -10], 12, '{a} 發現 {b} 每天都會偷偷餵一隻三隻腳的貓。', '{b} 突然回頭。{a} 假裝自己是一棵樹。沒有成功。'],
  potion: ['喝下狐狸賣的戀愛藥', '瓶子上寫著「概不退換」。', 30, [-4, 8, -20, 12, -6], 26, '藥是假的，其實只是梅子汁。但是 {a} 因此有了勇氣。', '{a} 愛上了一隻鵝，整整三天。'],
  lot: ['抽一張籤，照著做', '籤上寫什麼就做什麼。', 50, [0, 6, -4, 12, 0], 15, '籤上寫著「往東走」。{a} 往東走，{b} 正好從東邊來。', '籤上寫著「多喝水」。{a} 喝了一整天的水。'],
  wait: ['什麼都不做，再等等', '也許對方會先開口。', 34, [12, -18, 6, 2, -4], 10, '第四天，{b} 自己走過來問：「你最近怎麼都不來了？」', '等著等著，{b} 認識了新的朋友。'],
  truth: ['把心裡的話全部說完', '好的壞的都說。', 50, [-2, 4, 20, 4, 10], 21, '{b} 聽完沉默了很久，說：「我也有話要說。」', '說得太快，順便把 {b} 做的菜很鹹也說出來了。'],
  sorry: ['先低頭道歉', '不管是誰的錯。', 60, [10, 4, 10, 0, 18], 14, '{b} 說：「其實我也有錯。」兩個人同時鞠躬，撞到了頭。', '{b} 問：「你知道你在為哪一件事道歉嗎？」{a} 不知道。'],
  cool: ['分開冷靜三天', '三天，不能偷看。', 48, [8, -14, 10, -4, 4], 9, '第三天晚上，兩個人在同一條路上遇見，都帶了燈來找對方。', '三天變成五天，五天變成很久。'],
  grand: ['用花蓋一座鳥居', '全島的花都要用上。', 34, [-22, 18, -14, 20, 10], 30, '{b} 從花做的鳥居下走過去，繞回來，又走了一次。', '蜜蜂先來了。所有人都躲進屋子裡。'],
  sick: ['裝病，等對方來看', '咳嗽要咳得像一點。', 26, [2, -6, -22, 2, -10], 16, '{b} 帶著粥來了，{a} 感動得真的發燒了。', '來的是醫生，帶著全島最苦的藥。'],
  vow: ['兩個人一起到神前', '不求什麼，一起合掌就好。', 60, [6, 4, 18, 12, 8], 22, '兩個人合掌的時候，鈴自己響了一下。', '{b} 沒有來。{a} 一個人敲了兩個人的鈴。'],
  thread: ['求神社辦一場結緣祭', '把線交給神明。', 48, [6, 12, 6, 16, 4], 22, '彩帶繞著繞著，{a} 和 {b} 手上拿的是同一條。', '彩帶打了結，三個人一起解到天黑。'],
  heart: ['跟著心走，去找 {c}', '變了就是變了，要好好說清楚。', 56, [0, 8, -4, 10, 0], 0, '{a} 先跟 {b} 說了對不起，才去敲 {c} 的門。', '{a} 兩邊都沒有說清楚，被兩個人一起罵了一頓。', 'c'],
  stay: ['留下來，把心收回來', '再看一次眼前的人。', 52, [8, 2, 16, 2, 8], 16, '{a} 想起 {b} 第一次對他笑的樣子，決定哪裡也不去。', '{a} 人留下來了，眼睛還是往別的方向看。'],
  letgo: ['放手，祝福對方', '不是輸，是喜歡的另一種。', 78, [6, 0, 10, 8, 4], 0, '{a} 替 {b} 摘了一束花，請 {c} 轉交。', '{a} 說了祝福，回家哭得連貓都過來坐在腳邊。'],
};
const POOL = {
  start: ['letter', 'gift', 'cook', 'help', 'song', 'star', 'friend', 'bold', 'spy', 'potion', 'lot', 'wait'], rival: ['tea', 'duel', 'rumor', 'gift', 'truth', 'letter', 'letgo', 'potion', 'grand'], chain: ['letgo', 'friend', 'truth', 'rumor', 'duel', 'wait', 'grand'],
  cold: ['truth', 'cook', 'wait', 'sick', 'star', 'letter', 'grand', 'cool'], fight: ['sorry', 'cool', 'cook', 'truth', 'wait', 'sick', 'gift'], change: ['heart', 'stay', 'truth', 'cool', 'lot'], vow: ['bold', 'vow', 'letter', 'grand', 'truth', 'thread', 'star', 'letgo'],
  circle: ['heart', 'stay', 'letgo', 'truth', 'tea', 'lot', 'potion', 'wait'], crowd: ['duel', 'tea', 'cook', 'rumor', 'gift', 'truth', 'letgo', 'grand', 'wait'],
  staff: ['help', 'friend', 'letter', 'letgo', 'lot', 'spy', 'cook', 'song'], quiet: ['friend', 'star', 'help', 'letter', 'truth', 'wait', 'vow'],
};
const FOOL = new Set(['rumor', 'spy', 'potion', 'sick', 'wait', 'grand', 'song']);
const ASKS = {
  start: ['我該怎麼讓 {b} 注意到我？', '神明，{b} 好像還不知道我的名字。'], rival: ['{c} 也在追 {b}。我該怎麼辦？', '我和 {c} 在 {b} 家門口撞在一起，兩個人手上都是花。'], chain: ['{b} 看的一直是 {c}……我還要繼續嗎？', '{b} 跟我聊了一個下午，全部都在講 {c}。'],
  cold: ['{b} 好幾天沒有理我了。', '最近 {b} 走路都繞開我。'], fight: ['我和 {b} 吵架了，為了晚飯要吃什麼。', '{b} 說我忘了一個很重要的日子。我想不起來是哪一天。'], change: ['我好像……開始想 {c} 了。這樣可以嗎？', '{c} 對我笑了一下，我把 {b} 的約忘了。'],
  crowd: ['{b} 門口有三個人，我排第三個。', '{c} 帶了米，{d} 帶了鍋子。我什麼都沒有帶。'], circle: ['我們三個人轉了一圈，誰都追不到誰。', '{c} 看我，我看 {b}，{b} 看 {c}。神明，該從哪裡解開？'],
  vow: ['我想跟 {b} 說清楚了。神明，怎麼說才好？', '明天就是約好的日子，我一整晚沒睡。'], staff: ['{b} 說，神前的人不能收花。', '我想天天看見 {b}，可是參拜一天只能一次。'], quiet: ['我不想要什麼，只想一直在 {b} 旁邊。可以嗎？', '大家問我和 {b} 是什麼關係，我答不出來。'],
};
const START = {
  crush: ['{a} 每天繞遠路，就為了從 {b} 家門口經過。', '{a} 替 {b} 撿過一次帽子，從那天起就不太會走路了。', '{a} 記得 {b} 說過的每一句話，包括「借過」。', '{b} 打了一個噴嚏，{a} 擔心了三天。'],
  mad: ['{a} 在三十七塊石頭上刻了 {b} 的名字，島上快沒有石頭了。', '{a} 夢見 {b} 三次，醒來就說這是天命。', '{a} 開始學 {b} 走路、說話，連打噴嚏都一樣。', '{a} 給 {b} 取了十二個小名，一個也沒說出口。'],
  hot: ['{a} 和 {b} 一見面就說個不停，連潮水都退了兩次。', '{a} 和 {b} 在祭典上牽了手，到現在還沒有放開。', '{a} 和 {b} 互相送便當，結果兩個人都吃太飽。', '{a} 和 {b} 分開不到一刻鐘，就開始寫信。'],
  plato: ['{a} 和 {b} 每天傍晚坐在一起看海，誰也不說話。', '{a} 和 {b} 交換書看，書裡夾滿了紙條。', '{a} 說：「我不求什麼，只要 {b} 好好的。」', '{a} 和 {b} 下了四十盤棋，一盤都沒有分出勝負。'],
  staff: ['{a} 參拜的次數突然變多了，因為 {b} 在神社當值。', '{a} 抽了十二張籤，只為了讓 {b} 解籤。', '{a} 說想當神職，其實只是想每天看見 {b}。', '{b} 遞給 {a} 一杯茶，{a} 捨不得喝，把杯子帶回家了。'],
};
// Who else turns up, and how it is told. rival: c wants b too; chain: b looks at c; admirer: c has liked a all along; crowd: a whole queue.
const TWIST = {
  rival: ['{c} 聽說了，隔天也學會了 {b} 愛吃的菜。', '{c} 也喜歡 {b}。兩個人在同一個路口送花，撞在一起。', '{b} 家門口開始排隊，{a} 排在第三個，{c} 排在第二個。', '{c} 說：「我先來的。」{a} 說：「我先喜歡的。」'],
  chain: ['原來 {b} 的眼睛一直看著 {c}。', '{b} 請 {a} 幫忙轉交一封信，信封上寫著 {c}。', '{a} 才發現，{b} 每次笑的時候，{c} 都在附近。'],
  admirer: ['{c} 看著 {a} 為 {b} 跑來跑去，什麼也沒說。', '{a} 淋了雨，撐傘過來的不是 {b}，是 {c}。', '{c} 每天都多做一份便當，今天也沒有送出去。'],
};
TWIST.crowd = ['{c} 和 {d} 也來了。{b} 的門口一早站了三個人，誰也不讓誰。', '{b} 收到三束花，都沒有寫名字。{a}、{c} 和 {d} 都說是自己送的。', '{a} 帶了魚，{c} 帶了米，{d} 帶了鍋子。{b} 只好煮了一頓飯請大家吃。'];
TWIST.circle = ['{a} 喜歡 {b}，{b} 喜歡 {c}，{c} 喜歡 {a}。三個人坐在一起，沒有人敢先開口。', '{b} 請 {a} 轉告 {c}，{c} 卻紅著臉問 {a} 今天有沒有空。'];
const LEAVE = ['{d} 先放棄了，說要去種西瓜。', '{d} 睡過頭，醒來就覺得好像沒那麼喜歡了。', '{d} 說：「你們慢慢排，我去釣魚。」'];
const QUIET = ['{a} 和 {b} 今天在橋上遇見，互相讓路讓了五次。', '{b} 問起 {a} 的事，問完又說只是隨口問問。', '{a} 把心事說給貓聽，貓走開了。', '島上的人開始打賭，賭 {a} 和 {b} 什麼時候會說清楚。', '{a} 買了兩份丸子，在路口站了很久。', '{b} 的窗台上多了一朵花，沒有人承認是誰放的。', '{a} 練習說話，對著同一塊石頭說了一個早上。', '下雨了，{a} 和 {b} 在同一個屋簷下躲了半天，都忘了雨早就停了。'];
const ALONE = ['神明沒有說話。{a} 自己決定了：「{w}」。'];
// ---- endings: [name of the ending, how it is told, what the lover says when coming back to the shrine]
export const ENDS = {
  wed: ['結為連理', ['{a} 和 {b} 在大家面前交換了杯子。連平常不哭的石匠都哭了。', '{a} 問，{b} 答，兩個人的聲音疊在一起，誰也沒聽清楚，可是大家都懂了。'], ['「謝謝神明。我們家的門以後都為您留一條縫。」', '「我們兩個一起來還願。以後要多拜一個人的份。」'], 60],
  pair: ['隔海的燈', ['{a} 和 {b} 住在不同的島。每天晚上兩邊各點一盞燈，亮三下就是晚安。', '{b} 說：「橋很長，可是走得到。」{a} 每三天走一次。'], ['「隔著海也沒關係。請保佑那座橋。」', '「昨晚對面的燈亮了四下。第四下是什麼意思，我想了一整夜。」'], 50],
  soul: ['最放心的人', ['{a} 和 {b} 沒有變成別人說的那種關係，卻比誰都熟悉對方的腳步聲。', '「這樣就很好。」{b} 說。{a} 點點頭，繼續看海。'], ['「我們說好了，誰先老，另一個就負責記得。」', '「沒有名字的關係，也可以來還願吧？」'], 50],
  yield: ['祝福的花', ['{b} 牽起了 {c} 的手。{a} 是第一個鼓掌的。', '{b} 和 {c} 走在前面，{a} 在後面替他們提燈。'], ['「哭了一個晚上，早飯還是很好吃。謝謝神明。」', '「我把花送出去了，手空了，心也輕了。」'], 45],
  turn: ['回頭的那個人', ['{a} 回頭一看，{c} 一直站在那裡，傘還撐著。', '{a} 問 {c} 等了多久。{c} 說：「沒有等，剛好在這裡而已。」'], ['「繞了好大一圈。神明早就知道了吧？」', '「原來我一直在看錯的方向。謝謝您沒有笑我。」'], 55],
  boat: ['紙船', ['{a} 把沒寄出去的信摺成紙船，放進海裡。船走得很穩。', '{b} 說對不起。{a} 說沒關係。兩句話都是真的。'], ['「沒有成，可是我很高興曾經這麼喜歡一個人。」', '「我把願望還給您。請給下一個人用。」'], 40],
  run: ['躲起來三天', ['{a} 丟臉得搬到島的另一頭，住了整整三天，靠野莓過活。', '全島的人都知道了。{a} 決定這輩子只跟石頭說話。說了兩天。'], ['「請您忘記這件事。全部。拜託了。」', '「野莓很好吃。下次心情不好還要去。」'], 40],
  mates: ['不打不相識', ['{a} 和 {c} 比到最後，變成了最好的朋友。{b} 被忘在一旁，鬆了一口氣。', '{a} 和 {c} 決定一起開船去釣魚。{b} 收到了最大的一條。'], ['「沒有追到人，倒是撿到一個兄弟。」', '「請保佑我們的船。還有，請保佑下次不要喜歡同一個人。」'], 45],
  round: ['三個人的飯桌', ['三個人說好什麼都不變，每個月一起吃一次飯。菜很多，話也很多。', '繩子沒有解開，三個人乾脆把它編成了一張網，一起去抓魚。'], ['「有些結不用解。綁著也很暖和。」', '「這個月輪到我煮。請保佑我不要煮焦。」'], 50],
  none: ['一個人也很好', ['{b} 說：「我誰都不選。我要去學做麵。」大家安靜了一下，然後開始點餐。', '{b} 請 {a} 坐下，倒了茶，說：「我喜歡現在的日子，一個人的。」'], ['「被拒絕了，可是麵真的很好吃。」', '「我懂了。喜歡一個人，也要喜歡他的自由。」'], 40],
  sweep: ['一起掃參道', ['{b} 說：「我不能陪你散步，可是每天早上可以一起掃參道。」{a} 說好。', '{b} 把自己的掃帚分了一把給 {a}。這件事，兩個人都沒有再提起。'], ['「我每天都掃得很慢。請神明不要說破。」', '「葉子掃完了，明天還會再掉。真是太好了。」'], 50],
  bow: ['隔著賽錢箱', ['{b} 深深行了一禮：「我的心已經交給神明了。」{a} 也回了一禮。', '{b} 替 {a} 寫了一張御守，裡面寫著「平安」，沒有別的意思。'], ['「輸給神明，不丟臉。」', '「以後我還是會來參拜，這次是真的來參拜。」'], 40],
  home: ['成為家人', ['{a} 把包袱搬進神社旁的小屋。{b} 說：「早上五點起床，可以嗎？」', '{b} 向神明告了假，只有一天。那一天，{a} 帶著 {b} 走遍了整座島。'], ['「從今天起，請您多多照顧我們兩個。」', '「五點真的好早。可是有人一起早起，就不早了。」'], 60],
  youfriend: ['口袋裡的話', ['{a} 把你說的話收進口袋，一路走回島上，走得很輕。', '{a} 想了三天，決定還是最喜歡和你當朋友。'], ['「謝謝你好好聽我說完。這比答應還難。」', '「我又可以好好走路了。下次散步，換我說笑話。」'], 45],
  youwalk: ['一起走的那段路', ['{a} 和你一起散步，走到太陽下山。{a} 說，這樣就夠了。', '{a} 記住了那條路上的每一塊石頭。'], ['「那天的散步，我會記到很老很老。」', '「我把那天踢的小石頭帶來了，放在您這裡。」'], 50],
  yousad: ['風太大了', ['你假裝沒聽見。{a} 也假裝沒說過。那天的風其實不大。', '{a} 笑著說「沒事」，走得比平常快很多。'], ['「不要緊的。我只是來把喜歡還給您。」', '「請您照顧那個人。他只是不知道怎麼回答。」'], 35],
};
// ---- the one who is fond of the player: said on a walk, face to face
const YOU = {
  open: ['{a} 最近總是在你散步的路上「剛好」出現。', '你走路的時候，{a} 會在後面算你的步數。'], ask: ['「那個……我喜歡你。說完了。我可以走了嗎？」', '「我練習了十七次。結果全部忘了。總之，我喜歡你。」'],
  ways: { kind: ['溫柔地說謝謝，然後婉拒', '好好看著對方說。', 'youfriend'], friend: ['先當好朋友吧', '這也是真心話。', 'youfriend'], walk: ['陪他走一段路', '從這裡走到海邊。', 'youwalk'], deaf: ['假裝沒聽見', '風好大。', 'yousad'] },
};

// Its own dice, thrown from the player, the story and the hour: the game's other chances are not touched by it.
const dice = q => { let h = hash(q) || 1; const next = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h; }; for (let i = 0; i < 3; i++) next(); return { int: (a, b) => a + next() % Math.max(1, b - a), hex: n => Array.from({ length: n }, () => (next() % 16).toString(16)).join('') }; };
const state = p => p.hearts ||= { list: [], album: [], next: 0, n: 0 };
const people = (p, any) => I2.isles(p).flatMap(I => I.people.filter(x => (any ? x.st !== 'gone' : x.st === 'ok') && x.kind !== 'child').map(x => ({ I, x, side: I.side || 'E' })));
const tag = q => ({ side: q.side, id: q.x.id, name: q.x.name, kind: q.x.kind, temper: temperOf(q.x) });
const staffOf = p => p.island ? C.shrineAnchors(p.island).flatMap(i => (p.island.tiles[i].residents || []).filter(r => r.name).map(r => ({ staff: r.id, id: r.id, name: r.name, role: r.role, temper: temperOf(r) }))) : [];
const real = (p, q) => q && !q.staff && !q.you ? people(p, true).find(o => o.side === q.side && o.x.id === q.id) : null;
const there = (p, q) => q && (q.you || (q.staff ? staffOf(p).some(r => r.id === q.id) : !!real(p, q)));
const pick = (L, rnd) => L[rnd.int(0, L.length)];
// The names of the others are kept with the line: they may be gone from the story later.
const say = (S, now, t, more = {}) => { if (S.c && t.includes('{c}')) more.c = S.c.name; if (S.d && t.includes('{d}')) more.d = S.d.name; S.log.push({ t: now, x: t, ...more }); if (S.log.length > 14) S.log.splice(1, 1); };
const inStory = (H, id) => H.list.some(S => [S.a, S.b, S.c, S.d].some(q => q?.id === id));
const mood = (p, q, n) => { const r = real(p, q); if (r) r.x.mood = Math.max(0, Math.min(100, (Number.isFinite(r.x.mood) ? r.x.mood : 60) + n)); };
const RITE_HELP = new Set(['knot', 'wedding', 'peace', 'share']);

// A new story. o (tests only): { type, on: 'isle'|'staff'|'you', twist }.
function begin(p, now, rnd, o = {}) {
  const H = state(p), all = people(p), open = all.filter(q => !q.x.mate && !inStory(H, q.x.id)), rest = new Set(H.album.slice(0, 5).map(S => S.a.id)), new_ = open.filter(q => !rest.has(q.x.id)), free = new_.length ? new_ : open; if (!free.length) return null;
  const A = pick(free, rnd), a = tag(A), staff = staffOf(p).filter(r => !H.list.some(S => S.on === 'staff')), others = all.filter(q => q.x.id !== a.id && !q.x.mate && !inStory(H, q.x.id) && !I2.related(A.I, A.x, q.x));
  const youOk = !H.list.some(S => S.b.you) && now - (H.you || 0) > 4 * DAY && I2.isles(p).some(I => I2.linked(I)), r = rnd.int(0, 100);
  let on = o.on || (youOk && r < 18 ? 'you' : staff.length && r < 40 ? 'staff' : 'isle'); if (on === 'isle' && !others.length) on = staff.length ? 'staff' : youOk ? 'you' : ''; if (on === 'staff' && !staff.length) on = others.length ? 'isle' : ''; if (!on) return null;
  const near = others.filter(q => q.side === a.side), b = on === 'you' ? { you: true, id: 'you', name: '', temper: '' } : on === 'staff' ? pick(staff, rnd) : tag(pick(near.length && rnd.int(0, 100) < 65 ? near : others, rnd));
  const elder = I2.stage(A.x, now) === 'elder', type = o.type || (on === 'you' ? 'crush' : elder ? 'plato' : pick(on === 'staff' ? ['crush', 'crush', 'mad', 'plato'] : ['crush', 'crush', 'mad', 'mad', 'hot', 'hot', 'plato'], rnd));
  const S = { id: rnd.hex(6), type, on, a, b, c: null, twist: '', heat: TYPES[type][2], rival: 0, left: on === 'you' ? 1 : type === 'mad' || o.twist ? 3 : 2 + rnd.int(0, 2), n: 0, used: [], log: [], t: now, at: now + (1 + rnd.int(0, 3)) * HOUR, st: 'on' };
  if (on === 'you') { H.you = now; say(S, now, pick(YOU.open, rnd)); } else say(S, now, pick(on === 'staff' ? START.staff : START[type], rnd));
  if (on !== 'you' && (o.twist || type === 'mad' || rnd.int(0, 100) < 72)) S.plan = o.twist || (type === 'hot' ? pick(['rival', 'crowd', 'admirer', 'change', 'change'], rnd) : pick(['rival', 'rival', 'crowd', 'crowd', 'chain', 'circle', 'circle', 'admirer', 'change', 'change'], rnd));
  if (['chain', 'circle'].includes(S.plan) && on === 'staff') S.plan = 'rival'; mood(p, a, 6); H.list.push(S); H.n++; return S;
}
function third(p, S, rnd) {
  const H = state(p), A = real(p, S.a), L = people(p).filter(q => !q.x.mate && q.x.id !== S.a.id && q.x.id !== S.b.id && q.x.id !== S.c?.id && !inStory(H, q.x.id) && !(A && I2.related(A.I, A.x, q.x))); if (!L.length) return null;
  const near = L.filter(q => q.side === S.a.side || q.side === S.b.side); return tag(pick(near.length ? near : L, rnd));
}
// What there is to ask just now.
function askKind(S) {
  if (S.left <= 1 && !(S.twist === 'circle' && S.c)) return S.twist === 'change' && S.n > 0 && !S.used.includes('heart') && !S.used.includes('stay') ? 'change' : 'vow'; if (S.twist === 'crowd' && S.d) return 'crowd'; if (S.twist === 'circle' && S.c) return 'circle'; if ((S.twist === 'rival' || S.twist === 'crowd') && S.rival > 0) return 'rival'; if (S.twist === 'chain') return 'chain'; if (S.twist === 'change' && S.n > 0) return 'change';
  if (S.on === 'staff') return 'staff'; if (S.type === 'plato') return 'quiet'; if (S.n === 0 && S.type !== 'hot') return 'start'; return S.type === 'hot' ? 'fight' : 'cold';
}
function ask(S, now, rnd) {
  if (S.on === 'you') { S.ask = { k: 'you', x: pick(YOU.ask, rnd), opts: Object.keys(YOU.ways), at: now, until: now + 4 * DAY }; S.at = S.ask.until; return; }
  const k = askKind(S), pool = POOL[k].filter(w => !S.used.includes(w) && (W[w][7] !== 'c' || S.c)), opts = []; if (k === 'change') opts.push('heart', 'stay'); else if (k === 'circle') { for (const w of ['heart', 'letgo']) if (!S.used.includes(w)) opts.push(w); } else if (k === 'chain') opts.push('letgo');
  const rest = pool.filter(w => !opts.includes(w)), fool = rest.filter(w => FOOL.has(w)), wise = rest.filter(w => !FOOL.has(w));
  while (opts.length < 3 && wise.length) opts.push(wise.splice(rnd.int(0, wise.length), 1)[0]); if (fool.length) opts.push(fool[rnd.int(0, fool.length)]); else if (wise.length) opts.push(wise[0]);
  for (let i = opts.length - 1; i > 0; i--) { const j = rnd.int(0, i + 1); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  S.ask = { k, x: pick(ASKS[k], rnd), opts, at: now, until: now + ASK }; S.at = S.ask.until;
}
// How likely a way is to go well.
function odds(p, S, w, now) {
  const X = W[w], t = TK.indexOf(S.b.temper); let n = X[2] + (t >= 0 ? X[3][t] : 0) + (S.heat - 40) / 4; if (S.type === 'mad') n -= 5; if (S.type === 'plato' && ['bold', 'grand', 'song'].includes(w)) n -= 14; if (S.on === 'staff' && ['bold', 'song', 'grand', 'gift'].includes(w)) n -= 14;
  const A = real(p, S.a), B = real(p, S.b); if (A && B && A.I === B.I) n += Math.min(12, I2.fondness(A.I, S.a.id, S.b.id) / 6); const air = (p.svc?.air || []).filter(a => a.until > now && RITE_HELP.has(a.k)).length; n += air * (w === 'thread' ? 22 : 7); if (w === 'thread' && !air) n -= 6;
  return Math.max(6, Math.min(94, n));
}
function act(p, S, w, now, rnd, alone) {
  if (S.on === 'you') { const y = YOU.ways[w] || YOU.ways.kind; S.ask = null; S.used.push(w); finish(p, S, y[2], now, rnd); return true; }
  const X = W[w], good = rnd.int(0, 1000) < odds(p, S, w, now) * 10; if (alone) say(S, now, ALONE[0], { w }); S.used.push(w); S.ask = null; S.n++; S.left--;
  say(S, now, w === 'letgo' && good && !S.c ? '{a} 替 {b} 摘了一束花，放在門口就走了。' : good ? X[5] : X[6], { w, ok: good ? 1 : 0 }); S.heat = Math.max(0, Math.min(100, S.heat + (good ? X[4] : -Math.round(6 + X[4] * .45)))); mood(p, S.a, good ? 8 : -7);
  if (S.c && (S.twist === 'rival' || S.twist === 'crowd')) S.rival = Math.max(0, S.rival + (w === 'tea' ? good ? -14 : -30 : w === 'duel' ? good ? -22 : 6 : w === 'rumor' ? good ? -16 : 20 : good ? -6 : 9)); if (w === 'rumor' && !good) S.heat = Math.max(0, S.heat - 12);
  if (w === 'letgo') { finish(p, S, S.c && S.twist !== 'admirer' && S.twist !== 'change' ? 'yield' : S.c ? 'turn' : S.on === 'staff' ? 'bow' : 'boat', now, rnd); return good; }
  if (w === 'heart') { finish(p, S, good && S.c ? 'turn' : 'run', now, rnd); return good; } if (w === 'tea' && !good && (S.twist === 'rival' || S.twist === 'crowd') && !S.d) { finish(p, S, 'mates', now, rnd); return good; }
  if (S.left <= 0) close(p, S, good, now, rnd); else S.at = now + (6 + rnd.int(0, 9)) * HOUR; return good;
}
// The last answer has been given.
function close(p, S, good, now, rnd) {
  const h = S.heat + (good ? 10 : -10), A = real(p, S.a), B = real(p, S.b), same = A && B && A.I === B.I; let e;
  if (S.on === 'staff') e = h >= 70 && good ? 'home' : h >= 32 ? 'sweep' : 'bow';
  else if (S.type === 'plato') e = h >= 42 ? (S.twist === 'admirer' && S.c && !good ? 'turn' : 'soul') : 'boat';
  else if (S.twist === 'chain') e = h >= 78 && good ? (same ? 'wed' : 'pair') : S.c ? 'yield' : 'boat';
  else if (S.twist === 'circle' && S.c) e = good ? h >= 70 ? (same ? 'wed' : 'pair') : 'round' : rnd.int(0, 2) ? 'round' : 'yield';
  else if ((S.twist === 'rival' || S.twist === 'crowd') && S.rival > h) e = S.c ? (rnd.int(0, 100) < 26 ? 'none' : 'yield') : 'none';
  else if (h >= 54) e = same ? 'wed' : 'pair'; else if (S.twist === 'admirer' && S.c) e = 'turn'; else e = h < 18 ? 'run' : pick(['boat', 'none', 'boat'], rnd);
  finish(p, S, e, now, rnd);
}
function finish(p, S, e, now, rnd) {
  const E = ENDS[e]; if (E[1].some(x => x.includes('{c}')) && !S.c) { e = S.on === 'staff' ? 'bow' : 'boat'; } const F = ENDS[e], i = rnd.int(0, F[1].length); say(S, now, F[1][i], { e }); S.st = 'thanks'; S.end = e; S.ask = null; S.back = F[2][rnd.int(0, F[2].length)]; S.at = now + (2 + rnd.int(0, 4)) * HOUR; S.wait = false;
  const A = real(p, S.a), B = real(p, S.b), D = real(p, S.c), join = (x, y) => x && y && x.I === y.I && I2.unite(p, x.I, x.x, y.x, now); if (e === 'wed') join(A, B); if (e === 'yield') join(B, D); if (e === 'turn') join(A, D);
  mood(p, S.a, { wed: 25, pair: 20, soul: 18, turn: 20, home: 25, sweep: 16, youwalk: 16, youfriend: 8, mates: 14, round: 14, yield: -4, boat: -8, none: -4, bow: -5, run: -14, yousad: -12 }[e] || 0); if (S.c) mood(p, S.c, { yield: 18, turn: 22, mates: 12, wed: -8, pair: -8 }[e] || 0);
}
// Everything that has come due. Returns true when something changed.
export function settle(p, now, test) {
  const H = state(p); let ch = false; if (!p.island || !I2.isles(p).length) return false; const rnd = dice((p.uid || '') + 'love' + H.n + Math.floor(now / HOUR)), o = test && test !== 'go' ? (([type, on, twist]) => ({ type: has(TYPES, type) ? type : '', on: on || '', twist: twist || '' }))(test.split(':')) : null; if (test) { if (o) H.list = []; for (const S of H.list) if (!S.ask && !S.wait) S.at = Math.min(S.at, now); }
  for (const S of [...H.list]) {
    let guard = 0; while (S.at <= now && guard++ < 12) {
      ch = true; const t = S.at;
      if (S.st === 'thanks') { if (!S.wait) { S.wait = true; S.at = t + THANKS; continue; } keep(p, S, now); break; }
      if (!there(p, S.a) || !there(p, S.b)) { H.list = H.list.filter(q => q !== S); break; } if (S.d && !there(p, S.d)) S.d = null; if (S.c && !there(p, S.c)) { S.c = S.d || null; S.d = null; if (!S.c) { S.twist = ''; S.rival = 0; if (S.ask && !S.ask.opts.every(w => W[w]?.[7] !== 'c')) S.ask = null; } }
      if (S.ask) { const L = S.ask.opts, w = S.on === 'you' ? 'friend' : L[rnd.int(0, L.length)]; act(p, S, w, t, rnd, S.on !== 'you'); continue; }
      if (S.plan && S.n >= (S.plan === 'change' || S.plan === 'admirer' ? 1 : 0) && !S.c) { S.c = third(p, S, rnd); if (S.c) { if (S.plan === 'crowd') { S.d = third(p, S, rnd); if (!S.d) S.plan = 'rival'; } S.twist = S.plan; say(S, t, pick(TWIST[S.plan === 'change' ? 'admirer' : S.plan], rnd)); if (S.twist === 'rival' || S.twist === 'crowd') S.rival = S.heat + rnd.int(-8, 14); S.plan = ''; S.at = t + (2 + rnd.int(0, 4)) * HOUR; continue; } S.plan = ''; }
      if (S.d && S.n > 0 && rnd.int(0, 100) < 55) { say(S, t, pick(LEAVE, rnd)); S.d = null; S.rival = Math.max(1, S.rival - 6); S.at = t + (2 + rnd.int(0, 4)) * HOUR; continue; }
      if (S.on !== 'you' && S.log[S.log.length - 1]?.q !== 1 && rnd.int(0, 100) < 34) { say(S, t, pick(QUIET, rnd), { q: 1 }); S.at = t + (3 + rnd.int(0, 5)) * HOUR; continue; }
      ask(S, t, rnd);
    }
  }
  const open = H.list.filter(S => S.st === 'on').length, n = people(p).length, cap = Math.min(OPEN, n < 2 ? 0 : n < 6 ? 1 : n < 11 ? 2 : 3);
  if (o) { const S = begin(p, now, rnd, o); if (S) S.at = now; ch = !!S; } else if (open < cap && now >= (H.next || 0)) { const S = begin(p, now, rnd); H.next = now + (S ? 14 + rnd.int(0, 16) : 6) * HOUR; ch = true; }
  return ch;
}
function keep(p, S, now) { const H = state(p); H.list = H.list.filter(q => q !== S); H.album.unshift({ id: S.id, type: S.type, on: S.on, a: S.a, b: S.b, c: S.c, d: S.d || null, end: S.end, back: S.back, log: S.log, t: now }); if (H.album.length > ALBUM) H.album.length = ALBUM; }
// The player answers; or takes what the lover brings back to the shrine.
export function answer(p, id, w, now) { const H = state(p), rnd = dice((p.uid || '') + id + w + now), S = H.list.find(q => q.id === id); C.ensure(S?.ask, '這件心事已經有答案了'); C.ensure(S.ask.opts.includes(w), '這件心事已經有答案了'); const ok = act(p, S, w, now, rnd), l = S.log.filter(q => q.w === w || q.e); return { id, w, ok: !!ok, lines: l.slice(-2).map(q => q.x), end: S.end || '', s: one(S, now) }; }
export function thanks(p, id, now) { const rnd = dice((p.uid || '') + id + 'thanks');
  const H = state(p), S = H.list.find(q => q.id === id); C.ensure(S && S.st === 'thanks' && S.wait, '還願的人已經回去了'); const f = ENDS[S.end][3]; p.faith = Math.min(C.MAX_FAITH ?? 1000000, (p.faith || 0) + f); const items = [];
  if (rnd.int(0, 100) < 60) { const L = C.pools[1].items.filter(k => has(C.items, k)), k = pick(L, rnd); p.inventory = { ...p.inventory, [k]: (p.inventory?.[k] || 0) + 1 }; items.push(k); } const s = one(S, now); keep(p, S, now); return { id, faith: f, items, back: S.back, end: S.end, s };
}
const who = q => !q ? null : ({ side: q.side || '', id: q.id, name: q.name, kind: q.kind || '', role: q.role || '', you: !!q.you, temper: q.temper ? TEMPER[q.temper][0] : '', like: q.temper ? TEMPER[q.temper][1] : '' });
const wayOf = (S, w) => S.on === 'you' ? { k: w, name: YOU.ways[w][0], desc: YOU.ways[w][1] } : { k: w, name: W[w][0], desc: W[w][1] };
function one(S, now) { return { id: S.id, type: S.type, typeName: TYPES[S.type][0], typeText: TYPES[S.type][1], on: S.on, a: who(S.a), b: who(S.b), c: who(S.c), d: who(S.d), twist: S.twist || '', heat: S.heat, log: S.log.map(l => ({ x: l.x, t: l.t, c: l.c || '', d: l.d || '', w: l.w ? wayOf(S, l.w).name : '', ok: l.ok, e: l.e ? ENDS[l.e][0] : '' })), ask: S.ask && S.ask.until > now ? { x: S.ask.x, k: S.ask.k, until: S.ask.until, opts: S.ask.opts.map(w => wayOf(S, w)) } : null, st: S.st, wait: !!S.wait, end: S.end || '', endName: S.end ? ENDS[S.end][0] : '', back: S.wait ? S.back : '', t: S.t }; }
export function view(p, now) { if (!p.island) return { hearts: null }; const H = state(p); return { hearts: { list: H.list.map(S => one(S, now)), n: H.n, album: H.album.length } }; }
export const album = (p, now) => state(p).album.map(S => ({ ...one({ ...S, st: 'over', heat: 0, wait: true }, now), t: S.t }));
// A game with somebody met on a walk: a few a day are worth a little faith; it always cheers them up.
const GAMES = 5, GAME_FAITH = 3;
export function play(p, side, id, now) {
  const I = I2.bySide(p, side); C.ensure(I, '那裡還沒有島'); const x = I2.cheerUp(I, id, 5); C.ensure(x, '他現在不在這裡'); const d = C.day(now); if (!p.isleGames || p.isleGames.day !== d) p.isleGames = { day: d, n: 0 };
  const f = p.isleGames.n < GAMES ? GAME_FAITH : 0; p.isleGames.n++; p.faith = Math.min(C.MAX_FAITH ?? 1000000, (p.faith || 0) + f); const m = BD.meet(p, side, id, 'rps', now, { int: (a, b) => a + Math.floor(Math.random() * (b - a)) }); return { bond: m.bond, up: m.up, items: m.items, more: m.faith, id, name: x.name, faith: f, left: Math.max(0, GAMES - p.isleGames.n) };
}
