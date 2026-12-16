// src/bookingVisibility.js
// 「本人が予約したやつだけが出る」ための表示絞り込み。
// サンプル（デモ）予約は、名前が一致しても表示しない。

export function normalizePersonName(name) {
  return String(name || '').replace(/[\s　]+/g, '').trim();
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isSampleBooking(booking) {
  if (!booking || typeof booking !== 'object') return true;
  if (booking.isDemo || booking.isSample || booking.demo || booking.sample) return true;
  const id = String(booking.id || '').toLowerCase();
  if (
    id.startsWith('demo') ||
    id.startsWith('sample') ||
    id.startsWith('initial') ||
    id.startsWith('bk_demo') ||
    id.startsWith('booking_demo')
  ) {
    return true;
  }
  const pi = String(booking.stripePaymentIntentId || booking.stripe_payment_intent_id || '');
  if (pi.startsWith('pi_demo_')) return true;
  return false;
}

// 予約の所有者判定。
// 優先順位: studentId（Supabase AuthのユーザーID）→ studentEmail →
// 旧データ（ID・メール未保存）のみ氏名一致で救済する。
// ID/メールが保存されている予約は、氏名が同じでも別人の予約として扱う。
export function isOwnStudentBooking(booking, currentUser) {
  if (!currentUser || isSampleBooking(booking)) return false;

  const bookingStudentId = String(booking.studentId ?? booking.student_id ?? '').trim();
  const bookingStudentEmail = normalizeEmail(booking.studentEmail ?? booking.student_email);
  const userId = String(currentUser.id || '').trim();
  const userEmail = normalizeEmail(currentUser.email);

  if (bookingStudentId) return Boolean(userId) && bookingStudentId === userId;
  if (bookingStudentEmail) return Boolean(userEmail) && bookingStudentEmail === userEmail;

  // 旧データ救済: 所有者情報が一切ない予約だけ、氏名一致で本人のものとみなす
  const bookingName = normalizePersonName(booking.studentName ?? booking.student_name);
  const userName = normalizePersonName(currentUser.fullName || currentUser.name);
  return Boolean(bookingName && userName) && bookingName === userName;
}

export function getOwnStudentBookings(bookings, currentUser) {
  if (!Array.isArray(bookings) || !currentUser) return [];
  return bookings.filter((bk) => isOwnStudentBooking(bk, currentUser));
}

// サンプルを除いた実予約だけを残す（講師・カフェ画面用）
export function excludeSampleBookings(bookings) {
  if (!Array.isArray(bookings)) return [];
  return bookings.filter((bk) => !isSampleBooking(bk));
}

// DBから取得した予約で置き換える。以前の実装は初期サンプルとマージしていたため、
// DBが空でもサンプルが残り続けた。ここでは取得結果を正とし、
// ローカルで作成したばかりの自分の予約（DB反映前）だけを引き継ぐ。
export function mergeFetchedBookings(fetched, previous, currentUser) {
  const fetchedList = excludeSampleBookings(fetched);
  const fetchedIds = new Set(fetchedList.map((b) => String(b.id)));
  const localOwn = getOwnStudentBookings(previous, currentUser).filter(
    (b) => !fetchedIds.has(String(b.id))
  );
  return [...localOwn, ...fetchedList];
}
