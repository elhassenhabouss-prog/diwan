// انزياح الأشطر: يسقط صدر بيت في المصدر، فيصير كل عجز بعده في خانة صدر البيت التالي.
// لا يُصلَح آليًا إلا إذا صدق النموذج كله؛ وما عداه يُحال إلى المراجعة البشرية.
import fs from'node:fs';import{stripMarks}from'../../src/lib/arabic.ts';
const end=h=>stripMarks(h||'').replace(/[^ء-ي]/g,'').replace(/[اويىهة]+$/,'').slice(-1);
export function findShift(v){
  if(v.length<3||v.at(-1)[1])return null;
  const c={};v.flat().forEach(h=>{const e=end(h);if(e)c[e]=(c[e]||0)+1});const rawi=Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0];if(!rawi)return null;
  const R=h=>end(h)===rawi;let j=v.length-1;if(!R(v[j][0]))return null;
  while(j>0&&R(v[j-1][0]))j--;
  if(j===0||!R(v[j-1][1]))return null;                 // البيت السابق للانزياح تام
  let bad=0;for(let i=j;i<v.length-1;i++)if(R(v[i][1]))bad++;   // الصدور الجديدة لا تنتهي بالروي عادةً
  return bad<=Math.max(1,(v.length-j)*0.1)?{j,rawi}:null;
}
/** العجز اليتيم يبقى وحده وصدره فارغ (ساقط في المصدر)، ثم يعود كل عجز إلى صدره */
export function unshift(v,j){const out=v.slice(0,j);out.push(['',v[j][0]]);for(let i=j;i<v.length-1;i++)out.push([v[i][1],v[i+1][0]]);return out}
if(process.argv[1].endsWith('align.mjs')){
  const{issues}=JSON.parse(fs.readFileSync('tools/qa/out/audit.json','utf8'));
  const ids=[...new Set(issues['شطر ناقص'].map(x=>x.where.split(':')[0]))];const ok=[],rest=[];
  for(const id of ids){const v=JSON.parse(fs.readFileSync(`public/content/poems/${id.split('-')[0]}.json`))[id].v;const s=findShift(v);
    if(!s){rest.push(id);continue}ok.push(id);
    if(process.argv[2]==='-v'){const{j}=s;console.log('\n#',id,'السطر',j+1,'/',v.length);for(let i=Math.max(0,j-1);i<Math.min(v.length,j+2);i++)console.log('  قبل',i+1,v[i][0],' || ',v[i][1]);const u=unshift(v,j);for(let i=Math.max(0,j-1);i<Math.min(u.length,j+3);i++)console.log('  بعد',i+1,u[i][0]||'[……]',' || ',u[i][1])}}
  console.log('يُصلح آليًا',ok.length,'من',ids.length,'\nيحتاج مراجعة بشرية:',rest.join(' '));
}
