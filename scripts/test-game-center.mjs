import assert from 'node:assert/strict';
import {test} from 'node:test';
import {blankSave, games, loadSave, SAVE, shuffle} from '../game-center/engine.mjs';
import {createStudy} from '../game-center/study.mjs';
import {advance, answer, createSession, currentQuestion, turnCard} from '../game-center/activities.mjs';
import {originalItems} from '../game-center/stories.mjs';

function fixture() {
  const records = new Map();
  const recentWrong = 'vocab:N2:改善';
  records.set(recentWrong, {due: Date.now() - 1000, lapses: 3, lastRating: 0});
  const terms = [
    ['改善', 'かいぜん', 'Cải thiện'], ['確認', 'かくにん', 'Xác nhận'], ['提出', 'ていしゅつ', 'Nộp'],
    ['継続', 'けいぞく', 'Tiếp tục'], ['評価', 'ひょうか', 'Đánh giá'], ['確保', 'かくほ', 'Đảm bảo'],
  ];
  const vocabulary = terms.map(([text, reading, meaning]) => ({uid: 'vocab:N2:' + text, level: 'N2', origin: 'vocab', text, reading, meaning}));
  const env = {
    localStorage: {getItem: () => null},
    AURORA_MEMORY: {
      gameCatalog: () => vocabulary,
      gameSchedule: id => records.get(id),
      track: (q, rating) => records.set(q.uid, {lastRating: rating, due: Date.now() + 1000}),
    },
    BJT_STUDIO: {gameItems: () => [], gameVocabulary: () => []},
    N2_PRACTICE: {gameItems: () => []},
  };
  const state = blankSave(), study = createStudy(env, {getElementById: () => null}, originalItems);
  state.settings.track = 'jlpt';
  return {state, study, records, recentWrong, inBeat: () => true};
}

test('restoring a save preserves older fields and supplies defaults', () => {
  const old = {version: 1, xp: 104, city: {x: 4}, settings: {scope: 'review'}, sessions: {battle: {index: 2}}};
  const restored = loadSave({getItem: key => key === SAVE ? JSON.stringify(old) : null});
  assert.equal(restored.xp, 104);
  assert.deepEqual(restored.city, {x: 4, y: 1});
  assert.equal(restored.settings.scope, 'review');
  assert.equal(restored.settings.bjt, 'J2');
  assert.equal(restored.sessions.battle.index, 2);
  assert.deepEqual(Object.keys(games), ['blast', 'memory']);
  assert.deepEqual(shuffle([1, 2, 3], () => 0), [2, 3, 1]);
});

test('study filters schedule and keeps correct choices attached when shuffled', () => {
  const {state, study, recentWrong} = fixture();
  const preview = study.deck(state.settings, 'battle', 4);
  assert.equal(preview[0].item.uid, recentWrong);
  assert.equal(new Set(preview.map(q => q.item.uid)).size, 4);
  for (const q of preview) assert.deepEqual(q.choices.filter(c => c.correct).map(c => c.value), [q.correct]);
  state.settings.scope = 'review';
  assert.deepEqual(study.deck(state.settings, 'battle', 4).map(q => q.item.uid), [recentWrong]);
  state.settings.scope = 'new';
  assert.equal(study.deck(state.settings, 'battle', 6).some(q => q.item.uid === recentWrong), false);
});

test('memory mismatches require a deliberate flip and matches update learning', () => {
  const ctx = fixture();
  ctx.state.settings.matchPairs = 4;
  const s = createSession(ctx, 'memory');
  assert.equal(s.cards.length, 8);
  const mismatch = s.cards.findIndex(card => card.pair !== s.cards[0].pair);
  turnCard(ctx, s, 0);
  turnCard(ctx, s, mismatch);
  turnCard(ctx, s, s.cards.findIndex((card, i) => i !== 0 && card.pair === s.cards[0].pair));
  assert.equal(s.misses, 1);
  assert.equal(s.opened.length, 2);
  assert.equal(s.results[0].ok, false);
});

test('Blast uses the shared study deck and repeats a missed question once', () => {
  const ctx = fixture(), s = createSession(ctx, 'blast');
  assert.equal(s.questions.length, 6);
  const q = currentQuestion(ctx, s), missed = q.choices.findIndex(choice => !choice.correct);
  answer(ctx, s, missed);
  assert.equal(s.questions.length, 7);
  assert.equal(s.retries[q.item.uid], 1);
  assert.equal(ctx.records.get(q.item.uid).lastRating, 0);
  advance(ctx, s);
  assert.equal(s.index, 1);
  assert.deepEqual(s.questions.at(-1).choices.filter(choice => choice.correct).map(choice => choice.value), [q.correct]);
});

test('Match records completion time and accuracy without changing completion state early', () => {
  const ctx = fixture();
  ctx.state.settings.matchPairs = 4;
  const s = createSession(ctx, 'memory');
  for (let pair = 0; pair < s.pairs.length; pair++) {
    const indices = s.cards.map((card, index) => card.pair === pair ? index : -1).filter(index => index >= 0);
    turnCard(ctx, s, indices[0]);
    turnCard(ctx, s, indices[1]);
  }
  assert.equal(s.done, true);
  assert.equal(s.misses, 0);
  assert.equal(ctx.state.records.memory.bestAccuracy, 100);
  assert.ok(ctx.state.records.memory.bestTime >= 0);
});

