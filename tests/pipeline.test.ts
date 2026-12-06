// اختبارات تصحيحات خط البناء: تُصلح عيوب الترميز وحدها، ولا تمسّ اللفظ
import{describe,it,expect}from'vitest';
// @ts-ignore وحدة JavaScript في أدوات البناء
import{fixText}from'../tools/import/fix.mjs';
// @ts-ignore
import{findShift,unshift}from'../tools/import/align.mjs';

describe('fixText',()=>{
  it('يردّ الكاف الفارسية إلى همزة وصل',()=>{
    expect(fixText('إذا کنْقَشَعتْ')).toBe('إذا انْقَشَعتْ');
    expect(fixText('كَمَاکجْتَمَعْنا')).toBe('كَمَا اجْتَمَعْنا');
    expect(fixText('بِکلشيء')).toBe('بِالشيء');
  });
  it('ينقل الشدة من الألف إلى الحرف قبلها',()=>{expect(fixText('إلاّ')).toBe('إلّا')});
  it('يزيل الحركتين المتعارضتين ولا يرجّح إحداهما',()=>{expect(fixText('كَُتب')).toBe('كتب')});
  it('يحذف الحركة الزائدة مع تنوين من جنسها، ويزيل المتعارضين',()=>{expect(fixText('امرأًَ')).toBe('امرأً');expect(fixText('كتابٌِ')).toBe('كتاب')});
  it('يوحّد الحركة المكررة',()=>{expect(fixText('كَََتب')).toBe('كَتب')});
  it('يصلح الترقيم دون أن يمسّ النقاط المتتالية',()=>{
    expect(fixText('قال ، ثم مضى .')).toBe('قال، ثم مضى.');
    expect(fixText('بيع الشبع من.... جزر')).toBe('بيع الشبع من.... جزر');
    expect(fixText('أولًا،، ثانيًا')).toBe('أولًا، ثانيًا');
  });
  it('يردّ الياء الفارسية',()=>{expect(fixText('فی بیت')).toBe('فى بيت')});
  it('لا يغيّر نصًا سليمًا',()=>{const s='قِفا نَبكِ مِن ذِكرى حَبيبٍ وَمَنزِلِ';expect(fixText(s)).toBe(s)});
});

describe('findShift / unshift',()=>{
  // قصيدة ميمية سقط صدر بيتها الثالث، فانزاحت الأعجاز
  const v:[string,string][]=[['صدر أول','عجز ينتهي بالكرم'],['صدر ثان','عجز ينتهي بالقلم'],['عجز ثالث بالألم','صدر رابع'],['عجز رابع بالعلم','صدر خامس'],['عجز خامس بالحكم','']];
  it('يكتشف موضع الانزياح',()=>{expect(findShift(v)).toEqual({j:2,rawi:'م'})});
  it('يعيد كل عجز إلى صدره ويعلّم الشطر الساقط فارغًا',()=>{
    expect(unshift(v,2)).toEqual([['صدر أول','عجز ينتهي بالكرم'],['صدر ثان','عجز ينتهي بالقلم'],['','عجز ثالث بالألم'],['صدر رابع','عجز رابع بالعلم'],['صدر خامس','عجز خامس بالحكم']]);
  });
  it('لا يمسّ قصيدة سليمة',()=>{expect(findShift([['أ','بالكرم'],['ب','بالقلم'],['ج','بالألم']])).toBeNull()});
});

import{relocateVerse}from'../src/lib/schema.ts';
import{normalize}from'../src/lib/arabic.ts';
describe('relocateVerse',()=>{
  const v:[string,string][]=[['صدر أول','عجز أول'],['','عجز ثان'],['صدر ثالث','عجز ثالث']];
  it('يبقي البيت في موضعه إذا طابق',()=>{expect(relocateVerse(v,0,'صَدرُ أوّل','عجز أول',normalize)).toBe(0)});
  it('يتبع البيت إذا تغيّر موضعه',()=>{expect(relocateVerse(v,0,'صدر ثالث','عجز ثالث',normalize)).toBe(2)});
  it('يتبع الشطر إذا تفرّق الزوج القديم',()=>{expect(relocateVerse(v,1,'عجز ثان','صدر ثالث',normalize)).toBe(1)});
  it('يعيد -1 إن لم يجده',()=>{expect(relocateVerse(v,0,'لا وجود','له',normalize)).toBe(-1)});
});
