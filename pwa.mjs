let installPrompt = null;
let registration = null;
let installedHere = false;
let refreshOnChange = false;
const standaloneQuery = window.matchMedia('(display-mode: standalone)');
const inApp = () => installedHere || standaloneQuery.matches || navigator.standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = () => /Android/i.test(navigator.userAgent);
const svg = path => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const phone = svg('M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2 M10 18h4');
const closeIcon = svg('m6 6 12 12M6 18 18 6');
const paths={dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',projects:'M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-5h6v5 M8 9h1m6 0h1M8 12h1m6 0h1',execution:'M4 17v-3a8 8 0 0 1 16 0v3M2 17h20v4H2z M9 6v6m6-6v6',menu:'M4 6h16M4 12h16M4 18h16'};

export function mountMobile(){
  document.querySelectorAll('.mobile-tabbar,.install-card,.pwa-header-install,.pwa-settings-card').forEach(el=>el.remove());
  const page=(location.hash.slice(1)||'dashboard').split('/')[0];
  const nav=document.createElement('nav');nav.className='mobile-tabbar';nav.setAttribute('aria-label','التنقل السريع');
  nav.innerHTML=[['dashboard','الرئيسية'],['projects','المشاريع'],['execution','التنفيذ']].map(([key,label])=>`<a href="#${key}" class="${page===key||key==='projects'&&page==='project'?'active':''}" ${page===key?'aria-current="page"':''}>${svg(paths[key])}<span>${label}</span></a>`).join('')+`<button type="button" data-action="menu" aria-label="المزيد من الصفحات">${svg(paths.menu)}<span>المزيد</span></button>`;
  document.querySelector('.main-shell')?.append(nav);
  if(!inApp()){
    const button=document.createElement('button');button.className='btn small pwa-header-install';button.dataset.pwa='install';button.setAttribute('aria-label','تثبيت التطبيق على الجهاز');button.innerHTML=phone+'<span>تثبيت</span>';
    document.querySelector('.top-actions')?.prepend(button);
    if(page==='dashboard'){
      const card=document.createElement('section');card.className='install-card';card.setAttribute('aria-label','تطبيق أثر');
      card.innerHTML=`<img src="/icons/app-192.png" alt="" width="48" height="48"><div><h2>مشاريعك، معك في الموقع.</h2><p>ثبّت التطبيق للوصول إليه من شاشة موبايلك.</p></div><button class="btn primary small" data-pwa="install">تثبيت التطبيق</button>`;
      document.querySelector('.page-head')?.after(card);
    }
  }
  if(page==='settings'){
    const card=document.createElement('section');card.className='panel pwa-settings-card';
    card.innerHTML=`<div class="panel-head"><h2>التطبيق على الموبايل</h2>${phone}</div><div class="panel-body"><p>${inApp()?'أنت تستخدم نافذة التطبيق المستقلة.':'ثبّت أثر على الموبايل أو الكمبيوتر من هذا الرابط.'}</p><p class="small muted" style="margin:8px 0 16px">يتطلب فتح التطبيق اتصالًا بالإنترنت وتسجيل الدخول إلى حسابك. بياناتك تُحفظ على السحابة وتظهر على كل أجهزتك بعد تسجيل الدخول.</p><div class="actions"><button class="btn ${inApp()?'':'primary'}" data-pwa="install">${inApp()?'تعليمات التثبيت على جهاز آخر':'تثبيت التطبيق'}</button><button class="btn" data-pwa="check-update">التحقق من تحديث التطبيق</button></div><p id="pwa-update-status" class="small muted" role="status" style="margin-top:12px"></p></div>`;
    document.querySelector('.settings-grid')?.before(card);
  }
  updateConnection();
}

function instructions(){
  let dialog=document.querySelector('#install-dialog');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='install-dialog';dialog.setAttribute('aria-labelledby','install-title');document.body.append(dialog);dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});}
  const ios='<ol><li>افتح رابط المنصة في <strong>Safari</strong> وسجّل دخولك.</li><li>افتح قائمة <strong>المشاركة</strong>، ثم اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</li><li>فعّل <strong>فتح كتطبيق ويب</strong> إذا ظهر، ثم اضغط <strong>إضافة</strong>.</li></ol>';
  const android='<ol><li>افتح المنصة في <strong>Chrome</strong> وسجّل دخولك.</li><li>اضغط زر <strong>تثبيت التطبيق</strong> هنا إذا ظهرت نافذة التثبيت.</li><li>أو افتح قائمة المتصفح واختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>، ثم أكّد التثبيت.</li></ol>';
  const desktop='<p>على الكمبيوتر، استخدم خيار تثبيت التطبيق في شريط العنوان أو قائمة Chrome أو Edge. إذا لم يظهر الخيار، افتح الرابط في المتصفح مباشرة وأعد المحاولة بعد تسجيل الدخول.</p>';
  dialog.innerHTML=`<div class="modal-header"><h2 id="install-title">تطبيق أثر</h2><button class="round-btn" data-pwa="close-install" aria-label="إغلاق تعليمات التثبيت">${closeIcon}</button></div><div class="modal-content"><div class="install-intro"><img src="/icons/app-192.png" alt="" width="64" height="64"><div><strong>أيقونة على شاشتك الرئيسية</strong><p class="muted small">الموقع نفسه، في نافذة مستقلة.</p></div></div>${isIOS()?`<h3>التثبيت على iPhone وiPad</h3>${ios}`:isAndroid()?`<h3>التثبيت على Android</h3>${android}`:`<h3>على هذا الكمبيوتر</h3>${desktop}<details><summary>التثبيت على Android</summary>${android}</details><details><summary>التثبيت على iPhone وiPad</summary>${ios}</details>`}<p class="notice info" style="margin:20px 0 0">استخدم حساب ChatGPT المسموح له بالدخول. هذه نسخة تجريبية تحفظ تعديلاتك على الجهاز فقط، دون مزامنة مع الأجهزة الأخرى.</p><div class="form-actions"><button class="btn primary" data-pwa="close-install">فهمت</button></div></div>`;
  if(!dialog.open)dialog.showModal();
}

