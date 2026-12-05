import{useMemo,useState}from'react';
import{Bookmark,BookmarkCheck,Share2,BookOpenText,Lightbulb,Brain,ChevronLeft,Sparkles,Quote,PenLine}from'lucide-react';
import{cat,poem,poet,era,diedShort,img,ofDay,dateKey,khabar,todayLabel,hijriLabel,lessonOf,metas,FLAG,type Daily}from'../lib/data.ts';
import{useData,toggleVerse}from'../lib/store.ts';
import{dueCards,MASTERED}from'../lib/schema.ts';
import{arNum,verses as nVerses,poems as nPoems}from'../lib/arabic.ts';
import{shareImage}from'../lib/share.ts';
import{A,Section,toast,NamePanel,useTitle}from'../ui/kit.tsx';

function Hero({d}:{d:Daily}){
  const s=useData(x=>x.settings),saved=useData(x=>!!x.verses[`${d.poem}:${d.i}`]);
  const[open,setOpen]=useState(false);
  const p=poet(d.poet)!,m=poem(d.poem),e=era(p.era)!;
  const key=s.hero==='auto'?e.img:s.hero,cr=cat.credits[key];
  const share=async()=>{const r=await shareImage([[d.a,d.b]],p.name,'');if(r==='saved')toast('نُزّلت صورة البيت')};
  return<section className="hero" aria-label="بيت اليوم">
    {s.photos&&cr&&<img src={img(key)} srcSet={`${img(key,true)} 640w, ${img(key)} 1600w`} sizes="100vw" alt="" fetchPriority="high"/>}
    <div className="hero-in">
      <div className="when"><span><b>بيت اليوم</b></span><span>{todayLabel()}</span><span>{hijriLabel()}</span></div>
      <blockquote className="hero-verse hv" style={{margin:0}}><span>{d.a}</span><span>{d.b}</span></blockquote>
      <div className="hero-by"><A to={`poet/${p.id}`}>{p.name}</A>{m&&<span>من «{m.title}»</span>}<span>{e.name}</span></div>
      <div className="hero-act">
        <button className={`btn${saved?' on':''}`} onClick={()=>toast(toggleVerse(d)?'حُفظ البيت':'أُزيل البيت من المحفوظات')} aria-pressed={saved}>{saved?<BookmarkCheck/>:<Bookmark/>}{saved?'محفوظ':'احفظ البيت'}</button>
        <button className="btn" onClick={()=>void share()}><Share2/>شارك صورة</button>
        {m&&<A to={`poem/${d.poem}?v=${d.i+1}`} className="btn"><BookOpenText/>القصيدة كاملة</A>}
        <button className={`btn primary`} onClick={()=>setOpen(o=>!o)} aria-expanded={open}><Lightbulb/>{open?'إخفاء الشرح':'شرح البيت'}</button>
      </div>
      {open&&<div className="explain">
        <h4>المعنى</h4><p>{d.note.m}</p>
        {d.note.vo?.length?<><h4>المفردات</h4><p>{d.note.vo.map(([w,x],i)=><span key={i}><b style={{color:'var(--gold-l)',fontFamily:'var(--f-poem)'}}>{w}</b>: {x}{i<d.note.vo!.length-1?'، ':''}</span>)}</p></>:null}
        {d.note.b&&<><h4>البلاغة</h4><p>{d.note.b}</p></>}
        {d.note.c&&<><h4>المناسبة</h4><p>{d.note.c}</p></>}
        <p style={{marginTop:12,fontSize:12.5,opacity:.65,fontFamily:'var(--f-ui)'}}>شرح موجز من تحرير المنصة، وليس نقلًا عن شارح قديم. النص من {m?'مصدر القصيدة المذكور في صفحتها':'المصدر'}.</p>
      </div>}
    </div>
    {s.photos&&cr&&<a className="credit" href={cr.url} target="_blank" rel="noreferrer">الصورة: {cr.ar} · {cr.artist} · {cr.license}</a>}
  </section>;
}
function Today(){
  const prog=useData(d=>d.progress),memo=useData(d=>d.memo),days=useData(d=>d.days),goal=useData(d=>d.settings.goalDay);
  const last=Object.entries(prog).filter(([id,p])=>!p.done&&p.i>0&&poem(id)).sort((a,b)=>b[1].at-a[1].at)[0];
  const t=dateKey(),due=Object.values(memo).reduce((n,p)=>n+dueCards(p,t).length,0);
  const cards=Object.values(memo).flatMap(p=>Object.values(p.cards)),mastered=cards.filter(c=>c.box>=MASTERED).length;
  const today=days[t]?.memo??0;
  if(!last&&!cards.length)return null;
  const m=last&&poem(last[0]);
  return<div className="grid2" style={{marginTop:36}}>
    {m?<A to={`poem/${m.id}?v=${last![1].i+1}`} className="frame plain" >
      <div className="eyebrow">تابع القراءة</div>
      <div style={{font:'700 22px var(--f-poem)'}}>{m.title}</div>
      <div className="small muted" style={{margin:'4px 0 14px'}}>{m.poet.name} · وقفت عند البيت {arNum(last![1].i+1)} من {arNum(m.n)}</div>
      <div className="bar"><i style={{width:`${Math.round((last![1].i+1)/m.n*100)}%`}}/></div>
    </A>:<A to="poems" className="frame plain"><div className="eyebrow">ابدأ القراءة</div><div style={{font:'700 22px var(--f-poem)'}}>تصفّح القصائد</div><p className="small muted">ستجد هنا آخر قصيدة قرأتها.</p></A>}
    <A to="memo" className="frame plain">
      <div className="eyebrow">الحفظ والمراجعة</div>
      {cards.length?<><div style={{font:'700 22px var(--f-poem)'}}>{due?`${arNum(due)} للمراجعة اليوم`:'لا مراجعة مستحقة اليوم'}</div>
        <div className="small muted" style={{margin:'4px 0 14px'}}>أتقنت {nVerses(mastered)} من {arNum(cards.length)} · حفظت اليوم {arNum(today)} من هدفك {arNum(goal)}</div>
        <div className="bar"><i style={{width:`${Math.min(100,Math.round(today/Math.max(1,goal)*100))}%`}}/></div></>
        :<><div style={{font:'700 22px var(--f-poem)'}}>ابدأ حفظ قصيدة</div><p className="small muted">بيتان في اليوم يكفيان لبناء محفوظ متين.</p></>}
    </A>
  </div>;
}
export default function HomeScreen(){
  useTitle('');
  const d=ofDay(cat.daily);
  const favs=useData(x=>x.favs),saved=useData(x=>x.verses),interests=useData(x=>x.settings.interests);
  const poetsOk=cat.poets.filter(p=>p.count>=20&&!p.stub);
  const pod=ofDay(poetsOk,11,3);
  // الاقتراح يميل إلى ما يحبه القارئ: شعراء محفوظاته وعصوره المفضلة، وإلا فمن المختارات
  const suggest=useMemo(()=>{
    const fp=new Set(Object.values(favs).filter(f=>f.kind==='poet').map(f=>f.id));
    const fe=new Set(interests);
    const pool=metas.filter(m=>m.n>=6&&m.n<=40&&m.ease<3&&!(m.flags&FLAG.partial)&&(fp.size||fe.size?fp.has(m.poet.id)||fe.has(m.poet.era):m.flags&FLAG.featured));
    return pool.length?ofDay(pool,13,5):ofDay(metas.filter(m=>m.flags&FLAG.featured),13,5);
  },[favs,interests]);
  const picks=useMemo(()=>{const f=cat.featured.filter(x=>poem(x.id)&&x.id!==d.poem);const s=(Math.abs(Math.floor(Date.now()/864e5))*5)%f.length;return[...f.slice(s),...f.slice(0,s)].slice(0,6)},[d.poem]);
  const kh=ofDay(cat.akhbar.filter(a=>a.kind!=='نثر'),5,1),prose=ofDay(cat.akhbar.filter(a=>a.kind==='نثر'||a.kind==='بلغاء'),3,2);
  const fa=ofDay(cat.fawaid,5),faL=lessonOf(fa[2]);
  const recent=Object.values(saved).sort((a,b)=>b.at-a.at).slice(0,3);
  return<>
    <Hero d={d}/>
    <div className="page" style={{paddingTop:0}}>
      <Today/>
      <Section title="رحلة عبر العصور" more={['الخط الزمني','eras']}>
        <div className="eraband">{cat.eras.map((e,i)=><A key={e.id} to={`era/${e.id}`}><img src={img(e.img,true)} alt="" loading="lazy"/><div className="in"><div className="k">{arNum(i+1)} · {e.years}</div><h3>{e.name}</h3><p>{e.short}</p></div></A>)}</div>
      </Section>
      <div className="grid2 section">
        <div>
          <div className="eyebrow">شاعر اليوم</div>
          <A to={`poet/${pod.id}`} className="row-flex" ><NamePanel name={pod.name} sm/><div style={{flex:1}}><div style={{font:'700 26px var(--f-poem)'}}>{pod.name}</div><div className="small muted">{[pod.title,era(pod.era)?.name,diedShort(pod)].filter(Boolean).join(' · ')}</div></div></A>
          <p className="prose" style={{marginTop:14,fontSize:16.5,color:'var(--ink2)'}}>{pod.rank||pod.life}</p>
          <div className="row-flex" style={{marginTop:14}}><A to={`poet/${pod.id}`} className="btn sm">صفحة الشاعر<ChevronLeft/></A><span className="small muted">{nPoems(pod.count)} في المكتبة</span></div>
        </div>
        <div>
          <div className="eyebrow">قصيدة مقترحة لك</div>
          <A to={`poem/${suggest.id}`} className="frame plain" >
            <div style={{font:'700 24px var(--f-poem)'}}>{suggest.title}</div>
            <div className="small muted" style={{marginTop:4}}>{suggest.poet.name} · {nVerses(suggest.n)}{suggest.purpose?` · ${suggest.purpose}`:''}</div>
            <div className="row-flex small gold" style={{marginTop:14}}><Sparkles size={15}/>{Object.keys(favs).length||interests.length?'مختارة مما تحب':'من مختارات المنصة'} · تتجدد كل يوم</div>
          </A>
        </div>
      </div>
      <Section title="من عيون الشعر" more={['كل القصائد','poems?sort=featured']}>
        <ul className="index">{picks.map((f,i)=>{const m=poem(f.id)!;return<li key={f.id}><A to={`poem/${m.id}`} className="irow"><span className="num">{arNum(i+1)}</span><div className="grow"><div className="t">{m.title}</div><div className="lead2 clip">{f.a} … {f.b}</div><div className="s"><span>{m.poet.name}</span><span>{era(m.poet.era)?.name}</span></div></div><div className="end">{nVerses(m.n)}</div></A></li>})}</ul>
      </Section>
      <div className="grid2 section">
        <div>
          <div className="eyebrow">من مجالس الأدب</div>
          <A to={`khabar/${kh.id}`} className="frame plain" >
            <div className="row-flex" style={{justifyContent:'space-between'}}><span style={{font:'700 22px var(--f-poem)'}}>{kh.title}</span><span className={`tag ${kh.grade==='ثابت'?'ok':kh.grade==='مختلف'?'warn':''}`}>{kh.grade}</span></div>
            <p className="prose" style={{fontSize:16,marginTop:10,color:'var(--ink2)',display:'-webkit-box',WebkitLineClamp:4,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{kh.text.join(' ')}</p>
            <div className="small muted" style={{marginTop:10}}>{cat.books.find(b=>b.id===kh.book)?.title}</div>
          </A>
        </div>
        <div>
          <div className="eyebrow">فائدة لغوية</div>
          <div className="frame plain">
            <div className="row-flex"><Quote size={18} className="gold"/><span style={{font:'700 22px var(--f-poem)'}}>{fa[0]}</span></div>
            <p className="prose" style={{fontSize:16.5,marginTop:10}}>{fa[1]}</p>
            {faL&&<A to={`lesson/${faL.lesson.id}`} className="more small gold" >من درس «{faL.lesson.title}» <ChevronLeft size={13} style={{verticalAlign:'middle'}}/></A>}
          </div>
        </div>
      </div>
      {prose&&prose.id!==kh.id&&<Section title="من النثر الفني" more={['المجالس كلها','majalis']}>
        <A to={`khabar/${prose.id}`} className="row-flex" >
          <div style={{flex:1}}><div style={{font:'700 22px var(--f-poem)'}}>{prose.title}</div><p className="prose" style={{fontSize:17,marginTop:6,color:'var(--ink2)',display:'-webkit-box',WebkitLineClamp:3,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{khabar(prose.id)!.text.join(' ')}</p></div>
        </A>
      </Section>}
      <Section title="آخر ما حفظت" more={recent.length?['محفوظاتي','saved']:undefined}>
        {recent.length?<ul className="index">{recent.map(v=>{const m=poem(v.poem);return<li key={v.poem+v.i}><A to={`poem/${v.poem}?v=${v.i+1}`} className="irow"><Bookmark size={16} className="gold"/><div className="grow"><div className="lead2" style={{marginTop:0}}>{v.a} … {v.b}</div><div className="s">{m&&<><span>{m.poet.name}</span><span>{m.title}</span></>}</div></div></A></li>})}</ul>
          :<p className="muted small">حين تحفظ بيتًا أو قصيدة يظهر هنا. اضغط على أي بيت في القارئ لتحفظه.</p>}
      </Section>
      <div className="grid3 section">
        <A to="memo" className="tile"><div className="ic"><Brain/></div><h3>احفظ الشعر</h3><p>مراجعة متباعدة تذكّرك بالبيت قبل أن تنساه.</p></A>
        <A to="ink" className="tile"><div className="ic"><PenLine/></div><h3>محبرتي</h3><p>اكتب قصيدتك على شطرين، وقطّعها، وابحث عن قوافيها.</p></A>
        <A to="academy" className="tile"><div className="ic"><Lightbulb/></div><h3>الأكاديمية</h3><p>العروض والقافية والبلاغة والنقد، مع تمارين.</p></A>
      </div>
      <div style={{marginTop:40}}/>
    </div>
  </>;
}
