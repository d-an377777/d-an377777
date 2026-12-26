// Embedded inside the existing sync closure; retain its encrypted snapshots and conflict handling.
let googleState=null,googleLoading=true,googleError='',googleWorking=false;
const originalDraw=draw;
draw=function(){
 originalDraw();
 const body=panel.querySelector('.aurora-dialog-body');
 if(!body)return;
 const section=document.createElement('section');section.style.cssText='padding:12px;border:1px solid #789082;border-radius:12px;margin-bottom:16px';
 const account=googleState?.signedIn?googleState.email:cfg.googleEmail;
 section.innerHTML='<h3>Đồng bộ bằng Google</h3><p>Đăng nhập cùng tài khoản trên điện thoại và máy tính. Không cần nhập mã.</p>'+
 (googleLoading?'<p>Đang kiểm tra tài khoản…</p>':!googleState?.configured?'<p>Chưa kích hoạt Google trên máy chủ. Dữ liệu cũ vẫn an toàn; có thể tiếp tục dùng mã bên dưới.</p>':googleState.signedIn?'<p><strong>'+esc(account)+'</strong></p><button type="button" data-google-sync="attach">'+(cfg.googleSub===googleState.sub&&active?'Đã kết nối · kiểm tra lại':'Kết nối tiến độ với Google')+'</button><button type="button" data-google-sync="logout">Đăng xuất Google</button>':'<button type="button" data-google-sync="login" style="background:#fff;color:#18372b;font-weight:700">Đăng nhập bằng Google</button>')+
 (cfg.googleSub&&!googleState?.signedIn&&cfg.legacyConfig?'<button type="button" data-google-sync="legacy">Quay lại mã sao lưu cũ</button>':'')+(googleError?'<p role="status">'+esc(googleError)+'</p>':'');
 body.prepend(section);
 if(cfg.googleSub){
  // The generated key never appears in the panel; no user can accidentally copy or change it.
  for(const id of ['sheetsURL','sheetsCode']){const input=panel.querySelector('#'+id);if(input){input.value='';input.closest('label').hidden=true}}
  for(const name of ['show','newcode','connect','copy','disconnect','reset-progress','check-server','download-server']){const el=panel.querySelector('[data-sync="'+name+'"]');if(el)el.style.display='none'}
  panel.querySelector('#sheetsRepair')?.remove();
  const pair=panel.querySelector('.cloud-pair');if(pair)pair.style.display='none';
  for(const p of body.querySelectorAll('p.cloud-small'))p.hidden=true;
 }else{
  const first=body.querySelector('label');if(first){const details=document.createElement('details');details.innerHTML='<summary>Dùng mã sao lưu cũ</summary>';first.before(details);for(const el of [...body.children]){if(el===details||el===section||el.matches('[data-sync-status]'))continue;if(el.matches('label,.cloud-pair,[data-sync="connect"],[data-sync="copy"],#sheetsRepair'))details.append(el)}}
 }
};
async function googleAttach(){
 if(!googleState?.signedIn||googleWorking)return;
 if(cfg.googleSub===googleState.sub&&cfg.code===googleState.code&&active){say('Đã kết nối Google · '+googleState.email);draw();return}
 if(busy||cfg.pending||cfg.resetPending){googleError='Hãy hoàn tất lần lưu hoặc xóa đang chờ xác nhận trước khi chuyển tài khoản.';draw();return}
 googleWorking=true;
 try{
  if(cfg.googleSub!==googleState.sub){const choice=await choose('Kết nối tài khoản Google','Dữ liệu trên máy này sẽ được dùng để bắt đầu đồng bộ của tài khoản '+googleState.email+'. Bản sao lưu theo mã cũ không bị xóa. Nếu tài khoản đã có dữ liệu, bạn sẽ được chọn bản cần giữ.',['Tiếp tục và giữ dự phòng','Để sau']);if(choice!==0)return;await localArchive(snapshot())}
  clearTimeout(timer);active=false;cryptoKey=null;
  if(cfg.googleSub!==googleState.sub){
   if(!cfg.googleSub&&cfg.code)cfg.legacyConfig={url:cfg.url,code:cfg.code,revision:cfg.revision};
   cfg.revision=undefined;cfg.pending=null;cfg.dirty=true;cfg.fingerprint='';remoteNew=false;
  }
  cfg.googleSub=googleState.sub;cfg.googleEmail=googleState.email;cfg.url=ENDPOINT;cfg.code=googleState.code;persist();
  await connect(true);draw();
 }catch(e){googleError=e.message;draw()}finally{googleWorking=false}
}
async function googleRefresh(){
 try{let r=await fetch('/api/google-sync',{cache:'no-store',credentials:'same-origin'});googleState=await r.json();if(googleState.signedIn&&cfg.googleSub===googleState.sub&&!active)await googleAttach()}
 catch{googleState=null}
 finally{googleLoading=false;if(panel.open)draw()}
}
panel.addEventListener('click',async e=>{
 const b=e.target.closest('[data-google-sync]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
 if(b.dataset.googleSync==='login'){if(busy||cfg.pending||cfg.resetPending){googleError='Hoàn tất đồng bộ cũ trước khi đăng nhập.';draw();return}location.assign('/api/google-sync?action=start')}
 if(b.dataset.googleSync==='attach'){await googleAttach()}
 if(b.dataset.googleSync==='legacy'&&!googleState?.signedIn&&cfg.legacyConfig){if(busy||cfg.pending||cfg.resetPending)return;const c=await choose('Quay lại mã cũ','Bản Google không bị xóa. Chọn nhận bản mã cũ hoặc giữ dữ liệu máy khi kết nối lại.',['Tiếp tục','Để sau']);if(c!==0)return;try{await localArchive(snapshot());const legacy=cfg.legacyConfig;clearTimeout(timer);active=false;cryptoKey=null;delete cfg.googleSub;delete cfg.googleEmail;delete cfg.legacyConfig;cfg.code=legacy.code;cfg.url=legacy.url;cfg.revision=undefined;cfg.dirty=true;cfg.fingerprint='';persist();await connect(true);draw()}catch(err){googleError=err.message;draw()}}
 if(b.dataset.googleSync==='logout'){
  if(busy||cfg.pending||cfg.resetPending){googleError='Hãy chờ lưu xong rồi đăng xuất.';draw();return}
  if(active&&cfg.dirty)await push();
  if(busy||cfg.pending||(active&&cfg.dirty)){googleError='Chưa xác nhận tải lên. Hãy lưu lại trước khi đăng xuất.';draw();return}
  try{const r=await fetch('/api/google-sync?action=logout',{method:'POST',credentials:'same-origin'});if(!r.ok)throw Error('Không đăng xuất được');active=false;clearTimeout(timer);cfg.code='';cfg.id='';cfg.write='';cryptoKey=null;persist();googleState={configured:true,signedIn:false};say('Đã đăng xuất · dữ liệu trên máy vẫn nguyên vẹn.');draw()}catch(e){googleError=e.message;draw()}
 }
},true);
const googleReturn=new URL(location.href).searchParams.get('googleSync');
if(googleReturn){const u=new URL(location.href);u.searchParams.delete('googleSync');history.replaceState(null,'',u);setTimeout(async()=>{await googleRefresh();if(googleReturn==='failed')googleError='Không đăng nhập được Google. Vui lòng thử lại.';if(!panel.open){draw();panel.showModal()}if(googleReturn==='ok'&&googleState?.signedIn&&cfg.googleSub!==googleState.sub)await googleAttach()},500)}
else googleRefresh();
window.addEventListener('online',()=>{if(cfg.googleSub&&!active)googleRefresh()});
