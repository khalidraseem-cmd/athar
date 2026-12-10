export const editorMessages=Object.fromEntries(`
أثر|Athar
تطبيق أثر|Athar app
ثبّت أثر على الموبايل أو الكمبيوتر من هذا الرابط.|Install Athar on your phone or computer from this link.
تعديل|Edit
حذف|Delete
مبنى|Building
مخطط|Drawing
تحديث موقع|Site update
عقد|Contract
مستخلص|Payment claim
عضو فريق|Team member
دفعة مجدولة|Scheduled payment
السجل غير متاح.|Record unavailable.
القيمة لا تكفي للسداد المسجل والدفعات المجدولة. عدّل جدول الدفعات أولاً.|The value cannot cover recorded payments and scheduled installments. Adjust the payment schedule first.
مبلغ الدفعة لا يمكن أن يقل عن المسدد منها.|The installment amount cannot be less than the amount already paid.
قيمة المستخلص لا يمكن أن تقل عن التحصيل المسجل.|The claim value cannot be less than recorded receipts.
انقل المراحل المرتبطة إلى مبنى آخر قبل حذف المبنى.|Move the linked phases to another building before deleting this building.
هذا السداد القديم غير مرتبط بتوزيع موثق على الدفعات؛ لا يمكن حذفه تلقائيًا دون مراجعة الجدول.|This legacy payment has no recorded installment allocations. It cannot be deleted automatically without reviewing the schedule.
استعد المشروع أو العقد المرتبط أولاً.|Restore the related project or contract first.
السجل موجود بالفعل.|The record already exists.
تغيّر السجل المالي بعد الحذف. تعذّر الاسترجاع التلقائي لحماية الحركات الأحدث.|This financial record changed after deletion. Automatic restore is blocked to protect newer transactions.
يوجد تعارض مع سجل مرتبط.|A related record conflicts with this restore.
المرحلة لا تتبع المشروع المحدد.|The phase does not belong to the selected project.
الحد الأقصى 6 صور لكل تحديث.|Each update can contain up to 6 photos.
مرحلة التنفيذ|Construction phase
تحديث عام للمشروع|General project update
عرض الصورة|View photo
صور التنفيذ|Progress photos
صور الموقف التنفيذي|Construction progress photos
إضافة صور وتحديث|Add photos & update
لا توجد تحديثات لهذه المرحلة بعد.|No updates for this phase yet.
صورة محفوظة|Saved photo
الاحتفاظ بالصورة|Keep photo
تعديل تحديث الموقع|Edit site update
أزل علامة الاحتفاظ لحذف الصورة عند الحفظ.|Uncheck Keep photo to remove it when you save.
صور التنفيذ (اختياري)|Progress photos (optional)
حتى 6 صور لكل تحديث، بحد أقصى 5 ميجابايت للصورة. تُضغط الصور وتُحفظ على هذا الجهاز فقط.|Up to 6 photos per update, 5 MB per photo. Photos are compressed and saved on this device only.
لا يمكن تخفيض القيمة عن السداد المسجل والدفعات المجدولة.|The value cannot be reduced below recorded payments and scheduled installments.
المرجع / ملاحظة|Reference / note
لتغيير المبلغ احذف الحركة وأعد تسجيلها بالقيمة الصحيحة.|To change the amount, delete this transaction and record it again with the correct value.
تعديل السجل|Edit record
سيُنقل السجل إلى المحذوفات ويمكن استرجاعه لاحقًا.|The record will move to Deleted records and can be restored later.
سيُنقل المشروع مع مبانيه ومراحله وصوره، والعقود والمستخلصات والمخططات والمهام المرتبطة به.|The project will move with its buildings, phases, photos, and linked contracts, claims, drawings and tasks.
عقود|contracts
مستخلصات|claims
سيُنقل العقد مع إضافاته وجدول دفعاته وسجل سداده. ستتغير المؤشرات المالية المعروضة.|The contract will move with its variations, installments and payments. Financial totals will change.
سيُنقل المستخلص مع سجل تحصيله. ستتغير المؤشرات المالية المعروضة.|The claim will move with its receipt history. Financial totals will change.
سيُعاد حساب إنجاز المشروع. ستبقى صور وتحديثات المرحلة في يوميات المشروع كتحديثات عامة.|Project progress will be recalculated. The phase's photos and updates will stay in the project diary as general updates.
تأكيد الحذف|Confirm deletion
نقل إلى المحذوفات|Move to Deleted records
المحذوفات|Deleted records
حذف السجلات لا يزيلها نهائيًا حتى تختار الحذف النهائي. استرجع السجل الأب قبل السجلات التابعة له.|Records remain recoverable until permanently deleted. Restore the parent record before its children.
استرجاع|Restore
حذف نهائي|Delete permanently
لا توجد سجلات محذوفة.|No deleted records.
لا توجد سجلات.|No records.
صورة الموقف التنفيذي|Construction progress photo
إغلاق الصورة|Close photo
استرجاع سجل|Restored record
تم استرجاع السجل.|Record restored.
الحذف النهائي|Permanent deletion
سيُحذف هذا السجل وصوره من المحذوفات نهائيًا. لا يمكن التراجع عن هذه الخطوة.|This record and its photos will be permanently removed from Deleted records. This cannot be undone.
جارٍ تجهيز الصور…|Preparing photos…
معاينة الصورة|Photo preview
صورة جديدة|New photo
الصور جاهزة للحفظ.|Photos are ready to save.
انتظر حتى يكتمل تجهيز الصور.|Wait for the photos to finish processing.
تعديل سجل|Edited record
نقل سجل إلى المحذوفات|Moved record to Deleted records
حذف نهائي لسجل|Permanently deleted record
نُقل السجل إلى المحذوفات.|Record moved to Deleted records.
`.trim().split('\n').map(row=>{const i=row.indexOf('|');return [row.slice(0,i),row.slice(i+1)];}));
