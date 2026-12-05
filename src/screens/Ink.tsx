// محبرتي: محرر القصيدة على شطرين، مع أدوات العروض والقافية والمعجم. لا يغيّر نص الكاتب أبدًا من تلقاء نفسه.
import{useMemo,useState,useEffect,useRef}from'react';
import{PenLine,Plus,Trash2,ArrowUp,ArrowDown,History,Download,Printer,Share2,Copy,Music4,Hash,BookA,StickyNote,Search,FolderOpen,GitCompare,RotateCcw,Save,X}from'lucide-react';
import{useData,put,del,get,track}from'../lib/store.ts';
import type{Draft}from'../lib/schema.ts';
import{arNum,normalize,detectRawi,stripMarks,verses as nVerses}from'../lib/arabic.ts';
import{METERS,meterById,scanHemistich,detectMeter,tashkeelRatio,symbols}from'../lib/arud.ts';
import{diffWords}from'../lib/diff.ts';
import{ask,type Rhyme,type LexHit}from'../lib/ask.ts';
import{copy,saveText,shareImage,versesText,fileName}from'../lib/share.ts';
import{useRoute,go,setQuery}from'../lib/router.ts';
import{A,Crumbs,Empty,Loading,ErrorBox,Sheet,toast,confirm,useTitle}from'../ui/kit.tsx';
import{poem}from'../lib/data.ts';

const PURPOSES=['','المدح','الرثاء','الفخر','الغزل','الوصف','الحكمة','الزهد','الحنين','العتاب','الاعتذار','الشكوى','الهجاء الهادف','الوطنيات','الإخوانيات','المناسبات'];
const newId=()=>`d${Date.now().toString(36)}${Math.random().toString(36).slice(2,5)}`;
const when=(t:number)=>new Intl.DateTimeFormat('ar-u-nu-arab',{dateStyle:'medium',timeStyle:'short'}).format(t);
function create(){const id=newId(),now=Date.now();put('drafts',id,{id,title:'',purpose:'',meter:'',rawi:'',collection:'',notes:'',verses:[['','']],versions:[],created:now,at:now});return id}

