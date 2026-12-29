/* SEO Score v7, core: saved scans, marked-done list, Admin API. The scoring rules are in index.html, the metafield rules in metafields.js, the screen in ui.js. */
/* the test copy in /next sets SEO_DRY: it reads the store, but it saves nothing in the store and keeps its own lists */
const DRY=!!window.SEO_DRY,KP=DRY?'test_':'';
const LOC=['he','de','fr','ru','ar','ja','zh-TW'];
const STOREURL='https://wedoart-il.com';
const TYPE={p:'Product',c:'Collection',b:'Article'};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f0=n=>Number(n).toLocaleString('en',{maximumFractionDigits:0}),f1=n=>Number(n).toLocaleString('en',{minimumFractionDigits:1,maximumFractionDigits:1});
const plural=(n,w)=>f0(n)+' '+w+(n===1?'':'s');
const idb=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{try{const r=indexedDB.open(KP+'seoscore',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}));
 return{get:k=>open().then(db=>new Promise((res,rej)=>{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})).catch(()=>{try{return JSON.parse(localStorage.getItem('seo3_'+k)||'null')}catch(e){return null}}),
 set:(k,v)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})).catch(()=>{try{localStorage.setItem('seo3_'+k,JSON.stringify(v))}catch(e){}})}})();
/* A: the scored items of the last scan. t: p products, c collections, b blog posts */
const A={p:[],c:[],b:[],full:{p:false,c:false,b:false},stamp:{},n:{},diff:{},iso:{}};
const SEO={one:{},scan:{},A,LOC,sent:[],CK:{}};window.SEO=SEO;window.__A=A;
async function gqlA(query,variables){if(DRY&&/^\s*mutation/.test(query)){console.log('SEO Score test copy, not sent:',query.slice(0,80),JSON.stringify(variables).slice(0,4000));(SEO.sentTest=SEO.sentTest||[]).push(variables);const k={userErrors:[]};return{metafieldsSet:k,metafieldsDelete:k,productUpdate:k,fileUpdate:k,tagsAdd:k}}
 const r=await fetch('shopify:admin/api/2025-10/graphql.json',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,variables})});
 if(!r.ok)throw new Error('Admin API returned '+r.status);const j=await r.json();if(j.errors)throw new Error((Array.isArray(j.errors)?j.errors:[j.errors]).map(e=>e.message||String(e)).join('; '));return j.data}
SEO.gql=gqlA;
/* a throttle is a wait, not an error */
async function gqlR(q,v,say){let t=0;for(;;){try{return await gqlA(q,v)}catch(e){const th=/throttl/i.test(e&&e.message||'');if(++t>(th?12:4))throw e;if(th&&say)say('Shopify asks to wait. The scan continues by itself…');await new Promise(r=>setTimeout(r,th?5000:1500*t))}}}
SEO.gqlR=gqlR;
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>idb.set('A7',{p:A.p,c:A.c,b:A.b,full:A.full,stamp:A.stamp,n:A.n,diff:A.diff,iso:A.iso}),150)}
const stampNow=()=>new Date().toLocaleString('en',{dateStyle:'medium',timeStyle:'short'});
function diffOf(old,nw){const m=new Map(old.map(x=>[x.handle,x])),seen=new Set(),d={up:[],down:[],added:[],removed:[]};
 nw.forEach(x=>{seen.add(x.handle);const o=m.get(x.handle);if(!o)d.added.push({h:x.handle,ti:x.title,to:x.score});else if(x.score>o.score)d.up.push({h:x.handle,ti:x.title,from:o.score,to:x.score});else if(x.score<o.score)d.down.push({h:x.handle,ti:x.title,from:o.score,to:x.score})});
 old.forEach(o=>{if(!seen.has(o.handle))d.removed.push({h:o.handle,ti:o.title,from:o.score})});return d}
/* a full list from a scan is saved here; iso = the time to use for the next "changed only" scan */
SEO.set=function(t,items,raw,iso){if(A.full[t]){const d=diffOf(A[t],items);d.prev=A.stamp[t]||'the saved scan';d.when=stampNow();A.diff[t]=d}
 A[t]=items;A.full[t]=true;A.stamp[t]=stampNow();A.iso[t]=iso||new Date(Date.now()-20*6e4).toISOString();A.n[t]=raw==null?items.length:raw;if(SEO.fresh)delete SEO.fresh[t];record(t);save()};
