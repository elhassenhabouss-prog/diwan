// قارئ القصيدة: شطران متوازنان، ولوح للبيت، وحفظ تلقائي للموضع
import{useEffect,useMemo,useRef,useState,useCallback,memo as memoize}from'react';
import{ArrowRight,Type,Search,Maximize2,Minimize2,Copy,Share2,Bookmark,BookmarkCheck,StickyNote,Brain,Printer,ExternalLink,ChevronUp,ChevronDown,X,Lightbulb,BookA,Music4,Quote,FileText,Info,Download}from'lucide-react';
import{LOST,poem as poemOf,poemText,era as eraOf,diedShort,noteFor,metas,EASE,FLAG,type Meta,type PoemText}from'../lib/data.ts';
import{useData,useSettings,setting,put,del,toggleVerse,toggleFav,track,get,realignSaved}from'../lib/store.ts';
import{arNum,stripMarks,verses as nVerses,normalize}from'../lib/arabic.ts';
import{meterById,scanHemistich,symbols,type Foot}from'../lib/arud.ts';
import{highlight}from'../lib/find.ts';
import{copy,shareImage,shareText,saveText,versesText,fileName,pageUrl}from'../lib/share.ts';
import{useRoute,go,back,setQuery}from'../lib/router.ts';
import{A,Sheet,Loading,ErrorBox,toast,NoteBox,useTitle,useAsync}from'../ui/kit.tsx';

