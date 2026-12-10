export const tracks = ['bjt', 'n2'];
const labels = Object.freeze({
  scene:'Nhận biết bối cảnh', reply:'Lời đáp', listen:'Nghe hiểu',
  context:'Xác định tình huống', document:'Nghe kèm tài liệu', combined:'Nghe–đọc tổng hợp',
  grammar:'Từ vựng & ngữ pháp', vocab:'Từ vựng', expression:'Hiểu cách diễn đạt',
  reading:'Đọc hiểu', language:'Từ vựng & ngữ pháp', other:'Chưa phân loại'
});
const safe = (n, max = 1000000) => Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0;
const bag = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
function read(store, key) {
  try { return JSON.parse(store.getItem(key)); } catch { return null; }
}
function progress(store, track, index, now) {
  const activity = bag(read(store, 'aurora-activity-v1-' + track));
  const history = bag(read(store, 'aurora-lab-practice-v1-' + track));
  const explicitDays = read(store, 'aurora-lab-days-v1-' + track);
  const legacy = read(store, 'aurora-lab-' + track);
  const days = Array.isArray(explicitDays) ? new Set(explicitDays.filter(d => Number.isInteger(d) && d >= 1 && d <= 90)).size : Array.isArray(legacy) ? Math.min(90,new Set(legacy).size) : 0;
  const records = Object.values(bag(read(store, 'aurora-srs-' + track)));
  const categories = new Map();
  let attempts = 0, correct = 0, wrong = 0;
  function add(cat, count, right, lastWrong) {
    count = safe(count); right = safe(right, count);
    if (!count) return;
    attempts += count; correct += right; wrong += Number(lastWrong);
    cat = Object.hasOwn(labels, cat) ? cat : 'other';
    const stat = categories.get(cat) || {category:cat, attempts:0, correct:0, wrong:0};
    stat.attempts += count; stat.correct += right; stat.wrong += Number(lastWrong);
    categories.set(cat, stat);
  }
  for (const [id, x] of Object.entries(history)) if (x) add(index?.[track]?.[id], x.attempts, x.correct, x.last === false);
  const bjt = track === 'bjt' ? bag(read(store, 'nihongo_bjt_studio_v1')) : {};
  const exam = bag(bjt.lastBjtExam);
  const recent = new Map();
  if (Array.isArray(exam.questions)) {
    for (const [i,q] of exam.questions.slice(0,80).entries()) {
      if (!q) continue;
      const cat = q.bjtSection;
      if (!Object.hasOwn(labels, cat)) continue;
      const x = recent.get(cat) || {category:cat, attempts:0, correct:0};
      x.attempts++; x.correct += Number(exam.answers?.[i] === q.answer); recent.set(cat,x);
    }
  }
  const summary = {
    track, days,
    lastDay: Object.keys(activity).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k) && activity[k]?.count > 0).sort().at(-1) || '',
    attempts: safe(attempts), correct: safe(correct), wrong: safe(wrong),
    due: safe(records.filter(r => r?.level > 0 && Number(r.due) <= now).length),
    weak: [...categories.values()].filter(x=>x.category!=='other' && x.attempts>x.correct)
      .sort((a,b)=>b.wrong-a.wrong || a.correct/a.attempts-b.correct/b.attempts || a.category.localeCompare(b.category))
      .slice(0,3).map(({category,...x})=>({category,label:labels[category], attempts:safe(x.attempts),correct:safe(x.correct),wrong:safe(x.wrong)})),
    recentExam: [...recent.values()].map(x=>({category:x.category, label:labels[x.category],attempts:x.attempts,correct:x.correct}))
  };
  if (!summary.lastDay && track === 'bjt') {
    const last = Object.values(bag(bjt.attempts)).reduce((a,x)=>Math.max(a,safeDate(x?.updated)),0);
    if (last) summary.lastDay = new Date(last).toISOString().slice(0,10);
  }
  return summary;
}
const safeDate = n => Number.isFinite(n) && n>0 && n<8640000000000000 ? n : 0;
export function summarize(store, index = {}, now = Date.now()) {
  return tracks.map(track=>progress(store,track,index,now));
}
