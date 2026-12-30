import {wonderTerrain,WONDER_FEATURES,WONDER_LIKE,WONDER_REALM} from './wonder-terrain.js';
import {WEAR_CHANCE,rollWear,isWear} from './wardrobe.js';
// Game rules shared by the server. Pure functions, no I/O.
const N=21,key=(x,z)=>z*N+x,valid=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&z>=0&&x<N&&z<N;
const items={raise:'升地',path:'石板路',grass:'草地',water:'水池',rice:'稻田',tree:'樹木',bamboo:'竹林',flower:'花叢',lamp:'石燈籠',rock:'岩石',stonewall:'小石牆',torii:'鳥居',basin:'手水舍',jizo:'地藏',fox:'石狐',firefly:'螢火蟲',pier:'碼頭',city:'都市樓房',cybercity:'霓虹樓房',shop:'商店',cybershop:'霓虹商店',saisen:'賽錢箱',sakura:'櫻花樹',maple:'楓樹',hydrangea:'紫陽花',bench:'長椅',ema:'繪馬架',well:'古井',chochin:'提燈柱',bell:'梵鐘',stall:'屋台',pagoda:'五重塔',teahouse:'茶屋',xmastree:'聖誕樹',snowman:'雪人',giftbox:'聖誕禮物',candycane:'拐杖糖',reindeer:'麋鹿',pine:'黑松',iris:'花菖蒲',camellia:'山茶花',komainu:'狛犬',daruma:'達摩',tanuki:'狸貓擺飾',maneki:'招財貓',bonfire:'篝火',scarecrow:'稻草人',wisteria:'紫藤棚',zen:'枯山水',windbell:'風鈴架',castle:'天守閣',waterwheel:'水車小屋',kagura:'神樂殿',xtree_snow:'雪白聖誕樹',xtree_pink:'粉櫻聖誕樹',xtree_gold:'金飾聖誕樹',xtree_shrine:'和風聖誕樹',xtree_giant:'巨大聖誕樹',xwreath:'聖誕花圈',xsleigh:'聖誕雪橇',xgingerbread:'薑餅屋',xarch:'燈飾拱門',xglobe:'雪花水晶球',xcandle:'聖誕蠟燭',xsanta:'聖誕老人',xpenguin:'小企鵝',jfhouse:'山城老屋',jflantern:'紅燈籠串',jfstall:'九份攤販'};
const pools=[{weight:70,items:['raise','raise','path','path','grass','water','rice','flower','tree','rock','stonewall','lamp','bamboo','sakura','maple','hydrangea','pine','iris','camellia']},{weight:25,items:['torii','basin','jizo','fox','firefly','pier','shop','saisen','bench','ema','well','chochin','bell','stall','komainu','daruma','tanuki','maneki','bonfire','scarecrow','wisteria','zen','windbell','jflantern','jfhouse','jfstall']},{weight:5,items:['city','cybercity','cybershop','pagoda','teahouse','castle','waterwheel','kagura']}];
// Visitor keepsakes are placeable, but are outside the lottery and event pools.
Object.assign(items,{kappaSpring:'河童湧泉',tenguFan:'天狗羽扇台'});
// Hot-spring scenery (v178): drawn from the shop and set out around hot springs, above all on volcano islands.
Object.assign(items,{onsen:'露天溫泉',yuya:'湯屋',ashiyu:'足湯'});pools[1].items.push('onsen','ashiyu');pools[2].items.push('yuya');
Object.assign(items,{holotree:'投影樹',holoflower:'投影花叢',holosign:'全息看板'});pools[1].items.push('holotree','holoflower');pools[2].items.push('holosign');
// v200 主神 rewards: one exclusive block per personality, and two shabby blocks an offended deity hands back. Not in the draw pools.
Object.assign(items,{kamiSapling:'神木苗',kamiLantern:'神燈籠',kamiGohei:'金御幣',kamiOrb:'龍神玉',kamiIwakura:'磐座',kamiFox:'福狐像',kamiHalo:'星環神鏡',kareeda:'枯枝堆',yabureChochin:'破燈籠'});
// v203 blocks only a deity can make (神威 Lv3 and up).
Object.assign(items,{giftTide:'潮滿珠',giftSpring:'若水瓶',giftPeak:'靈峰石',giftGrove:'木靈祠',giftInari:'金狐火',giftSheaf:'初穗束',giftSun:'日輪鏡',giftCoin:'福錢樹',giftSeal:'御璽台',giftWard:'結界燈',giftCube:'神諭方塊',giftGate:'星門'});
Object.assign(items,{kamiDeer:'神鹿像',kamiToriiLight:'光之鳥居',kamiKoi:'金鯉池',kamiTree:'千年神木',kamiPhoenix:'鳳凰台',kamiCloud:'祥雲'});
// v207: more blocks — plants, shrine pieces, town features, New Year decorations and three extremely rare ones.
Object.assign(items,{ginkgo:'銀杏樹',willow:'垂柳',sunflower:'向日葵',lavender:'薰衣草',reeds:'蘆葦叢',cosmos:'波斯菊',lotus:'蓮花池',shimenawa:'注連石',omamori:'御守所',ryubasin:'龍口手水',taiko:'太鼓台',postbox:'郵筒',vending:'自動販賣機',ramen:'拉麵屋台',busstop:'公車站',koinobori:'鯉魚旗',takeakari:'竹燈籠',kadomatsu:'門松',kagamimochi:'鏡餅',senbon:'千本鳥居',shinme:'神馬像',windmill:'風車小屋'});
// v235 新春: blocks of the New Year festival, found only in its draw, its lucky bag and the New Year omikuji.
Object.assign(items,{shimekazari:'注連飾',hagoita:'羽子板',takoage:'正月風箏',etoGoat:'未年福羊'});
// v240 農曆新年 and 節分: found only in the 春節廟會 draw, the lion dance, 春節籤, sky lanterns and the oni of 節分.
// v245 廟口: prizes from the stalls' games, the sausage stand's dice and the procession.
Object.assign(items,{mermaidPearl:'人魚之珠'});
// v334 牌樓: everybody with an island is given one; the card game is played there (hana.js).
Object.assign(items,{hanaro:'牌樓'});
// v353: the 釣具店 and the 魚屋, one of each for everybody with an island, and six things only the 魚屋 makes, for fish.
Object.assign(items,{sharkJaw:'鯊魚大嘴門',whaleFount:'鯨魚噴泉',mermaidHarp:'人魚豎琴',postOffice:'郵局',tackleShop:'釣具店',fishShop:'魚屋',octoPots:'章魚壺',netRack:'漁網架',gyotaku:'魚拓掛軸',fishTank:'玻璃魚缸',livePond:'活魚池',tairyo:'大漁旗'});
Object.assign(items,{seijinArch:'成人之日花門',cloudHorse:'雲馬',risshunFuda:'立春大吉門札',umeTree:'梅樹',heartEma:'心形繪馬架',skyAltar:'天公燈座',hinaStand:'雛人形段飾',hanamiMat:'花見席',songkranBowl:'潑水銀缽',sandPagoda:'沙塔'});
Object.assign(items,{goshuinDesk:'朱印帖台',vowLanterns:'百燈架',pilgrimStone:'百日參拜石'});
Object.assign(items,{kite:'風箏',zongzi:'粽子',dragonBoat:'龍舟',magpieLamp:'鵲橋燈',waterLantern:'水燈',mooncake:'月餅',pomelo:'柚子',jadeRabbit:'玉兔'});
Object.assign(items,{sausageCart:'香腸攤車',marbleBoard:'彈珠台',balloonBunch:'氣球串',fairBear:'大熊娃娃'});
Object.assign(items,{redLantern:'大紅燈籠',springCouplet:'春聯門',firecracker:'鞭炮串',tangerine:'年桔',rabbitLantern:'兔子燈',skyLantern:'天燈',lionStatue:'醒獅',oniMask:'鬼面',fukumame:'福豆枡'});pools[0].items.push('ginkgo','willow','sunflower','lavender','reeds','cosmos');pools[1].items.push('lotus','shimenawa','omamori','ryubasin','taiko','postbox','vending','ramen','busstop','koinobori','takeakari','kadomatsu','kagamimochi');pools[2].items.push('senbon','shinme','windmill');
// v259: forty-one new blocks and a new top tier, 超級稀有, whose eight showpieces are found only at 1% in the draw.
Object.assign(items,{tulipBed:'鬱金香花圃',azalea:'杜鵑花叢',morningGlory:'牽牛花架',mossStone:'青苔石',stepStones:'飛石',bambooFence:'竹籬笆',pampas:'芒草',mushroomRing:'蘑菇圈',appleTree:'蘋果樹',orangeTree:'橘子樹',palmTree:'椰子樹',cactus:'仙人掌',pumpkinPatch:'南瓜田',teaBush:'茶樹叢',yukimi:'雪見燈籠',hokora:'路旁小祠',sakeBarrels:'酒樽堆',shishiodoshi:'鹿威',sweetsShop:'和菓子屋',lighthouse:'燈塔',gazebo:'涼亭',fountain:'噴水池',swing:'鞦韆',cafe:'咖啡館',flowerShop:'花店',bookshop:'古書店',beehive:'蜂箱',clockTower:'鐘樓',greenhouse:'玻璃溫室',carousel:'旋轉木馬',ferrisWheel:'摩天輪',hotAirBalloon:'熱氣球',treehouse:'樹屋',goldenPavilion:'金閣',dragonGate:'登龍門',moonGate:'月見門',cloudTorii:'雲上鳥居',sakuraGiant:'千年櫻',crystalShrine:'水晶神殿',dragonPillar:'昇龍柱',armillary:'渾天儀'});pools[0].items.push('tulipBed','azalea','morningGlory','mossStone','stepStones','bambooFence','pampas','mushroomRing','appleTree','orangeTree','palmTree','cactus','pumpkinPatch','teaBush');pools[1].items.push('yukimi','hokora','sakeBarrels','shishiodoshi','sweetsShop','lighthouse','gazebo','fountain','swing','cafe','flowerShop','bookshop','beehive');pools[2].items.push('clockTower','greenhouse','carousel','ferrisWheel','hotAirBalloon','treehouse');pools.push({weight:1,items:['goldenPavilion','dragonGate','moonGate','cloudTorii','sakuraGiant','crystalShrine','dragonPillar','armillary']});
// v342: twenty-nine blocks for the New Year fair (found there, in its lucky bag and in the New Year omikuji) and eighteen for the everyday draw.
Object.assign(items,{otoshidama:'壓歲錢袋',nyKoma:'彩繪陀螺',fukuwarai:'福笑畫板',mochiBana:'餅花',nyChochin:'迎春燈籠架',osechi:'年菜重箱',hamaya:'破魔矢',zoni:'雜煮鍋',karuta:'歌留多',fukuBag:'福袋堆',nandina:'南天竹',usuKine:'搗麻糬臼',shishimai:'獅子舞',amazakeCart:'甘酒攤',omikujiRack:'結籤架',kamakura:'雪屋',kakizome:'新春開筆',iwaiFan:'祝賀大扇',kotatsu:'暖桌',yukiUsagi:'雪兔盤',kobanChest:'小判寶箱',takarabune:'寶船',hatsuhi:'初日之出',joyaBell:'除夜鐘樓',fujiDream:'一富士二鷹三茄子',goldGoat:'開運金羊',hanabiStage:'新春花火台',asahiTorii:'旭日大鳥居',senbazuru:'千羽鶴塔',narcissus:'水仙花叢',snowCrocus:'雪割草',woodPile:'柴薪堆',birdHouse:'鳥屋',clayPots:'陶甕堆',bunting:'彩旗串',pinwheelRow:'彩色風車',flowerBarrow:'花推車',odenCart:'關東煮攤',rickshaw:'人力車',sundial:'石日晷',iceFishing:'冰釣小棚',musicBox:'音樂盒',observatory:'天文台',steamLoco:'蒸汽小火車',chimeArch:'風鈴迴廊',auroraLake:'極光湖',starWhale:'星海鯨'});pools[0].items.push('narcissus','snowCrocus','woodPile','birdHouse','clayPots','bunting','pinwheelRow','flowerBarrow');pools[1].items.push('odenCart','rickshaw','sundial','iceFishing','musicBox');pools[2].items.push('observatory','steamLoco','chimeArch');pools[3].items.push('auroraLake','starWhale');
// v348: sixty more for the everyday draw. Seven of them are floors: a draw gives six, they may lie on grass or paving, and everybody can walk on them.
Object.assign(items,{brickPath:'紅磚路',boardwalk:'木棧道',tilePath:'花磚地',whiteSand:'白沙灘',mossCarpet:'青苔庭',petalPath:'花瓣小徑',starPath:'星光步道',banana:'芭蕉叢',peonyBed:'牡丹花圃',spiderLily:'彼岸花',osmanthus:'桂花樹',melonPatch:'西瓜田',strawberryBed:'草莓園',cabbagePatch:'高麗菜田',lotusJar:'睡蓮水缸',grapeArbor:'葡萄架',roseArch:'玫瑰拱門',bougainWall:'九重葛花牆',bonsaiStand:'盆景松',tungTree:'油桐花樹',haystack:'稻草堆',bicycle:'腳踏車',picnicSpread:'野餐墊',hammock:'吊床',dogHouse:'柴犬小屋',sandbox:'沙坑',umbrellaYard:'紙傘曬場',persimmonRack:'曬柿架',weathercock:'風向雞',easel:'畫架',laundry:'曬衣繩',campTent:'露營帳篷',catCastle:'貓咪城堡',seesaw:'蹺蹺板',slidePark:'象鼻溜滑梯',phoneBooth:'復古電話亭',streetPiano:'街角鋼琴',gramophone:'留聲機',archeryRange:'弓道靶場',nobori:'祈願幟旗',powerStone:'力石',chinowa:'茅之輪',moonRabbits:'狛兔',threeCrow:'八咫烏像',suikinkutsu:'水琴窟',whiteSnake:'白蛇祠',goldMikoshi:'金漆神輿',granary:'高腳米倉',dyeHouse:'藍染坊',pottKiln:'陶窯',tofuShop:'豆腐店',bakery:'窯烤麵包坊',iceParlor:'冰果室',barberShop:'理髮廳',cableCar:'纜車站',oldCinema:'老戲院',worldTree:'世界樹',timeGlass:'時之沙漏',floatFalls:'浮島瀑布',moonPalace:'月宮'});pools[0].items.push('brickPath','boardwalk','tilePath','whiteSand','mossCarpet','petalPath','banana','peonyBed','spiderLily','osmanthus','melonPatch','strawberryBed','cabbagePatch','lotusJar','haystack','bicycle','picnicSpread','hammock','dogHouse','sandbox','umbrellaYard','persimmonRack','weathercock','easel','laundry','nobori','powerStone','granary');pools[1].items.push('grapeArbor','roseArch','bougainWall','bonsaiStand','tungTree','campTent','catCastle','seesaw','slidePark','phoneBooth','streetPiano','gramophone','archeryRange','chinowa','moonRabbits','threeCrow','suikinkutsu','dyeHouse','pottKiln','tofuShop','bakery','iceParlor','barberShop');pools[2].items.push('starPath','whiteSnake','goldMikoshi','cableCar','oldCinema');pools[3].items.push('worldTree','timeGlass','floatFalls','moonPalace');
const FLOORS=new Set(['brickPath','boardwalk','tilePath','whiteSand','mossCarpet','petalPath','starPath']),FLOOR_DRAW=6,OPEN_GROUND=new Set(['','flower','firefly','torii','pier',...FLOORS]);
// v358: swings of every sort for the everyday draw.
Object.assign(items,{swingPlank:'樹枝鞦韆',swingTyre:'輪胎鞦韆',swingBamboo:'高竹鞦韆',swingVine:'花藤鞦韆',swingDuo:'雙人搖椅',swingNest:'鳥巢鞦韆',swingPaw:'貓掌鞦韆',swingSakura:'櫻花鞦韆',swingTorii:'鳥居鞦韆',swingShip:'寶船鞦韆',swingMoon:'月亮鞦韆',swingCloud:'雲上鞦韆',swingGalaxy:'銀河鞦韆'});pools[0].items.push('swingPlank','swingTyre');pools[1].items.push('swingBamboo','swingVine','swingDuo','swingNest');pools[2].items.push('swingPaw','swingSakura','swingTorii','swingShip');pools[3].items.push('swingMoon','swingCloud','swingGalaxy');
// v368: a grade between 普通 and 稀有, and two above 超級稀有. 精良: the prettier ones of the everyday blocks, drawn from a slot of their own.
// 傳說: eight old tales, each of them still going on. 神話: the five holy beasts; while its stone stands on the shrine island, the beast
// itself lives in the sky above (myth.js). What is KEPT is never lost: nobody takes it away, and clearing the ground puts it into the bag.
Object.assign(items,{taleMomo:'桃太郎的桃',taleTake:'輝夜姬的竹',taleTama:'浦島玉手箱',taleTsuru:'報恩鶴的織機',taleChagama:'分福茶釜',taleIssun:'一寸法師的碗',taleHana:'花咲爺爺的樹',taleJizo:'笠地藏',taleRyomon:'鯉躍龍門',taleKitsune:'狐狸出嫁',taleTanabata:'七夕鵲橋',taleRyugu:'龍宮潮珠',beastDragon:'青龍',beastBird:'朱雀',beastTiger:'白虎',beastTurtle:'玄武',beastKirin:'麒麟'});pools.push({weight:0,items:['taleMomo','taleTake','taleTama','taleTsuru','taleChagama','taleIssun','taleHana','taleJizo','taleRyomon','taleKitsune','taleTanabata','taleRyugu']},{weight:0,items:['beastDragon','beastBird','beastTiger','beastTurtle','beastKirin']});
// Permanent sets share the existing block slots, one piece per set in each grade.
Object.assign(items,{kingyoBells:'金魚風鈴架',kingyoStand:'撈金魚攤',kingyoGate:'錦鯉燈門',kingyoMoon:'月映金魚樓',inariEma:'小狐繪馬',inariLamp:'狐火行燈',inariBasin:'白狐手水舍',inariNine:'稻荷九尾像',novaGarden:'流星花圃',novaGlass:'星砂沙漏',novaArch:'星河拱門',novaOrrery:'星軌觀測堂'});
export const THEME_KEYS=['kingyoBells','kingyoStand','kingyoGate','kingyoMoon','inariEma','inariLamp','inariBasin','inariNine','novaGarden','novaGlass','novaArch','novaOrrery'];
pools[0].items.push('kingyoBells','inariEma','novaGarden');
pools[1].items.push('kingyoStand','inariLamp','novaGlass');
pools[2].items.push('kingyoGate','inariBasin','novaArch');
pools[3].items.push('kingyoMoon','inariNine','novaOrrery');
const FINE=new Set(['kingyoBells','inariEma','novaGarden','sakura','maple','ginkgo','morningGlory','mushroomRing','appleTree','orangeTree','palmTree','pumpkinPatch','birdHouse','bunting','pinwheelRow','flowerBarrow','petalPath','tilePath','peonyBed','spiderLily','osmanthus','melonPatch','strawberryBed','lotusJar','bicycle','picnicSpread','hammock','dogHouse','sandbox','umbrellaYard','persimmonRack','weathercock','easel','laundry','nobori','powerStone','granary','swingPlank','swingTyre']),PLAIN=pools[0].items.filter(k=>!FINE.has(k)),KEPT=new Set([...pools[4].items,...pools[5].items]);
const RARITY=['普通','稀有','極稀有','超級稀有','傳說','神話'],LOW=new Set(['普通','精良']),TOP=new Set(['超級稀有','傳說','神話']);
// Limited events: their own draw, a direct buy and a one-time gift while the event runs. Items placed stay forever.
const EVENTS=[{id:'xmas2026',name:'聖誕祭',from:Date.UTC(2026,11,12,16),to:Date.UTC(2026,11,31,16),pool:[['candycane',12,3,'普通'],['giftbox',12,3,'普通'],['xcandle',11,3,'普通'],['xwreath',11,2,'普通'],['snowman',7,2,'稀有'],['reindeer',5,1,'稀有'],['w_hat_santa',3,1,'稀有'],['w_body_xsweater',3,1,'稀有'],['w_hand_candycane',2,1,'稀有'],['xpenguin',6,1,'稀有'],['xarch',5,1,'稀有'],['xglobe',4,1,'稀有'],['xgingerbread',4,1,'稀有'],['xtree_snow',3,1,'稀有'],['xtree_pink',2,1,'稀有'],['xmastree',3,1,'極稀有'],['xtree_gold',2,1,'極稀有'],['xtree_shrine',1.5,1,'極稀有'],['xsleigh',1.5,1,'極稀有'],['xsanta',1,1,'極稀有'],['xtree_giant',1,1,'極稀有']],buy:{xmastree:200,xtree_snow:240,xtree_pink:240,xtree_gold:320,xtree_shrine:320,xtree_giant:480},gift:{xmastree:1,giftbox:3}}];
// v235 新春祭 follows the Christmas draw: New Year blocks, kimono and masks, and a lucky bag (福袋) once a day.
EVENTS.push({id:'newyear2027',name:'新春祭',theme:'newyear',from:Date.UTC(2026,11,31,16),to:Date.UTC(2027,0,15,16),pool:[['kadomatsu',5,2,'普通'],['kagamimochi',5,2,'普通'],['shimekazari',5,2,'普通'],['omamori',3,2,'普通'],['otoshidama',3,2,'普通'],['nyKoma',3,2,'普通'],['fukuwarai',3,2,'普通'],['mochiBana',3,2,'普通'],['nyChochin',3,2,'普通'],['osechi',3,2,'普通'],['hamaya',3,2,'普通'],['zoni',3,2,'普通'],['karuta',3,2,'普通'],['fukuBag',3,2,'普通'],['nandina',3,2,'普通'],['hagoita',2,1,'稀有'],['takoage',2,1,'稀有'],['daruma',2,1,'稀有'],['maneki',2,1,'稀有'],['w_body_furisode',2,1,'稀有'],['w_face_okame',1.5,1,'稀有'],['w_hat_kanzashi',1.5,1,'稀有'],['usuKine',2,1,'稀有'],['shishimai',2,1,'稀有'],['amazakeCart',2,1,'稀有'],['omikujiRack',2,1,'稀有'],['kamakura',2,1,'稀有'],['kakizome',2,1,'稀有'],['iwaiFan',2,1,'稀有'],['kotatsu',2,1,'稀有'],['yukiUsagi',2,1,'稀有'],['kobanChest',2,1,'稀有'],['etoGoat',2,1,'極稀有'],['bell',1.5,1,'極稀有'],['shinme',1.5,1,'極稀有'],['pagoda',1,1,'極稀有'],['takarabune',1.5,1,'極稀有'],['hatsuhi',1.5,1,'極稀有'],['joyaBell',1.5,1,'極稀有'],['fujiDream',1.5,1,'極稀有'],['goldGoat',1.5,1,'極稀有'],['hanabiStage',1.5,1,'極稀有'],['asahiTorii',0.5,1,'超級稀有'],['senbazuru',0.5,1,'超級稀有']],buy:{kadomatsu:90,nyChochin:90,otoshidama:90,hagoita:160,kotatsu:180,kamakura:180,shishimai:200,etoGoat:360,takarabune:420,goldGoat:420},gift:{kagamimochi:1,fukuBag:1,otoshidama:1},show:['asahiTorii','senbazuru','takarabune','goldGoat','fujiDream','joyaBell','shishimai','kotatsu','kamakura'],fresh:29,bag:{price:150,count:6,rare:2}});
// v240 春節廟會: from 小年夜 to 元宵, lanterns, couplets and a lion, with a lucky bag once a day.
EVENTS.push({id:'lunar2027',name:'春節廟會',theme:'lunar',from:Date.UTC(2027,1,3,16),to:Date.UTC(2027,1,20,16),pool:[['redLantern',14,2,'普通'],['springCouplet',13,2,'普通'],['firecracker',13,2,'普通'],['tangerine',12,2,'普通'],['rabbitLantern',9,1,'稀有'],['skyLantern',8,1,'稀有'],['chochin',7,1,'稀有'],['omamori',6,1,'稀有'],['daruma',6,1,'稀有'],['maneki',5,1,'稀有'],['lionStatue',4,1,'極稀有'],['etoGoat',3,1,'極稀有']],buy:{redLantern:90,springCouplet:90,firecracker:90,tangerine:90,rabbitLantern:160,skyLantern:160,lionStatue:360},gift:{redLantern:1,tangerine:1},bag:{price:150,count:6,rare:2}});
const XTREES=new Set(['xmastree','xtree_snow','xtree_pink','xtree_gold','xtree_shrine','xtree_giant']);
const activeEvent=now=>EVENTS.find(e=>now>=e.from&&now<e.to)||null;
// The fair that opens within the next ten days, so that the page can show what is coming.
const nextEvent=now=>EVENTS.find(e=>e.from>now&&e.from-now<10*864e5&&e.show)||null;
function eventDraw(inv,random,ev,minRare=false){const list=minRare?ev.pool.filter(x=>x[3]!=='普通'):ev.pool;let r=random()*list.reduce((n,x)=>n+x[1],0);let pick=list[list.length-1];for(const x of list){r-=x[1];if(r<0){pick=x;break}}const [item,,quantity,rarity]=pick;if(isWear(item))return {inventory:{...inv},kind:'wear',item,quantity:1,rarity};return {inventory:{...inv,[item]:(inv[item]||0)+quantity},kind:'item',item,quantity,rarity}}
const COST_DRAW=30,COST_GENERATE=120,MAX_FAITH=1000000;
function ensure(ok,msg){if(!ok){const e=Error(msg);e.code='failed-precondition';throw e}}
const mixSeed=s=>{s=Math.imul(s^s>>>16,0x45d9f3b);s=Math.imul(s^s>>>16,0x45d9f3b);return (s^s>>>16)>>>0};
function seedRandom(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
const clone=v=>JSON.parse(JSON.stringify(v));
const cell=(h=0,t='grass',o='')=>({h,t,o});
// lore.g===2 (v208): the shrine draws its 主神 from the larger roster.
function shrine(grid,x,z,size,family,seed){const i=key(x+Math.floor(size/2),z+Math.floor(size/2)),h=grid[i].h;for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++){const j=key(x+dx,z+dz),f=grid[j].f,u=grid[j].u,cy=grid[j].cy;grid[j]=j===i?cell(h,'grass','shrine'):{...cell(h,'grass','shrine_part'),owner:i};if(f)grid[j].f=1;if(u)grid[j].u=1;if(cy)grid[j].cy=1}const names={moai:'復活島巨石陣',olympus:'奧林帕斯山神殿',valhalla:'北歐神話神殿',taiwanTemple:'台灣廟宇',parthenon:'帕德嫩神廟',tutPyramid:'圖坦卡門金字塔',mayaTemple:'瑪雅大神廟',mageTower:'法師塔',sunPhoenix:'日輪鳳凰大社',dragonFalls:'蒼龍瀧宮',foxGates:'千本稻荷大社',sakuraCloud:'八重櫻大社',snowCitadel:'白峰雪宮',lanternFair:'宵祭大神社',thunderDrum:'雷鼓神宮',tideTurtle:'玄武鎮海大社',lotusLake:'蓮華水社',teaSpring:'竹泉茶社',classic:'森守神社',forest:'青葉神社',urban:'天都大神社',cyber:'星環神宮',royal:'白鷺皇城御社',inari:'稻月神社',mountain:'雲峰神社',water:'水鏡神社',mirror:'水鏡神社',bamboo:'竹影神社',snow:'雪見神社',ruin:'苔生古祠',gongen:'金彩權現社',phantom:'幻光神社',fujiCourt:'藤霞神社',starTower:'星巡神宮',crane:'白鶴水宮',windChime:'風鈴神社',jiufen:'九份山城神社',kirizaka:'霧燈坂神社',sky:'天空神社',seabed:'海底神社',alien:'外星神社',stellar:'星際神社',peak:'險峰神社',volcano:'火山神社',taisha:'八雲大社',shinmei:'神明大宮',heian:'平安朱宮',sanzan:'三山連殿',goshinboku:'御神木社',tsukimi:'月見社',tenmangu:'梅香天滿宮',hachiman:'弓矢八幡宮',onbashira:'御柱神社',sengen:'富士淺間社',benten:'弁天池堂',ebisu:'惠比壽漁社',tanabata:'七夕星願社',ookami:'真神狼社'};const types={moai:'sea',olympus:'mountain',valhalla:'mountain',taiwanTemple:'sea',parthenon:'plain',tutPyramid:'plain',mayaTemple:'forest',mageTower:'mountain',sunPhoenix:'plain',dragonFalls:'water',foxGates:'rice',sakuraCloud:'forest',snowCitadel:'mountain',lanternFair:'plain',thunderDrum:'mountain',tideTurtle:'sea',lotusLake:'water',teaSpring:'forest',fujiCourt:'forest',starTower:'mountain',crane:'water',windChime:'plain',taisha:'sea',shinmei:'forest',heian:'plain',sanzan:'mountain',goshinboku:'forest',tsukimi:'water',volcano:'mountain',peak:'mountain',seabed:'sea',alien:'mountain',stellar:'plain',jiufen:'mountain',kirizaka:'mountain',forest:'forest',bamboo:'forest',ruin:'forest',inari:'rice',mountain:'mountain',snow:'mountain',water:'water',mirror:'water',tenmangu:'plain',hachiman:'plain',onbashira:'forest',sengen:'mountain',benten:'water',ebisu:'sea',tanabata:'plain',ookami:'forest'};const styles={moai:'aged',olympus:'ornate',valhalla:'sacred',taiwanTemple:'ornate',parthenon:'ornate',tutPyramid:'ornate',mayaTemple:'aged',mageTower:'sacred',sunPhoenix:'ornate',dragonFalls:'sacred',foxGates:'ornate',sakuraCloud:'ornate',snowCitadel:'sacred',lanternFair:'ornate',thunderDrum:'sacred',tideTurtle:'sacred',lotusLake:'sacred',teaSpring:'simple',fujiCourt:'simple',starTower:'sacred',crane:'ornate',windChime:'simple',heian:'ornate',sanzan:'ornate',volcano:'ornate',peak:'ornate',seabed:'sacred',sky:'sacred',alien:'sacred',stellar:'sacred',cyber:'sacred',phantom:'sacred',royal:'ornate',urban:'ornate',gongen:'ornate',forest:'aged',ruin:'ruin',tenmangu:'ornate',hachiman:'ornate',sengen:'ornate',benten:'ornate',tanabata:'sacred',ookami:'aged'};const a=grid[i];a.complex={size,x,z,style:styles[family]||'simple',family};a.lore={type:types[family]||'plain',seed,name:(names[family]||'月庭神社')+'・'+String(seed%10000).padStart(4,'0'),g:2};a.residents=[];return i}
// Starting islands are nature only. Royal, city and future-city shrines appear later and rarely (generation tickets).
// Every island also gets its own coastline, terrain style and season, so no two starts look alike.
const START_THEMES=['forest','mountain','rice','jiufen','city','peaks','volcano'];
const NATURE_THEMES=['forest','mountain','rice','jiufen','peaks','volcano'];
// City shrines (都市 / 未來都市) only appear on 都市神社 islands, and never on nature islands (v170).
const CITY_FAMILIES=new Set(['urban','cyber']);
const noCity=list=>list.filter(([k])=>!CITY_FAMILIES.has(k));
const weighted=(list,R)=>{let r=R()*list.reduce((n,[,w])=>n+w,0);for(const [k,w] of list){r-=w;if(r<0)return k}return list[0][0]};
// tier: 'normal' (first island and generation-ticket reset), 'silver' (bigger, rarer) or 'gold' (largest, rarest).
function makeIsland(seed,theme='random',tier='normal',forceSky=false,forceSeabed=false,forceHidden=''){
  // Emulator tests can ask for one landform by name: "land:<shape or feature>[:<theme | temple family | sky | alien | stellar>]".
  if(typeof forceHidden==='string'&&forceHidden.startsWith('land:')){
    const [,want,how='forest']=forceHidden.split(':');forceHidden='';
    for(let k=0;k<3000;k++){
      const s2=seed+k*7919+k*k*3,isl=how==='sky'?makeIsland(s2,'random',tier,true):how==='alien'||how==='stellar'||WONDER_FAMILIES.includes(how)?makeIsland(s2,'random',tier,false,false,how):makeIsland(s2,how,tier);
      if(isl.terrain===want||isl.feature===want)return isl;
    }
  }
  // v232 異域神殿: chosen outright, one of the eight temples comes with its own landscape. Silver and gold make it bigger.
  if(theme==='wonder'){
    const roll=seedRandom(mixSeed(seed^0x3c6ef372)),w=WONDER_FAMILIES.includes(forceHidden)?forceHidden:WONDER_FAMILIES[Math.floor(roll()*WONDER_FAMILIES.length)],base=['forest','mountain','rice'][Math.floor(roll()*3)];
    for(let k=0;k<8;k++){const isl=buildIsland(seed+k*1000003+k*k*17,base,tier,false,w);if(isl)return isl}
    for(let k=0;k<6;k++){const isl=buildIsland(seed+k*104729,base,tier,true,w);if(isl)return isl}
    throw new Error('island generation failed')
  }
  // Hidden landscape (v168): a random roll can land on the sky shrine — floating islets joined by rope bridges.
  if(!START_THEMES.includes(theme)&&(forceSky||!forceHidden&&seedRandom(seed^0x5bd1e995)()<(SKY_CHANCE[tier]??SKY_CHANCE.normal)))for(let k=0;k<10;k++){const isl=buildSkyIsland(seed+k*7919+k*k*31,tier);if(isl)return isl}
  // Hidden landscape (v177): the 海底神社 itself is the main shrine, deep under the waves.
  if(!START_THEMES.includes(theme)&&(forceSeabed||!forceHidden&&seedRandom(mixSeed(seed^0x51ab3d))()<(SEABED_CHANCE[tier]??SEABED_CHANCE.normal)))for(let k=0;k<3;k++){const isl=buildSeabedIsland(seed+k*31337,tier);if(isl)return isl}
  // Hidden landscapes (v224): 外星神社 inside a crater, and 星際神社 on rocks adrift over a sea of stars.
  if(!START_THEMES.includes(theme)&&(forceHidden==='alien'||!forceHidden&&seedRandom(mixSeed(seed^0x2f6b1d))()<(ALIEN_CHANCE[tier]??ALIEN_CHANCE.normal)))for(let k=0;k<8;k++){const isl=buildAlienIsland(seed+k*104729,tier);if(isl)return isl}
  if(!START_THEMES.includes(theme)&&(forceHidden==='stellar'||!forceHidden&&seedRandom(mixSeed(seed^0x6c8e9a))()<(STELLAR_CHANCE[tier]??STELLAR_CHANCE.normal)))for(let k=0;k<30;k++){const isl=buildSkyIsland(seed+k*7919+k*k*31,tier,'stellar');if(isl)return isl}
  // Normal islands usually have a 3×3 shrine. Only random, ordinary
  // landscapes can roll a 4×4 wonder. Keep its identity across terrain retries.
  let wonder=null;
  if(!START_THEMES.includes(theme)){
    theme=NATURE_THEMES[Math.floor(seedRandom(mixSeed(seed^0x7f4a7c15))()*NATURE_THEMES.length)];
    // v231: a 九份山城 is its own world; the exotic temples come only to forest, mountain and rice islands.
    if(tier==='normal'&&['forest','mountain','rice'].includes(theme)){
      const roll=seedRandom(mixSeed(seed^0x95ddbac5));
      if(roll()<.22)wonder=WONDER_FAMILIES[Math.floor(roll()*WONDER_FAMILIES.length)];
    }
    // Emulator tests name the temple they want to look at.
    if(WONDER_FAMILIES.includes(forceHidden)){wonder=forceHidden;tier='normal';if(!['forest','mountain','rice'].includes(theme))theme='forest'}
  }
  if(theme==='peaks'){for(let k=0;k<16;k++){const isl=buildPeaksIsland(seed+k*7919+k*k*13,tier);if(isl)return isl}theme='mountain'}
  for(let k=0;k<8;k++){const isl=buildIsland(seed+k*1000003+k*k*17,theme,tier,false,wonder);if(isl)return isl}
  for(let k=0;k<6;k++){const isl=buildIsland(seed+k*104729,theme,tier,true,wonder);if(isl)return isl}
  throw new Error('island generation failed');
}
// Gold generation ticket: richer terrain, a 4x4 shrine from the rare families, and a fully dressed island.
// v177 grand shrines: 大社造 (taisha), 神明造 (shinmei), 平安朱宮 (heian) and three halls side by side (sanzan).
// 4×4 structures have their own pool. Roll the size before selecting a family.
const WONDER_FAMILIES=['parthenon','tutPyramid','mayaTemple','mageTower','moai','olympus','valhalla','taiwanTemple'];
const GRAND_FAMILIES=[...WONDER_FAMILIES,'sunPhoenix','dragonFalls','foxGates','sakuraCloud','snowCitadel','lanternFair','thunderDrum','tideTurtle'];
const grandWeights=weight=>GRAND_FAMILIES.map(name=>[name,weight]);
const GOLD_FAMILIES=[...grandWeights(1.5),['royal',2.5],['urban',2],['cyber',2],['gongen',1.5],['phantom',1.5],['starTower',1.4],['crane',1.6],['fujiCourt',1.3],['windChime',1.1],['mirror',1],['taisha',1.8],['shinmei',1.8],['heian',1.7],['sanzan',1.6]];
// v287: 九份老屋 come in eight styles; 九份攤販 are the night-market stalls (same order as the page's JF_STALLS).
const JF_HOUSE_STYLES=8,JF_STALLS=['sausage','taro','fishball','kueh','peanut','tanghulu','balloon','ring','marble'],JF_STALL_W=[22,14,12,10,12,8,8,7,7];
const GOLD_DRESSING={city:{chochin:3,bench:2,flower:4},forest:{bamboo:4,flower:4},mountain:{rock:4,bamboo:3},rice:{rice:6,water:3},jiufen:{jflantern:5,chochin:2,jfstall:2}};
function makeGoldIsland(seed,theme='random',forceSky=false,forceSeabed=false,forceHidden=''){const isl=makeIsland(seed,theme,'gold',forceSky,forceSeabed,forceHidden);isl.gold=true;return isl}
// Decoration for a gold island, applied a few kinds at a time (see goldDress) so each request stays light.
const WONDER_DRESSING={rapanui:{tree:2,flower:8,rock:5,jizo:0,fox:0},olympus:{tree:5,flower:8,bench:2,jizo:0,fox:0},nordic:{tree:9,flower:5,rock:3,jizo:0,fox:0},formosa:{tree:7,flower:8,bench:2,fox:0},alien:{tree:0,flower:2,jizo:0,fox:0,rock:5,firefly:7,lamp:5},cosmos:{tree:0,flower:2,jizo:0,fox:0,basin:0,firefly:7,lamp:5},aegean:{flower:8,bench:2},desert:{rock:4,flower:8},rainforest:{tree:9,flower:7},astral:{rock:4,firefly:5}};
function goldDressPlan(isl){const extra=WONDER_DRESSING[isl.terrain]||GOLD_DRESSING[isl.theme];return Object.entries({lamp:6,saisen:1,basin:1,tree:6,flower:6,jizo:2,fox:2,firefly:3,...(extra||{})})}
// A step that would leave no room for a generation-ticket shrine is undone.
function goldDress(isl,steps,seed){
  const shared={},wonder=WONDER_DRESSING[isl.terrain];
  for(const [tool,n] of steps){
    const before=clone(isl.tiles);
    try{
      const {placed}=autoPlace(isl,{[tool]:n},tool,n,seed+tool.length*131,{
        batch:true,inPlace:true,minWalk:wonder?TIERS.gold.minWalk:0,ctx:shared.ctx,ctxOut:shared
      });
      const variant=({tree:81,rock:82,flower:83})[tool];
      if(variant&&wonder)for(const i of placed)isl.tiles[i].v=variant;
      expandIsland(isl,seed,'land');
    }catch{
      isl.tiles=before;
      shared.ctx=undefined;
    }
  }
  return isl;
}
// ---------- Sky shrine (v168, hidden) ----------
// A central islet with the shrine and 3–5 smaller islets around it, all floating high above the sea and joined by
// rope bridges. Floating land is marked f:1 and bridge decks b:1 (a deck is a walkable path tile over the void),
// so walking, reachability and worship work exactly like on any other island.
const SKY_CHANCE={normal:.05,silver:.08,gold:.12};
// v224: with kind 'stellar' the same floating layout becomes 星際神社 — bare rocks joined by beams of light.
const STELLAR_CHANCE={normal:.03,silver:.05,gold:.08},ALIEN_CHANCE={normal:.03,silver:.05,gold:.08};
function buildSkyIsland(seed,tierName='normal',kind='sky'){
  const stellar=kind==='stellar';
  const R=seedRandom(seed),g=Array.from({length:441},()=>cell()),size=tierName==='gold'?4:3;
  const C0={x:10+Math.round((R()-.5)*2),z:10+Math.round((R()-.5)*2),r:size===4?3.95:3.3,h:7},isl=[C0];
  // v227 layouts: a ring of islets (the original), a swarm of small ones on two orbits, two long giants, and a stair of
  // islets each lower than the last. An islet may be stretched (rx along its own axis, at angle t).
  const layout=weighted([['ring',3],['swarm',2],['giants',2],['stairs',1.6]],R);
  const n=layout==='swarm'?6+Math.floor(R()*3):layout==='giants'?3+Math.floor(R()*2):tierName==='gold'?5:tierName==='silver'?4:3+Math.floor(R()*2),base=R()*Math.PI*2;
  for(let k=0;k<n;k++){
    const a=base+k*Math.PI*2/n+(R()-.5)*(layout==='swarm'?.3:.5),far=size===4?7:6.6;
    const d=layout==='swarm'?(k%2?far+1.5:far-.7)+R()*.5:far+R()*1.1,x=Math.round(C0.x+Math.cos(a)*d),z=Math.round(C0.z+Math.sin(a)*d);
    if(x<3||x>17||z<3||z>17)continue;
    const big=layout==='giants'&&k%2===0,r=layout==='swarm'?1.05+R()*.4:(size===4?1.7:1.6)+R()*.65;
    isl.push({x,z,r,rx:big?r+1.15:layout==='ring'&&R()<.4?r+.6:r,t:a+Math.PI/2,h:layout==='stairs'?Math.max(4,6-(isl.length-1)%3):5+Math.floor(R()*3)})}
  if(isl.length<3)return null;
  const owner=new Int8Array(441).fill(-1);
  isl.forEach((s,k)=>{const ca=Math.cos(s.t||0),sa=Math.sin(s.t||0),rx=s.rx||s.r;for(let z=1;z<=19;z++)for(let x=1;x<=19;x++){const i=key(x,z);if(owner[i]>=0)continue;const dx=x-s.x,dz=z-s.z;if(Math.hypot((dx*ca+dz*sa)*s.r/rx,-dx*sa+dz*ca)+(R()-.5)*.45<=s.r){g[i]={...cell(s.h),f:1};owner[i]=k}}});
  // Islets must float apart: two different islets may never touch.
  for(let i=0;i<441;i++)if(owner[i]>=0)for(const [dx,dz] of NB){const x=i%N+dx,z=Math.floor(i/N)+dz;if(valid(x,z)){const o=owner[key(x,z)];if(o>=0&&o!==owner[i])return null}}
  const x0=C0.x-Math.floor(size/2),z0=C0.z-(size===4?2:2),foot=new Set(),apron=[];
  for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++){const i=key(x0+dx,z0+dz);if(owner[i]!==0)return null;foot.add(i)}
  for(let dx=0;dx<size;dx++){const i=key(x0+dx,z0+size);if(owner[i]!==0)return null;apron.push(i);g[i].t='path'}
  // Central land the bridges may land on: reachable from the shrine front without crossing the shrine.
  const hub=new Set(apron);for(const q=[...apron];q.length;){const i=q.pop();for(const [dx,dz] of NB){const x=i%N+dx,z=Math.floor(i/N)+dz;if(!valid(x,z))continue;const j=key(x,z);if(owner[j]===0&&!foot.has(j)&&!hub.has(j)){hub.add(j);q.push(j)}}}
  const used=new Set([...foot,...apron]),deck=new Set();
  for(let k=1;k<isl.length;k++){const s=isl[k];let best=-1,bd=99;for(const i of hub){const d=Math.abs(i%N-s.x)+Math.abs(Math.floor(i/N)-s.z);if(d<bd){bd=d;best=i}}
    const tx=best%N,tz=Math.floor(best/N),xFirst=Math.abs(tx-s.x)>=Math.abs(tz-s.z)?R()<.75:R()<.25,cells=[key(s.x,s.z)];let x=s.x,z=s.z;
    const stepTo=(ax,az)=>{while(x!==ax||z!==az){if(x!==ax&&(xFirst||z===az))x+=Math.sign(ax-x);else z+=Math.sign(az-z);cells.push(key(x,z))}};
    if(xFirst){stepTo(tx,s.z);stepTo(tx,tz)}else{stepTo(s.x,tz);stepTo(tx,tz)}
    if(cells.some(i=>foot.has(i)||deck.has(i)||owner[i]>0&&owner[i]!==k))return null;
    const gap=cells.filter(i=>owner[i]<0);if(!gap.length)return null;
    gap.forEach((i,j)=>{g[i]={h:Math.round(s.h+(C0.h-s.h)*(j+1)/(gap.length+1)),t:'path',o:'',b:1,f:1};if(stellar)g[i].k='beam';deck.add(i)});
    for(let j=1;j<cells.length;j++)if(Math.abs(g[cells[j-1]].h-g[cells[j]].h)>1)return null;
    const back=new Map([[best,-1]]);let end=-1;for(const q=[best];q.length&&end<0;){const i=q.shift();if(apron.includes(i)){end=i;break}for(const [dx,dz] of NB){const x2=i%N+dx,z2=Math.floor(i/N)+dz;if(!valid(x2,z2))continue;const j=key(x2,z2);if(hub.has(j)&&!back.has(j)){back.set(j,i);q.push(j)}}}
    if(end<0)return null;for(let i=back.get(end);i>=0;i=back.get(i))cells.push(i);
    for(const i of cells){g[i].t='path';used.add(i)}}
  const anchor=shrine(g,x0,z0,size,stellar?'stellar':'sky',seed);if(stellar)g[anchor].complex.realm='cosmos';
  // Landing on the rim of an outer islet, where travellers step off the sky boat.
  const rim=[];for(let i=0;i<441;i++){if(owner[i]<1||used.has(i))continue;const x=i%N,z=Math.floor(i/N);if(NB.some(([dx,dz])=>valid(x+dx,z+dz)&&!g[key(x+dx,z+dz)].h)&&NB.some(([dx,dz])=>valid(x+dx,z+dz)&&used.has(key(x+dx,z+dz))))rim.push(i)}
  if(!rim.length)return null;const landing=rim[Math.floor(R()*rim.length)];g[landing].o='pier';g[landing].t='path';used.add(landing);
  const front=key(C0.x,z0+size+1);if(owner[front]===0&&!used.has(front)){g[front].t='path';g[front].o='torii';used.add(front)}
  for(let i=0;i<441;i++){const a=g[i];if(!a.h||used.has(i)||a.o)continue;const r=R(),near=Math.hypot(i%N-C0.x,Math.floor(i/N)-C0.z);if(owner[i]===0&&near<=C0.r&&r<.2)a.o='lamp';else if(stellar){if(r<.3){a.o='tree';a.v=r<.25?81:84}else if(r<.42){a.o='rock';a.v=82}else if(r<.54){a.o='flower';a.v=83}}else if(r<.24)a.o=['sakura','tree','pine','sakura'][Math.floor(R()*4)];else if(r<.36)a.o='flower';else if(r<.4)a.o='rock'}
  const island=stellar?{tiles:g,bridges:[],season:'summer',timeOfDay:'day',weatherMode:'auto',weatherKind:'clear',fireflyEnabled:true,pilgrimageSlots:[],terrain:'cosmos',feature:{ring:'starSea',swarm:'starSwarm',giants:'starGiants',stairs:'starStairs'}[layout],theme:'stellar',tier:tierName,stellar:true}
   :{tiles:g,bridges:[],season:'spring',timeOfDay:'day',weatherMode:'auto',weatherKind:'clear',fireflyEnabled:true,pilgrimageSlots:[],terrain:'sky',feature:{ring:'skyRing',swarm:'skySwarm',giants:'skyGiants',stairs:'skyStairs'}[layout],theme:'sky',tier:tierName,sky:true};
  const sp=spawn(g);if(sp<0||!allShrinesReachable(g))return null;
  const d=distances(graph(g),sp);if(![...used].every(i=>foot.has(i)||d.has(i))){return null}
  return island;
}
// ---------- 外星神社 (v224) ----------
// A crater island. The shrine stands on a mesa in the middle of the crater with a pool of glowing water behind it; one
// pass cut through the rim leads down to the landing beach. Natural scenery carries variants 81–84, drawn by the realm.
function buildAlienIsland(seed,tierName='normal'){
  const R=seedRandom(seed),g=Array.from({length:441},()=>cell()),size=tierName==='gold'?4:3;
  const cx=10,cz=10,rad=tierName==='gold'?8.9:tierName==='silver'?8.6:8.3,p1=R()*6.283,p2=R()*6.283,rimR=rad*.71;
  // v227 forms: the whole crater (the original), one whose rim has burst so the pool runs out to sea, and one crowned with spires.
  // The gap opens anywhere but the south, where the road leaves.
  const form=weighted([['crater',3],['craterBreach',2],['craterCrown',2]],R),gapA=-Math.PI/2+(R()-.5)*3.4,gapD=(a)=>Math.abs(Math.atan2(Math.sin(a-gapA),Math.cos(a-gapA))),gap=new Set();
  for(let z=1;z<=19;z++)for(let x=1;x<=19;x++){
    const dx=x-cx,dz=z-cz,r=Math.hypot(dx,dz),a=Math.atan2(dz,dx),edge=rad+.55*Math.sin(a*3+p1)+.4*Math.cos(a*5+p2)+(R()-.5)*.45;
    if(r>edge)continue;
    let h=r<rimR-1.3?2:2+Math.max(0,Math.round(3.1-Math.abs(r-rimR)*1.3+(R()-.5)*.7));
    if(r>edge-1.2)h=Math.min(h,r>edge-.6?1:2);
    if(form==='craterBreach'&&r>rimR-1.6&&gapD(a)*r<1.35){h=2;gap.add(key(x,z))}
    if(form==='craterCrown'&&Math.abs(r-rimR)<.75&&Math.abs(Math.atan2(Math.sin(a-Math.PI/2),Math.cos(a-Math.PI/2)))>.55&&Math.cos(a*4.5+p1)>.55)h=7;
    g[key(x,z)]=cell(h);
  }
  const x0=cx-(size===4?2:1),z0=cz-(size===4?2:1),used=new Set(),mesa=new Set();
  for(let z=z0-1;z<=z0+size;z++)for(let x=x0-1;x<=x0+size;x++){const i=key(x,z);g[i]=cell(3);mesa.add(i)}
  for(let x=x0;x<x0+size;x++){const i=key(x,z0+size);g[i].t='path';used.add(i)}
  // The way out: straight to the beach, never more than one step at a time.
  const road=[];let prev=3;
  for(let z=z0+size+1;z<=19&&g[key(cx,z)].h>0;z++){const i=key(cx,z),h=Math.max(prev-1,Math.min(prev+1,Math.min(g[i].h,3)));g[i]={h,t:'path',o:''};prev=h;road.push(i);used.add(i)}
  if(road.length<4)return null;
  g[road[road.length-1]].o='pier';
  if(g[road[2]].h===g[road[1]].h)g[road[2]].o='torii';else g[road[1]].o='torii';
  // Lanterns flank the foot of the mesa; the walk around the shrine stays open.
  for(const x of [cx-1,cx+1]){const i=key(x,z0+size+1);if(g[i].h===g[road[0]].h&&g[i].t==='grass'){g[i].o='lamp';used.add(i)}}
  // The pool fills the crater floor all round the mesa, leaving a dry shoulder on each side of the way out.
  for(let z=1;z<=19;z++)for(let x=1;x<=19;x++){const i=key(x,z),a=g[i];if(!a.h||mesa.has(i)||used.has(i)||a.h!==2)continue;if(Math.hypot(x-cx,z-cz)<rimR-1.35&&!(Math.abs(x-cx)<=1&&z>cz)||gap.has(i))a.t='water'}
  const anchor=shrine(g,x0,z0,size,'alien',seed);g[anchor].complex.realm='alien';
  for(let i=0;i<441;i++){const a=g[i];if(!a.h||a.t!=='grass'||a.o||used.has(i))continue;const x=i%N,z=Math.floor(i/N);
    if(mesa.has(i)||Math.abs(x-cx)<=1&&z>cz)continue;
    const r=R();
    if(a.h>=4){if(r<.2){a.o='rock';a.v=82}else if(r<.3){a.o='tree';a.v=84}}
    else if(r<.13){a.o='tree';a.v=81}else if(r<.2){a.o='tree';a.v=84}else if(r<.31){a.o='flower';a.v=83}else if(r<.37){a.o='rock';a.v=82}}
  const island={tiles:g,bridges:[],season:'summer',timeOfDay:'day',weatherMode:'auto',weatherKind:'clear',fireflyEnabled:true,pilgrimageSlots:[],terrain:'alien',feature:form,theme:'alien',tier:tierName,alien:true};
  const sp=spawn(g);if(sp<0||!allShrinesReachable(g))return null;
  const d=distances(graph(g),sp);if(!road.every(i=>d.has(i)))return null;
  return island;
}
// ---------- 群峰絕壁 (v176) ----------
// Steep stone peaks rise from a low valley. A cliff staircase (c:1 ledges carved into the rock, gh = ground below)
// climbs from the valley; bridges (b:1 decks, k = rope / red / stone / roof, gh = ground below or 0 for water) join
// the summits; the 險峰神社 stands on the highest one.
const PEAK_BRIDGES=[['rope',3],['red',2],['stone',2],['roof',1.4]];
function buildPeaksIsland(seed,tierName='normal'){
  const G=1,R=seedRandom(seed),g=Array.from({length:441},()=>cell()),gold=tierName==='gold',silver=tierName==='silver',size=gold?4:3;
  const coastN=fbm(R),cx=10+Math.round((R()-.5)*1.5),cz=10+Math.round((R()-.5)*1.5),rb=gold?9.4:silver?9:8.6;
  for(let z=1;z<=19;z++)for(let x=1;x<=19;x++)if(Math.hypot(x-cx,z-cz)/rb+.2*coastN(x*1.2,z*1.2)<1)g[key(x,z)]=cell(G);
  {const seen=new Set([key(cx,cz)]),q=[key(cx,cz)];if(!g[q[0]].h)return null;for(let k=0;k<q.length;k++)for(const [dx,dz] of NB){const x=q[k]%N+dx,z=Math.floor(q[k]/N)+dz;if(!valid(x,z))continue;const j=key(x,z);if(g[j].h&&!seen.has(j)){seen.add(j);q.push(j)}}for(let i=0;i<441;i++)if(g[i].h&&!seen.has(i))g[i]=cell()}
  const peaks=[{x:cx,z:cz-1,r:gold?3.05:2.65,H:8}],n=gold?5:silver?5:4,a0=R()*Math.PI*2;
  for(let k=0;k<n*4&&peaks.length<n+1;k++){const a=a0+k*Math.PI*2/n+(R()-.5)*.7,d=4.8+R()*1.6,r=1.2+R()*.75,x=Math.round(cx+Math.cos(a)*d),z=Math.round(cz+Math.sin(a)*d);
    if(!peaks.every(p=>Math.hypot(p.x-x,p.z-z)>=p.r+r+1.3))continue;let ok=true;for(let dz=-3;dz<=3&&ok;dz++)for(let dx=-3;dx<=3;dx++)if(Math.hypot(dx,dz)<=r+.6&&(!valid(x+dx,z+dz)||!g[key(x+dx,z+dz)].h)){ok=false;break}if(!ok)continue;peaks.push({x,z,r,H:6+Math.floor(R()*3)})}
  if(peaks.length<4)return null;
  const owner=new Int8Array(441).fill(-1);
  peaks.forEach((p,k)=>{for(let z=0;z<N;z++)for(let x=0;x<N;x++){const i=key(x,z);if(!g[i].h||owner[i]>=0)continue;if(Math.hypot(x-p.x,z-p.z)+(k?(R()-.5)*.35:0)<=p.r){owner[i]=k;g[i].h=p.H}}});
  for(let i=0;i<441;i++)if(owner[i]>=0)for(const [dx,dz] of NB){const x=i%N+dx,z=Math.floor(i/N)+dz;if(valid(x,z)&&owner[key(x,z)]>=0&&owner[key(x,z)]!==owner[i])return null}
  const P0=peaks[0],x0=P0.x-Math.floor(size/2),z0=P0.z-(size===4?2:2),foot=new Set(),apron=[];
  for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++){const i=key(x0+dx,z0+dz);if(owner[i]!==0)return null;foot.add(i)}
  for(let dx=0;dx<size;dx++){const i=key(x0+dx,z0+size);if(owner[i]!==0)return null;apron.push(i)}
  const peakSet=k=>{const out=[];for(let i=0;i<441;i++)if(owner[i]===k)out.push(i);return out},edge=k=>peakSet(k).filter(i=>!foot.has(i)&&!apron.includes(i)&&NB.some(([dx,dz])=>{const x=i%N+dx,z=Math.floor(i/N)+dz;return valid(x,z)&&owner[key(x,z)]<0}));
  const setH=(k,H)=>{peaks[k].H=H;for(const i of peakSet(k))g[i].h=H};
  const gap=i=>owner[i]<0&&!g[i].b&&!g[i].c,hubs=[];
  // Bridges: join each peak to the nearest summit already joined, straight if possible, otherwise with one bend.
  const joined=[0],todo=peaks.map((_,k)=>k).slice(1);
  while(todo.length){let best=null;
    for(const b of todo)for(const a of joined){const ea=edge(a),eb=new Set(edge(b));
      for(const s of ea){const sx=s%N,sz=Math.floor(s/N);for(const [dx,dz] of NB){const cells=[];let x=sx+dx,z=sz+dz;while(valid(x,z)&&cells.length<8){const i=key(x,z);if(eb.has(i)){if(cells.length&&(!best||cells.length<best.cells.length))best={a,b,s,t:i,cells:[...cells]};break}if(!gap(i))break;cells.push(i);x+=dx;z+=dz}}}}
    if(!best){for(const b of todo)for(const a of joined){const ea=edge(a),eb=edge(b);for(const s of ea)for(const t of eb){const sx=s%N,sz=Math.floor(s/N),tx=t%N,tz=Math.floor(t/N);if(sx===tx||sz===tz)continue;for(const [cxx,czz] of [[sx,tz],[tx,sz]]){const cells=[];let ok=true,x=sx,z=sz;const go=(gx,gz)=>{while(ok&&(x!==gx||z!==gz)){x+=Math.sign(gx-x);z+=Math.sign(gz-z);if(x===tx&&z===tz)return;const i=key(x,z);if(!gap(i))ok=false;else cells.push(i)}};go(cxx,czz);go(tx,tz);if(ok&&cells.length&&cells.length<=9&&(!best||cells.length<best.cells.length))best={a,b,s,t,cells}}}}}
    if(!best)return null;
    const L=best.cells.length,Ha=peaks[best.a].H;if(Math.abs(peaks[best.b].H-Ha)>L+1)setH(best.b,Math.max(4,Math.min(8,Ha+Math.sign(peaks[best.b].H-Ha)*(L+1))));
    const Hb=peaks[best.b].H,kind=weighted(PEAK_BRIDGES,R);
    best.cells.forEach((i,j)=>{g[i]={h:Math.round(Ha+(Hb-Ha)*(j+1)/(L+1)),t:'path',o:'',b:1,k:kind,gh:g[i].h}});
    for(let j=1;j<L;j++)if(Math.abs(g[best.cells[j]].h-g[best.cells[j-1]].h)>1)return null;
    g[best.s].t='path';g[best.t].t='path';hubs.push(best.s,best.t);
    joined.push(best.b);todo.splice(todo.indexOf(best.b),1)}
  // Cliff staircases: ledges carved along the rock face climb one level per step from the valley to a summit.
  const ledgeTo=k=>{const H=peaks[k].H,m=H-G-1,ring=new Set();for(let i=0;i<441;i++){if(!gap(i)||g[i].h!==G)continue;const x=i%N,z=Math.floor(i/N);let touch=false;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if((dx||dz)&&valid(x+dx,z+dz)&&owner[key(x+dx,z+dz)]===k)touch=true;if(touch)ring.add(i)}
    const nbr=i=>NB.map(([dx,dz])=>[i%N+dx,Math.floor(i/N)+dz]).filter(([x,z])=>valid(x,z)).map(([x,z])=>key(x,z));
    const starts=[...ring].filter(i=>nbr(i).some(j=>g[j].h===G&&owner[j]<0&&!ring.has(j)&&!g[j].c&&!g[j].b)).sort(()=>R()-.5);
    for(const s0 of starts.slice(0,12)){const path=[s0];const dfs=()=>{if(path.length===m+1){const last=path[path.length-1],entry=nbr(last).find(j=>owner[j]===k&&!foot.has(j)&&!apron.includes(j));return entry!==undefined?entry:-1}for(const j of nbr(path[path.length-1]).sort(()=>R()-.5)){if(!ring.has(j)||path.includes(j))continue;path.push(j);const e=dfs();if(e>=0)return e;path.pop()}return -1};const entry=dfs();if(entry<0)continue;
      g[s0].t='path';g[s0].o='';path.slice(1).forEach((i,j)=>{g[i]={h:G+1+j,t:'path',o:'',c:1,gh:G}});g[entry].t='path';hubs.push(entry);return s0}
    return -1};
  const order=peaks.map((p,k)=>k).sort((a,b)=>(b===0)-(a===0)||peaks[b].H-peaks[a].H||R()-.5),bases=[];
  for(const k of order){if(bases.length>=(gold||silver?2:1))break;const s0=ledgeTo(k);if(s0>=0)bases.push(s0)}
  if(!bases.length)return null;
  // Summit paths join every bridge end and stair top to the shrine front or the summit's middle.
  for(let k=0;k<peaks.length;k++){const top=new Set(peakSet(k).filter(i=>!foot.has(i))),ends=hubs.filter(i=>owner[i]===k),goal=k===0?new Set(apron):new Set([key(peaks[k].x,peaks[k].z)].filter(i=>top.has(i)));if(!goal.size)goal.add(ends[0]);
    for(const e of ends){const r=route([e],i=>goal.has(i),(i,j)=>top.has(j)?1:Infinity);if(r)for(const i of r)g[i].t='path'}}
  for(const i of apron)g[i].t='path';
  shrine(g,x0,z0,size,'peak',seed);
  const front=key(P0.x,z0+size+1);if(owner[front]===0&&g[front].t==='path'&&!g[front].o)g[front].o='torii';
  // Valley: a landing on the coast and a road to each staircase.
  const coast=[];for(let i=0;i<441;i++){const a=g[i];if(owner[i]>=0||a.h!==G||a.b||a.c||a.t==='path')continue;const x=i%N,z=Math.floor(i/N);if(NB.some(([dx,dz])=>!valid(x+dx,z+dz)||!g[key(x+dx,z+dz)].h))coast.push(i)}
  if(!coast.length)return null;const landing=coast[Math.floor(R()*coast.length)],wob=Array.from({length:441},()=>R()*.8);
  for(const b of bases){const r=route([landing],i=>i===b,(i,j)=>owner[j]>=0||g[j].b||g[j].c||!g[j].h||g[j].h!==G?Infinity:1+wob[j]);if(!r)return null;for(const i of r)g[i].t='path'}
  g[landing].o='pier';
  for(let i=0;i<441;i++){const a=g[i];if(!a.h||a.o||a.t!=='grass'||a.b||a.c||foot.has(i))continue;const r=R();if(owner[i]>=0){if(r<.3)a.o='pine';else if(r<.38)a.o='rock';else if(r<.42)a.o='maple'}else{if(r<.34)a.o=['tree','pine','bamboo','maple'][Math.floor(R()*4)];else if(r<.4)a.o='rock';else if(r<.46)a.o='flower'}}
  if(R()<.3)onsenScenery(g,R,1+Math.floor(R()*2),i=>foot.has(i)||owner[i]>=0);
  const island={tiles:g,bridges:[],season:weighted([['autumn',3],['spring',2],['summer',2],['winter',1]],R),timeOfDay:'day',weatherMode:'auto',weatherKind:'clear',fireflyEnabled:true,pilgrimageSlots:[],terrain:'peaks',theme:'peaks',tier:tierName};
  const sp=spawn(g);if(sp<0||!allShrinesReachable(g))return null;const d=distances(graph(g),sp);
  if(!g.every((a,i)=>!(a.b||a.c)||d.has(i)))return null;for(let k=0;k<peaks.length;k++)if(!peakSet(k).some(i=>d.has(i)))return null;
  try{expandIsland(island,seed^0x2545f491,'land')}catch(e){return null}
  return island;
}
// Hot-spring scenery: a bathhouse by a spring and the road, open-air baths around the springs, a footbath by a path.
// Deterministic bath approaches: connected walkable cells only; no inventory or terrain mutation.
// Shared by server generation and the client renderer.
function onsenApproachRoutes(g,gr){
 const baths=new Set(['onsen','yuya','ashiyu']),routes=[],claimed=new Set(),dirs=[[0,1],[1,0],[0,-1],[-1,0]];
 const neighbors=i=>dirs.map(([dx,dz])=>[i%N+dx,Math.floor(i/N)+dz]).filter(([x,z])=>valid(x,z)).map(([x,z])=>key(x,z));
 const ordinary=i=>{const a=g[i];return a&&a.h>0&&!a.o&&['grass','path'].includes(a.t)&&!a.u&&!a.b&&!a.c&&!a.f&&!a.l&&!a.r&&gr.nodes.has(i)};
 const linked=(i,j)=>(gr.edges.get(i)||[]).includes(j);
 const reachable=new Set(),queue=[];
 for(let i=0;i<g.length;i++)if(g[i].o==='shrine'){const a=g[i],c=a.complex||{x:i%N,z:Math.floor(i/N),size:1};for(let x=c.x;x<c.x+c.size;x++){const z=c.z+c.size;if(valid(x,z)){const j=key(x,z);if(gr.nodes.has(j)&&!reachable.has(j)){reachable.add(j);queue.push(j)}}}if(c.family!=='royal')for(let k=0;k<c.size;k++)for(const [x,z] of [[c.x-1,c.z+k],[c.x+c.size,c.z+k],[c.x+k,c.z-1]])if(valid(x,z)){const j=key(x,z);if(gr.nodes.has(j)&&!reachable.has(j)){reachable.add(j);queue.push(j)}}}
 for(let k=0;k<queue.length;k++)for(const j of gr.edges.get(queue[k])||[])if(!reachable.has(j)){reachable.add(j);queue.push(j)}
 for(let bath=0;bath<g.length;bath++){
  const a=g[bath];if(!baths.has(a.o)&&!(a.hs&&a.t==='water'&&!a.l))continue;
  if(!a.h||a.u||a.b||a.c||a.f)continue;
  const starts=neighbors(bath).filter(i=>ordinary(i)&&reachable.has(i)&&g[i].h===a.h).sort((i,j)=>(g[j].t==='path')-(g[i].t==='path')||i-j);
  if(!starts.length)continue;
  let best=null;
  for(const start of starts){const paths=[[start]],seen=new Set([start]);for(let k=0;k<paths.length;k++){const path=paths[k],i=path[path.length-1];if(g[i].t==='path'&&path.length>=2){const score=path.length+(claimed.has(start)?2:0);if(!best||score<best.score)best={path,score};break}if(path.length>=8)continue;for(const j of neighbors(i))if(!seen.has(j)&&ordinary(j)&&reachable.has(j)&&linked(i,j)&&!claimed.has(j)){seen.add(j);paths.push([...path,j])}}}
  let path=best?.path||[starts[0]];
  // If the bath already opens straight onto the main road, use a short connected stretch.
  if(path.length===1&&g[path[0]].t==='path'){const next=neighbors(path[0]).find(j=>ordinary(j)&&reachable.has(j)&&linked(path[0],j)&&g[j].t==='path'&&!claimed.has(j));if(next!==undefined)path.push(next)}
  if(path.length===1&&g[path[0]].t!=='path')continue;
  let family='',distance=99;for(let j=0;j<g.length;j++)if(g[j].o==='shrine'){const d=Math.abs(j%N-bath%N)+Math.abs(Math.floor(j/N)-Math.floor(bath/N));if(d<distance){distance=d;family=g[j].complex?.family||''}}
  const roll=((Math.imul(bath+1,2654435761)>>>0)%100),formal=['royal','urban','cyber','heian','taisha','shinmei','castle'].includes(family);
  const style=a.o==='yuya'?(roll<70?'covered':'wood'):formal?(roll<55?'covered':roll<80?'wood':'open'):a.o==='onsen'||a.hs?(roll<52?'open':roll<90?'wood':'covered'):(roll<45?'wood':roll<75?'covered':'open');
  const cells=[];for(let k=0;k<path.length;k++){const i=path[k];if(claimed.has(i))continue;claimed.add(i);cells.push({i,prev:k?path[k-1]:bath,next:k+1<path.length?path[k+1]:null,style:style==='covered'&&path.length>=4&&k===0?'open':style})}
  routes.push({bath,path,cells,style});
 }
 return routes;
}