async function install(){
  if(!installPrompt){instructions();return;}
  const prompt=installPrompt;installPrompt=null;
  try{await prompt.prompt();const result=await prompt.userChoice;if(result.outcome==='accepted'){const status=document.querySelector('#pwa-update-status');if(status)status.textContent='تم قبول طلب التثبيت. أكمل خطوات المتصفح إن ظهرت.';}}
  catch{instructions();}
}

function updateConnection(){
  let bar=document.querySelector('#connection-bar');
  if(navigator.onLine){bar?.remove();return;}
  if(!bar){bar=document.createElement('div');bar.id='connection-bar';bar.className='connection-bar';bar.setAttribute('role','status');document.body.append(bar);}
  bar.textContent='غير متصل · التعديلات الحالية تُحفظ على هذا الجهاز';
}
function showUpdate(){
  // تحديث تلقائي: إن لم تكن هناك نافذة إدخال مفتوحة، طبّق التحديث وأعد التحميل فورًا حتى يرى المستخدم آخر نسخة.
  if(registration?.waiting&&!document.querySelector('dialog[open]')){refreshOnChange=true;registration.waiting.postMessage({type:'ACTIVATE_UPDATE'});return;}
  if(document.querySelector('#pwa-update'))return;
  const update=document.createElement('div');update.id='pwa-update';update.className='pwa-update';update.setAttribute('role','status');
  update.innerHTML='<span>تحديث جديد للتطبيق جاهز.</span><button class="btn primary small" data-pwa="apply-update">تحديث الآن</button>';
  document.body.append(update);
}
function installNotice(message){let notice=document.querySelector('#pwa-transient');if(!notice){notice=document.createElement('div');notice.id='pwa-transient';notice.className='pwa-update';notice.setAttribute('role','status');document.body.append(notice);}notice.textContent=message;setTimeout(()=>notice.remove(),6000);}

window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
window.addEventListener('appinstalled',()=>{installedHere=true;installPrompt=null;document.querySelector('#install-dialog')?.close();mountMobile();installNotice('تم تثبيت التطبيق بنجاح. يمكنك فتحه من أيقونته.');});
standaloneQuery.addEventListener('change',mountMobile);
window.addEventListener('online',updateConnection);
window.addEventListener('offline',updateConnection);
document.addEventListener('click',async event=>{
  const action=event.target.closest('[data-pwa]')?.dataset.pwa;if(!action)return;
  if(action==='install')await install();
  if(action==='close-install')document.querySelector('#install-dialog')?.close();
  if(action==='check-update'){
    const status=document.querySelector('#pwa-update-status');
    if(!navigator.onLine){status.textContent='اتصل بالإنترنت للتحقق من التحديثات.';return;}
    if(!registration){status.textContent='أعد فتح التطبيق في Chrome أو Safari عبر الرابط الآمن ثم حاول مجددًا.';return;}
    status.textContent='جارٍ التحقق…';
    try{await registration.update();status.textContent=registration.waiting?'يوجد تحديث جاهز. اضغط تحديث الآن.':registration.installing?'يجري تجهيز تحديث التطبيق.':'تم التحقق. ستظهر رسالة عند توفر تحديث جديد.';if(registration.waiting)showUpdate();}
    catch{status.textContent='تعذر التحقق من التحديث. تحقق من الاتصال وأعد المحاولة.';}
  }
  if(action==='apply-update'){
    if(document.querySelector('dialog[open]')){installNotice('احفظ أو أغلق نافذة الإدخال قبل تحديث التطبيق.');return;}
    if(registration?.waiting){refreshOnChange=true;registration.waiting.postMessage({type:'ACTIVATE_UPDATE'});}
  }
});

if('serviceWorker' in navigator && window.isSecureContext){
  // التسجيل فورًا (وليس عند load) لأن التطبيق قد ينتظر تسجيل الدخول قبل اكتمال التحميل.
  (async()=>{
    try{
      registration=await navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'});
      if(registration.waiting)showUpdate();
      registration.addEventListener('updatefound',()=>{const worker=registration.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)showUpdate();});});
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')registration.update().catch(()=>{});});
      navigator.serviceWorker.addEventListener('controllerchange',()=>{if(refreshOnChange){refreshOnChange=false;location.reload();}});
    }catch{ /* Installation instructions remain available in browsers without service worker support. */ }
  })();
}
