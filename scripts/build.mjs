import {buildGameCenter} from './build-game-center.mjs';
import {examQuestions} from '../bjt-exam-bank.mjs';
import {runInNewContext} from 'node:vm';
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
let html = home.replace(/(name="nihongo-app-version" content=")[^"]+/, (_, prefix) => prefix + '20.45-aurora-ai-bubble-20261210');
const oldBjtThemeStart = '#bjtApp{--bg:#111916!important;';
const oldBjtThemeEnd = '.app-footer{color:#8a9d8d}';
const themeStart = html.indexOf(oldBjtThemeStart), themeEnd = html.indexOf(oldBjtThemeEnd, themeStart);
if (themeStart < 0 || themeEnd < 0) throw new Error('Old muted BJT palette not found');
const vividBjtPalette = '#bjtApp{--bg:#081b24!important;--panel:#102d38!important;--line:#28606a!important;--ink:#effbf8!important;--muted:#b8d3ce!important;--accent:#48dfbd!important;background:radial-gradient(ellipse at 88% 0%,#14504a88 0,transparent 34%),radial-gradient(ellipse at 0% 48%,#143c5a55 0,transparent 42%),#081b24!important}#bjtApp .top{background:linear-gradient(100deg,#0a202af5,#10333af5)!important;border-color:#28606a!important}#bjtApp .hero{background:linear-gradient(125deg,#10453e,#123748 58%,#302c4c)!important;border-color:#3d8e7a!important}#bjtApp button{background:#123440!important;border-color:#28606a!important}#bjtApp button.primary{background:linear-gradient(115deg,#42dbb7,#8ee3b2)!important;color:#082721!important;border-color:#6ce8c6!important}#bjtApp .card,#bjtApp .callout,#bjtApp .word,#bjtApp .pattern{border-color:#356b72!important;background:linear-gradient(145deg,#123641,#102934)!important}#bjtApp .tag,#bjtApp .hero .tag{color:#ffc85a!important}#bjtApp .metric{color:#ffe09a!important}#bjtApp .callout{background:linear-gradient(100deg,#493b1e88,#183b3b)!important}#bjtApp th{background:#16414a!important;color:#e9fbf5!important}#bjtApp .explain{border-color:#48a98f!important;background:linear-gradient(135deg,#153d38,#183443)!important}.app-footer{color:#a8c9be}';
html = html.slice(0, themeStart) + vividBjtPalette + html.slice(themeEnd + oldBjtThemeEnd.length);
const oldLightBjt = '.theme-light #bjtApp{--ink:#263e2e;--muted:#53684d;--panel:#f8f8ef;--line:#abb99b;--accent:#54714d;background:#eff0e5!important}.theme-light #bjtApp h1,.theme-light #bjtApp h2,.theme-light #bjtApp h3{color:#263e2e}.theme-light #bjtApp .hero{background-image:linear-gradient(90deg,#e9edddfa,#e9eddde8),var(--trail-scene)!important}.theme-light #bjtApp .top,.theme-light #bjtApp .sticky-actions{background:#eff0e5f5}.theme-light #bjtApp button,.theme-light #bjtApp input,.theme-light #bjtApp select,.theme-light #bjtApp textarea{background:#e1e8d7;color:#263e2e;border-color:#9eaf91}.theme-light #bjtApp .primary{background:#54714d;color:#fff}.theme-light #bjtApp .callout{background:#e1e8d7}.theme-light #bjtApp summary{color:#446140}';
const vividLightBjt = 'body.theme-light #bjtApp{--bg:#081b24!important;--panel:#102d38!important;--line:#28606a!important;--ink:#effbf8!important;--muted:#b8d3ce!important;--accent:#48dfbd!important;background:#081b24!important;color:#effbf8!important}body.theme-light #bjtApp h1,body.theme-light #bjtApp h2,body.theme-light #bjtApp h3{color:#effbf8!important}body.theme-light #bjtApp .hero{background:linear-gradient(125deg,#10453e,#123748 58%,#302c4c)!important;border-color:#3d8e7a!important}body.theme-light #bjtApp .top,body.theme-light #bjtApp .sticky-actions{background:linear-gradient(100deg,#0a202af5,#10333af5)!important}body.theme-light #bjtApp button,body.theme-light #bjtApp input,body.theme-light #bjtApp select,body.theme-light #bjtApp textarea{background:#123440!important;color:#effbf8!important;border-color:#28606a!important}body.theme-light #bjtApp button.primary{background:linear-gradient(115deg,#42dbb7,#8ee3b2)!important;color:#082721!important;border-color:#6ce8c6!important}body.theme-light #bjtApp .card,body.theme-light #bjtApp .callout,body.theme-light #bjtApp .word,body.theme-light #bjtApp .pattern{background:linear-gradient(145deg,#123641,#102934)!important;border-color:#356b72!important;color:#effbf8!important}body.theme-light #bjtApp .tag,body.theme-light #bjtApp .hero .tag{color:#ffc85a!important}body.theme-light #bjtApp .metric{color:#ffe09a!important}body.theme-light #bjtApp .explain{background:linear-gradient(135deg,#153d38,#183443)!important;border-color:#48a98f!important}body.theme-light #bjtApp summary{color:#effbf8!important}';
if (!html.includes(oldLightBjt)) throw new Error('Old light BJT palette not found');
html = html.replace(oldLightBjt, vividLightBjt);

