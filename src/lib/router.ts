// موجّه صغير على عنوان الصفحة (#/poem/..)، يحفظ موضع التمرير ويستعيده عند الرجوع
import{useSyncExternalStore}from'react';
const read=()=>location.hash.replace(/^#\/?/,'');
const pos=new Map<string,number>();
let cur=read(),fresh=false;
const subs=new Set<()=>void>();
const notify=()=>subs.forEach(f=>f());
if('scrollRestoration'in history)history.scrollRestoration='manual';
addEventListener('scroll',()=>pos.set(cur,scrollY),{passive:true});
addEventListener('click',(e:MouseEvent)=>{const a=(e.target as Element).closest?.('a[href^="#/"],a[href="#"]');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)fresh=true},true);
addEventListener('hashchange',()=>{
  const next=read();if(next===cur)return;
  const y=fresh?0:pos.get(next)??0;fresh=false;cur=next;notify();
  // الصفحة المسترجعة قد تحمّل محتواها بعد لحظة: نعيد المحاولة قليلًا ثم نكفّ
  let k=0;const restore=()=>{scrollTo(0,y);if(y>0&&Math.abs(scrollY-y)>4&&k++<30)setTimeout(restore,60)};requestAnimationFrame(restore);
});
export const href=(p:string)=>`#/${p}`;
export function go(p:string,replace=false){
  if(replace){history.replaceState(history.state,'',href(p));cur=read();notify();return}
  fresh=true;location.hash=`/${p}`;
}
export const back=(fallback='')=>{if(history.length>1)history.back();else go(fallback)};
const sub=(f:()=>void)=>{subs.add(f);return()=>{subs.delete(f)}};
export function useRoute(){
  const r=useSyncExternalStore(sub,()=>cur);
  const[path,qs]=r.split('?');
  return{full:r,path,parts:path.split('/').filter(Boolean).map(s=>{try{return decodeURIComponent(s)}catch{return s}}),q:new URLSearchParams(qs||'')};
}
/** يحدّث معاملات العنوان دون إضافة خطوة إلى سجل التصفح */
export function setQuery(o:Record<string,string|number|null|undefined>){
  const[path,qs]=cur.split('?'),q=new URLSearchParams(qs||'');
  for(const k in o){const v=o[k];if(v===null||v===undefined||v==='')q.delete(k);else q.set(k,String(v))}
  const s=q.toString();go(path+(s?`?${s}`:''),true);
}