function List(){
  useTitle('محبرتي');
  const drafts=useData(d=>d.drafts);const{q:qs}=useRoute();const col=qs.get('c')||'';const[q,setQ]=useState('');
  const all=Object.values(drafts).sort((a,b)=>b.at-a.at);
  const cols=[...new Set(all.map(d=>d.collection).filter(Boolean))];
  const n=normalize(q);
  const list=all.filter(d=>(!col||d.collection===col)&&(!n||normalize(d.title+' '+d.verses.flat().join(' ')+' '+d.notes).includes(n)));
  return<div className="page">
    <div className="head"><div><div className="eyebrow">محبرتي</div><h1 className="title">دفتر القصائد</h1><p className="lead">اكتب قصيدتك على شطرين، واختر بحرها ورويّها، وقطّعها، وابحث عن قوافيها في دواوين المكتبة. يُحفظ كل حرف تلقائيًا على جهازك وحده.</p></div>
      <button className="btn primary" onClick={()=>go(`ink/${create()}`)}><Plus/>قصيدة جديدة</button></div>
    {all.length>0&&<div className="row-flex" style={{marginBottom:18}}>
      <div style={{position:'relative'}}><Search size={16} style={{position:'absolute',insetInlineStart:12,top:12,color:'var(--mute)'}}/><input className="input" style={{paddingInlineStart:36,width:260}} placeholder="ابحث في قصائدك…" value={q} onChange={e=>setQ(e.target.value)} aria-label="ابحث في قصائدك"/></div>
      {cols.length>0&&<div className="chips"><button className={`chip${!col?' on':''}`} onClick={()=>setQuery({c:null})}>الكل</button>{cols.map(c=><button key={c} className={`chip${col===c?' on':''}`} onClick={()=>setQuery({c})}><FolderOpen/>{c}</button>)}</div>}
    </div>}
    {list.length?<ul className="index">{list.map(d=>{const first=d.verses.find(v=>v[0]||v[1]);const nv=d.verses.filter(v=>v[0]||v[1]).length;return<li key={d.id}><A to={`ink/${d.id}`} className="irow">
      <PenLine size={18} className="gold"/>
      <div className="grow"><div className="t">{d.title||'قصيدة بلا عنوان'}</div>{first&&<div className="lead2 clip">{first[0]} … {first[1]}</div>}
        <div className="s"><span>{nVerses(nv)}</span>{d.meter&&<span>{meterById(d.meter)?.name}</span>}{d.rawi&&<span>رويّها {d.rawi}</span>}{d.collection&&<span>{d.collection}</span>}<span>{when(d.at)}</span>{d.versions.length>0&&<span>{arNum(d.versions.length)} نسخ محفوظة</span>}</div></div>
    </A></li>})}</ul>
    :all.length?<Empty icon={<Search/>} title="لا نتائج"/>:<Empty icon={<PenLine/>} title="محبرتك تنتظر أول بيت" action={<button className="btn primary" onClick={()=>go(`ink/${create()}`)}><Plus/>ابدأ قصيدة</button>}>للكتابة على شطرين، ومعها أدوات تقطيع وقافية ومعجم تعين ولا تفرض.</Empty>}
  </div>;
}
function ScanRow({h,meter}:{h:string;meter:string}){
  const m=meterById(meter);const r=useMemo(()=>m&&h.trim().length>4?scanHemistich(h,m):null,[h,m]);
  if(!m||h.trim().length<5)return null;
  const low=tashkeelRatio(h)<.3;
  if(!r)return<div className="tiny" style={{color:'var(--warn)'}}>لم يطّرد على {m.name}{low?' (اضبط الحروف بالشكل ليدق التقطيع)':''}</div>;
  return<div className="feet" style={{gap:3}}>{r.feet.map((f,i)=><span key={i} className="tiny" style={{border:'1px solid var(--line2)',padding:'1px 6px',borderRadius:2}} title={f.text}>{f.name}</span>)}{r.unk>0&&<span className="tiny muted">· {arNum(r.unk)} حرفًا غير مضبوط</span>}</div>;
}
function Tools({d,set}:{d:Draft;set:(p:Partial<Draft>)=>void}){
  const[tab,setTab]=useState<'arud'|'qafiya'|'rhyme'|'lex'|'notes'>('arud');
  const hemis=d.verses.flatMap(v=>v).filter(h=>h.trim());
  const det=useMemo(()=>detectMeter(hemis),[hemis.join('|')]);// eslint-disable-line react-hooks/exhaustive-deps
  const ends=d.verses.map(v=>(v[1]||'').trim().split(/\s+/).at(-1)||'').filter(Boolean);
  const raw=useMemo(()=>detectRawi(ends),[ends.join('|')]);// eslint-disable-line react-hooks/exhaustive-deps
  const[manual,setManual]=useState('');const[mm,setMm]=useState(d.meter||'tawil');
  const[rq,setRq]=useState('');const[rhymes,setRhymes]=useState<Rhyme[]|null>(null);const[rbusy,setRbusy]=useState(false);const[rerr,setRerr]=useState<unknown>(null);
  const[lq,setLq]=useState('');const[lex,setLex]=useState<{hits:LexHit[];ment:LexHit[]}|null>(null);
  const lastWord=ends.at(-1)||'';
  const findRhymes=async(q=rq)=>{const k=stripMarks(q).replace(/[^ء-ي]/g,'');if(!k){setRhymes(null);return}setRbusy(true);setRerr(null);try{setRhymes(await ask<Rhyme[]>('rhyme',{q:k,meter:d.meter}))}catch(e){setRerr(e)}setRbusy(false)};
  const findLex=async()=>{if(!normalize(lq))return;const[hits,ment]=await Promise.all([ask<LexHit[]>('lex',{q:lq}),ask<LexHit[]>('mentions',{q:lq})]);setLex({hits:hits.slice(0,5),ment:ment.slice(0,12)})};
  const T=(k:typeof tab,Icon:typeof Music4,l:string)=><button className={tab===k?'on':''} onClick={()=>setTab(k)}><Icon size={14} style={{verticalAlign:'-2px',marginInlineEnd:4}}/>{l}</button>;
  return<aside className="frame plain" style={{position:'sticky',top:'calc(var(--top) + 16px)',padding:'16px 18px'}}>
    <div className="tabs" style={{marginBottom:14}}>{T('arud',Music4,'العروض')}{T('qafiya',Hash,'القافية')}{T('rhyme',Search,'القوافي')}{T('lex',BookA,'المعجم')}{T('notes',StickyNote,'ملاحظات')}</div>
    {tab==='arud'&&<div className="stack small">
      <div><b>البحر المقصود:</b> {d.meter?meterById(d.meter)!.name:'لم تحدده'}{d.meter&&<div className="tiny muted" style={{fontFamily:'var(--f-poem)',fontSize:15}}>{meterById(d.meter)!.feet}</div>}</div>
      <div className="note" style={{padding:'10px 12px'}}><div>{det?<>يغلب على الأبيات المضبوطة بحر <b>{meterById(det.id)!.name}</b> (اطّرد في {arNum(Math.round(det.share*100))}٪ من {arNum(det.tested)} شطرًا).{d.meter&&det.id!==d.meter?' وهو يخالف البحر الذي اخترته.':''}{!d.meter&&<> <button className="gold" style={{textDecoration:'underline'}} onClick={()=>set({meter:det.id})}>اعتمده</button></>}</>:'لا يكفي الضبط بعدُ لاقتراح بحر. التقطيع يحتاج إلى الشكل، فاضبط الحروف ولا سيما السواكن.'}</div></div>
      <div style={{borderTop:'1px solid var(--line)',paddingTop:12}}><b>تقطيع يدوي</b><p className="tiny muted">اكتب شطرًا مشكولًا واختر بحرًا لترى تفعيلاته.</p>
        <input className="input poem-font" style={{fontSize:18,marginTop:6}} value={manual} onChange={e=>setManual(e.target.value)} placeholder="شطر مشكول…" aria-label="شطر للتقطيع"/>
        <select className="select" style={{marginTop:6}} value={mm} onChange={e=>setMm(e.target.value)} aria-label="البحر">{METERS.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
        {manual.trim()&&<div style={{marginTop:8}}>{(()=>{const r=scanHemistich(manual,meterById(mm)!);return r?<div className="feet">{r.feet.map((f,i)=><div className="foot" key={i}><span className="ft">{f.text}</span><span className="fp">{symbols(f.pat)}</span><span className="fn">{f.name}</span></div>)}</div>:<p className="tiny" style={{color:'var(--warn)'}}>لا يطّرد على {meterById(mm)!.name}.</p>})()}</div>}
      </div>
      <p className="tiny muted">التقطيع آلي ويخطئ في النص غير المضبوط، فهو عون للكاتب لا حكم عليه.</p>
    </div>}
    {tab==='qafiya'&&<div className="stack small">
      <div><b>الروي المقصود:</b> {d.rawi||'لم تحدده'}</div>
      <div className="note" style={{padding:'10px 12px'}}><div>{raw?<>الروي الغالب في أواخر الأعجاز: <b style={{fontFamily:'var(--f-poem)',fontSize:18}}>{raw.rawi}</b> ({arNum(Math.round(raw.share*100))}٪).{!d.rawi&&<> <button className="gold" style={{textDecoration:'underline'}} onClick={()=>set({rawi:raw.rawi})}>اعتمده</button></>}</>:ends.length<2?'اكتب بيتين على الأقل.':'لا يطّرد حرف واحد في أواخر الأبيات بعد.'}</div></div>
      {d.rawi&&<ul style={{listStyle:'none',padding:0,margin:0}}>{d.verses.map((v,i)=>{const w=(v[1]||'').trim().split(/\s+/).at(-1)||'';if(!w)return null;const r=detectRawi([w,w]);const ok=r?.rawi===d.rawi;return<li key={i} className="row-flex" style={{justifyContent:'space-between',padding:'4px 0',borderBottom:'1px dashed var(--line)'}}><span>{arNum(i+1)}. <span className="poem-font" style={{fontSize:17}}>{w}</span></span><span className={`tag ${ok?'ok':'warn'}`}>{ok?'موافق':'مخالف'}</span></li>})}</ul>}
      <button className="btn sm" onClick={()=>{setTab('rhyme');const k=stripMarks(lastWord).slice(-2);setRq(k);void findRhymes(k)}} disabled={!lastWord}><Search/>قوافٍ على «{stripMarks(lastWord).slice(-2)||'…'}»</button>
    </div>}
    {tab==='rhyme'&&<div className="stack small">
      <p className="tiny muted">معجم قواف مستخرج من أواخر الأبيات في دواوين المكتبة{d.meter?`، مقصور على بحر ${meterById(d.meter)!.name}`:''}. اكتب الحرف الأخير أو الحرفين.</p>
      <div className="row-flex" style={{flexWrap:'nowrap'}}><input className="input poem-font" style={{fontSize:18}} value={rq} onChange={e=>setRq(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void findRhymes()}} placeholder="مثال: ـيلُ أو مُ" aria-label="آخر الكلمة"/><button className="btn" onClick={()=>void findRhymes()}><Search/></button></div>
      {rerr?<ErrorBox error={rerr}/>:rbusy?<Loading label="يُفهرس الدواوين أول مرة…"/>:rhymes&&(rhymes.length?<><div className="tiny muted">{arNum(rhymes.length)} كلمة، مرتبة بكثرة ورودها قافيةً</div><div className="chips" style={{maxHeight:300,overflowY:'auto'}}>{rhymes.map(r=><A key={r.w} to={`poem/${r.id}?v=${r.i+1}`} className="chip poem-font" title={`${r.a} … ${r.b} — ${poem(r.id)?.poet.name}`}>{r.w}<span className="muted">{arNum(r.n)}</span></A>)}</div></>:<p className="muted">لا قوافي بهذه النهاية{d.meter?' في هذا البحر':''}.</p>)}
    </div>}
    {tab==='lex'&&<div className="stack small">
      <p className="tiny muted">ابحث عن مادة الكلمة، وعن المواد التي تشرح بها، فهي أقرب ما يتاح من المترادفات في «مختار الصحاح».</p>
      <div className="row-flex" style={{flexWrap:'nowrap'}}><input className="input poem-font" style={{fontSize:18}} value={lq} onChange={e=>setLq(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void findLex()}} placeholder="كلمة…" aria-label="كلمة للبحث"/><button className="btn" onClick={()=>void findLex()}><Search/></button></div>
      {lex&&<>{lex.hits.length?<ul className="index">{lex.hits.map(h=><li key={h.root}><A to={`lexicon/${encodeURIComponent(h.root)}`} className="irow" ><div className="grow"><b className="poem-font" style={{fontSize:17}}>{h.root}</b><div className="tiny muted" style={{lineHeight:1.7}}>{h.text.slice(0,110)}…</div></div></A></li>)}</ul>:<p className="muted">لا مادة مطابقة.</p>}
        {lex.ment.length>0&&<><b style={{display:'block',marginTop:10}}>مواد تشرح بهذا اللفظ</b><div className="chips">{lex.ment.map(h=><A key={h.root} to={`lexicon/${encodeURIComponent(h.root)}`} className="chip poem-font" title={h.text}>{h.root}</A>)}</div></>}</>}
    </div>}
    {tab==='notes'&&<textarea className="textarea" rows={12} value={d.notes} onChange={e=>set({notes:e.target.value})} placeholder="مسودات، مناسبة القصيدة، معانٍ تريد بلوغها…" aria-label="ملاحظات"/>}
  </aside>;
}
function Versions({d,onClose,restore}:{d:Draft;onClose:()=>void;restore:(i:number)=>void}){
  const[cmp,setCmp]=useState<number|null>(null);
  const v=cmp!==null?d.versions[cmp]:null;
  return<Sheet title={v?`مقارنة: ${v.label}`:'النسخ المحفوظة'} onClose={onClose}>
    {v?<>
      <button className="btn sm ghost" onClick={()=>setCmp(null)}>→ كل النسخ</button>
      <p className="small muted" style={{margin:'10px 0'}}>المحذوف من النسخة القديمة بالأحمر، والمضاف في الحالية بالأخضر.</p>
      <div className="diff poem-font" style={{fontSize:18,lineHeight:2.1}}>{Array.from({length:Math.max(v.verses.length,d.verses.length)},(_,i)=>{const o=v.verses[i]??['',''],n=d.verses[i]??['',''];return<div key={i} style={{borderBottom:'1px dashed var(--line)',padding:'4px 0'}}><span className="tiny muted" style={{fontFamily:'var(--f-ui)'}}>{arNum(i+1)} </span>{[0,1].map(k=><span key={k}>{k===1&&<span className="gold"> ۞ </span>}{diffWords(o[k],n[k]).map((p,j)=>p.k==='same'?p.t+' ':p.k==='add'?<ins key={j}>{p.t} </ins>:<del key={j}>{p.t} </del>)}</span>)}</div>})}</div>
      <button className="btn" style={{marginTop:16}} onClick={()=>restore(cmp!)}><RotateCcw/>استعد هذه النسخة</button>
    </>:d.versions.length?<ul className="index">{[...d.versions].map((x,i)=>[x,i] as const).reverse().map(([x,i])=><li key={x.at}><div className="irow"><div className="grow"><div style={{fontWeight:500}}>{x.label}</div><div className="s"><span>{when(x.at)}</span><span>{nVerses(x.verses.filter(v=>v[0]||v[1]).length)}</span></div></div><button className="btn sm" onClick={()=>setCmp(i)}><GitCompare/>قارن</button></div></li>)}</ul>
      :<Empty icon={<History/>} title="لا نسخ محفوظة">احفظ نسخة قبل تعديل كبير لتعود إليها أو تقارن بها.</Empty>}
  </Sheet>;
}
function Editor({id}:{id:string}){
  const d=useData(x=>x.drafts[id]);useTitle(d?.title||'قصيدة جديدة');
  const[ver,setVer]=useState(false);const[scan,setScan]=useState(true);
  const rows=useRef<HTMLDivElement>(null);
  const cols=useData(x=>[...new Set(Object.values(x.drafts).map(y=>y.collection).filter(Boolean))].join('|'));
  const typed=useRef(false);
  useEffect(()=>()=>{if(typed.current)track('wrote')},[]);
  if(!d)return<div className="page"><ErrorBox error={new Error('هذه القصيدة غير موجودة في محبرتك.')} retry={()=>go('ink')}/></div>;
  const set=(p:Partial<Draft>)=>{typed.current=true;const cur=get().drafts[id];if(cur)put('drafts',id,{...cur,...p,at:Date.now()})};
  const setV=(i:number,k:0|1,val:string)=>{const vs=d.verses.map(v=>[...v] as [string,string]);vs[i][k]=val;set({verses:vs})};
  const focusCell=(i:number,k:number)=>setTimeout(()=>rows.current?.querySelector<HTMLInputElement>(`[data-c="${i}-${k}"]`)?.focus());
  const add=(at=d.verses.length)=>{const vs=[...d.verses];vs.splice(at,0,['','']);set({verses:vs});focusCell(at,0)};
  const remove=async(i:number)=>{const v=d.verses[i];if((v[0]||v[1])&&!await confirm({title:'حذف البيت؟',body:<span className="poem-font" style={{fontSize:19}}>{v[0]} … {v[1]}</span>,ok:'احذف',danger:true}))return;const vs=d.verses.filter((_,j)=>j!==i);set({verses:vs.length?vs:[['','']]})};
  const move=(i:number,j:number)=>{if(j<0||j>=d.verses.length)return;const vs=[...d.verses];[vs[i],vs[j]]=[vs[j],vs[i]];set({verses:vs})};
  const snapshot=(label?:string)=>{const cur=get().drafts[id]!;set({versions:[...cur.versions,{at:Date.now(),label:label||`نسخة ${arNum(cur.versions.length+1)}`,title:cur.title,verses:cur.verses.map(v=>[...v] as [string,string])}].slice(-100)});toast('حُفظت نسخة من القصيدة')};
  const restore=async(i:number)=>{const v=d.versions[i];if(!await confirm({title:'استعادة النسخة؟',body:'ستُحفظ القصيدة الحالية نسخةً أولًا، ثم يُستبدل النص بالنسخة المختارة.',ok:'استعد'}))return;snapshot('قبل الاستعادة');const cur=get().drafts[id]!;put('drafts',id,{...cur,title:v.title,verses:v.verses.map(x=>[...x] as [string,string]),at:Date.now()});setVer(false);toast('استُعيدت النسخة')};
  const filled=d.verses.filter(v=>v[0]||v[1]);
  const text=`${d.title||'قصيدة'}\n\n${versesText(filled)}`;
  return<div className="page" style={{maxWidth:1240}}>
    <Crumbs items={[['محبرتي','ink'],[d.title||'قصيدة بلا عنوان']]}/>
    <div className="ink-grid">
      <div>
        <input className="ed-title" value={d.title} onChange={e=>set({title:e.target.value})} placeholder="عنوان القصيدة" aria-label="العنوان"/>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))',gap:10,margin:'14px 0 18px'}}>
          <label className="field"><span>البحر المقصود</span><select className="select" value={d.meter} onChange={e=>set({meter:e.target.value})}><option value="">غير محدد</option>{METERS.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
          <label className="field"><span>الروي</span><input className="input poem-font" style={{fontSize:18}} maxLength={2} value={d.rawi} onChange={e=>set({rawi:e.target.value.trim()})} placeholder="مثل: م"/></label>
          <label className="field"><span>الغرض</span><select className="select" value={PURPOSES.includes(d.purpose)?d.purpose:''} onChange={e=>set({purpose:e.target.value})}>{PURPOSES.map(p=><option key={p} value={p}>{p||'غير محدد'}</option>)}</select></label>
          <label className="field"><span>المجموعة</span><input className="input" list="cols" value={d.collection} onChange={e=>set({collection:e.target.value})} placeholder="مثل: ديوان الصبا"/><datalist id="cols">{cols.split('|').filter(Boolean).map(c=><option key={c} value={c}/>)}</datalist></label>
        </div>
        <div className="row-flex" style={{marginBottom:10}}>
          <button className="btn sm" onClick={()=>snapshot()}><Save/>احفظ نسخة</button>
          <button className="btn sm" onClick={()=>setVer(true)}><History/>النسخ ({arNum(d.versions.length)})</button>
          <label className="check small" style={{marginInlineStart:8}}><input type="checkbox" className="switch" checked={scan} onChange={e=>setScan(e.target.checked)}/>التقطيع تحت الأبيات</label>
          <span className="spacer"/>
          <span className="tiny muted">حُفظ تلقائيًا · {when(d.at)}</span>
        </div>
        <div className="frame" style={{padding:'14px 16px'}} ref={rows}>
          <div className="ed-rows">{d.verses.map((v,i)=><div key={i}>
            <div className="ed-row">
              <span className="n">{arNum(i+1)}</span>
              <input data-c={`${i}-0`} value={v[0]} onChange={e=>setV(i,0,e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();focusCell(i,1)}}} placeholder={i===0?'الصدر':''} aria-label={`صدر البيت ${i+1}`}/>
              <span className="sep">۞</span>
              <input data-c={`${i}-1`} value={v[1]} onChange={e=>setV(i,1,e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();i===d.verses.length-1?add():focusCell(i+1,0)}}} placeholder={i===0?'العجز':''} aria-label={`عجز البيت ${i+1}`}/>
              <span className="acts"><button className="ib sm" onClick={()=>move(i,i-1)} aria-label="انقل إلى أعلى"><ArrowUp/></button><button className="ib sm" onClick={()=>move(i,i+1)} aria-label="انقل إلى أسفل"><ArrowDown/></button><button className="ib sm" onClick={()=>add(i+1)} aria-label="أدرج بيتًا بعده"><Plus/></button><button className="ib sm" onClick={()=>void remove(i)} aria-label="احذف البيت"><X/></button></span>
            </div>
            {scan&&d.meter&&(v[0]||v[1])&&<div className="ed-scan" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,padding:'2px 2em 8px'}}><ScanRow h={v[0]} meter={d.meter}/><ScanRow h={v[1]} meter={d.meter}/></div>}
          </div>)}</div>
          <button className="btn sm ghost" style={{marginTop:10}} onClick={()=>add()}><Plus/>بيت جديد</button>
        </div>
        <div className="row-flex" style={{marginTop:16}}>
          <button className="btn sm" disabled={!filled.length} onClick={async()=>toast(await copy(text)?'نُسخت القصيدة':'تعذّر النسخ')}><Copy/>انسخ</button>
          <button className="btn sm" disabled={!filled.length} onClick={()=>saveText(text,`${fileName(d.title||'قصيدة')}.txt`)}><Download/>ملف TXT</button>
          <button className="btn sm" disabled={!filled.length} onClick={()=>print()} title="من نافذة الطباعة اختر «حفظ بصيغة PDF»"><Printer/>طباعة / PDF</button>
          <button className="btn sm" disabled={!filled.length} onClick={async()=>{const r=await shareImage(filled.slice(0,10),get().settings.name||'من محبرتي',d.title);if(r==='saved')toast('نُزّلت صورة القصيدة')}}><Share2/>صورة</button>
          <span className="spacer"/>
          <button className="btn sm danger" onClick={async()=>{if(await confirm({title:'حذف القصيدة نهائيًا؟',body:`ستُحذف «${d.title||'قصيدة بلا عنوان'}» ونسخها المحفوظة من هذا الجهاز. لا يمكن التراجع إلا من نسخة احتياطية.`,ok:'احذف نهائيًا',danger:true})){del('drafts',id);go('ink',true);toast('حُذفت القصيدة')}}}><Trash2/>حذف</button>
        </div>
        <div className="print-only" style={{display:'none'}}/>
      </div>
      <Tools d={d} set={set}/>
    </div>
    {ver&&<Versions d={d} onClose={()=>setVer(false)} restore={i=>void restore(i)}/>}
    <style>{`@media print{.ink-grid aside,.crumbs,.ink-grid .row-flex,.ed-row .acts,.ed-scan{display:none!important}.ed-row input{border:0}.ink-grid{display:block}}`}</style>
  </div>;
}
export default function Ink({parts}:{parts:string[]}){return parts[1]?<Editor key={parts[1]} id={parts[1]}/>:<List/>}
