// يحوّل النصوص الخام إلى قاعدة القصائد: يفكّ القوالب، يزيل المكرّر، يحدّد الرويّ والبحر حسابيًا، ويصفّي ما لا يليق
import fs from 'node:fs';import path from 'node:path';
import{normalize,detectRawi,stripMarks}from'../../src/lib/arabic.ts';import{detectMeter,tashkeelRatio}from'../../src/lib/arud.ts';import{POETS}from'./poets.mjs';import{fixText}from'./fix.mjs';
const RAW=path.resolve(import.meta.dirname,'../.cache/raw');
const AUTH={imru:/امر[ؤئ] القيس/,labid:/لبيد/,rawaha:/رواحة/,umar:/عمر ا?بن أبي ربيعة/,qays:/الملوح|مجنون/,maarri:/المعري/,mutamid:/المعتمد/,lisan:/الخطيب/,farazdaq:/الفرزدق/,rundi:/الرندي/,hutaya:/الحطيئة/};
// ألفاظ الفحش: تُستبعد القصيدة كلها (لا يُحذف منها بيت ولا يُغيَّر)
const B=w=>new RegExp('(^| )('+w+')( |$)');
const LEWD=B('[وفبلك]?(ال)?(اير|ايور|ايري|ايره|ايرك|ايره[اm]|فيشه|بظر|بظرها|بظور|زب|زبه|زبي|است|استه|استها|استك|استه[ام]|استاه|استاهها|استاههم|استاهكم|كس|كسها|نيك|ناك|ناكها|ينيك|نكتها|تناك|منيوك|منيوكه|خصيه|خصيتيه|خصيتاه|فقحه|فقحته|كعثب|كعثبها|حر امك|حر امها|فرجها|فرج امه|لوطي|لواط|لوطيا|زانيه|الزانيه|زناء|الزناه|تزني|يزني|زاني|قحبه|قحاب|القحاب|عاهره|داعر|مابون|سحاق|ضراط|ضرط|ضرطه|يضرط|خراء|خرء|عجزها نيك|مومس|المومسات|المومس|افخاذها|فخذيها|ارادفها)');
// في دواوين يكثر فيها الخمر والمجون يُشترط الخلوّ من معجمهما كذلك
const STRICT=new Set(['abunuwas','bashshar','umar','ibnmutazz','ibnrumi']);
const WINE=/(^| )[وفبلك]?(ال)?(خمر|خمرا|خمره|خمور|مدام|مدامه|مدامي|راح|راحا|راح|قهوه|صهباء|صهبا|عقار|عقارا|كاس|كاسا|كاسي|كووس|كاسات|سلاف|سلافه|نديم|ندماي|ندمان|ندامي|شراب|اسقني|سقني|اسقنيها|اسقياني|ساقي|ساق|دن|دنان|خمار|خماره|حانه|حانات|سكر|سكران|سكرا|صبوح|غبوق|اصطبح|شرب|الشرب|قبله|قبلته|قبلتها|قبلت|اقبل فاه|لثم|لثمت|لثمته|عانقت|عانقته|ضاجع|ضجيع|ضجيعي|ضجيعا|غلام|غلاما|الغلمان|امرد|المرد|ريقه|ريقها|ريقته|ثدي|ثدياها|نهد|نهدها|ردف|ردفها|ردفه|اردافه|عذاره|غنج|خلع العذار|مجون|المجون|زنار|صليب|قينه|قيان|مضاجع|بكر|افتض|حرام|مزمار|عود|طنبور)( |$)/;
const clean=s=>fixText(clean0(s));
const clean0=s=>s.replace(/\{\{(صل|صلى الله عليه وسلم)\}\}/g,'ﷺ').replace(/\{\{عنه[^}]*\}\}/g,'رضي الله عنه').replace(/\{\{[^{}]*\}\}/g,'').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/<ref[^>]*\/>|<ref.*?<\/ref>/gs,'').replace(/<[^>]+>/g,' ').replace(/'{2,}/g,'').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/[ \t​-‏﻿]+/g,' ').replace(/ ([ًٌٍَُِّْ])/g,'$1').trim();
function block(t){const q=/\{\{\s*قصيدة1\s*\|([\s\S]*?)\}\}/.exec(t);if(q){const h=q[1].split('|').map(x=>x.trim()).filter(Boolean),o=[];for(let i=0;i<h.length;i+=2)o.push(h[i]+'\\\\'+(h[i+1]||''));return o.join('\n')}
  const m=/\{\{\s*أبيات\s*\|/.exec(t);if(!m){if(t.length>14000)return null;const d=t.split('\n').filter(l=>/\S \.{3} \S/.test(l)).map(l=>l.replace(' ... ','\\\\'));return d.length>3?d.join('\n'):null}let d=2,i=m.index+m[0].length,s=i;for(;i<t.length&&d>0;i++){if(t[i]==='{')d++;else if(t[i]==='}')d--}return t.slice(s,i-2)}
export function buildPoems(){
  const out={},rep={};const freq=new Map();
  const add=(id,o)=>{(out[id]??=[]).push(o)};
  for(const id of Object.keys(POETS)){
    const f=path.join(RAW,id+'.json');const r=rep[id]={raw:0,kept:0,dup:0,lewd:0,short:0,other:0};if(!fs.existsSync(f))continue;
    const seen=new Map(),arr=[];
    for(const p of JSON.parse(fs.readFileSync(f))){
      r.raw++;const b=block(p.text);if(!b){r.other++;continue}
      const au=p.text.match(/\|\s*مؤلف\s*=([^\n|}]*)/)?.[1]||'';
      if(AUTH[id]&&!AUTH[id].test(au+' '+(p.text.match(/تصنيف:[^\]]*/g)||[]).join(' '))){r.other++;continue}
      const v=b.split(/\n+/).map(l=>l.replace(/^\s*[\d٠-٩]+\s*[-.)]?\s*/,'')).map(l=>{const[a,...z]=l.split(/\\\\|\s\*\*\*?\s/);return[clean(a),clean(z.join(' '))]}).filter(x=>(x[0]+x[1]).length>3);
      if(v.length<2||v.filter(x=>x[1]).length<v.length*.6){r.short++;continue}
      const n=' '+normalize(v.flat().join(' '))+' ';const nl=n.replace(/ (وكس|بنيك|بناك|وزنت|وداعر|لزبه|فخري|كناك) /g,' - ');
      const strict=STRICT.has(id)&&!/^(بكاؤكما يشفي|أبا مسلم)/.test(p.title)&&WINE.test(n);if(LEWD.test(nl)||strict){r.lewd++;continue}
      const key=normalize(v[0][0]).replace(/ /g,'').slice(0,16),k2=normalize(v[0][1]).replace(/ /g,'').slice(0,12);
      const title=clean((p.text.match(/\|\s*عنوان\s*=([^\n|}]*)/)?.[1]||p.title).trim()||p.title).replace(/\s*\(معلقة\)/,'').replace(/ - /g,' — ');
      const o={title,pageTitle:p.title,pid:p.id,rev:p.rev,ts:p.ts,v,n,muallaqa:/معلق/.test(p.title),incomplete:/أبيات ناقصة/.test(p.text)||v.some(x=>/\.\.\.|…|؟؟/.test(x.join('')))};
      const ex=seen.get(key)??seen.get('b'+k2);if(ex!==undefined){r.dup++;const e=arr[ex];const mu=e.muallaqa||o.muallaqa;if(tash(o.v)*o.v.length>tash(e.v)*e.v.length)arr[ex]={...o,title:e.muallaqa&&!o.muallaqa?e.title:o.title};arr[ex].muallaqa=mu;continue}
      seen.set(key,arr.length);seen.set('b'+k2,arr.length);arr.push(o);
    }
    for(const o of arr){
      const rw=detectRawi(o.v.map(x=>x[1]||x[0]));const m=detectMeter(o.v.flat());
      o.rawi=rw?.rawi??null;o.meter=m?{id:m.id,share:+m.share.toFixed(2),n:m.tested}:null;
      for(const w of new Set(o.n.trim().split(' ')))freq.set(w,(freq.get(w)||0)+1);add(id,o);r.kept++;
    }
  }
  // تقدير السهولة: نسبة الكلمات الشائعة في مجموع المدوّنة + الطول
  const all=Object.values(out).flat(),sc=all.map(o=>{const w=o.n.trim().split(' ');return w.filter(x=>(freq.get(x)||0)<12).length/w.length});
  const so=[...sc].sort((a,b)=>a-b),q1=so[Math.floor(so.length/3)],q2=so[Math.floor(so.length*2/3)];all.forEach((o,i)=>o.ease=sc[i]<=q1?1:sc[i]<=q2?2:3);
  return{poems:out,report:rep};
}
const tash=v=>v.slice(0,12).reduce((a,x)=>a+tashkeelRatio(x[0]),0)/Math.min(12,v.length);
if(process.argv[1]?.endsWith('poems.mjs')){
  const t=Date.now(),{poems,report}=buildPoems();console.log(Date.now()-t,'ms');console.table(report);
  const all=Object.values(poems).flat();const c={};all.forEach(o=>c[o.meter?.id||'—']=(c[o.meter?.id||'—']||0)+1);console.log(all.length,all.reduce((a,o)=>a+o.v.length,0),c,'بلا روي',all.filter(o=>!o.rawi).length);
  const bad=all.filter(o=>!o.meter).slice(0,400).filter((_,i)=>i%30==0);for(const o of bad)console.log(o.v[0].join(' ** '),tash(o.v).toFixed(2),o.v.length);
}
