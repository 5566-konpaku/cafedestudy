// src/App.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import * as termsModule from './terms';

const ADMIN_PIN = '5566';

// ==========================================
// 軽量インラインSVGアイコン
// ==========================================
const Icon = ({ path, className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {path}
  </svg>
);

const CoffeeIcon = ({ className = 'w-5 h-5' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        <line x1="6" y1="2" x2="6" y2="4" />
        <line x1="10" y1="2" x2="10" y2="4" />
        <line x1="14" y1="2" x2="14" y2="4" />
      </>
    }
  />
);

const MapPinIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </>
    }
  />
);

const ClockIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </>
    }
  />
);

const CalendarIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
        <line x1="16" x2="16" y1="2" y2="6" />
        <line x1="8" x2="8" y1="2" y2="6" />
        <line x1="3" x2="21" y1="10" y2="10" />
      </>
    }
  />
);

const GradIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </>
    }
  />
);

const CheckCircleIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </>
    }
  />
);

const XCircleIcon = ({ className = 'w-5 h-5' }) => (
  <Icon
    className={className}
    path={
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="m15 9-6 6" />
        <path d="m9 9 6 6" />
      </>
    }
  />
);

const SendIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <line x1="22" x2="11" y1="2" y2="13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
      </>
    }
  />
);

const ShieldIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
        <path d="m9 12 2 2 4-4" />
      </>
    }
  />
);

const SearchIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <circle cx="11" cy="11" r="8" />
        <line x1="21" x2="16.65" y1="21" y2="16.65" />
      </>
    }
  />
);

const BikeIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <Icon
    className={className}
    path={
      <>
        <circle cx="18.5" cy="17.5" r="3.5" />
        <circle cx="5.5" cy="17.5" r="3.5" />
        <circle cx="15" cy="5" r="1" />
        <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
      </>
    }
  />
);

const AlertIcon = ({ className = 'w-6 h-6' }) => (
  <Icon
    className={className}
    path={
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="12" x2="12" y1="8" y2="12" />
        <line x1="12" x2="12.01" y1="16" y2="16" />
      </>
    }
  />
);

const ChevronRightIcon = ({ className = 'w-4 h-4' }) => (
  <Icon className={className} path={<polyline points="9 18 15 12 9 6" />} />
);

const BookOpenIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </>
    }
  />
);

const InfoIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
      </>
    }
  />
);

const CheckIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <Icon className={className} path={<polyline points="20 6 9 17 4 12" />} />
);

const StarIcon = ({ className = 'w-3.5 h-3.5', filled = false }) => (
  <svg
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const NavIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <Icon
    className={className}
    path={<polygon points="3 11 22 2 13 21 11 13 3 11" />}
  />
);

const StoreIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
        <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
        <path d="M2 7h20" />
      </>
    }
  />
);

const TicketIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
        <path d="M13 5v2" />
        <path d="M13 17v2" />
        <path d="M13 11v2" />
      </>
    }
  />
);

const PlusIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <line x1="12" x2="12" y1="5" y2="19" />
        <line x1="5" x2="19" y1="12" y2="12" />
      </>
    }
  />
);

const TrashIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </>
    }
  />
);

const ZapIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />}
  />
);

const UsersIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    }
  />
);

const QrCodeIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <rect width="5" height="5" x="3" y="3" rx="1" />
        <rect width="5" height="5" x="16" y="3" rx="1" />
        <rect width="5" height="5" x="3" y="16" rx="1" />
        <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
        <path d="M21 21v.01" />
        <path d="M12 7v3a2 2 0 0 1-2 2H7" />
        <path d="M3 12h.01" />
        <path d="M12 3h.01" />
        <path d="M12 16v.01" />
        <path d="M16 12h1" />
        <path d="M21 12v.01" />
        <path d="M12 21v-1" />
      </>
    }
  />
);

const TagIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
        <circle cx="7" cy="7" r="1.5" />
      </>
    }
  />
);

const TrendUpIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <Icon
    className={className}
    path={
      <>
        <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
        <polyline points="16 7 22 7 22 13" />
      </>
    }
  />
);

const PowerIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
        <line x1="12" x2="12" y1="2" y2="12" />
      </>
    }
  />
);

const LockIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </>
    }
  />
);

const CreditCardIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <rect width="20" height="14" x="2" y="5" rx="2" />
        <line x1="2" x2="22" y1="10" y2="10" />
      </>
    }
  />
);

const WalletIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
        <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
        <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
      </>
    }
  />
);

// ==========================================
// 認証・規約用定数
// ==========================================
const ROLE_OPTIONS = [
  { value: 'student', label: '受講生・保護者' },
  { value: 'tutor', label: '指導講師（大学生・社会人）' },
  { value: 'cafe', label: '提供カフェ店舗' },
];

