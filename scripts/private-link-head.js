(()=>{
'use strict';
// The unlock key arrives only in the URL fragment, never in a request.
// Strip it before any other page JS can read the address; do not persist the key.
const prefix='#n1-import=',noticeKey='aurora_n1_private_link_notice';
let pending=null,working=false;
function consume(){
 const h=location.hash;
 if(!h.startsWith(prefix))return;
 const value=h.slice(prefix.length);
 const url=new URL(location.href);url.hash='';url.searchParams.delete('n1-private-import');
 history.replaceState(history.state,'',url.pathname+url.search);
 if(!/^[0-9a-f]{64}$/i.test(value)){pending=Promise.resolve({error:'Liên kết nhập từ N1 không hợp lệ.'});return}
 pending=(async()=>{
  try{
   const key=Uint8Array.from(value.match(/../g),s=>parseInt(s,16));
   const resp=await fetch('/n1-personal.enc',{credentials:'same-origin',cache:'no-store'});
   if(!resp.ok)throw Error('Không tải được gói từ vựng cá nhân.');
   const bytes=Uint8Array.from(atob((await resp.text()).trim()),c=>c.charCodeAt(0));
   if(bytes.length<29)throw Error('Gói từ vựng không hợp lệ.');
   const aes=await crypto.subtle.importKey('raw',key,{name:'AES-GCM'},false,['decrypt']);
   key.fill(0);
   const restored=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},aes,bytes.slice(12));
   return{data:JSON.parse(new TextDecoder().decode(restored))};
  }catch{return{error:'Không mở được gói từ N1 riêng. Anh hãy mở lại liên kết nhập hoặc dùng tệp JSON.'}}
 })()
}
function message(text,fail=false){
 document.getElementById('aurora-n1-import-result')?.remove();
 const box=document.createElement('div');box.id='aurora-n1-import-result';box.setAttribute('role','status');
 Object.assign(box.style,{position:'fixed',top:'max(12px,env(safe-area-inset-top))',left:'12px',right:'12px',maxWidth:'560px',margin:'0 auto',zIndex:'2147483000',padding:'16px',borderRadius:'14px',background:fail?'#73433a':'#1f4936',color:'#fff',boxShadow:'0 6px 24px #0005',fontSize:'15px',lineHeight:'1.5'});
 const p=document.createElement('div');p.textContent=text;box.appendChild(p);
 const close=document.createElement('button');close.type='button';close.textContent='Đã hiểu';Object.assign(close.style,{marginTop:'10px',padding:'6px 12px',background:'#fff',color:'#123',border:'none',borderRadius:'8px'});close.addEventListener('click',()=>box.remove());box.appendChild(close);document.body.appendChild(box);
}
async function run(){
 if(!pending||working||!window.AURORA_PRIVATE_VOCAB)return;
 working=true;const work=pending;pending=null;
 message('Đang nhập bộ từ N1 riêng…');
 const result=await work;
 if(result.error){message(result.error,true);working=false;return}
 try{
  const res=window.AURORA_PRIVATE_VOCAB.process(result.data);
  const fmt=n=>n.toLocaleString('vi-VN');
  const summary=res.added?'Đã nhập '+fmt(res.added)+' từ N1 mới. Bỏ qua '+fmt(res.skipped)+' từ trùng. Tiến độ học cũ được giữ nguyên.':'Bộ từ N1 riêng đã có trên thiết bị: không thêm từ trùng.';
  if(res.added){
   try{sessionStorage.setItem(noticeKey,summary+' Vào Flashcard → N1 → Từ N1 nhập riêng.')}catch{}
   location.reload();
  }else{message(summary);working=false}
 }catch(e){message(e.message||'Không thể nhập từ vựng.',true);working=false}
}
consume();
window.addEventListener('hashchange',()=>{consume();if(document.readyState!=='loading')run()});
document.addEventListener('DOMContentLoaded',()=>{
 let previous='';try{previous=sessionStorage.getItem(noticeKey)||'';sessionStorage.removeItem(noticeKey)}catch{}
 if(previous)message(previous);
 run();
},{once:true});
})();