function onsenScenery(g,R,n,blocked=()=>false){
  const natural=new Set(['','tree','pine','rock','flower','maple','bamboo','sakura']),free=i=>{const a=g[i];return a.h>0&&a.t==='grass'&&natural.has(a.o)&&!a.f&&!a.b&&!a.c&&!a.u&&!a.sc&&!blocked(i)};
  const nbr=(i,r)=>{const out=[],x=i%N,z=Math.floor(i/N);for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++)if((dx||dz)&&valid(x+dx,z+dz))out.push(key(x+dx,z+dz));return out};
  const spring=i=>nbr(i,2).some(j=>g[j].hs),byPath=i=>NB.some(([dx,dz])=>{const x=i%N+dx,z=Math.floor(i/N)+dz;return valid(x,z)&&g[key(x,z)].t==='path'&&!g[key(x,z)].u});
  let placed=0;const put=(o,score)=>{const list=[];for(let i=0;i<441;i++)if(free(i)){const sc=score(i);if(sc>-1)list.push([sc+R()*.8,i])}list.sort((a,b)=>b[0]-a[0]);
    for(const [,i] of list.slice(0,12)){const old={...g[i]};g[i].o=o;delete g[i].v;if(allShrinesReachable(g)&&onsenApproachRoutes(g,graph(g)).some(route=>route.bath===i)){placed++;return true}g[i]=old}return false};
  const hasSpring=g.some(a=>a.hs);
  if(hasSpring||n>=3)put('yuya',i=>byPath(i)?(spring(i)?3:1)+nbr(i,1).filter(j=>g[j].o==='onsen').length:-2);
  for(let k=0;k<n;k++)put('onsen',i=>(spring(i)?3:0)+nbr(i,2).filter(j=>['onsen','yuya'].includes(g[j].o)).length*.9-nbr(i,1).filter(j=>g[j].o==='onsen').length*1.5+(g[i].h>=4?.5:0));
  if(n>=2)put('ashiyu',i=>byPath(i)?1+(spring(i)?1.5:0)+nbr(i,2).filter(j=>['onsen','yuya'].includes(g[j].o)).length*.6:-2);
  return placed;
}
// ---------- Sea features (v170) ----------
// Keep a ring of clear water around the hall. Every lift must touch exactly
// one reachable bank. A first pass scores sites, then two short reverse BFS
// searches route from different faces to separate banks without sharing tiles.
function seabedShrine(g,R,seed,sizes=[3,2],newIsland=false){
  const sp=spawn(g);if(sp<0)return -1;
  const reach=distances(graph(g),sp),nb=g.map((_,i)=>{
    const x=i%N,z=Math.floor(i/N);
    return NB.filter(([dx,dz])=>valid(x+dx,z+dz)).map(([dx,dz])=>key(x+dx,z+dz));
  });
  const sea=g.map(a=>!a.h&&!a.o&&!a.r&&!a.u&&!a.f&&!a.b);
  // Only newly generated terrain can be landscaped. A short paved spur
  // can climb one level per step and never crosses a building or a rail.
  const approach=new Map(),land=[];
  const ground=a=>a.h&&!a.f&&!a.b&&!a.r&&!a.u&&['grass','path'].includes(a.t);
  for(const i of reach.keys())if(ground(g[i])&&['','flower','firefly'].includes(g[i].o)){
    approach.set(i,[i]);land.push(i);
  }
  if(newIsland)for(let k=0;k<land.length;k++){
    const i=land[k],route=approach.get(i);if(route.length>=6)continue;
    for(const j of nb[i]){
      const a=g[j];
      if(approach.has(j)||!ground(a)||Math.abs(g[i].h-a.h)>1||
         !['','flower','firefly','tree','bamboo','pine','rock','maple','sakura'].includes(a.o))continue;
      approach.set(j,[...route,j]);land.push(j);
    }
  }
  const open=new Uint8Array(g.length),bank=new Int16Array(g.length).fill(-1);
  const steps=new Int16Array(g.length).fill(99),queue=[];
  for(let i=0;i<g.length;i++){
    if(!sea[i])continue;
    const coast=nb[i].filter(j=>g[j].h>0);
    if(!coast.length){open[i]=1;continue}
    if(coast.length!==1)continue;
    const j=coast[0],a=g[j];
    if(!approach.has(j)||a.h>2)continue;
    bank[i]=j;steps[i]=1;queue.push(i);
  }
  if(!queue.length)return -1;
  for(let k=0;k<queue.length;k++){
    const i=queue[k];if(steps[i]>=12)continue;
    for(const j of nb[i])if(open[j]&&steps[j]===99){steps[j]=steps[i]+1;queue.push(j)}
  }
  const sites=[];
  for(const size of sizes)for(let z=0;z<=N-size;z++)for(let x=0;x<=N-size;x++){
    const margin=Math.min(x,z,N-size-x,N-size-z);
    if(!margin&&(!newIsland||size===2))continue;
    let ok=true;
    for(let dz=-1;dz<=size&&ok;dz++)for(let dx=-1;dx<=size;dx++)if(valid(x+dx,z+dz)&&!sea[key(x+dx,z+dz)]){ok=false;break}
    if(!ok)continue;
    const faces=[[],[],[],[]];
    for(let t=0;t<size;t++){
      if(z+size<N)faces[0].push(key(x+t,z+size));
      if(x>0)faces[1].push(key(x-1,z+t));
      if(x+size<N)faces[2].push(key(x+size,z+t));
      if(z>0)faces[3].push(key(x+t,z-1));
    }
    const distances=faces.map(face=>Math.min(...face.filter(j=>open[j]).map(j=>steps[j]))).sort((a,b)=>a-b);
    if(distances[0]>9)continue;
    const score=3*size-Math.abs(distances[0]-3)-.5*Math.min(12,distances[1])+(margin?Math.min(3,margin)*.55:-4)+R()*1.7;
    sites.push({x,z,size,faces,score});
  }
  sites.sort((a,b)=>b.score-a.score);
  const manhattan=(a,b)=>Math.abs(a%N-b%N)+Math.abs(Math.floor(a/N)-Math.floor(b/N));
  function pathToLift(site,foot,first,strict){
    const prev=new Int16Array(g.length).fill(-2),q=[],depth=new Uint8Array(g.length);
    for(const i of foot)prev[i]=-3;
    if(first)for(const i of first.path){
      prev[i]=-3;if(strict)for(const j of nb[i])prev[j]=-3;
    }
    for(const face of site.faces){
      if(first&&face.includes(first.path[0]))continue;
      for(const i of face)if(open[i]&&prev[i]===-2){prev[i]=-1;depth[i]=1;q.push(i)}
    }
    for(let k=0;k<q.length;k++){
      const i=q[k];if(depth[i]>=12)continue;
      for(const j of nb[i]){
        if(prev[j]!==-2)continue;
        if(bank[j]>=0){
          if(first&&manhattan(bank[j],first.bank)<(strict?3:2))continue;
          const path=[j];for(let n=i;n!==-1;n=prev[n])path.push(n);
          return {path:path.reverse(),bank:bank[j]};
        }
        if(!open[j])continue;
        prev[j]=i;depth[j]=depth[i]+1;q.push(j);
      }
    }
    return null;
  }
  function install({x,z,size},foot,routes){
    const trial=g.slice();
    for(const {path,bank} of routes){
      for(const i of approach.get(bank))trial[i]={...g[i],t:'path',o:''};
      for(const i of path)trial[i]={h:1,t:'path',o:'',u:1};
    }
    for(const i of foot)trial[i]={...cell(1),u:1};
    const at=shrine(trial,x,z,size,'seabed',seed);
    if(!allShrinesReachable(trial))return -1;
    for(let i=0;i<g.length;i++)if(trial[i]!==g[i])g[i]=trial[i];
    return at;
  }
  let fallback=null;
  for(const s of sites.slice(0,24)){
    const foot=[];
    for(let dz=0;dz<s.size;dz++)for(let dx=0;dx<s.size;dx++)foot.push(key(s.x+dx,s.z+dz));
    const first=pathToLift(s,foot);if(!first)continue;
    const second=pathToLift(s,foot,first,true)||pathToLift(s,foot,first,false);
    if(second){const at=install(s,foot,[first,second]);if(at>=0)return at}
    if(!fallback)fallback=[s,foot,[first]];
  }
  return fallback?install(...fallback):-1;
}
const SEABED_CHANCE={normal:.04,silver:.06,gold:.1};
// v197: a central submarine sanctuary. A compact pair of surface islands
// feeds a large, connected glass-tunnel network with loops and four approaches.
// A dry 4x4 expansion plot and its front path remain available on the NW island.
function buildSeabedIsland(seed,tierName='normal'){
  const R=seedRandom(seed^0x6c8e9cf5),g=Array.from({length:N*N},()=>cell());
  const size=tierName==='gold'?4:3,x=10-Math.floor(size/2),z=10-Math.floor(size/2);
  const setLand=(x,z,h=2,t='grass',o='')=>{g[key(x,z)]=cell(h,t,o)};
  const pathLand=(x,z,o='')=>setLand(x,z,2,'path',o);
  // Two surface landing islands, both small compared with the ocean.
  for(let j=1;j<=5;j++)for(let k=1;k<=5;k++)setLand(k,j);
  for(let k=1;k<=5;k++)pathLand(k,5);
  for(let j=1;j<=5;j++)pathLand(5,j);
  pathLand(1,5,'pier');
  for(let j=16;j<=19;j++)for(let k=16;k<=19;k++)setLand(k,j);
  for(let k=16;k<=19;k++)pathLand(k,16);
  for(let j=16;j<=19;j++)pathLand(16,j);
  pathLand(19,16,'pier');
  for(const [k,j] of [[18,18],[19,19],[17,19]])if(R()<.7)g[key(k,j)].o=R()<.6?'pine':'flower';
  const foot=(k,j)=>k>=x&&k<x+size&&j>=z&&j<z+size;
  const tunnel=(k,j)=>{if(!valid(k,j)||foot(k,j))return;const a=g[key(k,j)];if(!a.h||a.u)g[key(k,j)]={h:1,t:'path',o:'',u:1}};
  const line=(a,b)=>{let [k,j]=a;const [ex,ez]=b;if(k!==ex&&j!==ez)throw Error('nonorthogonal tunnel');tunnel(k,j);while(k!==ex||j!==ez){k+=Math.sign(ex-k);j+=Math.sign(ez-j);tunnel(k,j)}};
  const chain=pts=>{for(let i=1;i<pts.length;i++)line(pts[i-1],pts[i])};
  // Inner ambulatory, four direct entrances, and the octagonal outer loop.
  chain([[7,7],[13,7],[13,13],[7,13],[7,7]]);
  chain([[10,7],[10,z-1]]);chain([[10,z+size],[10,13]]);
  chain([[7,10],[x-1,10]]);chain([[x+size,10],[13,10]]);
  chain([[7,3],[15,3],[15,5],[17,5],[17,13],[13,13],[13,17],[5,17],[5,15],[3,15],[3,7],[7,7],[7,3]]);
  // Cross connections between rings. Every tunnel is joined to the shrine loop.
  chain([[10,3],[10,7]]);chain([[13,10],[17,10]]);
  chain([[10,13],[10,17]]);chain([[3,10],[7,10]]);
  chain([[7,5],[6,5]]);chain([[15,13],[15,16]]);
  // Additional observation branches vary with the seed; they stay underwater.
  if(R()<.72||tierName!=='normal')chain([[10,3],[10,1],[13,1],[13,3]]);
  if(R()<.72||tierName!=='normal')chain([[10,17],[10,19],[7,19],[7,17]]);
  if(R()<.65||tierName==='gold')chain([[3,10],[1,10],[1,13],[3,13]]);
  if(R()<.65||tierName==='gold')chain([[17,10],[19,10],[19,7],[17,7]]);
  // Optional tiny third/fourth islands, each with a single lift, no separate shrine.
  if(tierName!=='normal'||R()<.5){
    for(let j=1;j<=3;j++)for(let k=17;k<=19;k++)setLand(k,j);
    for(let k=17;k<=19;k++)pathLand(k,3);
    pathLand(19,3,'pier');g[key(18,1)].o='pine';chain([[15,3],[16,3]]);
  }
  if(tierName==='gold'||R()<.38){
    for(let j=17;j<=19;j++)for(let k=1;k<=3;k++)setLand(k,j);
    for(let j=17;j<=19;j++)pathLand(3,j);
    pathLand(3,19,'pier');g[key(1,18)].o='pine';chain([[5,17],[4,17]]);
  }
  for(let j=z;j<z+size;j++)for(let k=x;k<x+size;k++)g[key(k,j)]={...cell(1),u:1};
  const at=shrine(g,x,z,size,'seabed',seed);
  if(!seaMetro(g,R))return null;
  const island={tiles:g,bridges:[],season:'summer',timeOfDay:'day',weatherMode:'auto',weatherKind:'clear',fireflyEnabled:true,pilgrimageSlots:[],terrain:'seabed',feature:'submarineNetwork',theme:'seabed',tier:tierName,seabed:true};
  const gr=graph(g),sp=spawn(g);if(sp<0||!allShrinesReachable(g))return null;
  const reach=distances(gr,sp),tunnels=g.flatMap((a,i)=>a.u&&a.t==='path'?[i]:[]);
  if(tunnels.length<80||!tunnels.every(i=>reach.has(i))||entrances(g,gr,at).length<4)return null;
  try{expandIsland(island,seed^0x2545f491,'land')}catch(e){return null}
  return island;
}
// v199 海底列車: every 海底神社 comes with a metro in a glass tube along the seabed (ur:1 track, ur:2 station).
// The line is a straight row or column of open sea / tunnel cells; the station sits beside a tunnel so riders
// can climb into the walkway network. It runs beneath tunnels and never through land, piers, bridges or rails.
function seaMetro(g,R){if(g.some(a=>a.ur))return true;
  const sh=g.findIndex(a=>a.o==='shrine'&&a.complex?.family==='seabed');if(sh<0)return false;
  const c=g[sh].complex,cx=c.x+(c.size-1)/2,cz=c.z+(c.size-1)/2;
  const tunnel=i=>g[i].u&&g[i].t==='path'&&!g[i].o,open=i=>{const a=g[i];return !a.r&&!a.b&&!a.f&&!a.l&&(!a.h&&!a.o||tunnel(i))};
  const lines=[];
  for(const axis of ['x','z'])for(let k=0;k<N;k++){const cells=[];let ok=true;for(let t=0;t<N;t++){const i=axis==='x'?key(t,k):key(k,t);if(!open(i)){ok=false;break}cells.push(i)}if(!ok)continue;
    const on=new Set(cells),stops=cells.filter(i=>!g[i].u&&NB.some(([dx,dz])=>{const x=i%N+dx,z=Math.floor(i/N)+dz;if(!valid(x,z))return false;const j=key(x,z);return !on.has(j)&&tunnel(j)}));
    const crossings=cells.filter(tunnel).length,dist=Math.abs(k-(axis==='x'?cz:cx));
    lines.push({cells,stops,score:(stops.length?10:0)+Math.min(5,crossings)*.5-dist*.5-(k<2||k>18?3:0)+R()*1.5})}
  if(!lines.length)return false;lines.sort((a,b)=>b.score-a.score);const L=lines[0];for(const i of L.cells)g[i].ur=1;
  const near=i=>Math.hypot(i%N-cx,Math.floor(i/N)-cz),pool=L.stops.length?L.stops:L.cells.filter(i=>!g[i].u);
  if(pool.length)g[pool.sort((a,b)=>near(a)-near(b))[0]].ur=2;
  return true}
