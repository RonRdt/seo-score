/* SEO Score v7, fixes: every change that the app can make by itself. A text change is scored first and held back when it would break another check. */
(function(){
const cut=(t,n)=>{t=t.replace(/\s+/g,' ').trim();if(t.length<=n)return t;const c=t.slice(0,n+1);const i=c.lastIndexOf(' ');return (i>20?c.slice(0,i):t.slice(0,n)).replace(/[\s,;:\-–]+$/,'')};
function planAlts(p){
 const imgs=p.media.nodes.filter(m=>m.image);if(!imgs.length)return[];
 const orig=imgs.map(m=>(m.alt||'').trim());
 let alts=orig.map(a=>a?cut(a,125):cut(p.title,125));
 const seen={};
 alts=alts.map((a,i)=>{const k=a.toLowerCase();seen[k]=(seen[k]||0)+1;if(seen[k]===1)return a;const suf=' - view '+seen[k];return cut(a,125-suf.length)+suf});
 // make sure suffixed alts did not collide with another alt
 const used=new Set();alts=alts.map((a,i)=>{let x=a,n=2;while(used.has(x.toLowerCase())){const suf=' - view '+(n++);x=cut(a,125-suf.length)+suf}used.add(x.toLowerCase());return x});
 const ch=[];imgs.forEach((m,i)=>{if(alts[i]!==orig[i])ch.push({id:m.id,alt:alts[i]})});return ch}
SEO.planAlts=planAlts;
})();
/* long sentences: 1. two links in one sentence  2. plain sentences  3. sizes inside links */
(function(){
const SEP=/(<\/a>)(\s*(?:,\s*)?(?:(?:or|and|plus|as well as|along with)\s+)?(?:the\s+)?)(?=<a )/i;
const LEAD=['Another option is ','You could also choose ','Also consider '];
function fixP(p){if(!window.__sents(p).some(x=>window.__words(x).length>=20))return p;let n=0,out=p;
 for(let i=0;i<3;i++){const m=out.match(SEP);if(!m)break;const the=/the/i.test(m[2])?'the ':'';out=out.replace(SEP,'$1. '+LEAD[n%3]+the);n++}
 return out}
SEO.sent.push(h=>h.replace(/<p[^>]*>[\s\S]*?<\/p>/gi,fixP));
})();
(function(){
const W=t=>window.__words(t).length;
const PAT=/,\s+(?:and|while|then|so|which|but)\s+|;\s+/;
function fixNode(t){if(W(t)<20)return t;if(/^\s*(Contains|Water|Per \d|Ingredients)/i.test(t)||(t.match(/\(/g)||[]).length>=3)return t;
 const parts=t.split(/(?<=[.!?])(\s+)/);let out='';
 for(let i=0;i<parts.length;i++){let p=parts[i];if(i%2===0&&W(p)>=20){let guard=0;while(W(p)>=20&&guard++<3){const m=p.match(PAT);if(!m)break;const idx=m.index;const a=p.slice(0,idx),rest=p.slice(idx+m[0].length);if(W(a)<5||W(rest)<4)break;
   const kw=/^,\s+(then|but)/i.exec(m[0]);const lead=kw?kw[1][0].toUpperCase()+kw[1].slice(1)+' ':'';
   const r2=(lead?lead:'')+(lead?rest:rest.charAt(0).toUpperCase()+rest.slice(1));p=a+'. '+r2;}}
  out+=p}
 return out}
SEO.sent.push(h=>h.replace(/>([^<]+)</g,(m,t)=>'>'+fixNode(t)+'<'));
})();
(function(){
const long=p=>window.__sents(p).filter(x=>window.__words(x).length>=20).length;
const SZ=/(?:,|\s)\s*\d+(?:[.,]\d+)?\s*(?:ml|g|gr|gram|grams|oz|fl\.?\s?oz|kg|l)\b(?:\s*\/\s*\d+(?:[.,]\d+)?\s*(?:oz|fl\.?\s?oz|ml|g))?(?:\s*\([^)]*\))?/gi;
function fixP(p){if(!long(p))return p;let q=p.replace(/<a [^>]*>[\s\S]*?<\/a>/gi,a=>a.replace(/(<a [^>]*>)([\s\S]*?)(<\/a>)/i,(m,o,t,cl)=>o+t.replace(SZ,'').replace(/\s*[|–—-]\s*(Dr\.? ?Fischer|by .*)$/i,'').replace(/\s+/g,' ').trim()+cl));
 q=q.replace(/\s+([.,])/g,'$1').replace(/\.{2,}/g,'.');return long(q)<long(p)?q:p}
SEO.sent.push(h=>h.replace(/<p[^>]*>[\s\S]*?<\/p>/gi,fixP));
})();
/* keyword density too high: "this/the KEYWORD" becomes "this/the product" */
(function(){
const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');
function headOK(title,kw){let t=(title||'').split(',')[0].toLowerCase().replace(/[\d.]+\s*(ml|g|gr|kg|l|oz|mg|capsules?|tablets?|caplets?|pcs|units?)\b/g,'').replace(/[^\p{L}\p{N}\s]+/gu,' ').replace(/\s+/g,' ').trim();return t.endsWith(kw)}
function build(r){const kw=r.kw;if(!kw||!headOK(r.p.title,kw))return null;
 const doc=new DOMParser().parseFromString('<div id="x">'+r.p.descriptionHtml+'</div>','text/html');const root=doc.getElementById('x');
 const firstP=root.querySelector('p');const nodes=[];const wk=doc.createTreeWalker(root,4);let n;
 while((n=wk.nextNode())){let e=n.parentNode,skip=false;while(e&&e!==root){if(/^(A|H1|H2|H3|H4|H5|H6)$/.test(e.nodeName)||e===firstP){skip=true;break}e=e.parentNode}if(!skip)nodes.push(n)}
 const re=new RegExp('\\b(this|the)\\s+'+esc(kw)+'(?=[.,;:!?]|\\s+(?:is|has|comes|brings|gives|offers|fits|makes|delivers|contains|works|feels|suits|adds|stays|and|or|with|in|for|from|that)\\b|\\s*$)','gi');
 const cands=[];nodes.forEach(nd=>{let m;re.lastIndex=0;while((m=re.exec(nd.nodeValue)))cands.push({nd,idx:m.index,len:m[0].length,det:m[1]})});
 if(!cands.length)return null;
 // apply from last to first so indexes stay valid per node
 cands.forEach(c=>c.ni=nodes.indexOf(c.nd));cands.sort((x,y)=>x.ni-y.ni||y.idx-x.idx);
 const changes=[];let sc=null;
 for(const c of cands){const old=c.nd.nodeValue;const ctx=old.slice(Math.max(0,c.idx-25),c.idx+c.len+25);c.nd.nodeValue=old.slice(0,c.idx)+c.det+' product'+old.slice(c.idx+c.len);
  const html=root.innerHTML;const t=window.__score({...r.p,descriptionHtml:html},window.__live);
  if(t.dens<1||t.kw!==kw){c.nd.nodeValue=old;break}changes.push(ctx.replace(/\s+/g,' ')+'  =>  '+c.det+' product');sc=t;if(t.dens<=1.5)return{html,changes,sc}}
 return null}
SEO.densBuild=build;
})();
/* ---- metafields ---- */
/* the points of a product that the app can save: a value to take out, a value to put in, sold-out pairs, the index settings */
function metaPlan(it,only){const ok=new Set(okPts(it.handle)),k={wrong:MFIX[0],empty:MFIX[1],index:MFIX[3]},a=(it.pts||[]).filter(x=>k[x.kind]&&!ok.has(x.id)&&(!only||k[x.kind]===only)&&(x.kind==='index'||x.in.length||x.out.length));
 if(it.pair&&(!only||only===MFIX[2])&&(it.pair.bad.length||pairNew(it).length))a.push(it.pair);return a}
