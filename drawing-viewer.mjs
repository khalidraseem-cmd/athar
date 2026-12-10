import {t} from './preferences.mjs';
import {drawingKind,clampZoom,canvasSize,pageNumber} from './drawing-viewer-utils.mjs';

// In Capacitor and the installed web app, assets resolve from the app's own origin.
const asset=path=>new URL(`./vendor/${path}`,import.meta.url).href;
let current;
const button=(action,label)=>`<button type="button" class="btn small" data-viewer="${action}">${label}</button>`;

export function createDrawingViewer({esc,userText,openBlob}){
  return async function open(file,load,opts={}){
    current?.close();
    const origin=document.activeElement;
    const kind=drawingKind(file.name),dialog=document.createElement('dialog');
    dialog.id='drawing-viewer';dialog.setAttribute('aria-labelledby','drawing-viewer-title');
    dialog.innerHTML=`<header class="drawing-viewer-header"><div><h2 id="drawing-viewer-title">عرض المخطط</h2><p>${userText(file.name)}</p></div><div class="actions">${button('download',openBlob?'حفظ أو فتح بتطبيق آخر':'تنزيل الأصل')}${button('close','إغلاق')}</div></header>
      <div class="drawing-viewer-toolbar" role="toolbar" aria-label="أدوات عرض المخطط"><div class="actions">${button('out','تصغير') }<output data-zoom dir="ltr" translate="no">100%</output>${button('in','تكبير')}${button('fit','ملاءمة الشاشة')}${button('rotate','تدوير')}${opts.onPin?`<button type="button" class="btn small pin-toggle" data-viewer="pin" aria-pressed="false">📍 ملاحظة على المخطط</button>`:''}</div>
      <div class="actions" data-pages ${kind==='pdf'?'':'hidden'}>${button('prev','الصفحة السابقة')}<label>الصفحة <input data-page type="number" min="1" value="1" aria-label="رقم الصفحة"></label><span>/ <b data-total translate="no">—</b></span>${button('next','الصفحة التالية')}</div></div>
      ${kind==='dwg'?'<p class="drawing-viewer-note">معاينة DWG ثنائية الأبعاد لمساحة النموذج. قد لا تظهر بعض العناصر والخطوط والمراجع الخارجية؛ راجع PDF المعتمد أو افتح الأصل في AutoCAD للتفاصيل الكاملة.</p>':''}
      <div class="drawing-viewer-stage" tabindex="0" aria-label="مساحة المخطط"><div class="drawing-viewer-surface"><canvas hidden role="img" aria-label="معاينة المخطط"></canvas></div></div>
      <div class="drawing-viewer-status" role="status" aria-live="polite">جارٍ فتح المخطط…</div><form class="drawing-password" hidden><label>كلمة مرور الملف<input type="password" autocomplete="off" required></label><button class="btn primary" type="submit">فتح الملف</button></form>
      <footer class="drawing-viewer-footer"><span>اسحب للتحريك، واستخدم أدوات التكبير لقراءة التفاصيل.</span><a href="${asset('NOTICE.txt')}" target="_blank" rel="noopener">تراخيص العارض</a></footer>`;
    document.body.append(dialog);dialog.showModal();
    const stage=dialog.querySelector('.drawing-viewer-stage'),canvas=dialog.querySelector('canvas'),status=dialog.querySelector('[role=status]'),toolbar=dialog.querySelector('[role=toolbar]'),pageInput=dialog.querySelector('[data-page]');
    const state={pinMode:false,closed:false,blob:null,pdf:null,task:null,render:null,worker:null,timer:null,image:null,urls:[],page:1,zoom:1,rotation:0,busy:false,pending:false};
    current=dialog;
    const say=message=>{status.textContent=t(message);};
    const controls=()=>{
      for(const b of toolbar.querySelectorAll('button,input'))b.disabled=!state.pdf&&!state.image;
      dialog.querySelector('[data-viewer=download]').disabled=!state.blob;
      dialog.querySelector('[data-viewer=prev]').disabled=!state.pdf||state.page<=1;
      dialog.querySelector('[data-viewer=next]').disabled=!state.pdf||state.page>=state.pdf.numPages;
      dialog.querySelector('[data-viewer=out]').disabled=(!state.pdf&&!state.image)||state.zoom<=.25;
      dialog.querySelector('[data-viewer=in]').disabled=(!state.pdf&&!state.image)||state.zoom>=6;
      dialog.querySelector('[data-zoom]').textContent=Math.round(state.zoom*100)+'%';
      pageInput.value=state.page;
    };
    controls();
    const objectUrl=blob=>{const url=URL.createObjectURL(blob);state.urls.push(url);return url;};
    async function render(){
      if(state.closed||(!state.pdf&&!state.image))return;
      state.pending=true;
      if(state.busy){state.render?.cancel();return;}
      state.busy=true;
      while(state.pending&&!state.closed){
        state.pending=false;say('جارٍ عرض المخطط…');
        const {page,zoom,rotation}=state;
        try{
          let pdfPage,base;
          if(state.pdf){pdfPage=await state.pdf.getPage(page);base=pdfPage.getViewport({scale:1,rotation:(pdfPage.rotate+rotation)%360});}
          else base={width:rotation%180?state.image.naturalHeight:state.image.naturalWidth,height:rotation%180?state.image.naturalWidth:state.image.naturalHeight};
          if(state.closed)break;
          const fit=Math.min(Math.max(1,stage.clientWidth-40)/base.width,Math.max(1,stage.clientHeight-40)/base.height);
          const scale=fit*zoom,width=base.width*scale,height=base.height*scale,size=canvasSize(width,height,window.devicePixelRatio||1);
          canvas.width=size.width;canvas.height=size.height;canvas.style.width=width+'px';canvas.style.height=height+'px';canvas.hidden=false;
          const context=canvas.getContext('2d');
          if(pdfPage){
            state.render=pdfPage.render({canvasContext:context,viewport:pdfPage.getViewport({scale,rotation:(pdfPage.rotate+rotation)%360}),transform:[size.ratio,0,0,size.ratio,0,0],background:'#ffffff'});
            await state.render.promise;
          }else{
            context.fillStyle=kind==='dwg'?'#101820':'#ffffff';context.fillRect(0,0,canvas.width,canvas.height);
            context.translate(canvas.width/2,canvas.height/2);context.rotate(rotation*Math.PI/180);
            context.scale(size.ratio*scale,size.ratio*scale);context.drawImage(state.image,-state.image.naturalWidth/2,-state.image.naturalHeight/2);
          }
          if(!state.closed&&!state.pending){say(state.pinMode?'اضغط على مكان الملاحظة في المخطط.':kind==='dwg'?'تم عرض معاينة DWG.':'المخطط جاهز.');canvas.dataset.rendered=String(page);drawPins();}
        }catch(e){if(!state.closed&&e.name!=='RenderingCancelledException')say('تعذّر عرض المخطط. يمكنك تنزيل الأصل أو إرفاق نسخة PDF.');}
        finally{state.render=null;}
      }
      state.busy=false;controls();
    }
    function drawPins(){
      const surface=canvas.parentElement;surface.querySelectorAll('.drawing-pin').forEach(n=>n.remove());
      if(state.rotation||!opts.pins?.length)return;
      opts.pins.filter(p=>(p.page||1)===state.page).forEach((p,i)=>{const el=document.createElement('span');el.className='drawing-pin'+(p.done?' done':'');el.textContent=String(i+1);el.title=p.label||'';el.style.left=(canvas.offsetLeft+p.x*canvas.offsetWidth)+'px';el.style.top=(canvas.offsetTop+p.y*canvas.offsetHeight)+'px';surface.append(el);});
    }
    function cleanup(){
      if(state.closed)return;state.closed=true;observer.disconnect();window.removeEventListener('hashchange',close);
      clearTimeout(state.timer);state.worker?.terminate();state.rejectDwg?.(Error('Viewer closed'));state.render?.cancel();state.task?.destroy().catch(()=>{});
      state.urls.forEach(url=>URL.revokeObjectURL(url));state.image=null;canvas.width=canvas.height=1;dialog.remove();
      if(current===dialog)current=null;if(origin?.isConnected)origin.focus();
    }
    const close=()=>dialog.close();
    dialog.addEventListener('close',cleanup,{once:true});window.addEventListener('hashchange',close);
    const observer=new ResizeObserver(()=>{if(state.pdf||state.image)render();});observer.observe(stage);
    dialog.addEventListener('click',async event=>{
      const action=event.target.closest('[data-viewer]')?.dataset.viewer;if(!action)return;
      if(action==='close'){dialog.close();return;}
      if(action==='download'&&state.blob){
        try{if(openBlob)await openBlob(state.blob,file);else {const a=document.createElement('a');a.href=objectUrl(state.blob);a.download=file.name;a.click();}}
        catch{say('تعذّر حفظ الملف. حاول مرة أخرى.');}return;
      }
      if(!state.pdf&&!state.image)return;
      if(action==='pin'){state.pinMode=!state.pinMode;dialog.querySelector('[data-viewer=pin]').setAttribute('aria-pressed',String(state.pinMode));stage.classList.toggle('pin-mode',state.pinMode);say(state.pinMode?(state.rotation?'أعد المخطط لوضعه الأصلي (بدون تدوير) لإضافة ملاحظة.':'اضغط على مكان الملاحظة في المخطط.'):'المخطط جاهز.');return;}
      if(action==='in')state.zoom=clampZoom(state.zoom*1.25);
      if(action==='out')state.zoom=clampZoom(state.zoom/1.25);
      if(action==='fit'){state.zoom=1;stage.scrollTo(0,0);}
      if(action==='rotate')state.rotation=(state.rotation+90)%360;
      if(action==='prev')state.page=pageNumber(state.page-1,state.pdf.numPages);
      if(action==='next')state.page=pageNumber(state.page+1,state.pdf.numPages);
      controls();render();
    });
    pageInput.addEventListener('change',()=>{if(state.pdf){state.page=pageNumber(pageInput.value,state.pdf.numPages);controls();render();}});
    let drag;
    stage.addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse'||event.button!==0)return;drag={x:event.clientX,y:event.clientY,left:stage.scrollLeft,top:stage.scrollTop};stage.setPointerCapture(event.pointerId);});
    stage.addEventListener('pointermove',event=>{if(drag){stage.scrollLeft=drag.left+drag.x-event.clientX;stage.scrollTop=drag.top+drag.y-event.clientY;}});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,e=>{if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)stage.dataset.dragged='1';drag=null;});
    canvas.addEventListener('click',event=>{
      if(stage.dataset.dragged){delete stage.dataset.dragged;return;}
      if(!state.pinMode||!opts.onPin||state.rotation)return;
      const r=canvas.getBoundingClientRect(),x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;
      if(x<0||x>1||y<0||y>1)return;
      dialog.close();opts.onPin({x:Math.round(x*10000)/10000,y:Math.round(y*10000)/10000,page:state.page});
    });
    stage.addEventListener('keydown',event=>{if(['+','=','-','0'].includes(event.key)){event.preventDefault();state.zoom=event.key==='0'?1:clampZoom(state.zoom*(event.key==='-'?.8:1.25));controls();render();}});
    async function loadImage(blob){
      const image=new Image();image.src=objectUrl(blob);await image.decode();if(state.closed)return;
      if(!image.naturalWidth||!image.naturalHeight)throw Error('Invalid dimensions');state.image=image;controls();await render();
    }
    try{
      state.blob=await load();if(state.closed)return;controls();
      if(kind==='pdf'){
        const pdfModule=asset('pdf/pdf.mjs');
        const pdfjs=await import(/* @vite-ignore */ pdfModule);if(state.closed)return;
        pdfjs.GlobalWorkerOptions.workerSrc=asset('pdf/pdf.worker.mjs');
        const bytes=new Uint8Array(await state.blob.arrayBuffer());if(state.closed)return;
        state.task=pdfjs.getDocument({data:bytes,cMapUrl:asset('pdf/cmaps/'),cMapPacked:true,standardFontDataUrl:asset('pdf/standard_fonts/'),wasmUrl:asset('pdf/wasm/'),iccUrl:asset('pdf/iccs/'),isEvalSupported:false,enableXfa:false,stopAtErrors:true});
        state.task.onPassword=(update,reason)=>{
          if(state.closed)return;const form=dialog.querySelector('.drawing-password');form.hidden=false;
          say(reason===2?'كلمة المرور غير صحيحة. حاول مرة أخرى.':'هذا الملف محمي بكلمة مرور.');
          const input=form.querySelector('input');input.value='';input.focus();
          form.onsubmit=event=>{event.preventDefault();const password=input.value;input.value='';form.hidden=true;say('جارٍ فتح المخطط…');update(password);};
        };
        state.pdf=await state.task.promise;if(state.closed)return;
        dialog.querySelector('[data-total]').textContent=state.pdf.numPages;pageInput.max=state.pdf.numPages;controls();await render();
      }else if(kind==='image'){await loadImage(state.blob);}
      else if(kind==='dwg'){
        say('جارٍ تجهيز معاينة DWG على جهازك…');
        const bytes=await state.blob.arrayBuffer();if(state.closed)return;
        const result=await new Promise((resolve,reject)=>{
          state.rejectDwg=reject;
          state.worker=new Worker(asset('dwg/worker.mjs'),{type:'module'});
          state.timer=setTimeout(()=>{state.worker?.terminate();reject(Error('DWG timeout'));},45000);
          state.worker.onmessage=({data})=>{state.rejectDwg=null;clearTimeout(state.timer);state.worker.terminate();data.error?reject(Error(data.error)):resolve(data);};
          state.worker.onerror=()=>{clearTimeout(state.timer);state.worker.terminate();reject(Error('DWG worker failed'));};
          state.worker.postMessage(bytes,[bytes]);
        });
        if(state.closed)return;
        // Display generated SVG only as an image, never as active HTML. Restrict to geometry and local references.
        const xml=new DOMParser().parseFromString(result.svg,'image/svg+xml'),root=xml.documentElement;
        if(root.localName!=='svg'||xml.querySelector('parsererror'))throw Error('Invalid preview');
        const allowed=new Set(['svg','g','defs','path','line','polyline','polygon','circle','ellipse','rect','text','tspan','use','clipPath']);
        for(const el of [...root.querySelectorAll('*')]){
          if(!allowed.has(el.localName)){el.remove();continue;}
          for(const attr of [...el.attributes])if(/^on/i.test(attr.name)||(/href$/i.test(attr.name)&&!attr.value.startsWith('#'))||/url\s*\(\s*['"]?(?!#)/i.test(attr.value)||attr.name==='style')el.removeAttribute(attr.name);
          for(const color of ['stroke','fill'])if(/^(#000000|#000|black)$/i.test(el.getAttribute(color)||''))el.setAttribute(color,'#d7e0e8');
        }
        const bounds=(root.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);
        if(bounds.length!==4||bounds.some(n=>!Number.isFinite(n))||bounds[2]<0||bounds[3]<0||(!bounds[2]&&!bounds[3]))throw Error('Empty drawing');
        const padding=Math.max(bounds[2],bounds[3])*.025||1;root.setAttribute('viewBox',`${bounds[0]-padding} ${bounds[1]-padding} ${bounds[2]+2*padding} ${bounds[3]+2*padding}`);
        const width=bounds[2]+2*padding,height=bounds[3]+2*padding,unit=2048/Math.max(width,height);
        root.setAttribute('width',String(width*unit));root.setAttribute('height',String(height*unit));
        await loadImage(new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml'}));
      }else throw Error('Unsupported file');
    }catch{
      if(!state.closed){controls();say(state.blob?(kind==='dwg'?'تعذّرت معاينة DWG. نزّل الأصل لفتحه في AutoCAD، أو أرفق نسخة PDF للعرض الكامل.':'تعذّر عرض المخطط. يمكنك تنزيل الأصل أو إرفاق نسخة PDF.'):'الملف غير موجود على هذا الجهاز أو تعذّر تحميله. أعد إرفاقه من قسم المخططات.');}
    }
  };
}
