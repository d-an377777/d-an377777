import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const gameFiles = ['app.mjs', 'engine.mjs', 'study.mjs', 'activities.mjs', 'stories.mjs', 'game.css', 'entry.js'];
const connections = [
  ["function open(){previousFocus=document.activeElement;dialog.hidden=false;", `function open(term){if(typeof term==='string'){inp.value=query=term;level=kind='';document.getElementById('paletteLevel').value='';document.getElementById('paletteKind').value='';limit=20;}previousFocus=document.activeElement;dialog.hidden=false;`],
  ["else if(a.fc==='speak')speak();", `else if(a.fc==='speak')speak();
   else if(a.fc==='lookup'){const c=current();if(c)window.AURORA_SEARCH?.open(c.term)}
   else if(a.fc==='note'){const c=current();if(c){
     const tag=String(c.tag||'');
     window.AURORA_NOTEBOOK?.capture({term:c.term,reading:c.reading||'',meaning:c.meaning||'',example:c.example||'',
       translation:c.exampleMeaning||'',kind:/ngữ pháp/i.test(tag)?'grammar':'word',
       level:tag.match(/BJT|N[1-5]/)?.[0]||'Khác',source:'Flashcard · '+tag});
   }}`],
  ['.fc-top{display:flex;', '.fc-quick-tools{display:flex;gap:4px;flex:none}.fc-quick-tools button{min-width:44px;min-height:44px;padding:3px 5px}.fc-top{display:flex;'],
  ['window.BJT_STUDIO={open,close,bankSize:bank.length,validateImport,', `window.BJT_STUDIO={open,close,bankSize:bank.length,validateImport,
gameItems:()=>bank.map(q=>({...q,uid:'bjt:'+q.id,origin:'bjt',level:'BJT',source:'BJT · '+chapterName(q),note:q.explanation||q.reasons?.[q.answer]||'',reviewed:!!S.attempts[q.id]?.total,wrongAt:S.attempts[q.id]?.last===false?S.attempts[q.id].updated:0})),
gameVocabulary:()=>vocab,`],
  ['window.N2_PRACTICE={show,bankSize:all.length,', 'window.N2_PRACTICE={show,bankSize:all.length,gameItems:()=>all,'],
  ['window.AURORA_MEMORY={preview:', 'window.AURORA_MEMORY={gameCatalog:()=>{ingestWrong();return [...reviewCatalog().values()]},gameSchedule:uid=>state.srs[uid],preview:'],
  ['const previous=state.srs[q.uid]||q.schedule,result=E.schedule(previous,rating);state.reviewItems[q.uid]',
    'const shared=state.srs[q.uid],previous=(q.schedule?.updated||0)>(shared?.updated||0)?q.schedule:shared||q.schedule,result={...E.schedule(previous,rating),sourceStamp:q.wrongAt||previous?.sourceStamp||0};state.reviewItems[q.uid]'],
  ["function frame(d){if(/^auroraPen/.test(d.id)", "function frame(d){if(d.classList.contains('gc')||/^auroraPen/.test(d.id)"],
  [".filter(d=>!/^auroraPen/.test(d.id)&&d.id!=='quietRestDialog')", ".filter(d=>!d.classList.contains('gc')&&!/^auroraPen/.test(d.id)&&d.id!=='quietRestDialog')"],
  [".filter(d=>d.id!=='auroraPenSelect').at(-1)", ".filter(d=>!d.classList.contains('gc')&&d.id!=='auroraPenSelect').at(-1)"],
  ['window.AURORA_DATA_KEYS=Object.freeze([', "window.AURORA_DATA_KEYS=Object.freeze(['aurora_game_center_v1',"],
  ['20.45-aurora-ai-bubble-20261210', '20.48-game-center-fix-20261211'],
  ['</body>', '<script src="/game-center/entry.js" defer></script></body>'],
];

