// الحفظ: خطة يومية، ومراجعة متباعدة، وتمارين إخفاء وترتيب وإكمال
import{useMemo,useState,useEffect}from'react';
import{Brain,Plus,Trash2,Eye,EyeOff,ArrowUp,ArrowDown,Check,RotateCw,Play,Shuffle,ListChecks,Puzzle,ChevronLeft}from'lucide-react';
import{metas,poem,poemText,dateKey,FLAG,type PoemText}from'../lib/data.ts';
import{useData,put,del,patch,track,get}from'../lib/store.ts';
import{grade,dueCards,MASTERED,type MemoPlan}from'../lib/schema.ts';
import{arNum,normalize,verses as nVerses,stripMarks}from'../lib/arabic.ts';
import{useRoute,setQuery,go}from'../lib/router.ts';
import{A,Crumbs,Empty,Loading,ErrorBox,Sheet,toast,confirm,useTitle,useAsync}from'../ui/kit.tsx';

const shuffle=<T,>(a:T[])=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
function stats(p:MemoPlan,n:number,t:string){const cs=Object.values(p.cards);return{seen:cs.length,mastered:cs.filter(c=>c.box>=MASTERED).length,due:dueCards(p,t).length,left:n-cs.length,weak:cs.filter(c=>c.lapses>1&&c.box<MASTERED).length}}
function Week(){
  const days=useData(d=>d.days),goal=useData(d=>d.settings.goalDay),wgoal=useData(d=>d.settings.goalWeek);
  const ks=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d});
  const vals=ks.map(d=>{const x=days[dateKey(d)];return(x?.memo??0)});
  const max=Math.max(goal,...vals,1),sum=vals.reduce((a,b)=>a+b,0);
  return<div className="frame plain">
    <div className="row-flex" style={{justifyContent:'space-between',marginBottom:12}}><div className="eyebrow" style={{margin:0}}>أسبوعك</div><span className="small muted">{arNum(sum)} من هدف {arNum(wgoal)} بيتًا</span></div>
    <div className="week">{ks.map((d,i)=><div key={i} className={i===6?'today':''}><i><b style={{height:`${vals[i]/max*100}%`}}/></i>{new Intl.DateTimeFormat('ar',{weekday:'short'}).format(d)}<span>{arNum(vals[i])}</span></div>)}</div>
    <div className="bar" style={{marginTop:14}}><i style={{width:`${Math.min(100,sum/Math.max(1,wgoal)*100)}%`}}/></div>
  </div>;
}
function Picker({onClose}:{onClose:()=>void}){
  const[q,setQ]=useState('');const plans=useData(d=>d.memo);
  const list=useMemo(()=>{const n=normalize(q);return metas.filter(m=>!plans[m.id]&&(n?normalize(m.title+' '+m.poet.name).includes(n):m.flags&(FLAG.featured|FLAG.muallaqa))).slice(0,40)},[q,plans]);
  return<Sheet title="اختر قصيدة للحفظ" onClose={onClose}>
    <input className="input" autoFocus placeholder="ابحث بعنوان القصيدة أو مطلعها أو اسم الشاعر…" value={q} onChange={e=>setQ(e.target.value)} aria-label="ابحث عن قصيدة"/>
    {!q&&<p className="small muted" style={{marginTop:10}}>مقترحات من المختارات:</p>}
    <ul className="index" style={{marginTop:8}}>{list.map(m=><li key={m.id}><button className="irow" onClick={()=>{put('memo',m.id,{perDay:get().settings.goalDay,at:Date.now(),cards:{}});onClose();go(`memo/${m.id}`)}}><div className="grow"><div className="t" style={{fontSize:17}}>{m.title}</div><div className="s"><span>{m.poet.name}</span><span>{nVerses(m.n)}</span></div></div><Plus size={18} className="gold"/></button></li>)}</ul>
  </Sheet>;
}
function Home(){
  useTitle('الحفظ والمراجعة');
  const plans=useData(d=>d.memo),goal=useData(d=>d.settings.goalDay),today=useData(d=>d.days[dateKey()]);
  const[pick,setPick]=useState(false);const t=dateKey();
  const rows=Object.entries(plans).map(([id,p])=>({m:poem(id),p})).filter(r=>r.m).sort((a,b)=>b.p.at-a.p.at);
  const due=rows.reduce((n,r)=>n+dueCards(r.p,t).length,0),all=rows.flatMap(r=>Object.values(r.p.cards)),mastered=all.filter(c=>c.box>=MASTERED).length;
  return<div className="page">
    <Crumbs items={[['ملفي','me'],['الحفظ والمراجعة']]}/>
    <div className="head"><div><h1 className="title">الحفظ والمراجعة</h1><p className="lead">احفظ كل يوم أبياتًا قليلة، ويعيدها عليك التطبيق على فترات تطول كلما ثبتت: بعد يوم، ثم ثلاثة، ثم أسبوع، ثم أكثر.</p></div><button className="btn primary" onClick={()=>setPick(true)}><Plus/>أضف قصيدة</button></div>
    <div className="grid2">
      <div className="frame plain"><div className="eyebrow">اليوم</div><div className="stats">
        <div className="stat"><b>{arNum(due)}</b><span>للمراجعة</span></div>
        <div className="stat"><b>{arNum(today?.memo??0)}<small style={{fontSize:16,color:'var(--mute)'}}> / {arNum(goal)}</small></b><span>بيتًا جديدًا</span></div>
        <div className="stat"><b>{arNum(mastered)}</b><span>بيتًا متقنًا</span></div>
        <div className="stat"><b>{arNum(all.length)}</b><span>في الحفظ</span></div>
      </div></div>
      <Week/>
    </div>
    <div style={{marginTop:36}}>
      {rows.length?<ul className="index">{rows.map(({m,p})=>{const s=stats(p,m!.n,t);return<li key={m!.id}><A to={`memo/${m!.id}`} className="irow">
        <div className="grow"><div className="t">{m!.title}</div><div className="s"><span>{m!.poet.name}</span><span>أتقنت {arNum(s.mastered)} من {arNum(m!.n)}</span><span>{arNum(p.perDay)} في اليوم</span>{s.weak>0&&<span style={{color:'var(--warn)'}}>{arNum(s.weak)} تحتاج عناية</span>}</div>
          <div className="bar" style={{marginTop:8,maxWidth:360}}><i style={{width:`${s.mastered/m!.n*100}%`}}/></div></div>
        <div className="end">{s.due>0?<span className="tag gold">{arNum(s.due)} للمراجعة</span>:s.left>0?<span className="tag">جديد متاح</span>:<span className="tag ok">لا مستحق</span>}</div>
      </A></li>})}</ul>
      :<Empty icon={<Brain/>} title="لم تبدأ الحفظ بعد" action={<button className="btn primary" onClick={()=>setPick(true)}><Plus/>اختر قصيدة</button>}>اختر قصيدة، وحدد عدد الأبيات اليومي، ثم ادخل جلسة اليوم.</Empty>}
    </div>
    {pick&&<Picker onClose={()=>setPick(false)}/>}
  </div>;
}
// ---------- الجلسة ----------
function Session({id,t,plan,onEnd}:{id:string;t:PoemText;plan:MemoPlan;onEnd:()=>void}){
  const today=dateKey();
  const[queue]=useState(()=>{
    const due=dueCards(plan,today).map(i=>({i,isNew:false}));
    const learnedToday=get().days[today]?.memo??0;
    const fresh:number[]=[];for(let i=0;i<t.v.length&&fresh.length<Math.max(0,plan.perDay-learnedToday);i++)if(!plan.cards[i])fresh.push(i);
    return[...due,...fresh.map(i=>({i,isNew:true}))];
  });
  const[k,setK]=useState(0);const[stage,setStage]=useState<'read'|'recall'|'shown'>(queue[0]?.isNew?'read':'recall');const[res,setRes]=useState({ok:0,no:0});
  if(!queue.length)return<div className="card-memo frame"><h2 style={{font:'700 24px var(--f-poem)',padding:20}}>لا شيء مستحق الآن</h2><p className="muted" style={{paddingBottom:20}}>أتممت مراجعة اليوم وحصة الأبيات الجديدة. عد غدًا، أو تمرّن بالطرق الأخرى.</p><button className="btn" onClick={onEnd}>عودة</button></div>;
  if(k>=queue.length)return<div className="card-memo frame" style={{padding:30}}><Check size={40} className="gold" style={{margin:'0 auto'}}/><h2 style={{font:'700 26px var(--f-poem)',marginTop:10}}>أتممت جلسة اليوم</h2><p className="muted" style={{margin:'8px 0 20px'}}>تذكّرت {arNum(res.ok)}، وتحتاج {arNum(res.no)} إلى مراجعة قريبة.</p><button className="btn primary" onClick={onEnd}>عودة إلى الخطة</button></div>;
  const{i,isNew}=queue[k],v=t.v[i];
  const answer=(ok:boolean)=>{
    const p=get().memo[id];if(!p)return;
    patch('memo',id,{cards:{...p.cards,[i]:grade(p.cards[i],ok,today)},at:Date.now()});
    track(isNew?'memo':'review');setRes(r=>({ok:r.ok+(ok?1:0),no:r.no+(ok?0:1)}));
    const n=k+1;setK(n);setStage(queue[n]?.isNew?'read':'recall');
  };
  return<div className="card-memo">
    <div className="row-flex" style={{justifyContent:'space-between',marginBottom:10}}><span className="small muted">{arNum(k+1)} من {arNum(queue.length)} · البيت {arNum(i+1)}</span><span className={`tag ${isNew?'gold':''}`}>{isNew?'جديد':'مراجعة'}</span></div>
    <div className="bar"><i style={{width:`${k/queue.length*100}%`}}/></div>
    <div className="frame" style={{marginTop:18}}>
      {i>0&&<p className="small muted poem-font" style={{fontSize:16,opacity:.7}}>… {t.v[i-1][1]||t.v[i-1][0]}</p>}
      <div className="vv"><span>{v[0]}</span>{v[1]&&<span className={stage==='recall'?'hidden-h':''} aria-hidden={stage==='recall'}>{v[1]}</span>}</div>
    </div>
    <div className="row-flex" style={{justifyContent:'center',marginTop:20}}>
      {stage==='read'&&<><p className="small muted" style={{width:'100%'}}>اقرأ البيت مرتين بصوت مسموع، ثم أخفِ عجزه واسترجعه.</p><button className="btn primary" onClick={()=>setStage('recall')}><EyeOff/>أخفِ العجز</button></>}
      {stage==='recall'&&<><p className="small muted" style={{width:'100%'}}>{v[1]?'استرجع العجز في ذهنك، ثم اكشفه.':'استرجع الشطر، ثم قيّم حفظك.'}</p><button className="btn primary" onClick={()=>setStage('shown')}><Eye/>اكشف</button></>}
      {stage==='shown'&&<><button className="btn primary" onClick={()=>answer(true)}><Check/>تذكّرته</button><button className="btn" onClick={()=>answer(false)}><RotateCw/>أحتاج مراجعة</button></>}
    </div>
  </div>;
}
function HideMode({t,learned}:{t:PoemText;learned:number[]}){
  const[mode,setMode]=useState<'ajz'|'words'>('ajz');const[shown,setShown]=useState<Set<string>>(new Set());
  const idx=learned.length?learned:t.v.map((_,i)=>i);
  const hidden=useMemo(()=>{const s=new Set<string>();idx.forEach(i=>t.v[i].forEach((h,k)=>h.split(/\s+/).forEach((w,j)=>{if(stripMarks(w).length>2&&Math.random()<.35)s.add(`${i}-${k}-${j}`)})));return s},[t,mode]);// eslint-disable-line react-hooks/exhaustive-deps
  const tog=(k:string)=>setShown(s=>{const n=new Set(s);if(n.has(k))n.delete(k);else n.add(k);return n});
  return<div>
    <div className="row-flex" style={{justifyContent:'center',marginBottom:16}}><div className="seg"><button className={mode==='ajz'?'on':''} onClick={()=>{setMode('ajz');setShown(new Set())}}>إخفاء العجز</button><button className={mode==='words'?'on':''} onClick={()=>{setMode('words');setShown(new Set())}}>إخفاء كلمات</button></div><button className="btn sm ghost" onClick={()=>setShown(new Set())}><RotateCw/>أخفِ الكل</button></div>
    <p className="small muted" style={{textAlign:'center',marginBottom:14}}>{learned.length?'الأبيات التي بدأت حفظها فقط.':'لم تبدأ الحفظ بعد، فتُعرض القصيدة كلها.'} اضغط على المخفي لكشفه.</p>
    <div className="frame">{idx.map(i=>{const v=t.v[i];return<div key={i} className="poem-font" style={{fontSize:'calc(21px*var(--scale))',lineHeight:2.1,padding:'6px 0',borderBottom:'1px dashed var(--line)',textAlign:'center'}}>
      <span className="tiny muted" style={{fontFamily:'var(--f-ui)',marginInlineEnd:8}}>{arNum(i+1)}</span>
      {mode==='ajz'?<><span>{v[0]}</span>{v[1]&&<><span className="gold"> ۞ </span><button className={shown.has(`${i}`)?'':'hidden-h'} style={{font:'inherit'}} onClick={()=>tog(`${i}`)}>{v[1]}</button></>}</>
        :v.map((h,k)=><span key={k}>{k===1&&h&&<span className="gold"> ۞ </span>}{h.split(/(\s+)/).map((w,j)=>{const key=`${i}-${k}-${j/2}`;return hidden.has(key)?<button key={j} className={`cloze${shown.has(key)?' shown':''}`} style={{font:'inherit'}} onClick={()=>tog(key)}>{w}</button>:w})}</span>)}
    </div>})}</div>
  </div>;
}
function OrderMode({t,learned}:{t:PoemText;learned:number[]}){
  const base=useMemo(()=>{const pool=learned.length>=3?learned:t.v.map((_,i)=>i);const s=Math.floor(Math.random()*Math.max(1,pool.length-5));return pool.slice(s,s+Math.min(6,pool.length))},[t,learned]);
  const[order,setOrder]=useState(()=>shuffle(base));const[checked,setChecked]=useState(false);
  const mv=(a:number,b:number)=>{if(b<0||b>=order.length)return;const o=[...order];[o[a],o[b]]=[o[b],o[a]];setOrder(o);setChecked(false)};
  const right=order.every((x,i)=>x===[...base].sort((a,b)=>a-b)[i]);
  return<div>
    <p className="small muted" style={{textAlign:'center',marginBottom:14}}>رتّب الأبيات كما وردت في القصيدة.</p>
    <ol className="order-list">{order.map((i,k)=><li key={i} className={checked?(i===[...base].sort((a,b)=>a-b)[k]?'ok':'no'):''}><div className="grow">{t.v[i][0]}{t.v[i][1]&&<span className="gold"> ۞ </span>}{t.v[i][1]}</div><button className="ib sm" onClick={()=>mv(k,k-1)} aria-label="إلى الأعلى"><ArrowUp/></button><button className="ib sm" onClick={()=>mv(k,k+1)} aria-label="إلى الأسفل"><ArrowDown/></button></li>)}</ol>
    <div className="row-flex" style={{justifyContent:'center',marginTop:16}}><button className="btn primary" onClick={()=>setChecked(true)}><Check/>تحقق</button><button className="btn" onClick={()=>{setOrder(shuffle(base));setChecked(false)}}><Shuffle/>اخلط من جديد</button></div>
    {checked&&<p style={{textAlign:'center',marginTop:12,color:right?'var(--ok)':'var(--bad)'}}>{right?'ترتيب صحيح، أحسنت.':'في الترتيب خطأ؛ الأبيات المعلّمة بالأحمر في غير موضعها.'}</p>}
  </div>;
}
function CompleteMode({t,learned}:{t:PoemText;learned:number[]}){
  const pool=(learned.length?learned:t.v.map((_,i)=>i)).filter(i=>t.v[i][1]);
  const make=()=>{const i=pool[Math.floor(Math.random()*pool.length)];const others=shuffle(t.v.map((v,j)=>j).filter(j=>j!==i&&t.v[j][1])).slice(0,3);return{i,opts:shuffle([i,...others])}};
  const[q,setQ]=useState(make);const[pick,setPick]=useState<number|null>(null);const[sc,setSc]=useState([0,0]);
  if(pool.length<2)return<Empty icon={<Puzzle/>} title="القصيدة قصيرة جدًا على هذا الاختبار"/>;
  return<div className="card-memo">
    <div className="row-flex" style={{justifyContent:'space-between'}}><span className="small muted">اختر العجز الصحيح</span><span className="tag gold">{arNum(sc[0])} / {arNum(sc[1])}</span></div>
    <div className="frame" style={{marginTop:12}}><div className="vv"><span>{t.v[q.i][0]}</span><span className="hidden-h">{t.v[q.i][1]}</span></div></div>
    <div className="opts" style={{marginTop:16}}>{q.opts.map(j=>{const cls=pick!==null?(j===q.i?' ok':pick===j?' no':''):'';return<button key={j} className={`opt${cls}`} disabled={pick!==null} onClick={()=>{setPick(j);setSc(s=>[s[0]+(j===q.i?1:0),s[1]+1])}}>{t.v[j][1]}</button>})}</div>
    {pick!==null&&<button className="btn primary" style={{marginTop:16}} onClick={()=>{setQ(make());setPick(null)}}>التالي<ChevronLeft/></button>}
  </div>;
}
function PlanPage({id}:{id:string}){
  const m=poem(id),plan=useData(d=>d.memo[id]);useTitle(m?`حفظ «${m.title}»`:'');
  const{q}=useRoute();const mode=q.get('mode')||'';
  const st=useAsync(()=>poemText(id),[id]);
  useEffect(()=>{if(m&&!plan&&!st.loading)go('memo',true)},[plan]);// eslint-disable-line react-hooks/exhaustive-deps
  if(!m)return<div className="page"><ErrorBox error={new Error('القصيدة غير موجودة.')}/></div>;
  if(!plan)return<Loading/>;
  if(st.error)return<div className="page"><ErrorBox error={st.error} retry={st.retry}/></div>;
  if(!st.data)return<Loading label="جارٍ تحميل القصيدة…"/>;
  const t=st.data,today=dateKey(),s=stats(plan,t.v.length,today),learned=Object.keys(plan.cards).map(Number).sort((a,b)=>a-b);
  const M=(k:string,Icon:typeof Brain,l:string)=><button className={`btn${mode===k?' on':''}`} onClick={()=>setQuery({mode:mode===k?null:k})}><Icon/>{l}</button>;
  return<div className="page">
    <Crumbs items={[['الحفظ','memo'],[m.title]]}/>
    <div className="head"><div><h1 className="title">{m.title}</h1><p className="small muted" style={{marginTop:4}}><A to={`poem/${id}`} className="gold">{m.poet.name}</A> · {nVerses(t.v.length)}</p></div>
      <div className="row-flex"><label className="row-flex small">أبيات جديدة كل يوم<select className="select" style={{width:76,height:34}} value={plan.perDay} onChange={e=>patch('memo',id,{perDay:+e.target.value,at:Date.now()})}>{[1,2,3,4,5,7,10].map(n=><option key={n} value={n}>{arNum(n)}</option>)}</select></label>
        <button className="ib" aria-label="إزالة الخطة" title="إزالة الخطة" onClick={async()=>{if(await confirm({title:'إزالة خطة الحفظ؟',body:`سيُحذف تقدّمك في حفظ «${m.title}». لا يمكن التراجع إلا من نسخة احتياطية.`,ok:'أزل الخطة',danger:true})){del('memo',id);toast('أُزيلت الخطة')}}}><Trash2/></button></div></div>
    <div className="stats frame plain" style={{marginBottom:24}}>
      <div className="stat"><b>{arNum(s.due)}</b><span>مستحقة اليوم</span></div>
      <div className="stat"><b>{arNum(s.mastered)}</b><span>متقنة</span></div>
      <div className="stat"><b>{arNum(s.seen-s.mastered)}</b><span>قيد الحفظ</span></div>
      <div className="stat"><b>{arNum(s.left)}</b><span>لم تبدأ</span></div>
      <div className="stat"><b>{arNum(Math.round(s.mastered/t.v.length*100))}٪</b><span>من القصيدة</span></div>
    </div>
    <div className="row-flex" style={{marginBottom:24}}>
      <button className={`btn primary`} onClick={()=>setQuery({mode:'session'})}><Play/>جلسة اليوم{s.due?` (${arNum(s.due)} مراجعة)`:''}</button>
      {M('hide',EyeOff,'إخفاء وكشف')}{M('order',ListChecks,'ترتيب الأبيات')}{M('complete',Puzzle,'اختبار الإكمال')}
    </div>
    {mode==='session'?<Session key={today} id={id} t={t} plan={plan} onEnd={()=>setQuery({mode:null})}/>
     :mode==='hide'?<HideMode t={t} learned={learned}/>
     :mode==='order'?<OrderMode key={learned.length} t={t} learned={learned}/>
     :mode==='complete'?<CompleteMode t={t} learned={learned}/>
     :<div className="frame">
        <div className="eyebrow">حال الأبيات</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(38px,1fr))',gap:5}}>{t.v.map((_,i)=>{const c=plan.cards[i];const lv=!c?0:c.box>=MASTERED?3:c.due<=today?1:2;return<A key={i} to={`poem/${id}?v=${i+1}`} title={`البيت ${i+1}: ${['لم يبدأ','مستحق للمراجعة','قيد الحفظ','متقن'][lv]}`} className="tiny" ><span style={{display:'grid',placeItems:'center',height:34,borderRadius:2,border:'1px solid var(--line2)',background:['transparent','color-mix(in srgb,var(--warn) 25%,transparent)','color-mix(in srgb,var(--gold) 22%,transparent)','color-mix(in srgb,var(--ok) 30%,transparent)'][lv]}}>{arNum(i+1)}</span></A>})}</div>
        <div className="row-flex tiny muted" style={{marginTop:12,gap:14}}><span>▢ لم يبدأ</span><span style={{color:'var(--warn)'}}>■ مستحق</span><span className="gold">■ قيد الحفظ</span><span style={{color:'var(--ok)'}}>■ متقن (ثبت أربع مرات)</span></div>
      </div>}
    <p className="tiny muted" style={{marginTop:24}}>يُعدّ البيت متقنًا إذا تذكّرته في أربع مراجعات متتالية متباعدة. إذا نسيته عاد إلى المراجعة القريبة.</p>
  </div>;
}
export default function Memo({parts}:{parts:string[]}){return parts[1]?<PlanPage id={parts[1]}/>:<Home/>}
