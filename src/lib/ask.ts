// واجهة الخيط الرئيسي إلى عامل البحث
import{cat,metas}from'./data.ts';
export interface Hit{id:string;i:number;a:string;b:string;s:number}
export interface SearchRes{hits:Hit[];total:number;near:string[]}
export interface LexHit{root:string;text:string}
export interface Entry{root:string;text:string[];prev?:string;next?:string}
export interface Rhyme{w:string;n:number;id:string;i:number;a:string;b:string}
type Prog={done:number;total:number};
let w:Worker|null=null,n=0,prog:Prog|null=null;
const wait=new Map<number,{ok:(v:unknown)=>void;no:(e:Error)=>void}>();
const listeners=new Set<(p:Prog)=>void>();
export const onProgress=(f:(p:Prog)=>void)=>{if(prog)f(prog);listeners.add(f);return()=>{listeners.delete(f)}};
function start(){
  w=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'});
  w.onmessage=e=>{
    const m=e.data;
    if(m.type==='progress'){prog=m;listeners.forEach(f=>f(m));return}
    const h=wait.get(m.id);wait.delete(m.id);if(!h)return;
    if(m.err)h.no(new Error(m.err));else h.ok(m.res);
  };
  w.onerror=()=>{wait.forEach(h=>h.no(new Error('تعطّل محرّك البحث. أعد المحاولة.')));wait.clear();w=null};
  w.postMessage({op:'init',id:0,base:new URL('./content/',document.baseURI).href,v:cat.v,poems:metas.map(m=>({id:m.id,poet:m.poet.id,meter:m.meter||0}))});
}
export function ask<T>(op:string,o:object={}):Promise<T>{
  if(!w)start();
  return new Promise<T>((ok,no)=>{const id=++n;wait.set(id,{ok:ok as(v:unknown)=>void,no});w!.postMessage({op,id,...o})});
}
