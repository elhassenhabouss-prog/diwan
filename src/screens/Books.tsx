import{useEffect,useRef,useState}from'react';
import{BookOpen,ExternalLink,FileUp,Trash2,ChevronRight,ChevronLeft,List,FileText,ZoomIn,ZoomOut,ArrowRight,BookMarked,Check}from'lucide-react';
import{cat,book as bookOf,bookChunk,type Book,type Chapter}from'../lib/data.ts';
import{arNum,normalize}from'../lib/arabic.ts';
import{useData,put,patch,del,pdfPut,pdfGet,pdfDel,persistent,track,get,setting,useSettings}from'../lib/store.ts';
import type{BookState}from'../lib/schema.ts';
import{useRoute,go,back,setQuery}from'../lib/router.ts';
import{A,Crumbs,Cover,Empty,Loading,ErrorBox,NoteBox,FavBtn,Sheet,toast,confirm,useTitle,useAsync}from'../ui/kit.tsx';

const STATUS:Record<BookState['status'],string>={want:'أريد قراءته',reading:'أقرؤه الآن',done:'قرأته'};
const chName=(b:Book,i:number)=>(b.chapters?.[i]||'').replace(/\d+/g,d=>arNum(d));
function setStatus(id:string,status:BookState['status']|null){if(!status){del('books',id);return}const c=get().books[id];put('books',id,{status,ch:c?.ch??0,y:c?.y??0,at:Date.now()})}

