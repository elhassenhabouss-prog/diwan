// تطبيع النص العربي — يُستعمل للفهرسة والمطابقة فقط، ولا يمسّ النص المعروض أبدًا
const MARKS=/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿ]/g;
export const stripMarks=(s:string)=>s.replace(MARKS,'');
export const normalize=(s:string)=>stripMarks(s).replace(/ـ/g,'').replace(/[أإآٱا]/g,'ا').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ة/g,'ه').replace(/ء/g,'').replace(/[^ء-ي0-9٠-٩a-zA-Z]+/g,' ').trim().toLowerCase();
export const arNum=(n:number|string)=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d]);
/** صيغة العدد والمعدود: plural(3,'بيت','بيتان','أبيات','بيتًا') */
export function count(n:number,one:string,two:string,few:string,many:string){const r=n%100;if(n===0)return`لا ${few}`;if(n===1)return one;if(n===2)return two;return`${arNum(n)} ${r>=3&&r<=10?few:r>=11?many:one.replace(/ (واحد|واحدة)(?= |$)/,'')}`}
export const verses=(n:number)=>count(n,'بيت واحد','بيتان','أبيات','بيتًا');
export const poems=(n:number)=>count(n,'قصيدة واحدة','قصيدتان','قصائد','قصيدة');
const VOWELS='اويى';
/** يستخرج حرف الروي بالإحصاء على أواخر الأبيات؛ يعيد null إن لم يطّرد */
export function detectRawi(ends:string[]):{rawi:string;share:number}|null{
  const w=ends.map(e=>stripMarks(e).replace(/ـ/g,'').replace(/[^ء-ي]/g,'').replace(/ة$/,'ه').replace(/[أإآ]/g,'ء').replace(/[ؤئ]/g,'ء').replace(/ى/g,'ا')).filter(Boolean);
  if(w.length<2)return null;
  const top=(a:string[])=>{const c:Record<string,number>={};a.forEach(x=>c[x]=(c[x]||0)+1);const[k,n]=Object.entries(c).sort((x,y)=>y[1]-x[1])[0];return{k,s:n/a.length}};
  const dropV=(x:string)=>x.length>1&&VOWELS.includes(x.at(-1)!)?x.slice(0,-1):x;
  const l0=w,l1=w.map(dropV),l2=l1.map(x=>x.length>1&&x.endsWith('ه')?x.slice(0,-1):x);
  const t2=top(l2.map(x=>x.at(-1)!)),t1=top(l1.map(x=>x.at(-1)!)),t0=top(l0.map(x=>x.at(-1)!));
  if(t1.k==='ه'&&t1.s>=.85)return t2.s>=.85&&!VOWELS.includes(t2.k)?{rawi:t2.k,share:t2.s}:{rawi:'ه',share:t1.s};
  if(t1.s>=.85&&!VOWELS.includes(t1.k))return{rawi:t1.k,share:t1.s};
  if(t0.s>=.85)return{rawi:t0.k,share:t0.s};
  if(t1.s>=.85)return{rawi:t1.k,share:t1.s};
  return null;
}
