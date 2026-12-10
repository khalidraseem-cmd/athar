import {performance} from './performance.mjs';
export const round = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const cents = n => Math.round(Number(n) * 100);
export const sum = values => values.reduce((a,b)=>a+cents(b),0)/100;
export const totalContract = c => sum([c.amount,...c.additions.map(a=>a.amount)]);
export const paidContract = c => sum(c.payments.map(p=>p.amount));
export const remainingContract = c => round(totalContract(c)-paidContract(c));
export const collectedClaim = c => sum(c.receipts.map(p=>p.amount));
export const remainingClaim = c => round(c.amount-collectedClaim(c));
export const remainingDue = d => round(d.amount-(d.paid||0));
export function progress(project) {const m=performance(project,today());return m.ready?(m.actual<100?Math.min(99.9,Math.round(m.actual*10)/10):100):null;}
export function planned(project) {const m=performance(project,today());return m.ready?Math.round(m.planned*10)/10:null;}
export function projectStatus(p) {return performance(p,today()).status;}
export function payContract(c, amount, date, reference='', dueId='') {
  amount=round(amount);
  if(!Number.isFinite(amount)||amount<=0||cents(amount)>cents(remainingContract(c))) throw Error('المبلغ يجب أن يكون أكبر من صفر ولا يتجاوز المتبقي من العقد.');
  let due=dueId?c.dues.find(d=>d.id===dueId):null;
  if(dueId&&!due) throw Error('لم يتم العثور على الدفعة.');
  if(due&&cents(amount)>cents(remainingDue(due))) throw Error('المبلغ يتجاوز المتبقي من هذه الدفعة.');
  let left=cents(amount);
  const targets=due?[due]:[...c.dues].sort((a,b)=>a.date.localeCompare(b.date));
  const allocations=[];
  for(const d of targets){const part=Math.min(left,cents(remainingDue(d)));d.paid=round((cents(d.paid||0)+part)/100);if(part)allocations.push({dueId:d.id,amount:part/100});left-=part;if(!left)break;}
  c.payments.push({id:uid(),amount,date,reference,allocations});
}
export function receiveClaim(c,amount,date,reference='') {amount=round(amount);if(!Number.isFinite(amount)||amount<=0||cents(amount)>cents(remainingClaim(c)))throw Error('مبلغ التحصيل يجب أن يكون أكبر من صفر ولا يتجاوز مستحق المالك.');c.receipts.push({id:uid(),amount,date,reference});}
export function addDue(c,due){const unscheduled=round(remainingContract(c)-sum(c.dues.map(remainingDue)));if(cents(due.amount)>cents(unscheduled)||due.amount<=0)throw Error('الدفعة تتجاوز المبلغ المتاح للجدولة: '+unscheduled);c.dues.push({...due,id:uid(),paid:0});}
export function uid(){return globalThis.crypto?.randomUUID?.()||'id'+Date.now()+Math.random().toString(36).slice(2);}
export function today(){const d=new Date();return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}
export function dateOffset(days){let d=new Date(today()+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export function seed(company=0){
 const units={'التصميم والاعتمادات':['لوحة',40],'الهيكل الإنشائي':['م³',1800],'الأعمال الكهروميكانيكية':['نقطة',1200],'التشطيبات':['م²',6000],'التشطيبات الداخلية':['م²',900],'أعمال التأسيس':['م³',400],'الحفر والأساسات':['م³',2500],'الموقع العام والتسليم':['م²',700]};
 // Demo items carry full measurement data (quantity, unit, unit price, executed quantity) so progress is computed, not missing.
 const phase=(id,name,weight,actual,plan,days,building='المبنى الرئيسي',floor='جميع الأدوار',startDays=-60,budget=1000000)=>{const [unit,quantity]=units[name]||['مقطوعية',1];const value=budget*weight/100;return {id,name,weight:value,actual,planned:plan,start:dateOffset(startDays),end:dateOffset(days),building,floor,assignee:'م. عمر خالد',note:'',unit,quantity,unitPrice:Math.round(value/quantity*100)/100,completedQuantity:Math.round(quantity*actual)/100};};
 const projects=[
 {id:'p1',name:company?'مركز الأعمال':'مجمع النخيل السكني',client:'شركة آفاق للتطوير',type:'تسليم مفتاح',city:'الرياض · حي النرجس',manager:'م. عمر خالد',budget:4800000,start:dateOffset(-180),end:dateOffset(120),buildings:[{name:'مبنى أ',floors:3},{name:'مبنى ب',floors:3}],phases:[phase('s1','التصميم والاعتمادات',10,100,100,-100,'المبنى الرئيسي','جميع الأدوار',-180,4800000),phase('s2','الهيكل الإنشائي',35,100,100,-20,'المبنى الرئيسي','جميع الأدوار',-180,4800000),phase('s3','الأعمال الكهروميكانيكية',25,65,75,35,'مبنى أ','الدور الأول',-180,4800000),phase('s4','التشطيبات',25,25,40,95,'مبنى ب','الدور الأرضي',-180,4800000),phase('s5','التسليم',5,0,0,120,'المبنى الرئيسي','جميع الأدوار',-180,4800000)],notes:[]},
 {id:'p2',name:'فيلا الياسمين',client:'عبدالله العتيبي',type:'تشطيب',city:'الرياض · حي الياسمين',manager:'م. سارة أحمد',budget:1450000,start:dateOffset(-120),end:dateOffset(45),buildings:[{name:'الفيلا',floors:2}],phases:[phase('s6','التصميم والاعتمادات',10,100,100,-90,'المبنى الرئيسي','جميع الأدوار',-120,1450000),phase('s7','أعمال التأسيس',30,100,100,-30,'المبنى الرئيسي','جميع الأدوار',-120,1450000),phase('s8','التشطيبات الداخلية',45,45,80,20,'الفيلا','الدور الأول',-120,1450000),phase('s9','الموقع العام والتسليم',15,10,40,45,'المبنى الرئيسي','جميع الأدوار',-120,1450000)],notes:[]},
 {id:'p3',name:'مبنى الروضة التجاري',client:'مؤسسة الروضة',type:'عظم',city:'جدة · حي الروضة',manager:'م. عمر خالد',budget:3200000,start:dateOffset(-35),end:dateOffset(210),buildings:[{name:'المبنى الرئيسي',floors:4}],phases:[phase('s10','التصميم والاعتمادات',15,100,100,-10,'المبنى الرئيسي','جميع الأدوار',-35,3200000),phase('s11','الحفر والأساسات',25,55,60,15,'المبنى الرئيسي','جميع الأدوار',-35,3200000),phase('s12','الهيكل الإنشائي',50,0,0,170,'المبنى الرئيسي','جميع الأدوار',-35,3200000),phase('s13','الاستلام',10,0,0,210,'المبنى الرئيسي','جميع الأدوار',-35,3200000)],notes:[]}
 ];
 const contract=(id,projectId,party,kind,scope,amount,paid,due,days)=>({id,projectId,party,kind,scope,amount,additions:[],payments:paid?[{id:uid(),amount:paid,date:dateOffset(-15),reference:'دفعة تجريبية'}]:[],dues:[{id:uid(),title:'دفعة حسب تقدم الأعمال',amount:due,paid:0,date:dateOffset(days)}]});
 return {version:1,company:{name:company?'شركة تجريبية ثانية':'شركتي للمقاولات',currency:'SAR',email:'info@example.com'},projects,
 contracts:[contract('c1','p1','روافد الإنشاء','مقاول','الهيكل الإنشائي',1500000,1150000,180000,5),contract('c2','p1','حلول الأنظمة','مقاول','كهروميكانيكا',680000,340000,120000,3),contract('c3','p2','إتقان التشطيبات','مقاول','التشطيبات',720000,320000,85000,-4),contract('c4','p3','مواد البناء الحديثة','مورد','حديد وخرسانة',900000,225000,150000,10)],
 claims:[{id:'cl1',projectId:'p1',title:'المستخلص رقم 03',amount:1850000,date:dateOffset(-8),receipts:[{id:uid(),amount:1400000,date:dateOffset(-12),reference:'تحصيل تجريبي'}]},{id:'cl2',projectId:'p2',title:'المستخلص رقم 02',amount:650000,date:dateOffset(7),receipts:[{id:uid(),amount:400000,date:dateOffset(-10),reference:'تحصيل تجريبي'}]},{id:'cl3',projectId:'p3',title:'دفعة مقدمة',amount:640000,date:dateOffset(-20),receipts:[{id:uid(),amount:640000,date:dateOffset(-20),reference:'تحصيل تجريبي'}]}],
 designs:[{id:'d1',projectId:'p1',title:'مخططات التكييف والتهوية',discipline:'ميكانيكا',revision:2,status:'بانتظار الاعتماد',assignee:'م. عمر خالد',date:dateOffset(-2),comment:'مراجعة مسارات الدكت في الدور الأول',history:[]},{id:'d2',projectId:'p2',title:'تفاصيل الأسقف والإضاءة',discipline:'معماري',revision:3,status:'مطلوب تعديل',assignee:'م. سارة أحمد',date:dateOffset(-4),comment:'تعديل توزيع الإضاءة في الصالة',history:[]},{id:'d3',projectId:'p3',title:'مخططات القواعد والأساسات',discipline:'إنشائي',revision:1,status:'معتمد',assignee:'م. عمر خالد',date:dateOffset(-12),comment:'اعتمدت لبدء التنفيذ',history:[]}],
 tasks:[{id:'t1',projectId:'p1',phaseId:'s3',title:'استلام تمديدات التكييف في الدور الأول',kind:'مهمة',assigneeEmail:'sara@example.com',due:dateOffset(0),priority:'high',status:'قيد التنفيذ',note:'مع مهندس الاستشاري',createdAt:new Date().toISOString()},{id:'t2',projectId:'p2',phaseId:'s8',title:'تشقق لياسة بجدار الصالة',kind:'عيب / ملاحظة',assigneeEmail:'omar@example.com',due:dateOffset(-2),priority:'normal',status:'جديدة',note:'',createdAt:new Date().toISOString()},{id:'t3',projectId:'p3',title:'تجهيز طلب توريد حديد الأعمدة',kind:'مهمة',assigneeEmail:'omar@example.com',due:dateOffset(5),priority:'normal',status:'جديدة',note:'',createdAt:new Date().toISOString()}],
 team:[{id:'u1',name:'أحمد محمد',email:'ahmed@example.com',role:'مدير الشركة',status:'نشط'},{id:'u2',name:'عمر خالد',email:'omar@example.com',role:'مدير المشروع',status:'نشط'},{id:'u3',name:'سارة أحمد',email:'sara@example.com',role:'مهندس الموقع',status:'نشط'}],audit:[{id:uid(),text:'تجهيز مساحة العرض التجريبي',date:new Date().toISOString(),actor:'النظام'}]};
}

// مساحة شركة جديدة بدون بيانات تجريبية.
export function emptyWorkspace(){return {version:1,company:{name:'شركتي',currency:'SAR',email:''},projects:[],contracts:[],claims:[],designs:[],tasks:[],team:[],audit:[{id:uid(),text:'إنشاء مساحة الشركة',date:new Date().toISOString(),actor:'النظام'}]};}
