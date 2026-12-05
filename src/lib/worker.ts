/// <reference lib="webworker" />
// عامل البحث: يفهرس النصوص خارج خيط الواجهة، ويبني منها معجم القوافي ومداخل «مختار الصحاح»
import{normalize,stripMarks}from'./arabic.ts';
import{matchLine,nearWords,rhymeKey}from'./find.ts';
interface P{id:string;poet:string;meter:string|0}
interface Row{p:P;v:[string,string][];n:string[]}
interface Lex{roots:[string,number,number][];text:string[];norm:string[];heads:Map<string,number[]>}
let rows:Row[]=[],poems:P[]=[],base='',ver='';
const vocab=new Map<string,number>();
let ready:Promise<void>|null=null,lex:Lex|null=null,lexReady:Promise<void>|null=null;
const send=(m:unknown)=>postMessage(m);
const json=async(f:string)=>{const r=await fetch(`${base}${f}?v=${ver}`);if(!r.ok)throw new Error(String(r.status));return r.json()};

async function build(){
  const by=new Map<string,P[]>();
  poems.forEach(p=>{let a=by.get(p.poet);if(!a)by.set(p.poet,a=[]);a.push(p)});
  const queue=[...by.keys()],got=new Map<string,Row[]>();let done=0,failed=0;
  vocab.clear();
  const next=async():Promise<void>=>{
    const id=queue.shift();if(!id)return;
    try{
      const d=await json(`poems/${id}.json`),out:Row[]=[];
      for(const p of by.get(id)!){
        const t=d[p.id];if(!t)continue;
        const n=t.v.map((x:string[])=>normalize(x[0]+' '+x[1]));out.push({p,v:t.v,n});
        for(const l of n)for(const w of l.split(' '))vocab.set(w,(vocab.get(w)||0)+1);
      }
      got.set(id,out);
    }catch{failed++}
    send({type:'progress',done:++done,total:by.size});
    return next();
  };
  await Promise.all([next(),next(),next(),next()]);
  rows=[...by.keys()].flatMap(id=>got.get(id)||[]);
  if(failed){ready=null;if(!rows.length)throw new Error('offline')}
}
async function buildLex(){
  const roots=await json('lexicon/index.json') as[string,number,number][];
  const n=Math.max(...roots.map(r=>r[1]))+1;
  const files=await Promise.all(Array.from({length:n},(_,i)=>json(`lexicon/${i}.json`))) as string[][][];
  const text=roots.map(r=>files[r[1]][r[2]].join('\n')),heads=new Map<string,number[]>();
  // الكلمات المضبوطة بين قوسين هي مداخل المادة في مختار الصحاح
  text.forEach((t,i)=>{for(const m of t.matchAll(/\(([^()]{2,40})\)/g))for(const w of normalize(m[1]).split(' ')){const k=w.replace(/^ال(?=..)/,'');const a=heads.get(k);if(!a)heads.set(k,[i]);else if(a.at(-1)!==i)a.push(i)}});
  lex={roots,text,norm:text.map(t=>normalize(t)),heads};
}
const needLex=()=>lexReady??=buildLex().catch(e=>{lexReady=null;throw e});
const needText=()=>ready??=build().catch(e=>{ready=null;throw e});

