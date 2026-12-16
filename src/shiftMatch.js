// 講師登録フォーム(tutor-register.html)の表記を予約アプリ(App.jsx)の判定値へ変換する
const GRADE_MAP = { '小学生':'elementary','中学生':'junior_high','高校生':'high_school','浪人生・高卒認定':'high_school' };
export function normalizeGrades(grades=[]){ return [...new Set(grades.map(g=>GRADE_MAP[g]||g).filter(g=>['elementary','junior_high','high_school'].includes(g)))]; }

const SUBJECT_MAP = {
 '算数':['算数・数学'],'数学（中学）':['算数・数学'],
 '数学I・A':['数学ⅠA・ⅡB・Ⅲ'],'数学II・B・C':['数学ⅠA・ⅡB・Ⅲ'],'数学III':['数学ⅠA・ⅡB・Ⅲ'],
 '英語（小学・中学）':['英語'],'英語（高校・リーディング/リスニング）':['英語'],
 '国語（現代文）':['国語','現代文'],'古文':['古文・漢文'],'漢文':['古文・漢文'],
 '理科（小学・中学）':['理科'],'物理基礎・物理':['物理'],'化学基礎・化学':['化学'],
 '生物基礎・生物':['生物'],'地学基礎・地学':['地学'],
 '社会（小学・中学）':['社会'],'日本史':['日本史'],'世界史':['世界史'],
 '地理':['地理・公民'],'公共・倫理・政治経済':['地理・公民'],
 '情報I':['プログラミング・情報'],'小論文・作文':['小論文・面接対策'],
 '英検対策':['英検・資格対策'],'中学受験対策':['中学受験対策'],'高校受験対策':['高校受験対策'],
 '大学受験（共通テスト・二次）':['大学受験・共通テスト'],'宿題・勉強習慣サポート':['家庭科・実技・宿題サポート'],
};
export function normalizeSubjects(subjects=[]){
  const out=new Set();
  for(const s of subjects){ (SUBJECT_MAP[s]||[s]).forEach(v=>out.add(v)); }
  return [...out];
}

const AREA_MAP = {
 '中央区（黒髪・子飼・熊大周辺）':'chuo_kurokami',
 '中央区（上通・下通・水道町）':'chuo_center',
 '中央区（水前寺・新水前寺）':'chuo_center',
 '東区（健軍・帯山・東バイパス）':'higashi',
 '西区（熊本駅・春日・田崎）':'nishi',
 '南区（平成・田迎・近見）':'kumamoto_minami',
 '北区（武蔵ヶ丘・楠・植木）':'kumamoto_kita',
 '合志市（光の森・須屋）':'kikuchi_koshi',
 '菊陽町（原水・三里木）':'kikuchi_koshi',
 '益城町・嘉島町（イオンモール周辺）':'higashi',
 '宇土市・宇城市（松橋周辺）':'uki_ushiro',
 '大津町・菊池市':'kikuchi_koshi',
 // 'オンライン対応可' は対面エリアではないため除外
};
const KNOWN_AREA_IDS=new Set(Object.values(AREA_MAP).concat(['chuo_kurokami','chuo_center','higashi','nishi','kumamoto_minami','kumamoto_kita','kikuchi_koshi','uki_ushiro']));
export function normalizeAreas(areas=[]){ return [...new Set(areas.map(a=>AREA_MAP[a]||(KNOWN_AREA_IDS.has(a)?a:null)).filter(Boolean))]; }

// public_tutors 1行 + tutor_shifts 行群 -> App.jsx の tutors 形式
export function shiftRowsToMap(shiftRows=[]){
  const availableShifts={};
  for(const s of shiftRows){
    const d=String(s.shift_date).slice(0,10);
    (availableShifts[d] ||= []).push({ id:String(s.id), start:String(s.start_time).slice(0,5), end:String(s.end_time).slice(0,5) });
  }
  for(const d of Object.keys(availableShifts)) availableShifts[d].sort((a,b)=>a.start.localeCompare(b.start));
  return availableShifts;
}
export function mapPublicTutor(row, shiftRows=[]){
  const availableShifts=shiftRowsToMap(shiftRows.filter(r=>String(r.tutor_id)===String(row.id)));
  return { id:String(row.id), name:row.name, university:row.university||'',
    teachableGrades:normalizeGrades(row.grades||[]),
    teachableSubjects:normalizeSubjects(row.subjects||[]),
    activeAreas:normalizeAreas(row.areas||[]),
    gender:row.gender||undefined, bio:row.bio||'', avatarUrl:row.avatar_url||'', verified:true,
    hourlyRate:1500, hourlyRateElementary:1200, hourlyRateJuniorHigh:1500, hourlyRateHighSchool:1800,
    status:row.status||'approved',
    availableShifts, source:'supabase' };
}