// Seabed shrines made before v199 get their metro on the next login (only flags on open sea and tunnel cells change).
function seabedMetroLegacy(island){const t=island?.tiles;if(!Array.isArray(t)||t.length!==441||t.some(a=>a?.ur))return false;const sh=t.findIndex(a=>a?.o==='shrine'&&a.complex?.family==='seabed');if(sh<0)return false;return seaMetro(t,seedRandom(0x5eab+sh*131))}
// 海上列車: a straight track that passes close to the island (r:1; r:2 is the station stop). It runs across open water, and since
// v338 also through a hill that stands in its way: such cells keep their land and carry the same flag, the page draws the tunnel.
function seaRail(g,R){
  const sea=i=>!g[i].h&&!g[i].o&&!g[i].u,hill=i=>{const a=g[i];return a.h>0&&!a.u&&!a.ur&&!a.b&&!a.c&&!a.l&&!a.f&&!['shrine','shrine_part','homecore'].includes(a.o)},open=[],through=[];
  for(const axis of ['x','z'])for(let k=1;k<=19;k++){const cells=[],land=[];let ok=true;for(let t=0;t<N;t++){const i=axis==='x'?key(t,k):key(k,t);if(!sea(i)){if(!hill(i)||land.length>8){ok=false;break}land.push(t)}cells.push(i)}if(!ok)continue;
    // at most two hills, and none at the very end of the line
    const parts=land.filter((t,q)=>!q||land[q-1]!==t-1).length;if(land.length&&(parts>2||land[0]<2||land[land.length-1]>N-3))continue;
    const coast=cells.filter((i,t)=>sea(i)&&(!land.length||land.every(q=>Math.abs(q-t)>3))&&NB.some(([dx,dz])=>{const x=i%N+dx,z=Math.floor(i/N)+dz;return valid(x,z)&&!cells.includes(key(x,z))&&g[key(x,z)].h>0&&!g[key(x,z)].u}));if(coast.length<(land.length?1:2))continue;
    const stop=coast.filter(i=>NB.some(([dx,dz])=>{const x=i%N+dx,z=Math.floor(i/N)+dz;if(!valid(x,z)||cells.includes(key(x,z)))return false;const b=g[key(x,z)];return b.h>0&&b.h<=3&&!b.u&&['grass','path'].includes(b.t)}));if(land.length&&!stop.length)continue;
    (land.length?through:open).push({cells,stop,score:Math.min(8,coast.length)+Math.min(5,land.length)*.5+(stop.length?6:0)+R()*3})}
  const lines=through.length&&(!open.length||R()<.45)?through:open;if(!lines.length)return false;lines.sort((a,b)=>b.score-a.score);const L=lines[0];
  for(const i of L.cells)g[i].r=1;
  if(L.stop.length)g[L.stop[Math.floor(R()*L.stop.length)]].r=2;
  return true;
}
// The train needs open rails three cells either way of its station.
function railStop(g,i){if(!g[i]?.r)return false;const x=i%N,z=Math.floor(i/N);for(const [dx,dz] of NB)for(let d=0;d<=3;d++){const u=x+dx*d,v=z+dz*d;if(!valid(u,v)||!g[key(u,v)]?.r)break;if(g[key(u,v)].r===2)return true}return false}
// Sea stacks: lone rock pillars standing off the coast.
function seaStacks(g,R,n){const free=[];for(let i=0;i<441;i++){const a=g[i];if(a.h||a.o||a.r||a.u)continue;const x=i%N,z=Math.floor(i/N);if(x<2||z<2||x>18||z>18)continue;let ok=true,near=false;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const b=g[key(x+dx,z+dz)];if(b.h||b.o==='pier'||b.r||b.u)ok=false}for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)if(valid(x+dx,z+dz)&&g[key(x+dx,z+dz)].h&&!g[key(x+dx,z+dz)].u)near=true;if(ok&&near)free.push(i)}
  let made=0;while(made<n&&free.length){const i=free.splice(Math.floor(R()*free.length),1)[0],x=i%N,z=Math.floor(i/N);if(NB.some(([dx,dz])=>g[key(x+dx,z+dz)].h))continue;g[i]={h:2+Math.floor(R()*3),t:'grass',o:R()<.6?'rock':'pine'};made++}return made}
