(function(root,factory){const api=factory(root.AURORA_LEXICON_DATA);if(typeof module==='object'&&module.exports)module.exports=factory;else root.AURORA_LEXICON=api})(typeof window!=='undefined'?window:globalThis,function(data){
'use strict';const D=data||{english:{},pairs:[],aliases:[],fixes:{},hv:{},notes:{}},E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').normalize('NFKC').replace(/\s+/gu,'').trim(),display=s=>D.fixes[norm(s)]?.[0]||String(s??'').trim();
const parent=new Map(),types=new Map();
function find(k){if(!parent.has(k))parent.set(k,k);let p=parent.get(k);if(p!==k){p=find(p);parent.set(k,p)}return p}
function link(a,b){const p=find(a),q=find(b);if(p!==q)parent.set(q,p)}
for(const [a,b] of D.pairs){link(a,b);types.set(a,'Dạng danh từ / thân động từ');types.set(b,'Động từ')}
for(const [a,b] of D.aliases)link(a,b);
const groups=new Map();for(const k of parent.keys()){const id=find(k);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(k)}
const term=s=>norm(display(s));
function related(s){const k=term(s);if(!parent.has(k))return[];return(groups.get(find(k))||[]).filter(x=>x!==k)}
function origin(s){let k=term(s);if(!D.english[k])return null;let value=D.english[k];return {label:value.endsWith('~')?'Gốc tiếng Anh · cách dùng Nhật':value.includes(' / ')?'Gốc tiếng Anh (tùy nghĩa)':'Gốc tiếng Anh',value:value.replace(/~$/,'')}}
function meta(s,hv=''){const k=term(s),fix=D.fixes[norm(s)],o=origin(s);return {term:display(s),hanviet:fix?.[1]||D.hv[k]||hv,readingFix:fix?.[0]&&/^[ァ-ヺー]+$/u.test(fix[0])?fix[0]:'',label:fix?.[2]||types.get(k)||'',note:D.notes[k]||'',origin:o,related:related(s)}}
function originHTML(s){const o=origin(s);return o?'<small class="aurora-lex-origin">'+E(o.label)+': <b lang="en">'+E(o.value)+'</b></small>':''}
function details(s){const a=meta(s),out=[];if(a.origin)out.push([a.origin.label,a.origin.value]);if(a.label)out.push(['Loại từ / cách dùng',a.label]);if(a.note)out.push(['Phân biệt',a.note]);if(a.related.length)out.push(['Cùng nhóm từ',a.related.join(' · ')]);return out}
function lessonRows(rows,render){const buckets=new Map(),order=[],seen=new Map();for(const w of rows){const k=term(w.kanji),meaning=String(w.nghia||'').normalize('NFC').trim(),reading=norm(w.hira),signature=k+'|'+reading+'|'+meaning;const prior=seen.get(signature);if(prior){if(w.example&&w.example!==prior.example&&!prior.lexExamples.some(e=>e[0]===w.example))prior.lexExamples.push([w.example,w.exMeaning||'']);continue}const copy={...w,lexExamples:[]};seen.set(signature,copy);const id=parent.has(k)?'g:'+find(k):'s:'+k+'|'+reading;let g=buckets.get(id);if(!g){g=[];buckets.set(id,g);order.push(g)}g.push(copy)}
return order.map(g=>g.length===1?render(g[0]):'<section class="aurora-lex-family"><header><strong>Nhóm từ liên quan</strong><small>'+g.length+' cách dùng / biến thể</small></header>'+g.map(render).join('')+'</section>').join('')}
return Object.freeze({meta,display,origin,originHTML,details,related,lessonRows});
});
