// أثر: الفاتورة الإلكترونية (المرحلة الأولى لهيئة الزكاة والضريبة والجمارك ZATCA).
// - فاتورة ضريبية تصدر من مستخلص المالك، برقم تسلسلي لا يتكرر ولا يُعدل بعد الإصدار.
// - رمز QR بصيغة TLV (اسم البائع، الرقم الضريبي، وقت الإصدار، الإجمالي، الضريبة) مشفر Base64.
// - المرحلة الثانية (الربط مع منصة فاتورة) تحتاج تسجيل الجهاز (CSID) من حساب المنشأة لدى الهيئة.
import qrcode from './vendor/qrcode/qrcode.mjs';

const r2=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
const enc=new TextEncoder();

export function zatcaTlv({seller,vatNo,timestamp,total,vat}){
  const parts=[seller,vatNo,timestamp,Number(total).toFixed(2),Number(vat).toFixed(2)].map(v=>enc.encode(String(v)));
  const bytes=[];parts.forEach((b,i)=>{if(b.length>255)throw Error('حقل أطول من المسموح في رمز QR.');bytes.push(i+1,b.length,...b);});
  let bin='';for(const b of bytes)bin+=String.fromCharCode(b);return btoa(bin);
}
export function qrSvg(text){const q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:3,margin:2,scalable:true});}
export const validVat=v=>/^3\d{13}3$/.test(String(v||'').trim());

