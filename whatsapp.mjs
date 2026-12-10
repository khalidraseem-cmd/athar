// أثر: المشاركة عبر واتساب.
// يفتح واتساب (التطبيق أو الويب) برسالة جاهزة، ويختار المستخدم المحادثة أو المجموعة.
// الإرسال الآلي بدون تدخل يحتاج حساب WhatsApp Business Cloud API، وهو خطوة لاحقة.
const WA='<svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.4-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.7-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.6-.3z"/></svg>';

export const waLink=(text,phone='')=>`https://wa.me/${String(phone).replace(/\D/g,'')}?text=${encodeURIComponent(text)}`;

export function createWhatsapp(api){
  const {esc}=api;
  const button=(text,label='واتساب',cls='small')=>`<a class="btn ${cls} wa-btn" href="${esc(waLink(text))}" target="_blank" rel="noopener" title="مشاركة عبر واتساب">${WA}${label}</a>`;
  const pct=n=>n==null?'—':Math.round(n*10)/10+'%';

  function dailyReport(p){
    const d=api.data(),t0=api.today();
    const notes=(p.notes||[]).filter(n=>n.date===t0);
    const tasks=(d.tasks||[]).filter(t=>t.projectId===p.id&&t.status!=='منجزة');
    const late=tasks.filter(t=>t.due&&t.due<t0),todayT=tasks.filter(t=>t.due===t0);
    const defects=tasks.filter(t=>t.kind==='عيب / ملاحظة');
    const pend=(p.changeOrders||[]).filter(c=>c.status==='مقترح');
    const lines=[`📋 تقرير يومي · ${p.name}`,`📅 ${api.date(t0)}`,'',`الإنجاز الفعلي: ${pct(api.progress(p))} · المخطط: ${pct(api.planned(p))}`,`الحالة: ${api.status(p)}`];
    if(notes.length){lines.push('','🏗 أعمال اليوم:');notes.forEach(n=>lines.push(`• ${n.title||''}${n.text?': '+n.text:''}`));}
    if(todayT.length){lines.push('','✅ مهام اليوم:');todayT.forEach(t=>lines.push(`• ${t.title}`));}
    if(late.length){lines.push('','⚠ مهام متأخرة:');late.slice(0,8).forEach(t=>lines.push(`• ${t.title} (منذ ${api.date(t.due)})`));}
    if(defects.length)lines.push('',`🔧 عيوب مفتوحة: ${defects.length}`);
    if(pend.length)lines.push(`📝 أوامر تغيير بانتظار الاعتماد: ${pend.length}`);
    lines.push('','— أثر');
    return lines.join('\n');
  }
  function taskText(t){
    const p=api.data().projects.find(x=>x.id===t.projectId);
    return [`${t.kind==='عيب / ملاحظة'?'🔧 عيب / ملاحظة':'✅ مهمة'}: ${t.title}`,p?`المشروع: ${p.name}`:'',t.due?`الموعد: ${api.date(t.due)}`:'',t.note||'',t.pin?'📍 موضعها محدد على المخطط في أثر.':''].filter(Boolean).join('\n');
  }
  function claimReminder(c){
    const p=api.data().projects.find(x=>x.id===c.projectId);
    return [`السادة ${p?.client||''} المحترمين،`,`نود التذكير بالمستخلص «${c.title}» لمشروع ${p?.name||''}.`,`المبلغ المتبقي: ${api.moneyText(api.remaining(c))}`,`تاريخ الاستحقاق: ${api.date(c.date)}`,c.invoice?`رقم الفاتورة: ${c.invoice.no}`:'','مع الشكر،',api.data().company.name].filter(Boolean).join('\n');
  }
  return {button,dailyReport,taskText,claimReminder};
}
