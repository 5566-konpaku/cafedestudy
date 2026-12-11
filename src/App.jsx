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
const PARTNER_PAYOUT_PER_BOOKING = 500;

const KUMAMOTO_PREFECTURE_AREAS = [
  ...AREAS,
  { id: 'kumamoto_kita', name: '熊本市北区（植木・龍田・清水）' },
  { id: 'kumamoto_minami', name: '熊本市南区（富合・城南・川尻）' },
  { id: 'uki_ushiro', name: '宇城・宇土・松橋エリア' },
  { id: 'kikuchi_koshi', 'name': '菊池・合志・大津エリア' },
  { id: 'yatsushiro_amaksa', name: '八代・天草・県南エリア' },
];

const GRADE_LEVELS = [
  { id: 'elementary', label: '小学生', defaultWage: 1800 },
  { id: 'junior_high', label: '中学生', defaultWage: 2000 },
  { id: 'high_school', label: '高校生', defaultWage: 2300 },
];

const SUBJECTS_BY_GRADE = {
  elementary: ['算数', '国語', '理科', '社会', '英語'],
  junior_high: ['数学', '英語', '国語', '理科', '社会'],
  high_school: ['数学I・A', '数学II・B', '数学III・C', '英語', '現代文・古文', '物理・化学・生物', '日本史・世界史・政経'],
};

const STATUS_META = {
  pending: { label: '承認待ち', badgeClass: 'bg-[#CBA258]/30 text-[#8A6421]' },
  approved: { label: '予約確定', badgeClass: 'bg-[#D4E9E2] text-[#006241]' },
  on_the_way: { label: '講師移動中（出発済）', badgeClass: 'bg-sky-100 text-sky-800' },
  in_progress: { label: '到着・指導中', badgeClass: 'bg-emerald-100 text-emerald-800' },
  completed: { label: '指導完了', badgeClass: 'bg-[#1E3932] text-white' },
  declined: { label: '辞退・キャンセル', badgeClass: 'bg-rose-100 text-rose-700' },
};

function formatDateInputValue(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateShortJp(dateStr) {
  if (!dateStr) return '12/10(木)';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return `${parts[1]}/${parts[2]}(${WEEKDAYS_JP[d.getDay()]})`;
}

function extractIsoDateFromBooking(booking, fallbackDateStr) {
  if (booking?.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(booking.isoDate)) {
    return booking.isoDate;
  }
  const match = String(booking?.dateLabel || '').match(/(\d{1,2})\/(\d{1,2})/);
  if (match) {
    const year = new Date().getFullYear();
    const mm = String(Number(match[1])).padStart(2, '0');
    const dd = String(Number(match[2])).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  }
  return fallbackDateStr;
}

function inferSlotIdFromDate(dateStr) {
  if (!dateStr) return 'weekday_evening';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 'weekday_evening';
  const day = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
  if (day === 0) return 'sun_afternoon';
  if (day === 6) return 'sat_morning';
  return 'weekday_evening';
}

function getTutorWageForGrade(tutor, gradeLevel = 'junior_high') {
  if (!tutor) return 2000;
  const base = tutor.hourlyRate || 2000;
  if (gradeLevel === 'elementary') return tutor.wageElementary ?? Math.max(1500, base - 200);
  if (gradeLevel === 'high_school') return tutor.wageHighSchool ?? base + 300;
  return tutor.wageJuniorHigh ?? base;
}

function enrichInitialTutor(t) {
  const base = t.hourlyRate || 2200;
  return {
    ...t,
    wageElementary: t.wageElementary ?? Math.max(1500, base - 200),
    wageJuniorHigh: t.wageJuniorHigh ?? base,
    wageHighSchool: t.wageHighSchool ?? base + 300,
    teachableGrades: t.teachableGrades ?? ['elementary', 'junior_high', 'high_school'],
    teachableSubjects: t.teachableSubjects ?? {
      elementary: ['算数', '国語', '英語'],
      junior_high: ['数学', '英語', '理科', '社会', '国語'],
      high_school: ['数学I・A', '数学II・B', '英語'],
    },
  };
}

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
    return { title: fallback.title, sections: [{ heading: '利用規約', body: entry }] };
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
          : { heading: s?.heading || s?.title || '', body: s?.body || s?.content || s?.text || '' }
      ),
    };
  }
  if (entry.body || entry.content || entry.text) {
    return {
      title: entry.title || fallback.title,
      sections: [{ heading: entry.heading || '利用規約', body: entry.body || entry.content || entry.text }],
    };
  }
  return fallback;
}

