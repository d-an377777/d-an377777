(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AURORA_ARCADE_CORE=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const key=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
const shuffle=(xs,rng=Math.random)=>{const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function cleanReading(s){return String(s??'').normalize('NFKC').trim().replace(/\s+/g,'').replace(/[ァ-ヶ]/g,x=>String.fromCharCode(x.charCodeAt(0)-96))}
function pool(rows,related=()=>[],rng=Math.random){const out=[],termSeen=new Set(),meaningSeen=new Set();for(const row of shuffle(rows||[],rng)){const term=String(row.term||'').trim(),meaning=String(row.meaning||'').trim(),t=key(term),m=key(meaning);if(!t||!m||!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(term)||term.length>28||meaning.length>180||termSeen.has(t)||meaningSeen.has(m))continue;if(related(term).some(x=>termSeen.has(key(x))))continue;termSeen.add(t);meaningSeen.add(m);out.push({...row,term,meaning,reading:cleanReading(row.reading)})}return out}
function questions(rows,count=10,rng=Math.random){if(rows.length<4)return[];return rows.slice(0,count).map((word,index)=>({word,options:shuffle([word,...shuffle(rows.filter((_,i)=>i!==index),rng).slice(0,3)],rng).map(w=>w.meaning)}))}
function pairs(rows,count=6,rng=Math.random){const chosen=rows.slice(0,count);return {words:chosen,tiles:shuffle(chosen.flatMap((_,id)=>[{id,side:'jp'},{id,side:'vi'}]),rng)}}
function kanaWords(rows,count=6,rng=Math.random){return rows.filter(w=>/^[ぁ-ゖー]{2,9}$/u.test(w.reading)&&/[\p{Script=Han}]/u.test(w.term)).slice(0,count).map(word=>({word,tiles:shuffle(Array.from(word.reading),(rng))}))}
return {key,shuffle,pool,questions,pairs,kanaWords,cleanReading}
});
