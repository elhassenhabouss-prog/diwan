// المعجم الأدبي: مختار الصحاح كاملًا، والبحث بالجذر والكلمة، وذخيرة القارئ اللغوية
import{useEffect,useMemo,useState}from'react';
import{BookA,Search,ChevronRight,ChevronLeft,Bookmark,BookmarkCheck,Trash2,Quote}from'lucide-react';
import{arNum,normalize,stripMarks}from'../lib/arabic.ts';
import{ask,type LexHit,type Entry}from'../lib/ask.ts';
import{useRoute,setQuery}from'../lib/router.ts';
import{useData,put,del}from'../lib/store.ts';
import{A,Crumbs,Empty,Loading,ErrorBox,toast,confirm,useTitle,useAsync}from'../ui/kit.tsx';

const LETTERS='ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split(' ');
function Home(){
  useTitle('المعجم الأدبي');
  const{q:qs}=useRoute();const tab=qs.get('tab')||'';
  const[input,setInput]=useState(qs.get('q')||'');const[q,setQ]=useState(input);
  const[letter,setLetter]=useState(qs.get('l')||'');
  useEffect(()=>{const t=setTimeout(()=>{setQ(input);setQuery({q:input||null})},250);return()=>clearTimeout(t)},[input]);
  const res=useAsync(()=>normalize(q).length?ask<LexHit[]>('lex',{q}):Promise.resolve(null),[q]);
  const roots=useAsync(()=>letter?ask<string[]>('roots'):Promise.resolve([]),[letter]);
  const words=useData(d=>d.words);
  const byLetter=useMemo(()=>(roots.data||[]).filter(r=>normalize(r)[0]===letter),[roots.data,letter]);
  const mine=Object.entries(words).sort((a,b)=>b[1].at-a[1].at);
  return<div className="page narrow">
    <Crumbs items={[['استكشف','explore'],['المعجم الأدبي']]}/>
    <h1 className="title">المعجم الأدبي</h1>
    <p className="lead">«مختار الصحاح» للرازي كاملًا: {arNum(3479)} مادة مرتبة على الجذور. اكتب الكلمة كما هي، فيُستخرج جذرها المحتمل ومداخلها.</p>
    <div className="tabs" style={{marginTop:22}}><button className={!tab?'on':''} onClick={()=>setQuery({tab:null})}>المعجم</button><button className={tab==='mine'?'on':''} onClick={()=>setQuery({tab:'mine'})}>ذخيرتي اللغوية<span className="n">{arNum(mine.length)}</span></button></div>
    {tab==='mine'?(mine.length?<ul className="index">{mine.map(([k,w])=><li key={k} className="row-flex" style={{gap:0}}><A to={`lexicon/${encodeURIComponent(w.root)}`} className="irow" ><div className="grow"><div className="t">{w.word||w.root}</div><div className="s"><span>الجذر: {w.root}</span></div>{w.note&&<p className="small" style={{color:'var(--ink2)',marginTop:4}}>{w.note}</p>}</div></A><button className="ib" aria-label="حذف من الذخيرة" style={{marginInlineStart:'auto'}} onClick={async()=>{if(await confirm({title:'حذف الكلمة من ذخيرتك؟',body:`ستُحذف «${w.word||w.root}» وتعليقك عليها.`,ok:'احذف',danger:true}))del('words',k)}}><Trash2/></button></li>)}</ul>
      :<Empty icon={<Bookmark/>} title="ذخيرتك فارغة">افتح مادة من المعجم واحفظها مع ملاحظتك، لتجمع هنا ألفاظك المختارة.</Empty>)
    :<>
      <div style={{position:'relative'}}><Search size={18} style={{position:'absolute',insetInlineStart:14,top:15,color:'var(--mute)'}}/><input className="input" style={{height:50,fontSize:19,paddingInlineStart:42,fontFamily:'var(--f-poem)'}} autoFocus value={input} onChange={e=>setInput(e.target.value)} placeholder="مثال: المكارم، استقام، عزم" aria-label="ابحث في المعجم"/></div>
      {normalize(q).length?<div style={{marginTop:18}}>{res.error?<ErrorBox error={res.error} retry={res.retry}/>:!res.data?<Loading label="يُحمَّل المعجم أول مرة…"/>:res.data.length?<ul className="index">{res.data.map(r=><li key={r.root}><A to={`lexicon/${encodeURIComponent(r.root)}`} className="irow"><div className="grow"><div className="t">{r.root}</div><div className="small muted" style={{lineHeight:1.8,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{r.text}</div></div></A></li>)}</ul>:<Empty icon={<BookA/>} title="لم نجد مادة لهذه الكلمة">جرّب جذرها الثلاثي، أو احذف الزوائد مثل «ال» والضمائر.</Empty>}</div>
      :<>
        <h2 style={{font:'700 20px var(--f-poem)',margin:'28px 0 10px'}}>تصفّح على الحروف</h2>
        <div className="letters">{LETTERS.map(l=><button key={l} className={letter===l?'on':''} onClick={()=>{setLetter(l);setQuery({l})}}>{l}</button>)}</div>
        {letter&&(roots.error?<ErrorBox error={roots.error} retry={roots.retry}/>:!roots.data?<Loading/>:<div className="chips">{byLetter.map(r=><A key={r} to={`lexicon/${encodeURIComponent(r)}`} className="chip poem-font" >{r}</A>)}</div>)}
      </>}
    </>}
  </div>;
}
function EntryPage({root}:{root:string}){
  useTitle(`مادة ${root}`);
  const st=useAsync(()=>ask<Entry|null>('entry',{root}),[root]);
  const key=`w:${root}`,saved=useData(d=>d.words[key]);
  const[note,setNote]=useState(saved?.note??'');const[word,setWord]=useState(saved?.word??'');
  useEffect(()=>{setNote(saved?.note??'');setWord(saved?.word??'')},[root]);// eslint-disable-line react-hooks/exhaustive-deps
  const heads=useMemo(()=>st.data?[...new Set(st.data.text.join(' ').match(/\(([^()]{2,30})\)/g)?.map(x=>stripMarks(x.slice(1,-1)))||[])].slice(0,12):[],[st.data]);
  const ment=useAsync(()=>ask<LexHit[]>('mentions',{q:root.replace(/^ال/,'')}),[root]);
  const save=(w=word,n=note)=>put('words',key,{root,word:w,note:n,at:Date.now()});
  return<div className="page narrow">
    <Crumbs items={[['المعجم الأدبي','lexicon'],[root]]}/>
    {st.error?<ErrorBox error={st.error} retry={st.retry}/>:st.data===undefined?<Loading label="يُحمَّل المعجم…"/>:st.data===null?<ErrorBox error={new Error('لا توجد مادة بهذا الجذر.')}/>:<>
      <div className="row-flex" style={{justifyContent:'space-between'}}><div><div className="eyebrow">مختار الصحاح · مادة</div><h1 className="title" style={{fontSize:48}}>{st.data.root}</h1></div>
        <button className={`btn${saved?' on':''}`} onClick={()=>{if(saved){del('words',key);toast('أُزيلت من ذخيرتك')}else{save();toast('أُضيفت إلى ذخيرتك اللغوية')}}}>{saved?<BookmarkCheck/>:<Bookmark/>}{saved?'في ذخيرتي':'أضف إلى ذخيرتي'}</button></div>
      <article className="frame" style={{marginTop:20}}><div className="prose" style={{fontFamily:'var(--f-poem)',fontSize:'calc(20px*var(--scale))',lineHeight:2.1}}>{st.data.text.map((p,i)=><p key={i}>{p}</p>)}</div></article>
      {saved&&<div className="frame plain" style={{marginTop:18}}><div className="eyebrow">في ذخيرتي</div>
        <div className="grid2" style={{gap:12}}><label className="field"><span>الكلمة التي أحفظها</span><input className="input" value={word} onChange={e=>{setWord(e.target.value);save(e.target.value,note)}} placeholder={heads[0]||root}/></label></div>
        <label className="field" style={{marginTop:10}}><span>ملاحظتي</span><textarea className="textarea" rows={3} value={note} onChange={e=>{setNote(e.target.value);save(word,e.target.value)}} placeholder="معنى أو شاهد أو استعمال…"/></label></div>}
      {heads.length>0&&<div style={{marginTop:22}}><div className="eyebrow">ابحث عن ورودها في الأبيات</div><div className="chips">{heads.map(h=><A key={h} to={`search?q=${encodeURIComponent(h.replace(/^ال/,''))}`} className="chip poem-font"><Quote size={13}/>{h}</A>)}</div></div>}
      {ment.data&&ment.data.filter(x=>x.root!==root).length>0&&<div style={{marginTop:22}}><div className="eyebrow">مواد يرد فيها اللفظ</div><ul className="index">{ment.data.filter(x=>x.root!==root).slice(0,8).map(x=><li key={x.root}><A to={`lexicon/${encodeURIComponent(x.root)}`} className="irow"><div className="grow"><div className="t" style={{fontSize:17}}>{x.root}</div><div className="small muted">{x.text}</div></div></A></li>)}</ul></div>}
      <div className="row-flex" style={{justifyContent:'space-between',marginTop:26}}>
        {st.data.prev?<A to={`lexicon/${encodeURIComponent(st.data.prev)}`} className="btn"><ChevronRight/>{st.data.prev}</A>:<span/>}
        {st.data.next&&<A to={`lexicon/${encodeURIComponent(st.data.next)}`} className="btn">{st.data.next}<ChevronLeft/></A>}
      </div>
      <p className="tiny muted" style={{marginTop:24}}>النص من «مختار الصحاح» لمحمد بن أبي بكر الرازي، بنسخة ويكي مصدر، بضبطه كما ورد.</p>
    </>}
  </div>;
}
export default function Lexicon({parts}:{parts:string[]}){return parts[1]?<EntryPage key={parts[1]} root={parts[1]}/>:<Home/>}
