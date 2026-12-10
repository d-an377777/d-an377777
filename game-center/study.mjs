import {shuffle} from './engine.mjs';

const bjtLevels = ['J5', 'J4', 'J3', 'J2', 'J1', 'J1+'];
export const skillNames = {
  vocab: 'Từ vựng', reading: 'Cách đọc', kanji: 'Kanji', grammar: 'Ngữ pháp',
  listen: 'Nghe hiểu', comprehension: 'Đọc hiểu', keigo: 'Kính ngữ', office: 'Công sở',
};
const levels = ['N5', 'N4', 'N3', 'N2', 'N1'];
const parse = (doc, id) => JSON.parse(doc.getElementById(id)?.textContent || '[]');
const semantic = value => String(value).normalize('NFKC').trim().toLowerCase();
const skillFor = q => {
  const category = String(q.kind || q.origin || '');
  if (/listen|audio/.test(category)) return 'listen';
  if (/read/.test(category)) return 'comprehension';
  if (/grammar/.test(category)) return 'grammar';
  if (/keigo|honor/.test(category)) return 'keigo';
  if (q.level === 'BJT' && category !== 'vocab') return 'office';
  return 'vocab';
};

function band(item) {
  if (item.options) {
    if (item.bjtSection === 'combined' || item.kind === 'reading') return item.text.length > 170 ? 5 : 4;
    return item.bjtSection === 'scene' ? 1 : 3;
  }
  if (item.origin === 'grammar') return item.text.length > 8 ? 4 : 3;
  const kanjiCount = (item.text.match(/\p{Script=Han}/gu) || []).length;
  if (kanjiCount >= 5 || item.text.length >= 10) return 5;
  if (kanjiCount >= 4 || item.text.length >= 6) return 4;
  if (item.text.length === 1) return 0;
  if (item.text.length === 2) return 1;
  return item.text.length < 5 ? 2 : 3;
}

const read = (window, key) => {
  try {return JSON.parse(window.localStorage.getItem(key)) || {};}
  catch {return {};}
};

