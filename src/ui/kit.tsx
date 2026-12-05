// مكوّنات مشتركة صغيرة
import{useEffect,useState,useSyncExternalStore,useCallback,useRef,type ReactNode}from'react';
import{ChevronLeft,Info,AlertTriangle,Bookmark,BookmarkCheck,X,RotateCw,Check}from'lucide-react';
import{arNum,verses as nVerses}from'../lib/arabic.ts';
import{meterById}from'../lib/arud.ts';
import{EASE,FLAG,type Meta}from'../lib/data.ts';
import{toggleFav,useFav}from'../lib/store.ts';
import type{FavKind}from'../lib/schema.ts';

export function Logo({size=38,color='#D6BF8B'}:{size?:number;color?:string}){
  return<svg className="brand-mark" width={size} height={size} viewBox="0 0 512 512" aria-hidden="true"><g fill={color}><path d="M96 214C84 322 146 408 252 408C364 408 436 322 418 190L382 150C366 168 358 182 352 200C380 282 338 346 258 346C172 346 118 302 122 218Z"/><path d="M256 106L304 160L256 214L208 160Z"/></g></svg>;
}
export const A=({to,children,className,title,onClick,style}:{to:string;children:ReactNode;className?:string;title?:string;onClick?:()=>void;style?:React.CSSProperties})=><a href={`#/${to}`} className={className} title={title} onClick={onClick} style={style}>{children}</a>;
export function Crumbs({items}:{items:[string,string?][]}){
  return<nav className="crumbs" aria-label="مسار الصفحة">{items.map(([t,to],i)=><span key={i} className="row-flex" style={{gap:6}}>{i>0&&<ChevronLeft/>}{to!==undefined?<A to={to}>{t}</A>:<span aria-current="page">{t}</span>}</span>)}</nav>;
}
export function Section({title,more,children,id}:{title:ReactNode;more?:[string,string];children:ReactNode;id?:string}){
  return<section className="section" id={id}><div className="sh"><h2>{title}</h2>{more&&<A to={more[1]} className="more">{more[0]}<ChevronLeft size={14}/></A>}</div>{children}</section>;
}
export function Empty({icon,title,children,action}:{icon:ReactNode;title:string;children?:ReactNode;action?:ReactNode}){
  return<div className="empty">{icon}<h3>{title}</h3>{children&&<p>{children}</p>}{action}</div>;
}
export const Loading=({label='جارٍ التحميل…'}:{label?:string})=><div className="loading" role="status"><div className="spin"/><span>{label}</span></div>;
export function ErrorBox({error,retry}:{error:unknown;retry?:()=>void}){
  return<div className="empty" role="alert"><AlertTriangle/><h3>تعذّر عرض هذا المحتوى</h3><p>{error instanceof Error?error.message:String(error)}</p>{retry&&<button className="btn" onClick={retry}><RotateCw/>إعادة المحاولة</button>}</div>;
}
export const NoteBox=({children,warn}:{children:ReactNode;warn?:boolean})=><div className={`note${warn?' warn':''}`}>{warn?<AlertTriangle/>:<Info/>}<div>{children}</div></div>;

/** تحميل غير متزامن مع حالات واضحة وإعادة محاولة */
export function useAsync<T>(fn:()=>Promise<T>,deps:unknown[]){
  const[s,setS]=useState<{data?:T;error?:unknown;loading:boolean}>({loading:true});
  const[n,setN]=useState(0);
  useEffect(()=>{let live=true;setS(p=>({data:p.data,loading:true}));fn().then(data=>live&&setS({data,loading:false}),error=>live&&setS({error,loading:false}));return()=>{live=false}// eslint-disable-next-line react-hooks/exhaustive-deps
  },[...deps,n]);
  return{...s,retry:useCallback(()=>setN(x=>x+1),[])};
}
export function Async<T>({state,children,label}:{state:{data?:T;error?:unknown;loading:boolean;retry:()=>void};children:(d:T)=>ReactNode;label?:string}){
  if(state.error)return<ErrorBox error={state.error} retry={state.retry}/>;
  if(state.data===undefined)return<Loading label={label}/>;
  return<>{children(state.data)}</>;
}

// ---------- الإشعارات ----------
interface T{id:number;text:string;act?:[string,()=>void]}
let toasts:T[]=[],tid=0;const tsubs=new Set<()=>void>();
export function toast(text:string,act?:[string,()=>void],ms=3200){const t={id:++tid,text,act};toasts=[...toasts,t].slice(-3);tsubs.forEach(f=>f());setTimeout(()=>{toasts=toasts.filter(x=>x.id!==t.id);tsubs.forEach(f=>f())},ms)}
export function Toasts(){
  const list=useSyncExternalStore(f=>{tsubs.add(f);return()=>{tsubs.delete(f)}},()=>toasts);
  return<div className="toasts" role="status" aria-live="polite">{list.map(t=><div className="toast" key={t.id}><Check/><span>{t.text}</span>{t.act&&<button onClick={()=>{t.act![1]();toasts=toasts.filter(x=>x.id!==t.id);tsubs.forEach(f=>f())}}>{t.act[0]}</button>}</div>)}</div>;
}

