(() => {
  const root=document.getElementById('results');
  const get=id=>document.getElementById(id);
  const from=get('from'),to=get('to'),period=get('period'),query=get('record-query');
  const student=get('result-student');
  const filters=[...root.querySelectorAll('[data-category]')];
  const groups=[...root.querySelectorAll('[data-section]')];
  const items=[...root.querySelectorAll('[data-result]')].map(el=>({
    el,students:JSON.parse(el.dataset.students),year:Number(el.dataset.year),type:el.dataset.type,
    text:Results.normalize([el.dataset.names,el.dataset.year,el.querySelector('h3').textContent,
      el.querySelector('p')?.textContent||'',el.querySelector('.venue').textContent].join(' '))
  }));
  const current=Number(LabDates.today().slice(0,4));
  const years=[...new Set([current,...items.map(i=>i.year)])].sort((a,b)=>b-a);
  for(const field of [period,from,to]){
    for(const y of years)field.add(new Option(y+'년'+(field===period&&y===current?' (올해)':''),y));
  }
  period.add(new Option('전체 연도','all'));
  period.add(new Option('기간 지정','custom'));
  const params=new URLSearchParams(location.search);
  let type=Object.hasOwn(Results.types,params.get('type'))?params.get('type'):'';
  query.value=params.get('q')||'';
  student.value=params.get('student')||'';
  if(student.selectedIndex<0)student.value='';
  const year=Number(params.get('year'));
  const valid=k=>years.includes(Number(params.get(k)));
  from.value=valid('from')?params.get('from'):years.at(-1);
  to.value=valid('to')?params.get('to'):years[0];
  if(+from.value>+to.value)[from.value,to.value]=[to.value,from.value];
  // Previously shared links and research topic links should still find older records.
  period.value=valid('year')?year:valid('from')||valid('to')?'custom':
    params.get('year')==='all'||query.value||student.value||type?'all':current;
  function render(){
    const custom=period.value==='custom',all=period.value==='all';
    root.querySelector('.year-pair').hidden=!custom;
    const start=custom?+from.value:all?years.at(-1):+period.value;
    const end=custom?+to.value:all?years[0]:+period.value;
    const state={from:start,to:end,type,q:query.value,student:student.value};
    const {results,types,totals}=Results.filter(items,state);
    const visible=new Set(results);
    for(const i of items)i.el.hidden=!visible.has(i);
    for(const btn of filters){
      const key=btn.dataset.category,n=types[key||'all']||0;
      btn.setAttribute('aria-pressed',key===type);
      btn.querySelector('span').textContent=n;
      btn.hidden=!!key&&!n&&type!==key;
    }
    for(const group of groups){
      const count=totals[group.dataset.section]||0;
      group.hidden=!count;
      group.querySelector('h2 span').textContent=count+'건';
    }
    const label=all?'전체 연도':start===end?start+'년':start+'–'+end+'년';
    get('result-period').textContent=label+'  ·  실적 '+totals.all+'건  ·  논문 '+totals.papers+'편';
    get('all-results').textContent=all?'올해 보기':'전체 연도 보기';
    root.querySelector('.empty').hidden=!!totals.all;
    if(location.protocol!=='file:'){
      const url=new URL(location.href);
      for(const key of ['year','from','to','type','student','q'])url.searchParams.delete(key);
      if(custom){
        url.searchParams.set('from',start);url.searchParams.set('to',end);
      }else if(period.value!==String(current)||state.q||type||state.student)url.searchParams.set('year',period.value);
      for(const k of ['type','student','q'])if(state[k])url.searchParams.set(k,state[k]);
      history.replaceState(null,'',url);
    }
  }
  function reset(value){
    type=student.value=query.value='';
    period.value=value;
    from.value=years.at(-1);to.value=years[0];
    render();
  }
  get('clear-results').onclick=()=>reset(current);
  get('reset-results').onclick=()=>reset('all');
  get('all-results').onclick=()=>{period.value=period.value==='all'?current:'all';render();};
  for(const btn of filters)btn.onclick=()=>{type=btn.dataset.category;render();};
  period.onchange=student.onchange=render;
  from.onchange=()=>{if(+from.value>+to.value)to.value=from.value;render();};
  to.onchange=()=>{if(+to.value<+from.value)from.value=to.value;render();};
  query.oninput=render;
  root.addEventListener('click',async event=>{
    const button=event.target.closest('[data-copy]');
    if(!button)return;
    const row=button.closest('article');
    const citation=[row.querySelector('p')?.textContent,'('+row.dataset.year+').',
      row.querySelector('h3').textContent,row.querySelector('.venue').textContent,
      row.querySelector('.source-link')?.href].filter(Boolean).join(' ');
    try{
      await navigator.clipboard.writeText(citation);
      button.textContent='복사 완료';
      setTimeout(()=>button.textContent='서지정보 복사',1800);
    }catch{window.prompt('서지정보를 선택해 복사하세요.',citation);}
  });
  render();
})();