function diffMap(t){const d=A.diff[t],m=new Map();if(d){d.up.forEach(x=>m.set(x.h,x.from));d.down.forEach(x=>m.set(x.h,x.from));d.added.forEach(x=>m.set(x.h,'new'))}return m}
const diffN=t=>{const d=A.diff[t];return d?d.up.length+d.down.length+d.added.length+d.removed.length:0};
const urlOf=it=>STOREURL+(it.t==='p'?'/products/':it.t==='c'?'/collections/':'/blogs/'+(it.blog||'tips-knowledge')+'/')+it.handle;
const admOf=it=>it.id?'shopify://admin/'+({p:'products/',c:'collections/',b:'articles/'}[it.t])+String(it.id).split('/').pop():'';
const nameOf=it=>(it.barcode?it.barcode+' ':'')+(it.title||it.handle);
/* marked done: an item stays done as long as its failing checks do not change. Same storage as version 6. */
let DONE={};try{DONE=JSON.parse(localStorage.getItem(KP+'seo_done')||'{}')||{}}catch(e){DONE={}}
const dkey=it=>it.t+':'+it.handle,dsig=it=>it.fails.map(f=>f[0]).sort().join('|');
const isDone=it=>it.score<100&&DONE[dkey(it)]===dsig(it);
const low=it=>it.score<100&&!isDone(it);
let doneOwner=null,doneWhere='this browser only';
async function pushDone(){try{localStorage.setItem(KP+'seo_done',JSON.stringify(DONE))}catch(e){}if(!doneOwner)return false;
 try{const d=await gqlA('mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){userErrors{message}}}',{m:[{ownerId:doneOwner,namespace:'seo_score',key:'done',type:'json',value:JSON.stringify(DONE)}]});
  if(d.metafieldsSet.userErrors.length)throw new Error(d.metafieldsSet.userErrors[0].message);doneWhere='the store';return true}catch(e){doneWhere='this browser only';note('Could not save the list in the store ('+(e&&e.message?e.message:e)+'). It is saved in this browser only.');return false}}
async function loadDone(){try{const d=await gqlA('{currentAppInstallation{id metafield(namespace:"seo_score",key:"done"){value}}}');const ai=d&&d.currentAppInstallation;if(!ai||!ai.id)return;doneOwner=ai.id;
  let remote=null;try{remote=ai.metafield?JSON.parse(ai.metafield.value):null}catch(e){}
  if(remote&&typeof remote==='object'){const localOnly=Object.keys(DONE).filter(k=>!(k in remote)&&k[0]!=='_');DONE=Object.assign({},remote,Object.fromEntries(localOnly.map(k=>[k,DONE[k]])));doneWhere='the store';if(localOnly.length)await pushDone();else try{localStorage.setItem(KP+'seo_done',JSON.stringify(DONE))}catch(e){}}
  else if(Object.keys(DONE).length)await pushDone();else doneWhere='the store'}catch(e){console.error('SEO Score marked done',e)}}
const noteOf=it=>(DONE._notes&&DONE._notes[dkey(it)])||'';
function setDone(items,on,txt){const N=DONE._notes=(DONE._notes&&typeof DONE._notes==='object')?DONE._notes:{};items.forEach(it=>{const k=dkey(it);if(on){DONE[k]=dsig(it);if(txt)N[k]=txt;else if(txt==='')delete N[k]}else{delete DONE[k];delete N[k]}});return pushDone()}
/* metafield points that Ron marked "It is correct": DONE._mf = {handle:[point id]} */
const okPts=h=>(DONE._mf&&DONE._mf[h])||[];
function setOk(it,pid,on){const M=DONE._mf=(DONE._mf&&typeof DONE._mf==='object')?DONE._mf:{};const a=new Set(M[it.handle]||[]);if(on)a.add(pid);else a.delete(pid);if(a.size)M[it.handle]=[...a];else delete M[it.handle];return pushDone()}
/* score history (6 last values) and the last fix made by the app */
let H={},Hready=false,Ht;
function record(t){if(!Hready||!A.full[t])return;let dirty=false;const d=new Date().toISOString().slice(0,10),dm=diffMap(t);A[t].forEach(r=>{const k=t+':'+r.handle,a=H[k];
  if(!a){const fr=dm.get(r.handle);H[k]=typeof fr==='number'&&fr!==r.score?[['',fr],[d,r.score]]:[[d,r.score]];dirty=true}else if(a[a.length-1][1]!==r.score){a.push([d,r.score]);if(a.length>6)a.splice(1,a.length-6);dirty=true}});
 if(dirty){clearTimeout(Ht);Ht=setTimeout(()=>idb.set('H',H),800)}}
const histOf=it=>{const a=H[dkey(it)];return a&&a.length>1?a:null};
let FX={};try{FX=JSON.parse(localStorage.getItem(KP+'seo_fixed')||'{}')||{}}catch(e){FX={}}
const fixOf=it=>FX[dkey(it)]||null;
function logFix(it,done,undo){FX[dkey(it)]=[new Date().toISOString(),done.join(', ')].concat(undo?[undo]:[]);try{localStorage.setItem(KP+'seo_fixed',JSON.stringify(FX))}catch(e){}}
async function loadSaved(){let s=await idb.get('A7'),old=false;if(!s||!s.full){s=await idb.get('A');old=true}
 const h=await idb.get('H');if(h&&typeof h==='object')H=h;Hready=true;
 if(s&&s.full){['p','c','b'].forEach(t=>{if(s.full[t]){A[t]=s[t]||[];A.full[t]=true}});['stamp','n','diff','iso'].forEach(k=>Object.assign(A[k],s[k]||{}))}
 SEO.noMeta=A.full.p&&!A.p.some(x=>x.mf);if(SEO.noMeta)delete A.iso.p;return !!(s&&s.full)}
