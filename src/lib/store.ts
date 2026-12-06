// مخزن تفاعلي في الذاكرة فوق IndexedDB: القراءة فورية، والكتابة مجمّعة، والتبويبات متزامنة
import{openDB,type IDBPDatabase}from'idb';
import{useSyncExternalStore}from'react';
import{EMPTY,SLICES,relocateVerse,cleanSettings,type UserData,type Settings,type FavKind,type Day,type DictKey}from'./schema.ts';
import{dateKey}from'./data.ts';
import{normalize}from'./arabic.ts';
let data:UserData=EMPTY();
let db:IDBPDatabase|null=null;
export let persistent=true;
const subs=new Set<()=>void>();
const dirty=new Set<keyof UserData>();
let timer:ReturnType<typeof setTimeout>|undefined;
const ch=typeof BroadcastChannel==='undefined'?null:new BroadcastChannel('diwan');
const emit=()=>subs.forEach(f=>f());
let onFail:(m:string)=>void=()=>{};
export const onSaveError=(f:(m:string)=>void)=>{onFail=f};

const CHAPTERS_DROPPED:[string,number][]=[['dalail',4]];
const MIGRATED='diwan-chapters-1';
export async function openStore(){
  try{
    db=await openDB('diwan',1,{upgrade(d){d.createObjectStore('data');d.createObjectStore('pdf')}});
    const vals=await Promise.all(SLICES.map(k=>db!.get('data',k)));
    const d=EMPTY() as unknown as Record<string,unknown>;
    SLICES.forEach((k,i)=>{if(vals[i]!==undefined)d[k]=vals[i]});
    d.settings=cleanSettings(d.settings);data=d as unknown as UserData;
    // فصول أُسقطت من كتاب في مراجعة المحتوى: كل موضع قراءة حُفظ قبل هذا الإصدار يرجع فصلًا، مرة واحدة على كل جهاز
    try{if(!localStorage.getItem(MIGRATED)){for(const[id,gone]of CHAPTERS_DROPPED){const b=data.books[id];if(b&&b.ch>gone)put('books',id,{...b,ch:b.ch-1})}localStorage.setItem(MIGRATED,'1')}}catch{/* لا تخزين محلي: لا ترحيل */}
    navigator.storage?.persist?.().catch(()=>{});
  }catch{persistent=false}
  // تبويب آخر حفظ شيئًا: نقرأ القسم من القاعدة ما لم يكن لدينا تعديل لم يُحفظ
  ch?.addEventListener('message',async e=>{const k=e.data as keyof UserData;if(!db||!SLICES.includes(k)||dirty.has(k))return;const v=await db.get('data',k);data={...data,[k]:k==='settings'?cleanSettings(v):v??EMPTY()[k]};emit()});
  addEventListener('pagehide',()=>void flush());
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')void flush()});
}
export async function flush(){
  clearTimeout(timer);timer=undefined;if(!db||!dirty.size)return;
  const keys=[...dirty];dirty.clear();
  try{
    const tx=db.transaction('data','readwrite');
    keys.forEach(k=>void tx.store.put(data[k],k));await tx.done;
    keys.forEach(k=>ch?.postMessage(k));
  }catch{keys.forEach(k=>dirty.add(k));onFail('تعذّر الحفظ على الجهاز. قد تكون مساحة التخزين ممتلئة.')}
}
export function set<K extends keyof UserData>(k:K,f:(v:UserData[K])=>UserData[K]){
  const n=f(data[k]);if(n===data[k])return;
  data={...data,[k]:n};dirty.add(k);emit();
  if(!timer)timer=setTimeout(()=>void flush(),250);
}
export const get=()=>data;
const sub=(f:()=>void)=>{subs.add(f);return()=>{subs.delete(f)}};
export const useData=<T,>(sel:(d:UserData)=>T):T=>useSyncExternalStore(sub,()=>sel(data));
type Item<K extends DictKey>=UserData[K][string];
export const put=<K extends DictKey>(k:K,id:string,v:Item<K>)=>set(k,d=>({...d,[id]:v}));
export const patch=<K extends DictKey>(k:K,id:string,v:Partial<Item<K>>)=>set(k,d=>d[id]?{...d,[id]:{...d[id],...v}}:d);
export const del=(k:DictKey,id:string)=>set(k,d=>{if(!(id in d))return d;const c={...d};delete c[id];return c});
export const useSettings=()=>useData(d=>d.settings);
export const setting=<K extends keyof Settings>(k:K,v:Settings[K])=>set('settings',s=>({...s,[k]:v}));
export const favKey=(kind:FavKind,id:string)=>`${kind}:${id}`;
export const useFav=(kind:FavKind,id:string)=>useData(d=>!!d.favs[favKey(kind,id)]);
export function toggleFav(kind:FavKind,id:string){const k=favKey(kind,id);if(data.favs[k]){del('favs',k);return false}put('favs',k,{kind,id,at:Date.now()});return true}
export function toggleVerse(v:{poem:string;i:number;a:string;b:string}){const k=`${v.poem}:${v.i}`;if(data.verses[k]){del('verses',k);return false}put('verses',k,{poem:v.poem,i:v.i,a:v.a,b:v.b,at:Date.now()});return true}
/** يعيد ربط الأبيات المحفوظة من قصيدة بمواضعها في نصها الحالي، ويحدّث نصها المخزّن */
export function realignSaved(poem:string,v:[string,string][]){
  for(const[key,sv]of Object.entries(data.verses)){
    if(sv.poem!==poem)continue;
    const k=relocateVerse(v,sv.i,sv.a,sv.b,normalize);
    if(k<0||(k===sv.i&&v[k][0]===sv.a&&v[k][1]===sv.b))continue;
    const nk=`${poem}:${k}`;del('verses',key);
    if(!data.verses[nk])put('verses',nk,{...sv,i:k,a:v[k][0],b:v[k][1]});
  }
}
export function track(k:keyof Day,n=1){const t=dateKey(),d=data.days[t]??{read:0,memo:0,review:0,wrote:0};put('days',t,{...d,[k]:d[k]+n})}
export function addRecent(q:string){if(!data.settings.keepRecents)return;q=q.trim();if(q.length<2)return;set('recents',r=>[q,...r.filter(x=>x!==q)].slice(0,12))}
export async function replaceAll(d:UserData){SLICES.forEach(k=>{if(k!=='pdfs')set(k,()=>d[k] as never)});await flush()}
export async function wipe(){data=EMPTY();SLICES.forEach(k=>dirty.add(k));emit();await flush();await db?.clear('pdf');try{localStorage.removeItem('diwan-theme')}catch{/* */}}
export const pdfPut=async(id:string,b:Blob)=>{if(!db)throw new Error('التخزين المحلي غير متاح في هذا المتصفح.');await db.put('pdf',b,id)};
export const pdfGet=async(id:string):Promise<Blob|undefined>=>db?.get('pdf',id);
export const pdfDel=async(id:string)=>{await db?.delete('pdf',id);del('pdfs',id)};
