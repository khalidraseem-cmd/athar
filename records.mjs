import {uid,cents,round,sum,totalContract,paidContract,remainingContract,remainingDue,collectedClaim} from './core.mjs';

export const recordLabels={project:'مشروع',phase:'مرحلة',building:'مبنى',design:'مخطط',note:'تحديث موقع',contract:'عقد',claim:'مستخلص',team:'عضو فريق',addition:'أعمال إضافية',due:'دفعة مجدولة',payment:'سداد',receipt:'تحصيل'};
const top={project:'projects',design:'designs',contract:'contracts',claim:'claims',team:'team'};
const projectChildren={phase:'phases',building:'buildings',note:'notes'};
const contractChildren={addition:'additions',due:'dues',payment:'payments'};
export function prepareRecords(data){data.trash??=[];for(const p of data.projects)for(const b of p.buildings)if(!b.id)b.id=uid();return data;}
export function locateRecord(data,key){
  let parent=null,array;
  if(top[key.kind])array=data[top[key.kind]];
  else if(projectChildren[key.kind]){parent=data.projects.find(p=>p.id===key.parentId);array=parent?.[projectChildren[key.kind]];}
  else if(contractChildren[key.kind]){parent=data.contracts.find(c=>c.id===key.parentId);array=parent?.[contractChildren[key.kind]];}
  else if(key.kind==='receipt'){parent=data.claims.find(c=>c.id===key.parentId);array=parent?.receipts;}
  const index=array?.findIndex(r=>r.id===key.id)??-1;
  if(!array||index<0)throw Error('السجل غير متاح.');
  return {array,index,record:array[index],parent};
}
export function validateContract(c){
  if(cents(totalContract(c))<cents(paidContract(c))+cents(sum(c.dues.map(remainingDue))))throw Error('القيمة لا تكفي للسداد المسجل والدفعات المجدولة. عدّل جدول الدفعات أولاً.');
  for(const d of c.dues)if(d.amount<=0||d.paid<0||cents(d.amount)<cents(d.paid))throw Error('مبلغ الدفعة لا يمكن أن يقل عن المسدد منها.');
}
export function validateClaim(c){if(c.amount<=0||cents(c.amount)<cents(collectedClaim(c)))throw Error('قيمة المستخلص لا يمكن أن تقل عن التحصيل المسجل.');}
export function updateRecord(data,key,values){
  const {record,parent}=locateRecord(data,key);
  const candidate={...record,...values};
  if(key.kind==='contract')validateContract(candidate);
  if(key.kind==='claim')validateClaim(candidate);
  if(key.kind==='building'){
    if(parent.buildings.some(b=>b.id!==record.id&&b.name===values.name))throw Error('اسم المبنى موجود بالفعل.');
    for(const ph of parent.phases)if(ph.building===record.name)ph.building=values.name;
  }
  if(['addition','due'].includes(key.kind)){
    const copy=structuredClone(parent),list=copy[contractChildren[key.kind]];
    Object.assign(list.find(r=>r.id===key.id),values);validateContract(copy);
  }
  Object.assign(record,values);
  return record;
}
function deletionDraft(data,key){
  const {array,index,record,parent}=locateRecord(data,key);
  const entry={id:uid(),key:{...key},record:structuredClone(record),index,title:record.name||record.title||record.party||record.reference||recordLabels[key.kind],deletedAt:new Date().toISOString()};
  if(key.kind==='project'){
    entry.related={};
    for(const field of ['contracts','claims','designs','tasks']){if(!Array.isArray(data[field]))data[field]=[];entry.related[field]=data[field].filter(r=>r.projectId===key.id);data[field]=data[field].filter(r=>r.projectId!==key.id);}
  }
  if(key.kind==='building'&&parent.phases.some(ph=>ph.building===record.name))throw Error('انقل المراحل المرتبطة إلى مبنى آخر قبل حذف المبنى.');
  if(key.kind==='phase'){
    entry.noteIds=parent.notes.filter(n=>n.phaseId===key.id).map(n=>n.id);
    for(const n of parent.notes)if(n.phaseId===key.id)n.phaseId='';
  }
  if(contractChildren[key.kind]||key.kind==='receipt')entry.parentBefore=structuredClone(parent);
  if(key.kind==='payment'){
    if(!record.allocations&&parent.dues.some(d=>d.paid>0))throw Error('هذا السداد القديم غير مرتبط بتوزيع موثق على الدفعات؛ لا يمكن حذفه تلقائيًا دون مراجعة الجدول.');
    for(const allocation of record.allocations||[]){const due=parent.dues.find(d=>d.id===allocation.dueId);if(due)due.paid=round(due.paid-allocation.amount);}
  }
  array.splice(index,1);
  if(contractChildren[key.kind])validateContract(parent);
  if(key.kind==='receipt')validateClaim(parent);
  if(entry.parentBefore)entry.parentAfter=JSON.stringify(parent);
  data.trash.unshift(entry);
  return entry;
}
// Work on a copy, so failed dependency/financial checks never partially delete data.
export function deleteRecord(data,key){prepareRecords(data);const copy=structuredClone(data);const entry=deletionDraft(copy,key);Object.assign(data,copy);return entry;}
export function restoreRecord(data,trashId){
  const copy=structuredClone(data),index=copy.trash.findIndex(e=>e.id===trashId),entry=copy.trash[index];
  if(!entry)throw Error('السجل غير متاح.');
  const {key}=entry;let array,parent;
  if(top[key.kind])array=copy[top[key.kind]];
  else if(projectChildren[key.kind]){parent=copy.projects.find(p=>p.id===key.parentId);array=parent?.[projectChildren[key.kind]];}
  else if(contractChildren[key.kind]){parent=copy.contracts.find(c=>c.id===key.parentId);array=parent?.[contractChildren[key.kind]];}
  else if(key.kind==='receipt'){parent=copy.claims.find(c=>c.id===key.parentId);array=parent?.receipts;}
  if(!array)throw Error('استعد المشروع أو العقد المرتبط أولاً.');
  if(array.some(r=>r.id===key.id))throw Error('السجل موجود بالفعل.');
  if(entry.parentBefore){
    if(JSON.stringify(parent)!==entry.parentAfter)throw Error('تغيّر السجل المالي بعد الحذف. تعذّر الاسترجاع التلقائي لحماية الحركات الأحدث.');
    Object.assign(parent,entry.parentBefore);
  }else{
    if(key.kind==='building'&&array.some(b=>b.name===entry.record.name))throw Error('اسم المبنى موجود بالفعل.');
    if(key.kind==='project')for(const field of Object.keys(entry.related))if(entry.related[field].some(r=>(copy[field]||=[]).some(current=>current.id===r.id)))throw Error('يوجد تعارض مع سجل مرتبط.');
    if(key.kind==='contract')validateContract(entry.record);
    if(key.kind==='claim')validateClaim(entry.record);
    array.splice(Math.min(entry.index,array.length),0,entry.record);
    if(key.kind==='project')for(const field of Object.keys(entry.related))copy[field].push(...entry.related[field]);
    if(key.kind==='phase')for(const note of parent.notes)if(entry.noteIds?.includes(note.id)&&!note.phaseId)note.phaseId=key.id;
  }
  copy.trash.splice(index,1);Object.assign(data,copy);return key;
}
export function noteImages(note){return (Array.isArray(note.images)?note.images:note.image?[note.image]:[]).filter(src=>typeof src==='string'&&(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src)||/^storage:[0-9a-f-]{36}\/photos\/[\w.\-]+$/.test(src)));}
export function validateNote(data,values,images){
  const project=data.projects.find(p=>p.id===values.projectId);if(!project)throw Error('اختر مشروعًا متاحًا.');
  if(values.phaseId&&!project.phases.some(ph=>ph.id===values.phaseId))throw Error('المرحلة لا تتبع المشروع المحدد.');
  if(images.length>6)throw Error('الحد الأقصى 6 صور لكل تحديث.');
  return project;
}
