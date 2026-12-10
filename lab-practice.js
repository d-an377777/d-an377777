const labNavigation = ['exam', 'roadmap', 'review'];
const labLetters = ['A', 'B', 'C', 'D'];
const labNumbers = ['いち', 'に', 'さん', 'よん'];
let labView = 'exam';
let labPart = 0;
let labRun;
let labTimer;

function labHistory() {
  const saved = read('aurora-lab-practice-v1-' + mode, {});
  return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
}

function labTypes() {
  return labGroups[mode].flatMap(([, types]) => types);
}

function labWrong() {
  const history = labHistory();
  return labBank[mode].filter(question => history[question.id]?.last === false);
}

function labCancelAudio() {
  haltAudio();
  el('labAudioStatus').textContent = '';
}

function labShowView(view, focus = true) {
  if (!labNavigation.includes(view)) return;
  if (labView !== view && labRun) labRecordAndFinish();
  labView = view;
  labCancelAudio();
  for (const name of labNavigation) {
    el(name).hidden = name !== view;
    document.querySelector('[data-view="' + name + '"]').setAttribute('aria-pressed', name === view);
  }
  if (focus) {
    el(view).scrollIntoView({block: 'start'});
  }
}

function labMake(tag, label, className) {
  const element = document.createElement(tag);
  element.textContent = label;
  if (className) element.className = className;
  return element;
}

function labDrawMenu() {
  const history = labHistory();
  const questions = labBank[mode];
  const wrong = labWrong().length;
  el('labTitle').textContent = mode === 'bjt' ? 'Luyện BJT J2' : 'Luyện JLPT N2';
  el('labSubtitle').textContent = mode === 'bjt'
    ? 'Tiếng Nhật thương mại qua hội thoại, email và thông báo.'
    : 'Đọc kỹ điều kiện, nhận ra hàm ý và luyện nghe có câu hỏi.';
  el('labIntro').textContent = mode === 'bjt'
    ? 'Chọn phần cần luyện. Mỗi câu có giải thích tiếng Việt sau khi trả lời.'
    : 'Chọn từ vựng và ngữ pháp, đọc hiểu hoặc nghe hiểu. Mỗi câu có giải thích tiếng Việt.';
  el('labMini').textContent = mode === 'bjt' ? 'Kiểm tra nhanh · 9 câu / 12 phút' : 'Kiểm tra nhanh · 6 câu / 8 phút';
  el('labErrors').disabled = !wrong;
  el('labErrors').textContent = 'Làm lại câu sai' + (wrong ? ' · ' + wrong : '');
  const covered = questions.filter(question => history[question.id]?.attempts > 0).length;
  el('labHistory').textContent = covered + '/' + questions.length + ' câu đã luyện';
  const groups = el('labGroups');
  groups.replaceChildren();
  const parts = el('labParts');
  parts.replaceChildren();
  const partNames = mode === 'bjt' ? ['Phần 1 · Nghe', 'Phần 2 · Nghe–đọc', 'Phần 3 · Đọc'] : labGroups[mode].map(([title]) => title);
  for (const [index, name] of partNames.entries()) {
    const tab = labMake('button', name);
    tab.setAttribute('aria-pressed', index === labPart);
    tab.onclick = () => {
      labPart = index;
      labDrawMenu();
      parts.children[index].focus();
    };
    parts.append(tab);
  }
  const [title, types] = labGroups[mode][labPart];
  const card = labMake('article', '', 'skill');
  card.append(labMake('h3', title));
  for (const [id, name] of types) {
    const deck = questions.filter(question => question.category === id);
    const count = deck.filter(question => history[question.id]?.attempts > 0).length;
    const button = labMake('button', name);
    button.append(labMake('small', count + '/' + deck.length + ' câu đã luyện'));
    const progress = document.createElement('progress');
    progress.max = deck.length;
    progress.value = count;
    progress.setAttribute('aria-label', name);
    button.append(progress);
    button.onclick = () => labStart(deck, name);
    card.append(button);
  }
  groups.append(card);
}

function labMenu() {
  clearInterval(labTimer);
  labRun = undefined;
  labCancelAudio();
  el('labMenu').hidden = false;
  el('labSession').hidden = true;
  el('labResult').hidden = true;
  labDrawMenu();
}

