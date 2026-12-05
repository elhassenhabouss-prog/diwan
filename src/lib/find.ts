// دوال مطابقة خالصة، يستعملها عامل البحث وتُختبر وحدها
import{normalize,stripMarks}from'./arabic.ts';
export function distance(a:string,b:string,max=2){
  if(Math.abs(a.length-b.length)>max)return max+1;
  let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}
  return p[b.length];
}
/** اقتراحات قريبة للكلمات التي لا وجود لها في النصوص */
export function nearWords(toks:string[],vocab:Map<string,number>){
  const out:string[]=[];
  toks.forEach((t,i)=>{
    if(vocab.has(t)||t.length<3)return;
    const c:[string,number][]=[];for(const[w,n]of vocab)if(n>1&&distance(t,w,1)<=1)c.push([w,n]);
    c.sort((a,b)=>b[1]-a[1]).slice(0,4).forEach(([w])=>out.push(toks.map((x,j)=>j===i?w:x).join(' ')));
  });
  return[...new Set(out)].slice(0,6);
}
/** مفتاح القافية: آخر الكلمة بعد طيّ علامات الضبط وتوحيد صور الهمزة والألف */
export const rhymeKey=(w:string)=>normalize(stripMarks(w).replace(/ى$/,'ا')).replace(/ /g,'');
/** يقسم النص المعروض إلى كلمات ويعلّم ما يطابق البحث، دون تغيير حرف منه */
export function highlight(text:string,q:string):{t:string;hit:boolean}[]{
  const toks=normalize(q).split(' ').filter(x=>x.length>1);
  if(!toks.length)return[{t:text,hit:false}];
  return text.split(/(\s+)/).map(w=>({t:w,hit:!!w.trim()&&toks.some(k=>normalize(w).includes(k))}));
}
/** مطابقة سطر مطبَّع: 0 كلمة تامة، 1 جزء كلمة، 2 كل الكلمات متفرقة، -1 لا تطابق */
export function matchLine(line:string,q:string,toks:string[]):number{
  if(line.includes(q))return(' '+line+' ').includes(' '+q+' ')||new RegExp(`(^| )(ال|و|ف|ب|ل|وال|فال|بال|لل)${q}( |$)`).test(line)?0:1;
  return toks.length>1&&toks.every(t=>line.includes(t))?2:-1;
}
