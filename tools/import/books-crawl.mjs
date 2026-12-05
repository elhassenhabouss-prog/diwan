import fs from 'node:fs';import path from 'node:path';import{api}from'./ws.mjs';
const OUT=path.resolve(import.meta.dirname,'../.cache/books');fs.mkdirSync(OUT,{recursive:true});
const B={mukhtar:'مختار الصحاح',bayan:'البيان والتبيين',bukhala:'البخلاء',dalail:'دلائل الإعجاز',hamadhani:'مقامات بديع الزمان الهمذاني',kalila:'كليلة ودمنة',iqd:'العقد الفريد',kamil:'الكامل في اللغة',hariri:'مقامات الحريري',ghufran:'رسالة الغفران',aghani:'الأغاني',mufaddaliyat:'المفضليات',tawq:'طوق الحمامة'};
for(const[id,t]of Object.entries(B)){
  if(fs.existsSync(path.join(OUT,id+'.json')))continue;
  let list=[],c={};do{const j=await api({action:'query',generator:'allpages',gapprefix:t,gaplimit:500,gapfilterredir:'nonredirects',prop:'info',...c});for(const p of j.query?.pages||[])if(p.title===t||p.title.startsWith(t+'/')||p.title.startsWith(t+' - '))list.push({title:p.title,len:p.length});c=j.continue}while(c);
  const total=list.reduce((a,b)=>a+b.len,0);console.log(id,list.length,total);
  if(total>14e6||!list.length){console.log('  تخطٍّ',list.slice(0,5));continue}
  const pages=[];for(let i=0;i<list.length;i+=8){const j=await api({action:'query',prop:'revisions',rvprop:'content|ids|timestamp',rvslots:'main',titles:list.slice(i,i+8).map(x=>x.title).join('|')});for(const q of j.query.pages){const r=q.revisions?.[0];if(r)pages.push({title:q.title,rev:r.revid,ts:r.timestamp,text:r.slots.main.content})}}
  fs.writeFileSync(path.join(OUT,id+'.json'),JSON.stringify(pages));
}
console.log('DONE');
