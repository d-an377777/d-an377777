const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createHmac}=require('node:crypto');
const fs=require('node:fs');
const vm=require('node:vm');
const api=require('../api/study-progress-sync.js');
const key='a'.repeat(64);
function req(method,body,origin='https://aurora.test'){
  return {method,headers:{origin,host:'aurora.test','content-type':'application/json'},body};
}
function res(){return {setHeader(){},status(code){this.code=code;return this},json(data){this.data=data;return this}}}
const packet=(payload)=>({payload,signature:createHmac('sha256',key).update(payload).digest('hex')});
test('relay does not send for missing setup, cross-origin calls, bad signatures or untrusted redirects',async()=>{
  delete process.env.AURORA_PROGRESS_GOOGLE_EXEC; delete process.env.AURORA_PROGRESS_PAIRING_KEY;
  assert.deepEqual((await api(req('GET'),res())).data,{configured:false});
  assert.equal((await api(req('POST',packet('{}')),res())).code,503);
  process.env.AURORA_PROGRESS_GOOGLE_EXEC='https://script.google.com/macros/s/exampletestdeploymentonly/exec';
  process.env.AURORA_PROGRESS_PAIRING_KEY=key;
  const native=global.fetch;
  let call=0;
  global.fetch=async()=>{call++;return new Response('',{status:302,headers:{Location:'https://example.com/outside'}})};
  try {
    assert.equal((await api(req('POST',packet('{}'),'https://other.test'),res())).code,403);
    assert.equal((await api(req('POST',{...packet('{}'),signature:'b'.repeat(64)}),res())).code,403);
    assert.equal(call,0);
    assert.equal((await api(req('POST',packet('{}')),res())).code,502);
    assert.equal(call,1);
    global.fetch=async(url,opts)=>{
      if(new URL(url).hostname==='script.google.com')return new Response('',{status:302,headers:{Location:'https://script.googleusercontent.com/macros/echo?id=test'}});
      assert.equal(opts.body,undefined);
      return Response.json({ok:true});
    };
    assert.deepEqual((await api(req('POST',packet('{}')),res())).data,{ok:true});
  } finally {global.fetch=native}
});
test('Apps Script rejects invalid input and replaces only matching, older device rows',()=>{
  const rows=[[]], app={
    getSheetByName:()=>tab, insertSheet:()=>tab
  }, tab={
    getLastRow:()=>rows.length, appendRow:row=>rows.push(row),
    getRange:(start,_col,n)=>({getValues:()=>rows.slice(start-1,start-1+n),setValues:v=>rows.splice(start-1,n,...v)})
  },ctx=vm.createContext({
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='BABY_KEY'?key:'sheet-id'})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})},
    Utilities:{Charset:{UTF_8:'utf8'},computeHmacSha256Signature:(p,k)=>[...createHmac('sha256',k).update(p).digest()]},
    SpreadsheetApp:{openById:id=>{assert.equal(id,'sheet-id');return app},flush(){}},
    LockService:{getScriptLock:()=>({waitLock(){},hasLock:()=>true,releaseLock(){}})}
  });
  vm.runInContext(fs.readFileSync(new URL('Code.gs','file://'+__dirname+'/'),'utf8'),ctx);
  rows[0]=vm.runInContext('HEADERS',ctx);
  const now=Date.now()-1000, device='a'.repeat(24), summary=(track,days)=>({track,days,attempts:4,correct:3,wrong:1,due:1,lastDay:'2026-12-10',weak:[],recentExam:[]});
  const payload=(at,days)=>JSON.stringify({version:1,device,at,tracks:[summary('bjt',days),summary('n2',0)]});
  function post(p){return ctx.doPost({postData:{contents:JSON.stringify(p)}}).ok}
  assert.equal(post({payload:payload(now,2),signature:'b'.repeat(64)}),false);
  assert.equal(rows.length,1);
  assert.equal(post(packet(payload(now,2))),true);
  assert.equal(rows.length,3);
  assert.equal(post(packet(payload(now+1,3))),true);
  assert.equal(post(packet(payload(now,4))),true);
  assert.equal(rows.length,3);assert.equal(rows[1][4],3);
});
