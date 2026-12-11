// أثر: طلبات الاستفسار الفنية (RFI) واعتماد المواد (Submittals).
// كل طلب يُسجل على المشروع في project.requests.
// الاستفسار: مفتوح → تم الرد → مغلق.  يرد عليه مدير المشروع أو مدير الشركة.
// اعتماد المادة: بانتظار الاعتماد → معتمد / معتمد بملاحظات / مرفوض. المرفوض يُعاد تقديمه بمراجعة جديدة (rev).
// المرفقات: صور أو PDF، مرجعها "storage:المسار" على السحابة (أو data: في النسخة المحلية).
export const KINDS={rfi:{label:'استفسار فني',prefix:'RFI'},mat:{label:'اعتماد مادة',prefix:'MAT'}};
export const DECISIONS=['معتمد','معتمد بملاحظات','مرفوض'];
const OPEN=new Set(['مفتوح','بانتظار الاعتماد']);
const DISCIPLINES=['عام','معماري','إنشائي','كهرباء','ميكانيكا وصحي','تشطيبات'];
const MAX_FILE=10*1024*1024;

export const requests=p=>p?.requests||[];
export const isOpen=r=>OPEN.has(r.status);
export const needsAction=r=>isOpen(r)||r.status==='مرفوض'||r.status==='تم الرد';
export const isLate=(r,t)=>isOpen(r)&&r.due&&r.due<t;

