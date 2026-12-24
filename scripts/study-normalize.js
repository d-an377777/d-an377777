/* ViMai text normalization. Shared by the build-time audit and browser reader.
 * Original data remain unchanged. No fabricated readings: unresolved furigana is labelled as such.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AURORA_STUDY_NORMALIZE=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const jp=/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}々]/u,han=/[\p{Script=Han}々]/u,hanRun=/[\p{Script=Han}々]+/gu;
const kana=/^[\p{Script=Hiragana}\p{Script=Katakana}ー・\s]+$/u;
const fold=s=>String(s??'').normalize('NFKC').replace(/[ァ-ヶ]/g,x=>String.fromCharCode(x.charCodeAt(0)-96));
const termKey=s=>String(s??'').normalize('NFKC').replace(/\s+/gu,'').trim();
const clean=s=>String(s??'').replace(/[\u200b\u200c\u200d\ufeff]/gu,'').trim();
const isJp=s=>jp.test(s)&&!/[À-ÖØ-öø-ỹĐđ]/u.test(s)&&!/[a-z]{3,}/i.test(s.replace(/\b[A-Z0-9]{1,8}\b/g,''));
const hasTerm=s=>isJp(s)||/^[A-Z][A-Z0-9+/. -]{1,14}$/.test(s);
const upperWord=x=>/^[\p{Lu}\p{M}]+$/u.test(x)&&x===x.toUpperCase();
function reading(term,pieces){
 const src=pieces.map(clean).filter(Boolean);
 if(!han.test(term))return {text:'',complete:true,source:src.join(' · ')};
 if(!src.length)return {text:'',complete:false,source:''};
 const fragments=src.map(x=>fold(x).replace(/\s+/g,''));
 const runs=term.match(hanRun)||[],chars=Array.from(term).filter(x=>han.test(x));
 const cleanTerm=fold(term).replace(/\s+/g,'');
 if(fragments.some(x=>!kana.test(x)))return {text:'',complete:false,source:src.join(' · ')};
 // Explicit, already complete source reading: keep it only if all written kana
 // anchors appear in order, with the written prefix and suffix respected.
 if(fragments.length===1&&runs.length>1){
  const f=fragments[0],anchors=cleanTerm.split(/[\p{Script=Han}々]+/gu);let pos=0,ok=true;
  if(anchors[0]&&!f.startsWith(anchors[0]))ok=false;
  if(anchors.at(-1)&&!f.endsWith(anchors.at(-1)))ok=false;
  for(const a of anchors){if(!a)continue;const at=f.indexOf(a,pos);if(at<0){ok=false;break}pos=at+a.length}
  if(ok&&f.length>=chars.length+anchors.join('').length)return {text:f,complete:true,source:src.join(' · ')};
 }
 if(fragments.length===runs.length){
  let i=0;const text=cleanTerm.replace(hanRun,()=>fragments[i++]);return {text,complete:!han.test(text),source:src.join(' · ')};
 }
 if(fragments.length===chars.length){
  let i=0;const text=cleanTerm.replace(/[\p{Script=Han}々]/gu,()=>fragments[i++]);return {text,complete:!han.test(text),source:src.join(' · ')};
 }
 // When all kanji form one group, multiple fragments are reading components.
 if(runs.length===1){const text=cleanTerm.replace(hanRun,()=>fragments.join(''));return {text,complete:!han.test(text),source:src.join(' · ')}}
 return {text:'',complete:false,source:src.join(' · ')};
}
function splitMeaning(term,value){
 const s=clean(value);if(!han.test(term))return {meaning:s,sourceHV:''};
 // Source exports append the Sino-Vietnamese gloss in uppercase behind meaning.
 const tokens=s.split(/\s+/u);let i=tokens.length;
 while(i>0&&upperWord(tokens[i-1])&&tokens[i-1].length<=16)i--;
 const suffix=tokens.slice(i),n=Array.from(term).filter(x=>han.test(x)).length;
 if(i>0&&suffix.length>0&&suffix.length<=n+1&&suffix.some(x=>x.length>1||x==='Y'||/[À-ỸĐ]/u.test(x))&&tokens.slice(0,i).some(x=>/\p{Ll}/u.test(x)))return {meaning:tokens.slice(0,i).join(' '),sourceHV:suffix.join(' ')};
 return {meaning:s,sourceHV:''};
}
function hv(term,source,map){
 const chars=Array.from(term).filter(x=>han.test(x));if(!chars.length)return {text:'',kind:'',complete:true};
 const src=clean(source).toUpperCase();if(src&&src.split(/\s+/u).length===chars.length)return {text:src,kind:'source',complete:true};
 let prior='',known=0;const readings=chars.map(ch=>{if(ch==='々')ch=prior||ch;prior=ch;const r=map?.[ch];if(!r)return ch+' (?)';known++;return String(r).toUpperCase()});
 if(known===chars.length)return {text:readings.join(' '),kind:'character',complete:true};
 if(src)return {text:src,kind:'partial',complete:false};
 if(known)return {text:readings.join(' · '),kind:'partial',complete:false};
 return {text:'',kind:'',complete:false};
}
function boundary(s){return /^(?:Đáp án|Bài tập|Ôn tập|Luyện tập|Tự kiểm tra|Gợi ý|Câu hỏi|Bài [0-9]+\s*\/|[0-9]+[.)]\s)/iu.test(s)}
function lineLang(s){if(isJp(s))return 'ja';if(!jp.test(s)&&/^[0-9０-９]+[.)]?$/.test(s))return 'number';return 'vi'}
function mergeBody(items){
 const out=[];
 for(const x of items){const k=x[0],t=k==='image'?x[1]:clean(x[1]);if(!t)continue;
  if(k!=='line'){out.push([k,t]);continue}
  const p=out.at(-1),lang=lineLang(t),same=p?.[0]==='line'&&lineLang(p[1])===lang;
  if(same&&lang==='ja'&&!/[。！？!?」』）]$/.test(p[1])&&!boundary(t)&&!/^\d+$/.test(t)){p[1]+=t;continue}
  if(same&&lang==='vi'&&!boundary(t)&&!/^Đáp:/i.test(t)&&!/[.!?。！？]$/.test(p[1])){p[1]+=' '+t;continue}
  out.push([k,t]);
 }
 return out;
}
function pageCards(items){
 const result=[];let i=0;
 while(i<items.length){
  const [k,t]=items[i];if(k!=='head'||!hasTerm(clean(t))){result.push({type:'item',item:items[i++]});continue}
  let term='',pieces=[];
  while(i<items.length&&(items[i][0]==='head'||items[i][0]==='reading')){
   const [a,b]=items[i];if(a==='head'&&term&&!hasTerm(clean(b)))break;
   if(a==='head')term+=clean(b);else pieces.push(clean(b));i++;
  }
  if(!term){result.push({type:'item',item:items[i++]});continue}
  const lines=[];while(i<items.length&&items[i][0]!=='head')lines.push(items[i++]);
  const body=mergeBody(lines);
  // Non-vocabulary headings in intro/quiz are retained, not coerced into cards.
  if(!body.length||body[0][0]!=='line'||lineLang(body[0][1])!=='vi'||boundary(body[0][1])){result.push({type:'item',item:['head',term]});if(pieces.length)result.push({type:'item',item:['reading',pieces.join(' · ')]});for(const b of body)result.push({type:'item',item:b});continue}
  const meaning=splitMeaning(term,body.shift()[1]);
  result.push({type:'card',term,pieces,reading:reading(term,pieces),meaning:meaning.meaning,sourceHV:meaning.sourceHV,body});
 }
 return result;
}
// Generic reader: do not join different examples/options or change their order.
// Restore PDF wraps only on long non-terminal lines and coalesce furigana after a heading.
function general(items){
 const out=[];
 for(let i=0;i<items.length;i++){
  let [k,t]=items[i];t=k==='image'?t:clean(t);if(!t)continue;
  if(k==='head'){
   const parts=[];while(items[i+1]?.[0]==='reading')parts.push(clean(items[++i][1]));
   if(parts.length){out.push(['head',t]);const r=reading(t,parts);out.push(['reading',r.text||r.source]);continue}
  }
  if(k==='reading'){const p=out.at(-1);if(p?.[0]==='reading')p[1]+=' · '+t;else out.push([k,t]);continue}
  const p=out.at(-1);if(k==='line'&&p?.[0]==='line'&&!boundary(t)){
   if(isJp(p[1])&&isJp(t)&&p[1].length>=22&&!/[。！？!?」』）]$/.test(p[1])){p[1]+=t;continue}
   if(!isJp(p[1])&&!isJp(t)&&p[1].length>=42&&!/[.!?。！？]$/.test(p[1])&&/^[\p{Ll}\p{M},;)]/u.test(t)){p[1]+=' '+t;continue}
  }
  out.push([k,t]);
 }
 return out;
}
const isVocabulary=d=>/Từ vựng/i.test(d.label);
const isStructured=d=>isVocabulary(d)||/Câu giao tiếp/i.test(d.label);
return Object.freeze({termKey,reading,splitMeaning,hv,pageCards,general,isVocabulary,isStructured,han,fold,lineLang});
});
