// يولّد أيقونات التطبيق من الشعار
import sharp from'sharp';import fs from'node:fs';
const svg=fs.readFileSync('public/icons/logo.svg','utf8');
const full=svg.replace('rx="84" ','').replace('<g fill','<g transform="translate(256 256) scale(.74) translate(-256 -262)" fill');
for(const s of[192,512])await sharp(Buffer.from(svg),{density:300}).resize(s,s).png().toFile(`public/icons/icon-${s}.png`);
await sharp(Buffer.from(full),{density:300}).resize(512,512).png().toFile('public/icons/maskable-512.png');
