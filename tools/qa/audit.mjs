// فحص آلي لسلامة النصوص المبنية في public/content: لا يغيّر شيئًا، بل يكتب تقريرًا.
// الاستعمال: node tools/qa/audit.mjs [--json]
import fs from'node:fs';import path from'node:path';
import{stripMarks,normalize}from'../../src/lib/arabic.ts';
import{meterById,scanHemistich,tashkeelRatio}from'../../src/lib/arud.ts';

const ROOT='public/content';
const cat=JSON.parse(fs.readFileSync(path.join(ROOT,'catalog.json'),'utf8'));
const issues={};const add=(k,item)=>{(issues[k]??=[]).push(item)};

// فحوص الحروف المشتركة بين كل النصوص
const CHECKS=[
  ['ترميز تالف',/[ÃØÙÚÛ][\u0080-¿]|�|ï»¿/],
  ['بقايا ترميز ويكي',/\{\{|\}\}|\[\[|\]\]|<\/?[a-z][^>]*>|&[a-z]+;|''|__[A-Z]+__/i],
  ['حروف فارسية',/[یکۀہھ]/],
  ['محارف خفية',/[​-‏‪-‮⁦-⁩﻿]/],
  ['حرف لاتيني داخل نص عربي',/[ء-ي][a-zA-Z]|[a-zA-Z][ء-ي]/],
  ['حركة بعد مسافة',/ [ً-ْ]/],
  ['حركتان متتاليتان متعارضتان',/[َُِ][َُِ]/],
  ['تكرار كلمة متتالٍ',/(^|\s)([ء-يً-ْ]{2,})\s+\2(?=\s|$)/],
  ['مسافة قبل علامة ترقيم',/ [،؛:.!؟](?!\.)/],
  ['علامة ترقيم مكررة',/([،؛!؟])\1|\.{4,}/],
  ['ألف مقصورة قبل ضمير متصل',/ى(ها|هم|هن|كم|ه)\b/],
];
const scan=(where,s)=>{for(const[k,re]of CHECKS){const m=re.exec(s);if(m)add(k,{where,at:s.slice(Math.max(0,m.index-25),m.index+35)})}};

// ١) القصائد
let poems=0,verses=0,scanned=0,offMeter=0;
const rows=new Map(cat.poems.map(r=>[r[0],r]));
for(const f of fs.readdirSync(path.join(ROOT,'poems'))){
  const d=JSON.parse(fs.readFileSync(path.join(ROOT,'poems',f),'utf8'));
  for(const[id,p]of Object.entries(d)){
    poems++;const row=rows.get(id);if(!row)add('قصيدة غير مفهرسة',{where:id});
    const seen=new Map();const two=p.v.filter(x=>x[1]).length>p.v.length/2;
    const m=row?.[4]?meterById(row[4]):null;const share=row?.[5]??0;
    p.v.forEach(([a,b],i)=>{
      verses++;const at=`${id}:${i+1}`;scan(at,a);if(b)scan(at,b);
      if(two&&!b&&p.v.length>1)add('شطر ناقص',{where:at,at:a});
      if(!a.trim())add('شطر ساقط في المصدر (معلَّم)',{where:at});
      const key=normalize(a+' '+(b||''));if(key.length>8&&seen.has(key))add('بيت مكرر في القصيدة',{where:at,at:`يكرر البيت ${seen.get(key)}`});else seen.set(key,i+1);
      for(const h of[a,b].filter(Boolean)){const n=stripMarks(h).replace(/\s/g,'').length;
        if(n>58)add('شطر طويل جدًا (ربما بيتان مدموجان)',{where:at,at:h.slice(0,70)});
        if(two&&n<6)add('شطر قصير جدًا',{where:at,at:h})}
      // لا نحكم على الوزن إلا في القصائد المضبوطة التي استقر بحرها
      if(m&&share>=0.8)for(const h of[a,b].filter(Boolean)){if(tashkeelRatio(h)<0.5)continue;scanned++;const r=scanHemistich(h,m);if(!r){offMeter++;add('شطر لا يستقيم على بحر قصيدته',{where:at,at:h,meter:m.name})}}
    });
    if(p.v.length&&p.v.every(x=>!x[1])&&p.v.length>2&&rows.get(id)?.[4])add('قصيدة موزونة بلا فصل بين الشطرين',{where:id});
  }
}
// ٢) الكتب
let chapters=0,paras=0;
for(const b of cat.books){
  if(!b.chapters)continue;
  for(let c=0;c*b.chunk<b.chapters.length;c++){
    const fp=path.join(ROOT,'books',`${b.id}-${c}.json`);if(!fs.existsSync(fp)){add('ملف فصل مفقود',{where:fp});continue}
    const d=JSON.parse(fs.readFileSync(fp,'utf8'));
    d.forEach((ch,j)=>{chapters++;const where=`${b.id}#${c*b.chunk+j+1} ${b.chapters[c*b.chunk+j]??''}`;
      if(!ch.t.length||ch.t.join('').length<40)add('فصل فارغ أو شبه فارغ',{where});
      const seen=new Set();ch.t.forEach((t,k)=>{paras++;scan(`${where} ¶${k+1}`,t);const n=normalize(t);if(n.length>60&&seen.has(n))add('فقرة مكررة',{where:`${where} ¶${k+1}`,at:t.slice(0,60)});seen.add(n)})});
  }
}
// ٣) النصوص التحريرية في الفهرس (العصور، التراجم، الدروس، الأخبار، الفوائد)
const walk=(o,where)=>{if(typeof o==='string'){if(/[ء-ي]/.test(o))scan(where,o)}else if(Array.isArray(o))o.forEach((x,i)=>walk(x,`${where}[${i}]`));else if(o&&typeof o==='object')for(const[k,v]of Object.entries(o))walk(v,`${where}.${k}`)};
for(const k of['eras','poets','books','akhbar','tracks','fawaid','daily'])walk(cat[k],k);

const summary={poems,verses,scannedHemistichs:scanned,offMeter,chapters,paragraphs:paras,issues:Object.fromEntries(Object.entries(issues).map(([k,v])=>[k,v.length]))};
fs.mkdirSync('tools/qa/out',{recursive:true});
fs.writeFileSync('tools/qa/out/audit.json',JSON.stringify({summary,issues},null,1));
console.log(JSON.stringify(summary,null,1));
