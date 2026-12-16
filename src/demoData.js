// src/demoData.js
export const ROLE_OPTIONS = [
  { value: 'student', label: '受講生・保護者' },
  { value: 'tutor', label: '指導講師（大学生・社会人）' },
  { value: 'cafe', label: '提供カフェ店舗' },
];

export const REGISTER_AREA_OPTIONS = [
  '熊本市中央区（黒髪・子飼）',
  '熊本市中央区（通町筋・下通・上通・中心市街地）',
  '熊本市中央区（水前寺・帯山・九品寺・大江）',
  '熊本市東区（健軍・江津・長嶺・託麻）',
  '熊本市西区（熊本駅・田崎・上熊本）',
  '熊本市南区（平成・田迎・川尻・富合・城南）',
  '熊本市北区（武蔵ヶ丘・光の森周辺・植木）',
  '合志市・菊陽町・大津町（光の森・セミコン周辺）',
  '宇土市・宇城市・嘉島町・益城町',
  'その他（オンライン・その他エリア）',
];

export const DEFAULT_TERMS = {
  student: {
    title: '受講生・保護者 利用規約',
    sections: [
      {
        heading: '第1条（サービスの目的）',
        body: 'カフェスタ（Cafe De Study）は、学習支援・指導のマッチングおよび学習環境の案内を行うサービスです。',
      },
      {
        heading: '第2条（店舗利用時のマナー）',
        body: 'カフェ・飲食店等を利用する際は、各店舗のルールおよび注文マナーを守り、周囲のお客様に配慮して利用するものとします。',
      },
    ],
  },
  tutor: {
    title: '指導講師 利用規約',
    sections: [
      {
        heading: '第1条（指導責任）',
        body: '指導講師は受講生の学習目的に合わせ、誠実かつ安全に指導を行うものとします。',
      },
      {
        heading: '第2条（遵守事項）',
        body: '金銭の直接授受や規約に反する勧誘行為を禁止します。',
      },
    ],
  },
  cafe: {
    title: '提供カフェ店舗 利用規約',
    sections: [
      {
        heading: '第1条（店舗情報の掲載）',
        body: '登録された店舗情報は、カフェスタ上の提携店舗一覧・予約選択欄に表示されます。',
      },
      {
        heading: '第2条（営業・席提供）',
        body: '営業時間や混雑状況に応じた受け入れ条件に基づき、安心安全な学習スペースの提供に協力するものとします。',
      },
    ],
  },
};

export const AREAS = [
  { id: 'chuo_kurokami', name: '中央区・黒髪 / 子飼周辺', desc: '熊本大学・子飼商店街・竜田口エリア' },
  { id: 'chuo_shimotori', name: '中央区・下通 / 上通 / 水前寺', desc: '街なか・新水前寺駅・県庁周辺エリア' },
  { id: 'higashi_obiyama', name: '東区・帯山 / 健軍 / 託麻', desc: '国体道路・健軍電停・東バイパス周辺' },
  { id: 'kita_musashigaoka', name: '北区・武蔵ヶ丘 / 楠 / 光の森', desc: '光の森駅・北バイパス・龍田周辺' },
  { id: 'minami_chikami', name: '南区・近見 / 田迎 / 浜線', desc: '平成駅・浜線バイパス・ゆめタウン周辺' },
];

export const TIME_SLOTS = [
  { id: 'weekday_evening', label: '平日 17:00〜19:00', short: '平日夕方' },
  { id: 'weekday_night', label: '平日 19:00〜21:00', short: '平日夜' },
  { id: 'sat_morning', label: '土曜 10:00〜12:00', short: '土曜午前' },
  { id: 'sat_afternoon', label: '土曜 14:00〜17:00', short: '土曜午後' },
  { id: 'sun_afternoon', label: '日曜 13:00〜16:00', short: '日曜午後' },
];

export const UPCOMING_DATES = [
  { date: '12/10(木)', slotId: 'weekday_evening', label: '12/10(木) 17:00〜19:00' },
  { date: '12/10(木)', slotId: 'weekday_night', label: '12/10(木) 19:00〜21:00' },
  { date: '12/12(土)', slotId: 'sat_morning', label: '12/12(土) 10:00〜12:00' },
  { date: '12/12(土)', slotId: 'sat_afternoon', label: '12/12(土) 14:00〜17:00' },
  { date: '12/13(日)', slotId: 'sun_afternoon', label: '12/13(日) 13:00〜16:00' },
];

