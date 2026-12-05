import{useMemo}from'react';
import{Landmark,Users,ScrollText,MessagesSquare,BookOpen,GraduationCap,Music4,Brain,BookA,Search}from'lucide-react';
import{cat,era as eraOf,img,metas,book,FLAG,diedShort}from'../lib/data.ts';
import{arNum,poems as nPoems}from'../lib/arabic.ts';
import{METERS}from'../lib/arud.ts';
import{A,Crumbs,Section,PoemItem,NamePanel,NoteBox,ErrorBox,useTitle}from'../ui/kit.tsx';
import{go}from'../lib/router.ts';

function Hub(){
  useTitle('استكشف');
  const purposes=useMemo(()=>{const c=new Map<string,number>();metas.forEach(m=>{if(m.purpose)c.set(m.purpose,(c.get(m.purpose)||0)+1)});return[...c].sort((a,b)=>b[1]-a[1])},[]);
  const meters=useMemo(()=>{const c=new Map<string,number>();metas.forEach(m=>{if(m.meter)c.set(m.meter,(c.get(m.meter)||0)+1)});return METERS.filter(x=>c.get(x.id)).map(x=>[x,c.get(x.id)!] as const)},[]);
  const T=(to:string,Icon:typeof Landmark,t:string,p:string)=><A to={to} className="tile"><div className="ic"><Icon/></div><h3>{t}</h3><p>{p}</p></A>;
  return<div className="page">
    <div className="eyebrow">استكشف</div>
    <h1 className="title">أبواب المكتبة</h1>
    <button className="searchbox" style={{display:'flex',maxWidth:'none',marginTop:22,height:48}} onClick={()=>go('search')}><Search size={18}/>ابحث في الأبيات والشعراء والكتب والمعجم…</button>
    <div className="grid3" style={{marginTop:28}}>
      {T('eras',Landmark,'العصور الأدبية','من الجاهلية إلى شنقيط: سمات كل عصر وأعلامه.')}
      {T('poets',Users,'الشعراء',`${arNum(cat.poets.length)} ترجمة موثقة، ودواوين مختارة.`)}
      {T('poems',ScrollText,'القصائد والدواوين',`${arNum(cat.stats.poems)} قصيدة، تُصفّى بالبحر والروي والغرض.`)}
      {T('majalis',MessagesSquare,'مجالس الأدب','أخبار ونوادر ومفاضلات من كتب الأدب، بدرجة كل رواية.')}
      {T('books',BookOpen,'كتب التراث','أمهات كتب الأدب، يُقرأ بعضها كاملًا داخل التطبيق.')}
      {T('academy',GraduationCap,'الأكاديمية','العروض والقافية والبلاغة والنقد، مع اختبارات.')}
      {T('meters',Music4,'البحور الستة عشر','تفعيلات كل بحر وصوره وشواهده.')}
      {T('memo',Brain,'الحفظ','خطة يومية ومراجعة متباعدة.')}
      {T('lexicon',BookA,'المعجم الأدبي','مختار الصحاح كاملًا، وذخيرتك اللغوية.')}
    </div>
    <Section title="الأغراض الشعرية">
      <div className="chips">{purposes.map(([p,n])=><A key={p} to={`poems?purpose=${encodeURIComponent(p)}`} className="chip">{p}<span className="muted">{arNum(n)}</span></A>)}</div>
      <p className="small muted" style={{marginTop:12}}>الغرض مثبت للقصائد المختارة فقط، وما لم يُثبت له غرض لا يُنسب إليه شيء.</p>
    </Section>
    <Section title="البحور" more={['صفحات البحور','meters']}>
      <div className="chips">{meters.map(([m,n])=><A key={m.id} to={`poems?meter=${m.id}`} className="chip">{m.name}<span className="muted">{arNum(n)}</span></A>)}</div>
    </Section>
  </div>;
}
function Eras(){
  useTitle('العصور الأدبية');
  return<div className="page">
    <Crumbs items={[['استكشف','explore'],['العصور الأدبية']]}/>
    <div className="head"><div><h1 className="title">العصور الأدبية</h1><p className="lead">رحلة القصيدة العربية من أسواق الجاهلية إلى محاضر شنقيط. اختر عصرًا لتقرأ تعريفه وسماته وأعلامه ونصوصه.</p></div></div>
    <nav className="timeline" aria-label="الخط الزمني">{cat.eras.map(e=><A key={e.id} to={`era/${e.id}`}><b>{e.name.replace(/^(العصر|الأدب) /,'')}</b>{e.years}</A>)}</nav>
    <ol className="index" style={{marginTop:30}}>
      {cat.eras.map((e,i)=>{const poets=cat.poets.filter(p=>p.era===e.id);const n=poets.reduce((s,p)=>s+p.count,0);return<li key={e.id}><A to={`era/${e.id}`} className="irow" >
        <img src={img(e.img,true)} alt="" loading="lazy" style={{width:120,height:80,objectFit:'cover',flex:'none',filter:'saturate(.8)'}}/>
        <div className="grow"><div className="s" style={{marginTop:0}}><span className="gold">{arNum(i+1)}</span><span>{e.span}</span><span>{e.years}</span></div><div className="t">{e.name}</div><div className="small muted">{e.short}</div></div>
        <div className="end" style={{flexDirection:'column',alignItems:'flex-end',gap:2}}><span>{arNum(poets.length)} شاعرًا</span><span>{nPoems(n)}</span></div>
      </A></li>})}
    </ol>
  </div>;
}
function EraPage({id}:{id:string}){
  const e=eraOf(id);useTitle(e?.name??'');
  const poets=useMemo(()=>cat.poets.filter(p=>p.era===id),[id]);
  const sel=useMemo(()=>metas.filter(m=>m.poet.era===id&&(m.flags&(FLAG.featured|FLAG.muallaqa))).slice(0,10),[id]);
  if(!e)return<div className="page"><ErrorBox error={new Error('العصر غير موجود.')}/></div>;
  const i=cat.eras.indexOf(e),cr=cat.credits[e.img],next=cat.eras[i+1],prev=cat.eras[i-1];
  return<>
    <section className="hero" style={{minHeight:'min(56vh,480px)'}}>
      <img src={img(e.img)} srcSet={`${img(e.img,true)} 640w, ${img(e.img)} 1600w`} sizes="100vw" alt=""/>
      <div className="hero-in">
        <div className="crumbs" style={{color:'rgba(242,233,216,.7)'}}><A to="eras">العصور الأدبية</A></div>
        <div className="when"><b>{e.span}</b><span>{e.years}</span></div>
        <h1 style={{font:'700 clamp(34px,5vw,56px)/1.25 var(--f-poem)',color:'#FBF6EC'}}>{e.name}</h1>
        <p style={{font:'400 19px/1.9 var(--f-read)',color:'rgba(242,233,216,.85)',maxWidth:640,marginTop:10}}>{e.short}</p>
      </div>
      {cr&&<a className="credit" href={cr.url} target="_blank" rel="noreferrer">الصورة: {cr.ar} · {cr.artist} · {cr.license}</a>}
    </section>
    <div className="page">
      <nav className="timeline" aria-label="الخط الزمني">{cat.eras.map(x=><A key={x.id} to={`era/${x.id}`} className={x.id===id?'on':''}><b>{x.name.replace(/^(العصر|الأدب) /,'')}</b>{x.years}</A>)}</nav>
      <div className="split" style={{marginTop:36}}>
        <div>
          <div className="eyebrow">تعريف</div>
          <div className="prose">{e.intro.map((p,k)=><p key={k}>{p}</p>)}</div>
          {e.note&&<div style={{marginTop:20}}><NoteBox warn><b>قضية علمية: </b>{e.note}</NoteBox></div>}
          <Section title="السمات الفنية"><ul className="prose" style={{paddingInlineStart:22,margin:0}}>{e.traits.map((t,k)=><li key={k}>{t}</li>)}</ul></Section>
          <Section title="المدارس والاتجاهات"><dl className="dl" style={{margin:0}}>{e.schools.map(([a,b])=><div key={a} style={{padding:'12px 0',borderBottom:'1px solid var(--line)'}}><dt style={{font:'700 19px var(--f-poem)'}}>{a}</dt><dd className="prose" style={{margin:0,fontSize:16.5,color:'var(--ink2)'}}>{b}</dd></div>)}</dl></Section>
          <Section title="أحداث وسياقات"><dl className="dl" style={{margin:0}}>{e.events.map(([a,b])=><div key={a} style={{padding:'12px 0',borderBottom:'1px solid var(--line)'}}><dt style={{font:'700 19px var(--f-poem)'}}>{a}</dt><dd className="prose" style={{margin:0,fontSize:16.5,color:'var(--ink2)'}}>{b}</dd></div>)}</dl></Section>
          {sel.length>0&&<Section title="مختارات من العصر" more={['كل قصائده',`poems?era=${id}`]}><ul className="index">{sel.map(m=><PoemItem key={m.id} m={m}/>)}</ul></Section>}
        </div>
        <aside className="stack" style={{position:'sticky',top:'calc(var(--top) + 20px)'}}>
          <div className="frame plain">
            <div className="eyebrow">الأغراض البارزة</div>
            <div className="chips">{e.purposes.map(p=><A key={p} to={`poems?era=${id}&purpose=${encodeURIComponent(p)}`} className="chip">{p}</A>)}</div>
            <div className="eyebrow" style={{marginTop:22}}>كتب العصر</div>
            <ul style={{listStyle:'none',padding:0,margin:0}}>{e.books.map(b=>{const k=book(b);return k&&<li key={b} style={{padding:'6px 0'}}><A to={`book/${b}`} className="gold" >{k.title}</A><div className="tiny muted">{k.author}</div></li>})}</ul>
          </div>
        </aside>
      </div>
      <Section title={`شعراء ${e.name.replace(/^العصر /,'العصر ')}`} more={['كل الشعراء',`poets?era=${id}`]}>
        <div className="grid3">{poets.map(p=><A key={p.id} to={`poet/${p.id}`} className="row-flex" ><NamePanel name={p.name} sm/><div><div style={{font:'700 19px var(--f-poem)'}}>{p.name}</div><div className="tiny muted">{p.count?nPoems(p.count):'ترجمة فقط'}{p.died?` · ${diedShort(p)}`:''}</div></div></A>)}</div>
        {id==='shinqiti'&&<div style={{marginTop:18}}><NoteBox warn>نصوص الأدب الشنقيطي في هذا الإصدار قليلة عمدًا: لم نجد لأكثرها مصدرًا مفتوحًا يمكن التوثق منه، فاكتفينا بالتراجم وما صحّ مصدره من النصوص.</NoteBox></div>}
      </Section>
      <div className="row-flex section" style={{justifyContent:'space-between'}}>
        {prev?<A to={`era/${prev.id}`} className="btn">→ {prev.name}</A>:<span/>}
        {next&&<A to={`era/${next.id}`} className="btn">{next.name} ←</A>}
      </div>
    </div>
  </>;
}
export default function Explore({parts}:{parts:string[]}){
  if(parts[0]==='eras')return<Eras/>;
  if(parts[0]==='era')return<EraPage id={parts[1]}/>;
  return<Hub/>;
}
