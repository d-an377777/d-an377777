const allPatterns=()=>{
 const clean=x=>String(x||'').normalize('NFKC').replace(/[〜～\s・]/g,'');
 const alias={'いかんでは':'いかんで','〜なくしては':'なくして','なくしては':'なくして'};
 const merged=new Map();
 G.forEach((g,i)=>{
   const key=clean(g.pattern),item={id:'g126-'+i,form:g.pattern,meaning:g.meaning,structure:g.form,gap:g.example,translation:g.translation,trap:g.note,chapter:g.chapter};
   const existing=merged.get(key);
   if(existing){existing.meaning+='；'+item.meaning;existing.structure+='\n'+item.structure;existing.gap+='\n'+item.gap;existing.translation+='\n'+item.translation;existing.trap+='；'+item.trap;}
   else merged.set(key,item);
 });
 const items=[...merged.values()],seen=new Set(items.map(p=>clean(p.form))),lexical=new Set(vocab.map(w=>clean(w.kanji)));
 const old=[...D.patterns,...D.newGrammar.map((g,i)=>({id:'extra'+i,form:g[0],meaning:g[1],structure:g[2],gap:g[3],translation:g[4],trap:g[5],chapter:-2}))];
 const extra=[];
 old.forEach(p=>{const key=clean(alias[p.form]||p.form);if(!key||seen.has(key)||lexical.has(key))return;seen.add(key);extra.push(p)});
 return [...items,...extra];
};

