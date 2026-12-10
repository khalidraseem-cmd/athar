import {drawingStorage as defaultStorage} from './drawing-storage.mjs';
import {t} from './preferences.mjs';
import {createDrawingViewer} from './drawing-viewer.mjs';
export const validateDrawing=file=>{
  if(!/\.(pdf|png|jpe?g|webp|dwg)$/i.test(file.name))throw Error('الملفات المتاحة: PDF وPNG وJPG وWEBP وDWG.');
  if(!file.size||file.size>20*1024*1024)throw Error('حجم كل مخطط يجب ألا يتجاوز 20 ميجابايت.');
};
export function createDrawings(api){
  const storage=api.storage||defaultStorage;
  const openDrawing=createDrawingViewer(api);
  const localInput=document.createElement('input');localInput.type='file';localInput.accept='.pdf,.png,.jpg,.jpeg,.webp,.dwg';localInput.hidden=true;localInput.id='local-drawing-input';document.body.append(localInput);
  localInput.addEventListener('change',async()=>{
    const file=localInput.files?.[0];localInput.value='';if(!file)return;
    try{validateDrawing(file);await openDrawing(file,()=>Promise.resolve(file));}catch(e){api.toast(e.message);}
  });
  const input=()=>'<label class="field full">ملفات المخططات<input name="drawings" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.dwg" multiple><small>حتى 3 ملفات في المرة، و20 ميجابايت للملف. تُربط الملفات بإصدار المخطط الحالي.</small></label>';
  async function collect(form){
    const files=[...(form.querySelector('[name=drawings]')?.files||[])];
    if(files.length>3)throw Error('اختر 3 ملفات بحد أقصى في المرة الواحدة.');
    files.forEach(validateDrawing);const added=[];
    try{for(const file of files)added.push(await storage.put(file));return added;}
    catch(e){await Promise.allSettled(added.map(f=>storage.remove(f)));throw e;}
  }
  function files(design){
    return `<section class="drawing-files"><h3>ملفات المخططات</h3>${(design.attachments||[]).map(f=>`<div class="drawing-file"><div><strong>${api.userText(f.name)}</strong><small>${Math.round(f.size/1024)} KB · الإصدار ${f.revision||1}</small></div><div class="actions"><button class="btn small" data-drawing="open" data-design="${api.esc(design.id)}" data-file="${api.esc(f.id)}">عرض المخطط</button>${api.can('design')?`<button class="btn small danger" data-drawing="remove" data-design="${api.esc(design.id)}" data-file="${api.esc(f.id)}">حذف المرفق</button>`:''}</div></div>`).join('')||'<p class="muted small">لم تُرفق ملفات بعد.</p>'}${api.can('design')?`<button class="btn" data-drawing="upload" data-design="${api.esc(design.id)}">إرفاق ملفات لهذا الإصدار</button>`:''}</section>`;
  }
  function dialog(title,html){let d=document.querySelector('#drawing-dialog');if(!d){d=document.createElement('dialog');d.id='drawing-dialog';document.body.append(d);}d.innerHTML=`<div class="modal-header"><h2>${title}</h2><button class="btn" data-drawing="close">إغلاق</button></div><div class="modal-content">${html}</div>`;if(!d.open)d.showModal();return d;}
  document.addEventListener('click',async event=>{
    const button=event.target.closest('[data-drawing]');if(!button)return;
    if(button.dataset.drawing==='local'){localInput.click();return;}
    if(button.dataset.drawing==='close'){document.querySelector('#drawing-dialog')?.close();return;}
    let design=api.data().designs.find(d=>d.id===button.dataset.design&&api.visibleProjects().some(p=>p.id===d.projectId));if(!design)return;
    const saveDesign=(text,fn)=>api.transact(text,()=>{design=api.data().designs.find(d=>d.id===button.dataset.design);if(!design)throw Error('السجل غير متاح.');fn();});
    const action=button.dataset.drawing,file=design.attachments?.find(f=>f.id===button.dataset.file);
    try{
      if(action==='upload'&&api.can('design')){
        const d=dialog('إرفاق ملفات المخططات',`<form id="drawing-files-form">${input()}<p class="form-error" role="alert"></p><button class="btn primary" type="submit">رفع وحفظ الملفات</button></form>`);
        d.querySelector('form').onsubmit=async e=>{
          e.preventDefault();const submit=e.target.querySelector('[type=submit]');submit.disabled=true;let added=[];
          try{added=await collect(e.target);if(!added.length)throw Error('اختر ملفًا أولًا.');await saveDesign('إرفاق ملفات مخطط',()=>{design.attachments??=[];design.attachments.push(...added.map(f=>({...f,revision:design.revision})));});d.close();api.refresh();api.showDesignDetail(design.id);api.toast('تم حفظ ملفات المخططات.');}
          catch(err){await Promise.allSettled(added.map(f=>storage.remove(f)));e.target.querySelector('.form-error').textContent=t(err.message);}
          finally{submit.disabled=false;}
        };
      }
      if(action==='remove'&&file&&api.can('design')){
        const d=dialog('حذف المرفق',`<p>سيُنقل المرفق إلى المحذوفات ويمكن استرجاعه.</p><button class="btn danger" id="confirm-remove-drawing">تأكيد الحذف</button>`);
        d.querySelector('#confirm-remove-drawing').onclick=async()=>{try{await saveDesign('حذف مرفق مخطط',()=>{design.removedAttachments??=[];design.removedAttachments.push(file);design.attachments=design.attachments.filter(f=>f.id!==file.id);});d.close();api.refresh();api.showDesignDetail(design.id);}catch(e){api.toast(e.message);}};
      }
      if(action==='open'&&file){
        const pins=(api.data().tasks||[]).filter(x=>x.pin?.designId===design.id&&x.pin?.fileId===file.id).map(x=>({...x.pin,label:x.title,done:x.status==='منجزة'}));
        await openDrawing(file,()=>storage.get(file),{pins,onPin:api.addPin&&api.can('execution')?p=>api.addPin({...p,designId:design.id,fileId:file.id,projectId:design.projectId}):null});
      }
      if(action==='restore'&&api.can('design')){
        await saveDesign('استرجاع مرفقات المخطط',()=>{design.attachments??=[];design.attachments.push(...(design.removedAttachments||[]));design.removedAttachments=[];});api.refresh();api.showDesignDetail(design.id);
      }
    }catch(e){api.toast(e.message||'تعذّر فتح الملف.');}
  });
  async function backup(data){
    const copy=structuredClone(data),all=[...copy.designs,...(copy.trash||[]).flatMap(entry=>entry.key.kind==='design'?[entry.record]:entry.related?.designs||[])];
    copy.drawingFiles={};
    for(const design of all)for(const file of [...(design.attachments||[]),...(design.removedAttachments||[])]){
      if(copy.drawingFiles[file.id])continue;
      const blob=await storage.get(file);copy.drawingFiles[file.id]=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});
    }
    return copy;
  }
  async function purge(entry){
    const designs=entry?.key?.kind==='design'?[entry.record]:entry?.related?.designs||[];
    const files=designs.flatMap(d=>[...(d.attachments||[]),...(d.removedAttachments||[])]);
    const results=await Promise.allSettled(files.map(file=>storage.remove(file)));
    if(results.some(r=>r.status==='rejected'))throw Error('حُذف السجل، لكن تعذّر حذف بعض الملفات من التخزين. تواصل مع المسؤول لإكمال حذفها.');
  }
  return {card:design=>'<div class="drawing-open-actions">'+(design.attachments||[]).map(f=>`<button class="btn small" data-drawing="open" data-design="${api.esc(design.id)}" data-file="${api.esc(f.id)}"><span>فتح</span> ${api.userText(f.name)}</button>`).join('')+'</div>',input,collect,backup,purge,cleanup:files=>Promise.allSettled(files.map(f=>storage.remove(f))),files:design=>files(design)+(design.removedAttachments?.length?`<button class="btn small" data-drawing="restore" data-design="${api.esc(design.id)}">استرجاع المرفقات المحذوفة (${design.removedAttachments.length})</button>`:'')};
}
