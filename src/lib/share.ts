// النسخ والمشاركة والتصدير، وكلها على الجهاز
export async function copy(text:string){
  try{await navigator.clipboard.writeText(text);return true}
  catch{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}
}
export function download(blob:Blob,name:string){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
export const saveText=(t:string,name:string)=>download(new Blob(['﻿'+t],{type:'text/plain;charset=utf-8'}),name);
export const fileName=(s:string)=>s.replace(/[\\/:*?"<>|\n]/g,' ').trim().slice(0,60)||'ديوان';
export const versesText=(vs:[string,string][],sep='     ')=>vs.map(([a,b])=>b?`${a}${sep}${b}`:a).join('\n');
const coarse=()=>matchMedia('(pointer:coarse)').matches;
function wrap(c:CanvasRenderingContext2D,t:string,max:number){const o:string[]=[];let l='';for(const w of t.split(/\s+/)){const n=l?l+' '+w:w;if(c.measureText(n).width>max&&l){o.push(l);l=w}else l=n}if(l)o.push(l);return o}
/** يرسم الأبيات لوحةً بإطار مجدول على غرار صفحة المخطوط */
export async function verseImage(vs:[string,string][],by:string,title=''):Promise<Blob>{
  await Promise.all([document.fonts.load('400 40px Amiri','قصيدة'),document.fonts.load('700 40px Amiri','ديوان'),document.fonts.load('400 24px "IBM Plex Sans Arabic"','ديوان')]);
  const W=1080,c=document.createElement('canvas'),x=c.getContext('2d')!,size=vs.length>8?34:vs.length>4?42:52,lh=size*1.9;
  const setup=()=>{x.direction='rtl';x.textAlign='center';x.textBaseline='middle'};
  setup();x.font=`400 ${size}px Amiri`;
  const lines:{t:string;gap:number}[]=[];
  vs.forEach(([a,b],k)=>{wrap(x,a,W-280).forEach((t,i)=>lines.push({t,gap:i===0&&k?size*.7:0}));if(b)wrap(x,b,W-280).forEach(t=>lines.push({t,gap:0}))});
  const body=lines.reduce((s,l)=>s+lh+l.gap,0),top=title?250:180,H=Math.max(1080,Math.ceil(body+top+300));
  c.width=W;c.height=H;setup();
  x.fillStyle='#172C25';x.fillRect(0,0,W,H);
  x.strokeStyle='#B4975A';x.lineWidth=2;x.strokeRect(54,54,W-108,H-108);x.lineWidth=6;x.strokeRect(66,66,W-132,H-132);x.lineWidth=1.5;x.strokeRect(80,80,W-160,H-160);
  if(title){x.fillStyle='#D6BF8B';x.font='700 40px Amiri';x.fillText(title,W/2,170,W-280)}
  let y=top+(H-top-300-body)/2+lh/2;
  x.fillStyle='#F2E9D8';x.font=`400 ${size}px Amiri`;
  for(const l of lines){y+=l.gap;x.fillText(l.t,W/2,y);y+=lh}
  x.fillStyle='#B4975A';x.save();x.translate(W/2,H-238);x.rotate(Math.PI/4);x.fillRect(-7,-7,14,14);x.restore();
  x.fillStyle='#D6BF8B';x.font='700 34px Amiri';x.fillText(by,W/2,H-186,W-280);
  x.globalAlpha=.7;x.font='400 22px "IBM Plex Sans Arabic"';x.fillText('دِيوَان · في رحاب البيان العربي',W/2,H-126);
  return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('تعذّر رسم الصورة')),'image/png'));
}
/** يشارك الصورة على الأجهزة التي تدعم ذلك، وينزّلها في غيرها */
export async function shareImage(vs:[string,string][],by:string,title=''):Promise<'shared'|'saved'|'cancelled'>{
  const b=await verseImage(vs,by,title),name=`${fileName(title||by)}.png`,f=new File([b],name,{type:'image/png'});
  if(coarse()&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return'shared'}catch(e){if((e as Error).name==='AbortError')return'cancelled'}}
  download(b,name);return'saved';
}
export async function shareText(text:string,url?:string):Promise<'shared'|'copied'|'cancelled'|'failed'>{
  if(coarse()&&navigator.share){try{await navigator.share({text,url});return'shared'}catch(e){if((e as Error).name==='AbortError')return'cancelled'}}
  return await copy(url?`${text}\n${url}`:text)?'copied':'failed';
}
export const pageUrl=(p:string)=>`${location.origin}${location.pathname}#/${p}`;
