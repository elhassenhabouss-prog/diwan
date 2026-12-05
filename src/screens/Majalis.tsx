import{MessagesSquare,ExternalLink,Copy,ShieldCheck,ShieldQuestion,ShieldAlert}from'lucide-react';
import{cat,khabar,book}from'../lib/data.ts';
import{arNum}from'../lib/arabic.ts';
import{copy}from'../lib/share.ts';
import{useRoute,setQuery}from'../lib/router.ts';
import{A,Crumbs,Empty,ErrorBox,FavBtn,NoteBox,toast,useTitle}from'../ui/kit.tsx';

const GRADE={'ثابت':{icon:ShieldCheck,cls:'ok',d:'ثابت النسبة إلى صاحبه في كتابه.'},'رواية':{icon:ShieldQuestion,cls:'',d:'يُروى في كتب الأدب، ولم يُحقَّق سنده.'},'مختلف':{icon:ShieldAlert,cls:'warn',d:'في صحته أو نسبته خلاف معروف.'}} as const;
function List(){
  useTitle('مجالس الأدب');
  const{q}=useRoute();const kind=q.get('kind')||'';
  const kinds=[...new Set(cat.akhbar.map(a=>a.kind))];
  const list=cat.akhbar.filter(a=>!kind||a.kind===kind);
  return<div className="page narrow">
    <Crumbs items={[['استكشف','explore'],['مجالس الأدب']]}/>
    <h1 className="title">مجالس الأدب</h1>
    <p className="lead">أخبار ونوادر ومفاضلات منقولة بنصها من أمهات كتب الأدب. تحت كل خبر كتابه وموضعه، ودرجته: ثابت أو رواية أو مختلف فيه.</p>
    <div className="row-flex" style={{margin:'22px 0 10px'}}>{Object.entries(GRADE).map(([k,g])=><span key={k} className={`tag ${g.cls}`} title={g.d}><g.icon/>{k}: {g.d}</span>)}</div>
    <div className="chips" style={{margin:'18px 0'}}><button className={`chip${!kind?' on':''}`} onClick={()=>setQuery({kind:null})}>الكل</button>{kinds.map(k=><button key={k} className={`chip${kind===k?' on':''}`} onClick={()=>setQuery({kind:k})}>{k}</button>)}</div>
    {list.length?<ul className="index">{list.map(a=>{const g=GRADE[a.grade];return<li key={a.id}><A to={`khabar/${a.id}`} className="irow">
      <div className="grow"><div className="t">{a.title}</div><p className="small muted" style={{display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',lineHeight:1.8,marginTop:2}}>{a.text.join(' ')}</p><div className="s"><span>{a.kind}</span><span>{book(a.book)?.title}</span></div></div>
      <div className="end"><span className={`tag ${g.cls}`}><g.icon/>{a.grade}</span></div></A></li>})}</ul>
      :<Empty icon={<MessagesSquare/>} title="لا أخبار في هذا الباب"/>}
    <p className="small muted" style={{marginTop:24}}>المجالس في هذا الإصدار {arNum(cat.akhbar.length)} خبرًا مختارًا، ويُقرأ أصلها كاملًا في خزانة التراث.</p>
  </div>;
}
function Page({id}:{id:string}){
  const a=khabar(id);useTitle(a?.title??'');
  if(!a)return<div className="page"><ErrorBox error={new Error('الخبر غير موجود.')}/></div>;
  const b=book(a.book),g=GRADE[a.grade],i=cat.akhbar.indexOf(a),next=cat.akhbar[i+1],prev=cat.akhbar[i-1];
  return<div className="page narrow">
    <Crumbs items={[['مجالس الأدب','majalis'],[a.kind,`majalis?kind=${encodeURIComponent(a.kind)}`],[a.title]]}/>
    <div className="row-flex" style={{justifyContent:'space-between',alignItems:'flex-start'}}><h1 className="title">{a.title}</h1><div className="row-flex"><FavBtn kind="khabar" id={a.id}/><button className="ib" aria-label="نسخ الخبر" onClick={async()=>toast(await copy(`${a.title}\n\n${a.text.join('\n')}\n\n— ${b?.title}، ${b?.author}`)?'نُسخ الخبر':'تعذّر النسخ')}><Copy/></button></div></div>
    <div className="row-flex" style={{margin:'12px 0 26px'}}><span className={`tag ${g.cls}`}><g.icon/>{a.grade}</span><span className="tag">{a.kind}</span></div>
    <article className="frame" style={{padding:'32px 34px'}}><div className="prose" style={{fontSize:'calc(19px*var(--scale))',lineHeight:2.15}}>{a.text.map((p,k)=><p key={k}>{p}</p>)}</div></article>
    <div style={{marginTop:22}}><NoteBox><b>تعليق المنصة: </b>{a.note}<br/><span className="small">الدرجة «{a.grade}»: {g.d}</span></NoteBox></div>
    <div className="frame plain" style={{marginTop:22}}>
      <div className="eyebrow">المصدر</div>
      <dl className="kv small">
        <dt>الكتاب</dt><dd><A to={`book/${a.book}`} className="gold">{b?.title}</A>، {b?.author} ({b?.died})</dd>
        {a.at&&<><dt>الموضع</dt><dd>{a.at.replace(/\d+/g,d=>arNum(d))}</dd></>}
        <dt>النسخة</dt><dd><a href={a.url} target="_blank" rel="noreferrer" className="gold">ويكي مصدر <ExternalLink size={11} style={{verticalAlign:'middle'}}/></a>، والنص منقول بلفظه آليًا بين بداية الخبر ونهايته.</dd>
      </dl>
    </div>
    <div className="row-flex" style={{justifyContent:'space-between',marginTop:26}}>
      {prev?<A to={`khabar/${prev.id}`} className="btn">→ {prev.title}</A>:<span/>}
      {next&&<A to={`khabar/${next.id}`} className="btn">{next.title} ←</A>}
    </div>
  </div>;
}
export default function Majalis({parts}:{parts:string[]}){return parts[0]==='khabar'&&parts[1]?<Page id={parts[1]}/>:<List/>}
