// src/chainStores.js
// 地域×チェーン店舗データ（熊本市内・近郊の主要店舗のみ、網羅ではない）
// areaKey: chuo(中央区) higashi(東区) nishi(西区) kita(北区) minami(南区)
//          uki(宇城・宇土・松橋) kikuchi(菊池・合志・大津・菊陽・光の森) yatsushiro(八代・天草・県南)
// 出典は stores-sources.md 参照（2026-12-16確認）。存在が確認できた店舗のみ掲載。
// デニーズは熊本県内に店舗がないため掲載なし（自由入力にフォールバック）。

export const CHAIN_STORES = [
  // スターバックス
  { chain: 'starbucks', name: 'スターバックス サクラマチ熊本店', areaKey: 'chuo', address: '熊本市中央区桜町3-10' },
  { chain: 'starbucks', name: 'スターバックス 熊本New-S店', areaKey: 'chuo', address: '熊本市中央区上通町2-2' },
  { chain: 'starbucks', name: 'スターバックス 蔦屋書店熊本三年坂店', areaKey: 'chuo', address: '熊本市中央区安政町1-2' },
  { chain: 'starbucks', name: 'スターバックス 熊本帯山店', areaKey: 'chuo', address: '熊本市中央区帯山9-2-5' },
  { chain: 'starbucks', name: 'スターバックス 熊本インターチェンジ店', areaKey: 'higashi', address: '熊本市東区神園1-1-6' },
  { chain: 'starbucks', name: 'スターバックス 熊本益城インターチェンジ店', areaKey: 'higashi', address: '熊本市東区佐土原2-4-160' },
  { chain: 'starbucks', name: 'スターバックス アミュプラザくまもと店', areaKey: 'nishi', address: '熊本市西区春日3-15-26' },
  { chain: 'starbucks', name: 'スターバックス 熊本駅店', areaKey: 'nishi', address: '熊本市西区春日3-15-30' },
  { chain: 'starbucks', name: 'スターバックス 熊本清水店', areaKey: 'kita', address: '熊本市北区高平2-25-39' },
  { chain: 'starbucks', name: 'スターバックス 熊本ゆめタウン光の森店', areaKey: 'kikuchi', address: '菊陽町光の森7-39-1' },
  { chain: 'starbucks', name: 'スターバックス 熊本菊陽店', areaKey: 'kikuchi', address: '菊陽町津久礼2541-1' },
  { chain: 'starbucks', name: 'スターバックス 八代北の丸店', areaKey: 'yatsushiro', address: '八代市北の丸町1-19' },
  // コメダ珈琲
  { chain: 'komeda', name: 'コメダ珈琲店 熊本下通店', areaKey: 'chuo', address: '熊本市中央区下通1-10-1' },
  { chain: 'komeda', name: 'コメダ珈琲店 熊本桜木店', areaKey: 'higashi', address: '熊本市東区桜木6-7-1' },
  { chain: 'komeda', name: 'コメダ珈琲店 イオンタウン田崎店', areaKey: 'nishi', address: '熊本市西区田崎町380' },
  { chain: 'komeda', name: 'コメダ珈琲店 熊本大窪店', areaKey: 'kita', address: '熊本市北区大窪2-10-8' },
  { chain: 'komeda', name: 'コメダ珈琲店 熊本合志店', areaKey: 'kikuchi', address: '合志市幾久富1909-807' },
  { chain: 'komeda', name: 'コメダ珈琲店 熊本菊池店', areaKey: 'kikuchi', address: '菊池市北宮334-1' },
  { chain: 'komeda', name: 'コメダ珈琲店 ゆめタウン八代店', areaKey: 'yatsushiro', address: '八代市建馬町3-27' },
  // 星乃珈琲
  { chain: 'hoshino', name: '星乃珈琲店 熊本下通店', areaKey: 'chuo', address: '熊本市中央区下通1-5-15' },
  { chain: 'hoshino', name: '星乃珈琲店 熊本白山通り店', areaKey: 'chuo', address: '熊本市中央区菅原町1-23' },
  { chain: 'hoshino', name: '星乃珈琲店 熊本近見店', areaKey: 'minami', address: '熊本市南区近見7-1-33' },
  { chain: 'hoshino', name: '星乃珈琲店 熊本光の森店', areaKey: 'kikuchi', address: '菊陽町光の森2-4-1' },
  { chain: 'hoshino', name: '星乃珈琲店 きらら松橋店', areaKey: 'uki', address: '宇城市松橋町きらら1-1-2' },
  { chain: 'hoshino', name: '星乃珈琲店 八代西片店', areaKey: 'yatsushiro', address: '八代市西片町2083' },
  // ドトール
  { chain: 'doutor', name: 'ドトール 熊本下通り店', areaKey: 'chuo', address: '熊本市中央区手取本町4-7' },
  { chain: 'doutor', name: 'ドトール 熊本上通り店', areaKey: 'chuo', address: '熊本市中央区上通町4-18' },
  { chain: 'doutor', name: 'ドトール サクラマチクマモト店', areaKey: 'chuo', address: '熊本市中央区桜町3-10' },
  { chain: 'doutor', name: 'ドトール珈琲店 アミュプラザくまもと店', areaKey: 'nishi', address: '熊本市西区春日3-15-26' },
  // タリーズ
  { chain: 'tullys', name: 'タリーズ ゆめタウンはません店', areaKey: 'minami', address: '熊本市南区田井島1-2-1' },
  { chain: 'tullys', name: 'タリーズ &TEA ゆめタウン光の森店', areaKey: 'kikuchi', address: '菊陽町光の森7-39-1' },
  // マクドナルド
  { chain: 'mcdonalds', name: 'マクドナルド 熊本下通店', areaKey: 'chuo', address: '熊本市中央区手取本町5-17' },
  { chain: 'mcdonalds', name: 'マクドナルド 熊本新市街店', areaKey: 'chuo', address: '熊本市中央区新市街6-10' },
  { chain: 'mcdonalds', name: 'マクドナルド 白山通り店', areaKey: 'chuo', address: '熊本市中央区九品寺5-11-2' },
  { chain: 'mcdonalds', name: 'マクドナルド 熊本平成大通り店', areaKey: 'chuo', address: '熊本市中央区平成3-257' },
  { chain: 'mcdonalds', name: 'マクドナルド 熊本東バイパス店', areaKey: 'higashi', address: '熊本市東区新南部6-1-55' },
  { chain: 'mcdonalds', name: 'マクドナルド 健軍店', areaKey: 'higashi', address: '熊本市東区健軍3-9-1' },
  { chain: 'mcdonalds', name: 'マクドナルド 熊本日赤通り店', areaKey: 'higashi', address: '熊本市東区長嶺南4-1-25' },
  { chain: 'mcdonalds', name: 'マクドナルド 浜線バイパス店', areaKey: 'higashi', address: '熊本市東区画図町重富555-1' },
  { chain: 'mcdonalds', name: 'マクドナルド 北熊本店', areaKey: 'kita', address: '熊本市北区室園町3-36' },
  // ケンタッキー
  { chain: 'kfc', name: 'ケンタッキー 熊本東バイパス店', areaKey: 'higashi', address: '熊本市東区下南部3-1-15' },
  { chain: 'kfc', name: 'ケンタッキー 熊本健軍店', areaKey: 'higashi', address: '熊本市東区新生1-1-16' },
  { chain: 'kfc', name: 'ケンタッキー 熊本植木店', areaKey: 'kita', address: '熊本市北区植木町滴水35-9' },
  { chain: 'kfc', name: 'ケンタッキー 熊本近見店', areaKey: 'minami', address: '熊本市南区近見9-1-13' },
  { chain: 'kfc', name: 'ケンタッキー 熊本富合店', areaKey: 'minami', address: '熊本市南区富合町田尻164-1' },
  // モスバーガー
  { chain: 'mos', name: 'モスバーガー 熊本三年坂通店', areaKey: 'chuo', address: '熊本市中央区安政町5-8' },
  { chain: 'mos', name: 'モスバーガー 長嶺日赤通り店', areaKey: 'higashi', address: '熊本市東区長嶺南4-2-10' },
  { chain: 'mos', name: 'モスバーガー 田崎店', areaKey: 'nishi', address: '熊本市西区上代2-1-7' },
  { chain: 'mos', name: 'モスバーガー 菊陽店', areaKey: 'kikuchi', address: '菊陽町久保田2821-9' },
  { chain: 'mos', name: 'モスバーガー ゆめモール合志店', areaKey: 'kikuchi', address: '合志市合生東沖野4048-2' },
  { chain: 'mos', name: 'モスバーガー 松橋店', areaKey: 'uki', address: '宇城市松橋町松橋896-1' },
  // ミスタードーナツ
  { chain: 'mister_donut', name: 'ミスタードーナツ 熊本下通りショップ', areaKey: 'chuo', address: '熊本市中央区新市街6-6' },
  { chain: 'mister_donut', name: 'ミスタードーナツ ゆめマート大江ショップ', areaKey: 'chuo', address: '熊本市中央区大江3-2-40' },
  { chain: 'mister_donut', name: 'ミスタードーナツ 健軍ショップ', areaKey: 'higashi', address: '熊本市東区健軍3-51-16' },
  { chain: 'mister_donut', name: 'ミスタードーナツ 日赤通りショップ', areaKey: 'higashi', address: '熊本市東区長嶺南4-1-1' },
  { chain: 'mister_donut', name: 'ミスタードーナツ ゆめタウンサンピアンショップ', areaKey: 'higashi', address: '熊本市東区上南部2-2-2' },
  { chain: 'mister_donut', name: 'ミスタードーナツ JR熊本ショップ', areaKey: 'nishi', address: '熊本市西区春日3-15-30' },
  { chain: 'mister_donut', name: 'ミスタードーナツ 熊本清水バイパスショップ', areaKey: 'kita', address: '熊本市北区室園町2-26' },
  { chain: 'mister_donut', name: 'ミスタードーナツ ゆめタウンはませんショップ', areaKey: 'minami', address: '熊本市南区田井島1-2-1' },
  { chain: 'mister_donut', name: 'ミスタードーナツ イオン八代ショップ', areaKey: 'yatsushiro', address: '八代市沖町3987-3' },
  // ジョイフル
  { chain: 'joyfull', name: 'ジョイフル 黒髪店', areaKey: 'chuo', address: '熊本市中央区黒髪1-9-33' },
  { chain: 'joyfull', name: 'ジョイフル 熊本帯山店', areaKey: 'chuo', address: '熊本市中央区帯山9-952-210' },
  { chain: 'joyfull', name: 'ジョイフル 熊本御領店', areaKey: 'higashi', address: '熊本市東区御領2-722-1' },
  { chain: 'joyfull', name: 'ジョイフル 熊本東野店', areaKey: 'higashi', address: '熊本市東区秋津2-1783-1' },
  { chain: 'joyfull', name: 'ジョイフル 熊本浜線バイパス店', areaKey: 'higashi', address: '熊本市東区画図町重富823-1' },
  { chain: 'joyfull', name: 'ジョイフル 上熊本店', areaKey: 'nishi', address: '熊本市西区上熊本2-18-57' },
  { chain: 'joyfull', name: 'ジョイフル 植木店', areaKey: 'kita', address: '熊本市北区植木町鐙田1466-1' },
  { chain: 'joyfull', name: 'ジョイフル 熊本城南店', areaKey: 'minami', address: '熊本市南区城南町舞原451-3' },
  { chain: 'joyfull', name: 'ジョイフル 熊本西合志店', areaKey: 'kikuchi', address: '合志市御代志829-2' },
  { chain: 'joyfull', name: 'ジョイフル 熊本東大津店', areaKey: 'kikuchi', address: '大津町引水944-1' },
  { chain: 'joyfull', name: 'ジョイフル 松橋インター店', areaKey: 'uki', address: '宇城市松橋町浦川内186-7' },
  { chain: 'joyfull', name: 'ジョイフル 宇土住吉店', areaKey: 'uki', address: '宇土市住吉町2253-1' },
  { chain: 'joyfull', name: 'ジョイフル 八代店', areaKey: 'yatsushiro', address: '八代市出町6-3' },
  // ガスト
  { chain: 'gusto', name: 'ガスト 南熊本店', areaKey: 'chuo', address: '熊本市中央区南熊本3-10-17' },
  { chain: 'gusto', name: 'ガスト 熊本藤崎店', areaKey: 'chuo', address: '熊本市中央区北千反畑町1-23' },
  { chain: 'gusto', name: 'ガスト 熊本戸島店', areaKey: 'higashi', address: '熊本市東区戸島西4-2-53' },
  { chain: 'gusto', name: 'ガスト 熊本合志店', areaKey: 'kikuchi', address: '菊陽町杉並台2-11-1' },
  { chain: 'gusto', name: 'ガスト 熊本宇土店', areaKey: 'uki', address: '宇土市新松原町40-1' },
  { chain: 'gusto', name: 'ガスト 八代店', areaKey: 'yatsushiro', address: '八代市松江町112' },
  // サイゼリヤ
  { chain: 'saizeriya', name: 'サイゼリヤ 熊本下通店', areaKey: 'chuo', address: '熊本市中央区下通2-2-31' },
  { chain: 'saizeriya', name: 'サイゼリヤ ゆめタウンサンピアン店', areaKey: 'higashi', address: '熊本市東区上南部2-2-2' },
  { chain: 'saizeriya', name: 'サイゼリヤ イオンタウン西熊本', areaKey: 'minami', address: '熊本市南区上ノ郷2-16-1' },
  { chain: 'saizeriya', name: 'サイゼリヤ カリーノ菊陽', areaKey: 'kikuchi', address: '菊陽町津久礼2464' },
  { chain: 'saizeriya', name: 'サイゼリヤ 宇土シティモール', areaKey: 'uki', address: '宇土市善道寺町綾織95' },
  // ロイヤルホスト
  { chain: 'royal_host', name: 'ロイヤルホスト 南熊本店', areaKey: 'chuo', address: '熊本市中央区九品寺6-4-31' },
  { chain: 'royal_host', name: 'ロイヤルホスト 熊本インター店', areaKey: 'higashi', address: '熊本市東区保田窪本町10-62' },
  // びっくりドンキー
  { chain: 'bikkuri_donkey', name: 'びっくりドンキー 南熊本店', areaKey: 'chuo', address: '熊本市中央区九品寺6-9-42' },
  { chain: 'bikkuri_donkey', name: 'びっくりドンキー 熊本インター店', areaKey: 'higashi', address: '熊本市東区石原1-1-110' },
  // ココス
  { chain: 'cocos', name: 'ココス 熊本小峯店', areaKey: 'higashi', address: '熊本市東区小峯2-2-103' },
  { chain: 'cocos', name: 'ココス 熊本上代店', areaKey: 'nishi', address: '熊本市西区上代2-2-7' },
  { chain: 'cocos', name: 'ココス 八代店', areaKey: 'yatsushiro', address: '八代市松江町515-2' },
  // フードコート
  { chain: 'food_court', name: 'ゆめタウン光の森 フードコート（南館2F）', areaKey: 'kikuchi', address: '菊陽町光の森7-33-1' },
  { chain: 'food_court', name: 'ゆめタウンはません フードコート', areaKey: 'minami', address: '熊本市南区田井島1-2-1' },
  { chain: 'food_court', name: 'ゆめタウンサンピアン フードコート', areaKey: 'higashi', address: '熊本市東区上南部2-2-2' },
  // 2026-12-16拡充（公式店舗検索で存在確認、出典 stores-sources.md）
  { chain: 'starbucks', name: 'スターバックス 熊本シャワー通り店', areaKey: 'chuo', address: '熊本市中央区下通2-3-1' },
  { chain: 'starbucks', name: 'スターバックス 熊本大江店', areaKey: 'chuo', address: '熊本市中央区大江3-2-33' },
  { chain: 'starbucks', name: 'スターバックス ゆめタウンはません店', areaKey: 'minami', address: '熊本市南区田井島1-2-1' },
  { chain: 'starbucks', name: 'スターバックス TSUTAYA BOOKSTORE 菊陽店', areaKey: 'kikuchi', address: '菊陽町津久礼2746' },
  { chain: 'starbucks', name: 'スターバックス 熊本光の森ロードサイド店', areaKey: 'kikuchi', address: '菊陽町光の森3-22-2' },
  { chain: 'starbucks', name: 'スターバックス 北熊本サービスエリア（上り線）店（高速SA内）', areaKey: 'kita', address: '熊本市北区改寄町1199' },
  { chain: 'hoshino', name: '星乃珈琲店 熊本健軍店', areaKey: 'higashi', address: '熊本市東区若葉2-1-10' },
  { chain: 'doutor', name: 'ドトール 熊本医療センター店（病院内）', areaKey: 'chuo', address: '熊本市中央区二の丸1-5' },
  { chain: 'tullys', name: 'タリーズ 熊本大学病院店（病院内）', areaKey: 'chuo', address: '熊本市中央区本荘1-1-1' },
  { chain: 'tullys', name: 'タリーズ 阿蘇くまもと空港店（空港内）', areaKey: 'higashi', address: '益城町小谷1802-2' },
  { chain: 'mcdonalds', name: 'マクドナルド SAKURAMACHI熊本店', areaKey: 'chuo', address: '熊本市中央区桜町3-10' },
  { chain: 'mcdonalds', name: 'マクドナルド サンピアンゆめタウン店', areaKey: 'higashi', address: '熊本市東区上南部2-2-2' },
  { chain: 'mcdonalds', name: 'マクドナルド 益城熊本空港インター店', areaKey: 'higashi', address: '熊本市東区佐土原2-8-1' },
  { chain: 'mcdonalds', name: 'マクドナルド 上熊本店', areaKey: 'nishi', address: '熊本市西区上熊本2-8-36' },
  { chain: 'mcdonalds', name: 'マクドナルド アミュプラザくまもと店', areaKey: 'nishi', address: '熊本市西区春日3-15-26' },
  { chain: 'mcdonalds', name: 'マクドナルド 熊本城山店', areaKey: 'nishi', address: '熊本市西区上代10-12-10' },
  { chain: 'mcdonalds', name: 'マクドナルド はませんゆめタウン店', areaKey: 'minami', address: '熊本市南区田井島1-2-1' },
  { chain: 'mcdonalds', name: 'マクドナルド 3号線南高江店', areaKey: 'minami', address: '熊本市南区南高江1-13-11' },
  { chain: 'mcdonalds', name: 'マクドナルド 3号線植木店', areaKey: 'kita', address: '熊本市北区植木町植木100-1' },
  { chain: 'mcdonalds', name: 'マクドナルド 387御代志店', areaKey: 'kikuchi', address: '合志市須屋2659-13' },
  { chain: 'mcdonalds', name: 'マクドナルド 光の森ゆめタウン店', areaKey: 'kikuchi', address: '菊陽町光の森7-33-1' },
  { chain: 'mcdonalds', name: 'マクドナルド 菊陽光の森店', areaKey: 'kikuchi', address: '菊陽町光の森5-23-4' },
  { chain: 'mcdonalds', name: 'マクドナルド 菊陽バイパス店', areaKey: 'kikuchi', address: '菊陽町津久礼2433' },
  { chain: 'mcdonalds', name: 'マクドナルド 熊本大津店', areaKey: 'kikuchi', address: '大津町引水944-1' },
  { chain: 'mcdonalds', name: 'マクドナルド 325菊池店', areaKey: 'kikuchi', address: '菊池市大琳寺236-1' },
  { chain: 'mcdonalds', name: 'マクドナルド クロス21UTO店', areaKey: 'uki', address: '宇土市水町50-1' },
  { chain: 'mcdonalds', name: 'マクドナルド 松橋店', areaKey: 'uki', address: '宇城市松橋町松橋132-1' },
  { chain: 'mcdonalds', name: 'マクドナルド 3号線小川町店', areaKey: 'uki', address: '宇城市小川町河江折口331' },
  { chain: 'mcdonalds', name: 'マクドナルド 八代インター店', areaKey: 'yatsushiro', address: '八代市上片町1648' },
  { chain: 'mcdonalds', name: 'マクドナルド 八代松江店', areaKey: 'yatsushiro', address: '八代市松江町506' },
  { chain: 'kfc', name: 'ケンタッキー 清水バイパス店', areaKey: 'chuo', address: '熊本市中央区坪井6-19-8' },
  { chain: 'kfc', name: 'ケンタッキー ゆめタウン大江店', areaKey: 'chuo', address: '熊本市中央区大江3-2-40' },
  { chain: 'kfc', name: 'ケンタッキー 熊本水前寺店', areaKey: 'chuo', address: '熊本市中央区水前寺6-51-18' },
  { chain: 'kfc', name: 'ケンタッキー 熊本日赤通り店', areaKey: 'chuo', address: '熊本市中央区帯山9-952-21' },
  { chain: 'kfc', name: 'ケンタッキー イオンタウン田崎店', areaKey: 'nishi', address: '熊本市西区田崎町380' },
  { chain: 'kfc', name: 'ケンタッキー アミュプラザくまもと店', areaKey: 'nishi', address: '熊本市西区春日3-15-26' },
  { chain: 'kfc', name: 'ケンタッキー 熊本四方寄店', areaKey: 'kita', address: '熊本市北区四方寄町1658-1' },
  { chain: 'kfc', name: 'ケンタッキー 熊本浜線バイパス店', areaKey: 'minami', address: '熊本市南区出仲間9-6-40' },
  { chain: 'kfc', name: 'ケンタッキー 合志店', areaKey: 'kikuchi', address: '合志市合生4266-3' },
  { chain: 'kfc', name: 'ケンタッキー 光の森店', areaKey: 'kikuchi', address: '菊陽町光の森7-33-1' },
  { chain: 'kfc', name: 'ケンタッキー 熊本菊陽店', areaKey: 'kikuchi', address: '菊陽町津久礼2230-1' },
  { chain: 'kfc', name: 'ケンタッキー 熊本大津店', areaKey: 'kikuchi', address: '大津町室門出221' },
  { chain: 'kfc', name: 'ケンタッキー イオンモール宇城店', areaKey: 'uki', address: '宇城市小川町河江1-1' },
  { chain: 'kfc', name: 'ケンタッキー 八代松江店', areaKey: 'yatsushiro', address: '八代市松江町235-1' },
  { chain: 'kfc', name: 'ケンタッキー 八代旭中央通店', areaKey: 'yatsushiro', address: '八代市旭中央通9-5' },
  { chain: 'mos', name: 'モスバーガー 熊本東バイパス店', areaKey: 'chuo', address: '熊本市中央区帯山2-6-14' },
  { chain: 'mos', name: 'モスバーガー 熊本健軍店', areaKey: 'higashi', address: '熊本市東区花立1-4-13' },
  { chain: 'mos', name: 'モスバーガー JR熊本店', areaKey: 'nishi', address: '熊本市西区春日3-15-30' },
  { chain: 'mos', name: 'モスバーガー ゆめタウンはません店', areaKey: 'minami', address: '熊本市南区田井島1-2-1' },
  { chain: 'mos', name: 'モスバーガー 熊本近見店', areaKey: 'minami', address: '熊本市南区近見9-2-1' },
  { chain: 'mos', name: 'モスバーガー 熊本飛田バイパス店', areaKey: 'kita', address: '熊本市北区鶴羽田1-14-18' },
  { chain: 'mos', name: 'モスバーガー ハンズマン菊陽店', areaKey: 'kikuchi', address: '菊陽町津久礼2697-2' },
  { chain: 'mos', name: 'モスバーガー 八代あまがえ通り店', areaKey: 'yatsushiro', address: '八代市海士江町3351-1' },
  { chain: 'mister_donut', name: 'ミスタードーナツ サクラマチクマモトショップ', areaKey: 'chuo', address: '熊本市中央区桜町3-10' },
  { chain: 'mister_donut', name: 'ミスタードーナツ イオンタウン西熊本ショップ', areaKey: 'minami', address: '熊本市南区島町3-1-1' },
  { chain: 'mister_donut', name: 'ミスタードーナツ ゆめタウン光の森ショップ', areaKey: 'kikuchi', address: '菊陽町光の森7-33-1' },
  { chain: 'mister_donut', name: 'ミスタードーナツ 宇土シティショップ', areaKey: 'uki', address: '宇土市善道寺町綾織95' },
  { chain: 'joyfull', name: 'ジョイフル 熊本渡鹿店', areaKey: 'chuo', address: '熊本市中央区渡鹿4-8-63' },
  { chain: 'joyfull', name: 'ジョイフル 江津店', areaKey: 'higashi', address: '熊本市東区江津2-484' },
  { chain: 'joyfull', name: 'ジョイフル 秋津店', areaKey: 'higashi', address: '熊本市東区花立2-16-26' },
  { chain: 'joyfull', name: 'ジョイフル 熊本河内店', areaKey: 'nishi', address: '熊本市西区河内町白浜2292-1' },
  { chain: 'joyfull', name: 'ジョイフル 熊本新土河原店', areaKey: 'nishi', address: '熊本市西区新土河原1-2-53' },
  { chain: 'joyfull', name: 'ジョイフル 二本木店', areaKey: 'nishi', address: '熊本市西区二本木3-515-2' },
  { chain: 'joyfull', name: 'ジョイフル 武蔵ヶ丘店', areaKey: 'kita', address: '熊本市北区楡木4-1-3' },
  { chain: 'joyfull', name: 'ジョイフル 川尻店', areaKey: 'minami', address: '熊本市南区南高江6-12-18' },
  { chain: 'joyfull', name: 'ジョイフル 熊本合志北バイパスホテル内店（ホテル内）', areaKey: 'kikuchi', address: '合志市須屋675-1' },
  { chain: 'joyfull', name: 'ジョイフル 菊陽店', areaKey: 'kikuchi', address: '菊陽町津久礼2177-1' },
  { chain: 'joyfull', name: 'ジョイフル 大津店', areaKey: 'kikuchi', address: '菊陽町原水2927' },
  { chain: 'joyfull', name: 'ジョイフル 熊本大津店（ホテル内）', areaKey: 'kikuchi', address: '大津町引水810-1' },
  { chain: 'joyfull', name: 'ジョイフル 菊池店', areaKey: 'kikuchi', address: '菊池市隈府571-2' },
  { chain: 'joyfull', name: 'ジョイフル 熊本旭志店', areaKey: 'kikuchi', address: '菊池市旭志伊坂539-3' },
  { chain: 'joyfull', name: 'ジョイフル 松橋店', areaKey: 'uki', address: '宇城市不知火町御領199-1' },
  { chain: 'joyfull', name: 'ジョイフル 熊本不知火店', areaKey: 'uki', address: '宇城市不知火町高良357-1' },
  { chain: 'joyfull', name: 'ジョイフル 八代西片店', areaKey: 'yatsushiro', address: '八代市西片町1993-1' },
  { chain: 'joyfull', name: 'ジョイフル 南八代店', areaKey: 'yatsushiro', address: '八代市本野町2565-1' },
  { chain: 'royal_host', name: 'ロイヤルホスト 熊本空港店（空港内）', areaKey: 'higashi', address: '益城町小谷1802-2' },
  { chain: 'food_court', name: 'サクラマチ クマモト FOOD HALL（B1）', areaKey: 'chuo', address: '熊本市中央区桜町3-10' },
  { chain: 'food_court', name: 'アミュプラザくまもと うまかモンテラス（6Fフードコート）', areaKey: 'nishi', address: '熊本市西区春日3-15-26' },
  { chain: 'food_court', name: '宇土シティモール フードコート（1F）', areaKey: 'uki', address: '宇土市善道寺町綾織95' },
];

