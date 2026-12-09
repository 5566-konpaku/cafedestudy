// src/App.jsx
import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import * as termsModule from './terms';

const ROLE_OPTIONS = [
  { value: 'student', label: '受講生・保護者' },
  { value: 'tutor', label: '指導講師（大学生・社会人）' },
  { value: 'cafe', label: '提供カフェ店舗' },
];

const AREA_OPTIONS = [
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

const GENERAL_CAFE_OPTIONS = [
  {
    group: '大手カフェチェーン',
    items: [
      'スターバックス コーヒー',
      'コメダ珈琲店',
      'タリーズコーヒー',
      'ドトールコーヒーショップ',
      '星乃珈琲店',
      'サンマルクカフェ',
      '倉式珈琲店',
      'むさしの森珈琲',
    ],
  },
  {
    group: 'ファミリーレストラン',
    items: [
      'ガスト',
      'ジョイフル',
      'サイゼリヤ',
      'ロイヤルホスト',
      'デニーズ',
      'ココス',
      'ジョリーパスタ',
    ],
  },
  {
    group: 'その他',
    items: [
      'その他カフェ・店舗（メッセージで相談）',
      'オンライン指導（Zoom・Google Meet等）',
    ],
  },
];

const SUBJECT_OPTIONS = [
  '英語・数学',
  '国語・社会・理科',
  '中学受験・高校受験対策',
  '大学受験対策（共通テスト・二次）',
  'プログラミング・AI活用',
  '自習サポート・学習習慣づくり',
];

const TIME_SLOT_OPTIONS = [
  '10:00〜11:00',
  '11:00〜12:00',
  '13:00〜14:00',
  '14:00〜15:00',
  '15:00〜16:00',
  '16:00〜17:00',
  '17:00〜18:00',
  '18:00〜19:00',
  '19:00〜20:00',
];

const DEFAULT_TERMS = {
  student: {
    title: '受講生・保護者 利用規約',
    sections: [
      {
        heading: '第1条（サービスの目的）',
        body: 'スタカフェ（STUDYCAFE MATCH）は、学習支援・指導のマッチングおよび学習環境の案内を行うサービスです。',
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
        body: '登録された店舗情報は、スタカフェ上の提携店舗一覧・予約選択欄に表示されます。',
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

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [authStep, setAuthStep] = useState('role_terms');
  const [selectedRole, setSelectedRole] = useState('student');
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [fullName, setFullName] = useState('');
  const [furigana, setFurigana] = useState('');
  const [area, setArea] = useState(AREA_OPTIONS[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [cafes, setCafes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [selectedVenue, setSelectedVenue] = useState('general:スターバックス コーヒー');
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [timeSlot, setTimeSlot] = useState(TIME_SLOT_OPTIONS[6]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      if (currentSession) {
        initializeUserAndData(currentSession.user, true);
      } else {
        setLoading(false);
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
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function initializeUserAndData(user, showWelcome = false) {
    setLoading(true);
    setErrorMsg('');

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
          area: meta.area || AREA_OPTIONS[0],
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
      if (showWelcome) {
        setInfoMsg('本登録が完了し、スタカフェにログインしました！');
      }

      await fetchDashboardData(user.id);
    } catch (err) {
      console.error(err);
      setErrorMsg('データの読み込み中にエラーが発生しました。');
    } finally {
      setLoading(false);
    }
  }

  async function fetchDashboardData(userId) {
    const { data: cafeList } = await supabase
      .from('profiles')
      .select('id, full_name, area')
      .eq('role', 'cafe');
    const fetchedCafes = Array.isArray(cafeList) ? cafeList : [];
    setCafes(fetchedCafes);

    if (fetchedCafes.length > 0) {
      setSelectedVenue(`partner:${fetchedCafes[0].id}`);
    }

    const { data: bookingList } = await supabase
      .from('bookings')
      .select('*')
      .or(`student_id.eq.${userId},tutor_id.eq.${userId},cafe_id.eq.${userId}`)
      .order('booking_date', { ascending: true });
    setBookings(Array.isArray(bookingList) ? bookingList : []);
  }

  function handleProceedToRegister() {
    setErrorMsg('');
    if (!agreedTerms) {
      setErrorMsg('利用規約への同意チェックを入れてください。');
      return;
    }
    setAuthStep('register');
  }

  async function handleSignUp(e) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!fullName.trim()) {
      setErrorMsg('氏名（または店舗名）を入力してください。');
      return;
    }
    if (!area) {
      setErrorMsg('活動・希望エリアを選択してください。');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('パスワードは6文字以上で入力してください。');
      return;
    }

    setSubmitting(true);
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
            area,
            terms_agreed_at: new Date().toISOString(),
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
      } else if (data?.session) {
        setInfoMsg('登録が完了し、ログインしました！');
      } else {
        setAuthStep('check_email');
      }
    } catch (err) {
      setErrorMsg(err?.message || '通信エラーが発生しました。');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorMsg('メールアドレスまたはパスワードが正しくありません。');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'ログイン中にエラーが発生しました。');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setInfoMsg('');
    setErrorMsg('');
    setAuthStep('login');
  }

  async function handleCreateBooking(e) {
    e.preventDefault();
    if (!session?.user) return;
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);

    try {
      const isPartner = selectedVenue.startsWith('partner:');
      const partnerId = isPartner ? selectedVenue.replace('partner:', '') : null;
      const generalName = !isPartner
        ? selectedVenue.replace('general:', '')
        : null;

      const partnerCafe = partnerId
        ? cafes.find((c) => c.id === partnerId)
        : null;

      const venueLabel = partnerCafe
        ? `${partnerCafe.full_name}（提携）`
        : generalName || '未指定';

      const payload = {
        student_id: session.user.id,
        cafe_id: partnerId,
        subject: `${subject} ｜ 希望店舗: ${venueLabel}`,
        booking_date: bookingDate,
        time_slot: timeSlot,
        status: 'pending',
      };

      const { error } = await supabase.from('bookings').insert(payload);
      if (error) {
        setErrorMsg(`予約登録エラー: ${error.message}`);
      } else {
        setInfoMsg(`「${venueLabel}」でのカフェ指導予約を確定しました！`);
        await fetchDashboardData(session.user.id);
      }
    } catch (err) {
      setErrorMsg('予約の送信に失敗しました。');
    } finally {
      setSubmitting(false);
    }
  }

  const currentTerms = resolveTerms(selectedRole);
  const roleLabel =
    ROLE_OPTIONS.find((r) => r.value === (profile?.role || selectedRole))?.label ||
    '受講生・保護者';

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.container}>
          <div style={styles.card}>
            <p style={styles.muted}>読み込み中...</p>
          </div>
        </div>
      </div>
    );
  }

  if (session && profile) {
    return (
      <div style={styles.page}>
        <div style={styles.topBrandBar}>
          <div style={styles.topBrandInner}>
            <span style={styles.topBrandName}>STUDYCAFE MATCH</span>
            <span style={styles.topBrandSub}>スタカフェ</span>
          </div>
        </div>

        <div style={styles.container}>
          <div style={styles.headerCard}>
            <div>
              <span style={styles.badge}>{roleLabel}</span>
              <h1 style={styles.title}>{profile.full_name}</h1>
              <p style={styles.subText}>
                {profile.area} ／ {profile.email}
              </p>
            </div>
            <button onClick={handleLogout} style={styles.outlineBtn}>
              ログアウト
            </button>
          </div>

          {infoMsg && <div style={styles.successBox}>{infoMsg}</div>}
          {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

          <div style={styles.card}>
            <h2 style={styles.sectionTitle}>公認提携カフェ一覧（クーポン連動）</h2>
            {cafes.length === 0 ? (
              <p style={styles.muted}>
                現在、公認提携カフェは順次拡大中です（提携カフェが増えるまでは下の予約フォームからスターバックス・コメダ珈琲店・各種ファミレス等を選択できます）。
              </p>
            ) : (
              <div style={styles.list}>
                {cafes.map((c) => (
                  <div key={c.id} style={styles.listItem}>
                    <strong>{c.full_name}</strong>
                    <span style={styles.muted}>（{c.area}）</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={styles.card}>
            <h2 style={styles.sectionTitle}>カフェ指導の予約</h2>
            <form onSubmit={handleCreateBooking} style={styles.formGrid}>
              <div>
                <label style={styles.label}>利用カフェ・店舗 *</label>
                <select
                  value={selectedVenue}
                  onChange={(e) => setSelectedVenue(e.target.value)}
                  style={styles.input}
                  required
                >
                  {cafes.length > 0 && (
                    <optgroup label="★ 公認提携カフェ（優先）">
                      {cafes.map((c) => (
                        <option key={c.id} value={`partner:${c.id}`}>
                          {c.full_name}（{c.area}）
                        </option>
                      ))}
                    </optgroup>
                  )}

                  {GENERAL_CAFE_OPTIONS.map((grp) => (
                    <optgroup key={grp.group} label={grp.group}>
                      {grp.items.map((shop) => (
                        <option key={shop} value={`general:${shop}`}>
                          {shop}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label style={styles.label}>教科・テーマ</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  style={styles.input}
                >
                  {SUBJECT_OPTIONS.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={styles.label}>希望日</label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>

              <div>
                <label style={styles.label}>時間帯</label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  style={styles.input}
                >
                  {TIME_SLOT_OPTIONS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <button type="submit" disabled={submitting} style={styles.primaryBtn}>
                  {submitting ? '送信中...' : '予約を確定する'}
                </button>
              </div>
            </form>

            <div style={{ marginTop: 20 }}>
              <p style={styles.subTitle}>登録済みの予約一覧（{bookings.length}件）</p>
              {bookings.map((b) => (
                <div key={b.id} style={styles.listItem}>
                  <span>
                    {b.booking_date} {b.time_slot} ｜ {b.subject}
                  </span>
                  <span style={styles.statusTag}>{b.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.topBrandBar}>
        <div style={styles.topBrandInner}>
          <span style={styles.topBrandName}>STUDYCAFE MATCH</span>
          <span style={styles.topBrandSub}>スタカフェ</span>
        </div>
      </div>

      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.topRow}>
            <div>
              <p style={styles.kicker}>入会金0円・公認提携カフェモデル</p>
              <h1 style={styles.brandTitle}>スタカフェ（STUDYCAFE MATCH）</h1>
            </div>
            {authStep !== 'login' ? (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setAuthStep('login');
                }}
                style={styles.outlineBtn}
              >
                ログインへ
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setAuthStep('role_terms');
                }}
                style={styles.outlineBtn}
              >
                新規登録へ
              </button>
            )}
          </div>

          {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}
          {infoMsg && <div style={styles.successBox}>{infoMsg}</div>}

          {authStep === 'role_terms' && (
            <div>
              <p style={styles.label}>1. ご利用区分を選択してください</p>
              <div style={styles.roleTabs}>
                {ROLE_OPTIONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => {
                      setSelectedRole(r.value);
                      setAgreedTerms(false);
                      setErrorMsg('');
                    }}
                    style={
                      selectedRole === r.value ? styles.roleTabActive : styles.roleTab
                    }
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <p style={{ ...styles.label, marginTop: 18 }}>
                2. {currentTerms.title}をご確認のうえ同意してください
              </p>
              <div style={styles.termsBox}>
                {currentTerms.sections.map((sec, idx) => (
                  <div key={idx} style={{ marginBottom: 12 }}>
                    {sec.heading && <strong>{sec.heading}</strong>}
                    <p style={styles.termsText}>{sec.body}</p>
                  </div>
                ))}
              </div>

              <label style={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                />
                <span>上記の「{currentTerms.title}」の内容を確認し、同意します</span>
              </label>

              <button
                type="button"
                onClick={handleProceedToRegister}
                style={{ ...styles.primaryBtn, marginTop: 16, width: '100%' }}
              >
                同意して基本情報入力へ進む
              </button>
            </div>
          )}

          {authStep === 'register' && (
            <form onSubmit={handleSignUp}>
              <div style={styles.selectedRoleBar}>
                <span>
                  選択区分：<strong>{roleLabel}</strong>（規約同意済み）
                </span>
                <button
                  type="button"
                  onClick={() => setAuthStep('role_terms')}
                  style={styles.linkBtn}
                >
                  区分・規約を変更
                </button>
              </div>

              <div style={styles.formGrid}>
                <div>
                  <label style={styles.label}>
                    {selectedRole === 'cafe'
                      ? '店舗名 *'
                      : '氏名（フルネーム） *'}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={
                      selectedRole === 'cafe' ? '例：カフェ黒髪' : '例：矢野賞太'
                    }
                    style={styles.input}
                    required
                  />
                </div>

                <div>
                  <label style={styles.label}>ふりがな</label>
                  <input
                    type="text"
                    value={furigana}
                    onChange={(e) => setFurigana(e.target.value)}
                    placeholder="例：やのしょうた"
                    style={styles.input}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={styles.label}>活動・希望エリア *</label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    style={styles.input}
                    required
                  >
                    {AREA_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={styles.label}>メールアドレス（本登録URL送信先） *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    style={styles.input}
                    required
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={styles.label}>パスワード（6文字以上） *</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6文字以上の半角英数字"
                    style={styles.input}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{ ...styles.primaryBtn, marginTop: 18, width: '100%' }}
              >
                {submitting ? '送信中...' : '仮登録して確認メールを送る'}
              </button>
            </form>
          )}

          {authStep === 'check_email' && (
            <div style={styles.checkEmailBox}>
              <h2 style={styles.sectionTitle}>確認メールを送信しました</h2>
              <p style={styles.termsText}>
                <strong>{email}</strong> 宛に本登録用の確認メールをお送りしました。
                メール内のリンクをクリックすると本登録が完了し、自動でログインします。
              </p>
              <button
                type="button"
                onClick={() => setAuthStep('login')}
                style={{ ...styles.outlineBtn, marginTop: 12 }}
              >
                ログイン画面へ戻る
              </button>
            </div>
          )}

          {authStep === 'login' && (
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: 14 }}>
                <label style={styles.label}>メールアドレス</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>
              <div style={{ marginBottom: 18 }}>
                <label style={styles.label}>パスワード</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                style={{ ...styles.primaryBtn, width: '100%' }}
              >
                {submitting ? 'ログイン中...' : 'ログインする'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#f3f7f5',
    padding: '0 0 32px',
    fontFamily: '"Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif',
    color: '#1e3932',
  },
  topBrandBar: {
    backgroundColor: '#006241',
    color: '#ffffff',
    padding: '14px 16px',
    marginBottom: 20,
    boxShadow: '0 2px 8px rgba(0, 98, 65, 0.18)',
  },
  topBrandInner: {
    maxWidth: 720,
    margin: '0 auto',
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  topBrandName: {
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: '0.08em',
  },
  topBrandSub: {
    fontSize: 12,
    color: '#d4e9e2',
    fontWeight: 'bold',
  },
  container: {
    maxWidth: 720,
    margin: '0 auto',
    padding: '0 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 24,
    border: '1px solid #d4e9e2',
    boxShadow: '0 2px 10px rgba(30, 57, 50, 0.06)',
  },
  headerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 20,
    borderTop: '4px solid #006241',
    borderLeft: '1px solid #d4e9e2',
    borderRight: '1px solid #d4e9e2',
    borderBottom: '1px solid #d4e9e2',
    boxShadow: '0 2px 10px rgba(30, 57, 50, 0.06)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  topRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  kicker: {
    fontSize: 12,
    color: '#00754a',
    fontWeight: 'bold',
    margin: '0 0 4px',
  },
  brandTitle: {
    fontSize: 22,
    margin: 0,
    color: '#1e3932',
  },
  title: {
    fontSize: 22,
    margin: '4px 0',
    color: '#1e3932',
  },
  subText: {
    fontSize: 13,
    color: '#4f6861',
    margin: 0,
  },
  badge: {
    display: 'inline-block',
    fontSize: 12,
    fontWeight: 'bold',
    color: '#006241',
    backgroundColor: '#d4e9e2',
    padding: '3px 12px',
    borderRadius: 999,
  },
  sectionTitle: {
    fontSize: 17,
    margin: '0 0 12px',
    color: '#1e3932',
  },
  subTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    margin: '0 0 8px',
    color: '#1e3932',
  },
  label: {
    display: 'block',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#1e3932',
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 8,
    border: '1px solid #b8d3c9',
    fontSize: 14,
    boxSizing: 'border-box',
    backgroundColor: '#ffffff',
    color: '#1e3932',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: 14,
  },
  primaryBtn: {
    backgroundColor: '#006241',
    color: '#ffffff',
    border: 'none',
    borderRadius: 999,
    padding: '12px 20px',
    fontSize: 14,
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  outlineBtn: {
    backgroundColor: '#ffffff',
    color: '#006241',
    border: '1px solid #006241',
    borderRadius: 999,
    padding: '8px 16px',
    fontSize: 13,
    fontWeight: 'bold',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: '#006241',
    textDecoration: 'underline',
    fontSize: 13,
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  roleTabs: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleTab: {
    flex: 1,
    minWidth: 160,
    padding: '10px 12px',
    borderRadius: 8,
    border: '1px solid #b8d3c9',
    backgroundColor: '#f7faf9',
    color: '#1e3932',
    fontSize: 13,
    cursor: 'pointer',
  },
  roleTabActive: {
    flex: 1,
    minWidth: 160,
    padding: '10px 12px',
    borderRadius: 8,
    border: '2px solid #006241',
    backgroundColor: '#d4e9e2',
    color: '#006241',
    fontWeight: 'bold',
    fontSize: 13,
    cursor: 'pointer',
  },
  termsBox: {
    maxHeight: 210,
    overflowY: 'auto',
    border: '1px solid #cbe0d8',
    borderRadius: 8,
    padding: 14,
    backgroundColor: '#f9fcfa',
    fontSize: 13,
  },
  termsText: {
    margin: '4px 0 0',
    lineHeight: 1.6,
    color: '#2c4740',
  },
  checkboxRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1e3932',
    cursor: 'pointer',
  },
  selectedRoleBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#d4e9e2',
    color: '#1e3932',
    padding: '10px 14px',
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 16,
  },
  errorBox: {
    backgroundColor: '#fdecea',
    color: '#b42318',
    padding: '10px 14px',
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 14,
  },
  successBox: {
    backgroundColor: '#d4e9e2',
    color: '#006241',
    fontWeight: 'bold',
    padding: '10px 14px',
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 14,
  },
  checkEmailBox: {
    backgroundColor: '#f9fcfa',
    border: '1px solid #cbe0d8',
    borderRadius: 10,
    padding: 18,
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  listItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    backgroundColor: '#f7faf9',
    border: '1px solid #e1ede8',
    borderRadius: 8,
    fontSize: 14,
  },
  statusTag: {
    fontSize: 12,
    fontWeight: 'bold',
    padding: '2px 10px',
    borderRadius: 999,
    backgroundColor: '#d4e9e2',
    color: '#006241',
  },
  muted: {
    color: '#5a736c',
    fontSize: 13,
    margin: 0,
  },
};
