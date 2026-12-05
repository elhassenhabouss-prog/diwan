// الهيكل: الشريط الجانبي، الشريط العلوي، الشريط السفلي في الهاتف، والتوجيه إلى الشاشات
import{lazy,Suspense,useEffect,useState,Component,type ReactNode,type ErrorInfo}from'react';
import{Home,Compass,Library,PenLine,User,Landmark,Users,ScrollText,MessagesSquare,BookOpen,GraduationCap,Brain,BookA,Bookmark,Settings as Cog,Search,Sun,Moon,Info,Music4}from'lucide-react';
import{useRegisterSW}from'virtual:pwa-register/react';
import{useRoute,go}from'./lib/router.ts';
import{cat,todayLabel,hijriLabel,dateKey}from'./lib/data.ts';
import{useData,useSettings,setting,onSaveError,get}from'./lib/store.ts';
import{dueCards}from'./lib/schema.ts';
import{arNum}from'./lib/arabic.ts';
import{Logo,Toasts,ConfirmHost,Loading,ErrorBox,toast,A}from'./ui/kit.tsx';

const HomeS=lazy(()=>import('./screens/Home.tsx'));
const ExploreS=lazy(()=>import('./screens/Explore.tsx'));
const PoetsS=lazy(()=>import('./screens/Poets.tsx'));
const PoemsS=lazy(()=>import('./screens/Poems.tsx'));
const ReaderS=lazy(()=>import('./screens/Reader.tsx'));
const SearchS=lazy(()=>import('./screens/Search.tsx'));
const BooksS=lazy(()=>import('./screens/Books.tsx'));
const MajalisS=lazy(()=>import('./screens/Majalis.tsx'));
const AcademyS=lazy(()=>import('./screens/Academy.tsx'));
const MemoS=lazy(()=>import('./screens/Memo.tsx'));
const LexiconS=lazy(()=>import('./screens/Lexicon.tsx'));
const InkS=lazy(()=>import('./screens/Ink.tsx'));
const MeS=lazy(()=>import('./screens/Me.tsx'));

const ROUTES:Record<string,React.LazyExoticComponent<(p:{parts:string[]})=>ReactNode>>={
  '':HomeS,explore:ExploreS,eras:ExploreS,era:ExploreS,poets:PoetsS,poet:PoetsS,poems:PoemsS,poem:ReaderS,search:SearchS,
  books:BooksS,book:BooksS,read:BooksS,pdf:BooksS,majalis:MajalisS,khabar:MajalisS,academy:AcademyS,lesson:AcademyS,meters:AcademyS,meter:AcademyS,train:AcademyS,
  memo:MemoS,lexicon:LexiconS,ink:InkS,me:MeS,saved:MeS,settings:MeS,about:MeS,
};
// أي تبويب سفلي يضيء لكل شاشة
const TAB:Record<string,string>={'':'',explore:'explore',eras:'explore',era:'explore',poets:'explore',poet:'explore',poems:'explore',poem:'explore',search:'explore',majalis:'explore',khabar:'explore',academy:'explore',lesson:'explore',meters:'explore',meter:'explore',train:'explore',lexicon:'explore',books:'books',book:'books',read:'books',pdf:'books',saved:'books',ink:'ink',memo:'me',me:'me',settings:'me',about:'me'};