function Shelf(){
  useTitle('المكتبة');
  const{q}=useRoute();const tab=q.get('tab')||'books';
  const states=useData(d=>d.books),pdfs=useData(d=>d.pdfs);
  const mine=Object.entries(states).sort((a,b)=>b[1].at-a[1].at);
  const readable=cat.books.filter(b=>b.chapters),cards=cat.books.filter(b=>!b.chapters);
  const fileRef=useRef<HTMLInputElement>(null);
  const importPdf=async(f:File)=>{
    if(f.type!=='application/pdf'&&!/\.pdf$/i.test(f.name)){toast('اختر ملفًا بصيغة PDF.');return}
    if(!persistent){toast('التخزين المحلي غير متاح في هذا المتصفح.');return}
    const id=`pdf-${Date.now().toString(36)}`;
    try{await pdfPut(id,f);put('pdfs',id,{id,name:f.name.replace(/\.pdf$/i,''),size:f.size,page:1,pages:0,at:Date.now()});go(`pdf/${id}`)}
    catch{toast('تعذّر حفظ الملف. قد تكون مساحة التخزين غير كافية.')}
  };
  const T=(k:string,l:string,n?:number)=><button className={tab===k?'on':''} onClick={()=>setQuery({tab:k==='books'?null:k})}>{l}{n?<span className="n">{arNum(n)}</span>:null}</button>;
  return<div className="page">
    <div className="eyebrow">المكتبة</div>
    <h1 className="title">خزانة التراث</h1>
    <p className="lead">أمهات كتب الأدب واللغة. ما كان نصه متاحًا في مصدر مفتوح يُقرأ هنا كاملًا أو في أكثره، وما لم يتح نصه عرّفنا به وأحلنا إلى مصدره.</p>
    <div className="tabs" role="tablist" style={{marginTop:24}}>{T('books','كتب التراث',cat.books.length)}{T('list','قائمة قراءتي',mine.length)}{T('pdf','ملفاتي',Object.keys(pdfs).length)}<A to="saved" >محفوظاتي</A></div>
    {tab==='books'&&<>
      <h2 style={{font:'700 22px var(--f-poem)',marginBottom:16}}>تُقرأ في التطبيق</h2>
      <div className="books">{readable.map((b,i)=><A key={b.id} to={`book/${b.id}`}><Cover title={b.title} author={b.author} i={i}/><div className="cap">{arNum(b.chapters!.length)} فصلًا{states[b.id]?` · ${STATUS[states[b.id].status]}`:''}</div></A>)}</div>
      <h2 style={{font:'700 22px var(--f-poem)',margin:'44px 0 16px'}}>بطاقات تعريف</h2>
      <ul className="index">{cards.map(b=><li key={b.id}><A to={b.lexicon?'lexicon':`book/${b.id}`} className="irow"><BookMarked size={18} className="gold"/><div className="grow"><div className="t">{b.title}</div><div className="s"><span>{b.author}</span><span>{b.died}</span>{b.lexicon&&<span className="gold">يُتصفح في المعجم الأدبي</span>}</div></div></A></li>)}</ul>
    </>}
    {tab==='list'&&(mine.length?<ul className="index">{mine.map(([id,s])=>{const b=bookOf(id);return b&&<li key={id}><A to={b.chapters?`read/${id}/${s.ch}`:`book/${id}`} className="irow"><div className="grow"><div className="t">{b.title}</div><div className="s"><span>{b.author}</span><span className="gold">{STATUS[s.status]}</span>{b.chapters&&s.status==='reading'&&<span>{chName(b,s.ch)}</span>}</div></div>{b.chapters&&<div className="end" style={{width:110}}><div className="bar" style={{flex:1}}><i style={{width:`${Math.round((s.ch+1)/b.chapters.length*100)}%`}}/></div></div>}</A></li>})}</ul>
      :<Empty icon={<BookOpen/>} title="قائمة قراءتك فارغة">افتح أي كتاب واختر «أريد قراءته» أو «أقرؤه الآن».</Empty>)}
    {tab==='pdf'&&<>
      <div className="row-flex" style={{marginBottom:18}}>
        <button className="btn primary" onClick={()=>fileRef.current?.click()}><FileUp/>استيراد ملف PDF</button>
        <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={e=>{const f=e.target.files?.[0];if(f)void importPdf(f);e.target.value=''}}/>
        <span className="small muted">يبقى الملف على جهازك وحده، ويُحفظ موضع قراءتك فيه.</span>
      </div>
      {Object.values(pdfs).length?<ul className="index">{Object.values(pdfs).sort((a,b)=>b.at-a.at).map(p=><li key={p.id} className="row-flex" style={{gap:0}}>
        <A to={`pdf/${p.id}`} className="irow" ><FileText size={18} className="gold"/><div className="grow"><div className="t clip">{p.name}</div><div className="s"><span>{(p.size/1048576).toLocaleString('ar',{maximumFractionDigits:1})} م.ب</span>{p.pages>0&&<span>الصفحة {arNum(p.page)} من {arNum(p.pages)}</span>}</div></div></A>
        <button className="ib" style={{marginInlineStart:'auto'}} aria-label={`حذف ${p.name}`} onClick={async()=>{if(await confirm({title:'حذف الملف؟',body:`سيُحذف «${p.name}» من جهازك نهائيًا.`,ok:'احذف',danger:true})){await pdfDel(p.id);toast('حُذف الملف')}}}><Trash2/></button></li>)}</ul>
        :<Empty icon={<FileUp/>} title="لا ملفات بعد">استورد كتابًا بصيغة PDF تملكه أو حمّلته من مصدر مشروع، لتقرأه هنا ويُحفظ موضعك.</Empty>}
    </>}
  </div>;
}
function BookPage({id}:{id:string}){
  const b=bookOf(id);useTitle(b?.title??'');
  const st=useData(d=>d.books[id]);
  const[f,setF]=useState('');
  if(!b)return<div className="page"><ErrorBox error={new Error('الكتاب غير موجود.')}/></div>;
  const chs=(b.chapters||[]).map((t,i)=>[i,t] as const).filter(([,t])=>!f||normalize(t).includes(normalize(f)));
  const eras=cat.eras.filter(e=>e.books.includes(id));
  const ak=cat.akhbar.filter(a=>a.book===id);
  return<div className="page">
    <Crumbs items={[['المكتبة','books'],[b.title]]}/>
    <div style={{display:'grid',gridTemplateColumns:'200px minmax(0,1fr)',gap:36,alignItems:'start'}} className="bk-head">
      <Cover title={b.title} author={b.author} i={cat.books.indexOf(b)}/>
      <div>
        <div className="eyebrow">{b.chapters?'يُقرأ في التطبيق':'بطاقة تعريف'}</div>
        <h1 className="title">{b.title}</h1>
        <p style={{font:'700 19px var(--f-poem)',color:'var(--gold-ink)',marginTop:4}}>{b.author} <span className="small muted" style={{fontFamily:'var(--f-ui)',fontWeight:400}}>{b.died}</span></p>
        <p className="prose" style={{marginTop:14}}>{b.about}</p>
        <p className="prose" style={{marginTop:8,color:'var(--ink2)'}}><b className="gold" style={{fontFamily:'var(--f-ui)',fontSize:14}}>أهميته: </b>{b.why}</p>
        <div className="row-flex" style={{marginTop:20}}>
          {b.chapters&&<A to={`read/${id}/${st?.ch??0}`} className="btn primary" style={{maxWidth:'100%'}} title={st&&st.ch>0?chName(b,st.ch):undefined}><BookOpen/><span style={{overflow:'hidden',textOverflow:'ellipsis',minWidth:0}}>{st&&st.ch>0?`تابع: ${chName(b,st.ch)}`:'ابدأ القراءة'}</span></A>}
          <select className="select" style={{width:'auto'}} value={st?.status||''} onChange={e=>setStatus(id,(e.target.value||null) as BookState['status']|null)} aria-label="حالة القراءة"><option value="">أضف إلى قائمتي…</option>{Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
          <FavBtn kind="book" id={id}/>
        </div>
      </div>
    </div>
    <style>{`@media(max-width:640px){.bk-head{grid-template-columns:1fr!important}.bk-head .cover{max-width:170px}}`}</style>
    <div className="split" style={{marginTop:40}}>
      <div>
        {b.chapters?<>
          <div className="row-flex" style={{justifyContent:'space-between',marginBottom:10}}><h2 style={{font:'700 24px var(--f-poem)'}}>الفهرس</h2><input className="input" style={{maxWidth:220,height:34}} placeholder="ابحث في الفهرس" value={f} onChange={e=>setF(e.target.value)} aria-label="ابحث في الفهرس"/></div>
          <ol className="index">{chs.map(([i,t])=><li key={i}><A to={`read/${id}/${i}`} className="irow" ><span className="num">{arNum(i+1)}</span><div className="grow"><div className="t" style={{fontSize:'calc(17px*var(--scale))'}}>{t.replace(/\d+/g,d=>arNum(d))}</div></div>{st?.ch===i&&<span className="tag gold">وقفت هنا</span>}</A></li>)}</ol>
        </>:<NoteBox>لم نجد نص هذا الكتاب في مصدر مفتوح بصيغة يمكن تقسيمها وقراءتها بثقة، فاكتفينا بالتعريف به. لا نضع روابط تنزيل غير موثوقة.</NoteBox>}
        {ak.length>0&&<div style={{marginTop:30}}><h2 style={{font:'700 22px var(--f-poem)',marginBottom:8}}>مختارات منه في مجالس الأدب</h2><ul className="index">{ak.map(a=><li key={a.id}><A to={`khabar/${a.id}`} className="irow"><div className="grow"><div className="t">{a.title}</div><div className="s">{a.kind}</div></div></A></li>)}</ul></div>}
      </div>
      <aside className="frame plain">
        <div className="eyebrow">التوثيق</div>
        <dl className="kv small">
          {b.source&&<><dt>المصدر</dt><dd><a href={b.source.url} target="_blank" rel="noreferrer" className="gold">{b.source.name} <ExternalLink size={11} style={{verticalAlign:'middle'}}/></a></dd><dt>تاريخ النسخة</dt><dd>{b.source.date}</dd></>}
          {b.chars&&<><dt>حجم النص</dt><dd>نحو {arNum(Math.round(b.chars/1000))} ألف حرف</dd></>}
          {b.chapters&&<><dt>الفصول</dt><dd>{arNum(b.chapters.length)}</dd></>}
        </dl>
        {b.dropped?<p className="tiny muted" style={{marginTop:10}}>أُسقط {arNum(b.dropped)} من صفحات المصدر لأنها فارغة أو تالفة أو لا تناسب منصة عامة، فالكتاب هنا ليس كاملًا بالضرورة.</p>:null}
        <p className="tiny muted" style={{marginTop:10}}>النص كما في المصدر المفتوح، لم يُقابل بطبعة محققة. الكتب القديمة في الملك العام، ولا ننقل نصوص التحقيقات الحديثة ولا حواشيها.</p>
        {eras.length>0&&<><div className="eyebrow" style={{marginTop:18}}>من كتب</div><div className="chips">{eras.map(e=><A key={e.id} to={`era/${e.id}`} className="chip">{e.name}</A>)}</div></>}
      </aside>
    </div>
  </div>;
}
function ReadBook({id,ch}:{id:string;ch:number}){
  const b=bookOf(id);
  useTitle(b?`${b.title} · ${chName(b,ch)}`:'');
  const st=useAsync(async()=>{if(!b?.chapters)throw new Error('هذا الكتاب لا يُقرأ في التطبيق.');const c=await bookChunk(b,ch);return c[ch%b.chunk!] as Chapter|undefined},[id,ch]);
  const[toc,setToc]=useState(false);
  const state=useData(d=>d.books[id]);
  const scale=useSettings().scale,zoom=(d:number)=>setting('scale',Math.min(1.6,Math.max(.8,+(scale+d).toFixed(2))));
  // لوحة المفاتيح: السهم الأيسر للفصل التالي والأيمن للسابق (اتجاه الكتابة العربية)
  useEffect(()=>{const n=b?.chapters?.length??0;const on=(e:KeyboardEvent)=>{if(e.altKey||e.ctrlKey||e.metaKey||(e.target as HTMLElement).closest?.('input,textarea,select,[contenteditable]'))return;if(e.key==='ArrowLeft'&&ch<n-1)go(`read/${id}/${ch+1}`);else if(e.key==='ArrowRight'&&ch>0)go(`read/${id}/${ch-1}`)};addEventListener('keydown',on);return()=>removeEventListener('keydown',on)},[id,ch,b]);
  useEffect(()=>{
    if(!b?.chapters||!st.data)return;
    const prev=get().books[id];
    if(!prev||prev.status==='want')put('books',id,{status:'reading',ch,y:0,at:Date.now()});else patch('books',id,{ch,at:Date.now(),y:prev.ch===ch?prev.y:0});
    if(prev?.ch===ch&&prev.y>0){const y=prev.y;requestAnimationFrame(()=>scrollTo(0,y*document.documentElement.scrollHeight))}
    track('read');
    let t:ReturnType<typeof setTimeout>;
    const on=()=>{clearTimeout(t);t=setTimeout(()=>patch('books',id,{y:scrollY/document.documentElement.scrollHeight,at:Date.now()}),500)};
    addEventListener('scroll',on,{passive:true});return()=>{removeEventListener('scroll',on);clearTimeout(t)};
  },[id,ch,st.data]);// eslint-disable-line react-hooks/exhaustive-deps
  if(!b?.chapters)return<div className="page"><ErrorBox error={new Error('هذا الكتاب لا يُقرأ في التطبيق.')}/></div>;
  const n=b.chapters.length,last=ch>=n-1;
  return<div className="reader">
    <div className="rbar"><div className="rbar-in">
      <button className="ib" onClick={()=>back(`book/${id}`)} aria-label="رجوع"><ArrowRight/></button>
      <div className="ttl" style={{opacity:1}}>{b.title} · <span className="muted" style={{fontWeight:400}}>{chName(b,ch)}</span></div>
      <span className="spacer"/>
      <span className="small muted">{arNum(ch+1)} / {arNum(n)}</span>
      <button className="ib" onClick={()=>zoom(-.1)} disabled={scale<=.8} aria-label="تصغير الخط" title="تصغير الخط"><ZoomOut/></button>
      <button className="ib" onClick={()=>zoom(.1)} disabled={scale>=1.6} aria-label="تكبير الخط" title="تكبير الخط"><ZoomIn/></button>
      <button className="ib" onClick={()=>setToc(true)} aria-label="الفهرس" title="الفهرس"><List/></button>
      <i className="prog" style={{width:`${(ch+1)/n*100}%`}}/>
    </div></div>
    <div className="page narrow" style={{paddingTop:36}}>
      {st.error?<ErrorBox error={st.error} retry={st.retry}/>:!st.data&&st.loading?<Loading/>:!st.data?<ErrorBox error={new Error('الفصل غير موجود.')}/>:<>
        <h2 style={{font:'700 calc(26px*var(--scale)) var(--f-poem)',textAlign:'center',marginBottom:26}}>{chName(b,ch)}</h2>
        <article className="book-text">{st.data.t.map((p,i)=>p.startsWith('# ')?<h3 key={i}>{p.slice(2)}</h3>:<p key={i}>{p}</p>)}</article>
        <div className="row-flex" style={{justifyContent:'space-between',marginTop:36,borderTop:'1px solid var(--line)',paddingTop:20}}>
          {ch>0?<A to={`read/${id}/${ch-1}`} className="btn"><ChevronRight/>السابق</A>:<span/>}
          <a href={st.data.u} target="_blank" rel="noreferrer" className="small muted">المصدر <ExternalLink size={11} style={{verticalAlign:'middle'}}/></a>
          {!last?<A to={`read/${id}/${ch+1}`} className="btn primary">التالي<ChevronLeft/></A>:<button className={`btn${state?.status==='done'?' on':' primary'}`} onClick={()=>{setStatus(id,'done');toast('أحسنت! سُجّل الكتاب في «قرأته»')}}><Check/>أتممت الكتاب</button>}
        </div>
      </>}
    </div>
    {toc&&<Sheet title="الفهرس" onClose={()=>setToc(false)}><ol className="index">{b.chapters.map((t,i)=><li key={i}><A to={`read/${id}/${i}`} className="irow" onClick={()=>setToc(false)}><span className="num">{arNum(i+1)}</span><div className="grow" style={{fontWeight:i===ch?700:400,color:i===ch?'var(--gold-ink)':undefined}}>{t.replace(/\d+/g,d=>arNum(d))}</div></A></li>)}</ol></Sheet>}
  </div>;
}
function Pdf({id}:{id:string}){
  const meta=useData(d=>d.pdfs[id]);useTitle(meta?.name??'ملف');
  const canvas=useRef<HTMLCanvasElement>(null);
  const[doc,setDoc]=useState<import('pdfjs-dist').PDFDocumentProxy|null>(null);
  const[err,setErr]=useState<unknown>(null);
  const[page,setPage]=useState(meta?.page??1);const[zoom,setZoom]=useState(1);
  useEffect(()=>{
    let live=true,task:import('pdfjs-dist').PDFDocumentLoadingTask|null=null;
    (async()=>{
      const blob=await pdfGet(id);if(!blob)throw new Error('الملف غير موجود على هذا الجهاز.');
      const pdfjs=await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc=(await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
      task=pdfjs.getDocument({data:new Uint8Array(await blob.arrayBuffer())});const d=await task.promise;
      if(!live)return;
      setDoc(d);patch('pdfs',id,{pages:d.numPages,at:Date.now()});
    })().catch(e=>live&&setErr(e));
    return()=>{live=false;void task?.destroy()};
  },[id]);
  useEffect(()=>{
    if(!doc||!canvas.current)return;let task:{cancel():void}|null=null,live=true;
    (async()=>{
      const p=await doc.getPage(Math.min(Math.max(1,page),doc.numPages));if(!live)return;
      const w=Math.min(canvas.current!.parentElement!.clientWidth,900)*zoom,v0=p.getViewport({scale:1}),scale=w/v0.width,dpr=devicePixelRatio||1,v=p.getViewport({scale:scale*dpr});
      const c=canvas.current!;c.width=v.width;c.height=v.height;c.style.width=`${v.width/dpr}px`;
      const t=p.render({canvas:c,canvasContext:c.getContext('2d')!,viewport:v} as Parameters<typeof p.render>[0]);task=t;await t.promise;
    })().catch(e=>{if(live&&(e as Error)?.name!=='RenderingCancelledException')setErr(e)});
    patch('pdfs',id,{page,at:Date.now()});
    return()=>{live=false;task?.cancel()};
  },[doc,page,zoom,id]);
  useEffect(()=>{const k=(e:KeyboardEvent)=>{if((e.target as Element).closest('input'))return;if(e.key==='ArrowLeft')setPage(p=>Math.min(p+1,doc?.numPages??p));if(e.key==='ArrowRight')setPage(p=>Math.max(1,p-1))};addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[doc]);
  if(!meta)return<div className="page"><ErrorBox error={new Error('الملف غير موجود.')} retry={()=>go('books?tab=pdf')}/></div>;
  const n=doc?.numPages??meta.pages;
  return<div className="reader">
    <div className="rbar"><div className="rbar-in">
      <button className="ib" onClick={()=>back('books?tab=pdf')} aria-label="رجوع"><ArrowRight/></button>
      <div className="ttl" style={{opacity:1}}>{meta.name}</div><span className="spacer"/>
      <button className="ib" onClick={()=>setZoom(z=>Math.max(.6,z-.2))} aria-label="تصغير"><ZoomOut/></button>
      <button className="ib" onClick={()=>setZoom(z=>Math.min(2.4,z+.2))} aria-label="تكبير"><ZoomIn/></button>
      <button className="ib" disabled={page<=1} onClick={()=>setPage(p=>p-1)} aria-label="الصفحة السابقة"><ChevronRight/></button>
      <input className="input" style={{width:64,height:32,textAlign:'center'}} type="number" min={1} max={n||1} value={page} onChange={e=>setPage(Math.max(1,Math.min(+e.target.value||1,n||1)))} aria-label="رقم الصفحة"/>
      <span className="small muted">/ {arNum(n||0)}</span>
      <button className="ib" disabled={!!n&&page>=n} onClick={()=>setPage(p=>p+1)} aria-label="الصفحة التالية"><ChevronLeft/></button>
      {n>0&&<i className="prog" style={{width:`${page/n*100}%`}}/>}
    </div></div>
    <div style={{padding:'24px 12px',overflowX:'auto'}}>{err?<ErrorBox error={err}/>:!doc?<Loading label="جارٍ فتح الملف…"/>:null}<canvas ref={canvas} className="pdfpage" style={{display:doc&&!err?'block':'none'}}/></div>
  </div>;
}
export default function Books({parts}:{parts:string[]}){
  const[k,a,c]=parts;
  if(k==='book'&&a)return<BookPage id={a}/>;
  if(k==='read'&&a)return<ReadBook key={`${a}/${c}`} id={a} ch={Math.max(0,+c||0)}/>;
  if(k==='pdf'&&a)return<Pdf id={a}/>;
  return<Shelf/>;
}

