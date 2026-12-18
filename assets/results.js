// One calculation drives the list, counts, and annual breakdown.
const Results = (() => {
  const types = {international:'국제 학술지',domestic:'국내 학술지',conference:'학술대회',patent:'특허',software:'소프트웨어',awards:'수상'};
  const normalize = value => value.toLowerCase().normalize('NFC').replace(/\s+/g,'');
  function count(items) {
    const totals = {all:0, papers:0, yes:0, no:0, unknown:0};
    for (const item of items) {
      totals.all++;
      totals[item.type]=(totals[item.type]||0)+1;
      if(['international','domestic','conference'].includes(item.type)) totals.papers++;
      if(item.role) totals[item.role]++;
    }
    return totals;
  }
  function filter(items,{from,to,type='',role='',q='',student=''}) {
    const term=normalize(q);
    const selected = items.filter(i=>i.year>=from && i.year<=to && i.text.includes(term) && (!student || i.students?.includes(student)) && (!role || i.role===role));
    const results = selected.filter(i=>!type || i.type===type);
    const byYear = new Map();
    for(const item of results) {
      if(!byYear.has(item.year)) byYear.set(item.year,[]);
      byYear.get(item.year).push(item);
    }
    return {results,types:count(selected),totals:count(results),byYear};
  }
  return {types,count,filter,normalize};
})();
if (typeof module!=='undefined') module.exports=Results;
