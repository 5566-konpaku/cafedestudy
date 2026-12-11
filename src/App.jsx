// src/App.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import * as termsModule from './terms';
import {
  ROLE_OPTIONS,
  REGISTER_AREA_OPTIONS,
  DEFAULT_TERMS,
  AREAS,
  TIME_SLOTS,
  INITIAL_PARTNER_CAFES,
  INITIAL_COUPONS,
  GENERAL_STORE_PRESETS,
  INITIAL_TUTORS,
  INITIAL_BOOKINGS,
} from './demoData';

const WEEKDAYS_JP = ['日', '月', '火', '水', '木', '金', '土'];
const PARTNER_PAYOUT_PER_BOOKING = 0;
const ADMIN_PIN_CODE = '2026';

const KUMAMOTO_PREFECTURE_AREAS = [
  ...AREAS,
  { id: 'kumamoto_kita', name: '熊本市北区（植木・龍田・清水）' },
  { id: 'kumamoto_minami', name: '熊本市南区（富合・城南・川尻）' },
  { id: 'uki_ushiro', name: '宇城・宇土・松橋エリア' },
  { id: 'kikuchi_koshi', name: '菊池・合志・大津エリア' },
  { id: 'yatsushiro_amaksa', name: '八代・天草・県南エリア' },
];

const GRADE_BANDS = [
  { id: 'elementary', label: '小学生', shortLabel: '小学生', rateKey: 'hourlyRateElementary', defaultRate: 2000 },
  { id: 'junior_high', label: '中学生', shortLabel: '中学生', rateKey: 'hourlyRateJuniorHigh', defaultRate: 2200 },
  { id: 'high_school', label: '高校生', shortLabel: '高校生', rateKey: 'hourlyRateHighSchool', defaultRate: 2500 },
];

const SUBJECT_OPTIONS = [
  '算数・数学',
  '英語',
  '国語',
  '理科',
  '社会',
  'プログラミング・情報',
  '中学受験対策',
  '高校受験対策',
  '大学受験・共通テスト',
  '英検・資格対策',
];

const SERVICE_DURATION_HOURS = 2;
const STUDENT_FEE_BY_GRADE = {
  elementary: 5200,
  junior_high: 5600,
  high_school: 6200,
};

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

function getTermsListByRole(role) {
  if (Array.isArray(termsModule.TERMS_BY_ROLE?.[role])) {
    return termsModule.TERMS_BY_ROLE[role];
  }
  if (Array.isArray(termsModule.default?.[role])) {
    return termsModule.default[role];
  }
  if (Array.isArray(DEFAULT_TERMS?.[role])) {
    return DEFAULT_TERMS[role];
  }
  return [
    {
      title: '第1条（サービス目的とマナー）',
      body: '本サービスは熊本県内の学習支援マッチングを目的とします。提携カフェや公共施設を利用する際は、必ず店舗ルールおよびワンオーダー等の利用条件を遵守してください。',
    },
    {
      title: '第2条（予約・キャンセル・安全管理）',
      body: '予約確定後の無断キャンセルや直接取引の勧誘は禁止します。未成年者の受講・指導にあたっては保護者および双方の安全配慮義務を徹底してください。',
    },
    {
      title: '第3条（個人情報および報酬・決済）',
      body: '登録情報はマッチングおよび連絡・決済処理にのみ利用し、法令に基づく場合を除き第三者へ提供しません。',
    },
  ];
}

function resolveTutorHourlyRate(tutor, gradeBandId) {
  if (!tutor) return 2200;
  const band = GRADE_BANDS.find((g) => g.id === gradeBandId) || GRADE_BANDS[1];
  const explicitRate = Number(tutor[band.rateKey]);
  if (!Number.isNaN(explicitRate) && explicitRate > 0) return explicitRate;
  const baseRate = Number(tutor.hourlyRate) || band.defaultRate;
  if (gradeBandId === 'elementary') return Math.max(1500, baseRate - 200);
  if (gradeBandId === 'high_school') return baseRate + 300;
  return baseRate;
}