/* the new "Pairs well with" list: the products in stock stay, the best partners of the same brand fill it up to 3 */
function pairNew(it){const bad=new Set((it.pair&&it.pair.bad)||[]),keep=(it.pw||[]).filter(x=>!bad.has(x));if(keep.length>=3)return keep;return keep.concat(MF.partners(it,A.p,3-keep.length,keep.concat([...bad])).map(x=>x.id))}
const titleOf=id=>{const o=A.p.find(x=>x.id===id);return o?nameOf(o):'a product that is not active'};
/* what a point changes, in words */
function sayPlan(it,x){if(x.kind==='pairs'){const n=pairNew(it),old=new Set(it.pw||[]);const add=n.filter(i=>!old.has(i)).map(titleOf);return (x.bad.length?'Take out: '+x.bad.map(titleOf).join(', ')+'. ':'')+(add.length?'Add: '+add.join(', ')+'.':x.bad.length?'No other product of the brand is in stock.':'')}
 if(x.kind==='index')return'Set isIndex and isFollow to "true".';
 const o=x.out.map(MF.nameOf).filter(Boolean),i=x.in.map(MF.nameOf).filter(Boolean);return(o.length?'Take out: '+o.join(', ')+'. ':'')+(i.length?'Put in: '+i.join(', ')+'.':'')}