function labStart(deck, label, minutes = 0) {
  clearInterval(labTimer);
  if (deck.length === 0) return;
  labShowView('exam');
  labRun = {
    deck, label, index: 0, responses: [],
    deadline: minutes ? Date.now() + minutes * 60000 : 0
  };
  el('labMenu').hidden = true;
  el('labResult').hidden = true;
  el('labSession').hidden = false;
  el('labFinish').hidden = !minutes;
  labDrawQuestion();
  if (minutes) {
    labTick();
    labTimer = setInterval(labTick, 250);
  }
}

function labTick() {
  if (!labRun?.deadline) return;
  const seconds = Math.max(0, Math.ceil((labRun.deadline - Date.now()) / 1000));
  const label = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  if (el('labClock').textContent !== label) el('labClock').textContent = label;
  if (!seconds) labRecordAndFinish();
}

function labReadOptions(question) {
  return mode === 'bjt' && ['scene', 'reply'].includes(question.category);
}

function labDrawQuestion() {
  labCancelAudio();
  const {deck, index, label, deadline} = labRun;
  const item = deck[index];
  const spokenOptions = labReadOptions(item);
  const audio = Boolean(item.audio || spokenOptions);
  labRun.options = shuffle(item.answers);
  el('labMeta').textContent = label + ' · Câu ' + (index + 1) + '/' + deck.length;
  if (!deadline) el('labClock').textContent = '';
  el('labQuestionTitle').textContent = item.title;
  el('labQuestionTitle').focus({preventScroll: true});
  el('labSource').textContent = item.document;
  el('labSource').hidden = !item.document;
  el('labSource').lang = item.category === 'scene' ? 'vi' : 'ja';
  el('labAudio').hidden = !audio;
  el('labPrompt').textContent = item.question;
  el('labPrompt').lang = item.meaningOptions ? 'vi' : 'ja';
  el('labFeedback').hidden = true;
  el('labTranscriptBox').hidden = true;
  el('labTranscriptBox').open = false;
  el('labNext').hidden = true;
  el('labChoices').replaceChildren();
  labRun.options.forEach((answer, optionIndex) => {
    const letter = labLetters[optionIndex];
    const button = labMake('button', spokenOptions ? 'Phương án ' + (optionIndex + 1) : letter + ' · ' + answer);
    if (!spokenOptions) button.lang = item.meaningOptions ? 'vi' : 'ja';
    button.onclick = () => labAnswer(answer);
    el('labChoices').append(button);
  });
}

function labPlay(rate) {
  if (!labRun) return;
  const item = labRun.deck[labRun.index];
  const options = labReadOptions(item)
    ? labRun.options.map((answer, index) => labNumbers[index] + '。' + answer)
    : [];
  const text = [item.audio, item.question, ...options].filter(Boolean).join('。 ');
  speak(text, rate, el('labPlay'), el('labAudioStatus'));
}

function labAnswer(answer) {
  const {deck, index, deadline, responses} = labRun;
  if (deadline && Date.now() >= deadline) return labRecordAndFinish();
  const item = deck[index];
  if (responses[index]) return;
  const correct = answer === item.answers[0];
  responses[index] = {item, answer, correct};
  const history = labHistory();
  const previous = history[item.id] || {attempts: 0, correct: 0};
  history[item.id] = {attempts: previous.attempts + 1, correct: previous.correct + Number(correct), last: correct, updated: Date.now()};
  write('aurora-lab-practice-v1-' + mode, history);
  labCancelAudio();
  if (deadline) return labAdvance();

  Array.from(el('labChoices').children).forEach((button, optionIndex) => {
    const choice = labRun.options[optionIndex];
    button.disabled = true;
    if (choice === item.answers[0]) button.dataset.result = 'correct';
    else if (choice === answer) button.dataset.result = 'wrong';
  });
  el('labFeedback').textContent = (correct ? 'Đúng. ' : 'Đáp án đúng là ' + item.answers[0] + '. ') + item.explanation;
  el('labFeedback').hidden = false;
  const transcript = [item.audio, ...(labReadOptions(item) ? labRun.options : [])].filter(Boolean);
  el('labTranscript').textContent = transcript.join('\n');
  el('labTranscriptBox').hidden = transcript.length === 0;
  el('labNext').textContent = index + 1 === deck.length ? 'Xem kết quả' : 'Câu tiếp';
  el('labNext').hidden = false;
  el('labNext').focus();
}

