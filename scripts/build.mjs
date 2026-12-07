import {examQuestions} from '../bjt-exam-bank.mjs';
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';

const index = await readFile('index.html', 'utf8');
const subjects = '<div class="ui-subject-grid">';
const bjtCard = '<article class="ui-subject ui-subject-bjt"><span class="ui-subject-icon" aria-hidden="true">商</span><div><h3>BJT J2 · Tiếng Nhật thương mại</h3><p>Học theo tình huống công sở với lộ trình 90 ngày, luyện nghe–đọc, từ vựng có ví dụ và ôn tập theo lịch.</p><button type="button" data-quiet="bjt" style="display:inline-flex;align-items:center;min-height:44px">Mở khu BJT →</button></div></article>';
const legacyBjt = /<article class="ui-subject">(?:(?!<\/article>).)*?<h3>Tiếng Nhật công việc<\/h3>(?:(?!<\/article>).)*?data-quiet="bjt"(?:(?!<\/article>).)*?<\/article>/s;
const matches = index.match(legacyBjt);
let home;
if (matches?.length === 1) {
  home = index.replace(legacyBjt, bjtCard);
} else if (index.includes('href="./study-lab.html"')) {
  home = index;
} else if (index.split(subjects).length === 2) {
  home = index.replace(subjects, subjects + bjtCard);
} else {
  throw new Error('Could not find one legacy BJT card or the home subject grid');
}
const grammar = JSON.parse(await readFile('bjt-grammar-data.json', 'utf8'));
if (grammar.length !== 126 || new Set(grammar.map(item => [item.pattern, item.form, item.meaning].join('|#|'))).size !== 126) {
  throw new Error('BJT grammar dataset must contain 126 unique patterns');
}
const grammarView = await readFile('bjt-grammar-view.js', 'utf8');
let html = home.replace(/(name="nihongo-app-version" content=")[^"]+/, (_, prefix) => prefix + '20.38-bjt-exam-center-20261207');
const legacyMusic = /<style id="aurora-drive-music-style">[\s\S]*?<\/style>\s*<script id="aurora-drive-music">[\s\S]*?<\/script>/;
if (!legacyMusic.test(html)) throw new Error('Drive music section not found');
const tiktokSounds = await readFile('scripts/tiktok-vn-panel.html', 'utf8');
html = html.replace(legacyMusic, () => tiktokSounds.trimEnd());
const quickLinks = '<button class="primary" data-go="cards">Ôn flashcard</button><button data-go="lessons">Bắt đầu bài học</button>';
const upgradedLinks = quickLinks + '<button data-go="patterns">Học ngữ pháp · 126 mẫu</button><button data-go="driveAudio">Nghe BJT · 254 track</button><button data-go="examCenter">Ôn thi BJT J2</button>';
if (html.includes(quickLinks)) html = html.replace(quickLinks, upgradedLinks);
const datasetScript = /(<script id="bjt-dataset" type="application\/json">[\s\S]*?<\/script>)/;
if (!datasetScript.test(html)) throw new Error('BJT data script not found');
html = html.replace(datasetScript, (_, dataset) => dataset + '<script id="bjt-grammar-course" type="application/json">' + JSON.stringify(grammar).replace(/<\/script/gi, '<\\/script') + '</script>');
const dataInit = "const D=JSON.parse(document.getElementById('bjt-dataset').textContent),KEY='nihongo_bjt_studio_v1';";
if (!html.includes(dataInit)) throw new Error('BJT script initializer not found');
html = html.replace(dataInit, "const D=JSON.parse(document.getElementById('bjt-dataset').textContent),KEY='nihongo_bjt_studio_v1',G=JSON.parse(document.getElementById('bjt-grammar-course').textContent);");
const patternBlock = /function patterns\(\)\{[\s\S]*?(?=function optionShuffle\(q\))/;
if (!patternBlock.test(html)) throw new Error('Existing BJT grammar tab not found');
html = html.replace(patternBlock, grammarView + '\n');
const driveAudio = JSON.parse(await readFile('bjt-drive-audio.json', 'utf8'));
const expectedTrackCounts = [51, 51, 76, 76];
if (driveAudio.length !== expectedTrackCounts.length || driveAudio.some((collection, index) =>
  collection.tracks.length !== expectedTrackCounts[index] ||
  !/^[A-Za-z0-9_-]+$/.test(collection.id) ||
  collection.tracks.some((track, position) => track.number !== position + 1 || !/^[A-Za-z0-9_-]+$/.test(track.id)))) {
  throw new Error('BJT audio catalog has invalid tracks');
}
const audioView = await readFile('bjt-drive-audio-view.js', 'utf8');
const bjtAudioNav = "['guide','Đề & tài liệu'],['lessons','12 bài học']";
const bjtAudioRoute = 'guide:guideView,cards:cardsView,home:home';
const bjtAudioAnchor = 'function learned(){return Object.values(S.lessons).filter(Boolean).length}';
for (const location of [bjtAudioNav, bjtAudioRoute, bjtAudioAnchor]) {
  if (html.split(location).length !== 2) throw new Error('BJT audio integration point not found');
}
html = html.replace(datasetScript, (_, dataset) => dataset + '<script id="bjt-drive-audio" type="application/json">' + JSON.stringify(driveAudio).replace(/<\/script/gi, '<\\/script') + '</script>');
html = html.replace(bjtAudioNav, "['guide','Đề & tài liệu'],['driveAudio','Nghe BJT'],['lessons','12 bài học']")
  .replace(bjtAudioRoute, 'guide:guideView,cards:cardsView,home:home,driveAudio:driveAudioView')
  .replace(bjtAudioAnchor, () => audioView + '\n' + bjtAudioAnchor);
const bjtClose = "function close(){$('bjtApp').hidden=true;";
if (!html.includes(bjtClose)) throw new Error('BJT close handler not found');
html = html.replace(bjtClose, "function close(){$('bjtDrivePlayer')?.pause();$('bjtApp').hidden=true;");
const examView = await readFile('bjt-exam-view.js', 'utf8');
const bankAnchor = "const bank=[...patternQs,...D.questions,...JSON.parse($('bjt-extra-questions').textContent)]";
const examNav = "['driveAudio','Nghe BJT'],['lessons','12 bài học']";
const examRoute = 'home:home,driveAudio:driveAudioView';
const quizFilter = "(mode==='all'||q.kind===mode)";
const guideAnchor = "const K='https://www.kanken.or.jp/bjt/',link=";
for (const location of [bankAnchor, examNav, examRoute, quizFilter, guideAnchor]) {
  if (html.split(location).length !== 2) throw new Error('BJT exam integration point not found: ' + location);
}
if (new Set(examQuestions.map(q => q.id)).size !== examQuestions.length ||
  examQuestions.some(q => q.options.length !== 4 || new Set(q.options).size !== 4 || !q.options[q.answer])) {
  throw new Error('Invalid BJT exam questions');
}
html = html.replace(bankAnchor, () => bankAnchor.slice(0, -1) + ',...' + JSON.stringify(examQuestions).replace(/<\/script/gi, '<\\/script') + ']')
  .replace(examNav, "['examCenter','Ôn thi J2']," + examNav)
  .replace(examRoute, examRoute + ',examCenter:bjtExamView')
  .replace(quizFilter, "(mode==='all'||q.kind===mode||(mode.startsWith('section:')&&bjtExamSection(q)===mode.slice(8)))")
  .replace(bjtAudioAnchor, () => examView + '\n' + bjtAudioAnchor)
  .replaceAll("K+'sample/sample0", "K+'about/level_sample/sample0")
  .replace(/(K\+'about\/level_sample\/sample0[123])\.html/g, '$1/')
  .replace("q.options.map((o,i)=>`<p><b>${i+1}. ${esc(o)}:</b> ${esc(q.reasons[i])}</p>`).join('')", "q.options.map((o,i)=>q.reasons[i]?`<p><b>${i+1}. ${esc(o)}:</b> ${esc(q.reasons[i])}</p>`:'').join('')")
  .replace('Chưa có audio gốc trong đợt này. Giọng đọc trên web là TTS của thiết bị.', 'Mục Nghe BJT phát từ thư mục Drive. Bài tự soạn dùng giọng đọc trên thiết bị.')
  .replace('không phải đề chính thức. Phần nghe dùng giọng đọc của thiết bị; chưa có dạng nhìn ảnh.', 'phục vụ tự luyện. Phần nghe dùng giọng đọc của thiết bị. Xem mục Ôn thi J2 để luyện đủ 9 dạng.');
const standaloneGrammarLink = /<a class="course-tag" href="\.\/bjt-grammar\.html"[^>]*>[\s\S]*?<\/a>/;
const studyLab = (await readFile('study-lab.html', 'utf8')).replace(standaloneGrammarLink, '<span class="course-tag">BUSINESS JAPANESE · J2</span>');
await mkdir('public', {recursive: true});
await writeFile('public/index.html', html);
await writeFile('public/study-lab.html', studyLab);


await mkdir('public', {recursive: true});
await writeFile('public/index.html', html);
await Promise.all(['study-lab.html', 'lab.css', 'lab-questions.js', 'lab-practice.js', 'lab-progress.js', 'aurora-offline-sw.js', 'bjt-vocabulary-01.js', 'bjt-vocabulary-02.js', 'bjt-vocabulary-03.js', 'bjt-vocabulary-04.js', 'bjt-vocabulary-05.js', 'bjt-vocabulary-06.js', 'bjt-vocabulary-07.js', 'bjt-vocabulary-08.js', 'bjt-vocabulary-09.js', 'bjt-vocabulary-10.js', 'bjt-vocabulary-11.js', 'bjt-vocabulary-12.js', 'bjt-vocabulary-13.js', 'bjt-vocabulary-14.js', 'bjt-vocabulary-15.js', 'bjt-vocabulary-16.js', 'bjt-vocabulary-17.js', 'bjt-vocabulary-18.js', 'bjt-vocabulary-19.js', 'bjt-vocabulary-20.js', 'bjt-vocabulary-21.js', 'bjt-vocabulary-22.js', 'bjt-vocabulary-23.js'].map(file => copyFile(file, 'public/' + file)));
