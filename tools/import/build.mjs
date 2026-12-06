// يبني قاعدة المحتوى public/content من النصوص المجلوبة + ملفات التحرير content-src
// يفشل صراحة إن لم يجد نصًا أحال إليه التحرير، فلا يُعرض شاهد بلا مصدر.
import fs from 'node:fs';import path from 'node:path';import{createHash}from'node:crypto';
import{api}from'./ws.mjs';import{fixText,stats as fixStats}from'./fix.mjs';import{buildPoems}from'./poems.mjs';
import{normalize,detectRawi,stripMarks}from'../../src/lib/arabic.ts';import{detectMeter,meterById}from'../../src/lib/arud.ts';
import{ERAS}from'../../content-src/eras.mjs';import{POETS}from'../../content-src/poets.mjs';import{BOOKS,AKHBAR}from'../../content-src/books.mjs';import{CURATED,DAILY,FAWAID}from'../../content-src/curated.mjs';import{CORRECTIONS}from'../../content-src/corrections.mjs';import{findShift,unshift}from'./align.mjs';import{TRACKS}from'../../content-src/lessons.mjs';
const ROOT=path.resolve(import.meta.dirname,'../..'),OUT=path.join(ROOT,'public/content'),C=path.join(ROOT,'tools/.cache');
fs.rmSync(OUT,{recursive:true,force:true});for(const d of['','poems','books','lexicon'])fs.mkdirSync(path.join(OUT,d),{recursive:true});
const warn=[],W=(f,o)=>fs.writeFileSync(path.join(OUT,f),JSON.stringify(o));
const wsUrl=t=>'https://ar.wikisource.org/wiki/'+encodeURIComponent(t.replace(/ /g,'_'));
const page=async(t,h='ar.wikisource.org')=>{const p=(await api({action:'query',prop:'revisions',rvprop:'content|ids|timestamp',rvslots:'main',titles:t,redirects:1},h)).query.pages[0];return{rev:p.revisions[0].revid,ts:p.revisions[0].timestamp,text:p.revisions[0].slots.main.content}};