class Boundary extends Component<{children:ReactNode;k:string},{e:unknown}>{
  state={e:null as unknown};
  static getDerivedStateFromError(e:unknown){return{e}}
  componentDidCatch(e:unknown,i:ErrorInfo){console.error(e,i.componentStack)}
  componentDidUpdate(p:{k:string}){if(p.k!==this.props.k&&this.state.e)this.setState({e:null})}
  render(){
    if(!this.state.e)return this.props.children;
    const chunk=/dynamically imported|Importing a module|Failed to fetch/i.test(String(this.state.e));
    return<div className="page"><ErrorBox error={chunk?new Error(navigator.onLine?'تعذّر تحميل هذه الشاشة. ربما صدر تحديث للتطبيق.':'هذه الشاشة لم تُحفظ على الجهاز بعد، ولا يوجد اتصال.'):this.state.e} retry={()=>chunk?location.reload():this.setState({e:null})}/></div>;
  }
}
function useTheme(){
  const t=useSettings().theme;
  useEffect(()=>{
    const mq=matchMedia('(prefers-color-scheme: dark)');
    const apply=()=>{const v=t==='auto'?(mq.matches?'dark':'light'):t;document.documentElement.dataset.theme=v;document.querySelector('meta[name=theme-color]')?.setAttribute('content',v==='dark'?'#0E1C17':'#172C25')};
    apply();try{localStorage.setItem('diwan-theme',t)}catch{/* */}
    mq.addEventListener('change',apply);return()=>mq.removeEventListener('change',apply);
  },[t]);
}
// تذكير محلي: يعمل والتطبيق مفتوح أو في الخلفية فقط، فلا خادم يرسل الإشعارات
function useReminder(){
  const s=useSettings();
  useEffect(()=>{
    if(!s.reminder||typeof Notification==='undefined')return;
    const tick=async()=>{
      const t=dateKey(),[h,m]=s.reminderAt.split(':').map(Number),now=new Date();
      if(now.getHours()*60+now.getMinutes()<h*60+m||localStorage.getItem('diwan-reminded')===t||Notification.permission!=='granted')return;
      const due=Object.values(get().memo).reduce((n,p)=>n+dueCards(p,t).length,0);
      localStorage.setItem('diwan-reminded',t);
      const body=due?`لديك ${arNum(due)} من الأبيات تنتظر المراجعة اليوم.`:'وقت قراءتك اليومية في «دِيوَان».';
      const reg=await navigator.serviceWorker?.getRegistration();
      if(reg)void reg.showNotification('دِيوَان',{body,icon:'icons/icon-192.png',lang:'ar',dir:'rtl',tag:'daily'});else new Notification('دِيوَان',{body});
    };
    void tick();const id=setInterval(tick,60000);return()=>clearInterval(id);
  },[s.reminder,s.reminderAt]);
}
function Side({tab,path}:{tab:string;path:string}){
  const nFav=useData(d=>Object.keys(d.favs).length+Object.keys(d.verses).length);
  const due=useData(d=>{const t=dateKey();return Object.values(d.memo).reduce((n,p)=>n+dueCards(p,t).length,0)});
  const nDraft=useData(d=>Object.keys(d.drafts).length);
  const I=(to:string,Icon:typeof Home,label:string,count?:number,match?:string[])=>{
    const on=(match??[to]).includes(path)||(to===''&&path==='');
    return<A to={to} className={`item${on?' on':''}`}><Icon/>{label}{count?<span className="count">{arNum(count)}</span>:null}</A>;
  };
  void tab;
  return<aside className="side" aria-label="القائمة الرئيسية">
    <A to="" className="brand"><Logo/><div><div className="brand-word">دِيوَان</div><div className="brand-sub">في رحاب البيان العربي</div></div></A>
    <nav>
      {I('',Home,'الرئيسية')}
      <div className="group">استكشف</div>
      {I('eras',Landmark,'العصور الأدبية',0,['eras','era'])}
      {I('poets',Users,'الشعراء',0,['poets','poet'])}
      {I('poems',ScrollText,'القصائد والدواوين',0,['poems','poem'])}
      {I('majalis',MessagesSquare,'مجالس الأدب',0,['majalis','khabar'])}
      <div className="group">المكتبة</div>
      {I('books',BookOpen,'كتب التراث',0,['books','book','read','pdf'])}
      {I('saved',Bookmark,'محفوظاتي',nFav)}
      <div className="group">تعلّم</div>
      {I('academy',GraduationCap,'الأكاديمية',0,['academy','lesson'])}
      {I('meters',Music4,'البحور الشعرية',0,['meters','meter','train'])}
      {I('memo',Brain,'الحفظ والمراجعة',due)}
      {I('lexicon',BookA,'المعجم الأدبي')}
      <div className="group">لك</div>
      {I('ink',PenLine,'محبرتي',nDraft)}
      {I('me',User,'ملفي')}
      {I('settings',Cog,'الإعدادات')}
      {I('about',Info,'عن المنصة ومصادرها')}
    </nav>
    <div className="foot">{arNum(cat.stats.poems)} قصيدة · {arNum(cat.stats.verses)} بيتًا<br/>من {arNum(cat.stats.poets)} شاعرًا، موثقة المصدر</div>
  </aside>;
}
function Bottom({tab}:{tab:string}){
  const I=(to:string,Icon:typeof Home,label:string,key:string)=><A to={to} className={tab===key?'on':''}><Icon/>{label}</A>;
  return<nav className="bnav no-print" aria-label="التنقل">{I('',Home,'الرئيسية','')}{I('explore',Compass,'استكشف','explore')}{I('books',Library,'المكتبة','books')}{I('ink',PenLine,'محبرتي','ink')}{I('me',User,'ملفي','me')}</nav>;
}
function Top(){
  const s=useSettings();const dark=s.theme==='dark'||(s.theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);
  const[h]=useState(hijriLabel);
  return<header className="top no-print">
    <A to="" className="mbrand"><Logo size={30} color="var(--gold)"/><span className="brand-word">دِيوَان</span></A>
    <button className="searchbox" onClick={()=>go('search')}><Search size={17}/>ابحث في الأبيات والشعراء والكتب والمعجم…<kbd>/</kbd></button>
    <div className="date">{todayLabel()}{h&&<> · {h}</>}</div>
    <div className="tools">
      <button className="ib msearch" onClick={()=>go('search')} aria-label="البحث"><Search/></button>
      <button className="ib" onClick={()=>setting('theme',dark?'light':'dark')} aria-label={dark?'الوضع النهاري':'الوضع الليلي'} title={dark?'الوضع النهاري':'الوضع الليلي'}>{dark?<Sun/>:<Moon/>}</button>
    </div>
  </header>;
}
function Updater(){
  const{needRefresh:[need],updateServiceWorker}=useRegisterSW({onOfflineReady(){toast('حُفظ التطبيق على جهازك ويعمل الآن دون اتصال.')}});
  useEffect(()=>{if(need)toast('صدر تحديث جديد لـ«دِيوَان».',['حدّث الآن',()=>void updateServiceWorker(true)],60000)},[need,updateServiceWorker]);
  return null;
}
export function App(){
  const r=useRoute(),key=r.parts[0]??'',Screen=ROUTES[key];
  const tab=TAB[key]??'';
  useTheme();useReminder();
  const s=useSettings();
  useEffect(()=>{document.documentElement.style.setProperty('--scale',String(s.scale))},[s.scale]);
  useEffect(()=>{onSaveError(m=>toast(m))},[]);
  useEffect(()=>{
    const k=(e:KeyboardEvent)=>{const t=e.target as HTMLElement;if(t.closest('input,textarea,select,[contenteditable]'))return;if(e.key==='/'||(e.key==='k'&&(e.ctrlKey||e.metaKey))){e.preventDefault();go('search')}};
    addEventListener('keydown',k);return()=>removeEventListener('keydown',k);
  },[]);
  return<div className="app">
    <Side tab={tab} path={key}/>
    <div className="main">
      <Top/>
      <main className="content" id="main">
        <Boundary k={r.full}>
          <Suspense fallback={<Loading/>}>
            {Screen?<Screen key={key==='poem'?r.path:key} parts={r.parts}/>:<div className="page"><ErrorBox error={new Error('هذه الصفحة غير موجودة.')} retry={()=>go('')}/></div>}
          </Suspense>
        </Boundary>
      </main>
    </div>
    <Bottom tab={tab}/>
    <Toasts/><ConfirmHost/><Updater/>
  </div>;
}
