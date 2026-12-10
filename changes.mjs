// أثر: أوامر التغيير.
// كل أمر تغيير يُسجل على المشروع (project.changeOrders) بحالة: مقترح / معتمد / مرفوض.
// عند الاعتماد: تُضاف قيمته إلى قيمة عقد المالك، ويُمدد تاريخ التسليم بعدد أيامه.
// قيمة العقد الأصلية تبقى في project.budget كما هي.
const DAY=86400000;
const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);
const r2=n=>Math.round(Number(n)*100)/100;

export const orders=p=>p?.changeOrders||[];
export const approvedChanges=p=>orders(p).filter(c=>c.status==='معتمد').reduce((s,c)=>s+Number(c.amount||0),0);
export const pendingChanges=p=>orders(p).filter(c=>c.status==='مقترح').reduce((s,c)=>s+Number(c.amount||0),0);
export const contractValue=p=>r2(Number(p?.budget||0)+approvedChanges(p));

export function createChanges(api){
  const {esc,userText,btn,money,date,badge,empty,field,textarea,showModal,transact,toast,can}=api;
  const find=key=>{const [pid,id]=String(key).split('|');const p=api.data().projects.find(x=>x.id===pid);return {p,co:orders(p).find(c=>c.id===id)};};
  const nextNo=p=>'CO-'+String(orders(p).length+1).padStart(3,'0');

  function claimed(p){return api.data().claims.filter(c=>c.projectId===p.id).reduce((s,c)=>s+Number(c.amount||0),0);}

  function summary(p){
    const showMoney=api.role()!=='مهندس الموقع';
    const k=(l,v,s='')=>`<div class="co-kpi"><span>${l}</span><strong>${v}</strong>${s?`<small class="muted">${s}</small>`:''}</div>`;
    return `<div class="co-kpis">${showMoney?k('قيمة العقد الأصلية',money(p.budget))+k('أوامر تغيير معتمدة',money(approvedChanges(p)),orders(p).filter(c=>c.status==='معتمد').length+' أمر')+k('قيد الاعتماد',money(pendingChanges(p)),orders(p).filter(c=>c.status==='مقترح').length+' أمر')+k('قيمة العقد المعدّلة',money(contractValue(p)))+k('المتبقي للمطالبة',money(Math.max(0,contractValue(p)-claimed(p))),'بعد خصم المستخلصات الصادرة'):k('أوامر معتمدة',orders(p).filter(c=>c.status==='معتمد').length)+k('قيد الاعتماد',orders(p).filter(c=>c.status==='مقترح').length)}</div>`;
  }

  function tab(p){
    const list=orders(p).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const showMoney=api.role()!=='مهندس الموقع',edit=can('project');
    const rows=list.map(c=>`<tr><td><strong translate="no">${esc(c.no)}</strong><br>${userText(c.title)}${c.reason?`<br><small class="muted">${userText(c.reason)}</small>`:''}</td><td>${date(c.date)}</td>${showMoney?`<td>${money(c.amount)}</td>`:''}<td>${Number(c.days)?`${Number(c.days)>0?'+':''}${Number(c.days)} يوم`:'—'}</td><td>${badge(c.status)}${c.decidedAt?`<br><small class="muted">${date(c.decidedAt)}${c.decidedBy?' · '+userText(c.decidedBy):''}</small>`:''}</td><td><div class="actions">${edit&&c.status==='مقترح'?btn('اعتماد','co-approve',p.id+'|'+c.id,'small primary')+btn('رفض','co-reject',p.id+'|'+c.id,'small')+btn('تعديل','co-form',p.id+'|'+c.id,'small quiet'):''}${api.whatsapp?api.whatsapp.button(changeText(p,c)):''}</div></td></tr>`).join('');
    return `<div class="section-title"><h2>أوامر التغيير</h2>${edit?btn('أمر تغيير جديد','co-form',p.id+'|','primary','plus'):''}</div>${summary(p)}<div class="panel">${list.length?`<div class="table-scroll"><table><thead><tr><th>الأمر</th><th>التاريخ</th>${showMoney?'<th>القيمة</th>':''}<th>أثره على المدة</th><th>الحالة</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:empty('لا توجد أوامر تغيير','سجّل أي أعمال إضافية أو محذوفة يطلبها المالك، واعتمدها لتُضاف إلى قيمة العقد ومدته.')}</div><p class="small muted">القيمة السالبة تعني أعمالًا محذوفة (خصم). الاعتماد يضيف القيمة إلى عقد المالك ويمدد تاريخ التسليم تلقائيًا.</p>`;
  }

  function changeText(p,c){return `أمر تغيير ${c.no} · ${p.name}\n${c.title}\nالقيمة: ${api.moneyText(c.amount)}${Number(c.days)?`\nالمدة: ${c.days} يوم`:''}\nالحالة: ${c.status}`;}

  function form(key){
    if(!can('project'))return;
    const {p,co}=find(key);if(!p)return;const c=co||{no:nextNo(p),date:api.today(),days:0};
    showModal(co?'تعديل أمر التغيير':'أمر تغيير جديد',
      field('رقم الأمر','no','text',c.no)+field('التاريخ','date','date',c.date)+field('الوصف','title','text',c.title||'',true,'',true)+
      field('القيمة (سالبة للأعمال المحذوفة)','amount','number',c.amount??'',true,'step="0.01" min="-999999999"')+field('الأثر على المدة (أيام)','days','number',c.days??0,false,'step="1" min="-3650" max="3650"')+
      textarea('السبب / مرجع طلب المالك','reason',c.reason||'',false),'co',p.id+'|'+(co?.id||''));
  }

  function save(f){
    const [pid,id]=f.dataset.id.split('|');const p=api.data().projects.find(x=>x.id===pid);if(!p)throw Error('المشروع غير موجود.');
    const v=Object.fromEntries(new FormData(f).entries());const amount=r2(v.amount),days=Math.round(Number(v.days||0));
    if(!String(v.title||'').trim())throw Error('اكتب وصف أمر التغيير.');
    if(!Number.isFinite(amount)||amount===0)throw Error('أدخل قيمة أمر التغيير (سالبة للخصم).');
    if(!Number.isFinite(days)||Math.abs(days)>3650)throw Error('عدد الأيام غير صحيح.');
    if(amount<0&&contractValue(p)+amount<0)throw Error('الخصم أكبر من قيمة العقد.');
    transact(`${id?'تعديل':'تسجيل'} أمر تغيير ${v.no}: ${v.title}`,()=>{
      p.changeOrders=orders(p);
      if(id){const c=p.changeOrders.find(x=>x.id===id);if(!c||c.status!=='مقترح')throw Error('لا يمكن تعديل أمر بعد البت فيه.');Object.assign(c,{no:v.no,date:v.date,title:v.title,reason:v.reason,amount,days});}
      else p.changeOrders.push({id:api.uid(),no:v.no,date:v.date||api.today(),title:v.title,reason:v.reason,amount,days,status:'مقترح'});
    });
  }

  function decide(key,status){
    const {p,co}=find(key);if(!co||co.status!=='مقترح')return;
    if(status==='معتمد'&&!confirm(`اعتماد ${co.no}؟ ستتغير قيمة العقد بمقدار ${api.moneyText(co.amount)}${Number(co.days)?` ويُمدد التسليم ${co.days} يوم`:''}.`))return;
    transact(`${status==='معتمد'?'اعتماد':'رفض'} أمر تغيير ${co.no}: ${co.title}`,()=>{
      co.status=status;co.decidedAt=api.today();co.decidedBy=api.userName();
      if(status==='معتمد'&&Number(co.days)&&p.end){co.oldEnd=p.end;p.end=addDays(p.end,Number(co.days));}
    });
    toast(status==='معتمد'?'تم اعتماد أمر التغيير وتحديث قيمة العقد.':'تم رفض أمر التغيير.');api.refresh();
  }

  document.addEventListener('submit',e=>{
    const f=e.target;if(f.id!=='dialog-form'||f.dataset.form!=='co')return;e.preventDefault();
    const err=f.querySelector('.form-error');err.textContent='';
    try{save(f);document.querySelector('#modal').close();toast('تم حفظ أمر التغيير.');api.refresh();}catch(x){err.textContent=x.message;}
  });
  return {tab,form,decide,summary};
}