// エリアID（細分ID含む）→ areaKey の明示対応表
// 例: chuo_kurokami（中央区・黒髪）→ chuo、kumamoto_kita → kita
export const AREA_KEY_BY_ID = {
  chuo_kurokami: 'chuo',
  chuo_center: 'chuo',
  chuo: 'chuo',
  higashi: 'higashi',
  higashi_kengun: 'higashi',
  nishi: 'nishi',
  kumamoto_kita: 'kita',
  kita: 'kita',
  kumamoto_minami: 'minami',
  minami: 'minami',
  uki_ushiro: 'uki',
  uki: 'uki',
  kikuchi_koshi: 'kikuchi',
  kikuchi: 'kikuchi',
  yatsushiro_amaksa: 'yatsushiro',
  yatsushiro_amakusa: 'yatsushiro',
  yatsushiro: 'yatsushiro',
};

// 近隣エリア（選んだ地域の次に、近い順で表示する）
export const NEARBY_AREA_KEYS = {
  chuo: ['kita', 'higashi', 'nishi', 'minami'],
  higashi: ['chuo', 'kikuchi', 'minami', 'kita'],
  nishi: ['chuo', 'minami', 'kita'],
  kita: ['chuo', 'kikuchi', 'nishi', 'higashi'],
  minami: ['chuo', 'nishi', 'higashi', 'uki'],
  uki: ['minami', 'yatsushiro'],
  kikuchi: ['kita', 'higashi', 'chuo'],
  yatsushiro: ['uki', 'minami'],
};

