// شكل بيانات المستخدم والتحقق منها. مستقل عن الواجهة وعن قاعدة البيانات حتى يُختبر وحده.
export type Theme='auto'|'light'|'dark';
export type PoemFont='amiri'|'naskh'|'plex';
export type ReaderBg='auto'|'ivory'|'white'|'green'|'black';
export interface Settings{theme:Theme;scale:number;font:PoemFont;bg:ReaderBg;tashkeel:boolean;explain:boolean;hero:string;photos:boolean;keepRecents:boolean;goalDay:number;goalWeek:number;reminder:boolean;reminderAt:string;interests:string[];name:string}
export const DEFAULTS:Settings={theme:'auto',scale:1,font:'amiri',bg:'auto',tashkeel:true,explain:false,hero:'auto',photos:true,keepRecents:true,goalDay:2,goalWeek:10,reminder:false,reminderAt:'20:00',interests:[],name:''};
export type FavKind='poem'|'poet'|'book'|'khabar'|'lesson';
export interface Fav{kind:FavKind;id:string;at:number}
export interface SavedVerse{poem:string;i:number;a:string;b:string;at:number}
export interface UserNote{text:string;at:number}
export interface Progress{i:number;n:number;at:number;done:boolean}
export interface BookState{status:'want'|'reading'|'done';ch:number;y:number;at:number}
export interface Version{at:number;label:string;title:string;verses:[string,string][]}
export interface Draft{id:string;title:string;purpose:string;meter:string;rawi:string;collection:string;notes:string;verses:[string,string][];versions:Version[];created:number;at:number}
export interface Card{box:number;due:string;seen:number;lapses:number}
export interface MemoPlan{perDay:number;at:number;cards:Record<string,Card>}
export interface Word{root:string;word:string;note:string;at:number}
export interface LessonState{best:number;total:number;at:number}
export interface Day{read:number;memo:number;review:number;wrote:number}
export interface PdfMeta{id:string;name:string;size:number;page:number;pages:number;at:number}
export interface UserData{
  settings:Settings;favs:Record<string,Fav>;verses:Record<string,SavedVerse>;notes:Record<string,UserNote>;progress:Record<string,Progress>;
  books:Record<string,BookState>;drafts:Record<string,Draft>;memo:Record<string,MemoPlan>;words:Record<string,Word>;lessons:Record<string,LessonState>;
  recents:string[];days:Record<string,Day>;pdfs:Record<string,PdfMeta>;
}
export const EMPTY=():UserData=>({settings:{...DEFAULTS},favs:{},verses:{},notes:{},progress:{},books:{},drafts:{},memo:{},words:{},lessons:{},recents:[],days:{},pdfs:{}});
export const SLICES=Object.keys(EMPTY()) as(keyof UserData)[];
export type DictKey=Exclude<keyof UserData,'settings'|'recents'>;

type Check=(v:unknown)=>boolean;
const isObj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const S=(max=400):Check=>v=>typeof v==='string'&&v.length<=max;
const N:Check=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const B:Check=v=>typeof v==='boolean';
const one=(...a:string[]):Check=>v=>a.includes(v as string);
const shape=(s:Record<string,Check>):Check=>v=>isObj(v)&&Object.entries(s).every(([k,c])=>c(v[k]));
const list=(c:Check,max=20000):Check=>v=>Array.isArray(v)&&v.length<=max&&v.every(c);
const pair:Check=v=>Array.isArray(v)&&v.length===2&&v.every(S(600));
const day:Check=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v);
const dict=(c:Check):Check=>v=>isObj(v)&&Object.values(v).every(c);
const ITEM:Record<DictKey,Check>={
  favs:shape({kind:one('poem','poet','book','khabar','lesson'),id:S(),at:N}),
  verses:shape({poem:S(),i:N,a:S(600),b:S(600),at:N}),
  notes:shape({text:S(50000),at:N}),
  progress:shape({i:N,n:N,at:N,done:B}),
  books:shape({status:one('want','reading','done'),ch:N,y:N,at:N}),
  drafts:shape({id:S(),title:S(),purpose:S(),meter:S(),rawi:S(),collection:S(),notes:S(50000),verses:list(pair),versions:list(shape({at:N,label:S(),title:S(),verses:list(pair)}),200),created:N,at:N}),
  memo:shape({perDay:N,at:N,cards:dict(shape({box:N,due:day,seen:N,lapses:N}))}),
  words:shape({root:S(),word:S(),note:S(50000),at:N}),
  lessons:shape({best:N,total:N,at:N}),
  days:shape({read:N,memo:N,review:N,wrote:N}),
  pdfs:shape({id:S(),name:S(),size:N,page:N,pages:N,at:N}),
};
const SETTING:Record<keyof Settings,Check>={theme:one('auto','light','dark'),scale:v=>N(v)&&(v as number)>=.7&&(v as number)<=1.8,font:one('amiri','naskh','plex'),bg:one('auto','ivory','white','green','black'),tashkeel:B,explain:B,hero:S(),photos:B,keepRecents:B,goalDay:v=>N(v)&&(v as number)<=50,goalWeek:v=>N(v)&&(v as number)<=300,reminder:B,reminderAt:v=>typeof v==='string'&&/^\d\d:\d\d$/.test(v),interests:list(S(),50),name:S(60)};
export const cleanSettings=(v:unknown):Settings=>{const o={...DEFAULTS} as Record<string,unknown>;if(isObj(v))for(const k in SETTING)if(SETTING[k as keyof Settings](v[k]))o[k]=v[k];return o as unknown as Settings};

