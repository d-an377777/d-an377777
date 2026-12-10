export const SAVE = 'aurora_game_center_v1';
export const DAY = 86400000;
export const games = {
  life: ['Japan Life RPG', '町', 'Đi bộ, gặp người dân và nhận nhiệm vụ.', 'Thành phố'],
  battle: ['Kanji Battle', '剣', 'Dùng kiến thức để đánh quái theo lượt.', 'Đấu trường'],
  office: ['Japanese Office Simulator', '社', 'Xử lý tình huống công sở Nhật.', 'Công ty'],
  run: ['Nihongo Run', '走', 'Vượt cổng từ vựng và ngữ pháp.', 'Nhà ga'],
  detective: ['Japanese Detective', '探', 'Đọc hồ sơ, nghe lời khai và suy luận.', 'Văn phòng điều tra'],
  tetris: ['Kanji Tetris', '落', 'Ghép cách đọc hoặc nghĩa để phá khối rơi.', 'Khu giải trí'],
  rhythm: ['Nihongo Rhythm', '音', 'Nghe tiếng Nhật và trả lời theo nhịp.', 'Khu giải trí'],
  memory: ['Memory Match', '対', 'Lật và ghép những cặp từ liên quan.', 'Khu giải trí'],
  farm: ['Nihongo Farm', '畑', 'Gieo từ mới, ôn tập và thu hoạch.', 'Nhà riêng'],
};

export const outfits = {indigo: ['Chàm', 0], coral: ['Đỏ san hô', 35], jade: ['Xanh ngọc', 55]};
export const shop = {
  charm: ['Bùa đỡ đòn', 40, 'Giảm 3 sát thương nhận vào trong Kanji Battle.'],
  blade: ['Kiếm tre', 65, 'Tăng 4 sát thương trong Kanji Battle.'],
  plots: ['Luống đất mới', 50, 'Mở thêm 3 ô gieo trồng.'],
  lantern: ['Đèn đá', 25, 'Thêm đèn vào khu vườn của bạn.'],
  plum: ['Cây mơ', 35, 'Mở giống cây mơ có giá thu hoạch cao hơn.'],
};
export const quests = {
  first: ['Chuyến đi đầu tiên', 'Ghé nhà ga và hoàn thành một lượt Nihongo Run.', 'run', 1, 25],
  shift: ['Ngày đầu nhận việc', 'Hoàn thành một ca mô phỏng tại công ty.', 'office', 1, 35],
  patrol: ['Chuyện trong phố', 'Giải quyết một vụ điều tra.', 'detective', 1, 40],
  garden: ['Vụ mùa đầu tiên', 'Thu hoạch một cây trong vườn.', 'farm', 1, 30],
  arena: ['Người bảo vệ thành phố', 'Thắng hai trận tại đấu trường.', 'battle', 2, 50],
};

export function blankSave() {
  return {
    version: 1, xp: 0, coins: 25, outfit: 'indigo', owned: ['indigo'], equipped: [],
    active: 'hub', sessions: {}, records: {}, skills: {}, visits: {}, completions: {},
    quests: {}, city: {x: 2, y: 1}, plants: [], harvests: 0,
    settings: {track: 'both', jlpt: 'N2', bjt: 'J2', scope: 'all', practice: true, voice: 1, music: .22, pairing: 'reading'},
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

export const level = state => 1 + Math.floor(state.xp / 100);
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
  if (ok) {
    state.xp += 8;
    state.coins += 2;
  }
}

export function finish(state, id, session, success = true) {
  if (session.done) return;
  session.done = true;
  session.success = success;
  const best = state.records[id] ||= {score: 0, combo: 0};
  best.score = Math.max(best.score, session.score || 0);
  best.combo = Math.max(best.combo, session.best || 0);
  if (!success) return;
  state.completions[id] = (state.completions[id] || 0) + 1;
  state.xp += 15;
  state.coins += 8;
  for (const [key, [, , game, target, reward]] of Object.entries(quests)) {
    if (id !== game || typeof state.quests[key] !== 'number') continue;
    if (++state.quests[key] >= target) {
      state.quests[key] = 'done';
      state.coins += reward;
      state.xp += 20;
    }
  }
}