function labAdvance() {
  if (labRun.index + 1 === labRun.deck.length) return labRecordAndFinish();
  labRun.index++;
  labDrawQuestion();
}

function labRecordAndFinish() {
  if (!labRun) return;
  clearInterval(labTimer);
  labCancelAudio();
  const {responses, deck} = labRun;
  labRun = undefined;
  el('labSession').hidden = true;
  el('labResult').hidden = false;
  const correct = responses.filter(result => result.correct).length;
  el('labResultTitle').textContent = correct + '/' + deck.length + ' câu đúng';
  el('labResultSummary').textContent = 'Đã trả lời ' + responses.length + '/' + deck.length + ' câu. Điểm của bài luyện tính theo số câu đúng.';
  const list = el('labResultList');
  list.replaceChildren();
  for (const {item, answer, correct} of responses) {
    const row = labMake('li', '');
    const detail = labMake('details', '');
    detail.append(labMake('summary', item.title + (correct ? ' · Đúng' : ' · Cần ôn')));
    if (item.document) detail.append(labMake('p', item.document, 'japanese'));
    if (item.audio) {
      const hoisted = labMake('p', item.audio);
      hoisted.lang = 'ja';
      detail.append(hoisted);
    }
    const solutions = labMake('p', item.question + ' — ' + item.answers[0]);
    solutions.lang = item.meaningOptions ? 'vi' : 'ja';
    detail.append(solutions, labMake('p', 'Bạn chọn ' + answer + '. ' + item.explanation));
    row.append(detail);
    list.append(row);
  }
  el('labResultTitle').focus();
}

function labMini() {
  const types = labGroups[mode].flatMap(([, groupTypes]) => groupTypes);
  const set = types.flatMap(([id]) => shuffle(labBank[mode].filter(q => q.category === id)).slice(0, mode === 'bjt' ? 1 : 2));
  labStart(set, 'Kiểm tra nhanh', mode === 'bjt' ? 12 : 8);
}

for (const view of labNavigation) document.querySelector('[data-view="' + view + '"]').onclick = () => labShowView(view);
for (const track of Object.keys(tracks)) el(track).addEventListener('click', () => {
  labPart = 0;
  labMenu();
  labShowView('exam', false);
});
el('labMini').onclick = labMini;
el('labErrors').onclick = () => labStart(labWrong(), 'Ôn câu sai');
el('labBack').onclick = labMenu;
el('labReturn').onclick = labMenu;
el('labPlay').onclick = () => labPlay(1);
el('labSlow').onclick = () => labPlay(.75);
el('labStop').onclick = labCancelAudio;
el('labNext').onclick = labAdvance;
el('labFinish').onclick = labRecordAndFinish;
el('dayDrill').onclick = () => {
  const types = labTypes();
  const [category, name] = types[(day - 1) % types.length];
  const questions = labBank[mode].filter(question => question.category === category);
  const variant = Math.floor((day - 1) / types.length) % questions.length;
  labStart([questions[variant]], 'Ngày ' + day + ' · ' + name);
};
el('openLibrary').onclick = () => el('library').showModal();
for (const button of el('library').querySelectorAll('[data-jump]')) {
  button.onclick = () => {
    const target = button.dataset.jump;
    el('library').close();
    if (target === 'grammar') {
      labShowView('roadmap', false);
      setDay(1);
      el('lessonDetails').open = true;
      el('lessonDetails').scrollIntoView({block: 'center'});
    } else if (target === 'mini') {
      labMini();
    } else if (target === 'exam') {
      labMenu();
      labShowView('exam');
    } else {
      labShowView('review', false);
      el(target).scrollIntoView({block: 'start'});
    }
  };
}
const originalView = {roadmap: 'roadmap', cards: 'review', game: 'review', listening: 'review'};
labShowView(originalView[location.hash.slice(1)] || 'exam', false);
labMenu();
