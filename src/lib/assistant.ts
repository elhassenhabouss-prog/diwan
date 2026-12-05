// نقطة وصل لمساعد ذكي اختياري في المستقبل. لا شيء في التطبيق يعتمد عليه، ولا يُرسل نص المستخدم إلى أي جهة.
// لإضافة مزوّد: نفّذ الواجهة وسجّله بـ registerAssistant، ثم اعرض اقتراحاته في محبرتي دون أن تغيّر نص المستخدم إلا بموافقته.
export interface Suggestion{kind:'meter'|'rhyme'|'word'|'note';verse?:number;text:string}
export interface Assistant{name:string;suggest(input:{title:string;verses:[string,string][];meter:string}):Promise<Suggestion[]>}
let current:Assistant|null=null;
export const registerAssistant=(a:Assistant|null)=>{current=a};
export const assistant=()=>current;
