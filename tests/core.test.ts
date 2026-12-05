import{describe,it,expect}from'vitest';
import{normalize,stripMarks,arNum,detectRawi,verses}from'../src/lib/arabic.ts';
import{scanHemistich,detectMeter,meterById,symbols}from'../src/lib/arud.ts';
import{matchLine,highlight,rhymeKey,distance,nearWords}from'../src/lib/find.ts';
import{parseBackup,makeBackup,mergeData,EMPTY,grade,dueCards,addDays}from'../src/lib/schema.ts';
import{diffWords}from'../src/lib/diff.ts';

describe('التطبيع',()=>{
  it('يتجاهل التشكيل ويوحّد الهمزات والتاء المربوطة والألف المقصورة',()=>{
    expect(normalize('عَلى قَدْرِ أهْلِ العَزْم')).toBe(normalize('على قدر اهل العزم'));
    expect(normalize('مدرسةٌ')).toBe(normalize('مدرسه'));
    expect(normalize('إلى')).toBe('الي');
    expect(normalize('ســـلام')).toBe('سلام');
  });
  it('لا يغيّر الحروف عند نزع الحركات فقط',()=>{expect(stripMarks('قِفَا نَبْكِ')).toBe('قفا نبك')});
  it('الأرقام والمعدود',()=>{expect(arNum(2026)).toBe('٢٠٢٦');expect(verses(1)).toBe('بيت واحد');expect(verses(2)).toBe('بيتان');expect(verses(5)).toBe('٥ أبيات');expect(verses(11)).toBe('١١ بيتًا')});
});
describe('الروي',()=>{
  it('يستخرج روي معلقة امرئ القيس',()=>{expect(detectRawi(['ومَنْزِلِ','فَحَوْملِ','وَشَمْألِ','فُلْفُلِ'])?.rawi).toBe('ل')});
  it('لا يجزم حين لا يطّرد حرف',()=>{expect(detectRawi(['كتاب','قلم','باب','نهر'])).toBeNull()});
});
describe('العروض',()=>{
  it('يقطّع مطلع المعلقة على الطويل',()=>{
    const r=scanHemistich('قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ ومَنْزِلِ',meterById('tawil')!);
    expect(r?.feet.map(f=>f.name)).toEqual(['فعولن','مفاعيلن','فعولن','مفاعلن']);
  });
  it('يتعرف على بحر الكامل',()=>{
    const r=detectMeter(['هَلْ غَادَرَ الشُّعَرَاءُ مِنْ مُتَرَدَّمِ','أَمْ هَلْ عَرَفْتَ الدَّارَ بَعْدَ تَوَهُّمِ','يَا دَارَ عَبْلَةَ بِالجَوَاءِ تَكَلَّمِي','وَعِمِي صَبَاحاً دَارَ عَبْلَةَ وَاسْلَمِي']);
    expect(r?.id).toBe('kamil');
  });
  it('لا يجزم بالبحر في نص غير مضبوط',()=>{expect(detectMeter(['قفا نبك من ذكرى حبيب ومنزل','بسقط اللوى بين الدخول فحومل'])).toBeNull()});
  it('رموز المقطع تُقرأ من اليمين',()=>{expect(symbols('11010')).toBe('٥/٥//')});
});
describe('البحث',()=>{
  const l=normalize('وَتَأتي علَى قَدْرِ الكِرامِ المَكارمُ');
  it('مطابقة الكلمة التامة مع أداة التعريف',()=>{expect(matchLine(l,normalize('كرام'),['كرام'])).toBe(0)});
  it('مطابقة جزء من كلمة',()=>{expect(matchLine(l,'مكار',['مكار'])).toBe(1)});
  it('كلمات متفرقة',()=>{expect(matchLine(l,'الكرام المكارم',['الكرام','المكارم'])).toBe(0);expect(matchLine(l,'المكارم قدر',['المكارم','قدر'])).toBe(2)});
  it('لا مطابقة',()=>{expect(matchLine(l,'سيف',['سيف'])).toBe(-1)});
  it('التظليل لا يغيّر النص',()=>{const h=highlight('عَلى قَدْرِ أهْلِ العَزْم','اهل');expect(h.map(x=>x.t).join('')).toBe('عَلى قَدْرِ أهْلِ العَزْم');expect(h.filter(x=>x.hit).map(x=>x.t)).toEqual(['أهْلِ'])});
  it('الاقتراح القريب',()=>{expect(distance('مكارم','مكارن')).toBe(1);expect(nearWords(['مكارن'],new Map([['مكارم',5]]))).toEqual(['مكارم'])});
  it('مفتاح القافية',()=>{expect(rhymeKey('العَزائِمُ').endsWith('يم')).toBe(true)});
});
describe('النسخ الاحتياطي',()=>{
  const d=EMPTY();d.verses['p:1']={poem:'p',i:1,a:'أ',b:'ب',at:5};d.settings.theme='dark';
  it('ذهاب وإياب دون فقد',()=>{const r=parseBackup(JSON.stringify(makeBackup(d)));expect(r.ok).toBe(true);if(r.ok){expect(r.data.verses['p:1'].a).toBe('أ');expect(r.data.settings.theme).toBe('dark');expect(r.skipped).toBe(0)}});
  it('يرفض ملفًا غريبًا وJSON تالفًا',()=>{expect(parseBackup('{"x":1}').ok).toBe(false);expect(parseBackup('{oops').ok).toBe(false);expect(parseBackup(JSON.stringify({app:'diwan',version:9,data:{}})).ok).toBe(false)});
  it('يستبعد العناصر التالفة ويعدّها، ويرفض المفاتيح الخطرة',()=>{
    const bad={app:'diwan',version:1,data:{verses:{ok:{poem:'p',i:0,a:'',b:'',at:1},bad:{poem:3},['__proto__']:{poem:'x',i:0,a:'',b:'',at:1}},settings:{theme:'neon',scale:99}}};
    const r=parseBackup(JSON.stringify(bad));expect(r.ok).toBe(true);
    if(r.ok){expect(Object.keys(r.data.verses)).toEqual(['ok']);expect(r.skipped).toBe(2);expect(r.data.settings.theme).toBe('auto');expect(r.data.settings.scale).toBe(1)}
  });
  it('الدمج يُبقي القديم ويأخذ الأحدث',()=>{
    const a=EMPTY(),b=EMPTY();a.notes.x={text:'قديم',at:1};a.notes.y={text:'لي',at:1};b.notes.x={text:'جديد',at:2};b.notes.z={text:'وارد',at:1};
    const m=mergeData(a,b);expect(m.notes.x.text).toBe('جديد');expect(m.notes.y.text).toBe('لي');expect(m.notes.z.text).toBe('وارد');
  });
});
describe('المراجعة المتباعدة',()=>{
  it('النجاح يباعد الموعد والإخفاق يقرّبه',()=>{
    const t='2026-12-05';let c=grade(undefined,true,t);expect(c.box).toBe(1);expect(c.due).toBe('2026-12-06');
    c=grade(c,true,c.due);expect(c.due).toBe(addDays('2026-12-06',3));
    const f=grade(c,false,c.due);expect(f.box).toBe(1);expect(f.lapses).toBe(1);
    expect(dueCards({perDay:2,at:0,cards:{0:{box:1,due:'2026-12-05',seen:1,lapses:0},1:{box:2,due:'2026-12-09',seen:2,lapses:0}}},'2026-12-05')).toEqual([0]);
  });
  it('حساب الأيام عبر الشهر',()=>{expect(addDays('2026-12-30',3)).toBe('2027-01-02')});
});
describe('مقارنة النسخ',()=>{
  it('يعلّم المضاف والمحذوف',()=>{const d=diffWords('أ ب ج','أ د ج');expect(d).toEqual([{t:'أ',k:'same'},{t:'ب',k:'del'},{t:'د',k:'add'},{t:'ج',k:'same'}])});
});

describe('صيغة العدد',()=>{
  it('يطابق العدد المعدود',async()=>{
    const{verses,poems}=await import('../src/lib/arabic.ts');
    expect(verses(1)).toBe('بيت واحد');
    expect(verses(2)).toBe('بيتان');
    expect(verses(5)).toBe('٥ أبيات');
    expect(verses(15)).toBe('١٥ بيتًا');
    expect(verses(100)).toBe('١٠٠ بيت');
    expect(poems(101)).toBe('١٠١ قصيدة');
  });
});
