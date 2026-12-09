const flashcardResumeKey = 'aurora_flashcard_resume_v1';

function readFlashcardResume() {
  try {
    const data = JSON.parse(localStorage.getItem(flashcardResumeKey));
    if (!data || !Array.isArray(data.ids) || !data.ids.length ||
      !Number.isInteger(data.pos) || data.pos < 0 || data.pos >= data.ids.length ||
      !Array.isArray(data.rated) || !Array.isArray(data.weak) || !Array.isArray(data.done)) return null;
    return data;
  } catch {
    return null;
  }
}

function saveFlashcardResume() {
  if (!s?.opts.resumeConfig) return;
  try {
    localStorage.setItem(flashcardResumeKey, JSON.stringify({
      config: s.opts.resumeConfig, title: s.opts.title, ids: s.queue.map(card => card.id),
      total: s.total, pos: s.pos, flipped: s.flipped, rated: [...s.rated],
      done: [...s.done], weak: [...s.weak.keys()], count: s.count,
    }));
  } catch {}
}

function clearFlashcardResume() {
  if (!s?.opts.resumeConfig) return;
  try { localStorage.removeItem(flashcardResumeKey); } catch {}
}

function restoreFlashcardResume(opts, data) {
  const byId = new Map(opts.cards.map(card => [card.id, card]));
  const queue = data.ids.map(id => byId.get(id));
  if (queue.some(card => !card)) return null;
  return {...data, opts, queue, rated: new Map(data.rated), done: new Set(data.done),
    weak: new Map(data.weak.filter(id => byId.has(id)).map(id => [id, byId.get(id)]))};
}
