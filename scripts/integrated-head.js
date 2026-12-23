(()=>{
'use strict';
const cache='aurora.vimai.integrated.session.v3';
const h=location.hash, token=h.startsWith('#study=')?h.slice(7):'';
if(token)history.replaceState(history.state,'',location.pathname+location.search);
function notify(msg){const show=()=>{let n=document.createElement('div');n.className='integrated-notice';n.setAttribute('role','status');n.textContent=msg;document.body.append(n);setTimeout(()=>n.remove(),6500)};if(document.body)show();else document.addEventListener('DOMContentLoaded',show,{once:true})}
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('aurora-vimai-personal',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function get(){const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction('data').objectStore('data').get('payload');r.onsuccess=()=>{d.close();resolve(r.result)};r.onerror=()=>{d.close();reject(r.error)}})}
async function put(p,k){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('data','readwrite');t.objectStore('data').put(p,'payload');if(k)t.objectStore('data').put(k,'lesson-key');t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>{d.close();reject(t.error)}})}
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
async function unlock(t){if(!/^[A-Za-z0-9_-]{43}$/.test(t))throw Error('invalid');const r=await fetch('/vimai-private.enc',{cache:'no-store'});if(!r.ok)throw Error('download');const a=bytes(await r.text()),k=await crypto.subtle.importKey('raw',bytes(t),'AES-GCM',false,['decrypt']);const z=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},k,a.slice(12));const p=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json();if(![1,2].includes(p.version)||!Array.isArray(p.cards))throw Error('invalid payload');await put(p,k);return p}
let existing;try{existing=JSON.parse(sessionStorage.getItem(cache)||'null')}catch{}
window.AURORA_INTEGRATED_ROWS=Array.isArray(existing)?existing:[];
if(token||!Array.isArray(existing)){(async()=>{try{const p=token?await unlock(token):await get();if(!p)return;const rows=p.cards.map(c=>[c[0],c[1],c[2],c[3],c[5],c[6]]);sessionStorage.setItem(cache,JSON.stringify(rows));if(token||!existing){sessionStorage.setItem('aurora.integrated.notice','1');location.reload()}}catch(e){if(token)notify('Không thể kích hoạt dữ liệu học cá nhân. Anh hãy mở lại liên kết trên Safari.')}})()}
try{if(sessionStorage.getItem('aurora.integrated.notice')){sessionStorage.removeItem('aurora.integrated.notice');notify('Kho kiến thức cá nhân đã được hòa vào các mục học hiện có.')}}catch{}
})();
