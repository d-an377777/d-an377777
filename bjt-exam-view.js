const examSections = [
  ['scene', 'Nhận biết bối cảnh', 5, 'Nhìn tình huống trước, xác định người và hành động rồi nghe bốn lựa chọn.'],
  ['reply', 'Chọn phát ngôn', 10, 'Xác định ai nói với ai và mức lịch sự trước khi chọn.'],
  ['listen', 'Nghe tổng hợp', 10, 'Ghi người phụ trách, thời hạn và quyết định cuối.'],
  ['context', 'Xác định tình huống', 5, 'Ghép dấu hiệu trong tài liệu với chủ đề cuộc trao đổi.'],
  ['document', 'Nghe kèm tài liệu', 10, 'Xem đơn vị, điều kiện và thứ tự ưu tiên trước khi đối chiếu lời nói.'],
  ['combined', 'Nghe–đọc tổng hợp', 10, 'Đánh dấu thông tin mới thay thế dữ liệu cũ.'],
  ['language', 'Từ vựng và ngữ pháp', 10, 'Kiểm tra cách nối và sắc thái với cả câu.'],
  ['expression', 'Hiểu cách diễn đạt', 10, 'Xác định chủ thể và quan hệ trong hay ngoài công ty.'],
  ['reading', 'Đọc tổng hợp', 10, 'Tìm điều kiện, ngoại lệ và mốc thời gian trong văn bản.'],
];
const examParts = [['Nghe hiểu', 45], ['Nghe–đọc', 30], ['Đọc hiểu', 30]];
let examResult = null;

function bjtExamSection(q) {
  if (q.bjtSection) return q.bjtSection;
  if (q.kind === 'listen') return q.spoken ? 'reply' : 'listen';
  if (q.kind === 'choudoku') return /^w(?:[1-9]|10)$/.test(q.id) ? 'document' : 'combined';
  return {pattern:'language', keigo:'expression', read:'reading'}[q.kind];
}

function bjtExamDeck(diagnostic) {
  return examSections.flatMap(([section, , size]) =>
    shuffle(bank.filter(q => bjtExamSection(q) === section)).slice(0, diagnostic ? 2 : size)
      .map(q => optionShuffle({...q, bjtSection: section})));
}

function bjtExamRange(run) {
  const width = run.diagnostic ? 6 : [25, 25, 30][run.part];
  const first = run.diagnostic ? run.part * 6 : [0, 25, 50][run.part];
  return {first, last: first + width - 1};
}

function bjtExamStart(diagnostic) {
  const previous = S.bjtExam?.diagnostic;
  if (S.bjtExam && previous !== diagnostic && !confirm('Bắt đầu phiên mới và thay phiên BJT đang làm?')) return;
  if (!S.bjtExam || previous !== diagnostic) {
    const questions = bjtExamDeck(diagnostic);
    if (questions.length !== (diagnostic ? 18 : 80)) {
      toast('Ngân hàng chưa đủ câu cho chế độ này.');
      return;
    }
    S.bjtExam = {diagnostic, questions, answers: {}, heard: {}, part: 0, index: 0,
      deadline: diagnostic ? null : Date.now() + examParts[0][1] * 60000};
    save();
  }
  examResult = null;
  bjtExamView();
}

function bjtExamStopPart() {
  const run = S.bjtExam;
  if (!run) return;
  window.speechSynthesis?.cancel();
  if (run.part < 2) {
    run.part++;
    run.index = bjtExamRange(run).first;
    run.deadline = run.diagnostic ? null : Date.now() + examParts[run.part][1] * 60000;
    save();
  } else {
    for (const [index, q] of run.questions.entries()) {
      const attempt = S.attempts[q.id] || {total: 0, right: 0};
      const correct = run.answers[index] === q.answer;
      S.attempts[q.id] = {...attempt, total: attempt.total + 1,
        right: attempt.right + Number(correct), last: correct, updated: Date.now()};
    }
    examResult = run;
    S.lastBjtExam = run;
    S.bjtExam = null;
    save();
  }
  if (tab === 'examCenter' && !$('bjtApp').hidden) bjtExamView();
}