export default function App() {
  const defaultDateStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return formatDateInputValue(d);
  }, []);

  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [authStep, setAuthStep] = useState('role_terms');
  const [selectedRole, setSelectedRole] = useState('student');
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [fullName, setFullName] = useState('');
  const [furigana, setFurigana] = useState('');
  const [regArea, setRegArea] = useState(
    REGISTER_AREA_OPTIONS?.[0] || KUMAMOTO_PREFECTURE_AREAS[0].name
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [profitGranularity, setProfitGranularity] = useState('daily');

  const [tutors, setTutors] = useState(() => INITIAL_TUTORS.map(enrichInitialTutor));
  const [partnerCafes] = useState(INITIAL_PARTNER_CAFES);
  const [coupons, setCoupons] = useState(INITIAL_COUPONS);
  const [bookings, setBookings] = useState(() =>
    INITIAL_BOOKINGS.map((b) => ({
      ...b,
      gradeLevel: b.gradeLevel || 'junior_high',
      tutorWageSnapshot: b.tutorWageSnapshot || 2200,
    }))
  );

  const [flashOffer, setFlashOffer] = useState({
    active: true,
    cafeId: 'pc_kurokami',
    cafeName: '黒髪ロースタリーカフェ（熊本大前店）',
    areaId: 'chuo_kurokami',
    dateStr: defaultDateStr,
    slotId: 'weekday_evening',
    seatsLeft: 4,
    headline: '【本日17時〜空き席速報】学習専用テーブル4席空きあり！ドリンク1杯無料クーポン即適用OK',
    couponId: 'cp_1',
    postedAt: '10分前',
  });

  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3800);
  };

  // 受講生用ステート
  const [studentSubTab, setStudentSubTab] = useState('search');
  const [studentDateStr, setStudentDateStr] = useState(defaultDateStr);
  const [studentSlotId, setStudentSlotId] = useState(() => inferSlotIdFromDate(defaultDateStr));
  const [selectedAreaId, setSelectedAreaId] = useState(KUMAMOTO_PREFECTURE_AREAS[0].id);
  const [selectedGradeLevel, setSelectedGradeLevel] = useState('junior_high');
  const [selectedSubjectName, setSelectedSubjectName] = useState('数学');
  const [selectedCourseHours, setSelectedCourseHours] = useState(2);
  const [venueMode, setVenueMode] = useState('partner');
  const [homeAddressNote, setHomeAddressNote] = useState('');
  const [selectedPartnerCafeId, setSelectedPartnerCafeId] = useState('pc_kurokami');
  const [selectedCouponId, setSelectedCouponId] = useState('cp_1');
  const [selectedChainId, setSelectedChainId] = useState('starbucks');
  const [customStoreName, setCustomStoreName] = useState(
    GENERAL_STORE_PRESETS[0].defaultSamples['chuo_kurokami'] || '熊本市内のカフェ・学習スペース'
  );
  const [studentGradeDetail, setStudentGradeDetail] = useState('中学2年');
  const [requestNote, setRequestNote] = useState('');
  const [confirmModalTutor, setConfirmModalTutor] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [activeChatBookingId, setActiveChatBookingId] = useState('b1');
  const [chatInput, setChatInput] = useState('');

  // 講師用ステート
  const [tutorOnlineNow, setTutorOnlineNow] = useState(true);
  const [tutorCalendarDateStr, setTutorCalendarDateStr] = useState(defaultDateStr);
  const [tutorDailySlotsMap, setTutorDailySlotsMap] = useState(() => ({
    [defaultDateStr]: ['weekday_evening', 'sat_morning', 'sat_afternoon'],
  }));
  const [tutorTransport, setTutorTransport] = useState('自転車・原付');
  const [tutorAreas, setTutorAreas] = useState(['chuo_kurokami', 'chuo_shimotori']);

  // 提携店舗用ステート
  const [cafeAccepting, setCafeAccepting] = useState(true);
  const [cafeSeats, setCafeSeats] = useState(6);
  const [cafeAvgSpend, setCafeAvgSpend] = useState(1200);
  const [newCouponTitle, setNewCouponTitle] = useState('');
  const [newCouponType, setNewCouponType] = useState('ドリンク無料');
  const [newCouponValue, setNewCouponValue] = useState('¥500相当 無料');
  const [newCouponCondition, setNewCouponCondition] = useState('全時間帯OK・2時間以上の予約');
  const [newCouponLimit, setNewCouponLimit] = useState(20);
  const [flashDateStr, setFlashDateStr] = useState(defaultDateStr);
  const [flashSlotId, setFlashSlotId] = useState('weekday_evening');
  const [flashSeats, setFlashSeats] = useState(4);
  const [flashCouponId, setFlashCouponId] = useState('cp_1');

  const quickDates = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const iso = formatDateInputValue(d);
      return {
        iso,
        short: `${d.getMonth() + 1}/${d.getDate()}(${WEEKDAYS_JP[d.getDay()]})`,
      };
    });
  }, []);

  const currentStudentSlot = useMemo(
    () => TIME_SLOTS.find((s) => s.id === studentSlotId) || TIME_SLOTS[0],
    [studentSlotId]
  );

  const studentDateTimeLabel = useMemo(
    () => `${formatDateShortJp(studentDateStr)} ${currentStudentSlot.label}`,
    [studentDateStr, currentStudentSlot]
  );

  const activeTutorSlotsForSelectedDate = useMemo(() => {
    if (Object.prototype.hasOwnProperty.call(tutorDailySlotsMap, tutorCalendarDateStr)) {
      return tutorDailySlotsMap[tutorCalendarDateStr];
    }
    return [inferSlotIdFromDate(tutorCalendarDateStr)];
  }, [tutorDailySlotsMap, tutorCalendarDateStr]);

  // 日別・月別利益集計（スナップショット時給優先）
  const profitSummary = useMemo(() => {
    const validBookings = bookings.filter((b) => b.status !== 'declined');
    const dailyMap = new Map();
    const monthlyMap = new Map();

    validBookings.forEach((b) => {
      const tutor = tutors.find((t) => t.id === b.tutorId) || tutors[0];
      const hours = b.hours || 2;
      const rate =
        b.tutorWageSnapshot || getTutorWageForGrade(tutor, b.gradeLevel || 'junior_high');
      const tutorPay = rate * hours;
      const partnerPay = b.isPartnerCafe ? PARTNER_PAYOUT_PER_BOOKING : 0;
      const grossSales = b.paidAmount || tutorPay + 1200;
      const netProfit = grossSales - tutorPay - partnerPay;

      const isoDate = extractIsoDateFromBooking(b, defaultDateStr);
      const monthKey = isoDate.slice(0, 7);

      const prevDay = dailyMap.get(isoDate) || {
        period: isoDate,
        count: 0,
        grossSales: 0,
        tutorPay: 0,
        partnerPay: 0,
        netProfit: 0,
      };
      dailyMap.set(isoDate, {
        period: isoDate,
        count: prevDay.count + 1,
        grossSales: prevDay.grossSales + grossSales,
        tutorPay: prevDay.tutorPay + tutorPay,
        partnerPay: prevDay.partnerPay + partnerPay,
        netProfit: prevDay.netProfit + netProfit,
      });

      const prevMonth = monthlyMap.get(monthKey) || {
        period: monthKey,
        count: 0,
        grossSales: 0,
        tutorPay: 0,
        partnerPay: 0,
        netProfit: 0,
      };
      monthlyMap.set(monthKey, {
        period: monthKey,
        count: prevMonth.count + 1,
        grossSales: prevMonth.grossSales + grossSales,
        tutorPay: prevMonth.tutorPay + tutorPay,
        partnerPay: prevMonth.partnerPay + partnerPay,
        netProfit: prevMonth.netProfit + netProfit,
      });
    });

    const dailyRows = Array.from(dailyMap.values()).sort((a, b) =>
      b.period.localeCompare(a.period)
    );
    const monthlyRows = Array.from(monthlyMap.values()).sort((a, b) =>
      b.period.localeCompare(a.period)
    );

    const totals = dailyRows.reduce(
      (acc, r) => ({
        grossSales: acc.grossSales + r.grossSales,
        tutorPay: acc.tutorPay + r.tutorPay,
        partnerPay: acc.partnerPay + r.partnerPay,
        netProfit: acc.netProfit + r.netProfit,
      }),
      { grossSales: 0, tutorPay: 0, partnerPay: 0, netProfit: 0 }
    );

    return { dailyRows, monthlyRows, totals };
  }, [bookings, tutors, defaultDateStr]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      if (currentSession) {
        initializeUserAndData(currentSession.user, false);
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
      const validRoles = ['student', 'tutor', 'cafe'];
      const metaRole = validRoles.includes(meta.role) ? meta.role : null;

      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      const resolvedRole =
        (existingProfile && validRoles.includes(existingProfile.role) ? existingProfile.role : null) ||
        metaRole ||
        (validRoles.includes(selectedRole) ? selectedRole : 'student');

      const profilePayload = {
        id: user.id,
        role: resolvedRole,
        full_name:
          existingProfile?.full_name || meta.full_name || user.email?.split('@')[0] || '利用者',
        furigana: existingProfile?.furigana || meta.furigana || '',
        area: existingProfile?.area || meta.area || KUMAMOTO_PREFECTURE_AREAS[0].name,
        email: user.email || '',
        terms_agreed_at:
          existingProfile?.terms_agreed_at || meta.terms_agreed_at || new Date().toISOString(),
      };

      const { data: savedProfile, error: saveErr } = await supabase
        .from('profiles')
        .upsert(profilePayload)
        .select()
        .single();

      const currentProfile = saveErr
        ? profilePayload
        : { ...profilePayload, ...savedProfile, role: resolvedRole };
      setProfile(currentProfile);

      if (showWelcome) {
        const label = ROLE_OPTIONS.find((r) => r.value === resolvedRole)?.label || '受講生・保護者';
        showToast(`${label}としてログインしました！`);
      }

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
          isoDate: row.booking_date || defaultDateStr,
          dateLabel: `${row.booking_date || ''} ${row.time_slot || ''}`.trim(),
          areaId: row.area_id || 'chuo_kurokami',
          gradeLevel: row.grade_level || 'junior_high',
          isPartnerCafe: Boolean(row.cafe_id || row.partner_store_id),
          partnerCafeId: row.cafe_id || null,
          storeName: row.custom_address || row.subject || '指定場所',
          couponId: null,
          couponTitle: null,
          couponCode: null,
          couponRedeemed: false,
          subject: row.subject || '学習指導',
          note: '決済・予約済み',
          status: row.status === 'confirmed' ? 'approved' : row.status || 'pending',
          sessionState: 'scheduled',
          hours: (row.duration_minutes || 120) / 60,
          tutorWageSnapshot: row.tutor_hourly_wage_snapshot || 2200,
          paidAmount: row.total_price || 5400,
          paymentMethod: 'クレジットカード決済済',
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
    if (!fullName.trim()) return setAuthError('氏名（または店舗名）を入力してください。');
    if (password.length < 6) return setAuthError('パスワードは6文字以上で入力してください。');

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
      } else if (data?.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          role: selectedRole,
          full_name: fullName.trim(),
          furigana: furigana.trim(),
          area: regArea,
          email: email.trim(),
          terms_agreed_at: new Date().toISOString(),
        });

        if (data?.session) {
          setAuthInfo('登録が完了し、ログインしました！');
        } else {
          setAuthStep('check_email');
        }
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
      if (error) setAuthError('メールアドレスまたはパスワードが正しくありません。');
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
    setShowAdminPanel(false);
    setAuthInfo('');
    setAuthError('');
    setAuthStep('login');
  }

  const areaPartnerCafes = useMemo(
    () => partnerCafes.filter((c) => c.areaId === selectedAreaId),
    [partnerCafes, selectedAreaId]
  );

  const currentPartnerCafe = useMemo(
    () =>
      partnerCafes.find((c) => c.id === selectedPartnerCafeId) ||
      areaPartnerCafes[0] ||
      partnerCafes[0],
    [partnerCafes, selectedPartnerCafeId, areaPartnerCafes]
  );

  const availableCouponsForCafe = useMemo(() => {
    if (venueMode !== 'partner' || !currentPartnerCafe) return [];
    return coupons.filter(
      (cp) => cp.cafeId === currentPartnerCafe.id && cp.active && cp.usedCount < cp.limitCount
    );
  }, [coupons, venueMode, currentPartnerCafe]);

  const getResolvedVenueName = () => {
    const areaObj = KUMAMOTO_PREFECTURE_AREAS.find((a) => a.id === selectedAreaId);
    if (venueMode === 'partner' && currentPartnerCafe) {
      return currentPartnerCafe.name;
    }
    if (venueMode === 'home') {
      return homeAddressNote.trim()
        ? `自宅訪問（${homeAddressNote.trim()}）`
        : `自宅訪問（${areaObj?.name || '熊本県内'}）`;
    }
    return customStoreName.trim() || `${areaObj?.name || '熊本県内'}の指定スペース`;
  };

  const handleGradeLevelChange = (nextGradeId) => {
    setSelectedGradeLevel(nextGradeId);
    const subjects = SUBJECTS_BY_GRADE[nextGradeId] || [];
    if (!subjects.includes(selectedSubjectName)) {
      setSelectedSubjectName(subjects[0] || '数学');
    }
    if (nextGradeId === 'elementary') setStudentGradeDetail('小学5年');
    if (nextGradeId === 'junior_high') setStudentGradeDetail('中学2年');
    if (nextGradeId === 'high_school') setStudentGradeDetail('高校2年');
  };

  const handleAreaChange = (newAreaId) => {
    setSelectedAreaId(newAreaId);
    const cafesInNewArea = partnerCafes.filter((c) => c.areaId === newAreaId);
    if (cafesInNewArea.length > 0 && venueMode === 'partner') {
      const firstCafe = cafesInNewArea[0];
      setSelectedPartnerCafeId(firstCafe.id);
      const firstCoupon = coupons.find((cp) => cp.cafeId === firstCafe.id && cp.active);
      setSelectedCouponId(firstCoupon ? firstCoupon.id : '');
    } else if (venueMode === 'general') {
      const chain = GENERAL_STORE_PRESETS.find((c) => c.id === selectedChainId);
      const areaObj = KUMAMOTO_PREFECTURE_AREAS.find((a) => a.id === newAreaId);
      setCustomStoreName(
        chain?.defaultSamples?.[newAreaId] || `${areaObj?.name || '熊本県内'}のカフェ・学習スペース`
      );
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
    const areaObj = KUMAMOTO_PREFECTURE_AREAS.find((a) => a.id === selectedAreaId);
    setCustomStoreName(
      chain?.defaultSamples?.[selectedAreaId] || `${areaObj?.name || '熊本県内'}のカフェ・学習スペース`
    );
  };

  const handleApplyFlashOffer = () => {
    if (!flashOffer) return;
    setSelectedAreaId(flashOffer.areaId);
    if (flashOffer.dateStr) setStudentDateStr(flashOffer.dateStr);
    if (flashOffer.slotId) setStudentSlotId(flashOffer.slotId);
    setVenueMode('partner');
    setSelectedPartnerCafeId(flashOffer.cafeId);
    if (flashOffer.couponId) setSelectedCouponId(flashOffer.couponId);
    setStudentSubTab('search');
    showToast(`「${flashOffer.cafeName}」の空き席＆特典クーポンをセットしました！`);
  };

  // 学年 × 教科 × 空き枠で絞り込み
  const matchedTutors = useMemo(() => {
    const byGradeAndSubject = tutors.filter((tutor) => {
      const grades = tutor.teachableGrades || ['elementary', 'junior_high', 'high_school'];
      const subjects = tutor.teachableSubjects?.[selectedGradeLevel] || [];
      return grades.includes(selectedGradeLevel) && subjects.includes(selectedSubjectName);
    });
    const baseList = byGradeAndSubject.length > 0 ? byGradeAndSubject : tutors;
    const bySlot = baseList.filter((tutor) => tutor.slots.includes(studentSlotId));
    const finalPool = bySlot.length > 0 ? bySlot : baseList;

    return [...finalPool].sort((a, b) => {
      const aScore =
        (a.areas.includes(selectedAreaId) ? 2 : 0) +
        (venueMode === 'partner' && currentPartnerCafe && a.homeCafeId === currentPartnerCafe.id
          ? 1
          : 0);
      const bScore =
        (b.areas.includes(selectedAreaId) ? 2 : 0) +
        (venueMode === 'partner' && currentPartnerCafe && b.homeCafeId === currentPartnerCafe.id
          ? 1
          : 0);
      return bScore - aScore;
    });
  }, [
    tutors,
    selectedGradeLevel,
    selectedSubjectName,
    selectedAreaId,
    studentSlotId,
    venueMode,
    currentPartnerCafe,
  ]);

  const calculateStudentTotalFee = (tutor, gradeLevel, hours) => {
    const tutorWage = getTutorWageForGrade(tutor, gradeLevel);
    const platformMarginPerHour = 600;
    return (tutorWage + platformMarginPerHour) * hours;
  };

  const handleSubmitBookingWithPayment = async () => {
    if (!confirmModalTutor) return;
    setPaymentProcessing(true);
    await new Promise((resolve) => setTimeout(resolve, 600));

    const isPartner = venueMode === 'partner' && currentPartnerCafe;
    const chosenCoupon = isPartner ? coupons.find((c) => c.id === selectedCouponId) : null;
    const storeLabel = getResolvedVenueName();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const hours = selectedCourseHours;
    const tutorWageSnapshot = getTutorWageForGrade(confirmModalTutor, selectedGradeLevel);
    const tutorPayout = tutorWageSnapshot * hours;
    const partnerPayout = isPartner ? PARTNER_PAYOUT_PER_BOOKING : 0;
    const totalFee = calculateStudentTotalFee(confirmModalTutor, selectedGradeLevel, hours);
    const platformProfit = totalFee - tutorPayout - partnerPayout;
    const payLabel = paymentMethod === 'card' ? 'クレジットカード決済済' : 'PayPayオンライン決済済';
    const gradeLabel = GRADE_LEVELS.find((g) => g.id === selectedGradeLevel)?.label || '中学生';

    const newBooking = {
      id: `b_${Date.now()}`,
      studentName: profile?.full_name
        ? `${profile.full_name}（${studentGradeDetail}）`
        : `受講生（${studentGradeDetail}）`,
      tutorId: confirmModalTutor.id,
      isoDate: studentDateStr,
      dateLabel: studentDateTimeLabel,
      areaId: selectedAreaId,
      gradeLevel: selectedGradeLevel,
      isPartnerCafe: Boolean(isPartner),
      partnerCafeId: isPartner ? currentPartnerCafe.id : null,
      storeName: storeLabel,
      couponId: chosenCoupon ? chosenCoupon.id : null,
      couponTitle: chosenCoupon ? chosenCoupon.title : null,
      couponCode: chosenCoupon ? `${chosenCoupon.codePrefix}-${randomNum}` : null,
      couponRedeemed: false,
      subject: `${gradeLabel}・${selectedSubjectName}`,
      note: requestNote.trim() || `${gradeLabel} ${selectedSubjectName}の指導をお願いします！`,
      status: 'pending',
      sessionState: 'scheduled',
      hours,
      tutorWageSnapshot,
      paidAmount: totalFee,
      paymentMethod: payLabel,
      messages: [],
    };

    if (chosenCoupon) {
      setCoupons((prev) =>
        prev.map((cp) => (cp.id === chosenCoupon.id ? { ...cp, usedCount: cp.usedCount + 1 } : cp))
      );
    }

    setBookings((prev) => [newBooking, ...prev]);

    if (session?.user) {
      try {
        await supabase.from('bookings').insert({
          student_id: session.user.id,
          subject: `${gradeLabel}・${selectedSubjectName}`,
          booking_date: studentDateStr,
          time_slot: currentStudentSlot.label,
          area_id: selectedAreaId,
          grade_level: selectedGradeLevel,
          location_type: venueMode,
          custom_address: storeLabel,
          duration_minutes: Math.round(hours * 60),
          total_price: totalFee,
          tutor_hourly_wage_snapshot: tutorWageSnapshot,
          tutor_payout: tutorPayout,
          partner_payout: partnerPayout,
          platform_profit: platformProfit,
          payment_method: paymentMethod,
          status: 'pending',
        });
      } catch (e) {
        console.warn('Supabase booking sync skipped:', e);
      }
    }

    setPaymentProcessing(false);
    setConfirmModalTutor(null);
    setRequestNote('');
    setStudentSubTab('bookings');
    showToast(`¥${totalFee.toLocaleString()} の事前決済と予約リクエストを送信しました！`);
  };

  const handleSendMessage = (bookingId, text, senderRole = 'student') => {
    if (!text.trim()) return;
    const senderName =
      senderRole === 'student'
        ? profile?.full_name || '受講生'
        : `${profile?.full_name || '講師'}（講師）`;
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
                { id: `m_${Date.now()}`, sender: senderRole, senderName, text, time: timeStr },
              ],
            }
          : b
      )
    );
    if (senderRole === 'student') setChatInput('');
  };

  const handleAdvanceBookingStatus = (bookingId, nextStatus) => {
    const statusMessages = {
      on_the_way: {
        toast: '「講師移動中（出発）」に更新しました！',
        chat: '指定場所へ向けて出発しました！到着したら改めてご連絡します。',
        sessionState: 'scheduled',
      },
      in_progress: {
        toast: '「到着・指導中」に更新しました！',
        chat: '到着しました。本日もよろしくお願いします！指導を開始します。',
        sessionState: 'in_progress',
      },
      completed: {
        toast: '「指導完了」に更新しました！お疲れ様でした。',
        chat: '本日の指導が完了しました。お疲れ様でした！',
        sessionState: 'completed',
      },
    };
    const meta = statusMessages[nextStatus];
    if (!meta) return;

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: nextStatus,
              sessionState: meta.sessionState,
              messages: [
                ...b.messages,
                {
                  id: `m_${Date.now()}`,
                  sender: 'tutor',
                  senderName: `${profile?.full_name || '講師'}（講師）`,
                  text: meta.chat,
                  time: 'たった今',
                },
              ],
            }
          : b
      )
    );
    showToast(meta.toast);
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
                        senderName: `${profile?.full_name || '講師'}（講師）`,
                        text: '予約リクエストを承認しました！当日お会いできるのを楽しみにしています。',
                        time: 'たった今',
                      },
                    ]
                  : b.messages,
            }
          : b
      )
    );
    showToast(
      decision === 'approved'
        ? '承認して予約確定しました！本日の収入予想に反映されました。'
        : 'リクエストを辞退しました。',
      decision === 'approved' ? 'success' : 'info'
    );
  };

  const handleToggleTutorSlotForDate = (slotId) => {
    setTutorDailySlotsMap((prev) => {
      const currentList = Object.prototype.hasOwnProperty.call(prev, tutorCalendarDateStr)
        ? prev[tutorCalendarDateStr]
        : [inferSlotIdFromDate(tutorCalendarDateStr)];
      const exists = currentList.includes(slotId);
      const nextList = exists
        ? currentList.filter((id) => id !== slotId)
        : [...currentList, slotId];
      return { ...prev, [tutorCalendarDateStr]: nextList };
    });
    showToast(`${formatDateShortJp(tutorCalendarDateStr)} の稼働時間を更新しました`);
  };

  const handleToggleTutorTeachableSubject = (tutorId, gradeId, subject) => {
    setTutors((prev) =>
      prev.map((t) => {
        if (t.id !== tutorId) return t;
        const currentSubjects = t.teachableSubjects?.[gradeId] || [];
        const exists = currentSubjects.includes(subject);
        const nextSubjects = exists
          ? currentSubjects.filter((s) => s !== subject)
          : [...currentSubjects, subject];
        const nextGrades =
          nextSubjects.length > 0
            ? Array.from(new Set([...(t.teachableGrades || []), gradeId]))
            : (t.teachableGrades || []).filter((g) => g !== gradeId);

        return {
          ...t,
          teachableGrades: nextGrades,
          teachableSubjects: {
            ...(t.teachableSubjects || {}),
            [gradeId]: nextSubjects,
          },
        };
      })
    );
    showToast('指導可能学年・教科メニューを更新しました');
  };

  const handleIssueCoupon = (e) => {
    e.preventDefault();
    if (!newCouponTitle.trim()) return;
    const created = {
      id: `cp_${Date.now()}`,
      cafeId: 'pc_kurokami',
      title: newCouponTitle.trim(),
      benefitType: newCouponType,
      valueText: newCouponValue.trim() || '特別特典',
      condition: newCouponCondition.trim() || '全時間帯OK',
      limitCount: Number(newCouponLimit) || 20,
      usedCount: 0,
      active: true,
      codePrefix: 'CAFE-NEW',
    };
    setCoupons((prev) => [created, ...prev]);
    setNewCouponTitle('');
    showToast(`新クーポン「${created.title}」を発行しました！`);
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
    const targetCoupon = coupons.find((c) => c.id === flashCouponId);
    const targetSlot = TIME_SLOTS.find((s) => s.id === flashSlotId) || TIME_SLOTS[0];
    const shopName = profile?.full_name || '提携カフェ';
    setFlashOffer({
      active: true,
      cafeId: 'pc_kurokami',
      cafeName: shopName,
      areaId: 'chuo_kurokami',
      dateStr: flashDateStr,
      slotId: flashSlotId,
      seatsLeft: flashSeats,
      headline: `【${formatDateShortJp(flashDateStr)} ${targetSlot.short} 空き席速報】${shopName}で学習席${flashSeats}席空きあり！${
        targetCoupon ? `「${targetCoupon.valueText}」特典付き` : ''
      }`,
      couponId: targetCoupon ? targetCoupon.id : '',
      postedAt: 'たった今',
    });
    showToast('受講生画面に空き席速報を配信しました！');
  };

  const handleRedeemAtCafe = (bookingId) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? { ...b, couponRedeemed: true, status: 'in_progress', sessionState: 'in_progress' }
          : b
      )
    );
    showToast('来店確認＆クーポンの消込が完了しました！売上実績に確定反映されました。');
  };

  const toggleTutorVerification = (tutorId) => {
    setTutors((prev) =>
      prev.map((t) => (t.id === tutorId ? { ...t, verified: !t.verified } : t))
    );
    showToast('講師の本人確認ステータスを更新しました');
  };

  const handleUpdateTutorGradeWage = (tutorId, field, nextVal) => {
    const sanitized = Math.max(1000, Math.min(10000, Number(nextVal) || 1500));
    setTutors((prev) =>
      prev.map((t) => {
        if (t.id !== tutorId) return t;
        const updated = { ...t, [field]: sanitized };
        updated.hourlyRate = updated.wageJuniorHigh || sanitized;
        return updated;
      })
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
            onClick={() => setShowAdminPanel((prev) => !prev)}
            className="px-4 py-1.5 rounded-full border border-[#1E3932]/30 bg-white hover:bg-[#D4E9E2]/50 text-xs font-extrabold text-[#1E3932]"
          >
            {showAdminPanel ? '▲ 管理者メニューを閉じる' : '⚙ 管理者メニューを開く'}
          </button>
        </div>

        {showAdminPanel && (
          <div className="mt-4 bg-white rounded-3xl p-5 sm:p-6 border-2 border-[#1E3932] shadow-md space-y-6">
            <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#1E3932] text-[#CBA258] text-[10px] font-extrabold">
                  ADMIN CONSOLE
                </span>
                <h3 className="font-extrabold text-base sm:text-lg text-[#1E3932] mt-1">
                  カフェスタ 運営管理パネル（講師別・学年別時給 ＆ 日別/月別利益）
                </h3>
              </div>
              <span className="text-xs text-[#1E3932]/70">
                ログイン中：{profile?.full_name}（{profile?.role}）
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-extrabold text-sm text-[#1E3932]">
                  講師・提携先支払い後の利益（日別・月別）
                </h4>
                <div className="flex gap-1.5 bg-[#F2F0EB] p-1 rounded-full">
                  <button
                    type="button"
                    onClick={() => setProfitGranularity('daily')}
                    className={`px-3.5 py-1 rounded-full text-xs font-extrabold ${
                      profitGranularity === 'daily'
                        ? 'bg-[#006241] text-white'
                        : 'text-[#1E3932]/75'
                    }`}
                  >
                    日別利益
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfitGranularity('monthly')}
                    className={`px-3.5 py-1 rounded-full text-xs font-extrabold ${
                      profitGranularity === 'monthly'
                        ? 'bg-[#006241] text-white'
                        : 'text-[#1E3932]/75'
                    }`}
                  >
                    月別利益
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-[#F9F9F9] p-3.5 rounded-2xl border border-[#E2DFD7]">
                  <span className="text-[11px] font-bold text-[#1E3932]/65">受講料合計</span>
                  <div className="text-lg font-extrabold text-[#1E3932] mt-0.5">
                    ¥{profitSummary.totals.grossSales.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#F9F9F9] p-3.5 rounded-2xl border border-[#E2DFD7]">
                  <span className="text-[11px] font-bold text-[#1E3932]/65">講師報酬支払</span>
                  <div className="text-lg font-extrabold text-[#1E3932] mt-0.5">
                    −¥{profitSummary.totals.tutorPay.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#F9F9F9] p-3.5 rounded-2xl border border-[#E2DFD7]">
                  <span className="text-[11px] font-bold text-[#1E3932]/65">
                    提携先支払（¥{PARTNER_PAYOUT_PER_BOOKING}/件）
                  </span>
                  <div className="text-lg font-extrabold text-[#1E3932] mt-0.5">
                    −¥{profitSummary.totals.partnerPay.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#D4E9E2]/60 p-3.5 rounded-2xl border border-[#006241]/40">
                  <span className="text-[11px] font-extrabold text-[#006241]">
                    支払い後 差引利益
                  </span>
                  <div className="text-xl font-extrabold text-[#006241] mt-0.5">
                    ¥{profitSummary.totals.netProfit.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#E2DFD7]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F9F9F9] border-b border-[#E2DFD7] text-[#1E3932]/80">
                      <th className="py-2.5 px-3 font-extrabold">
                        {profitGranularity === 'daily' ? '日付（日別）' : '対象月（月別）'}
                      </th>
                      <th className="py-2.5 px-3 font-extrabold">件数</th>
                      <th className="py-2.5 px-3 font-extrabold">受講料</th>
                      <th className="py-2.5 px-3 font-extrabold">講師支払</th>
                      <th className="py-2.5 px-3 font-extrabold">提携先支払</th>
                      <th className="py-2.5 px-3 font-extrabold text-[#006241]">支払後利益</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeProfitRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-4 px-3 text-center text-[#1E3932]/65">
                          集計対象の予約データがありません。
                        </td>
                      </tr>
                    ) : (
                      activeProfitRows.map((row) => (
                        <tr key={row.period} className="border-b border-[#E2DFD7]/70 last:border-b-0">
                          <td className="py-2.5 px-3 font-bold">{row.period}</td>
                          <td className="py-2.5 px-3">{row.count}件</td>
                          <td className="py-2.5 px-3">¥{row.grossSales.toLocaleString()}</td>
                          <td className="py-2.5 px-3">−¥{row.tutorPay.toLocaleString()}</td>
                          <td className="py-2.5 px-3">−¥{row.partnerPay.toLocaleString()}</td>
                          <td className="py-2.5 px-3 font-extrabold text-[#006241]">
                            ¥{row.netProfit.toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-extrabold text-sm text-[#1E3932]">
                講師ごとの学年別時給（小学生・中学生・高校生）個別設定・本人確認
              </h4>
              {tutors.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl bg-[#F9F9F9] border border-[#E2DFD7] space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong className="text-sm">{t.name}</strong>
                      <span className="text-[#1E3932]/75 ml-2">（{t.university}）</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleTutorVerification(t.id)}
                      className={`px-3 py-1 rounded-full font-bold ${
                        t.verified
                          ? 'bg-[#D4E9E2] text-[#006241]'
                          : 'bg-[#CBA258] text-[#1E3932]'
                      }`}
                    >
                      {t.verified ? '✓ 学生証確認済（解除）' : '学生証を承認する'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <label className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-[#E2DFD7] font-bold">
                      <span>小学生時給：¥</span>
                      <input
                        type="number"
                        step={100}
                        min={1000}
                        max={10000}
                        value={t.wageElementary}
                        onChange={(e) =>
                          handleUpdateTutorGradeWage(t.id, 'wageElementary', e.target.value)
                        }
                        onBlur={() => showToast(`${t.name} 講師の小学生時給を更新しました`)}
                        className="w-20 text-right font-extrabold text-[#1E3932] outline-none"
                      />
                    </label>
                    <label className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-[#E2DFD7] font-bold">
                      <span>中学生時給：¥</span>
                      <input
                        type="number"
                        step={100}
                        min={1000}
                        max={10000}
                        value={t.wageJuniorHigh}
                        onChange={(e) =>
                          handleUpdateTutorGradeWage(t.id, 'wageJuniorHigh', e.target.value)
                        }
                        onBlur={() => showToast(`${t.name} 講師の中学生時給を更新しました`)}
                        className="w-20 text-right font-extrabold text-[#1E3932] outline-none"
                      />
                    </label>
                    <label className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-[#E2DFD7] font-bold">
                      <span>高校生時給：¥</span>
                      <input
                        type="number"
                        step={100}
                        min={1000}
                        max={10000}
                        value={t.wageHighSchool}
                        onChange={(e) =>
                          handleUpdateTutorGradeWage(t.id, 'wageHighSchool', e.target.value)
                        }
                        onBlur={() => showToast(`${t.name} 講師の高校生時給を更新しました`)}
                        className="w-20 text-right font-extrabold text-[#1E3932] outline-none"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F2F0EB] text-[#1E3932] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-[#E2DFD7] text-center max-w-sm w-full">
          <p className="text-sm font-bold text-[#1E3932]">カフェスタを読み込み中...</p>
        </div>
      </div>
    );
  }

  if (!session || !profile) {
    const currentTerms = resolveTerms(selectedRole);
    const roleLabel = ROLE_OPTIONS.find((r) => r.value === selectedRole)?.label || '受講生・保護者';

    return (
      <div className="min-h-screen bg-[#F2F0EB] text-[#1E3932] pb-12">
        <div className="bg-[#006241] text-white px-4 py-3.5 shadow-sm">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <div>
              <span className="font-extrabold text-base tracking-wide">
                カフェスタ（Cafe De Study）
              </span>
              <p className="text-[11px] text-[#D4E9E2]">熊本県内の授業科目・場所別マッチング</p>
            </div>
            {authStep !== 'login' ? (
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAuthStep('login');
                }}
                className="px-4 py-1.5 rounded-full bg-white text-[#006241] text-xs font-extrabold"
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
                className="px-4 py-1.5 rounded-full bg-white text-[#006241] text-xs font-extrabold"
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
                入会金0円・エリア＆場所指定マッチング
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
                    1. ご利用区分を選択してください（ログイン後は選択区分の専用画面のみ表示されます）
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
                            : 'bg-[#F9F9F9] border-[#E2DFD7] text-[#1E3932]'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs sm:text-sm font-extrabold text-[#1E3932]">
                      2. {currentTerms.title}をご確認のうえ同意してください
                    </p>
                    <span className="text-[11px] font-bold text-[#006241]">
                      ↓ 枠内をスクロールして全文確認
                    </span>
                  </div>
                  <div
                    style={{ WebkitOverflowScrolling: 'touch' }}
                    className="h-64 overflow-y-scroll overscroll-contain touch-pan-y rounded-2xl border-2 border-[#006241]/40 bg-[#F9F9F9] p-4 space-y-3.5 text-xs sm:text-sm select-text"
                  >
                    {currentTerms.sections.map((sec, idx) => (
                      <div key={idx} className="pb-2.5 border-b border-[#E2DFD7]/70 last:border-b-0">
                        {sec.heading && <strong className="block text-[#1E3932]">{sec.heading}</strong>}
                        <p className="text-[#1E3932]/85 leading-relaxed mt-1">{sec.body}</p>
                      </div>
                    ))}
                    <p className="text-center text-[11px] font-bold text-[#006241] pt-1">
                      ― 以上 ―
                    </p>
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
                  className="w-full py-3 px-5 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-sm shadow-sm"
                >
                  同意して基本情報入力へ進む
                </button>
              </div>
            )}

            {authStep === 'register' && (
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-[#D4E9E2] text-xs sm:text-sm">
                  <span>
                    登録区分：<strong>{roleLabel}</strong>（規約同意済み）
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
                  <label className="block text-xs font-bold mb-1">活動・希望エリア（熊本県内） *</label>
                  <select
                    value={regArea}
                    onChange={(e) => setRegArea(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] bg-white text-sm font-medium"
                    required
                  >
                    {KUMAMOTO_PREFECTURE_AREAS.map((area) => (
                      <option key={area.id} value={area.name}>
                        {area.name}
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
                  className="w-full py-3 px-5 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-sm shadow-sm"
                >
                  {authSubmitting ? '送信中...' : '仮登録して確認メールを送る'}
                </button>
              </form>
            )}

            {authStep === 'check_email' && (
              <div className="p-5 rounded-2xl bg-[#F9F9F9] border border-[#D4E9E2] space-y-3">
                <h2 className="font-extrabold text-base text-[#1E3932]">確認メールを送信しました</h2>
                <p className="text-xs sm:text-sm text-[#1E3932]/85 leading-relaxed">
                  <strong>{email}</strong> 宛に本登録用の確認メールをお送りしました。
                  メール内のリンクをクリックすると本登録が完了し、自動でログインします。
                </p>
                <button
                  type="button"
                  onClick={() => setAuthStep('login')}
                  className="px-4 py-2 rounded-full border border-[#006241] text-[#006241] text-xs font-extrabold"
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
                  className="w-full py-3 px-5 rounded-full bg-[#006241] hover:bg-[#004C32] text-white font-extrabold text-sm shadow-sm"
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

  const userRole = profile.role || 'student';
  const roleBadgeText =
    userRole === 'tutor'
      ? '指導講師専用ページ'
      : userRole === 'cafe'
        ? '公認提携カフェ専用ページ'
        : '受講生・保護者専用ページ';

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
            <span>✓</span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#1E3932] text-white shadow-md border-b border-[#006241]">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#00704A] border-2 border-white/90 flex items-center justify-center text-white font-extrabold shrink-0">
              ☕
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-base sm:text-lg tracking-wide text-white">
                  カフェスタ
                </span>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932] tracking-wider">
                  {roleBadgeText}
                </span>
              </div>
              <p className="text-xs text-[#D4E9E2] mt-0.5">
                {profile.full_name} 様（{profile.area}）
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-1.5 rounded-full border border-[#2D5A4C] bg-[#142722] hover:bg-[#006241] text-xs font-bold text-[#D4E9E2] hover:text-white transition shrink-0"
          >
            ログアウト
          </button>
        </div>
      </header>

      {userRole === 'student' && (
        <main className="max-w-5xl mx-auto px-4 pt-6 space-y-5">
          {flashOffer && flashOffer.active && (
            <div className="bg-gradient-to-r from-[#1E3932] to-[#006241] text-white rounded-3xl p-4 sm:p-5 shadow-md border border-[#CBA258]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932]">
                    提携カフェ速報 • {flashOffer.postedAt}
                  </span>
                  <span className="text-xs text-[#D4E9E2] font-bold">
                    残り {flashOffer.seatsLeft} 席
                  </span>
                </div>
                <p className="font-extrabold text-sm sm:text-base mt-1">{flashOffer.headline}</p>
              </div>
              <button
                onClick={handleApplyFlashOffer}
                className="px-4 py-2.5 rounded-full bg-[#CBA258] text-[#1E3932] font-extrabold text-xs sm:text-sm whitespace-nowrap"
              >
                この特典で申し込む →
              </button>
            </div>
          )}

          <div className="flex gap-2 bg-white p-1.5 rounded-full shadow-sm border border-[#E2DFD7]">
            <button
              onClick={() => setStudentSubTab('search')}
              className={`flex-1 py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold ${
                studentSubTab === 'search' ? 'bg-[#006241] text-white' : 'text-[#1E3932]/70'
              }`}
            >
              条件指定して講師を探す
            </button>
            <button
              onClick={() => setStudentSubTab('bookings')}
              className={`flex-1 py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold ${
                studentSubTab === 'bookings' ? 'bg-[#006241] text-white' : 'text-[#1E3932]/70'
              }`}
            >
              進行ステータス・チャット・予約一覧（{bookings.length}件）
            </button>
          </div>

          {studentSubTab === 'search' && (
            <div className="space-y-6">
              <section className="bg-white rounded-3xl p-5 sm:p-7 shadow-sm border border-[#E2DFD7]">
                <div className="flex items-center gap-2.5 mb-5">
                  <span className="px-3 py-1 rounded-full bg-[#006241] text-white text-xs font-extrabold">
                    STEP 1
                  </span>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#1E3932]">
                    エリア・学年×科目・指導場所・希望日時を指定
                  </h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 space-y-4">
                    <div>
                      <label className="block text-sm font-bold mb-1.5">
                        1. 希望エリア（熊本県内プルダウン）
                      </label>
                      <select
                        value={selectedAreaId}
                        onChange={(e) => handleAreaChange(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] bg-white text-sm font-bold"
                      >
                        {KUMAMOTO_PREFECTURE_AREAS.map((area) => (
                          <option key={area.id} value={area.id}>
                            {area.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="bg-[#F9F9F9] p-4 rounded-2xl border border-[#E2DFD7] space-y-2.5">
                      <label className="block text-sm font-extrabold text-[#1E3932]">
                        2. 学年区分 × 授業科目・時間数を選択
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {GRADE_LEVELS.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => handleGradeLevelChange(g.id)}
                            className={`py-2 px-2 rounded-xl border text-xs font-extrabold ${
                              selectedGradeLevel === g.id
                                ? 'bg-[#006241] text-white border-[#006241]'
                                : 'bg-white text-[#1E3932] border-[#E2DFD7]'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold mb-1">希望科目</label>
                          <select
                            value={selectedSubjectName}
                            onChange={(e) => setSelectedSubjectName(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-[#006241] bg-white text-xs sm:text-sm font-extrabold"
                          >
                            {(SUBJECTS_BY_GRADE[selectedGradeLevel] || []).map((subj) => (
                              <option key={subj} value={subj}>
                                {subj}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold mb-1">コース時間</label>
                          <select
                            value={selectedCourseHours}
                            onChange={(e) => setSelectedCourseHours(Number(e.target.value))}
                            className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs sm:text-sm font-bold"
                          >
                            <option value={1}>60分（1時間）</option>
                            <option value={1.5}>90分（1.5時間）</option>
                            <option value={2}>120分（2時間）</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#F9F9F9] p-4 rounded-2xl border border-[#E2DFD7] space-y-3">
                      <label className="block text-sm font-extrabold text-[#1E3932]">
                        3. カレンダーで日付と時間を選択
                      </label>
                      <input
                        type="date"
                        value={studentDateStr}
                        onChange={(e) => setStudentDateStr(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#006241] bg-white text-sm font-extrabold text-[#1E3932]"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {quickDates.map((qd) => (
                          <button
                            key={qd.iso}
                            type="button"
                            onClick={() => setStudentDateStr(qd.iso)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                              studentDateStr === qd.iso
                                ? 'bg-[#006241] text-white border-[#006241]'
                                : 'bg-white text-[#1E3932] border-[#E2DFD7]'
                            }`}
                          >
                            {qd.short}
                          </button>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-[#E2DFD7]">
                        <label className="block text-xs font-extrabold text-[#1E3932] mb-2">
                          希望時間帯を選択
                        </label>
                        <div className="grid grid-cols-1 gap-1.5">
                          {TIME_SLOTS.map((slot) => {
                            const active = studentSlotId === slot.id;
                            return (
                              <button
                                key={slot.id}
                                type="button"
                                onClick={() => setStudentSlotId(slot.id)}
                                className={`text-left px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center justify-between ${
                                  active
                                    ? 'bg-[#D4E9E2] border-[#006241] text-[#006241]'
                                    : 'bg-white border-[#E2DFD7] text-[#1E3932]/80'
                                }`}
                              >
                                <span>{slot.label}</span>
                                <span>{active ? '✓ 選択中' : ''}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="px-3 py-2 rounded-xl bg-[#D4E9E2]/60 text-xs font-extrabold text-[#1E3932]">
                        選択日時：{studentDateTimeLabel}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <label className="block text-sm font-bold">
                      4. 指導場所タイプを選ぶ（提携カフェ／自宅訪問／一般カフェ・指定場所）
                    </label>

                    <div className="grid grid-cols-3 gap-2 bg-[#F2F0EB] p-1 rounded-2xl">
                      <button
                        type="button"
                        onClick={() => setVenueMode('partner')}
                        className={`py-2 px-2.5 rounded-xl text-xs font-extrabold ${
                          venueMode === 'partner' ? 'bg-[#1E3932] text-white' : 'text-[#1E3932]/75'
                        }`}
                      >
                        ★提携カフェ
                      </button>
                      <button
                        type="button"
                        onClick={() => setVenueMode('home')}
                        className={`py-2 px-2.5 rounded-xl text-xs font-extrabold ${
                          venueMode === 'home' ? 'bg-[#1E3932] text-white' : 'text-[#1E3932]/75'
                        }`}
                      >
                        🏠 自宅訪問
                      </button>
                      <button
                        type="button"
                        onClick={() => setVenueMode('general')}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold ${
                          venueMode === 'general' ? 'bg-[#1E3932] text-white' : 'text-[#1E3932]/75'
                        }`}
                      >
                        一般カフェ・他
                      </button>
                    </div>

                    {venueMode === 'partner' && (
                      <div className="space-y-3">
                        {areaPartnerCafes.length === 0 ? (
                          <div className="p-4 rounded-2xl bg-[#F9F9F9] border border-dashed border-[#CBD5E1] text-xs">
                            このエリアの公認提携店は準備中です。「自宅訪問」または「一般カフェ・他」から希望の場所を指定できます。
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
                                    className={`p-3.5 rounded-2xl border cursor-pointer ${
                                      isSelected
                                        ? 'bg-[#D4E9E2]/50 border-[#006241]'
                                        : 'bg-white border-[#E2DFD7]'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <span className="px-2 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932] text-[10px] font-extrabold mr-1.5">
                                          ★提携カフェ
                                        </span>
                                        <span className="font-extrabold text-sm">{cafe.name}</span>
                                        <p className="text-[11px] text-[#1E3932]/70 mt-1">
                                          {cafe.address}
                                        </p>
                                      </div>
                                      <span className="px-2.5 py-0.5 rounded-full bg-[#006241] text-white text-[10px] font-bold shrink-0">
                                        {cafe.accepting ? `受入OK（残${cafe.availableSeats}席）` : '混雑中'}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="bg-[#F9F9F9] rounded-2xl p-3.5 border border-[#E2DFD7]">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-extrabold">
                                  店舗発行クーポンを選択（予約に自動添付）
                                </span>
                                <span className="text-[11px] text-[#006241] font-bold">
                                  {availableCouponsForCafe.length}件利用可能
                                </span>
                              </div>
                              <div className="space-y-2">
                                {availableCouponsForCafe.map((cp) => {
                                  const isChosen = selectedCouponId === cp.id;
                                  return (
                                    <div
                                      key={cp.id}
                                      onClick={() => setSelectedCouponId(cp.id)}
                                      className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-2 ${
                                        isChosen
                                          ? 'bg-white border-[#CBA258]'
                                          : 'bg-white/80 border-[#E2DFD7]'
                                      }`}
                                    >
                                      <div>
                                        <span className="px-2 py-0.5 rounded-md bg-[#1E3932] text-[#CBA258] text-[10px] font-extrabold mr-1.5">
                                          {cp.valueText}
                                        </span>
                                        <span className="text-[10px] text-[#1E3932]/65">
                                          {cp.condition}
                                        </span>
                                        <p className="font-bold text-xs mt-1">{cp.title}</p>
                                      </div>
                                      <span className="font-extrabold text-[#006241]">
                                        {isChosen ? '✓' : '○'}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {venueMode === 'home' && (
                      <div className="space-y-3 bg-[#F9F9F9] p-4 rounded-2xl border border-[#E2DFD7]">
                        <p className="text-xs font-bold text-[#1E3932]">
                          自宅訪問を選択中です。最寄り駅や目印・住所メモを入力してください（詳細は承認後チャットでも調整可能）。
                        </p>
                        <input
                          type="text"
                          value={homeAddressNote}
                          onChange={(e) => setHomeAddressNote(e.target.value)}
                          placeholder="例：熊本市中央区黒髪・熊大近くの一軒家（駐車場あり）"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
                        />
                      </div>
                    )}

                    {venueMode === 'general' && (
                      <div className="space-y-3 bg-[#F9F9F9] p-4 rounded-2xl border border-[#E2DFD7]">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {GENERAL_STORE_PRESETS.map((chain) => (
                            <button
                              key={chain.id}
                              type="button"
                              onClick={() => handleChainChange(chain.id)}
                              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                                selectedChainId === chain.id
                                  ? 'bg-[#1E3932] text-white border-[#1E3932]'
                                  : 'bg-white text-[#1E3932] border-[#E2DFD7]'
                              }`}
                            >
                              <span>{chain.icon}</span>
                              <span className="truncate">{chain.name}</span>
                            </button>
                          ))}
                        </div>
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            具体的な店舗名・スペース名（自由入力OK）
                          </label>
                          <input
                            type="text"
                            value={customStoreName}
                            onChange={(e) => setCustomStoreName(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <section>
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="px-3 py-1 rounded-full bg-[#1E3932] text-white text-xs font-extrabold">
                    STEP 2
                  </span>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#1E3932]">
                    {GRADE_LEVELS.find((g) => g.id === selectedGradeLevel)?.label}・
                    {selectedSubjectName}（{selectedCourseHours}時間）対応講師（{matchedTutors.length}名）
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {matchedTutors.map((tutor) => {
                    const courseFee = calculateStudentTotalFee(
                      tutor,
                      selectedGradeLevel,
                      selectedCourseHours
                    );
                    const gradeSubjects = tutor.teachableSubjects?.[selectedGradeLevel] || [];

                    return (
                      <div
                        key={tutor.id}
                        className="bg-white rounded-3xl p-5 border border-[#E2DFD7] shadow-sm flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start gap-3.5 mb-3">
                            <div
                              className={`w-12 h-12 rounded-full ${tutor.avatarBg} text-white flex items-center justify-center font-extrabold text-sm shrink-0`}
                            >
                              {tutor.initials}
                            </div>
                            <div>
                              <h3 className="font-extrabold text-base">{tutor.name}</h3>
                              <p className="text-xs font-bold text-[#1E3932]/75">{tutor.university}</p>
                              <p className="text-xs text-[#9C7630] font-bold mt-1">
                                ★ {tutor.rating.toFixed(1)}（{tutor.reviewCount}件） ／ {tutor.transport}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1 mb-2.5">
                            {gradeSubjects.map((s) => (
                              <span
                                key={s}
                                className="px-2 py-0.5 rounded-full bg-[#D4E9E2] text-[#006241] text-[10px] font-bold"
                              >
                                {s}
                              </span>
                            ))}
                          </div>

                          <p className="text-xs text-[#1E3932]/85 leading-relaxed bg-[#F9F9F9] p-3 rounded-2xl mb-4">
                            {tutor.bio}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[#F2F0EB] flex items-center justify-between">
                          <div>
                            <span className="text-base font-extrabold text-[#1E3932]">
                              ¥{courseFee.toLocaleString()}
                            </span>
                            <span className="text-xs text-[#1E3932]/60">
                              {' '}
                              / {selectedCourseHours}時間コース
                            </span>
                          </div>
                          <button
                            onClick={() => setConfirmModalTutor(tutor)}
                            className="px-4 py-2 rounded-full bg-[#006241] text-white font-extrabold text-xs sm:text-sm"
                          >
                            予約・事前決済へ進む →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {studentSubTab === 'bookings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-3">
                <h3 className="font-extrabold text-base px-1">予約・進行一覧（{bookings.length}件）</h3>
                {bookings.map((b) => {
                  const tutor = tutors.find((t) => t.id === b.tutorId);
                  const stMeta = STATUS_META[b.status] || STATUS_META.pending;
                  return (
                    <div
                      key={b.id}
                      onClick={() => setActiveChatBookingId(b.id)}
                      className={`p-4 rounded-3xl border cursor-pointer ${
                        activeChatBookingId === b.id
                          ? 'bg-white border-[#006241]'
                          : 'bg-white/85 border-[#E2DFD7]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                        <span className={`font-extrabold px-2.5 py-0.5 rounded-full ${stMeta.badgeClass}`}>
                          {stMeta.label}
                        </span>
                        <span className="text-[#1E3932]/60">{b.dateLabel}</span>
                      </div>
                      <div className="font-extrabold text-sm">
                        {b.subject} ／ {b.storeName}
                      </div>
                      {b.paidAmount && (
                        <div className="text-[11px] text-[#006241] font-bold mt-0.5">
                          💳 ¥{b.paidAmount.toLocaleString()}（{b.paymentMethod || '事前決済完了'}）
                        </div>
                      )}
                      {b.couponTitle && (
                        <div className="mt-1 px-2 py-0.5 rounded bg-[#1E3932] text-[#CBA258] text-[11px] font-bold inline-block">
                          {b.couponTitle}
                        </div>
                      )}
                      <p className="text-xs text-[#1E3932]/80 mt-1">担当：{tutor?.name}</p>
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
                  const stMeta = STATUS_META[selectedBooking.status] || STATUS_META.pending;

                  return (
                    <>
                      <div className="bg-white rounded-3xl p-4 border border-[#E2DFD7] flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold text-[#1E3932]/65 block">
                            現在の進行ステータス
                          </span>
                          <span
                            className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-extrabold ${stMeta.badgeClass}`}
                          >
                            {stMeta.label}
                          </span>
                        </div>
                        <div className="text-right text-xs text-[#1E3932]/75">
                          <div>日時：{selectedBooking.dateLabel}</div>
                          <div>場所：{selectedBooking.storeName}</div>
                        </div>
                      </div>

                      {selectedBooking.isPartnerCafe && selectedBooking.couponTitle && (
                        <div className="bg-[#1E3932] text-white rounded-3xl p-5 border border-[#CBA258]">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932] text-[10px] font-extrabold">
                                提携カフェ デジタルクーポンパス
                              </span>
                              <h4 className="font-extrabold text-base mt-2">
                                {selectedBooking.couponTitle}
                              </h4>
                              <p className="text-xs text-[#D4E9E2] mt-0.5">
                                対象店舗：{selectedBooking.storeName}
                              </p>
                            </div>
                            <div className="bg-white text-[#1E3932] px-3 py-2 rounded-2xl text-center">
                              <span className="text-[10px] block">クーポン番号</span>
                              <span className="font-mono font-extrabold text-xs">
                                {selectedBooking.couponCode}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="bg-white rounded-3xl border border-[#E2DFD7] overflow-hidden flex flex-col h-[380px]">
                        <div className="p-4 bg-[#1E3932] text-white flex items-center justify-between">
                          <div>
                            <div className="font-extrabold text-sm">
                              {selectedBooking.subject}（{selectedBooking.storeName}）
                            </div>
                            <p className="text-xs text-[#D4E9E2]">
                              {selectedBooking.dateLabel} ／ 講師：{tutor?.name}
                            </p>
                          </div>
                        </div>

                        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F9F9F9]">
                          {selectedBooking.status === 'pending' ? (
                            <div className="h-full flex flex-col items-center justify-center text-center p-4">
                              <p className="font-bold text-sm">
                                事前決済が完了しました。現在、{tutor?.name}講師の承認待ちです。
                              </p>
                            </div>
                          ) : (
                            selectedBooking.messages.map((m) => (
                              <div
                                key={m.id}
                                className={`flex flex-col ${
                                  m.sender === 'student' ? 'items-end' : 'items-start'
                                }`}
                              >
                                <span className="text-[10px] text-[#1E3932]/60 mb-0.5">
                                  {m.senderName} • {m.time}
                                </span>
                                <div
                                  className={`max-w-[80%] px-4 py-2 rounded-2xl text-xs sm:text-sm ${
                                    m.sender === 'student'
                                      ? 'bg-[#006241] text-white'
                                      : 'bg-white border border-[#E2DFD7]'
                                  }`}
                                >
                                  {m.text}
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {selectedBooking.status !== 'pending' &&
                          selectedBooking.status !== 'declined' && (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleSendMessage(selectedBooking.id, chatInput, 'student');
                              }}
                              className="p-3 bg-white border-t border-[#E2DFD7] flex gap-2"
                            >
                              <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                placeholder="座席の場所や合流メッセージを入力..."
                                className="flex-1 px-4 py-2 rounded-full border border-[#CBD5E1] text-sm"
                              />
                              <button
                                type="submit"
                                className="px-4 py-2 rounded-full bg-[#006241] text-white font-bold text-sm"
                              >
                                送信
                              </button>
                            </form>
                          )}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {renderEmbeddedAdminSection()}
        </main>
      )}

      {userRole === 'tutor' && (() => {
        const activeBookings = bookings.filter((b) => b.status !== 'declined');
        const confirmedBookings = bookings.filter((b) =>
          ['approved', 'on_the_way', 'in_progress', 'completed'].includes(b.status)
        );
        const pendingBookings = bookings.filter((b) => b.status === 'pending');
        const currentTutor = tutors[0];

        const todayExpectedIncome = confirmedBookings.reduce((sum, b) => {
          const wage =
            b.tutorWageSnapshot ||
            getTutorWageForGrade(currentTutor, b.gradeLevel || 'junior_high');
          return sum + wage * (b.hours || 2);
        }, 0);

        const pendingPotentialIncome = pendingBookings.reduce((sum, b) => {
          const wage =
            b.tutorWageSnapshot ||
            getTutorWageForGrade(currentTutor, b.gradeLevel || 'junior_high');
          return sum + wage * (b.hours || 2);
        }, 0);

        return (
          <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
            <div className="bg-gradient-to-r from-[#1E3932] to-[#006241] text-white rounded-3xl p-6 shadow-md border border-[#CBA258]/50">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932] text-[11px] font-extrabold">
                      講師収益・稼働ダッシュボード
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTutorOnlineNow((v) => !v);
                        showToast(
                          !tutorOnlineNow
                            ? '「今すぐ受付中（オンライン）」に切り替えました'
                            : '「受付一時停止」に切り替えました'
                        );
                      }}
                      className={`px-3 py-0.5 rounded-full text-[11px] font-extrabold border ${
                        tutorOnlineNow
                          ? 'bg-emerald-400/20 text-emerald-200 border-emerald-300/50'
                          : 'bg-white/10 text-white/75 border-white/25'
                      }`}
                    >
                      {tutorOnlineNow ? '● 今すぐ受付中（ON）' : '○ 受付停止中（OFF）'}
                    </button>
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold mt-2">
                    {profile.full_name} 先生の本日の収入予想
                  </h2>
                  <p className="text-xs text-[#D4E9E2] mt-0.5">
                    設定時給：小学生 ¥{currentTutor?.wageElementary?.toLocaleString()} ／ 中学生 ¥
                    {currentTutor?.wageJuniorHigh?.toLocaleString()} ／ 高校生 ¥
                    {currentTutor?.wageHighSchool?.toLocaleString()}
                  </p>
                </div>

                <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl px-5 py-4 text-right">
                  <span className="text-xs text-[#D4E9E2] block">本日の確定収入予想</span>
                  <span className="text-3xl font-extrabold text-[#CBA258]">
                    ¥{todayExpectedIncome.toLocaleString()}
                  </span>
                  {pendingPotentialIncome > 0 && (
                    <span className="text-[11px] text-white/85 block mt-1">
                      ＋ 承認待ち分：¥{pendingPotentialIncome.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 bg-white rounded-3xl p-5 border border-[#E2DFD7] space-y-3">
                <h3 className="font-extrabold text-base">
                  リクエスト承認・当日ステータス進行（{activeBookings.length}件）
                </h3>
                {activeBookings.map((b) => {
                  const wage =
                    b.tutorWageSnapshot ||
                    getTutorWageForGrade(currentTutor, b.gradeLevel || 'junior_high');
                  const estReward = wage * (b.hours || 2);
                  const stMeta = STATUS_META[b.status] || STATUS_META.pending;

                  return (
                    <div
                      key={b.id}
                      className="p-4 rounded-2xl border border-[#E2DFD7] bg-[#F9F9F9] space-y-2"
                    >
                      <div className="flex justify-between items-center text-xs font-bold gap-2">
                        <span>{b.dateLabel}</span>
                        <span className={`px-2.5 py-0.5 rounded-full ${stMeta.badgeClass}`}>
                          {stMeta.label}
                        </span>
                      </div>
                      <p className="text-xs font-bold">
                        科目：{b.subject} ／ 場所：{b.storeName}
                      </p>
                      <p className="text-xs">受講生：{b.studentName}</p>
                      <p className="text-xs font-extrabold text-[#006241]">
                        この指導の収入見込：¥{estReward.toLocaleString()}（時給¥
                        {wage.toLocaleString()} × {b.hours || 2}時間）
                      </p>

                      {b.status === 'pending' && (
                        <div className="flex gap-2 pt-2">
                          <button
                            onClick={() => handleBookingDecision(b.id, 'approved')}
                            className="flex-1 py-2 rounded-full bg-[#006241] text-white font-bold text-xs"
                          >
                            承認して確定する
                          </button>
                          <button
                            onClick={() => handleBookingDecision(b.id, 'declined')}
                            className="py-2 px-4 rounded-full bg-white border text-xs font-bold"
                          >
                            辞退
                          </button>
                        </div>
                      )}

                      {b.status === 'approved' && (
                        <div className="pt-2">
                          <button
                            onClick={() => handleAdvanceBookingStatus(b.id, 'on_the_way')}
                            className="w-full py-2 rounded-full bg-sky-700 text-white font-bold text-xs"
                          >
                            🚗 出発しました（講師移動中へ）
                          </button>
                        </div>
                      )}

                      {b.status === 'on_the_way' && (
                        <div className="pt-2">
                          <button
                            onClick={() => handleAdvanceBookingStatus(b.id, 'in_progress')}
                            className="w-full py-2 rounded-full bg-[#006241] text-white font-bold text-xs"
                          >
                            📍 到着・指導開始
                          </button>
                        </div>
                      )}

                      {b.status === 'in_progress' && (
                        <div className="pt-2">
                          <button
                            onClick={() => handleAdvanceBookingStatus(b.id, 'completed')}
                            className="w-full py-2 rounded-full bg-[#1E3932] text-white font-bold text-xs"
                          >
                            ✓ 指導完了にする
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] space-y-3">
                  <h3 className="font-extrabold text-base">講師メニュー：指導可能学年 × 教科の登録</h3>
                  {GRADE_LEVELS.map((grade) => {
                    const selectedSubjs = currentTutor?.teachableSubjects?.[grade.id] || [];
                    return (
                      <div
                        key={grade.id}
                        className="p-3 rounded-2xl bg-[#F9F9F9] border border-[#E2DFD7] space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-extrabold">
                          <span>{grade.label}</span>
                          <span className="text-[#006241]">
                            適用時給：¥{getTutorWageForGrade(currentTutor, grade.id).toLocaleString()}/時
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(SUBJECTS_BY_GRADE[grade.id] || []).map((subj) => {
                            const checked = selectedSubjs.includes(subj);
                            return (
                              <button
                                key={subj}
                                type="button"
                                onClick={() =>
                                  handleToggleTutorTeachableSubject(currentTutor.id, grade.id, subj)
                                }
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                  checked
                                    ? 'bg-[#006241] text-white border-[#006241]'
                                    : 'bg-white text-[#1E3932]/75 border-[#E2DFD7]'
                                }`}
                              >
                                {checked ? `✓ ${subj}` : subj}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] space-y-3">
                  <h3 className="font-extrabold text-base">カレンダーで日付を選んで稼働時間を設定</h3>
                  <input
                    type="date"
                    value={tutorCalendarDateStr}
                    onChange={(e) => setTutorCalendarDateStr(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[#006241] bg-white text-sm font-extrabold text-[#1E3932]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {quickDates.map((qd) => (
                      <button
                        key={qd.iso}
                        type="button"
                        onClick={() => setTutorCalendarDateStr(qd.iso)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          tutorCalendarDateStr === qd.iso
                            ? 'bg-[#006241] text-white border-[#006241]'
                            : 'bg-[#F9F9F9] text-[#1E3932] border-[#E2DFD7]'
                        }`}
                      >
                        {qd.short}
                      </button>
                    ))}
                  </div>

                  <p className="text-xs font-bold text-[#1E3932]/80 pt-1">
                    {formatDateShortJp(tutorCalendarDateStr)} の指導可能時間（タップで切替）：
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {TIME_SLOTS.map((slot) => {
                      const active = activeTutorSlotsForSelectedDate.includes(slot.id);
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => handleToggleTutorSlotForDate(slot.id)}
                          className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center justify-between ${
                            active
                              ? 'bg-[#D4E9E2] border-[#006241] text-[#006241]'
                              : 'bg-[#F9F9F9] border-[#E2DFD7] text-[#1E3932]/60'
                          }`}
                        >
                          <span>{slot.label}</span>
                          <span>{active ? '✓ 稼働可' : '×'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] space-y-3">
                  <h3 className="font-extrabold text-base">移動手段・対応エリア（熊本県内）</h3>
                  <div>
                    <label className="block text-xs font-bold mb-1">主な移動手段</label>
                    <select
                      value={tutorTransport}
                      onChange={(e) => setTutorTransport(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-2xl border border-[#CBD5E1] bg-white text-sm font-bold"
                    >
                      <option>自転車・原付</option>
                      <option>原付バイク</option>
                      <option>自家用車</option>
                      <option>市電・バス・徒歩</option>
                    </select>
                  </div>

                  <div className="space-y-2 pt-2">
                    {KUMAMOTO_PREFECTURE_AREAS.map((area) => {
                      const checked = tutorAreas.includes(area.id);
                      return (
                        <div
                          key={area.id}
                          onClick={() => {
                            setTutorAreas((prev) =>
                              prev.includes(area.id)
                                ? prev.filter((id) => id !== area.id)
                                : [...prev, area.id]
                            );
                            showToast('対応エリアを更新しました');
                          }}
                          className={`p-3 rounded-2xl border cursor-pointer flex justify-between text-xs font-bold ${
                            checked ? 'bg-[#D4E9E2]/60 border-[#006241]' : 'bg-white border-[#E2DFD7]'
                          }`}
                        >
                          <span>{area.name}</span>
                          <span>{checked ? '✓' : '○'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {renderEmbeddedAdminSection()}
          </main>
        );
      })()}

      {userRole === 'cafe' && (() => {
        const cafeActiveBookings = bookings.filter((b) => b.status !== 'declined');
        const redeemedCount = cafeActiveBookings.filter((b) => b.couponRedeemed).length;
        const projectedCafeSales = cafeActiveBookings.length * cafeAvgSpend;
        const confirmedCafeSales = redeemedCount * cafeAvgSpend;

        return (
          <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
            <div className="bg-gradient-to-r from-[#1E3932] to-[#006241] text-white rounded-3xl p-6 shadow-md border border-[#CBA258]/50">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="px-3 py-0.5 rounded-full bg-[#CBA258] text-[#1E3932] text-[11px] font-extrabold">
                    公認提携店舗 売上・送客予測
                  </span>
                  <h2 className="text-lg sm:text-xl font-extrabold mt-2">
                    {profile.full_name} のマッチング売上予測
                  </h2>
                  <p className="text-xs text-[#D4E9E2] mt-0.5">
                    1組（講師＋受講生2名）あたり平均客単価 ¥{cafeAvgSpend.toLocaleString()} で算出
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3 text-right">
                    <span className="text-[11px] text-[#D4E9E2] block">予約ベース売上予測</span>
                    <span className="text-2xl font-extrabold text-[#CBA258]">
                      ¥{projectedCafeSales.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-white/80 block">
                      （{cafeActiveBookings.length}組 × 2名来店予定）
                    </span>
                  </div>
                  <div className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3 text-right">
                    <span className="text-[11px] text-[#D4E9E2] block">クーポン消込・確定売上</span>
                    <span className="text-2xl font-extrabold text-white">
                      ¥{confirmedCafeSales.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-[#D4E9E2] block">
                      （来店消込 {redeemedCount}組完了）
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7]">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-extrabold text-sm">
                    {cafeAccepting ? '学習受入中（ON）' : '一時停止中（OFF）'}
                  </span>
                  <button
                    onClick={() => {
                      setCafeAccepting((v) => !v);
                      showToast('店舗の受け入れ状態を切り替えました');
                    }}
                    className="px-3 py-1 rounded-full bg-[#006241] text-white text-xs font-bold"
                  >
                    切替
                  </button>
                </div>
                <p className="text-xs text-[#1E3932]/70">受講生アプリの検索画面への表示切替</p>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7]">
                <span className="text-xs font-bold text-[#1E3932]/65">提供可能席数（残席）</span>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xl font-extrabold text-[#006241]">{cafeSeats} 席</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => setCafeSeats((s) => Math.max(0, s - 1))}
                      className="w-8 h-8 rounded-full bg-[#F2F0EB] font-bold"
                    >
                      −
                    </button>
                    <button
                      onClick={() => setCafeSeats((s) => s + 1)}
                      className="w-8 h-8 rounded-full bg-[#006241] text-white font-bold"
                    >
                      ＋
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7]">
                <label className="block text-xs font-bold text-[#1E3932]/65 mb-1">
                  1組あたり想定飲食単価（円）
                </label>
                <input
                  type="number"
                  step={100}
                  min={500}
                  max={5000}
                  value={cafeAvgSpend}
                  onChange={(e) => setCafeAvgSpend(Number(e.target.value) || 1000)}
                  className="w-full px-3.5 py-2 rounded-2xl border border-[#CBD5E1] text-base font-extrabold text-[#1E3932]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7]">
                  <h3 className="font-extrabold text-base mb-3">店舗オリジナルクーポンの新規発行</h3>
                  <form onSubmit={handleIssueCoupon} className="space-y-3">
                    <input
                      type="text"
                      required
                      value={newCouponTitle}
                      onChange={(e) => setNewCouponTitle(e.target.value)}
                      placeholder="クーポンタイトル（例：2名利用でドリンク2杯目無料）"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={newCouponType}
                        onChange={(e) => setNewCouponType(e.target.value)}
                        className="px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] bg-white text-sm"
                      >
                        <option>ドリンク無料</option>
                        <option>金額割引</option>
                        <option>フード・スイーツ特典</option>
                        <option>延長無料</option>
                      </select>
                      <input
                        type="text"
                        value={newCouponValue}
                        onChange={(e) => setNewCouponValue(e.target.value)}
                        placeholder="割引額表記（例：¥300 OFF）"
                        className="px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={newCouponCondition}
                        onChange={(e) => setNewCouponCondition(e.target.value)}
                        placeholder="利用条件"
                        className="col-span-2 px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                      />
                      <input
                        type="number"
                        min={1}
                        value={newCouponLimit}
                        onChange={(e) => setNewCouponLimit(e.target.value)}
                        className="px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-full bg-[#006241] text-white font-extrabold text-xs sm:text-sm"
                    >
                      ＋ クーポンを発行する
                    </button>
                  </form>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] space-y-2.5">
                  <h3 className="font-extrabold text-base">発行中クーポン一覧</h3>
                  {coupons.map((cp) => (
                    <div
                      key={cp.id}
                      className="p-3.5 rounded-2xl border border-[#E2DFD7] bg-[#F9F9F9] flex items-center justify-between gap-2"
                    >
                      <div>
                        <span className="px-2 py-0.5 rounded bg-[#1E3932] text-[#CBA258] text-[10px] font-bold mr-1.5">
                          {cp.valueText}
                        </span>
                        <span className="font-bold text-xs">{cp.title}</span>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => toggleCouponActive(cp.id)}
                          className="px-2.5 py-1 rounded-full border bg-white text-xs font-bold"
                        >
                          {cp.active ? '停止' : '公開'}
                        </button>
                        <button
                          onClick={() => deleteCoupon(cp.id)}
                          className="px-2.5 py-1 rounded-full border bg-white text-rose-600 text-xs font-bold"
                        >
                          削除
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-5">
                <div className="bg-[#1E3932] text-white rounded-3xl p-5 space-y-3">
                  <h3 className="font-extrabold text-sm">空き席・タイムセール即時配信</h3>
                  <input
                    type="date"
                    value={flashDateStr}
                    onChange={(e) => setFlashDateStr(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#142722] text-white text-xs font-bold border border-[#2D5A4C]"
                  />
                  <select
                    value={flashSlotId}
                    onChange={(e) => setFlashSlotId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#142722] text-white text-xs font-bold"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={flashSeats}
                      onChange={(e) => setFlashSeats(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl bg-[#142722] text-white text-xs font-bold"
                    />
                    <select
                      value={flashCouponId}
                      onChange={(e) => setFlashCouponId(e.target.value)}
                      className="col-span-2 px-3 py-2 rounded-xl bg-[#142722] text-white text-xs font-bold"
                    >
                      {coupons
                        .filter((c) => c.active)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.valueText}
                          </option>
                        ))}
                    </select>
                  </div>
                  <button
                    onClick={handleBroadcastFlashOffer}
                    className="w-full py-2.5 rounded-full bg-[#CBA258] text-[#1E3932] font-extrabold text-xs"
                  >
                    受講生アプリへ空き席速報を配信する
                  </button>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] space-y-2.5">
                  <h3 className="font-extrabold text-base">来客予定・店頭クーポン消込</h3>
                  {cafeActiveBookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-2xl bg-[#F9F9F9] border border-[#E2DFD7] space-y-1.5 text-xs"
                    >
                      <div className="flex justify-between font-bold">
                        <span>{b.dateLabel}</span>
                        <span className="text-[#006241]">
                          売上見込 ¥{cafeAvgSpend.toLocaleString()}
                        </span>
                      </div>
                      <div>受講生：{b.studentName}</div>
                      {b.couponCode && (
                        <div className="font-mono font-bold text-[#006241]">
                          {b.couponCode}（{b.couponRedeemed ? '消込済・売上確定' : '未使用'}）
                        </div>
                      )}
                      {!b.couponRedeemed && (
                        <button
                          onClick={() => handleRedeemAtCafe(b.id)}
                          className="w-full py-1.5 rounded-full bg-[#006241] text-white font-bold"
                        >
                          来店確認＆クーポン消込を実行
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {renderEmbeddedAdminSection()}
          </main>
        );
      })()}

      {confirmModalTutor && (() => {
        const modalGradeLabel =
          GRADE_LEVELS.find((g) => g.id === selectedGradeLevel)?.label || '中学生';
        const modalTotalFee = calculateStudentTotalFee(
          confirmModalTutor,
          selectedGradeLevel,
          selectedCourseHours
        );

        return (
          <div className="fixed inset-0 z-50 bg-[#1E3932]/65 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-extrabold text-lg">指導メニューの予約・事前決済</h3>
                <button onClick={() => setConfirmModalTutor(null)} className="text-sm font-bold">
                  ✕
                </button>
              </div>

              <div className="bg-[#F9F9F9] p-4 rounded-2xl space-y-2 text-sm">
                <div>担当講師：{confirmModalTutor.name}（{confirmModalTutor.university}）</div>
                <div>
                  選択科目：{modalGradeLabel}・{selectedSubjectName}（{selectedCourseHours}時間）
                </div>
                <div>希望日時：{studentDateTimeLabel}</div>
                <div>指導場所：{getResolvedVenueName()}</div>
                <div className="font-extrabold text-base text-[#006241] pt-2 border-t flex justify-between">
                  <span>お支払い合計（税込）</span>
                  <span>¥{modalTotalFee.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">お支払い方法を選択</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2.5 px-3 rounded-2xl border text-xs font-extrabold ${
                      paymentMethod === 'card'
                        ? 'bg-[#D4E9E2] border-[#006241] text-[#006241]'
                        : 'bg-white border-[#CBD5E1]'
                    }`}
                  >
                    💳 クレジットカード
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('paypay')}
                    className={`py-2.5 px-3 rounded-2xl border text-xs font-extrabold ${
                      paymentMethod === 'paypay'
                        ? 'bg-[#D4E9E2] border-[#006241] text-[#006241]'
                        : 'bg-white border-[#CBD5E1]'
                    }`}
                  >
                    📱 PayPay オンライン決済
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                placeholder="学校の単元や重点的に見てもらいたい点（任意）"
                className="w-full px-3.5 py-2 rounded-2xl border border-[#CBD5E1] text-sm"
              />

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmModalTutor(null)}
                  className="flex-1 py-2.5 rounded-full border text-sm font-bold"
                >
                  戻る
                </button>
                <button
                  type="button"
                  disabled={paymentProcessing}
                  onClick={handleSubmitBookingWithPayment}
                  className="flex-2 py-2.5 px-5 rounded-full bg-[#006241] text-white font-extrabold text-sm"
                >
                  {paymentProcessing
                    ? '決済処理中...'
                    : `¥${modalTotalFee.toLocaleString()} を決済して予約する`}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
