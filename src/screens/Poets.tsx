import{useMemo,useState}from'react';
import{ExternalLink,AlertTriangle,Users,Quote}from'lucide-react';
import{cat,era as eraOf,metas,poet as poetOf,FLAG,poetTexts}from'../lib/data.ts';
import{arNum,normalize,poems as nPoems,verses as nVerses}from'../lib/arabic.ts';
import{meterById}from'../lib/arud.ts';
import{useRoute,setQuery}from'../lib/router.ts';
import{A,Crumbs,Section,PoemItem,NamePanel,NoteBox,FavBtn,Empty,ErrorBox,useTitle,useAsync}from'../ui/kit.tsx';

function List(){
  useTitle('الشعراء');
  const{q}=useRoute();const e=q.get('era')||'',s=q.get('q')||'',sort=q.get('sort')||'era';
  const list=useMemo(()=>{
    const n=normalize(s);let l=cat.poets.filter(p=>(!e||p.era===e)&&(!n||normalize(p.name+' '+p.full+' '+p.title).includes(n)));
    if(sort==='name')l=[...l].sort((a,b)=>a.name.replace(/^(ال|ابن |أبو )/,'').localeCompare(b.name.replace(/^(ال|ابن |أبو )/,''),'ar'));
    if(sort==='count')l=[...l].sort((a,b)=>b.count-a.count);
    return l;
  },[e,s,sort]);
  const byEra=sort==='era'?cat.eras.map(x=>[x,list.filter(p=>p.era===x.id)] as const).filter(([,l])=>l.length):null;
  const Row=({p}:{p:typeof list[0]})=><li><A to={`poet/${p.id}`} className="irow"><NamePanel name={p.name} sm/><div className="grow"><div className="t">{p.name}</div><div className="s">{p.title&&<span>{p.title}</span>}{p.died&&<span>ت {p.died}</span>}<span>{p.home}</span></div></div><div className="end">{p.count?nPoems(p.count):<span className="tag">ترجمة فقط</span>}</div></A></li>;
  return<div className="page">
    <Crumbs items={[['استكشف','explore'],['الشعراء']]}/>
    <div className="head"><div><h1 className="title">موسوعة الشعراء</h1><p className="lead">تراجم موجزة موثقة، ودواوين مختارة من مصادر مفتوحة. لا نعرض صورًا متخيَّلة لوجوه الشعراء؛ الاسم وحده لوحة.</p></div></div>
    <div className="row-flex" style={{marginBottom:20}}>
      <input className="input" style={{maxWidth:280}} placeholder="ابحث عن شاعر…" value={s} onChange={x=>setQuery({q:x.target.value})} aria-label="ابحث عن شاعر"/>
      <select className="select" style={{maxWidth:200}} value={e} onChange={x=>setQuery({era:x.target.value})} aria-label="العصر"><option value="">كل العصور</option>{cat.eras.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
      <div className="seg" role="group" aria-label="الترتيب">{[['era','بالعصر'],['name','بالاسم'],['count','بعدد القصائد']].map(([k,l])=><button key={k} className={sort===k?'on':''} onClick={()=>setQuery({sort:k==='era'?null:k})}>{l}</button>)}</div>
    </div>
    {!list.length?<Empty icon={<Users/>} title="لا شاعر بهذا الاسم">جرّب كتابة الاسم دون «ال» أو بجزء منه.</Empty>
     :byEra?byEra.map(([x,l])=><section key={x.id} style={{marginBottom:34}}><h2 style={{font:'700 22px var(--f-poem)',marginBottom:6}}><A to={`era/${x.id}`}>{x.name}</A> <span className="small muted" style={{fontFamily:'var(--f-ui)',fontWeight:400}}>{x.years}</span></h2><ul className="index">{l.map(p=><Row key={p.id} p={p}/>)}</ul></section>)
     :<ul className="index">{list.map(p=><Row key={p.id} p={p}/>)}</ul>}
  </div>;
}
function Page({id}:{id:string}){
  const p=poetOf(id);useTitle(p?.name??'');
  const mine=useMemo(()=>metas.filter(m=>m.poet.id===id),[id]);
  const[all,setAll]=useState(false);
  const top=useMemo(()=>{const f=mine.filter(m=>m.flags&(FLAG.featured|FLAG.muallaqa));const rest=mine.filter(m=>!(m.flags&(FLAG.featured|FLAG.muallaqa))).sort((a,b)=>b.n-a.n);return[...f,...rest]},[mine]);
  const meters=useMemo(()=>{const c=new Map<string,number>();mine.forEach(m=>{if(m.meter)c.set(m.meter,(c.get(m.meter)||0)+1)});return[...c].sort((a,b)=>b[1]-a[1])},[mine]);
  const feat=cat.featured.filter(f=>mine.some(m=>m.id===f.id)).slice(0,4);
  const daily=cat.daily.filter(d=>d.poet===id).slice(0,3);
  const ak=cat.akhbar.filter(a=>p&&a.text.join(' ').includes(p.name.replace(/^ال/,'')));
  const src=useAsync(async()=>p&&p.count?(await poetTexts(id),true):false,[id]);
  if(!p)return<div className="page"><ErrorBox error={new Error('الشاعر غير موجود.')}/></div>;
  const e=eraOf(p.era)!;
  return<div className="page">
    <Crumbs items={[['الشعراء','poets'],[e.name,`era/${e.id}`],[p.name]]}/>
    <div style={{display:'grid',gridTemplateColumns:'minmax(0,180px) minmax(0,1fr)',gap:32,alignItems:'start'}} className="poet-head">
      <NamePanel name={p.name}/>
      <div>
        <div className="eyebrow">{e.name}</div>
        <div className="row-flex" style={{justifyContent:'space-between',alignItems:'flex-start'}}><h1 className="title">{p.name}</h1><FavBtn kind="poet" id={p.id} label/></div>
        <p style={{font:'400 18px var(--f-read)',color:'var(--ink2)',marginTop:4}}>{p.full}</p>
        <dl className="kv" style={{marginTop:18}}>
          {p.title&&<><dt>الكنية واللقب</dt><dd>{p.title}</dd></>}
          <dt>المولد</dt><dd>{p.born||<span className="muted">غير معروف</span>}</dd>
          <dt>الوفاة</dt><dd>{p.died||<span className="muted">غير معروفة</span>}</dd>
          <dt>الموطن</dt><dd>{p.home}</dd>
          {p.count>0&&<><dt>في المكتبة</dt><dd>{nPoems(p.count)}، {nVerses(p.verses)}</dd></>}
        </dl>
      </div>
    </div>
    <style>{`@media(max-width:640px){.poet-head{grid-template-columns:1fr!important}.poet-head .namepanel{max-width:150px}}`}</style>
    <div className="split" style={{marginTop:36}}>
      <div>
        {p.disputed&&<div style={{marginBottom:18}}><NoteBox warn><b>نسبة مختلف فيها: </b>في وجود هذا الشاعر أو في نسبة كثير من الشعر إليه خلاف قديم، فما يُعرض هنا هو ما يُروى له.</NoteBox></div>}
        {p.life&&<><div className="eyebrow">حياته</div><p className="prose">{p.life}</p></>}
        {p.rank&&<><div className="eyebrow" style={{marginTop:28}}>مكانته</div><p className="prose">{p.rank}</p></>}{!p.life&&!p.rank&&<NoteBox>لم نجد لهذا الشاعر ترجمة في مصدر مفتوح نطمئن إليه، فاكتفينا باسمه وعصره وما صحّ من نصوصه.</NoteBox>}
        {p.style.length>0&&<><div className="eyebrow" style={{marginTop:28}}>سمات أسلوبه</div><ul className="prose" style={{margin:0,paddingInlineStart:22}}>{p.style.map(s=><li key={s}>{s}</li>)}</ul></>}
        {feat.length>0&&<Section title="أبيات مختارة">{feat.map(f=><A key={f.id} to={`poem/${f.id}`} className="frame plain" ><div className="hv poem-font" style={{fontSize:'calc(21px*var(--scale))',lineHeight:2}}><span>{f.a}</span><span>{f.b}</span></div><div className="tiny muted" style={{marginTop:6}}>من «{mine.find(m=>m.id===f.id)?.title}»</div></A>).reduce<React.ReactNode[]>((a,x,i)=>[...a,i?<div key={'s'+i} style={{height:12}}/>:null,x],[])}</Section>}
        {daily.length>0&&!feat.length&&<Section title="أبيات مختارة">{daily.map(d=><div key={d.poem+d.i} className="frame plain" style={{marginBottom:12}}><div className="hv poem-font" style={{fontSize:21,lineHeight:2}}><span>{d.a}</span><span>{d.b}</span></div></div>)}</Section>}
        {p.count>0?<Section title={`قصائده في المكتبة (${arNum(p.count)})`} more={['تصفية متقدمة',`poems?poet=${id}`]}>
          <ul className="index">{(all?top:top.slice(0,15)).map(m=><PoemItem key={m.id} m={m}/>)}</ul>
          {top.length>15&&!all&&<button className="btn" style={{marginTop:16}} onClick={()=>setAll(true)}>عرض كل القصائد ({arNum(top.length)})</button>}
        </Section>:<Section title="النصوص"><NoteBox>{p.stub?'لم نجد لشعر هذا الشاعر نصوصًا في مصدر مفتوح يمكن التوثق منه، فاكتفينا بترجمته وبالإحالة إلى المصادر.':'لا نصوص له في هذا الإصدار.'}</NoteBox></Section>}
        {ak.length>0&&<Section title="من أخباره">{ak.map(a=><A key={a.id} to={`khabar/${a.id}`} className="irow" ><Quote size={16} className="gold"/><div className="grow"><div className="t">{a.title}</div><div className="s"><span>{cat.books.find(b=>b.id===a.book)?.title}</span><span>{a.grade}</span></div></div></A>)}</Section>}
      </div>
      <aside className="stack">
        {p.purposes.length>0&&<div className="frame plain"><div className="eyebrow">أغراضه</div><div className="chips">{p.purposes.map(x=><span key={x} className="chip">{x}</span>)}</div></div>}
        {meters.length>0&&<div className="frame plain"><div className="eyebrow">بحور شعره في المكتبة</div>
          {meters.slice(0,7).map(([m,n])=><A key={m} to={`poems?poet=${id}&meter=${m}`} className="row-flex small" ><span style={{width:70}}>{meterById(m)?.name}</span><div className="bar" style={{flex:1}}><i style={{width:`${n/meters[0][1]*100}%`}}/></div><span className="muted" style={{width:30,textAlign:'end'}}>{arNum(n)}</span></A>)}
          <p className="tiny muted" style={{marginTop:10}}>بحسب التقطيع الآلي للقصائد المضبوطة.</p></div>}
        <div className="frame plain"><div className="eyebrow">المصادر</div>
          <ul style={{listStyle:'none',padding:0,margin:0}} className="small">{p.links.map(([t,u])=><li key={u} style={{padding:'5px 0'}}><a href={u} target="_blank" rel="noreferrer" className="gold row-flex" style={{gap:6}}><ExternalLink size={13}/>{t}</a></li>)}
            {p.count>0&&<li style={{padding:'5px 0'}}>نصوص القصائد: ويكي مصدر، والمصدر مذكور في صفحة كل قصيدة.</li>}</ul>
          {src.data===true&&p.count>=480&&<p className="tiny muted" style={{marginTop:8}}>جُمع حتى نحو {arNum(500)} صفحة من شعره، فهذا ليس ديوانه كاملًا.</p>}
          {(p.filtered||p.excluded>0)&&<p className="tiny muted" style={{marginTop:8,display:'flex',gap:6}}><AlertTriangle size={13} style={{flex:'none',marginTop:3}}/>{p.filtered?'اخترنا من شعره ما يناسب منصة عامة، واستبعدنا قصائد في المجون والخمر.':''} {p.excluded?`استُبعد ${nPoems(p.excluded)} لهذا السبب أو لضعف النص.`:''}</p>}
        </div>
      </aside>
    </div>
  </div>;
}
export default function Poets({parts}:{parts:string[]}){return parts[0]==='poet'&&parts[1]?<Page id={parts[1]}/>:<List/>}