export async function buildGameCenter() {
  const target = 'public/index.html';
  let home = await readFile(target, 'utf8');
  for (const [anchor, replacement] of connections) {
    if (!home.includes(anchor)) throw Error('Game Center integration point missing: ' + anchor);
    home = home.replace(anchor, () => replacement);
  }
  const bjtTabs = /const tabs=\[[^;]+\];/;
  if (!bjtTabs.test(home)) throw Error('BJT navigation integration point missing');
  home = home.replace(bjtTabs, "const tabs=[['home','Trang chính'],['lessons','Bài học'],['workshop','Kỹ năng'],['review','Ôn tập'],['cards','Flashcard'],['settings','Dữ liệu']];");
  home = home.replaceAll('body dialog:not(#auroraPenSelect)', 'body dialog:not(#auroraPenSelect, .gc)');
  const homeStart = home.indexOf('function home(){');
  const homeEnd = home.indexOf('function lessons(){', homeStart);
  if (homeStart < 0 || homeEnd < 0) throw Error('BJT home view integration point missing');
  const bjtHome = `function home(){
const dueCount=vocab.filter(due).length,wrongCount=wrongIds().length;
$('bjtMain').innerHTML=\`<div class="hero"><div class="tag">TIẾNG NHẬT THƯƠNG MẠI · BJT</div><h1>Hiểu tình huống.<br>Chọn đúng cách xử lý.</h1><p>Học và luyện theo nhịp của bạn; không có lịch bắt buộc.</p><div class="row space"><button class="primary" data-action="continue">Tiếp tục học</button><button data-go="examCenter">Luyện BJT</button><button data-aurora-game>Blast & Match</button></div></div>
<div class="two space"><section class="card"><div class="tag">KIẾN THỨC</div><h2>Từ vựng và mẫu câu</h2><p>\${vocab.length.toLocaleString('vi-VN')} mục từ · 126 mẫu ngữ pháp · ví dụ theo ngữ cảnh công sở.</p><div class="row"><button data-go="words">Từ vựng</button><button data-go="patterns">Ngữ pháp</button><button data-go="cards">Flashcard</button></div></section>
<section class="card"><div class="tag">KỸ NĂNG & TÌNH HUỐNG</div><h2>Áp dụng tiếng Nhật nơi làm việc</h2><p>Học theo bài, luyện nghe và đọc, xử lý hội thoại công sở.</p><div class="row"><button data-go="lessons">12 bài học</button><button data-go="workshop">Tình huống</button><button data-go="guide">Cấu trúc đề</button><button data-go="driveAudio">Nghe BJT</button></div></section></div>
<div class="two space"><section class="card"><div class="tag">ÔN TẬP & TRÒ CHƠI</div><h2>\${dueCount} từ đến hạn · \${wrongCount} câu sai</h2><p>Ôn phần cần nhớ, làm lại câu sai hoặc luyện nhanh bằng game.</p><div class="row"><button class="primary" data-go="review">Mở ôn tập</button><button data-go="quiz">Luyện câu hỏi</button></div></section>
<section class="card"><div class="tag">KIỂM TRA TIẾN ĐỘ</div><h2>\${learned()}/12 bài · \${accuracy()}% đúng</h2><p>Số liệu luyện tập cá nhân, không phải điểm BJT chính thức.</p><div class="row"><button data-go="examCenter">Bài luyện BJT</button><button data-go="settings">Dữ liệu & cài đặt</button></div></section></div>
<div class="callout">Tiến độ, ghi chú, từ đã lưu và lịch ôn được giữ nguyên. Xuất bản sao tại mục Dữ liệu khi cần chuyển thiết bị.</div>\`;
}`;
  home = home.slice(0, homeStart) + bjtHome + home.slice(homeEnd);
  await mkdir('public/game-center', {recursive: true});
  await Promise.all(gameFiles.map(file => copyFile('game-center/' + file, 'public/game-center/' + file)));
  await writeFile(target, home);
  const labSource = await readFile('lab-questions.js', 'utf8');
  const glossaries = await Promise.all(Array.from({length: 23}, (_, i) =>
    readFile('bjt-vocabulary-' + String(i + 1).padStart(2, '0') + '.js', 'utf8')));
  const lab = runInNewContext(glossaries.join('\n') + '\n' + labSource +
    '\n({cards:{...auroraCurriculum.data,bjt:auroraCurriculum.data.bjt.concat(window.bjtVocabData)},questions:labBank})',
    {window: {}}, {timeout: 2500});
  await writeFile('public/game-center/study-lab.json', JSON.stringify(lab));

  const studyLabPath = 'public/study-lab.html';
  let labPage = await readFile(studyLabPath, 'utf8');
  const recordsAnchor = "return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};";
  const recordsScope = labPage.indexOf('function records()');
  const replacement = `const result = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  const memory = read('aurora_scenic_studio_v1', {}).srs || {};
  const prefix = 'vocab:' + (mode === 'bjt' ? 'BJT' : 'N2') + ':';
  for (const [term] of data[mode]) {
    const shared = memory[prefix + term], local = result[term];
    const lastLocal = local?.updated || (local?.due || 0) - (local?.level ? intervals[local.level - 1] * 86400000 : 600000);
    if (!shared?.updated || shared.updated <= lastLocal) continue;
    const level = shared.lastRating === 0 ? 0 : Math.min(intervals.length, Math.max(1, local?.level || shared.streak || 1));
    result[term] = {...local, level, wrong: shared.lastRating === 0 ? Math.max(1, shared.lapses) : 0,
      due: shared.due, updated: shared.updated};
  }
  return result;`;
  if (recordsScope < 0 || !labPage.slice(recordsScope).includes(recordsAnchor)) throw Error('Study Lab card records integration missing');
  labPage = labPage.slice(0, recordsScope) + labPage.slice(recordsScope).replace(recordsAnchor, () => replacement);
  const timestampAnchor = 'due: Date.now() + (correct ? intervals[level - 1] * 86400000 : 600000)';
  if (!labPage.includes(timestampAnchor)) throw Error('Study Lab rating integration missing');
  labPage = labPage.replace(timestampAnchor, 'updated: Date.now(),\n    ' + timestampAnchor);
  await writeFile(studyLabPath, labPage);
}

