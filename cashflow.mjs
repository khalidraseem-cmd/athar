const cents=n=>Math.round((Number(n)||0)*100),money=n=>n/100;
const sum=(list,fn)=>list.reduce((s,row)=>s+cents(fn(row)),0);
const month=d=>d.slice(0,7);
const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'');
export function monthKeys(start,count=12){
  const d=new Date(start+'-01T12:00:00Z');
  return Array.from({length:count},(_,i)=>{const next=new Date(d);next.setUTCMonth(next.getUTCMonth()+i);return next.toISOString().slice(0,7);});
}
export function cashflow(data,projectIds,asOf,startMonth,count=12){
  const projects=data.projects.filter(p=>projectIds.includes(p.id));
  const keys=monthKeys(startMonth,count),rows=keys.map(key=>({month:key,actualIn:0,actualOut:0,expectedIn:0,expectedOut:0,opening:0,closing:0}));
  const byMonth=new Map(rows.map(r=>[r.month,r]));
  let carry=0,current=0,overdueIn=0,overdueOut=0,unscheduledIn=0,unscheduledOut=0,excluded=0;
  const events=[];
  for(const p of projects){
    const openingDate=validDate(p.openingCashDate)?p.openingCashDate:p.start;
    const opening=cents(p.openingCash||0);
    if(validDate(openingDate)&&openingDate<=asOf){
      current+=opening;
      if(month(openingDate)<keys[0])carry+=opening;
      else if(byMonth.has(month(openingDate)))byMonth.get(month(openingDate)).opening+=opening;
    }
    const addActual=(entry,inflow)=>{
      if(!validDate(entry.date)||entry.date>asOf)return;
      if(validDate(openingDate)&&entry.date<openingDate){excluded++;return;}
      const amount=cents(entry.amount),sign=inflow?1:-1;
      current+=sign*amount;
      if(month(entry.date)<keys[0])carry+=sign*amount;
      const row=byMonth.get(month(entry.date));if(row)row[inflow?'actualIn':'actualOut']+=amount;
      events.push({date:entry.date,project:p.name,kind:inflow?'تحصيل فعلي':'سداد فعلي',amount:money(amount),direction:inflow?'in':'out'});
    };
    const addExpected=(amount,date,inflow,title)=>{
      if(amount<=0)return;
      if(!validDate(date)){if(inflow)unscheduledIn+=amount;else unscheduledOut+=amount;return;}
      if(date<asOf){if(inflow)overdueIn+=amount;else overdueOut+=amount;}
      const forecastDate=date<asOf?asOf:date;
      const row=byMonth.get(month(forecastDate));if(row)row[inflow?'expectedIn':'expectedOut']+=amount;
      // A future window starts with expected movements between today and that window.
      if(month(forecastDate)<keys[0])carry+=(inflow?1:-1)*amount;
      events.push({date:forecastDate,originalDate:date,project:p.name,title,kind:inflow?'تحصيل متوقع':'سداد متوقع',amount:money(amount),direction:inflow?'in':'out'});
    };
    for(const c of data.claims.filter(c=>c.projectId===p.id)){
      for(const r of c.receipts)addActual(r,true);
      addExpected(Math.max(0,cents(c.amount)-sum(c.receipts,r=>r.amount)),c.date,true,c.title);
    }
    for(const c of data.contracts.filter(c=>c.projectId===p.id)){
      for(const r of c.payments)addActual(r,false);
      let scheduled=0;
      for(const due of c.dues){const left=Math.max(0,cents(due.amount)-cents(due.paid));scheduled+=left;addExpected(left,due.date,false,due.title);}
      const remaining=cents(c.amount)+sum(c.additions,r=>r.amount)-sum(c.payments,r=>r.amount);
      unscheduledOut+=Math.max(0,remaining-scheduled);
    }
  }
  let balance=carry;
  for(const row of rows){row.opening+=balance;balance=row.opening+row.actualIn-row.actualOut+row.expectedIn-row.expectedOut;row.closing=balance;for(const key of Object.keys(row))if(key!=='month')row[key]=money(row[key]);}
  return {rows,current:money(current),carry:money(carry),overdueIn:money(overdueIn),overdueOut:money(overdueOut),unscheduledIn:money(unscheduledIn),unscheduledOut:money(unscheduledOut),excluded,events:events.sort((a,b)=>a.date.localeCompare(b.date)),minBalance:Math.min(...rows.map(r=>r.closing))};
}