type VS=[string,string];
const show=(t:string,tash:boolean)=>tash?t:stripMarks(t);
function Hemi({t,q}:{t:string;q:string}){
  if(!q)return<>{t}</>;
  return<>{highlight(t,q).map((x,i)=>x.hit?<mark key={i}>{x.t}</mark>:x.t)}</>;
}
const Verse=memoize(function Verse({v,i,tash,q,sel,saved,noted,gloss,onOpen}:{v:VS;i:number;tash:boolean;q:string;sel:boolean;saved:boolean;noted:boolean;gloss?:string;onOpen:(i:number)=>void}){
  const solo=!v[1];
  return<div className={`v${solo?' solo':''}${sel?' sel':''}`} data-i={i} id={`v${i+1}`} role="button" tabIndex={0} aria-label={`البيت ${i+1}`} onClick={()=>onOpen(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onOpen(i)}}}>
    <span className="n">{arNum(i+1)}</span>
    {v[0]===LOST?<span className="a lost" title="لم يرد هذا الشطر في المصدر، فتركناه ولم نكمله">{LOST}</span>:<span className="a"><Hemi t={show(v[0],tash)} q={q}/></span>}
    {!solo&&<span className="b"><Hemi t={show(v[1],tash)} q={q}/></span>}
    <span className="mk">{saved&&<Bookmark aria-label="محفوظ"/>}{noted&&<StickyNote aria-label="عليه تعليق"/>}</span>
    {gloss&&<span className="gloss" onClick={e=>e.stopPropagation()}>{gloss}</span>}
  </div>;
});
function TextSettings({onClose}:{onClose:()=>void}){
  const s=useSettings();
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{const f=(e:MouseEvent)=>{if(!ref.current?.contains(e.target as Node)&&!(e.target as Element).closest('[data-pop]'))onClose()};setTimeout(()=>addEventListener('click',f));return()=>removeEventListener('click',f)},[onClose]);
  return<div className="pop" ref={ref} role="dialog" aria-label="إعدادات القراءة">
    <h4>حجم الخط</h4>
    <div className="row-flex"><button className="ib sm" onClick={()=>setting('scale',Math.max(.8,+(s.scale-.1).toFixed(2)))} aria-label="تصغير">ا-</button><input type="range" min={.8} max={1.6} step={.05} value={s.scale} onChange={e=>setting('scale',+e.target.value)} aria-label="حجم الخط"/><button className="ib sm" onClick={()=>setting('scale',Math.min(1.6,+(s.scale+.1).toFixed(2)))} aria-label="تكبير">ا+</button></div>
    <h4>الخط</h4>
    <div className="seg">{([['amiri','أميري'],['naskh','نسخ'],['plex','حديث']] as const).map(([k,l])=><button key={k} className={s.font===k?'on':''} onClick={()=>setting('font',k)}>{l}</button>)}</div>
    <h4>الخلفية</h4>
    <div className="seg">{([['auto','حسب الوضع'],['ivory','عاجي'],['white','أبيض'],['green','أخضر'],['black','أسود']] as const).map(([k,l])=><button key={k} className={s.bg===k?'on':''} onClick={()=>setting('bg',k)}>{l}</button>)}</div>
    <h4>العرض</h4>
    <label className="check" style={{marginBottom:10}}><input type="checkbox" className="switch" checked={s.tashkeel} onChange={e=>setting('tashkeel',e.target.checked)}/>إظهار التشكيل</label>
    <label className="check"><input type="checkbox" className="switch" checked={s.explain} onChange={e=>setting('explain',e.target.checked)}/>إظهار الشروح تحت الأبيات</label>
  </div>;
}
function Scan({h,meter}:{h:string;meter:string}){
  const m=meterById(meter)!;const r=useMemo(()=>scanHemistich(h,m),[h,m]);
  if(!r)return<p className="small muted">لم يطّرد هذا الشطر على صور {m.name} في المحرّك؛ قد يكون فيه ضبط ناقص أو رواية مختلفة.</p>;
  return<div className="feet">{r.feet.map((f:Foot,i)=><div className="foot" key={i}><span className="ft">{f.text||'—'}</span><span className="fp">{symbols(f.pat)}</span><span className="fn">{f.name}</span></div>)}</div>;
}
const wordKey=(w:string)=>normalize(w).replace(/^(وال|فال|بال|كال|لل|ال|و|ف)(?=...)/,'');
function VersePanel({m,t,i,onClose,onNav}:{m:Meta;t:PoemText;i:number;onClose:()=>void;onNav:(i:number)=>void}){
  const v=t.v[i],key=`${m.id}:${i}`,note=noteFor(m.id,i);
  const saved=useData(d=>!!d.verses[key]),un=useData(d=>d.notes[key]),plan=useData(d=>d.memo[m.id]);
  const[draft,setDraft]=useState(un?.text??'');
  useEffect(()=>setDraft(get().notes[key]?.text??''),[key]);
  const saveNote=(text:string)=>{setDraft(text);if(text.trim())put('notes',key,{text,at:Date.now()});else del('notes',key)};
  const words=useMemo(()=>[...new Set((v[0]+' '+v[1]).split(/\s+/).map(w=>w.replace(/[^ء-ْٰ]/g,'')).filter(w=>stripMarks(w).length>2))].slice(0,24),[v]);
  const txt=versesText([v]),by=`${m.poet.name}، «${m.title}»`;
  return<Sheet title={`البيت ${arNum(i+1)} من ${arNum(t.v.length)}`} onClose={onClose} label="لوح البيت" footer={<>
    <button className={`btn sm${saved?' on':''}`} onClick={()=>toast(toggleVerse({poem:m.id,i,a:v[0],b:v[1]})?'حُفظ البيت':'أُزيل من المحفوظات')}>{saved?<BookmarkCheck/>:<Bookmark/>}{saved?'محفوظ':'احفظ'}</button>
    <button className="btn sm" onClick={async()=>toast(await copy(`${txt}\n— ${by}`)?'نُسخ البيت':'تعذّر النسخ')}><Copy/>انسخ</button>
    <button className="btn sm" onClick={async()=>{const r=await shareImage([v],m.poet.name,m.title);if(r==='saved')toast('نُزّلت صورة البيت')}}><Share2/>صورة</button>
    {!plan&&<button className="btn sm" onClick={()=>{put('memo',m.id,{perDay:get().settings.goalDay,at:Date.now(),cards:{}});toast('أُضيفت القصيدة إلى خطة الحفظ',['افتح',()=>go(`memo/${m.id}`)])}}><Brain/>احفظها</button>}
    <span className="spacer"/>
    <button className="ib sm" disabled={i===0} onClick={()=>onNav(i-1)} aria-label="البيت السابق"><ChevronUp/></button>
    <button className="ib sm" disabled={i===t.v.length-1} onClick={()=>onNav(i+1)} aria-label="البيت التالي"><ChevronDown/></button>
  </>}>
    <div className="verse-big"><span>{v[0]}</span>{v[1]&&<span>{v[1]}</span>}</div>
    <div className="blk"><h4><Lightbulb/>المعنى</h4>{note?<p className="prose">{note.m}</p>:<p className="small muted">لا يوجد شرح موثوق لهذا البيت في المنصة بعد. لم نضع شرحًا آليًا حتى لا يُنسب إلى البيت ما ليس فيه.</p>}</div>
    {note?.vo?.length?<div className="blk"><h4><BookA/>المفردات</h4><dl className="prose" style={{margin:0}}>{note.vo.map(([w,x])=><div key={w}><dt style={{display:'inline',fontFamily:'var(--f-poem)',fontWeight:700}}>{w}: </dt><dd style={{display:'inline',margin:0}}>{x}</dd></div>)}</dl></div>:null}
    {note?.b&&<div className="blk"><h4><Quote/>الصورة والبلاغة</h4><p className="prose">{note.b}</p></div>}
    {(note?.c||t.ctx)&&<div className="blk"><h4><Info/>السياق</h4><p className="prose">{note?.c||t.ctx}</p></div>}
    {note&&<p className="tiny muted" style={{marginTop:8}}>شرح موجز من تحرير المنصة.</p>}
    <div className="blk"><h4><BookA/>ابحث عن كلمة في مختار الصحاح</h4><div className="vocab">{words.map(w=><button key={w} onClick={()=>go(`lexicon?q=${encodeURIComponent(wordKey(w))}`)}>{stripMarks(w)}</button>)}</div></div>
    <div className="blk"><h4><Music4/>التقطيع العروضي</h4>
      {m.meter?<><p className="small muted" style={{marginBottom:10}}>بحر القصيدة {meterById(m.meter)!.name} (محسوب آليًا). التقطيع الآتي آلي أيضًا: (/) متحرك و(٥) ساكن.</p>
        <div className="stack">{v[0]!==LOST&&<Scan h={v[0]} meter={m.meter}/>}{v[1]&&<Scan h={v[1]} meter={m.meter}/>}</div></>
        :<p className="small muted">لم يُحدَّد بحر هذه القصيدة: النص غير مضبوط بالشكل ضبطًا كافيًا للجزم، فلا نعرض تقطيعًا.</p>}
    </div>
    <div className="blk"><h4><StickyNote/>تعليقك على البيت</h4><textarea className="textarea" rows={3} value={draft} onChange={e=>saveNote(e.target.value)} placeholder="يُحفظ تلقائيًا على جهازك…"/></div>
    <div className="blk"><h4><FileText/>المصدر</h4><p className="small">{t.src.name}: «{t.src.title}»{t.src.rev?` · المراجعة ${t.src.rev}`:''}{t.src.date?` · ${t.src.date}`:''}</p></div>
  </Sheet>;
}
function Body({m,t}:{m:Meta;t:PoemText}){
  const{q:qs}=useRoute();
  const s=useSettings();
  const savedSet=useData(d=>d.verses),notes=useData(d=>d.notes),fav=useData(d=>!!d.favs[`poem:${m.id}`]),plan=useData(d=>d.memo[m.id]);
  const[sel,setSel]=useState<number|null>(null);
  const[pop,setPop]=useState(false);
  const[find,setFind]=useState('');const[finding,setFinding]=useState(false);const[hit,setHit]=useState(0);
  const[focus,setFocus]=useState(false);
  const[scrolled,setScrolled]=useState(false);const[pct,setPct]=useState(0);
  const[noteOpen,setNoteOpen]=useState(false);
  const pnote=useData(d=>d.notes[m.id]?.text??'');
  const e=eraOf(m.poet.era)!,meter=meterById(m.meter);
  const tash=s.tashkeel,bg=s.bg==='auto'?undefined:s.bg;
  // الأبيات المحفوظة قبل إصلاح ترتيب الأشطر تُربط بمواضعها الجديدة
  useEffect(()=>realignSaved(m.id,t.v),[m.id,t]);
  // الانتقال إلى بيت: من الرابط أو من آخر موضع محفوظ
  useEffect(()=>{
    const want=+(qs.get('v')||0);const prog=get().progress[m.id];
    const target=want>0?want-1:prog&&!prog.done&&prog.i>2?prog.i:-1;
    if(target>0){requestAnimationFrame(()=>{const el=document.getElementById(`v${target+1}`);if(!el)return;scrollTo({top:el.getBoundingClientRect().top+scrollY-innerHeight/3});el.classList.add('flash');if(!want)toast(`تابعت من البيت ${arNum(target+1)}`,['من البداية',()=>scrollTo({top:0})])})}
    track('read');
  },[m.id]);// eslint-disable-line react-hooks/exhaustive-deps
  // حفظ الموضع ونسبة التقدم
  useEffect(()=>{
    let raf=0,timer:ReturnType<typeof setTimeout>|undefined;
    const onScroll=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
      setScrolled(scrollY>220);
      const vs=document.querySelectorAll<HTMLElement>('.v');let cur=0;const line=innerHeight*.35;
      for(const el of vs){if(el.getBoundingClientRect().top<line)cur=+el.dataset.i!;else break}
      const done=innerHeight+scrollY>=document.documentElement.scrollHeight-40;
      setPct(t.v.length>1?Math.round((done?t.v.length-1:cur)/(t.v.length-1)*100):100);
      clearTimeout(timer);timer=setTimeout(()=>{const p=get().progress[m.id];if(cur===0&&!p&&!done)return;put('progress',m.id,{i:done?t.v.length-1:cur,n:t.v.length,at:Date.now(),done:done||!!p?.done})},400);
    })};
    addEventListener('scroll',onScroll,{passive:true});return()=>{removeEventListener('scroll',onScroll);clearTimeout(timer)};
  },[m.id,t.v.length]);
  useEffect(()=>{document.documentElement.classList.toggle('focus',focus);return()=>document.documentElement.classList.remove('focus')},[focus]);
  useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape'&&focus&&sel===null)setFocus(false);if((e.ctrlKey||e.metaKey)&&e.key==='f'){e.preventDefault();setFinding(true)}};addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[focus,sel]);
  const hits=useMemo(()=>{const n=normalize(find);if(n.length<2)return[];return t.v.map((v,i)=>[i,normalize(v[0]+' '+v[1])] as const).filter(([,x])=>n.split(' ').every(w=>x.includes(w))).map(([i])=>i)},[find,t.v]);
  const goVerse=useCallback((i:number)=>{const el=document.getElementById(`v${i+1}`);if(!el)return;scrollTo({top:el.getBoundingClientRect().top+scrollY-innerHeight/3,behavior:'smooth'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')},[]);
  useEffect(()=>{if(hits.length){setHit(0);goVerse(hits[0])}},[hits,goVerse]);
  const onOpen=useCallback((i:number)=>setSel(i),[]);
  const navTo=(i:number)=>{setSel(i);goVerse(i)};
  const all=versesText(t.v);
  const copyAll=async()=>toast(await copy(`${m.title}\n${m.poet.name}\n\n${all}\n\nالمصدر: ${t.src.name}، ${t.src.title}`)?'نُسخت القصيدة':'تعذّر النسخ');
  const shareIt=async()=>{const r=await shareText(`«${m.title}» — ${m.poet.name}\n${versesText(t.v.slice(0,2))}`,pageUrl(`poem/${m.id}`));if(r==='copied')toast('نُسخ نص المشاركة والرابط')};
  const idx=metas.findIndex(x=>x.id===m.id),prev=metas[idx-1]?.poet.id===m.poet.id?metas[idx-1]:null,next=metas[idx+1]?.poet.id===m.poet.id?metas[idx+1]:null;
  return<div className="reader" data-bg={bg}>
    <div className={`rbar no-print${scrolled?' scrolled':''}`}>
      <div className="rbar-in">
        <button className="ib" onClick={()=>focus?setFocus(false):back(`poet/${m.poet.id}`)} aria-label="رجوع"><ArrowRight/></button>
        <div className="ttl">{m.title} · <span className="muted" style={{fontWeight:400}}>{m.poet.name}</span></div>
        <span className="spacer"/>
        <div className="rel"><button className={`ib${pop?' on':''}`} data-pop onClick={()=>setPop(p=>!p)} aria-label="إعدادات القراءة" aria-expanded={pop} title="الخط والخلفية"><Type/></button>{pop&&<TextSettings onClose={()=>setPop(false)}/>}</div>
        <button className={`ib${finding?' on':''}`} onClick={()=>{setFinding(f=>!f);setFind('')}} aria-label="البحث في القصيدة" title="البحث والانتقال إلى بيت"><Search/></button>
        <button className={`ib${s.explain?' on':''}`} onClick={()=>setting('explain',!s.explain)} aria-label="إظهار الشروح" aria-pressed={s.explain} title="إظهار الشروح أو إخفاؤها"><Lightbulb/></button>
        <button className={`ib${fav?' on':''}`} onClick={()=>toast(toggleFav('poem',m.id)?'حُفظت القصيدة':'أُزيلت من المحفوظات')} aria-label="حفظ القصيدة" aria-pressed={fav} title="حفظ القصيدة">{fav?<BookmarkCheck/>:<Bookmark/>}</button>
        <button className="ib" onClick={()=>void copyAll()} aria-label="نسخ القصيدة" title="نسخ القصيدة"><Copy/></button>
        <button className="ib" onClick={()=>void shareIt()} aria-label="مشاركة" title="مشاركة"><Share2/></button>
        <button className={`ib${focus?' on':''}`} onClick={()=>setFocus(f=>!f)} aria-label={focus?'الخروج من وضع التركيز':'وضع التركيز'} title="وضع التركيز">{focus?<Minimize2/>:<Maximize2/>}</button>
        <i className="prog" style={{width:`${pct}%`}}/>
      </div>
      {finding&&<div className="findbar">
        <input className="input" autoFocus placeholder="ابحث في القصيدة، أو اكتب رقم بيت…" value={find} onChange={e=>{const v=e.target.value;if(/^[0-9٠-٩]+$/.test(v.trim())){const n=+v.trim().replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));if(n>=1&&n<=t.v.length)goVerse(n-1);setFind(v)}else setFind(v)}} onKeyDown={e=>{if(e.key==='Enter'&&hits.length){const n=(hit+(e.shiftKey?-1:1)+hits.length)%hits.length;setHit(n);goVerse(hits[n])}if(e.key==='Escape'){setFinding(false);setFind('')}}} aria-label="ابحث في القصيدة"/>
        <span className="small muted">{normalize(find).length>1&&!/^[0-9٠-٩]+$/.test(find.trim())?(hits.length?`${arNum(hit+1)} من ${arNum(hits.length)}`:'لا نتائج'):`${arNum(t.v.length)} بيتًا`}</span>
        <button className="ib sm" disabled={!hits.length} onClick={()=>{const n=(hit-1+hits.length)%hits.length;setHit(n);goVerse(hits[n])}} aria-label="السابق"><ChevronUp/></button>
        <button className="ib sm" disabled={!hits.length} onClick={()=>{const n=(hit+1)%hits.length;setHit(n);goVerse(hits[n])}} aria-label="التالي"><ChevronDown/></button>
        <span className="spacer"/><button className="ib sm" onClick={()=>{setFinding(false);setFind('')}} aria-label="إغلاق البحث"><X/></button>
      </div>}
    </div>
    <header className="poem-head">
      {!focus&&<div className="crumbs" style={{justifyContent:'center'}}><A to={`era/${e.id}`}>{e.name}</A><span>·</span><A to={`poet/${m.poet.id}`}>{m.poet.name}</A></div>}
      <h1>{m.title}</h1>
      <div className="by"><A to={`poet/${m.poet.id}`}>{m.poet.name}</A> {m.poet.died&&<span>· {diedShort(m.poet)}</span>}</div>
      <div className="poem-meta">
        {meter?<span className="tag gold" title={`اطّرد في ${arNum(Math.round(m.share*100))}٪ من ${arNum(m.tested)} شطرًا مختبرًا`}>بحر {meter.name} <small style={{opacity:.75}}>(آلي، {arNum(Math.round(m.share*100))}٪)</small></span>:<span className="tag" title="لم يكفِ الضبط للجزم بالبحر">البحر غير محدد</span>}
        {m.rawi&&<span className="tag">الروي: {m.rawi}</span>}
        {m.purpose&&<span className="tag">{m.purpose}</span>}
        <span className="tag">{nVerses(t.v.length)}</span>
        <span className="tag">لغتها {EASE[m.ease]}</span>
        {m.flags&FLAG.muallaqa?<span className="tag gold">من المعلقات</span>:null}
        {m.flags&FLAG.partial?<span className="tag warn">مقتطف لا القصيدة كاملة</span>:null}
      </div>
    </header>
    <div className="poem-wrap">
      <div className="poem" data-font={s.font}>
        {t.v.map((v,i)=><Verse key={i} v={v} i={i} tash={tash} q={find&&hits.includes(i)?find:''} sel={sel===i} saved={!!savedSet[`${m.id}:${i}`]} noted={!!notes[`${m.id}:${i}`]} gloss={s.explain?noteFor(m.id,i)?.m:undefined} onOpen={onOpen}/>)}
      </div>
    </div>
    <div className="poem-foot">
      <div className="orn"><i/></div>
      {s.explain&&!t.v.some((_,i)=>noteFor(m.id,i))&&<div style={{marginBottom:18}}><NoteBox>لا توجد شروح محررة لأبيات هذه القصيدة بعد.</NoteBox></div>}
      <div className="row-flex no-print" style={{justifyContent:'center'}}>
        {plan?<A to={`memo/${m.id}`} className="btn"><Brain/>متابعة الحفظ</A>:<button className="btn" onClick={()=>{put('memo',m.id,{perDay:s.goalDay,at:Date.now(),cards:{}});go(`memo/${m.id}`)}}><Brain/>احفظ هذه القصيدة</button>}
        <button className={`btn${pnote?' on':''}`} onClick={()=>setNoteOpen(o=>!o)}><StickyNote/>ملاحظاتي{pnote?' ✓':''}</button>
        <button className="btn" onClick={async()=>{const r=await shareImage(t.v.slice(0,6),m.poet.name,m.title);if(r==='saved')toast('نُزّلت الصورة')}}><Share2/>صورة {t.v.length>6?'المطلع':'القصيدة'}</button>
        <button className="btn" onClick={()=>saveText(`${m.title}\n${m.poet.name}\n\n${all}\n\nالمصدر: ${t.src.name}، ${t.src.title}\n${t.src.url}`,`${fileName(m.title)}.txt`)}><Download/>ملف نصي</button>
        <button className="btn" onClick={()=>print()}><Printer/>طباعة</button>
      </div>
      {noteOpen&&<div style={{marginTop:16}}><textarea className="textarea" rows={4} autoFocus value={pnote} onChange={e=>{const v=e.target.value;if(v.trim())put('notes',m.id,{text:v,at:Date.now()});else del('notes',m.id)}} placeholder="ملاحظاتك على القصيدة، تُحفظ تلقائيًا على جهازك…"/></div>}
      <div className="frame plain" style={{marginTop:28}}>
        <div className="eyebrow">المصدر والتوثيق</div>
        <dl className="kv small">
          <dt>المصدر</dt><dd><a href={t.src.url} target="_blank" rel="noreferrer" className="gold row-flex" style={{display:'inline-flex',gap:5}}>{t.src.name}: {t.src.title}<ExternalLink size={12}/></a></dd>
          {t.src.rev?<><dt>المراجعة</dt><dd>رقم {t.src.rev}{t.src.date?`، بتاريخ ${t.src.date}`:''}</dd></>:null}
          <dt>الرواية</dt><dd>كما وردت في المصدر، دون تغيير في اللفظ.</dd>
          <dt>حالة التحقق</dt><dd>نص منقول من مصدر مفتوح، ولم يُقابَل بطبعة محققة.</dd>
          {t.ctx&&<><dt>ملاحظة</dt><dd>{t.ctx}</dd></>}
          <dt>البحر والروي</dt><dd>محسوبان آليًا من ضبط النص{meter?`؛ اطّرد ${meter.name} في ${arNum(Math.round(m.share*100))}٪ من ${arNum(m.tested)} شطرًا`:''}.</dd>
        </dl>
      </div>
      {(prev||next)&&<div className="row-flex no-print" style={{justifyContent:'space-between',marginTop:24}}>
        {next?<A to={`poem/${next.id}`} className="btn">→ {next.title.slice(0,28)}</A>:<span/>}
        {prev&&<A to={`poem/${prev.id}`} className="btn">{prev.title.slice(0,28)} ←</A>}
      </div>}
    </div>
    {sel!==null&&<VersePanel m={m} t={t} i={sel} onClose={()=>setSel(null)} onNav={navTo}/>}
  </div>;
}
export default function Reader({parts}:{parts:string[]}){
  const id=parts[1]||'',m=poemOf(id);
  useTitle(m?`${m.title} — ${m.poet.name}`:'');
  const st=useAsync(()=>poemText(id),[id]);
  useEffect(()=>{if(!m)return;const q=new URLSearchParams(location.hash.split('?')[1]||'');if(q.get('v'))setTimeout(()=>setQuery({v:null}),1500)},[id]);// eslint-disable-line react-hooks/exhaustive-deps
  if(!m)return<div className="page"><ErrorBox error={new Error('هذه القصيدة غير موجودة في الفهرس.')}/></div>;
  if(st.error)return<div className="page"><ErrorBox error={st.error} retry={st.retry}/></div>;
  if(!st.data)return<Loading label="جارٍ تحميل القصيدة…"/>;
  return<Body m={m} t={st.data}/>;
}
