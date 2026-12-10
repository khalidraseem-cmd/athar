let connection;
const db=()=>connection??=(new Promise((resolve,reject)=>{
  const request=indexedDB.open('nasaq-drawings-v1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('files');
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
}));
async function operation(mode,fn){
  const database=await db();
  return new Promise((resolve,reject)=>{
    const transaction=database.transaction('files',mode),request=fn(transaction.objectStore('files'));
    transaction.oncomplete=()=>resolve(request?.result);transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error||Error('Storage aborted'));
  });
}
export const drawingStorage={
  async put(file){const id=crypto.randomUUID();await operation('readwrite',store=>store.put(file,id));return {id,name:file.name,mime:file.type||'application/octet-stream',size:file.size,storage:'device'};},
  async get(file){const blob=await operation('readonly',store=>store.get(file.id));if(!blob)throw Error('الملف غير موجود على هذا الجهاز. أعد إرفاقه.');return blob;},
  async remove(file){await operation('readwrite',store=>store.delete(file.id));}
};
