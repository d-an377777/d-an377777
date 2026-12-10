function grammarLegacy(){
  const normalize = value => String(value || '').normalize('NFKC').replace(/[〜～]/g, '').replace(/[\s・]/g, '').toLowerCase();
  const courseForms = new Set(G.map(item => normalize(item.pattern)));
  const isDuplicate = form => {
    const key = normalize(form);
    if (courseForms.has(key)) return true;
    const aliases = { 'いかんでは': 'いかんで', 'なくしては': 'なくして' };
    return courseForms.has(normalize(aliases[key] || ''));
  };
  const old = [
    ...D.patterns.map(item => ({form:item.form,meaning:item.meaning,structure:item.structure,example:item.gap.replace('___',item.form),translation:item.translation,note:item.trap})),
    ...D.newGrammar.map(item => ({form:item[0],meaning:item[1],structure:item[2],example:item[3],translation:item[4],note:item[5]}))
  ];
  const seen = new Set();
  const vocabForms = new Set(vocab.map(word => normalize(word.kanji)));
  const vocabOnly = new Set(['目を通す','お手数','お手隙','不手際','ご足労'].map(normalize));
  return old.filter(item => {
    const key = normalize(item.form);
    if (!key || isDuplicate(item.form) || seen.has(key) || vocabOnly.has(key) || vocabForms.has(key)) return false;
    seen.add(key);
    return true;
  });
}
function patterns(){
  const q = norm(patternQuery);
  const legacy = grammarLegacy();
  const matches = (item, legacyItem=false) => {
    const chapter = legacyItem ? -2 : item.chapter;
    return (patternChapter < 0 || patternChapter === chapter) &&
      (!q || norm([item.pattern || item.form,item.meaning,item.title,item.form,item.structure,item.example,item.translation].join(' ')).includes(q));
  };
  const lessons = G.map((item,index)=>({...item,index})).filter(item=>matches(item));
  const extras = legacy.filter(item=>matches(item,true));
  const completed = S.grammarLessons || (S.grammarLessons = {});
  const doneCount = G.reduce((n,_,i)=>n+(completed[i]?1:0),0);
  const options = Array.from({length:22},(_,i)=>i+1).map(ch=>`<option value="${ch}" ${patternChapter===ch?'selected':''}>Chương ${ch} · ${esc(G.find(x=>x.chapter===ch)?.title||'')}</option>`).join('');
  const chapterCards = Array.from({length:22},(_,j)=>j+1).map(ch=>{
    const items=lessons.filter(item=>item.chapter===ch);
    if(!items.length)return '';
    const nDone=items.filter(item=>completed[item.index]).length;
    return `<details class="card" ${q?'open':''}><summary><b>Chương ${ch} · ${esc(items[0].title)}</b><span class="muted">${nDone}/${items.length} đã học · ${items.length} mẫu</span></summary><div class="two space">${items.map(grammarLessonCard).join('')}</div></details>`;
  }).join('');
  const supplemental=extras.length?`<details class="card" ${q?'open':''}><summary><b>Mẫu câu BJT bổ trợ</b><span class="muted">${extras.length} mục cũ, đã bỏ mục trùng</span></summary><div class="two space">${extras.map(item=>`<article class="card"><div class="tag">Mẫu câu BJT bổ trợ</div><h3 class="jp">${esc(item.form)}</h3><p><b>${esc(item.meaning)}</b></p><p class="muted">${esc(item.structure||'')}</p><p class="jp">${esc(item.example||'')}</p><p>${esc(item.translation||'')}</p><details><summary>Lưu ý</summary><p>${esc(item.note||'')}</p></details></article>`).join('')}</div></details>`:'';
  $('bjtMain').innerHTML=`<h2>Ngữ pháp & mẫu câu BJT · 126 mẫu</h2><p class="muted">22 chương · cấu trúc, cách dùng, ví dụ công sở, bản dịch, lưu ý sắc thái và câu tự kiểm tra. Tiến độ lưu cùng dữ liệu BJT của bạn.</p><div class="card space"><div class="row space"><strong>${doneCount} / 126 mẫu đã học</strong><span class="muted">${Math.round(doneCount/126*100)}%</span></div><progress max="126" value="${doneCount}" aria-label="Tiến độ học ngữ pháp BJT"></progress><div class="row space"><label class="sr" for="bjtPatternSearch">Tìm ngữ pháp</label><input id="bjtPatternSearch" type="search" placeholder="Tìm mẫu, nghĩa hoặc ví dụ…" value="${esc(patternQuery)}"><label>Chủ điểm <select id="bjtPatternChapter"><option value="-1">Tất cả 22 chương</option>${options}<option value="-2" ${patternChapter===-2?'selected':''}>Mẫu câu BJT bổ trợ</option></select></label><span>${lessons.length+extras.length} kết quả</span></div></div>${chapterCards||'<p class="card">Không tìm thấy mẫu phù hợp.</p>'}${patternChapter===-1||patternChapter===-2?supplemental:''}`;
}
function grammarLessonCard(item){
  const done=!!(S.grammarLessons||{})[item.index];
  const peers=G.map((x,i)=>({...x,index:i})).filter(x=>x.chapter===item.chapter&&x.index!==item.index);
  const pool=peers.length>=3?peers:G.map((x,i)=>({...x,index:i})).filter(x=>x.index!==item.index);
  const choices=[{text:item.meaning,ok:true},...pool.slice(0,3).map(x=>({text:x.meaning,ok:false}))];
  const hash=item.index*7+item.chapter;
  choices.sort((a,b)=>((a.text.length+hash)%11)-((b.text.length+hash)%11));
  return `<article class="card"><details><summary><span class="jp">${esc(item.pattern)}</span><span class="muted">${done?'✓ Đã học':'Mẫu '+(item.index+1)}</span></summary><div class="space"><p><b>${esc(item.meaning)}</b></p><p><span class="tag">Cấu trúc</span> ${esc(item.form)}</p><p class="muted">${esc(item.note)}</p><div class="card"><div class="tag">Ví dụ công việc</div><p class="jp" lang="ja">${esc(item.example)}</p><p>${esc(item.translation)}</p></div><div class="card"><b>Tự kiểm tra</b><p class="muted">Câu ví dụ trên diễn đạt ý nào?</p>${choices.map((choice,i)=>`<button class="row space" style="display:flex;width:100%;margin:.35rem 0;text-align:left" data-grammar-quiz="${item.index}" data-grammar-answer="${choice.ok?'1':'0'}">${String.fromCharCode(65+i)}. ${esc(choice.text)}</button>`).join('')}<p class="muted" data-grammar-feedback="${item.index}" role="status"></p></div><button data-grammar-done="${item.index}">${done?'Bỏ đánh dấu đã học':'Đánh dấu đã học'}</button></div></details></article>`;
}
$('bjtMain').addEventListener('click',e=>{
  const b=e.target.closest('[data-grammar-done],[data-grammar-quiz]');if(!b)return;
  if(b.dataset.grammarDone!==undefined){S.grammarLessons||={};S.grammarLessons[b.dataset.grammarDone]=!S.grammarLessons[b.dataset.grammarDone];save();patterns();return;}
  const group=b.parentElement;group.querySelectorAll('[data-grammar-quiz]').forEach(x=>x.disabled=true);
  const feedback=group.querySelector(`[data-grammar-feedback="${b.dataset.grammarQuiz}"]`);
  const answer=G[+b.dataset.grammarQuiz];
  b.classList.add(b.dataset.grammarAnswer==='1'?'primary':'wrong');
  feedback.textContent=b.dataset.grammarAnswer==='1'?'Chính xác. Hãy đọc lại cấu trúc và lưu ý để nhớ sắc thái.':'Chưa đúng. Đáp án: '+answer.meaning+' — '+answer.note;
});



