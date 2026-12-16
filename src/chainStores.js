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
  { chain: 'starbucks', name: 'スターバックス 熊本益城インターチェンジ店', areaKey: 'higashi', address: '熊本市東区佐土原' },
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
  { chain: 'hoshino', name: '星乃珈琲店 熊本白山通り店', areaKey: 'chuo', address: '熊本市中央区白山通り' },
  { chain: 'hoshino', name: '星乃珈琲店 熊本近見店', areaKey: 'minami', address: '熊本市南区近見' },
  { chain: 'hoshino', name: '星乃珈琲店 熊本光の森店', areaKey: 'kikuchi', address: '菊陽町光の森' },
  { chain: 'hoshino', name: '星乃珈琲店 きらら松橋店', areaKey: 'uki', address: '宇城市松橋町' },
  { chain: 'hoshino', name: '星乃珈琲店 八代西片店', areaKey: 'yatsushiro', address: '八代市西片町' },
  // ドトール
  { chain: 'doutor', name: 'ドトール 熊本下通り店', areaKey: 'chuo', address: '熊本市中央区手取本町4-7' },
  { chain: 'doutor', name: 'ドトール 熊本上通り店', areaKey: 'chuo', address: '熊本市中央区上通町4-18' },
  { chain: 'doutor', name: 'ドトール サクラマチクマモト店', areaKey: 'chuo', address: '熊本市中央区桜町3-10' },
  { chain: 'doutor', name: 'ドトール珈琲店 アミュプラザくまもと店', areaKey: 'nishi', address: '熊本市西区春日3-15-26' },
  // タリーズ
  { chain: 'tullys', name: 'タリーズ ゆめタウンはません店', areaKey: 'minami', address: '熊本市南区田井島1-2-1' },
  { chain: 'tullys', name: 'タリーズ ゆめタウン光の森店', areaKey: 'kikuchi', address: '菊陽町光の森7-33-1' },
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
  { chain: 'mos', name: 'モスバーガー 熊本三年坂通店', areaKey: 'chuo', address: '熊本市中央区三年坂通り' },
  { chain: 'mos', name: 'モスバーガー 長嶺日赤通り店', areaKey: 'higashi', address: '熊本市東区長嶺' },
  { chain: 'mos', name: 'モスバーガー 田崎店', areaKey: 'nishi', address: '熊本市西区田崎' },
  { chain: 'mos', name: 'モスバーガー 菊陽店', areaKey: 'kikuchi', address: '菊陽町' },
  { chain: 'mos', name: 'モスバーガー ゆめモール合志店', areaKey: 'kikuchi', address: '合志市' },
  { chain: 'mos', name: 'モスバーガー 松橋店', areaKey: 'uki', address: '宇城市松橋町' },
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
  { chain: 'gusto', name: 'ガスト 熊本合志店', areaKey: 'kikuchi', address: '合志市須屋' },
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
];

// 既存エリアID・エリア名から areaKey を引く（demoDataのAREAS定義に依存しない）
export function areaKeyFromSearchArea(areaId, areaName) {
  const s = `${areaId || ''} ${areaName || ''}`;
  if (/宇城|宇土|松橋|uki/.test(s)) return 'uki';
  if (/菊池|合志|大津|菊陽|光の森|kikuchi|koshi/.test(s)) return 'kikuchi';
  if (/八代|天草|県南|yatsushiro|amaksa|amakusa/.test(s)) return 'yatsushiro';
  if (/北区|植木|龍田|清水|kita/.test(s)) return 'kita';
  if (/南区|富合|城南|川尻|minami/.test(s)) return 'minami';
  if (/西区|nishi/.test(s)) return 'nishi';
  if (/東区|健軍|higashi/.test(s)) return 'higashi';
  if (/中央区|黒髪|下通|chuo/.test(s)) return 'chuo';
  return null;
}

export function filterChainStores(chainId, areaKey) {
  if (!chainId || chainId === 'partner_cafe') return [];
  return CHAIN_STORES.filter(
    (s) => s.chain === chainId && (!areaKey || s.areaKey === areaKey)
  );
}
