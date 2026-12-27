(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AURORA_WRITE_CHECK_CORE=api})(typeof window!=='undefined'?window:globalThis,function(){
const norm=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('vi').replace(/[\s\p{P}\p{S}]+/gu,'');
const kana=s=>norm(s).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const vi=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('vi').replace(/[\p{P}\p{S}]+/gu,' ').trim().replace(/\s+/g,' ');
const alts=s=>{let str=String(s??'');let plain=str.replace(/[(（][^()（）]*[)）]/g,'').trim();return [...new Set([str,plain,...plain.split(/[,;；、/\n]|\s+hoặc\s+/i)].map(x=>x.trim()).filter(Boolean))]};
function grade(field,text,expected){if(!String(text??'').trim())return 'blank';if(!String(expected??'').trim())return 'review';if(field==='hira'){const a=kana(text);return alts(expected).some(v=>kana(v)===a)?'correct':'wrong'}if(field==='nghia'||field==='meaning'){const a=vi(text);return alts(expected).some(v=>vi(v)===a)?'correct':'close'}if(field==='example'){const sample=String(expected).split(' · ')[0];return norm(text)===norm(sample)?'correct':'review'}if(field==='structure')return norm(text)===norm(expected)?'correct':'review';return alts(expected).some(v=>norm(v)===norm(text))?'correct':'wrong'}
return {grade,norm,kana,vi,alts}
});