const REGISTER_AREA_OPTIONS = [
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

const DEFAULT_TERMS = {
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

function resolveTerms(role) {
  const rawMap =
    termsModule?.TERMS_BY_ROLE ||
    termsModule?.default?.TERMS_BY_ROLE ||
    termsModule?.default ||
    {};
  const entry = rawMap?.[role];
  const fallback = DEFAULT_TERMS[role] || DEFAULT_TERMS.student;

  if (!entry) return fallback;
  if (typeof entry === 'string') {
    return {
      title: fallback.title,
      sections: [{ heading: '利用規約', body: entry }],
    };
  }

  const rawSections = Array.isArray(entry.sections)
    ? entry.sections
    : Array.isArray(entry.items)
      ? entry.items
      : null;

  if (rawSections && rawSections.length > 0) {
    return {
      title: entry.title || fallback.title,
      sections: rawSections.map((s) =>
        typeof s === 'string'
          ? { heading: '', body: s }
          : {
              heading: s?.heading || s?.title || '',
              body: s?.body || s?.content || s?.text || '',
            }
      ),
    };
  }

  if (entry.body || entry.content || entry.text) {
    return {
      title: entry.title || fallback.title,
      sections: [
        {
          heading: entry.heading || '利用規約',
          body: entry.body || entry.content || entry.text,
        },
      ],
    };
  }

  return fallback;
}

// ==========================================
// カフェスタ マスターデータ定義
// ==========================================
const AREAS = [
  { id: 'chuo_kurokami', name: '中央区・黒髪 / 子飼周辺', desc: '熊本大学・子飼商店街・竜田口エリア' },
  { id: 'chuo_shimotori', name: '中央区・下通 / 上通 / 水前寺', desc: '街なか・新水前寺駅・県庁周辺エリア' },
  { id: 'higashi_obiyama', name: '東区・帯山 / 健軍 / 託麻', desc: '国体道路・健軍電停・東バイパス周辺' },
  { id: 'kita_musashigaoka', name: '北区・武蔵ヶ丘 / 楠 / 光の森', desc: '光の森駅・北バイパス・龍田周辺' },
  { id: 'minami_chikami', name: '南区・近見 / 田迎 / 浜線', desc: '平成駅・浜線バイパス・ゆめタウン周辺' },
];

const TIME_SLOTS = [
  { id: 'weekday_evening', label: '平日 17:00〜19:00', short: '平日夕方' },
  { id: 'weekday_night', label: '平日 19:00〜21:00', short: '平日夜' },
  { id: 'sat_morning', label: '土曜 10:00〜12:00', short: '土曜午前' },
  { id: 'sat_afternoon', label: '土曜 14:00〜17:00', short: '土曜午後' },
  { id: 'sun_afternoon', label: '日曜 13:00〜16:00', short: '日曜午後' },
];

const UPCOMING_DATES = [
  { date: '12/10(木)', slotId: 'weekday_evening', label: '12/10(木) 17:00〜19:00' },
  { date: '12/10(木)', slotId: 'weekday_night', label: '12/10(木) 19:00〜21:00' },
  { date: '12/12(土)', slotId: 'sat_morning', label: '12/12(土) 10:00〜12:00' },
  { date: '12/12(土)', slotId: 'sat_afternoon', label: '12/12(土) 14:00〜17:00' },
  { date: '12/13(日)', slotId: 'sun_afternoon', label: '12/13(日) 13:00〜16:00' },
];

const INITIAL_PARTNER_CAFES = [
  {
    id: 'pc_kurokami',
    name: '黒髪ロースタリーカフェ（熊本大前店）',
    areaId: 'chuo_kurokami',
    address: '熊本市中央区黒髪2丁目（熊大赤門徒歩2分）',
    accepting: true,
    availableSeats: 6,
    studyHours: '平日 15:00〜21:30 / 土日 9:00〜20:00',
    features: ['Wi-Fi・電源完備', '学習専用テーブルあり', '2名席優先案内'],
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
    features: ['半個室ブースあり', 'おかわり半額制度', '静かなBGM環境'],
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

const INITIAL_COUPONS = [
  {
    id: 'cp_1',
    cafeId: 'pc_kurokami',
    title: '講師＋受講生の2名利用でドリンク1杯無料！',
    benefitType: 'ドリンク無料',
    valueText: '¥500相当 無料',
    condition: '全時間帯OK・2時間以上の指導予約',
    limitCount: 30,
    usedCount: 11,
    active: true,
    codePrefix: 'KRK-FREE',
  },
  {
    id: 'cp_2',
    cafeId: 'pc_kurokami',
    title: '平日夕方限定！お会計から200円OFF＋電源席確約',
    benefitType: '金額割引',
    valueText: '¥200 OFF',
    condition: '平日 17:00〜21:00限定',
    limitCount: 20,
    usedCount: 7,
    active: true,
    codePrefix: 'KRK-200',
  },
  {
    id: 'cp_3',
    cafeId: 'pc_suizenji',
    title: '勉強応援！焼き菓子（フィナンシェ）2名分サービス',
    benefitType: 'フード・スイーツ特典',
    valueText: 'スイーツ2個無料',
    condition: '初回利用・週末利用OK',
    limitCount: 25,
    usedCount: 9,
    active: true,
    codePrefix: 'SZJ-SWT',
  },
  {
    id: 'cp_4',
    cafeId: 'pc_obiyama',
    title: '2時間利用で「＋30分延長無料」＆ドリンク100円引',
    benefitType: '延長無料',
    valueText: '30分延長＋¥100引',
    condition: '全時間帯OK',
    limitCount: 40,
    usedCount: 5,
    active: true,
    codePrefix: 'OBY-EXT',
  },
];

const GENERAL_STORE_PRESETS = [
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

const INITIAL_TUTORS = [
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
    areas: ['chuo_kuro