// ---------- القصائد ----------
const{poems,report}=buildPoems();
const DB={};const tidy=s=>fixText(tidy0(s));const tidy0=s=>s.replace(/ـ+/g,'').replace(/\s+/g,' ').replace(/'{2,}/g,'').trim();
for(const p of POETS)DB[p.id]=(poems[p.id]||[]).map(o=>({id:`${p.id}-${o.pid}`,title:tidy(o.title),v:o.v.map(x=>x.map(tidy)),rawi:o.rawi,meter:o.meter,ease:o.ease,muallaqa:false,incomplete:o.incomplete,src:{name:'ويكي مصدر',title:o.pageTitle,url:wsUrl(o.pageTitle),rev:o.rev,date:o.ts.slice(0,10)}}));
// نصوص مأخوذة من كتب لا من صفحات مستقلة
const extra=(poet,n,title,v,src,o={})=>{v=v.map(x=>x.map(tidy));const m=o.noMeter?null:detectMeter(v.flat());DB[poet].push({id:`${poet}-x${n}`,title,v,rawi:o.noRawi?null:detectRawi(v.map(x=>x[1]||x[0]))?.rawi??null,meter:m?{id:m.id,share:+m.share.toFixed(2),n:m.tested}:null,ease:o.ease||1,incomplete:!!o.excerpt,src,purpose:o.purpose,form:o.form,featured:o.featured,ctx:o.ctx})};
const star=t=>t.split(/\n+/).filter(l=>l.includes('**')).map(l=>l.split('**').map(s=>s.trim()));
const cut=(t,a,b)=>{const i=t.indexOf(a);if(i<0)throw Error('لم أجد: '+a);const j=b?t.indexOf(b,i):t.length;if(j<0)throw Error('لم أجد: '+b);return t.slice(i,j)};
{
  const m=await page('شعر المعتمد بن عباد'),S={name:'تاريخ الإسلام للذهبي، عن ويكي مصدر',title:'شعر المعتمد بن عباد',url:wsUrl('شعر المعتمد بن عباد'),rev:m.rev,date:m.ts.slice(0,10)};
  extra('mutamid',1,'فيما مضى كنت بالأعياد مسرورا',star(cut(m.text,'فيما مضى','ودخل عليه ولده')),S,{purpose:'الشكوى',featured:1,ctx:'قاله في أسره بأغمات وقد دخلت عليه بناته يوم عيد.'});
  extra('mutamid',2,'تبدلت من ظل عز البنود',star(cut(m.text,'تَبَدَّلْتُ','وقيل')),S,{purpose:'الشكوى'});
  extra('mutamid',3,'قيدي أما تعلمني مسلما',star(cut(m.text,'قَيْدي','وللمعتمد وقد')),S,{purpose:'الشكوى'});
  extra('mutamid',4,'لما تماسكت الدموع',star(cut(m.text,'لمّا تماسكتِ')).map(([a,b])=>a.endsWith('ـ')||/^ع /.test(b)?[a,b]:[a,b]),S,{purpose:'الفخر',featured:1,ctx:'قاله وقد أُحيط به في إشبيلية.'});
  const t=await page('تاريخ الطبري/الجزء الثالث'),T={name:'تاريخ الطبري، الجزء الثالث، عن ويكي مصدر',title:'تاريخ الطبري/الجزء الثالث',url:wsUrl('تاريخ الطبري/الجزء الثالث'),rev:t.rev,date:t.ts.slice(0,10)};
  extra('rawaha',1,'لكنني أسأل الرحمن مغفرة',star(cut(t.text,'لكنني أسأل الرحمن','ثم إن القوم')),T,{purpose:'الجهاد',featured:1,ctx:'قاله عند خروج المسلمين إلى مؤتة سنة ٨هـ.'});
  extra('rawaha',2,'أقسمت يا نفس لتنزلنه',star(cut(t.text,'أقسمت يا نفس','وقال أيضًا')),T,{purpose:'الجهاد',ctx:'ارتجز به يوم مؤتة حين أخذ الراية.'});
  extra('rawaha',3,'يا نفس إلا تقتلي تموتي',star(cut(t.text,'يا نفس إلا تقتلي','قال: ثم نزل')),T,{purpose:'الجهاد',ctx:'ارتجز به يوم مؤتة قبل أن يستشهد.'});
  const b=await page('البداية والنهاية/الجزء العاشر/أبو نواس الشاعر'),BN={name:'البداية والنهاية لابن كثير، عن ويكي مصدر',title:'البداية والنهاية/الجزء العاشر',url:wsUrl('البداية والنهاية/الجزء العاشر/أبو نواس الشاعر'),rev:b.rev,date:b.ts.slice(0,10)};
  extra('abunuwas',1,'يا رب إن عظمت ذنوبي كثرة',cut(b.text,'يا رب إن عظمت','وقال يوسف').split('\n').filter(l=>l.includes(' * ')).map(l=>l.split(' * ')),BN,{purpose:'الزهد',featured:1,ctx:'نقل ابن كثير أنهم وجدوا الأبيات في رقعة عند رأسه بخطه.'});
  const iq=JSON.parse(fs.readFileSync(path.join(C,'books/iqd.json'))).find(p=>p.title.endsWith('الثاني/16'));const kh=cut(iq.text,'أعيني جودا ولا تجمدا','وقالت أيض').trim().split(/(?<= (?:تجمدا|الندى|الجواد|السيدا|العما|أمردا|غالهم|مولدا|بابه|يحمدا)) /);// المصدر يسرد الأبيات متصلة، فقُسمت عند أواخر الأشطر
  if(kh.length!==10)throw Error('تقسيم أبيات الخنساء '+kh.length);const kv=[];for(let i=0;i<10;i+=2)kv.push([kh[i],kh[i+1]]);extra('khansa',1,'أعيني جودا ولا تجمدا',kv,{name:'العقد الفريد لابن عبد ربه، عن ويكي مصدر',title:iq.title,url:wsUrl(iq.title),rev:iq.rev,date:iq.ts.slice(0,10)},{purpose:'الرثاء',featured:1,ctx:'في رثاء أخيها صخر.'});
  const mq=await page('مجلة المقتبس/العدد 53/أبو العلاء المعري');extra('maarri',1,'غير مجد في ملتي واعتقادي (مطلعها)',[['غير مجد','ملتي'],['صوت النعي','صوت البشير'],['تلكم الحمامة','غصنها']].map(([q])=>{const l=mq.text.split('\n').find(l=>stripMarks(l).includes(q));const[a,z]=l.split('...').map(x=>x.trim());return z.startsWith('س ')?[a+'س',z.slice(2)]:[a,z]}),{name:'مجلة المقتبس، العدد ٥٣، عن ويكي مصدر',title:'مجلة المقتبس/العدد 53',url:wsUrl('مجلة المقتبس/العدد 53/أبو العلاء المعري'),rev:mq.rev,date:mq.ts.slice(0,10)},{purpose:'الرثاء',featured:1,excerpt:1,ease:2,ctx:'هذه ثلاثة أبيات من مطلع الدالية كما وردت في المصدر، وليست القصيدة كاملة.'});
  const k=await page('مقدمة ابن خلدون - الجزء السادس'),K={name:'مقدمة ابن خلدون، عن ويكي مصدر',title:'مقدمة ابن خلدون - الجزء السادس',url:wsUrl('مقدمة ابن خلدون - الجزء السادس'),rev:k.rev,date:k.ts.slice(0,10)};
  extra('lisan',1,'جادك الغيث إذا الغيث همى',cut(k.text,'جادك الغيث','و أما المشارقة').split('\n').map(l=>l.trim().split(/\s{3,}/)).filter(x=>x.length===2).map(x=>x.map(s=>s.replace(/(^| )و (?=\S)/g,'$1و'))),K,{purpose:'الموشحات',form:'موشح',featured:1,noRawi:true,noMeter:true,ctx:'موشحة في مدح الغني بالله صاحب غرناطة، على منوال موشحة ابن سهل. والبيت الأول مطلعها، ثم تتوالى الأدوار والأقفال.'});
  const y=await page('محمد ولد أحمد يورة','ar.wikipedia.org'),Y={name:'ويكيبيديا العربية، عن مصادرها',title:'محمد ولد أحمد يورة',url:'https://ar.wikipedia.org/wiki/'+encodeURIComponent('محمد_ولد_أحمد_يورة'),rev:y.rev,date:y.ts.slice(0,10)};
  const ab=[...y.text.slice(y.text.indexOf('=== شعره الفصيح ==='),y.text.indexOf('=== [[شعر الزريگة')).matchAll(/\{\{أبيات\|([^{}]*)\}\}/g)].map(m=>m[1].trim().split('\n').map(l=>l.replace(/'''/g,'').split('\\\\')));
  const ti=['أتمسك دمع العين وهو ذروف','حكم الزمان وحكمه لن ينقضا','على الربع بالمدروم أيه وحيه','أهذي جمال البين مسيا تنوخ'],pu=['النسيب','النسيب','الوقوف على الربوع','الرثاء'];
  ab.forEach((v,i)=>extra('ahmadyura',i+1,ti[i],v,Y,{purpose:pu[i],featured:i===2?1:0,ease:2,ctx:i===3?'في رثاء والدته.':i===2?'المدروم: اسم موضع.':null}));
  const h=fs.readFileSync(path.join(ROOT,'content-src/sources/aldiwan-128535.html'),'utf8');const dv=[...h.matchAll(/<div class="poem-line">(.*?)<\/div>/g)].map(m=>[...m[1].matchAll(/<span>(.*?)<\/span>/g)].map(x=>x[1].replace(/<[^>]+>/g,'')));
  extra('ahmadyura',5,'حي الربوع من الكثيب الأبلق',dv,{name:'موقع الديوان',title:'حي الربوع من الكثيب الابلق',url:'https://www.aldiwan.net/poem128535.html',date:'2026-12-05'},{purpose:'الوقوف على الربوع',ease:2});
}
// ---------- إصلاح بنية القصائد ----------
// ١) تصحيحات يدوية موثقة  ٢) ردّ الأشطر المنزاحة  ٣) حذف الأبيات المكررة تكرارًا ناتجًا عن النقل
const repairs=[];
for(const[pid,a]of Object.entries(DB))for(const o of a){
  const c=CORRECTIONS[o.id];
  if(c){if(c.set)for(const[n,x]of Object.entries(c.set))o.v[n-1]=x;if(c.keep)o.v=o.v.slice(c.keep[0]-1,c.keep[1]);if(c.ctx)o.ctx=[o.ctx,c.ctx].filter(Boolean).join(' ');o.incomplete=true;repairs.push({id:o.id,kind:'تصحيح يدوي',note:c.ctx})}
  const s=findShift(o.v);if(s){o.v=unshift(o.v,s.j);o.incomplete=true;repairs.push({id:o.id,kind:'ردّ أشطر منزاحة',at:s.j+1})}
  const key=x=>normalize(x.join(' '));const ks=o.v.map(key);const drop=new Set();
  // تكرار متجاور، أو كتلة من بيتين فأكثر تتكرر بترتيبها
  ks.forEach((k,i)=>{if(k.length<9)return;if(i&&ks[i-1]===k){drop.add(i);return}const f=ks.indexOf(k);if(f<i&&(ks[i+1]&&ks[f+1]===ks[i+1]||ks[i-1]&&f&&ks[f-1]===ks[i-1]))drop.add(i)});
  if(drop.size){o.v=o.v.filter((_,i)=>!drop.has(i));repairs.push({id:o.id,kind:'حذف تكرار ناتج عن النقل',n:drop.size,at:[...drop].map(i=>i+1)})}
}
fs.mkdirSync(path.join(ROOT,'docs/review'),{recursive:true});fs.writeFileSync(path.join(ROOT,'docs/review/repairs.json'),JSON.stringify(repairs,null,1));
console.log('إصلاح البنية:',Object.entries(repairs.reduce((a,r)=>(a[r.kind]=(a[r.kind]||0)+1,a),{})));
// إحالة إلى بيت من المدوّنة
const idx={};for(const[p,a]of Object.entries(DB))idx[p]=a.flatMap(o=>o.v.map((x,i)=>({o,i,x,n:normalize(x.join(' '))})));
const ref=([poet,words],why)=>{const q=normalize(words);const hit=idx[poet]?.filter(e=>e.n.includes(q)).sort((a,b)=>(b.o.curated|0)-(a.o.curated|0)||b.o.v.length-a.o.v.length)[0];if(!hit){warn.push(`${why}: ${poet} «${words}»`);return null}return{poem:hit.o.id,i:hit.i,a:hit.x[0],b:hit.x[1],poet}};
// المختارات والأغراض
for(const[poet,q,purpose,feat,nick,mu]of CURATED){const n=normalize(q);const o=DB[poet].filter(o=>normalize(o.v[0].join(' ')).startsWith(n)).sort((a,b)=>b.v.length-a.v.length)[0];if(!o){warn.push(`مختارات: ${poet} «${q}»`);continue}o.purpose=purpose;o.curated=1;if(feat)o.featured=1;if(nick)o.nick=nick;if(mu)o.muallaqa=true}
const daily=DAILY.map(([p,q,m,vo,b,c])=>{const r=ref([p,q],'بيت اليوم');return r&&{...r,note:{m,vo,b,c}}}).filter(Boolean);

// ---------- الكتب ----------
const unwiki=t=>unwiki0(t).split('\n').map(fixText).join('\n');
const unwiki0=t=>t.replace(/<!--.*?-->/gs,'').replace(/<ref[^>]*\/>|<ref.*?<\/ref>/gs,'').replace(/\{\|.*?\|\}/gs,'').replace(/\{\{\s*(صل|ص|صلى الله عليه وسلم)\s*\}\}/g,'ﷺ').replace(/\{\{\s*أبيات\s*\|/g,'\n').replace(/\\\\/g,' ** ').replace(/\{\{[^{}]*\}\}/gs,'').replace(/\{\{[^{}]*\}\}/gs,'').replace(/\}\}/g,'').replace(/\[\[(تصنيف|ملف|File|Category)[^\]]*\]\]/g,'').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,'').replace(/'{2,}/g,'').replace(/__[^_\s]+__/g,'').replace(/&nbsp;/g,' ').replace(/&[a-z]+;/g,' ').replace(/[ \t]+/g,' ');
const LEWD=/(^| )[وفبل]?(ال)?(ايري|ايره|فيشه|بظر|بظرها|زبه|زبي|كسها|نيك|ينيك|ناكها|نكتها|فقحه|خصيتيه|قحبه|لواط|لوطي|ضرط|ضرطه|يضرط|سحاق|مابون|حرها|فرجها|منيوك)( |$)/;
const order=t=>{const O=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن'];const m=t.match(/الجزء (ال\S+?)(?:\/|$|:| )/);return(m?O.indexOf(m[1])+1:0)*1000+(+(t.match(/\/(\d+)$/)?.[1]||0))};
const books=[],raw={},bookRepairs=[];
for(const b of BOOKS){const meta={id:b.id,title:b.title,author:b.author,died:b.died,about:b.about,why:b.why,lexicon:!!b.lexicon,chapters:null};
  if(b.src){const pages=JSON.parse(fs.readFileSync(path.join(C,'books',b.src+'.json')));raw[b.id]=pages;
    let ps=pages.filter(p=>unwiki(p.text).trim().length>700&&!/^#تحويل/.test(p.text));ps=ps.map((p,i)=>({p,k:order(p.title)||0,i})).sort((a,z)=>a.k-z.k||a.i-z.i).map(x=>x.p);
    const ch=[];let dropped=0;
    for(const p of ps){const base=p.title.split('/').slice(1).join('، ').replace(/،? ?(\d+)$/,(_,n)=>` (${n})`)||(p.title.includes(' - ')?p.title.split(' - ')[1]:'');
      const secs=[];let cur={h:'',t:[]};for(const l of unwiki(p.text).split('\n')){const h=l.match(/^=+\s*(.+?)\s*=+\s*$/);if(h){if(cur.t.length)secs.push(cur);cur={h:h[1],t:[]}}else{const s=l.replace(/^[:*#|!]+\s*/,'').trim();if(s&&s!=='|')cur.t.push(s)}}if(cur.t.length)secs.push(cur);
      // دمج الفصول القصيرة وتقسيم الطويلة
      const parts=[];for(const s of secs){let buf=[],len=0,n=0;const flush=()=>{if(buf.length)parts.push({h:s.h,n:n++,t:buf,len});buf=[];len=0};for(let x of s.t){while(x.length>9000){let c=x.lastIndexOf(' ',6000);buf.push(x.slice(0,c));x=x.slice(c+1);len+=c;if(len>9000)flush()}buf.push(x);len+=x.length;if(len>11000)flush()}flush()}
      const merged=[];for(const s of parts){const L=merged.at(-1);if(L&&L.len+s.len<9000){if(s.h&&s.n===0)L.t.push('# '+s.h);L.t.push(...s.t);L.len+=s.len}else merged.push({h:s.h,n:s.n,t:(s.h&&s.n===0&&base?['# '+s.h]:[]).concat(s.t),len:s.len})}
      merged.forEach((s,i)=>{if(LEWD.test(' '+normalize(s.t.join(' '))+' ')){dropped++;return}const title=[base||s.h,base&&merged.length>1?(s.h&&s.h!==base?s.h:`القسم ${i+1}`):''].filter(Boolean).join(' — ')||`القسم ${i+1}`;ch.push({title:title.slice(0,90),t:s.t,url:wsUrl(p.title)})})}
    // كتلة فقرات تتكرر بترتيبها داخل الفصل نفسه خطأ نقل: تُحذف النسخة الثانية. والفصل الخالي يُسقط.
    for(const c of ch){const ks=c.t.map(x=>normalize(x));const drop=new Set();ks.forEach((k,i)=>{if(k.length<40)return;const f=ks.indexOf(k);if(f<0||f>=i)return;if(ks[i+1]&&ks[f+1]===ks[i+1]&&f+1<i||ks[i-1]&&f>0&&ks[f-1]===ks[i-1]&&drop.has(i-1))drop.add(i)});
      if(drop.size){c.t=c.t.filter((_,i)=>!drop.has(i));bookRepairs.push({book:b.id,chapter:c.title,kind:'حذف فقرات مكررة',n:drop.size})}}
    for(let i=ch.length-1;i>=0;i--)if(ch[i].t.filter(x=>!x.startsWith('# ')).join('').trim().length<40){bookRepairs.push({book:b.id,chapter:ch[i].title,kind:'إسقاط فصل خالٍ'});ch.splice(i,1)}
    const tc={};ch.forEach(c=>{tc[c.title]=(tc[c.title]||0)+1;if(tc[c.title]>1)c.title+=` (${tc[c.title]})`});
    // ملفات من ~12 فصلًا
    const size=12;for(let i=0;i<ch.length;i+=size)W(`books/${b.id}-${i/size}.json`,ch.slice(i,i+size).map(c=>({t:c.t,u:c.url})));
    meta.chapters=ch.map(c=>c.title);meta.chunk=size;meta.dropped=dropped;meta.source={name:'ويكي مصدر',url:wsUrl(pages[0].title.split('/')[0].split(' - ')[0]),date:pages[0].ts.slice(0,10)};meta.chars=ch.reduce((a,c)=>a+c.t.join('').length,0);
    const head=b.id==='hamadhani'?ch.findIndex(c=>/القريضية/.test(c.title)):-1;if(head>=0)meta.start=head;
  }
  books.push(meta)}
// ---------- الأخبار ----------
const loose=s=>s.replace(/<br\s*\/?>/gi,' ').replace(/\s+/g,' ');
const akhbar=[];for(const[id,title,kind,book,suf,a,z,grade,note]of AKHBAR){let ok=false;for(const p of raw[book].filter(p=>!suf||p.title.endsWith(suf))){const full=loose(unwiki(p.text).replace(/^=+(.*?)=+\s*$/gm,'$1').replace(/\n/g,' ¶ '));
    // خريطة من النص المجرد من الحركات إلى الأصلي
    const map=[];let bare='';for(let i=0;i<full.length;i++){const c=full[i];if(/[ً-ْـٰ¶]/.test(c))continue;if(c===' '&&bare.endsWith(' '))continue;bare+=c;map.push(i)}
    const i=bare.indexOf(a);if(i<0)continue;const j=bare.indexOf(z,i);if(j<0||j-i>6000)continue;let e=map[j+z.length-1]+1;while(/[ً-ْ]/.test(full[e]||''))e++;
    const text=full.slice(map[i],e).split('¶').map(s=>s.trim()).filter(Boolean);akhbar.push({id,title,kind,book,text,grade,note,url:wsUrl(p.title),at:p.title.split('/').slice(1).join('، ')});ok=true;break}
  if(!ok)warn.push(`خبر: ${title}`)}
// ---------- المعجم ----------
{const pages=JSON.parse(fs.readFileSync(path.join(C,'books/mukhtar.json'))).filter(p=>p.title.includes('/باب'));const index=[];pages.forEach((p,fi)=>{const ent=[];for(const m of p.text.matchAll(/^==\s*([^=\n]+?)\s*==\s*\n([\s\S]*?)(?=^==|$(?![\s\S]))/gm)){const t=unwiki(m[2]).split('\n').map(s=>s.trim()).filter(Boolean);if(!t.length)continue;index.push([m[1],fi,ent.length]);ent.push(t)}W(`lexicon/${fi}.json`,ent)});W('lexicon/index.json',index);console.log('المعجم',index.length,'مادة');books.find(b=>b.id==='mukhtar').source={name:'ويكي مصدر',url:wsUrl('مختار الصحاح'),date:pages[0].ts.slice(0,10)}}
// ---------- الدروس ----------
const tracks=TRACKS.map(t=>({...t,lessons:t.lessons.map(l=>({...l,body:l.body.map(b=>b.v?{v:ref(b.v,'درس '+l.title)}:b).filter(b=>!('v'in b)||b.v)}))}));

// ---------- الكتابة ----------
const rows=[],feat=[];let vTotal=0;
for(const p of POETS){const a=DB[p.id];if(!a.length)continue;a.sort((x,y)=>(y.featured|0)-(x.featured|0)||y.v.length-x.v.length);
  const file={};for(const o of a){vTotal+=o.v.length;file[o.id]={v:o.v,src:o.src,...(o.ctx?{ctx:o.ctx}:{})};
    const title=o.nick||o.title;rows.push([o.id,p.id,title,o.v.length,o.meter?.id||0,o.meter?.share||0,o.rawi||0,o.ease,(o.muallaqa?1:0)|(o.incomplete?2:0)|(o.featured?4:0)|(o.form==='موشح'?8:0),o.purpose||0,o.meter?.n||0]);
    if(o.featured)feat.push({id:o.id,a:o.v[0][0],b:o.v[0][1]})}
  W(`poems/${p.id}.json`,file)}
const wiki=JSON.parse(fs.readFileSync(path.join(C,'raw/_wikipedia.json')));
const poets=POETS.map(p=>({...p,count:DB[p.id].length,verses:DB[p.id].reduce((a,o)=>a+o.v.length,0),links:p.links||(wiki[p.id]?.rev?[['ويكيبيديا العربية: '+wiki[p.id].title,`https://ar.wikipedia.org/w/index.php?title=${encodeURIComponent(wiki[p.id].title)}&oldid=${wiki[p.id].rev}`]]:[]),excluded:(report[p.id]?.lewd||0)}));
const credits=JSON.parse(fs.readFileSync(path.join(ROOT,'public/img/credits.json')));
const cat={eras:ERAS,poets,poems:rows,featured:feat,daily,fawaid:FAWAID,books,akhbar,tracks,credits,stats:{poems:rows.length,verses:vTotal,poets:poets.filter(p=>p.count).length,metered:rows.filter(r=>r[4]).length,excluded:Object.values(report).reduce((a,r)=>a+r.lewd,0)},built:new Date().toISOString().slice(0,10)};
const h=createHash('sha1');const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);const files=walk(OUT);for(const f of files)h.update(fs.readFileSync(f));
cat.files=files.map(f=>path.relative(OUT,f).replace(/\\/g,'/'));cat.v=h.update(JSON.stringify(cat)).digest('hex').slice(0,10);W('catalog.json',cat);
const kb=f=>Math.round(fs.statSync(f).size/1024);console.log('catalog',kb(path.join(OUT,'catalog.json')),'KB؛ المجموع',walk(OUT).reduce((a,f)=>a+kb(f),0),'KB في',files.length+1,'ملفًا');console.log(cat.stats,'أيام',daily.length,'أخبار',akhbar.length,'مختارات',feat.length);
for(const b of books)if(b.chapters)console.log(b.id,b.chapters.length,'فصلًا، محذوف',b.dropped,'|',b.chapters.slice(0,3).join(' / '));
console.log('معلقات:',rows.filter(r=>r[8]&1).map(r=>r[2]+' '+(meterById(r[4])?.name||'؟')+' '+r[5]+' '+r[6]+' '+r[3]).join(' | '));
console.log(warn.length?'⚠ لم يوجد:\n'+warn.join('\n'):'كل الإحالات وُجدت');
console.log('تصحيحات آلية:',fixStats);
fs.writeFileSync(path.join(ROOT,'docs/review/book-repairs.json'),JSON.stringify(bookRepairs,null,1));console.log('إصلاح الكتب:',bookRepairs.length);
