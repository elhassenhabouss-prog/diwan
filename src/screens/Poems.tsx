import{useMemo,useState,useEffect}from'react';
import{ScrollText,X,SlidersHorizontal}from'lucide-react';
import{cat,metas,FLAG}from'../lib/data.ts';
import{arNum,normalize,poems as nPoems}from'../lib/arabic.ts';
import{METERS}from'../lib/arud.ts';
import{useRoute,setQuery}from'../lib/router.ts';
import{Crumbs,PoemItem,Empty,useTitle,NoteBox}from'../ui/kit.tsx';

const LEN:[string,string,(n:number)=>boolean][]=[['short','مقطوعة (أقل من ٧)',n=>n<7],['mid','قصيدة قصيرة (٧–٢٠)',n=>n>=7&&n<=20],['long','متوسطة (٢١–٥٠)',n=>n>20&&n<=50],['xl','طويلة (أكثر من ٥٠)',n=>n>50]];
const PAGE=60;
export default function Poems(){
  useTitle('القصائد والدواوين');
  const{q}=useRoute();
  const f={era:q.get('era')||'',poet:q.get('poet')||'',meter:q.get('meter')||'',rawi:q.get('rawi')||'',purpose:q.get('purpose')||'',len:q.get('len')||'',ease:q.get('ease')||'',kind:q.get('kind')||'',t:q.get('t')||'',sort:q.get('sort')||''};
  const[shown,setShown]=useState(PAGE);
  const[open,setOpen]=useState(false);
  useEffect(()=>setShown(PAGE),[q.toString()]);// eslint-disable-line react-hooks/exhaustive-deps
  const list=useMemo(()=>{
    const t=normalize(f.t),len=LEN.find(l=>l[0]===f.len)?.[2];
    let l=metas.filter(m=>(!f.era||m.poet.era===f.era)&&(!f.poet||m.poet.id===f.poet)&&(!f.meter||(f.meter==='none'?!m.meter:m.meter===f.meter))&&(!f.rawi||m.rawi===f.rawi)&&(!f.purpose||m.purpose===f.purpose)&&(!len||len(m.n))&&(!f.ease||m.ease===+f.ease)
      &&(!f.kind||(f.kind==='muallaqa'?m.flags&FLAG.muallaqa:f.kind==='featured'?m.flags&(FLAG.featured|FLAG.muallaqa):f.kind==='muwashah'?m.flags&FLAG.muwashah:true))&&(!t||normalize(m.title).includes(t)));
    if(f.sort==='long')l=[...l].sort((a,b)=>b.n-a.n);
    else if(f.sort==='short')l=[...l].sort((a,b)=>a.n-b.n);
    else if(f.sort==='title')l=[...l].sort((a,b)=>a.title.localeCompare(b.title,'ar'));
    else if(f.sort==='featured')l=[...l].sort((a,b)=>+!!(b.flags&(FLAG.featured|FLAG.muallaqa))-+!!(a.flags&(FLAG.featured|FLAG.muallaqa)));
    return l;
  },[q.toString()]);// eslint-disable-line react-hooks/exhaustive-deps
  const rawis=useMemo(()=>{const c=new Map<string,number>();metas.forEach(m=>{if(m.rawi)c.set(m.rawi,(c.get(m.rawi)||0)+1)});return[...c].sort((a,b)=>a[0].localeCompare(b[0],'ar'))},[]);
  const purposes=useMemo(()=>[...new Set(metas.map(m=>m.purpose).filter(Boolean) as string[])].sort((a,b)=>a.localeCompare(b,'ar')),[]);
  const poets=f.era?cat.poets.filter(p=>p.era===f.era&&p.count):cat.poets.filter(p=>p.count);
  const active=Object.entries(f).filter(([k,v])=>v&&k!=='sort'&&k!=='t').length;
  const poet=cat.poets.find(p=>p.id===f.poet);
  const S=(k:keyof typeof f,label:string,opts:[string,string][])=><label className="field"><span>{label}</span><select className="select" value={f[k]} onChange={e=>setQuery({[k]:e.target.value,...(k==='era'?{poet:null}:{})})}><option value="">الكل</option>{opts.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>;
  return<div className="page">
    <Crumbs items={[['استكشف','explore'],['القصائد والدواوين']]}/>
    <div className="head"><div><h1 className="title">{poet?`ديوان ${poet.name}`:'القصائد والدواوين'}</h1><p className="lead">{poet?'مختارات من شعره بحسب ما جُمع من مصادر مفتوحة، وليست ديوانه كاملًا.':`${arNum(cat.stats.poems)} قصيدة من ${arNum(cat.stats.poets)} شاعرًا. صفِّها بالعصر والشاعر والبحر والروي والغرض والطول.`}</p></div></div>
    <div className="row-flex" style={{marginBottom:16}}>
      <input className="input" style={{maxWidth:320}} placeholder="ابحث في العناوين والمطالع…" value={f.t} onChange={e=>setQuery({t:e.target.value})} aria-label="ابحث في العناوين"/>
      <button className={`btn${open||active?' on':''}`} onClick={()=>setOpen(o=>!o)} aria-expanded={open}><SlidersHorizontal/>التصفية{active?` (${arNum(active)})`:''}</button>
      <select className="select" style={{maxWidth:190}} value={f.sort} onChange={e=>setQuery({sort:e.target.value})} aria-label="الترتيب"><option value="">ترتيب المصدر</option><option value="featured">المختارات أولًا</option><option value="long">الأطول أولًا</option><option value="short">الأقصر أولًا</option><option value="title">بالعنوان</option></select>
      {active>0&&<button className="btn ghost sm" onClick={()=>setQuery({era:null,poet:null,meter:null,rawi:null,purpose:null,len:null,ease:null,kind:null})}><X/>مسح التصفية</button>}
    </div>
    {open&&<div className="frame plain" style={{marginBottom:20,display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))',gap:14}}>
      {S('era','العصر',cat.eras.map(e=>[e.id,e.name]))}
      {S('poet','الشاعر',poets.map(p=>[p.id,p.name]))}
      {S('meter','البحر',[...METERS.map(m=>[m.id,m.name] as [string,string]),['none','غير محدد']])}
      {S('rawi','حرف الروي',rawis.map(([r,n])=>[r,`${r} (${arNum(n)})`]))}
      {S('purpose','الغرض',purposes.map(p=>[p,p]))}
      {S('len','الطول',LEN.map(l=>[l[0],l[1]]))}
      {S('ease','سهولة اللغة',[['1','ميسورة'],['2','متوسطة'],['3','عالية اللغة']])}
      {S('kind','النوع',[['featured','المختارات'],['muallaqa','المعلقات'],['muwashah','الموشحات']])}
      <p className="tiny muted" style={{gridColumn:'1/-1'}}>البحر والروي محسوبان آليًا من النص المضبوط، والسهولة تقدير آلي من ندرة الألفاظ وطول القصيدة. الغرض مثبت للمختارات وحدها.</p>
    </div>}
    <div className="small muted" style={{marginBottom:6}}>{nPoems(list.length)}</div>
    {list.length?<><ul className="index">{list.slice(0,shown).map(m=><PoemItem key={m.id} m={m}/>)}</ul>
      {shown<list.length&&<div style={{textAlign:'center',marginTop:20}}><button className="btn" onClick={()=>setShown(s=>s+PAGE*2)}>عرض المزيد ({arNum(list.length-shown)} متبقية)</button></div>}</>
      :<Empty icon={<ScrollText/>} title="لا قصائد تطابق هذه التصفية">خفّف بعض الشروط، فالمكتبة لا تضم كل شعر الشاعر.</Empty>}
    {poet&&<div style={{marginTop:24}}><NoteBox>لا تُعدّ هذه القائمة ديوانًا كاملًا لـ{poet.name}؛ هي ما توفر في ويكي مصدر بعد استبعاد ما لا يناسب منصة عامة.</NoteBox></div>}
  </div>;
}
