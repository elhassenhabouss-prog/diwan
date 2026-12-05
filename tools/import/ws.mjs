// عميل بسيط لواجهة ويكي مصدر/ويكيبيديا، يحترم حدّ الطلبات ويحفظ الردود محليًا
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const CACHE=path.resolve(import.meta.dirname,'../.cache/api');fs.mkdirSync(CACHE,{recursive:true});
const UA={'User-Agent':'DiwanBuild/0.1 (open-source poetry reader; build-time import)'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let last=0;
export async function api(p,host='ar.wikisource.org'){
  const u=new URL(`https://${host}/w/api.php`);
  for(const[k,v]of Object.entries({format:'json',formatversion:2,...p}))u.searchParams.set(k,v);
  const f=path.join(CACHE,createHash('sha1').update(u.href).digest('hex')+'.json');
  if(fs.existsSync(f))return JSON.parse(fs.readFileSync(f,'utf8'));
  for(let i=0;i<10;i++){
    await sleep(Math.max(0,last+1500-Date.now()));last=Date.now();let r;
    try{r=await fetch(u,{headers:UA})}catch{await sleep(4000);continue}
    if(r.ok){const t=await r.text();const j=JSON.parse(t);if(j.error)throw Error(JSON.stringify(j.error));fs.writeFileSync(f,t);return j}
    const ra=+r.headers.get('retry-after')||5*(i+1);await sleep((Math.min(ra,120)+1)*1000)
  }
  throw Error('فشل الجلب '+u)
}
