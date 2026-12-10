import {DAY, finish, level, mark, shuffle} from './engine.mjs';
import {alternativePairs, pairTypes, stories} from './stories.mjs';
import {errands} from './world.mjs';

const enemies = [
  ['Kodama', '木', 36, 7], ['Kappa', '水', 46, 9], ['Oni Núi Đỏ', '鬼', 70, 12],
  ['Tengu', '風', 64, 13], ['Yuki-onna', '雪', 76, 14], ['Long thần', '龍', 100, 16],
];
const course = id => stories[id] || [];
const stageOf = state => state.completions.battle || 0;
export const enemy = session => {
  const [name, glyph, hp, attack] = enemies[session.stage % enemies.length];
  const lap = Math.floor(session.stage / enemies.length);
  return {name, glyph, hp: hp + Math.min(64, lap * 12), attack: attack + Math.min(8, lap), boss: session.stage % 3 === 2};
};

const accuracy = (state, key) => {
  const stats = state.skills[key];
  return stats?.total >= 5 ? stats.correct / stats.total : .7;
};

export function createSession(ctx, id, value) {
  const {state, study} = ctx;
  const s = {id, index: 0, combo: 0, best: 0, score: 0, results: [], revealed: false, done: false};
  if (id === 'office' || id === 'detective') {
    const selected = course(id).find(story => story.id === value);
    if (!selected) return null;
    return {...s, story: value, node: 'start', clues: [], transcripts: [], trust: 3};
  }
  if (id === 'errand') {
    const [title, text, options, note] = errands[value];
    const item = {uid: 'town:errand-' + value, text, title, options, answer: 0, kind: 'office', level: 'BJT', origin: 'town', note};
    return {...s, task: value, questions: [study.authored(item)]};
  }
  if (id === 'memory') {
    const kind = state.settings.pairing;
    const pairs = study.pairs(state.settings, kind, Math.min(8, 4 + Math.floor(level(state) / 2)), alternativePairs[kind]);
    if (pairs.length < 2) return null;
    const cards = shuffle(pairs.flatMap(({a, b}, pair) => [{pair, text: a}, {pair, text: b}]));
    return {...s, cards, pairs, opened: [], matched: [], misses: 0, turns: 0};
  }
  if (id === 'farm') return s;
  const counts = {battle: 18, run: 8, tetris: 12, rhythm: 8};
  const limit = counts[id];
  if (!limit) return null;
  const key = id === 'rhythm' ? 'listen' : id === 'tetris' ? 'reading' : 'vocab';
  const questions = study.deck(state.settings, id, limit, new Set(), accuracy(state, key));
  if (!questions.length) return null;
  s.questions = questions;
  if (id === 'battle') {
    s.stage = stageOf(state);
    s.enemyHp = enemy(s).hp;
    s.maxHp = 75 + Math.min(35, level(state) * 4);
    s.hp = s.maxHp;
    s.mp = 8;
    s.move = 'strike';
  }
  if (id === 'run') {
    s.practice = state.settings.practice;
    s.speed = accuracy(state, 'vocab');
    s.hearts = 3;
  }
  if (id === 'tetris') {
    s.column = 2;
    s.stack = [0, 0, 0, 0, 0];
  }
  return s;
}

export function clockLimit(session) {
  if (session.id === 'run') return Math.max(3600, 12000 - session.index * 660 - session.speed * 2300);
  if (session.id === 'tetris') return Math.max(4000, 12500 - session.index * 620);
  return 0;
}

function story(ctx, s) {
  return course(s.id).find(story => story.id === s.story);
}

export function currentQuestion(ctx, s) {
  if (s.id === 'office' || s.id === 'detective') {
    if (s.current) return s.current;
    const written = story(ctx, s);
    const item = s.id === 'office' ? written.nodes[s.node] : written.questions[s.index];
    if (item) s.current = ctx.study.authored(item);
    return s.current;
  }
  return s.questions?.[s.index];
}

