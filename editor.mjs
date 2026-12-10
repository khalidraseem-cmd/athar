import {prepareRecords,locateRecord,deleteRecord,restoreRecord,updateRecord,recordLabels,noteImages,validateNote} from './records.mjs';
import {uid,today,totalContract,paidContract,remainingContract,collectedClaim,remainingClaim,remainingDue} from './core.mjs';

export function createEditor(api){
  const {esc,userText,btn,field,selectField,textarea,showModal,money,date,toast,imageData}=api;
  const permission={project:'project',building:'project',phase:'execution',note:'execution',design:'design',contract:'finance',claim:'finance',addition:'finance',due:'finance',payment:'finance',receipt:'finance',team:'team'};
  const pendingPhotos=new WeakMap();
  const can=kind=>api.can(permission[kind]);
  const key=(kind,id,parentId='')=>({kind,id,parentId});
  const action=(label,actionName,recordKey,css='small')=>`<button type="button" class="btn ${css}" data-edit="${actionName}" data-record="${esc(JSON.stringify(recordKey))}">${label}</button>`;
  function controls(kind,id,parentId='',edit=false){if(!can(kind))return '';const k=key(kind,id,parentId);return `<span class="record-actions">${edit?action('تعديل','edit',k):''}${action('حذف','delete',k,'small danger')}</span>`;}
  function allowed(k){
    if(!can(k.kind))throw Error('هذا الإجراء غير متاح للدور الحالي.');
    const {record,parent}=locateRecord(api.data(),k);
    const pid=k.kind==='project'?record.id:['phase','building','note'].includes(k.kind)?parent.id:record.projectId||parent?.projectId;
    if(pid&&!api.visibleProjects().some(p=>p.id===pid))throw Error('السجل غير متاح.');
    return {record,parent};
  }
  function projectOptions(value){return selectField('المشروع','projectId',api.visibleProjects().map(p=>[p.id,p.name]),value,true);}
  function phaseOptions(projectId,value=''){const p=api.data().projects.find(p=>p.id===projectId);return selectField('مرحلة التنفيذ','phaseId',[['','تحديث عام للمشروع'],...(p?.phases||[]).map(ph=>[ph.id,ph.name])],value,true).replace(' required','');}
  function photoTiles(p,n){return noteImages(n).map((src,index)=>`<button type="button" class="photo-tile" data-edit="photo" data-record="${esc(JSON.stringify({projectId:p.id,noteId:n.id,index}))}" aria-label="عرض الصورة ${index+1}"><img src="${src}" alt="${esc(n.title)}" loading="lazy"><span>عرض الصورة ${index+1}</span></button>`).join('');}
  function notes(p,list=p.notes){return list.map(n=>`<article class="note-card"><div class="note-heading"><div><h3>${userText(n.title)}</h3><span class="small muted">${userText(p.phases.find(ph=>ph.id===n.phaseId)?.name||'')} ${n.phaseId?'':'تحديث عام للمشروع'}</span></div>${controls('note',n.id,p.id,true)}</div><p>${userText(n.text)}</p>${noteImages(n).length?`<div class="photo-grid">${photoTiles(p,n)}</div>`:''}<small>${esc(n.author)} · ${date(n.date)} · ${esc(n.weather||'تحديث ميداني')}</small></article>`).join('');}
  function phaseImages(p,ph){const count=p.notes.filter(n=>n.phaseId===ph.id).reduce((sum,n)=>sum+noteImages(n).length,0);return action(`صور التنفيذ (${count})`,'gallery',{projectId:p.id,phaseId:ph.id},'small');}
  function showGallery(projectId,phaseId){const p=api.visibleProjects().find(p=>p.id===projectId);if(!p)return;const phase=p.phases.find(ph=>ph.id===phaseId);showModal('صور الموقف التنفيذي',`<p class="muted">${userText(p.name)} · ${userText(phase?.name||'')}</p><div class="form-actions">${can('note')?action('إضافة صور وتحديث','new-note',{projectId,phaseId},'primary'):''}</div><div class="gallery-notes">${notes(p,p.notes.filter(n=>n.phaseId===phaseId))||'<p class="empty">لا توجد تحديثات لهذه المرحلة بعد.</p>'}</div>`);}
  function showNoteForm(input='',editKey=null){
    if(!can('note'))return;
    const [initialPid,initialPhase='']=input.split('|');
    const existing=editKey?allowed(editKey).record:null;
    const pid=editKey?.parentId||initialPid||api.visibleProjects()[0]?.id;
    if(!pid){toast('أضف مشروعًا أولاً.');return;}
    const photos=existing?noteImages(existing):[];
    const retained=photos.map((src,index)=>`<label class="retained-photo"><img src="${src}" alt="صورة محفوظة ${index+1}"><span><input type="checkbox" name="keepPhoto" value="${index}" checked> الاحتفاظ بالصورة ${index+1}</span></label>`).join('');
    showModal(existing?'تعديل تحديث الموقع':'إضافة صور وتحديث',projectOptions(pid)+phaseOptions(pid,existing?.phaseId||initialPhase)+field('عنوان التحديث','title','text',existing?.title||'',true,'',true)+field('تاريخ الزيارة','date','date',existing?.date||today(),true,`max="${today()}"`)+selectField('نوع التحديث','weather',['تقدم أعمال','ملاحظة جودة','عائق بالموقع','استلام أعمال'],existing?.weather||'تقدم أعمال')+textarea('ماذا حدث في الموقع؟','text',existing?.text||'',true)+(retained?`<div class="field full"><p>أزل علامة الاحتفاظ لحذف الصورة عند الحفظ.</p><div class="photo-grid">${retained}</div></div>`:'')+field('صور التنفيذ (اختياري)','photos','file','',false,'accept="image/jpeg,image/png,image/webp" multiple',true)+'<div class="field full"><small>حتى 6 صور لكل تحديث، بحد أقصى 5 ميجابايت للصورة. تُضغط الصور وتُحفظ على هذا الجهاز فقط.</small><div class="photo-grid" id="new-photo-preview"></div><p class="small muted" id="photo-status" role="status"></p></div>','edit-note',JSON.stringify(editKey||key('note','',pid)),'حفظ تحديث الموقع');
    pendingPhotos.set(document.querySelector('#dialog-form'),{photos:[],loading:false,sequence:0});
  }
  function invoiceLocked(k,r){const d=api.data();if(k.kind==='claim'&&r?.invoice)return 'صدرت فاتورة ضريبية لهذا المستخلص، فلا يمكن تعديله أو حذفه. التصحيح يكون بإشعار دائن أو مستخلص جديد.';if(k.kind==='project'&&d.claims.some(c=>c.projectId===r?.id&&c.invoice))return 'هذا المشروع له فواتير ضريبية صادرة، فلا يمكن حذفه.';return '';}
  function showEdit(k){
    const {record:r}=allowed(k);let html='';{const lock=invoiceLocked(k,r);if(lock){toast(lock);return;}}
    if(k.kind==='note'){showNoteForm('',k);return;}
    if(k.kind==='building')html=field('اسم المبنى','name','text',r.name)+field('عدد الأدوار','floors','number',r.floors,true,'step="1" min="1" max="200"');
    if(k.kind==='design')html=projectOptions(r.projectId)+field('عنوان المخطط','title','text',r.title,true,'',true)+selectField('التخصص','discipline',['معماري','إنشائي','كهرباء','ميكانيكا','تصميم داخلي'],r.discipline)+field('المسؤول','assignee','text',r.assignee)+textarea('ملاحظات المراجعة','comment',r.comment);
    if(k.kind==='contract')html=projectOptions(r.projectId)+field('اسم الطرف','party','text',r.party)+selectField('نوع الطرف','kind',['مقاول','مورد'],r.kind)+field('نطاق الأعمال','scope','text',r.scope,true,'',true)+field('قيمة العقد الأصلية','amount','number',r.amount,true,'min="0.01"',true)+'<p class="field full muted small">لا يمكن تخفيض القيمة عن السداد المسجل والدفعات المجدولة.</p>';
    if(k.kind==='claim')html=projectOptions(r.projectId)+field('اسم / رقم المستخلص','title','text',r.title,true,'',true)+field('قيمة المستخلص','amount','number',r.amount,true,'min="0.01"')+field('تاريخ الإصدار','issuedDate','date',r.issuedDate||today())+field('موعد التحصيل المتوقع','date','date',r.date);
    if(k.kind==='addition')html=field('وصف الإضافة','title','text',r.title,true,'',true)+field('قيمة الإضافة','amount','number',r.amount,true,'min="0.01"',true);
    if(k.kind==='due')html=field('عنوان الدفعة','title','text',r.title,true,'',true)+field('مبلغ الدفعة','amount','number',r.amount,true,`min="${Math.max(.01,r.paid||0)}"`)+field('تاريخ الاستحقاق','date','date',r.date);
    if(['payment','receipt'].includes(k.kind))html=field('المرجع / ملاحظة','reference','text',r.reference||'',false,'',true)+field('التاريخ','date','date',r.date,true,`max="${today()}"`,true)+'<p class="field full muted small">لتغيير المبلغ احذف الحركة وأعد تسجيلها بالقيمة الصحيحة.</p>';
    if(html)showModal('تعديل السجل',html,'edit-record',JSON.stringify(k),'حفظ التعديلات');
  }
  function showDelete(k){
    const {record:r}=allowed(k);{const lock=invoiceLocked(k,r);if(lock){toast(lock);return;}}let detail='سيُنقل السجل إلى المحذوفات ويمكن استرجاعه لاحقًا.';
    if(k.kind==='project'){const d=api.data();detail=`سيُنقل المشروع مع مبانيه ومراحله وصوره، والعقود والمستخلصات والمخططات والمهام المرتبطة به. (${d.contracts.filter(c=>c.projectId===r.id).length} عقود، ${d.claims.filter(c=>c.projectId===r.id).length} مستخلصات)`;}
    if(k.kind==='contract')detail='سيُنقل العقد مع إضافاته وجدول دفعاته وسجل سداده. ستتغير المؤشرات المالية المعروضة.';
    if(k.kind==='claim')detail='سيُنقل المستخلص مع سجل تحصيله. ستتغير المؤشرات المالية المعروضة.';
    if(k.kind==='phase')detail='سيُعاد حساب إنجاز المشروع. ستبقى صور وتحديثات المرحلة في يوميات المشروع كتحديثات عامة.';
    showModal('تأكيد الحذف',`<div class="field full"><h3>${userText(r.name||r.title||r.party||r.reference||recordLabels[k.kind])}</h3><p class="delete-explanation">${detail}</p></div>`,'edit-delete',JSON.stringify(k),'نقل إلى المحذوفات');
  }
  function showTrash(){
    const entries=(api.data().trash||[]).filter(e=>can(e.key.kind));
    showModal('المحذوفات',`<p class="notice info">حذف السجلات لا يزيلها نهائيًا حتى تختار الحذف النهائي. استرجع السجل الأب قبل السجلات التابعة له.</p><div class="trash-list">${entries.map(e=>`<article class="trash-record"><div><h3>${userText(e.title)}</h3><p class="small muted">${recordLabels[e.key.kind]} · ${date(e.deletedAt)}</p></div><div class="actions">${action('استرجاع','restore',{id:e.id},'small primary')}${api.can('settings')?action('حذف نهائي','purge',{id:e.id},'small danger'):''}</div></article>`).join('')||'<p class="empty">لا توجد سجلات محذوفة.</p>'}</div>`);
  }
  function contractDetail(id){
    if(!api.canReadFinance())return;const c=api.data().contracts.find(c=>c.id===id);if(!c)return;
    const rows=(type,list)=>list.map(r=>`<div class="editable-record"><div><strong>${userText(r.title||r.reference||'')}</strong><small>${r.date?date(r.date):''} · ${money(r.amount)}${type==='due'?` · المتبقي ${money(remainingDue(r))}`:''}</small></div>${controls(type,r.id,c.id,true)}</div>`).join('')||'<p class="small muted">لا توجد سجلات.</p>';
    showModal('تفاصيل العقد',`<div class="note-heading"><div><h3>${userText(c.party)}</h3><p class="muted small">${userText(api.pname(c.projectId))} · ${userText(c.scope)}</p></div>${controls('contract',id,'',true)}</div><dl class="info-list" style="margin-top:20px"><div><dt>العقد والإضافات</dt><dd>${money(totalContract(c))}</dd></div><div><dt>المسدّد</dt><dd>${money(paidContract(c))}</dd></div><div><dt>المتبقي</dt><dd>${money(remainingContract(c))}</dd></div></dl><div class="actions">${btn('أعمال إضافية','addition-form',id,'','plus')}${remainingContract(c)>0?btn('جدولة دفعة','due-form',id)+btn('تسجيل سداد','payment',id,'primary'):''}</div><section class="edit-section"><h3>الإضافات</h3>${rows('addition',c.additions)}<h3>الدفعات المجدولة</h3>${rows('due',c.dues)}<h3>سجل السداد</h3>${rows('payment',c.payments)}</section>`);
  }
  function claimDetail(id){
    if(!api.canReadFinance())return;const c=api.data().claims.find(c=>c.id===id);if(!c)return;
    showModal('سجل التحصيل',`<div class="note-heading"><div><h3>${userText(c.title)}</h3><p class="muted small">${userText(api.pname(c.projectId))}</p></div>${controls('claim',id,'',true)}</div><dl class="info-list" style="margin-top:20px"><div><dt>القيمة</dt><dd>${money(c.amount)}</dd></div><div><dt>المحصّل</dt><dd>${money(collectedClaim(c))}</dd></div><div><dt>المتبقي</dt><dd>${money(remainingClaim(c))}</dd></div></dl>${remainingClaim(c)>0?btn('تحصيل','receipt',id,'primary'):''}<section class="edit-section">${c.receipts.map(r=>`<div class="editable-record"><div><strong>${userText(r.reference||'')}</strong><small>${date(r.date)} · ${money(r.amount)}</small></div>${controls('receipt',r.id,id,true)}</div>`).join('')||'<p class="muted">لم يُسجل تحصيل.</p>'}</section>`);
  }
  function mount(){
    prepareRecords(api.data());
    if(Object.keys(permission).some(can)){
      const target=document.querySelector('.page-head>.actions,.hero-actions');
      if(target&&!target.querySelector('[data-edit="trash"]'))target.insertAdjacentHTML('beforeend',action(`المحذوفات (${api.data().trash.filter(e=>can(e.key.kind)).length})`,'trash',{}));
    }
  }
  function showPhoto(value){
    const p=api.visibleProjects().find(p=>p.id===value.projectId),n=p?.notes.find(n=>n.id===value.noteId),src=n&&noteImages(n)[value.index];if(!src)return;
    let viewer=document.querySelector('#photo-viewer');if(!viewer){viewer=document.createElement('dialog');viewer.id='photo-viewer';viewer.setAttribute('aria-label','صورة الموقف التنفيذي');document.body.append(viewer);}
    viewer.innerHTML=`<div class="modal-header"><h2>${userText(n.title)}</h2><button class="btn small" type="button" data-edit="close-photo">إغلاق الصورة</button></div><div class="photo-full"><img src="${src}" alt="${esc(n.title)}"></div><p class="photo-caption">${userText(p.name)} · ${date(n.date)}</p>`;
    if(!viewer.open)viewer.showModal();
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-edit]');if(!button)return;
    const actionName=button.dataset.edit,k=JSON.parse(button.dataset.record||'{}');
    try{
      if(actionName==='edit')showEdit(k);
      else if(actionName==='delete')showDelete(k);
      else if(actionName==='trash')showTrash();
      else if(actionName==='restore'){const entry=api.data().trash.find(e=>e.id===k.id);if(!entry||!can(entry.key.kind))throw Error('الإجراء غير متاح.');api.transact('استرجاع سجل',()=>restoreRecord(api.data(),k.id));api.refresh();showTrash();toast('تم استرجاع السجل.');}
      else if(actionName==='purge'&&api.can('settings'))showModal('الحذف النهائي','<p class="field full">سيُحذف هذا السجل وصوره من المحذوفات نهائيًا. لا يمكن التراجع عن هذه الخطوة.</p>','edit-purge',JSON.stringify(k),'حذف نهائي');
      else if(actionName==='gallery')showGallery(k.projectId,k.phaseId);
      else if(actionName==='new-note')showNoteForm(k.projectId+'|'+(k.phaseId||''));
      else if(actionName==='photo')showPhoto(k);
      else if(actionName==='close-photo')document.querySelector('#photo-viewer')?.close();
    }catch(error){toast(error.message);}
  });
  document.addEventListener('change',async event=>{
    const form=event.target.closest('form[data-form="edit-note"]');if(!form)return;
    if(event.target.name==='projectId'){
      const select=form.querySelector('[name="phaseId"]');select.closest('label').outerHTML=phaseOptions(event.target.value);return;
    }
    if(event.target.name!=='photos')return;
    const state=pendingPhotos.get(form);const sequence=++state.sequence;state.loading=true;state.photos=[];
    const error=form.querySelector('.form-error'),preview=form.querySelector('#new-photo-preview'),status=form.querySelector('#photo-status');error.textContent='';preview.innerHTML='';status.textContent='جارٍ تجهيز الصور…';
    try{
      const files=[...event.target.files];if(files.length>6)throw Error('الحد الأقصى 6 صور لكل تحديث.');
      const photos=[];for(const file of files)photos.push(await imageData(file));
      if(state.sequence!==sequence)return;state.photos=photos;preview.innerHTML=photos.map((src,i)=>`<figure class="pending-photo"><img src="${src}" alt="معاينة الصورة ${i+1}"><figcaption>صورة جديدة ${i+1}</figcaption></figure>`).join('');status.textContent='الصور جاهزة للحفظ.';
    }catch(err){if(state.sequence!==sequence)return;error.textContent=err.message;status.textContent='';event.target.value='';}
    finally{if(state.sequence===sequence)state.loading=false;}
  });
  document.addEventListener('submit',async event=>{
    const form=event.target;if(form.id!=='dialog-form'||!form.dataset.form?.startsWith('edit-'))return;event.preventDefault();
    const type=form.dataset.form,k=JSON.parse(form.dataset.id||'{}'),error=form.querySelector('.form-error'),submit=form.querySelector('[type="submit"]');error.textContent='';submit.disabled=true;
    try{
      const fd=new FormData(form),values=Object.fromEntries(fd);for(const name of Object.keys(values))if(typeof values[name]==='string')values[name]=values[name].trim();
      for(const input of form.querySelectorAll('input[required][type="text"],textarea[required]'))if(!String(values[input.name]||'').trim())throw Error('أكمل الحقول المطلوبة.');
      if(type==='edit-record'){
        allowed(k);
        for(const name of ['amount','floors'])if(name in values){values[name]=Number(values[name]);if(!Number.isFinite(values[name])||values[name]<=0||values[name]>999999999)throw Error('أدخل أرقامًا صحيحة ضمن الحدود.');}
        if('floors'in values&&(!Number.isInteger(values.floors)||values.floors>200))throw Error('عدد الأدوار عدد صحيح بين 1 و200.');
        if(values.projectId&&!api.visibleProjects().some(p=>p.id===values.projectId))throw Error('اختر مشروعًا متاحًا.');
        if(['payment','receipt'].includes(k.kind)&&values.date>today())throw Error('لا يمكن تسجيل حركة فعلية بتاريخ مستقبلي.');
        api.transact('تعديل سجل',()=>updateRecord(api.data(),k,values));
      }else if(type==='edit-note'){
        if(!can('note'))throw Error('الإجراء غير متاح.');
        const state=pendingPhotos.get(form);if(state?.loading)throw Error('انتظر حتى يكتمل تجهيز الصور.');
        const old=k.id?allowed(k).record:null,oldImages=old?noteImages(old):[];
        const images=[...fd.getAll('keepPhoto').map(i=>oldImages[Number(i)]).filter(Boolean),...(state?.photos||[])];
        if(!api.visibleProjects().some(p=>p.id===values.projectId))throw Error('اختر مشروعًا متاحًا.');
        if(values.date>today())throw Error('لا يمكن تسجيل حركة فعلية بتاريخ مستقبلي.');
        validateNote(api.data(),values,images);delete values.photos;delete values.keepPhoto;
        api.transact(old?'تعديل تحديث الموقع':'إضافة تحديث للموقع',()=>{
          const note={...old,...values,id:old?.id||uid(),images,author:old?.author||api.role()};delete note.image;
          if(old){const origin=api.data().projects.find(p=>p.id===k.parentId);origin.notes=origin.notes.filter(n=>n.id!==k.id);}
          api.data().projects.find(p=>p.id===values.projectId).notes.unshift(note);
        });
        api.openNotes(values.projectId);
      }else if(type==='edit-delete'){allowed(k);api.transact('نقل سجل إلى المحذوفات',()=>deleteRecord(api.data(),k));api.afterDelete(k);}
      else if(type==='edit-purge'){
        if(!api.can('settings'))throw Error('الإجراء غير متاح.');
        const removedEntry=api.data().trash.find(e=>e.id===k.id);await api.transact('حذف نهائي لسجل',()=>{api.data().trash=api.data().trash.filter(e=>e.id!==k.id);});await api.afterPurge?.(removedEntry);
      }
      document.querySelector('#modal').close();api.refresh();toast(type==='edit-delete'?'نُقل السجل إلى المحذوفات.':'تم الحفظ بنجاح.');
      if(type==='edit-purge')showTrash();
    }catch(err){error.textContent=err.message||'تعذّر الحفظ، حاول مرة أخرى.';}finally{submit.disabled=false;}
  });
  return {controls,notes,phaseImages,showNoteForm,contractDetail,claimDetail,mount};
}

