// src/App.jsx
import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import { TERMS_BY_ROLE } from './terms';

const ROLE_OPTIONS = [
  { id: 'student', label: '受講生・保護者', desc: 'カフェで熊大生などの指導を受けたい方' },
  { id: 'tutor', label: '学生講師', desc: '熊本大学生などの登録講師として指導したい方' },
  { id: 'cafe', label: '提携カフェ店舗', desc: '空き時間の送客・クーポン連携をしたい店舗様' },
];

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // 未ログイン画面のステップ: 'terms' -> 'form' -> 'sent' | 'login'
  const [authStep, setAuthStep] = useState('terms');
  const [selectedRole, setSelectedRole] = useState('student');
  const [agreed, setAgreed] = useState(false);
  const [agreedAt, setAgreedAt] = useState('');

  // 共通＆区分別入力項目
  const [name, setName] = useState('');
  const [furigana, setFurigana] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [area, setArea] = useState('熊本市中央区（黒髪・子飼）');
  // 講師用
  const [university, setUniversity] = useState('');
  const [phone, setPhone] = useState('');
  const [subjects, setSubjects] = useState('英語・数学');
  // 提携カフェ用
  const [cafeName, setCafeName] = useState('');
  const [cafeHours, setCafeHours] = useState('平日 16:00〜20:00');
  const [couponText, setCouponText] = useState('ドリンク100円引き');

  const [cafes, setCafes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [selectedCafeId, setSelectedCafeId] = useState('');
  const [bookingDate, setBookingDate] = useState('2026-12-12');
  const [timeSlot, setTimeSlot] = useState('17:00〜18:00');
  const [bookingSubject, setBookingSubject] = useState('英語・数学');

  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const syncProfileFromUser = async (user) => {
    if (!supabase || !user) return null;
    const meta = user.user_metadata || {};
    const { data: existing } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    const payload = {
      id: user.id,
      email: user.email,
      name: existing?.name || meta.name || user.email?.split('@')[0] || 'ユーザー',
      furigana: existing?.furigana || meta.furigana || '',
      role: existing?.role || meta.role || 'student',
      area: existing?.area || meta.area || '熊本市中央区（黒髪・子飼）',
      university: existing?.university || meta.university || '',
      phone: existing?.phone || meta.phone || '',
      subjects: existing?.subjects || meta.subjects || '英語・数学',
      cafe_name: existing?.cafe_name || meta.cafe_name || '',
      cafe_hours: existing?.cafe_hours || meta.cafe_hours || '',
      coupon_text: existing?.coupon_text || meta.coupon_text || '',
      agreed_at: existing?.agreed_at || meta.agreed_at || new Date().toISOString(),
    };

    await supabase.from('profiles').upsert(payload);
    setProfile(payload);
    return payload;
  };

  const loadPublicData = async () => {
    if (!supabase) return;
    const { data: cafeList } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'cafe')
      .order('created_at', { ascending: false });
    setCafes(cafeList || []);
    if (cafeList && cafeList.length > 0 && !selectedCafeId) {
      setSelectedCafeId(cafeList[0].id);
    }

    const { data: bookingList } = await supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });
    setBookings(bookingList || []);
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const s = data?.session || null;
        setSession(s);
        if (s?.user) {
          await syncProfileFromUser(s.user);
          setMessage('本登録が完了し、スタカフェにログインしました！');
        }
        await loadPublicData();
      } catch (e) {
        setErrorMsg(e.message || '初期化中にエラーが発生しました');
      } finally {
        setLoading(false);
      }
    };

    init();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        await syncProfileFromUser(nextSession.user);
        await loadPublicData();
        setMessage('本登録が完了し、スタカフェにログインしました！');
      } else {
        setProfile(null);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleSelectRole = (roleId) => {
    setSelectedRole(roleId);
    setAgreed(false);
    setErrorMsg('');
  };

  const handleProceedFromTerms = (e) => {
    e.preventDefault();
    if (!agreed) {
      setErrorMsg('選択した区分の利用規約にチェックを入れてください。');
      return;
    }
    setAgreedAt(new Date().toISOString());
    setErrorMsg('');
    setAuthStep('form');
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');
    if (!supabase) {
      setErrorMsg('Supabase環境変数が設定されていません。');
      return;
    }
    setSubmitting(true);

    try {
      const redirectTo = window.location.origin;
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            name: name.trim(),
            furigana: furigana.trim(),
            role: selectedRole,
            area: area.trim(),
            university: selectedRole === 'tutor' ? university.trim() : '',
            phone: selectedRole === 'tutor' ? phone.trim() : '',
            subjects: selectedRole === 'tutor' ? subjects.trim() : '',
            cafe_name: selectedRole === 'cafe' ? (cafeName.trim() || name.trim()) : '',
            cafe_hours: selectedRole === 'cafe' ? cafeHours.trim() : '',
            coupon_text: selectedRole === 'cafe' ? couponText.trim() : '',
            agreed_at: agreedAt || new Date().toISOString(),
          },
        },
      });
      if (error) throw error;

      // メール確認がオフ環境等で即セッションが返った場合もそのまま本登録完了へ進める
      if (data?.session?.user) {
        setSession(data.session);
        await syncProfileFromUser(data.session.user);
        await loadPublicData();
        setMessage('本登録が完了しました！');
      } else {
        setAuthStep('sent');
      }
    } catch (err) {
      setErrorMsg(err.message || '仮登録に失敗しました。入力内容をご確認ください。');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');
    if (!supabase) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      setSession(data.session);
      await syncProfileFromUser(data.user);
      await loadPublicData();
      setMessage('ログインしました。');
    } catch (err) {
      setErrorMsg(err.message || 'ログインに失敗しました。メール認証済みかご確認ください。');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (!supabase || !session) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const { error } = await supabase.from('bookings').insert({
        student_id: session.user.id,
        cafe_id: selectedCafeId || null,
        booking_date: bookingDate,
        time_slot: timeSlot,
        subject: bookingSubject,
        status: '予約確定',
      });
      if (error) throw error;
      await loadPublicData();
      setMessage('カフェ指導の予約を登録しました！');
    } catch (err) {
      setErrorMsg(err.message || '予約の登録に失敗しました。');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setAuthStep('terms');
    setAgreed(false);
    setMessage('');
    setErrorMsg('');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-stone-600 text-sm">
        スタカフェを読み込み中...
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="max-w-lg mx-auto mt-12 p-6 bg-white rounded-2xl border border-amber-300 shadow-sm">
        <h1 className="text-lg font-bold mb-2">Supabase環境変数が未設定です</h1>
        <p className="text-sm text-stone-600 leading-relaxed">
          Netlifyの Environment variables に <code>VITE_SUPABASE_URL</code> と <code>VITE_SUPABASE_ANON_KEY</code> を設定して再デプロイしてください。
        </p>
      </div>
    );
  }

  if (!session || !profile) {
    const activeTerm = TERMS_BY_ROLE[selectedRole];

    return (
      <div className="min-h-screen py-8 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-amber-700">入会金0円・公認提携カフェモデル</p>
              <h1 className="text-2xl font-bold mt-0.5">スタカフェ（STUDYCAFE MATCH）</h1>
            </div>
            {authStep !== 'login' ? (
              <button
                type="button"
                onClick={() => { setAuthStep('login'); setErrorMsg(''); }}
                className="text-xs px-3 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-50"
              >
                ログインへ
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { setAuthStep('terms'); setErrorMsg(''); }}
                className="text-xs px-3 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-50"
              >
                新規登録へ戻る
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {errorMsg}
            </div>
          )}

          {authStep === 'login' && (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <h2 className="text-base font-bold">本登録済みアカウントでログイン</h2>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">メールアドレス</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">パスワード</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-sm font-semibold disabled:opacity-50"
              >
                {submitting ? 'ログイン中...' : 'ログイン'}
              </button>
            </form>
          )}

          {authStep === 'terms' && (
            <form onSubmit={handleProceedFromTerms} className="mt-6 space-y-5">
              <div>
                <p className="text-xs font-semibold text-stone-700 mb-2">
                  1. ご利用区分を選択して専用規約をご確認ください
                </p>
                <div className="grid sm:grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleSelectRole(r.id)}
                      className={`p-3 rounded-xl border text-left transition ${
                        selectedRole === r.id
                          ? 'border-amber-700 bg-amber-50 text-stone-900 ring-1 ring-amber-700'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <div className="text-sm font-bold">{r.label}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5 leading-snug">{r.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border border-stone-200 rounded-xl p-4 bg-stone-50">
                <h2 className="text-sm font-bold text-stone-900">{activeTerm.title}</h2>
                <p className="text-xs text-stone-600 mt-0.5">{activeTerm.summary}</p>
                <div className="mt-3 max-h-56 overflow-y-auto space-y-2 pr-1 text-xs text-stone-700 leading-relaxed bg-white p-3 rounded-lg border border-stone-200">
                  {activeTerm.clauses.map((clause, idx) => (
                    <p key={idx}>{clause}</p>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-stone-300 text-amber-700"
                />
                <span className="text-xs font-medium text-stone-800 leading-relaxed">
                  「{ROLE_OPTIONS.find((r) => r.id === selectedRole)?.label}」向けの利用規約・ルールを確認し、同意して基本情報入力へ進みます。
                </span>
              </label>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-sm font-semibold"
              >
                同意して基本情報の入力へ進む
              </button>
            </form>
          )}

          {authStep === 'form' && (
            <form onSubmit={handleSignupSubmit} className="mt-6 space-y-4">
              <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                <span className="text-xs font-semibold text-amber-900">
                  選択区分：{ROLE_OPTIONS.find((r) => r.id === selectedRole)?.label}（規約同意済み）
                </span>
                <button
                  type="button"
                  onClick={() => setAuthStep('terms')}
                  className="text-xs underline text-amber-800"
                >
                  区分・規約を変更
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    {selectedRole === 'cafe' ? 'ご担当者氏名' : '氏名（フルネーム）'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="例：熊本 太郎"
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">ふりがな</label>
                  <input
                    type="text"
                    value={furigana}
                    onChange={(e) => setFurigana(e.target.value)}
                    placeholder="例：くまもと たろう"
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">活動・希望エリア *</label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="例：熊本市中央区（黒髪・子飼）"
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              {selectedRole === 'tutor' && (
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                  <p className="text-xs font-bold text-stone-800">学生講師 登録項目</p>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">所属大学・学部・学年 *</label>
                    <input
                      type="text"
                      required
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder="例：熊本大学 教育学部 2年"
                      className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm bg-white"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">電話番号（緊急連絡用） *</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="例：090-0000-0000"
                        className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">指導可能科目</label>
                      <input
                        type="text"
                        value={subjects}
                        onChange={(e) => setSubjects(e.target.value)}
                        placeholder="例：英語・数学"
                        className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedRole === 'cafe' && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                  <p className="text-xs font-bold text-stone-800">提携カフェ店舗 登録項目</p>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">店舗名 *</label>
                    <input
                      type="text"
                      required
                      value={cafeName}
                      onChange={(e) => setCafeName(e.target.value)}
                      placeholder="例：黒髪コーヒーラウンジ"
                      className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm bg-white"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">受入可能時間帯</label>
                      <input
                        type="text"
                        value={cafeHours}
                        onChange={(e) => setCafeHours(e.target.value)}
                        className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">提携クーポン特典</label>
                      <input
                        type="text"
                        value={couponText}
                        onChange={(e) => setCouponText(e.target.value)}
                        className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">メールアドレス（本登録URL送信先） *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">パスワード（6文字以上） *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="6文字以上"
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-sm font-semibold disabled:opacity-50"
              >
                {submitting ? '仮登録メール送信中...' : '仮登録して確認メールを送る'}
              </button>
            </form>
          )}

          {authStep === 'sent' && (
            <div className="mt-6 p-5 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
              <h2 className="text-base font-bold text-amber-950">本登録用の確認メールを送信しました</h2>
              <p className="text-xs text-stone-700 leading-relaxed">
                <strong>{email}</strong> 宛に本登録用URLを送信しました。メール内のリンクをクリックすると本登録が完了し、スタカフェのマイページへ進みます。
              </p>
              <p className="text-[11px] text-stone-500">
                ※届かない場合は迷惑メールフォルダをご確認いただくか、Supabase側の Redirect URLs に本サイトのURLが登録されているかご確認ください。
              </p>
              <button
                type="button"
                onClick={() => setAuthStep('login')}
                className="text-xs px-3 py-1.5 rounded-lg bg-white border border-stone-300 hover:bg-stone-50"
              >
                メール認証済みなのでログインへ進む
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-amber-700">
              {ROLE_OPTIONS.find((r) => r.id === profile.role)?.label || profile.role}
            </p>
            <h1 className="text-xl font-bold mt-0.5">{profile.cafe_name || profile.name}</h1>
            <p className="text-xs text-stone-500 mt-0.5">
              {profile.area}
              {profile.university ? ` ／ ${profile.university}` : ''}
              {` ／ ${profile.email}`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 text-xs border border-stone-300 rounded-lg hover:bg-stone-50"
          >
            ログアウト
          </button>
        </div>

        {message && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium p-3.5 rounded-xl">
            {message}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <h2 className="font-bold text-base mb-3">提携カフェ一覧（クーポン連動）</h2>
          {cafes.length === 0 ? (
            <p className="text-xs text-stone-500">
              まだ提携カフェが登録されていません。「提携カフェ店舗」区分で登録するとここに表示されます。
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {cafes.map((c) => (
                <div key={c.id} className="border border-stone-200 rounded-xl p-3.5">
                  <p className="font-bold text-sm">{c.cafe_name || c.name}</p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {c.area} {c.cafe_hours ? `／ ${c.cafe_hours}` : ''}
                  </p>
                  {c.coupon_text && (
                    <span className="inline-block mt-2 text-xs bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full">
                      特典：{c.coupon_text}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <h2 className="font-bold text-base mb-3">カフェ指導の予約</h2>
          <form onSubmit={handleCreateBooking} className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-stone-600 mb-1">提携カフェ</label>
              <select
                value={selectedCafeId}
                onChange={(e) => setSelectedCafeId(e.target.value)}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="">カフェを選択（任意）</option>
                {cafes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.cafe_name || c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-stone-600 mb-1">教科・テーマ</label>
              <input
                type="text"
                value={bookingSubject}
                onChange={(e) => setBookingSubject(e.target.value)}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-stone-600 mb-1">希望日</label>
              <input
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-stone-600 mb-1">時間帯</label>
              <input
                type="text"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-sm font-semibold disabled:opacity-50"
              >
                予約を確定する
              </button>
            </div>
          </form>

          <div className="mt-5 pt-4 border-t border-stone-100">
            <h3 className="text-xs font-semibold text-stone-500 mb-2">登録済みの予約一覧（{bookings.length}件）</h3>
            <ul className="space-y-1.5 text-sm">
              {bookings.map((b) => (
                <li key={b.id} className="flex justify-between bg-stone-50 px-3 py-2 rounded-lg">
                  <span>
                    {b.booking_date}（{b.time_slot}）— {b.subject}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700">{b.status}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