function battleAnswer(state, s, ok) {
  const foe = enemy(s), guard = state.equipped.includes('charm') ? 3 : 0;
  const sword = state.equipped.includes('blade') ? 4 : 0;
  const combo = Math.min(s.combo, 5) * 2;
  if (s.move === 'skill') s.mp = Math.max(0, s.mp - 3);
  if (s.move === 'focus') {
    s.mp = Math.max(0, s.mp - 4);
    if (ok) {
      const heal = Math.min(s.maxHp - s.hp, 25);
      s.hp += heal;
      s.feedback = 'Tĩnh tâm · hồi ' + heal + ' HP.';
      return;
    }
  }
  if (s.move === 'guard' && ok) {
    const heal = Math.min(s.maxHp - s.hp, 10);
    s.hp += heal;
    s.mp = Math.min(8, s.mp + 2);
    s.feedback = 'Giữ thế thủ · hồi ' + heal + ' HP và tối đa 2 MP.';
    return;
  }
  if (ok) {
    const hit = (s.move === 'skill' ? 28 : 14) + combo + sword;
    s.enemyHp = Math.max(0, s.enemyHp - hit);
    s.feedback = foe.name + ' mất ' + hit + ' HP.';
    if (s.enemyHp === 0) return;
  }
  const charged = foe.boss && s.index % 3 === 1 ? 7 : 0;
  const received = Math.max(1, foe.attack + charged + (ok ? -4 : 3) - guard - (s.move === 'guard' ? 3 : 0));
  s.hp = Math.max(0, s.hp - received);
  s.feedback = [ok ? s.feedback : '', 'Bạn mất ' + received + ' HP.'].filter(Boolean).join(' ');
}

export function answer(ctx, s, index) {
  if (s.revealed || s.done || s.id === 'detective' && s.clues.length < story(ctx, s).clues.length) return;
  const q = currentQuestion(ctx, s);
  if (!q || index !== -1 && !q.choices[index]) return;
  const chosen = q.choices[index];
  const ok = chosen?.correct === true;
  ctx.study.track(q.item, ok);
  mark(ctx.state, s, q, ok, chosen?.value || 'Hết thời gian');
  s.chosen = index;
  s.revealed = true;
  if (s.id === 'battle') battleAnswer(ctx.state, s, ok);
  if (s.id === 'run') {
    if (!ok && !s.practice) s.hearts--;
    s.feedback = ok ? 'Đã vượt qua cổng.' : 'Vấp chướng ngại vật.';
  }
  if (s.id === 'tetris') {
    if (ok && s.stack[s.column] > 0) s.stack[s.column]--;
    if (!ok) s.stack[s.column]++;
    s.feedback = ok ? 'Khối đã vỡ!' : 'Khối chồng vào cột ' + (s.column + 1) + '.';
  }
  if (s.id === 'office') {
    const order = q.item.options.indexOf(chosen?.value);
    s.trust = Math.max(0, Math.min(5, s.trust + (ok ? 1 : -1)));
    s.feedback = q.item.reasons[order];
    s.next = q.item.next?.[order];
  }
  if (s.id === 'rhythm' && ok && ctx.inBeat()) {
    s.score += 6;
    s.feedback = 'Đúng nhịp · +6 điểm';
  }
  if (s.id === 'farm') {
    const result = s.plant;
    if (ok && result.action === 'seed') {
      const plant = {item: q.item, stage: 0, variety: result.variety, due: Date.now() + DAY};
      ctx.state.plants.push(plant);
      s.feedback = 'Đã gieo. Có thể tưới sau 1 ngày.';
    } else if (ok) {
      const plant = ctx.state.plants[result.index];
      if (plant && result.action === 'water') {
        plant.stage = 1;
        plant.due = Date.now() + 2 * DAY;
        s.feedback = 'Đã tưới. Cây sẽ sẵn sàng thu hoạch sau 2 ngày.';
      }
      if (plant && result.action === 'harvest') {
        ctx.state.harvests++;
        ctx.state.coins += plant.variety === 'plum' ? 22 : 12;
        ctx.state.plants.splice(result.index, 1);
        s.feedback = 'Thu hoạch thành công. Bạn nhận thêm xu.';
      }
    } else if (result.action !== 'seed') {
      ctx.state.plants[result.index].due = Date.now() + 600000;
      s.feedback = 'Cây vẫn khỏe. Bạn có thể ôn lại sau 10 phút.';
    }
  }
  return ok;
}

