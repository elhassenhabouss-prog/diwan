// صور حقيقية مرخّصة من ويكيميديا كومنز → public/img (webp) مع سجلّ النِّسبة
import fs from 'node:fs';import sharp from 'sharp';
const UA={'User-Agent':'DiwanBuild/0.1 (open-source poetry reader; build-time import)'};
const L={
 jahili:['Qasr al-Farid, Hegra (Madain Salih), 1st cent. CE, Saudi Arabia (8).jpg','قصر الفريد في الحِجر (مدائن صالح)'],
 desert:['Sand Dunes sa.jpg','كثبان رملية في جزيرة العرب'],
 hijaz:['Landscape at Hegra (Madain Salih), Saudi Arabia (3).jpg','جبال الحجاز قرب الحِجر'],
 umawi:['Umayyad Mosque Mosaics, Damascus 004 (4979718402).jpg','فسيفساء الجامع الأموي بدمشق'],
 abbasi:['مأذنة الملوية في سامراء Malwiya Minaret Samarra.jpg','مئذنة الملوية في سامراء'],
 andalus:['Great Mosque of Cordoba, interior, 8th - 10th centuries (38) (29721130342).jpg','عقود جامع قرطبة'],
 shinqit:['مسجد العتيق بشنقيط.jpg','المسجد العتيق بشنقيط'],
 shinqitms:['Chinguetti-Manuscrit (3).jpg','مخطوط من مكتبات شنقيط'],
 ibnjinni:["Ibn Jinni's Commentary on al-Mutanabbis poetry.jpg",'مخطوط شرح ابن جني لشعر المتنبي'],
 wasiti:['Yahyâ ibn Mahmûd al-Wâsitî 001.jpg','من منمنمات الواسطي لمقامات الحريري (634هـ)'],
 wasitilib:['Maqamat al-Hariri, folio 86r (detail).jpg','من مخطوط مقامات الحريري، الورقة 86و'],
 rumdesert:['Jordan (8695104427).jpg','وادي رم'],
 dunes:['Chinguetti (14979972967).jpg','كثبان شنقيط'],
 mustansiriya:['المدرسة المستنصرية في بغداد (3) cropped edited.jpg','المدرسة المستنصرية ببغداد'],
 alhambra:['Court of the Lions, Alhambra de Granada (Spain).jpg','بهو السباع بقصر الحمراء'],
};
const credits={};
for(const[k,[t,ar]]of Object.entries(L)){
  const u=new URL('https://commons.wikimedia.org/w/api.php');Object.entries({action:'query',titles:'File:'+t,prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:1920,format:'json',formatversion:2}).forEach(([a,b])=>u.searchParams.set(a,b));
  const get=async u=>{for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,1500));const r=await fetch(u,{headers:UA});if(r.ok)return r;await new Promise(s=>setTimeout(s,((+r.headers.get('retry-after')||10)+1)*1000))}throw Error(k)};
  const x=(await(await get(u)).json()).query.pages[0].imageinfo[0];
  if(!fs.existsSync(`public/img/${k}.webp`)){const b=Buffer.from(await(await get(x.thumburl||x.url)).arrayBuffer());await sharp(b).resize({width:1600,withoutEnlargement:true}).webp({quality:72}).toFile(`public/img/${k}.webp`);await sharp(b).resize({width:640}).webp({quality:68}).toFile(`public/img/${k}-s.webp`)}
  const m=x.extmetadata;credits[k]={ar,file:t,url:x.descriptionurl,artist:(m.Artist?.value||'').replace(/<[^>]+>/g,'').trim().slice(0,80),license:m.LicenseShortName?.value};
}
fs.writeFileSync('public/img/credits.json',JSON.stringify(credits,null,1));console.log(Object.keys(credits).length);