export const INITIAL_PARTNER_CAFES = [
  {
    id: 'pc_kurokami',
    name: '黒髪ロースタリーカフェ（熊本大前店）',
    areaId: 'chuo_kurokami',
    address: '熊本市中央区黒髪2丁目（熊大赤門徒歩2分）',
    accepting: true,
    availableSeats: 6,
    studyHours: '平日 15:00〜21:30 / 土日 9:00〜20:00',
    features: ['Wi-Fi・電源完備', '学習専用テーブルあり'],
    avgSpendPerVisit: 1100,
    totalReferrals: 18,
    totalSales: 19800,
  },
  {
    id: 'pc_suizenji',
    name: '水前寺グリーンテラス Cafe & Study',
    areaId: 'chuo_shimotori',
    address: '熊本市中央区水前寺公園近く（市電電停徒歩1分）',
    accepting: true,
    availableSeats: 4,
    studyHours: '毎日 10:00〜21:00',
    features: ['半個室ブースあり', '静かなBGM環境'],
    avgSpendPerVisit: 1300,
    totalReferrals: 24,
    totalSales: 31200,
  },
  {
    id: 'pc_obiyama',
    name: '帯山ブック＆コーヒーラウンジ',
    areaId: 'higashi_obiyama',
    address: '熊本市東区帯山4丁目（国体道路沿い・駐車場15台）',
    accepting: true,
    availableSeats: 8,
    studyHours: '平日 14:00〜22:00 / 土日 10:00〜22:00',
    features: ['広々4人掛けソファ席', '無料駐車場完備', '親子待合スペース有'],
    avgSpendPerVisit: 1200,
    totalReferrals: 12,
    totalSales: 14400,
  },
];

export const INITIAL_COUPONS = [];

export const GENERAL_STORE_PRESETS = [
  {
    id: 'starbucks',
    name: 'スターバックス',
    icon: '☕',
    defaultSamples: {
      chuo_kurokami: 'スターバックス 熊本子飼周辺エリア店',
      chuo_shimotori: 'スターバックス 熊本下通店',
      higashi_obiyama: 'スターバックス 熊本東バイパス店',
      kita_musashigaoka: 'スターバックス ゆめタウン光の森店',
      minami_chikami: 'スターバックス 熊本近見店',
    },
  },
  {
    id: 'komeda',
    name: 'コメダ珈琲店',
    icon: '🍞',
    defaultSamples: {
      chuo_kurokami: 'コメダ珈琲店 熊本子飼周辺エリア店',
      chuo_shimotori: 'コメダ珈琲店 熊本白山通り店',
      higashi_obiyama: 'コメダ珈琲店 熊本帯山店',
      kita_musashigaoka: 'コメダ珈琲店 熊本光の森店',
      minami_chikami: 'コメダ珈琲店 熊本近見店',
    },
  },
  {
    id: 'mcdonalds',
    name: 'マクドナルド',
    icon: '🍔',
    defaultSamples: {
      chuo_kurokami: 'マクドナルド 熊本子飼店',
      chuo_shimotori: 'マクドナルド 熊本新市街店',
      higashi_obiyama: 'マクドナルド 熊本帯山店',
      kita_musashigaoka: 'マクドナルド 武蔵ヶ丘店',
      minami_chikami: 'マクドナルド 3号線近見店',
    },
  },
  {
    id: 'joyfull',
    name: 'ジョイフル',
    icon: '🍽️',
    defaultSamples: {
      chuo_kurokami: 'ジョイフル 熊本黒髪店',
      chuo_shimotori: 'ジョイフル 熊本大江店',
      higashi_obiyama: 'ジョイフル 熊本健軍店',
      kita_musashigaoka: 'ジョイフル 熊本楠店',
      minami_chikami: 'ジョイフル 熊本田迎店',
    },
  },
  {
    id: 'gusto',
    name: 'ガスト',
    icon: '🥗',
    defaultSamples: {
      chuo_kurokami: 'ガスト 熊本黒髪周辺店',
      chuo_shimotori: 'ガスト 熊本水前寺店',
      higashi_obiyama: 'ガスト 熊本東バイパス店',
      kita_musashigaoka: 'ガスト 熊本武蔵ヶ丘店',
      minami_chikami: 'ガスト 熊本浜線店',
    },
  },
];

