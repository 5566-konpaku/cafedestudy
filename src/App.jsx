// src/App.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { supabase, isSupabaseConfigured } from './supabase';
import * as termsModule from './terms';
import {
  ROLE_OPTIONS,
  DEFAULT_TERMS,
  AREAS,
  INITIAL_PARTNER_CAFES,
  INITIAL_COUPONS,
  GENERAL_STORE_PRESETS,
} from './demoData';
import { CHAIN_STORES, areaKeyFromSearchArea, filterChainStores } from './chainStores';
import {
  getOwnStudentBookings,
  excludeSampleBookings,
  mergeFetchedBookings,
} from './bookingVisibility';
import { mapPublicTutor, shiftRowsToMap } from './shiftMatch';

const WEEKDAYS_JP = ['日', '月', '火', '水', '木', '金', '土'];
const PARTNER_PAYOUT_PER_BOOKING = 0;
const ADMIN_PIN_CODE = '2026';
const LOCAL_TUTORS_STORAGE_KEY = 'cafedestudy_custom_tutors_v1'; // 旧サンプル講師キャッシュ（起動時に破棄）

const STRIPE_PUBLISHABLE_KEY = import.meta.env?.VITE_STRIPE_PUBLISHABLE_KEY || '';
const stripePromise = STRIPE_PUBLISHABLE_KEY ? loadStripe(STRIPE_PUBLISHABLE_KEY) : null;

const NORMALIZED_GENERAL_STORE_PRESETS = (
  Array.isArray(GENERAL_STORE_PRESETS) ? GENERAL_STORE_PRESETS : []
)
  .map((item) => {
    if (typeof item === 'string') return item;
    if (item && typeof item === 'object') {
      return item.name || item.label || item.title || '';
    }
    return '';
  })
  .filter(Boolean);

const TIME_OPTIONS = (() => {
  const list = [];
  for (let h = 6; h <= 23; h += 1) {
    const hh = String(h).padStart(2, '0');
    list.push({ value: `${hh}:00`, minutes: h * 60 });
    list.push({ value: `${hh}:30`, minutes: h * 60 + 30 });
  }
  return list;
})();

function timeStrToMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToTimeStr(totalMinutes) {
  const clamped = Math.max(6 * 60, Math.min(23 * 60 + 30, totalMinutes));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function computeDurationHours(startStr, endStr) {
  const diff = timeStrToMinutes(endStr) - timeStrToMinutes(startStr);
  if (diff <= 0) return 1;
  return Math.max(0.5, diff / 60);
}

function isShiftCoveringRange(shiftList, reqStart, reqEnd) {
  if (!Array.isArray(shiftList) || shiftList.length === 0) return false;
  const rStart = timeStrToMinutes(reqStart);
  const rEnd = timeStrToMinutes(reqEnd);
  if (rEnd <= rStart) return false;
  return shiftList.some((slot) => {
    const sStart = timeStrToMinutes(slot.start);
    const sEnd = timeStrToMinutes(slot.end);
    return sStart <= rStart && rEnd <= sEnd;
  });
}

const VENUE_OPTIONS = [
  { id: 'partner_cafe', label: '提携カフェ', group: 'partner' },
  { id: 'starbucks', label: 'スターバックス', group: 'cafe' },
  { id: 'komeda', label: 'コメダ珈琲', group: 'cafe' },
  { id: 'hoshino', label: '星乃珈琲', group: 'cafe' },
  { id: 'doutor', label: 'ドトール', group: 'cafe' },
  { id: 'tullys', label: 'タリーズ', group: 'cafe' },
  { id: 'mcdonalds', label: 'マクドナルド', group: 'fastfood' },
  { id: 'kfc', label: 'ケンタッキー', group: 'fastfood' },
  { id: 'mos', label: 'モスバーガー', group: 'fastfood' },
  { id: 'mister_donut', label: 'ミスタードーナツ', group: 'fastfood' },
  { id: 'joyfull', label: 'ジョイフル', group: 'family' },
  { id: 'gusto', label: 'ガスト', group: 'family' },
  { id: 'saizeriya', label: 'サイゼリヤ', group: 'family' },
  { id: 'royal_host', label: 'ロイヤルホスト', group: 'family' },
  { id: 'dennys', label: 'デニーズ', group: 'family' },
  { id: 'bikkuri_donkey', label: 'びっくりドンキー', group: 'family' },
  { id: 'cocos', label: 'ココス', group: 'family' },
  { id: 'food_court', label: 'フードコート', group: 'other' },
];
const VENUE_RULE_AGREEMENT_TEXT = '各店舗とは提携していません（提携カフェを除く）。利用可否は店舗のルールが優先です。講師・生徒とも注文し、生徒側の飲食代は保護者負担です。指導終了後は速やかに退店します。';
// 予約締切：午前開始（12:00開始まで）は前日24:00まで、午後開始は開始3時間前まで
function isAfterBookingCutoff(dateStr, startTime, now = new Date()) {
  if (!dateStr || !startTime) return false;
  const start = new Date(`${dateStr}T${startTime}:00`);
  if (Number.isNaN(start.getTime())) return false;
  const startMinutes = start.getHours() * 60 + start.getMinutes();
  const deadline = startMinutes <= 12 * 60
    ? new Date(start.getFullYear(), start.getMonth(), start.getDate(), 0, 0, 0)
    : new Date(start.getTime() - 3 * 60 * 60 * 1000);
  return now.getTime() <= deadline.getTime();
}
function parseTimeLabelRange(timeLabel) {
  const m = String(timeLabel || '').match(/(\d{1,2}:\d{2})\s*[〜~\-]\s*(\d{1,2}:\d{2})/);
  if (!m) return null;
  return { start: timeStrToMinutes(m[1]), end: timeStrToMinutes(m[2]) };
}
function hasOverlappingBooking(bookings, tutorId, dateStr, startTime, endTime) {
  const reqStart = timeStrToMinutes(startTime);
  const reqEnd = timeStrToMinutes(endTime);
  return (bookings || []).some((b) => {
    if (b.tutorId !== tutorId || b.date !== dateStr) return false;
    if (!['pending', 'confirmed'].includes(b.status)) return false;
    const range = parseTimeLabelRange(b.timeLabel);
    if (!range) return false;
    return reqStart < range.end && range.start < reqEnd;
  });
}

const KUMAMOTO_PREFECTURE_AREAS = [
  ...(Array.isArray(AREAS) ? AREAS : []).map((a, i) =>
    typeof a === 'string'
      ? { id: `area_${i}`, name: a }
      : { id: a.id || `area_${i}`, name: a.name || a.label || a.title || `エリア${i + 1}` }
  ),
  { id: 'kumamoto_kita', name: '熊本市北区（植木・龍田・清水）' },
  { id: 'kumamoto_minami', name: '熊本市南区（富合・城南・川尻）' },
  { id: 'uki_ushiro', name: '宇城・宇土・松橋エリア' },
  { id: 'kikuchi_koshi', name: '菊池・合志・大津エリア' },
  { id: 'yatsushiro_amaksa', name: '八代・天草・県南エリア' },
];

const GRADE_BANDS = [
  { id: 'elementary', label: '小学生', shortLabel: '小学生', rateKey: 'hourlyRateElementary', defaultRate: 1200 },
  { id: 'junior_high', label: '中学生', shortLabel: '中学生', rateKey: 'hourlyRateJuniorHigh', defaultRate: 1500 },
  { id: 'high_school', label: '高校生', shortLabel: '高校生', rateKey: 'hourlyRateHighSchool', defaultRate: 1800 },
];

const SUBJECT_OPTIONS = [
  '算数・数学',
  '英語',
  '国語',
  '理科',
  '社会',
  '現代文',
  '古文・漢文',
  '数学ⅠA・ⅡB・Ⅲ',
  '物理',
  '化学',
  '生物',
  '地学',
  '日本史',
  '世界史',
  '地理・公民',
  'プログラミング・情報',
  '中学受験対策',
  '高校受験対策',
  '大学受験・共通テスト',
  '英検・資格対策',
  '小論文・面接対策',
  '家庭科・実技・宿題サポート',
];

const STUDENT_HOURLY_FEE_BY_GRADE = {
  elementary: 2500,
  junior_high: 3000,
  high_school: 3800,
};
// 予約コマは90分・120分のみ。受講料 小3750/5000 中4500/6000 高5700/7600
const ALLOWED_DURATION_MINUTES=[90,120];
const DRINK_ALLOWANCE_MAX=500; // 完了指導1回・上限500円、キャンセル0円、月末締め翌月末振込
const WEEKEND_TUTOR_HOURLY=2000; // 週末コンパクトは通常時給(小1200中1500高1800)と分離

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToDateString(baseDateStr, offsetDays) {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + offsetDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

function getMonthDays(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  return cells;
}

function formatDateJapanese(dateStr) {
  if (!dateStr) return '日付未選択';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return `${m}/${d}(${WEEKDAYS_JP[dt.getDay()]})`;
}

function inferAreaIdFromAddress(addressText) {
  const addr = String(addressText || '').trim();
  const availableIds = new Set(KUMAMOTO_PREFECTURE_AREAS.map((a) => a.id));
  const pickIfAvailable = (candidateId, fallbackKeyword) => {
    if (availableIds.has(candidateId)) return candidateId;
    const foundByName = KUMAMOTO_PREFECTURE_AREAS.find((a) => a.name.includes(fallbackKeyword));
    return foundByName?.id || KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami';
  };

  if (/黒髪|子飼|坪井|立田|渡鹿|大江|九品寺|白川/.test(addr)) {
    return pickIfAvailable('chuo_kurokami', '黒髪');
  }
  if (/下通|上通|水前寺|新市街|辛島|手取|安政|水道町|帯山|京町|中央区/.test(addr)) {
    return pickIfAvailable('chuo_center', '下通');
  }
  if (/東区|健軍|託麻|長嶺|小峯|月出|佐土原|益城/.test(addr)) {
    return pickIfAvailable('higashi', '東区');
  }
  if (/植木|龍田|清水|武蔵ヶ丘|楠|光の森|北区|麻生田|梶尾/.test(addr)) {
    return pickIfAvailable('kumamoto_kita', '北区');
  }
  if (/南区|富合|城南|川尻|近見|田迎|浜線|御幸|薄場|平成/.test(addr)) {
    return pickIfAvailable('kumamoto_minami', '南区');
  }
  if (/宇城|宇土|松橋|小川|三角|不知火|豊野|美里/.test(addr)) {
    return pickIfAvailable('uki_ushiro', '宇城');
  }
  if (/菊池|合志|大津|菊陽|山鹿|泗水|西合志/.test(addr)) {
    return pickIfAvailable('kikuchi_koshi', '菊池');
  }
  if (/八代|天草|人吉|水俣|芦北|上天草|氷川/.test(addr)) {
    return pickIfAvailable('yatsushiro_amaksa', '八代');
  }

  return KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami';
}

function normalizeRoleKey(rawRole, index = 0) {
  const str = String(rawRole || '').toLowerCase();
  if (
    str.includes('cafe') ||
    str.includes('store') ||
    str.includes('partner') ||
    str.includes('shop') ||
    str.includes('カフェ') ||
    str.includes('店舗')
  ) {
    return 'cafe';
  }
  if (
    str.includes('tutor') ||
    str.includes('teacher') ||
    str.includes('instructor') ||
    str.includes('講師')
  ) {
    return 'tutor';
  }
  if (
    str.includes('student') ||
    str.includes('parent') ||
    str.includes('受講生') ||
    str.includes('保護者')
  ) {
    return 'student';
  }
  if (index === 2) return 'cafe';
  if (index === 1) return 'tutor';
  return 'student';
}

function getTermsListByRole(role) {
  const normalized = normalizeRoleKey(role);
  const candidateKeys =
    normalized === 'cafe'
      ? ['cafe', 'partner_cafe', 'store', 'partner']
      : normalized === 'tutor'
      ? ['tutor', 'teacher', 'instructor']
      : ['student', 'parent'];

  for (const key of candidateKeys) {
    if (Array.isArray(termsModule.TERMS_BY_ROLE?.[key])) return termsModule.TERMS_BY_ROLE[key];
    if (Array.isArray(termsModule.default?.[key])) return termsModule.default[key];
    if (Array.isArray(DEFAULT_TERMS?.[key])) return DEFAULT_TERMS[key];
  }

  return [
    {
      title: '第1条（サービス目的とマナー）',
      body: '本サービスは熊本県内の学習支援マッチングを目的とします。提携カフェや公共施設を利用する際は、必ず店舗ルールおよびワンオーダー等の利用条件を遵守してください。',
    },
    {
      title: '第2条（予約・キャンセル・決済・返金）',
      body: 'クレジットカードは指導完了時に本決済、PayPayは予約時に即時決済されます。指導実施前のキャンセル・辞退時は与信解除または返金規定に従い処理します。',
    },
    {
      title: '第3条（個人情報および報酬・決済）',
      body: '登録情報はマッチングおよび連絡・決済処理にのみ利用し、法令に基づく場合を除き第三者へ提供しません。',
    },
  ];
}

function resolveTutorHourlyRate(tutor, gradeBandId) {
  const band = GRADE_BANDS.find((g) => g.id === gradeBandId) || GRADE_BANDS[1];
  if (!tutor) return band.defaultRate;
  const rawVal = tutor[band.rateKey];
  if (rawVal !== undefined && rawVal !== null && rawVal !== '') {
    const parsed = Number(rawVal);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return band.defaultRate;
}


function formatPaymentStatusLabel(bk) {
  const methodLabel = bk.paymentMethod === 'paypay' ? 'PayPay' : bk.paymentMethod === 'bank' ? '銀行振込' : 'カード';
  const statusMap = {
    authorized: `${methodLabel}・仮決済確保中`,
    paypay_paid: 'PayPay・決済完了（預かり中）',
    captured: `${methodLabel}・売上確定済`,
    refunded: 'PayPay・返金済',
    cancelled: `${methodLabel}・与信解除済`,
  };
  return statusMap[bk.paymentStatus] || `${methodLabel}・処理中`;
}

function mapSupabaseBookingRow(row) {
  return {
    id: row.id,
    studentName: row.student_name || row.studentName || '受講生',
    studentId: row.student_id || row.studentId || '',
    studentEmail: row.student_email || row.studentEmail || '',
    tutorId: row.tutor_id || row.tutorId || '',
    tutorName: row.tutor_name || row.tutorName || '',
    cafeId: row.cafe_id || row.cafeId || null,
    gradeBand: row.grade_band || row.grade_level || row.gradeBand || 'junior_high',
    gradeLabel: row.grade_label || row.gradeLabel || ({elementary:'小学生',junior_high:'中学生',high_school:'高校生'}[row.grade_level] || '中学生'),
    subject: row.subject || '算数・数学',
    date: row.lesson_date || row.booking_date || row.date || getTodayDateString(),
    timeLabel: row.time_label || row.time_slot || row.timeLabel || '17:00〜19:00',
    placeType: row.place_type || row.placeType || 'partner_cafe',
    placeLabel: row.place_label || row.venue_name || row.custom_address || row.placeLabel || '',
    couponTitle: row.coupon_title || row.couponTitle || '',
    couponRedeemed: Boolean(row.coupon_redeemed ?? row.couponRedeemed),
    note: row.note || '',
    status: row.status || 'pending',
    studentFee: Number(row.student_fee ?? row.total_price ?? row.studentFee ?? 4200),
    tutorPayout: Number(row.tutor_payout ?? row.tutorPayout ?? 3000),
    partnerPayout: Number(row.partner_payout ?? row.partnerPayout ?? 0),
    paymentMethod: row.payment_method || row.paymentMethod || 'card',
    paymentStatus: row.payment_status || row.paymentStatus || 'authorized',
    stripePaymentIntentId: row.stripe_payment_intent_id || row.stripePaymentIntentId || '',
  };
}

function normalizePersonName(name) {
  return String(name || '')
    .replace(/[\s ]+/g, '')
    .trim();
}

function getAssignedBookingsForTutor(bookings, currentUser, activeTutorProfile) {
  if (!Array.isArray(bookings)) return [];

  const candidateIds = new Set(
    [
      currentUser?.id,
      currentUser?.tutor_id,
      currentUser?.tutorId,
      activeTutorProfile?.id,
      activeTutorProfile?.tutor_id,
    ]
      .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
      .map((v) => String(v).trim())
  );

  const candidateNames = new Set(
    [
      currentUser?.fullName,
      currentUser?.name,
      currentUser?.tutorName,
      currentUser?.tutor_name,
      activeTutorProfile?.name,
    ]
      .map(normalizePersonName)
      .filter(Boolean)
  );

  if (candidateIds.size === 0 && candidateNames.size === 0) {
    return [];
  }

  return bookings.filter((bk) => {
    const bookingTutorId = String(bk?.tutor_id ?? bk?.tutorId ?? '').trim();
    const bookingTutorName = normalizePersonName(bk?.tutor_name ?? bk?.tutorName ?? '');

    if (bookingTutorId && candidateIds.has(bookingTutorId)) {
      return true;
    }

    if (bookingTutorName && candidateNames.has(bookingTutorName)) {
      return true;
    }

    return false;
  });
}

function buildDefaultTutorsList() {
  // 実講師のみ表示する。サンプル講師（INITIAL_TUTORS）は使わない。
  // 承認済み講師は fetchTutorsFromSupabase が public_tutors + tutor_shifts から取得する。
  try { window.localStorage.removeItem(LOCAL_TUTORS_STORAGE_KEY); } catch (_e) {}
  return [];
}


/**
 * パスワード再設定ブロック（ログイン画面用）
 * 使い方: <ForgotPasswordBox supabase={supabase} email={email} />
 * ※ログインフォーム（<form>）の中に配置するため、内側は <form> ではなく <div> にしている
 *   （form の入れ子は無効なHTMLで、送信挙動が壊れるため）。
 */
function ForgotPasswordBox({ supabase, email = '' }) {
  const [open, setOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState(email);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleReset = async () => {
    setMessage('');
    setError('');

    const targetEmail = (resetEmail || email).trim();
    if (!targetEmail) {
      setError('メールアドレスを入力してください。');
      return;
    }
    if (!supabase?.auth?.resetPasswordForEmail) {
      setError('現在パスワード再設定を利用できません。');
      return;
    }

    setSending(true);
    try {
      const redirectTo = `${window.location.origin}/`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo,
      });
      if (resetError) throw resetError;
      setMessage('再設定用のメールを送信しました。受信トレイをご確認ください。');
    } catch (err) {
      setError(err?.message || '再設定メールの送信に失敗しました。');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-3 text-xs">
      <button
        type="button"
        onClick={() => {
          setResetEmail(email || resetEmail);
          setOpen((prev) => !prev);
          setMessage('');
          setError('');
        }}
        className="text-[#23472E] underline font-medium hover:opacity-80"
      >
        パスワードを忘れた方
      </button>

      {open && (
        <div className="mt-2.5 p-3 rounded-xl bg-[#FAF8F3] border border-[#E5DEC9] space-y-2.5 text-left">
          <p className="font-bold text-[#23472E]">パスワード再設定メールの送信</p>
          <input
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleReset();
              }
            }}
            placeholder="登録済みのメールアドレス"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-[#2C2A25] focus:outline-none focus:border-[#23472E]"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={sending}
              className="bg-[#23472E] hover:bg-[#1B3824] disabled:opacity-50 text-white font-bold px-3.5 py-1.5 rounded-lg transition"
            >
              {sending ? '送信中...' : '再設定メールを送る'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-gray-500 hover:underline px-2 py-1"
            >
              閉じる
            </button>
          </div>

          {message && (
            <p className="text-[#23472E] font-bold bg-[#E8C547]/30 px-3 py-2 rounded-lg">
              {message}
            </p>
          )}
          {error && (
            <p className="text-red-700 font-bold bg-red-100 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * 再設定メールのリンクから戻ってきた際の「新しいパスワード入力画面」
 * App.jsx 内で <RecoveryPasswordModal supabase={supabase} /> のように配置
 */
function RecoveryPasswordModal({ supabase, onCompleted }) {
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!supabase || !supabase.auth) return;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(window.location.search);
    if (hashParams.get("type") === "recovery" || queryParams.get("type") === "recovery") {
      setIsRecoveryMode(true);
      setCompleted(false);
      setErrorMsg("");
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecoveryMode(true);
        setCompleted(false);
        setErrorMsg("");
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [supabase]);

  const handleBackToLogin = () => {
    setIsRecoveryMode(false);
    setPassword("");
    setConfirmPassword("");
    setErrorMsg("");
    setCompleted(false);

    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    if (typeof onCompleted === "function") {
      onCompleted();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (password.length < 6) {
      setErrorMsg("パスワードは6文字以上で入力してください。");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("新しいパスワードと確認用パスワードが一致しません。");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setCompleted(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setErrorMsg(err?.message || "パスワードの変更に失敗しました。もう一度お試しください。");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isRecoveryMode) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5DEC9] p-5 sm:p-6 text-[#2C2A25] shadow-lg space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-3">
          <h2 className="text-lg font-bold text-[#23472E]">新しいパスワードの設定</h2>
          <button
            type="button"
            onClick={handleBackToLogin}
            className="text-xs text-gray-500 hover:text-[#23472E] underline"
          >
            ログイン画面へ戻る
          </button>
        </div>

        {completed ? (
          <div className="space-y-4 py-2 text-center">
            <p className="text-sm font-bold text-[#23472E] bg-[#E8C547]/30 border border-[#E8C547] rounded-xl px-4 py-3">
              パスワードを変更しました
            </p>
            <p className="text-xs text-gray-600">
              新しいパスワードでログイン画面からサインインできます。
            </p>
            <button
              type="button"
              onClick={handleBackToLogin}
              className="w-full bg-[#23472E] hover:bg-[#1B3824] text-white font-bold py-2.5 rounded-xl text-sm transition"
            >
              ログイン画面に戻る
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
            <div>
              <label htmlFor="newPasswordInput" className="block text-xs font-bold mb-1">
                新しいパスワード（6文字以上）
              </label>
              <input
                id="newPasswordInput"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="新しいパスワードを入力"
                required
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#2C2A25] focus:outline-none focus:border-[#23472E]"
              />
            </div>

            <div>
              <label htmlFor="confirmPasswordInput" className="block text-xs font-bold mb-1">
                新しいパスワード（確認用）
              </label>
              <input
                id="confirmPasswordInput"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="もう一度入力してください"
                required
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#2C2A25] focus:outline-none focus:border-[#23472E]"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-bold text-red-700 bg-red-100 rounded-xl px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#23472E] hover:bg-[#1B3824] disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm transition"
            >
              {submitting ? "変更中..." : "パスワードを更新する"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}


// ===== 予約ごとの講師⇔受講生チャット（既読付き） =====
const BOOKING_CHAT_TEMPLATES = [
  '到着しました',
  '少し遅れます',
  '入口付近にいます',
  '青色の服を着て行きます',
  '席に座っています',
];

// 個人の連絡先交換を防ぐ送信前チェック。問題があれば注意文を返す。
function validateBookingChatBody(rawBody) {
  const body = String(rawBody || '').trim();
  if (!body) return 'メッセージを入力してください。';
  if (body.length > 500) return 'メッセージは500文字までです。';
  // 全角英数字・記号を半角に寄せて判定する
  const normalized = body
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/＠/g, '@')
    .replace(/[－ー―]/g, '-');
  if (normalized.includes('@')) {
    return 'メールアドレスやSNSのIDは送れません。連絡はこのチャットでお願いします。';
  }
  // ハイフン・空白を除いて電話番号らしい数字の並び（10桁以上）を検出
  const digitsOnly = normalized.replace(/[^0-9]/g, '');
  if (/0\d{9,10}/.test(digitsOnly) || /\d{10,}/.test(digitsOnly)) {
    return '電話番号は送れません。連絡はこのチャットでお願いします。';
  }
  if (/(line|ライン)/i.test(normalized) && /(id|交換|教えて|連絡先|追加|友だち|友達)/i.test(normalized)) {
    return '個人のLINE交換はできません。連絡はこのチャットでお願いします。';
  }
  return '';
}

function formatChatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`;
}

function BookingChat({ booking, currentUser }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const myId = currentUser?.id || '';
  const myRole = normalizeRoleKey(currentUser?.role);
  const isCancelled = booking?.status === 'cancelled';

  const loadMessages = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('チャットを利用できません。時間をおいて再度お試しください。');
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('booking_messages')
      .select('id, booking_id, sender_id, sender_role, body, read_at, created_at')
      .eq('booking_id', String(booking.id))
      .order('created_at', { ascending: true });
    if (fetchError) {
      setLoading(false);
      setError('メッセージの取得に失敗しました。時間をおいて再度お試しください。');
      return;
    }
    const rows = data || [];
    setMessages(rows);
    setLoading(false);
    // 相手の未読メッセージを表示したので既読にする
    const hasUnreadFromPartner = rows.some((m) => m.sender_id !== myId && !m.read_at);
    if (hasUnreadFromPartner && myId) {
      await supabase
        .from('booking_messages')
        .update({ read_at: new Date().toISOString() })
        .eq('booking_id', String(booking.id))
        .neq('sender_id', myId)
        .is('read_at', null);
    }
  };

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) loadMessages();
  };

  const sendMessage = async (rawBody) => {
    const body = String(rawBody || '').trim();
    const validationError = validateBookingChatBody(body);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!isSupabaseConfigured || !supabase || !myId) {
      setError('チャットを利用できません。ログインし直してお試しください。');
      return;
    }
    setSending(true);
    setError('');
    const { data, error: insertError } = await supabase
      .from('booking_messages')
      .insert([{
        booking_id: String(booking.id),
        sender_id: myId,
        sender_role: myRole === 'tutor' ? 'tutor' : 'student',
        body,
      }])
      .select('id, booking_id, sender_id, sender_role, body, read_at, created_at')
      .single();
    setSending(false);
    if (insertError) {
      setError('送信に失敗しました。時間をおいて再度お試しください。');
      return;
    }
    setMessages((prev) => [...prev, data]);
    setInput('');
  };

  return (
    <div className="w-full sm:basis-full">
      <button
        type="button"
        onClick={toggleOpen}
        className="px-3 py-1.5 rounded-full bg-[#00704A] text-white text-[11px] font-extrabold"
      >
        {open ? 'チャットを閉じる' : 'チャット'}
      </button>
      {open && (
        <div className="mt-2.5 rounded-2xl border border-[#D4E9E2] bg-white p-3 space-y-2.5 text-left">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-extrabold text-[#1E3932]">
              待ち合わせチャット（{booking.date} {booking.timeLabel}）
            </p>
            <button
              type="button"
              onClick={loadMessages}
              className="px-2.5 py-1 rounded-full border border-[#D4E9E2] text-[11px] font-bold text-[#1E3932]"
            >
              更新
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
            {loading && <p className="text-[11px] text-[#1E3932]/70">読み込み中...</p>}
            {!loading && messages.length === 0 && (
              <p className="text-[11px] text-[#1E3932]/70">
                まだメッセージはありません。待ち合わせの連絡に使えます。
              </p>
            )}
            {messages.map((m) => {
              const mine = m.sender_id === myId;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs whitespace-pre-wrap break-words ${
                      mine ? 'bg-[#D4E9E2] text-[#1E3932]' : 'bg-[#F1F5F9] text-[#1E3932]'
                    }`}
                  >
                    <p>{m.body}</p>
                    <p className="mt-0.5 text-[10px] text-[#1E3932]/60 text-right">
                      {mine && m.read_at ? '既読 ' : ''}
                      {formatChatTime(m.created_at)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          {error && <p className="text-[11px] font-bold text-rose-700">{error}</p>}
          {isCancelled ? (
            <p className="text-[11px] text-[#1E3932]/70">キャンセル済みの予約では送信できません。</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">
                {BOOKING_CHAT_TEMPLATES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    disabled={sending}
                    onClick={() => sendMessage(t)}
                    className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#D4E9E2] text-[11px] font-bold text-[#1E3932] disabled:opacity-40"
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder="メッセージを入力（電話番号・LINE IDなど個人の連絡先は送れません）"
                  className="flex-1 rounded-2xl border border-[#D4E9E2] px-3 py-2 text-xs outline-none focus:border-[#00704A]"
                />
                <button
                  type="button"
                  disabled={sending || !input.trim()}
                  onClick={() => sendMessage(input)}
                  className="px-4 py-2 rounded-full bg-[#00704A] text-white text-xs font-extrabold disabled:opacity-40"
                >
                  {sending ? '送信中...' : '送信'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [authMode, setAuthMode] = useState('login');
  const [registerStep, setRegisterStep] = useState('terms');
  const [selectedRoleIndex, setSelectedRoleIndex] = useState(0);
  const [selectedRole, setSelectedRole] = useState('student');
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [fullName, setFullName] = useState('');
  const [furigana, setFurigana] = useState('');
  const [selectedAreaIds, setSelectedAreaIds] = useState([
    KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami',
  ]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [cafeAddress, setCafeAddress] = useState('');
  const [cafePhone, setCafePhone] = useState('');
  const [cafeWebsite, setCafeWebsite] = useState('');

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  const [partnerCafes, setPartnerCafes] = useState(() =>
    INITIAL_PARTNER_CAFES.map((c) => ({
      ...c,
      address: c.address || '熊本市中央区黒髪2丁目周辺',
      phone: c.phone || '096-000-0000',
      website: c.website || '',
    }))
  );
  const [coupons, setCoupons] = useState(INITIAL_COUPONS);

  const [tutors, setTutors] = useState(() => buildDefaultTutorsList());
  // ログイン中講師本人の登録行（claim_tutor_profile RPCでメール紐付け）。status: pending/approved等
  const [myTutorProfile, setMyTutorProfile] = useState(null);
  const [myTutorProfileChecked, setMyTutorProfileChecked] = useState(false);

  // 予約は空から開始する。サンプル予約（INITIAL_BOOKINGS）を初期表示しない。
  // 表示は本人の予約のみ（bookingVisibility.js）。実予約はSupabaseから取得する。
  const [bookings, setBookings] = useState([]);
  // 重なり防止用の最小限の占有情報（講師・日時・状態のみ。個人情報なし）
  const [occupancyBookings, setOccupancyBookings] = useState([]);

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  const [newTutorName, setNewTutorName] = useState('');
  const [newTutorUniversity, setNewTutorUniversity] = useState('熊本大学 教育学部 2年');
  const [newTutorRateElem, setNewTutorRateElem] = useState(1200);
  const [newTutorRateJr, setNewTutorRateJr] = useState(1500);
  const [newTutorRateHigh, setNewTutorRateHigh] = useState(1800);
  const [newTutorVerified, setNewTutorVerified] = useState(true);

  const [searchAreaId, setSearchAreaId] = useState(KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami');
  const [selectedGradeBand, setSelectedGradeBand] = useState('junior_high');
  const [tutorGenderPref, setTutorGenderPref] = useState('any');
  const [selectedSubject, setSelectedSubject] = useState(SUBJECT_OPTIONS[0]);
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [studentStartTime, setStudentStartTime] = useState('17:00');
  const [studentEndTime, setStudentEndTime] = useState('18:30');
  const [placeType, setPlaceType] = useState('partner_cafe');
  const [selectedPartnerCafeId, setSelectedPartnerCafeId] = useState(INITIAL_PARTNER_CAFES[0]?.id || '');
  const [visitAddress, setVisitAddress] = useState('');
  const [generalPlaceName, setGeneralPlaceName] = useState(
    NORMALIZED_GENERAL_STORE_PRESETS[0] || ''
  );
  const [selectedTutorId, setSelectedTutorId] = useState('');
  const [venueName, setVenueName] = useState('');
  const [venueArea, setVenueArea] = useState('');
  const [venueSecondChoice, setVenueSecondChoice] = useState('');
  const [venueRuleAgreed, setVenueRuleAgreed] = useState(false);
  const [selectedChainStoreName, setSelectedChainStoreName] = useState('');
  const [requestNote, setRequestNote] = useState('');

  const initialDateObj = useMemo(() => new Date(), []);
  const [calYear, setCalYear] = useState(initialDateObj.getFullYear());
  const [calMonth, setCalMonth] = useState(initialDateObj.getMonth());

  const [myTutorGrades, setMyTutorGrades] = useState(['elementary', 'junior_high', 'high_school']);
  const [myTutorSubjects, setMyTutorSubjects] = useState([
    '算数・数学',
    '英語',
    '国語',
    '理科',
    '社会',
    '数学ⅠA・ⅡB・Ⅲ',
    '英検・資格対策',
  ]);
  const [myTutorAreas, setMyTutorAreas] = useState(() =>
    KUMAMOTO_PREFECTURE_AREAS.map((a) => a.id)
  );
  const [myTutorBio, setMyTutorBio] = useState('熊本大学在学中。基礎の定着から定期テスト・受験対策まで丁寧に指導します。');
  const [tutorShiftEditDate, setTutorShiftEditDate] = useState(getTodayDateString());
  const [tutorShiftStartTime, setTutorShiftStartTime] = useState('10:00');
  const [tutorShiftEndTime, setTutorShiftEndTime] = useState('18:00');
  const [myTutorShifts, setMyTutorShifts] = useState({}); // DB(tutor_shifts)から読み込む

  const [managedCafeId, setManagedCafeId] = useState(INITIAL_PARTNER_CAFES[0]?.id || '');
  const [cafeSeatCapacity, setCafeSeatCapacity] = useState(8);
  const [avgSpendPerPair, setAvgSpendPerPair] = useState(1200);
  const [flashOfferDate, setFlashOfferDate] = useState(getTodayDateString());
  const [flashStartTime, setFlashStartTime] = useState('14:00');
  const [flashEndTime, setFlashEndTime] = useState('17:00');
  const [flashVacantSeats, setFlashVacantSeats] = useState(4);
  const [flashCouponId, setFlashCouponId] = useState('');
  const [flashBroadcasts, setFlashBroadcasts] = useState([
    {
      id: 'flash_init_1',
      cafeId: INITIAL_PARTNER_CAFES[0]?.id || 'cafe_kurokami',
      cafeName: INITIAL_PARTNER_CAFES[0]?.name || 'カフェ黒髪（子飼商店街すぐ）',
      areaId: INITIAL_PARTNER_CAFES[0]?.areaId || 'chuo_kurokami',
      date: getTodayDateString(),
      startTime: '14:00',
      endTime: '17:00',
      slotLabel: '14:00〜17:00',
      seats: 4,
      couponTitle: '',
    },
  ]);

  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState('');
  const [profitGranularity, setProfitGranularity] = useState('daily');
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  // 講師・シフトはDBが正。localStorageへ保存しない（旧サンプル残留防止）。

  // 承認済み実講師＋シフトをDBから取得して受講生画面のマッチング対象にする
  const fetchTutorsFromSupabase = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const today = getTodayDateString();
      const [{ data: tutorRows, error: tutorError }, { data: shiftRows }] = await Promise.all([
        supabase.from('public_tutors').select('*'),
        supabase.from('tutor_shifts').select('*').gte('shift_date', today),
      ]);
      if (tutorError || !Array.isArray(tutorRows)) return;
      setTutors(tutorRows.map((row) => mapPublicTutor(row, shiftRows || [])));
    } catch (_e) {
      // 取得失敗時は空のまま（架空講師を出さない）
    }
  };

  // 講師ログイン時: tutors行が無ければAuthメタデータから作成し、あれば紐付け（claim）、
  // 承認状態と自分のシフトをDBから読み込む。承認前はシフト登録不可。
  const ensureTutorProfileRegistered = async (userObj) => {
    if (!userObj || normalizeRoleKey(userObj.role) !== 'tutor') return;
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const { data: profile, error } = await supabase.rpc('claim_tutor_profile');
      if (error) { setMyTutorProfileChecked(true); return; }
      const row = Array.isArray(profile) ? profile[0] : profile;
      setMyTutorProfile(row || null);
      setMyTutorProfileChecked(true);
      if (row) {
        const mapped = mapPublicTutor({ ...row, status: row.status }, []);
        setMyTutorGrades(mapped.teachableGrades.length ? mapped.teachableGrades : myTutorGrades);
        setMyTutorSubjects(mapped.teachableSubjects.length ? mapped.teachableSubjects : myTutorSubjects);
        setMyTutorAreas(mapped.activeAreas.length ? mapped.activeAreas : myTutorAreas);
        if (mapped.bio) setMyTutorBio(mapped.bio);
        const { data: myShifts } = await supabase
          .from('tutor_shifts').select('*').eq('tutor_id', row.id)
          .gte('shift_date', getTodayDateString());
        setMyTutorShifts(shiftRowsToMap(myShifts || []));
      }
      await fetchTutorsFromSupabase();
    } catch (_e) {
      setMyTutorProfileChecked(true);
    }
  };



  // 役割判定: メタデータにroleが無いアカウント（管理画面で作成した講師等）は
  // claim_tutor_profile で tutors 行の有無を確認して講師判定する。
  // このRPCは受講生では行を作らず null を返す。
  const resolveAuthUser = async (authUser) => {
    const meta = authUser?.user_metadata || {};
    let roleKey = meta.role ? normalizeRoleKey(meta.role) : null;
    if (!roleKey && isSupabaseConfigured && supabase) {
      try {
        const { data: profile } = await supabase.rpc('claim_tutor_profile');
        const row = Array.isArray(profile) ? profile[0] : profile;
        if (row?.id) roleKey = 'tutor';
      } catch (_e) {}
    }
    return {
      id: authUser.id,
      email: authUser.email,
      role: roleKey || 'student',
      fullName: meta.full_name || authUser.email?.split('@')[0] || 'ゲストユーザー',
      furigana: meta.furigana || '',
      areaId: meta.area_id || KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami',
      areaIds: Array.isArray(meta.area_ids) ? meta.area_ids : undefined,
      address: meta.address || '',
      phone: meta.phone || '',
      website: meta.website || '',
    };
  };

  const fetchBookingsFromSupabase = async (userOverride) => {
    if (!isSupabaseConfigured || !supabase) return;
    const user = userOverride || currentUser;
    try {
      // 重なり防止用の占有情報（個人情報を含まない最小列のみ）
      const { data: occData } = await supabase
        .from('bookings')
        .select('tutor_id, lesson_date, time_label, status')
        .in('status', ['pending', 'confirmed']);
      if (Array.isArray(occData)) {
        setOccupancyBookings(
          occData.map((row) => ({
            tutorId: row.tutor_id || '',
            date: row.lesson_date || '',
            timeLabel: row.time_label || '',
            status: row.status || '',
          }))
        );
      }

      if (!user) return; // 未ログイン時は予約本体を取得しない
      // RLSで直接selectできない環境向けに、本人分だけ返すRPCを優先する
      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('get_my_bookings');
        if (!rpcError && Array.isArray(rpcData)) {
          const mappedRpc = rpcData.map(mapSupabaseBookingRow);
          setBookings((prev) => mergeFetchedBookings(mappedRpc, prev, user));
          return;
        }
      } catch (_e) {}
      let query = supabase.from('bookings').select('*');
      // 受講生は自分の予約だけ取得する（student_id / student_email）。
      // 講師・カフェは担当分を画面側で絞り込む（getAssignedBookingsForTutor等）。
      if (user && normalizeRoleKey(user.role) === 'student' && (user.id || user.email)) {
        const conditions = [];
        if (user.id) conditions.push(`student_id.eq.${user.id}`);
        if (user.email) conditions.push(`student_email.eq.${String(user.email).toLowerCase()}`);
        // 所有者列追加前の旧予約（student_id/emailがNULL）を氏名で救済取得する。
        // 表示側で所有者判定するため、同姓同名の別人の予約は表示されない。
        if (user.fullName) conditions.push(`student_name.eq."${String(user.fullName).replace(/"/g, '')}"`);
        query = query.or(conditions.join(','));
      }
      let { data, error } = await query.order('created_at', { ascending: false });

      if (error && user && normalizeRoleKey(user.role) === 'student') {
        // student_id/student_email列が未追加の環境向けフォールバック。
        // 全件取得しても表示は本人の予約のみに絞る（getOwnStudentBookings）。
        const fallback = await supabase
          .from('bookings')
          .select('*')
          .order('created_at', { ascending: false });
        data = fallback.data;
        error = fallback.error;
      }

      if (!error && Array.isArray(data)) {
        const mapped = data.map(mapSupabaseBookingRow);
        // 取得結果で置き換える（サンプルや前ユーザーの予約を残さない）。
        // ローカル作成直後の自分の予約だけ引き継ぐ。
        setBookings((prev) => mergeFetchedBookings(mapped, prev, user));
      }
    } catch (_e) {
      // ignore fetch error and keep local state
    }
  };

  const inferredCafeArea = useMemo(() => {
    const inferredId = inferAreaIdFromAddress(cafeAddress);
    return (
      KUMAMOTO_PREFECTURE_AREAS.find((a) => a.id === inferredId) || KUMAMOTO_PREFECTURE_AREAS[0]
    );
  }, [cafeAddress]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    let isMounted = true;
    fetchBookingsFromSupabase();
    fetchTutorsFromSupabase();

    supabase.auth.getSession().then(async ({ data }) => {
      if (!isMounted) return;
      const user = data?.session?.user;
      if (user) {
        const restoredUser = await resolveAuthUser(user);
        if (!isMounted) return;
        setCurrentUser(restoredUser);
        if (restoredUser.role === 'tutor') ensureTutorProfileRegistered(restoredUser);
        fetchBookingsFromSupabase(restoredUser);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user;
      if (!user) {
        setCurrentUser(null);
        setBookings([]);
        setMyTutorProfile(null);
        return;
      }
      const restoredUser = await resolveAuthUser(user);
      setCurrentUser(restoredUser);
      if (restoredUser.role === 'tutor') ensureTutorProfileRegistered(restoredUser);
      fetchBookingsFromSupabase(restoredUser);
    });

    return () => {
      isMounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      if (normalizeRoleKey(currentUser.role) === 'tutor') {
        ensureTutorProfileRegistered(currentUser);
      }
      fetchBookingsFromSupabase(currentUser);
    }
  }, [currentUser]);

  const areaMatchedCafes = useMemo(() => {
    return partnerCafes.filter((c) => c.areaId === searchAreaId);
  }, [partnerCafes, searchAreaId]);

  const filteredPartnerCafes = useMemo(() => {
    return areaMatchedCafes.length > 0 ? areaMatchedCafes : partnerCafes;
  }, [areaMatchedCafes, partnerCafes]);

  // 地域×チェーン店舗絞り込み
  const searchAreaName = KUMAMOTO_PREFECTURE_AREAS.find((a) => a.id === searchAreaId)?.name || '';
  const chainStoresInArea = useMemo(
    () => filterChainStores(placeType, areaKeyFromSearchArea(searchAreaId, searchAreaName)),
    [placeType, searchAreaId, searchAreaName]
  );
  useEffect(() => {
    // 地域・チェーン変更時は店舗選択をリセット（自由入力は残す）
    setSelectedChainStoreName('');
    // チェーンを選んだら店舗一覧までスクロールして見えるようにする
    if (placeType !== 'partner_cafe') {
      const el = document.getElementById('chain-store-panel');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [placeType, searchAreaId]);

  useEffect(() => {
    if (
      filteredPartnerCafes.length > 0 &&
      !filteredPartnerCafes.some((c) => c.id === selectedPartnerCafeId)
    ) {
      setSelectedPartnerCafeId(filteredPartnerCafes[0].id);
    }
  }, [filteredPartnerCafes, selectedPartnerCafeId]);

  // 受講生が選べるエリアは、講師が活動エリアとして登録しているエリアだけ
  const availableSearchAreas = useMemo(() => {
    const ids = new Set();
    tutors.forEach((t) => (t.activeAreas || []).forEach((id) => ids.add(id)));
    return KUMAMOTO_PREFECTURE_AREAS.filter((a) => ids.has(a.id));
  }, [tutors]);

  useEffect(() => {
    if (availableSearchAreas.length > 0 && !availableSearchAreas.some((a) => a.id === searchAreaId)) {
      setSearchAreaId(availableSearchAreas[0].id);
    }
  }, [availableSearchAreas, searchAreaId]);

  const matchedTutors = useMemo(() => {
    if (!isAfterBookingCutoff(selectedDate, studentStartTime)) return [];
    return tutors.filter((t) => {
      if (hasOverlappingBooking([...bookings, ...occupancyBookings], t.id, selectedDate, studentStartTime, studentEndTime)) return false;
      const gradeOk = !t.teachableGrades || t.teachableGrades.includes(selectedGradeBand);
      const subjectOk = !t.teachableSubjects || t.teachableSubjects.includes(selectedSubject);
      const areaOk = !t.activeAreas || t.activeAreas.includes(searchAreaId);
      const dayShifts = t.availableShifts?.[selectedDate] || [];
      const shiftOk = isShiftCoveringRange(dayShifts, studentStartTime, studentEndTime);
      const genderOk = tutorGenderPref === 'any' || t.gender === tutorGenderPref;
      return gradeOk && subjectOk && areaOk && shiftOk && genderOk;
    });
  }, [tutors, bookings, occupancyBookings, selectedGradeBand, selectedSubject, searchAreaId, selectedDate, studentStartTime, studentEndTime, tutorGenderPref]);

  useEffect(() => {
    if (matchedTutors.length > 0) {
      if (!matchedTutors.some((t) => t.id === selectedTutorId)) {
        setSelectedTutorId(matchedTutors[0].id);
      }
    } else {
      setSelectedTutorId('');
    }
  }, [matchedTutors, selectedTutorId]);

  const currentQuote = useMemo(() => {
    const rawMinutes = timeStrToMinutes(studentEndTime)-timeStrToMinutes(studentStartTime);
    const durationMinutes = rawMinutes>=120?120:90;
    const durationHours = durationMinutes/60;
    const tutor = tutors.find((t) => t.id === selectedTutorId) || matchedTutors[0] || tutors[0];
    const hourlyRate = resolveTutorHourlyRate(tutor, selectedGradeBand);
    const tutorPayout = Math.round(hourlyRate * durationHours);
    const baseStudentHourly = STUDENT_HOURLY_FEE_BY_GRADE[selectedGradeBand] || 3000;
    const studentFee = Math.round(baseStudentHourly * durationHours);
    const partnerPayout = placeType === 'partner_cafe' ? PARTNER_PAYOUT_PER_BOOKING : 0;
    const platformProfit = studentFee - tutorPayout - partnerPayout;
    return {
      durationMinutes,
      durationHours,
      hourlyRate,
      tutorPayout,
      studentFee,
      partnerPayout,
      platformProfit,
    };
  }, [tutors, matchedTutors, selectedTutorId, selectedGradeBand, placeType, studentStartTime, studentEndTime]);

  const profitSummary = useMemo(() => {
    const validBookings = bookings.filter((b) => b.status !== 'cancelled');
    const dailyMap = {};
    const monthlyMap = {};

    validBookings.forEach((b) => {
      const sFee = Number(b.studentFee) || 4200;
      const tPay = Number(b.tutorPayout) || 3000;
      const pPay = b.placeType === 'partner_cafe' ? PARTNER_PAYOUT_PER_BOOKING : 0;
      const profit = sFee - tPay - pPay;

      const dayKey = b.date || getTodayDateString();
      const monthKey = dayKey.slice(0, 7);

      if (!dailyMap[dayKey]) {
        dailyMap[dayKey] = { period: dayKey, count: 0, sales: 0, tutorCost: 0, partnerCost: 0, profit: 0 };
      }
      dailyMap[dayKey].count += 1;
      dailyMap[dayKey].sales += sFee;
      dailyMap[dayKey].tutorCost += tPay;
      dailyMap[dayKey].partnerCost += pPay;
      dailyMap[dayKey].profit += profit;

      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = { period: monthKey, count: 0, sales: 0, tutorCost: 0, partnerCost: 0, profit: 0 };
      }
      monthlyMap[monthKey].count += 1;
      monthlyMap[monthKey].sales += sFee;
      monthlyMap[monthKey].tutorCost += tPay;
      monthlyMap[monthKey].partnerCost += pPay;
      monthlyMap[monthKey].profit += profit;
    });

    const dailyRows = Object.values(dailyMap).sort((a, b) => b.period.localeCompare(a.period));
    const monthlyRows = Object.values(monthlyMap).sort((a, b) => b.period.localeCompare(a.period));

    const totals = validBookings.reduce(
      (acc, b) => {
        const sFee = Number(b.studentFee) || 4200;
        const tPay = Number(b.tutorPayout) || 3000;
        const pPay = b.placeType === 'partner_cafe' ? PARTNER_PAYOUT_PER_BOOKING : 0;
        acc.sales += sFee;
        acc.tutorCost += tPay;
        acc.partnerCost += pPay;
        acc.profit += sFee - tPay - pPay;
        return acc;
      },
      { sales: 0, tutorCost: 0, partnerCost: 0, profit: 0 }
    );

    return { dailyRows, monthlyRows, totals };
  }, [bookings]);

  const handleVerifyAdminPin = (e) => {
    e.preventDefault();
    if (adminPinInput.trim() === ADMIN_PIN_CODE) {
      setAdminUnlocked(true);
      setAdminPinError('');
      setAdminPinInput('');
      showToast('管理者メニューのロックを解除しました');
    } else {
      setAdminPinError('PINコードが正しくありません。');
    }
  };

  const handleAdminAddTutor = (e) => {
    e.preventDefault();
    // 実講師のみ表示するため、画面上での仮講師追加はしない。
    // 講師登録フォーム→管理画面で承認→本人がシフト登録、の流れを使う。
    showToast('講師は登録フォームで登録し、管理画面で承認してください');
  };


  const toggleRegisterArea = (targetId) => {
    setSelectedAreaIds((prev) =>
      prev.includes(targetId) ? prev.filter((id) => id !== targetId) : [...prev, targetId]
    );
  };

  const registerPartnerCafeEntry = (storeName, address, phone, website) => {
    const autoAreaId = inferAreaIdFromAddress(address);
    const newCafeId = `cafe_${Date.now()}`;
    const newCafeObj = {
      id: newCafeId,
      name: storeName,
      areaId: autoAreaId,
      address: address.trim(),
      phone: phone.trim(),
      website: website.trim(),
      perkText: '学習席優先・1人1ドリンク制',
    };
    setPartnerCafes((prev) => [newCafeObj, ...prev]);
    setManagedCafeId(newCafeId);
    setSearchAreaId(autoAreaId);
    setSelectedPartnerCafeId(newCafeId);
    return autoAreaId;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    const activeRole = normalizeRoleKey(selectedRole, selectedRoleIndex);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        const loggedInUser = await resolveAuthUser(data.user);
        setCurrentUser(loggedInUser);
        if (loggedInUser.role === 'tutor') {
          ensureTutorProfileRegistered(loggedInUser);
        }
        await fetchBookingsFromSupabase(loggedInUser);
        showToast('ログインしました');
      } else {
        const demoUser = {
          id: `demo_${Date.now()}`,
          email: email.trim() || 'demo@cafedestudy.jp',
          role: activeRole,
          fullName: fullName.trim() || (activeRole === 'cafe' ? 'カフェ黒髪' : '熊本太郎'),
          furigana: furigana.trim() || 'くまもとたろう',
          areaId: selectedAreaIds[0] || KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami',
          areaIds: selectedAreaIds,
        };
        setCurrentUser(demoUser);
        if (activeRole === 'tutor') {
          ensureTutorProfileRegistered(demoUser);
        }
        showToast('デモモードでログインしました');
      }
    } catch (err) {
      setAuthError(
        err?.message === 'Invalid login credentials'
          ? 'メールアドレスまたはパスワードが正しくありません。'
          : err?.message || 'ログインに失敗しました。'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!agreedTerms) {
      setAuthError('利用規約への同意が必要です。');
      return;
    }

    const normalizedRole = normalizeRoleKey(selectedRole, selectedRoleIndex);

    if (normalizedRole === 'cafe') {
      if (!cafeAddress.trim()) {
        setAuthError('カフェの店舗住所を入力してください（住所から活動エリアを自動判別します）。');
        return;
      }
      if (!cafePhone.trim()) {
        setAuthError('店舗の電話番号を入力してください。');
        return;
      }
    } else if (selectedAreaIds.length === 0) {
      setAuthError('活動・希望エリアを1つ以上選択してください。');
      return;
    }

    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);

    const assignedAreaId =
      normalizedRole === 'cafe'
        ? inferAreaIdFromAddress(cafeAddress)
        : selectedAreaIds[0] || KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami';

    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              role: normalizedRole,
              full_name: fullName.trim(),
              furigana: furigana.trim(),
              area_id: assignedAreaId,
              area_ids: normalizedRole === 'cafe' ? [assignedAreaId] : selectedAreaIds,
              address: normalizedRole === 'cafe' ? cafeAddress.trim() : '',
              phone: normalizedRole === 'cafe' ? cafePhone.trim() : '',
              website: normalizedRole === 'cafe' ? cafeWebsite.trim() : '',
            },
          },
        });
        if (error) throw error;

        if (normalizedRole === 'cafe') {
          registerPartnerCafeEntry(fullName.trim(), cafeAddress, cafePhone, cafeWebsite);
        }

        const newUserObj = {
          id: data?.session?.user?.id || data?.user?.id || `tutor_${Date.now()}`,
          email: data?.session?.user?.email || data?.user?.email || email.trim(),
          role: normalizedRole,
          fullName: fullName.trim(),
          furigana: furigana.trim(),
          areaId: assignedAreaId,
          areaIds: normalizedRole === 'cafe' ? [assignedAreaId] : selectedAreaIds,
          address: cafeAddress.trim(),
          phone: cafePhone.trim(),
          website: cafeWebsite.trim(),
        };

        if (normalizedRole === 'tutor' && data?.session?.user) {
          // セッションがある場合のみ tutors 行を作成/紐付けする。
          // メール確認待ち（セッションなし）の場合は、確認後ログイン時に
          // claim_tutor_profile が行を作成する。
          await ensureTutorProfileRegistered(newUserObj);
        }

        if (data?.session?.user) {
          setCurrentUser(newUserObj);
          showToast(normalizedRole === 'tutor'
            ? '登録が完了しました。講師登録フォームと同じメールアドレスの場合、承認後にシフト登録画面が使えます'
            : '新規登録・ログインが完了しました');
        } else {
          setAuthNotice(
            '仮登録が完了しました。送信されたメール内のURLをクリックして本登録を完了してください。メールが届かない場合は、迷惑メールフォルダに入っている可能性もありますので、あわせてご確認ください。'
          );
        }
      } else {
        if (normalizedRole === 'cafe') {
          registerPartnerCafeEntry(fullName.trim(), cafeAddress, cafePhone, cafeWebsite);
        }
        const demoRegisteredUser = {
          id: `demo_${Date.now()}`,
          email: email.trim(),
          role: normalizedRole,
          fullName: fullName.trim(),
          furigana: furigana.trim(),
          areaId: assignedAreaId,
          areaIds: normalizedRole === 'cafe' ? [assignedAreaId] : selectedAreaIds,
          address: cafeAddress.trim(),
          phone: cafePhone.trim(),
          website: cafeWebsite.trim(),
        };
        if (normalizedRole === 'tutor') {
          ensureTutorProfileRegistered(demoRegisteredUser);
        }
        setCurrentUser(demoRegisteredUser);
        showToast('新規登録が完了しました');
      }
    } catch (err) {
      const msg = err?.message || '';
      if (msg.includes('User already registered')) {
        setAuthError(
          'このメールアドレスは既に登録済みです。右上の「ログインへ」からログインするか、別のメールアドレスをご使用ください。'
        );
      } else {
        setAuthError(msg || '新規登録に失敗しました。');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (isSupabaseConfigured && supabase) await supabase.auth.signOut();
    } catch (_e) {}
    setCurrentUser(null);
    setMyTutorProfile(null);
    setMyTutorProfileChecked(false);
    setMyTutorShifts({});
    fetchTutorsFromSupabase();
    setBookings([]);
    setOccupancyBookings([]);
    setShowAdminPanel(false);
    setAdminUnlocked(false);
    setAdminPinInput('');
    setAdminPinError('');
    showToast('ログアウトしました');
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (timeStrToMinutes(studentEndTime) <= timeStrToMinutes(studentStartTime)) {
      showToast('終了時刻は開始時刻より後の時刻を選んでください');
      return;
    }
    if (!isAfterBookingCutoff(selectedDate, studentStartTime)) {
      showToast(timeStrToMinutes(studentStartTime) <= 12 * 60
        ? '午前開始のご予約は前日の24:00までです。午後の時間帯か、別の日をお選びください'
        : '午後開始のご予約は開始3時間前までです。別の時間帯をお選びください');
      return;
    }
    if (placeType !== 'partner_cafe' && (!venueName.trim() || !venueArea.trim())) {
      showToast('店舗名とエリアを入力してください');
      return;
    }
    if (!venueRuleAgreed) {
      showToast('店舗ルールへの同意チェックが必要です');
      return;
    }
    const tutor = matchedTutors.find((t) => t.id === selectedTutorId) || matchedTutors[0];
    if (tutor && hasOverlappingBooking([...bookings, ...occupancyBookings], tutor.id, selectedDate, studentStartTime, studentEndTime)) {
      showToast('その時間帯はすでに予約が入っています。別の日時・講師をお選びください');
      return;
    }
    if (!tutor) {
      showToast('選択した日時・科目にシフトが合う講師が見つかりません。別の日時をお選びください');
      return;
    }

    setPaymentProcessing(true);
    let paymentIntentId = '';
    let initialPaymentStatus = paymentMethod === 'paypay' ? 'paypay_paid' : paymentMethod === 'bank' ? 'bank_pending' : 'authorized';

    try {
      if (paymentMethod === 'bank') { initialPaymentStatus = 'bank_pending'; } else {
      const res = await fetch('/.netlify/functions/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: currentQuote.studentFee,
          paymentMethodType: paymentMethod,
          returnUrl: window.location.origin,
          metadata: {
            tutorName: tutor.name,
            subject: selectedSubject,
            date: selectedDate,
            timeRange: `${studentStartTime}〜${studentEndTime}`,
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.paymentIntentId) {
          paymentIntentId = data.paymentIntentId;
        }
        if (paymentMethod === 'paypay' && data?.clientSecret && stripePromise) {
          const stripe = await stripePromise;
          if (stripe) {
            const { error: paypayError } = await stripe.confirmPayPayPayment(data.clientSecret, {
              return_url: window.location.origin,
            });
            if (paypayError) {
              throw new Error(paypayError.message || 'PayPay決済を完了できませんでした。');
            }
          }
          initialPaymentStatus = 'paypay_paid';
        } else if (paymentMethod === 'card') {
          initialPaymentStatus = 'authorized';
        }
      }
      }
    } catch (err) {
      if (STRIPE_PUBLISHABLE_KEY && paymentMethod !== 'bank') {
        setPaymentProcessing(false);
        showToast(err?.message || '決済処理中にエラーが発生しました');
        return;
      }
    }

    const gradeObj = GRADE_BANDS.find((g) => g.id === selectedGradeBand) || GRADE_BANDS[1];

    let placeLabel = '';
    let cafeId = null;
    if (placeType === 'partner_cafe') {
      const cafe = partnerCafes.find((c) => c.id === selectedPartnerCafeId) || filteredPartnerCafes[0];
      placeLabel = `★提携カフェ：${cafe?.name || '提携店舗'}`;
      cafeId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(cafe?.id||'')) ? cafe.id : null;
    } else {
      const venue = VENUE_OPTIONS.find((v) => v.id === placeType);
      placeLabel = `${venue?.label || '指定店舗'}：${venueName.trim()}（${venueArea.trim()}）`;
    }

    const newBooking = {
      id: (window.crypto?.randomUUID ? window.crypto.randomUUID() : `bk_${Date.now()}`),
      studentName: currentUser?.fullName || '受講生',
      studentId: currentUser?.id || '',
      studentEmail: String(currentUser?.email || '').toLowerCase(),
      tutorId: tutor.id,
      tutorName: tutor.name,
      gradeBand: selectedGradeBand,
      gradeLabel: gradeObj.label,
      subject: selectedSubject,
      date: selectedDate,
      timeLabel: `${studentStartTime}〜${studentEndTime}`,
      placeType,
      cafeId,
      placeLabel,
      couponTitle: '',
      couponRedeemed: false,
      venueType: placeType,
      venueName: placeType === 'partner_cafe' ? placeLabel : venueName.trim(),
      venueArea: venueArea.trim(),
      venueSecondChoice: venueSecondChoice.trim(),
      venueRuleAgreed,
      note: requestNote.trim(),
      status: 'confirmed',
      studentFee: currentQuote.studentFee,
      tutorPayout: currentQuote.tutorPayout,
      partnerPayout: currentQuote.partnerPayout,
      paymentMethod,
      paymentStatus: initialPaymentStatus,
      stripePaymentIntentId: paymentIntentId,
    };

    if (isSupabaseConfigured && supabase) {
      const bookingRow = {
          id: newBooking.id,
          student_name: newBooking.studentName,
          student_id: newBooking.studentId || null,
          student_email: newBooking.studentEmail || null,
          tutor_id: newBooking.tutorId,
          tutor_name: newBooking.tutorName,
          cafe_id: newBooking.cafeId,
          grade_band: newBooking.gradeBand,
          grade_label: newBooking.gradeLabel,
          subject: newBooking.subject,
          lesson_date: newBooking.date,
          time_label: newBooking.timeLabel,
          place_type: newBooking.placeType,
          place_label: newBooking.placeLabel,
          coupon_title: '',
          coupon_redeemed: false,
          venue_type: newBooking.venueType,
          venue_name: newBooking.venueName,
          venue_area: newBooking.venueArea,
          venue_second_choice: newBooking.venueSecondChoice,
          venue_rule_agreed: newBooking.venueRuleAgreed,
          note: newBooking.note,
          status: newBooking.status,
          student_fee: newBooking.studentFee,
          tutor_payout: newBooking.tutorPayout,
          partner_payout: newBooking.partnerPayout,
          payment_method: newBooking.paymentMethod,
          payment_status: newBooking.paymentStatus,
          stripe_payment_intent_id: newBooking.stripePaymentIntentId,
      };
      // profiles外部キー・RLSをRPC側で手当てして保存する（sql/bookings-access-fix.sql）
      const { error: saveError } = await supabase.rpc('create_booking', { p_booking: bookingRow });
      if (saveError) {
        setPaymentProcessing(false);
        showToast(`予約を保存できませんでした。時間をおいて再度お試しください（${saveError.message || '保存エラー'}）`);
        return;
      }
    }

    setBookings((prev) => [newBooking, ...prev]);
    setRequestNote('');
    setPaymentProcessing(false);
    showToast(
      paymentMethod === 'paypay'
        ? 'PayPay決済が完了し、予約が確定しました！'
        : paymentMethod === 'bank'
        ? '予約を受け付けました。銀行振込の案内をご確認ください。'
        : 'カード与信枠を確保し、予約が確定しました！'
    );
  };

  const handleUpdateBookingStatus = async (bookingId, nextStatus) => {
    const target = bookings.find((b) => b.id === bookingId);
    let nextPaymentStatus = target?.paymentStatus || 'authorized';

    let lessonReport = '';
    if (nextStatus === 'completed') {
      lessonReport = window.prompt('指導記録を入力してください', '指導内容：\n理解度：\n良かった点：\n次回課題：') || '';
      if (!lessonReport.trim()) { showToast('指導記録の入力が必要です'); return; }
      try {
        await fetch('/.netlify/functions/capture-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentIntentId: target?.stripePaymentIntentId,
            paymentMethodType: target?.paymentMethod || 'card',
          }),
        });
      } catch (_err) {
        // デモ環境フォールバック
      }
      nextPaymentStatus = 'captured';
    } else if (nextStatus === 'cancelled') {
      try {
        await fetch('/.netlify/functions/cancel-or-refund-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentIntentId: target?.stripePaymentIntentId,
            paymentMethodType: target?.paymentMethod || 'card',
          }),
        });
      } catch (_err) {
        // デモ環境フォールバック
      }
      nextPaymentStatus = target?.paymentMethod === 'paypay' ? 'refunded' : 'cancelled';
    }

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? { ...b, status: nextStatus, paymentStatus: nextPaymentStatus }
          : b
      )
    );

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('bookings')
        .update({ status: nextStatus, payment_status: nextPaymentStatus, lesson_report: lessonReport })
        .eq('id', bookingId);
    }

    const labelMap = {
      confirmed: '予約を承認しました',
      completed:
        target?.paymentMethod === 'paypay'
          ? '指導完了を記録しました（PayPay決済・報酬確定）'
          : '指導完了を記録しました（カード本決済・報酬確定）',
      cancelled:
        target?.paymentMethod === 'paypay'
          ? '予約をキャンセルし、PayPay返金処理を実行しました'
          : '予約をキャンセルし、カード与信枠を解除しました',
    };
    showToast(labelMap[nextStatus] || 'ステータスを更新しました');
  };


  const handleRateBooking = async (bookingId) => {
    const stars = Number(window.prompt('講師評価：星を1〜5で入力してください') || 0);
    if (!(stars >= 1 && stars <= 5)) { showToast('星は1〜5で入力してください'); return; }
    const comment = window.prompt('一言コメント（任意）') || '';
    if (isSupabaseConfigured && supabase) {
      await supabase.from('bookings').update({ rating: stars, rating_comment: comment }).eq('id', bookingId);
    }
    showToast('評価を送信しました。ありがとうございます');
  };
  const toggleMyGrade = (gradeId) => {
    setMyTutorGrades((prev) =>
      prev.includes(gradeId) ? prev.filter((g) => g !== gradeId) : [...prev, gradeId]
    );
  };

  const toggleMySubject = (subject) => {
    setMyTutorSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const toggleMyArea = (targetAreaId) => {
    setMyTutorAreas((prev) =>
      prev.includes(targetAreaId)
        ? prev.filter((id) => id !== targetAreaId)
        : [...prev, targetAreaId]
    );
  };

  const handleAddTutorShiftRange = async () => {
    if (timeStrToMinutes(tutorShiftEndTime) <= timeStrToMinutes(tutorShiftStartTime)) {
      showToast('終了時刻は開始時刻より後の時刻を選んでください');
      return;
    }
    if (!myTutorProfile) {
      showToast('講師登録が確認できません。登録フォームと同じメールアドレスでログインしてください');
      return;
    }
    if (myTutorProfile.status !== 'approved') {
      showToast('承認後にシフトを登録できます。現在は承認待ちです');
      return;
    }
    const duplicate = (myTutorShifts[tutorShiftEditDate] || []).some(
      (slot) => slot.start === tutorShiftStartTime && slot.end === tutorShiftEndTime
    );
    if (duplicate) { showToast('同じ時間帯がすでに登録されています'); return; }
    // 直接insertはRLSポリシー経由で失敗し得るため、本人・承認済みを
    // サーバー側で確認するRPCを使う（tutor-shifts-rls-rpc-fix.sql）。
    const { data, error } = await supabase.rpc('add_my_tutor_shift', {
      p_shift_date: tutorShiftEditDate,
      p_start_time: tutorShiftStartTime,
      p_end_time: tutorShiftEndTime,
    });
    if (error) {
      console.error('add_my_tutor_shift failed', error);
      const msg = String(error.message || '');
      if (msg.includes('tutor_not_approved')) {
        showToast('承認後にシフトを登録できます。現在は承認待ちです');
        // 承認状態が変わっている可能性があるので最新状態を取り直す
        if (currentUser) ensureTutorProfileRegistered(currentUser);
      } else if (msg.includes('tutor_profile_not_found')) {
        showToast('講師登録が確認できません。一度ログアウトして再度ログインしてください');
      } else {
        showToast(`シフトの保存に失敗しました（${error.code || msg || '不明なエラー'}）`);
      }
      return;
    }
    if (data && data.duplicate) { showToast('同じ時間帯がすでに登録されています'); return; }
    setMyTutorShifts((prev) => {
      const nextSlots = [...(prev[tutorShiftEditDate] || []),
        { id: String(data.id), start: tutorShiftStartTime, end: tutorShiftEndTime }]
        .sort((a, b) => timeStrToMinutes(a.start) - timeStrToMinutes(b.start));
      return { ...prev, [tutorShiftEditDate]: nextSlots };
    });
    await fetchTutorsFromSupabase();
    showToast(`${formatDateJapanese(tutorShiftEditDate)} ${tutorShiftStartTime}〜${tutorShiftEndTime} のシフトを登録しました`);
  };

  const handleRemoveTutorShiftRange = async (dateStr, shiftId) => {
    const { data: deleted, error } = await supabase.rpc('delete_my_tutor_shift', {
      p_shift_id: shiftId,
    });
    if (error || deleted !== true) {
      console.error('delete_my_tutor_shift failed', error);
      showToast(`シフトの削除に失敗しました（${(error && (error.code || error.message)) || '対象が見つかりません'}）`);
      return;
    }
    setMyTutorShifts((prev) => {
      const nextSlots = (prev[dateStr] || []).filter((slot) => slot.id !== shiftId);
      const updated = { ...prev };
      if (nextSlots.length > 0) updated[dateStr] = nextSlots; else delete updated[dateStr];
      return updated;
    });
    await fetchTutorsFromSupabase();
    showToast('シフト時間帯を削除しました');
  };

  const handleBroadcastFlashOffer = (e) => {
    e.preventDefault();
    if (timeStrToMinutes(flashEndTime) <= timeStrToMinutes(flashStartTime)) {
      showToast('終了時刻は開始時刻より後の時刻を選んでください');
      return;
    }
    const cafe = partnerCafes.find((c) => c.id === managedCafeId) || partnerCafes[0];

    const newBroadcast = {
      id: `flash_${Date.now()}`,
      cafeId: cafe?.id,
      cafeName: cafe?.name || '提携カフェ',
      areaId: cafe?.areaId || KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami',
      date: flashOfferDate,
      startTime: flashStartTime,
      endTime: flashEndTime,
      slotLabel: `${flashStartTime}〜${flashEndTime}`,
      seats: Number(flashVacantSeats) || 2,
      couponTitle: '',
    };
    setFlashBroadcasts((prev) => [newBroadcast, ...prev]);
    showToast('受講生画面に空き席・空き日時速報を配信しました！');
  };

  const handleToggleRedeemCoupon = (bookingId) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, couponRedeemed: !b.couponRedeemed } : b))
    );
    showToast('来店確認ステータスを更新しました');
  };

  const handleAdminUpdateTutorRate = (tutorId, rateKey, rawValue) => {
    const cleaned = String(rawValue).replace(/[^\d]/g, '');
    const num = cleaned === '' ? 0 : Math.max(0, Number(cleaned));

    setTutors((prev) =>
      prev.map((t) => {
        if (t.id !== tutorId) return t;
        const updated = { ...t, [rateKey]: num };
        if (rateKey === 'hourlyRateJuniorHigh') {
          updated.hourlyRate = num;
        }
        return updated;
      })
    );

    setBookings((prev) =>
      prev.map((b) => {
        if (b.tutorId !== tutorId || b.status === 'completed') return b;
        const targetKey =
          b.gradeBand === 'elementary'
            ? 'hourlyRateElementary'
            : b.gradeBand === 'high_school'
            ? 'hourlyRateHighSchool'
            : 'hourlyRateJuniorHigh';
        if (targetKey !== rateKey) return b;
        return {
          ...b,
          tutorPayout: num * 2,
        };
      })
    );
  };

  const handleToggleTutorVerified = (tutorId) => {
    setTutors((prev) =>
      prev.map((t) => (t.id === tutorId ? { ...t, verified: !t.verified } : t))
    );
    showToast('講師の学生証・本人確認ステータスを更新しました');
  };

  const renderHeader = () => {
    const userRoleKey = normalizeRoleKey(currentUser?.role);
    const roleBadgeLabel =
      userRoleKey === 'cafe' ? '提携カフェ' : userRoleKey === 'tutor' ? '指導講師' : '受講生';

    return (
      <header className="bg-[#1E3932] text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#00704A] border border-white/30 flex items-center justify-center font-black text-base">
              C
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight leading-tight">
                カフェスタ（Cafe De Study）
              </h1>
              <p className="text-[11px] text-[#D4E9E2]">
                熊本県内の授業科目・自由日時シフト・場所別マッチング
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!currentUser ? (
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAuthNotice('');
                  if (authMode === 'login') {
                    setAuthMode('register');
                    setRegisterStep('terms');
                    setAgreedTerms(false);
                  } else {
                    setAuthMode('login');
                  }
                }}
                className="px-3.5 py-1.5 rounded-full bg-white text-[#1E3932] font-bold text-xs sm:text-sm hover:bg-[#D4E9E2] transition"
              >
                {authMode === 'login' ? '新規登録へ' : 'ログインへ'}
              </button>
            ) : (
              <>
                <div className="hidden sm:flex items-center gap-1.5 bg-[#00704A] px-3 py-1 rounded-full text-xs font-bold">
                  <span>{roleBadgeLabel}</span>
                  <span>・</span>
                  <span>{currentUser.fullName}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-full border border-white/40 text-xs font-bold hover:bg-white/10 transition"
                >
                  ログアウト
                </button>
              </>
            )}
          </div>
        </div>
      </header>
    );
  };

  const renderAuthScreen = () => {
    const normalizedRole = normalizeRoleKey(selectedRole, selectedRoleIndex);
    const termsList = getTermsListByRole(normalizedRole);
    const activeRoleObj = ROLE_OPTIONS?.[selectedRoleIndex] || ROLE_OPTIONS?.[0];
    const activeRoleTitle =
      activeRoleObj?.title ||
      activeRoleObj?.label ||
      activeRoleObj?.name ||
      (normalizedRole === 'cafe'
        ? '提供カフェ店舗'
        : normalizedRole === 'tutor'
        ? '指導講師（大学生・社会人）'
        : '受講生・保護者');

    return (
      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-white rounded-3xl shadow-sm border border-[#D4E9E2] p-6 sm:p-8">
          <div className="mb-6">
            <span className="inline-block px-3 py-1 rounded-full bg-[#D4E9E2] text-[#1E3932] text-xs font-extrabold mb-2">
              入会金10,000円（2027年1月末までの登録は0円）・90分/120分コマ
            </span>
            <h2 className="text-2xl font-black text-[#1E3932]">
              カフェスタ（Cafe De Study）
            </h2>
            <p className="text-xs sm:text-sm text-[#1E3932]/75 mt-1">
              {authMode === 'login'
                ? '登録済みのメールアドレスとパスワードでログインしてください。'
                : '区分を選択し、利用規約に同意のうえ無料アカウントを作成します。'}
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-bold">
              {authError}
            </div>
          )}
          {authNotice && (
            <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold">
              {authNotice}
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#1E3932] mb-1">
                  メールアドレス
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#00704A]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E3932] mb-1">
                  パスワード
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="6文字以上のパスワード"
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#00704A]"
                  required
                />
              </div>

              {!isSupabaseConfigured && (
                <div>
                  <label className="block text-xs font-bold text-[#1E3932] mb-1">
                    デモログイン区分（Supabase未接続時用）
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(ROLE_OPTIONS || []).map((role, idx) => {
                      const isSelected = idx === selectedRoleIndex;
                      const badgeText = role.badge || role.title || role.label || '区分';
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelectedRoleIndex(idx);
                            setSelectedRole(normalizeRoleKey(role.id || role.title || role.label, idx));
                          }}
                          style={
                            isSelected
                              ? { backgroundColor: '#00704A', color: '#FFFFFF', borderColor: '#00704A' }
                              : { backgroundColor: '#FFFFFF', color: '#1E3932', borderColor: '#CBD5E1' }
                          }
                          className="py-2 px-2 rounded-xl text-xs font-bold border"
                        >
                          {badgeText}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-full bg-[#00704A] hover:bg-[#1E3932] text-white font-extrabold text-sm transition disabled:opacity-50"
              >
                {authLoading ? 'ログイン処理中...' : 'ログインする'}
              </button>

              {isSupabaseConfigured && (
                <ForgotPasswordBox supabase={supabase} email={email} />
              )}
            </form>
          ) : (
            <div>
              {registerStep === 'terms' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1E3932] mb-2">
                      1. 登録区分を選択してください
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(ROLE_OPTIONS || []).map((role, idx) => {
                        const isSelected = idx === selectedRoleIndex;
                        const mainLabel =
                          role.title || role.label || role.name || role.badge || '区分';
                        const subLabel =
                          role.subtitle || role.description || role.desc || '';

                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setSelectedRoleIndex(idx);
                              setSelectedRole(normalizeRoleKey(role.id || mainLabel, idx));
                              setAgreedTerms(false);
                            }}
                            style={
                              isSelected
                                ? { backgroundColor: '#1E3932', color: '#FFFFFF', borderColor: '#1E3932' }
                                : { backgroundColor: '#FFFFFF', color: '#1E3932', borderColor: '#00704A' }
                            }
                            className="p-3 rounded-2xl border-2 text-left transition shadow-xs"
                          >
                            <div className="text-xs font-extrabold leading-snug">
                              {isSelected ? '✓ ' : ''}
                              {mainLabel}
                            </div>
                            {subLabel && (
                              <div
                                style={{
                                  color: isSelected ? '#D4E9E2' : '#334155',
                                }}
                                className="text-[11px] mt-0.5 leading-snug"
                              >
                                {subLabel}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-[#1E3932]">
                        2. {activeRoleTitle} 利用規約（必ずスクロールしてご確認ください）
                      </span>
                    </div>
                    <div className="h-48 overflow-y-auto rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-3 text-xs leading-relaxed text-[#1E3932]">
                      {termsList.map((item, idx) => (
                        <div key={idx}>
                          <p className="font-extrabold text-[#1E3932]">{item.title}</p>
                          <p className="mt-0.5 text-[#1E3932]/85">{item.body}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#D4E9E2]/40 border border-[#D4E9E2] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => setAgreedTerms(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#00704A]"
                    />
                    <span className="text-xs font-bold text-[#1E3932]">
                      上記の「{activeRoleTitle} 利用規約」の内容を確認し、同意します。
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={!agreedTerms}
                    onClick={() => {
                      setAuthError('');
                      setRegisterStep('form');
                    }}
                    className="w-full py-3 rounded-full bg-[#00704A] hover:bg-[#1E3932] text-white font-extrabold text-sm transition disabled:opacity-40"
                  >
                    同意して情報入力へ進む
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="flex items-center justify-between bg-[#D4E9E2]/50 px-3.5 py-2 rounded-2xl text-xs">
                    <span className="font-bold text-[#1E3932]">
                      登録区分：{activeRoleTitle}（規約同意済み）
                    </span>
                    <button
                      type="button"
                      onClick={() => setRegisterStep('terms')}
                      className="underline font-bold text-[#00704A]"
                    >
                      区分・規約を変更
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        {normalizedRole === 'cafe' ? 'カフェ店舗名・法人名 *' : '氏名（フルネーム） *'}
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={normalizedRole === 'cafe' ? '例：カフェ黒髪' : '例：熊本太郎'}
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
                        placeholder={normalizedRole === 'cafe' ? '例：かふぇくろかみ' : '例：くまもとたろう'}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                      />
                    </div>
                  </div>

                  {normalizedRole === 'cafe' ? (
                    <div className="space-y-3 p-4 rounded-2xl bg-[#F8FAFC] border border-[#CBD5E1]">
                      <div className="text-xs font-extrabold text-[#1E3932]">
                        提携カフェ店舗情報（住所から受講生検索用エリアへ自動振り分け）
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          カフェの住所（熊本県内） *
                        </label>
                        <input
                          type="text"
                          value={cafeAddress}
                          onChange={(e) => setCafeAddress(e.target.value)}
                          placeholder="例：熊本市中央区黒髪2丁目14-3"
                          className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm bg-white"
                          required
                        />
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold text-[#00704A]">
                          <span>📍 自動振り分けエリア：</span>
                          <span className="px-2 py-0.5 rounded-full bg-[#D4E9E2] text-[#1E3932]">
                            {inferredCafeArea.name}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold mb-1">電話番号 *</label>
                          <input
                            type="tel"
                            value={cafePhone}
                            onChange={(e) => setCafePhone(e.target.value)}
                            placeholder="例：096-123-4567"
                            className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm bg-white"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            ウェブサイト・SNS（任意）
                          </label>
                          <input
                            type="url"
                            value={cafeWebsite}
                            onChange={(e) => setCafeWebsite(e.target.value)}
                            placeholder="https://example.com"
                            className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-bold text-[#1E3932]">
                          活動・希望エリア（熊本県内・複数選択可） *
                        </label>
                        <span className="text-[11px] font-bold text-[#00704A]">
                          {selectedAreaIds.length}エリア選択中
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 p-3 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC]">
                        {KUMAMOTO_PREFECTURE_AREAS.map((area) => {
                          const isSelected = selectedAreaIds.includes(area.id);
                          return (
                            <button
                              key={area.id}
                              type="button"
                              onClick={() => toggleRegisterArea(area.id)}
                              style={
                                isSelected
                                  ? { backgroundColor: '#00704A', color: '#FFFFFF', borderColor: '#00704A' }
                                  : { backgroundColor: '#FFFFFF', color: '#1E3932', borderColor: '#CBD5E1' }
                              }
                              className="px-3 py-1.5 rounded-full text-xs font-bold border transition"
                            >
                              {isSelected ? '✓ ' : ''}
                              {area.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold mb-1">メールアドレス *</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@email.com"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">パスワード（6文字以上） *</label>
                    <input
                      type="password"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="6文字以上のパスワード"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 rounded-full bg-[#00704A] hover:bg-[#1E3932] text-white font-extrabold text-sm transition disabled:opacity-50"
                  >
                    {authLoading ? '送信中...' : '登録してはじめる'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </main>
    );
  };

  const renderStudentDashboard = () => {
    const monthDays = getMonthDays(calYear, calMonth);
    const selectedPartnerCafeObj =
      partnerCafes.find((c) => c.id === selectedPartnerCafeId) || filteredPartnerCafes[0];

    return (
      <div className="space-y-6">
        {flashBroadcasts.length > 0 && (
          <section className="bg-[#1E3932] text-white rounded-3xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932]">
                提携カフェ空き日時・タイムセール速報
              </span>
              <span className="text-[11px] text-[#D4E9E2]">即時予約OK</span>
            </div>
            <div className="space-y-2">
              {flashBroadcasts.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="bg-white/10 rounded-2xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-extrabold">
                      【{formatDateJapanese(item.date)} {item.slotLabel} 空き席速報】{item.cafeName} で学習席
                      {item.seats}席空きあり！
                    </p>
                    {item.couponTitle && (
                      <p className="text-[#D4E9E2] mt-0.5">場所：{item.placeLabel}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaceType('partner_cafe');
                      if (item.areaId) setSearchAreaId(item.areaId);
                      if (item.cafeId) setSelectedPartnerCafeId(item.cafeId);
                      setSelectedDate(item.date);
                      if (item.startTime) setStudentStartTime(item.startTime);
                      if (item.endTime) setStudentEndTime(item.endTime);
                      showToast(`${item.cafeName} の空き日時を条件に反映しました`);
                    }}
                    className="self-start sm:self-center px-3 py-1.5 rounded-full bg-white text-[#1E3932] font-extrabold text-xs shrink-0"
                  >
                    この空き日時で講師を探す
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <form onSubmit={handleCreateBooking} className="space-y-6">
          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-[#D4E9E2] pb-3">
              <h2 className="text-base sm:text-lg font-black text-[#1E3932]">
                1. 希望日時（カレンダー＆時刻プルダウン）・科目・エリアを指定
              </h2>
              <span className="text-xs font-bold text-[#00704A]">
                希望時間：{currentQuote.durationHours}時間
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-[#D4E9E2] p-3.5 bg-[#F8FAFC]">
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 0) {
                        setCalYear((y) => y - 1);
                        setCalMonth(11);
                      } else {
                        setCalMonth((m) => m - 1);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border text-xs font-bold"
                  >
                    ◀ 前月
                  </button>
                  <span className="text-sm font-black text-[#1E3932]">
                    {calYear}年 {calMonth + 1}月
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 11) {
                        setCalYear((y) => y + 1);
                        setCalMonth(0);
                      } else {
                        setCalMonth((m) => m + 1);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border text-xs font-bold"
                  >
                    翌月 ▶
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold mb-1">
                  {WEEKDAYS_JP.map((w, idx) => (
                    <div
                      key={w}
                      className={
                        idx === 0 ? 'text-rose-600' : idx === 6 ? 'text-sky-600' : 'text-[#1E3932]/70'
                      }
                    >
                      {w}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {monthDays.map((day, i) => {
                    if (!day) return <div key={`empty_${i}`} className="h-9" />;
                    const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(
                      day
                    ).padStart(2, '0')}`;
                    const isPicked = selectedDate === dateStr;
                    const hasAnyTutor = tutors.some(
                      (t) => (t.availableShifts?.[dateStr] || []).length > 0
                    );
                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => setSelectedDate(dateStr)}
                        className={`h-9 rounded-xl text-xs font-extrabold transition relative ${
                          isPicked
                            ? 'bg-[#00704A] text-white shadow-sm'
                            : 'bg-white text-[#1E3932] hover:bg-[#D4E9E2]/60'
                        }`}
                      >
                        {day}
                        {hasAnyTutor && !isPicked && (
                          <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#00704A]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#D4E9E2] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-extrabold text-[#1E3932]">
                      希望時間帯（選択日：{formatDateJapanese(selectedDate)}）
                    </label>
                    <span className="text-[11px] font-extrabold text-[#00704A]">
                      {studentStartTime}〜{studentEndTime}（{currentQuote.durationHours}時間）
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-[#1E3932]/70">予約受付は、午前開始は前日の24:00まで、午後開始は開始3時間前までです。</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#1E3932]/80 mb-1">
                        開始時刻
                      </label>
                      <select
                        value={studentStartTime}
                        onChange={(e) => {
                          const nextStart = e.target.value;
                          const dur = (timeStrToMinutes(studentEndTime)-timeStrToMinutes(studentStartTime))>=120?120:90;
                          setStudentStartTime(nextStart);
                          setStudentEndTime(minutesToTimeStr(timeStrToMinutes(nextStart) + dur));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm font-extrabold bg-white text-[#1E3932]"
                      >
                        {TIME_OPTIONS.slice(0, -1).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.value}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#1E3932]/80 mb-1">
                        終了時刻
                      </label>
                      <select
                        value={studentEndTime}
                        onChange={(e) => setStudentEndTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm font-extrabold bg-white text-[#1E3932]"
                      >
                        {[90,120].map((dur) => {
                          const v = minutesToTimeStr(timeStrToMinutes(studentStartTime)+dur);
                          return <option key={dur} value={v}>{v}（{dur}分）</option>;
                        })}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-[#1E3932] mb-1">
                      希望エリア（熊本県内）
                    </label>
                    <select
                      value={searchAreaId}
                      onChange={(e) => setSearchAreaId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white font-bold text-[#1E3932]"
                    >
                      {availableSearchAreas.length === 0 ? (
                        <option value="">現在対応できるエリアがありません</option>
                      ) : availableSearchAreas.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#1E3932] mb-1">講師の性別希望（女子の方は同性の女性講師も選べます）</label>
                    <select value={tutorGenderPref} onChange={(e) => setTutorGenderPref(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white font-bold text-[#1E3932]">
                      <option value="any">希望なし</option>
                      <option value="female">女性講師のみ</option>
                      <option value="male">男性講師のみ</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#1E3932] mb-1">
                      学年区分
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {GRADE_BANDS.map((band) => (
                        <button
                          key={band.id}
                          type="button"
                          onClick={() => setSelectedGradeBand(band.id)}
                          className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                            selectedGradeBand === band.id
                              ? 'bg-[#00704A] text-white border-[#00704A]'
                              : 'bg-[#F7F9F8] text-[#1E3932] border-[#CBD5E1]'
                          }`}
                        >
                          {band.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#1E3932] mb-1.5">
                教えてほしい授業科目
              </label>
              <div className="flex flex-wrap gap-2">
                {SUBJECT_OPTIONS.map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSelectedSubject(subj)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                      selectedSubject === subj
                        ? 'bg-[#1E3932] text-white border-[#1E3932]'
                        : 'bg-white text-[#1E3932] border-[#CBD5E1] hover:border-[#00704A]'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#1E3932] mb-1.5">
                指導場所のタイプを選択（
                {KUMAMOTO_PREFECTURE_AREAS.find((a) => a.id === searchAreaId)?.name}）
              </label>
              <p className="text-[11px] text-[#1E3932]/75 mb-2">確実に使えるのは提携カフェです。提携カフェ以外は希望場所として扱い、利用可否は店舗のルールが優先します。</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {VENUE_OPTIONS.map((venue) => (
                  <button key={venue.id} type="button" onClick={() => setPlaceType(venue.id)}
                    className={`p-3 rounded-2xl border text-left transition ${placeType === venue.id ? 'bg-[#00704A] text-white border-[#00704A]' : 'bg-[#F7F9F8] text-[#1E3932] border-[#CBD5E1]'}`}>
                    <div className="text-xs font-extrabold">{venue.id === 'partner_cafe' ? '★ ' : ''}{venue.label}</div>
                    {venue.id === 'partner_cafe' && <div className="text-[11px] opacity-85 mt-0.5">学習席優先・1人1ドリンク制</div>}
                    {currentQuote.durationMinutes >= 120 && (venue.group === 'partner' || venue.group === 'cafe') && <div className="text-[11px] opacity-85 mt-0.5">120分コマにおすすめ</div>}
                  </button>
                ))}
              </div>

              {placeType === 'partner_cafe' && (
                <div className="mt-3 p-3.5 rounded-2xl bg-[#D4E9E2]/40 border border-[#D4E9E2] space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold">
                        エリア内の提携カフェ店舗を選択
                      </label>
                      {areaMatchedCafes.length === 0 && (
                        <span className="text-[11px] text-amber-800 font-bold">
                          ※このエリアの登録店舗はまだ少ないため全店舗を表示中
                        </span>
                      )}
                    </div>
                    <select
                      value={selectedPartnerCafeId}
                      onChange={(e) => setSelectedPartnerCafeId(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-sm bg-white font-bold text-[#1E3932]"
                    >
                      {filteredPartnerCafes.map((cafe) => (
                        <option key={cafe.id} value={cafe.id}>
                          {cafe.name}
                        </option>
                      ))}
                    </select>
                    {selectedPartnerCafeObj && (
                      <div className="mt-2 p-2.5 rounded-xl bg-white/80 text-[11px] text-[#1E3932] space-y-0.5 border border-[#D4E9E2]">
                        {selectedPartnerCafeObj.address && (
                          <p>📍 住所：{selectedPartnerCafeObj.address}</p>
                        )}
                        {selectedPartnerCafeObj.phone && (
                          <p>📞 電話：{selectedPartnerCafeObj.phone}</p>
                        )}
                        {selectedPartnerCafeObj.website && (
                          <p>
                            🌐 Web：
                            <a
                              href={selectedPartnerCafeObj.website}
                              target="_blank"
                              rel="noreferrer"
                              className="underline text-[#00704A] font-bold"
                            >
                              {selectedPartnerCafeObj.website}
                            </a>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}


              {placeType !== 'partner_cafe' && (
                <div id="chain-store-panel" className="mt-3 p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#CBD5E1] space-y-2">
                  <label className="block text-xs font-bold">
                    {searchAreaName}と近隣の{VENUE_OPTIONS.find((v) => v.id === placeType)?.label}店舗を選択
                  </label>
                  {chainStoresInArea.length > 0 ? (
                    <select
                      value={selectedChainStoreName}
                      onChange={(e) => {
                        const store = chainStoresInArea.find((s) => s.name === e.target.value);
                        setSelectedChainStoreName(e.target.value);
                        if (store) {
                          setVenueName(store.name);
                          setVenueArea(store.address);
                        }
                      }}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-sm bg-white font-bold text-[#1E3932]"
                    >
                      <option value="">店舗を選んでください</option>
                      {chainStoresInArea.map((store) => (
                        <option key={store.name} value={store.name}>
                          {store.nearby ? '【近隣】' : ''}{store.name}（{store.address}）
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-[11px] text-amber-800 font-bold">
                      この地域には登録店舗がありません。店舗名を入力してください。
                    </p>
                  )}
                  <label className="block text-xs font-bold">店舗名 *（一覧にない場合は入力）</label>
                  <input type="text" value={venueName} onChange={(e) => { setVenueName(e.target.value); setSelectedChainStoreName(''); }} placeholder="例：スターバックス ○○店" className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-sm" required />
                  <label className="block text-xs font-bold">エリア・最寄り *</label>
                  <input type="text" value={venueArea} onChange={(e) => setVenueArea(e.target.value)} placeholder="例：熊本市中央区・○○駅近く" className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-sm" required />
                </div>
              )}
              <div className="mt-3 space-y-2">
                <label className="block text-xs font-bold">第2希望の場所（任意）</label>
                <input type="text" value={venueSecondChoice} onChange={(e) => setVenueSecondChoice(e.target.value)} placeholder="満席・利用できない場合の代替場所" className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-sm" />
                <label className="flex items-start gap-2 text-xs font-bold text-[#1E3932]">
                  <input type="checkbox" checked={venueRuleAgreed} onChange={(e) => setVenueRuleAgreed(e.target.checked)} className="mt-0.5" />
                  <span>{VENUE_RULE_AGREEMENT_TEXT}</span>
                </label>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#D4E9E2] pb-3">
              <div>
                <h2 className="text-base sm:text-lg font-black text-[#1E3932]">
                  2. 条件・シフトが一致した講師を選択
                </h2>
                <p className="text-xs text-[#1E3932]/75 mt-0.5">
                  {formatDateJapanese(selectedDate)} {studentStartTime}〜{studentEndTime} ／{' '}
                  {selectedSubject} ／{' '}
                  {GRADE_BANDS.find((g) => g.id === selectedGradeBand)?.label}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#D4E9E2] text-[#1E3932] text-xs font-extrabold self-start sm:self-center">
                シフト一致講師：{matchedTutors.length}名
              </span>
            </div>

            {matchedTutors.length === 0 ? (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <p className="font-extrabold">
                  選択中の日時（{formatDateJapanese(selectedDate)} {studentStartTime}〜
                  {studentEndTime}）と「{selectedSubject}」にシフトが合致する講師がまだ登録されていません。
                </p>
                <p>
                  カレンダーの別の日付・開始〜終了時刻プルダウンを変更するか、科目を変更するとシフトが合う講師が表示されます。
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {matchedTutors.map((tutor) => {
                  const isSelected = tutor.id === selectedTutorId;
                  const dayShifts = tutor.availableShifts?.[selectedDate] || [];
                  return (
                    <button
                      key={tutor.id}
                      type="button"
                      onClick={() => setSelectedTutorId(tutor.id)}
                      className={`p-4 rounded-2xl border text-left transition ${
                        isSelected
                          ? 'bg-[#1E3932] text-white border-[#1E3932] shadow-sm'
                          : 'bg-[#F7F9F8] text-[#1E3932] border-[#D4E9E2] hover:border-[#00704A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-sm">{tutor.name}</span>
                        <div className="flex items-center gap-1">
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              isSelected ? 'bg-[#CBA258] text-[#1E3932]' : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            ✓ シフト一致
                          </span>
                          {tutor.verified && (
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                isSelected ? 'bg-[#00704A] text-white' : 'bg-[#D4E9E2] text-[#1E3932]'
                              }`}
                            >
                              学生証確認済
                            </span>
                          )}
                        </div>
                      </div>
                      <p
                        className={`text-xs mt-1 ${
                          isSelected ? 'text-[#D4E9E2]' : 'text-[#1E3932]/75'
                        }`}
                      >
                        {tutor.university}
                      </p>
                      {dayShifts.length > 0 && (
                        <p
                          className={`text-[11px] font-bold mt-1 ${
                            isSelected ? 'text-[#CBA258]' : 'text-[#00704A]'
                          }`}
                        >
                          当日シフト：{dayShifts.map((s) => `${s.start}〜${s.end}`).join(' / ')}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {(tutor.teachableSubjects || []).slice(0, 5).map((s) => (
                          <span
                            key={s}
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              s === selectedSubject
                                ? 'bg-[#00704A] text-white'
                                : isSelected
                                ? 'bg-white/15 text-white'
                                : 'bg-white text-[#1E3932]'
                            }`}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-4">
            <h2 className="text-base sm:text-lg font-black text-[#1E3932]">
              3. お支払い方法選択・指導リクエスト送信
            </h2>

            <div>
              <label className="block text-xs font-extrabold text-[#1E3932] mb-1.5">
                お支払い方法（クレジットカード／PayPay／銀行振込）
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-3.5 rounded-2xl border text-left transition ${
                    paymentMethod === 'card'
                      ? 'bg-[#00704A] text-white border-[#00704A]'
                      : 'bg-[#F7F9F8] text-[#1E3932] border-[#CBD5E1]'
                  }`}
                >
                  <div className="text-xs font-extrabold">💳 クレジットカード</div>
                  <div className="text-[11px] opacity-90 mt-0.5">
                    リクエスト時に仮決済（与信確保）・指導完了後に本決済
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('paypay')}
                  className={`p-3.5 rounded-2xl border text-left transition ${
                    paymentMethod === 'paypay'
                      ? 'bg-[#00704A] text-white border-[#00704A]'
                      : 'bg-[#F7F9F8] text-[#1E3932] border-[#CBD5E1]'
                  }`}
                >
                  <div className="text-xs font-extrabold">📱 PayPay</div>
                  <div className="text-[11px] opacity-90 mt-0.5">
                    予約時に即時決済・キャンセル／辞退時は自動返金
                  </div>
                </button>
                <button type="button" onClick={() => setPaymentMethod('bank')} className={`p-3.5 rounded-2xl border text-left transition ${paymentMethod === 'bank' ? 'bg-[#00704A] text-white border-[#00704A]' : 'bg-[#F7F9F8] text-[#1E3932] border-[#CBD5E1]'}`}>
                  <div className="text-xs font-extrabold">🏦 銀行振込（前払い）</div>
                  <div className="text-[11px] opacity-90 mt-0.5">公式LINEで振込先を案内・入金確認後に確定</div>
                </button>
              </div>
            </div>

            {paymentMethod === 'bank' && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs space-y-1">
                <div className="font-extrabold">銀行振込（前払い）の振込先</div>
                <div>PayPay銀行（0033）ビジネス営業部（店番号005）普通 2522246</div>
                <div>口座名義：結家矢野賞太</div>
                <div>振込手数料はご負担ください。振込後は公式LINEに【振込完了・お名前・予約日時】を送ってください。入金確認後に予約確定となります。</div>
              </div>
            )}
            <div>
              <label className="block text-xs font-extrabold mb-1">
                指導内容・単元の希望メモ（任意）
              </label>
              <textarea
                rows={2}
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                placeholder="例：期末テスト前の二次関数と英作文を中心に見てもらいたいです。"
                className="w-full px-3.5 py-2 rounded-2xl border border-[#CBD5E1] text-xs"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#D4E9E2]/50 border border-[#D4E9E2] space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>
                  受講料（{GRADE_BANDS.find((g) => g.id === selectedGradeBand)?.label}・
                  {currentQuote.durationHours}時間）
                </span>
                <span className="text-lg font-black text-[#1E3932]">
                  ¥{currentQuote.studentFee.toLocaleString()}
                </span>
              </div>
              <p className="text-[11px] text-[#1E3932]/75">
                {paymentMethod === 'paypay'
                  ? '※PayPay選択時は予約送信時に決済が完了します。万が一キャンセル・辞退となった場合は返金処理を行います。'
                  : '※カード選択時は講師承認時に仮決済（与信枠確保）、講師の「指導完了」報告後に本決済となります。'}
              </p>
            </div>

            <button
              type="submit"
              disabled={matchedTutors.length === 0 || paymentProcessing}
              className="w-full py-3.5 rounded-full bg-[#00704A] hover:bg-[#1E3932] text-white font-extrabold text-sm shadow-sm transition disabled:opacity-40"
            >
              {paymentProcessing
                ? '決済処理中...'
                : paymentMethod === 'paypay'
                ? `PayPayで ¥${currentQuote.studentFee.toLocaleString()} を決済して送信`
                : paymentMethod === 'bank'
                ? `銀行振込で予約を送信（¥${currentQuote.studentFee.toLocaleString()}）`
                : `カード与信を確保してリクエストを送信（¥${currentQuote.studentFee.toLocaleString()}）`}
            </button>
          </section>
        </form>

        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-3">
          <h3 className="text-base font-black text-[#1E3932]">送信済み・確定済みの指導予約</h3>
          <div className="space-y-2.5">
            {getOwnStudentBookings(bookings, currentUser).length === 0 && (
              <p className="text-xs text-[#1E3932]/70 p-3.5 rounded-2xl border border-dashed border-[#D4E9E2] bg-[#F8FAFC]">
                まだ予約はありません。上のフォームから予約すると、ここにあなたの予約だけが表示されます。
              </p>
            )}
            {getOwnStudentBookings(bookings, currentUser).map((bk) => (
              <div
                key={bk.id}
                className="p-3.5 rounded-2xl border border-[#D4E9E2] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="text-xs space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-[#1E3932]">
                      {formatDateJapanese(bk.date)} {bk.timeLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#D4E9E2] text-[#1E3932] font-extrabold text-[11px]">
                      {bk.gradeLabel || '中学生'}・{bk.subject || '数学'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#CBD5E1] text-[#1E3932] font-bold text-[10px]">
                      {formatPaymentStatusLabel(bk)}
                    </span>
                  </div>
                  <p className="text-[#1E3932]/80">
                    担当：{bk.tutorName} ／ {bk.placeLabel}
                  </p>
                  {bk.couponTitle && (
                    <p className="text-[#00704A] font-bold">場所：{bk.placeLabel}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 self-end sm:self-center w-full sm:w-auto justify-end">
                  <span className="text-xs font-black">
                    ¥{(Number(bk.studentFee) || 4200).toLocaleString()}
                  </span>
                  {bk.status === 'completed' && (
                    <button type="button" onClick={() => handleRateBooking(bk.id)} className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold">★ 評価する</button>
                  )}
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                      bk.status === 'confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : bk.status === 'completed'
                        ? 'bg-[#1E3932] text-white'
                        : bk.status === 'cancelled'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {bk.status === 'confirmed'
                      ? '承認済み'
                      : bk.status === 'completed'
                      ? '指導完了'
                      : bk.status === 'cancelled'
                      ? 'キャンセル'
                      : '承認待ち'}
                  </span>
                  <BookingChat booking={bk} currentUser={currentUser} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  };

  const renderTutorDashboard = () => {
    const normalizedCurrentName = normalizePersonName(currentUser?.fullName);
    const activeTutorProfile =
      tutors.find((t) => myTutorProfile && String(t.id) === String(myTutorProfile.id)) ||
      (myTutorProfile ? mapPublicTutor(myTutorProfile, []) : null);
    const monthDays = getMonthDays(calYear, calMonth);
    const activeDateShifts = myTutorShifts[tutorShiftEditDate] || [];
    const assignedBookings = getAssignedBookingsForTutor(bookings, currentUser, activeTutorProfile);

    return (
      <div className="space-y-6">
        {myTutorProfileChecked && !myTutorProfile && (
          <section className="bg-amber-50 rounded-3xl p-5 border border-amber-200 text-sm text-amber-900 space-y-1">
            <p className="font-extrabold">講師登録が確認できません</p>
            <p>講師情報の作成に失敗しています。一度ログアウトして再度ログインしてください。それでも直らない場合は、公式LINEから運営へお問い合わせください。</p>
          </section>
        )}
        {myTutorProfile && myTutorProfile.status !== 'approved' && (
          <section className="bg-amber-50 rounded-3xl p-5 border border-amber-200 text-sm text-amber-900 space-y-1">
            <p className="font-extrabold">現在、承認待ちです</p>
            <p>運営が承認すると講師一覧に公開され、この画面でシフトを登録できるようになります。承認までお待ちください。</p>
          </section>
        )}
        {myTutorProfile && myTutorProfile.status === 'approved' && (
          <section className="bg-[#D4E9E2] rounded-3xl p-5 border border-[#00704A]/30 text-sm text-[#1E3932]">
            <p className="font-extrabold">承認済み・公開中です。下の画面でシフトを登録すると、受講生の予約画面に表示されます。</p>
          </section>
        )}
        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#D4E9E2] pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#1E3932]">
                1. カレンダー＆時刻プルダウンから指導可能シフトを登録
              </h2>
              <p className="text-xs text-[#1E3932]/70 mt-0.5">
                平日夕方・土日に限らず、いつの日付・時間帯でも開始時刻と終了時刻を選んで登録できます
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#D4E9E2] text-[#1E3932] text-xs font-extrabold self-start sm:self-center">
              シフト登録日数：{Object.keys(myTutorShifts).length}日
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-[#D4E9E2] p-3.5 bg-[#F8FAFC]">
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={() => {
                    if (calMonth === 0) {
                      setCalYear((y) => y - 1);
                      setCalMonth(11);
                    } else {
                      setCalMonth((m) => m - 1);
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border text-xs font-bold"
                >
                  ◀ 前月
                </button>
                <span className="text-sm font-black text-[#1E3932]">
                  {calYear}年 {calMonth + 1}月
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (calMonth === 11) {
                      setCalYear((y) => y + 1);
                      setCalMonth(0);
                    } else {
                      setCalMonth((m) => m + 1);
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border text-xs font-bold"
                >
                  翌月 ▶
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold mb-1">
                {WEEKDAYS_JP.map((w, idx) => (
                  <div
                    key={w}
                    className={
                      idx === 0 ? 'text-rose-600' : idx === 6 ? 'text-sky-600' : 'text-[#1E3932]/70'
                    }
                  >
                    {w}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {monthDays.map((day, i) => {
                  if (!day) return <div key={`empty_t_${i}`} className="h-9" />;
                  const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(
                    day
                  ).padStart(2, '0')}`;
                  const isPicked = tutorShiftEditDate === dateStr;
                  const slotCount = (myTutorShifts[dateStr] || []).length;
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => setTutorShiftEditDate(dateStr)}
                      className={`h-9 rounded-xl text-xs font-extrabold transition relative ${
                        isPicked
                          ? 'bg-[#1E3932] text-white shadow-sm'
                          : slotCount > 0
                          ? 'bg-[#D4E9E2] text-[#1E3932]'
                          : 'bg-white text-[#1E3932] hover:bg-[#D4E9E2]/40'
                      }`}
                    >
                      {day}
                      {slotCount > 0 && (
                        <span
                          className={`block text-[9px] leading-none ${
                            isPicked ? 'text-[#CBA258]' : 'text-[#00704A]'
                          }`}
                        >
                          {slotCount}枠
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#D4E9E2] space-y-2.5">
                <div className="text-xs font-extrabold text-[#1E3932]">
                  {formatDateJapanese(tutorShiftEditDate)} に指導可能な時間帯を追加
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-[#1E3932]/80 mb-1">
                      開始時刻
                    </label>
                    <select
                      value={tutorShiftStartTime}
                      onChange={(e) => {
                        const nextStart = e.target.value;
                        setTutorShiftStartTime(nextStart);
                        if (timeStrToMinutes(tutorShiftEndTime) <= timeStrToMinutes(nextStart)) {
                          setTutorShiftEndTime(minutesToTimeStr(timeStrToMinutes(nextStart) + 120));
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm font-extrabold bg-white text-[#1E3932]"
                    >
                      {TIME_OPTIONS.slice(0, -1).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#1E3932]/80 mb-1">
                      終了時刻
                    </label>
                    <select
                      value={tutorShiftEndTime}
                      onChange={(e) => setTutorShiftEndTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm font-extrabold bg-white text-[#1E3932]"
                    >
                      {TIME_OPTIONS.filter(
                        (opt) => opt.minutes > timeStrToMinutes(tutorShiftStartTime)
                      ).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAddTutorShiftRange}
                  className="w-full py-2.5 rounded-xl bg-[#00704A] hover:bg-[#1E3932] text-white text-xs font-extrabold transition"
                >
                  ＋ {formatDateJapanese(tutorShiftEditDate)} {tutorShiftStartTime}〜
                  {tutorShiftEndTime} をシフト追加
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-extrabold text-[#1E3932]">
                  {formatDateJapanese(tutorShiftEditDate)} の登録済みシフト（{activeDateShifts.length}件）
                </div>
                {activeDateShifts.length === 0 ? (
                  <p className="text-xs text-[#1E3932]/65 p-3 rounded-xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1]">
                    この日のシフトはまだ登録されていません。上のプルダウンから開始・終了時刻を選んで追加してください。
                  </p>
                ) : (
                  activeDateShifts.map((slot) => (
                    <div
                      key={slot.id}
                      className="px-3.5 py-2.5 rounded-xl bg-[#00704A] text-white text-xs font-bold flex items-center justify-between"
                    >
                      <span>
                        ✓ {slot.start} 〜 {slot.end}（予約受付中）
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTutorShiftRange(tutorShiftEditDate, slot.id)}
                        className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[11px] font-extrabold"
                      >
                        削除
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#D4E9E2] pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#1E3932]">
                2. 指導可能学年・授業科目・活動エリアの設定
              </h2>
              <p className="text-xs text-[#1E3932]/70 mt-0.5">
                チェックを入れた学年・科目・エリアの受講生リクエストにマッチング表示されます
              </p>
            </div>
            <div className="bg-[#D4E9E2] px-3 py-1.5 rounded-2xl text-[11px] font-extrabold text-[#1E3932]">
              現在の適用時給：小学生 ¥{resolveTutorHourlyRate(activeTutorProfile, 'elementary')} ／
              中学生 ¥{resolveTutorHourlyRate(activeTutorProfile, 'junior_high')} ／ 高校生 ¥
              {resolveTutorHourlyRate(activeTutorProfile, 'high_school')}
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#1E3932] mb-2">
              指導可能な学年区分（複数選択可）
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {GRADE_BANDS.map((band) => {
                const active = myTutorGrades.includes(band.id);
                return (
                  <button
                    key={band.id}
                    type="button"
                    onClick={() => toggleMyGrade(band.id)}
                    className={`p-3 rounded-2xl border text-left transition ${
                      active
                        ? 'bg-[#00704A] text-white border-[#00704A]'
                        : 'bg-[#F7F9F8] text-[#1E3932] border-[#CBD5E1]'
                    }`}
                  >
                    <div className="text-xs font-extrabold">
                      {active ? '✓ ' : ''}
                      {band.label}
                    </div>
                    <div className="text-[11px] opacity-85 mt-0.5">
                      設定時給 ¥{resolveTutorHourlyRate(activeTutorProfile, band.id).toLocaleString()}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-extrabold text-[#1E3932]">
                指導可能な授業科目（複数選択可・全{SUBJECT_OPTIONS.length}科目）
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMyTutorSubjects([...SUBJECT_OPTIONS])}
                  className="text-[11px] font-bold text-[#00704A] underline"
                >
                  すべて選択
                </button>
                <button
                  type="button"
                  onClick={() => setMyTutorSubjects([])}
                  className="text-[11px] font-bold text-[#1E3932]/70 underline"
                >
                  解除
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_OPTIONS.map((subj) => {
                const active = myTutorSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleMySubject(subj)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                      active
                        ? 'bg-[#1E3932] text-white border-[#1E3932]'
                        : 'bg-white text-[#1E3932] border-[#CBD5E1]'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-extrabold text-[#1E3932]">
                主な活動エリア（複数選択可・熊本県内 {myTutorAreas.length}/{KUMAMOTO_PREFECTURE_AREAS.length}エリア選択中）
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMyTutorAreas(KUMAMOTO_PREFECTURE_AREAS.map((a) => a.id))}
                  className="text-[11px] font-bold text-[#00704A] underline"
                >
                  すべて選択
                </button>
                <button
                  type="button"
                  onClick={() => setMyTutorAreas([])}
                  className="text-[11px] font-bold text-[#1E3932]/70 underline"
                >
                  解除
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {KUMAMOTO_PREFECTURE_AREAS.map((area) => {
                const active = myTutorAreas.includes(area.id);
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => toggleMyArea(area.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                      active
                        ? 'bg-[#00704A] text-white border-[#00704A]'
                        : 'bg-white text-[#1E3932] border-[#CBD5E1]'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {area.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">自己PR・指導スタイル</label>
            <input
              type="text"
              value={myTutorBio}
              onChange={(e) => setMyTutorBio(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl border border-[#CBD5E1] text-sm"
            />
          </div>

          <button
            type="button"
            onClick={async () => {
              if (!myTutorProfile) { showToast('講師登録が確認できません'); return; }
              const { data: saved, error } = await supabase.rpc('update_my_tutor_conditions', {
                p_grades: myTutorGrades, p_subjects: myTutorSubjects,
                p_areas: myTutorAreas, p_bio: myTutorBio,
              });
              if (error || saved !== true) { showToast('設定の保存に失敗しました。再ログインしてからお試しください'); return; }
              await fetchTutorsFromSupabase();
              showToast('指導可能学年・授業科目・活動エリアの設定を保存しました（シフトは追加・削除の時点で保存されます）');
            }}
            className="px-5 py-2.5 rounded-full bg-[#00704A] text-white font-extrabold text-xs hover:bg-[#1E3932] transition"
          >
            シフト・指導条件・科目・エリア設定を保存する
          </button>
        </section>

        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-black text-[#1E3932]">
              3. 受信した指導リクエスト・決済＆スケジュール管理
            </h3>
            <span className="px-3 py-1 rounded-full bg-[#D4E9E2] text-[#1E3932] text-xs font-extrabold">
              担当リクエスト：{assignedBookings.length}件
            </span>
          </div>

          {assignedBookings.length === 0 ? (
            <p className="text-xs text-[#1E3932]/70 p-4 rounded-2xl bg-[#F8FAFC] border border-[#D4E9E2]">
              現在、あなた（{currentUser?.fullName || activeTutorProfile?.name || '講師'}）宛ての指導リクエストはありません。
            </p>
          ) : (
            <div className="space-y-3">
              {assignedBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="p-4 rounded-2xl border border-[#D4E9E2] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-sm text-[#1E3932]">
                        {formatDateJapanese(bk.date)} {bk.timeLabel}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1E3932] text-white font-bold">
                        {bk.gradeLabel || '中学生'}・{bk.subject || '英語'}
                      </span>
                      <span className="font-extrabold text-[#00704A]">
                        受取報酬：¥{(Number(bk.tutorPayout) || 3000).toLocaleString()}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#CBD5E1] text-[10px] font-bold">
                        {formatPaymentStatusLabel(bk)}
                      </span>
                    </div>
                    <p className="font-bold text-[#1E3932]">
                      受講生：{bk.studentName} ／ 場所：{bk.placeLabel}
                    </p>
                    {bk.note && <p className="text-[#1E3932]/75">希望メモ：{bk.note}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {bk.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdateBookingStatus(bk.id, 'confirmed')}
                          className="px-3.5 py-2 rounded-full bg-[#00704A] text-white text-xs font-extrabold"
                        >
                          承認する
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateBookingStatus(bk.id, 'cancelled')}
                          className="px-3.5 py-2 rounded-full border border-rose-300 text-rose-700 text-xs font-bold"
                        >
                          {bk.paymentMethod === 'paypay' ? '辞退（PayPay返金）' : '辞退（与信解除）'}
                        </button>
                      </>
                    )}
                    {bk.status === 'confirmed' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdateBookingStatus(bk.id, 'completed')}
                          className="px-4 py-2 rounded-full bg-[#1E3932] text-white text-xs font-extrabold"
                        >
                          {bk.paymentMethod === 'paypay'
                            ? '指導完了を報告（PayPay報酬確定）'
                            : '指導完了を報告（カード本決済）'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateBookingStatus(bk.id, 'cancelled')}
                          className="px-3.5 py-2 rounded-full border border-rose-300 text-rose-700 text-xs font-bold"
                        >
                          キャンセル
                        </button>
                      </>
                    )}
                    {bk.status === 'completed' && (
                      <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                        完了・決済＆報酬確定済み
                      </span>
                    )}
                    {bk.status === 'cancelled' && (
                      <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                        {bk.paymentMethod === 'paypay'
                          ? 'キャンセル・PayPay返金済'
                          : 'キャンセル・与信解除済'}
                      </span>
                    )}
                    <BookingChat booking={bk} currentUser={currentUser} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  };

  const renderCafeDashboard = () => {
    const cafeBookings = excludeSampleBookings(bookings).filter(
      (b) =>
        b.placeType === 'partner_cafe' &&
        b.status !== 'cancelled' &&
        b.cafeId &&
        String(b.cafeId) === String(managedCafeId)
    );
    const redeemedCount = cafeBookings.filter((b) => b.couponRedeemed).length;
    const projectedDrinkSales = cafeBookings.length * avgSpendPerPair;
    const confirmedDrinkSales = redeemedCount * avgSpendPerPair;
    const currentManagedCafe =
      partnerCafes.find((c) => c.id === managedCafeId) || partnerCafes[0];

    return (
      <div className="space-y-6">
        <section className="bg-[#1E3932] text-white rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold text-[#D4E9E2]">
                提携カフェ専用送客＆店舗売上ダッシュボード
              </span>
              <h2 className="text-lg font-black">送客組数・来店確認・飲食売上効果</h2>
              {currentManagedCafe && (
                <p className="text-xs text-[#D4E9E2] mt-1">
                  振り分けエリア：
                  {
                    KUMAMOTO_PREFECTURE_AREAS.find((a) => a.id === currentManagedCafe.areaId)
                      ?.name
                  }
                  {currentManagedCafe.address ? ` ／ ${currentManagedCafe.address}` : ''}
                </p>
              )}
            </div>
            <select
              value={managedCafeId}
              onChange={(e) => setManagedCafeId(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#00704A] text-white text-xs font-bold border border-white/20"
            >
              {partnerCafes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white/10 rounded-2xl p-3.5">
              <div className="text-[11px] text-[#D4E9E2]">学習利用予約数</div>
              <div className="text-2xl font-black mt-1">{cafeBookings.length}組</div>
              <div className="text-[11px] text-[#D4E9E2] mt-0.5">
                来店人数：{cafeBookings.length * 2}名
              </div>
            </div>
            <div className="bg-white/10 rounded-2xl p-3.5">
              <div className="text-[11px] text-[#D4E9E2]">1時間あたり学習席上限</div>
              <div className="text-2xl font-black mt-1">{cafeSeatCapacity}席</div>
              <div className="text-[11px] text-[#D4E9E2] mt-0.5">空き枠コントロール可</div>
            </div>
            <div className="bg-white/10 rounded-2xl p-3.5">
              <div className="text-[11px] text-[#D4E9E2]">予約ベース売上予測</div>
              <div className="text-2xl font-black text-[#CBA258] mt-1">
                ¥{projectedDrinkSales.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#D4E9E2] mt-0.5">
                ({cafeBookings.length}組 × 2名来店予定)
              </div>
            </div>
            <div className="bg-white/10 rounded-2xl p-3.5">
              <div className="text-[11px] text-[#D4E9E2]">来店確認・確定売上</div>
              <div className="text-2xl font-black mt-1">
                ¥{confirmedDrinkSales.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#D4E9E2] mt-0.5">
                (来店確認 {redeemedCount}組完了)
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-5">
          <h3 className="text-base font-black text-[#1E3932]">
            学習席受け入れ枠の設定 ＆ 空き日時の即時配信
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#CBD5E1] space-y-2">
              <label className="block text-xs font-extrabold">学習利用の受け入れ席数上限</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCafeSeatCapacity((s) => Math.max(0, s - 2))}
                  className="w-9 h-9 rounded-full border bg-white font-black"
                >
                  −
                </button>
                <span className="text-lg font-black px-3">{cafeSeatCapacity} 席</span>
                <button
                  type="button"
                  onClick={() => setCafeSeatCapacity((s) => s + 2)}
                  className="w-9 h-9 rounded-full bg-[#00704A] text-white font-black"
                >
                  ＋
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#CBD5E1] space-y-2">
              <label className="block text-xs font-extrabold">1組あたり想定飲食単価（円）</label>
              <input
                type="number"
                step={100}
                value={avgSpendPerPair}
                onChange={(e) => setAvgSpendPerPair(Number(e.target.value) || 0)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1] text-sm font-bold bg-white"
              />
            </div>
          </div>


          <form
            onSubmit={handleBroadcastFlashOffer}
            className="p-4 rounded-2xl bg-[#1E3932] text-white space-y-3"
          >
            <div className="text-xs font-extrabold text-[#CBA258]">
              空いている日時・タイムセール即時配信（開始・終了時刻プルダウン）
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[10px] text-[#D4E9E2] mb-1">空き日付</label>
                <input
                  type="date"
                  value={flashOfferDate}
                  onChange={(e) => setFlashOfferDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#142722] text-white text-xs font-bold border border-white/15"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#D4E9E2] mb-1">開始〜終了時刻</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={flashStartTime}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      setFlashStartTime(nextStart);
                      if (timeStrToMinutes(flashEndTime) <= timeStrToMinutes(nextStart)) {
                        setFlashEndTime(minutesToTimeStr(timeStrToMinutes(nextStart) + 120));
                      }
                    }}
                    className="w-full px-2 py-2 rounded-xl bg-[#142722] text-white text-xs font-bold border border-white/15"
                  >
                    {TIME_OPTIONS.slice(0, -1).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.value}
                      </option>
                    ))}
                  </select>
                  <select
                    value={flashEndTime}
                    onChange={(e) => setFlashEndTime(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl bg-[#142722] text-white text-xs font-bold border border-white/15"
                  >
                    {TIME_OPTIONS.filter(
                      (opt) => opt.minutes > timeStrToMinutes(flashStartTime)
                    ).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.value}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-[#D4E9E2] mb-1">空き席数</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={flashVacantSeats}
                  onChange={(e) => setFlashVacantSeats(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#142722] text-white text-xs font-bold border border-white/15"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#CBA258] text-[#1E3932] font-black text-xs hover:opacity-95 transition"
            >
              受講生アプリへ空き日時・空き席速報を配信する
            </button>
          </form>
        </section>

        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-3">
          <h3 className="text-base font-black text-[#1E3932]">来客予定・来店確認</h3>
          <div className="space-y-2.5">
            {cafeBookings.map((bk) => (
              <div
                key={bk.id}
                className="p-3.5 rounded-2xl border border-[#D4E9E2] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="text-xs">
                  <div className="font-black text-[#1E3932]">
                    {formatDateJapanese(bk.date)} {bk.timeLabel}（2名来店：受講生 {bk.studentName} ＋
                    講師 {bk.tutorName}）
                  </div>
                  <p className="text-[#1E3932]/75 mt-0.5">
                    1人1ドリンク制（講師・生徒それぞれ注文） ／ 売上見込 ¥
                    {avgSpendPerPair.toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleRedeemCoupon(bk.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-extrabold ${
                    bk.couponRedeemed
                      ? 'bg-[#1E3932] text-white'
                      : 'bg-[#00704A] text-white'
                  }`}
                >
                  {bk.couponRedeemed ? '✓ 来店確認済み' : '来店確認する'}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  };

  const renderEmbeddedAdminSection = () => {
    const activeProfitRows =
      profitGranularity === 'daily' ? profitSummary.dailyRows : profitSummary.monthlyRows;

    return (
      <section className="mt-10 pt-6 border-t border-[#D4E9E2]">
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#1E3932]/60">
            カフェスタ（Cafe De Study）システムメニュー
          </span>
          <button
            type="button"
            onClick={() => {
              setShowAdminPanel((prev) => {
                const next = !prev;
                if (!next) {
                  setAdminUnlocked(false);
                  setAdminPinInput('');
                  setAdminPinError('');
                }
                return next;
              });
            }}
            className="px-4 py-1.5 rounded-full border border-[#1E3932]/30 bg-white hover:bg-[#D4E9E2]/50 text-xs font-extrabold text-[#1E3932]"
          >
            {showAdminPanel ? '▲ 管理者メニューを閉じる' : '⚙ 管理者メニューを開く'}
          </button>
        </div>

        {showAdminPanel && !adminUnlocked && (
          <form
            onSubmit={handleVerifyAdminPin}
            className="mt-4 bg-white rounded-3xl p-5 border-2 border-[#1E3932] shadow-md max-w-md ml-auto space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#1E3932]">
                🔒 管理者PINコードを入力
              </span>
              <span className="text-[11px] text-[#1E3932]/60">運営専用ロック</span>
            </div>
            {adminPinError && (
              <p className="text-xs font-bold text-rose-600">{adminPinError}</p>
            )}
            <div className="flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                value={adminPinInput}
                onChange={(e) => setAdminPinInput(e.target.value)}
                placeholder="PINコードを入力"
                className="flex-1 px-3.5 py-2 rounded-2xl border border-[#CBD5E1] text-sm font-bold tracking-widest"
                required
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-[#1E3932] text-white text-xs font-extrabold"
              >
                解除
              </button>
            </div>
          </form>
        )}

        {showAdminPanel && adminUnlocked && (
          <div className="mt-4 bg-white rounded-3xl p-5 sm:p-6 border-2 border-[#1E3932] shadow-md space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#D4E9E2] pb-3">
              <div>
                <span className="text-[11px] font-extrabold text-[#00704A]">ADMIN CONSOLE</span>
                <h3 className="text-lg font-black text-[#1E3932]">
                  運営管理者パネル（日別・月別利益集計 ＆ 講師登録・時給設定）
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setProfitGranularity('daily')}
                  className={`px-3 py-1.5 rounded-full text-xs font-extrabold ${
                    profitGranularity === 'daily'
                      ? 'bg-[#1E3932] text-white'
                      : 'bg-[#F7F9F8] text-[#1E3932] border'
                  }`}
                >
                  日別利益
                </button>
                <button
                  type="button"
                  onClick={() => setProfitGranularity('monthly')}
                  className={`px-3 py-1.5 rounded-full text-xs font-extrabold ${
                    profitGranularity === 'monthly'
                      ? 'bg-[#1E3932] text-white'
                      : 'bg-[#F7F9F8] text-[#1E3932] border'
                  }`}
                >
                  月別利益
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-extrabold text-[#1E3932]">
                講師支払い後の利益（{profitGranularity === 'daily' ? '日別' : '月別'}）
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border">
                  <div className="text-[11px] text-[#1E3932]/70">受講料合計</div>
                  <div className="text-lg font-black text-[#1E3932] mt-0.5">
                    ¥{profitSummary.totals.sales.toLocaleString()}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border">
                  <div className="text-[11px] text-[#1E3932]/70">講師報酬支払</div>
                  <div className="text-lg font-black text-rose-700 mt-0.5">
                    −¥{profitSummary.totals.tutorCost.toLocaleString()}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border">
                  <div className="text-[11px] text-[#1E3932]/70">提携先支払（¥0/件）</div>
                  <div className="text-lg font-black text-[#1E3932]/70 mt-0.5">
                    −¥{profitSummary.totals.partnerCost.toLocaleString()}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#D4E9E2] border border-[#00704A]">
                  <div className="text-[11px] font-bold text-[#1E3932]">支払い後 差引利益</div>
                  <div className="text-lg font-black text-[#00704A] mt-0.5">
                    ¥{profitSummary.totals.profit.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#D4E9E2]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F9F8] text-[#1E3932] font-extrabold border-b border-[#D4E9E2]">
                    <tr>
                      <th className="py-2.5 px-3">
                        {profitGranularity === 'daily' ? '日付（日別）' : '年月（月別）'}
                      </th>
                      <th className="py-2.5 px-3">件数</th>
                      <th className="py-2.5 px-3">受講料</th>
                      <th className="py-2.5 px-3">講師支払</th>
                      <th className="py-2.5 px-3">提携先支払</th>
                      <th className="py-2.5 px-3">支払後利益</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4E9E2]">
                    {activeProfitRows.map((row) => (
                      <tr key={row.period}>
                        <td className="py-2.5 px-3 font-bold">{row.period}</td>
                        <td className="py-2.5 px-3">{row.count}件</td>
                        <td className="py-2.5 px-3">¥{row.sales.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-rose-700">
                          −¥{row.tutorCost.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-[#1E3932]/70">
                          −¥{row.partnerCost.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-black text-[#00704A]">
                          ¥{row.profit.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <form
              onSubmit={handleAdminAddTutor}
              className="p-4 rounded-2xl border border-[#00704A]/40 bg-[#D4E9E2]/30 space-y-3"
            >
              <h4 className="text-xs font-extrabold text-[#1E3932]">
                新規講師の登録（管理者から追加・即座にマッチング反映）
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold mb-1">講師氏名 *</label>
                  <input
                    type="text"
                    value={newTutorName}
                    onChange={(e) => setNewTutorName(e.target.value)}
                    placeholder="例：山田 花子"
                    className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">所属・肩書き</label>
                  <input
                    type="text"
                    value={newTutorUniversity}
                    onChange={(e) => setNewTutorUniversity(e.target.value)}
                    placeholder="例：熊本大学 教育学部 2年"
                    className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-white px-2.5 py-1.5 rounded-xl border border-[#CBD5E1] flex items-center justify-between">
                  <span className="text-[11px] font-bold">小時給¥</span>
                  <input
                    type="number"
                    step={100}
                    min={0}
                    value={newTutorRateElem}
                    onChange={(e) => setNewTutorRateElem(Number(e.target.value) || 0)}
                    className="w-16 text-right text-xs font-black"
                  />
                </div>
                <div className="bg-white px-2.5 py-1.5 rounded-xl border border-[#CBD5E1] flex items-center justify-between">
                  <span className="text-[11px] font-bold">中時給¥</span>
                  <input
                    type="number"
                    step={100}
                    min={0}
                    value={newTutorRateJr}
                    onChange={(e) => setNewTutorRateJr(Number(e.target.value) || 0)}
                    className="w-16 text-right text-xs font-black"
                  />
                </div>
                <div className="bg-white px-2.5 py-1.5 rounded-xl border border-[#CBD5E1] flex items-center justify-between">
                  <span className="text-[11px] font-bold">高時給¥</span>
                  <input
                    type="number"
                    step={100}
                    min={0}
                    value={newTutorRateHigh}
                    onChange={(e) => setNewTutorRateHigh(Number(e.target.value) || 0)}
                    className="w-16 text-right text-xs font-black"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newTutorVerified}
                    onChange={(e) => setNewTutorVerified(e.target.checked)}
                    className="w-4 h-4 accent-[#00704A]"
                  />
                  <span>学生証・本人確認済みとして登録</span>
                </label>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-full bg-[#00704A] text-white text-xs font-extrabold hover:bg-[#1E3932] transition"
                >
                  ＋ 講師を追加する
                </button>
              </div>
            </form>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-[#1E3932]">
                  登録済み講師の学年別時給（小学生・中学生・高校生）個別設定・本人確認
                </h4>
                <button
                  type="button"
                  onClick={() => showToast('時給設定を反映しました')}
                  className="px-3 py-1 rounded-full bg-[#00704A] text-white text-[11px] font-extrabold"
                >
                  変更を確定通知
                </button>
              </div>
              <div className="space-y-3">
                {tutors.map((tutor) => (
                  <div
                    key={tutor.id}
                    className="p-4 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <span className="font-black text-sm text-[#1E3932]">{tutor.name}</span>
                        <span className="text-xs text-[#1E3932]/75 ml-2">
                          （{tutor.university}）
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleTutorVerified(tutor.id)}
                        className={`self-start px-3 py-1 rounded-full text-xs font-extrabold ${
                          tutor.verified
                            ? 'bg-[#D4E9E2] text-[#1E3932]'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {tutor.verified ? '✓ 学生証確認済（解除）' : '未確認（確認済みにする）'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {GRADE_BANDS.map((band) => {
                        const currentVal = resolveTutorHourlyRate(tutor, band.id);
                        return (
                          <div
                            key={band.id}
                            className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-[#CBD5E1]"
                          >
                            <span className="text-xs font-bold">{band.label}時給：¥</span>
                            <input
                              type="number"
                              step={100}
                              min={0}
                              value={currentVal}
                              onChange={(e) =>
                                handleAdminUpdateTutorRate(tutor.id, band.rateKey, e.target.value)
                              }
                              className="w-24 text-right font-black text-sm text-[#1E3932] focus:outline-none"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    );
  };

  const activeDashboardRole = normalizeRoleKey(currentUser?.role);

  return (
    <div className="min-h-screen bg-[#F7F9F8] text-[#1E3932] pb-16">
      {isSupabaseConfigured && <RecoveryPasswordModal supabase={supabase} />}
      {renderHeader()}

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1E3932] text-white px-4 py-3 rounded-2xl shadow-lg text-xs sm:text-sm font-bold border border-[#00704A]">
          {toastMessage}
        </div>
      )}

      {!currentUser ? (
        renderAuthScreen()
      ) : (
        <main className="max-w-5xl mx-auto px-4 py-6">
          {activeDashboardRole === 'student' && renderStudentDashboard()}
          {activeDashboardRole === 'tutor' && renderTutorDashboard()}
          {activeDashboardRole === 'cafe' && renderCafeDashboard()}

          {renderEmbeddedAdminSection()}
        </main>
      )}
    </div>
  );
}
