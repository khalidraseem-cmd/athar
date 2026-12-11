// أثر: تسجيل الدخول والمزامنة مع Supabase.
// يحمّل مساحة عمل المستخدم، ويحفظ كل تعديل مع منع الكتابة فوق تعديلات جهاز آخر،
// ويستقبل التحديثات اللحظية من باقي أعضاء الفريق.
import {SUPABASE_URL,SUPABASE_KEY} from './config.mjs';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let sb=null, session=null, ws=null, version=0, member=null, channel=null;
let offline=false;
export const isOffline=()=>offline;
const SNAP='athar-offline-snapshot';
function snapshot(extra){try{const old=JSON.parse(localStorage.getItem(SNAP)||'{}');localStorage.setItem(SNAP,JSON.stringify({...old,...extra,at:new Date().toISOString()}));}catch{}}
let saving=Promise.resolve(), pending=0, status='synced', onRemote=()=>{}, onStatus=()=>{};

export const enabled=()=>Boolean(SUPABASE_URL&&SUPABASE_KEY);
export const info=()=>({workspaceId:ws,role:member?.role,projectId:member?.project_id,email:session?.user?.email,status});

async function client(){
  if(sb)return sb;
  // مكتبة Supabase محفوظة داخل المشروع (vendor) بدل تحميلها من موقع خارجي.
  if(!globalThis.supabase)await new Promise((ok,fail)=>{const s=document.createElement('script');s.src='vendor/supabase-2.120.0.js';s.onload=ok;s.onerror=()=>fail(Error('تعذّر تحميل مكتبة الاتصال.'));document.head.append(s);});
  const {createClient}=globalThis.supabase;
  sb=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  return sb;
}
function setStatus(s){status=s;onStatus(s);}

function authScreen(mode='signin',message=''){
  const titles={signin:'تسجيل الدخول',signup:'إنشاء حساب جديد',reset:'استعادة كلمة المرور'};
  document.getElementById('app').innerHTML=`<main class="auth-screen" id="main"><section class="auth-card">
   <div class="auth-brand"><img src="icon.svg" alt=""><div><strong>أثر</strong><span>إدارة مشاريع المقاولات</span></div></div>
   <h1>${titles[mode]}</h1>
   ${message?`<p class="notice info">${esc(message)}</p>`:''}
   <form id="auth-form" data-mode="${mode}" novalidate>
    ${mode==='signup'?`<label class="field"><span>الاسم</span><input name="name" autocomplete="name" required></label>`:''}
    <label class="field"><span>البريد الإلكتروني</span><input name="email" type="email" autocomplete="email" dir="ltr" required></label>
    ${mode!=='reset'?`<label class="field"><span>كلمة المرور</span><input name="password" type="password" minlength="8" autocomplete="${mode==='signup'?'new-password':'current-password'}" dir="ltr" required></label>`:''}
    <p class="form-error" id="auth-error" role="alert"></p>
    <button class="btn primary" type="submit">${mode==='signin'?'دخول':mode==='signup'?'إنشاء الحساب':'إرسال رابط الاستعادة'}</button>
   </form>
   <div class="auth-links">${mode!=='signin'?'<button class="link-btn" data-auth="signin">لدي حساب، تسجيل الدخول</button>':'<button class="link-btn" data-auth="signup">إنشاء حساب جديد</button><button class="link-btn" data-auth="reset">نسيت كلمة المرور؟</button>'}</div>
  </section></main>`;
}

