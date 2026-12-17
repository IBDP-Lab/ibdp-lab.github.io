(() => {
  const root=document.querySelector('#results');
  const get=id=>document.getElementById(id);
  const from=get('from'),to=get('to'),query=get('record-query');
  const filters=[...root.querySelectorAll('[data-category]')];
  const more=root.querySelector('.more-rows');
  const table=get('year-counts');
  const items=[...root.querySelectorAll('[data-result]')].map(el=>({
    el,year:Number(el.dataset.year),type:el.dataset.type,
    text:Results.normalize([el.dataset.names,el.dataset.year,el.querySelector('h3').textContent,
      el.querySelector('p')?.textContent || '',el.querySelector('.venue').textContent].join(' '))
  }));
  const years=[...from.options].map(o=>Number(o.value));
  const params=new URLSearchParams(location.search);
  const validYear=(key,fallback)=>{
    const val=Number(params.get(key)||params.get('year'));
    return years.includes(val)?val:fallback;
  };
  from.value=validYear('from',years.at(-1));
  to.value=validYear('to',years[0]);
  if(+from.value>+to.value) [from.value,to.value]=[to.value,from.value];
  let type=Object.hasOwn(Results.types,params.get('type'))?params.get('type'):'';
  query.value=params.get('q')||'';
  const limit=20;
  let visible=limit;
  function render(reset=true) {
    if(reset) visible=limit;
    const state={from:from.value,to:to.value,type,q:query.value};
    const {results,types,totals,byYear}=Results.filter(items,state);
    const display=new Set(results.slice(0,visible));
    for(const item of items) item.el.hidden=!display.has(item);
    for(const btn of filters){
      const cat=btn.dataset.category;
      btn.setAttribute('aria-pressed',cat===type);
      btn.querySelector('span').textContent=types[cat||'all']||0;
    }
    get('result-period').textContent=state.from===state.to ? (state.from ? state.from+'년' : '전체 기간') : state.from+'–'+state.to+'년';
    get('total-results').textContent=totals.all;
    get('paper-count').textContent=totals.papers;
    more.hidden=visible>=totals.all;
    root.querySelector('.empty').hidden=!!totals.all;
    table.replaceChildren();
    for(const year of years.filter(y=>y>=state.from && y<=state.to)){
      const counts=Results.count(byYear.get(year)||[]);
      const row=table.insertRow();
      const th=document.createElement('th');
      th.scope='row';
      const control=document.createElement('button');
      control.textContent=year;
      control.addEventListener('click',()=>{from.value=to.value=year;render();});
      th.append(control);row.append(th);
      for(const key of [...Object.keys(Results.types),'all'])row.insertCell().textContent=counts[key]||0;
    }
    if(location.protocol!=='file:'){
      const url=new URL(location.href);
      url.search='';
      for (const [k,v] of Object.entries(state)){
        if(k==='from' && +v===years.at(-1) || k==='to' && +v===years[0]) continue;
        if(v) url.searchParams.set(k,v);
      }
      history.replaceState(null,'',url);
    }
  }
  for(const btn of filters)btn.addEventListener('click',()=>{
    type=btn.dataset.category;
    render();
  });
  from.addEventListener('change',()=>{if(+from.value>+to.value)to.value=from.value;render();});
  to.addEventListener('change',()=>{if(+to.value<+from.value)from.value=to.value;render();});
  query.addEventListener('input',()=>render());
  for(const btn of [get('clear-results'),get('reset-results')])btn.addEventListener('click',()=>{
    type=query.value='';
    from.value=years.at(-1);to.value=years[0];render();
  });
  more.addEventListener('click',()=>{visible+=limit;render(false);});
  render();
})();
