'use strict';
const {randomBytes,createHmac,createHash,timingSafeEqual}=require('node:crypto');
const ORIGIN='https://dochanh-taupe.vercel.app', CALLBACK=ORIGIN+'/api/google-sync?action=callback';
const FLOW='__Host-aurora-google-flow',SESSION='__Host-aurora-google-session';
const ttl=60*60*24*30;
const b64=x=>Buffer.from(x).toString('base64url');
const key=()=>process.env.AURORA_GOOGLE_SYNC_SECRET||'';
const configured=()=>!!(process.env.AURORA_GOOGLE_CLIENT_ID&&process.env.AURORA_GOOGLE_CLIENT_SECRET&&key().length>=43);
const hmac=(purpose,body)=>createHmac('sha256',key()).update(purpose+'\0'+body).digest('base64url');
const token=(purpose,obj)=>{const value=b64(JSON.stringify(obj));return value+'.'+hmac(purpose,value)};
function read(purpose,value){try{if(!value||value.length>4096)return null;const [body,mac,extra]=value.split('.');if(extra!==undefined||!mac)return null;const a=Buffer.from(mac),b=Buffer.from(hmac(purpose,body));if(a.length!==b.length||!timingSafeEqual(a,b))return null;const data=JSON.parse(Buffer.from(body,'base64url'));return data.exp>Date.now()?data:null}catch{return null}}
function cookies(req){return Object.fromEntries((req.headers.cookie||'').split(';').map(x=>x.trim().split(/=(.*)/s).slice(0,2)))}
const cookie=(n,v,max)=>n+'='+v+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+max;
function reply(res,status,value){res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
function redirect(res,url){res.statusCode=303;res.setHeader('Location',url);res.end()}
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store, private');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');
 const action=new URL(req.url,ORIGIN).searchParams;const kind=action.get('action')||'session';
 if(!configured())return reply(res,503,{configured:false,signedIn:false});
 if(req.headers.host!==new URL(ORIGIN).host)return reply(res,400,{error:'invalid_host'});
 const jar=cookies(req);
 if(kind==='logout'){
  if(req.method!=='POST'||req.headers.origin!==ORIGIN)return reply(res,403,{error:'invalid_origin'});
  res.setHeader('Set-Cookie',[cookie(FLOW,'',0),cookie(SESSION,'',0)]);return reply(res,200,{ok:true});
 }
 if(req.method!=='GET')return reply(res,405,{error:'method'});
 if(kind==='session'){
  const user=read('session',jar[SESSION]);if(!user||typeof user.sub!=='string')return reply(res,200,{configured:true,signedIn:false});
  return reply(res,200,{configured:true,signedIn:true,sub:user.sub,email:user.email,code:hmac('aurora-study-key-v1',user.sub)});
 }
 if(kind==='start'){
  const state=randomBytes(32).toString('base64url'),verifier=randomBytes(48).toString('base64url');
  res.setHeader('Set-Cookie',cookie(FLOW,token('flow',{state,verifier,exp:Date.now()+600000}),600));
  const q=new URLSearchParams({client_id:process.env.AURORA_GOOGLE_CLIENT_ID,redirect_uri:CALLBACK,response_type:'code',scope:'openid email',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',prompt:'select_account'});
  return redirect(res,'https://accounts.google.com/o/oauth2/v2/auth?'+q);
 }
 if(kind==='callback'){
  res.setHeader('Set-Cookie',cookie(FLOW,'',0));
  const flow=read('flow',jar[FLOW]);if(!flow||!action.get('code')||action.get('state')!==flow.state)return redirect(res,ORIGIN+'/?googleSync=failed');
  try{
   const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:action.get('code'),client_id:process.env.AURORA_GOOGLE_CLIENT_ID,client_secret:process.env.AURORA_GOOGLE_CLIENT_SECRET,redirect_uri:CALLBACK,grant_type:'authorization_code',code_verifier:flow.verifier}),signal:AbortSignal.timeout(10000)});
   const tokens=await response.json();if(!response.ok||typeof tokens.access_token!=='string')throw Error('exchange');
   // The access token comes only from Google's authenticated code exchange. Read the identity directly from Google's userinfo endpoint, not from browser-provided claims.
   const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+tokens.access_token},signal:AbortSignal.timeout(10000)});
   const user=await profile.json();if(!profile.ok||typeof user.sub!=='string'||!user.sub||user.email_verified!==true||typeof user.email!=='string')throw Error('identity');
   res.setHeader('Set-Cookie',[cookie(FLOW,'',0),cookie(SESSION,token('session',{sub:user.sub,email:user.email,exp:Date.now()+ttl*1000}),ttl)]);
   return redirect(res,ORIGIN+'/?googleSync=ok');
  }catch{return redirect(res,ORIGIN+'/?googleSync=failed')}
 }
 return reply(res,404,{error:'unknown_action'});
};
