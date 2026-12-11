// أثر: نماذج فحص الجودة والسلامة (Checklists).
// النماذج: نماذج جاهزة + نماذج الشركة في data.inspectionTemplates.
// كل فحص يُسجل على المشروع في project.inspections، وكل بند "غير مطابق" يمكن أن يتحول لعيب في قائمة المهام.
export const RESULTS=[['ok','مطابق'],['fail','غير مطابق'],['na','لا ينطبق']];
const lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
export const BUILT_IN=[
  {id:'q-rebar',type:'جودة',title:'استلام حديد التسليح قبل الصب',items:lines(`أقطار وأعداد الأسياخ مطابقة للمخطط
المسافات بين الأسياخ مطابقة
أطوال الوصلات (التراكب) كافية
الكانات وأماكنها مطابقة
الغطاء الخرساني (البسكوت) مركّب ومنتظم
الحديد نظيف وخالٍ من الصدأ والزيوت
أشاير الأعمدة والحوائط في أماكنها
التمديدات (كهرباء/صحي) مثبتة قبل الصب`)},
  {id:'q-formwork',type:'جودة',title:'استلام الشدات (الطوبار)',items:lines(`الأبعاد والمناسيب مطابقة للمخطط
الشدة رأسية ومستوية
الدعامات كافية ومثبتة
الفواصل محكمة لمنع تسرب الخرسانة
الأسطح نظيفة ومدهونة بالزيت
فتحات التنظيف مغلقة قبل الصب`)},
  {id:'q-concrete',type:'جودة',title:'صب الخرسانة',items:lines(`إذن الصب معتمد
رتبة الخرسانة في التذكرة مطابقة
اختبار الهبوط مطابق
أُخذت مكعبات الاختبار
الهزاز مستخدم أثناء الصب
بدء المعالجة بالماء في موعدها`)},
  {id:'q-block',type:'جودة',title:'أعمال المباني (البلوك)',items:lines(`نوع البلوك معتمد
استقامة ورأسية الحوائط
سماكة المونة منتظمة
الأعتاب فوق الفتحات
الربط مع الأعمدة (الشبك)`)},
  {id:'q-plaster',type:'جودة',title:'أعمال اللياسة',items:lines(`تركيب الزوايا والبؤج قبل البدء
رش الحوائط بالماء قبل اللياسة
استواء السطح (القدة 2 متر)
الزوايا قائمة ومستقيمة
المعالجة بالماء بعد التنفيذ`)},
  {id:'q-mep',type:'جودة',title:'تمديدات كهرباء وصحي قبل الإغلاق',items:lines(`المسارات مطابقة للمخطط
أقطار المواسير والأسلاك صحيحة
اختبار الضغط لمواسير المياه
اختبار ميول الصرف
العلب والمخارج في المناسيب الصحيحة`)},
  {id:'s-weekly',type:'سلامة',title:'جولة السلامة الأسبوعية',items:lines(`جميع العمال يرتدون الخوذة والحذاء والسترة العاكسة
أحزمة الأمان للعمل على ارتفاع
السقالات مثبتة وعليها بطاقة فحص
فتحات الأسقف والأدوار مغطاة أو محاطة
طفايات الحريق متوفرة وصالحة
الكهرباء المؤقتة معزولة ولوحاتها مغلقة
حقيبة الإسعافات الأولية مكتملة
الموقع نظيف والممرات خالية
لوحات التحذير والسلامة معلقة`)},
  {id:'s-lifting',type:'سلامة',title:'فحص معدات الرفع قبل التشغيل',items:lines(`شهادة فحص المعدة سارية
المشغّل مرخّص
الحبال والخطافات سليمة
منطقة الرفع محاطة ومحددة
إشارات المرشد واضحة`)}
];