export default function App() {
  // 認証・画面モード
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [registerStep, setRegisterStep] = useState('terms'); // 'terms' | 'form'
  const [selectedRole, setSelectedRole] = useState('student');
  const [agreedTerms, setAgreedTerms] = useState(false);

  // 登録フォーム項目
  const [fullName, setFullName] = useState('');
  const [furigana, setFurigana] = useState('');
  const [areaId, setAreaId] = useState(KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  // ログイン済みユーザー（demo含む）
  const [currentUser, setCurrentUser] = useState(null);

  // マスター・業務データ
  const [partnerCafes, setPartnerCafes] = useState(INITIAL_PARTNER_CAFES);
  const [coupons, setCoupons] = useState(INITIAL_COUPONS);
  const [tutors, setTutors] = useState(() =>
    INITIAL_TUTORS.map((t, idx) => ({
      ...t,
      hourlyRateElementary: t.hourlyRateElementary || (idx === 0 ? 2300 : idx === 1 ? 1800 : 2000),
      hourlyRateJuniorHigh: t.hourlyRateJuniorHigh || (idx === 0 ? 2500 : idx === 1 ? 2000 : 2200),
      hourlyRateHighSchool: t.hourlyRateHighSchool || (idx === 0 ? 2800 : idx === 1 ? 2300 : 2500),
      teachableGrades: t.teachableGrades || ['elementary', 'junior_high', 'high_school'],
      teachableSubjects: t.teachableSubjects || ['算数・数学', '英語', '理科'],
    }))
  );
  const [bookings, setBookings] = useState(() =>
    INITIAL_BOOKINGS.map((b, idx) => ({
      ...b,
      gradeBand: b.gradeBand || (idx % 2 === 0 ? 'high_school' : 'junior_high'),
      subject: b.subject || (idx % 2 === 0 ? '算数・数学' : '英語'),
      studentFee: b.studentFee || (idx % 2 === 0 ? 6200 : 5600),
      tutorPayout: b.tutorPayout || (idx % 2 === 0 ? 5000 : 4400),
      partnerPayout: 0,
    }))
  );

  // 受講生向け予約フォーム状態
  const [searchAreaId, setSearchAreaId] = useState(KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami');
  const [selectedGradeBand, setSelectedGradeBand] = useState('junior_high');
  const [selectedSubject, setSelectedSubject] = useState(SUBJECT_OPTIONS[0]);
  const [placeType, setPlaceType] = useState('partner_cafe'); // 'partner_cafe' | 'home_visit' | 'general_cafe'
  const [selectedPartnerCafeId, setSelectedPartnerCafeId] = useState(INITIAL_PARTNER_CAFES[0]?.id || '');
  const [visitAddress, setVisitAddress] = useState('');
  const [generalPlaceName, setGeneralPlaceName] = useState(GENERAL_STORE_PRESETS[0] || '');
  const [selectedTutorId, setSelectedTutorId] = useState(INITIAL_TUTORS[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [selectedSlotId, setSelectedSlotId] = useState(TIME_SLOTS[0]?.id || 'slot_1');
  const [selectedCouponId, setSelectedCouponId] = useState('');
  const [requestNote, setRequestNote] = useState('');

  // カレンダー月表示
  const initialDateObj = useMemo(() => new Date(), []);
  const [calYear, setCalYear] = useState(initialDateObj.getFullYear());
  const [calMonth, setCalMonth] = useState(initialDateObj.getMonth());

  // 講師自身の設定（ログイン中講師用）
  const [myTutorGrades, setMyTutorGrades] = useState(['elementary', 'junior_high', 'high_school']);
  const [myTutorSubjects, setMyTutorSubjects] = useState(['算数・数学', '英語', '理科']);
  const [myTutorBio, setMyTutorBio] = useState('熊本大学在学中。基礎の定着から定期テスト・受験対策まで丁寧に指導します。');
  const [myTutorAreaId, setMyTutorAreaId] = useState(KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami');

  // 提携カフェ側の管理状態
  const [managedCafeId, setManagedCafeId] = useState(INITIAL_PARTNER_CAFES[0]?.id || '');
  const [cafeSeatCapacity, setCafeSeatCapacity] = useState(8);
  const [avgSpendPerPair, setAvgSpendPerPair] = useState(1200);
  const [flashOfferDate, setFlashOfferDate] = useState(getTodayDateString());
  const [flashOfferSlotId, setFlashOfferSlotId] = useState(TIME_SLOTS[0]?.id || 'slot_1');
  const [flashVacantSeats, setFlashVacantSeats] = useState(4);
  const [flashCouponId, setFlashCouponId] = useState('');
  const [flashBroadcasts, setFlashBroadcasts] = useState([
    {
      id: 'flash_init_1',
      cafeName: INITIAL_PARTNER_CAFES[0]?.name || 'カフェ黒髪（子飼商店街すぐ）',
      date: getTodayDateString(),
      slotLabel: TIME_SLOTS[0]?.label || '17:00〜19:00',
      seats: 4,
      couponTitle: 'ドリンク1杯100円OFF',
    },
  ]);

  // 管理者パネル・PINロック状態
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState('');
  const [profitGranularity, setProfitGranularity] = useState('daily'); // 'daily' | 'monthly'

  // トースト通知
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  // Supabaseセッション監視
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    let isMounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return;
      const user = data?.session?.user;
      if (user) {
        const meta = user.user_metadata || {};
        setCurrentUser({
          id: user.id,
          email: user.email,
          role: meta.role || 'student',
          fullName: meta.full_name || user.email?.split('@')[0] || 'ゲストユーザー',
          furigana: meta.furigana || '',
          areaId: meta.area_id || KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami',
        });
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      if (user) {
        const meta = user.user_metadata || {};
        setCurrentUser({
          id: user.id,
          email: user.email,
          role: meta.role || 'student',
          fullName: meta.full_name || user.email?.split('@')[0] || 'ゲストユーザー',
          furigana: meta.furigana || '',
          areaId: meta.area_id || KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami',
        });
      }
    });

    return () => {
      isMounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // エリアに紐づく提携カフェ一覧
  const filteredPartnerCafes = useMemo(() => {
    const matched = partnerCafes.filter((c) => c.areaId === searchAreaId);
    return matched.length > 0 ? matched : partnerCafes;
  }, [partnerCafes, searchAreaId]);

  useEffect(() => {
    if (filteredPartnerCafes.length > 0 && !filteredPartnerCafes.some((c) => c.id === selectedPartnerCafeId)) {
      setSelectedPartnerCafeId(filteredPartnerCafes[0].id);
    }
  }, [filteredPartnerCafes, selectedPartnerCafeId]);

  // 選択された学年・科目に対応できる講師を優先表示
  const eligibleTutors = useMemo(() => {
    return tutors.filter((t) => {
      const gradeOk = !t.teachableGrades || t.teachableGrades.includes(selectedGradeBand);
      const subjectOk = !t.teachableSubjects || t.teachableSubjects.includes(selectedSubject);
      return gradeOk && subjectOk;
    });
  }, [tutors, selectedGradeBand, selectedSubject]);

  useEffect(() => {
    const pool = eligibleTutors.length > 0 ? eligibleTutors : tutors;
    if (pool.length > 0 && !pool.some((t) => t.id === selectedTutorId)) {
      setSelectedTutorId(pool[0].id);
    }
  }, [eligibleTutors, tutors, selectedTutorId]);

  // 料金計算（受講生支払・講師報酬・提携先支払・運営粗利）
  const currentQuote = useMemo(() => {
    const tutor = tutors.find((t) => t.id === selectedTutorId) || tutors[0];
    const hourlyRate = resolveTutorHourlyRate(tutor, selectedGradeBand);
    const tutorPayout = hourlyRate * SERVICE_DURATION_HOURS;
    const baseStudentFee = STUDENT_FEE_BY_GRADE[selectedGradeBand] || 5600;
    const studentFee = Math.max(baseStudentFee, tutorPayout + 600);
    const partnerPayout = placeType === 'partner_cafe' ? PARTNER_PAYOUT_PER_BOOKING : 0;
    const platformProfit = studentFee - tutorPayout - partnerPayout;
    return {
      hourlyRate,
      tutorPayout,
      studentFee,
      partnerPayout,
      platformProfit,
    };
  }, [tutors, selectedTutorId, selectedGradeBand, placeType]);

  // 日別・月別利益集計（管理者メニュー用）
  const profitSummary = useMemo(() => {
    const validBookings = bookings.filter((b) => b.status !== 'cancelled');
    const dailyMap = {};
    const monthlyMap = {};

    validBookings.forEach((b) => {
      const sFee = Number(b.studentFee) || 5600;
      const tPay = Number(b.tutorPayout) || 4400;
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
        const sFee = Number(b.studentFee) || 5600;
        const tPay = Number(b.tutorPayout) || 4400;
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

  // 管理者PIN照合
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

  // ログイン処理
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        const meta = data.user?.user_metadata || {};
        setCurrentUser({
          id: data.user.id,
          email: data.user.email,
          role: meta.role || 'student',
          fullName: meta.full_name || '登録ユーザー',
          furigana: meta.furigana || '',
          areaId: meta.area_id || KUMAMOTO_PREFECTURE_AREAS[0]?.id || 'chuo_kurokami',
        });
        showToast('ログインしました');
      } else {
        setCurrentUser({
          id: `demo_${Date.now()}`,
          email: email.trim() || 'demo@cafedestudy.jp',
          role: selectedRole,
          fullName: fullName.trim() || '熊本太郎',
          furigana: furigana.trim() || 'くまもとたろう',
          areaId,
        });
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

  // 新規登録処理
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!agreedTerms) {
      setAuthError('利用規約への同意が必要です。');
      return;
    }
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              role: selectedRole,
              full_name: fullName.trim(),
              furigana: furigana.trim(),
              area_id: areaId,
            },
          },
        });
        if (error) throw error;

        if (data?.session?.user) {
          setCurrentUser({
            id: data.session.user.id,
            email: data.session.user.email,
            role: selectedRole,
            fullName: fullName.trim(),
            furigana: furigana.trim(),
            areaId,
          });
          showToast('新規登録・ログインが完了しました');
        } else {
          setAuthNotice('仮登録が完了しました。送信されたメール内のURLをクリックして本登録を完了してください。');
        }
      } else {
        setCurrentUser({
          id: `demo_${Date.now()}`,
          email: email.trim(),
          role: selectedRole,
          fullName: fullName.trim(),
          furigana: furigana.trim(),
          areaId,
        });
        showToast('デモモードで新規登録が完了しました');
      }
    } catch (err) {
      setAuthError(err?.message || '新規登録に失敗しました。');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    setShowAdminPanel(false);
    setAdminUnlocked(false);
    setAdminPinInput('');
    setAdminPinError('');
    showToast('ログアウトしました');
  };

  // 受講生からの予約送信
  const handleCreateBooking = (e) => {
    e.preventDefault();
    const tutor = tutors.find((t) => t.id === selectedTutorId) || tutors[0];
    const slot = TIME_SLOTS.find((s) => s.id === selectedSlotId) || TIME_SLOTS[0];
    const gradeObj = GRADE_BANDS.find((g) => g.id === selectedGradeBand) || GRADE_BANDS[1];

    let placeLabel = '';
    let cafeId = null;
    if (placeType === 'partner_cafe') {
      const cafe = partnerCafes.find((c) => c.id === selectedPartnerCafeId) || partnerCafes[0];
      placeLabel = `★提携カフェ：${cafe?.name || '提携店舗'}`;
      cafeId = cafe?.id || null;
    } else if (placeType === 'home_visit') {
      if (!visitAddress.trim()) {
        showToast('自宅訪問先の住所・目印を入力してください');
        return;
      }
      placeLabel = `🏠 自宅訪問：${visitAddress.trim()}`;
    } else {
      placeLabel = `一般カフェ・他：${generalPlaceName.trim() || '指定店舗'}`;
    }

    const coupon = coupons.find((c) => c.id === selectedCouponId);

    const newBooking = {
      id: `bk_${Date.now()}`,
      studentName: currentUser?.fullName || '受講生',
      tutorId: tutor?.id,
      tutorName: tutor?.name || '担当講師',
      gradeBand: selectedGradeBand,
      gradeLabel: gradeObj.label,
      subject: selectedSubject,
      date: selectedDate,
      slotId: slot?.id,
      timeLabel: slot?.label || '17:00〜19:00',
      placeType,
      cafeId,
      placeLabel,
      couponTitle: coupon ? `${coupon.title}（${coupon.valueText}）` : '',
      couponRedeemed: false,
      note: requestNote.trim(),
      status: 'pending',
      studentFee: currentQuote.studentFee,
      tutorPayout: currentQuote.tutorPayout,
      partnerPayout: currentQuote.partnerPayout,
    };

    setBookings((prev) => [newBooking, ...prev]);
    setRequestNote('');
    showToast('指導リクエストを送信しました！講師の承認をお待ちください');
  };

  // 講師による承認・完了ステータス更新
  const handleUpdateBookingStatus = (bookingId, nextStatus) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: nextStatus } : b))
    );
    const labelMap = {
      confirmed: '予約を承認しました（仮決済オーソリ確保）',
      completed: '指導完了を記録しました（実決済・報酬確定）',
      cancelled: '予約をキャンセルしました',
    };
    showToast(labelMap[nextStatus] || 'ステータスを更新しました');
  };

  // 講師自身の指導可能学年・科目トグル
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

  // 提携カフェによる空き席・タイムセール即時配信
  const handleBroadcastFlashOffer = (e) => {
    e.preventDefault();
    const cafe = partnerCafes.find((c) => c.id === managedCafeId) || partnerCafes[0];
    const slot = TIME_SLOTS.find((s) => s.id === flashOfferSlotId) || TIME_SLOTS[0];
    const coupon = coupons.find((c) => c.id === flashCouponId);

    const newBroadcast = {
      id: `flash_${Date.now()}`,
      cafeName: cafe?.name || '提携カフェ',
      date: flashOfferDate,
      slotLabel: slot?.label || '17:00〜19:00',
      seats: Number(flashVacantSeats) || 2,
      couponTitle: coupon ? `${coupon.title}（${coupon.valueText}）` : '',
    };
    setFlashBroadcasts((prev) => [newBroadcast, ...prev]);
    showToast('受講生画面に空き席速報を配信しました！');
  };

  // 提携カフェ店頭クーポン消込
  const handleToggleRedeemCoupon = (bookingId) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, couponRedeemed: !b.couponRedeemed } : b))
    );
    showToast('来店・クーポン消込ステータスを更新しました');
  };

  // 管理者による講師別学年時給の更新
  const handleAdminUpdateTutorRate = (tutorId, rateKey, value) => {
    const num = Math.max(0, Number(value) || 0);
    setTutors((prev) =>
      prev.map((t) => (t.id === tutorId ? { ...t, [rateKey]: num } : t))
    );
  };

  const handleToggleTutorVerified = (tutorId) => {
    setTutors((prev) =>
      prev.map((t) => (t.id === tutorId ? { ...t, verified: !t.verified } : t))
    );
    showToast('講師の学生証・本人確認ステータスを更新しました');
  };

  // 共通ヘッダー
  const renderHeader = () => (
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
              熊本県内の授業科目・場所別マッチング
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
                <span>
                  {ROLE_OPTIONS.find((r) => r.id === currentUser.role)?.badge || '会員'}
                </span>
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

  // 未ログイン：ログイン・新規登録画面
  const renderAuthScreen = () => {
    const termsList = getTermsListByRole(selectedRole);
    const activeRoleObj = ROLE_OPTIONS.find((r) => r.id === selectedRole) || ROLE_OPTIONS[0];

    return (
      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-white rounded-3xl shadow-sm border border-[#D4E9E2] p-6 sm:p-8">
          <div className="mb-6">
            <span className="inline-block px-3 py-1 rounded-full bg-[#D4E9E2] text-[#1E3932] text-xs font-extrabold mb-2">
              入会金0円・エリア＆場所指定マッチング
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
                    {ROLE_OPTIONS.map((role) => (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => setSelectedRole(role.id)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold border ${
                          selectedRole === role.id
                            ? 'bg-[#00704A] text-white border-[#00704A]'
                            : 'bg-[#F8FAFC] text-[#1E3932] border-[#CBD5E1]'
                        }`}
                      >
                        {role.badge}
                      </button>
                    ))}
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
                      {ROLE_OPTIONS.map((role) => (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => {
                            setSelectedRole(role.id);
                            setAgreedTerms(false);
                          }}
                          className={`p-3 rounded-2xl border text-left transition ${
                            selectedRole === role.id
                              ? 'bg-[#1E3932] text-white border-[#1E3932]'
                              : 'bg-[#F7F9F8] text-[#1E3932] border-[#D4E9E2] hover:border-[#00704A]'
                          }`}
                        >
                          <div className="text-xs font-extrabold">{role.title}</div>
                          <div
                            className={`text-[11px] mt-0.5 ${
                              selectedRole === role.id ? 'text-[#D4E9E2]' : 'text-[#1E3932]/70'
                            }`}
                          >
                            {role.subtitle}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-[#1E3932]">
                        2. {activeRoleObj.title} 利用規約（必ずスクロールしてご確認ください）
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
                      上記の「{activeRoleObj.title} 利用規約」の内容を確認し、同意します。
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
                      登録区分：{activeRoleObj.title}（規約同意済み）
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
                        {selectedRole === 'cafe' ? '店舗名・法人名 *' : '氏名（フルネーム） *'}
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={selectedRole === 'cafe' ? '例：カフェ黒髪' : '例：熊本太郎'}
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
                        placeholder="例：くまもとたろう"
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">活動・希望エリア（熊本県内） *</label>
                    <select
                      value={areaId}
                      onChange={(e) => setAreaId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm bg-white"
                    >
                      {(REGISTER_AREA_OPTIONS?.length ? REGISTER_AREA_OPTIONS : KUMAMOTO_PREFECTURE_AREAS).map(
                        (area) => (
                          <option key={area.id} value={area.id}>
                            {area.name}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">メールアドレス（本登録URL送信先） *</label>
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

  // 受講生・保護者画面
  const renderStudentDashboard = () => {
    const monthDays = getMonthDays(calYear, calMonth);
    const displayTutors = eligibleTutors.length > 0 ? eligibleTutors : tutors;

    return (
      <div className="space-y-6">
        {/* 提携カフェからの空き席・タイムセール即時速報バナー */}
        {flashBroadcasts.length > 0 && (
          <section className="bg-[#1E3932] text-white rounded-3xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932]">
                提携カフェ空き席・タイムセール速報
              </span>
              <span className="text-[11px] text-[#D4E9E2]">即時予約OK</span>
            </div>
            <div className="space-y-2">
              {flashBroadcasts.slice(0, 2).map((item) => (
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
                      <p className="text-[#D4E9E2] mt-0.5">限定特典：{item.couponTitle}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaceType('partner_cafe');
                      setSelectedDate(item.date);
                      showToast(`${item.cafeName} の日時を予約フォームに反映しました`);
                    }}
                    className="self-start sm:self-center px-3 py-1.5 rounded-full bg-white text-[#1E3932] font-extrabold text-xs shrink-0"
                  >
                    この枠で予約する
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 1. エリア・学年・授業科目・指導場所の指定 */}
        <form onSubmit={handleCreateBooking} className="space-y-6">
          <section className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D4E9E2] shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-[#D4E9E2] pb-3">
              <h2 className="text-base sm:text-lg font-black text-[#1E3932]">
                1. 熊本県内のエリア・学年・授業科目・指導場所を指定
              </h2>
              <span className="text-xs font-bold text-[#00704A]">1回120分指導</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold text-[#1E3932] mb-1.5">
                  希望エリア（熊本県内）
                </label>
                <select
                  value={searchAreaId}
                  onChange={(e) => setSearchAreaId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm bg-white font-bold"
                >
                  {KUMAMOTO_PREFECTURE_AREAS.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-
