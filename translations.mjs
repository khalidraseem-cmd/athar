import {profileMessages} from './profile-messages.mjs';
import {ownerMessages} from './owner-messages.mjs';
import {drawingMessages} from './drawing-messages.mjs';
import {insightMessages} from './insight-messages.mjs';
import {editorMessages} from './editor-messages.mjs';
import {atharMessages} from './athar-messages.mjs';
// UI copy only. Business records retain their original language and stored values.
export const messages = Object.fromEntries(`
إدارة مشاريع المقاولات|Construction Project Management
إدارة المشاريع|Project Management
من التصميم إلى التسليم|From design to handover
مساحة الشركة التجريبية|Demo company
مساحة العمل|Workspace
القائمة الرئيسية|Main navigation
كل مشروع، صورة أوضح.|Clarity for every project.
نموذج تفاعلي · النسخة الأولى|Interactive prototype · Version 1
بيانات تجريبية محفوظة على هذا المتصفح|Demo data stored in this browser
لوحة الشركة|Dashboard
المشاريع|Projects
التصميم والاعتمادات|Design & approvals
متابعة التنفيذ|Site progress
العقود والماليات|Contracts & finances
التقارير|Reports
الفريق والصلاحيات|Team & roles
إعدادات الشركة|Company settings
تفاصيل المشروع|Project details
فتح أو إغلاق القائمة|Toggle navigation
إغلاق القائمة|Close navigation
عرض التنبيهات|View alerts
أهلاً، أحمد|Hello, Ahmed
أ م|AM
تجربة دور مستخدم آخر|Preview another role
مدير الشركة|Company administrator
مدير المشروع|Project manager
مهندس الموقع|Site engineer
المالك|Owner
مساحة تجريبية|Demo workspace
تعذّر الوصول إلى الحفظ المحلي|Local storage is unavailable
التعديلات محفوظة في هذا المتصفح فقط|Changes are saved in this browser only
تجربة الصلاحيات|Preview roles
مخصصة لمراجعة تجربة الاستخدام|For reviewing the user experience
نموذج تفاعلي ببيانات تجريبية|Interactive prototype with demo data
الصفحة غير موجودة|Page not found
اختر صفحة من القائمة.|Choose a page from the menu.
انتقل إلى المحتوى|Skip to content
لا توجد سجلات مطابقة|No matching records
غيّر الفلاتر أو أضف أول سجل.|Change your filters or add the first record.
المشروع|Project
كل المشاريع|All projects
الحالة|Status
الإنجاز الفعلي|Actual progress
المخطط|Planned
موعد التسليم|Handover date
فتح المشروع|Open project
على المسار|On track
يحتاج متابعة|Needs attention
مكتمل|Complete
نسبة الإنجاز|Progress
مشاريعك، في صورة واحدة.|All your projects, at a glance.
تابع سير العمل، واعرف ما يحتاج انتباهك اليوم.|Track progress and see what needs your attention today.
تصدير ملخص|Export summary
مشروع جديد|New project
المشاريع الجارية|Active projects
مشاريع في مساحة العمل|projects in this workspace
متوسط الإنجاز|Average progress
متوسط نسب المشاريع بأوزان مراحلها|Average of weighted project progress
مستحق لنا على الملاك|Receivable from owners
المستخلصات الصادرة − المحصّل|Issued claims − receipts
التزامات متبقية علينا|Outstanding commitments
العقود والإضافات − المسدد|Contracts and variations − payments
بانتظار الاعتماد|Awaiting approval
مخططات تحتاج قرارًا|Drawings awaiting a decision
مشاريع تحتاج متابعة|Projects needing attention
تأخر أكثر من 10 نقاط عن المخطط|More than 10 points behind plan
نظرة على المشاريع|Project overview
من أول مخطط إلى آخر مرحلة|From the first drawing to the final phase
التحصيل والسداد|Receipts & payments
قيم تراكمية للمشاريع المحددة|Cumulative totals for selected projects
تحصيل من الملاك|Receipts from owners
سداد للمقاولين والموردين|Payments to contractors and suppliers
المحصّل|Received
المتبقي|Remaining
المسدّد|Paid
صافي حركة النقد المسجلة|Recorded net cash movement
المحصّل − المسدّد، لا يمثل الربح|Receipts − payments; this is not profit
تقدم التنفيذ|Construction progress
يحتاج انتباهك|Needs your attention
تنبيهات مفتوحة|open alerts
عرض الكل|View all
مراجعة|Review
كل الأمور تحت المتابعة|Everything is on track
لا توجد تنبيهات حالية.|No current alerts.
الدفعات القادمة والمتأخرة|Upcoming & overdue payments
عرض جميع الدفعات|View all payments
متأخرة|Overdue
دفعة قادمة|Upcoming payment
تستحق|Due
تسجيل سداد|Record payment
لا توجد دفعات معلقة|No pending payments
يمكنك جدولة دفعات من شاشة العقود.|Schedule payments from the contracts page.
الفعلي|Actual
مقابل المخطط|vs planned
دفعة متأخرة|Overdue payment
تفاصيل واضحة لكل مشروع، مهما كان حجمه.|Clear details for every project, whatever its size.
كل الحالات|All statuses
ابحث باسم المشروع أو المالك…|Search by project or owner…
البحث في المشاريع|Search projects
التسليم المتوقع|Expected handover
مبانٍ|buildings
مراحل|phases
المشروع غير متاح|Project unavailable
ارجع إلى المشاريع لاختيار مشروع متاح لدورك.|Return to Projects and choose one available to your role.
نظرة عامة|Overview
مراحل التنفيذ|Construction phases
التصميم|Design
يوميات الموقع|Site diary
تعديل المشروع|Edit project
الإنجاز بأوزان المراحل|Weighted phase progress
إضافة مرحلة|Add phase
مخططات المشروع|Project drawings
إضافة مخطط|Add drawing
سجل الموقع والصور|Site updates & photos
تحديث الموقع|Site update
تحديث ميداني|Field update
ابدأ يوميات المشروع|Start the project diary
أضف ملاحظات التقدم وصورة من الموقع.|Add progress notes and a site photo.
موقف التنفيذ|Progress overview
محسوب من أوزان المراحل|Calculated from phase weights
المباني والأدوار|Buildings & floors
إضافة مبنى|Add building
أدوار|floors
لم تُضف مبانٍ بعد|No buildings added yet
بيانات المشروع|Project information
البداية|Start
التسليم|Handover
قيمة عقد المالك|Owner contract value
قيمة عقد المالك منفصلة عن المستخلصات الصادرة وعقود المقاولين.|The owner contract value is separate from issued claims and contractor contracts.
مطلوب تعديل|Changes requested
معتمد|Approved
مراجعة المخطط|Review drawing
لا توجد مخططات|No drawings
كل إصدار موثّق، وكل قرار واضح.|Every revision recorded. Every decision clear.
الوزن|Weight
الانتهاء|Finish
تحديث المرحلة|Update phase
المخطط والفعلي، من أرض الموقع إلى لوحة الإدارة.|Planned and actual progress, from the site to your dashboard.
المرحلة|Phase
كل المراحل|All phases
عقود المقاولين والموردين|Contractor & supplier contracts
مستخلصات الملاك|Owner payment claims
جدول الدفعات|Payment schedule
اعرف ما لك، وما عليك، ومتى تستحق كل دفعة.|See what you are owed, what you owe, and when each payment is due.
مستخلص جديد|New payment claim
عقد جديد|New contract
المقاول / المورد|Contractor / supplier
جميع الأطراف|All parties
لنا · مستحقات الملاك|Receivables · Owners
المستخلصات الصادرة|Issued payment claims
المتبقي لنا|Receivable balance
علينا · المقاولون والموردون|Commitments · Contractors & suppliers
العقود والإضافات|Contracts & variations
المتبقي علينا|Outstanding balance
المشروع والنطاق|Project & scope
العقد والإضافات|Contract & variations
الإجراء|Action
يشمل إضافات|Includes variations
التفاصيل|Details
سداد|Pay
المستخلص|Payment claim
المشروع / المالك|Project / owner
القيمة|Value
الاستحقاق|Due date
محصّل|Received in full
متأخر|Overdue
بانتظار التحصيل|Awaiting receipt
السجل|History
تحصيل|Receive
المبالغ كما أُدخلت؛ لا تُحسب ضرائب أو استقطاعات تلقائيًا. المؤشرات تراكمية، وليست قائمة أرباح وخسائر.|Amounts are shown as entered. Taxes and deductions are not calculated automatically. Totals are cumulative, not a profit and loss statement.
الدفعة|Payment
المقاول / المشروع|Contractor / project
مبلغ الدفعة|Payment amount
مسدد منها|Paid to date
مجدولة|Scheduled
لا توجد دفعات مفتوحة|No open payments
جدول دفعة من تفاصيل العقد.|Schedule a payment from contract details.
كل شخص يعرف مسؤوليته داخل المشروع.|Clear responsibilities for everyone on the project.
دعوة تجريبية|Demo invitation
الدعوات والأدوار هنا محاكاة لتجربة الاستخدام؛ لا تُرسل رسائل، ولا تُنشأ حسابات أو صلاحيات أمنية حقيقية.|Invitations and roles simulate the experience. No emails are sent, and no real accounts or access permissions are created.
الموظف|Team member
البريد الإلكتروني|Email
الدور|Role
تعديل الدور|Edit role
استعرض المنصة من منظور الفريق|See the platform from your team's perspective
إدارة الشركة والمشاريع والماليات والفريق.|Manage the company, projects, finances and team.
إدارة المشاريع والعقود والاعتمادات والتقارير.|Manage projects, contracts, approvals and reports.
تحديث المراحل والملاحظات وإصدارات المخططات.|Update phases, notes and drawing revisions.
الاطلاع على مشروع مخصص ومراجعة اعتماداته.|View an assigned project and review its approvals.
تجربة هذا الدور|Preview this role
خصص مساحة العمل لتناسب طريقتك.|Make this workspace work for you.
بيانات الشركة|Company information
اسم الشركة|Company name
بريد الشركة|Company email
العملة|Currency
تغيير العملة يغيّر رمز العرض فقط، ولا يحوّل المبالغ بأسعار الصرف.|Changing currency changes the display symbol only. Amounts are not converted using exchange rates.
حفظ الإعدادات|Save settings
بيانات التجربة|Demo data
كل مساحة شركة لها بيانات تجريبية منفصلة في هذا المتصفح. لا توجد مزامنة بين الأجهزة أو قاعدة بيانات مشتركة.|Each company has separate demo data in this browser. There is no cross-device sync or shared database.
تنزيل نسخة JSON|Download JSON backup
إعادة ضبط المساحة الحالية|Reset current workspace
تحذف تعديلات التجربة في هذه الشركة فقط وتعيد البيانات النموذجية.|This removes demo changes for this company only and restores the sample data.
إعادة ضبط البيانات|Reset data
سجل النشاط التجريبي|Demo activity log
آخر 60 عملية محلية|Last 60 local actions
تقرير الموقف العام|Project status report
ملخص تنفيذي ومالي جاهز للمراجعة.|A progress and finance summary ready for review.
ملف CSV|CSV file
طباعة / حفظ PDF|Print / save PDF
تقرير ببيانات تجريبية|Report with demo data
العقود مع الملاك|Owner contracts
قيمة التعاقد، وليست التحصيل|Contract value, not receipts
المحصّل من الملاك|Received from owners
المقبوضات المسجلة|Recorded receipts
المسدّد للأطراف|Paid to contractors & suppliers
المدفوعات المسجلة|Recorded payments
صافي حركة النقد|Net cash movement
لا يمثل الربح|This is not profit
تقرير المشاريع|Project report
الموقف المالي لكل مشروع|Finances by project
المحصّل من المالك|Received from owner
الإنجاز مرجح بأوزان المراحل. التحصيل والسداد يمثلان السجلات المدخلة فقط؛ لا يشمل التقرير محاسبة عامة أو مخازن أو موارد بشرية.|Progress is weighted by phase. Receipts and payments reflect entered records only. This report does not include general accounting, inventory or HR.
حفظ|Save
إلغاء|Cancel
إغلاق النافذة|Close dialog
تعديل بيانات المشروع|Edit project information
اسم المشروع|Project name
اسم المالك / العميل|Owner / client name
نوع المشروع|Project type
تصميم|Design
عظم|Structural works
تشطيب|Finishing
تسليم مفتاح|Turnkey
المدينة والحي|City & district
تاريخ البداية|Start date
تاريخ التسليم|Handover date
يمكنك إضافة المباني والمراحل الموزونة من تفاصيل المشروع بعد الإنشاء.|After creating the project, add buildings and weighted phases in project details.
حفظ التعديلات|Save changes
إنشاء المشروع|Create project
تحديث مرحلة التنفيذ|Update construction phase
اسم المرحلة|Phase name
الإنجاز المخطط|Planned progress
وزن المرحلة النسبي|Relative phase weight
المسؤول|Assigned to
المبنى|Building
الدور / النطاق|Floor / scope
تاريخ الانتهاء|Finish date
ملاحظات التقدم|Progress notes
تُطبّع الأوزان نسبيًا عند حساب إنجاز المشروع؛ ليس مطلوبًا أن يكون مجموعها 100.|Weights are normalized when calculating project progress. They do not need to add up to 100.
حفظ تحديث المرحلة|Save phase update
أضف مشروعًا أولاً.|Add a project first.
عنوان المخطط|Drawing title
التخصص|Discipline
معماري|Architecture
إنشائي|Structural
كهرباء|Electrical
ميكانيكا|Mechanical
تصميم داخلي|Interior design
ملاحظات المراجعة|Review notes
تُحفظ بيانات المخطط وسجل إصداراته؛ إرفاق ملفات CAD وPDF خارج هذه النسخة.|Drawing information and revision history are saved. CAD and PDF attachments are not included in this prototype.
إضافة للمراجعة|Submit for review
الإصدار|Revision
لا توجد ملاحظات|No notes
اعتماد المخطط|Approve drawing
طلب تعديل|Request changes
إصدار جديد|New revision
سجل المراجعات|Review history
لم تُسجّل مراجعات بعد.|No reviews recorded yet.
تحديث من الموقع|Update from site
عنوان التحديث|Update title
تاريخ الزيارة|Visit date
نوع التحديث|Update type
تقدم أعمال|Work progress
ملاحظة جودة|Quality observation
عائق بالموقع|Site issue
استلام أعمال|Work acceptance
ماذا حدث في الموقع؟|What happened on site?
صورة من الموقع (اختياري)|Site photo (optional)
تُصغّر الصورة وتُحفظ محليًا مع التحديث. الحد الأقصى للملف 5 ميجابايت.|The image is resized and saved locally with the update. Maximum file size: 5 MB.
حفظ تحديث الموقع|Save site update
عقد مقاول / مورد|Contractor / supplier contract
اسم الطرف|Party name
نوع الطرف|Party type
مقاول|Contractor
مورد|Supplier
نطاق الأعمال|Scope of work
قيمة العقد|Contract value
تسجّل الدفعات والإضافات بعد إنشاء العقد لتبقى حركة السداد موثقة.|Record payments and variations after creating the contract to keep a clear payment history.
إنشاء العقد|Create contract
تفاصيل العقد|Contract details
قيمة العقد الأصلية|Original contract value
الأعمال الإضافية|Variations
أعمال إضافية|Add variation
جدولة دفعة|Schedule payment
الدفعات المجدولة|Scheduled payments
متبقٍ|remaining
لا توجد دفعات مجدولة.|No scheduled payments.
سجل السداد|Payment history
لا توجد مدفوعات.|No payments recorded.
الإضافات|Variations
مبلغ السداد|Amount paid
تاريخ السداد|Payment date
رقم التحويل / ملاحظة|Transfer reference / note
يمكن السداد جزئيًا. يُخصم السداد من الدفعة المختارة أو من أقدم الدفعات المجدولة أولاً.|Partial payments are supported. The payment is applied to the selected installment, or to the oldest scheduled installments first.
تسجيل السداد|Record payment
مستخلص على المالك|Owner payment claim
اسم / رقم المستخلص|Claim title / number
قيمة المستخلص|Claim amount
تاريخ الاستحقاق|Due date
إصدار المستخلص|Issue payment claim
تسجيل تحصيل من المالك|Record owner receipt
مبلغ التحصيل|Amount received
تاريخ التحصيل|Receipt date
مرجع التحصيل|Receipt reference
تسجيل التحصيل|Record receipt
تعديل عضو الفريق|Edit team member
الاسم|Name
هذه محاكاة؛ لن تُرسل دعوة بريدية.|This is a simulation. No invitation email will be sent.
حفظ الدور|Save role
حفظ الدعوة التجريبية|Save demo invitation
تجربة أدوار المستخدمين|Preview user roles
تبديل الدور يغيّر تجربة الواجهة فقط. في دور المالك يظهر أول مشروع تجريبي مخصص له.|Switching roles only changes the interface preview. The owner role sees the first assigned demo project.
الدور الحالي|Current role
عرض بهذا الدور|Preview this role
يمكنك العودة إلى مدير الشركة من صورة الحساب في أعلى الشاشة.|Return to the company administrator role using the profile icon at the top.
مساحة الحفظ المحلي ممتلئة. لم يُحفظ التغيير؛ جرّب صورة أصغر أو نزّل نسخة بيانات ثم أعد الضبط.|Local storage is full. The change was not saved. Try a smaller image or download a backup before resetting.
الشركة|Company
التاريخ|Date
النطاق|Scope
ملاحظة|Note
بيانات تجريبية محفوظة محليًا|Demo data stored locally
النوع|Type
عقود الأطراف والإضافات|Party contracts & variations
تم تنزيل التقرير.|Report downloaded.
حجم الصورة يتجاوز 5 ميجابايت.|The image exceeds 5 MB.
اختر صورة JPG أو PNG أو WebP.|Choose a JPG, PNG or WebP image.
اسم المبنى|Building name
عدد الأدوار|Number of floors
إضافة المبنى|Add building
طلب تعديل المخطط|Request drawing changes
إصدار جديد للمخطط|New drawing revision
الإصدار الحالي|Current revision
ملاحظة الاعتماد|Approval note
تفاصيل التعديل|Change details
تأكيد الاعتماد|Confirm approval
حفظ المراجعة|Save review
سجل التحصيل|Receipt history
لم يُسجل تحصيل.|No receipts recorded.
تسجيل أعمال إضافية|Record variation
وصف الإضافة|Variation description
قيمة الإضافة|Variation amount
إضافة إلى العقد|Add to contract
المتاح للجدولة|Available to schedule
عنوان الدفعة|Payment title
جدولة الدفعة|Schedule payment
أنت الآن تستعرض دور|You are now previewing the role:
التنبيهات المفتوحة|Open alerts
لا توجد تنبيهات حاليًا|No current alerts
تم تنزيل نسخة بيانات الشركة الحالية.|Backup of the current company downloaded.
سيتم حذف تعديلاتك التجريبية في|Your demo changes will be removed from
واستعادة البيانات النموذجية. لن تتغير بيانات الشركة الأخرى.|and sample data restored. The other company's data will not change.
نزّل نسخة JSON من الإعدادات أولاً إذا أردت الاحتفاظ بالتعديلات.|Download a JSON backup from settings first if you want to keep your changes.
نعم، إعادة ضبط المساحة|Yes, reset workspace
تعذّر تنفيذ العملية.|The action could not be completed.
تم فتح بيانات الشركة التجريبية الأخرى.|The other demo company is now open.
هذا الإجراء غير متاح للدور الحالي.|This action is unavailable for the current role.
تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية.|The finish date must be on or after the start date.
لا يمكن تسجيل حركة فعلية بتاريخ مستقبلي.|Actual transactions cannot have a future date.
أدخل أرقامًا صحيحة ضمن الحدود.|Enter valid numbers within the allowed limits.
المبلغ يجب أن يكون أكبر من صفر.|The amount must be greater than zero.
اختر مشروعًا متاحًا.|Choose an available project.
أكمل الحقول المطلوبة.|Complete the required fields.
حفظ بيانات مشروع|Saved project information
تحديث مرحلة تنفيذ|Updated construction phase
تسجيل مراجعة مخطط|Recorded drawing review
إضافة تحديث للموقع|Added site update
إضافة عقد طرف|Added party contract
إصدار مستخلص على المالك|Issued owner payment claim
تسجيل تحصيل|Recorded receipt
تحديث الفريق|Updated team
تحديث إعدادات الشركة|Updated company settings
الإنجاز بين 0 و100، والوزن أكبر من صفر.|Progress must be between 0 and 100, and weight greater than zero.
عدد الأدوار عدد صحيح بين 1 و200.|The number of floors must be a whole number between 1 and 200.
اسم المبنى موجود بالفعل.|This building name already exists.
المخطط غير متاح.|Drawing unavailable.
الإجراء غير متاح.|Action unavailable.
هذا البريد مسجل بالفعل.|This email is already registered.
تم حفظ التغييرات.|Changes saved.
تعذّر الحفظ. حاول مجددًا.|Could not save. Please try again.
المبلغ يجب أن يكون أكبر من صفر ولا يتجاوز المتبقي من العقد.|The amount must be greater than zero and no more than the contract balance.
لم يتم العثور على الدفعة.|Payment not found.
المبلغ يتجاوز المتبقي من هذه الدفعة.|The amount exceeds the remaining installment balance.
مبلغ التحصيل يجب أن يكون أكبر من صفر ولا يتجاوز مستحق المالك.|The receipt must be greater than zero and no more than the owner's balance.
الدفعة تتجاوز المبلغ المتاح للجدولة:|The payment exceeds the amount available to schedule:
نشط|Active
النظام|System
تجهيز مساحة العرض التجريبي|Created demo workspace
ر.س|SAR
د.إ|AED
ج.م|EGP
يناير|Jan
فبراير|Feb
مارس|Mar
أبريل|Apr
مايو|May
يونيو|Jun
يوليو|Jul
أغسطس|Aug
سبتمبر|Sep
أكتوبر|Oct
نوفمبر|Nov
ديسمبر|Dec
ص|AM
م|PM
التنقل السريع|Quick navigation
الرئيسية|Home
التنفيذ|Progress
المزيد من الصفحات|More pages
المزيد|More
تثبيت التطبيق على الجهاز|Install app on this device
تثبيت|Install
تثبيت التطبيق|Install app
تطبيق إدارة المشاريع|Project Management app
مشاريعك، معك في الموقع.|Your projects, with you on site.
ثبّت التطبيق للوصول إليه من شاشة موبايلك.|Install the app for quick access from your home screen.
التطبيق على الموبايل|Mobile app
أنت تستخدم نافذة التطبيق المستقلة.|You are using the standalone app.
ثبّت إدارة المشاريع على الموبايل أو الكمبيوتر من هذا الرابط.|Install Project Management on your phone or computer from this link.
يتطلب فتح التطبيق اتصالًا بالإنترنت وتسجيل الدخول إلى حسابك. البيانات التجريبية تُحفظ في هذا المتصفح أو التطبيق على هذا الجهاز، وقد لا تنتقل تلقائيًا بينهما.|Opening the app requires internet access and sign-in. Demo data is stored in this browser or app on this device, and may not transfer automatically between them.
تعليمات التثبيت على جهاز آخر|Install on another device
التحقق من تحديث التطبيق|Check for updates
إغلاق تعليمات التثبيت|Close install instructions
أيقونة على شاشتك الرئيسية|An icon on your home screen
الموقع نفسه، في نافذة مستقلة.|The same workspace, in its own window.
التثبيت على iPhone وiPad|Install on iPhone and iPad
التثبيت على Android|Install on Android
على هذا الكمبيوتر|On this computer
على الكمبيوتر، استخدم خيار تثبيت التطبيق في شريط العنوان أو قائمة Chrome أو Edge. إذا لم يظهر الخيار، افتح الرابط في المتصفح مباشرة وأعد المحاولة بعد تسجيل الدخول.|On your computer, use Install app in the address bar or Chrome or Edge menu. If it is unavailable, open the link directly in your browser and try again after signing in.
افتح رابط المنصة في|Open the platform link in
وسجّل دخولك.|and sign in.
افتح قائمة|Open the
المشاركة|Share menu
، ثم اختر|, then choose
إضافة إلى الشاشة الرئيسية|Add to Home Screen
فعّل|Enable
فتح كتطبيق ويب|Open as Web App
إذا ظهر، ثم اضغط|if shown, then tap
إضافة|Add
افتح المنصة في|Open the platform in
اضغط زر|Tap
هنا إذا ظهرت نافذة التثبيت.|here when the install prompt is available.
أو افتح قائمة المتصفح واختر|Or open the browser menu and choose
أو|or
، ثم أكّد التثبيت.|, then confirm installation.
استخدم حساب ChatGPT المسموح له بالدخول. هذه نسخة تجريبية تحفظ تعديلاتك على الجهاز فقط، دون مزامنة مع الأجهزة الأخرى.|Sign in with the ChatGPT account that has access. This prototype saves changes on this device only, with no sync to other devices.
فهمت|Got it
تم قبول طلب التثبيت. أكمل خطوات المتصفح إن ظهرت.|Install request accepted. Complete any remaining browser steps.
غير متصل · التعديلات الحالية تُحفظ على هذا الجهاز|Offline · Current changes are saved on this device
تحديث جديد للتطبيق جاهز.|An app update is ready.
تحديث الآن|Update now
تم تثبيت التطبيق بنجاح. يمكنك فتحه من أيقونته.|App installed. Open it using its icon.
اتصل بالإنترنت للتحقق من التحديثات.|Connect to the internet to check for updates.
أعد فتح التطبيق في Chrome أو Safari عبر الرابط الآمن ثم حاول مجددًا.|Reopen the secure app link in Chrome or Safari, then try again.
جارٍ التحقق…|Checking…
يوجد تحديث جاهز. اضغط تحديث الآن.|An update is ready. Tap Update now.
يجري تجهيز تحديث التطبيق.|Preparing the app update.
تم التحقق. ستظهر رسالة عند توفر تحديث جديد.|Check complete. You will be notified when an update is available.
تعذر التحقق من التحديث. تحقق من الاتصال وأعد المحاولة.|Could not check for updates. Check your connection and try again.
احفظ أو أغلق نافذة الإدخال قبل تحديث التطبيق.|Save or close the input dialog before updating the app.
اللغة والمظهر|Language & appearance
اللغة|Language
المظهر|Appearance
فاتح|Light
داكن|Dark
حسب الجهاز|System default
تفعيل الوضع الداكن|Switch to dark mode
تفعيل الوضع الفاتح|Switch to light mode
تُحفظ اختيارات اللغة والمظهر على هذا الجهاز تلقائيًا.|Language and appearance preferences are saved automatically on this device.
تعذّر حفظ التفضيلات. ستُستخدم حتى إغلاق الصفحة.|Preferences could not be saved. They will apply until this page is closed.
تمت إعادة ضبط هذه المساحة.|This workspace has been reset.
تم الحفظ بنجاح.|Saved successfully.
تعذّر الحفظ، حاول مرة أخرى.|Could not save. Please try again.
تم الاعتماد دون ملاحظات|Approved without comments
مشروع|Project
SAR · ر.س|SAR · Saudi riyal
AED · د.إ|AED · UAE dirham
EGP · ج.م|EGP · Egyptian pound
`.trim().split('\n').map(line=>{const split=line.indexOf('|');return [line.slice(0,split),line.slice(split+1)];}));

Object.assign(messages,atharMessages,profileMessages,ownerMessages,editorMessages,insightMessages,drawingMessages);
const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const pattern=new RegExp('(?<![\\p{L}])(?:'+Object.keys(messages).sort((a,b)=>b.length-a.length).map(escapeRegex).join('|')+')(?![\\p{L}])','gu');
export function translateText(text,language='ar'){
  if(language!=='en')return String(text);
  return String(text).replace(pattern,key=>messages[key]).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}

