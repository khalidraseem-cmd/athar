const DAY=86400000;
const day=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?Date.parse(d+'T00:00:00Z'):NaN;
const valid=(value)=>value!==''&&value!==null&&Number.isFinite(Number(value));
export const quantityReady=p=>valid(p.quantity)&&Number(p.quantity)>0&&valid(p.unitPrice)&&Number(p.unitPrice)>0&&valid(p.completedQuantity)&&Number(p.completedQuantity)>=0&&Number(p.completedQuantity)<=Number(p.quantity)&&Boolean(p.unit?.trim());
export const phaseValue=p=>quantityReady(p)?Number(p.quantity)*Number(p.unitPrice):0;
export const actualPercent=p=>quantityReady(p)?100*Number(p.completedQuantity)/Number(p.quantity):Number(p.actual)||0;
export const scheduleReady=p=>Number.isFinite(day(p.start))&&Number.isFinite(day(p.end))&&p.end>=p.start;
// A linear baseline per item: 0% at start of start day, 100% at end of finish day.
export function plannedPercent(p,asOf){
  if(!scheduleReady(p))return null;
  const start=day(p.start),end=day(p.end)+DAY,now=day(asOf)+DAY;
  return Math.max(0,Math.min(100,(now-start)/(end-start)*100));
}
export function performance(project,asOf){
  const phases=project.phases||[];
  const incomplete=phases.filter(p=>!quantityReady(p)||!scheduleReady(p));
  if(!phases.length||incomplete.length)return {ready:false,incomplete:incomplete.length,actual:null,planned:null,status:'بيانات القياس ناقصة',lateDays:0,overdue:0,value:0};
  const value=phases.reduce((s,p)=>s+phaseValue(p),0);
  const actual=phases.reduce((s,p)=>s+phaseValue(p)*actualPercent(p),0)/value;
  const planned=phases.reduce((s,p)=>s+phaseValue(p)*plannedPercent(p,asOf),0)/value;
  const overdue=phases.filter(p=>actualPercent(p)<100&&p.end<asOf);
  const complete=phases.every(p=>Number(p.completedQuantity)>=Number(p.quantity));
  const lateDays=Math.max(0,...overdue.map(p=>Math.floor((day(asOf)-day(p.end))/DAY)),!complete&&project.end<asOf?Math.floor((day(asOf)-day(project.end))/DAY):0);
  const started=phases.some(p=>p.start<=asOf)||actual>0;
  // Compare raw values; rounding must not turn 99.6% into completion or conceal delay.
  const status=complete?'مكتمل':lateDays>0?'متأخر':!started?'لم يبدأ':actual+0.000001<planned?'متأخر عن المخطط':'على المسار';
  return {ready:true,actual,planned,variance:actual-planned,status,lateDays,overdue:overdue.length,value};
}
export function validateMeasurement(values,project){
  for(const name of ['quantity','unitPrice','completedQuantity'])values[name]=Number(values[name]);
  if(!quantityReady(values)||phaseValue(values)>999999999)throw Error('أدخل كمية وسعرًا أكبر من صفر، ووحدة قياس، وكمية منفّذة لا تتجاوز الإجمالي.');
  if(!scheduleReady(values))throw Error('حدّد تاريخ بداية ونهاية صحيحين للمرحلة.');
  if(values.start<project.start||values.end>project.end)throw Error('تواريخ المرحلة يجب أن تقع ضمن مدة المشروع.');
  values.actual=actualPercent(values);
  // Legacy weight remains for archived records; active quantity-based calculations use value.
  values.weight=phaseValue(values);
  return values;
}
