import {finish, mark, shuffle} from './engine.mjs';
import {alternativePairs, pairTypes} from './stories.mjs';

export function createSession(ctx, id) {
  const {state, study} = ctx;
  if (id === 'memory') {
    const count = Math.max(4, Math.min(12, Number(state.settings.matchPairs) || 6));
    const pairs = study.pairs(state.settings, state.settings.pairing, count,
      alternativePairs[state.settings.pairing]);
    if (pairs.length < 2) return null;
    const cards = shuffle(pairs.flatMap(({a, b}, pair) => [{pair, text: a}, {pair, text: b}]));
    return {id, cards, pairs, index: 0, opened: [], matched: [], misses: 0, turns: 0,
      combo: 0, best: 0, score: 0, results: [], done: false, startedAt: Date.now()};
  }
  if (id !== 'blast') return null;
  const questions = study.deck(state.settings, 'battle', 12);
  if (!questions.length) return null;
  return {id, questions, index: 0, combo: 0, best: 0, score: 0, results: [],
    retries: {}, revealed: false, done: false};
}

export function clockLimit() { return 0; }

export function currentQuestion(_ctx, session) {
  return session?.questions?.[session.index];
}

export function answer(ctx, session, index) {
  if (!session || session.revealed || session.done) return false;
  const question = currentQuestion(ctx, session);
  if (!question || index < 0 || !question.choices[index]) return false;
  const choice = question.choices[index], correct = choice.correct === true;
  ctx.study.track(question.item, correct);
  mark(ctx.state, session, question, correct, choice.value);
  if (!correct && session.id === 'blast' && !session.retries[question.item.uid]) {
    session.retries[question.item.uid] = 1;
    session.questions.push({...question, choices: shuffle(question.choices)});
  }
  session.chosen = index;
  session.revealed = true;
  return correct;
}

export function advance(ctx, session) {
  if (!session?.revealed || session.done) return;
  if (session.index + 1 >= session.questions.length) finish(ctx.state, session.id, session);
  if (session.done) return;
  session.index++;
  session.revealed = false;
  delete session.chosen;
}

export function turnCard(ctx, session, index) {
  if (!session || session.done || session.matched.includes(index) || session.opened.includes(index) ||
      session.opened.length === 2 || !session.cards[index]) return;
  session.opened.push(index);
  if (session.opened.length < 2) return;
  const [first, second] = session.opened;
  const left = session.cards[first], right = session.cards[second];
  const pair = session.pairs[left.pair], correct = left.pair === right.pair;
  const skill = pair.item.origin === 'keigo' ? 'keigo' : pair.item.reading === pair.b ? 'reading' : 'vocab';
  ctx.study.track(pair.item, correct);
  mark(ctx.state, session, {item: pair.item, label: pair.a, correct: pair.b, skill}, correct,
    correct ? pair.b : right.text);
  session.turns++;
  session.elapsedMs = Math.max(0, Date.now() - session.startedAt);
  if (correct) {
    session.mismatch = false;
    session.matched.push(first, second);
    session.opened = [];
    if (session.matched.length === session.cards.length) {
      finish(ctx.state, session.id, session);
      const record = ctx.state.records.memory;
      record.bestTime = Math.min(record.bestTime || Infinity, session.elapsedMs);
      record.bestAccuracy = Math.max(record.bestAccuracy || 0, Math.round(session.pairs.length / session.turns * 100));
    }
  } else {
    session.mismatch = true;
    session.combo = 0;
    session.misses++;
  }
}

function blastView(ctx, session) {
  const {button, esc} = ctx, question = currentQuestion(ctx, session);
  if (!question) return '';
  const selected = question.choices[session.chosen];
  const feedback = session.revealed
    ? '<div class="gc-feedback ' + (selected?.correct ? 'correct' : 'wrong') + '" role="status"><b>' +
      (selected?.correct ? 'Trúng mục tiêu!' : 'Đáp án đúng · ' + esc(question.correct)) + '</b>' +
      (question.explanation ? '<p>' + esc(question.explanation) + '</p>' : '') +
      button('next', 'Tiếp tục →', '', 'primary') + '</div>' : '';
  return '<section class="gc-blast" aria-label="Bắn thiên thạch chọn đáp án"><div class="gc-space-stars" aria-hidden="true"></div>' +
    '<div class="gc-spaceship" aria-hidden="true">🚀</div><div class="gc-meteor-field"><small>' +
    (session.index + 1) + '/' + session.questions.length + ' · Điểm ' + session.score + ' · Combo ×' + session.combo + '</small>' +
    '<h3>' + esc(question.prompt) + '</h3><div class="gc-meteors">' + question.choices.map((choice, i) =>
      button('answer', choice.value, i, session.revealed ? choice.correct ? 'correct' : i === session.chosen ? 'wrong' : '' : '', session.revealed)
    ).join('') + '</div></div>' + feedback + '</section>';
}

