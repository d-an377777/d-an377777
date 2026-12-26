(()=>{
'use strict';
const $=id=>document.getElementById(id),E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CATS=[['BJT','BJT'],['N2','JLPT N2'],['N1','JLPT N1'],['N3','JLPT N3'],['N4','JLPT N4'],['N5','JLPT N5'],['WORK','Chuyên ngành'],['LIFE','Giao tiếp'],['JPT','JPT'],['TOK','Tokutei']];
const byCat=d=>d.category==='JLPT N5–N3 bổ sung'?'N3':d.category.startsWith('JLPT ')?d.category.slice(5):({'Chuyên ngành':'WORK','Giao tiếp':'LIFE','Tokutei':'TOK'}[d.category]||d.category);
const norm=x=>String(x||'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
const root=document.createElement('section');root.id='fullStudyView';root.hidden=true;$('homeView').after(root);
const KEY='aurora_full_lessons_v1';let S;try{S=JSON.parse(localStorage.getItem(KEY)||'{}')}catch{S={}}S.done||={};S.lastBy||={};
let manifest=null,category='BJT',group='',query='',limit=30,current=null,edition='',request=0,showAnswer=false;
const lru=new Map();
function save(){if(window.AURORA_IMPORTING)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}
async function key(){const k=await window.AURORA_STUDY_ACCESS?.ready;if(!k)throw Error('BROWSER');return k}
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
async function loadChunk(f){if(lru.has(f)){const a=lru.get(f);lru.delete(f);lru.set(f,a);return a}if(!/^s\d{2}-\d{3}\.enc$/.test(f))throw Error('invalid');const k=await key(),r=await fetch('/study-content/'+f);if(!r.ok)throw Error('load');const a=bytes(await r.text()),z=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},k,a.slice(12));const p=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json();if(!Array.isArray(p.units))throw Error('invalid');lru.set(f,p);while(lru.size>5)lru.delete(lru.keys().next().value);return p}
async function getManifest(){if(manifest)return manifest;const r=await fetch('/study-content/manifest.json');if(!r.ok)throw Error('Không tải được mục lục bài học.');manifest=await r.json();if(!Array.isArray(manifest.docs)||manifest.docs.length!==51)throw Error('Danh mục không đầy đủ.');return manifest}
function groupOf(d){if(d.category==='Tokutei')return d.label;return d.label}
function allDocs(){return manifest.docs.filter(d=>byCat(d)===category)}
function docGroup(){const docs=allDocs();return docs.filter(d=>!group||groupOf(d)===group)}
function langText(l){return({ja:'日本語 · Tiếng Nhật',vi:'Tiếng Việt',en:'English',mix:'Nhật – Việt'}[l]||l)}
function flashLevel(){return category==='TOK'?'WORK':category==='JPT'?'LIFE':category}
function title(){return CATS.find(x=>x[0]===category)?.[1]||category}
function selectView(){document.querySelectorAll('main.shell>section').forEach(s=>s.hidden=true);const b=$('bjtApp');if(b)b.hidden=true;const j=$('jlptView');if(j)j.style.display='none';root.hidden=false;document.querySelectorAll('.main-nav [aria-current]').forEach(b=>b.setAttribute('aria-current','false'));document.querySelector('[data-course-nav]')?.setAttribute('aria-current','page');window.scrollTo({top:0})}
function top(){return '<header class="fs-header"><div><button class="fs-back" data-fs="home">← Hôm nay</button><h1>Bài học theo chủ đề</h1></div><button data-fs="flash" class="fs-outline">Ôn Flashcard</button></header><nav class="fs-nav" aria-label="Môn học">'+CATS.map(([id,label])=>'<button data-fs-cat="'+id+'" aria-pressed="'+(category===id)+'">'+label+'</button>').join('')+'</nav>'}
function rows(){
 const docs=docGroup();let filtered=docs;
 if(category==='TOK'){const preferred=edition||'ja';filtered=docs.filter(d=>d.lang===preferred||d.label==='Tokutei · Taxi');if(!group)filtered=docs.filter(d=>d.lang==='ja');}
 const q=norm(query);return filtered.flatMap(d=>d.lessons.map(l=>({d,l}))).filter(x=>!q||norm(x.d.label+' '+x.l.title).includes(q));
}
function list(){
 current=null;showAnswer=false;const groups=[...new Set(allDocs().map(groupOf))];if(group&&!groups.includes(group))group='';
 const rr=rows(),count=rr.filter(({l})=>S.done[l.id]).length;let last=S.lastBy[category];const r=last&&allDocs().flatMap(d=>d.lessons.map(l=>({d,l}))).find(x=>x.l.id===last.id)
 root.innerHTML=top()+'<div class="fs-hero"><div><h2>'+E(title())+'</h2><p>'+rr.length.toLocaleString('vi-VN')+' bài học · '+count+' đã hoàn thành</p></div>'+(r?'<button data-fs-open="'+E(r.l.id)+'" class="fs-primary">Tiếp tục · '+E(r.l.title)+' →</button>':'')+'</div><div class="fs-filter"><label>Chủ đề<select id="fsGroup"><option value="">Tất cả chủ đề</option>'+groups.map(g=>'<option '+(group===g?'selected':'')+' value="'+E(g)+'">'+E(g)+'</option>').join('')+'</select></label>'+(category==='TOK'&&group==='Tokutei · Xe tải'?'<label>Ngôn ngữ<select id="fsEdition">'+[['ja','Tiếng Nhật'],['vi','Tiếng Việt'],['en','English']].map(([l,t])=>'<option value="'+l+'" '+((edition||'ja')===l?'selected':'')+'>'+t+'</option>').join('')+'</select></label>':'')+'<label>Tìm bài<input type="search" id="fsSearch" value="'+E(query)+'" placeholder="Tên chủ đề hoặc bài học"></label></div><div class="fs-lessons" id="fsResults">'+results(rr)+'</div>';
 $('fsGroup').onchange=e=>{group=e.target.value;edition='';limit=30;list()};if($('fsEdition'))$('fsEdition').onchange=e=>{edition=e.target.value;limit=30;list()};$('fsSearch').oninput=e=>{query=e.target.value;limit=30;$('fsResults').innerHTML=results(rows())}
}
function results(rr){if(!rr.length)return '<p class="fs-empty">Không tìm thấy bài phù hợp.</p>';return rr.slice(0,limit).map(({d,l},i)=>'<button class="fs-lesson" data-fs-open="'+E(l.id)+'"><span class="fs-lesson-icon">'+(S.done[l.id]?'✓':'学')+'</span><span><small>'+E(d.label)+(d.category==='Tokutei'?' · '+E(langText(d.lang)):'')+'</small><strong>'+E(l.title)+'</strong></span><span class="fs-arrow">›</span></button>').join('')+(rr.length>limit?'<button data-fs="more" class="fs-outline fs-more">Xem thêm '+Math.min(30,rr.length-limit)+' bài</button>':'')}
function find(id){for(const d of manifest.docs){const l=d.lessons.find(x=>x.id===id);if(l)return {d,l}}return null}
function controls(d,l){const ix=d.lessons.indexOf(l),before=d.lessons[ix-1],after=d.lessons[ix+1];return '<div class="fs-reader-nav"><button data-fs="list">← Danh sách bài học</button><div>'+(before?'<button data-fs-open="'+E(before.id)+'">‹ Bài trước</button>':'')+(after?'<button data-fs-open="'+E(after.id)+'">Bài sau ›</button>':'')+'</div></div>'}
function renderItems(parts,doc,lesson){
 const N=window.AURORA_STUDY_NORMALIZE,HV=window.AURORA_HANVIET_MAP||{};
 let answer=false,hasAnswer=false;const arr=[];
 const isAnswer=t=>/^\s*Đáp án(?:\s+bài|\s+và|\s*$|\s*[:：])/i.test(t);
 const say=()=>'<button class="fs-say" data-fs-speak aria-label="Nghe phát âm"><span aria-hidden="true">♪</span></button>';
 function item(k,t){
  if(k!=='image'&&isAnswer(t)){answer=true;hasAnswer=true}
  const cls=answer?' fs-answer':'';
  if(k==='image'&&/^[A-Za-z0-9+/=]+$/.test(t))return '<figure class="fs-figure'+cls+'"><img loading="lazy" alt="Hình minh họa của bài học" src="data:image/jpeg;base64,'+t+'"></figure>';
  const pure=N.lineLang(t)==='ja',c=k==='head'?'fs-subheading':k==='reading'?'fs-reading':'fs-line';
  return '<div class="'+c+cls+(pure&&k!=='reading'?' fs-jp':'')+'"><span '+(pure?'lang="ja"':'')+'>'+E(t)+'</span>'+(pure&&k!=='reading'&&t.length>1?say():'')+'</div>'
 }
 function card(x){
  const rawHV=N.isVocabulary(doc)?N.hv(x.term,x.sourceHV,HV):{text:''};const lex=window.AURORA_LEXICON.meta(x.term,rawHV.text);const hv={...rawHV,text:lex.hanviet};const r=x.reading;
  const meta=(r.text?'<span class="fs-card-reading" lang="ja">'+E(r.text)+'</span>':r.source?'<span class="fs-card-reading fs-reading-partial" lang="ja" title="Chú âm từng chữ từ nguồn, chưa xác định toàn bộ cách đọc">'+E(r.source)+'</span>':'')+(hv.text?'<span class="fs-hanviet" title="'+E(hv.kind==='source'?'Âm Hán Việt theo tài liệu':hv.kind==='partial'?'Tài liệu hoặc từ điển chỉ có âm một phần':'Âm Hán Việt theo từng chữ Kanji')+'">'+(hv.kind==='partial'?'Hán Việt (một phần)':'Hán Việt')+': <strong>'+E(hv.text)+'</strong></span>':'');
  const before=answer;let content='';
  for(let i=0;i<x.body.length;i++){
   const [k,t]=x.body[i],next=x.body[i+1];
   if(!answer&&k==='line'&&N.lineLang(t)==='ja'&&next?.[0]==='line'&&N.lineLang(next[1])==='vi'&&!isAnswer(next[1])){
    content+='<div class="fs-example"><div class="fs-example-jp fs-jp"><span lang="ja">'+E(t)+'</span>'+say()+'</div><div class="fs-example-vi">'+E(next[1])+'</div></div>';i++;continue
   }
   content+=item(k,t)
  }
  return '<section class="fs-vocab-card'+(before?' fs-answer':'')+'"><div class="fs-card-main"><div class="fs-card-term"><span lang="ja">'+E(lex.term)+'</span>'+say()+'</div>'+(meta?'<div class="fs-card-meta">'+meta+'</div>':'')+window.AURORA_LEXICON.originHTML(x.term)+(lex.label?'<span class="aurora-lex-type">'+E(lex.label)+'</span>':'')+'<p class="fs-card-meaning">'+E(x.meaning)+'</p>'+(lex.note?'<p class="aurora-lex-related">'+E(lex.note)+'</p>':'')+(lex.related.length?'<p class="aurora-lex-related">Cùng nhóm: '+E(lex.related.join(' · '))+'</p>':'')+'</div>'+(content?'<div class="fs-card-examples">'+content+'</div>':'')+'</section>'
 }
 const structured=N.isStructured(doc)&&lesson!==doc.lessons[0];
 for(const p of parts){
  const valid=p.items.filter(i=>Array.isArray(i)&&i.length>=2),lines=[];
  if(structured){for(const x of N.pageCards(valid)){if(x.type==='card')lines.push(card(x));else lines.push(item(...x.item))}}
  else{for(const [k,t] of N.general(valid))lines.push(item(k,t))}
  if(lines.length)arr.push('<article class="fs-part'+(structured?' fs-card-page':'')+'" data-part="'+p.p+'">'+lines.join('')+'</article>')
 }
 return {html:arr.join(''),hasAnswer};
}
async function openLesson(id,restore=false){const r=find(id);if(!r)return;const n=++request;current=r;category=byCat(r.d);group=groupOf(r.d);edition=r.d.lang;showAnswer=false;selectView();const {d,l}=r;root.innerHTML=top()+controls(d,l)+'<div class="fs-reader-title"><small>'+E(d.label)+' · '+E(langText(d.lang))+'</small><h2>'+E(l.title)+'</h2><p role="status">Đang tải bài học…</p></div>';try{const result=await Promise.all(l.refs.map(async ref=>{const p=await loadChunk(ref.file);return p.units.filter(u=>u.id===l.id).flatMap(u=>u.parts)}));if(n!==request||root.hidden)return;const parts=result.flat();if(!parts.length)throw Error('empty');const view=renderItems(parts,d,l);root.innerHTML=top()+controls(d,l)+'<div class="fs-reader-title"><small>'+E(d.label)+' · '+E(langText(d.lang))+'</small><h2>'+E(l.title)+'</h2><p>Nghe câu tiếng Nhật bằng giọng tổng hợp · đánh dấu đã học khi hoàn thành</p><div class="fs-reader-actions">'+(view.hasAnswer?'<button data-fs="answer" aria-pressed="false">Hiện đáp án và giải thích</button>':'')+(category==='TOK'&&d.label==='Tokutei · Xe tải'?'<button data-fs="languages">Đổi bản Nhật / Việt / Anh</button>':'')+'<button data-fs="flash">Ôn Flashcard cùng chủ đề</button></div></div><div class="fs-reader" id="fsReader">'+view.html+'</div><div class="fs-finish"><button class="fs-primary" data-fs="done">'+(S.done[l.id]?'✓ Đã học · bỏ đánh dấu':'Đánh dấu đã học')+'</button>'+controls(d,l)+'</div><p class="fs-source">Nguồn '+(d.category==='Tokutei'?'Giáo trình ôn tập Tokutei theo ngành vận tải':'ViMai · vimai.jp')+' · Phần '+l.start+'–'+l.end+' của tài liệu gốc.</p>';S.lastBy[category]={id:l.id,y:restore?S.lastBy[category]?.y||0:0};S.last=S.lastBy[category];save();if(restore&&S.last.y)requestAnimationFrame(()=>window.scrollTo(0,S.last.y))}catch(e){if(n!==request||root.hidden)return;root.innerHTML=top()+controls(d,l)+'<div class="fs-error"><h2>'+E(l.title)+'</h2><p>Chưa tải được bài học. Kiểm tra mạng hoặc cập nhật trình duyệt rồi thử lại.</p><button data-fs-open="'+E(l.id)+'">Thử lại</button></div>'}}
async function open(cat='BJT'){category=CATS.some(x=>x[0]===cat)?cat:'BJT';group='';query='';edition='';limit=30;current=null;request++;selectView();root.innerHTML=top()+'<p class="fs-empty">Đang tải danh mục bài học…</p>';try{await getManifest();if(!root.hidden)list()}catch(e){root.innerHTML=top()+'<p class="fs-empty">'+E(e.message)+'</p><button data-fs-cat="'+category+'">Thử lại</button>'}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-full-study],#bjtNav [data-tab="full"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();open(b.dataset.fullStudy||'BJT')},true);
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.fsCat){open(b.dataset.fsCat);return}if(b.dataset.fsOpen){openLesson(b.dataset.fsOpen,S.lastBy[category]?.id===b.dataset.fsOpen);return}if(b.hasAttribute('data-fs-speak')){window.AURORA_VOICE.play(b.previousElementSibling.textContent);return}switch(b.dataset.fs){case'home':document.querySelector('[data-area="home"]')?.click();break;case'flash':window.AURORA_DECKS?.open(flashLevel());break;case'list':request++;list();window.scrollTo({top:0});break;case'more':limit+=30;$('fsResults').innerHTML=results(rows());break;case'answer':showAnswer=!showAnswer;$('fsReader')?.classList.toggle('show-answers',showAnswer);b.setAttribute('aria-pressed',String(showAnswer));b.textContent=showAnswer?'Ẩn đáp án':'Hiện đáp án và giải thích';break;case'done':if(!current)return;const id=current.l.id;if(S.done[id])delete S.done[id];else S.done[id]=Date.now();save();b.textContent=S.done[id]?'✓ Đã học · bỏ đánh dấu':'Đánh dấu đã học';break;case'languages':request++;list();window.scrollTo({top:0});break}});
let timer;window.addEventListener('scroll',()=>{if(root.hidden||!current||!$('fsReader'))return;clearTimeout(timer);timer=setTimeout(()=>{if(!current||root.hidden)return;S.lastBy[category]={id:current.l.id,y:window.scrollY};S.last=S.lastBy[category];save()},350)},{passive:true});
window.AURORA_FULL_STUDY={open};
})();