export interface Backup{app:'diwan';version:1;at:string;data:UserData}
export const makeBackup=(d:UserData):Backup=>({app:'diwan',version:1,at:new Date().toISOString(),data:{...d,pdfs:{}}});
export type Parsed={ok:true;data:UserData;skipped:number;total:number;at:string}|{ok:false;error:string};
const BAD=new Set(['__proto__','constructor','prototype']);
/** يفحص نص النسخة الاحتياطية. العناصر التالفة تُستبعد وتُعدّ، ولا تُقبل بنية غير معروفة */
export function parseBackup(text:string):Parsed{
  let j:unknown;try{j=JSON.parse(text)}catch{return{ok:false,error:'الملف ليس بصيغة JSON صالحة.'}}
  if(!isObj(j)||j.app!=='diwan')return{ok:false,error:'هذا الملف ليس نسخة احتياطية من «دِيوَان».'};
  if(j.version!==1)return{ok:false,error:'النسخة من إصدار لا يعرفه هذا التطبيق.'};
  if(!isObj(j.data))return{ok:false,error:'النسخة لا تحتوي بيانات.'};
  const out=EMPTY(),src=j.data;let skipped=0,total=0;
  out.settings=cleanSettings(src.settings);
  if(Array.isArray(src.recents))out.recents=src.recents.filter(S(200)).slice(0,20) as string[];
  for(const k of Object.keys(ITEM) as DictKey[]){
    if(k==='pdfs'||src[k]===undefined)continue;
    if(!isObj(src[k]))return{ok:false,error:`قسم «${k}» في النسخة تالف.`};
    for(const[id,v]of Object.entries(src[k] as object)){total++;if(!BAD.has(id)&&id.length<=300&&ITEM[k](v))(out[k] as Record<string,unknown>)[id]=v;else skipped++}
  }
  return{ok:true,data:out,skipped,total,at:typeof j.at==='string'?j.at:''};
}
/** دمج: الأحدث يغلب عند التعارض، ولا يُحذف شيء موجود */
export function mergeData(cur:UserData,inc:UserData):UserData{
  const out={...cur};
  for(const k of SLICES){
    if(k==='settings'||k==='pdfs')continue;
    if(k==='recents'){out.recents=[...new Set([...cur.recents,...inc.recents])].slice(0,12);continue}
    const a={...cur[k]} as Record<string,{at?:number}>,b=inc[k] as typeof a;
    for(const id in b){
      if(!a[id]){a[id]=b[id];continue}
      if(k==='days'){const x=a[id] as unknown as Day,y=b[id] as unknown as Day;a[id]={read:Math.max(x.read,y.read),memo:Math.max(x.memo,y.memo),review:Math.max(x.review,y.review),wrote:Math.max(x.wrote,y.wrote)} as never;continue}
      if((b[id].at??0)>(a[id].at??0))a[id]=b[id];
    }
    (out as Record<string,unknown>)[k]=a;
  }
  return out;
}

// ---------- المراجعة المتباعدة ----------
export const STEPS=[0,1,3,7,16,35,90];
export const MASTERED=4;
export const addDays=(key:string,n:number)=>{const[y,m,d]=key.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d+n));return t.toISOString().slice(0,10)};
export function grade(c:Card|undefined,ok:boolean,today:string):Card{
  const p=c??{box:0,due:today,seen:0,lapses:0};
  const box=ok?Math.min(p.box+1,STEPS.length-1):p.box>0?1:0;
  return{box,due:addDays(today,ok?STEPS[box]:box?1:0),seen:p.seen+1,lapses:p.lapses+(ok?0:1)};
}
export const dueCards=(p:MemoPlan,today:string)=>Object.entries(p.cards).filter(([,c])=>c.due<=today).map(([i])=>+i).sort((a,b)=>a-b);
/** موضع بيت محفوظ في نص القصيدة الحالي: إذا أُصلح ترتيب الأشطر بعد حفظه، نتعرّف عليه بنصه.
 *  يعيد الموضع نفسه إن طابق، أو موضعًا جديدًا، أو -1 إن لم يُعثر عليه. */
export function relocateVerse(v:[string,string][],i:number,a:string,b:string,norm:(s:string)=>string):number{
  const A=norm(a),B=norm(b),at=(k:number,x:string,y:string)=>!!v[k]&&norm(v[k][0])===x&&norm(v[k][1])===y;
  if(at(i,A,B))return i;
  let k=v.findIndex((_,j)=>at(j,A,B));if(k>=0)return k;
  // بعد الإصلاح لا يبقى الزوج القديم مجتمعًا: نتبع الشطر الذي كان صدرًا، ثم الذي كان عجزًا
  for(const h of[A,B]){if(!h)continue;k=v.findIndex(x=>norm(x[0])===h||norm(x[1])===h);if(k>=0)return k}
  return -1;
}