// 都市神社 islands: city blocks line the streets.
// v179 未來都市: the whole island is metal plating (tile flag cy) with no living plants; hologram trees, flowers
// and signs stand in for greenery. Runs last so sea stacks and harbours are covered too.
const LIVE_PLANTS=new Set(['tree','sakura','maple','pine','bamboo','flower','hydrangea','iris','camellia','wisteria','firefly']);
function futureCity(g,R,blocked=()=>false){for(const a of g)a.cy=1;
  for(let i=0;i<441;i++){const a=g[i];if(!a.h||!LIVE_PLANTS.has(a.o))continue;a.o=a.h&&R()<.3?'holotree':'';delete a.v}
  const byPath=i=>NB.some(([dx,dz])=>{const x=i%N+dx,z=Math.floor(i/N)+dz;if(!valid(x,z))return false;const b=g[key(x,z)];return b.t==='path'&&!b.u&&!b.b&&Math.abs(b.h-g[i].h)<=1});
  const free=i=>{const a=g[i];return a.h&&a.t==='grass'&&!a.o&&!a.b&&!a.u&&!a.c&&!a.f&&!blocked(i)};
  const put=(o,n,want)=>{const c=[];for(let i=0;i<441;i++)if(free(i)&&want(i))c.push(i);let made=0;while(made<n&&c.length){const i=c.splice(Math.floor(R()*c.length),1)[0];if(!free(i))continue;const old={...g[i]};g[i].o=o;if(o==='holotree')g[i].v=Math.floor(R()*3);if(!allShrinesReachable(g)){g[i]=old;continue}made++}return made};
  put('holosign',1+Math.floor(R()*2),byPath);
  put('holotree',3+Math.floor(R()*3),i=>byPath(i)||R()<.5);
  put('holoflower',2+Math.floor(R()*3),byPath);
  return g}
// Islands made before v179: a 都市神社 island built mostly from neon towers around a 星環神宮 becomes 未來都市.
function futureLegacy(island){const t=island?.tiles;if(!island||island.theme!=='city'||!Array.isArray(t)||t.length!==441||t.some(a=>a?.cy))return false;let cy=0,ur=0;for(const a of t){if(a?.o==='cybercity'||a?.o==='cybershop')cy++;else if(a?.o==='city'||a?.o==='shop')ur++}if(cy<4||cy<=ur||!t.some(a=>a?.o==='shrine'&&a.complex?.family==='cyber'))return false;for(const a of t)a.cy=1;return true}