export function createInspections(api){
  const {esc,userText,btn,date,empty,field,textarea,showModal,transact,toast,can}=api;
  let typeFilter='all';
  const list=p=>p?.inspections||[];
  const custom=()=>{const d=api.data();if(!Array.isArray(d.inspectionTemplates))d.inspectionTemplates=[];return d.inspectionTemplates;};
  const templates=()=>[...custom(),...BUILT_IN.filter(b=>!custom().some(c=>c.id===b.id))];
  const find=key=>{const [pid,id]=String(key).split('|');const p=api.data().projects.find(x=>x.id===pid);return {p,i:list(p).find(x=>x.id===id)};};
  const fails=i=>(i.items||[]).filter(x=>x.result==='fail');
  const result=i=>fails(i).length?'به ملاحظات':'مطابق';
  const nextNo=p=>'INS-'+String(list(p).length+1).padStart(3,'0');
  const canDo=()=>can('execution');

  function summary(p){
    const all=list(p),passed=all.filter(i=>!fails(i).length).length,openDefects=(api.data().tasks||[]).filter(t=>t.inspectionId&&t.projectId===p.id&&t.status!=='منجزة').length;
    const k=(l,v,s='')=>`<div class="co-kpi"><span>${l}</span><strong>${v}</strong>${s?`<small class="muted">${s}</small>`:''}</div>`;
    return `<div class="co-kpis">${k('فحوص الجودة',all.filter(i=>i.type==='جودة').length)}${k('جولات السلامة',all.filter(i=>i.type==='سلامة').length,all.filter(i=>i.type==='سلامة').length?'آخرها '+date(all.filter(i=>i.type==='سلامة').map(i=>i.date).sort().at(-1)):'')}${k('نسبة المطابقة',all.length?Math.round(passed/all.length*100)+'%':'—',`${passed} من أصل ${all.length}`)}${k('ملاحظات مفتوحة من الفحوص',openDefects)}</div>`;
  }

  function card(p,i){
    const key=p.id+'|'+i.id,f=fails(i),phase=p.phases?.find(ph=>ph.id===i.phaseId);
    return `<article class="req-card">
      <div class="req-head"><div><strong translate="no">${esc(i.no)}</strong> ${userText(i.title)}</div><span class="status ${f.length?'bad':''}">${esc(result(i))}</span></div>
      <div class="small muted">${esc(i.type)} · ${date(i.date)}${phase?' · '+userText(phase.name):''}${i.location?' · '+userText(i.location):''} · ${userText(i.by||'')}</div>
      <div class="small">${(i.items||[]).filter(x=>x.result==='ok').length} مطابق · <span class="${f.length?'bad-text':''}">${f.length} غير مطابق</span> · ${(i.items||[]).filter(x=>x.result==='na').length} لا ينطبق</div>
      ${f.length?`<ul class="req-history small">${f.map(x=>`<li>${userText(x.text)}${x.note?` · <span class="muted">${userText(x.note)}</span>`:''}</li>`).join('')}</ul>`:''}
      ${i.photos?.length?`<div class="req-files">${i.photos.map(src=>`<span class="req-file img"><img src="${esc(src)}" alt="" loading="lazy"></span>`).join('')}</div>`:''}
      <div class="actions">${btn('عرض التقرير','ins-view',key,'small')}${api.whatsapp?api.whatsapp.button(shareText(p,i)):''}${can('project')?btn('حذف','ins-delete',key,'small quiet'):''}</div>
    </article>`;
  }

  function tab(p){
    const all=list(p).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))),shown=all.filter(i=>typeFilter==='all'||i.type===typeFilter);
    const tabs=[['all','الكل'],['جودة','الجودة'],['سلامة','السلامة']].map(([k,l])=>`<button class="tab ${typeFilter===k?'active':''}" data-ins="filter" data-id="${esc(k)}">${l}</button>`).join('');
    const add=(canDo()?btn('فحص جديد','ins-form',p.id,'primary','plus'):'')+(can('project')?btn('نماذج الفحص','ins-templates','',''):'');
    return `<div class="section-title"><h2>فحص الجودة والسلامة</h2><div class="actions">${add}</div></div>${summary(p)}<div class="tabs">${tabs}</div>${shown.length?`<div class="req-list">${shown.map(i=>card(p,i)).join('')}</div>`:empty('لا توجد فحوص بعد','اختر نموذجًا جاهزًا (استلام حديد، شدات، صب، جولة سلامة…) وسجّل نتيجة كل بند. البنود غير المطابقة تتحول لملاحظات في قائمة المهام.')}`;
  }

  function shareText(p,i){const f=fails(i);return `${i.type==='سلامة'?'جولة سلامة':'فحص جودة'} ${i.no} · ${p.name}\n${i.title} · ${i.date}\nالنتيجة: ${result(i)}${f.length?'\nغير مطابق:\n'+f.map(x=>'- '+x.text+(x.note?' ('+x.note+')':'')).join('\n'):''}`;}

  function itemsHtml(tpl){
    return `<div class="ins-items" id="ins-items">${(tpl?.items||[]).map((t,n)=>`<div class="ins-item"><div class="ins-text">${n+1}. ${userText(t)}</div><div class="ins-choices" role="radiogroup">${RESULTS.map(([v,l])=>`<label class="ins-choice ${v}"><input type="radio" name="r${n}" value="${v}" ${v==='ok'?'checked':''}> ${l}</label>`).join('')}</div><input class="ins-note" name="n${n}" maxlength="300" placeholder="ملاحظة (اختياري)"></div>`).join('')}</div>`;
  }

  function form(pid){
    if(!canDo())return;const p=api.data().projects.find(x=>x.id===pid);if(!p)return;
    const tpls=templates(),first=tpls.find(t=>t.type==='جودة')||tpls[0];
    const opts=['جودة','سلامة'].map(type=>`<optgroup label="${type}">${tpls.filter(t=>t.type===type).map(t=>`<option value="${esc(t.id)}">${esc(t.title)}</option>`).join('')}</optgroup>`).join('');
    showModal('فحص جديد',
      `<label class="field full">النموذج<select name="templateId" data-ins-template="${esc(pid)}">${opts}</select></label>`+
      field('الرقم','no','text',nextNo(p))+field('التاريخ','date','date',api.today())+
      `<label class="field">المرحلة<select name="phaseId"><option value="">—</option>${(p.phases||[]).map(ph=>`<option value="${esc(ph.id)}">${esc(ph.name)}</option>`).join('')}</select></label>`+
      field('الموقع (مبنى / دور / محور)','location','text','',false)+
      `<div class="field full"><strong>البنود</strong><small class="muted">اختر نتيجة كل بند. «غير مطابق» يحتاج ملاحظة.</small>${itemsHtml(first)}</div>`+
      `<label class="field full">صور (اختياري)<input type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp"></label>`+
      `<label class="field full ins-check"><input type="checkbox" name="makeTasks" checked> إنشاء ملاحظة في قائمة المهام لكل بند غير مطابق</label>`+
      textarea('ملاحظات عامة','note','',false),'ins',pid,'حفظ الفحص');
  }

  async function save(f){
    const p=api.data().projects.find(x=>x.id===f.dataset.id);if(!p)throw Error('المشروع غير موجود.');
    const fd=new FormData(f),tpl=templates().find(t=>t.id===fd.get('templateId'));if(!tpl)throw Error('اختر نموذج الفحص.');
    const items=tpl.items.map((text,n)=>({text,result:String(fd.get('r'+n)||'ok'),note:String(fd.get('n'+n)||'').trim()}));
    const missing=items.findIndex(x=>x.result==='fail'&&!x.note);if(missing>=0)throw Error(`اكتب ملاحظة للبند غير المطابق رقم ${missing+1}.`);
    const photos=[];for(const file of f.querySelector('input[name=photos]')?.files||[])photos.push(await api.imageData(file));
    const i={id:api.uid(),no:String(fd.get('no')||nextNo(p)),templateId:tpl.id,title:tpl.title,type:tpl.type,date:String(fd.get('date')||api.today()),phaseId:String(fd.get('phaseId')||''),location:String(fd.get('location')||'').trim(),note:String(fd.get('note')||''),items,photos,by:api.userName()};
    const makeTasks=fd.get('makeTasks')&&fails(i).length;
    transact(`${i.type==='سلامة'?'جولة سلامة':'فحص جودة'} ${i.no}: ${i.title} · ${result(i)}`,()=>{
      (p.inspections||=[]).push(i);
      if(makeTasks){const d=api.data();if(!Array.isArray(d.tasks))d.tasks=[];
        for(const x of fails(i))d.tasks.unshift({id:api.uid(),projectId:p.id,phaseId:i.phaseId,title:`${x.text}${i.location?' · '+i.location:''}`,kind:'عيب / ملاحظة',priority:i.type==='سلامة'?'high':'normal',due:api.dateOffset(i.type==='سلامة'?1:3),assigneeEmail:'',note:`من ${i.no} (${i.title}): ${x.note}`,status:'جديدة',inspectionId:i.id,createdAt:new Date().toISOString(),createdBy:api.me()||api.role()});}
    });
    return makeTasks?fails(i).length:0;
  }

  function view(key){
    const {p,i}=find(key);if(!i)return;const label=Object.fromEntries(RESULTS);
    showModal(`${esc(i.no)} · ${esc(i.title)}`,`<div class="ins-report" id="ins-report">
      <p><strong>${userText(p.name)}</strong><br><span class="small muted">${esc(i.type)} · ${date(i.date)}${i.location?' · '+userText(i.location):''} · الفاحص: ${userText(i.by||'')}</span></p>
      <table><thead><tr><th>#</th><th>البند</th><th>النتيجة</th><th>ملاحظة</th></tr></thead><tbody>${i.items.map((x,n)=>`<tr><td>${n+1}</td><td>${userText(x.text)}</td><td><span class="status ${x.result==='fail'?'bad':x.result==='na'?'blue':''}">${label[x.result]}</span></td><td>${userText(x.note||'')}</td></tr>`).join('')}</tbody></table>
      ${i.note?`<p>${userText(i.note)}</p>`:''}
      ${i.photos?.length?`<div class="req-files">${i.photos.map(src=>`<span class="req-file img"><img src="${esc(src)}" alt=""></span>`).join('')}</div>`:''}
      <p class="small">النتيجة: <strong>${esc(result(i))}</strong></p>
      <div class="ins-sign small"><span>توقيع المقاول: ............</span><span>توقيع الاستشاري: ............</span></div>
    </div><div class="form-actions">${btn('طباعة','ins-print','','primary')}</div>`);
  }

  function print(){
    const el=document.querySelector('#ins-report');if(!el)return;
    const w=window.open('','_blank');if(!w)return toast('اسمح بالنوافذ المنبثقة للطباعة.');
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${document.querySelector('#modal-title')?.textContent||''}</title><style>body{font:14px/1.7 system-ui,Tahoma,sans-serif;padding:24px;color:#142d35}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #ccd;padding:6px 8px;text-align:start}.status.bad{color:#b3261e;font-weight:700}.req-files{display:flex;gap:8px;flex-wrap:wrap}.req-files img{width:140px;height:105px;object-fit:cover}.ins-sign{display:flex;justify-content:space-between;margin-top:40px}</style></head><body><h2>${document.querySelector('#modal-title')?.textContent||''}</h2>${el.innerHTML}</body></html>`);
    w.document.close();setTimeout(()=>w.print(),400);
  }

  function remove(key){
    const {p,i}=find(key);if(!i||!can('project')||!confirm(`حذف الفحص ${i.no}؟`))return;
    transact(`حذف فحص ${i.no}: ${i.title}`,()=>{p.inspections=list(p).filter(x=>x.id!==i.id);});
    api.removeFiles?.(i.photos||[]).catch(()=>{});toast('تم حذف الفحص.');api.refresh();
  }

  function templatesForm(){
    if(!can('project'))return;
    const rows=templates().map(t=>`<div class="info-list"><div><span>${esc(t.title)} <small class="muted">· ${esc(t.type)} · ${t.items.length} بند${custom().some(c=>c.id===t.id)?' · معدّل':''}</small></span>${btn('تعديل','ins-template',t.id,'small quiet')}</div></div>`).join('');
    showModal('نماذج الفحص',`<p class="small muted">النماذج الجاهزة يمكن تعديلها لتناسب شركتك، أو أضف نموذجًا جديدًا.</p>${rows}<div class="form-actions">${btn('نموذج جديد','ins-template','','primary','plus')}</div>`);
  }

  function templateForm(id){
    if(!can('project'))return;const t=templates().find(x=>x.id===id)||{type:'جودة',items:[]};
    showModal(id?'تعديل نموذج الفحص':'نموذج فحص جديد',
      field('اسم النموذج','title','text',t.title||'',true,'',true)+
      `<label class="field">النوع<select name="type">${['جودة','سلامة'].map(x=>`<option ${x===t.type?'selected':''}>${x}</option>`).join('')}</select></label>`+
      textarea('البنود (بند في كل سطر)','items',t.items.join('\n'),true),'ins-tpl',id||'');
  }

  function saveTemplate(f){
    const fd=new FormData(f),items=lines(fd.get('items')),title=String(fd.get('title')||'').trim();
    if(!title)throw Error('اكتب اسم النموذج.');if(!items.length)throw Error('أضف بندًا واحدًا على الأقل.');if(items.length>60)throw Error('الحد الأقصى 60 بندًا.');
    const id=f.dataset.id||'tpl-'+api.uid();
    transact(`${f.dataset.id?'تعديل':'إضافة'} نموذج فحص: ${title}`,()=>{const list=custom(),old=list.find(x=>x.id===id);const v={id,title,type:fd.get('type')==='سلامة'?'سلامة':'جودة',items};if(old)Object.assign(old,v);else list.push(v);});
  }

  document.addEventListener('change',e=>{
    const s=e.target.closest('[data-ins-template]');if(!s)return;
    document.querySelector('#ins-items').outerHTML=itemsHtml(templates().find(t=>t.id===s.value));
  });
  document.addEventListener('click',e=>{const b=e.target.closest('[data-ins]');if(b?.dataset.ins==='filter'){typeFilter=b.dataset.id;api.refresh();}});
  document.addEventListener('submit',async e=>{
    const f=e.target;if(f.id!=='dialog-form'||!['ins','ins-tpl'].includes(f.dataset.form))return;e.preventDefault();
    const err=f.querySelector('.form-error'),submit=f.querySelector('[type=submit]');err.textContent='';if(submit.disabled)return;submit.disabled=true;
    try{
      if(f.dataset.form==='ins'){const n=await save(f);document.querySelector('#modal').close();toast(n?`تم حفظ الفحص، وأُضيفت ${n} ملاحظة لقائمة المهام.`:'تم حفظ الفحص.');}
      else{saveTemplate(f);templatesForm();toast('تم حفظ النموذج.');}
      api.refresh();
    }catch(x){err.textContent=x.message;submit.disabled=false;}
  });
  return {tab,form,view,print,remove,templatesForm,templateForm};
}