export function createStudy(window, document, original, lab = {cards: {}, questions: {}}) {
  const memory = window.AURORA_MEMORY;
  const merged = new Map(), labCards = new Set();
  const legacy = {bjt: read(window, 'aurora-srs-bjt'), n2: read(window, 'aurora-srs-n2')};
  const labAttempts = {bjt: read(window, 'aurora-lab-practice-v1-bjt'), n2: read(window, 'aurora-lab-practice-v1-n2')};
  const schedule = uid => {
    const record = memory.gameSchedule(uid);
    if (!uid.startsWith('vocab:') || !labCards.has(uid)) return record;
    const [, level, ...pieces] = uid.split(':');
    const mode = level === 'BJT' ? 'bjt' : 'n2';
    const previous = legacy[mode][pieces.join(':')];
    if (!previous?.due) return record;
    const interval = [0, 1, 3, 7, 14, 30][previous.level] || 0;
    const updated = previous.updated || previous.due - (interval ? interval * 86400000 : 600000);
    if (record?.updated >= updated) return record;
    return {updated, due: previous.due, interval, lastRating: previous.wrong ? 0 : 2,
      streak: previous.level || 0, reviews: 0, lapses: previous.wrong || 0};
  };
  const add = item => {
    if (!item.uid || !item.text || !(item.meaning || item.options?.[item.answer])) return;
    const previous = merged.get(item.uid);
    merged.set(item.uid, {...previous, ...item, wrongAt: item.wrongAt || previous?.wrongAt});
  };
  for (const q of memory.gameCatalog()) add(q);
  for (const q of window.BJT_STUDIO.gameItems()) add(q);
  for (const q of window.N2_PRACTICE.gameItems()) {
    if (q.id.startsWith('v:')) {
      const uid = 'vocab:N2:' + q.text;
      if (!merged.has(uid)) add({uid, origin: 'vocab', level: 'N2', text: q.text, meaning: q.options[q.answer], note: q.explanation});
    } else add({...q, uid: 'n2extra:' + q.id, origin: 'n2extra', level: 'N2', note: q.explanation});
  }
  for (const word of window.BJT_STUDIO.gameVocabulary()) {
    add({uid: 'vocab:BJT:' + word.kanji, origin: 'vocab', level: 'BJT', text: word.kanji,
      meaning: word.nghia, reading: word.hira, note: [word.example, word.exMeaning].filter(Boolean).join('\n')});
  }
  for (const q of parse(document, 'bjt-grammar-course')) {
    add({uid: 'grammar:BJT:' + q.pattern, origin: 'grammar', level: 'BJT', text: q.pattern,
      meaning: q.meaning, note: [q.form, q.example, q.translation, q.note].join('\n')});
  }
  for (const [mode, cards] of Object.entries(lab.cards)) {
    const level = mode === 'bjt' ? 'BJT' : 'N2';
    for (const [text, reading, meaning, example, translation] of cards) {
      const uid = 'vocab:' + level + ':' + text;
      labCards.add(uid);
      if (!merged.has(uid)) add({uid, origin: 'vocab', level, text, reading, meaning,
        note: [example, translation].filter(Boolean).join('\n')});
    }
    for (const q of lab.questions[mode]) {
      if (q.meaningOptions) continue;
      const attempt = labAttempts[mode][q.id];
      const kind = q.audio ? 'listen' : ['reading', 'document', 'combined', 'scene', 'context'].includes(q.category) ? 'reading' : q.category;
      add({uid: 'lab:' + q.id, id: q.id, origin: 'lab', level, title: q.title,
        text: q.question, doc: q.document, audioText: q.audio, kind,
        options: q.answers, answer: 0, note: q.explanation, source: 'Study Lab · ' + level,
        reviewed: !!attempt?.attempts, wrongAt: attempt?.last === false ? attempt.updated || 1 : 0});
    }
  }
  for (const q of original) add(q);
  const items = [...merged.values()];
  const seen = item => !!schedule(item.uid) || !!item.wrongAt || item.reviewed;
  const matches = (item, settings) => {
    const bjt = item.level === 'BJT';
    if (bjt && settings.track === 'jlpt' || !bjt && settings.track === 'bjt') return false;
    if (bjt && settings.bjt !== 'all' && Math.abs(band(item) - bjtLevels.indexOf(settings.bjt)) > 1) return false;
    if (!bjt && settings.jlpt !== 'all' && item.level !== settings.jlpt) return false;
    if (item.origin === 'notebook' || (!bjt && !levels.includes(item.level))) return false;
    return true;
  };

  function rank(pool, settings, excluded) {
    const now = Date.now();
    return pool.filter(item => !excluded.has(item.uid) &&
      (settings.scope === 'all' || (settings.scope === 'review' ? seen(item) : !seen(item))))
      .map(item => {
        const s = schedule(item.uid);
        const priority = s ? (s.due <= now ? 70 : -15) + Math.min(20, s.lapses * 3 || 0)
          + (s.lastRating === 0 ? 20 : 0) : item.wrongAt ? 90 : 30;
        return {item, priority: priority + Math.random() * 24};
      }).sort((a, b) => b.priority - a.priority).map(row => row.item);
  }

  function authored(item) {
    const correct = item.options[item.answer];
    const unique = new Set([semantic(correct)]);
    const distractors = item.options.filter(value => value && !unique.has(semantic(value)) && unique.add(semantic(value)));
    const choices = shuffle([{value: correct, correct: true}, ...distractors.map(value => ({value, correct: false}))]);
    const audio = item.kind === 'listen' && (item.audioText || item.transcript || item.doc);
    const context = item.doc && item.doc !== audio ? item.doc : item.passage || '';
    return {item, label: item.title || item.text.slice(0, 100), prompt: item.ask || item.text, context,
      visual: item.visual, audio, skill: skillFor(item), choices, correct: item.options[item.answer],
      explanation: item.note || item.explanation};
  }

  function make(item, pool, mode, why = 0) {
    if (item.options) return authored(item);
    const kanji = /\p{Script=Han}/u.test(item.text);
    const read = item.reading && item.reading !== item.text && kanji;
    const field = mode === 'rhythm' || mode === 'farm' ? 'meaning'
      : item.origin === 'grammar' ? (item.note?.includes(item.text) && why > .65 ? 'cloze' : 'meaning')
      : read && (mode === 'tetris' || why > .5) ? 'reading' : 'meaning';
    const clozeLine = field === 'cloze' && item.note.split('\n').find(line => line.includes(item.text) && line.endsWith('。'));
    const actual = field === 'cloze' ? (clozeLine ? 'text' : 'meaning') : field;
    const reverse = mode !== 'rhythm' && mode !== 'farm' && actual === 'meaning' && why < .22;
    const key = reverse ? 'text' : actual;
    const correct = item[key];
    const used = new Set([semantic(correct)]);
    const candidates = shuffle(pool.filter(q => q.level === item.level && q.origin === item.origin))
      .filter(q => q[key] && !used.has(semantic(q[key])) && used.add(semantic(q[key]))).slice(0, 3);
    if (candidates.length < 2) return null;
    const label = mode === 'rhythm' ? 'Nghe và chọn nghĩa' : key === 'reading' ? 'Chọn cách đọc'
      : clozeLine ? 'Điền mẫu ngữ pháp' : reverse ? 'Chọn cách nói tiếng Nhật' : 'Chọn nghĩa';
    return {item, label: item.text, prompt: mode === 'rhythm' ? label : clozeLine
      ? clozeLine.replace(item.text, '＿＿＿') : reverse ? item.meaning : item.text,
      instruction: label, audio: mode === 'rhythm' ? item.text : '',
      skill: mode === 'rhythm' ? 'listen' : key === 'reading' ? (mode === 'battle' && kanji ? 'kanji' : 'reading') : skillFor(item),
      choices: shuffle([{value: correct, correct: true}, ...candidates.map(q => ({value: q[key], correct: false}))]),
      correct, explanation: [item.text, item.reading, item.meaning, item.note].filter(Boolean).join(' · ')};
  }

  function deck(settings, mode, count, excluded = new Set(), accuracy = .7) {
    const pool = items.filter(item => matches(item, settings));
    const vocab = pool.filter(item => item.origin === 'vocab');
    const difficulty = accuracy < .55 ? .25 : accuracy > .8 ? .82 : .57;
    const eligible = mode === 'tetris' || mode === 'farm' ? vocab : mode === 'rhythm'
      ? pool.filter(q => q.kind === 'listen' && (q.doc || q.audioText) || q.origin === 'vocab')
      : mode === 'battle' ? pool.filter(q => ['vocab', 'grammar'].includes(q.origin)) : pool;
    const questions = [];
    const unique = new Set();
    const ranked = rank(eligible, settings, excluded);
    if (settings.track === 'both') {
      const commercial = ranked.filter(q => q.level === 'BJT');
      const general = ranked.filter(q => q.level !== 'BJT');
      ranked.length = 0;
      for (let i = 0, bjt = 0, jlpt = 0; bjt < commercial.length || jlpt < general.length; i++) {
        const chooseBjt = jlpt >= general.length || i % 3 !== 2 && bjt < commercial.length;
        ranked.push(chooseBjt ? commercial[bjt++] : general[jlpt++]);
      }
    }
    for (const item of ranked) {
      const token = semantic(item.text) + '|' + semantic(item.meaning || item.options?.[item.answer]);
      if (unique.has(token)) continue;
      const q = make(item, pool, mode, Math.random() * difficulty + difficulty * .25);
      if (!q) continue;
      unique.add(token);
      questions.push(q);
      if (questions.length >= count) break;
    }
    return questions;
  }

  function pairs(settings, kind, count, alternatives) {
    const pool = items.filter(q => matches(q, settings));
    const candidates = kind === 'reading' || kind === 'meaning'
      ? pool.filter(q => q.origin === 'vocab').map(q => ({item: q, a: q.text, b: q[kind]}))
      : alternatives.filter(q => matches(q.item, settings) &&
        (settings.scope === 'all' || (settings.scope === 'review' ? seen(q.item) : !seen(q.item))));
    const ordered = kind === 'meaning' || kind === 'reading'
      ? rank(candidates.map(q => q.item), settings, new Set()).map(item => ({item, a: item.text, b: item[kind]}))
      : shuffle(candidates);
    const used = new Set(), selected = [];
    for (const q of ordered) {
      const a = semantic(q.a), b = semantic(q.b);
      if (!a || !b || a === b || used.has(a) || used.has(b)) continue;
      used.add(a);
      used.add(b);
      selected.push(q);
      if (selected.length >= count) break;
    }
    return selected;
  }
  return {deck, pairs, authored, make, seen, schedule, track: (item, ok) => memory.track({...item, schedule: schedule(item.uid)}, ok ? 2 : 0),
    questionFor: item => make(item, items, 'farm'), size: items.length};
}
