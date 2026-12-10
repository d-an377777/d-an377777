const {createHmac,timingSafeEqual}=require('node:crypto');
const deployment = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,150}\/exec$/;
const keyPattern = /^[a-f0-9]{64}$/;
module.exports=async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const endpoint = process.env.AURORA_PROGRESS_GOOGLE_EXEC || '';
  const key = process.env.AURORA_PROGRESS_PAIRING_KEY || '';
  const configured = deployment.test(endpoint) && keyPattern.test(key);
  if (req.method==='GET') return res.status(200).json({configured});
  if (req.method!=='POST') return res.status(405).json({error:'Chỉ hỗ trợ POST.'});
  if (!configured) return res.status(503).json({error:'Chưa thiết lập Google Sheet đích.'});
  const host=req.headers?.host;
  if (!host || req.headers.origin!=='https://'+host || !/^application\/json\b/i.test(req.headers['content-type']||''))
    return res.status(403).json({error:'Chỉ gửi từ trang NIHONGO AURORA.'});
  let body=req.body;
  if (typeof body==='string') {
    if (body.length>10000) return res.status(413).json({error:'Bản tóm tắt quá lớn.'});
    try {body=JSON.parse(body)} catch {body=null}
  }
  if (!body || typeof body.payload!=='string'||body.payload.length>6500||typeof body.signature!=='string'||!keyPattern.test(body.signature))
    return res.status(400).json({error:'Bản tóm tắt không hợp lệ.'});
  const signature=createHmac('sha256',key).update(body.payload).digest();
  if (!timingSafeEqual(signature,Buffer.from(body.signature,'hex')))
    return res.status(403).json({error:'Mã ghép không đúng. Bấm Ngừng chia sẻ, rồi nhập lại mã trên máy này.'});
  try {
    const signal=AbortSignal.timeout(12500);
    let response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({payload:body.payload,signature:body.signature}),redirect:'manual',signal});
    if ([301,302,303].includes(response.status)) {
      const next=new URL(response.headers.get('Location')||'');
      if (next.origin!=='https://script.googleusercontent.com'||next.pathname!=='/macros/echo'||next.username||next.password) throw Error('invalid redirect');
      response=await fetch(next,{redirect:'error',signal});
    }
    if (!response.ok) throw Error('bad response');
    const reply=await response.json();
    if (!reply.ok) return res.status(502).json({error:'Google Sheet chưa xác nhận. Kiểm tra triển khai và mã ghép.'});
    return res.status(200).json({ok:true});
  } catch {return res.status(502).json({error:'Chưa ghi được vào Google Sheets. Thử lại sau.'});}
};
