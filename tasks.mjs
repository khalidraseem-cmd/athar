// أثر: المهام اليومية للفريق وقائمة الملاحظات والعيوب (Punch list).
// كل مهمة مرتبطة بمشروع، ويمكن ربطها بمرحلة وبنقطة على مخطط (للعيوب).
import {uid,today,dateOffset} from './core.mjs';

export const TASK_STATUS=['جديدة','قيد التنفيذ','منجزة'];
export const TASK_KINDS=['مهمة','عيب / ملاحظة'];
const PRIORITY=[['high','عاجلة'],['normal','عادية'],['low','منخفضة']];
// قائمة اختيار اختيارية (selectField العامة تجعل الحقل إلزاميًا).
const optionalSelect=(esc,label,name,options,value)=>`<label class="field">${label}<select name="${name}">${options.map(([v,t])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;

export function createTasks(api){
  const {esc,userText,btn,field,selectField,textarea,showModal,head,empty,toast,transact,date}=api;
  let view='mine',kindFilter='all';
  const list=()=>{const d=api.data();if(!Array.isArray(d.tasks))d.tasks=[];return d.tasks;};
  const visible=()=>{const ids=new Set(api.visibleProjects().map(p=>p.id));return list().filter(t=>ids.has(t.projectId));};
  const me=()=>api.me();
  const mine=t=>Boolean(me())&&(t.assigneeEmail||'').toLowerCase()===me().toLowerCase();
  const canEdit=()=>api.can('execution');
  const open=t=>t.status!=='منجزة';
  const late=t=>open(t)&&t.due&&t.due<today();

  function members(){return (api.data().team||[]).filter(u=>u.role!=='المالك'&&u.email).map(u=>[u.email,`${u.name} · ${u.role}`]);}
  function priorityBadge(p){const [,label]=PRIORITY.find(x=>x[0]===p)||PRIORITY[1];return p==='high'?`<span class="status bad">${label}</span>`:'';}
  function statusBadge(s){return `<span class="status ${s==='منجزة'?'':s==='قيد التنفيذ'?'warn':'blue'}">${esc(s)}</span>`;}

  function card(t){
    const p=api.data().projects.find(p=>p.id===t.projectId),phase=p?.phases.find(ph=>ph.id===t.phaseId);
    const who=(api.data().team||[]).find(u=>(u.email||'').toLowerCase()===(t.assigneeEmail||'').toLowerCase());
    const pin=t.pin?`<div><button class="btn small" data-drawing="open" data-design="${esc(t.pin.designId)}" data-file="${esc(t.pin.fileId)}">📍 عرض على المخطط: ${userText(api.data().designs.find(d=>d.id===t.pin.designId)?.title||'')}</button></div>`:'';
    return `<article class="task-card ${open(t)?'':'done'} ${late(t)?'late':''}">
      <button class="task-check" data-task="toggle" data-id="${esc(t.id)}" aria-label="${open(t)?'تعليم كمنجزة':'إعادة فتح المهمة'}" ${canEdit()||mine(t)?'':'disabled'}>${open(t)?'':'✓'}</button>
      <div class="task-body">
        <div class="task-title"><strong>${userText(t.title)}</strong>${t.kind==='عيب / ملاحظة'?'<span class="status warn">عيب</span>':''}${priorityBadge(t.priority)}${statusBadge(t.status)}</div>
        ${t.note?`<p class="small">${userText(t.note)}</p>`:''}
        <div class="task-meta small muted"><span>${userText(p?.name||'')}${phase?' · '+userText(phase.name):''}</span><span>${who?userText(who.name):'غير مُسند'}</span><span class="${late(t)?'bad-text':''}">${t.due?(late(t)?'متأخرة منذ ':'الموعد ')+date(t.due):'بدون موعد'}</span></div>
        ${pin}
        ${api.whatsapp&&open(t)?`<div>${api.whatsapp.button(api.whatsapp.taskText(t),'إرسال عبر واتساب')}</div>`:''}
      </div>
      ${canEdit()?`<div class="task-actions"><button class="btn small" data-task="edit" data-id="${esc(t.id)}">تعديل</button>${t.status==='جديدة'?`<button class="btn small" data-task="start" data-id="${esc(t.id)}">بدء</button>`:''}</div>`:''}
    </article>`;
  }

  function group(title,items){return items.length?`<section class="task-group"><h2>${title} <span class="muted small">(${items.length})</span></h2>${items.map(card).join('')}</section>`:'';}

  function page(){
    let items=visible();
    if(kindFilter!=='all')items=items.filter(t=>t.kind===kindFilter);
    if(view==='mine')items=items.filter(mine);
    const pid=api.filterProject();if(pid&&pid!=='all')items=items.filter(t=>t.projectId===pid);
    const openItems=items.filter(open).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||(a.priority==='high'?-1:1));
    const t0=today(),week=dateOffset(7);
    const tabs=[['mine','مهامي'],['all','كل المهام'],['done','المنجزة']].map(([k,l])=>`<button class="tab ${view===k?'active':''}" data-task="view" data-id="${k}">${l}</button>`).join('');
    const kinds=[['all','الكل'],...TASK_KINDS.map(k=>[k,k==='مهمة'?'المهام':'العيوب والملاحظات'])].map(([k,l])=>`<option value="${esc(k)}" ${kindFilter===k?'selected':''}>${l}</option>`).join('');
    const body=view==='done'
      ?group('منجزة',items.filter(t=>!open(t)).sort((a,b)=>(b.doneAt||'').localeCompare(a.doneAt||'')).slice(0,100))
      :group('متأخرة',openItems.filter(late))+group('اليوم',openItems.filter(t=>t.due===t0))+group('هذا الأسبوع',openItems.filter(t=>t.due>t0&&t.due<=week))+group('لاحقًا',openItems.filter(t=>t.due>week))+group('بدون موعد',openItems.filter(t=>!t.due));
    return head('المهام والملاحظات','ما يجب إنجازه اليوم، ومن المسؤول عنه.',canEdit()?btn('مهمة جديدة','task-new','','primary','plus'):'')
      +api.filters(`<label>النوع<select data-task-filter="kind">${kinds}</select></label>`)
      +`<div class="tabs">${tabs}</div>`
      +(body||empty(view==='mine'?'لا توجد مهام مسندة إليك':'لا توجد مهام',view==='mine'?'المهام التي يسندها لك فريقك ستظهر هنا.':'أضف أول مهمة أو عيب للمتابعة.'));
  }

  function form(id,preset={}){
    if(!canEdit())return;
    const t=list().find(x=>x.id===id)||{...preset};
    const projects=api.visibleProjects();if(!projects.length){toast('أضف مشروعًا أولًا.');return;}
    const pid=t.projectId||preset.projectId||(api.filterProject()!=='all'?api.filterProject():projects[0].id);
    const phases=projects.find(p=>p.id===pid)?.phases||[];
    showModal(t.id?'تعديل المهمة':'مهمة جديدة',
      field('العنوان','title','text',t.title||'',true,'maxlength="200"',true)
      +selectField('النوع','kind',TASK_KINDS,t.kind||preset.kind||'مهمة')
      +selectField('المشروع','projectId',projects.map(p=>[p.id,p.name]),pid)
      +optionalSelect(esc,'المرحلة','phaseId',[['','بدون مرحلة'],...phases.map(ph=>[ph.id,ph.name])],t.phaseId||'')
      +optionalSelect(esc,'المسؤول','assigneeEmail',[['','غير مُسند'],...members()],t.assigneeEmail||'')
      +field('الموعد','due','date',t.due||'',false)
      +selectField('الأولوية','priority',PRIORITY,t.priority||'normal')
      +(t.id?selectField('الحالة','status',TASK_STATUS,t.status):'')
      +textarea('تفاصيل','note',t.note||'')
      +(t.id?`<div class="field full"><button type="button" class="btn small danger" data-task="delete" data-id="${esc(t.id)}">حذف المهمة</button></div>`:''),
      'task',t.id||(preset.pin?'new:'+encodeURIComponent(JSON.stringify(preset.pin)):''));
  }

  function save(formEl){
    const fd=Object.fromEntries(new FormData(formEl));for(const k of Object.keys(fd))fd[k]=String(fd[k]).trim();
    if(!fd.title)throw Error('اكتب عنوان المهمة.');
    if(!api.visibleProjects().some(p=>p.id===fd.projectId))throw Error('اختر مشروعًا متاحًا.');
    if(fd.due&&!/^\d{4}-\d{2}-\d{2}$/.test(fd.due))throw Error('تاريخ غير صحيح.');
    const key=formEl.dataset.id||'';const existing=list().find(t=>t.id===key);
    const who=(api.data().team||[]).find(u=>u.email===fd.assigneeEmail)?.name;
    transact(existing?`تحديث مهمة: ${fd.title}`:`مهمة جديدة: ${fd.title}${who?' ← '+who:''}`,()=>{
      if(existing){const wasOpen=open(existing);Object.assign(existing,fd,{updatedAt:new Date().toISOString()});if(wasOpen&&!open(existing))existing.doneAt=new Date().toISOString();if(open(existing))delete existing.doneAt;}
      else{const pin=key.startsWith('new:')?JSON.parse(decodeURIComponent(key.slice(4))):null;list().unshift({...fd,id:uid(),status:'جديدة',createdAt:new Date().toISOString(),createdBy:me()||api.role(),...(pin?{pin}:{})});}
    });
  }

  function setStatus(id,status){
    const t=list().find(x=>x.id===id);if(!t)return;
    if(!canEdit()&&!mine(t))return;
    transact(`${status==='منجزة'?'إنجاز':status==='قيد التنفيذ'?'بدء':'إعادة فتح'} مهمة: ${t.title}`,()=>{t.status=status;t.updatedAt=new Date().toISOString();if(status==='منجزة')t.doneAt=t.updatedAt;else delete t.doneAt;});
    api.refresh();
  }

  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-task]');if(!el)return;const a=el.dataset.task,id=el.dataset.id;
    try{
      if(a==='view'){view=id;api.refresh();}
      else if(a==='edit')form(id);
      else if(a==='toggle'){const t=list().find(x=>x.id===id);if(t)setStatus(id,open(t)?'منجزة':'جديدة');}
      else if(a==='start')setStatus(id,'قيد التنفيذ');
      else if(a==='delete'){const t=list().find(x=>x.id===id);if(t&&confirm('حذف هذه المهمة؟')){transact(`حذف مهمة: ${t.title}`,()=>{api.data().tasks=list().filter(x=>x.id!==id);});document.querySelector('#modal')?.close();api.refresh();}}
    }catch(err){toast(err.message);}
  });
  document.addEventListener('change',e=>{
    if(e.target.dataset?.taskFilter==='kind'){kindFilter=e.target.value;api.refresh();}
    const f=e.target.closest('#dialog-form[data-form="task"]');
    if(f&&e.target.name==='projectId'){const phases=api.visibleProjects().find(p=>p.id===e.target.value)?.phases||[];f.elements.phaseId.innerHTML='<option value="">بدون مرحلة</option>'+phases.map(ph=>`<option value="${esc(ph.id)}">${esc(ph.name)}</option>`).join('');}
  });
  document.addEventListener('submit',e=>{
    const f=e.target;if(f.id!=='dialog-form'||f.dataset.form!=='task')return;e.preventDefault();
    const err=f.querySelector('.form-error');if(err)err.textContent='';
    try{save(f);document.querySelector('#modal').close();toast('تم حفظ المهمة.');api.refresh();}catch(x){if(err)err.textContent=x.message;else toast(x.message);}
  });

  function myOpen(){return visible().filter(t=>open(t)&&mine(t));}
  function summary(){const m=myOpen();return {count:m.length,late:m.filter(late).length,today:m.filter(t=>t.due===today()).length};}
  return {page,form,myOpen,summary,setView:v=>{view=v;}};
}