export function createRequests(api){
  const {esc,userText,btn,date,empty,field,textarea,showModal,transact,toast,can}=api;
  let filter='open';
  const find=key=>{const [pid,id]=String(key).split('|');const p=api.data().projects.find(x=>x.id===pid);return {p,r:requests(p).find(x=>x.id===id)};};
  const nextNo=(p,kind)=>KINDS[kind].prefix+'-'+String(requests(p).filter(r=>r.kind===kind).length+1).padStart(3,'0');
  const canRaise=()=>can('execution');
  const canAnswer=()=>can('project');

  function statusBadge(s){const c=s==='مرفوض'?'bad':OPEN.has(s)?'warn':s==='تم الرد'?'blue':'';return `<span class="status ${c}">${esc(s)}</span>`;}

  function files(list){
    if(!list?.length)return '';
    return `<div class="req-files">${list.map((f,i)=>/^image\//.test(f.mime)
      ?`<button type="button" class="req-file img" data-req="file" data-ref="${esc(f.ref)}" title="${esc(f.name)}"><img src="${esc(f.ref)}" alt="${esc(f.name)}" loading="lazy"></button>`
      :`<button type="button" class="req-file" data-req="file" data-ref="${esc(f.ref)}">📄 ${esc(f.name||'مرفق '+(i+1))}</button>`).join('')}</div>`;
  }

  async function openFile(ref){
    if(!ref)return;
    if(!ref.startsWith('storage:')){const w=window.open();if(w)w.document.write(`<iframe src="${ref}" style="border:0;position:fixed;inset:0;width:100%;height:100%"></iframe>`);return;}
    const w=window.open('','_blank');
    try{const url=await api.fileUrl(ref);if(w)w.location.href=url;else location.href=url;}catch(e){w?.close();toast('تعذّر فتح المرفق.');}
  }

  // يرفع الملفات المختارة ويعيد قائمة {ref,name,mime,size}.
  async function uploadAll(input){
    const out=[];
    for(const file of input?.files||[]){
      if(!file.size)continue;
      if(file.size>MAX_FILE)throw Error(`الملف ${file.name} أكبر من 10 ميجابايت.`);
      if(!/^image\/(jpeg|png|webp)$/.test(file.type)&&file.type!=='application/pdf')throw Error('المرفقات: صور (JPG أو PNG أو WebP) أو ملفات PDF فقط.');
      if(/^image\//.test(file.type))out.push({ref:await api.imageData(file),name:file.name,mime:'image/jpeg',size:file.size});
      else out.push({...await api.uploadFile(file),name:file.name,mime:file.type,size:file.size});
    }
    return out;
  }

  function summary(p){
    const t=api.today(),list=requests(p);
    const k=(l,v,s='')=>`<div class="co-kpi"><span>${l}</span><strong>${v}</strong>${s?`<small class="muted">${s}</small>`:''}</div>`;
    const rfi=list.filter(r=>r.kind==='rfi'),mat=list.filter(r=>r.kind==='mat');
    return `<div class="co-kpis">${k('استفسارات مفتوحة',rfi.filter(isOpen).length,`من أصل ${rfi.length}`)}${k('مواد بانتظار الاعتماد',mat.filter(isOpen).length,`من أصل ${mat.length}`)}${k('متأخرة عن الموعد',list.filter(r=>isLate(r,t)).length)}${k('مواد معتمدة',mat.filter(r=>r.status==='معتمد'||r.status==='معتمد بملاحظات').length)}</div>`;
  }

  function card(p,r){
    const key=p.id+'|'+r.id,t=api.today(),phase=p.phases?.find(ph=>ph.id===r.phaseId),design=api.data().designs.find(d=>d.id===r.designId);
    const meta=[KINDS[r.kind]?.label,r.discipline,phase&&userText(phase.name),r.supplier&&('المورد: '+userText(r.supplier)),r.rev?`مراجعة ${r.rev}`:''].filter(Boolean).join(' · ');
    const history=(r.history||[]).map(h=>`<li><strong>${h.rev?'مراجعة '+h.rev:'التقديم الأول'}</strong> · ${statusBadge(h.status)} · ${date(h.at)}${h.by?' · '+userText(h.by):''}${h.response?`<br>${userText(h.response)}`:''}</li>`).join('');
    const actions=[
      canAnswer()&&isOpen(r)?btn(r.kind==='rfi'?'الرد':'البت في الاعتماد','req-answer',key,'small primary'):'',
      r.kind==='rfi'&&r.status==='تم الرد'&&canRaise()?btn('إغلاق','req-close',key,'small'):'',
      r.kind==='mat'&&r.status==='مرفوض'&&canRaise()?btn('إعادة تقديم','req-resubmit',key,'small primary'):'',
      isOpen(r)&&canRaise()?btn('تعديل','req-form',key,'small quiet'):'',
      canAnswer()&&isOpen(r)&&!(r.history||[]).length?btn('حذف','req-delete',key,'small quiet'):'',
      api.whatsapp?api.whatsapp.button(shareText(p,r)):''
    ].join('');
    return `<article class="req-card ${isLate(r,t)?'late':''} ${isOpen(r)?'':'closed'}">
      <div class="req-head"><div><strong translate="no">${esc(r.no)}</strong> ${userText(r.title)}</div>${statusBadge(r.status)}</div>
      <div class="small muted">${meta}</div>
      ${r.question?`<p>${userText(r.question)}</p>`:''}
      ${design?`<div><button class="btn small" data-action="design-detail" data-id="${esc(design.id)}">📐 المخطط: ${userText(design.title)}</button></div>`:''}
      ${files(r.files)}
      <div class="small muted">قدّمه ${userText(r.raisedBy||'')} · ${date(r.raisedAt)}${r.due?` · <span class="${isLate(r,t)?'bad-text':''}">${isLate(r,t)?'متأخر، كان مطلوبًا ':'مطلوب الرد '}${date(r.due)}</span>`:''}</div>
      ${r.response||r.answeredAt?`<div class="req-answer"><strong>${r.kind==='rfi'?'الرد':'قرار الاعتماد'}</strong> <span class="small muted">${userText(r.answeredBy||'')} · ${date(r.answeredAt)}</span>${r.response?`<p>${userText(r.response)}</p>`:''}${files(r.answerFiles)}</div>`:''}
      ${history?`<details class="small"><summary>المراجعات السابقة (${r.history.length})</summary><ul class="req-history">${history}</ul></details>`:''}
      ${actions?`<div class="actions">${actions}</div>`:''}
    </article>`;
  }

  function tab(p){
    const all=requests(p).slice().sort((a,b)=>(needsAction(b)-needsAction(a))||String(b.raisedAt).localeCompare(String(a.raisedAt)));
    const list=all.filter(r=>filter==='all'||filter==='open'&&needsAction(r)||r.kind===filter);
    const opts=[['open','تحتاج إجراء'],['rfi','الاستفسارات'],['mat','اعتماد المواد'],['all','الكل']].map(([k,l])=>`<button class="tab ${filter===k?'active':''}" data-req="filter" data-id="${k}">${l}</button>`).join('');
    const add=canRaise()?btn('استفسار فني جديد','req-form',p.id+'||rfi','primary','plus')+btn('طلب اعتماد مادة','req-form',p.id+'||mat','','plus'):'';
    return `<div class="section-title"><h2>الاستفسارات واعتماد المواد</h2><div class="actions">${add}</div></div>${summary(p)}<div class="tabs">${opts}</div>${list.length?`<div class="req-list">${list.map(r=>card(p,r)).join('')}</div>`:empty(all.length?'لا توجد طلبات في هذا التصنيف':'لا توجد استفسارات أو طلبات اعتماد','سجّل أي سؤال فني على المخططات أو أي مادة تحتاج اعتماد قبل التوريد، وتابع الرد عليها هنا.')}`;
  }

  function shareText(p,r){return `${KINDS[r.kind].label} ${r.no} · ${p.name}\n${r.title}${r.due?`\nمطلوب الرد: ${r.due}`:''}\nالحالة: ${r.status}${r.response?`\n${r.kind==='rfi'?'الرد':'القرار'}: ${r.response}`:''}`;}

  const opt=(label,name,options,value)=>`<label class="field">${label}<select name="${name}">${options.map(([v,t])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const fileInput=(label,name='files')=>`<label class="field full">${label}<input type="file" name="${name}" multiple accept="image/jpeg,image/png,image/webp,application/pdf"><small class="muted">صور أو PDF، حتى 10 ميجابايت للملف.</small></label>`;

  // key = "pid|id|kind" أو "pid|id" للتعديل
  function form(key,mode){
    if(!canRaise())return;
    const [pid,id,k]=String(key).split('|');const p=api.data().projects.find(x=>x.id===pid);if(!p)return;
    const r=requests(p).find(x=>x.id===id),kind=r?.kind||k||'rfi',v=r||{no:nextNo(p,kind),due:api.dateOffset(kind==='rfi'?3:7),discipline:'عام'};
    const resubmit=mode==='resubmit';
    const designs=api.data().designs.filter(d=>d.projectId===p.id).map(d=>[d.id,d.title]);
    const title=resubmit?`إعادة تقديم ${r.no} (مراجعة ${(r.rev||0)+1})`:r?`تعديل ${r.no}`:kind==='rfi'?'استفسار فني جديد':'طلب اعتماد مادة';
    showModal(title,
      field('الرقم','no','text',v.no,true,resubmit?'readonly':'')+field('مطلوب الرد قبل','due','date',v.due||'',false)+
      field(kind==='rfi'?'موضوع الاستفسار':'المادة أو البند','title','text',v.title||'',true,'',true)+
      opt('التخصص','discipline',DISCIPLINES.map(d=>[d,d]),v.discipline)+
      opt('المرحلة','phaseId',[['','—'],...(p.phases||[]).map(ph=>[ph.id,ph.name])],v.phaseId||'')+
      (designs.length?opt('المخطط المرتبط','designId',[['','—'],...designs],v.designId||''):'')+
      (kind==='mat'?field('المورد / المصنّع','supplier','text',v.supplier||'',false):'')+
      textarea(kind==='rfi'?'السؤال بالتفصيل':'المواصفات والملاحظات','question',v.question||'',true)+
      (r?.files?.length&&!resubmit?`<div class="field full small muted">المرفقات الحالية (${r.files.length}) تبقى كما هي، ويمكنك إضافة غيرها.</div>`:'')+
      fileInput(kind==='rfi'?'مرفقات (صورة من الموقع، جزء من مخطط…)':'مرفقات (كتالوج، شهادة مطابقة، صورة عينة…)'),
      'req',`${pid}|${id||''}|${kind}|${resubmit?'resubmit':''}`,resubmit?'إعادة التقديم':'حفظ');
  }

  function answerForm(key){
    if(!canAnswer())return;const {p,r}=find(key);if(!r||!isOpen(r))return;
    showModal(r.kind==='rfi'?`الرد على ${r.no}`:`البت في ${r.no}`,
      `<div class="field full"><strong>${userText(r.title)}</strong><p class="small">${userText(r.question||'')}</p></div>`+
      (r.kind==='mat'?opt('القرار','decision',DECISIONS.map(d=>[d,d]),'معتمد'):'')+
      textarea(r.kind==='rfi'?'الرد':'الملاحظات','response','',r.kind==='rfi')+
      fileInput('مرفقات الرد (اختياري)'),
      'req-answer',p.id+'|'+r.id,r.kind==='rfi'?'إرسال الرد':'حفظ القرار');
  }

  async function save(f){
    const [pid,id,kind,mode]=f.dataset.id.split('|');const p=api.data().projects.find(x=>x.id===pid);if(!p)throw Error('المشروع غير موجود.');
    const v=Object.fromEntries([...new FormData(f).entries()].filter(([k])=>k!=='files'));
    if(!String(v.title||'').trim())throw Error('اكتب الموضوع.');
    if(!String(v.question||'').trim())throw Error('اكتب التفاصيل.');
    if(!id&&requests(p).some(r=>r.no===v.no))throw Error('هذا الرقم مستخدم في المشروع.');
    const added=await uploadAll(f.querySelector('input[name=files]'));
    const fields={title:v.title.trim(),question:v.question,due:v.due||'',discipline:v.discipline||'عام',phaseId:v.phaseId||'',designId:v.designId||'',...(kind==='mat'?{supplier:v.supplier||''}:{})};
    transact(`${mode?'إعادة تقديم':id?'تعديل':'تسجيل'} ${KINDS[kind].label} ${v.no}: ${fields.title}`,()=>{
      p.requests=requests(p);
      if(mode==='resubmit'){
        const r=p.requests.find(x=>x.id===id);if(!r||r.status!=='مرفوض')throw Error('لا يُعاد تقديم إلا طلب مرفوض.');
        (r.history||=[]).push({rev:r.rev||0,status:r.status,response:r.response||'',by:r.answeredBy||'',at:r.answeredAt||'',files:r.files||[],answerFiles:r.answerFiles||[]});
        Object.assign(r,fields,{rev:(r.rev||0)+1,status:'بانتظار الاعتماد',files:added,answerFiles:[],response:'',answeredBy:'',answeredAt:'',raisedAt:api.today(),raisedBy:api.userName()});
      }else if(id){
        const r=p.requests.find(x=>x.id===id);if(!r||!isOpen(r))throw Error('لا يمكن تعديل طلب بعد الرد عليه.');
        Object.assign(r,fields,{no:v.no,files:[...(r.files||[]),...added]});
      }else p.requests.push({id:api.uid(),kind,no:v.no,...fields,rev:kind==='mat'?0:undefined,status:kind==='rfi'?'مفتوح':'بانتظار الاعتماد',files:added,raisedAt:api.today(),raisedBy:api.userName()});
    });
  }

  async function saveAnswer(f){
    const {p,r}=find(f.dataset.id);if(!r||!isOpen(r))throw Error('تم الرد على هذا الطلب بالفعل.');
    const fd=new FormData(f),response=String(fd.get('response')||'').trim(),decision=fd.get('decision');
    if(r.kind==='rfi'&&!response)throw Error('اكتب الرد.');
    if(r.kind==='mat'&&!DECISIONS.includes(decision))throw Error('اختر القرار.');
    if(decision==='مرفوض'&&!response)throw Error('اكتب سبب الرفض ليعرف الفريق ما المطلوب.');
    const added=await uploadAll(f.querySelector('input[name=files]'));
    const status=r.kind==='rfi'?'تم الرد':decision;
    transact(`${r.kind==='rfi'?'الرد على':status+':'} ${KINDS[r.kind].label} ${r.no}: ${r.title}`,()=>{
      Object.assign(r,{status,response,answerFiles:added,answeredAt:api.today(),answeredBy:api.userName()});
    });
  }

  function close(key){
    const {r}=find(key);if(!r||r.status!=='تم الرد')return;
    transact(`إغلاق استفسار ${r.no}: ${r.title}`,()=>{r.status='مغلق';r.closedAt=api.today();});
    toast('تم إغلاق الاستفسار.');api.refresh();
  }

  function remove(key){
    const {p,r}=find(key);if(!r||!canAnswer())return;
    if(!confirm(`حذف ${r.no} ومرفقاته نهائيًا؟`))return;
    transact(`حذف ${KINDS[r.kind].label} ${r.no}: ${r.title}`,()=>{p.requests=requests(p).filter(x=>x.id!==r.id);});
    api.removeFiles?.([...(r.files||[]),...(r.answerFiles||[])].map(f=>f.ref)).catch(()=>{});
    toast('تم الحذف.');api.refresh();
  }

  // تنبيهات لوحة الشركة: المتأخر من الطلبات المفتوحة.
  function alerts(projects){
    const t=api.today(),out=[];
    for(const p of projects)for(const r of requests(p))if(isLate(r,t))out.push({title:`${r.no} · ${r.title}`,sub:`${p.name} · ${r.status} · كان مطلوبًا ${r.due}`,action:'req-open',id:p.id,icon:'file'});
    return out;
  }

  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-req]');if(!b)return;
    const a=b.dataset.req;
    if(a==='filter'){filter=b.dataset.id;api.refresh();}
    else if(a==='file'){e.preventDefault();openFile(b.dataset.ref);}
  });
  document.addEventListener('submit',async e=>{
    const f=e.target;if(f.id!=='dialog-form'||!['req','req-answer'].includes(f.dataset.form))return;e.preventDefault();
    const err=f.querySelector('.form-error'),submit=f.querySelector('[type=submit]');err.textContent='';
    if(submit.disabled)return;submit.disabled=true;const label=submit.textContent;
    if(f.querySelector('input[type=file]')?.files?.length)submit.textContent='جارٍ رفع المرفقات…';
    try{await (f.dataset.form==='req'?save(f):saveAnswer(f));document.querySelector('#modal').close();toast('تم الحفظ.');api.refresh();}
    catch(x){err.textContent=x.message;submit.disabled=false;submit.textContent=label;}
  });
  return {tab,form,answerForm,close,remove,alerts,summary};
}
