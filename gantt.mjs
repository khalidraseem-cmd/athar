// أثر: البرنامج الزمني (مخطط جانت).
// - شريط لكل بند: المخطط الحالي، مع تعبئة بنسبة الإنجاز الفعلي.
// - خط الأساس المعتمد يظهر كشريط رفيع تحت كل بند لمقارنة الانحراف.
// - الاعتماديات (إنهاء ← بدء) تظهر كأسهم، مع تنبيه عند تعارض التواريخ.
import {actualPercent} from './performance.mjs';
import {today} from './core.mjs';

const DAY=86400000;
const ms=d=>Date.parse(d+'T00:00:00Z');
const days=(a,b)=>Math.round((ms(b)-ms(a))/DAY);
const addDays=(d,n)=>new Date(ms(d)+n*DAY).toISOString().slice(0,10);

export function dependencyIssues(project){
  const byId=new Map(project.phases.map(p=>[p.id,p]));const issues=[];
  for(const p of project.phases)for(const id of p.dependsOn||[]){const pre=byId.get(id);if(pre&&pre.end&&p.start&&p.start<=pre.end&&!(p.allowOverlap))issues.push({phase:p,pre,gap:days(p.start,pre.end)+1});}
  return issues;
}
function wouldCycle(project,phaseId,deps){
  const map=new Map(project.phases.map(p=>[p.id,p.id===phaseId?deps:(p.dependsOn||[])]));
  const seen=new Set(),stack=new Set();
  const visit=id=>{if(stack.has(id))return true;if(seen.has(id))return false;seen.add(id);stack.add(id);for(const d of map.get(id)||[])if(visit(d))return true;stack.delete(id);return false;};
  return [...map.keys()].some(visit);
}

