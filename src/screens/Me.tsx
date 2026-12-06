// ملفي، والمحفوظات، والإعدادات، وعن المنصة
import{useRef,useState,useEffect}from'react';
import{Bookmark,Brain,PenLine,BookA,GraduationCap,BookOpen,Settings as Cog,Info,Download,Upload,Trash2,CloudDownload,Bell,Flame,ScrollText,Quote,StickyNote,Users,MessagesSquare,ExternalLink,Check,HardDrive}from'lucide-react';
import{cat,poem,poet,book,khabar,lessonOf,dateKey,img,contentUrl}from'../lib/data.ts';
import{useData,useSettings,setting,get,replaceAll,wipe,del,set,persistent}from'../lib/store.ts';
import{makeBackup,parseBackup,mergeData,MASTERED,DEFAULTS,type Settings}from'../lib/schema.ts';
import{arNum,count,verses as nVerses,poems as nPoems}from'../lib/arabic.ts';
import{download}from'../lib/share.ts';
import{useRoute,setQuery,go}from'../lib/router.ts';
import{A,Crumbs,Empty,NoteBox,Sheet,toast,confirm,useTitle,Logo}from'../ui/kit.tsx';

function streak(days:Record<string,{read:number;memo:number;review:number;wrote:number}>){let n=0;const d=new Date();if(!days[dateKey(d)])d.setDate(d.getDate()-1);for(;;){const x=days[dateKey(d)];if(!x||!(x.read+x.memo+x.review+x.wrote))break;n++;d.setDate(d.getDate()-1)}return n}
function Profile(){
  useTitle('ملفي');
  const d=useData(x=>x);const name=d.settings.name;
  const cards=Object.values(d.memo).flatMap(p=>Object.values(p.cards));
  const st=[
    [ScrollText,Object.keys(d.progress).length,'قصيدة فتحتها','poems'],[Check,Object.values(d.progress).filter(p=>p.done).length,'قصيدة أتممتها','poems'],
    [Bookmark,Object.keys(d.verses).length,'بيتًا محفوظًا','saved?tab=verses'],[Brain,cards.filter(c=>c.box>=MASTERED).length,'بيتًا أتقنت حفظه','memo'],
    [PenLine,Object.keys(d.drafts).length,'قصيدة في محبرتك','ink'],[BookA,Object.keys(d.words).length,'كلمة في ذخيرتك','lexicon?tab=mine'],
    [GraduationCap,Object.keys(d.lessons).length,'درسًا أتممته','academy'],[BookOpen,Object.values(d.books).filter(b=>b.status==='done').length,'كتابًا قرأته','books?tab=list'],
  ] as const;
  const s=streak(d.days);
  return<div className="page">
    <div className="head"><div><div className="eyebrow">ملفي</div><h1 className="title">{name?`مجلس ${name}`:'ملفك الأدبي'}</h1><p className="lead">كل ما هنا محفوظ على جهازك وحده، دون حساب ولا خادم. ولنقل بياناتك إلى جهاز آخر صدّر نسخة احتياطية من الإعدادات.</p></div>
      <div className="row-flex"><A to="settings" className="btn"><Cog/>الإعدادات</A></div></div>
    {!name&&<div className="frame plain row-flex" style={{marginBottom:24}}><span className="small">بماذا نناديك؟</span><input className="input" style={{maxWidth:240}} placeholder="اسمك أو كنيتك (اختياري)" onBlur={e=>e.target.value.trim()&&setting('name',e.target.value.trim().slice(0,60))} onKeyDown={e=>{if(e.key==='Enter')(e.target as HTMLInputElement).blur()}} aria-label="الاسم"/></div>}
    <div className="frame plain row-flex" style={{gap:18,marginBottom:24}}><Flame size={30} className="gold"/><div><div style={{font:'700 26px var(--f-poem)'}}>{s?`${arNum(s)} ${s===1?'يوم':s===2?'يومان':s<=10?'أيام':'يومًا'} متتالية`:'ابدأ سلسلة أيامك'}</div><div className="small muted">أيام فيها قراءة أو حفظ أو مراجعة أو كتابة</div></div></div>
    <div className="grid3" style={{gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))'}}>{st.map(([I,n,l,to])=><A key={l} to={to} className="tile" ><div className="ic"><I/></div><b style={{font:'700 32px/1 var(--f-poem)'}}>{arNum(n)}</b><p>{l}</p></A>)}</div>
    <div className="grid2 section">
      <A to="saved" className="tile"><div className="ic"><Bookmark/></div><h3>محفوظاتي</h3><p>الأبيات والقصائد والشعراء والكتب والأخبار التي حفظتها، وتعليقاتك.</p></A>
      <A to="memo" className="tile"><div className="ic"><Brain/></div><h3>الحفظ والمراجعة</h3><p>خططك وجلسات اليوم وأهدافك الأسبوعية.</p></A>
      <A to="settings" className="tile"><div className="ic"><Cog/></div><h3>الإعدادات والنسخ الاحتياطي</h3><p>الوضع والخط والخلفية، والتذكير، وتنزيل المكتبة، والتصدير والاستيراد.</p></A>
      <A to="about" className="tile"><div className="ic"><Info/></div><h3>عن المنصة ومصادرها</h3><p>منهج التوثيق، والمصادر، والتراخيص، وحدود هذا الإصدار.</p></A>
    </div>
  </div>;
}
function Saved(){
  useTitle('محفوظاتي');
  const{q}=useRoute();const tab=q.get('tab')||'verses';
  const d=useData(x=>x);
  const favs=Object.values(d.favs).sort((a,b)=>b.at-a.at);
  const by=(k:string)=>favs.filter(f=>f.kind===k);
  const verses=Object.values(d.verses).sort((a,b)=>b.at-a.at);
  const notes=Object.entries(d.notes).sort((a,b)=>b[1].at-a[1].at);
  const T=(k:string,l:string,n:number)=><button className={tab===k?'on':''} onClick={()=>setQuery({tab:k})}>{l}<span className="n">{arNum(n)}</span></button>;
  const rm=(k:string)=><button className="ib sm" aria-label="إزالة" onClick={()=>{del('favs',k);toast('أُزيل من المحفوظات')}}><Trash2/></button>;
  return<div className="page narrow">
    <Crumbs items={[['ملفي','me'],['محفوظاتي']]}/>
    <h1 className="title">محفوظاتي</h1>
    <div className="tabs" style={{marginTop:20}}>{T('verses','الأبيات',verses.length)}{T('poems','القصائد',by('poem').length)}{T('poets','الشعراء',by('poet').length)}{T('books','الكتب',by('book').length)}{T('akhbar','الأخبار',by('khabar').length)}{T('lessons','الدروس',by('lesson').length)}{T('notes','تعليقاتي',notes.length)}</div>
    {tab==='verses'&&(verses.length?<ul className="index">{verses.map(v=>{const m=poem(v.poem);return<li key={v.poem+v.i} className="row-flex" style={{gap:0}}><A to={`poem/${v.poem}?v=${v.i+1}`} className="irow" ><div className="grow"><div className="poem-font" style={{fontSize:'calc(19px*var(--scale))',lineHeight:1.9}}>{v.a} <span className="gold">۞</span> {v.b}</div><div className="s">{m&&<><span>{m.poet.name}</span><span>{m.title}</span></>}<span>البيت {arNum(v.i+1)}</span></div></div></A><button className="ib sm" aria-label="إزالة" onClick={()=>{del('verses',`${v.poem}:${v.i}`);toast('أُزيل البيت')}}><Trash2/></button></li>})}</ul>:<Empty icon={<Quote/>} title="لا أبيات محفوظة">اضغط على أي بيت في القارئ ثم «احفظ».</Empty>)}
    {tab==='poems'&&(by('poem').length?<ul className="index">{by('poem').map(f=>{const m=poem(f.id);return m&&<li key={f.id} className="row-flex" style={{gap:0}}><A to={`poem/${f.id}`} className="irow" ><div className="grow"><div className="t">{m.title}</div><div className="s"><span>{m.poet.name}</span><span>{nVerses(m.n)}</span></div></div></A>{rm(`poem:${f.id}`)}</li>})}</ul>:<Empty icon={<ScrollText/>} title="لا قصائد محفوظة"/>)}
    {tab==='poets'&&(by('poet').length?<ul className="index">{by('poet').map(f=>{const p=poet(f.id);return p&&<li key={f.id} className="row-flex" style={{gap:0}}><A to={`poet/${f.id}`} className="irow" ><div className="grow"><div className="t">{p.name}</div><div className="s"><span>{p.title}</span><span>{nPoems(p.count)}</span></div></div></A>{rm(`poet:${f.id}`)}</li>})}</ul>:<Empty icon={<Users/>} title="لا شعراء محفوظون"/>)}
    {tab==='books'&&(by('book').length?<ul className="index">{by('book').map(f=>{const b=book(f.id);return b&&<li key={f.id} className="row-flex" style={{gap:0}}><A to={`book/${f.id}`} className="irow" ><div className="grow"><div className="t">{b.title}</div><div className="s">{b.author}</div></div></A>{rm(`book:${f.id}`)}</li>})}</ul>:<Empty icon={<BookOpen/>} title="لا كتب محفوظة"/>)}
    {tab==='akhbar'&&(by('khabar').length?<ul className="index">{by('khabar').map(f=>{const a=khabar(f.id);return a&&<li key={f.id} className="row-flex" style={{gap:0}}><A to={`khabar/${f.id}`} className="irow" ><div className="grow"><div className="t">{a.title}</div><div className="s">{a.kind}</div></div></A>{rm(`khabar:${f.id}`)}</li>})}</ul>:<Empty icon={<MessagesSquare/>} title="لا أخبار محفوظة"/>)}
    {tab==='lessons'&&(by('lesson').length?<ul className="index">{by('lesson').map(f=>{const l=lessonOf(f.id);return l&&<li key={f.id} className="row-flex" style={{gap:0}}><A to={`lesson/${f.id}`} className="irow" ><div className="grow"><div className="t">{l.lesson.title}</div><div className="s">{l.track.name}</div></div></A>{rm(`lesson:${f.id}`)}</li>})}</ul>:<Empty icon={<GraduationCap/>} title="لا دروس محفوظة"/>)}
    {tab==='notes'&&(notes.length?<ul className="index">{notes.map(([k,n])=>{const[pid,i]=k.split(':');const m=poem(pid);return m&&<li key={k}><A to={`poem/${pid}${i?`?v=${+i+1}`:''}`} className="irow"><StickyNote size={16} className="gold"/><div className="grow"><div style={{whiteSpace:'pre-wrap'}}>{n.text}</div><div className="s"><span>{m.title}</span><span>{m.poet.name}</span>{i&&<span>البيت {arNum(+i+1)}</span>}</div></div></A></li>})}</ul>:<Empty icon={<StickyNote/>} title="لا تعليقات">اكتب تعليقك على بيت من لوح البيت، أو على قصيدة من أسفلها.</Empty>)}
  </div>;
}
function Offline(){
  const[st,setSt]=useState<{done:number;total:number;bytes:number}|null>(null);const[busy,setBusy]=useState(false);const[usage,setUsage]=useState<string>('');
  const sw=typeof navigator!=='undefined'&&!!navigator.serviceWorker?.controller;
  const refresh=async()=>{try{const e=await navigator.storage?.estimate?.();if(e?.usage!==undefined)setUsage(`${(e.usage/1048576).toLocaleString('ar',{maximumFractionDigits:1})} م.ب`)}catch{/* */}};
  useEffect(()=>{void refresh()},[]);
  const all=[...cat.files.map(f=>contentUrl(f)),...Object.keys(cat.credits).filter(k=>!/^(dunes|wasitilib)$/.test(k)).map(k=>img(k))];
  const check=async()=>{const c=await caches.open('diwan-content');let n=0;for(const u of all)if(await c.match(u))n++;return n};
  useEffect(()=>{if('caches'in window)void check().then(n=>setSt({done:n,total:all.length,bytes:0}))},[]);// eslint-disable-line react-hooks/exhaustive-deps
  const run=async()=>{
    setBusy(true);const c=await caches.open('diwan-content');let done=0,bytes=0,fail=0;
    const q=[...all];
    const worker=async()=>{for(let u=q.shift();u;u=q.shift()){try{if(!await c.match(u)){const r=await fetch(u);if(!r.ok)throw 0;bytes+=Number(r.headers.get('content-length')||0);await c.put(u,r)}}catch{fail++}done++;setSt({done,total:all.length,bytes})}};
    await Promise.all([worker(),worker(),worker(),worker()]);setBusy(false);void refresh();
    toast(fail?`نُزّل أغلب المكتبة، وتعذّر ${arNum(fail)} ملفًا. أعد المحاولة لاحقًا.`:'نُزّلت المكتبة كاملة، وتعمل الآن دون اتصال.');
  };
  const full=st&&st.done>=st.total;
  return<div className="frame plain">
    <h3 className="row-flex" style={{font:'700 20px var(--f-poem)'}}><CloudDownload size={20} className="gold"/>القراءة دون اتصال</h3>
    <p className="small muted" style={{margin:'6px 0 12px'}}>الواجهة والفهرس يُحفظان تلقائيًا بعد أول زيارة، وكل قصيدة أو كتاب تفتحه يبقى متاحًا. ولقراءة المكتبة كلها دون اتصال نزّلها مرة واحدة (نحو ٢٦ م.ب).</p>
    {!sw&&<NoteBox warn>عامل الخدمة غير مفعّل في هذه الجلسة (نسخة التطوير أو متصفح لا يدعمه)، فقد لا تعمل القراءة دون اتصال هنا. جرّبها في النسخة المبنية أو المثبتة.</NoteBox>}
    {st&&<div style={{margin:'12px 0'}}><div className="row-flex small" style={{justifyContent:'space-between'}}><span>{full?'المكتبة كلها على جهازك':`على الجهاز ${arNum(st.done)} من ${arNum(st.total)} ملفًا`}</span>{usage&&<span className="muted"><HardDrive size={13} style={{verticalAlign:'-2px'}}/> المستخدم: {usage}</span>}</div><div className="bar" style={{marginTop:6}}><i style={{width:`${st.done/st.total*100}%`}}/></div></div>}
    <button className="btn primary" disabled={busy||!!full||!('caches'in window)} onClick={()=>void run()}><CloudDownload/>{busy?'جارٍ التنزيل…':full?'نُزّلت المكتبة':'نزّل المكتبة كاملة'}</button>
  </div>;
}
function Backup(){
  const ref=useRef<HTMLInputElement>(null);const[pending,setPending]=useState<{data:ReturnType<typeof get>;skipped:number;total:number;at:string}|null>(null);
  const exp=()=>{const b=makeBackup(get());download(new Blob([JSON.stringify(b,null,1)],{type:'application/json'}),`diwan-backup-${dateKey()}.json`);toast('نُزّلت النسخة الاحتياطية')};
  const read=async(f:File)=>{if(f.size>30e6){toast('الملف أكبر من أن يكون نسخة احتياطية.');return}const r=parseBackup(await f.text());if(!r.ok){toast(r.error);return}setPending(r)};
  const counts=(x:ReturnType<typeof get>)=>[
    count(Object.keys(x.verses).length,'بيت محفوظ واحد','بيتان محفوظان','أبيات محفوظة','بيتًا محفوظًا'),
    count(Object.keys(x.favs).length,'عنصر واحد في المفضلة','عنصران في المفضلة','عناصر في المفضلة','عنصرًا في المفضلة'),
    count(Object.keys(x.drafts).length,'قصيدة واحدة في المحبرة','قصيدتان في المحبرة','قصائد في المحبرة','قصيدة في المحبرة'),
    count(Object.keys(x.memo).length,'خطة حفظ واحدة','خطتا حفظ','خطط حفظ','خطة حفظ'),
    count(Object.keys(x.notes).length,'تعليق واحد','تعليقان','تعليقات','تعليقًا'),
    count(Object.keys(x.words).length,'كلمة واحدة في الذخيرة','كلمتان في الذخيرة','كلمات في الذخيرة','كلمة في الذخيرة')];
  return<div className="frame plain">
    <h3 className="row-flex" style={{font:'700 20px var(--f-poem)'}}><HardDrive size={20} className="gold"/>النسخ الاحتياطي</h3>
    <p className="small muted" style={{margin:'6px 0 14px'}}>ملف JSON فيه محفوظاتك وتعليقاتك وقصائد محبرتك وخطط الحفظ والإعدادات. لا تدخل فيه ملفات PDF المستوردة.</p>
    <div className="row-flex"><button className="btn primary" onClick={exp}><Download/>صدّر نسخة احتياطية</button><button className="btn" onClick={()=>ref.current?.click()}><Upload/>استورد نسخة</button><input ref={ref} type="file" accept="application/json,.json" hidden onChange={e=>{const f=e.target.files?.[0];if(f)void read(f);e.target.value=''}}/></div>
    {pending&&<Sheet title="استيراد النسخة الاحتياطية" onClose={()=>setPending(null)} footer={<>
      <button className="btn primary" onClick={async()=>{await replaceAll(mergeData(get(),pending.data));setPending(null);toast('دُمجت النسخة مع بياناتك')}}>ادمج مع بياناتي</button>
      <button className="btn danger" onClick={async()=>{if(await confirm({title:'استبدال كل البيانات؟',body:'ستُحذف بياناتك الحالية على هذا الجهاز وتحلّ محلها النسخة. صدّر نسخة من بياناتك الحالية أولًا إن أردت الاحتفاظ بها.',ok:'استبدل',danger:true})){await replaceAll(pending.data);setPending(null);toast('استُبدلت البيانات بالنسخة')}}}>استبدل بياناتي</button>
      <button className="btn ghost" onClick={()=>setPending(null)}>إلغاء</button></>}>
      <p className="small muted">{pending.at?`نسخة بتاريخ ${new Date(pending.at).toLocaleString('ar')}`:''}</p>
      <ul className="small" style={{lineHeight:2}}>{counts(pending.data).map(l=><li key={l}>{l}</li>)}</ul>
      {pending.skipped>0&&<NoteBox warn>استُبعد {arNum(pending.skipped)} عنصرًا تالفًا من أصل {arNum(pending.total)}.</NoteBox>}
      <p className="small" style={{marginTop:12}}><b>الدمج</b> يضيف ما في النسخة ويُبقي ما عندك، والأحدث يغلب عند التعارض. <b>الاستبدال</b> يمحو بياناتك الحالية.</p>
    </Sheet>}
  </div>;
}
function SettingsPage(){
  useTitle('الإعدادات');
  const s=useSettings();const recents=useData(d=>d.recents.length);
  const S=<K extends keyof Settings>(k:K)=>(v:Settings[K])=>setting(k,v);
  const Seg=<K extends keyof Settings>({k,opts}:{k:K;opts:[Settings[K],string][]})=><div className="seg">{opts.map(([v,l])=><button key={String(v)} className={s[k]===v?'on':''} onClick={()=>S(k)(v)}>{l}</button>)}</div>;
  const Row=({t,d,children}:{t:string;d?:string;children:React.ReactNode})=><div className="row-flex" style={{justifyContent:'space-between',padding:'14px 0',borderBottom:'1px solid var(--line)',gap:16}}><div style={{flex:'1 1 220px'}}><div style={{fontWeight:500}}>{t}</div>{d&&<div className="small muted">{d}</div>}</div><div>{children}</div></div>;
  const heroKeys=['auto',...Object.keys(cat.credits).filter(k=>!/^(dunes|wasitilib|ibnjinni|wasiti)$/.test(k))];
  const askNotif=async(on:boolean)=>{if(!on){setting('reminder',false);return}if(typeof Notification==='undefined'){toast('هذا المتصفح لا يدعم الإشعارات.');return}const p=await Notification.requestPermission();if(p==='granted'){setting('reminder',true);toast('سيصلك التذكير في الموعد ما دام التطبيق مفتوحًا أو في الخلفية.')}else toast('لم يُسمح بالإشعارات من المتصفح.')};
  return<div className="page narrow">
    <Crumbs items={[['ملفي','me'],['الإعدادات']]}/>
    <h1 className="title">الإعدادات</h1>
    <h2 style={{font:'700 22px var(--f-poem)',margin:'30px 0 4px'}}>المظهر والقراءة</h2>
    <Row t="الوضع"><Seg k="theme" opts={[['auto','تلقائي'],['light','نهاري'],['dark','ليلي']]}/></Row>
    <Row t="حجم خط القراءة" d={`${arNum(Math.round(s.scale*100))}٪`}><input type="range" min={.8} max={1.6} step={.05} value={s.scale} onChange={e=>setting('scale',+e.target.value)} style={{width:200}} aria-label="حجم الخط"/></Row>
    <Row t="خط الشعر"><Seg k="font" opts={[['amiri','أميري'],['naskh','نسخ'],['plex','حديث']]}/></Row>
    <Row t="خلفية القارئ"><Seg k="bg" opts={[['auto','حسب الوضع'],['ivory','عاجي'],['white','أبيض'],['green','أخضر'],['black','أسود']]}/></Row>
    <Row t="إظهار التشكيل" d="إخفاؤه للعرض فقط، ولا يتغير النص المحفوظ."><input type="checkbox" className="switch" checked={s.tashkeel} onChange={e=>setting('tashkeel',e.target.checked)} aria-label="إظهار التشكيل"/></Row>
    <Row t="الشروح تحت الأبيات" d="تظهر حيث يوجد شرح محرر."><input type="checkbox" className="switch" checked={s.explain} onChange={e=>setting('explain',e.target.checked)} aria-label="إظهار الشروح"/></Row>
    <div className="frame plain" style={{marginTop:18}}><div className="poem-font" style={{fontSize:`calc(22px*${s.scale})`,textAlign:'center',fontFamily:s.font==='naskh'?'var(--f-read)':s.font==='plex'?'var(--f-ui)':'var(--f-poem)'}}>{s.tashkeel?'قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ':'قفا نبك من ذكرى حبيب ومنزل'}</div></div>
    <h2 style={{font:'700 22px var(--f-poem)',margin:'34px 0 4px'}}>الواجهة الرئيسية</h2>
    <Row t="الصور التراثية" d="صور المواقع والمخطوطات من ويكيميديا كومنز."><input type="checkbox" className="switch" checked={s.photos} onChange={e=>setting('photos',e.target.checked)} aria-label="الصور"/></Row>
    {s.photos&&<div style={{padding:'14px 0',borderBottom:'1px solid var(--line)'}}><div style={{fontWeight:500,marginBottom:10}}>خلفية بيت اليوم</div><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(110px,1fr))',gap:8}}>{heroKeys.map(k=><button key={k} onClick={()=>setting('hero',k)} style={{position:'relative',aspectRatio:'16/10',border:`2px solid ${s.hero===k?'var(--gold)':'transparent'}`,borderRadius:3,overflow:'hidden',background:'var(--green)',color:'var(--ivory)'}} title={k==='auto'?'حسب عصر الشاعر':cat.credits[k]?.ar}>{k==='auto'?<span className="small">حسب العصر</span>:<img src={img(k,true)} alt={cat.credits[k]?.ar} loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover'}}/>}</button>)}</div></div>}
    <div style={{padding:'14px 0',borderBottom:'1px solid var(--line)'}}><div style={{fontWeight:500}}>عصورك المفضلة</div><div className="small muted" style={{marginBottom:10}}>تُقدَّم منها القصائد المقترحة في الرئيسية.</div><div className="chips">{cat.eras.map(e=>{const on=s.interests.includes(e.id);return<button key={e.id} className={`chip${on?' on':''}`} aria-pressed={on} onClick={()=>setting('interests',on?s.interests.filter(x=>x!==e.id):[...s.interests,e.id])}>{on&&<Check/>}{e.name}</button>})}</div></div>
    <h2 style={{font:'700 22px var(--f-poem)',margin:'34px 0 4px'}}>الحفظ والتذكير</h2>
    <Row t="أبيات جديدة في اليوم" d="العدد الافتراضي لكل خطة جديدة."><select className="select" style={{width:90}} value={s.goalDay} onChange={e=>setting('goalDay',+e.target.value)} aria-label="الهدف اليومي">{[1,2,3,4,5,7,10].map(n=><option key={n} value={n}>{arNum(n)}</option>)}</select></Row>
    <Row t="الهدف الأسبوعي"><select className="select" style={{width:90}} value={s.goalWeek} onChange={e=>setting('goalWeek',+e.target.value)} aria-label="الهدف الأسبوعي">{[5,7,10,14,20,30,50].map(n=><option key={n} value={n}>{arNum(n)}</option>)}</select></Row>
    <Row t="تذكير يومي" d="إشعار محلي من المتصفح، يعمل ما دام التطبيق مفتوحًا أو في الخلفية؛ لا خادم يرسل الإشعارات."><div className="row-flex"><Bell size={16} className="muted"/><input type="time" className="input" style={{width:120,height:34}} value={s.reminderAt} onChange={e=>setting('reminderAt',e.target.value||DEFAULTS.reminderAt)} aria-label="وقت التذكير"/><input type="checkbox" className="switch" checked={s.reminder} onChange={e=>void askNotif(e.target.checked)} aria-label="تفعيل التذكير"/></div></Row>
    <h2 style={{font:'700 22px var(--f-poem)',margin:'34px 0 4px'}}>الخصوصية</h2>
    <Row t="حفظ عمليات البحث الأخيرة"><input type="checkbox" className="switch" checked={s.keepRecents} onChange={e=>{setting('keepRecents',e.target.checked);if(!e.target.checked)set('recents',()=>[])}} aria-label="حفظ عمليات البحث"/></Row>
    {recents>0&&<Row t={`في السجل ${arNum(recents)} عمليات بحث`}><button className="btn sm" onClick={()=>{set('recents',()=>[]);toast('مُسح السجل')}}>امسح السجل</button></Row>}
    <Row t="الاسم المعروض" d="يظهر في ملفك وعلى صور قصائدك من المحبرة."><input className="input" style={{width:200}} value={s.name} onChange={e=>setting('name',e.target.value.slice(0,60))} placeholder="اختياري" aria-label="الاسم"/></Row>
    {!persistent&&<div style={{marginTop:16}}><NoteBox warn>التخزين المحلي غير متاح في هذا المتصفح (ربما وضع التصفح الخاص)، فلن تبقى بياناتك بعد إغلاقه.</NoteBox></div>}
    <div className="stack" style={{marginTop:30}}><Offline/><Backup/>
      <div className="frame plain" style={{borderColor:'color-mix(in srgb,var(--bad) 45%,transparent)'}}>
        <h3 className="row-flex" style={{font:'700 20px var(--f-poem)',color:'var(--bad)'}}><Trash2 size={20}/>حذف بياناتي</h3>
        <p className="small muted" style={{margin:'6px 0 14px'}}>يحذف من هذا الجهاز كل المحفوظات والتعليقات وقصائد المحبرة وخطط الحفظ والإعدادات وملفات PDF. لا يمكن التراجع.</p>
        <button className="btn danger" onClick={async()=>{if(!await confirm({title:'حذف كل بياناتك؟',body:<>سيُحذف نهائيًا من هذا الجهاز: المحفوظات، والتعليقات، وقصائد محبرتك ونسخها، وخطط الحفظ، وذخيرتك اللغوية، والإعدادات، وملفات PDF.<br/><br/><b>لا يمكن التراجع</b> إلا إن كان لديك نسخة احتياطية.</>,ok:'احذف كل شيء',danger:true}))return;if(!await confirm({title:'تأكيد أخير',body:'هل أنت متأكد؟ هذه آخر خطوة.',ok:'نعم، احذف',danger:true}))return;await wipe();toast('حُذفت بياناتك');go('')}}><Trash2/>احذف كل بياناتي</button>
      </div>
    </div>
  </div>;
}
function About(){
  useTitle('عن المنصة');
  const cr=Object.entries(cat.credits).filter(([k])=>!/^(dunes|wasitilib)$/.test(k));
  return<div className="page narrow">
    <Crumbs items={[['ملفي','me'],['عن المنصة']]}/>
    <div className="row-flex" style={{gap:16}}><div style={{background:'var(--green)',padding:10,borderRadius:4}}><Logo size={48}/></div><div><h1 className="title">دِيوَان</h1><p className="gold" style={{font:'700 19px var(--f-poem)'}}>في رحاب البيان العربي</p></div></div>
    <p className="lead">منصة لقراءة الأدب العربي القديم وتعلّمه وحفظه: الشعر والشعراء والعصور وكتب التراث، بنصوص منقولة من مصادر مفتوحة، يُذكر مصدر كل نص منها. تعمل على الجهاز دون حساب ولا اشتراك.</p>
    <div className="stats frame plain" style={{marginTop:24}}>
      <div className="stat"><b>{arNum(cat.stats.poems)}</b><span>قصيدة</span></div><div className="stat"><b>{arNum(cat.stats.verses)}</b><span>بيتًا</span></div>
      <div className="stat"><b>{arNum(cat.poets.length)}</b><span>ترجمة شاعر</span></div><div className="stat"><b>{arNum(cat.books.length)}</b><span>كتابًا</span></div>
    </div>
    <h2 style={{font:'700 24px var(--f-poem)',margin:'36px 0 10px'}}>منهج التوثيق</h2>
    <ul className="prose" style={{paddingInlineStart:22,margin:0}}>
      <li>لا نصنع نصًا، ولا ننسب بيتًا إلى غير من نسبه إليه مصدره، ولا نخترع تاريخًا أو خبرًا. وما لم نجد له مصدرًا تركناه.</li>
      <li>نصوص القصائد من ويكي مصدر العربية، بلفظها وضبطها كما وردت، مع رقم المراجعة وتاريخها في صفحة كل قصيدة. ولم تُقابَل بطبعات محققة، فهي <b>نصوص منقولة لا محققة</b>.</li>
      <li>صُحّحت آليًا أخطاء النقل الرقمي وحدها، كالحروف الفارسية الداخلة في الرسم، والشدة الموضوعة على الألف، والحركات المكررة، والمسافات قبل علامات الترقيم؛ ولم يُمسّ لفظ بيت. وأُصلح ترتيب الأشطر في قصائد انزاحت فيها، وما تعذّر إصلاحه بثقة تُرك كما هو. والشطر الساقط في المصدر يُعلَّم ولا يُكمَّل.</li>
      <li>البحر والروي <b>محسوبان آليًا</b> بمحرّك تقطيع يجزم بالبحر إذا اطّرد على ٦٠٪ من الأشطر المضبوطة على الأقل، وتُذكر النسبة دائمًا. وما لم يكفِ ضبطه بقي بلا بحر.</li>
      <li>الشروح الموجزة لأبيات اليوم من تحرير المنصة، ومنصوص على ذلك عندها. وما لا شرح له يقال فيه ذلك صراحة.</li>
      <li>الأخبار منقولة بنصها من كتبها، وتحت كل خبر درجته: ثابت أو رواية أو مختلف فيه.</li>
      <li>لا يُعدّ ما في المكتبة لشاعر ديوانًا كاملًا له، واستُبعد من شعر بعض الشعراء ما لا يناسب منصة عامة.</li>
      <li>لا نعرض صورًا متخيلة لوجوه الشعراء. والصور كلها لمواقع ومخطوطات حقيقية، مع ترخيصها.</li>
    </ul>
    <h2 style={{font:'700 24px var(--f-poem)',margin:'36px 0 10px'}}>حدود هذا الإصدار</h2>
    <ul className="prose" style={{paddingInlineStart:22,margin:0,color:'var(--ink2)'}}>
      <li>نصوص الأدب الشنقيطي قليلة لقلة المصادر المفتوحة الموثوقة.</li>
      <li>الشروح المحررة محدودة بأبيات اليوم ({arNum(cat.daily.length)} بيتًا).</li>
      <li>الغرض الشعري مثبت للمختارات فقط.</li>
      <li>كتب كثيرة معروضة ببطاقات تعريف لعدم توفر نصها المفتوح.</li>
    </ul>
    <h2 style={{font:'700 24px var(--f-poem)',margin:'36px 0 10px'}}>المصادر</h2>
    <ul className="small" style={{lineHeight:2.1,paddingInlineStart:20}}>
      <li><a className="gold" href="https://ar.wikisource.org" target="_blank" rel="noreferrer">ويكي مصدر العربية</a>: نصوص القصائد والكتب و«مختار الصحاح» (نصوص في الملك العام).</li>
      <li><a className="gold" href="https://ar.wikipedia.org" target="_blank" rel="noreferrer">ويكيبيديا العربية</a>: مراجعة التواريخ والتراجم، مع رابط المراجعة في صفحة كل شاعر.</li>
      <li>صفحة واحدة من موقع الديوان (aldiwan.net) لقصيدة شنقيطية، والمصدر مذكور في صفحتها.</li>
    </ul>
    <h2 style={{font:'700 24px var(--f-poem)',margin:'30px 0 10px'}}>الصور</h2>
    <ul className="small" style={{lineHeight:2,paddingInlineStart:20}}>{cr.map(([k,c])=><li key={k}>{c.ar}: <a className="gold" href={c.url} target="_blank" rel="noreferrer">{c.artist} <ExternalLink size={11} style={{verticalAlign:'middle'}}/></a> · {c.license}</li>)}</ul>
    <h2 style={{font:'700 24px var(--f-poem)',margin:'30px 0 10px'}}>البرمجيات والخطوط</h2>
    <p className="small" style={{lineHeight:2}}>React (MIT)، وVite (MIT)، وLucide (ISC)، وidb (ISC)، وPDF.js (Apache 2.0)، وWorkbox (MIT). الخطوط: أميري، ونوتو نسخ العربي، وآي بي إم بلكس سانس العربي، وكلها برخصة SIL Open Font License.</p>
    <p className="tiny muted" style={{marginTop:30}}>إصدار المحتوى {cat.v} · بُني في {cat.built}</p>
  </div>;
}
export default function Me({parts}:{parts:string[]}){
  const k=parts[0];
  if(k==='saved')return<Saved/>;
  if(k==='settings')return<SettingsPage/>;
  if(k==='about')return<About/>;
  return<Profile/>;
}