function cityStreets(g,fam,R,ok,density=.32){const blocks=fam==='cyber'?['cybercity','cybercity','cybershop']:['city','city','shop'];for(let i=0;i<441;i++){const a=g[i];if(!ok(i)||a.t!=='grass'||a.o&&!['tree','flower','sakura'].includes(a.o))continue;const x=i%N,z=Math.floor(i/N);if(!NB.some(([dx,dz])=>valid(x+dx,z+dz)&&g[key(x+dx,z+dz)].t==='path'&&!g[key(x+dx,z+dz)].u))continue;if(R()>density)continue;const old={...a};a.o=blocks[Math.floor(R()*blocks.length)];if(a.o.endsWith('shop'))a.v=Math.floor(R()*14);else delete a.v;if(!allShrinesReachable(g))g[i]=old}}
// ---------- Island generator (v153) ----------
// Organic coastlines (round, long, twin-lobed, crescent bay, fingered, lagoon ring), noisy relief with peaks and
// plateaus, a shrine on raised ground, stone paths that wind and climb one step at a time, streams, ponds and
// patchy woods. Tiers scale it: silver islands are larger than normal ones and gold the largest, with taller
// relief, more paths and rarer shrines (silver 3×3 or 4×4, gold always 4×4).
const SHAPES=[['round',3],['long',2.5],['twin',2],['crescent',2],['fingers',1.6],['lagoon',1],['atoll',2],['archipelago',1.4],['fjord',1.5],['heart',1.1],['spiral',1.1],['ribbon',1.3],['trefoil',1.4],['isthmus',1.3],['cross',1.2],['teardrop',1.3],['moat',1],['coves',1.4],['diamond',1.2]];
const SHAPE_NAMES={seabed:'深海群島',rapanui:'復活節島',olympus:'奧林帕斯山',nordic:'北境峽灣',formosa:'福爾摩沙',aegean:'愛琴海',desert:'金砂沙漠',rainforest:'翡翠雨林',astral:'星晶高地',peaks:'群峰絕壁',round:'圓島',long:'長島',twin:'雙子島',crescent:'新月島',fingers:'岬角島',lagoon:'潟湖島',atoll:'環礁',archipelago:'群島',fjord:'峽灣',sky:'浮空群島',heart:'心形島',spiral:'螺旋島',ribbon:'蜿蜒長島',trefoil:'三葉島',isthmus:'地峽島',cross:'十字星島',teardrop:'水滴島',moat:'環中島',coves:'多灣島',diamond:'菱形島'};
const FEATURE_NAMES={skyRing:'環列浮島',skySwarm:'碎雲浮島群',skyGiants:'雙巨浮島',skyStairs:'登天浮階',starSea:'星海光橋',starSwarm:'星塵碎岩帶',starGiants:'雙巨星岩',starStairs:'登星浮階',crater:'發光隕石坑',craterBreach:'潰口隕坑',craterCrown:'晶柱王冠隕坑',calderaCliffs:'火山口斷崖灣',scatteredIsles:'星散群嶼',wadiCanyon:'乾谷峽道',crescentDune:'新月巨丘',cenotes:'聖井天坑',tepui:'桌山瀑布',shardField:'碎星裂岸',meteorBowl:'星隕晶坑',birdmanCliff:'鳥人斷崖與離島',palmCove:'棕櫚白沙灣',twinSummits:'雙子神峰',godsLake:'眾神之泉',skerries:'岩礁群嶼',glacierLake:'冰河湖谷',teaTerraces:'茶山梯田',marbleGorge:'大理石峽谷',moaiCoast:'摩艾海岸',craterLake:'拉諾火口湖',quarrySlope:'採石場山坡',cloudPeak:'雲上神峰',marbleStairs:'大理石天階',thunderRidge:'雷霆山脊',fjordFalls:'峽灣瀑布',runeForest:'符文杉林',frostCape:'霜雪海岬',templePond:'廟前埤塘',banyanCourt:'榕樹廟埕',lanternStreet:'燈籠廟街',submarineNetwork:'海底環形通道網',marbleCape:'大理石岬角',blueCove:'蔚藍海灣',duneSea:'風紋沙丘',sandstoneMesa:'砂岩高台',jungleGorge:'雨林深谷',canopyTerraces:'林冠梯地',crystalMesa:'星晶斷崖',starLagoon:'星輝水潭',oliveCliffs:'橄欖白崖',oasis:'月牙綠洲',cascades:'階瀑河谷',crystalRift:'浮岩裂谷',volcano:'火山',caldera:'火口湖',canyon:'峽谷溪流',terraces:'階梯台地',mesa:'斷崖台地',twinpeaks:'雙峰',ridge:'龍脊山嶺',basin:'環山盆地',valley:'縱谷',slope:'傾斜高地',karst:'奇岩石林',sinkholes:'天坑群',spiralMount:'螺旋梯山',amphi:'環灣階地',waves:'波浪丘陵',cliffCoast:'斷崖海岸',plateauLakes:'高原湖群',greatLake:'中央大湖'};
const SEA_SHAPES=new Set(['atoll','archipelago','fjord','lagoon','spiral','moat','coves','isthmus']);
const TERRAINS=SHAPES;
const TIERS={
  normal:{lo:1,hi:19,radius:[8.1,8.8],amp:[1.6,2.6],peaks:[1,2],branches:[2,3],river:.45,pond:.4,shapes:SHAPES.filter(([k])=>k!=='lagoon'),minWalk:45,minLand:135},
  silver:{lo:1,hi:19,radius:[8.9,9.5],amp:[2.1,3.1],peaks:[1,3],branches:[3,4],river:.6,pond:.5,shapes:SHAPES,minWalk:60,minLand:182},
  gold:{lo:1,hi:19,radius:[9.5,10.2],amp:[2.4,3.5],peaks:[2,3],branches:[4,5],river:.7,pond:.55,shapes:SHAPES,minWalk:70,minLand:202},
};
const START_FAMILIES={forest:[['classic',3],['forest',2],['goshinboku',1.2],['onbashira',.9],['ookami',.9]],mountain:[['mountain',2],['sengen',1]],rice:[['inari',1]],jiufen:[['jiufen',1],['kirizaka',1]],city:[['urban',1],['cyber',1]],volcano:[['volcano',1]]};
const SILVER_FAMILIES=[...grandWeights(.8),['lotusLake',1.25],['teaSpring',1.35],['jiufen',.8],['mirror',2],['bamboo',2],['snow',1.5],['gongen',1.5],['phantom',1.2],['starTower',.85],['crane',1.1],['fujiCourt',1.45],['windChime',1.6],['ruin',1],['royal',.7],['urban',.7],['cyber',.7],['mountain',.6],['inari',.6],['taisha',1.1],['shinmei',1.1],['heian',1],['sanzan',1],['goshinboku',1.3],['tsukimi',1.2],['tenmangu',1.3],['hachiman',1.2],['onbashira',1.2],['sengen',1.2],['benten',1.3],['ebisu',1.2],['tanabata',1.2],['ookami',1.2]];
const SILVER_BY_SIZE={
  3:noCity(SILVER_FAMILIES).filter(([name])=>!GRAND_FAMILIES.includes(name)),
  4:noCity(SILVER_FAMILIES).filter(([name])=>!['teaSpring','lotusLake'].includes(name))
};
function valueNoise(R,n=7){const v=Array.from({length:n*n},()=>R()*2-1),f=t=>t*t*(3-2*t);return (x,z)=>{x=((x%n)+n)%n;z=((z%n)+n)%n;const x0=Math.floor(x),z0=Math.floor(z),x1=(x0+1)%n,z1=(z0+1)%n,u=f(x-x0),w=f(z-z0),a=v[z0*n+x0],b=v[z0*n+x1],c=v[z1*n+x0],d=v[z1*n+x1];return a+(b-a)*u+(c-a)*w+(a-b-c+d)*u*w}}
function fbm(R){const n1=valueNoise(R),n2=valueNoise(R),ox=R()*7,oz=R()*7;return (x,z)=>.68*n1(x/4.2+ox,z/4.2+oz)+.32*n2(x/2.1+oz,z/2.1+ox)}
const NB=[[1,0],[-1,0],[0,1],[0,-1]];
// Cheapest route on the grid (Dijkstra; 441 cells is small enough for a linear scan).
function route(starts,goal,cost){const dist=new Float64Array(441).fill(Infinity),prev=new Int16Array(441).fill(-1),done=new Uint8Array(441);for(const s of starts)dist[s]=0;for(;;){let i=-1,best=Infinity;for(let k=0;k<441;k++)if(!done[k]&&dist[k]<best){best=dist[k];i=k}if(i<0)return null;if(goal(i)){const out=[];for(let k=i;k>=0;k=prev[k])out.unshift(k);return out}done[i]=1;const x=i%N,z=Math.floor(i/N);for(const [dx,dz] of NB){if(!valid(x+dx,z+dz))continue;const j=key(x+dx,z+dz);if(done[j])continue;const c=cost(i,j);if(c===Infinity)continue;if(dist[i]+c<dist[j]){dist[j]=dist[i]+c;prev[j]=i}}}}
// Reuse the existing roll and its retry order. Never convert the temporary
// surface shrine used when generating a hidden seabed island.
function buildIsland(seed,theme,tierName='normal',safe=false,wonder=null){
  const base=rollIsland(seed,theme,tierName,safe,wonder);
  if(!base)return null;
  const anchor=base.tiles.find(a=>a.o==='shrine'),family=anchor?.complex?.family;
  if(!WONDER_FAMILIES.includes(family))return base;
  const R=seedRandom(mixSeed(seed^0x7c53fd91)),tier=TIERS[tierName]||TIERS.normal;
  for(let attempt=0;attempt<8;attempt++){
    const {tiles,x,z,terrain,feature,season}=wonderTerrain(family,tierName,R,N,cell);
    const i=shrine(tiles,x,z,4,family,seed);
    tiles[i].complex.realm=terrain;
    tiles[i].complex.landform=feature;
    const island={...base,tiles,terrain,feature,season};
    const sp=spawn(tiles),gr=graph(tiles),d=distances(gr,sp);
    if(sp<0||!d.has(tiles.findIndex(a=>a.o==='pier'))||d.size<tier.minWalk||spotSize(tiles)<4||
       tiles.filter(a=>a.h).length<tier.minLand||!entrances(tiles,gr,i).some(j=>d.has(j)))continue;
    try{expandIsland(island,seed^0x2545f491,'land')}catch{continue}
    return island;
  }
  return null;
}
function rollIsland(seed,theme,tierName='normal',safe=false,wonder=null){
  const R=seedRandom(seed),T=TIERS[tierName]||TIERS.normal;
  if(!START_THEMES.includes(theme))theme=NATURE_THEMES[Math.floor(R()*NATURE_THEMES.length)];
  const volcano=theme==='volcano',city=theme==='city',cityFam=city?weighted(tierName==='normal'?[['urban',1],['cyber',1.2]]:[['urban',1],['cyber',1]],R):null,future=cityFam==='cyber';
  const span=([a,b])=>a+R()*(b-a),count=([a,b])=>a+Math.floor(R()*(b-a+1));
  const shape=safe?'round':weighted(volcano?[['round',3],['long',1.2],['twin',1.2],['crescent',1],['trefoil',.9],['diamond',.9],['teardrop',.8]]:city?T.shapes.filter(([k])=>!['archipelago','atoll','fingers','spiral','ribbon','cross','moat','isthmus','teardrop'].includes(k)):T.shapes,R),rad=(safe?T.radius[1]:span(T.radius))*({long:1.06,twin:1.12,crescent:1.1,fingers:1.18,lagoon:1.06,atoll:1.1,archipelago:1.02,fjord:1.12,heart:1.1,spiral:1.14,ribbon:1.12,trefoil:1.08,isthmus:1.17,cross:1.2,teardrop:1.13,moat:1.12,coves:1.12,diamond:1.07}[shape]||1),cx=10+(R()-.5)*1.4,cz=10+(R()-.5)*1.4,ang=R()*Math.PI*2,ca=Math.cos(ang),sa=Math.sin(ang);
  const coastN=fbm(R),reliefN=fbm(R),woodN=fbm(R),fingers=3+Math.floor(R()*3),fph=R()*6.283;
  // v170 shapes: an atoll ring with one channel, a scattered archipelago, deep fjord inlets.
  const chan=R()*6.283,angDiff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  const blobs=[{u:(R()-.5)*rad*.3,v:(R()-.5)*rad*.3,r:rad*.7}];for(let k=0,n=4+Math.floor(R()*3),a0=R()*6.283;k<n;k++){const a=a0+k*6.283/n+(R()-.5)*.6,d=rad*(.8+R()*.22);blobs.push({u:Math.cos(a)*d,v:Math.sin(a)*d,r:rad*(.17+R()*.15)})}
  const inlets=Array.from({length:2+Math.floor(R()*2)},()=>({a:R()*6.283,w:.75+R()*.45,depth:.22+R()*.2}));
  const shapeD=(x,z)=>{const dx=x-cx,dz=z-cz,u=dx*ca+dz*sa,v=-dx*sa+dz*ca,r=Math.hypot(dx,dz);switch(shape){
    case 'long':return Math.hypot(u/(rad*1.17),v/(rad*.74));
    case 'twin':{const o=rad*.42;return Math.min(Math.hypot(u-o,v*1.06),Math.hypot(u+o,v*1.06))/(rad*.67)}
    case 'crescent':return Math.hypot(u-rad*.8,v)<rad*.5?2:r/rad;
    case 'fingers':return r/(rad*(.76+.24*Math.cos(fingers*Math.atan2(dz,dx)+fph)));
    case 'lagoon':return r<rad*.32?2:r/rad;
    case 'atoll':return r<rad*.43||angDiff(Math.atan2(v,u),chan)*r<1.15?2:r/rad;
    case 'archipelago':return Math.min(...blobs.map(b=>Math.hypot(u-b.u,v-b.v)/b.r));
    case 'fjord':{const a=Math.atan2(v,u);for(const f of inlets)if(r>rad*f.depth&&angDiff(a,f.a)*r<f.w)return 2;return r/rad}
    // v208 shapes: a heart, a spiral arm round a core, an S-shaped ribbon, three lobes.
    case 'heart':{const s=rad/2.5,hx=u/s,hy=v/s+1.75,hr=Math.hypot(hx,hy),t=Math.atan2(-hy,hx),st=Math.sin(t),lim=2-2*st+st*Math.sqrt(Math.abs(Math.cos(t)))/(st+1.4);return hr/Math.max(.05,lim)}
    case 'spiral':{const a=.86,th=((Math.atan2(v,u)+fph)%6.283+6.283)%6.283;let best=9;for(let k=0;k<3;k++)best=Math.min(best,Math.abs(r-a*(th+6.283*k)));return Math.min(r/3.3,Math.max(best/1.85,r/(rad*1.04)))}
    case 'ribbon':return Math.max(Math.abs(v-rad*.36*Math.sin(u*Math.PI/(rad*1.02)))/(rad*.47),Math.abs(u)/(rad*1.04));
    case 'trefoil':{let best=9;for(let k=0;k<3;k++){const a=fph+k*2.0944;best=Math.min(best,Math.hypot(u-Math.cos(a)*rad*.5,v-Math.sin(a)*rad*.5))}return best/(rad*.56)}
    // v227 shapes: two lands on a neck, a four-pointed star, a teardrop with a curling tail, a ring round its own islet, round coves, a diamond.
    case 'isthmus':{const o=rad*.56,rr=rad*.5;return Math.min(Math.hypot(u-o,v)/rr,Math.hypot(u+o,v)/rr,Math.abs(u)<o?Math.abs(v)/1.75+.08:9)}
    case 'cross':return r/(rad*(.68+.32*Math.cos(4*Math.atan2(v,u))));
    case 'teardrop':{const t=Math.max(0,Math.min(1,(u+rad*1.02)/(rad*1.36)));return Math.min(Math.hypot(u-rad*.34,v)/(rad*.62),Math.hypot(u-(-rad*1.02+t*rad*1.36),v-rad*.24*Math.sin(t*2.4+fph)*(1-t))/(rad*(.11+.42*t)))}
    case 'moat':return r<rad*.17?r/(rad*.17)*.74:r<rad*.35?2:r/rad;
    case 'coves':{const n=fingers>4?4:3;for(let k=0;k<n;k++){const b=fph+k*6.283/n;if(Math.hypot(u-Math.cos(b)*rad*.98,v-Math.sin(b)*rad*.98)<rad*(n>3?.3:.36))return 2}return r/rad}
    case 'diamond':return (Math.abs(u)+Math.abs(v))/(rad*1.1);
    default:return r/rad}};
  const g=Array.from({length:441},()=>cell());
  const half=(T.hi-T.lo)/2,mid=(T.hi+T.lo)/2,edge=(x,z)=>{const e=Math.max(Math.abs(x-mid),Math.abs(z-mid))-(half-2.6);return e>0?(e/2.6)**2*.5:0};
  // The edge term rounds the coast off before it reaches the grid border, so no island ends in a straight side.
  for(let z=T.lo;z<=T.hi;z++)for(let x=T.lo;x<=T.hi;x++)if(shapeD(x,z)+edge(x,z)+(safe?.08:.27)*coastN(x*1.25,z*1.25)<1)g[key(x,z)]=cell(2);
  // Keep the main landmass and islets of 4+ cells.
  const comp=new Int16Array(441).fill(-1),sizes=[];for(let i=0;i<441;i++){if(!g[i].h||comp[i]>=0)continue;const id=sizes.length,q=[i];comp[i]=id;for(let k=0;k<q.length;k++){const x=q[k]%N,z=Math.floor(q[k]/N);for(const [dx,dz] of NB){if(!valid(x+dx,z+dz))continue;const j=key(x+dx,z+dz);if(g[j].h&&comp[j]<0){comp[j]=id;q.push(j)}}}sizes.push(q.length)}
  if(!sizes.length)return null;const mainId=sizes.indexOf(Math.max(...sizes));if(!safe&&Math.max(...sizes)<T.minLand*(shape==='archipelago'?(tierName==='gold'?.85:tierName==='silver'?.75:.62):shape==='atoll'||shape==='spiral'||shape==='moat'||shape==='isthmus'?.8:shape==='ribbon'||shape==='heart'||shape==='cross'||shape==='teardrop'?.88:1))return null;for(let i=0;i<441;i++)if(g[i].h&&comp[i]!==mainId&&sizes[comp[i]]<4)g[i]=cell();
  const main=i=>g[i].h>0&&comp[i]===mainId;
  // Distance to the sea.
  const dc=new Int16Array(441).fill(0),q=[];for(let i=0;i<441;i++){if(!g[i].h)continue;const x=i%N,z=Math.floor(i/N);if(NB.some(([dx,dz])=>!valid(x+dx,z+dz)||!g[key(x+dx,z+dz)].h)){dc[i]=1;q.push(i)}}
  for(let k=0;k<q.length;k++){const i=q[k],x=i%N,z=Math.floor(i/N);for(const [dx,dz] of NB){if(!valid(x+dx,z+dz))continue;const j=key(x+dx,z+dz);if(g[j].h&&!dc[j]){dc[j]=dc[i]+1;q.push(j)}}}
  const inner=(d)=>{const list=[];for(let i=0;i<441;i++)if(main(i)&&dc[i]>=d)list.push(i);return list};
  // Relief: noise everywhere inland, plus peaks and flat-topped plateaus.
  const amp=(safe?1.2:span(T.amp))*(theme==='mountain'?1.35:theme==='rice'?.72:theme==='jiufen'?1.55:city?.5:1),peaks=[],plateaus=[];
  const deep=inner(3);let dcMax=0;for(let i=0;i<441;i++)if(main(i))dcMax=Math.max(dcMax,dc[i]);
  // v170 landforms: a crater lake, a gorge cut in from the sea, stepped terraces, a raised tableland with cliffs, twin peaks.
  const feature=volcano?'volcano':safe||!deep.length?'none':weighted(city?[['none',4],['mesa',1],['cliffCoast',.8],['amphi',.6]]:theme==='jiufen'?[['none',2],['terraces',1.4],['canyon',.8],['amphi',1.2],['cliffCoast',1],['spiralMount',.8]]:[['none',1.8],['caldera',theme==='mountain'?1.6:1],['canyon',1],['terraces',theme==='rice'?2.6:1],['mesa',1],['twinpeaks',theme==='mountain'?1.2:.6],['ridge',theme==='mountain'?1.4:.8],['basin',.8],['valley',.8],['slope',.7],['karst',theme==='mountain'?1.3:.8],['sinkholes',.7],['spiralMount',theme==='rice'?1.5:.8],['amphi',.8],['waves',.8],['cliffCoast',theme==='mountain'?1.2:.9],['plateauLakes',.8],['greatLake',theme==='rice'?1.2:.8]],R);
  const fc=deep.length?deep[Math.floor(R()*deep.length)]:0,fx0=fc%N,fz0=Math.floor(fc/N),fang=R()*6.283,coastPts=[],lakeR=2.5+((seed>>>3)%10)/10,pits=new Set();for(let i=0;i<441;i++)if(main(i)&&dc[i]===1)coastPts.push(i);
  const gorgeFrom=coastPts.length?coastPts.map(i=>({i,d:-Math.hypot(i%N-fx0,Math.floor(i/N)-fz0)+R()*3})).sort((a,b)=>a.d-b.d).pop().i:fc,gx=gorgeFrom%N,gz=Math.floor(gorgeFrom/N);
  const segD=(x,z)=>{const vx=fx0-gx,vz=fz0-gz,L=vx*vx+vz*vz||1,t=Math.max(0,Math.min(1,((x-gx)*vx+(z-gz)*vz)/L));return Math.hypot(x-gx-t*vx,z-gz-t*vz)};
  if(feature==='twinpeaks')for(const s of [-1,1])peaks.push({x:fx0+Math.cos(fang)*2.2*s,z:fz0+Math.sin(fang)*2.2*s,a:2.6+R()*.8,s:3.2});
  if(!safe&&deep.length&&!volcano){for(let k=0,n=count(T.peaks)+(theme==='mountain'||theme==='jiufen'?1:0);k<n;k++){const i=deep[Math.floor(R()*deep.length)];peaks.push({x:i%N,z:Math.floor(i/N),a:(1.2+R()*1.8)*(theme==='mountain'?1.4:theme==='jiufen'?1.5:1),s:(3+R()*5)*(theme==='jiufen'?1.6:1)})}if(R()<(theme==='rice'?.35:theme==='jiufen'?.2:.6)){const i=deep[Math.floor(R()*deep.length)];plateaus.push({x:i%N,z:Math.floor(i/N),r:1.6+R()*1.8,lift:1+Math.floor(R()*2)})}}
  for(let i=0;i<441;i++){if(!g[i].h)continue;const x=i%N,z=Math.floor(i/N),inland=Math.min(1,(dc[i]-1)/3);let h=2+inland*amp*(.55+.45*reliefN(x,z));for(const p of peaks)h+=inland*p.a*Math.exp(-((x-p.x)**2+(z-p.z)**2)/p.s);for(const p of plateaus)if(Math.hypot(x-p.x,z-p.z)<=p.r)h=Math.max(h,2+p.lift+Math.round(amp*.6));
    const fd=Math.hypot(x-fx0,z-fz0);
    if(feature==='caldera'){h+=inland*3.3*Math.exp(-((fd-2.6)**2)/1.1);if(fd<1.7)h=Math.min(h,3+inland)}
    else if(feature==='terraces'&&fd<6)h=Math.max(h,2+Math.max(0,4-Math.floor(fd/1.35)));
    else if(feature==='mesa'){const pu=(x-cx)*Math.cos(fang)+(z-cz)*Math.sin(fang);if(pu>rad*.12)h+=2*Math.min(1,inland*1.5)}
    else if(feature==='canyon'){const sd=segD(x,z);if(sd<1.05)h=2;else if(sd<2.4)h+=1.1}
    // v208 landforms: a long ridge, a basin ringed by hills, a wide valley between two highlands, one tilted slab.
    else if(feature==='ridge'){const ld=Math.abs(-(x-fx0)*Math.sin(fang)+(z-fz0)*Math.cos(fang));h+=inland*3.2*Math.exp(-ld*ld/1.7)}
    else if(feature==='basin'){if(dc[i]>=2&&dc[i]<=3)h=Math.max(h,4.6);else if(dc[i]>=4)h=Math.min(h,3)}
    else if(feature==='valley'){const ld=Math.abs(-(x-cx)*Math.sin(fang)+(z-cz)*Math.cos(fang));if(ld<1.3)h=Math.min(h,2.4);else if(ld>2.6)h+=2*Math.min(1,inland*1.4)}
    else if(feature==='slope'){const pu=((x-cx)*Math.cos(fang)+(z-cz)*Math.sin(fang))/rad;h=Math.max(2,2+Math.min(1,inland*2)*Math.max(0,Math.min(4.6,(pu+.85)*2.9)))}
    // v227 landforms: terraces winding up a hill, tiers facing one beach, rolling ridges, a wall of sea cliffs, a lake plateau,
    // one great lake; stone pillars and sinkholes are cut in after the smoothing below.
    else if(feature==='spiralMount'){const th=((Math.atan2(z-fz0,x-fx0)-fang)%6.283+6.283)%6.283/6.283;h=2+Math.min(1,inland*1.5)*Math.max(0,Math.min(5,Math.floor((Math.min(7.6,dcMax*1.25+1.2)-fd)/1.8+th)))}
    else if(feature==='amphi'){h=2+Math.min(1,inland*1.6)*Math.min(4,Math.floor(Math.hypot(x-gx,z-gz)/1.75))+.4*reliefN(x,z)}
    else if(feature==='waves'){const pu=(x-cx)*Math.cos(fang)+(z-cz)*Math.sin(fang);h=2+Math.min(1,inland*1.4)*(.5+3.6*(.5+.5*Math.sin(pu*1.18+fph)))+.25*reliefN(x,z)}
    else if(feature==='cliffCoast'){const pu=((x-cx)*Math.cos(fang)+(z-cz)*Math.sin(fang))/rad;if(pu>.05)h=dc[i]<=2?Math.max(h,5+Math.round(reliefN(x,z))):h+1}
    else if(feature==='plateauLakes'){if(dc[i]>=3)h=5;else if(dc[i]===2)h=Math.max(h,3.4)}
    else if(feature==='greatLake'){if(fd<lakeR)h=2;else if(fd<lakeR+1.4)h=Math.max(Math.min(h,3),3)}
    else if(feature==='sinkholes'){if(dc[i]>=2)h=Math.max(h,4.4)}
    if(volcano)h=2+6*Math.pow(Math.min(1,(dc[i]-1)/Math.max(1,dcMax-2)),1.55)+reliefN(x,z)*.35;
    g[i].h=Math.max(2,Math.min(volcano?8:7,Math.round(h)))}
  // Median passes turn noisy speckle into terraces: larger level areas joined by slopes the paths climb.
  for(const r of [1,1,0]){const next=g.map(a=>a.h);for(let i=0;i<441;i++){if(!g[i].h)continue;const x=i%N,z=Math.floor(i/N),hs=[];for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!r&&dx&&dz)continue;if(!valid(x+dx,z+dz))continue;const b=g[key(x+dx,z+dz)];if(b.h)hs.push(b.h)}hs.sort((a,b)=>a-b);next[i]=hs[hs.length>>1]}for(let i=0;i<441;i++)if(g[i].h)g[i].h=next[i]}
  if(feature==='karst'){const c=inner(2);for(let k=0,n=10+Math.floor(R()*8);k<n&&c.length;k++){const i=c[Math.floor(R()*c.length)],x=i%N,z=Math.floor(i/N),top=Math.min(7,g[i].h+2+Math.floor(R()*2));g[i].h=top;if(R()<.4){const [dx,dz]=NB[Math.floor(R()*4)],j=valid(x+dx,z+dz)?key(x+dx,z+dz):-1;if(j>=0&&main(j)&&dc[j]>=2)g[j].h=Math.max(g[j].h,top-1)}}}
  if(feature==='greatLake')for(let i=0;i<441;i++)if(main(i)&&Math.hypot(i%N-fx0,Math.floor(i/N)-fz0)<1.05)g[i].h=3;
  if(feature==='sinkholes'){const c=inner(3).filter(i=>g[i].h>=4);for(let k=0,n=3+Math.floor(R()*3);k<n&&c.length;k++){const i=c[Math.floor(R()*c.length)],x=i%N,z=Math.floor(i/N),wide=R()<.5;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!wide&&dx&&dz)continue;const j=valid(x+dx,z+dz)?key(x+dx,z+dz):-1;if(j>=0&&main(j)&&dc[j]>=3){g[j].h=2;pits.add(j)}}}}
  // Volcano (v177): the summit rim stands two levels above a crater that holds the lava lake.
  const crater=i=>volcano&&dcMax>=4&&main(i)&&dc[i]>=dcMax-(dcMax>=7?1:0);if(volcano)for(let i=0;i<441;i++)if(main(i))g[i].h=Math.max(2,Math.min(8,Math.round(2+6*Math.pow(Math.min(1,(dc[i]-1)/Math.max(1,dcMax-2)),1.45)+reliefN(i%N,Math.floor(i/N))*.3)));
  if(volcano)for(let i=0;i<441;i++)if(crater(i))g[i].h=Math.max(2,Math.max(...NB.map(([dx,dz])=>valid(i%N+dx,Math.floor(i/N)+dz)?g[key(i%N+dx,Math.floor(i/N)+dz)].h:0))-2);
  // Shrine on raised, fairly even ground, away from the coast, with room for a front approach.
  const size=wonder?4:city?(cityFam==='urban'||tierName!=='normal'?4:3):tierName==='gold'?4:tierName==='silver'?(R()<.6?4:3):3,sites=[];
  for(let z=T.lo+1;z<=T.hi-size-1;z++)for(let x=T.lo+1;x<=T.hi-size;x++){let ok=true,sum=0,lo=9,hi=0,minDc=99;for(let dz=0;dz<size&&ok;dz++)for(let dx=0;dx<size;dx++){const i=key(x+dx,z+dz);if(!main(i)||dc[i]<2||volcano&&dc[i]>=dcMax-2){ok=false;break}sum+=g[i].h;lo=Math.min(lo,g[i].h);hi=Math.max(hi,g[i].h);minDc=Math.min(minDc,dc[i])}if(!ok)continue;for(let dx=0;dx<size;dx++)if(!main(key(x+dx,z+size)))ok=false;if(!ok)continue;const mean=sum/(size*size);sites.push({x,z,h:Math.max(2,Math.round(mean)),score:volcano?-Math.abs(mean-5)*1.1+Math.min(minDc,4)*.3-(hi-lo)*.9+R()*1.2:mean*(theme==='jiufen'?1.8:.9)+Math.min(minDc,4)*.35-(hi-lo)*.6+R()*1.4})}
  if(!sites.length)return null;sites.sort((a,b)=>b.score-a.score);const site=sites[Math.floor(R()*Math.min(3,sites.length))],h0=site.h;
  const foot=new Set(),apron=[];for(let dz=0;dz<size;dz++)for(let dx=0;dx<size;dx++){const i=key(site.x+dx,site.z+dz);foot.add(i);g[i].h=h0}
  for(let dx=0;dx<size;dx++){const i=key(site.x+dx,site.z+size);apron.push(i);g[i]=cell(h0,'path')}
  const front=key(site.x+Math.floor(size/2),site.z+size),near=i=>{const x=i%N,z=Math.floor(i/N);return x>=site.x-1&&x<=site.x+size&&z>=site.z-1&&z<=site.z+size+1};
  // Landing on the far coast, then a winding path up to the shrine that climbs at most one level per step.
  const fx=front%N,fz=Math.floor(front/N),coast=[];for(let i=0;i<441;i++)if(main(i)&&dc[i]===1&&!near(i))coast.push(i);if(!coast.length)return null;
  const landing=coast.map(i=>({i,s:Math.hypot(i%N-fx,Math.floor(i/N)-fz)+R()*3-(g[i].h-2)*.6})).sort((a,b)=>b.s-a.s)[0].i;
  const wobble=Array.from({length:441},()=>R()*.9),isPath=i=>g[i].t==='path';
  const stepCost=(i,j)=>{if(!main(j)||foot.has(j))return Infinity;if(apron.includes(j)&&j!==front)return Infinity;const d=Math.abs(g[i].h-g[j].h);return 1+wobble[j]+.7*d+3*Math.max(0,d-1)};
  const lay=(cells,hs,he)=>{const L=cells.length-1,H=[];for(let k=0;k<=L;k++){const lo=Math.max(2,hs-k,he===null?2:he-(L-k)),hi=Math.min(7,hs+k,he===null?7:he+(L-k));if(lo>hi)return false;const want=k?Math.max(H[k-1]-1,Math.min(H[k-1]+1,g[cells[k]].h)):hs;H.push(Math.max(lo,Math.min(hi,want)))}if(he!==null&&H[L]!==he)return false;cells.forEach((i,k)=>{g[i].h=H[k];g[i].t='path'});return true};
  const mainRoute=route([landing],i=>i===front,stepCost);if(!mainRoute||mainRoute.length<5)return null;
  if(!lay(mainRoute,g[landing].h,h0))return null;
  g[landing].o='pier';
  if(mainRoute.length>=6)g[mainRoute[mainRoute.length-3]].o='torii';
  if(tierName!=='normal'){const k=mainRoute[mainRoute.length-2],x=k%N,z=Math.floor(k/N);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){if(!valid(x+dx,z+dz))continue;const j=key(x+dx,z+dz);if(main(j)&&g[j].t==='grass'&&!g[j].o&&!foot.has(j)&&g[j].h===g[k].h)g[j].o='lamp'}}
  // Side paths: to the highest lookout, another beach and somewhere inland.
  const used=new Set(mainRoute.slice(0,-2));
  const goals=[];if(!safe){let top=-1;for(let i=0;i<441;i++)if(main(i)&&!near(i)&&!isPath(i)&&(top<0||g[i].h>g[top].h))top=i;if(top>=0)goals.push(top);const far=coast.filter(i=>!isPath(i)&&Math.hypot(i%N-landing%N,Math.floor(i/N)-Math.floor(landing/N))>6);if(far.length)goals.push(far[Math.floor(R()*far.length)]);const mid=inner(2).filter(i=>!isPath(i)&&!near(i));for(let k=0;k<3&&mid.length;k++)goals.push(mid[Math.floor(R()*mid.length)])}
  for(const goal of goals.slice(0,count(T.branches))){const r=route([...used],i=>i===goal,(i,j)=>isPath(j)||near(j)?Infinity:stepCost(i,j));if(!r||r.length<3)continue;if(lay(r.slice(1),g[r[0]].h,null))for(const i of r)used.add(i)}
  // A stream running downhill to the sea, and a pond.
  const dry=i=>main(i)&&!foot.has(i)&&!isPath(i)&&!g[i].o&&!near(i);
  for(let flow=0,flows=volcano?(tierName==='gold'?3:2):1;flow<flows;flow++)if(volcano||!safe&&R()<T.river+(theme==='mountain'?.2:0)){const src=(volcano?[...Array(441).keys()].filter(i=>crater(i)&&dry(i)):inner(3).filter(dry)).sort((a,b)=>g[b].h-g[a].h).slice(0,6);if(src.length){let cur=src[Math.floor(R()*src.length)];const seen=new Set();for(let n=0;n<28;n++){seen.add(cur);if(!isPath(cur)){g[cur].t='water';if(volcano){g[cur].l=1;g[cur].o='';delete g[cur].v}}const x=cur%N,z=Math.floor(cur/N);let next=-1,best=Infinity,sea=false;for(const [dx,dz] of NB){if(!valid(x+dx,z+dz)){sea=true;continue}const j=key(x+dx,z+dz);if(!g[j].h){sea=true;continue}if(seen.has(j)||foot.has(j)||apron.includes(j)||g[j].o==='pier')continue;const v=g[j].h+R()*.6+(isPath(j)?.4:0);if(v<best){best=v;next=j}}if(sea||next<0)break;if(!isPath(next))g[next].h=Math.min(g[next].h,g[cur].h);cur=next}}}
  for(let pk=0,pn=volcano?2:feature==='plateauLakes'?3+Math.floor(R()*2):1;pk<pn;pk++)if(!safe&&(volcano||feature==='plateauLakes'||R()<T.pond+(theme==='rice'?.35:0))){const spring=volcano||(theme==='mountain'||theme==='jiufen')&&R()<.3,c=inner(3).filter(dry);if(c.length){const p=c[Math.floor(R()*c.length)],px=p%N,pz=Math.floor(p/N),r=1.1+R()*.9,cells=[];for(let i=0;i<441;i++){if(!dry(i))continue;if(Math.hypot(i%N-px,Math.floor(i/N)-pz)<=r)cells.push(i)}const lvl=Math.min(...cells.map(i=>g[i].h));for(const i of cells){g[i].t='water';g[i].h=lvl;if(spring)g[i].hs=1}}}
  if(volcano){for(let i=0;i<441;i++)if(crater(i)&&dry(i)){g[i].t='water';g[i].l=1}for(let i=0;i<441;i++){const a=g[i];if(!main(i)||a.t!=='grass')continue;const x=i%N,z=Math.floor(i/N);if(a.h>=6||NB.some(([dx,dz])=>valid(x+dx,z+dz)&&g[key(x+dx,z+dz)].l))a.sc=1}}
  if(feature==='caldera'){const cells=[];for(let i=0;i<441;i++)if(dry(i)&&Math.hypot(i%N-fx0,Math.floor(i/N)-fz0)<1.75)cells.push(i);if(cells.length>=2){const lvl=Math.min(...cells.map(i=>g[i].h));for(const i of cells){g[i].t='water';g[i].h=lvl}}}
  if(feature==='canyon')for(let i=0;i<441;i++)if(dry(i)&&segD(i%N,Math.floor(i/N))<.75)g[i].t='water';
  if(feature==='greatLake')for(let i=0;i<441;i++){const fd=Math.hypot(i%N-fx0,Math.floor(i/N)-fz0);if(dry(i)&&g[i].h<=2&&fd<lakeR&&fd>1.05)g[i].t='water'}
  if(feature==='sinkholes')for(const i of pits)if(dry(i)&&g[i].h===2&&R()<.8)g[i].t='water';
  // Fields, woods, flowers and rocks in patches rather than scattered evenly.
  const open=i=>main(i)&&g[i].t==='grass'&&!g[i].o&&!foot.has(i)&&!near(i);
  for(let i=0;i<441;i++){if(!g[i].h||!open(i)&&comp[i]===mainId)continue;if(g[i].t!=='grass'||g[i].o||foot.has(i))continue;const x=i%N,z=Math.floor(i/N),w=woodN(x,z),r=R(),h=g[i].h;
    if(theme==='rice'){if((h<=4||feature==='terraces')&&w<.1&&r<.55)g[i].t='rice';else if(w>.3&&r<.7)g[i].o=['tree','bamboo','tree'][Math.floor(R()*3)];else if(r<.06)g[i].o='flower'}
    else if(theme==='jiufen'){if(w>.25&&r<.5)g[i].o=['tree','pine','tree'][Math.floor(R()*3)];else if(h>=6&&r<.15)g[i].o='rock';else if(r<.03)g[i].o='flower'}
    else if(city){if(future){}else if(w>.42&&r<.4)g[i].o=['tree','sakura','tree'][Math.floor(R()*3)];else if(r<.03)g[i].o='flower'}
    else if(volcano){if(g[i].sc){if(r<.2)g[i].o='rock'}else if(w>.1&&r<.5)g[i].o=['pine','pine','tree','maple'][Math.floor(R()*4)];else if(r<.09)g[i].o='rock';else if(r<.03)g[i].o='flower'}
    else if(theme==='mountain'){if(h>=5&&r<.32)g[i].o='rock';else if(w>.12&&r<.75)g[i].o=['tree','tree','bamboo'][Math.floor(R()*3)];else if(r<.04)g[i].o='flower'}
    else{if(w>.05&&r<.72)g[i].o=['tree','tree','bamboo'][Math.floor(R()*3)];else if(w<-.25&&r<.18)g[i].o='flower';else if(h>=5&&r<.12)g[i].o='rock'}}
  const blossom=weighted(theme==='jiufen'||volcano?[['maple',1],['',4]]:theme==='mountain'?[['maple',2],['',3]]:[['sakura',1.4],['maple',1],['',3]],R);if(blossom)for(let i=0;i<441;i++)if(g[i].o==='tree'&&R()<.28)g[i].o=blossom;
  // v287 九份老街: houses in eight styles (a street tends to keep one), stalls clustering where streets meet,
  // and a few more houses stacked on the slope above the streets, facing down the hill.
  if(theme==='jiufen'){const shops=new Set(),hill=[];const pathN=i=>NB.filter(([dx,dz])=>{const x=i%N+dx,z=Math.floor(i/N)+dz;return valid(x,z)&&isPath(key(x,z))}).length;
   const styleNear=j=>{const x=j%N,z=Math.floor(j/N);for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){if(!valid(x+dx,z+dz))continue;const b=g[key(x+dx,z+dz)];if(b.o==='jfhouse'&&Number.isInteger(b.v))return b.v}return -1};
   const houseStyle=j=>{const s=styleNear(j);if(s>=0&&R()<.55)return s;if(g[j].h>=4&&R()<.5)return R()<.5?3:7;return Math.floor(R()*JF_HOUSE_STYLES)};
   const stallKind=()=>{let t=R()*JF_STALL_W.reduce((n,w)=>n+w,0);for(let k=0;k<JF_STALL_W.length;k++){t-=JF_STALL_W[k];if(t<0)return k}return 0};
   for(let i=0;i<441;i++){if(!isPath(i))continue;const x=i%N,z=Math.floor(i/N),busy=pathN(i)>=3;for(const [dx,dz] of NB){if(!valid(x+dx,z+dz))continue;const j=key(x+dx,z+dz),b=g[j];if(!main(j)||b.t!=='grass'||foot.has(j)||apron.includes(j)||near(j)||b.o==='pier'||Math.abs(b.h-g[i].h)>1||shops.has(j))continue;if(b.o&&!['tree','pine','flower','rock','maple'].includes(b.o))continue;
    const r=R();if(r<(busy?.28:.34)){b.o='jfhouse';b.v=houseStyle(j)}else if(r<(busy?.62:.46)){b.o='jfstall';b.v=stallKind()}else if(r<(busy?.7:.56))b.o='jflantern';else if(r<(busy?.72:.6))b.o='teahouse';else continue;shops.add(j)}}
   for(let j=0;j<441;j++){const b=g[j];if(!main(j)||b.t!=='grass'||b.o||foot.has(j)||apron.includes(j)||near(j)||shops.has(j)||b.h<2)continue;const x=j%N,z=Math.floor(j/N);let below=false,touch=false;for(const [dx,dz] of NB){if(!valid(x+dx,z+dz))continue;const c=g[key(x+dx,z+dz)];if(c.t==='path')touch=true;if(c.h>0&&c.h<b.h&&(c.o==='jfhouse'||c.t==='path'||shops.has(key(x+dx,z+dz))))below=true}
    if(touch||!below||R()>.35)continue;b.o='jfhouse';b.v=houseStyle(j);hill.push(j)}
   if(hill.length&&!allShrinesReachable(g))for(const j of hill){g[j].o='';delete g[j].v}}
  const noExotic=list=>theme==='jiufen'?list.filter(([k])=>!WONDER_FAMILIES.includes(k)):list;
  let fam=wonder|| (volcano?'volcano':city?cityFam:tierName==='gold'?weighted(noExotic(noCity(GOLD_FAMILIES)),R):tierName==='silver'?weighted(noExotic(SILVER_BY_SIZE[size]),R):weighted(START_FAMILIES[theme],R));
  // v284 霧燈坂神社 is only found on 九份山城 islands; silver and gold tickets there may also bring it.
  if(theme==='jiufen'&&!wonder&&!volcano&&tierName!=='normal'&&R()<.35)fam='kirizaka';
  shrine(g,site.x,site.z,size,fam,seed);
  if(DISTRICTS[fam])district(g,{x:site.x,z:site.z,size},fam,R);
  if(city){cityStreets(g,fam,R,i=>main(i)&&!foot.has(i)&&!near(i),future?.42:.32);harbor(g,{x:site.x,z:site.z,size},fam)}
  const season=weighted(volcano?[['autumn',2],['winter',2],['summer',3]]:theme==='jiufen'?[['autumn',3],['winter',2],['summer',3]]:theme==='mountain'?[['autumn',6],['winter',1.5],['summer',2.5]]:theme==='rice'?[['spring',3],['summer',5],['autumn',2]]:[['spring',3.5],['summer',4],['autumn',2.5]],R);
  if(volcano&&!safe&&!g.some(a=>a.l))return null;
  {const n=volcano?3+Math.floor(R()*3):g.some(a=>a.hs)?1+Math.floor(R()*2):['mountain','jiufen'].includes(theme)?(R()<.22?1:0):future?0:(R()<.06?1:0);if(!safe&&n)onsenScenery(g,R,n,i=>foot.has(i)||near(i))}
  const landCells=g.filter(a=>a.h).length,watery=SEA_SHAPES.has(shape)||landCells<180;
  // Every generation gives exactly one main shrine; more (an undersea one included) only come from tickets.
  if(!safe&&watery&&R()<.75)seaRail(g,R);
  if(!safe&&R()<.55)seaStacks(g,R,2+Math.floor(R()*4));
  if(future)futureCity(g,R,i=>foot.has(i)||near(i));
  const island={tiles:g,bridges:[],season,timeOfDay:'day',weatherMode:'auto',weatherKind:'clear',fireflyEnabled:true,pilgrimageSlots:[],terrain:shape,feature,theme,tier:tierName};
  const sp=spawn(g);if(sp<0||!allShrinesReachable(g))return null;
  {const dd=distances(graph(g),sp);if(dd.size<(safe?20:T.minWalk))return null;
   // The landing must really lead to the shrine (a district or a street could cut it off).
   if(!dd.has(landing))return null}
  // Leave room for at least one more shrine from a generation ticket.
  if(!safe)try{expandIsland(island,seed^0x2545f491,'land');if(theme==='jiufen')for(const k of [1,2,3])expandIsland(island,seed*31+k,'land')}catch(e){return null}
  return island;
}
function graph(g){const nodes=new Set(),edges=new Map();for(let i=0;i<g.length;i++){const a=g[i];if(a.h>0&&['grass','path'].includes(a.t)&&OPEN_GROUND.has(a.o))nodes.add(i)}for(const i of nodes){const a=g[i],list=[];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i%N+dx,z=Math.floor(i/N)+dz;if(!valid(x,z))continue;const j=key(x,z),b=g[j];if(nodes.has(j)&&(a.h===b.h||Math.abs(a.h-b.h)===1&&(a.t==='path'&&b.t==='path'||['torii','pier'].includes(a.o)||['torii','pier'].includes(b.o))))list.push(j)}edges.set(i,list)}return {nodes,edges}}
function entrances(g,gr,i){const a=g[i];if(a?.o!=='shrine')return [];const c=a.complex,arr=[],add=(x,z)=>{if(valid(x,z)){const j=key(x,z);if(gr.nodes.has(j)&&(a.u?g[j].u&&g[j].t==='path':!g[j].u&&Math.abs(g[j].h-a.h)<=1))arr.push(j)}};for(let x=c.x;x<c.x+c.size;x++)add(x,c.z+c.size);if(c.family==='royal')return arr;for(let z=c.z;z<c.z+c.size;z++){add(c.x-1,z);add(c.x+c.size,z)}for(let x=c.x;x<c.x+c.size;x++)add(x,c.z-1);return arr}
function distances(gr,start){const d=new Map([[start,0]]),q=[start];for(let k=0;k<q.length;k++)for(const j of gr.edges.get(q[k])||[])if(!d.has(j)){d.set(j,d.get(q[k])+1);q.push(j)}return d}
function spawn(g){const gr=graph(g),targets=g.flatMap((a,i)=>a.o==='shrine'?entrances(g,gr,i):[]);let best=-1,score=-Infinity;const seen=new Set();for(const t of targets){if(seen.has(t))continue;const d=distances(gr,t);for(const i of d.keys())seen.add(i);const count=targets.filter(i=>d.has(i)).length;for(const [i,n] of d){if(d.size<2||g[i].u)continue;const v=count*1000+d.size*2+n*3+(g[i].t==='path'?1:0)-(targets.includes(i)?100:0);if(v>score||v===score&&i<best){score=v;best=i}}}return best}
function allShrinesReachable(g){const start=spawn(g);if(start<0)return false;const gr=graph(g),d=distances(gr,start);return g.every((a,i)=>a.o!=='shrine'||entrances(g,gr,i).some(j=>d.has(j)))}
// Generation-ticket shrines. City families are rare and each brings its own surroundings:
// 王都 royal = paved court, stone lanterns, pines and flowers (no buildings); 都市 urban = office blocks and shops; 未來都市 cyber = neon towers and neon shops.
const EXPAND_FAMILIES={
  4:[...grandWeights(1.4),['classic',3],['forest',3],['inari',3],['mountain',2],['jiufen',1],['gongen',1.5],['mirror',1.5],['urban',1.1],['royal',1.1],['cyber',1.1],['taisha',1.6],['shinmei',1.6],['heian',1.4],['sanzan',1.4],['phantom',.85],['starTower',1.25],['crane',1.4],['fujiCourt',1.5],['windChime',1.2],['tenmangu',1.4],['hachiman',1.5],['sengen',1.4]],
  3:[['lotusLake',1.6],['teaSpring',1.6],['classic',3],['forest',3],['inari',3],['mountain',2],['jiufen',1],['bamboo',2],['mirror',1.5],['snow',1],['ruin',1],['phantom',.5],['starTower',.7],['crane',1],['fujiCourt',1.5],['windChime',1.6],['cyber',1],['goshinboku',1.5],['tsukimi',1.3],['tenmangu',1.4],['hachiman',1.2],['onbashira',1.5],['sengen',1.3],['benten',1.5],['ebisu',1.5],['tanabata',1.4],['ookami',1.4]],
  2:[['lotusLake',1.6],['teaSpring',1.6],['classic',3],['forest',3],['inari',3],['bamboo',2],['ruin',1],['windChime',1.3],['fujiCourt',1.1],['benten',1.2],['ebisu',1.2],['tanabata',1.1],['ookami',1.1],['onbashira',1]],
};
const DISTRICTS={jiufen:['jfhouse','jfhouse','jfhouse','jflantern','teahouse','jfstall'],kirizaka:['jfhouse','jflantern','jfhouse','teahouse','jflantern','jfstall'],royal:['lamp','tree','lamp','flower','tree','rock'],urban:['city','city','shop'],cyber:['cybercity','cybercity','cybershop','cybercity','holotree','holosign']};
const CITY_EXPAND={4:[['urban',1],['cyber',1]],3:[['cyber',1]],2:[]};
function familiesFor(size,city){return city?CITY_EXPAND[size]:noCity(EXPAND_FAMILIES[size])}
function pickFamily(size,R,city=false,ban=[]){const list=familiesFor(size,city).filter(([k])=>!ban.includes(k));let r=R()*list.reduce((n,[,w])=>n+w,0);for(const [k,w] of list){r-=w;if(r<0)return k}return list[0][0]}
function district(tiles,p,family,R){
  const outer=DISTRICTS[family];if(!outer)return false;
  const backup=clone(tiles),ring1=[],ring2=[],paved=[];
  for(let tz=p.z-2;tz<=p.z+p.size+1;tz++)for(let tx=p.x-2;tx<=p.x+p.size+1;tx++){
    if(!valid(tx,tz))continue;
    if(tx>=p.x&&tx<p.x+p.size&&tz>=p.z&&tz<p.z+p.size)continue;
    if(tz>=p.z+p.size&&tx>=p.x-1&&tx<=p.x+p.size)continue; // keep the front approach clear
    const a=tiles[key(tx,tz)];if(!a.h||a.b||a.u||a.f||a.c)continue;
    const ring=Math.max(tx<p.x?p.x-tx:tx>=p.x+p.size?tx-p.x-p.size+1:0,tz<p.z?p.z-tz:tz>=p.z+p.size?tz-p.z-p.size+1:0);
    if(a.t==='path'&&!a.o){if(ring===2)paved.push(key(tx,tz));continue}
    if(a.t!=='grass'||!['','tree','flower','bamboo','rock','sakura','maple','hydrangea','pine','iris','camellia','holotree','holoflower'].includes(a.o))continue;
    (ring===1?ring1:ring2).push(key(tx,tz));
  }
  // Paving one cell at a time: paving another shrine's blocked front can turn it into a dead-end entrance, so check.
  for(const k of ring1){const old={...tiles[k]};tiles[k].t='path';tiles[k].o='';delete tiles[k].v;if(!allShrinesReachable(tiles))tiles[k]=old}
  const pick=k=>{const a=tiles[k];a.o=outer[Math.floor(R()*outer.length)];if(a.o.endsWith('shop'))a.v=Math.floor(R()*14);else delete a.v};
  const chosen=ring2.filter(()=>R()<.85);
  for(const k of chosen)pick(k);
  let placed=chosen.length;
  if(!allShrinesReachable(tiles)){
  // Something blocked a path: rebuild the outer ring piece by piece, skipping pieces that would cut a route.
    for(const k of chosen){tiles[k]={...backup[k]}}
    placed=0;for(const k of chosen){const old={...tiles[k]};pick(k);if(allShrinesReachable(tiles))placed++;else tiles[k]=old}
  }
  // Shrines dropped into the paved plaza: build on some paving too, one piece at a time so no route is cut.
  for(let n=0;placed<6&&n<paved.length&&n<12;n++){const k=paved[(n*7)%paved.length],old={...tiles[k]};if(tiles[k].o)continue;tiles[k].t='grass';pick(k);if(allShrinesReachable(tiles))placed++;else tiles[k]=old}
  if((family==='urban'||family==='cyber')&&R()<.75)harbor(tiles,p,family);
  return ring1.length+placed>0;
}
// City districts get a harbour on the nearest coast (v168): 港口 with a ferry for 都市, 空港 with a flying ferry for 未來都市.
function harbor(tiles,p,family){
  const kind=family==='cyber'?'skyport':'harbor';if(tiles.some(a=>a.o===kind))return false;
  const cx=p.x+(p.size-1)/2,cz=p.z+(p.size-1)/2,list=[];
  for(let i=0;i<441;i++){const a=tiles[i];if(!a.h||a.f||a.t!=='grass'||!['','tree','flower','bamboo','rock','sakura','maple','pine','hydrangea'].includes(a.o))continue;const x=i%N,z=Math.floor(i/N);if(!NB.some(([dx,dz])=>valid(x+dx,z+dz)&&!tiles[key(x+dx,z+dz)].h))continue;const d=Math.hypot(x-cx,z-cz);if(d>9)continue;list.push({i,d})}
  list.sort((a,b)=>a.d-b.d);
  for(const {i} of list.slice(0,8)){const old={...tiles[i]};tiles[i].o=kind;delete tiles[i].v;if(allShrinesReachable(tiles))return true;tiles[i]=old}
  return false;
}
// Generation-ticket shrine: a 2×2–4×4 spot of grass (natural trees, flowers and rocks are cleared; a one-level
// step is levelled) with a walkable cell in front, still reachable from the landing.
// An added wonder receives a small, real local landform without replacing the island.
function wonderDistrict(tiles,p,family,R,protectedCells=new Set()){
  const realm=WONDER_REALM[family];
  if(!realm)return null;
  const shape=WONDER_LIKE[realm]||realm,variant=Math.floor(R()*3),feature=WONDER_FEATURES[realm][variant],cells=[];
  const initialSpawn=spawn(tiles),initialWalk=initialSpawn<0?0:distances(graph(tiles),initialSpawn).size;
  const cy=p.z+(p.size-1)/2,cx=p.x+(p.size-1)/2;
  for(let z=p.z-2;z<=p.z+p.size+1;z++)for(let x=p.x-2;x<=p.x+p.size+1;x++){
    if(!valid(x,z))continue;
    const i=key(x,z),a=tiles[i],dx=x-cx,dz=z-cy;
    // Only unoccupied, ordinary terrain. Never touch paid cells, paths, bridges, water,
    // other shrines or the front approach.
    if(protectedCells.has(i)||!a.h||a.o||a.t!=='grass'||a.b||a.f||a.u||a.c||a.l||a.hs||a.sc||a.cy||a.r||a.fireUntil)continue;
    if(z>=p.z+p.size&&x>=p.x-1&&x<=p.x+p.size)continue;
    if(NB.some(([ox,oz])=>valid(x+ox,z+oz)&&['shrine','shrine_part'].includes(tiles[key(x+ox,z+oz)].o)&&!(x+ox>=p.x&&x+ox<p.x+p.size&&z+oz>=p.z&&z+oz<p.z+p.size)))continue;
    cells.push({i,dx,dz,score:R()});
  }
  cells.sort((a,b)=>a.score-b.score);
  let changed=0;const cap=Math.min(14,cells.length);
  for(const {i,dx,dz,score} of cells.slice(0,cap)){
    const a=tiles[i],old={...a},r=R(),h=a.h;
    if(shape==='aegean'){
      if(variant===2&&dx>0&&r<.40){a.t='water';a.h=Math.max(1,h-1)}
      else if(variant!==2&&dz<0&&r<.6){a.h=Math.min(7,h+1);a.o='rock';a.v=84}
      else{a.o=r<.64?'tree':'flower';a.v=a.o==='tree'?(variant===1?82:81):83}
    }else if(shape==='desert'){
      if(variant===0&&dx>0&&r<.5){a.t='water';a.h=Math.max(1,h-1)}
      else if(variant===1){a.h=Math.max(1,Math.min(7,h+(Math.round(dx+dz)%2?1:-1)));if(r<.26){a.o='rock';a.v=82}}
      else if(variant===2&&dz<0){a.h=Math.min(7,h+1);a.o='rock';a.v=84}
      else{a.o=r<.52?'tree':'flower';a.v=a.o==='tree'?81:83}
    }else if(shape==='rainforest'){
      if(variant<2&&dx>0&&r<.5){a.t='water';a.h=Math.max(1,Math.min(7,p.h-Math.max(0,Math.round(dz+1))))}
      else{if(variant===2&&dz<0)a.h=Math.min(7,h+1);a.o=r<.76?'tree':'flower';a.v=a.o==='tree'?81:83}
    }else{
      if(variant===2&&dx>0&&r<.45){a.t='water';a.h=Math.max(1,h-1)}
      else{if(variant!==2&&r<.6)a.h=Math.min(7,h+1);a.o=r<.7?'rock':'flower';a.v=a.o==='rock'?(variant===1?84:82):83}
    }
    const sp=spawn(tiles);if(sp<0||!allShrinesReachable(tiles)||distances(graph(tiles),sp).size<Math.max(2,Math.floor(initialWalk*.9))){tiles[i]=old;continue}
    changed++;
  }
  return {feature,changed};
}
// v231: a 九份山城 island takes no exotic temple, and an island with an exotic temple takes no 九份 shrine or old-street houses.
function exoticBan(island){const t=island.tiles||[],jiufen=island.theme==='jiufen'||t.some(a=>a?.complex?.family==='jiufen'||a?.complex?.family==='kirizaka')||t.filter(a=>a?.o==='jfhouse'||a?.o==='jflantern').length>=3,exotic=Object.values(WONDER_REALM).includes(island.terrain)||t.some(a=>WONDER_FAMILIES.includes(a?.complex?.family));return [...(jiufen?WONDER_FAMILIES:[]),...(exotic?['jiufen']:[])]}
// v283 更換神社: the 神社生成券 no longer adds a shrine; it rebuilds the island's original shrine (the one not bought later)
// in place, as a different shrine of the same size picked from the families that size allows on this island. The shrine
// keeps its spot, its lore seed and type (so the same 主神 roster draw), its staff and its fortune slips; only the building
// and the name change. Shrines bound to their terrain (seabed, sky, volcano, the wonder temples…) cannot be swapped alone.
const TIED_FAMILIES=new Set(['seabed','sky','stellar','alien','peak','volcano',...WONDER_FAMILIES]);
function mainShrine(island,bought=new Set()){const list=shrineAnchors(island).filter(i=>!bought.has(i));return list.length?list.sort((a,b)=>(island.tiles[b].complex?.size||0)-(island.tiles[a].complex?.size||0)||a-b)[0]:-1}
function isJiufenIsland(island){const t=island.tiles||[];return island.theme==='jiufen'||t.some(a=>a?.complex?.family==='jiufen'||a?.complex?.family==='kirizaka')||t.filter(a=>a?.o==='jfhouse'||a?.o==='jflantern').length>=3}
function replaceChoices(island,root){const c=island.tiles[root]?.complex;if(!c||TIED_FAMILIES.has(c.family)||!EXPAND_FAMILIES[c.size])return [];const ban=exoticBan(island),list=(familiesFor(c.size,island.theme==='city')||[]).filter(([k])=>k!==c.family&&!ban.includes(k)&&!TIED_FAMILIES.has(k));
  // v284: on a 九份 island the 霧燈坂神社 can also come (sizes 3 and 4), and is likelier than any single other style.
  if(isJiufenIsland(island)&&c.size>=3&&c.family!=='kirizaka'&&island.theme!=='city')list.push(['kirizaka',8]);return list}
