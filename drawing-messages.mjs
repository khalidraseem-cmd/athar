export const drawingMessages=Object.fromEntries(`
إغلاق|Close
عرض ملف من الجهاز|View a local file
افتح PDF أو صورة أو DWG للمعاينة. لإضافة الملف إلى المشروع، استخدم إضافة مخطط.|Preview a PDF, image or DWG. To attach the file to a project, use Add drawing.
عرض المخطط|View drawing
فتح|Open
تنزيل الأصل|Download original
حفظ أو فتح بتطبيق آخر|Save or open in another app
أدوات عرض المخطط|Drawing viewer tools
تصغير|Zoom out
تكبير|Zoom in
ملاءمة الشاشة|Fit to screen
تدوير|Rotate
الصفحة السابقة|Previous page
الصفحة التالية|Next page
الصفحة|Page
رقم الصفحة|Page number
مساحة المخطط|Drawing viewport
جارٍ فتح المخطط…|Opening drawing…
جارٍ عرض المخطط…|Rendering drawing…
المخطط جاهز.|Drawing ready.
تم عرض معاينة DWG.|DWG preview ready.
تعذّر عرض المخطط. يمكنك تنزيل الأصل أو إرفاق نسخة PDF.|Could not display the drawing. Download the original or attach a PDF copy.
تعذّر حفظ الملف. حاول مرة أخرى.|Could not save the file. Please try again.
اسحب للتحريك، واستخدم أدوات التكبير لقراءة التفاصيل.|Drag to pan and use zoom controls to read details.
تراخيص العارض|Viewer licenses
كلمة مرور الملف|File password
فتح الملف|Open file
كلمة المرور غير صحيحة. حاول مرة أخرى.|Incorrect password. Please try again.
هذا الملف محمي بكلمة مرور.|This file is password protected.
جارٍ تجهيز معاينة DWG على جهازك…|Preparing the DWG preview on your device…
معاينة DWG ثنائية الأبعاد لمساحة النموذج. قد لا تظهر بعض العناصر والخطوط والمراجع الخارجية؛ راجع PDF المعتمد أو افتح الأصل في AutoCAD للتفاصيل الكاملة.|2D DWG model-space preview. Some entities, fonts and external references may be missing; check the approved PDF or open the original in AutoCAD for full detail.
تعذّرت معاينة DWG. نزّل الأصل لفتحه في AutoCAD، أو أرفق نسخة PDF للعرض الكامل.|DWG preview failed. Download the original for AutoCAD, or attach a PDF for a complete view.
الملف غير موجود على هذا الجهاز أو تعذّر تحميله. أعد إرفاقه من قسم المخططات.|The file is missing on this device or could not be loaded. Attach it again in Drawings.
`.trim().split('\n').map(line=>{const split=line.indexOf('|');return [line.slice(0,split),line.slice(split+1)];}));