export const INITIAL_TUTORS = [
  {
    id: 't1',
    name: '佐藤 健太',
    university: '熊本大学 医学部 医学科 3年',
    avatarBg: 'bg-[#006241]',
    initials: '佐藤',
    hourlyRate: 2500,
    transport: '原付バイク',
    baseLocation: '熊本大学 黒髪キャンパス周辺',
    homeCafeId: 'pc_kurokami',
    verified: true,
    rating: 4.9,
    reviewCount: 28,
    subjects: ['数学', '物理', '化学', '英語'],
    areas: ['chuo_kurokami', 'chuo_shimotori', 'higashi_obiyama', 'kita_musashigaoka'],
    slots: ['weekday_evening', 'weekday_night', 'sat_morning', 'sat_afternoon'],
    bio: '熊大医学部3年です。黒髪ロースタリーカフェの常連で、原付移動で下通・帯山・光の森エリアまで対応可能！受験数学や理科の苦手克服を丁寧にサポートします。',
  },
  {
    id: 't2',
    name: '田中 美咲',
    university: '熊本大学 教育学部 4年',
    avatarBg: 'bg-[#1E3932]',
    initials: '田中',
    hourlyRate: 2000,
    transport: '自転車・市電',
    baseLocation: '中央区・子飼 / 水前寺周辺',
    homeCafeId: 'pc_suizenji',
    verified: true,
    rating: 5.0,
    reviewCount: 42,
    subjects: ['英語', '国語', '小中学生全教科'],
    areas: ['chuo_kurokami', 'chuo_shimotori'],
    slots: ['weekday_evening', 'sat_morning', 'sun_afternoon'],
    bio: '教員志望で小中学生の指導経験が豊富です。水前寺グリーンテラスやスタバでリラックスしながら「質問しやすい雰囲気づくり」を大切にしています。',
  },
  {
    id: 't3',
    name: '山本 翔太',
    university: '熊本大学 工学部 情報電気工学科 2年',
    avatarBg: 'bg-[#00704A]',
    initials: '山本',
    hourlyRate: 2200,
    transport: '自家用車',
    baseLocation: '東区・帯山周辺',
    homeCafeId: 'pc_obiyama',
    verified: true,
    rating: 4.8,
    reviewCount: 15,
    subjects: ['数学', '情報', '理科', '英語'],
    areas: ['chuo_kurokami', 'higashi_obiyama', 'kita_musashigaoka', 'minami_chikami'],
    slots: ['weekday_night', 'sat_afternoon', 'sun_afternoon'],
    bio: '車移動が可能なので、帯山ブック＆コーヒーラウンジや郊外のファミレス（ジョイフル・ガスト・コメダ等）でも問題なく伺えます。',
  },
  {
    id: 't4',
    name: '中村 彩花',
    university: '熊本大学 薬学部 3年',
    avatarBg: 'bg-[#2D5A4C]',
    initials: '中村',
    hourlyRate: 2300,
    transport: '自転車',
    baseLocation: '中央区・大江キャンパス周辺',
    homeCafeId: 'pc_suizenji',
    verified: false,
    rating: 4.7,
    reviewCount: 9,
    subjects: ['化学', '生物', '数学', '英語'],
    areas: ['chuo_shimotori', 'higashi_obiyama', 'minami_chikami'],
    slots: ['weekday_evening', 'weekday_night', 'sat_morning'],
    bio: '大江キャンパスに通っています。水前寺・下通・帯山エリアのカフェで指導可能です。暗記に頼らない化学・生物の勉強法を一緒に身につけましょう！',
  },
];

export const INITIAL_BOOKINGS = [
  {
    id: 'b1',
    studentName: '高橋 悠斗（中学2年・保護者申込）',
    tutorId: 't1',
    dateLabel: '12/10(木) 17:00〜19:00',
    areaId: 'chuo_kurokami',
    isPartnerCafe: true,
    partnerCafeId: 'pc_kurokami',
    storeName: '黒髪ロースタリーカフェ（熊本大前店）',
    couponId: 'cp_1',
    couponTitle: '講師＋受講生の2名利用でドリンク1杯無料！',
    couponCode: 'KRK-FREE-8421',
    couponRedeemed: false,
    subject: '数学（一次関数・図形の証明）',
    note: '期末テストの復習と冬休みの宿題を見ていただきたいです。',
    status: 'approved',
    sessionState: 'scheduled',
    hours: 2,
    messages: [
      {
        id: 'm1',
        sender: 'tutor',
        senderName: '佐藤 健太（講師）',
        text: 'リクエスト承認いたしました！提携カフェの電源席を予約しておきます。ドリンク1杯無料クーポンも一緒に使いましょう！',
        time: '昨日 18:20',
      },
      {
        id: 'm2',
        sender: 'student',
        senderName: '高橋（保護者）',
        text: 'ありがとうございます！当日は青いリュックを背負った息子が伺います。',
        time: '昨日 19:05',
      },
    ],
  },
  {
    id: 'b2',
    studentName: '鈴木 結衣（高校1年）',
    tutorId: 't2',
    dateLabel: '12/12(土) 10:00〜12:00',
    areaId: 'chuo_shimotori',
    isPartnerCafe: true,
    partnerCafeId: 'pc_suizenji',
    storeName: '水前寺グリーンテラス Cafe & Study',
    couponId: 'cp_3',
    couponTitle: '勉強応援！焼き菓子（フィナンシェ）2名分サービス',
    couponCode: 'SZJ-SWT-3190',
    couponRedeemed: false,
    subject: '英語（長文読解・文法基礎）',
    note: '模試の英語の解き直しをお願いしたいです。',
    status: 'pending',
    sessionState: 'scheduled',
    hours: 2,
    messages: [],
  },
];