const legacyMusic = /<style id="aurora-drive-music-style">[\s\S]*?<\/style>\s*<script id="aurora-drive-music">[\s\S]*?<\/script>/;
if (!legacyMusic.test(html)) throw new Error('Drive music section not found');
html = html.replace(legacyMusic, '');
const soundcloudSearch = '<form id="scSearchForm" action="https://soundcloud.com/search/sounds" method="get" target="_blank"><label for="scSearchQuery">Tìm bài hát hoặc nghệ sĩ</label><div class="sc-input-row"><input id="scSearchQuery" name="q" type="search" placeholder="Tên bài hát, nghệ sĩ..." autocomplete="off" required><button type="submit">Tìm</button></div><small class="sc-search-hint">Chọn bài ở kết quả, sao chép link rồi dán bên dưới để phát ngay trên web.</small></form>';
const scLoadForm = '<form id="scLoadForm">';
if (!html.includes(scLoadForm)) throw new Error('SoundCloud player form not found');
html = html.replace(scLoadForm, soundcloudSearch + scLoadForm);
const tiktokTab = '<button type="button" data-tiktok-open>TikTok Nhật</button>';
if (!html.includes(tiktokTab)) throw new Error('TikTok tab not found');
html = html.replace(tiktokTab, '');
html = html.replace('</head>', '<style id="aurora-soundcloud-search-style">#scSearchForm{margin:0 0 12px}#scSearchForm label{display:block;font-size:11px;color:var(--quiet-muted);margin-bottom:6px}.sc-search-hint{display:block;margin-top:5px;color:var(--quiet-muted);font-size:10px;line-height:1.5}</style></head>');
const duplicateCardShortcut = '<button class="primary" data-go="cards">Ôn flashcard</button>';
if (html.split(duplicateCardShortcut).length !== 2) throw new Error('Duplicate BJT flashcard shortcut not found');
html = html.replace(duplicateCardShortcut, '');
const quickLinks = '<button class="primary" data-go="lessons">Bắt đầu bài học</button>';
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
const bjtFlashTab = "['home','Lộ trình'],['cards','Flashcard'],";
const bjtAudioAnchor = 'function learned(){return Object.values(S.lessons).filter(Boolean).length}';
for (const location of [bjtAudioNav, bjtAudioRoute, bjtAudioAnchor, bjtFlashTab]) {
  if (html.split(location).length !== 2) throw new Error('BJT integration point not found: ' + location);
}
html = html.replace(datasetScript, (_, dataset) => dataset + '<script id="bjt-drive-audio" type="application/json">' + JSON.stringify(driveAudio).replace(/<\/script/gi, '<\\/script') + '</script>');
html = html.replace(bjtAudioNav, "['guide','Đề & tài liệu'],['driveAudio','Nghe BJT'],['lessons','12 bài học']")
  .replace(bjtAudioRoute, 'guide:guideView,home:home,driveAudio:driveAudioView')
  .replace(bjtFlashTab, "['home','Lộ trình'],")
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
  if (!html.includes(location)) throw new Error('BJT exam integration point not found: ' + location);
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
const modalFunctions = await readFile('flashcard-modal-functions.js', 'utf8');
const modalDraw = await readFile('flashcard-modal-draw.js', 'utf8');
const libraryView = await readFile('flashcard-library-view.js', 'utf8');
const libraryCss = await readFile('flashcard-library.css', 'utf8');
const bjtPatternView = await readFile('flashcard-bjt-patterns.js', 'utf8');
const grammarDataBlock = /let vocab=uniq\(vs\.flatMap\(source\),'kanji'\),grammar=gs===null\?[\s\S]*?:source\(gs\)\.filter\(g=>g\.grammar&&g\.meaningVN&&g\.meaningVN!=='~'\);/;
const replacementGrammar = `let vocab=uniq(vs.flatMap(source),'kanji'),grammar;
if(gs===null){
 const courseGrammar=JSON.parse(document.getElementById('bjt-grammar-course').textContent);
 const cleanGrammar=x=>String(x||'').normalize('NFKC').replace(/[〜～\\s・]/g,'');
 const byForm=new Map();
 for(const item of courseGrammar){const k=cleanGrammar(item.pattern),entry={grammar:item.pattern,meaningVN:item.meaning,structure:item.form,example:item.example,exampleMeaning:item.translation,usageNote:item.note,chapter:'Chương '+item.chapter+' · '+item.title};const prior=byForm.get(k);if(prior){prior.meaningVN+='；'+entry.meaningVN;prior.structure+='\\n'+entry.structure;prior.example+='\\n'+entry.example;prior.exampleMeaning+='\\n'+entry.exampleMeaning;prior.usageNote+='；'+entry.usageNote}else byForm.set(k,entry)}
 const base=[...byForm.values()],seen=new Set(base.map(x=>cleanGrammar(x.grammar))),aliases={'いかんでは':'いかんで','〜なくしては':'なくして','なくしては':'なくして'};
 const legacy=[...bjt.patterns.map(g=>({grammar:g.form,meaningVN:g.meaning,structure:g.structure,example:g.gap,exampleMeaning:g.translation,usageNote:g.trap,chapter:'Mẫu câu BJT bổ trợ'})),...bjt.newGrammar.map(g=>({grammar:g[0],meaningVN:g[1],structure:g[2],example:g[3],exampleMeaning:g[4],usageNote:g[5],chapter:'Mẫu câu BJT bổ trợ'}))];
 const extras=legacy.filter(x=>{const k=cleanGrammar(aliases[x.grammar]||x.grammar);if(!k||seen.has(k)||vocab.some(w=>cleanGrammar(w.kanji)===k))return false;seen.add(k);return true});
 grammar=uniq([...base,...extras],'grammar');
}else grammar=source(gs).filter(g=>g.grammar&&g.meaningVN&&g.meaningVN!=='~');`;
if(!grammarDataBlock.test(html))throw new Error('BJT grammar flashcard source not found');
html=html.replace(grammarDataBlock,replacementGrammar);
const oldPatterns = /const allPatterns=\(\)=>\[\.\.\.D\.patterns,[\s\S]*?\];/;
if(!oldPatterns.test(html))throw new Error('BJT flashcard pattern source not found');
html=html.replace(oldPatterns,bjtPatternView);
const coursePage=/function cardsPage\(\)\{[\s\S]*?(?=function kanaCards\(kata\)\{)/;
if(!coursePage.test(html))throw new Error('Flashcard library page not found');
html=html.replace(coursePage,libraryView+'\n');
const bubbleDeckAnchor = 'return mix.map(([k,x])=>courseCard(lev,k,x))}';
if (html.split(bubbleDeckAnchor).length !== 2) throw new Error('Aurora deck integration point not found');
html = html.replace(bubbleDeckAnchor, `const bubbleRows=(()=>{try{return JSON.parse(localStorage.getItem('aurora_ai_bubble_v1')||'{}').cards||[]}catch{return[]}})();
const baseTerms=new Set([...d.vocab.map(x=>x.kanji),...d.grammar.map(x=>x.grammar)].map(x=>String(x||'').normalize('NFKC').replace(/[\\s\\p{P}\\p{S}]/gu,'').toLowerCase()));
const videoCards=DS.unit<0?bubbleRows.filter(c=>c.level===lev&&(DS.type==='all'||c.kind===DS.type)&&!baseTerms.has(String(c.jp||'').normalize('NFKC').replace(/[\\s\\p{P}\\p{S}]/gu,'').toLowerCase())).map(c=>plainCard(lev+'|bubble|'+c.id,{term:c.jp,reading:c.reading||'',meaning:c.meaning||'',example:c.example||c.jp,exampleMeaning:c.exampleMeaning||c.meaning||'',extra:c.note?[['Ghi chú video',c.note]]:[],tag:'Video · '+lev})):[];
return [...mix.map(([k,x])=>courseCard(lev,k,x)),...videoCards]}`);
const bubbleRegistryAnchor = 'window.AURORA_DATA_KEYS=Object.freeze([';
if (html.split(bubbleRegistryAnchor).length !== 2) throw new Error('Aurora backup registry not found');
html = html.replace(bubbleRegistryAnchor, bubbleRegistryAnchor + "'aurora_ai_bubble_v1',");

const sizeHandlerOld="root.addEventListener('change',e=>{const k=e.target.dataset.ds;if(!k)return;if(k==='size')window.AURORA_FC.size=+e.target.value;else DS[k]=k==='unit'?+e.target.value:e.target.value;cardsPage()});";
if(!html.includes(sizeHandlerOld))throw new Error('Flashcard library size handler not found');
html=html.replace(sizeHandlerOld,sizeHandlerOld.replace("window.AURORA_FC.size=+e.target.value","window.AURORA_FC.size=e.target.value==='all'?0:Number(e.target.value)"));
const deckButtonHandler="if(b.dataset.deck||b.dataset.deckLevel){deckClick(b);return}";
if(!html.includes(deckButtonHandler))throw new Error('Flashcard click dispatcher not found');
html=html.replace(deckButtonHandler,"if(b.dataset.deck||b.dataset.deckLevel||b.dataset.deckType){deckClick(b);return}");
const deckTypeAnchor = "function deckClick(b){if(b.dataset.deckLevel){DS.level=b.dataset.deckLevel;";
if(!html.includes(deckTypeAnchor))throw new Error("Flashcard category handler not found");
html=html.replace(deckTypeAnchor,"function deckClick(b){if(b.dataset.deckType){DS.type=b.dataset.deckType;cardsPage();return}if(b.dataset.deckLevel){DS.level=b.dataset.deckLevel;");
// Replace through the next named function: a non-greedy brace regex truncates nested function bodies.
const openCourseDeck=/function fcOpen\(title,cards,size\)\{[\s\S]*?(?=function cardsPage\(\)\{)/;
if(!openCourseDeck.test(html))throw new Error('Flashcard course launcher not found');
html=html.replace(openCourseDeck,`function fcOpen(title,cards,size){const limit=size??window.AURORA_FC.size,selected=limit>0?cards.slice(0,limit):cards;if(!window.AURORA_FC.open({title,cards:selected,onClose:()=>{if(!root.hidden&&root.querySelector('.deck-page'))cardsPage()}}))alert('Chưa có thẻ phù hợp. Hãy đổi bộ lọc.')}
`);
const pickBlock=/function pickCards\(rows\)\{[\s\S]*?(?=function rate\(item,value\)\{)/;
if(!pickBlock.test(html))throw new Error('Study flashcard selector not found');
html=html.replace(pickBlock,`function pickCards(rows){const now=Date.now(),rank=r=>{const m=S.marks[key(S.list,r)];return!m?1:m.due<=now?0:2};const ranked=rows.map((r,i)=>({r,i,k:rank(r)})).sort((a,b)=>a.k-b.k||(a.k===2?S.marks[key(S.list,a.r)].due-S.marks[key(S.list,b.r)].due:a.i-b.i));return(window.AURORA_FC.size>0?ranked.slice(0,window.AURORA_FC.size):ranked).map(x=>({list:S.list,row:x.r}))}
`);
html=html.replace(/function skip\(\)\{[\s\S]*?(?=function front\(c\)\{)/,modalFunctions+'\n');
html=html.replace("history:[],done:new Set(),weak:new Map(),count:{again:0,hard:0,good:0}","rated:new Map(),done:new Set(),weak:new Map(),count:{again:0,hard:0,good:0}");
const actionOld="if(a.fc==='close')close();else if(a.fc==='flip')flip();else if(a.fc==='rate')rate(a.v);else if(a.fc==='skip')skip();else if(a.fc==='undo')undo();else if(a.fc==='speak')speak();";
const actionNew="if(a.fc==='close')close();else if(a.fc==='flip')flip();else if(a.fc==='rate')rate(a.v);else if(a.fc==='prev')move(-1);else if(a.fc==='next')move(1);else if(a.fc==='speak')speak();";
if(!html.includes(actionOld))throw new Error('Flashcard action handler not found');html=html.replace(actionOld,actionNew);
html=html.replace(/function draw\(fresh\)\{[\s\S]*?(?=function summary\(\)\{)/,modalDraw+'\n');
html=html.replace(/<div class="fc-sub"><button data-fc="undo"[^>]*>↶ Hoàn tác<\/button><button data-fc="close">Đóng<\/button><\/div>/g,'<div class="fc-sub"><button data-fc="close">Đóng</button></div>');
html=html.replace("else if(s.flipped&&(k==='1'||k==='arrowleft')){e.preventDefault();rate('again')}","else if(k==='arrowleft'){e.preventDefault();move(-1)}else if(s.flipped&&k==='1'){e.preventDefault();rate('again')}");
html=html.replace("else if(s.flipped&&(k==='3'||k==='arrowright')){e.preventDefault();rate('good')}","else if(k==='arrowright'){e.preventDefault();move(1)}else if(s.flipped&&k==='3'){e.preventDefault();rate('good')}");
html=html.replace("else if(k==='s')speak();else if(k==='u'||k==='z')undo();else if(!s.flipped&&k==='arrowright')skip();","else if(k==='s')speak();");
html=html.replace("opt([10,20,30,50].map(x=>[x,x]),window.AURORA_FC.size)","opt([[10,10],[20,20],[30,30],[50,50],['all','Tất cả']],window.AURORA_FC.size===0?'all':window.AURORA_FC.size)");
html=html.replace("Học ${Math.min(count,window.AURORA_FC.size)} thẻ","Học ${window.AURORA_FC.size?Math.min(count,window.AURORA_FC.size):count} thẻ");
html=html.replace("if(id==='bjtDeckSize'){window.AURORA_FC.size=+e.target.value;cardsView()}","if(id==='bjtDeckSize'){window.AURORA_FC.size=e.target.value==='all'?0:+e.target.value;cardsView()}");
html=html.replace("cards:pool.slice(0,window.AURORA_FC.size).map(x=>x.card())","cards:(window.AURORA_FC.size>0?pool.slice(0,window.AURORA_FC.size):pool).map(x=>x.card())");
const chapterOptionsOld = "${opt([[-1,'Tất cả'],...D.chapters.map((c,i)=>[i,(i+1)+'. '+c[0]])],deck.chapter)}";
const chapterOptionsNew = "${deck.type==='patterns'?opt([[-1,'Tất cả'],...Array.from({length:22},(_,i)=>[i+1,'Chương '+(i+1)+' · '+(G.find(g=>g.chapter===i+1)?.title||'')])],deck.chapter):opt([[-1,'Tất cả'],...D.chapters.map((c,i)=>[i,(i+1)+'. '+c[0]])],deck.chapter)}";
if(!html.includes(chapterOptionsOld))throw new Error('BJT flashcard chapter selector not found');
html=html.replace(chapterOptionsOld,chapterOptionsNew);
const vividTheme='<style id="aurora-bjt-vivid-theme">#bjtApp{--bg:#081b24;--panel:#102d38;--line:#28606a;--ink:#effbf8;--muted:#b8d3ce;--accent:#48dfbd;--aurora-gold:#ffc85a;background:radial-gradient(ellipse at 88% 0%,#14504a88 0,transparent 34%),radial-gradient(ellipse at 0% 48%,#143c5a55 0,transparent 42%),var(--bg)}#bjtApp .top{background:linear-gradient(100deg,#0a202af5,#10333af5);border-color:#28606a}#bjtApp .nav button{background:#123440;border-color:#245560}#bjtApp .nav button[aria-selected=true]{color:#062822;background:linear-gradient(120deg,#48dfbd,#94e7bd);border-color:#77edce;box-shadow:0 4px 18px #48dfbd33}#bjtApp .hero{background:linear-gradient(125deg,#10453e,#123748 58%,#302c4c);border-color:#3d8e7a;box-shadow:0 14px 40px #04131966}#bjtApp .card{background:linear-gradient(145deg,#123641,#102934);border-color:#285664;box-shadow:0 8px 24px #04151d55}#bjtApp .card:nth-child(3n+2){background:linear-gradient(145deg,#173745,#132b39)}#bjtApp .primary{background:linear-gradient(115deg,#42dbb7,#8ee3b2);color:#082721;border-color:#6ce8c6;box-shadow:0 5px 16px #42dbb733}#bjtApp .tag,#bjtApp .hero .tag{color:var(--aurora-gold)}#bjtApp .metric{color:#ffe09a}#bjtApp .callout{border-color:var(--aurora-gold);background:linear-gradient(100deg,#493b1e88,#183b3b)}#bjtApp .nav button:focus-visible,#bjtApp button:focus-visible,#bjtApp input:focus-visible,#bjtApp select:focus-visible,#bjtApp textarea:focus-visible{outline-color:var(--aurora-gold)}#bjtApp .schedule .current{outline-color:var(--aurora-gold)}#bjtApp .table-scroll{border-radius:12px}#bjtApp th{background:#16414a;color:#e9fbf5}#bjtApp .explain{border-color:#48a98f;background:linear-gradient(135deg,#153d38,#183443)}#bjtApp .nav button:hover,#bjtApp .card:hover{border-color:#56d8bb}</style>';
html=html.replace('</body>',vividTheme.replaceAll('#bjtApp','body.theme-light #bjtApp#bjtApp')+'<style id="flashcard-library-style">'+libraryCss+'</style></body>');
const focusRelief='<style id="aurora-focus-relief">#bjtApp .top{position:static!important;top:auto!important;backdrop-filter:none!important}#bjtApp .top .nav{position:static!important;top:auto!important}#desktopGeminiToast{display:none!important;visibility:hidden!important;pointer-events:none!important}</style>';
html=html.replace('</body>',focusRelief+'</body>');
await mkdir('public', {recursive: true});
await writeFile('public/index.html', html);
await writeFile('public/study-lab.html', studyLab);
const bubbleFiles = ['index.html','bubble.css','bubble.js','manifest.webmanifest','sw.js','icon.svg','privacy.md'];
const extensionFiles = ['manifest.json','popup.html','popup.css','popup.js','background.js','content.js','README.md','icon.svg'];
await mkdir('public/ai-bubble/extension', {recursive: true});
await Promise.all(bubbleFiles.map(file => copyFile('aurora-ai-bubble/' + file, 'public/ai-bubble/' + file)));
await Promise.all(extensionFiles.map(file => copyFile('aurora-ai-bubble/extension/' + file, 'public/ai-bubble/extension/' + file)));



await mkdir('public', {recursive: true});
await writeFile('public/index.html', html);
await Promise.all(['lab.css', 'lab-questions.js', 'lab-practice.js', 'lab-progress.js', 'aurora-offline-sw.js', 'bjt-vocabulary-01.js', 'bjt-vocabulary-02.js', 'bjt-vocabulary-03.js', 'bjt-vocabulary-04.js', 'bjt-vocabulary-05.js', 'bjt-vocabulary-06.js', 'bjt-vocabulary-07.js', 'bjt-vocabulary-08.js', 'bjt-vocabulary-09.js', 'bjt-vocabulary-10.js', 'bjt-vocabulary-11.js', 'bjt-vocabulary-12.js', 'bjt-vocabulary-13.js', 'bjt-vocabulary-14.js', 'bjt-vocabulary-15.js', 'bjt-vocabulary-16.js', 'bjt-vocabulary-17.js', 'bjt-vocabulary-18.js', 'bjt-vocabulary-19.js', 'bjt-vocabulary-20.js', 'bjt-vocabulary-21.js', 'bjt-vocabulary-22.js', 'bjt-vocabulary-23.js'].map(file => copyFile(file, 'public/' + file)));






// Opt-in study summary. Do not modify the existing backup or study keys.
const shareProgressTag = '<script type="module" src="/progress-sync/client.mjs"></script>';
await mkdir('public/progress-sync', {recursive:true});
for (const file of ['client.mjs','summary.mjs']) await copyFile('progress-sync/'+file,'public/progress-sync/'+file);
const labSource = await readFile('lab-questions.js','utf8');
const tags = runInNewContext(labSource + '\nObject.fromEntries(Object.entries(labBank).map(([mode,questions])=>[mode,Object.fromEntries(questions.map(q=>[q.id,q.category]))]));',{}, {timeout:1000});
await writeFile('public/progress-sync/lab-tags.json', JSON.stringify(tags));
for (const file of ['index.html','study-lab.html']) {
  const target='public/'+file, page=await readFile(target,'utf8');
  if (!page.includes('</body>')) throw new Error('Aurora progress sync insertion point is missing: '+file);
  await writeFile(target,page.replace('</body>',shareProgressTag+'</body>'));
}

await buildGameCenter();