export function advance(ctx, s) {
  if (!s.revealed || s.done) return;
  const {state} = ctx;
  const correct = s.results.filter(result => result.ok).length;
  switch (s.id) {
    case 'battle':
      if (s.enemyHp <= 0 || s.hp <= 0 || s.index + 1 >= s.questions.length) {
        finish(state, s.id, s, s.enemyHp <= 0);
      }
      break;
    case 'run':
      if (s.hearts <= 0 || s.index + 1 >= s.questions.length) finish(state, s.id, s, s.hearts > 0 && correct > 0);
      break;
    case 'tetris':
      if (s.stack.some(height => height >= 5) || s.index + 1 >= s.questions.length) {
        finish(state, s.id, s, s.stack.every(height => height < 5) && correct > 0);
      }
      break;
    case 'office':
      if (!s.next) finish(state, s.id, s, s.trust >= 3);
      else s.node = s.next;
      break;
    case 'detective':
      if (s.index + 1 >= story(ctx, s).questions.length) finish(state, s.id, s, correct === s.results.length);
      break;
    case 'errand':
      if (correct && state.quests[s.task] !== 'done') {
        state.quests[s.task] = 'done';
        state.coins += 12;
      }
      finish(state, s.id, s, correct > 0);
      break;
    case 'farm':
      finish(state, s.id, s, correct > 0 && s.plant.action === 'harvest');
      s.land = true;
      break;
    default:
      if (s.index + 1 >= s.questions.length) finish(state, s.id, s, correct > 0);
  }
  if (s.done) return;
  s.index++;
  if (s.id === 'battle' && (s.move === 'skill' && s.mp < 3 || s.move === 'focus' && s.mp < 4)) s.move = 'strike';
  s.revealed = false;
  delete s.feedback;
  delete s.current;
  delete s.remaining;
}

export function turnCard(ctx, s, index) {
  if (s.matched.includes(index) || s.opened.includes(index) || s.opened.length === 2 || !s.cards[index]) return;
  s.opened.push(index);
  if (s.opened.length === 1) return;
  const [first, second] = s.opened;
  const left = s.cards[first], right = s.cards[second];
  const pair = s.pairs[left.pair], ok = left.pair === right.pair;
  const skill = pair.item.origin === 'keigo' ? 'keigo' : pair.item.reading === pair.b ? 'reading' : 'vocab';
  ctx.study.track(pair.item, ok);
  mark(ctx.state, s, {item: pair.item, label: pair.a, correct: pair.b, skill}, ok, ok ? pair.b : right.text);
  s.turns++;
  if (ok) {
    s.matched.push(first, second);
    s.opened = [];
    if (s.matched.length === s.cards.length) finish(ctx.state, s.id, s);
  } else {
    s.misses++;
  }
}

export function farmAction(ctx, s, value) {
  if (s.questions && !s.done) return;
  const {state, study} = ctx;
  const capacity = state.owned.includes('plots') ? 6 : 3;
  let q;
  if (value === 'seed') {
    if (state.plants.length >= capacity) return 'Luống đã đầy.';
    const settings = {...state.settings, scope: 'new'};
    q = study.deck(settings, 'farm', 1, new Set(state.plants.map(plant => plant.item.uid)))[0];
    s.plant = {action: 'seed', variety: state.owned.includes('plum') ? 'plum' : 'leaf'};
  } else {
    const index = Number(value), plant = state.plants[index];
    if (!plant || plant.due > Date.now()) return;
    q = study.questionFor(plant.item);
    s.plant = {index, action: plant.stage === 0 ? 'water' : 'harvest'};
  }
  if (!q) return 'Chưa có từ phù hợp. Hãy đổi phạm vi học trong Cài đặt.';
  Object.assign(s, {questions: [q], index: 0, revealed: false, done: false, land: false, results: [], score: 0, combo: 0, best: 0});
  return '';
}