function waitForSignIn(){
  return new Promise(resolve=>{
    authScreen();
    const app=document.getElementById('app');
    const onClick=e=>{const m=e.target.closest('[data-auth]')?.dataset.auth;if(m)authScreen(m);};
    const onSubmit=async e=>{
      if(e.target.id!=='auth-form')return;e.preventDefault();
      const f=e.target,mode=f.dataset.mode,err=f.querySelector('#auth-error'),btn=f.querySelector('button[type=submit]');
      const email=f.email.value.trim(),password=f.password?.value||'';
      err.textContent='';btn.disabled=true;
      try{
        if(!/^\S+@\S+\.\S+$/.test(email))throw Error('اكتب بريدًا إلكترونيًا صحيحًا.');
        if(mode!=='reset'&&password.length<8)throw Error('كلمة المرور 8 أحرف على الأقل.');
        if(mode==='signin'){const {data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;cleanup();resolve(data.session);}
        else if(mode==='signup'){const {data,error}=await sb.auth.signUp({email,password,options:{data:{name:f.name.value.trim()},emailRedirectTo:location.origin+location.pathname}});if(error)throw error;if(data.session){cleanup();resolve(data.session);}else authScreen('signin','أرسلنا رسالة تأكيد إلى بريدك. افتح الرابط ثم سجّل الدخول.');}
        else{const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error)throw error;authScreen('signin','إن كان البريد مسجلًا ستصلك رسالة لاستعادة كلمة المرور.');}
      }catch(x){err.textContent=translateError(x);btn.disabled=false;}
    };
    function cleanup(){app.removeEventListener('click',onClick);app.removeEventListener('submit',onSubmit);}
    app.addEventListener('click',onClick);app.addEventListener('submit',onSubmit);
  });
}

function translateError(e){
  const m=String(e?.message||e);
  if(/Invalid login credentials/i.test(m))return 'البريد أو كلمة المرور غير صحيحة.';
  if(/Email not confirmed/i.test(m))return 'البريد لم يُؤكَّد بعد. افتح رسالة التأكيد أولًا.';
  if(/already registered/i.test(m))return 'هذا البريد مسجل بالفعل. سجّل الدخول.';
  if(/rate limit/i.test(m))return 'محاولات كثيرة. انتظر قليلًا ثم حاول.';
  if(/Failed to fetch|NetworkError/i.test(m))return 'تعذّر الاتصال بالإنترنت.';
  if(/invoice_locked/.test(m))return 'لا يمكن تعديل أو حذف مستخلص صدرت له فاتورة ضريبية.';
  if(/forbidden|permission denied/i.test(m))return 'ليست لديك صلاحية لهذا التعديل.';
  return m;
}

function setupScreen(){
  return new Promise(resolve=>{
    document.getElementById('app').innerHTML=`<main class="auth-screen" id="main"><section class="auth-card">
     <div class="auth-brand"><img src="icon.svg" alt=""><div><strong>أثر</strong><span>إدارة مشاريع المقاولات</span></div></div>
     <h1>أهلًا بك في أثر</h1><p>لم تُضف إلى شركة بعد. أنشئ مساحة شركتك الآن، أو اطلب من مدير شركتك دعوتك ببريدك ثم سجّل الدخول مرة أخرى.</p>
     <form id="setup-form"><label class="field"><span>اسم الشركة</span><input name="company" required value="شركتي للمقاولات"></label>
     <label class="check"><input type="checkbox" name="demo" checked> ابدأ ببيانات تجريبية لاستكشاف التطبيق</label>
     <p class="form-error" id="setup-error" role="alert"></p>
     <button class="btn primary" type="submit">إنشاء مساحة الشركة</button></form>
     <div class="auth-links"><button class="link-btn" data-setup="signout">تسجيل الخروج</button></div></section></main>`;
    const app=document.getElementById('app');
    app.addEventListener('click',async e=>{if(e.target.closest('[data-setup=signout]')){await sb.auth.signOut();location.reload();}});
    app.addEventListener('submit',e=>{if(e.target.id!=='setup-form')return;e.preventDefault();resolve({company:e.target.company.value.trim()||'شركتي',demo:e.target.demo.checked,error:e.target.querySelector('#setup-error')});});
  });
}

