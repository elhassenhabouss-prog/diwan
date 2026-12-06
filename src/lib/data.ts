// طبقة المحتوى: فهرس يُحمَّل مرة واحدة، ونصوص تُجلب عند الحاجة. لا تعرف شيئًا عن الواجهة.
export interface Era{id:string;name:string;span:string;years:string;img:string;short:string;intro:string[];traits:string[];purposes:string[];schools:[string,string][];events:[string,string][];books:string[];note?:string}
export interface Poet{id:string;name:string;full:string;title:string|null;era:string;born:string|null;died:string|null;home:string;life:string|null;rank:string|null;style:string[];purposes:string[];count:number;verses:number;links:[string,string][];excluded:number;filtered?:boolean;disputed?:boolean;stub?:boolean;fem?:boolean;img?:string}
export type PoemRow=[id:string,poet:string,title:string,count:number,meter:string|0,share:number,rawi:string|0,ease:number,flags:number,purpose:string|0,tested:number];
export interface Meta{id:string;poet:Poet;title:string;n:number;meter:string|null;share:number;rawi:string|null;ease:number;flags:number;purpose:string|null;tested:number}
export interface Note{m:string;vo?:[string,string][];b?:string;c?:string}
export interface Daily{poem:string;i:number;a:string;b:string;poet:string;note:Note}
export interface Book{id:string;title:string;author:string;died:string;about:string;why:string;lexicon:boolean;chapters:string[]|null;chunk?:number;dropped?:number;start?:number;source?:{name:string;url:string;date:string};chars?:number}
export interface Khabar{id:string;title:string;kind:string;book:string;text:string[];grade:'ثابت'|'رواية'|'مختلف';note:string;url:string;at:string}
export interface Verse{poem:string;i:number;a:string;b:string;poet:string}
export interface Block{p?:string;h?:string;l?:string[];v?:Verse;a?:string}
export interface Quiz{t:string;o:string[];a:number;why:string}
export interface Lesson{id:string;title:string;body:Block[];quiz?:Quiz[]}
export interface Track{id:string;name:string;desc:string;lessons:Lesson[]}
export interface Credit{ar:string;file:string;url:string;artist:string;license:string}
export interface Catalog{eras:Era[];poets:Poet[];poems:PoemRow[];featured:{id:string;a:string;b:string}[];daily:Daily[];fawaid:[string,string,string][];books:Book[];akhbar:Khabar[];tracks:Track[];credits:Record<string,Credit>;stats:{poems:number;verses:number;poets:number;metered:number;excluded:number};built:string;files:string[];v:string}
export interface PoemText{v:[string,string][];src:{name:string;title:string;url:string;rev?:number;date?:string};ctx?:string}
export interface Chapter{t:string[];u:string}

export let cat:Catalog;
export let metas:Meta[]=[];
const byId=new Map<string,Meta>(),poetMap=new Map<string,Poet>();
export const FLAG={muallaqa:1,partial:2,featured:4,muwashah:8};
const base=()=>new URL('./content/',document.baseURI).href;
export const contentUrl=(f:string)=>`${base()}${f}?v=${cat.v}`;
export const img=(k:string,small=false)=>new URL(`./img/${k}${small?'-s':''}.webp?v=${cat?.v??''}`,document.baseURI).href;

async function getJSON<T>(url:string):Promise<T>{
  const r=await fetch(url);
  if(!r.ok)throw new Error(`تعذّر تحميل الملف (${r.status})`);
  return r.json();
}
export async function loadCatalog(){
  cat=await getJSON<Catalog>(`${base()}catalog.json`);
  cat.poets.forEach(p=>poetMap.set(p.id,p));
  metas=cat.poems.map(r=>{const m:Meta={id:r[0],poet:poetMap.get(r[1])!,title:r[2],n:r[3],meter:r[4]||null,share:r[5],rawi:r[6]||null,ease:r[7],flags:r[8],purpose:r[9]||null,tested:r[10]};byId.set(m.id,m);return m});
}
/** «ت ٣٥٤هـ» أو لا شيء إن لم يُعرف تاريخ الوفاة */
export const diedShort=(p:Poet)=>p.died?`ت ${p.died.split('/')[0].trim()}`:'';
export const poem=(id:string)=>byId.get(id);
export const poet=(id:string)=>poetMap.get(id);
export const era=(id:string)=>cat.eras.find(e=>e.id===id);
export const book=(id:string)=>cat.books.find(b=>b.id===id);
export const khabar=(id:string)=>cat.akhbar.find(a=>a.id===id);
export const noteFor=(id:string,i:number)=>cat.daily.find(d=>d.poem===id&&d.i===i)?.note;
export const lessonOf=(id:string)=>{for(const t of cat.tracks){const i=t.lessons.findIndex(l=>l.id===id);if(i>=0)return{track:t,lesson:t.lessons[i],next:t.lessons[i+1],prev:t.lessons[i-1]}}return null};

// وعود مخزّنة: الملف الواحد يُجلب مرة، والفشل لا يُخزَّن حتى تنجح إعادة المحاولة
const cache=new Map<string,Promise<unknown>>();
export function file<T>(f:string):Promise<T>{
  let p=cache.get(f) as Promise<T>|undefined;
  if(!p){p=getJSON<T>(contentUrl(f));cache.set(f,p);p.catch(()=>cache.delete(f))}
  return p;
}
/** علامة الشطر الساقط في المصدر: نعرضها صراحةً ولا نكمل الشطر من عندنا */
export const LOST='…… شطر ساقط ……';
const lostCache=new WeakSet<object>();
const markLost=(d:Record<string,PoemText>)=>{if(!lostCache.has(d)){for(const t of Object.values(d))for(const x of t.v)if(!x[0].trim()&&x[1])x[0]=LOST;lostCache.add(d)}return d};
export const poetTexts=(poetId:string)=>file<Record<string,PoemText>>(`poems/${poetId}.json`).then(markLost);
export const poemText=async(id:string)=>{const m=poem(id);if(!m)throw new Error('القصيدة غير موجودة في الفهرس.');const t=(await poetTexts(m.poet.id))[id];if(!t)throw new Error('نص القصيدة غير موجود.');return t};
export const bookChunk=(b:Book,ch:number)=>file<Chapter[]>(`books/${b.id}-${Math.floor(ch/b.chunk!)}.json`);

// اختيار يومي ثابت طوال اليوم المحلي، ويتغير كل يوم
export const dayNumber=(d=new Date())=>Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5);
export const ofDay=<T,>(a:T[],step=7,salt=0):T=>a[(((dayNumber()+salt)*step)%a.length+a.length)%a.length];
export const dateKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const EASE=['','ميسورة','متوسطة','عالية اللغة'];
export const todayLabel=()=>new Intl.DateTimeFormat('ar-u-nu-arab',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());
export const hijriLabel=()=>{try{return new Intl.DateTimeFormat('ar-u-ca-islamic-umalqura-nu-arab',{day:'numeric',month:'long',year:'numeric'}).format(new Date())}catch{return''}};
