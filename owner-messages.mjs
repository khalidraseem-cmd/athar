export const ownerMessages=Object.fromEntries(`
المشروع المخصص|Assigned project
اختر مشروعًا واحدًا|Choose one project
غير مرتبط بمشروع|No project assigned
مشروعك|Your project
لم يُحدد لك مشروع بعد|No project has been assigned to you
يرجى مراجعة مدير الشركة لتحديد مشروعك.|Ask the company administrator to assign your project.
يجب تحديد مشروع واحد للمالك.|An owner must be assigned to exactly one project.
اختر دورًا صحيحًا.|Choose a valid role.
يرى المالك مشروعه المحدد فقط، بما فيه التنفيذ والمخططات والصور.|Owners see only their assigned project, including progress, drawings and photos.
اختر المالك للمعاينة|Choose an owner to preview
اختر مالكًا|Choose an owner
عرض مشروع المالك|View the owner's project
أضف مالكًا وحدد مشروعه من الفريق والصلاحيات أولاً.|First add an owner and assign a project in Team & permissions.
العودة إلى الإدارة التجريبية|Return to demo administration
مشروع واحد لكل مالك؛ يحدد مدير الشركة المشروع من بيانات العضو.|One project per owner. The company administrator assigns it in the member details.
تبديل الدور هنا معاينة لتجربة الاستخدام فقط.|Role switching here only previews the user experience.
عرض كمالك|Preview as owner
اختر مالكًا مسجلاً.|Choose a registered owner.
عضو الفريق|Team member
`.trim().split('\n').map(line=>{const i=line.indexOf('|');return [line.slice(0,i),line.slice(i+1)];}));
