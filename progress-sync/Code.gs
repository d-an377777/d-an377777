// Bind to a new, private Google Sheet. Never add this to the old backup script.
const TAB = 'Tiến độ ôn tập';
const HEADERS = ['Thiết bị','Chương trình','Lần cập nhật (UTC)','Ngày học gần nhất','Ngày hoàn thành (90)','Lượt trả lời Study Lab','Đúng Study Lab','Câu sai gần nhất','Thẻ đến hạn (Study Lab)','Dạng cần ôn (đúng/tổng, còn sai)','Bài thử BJT gần nhất (đúng/tổng)','Mốc máy (ms)'];
const TITLES = Object.freeze({scene:'Nhận biết bối cảnh',reply:'Lời đáp',listen:'Nghe hiểu',context:'Xác định tình huống',document:'Nghe kèm tài liệu',combined:'Nghe–đọc tổng hợp',grammar:'Từ vựng & ngữ pháp',vocab:'Từ vựng',expression:'Hiểu cách diễn đạt',reading:'Đọc hiểu',language:'Từ vựng & ngữ pháp'});
const owned = (x,k) => Object.prototype.hasOwnProperty.call(x,k);
function onOpen() {
  SpreadsheetApp.getUi().createMenu('NIHONGO AURORA').addItem('Thiết lập / xem mã ghép','setupBabySync').addToUi();
}
function setupBabySync() {
  const sheet=SpreadsheetApp.getActiveSpreadsheet(), props=PropertiesService.getScriptProperties();
  if (!sheet) throw Error('Mở Apps Script từ Google Sheet đích.');
  const saved=props.getProperty('BABY_SHEET_ID');
  if (saved && saved!==sheet.getId()) throw Error('Google Sheet không đúng.');
  const key=props.getProperty('BABY_KEY')||Array.from({length:2},()=>Utilities.getUuid().replace(/-/g,'')).join('');
  props.setProperties({BABY_SHEET_ID:sheet.getId(),BABY_KEY:key});
  prepare(sheet);
  SpreadsheetApp.getUi().alert('Mã ghép chỉ dùng riêng',key+'\n\nChỉ nhập vào phần Ôn cùng trợ lý trên web và biến môi trường bí mật của Vercel. Không gửi mã qua chat.',SpreadsheetApp.getUi().ButtonSet.OK);
}
function prepare(doc) {
  let tab=doc.getSheetByName(TAB);
  if (!tab) {
    tab=doc.insertSheet(TAB);
    tab.getRange(1,1,1,HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#daecfc');
    tab.setFrozenRows(1);
    tab.setColumnWidths(1,8,145);
    tab.setColumnWidth(10,355);tab.setColumnWidth(11,355);tab.hideColumns(12);
  }
  if (tab.getRange(1,1,1,HEADERS.length).getValues()[0].join('|')!==HEADERS.join('|')) throw Error('Destination changed');
  return tab;
}
function json(value){return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON)}
const number = (x, max=1000000) => Number.isInteger(x)&&x>=0&&x<=max;
function line(items, max, wrong=false) {
  if (!Array.isArray(items)||items.length>max) throw Error('groups');
  return items.map(x=>{
    if (!x||!owned(TITLES,x.category)||!number(x.attempts)||!number(x.correct,x.attempts)||(wrong&&!number(x.wrong,x.attempts))) throw Error('group');
    return TITLES[x.category]+' '+x.correct+'/'+x.attempts+(wrong?' ('+x.wrong+' còn sai)':'');
  }).join(' · ');
}
function extract(x,device,stamp) {
  if (!x||!['bjt','n2'].includes(x.track)||!number(x.days,90)||!number(x.attempts)||!number(x.correct,x.attempts)||!number(x.wrong,x.attempts)||!number(x.due)) throw Error('track');
  if (typeof x.lastDay!=='string'||(x.lastDay&&!/^\d{4}-\d{2}-\d{2}$/.test(x.lastDay))) throw Error('date');
  return [device,x.track==='bjt'?'BJT J2':'JLPT N2',new Date(stamp).toISOString(),x.lastDay,x.days,x.attempts,x.correct,x.wrong,x.due,line(x.weak,3,true),line(x.recentExam,9),stamp];
}
function doPost(e) {
  let lock;
  try {
    const props=PropertiesService.getScriptProperties(), id=props.getProperty('BABY_SHEET_ID'), key=props.getProperty('BABY_KEY');
    const body=e&&e.postData&&e.postData.contents;
    if (!id||!key||typeof body!=='string'||body.length>10000) return json({ok:false});
    const packet=JSON.parse(body);
    if (typeof packet.payload!=='string'||packet.payload.length>6500||typeof packet.signature!=='string'||!/^[a-f0-9]{64}$/.test(packet.signature)) return json({ok:false});
    const mac=Utilities.computeHmacSha256Signature(packet.payload,key,Utilities.Charset.UTF_8).map(x=>((x+256)%256).toString(16).padStart(2,'0')).join('');
    let diff=0;for(let i=0;i<64;i++) diff|=mac.charCodeAt(i)^packet.signature.charCodeAt(i);
    if (diff!==0) return json({ok:false});
    const raw=JSON.parse(packet.payload);
    if (raw.version!==1||!/^[a-f0-9]{24}$/.test(raw.device||'')||!Number.isSafeInteger(raw.at)||Math.abs(Date.now()-raw.at)>300000||!Array.isArray(raw.tracks)||raw.tracks.length!==2||raw.tracks[0]?.track!=='bjt'||raw.tracks[1]?.track!=='n2') return json({ok:false});
    const rows=raw.tracks.map(x=>extract(x,raw.device,raw.at));
    lock=LockService.getScriptLock();lock.waitLock(8000);
    const tab=prepare(SpreadsheetApp.openById(id)), size=tab.getLastRow()-1;
    const existing=size>0?tab.getRange(2,1,size,HEADERS.length).getValues():[];
    for(const row of rows){
      const at=existing.findIndex(a=>a[0]===row[0]&&a[1]===row[1]);
      if(at===-1) tab.appendRow(row);
      else if(Number(existing[at][11])<raw.at) tab.getRange(at+2,1,1,row.length).setValues([row]);
    }
    SpreadsheetApp.flush();
    return json({ok:true});
  } catch {return json({ok:false})}
  finally {if(lock?.hasLock())lock.releaseLock()}
}
