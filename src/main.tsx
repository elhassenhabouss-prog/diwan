import{createRoot}from'react-dom/client';
import'@fontsource/amiri/arabic-400.css';
import'@fontsource/amiri/arabic-700.css';
import'@fontsource/amiri/latin-400.css';
import'@fontsource/amiri/latin-700.css';
import'@fontsource/noto-naskh-arabic/arabic-400.css';
import'@fontsource/noto-naskh-arabic/arabic-600.css';
import'@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import'@fontsource/ibm-plex-sans-arabic/arabic-500.css';
import'@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import'@fontsource/ibm-plex-sans-arabic/latin-400.css';
import'@fontsource/ibm-plex-sans-arabic/latin-500.css';
import'./styles.css';
import{loadCatalog}from'./lib/data.ts';
import{openStore}from'./lib/store.ts';
import{App}from'./App.tsx';

const root=createRoot(document.getElementById('root')!);
async function boot(){
  root.render(<div className="boot"><div className="brand-word" style={{fontFamily:'Amiri,serif'}}>دِيوَان</div></div>);
  try{
    await Promise.all([loadCatalog(),openStore()]);
    root.render(<App/>);
  }catch(e){
    root.render(<div className="boot"><div style={{textAlign:'center',maxWidth:420,padding:20}}>
      <div className="brand-word" style={{fontFamily:'Amiri,serif'}}>دِيوَان</div>
      <p style={{margin:'18px 0',lineHeight:1.9}}>{navigator.onLine?'تعذّر تحميل فهرس المكتبة.':'لا يوجد اتصال بالإنترنت، ولم يُحفظ التطبيق على هذا الجهاز بعد.'}<br/><small style={{opacity:.7}}>{String((e as Error)?.message||e)}</small></p>
      <button className="btn primary" onClick={()=>location.reload()}>إعادة المحاولة</button></div></div>);
  }
}
void boot();
