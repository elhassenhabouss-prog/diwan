import{useMemo,useState,useCallback,useEffect}from'react';
import{CheckCircle2,Circle,ChevronLeft,ChevronRight,Music4,Target,RotateCw,Check,X}from'lucide-react';
import{cat,lessonOf,metas,poem,poemText,khabar,FLAG,type Quiz,type Block}from'../lib/data.ts';
import{arNum,poems as nPoems}from'../lib/arabic.ts';
import{METERS,meterById,scanHemistich,symbols,FOOT_NAMES,type MeterDef}from'../lib/arud.ts';
import{useData,put,get}from'../lib/store.ts';
import{A,Crumbs,Section,PoemItem,ErrorBox,Loading,NoteBox,FavBtn,toast,useTitle}from'../ui/kit.tsx';

const sym=symbols;
function Hub(){
  useTitle('الأكاديمية');
  const done=useData(d=>d.lessons);
  return<div className="page">
    <div className="eyebrow">الأكاديمية</div>
    <h1 className="title">مجلس العلم</h1>
    <p className="lead">دروس قصيرة في علوم الشعر العربي، يتبع كل درس اختبار يسير. الشواهد مأخوذة من نصوص المكتبة الموثقة، والقواعد من المصطلح المستقر في كتب العروض والبلاغة.</p>
    <div className="grid2" style={{marginTop:30}}>
      {cat.tracks.map(t=>{const n=t.lessons.filter(l=>done[l.id]).length;return<div key={t.id} className="frame plain">
        <div className="row-flex" style={{justifyContent:'space-between'}}><h2 style={{font:'700 25px var(--f-poem)'}}>{t.name}</h2><span className="small muted">{arNum(n)} / {arNum(t.lessons.length)}</span></div>
        <p className="small muted" style={{margin:'4px 0 12px'}}>{t.desc}</p>
        <div className="bar" style={{marginBottom:10}}><i style={{width:`${n/t.lessons.length*100}%`}}/></div>
        <ol className="index">{t.lessons.map((l,i)=><li key={l.id}><A to={`lesson/${l.id}`} className="irow" >{done[l.id]?<CheckCircle2 size={18} className="gold"/>:<Circle size={18} style={{opacity:.35}}/>}<div className="grow"><div style={{fontSize:15.5}}>{arNum(i+1)}. {l.title}</div></div>{done[l.id]&&<span className="tiny muted">{arNum(done[l.id].best)}/{arNum(done[l.id].total)}</span>}</A></li>)}</ol>
        {t.id==='arud'&&<div className="row-flex" style={{marginTop:14}}><A to="meters" className="btn sm"><Music4/>البحور الستة عشر</A><A to="train" className="btn sm"><Target/>تمرين تمييز البحور</A></div>}
      </div>})}
    </div>
  </div>;
}
function Body({b}:{b:Block}){
  if(b.h)return<h3 style={{font:'700 22px var(--f-poem)',margin:'26px 0 8px'}}>{b.h}</h3>;
  if(b.p)return<p className="prose" style={{marginTop:12}}>{b.p}</p>;
  if(b.l)return<ul className="prose" style={{margin:'12px 0 0',paddingInlineStart:24}}>{b.l.map((x,i)=><li key={i}>{x}</li>)}</ul>;
  if(b.v){const m=poem(b.v.poem);return<A to={`poem/${b.v.poem}?v=${b.v.i+1}`} className="frame plain" ><div className="hv c poem-font" style={{fontSize:'calc(21px*var(--scale))',lineHeight:2,}}><span>{b.v.a}</span><span>{b.v.b}</span></div>{m&&<div className="tiny muted" style={{textAlign:'center',marginTop:6}}>{m.poet.name}، «{m.title}»</div>}</A>}
  if(b.a){const k=khabar(b.a);return k?<A to={`khabar/${k.id}`} className="note" ><div><b>{k.title}: </b>{k.text.join(' ').slice(0,220)}…</div></A>:null}
  return null;
}
export function QuizBox({items,onDone}:{items:Quiz[];onDone:(score:number)=>void}){
  const[ans,setAns]=useState<(number|null)[]>(()=>items.map(()=>null));
  const all=ans.every(a=>a!==null),score=ans.filter((a,i)=>a===items[i].a).length;
  useEffect(()=>{if(all)onDone(score)},[all]);// eslint-disable-line react-hooks/exhaustive-deps
  return<div className="stack">
    {items.map((q,i)=><div key={i} style={{marginTop:i?26:0}}>
      <p style={{fontWeight:500,marginBottom:10}}>{arNum(i+1)}. {q.t}</p>
      <div className="opts" style={{marginInline:0}}>{q.o.map((o,k)=>{const picked=ans[i]!==null;const cls=picked?(k===q.a?' ok':ans[i]===k?' no':''):'';return<button key={k} className={`opt ui${cls}`} disabled={picked} onClick={()=>setAns(a=>a.map((x,j)=>j===i?k:x))}>{o}</button>})}</div>
      {ans[i]!==null&&<p className="small" style={{marginTop:8,color:ans[i]===q.a?'var(--ok)':'var(--bad)'}}>{ans[i]===q.a?'إجابة صحيحة. ':'ليست هذه. '}<span className="muted">{q.why}</span></p>}
    </div>)}
    {all&&<div className="row-flex" style={{marginTop:22}}><b style={{font:'700 22px var(--f-poem)'}}>النتيجة: {arNum(score)} من {arNum(items.length)}</b><button className="btn sm" onClick={()=>setAns(items.map(()=>null))}><RotateCw/>أعد الاختبار</button></div>}
  </div>;
}
function LessonPage({id}:{id:string}){
  const r=lessonOf(id);useTitle(r?.lesson.title??'');
  const onDone=useCallback((s:number)=>{if(!r)return;const p=get().lessons[id];put('lessons',id,{best:Math.max(s,p?.best??0),total:r.lesson.quiz?.length??0,at:Date.now()});toast('سُجّل الدرس في تقدّمك')},[id,r]);
  if(!r)return<div className="page"><ErrorBox error={new Error('الدرس غير موجود.')}/></div>;
  const{track:t,lesson:l,next,prev}=r;
  return<div className="page narrow">
    <Crumbs items={[['الأكاديمية','academy'],[t.name,'academy'],[l.title]]}/>
    <div className="row-flex" style={{justifyContent:'space-between',alignItems:'flex-start'}}><h1 className="title">{l.title}</h1><FavBtn kind="lesson" id={l.id}/></div>
    <div style={{marginTop:14}}>{l.body.map((b,i)=><Body key={i} b={b}/>)}</div>
    {l.quiz?.length?<Section title="اختبر فهمك"><QuizBox key={id} items={l.quiz} onDone={onDone}/></Section>:<div style={{marginTop:24}}><button className="btn" onClick={()=>onDone(0)}><Check/>أتممت الدرس</button></div>}
    <div className="row-flex" style={{justifyContent:'space-between',marginTop:40}}>
      {prev?<A to={`lesson/${prev.id}`} className="btn"><ChevronRight/>{prev.title}</A>:<span/>}
      {next?<A to={`lesson/${next.id}`} className="btn primary">{next.title}<ChevronLeft/></A>:<A to="academy" className="btn">عودة إلى الأكاديمية</A>}
    </div>
  </div>;
}
const counts=()=>{const c=new Map<string,number>();metas.forEach(m=>{if(m.meter)c.set(m.meter,(c.get(m.meter)||0)+1)});return c};
function Meters(){
  useTitle('البحور الشعرية');
  const c=useMemo(counts,[]);
  return<div className="page">
    <Crumbs items={[['الأكاديمية','academy'],['البحور']]}/>
    <h1 className="title">البحور الستة عشر</h1>
    <p className="lead">خمسة عشر بحرًا وضعها الخليل بن أحمد، وزاد الأخفش المتدارك. لكل بحر صفحة فيها تفعيلاته وصوره ومفتاحه وشواهده من المكتبة.</p>
    <ul className="index" style={{marginTop:24}}>{METERS.map((m,i)=><li key={m.id}><A to={`meter/${m.id}`} className="irow"><span className="num">{arNum(i+1)}</span><div className="grow"><div className="t">{m.name}</div><div className="s" style={{fontFamily:'var(--f-poem)',fontSize:15}}>{m.feet}</div></div><div className="end">{c.get(m.id)?nPoems(c.get(m.id)!):'لا شواهد'}</div></A></li>)}</ul>
    <div style={{marginTop:24}}><A to="train" className="btn primary"><Target/>تمرين: ميّز البحر من البيت</A></div>
  </div>;
}
function Forms({m}:{m:MeterDef}){
  const full=Math.max(...m.lines.map(l=>l.length));
  return<div className="stack">{m.lines.map((l,i)=><div key={i} className="frame plain" style={{padding:'16px 18px'}}>
    <div className="small gold" style={{marginBottom:10}}>{l.length<full?'المجزوء (صورة أقصر)':m.lines.length>1&&i>0?`صورة أخرى للتام`:'التام'} · {arNum(l.length)} تفعيلات في الشطر</div>
    <div className="row-flex" style={{alignItems:'stretch',gap:6}}>{l.map((pos,k)=><div key={k} style={{flex:1,minWidth:80,border:'1px solid var(--line2)',padding:'8px 6px',textAlign:'center'}}>
      <div className="poem-font" style={{fontSize:17}}>{FOOT_NAMES[pos[0]]}</div><div className="tiny" style={{direction:'ltr',color:'var(--gold-ink)',letterSpacing:1}}>{sym(pos[0])}</div>
      {pos.length>1&&<div className="tiny muted" style={{marginTop:4,lineHeight:1.6}}>وتجوز: {pos.slice(1).map(p=>FOOT_NAMES[p]||sym(p)).join('، ')}</div>}
    </div>)}</div>
  </div>)}<p className="tiny muted">الصور المعروضة هي ما يطبّقه محرّك التقطيع في المنصة، مأخوذة من الزحافات والعلل المشهورة، وقد تفوتها صور نادرة.</p></div>;
}
function MeterPage({id}:{id:string}){
  const m=meterById(id);useTitle(m?`بحر ${m.name}`:'');
  const list=useMemo(()=>metas.filter(x=>x.meter===id).sort((a,b)=>+!!(b.flags&(FLAG.featured|FLAG.muallaqa))-+!!(a.flags&(FLAG.featured|FLAG.muallaqa))||b.share-a.share),[id]);
  const ex=useMemo(()=>[...cat.daily.filter(d=>poem(d.poem)?.meter===id).map(d=>({id:d.poem,a:d.a,b:d.b})),...cat.featured.filter(f=>poem(f.id)?.meter===id)].filter(x=>m&&scanHemistich(x.a,m)).slice(0,3),[id,m]);
  if(!m)return<div className="page"><ErrorBox error={new Error('البحر غير موجود.')}/></div>;
  const[ka,kb]=m.key.split('**').map(s=>s.trim());
  return<div className="page">
    <Crumbs items={[['الأكاديمية','academy'],['البحور','meters'],[m.name]]}/>
    <div className="eyebrow">بحر</div><h1 className="title">{m.name}</h1>
    <p className="poem-font" style={{fontSize:24,color:'var(--gold-ink)',marginTop:8}}>{m.feet}</p>
    <div className="split" style={{marginTop:30}}>
      <div>
        <div className="eyebrow">مفتاح البحر</div>
        <div className="frame plain"><div className="hv c poem-font" style={{fontSize:'calc(22px*var(--scale))',lineHeight:2,}}><span>{ka}</span><span>{kb}</span></div>
          <p className="tiny muted" style={{textAlign:'center',marginTop:8}}>من الأبيات التعليمية المتداولة في حفظ البحور: صدره يذكر البحر، وعجزه تفعيلاته.</p></div>
        <Section title="صور البحر وتفعيلاته"><Forms m={m}/></Section>
        <Section title="شواهد مقطّعة">
          {ex.length?ex.map((x,i)=>{const p=poem(x.id)!;return<div key={i} className="frame plain" style={{marginBottom:14}}>
            <div className="hv poem-font" style={{fontSize:'calc(20px*var(--scale))',lineHeight:2}}><span>{x.a}</span><span>{x.b}</span></div>
            <div className="tiny muted" style={{margin:'4px 0 12px'}}><A to={`poem/${x.id}`} className="gold">{p.poet.name}، «{p.title}»</A></div>
            {[x.a,x.b].map((h,k)=>{const r=scanHemistich(h,m);return r?<div key={k} className="feet" style={{marginTop:8}}>{r.feet.map((f,j)=><div className="foot" key={j}><span className="ft">{f.text}</span><span className="fp">{sym(f.pat)}</span><span className="fn">{f.name}</span></div>)}</div>:<p key={k} className="tiny muted">لم يطّرد هذا الشطر آليًا.</p>})}
          </div>}):<NoteBox>لا شاهد مضبوطًا لهذا البحر في المختارات بعد.</NoteBox>}
          <p className="tiny muted">التقطيع آلي على النص المضبوط، فقد يخالف في مواضع ما يقطّعه العروضي بالسماع.</p>
        </Section>
        <Section title={`قصائد من هذا البحر (${arNum(list.length)})`} more={list.length>10?['الكل',`poems?meter=${id}`]:undefined}>
          {list.length?<ul className="index">{list.slice(0,10).map(x=><PoemItem key={x.id} m={x}/>)}</ul>:<NoteBox>لم يُرصد بالتقطيع الآلي أي قصيدة من هذا البحر في المكتبة. {['muqtadab','mudari','mujtath','hazaj','madid'].includes(id)?'وهو من البحور القليلة الاستعمال في الشعر القديم.':''}</NoteBox>}
        </Section>
      </div>
      <aside className="frame plain">
        <div className="eyebrow">في المكتبة</div>
        <div className="stat"><b>{arNum(list.length)}</b><span>قصيدة حُسبت من هذا البحر</span></div>
        <div className="stat" style={{marginTop:14}}><b>{arNum(list.reduce((s,x)=>s+x.n,0))}</b><span>بيتًا</span></div>
        <A to={`train?m=${id}`} className="btn primary" style={{marginTop:18,width:'100%'}}><Target/>تمرّن على هذا البحر</A>
        <A to="lesson/arud-zihaf" className="btn" style={{marginTop:8,width:'100%'}}>درس الزحافات والعلل</A>
      </aside>
    </div>
  </div>;
}
interface Q{a:string;b:string;id:string;i:number;opts:string[];ans:string}
async function makeQ(focus:string|null):Promise<Q>{
  const pool=metas.filter(m=>m.meter&&m.share>=.9&&m.tested>=8&&(!focus||m.meter===focus));
  for(let tries=0;tries<12;tries++){
    const m=pool[Math.floor(Math.random()*pool.length)],t=await poemText(m.id),i=Math.floor(Math.random()*t.v.length),v=t.v[i],def=meterById(m.meter)!;
    if(!v[1]||!scanHemistich(v[0],def)||!scanHemistich(v[1],def))continue;
    const common=['tawil','kamil','wafir','basit','khafif','ramal','rajaz','sari','mutaqarib','munsarih'].filter(x=>x!==m.meter).sort(()=>Math.random()-.5).slice(0,3);
    return{a:v[0],b:v[1],id:m.id,i,ans:m.meter!,opts:[m.meter!,...common].sort(()=>Math.random()-.5)};
  }
  throw new Error('تعذّر اختيار بيت مناسب للتمرين، أعد المحاولة.');
}
function Train(){
  useTitle('تمرين البحور');
  const focus=new URLSearchParams(location.hash.split('?')[1]||'').get('m');
  const[q,setQ]=useState<Q|null>(null);const[err,setErr]=useState<unknown>(null);const[pick,setPick]=useState<string|null>(null);const[score,setScore]=useState([0,0]);
  const next=useCallback(()=>{setQ(null);setPick(null);setErr(null);makeQ(focus).then(setQ,setErr)},[focus]);
  useEffect(()=>{next()},[next]);
  const def=q&&meterById(q.ans);
  return<div className="page narrow">
    <Crumbs items={[['الأكاديمية','academy'],['البحور','meters'],['تمرين']]}/>
    <div className="row-flex" style={{justifyContent:'space-between'}}><h1 className="title">ميّز البحر</h1><span className="tag gold">{arNum(score[0])} / {arNum(score[1])}</span></div>
    <p className="lead">بيت حقيقي من المكتبة. قطّعه في ذهنك ثم اختر بحره. لا يُختار إلا بيت اطّرد بحره آليًا على شطريه.</p>
    {err?<ErrorBox error={err} retry={next}/>:!q?<Loading label="جارٍ اختيار بيت…"/>:<div className="card-memo" style={{marginTop:24}}>
      <div className="frame"><div className="vv"><span>{q.a}</span><span>{q.b}</span></div></div>
      <div className="opts" style={{marginTop:20}}>{q.opts.map(o=>{const cls=pick?(o===q.ans?' ok':pick===o?' no':''):'';return<button key={o} className={`opt ui${cls}`} disabled={!!pick} onClick={()=>{setPick(o);setScore(s=>[s[0]+(o===q.ans?1:0),s[1]+1])}}>{meterById(o)?.name}</button>})}</div>
      {pick&&def&&<div style={{marginTop:20,textAlign:'start'}}>
        <p style={{color:pick===q.ans?'var(--ok)':'var(--bad)',fontWeight:500,marginBottom:10}}>{pick===q.ans?<><Check size={16} style={{verticalAlign:'middle'}}/> أصبت، البحر {def.name}</>:<><X size={16} style={{verticalAlign:'middle'}}/> البحر {def.name}</>}</p>
        {[q.a,q.b].map((h,k)=>{const r=scanHemistich(h,def);return r&&<div key={k} className="feet" style={{marginTop:8}}>{r.feet.map((f,j)=><div className="foot" key={j}><span className="ft">{f.text}</span><span className="fp">{sym(f.pat)}</span><span className="fn">{f.name}</span></div>)}</div>})}
        <div className="row-flex" style={{marginTop:18}}><button className="btn primary" onClick={next}>بيت آخر<ChevronLeft/></button><A to={`poem/${q.id}?v=${q.i+1}`} className="btn">افتح القصيدة</A><A to={`meter/${q.ans}`} className="btn ghost">صفحة {def.name}</A></div>
      </div>}
    </div>}
    <p className="tiny muted" style={{marginTop:28}}>الحكم بالبحر هنا آلي على النص المضبوط من المصدر{focus?`، والتمرين مقصور على ${meterById(focus)?.name}`:''}.</p>
  </div>;
}
export default function Academy({parts}:{parts:string[]}){
  const[k,a]=parts;
  if(k==='lesson'&&a)return<LessonPage id={a}/>;
  if(k==='meters')return<Meters/>;
  if(k==='meter'&&a)return<MeterPage id={a}/>;
  if(k==='train')return<Train/>;
  return<Hub/>;
}
