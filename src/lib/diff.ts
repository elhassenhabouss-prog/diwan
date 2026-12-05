// مقارنة كلمة بكلمة بين نسختين من البيت (أطول تتابع مشترك)
export type Part={t:string;k:'same'|'add'|'del'};
export function diffWords(a:string,b:string):Part[]{
  const x=a.split(/\s+/).filter(Boolean),y=b.split(/\s+/).filter(Boolean),n=x.length,m=y.length;
  const L=Array.from({length:n+1},()=>new Array<number>(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=x[i]===y[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const out:Part[]=[];let i=0,j=0;
  while(i<n&&j<m){if(x[i]===y[j]){out.push({t:x[i],k:'same'});i++;j++}else if(L[i+1][j]>=L[i][j+1])out.push({t:x[i++],k:'del'});else out.push({t:y[j++],k:'add'})}
  while(i<n)out.push({t:x[i++],k:'del'});while(j<m)out.push({t:y[j++],k:'add'});
  return out;
}
