(()=>{
'use strict';
// Remember only the non-extractable key on this device. A build-time digest
// identifies new encrypted card content without embedding any unlock secret.
const revision='__AURORA_CARDS_REVISION__',cache='aurora.vimai.integrated.session.v3',stamp=cache+'.revision';
// The public website uses a shared access code. Only an encrypted key is shipped.
const envelope={"iterations":600000,"salt":"6o4ZWECYQaXKhdS9XVRM1g","iv":"aP-sLovdpU0ihv6_","cipher":"lbTn5dPtaTobYeEHKhkpImq3b8BwVuKFCZQPz39L8Sv0RzpnWC2SBPB1MtGRzB9c"},accessVersion='code-v1';
if(location.hash.startsWith('#study='))history.replaceState(history.state,'',location.pathname+location.search);
const doc=document.documentElement;doc.dataset.auroraAccess='pending';
const css=document.createElement('style');css.textContent=`
html[data-aurora-access] body > :not(#aurora-access-gate){display:none!important}
#aurora-access-gate{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;overflow:auto;padding:24px;background:#101c19;color:#f2f5ef;font:16px/1.55 system-ui,-apple-system,sans-serif}
#aurora-access-gate .ag-card{width:min(100%,420px);padding:28px;background:#192b25;border:1px solid #385448;border-radius:24px;box-shadow:0 18px 60px #0003}
#aurora-access-gate .ag-brand{font-weight:700;letter-spacing:.18em;color:#bcebd5;font-size:13px}
#aurora-access-gate h1{color:#f2f5ef;font:normal 32px/1.2 Georgia,serif;margin:16px 0 10px}
#aurora-access-gate p{color:#b9cfc4;margin:0 0 16px}
#aurora-access-gate label{display:block;font-weight:600;margin-top:20px}
#aurora-access-gate input{display:block;width:100%;box-sizing:border-box;margin:8px 0 12px;padding:13px 14px;min-height:48px;border:1px solid #54766a;border-radius:12px;background:#10211b;color:#fff;font:16px system-ui}
#aurora-access-gate button{width:100%;min-height:48px;border:0;border-radius:12px;background:#bcebd5;color:#112e25;font-weight:700;font-size:16px;cursor:pointer}
#aurora-access-gate .ag-show{width:auto;background:transparent;color:#bcebd5;border:1px solid #43695b;font-size:13px;min-height:36px;padding:0 10px;margin-bottom:14px}
#aurora-access-gate #ag-status{margin:12px 0 0;font-size:14px;color:#ffceb5;min-height:20px}
`;document.head.append(css);
function unlockUI(){delete doc.dataset.auroraAccess;document.getElementById('aurora-access-gate')?.remove()}
function gate(){
 const show=()=>{if(document.getElementById('aurora-access-gate'))return;doc.dataset.auroraAccess='locked';const g=document.createElement('section');g.id='aurora-access-gate';g.setAttribute('aria-label','Truy cập Nihongo Aurora');g.innerHTML='<form class="ag-card"><div class="ag-brand">日本語 · AURORA</div><h1>Chào mừng đến Aurora</h1><p>Nhập mã truy cập để mở kho học tiếng Nhật.</p><label for="ag-code">Mã truy cập</label><input id="ag-code" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required><button class="ag-show" type="button" aria-pressed="false">Hiện mã</button><button type="submit">Vào học →</button><p id="ag-status" role="status"></p></form>';document.body.append(g);const f=g.querySelector('form'),input=g.querySelector('input'),toggle=g.querySelector('.ag-show'),submit=g.querySelector('[type=submit]'),status=g.querySelector('#ag-status');toggle.onclick=()=>{const show=input.type==='password';input.type=show?'text':'password';toggle.textContent=show?'Ẩn mã':'Hiện mã';toggle.setAttribute('aria-pressed',String(show))};f.onsubmit=async e=>{e.preventDefault();submit.disabled=true;status.textContent='Đang kiểm tra mã…';try{const k=await activate(input.value);input.value='';ready=Promise.resolve(k);unlockUI()}catch(e){status.textContent=e.message==='CODE'?'Mã truy cập không đúng. Anh thử lại nhé.':'Chưa thể tải kho học. Kiểm tra mạng rồi thử lại.';submit.disabled=false;input.focus()}}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show,{once:true});else show();
}

function notify(msg){const show=()=>{let n=document.createElement('div');n.className='integrated-notice';n.setAttribute('role','status');n.textContent=msg;document.body.append(n);setTimeout(()=>n.remove(),6500)};if(document.body)show();else document.addEventListener('DOMContentLoaded',show,{once:true})}
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('aurora-vimai-personal',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('data'))r.result.createObjectStore('data')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function get(){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('data'),s=t.objectStore('data'),p=s.get('payload'),k=s.get('lesson-key'),v=s.get('cards-revision'),a=s.get('code-access');t.oncomplete=()=>{d.close();resolve({payload:p.result,key:k.result,revision:v.result,access:a.result})};t.onerror=()=>{d.close();reject(t.error)}})}
async function put(p,k){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('data','readwrite'),s=t.objectStore('data');s.put(p,'payload');s.put(k,'lesson-key');s.put(revision,'cards-revision');s.put(accessVersion,'code-access');t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>{d.close();reject(t.error)}})}
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
async function readPackage(k){const r=await fetch('/vimai-private.enc',{cache:'no-cache'});if(!r.ok)throw Error('download');const a=bytes((await r.text()).trim()),z=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},k,a.slice(12));const p=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json();if(![1,2].includes(p.version)||!Array.isArray(p.cards))throw Error('invalid payload');return p}
function rowsOf(p){return p.cards.map(c=>[c[0],c[1],c[2],c[3],c[5],c[6]])}
let existing=null,existingRevision='';try{existing=JSON.parse(sessionStorage.getItem(cache)||'null');existingRevision=sessionStorage.getItem(stamp)||''}catch{}
window.AURORA_INTEGRATED_ROWS=Array.isArray(existing)?existing:[];
function apply(p,rev,force=false){const rows=rowsOf(p),encoded=JSON.stringify(rows),changed=force||!Array.isArray(existing)||JSON.stringify(existing)!==encoded;try{sessionStorage.setItem(cache,encoded);if(rev)sessionStorage.setItem(stamp,rev);else sessionStorage.removeItem(stamp);if(changed)location.reload()}catch{notify('Trình duyệt không đủ bộ nhớ cho thẻ học; kho bài học vẫn có thể mở trực tiếp.')}}
async function activate(value){const code=String(value||'').trim();if(!code)throw Error('CODE');let raw;try{const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']),wrapKey=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(envelope.salt),iterations:envelope.iterations,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(envelope.iv)},wrapKey,bytes(envelope.cipher)))}catch{throw Error('CODE')}let k;try{k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])}finally{raw.fill(0)}const p=await readPackage(k);await put(p,k);try{navigator.storage?.persist?.().catch(()=>{})}catch{}apply(p,revision,true);return k}
let ready=(async()=>{try{const old=await get();if(!old.key||old.access!==accessVersion){gate();return null}if(old.revision!==revision){try{const p=await readPackage(old.key);await put(p,old.key);apply(p,revision)}catch{if(old.payload&&!Array.isArray(existing))apply(old.payload,old.revision)}}else if(old.payload&&(!Array.isArray(existing)||existingRevision!==revision))apply(old.payload,revision);unlockUI();return old.key}catch{gate();return null}})();
window.AURORA_STUDY_ACCESS=Object.freeze({get ready(){return ready},activate:async value=>{const k=await activate(value);ready=Promise.resolve(k);return k}});
})();
