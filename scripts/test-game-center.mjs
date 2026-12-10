import assert from 'node:assert/strict';
import {test} from 'node:test';
import {blankSave, finish, loadSave, SAVE, shuffle} from '../game-center/engine.mjs';
import {createStudy} from '../game-center/study.mjs';
import {advance, answer, createSession, currentQuestion, farmAction, turnCard} from '../game-center/activities.mjs';
import {originalItems} from '../game-center/stories.mjs';
import {travel} from '../game-center/world.mjs';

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

test('unlock limits are based on XP and quest rewards are applied once', () => {
  const state = blankSave();
  assert.equal(travel(state, 0, 4), 'Mở khi lên cấp 2.');
  state.xp = 100;
  assert.equal(travel(state, 0, 4), '');
  assert.ok(state.visits['銀行']);
  state.quests.first = 0;
  const session = {score: 100, best: 5};
  finish(state, 'run', session);
  const coins = state.coins;
  finish(state, 'run', session);
  assert.equal(state.coins, coins);
  assert.equal(state.quests.first, 'done');
  assert.equal(state.records.run.combo, 5);
});

test('battle spends MP, records SRS, and blocks a repeated answer', () => {
  const ctx = fixture(), s = createSession(ctx, 'battle');
  s.move = 'skill';
  const q = currentQuestion(ctx, s);
  const correct = q.choices.findIndex(c => c.correct);
  assert.equal(answer(ctx, s, correct), true);
  assert.equal(s.mp, 5);
  assert.equal(ctx.records.get(q.item.uid).lastRating, 2);
  answer(ctx, s, correct);
  assert.equal(s.results.length, 1);
  advance(ctx, s);
  assert.equal(s.index, 1);
});

test('office answers route to different authored nodes', () => {
  const ctx = fixture(), s = createSession(ctx, 'office', 'cad');
  const q = currentQuestion(ctx, s);
  answer(ctx, s, q.choices.findIndex(c => !c.correct));
  advance(ctx, s);
  assert.equal(s.node, 'recover');
  assert.equal(s.trust, 2);
  assert.match(currentQuestion(ctx, s).prompt, /Rev.B/);
});

test('memory mismatches require a deliberate flip and matches update learning', () => {
  const ctx = fixture(), s = createSession(ctx, 'memory');
  assert.equal(s.cards.length, 8);
  const mismatch = s.cards.findIndex(card => card.pair !== s.cards[0].pair);
  turnCard(ctx, s, 0);
  turnCard(ctx, s, mismatch);
  turnCard(ctx, s, s.cards.findIndex((card, i) => i !== 0 && card.pair === s.cards[0].pair));
  assert.equal(s.misses, 1);
  assert.equal(s.opened.length, 2);
  assert.equal(s.results[0].ok, false);
});

test('farm waits between growth stages and a missed recall never kills the plant', () => {
  const ctx = fixture(), s = createSession(ctx, 'farm');
  const grade = correct => {
    const q = currentQuestion(ctx, s);
    answer(ctx, s, q.choices.findIndex(c => c.correct === correct));
    advance(ctx, s);
  };
  farmAction(ctx, s, 'seed');
  grade(true);
  assert.equal(ctx.state.plants.length, 1);
  assert.equal(ctx.state.plants[0].stage, 0);
  assert.equal(farmAction(ctx, s, '0'), undefined);
  ctx.state.plants[0].due = 1;
  farmAction(ctx, s, '0');
  grade(false);
  assert.equal(ctx.state.plants[0].stage, 0);
  assert.ok(ctx.state.plants[0].due > Date.now());
  ctx.state.plants[0].due = 1;
  farmAction(ctx, s, '0');
  grade(true);
  assert.equal(ctx.state.plants[0].stage, 1);
  ctx.state.plants[0].due = 1;
  farmAction(ctx, s, '0');
  grade(true);
  assert.equal(ctx.state.harvests, 1);
  assert.equal(ctx.state.plants.length, 0);
});
