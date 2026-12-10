// أثر: الإشعارات.
// - جرس التنبيهات يعرض نشاط باقي الفريق منذ آخر زيارة (من سجل النشاط) والتنبيهات المفتوحة.
// - إشعارات المتصفح/الموبايل عند وصول تعديل من عضو آخر، وملخص يومي بالدفعات المستحقة.
const seenKey=ws=>`athar-notify-seen-${ws||'local'}`;
const dailyKey=ws=>`athar-notify-daily-${ws||'local'}`;
let ctx={ws:'',me:''};
export function setup(c){ctx={...ctx,...c};}
export const supported=()=>'Notification' in window;
export const permission=()=>supported()?Notification.permission:'unsupported';
export async function enable(){if(!supported())throw Error('هذا المتصفح لا يدعم الإشعارات.');const p=await Notification.requestPermission();if(p!=='granted')throw Error('لم يتم السماح بالإشعارات من المتصفح.');await show('تم تفعيل إشعارات أثر','ستصلك تنبيهات عند تحديث فريقك للمشاريع.');}
const others=data=>(data.audit||[]).filter(e=>e.by&&e.by!==ctx.me);
export function lastSeen(){return localStorage.getItem(seenKey(ctx.ws))||'';}
export function markSeen(){localStorage.setItem(seenKey(ctx.ws),new Date().toISOString());}
export function unread(data){const since=lastSeen();return others(data).filter(e=>!since||e.date>since);}
export function feed(data,limit=30){const since=lastSeen();return others(data).slice(0,limit).map(e=>({...e,unread:!since||e.date>since}));}
async function show(title,body,tag='athar'){
  if(permission()!=='granted')return;
  try{const reg=await navigator.serviceWorker?.getRegistration();if(reg?.showNotification){await reg.showNotification(title,{body,tag,icon:'icons/app-192.png',badge:'icons/app-192.png',lang:'ar',dir:'rtl'});return;}}catch{}
  try{new Notification(title,{body,tag,icon:'icons/app-192.png'});}catch{}
}
// يُستدعى عند وصول نسخة جديدة من الخادم: يُظهر إشعارًا بالتعديلات الجديدة من الآخرين.
export function onRemote(before,after){
  if(!before||!after)return;
  const known=new Set((before.audit||[]).map(e=>e.id));
  const fresh=others(after).filter(e=>!known.has(e.id));
  if(!fresh.length)return;
  const body=fresh.slice(0,3).map(e=>`${e.name||e.actor}: ${e.text}`).join('\n')+(fresh.length>3?`\nو${fresh.length-3} تحديثات أخرى`:'');
  if(document.hidden)show('تحديث جديد في أثر',body,'athar-activity');
}
// ملخص مرة واحدة يوميًا: الدفعات المتأخرة والمستحقة خلال 3 أيام.
export function daily(dueItems){
  const today=new Date().toISOString().slice(0,10);
  if(localStorage.getItem(dailyKey(ctx.ws))===today||!dueItems.length)return;
  localStorage.setItem(dailyKey(ctx.ws),today);
  const late=dueItems.filter(d=>d.late).length,soon=dueItems.length-late;
  show('دفعات تحتاج انتباهك',[late?`${late} دفعة متأخرة`:'',soon?`${soon} دفعة مستحقة خلال 3 أيام`:''].filter(Boolean).join(' · '),'athar-daily');
}
