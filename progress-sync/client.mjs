import {summarize} from './summary.mjs';
const KEY='aurora_baby_summary_sync_v1';
const path='/api/study-progress-sync';
const delay=20000;
const encoder=new TextEncoder();
let cfg=read(KEY)||{}, index={}, syncing=false, last='', timer, ready=false, active=false;
const hex = bytes => Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
const valid = s => /^[a-f0-9]{64}$/.test(s||'');
function read(key) {try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function write(){localStorage.setItem(KEY,JSON.stringify(cfg))}
let dialog, status, preview, token, save, stop, button;
const data=()=>summarize(localStorage,index);
function say(s){if(status)status.textContent=s}
function print(){
  if(!preview)return;
  preview.textContent=data().map(p=>{
    const prefix=p.track==='bjt'?'BJT J2':'JLPT N2';
    const extras=p.weak.map(x=>x.label+' '+x.correct+'/'+x.attempts).join(', ');
    const exam=p.recentExam.length?' · Bài thử gần nhất: '+p.recentExam.map(x=>x.label+' '+x.correct+'/'+x.attempts).join(', '):'';
    return prefix+': '+p.days+'/90 ngày · đúng '+p.correct+'/'+p.attempts+' lượt Study Lab · '+p.due+' thẻ đến hạn'+(p.lastDay?' · học gần nhất '+p.lastDay:'')+(extras?' · cần ôn: '+extras:'')+exam;
  }).join('\n\n');
}
async function send(force=false) {
  if(!ready||!active||!valid(cfg.token)||syncing||!navigator.onLine)return;
  const snapshot=JSON.stringify(data());
  if(!force && snapshot===last)return;
  syncing=true;
  const device=cfg.device, secret=cfg.token;
  try {
    if(!force && !last && cfg.lastSignature===await digest(snapshot)){last=snapshot;return}
    if(!active||cfg.token!==secret)return;
    say('Đang gửi bản tóm tắt…');
    const payload=JSON.stringify({version:1,device,at:Date.now(),tracks:JSON.parse(snapshot)});
    const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const signature=hex(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(payload))));
    if(!active||cfg.token!==secret)return;
    const result=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload,signature}),keepalive:true,cache:'no-store',signal:AbortSignal.timeout(45000)});
    const reply=await result.json();
    if(!result.ok||reply.ok!==true)throw Error(reply.error||'Chưa ghi được vào Google Sheets.');
    if(cfg.token!==secret||!active)return;
    last=snapshot;cfg.last=Date.now();cfg.lastSignature=await digest(snapshot);write();
    say('Đã cập nhật Google Sheets lúc '+new Date(cfg.last).toLocaleString('vi-VN')+'.');
    save.textContent='Đồng bộ ngay';
    stop.hidden=false;
    token.hidden=true;
    dialog.querySelector('label').hidden=true;
  } catch(e){ if(active) say((e.message||'Chưa kết nối được.')+' Dữ liệu học trên máy không thay đổi.'); }
  finally{syncing=false}
}
async function digest(s){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))))}
function schedule(){if(!active)return;clearTimeout(timer);timer=setTimeout(()=>send(),delay)}
async function open(){
  dialog.showModal();
  print();
  try {
    const result=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(8000)});
    const info=await result.json();
    ready=info.configured===true;save.disabled=!ready;
    if(!ready)say('Chưa thiết lập Google Sheet đích. Bạn vẫn có thể xem bản tóm tắt bên dưới.');
    else say(cfg.last?'Lần cuối: '+new Date(cfg.last).toLocaleString('vi-VN')+'.':'Chưa bật. Nhập mã ghép riêng nếu bạn muốn chia sẻ bản tóm tắt này.');
    if(active&&cfg.last)schedule();
  } catch{say('Không kiểm tra được kết nối. Không có tiến độ nào bị thay đổi.')}
}
function start(){
  if(!crypto.subtle||typeof HTMLDialogElement==='undefined')return;
  const css=document.createElement('style');css.textContent='.baby-sync-launch{font:inherit;padding:.55rem .8rem;border-radius:1rem;cursor:pointer}.baby-sync-dialog{box-sizing:border-box;width:min(94vw,36rem);max-height:86vh;padding:1.15rem;border:1px solid #6b89a8;border-radius:1.1rem;background:#132136;color:#f7faff;font:inherit}.baby-sync-dialog::backdrop{background:#07121dbb}.baby-sync-dialog h2{margin:.2rem 0}.baby-sync-dialog p{line-height:1.48}.baby-sync-dialog pre{white-space:pre-wrap;font:inherit;line-height:1.5;background:#0e1929;padding:1rem;border-radius:.65rem}.baby-sync-dialog button,.baby-sync-dialog input{margin:.25rem;padding:.55rem .7rem;font:inherit}.baby-sync-dialog input{box-sizing:border-box;width:96%;color:#121c2a;background:#fff;border-radius:.45rem}.baby-sync-dialog [hidden]{display:none!important}';
  document.head.append(css);
  dialog=document.createElement('dialog');dialog.className='baby-sync-dialog';dialog.setAttribute('aria-labelledby','baby-sync-title');
  dialog.innerHTML='<form method="dialog"><button aria-label="Đóng">×</button></form><h2 id="baby-sync-title">Ôn cùng trợ lý</h2><p>Dùng Google Sheets riêng để trợ lý đọc tiến độ khi bạn yêu cầu ôn. Chỉ gửi số liệu học; không gửi ghi chú, nội dung bài, đáp án, clip, nhạc hay mã sao lưu cũ. Dữ liệu học trên web không bị ghi đè hoặc xoá.</p><pre data-preview></pre><p data-status role="status">Đang kiểm tra…</p><label>Mã ghép riêng <input type="password" autocomplete="off" autocapitalize="none" spellcheck="false" inputmode="text" data-code></label><button type="button" data-save disabled>Bật chia sẻ & đồng bộ</button><button type="button" data-stop hidden>Ngừng chia sẻ trên máy này</button>';
  document.body.append(dialog);
  status=dialog.querySelector('[data-status]');preview=dialog.querySelector('[data-preview]');token=dialog.querySelector('[data-code]');
  save=dialog.querySelector('[data-save]');stop=dialog.querySelector('[data-stop]');
  active=valid(cfg.token);
  if(active&&cfg.last){dialog.querySelector('label').hidden=true;save.textContent='Đồng bộ ngay';stop.hidden=false}
  button=document.createElement('button');button.type='button';button.className='baby-sync-launch';button.textContent='Ôn cùng trợ lý';button.onclick=open;
  (document.querySelector('.top-tools, .topbar, .header-inner, header')||document.body).append(button);
  save.onclick=()=>{
    if(!active||!cfg.last){const t=(token.value.trim()||cfg.token||'').toLowerCase();if(!valid(t)){say('Nhập mã ghép riêng gồm 64 ký tự từ Google Sheet. Không dùng mật khẩu Google hay mã sao lưu cũ.');return}
      cfg={device:cfg.device||hex(crypto.getRandomValues(new Uint8Array(12))),token:t};
      try{write()}catch{say('Trình duyệt không lưu được thiết lập. Chưa gửi dữ liệu.');return}active=true;token.value='';stop.hidden=false;
    }
    send(true)
  };
  stop.onclick=()=>{active=false;clearTimeout(timer);cfg={};last='';try{localStorage.removeItem(KEY)}catch{}token.hidden=false;dialog.querySelector('label').hidden=false;save.textContent='Bật chia sẻ & đồng bộ';stop.hidden=true;say('Đã ngừng gửi trên máy này. Bản tóm tắt đã gửi vẫn ở trong Google Sheet của bạn.')};
  window.addEventListener('online',()=>send());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)send()});
  window.addEventListener('storage',e=>{if(e.key===KEY){cfg=read(KEY)||{};active=valid(cfg.token)}else schedule()});
  document.addEventListener('click',e=>{if(!dialog.contains(e.target))schedule()},{passive:true});
  setInterval(()=>{if(!document.hidden)send()},60000);
  fetch('/progress-sync/lab-tags.json',{cache:'force-cache'}).then(r=>r.json()).then(x=>{index=x;print();if(active)return fetch(path,{cache:'no-store'}).then(r=>r.json()).then(s=>{ready=s.configured===true;schedule()})}).catch(()=>{});
}
start();