function replaceInfo(island,bought=new Set()){if(!island)return null;const i=mainShrine(island,bought);if(i<0)return {ok:false,reason:'找不到原本的神社'};const a=island.tiles[i],list=replaceChoices(island,i);return {i,name:a.lore?.name||'神社',family:a.complex?.family||'',size:a.complex?.size||0,ok:list.length>0,choices:list.length,reason:list.length?'':TIED_FAMILIES.has(a.complex?.family)?'這座島的主神社和地形連在一起（例如海底、天空、火山或異域神殿），不能單獨更換；可以改用「重置島嶼」。':'這座神社的規模沒有其他樣式可以替換；可以改用「重置島嶼」。'}}
function replaceShrine(island,seed,bought=new Set(),force=null){
  const g=clone(island),root=mainShrine(g,bought);ensure(root>=0,'找不到原本的神社');
  const a=g.tiles[root],c=a.complex,list=replaceChoices(g,root),info=replaceInfo(g,bought);
  ensure(list.length,info.reason||'這座神社不能更換');
  const R=seedRandom(seed);let family=force&&list.some(([k])=>k===force)?force:null;
  if(!family){let r=R()*list.reduce((n,[,w])=>n+w,0);family=list[list.length-1][0];for(const [k,w] of list){r-=w;if(r<0){family=k;break}}}
  const lore=a.lore||{type:'plain',seed,g:2},residents=a.residents||[],fortunes=a.fortunes,oldName=lore.name||'神社',from=c.family;
  const i=shrine(g.tiles,c.x,c.z,c.size,family,Number.isInteger(lore.seed)?lore.seed:seed);
  ensure(i===root,'神社位置不符');
  const b=g.tiles[i];b.lore={...lore,name:b.lore.name};delete b.lore.kami;b.residents=residents;if(fortunes)b.fortunes=fortunes;
  return {island:g,shrine:i,family,from,oldName,name:b.lore.name};
}
function expandIsland(island,seed,force=null,protectedCells=new Set()){const g=clone(island),R=seedRandom(seed),city=island.theme==='city',landOnly=force==='land',ban=exoticBan(island);if(landOnly)force=null;if(force==='seabed'){const at=seabedShrine(g.tiles,R,seed);if(at>=0){seaMetro(g.tiles,R);return {island:g,shrine:at,family:'seabed'}}ensure(force!=='seabed','找不到適合海底神社的海域')}const choices=[],natural=new Set(['','tree','flower','bamboo','rock','sakura','maple','hydrangea','pine','iris','camellia','holotree','holoflower']),sp=spawn(g.tiles),reach=sp<0?new Map():distances(graph(g.tiles),sp);for(const step of [1,2]){for(const size of [4,3,2])for(let z=1;z<=19-size;z++)for(let x=1;x<=19-size;x++){let lo=9,hi=0,objs=0,ok=true;const count={};for(let dz=0;dz<size&&ok;dz++)for(let dx=0;dx<size;dx++){const cellId=key(x+dx,z+dz),a=g.tiles[cellId];if(protectedCells.has(cellId)||!a.h||!['grass','rice'].includes(a.t)||!natural.has(a.o)){ok=false;break}lo=Math.min(lo,a.h);hi=Math.max(hi,a.h);count[a.h]=(count[a.h]||0)+1;if(a.o||a.t==='rice')objs++}if(!ok||hi-lo>step)continue;const h=hi-lo===2?lo+1:(count[hi]||0)>(count[lo]||0)?hi:lo;const fronts=Array.from({length:size},(_,j)=>key(x+j,z+size)).filter(k=>{const a=g.tiles[k];return a.h===h&&['','flower','torii','firefly'].includes(a.o)&&['grass','path'].includes(a.t)});if(!fronts.length)continue;choices.push({x,z,size,h,cost:objs*.6+(hi-lo)*size+R()*2+(fronts.some(k=>reach.has(k))?0:50)})}if(choices.length)break}ensure(choices.length,'沒有足夠連續空地；請先清理空間');const sizes=[4,3,2].filter(n=>choices.some(c=>c.size===n)),sw={4:.45,3:.35,2:.2};let roll=R()*sizes.reduce((n,k)=>n+sw[k],0),first=sizes[sizes.length-1];for(const k of sizes){roll-=sw[k];if(roll<0){first=k;break}}const ordered=[first,...sizes.filter(k=>k!==first)].flatMap(k=>choices.filter(c=>c.size===k).sort((a,b)=>a.cost-b.cost)).slice(0,landOnly?600:300);for(const p of ordered){if(force&&!EXPAND_FAMILIES[p.size].some(([k])=>k===force))continue;if(!force&&!familiesFor(p.size,city).filter(([k])=>!ban.includes(k)).length)continue;const family=force||pickFamily(p.size,R,city,ban);const candidate=clone(g);for(let dz=0;dz<p.size;dz++)for(let dx=0;dx<p.size;dx++)candidate.tiles[key(p.x+dx,p.z+dz)].h=p.h;const i=shrine(candidate.tiles,p.x,p.z,p.size,family,seed);if(allShrinesReachable(candidate.tiles)){district(candidate.tiles,p,family,R);if(!landOnly){const local=wonderDistrict(candidate.tiles,p,family,R,protectedCells);if(local){candidate.tiles[i].complex.landform=local.feature;candidate.tiles[i].complex.localRealm=true}}return {island:candidate,shrine:i,family}}}ensure(false,'找不到連通既有參道的神社空地')}
// v182: fire damage never changes a shrine footprint or a walkable node.
const FIRE_SECONDS=45, FIRE_CHANCE=24, FIRE_COOLDOWN=30000;
const FIRE_OBJECTS=new Set(['shimekazari','takoage','springCouplet','firecracker','skyLantern','rabbitLantern','redLantern','ginkgo','willow','sunflower','lavender','reeds','cosmos','omamori','ramen','koinobori','takeakari','kadomatsu','windmill','tree','pine','bamboo','sakura','maple','hydrangea','camellia','iris','bench','ema','stall','pagoda','teahouse','jfhouse','castle','waterwheel','kagura','yuya','ashiyu','scarecrow','wisteria','xmastree','xtree_snow','xtree_pink','xtree_gold','xtree_shrine','xtree_giant','xwreath','xsleigh','xgingerbread','giftbox','jflantern']);
function fireEligible(a){return !!a&&a.h>0&&!a.u&&!a.b&&!a.c&&!a.l&&!a.r&&a.t!=='water'&&FIRE_OBJECTS.has(a.o)}
function fireBurning(a){return fireEligible(a)&&Number.isFinite(a.fireUntil)&&a.fireUntil>0}
function fireSettle(island,now){const burned=[];for(let i=0;i<(island?.tiles?.length||0);i++){const a=island.tiles[i];if(!Object.hasOwn(a,'fireUntil'))continue;if(!fireBurning(a)){delete a.fireUntil;continue}if(a.fireUntil<=now){a.o='charred';delete a.fireUntil;delete a.v;delete a.d;burned.push(i)}}return burned}
function fireStart(island,i,now,roll){const a=island?.tiles?.[i];if(!Number.isInteger(i)||!fireEligible(a)||fireBurning(a)||roll>=FIRE_CHANCE||island.tiles.filter(fireBurning).length>=2)return false;a.fireUntil=now+FIRE_SECONDS*1000;return true}
function fireExtinguish(island,i,now){const a=island?.tiles?.[i];if(!Number.isInteger(i)||!fireBurning(a)||a.fireUntil<=now)return false;delete a.fireUntil;return true}
function fireTag(island){return (island?.tiles||[]).flatMap((a,i)=>fireBurning(a)?[i+':'+a.fireUntil]:a.o==='charred'?[i+':c']:[]).join(',')}