// يبدأ الجلسة ويعيد بيانات مساحة العمل. makeData(company,demo) تبني بيانات مساحة جديدة.
export async function start(opts){
  try{return await startOnline(opts);}
  catch(e){
    // بدون إنترنت: نعرض آخر نسخة محفوظة على هذا الجهاز للاطلاع فقط.
    const snap=JSON.parse(localStorage.getItem(SNAP)||'null');
    const network=!navigator.onLine||/fetch|network|Failed to load|Load failed|تعذّر تحميل مكتبة/i.test(String(e?.message||e));
    if(network&&snap?.data){offline=true;ws=snap.ws;member={id:snap.ws,role:snap.role,project_id:snap.projectId};status='offline';return {data:snap.data,role:snap.role,projectId:snap.projectId,email:snap.email,name:snap.name,workspaces:[member],offline:true,savedAt:snap.at};}
    throw e;
  }
}
async function startOnline({makeData,remote,statusChange}){
  onRemote=remote||onRemote;onStatus=statusChange||onStatus;
  await client();
  ({data:{session}}=await sb.auth.getSession());
  if(!session)session=await waitForSignIn();
  sb.auth.onAuthStateChange((event,s)=>{session=s;if(event==='SIGNED_OUT')location.reload();});
  await sb.rpc('claim_invites');
  let {data:list,error}=await sb.rpc('my_workspaces');if(error)throw error;
  if(!list.length){
    for(;;){
      const choice=await setupScreen();
      const name=session.user.user_metadata?.name||session.user.email.split('@')[0];
      const d=makeData(choice.company,choice.demo,name,session.user.email);
      const {error:e}=await sb.rpc('create_workspace',{ws_name:choice.company,ws_data:d,owner_name:name});
      if(!e)break;choice.error.textContent=translateError(e);
    }
    ({data:list}=await sb.rpc('my_workspaces'));
  }
  const saved=localStorage.getItem('athar-active-workspace');
  member=list.find(w=>w.id===saved)||list[0];ws=member.id;localStorage.setItem('athar-active-workspace',ws);
  const data=await fetchData();
  subscribe();
  snapshot({ws,role:member.role,projectId:member.project_id,email:session.user.email,name:session.user.user_metadata?.name||'',data});
  return {data,role:member.role,projectId:member.project_id,email:session.user.email,name:session.user.user_metadata?.name||'',workspaces:list};
}

async function fetchData(){
  if(member.role==='المالك'){const {data,error}=await sb.rpc('owner_view',{ws});if(error)throw error;version=0;return data;}
  const {data,error}=await sb.rpc('staff_view',{ws});
  if(error)throw error;version=Number(data.version);return data.data;
}

function subscribe(){
  if(member.role==='المالك')return;
  channel=sb.channel('ws-'+ws).on('postgres_changes',{event:'*',schema:'public',table:'workspace_pings',filter:'workspace_id=eq.'+ws},async payload=>{if(!payload.new)return;
    if(pending||payload.new.version<=version)return;
    const d=await fetchData();snapshot({data:d});onRemote(d,'تم تحديث البيانات من عضو آخر في الفريق.');
  }).subscribe();
}

// يحفظ نسخة من البيانات بالترتيب. عند تعارض الإصدارات يعيد تحميل أحدث نسخة من الخادم.
export function save(data){
  if(!ws||member?.role==='المالك'||offline)return;
  const snapshot_data=structuredClone(data);pending++;setStatus('saving');
  saving=saving.then(async()=>{
    const {data:v,error}=await sb.rpc('save_workspace',{ws,ws_data:snapshot_data,expected_version:version});
    if(error){
      if(/version_conflict/.test(error.message)){const d=await fetchData();onRemote(d,'عدّل عضو آخر البيانات في نفس الوقت، فحُمّلت أحدث نسخة. راجع تعديلك وأعده إن لزم.');}
      else if(/invoice_locked|forbidden/.test(error.message)){const d=await fetchData();onRemote(d,'لم يُحفظ آخر تعديل: '+translateError(error)+' أُعيد تحميل آخر نسخة محفوظة.');}
      else throw error;
    }else{version=v;snapshot({data:snapshot_data});}
  }).then(()=>{pending--;setStatus(pending?'saving':'synced');},e=>{pending--;setStatus('error');console.error(e);onRemote(null,'تعذّر الحفظ على الخادم: '+translateError(e));});
}