export function createInvoices(api){
  const {esc,userText,btn,showModal,transact,toast,can}=api;
  const tax=()=>api.data().company.tax||{};
  const ready=()=>{const t=tax();return t.legalName&&validVat(t.vatNo);};
  const fmt=n=>new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);

  function settingsForm(next=''){
    if(!can('settings')){toast('بيانات الفوترة يضبطها مدير الشركة.');return;}
    const t=tax();
    showModal('بيانات الفوترة الضريبية',
      `<p class="small muted full">تظهر على كل فاتورة. الرقم الضريبي 15 رقمًا يبدأ وينتهي بـ 3.</p>`+
      api.field('الاسم القانوني للمنشأة','legalName','text',t.legalName||api.data().company.name,true,'',true)+
      api.field('الرقم الضريبي (VAT)','vatNo','text',t.vatNo||'',true,'inputmode="numeric" pattern="3[0-9]{13}3" dir="ltr"')+
      api.field('السجل التجاري','crNo','text',t.crNo||'',false,'dir="ltr"')+
      api.field('نسبة الضريبة %','rate','number',t.rate??15,true,'step="0.01" max="100"')+
      api.field('العنوان الوطني','address','text',t.address||'',false,'',true)+
      api.field('بادئة الترقيم','prefix','text',t.prefix||'INV-',true,'dir="ltr" maxlength="12"'),
      'tax-settings',next);
  }
  function saveSettings(f){
    const v=Object.fromEntries(new FormData(f).entries());v.vatNo=String(v.vatNo).trim();
    if(!validVat(v.vatNo))throw Error('الرقم الضريبي يجب أن يكون 15 رقمًا يبدأ وينتهي بالرقم 3.');
    const rate=Number(v.rate);if(!(rate>=0&&rate<=100))throw Error('نسبة الضريبة غير صحيحة.');
    transact('تحديث بيانات الفوترة الضريبية',()=>{const d=api.data();d.company.tax={...(d.company.tax||{}),legalName:v.legalName.trim(),vatNo:v.vatNo,crNo:v.crNo.trim(),address:v.address.trim(),rate,prefix:v.prefix.trim()||'INV-',seq:d.company.tax?.seq||0};});
  }

  function issueForm(claimId){
    const c=api.data().claims.find(x=>x.id===claimId);if(!c)return;
    if(c.invoice){view(claimId);return;}
    if(!can('finance')){toast('إصدار الفواتير للإدارة المالية.');return;}
    if(!ready()){toast('أكمل بيانات الفوترة الضريبية أولًا.');settingsForm('issue|'+claimId);return;}
    const p=api.data().projects.find(x=>x.id===c.projectId)||{},rate=tax().rate??15;
    showModal('إصدار فاتورة ضريبية · '+esc(c.title),
      `<div class="full notice info small">بعد الإصدار لا يمكن تعديل الفاتورة أو حذفها؛ أي تصحيح يكون بإشعار دائن.</div>`+
      `<fieldset class="full inv-mode"><legend>قيمة المستخلص (${api.moneyText(c.amount)})</legend><label class="check"><input type="radio" name="mode" value="net" checked> قبل الضريبة (تُضاف ${rate}%)</label><label class="check"><input type="radio" name="mode" value="gross"> شاملة الضريبة</label></fieldset>`+
      api.field('اسم المشتري (المالك)','buyer','text',p.client||'',true,'',true)+
      api.field('الرقم الضريبي للمشتري','buyerVat','text',p.clientVat||'',false,'dir="ltr" inputmode="numeric"')+
      api.field('عنوان المشتري','buyerAddress','text',p.clientAddress||p.city||'',false)+
      api.field('وصف البند في الفاتورة','line','text',`${c.title} · ${p.name||''}`,true,'',true),
      'invoice-issue',claimId,'إصدار الفاتورة');
  }
  function issue(f){
    const id=f.dataset.id,d=api.data(),c=d.claims.find(x=>x.id===id);if(!c)throw Error('المستخلص غير موجود.');if(c.invoice)throw Error('صدرت فاتورة لهذا المستخلص من قبل.');
    const v=Object.fromEntries(new FormData(f).entries());v.buyerVat=String(v.buyerVat||'').trim();
    if(v.buyerVat&&!validVat(v.buyerVat))throw Error('الرقم الضريبي للمشتري غير صحيح (15 رقمًا يبدأ وينتهي بـ 3).');
    const t=tax(),rate=Number(t.rate??15),amt=Number(c.amount);
    const net=v.mode==='gross'?r2(amt/(1+rate/100)):r2(amt),vat=v.mode==='gross'?r2(amt-net):r2(net*rate/100),total=r2(net+vat);
    const issuedAt=new Date().toISOString().replace(/\.\d+Z$/,'Z');
    transact(`إصدار فاتورة ضريبية للمستخلص: ${c.title}`,()=>{
      const tx=d.company.tax;tx.seq=(tx.seq||0)+1;const no=`${tx.prefix||'INV-'}${issuedAt.slice(0,4)}-${String(tx.seq).padStart(5,'0')}`;
      const p=d.projects.find(x=>x.id===c.projectId);if(p){p.clientVat=v.buyerVat;p.clientAddress=v.buyerAddress;}
      c.invoice={no,issuedAt,type:v.buyerVat?'فاتورة ضريبية':'فاتورة ضريبية مبسطة',rate,net,vat,total,currency:d.company.currency,line:v.line,
        seller:{name:t.legalName,vatNo:t.vatNo,crNo:t.crNo,address:t.address},buyer:{name:v.buyer,vatNo:v.buyerVat,address:v.buyerAddress},
        contractValue:p?api.contractValue(p):null,
        qr:zatcaTlv({seller:t.legalName,vatNo:t.vatNo,timestamp:issuedAt,total,vat})};
    });
    return id;
  }

  function docHtml(c){
    const i=c.invoice,cur=i.currency==='SAR'?'ر.س':i.currency,p=api.data().projects.find(x=>x.id===c.projectId);
    const row=(l,v)=>`<tr><th>${l}</th><td>${v}</td></tr>`;
    return `<article class="invoice-doc" dir="rtl"><header><div><h1>${esc(i.type)}</h1><p class="en">${i.buyer.vatNo?'Tax Invoice':'Simplified Tax Invoice'}</p></div><div class="inv-qr">${qrSvg(i.qr)}</div></header>
<table class="inv-meta">${row('رقم الفاتورة',`<b dir="ltr">${esc(i.no)}</b>`)}${row('تاريخ ووقت الإصدار',`<span dir="ltr">${esc(i.issuedAt.replace('T',' ').replace('Z',' UTC'))}</span>`)}${row('المشروع',userText(p?.name||''))}${row('المرجع',userText(c.title))}</table>
<div class="inv-parties"><section><h2>البائع</h2><p><b>${esc(i.seller.name)}</b></p><p>الرقم الضريبي: <span dir="ltr">${esc(i.seller.vatNo)}</span></p>${i.seller.crNo?`<p>السجل التجاري: <span dir="ltr">${esc(i.seller.crNo)}</span></p>`:''}${i.seller.address?`<p>${esc(i.seller.address)}</p>`:''}</section><section><h2>المشتري</h2><p><b>${esc(i.buyer.name)}</b></p>${i.buyer.vatNo?`<p>الرقم الضريبي: <span dir="ltr">${esc(i.buyer.vatNo)}</span></p>`:''}${i.buyer.address?`<p>${esc(i.buyer.address)}</p>`:''}</section></div>
<table class="inv-lines"><thead><tr><th>البيان</th><th>المبلغ قبل الضريبة</th><th>نسبة الضريبة</th><th>مبلغ الضريبة</th><th>الإجمالي</th></tr></thead><tbody><tr><td>${esc(i.line)}</td><td>${fmt(i.net)}</td><td>${i.rate}%</td><td>${fmt(i.vat)}</td><td>${fmt(i.total)}</td></tr></tbody></table>
<table class="inv-totals">${row('الإجمالي غير شامل الضريبة',`${fmt(i.net)} ${cur}`)}${row(`ضريبة القيمة المضافة ${i.rate}%`,`${fmt(i.vat)} ${cur}`)}${row('<b>الإجمالي شامل الضريبة</b>',`<b>${fmt(i.total)} ${cur}</b>`)}</table>
${i.contractValue!=null?`<p class="inv-note">قيمة العقد بعد أوامر التغيير المعتمدة وقت الإصدار: ${fmt(i.contractValue)} ${cur}</p>`:''}</article>`;
  }
  const printCss=`body{font-family:system-ui,"Segoe UI",Tahoma,sans-serif;margin:24px;color:#14262c}.invoice-doc{max-width:800px;margin:auto}.invoice-doc header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #1f6f78;padding-bottom:12px}h1{margin:0;font-size:26px}.en{margin:2px 0;color:#58727a}.inv-qr svg{width:130px;height:130px}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #d9e0e2;padding:8px;text-align:right}.inv-meta th,.inv-totals th{background:#f3f6f7;width:40%}.inv-lines thead th{background:#1f6f78;color:#fff}.inv-parties{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}.inv-parties section{border:1px solid #d9e0e2;border-radius:8px;padding:10px}.inv-parties h2{font-size:15px;margin:0 0 6px;color:#1f6f78}.inv-parties p{margin:3px 0}.inv-totals{width:60%;margin-inline-start:auto}.inv-note{color:#58727a;font-size:13px}@media print{body{margin:0}}`;

  function view(claimId){
    const c=api.data().claims.find(x=>x.id===claimId);if(!c?.invoice)return;
    showModal('الفاتورة '+esc(c.invoice.no),`<div class="invoice-preview">${docHtml(c)}</div><div class="form-actions">${btn('طباعة / حفظ PDF','invoice-print',claimId,'primary')}${api.whatsapp?api.whatsapp.button(shareText(c)):''}</div>`);
  }
  function shareText(c){const i=c.invoice;return `${i.type} رقم ${i.no}\nمن: ${i.seller.name}\nإلى: ${i.buyer.name}\nالبيان: ${i.line}\nالإجمالي شامل الضريبة: ${fmt(i.total)} ${i.currency==='SAR'?'ر.س':i.currency}`;}
  function print(claimId){
    const c=api.data().claims.find(x=>x.id===claimId);if(!c?.invoice)return;
    const w=window.open('','_blank');if(!w){toast('اسمح بالنوافذ المنبثقة لطباعة الفاتورة.');return;}
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(c.invoice.no)}</title><style>${printCss}</style></head><body>${docHtml(c)}<script>onload=()=>{print()}<\/script></body></html>`);w.document.close();
  }
  function actionButton(c){if(!c)return '';return c.invoice?btn('الفاتورة','invoice-view',c.id,'small'):can('finance')?btn('إصدار فاتورة','invoice-issue',c.id,'small'):'';}
  function settingsPanel(){const t=tax();return `<section class="panel"><div class="panel-head"><h2>الفوترة الإلكترونية</h2>${btn(ready()?'تعديل بيانات الفوترة':'إعداد الفوترة','tax-settings','','small')}</div><div class="panel-body"><p class="small">${ready()?`${esc(t.legalName)} · الرقم الضريبي <span dir="ltr">${esc(t.vatNo)}</span> · الضريبة ${t.rate}% · آخر رقم فاتورة ${t.seq||0}`:'أدخل الاسم القانوني والرقم الضريبي لإصدار فواتير ضريبية برمز QR متوافق مع المرحلة الأولى لهيئة الزكاة والضريبة والجمارك.'}</p><p class="small muted">المرحلة الثانية (الربط والإرسال الآلي لمنصة فاتورة) تتطلب تسجيل المنشأة على بوابة الهيئة.</p></div></section>`;}

  document.addEventListener('submit',e=>{
    const f=e.target;if(f.id!=='dialog-form'||!['tax-settings','invoice-issue'].includes(f.dataset.form))return;e.preventDefault();
    const err=f.querySelector('.form-error');err.textContent='';
    try{
      if(f.dataset.form==='tax-settings'){const next=f.dataset.id;saveSettings(f);document.querySelector('#modal').close();toast('تم حفظ بيانات الفوترة.');api.refresh();if(next.startsWith('issue|'))issueForm(next.slice(6));}
      else{const id=issue(f);document.querySelector('#modal').close();toast('صدرت الفاتورة.');api.refresh();view(id);}
    }catch(x){err.textContent=x.message;}
  });
  return {issueForm,view,print,settingsForm,actionButton,settingsPanel};
}
