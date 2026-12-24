(()=>{
'use strict';
const rows=window.AURORA_INTEGRATED_ROWS||[],get=id=>JSON.parse(document.getElementById(id).textContent),set=(id,o)=>document.getElementById(id).textContent=JSON.stringify(o);
const n=(s,g=false)=>String(s||'').normalize('NFKC').replace(g?/\([^)]*\)|（[^）]*）/gu:/(?!)/g,'').toLowerCase().replace(/[\s〜～~・　]/gu,'').replace(/^[。！？]+|[。！？]+$/gu,'');
const oldP=(()=>{try{return JSON.parse(localStorage.getItem('aurora.vimai.progress.v1')||'{}')}catch{return{}}})();
const titles={'BJT':'BJT','JLPT N1':'N1','JLPT N2':'N2','JLPT N3':'N3','JLPT N4':'N4','JLPT N5':'N5','JLPT N5–N3 bổ sung':'N3','Chuyên ngành':'WORK','Giao tiếp':'LIFE'};
const bookNames={'co-khi':'Cơ khí','kaigo':'Kaigo','lai-xe-tai':'Lái xe tải','taxi':'Taxi','o-to':'Sửa ô tô','xay-dung':'Xây dựng','nha-hang-khach-san':'Nhà hàng · khách sạn','thuc-pham':'Chế biến thực phẩm','nong-nghiep':'Nông nghiệp'};
const names=Object.entries(bookNames);
function group(file,lev){if(lev==='WORK')return names.find(([k])=>file.includes(k))?.[1]||file.replace(/\.pdf$/,'').replace(/-/g,' ');if(lev==='LIFE')return 'Giao tiếp hằng ngày';if(file.includes('bo-sung'))return 'N5–N3 · Từ bổ sung';return 'Từ vựng & ứng dụng'}
const N=window.AURORA_STUDY_NORMALIZE,HV=window.AURORA_HANVIET_MAP||{},sourceByTerm=new Map();for(const c of rows)if(c[4]==='vocab'&&c[6]&&!sourceByTerm.has(n(c[0])))sourceByTerm.set(n(c[0]),c);
function enrich(r){const term=r.kanji||r.word;if(!term||r.grammar||!N)return;const known=sourceByTerm.get(n(term)),a=N.hv(term,'',HV);if(!r.hanviet){const h=known?.[6]||a.text,kind=known?.[9]||a.kind;if(h)r.hanviet=h+(kind==='partial'?' (một phần)':'')}if(!r.hira&&known?.[1])r.hira=known[1]}
const bank={},seenV=new Set(),seenG=new Set(),seenP=new Set(),used=new Set();for(let i=0;i<10;i++){const id='local-data-'+i,o=get(id);bank[i]=o;for(const r of o.data){enrich(r);used.add(r.rowIdx);if(r.kanji)seenV.add(n(r.kanji));if(r.grammar)seenG.add(n(r.grammar,true))}}
for(const x of rows){if(!Array.isArray(x)||x.length<6)continue}
function stable(c){let h=2166136261;for(const ch of c[4]+'|'+n(c[0],c[4]==='grammar'))h=Math.imul(h^ch.charCodeAt(0),16777619);let i=6000000000+(h>>>0);while(used.has(i))i++;used.add(i);return i}
const pending=rows.filter(c=>Array.isArray(c)&&c.length>=6&&c[0]&&c[2]&&titles[c[5]]),special={WORK:[],LIFE:[]},kanji={N5:[],N4:[],N3:[],N2:[],N1:[]},seenK=new Set(),foundation={N5:[],N4:[]};
const map={BJT:[0,null],N1:[4,5],N2:[1,3],N3:[6,7]};
const migration=[];
function use(c){const [term,reading,meaning,file,type,category,hanviet,example,exMeaning,hvKind]=c,lev=titles[category],g=type==='grammar',phrase=type==='phrase',key=n(term,g),seen=g?seenG:phrase?seenP:seenV;if(type==='kanji'){if(!kanji[lev]||seenK.has(key))return;seenK.add(key);kanji[lev].push({rowIdx:stable(c),kanji:term,hira:reading,hanviet:(hanviet||'')+(hvKind==='partial'?' (một phần)':''),nghia:meaning,chapter:'Kanji',sourceName:'ViMai',integrated:true});return}if(!key||seen.has(key)||(phrase&&seenV.has(key)))return;seen.add(key);let chapter=group(file,lev),row=g?{rowIdx:stable(c),type:'grammar',grammar:term,meaningVN:meaning,meaning,structure:'',example:'',exampleMeaning:'',chapter,sourceName:'ViMai',integrated:true}:{rowIdx:stable(c),kanji:term,hira:reading||'',hanviet:(hanviet||'')+(hvKind==='partial'?' (một phần)':''),nghia:meaning,example:example||'',exMeaning:exMeaning||'',chapter,sourceName:'ViMai',integrated:true,integratedPhrase:phrase};if(lev==='WORK'||lev==='LIFE')special[lev].push(row);else if(lev==='N4'||lev==='N5')foundation[lev].push({g,row});else {const i=map[lev]?.[g?1:0];if(i==null)return;bank[i].data.push(row)}const prior=oldP[type+'|'+n(term)];if(prior?.note)row.integratedNote=prior.note;if(prior?.status||prior?.note)migration.push({lev,term,g,prior})}
for(const c of pending)if(!['N4','N5'].includes(titles[c[5]]))use(c);
for(const i of [0,1,2,3,4,5,6,7,8,9])set('local-data-'+i,bank[i]);
window.AURORA_INTEGRATED={special,kanji,foundation,pending,use,enrich,seenV,seenG,seenP,migration,loaded:rows.length};
})();
