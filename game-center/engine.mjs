export const SAVE = 'aurora_game_center_v1';
export const games = {
  blast: ['Blast · Bắn thiên thạch', '☄', 'Ngắm và bắn thiên thạch mang đáp án đúng.', 'Không gian'],
  memory: ['Match · Ghép thẻ', '対', 'Ghép từ Nhật với cách đọc hoặc nghĩa.', 'Khu ôn tập'],
};

export function blankSave() {
  return {
    version: 1, xp: 0, coins: 25, outfit: 'indigo', owned: ['indigo'], equipped: [],
    active: 'hub', sessions: {}, records: {}, skills: {}, visits: {}, completions: {},
    quests: {}, city: {x: 2, y: 1}, plants: [], harvests: 0,
    settings: {track: 'both', jlpt: 'N2', bjt: 'J2', scope: 'all', practice: true, voice: 1, music: .22, pairing: 'reading', matchPairs: 6},
  };
}

const object = value => value && typeof value === 'object' && !Array.isArray(value);
export function loadSave(storage) {
  const fresh = blankSave();
  try {
    const value = JSON.parse(storage.getItem(SAVE));
    if (!object(value) || value.version !== fresh.version) return fresh;
    for (const key of ['sessions', 'records', 'skills', 'visits', 'completions', 'quests', 'city', 'settings']) {
      if (!object(value[key])) delete value[key];
    }
    for (const key of ['owned', 'equipped', 'plants']) if (!Array.isArray(value[key])) delete value[key];
    for (const key of ['xp', 'coins', 'harvests']) if (!Number.isSafeInteger(value[key]) || value[key] < 0) delete value[key];
    return {...fresh, ...value, city: {...fresh.city, ...value.city}, settings: {...fresh.settings, ...value.settings}};
  } catch {
    return fresh;
  }
}

export function shuffle(values, random = Math.random) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index--) {
    const next = Math.floor(random() * (index + 1));
    [copy[index], copy[next]] = [copy[next], copy[index]];
  }
  return copy;
}

export function mark(state, session, question, ok, chosen) {
  const skill = state.skills[question.skill] ||= {correct: 0, total: 0};
  skill.total++;
  if (ok) skill.correct++;
  session.combo = ok ? (session.combo || 0) + 1 : 0;
  session.best = Math.max(session.best || 0, session.combo);
  session.results ||= [];
  session.results.push({uid: question.item.uid, label: question.label, answer: question.correct, chosen, ok});
  session.score = (session.score || 0) + (ok ? 10 + Math.min(session.combo - 1, 5) * 2 : 0);
}

export function finish(state, id, session, success = true) {
  if (session.done) return;
  session.done = true;
  session.success = success;
  const best = state.records[id] ||= {score: 0, combo: 0};
  best.score = Math.max(best.score, session.score || 0);
  best.combo = Math.max(best.combo, session.best || 0);
  if (success) state.completions[id] = (state.completions[id] || 0) + 1;
}