// v365: the harbour and the skyport of a city can be taken up and put down again. A block faces one of four ways: a.d quarter turns.
Object.assign(items,{harbor:'都市港口',skyport:'空中渡口'});
const FIXED=new Set(['raise','path','grass','water','rice','pier','harbor','skyport']);
function turnable(o){return !!o&&Object.hasOwn(items,o)&&!FIXED.has(o)}
function face(a,d){const n=Number.isInteger(d)&&turnable(a.o)?(d%4+4)%4:0;if(n)a.d=n;else delete a.d;return n}
function turnBlock(island,i,d){ensure(Number.isInteger(i)&&i>=0&&i<441,'無效地格');ensure(Number.isInteger(d)&&d>=0&&d<4,'方向不符');const g=clone(island),a=g.tiles[i];ensure(!fireBurning(a),'請先撲滅火災');ensure(turnable(a.o),'這個不能換方向');face(a,d);return g}
const byTheSea=(t,i)=>{const x=i%N,z=Math.floor(i/N);return [[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>{const X=x+u,Z=z+v;return X<0||Z<0||X>=N||Z>=N||!t[Z*N+X].h})};
function place(island,inventory,tool,i,dir=0){ensure(Number.isInteger(i)&&i>=0&&i<441,'無效地格');ensure(tool==='erase'||Object.hasOwn(items,tool),'此工具未在雲端版開放');const g=clone(island),inv={...inventory},a=g.tiles[i];ensure(!fireBurning(a),'請先撲滅火災');ensure(!['shrine','shrine_part'].includes(a.o),'神社為永久建築，不能拆除或直接改建');ensure(a.o!=='homecore','本島核心不能拆除；要收起來，請到「島嶼」裡的本島核心。');ensure(!a.l,'熔岩流過的地方無法施工');if(tool==='erase'){ensure(a.o!==''||a.t!=='grass'&&!a.b&&!a.u&&!a.c,'此處已清空');const over=FLOORS.has(a.o)&&a.t==='path';a.o='';a.t=over||a.b||a.u||a.c?'path':'grass';delete a.v;delete a.d;return {island:g,inventory:inv}}ensure(!a.b&&!a.u&&!a.c,a.u?'海底隧道只能通行，不能放置物塊':a.c?'崖壁石階只能通行，不能放置物塊':'橋面只能通行，不能放置物塊');ensure(!(a.r&&tool==='raise'&&railStop(g.tiles,i)),'海上列車在這裡停靠，車站前後不能升地');ensure(!(a.ur&&tool==='raise'),'海底列車經過這裡，不能升地');ensure((inv[tool]||0)>0,'物塊不足，請至信仰商店抽取');if(tool==='raise'){ensure(!a.o&&a.h<8,'只能升高空地');a.h++}else if(['grass','water','path','rice'].includes(tool)){ensure(a.h>0&&!a.o,'請先準備空地');a.t=tool}else{ensure(a.h>0&&!a.o&&['grass','path'].includes(a.t),'需要乾燥空地');ensure(tool!=='harbor'||byTheSea(g.tiles,i),'都市港口要蓋在海邊');a.o=tool;face(a,dir);if(tool.endsWith('shop'))a.v=i%14}inv[tool]--;ensure(allShrinesReachable(g.tiles),'此操作會封閉既有神社參道');return {island:g,inventory:inv}}
// v270 抽取獎項擴充. One draw (r 0–100):
//  普通物塊 ×3 27 · 連島橋段 7 · 島嶼核心碎片 5 · 信仰錦囊 4 · 精良物塊 ×3 12.4 · 生靈碎片 7 · (稀有以上 ↓)
//  稀有物塊 ×2 19 · 神職碎片 4 · 白銀生成券碎片 4.5 · 黃金生成券碎片 2 · 神社生成券 1.5 · 完整生靈 0.6
//  極稀有物塊 2.5 · (保底 ↓) 超級稀有物塊 1 · 完整神職 0.8 · 白銀生成券 0.7 · 黃金生成券 0.4 · 傳說物塊 0.5 · 神話聖獸 0.1
// The order counts: everything from 'rare' on is 稀有 or better, everything from 'legend' on 超級稀有 or better.
// v214 連島橋段: ready-made segments of the bridges that join a satellite island to the shrine island. Kept with the shards as link_<kind>.
const LINK_DRAW=[['p',30,3,'普通'],['b',30,3,'普通'],['s',17,2,'精良'],['r',15,2,'精良'],['g',8,1,'極稀有']];
const SILVER_SHARDS=6,GOLD_SHARDS=8;
// 信仰錦囊: a pouch of faith, [amount, weight, rarity]
const FAITH_POUCH=[[15,40,'普通'],[30,30,'普通'],[60,18,'精良'],[120,9,'稀有'],[300,3,'極稀有']];
const DRAW_TABLE=[['common',27],['link',7],['core',5],['faith',4],['fine',12.4],['petShard',7],['rare',19],['staffShard',4],['silverShard',4.5],['goldShard',2],['ticket',1.5],['pet',.6],['epic',2.5],['legend',1],['staff',.8],['silver',.7],['gold',.4],['tale',.5],['myth',.1]];
// v271 保底: the 60th draw without a result of 超級稀有 or better is always one (block, staff member, silver or gold ticket, tale or beast, by
// their usual weights). v368: and the 300th draw without a 神話 is a 神話 (myth.js counts).
const PITY=60,DRAW_LEGEND_FROM=DRAW_TABLE.slice(0,DRAW_TABLE.findIndex(e=>e[0]==='legend')).reduce((n,e)=>n+e[1],0);
const DRAW_RARE_FROM=DRAW_TABLE.slice(0,DRAW_TABLE.findIndex(e=>e[0]==='rare')).reduce((n,e)=>n+e[1],0);
function drawSlot(r){for(const [k,w] of DRAW_TABLE){if(r<w)return k;r-=w}return 'common'}
function draw(inv,random,shards={staff:0,pet:0},minRare=false,legend=false,myth=false,owned=null,batch=null){
  const r=legend?DRAW_LEGEND_FROM+random()*(100-DRAW_LEGEND_FROM):minRare?DRAW_RARE_FROM+random()*(100-DRAW_RARE_FROM):random()*100,pickFrom=list=>list[Math.floor(random()*list.length)],slot=myth?'myth':drawSlot(r),sh={...shards},same={inventory:{...inv},shards:sh};
  if(slot==='link'){let x=random()*100,pick=LINK_DRAW[0];for(const e of LINK_DRAW){x-=e[1];if(x<0){pick=e;break}}const key='link_'+pick[0];sh[key]=(sh[key]||0)+pick[2];return {...same,kind:'link',item:key,quantity:pick[2],rarity:pick[3]}}
  if(slot==='core'){sh.core=(sh.core||0)+1;return {...same,kind:'coreShard',item:'coreShard',quantity:1,rarity:'精良'}} // v206 島嶼核心碎片
  if(slot==='petShard'){sh.pet=(sh.pet||0)+1;return {...same,kind:'petShard',item:'petShard',quantity:1,rarity:'精良'}}
  if(slot==='staffShard'){sh.staff=(sh.staff||0)+1;return {...same,kind:'staffShard',item:'staffShard',quantity:1,rarity:'極稀有'}}
  if(slot==='faith'){const x=FAITH_POUCH[FAITH_POUCH.length-1];let y=random()*FAITH_POUCH.reduce((n,e)=>n+e[1],0),pick=x;for(const e of FAITH_POUCH){y-=e[1];if(y<0){pick=e;break}}return {...same,kind:'faith',item:'faith',quantity:pick[0],rarity:pick[2]}}
  if(slot==='silverShard'||slot==='goldShard'){sh[slot]=(sh[slot]||0)+1;return {...same,kind:'ticketShard',item:slot,quantity:1,rarity:slot==='goldShard'?'極稀有':'稀有'}}
  if(slot==='ticket')return {...same,kind:'ticket',item:'ticket',quantity:1,rarity:'極稀有'};
  if(slot==='silver'||slot==='gold')return {...same,kind:'ticket',item:slot,quantity:1,rarity:'超級稀有'};
  if(slot==='staff')return {...same,kind:'staff',item:pickWeighted(STAFF_SHARD_ROLES,random),quantity:1,rarity:'超級稀有'};
  if(slot==='pet'){const kinds=Object.keys(PETS);return {...same,kind:'pet',item:pickFrom(kinds),quantity:1,rarity:'稀有'}}
  const one=(item,quantity,rarity)=>({inventory:{...inv,[item]:(inv[item]||0)+quantity},shards:sh,kind:'item',item,quantity,rarity});
  // One selection per slot. No reroll of rarity, wear chance or pity. Keep repeated entries as weights.
  const choose=(list,collected)=>{
    const fresh=collected?list.filter(k=>!collected.has(k)):list;
    const pool=fresh.length?fresh:list, unseen=batch?.seen.size?pool.filter(k=>!batch.seen.has(k)):pool;
    return pickFrom(unseen.length?unseen:pool);
  };
  const block=list=>{
    const item=choose(list);
    if(!batch?.themes.has(item))return item;
    const missing=list.filter(k=>THEME_KEYS.includes(k)&&!batch.themes.has(k));
    return missing.length?pickFrom(missing):item;
  };
  if(slot==='fine'){const item=block([...FINE]);return one(item,FLOORS.has(item)?FLOOR_DRAW:3,'精良')}
  if(slot==='myth')return one(choose(pools[5].items,owned),1,'神話');
  if(slot==='tale')return one(choose(pools[4].items,batch?.tales),1,'傳說');
  const tier={common:0,rare:1,epic:2,legend:3}[slot]??0;
  if(tier<3&&random()<WEAR_CHANCE[tier])return {...same,kind:'wear',item:rollWear(tier,random,batch?.wardrobe,batch?.seen),quantity:1,rarity:RARITY[tier]};
  const item=block(tier?pools[tier].items:PLAIN);return one(item,FLOORS.has(item)?FLOOR_DRAW:[3,2,1,1][tier],RARITY[tier]);
}

// ---------- Shrine staff (神職人員) and pets (小動物) ----------
// Staff live in a shrine's `residents` list (the client draws them there). Time stationed raises their level;
// each produces faith per hour, collectable, accruing up to 24 hours. Pets live in island.pets and are just cute.
const STAFF={monk:{name:'遊方和尚',price:300,rate:.5},miko:{name:'巫女',price:400,rate:.6},negi:{name:'禰宜',price:500,rate:.7},onmyoji:{name:'陰陽師',price:650,rate:.8},guji:{name:'宮司',price:800,rate:.9},kagura:{name:'神樂舞女',price:450,rate:.65},gagaku:{name:'雅樂師',price:550,rate:.72},yamabushi:{name:'山伏',price:600,rate:.75},kitsune:{name:'狐巫女',price:900,rate:1},saio:{name:'齋王',price:1000,rate:1.05}};
const STAFF_LEVEL_HOURS=[0,6,24,72,168],STAFF_LEVEL_BONUS=[1,1.3,1.6,2,2.5],STAFF_ACCRUE_HOURS=24,STAFF_SHARDS=5;
const STAFF_SHARD_ROLES=[['miko',28],['negi',17],['monk',12],['kagura',11],['gagaku',9],['yamabushi',9],['onmyoji',7],['guji',4],['kitsune',2],['saio',1]];
const PETS={cat:'神社貓',rabbit:'野兔',fox:'白狐',deer:'小鹿',bird:'麻雀',butterfly:'蝴蝶',frog:'青蛙',koi:'錦鯉'};
const PET_PRICE=80,PET_CAP=12,PET_SHARDS=3;
const PET_NAMES={cat:['墨丸','小福','三色','炭糰','花捲'],rabbit:['糯米','月糰','小雪','栗子','麻糬'],fox:['白露','銀尾','小稻','雪丸','狐月'],deer:['小森','木葉','青苔','楓芽','鹿鳴'],bird:['小羽','栗羽','風鈴','啾丸','晨光'],butterfly:['花羽','金翅','薄霞','春光','彩翼'],frog:['青豆','雨丸','碧珠','小荷','露珠'],koi:['紅玉','金波','雪錦','丹霞','錦太']};
const SURNAMES=['月城','朝倉','藤原','水瀨','白石','神代','九條','葛城','若宮','橘','久遠','花山','篠宮','鳴海','御影','天野'];
const GIVEN={miko:['小春','紗月','千鶴','鈴音','柚葉','雪乃','琴葉','美緒','結衣','綾音'],guji:['宗一','清彥','正臣','道真','重光','義隆'],negi:['蓮','悠真','颯太','修','誠','湊'],onmyoji:['晴明','夜鷹','星司','月詠','玄真'],monk:['空海','了然','慧明','玄覺','雲水','覺遠'],kagura:['千早','舞','鈴華','弥生','巴','桜子','楓','神楽'],gagaku:['奏','律','雅人','篁','笙太','詠'],yamabushi:['大峰','羽黒','英彥','剛覺','嶺雲','鐵心'],kitsune:['玉藻','葛葉','白銀','小稻','紅葉','狐月'],saio:['齋子','媛','弥榮','朝霧','白妙']};
const shrineAnchors=island=>island.tiles.flatMap((a,i)=>a.o==='shrine'?[i]:[]);
const staffCapacity=a=>Math.min(5,(a.complex?.size||1)+1);
// v281 一位一種立繪: every staff member is given one portrait of her role (r.look) when she arrives — different from her
// colleagues of the same role for as long as the role still has an unused portrait — and keeps it for good.
// The numbers are how many portraits the client has for each role (STAFF_PORTRAITS in island.html).
const STAFF_LOOKS={miko:6,kagura:4,kitsune:4,saio:4,negi:3,gagaku:4,yamabushi:4,monk:5,onmyoji:6,guji:5};
function pickLook(island,role,seed,skip){
  const n=STAFF_LOOKS[role]||1,used=new Array(n).fill(0);
  for(const i of shrineAnchors(island))for(const r of island.tiles[i].residents||[])if(r!==skip&&r.role===role&&Number.isInteger(r.look))used[((r.look%n)+n)%n]++;
  const low=Math.min(...used),free=[];for(let k=0;k<n;k++)if(used[k]===low)free.push(k);
  return free[Math.abs(Math.floor(Number(seed)||0))%free.length];
}
function normalizeStaff(island,now){
  if(!island)return false;let changed=false;
  if(!Array.isArray(island.pets)){island.pets=[];changed=true}
  for(const i of shrineAnchors(island)){const a=island.tiles[i];if(!Array.isArray(a.residents)){a.residents=[];changed=true}for(const r of a.residents){if(!Number.isFinite(r.since)){r.since=now;r.xp=0;r.lastCollect=now;r.carry=0;changed=true}}}
  for(const i of shrineAnchors(island))for(const r of island.tiles[i].residents){const n=STAFF_LOOKS[r.role]||1;if(!Number.isInteger(r.look)||r.look<0||r.look>=n){r.look=pickLook(island,r.role,r.seed,r);changed=true}}
  return changed;
}
function staffNames(island){return new Set(shrineAnchors(island).flatMap(i=>island.tiles[i].residents||[]).map(r=>r.name))}
function freeShrine(island){let best=-1,room=0;const sea=i=>island.tiles[i].complex?.family==='seabed',all=shrineAnchors(island),land=all.filter(i=>!sea(i)&&staffCapacity(island.tiles[i])>(island.tiles[i].residents||[]).length);for(const i of land.length?land:all.filter(sea)){const a=island.tiles[i],free=staffCapacity(a)-(a.residents||[]).length;if(free>room){room=free;best=i}}return best}
function addStaff(island,role,seed,now){
  ensure(Object.hasOwn(STAFF,role),'沒有這種神職');
  const at=freeShrine(island);ensure(at>=0,'神社人手已滿；用生成券增建神社可容納更多神職');
  const used=staffNames(island),R=seedRandom(seed);let name='';
  for(let k=0;k<40&&(!name||used.has(name));k++){const g=GIVEN[role][Math.floor(R()*GIVEN[role].length)];name=['monk','yamabushi','kitsune'].includes(role)?g:SURNAMES[Math.floor(R()*SURNAMES.length)]+g}
  if(used.has(name))name+='・'+(used.size+1);
  const r={id:'st-'+seed.toString(36),seed,role,name,since:now,xp:0,lastCollect:now,carry:0,look:pickLook(island,role,seed)};
  island.tiles[at].residents.push(r);
  return {...r,shrine:island.tiles[at].lore?.name||'神社'};
}
function addPet(island,kind,seed){
  ensure(Object.hasOwn(PETS,kind),'沒有這種小動物');
  ensure(island.pets.length<PET_CAP,'島上的小動物已滿 '+PET_CAP+' 隻');
  const names=PET_NAMES[kind],used=new Set(island.pets.map(p=>p.name));let name=names[seed%names.length];
  for(let k=1;used.has(name)&&k<names.length;k++)name=names[(seed+k)%names.length];
  if(used.has(name))name+='・'+(island.pets.length+1);
  const pet={id:'pet-'+seed.toString(36),kind,name,seed};island.pets.push(pet);return pet;
}
function staffLevel(r,now){const h=Math.max(0,(r.xp||0)+(now-r.since))/3600000;let level=1;for(let k=1;k<STAFF_LEVEL_HOURS.length;k++)if(h>=STAFF_LEVEL_HOURS[k])level=k+1;return {level,hours:h,next:STAFF_LEVEL_HOURS[level]??null}}
// v273 好感度: talking to a staff member once a day raises her bond. Each bond level adds 5% to what she produces.
const BOND_AT=[0,3,7,14,30],BOND_BONUS=.05,BOND_NAMES=['初識','熟識','信賴','親近','心意相通'];
function bondLevel(r){const b=r.bond||0;let lv=1;for(let k=1;k<BOND_AT.length;k++)if(b>=BOND_AT[k])lv=k+1;return lv}
function staffRate(r,now){return STAFF[r.role].rate*STAFF_LEVEL_BONUS[staffLevel(r,now).level-1]*(1+BOND_BONUS*(bondLevel(r)-1))}
function staffPending(r,now){const h=Math.min(STAFF_ACCRUE_HOURS,Math.max(0,(now-r.lastCollect)/3600000));return (r.carry||0)+h*staffRate(r,now)}
function staffView(island,now){
  if(!island)return [];
  return shrineAnchors(island).flatMap(i=>(island.tiles[i].residents||[]).filter(r=>Number.isFinite(r.since)).map(r=>{const lv=staffLevel(r,now);const bl=bondLevel(r);return {id:r.id,name:r.name,role:r.role,look:r.look||0,roleName:STAFF[r.role]?.name||r.role,shrine:island.tiles[i].lore?.name||'神社',bond:r.bond||0,bondLevel:bl,bondName:BOND_NAMES[bl-1],bondNext:BOND_AT[bl]??null,canTalk:r.talkDay!==day(now),level:lv.level,hours:Math.round(lv.hours*10)/10,nextLevelHours:lv.next,perHour:Math.round(staffRate(r,now)*100)/100,pending:Math.floor(staffPending(r,now)),full:(now-r.lastCollect)>=STAFF_ACCRUE_HOURS*3600000}}));
}
// One talk a day per staff member: bond +1. Like 熟練度, a new bond level counts for the whole uncollected window.
function staffTalk(island,id,now){
  const today=day(now),out=[];
  for(const i of shrineAnchors(island))for(const r of island.tiles[i].residents||[]){
    if(!Number.isFinite(r.since)||(id&&r.id!==id)||r.talkDay===today)continue;
    const before=bondLevel(r);r.bond=(r.bond||0)+1;r.talkDay=today;const lv=bondLevel(r);
    out.push({id:r.id,name:r.name,role:r.role,look:r.look||0,bond:r.bond,level:lv,levelName:BOND_NAMES[lv-1],up:lv>before,next:BOND_AT[lv]??null});
  }
  return out;
}
function dismissStaff(island,id,now){
  ensure(typeof id==='string'&&id.length>0,'請選擇要解聘的神職');
  let match;
  for(const i of shrineAnchors(island)){
    const list=island.tiles[i].residents||[];
    for(const [index,r] of list.entries()){
      if(r.id!==id||!Number.isFinite(r.since))continue;
      ensure(!match,'神職資料重複，無法確認解聘對象');
      match={list,index,r};
    }
  }
  ensure(match,'找不到這位神職，請重新載入島嶼');
  const {list,index,r}=match,pending=Math.floor(staffPending(r,now));
  list.splice(index,1);
  return {id,name:r.name,role:r.role,pending};
}
function collectStaff(island,now){let total=0;for(const i of shrineAnchors(island))for(const r of island.tiles[i].residents||[]){if(!Number.isFinite(r.since))continue;const v=staffPending(r,now),n=Math.floor(v);total+=n;r.carry=v-n;r.lastCollect=now}return total}
function pickWeighted(list,random){let r=random()*list.reduce((n,[,w])=>n+w,0);for(const [k,w] of list){r-=w;if(r<0)return k}return list[0][0]}

// ---------- Auto placement (自動放置) ----------
// Places up to `count` blocks of one kind at sensible spots. Same rules as a manual placement; never blocks a
// route to any shrine or a shrine entrance, and keeps the largest free shrine spot so generation tickets still fit.
const WALKABLE_OBJECTS=new Set(['flower','firefly','torii','pier',...FLOORS]);
function spotSize(t){for(const size of [4,3,2])for(let z=2;z<=18-size;z++)for(let x=2;x<=18-size;x++){const h=t[key(x,z)].h;if(!h)continue;let ok=true;for(let dz=0;dz<size&&ok;dz++)for(let dx=0;dx<size;dx++){const a=t[key(x+dx,z+dz)];if(a.h!==h||a.t!=='grass'||a.o){ok=false;break}}if(ok&&Array.from({length:size},(_,j)=>t[key(x+j,z+size)]).some(a=>a.h===h&&['','flower','torii'].includes(a.o)&&['grass','path'].includes(a.t)))return size}return 0}
function autoPlace(island,inventory,tool,count,seed,opts={}){
  ensure(Object.hasOwn(items,tool)&&tool!=='grass','這種物塊請手動放置');
  ensure(Number.isInteger(count)&&count>0&&(inventory[tool]||0)>=count,'物塊不足，請至信仰商店抽取');
  const g=opts.inPlace?island:clone(island),t=g.tiles,inv={...inventory},R=seedRandom(seed);
  const terrainTool=['raise','path','water','rice'].includes(tool);
  const blocking=tool==='raise'||tool==='water'||tool==='rice'||(!terrainTool&&!WALKABLE_OBJECTS.has(tool));
  const ctx=opts.ctx||(()=>{const anchors=t.flatMap((a,i)=>a.o==='shrine'?[i]:[]),gr=graph(t),entry=new Set(anchors.flatMap(i=>entrances(t,gr,i))),start=spawn(t),cheb0=(i,j)=>Math.max(Math.abs(i%N-j%N),Math.abs(Math.floor(i/N)-Math.floor(j/N)));return {anchors,entry,start,nearShrine:t.map((_,i)=>anchors.length?Math.min(...anchors.map(k=>cheb0(i,k))):99)}})();
  if(opts.ctxOut)opts.ctxOut.ctx=ctx;
  const {anchors,entry,start,nearShrine}=ctx;
  const cheb=(i,j)=>Math.max(Math.abs(i%N-j%N),Math.abs(Math.floor(i/N)-Math.floor(j/N)));
  const around=(i,r)=>{const out=[],x=i%N,z=Math.floor(i/N);for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++)if((dx||dz)&&valid(x+dx,z+dz))out.push(key(x+dx,z+dz));return out};
  const side=(i,fn)=>{const x=i%N,z=Math.floor(i/N);let n=0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(valid(x+dx,z+dz)&&fn(t[key(x+dx,z+dz)]))n++;return n};
  const eligible=i=>{const a=t[i];if(!a.h||a.o||a.b||a.u||a.c||i===start)return false;if(tool==='torii')return a.t==='path';if(tool==='path')return a.t==='grass';if(FLOORS.has(tool))return ['grass','path'].includes(a.t);if(entry.has(i))return false;if(tool==='raise')return a.t==='grass'&&a.h<8;return a.t==='grass'};
  const score=i=>{
    const a=t[i],j=R()*.6,path=side(i,b=>b.t==='path'),water=side(i,b=>b.h>0&&b.t==='water'&&!b.l),sea=side(i,b=>!b.h),near=nearShrine[i],count=(r,fn)=>around(i,r).filter(k=>fn(t[k])).length;
    if(FLOORS.has(tool))return j+side(i,b=>b.o===tool&&b.h===a.h)*2.2+(a.t==='path'?1.6:0)+path*.9+(near<=5?.8:0)-side(i,b=>FLOORS.has(b.o)&&b.o!==tool)*.3;
    switch(tool){
      case 'tree':case 'bamboo':return j+count(2,b=>b.o==='tree'||b.o==='bamboo')*.5+(a.h>2?.6:0)-(near<=2?3:0)-path*.3;
      case 'flower':return j+path*.8+(near<=4?1:0)+water*.3;
      case 'stonewall':return j+side(i,b=>b.o==='stonewall'&&b.h===a.h)*4+path*1.8+(near<=5?1:0)+water*.35;
      case 'holotree':return j+path*.5+count(2,b=>['cybercity','cybershop','holosign'].includes(b.o))*.4+(a.cy?1:0)-(count(1,b=>b.o==='holotree')?.8:0)-(near<=1?3:0);
      case 'holoflower':return j+path*.8+(near<=4?.8:0)+(a.cy?1:0);
      case 'holosign':return path?j+2+count(2,b=>['cybercity','cybershop'].includes(b.o))*.6+(a.cy?1:0)-(count(3,b=>b.o==='holosign')?2.5:0)-(near<=1?2:0):-1;
      case 'lamp':case 'jizo':case 'fox':case 'basin':return path?j+2+(near<=4?2:0)-(count(1,b=>b.o===tool)?1.5:0):-1;
      case 'saisen':return path&&near<=4?j+4-near*.5-(count(3,b=>b.o==='saisen')?3:0):-1;
      case 'sakura':case 'maple':return j+path*.7+count(2,b=>['tree','sakura','maple'].includes(b.o))*.3-(near<=1?3:0);
      case 'hydrangea':return j+path*.9+water*.6+(near<=4?.6:0);
      case 'bench':return path?j+1.5+count(2,b=>['sakura','maple','tree'].includes(b.o))*.5-(count(2,b=>b.o==='bench')?2:0):-1;
      case 'ema':case 'bell':return path&&near<=5?j+3-near*.4-(count(3,b=>b.o===tool)?3:0):-1;
      case 'jfhouse':return path?j+2+side(i,b=>b.o==='jfhouse')*.8+(a.h>2?.6:0)-(near<=1?3:0):-1;
      case 'jfstall':return path?j+1.8+count(1,b=>b.o==='jfhouse'||b.o==='teahouse')*.6+(near<=5?.6:0)-(count(1,b=>b.o==='jfstall')>1?2:0):-1;
      case 'jflantern':return path?j+1.5+count(1,b=>b.o==='jfhouse'||b.o==='teahouse')*.9-(count(1,b=>b.o==='jflantern')?1.5:0):-1;
      case 'chochin':return path?j+2+(near<=5?1:0)-(count(1,b=>b.o==='chochin')?1.5:0):-1;
      case 'kappaSpring':return j+water*2+sea+path*.8-(near<=1?1:0);
      case 'onsen':return j+count(2,b=>b.hs||['onsen','yuya','ashiyu'].includes(b.o))*.9+(a.h>3?.4:0)+path*.3-(near<=1?2:0);
      case 'yuya':return path?j+2+count(2,b=>b.hs||b.o==='onsen')*1.2-(count(3,b=>b.o==='yuya')?3:0)-(near<=1?2:0):-1;
      case 'ashiyu':return path?j+1.8+count(2,b=>b.hs||b.o==='onsen'||b.o==='yuya')*.8-(count(2,b=>b.o==='ashiyu')?2:0):-1;
      case 'tenguFan':return j+path*1.3+Math.min(a.h,5)*.45+(near<=4?1:0);
      case 'well':return j+water*.8+path*.8-(count(4,b=>b.o==='well')?3:0)-(near<=1?2:0);
      case 'stall':return path?j+1.5+count(2,b=>b.o==='stall')*.8-(near<=1?2:0):-1;
      case 'pagoda':case 'teahouse':return j+(near>=2&&near<=6?2:0)+path*.6+(a.h>2?.5:0)-(count(4,b=>b.o===tool)?4:0);
      case 'xmastree':case 'xtree_snow':case 'xtree_pink':case 'xtree_gold':case 'xtree_shrine':case 'xtree_giant':return j+(path?2:0)+(near<=5?2:0)-(count(3,b=>XTREES.has(b.o))?3:0);
      case 'xarch':return path?j+2+(near<=6?1:0)-(count(3,b=>b.o==='xarch')?3:0):-1;
      case 'xwreath':case 'xcandle':case 'xglobe':return j+(path?1.5:0)+count(2,b=>XTREES.has(b.o))*1.2-(count(1,b=>b.o===tool)?1:0);
      case 'xsleigh':case 'xgingerbread':case 'xsanta':case 'xpenguin':return j+count(3,b=>XTREES.has(b.o))*1.5+path*.4-(count(2,b=>b.o===tool)?2:0);
      case 'pine':return j+(a.h>2?.8:0)+count(2,b=>b.o==='rock')*.4+path*.3-(near<=1?3:0);
      case 'iris':return j+water*1.4+side(i,b=>b.t==='rice')*.6+path*.2;
      case 'camellia':return j+path*.8+(near<=4?.8:0);
      case 'komainu':return path&&near<=3?j+4-near-(count(2,b=>b.o==='komainu')>=2?3:0):-1;
      case 'daruma':case 'maneki':case 'tanuki':return path?j+1.5+count(2,b=>['stall','teahouse','shop'].includes(b.o))*.8-(count(2,b=>b.o===tool)?1.5:0):-1;
      case 'bonfire':return path?j+1.5+(near<=4?1.5:0)-(count(3,b=>b.o==='bonfire')?2.5:0):-1;
      case 'scarecrow':return j+side(i,b=>b.t==='rice')*2-(count(3,b=>b.o==='scarecrow')?3:0);
      case 'wisteria':case 'windbell':return path?j+2+(near<=5?.8:0)-(count(2,b=>b.o===tool)?2:0):-1;
      case 'zen':return j+(near>=2&&near<=5?2:0)+count(1,b=>b.o==='zen')*.6-(path?.2:0);
      case 'castle':return j+(a.h>=3?2:0)+(near>=3?1:0)-(count(5,b=>b.o==='castle')?5:0);
      case 'waterwheel':return (water||sea)&&!side(i,b=>b.l)?j+3+water*1.5+sea*.5-(count(3,b=>b.o==='waterwheel')?3:0):-1;
      case 'kagura':return near>=2&&near<=4?j+3+path*.5-(count(4,b=>b.o==='kagura')?4:0):-1;
      case 'snowman':case 'giftbox':case 'candycane':case 'reindeer':return j+count(2,b=>XTREES.has(b.o))*2+path*.5-(count(1,b=>b.o===tool)?1:0);
      case 'torii':return j+(near<=5?3-near*.4:0)-(count(2,b=>b.o==='torii')?3:0);
      case 'rock':return j+count(1,b=>b.h>a.h)*.5+(a.h>2?.5:0);
      case 'firefly':return j+water+side(i,b=>b.t==='rice')*.6+count(2,b=>b.o==='tree')*.2;
      case 'pier':case 'harbor':return sea?j+2+sea:-1;
      case 'city':case 'cybercity':case 'shop':case 'cybershop':return j+count(2,b=>['city','cybercity','shop','cybershop'].includes(b.o))*.7+path*.5-(near<=2?2:0);
      case 'path':return path?j+(path===1?2:.5)+(near<=5?.5:0):-1;
      case 'water':return j+water*1.5-(path?.5:0)-(near<=2?2:0);
      case 'rice':return j+side(i,b=>b.t==='rice')*1.2+water*.8-(near<=2?2:0);
      case 'raise':return j+count(1,b=>b.h>a.h)*.6-(path?1:0)-(near<=2?3:0)+(a.h>2?.4:0);
    }
    return j;
  };
  const apply=i=>{const a=t[i];if(tool==='raise')a.h++;else if(terrainTool)a.t=tool;else{a.o=tool;face(a,opts.dir);if(tool.endsWith('shop'))a.v=i%14}};
  const reach=()=>{const g2=graph(t);if(!g2.nodes.has(start))return false;const d=distances(g2,start);if(opts.minWalk&&d.size<opts.minWalk)return false;return anchors.every(k=>entrances(t,g2,k).some(j=>d.has(j)))};
  const keep=spotSize(t),placed=[];
  if(opts.batch){ // score once, place a whole batch, verify once; fall back to one-by-one if the batch breaks a rule
    const cand=[];for(let i=0;i<t.length;i++)if(eligible(i)){const sc=score(i);if(sc>=0)cand.push([sc,i])}
    cand.sort((a,b)=>b[0]-a[0]);const spread=!['tree','bamboo','flower','rice','water','raise','path','city','cybercity','shop','cybershop'].includes(tool),chosen=[];
    for(const [,i] of cand){if(chosen.length>=count)break;if(spread&&chosen.some(k=>cheb(i,k)<=1))continue;chosen.push(i)}
    const before=chosen.map(i=>({...t[i]}));for(const i of chosen)apply(i);
    if((!blocking||reach())&&(!keep||spotSize(t)>=keep)){inv[tool]-=chosen.length;return {island:g,inventory:inv,placed:chosen}}
    chosen.forEach((i,k)=>{t[i]=before[k]});
  }
  for(let n=0;n<count;n++){
    const cand=[];for(let i=0;i<t.length;i++)if(eligible(i)){const sc=score(i);if(sc>=0)cand.push([sc,i])}
    cand.sort((a,b)=>b[0]-a[0]);
    let done=false;
    for(const [,i] of cand.slice(0,14)){
      const before={...t[i]};apply(i);
      if((blocking&&!reach())||(keep&&spotSize(t)<keep)){t[i]=before;continue}
      placed.push(i);inv[tool]--;done=true;break;
    }
    if(!done)break;
  }
  return {island:g,inventory:inv,placed};
}