function matchView(ctx, session) {
  const {button, esc} = ctx;
  return '<p>' + session.matched.length / 2 + '/' + session.pairs.length + ' cặp · ' + session.turns +
    ' lượt · ' + session.misses + ' lần sai · Combo ×' + session.combo + '</p>' +
    '<div class="gc-memory">' + session.cards.map((card, i) => {
      const matched = session.matched.includes(i), open = session.opened.includes(i);
      return '<button type="button" aria-label="' + esc(matched || open ? card.text : 'Lật thẻ ' + (i + 1)) +
        '" data-action="card" data-value="' + i + '" class="' + (matched ? 'correct' : open ? 'open' + (session.mismatch ? ' wrong' : '') : '') + '"' +
        (matched || open || session.opened.length === 2 ? ' disabled' : '') + '>' + esc(matched || open ? card.text : '裏') + '</button>';
    }).join('') + '</div>' + (session.opened.length === 2
      ? '<p role="status">Hai thẻ chưa khớp. Chọn úp lại để tiếp tục.</p>' + button('flip', 'Úp lại', '', 'primary') : '');
}

function resultView(ctx, session) {
  const {button, esc} = ctx;
  const failures = session.results.filter(result => !result.ok);
  const summary = session.id === 'memory'
    ? session.pairs.length + ' cặp · ' + session.misses + ' lần sai · ' +
      Math.round(session.pairs.length / Math.max(1, session.turns) * 100) + '% chính xác · ' +
      Math.round((session.elapsedMs || 0) / 1000) + ' giây'
    : (session.results.length - failures.length) + '/' + session.results.length + ' đúng · Combo ×' + session.best + ' · ' + session.score + ' điểm';
  return '<article class="gc-panel"><h3>Hoàn thành</h3><p>' + summary + '</p><details ' +
    (failures.length ? 'open' : '') + '><summary>Kiến thức vừa luyện và câu sai cần ôn</summary><ul>' +
    session.results.map(result => '<li><b>' + (result.ok ? '✓ ' : '✕ ') + esc(result.label) + '</b> · ' +
      esc(result.answer) + (result.ok ? '' : ' · Bạn chọn ' + esc(result.chosen))).join('') +
    '</ul></details><div class="gc-actions">' + button('restart', 'Chơi lại', session.id, 'primary') +
    button('page', 'Về hai trò chơi', 'hub') + '</div></article>';
}

export function activityView(ctx, session) {
  if (session.done) return resultView(ctx, session);
  if (session.id === 'memory') return matchView(ctx, session);
  return blastView(ctx, session);
}

export function selectionView(ctx, id) {
  const {button, state} = ctx;
  if (id === 'memory') return '<article class="gc-panel gc-game-setup"><h3>Chọn cặp cần ôn</h3><label>Kiểu ghép <select data-setting="pairing">' +
    Object.entries(pairTypes).map(([value, label]) => '<option value="' + value + '"' +
      (state.settings.pairing === value ? ' selected' : '') + '>' + label + '</option>').join('') +
    '</select></label><label>Số cặp <select data-setting="matchPairs">' +
    [[4, 'Dễ · 4 cặp'], [6, 'Vừa · 6 cặp'], [8, 'Khó · 8 cặp'], [10, 'Nâng cao · 10 cặp'], [12, 'Nâng cao · 12 cặp']].map(([value, label]) =>
      '<option value="' + value + '"' + (Number(state.settings.matchPairs) === value ? ' selected' : '') + '>' + label + '</option>').join('') +
    '</select></label>' + button('start', 'Xáo thẻ và bắt đầu', '', 'primary') + '</article>';
  return '<article class="gc-panel gc-game-setup"><p>Chọn bộ học và phạm vi ở Cài đặt. Câu sai sẽ xuất hiện lại một lần.</p>' +
    button('start', 'Bắt đầu bắn', '', 'primary') + button('page', 'Cài đặt học', 'settings') + '</article>';
}