function bjtExamClock(run) {
  const seconds = Math.max(0, Math.ceil((run.deadline - Date.now()) / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function bjtExamPlay(run, q) {
  if (run.deadline && run.deadline <= Date.now()) return;
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') {
    toast('Thiết bị chưa hỗ trợ giọng đọc tiếng Nhật.');
    return;
  }
  const index = run.index;
  if (!run.diagnostic && run.heard[index]) return;
  const clean = q.text.replace(/(?:^|\n)[^\s：。！？]{1,8}：/g, ' ');
  const text = q.spoken ? spokenText(q) : clean + '。 ' + q.ask;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.rate = run.diagnostic ? (S.audio.rate || .9) : 1;
  const voice = voices.find(v => v.name === S.audio.voice) || voices[0];
  if (voice) utterance.voice = voice;
  run.heard[index] = true;
  save();
  if (!run.diagnostic) $('bjtExamPlay').disabled = true;
  utterance.onerror = event => {
    if (event.error === 'interrupted' || event.error === 'canceled') return;
    delete run.heard[index];
    save();
    if (run === S.bjtExam && index === run.index && $('bjtExamPlay')) $('bjtExamPlay').disabled = false;
    toast('Không phát được âm thanh. Kiểm tra giọng Nhật của thiết bị rồi thử lại.');
  };
  window.speechSynthesis.speak(utterance);
}

function bjtExamQuestion(run) {
  if (run.deadline && run.deadline <= Date.now()) {
    bjtExamStopPart();
    return;
  }
  const {first, last} = bjtExamRange(run);
  const q = run.questions[run.index];
  const reading = run.part === 2;
  const answer = run.answers[run.index];
  const nav = run.questions.slice(first, last + 1).map((_, offset) => {
    const n = first + offset;
    return `<button type="button" data-exam-index="${n}" aria-current="${n === run.index ? 'step' : 'false'}" aria-label="Câu ${n + 1}${run.answers[n] === undefined ? '' : ', đã trả lời'}">${n + 1}${run.answers[n] === undefined ? '' : ' ✓'}</button>`;
  }).join('');
  $('bjtMain').innerHTML = `
    <div class="row spread"><h2>Phần ${run.part + 1} · ${examParts[run.part][0]}</h2>
    ${run.deadline ? `<strong id="bjtExamClock" role="timer">${bjtExamClock(run)}</strong>` : ''}</div>
    <p class="muted">Câu ${run.index + 1}/${run.questions.length} · ${examSections.find(([key]) => key === q.bjtSection)[1]}</p>
    <div class="row space" aria-label="Các câu trong phần này">${nav}</div>
    <article class="card space">
      ${q.visual ? `<p aria-hidden="true" style="font-size:clamp(24px,8vw,48px)">${esc(q.visual)}</p>` : ''}
      ${q.doc ? `<p class="jp bjt-doc" lang="${q.visual ? 'vi' : 'ja'}" style="white-space:pre-line">${esc(q.doc)}</p>` : ''}
      ${reading ? `<p class="jp" lang="ja">${esc(q.text)}</p><p class="jp" lang="ja">${esc(q.ask)}</p>`
        : `<button type="button" class="primary" id="bjtExamPlay" ${run.heard[run.index] && !run.diagnostic ? 'disabled' : ''}>${run.heard[run.index] && !run.diagnostic ? 'Đã mở âm thanh' : 'Nghe câu hỏi'}</button>${q.spoken && !q.visual ? `<p class="jp" lang="ja">${esc(q.text)}</p>` : ''}`}
      ${table(q.table)}
      <div class="opts">${q.options.map((option, index) =>
        `<button type="button" data-exam-answer="${index}" aria-pressed="${answer === index}" lang="ja">${index + 1}. ${q.spoken && !reading ? '（音声）' : esc(option)}${answer === index ? ' ✓' : ''}</button>`).join('')}</div>
    </article>
    <div class="row space">
      <button type="button" id="bjtExamPrevious" ${run.index <= first ? 'disabled' : ''}>Câu trước</button>
      <button type="button" id="bjtExamNext" ${run.index >= last ? 'disabled' : ''}>Câu tiếp</button>
      <button type="button" id="bjtExamSubmit">${run.part === 2 ? 'Nộp bài' : 'Nộp phần này'}</button>
    </div>`;
  function move(index, focus) {
    window.speechSynthesis?.cancel();
    run.index = index;
    save();
    bjtExamQuestion(run);
    ($(focus)?.disabled ? $('bjtExamSubmit') : $(focus))?.focus();
  }
  $('bjtExamPlay')?.addEventListener('click', () => bjtExamPlay(run, q));
  $('bjtExamPrevious').onclick = () => move(run.index - 1, 'bjtExamPrevious');
  $('bjtExamNext').onclick = () => move(run.index + 1, 'bjtExamNext');
  $('bjtExamSubmit').onclick = () => {
    if (confirm(run.part === 2 ? 'Nộp bài và xem kết quả?' : 'Nộp phần này và chuyển sang phần kế tiếp?')) bjtExamStopPart();
  };
  for (const button of $('bjtMain').querySelectorAll('[data-exam-index]')) {
    button.onclick = () => move(Number(button.dataset.examIndex));
  }
  for (const button of $('bjtMain').querySelectorAll('[data-exam-answer]')) {
    button.onclick = () => {
      if (run.deadline && run.deadline <= Date.now()) return bjtExamStopPart();
      run.answers[run.index] = Number(button.dataset.examAnswer);
      save();
      for (const item of $('bjtMain').querySelectorAll('[data-exam-answer]')) {
        const index = Number(item.dataset.examAnswer);
        const chosen = index === run.answers[run.index];
        item.setAttribute('aria-pressed', String(chosen));
        item.textContent = (index + 1) + '. ' + (q.spoken && !reading ? '（音声）' : q.options[index]) + (chosen ? ' ✓' : '');
      }
    };
  }
}

function bjtExamResults(run) {
  const scores = examSections.map(([key, label]) => {
    const indices = run.questions.flatMap((q, index) => q.bjtSection === key ? [index] : []);
    const right = indices.filter(index => run.answers[index] === run.questions[index].answer).length;
    return {key, label, right, total: indices.length};
  });
  const weak = [...scores].sort((a, b) => a.right / a.total - b.right / b.total)[0];
  const correct = scores.reduce((sum, item) => sum + item.right, 0);
  const misses = run.questions.flatMap((q, index) => run.answers[index] === q.answer ? [] : [[q, index]]);
  $('bjtMain').innerHTML = `
    <h2>${run.diagnostic ? 'Chẩn đoán J2' : 'Mô phỏng BJT'} · ${correct}/${run.questions.length} câu đúng</h2>
    <p>Tỷ lệ đúng dùng để theo dõi luyện tập. Mục tiêu J2 chính thức là 420–529 trên thang BJT.</p>
    <div class="row space"><button type="button" id="bjtExamHome">Về trung tâm ôn thi</button>
    <button data-go="review">Mở sổ câu sai</button></div>
    <div class="row space">${examParts.map(([label], part) => {
      const group = scores.slice(part * 3, part * 3 + 3);
      return `<strong>${label} · ${group.reduce((n, score) => n + score.right, 0)}/${group.reduce((n, score) => n + score.total, 0)}</strong>`;
    }).join('')}</div>
    <h3>Kết quả theo dạng</h3>
    <ul>${scores.map(({label, right, total}) => `<li>${label} · ${right}/${total}</li>`).join('')}</ul>
    ${misses.length ? `<p>Ưu tiên ôn: <strong>${weak.label}</strong>.</p><button type="button" id="bjtExamWeak">Luyện dạng yếu</button>` : '<p>Bạn đã trả lời đúng toàn bộ phiên này.</p>'}
    <div class="list">${misses.map(([q, index]) => `<details class="review-item"><summary>Câu ${index + 1} · ${esc(q.title)} · ${run.answers[index] === undefined ? 'Bỏ trống' : 'Sai'}</summary>
      ${q.doc ? `<p class="jp" style="white-space:pre-line">${esc(q.doc)}</p>` : ''}${table(q.table)}
      <p class="jp">${esc(q.text)}</p><p class="jp">${esc(q.ask)}</p>
      ${explanation(q, run.answers[index] ?? -1)}</details>`).join('')}</div>`;
  $('bjtExamHome').onclick = () => { examResult = null; bjtExamView(); };
  if ($('bjtExamWeak')) $('bjtExamWeak').onclick = () => startQuiz('section:' + weak.key, 10);
}

function bjtExamView() {
  window.speechSynthesis?.cancel();
  if (examResult) return bjtExamResults(examResult);
  if (S.bjtExam) return bjtExamQuestion(S.bjtExam);
  const K = 'https://www.kanken.or.jp/bjt/';
  $('bjtMain').innerHTML = `
    <h2>Trung tâm ôn thi BJT J2</h2>
    <p class="muted">Làm chẩn đoán để biết dạng yếu, luyện dạng đó rồi thi mô phỏng. Bài tự soạn dùng giọng đọc thiết bị và sơ đồ minh họa tình huống.</p>
    <div class="row space"><button type="button" class="primary" id="bjtStartDiagnostic">Chẩn đoán · 18 câu</button>
    <button type="button" id="bjtStartFullExam">Mô phỏng · 80 câu / 105 phút</button>
    ${S.lastBjtExam ? '<button type="button" id="bjtLastExam">Xem kết quả gần nhất</button>' : ''}</div>
    <p>Phiên mô phỏng chia 45 + 30 + 30 phút. Bạn có thể xem lại câu trong phần đang làm. Khi nộp hoặc hết giờ, phần đó được khóa.</p>
    <h3>Luyện 9 dạng bài</h3>
    <div class="grid">${examSections.map(([section, title, , hint]) => `<article class="card">
      <h3>${title}</h3><p>${hint}</p><button type="button" data-bjt-exam-drill="${section}">Luyện dạng này</button>
    </article>`).join('')}</div>
    <h3>Lộ trình ôn trước ngày thi</h3>
    <ol><li>Tuần 1 · Làm chẩn đoán. Ôn kính ngữ và từ vựng theo lỗi.</li>
      <li>Tuần 2 · Luyện nghe từng dạng, kết hợp chép chính tả từ audio trong thư viện.</li>
      <li>Tuần 3 · Luyện nghe–đọc, chú ý thay đổi lịch, bảng điều kiện và ngoại lệ.</li>
      <li>Tuần 4 · Làm mô phỏng đủ ba phần, ôn lại câu sai và thử giao diện chính thức.</li></ol>
    <h3>Nguồn chính thức</h3>
    <div class="bjt-links">
      ${[1, 2, 3].map(n => `<a class="bjt-link" href="${K}about/level_sample/sample0${n}/" target="_blank" rel="noopener noreferrer">Đề mẫu phần ${n} ↗</a>`).join('')}
      <a class="bjt-link" href="${K}about/level_sample/" target="_blank" rel="noopener noreferrer">Thang điểm và trải nghiệm CBT ↗</a>
      <a class="bjt-link" href="${K}book/" target="_blank" rel="noopener noreferrer">Sách luyện thi do ban tổ chức giới thiệu ↗</a>
      <button type="button" data-go="driveAudio">Nghe BJT · 254 track</button>
    </div>`;
  $('bjtStartDiagnostic').onclick = () => bjtExamStart(true);
  $('bjtStartFullExam').onclick = () => bjtExamStart(false);
  if ($('bjtLastExam')) $('bjtLastExam').onclick = () => { examResult = S.lastBjtExam; bjtExamView(); };
  for (const button of $('bjtMain').querySelectorAll('[data-bjt-exam-drill]')) {
    button.onclick = () => startQuiz('section:' + button.dataset.bjtExamDrill, 10);
  }
}

setInterval(() => {
  const run = S.bjtExam;
  if (!run?.deadline) return;
  if (run.deadline <= Date.now()) bjtExamStopPart();
  else if ($('bjtExamClock')) $('bjtExamClock').textContent = bjtExamClock(run);
}, 1000);
