// يجلب نصوص القصائد الخام لكل شاعر إلى tools/.cache/raw
import fs from 'node:fs';import path from 'node:path';import{api}from'./ws.mjs';import{POETS}from'./poets.mjs';
const OUT=path.resolve(import.meta.dirname,'../.cache/raw');fs.mkdirSync(OUT,{recursive:true});
const wp={};
for(const[id,p]of Object.entries(POETS)){
  if(p.w){const j=await api({action:'query',prop:'extracts|info|revisions',rvprop:'ids|timestamp',explaintext:1,titles:p.w,redirects:1},'ar.wikipedia.org');const q=j.query.pages[0];wp[id]={title:q.title,rev:q.revisions?.[0].revid,text:q.extract}}
  const f=path.join(OUT,id+'.json');if(fs.existsSync(f)||!p.a.length)continue;
  const titles=new Set(p.t||[]);
  for(const a of p.a){const j=await api({action:'query',list:'backlinks',bltitle:'مؤلف:'+a,bllimit:500,blnamespace:0});for(const b of j.query.backlinks)titles.add(b.title)}
  if(titles.size<20)for(const s of p.s||[]){const j=await api({action:'query',list:'search',srsearch:`insource:"${s}" insource:أبيات`,srlimit:200});for(const b of j.query.search)titles.add(b.title)}
  const list=[...titles].filter(t=>!/\/|مجلة|مجموع|البداية والنهاية/.test(t)),pages=[];
  for(let i=0;i<list.length;i+=50){
    const j=await api({action:'query',prop:'revisions',rvprop:'content|ids|timestamp',rvslots:'main',titles:list.slice(i,i+50).join('|')});
    for(const q of j.query.pages){const r=q.revisions?.[0];if(r)pages.push({title:q.title,id:q.pageid,rev:r.revid,ts:r.timestamp,text:r.slots.main.content})}
  }
  fs.writeFileSync(f,JSON.stringify(pages));console.log(id,list.length,pages.length)
}
fs.writeFileSync(path.join(OUT,'_wikipedia.json'),JSON.stringify(wp));console.log('DONE');