function lexSearch(q:string){
  const L=lex!,seen=new Map<number,number>(),add=(i:number,s:number)=>{if((seen.get(i)??99)>s)seen.set(i,s)};
  const bare=q.replace(/^(وال|فال|بال|كال|ال|لل)(?=..)/,'');
  const forms=[...new Set([q,bare,q.replace(/^[وفبكلس](?=...)/,''),bare.replace(/(ها|هم|هن|كم|نا|ين|ون|ان|ات|وا|ه|ك|ي|ت|ا)$/,'')])].filter(x=>x.length>1);
  L.roots.forEach((r,i)=>{const k=normalize(r[0]);if(k===q)add(i,0);else if(forms.includes(k))add(i,1)});
  forms.forEach((f,j)=>L.heads.get(f)?.forEach(i=>add(i,2+j)));
  // جذر محتمل بحذف حروف الزيادة الشائعة
  if(seen.size<3)for(const f of forms){const c=f.replace(/^(مست|است|مت|ان|م|ت|ا|ي)(?=...)/,'').replace(/(?<=.)[اوي](?=.)/g,'');if(c.length===3)L.roots.forEach((r,i)=>{if(normalize(r[0])===c)add(i,9)})}
  if(seen.size<5)L.roots.forEach((r,i)=>{if(normalize(r[0]).startsWith(q))add(i,12)});
  return[...seen].sort((a,b)=>a[1]-b[1]||a[0]-b[0]).slice(0,30).map(([i])=>({root:L.roots[i][0],text:L.text[i].slice(0,160)}));
}
function mentions(q:string){
  const L=lex!,out:{root:string;text:string}[]=[],re=new RegExp(`(^| )(ال|و|ف|ب|ل|وال|بال)?${q}( |$)`);
  for(let i=0;i<L.norm.length&&out.length<40;i++){
    if(!re.test(L.norm[i]))continue;
    const w=L.text[i].split(/\s+/),k=Math.max(0,w.findIndex(x=>normalize(x).replace(/^(وال|بال|ال|و|ب|ف|ل)/,'')===q.replace(/^ال/,'')));
    out.push({root:L.roots[i][0],text:(k>9?'… ':'')+w.slice(Math.max(0,k-9),k+12).join(' ')+' …'});
  }
  return out;
}
function search(raw:string,ids?:string[]){
  const q=normalize(raw);if(q.length<2)return{hits:[],total:0,near:[]};
  const toks=q.split(' '),only=ids?new Set(ids):null,hits:{id:string;i:number;a:string;b:string;s:number}[]=[];let total=0;
  for(const r of rows){
    if(only&&!only.has(r.p.id))continue;
    for(let i=0;i<r.n.length;i++){const s=matchLine(r.n[i],q,toks);if(s<0)continue;total++;if(hits.length<1500)hits.push({id:r.p.id,i,a:r.v[i][0],b:r.v[i][1],s})}
  }
  hits.sort((a,b)=>a.s-b.s);
  return{hits:hits.slice(0,300),total,near:total<3?nearWords(toks,vocab):[]};
}
function rhyme(q:string,meter:string){
  const key=rhymeKey(q);if(!key)return[];
  const out=new Map<string,{w:string;n:number;id:string;i:number;a:string;b:string}>();
  for(const r of rows){
    if(meter&&r.p.meter!==meter)continue;
    r.v.forEach((x,i)=>{
      const w=((x[1]||x[0]).trim().split(/\s+/).at(-1)||'').replace(/[^ء-ٰٟ]/g,'');
      if(!w||!rhymeKey(w).endsWith(key))return;
      const bare=stripMarks(w),e=out.get(bare);
      if(e)e.n++;else out.set(bare,{w:bare,n:1,id:r.p.id,i,a:x[0],b:x[1]});
    });
  }
  return[...out.values()].sort((a,b)=>b.n-a.n||a.w.localeCompare(b.w,'ar')).slice(0,300);
}
async function handle(m:{op:string;[k:string]:unknown}){
  switch(m.op){
    case'init':base=m.base as string;ver=m.v as string;poems=m.poems as P[];return null;
    case'lex':{await needLex();const q=normalize(m.q as string);return q?lexSearch(q):[]}
    case'mentions':{await needLex();const q=normalize(m.q as string);return q.length>1?mentions(q):[]}
    case'entry':{await needLex();const L=lex!,i=L.roots.findIndex(r=>r[0]===m.root);return i<0?null:{root:L.roots[i][0],text:L.text[i].split('\n'),prev:L.roots[i-1]?.[0],next:L.roots[i+1]?.[0]}}
    case'roots':{await needLex();return lex!.roots.map(r=>r[0])}
    case'search':await needText();return search(m.q as string,m.ids as string[]|undefined);
    case'rhyme':await needText();return rhyme(m.q as string,(m.meter as string)||'');
    case'warm':await needText();return rows.length;
  }
  throw new Error('عملية غير معروفة');
}
onmessage=async e=>{
  try{send({id:e.data.id,res:await handle(e.data)})}
  catch{send({id:e.data.id,err:navigator.onLine?'تعذّر تحميل ملفات البحث. أعد المحاولة.':'لا يوجد اتصال بالإنترنت، ولم تُنزَّل المكتبة كاملة على هذا الجهاز بعد.'})}
};
