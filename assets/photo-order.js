// Fresh shuffle per visit. Start with the newest event and sample other years.
function photoOrder(dates, visible=[], random=Math.random) {
  const shuffle=items=>{
    for(let i=items.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  };
  const all=shuffle(dates.map((_,i)=>i));
  if(visible.length){
    // Keep the currently displayed photos at the back of the new deck.
    return [...all.filter(i=>!visible.includes(i)),...all.filter(i=>visible.includes(i))];
  }
  if(!all.length)return [];
  const dateKey=s=>(s.match(/\d+/g)||[]).slice(0,3).reduce((n,v,i)=>n+Number(v)*[10000,100,1][i],0);
  const keys=dates.map(dateKey);
  const latest=Math.max(...keys);
  const first=[all.find(i=>keys[i]===latest)];
  const year=i=>Math.floor(keys[i]/10000);
  while(first.length<4){
    const pick=all.find(i=>!first.some(j=>year(j)===year(i)));
    if(pick===undefined)break;
    first.push(pick);
  }
  return first.concat(all.filter(i=>!first.includes(i)));
}
if(typeof module!=='undefined')module.exports=photoOrder;
