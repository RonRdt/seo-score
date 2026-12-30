/* Metafield check for wedoart-il.com products (version 7, December 2026).
   Reads the category metafields (namespace "shopify"), "Pairs well with", and the Google index settings.
   A point is only made when the page itself proves it: a value that the page contradicts, or an empty field whose value is written on the page.
   A field that is empty with no fact on the page is NOT a fault. Runs in the browser and in node (module.exports). */
(function(root){
const DATA=root.MFDATA||(typeof require!=='undefined'?(globalThis.window=globalThis.window||{},require('./mfdata.js'),globalThis.window.MFDATA):null);
const ENT={},IDS={};
Object.keys(DATA.ent).forEach(t=>{Object.entries(DATA.ent[t]).forEach(([id,n])=>{ENT[id]=n;(IDS[t]=IDS[t]||{})[n]=IDS[t][n]||id})});
const TYPE_OF={scent:'fragrance','application-area':'body-area'};
const idOf=(key,name)=>(IDS[TYPE_OF[key]||key]||{})[name];
const nameOf=id=>ENT[id]||'';
const label=k=>DATA.names[k]||k.replace(/-/g,' ').replace(/^./,c=>c.toUpperCase());
const fieldsOf=cat=>(DATA.cats[cat]||[]).map(i=>DATA.keys[i]);
const dec=s=>String(s||'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#39;|&rsquo;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const flat=h=>dec(String(h||'').replace(/<\/(p|li|h[1-6]|div|tr|td|ul|ol)>|<br\s*\/?>/gi,' | ').replace(/<[^>]+>/g,'')).replace(/\s+/g,' ').replace(/(\s*\|\s*)+/g,' | ').trim();
/* the page as plain text: title, all text without link text to other products, and the ingredient list */
function page(p){const html=String(p.descriptionHtml||'');
 /* links and "more from the range" blocks speak about other products */
 const own=html.replace(/<h[2-4][^>]*>(?:(?!<\/h[2-4]>)[\s\S])*?\b(more from|pairs? (well )?with|you may also|related|discover more|complete (the|your)|explore|goes well|shop )[\s\S]*?(?=<h[2-4]|$)/gi,' ').replace(/<a [^>]*>[\s\S]*?<\/a>/gi,' _ ');
 let inci='';const re=/<h[2-6][^>]*>([\s\S]*?)<\/h[2-6]>([\s\S]*?)(?=<h[2-6]|$)/gi;let m;
 while((m=re.exec(html)))if(/ingredient|\binci\b|composition|what is in|what's in|supplement facts/i.test(flat(m[1])))inci+=' | '+flat(m[2]);
 /* sentences about the list itself are not ingredients */
 inci=inci.split(' | ').filter(x=>x&&!/please|check the|can vary|may vary|printed on|manufacturer|may contain|traces|produced (in|on)|same (line|facility|factory)/i.test(x)).join(' | ');
 return{title:dec(p.title||''),text:flat(own),inci}}
const cut=(s,m)=>{const a=Math.max(0,m.index-45),b=m.index+m[0].length+45;return(a?'…':'')+s.slice(a,b).replace(/\s*\|\s*/g,' · ').trim()+(b<s.length?'…':'')};
const find=(s,re,not)=>{const g=new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g');let m;while((m=g.exec(s))){const before=s.slice(Math.max(0,m.index-38),m.index),after=s.slice(m.index+m[0].length,m.index+m[0].length+26);
  if(/\b(no|non|without|free of|free from|not|never|zero|0%|contains no|instead of|excludes?|nor|or)\b[^.|]*$/i.test(before)&&!not)continue;if(/^[\s-]*free\b/i.test(after)&&!not)continue;if(m[0]==='')break;return cut(s,m)}return''};
/* ---- 1. values that the page contradicts: [field, value, where, pattern, words] ---- */
const ANIMAL=/\b(gelatine?|cera alba|(?<!synthetic )beeswax|shellac|lanolin|propolis|royal jelly|carmine|fish oil|bovine|porcine|chicken|beef|anchov\w+|cod liver)\b/i;
const MEAT=/\b(gelatine?|fish oil|bovine|porcine|chicken|beef|anchov\w+|cod liver|carmine)\b/i;
const HONEY=/\b(honey|mel)\b(?!\s*(?:flavou?r|suckle|bush))/i;
const CONTRA=[
 [['product-certifications-standards','dietary-preferences'],'Vegan','inci',ANIMAL],
 [['product-certifications-standards','dietary-preferences'],'Vegan','inci',HONEY],
 [['dietary-preferences'],'Vegetarian','inci',MEAT],
 [['product-certifications-standards'],'Sulfate-free','inci',/\b(sodium|ammonium|magnesium|tea)[- ](laureth|lauryl|coceth|coco|myreth|cetearyl laureth)[- ]?sulph?f?ate\b/i],
 [['product-certifications-standards'],'No artificial fragrance','inci',/\b(parfum|fragrance|perfume)\b/i],
 [['fragrance-level'],'Fragrance-free','inci',/\b(parfum|fragrance|perfume)\b/i],
 [['fragrance'],'Unscented','inci',/\b(parfum|fragrance|perfume)\b/i],
 [['product-certifications-standards'],'Paraben-free','inci',/\b\w*paraben\b/i],
 [['product-certifications-standards'],'Aluminum-free','inci',/\balumin(i)?um\b(?! hydroxide)/i],
 [['product-certifications-standards','dietary-preferences'],'Alcohol-free','inci',/(^|[|,;(]\s*)(alcohol|ethanol|alcohol denat\.?|sd alcohol[^|,]*|ethyl alcohol)\b(?=\s*([|,;()]|$|denat))/i],
 [['dietary-preferences'],'No preservatives','inci',/\b(potassium sorbate|sodium benzoate|sorbic acid|benzoic acid)\b/i],
 [['product-certifications-standards'],'Dye-free','inci',/\b(CI|C\.I\.)\s?(1|2|4|5|6)\d{4}\b/i],
 [['product-certifications-standards'],'Silicone-free','inci',/\b(\w*dimethicone\w*|\w*siloxane|\w*methicone)\b/i],
 [['product-certifications-standards','dietary-preferences'],'Gluten-free','text',/\b(contains?|may contain)(?! no\b)( traces of)?( [a-z]+,?){0,3} ?(gluten|wheat|barley|rye)\b/i],
 [['dietary-preferences'],'Dairy-free','text',/\b(contains?|may contain)(?! no\b)( traces of)?( [a-z]+,?){0,3} ?(milk|dairy|lactose)\b/i],
 [['dietary-preferences'],'Soy-free','text',/\bcontains?(?! no\b)( [a-z]+,?){0,2} ?soy(a|beans?)?\b/i]
];
/* ---- 2. empty fields whose value is written on the page: [field, value, where (t title, x text, i ingredients, f title or text), pattern, not when] ---- */
const CAPS=/\b(soft ?gels?|softgel capsules|soft capsules|vegan capsules|veg(etable|etarian)? ?caps(ules)?|capsules|caplets|tablets)\b/i;
const FILL=[
 ['spf-level','*spf','t',/\bSPF ?(\d+)(\+)?/i],
 ['route-of-administration','Oral','t',/\b(capsules|caplets|tablets|softgels?|gummies|lozenges|syrup)\b/i],
 ['product-certifications-standards','Paraben-free','x',/\b(paraben-free|free of parabens|without parabens|no parabens|free from parabens)\b/i],
 ['product-certifications-standards','Cruelty-free','x',/\b(cruelty-free|not tested on animals|no animal testing|without animal testing)\b/i],
 ['product-certifications-standards','Vegan','f',/\b(is vegan|vegan formula|100% vegan|vegan-friendly|suitable for vegans|certified vegan)\b/i],
 ['product-certifications-standards','Kosher','x',/\b(is kosher|kosher certif\w+|certified kosher|kosher (pareve|dairy|under)|badatz|mehadrin)\b/i],
 ['dietary-preferences','Kosher','f',/\b(is kosher|kosher certif\w+|certified kosher|kosher (pareve|dairy|under)|badatz|mehadrin)\b/i],
 ['dietary-preferences','Vegan','f',/\b(is vegan|vegan formula|vegan capsules|100% vegan|suitable for vegans)\b/i],
 ['dietary-preferences','Gluten-free','f',/\bgluten-free\b/i],
 ['dietary-preferences','Sugar-free','f',/\bsugar[- ]free\b/i],
 ['flavor','*flavor','t',/\b(strawberry|vanilla|chocolate|orange|raspberry|banana|lemon|cherry|peach|blueberry|mint|coffee|caramel|apple|ginger|cinnamon|coconut)[ -]flavou?r(ed)?\b/i],
 ['target-gender','Male','t',/\b(for men|men's|mens)\b/i,/\bwomen/i],
 ['target-gender','Female','t',/\b(for women|women's|womens)\b/i,/\b(for|&|and) men\b/i],
 ['target-gender','Unisex','x',/\b(unisex|(for|suits) both (men and women|women and men)|suits (men and women|women and men))\b/i],
 ['age-group','Adults','x',/\b(for adults(?! and)|for adult use|adults only)\b/i,/\b(children|kids|child|bab(y|ies)|teens?)\b/i],
 ['product-form','Spray','t',/\b(spray)\b/i],['product-form','Serum','t',/\bserum\b/i],['product-form','Lotion','t',/\blotion\b/i],['product-form','Cream','t',/\bcream\b/i,/\bgel cream|cream gel|cleanser|soap|wash|scrub\b/i],
 ['product-form','Mousse','t',/\bmousse\b/i],['product-form','Foam','t',/\bfoam\b/i],['product-form','Oil','t',/\boil\b/i,/\b(shampoo|cream|soap|mask|conditioner|lotion|gel|free|wash|butter|serum|scrub|balm|spray|capsules|softgels?)\b/i],['product-form','Wipes','t',/\bwipes\b/i],
 ['body-area','Hands','t',/\bhand (cream|soap|lotion|wipes|wash)\b/i],['body-area','Feet','t',/\bfoot (cream|balm|scrub|peel|mask|spray)\b/i],['body-area','Heels','t',/\bheel\b/i],['body-area','Face','t',/\b(face|facial)\b/i],['body-area','Full body','t',/\bbody (cream|lotion|wash|butter|scrub|oil|mist|milk|soap)\b/i],
 ['texture','Lightweight','x',/\b(lightweight|light) (texture|formula|gel|cream|lotion|serum|fluid)\b/i],['texture','Velvety','x',/\bvelvety\b/i],['texture','Silky','x',/\bsilky (texture|feel|finish)\b/i],['texture','Non-greasy','x',/\bnon-greasy\b/i],
 ['application-type','Rinse-out','t',/\b(shampoo|conditioner)\b/i,/\bdry shampoo|leave-in|no[- ]rinse|spray\b/i],['application-type','Leave-in','t',/\b(leave-in|no[- ]rinse|dry shampoo)\b/i],
 ['suitable-for-skin-type','All skin types','f',/\ball skin types\b/i],['suitable-for-skin-type','Sensitive','f',/\b(made|suits|suitable|designed|ideal|formulated|created) for sensitive skin\b/i],['suitable-for-skin-type','Dry','f',/\bfor dry skin\b/i],['suitable-for-skin-type','Oily','f',/\bfor oily skin\b/i],
 ['suitable-for-hair-type','All hair types','f',/\ball hair types\b/i],['suitable-for-hair-type','Curly','t',/\bcurl(y|s)\b/i],['suitable-for-hair-type','Dry','t',/\bdry hair\b/i],['suitable-for-hair-type','Oily','t',/\boily hair\b/i],['suitable-for-hair-type','Colored','t',/\bcolou?red hair\b/i],
 ['moisturizer-type','Night care','t',/\bnight cream\b/i],['moisturizer-type','Day care','t',/\bday cream\b/i],
 ['allergen-information','Soybeans','x',/(?<!may )\bcontains? soy\b/i],['allergen-information','Milk','x',/(?<!may )\bcontains? milk\b/i],['allergen-information','Fish','x',/(?<!may )\bcontains? fish\b/i],['allergen-information','Sesame','x',/(?<!may )\bcontains? sesame\b/i],['allergen-information','Wheat','x',/(?<!may )\bcontains? (wheat|gluten)\b/i],
 ['active-ingredient','Aloe vera','i',/\baloe (vera|barbadensis)\b/i],['active-ingredient','Shea butter','i',/\b(shea butter|butyrospermum parkii)\b/i],['active-ingredient','Hyaluronic acid','i',/\b(hyaluronic acid|sodium hyaluronate)\b/i],['active-ingredient','Niacinamide','i',/\bniacinamide\b/i],['active-ingredient','Collagen','i',/\bcollagen\b/i],['active-ingredient','Retinol','i',/\bretinol\b/i],
 ['constitutive-ingredients','Glycerin','i',/(^|[|,(] ?|vegetable )glycerine?\b/i],['constitutive-ingredients','Aloe vera','i',/\baloe (vera|barbadensis)\b/i],['constitutive-ingredients','Shea butter','i',/\b(shea butter|butyrospermum parkii)\b/i],['constitutive-ingredients','Jojoba oil','i',/\b(jojoba|simmondsia chinensis)\b/i],['constitutive-ingredients','Olive oil','i',/\b(olive oil|olea europaea( \(olive\))? fruit oil)\b/i],['constitutive-ingredients','Vitamin E','i',/\b(vitamin e|tocopherol|tocopheryl acetate)\b/i],['constitutive-ingredients','Argan oil','i',/\bargan(ia spinosa)?\b/i],['constitutive-ingredients','Coconut oil','i',/\b(coconut oil|cocos nucifera( \(coconut\))? oil)\b/i],
 ...['Magnesium','Zinc','Iron','Calcium','Selenium','Iodine','Vitamin C','Vitamin D3','Vitamin B12','Vitamin E','Vitamin A','Vitamin K2','Collagen','Curcumin','Ginseng','Echinacea','Spirulina','Moringa','Propolis','Inulin'].map(n=>['detailed-ingredients',n,'t',new RegExp('\\b'+n+'\\b','i')]),
 ...['Magnesium','Zinc','Iron','Calcium','Selenium','Iodine','Vitamin C','Vitamin E','Vitamin A','Collagen','Spirulina','Probiotics'].map(n=>['dietary-supplements',n,'t',new RegExp('\\b'+n+'\\b','i')]),['dietary-supplements','Vitamin D','t',/\bvitamin d3?\b/i],['dietary-supplements','Vitamin B','t',/\b(vitamin )?b(1|2|3|5|6|7|9|12|-complex| complex)\b/i],['dietary-supplements','Omega fatty acids','t',/\bomega\b/i],
].filter(r=>r[1][0]==='*'||idOf(r[0],r[1]));
/* points that Ron or an earlier check settled: never shown again (barcode -> values) */
const SETTLED={'7290100629147':['Vegan'],'7290104963063':['Vegan','No artificial colors'],'7290118550389':['Argan oil'],'7290018855126':['Vegan'],'7290015458993':['Gluten-free']};
/* the same fact in the other field is enough */
const SISTER={'product-certifications-standards':'dietary-preferences','dietary-preferences':'product-certifications-standards'};
/* fields that count toward the score when the page gives the value; the others are shown as "can be filled" and do not count */
const COUNTS=new Set(['spf-level','route-of-administration','product-certifications-standards','dietary-preferences','flavor','target-gender','age-group','application-type','suitable-for-skin-type','suitable-for-hair-type','moisturizer-type','allergen-information','detailed-ingredients','dietary-supplements']);
const parse=v=>{try{const a=JSON.parse(v);return Array.isArray(a)?a.map(x=>String(x).split('/').pop()):[]}catch(e){return[]}};
/* saved fields of a product as {key:[ids]} */
function saved(p){const o={};((p.metafields&&p.metafields.nodes)||[]).forEach(m=>{const a=parse(m.value);if(a.length)o[m.key]=a});return o}
const barcodeOf=p=>{const v=p.variants&&p.variants.nodes&&p.variants.nodes[0];return v?(v.barcode||(v.barcodes&&v.barcodes.nodes[0]&&v.barcodes.nodes[0].value)||v.sku||''):''};
/* text check of one product. Returns points: {id, kind, key, field, value, say, why, set} ; set = the full new id list for the field */
function check(p){const pts=[];if(!p.metafields)return pts;const cat=p.category?String(p.category.id).split('/').pop():'',mf=saved(p),P=page(p),ok=SETTLED[barcodeOf(p)]||[],allowed=new Set(fieldsOf(cat));
 const where={inci:P.inci,text:P.text};
 const seen=new Set();
 CONTRA.forEach(([keys,val,wh,re])=>keys.forEach(k=>{const id=idOf(k,val);if(!id||!mf[k]||!mf[k].includes(id)||ok.includes(val)||seen.has(k+val))return;
  if(/^(No artificial fragrance|Unscented|Fragrance-free)$/.test(val)&&/lavido/i.test(p.vendor||''))return; /* natural oils give the scent */
  let why=find(where[wh],re);if(!why)return;if(val==='Vegan'){const nv=/[^.|]*\bnot (suitable for )?vegans?\b[^.|]*\.?/i.exec(P.text);if(nv)why=nv[0].trim()}seen.add(k+val);pts.push({id:k+':-'+val,kind:'wrong',key:k,field:label(k),value:val,say:'"'+val+'" does not agree with the page',why,out:[id],in:[]})}));
 /* SPF */
 const sm=/\bSPF ?(\d+)(\+)?/i.exec(P.title);
 if(mf['spf-level']&&sm){const want=idOf('spf-level','SPF '+sm[1]+(sm[2]||'')),have=mf['spf-level'];if(want&&!have.includes(want))pts.push({id:'spf-level:'+nameOf(want),kind:'wrong',key:'spf-level',field:label('spf-level'),value:have.map(nameOf).join(', '),say:'The title says '+nameOf(want)+', the field says '+have.map(nameOf).join(', '),why:P.title,out:have,in:[want]})}
 {const id=idOf('product-certifications-standards','SPF protection'),k='product-certifications-standards';if(mf[k]&&mf[k].includes(id)&&!/\bSPF|sun protection factor/i.test(P.title+' '+flat(p.descriptionHtml)))pts.push({id:k+':-SPF protection',kind:'wrong',key:k,field:label(k),value:'SPF protection',say:'"SPF protection", but the page gives no SPF',why:'',out:[id],in:[]})}
 /* children on a product that is not for them */
 const kid=['Kids','Babies','Toddlers','All ages','Newborn'].map(n=>idOf('age-group',n)).filter(i=>i&&(mf['age-group']||[]).includes(i));
 if(kid.length){const why=find(P.text,/\b((not (suitable|intended|recommended) )?(for )?adults only|not (suitable|intended|recommended) for (children|kids)|not for (children|kids)\b|for adults only|under (the age of )?(12|14|16|18))\b/i,true);
  if(why&&/hb-1-9-6/.test(cat)&&!/keep (it )?out of|reach/i.test(why)){const ad=idOf('age-group','Adults');pts.push({id:'age-group:-kids',kind:'wrong',key:'age-group',field:label('age-group'),value:kid.map(nameOf).join(', '),say:'"'+kid.map(nameOf).join(', ')+'", but the page says that it is not for children',why,out:kid,in:(mf['age-group'].includes(ad)?[]:[ad])})}}
 /* empty fields */
 const add={};
 FILL.forEach(([k,val,wh,re,not])=>{if(mf[k]||!allowed.has(k))return;if(k==='detailed-ingredients'&&!/^(hb-1-9|fb)/.test(cat))return;const src=wh==='t'?P.title:wh==='i'?P.inci:wh==='x'?P.text:P.title+' | '+P.text;if(not&&not.test(src))return;const why=find(src,re);if(!why)return;let v=val;
  if(val[0]==='*'){const m=re.exec(src);v=val==='*spf'?'SPF '+m[1]+(m[2]||''):m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()}
  const id=idOf(k,v);if(!id||ok.includes(v))return;const sis=SISTER[k];if(sis&&mf[sis]&&mf[sis].includes(idOf(sis,v)))return;(add[k]=add[k]||[]).push([v,id,why])});
 if(add['dietary-preferences']&&add['product-certifications-standards']){const c=new Set(add['product-certifications-standards'].map(x=>x[0]));add['dietary-preferences']=add['dietary-preferences'].filter(x=>!c.has(x[0]));if(!add['dietary-preferences'].length)delete add['dietary-preferences']}
 Object.entries(add).forEach(([k,a])=>pts.push({id:k+':+'+a.map(x=>x[0]).sort().join(','),kind:COUNTS.has(k)?'empty':'more',key:k,field:label(k),value:a.map(x=>x[0]).join(', '),say:'Empty, and the page says: '+a.map(x=>x[0]).join(', '),why:a[0][2],out:[],in:a.map(x=>x[1])}));
 if(cat&&cat!=='gc'&&allowed.size>=4&&!Object.keys(mf).length)pts.push({id:'none',kind:'empty',key:'none',field:'Category metafields',value:'',say:'No category metafield is filled ('+allowed.size+' fields exist for this category)',why:p.category.fullName||'',out:[],in:[]});
 if((p.ix&&p.ix.value==='false')||(p.fo&&p.fo.value==='false')||(('ix' in p)&&!p.ix)||(('fo' in p)&&!p.fo))pts.push({id:'index',kind:'index',key:'index',field:'Google index settings',value:'',say:'isIndex or isFollow is not "true"',why:'All other products have both on "true".',out:[],in:[]});
 return pts}
/* "Pairs well with": needs the stock of all products. byId: Map(product id -> {title, vendor, qty, tags, ptype}) */
const vkey=v=>String(v||'').toLowerCase().trim();
function pairs(it,byId,vendorCount){if(!it.pw||!(it.qty>0))return null; /* the page of a sold-out product shows similar products by itself */
 const bad=it.pw.filter(id=>{const o=byId.get(id);return !o||!(o.qty>0)});
 if(bad.length)return{id:'pairs:'+bad.join(','),kind:'pairs',key:'pairs',field:'Pairs well with',value:'',say:bad.length===1?'1 product is sold out or not active':bad.length+' products are sold out or not active',why:bad.map(id=>{const o=byId.get(id);return o?((o.barcode?o.barcode+' ':'')+o.title):'a product that is not active'}).join(' · '),bad};
 if(!it.pw.length&&(vendorCount.get(vkey(it.vendor))||0)-1>=4&&!/gift card/i.test(it.title))return{id:'pairs:empty',kind:'pairs',key:'pairs',field:'Pairs well with',value:'',say:'Empty, and the brand has other products in stock',why:'',bad:[]};
 return null}
/* best partners in stock of the same brand: same tags count, the same product name words count against twins */
const generic=/^(brand:|size:|collection:|\d)/;
/* a product for babies or children gets only partners for babies, children or the whole family */
const young=o=>(o.tags||[]).some(t=>/^audience:(bab|kid|child|famil)/i.test(t))||/\b(bab(y|ies)|kids?|child(ren)?)\b/i.test(o.title),small=o=>(o.tags||[]).some(t=>/^audience:(bab|kid|child)/i.test(t))||/\b(bab(y|ies)|kids?|child(ren)?)\b/i.test(o.title);
function partners(it,all,n,skip){const S=small(it);const T=new Set((it.tags||[]).filter(t=>!generic.test(t))),have=new Set(skip||[]);
 return all.filter(o=>o.id!==it.id&&vkey(o.vendor)===vkey(it.vendor)&&o.qty>0&&!have.has(o.id)&&!/gift card/i.test(o.title)&&(!S||young(o))).map(o=>{let s=0;(o.tags||[]).forEach(t=>{if(T.has(t))s+=/^(line:|series:)/.test(t)?3:/^type:/.test(t)?0:1});if(o.ptype&&o.ptype!==it.ptype)s+=.5;return[s,o]}).sort((a,b)=>b[0]-a[0]||String(a[1].title).localeCompare(b[1].title)).slice(0,n).map(x=>x[1])}
const MF={vkey,check,pairs,partners,saved,page,label,nameOf,idOf,fieldsOf,known:cat=>!!DATA.cats[cat]};
root.MF=MF;if(typeof module!=='undefined'&&module.exports)module.exports=MF;
})(typeof window!=='undefined'?window:globalThis);
