import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://vwcrflcehefcsxxpaucq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Zeya_gOBpKz1BLmyDwNhLw_Bk79_ts3";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const LINE_FRIEND_URL = "https://line.me/R/ti/p/@cafedestudy";

const PLANS = [
  {
    id: "weekday_120",
    category: "平日夜集中プラン",
    title: "平日夜集中 120分コース",
    subtitle: "学校の宿題・定期テスト対策・苦手克服",
    durationMinutes: 120,
    basePrice: 4800,
    siblingHalfPrice: 2400,
  },
  {
    id: "weekend_8h",
    category: "週末コンパクトスタディプラン",
    title: "週末2泊3日 指導8時間プラン",
    subtitle: "集中学習＋滞在サポート（熊大生チューター伴走）",
    durationMinutes: 480,
    basePrice: 24000,
    siblingHalfPrice: 12000,
  },
  {
    id: "weekend_10h",
    category: "週末コンパクトスタディプラン",
    title: "週末2泊3日 指導10時間プラン",
    subtitle: "受験・総復習しっかり強化コース",
    durationMinutes: 600,
    basePrice: 29000,
    siblingHalfPrice: 14500,
  },
];

const AREAS = [
  "熊本市中央区（熊大周辺・街なか）",
  "熊本市東区",
  "熊本市北区",
  "熊本市南区",
  "熊本市西区",
  "合志市・菊陽町",
];

