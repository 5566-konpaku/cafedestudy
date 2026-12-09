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
  UPCOMING_DATES,
  INITIAL_PARTNER_CAFES,
  INITIAL_COUPONS,
  GENERAL_STORE_PRESETS,
  INITIAL_TUTORS,
  INITIAL_BOOKINGS,
} from './demoData';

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
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [authStep, setAuthStep] = useState('role_terms');
  const [selectedRole, setSelectedRole] = useState('student');
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [fullName, setFullName] = useState('');
  const [furigana, setFurigana] = useState('');
  const [regArea, setRegArea] = useState(REGISTER_AREA_OPTIONS[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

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
    setTimeout(() => setToast(null), 3800);
  };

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

  const [selectedTutorId, setSelectedTutorId] = useState('t2');
  const [selectedCafeAdminId, setSelectedCafeAdminId] = useState('pc_kurokami');
  const [newCouponTitle, setNewCouponTitle] = useState('');
  const [newCouponType, setNewCouponType] = useState('ドリンク無料');
  const [newCouponValue, setNewCouponValue] = useState('¥500相当 無料');
  const [newCouponCondition, setNewCouponCondition] = useState('全時間帯OK・2時間以上の予約');
  const [newCouponLimit, setNewCouponLimit] = useState(20);
  const [flashDateIndex, setFlashDateIndex] = useState(0);
  const [flashSeats, setFlashSeats] = useState(4);
  const [flashCouponId, setFlashCouponId] = useState('cp_1');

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
        currentProfile = insertErr ? newProfile : inserted;
      }

      setProfile(currentProfile);
      if (['student', 'tutor', 'cafe'].includes(currentProfile.role)) {
        setActiveRole(currentProfile.role);
      }
      if (showWelcome) {
        showToast('本登録が完了し、カフェスタにログインしました！');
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
          note: '保存済み予約',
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
      if (error) setAuthError(error.message);
      else if (data?.session) setAuthInfo('登録が完了し、ログインしました！');
      else setAuthStep('check_email');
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
    if (chain) setCustomStoreName(chain.defaultSamples[selectedAreaId] || '');
  };

  const handleApplyFlashOffer = () => {
    if (!flashOffer) return;
    setSelectedAreaId(flashOffer.areaId);
    setSelectedDateIndex(flashOffer.dateIndex);
    setVenueMode('partner');
    setSelectedPartnerCafeId(flashOffer.cafeId);
    if (flashOffer.couponId) setSelectedCouponId(flashOffer.couponId);
    setStudentSubTab('search');
    showToast(`「${flashOffer.cafeName}」の空き席＆特典クーポンをセットしました！`);
  };

  const currentSchedule = UPCOMING_DATES[selectedDateIndex];
  const matchedTutors = useMemo(() => {
    const filtered = tutors.filter(
      (tutor) =>
        tutor.areas.includes(selectedAreaId) && tutor.slots.includes(currentSchedule.slotId)
    );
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
    const chosenCoupon = isPartner ? coupons.find((c) => c.id === selectedCouponId) : null;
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
        prev.map((cp) => (cp.id === chosenCoupon.id ? { ...cp, usedCount: cp.usedCount + 1 } : cp))
      );
    }

    setBookings((prev) => [newBooking, ...prev]);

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
    showToast(`${confirmModalTutor.name}講師へマッチング申請を送りました！`);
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
                { id: `m_${Date.now()}`, sender: senderRole, senderName, text, time: timeStr },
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
    showToast(
      nextState === 'in_progress'
        ? 'カフェでの合流・指導開始を記録しました！'
        : '指導完了を記録しました。お疲れ様でした！'
    );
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
        return {
          ...t,
          areas: exists ? t.areas.filter((id) => id !== areaId) : [...t.areas, areaId],
        };
      })
    );
    showToast('対応可能エリアを更新しました');
  };

  const toggleTutorSlot = (slotId) => {
    setTutors((prev) =>
      prev.map((t) => {
        if (t.id !== activeTutor.id) return t;
        const exists = t.slots.includes(slotId);
        return {
          ...t,
          slots: exists ? t.slots.filter((id) => id !== slotId) : [...t.slots, slotId],
        };
      })
    );
    showToast('稼働スケジュールを更新しました');
  };

  const updateTutorTransport = (transport) => {
    setTutors((prev) => prev.map((t) => (t.id === activeTutor.id ? { ...t, transport } : t)));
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
    showToast(
      decision === 'approved'
        ? 'リクエストを承認しました！チャット＆クーポンが有効化されました。'
        : 'リクエストを辞退しました。',
      decision === 'approved' ? 'success' : 'info'
    );
  };

  const activePartnerCafe = useMemo(
    () => partnerCafes.find((c) => c.id === selectedCafeAdminId) || partnerCafes[0],
    [partnerCafes, selectedCafeAdminId]
  );

  const toggleCafeAccepting = () => {
    setPartnerCafes((prev) =>
      prev.map((c) => (c.id === activePartnerCafe.id ? { ...c, accepting: !c.accepting } : c))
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
    showToast('受講生画面のトップに空き席速報を配信しました！');
  };

  const handleRedeemAtCafe = (bookingId) => {
    const targetBooking = bookings.find((b) => b.id === bookingId);
    if (!targetBooking || targetBooking.couponRedeemed) return;
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, couponRedeemed: true, sessionState: 'in_progress' } : b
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
    showToast('来店確認＆クーポンの消込が完了しました！');
  };

  const toggleTutorVerification = (tutorId) => {
    setTutors((prev) =>
      prev.map((t) => (t.id === tutorId ? { ...t, verified: !t.verified } : t))
    );
    showToast('講師の本人確認ステータスを更新しました');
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
              <p className="text-[11px] text-[#D4E9E2]">熊本エリアのカフェ学習マッチング</p>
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
                            : 'bg-[#F9F9F9] border-[#E2DFD7] text-[#1E3932]'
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
                        {sec.heading && <strong className="block text-[#1E3932]">{sec.heading}</strong>}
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
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#00704A] border-2 border-white/90 flex items-center justify-center text-white font-extrabold">
                ☕
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-lg tracking-wide text-white">カフェスタ</span>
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
              className="px-3 py-1.5 rounded-full border border-[#2D5A4C] bg-[#142722] hover:bg-[#006241] text-[11px] font-bold text-[#D4E9E2]"
            >
              ログアウト
            </button>
          </div>

          <div className="flex items-center bg-[#142722] p-1 rounded-full border border-[#2D5A4C] overflow-x-auto">
            <button
              onClick={() => setActiveRole('student')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                activeRole === 'student' ? 'bg-[#00704A] text-white' : 'text-[#D4E9E2]/80'
              }`}
            >
              受講生・保護者
            </button>
            <button
              onClick={() => setActiveRole('tutor')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                activeRole === 'tutor' ? 'bg-[#00704A] text-white' : 'text-[#D4E9E2]/80'
              }`}
            >
              家庭教師（講師）
              {bookings.filter((b) => b.status === 'pending').length > 0 && (
                <span className="ml-1 px-1.5 bg-[#CBA258] text-[#1E3932] font-extrabold text-[10px] rounded-full">
                  {bookings.filter((b) => b.status === 'pending').length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveRole('cafe')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                activeRole === 'cafe' ? 'bg-[#CBA258] text-[#1E3932] font-extrabold' : 'text-[#D4E9E2]/80'
              }`}
            >
              提携カフェ（店舗）
            </button>
            <button
              onClick={() => setActiveRole('admin')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                activeRole === 'admin' ? 'bg-[#D4E9E2] text-[#1E3932]' : 'text-[#D4E9E2]/80'
              }`}
            >
              運営管理
            </button>
          </div>
        </div>
      </header>

      <div className="bg-[#D4E9E2] border-b border-[#B7D7CD] px-4 py-2">
        <div className="max-w-6xl mx-auto text-xs text-[#1E3932]">
          <strong>4者リアルタイム連動デモ：</strong>
          「提携カフェ（店舗）」画面で<strong>新規クーポン発行</strong>や<strong>空き席配信</strong>を行うと、即座に「受講生・保護者」画面の予約フォームに反映されます！
        </div>
      </div>

      {activeRole === 'student' && (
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
              カフェ・日時・クーポンから講師を探す
            </button>
            <button
              onClick={() => setStudentSubTab('bookings')}
              className={`flex-1 py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold ${
                studentSubTab === 'bookings' ? 'bg-[#006241] text-white' : 'text-[#1E3932]/70'
              }`}
            >
              予約・合流チャット・クーポン提示（{bookings.length}件）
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
                    希望の「日時」「エリア」「カフェ・クーポン」を指定
                  </h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 space-y-4">
                    <div>
                      <label className="block text-sm font-bold mb-2">1. 希望する日付・時間帯</label>
                      <div className="grid grid-cols-1 gap-1.5">
                        {UPCOMING_DATES.map((d, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedDateIndex(idx)}
                            className={`text-left px-3.5 py-2 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center justify-between ${
                              selectedDateIndex === idx
                                ? 'bg-[#D4E9E2]/65 border-[#006241] text-[#1E3932]'
                                : 'bg-[#F9F9F9] border-[#E2DFD7] text-[#1E3932]/80'
                            }`}
                          >
                            <span>{d.label}</span>
                            {selectedDateIndex === idx && <span className="text-[#006241]">✓</span>}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold mb-1.5">2. 希望エリア（熊本市内）</label>
                      <select
                        value={selectedAreaId}
                        onChange={(e) => handleAreaChange(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[#CBD5E1] bg-white text-sm font-bold"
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
                        <label className="block text-xs font-bold mb-1">生徒の学年</label>
                        <select
                          value={studentGrade}
                          onChange={(e) => setStudentGrade(e.target.value)}
                          className="w-full px-3 py-2 rounded-2xl border border-[#CBD5E1] text-xs sm:text-sm bg-white"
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
                        <label className="block text-xs font-bold mb-1">希望科目</label>
                        <select
                          value={selectedSubject}
                          onChange={(e) => setSelectedSubject(e.target.value)}
                          className="w-full px-3 py-2 rounded-2xl border border-[#CBD5E1] text-xs sm:text-sm bg-white"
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
                    <label className="block text-sm font-bold">
                      3. 勉強する場所を選ぶ（提携カフェはクーポン利用可！）
                    </label>

                    <div className="grid grid-cols-2 gap-2 bg-[#F2F0EB] p-1 rounded-2xl">
                      <button
                        type="button"
                        onClick={() => setVenueMode('partner')}
                        className={`py-2 px-3 rounded-xl text-xs font-extrabold ${
                          venueMode === 'partner' ? 'bg-[#1E3932] text-white' : 'text-[#1E3932]/75'
                        }`}
                      >
                        ★カフェスタ提携店（特典付）
                      </button>
                      <button
                        type="button"
                        onClick={() => setVenueMode('general')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold ${
                          venueMode === 'general' ? 'bg-[#1E3932] text-white' : 'text-[#1E3932]/75'
                        }`}
                      >
                        一般カフェ・ファミレス指定
                      </button>
                    </div>

                    {venueMode === 'partner' ? (
                      <div className="space-y-3">
                        {areaPartnerCafes.length === 0 ? (
                          <div className="p-4 rounded-2xl bg-[#F9F9F9] border border-dashed border-[#CBD5E1] text-xs">
                            このエリアにはまだ提携カフェがありません。「一般カフェ・ファミレス指定」からスタバやコメダ等をご指定ください。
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
                    ) : (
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
                            具体的な店舗名（変更・自由入力OK）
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
                    この条件で駆けつけられる講師（{matchedTutors.length}名）
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {matchedTutors.map((tutor) => (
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
                        <p className="text-xs text-[#1E3932]/85 leading-relaxed bg-[#F9F9F9] p-3 rounded-2xl mb-4">
                          {tutor.bio}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#F2F0EB] flex items-center justify-between">
                        <span className="text-base font-extrabold">
                          ¥{tutor.hourlyRate.toLocaleString()}
                          <span className="text-xs font-normal text-[#1E3932]/60"> / 1時間</span>
                        </span>
                        <button
                          onClick={() => setConfirmModalTutor(tutor)}
                          className="px-4 py-2 rounded-full bg-[#006241] text-white font-extrabold text-xs sm:text-sm"
                        >
                          このカフェに呼ぶ →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {studentSubTab === 'bookings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-3">
                <h3 className="font-extrabold text-base px-1">予約一覧（{bookings.length}件）</h3>
                {bookings.map((b) => {
                  const tutor = tutors.find((t) => t.id === b.tutorId);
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
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-[#006241]">
                          {b.status === 'approved' ? '✓ マッチング成立' : '⏳ 講師承認待ち'}
                        </span>
                        <span className="text-[#1E3932]/60">{b.dateLabel}</span>
                      </div>
                      <div className="font-extrabold text-sm">{b.storeName}</div>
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

                  return (
                    <>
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

                      <div className="bg-white rounded-3xl border border-[#E2DFD7] overflow-hidden flex flex-col h-[420px]">
                        <div className="p-4 bg-[#1E3932] text-white flex items-center justify-between">
                          <div>
                            <div className="font-extrabold text-sm">{selectedBooking.storeName}</div>
                            <p className="text-xs text-[#D4E9E2]">
                              {selectedBooking.dateLabel} ／ 講師：{tutor?.name}
                            </p>
                          </div>
                          {selectedBooking.status === 'approved' && (
                            <button
                              onClick={() =>
                                handleUpdateSessionState(
                                  selectedBooking.id,
                                  selectedBooking.sessionState === 'scheduled'
                                    ? 'in_progress'
                                    : 'completed'
                                )
                              }
                              className="px-3 py-1.5 rounded-full bg-[#00704A] text-white text-xs font-bold"
                            >
                              {selectedBooking.sessionState === 'scheduled'
                                ? 'カフェ到着・指導開始'
                                : selectedBooking.sessionState === 'in_progress'
                                  ? '指導終了を報告'
                                  : '✓ 指導完了済'}
                            </button>
                          )}
                        </div>

                        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F9F9F9]">
                          {selectedBooking.status === 'pending' ? (
                            <div className="h-full flex flex-col items-center justify-center text-center p-4">
                              <p className="font-bold text-sm">
                                現在、{tutor?.name}講師の承認待ちです
                              </p>
                              <p className="text-xs text-[#1E3932]/70 mt-1">
                                上部の「家庭教師（講師）」タブから承認するとチャットが開きます。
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

                        {selectedBooking.status === 'approved' && (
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
        </main>
      )}

      {activeRole === 'tutor' && (
        <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
          <div className="bg-[#006241] text-white rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold text-[#D4E9E2]">講師マイページ</span>
              <h2 className="font-extrabold text-lg">{activeTutor.name} 先生</h2>
              <p className="text-xs text-white/85">{activeTutor.university}</p>
            </div>
            <select
              value={selectedTutorId}
              onChange={(e) => setSelectedTutorId(e.target.value)}
              className="px-4 py-2 rounded-full bg-[#1E3932] text-white text-xs sm:text-sm font-bold"
            >
              {tutors.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white rounded-3xl p-5 border border-[#E2DFD7]">
              <h3 className="font-extrabold text-base mb-4">あなた宛のカフェ指導リクエスト</h3>
              {bookings
                .filter((b) => b.tutorId === activeTutor.id)
                .map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl border border-[#E2DFD7] bg-[#F9F9F9] space-y-2 mb-3"
                  >
                    <div className="flex justify-between text-xs font-bold">
                      <span>{b.dateLabel}</span>
                      <span>{b.status === 'pending' ? '承認待ち' : '承認済み'}</span>
                    </div>
                    <p className="text-xs font-bold">店舗：{b.storeName}</p>
                    <p className="text-xs">受講生：{b.studentName}</p>
                    {b.status === 'pending' && (
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => handleBookingDecision(b.id, 'approved')}
                          className="flex-1 py-2 rounded-full bg-[#006241] text-white font-bold text-xs"
                        >
                          承認する
                        </button>
                        <button
                          onClick={() => handleBookingDecision(b.id, 'declined')}
                          className="py-2 px-4 rounded-full bg-white border text-xs font-bold"
                        >
                          辞退
                        </button>
                      </div>
                    )}
                  </div>
                ))}
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7]">
                <h3 className="font-extrabold text-base mb-3">対応エリア設定</h3>
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {['自転車', '原付バイク', '自家用車', '自転車・市電'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateTutorTransport(mode)}
                      className={`py-1.5 px-2 rounded-full text-xs font-bold border ${
                        activeTutor.transport === mode
                          ? 'bg-[#1E3932] text-white'
                          : 'bg-[#F9F9F9] text-[#1E3932]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  {AREAS.map((area) => {
                    const checked = activeTutor.areas.includes(area.id);
                    return (
                      <div
                        key={area.id}
                        onClick={() => toggleTutorArea(area.id)}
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

              <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7]">
                <h3 className="font-extrabold text-base mb-3">指導可能な時間帯</h3>
                <div className="grid grid-cols-2 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const active = activeTutor.slots.includes(slot.id);
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => toggleTutorSlot(slot.id)}
                        className={`p-2.5 rounded-2xl border text-xs font-bold ${
                          active ? 'bg-[#D4E9E2]/60 border-[#006241]' : 'bg-[#F9F9F9] opacity-60'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {activeRole === 'cafe' && (
        <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
          <div className="bg-[#1E3932] text-white rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold text-[#CBA258]">提携店舗管理</span>
              <h2 className="font-extrabold text-lg">{activePartnerCafe.name}</h2>
              <p className="text-xs text-[#D4E9E2]">{activePartnerCafe.address}</p>
            </div>
            <select
              value={selectedCafeAdminId}
              onChange={(e) => {
                setSelectedCafeAdminId(e.target.value);
                const firstCp = coupons.find((c) => c.cafeId === e.target.value);
                if (firstCp) setFlashCouponId(firstCp.id);
              }}
              className="px-4 py-2 rounded-full bg-[#142722] text-white text-xs sm:text-sm font-bold"
            >
              {partnerCafes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7]">
              <div className="flex justify-between items-center mb-3">
                <span className="font-extrabold text-sm">
                  {activePartnerCafe.accepting ? '受入中（ON）' : '一時停止中'}
                </span>
                <button
                  onClick={toggleCafeAccepting}
                  className="px-3 py-1 rounded-full bg-[#006241] text-white text-xs font-bold"
                >
                  切替
                </button>
              </div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span>残席：{activePartnerCafe.availableSeats}席</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => updateCafeSeats(-1)}
                    className="w-7 h-7 rounded-full bg-[#F2F0EB]"
                  >
                    −
                  </button>
                  <button
                    onClick={() => updateCafeSeats(1)}
                    className="w-7 h-7 rounded-full bg-[#006241] text-white"
                  >
                    ＋
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7]">
              <span className="text-xs font-bold text-[#1E3932]/65">今月の送客ペア数</span>
              <div className="text-2xl font-extrabold text-[#006241] mt-1">
                {activePartnerCafe.totalReferrals} 組
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7]">
              <span className="text-xs font-bold text-[#1E3932]/65">送客による飲食売上見込</span>
              <div className="text-2xl font-extrabold text-[#1E3932] mt-1">
                ¥{activePartnerCafe.totalSales.toLocaleString()}
              </div>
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
                {coupons
                  .filter((c) => c.cafeId === activePartnerCafe.id)
                  .map((cp) => (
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
                <select
                  value={flashDateIndex}
                  onChange={(e) => setFlashDateIndex(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#142722] text-white text-xs font-bold"
                >
                  {UPCOMING_DATES.map((d, idx) => (
                    <option key={idx} value={idx}>
                      {d.label}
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
                      .filter((c) => c.cafeId === activePartnerCafe.id && c.active)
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
                {bookings
                  .filter((b) => b.partnerCafeId === activePartnerCafe.id && b.status !== 'declined')
                  .map((b) => (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-2xl bg-[#F9F9F9] border border-[#E2DFD7] space-y-1.5 text-xs"
                    >
                      <div className="font-bold">{b.dateLabel}</div>
                      <div>受講生：{b.studentName}</div>
                      {b.couponCode && (
                        <div className="font-mono font-bold text-[#006241]">
                          {b.couponCode}（{b.couponRedeemed ? '消込済' : '未使用'}）
                        </div>
                      )}
                      {b.status === 'approved' && !b.couponRedeemed && (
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
        </main>
      )}

      {activeRole === 'admin' && (
        <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-3xl border border-[#E2DFD7]">
              <span className="text-xs font-bold text-[#1E3932]/65">登録講師</span>
              <div className="text-2xl font-extrabold mt-1">{tutors.length} 名</div>
            </div>
            <div className="bg-white p-4 rounded-3xl border border-[#E2DFD7]">
              <span className="text-xs font-bold text-[#1E3932]/65">提携カフェ</span>
              <div className="text-2xl font-extrabold text-[#006241] mt-1">
                {partnerCafes.length} 店舗
              </div>
            </div>
            <div className="bg-white p-4 rounded-3xl border border-[#E2DFD7]">
              <span className="text-xs font-bold text-[#1E3932]/65">公開中クーポン</span>
              <div className="text-2xl font-extrabold text-[#9C7630] mt-1">
                {coupons.filter((c) => c.active).length} 種類
              </div>
            </div>
            <div className="bg-white p-4 rounded-3xl border border-[#E2DFD7]">
              <span className="text-xs font-bold text-[#1E3932]/65">予約件数</span>
              <div className="text-2xl font-extrabold mt-1">{bookings.length} 件</div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-[#E2DFD7] space-y-2">
            <h3 className="font-extrabold text-base mb-2">講師の学生証・本人確認管理</h3>
            {tutors.map((t) => (
              <div
                key={t.id}
                className="p-3 rounded-2xl bg-[#F9F9F9] flex items-center justify-between text-xs sm:text-sm"
              >
                <div>
                  <strong>{t.name}</strong>（{t.university}）
                </div>
                <button
                  onClick={() => toggleTutorVerification(t.id)}
                  className="px-3.5 py-1 rounded-full border border-[#006241] text-[#006241] font-bold text-xs"
                >
                  {t.verified ? '確認済み（解除）' : '学生証を承認する'}
                </button>
              </div>
            ))}
          </div>
        </main>
      )}

      {confirmModalTutor && (
        <div className="fixed inset-0 z-50 bg-[#1E3932]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-lg">カフェ指導のマッチング申請確認</h3>
              <button onClick={() => setConfirmModalTutor(null)} className="text-sm font-bold">
                ✕
              </button>
            </div>
            <div className="bg-[#F9F9F9] p-4 rounded-2xl space-y-2 text-sm">
              <div>担当講師：{confirmModalTutor.name}</div>
              <div>希望日時：{currentSchedule.label}</div>
              <div>
                集合場所：
                {venueMode === 'partner' && currentPartnerCafe
                  ? currentPartnerCafe.name
                  : customStoreName}
              </div>
              <div className="font-extrabold pt-2 border-t">
                指導料（2時間）：¥{(confirmModalTutor.hourlyRate * 2).toLocaleString()}
              </div>
            </div>
            <textarea
              rows={2}
              value={requestNote}
              onChange={(e) => setRequestNote(e.target.value)}
              placeholder="講師へのメッセージ（任意）"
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
                onClick={handleSubmitBooking}
                className="flex-1 py-2.5 rounded-full bg-[#006241] text-white font-extrabold text-sm"
              >
                申請を確定する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