// يزامن قائمة الفريق مع الأعضاء والدعوات الحقيقية (لمدير الشركة فقط).
export async function syncTeam(team){
  if(member?.role!=='مدير الشركة')return;
  const {data:members}=await sb.from('workspace_members').select('user_id,email,role,project_id').eq('workspace_id',ws);
  const {data:invites}=await sb.from('workspace_invites').select('id,email').eq('workspace_id',ws);
  const wanted=new Map(team.filter(u=>u.email).map(u=>[u.email.toLowerCase(),u]));
  for(const [email,u] of wanted){
    const m=members.find(m=>(m.email||'').toLowerCase()===email);
    const row={role:u.role,project_id:u.role==='المالك'?u.projectId||null:null,display_name:u.name};
    if(m){if(m.user_id!==session.user.id)await sb.from('workspace_members').update(row).eq('workspace_id',ws).eq('user_id',m.user_id);}
    else await sb.from('workspace_invites').upsert({workspace_id:ws,email,...row},{onConflict:'workspace_id,email'});
  }
  for(const m of members)if(m.user_id!==session.user.id&&m.email&&!wanted.has(m.email.toLowerCase()))await sb.from('workspace_members').delete().eq('workspace_id',ws).eq('user_id',m.user_id);
  for(const i of invites)if(!wanted.has(i.email.toLowerCase()))await sb.from('workspace_invites').delete().eq('id',i.id);
}

export async function signOut(){await sb?.auth.signOut();localStorage.removeItem('athar-active-workspace');localStorage.removeItem(SNAP);location.reload();}

// ===== تخزين الملفات على السحابة (صور الموقع والمخططات) =====
const BUCKET='athar-files';
const urlCache=new Map();
const safeName=n=>String(n||'file').normalize('NFKD').replace(/[^\w.\-]+/g,'_').slice(-80)||'file';
async function upload(folder,blob,name){
  const path=`${ws}/${folder}/${crypto.randomUUID()}-${safeName(name)}`;
  const {error}=await sb.storage.from(BUCKET).upload(path,blob,{contentType:blob.type||'application/octet-stream',upsert:false});
  if(error)throw Error('تعذّر رفع الملف: '+translateError(error));
  return path;
}
export async function signedUrl(path){
  const hit=urlCache.get(path);if(hit&&hit.until>Date.now())return hit.url;
  const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(path,3600);
  if(error)throw error;urlCache.set(path,{url:data.signedUrl,until:Date.now()+50*60*1000});return data.signedUrl;
}
// صورة موقع مضغوطة: تُرفع وتُخزَّن في البيانات كمرجع "storage:المسار".
export async function uploadPhoto(blob){return 'storage:'+await upload('photos',blob,'photo.jpg');}
// مرفق عام (PDF أو غيره): يُرفع ويُعاد مرجعه "storage:المسار".
export async function uploadFile(file){return {ref:'storage:'+await upload('files',file,file.name)};}
// مخزن المخططات بنفس واجهة drawing-storage.mjs، مع قراءة الملفات القديمة المحفوظة على الجهاز.
export function drawingStore(device){
  return {
    async put(file){const path=await upload('drawings',file,file.name);return {id:crypto.randomUUID(),path,name:file.name,mime:file.type||'application/octet-stream',size:file.size,storage:'cloud'};},
    async get(file){if(file.storage!=='cloud')return device.get(file);const {data,error}=await sb.storage.from(BUCKET).download(file.path);if(error)throw Error('تعذّر تحميل الملف من السحابة.');return data;},
    async remove(file){if(file.storage!=='cloud')return device.remove(file);await sb.storage.from(BUCKET).remove([file.path]);}
  };
}
export async function removeFiles(refs){const paths=refs.filter(r=>typeof r==='string'&&r.startsWith('storage:')).map(r=>r.slice(8));if(paths.length)await sb.storage.from(BUCKET).remove(paths);}
// يحوّل أي <img src="storage:..."> في الصفحة إلى رابط مؤقت آمن.
export function hydrateImages(root=document){
  const fix=img=>{const src=img.getAttribute('src')||'';if(!src.startsWith('storage:')||img.dataset.storage)return;const path=src.slice(8);img.dataset.storage=path;img.removeAttribute('src');signedUrl(path).then(u=>{img.src=u;}).catch(()=>{img.alt='تعذّر تحميل الصورة';});};
  root.querySelectorAll('img[src^="storage:"]').forEach(fix);
  new MutationObserver(list=>{for(const m of list){if(m.type==='attributes'&&m.target.tagName==='IMG')fix(m.target);for(const n of m.addedNodes||[])if(n.nodeType===1){if(n.tagName==='IMG')fix(n);else n.querySelectorAll?.('img[src^="storage:"]').forEach(fix);}}}).observe(root.body||root,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
}
