'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const N=require('./study-normalize.js');
const unihan=require('./hanviet-map.json');
// Dictionary derived from Unihan 15.1 kVietnamese + source-provided term readings.
// Unicode® data modified; see UNICODE-LICENSE.txt.
function decode(file,key){const b=Buffer.from(fs.readFileSync(file,'utf8').trim(),'base64url'),d=crypto.createDecipheriv('aes-256-gcm',Buffer.from(key,'base64url'),b.subarray(0,12));d.setAuthTag(b.subarray(-16));return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(b.subarray(12,-16)),d.final()])).toString('utf8'))}
function audit(root,key,cards){
 const dir=path.join(root,'private-assets/study-content'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 const map={...unihan},votes=new Map(),termIndex=new Map(),globalIndex=new Map(),files=new Map();
 const stats={docs:manifest.docs.length,units:0,parts:0,bundles:0,vocab:0,readings:0,fragments:0,sourceHV:0,missingReading:0,updatedRows:0,filledHV:0,missingHV:0};
 const lookup=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 for(const doc of manifest.docs)for(const l of doc.lessons){
  stats.units++;
  for(const ref of l.refs){
   let f=files.get(ref.file);if(!f){f=decode(path.join(dir,ref.file),key);files.set(ref.file,f);stats.bundles++}
   const parts=f.units.filter(u=>u.id===l.id).flatMap(u=>u.parts);
   if(parts.length!==ref.pages)throw Error('Lesson page count mismatch: '+l.id+' '+ref.file);
   for(const p of parts){stats.parts++;if(!Array.isArray(p.items)||!p.items.length)throw Error('Empty content: '+l.id+' '+p.p);if(!N.isVocabulary(doc)||l===doc.lessons[0])continue;
    for(const x of N.pageCards(p.items)){if(x.type!=='card')continue;stats.vocab++;const han=Array.from(x.term).filter(ch=>N.han.test(ch));
     if(han.length){if(x.reading.complete&&x.reading.text)stats.readings++;else stats.missingReading++;if(x.pieces.length>1)stats.fragments++;if(x.sourceHV)stats.sourceHV++}
     const hv=x.sourceHV.split(/\s+/u).filter(Boolean);
     if(han.length&&han.length===hv.length)for(let i=0;i<han.length;i++){const ch=han[i];if(ch==='々')continue;let a=votes.get(ch);if(!a){a=new Map();votes.set(ch,a)}a.set(hv[i],(a.get(hv[i])||0)+1)}
     const body=x.body;let ex='',exMeaning='';for(let i=0;i+1<body.length;i++){if(body[i][0]==='line'&&body[i+1][0]==='line'&&N.lineLang(body[i][1])==='ja'&&N.lineLang(body[i+1][1])==='vi'){ex=body[i][1];exMeaning=body[i+1][1];if(/[。！？]$/.test(ex))break}}
     const v={...x,page:p.p,doc:doc.file,ex,exMeaning};lookup(termIndex,doc.file+'|'+N.termKey(x.term),v);lookup(globalIndex,N.termKey(x.term),v);
    }
   }
  }
 }
 for(const [ch,a] of votes){const ranked=[...a.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));if(ranked.length)map[ch]=ranked[0][0].toLowerCase()}
 // Avoid presenting alternate Unihan readings as separate characters.
 for(const ch in map)map[ch]=map[ch].replace(/\s+/g,'/');
 function choose(c){const [term,reading,meaning,file,page,type]=c;if(type!=='vocab')return null;const local=termIndex.get(file+'|'+N.termKey(term))||[];return local.find(x=>x.page===page)||local.find(x=>x.meaning===meaning)||(local.length===1?local[0]:null)||(globalIndex.get(N.termKey(term))||[]).find(x=>x.meaning===meaning)}
 const rows=cards.map(c=>{
  const [term,oldRead,meaning,file,page,type,category]=c,x=choose(c),safeType=type==='vocab'||type==='kanji';
  const parsed=safeType?N.splitMeaning(term,meaning):{meaning,sourceHV:''};
  const a=safeType?N.hv(term,x?.sourceHV||parsed.sourceHV,map):{text:''};
  const hira=x?.reading.complete&&x.reading.text?x.reading.text:oldRead||(!N.han.test(term)&&/^[\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u.test(term)?N.fold(term):'');
  if(x&&hira!==oldRead)stats.updatedRows++;
  if(a.text)stats.filledHV++;else if(safeType&&N.han.test(term))stats.missingHV++;
  return [term,hira,parsed.meaning,file,type,category,a.text,x?.ex||'',x?.exMeaning||'',a.kind||''];
 });
 console.log('Aurora curriculum audit: '+JSON.stringify(stats));
 return {rows,map,stats}
}
module.exports={audit,decode};