const bar = (name, value, max, style) => '<div class="gc-meter"><small>' + name + ' ' + value + '/' + max +
  '</small><progress class="' + style + '" value="' + value + '" max="' + max + '"></progress></div>';

function battleView(ctx, s) {
  const {button, esc, state} = ctx;
  const e = enemy(s);
  return '<div class="gc-arena"><div class="gc-fighter"><span class="gc-player ' + esc(state.outfit) + '" aria-hidden="true"></span><b>Bạn</b>' +
    bar('HP', s.hp, s.maxHp, 'hp') + bar('MP', s.mp, 8, 'mp') + '</div><div class="gc-fighter"><span class="gc-monster' +
    (s.revealed && s.chosen >= 0 && currentQuestion(ctx, s)?.choices[s.chosen]?.correct ? ' strike' : '') + '" lang="ja">' +
    e.glyph + '</span><b>' + e.name + (e.boss ? ' · Boss' : '') + '</b>' + bar('HP', s.enemyHp, e.hp, 'enemy') +
    '</div></div><p>Màn ' + (s.stage + 1) + ' · Combo ' + s.combo + '</p>' +
    (e.boss && s.index % 3 === 1 ? '<p>Bão đòn sắp tới. Chọn thủ để giảm sát thương.</p>' : '') +
    '<div class="gc-actions">' + [['strike', 'Tấn công', 0], ['guard', 'Thủ · hồi HP/MP', 0], ['skill', 'Kiếm chớp · 3 MP', 3],
      ...(level(state) >= 3 ? [['focus', 'Tĩnh tâm · 4 MP', 4]] : [])].map(([key, label, cost]) =>
      button('move', label, key, s.move === key ? 'primary' : '', s.revealed || s.mp < cost)).join('') + '</div>';
}

function runView(s) {
  const passed = s.revealed && s.results.at(-1)?.ok;
  return '<div class="gc-runway' + (passed ? ' passed' : s.revealed ? ' hit' : '') + '"><i></i><span class="gc-runner" aria-hidden="true">走</span><span class="gc-gate" aria-hidden="true">門</span></div><p>Cổng ' +
    (s.index + 1) + '/' + s.questions.length + ' · ' + (s.practice ? 'Luyện tập không giới hạn giờ' : 'Lượt còn lại ' + s.hearts) +
    ' · Combo ' + s.combo + '</p>' + (s.practice ? '' : '<progress class="gc-countdown" data-clock max="100" value="100"></progress>');
}

function tetrisView(ctx, s) {
  const q = currentQuestion(ctx, s);
  const cells = Array.from({length: 30}, (_, i) => {
    const x = i % 5, y = Math.floor(i / 5);
    const filled = y >= 6 - s.stack[x];
    return '<span class="' + (filled ? 'filled' : '') + '"></span>';
  }).join('');
  return '<div class="gc-tetris" aria-label="Bảng khối rơi"><div class="gc-block-grid">' + cells + '</div>' +
    (!s.revealed ? '<span class="gc-falling" data-falling style="--column:' + s.column + '" lang="ja">' + ctx.esc(q.item.text) + '</span>' : '') +
    '</div><div class="gc-actions">' + ctx.button('column', '← Dịch trái', -1, '', s.revealed) +
    ctx.button('column', 'Dịch phải →', 1, '', s.revealed) + '<span>Combo ' + s.combo + '</span></div>';
}

function cluesView(ctx, s) {
  if (s.id !== 'detective') return '';
  const {button, esc} = ctx;
  return '<div class="gc-clues">' + story(ctx, s).clues.map(([label, text, audio], i) => {
    const open = s.clues.includes(i);
    return '<article class="gc-panel"><b>' + label + '</b><div class="gc-actions">' +
      button('clue', audio ? (open ? '🔊 Nghe lại' : '🔊 Nghe lời khai') : open ? '✓ Đã đọc' : 'Mở tài liệu', i, '', open && !audio) +
      (audio ? button('transcript', 'Xem lời thoại', i) : '') + '</div>' +
      (open && (!audio || s.transcripts.includes(i)) ? '<p lang="ja">' + esc(text) + '</p>' : '') + '</article>';
  }).join('') + '</div>';
}

