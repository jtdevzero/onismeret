export function weeklyInsights(plan, recipes, slots, shoppingRows) {
 const days=plan.map((day,index)=>{
 const selected=slots.map(slot=>recipes[day[slot]]).filter(Boolean);
 return {index,count:selected.length,minutes:selected.reduce((n,r)=>n+(Number.isFinite(r.time)&&r.time>0?r.time:0),0),unknownTimes:selected.filter(r=>!Number.isFinite(r.time)||r.time<=0).length};
 });
 return {days,totalMinutes:days.reduce((n,d)=>n+d.minutes,0),plannedMeals:days.reduce((n,d)=>n+d.count,0),missingStock:shoppingRows.filter(r=>r.packs>0).length,unknownStock:shoppingRows.filter(r=>r.stockQuantityUnknown).length,surplusGrams:shoppingRows.reduce((n,r)=>n+(r.surplusGrams||0),0)};
}