// ---------- اللوح الجانبي والحوار ----------
export function Sheet({title,onClose,children,footer,label}:{title:ReactNode;onClose:()=>void;children:ReactNode;footer?:ReactNode;label?:string}){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const prev=document.activeElement as HTMLElement|null;ref.current?.focus();
    const k=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();onClose()}};
    addEventListener('keydown',k);return()=>{removeEventListener('keydown',k);prev?.focus?.()};
  },[onClose]);
  return<><div className="scrim" onClick={onClose}/><div className="sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}>
    <div className="sheet-h"><h3>{title}</h3><button className="ib" onClick={onClose} aria-label="إغلاق"><X/></button></div>
    <div className="sheet-b">{children}</div>{footer&&<div className="sheet-f">{footer}</div>}
  </div></>;
}
let confirmFn:((o:{title:string;body:ReactNode;ok:string;danger?:boolean})=>Promise<boolean>)|null=null;
export const confirm=(o:{title:string;body:ReactNode;ok:string;danger?:boolean})=>confirmFn?confirmFn(o):Promise.resolve(window.confirm(o.title));
export function ConfirmHost(){
  const[s,setS]=useState<{title:string;body:ReactNode;ok:string;danger?:boolean;res:(v:boolean)=>void}|null>(null);
  useEffect(()=>{confirmFn=o=>new Promise(res=>setS({...o,res}));return()=>{confirmFn=null}},[]);
  if(!s)return null;const done=(v:boolean)=>{s.res(v);setS(null)};
  return<Sheet title={s.title} onClose={()=>done(false)} label={s.title} footer={<><button className={`btn primary${s.danger?' danger':''}`} onClick={()=>done(true)}>{s.ok}</button><button className="btn ghost" onClick={()=>done(false)}>إلغاء</button></>}><div className="prose" style={{fontSize:16}}>{s.body}</div></Sheet>;
}

// ---------- عناصر المحتوى ----------
export function MeterTag({m,full}:{m:Meta;full?:boolean}){
  const d=meterById(m.meter);
  if(!d)return full?<span className="tag" title="لم يبلغ التقطيع الآلي حدّ الجزم بالبحر">البحر غير محدد</span>:null;
  return<span className="tag gold" title={`حُسب بالتقطيع الآلي: اطّرد في ${arNum(Math.round(m.share*100))}٪ من ${arNum(m.tested)} شطرًا مختبرًا`}>{d.name}</span>;
}
export function PoemItem({m,i,extra}:{m:Meta;i?:number;extra?:ReactNode}){
  return<li><A to={`poem/${m.id}`} className="irow">
    {i!==undefined&&<span className="num">{arNum(i)}</span>}
    <div className="grow"><div className="t clip">{m.title}</div>
      <div className="s"><span>{m.poet.name}</span>{m.meter&&<span>{meterById(m.meter)?.name}</span>}{m.rawi&&<span>رويّها {m.rawi}</span>}{m.purpose&&<span>{m.purpose}</span>}{extra}</div></div>
    <div className="end">{m.flags&FLAG.muallaqa?<span className="tag gold">معلّقة</span>:null}{m.flags&FLAG.partial?<span className="tag">مقتطف</span>:null}<span>{nVerses(m.n)}</span></div>
  </A></li>;
}
export function FavBtn({kind,id,label,sm}:{kind:FavKind;id:string;label?:boolean;sm?:boolean}){
  const on=useFav(kind,id);
  const f=()=>toast(toggleFav(kind,id)?'أُضيف إلى المحفوظات':'أُزيل من المحفوظات');
  const Icon=on?BookmarkCheck:Bookmark;
  return label?<button className={`btn${sm?' sm':''}${on?' on':''}`} onClick={f} aria-pressed={on}><Icon/>{on?'محفوظ':'احفظ'}</button>:<button className={`ib${on?' on':''}${sm?' sm':''}`} onClick={f} aria-pressed={on} aria-label={on?'إزالة من المحفوظات':'حفظ'} title={on?'إزالة من المحفوظات':'حفظ'}><Icon/></button>;
}
export const easeLabel=(e:number)=>EASE[e]||'';
export function NamePanel({name,sm}:{name:string;sm?:boolean}){return<div className={`namepanel${sm?' sm':''}`} aria-hidden="true">{sm?name.split(' ').filter(w=>!/^(بن|ابن|أبو|أبي)$/.test(w))[0]:name}</div>}
export function Cover({title,author,i=0}:{title:string;author:string;i?:number}){return<div className={`cover${['',' alt',' alt2'][i%3]}`}><b>{title}</b><span>{author}</span></div>}
export const useTitle=(t:string)=>{useEffect(()=>{document.title=t?`${t} · دِيوَان`:'دِيوَان | في رحاب البيان العربي'},[t])};
