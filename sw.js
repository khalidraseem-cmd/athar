/* أثر: عامل الخدمة.
 * - يحفظ ملفات التطبيق على الجهاز عند أول فتح، ليعمل التطبيق بدون إنترنت.
 * - ملفات التطبيق: من الشبكة أولًا (لتصل التحديثات فورًا) ثم من النسخة المحفوظة عند انقطاع الاتصال.
 * - مكتبات vendor الكبيرة: من النسخة المحفوظة أولًا.
 * - لا يحفظ أي طلبات لخوادم Supabase (البيانات وتسجيل الدخول)؛ البيانات يحفظها التطبيق نفسه.
 */
const RELEASE='athar-v12';
const SHELL=['/','/index.html','/manifest.webmanifest','/icon.svg','/icons/app-192.png'];
const OFFLINE=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>اتصل بالإنترنت | أثر</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#f3f6f7;color:#142d35;font:16px/1.8 system-ui,Tahoma,sans-serif;text-align:center;padding:24px}button{font:inherit;border:0;background:#087d67;color:#fff;border-radius:9px;padding:12px 26px;cursor:pointer}</style></head><body><main><h1>لنعد إلى مشاريعك.</h1><p>اتصل بالإنترنت لفتح التطبيق لأول مرة على هذا الجهاز.</p><button onclick="location.reload()">إعادة المحاولة</button></main></body></html>`;

self.addEventListener('install',e=>e.waitUntil(caches.open(RELEASE).then(c=>c.addAll(SHELL)).catch(()=>{})));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key!==RELEASE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data?.type==='ACTIVATE_UPDATE')self.skipWaiting();});

async function networkFirst(request,fallbackUrl){
  const cache=await caches.open(RELEASE);
  try{
    const response=await fetch(request);
    if(response.ok&&response.type==='basic')cache.put(fallbackUrl||request,response.clone());
    return response;
  }catch(err){
    const hit=await cache.match(fallbackUrl||request,{ignoreSearch:true});
    if(hit)return hit;
    throw err;
  }
}
async function cacheFirst(request){
  const cache=await caches.open(RELEASE);
  const hit=await cache.match(request);
  if(hit)return hit;
  const response=await fetch(request);
  if(response.ok&&response.type==='basic')cache.put(request,response.clone());
  return response;
}

self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const url=new URL(r.url);
  if(url.origin!==self.location.origin)return;
  // الصفحة التعريفية وملفات جوجل خارج التطبيق: من الشبكة مباشرة، ولا تُحفظ مكان صفحة التطبيق.
  if(url.pathname.startsWith('/about')||url.pathname==='/robots.txt'||url.pathname==='/sitemap.xml'||/^\/google[\w-]+\.html$/.test(url.pathname))return;
  if(r.mode==='navigate'){
    e.respondWith(networkFirst(r,'/index.html').catch(()=>new Response(OFFLINE,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-App-Release':RELEASE}})));
    return;
  }
  if(url.pathname.startsWith('/vendor/')){e.respondWith(cacheFirst(r));return;}
  e.respondWith(networkFirst(r));
});

self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{for(const c of list)if('focus' in c)return c.focus();return self.clients.openWindow('/#dashboard');}));});
