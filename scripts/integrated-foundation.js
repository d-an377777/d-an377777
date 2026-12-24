(()=>{
const a=window.AURORA_INTEGRATED;if(!a)return;
const el=document.getElementById('foundationBank'),base=JSON.parse(el.textContent);
const norm=(s,g)=>String(s||'').normalize('NFKC').replace(g?/\([^)]*\)|（[^）]*）/gu:/(?!)/g,'').toLowerCase().replace(/[\s〜～~・　]/gu,'').replace(/^[。！？]+|[。！？]+$/gu,'');
for(const u of base){for(const v of u.vocabulary||[]){a.enrich(v);a.seenV.add(norm(v.kanji,false));}for(const g of u.grammar||[])a.seenG.add(norm(g.grammar,true))}
for(const c of a.pending)if(c[5]==='JLPT N5'||c[5]==='JLPT N4')a.use(c);
for(const lev of ['N5','N4']){const v=a.foundation[lev].filter(o=>!o.g).map(o=>o.row),g=a.foundation[lev].filter(o=>o.g).map(o=>o.row),count=Math.max(Math.ceil(v.length/25),Math.ceil(g.length/3));for(let i=0;i<count;i++)base.push({level:lev,title:'Ứng dụng · '+(i+1),vocabulary:v.slice(i*25,i*25+25),grammar:g.slice(i*3,i*3+3)})}
el.textContent=JSON.stringify(base);
})();