// ---------- Fortune slips (籤詩) written by the island owner ----------
const FORTUNE_GRADES=['大吉','吉','中吉','小吉','半吉','末吉','末小吉','凶'],FORTUNE_MAX=8,FORTUNE_TITLE=12,FORTUNE_TEXT=80;
const cleanText=(v,max)=>Array.from(String(v??'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028\u2029\u2060\ufeff]/g,' ').replace(/\s+/g,' ').trim()).slice(0,max).join('');
function setFortunes(island,i,list){
  const a=island.tiles[i];ensure(Number.isInteger(i)&&a?.o==='shrine','無效神社');
  ensure(Array.isArray(list)&&list.length<=FORTUNE_MAX,'籤詩最多 '+FORTUNE_MAX+' 支');
  const out=list.map(f=>({grade:FORTUNE_GRADES.includes(f?.grade)?f.grade:'吉',title:cleanText(f?.title,FORTUNE_TITLE),text:cleanText(f?.text,FORTUNE_TEXT)}));
  ensure(out.every(f=>f.title&&f.text),'每支籤都需要標題和內容');
  if(out.length)a.fortunes=out;else delete a.fortunes;
  return out;
}
function addFaith(p,n){p.faith=Math.min(MAX_FAITH,p.faith+n)}
function day(now){return new Date(now+8*3600000).toISOString().slice(0,10)}
function resetDay(p,now){const d=day(now);if(p.rewardDay!==d){p.rewardDay=d;p.earnedToday=0;p.selfPrayed=false;p.visitedToday=[]}}
// fx / hostFx: wardrobe set effects of the worshipper and of the shrine's owner. Set bonuses do not count toward the daily cap.
function rewards(player,owner,self,now,fx={},hostFx={}){resetDay(player,now);const cap=100+(fx.cap||0);if(self){ensure(!player.selfPrayed,'今日已領取自己神社的信仰值');ensure(player.earnedToday+10<=cap,'今日獎勵已達上限');player.selfPrayed=true;addFaith(player,10);player.earnedToday+=10;const bonus=(fx.worship||0)+(fx.self||0);addFaith(player,bonus);return {visitor:10+bonus,owner:0,bonus}}resetDay(owner,now);ensure(!player.visitedToday.includes(owner.uid),'今日已領取這位好友的參拜獎勵');ensure(player.earnedToday+20<=cap,'今日獎勵已達上限');player.visitedToday.push(owner.uid);addFaith(player,20);player.earnedToday+=20;const bonus=(fx.worship||0)+(fx.visit||0);addFaith(player,bonus);const n=Math.min(15,Math.max(0,100+(hostFx.cap||0)-owner.earnedToday));addFaith(owner,n);owner.earnedToday+=n;const hostBonus=hostFx.host||0;addFaith(owner,hostBonus);return {visitor:20+bonus,owner:n+hostBonus,bonus,hostBonus}}
export {FINE,KEPT,LOW,TOP,turnable,turnBlock,FLOORS,nextEvent,railStop,JF_STALLS,JF_HOUSE_STYLES,buildAlienIsland,ALIEN_CHANCE,STELLAR_CHANCE,FIRE_SECONDS,FIRE_CHANCE,FIRE_COOLDOWN,fireEligible,fireBurning,fireSettle,fireStart,fireExtinguish,fireTag,pools,seaMetro,seabedMetroLegacy,futureCity,futureLegacy,onsenApproachRoutes,onsenScenery,buildSeabedIsland,SEABED_CHANCE,buildPeaksIsland,seabedShrine,seaRail,seaStacks,cityStreets,SHAPE_NAMES,FEATURE_NAMES,NATURE_THEMES,CITY_FAMILIES,buildSkyIsland,SKY_CHANCE,EVENTS,activeEvent,eventDraw,day,makeGoldIsland,buildIsland,TIERS,SHAPES,SILVER_FAMILIES,GRAND_FAMILIES,WONDER_FAMILIES,START_FAMILIES,goldDressPlan,goldDress,GOLD_FAMILIES,setFortunes,FORTUNE_GRADES,autoPlace,spotSize,TERRAINS,STAFF,STAFF_LEVEL_HOURS,STAFF_LEVEL_BONUS,STAFF_ACCRUE_HOURS,replaceShrine,replaceInfo,mainShrine,TIED_FAMILIES,STAFF_SHARDS,STAFF_SHARD_ROLES,BOND_AT,BOND_BONUS,BOND_NAMES,bondLevel,staffTalk,STAFF_LOOKS,pickLook,SILVER_SHARDS,GOLD_SHARDS,DRAW_TABLE,PITY,FAITH_POUCH,PETS,PET_PRICE,PET_CAP,PET_SHARDS,normalizeStaff,addStaff,addPet,staffLevel,staffView,collectStaff,dismissStaff,freeShrine,shrineAnchors,pickWeighted,N,key,valid,items,COST_DRAW,COST_GENERATE,START_THEMES,EXPAND_FAMILIES,DISTRICTS,district,pickFamily,ensure,clone,seedRandom,makeIsland,expandIsland,place,draw,graph,entrances,distances,spawn,allShrinesReachable,rewards};
