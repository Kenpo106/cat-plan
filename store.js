/* 雲端備份：Firebase（Firestore REST + 匿名登入），資料先用恢復碼加密再上傳 */
(()=>{
const cfg=window.CAT_CONFIG||{};
const ALPHA='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const enc=new TextEncoder();
const normalize=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
function newCode(){const b=crypto.getRandomValues(new Uint8Array(20));let s='';for(const x of b)s+=ALPHA[x%ALPHA.length];return s}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const b64=b=>{let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const sha=s=>crypto.subtle.digest('SHA-256',enc.encode(s));
const docId=async code=>hex(await sha('catlog-id:'+code));
const keyOf=async code=>crypto.subtle.importKey('raw',await sha('catlog-key:'+code),'AES-GCM',false,['encrypt','decrypt']);

/* 匿名登入，取得並更新 token */
const TK='catlog.fbauth';
let auth=null;try{auth=JSON.parse(localStorage.getItem(TK)||'null')}catch{}
async function token(){
 if(auth&&auth.exp>Date.now()+60000)return auth.id;
 let r;
 if(auth?.refresh){
  r=await fetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(cfg.apiKey),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(auth.refresh)});
  if(r.ok){const j=await r.json();auth={id:j.id_token,refresh:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000}}
  else auth=null;
 }
 if(!auth){
  r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+encodeURIComponent(cfg.apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:'{"returnSecureToken":true}'});
  if(!r.ok)throw new Error('auth '+r.status);
  const j=await r.json();auth={id:j.idToken,refresh:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000};
 }
 try{localStorage.setItem(TK,JSON.stringify(auth))}catch{}
 return auth.id;
}
const url=id=>`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/vaults/${id}`;

async function get(code){
 const id=await docId(code),r=await fetch(url(id),{headers:{Authorization:'Bearer '+await token()}});
 if(r.status===404)return null;
 if(!r.ok)throw new Error('get '+r.status);
 const f=(await r.json()).fields||{};
 const iv=unb64(f.iv?.stringValue||''),ct=unb64(f.ct?.stringValue||'');
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},await keyOf(code),ct);
 return{rev:+(f.rev?.integerValue||0),data:JSON.parse(new TextDecoder().decode(plain))};
}
async function put(code,data,rev){
 const id=await docId(code),iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(code),enc.encode(JSON.stringify(data)));
 const body={fields:{v:{integerValue:'1'},rev:{integerValue:String(rev)},iv:{stringValue:b64(iv)},ct:{stringValue:b64(ct)}}};
 const r=await fetch(url(id),{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await token()},body:JSON.stringify(body)});
 if(!r.ok)throw new Error('put '+r.status);
}
const enabled=!!(cfg.apiKey&&cfg.projectId&&window.crypto?.subtle);
window.CatCloud={enabled,newCode,normalize,get,put};
})();
