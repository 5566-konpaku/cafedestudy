// src/App.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import * as termsModule from './terms';

// ==========================================
// 軽量インラインSVGアイコン（外部パッケージ依存なし）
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

const SparklesIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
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

const DashboardIcon = ({ className = 'w-4 h-4' }) => (
  <Icon
    className={className}
    path={
      <>
        <rect width="7" height="9" x="3" y="3" rx="1" />
        <rect width="7" height="5" x="14" y="3" rx="1" />
        <rect width="7" height="9" x="14" y="12" rx="1" />
        <rect width="7" height="5" x="3" y="16" rx="1" />
      </>
    }
  />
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
// カフェスタ マスターデータ定義（熊本エリア・時間枠・店舗）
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

const INITIAL_BOOKINGS = [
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

// ==========================================
// メインコンポーネント
// ==========================================
export default function App() {
  // Supabase 認証・プロフィール状態
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // 未ログイン時の画面ステート: 'role_terms' | 'register' | 'login' | 'check_email'
  const [authStep, setAuthStep] = useState('role_terms');
  const [selectedRole, setSelectedRole] = useState('student');
  const [agreedTerms, setAgreedTerms] = useState(false);

  // 新規登録フォーム
  const [fullName, setFullName] = useState('');
  const [furigana, setFurigana] = useState('');
  const [regArea, setRegArea] = useState(REGISTER_AREA_OPTIONS[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // 認証メッセージ・送信状態
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // カフェスタ ログイン後ダッシュボード状態
  const [activeRole, setActiveRole] = useState('student');
  const [tutors, setTutors] = useState(INITIAL_TUTORS);
  const [partnerCafes, setPartnerCafes] = useState(INITIAL_PARTNER_CAFES);
  const [coupons, setCoupons] = useState(INITIAL_COUPONS);
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);

  const [flashOffer, setFlashOffer] = useState({
    active: true,
    cafeId: 'pc_kurokami',
    cafeName: '黒髪ロースタリーカフェ（熊本大前店）',
    areaId: 'chuo_kurokami',
    dateIndex: 0,
    seatsLeft: 4,
    headline: '【本日17時〜空き席速報】学習専用テーブル4席空きあり！ドリンク1杯無料クーポン即適用OK',
    couponId: 'cp_1',
    postedAt: '10分前',
  });

  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3800);
  };

  // 受講生画面用 State
  const [studentSubTab, setStudentSubTab] = useState('search');
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);
  const [selectedAreaId, setSelectedAreaId] = useState('chuo_kurokami');
  const [venueMode, setVenueMode] = useState('partner');
  const [selectedPartnerCafeId, setSelectedPartnerCafeId] = useState('pc_kurokami');
  const [selectedCouponId, setSelectedCouponId] = useState('cp_1');
  const [selectedChainId, setSelectedChainId] = useState('starbucks');
  const [customStoreName, setCustomStoreName] = useState(
    GENERAL_STORE_PRESETS[0].defaultSamples['chuo_kurokami']
  );
  const [selectedSubject, setSelectedSubject] = useState('数学');
  const [studentGrade, setStudentGrade] = useState('中学2年');
  const [requestNote, setRequestNote] = useState('');
  const [confirmModalTutor, setConfirmModalTutor] = useState(null);
  const [activeChatBookingId, setActiveChatBookingId] = useState('b1');
  const [chatInput, setChatInput] = useState('');

  // 講師画面用 State
  const [selectedTutorId, setSelectedTutorId] = useState('t2');

  // 提携カフェ管理画面用 State
  const [selectedCafeAdminId, setSelectedCafeAdminId] = useState('pc_kurokami');
  const [newCouponTitle, setNewCouponTitle] = useState('');
  const [newCouponType, setNewCouponType] = useState('ドリンク無料');
  const [newCouponValue, setNewCouponValue] = useState('¥500相当 無料');
  const [newCouponCondition, setNewCouponCondition] = useState('全時間帯OK・2時間以上の予約');
  const [newCouponLimit, setNewCouponLimit] = useState(20);
  const [flashDateIndex, setFlashDateIndex] = useState(0);
  const [flashSeats, setFlashSeats] = useState(4);
  const [flashCouponId, setFlashCouponId] = useState('cp_1');

  // Supabase セッション監視＆プロフィール初期化
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      if (currentSession) {
        initializeUserAndData(currentSession.user, true);
      } else {
        setAuthLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (newSession) {
        initializeUserAndData(newSession.user, event === 'SIGNED_IN');
      } else {
        setProfile(null);
        setAuthLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function initializeUserAndData(user, showWelcome = false) {
    setAuthLoading(true);
    setAuthError('');

    try {
      const meta = user.user_metadata || {};
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      let currentProfile = existingProfile;

      if (!currentProfile) {
        const newProfile = {
          id: user.id,
          role: meta.role || 'student',
          full_name: meta.full_name || user.email?.split('@')[0] || '利用者',
          furigana: meta.furigana || '',
          area: meta.area || REGISTER_AREA_OPTIONS[0],
          email: user.email || '',
          terms_agreed_at: meta.terms_agreed_at || new Date().toISOString(),
        };

        const { data: inserted, error: insertErr } = await supabase
          .from('profiles')
          .upsert(newProfile)
          .select()
          .single();

        if (insertErr) {
          console.error('Profile upsert error:', insertErr);
          currentProfile = newProfile;
        } else {
          currentProfile = inserted;
        }
      }

      setProfile(currentProfile);
      if (['student', 'tutor', 'cafe'].includes(currentProfile.role)) {
        setActiveRole(currentProfile.role);
      }

      if (showWelcome) {
        showToast('本登録が完了し、カフェスタにログインしました！');
      }

      // Supabase の bookings に保存済みの予約があれば読み込む（権限エラー時はデモデータ維持）
      const { data: dbBookings, error: bookingErr } = await supabase
        .from('bookings')
        .select('*')
        .or(`student_id.eq.${user.id},tutor_id.eq.${user.id},cafe_id.eq.${user.id}`)
        .order('booking_date', { ascending: true });

      if (!bookingErr && Array.isArray(dbBookings) && dbBookings.length > 0) {
        const mapped = dbBookings.map((row) => ({
          id: `db_${row.id}`,
          studentName: currentProfile.full_name || '受講生',
          tutorId: 't1',
          dateLabel: `${row.booking_date || ''} ${row.time_slot || ''}`.trim(),
          areaId: 'chuo_kurokami',
          isPartnerCafe: Boolean(row.cafe_id),
          partnerCafeId: row.cafe_id || null,
          storeName: row.subject || '指定カフェ',
          couponId: null,
          couponTitle: null,
          couponCode: null,
          couponRedeemed: false,
          subject: row.subject || '学習指導',
          note: 'Supabase保存済み予約',
          status: row.status === 'confirmed' ? 'approved' : row.status || 'pending',
          sessionState: 'scheduled',
          hours: 2,
          messages: [],
        }));
        setBookings((prev) => [...mapped, ...prev]);
      }
    } catch (err) {
      console.error(err);
      setAuthError('データの読み込み中にエラーが発生しました。');
    } finally {
      setAuthLoading(false);
    }
  }

  function handleProceedToRegister() {
    setAuthError('');
    if (!agreedTerms) {
      setAuthError('利用規約への同意チェックを入れてください。');
      return;
    }
    setAuthStep('register');
  }

  async function handleSignUp(e) {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');

    if (!fullName.trim()) {
      setAuthError('氏名（または店舗名）を入力してください。');
      return;
    }
    if (!regArea) {
      setAuthError('活動・希望エリアを選択してください。');
      return;
    }
    if (password.length < 6) {
      setAuthError('パスワードは6文字以上で入力してください。');
      return;
    }

    setAuthSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            role: selectedRole,
            full_name: fullName.trim(),
            furigana: furigana.trim(),
            area: regArea,
            terms_agreed_at: new Date().toISOString(),
          },
        },
      });

      if (error) {
        setAuthError(error.message);
      } else if (data?.session) {
        setAuthInfo('登録が完了し、ログインしました！');
      } else {
        setAuthStep('check_email');
      }
    } catch (err) {
      setAuthError(err?.message || '通信エラーが発生しました。');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');
    setAuthSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError('メールアドレスまたはパスワードが正しくありません。');
      }
    } catch (err) {
      setAuthError(err?.message || 'ログイン中にエラーが発生しました。');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setAuthInfo('');
    setAuthError('');
    setAuthStep('login');
  }

  // ------------------------------------------
  // ダッシュボード用算出＆ハンドラ
  // ------------------------------------------
  const areaPartnerCafes = useMemo(() => {
    return partnerCafes.filter((c) => c.areaId === selectedAreaId);
  }, [partnerCafes, selectedAreaId]);

  const currentPartnerCafe = useMemo(() => {
    return (
      partnerCafes.find((c) => c.id === selectedPartnerCafeId) ||
      areaPartnerCafes[0] ||
      partnerCafes[0]
    );
  }, [partnerCafes, selectedPartnerCafeId, areaPartnerCafes]);

  const availableCouponsForCafe = useMemo(() => {
    if (venueMode !== 'partner' || !currentPartnerCafe) return [];
    return coupons.filter(
      (cp) => cp.cafeId === currentPartnerCafe.id && cp.active && cp.usedCount < cp.limitCount
    );
  }, [coupons, venueMode, currentPartnerCafe]);

  const handleAreaChange = (newAreaId) => {
    setSelectedAreaId(newAreaId);
    const cafesInNewArea = partnerCafes.filter((c) => c.areaId === newAreaId);
    if (cafesInNewArea.length > 0) {
      setVenueMode('partner');
      const firstCafe = cafesInNewArea[0];
      setSelectedPartnerCafeId(firstCafe.id);
      const firstCoupon = coupons.find((cp) => cp.cafeId === firstCafe.id && cp.active);
      setSelectedCouponId(firstCoupon ? firstCoupon.id : '');
    } else {
      setVenueMode('general');
      const chain = GENERAL_STORE_PRESETS.find((c) => c.id === selectedChainId);
      if (chain) setCustomStoreName(chain.defaultSamples[newAreaId] || '');
    }
  };

  const handleSelectPartnerCafe = (cafeId) => {
    setVenueMode('partner');
    setSelectedPartnerCafeId(cafeId);
    const firstCoupon = coupons.find((cp) => cp.cafeId === cafeId && cp.active);
    setSelectedCouponId(firstCoupon ? firstCoupon.id : '');
  };

  const handleChainChange = (newChainId) => {
    setVenueMode('general');
    setSelectedChainId(newChainId);
    const chain = GENERAL_STORE_PRESETS.find((c) => c.id === newChainId);
    if (chain) {
      setCustomStoreName(chain.defaultSamples[selectedAreaId] || '');
    }
  };

  const handleApplyFlashOffer = () => {
    if (!flashOffer) return;
    setSelectedAreaId(flashOffer.areaId);
    setSelectedDateIndex(flashOffer.dateIndex);
    setVenueMode('partner');
    setSelectedPartnerCafeId(flashOffer.cafeId);
    if (flashOffer.couponId) {
      setSelectedCouponId(flashOffer.couponId);
    }
    setStudentSubTab('search');
    showToast(`「${flashOffer.cafeName}」の空き席＆特典クーポンをセットしました！`);
  };

  const currentSchedule = UPCOMING_DATES[selectedDateIndex];
  const matchedTutors = useMemo(() => {
    const filtered = tutors.filter((tutor) => {
      const areaMatch = tutor.areas.includes(selectedAreaId);
      const slotMatch = tutor.slots.includes(currentSchedule.slotId);
      return areaMatch && slotMatch;
    });

    if (venueMode === 'partner' && currentPartnerCafe) {
      return [...filtered].sort((a, b) => {
        const aHome = a.homeCafeId === currentPartnerCafe.id ? 1 : 0;
        const bHome = b.homeCafeId === currentPartnerCafe.id ? 1 : 0;
        return bHome - aHome;
      });
    }
    return filtered;
  }, [tutors, selectedAreaId, currentSchedule, venueMode, currentPartnerCafe]);

  const handleSubmitBooking = async () => {
    if (!confirmModalTutor) return;

    const isPartner = venueMode === 'partner' && currentPartnerCafe;
    const chosenCoupon = isPartner
      ? coupons.find((c) => c.id === selectedCouponId)
      : null;

    const storeLabel = isPartner
      ? currentPartnerCafe.name
      : customStoreName.trim() || '指定カフェ・ファミレス';

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newBooking = {
      id: `b_${Date.now()}`,
      studentName: profile?.full_name
        ? `${profile.full_name}（${studentGrade}）`
        : `あなた（${studentGrade}）`,
      tutorId: confirmModalTutor.id,
      dateLabel: currentSchedule.label,
      areaId: selectedAreaId,
      isPartnerCafe: Boolean(isPartner),
      partnerCafeId: isPartner ? currentPartnerCafe.id : null,
      storeName: storeLabel,
      couponId: chosenCoupon ? chosenCoupon.id : null,
      couponTitle: chosenCoupon ? chosenCoupon.title : null,
      couponCode: chosenCoupon ? `${chosenCoupon.codePrefix}-${randomNum}` : null,
      couponRedeemed: false,
      subject: selectedSubject,
      note: requestNote.trim() || 'よろしくお願いいたします！',
      status: 'pending',
      sessionState: 'scheduled',
      hours: 2,
      messages: [],
    };

    if (chosenCoupon) {
      setCoupons((prev) =>
        prev.map((cp) =>
          cp.id === chosenCoupon.id ? { ...cp, usedCount: cp.usedCount + 1 } : cp
        )
      );
    }

    setBookings((prev) => [newBooking, ...prev]);

    // Supabase側にも同期保存を試行
    if (session?.user) {
      try {
        const todayStr = new Date().toISOString().split('T')[0];
        await supabase.from('bookings').insert({
          student_id: session.user.id,
          subject: `${selectedSubject} ｜ ${storeLabel} (${currentSchedule.label})`,
          booking_date: todayStr,
          time_slot: currentSchedule.label,
          status: 'pending',
        });
      } catch (e) {
        console.warn('Supabase booking sync skipped:', e);
      }
    }

    setConfirmModalTutor(null);
    setRequestNote('');
    setStudentSubTab('bookings');
    showToast(
      `${confirmModalTutor.name}講師へマッチング申請を送りました！「講師画面」から承認テストができます。`
    );
  };

  const handleSendMessage = (bookingId, text, senderRole = 'student') => {
    if (!text.trim()) return;
    const booking = bookings.find((b) => b.id === bookingId);
    const tutor = tutors.find((t) => t.id === booking?.tutorId);
    const senderName =
      senderRole === 'student'
        ? profile?.full_name || 'あなた（受講生側）'
        : `${tutor?.name || '講師'}（講師）`;

    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              messages: [
                ...b.messages,
                {
                  id: `m_${Date.now()}`,
                  sender: senderRole,
                  senderName,
                  text,
                  time: timeStr,
                },
              ],
            }
          : b
      )
    );
    if (senderRole === 'student') setChatInput('');
  };

  const handleUpdateSessionState = (bookingId, nextState) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, sessionState: nextState } : b))
    );
    if (nextState === 'in_progress') {
      showToast('カフェでの合流・指導開始を記録しました！');
    } else if (nextState === 'completed') {
      showToast('指導完了を記録しました。お疲れ様でした！');
    }
  };

  const activeTutor = useMemo(
    () => tutors.find((t) => t.id === selectedTutorId) || tutors[0],
    [tutors, selectedTutorId]
  );

  const toggleTutorArea = (areaId) => {
    setTutors((prev) =>
      prev.map((t) => {
        if (t.id !== activeTutor.id) return t;
        const exists = t.areas.includes(areaId);
        const nextAreas = exists
          ? t.areas.filter((id) => id !== areaId)
          : [...t.areas, areaId];
        return { ...t, areas: nextAreas };
      })
    );
    showToast('対応可能エリアを更新しました（受講生検索に即反映されます）');
  };

  const toggleTutorSlot = (slotId) => {
    setTutors((prev) =>
      prev.map((t) => {
        if (t.id !== activeTutor.id) return t;
        const exists = t.slots.includes(slotId);
        const nextSlots = exists
          ? t.slots.filter((id) => id !== slotId)
          : [...t.slots, slotId];
        return { ...t, slots: nextSlots };
      })
    );
    showToast('稼働スケジュールを更新しました');
  };

  const updateTutorTransport = (transport) => {
    setTutors((prev) =>
      prev.map((t) => (t.id === activeTutor.id ? { ...t, transport } : t))
    );
    showToast(`移動手段を「${transport}」に変更しました`);
  };

  const handleBookingDecision = (bookingId, decision) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: decision,
              messages:
                decision === 'approved'
                  ? [
                      ...b.messages,
                      {
                        id: `m_${Date.now()}`,
                        sender: 'tutor',
                        senderName: `${activeTutor.name}（講師）`,
                        text: 'マッチングリクエストを承認しました！当日カフェでお会いできるのを楽しみにしています。',
                        time: 'たった今',
                      },
                    ]
                  : b.messages,
            }
          : b
      )
    );
    if (decision === 'approved') {
      showToast('リクエストを承認しました！合流チャット＆デジタルクーポンが有効化されました。');
    } else {
      showToast('リクエストを辞退しました。', 'info');
    }
  };

  const activePartnerCafe = useMemo(
    () => partnerCafes.find((c) => c.id === selectedCafeAdminId) || partnerCafes[0],
    [partnerCafes, selectedCafeAdminId]
  );

  const toggleCafeAccepting = () => {
    setPartnerCafes((prev) =>
      prev.map((c) =>
        c.id === activePartnerCafe.id ? { ...c, accepting: !c.accepting } : c
      )
    );
    showToast(
      !activePartnerCafe.accepting
        ? '学習利用の受け入れを再開しました！'
        : '混雑中のため一時停止に切り替えました。'
    );
  };

  const updateCafeSeats = (delta) => {
    setPartnerCafes((prev) =>
      prev.map((c) =>
        c.id === activePartnerCafe.id
          ? { ...c, availableSeats: Math.max(0, c.availableSeats + delta) }
          : c
      )
    );
  };

  const handleIssueCoupon = (e) => {
    e.preventDefault();
    if (!newCouponTitle.trim()) return;

    const prefix = activePartnerCafe.id.replace('pc_', '').toUpperCase().slice(0, 3);
    const created = {
      id: `cp_${Date.now()}`,
      cafeId: activePartnerCafe.id,
      title: newCouponTitle.trim(),
      benefitType: newCouponType,
      valueText: newCouponValue.trim() || '特別特典',
      condition: newCouponCondition.trim() || '全時間帯OK',
      limitCount: Number(newCouponLimit) || 20,
      usedCount: 0,
      active: true,
      codePrefix: `${prefix}-NEW`,
    };

    setCoupons((prev) => [created, ...prev]);
    setNewCouponTitle('');
    showToast(`新クーポン「${created.title}」を発行しました！受講生画面ですぐ選択できます。`);
  };

  const toggleCouponActive = (couponId) => {
    setCoupons((prev) =>
      prev.map((cp) => (cp.id === couponId ? { ...cp, active: !cp.active } : cp))
    );
    showToast('クーポンの公開ステータスを更新しました');
  };

  const deleteCoupon = (couponId) => {
    setCoupons((prev) => prev.filter((cp) => cp.id !== couponId));
    showToast('クーポンを削除しました', 'info');
  };

  const handleBroadcastFlashOffer = () => {
    const targetDate = UPCOMING_DATES[flashDateIndex];
    const targetCoupon = coupons.find((c) => c.id === flashCouponId);
    setFlashOffer({
      active: true,
      cafeId: activePartnerCafe.id,
      cafeName: activePartnerCafe.name,
      areaId: activePartnerCafe.areaId,
      dateIndex: flashDateIndex,
      seatsLeft: flashSeats,
      headline: `【${targetDate.date} 空き席速報】${activePartnerCafe.name}で学習席${flashSeats}席空きあり！${
        targetCoupon ? `「${targetCoupon.valueText}」特典付き` : ''
      }`,
      couponId: targetCoupon ? targetCoupon.id : '',
      postedAt: 'たった今',
    });
    showToast('受講生画面のトップに空き席タイムセール通知を即時配信しました！');
  };

  const handleRedeemAtCafe = (bookingId) => {
    const targetBooking = bookings.find((b) => b.id === bookingId);
    if (!targetBooking || targetBooking.couponRedeemed) return;

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? { ...b, couponRedeemed: true, sessionState: 'in_progress' }
          : b
      )
    );

    if (targetBooking.partnerCafeId) {
      setPartnerCafes((prev) =>
        prev.map((c) =>
          c.id === targetBooking.partnerCafeId
            ? {
                ...c,
                totalReferrals: c.totalReferrals + 1,
                totalSales: c.totalSales + c.avgSpendPerVisit,
              }
            : c
        )
      );
    }

    showToast('来店確認＆デジタルクーポンの消込が完了しました！送客実績に加算されます。');
  };

  const toggleTutorVerification = (tutorId) => {
    setTutors((prev) =>
      prev.map((t) => (t.id === tutorId ? { ...t, verified: !t.verified } : t))
    );
    showToast('講師の学生証・本人確認ステータスを更新しました');
  };

  // ==========================================
  // 1. 読み込み中画面
  // ==========================================
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F2F0EB] text-[#1E3932] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-[#E2DFD7] text-center max-w-sm w-full">
          <div className="w-10 h-10 rounded-full bg-[#006241] text-white flex items-center justify-center mx-auto mb-3 animate-pulse">
            <CoffeeIcon className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-[#1E3932]">カフェスタを読み込み中...</p>
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. 未ログイン（規約同意・新規登録・確認メール・ログイン）画面
  // ==========================================
  if (!session || !profile) {
    const currentTerms = resolveTerms(selectedRole);
    const roleLabel =
      ROLE_OPTIONS.find((r) => r.value === selectedRole)?.label || '受講生・保護者';

    return (
      <div className="min-h-screen bg-[#F2F0EB] text-[#1E3932] pb-12">
        <div className="bg-[#006241] text-white px-4 py-3.5 shadow-sm">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#1E3932] border border-[#D4E9E2]/60 flex items-center justify-center">
                <CoffeeIcon className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-wide">
                  カフェスタ（Cafe De Study）
                </span>
                <p className="text-[11px] text-[#D4E9E2]">
                  熊本エリアのカフェ学習マッチング
                </p>
              </div>
            </div>
            {authStep !== 'login' ? (
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAuthStep('login');
                }}
                className="px-4 py-1.5 rounded-full bg-white text-[#006241] text-xs font-extrabold hover:bg-[#D4E9E2] transition"
              >
                ログインへ
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAuthStep('role_terms');
                }}
                className="px-4 py-1.5 rounded-full bg-white text-[#006241] text-xs font-extrabold hover:bg-[#D4E9E2] transition"
              >
                新規登録へ
              </button>
            )}
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 pt-6">
          <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-[#E2DFD7]">
            <div className="mb-5">
              <span className="inline-block px-3 py-0.5 rounded-full bg-[#D4E9E2] text-[#006241] text-xs font-extrabold mb-1">
                入会金0円・公認提携カフェモデル
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E3932]">
                カフェスタ（Cafe De Study）
              </h1>
            </div>

            {authError && (
              <div className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-bold">
                {authError}
              </div>
            )}
            {authInfo && (
              <div className="mb-4 px-4 py-3 rounded-2xl bg-[#D4E9E2] text-[#006241] text-xs sm:text-sm font-bold">
                {authInfo}
              </div>
            )}

            {authStep === 'role_terms' && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-[#1E3932] mb-2">
                    1. ご利用区分を選択してください
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {ROLE_OPTIONS.map((r) => (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => {
                          setSelectedRole(r.value);
                          setAgreedTerms(false);
                          setAuthError('');
                        }}
                        className={`py-2.5 px-3 rounded-2xl border text-xs sm:text-sm font-bold transition ${
                          selectedRole === r.value
                            ? 'bg-[#D4E9E2] border-[#006241] text-[#006241] ring-2 ring-[#006241]/20'
                            : 'bg-[#F9F9F9] border-[#E2DFD7] text-[#1E3932] hover:bg-[#F2F0EB]'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-[#1E3932] mb-2">
                    2. {currentTerms.title}をご確認のうえ同意してください
                  </p>
                  <div className="max-h-52 overflow-y-auto rounded-2xl border border-[#D4E9E2] bg-[#F9F9F9] p-4 space-y-3 text-xs sm:text-sm">
                    {currentTerms.sections.map((sec, idx) => (
                      <div key={idx}>
                        {sec.heading && (
                          <strong className="block text-[#1E3932]">{sec.heading}</strong>
                        )}
                        <p className="text-[#1E3932]/85 leading-relaxed mt-0.5">{sec.body}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2.5 pt-1 cursor-pointer text-xs sm:text-sm font-bold text-[#1E3932]">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="w-4 h-4 accent-[#006241]"
                  />
                  <span>上記の「{currentTerms.title}」の内容を確認し、同意します</span>
                </label>

                <button
                  type="button"
                  onClick={handleProceedToRegister}
                  className="w-full py-3 px-5 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-sm shadow-sm transition"
                >
                  同意して基本情報入力へ進む
                </button>
              </div>
            )}

            {authStep === 'register' && (
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-[#D4E9E2] text-xs sm:text-sm">
                  <span>
                    選択区分：<strong>{roleLabel}</strong>（規約同意済み）
                  </span>
                  <button
                    type="button"
                    onClick={() => setAuthStep('role_terms')}
                    className="font-extrabold text-[#006241] underline"
                  >
                    区分・規約を変更
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      {selectedRole === 'cafe' ? '店舗名 *' : '氏名（フルネーム） *'}
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={selectedRole === 'cafe' ? '例：カフェ黒髪' : '例：矢野賞太'}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">ふりがな</label>
                    <input
                      type="text"
                      value={furigana}
                      onChange={(e) => setFurigana(e.target.value)}
                      placeholder="例：やのしょうた"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">活動・希望エリア *</label>
                  <select
                    value={regArea}
                    onChange={(e) => setRegArea(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] bg-white text-sm font-medium"
                    required
                  >
                    {REGISTER_AREA_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    メールアドレス（本登録URL送信先） *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    パスワード（6文字以上） *
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6文字以上の半角英数字"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 px-5 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-sm shadow-sm transition"
                >
                  {authSubmitting ? '送信中...' : '仮登録して確認メールを送る'}
                </button>
              </form>
            )}

            {authStep === 'check_email' && (
              <div className="p-5 rounded-2xl bg-[#F9F9F9] border border-[#D4E9E2] space-y-3">
                <h2 className="font-extrabold text-base text-[#1E3932]">
                  確認メールを送信しました
                </h2>
                <p className="text-xs sm:text-sm text-[#1E3932]/85 leading-relaxed">
                  <strong>{email}</strong> 宛に本登録用の確認メールをお送りしました。
                  メール内のリンクをクリックすると本登録が完了し、自動でログインします。
                </p>
                <button
                  type="button"
                  onClick={() => setAuthStep('login')}
                  className="px-4 py-2 rounded-full border border-[#006241] text-[#006241] text-xs font-extrabold hover:bg-[#D4E9E2]/50"
                >
                  ログイン画面へ戻る
                </button>
              </div>
            )}

            {authStep === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold mb-1">メールアドレス</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">パスワード</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 px-5 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-sm shadow-sm transition"
                >
                  {authSubmitting ? 'ログイン中...' : 'ログインする'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 3. ログイン済み カフェスタ メインダッシュボード
  // ==========================================
  return (
    <div className="min-h-screen bg-[#F2F0EB] text-[#1E3932] font-sans pb-16">
      {toast && (
        <div className="fixed bottom-5 right-5 left-5 sm:left-auto sm:max-w-md z-50">
          <div
            className={`flex items-center gap-3 px-5 py-3.5 rounded-full shadow-2xl border text-xs sm:text-sm font-bold ${
              toast.type === 'info'
                ? 'bg-[#1E3932] text-white border-[#2D5A4C]'
                : 'bg-[#006241] text-white border-[#CBA258]/60'
            }`}
          >
            <CheckCircleIcon className="w-5 h-5 text-[#CBA258] shrink-0" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* トップヘッダー＆4ロール切替バー */}
      <header className="sticky top-0 z-40 bg-[#1E3932] text-white shadow-md border-b border-[#006241]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#00704A] border-2 border-white/90 flex items-center justify-center text-white shadow-md">
                <CoffeeIcon className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-lg tracking-wide text-white">
                    カフェスタ
                  </span>
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932] tracking-wider">
                    CAFE DE STUDY
                  </span>
                  <span className="text-[11px] text-[#D4E9E2] hidden sm:inline">
                    • {profile.full_name}
                  </span>
                </div>
                <p className="text-[11px] text-[#D4E9E2] font-medium">
                  いつものカフェ空間で、熊大生と1対1のパーソナル学習
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-full border border-[#2D5A4C] bg-[#142722] hover:bg-[#006241] text-[11px] font-bold text-[#D4E9E2] hover:text-white transition"
            >
              ログアウト
            </button>
          </div>

          <div className="flex items-center bg-[#142722] p-1 rounded-full border border-[#2D5A4C] overflow-x-auto">
            <button
              onClick={() => setActiveRole('student')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                activeRole === 'student'
                  ? 'bg-[#00704A] text-white shadow-sm ring-1 ring-white/25'
                  : 'text-[#D4E9E2]/80 hover:text-white'
              }`}
            >
              <BookOpenIcon className="w-3.5 h-3.5" />
              受講生・保護者
            </button>
            <button
              onClick={() => setActiveRole('tutor')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                activeRole === 'tutor'
                  ? 'bg-[#00704A] text-white shadow-sm ring-1 ring-white/25'
                  : 'text-[#D4E9E2]/80 hover:text-white'
              }`}
            >
              <GradIcon className="w-3.5 h-3.5" />
              家庭教師（講師）
              {bookings.filter((b) => b.status === 'pending').length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 bg-[#CBA258] text-[#1E3932] font-extrabold text-[10px] rounded-full">
                  {bookings.filter((b) => b.status === 'pending').length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveRole('cafe')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                activeRole === 'cafe'
                  ? 'bg-[#CBA258] text-[#1E3932] shadow-sm font-extrabold'
                  : 'text-[#D4E9E2]/80 hover:text-white'
              }`}
            >
              <StoreIcon className="w-3.5 h-3.5" />
              提携カフェ（店舗）
            </button>
            <button
              onClick={() => setActiveRole('admin')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                activeRole === 'admin'
                  ? 'bg-[#D4E9E2] text-[#1E3932] shadow-sm'
                  : 'text-[#D4E9E2]/80 hover:text-white'
              }`}
            >
              <DashboardIcon className="w-3.5 h-3.5" />
              運営管理
            </button>
          </div>
        </div>
      </header>

      <div className="bg-[#D4E9E2] border-b border-[#B7D7CD] px-4 py-2">
        <div className="max-w-6xl mx-auto flex items-center gap-2 text-xs text-[#1E3932]">
          <SparklesIcon className="w-4 h-4 text-[#006241] shrink-0" />
          <span>
            <strong>4者リアルタイム連動デモ：</strong>
            「提携カフェ（店舗）」画面で<strong>新規クーポン発行</strong>や<strong>空き席配信</strong>を行うと、即座に「受講生・保護者」画面の予約フォームに反映されます！
          </span>
        </div>
      </div>

      {/* 1. 受講生・保護者画面 */}
      {activeRole === 'student' && (
        <main className="max-w-5xl mx-auto px-4 pt-6 space-y-5">
          {flashOffer && flashOffer.active && (
            <div className="bg-gradient-to-r from-[#1E3932] to-[#006241] text-white rounded-3xl p-4 sm:p-5 shadow-md border border-[#CBA258]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#CBA258] text-[#1E3932] flex items-center justify-center shrink-0 mt-0.5 shadow">
                  <ZapIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932]">
                      提携カフェ速報 • {flashOffer.postedAt}
                    </span>
                    <span className="text-xs text-[#D4E9E2] font-bold">
                      残り {flashOffer.seatsLeft} 席
                    </span>
                  </div>
                  <p className="font-extrabold text-sm sm:text-base mt-1 leading-snug">
                    {flashOffer.headline}
                  </p>
                </div>
              </div>
              <button
                onClick={handleApplyFlashOffer}
                className="px-4 py-2.5 rounded-full bg-[#CBA258] hover:bg-[#b88f46] text-[#1E3932] font-extrabold text-xs sm:text-sm whitespace-nowrap shadow transition self-start sm:self-center"
              >
                この特典で申し込む →
              </button>
            </div>
          )}

          <div className="flex gap-2 bg-white p-1.5 rounded-full shadow-sm border border-[#E2DFD7]">
            <button
              onClick={() => setStudentSubTab('search')}
              className={`flex-1 py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                studentSubTab === 'search'
                  ? 'bg-[#006241] text-white shadow-sm'
                  : 'text-[#1E3932]/70 hover:bg-[#F2F0EB]'
              }`}
            >
              <SearchIcon className="w-4 h-4" />
              カフェ・日時・クーポンから講師を探す
            </button>
            <button
              onClick={() => setStudentSubTab('bookings')}
              className={`flex-1 py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
                studentSubTab === 'bookings'
                  ? 'bg-[#006241] text-white shadow-sm'
                  : 'text-[#1E3932]/70 hover:bg-[#F2F0EB]'
              }`}
            >
              <TicketIcon className="w-4 h-4" />
              予約・合流チャット・クーポン提示
              <span className="px-2 py-0.5 text-xs rounded-full bg-[#D4E9E2] text-[#006241] font-extrabold">
                {bookings.length}
              </span>
            </button>
          </div>

          {studentSubTab === 'search' && (
            <div className="space-y-6">
              <section className="bg-white rounded-3xl p-5 sm:p-7 shadow-sm border border-[#E2DFD7]">
                <div className="flex items-center gap-2.5 mb-5">
                  <span className="px-3 py-1 rounded-full bg-[#006241] text-white text-xs font-extrabold tracking-wider">
                    STEP 1
                  </span>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#1E3932]">
                    希望の「日時」「エリア」「カフェ・クーポン」を指定
                  </h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 space-y-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-sm font-bold text-[#1E3932] mb-2">
                        <CalendarIcon className="w-4 h-4 text-[#006241]" />
                        1. 希望する日付・時間帯
                      </label>
                      <div className="grid grid-cols-1 gap-1.5">
                        {UPCOMING_DATES.map((d, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedDateIndex(idx)}
                            className={`text-left px-3.5 py-2 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center justify-between transition ${
                              selectedDateIndex === idx
                                ? 'bg-[#D4E9E2]/65 border-[#006241] text-[#1E3932] ring-2 ring-[#006241]/20'
                                : 'bg-[#F9F9F9] border-[#E2DFD7] text-[#1E3932]/80 hover:bg-[#F2F0EB]'
                            }`}
                          >
                            <span>{d.label}</span>
                            {selectedDateIndex === idx && (
                              <CheckCircleIcon className="w-4 h-4 text-[#006241]" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-sm font-bold text-[#1E3932] mb-1.5">
                        <MapPinIcon className="w-4 h-4 text-[#006241]" />
                        2. 希望エリア（熊本市内）
                      </label>
                      <select
                        value={selectedAreaId}
                        onChange={(e) => handleAreaChange(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] bg-white text-sm font-bold text-[#1E3932] focus:outline-none focus:ring-2 focus:ring-[#006241]"
                      >
                        {AREAS.map((area) => (
                          <option key={area.id} value={area.id}>
                            {area.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-bold text-[#1E3932]/80 mb-1">
                          生徒の学年
                        </label>
                        <select
                          value={studentGrade}
                          onChange={(e) => setStudentGrade(e.target.value)}
                          className="w-full px-3 py-2 rounded-2xl border border-[#CBD5E1] text-xs sm:text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#006241]"
                        >
                          <option>小学生</option>
                          <option>中学1年</option>
                          <option>中学2年</option>
                          <option>中学3年（受験生）</option>
                          <option>高校1年</option>
                          <option>高校2年</option>
                          <option>高校3年（受験生）</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#1E3932]/80 mb-1">
                          希望科目
                        </label>
                        <select
                          value={selectedSubject}
                          onChange={(e) => setSelectedSubject(e.target.value)}
                          className="w-full px-3 py-2 rounded-2xl border border-[#CBD5E1] text-xs sm:text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-[#006241]"
                        >
                          <option>数学</option>
                          <option>英語</option>
                          <option>国語</option>
                          <option>理科（物理・化学・生物）</option>
                          <option>社会</option>
                          <option>小中学生全教科</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-sm font-bold text-[#1E3932]">
                        <CoffeeIcon className="w-4 h-4 text-[#006241]" />
                        3. 勉強する場所を選ぶ（提携カフェはクーポン利用可！）
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 bg-[#F2F0EB] p-1 rounded-2xl">
                      <button
                        type="button"
                        onClick={() => setVenueMode('partner')}
                        className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                          venueMode === 'partner'
                            ? 'bg-[#1E3932] text-white shadow-xs'
                            : 'text-[#1E3932]/75 hover:text-[#1E3932]'
                        }`}
                      >
                        <StarIcon className="w-3.5 h-3.5 text-[#CBA258]" filled />
                        ★カフェスタ提携店（特典付）
                      </button>
                      <button
                        type="button"
                        onClick={() => setVenueMode('general')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          venueMode === 'general'
                            ? 'bg-[#1E3932] text-white shadow-xs'
                            : 'text-[#1E3932]/75 hover:text-[#1E3932]'
                        }`}
                      >
                        一般カフェ・ファミレス指定
                      </button>
                    </div>

                    {venueMode === 'partner' ? (
                      <div className="space-y-3">
                        {areaPartnerCafes.length === 0 ? (
                          <div className="p-4 rounded-2xl bg-[#F9F9F9] border border-dashed border-[#CBD5E1] text-xs text-[#1E3932]/75">
                            このエリアにはまだ提携カフェが登録されていません。「一般カフェ・ファミレス指定」からスタバやコメダ等をご指定ください。
                          </div>
                        ) : (
                          <>
                            <div className="space-y-2">
                              {areaPartnerCafes.map((cafe) => {
                                const isSelected = currentPartnerCafe?.id === cafe.id;
                                return (
                                  <div
                                    key={cafe.id}
                                    onClick={() => handleSelectPartnerCafe(cafe.id)}
                                    className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                                      isSelected
                                        ? 'bg-[#D4E9E2]/50 border-[#006241] ring-2 ring-[#006241]/20'
                                        : 'bg-white border-[#E2DFD7] hover:bg-[#F9F9F9]'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="px-2 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932] text-[10px] font-extrabold">
                                            ★提携カフェ
                                          </span>
                                          <span className="font-extrabold text-sm text-[#1E3932]">
                                            {cafe.name}
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-[#1E3932]/70 mt-1">
                                          {cafe.address}
                                        </p>
                                        <div className="flex flex-wrap gap-1 mt-1.5">
                                          {cafe.features.map((f, i) => (
                                            <span
                                              key={i}
                                              className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#B7D7CD] text-[#006241] font-bold"
                                            >
                                              {f}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                      <div className="text-right shrink-0">
                                        {cafe.accepting ? (
                                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#006241] text-white text-[10px] font-bold">
                                            受入OK（残{cafe.availableSeats}席）
                                          </span>
                                        ) : (
                                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-stone-200 text-stone-600 text-[10px] font-bold">
                                            現在混雑中
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="bg-[#F9F9F9] rounded-2xl p-3.5 border border-[#E2DFD7]">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-extrabold text-[#1E3932] flex items-center gap-1.5">
                                  <TicketIcon className="w-4 h-4 text-[#006241]" />
                                  店舗発行クーポンを選択（予約に自動添付）
                                </span>
                                <span className="text-[11px] text-[#006241] font-bold">
                                  {availableCouponsForCafe.length}件利用可能
                                </span>
                              </div>

                              {availableCouponsForCafe.length === 0 ? (
                                <p className="text-xs text-[#1E3932]/65 py-2">
                                  現在この店舗で発行中のクーポンはありません。
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {availableCouponsForCafe.map((cp) => {
                                    const isChosen = selectedCouponId === cp.id;
                                    const remaining = cp.limitCount - cp.usedCount;
                                    return (
                                      <div
                                        key={cp.id}
                                        onClick={() => setSelectedCouponId(cp.id)}
                                        className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between gap-2 ${
                                          isChosen
                                            ? 'bg-white border-[#CBA258] ring-2 ring-[#CBA258]/35 shadow-2xs'
                                            : 'bg-white/80 border-[#E2DFD7] hover:bg-white'
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="px-2 py-0.5 rounded-md bg-[#1E3932] text-[#CBA258] text-[10px] font-extrabold">
                                              {cp.valueText}
                                            </span>
                                            <span className="text-[10px] text-[#1E3932]/65">
                                              {cp.condition}（残り{remaining}枚）
                                            </span>
                                          </div>
                                          <p className="font-bold text-xs text-[#1E3932] mt-1">
                                            {cp.title}
                                          </p>
                                        </div>
                                        <div
                                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                                            isChosen
                                              ? 'bg-[#006241] border-[#006241] text-white'
                                              : 'border-[#CBD5E1]'
                                          }`}
                                        >
                                          {isChosen && <CheckIcon className="w-3 h-3" />}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3 bg-[#F9F9F9] p-4 rounded-2xl border border-[#E2DFD7]">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {GENERAL_STORE_PRESETS.map((chain) => (
                            <button
                              key={chain.id}
                              type="button"
                              onClick={() => handleChainChange(chain.id)}
                              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                                selectedChainId === chain.id
                                  ? 'bg-[#1E3932] text-white border-[#1E3932]'
                                  : 'bg-white text-[#1E3932] border-[#E2DFD7] hover:bg-[#F2F0EB]'
                              }`}
                            >
                              <span>{chain.icon}</span>
                              <span className="truncate">{chain.name}</span>
                            </button>
                          ))}
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#1E3932]/80 mb-1">
                            具体的な店舗名（変更・自由入力OK）
                          </label>
                          <input
                            type="text"
                            value={customStoreName}
                            onChange={(e) => setCustomStoreName(e.target.value)}
                            placeholder="例：スターバックス 熊本下通店"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#006241]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <section>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="px-3 py-1 rounded-full bg-[#1E3932] text-white text-xs font-extrabold tracking-wider">
                      STEP 2
                    </span>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#1E3932]">
                      この条件で駆けつけられる講師（{matchedTutors.length}名）
                    </h2>
                  </div>
                  <div className="text-xs text-[#1E3932] bg-white px-3.5 py-1.5 rounded-full border border-[#D4E9E2] inline-flex items-center gap-1.5 self-start">
                    <NavIcon className="w-3.5 h-3.5 text-[#006241]" />
                    <span>
                      <strong>{AREAS.find((a) => a.id === selectedAreaId)?.name}</strong> ×{' '}
                      <strong>{currentSchedule.label}</strong>
                    </span>
                  </div>
                </div>

                {matchedTutors.length === 0 ? (
                  <div className="bg-white rounded-3xl p-8 text-center border border-[#E2DFD7]">
                    <AlertIcon className="w-8 h-8 text-[#006241] mx-auto mb-2" />
                    <h3 className="font-bold text-[#1E3932] mb-1">
                      選択された日時・エリアに対応可能な講師が見つかりませんでした
                    </h3>
                    <p className="text-xs text-[#1E3932]/70">
                      別の時間帯や近隣エリアに変更するか、「家庭教師（講師）」画面で稼働スケジュールを追加してみてください。
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {matchedTutors.map((tutor) => {
                      const isHomeCafeTutor =
                        venueMode === 'partner' &&
                        currentPartnerCafe &&
                        tutor.homeCafeId === currentPartnerCafe.id;

                      return (
                        <div
                          key={tutor.id}
                          className={`bg-white rounded-3xl p-5 border shadow-sm hover:shadow-md transition flex flex-col justify-between ${
                            isHomeCafeTutor
                              ? 'border-[#CBA258] ring-1 ring-[#CBA258]/40'
                              : 'border-[#E2DFD7]'
                          }`}
                        >
                          <div>
                            {isHomeCafeTutor && (
                              <div className="mb-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#CBA258]/20 text-[#8A6421] text-[11px] font-extrabold">
                                <StarIcon className="w-3.5 h-3.5 text-[#CBA258]" filled />
                                この提携カフェをよく利用するホーム講師
                              </div>
                            )}

                            <div className="flex items-start gap-3.5 mb-3">
                              <div
                                className={`w-14 h-14 rounded-full ${tutor.avatarBg} text-white flex items-center justify-center font-extrabold text-base shrink-0 shadow-sm border-2 border-[#D4E9E2]`}
                              >
                                {tutor.initials}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-extrabold text-lg text-[#1E3932]">
                                    {tutor.name}
                                  </h3>
                                  {tutor.verified ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#D4E9E2] text-[#006241]">
                                      <ShieldIcon className="w-3.5 h-3.5 text-[#006241]" />
                                      学生証確認済
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F2F0EB] text-[#1E3932]/70">
                                      書類確認中
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-bold text-[#1E3932]/75 mt-0.5">
                                  {tutor.university}
                                </p>
                                <div className="flex items-center gap-3 mt-1.5 text-xs text-[#1E3932]/80">
                                  <span className="inline-flex items-center gap-1 font-bold text-[#9C7630]">
                                    <StarIcon className="w-3.5 h-3.5 text-[#CBA258]" filled />
                                    {tutor.rating.toFixed(1)} ({tutor.reviewCount}件)
                                  </span>
                                  <span className="inline-flex items-center gap-1 bg-[#F2F0EB] px-2.5 py-0.5 rounded-full font-medium">
                                    <BikeIcon className="w-3.5 h-3.5 text-[#006241]" />
                                    {tutor.transport}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5 mb-3">
                              {tutor.subjects.map((subj) => (
                                <span
                                  key={subj}
                                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                                    subj.includes(selectedSubject) ||
                                    selectedSubject.includes(subj)
                                      ? 'bg-[#006241] text-white'
                                      : 'bg-[#F2F0EB] text-[#1E3932]/80'
                                  }`}
                                >
                                  {subj}
                                </span>
                              ))}
                            </div>

                            <p className="text-xs sm:text-sm text-[#1E3932]/85 leading-relaxed bg-[#F9F9F9] border border-[#F2F0EB] p-3.5 rounded-2xl mb-4">
                              {tutor.bio}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#F2F0EB] flex items-center justify-between gap-3">
                            <div>
                              <span className="text-[11px] text-[#1E3932]/60 block">
                                指導料（税込）
                              </span>
                              <span className="text-lg font-extrabold text-[#1E3932]">
                                ¥{tutor.hourlyRate.toLocaleString()}
                                <span className="text-xs font-normal text-[#1E3932]/60">
                                  {' '}
                                  / 1時間
                                </span>
                              </span>
                            </div>
                            <button
                              onClick={() => setConfirmModalTutor(tutor)}
                              className="px-5 py-2.5 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-xs sm:text-sm shadow-sm transition flex items-center gap-1.5"
                            >
                              <span>このカフェに呼ぶ</span>
                              <ChevronRightIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {studentSubTab === 'bookings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-3">
                <h3 className="font-extrabold text-[#1E3932] text-base px-1">
                  マッチング予約一覧（{bookings.length}件）
                </h3>
                {bookings.map((b) => {
                  const tutor = tutors.find((t) => t.id === b.tutorId);
                  const isSelected = activeChatBookingId === b.id;
                  return (
                    <div
                      key={b.id}
                      onClick={() => setActiveChatBookingId(b.id)}
                      className={`p-4 rounded-3xl border cursor-pointer transition ${
                        isSelected
                          ? 'bg-white border-[#006241] ring-2 ring-[#006241]/20 shadow-sm'
                          : 'bg-white/85 border-[#E2DFD7] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        {b.status === 'approved' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#D4E9E2] text-[#006241]">
                            ✓ マッチング成立
                          </span>
                        )}
                        {b.status === 'pending' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#CBA258]/25 text-[#8A6421]">
                            ⏳ 講師の承認待ち
                          </span>
                        )}
                        {b.status === 'declined' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                            辞退されました
                          </span>
                        )}
                        <span className="text-xs font-bold text-[#1E3932]/60">{b.dateLabel}</span>
                      </div>

                      <div className="font-extrabold text-[#1E3932] text-sm mb-1 flex items-center gap-1.5">
                        <CoffeeIcon className="w-4 h-4 text-[#006241] shrink-0" />
                        <span className="truncate">{b.storeName}</span>
                      </div>

                      {b.couponTitle && (
                        <div className="mt-1.5 mb-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#1E3932] text-[#CBA258] text-[11px] font-bold">
                          <TicketIcon className="w-3 h-3" />
                          <span className="truncate max-w-[230px]">{b.couponTitle}</span>
                        </div>
                      )}

                      <p className="text-xs text-[#1E3932]/80">
                        担当講師：<strong>{tutor?.name}</strong>（{tutor?.university}）
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-7 space-y-4">
                {(() => {
                  const selectedBooking =
                    bookings.find((b) => b.id === activeChatBookingId) || bookings[0];
                  if (!selectedBooking) return null;
                  const tutor = tutors.find((t) => t.id === selectedBooking.tutorId);

                  return (
                    <>
                      {selectedBooking.isPartnerCafe && selectedBooking.couponTitle && (
                        <div className="bg-gradient-to-br from-[#1E3932] via-[#006241] to-[#1E3932] text-white rounded-3xl p-5 shadow-md border border-[#CBA258]/60">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932] text-[10px] font-extrabold tracking-wider">
                                <QrCodeIcon className="w-3 h-3" />
                                提携カフェ デジタルクーポンパス
                              </span>
                              <h4 className="font-extrabold text-base sm:text-lg mt-2">
                                {selectedBooking.couponTitle}
                              </h4>
                              <p className="text-xs text-[#D4E9E2] mt-0.5">
                                対象店舗：{selectedBooking.storeName}
                              </p>
                            </div>

                            <div className="bg-white text-[#1E3932] px-3 py-2 rounded-2xl text-center shrink-0 shadow">
                              <span className="text-[10px] font-bold text-[#1E3932]/60 block">
                                クーポン番号
                              </span>
                              <span className="font-mono font-extrabold text-xs sm:text-sm tracking-wider">
                                {selectedBooking.couponCode}
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs">
                            {selectedBooking.couponRedeemed ? (
                              <span className="inline-flex items-center gap-1.5 text-[#CBA258] font-extrabold">
                                <CheckCircleIcon className="w-4 h-4" />
                                店頭にて利用済み（消込完了）
                              </span>
                            ) : selectedBooking.status === 'approved' ? (
                              <span className="text-[#D4E9E2]">
                                ※ 入店時にレジスタッフへこの画面をご提示ください
                              </span>
                            ) : (
                              <span className="text-white/75">
                                ※ 講師の予約承認後に店頭でご利用いただけます
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="bg-white rounded-3xl border border-[#E2DFD7] shadow-sm overflow-hidden flex flex-col h-[460px]">
                        <div className="p-4 bg-[#1E3932] text-white flex items-center justify-between gap-2">
                          <div>
                            <div className="font-extrabold text-sm sm:text-base">
                              {selectedBooking.storeName}
                            </div>
                            <p className="text-xs text-[#D4E9E2] mt-0.5">
                              {selectedBooking.dateLabel} ／ 講師：{tutor?.name}
                            </p>
                          </div>

                          {selectedBooking.status === 'approved' && (
                            <div>
                              {selectedBooking.sessionState === 'scheduled' && (
                                <button
                                  onClick={() =>
                                    handleUpdateSessionState(selectedBooking.id, 'in_progress')
                                  }
                                  className="px-3.5 py-1.5 rounded-full bg-[#00704A] hover:bg-[#008256] text-white border border-white/20 text-xs font-bold shadow"
                                >
                                  カフェ到着・指導開始
                                </button>
                              )}
                              {selectedBooking.sessionState === 'in_progress' && (
                                <button
                                  onClick={() =>
                                    handleUpdateSessionState(selectedBooking.id, 'completed')
                                  }
                                  className="px-3.5 py-1.5 rounded-full bg-[#CBA258] hover:bg-[#b88f46] text-[#1E3932] text-xs font-extrabold shadow"
                                >
                                  指導終了を報告
                                </button>
                              )}
                              {selectedBooking.sessionState === 'completed' && (
                                <span className="px-3 py-1 rounded-full bg-[#142722] text-[#D4E9E2] text-xs font-bold">
                                  ✓ 指導完了済
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F9F9F9]">
                          {selectedBooking.status === 'pending' ? (
                            <div className="h-full flex flex-col items-center justify-center text-center p-6">
                              <ClockIcon className="w-10 h-10 text-[#006241] mb-2" />
                              <p className="font-bold text-[#1E3932] text-sm">
                                現在、{tutor?.name}講師の承認待ちです
                              </p>
                              <p className="text-xs text-[#1E3932]/70 mt-1 max-w-sm">
                                上部の「家庭教師（講師）」タブから承認すると、合流チャットとクーポンが有効になります。
                              </p>
                            </div>
                          ) : (
                            <>
                              {selectedBooking.messages.map((m) => {
                                const isMe = m.sender === 'student';
                                return (
                                  <div
                                    key={m.id}
                                    className={`flex flex-col ${
                                      isMe ? 'items-end' : 'items-start'
                                    }`}
                                  >
                                    <span className="text-[10px] text-[#1E3932]/60 mb-0.5 px-1">
                                      {m.senderName} • {m.time}
                                    </span>
                                    <div
                                      className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                                        isMe
                                          ? 'bg-[#006241] text-white rounded-br-sm'
                                          : 'bg-white text-[#1E3932] border border-[#E2DFD7] rounded-bl-sm'
                                      }`}
                                    >
                                      {m.text}
                                    </div>
                                  </div>
                                );
                              })}
                            </>
                          )}
                        </div>

                        {selectedBooking.status === 'approved' && (
                          <div className="p-3 bg-white border-t border-[#E2DFD7] space-y-2">
                            <div className="flex gap-1.5 overflow-x-auto pb-1">
                              {[
                                '入り口近くの窓際席にいます！',
                                '店舗に到着しました！',
                                '白いスニーカーと紺のバッグが目印です',
                              ].map((preset, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() =>
                                    handleSendMessage(selectedBooking.id, preset, 'student')
                                  }
                                  className="text-[11px] px-3 py-1 rounded-full bg-[#F2F0EB] hover:bg-[#D4E9E2] text-[#1E3932] font-medium whitespace-nowrap border border-[#E2DFD7]"
                                >
                                  ＋ {preset}
                                </button>
                              ))}
                            </div>

                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleSendMessage(selectedBooking.id, chatInput, 'student');
                              }}
                              className="flex gap-2"
                            >
                              <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                placeholder="座席の場所や合流メッセージを入力..."
                                className="flex-1 px-4 py-2 rounded-full border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#006241]"
                              />
                              <button
                                type="submit"
                                className="px-4 py-2 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-bold text-sm"
                              >
                                <SendIcon className="w-4 h-4" />
                              </button>
                            </form>
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </main>
      )}

      {/* 2. 家庭教師（講師）画面 */}
      {activeRole === 'tutor' && (
        <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
          <div className="bg-[#006241] text-white rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-13 h-13 rounded-full ${activeTutor.avatarBg} border-2 border-[#D4E9E2] flex items-center justify-center font-extrabold text-base shrink-0 shadow`}
              >
                {activeTutor.initials}
              </div>
              <div>
                <span className="text-[11px] font-bold text-[#D4E9E2] block">
                  パートナー講師マイページ（デモ操作中の講師アカウント）
                </span>
                <h2 className="font-extrabold text-lg">{activeTutor.name} 先生</h2>
                <p className="text-xs text-white/85">{activeTutor.university}</p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1">
              <label className="text-[11px] text-[#D4E9E2] font-bold">
                別の講師アカウントに切り替えて試す：
              </label>
              <select
                value={selectedTutorId}
                onChange={(e) => setSelectedTutorId(e.target.value)}
                className="px-4 py-2 rounded-full bg-[#1E3932] text-white border border-[#2D5A4C] text-xs sm:text-sm font-bold focus:outline-none"
              >
                {tutors.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}（{t.university.split(' ')[1]}）
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm">
                <h3 className="font-extrabold text-[#1E3932] text-base sm:text-lg flex items-center gap-2 mb-4">
                  <CoffeeIcon className="w-5 h-5 text-[#006241]" />
                  あなた宛のカフェ指導リクエスト
                </h3>

                {(() => {
                  const myBookings = bookings.filter((b) => b.tutorId === activeTutor.id);
                  if (myBookings.length === 0) {
                    return (
                      <div className="text-center py-8 bg-[#F9F9F9] rounded-2xl border border-dashed border-[#CBD5E1]">
                        <p className="text-sm font-bold text-[#1E3932]/80">
                          現在、この講師宛のリクエストはありません
                        </p>
                        <p className="text-xs text-[#1E3932]/60 mt-1">
                          「受講生・保護者」画面から申請するとここに届きます！
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-4">
                      {myBookings.map((b) => (
                        <div
                          key={b.id}
                          className="p-4 rounded-2xl border border-[#E2DFD7] bg-[#F9F9F9] space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#1E3932] text-white">
                              {b.dateLabel}
                            </span>
                            {b.status === 'pending' && (
                              <span className="text-xs font-bold text-[#8A6421] bg-[#CBA258]/25 px-3 py-0.5 rounded-full">
                                要対応（承認待ち）
                              </span>
                            )}
                            {b.status === 'approved' && (
                              <span className="text-xs font-bold text-[#006241] bg-[#D4E9E2] px-3 py-0.5 rounded-full">
                                承認済み・確定
                              </span>
                            )}
                            {b.status === 'declined' && (
                              <span className="text-xs font-bold text-stone-500 bg-stone-200 px-3 py-0.5 rounded-full">
                                辞退済み
                              </span>
                            )}
                          </div>

                          <div className="bg-white p-3.5 rounded-2xl border border-[#E2DFD7] space-y-1.5 text-xs sm:text-sm">
                            <div className="flex items-center gap-1.5 font-extrabold text-[#1E3932]">
                              <MapPinIcon className="w-4 h-4 text-[#006241] shrink-0" />
                              <span>指定店舗：{b.storeName}</span>
                            </div>
                            {b.couponTitle && (
                              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D4E9E2]/60 text-[#006241] text-xs font-bold">
                                <TicketIcon className="w-3.5 h-3.5" />
                                <span>適用クーポン：{b.couponTitle}</span>
                              </div>
                            )}
                            <p className="text-[#1E3932]/85">
                              <strong>受講生：</strong>
                              {b.studentName}
                            </p>
                            <p className="text-[#1E3932]/85">
                              <strong>希望科目：</strong>
                              {b.subject}
                            </p>
                            <p className="text-[#1E3932]/75 bg-[#F2F0EB] p-2.5 rounded-xl text-xs">
                              「{b.note}」
                            </p>
                            <p className="text-xs font-extrabold text-[#006241] pt-1">
                              報酬見込：¥{(activeTutor.hourlyRate * b.hours).toLocaleString()}（
                              {b.hours}時間）
                            </p>
                          </div>

                          {b.status === 'pending' && (
                            <div className="flex gap-2 pt-1">
                              <button
                                onClick={() => handleBookingDecision(b.id, 'approved')}
                                className="flex-1 py-2.5 px-4 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-1.5"
                              >
                                <CheckIcon className="w-4 h-4" />
                                この店舗で行ける（承認）
                              </button>
                              <button
                                onClick={() => handleBookingDecision(b.id, 'declined')}
                                className="py-2.5 px-4 rounded-full bg-white hover:bg-[#F2F0EB] text-[#1E3932]/75 border border-[#CBD5E1] font-bold text-xs sm:text-sm"
                              >
                                辞退
                              </button>
                            </div>
                          )}

                          {b.status === 'approved' && (
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-xs text-[#1E3932]/70">
                                受講生画面のチャットと連動中
                              </span>
                              <button
                                onClick={() => {
                                  setActiveRole('student');
                                  setStudentSubTab('bookings');
                                  setActiveChatBookingId(b.id);
                                }}
                                className="text-xs font-bold text-[#006241] underline"
                              >
                                合流チャットを確認 →
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-extrabold text-[#1E3932] text-base flex items-center gap-2">
                    <MapPinIcon className="w-5 h-5 text-[#006241]" />
                    行ける範囲（対応エリア）の登録
                  </h3>
                  <span className="text-[11px] font-bold text-[#006241] bg-[#D4E9E2] px-2.5 py-0.5 rounded-full">
                    即時反映
                  </span>
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-bold text-[#1E3932]/85 mb-1.5">
                    主な移動手段
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {['自転車', '原付バイク', '自家用車', '自転車・市電'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateTutorTransport(mode)}
                        className={`py-2 px-2 rounded-full text-xs font-bold border transition ${
                          activeTutor.transport === mode
                            ? 'bg-[#1E3932] text-white border-[#1E3932]'
                            : 'bg-[#F9F9F9] text-[#1E3932] border-[#E2DFD7] hover:bg-[#F2F0EB]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {AREAS.map((area) => {
                    const checked = activeTutor.areas.includes(area.id);
                    return (
                      <label
                        key={area.id}
                        onClick={() => toggleTutorArea(area.id)}
                        className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition ${
                          checked
                            ? 'bg-[#D4E9E2]/60 border-[#006241] text-[#1E3932]'
                            : 'bg-white border-[#E2DFD7] text-[#1E3932]/75 hover:bg-[#F9F9F9]'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-xs sm:text-sm">{area.name}</div>
                          <div className="text-[11px] text-[#1E3932]/65">{area.desc}</div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                            checked
                              ? 'bg-[#006241] border-[#006241] text-white'
                              : 'border-[#CBD5E1] bg-white'
                          }`}
                        >
                          {checked && <CheckIcon className="w-3.5 h-3.5" />}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-extrabold text-[#1E3932] text-base flex items-center gap-2">
                    <ClockIcon className="w-5 h-5 text-[#006241]" />
                    指導可能な曜日・時間帯
                  </h3>
                  <span className="text-[11px] font-bold text-[#006241] bg-[#D4E9E2] px-2.5 py-0.5 rounded-full">
                    即時反映
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TIME_SLOTS.map((slot) => {
                    const active = activeTutor.slots.includes(slot.id);
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => toggleTutorSlot(slot.id)}
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between transition ${
                          active
                            ? 'bg-[#D4E9E2]/60 border-[#006241] text-[#1E3932] font-bold'
                            : 'bg-[#F9F9F9] border-[#E2DFD7] text-[#1E3932]/55'
                        }`}
                      >
                        <span className="text-xs sm:text-sm">{slot.label}</span>
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-extrabold ${
                            active
                              ? 'bg-[#006241] text-white'
                              : 'bg-[#E2DFD7] text-[#1E3932]/70'
                          }`}
                        >
                          {active ? '受付中' : '不可'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* 3. 提携カフェ（店舗オーナー）画面 */}
      {activeRole === 'cafe' && (
        <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
          <div className="bg-[#1E3932] text-white rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 border border-[#006241]">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-13 h-13 rounded-2xl bg-[#CBA258] text-[#1E3932] flex items-center justify-center shrink-0 shadow">
                <StoreIcon className="w-7 h-7" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#00704A] text-white">
                    カフェスタ公式パートナー店舗管理
                  </span>
                  <span className="text-xs text-[#D4E9E2]">
                    {AREAS.find((a) => a.id === activePartnerCafe.areaId)?.name}
                  </span>
                </div>
                <h2 className="font-extrabold text-lg sm:text-xl mt-1">
                  {activePartnerCafe.name}
                </h2>
                <p className="text-xs text-[#D4E9E2]/80">{activePartnerCafe.address}</p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1.5">
              <label className="text-[11px] text-[#D4E9E2] font-bold">
                操作する提携店舗を切り替え：
              </label>
              <select
                value={selectedCafeAdminId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedCafeAdminId(nextId);
                  const firstCp = coupons.find((c) => c.cafeId === nextId);
                  if (firstCp) setFlashCouponId(firstCp.id);
                }}
                className="px-4 py-2 rounded-full bg-[#142722] text-white border border-[#2D5A4C] text-xs sm:text-sm font-bold focus:outline-none"
              >
                {partnerCafes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6 bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-[#1E3932]/65">
                    現在のカフェスタ学習受入ステータス
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`w-3 h-3 rounded-full ${
                        activePartnerCafe.accepting
                          ? 'bg-[#006241] animate-pulse'
                          : 'bg-stone-400'
                      }`}
                    />
                    <span className="font-extrabold text-base sm:text-lg text-[#1E3932]">
                      {activePartnerCafe.accepting
                        ? '学習利用 受け入れ中（検索表示ON）'
                        : '混雑中のため一時停止中'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={toggleCafeAccepting}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition ${
                    activePartnerCafe.accepting
                      ? 'bg-[#F2F0EB] text-[#1E3932] hover:bg-stone-200 border border-[#CBD5E1]'
                      : 'bg-[#006241] text-white hover:bg-[#004C32]'
                  }`}
                >
                  <PowerIcon className="w-3.5 h-3.5" />
                  {activePartnerCafe.accepting ? '一時停止する' : '受入を再開'}
                </button>
              </div>

              <div className="pt-3 border-t border-[#F2F0EB] flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-[#1E3932]">
                    提供可能な学習席数（リアルタイム残席）
                  </span>
                  <p className="text-[11px] text-[#1E3932]/65">
                    営業時間：{activePartnerCafe.studyHours}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateCafeSeats(-1)}
                    className="w-8 h-8 rounded-full bg-[#F2F0EB] hover:bg-[#E2DFD7] font-extrabold text-[#1E3932]"
                  >
                    −
                  </button>
                  <span className="font-extrabold text-lg text-[#006241] w-12 text-center">
                    {activePartnerCafe.availableSeats}席
                  </span>
                  <button
                    onClick={() => updateCafeSeats(1)}
                    className="w-8 h-8 rounded-full bg-[#006241] hover:bg-[#004C32] font-extrabold text-white"
                  >
                    ＋
                  </button>
                </div>
              </div>
            </div>

            <div className="md:col-span-3 bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm flex flex-col justify-center">
              <span className="text-xs font-bold text-[#1E3932]/65 flex items-center gap-1">
                <UsersIcon className="w-3.5 h-3.5 text-[#006241]" />
                今月のカフェスタ送客ペア数
              </span>
              <div className="text-3xl font-extrabold text-[#006241] mt-1">
                {activePartnerCafe.totalReferrals}
                <span className="text-sm font-bold text-[#1E3932]/70 ml-1">組（講師+生徒）</span>
              </div>
              <p className="text-[11px] text-[#1E3932]/60 mt-1">
                来店人数ベース：{activePartnerCafe.totalReferrals * 2}名様
              </p>
            </div>

            <div className="md:col-span-3 bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm flex flex-col justify-center">
              <span className="text-xs font-bold text-[#1E3932]/65 flex items-center gap-1">
                <TrendUpIcon className="w-3.5 h-3.5 text-[#CBA258]" />
                提携送客による飲食売上見込
              </span>
              <div className="text-3xl font-extrabold text-[#1E3932] mt-1">
                ¥{activePartnerCafe.totalSales.toLocaleString()}
              </div>
              <p className="text-[11px] text-[#006241] font-bold mt-1">
                ※ アイドルタイムの空席有効活用
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E2DFD7] shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-extrabold text-base sm:text-lg text-[#1E3932] flex items-center gap-2">
                    <TicketIcon className="w-5 h-5 text-[#006241]" />
                    店舗オリジナルクーポンの新規発行
                  </h3>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#D4E9E2] text-[#006241]">
                    発行後すぐ受講生画面に反映
                  </span>
                </div>

                <form onSubmit={handleIssueCoupon} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#1E3932] mb-1">
                      クーポンタイトル（受講生に表示される特典内容） *
                    </label>
                    <input
                      type="text"
                      required
                      value={newCouponTitle}
                      onChange={(e) => setNewCouponTitle(e.target.value)}
                      placeholder="例：雨の日応援！講師＋生徒の2名利用でドリンク2杯目無料"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#006241]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#1E3932] mb-1">
                        特典カテゴリー
                      </label>
                      <select
                        value={newCouponType}
                        onChange={(e) => setNewCouponType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#006241]"
                      >
                        <option>ドリンク無料</option>
                        <option>金額割引</option>
                        <option>フード・スイーツ特典</option>
                        <option>延長無料</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1E3932] mb-1">
                        割引額・バッジ表記
                      </label>
                      <input
                        type="text"
                        value={newCouponValue}
                        onChange={(e) => setNewCouponValue(e.target.value)}
                        placeholder="例：¥300 OFF / 1杯無料"
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#006241]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-[#1E3932] mb-1">
                        利用条件・対象時間帯
                      </label>
                      <input
                        type="text"
                        value={newCouponCondition}
                        onChange={(e) => setNewCouponCondition(e.target.value)}
                        placeholder="例：平日15:00〜19:00限定・初回OK"
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#006241]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#1E3932] mb-1">
                        発行上限枚数
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={newCouponLimit}
                        onChange={(e) => setNewCouponLimit(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#006241]"
                      />
                    </div>
                  </div>

                  <div className="pt-1 flex justify-end">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-sm shadow-sm flex items-center gap-1.5 transition"
                    >
                      <PlusIcon className="w-4 h-4" />
                      この内容でクーポンを発行する
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E2DFD7] shadow-sm">
                <h3 className="font-extrabold text-base text-[#1E3932] mb-3 flex items-center gap-2">
                  <TagIcon className="w-4 h-4 text-[#006241]" />
                  {activePartnerCafe.name} の発行中クーポン一覧
                </h3>

                {(() => {
                  const cafeCoupons = coupons.filter((c) => c.cafeId === activePartnerCafe.id);
                  if (cafeCoupons.length === 0) {
                    return (
                      <p className="text-xs text-[#1E3932]/65 py-4 text-center">
                        まだ発行されたクーポンがありません。上のフォームから作成してください。
                      </p>
                    );
                  }

                  return (
                    <div className="space-y-3">
                      {cafeCoupons.map((cp) => (
                        <div
                          key={cp.id}
                          className={`p-4 rounded-2xl border transition ${
                            cp.active
                              ? 'bg-[#F9F9F9] border-[#E2DFD7]'
                              : 'bg-stone-100/80 border-stone-200 opacity-70'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                                    cp.active
                                      ? 'bg-[#006241] text-white'
                                      : 'bg-stone-300 text-stone-700'
                                  }`}
                                >
                                  {cp.active ? '公開中' : '一時停止'}
                                </span>
                                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-[#1E3932] text-[#CBA258]">
                                  {cp.valueText}
                                </span>
                                <span className="text-xs text-[#1E3932]/65">{cp.condition}</span>
                              </div>
                              <h4 className="font-extrabold text-sm text-[#1E3932] mt-1.5">
                                {cp.title}
                              </h4>
                              <p className="text-xs text-[#1E3932]/75 mt-1">
                                取得・利用数：<strong>{cp.usedCount}</strong> / {cp.limitCount}枚（残り{' '}
                                {Math.max(0, cp.limitCount - cp.usedCount)}枚）
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => toggleCouponActive(cp.id)}
                                className="px-3 py-1.5 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#F2F0EB] text-xs font-bold text-[#1E3932]"
                              >
                                {cp.active ? '停止' : '公開'}
                              </button>
                              <button
                                onClick={() => deleteCoupon(cp.id)}
                                className="p-1.5 rounded-full text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                                title="削除"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="bg-gradient-to-br from-[#1E3932] to-[#006241] text-white rounded-3xl p-5 shadow-sm border border-[#CBA258]/40 space-y-3.5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#CBA258] text-[#1E3932] flex items-center justify-center">
                    <ZapIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base">
                      空き席・タイムセール即時配信
                    </h3>
                    <p className="text-[11px] text-[#D4E9E2]">
                      空いている時間帯に受講生・講師の来店を即募集できます
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div>
                    <label className="block text-[#D4E9E2] font-bold mb-1">
                      席が空いている日時枠
                    </label>
                    <select
                      value={flashDateIndex}
                      onChange={(e) => setFlashDateIndex(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-[#142722] text-white border border-[#2D5A4C] font-bold"
                    >
                      {UPCOMING_DATES.map((d, idx) => (
                        <option key={idx} value={idx}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[#D4E9E2] font-bold mb-1">募集席数</label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={flashSeats}
                        onChange={(e) => setFlashSeats(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-[#142722] text-white border border-[#2D5A4C] font-bold"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[#D4E9E2] font-bold mb-1">
                        セットする特典クーポン
                      </label>
                      <select
                        value={flashCouponId}
                        onChange={(e) => setFlashCouponId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#142722] text-white border border-[#2D5A4C] font-bold"
                      >
                        {coupons
                          .filter((c) => c.cafeId === activePartnerCafe.id && c.active)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.valueText}（{c.title.slice(0, 14)}...）
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleBroadcastFlashOffer}
                  className="w-full py-2.5 px-4 rounded-full bg-[#CBA258] hover:bg-[#b88f46] text-[#1E3932] font-extrabold text-xs sm:text-sm shadow transition"
                >
                  受講生アプリへ空き席速報を配信する
                </button>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm">
                <h3 className="font-extrabold text-base text-[#1E3932] mb-3 flex items-center gap-2">
                  <QrCodeIcon className="w-5 h-5 text-[#006241]" />
                  来客予定・店頭クーポン消込
                </h3>

                {(() => {
                  const cafeBookings = bookings.filter(
                    (b) => b.partnerCafeId === activePartnerCafe.id && b.status !== 'declined'
                  );

                  if (cafeBookings.length === 0) {
                    return (
                      <p className="text-xs text-[#1E3932]/65 py-6 text-center bg-[#F9F9F9] rounded-2xl">
                        現在この店舗でのマッチング予約はありません。
                      </p>
                    );
                  }

                  return (
                    <div className="space-y-3">
                      {cafeBookings.map((b) => {
                        const tutor = tutors.find((t) => t.id === b.tutorId);
                        return (
                          <div
                            key={b.id}
                            className="p-3.5 rounded-2xl bg-[#F9F9F9] border border-[#E2DFD7] space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-[#1E3932]">
                                {b.dateLabel}
                              </span>
                              <span
                                className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                                  b.status === 'approved'
                                    ? 'bg-[#D4E9E2] text-[#006241]'
                                    : 'bg-[#CBA258]/25 text-[#8A6421]'
                                }`}
                              >
                                {b.status === 'approved' ? '予約確定（2名来店）' : '講師承認待ち'}
                              </span>
                            </div>

                            <p className="text-xs text-[#1E3932]/85">
                              受講生：<strong>{b.studentName}</strong> ／ 講師：
                              <strong>{tutor?.name}</strong>
                            </p>

                            {b.couponTitle && (
                              <div className="bg-white p-2.5 rounded-xl border border-[#E2DFD7] text-xs">
                                <div className="flex items-center justify-between">
                                  <span className="font-mono font-bold text-[#006241]">
                                    {b.couponCode}
                                  </span>
                                  {b.couponRedeemed ? (
                                    <span className="text-[11px] font-extrabold text-[#006241]">
                                      ✓ 来店・消込済
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-[#8A6421] font-bold">
                                      未使用
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#1E3932]/80 mt-0.5">
                                  {b.couponTitle}
                                </p>
                              </div>
                            )}

                            {b.status === 'approved' && !b.couponRedeemed && (
                              <button
                                onClick={() => handleRedeemAtCafe(b.id)}
                                className="w-full py-2 px-3 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-xs shadow-2xs transition"
                              >
                                来店確認＆クーポン消込を実行
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* 4. 運営管理画面 */}
      {activeRole === 'admin' && (
        <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-3xl border border-[#E2DFD7] shadow-sm">
              <span className="text-xs font-bold text-[#1E3932]/65">登録熊大生講師</span>
              <div className="text-2xl font-extrabold text-[#1E3932] mt-1">
                {tutors.length} <span className="text-xs font-normal">名</span>
              </div>
            </div>
            <div className="bg-white p-4 rounded-3xl border border-[#E2DFD7] shadow-sm">
              <span className="text-xs font-bold text-[#1E3932]/65">提携カフェ店舗数</span>
              <div className="text-2xl font-extrabold text-[#006241] mt-1">
                {partnerCafes.length} <span className="text-xs font-normal">店舗</span>
              </div>
            </div>
            <div className="bg-white p-4 rounded-3xl border border-[#E2DFD7] shadow-sm">
              <span className="text-xs font-bold text-[#1E3932]/65">発行中クーポン総数</span>
              <div className="text-2xl font-extrabold text-[#9C7630] mt-1">
                {coupons.filter((c) => c.active).length}{' '}
                <span className="text-xs font-normal">種類</span>
              </div>
            </div>
            <div className="bg-white p-4 rounded-3xl border border-[#E2DFD7] shadow-sm">
              <span className="text-xs font-bold text-[#1E3932]/65">指導料取扱高見込</span>
              <div className="text-2xl font-extrabold text-[#1E3932] mt-1">
                ¥
                {bookings
                  .filter((b) => b.status !== 'declined')
                  .reduce((acc, b) => {
                    const t = tutors.find((x) => x.id === b.tutorId);
                    return acc + (t ? t.hourlyRate * b.hours : 0);
                  }, 0)
                  .toLocaleString()}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm">
            <h3 className="font-extrabold text-[#1E3932] text-base mb-3 flex items-center gap-2">
              <StoreIcon className="w-5 h-5 text-[#006241]" />
              提携カフェ別 送客実績・発行クーポン一覧
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E2DFD7] text-[#1E3932]/60">
                    <th className="py-2.5 px-3">提携カフェ名</th>
                    <th className="py-2.5 px-3">エリア</th>
                    <th className="py-2.5 px-3">発行クーポン数</th>
                    <th className="py-2.5 px-3">累計送客数</th>
                    <th className="py-2.5 px-3 text-right">送客売上貢献</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F0EB]">
                  {partnerCafes.map((cafe) => {
                    const cafeCouponCount = coupons.filter(
                      (c) => c.cafeId === cafe.id && c.active
                    ).length;
                    return (
                      <tr key={cafe.id}>
                        <td className="py-3 px-3 font-bold text-[#1E3932]">{cafe.name}</td>
                        <td className="py-3 px-3 text-[#1E3932]/75">
                          {AREAS.find((a) => a.id === cafe.areaId)?.name}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#D4E9E2] text-[#006241] text-xs font-bold">
                            {cafeCouponCount}件 公開中
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold">{cafe.totalReferrals}組</td>
                        <td className="py-3 px-3 text-right font-extrabold text-[#006241]">
                          ¥{cafe.totalSales.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm">
            <h3 className="font-extrabold text-[#1E3932] text-base mb-3 flex items-center gap-2">
              <ShieldIcon className="w-5 h-5 text-[#006241]" />
              講師の学生証・本人確認ステータス管理
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E2DFD7] text-[#1E3932]/60">
                    <th className="py-2.5 px-3">講師名</th>
                    <th className="py-2.5 px-3">所属大学・学部</th>
                    <th className="py-2.5 px-3">対応エリア数</th>
                    <th className="py-2.5 px-3">本人確認</th>
                    <th className="py-2.5 px-3 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F0EB]">
                  {tutors.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 px-3 font-bold text-[#1E3932]">{t.name}</td>
                      <td className="py-3 px-3 text-[#1E3932]/80">{t.university}</td>
                      <td className="py-3 px-3 text-[#1E3932]/80">{t.areas.length}エリア</td>
                      <td className="py-3 px-3">
                        {t.verified ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#D4E9E2] text-[#006241] text-xs font-bold">
                            確認済み
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#CBA258]/25 text-[#8A6421] text-xs font-bold">
                            未承認（審査中）
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => toggleTutorVerification(t.id)}
                          className="px-3.5 py-1.5 rounded-full border border-[#006241] text-[#006241] hover:bg-[#D4E9E2]/50 text-xs font-bold transition"
                        >
                          {t.verified ? '未承認に戻す' : '学生証を承認する'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      )}

      {/* マッチング申請確認モーダル */}
      {confirmModalTutor && (
        <div className="fixed inset-0 z-50 bg-[#1E3932]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#E2DFD7] space-y-4">
            <div className="flex items-center justify-between border-b border-[#F2F0EB] pb-3">
              <h3 className="font-extrabold text-lg text-[#1E3932]">
                カフェ指導のマッチング申請確認
              </h3>
              <button
                onClick={() => setConfirmModalTutor(null)}
                className="text-[#1E3932]/50 hover:text-[#1E3932]"
              >
                <XCircleIcon className="w-6 h-6" />
              </button>
            </div>

            <div className="bg-[#F9F9F9] border border-[#E2DFD7] p-4 rounded-2xl space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#1E3932]/65">担当講師</span>
                <span className="font-bold text-[#1E3932]">
                  {confirmModalTutor.name}（{confirmModalTutor.university}）
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1E3932]/65">希望日時</span>
                <span className="font-bold text-[#1E3932]">{currentSchedule.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1E3932]/65">集合場所</span>
                <span className="font-bold text-[#006241]">
                  {venueMode === 'partner' && currentPartnerCafe
                    ? currentPartnerCafe.name
                    : customStoreName}
                </span>
              </div>

              {venueMode === 'partner' &&
                currentPartnerCafe &&
                (() => {
                  const cp = coupons.find((c) => c.id === selectedCouponId);
                  if (!cp) return null;
                  return (
                    <div className="flex justify-between items-start gap-2 pt-1">
                      <span className="text-[#1E3932]/65 shrink-0">適用クーポン</span>
                      <span className="font-extrabold text-xs px-2.5 py-1 rounded-lg bg-[#1E3932] text-[#CBA258] text-right">
                        {cp.title}
                      </span>
                    </div>
                  );
                })()}

              <div className="flex justify-between pt-2 border-t border-[#E2DFD7]">
                <span className="text-[#1E3932]/80 font-bold">指導料（2時間・事前決済）</span>
                <span className="font-extrabold text-lg text-[#1E3932]">
                  ¥{(confirmModalTutor.hourlyRate * 2).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="bg-[#D4E9E2]/60 border border-[#B7D7CD] rounded-2xl p-3.5 text-xs text-[#1E3932] space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-[#006241]">
                <InfoIcon className="w-4 h-4" />
                カフェ・ファミレス利用時の共通ルール
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-[#1E3932]/85">
                <li>店舗での飲食代は、各自でのご負担（クーポン適用分を除く）となります。</li>
                <li>提携カフェのクーポンは、予約承認後に発行されるデジタルクーポン画面をレジでご提示ください。</li>
              </ul>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E3932]/85 mb-1">
                講師への事前メッセージ・学習内容の要望（任意）
              </label>
              <textarea
                rows={2}
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                placeholder="例：次の定期テスト範囲のワークを持参します。よろしくお願いします！"
                className="w-full px-3.5 py-2 rounded-2xl border border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#006241]"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModalTutor(null)}
                className="flex-1 py-3 rounded-full border border-[#CBD5E1] text-[#1E3932] font-bold text-sm hover:bg-[#F2F0EB]"
              >
                戻る
              </button>
              <button
                type="button"
                onClick={handleSubmitBooking}
                className="flex-2 py-3 px-6 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-sm shadow-md"
              >
                この内容でマッチング申請する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
