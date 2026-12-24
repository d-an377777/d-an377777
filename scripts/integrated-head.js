(()=>{
'use strict';
// ViMai + Tokutei study packs are public. Their legacy encrypted chunk format
// remains only as a packaging format; the published decoding key is not a secret.
window.AURORA_INTEGRATED_ROWS=__AURORA_PUBLIC_ROWS__;
const publicKey='__AURORA_PUBLIC_KEY__';
const raw=Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(publicKey.length/4)*4,'=')),c=>c.charCodeAt(0));
window.AURORA_STUDY_ACCESS=Object.freeze({ready:crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']).catch(()=>null)});
if(location.hash.startsWith('#study='))history.replaceState(history.state,'',location.pathname+location.search);
})();