export function clueAction(ctx, session, i, text) {
  const clue = story(ctx, session)?.clues[i];
  if (!clue) return;
  if (!session.clues.includes(i)) session.clues.push(i);
  if (text && !session.transcripts.includes(i)) session.transcripts.push(i);
  if (clue[2] && !text) ctx.speak(clue[1]);
}

function quizView(ctx, s) {
  const {button, esc} = ctx;
  if (s.id === 'detective' && s.clues.length !== story(ctx, s).clues.length) return '<p>Xem đủ manh mối để mở câu hỏi điều tra.</p>';
  const q = currentQuestion(ctx, s);
  const answerNote = s.revealed
    ? '<div class="gc-feedback ' + (q.choices[s.chosen]?.correct ? 'correct' : 'wrong') + '" role="status"><b>' +
      (q.choices[s.chosen]?.correct ? 'Đúng' : 'Đáp án đúng · ' + esc(q.correct)) + '</b>' +
      (s.feedback ? '<p>' + esc(s.feedback) + '</p>' : '') +
      (q.explanation && q.explanation !== s.feedback ? '<p>' + esc(q.explanation) + '</p>' : '') +
      (q.audio ? '<p lang="ja">' + esc(q.audio) + '</p>' : '') +
      (q.item.reasons?.length > 1 ? '<details><summary>Vì sao các phương án khác chưa phù hợp?</summary><ul>' +
        q.item.options.map((opt, i) => '<li><span lang="ja">' + esc(opt) + '</span> · ' + esc(q.item.reasons[i]) + '</li>').join('') + '</ul></details>' : '') +
      button('next', 'Tiếp tục →', '', 'primary') + '</div>' : '';
  return '<article class="gc-panel gc-question"><small>' + esc(q.instruction || q.item.source || '') + '</small>' +
    (q.visual ? '<p class="gc-passage">' + esc(q.visual) + '</p>' : '') +
    (q.context && q.context !== q.prompt ? '<p class="gc-passage" lang="ja">' + esc(q.context) + '</p>' : '') +
    '<h3>' + esc(q.prompt) + '</h3>' +
    (q.audio ? button('voice', '🔊 Nghe tiếng Nhật') : '') +
    '<div class="gc-options">' + q.choices.map((choice, i) => button('answer', (i + 1) + ' · ' + choice.value, i,
      s.revealed ? choice.correct ? 'correct' : i === s.chosen ? 'wrong' : '' : '', s.revealed)).join('') + '</div>' +
    answerNote + '</article>';
}

function drawMemory(ctx, s) {
  const {button, esc} = ctx;
  return '<p>' + s.matched.length / 2 + '/' + s.pairs.length + ' cặp · ' + s.turns + ' lượt lật · Combo ' + s.combo + '</p>' +
    '<div class="gc-memory">' + s.cards.map((card, i) => {
      const matched = s.matched.includes(i), open = s.opened.includes(i);
      return '<button type="button" aria-label="' + esc(matched || open ? card.text : 'Lật thẻ ' + (i + 1)) +
        '" data-action="card" data-value="' + i + '" class="' + (matched ? 'correct' : open ? 'open' : '') + '"' +
        (matched || open || s.opened.length === 2 ? ' disabled' : '') + '>' + esc(matched || open ? card.text : '裏') + '</button>';
    }).join('') + '</div>' + (s.opened.length === 2 ? '<p role="status">Hai thẻ chưa khớp.</p>' + button('flip', 'Úp lại', '', 'primary') : '');
}