export function createGantt(api){
  const {esc,userText,btn,head,empty,toast,transact,date}=api;
  let zoom='week';
  const project=()=>{const ps=api.visibleProjects();const id=api.filterProject();return ps.find(p=>p.id===id)||ps[0];};

  function chart(p){
    const phases=p.phases.filter(ph=>ph.start&&ph.end);
    if(!phases.length)return empty('الجدول الزمني فارغ','أضف بنود الجدول واحدًا واحدًا بزر «إضافة بند»، أو الصق جدولك كله من Excel بزر «استيراد جدول من Excel».');
    const base=p.baseline?.phases||{};
    const all=[p.start,p.end,...phases.flatMap(ph=>[ph.start,ph.end,base[ph.id]?.start,base[ph.id]?.end])].filter(Boolean).sort();
    const from=addDays(all[0],-3),to=addDays(all.at(-1),7),total=Math.max(1,days(from,to));
    const pxDay=zoom==='day'?28:zoom==='week'?9:3,W=total*pxDay,ROW=46,TOP=44,H=TOP+phases.length*ROW+10;
    const x=d=>days(from,d)*pxDay,t0=today();
    let grid='';
    for(let i=0;i<=total;i++){const d=addDays(from,i),dt=new Date(ms(d));
      const isMonth=dt.getUTCDate()===1,isWeek=dt.getUTCDay()===6;
      if(isMonth)grid+=`<line x1="${i*pxDay}" y1="0" x2="${i*pxDay}" y2="${H}" class="g-month"/><text x="${i*pxDay+4}" y="14" class="g-label">${new Intl.DateTimeFormat('ar-SA-u-nu-latn',{month:'short',year:'numeric',calendar:'gregory'}).format(dt)}</text>`;
      else if(zoom!=='month'&&isWeek)grid+=`<line x1="${i*pxDay}" y1="22" x2="${i*pxDay}" y2="${H}" class="g-week"/>${zoom==='day'||zoom==='week'?`<text x="${i*pxDay+2}" y="34" class="g-small">${dt.getUTCDate()}</text>`:''}`;
    }
    const pos=new Map();let bars='',links='';
    phases.forEach((ph,i)=>{
      const y=TOP+i*ROW,x1=x(ph.start),x2=x(addDays(ph.end,1)),w=Math.max(4,x2-x1),pct=Math.max(0,Math.min(100,actualPercent(ph)));
      const late=pct<100&&ph.end<t0,b=base[ph.id];pos.set(ph.id,{x1,x2,y:y+14});
      if(b?.start&&b?.end){const bx=x(b.start),bw=Math.max(4,x(addDays(b.end,1))-bx);bars+=`<rect x="${bx}" y="${y+28}" width="${bw}" height="5" rx="2" class="g-base"><title>خط الأساس: ${date(b.start)} — ${date(b.end)}</title></rect>`;}
      bars+=`<g class="g-bar ${late?'late':pct>=100?'done':''}" data-gantt="phase" data-id="${esc(ph.id)}"><rect x="${x1}" y="${y+4}" width="${w}" height="20" rx="5" class="g-plan"/><rect x="${x1}" y="${y+4}" width="${w*pct/100}" height="20" rx="5" class="g-actual"/><text x="${x2+6}" y="${y+19}" class="g-pct">${Math.round(pct)}%</text><title>${esc(ph.name)}: ${date(ph.start)} — ${date(ph.end)} · منفّذ ${Math.round(pct)}%${b?` · انحراف النهاية عن الأساس ${days(b.end,ph.end)} يوم`:''}</title></g>`;
    });
    for(const ph of phases)for(const id of ph.dependsOn||[]){const a=pos.get(id),b=pos.get(ph.id);if(!a||!b)continue;const bad=a.x2>b.x1+0.5;const mid=Math.max(a.x2+8,b.x1-8);links+=`<path d="M${a.x2} ${a.y} H${mid} V${b.y} H${b.x1}" class="g-link ${bad?'bad':''}" marker-end="url(#g-arrow${bad?'-bad':''})"/>`;}
    const todayLine=t0>=from&&t0<=to?`<line x1="${x(t0)}" y1="0" x2="${x(t0)}" y2="${H}" class="g-today"/><text x="${x(t0)+3}" y="${H-4}" class="g-today-label">اليوم</text>`:'';
    const labels=phases.map((ph,i)=>{const b=base[ph.id],slip=b?.end?days(b.end,ph.end):null;return `<div class="g-row" style="height:${ROW}px"><button class="g-name" data-gantt="deps" data-id="${esc(ph.id)}" title="الاعتماديات">${userText(ph.name)}</button><span class="small muted">${date(ph.start)} — ${date(ph.end)}${slip?` · <b class="${slip>0?'bad-text':'good-text'}">${slip>0?'+':''}${slip} يوم</b>`:''}${(ph.dependsOn||[]).length?` · يتبع ${(ph.dependsOn||[]).length} بند`:''}</span></div>`;}).join('');
    const focus=Math.max(0,(t0>=from&&t0<=to?x(t0):x(phases.find(ph=>actualPercent(ph)<100)?.start||from))-200);setTimeout(()=>{const sc=document.querySelector('.g-scroll');if(sc&&!sc.dataset.done){sc.scrollLeft=focus;sc.dataset.done='1';}},0);
    return `<div class="gantt"><div class="g-side"><div class="g-head" style="height:${TOP}px">البند</div>${labels}</div><div class="g-scroll"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" direction="ltr"><defs><marker id="g-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#58727a"/></marker><marker id="g-arrow-bad" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#d1483b"/></marker></defs>${grid}${todayLine}${links}${bars}</svg></div></div>`;
  }

  function page(){
    const p=project();if(!p)return head('البرنامج الزمني','مخطط جانت للبنود والاعتماديات، ومقارنة الخطة الحالية بخط الأساس.',api.can('project')?btn('مشروع جديد','project-form','','primary','plus'):'')+empty('أضف مشروعًا أولًا','الجدول الزمني يُضاف داخل كل مشروع. أنشئ المشروع، وسيفتح لك تبويب «البرنامج الزمني» مباشرة لتضيف البنود أو تستورد جدولك من Excel.');
    const issues=dependencyIssues(p),edit=api.can('project');
    const legend=`<div class="g-legend small"><span><i class="lg plan"></i>المخطط الحالي</span><span><i class="lg actual"></i>المنفّذ</span><span><i class="lg base"></i>خط الأساس</span><span><i class="lg late"></i>متأخر</span><span><i class="lg today"></i>اليوم</span></div>`;
    const zooms=[['day','يومي'],['week','أسبوعي'],['month','شهري']].map(([k,l])=>`<button class="${zoom===k?'active':''}" data-gantt="zoom" data-id="${k}">${l}</button>`).join('');
    const baseInfo=p.baseline?`خط الأساس معتمد بتاريخ ${date(p.baseline.setAt)}`:'لم يُعتمد خط أساس بعد. اعتمده الآن لمقارنة أي تأخير لاحق.';
    return head('البرنامج الزمني','مخطط جانت للبنود والاعتماديات، ومقارنة الخطة الحالية بخط الأساس.',(api.can('execution')?btn('إضافة بند','phase-form',p.id+'|','','plus'):'')+(edit?btn('استيراد جدول من Excel','gantt-import',p.id,'','download')+btn(p.baseline?'تحديث خط الأساس':'اعتماد خط الأساس','gantt-baseline',p.id,'primary','check'):''))
      +api.filters()
      +`<p class="notice info">${esc(baseInfo)} اضغط على اسم أي بند لتحديد البنود التي يجب أن تنتهي قبله.</p>`
      +(issues.length?`<div class="notice warn">${issues.map(i=>`<div>⚠ «${userText(i.phase.name)}» يبدأ ${date(i.phase.start)} قبل انتهاء «${userText(i.pre.name)}» ${date(i.pre.end)}.</div>`).join('')}</div>`:'')
      +`<div class="g-toolbar"><div class="segmented">${zooms}</div>${legend}</div>`+chart(p);
  }

  function projectTab(p){
    const edit=api.can('project'),issues=dependencyIssues(p);
    return `<div class="section-title"><h2>البرنامج الزمني</h2><div class="actions">${api.can('execution')?btn('إضافة بند','phase-form',p.id+'|','primary','plus'):''}${edit?btn('استيراد جدول من Excel','gantt-import',p.id,'','download')+btn(p.baseline?'تحديث خط الأساس':'اعتماد خط الأساس','gantt-baseline',p.id,'','check'):''}</div></div>`
      +(issues.length?`<div class="notice warn">${issues.map(i=>`<div>⚠ «${userText(i.phase.name)}» يبدأ ${date(i.phase.start)} قبل انتهاء «${userText(i.pre.name)}» ${date(i.pre.end)}.</div>`).join('')}</div>`:'')
      +chart(p);
  }

  // استيراد: لصق من Excel أو ملف CSV. الأعمدة بالترتيب: البند، البداية، النهاية، ثم اختياري: الكمية، الوحدة، سعر الوحدة، نسبة الإنجاز %، يعتمد على (رقم صف أو اسم بند).
  function parseDate(v){
    v=String(v||'').trim();if(!v)return '';
    if(/^\d{4}-\d{1,2}-\d{1,2}$/.test(v)){const [y,m,d]=v.split('-');return `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;}
    let m=v.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
    if(m){let [,d,mo,y]=m;if(y.length===2)y='20'+y;if(Number(mo)>12)[d,mo]=[mo,d];return `${y}-${mo.padStart(2,'0')}-${d.padStart(2,'0')}`;}
    if(/^\d{5}(\.\d+)?$/.test(v))return new Date(Date.UTC(1899,11,30)+Math.floor(Number(v))*DAY).toISOString().slice(0,10);
    const t=Date.parse(v);return Number.isFinite(t)?new Date(t).toISOString().slice(0,10):'';
  }
  const num=v=>{const n=Number(String(v??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,،\s]/g,''));return Number.isFinite(n)?n:NaN;};
  function parseRows(text){
    const lines=String(text||'').replace(/\r/g,'').split('\n').filter(l=>l.trim());
    const sep=lines.some(l=>l.includes('\t'))?'\t':lines.some(l=>l.includes(';'))?';':',';
    const rows=lines.map(l=>l.split(sep).map(c=>c.trim().replace(/^"|"$/g,'')));
    if(rows.length&&!parseDate(rows[0][1]))rows.shift();
    const items=[],errors=[];
    rows.forEach((r,i)=>{const [name,s,e,q,unit,price,pct,dep]=r;const start=parseDate(s),end=parseDate(e);
      if(!name)return;if(!start||!end||end<start){errors.push(`السطر ${i+1} «${name}»: تاريخ غير مفهوم`);return;}
      items.push({name,start,end,quantity:num(q),unit:unit||'',unitPrice:num(price),pct:num(pct),dep:String(dep||'').trim()});});
    return {items,errors};
  }
  function importForm(pid){
    if(!api.can('project')){toast('استيراد الجدول لمدير المشروع.');return;}
    api.showModal('استيراد الجدول الزمني',`<div class="field full small muted">انسخ الجدول من Excel أو Primavera أو MS Project (بعد تصديره إلى Excel) والصقه هنا. ترتيب الأعمدة:<br><b>البند · تاريخ البداية · تاريخ النهاية</b> · ثم اختياري: الكمية · الوحدة · سعر الوحدة · نسبة الإنجاز % · يعتمد على (رقم السطر أو اسم البند).</div>
      <label class="field full">الصق الجدول<textarea name="table" rows="9" dir="auto" placeholder="الحفر	2026-01-01	2026-01-20&#10;القواعد	2026-01-21	2026-02-15"></textarea></label>
      <label class="field full">أو اختر ملف CSV<input type="file" name="file" accept=".csv,.txt,text/csv"></label>
      <label class="check full"><input type="checkbox" name="replace"> استبدال بنود المشروع الحالية (بدل الإضافة إليها)</label>
      <div class="field full" data-import-preview></div>`,'gantt-import',pid,'استيراد');
  }
  async function saveImport(f){
    const pid=f.dataset.id,p=api.data().projects.find(x=>x.id===pid);if(!p)throw Error('المشروع غير موجود.');
    let text=f.elements.table.value;const file=f.elements.file.files[0];if(file)text=await file.text();
    const {items,errors}=parseRows(text);
    if(!items.length)throw Error(errors[0]||'لم أجد بنودًا. تأكد أن كل سطر فيه اسم البند وتاريخ البداية والنهاية.');
    if(errors.length)throw Error(errors.slice(0,3).join(' · '));
    const replace=f.elements.replace.checked;
    if(replace&&!confirm(`سيُستبدل ${p.phases.length} بند حالي بـ ${items.length} بند من الجدول. متابعة؟`))return false;
    transact(`استيراد الجدول الزمني (${items.length} بند): ${p.name}`,()=>{
      if(replace)p.phases=[];
      const created=items.map(it=>{const ph={id:api.uid(),name:it.name,start:it.start,end:it.end,building:p.buildings?.[0]?.name||'المبنى الرئيسي',floor:'جميع الأدوار',assignee:p.manager||'',note:''};
        if(it.quantity>0&&it.unitPrice>0&&it.unit){ph.quantity=it.quantity;ph.unit=it.unit;ph.unitPrice=it.unitPrice;ph.completedQuantity=Number.isFinite(it.pct)?Math.min(it.quantity,it.quantity*it.pct/100):0;ph.actual=Number.isFinite(it.pct)?it.pct:0;ph.weight=it.quantity*it.unitPrice;}
        else{ph.actual=Number.isFinite(it.pct)?Math.max(0,Math.min(100,it.pct)):0;}
        p.phases.push(ph);return ph;});
      items.forEach((it,i)=>{if(!it.dep)return;created[i].dependsOn=it.dep.split(/[,،+]/).map(d=>d.trim()).map(d=>/^\d+$/.test(d)?created[Number(d)-1]?.id:p.phases.find(x=>x.name===d)?.id).filter(id=>id&&id!==created[i].id);});
      const all=p.phases.filter(x=>x.start&&x.end);
      if(all.length){const mn=all.map(x=>x.start).sort()[0],mx=all.map(x=>x.end).sort().at(-1);if(!p.start||mn<p.start)p.start=mn;if(!p.end||mx>p.end)p.end=mx;}
    });
    toast(`تم استيراد ${items.length} بند.`+(items.some(it=>!(it.quantity>0&&it.unitPrice>0))?' أكمل الكميات والأسعار لاحقًا ليُحسب الإنجاز بالقيمة.':''));
    return true;
  }

  function depsForm(id){
    const p=project(),ph=p?.phases.find(x=>x.id===id);if(!ph)return;
    if(!api.can('project')){toast('تعديل الاعتماديات لمدير المشروع.');return;}
    const others=p.phases.filter(x=>x.id!==id);
    api.showModal('البنود السابقة لـ «'+esc(ph.name)+'»',`<div class="field full"><span class="small muted">اختر البنود التي يجب أن تنتهي قبل بدء هذا البند.</span>${others.map(o=>`<label class="check"><input type="checkbox" name="dep" value="${esc(o.id)}" ${(ph.dependsOn||[]).includes(o.id)?'checked':''}> ${userText(o.name)} <span class="small muted">(ينتهي ${date(o.end)})</span></label>`).join('')||'<p>لا توجد بنود أخرى.</p>'}</div><label class="check full"><input type="checkbox" name="shift" checked> تأجيل البند تلقائيًا ليبدأ بعد انتهاء البنود السابقة</label>`,'gantt-deps',p.id+'|'+id);if(api.can('execution'))document.querySelector('#dialog-form .form-actions')?.insertAdjacentHTML('beforeend',btn('تعديل بيانات البند','phase-form',p.id+'|'+id,'quiet','edit'));
  }

  function saveDeps(form){
    const [pid,id]=form.dataset.id.split('|');const p=api.data().projects.find(x=>x.id===pid),ph=p?.phases.find(x=>x.id===id);if(!ph)throw Error('البند غير موجود.');
    const fd=new FormData(form),deps=fd.getAll('dep').map(String),shift=fd.has('shift');
    if(wouldCycle(p,id,deps))throw Error('هذا الاختيار يصنع حلقة (بند ينتظر نفسه). راجع الاعتماديات.');
    transact(`تحديث اعتماديات بند: ${ph.name}`,()=>{
      ph.dependsOn=deps;
      if(shift&&deps.length){const latest=deps.map(d=>p.phases.find(x=>x.id===d)?.end).filter(Boolean).sort().at(-1);
        if(latest&&ph.start<=latest){const dur=days(ph.start,ph.end);ph.start=addDays(latest,1);ph.end=addDays(ph.start,dur);if(ph.end>p.end)p.end=ph.end;}}
    });
  }

  function setBaseline(pid){
    const p=api.data().projects.find(x=>x.id===pid);if(!p)return;
    if(p.baseline&&!confirm('سيُستبدل خط الأساس الحالي بالخطة الحالية. متابعة؟'))return;
    transact(`اعتماد خط الأساس: ${p.name}`,()=>{p.baseline={setAt:today(),start:p.start,end:p.end,phases:Object.fromEntries(p.phases.map(ph=>[ph.id,{start:ph.start,end:ph.end}]))};});
    toast('تم اعتماد خط الأساس.');api.refresh();
  }

  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-gantt]');if(!el)return;const a=el.dataset.gantt,id=el.dataset.id;
    if(a==='zoom'){zoom=id;api.refresh();}
    else if(a==='deps'||a==='phase')depsForm(id);
  });
  document.addEventListener('submit',e=>{
    const f=e.target;if(f.id==='dialog-form'&&f.dataset.form==='gantt-import'){e.preventDefault();const err=f.querySelector('.form-error');err.textContent='';saveImport(f).then(ok=>{if(ok){document.querySelector('#modal').close();api.refresh();}}).catch(x=>err.textContent=x.message);return;}
    if(f.id!=='dialog-form'||f.dataset.form!=='gantt-deps')return;e.preventDefault();
    const err=f.querySelector('.form-error');err.textContent='';
    try{saveDeps(f);document.querySelector('#modal').close();toast('تم حفظ الاعتماديات.');api.refresh();}catch(x){err.textContent=x.message;}
  });
  return {page,setBaseline,projectTab,importForm};
}