// 既存エリアID・エリア名から areaKey を引く（demoDataのAREAS定義に依存しない）
export function areaKeyFromSearchArea(areaId, areaName) {
  const id = String(areaId || '').trim().toLowerCase();
  if (AREA_KEY_BY_ID[id]) return AREA_KEY_BY_ID[id];
  // 細分IDの接頭辞で判定（chuo_xxx / higashi_xxx など）
  const prefix = id.split(/[_-]/)[0];
  if (AREA_KEY_BY_ID[prefix]) return AREA_KEY_BY_ID[prefix];
  if (id.startsWith('kumamoto_kita')) return 'kita';
  if (id.startsWith('kumamoto_minami')) return 'minami';
  if (id.startsWith('kumamoto_chuo')) return 'chuo';
  if (id.startsWith('kumamoto_higashi')) return 'higashi';
  if (id.startsWith('kumamoto_nishi')) return 'nishi';

  const s = `${areaId || ''} ${areaName || ''}`;
  if (/宇城|宇土|松橋|uki/.test(s)) return 'uki';
  if (/菊池|合志|大津|菊陽|光の森|kikuchi|koshi/.test(s)) return 'kikuchi';
  if (/八代|天草|県南|yatsushiro|amaksa|amakusa/.test(s)) return 'yatsushiro';
  if (/北区|植木|龍田|清水|kita/.test(s)) return 'kita';
  if (/南区|富合|城南|川尻|minami/.test(s)) return 'minami';
  if (/西区|nishi/.test(s)) return 'nishi';
  if (/東区|健軍|higashi/.test(s)) return 'higashi';
  if (/中央区|黒髪|子飼|下通|上通|水前寺|chuo/.test(s)) return 'chuo';
  return null;
}

// 選んだ地域の店舗を先に、近隣地域の店舗を後に付けて返す
// 各店舗に nearby: true/false を付ける（近隣表示用）
export function filterChainStores(chainId, areaKey, options = {}) {
  if (!chainId || chainId === 'partner_cafe') return [];
  const includeNearby = options.includeNearby !== false;
  const stores = CHAIN_STORES.filter((s) => s.chain === chainId);
  if (!areaKey) return stores.map((s) => ({ ...s, nearby: false }));
  const own = stores
    .filter((s) => s.areaKey === areaKey)
    .map((s) => ({ ...s, nearby: false }));
  if (!includeNearby) return own;
  const nearby = (NEARBY_AREA_KEYS[areaKey] || []).flatMap((key) =>
    stores.filter((s) => s.areaKey === key).map((s) => ({ ...s, nearby: true }))
  );
  return [...own, ...nearby];
}