function farmView(ctx, s) {
  if (s.questions && !s.land) return quizView(ctx, s);
  const {state, button, esc} = ctx;
  const capacity = state.owned.includes('plots') ? 6 : 3;
  const until = date => new Date(date).toLocaleString('vi-VN', {dateStyle: 'short', timeStyle: 'short'});
  return '<div class="gc-garden">' + Array.from({length: capacity}, (_, i) => {
    const plant = state.plants[i];
    if (!plant) return '<div class="gc-plot"><b aria-hidden="true">∙</b><small>Đất trống</small></div>';
    const ready = Date.now() >= plant.due;
    return '<div class="gc-plot"><b aria-hidden="true">' + (plant.stage ? '🍃' : '🌱') + '</b><strong lang="ja">' +
      esc(plant.item.text) + '</strong>' + (ready ? button('farm', plant.stage ? 'Thu hoạch' : 'Tưới cây', i) :
        '<small>Ôn từ ' + esc(until(plant.due)) + '</small>') + '</div>';
  }).join('') + '</div><p>Đã thu hoạch ' + state.harvests + (state.owned.includes('lantern') ? ' · 🏮 Vườn đèn đá' : '') +
    '</p><div class="gc-actions">' + button('farm', 'Gieo từ mới', 'seed', 'primary', state.plants.length >= capacity) +
    button('page', 'Cửa hàng', 'shop') + '</div>';
}

function resultView(ctx, s) {
  const {button, esc} = ctx;
  const failures = s.results.filter(r => !r.ok);
  return '<article class="gc-panel"><h3>' + (s.success ? 'Hoàn thành' : 'Kết thúc lượt') + '</h3><p>' +
    (s.results.length - failures.length) + '/' + s.results.length + ' đúng · Combo ' + s.best + ' · ' + s.score +
    ' điểm</p><details ' + (failures.length ? 'open' : '') + '><summary>Kiến thức vừa luyện và lỗi cần ôn</summary><ul>' +
    s.results.map(r => '<li><b>' + (r.ok ? '✓ ' : '✕ ') + esc(r.label) + '</b> · ' + esc(r.answer) +
      (r.ok ? '' : ' · Bạn chọn ' + esc(r.chosen)) + '</li>').join('') + '</ul></details><div class="gc-actions">' +
    button('restart', s.id === 'battle' && s.success ? 'Màn tiếp theo' : 'Chơi lại', s.id, 'primary') +
    button('page', 'Về thành phố', 'life') + '</div></article>';
}

export function activityView(ctx, s) {
  if (s.id === 'farm') return farmView(ctx, s);
  if (s.done) return resultView(ctx, s);
  if (s.id === 'memory') return drawMemory(ctx, s);
  const prefix = {
    battle: () => battleView(ctx, s), run: () => runView(s), tetris: () => tetrisView(ctx, s),
    detective: () => cluesView(ctx, s), office: () => '<p>' + story(ctx, s).role + ' · Tin tưởng ' + s.trust + '/5</p>',
    rhythm: () => '<div class="gc-rhythm"><span data-beat>♪</span><p>Bấm Nghe, rồi chọn đáp án. Trả lời theo nhịp để nhận thêm điểm.</p>' +
      ctx.button('beat', 'Bật / tắt nhịp') + '</div>',
  }[s.id];
  return (prefix ? prefix() : '') + quizView(ctx, s);
}

export function selectionView(ctx, id) {
  const {button, state, esc} = ctx;
  if (course(id).length) return course(id).map(s => '<article class="gc-panel"><h3>' + esc(s.title) +
    '</h3><p>' + (s.role || s.clues.length + ' manh mối') + '</p>' + button('start', 'Bắt đầu', s.id, 'primary') + '</article>').join('');
  if (id === 'memory') return '<label>Loại cặp <select data-setting="pairing">' +
    Object.entries(pairTypes).map(([value, label]) => '<option value="' + value + '"' +
      (state.settings.pairing === value ? ' selected' : '') + '>' + label + '</option>').join('') +
    '</select></label>' + button('start', 'Xáo thẻ và bắt đầu', '', 'primary');
  return '<article class="gc-panel">' + (id === 'run' ? '<label><input type="checkbox" data-setting="practice"' +
    (state.settings.practice ? ' checked' : '') + '> Luyện tập không giới hạn thời gian</label>' : '') +
    '<div class="gc-actions">' + button('start', 'Bắt đầu', '', 'primary') + button('page', 'Chỉnh nội dung', 'settings') + '</div></article>';
}
