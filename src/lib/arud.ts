// محرّك عروضي: يحوّل الشطر المشكول إلى متحركات (1) وسواكن (0) ثم يطابقه بصور البحور.
// الحرف غير المشكول يُعامَل «مجهولًا» (?)، فلا يُجزم بوزن إلا إذا اطّرد على نسبة كافية من الأشطر.
import{stripMarks}from'./arabic.ts';
export type Sym='1'|'0'|'?';
export interface Unit{s:Sym;l:string}            // رمز + الحرف المنطوق
type Alt=Unit[][];                                // بدائل نطق مقطع واحد
export interface Foot{name:string;pat:string;text:string;variant?:string}
const A='َ',U_='ُ',I='ِ',AN='ً',UN='ٌ',IN='ٍ',SH='ّ',SK='ْ',DG='ٰ';
const SUN='تثدذرزسشصضطظلن';
interface Ch{c:string;v:string;sh:boolean;i:number}
function parse(w:string):Ch[]{const o:Ch[]=[];for(const c of w){if(/[ء-يٱ]/.test(c)&&c!=='ـ')o.push({c:c==='ٱ'?'ا':c,v:'',sh:false,i:o.length});else{const p=o.at(-1);if(!p)continue;if(c===SH)p.sh=true;else if([A,U_,I,AN,UN,IN,SK,DG].includes(c))p.v=c}}return o}
const VOW=[A,U_,I,DG],TAN=[AN,UN,IN];
const one=(l:string):Unit=>({s:'1',l}),zero=(l:string):Unit=>({s:'0',l});
const SPECIAL:Record<string,string>={'هذا':'1010','هذي':'1010','هذه':'1011','هذان':'101010','ذلك':'1011','ذلكم':'10111','لكن':'101?','لكنه':'101011','اولئك':'11011','هؤلاء':'101101','مائة':'111'};
const isWasl=(u:Ch[])=>u[0]?.c==='ا'&&u[0].v!==AN&&!u[0].sh;
/** يحوّل الشطر إلى سلسلة مقاطع ذات بدائل */
export function phonetic(h:string):Alt[]{
  const words=h.replace(/[^ء-ْٰٱ\s]/g,' ').replace(/ـ/g,'').split(/\s+/).map(parse).filter(w=>w.length);
  const out:Alt[]=[];const push=(...alts:Unit[][])=>out.push(alts);
  words.forEach((w,wi)=>{
    const last=wi===words.length-1,next=words[wi+1],nextWasl=!!next&&isWasl(next);
    const bare=w.map(x=>x.c).join('');let i=0;
    // لفظ الجلالة
    const al=bare.match(/^([وفبكت]?)(الله|لله)(م?)$/);
    if(al){if(al[1])push([one(al[1])]);if(al[2]==='الله'){if(wi===0&&!al[1])push([one('أ')])}else push([one('ل')]);push([zero('ل'),one('ل'),zero('ا')]);const v=w.at(-1)!;if(al[3])push([one('ه'),zero('م'),one('م')]);else if(last)push([zero('ه')],[one('ه'),zero('~')]);else push([one('ه')],...(v.v===SK?[[zero('ه')]]:[]));return}
    const sp=SPECIAL[bare.replace(/[أإ]/g,'ا')]??SPECIAL[bare];
    if(sp&&!(bare==='لكن'&&w[2].sh)){const a=[...sp].map((s,k)=>({s:s as Sym,l:k===0?bare:''}));if(last&&sp.endsWith('1'))push(a,[...a,zero('')],[...a.slice(0,-1),zero('')]);else if(nextWasl&&sp.endsWith('0'))push(a.slice(0,-1));else if(nextWasl&&sp.endsWith('?'))push([...a.slice(0,-1),one('')]);else if(/[هم]$/.test(bare))push(a,[...a,zero('')]);else push(a);return}
    // حروف داخلة على «ال»
    const pre=bare.match(/^([وفبك]|[وف][بك])?ال(?=..)/);
    let art=-1;
    if(pre){const p=(pre[1]||'').length,L=w[p+1],N=w[p+2];if(!VOW.includes(L.v)&&!L.sh&&!VOW.includes(w[p].v==='َ'&&p===0?'':w[p].v===A?'':w[p].v===''?'':w[p].v)&&!(p===0&&/^(الى|الا|الي)$/.test(bare)))art=p;if(N===undefined)art=-1}
    if(art>=0){
      for(let k=0;k<art;k++)push([one(w[k].c)]);
      if(wi===0&&art===0)push([one('أ')]);
      const N=w[art+2];
      if(SUN.includes(N.c)&&w[art+1].v!==SK||N.sh){push([zero(N.c)]);N.sh=false}else if(N.c==='ا'&&!N.v){push([one('ل')]);w.splice(art+2,1)}else push([zero('ل')]);
      i=art+2;if(w[i])w[i].v=w[i].v||'!';
    }else if(/^لل./.test(bare)&&w.length>3&&!w[1].sh&&!VOW.includes(w[1].v)){
      push([one('ل')]);const N=w[2];if(SUN.includes(N.c)||N.sh){push([zero(N.c)]);N.sh=false}else push([zero('ل')]);i=2;w[2].v=w[2].v||'!';
    }else if(isWasl(w)){if(wi===0)push([one('ا')]);i=1;
      // همزة قطع كُتبت بلا همزة: بديل احتمالي
      if(wi>0&&(w[0].v===A||!w[1]))push([],[one('أ')])}
    const start=i;
    for(;i<w.length;i++){
      const x=w[i],p=w[i-1],end=i===w.length-1,n=w[i+1];
      const vowelled=VOW.includes(x.v)||x.v==='!';
      if(x.c==='آ'){push([one('ء'),zero('ا')]);continue}
      if(x.v===DG&&x.c!=='ى'&&x.c!=='ا'){if(x.sh)push([zero(x.c)]);push([one(x.c),zero('ا')]);continue}
      if(x.c==='ا'&&i>start-1){
        if(x.v===AN){ // تنوين نصب على الألف
          if(last&&end)push([zero('ا')]);else push([nextWasl?one('ن'):zero('ن')]);continue}
        if(p&&p.v===AN&&end)continue;            // ألف بعد حرف منوّن
        if(end&&p?.c==='و'&&!VOW.includes(p.v)&&!p.sh&&i>1)continue; // ألف الجماعة
        if(x.v===I||x.v===U_){ if(i===1)continue; push([one('ا')]);continue} // وصل بعد حرف زائد
        if(end&&nextWasl)continue;               // حذف المد قبل ساكن
        if(i===1&&'وفبكل'.includes(p?.c||'-')&&n&&!end)push([zero('ا')],[]); // وصل أو مد
        else if(end&&bare==='انا'||end&&bare==='أنا')push([zero('ا')],[]);
        else push([zero('ا')]);continue}
      if(x.c==='ى'&&end){if(x.v===AN||p?.v===AN){if(p?.v!==AN)push([last?zero('ا'):nextWasl?one('ن'):zero('ن')]);continue}if(nextWasl)continue;push([zero('ا')]);continue}
      if((x.c==='و'||x.c==='ي'||x.c==='ى')&&!x.v&&!x.sh&&i>start){
        if(end&&nextWasl&&(p?.v===I&&x.c!=='و'||p?.v===U_&&x.c==='و'||!p?.v)){push([],[one(x.c)]);continue}
        if(n?.c==='ا'&&!(x.c==='و'&&i===w.length-2)){push([one(x.c)]);continue}
        const madd=x.c==='و'?p?.v===U_:p?.v===I;
        if(madd)push([zero(x.c)]);
        else if(p?.v===A||p?.v==='!')push([zero(x.c)],...(n?.c==='ا'||end?[[one(x.c)]]:[]));
        else push([zero(x.c)],[one(x.c)]);continue}
      const lead:Unit[]=x.sh?[zero(x.c)]:[];
      if(TAN.includes(x.v)){
        if(last&&end)push([...lead,one(x.c),zero('~')]);
        else push([...lead,one(x.c),nextWasl?one('ن'):zero('ن')]);continue}
      if(x.v===SK){push([...lead,end&&nextWasl?one(x.c):zero(x.c)]);continue}
      if(end&&last){ // آخر الشطر: إشباع أو تسكين
        if(vowelled)push([...lead,one(x.c),zero('~')]);
        else if(x.sh)push([zero(x.c)],[zero(x.c),one(x.c),zero('~')]);
        else push([zero(x.c)],[one(x.c),zero('~')]);continue}
      if(vowelled){
        const prevMove=p&&(VOW.includes(p.v));
        if(end&&((x.c==='ه'&&(x.v===U_||x.v===I)&&(prevMove||!p?.v&&!'اويى'.includes(p?.c||'ا')))||(x.c==='م'&&x.v===U_&&/[هكت]م$/.test(bare)))&&!nextWasl)push([...lead,one(x.c)],[...lead,one(x.c),zero('~')]);
        else push([...lead,one(x.c)]);continue}
      if(i===start||x.sh||(n&&!n.v&&!n.sh&&'اويى'.includes(n.c)&&!(n.c==='ا'&&n.i===i))){ // أول الكلمة متحرك أبدًا، والمشدّد متحرك الثاني
        push([...lead,one(x.c)]);continue}
      if(end&&nextWasl){push([one(x.c)]);continue}
      if(end&&/[هكت]م$/.test(bare)){push([zero(x.c)],[one(x.c),zero('~')]);continue}
      if(end&&x.c==='ه'){push([one(x.c)],[one(x.c),zero('~')],[zero(x.c)]);continue}
      if(end&&x.c==='ة'){push([one(x.c)],[one(x.c),zero('ن')]);continue}
      if(end)push([{s:'?',l:x.c}],[one(x.c),zero('ن')]);else push([{s:'?',l:x.c}]);
    }
  });
  return out;
}
// ---------- البحور ----------
export interface MeterDef{id:string;name:string;feet:string;key:string;lines:string[][][]}
const F=['11010','1101'],M=['1101010','110110','110101'],MS=['1010110','110110','101110'],FA=['10110','1110'],FT=['1011010','111010'],MT=['1110110','1010110'],MW=['1101110','1101010'];
/** كل صورة: مصفوفة مواقع، ولكل موقع صوره الجائزة. القيم مأخوذة من الزحافات والعلل المشهورة في كتب العروض */
export const METERS:MeterDef[]=[
 {id:'tawil',name:'الطويل',feet:'فعولن مفاعيلن فعولن مفاعيلن',key:'طويلٌ له دون البحور فضائلُ ** فعولن مفاعيلن فعولن مفاعلُ',lines:[[[...F,'1010','101'],M,F,['110110','1101010','11010','110100']]]},
 {id:'madid',name:'المديد',feet:'فاعلاتن فاعلن فاعلاتن',key:'لمديد الشعر عندي صفاتُ ** فاعلاتن فاعلن فاعلاتُ',lines:[[FT,FA,['1011010','111010','10110','101100','1110','1010']]]},
 {id:'basit',name:'البسيط',feet:'مستفعلن فاعلن مستفعلن فاعلن',key:'إنّ البسيط لديه يبسط الأملُ ** مستفعلن فاعلن مستفعلن فعلُ',lines:[[MS,FA,MS,['1110','1010']],[MS,FA,['1010110','110110','101110','10101100','101010','11010']]]},
 {id:'wafir',name:'الوافر',feet:'مفاعلتن مفاعلتن فعولن',key:'بحور الشعر وافرها جميلُ ** مفاعلتن مفاعلتن فعولُ',lines:[[[...MW,'101110','101010'],MW,['11010']],[MW,MW]]},
 {id:'kamil',name:'الكامل',feet:'متفاعلن متفاعلن متفاعلن',key:'كمل الجمال من البحور الكاملُ ** متفاعلن متفاعلن متفاعلُ',lines:[[MT,MT,['1110110','1010110','111010','101010','1110','1010']],[MT,['1110110','1010110','111011010','101011010','11101100','10101100','111010','101010']]]},
 {id:'hazaj',name:'الهزج',feet:'مفاعيلن مفاعيلن',key:'على الأهزاج تسهيلُ ** مفاعيلن مفاعيلُ',lines:[[['1101010','110101'],['1101010','11010']]]},
 {id:'rajaz',name:'الرجز',feet:'مستفعلن مستفعلن مستفعلن',key:'في أبحر الأرجاز بحرٌ يسهلُ ** مستفعلن مستفعلن مستفعلُ',lines:[[[...MS,'11110'],[...MS,'11110'],[...MS,'11110','101010','11010']],[MS,MS]]},
 {id:'ramal',name:'الرمل',feet:'فاعلاتن فاعلاتن فاعلاتن',key:'رمل الأبحر ترويه الثقاتُ ** فاعلاتن فاعلاتن فاعلاتُ',lines:[[FT,FT,['10110','1110','1011010','111010','101100','11100']],[FT,['1011010','111010','10110','1110','10110100']]]},
 {id:'sari',name:'السريع',feet:'مستفعلن مستفعلن مفعولاتُ',key:'بحرٌ سريعٌ ما له ساحلُ ** مستفعلن مستفعلن فاعلُ',lines:[[MS,MS,['10110','101100','1110','1010']]]},
 {id:'munsarih',name:'المنسرح',feet:'مستفعلن مفعولاتُ مستفعلن',key:'منسرحٌ فيه يُضرب المثلُ ** مستفعلن مفعولاتُ مفتعلُ',lines:[[MS,['101101','1010101','110101'],['101110','101010']]]},
 {id:'khafif',name:'الخفيف',feet:'فاعلاتن مستفع لن فاعلاتن',key:'يا خفيفًا خفّت به الحركاتُ ** فاعلاتن مستفع لن فاعلاتُ',lines:[[FT,['1010110','110110'],['1011010','111010','101010','10110','1110']],[FT,['1010110','110110']]]},
 {id:'mudari',name:'المضارع',feet:'مفاعيلن فاع لاتن',key:'تُعدّ المضارعاتُ ** مفاعيلُ فاع لاتُ',lines:[[['110101','110110'],['1011010']]]},
 {id:'muqtadab',name:'المقتضب',feet:'مفعولاتُ مستفعلن',key:'اقتضب كما سألوا ** مفعلاتُ مفتعلُ',lines:[[['101101','110101'],['101110']]]},
 {id:'mujtath',name:'المجتث',feet:'مستفع لن فاعلاتن',key:'إن جُثّت الحركاتُ ** مستفع لن فاعلاتُ',lines:[[['1010110','110110'],['1011010','111010','101010']]]},
 {id:'mutaqarib',name:'المتقارب',feet:'فعولن فعولن فعولن فعولن',key:'عن المتقارب قال الخليلُ ** فعولن فعولن فعولن فعولُ',lines:[[[...F,'1010'],F,F,['11010','1101','1100','110','10']],[F,F,['11010','110','1100']]]},
 {id:'mutadarak',name:'المتدارك',feet:'فاعلن فاعلن فاعلن فاعلن',key:'حركات المحدث تنتقلُ ** فعلن فعلن فعلن فعلُ',lines:[[['10110','1110','1010'],['10110','1110','1010'],['10110','1110','1010'],['10110','1110','1010','101100','11100']]]},
];
export const FOOT_NAMES:Record<string,string>={'11010':'فعولن','1101':'فعولُ','1010':'فعْلن','101':'فعْلُ','1101010':'مفاعيلن','110110':'مفاعلن','110101':'مفاعيلُ','110100':'مفاعيلْ','10110':'فاعلن','1110':'فعِلن','1011010':'فاعلاتن','111010':'فعِلاتن','101100':'فاعلانْ','11100':'فعِلانْ','1010110':'مستفعلن','101110':'مفتعلن','11110':'فعَلتن','10101100':'مستفعلانْ','101010':'مفعولن','1101110':'مفاعلَتن','1110110':'متَفاعلن','111011010':'متَفاعلاتن','101011010':'متْفاعلاتن','11101100':'متَفاعلانْ','101101':'مفعلاتُ','1010101':'مفعولاتُ','1100':'فعولْ','110':'فعَلْ','10':'فعْ','10110100':'فاعلاتانْ'};
const nameIn=(m:string,p:string)=>m==='kamil'&&p==='1010110'?'متْفاعلن':m==='kamil'&&p==='111010'?'متَفاعلْ':m==='wafir'&&p==='1101010'?'مفاعلْتن':FOOT_NAMES[p]||p;
// مطابقة بالتتبع: موضع في المقاطع × موضع في النمط
interface Hit{feet:string[];unk:number;letters:string[]}
function matchLine(seq:Alt[],line:string[][]):Hit|null{
  let best:Hit|null=null,budget=6000;
  const walk=(si:number,ui:number,alt:Unit[]|null,fi:number,pat:string|null,pi:number,feet:string[],lt:string[],unk:number)=>{
    if(--budget<0||best&&unk>=best.unk)return;
    while(alt===null||ui>=alt.length){
      if(si>=seq.length){if(pat&&pi===pat.length&&fi===line.length-1)best={feet:[...feet,pat],unk,letters:[...lt]};return}
      const a=seq[si];if(a.length>1){for(const x of a)walk(si+1,0,x,fi,pat,pi,feet,lt,unk);return}
      alt=a[0];ui=0;si++;
    }
    if(pat===null){for(const p of line[fi])walk(si,ui,alt,fi,p,0,feet,[...lt,''],unk);return}
    if(pi===pat.length){if(fi===line.length-1)return;for(const p of line[fi+1])walk(si,ui,alt,fi+1,p,0,[...feet,pat],[...lt,''],unk);return}
    const u=alt[ui];if(u.s!=='?'&&u.s!==pat[pi])return;
    const l2=[...lt];l2[l2.length-1]+=u.l==='~'?'':u.l;
    walk(si,ui+1,alt,fi,pat,pi+1,feet,l2,unk+(u.s==='?'?1:0));
  };
  walk(0,0,null,0,null,0,[],[],0);return best;
}
export function scanHemistich(h:string,meter:MeterDef):{feet:Foot[];unk:number;total:number}|null{
  const seq=phonetic(h);if(seq.length<6)return null;let b:Hit|null=null;
  for(const l of meter.lines){const r=matchLine(seq,l);if(r&&(!b||r.unk<b.unk))b=r}
  return b?{feet:b.feet.map((p,i)=>({name:nameIn(meter.id,p),pat:p,text:b!.letters[i]})),unk:b.unk,total:b.feet.join('').length}:null;
}
/** رموز المقطع للعرض: (/) متحرك و(٥) ساكن، معكوسة حتى تُقرأ من اليمين في سطر ثابت الاتجاه */
export const symbols=(p:string)=>[...p].reverse().map(c=>c==='1'?'/':'٥').join('');
export const meterById=(id?:string|null)=>METERS.find(m=>m.id===id);
export const tashkeelRatio=(h:string)=>{const c=stripMarks(h).replace(/[^ء-ي]/g,'').length;return c?(h.match(/[ً-ْٰ]/g)||[]).length/c:0};
export interface MeterResult{id:string;share:number;tested:number;second:number}
/** يحدد بحر القصيدة إحصائيًا. يعيد null حين لا تكفي القرائن */
export function detectMeter(hemis:string[],max=40):MeterResult|null{
  const hs=hemis.filter(h=>h.trim().length>6&&tashkeelRatio(h)>.28);
  if(hs.length<2)return null;
  const step=Math.max(1,Math.floor(hs.length/max)),smp=hs.filter((_,i)=>i%step===0).slice(0,max);
  const seqs=smp.map(phonetic);
  const sc=METERS.map(m=>{let n=0,u=0;for(const s of seqs){let ok:Hit|null=null;for(const l of m.lines){const r=matchLine(s,l);if(r&&(!ok||r.unk<ok.unk))ok=r}if(ok){n++;u+=ok.unk}}return{id:m.id,share:n/smp.length,u}}).sort((a,b)=>b.share-a.share||a.u-b.u);
  let[a,b]=sc;
  // الرجز صورة مُضمَرة من الكامل، والهزج صورة معصوبة من مجزوء الوافر: عند التساوي يُرجَّح الأخص
  if(a.share===b.share){const s=[a.id,b.id].sort().join();if(s==='kamil,rajaz'){a=sc.find(x=>x.id==='rajaz')!;b={...b,share:0}}else if(s==='hazaj,wafir'){a=sc.find(x=>x.id==='hazaj')!;b={...b,share:0}}}
  return a.share>=.6&&a.share-b.share>=.2?{id:a.id,share:a.share,tested:smp.length,second:b.share}:null;
}