export default function App() {
  const [selectedPlanId, setSelectedPlanId] = useState(PLANS[0].id);
  const [siblingCount, setSiblingCount] = useState(1);
  const [selectedArea, setSelectedArea] = useState(AREAS[0]);
  const [selectedDate, setSelectedDate] = useState("");
  const [studentName, setStudentName] = useState("");
  const [guardianContact, setGuardianContact] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [approvedTutors, setApprovedTutors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");

  useEffect(() => {
    const savedTutor = sessionStorage.getItem("selectedTutor");
    if (savedTutor) {
      try {
        setSelectedTutor(JSON.parse(savedTutor));
      } catch (_) {}
    }

    (async () => {
      try {
        const { data, error } = await supabase
          .from("tutors")
          .select("*")
          .eq("status", "approved")
          .order("created_at", { ascending: false });

        if (!error && Array.isArray(data)) {
          setApprovedTutors(data);
          const params = new URLSearchParams(window.location.search);
          const tutorIdParam = params.get("tutorId");
          if (tutorIdParam) {
            const found = data.find((t) => String(t.id) === String(tutorIdParam));
            if (found) {
              setSelectedTutor(found);
              sessionStorage.setItem("selectedTutor", JSON.stringify(found));
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    })();
  }, []);

  const currentPlan = PLANS.find((p) => p.id === selectedPlanId) || PLANS[0];
  const totalPrice =
    siblingCount === 2
      ? currentPlan.basePrice + currentPlan.siblingHalfPrice
      : currentPlan.basePrice;

  async function handleBookingSubmit(e) {
    e.preventDefault();
    setSubmitMessage("");
    setSubmitting(true);

    try {
      const payload = {
        plan_id: currentPlan.id,
        plan_title: currentPlan.title,
        sibling_count: siblingCount,
        total_price: totalPrice,
        area: selectedArea,
        preferred_date: selectedDate || null,
        student_name: studentName,
        guardian_contact: guardianContact,
        notes,
        tutor_id: selectedTutor ? selectedTutor.id : null,
        tutor_name: selectedTutor ? selectedTutor.full_name : null,
        status: "pending",
      };

      const { error } = await supabase.from("bookings").insert([payload]);
      if (error) throw error;

      setSubmitMessage(
        "予約リクエストを送信しました！公式LINEからも空き状況や詳細をご案内できます。"
      );
      setStudentName("");
      setGuardianContact("");
      setNotes("");
    } catch (err) {
      console.error(err);
      setSubmitMessage(`送信に失敗しました：${err.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={styles.page}>
      {/* ヘッダー */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <a href="/" style={styles.brandLink}>
            <span style={styles.brandBadge}>カフェスタ</span>
            <div>
              <div style={styles.brandTitle}>カフェスタ Cafe De Study</div>
              <div style={styles.brandSub}>熊本市・県内のカフェ1対1個別指導</div>
            </div>
          </a>

          <nav style={styles.nav}>
            <a href="#reasons" style={styles.navItem}>選ばれる理由</a>
            <a href="#booking" style={styles.navItem}>プラン・予約</a>
            <a href="/tutors.html" style={styles.navPillLight}>講師一覧を見る</a>
            <a href="/tutor-register.html" style={styles.navPillGold}>講師登録はこちら</a>
          </nav>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main style={styles.container}>
        {/* ヒーロー＆公式LINE案内（LINE送信メッセージ例ボックスは削除済み） */}
        <section style={styles.heroCard} id="reasons">
          <span style={styles.kicker}>OFFICIAL LINE</span>
          <h1 style={styles.heroTitle}>まずは公式LINEからお気軽にご相談ください</h1>
          <p style={styles.heroDesc}>
            友だち追加後、トーク画面から空き状況の確認・無料学習相談・顔写真付き講師の閲覧案内をお受け取りいただけます。
          </p>

          <div style={styles.ctaRow}>
            <a
              href={LINE_FRIEND_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={styles.lineCtaBtn}
            >
              <span style={styles.lineBadge}>24時間受付</span>
              <span>カフェスタ公式LINEを友だち追加</span>
            </a>

            <a href="/tutors.html" style={styles.secondaryBtn}>
              顔写真付き講師一覧を見る →
            </a>

            <a href="/tutor-register.html" style={styles.tutorRegisterBtn}>
              講師登録はこちら
            </a>
          </div>
        </section>

        {/* 予約フォーム */}
        <section style={styles.bookingCard} id="booking">
          <h2 style={styles.sectionTitle}>体験・通常予約フォーム</h2>
          <p style={styles.sectionSub}>
            希望コース・きょうだい割・エリアを入力して予約リクエストを送れます。
          </p>

          {selectedTutor && (
            <div style={styles.selectedTutorBanner}>
              <div>
                <strong>選択中の講師：</strong>
                {selectedTutor.full_name}（{selectedTutor.university} {selectedTutor.faculty}）
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedTutor(null);
                  sessionStorage.removeItem("selectedTutor");
                }}
                style={styles.clearBtn}
              >
                選択解除
              </button>
            </div>
          )}

          <form onSubmit={handleBookingSubmit} style={styles.form}>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>コース・プラン選択</label>
              <select
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                style={styles.input}
              >
                {PLANS.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.title}（1名 ¥{plan.basePrice.toLocaleString()} / 2人目半額 ¥
                    {plan.siblingHalfPrice.toLocaleString()}）
                  </option>
                ))}
              </select>
            </div>

            <div style={styles.twoCol}>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>受講人数（きょうだい割対応）</label>
                <select
                  value={siblingCount}
                  onChange={(e) => setSiblingCount(Number(e.target.value))}
                  style={styles.input}
                >
                  <option value={1}>1名</option>
                  <option value={2}>2名（2人目半額）</option>
                </select>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>希望エリア</label>
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  style={styles.input}
                >
                  {AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={styles.twoCol}>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>ご希望日</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  style={styles.input}
                />
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>お子さまのお名前・学年 *</label>
                <input
                  type="text"
                  required
                  placeholder="例：山田 太郎（中学2年）"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>保護者さまのご連絡先（LINE名または電話・メール） *</label>
              <input
                type="text"
                required
                placeholder="例：公式LINEで送信済み / 090-xxxx-xxxx"
                value={guardianContact}
                onChange={(e) => setGuardianContact(e.target.value)}
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>ご希望の科目・ご相談内容</label>
              <textarea
                rows={3}
                placeholder="例：英語と数学の基礎を固めたい、週末コンパクトスタディプランに興味がある など"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={styles.textarea}
              />
            </div>

            <div style={styles.priceBox}>
              <span>お見積り合計（{siblingCount}名）</span>
              <strong style={styles.priceText}>¥{totalPrice.toLocaleString()}</strong>
            </div>

            <button type="submit" disabled={submitting} style={styles.submitBtn}>
              {submitting ? "送信中..." : "予約リクエストを送信する"}
            </button>

            {submitMessage && <p style={styles.statusMsg}>{submitMessage}</p>}
          </form>
        </section>

        {/* 公開中講師プレビュー */}
        {approvedTutors.length > 0 && (
          <section style={styles.tutorPreviewCard}>
            <div style={styles.previewHeader}>
              <h2 style={styles.sectionTitle}>在籍講師のご紹介</h2>
              <a href="/tutors.html" style={styles.inlineLink}>一覧をすべて見る →</a>
            </div>
            <div style={styles.tutorMiniGrid}>
              {approvedTutors.slice(0, 4).map((t) => (
                <div key={t.id} style={styles.tutorMiniItem}>
                  {t.avatar_url && (
                    <img
                      src={t.avatar_url}
                      alt={t.full_name}
                      style={styles.miniAvatar}
                    />
                  )}
                  <div>
                    <div style={styles.miniName}>{t.full_name}</div>
                    <div style={styles.miniUniv}>
                      {t.university} {t.faculty}（{t.grade}）
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* フッター */}
      <footer style={styles.footer}>
        <div style={styles.footerInner}>
          <div style={styles.footerBrand}>カフェスタ（Cafe De Study）</div>
          <p style={styles.footerAreas}>
            熊本市（中央区・東区・北区・南区・西区）・合志市・菊池市・菊陽町・益城町ほか熊本県内のカフェ1対1個別指導
          </p>
          <div style={styles.footerLinks}>
            <a href="/tutors.html" style={styles.footerLink}>講師一覧</a>
            <a href="/tutor-register.html" style={styles.footerLink}>講師登録はこちら</a>
            <a href="#booking" style={styles.footerLink}>予約フォーム</a>
          </div>
          <div style={styles.copyright}>
            © 2026 カフェスタ（Cafe De Study）All Rights Reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#f4f1e3",
    color: "#262b28",
    fontFamily: "'Noto Sans JP', sans-serif",
  },
  header: {
    backgroundColor: "#faf8ef",
    borderBottom: "1px solid #dfd9c5",
    padding: "14px 16px",
  },
  headerInner: {
    maxWidth: "960px",
    margin: "0 auto",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "12px",
  },
  brandLink: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    textDecoration: "none",
    color: "#1d3d2a",
  },
  brandBadge: {
    backgroundColor: "#234832",
    color: "#ffffff",
    fontWeight: 800,
    fontSize: "0.78rem",
    padding: "6px 8px",
    borderRadius: "8px",
  },
  brandTitle: {
    fontWeight: 800,
    fontSize: "1.05rem",
    color: "#1d3d2a",
  },
  brandSub: {
    fontSize: "0.76rem",
    color: "#555e58",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
  },
  navItem: {
    textDecoration: "none",
    color: "#262b28",
    fontSize: "0.86rem",
    fontWeight: 700,
  },
  navPillLight: {
    textDecoration: "none",
    backgroundColor: "#e6efe9",
    color: "#1d3d2a",
    fontSize: "0.82rem",
    fontWeight: 700,
    padding: "7px 12px",
    borderRadius: "999px",
  },
  navPillGold: {
    textDecoration: "none",
    backgroundColor: "#ffe082",
    color: "#1d3d2a",
    fontSize: "0.82rem",
    fontWeight: 800,
    padding: "7px 12px",
    borderRadius: "999px",
  },
  container: {
    maxWidth: "880px",
    margin: "24px auto",
    padding: "0 16px",
    display: "flex",
    flexDirection: "column",
    gap: "24px",
  },
  heroCard: {
    backgroundColor: "#faf8ef",
    border: "1.5px solid #dfd9c5",
    borderRadius: "20px",
    padding: "24px 20px",
  },
  kicker: {
    display: "inline-block",
    backgroundColor: "#e6efe9",
    color: "#234832",
    fontWeight: 800,
    fontSize: "0.74rem",
    letterSpacing: "0.06em",
    padding: "4px 10px",
    borderRadius: "999px",
  },
  heroTitle: {
    fontSize: "1.4rem",
    fontWeight: 800,
    color: "#1d3d2a",
    marginTop: "10px",
  },
  heroDesc: {
    fontSize: "0.92rem",
    color: "#555e58",
    lineHeight: 1.65,
    marginTop: "8px",
  },
  ctaRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "18px",
    alignItems: "center",
  },
  lineCtaBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: "10px",
    backgroundColor: "#06c755",
    color: "#ffffff",
    textDecoration: "none",
    fontWeight: 800,
    fontSize: "0.95rem",
    padding: "13px 20px",
    borderRadius: "12px",
  },
  lineBadge: {
    backgroundColor: "rgba(0, 0, 0, 0.18)",
    fontSize: "0.74rem",
    padding: "3px 8px",
    borderRadius: "999px",
  },
  secondaryBtn: {
    display: "inline-block",
    textDecoration: "none",
    backgroundColor: "#e6efe9",
    color: "#1d3d2a",
    fontWeight: 700,
    fontSize: "0.88rem",
    padding: "12px 16px",
    borderRadius: "12px",
  },
  tutorRegisterBtn: {
    display: "inline-block",
    textDecoration: "none",
    backgroundColor: "#8b5a2b",
    color: "#ffffff",
    fontWeight: 700,
    fontSize: "0.88rem",
    padding: "12px 16px",
    borderRadius: "12px",
  },
  bookingCard: {
    backgroundColor: "#faf8ef",
    border: "1.5px solid #dfd9c5",
    borderRadius: "20px",
    padding: "24px 20px",
  },
  sectionTitle: {
    fontSize: "1.18rem",
    fontWeight: 800,
    color: "#1d3d2a",
  },
  sectionSub: {
    fontSize: "0.84rem",
    color: "#555e58",
    marginTop: "4px",
  },
  selectedTutorBanner: {
    marginTop: "14px",
    padding: "12px 14px",
    borderRadius: "12px",
    backgroundColor: "#e6efe9",
    color: "#1d3d2a",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    fontSize: "0.88rem",
  },
  clearBtn: {
    border: "1px solid #234832",
    backgroundColor: "#ffffff",
    color: "#234832",
    borderRadius: "8px",
    padding: "5px 10px",
    fontSize: "0.78rem",
    fontWeight: 700,
    cursor: "pointer",
  },
  form: {
    marginTop: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  twoCol: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "12px",
  },
  fieldGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  label: {
    fontSize: "0.84rem",
    fontWeight: 700,
    color: "#1d3d2a",
  },
  input: {
    padding: "10px 12px",
    borderRadius: "10px",
    border: "1.5px solid #dfd9c5",
    backgroundColor: "#ffffff",
    fontSize: "0.9rem",
  },
  textarea: {
    padding: "10px 12px",
    borderRadius: "10px",
    border: "1.5px solid #dfd9c5",
    backgroundColor: "#ffffff",
    fontSize: "0.9rem",
    resize: "vertical",
  },
  priceBox: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 16px",
    borderRadius: "12px",
    backgroundColor: "#f3efe2",
    fontWeight: 700,
  },
  priceText: {
    fontSize: "1.2rem",
    color: "#1d3d2a",
  },
  submitBtn: {
    backgroundColor: "#234832",
    color: "#ffffff",
    border: "none",
    borderRadius: "12px",
    padding: "13px 18px",
    fontSize: "0.95rem",
    fontWeight: 800,
    cursor: "pointer",
  },
  statusMsg: {
    fontSize: "0.88rem",
    fontWeight: 700,
    color: "#1d3d2a",
  },
  tutorPreviewCard: {
    backgroundColor: "#faf8ef",
    border: "1.5px solid #dfd9c5",
    borderRadius: "20px",
    padding: "20px",
  },
  previewHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "14px",
  },
  inlineLink: {
    fontSize: "0.84rem",
    fontWeight: 700,
    color: "#234832",
    textDecoration: "none",
  },
  tutorMiniGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "12px",
  },
  tutorMiniItem: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    backgroundColor: "#ffffff",
    border: "1px solid #dfd9c5",
    borderRadius: "12px",
    padding: "10px",
  },
  miniAvatar: {
    width: "44px",
    height: "44px",
    borderRadius: "50%",
    objectFit: "cover",
  },
  miniName: {
    fontWeight: 800,
    fontSize: "0.9rem",
    color: "#1d3d2a",
  },
  miniUniv: {
    fontSize: "0.76rem",
    color: "#555e58",
  },
  footer: {
    marginTop: "36px",
    backgroundColor: "#173726",
    color: "#ffffff",
    padding: "28px 16px",
  },
  footerInner: {
    maxWidth: "960px",
    margin: "0 auto",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  footerBrand: {
    fontWeight: 800,
    fontSize: "1rem",
  },
  footerAreas: {
    fontSize: "0.8rem",
    color: "#cfe0d6",
  },
  footerLinks: {
    display: "flex",
    flexWrap: "wrap",
    gap: "14px",
    marginTop: "4px",
  },
  footerLink: {
    color: "#ffffff",
    fontSize: "0.82rem",
    textDecoration: "underline",
  },
  copyright: {
    fontSize: "0.76rem",
    color: "#a8bfb1",
    marginTop: "8px",
  },
};
