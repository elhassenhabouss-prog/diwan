import{useEffect,useMemo,useRef,useState}from'react';
import{Search as SearchIcon,X,History,Users,ScrollText,BookOpen,MessagesSquare,GraduationCap,BookA,Quote}from'lucide-react';
import{cat,metas,poem,type Meta}from'../lib/data.ts';
import{arNum,normalize,poems as nPoems}from'../lib/arabic.ts';
import{METERS,meterById}from'../lib/arud.ts';
import{highlight}from'../lib/find.ts';
import{ask,onProgress,type SearchRes,type LexHit}from'../lib/ask.ts';
import{useRoute,setQuery}from'../lib/router.ts';
import{useData,addRecent,set}from'../lib/store.ts';
import{A,Crumbs,Empty,Loading,ErrorBox,useTitle}from'../ui/kit.tsx';

function Mark({t,q}:{t:string;q:string}){return<>{highlight(t,q).map((x,i)=>x.hit?<mark key={i} style={{background:'var(--hl)',color:'inherit'}}>{x.t}</mark>:x.t)}</>}
const has=(hay:string,n:string)=>n.split(' ').every(w=>hay.includes(w));
export default function Search(){
  useTitle('البحث');
  const{q:qs}=useRoute();const urlQ=qs.get('q')||'';
  const[input,setInput]=useState(urlQ);const[q,setQ]=useState(urlQ);
  const era=qs.get('era')||'',poetF=qs.get('poet')||'',meter=qs.get('meter')||'';
  const recents=useData(d=>d.recents),keep=useData(d=>d.settings.keepRecents);
  const[res,setRes]=useState<SearchRes|null>(null);const[err,setErr]=useState<unknown>(null);const[busy,setBusy]=useState(false);
  const[lex,setLex]=useState<LexHit[]>([]);
  const[prog,setProg]=useState<{done:number;total:number}|null>(null);
  const ref=useRef<HTMLInputElement>(null);
  useEffect(()=>{ref.current?.focus();return onProgress(setProg)},[]);
  // تأخير يسير حتى يكتمل ما يكتبه القارئ
  useEffect(()=>{const t=setTimeout(()=>{setQ(input);setQuery({q:input||null})},260);return()=>clearTimeout(t)},[input]);
  const n=normalize(q);
  const ids=useMemo(()=>era||poetF||meter?metas.filter(m=>(!era||m.poet.era===era)&&(!poetF||m.poet.id===poetF)&&(!meter||m.meter===meter)).map(m=>m.id):undefined,[era,poetF,meter]);
  useEffect(()=>{
    if(n.length<2){setRes(null);setLex([]);return}
    let live=true;setBusy(true);setErr(null);
    ask<SearchRes>('search',{q,ids}).then(r=>{if(live){setRes(r);setBusy(false)}},e=>{if(live){setErr(e);setBusy(false)}});
    if(n.split(' ').length===1)ask<LexHit[]>('lex',{q}).then(r=>live&&setLex(r.slice(0,4)),()=>{});else setLex([]);
    const t=setTimeout(()=>addRecent(q),1500);
    return()=>{live=false;clearTimeout(t)};
  },[n,ids]);// eslint-disable-line react-hooks/exhaustive-deps
  const poets=useMemo(()=>n?cat.poets.filter(p=>has(normalize(p.name+' '+p.full+' '+p.title),n)).slice(0,6):[],[n]);
  const titles=useMemo(()=>n?metas.filter(m=>(!ids||ids.includes(m.id))&&has(normalize(m.title),n)).slice(0,8):[],[n,ids]);
  const books=useMemo(()=>n?cat.books.filter(b=>has(normalize(b.title+' '+b.author+' '+b.about),n)).slice(0,5):[],[n]);
  const akh=useMemo(()=>n?cat.akhbar.filter(a=>has(normalize(a.title+' '+a.text.join(' ')),n)).slice(0,5):[],[n]);
  const lessons=useMemo(()=>n?cat.tracks.flatMap(t=>t.lessons.map(l=>({t,l}))).filter(({l})=>has(normalize(l.title+' '+l.body.map(b=>b.p||b.h||(b.l||[]).join(' ')).join(' ')),n)).slice(0,5):[],[n]);
  const meters=useMemo(()=>n?METERS.filter(m=>normalize(m.name).includes(n)||n.includes(normalize(m.name).replace(/^ال/,''))):[],[n]);
  const nothing=res&&!res.total&&!poets.length&&!titles.length&&!books.length&&!akh.length&&!lessons.length&&!lex.length&&!meters.length;
  const H=({icon,t,c}:{icon:React.ReactNode;t:string;c?:number})=><h2 className="row-flex" style={{font:'700 20px var(--f-poem)',margin:'30px 0 6px',gap:8}}>{icon}{t}{c!==undefined&&<span className="small muted" style={{fontFamily:'var(--f-ui)',fontWeight:400}}>{arNum(c)}</span>}</h2>;
  return<div className="page narrow">
    <Crumbs items={[['الرئيسية',''],['البحث']]}/>
    <h1 className="title">البحث</h1>
    <div className="row-flex" style={{marginTop:18,position:'relative'}}>
      <SearchIcon size={19} style={{position:'absolute',insetInlineStart:14,color:'var(--mute)'}}/>
      <input ref={ref} className="input" style={{height:52,fontSize:18,paddingInlineStart:44,fontFamily:'var(--f-poem)'}} value={input} onChange={e=>setInput(e.target.value)} placeholder="كلمة أو شطر أو اسم شاعر… بالتشكيل أو دونه" aria-label="نص البحث" enterKeyHint="search"/>
      {input&&<button className="ib" style={{position:'absolute',insetInlineEnd:6}} onClick={()=>{setInput('');ref.current?.focus()}} aria-label="مسح"><X/></button>}
    </div>
    <div className="row-flex" style={{marginTop:12}}>
      <select className="select" style={{maxWidth:170,height:34,fontSize:13.5}} value={era} onChange={e=>setQuery({era:e.target.value})} aria-label="العصر"><option value="">كل العصور</option>{cat.eras.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select>
      <select className="select" style={{maxWidth:170,height:34,fontSize:13.5}} value={poetF} onChange={e=>setQuery({poet:e.target.value})} aria-label="الشاعر"><option value="">كل الشعراء</option>{cat.poets.filter(p=>p.count&&(!era||p.era===era)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <select className="select" style={{maxWidth:150,height:34,fontSize:13.5}} value={meter} onChange={e=>setQuery({meter:e.target.value})} aria-label="البحر"><option value="">كل البحور</option>{METERS.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
    </div>
    {n.length<2?<>
      {keep&&recents.length>0&&<><H icon={<History size={18} className="gold"/>} t="عمليات البحث الأخيرة"/><div className="chips">{recents.map(r=><button key={r} className="chip" onClick={()=>setInput(r)}>{r}</button>)}<button className="chip" onClick={()=>set('recents',()=>[])}><X/>مسح السجل</button></div></>}
      <H icon={<Quote size={18} className="gold"/>} t="جرّب"/>
      <div className="chips">{['قفا نبك','على قدر أهل العزم','الخيل والليل','أراك عصي الدمع','لكل شيء إذا ما تم نقصان','المتنبي','البلاغة','الطويل'].map(s=><button key={s} className="chip" onClick={()=>setInput(s)}>{s}</button>)}</div>
      <p className="small muted" style={{marginTop:24,lineHeight:1.9}}>البحث يجري على جهازك. يتجاهل التشكيل والتطويل، ويوحّد صور الهمزة والألف المقصورة والتاء المربوطة في الفهرس فقط، فلا يتغير النص المعروض. ويُحمَّل فهرس الأبيات عند أول بحث.</p>
    </>:<>
      {poets.length>0&&<><H icon={<Users size={18} className="gold"/>} t="الشعراء"/><ul className="index">{poets.map(p=><li key={p.id}><A to={`poet/${p.id}`} className="irow"><div className="grow"><div className="t"><Mark t={p.name} q={q}/></div><div className="s"><span>{p.title}</span><span>{p.count?nPoems(p.count):'ترجمة'}</span></div></div></A></li>)}</ul></>}
      {meters.length>0&&<><H icon={<Quote size={18} className="gold"/>} t="البحور"/><ul className="index">{meters.map(m=><li key={m.id}><A to={`meter/${m.id}`} className="irow"><div className="grow"><div className="t">بحر {m.name}</div><div className="s">{m.feet}</div></div></A></li>)}</ul></>}
      {titles.length>0&&<><H icon={<ScrollText size={18} className="gold"/>} t="عناوين القصائد ومطالعها"/><ul className="index">{titles.map((m:Meta)=><li key={m.id}><A to={`poem/${m.id}`} className="irow"><div className="grow"><div className="t"><Mark t={m.title} q={q}/></div><div className="s"><span>{m.poet.name}</span>{m.meter&&<span>{meterById(m.meter)?.name}</span>}</div></div></A></li>)}</ul></>}
      <H icon={<Quote size={18} className="gold"/>} t="الأبيات" c={res?.total}/>
      {err?<ErrorBox error={err} retry={()=>setQ(q+' ')}/>:busy&&!res?<>{prog&&prog.done<prog.total?<div style={{padding:'20px 0'}}><div className="small muted" style={{marginBottom:8}}>يُبنى فهرس الأبيات على جهازك أول مرة… {arNum(prog.done)} من {arNum(prog.total)}</div><div className="bar"><i style={{width:`${prog.done/prog.total*100}%`}}/></div></div>:<Loading label="جارٍ البحث…"/>}</>
        :res&&(res.total?<>
          <ul className="index">{res.hits.map(h=>{const m=poem(h.id)!;return<li key={h.id+h.i}><A to={`poem/${h.id}?v=${h.i+1}`} className="irow"><div className="grow"><div className="poem-font" style={{fontSize:'calc(18px*var(--scale))',lineHeight:1.9}}><Mark t={h.a} q={q}/>{h.b&&<span className="muted"> ۞ </span>}<Mark t={h.b} q={q}/></div><div className="s"><span>{m.poet.name}</span><span>{m.title}</span><span>البيت {arNum(h.i+1)}</span>{h.s===2&&<span className="gold">كلمات متفرقة</span>}</div></div></A></li>})}</ul>
          {res.total>res.hits.length&&<p className="small muted" style={{marginTop:10}}>تُعرض أول {arNum(res.hits.length)} نتيجة من {arNum(res.total)}. ضيّق البحث بكلمة أخرى أو بالتصفية.</p>}
        </>:<p className="small muted">لا أبيات تطابق «{q}».</p>)}
      {res?.near?.length?<div className="note" style={{marginTop:14}}><div>هل تقصد: {res.near.map((s,i)=><button key={s} className="gold" style={{textDecoration:'underline',textUnderlineOffset:4,marginInline:4}} onClick={()=>setInput(s)}>{s}{i<res.near.length-1?'،':''}</button>)}</div></div>:null}
      {lex.length>0&&<><H icon={<BookA size={18} className="gold"/>} t="في مختار الصحاح"/><ul className="index">{lex.map(l=><li key={l.root}><A to={`lexicon/${encodeURIComponent(l.root)}`} className="irow"><div className="grow"><div className="t">{l.root}</div><div className="s clip" style={{display:'block'}}>{l.text}</div></div></A></li>)}</ul></>}
      {books.length>0&&<><H icon={<BookOpen size={18} className="gold"/>} t="كتب التراث"/><ul className="index">{books.map(b=><li key={b.id}><A to={`book/${b.id}`} className="irow"><div className="grow"><div className="t"><Mark t={b.title} q={q}/></div><div className="s">{b.author}</div></div></A></li>)}</ul></>}
      {akh.length>0&&<><H icon={<MessagesSquare size={18} className="gold"/>} t="مجالس الأدب"/><ul className="index">{akh.map(a=><li key={a.id}><A to={`khabar/${a.id}`} className="irow"><div className="grow"><div className="t">{a.title}</div><div className="s"><span>{a.kind}</span><span>{a.grade}</span></div></div></A></li>)}</ul></>}
      {lessons.length>0&&<><H icon={<GraduationCap size={18} className="gold"/>} t="دروس الأكاديمية"/><ul className="index">{lessons.map(({t,l})=><li key={l.id}><A to={`lesson/${l.id}`} className="irow"><div className="grow"><div className="t">{l.title}</div><div className="s">{t.name}</div></div></A></li>)}</ul></>}
      {nothing&&<div style={{marginTop:24}}><Empty icon={<SearchIcon/>} title="لا نتائج">جرّب كلمة أقصر، أو ابحث بجذر الكلمة، أو أزل التصفية.</Empty></div>}
    </>}
  </div>;
}