const NSP='shopify--discovery--product_recommendation';
/* reads the product again, changes only the fields of these points, and keeps the old values for "Undo" */
async function saveMeta(it,pts){const fields=[...new Set(pts.filter(x=>x.out||x.in).map(x=>x.key).filter(k=>!['pairs','index','none'].includes(k)))],done=[],held=[],undo=[];
 const d=(await gqlA('query($id:ID!){product(id:$id){'+fields.map((k,i)=>'m'+i+':metafield(namespace:"shopify",key:"'+k+'"){value compareDigest}').join(' ')+' pw:metafield(namespace:"'+NSP+'",key:"complementary_products"){value compareDigest} ix:metafield(namespace:"custom",key:"isIndex"){value compareDigest} fo:metafield(namespace:"custom",key:"isFollow"){value compareDigest}}}',{id:it.id})).product;if(!d)throw new Error('Product not found');
 const set=[],del=[];
 fields.forEach((k,i)=>{const cur=d['m'+i],have=cur?JSON.parse(cur.value):[],mine=pts.filter(x=>x.key===k),out=new Set(mine.flatMap(x=>x.out).map(x=>'gid://shopify/Metaobject/'+x)),add=mine.flatMap(x=>x.in).map(x=>'gid://shopify/Metaobject/'+x);
  if(mine.every(x=>x.kind!=='wrong')&&have.length){held.push(MF.label(k)+' is filled already');return}
  const nw=[...new Set(have.filter(x=>!out.has(x)).concat(add))];if(JSON.stringify(nw)===JSON.stringify(have))return;
  undo.push(['shopify',k,'list.metaobject_reference',cur?cur.value:null]);{const nm=a=>a.map(x=>MF.nameOf(x.split('/').pop())).join(', '),o=have.filter(x=>!nw.includes(x)),i=nw.filter(x=>!have.includes(x));done.push(MF.label(k)+': '+[o.length?'took out '+nm(o):'',i.length?'put in '+nm(i):''].filter(Boolean).join(', '))}
  if(nw.length)set.push({ownerId:it.id,namespace:'shopify',key:k,type:'list.metaobject_reference',value:JSON.stringify(nw),compareDigest:cur?cur.compareDigest:null});else del.push({ownerId:it.id,namespace:'shopify',key:k})});
 if(pts.some(x=>x.kind==='pairs')){const have=d.pw?JSON.parse(d.pw.value):[];if(JSON.stringify(have)!==JSON.stringify(it.pw||[]))held.push('"Pairs well with" changed in the store after the scan. Rescan this product');
  else{const nw=pairNew(it);undo.push([NSP,'complementary_products','list.product_reference',d.pw?d.pw.value:null]);done.push('Pairs well with: '+(nw.length?plural(nw.length,'product')+' in stock':'empty'));
   if(nw.length)set.push({ownerId:it.id,namespace:NSP,key:'complementary_products',type:'list.product_reference',value:JSON.stringify(nw),compareDigest:d.pw?d.pw.compareDigest:null});else del.push({ownerId:it.id,namespace:NSP,key:'complementary_products'})}}
 if(pts.some(x=>x.kind==='index'))[['ix','isIndex'],['fo','isFollow']].forEach(([a,k])=>{if(d[a]&&d[a].value==='true')return;undo.push(['custom',k,'boolean',d[a]?d[a].value:null]);done.push(k+': true');set.push({ownerId:it.id,namespace:'custom',key:k,type:'boolean',value:'true',compareDigest:d[a]?d[a].compareDigest:null})});
 await writeMeta(set,del);if(undo.length)SEO.lastUndo={id:it.id,at:new Date().toISOString(),old:undo};return{done,held}}
