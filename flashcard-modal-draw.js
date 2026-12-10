function draw(fresh){
 const c=current();if(!c){summary();return}
 if(fresh){window.speechSynthesis?.cancel();c.show?.()}
 const done=s.rated.size,left=s.queue.length-done,rated=s.rated.has(s.pos),labels=[['again','Chưa nhớ','1'],['hard','Còn khó','2'],['good','Đã nhớ','3']];
 root.innerHTML=`<div class="fc-top"><button data-fc="close" aria-label="Đóng flashcard">✕</button><div><strong>${esc(s.opts.title||'Flashcard')}</strong><small>Thẻ ${s.pos+1}/${s.queue.length} · Đã đánh giá ${done} · còn ${left} lượt</small><div class="fc-progress"><i style="width:${Math.round(done/s.queue.length*100)}%"></i></div></div><div class="fc-quick-tools" role="group" aria-label="Công cụ flashcard"><button type="button" data-fc="speak" aria-label="Nghe phát âm" title="Nghe phát âm">🎧</button><button type="button" data-fc="lookup" aria-label="Tra cứu kiến thức" title="Tra cứu kiến thức">🔍</button><button type="button" data-fc="note" aria-label="Ghi chú" title="Ghi chú">✎</button></div></div>
 <div class="fc-tools"><select id="fcDir" aria-label="Chiều học">${[['jv','Nhật → Việt'],['vj','Việt → Nhật'],['listen','Nghe → đoán']].map(([k,t])=>`<option value="${k}" ${prefs.dir===k?'selected':''}>${t}</option>`).join('')}</select><button data-fc="reading" aria-pressed="${prefs.reading}">Hiện cách đọc</button><button data-fc="auto" aria-pressed="${prefs.auto}">Tự đọc</button><button data-fc="shuffle">⇄ Trộn</button></div>
 <div class="fc-body"><div class="fc-card ${fresh?'enter':''}" data-flip tabindex="0"><span class="fc-badge">${esc(c.tag?c.tag+' · ':'')}${esc(badge(c))}</span>${s.flipped?back(c):front(c)}</div></div>
 <div class="fc-bottom">${s.flipped?(rated?`<div class="fc-hint">Đã đánh giá thẻ này trong lượt hiện tại · ${esc({again:'Chưa nhớ',hard:'Còn khó',good:'Đã nhớ'}[s.rated.get(s.pos)])}</div>`:`<div class="fc-actions">${labels.map(([v,t,k])=>{const due=c.preview?.(v);return`<button class="fc-${v}" data-fc="rate" data-v="${v}">${t}<small>${due?wait(due):''}${matchMedia('(pointer:fine)').matches?' · phím '+k:''}</small></button>`}).join('')}</div>`):'<button class="fc-flip" data-fc="flip">Lật thẻ</button>'}<div class="fc-sub"><button data-fc="prev">← Thẻ trước</button><button data-fc="flip">↻ ${s.flipped?'Mặt trước':'Xem đáp án'}</button><button data-fc="next">Thẻ sau →</button></div></div>`;
 d.querySelector('.fc-body').scrollTop=0;
 d.querySelector('.fc-card').focus({preventScroll:true});
 if(fresh&&(prefs.dir==='listen'||(prefs.auto&&prefs.dir==='jv')))speak();
 else if(!fresh&&prefs.auto&&prefs.dir==='vj'&&s.flipped)speak();
}