async function writeMeta(set,del){if(set.length){const w=(await gqlA('mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){userErrors{code message}}}',{m:set})).metafieldsSet.userErrors;if(w.length)throw new Error(w[0].code==='STALE_OBJECT'?'the product changed in the store. Rescan it, then try again':w[0].message)}
 if(del.length){const w=(await gqlA('mutation($m:[MetafieldIdentifierInput!]!){metafieldsDelete(metafields:$m){userErrors{message}}}',{m:del})).metafieldsDelete.userErrors;if(w.length)throw new Error(w[0].message)}}
/* put back the metafield values from before the last fix of this product */
async function undoMeta(it,u){const set=[],del=[];u.old.forEach(([ns,k,type,v])=>v==null?del.push({ownerId:u.id,namespace:ns,key:k}):set.push({ownerId:u.id,namespace:ns,key:k,type,value:v}));await writeMeta(set,del);delete FX[dkey(it)];try{localStorage.setItem(KP+'seo_fixed',JSON.stringify(FX))}catch(e){}}
const FIXABLE=['Every video has alt text','Every image has alt text','Alt texts unique and 125 chars max','Internal links point to active products','Keyword density 1-1.5%','Sentences under 20 words'];
const TEXTFIX=['Internal links point to active products','Keyword density 1-1.5%','Sentences under 20 words'];
const MFIX=['Metafields agree with the page','Metafields filled from the page','"Pairs well with" products in stock','Google may show the page'];
const canFixCheck=(it,n)=>it.t==='p'&&!!it.id&&(MFIX.includes(n)?metaPlan(it).length>0:FIXABLE.includes(n)&&(n!=='Keyword density 1-1.5%'||it.dens>1.5));
function canFix(it){return it.t==='p'&&!!it.id&&it.fails.some(f=>canFixCheck(it,f[0]))}
/* only: the name of one check, or nothing for all checks of the product */
async function fixOne(it,only){const P=SEO.P;if(!P||!it.id)throw new Error('Scan the products first');
 const live=window.__live||(A.full.p?new Set(A.p.map(x=>x.handle)):null),lv=live||{has:()=>true};if(!window.__live)window.__live=lv;
 const p=(await P.gql('query($id:ID!){product(id:$id){'+P.FIELDS+'}}',{id:it.id})).product;if(!p)throw new Error('Product not found');
 const r0=P.score(p,lv),names0=new Set(r0.fails.map(f=>f[0])),has=n=>names0.has(n)&&(!only||only===n),done=[],held=[],text=[];let html=p.descriptionHtml||'';
 if(has('Internal links point to active products')&&live){const re=/href="((?:https?:\/\/(?:www\.)?wedoart-il\.com)?\/products\/)([^"?#\/]+)([^"]*)"/gi;const deadH=[...new Set([...html.matchAll(re)].map(m=>m[2]).filter(h=>!live.has(h)))];const map={};
  for(const h of deadH){let x=h,k=0;while(!live.has(x)&&k++<6){const d=await gqlA('query($q:String!){urlRedirects(first:5,query:$q){nodes{path target}}}',{q:'path:/products/'+x});const n=d.urlRedirects.nodes.find(r=>r.path==='/products/'+x);const t=n&&n.target.match(/\/products\/([^\/?#]+)/);if(!t)break;x=t[1]}if(live.has(x))map[h]=x}
  const nh=html.replace(re,(m,pre,h,rest)=>map[h]?'href="'+pre+map[h]+rest+'"':m);if(nh!==html){html=nh;text.push('dead links repaired')}else held.push('the dead link has no redirect to follow')}
 if(has('Sentences under 20 words')){let h2=html;SEO.sent.forEach(f=>{h2=f(h2)});if(h2!==html){html=h2;text.push('long sentences split')}else held.push('the long sentences need a rewrite')}
 if(has('Keyword density 1-1.5%')&&r0.dens>1.5){const cur={...p,descriptionHtml:html},b=SEO.densBuild?SEO.densBuild({p:cur,...P.score(cur,lv)}):null;if(b){html=b.html;text.push('keyword density lowered')}else held.push('the keyword density needs a rewrite')}
 else if(has('Keyword density 1-1.5%'))held.push('the keyword density is too low and needs a rewrite');
 if(html!==(p.descriptionHtml||'')){const r1=P.score({...p,descriptionHtml:html},lv),worse=r1.fails.map(f=>f[0]).filter(n=>!names0.has(n));
  if(worse.length||r1.score<r0.score)held.push('the text change was held back because it would break: '+(worse.join(', ')||'the score'));
  else{const w=await gqlA('mutation($i:ProductUpdateInput!){productUpdate(product:$i){userErrors{message}}}',{i:{id:p.id,descriptionHtml:html}});const ue=w.productUpdate.userErrors;if(ue&&ue.length)throw new Error(ue[0].message);done.push(...text)}}
 if((has('Every image has alt text')||has('Alt texts unique and 125 chars max'))&&SEO.planAlts){const d=await gqlA('query($id:ID!){product(id:$id){title media(first:20){nodes{... on MediaImage{id alt image{url}}}}}}',{id:p.id});const ch=SEO.planAlts(d.product);
  if(ch.length){const w=await gqlA('mutation($f:[FileUpdateInput!]!){fileUpdate(files:$f){userErrors{message}}}',{f:ch});const ue=w.fileUpdate.userErrors;if(ue&&ue.length)throw new Error(ue[0].message);done.push(ch.length+' image alt text'+(ch.length===1?'':'s')+' set')}}
 if(has('Every video has alt text')){const d=await gqlA('query($id:ID!){product(id:$id){title media(first:20){nodes{mediaContentType ... on Video{id alt}}}}}',{id:p.id});
  const tt=String(d.product.title||'').replace(/\s+/g,' ').trim().slice(0,100).replace(/[\s,;:\-–]+$/,''),ch=d.product.media.nodes.filter(m=>m.mediaContentType==='VIDEO'&&m.id&&!(m.alt||'').trim()).map((m,i)=>({id:m.id,alt:tt+' - product video'+(i?' '+(i+1):'')}));
  if(ch.length){const w=await gqlA('mutation($f:[FileUpdateInput!]!){fileUpdate(files:$f){userErrors{message}}}',{f:ch});const ue=w.fileUpdate.userErrors;if(ue&&ue.length)throw new Error(ue[0].message);done.push(ch.length+' video alt text'+(ch.length===1?'':'s')+' set')}}
 if(!only||MFIX.includes(only)){const pts=metaPlan(it,only);if(pts.length){const r=await saveMeta(it,pts);done.push(...r.done);held.push(...r.held)}}
 [...names0].filter(n=>!FIXABLE.includes(n)&&(!only||only===n)).forEach(n=>held.push(n+' needs a manual edit'));
 if(done.length)logFix(it,done,SEO.lastUndo&&SEO.lastUndo.id===it.id?SEO.lastUndo:undefined);SEO.lastUndo=null;return{done,held}}
