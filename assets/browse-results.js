(() => {
  const root=document.querySelector('#results');
  const get=id=>document.getElementById(id);
  const from=get('from'),to=get('to'),query=get('record-query');
  const student=get('result-student');
  const names=[...student.options].map(o=>o.value).filter(Boolean);
  const reports=[...root.querySelectorAll('[data-report]')];
  const filters=[...root.querySelectorAll('[data-category]')];
  const more=root.querySelector('.more-rows');
  const table=get('year-counts');
  const items=[...root.querySelectorAll('[data-result]')].map(el=>({
    el,students:JSON.parse(el.dataset.students),year:Number(el.dataset.year),type:el.dataset.type,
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
  student.value=names.includes(params.get('student'))?params.get('student'):'';
  function changeReport(view){
    for(const button of reports)button.setAttribute('aria-pressed',button.dataset.report===view);
    get('student-report').hidden=view!=='student';
    get('year-report').hidden=view==='student';
  }
  for(const b of reports)b.onclick=()=>changeReport(b.dataset.report);
  function studentTable(state){
    const range=years.filter(y=>y>=state.from&&y<=state.to);
    const all=Results.filter(items,{...state,student:''}).results;
    const body=get('student-counts'),head=get('student-years');
    head.replaceChildren();body.replaceChildren();
    const header=head.insertRow();
    function heading(row,text,scope){
      const th=document.createElement('th');
      th.scope=scope;th.textContent=text;row.append(th);
    }
    ['학생','합계',...range].forEach(x=>heading(header,x,'col'));
    for(const name of names){
      const records=all.filter(i=>i.students.includes(name));
      const tr=body.insertRow();
      if(name===state.student)tr.className='selected-student';
      heading(tr,name,'row');
      for(const year of [null,...range]){
        const n=year?records.filter(i=>i.year===year).length:records.length;
        const td=tr.insertCell();
        if(!n){td.textContent='–';continue;}
        const button=document.createElement('button');
        button.textContent=n;
        button.setAttribute('aria-label',name+' '+(year?year+'년':'기간 합계')+' '+n+'건');
        button.onclick=()=>{
          student.value=name;
          if(year)from.value=to.value=year;
          root.querySelector('.breakdown').open=false;
          render();
          student.focus({preventScroll:true});
          root.querySelector('.result-tools').scrollIntoView({block:'start'});
        };
        td.append(button);
      }
    }
  }
  const limit=20;
  let visible=limit;
  function render(reset=true) {
    if(reset) visible=limit;
    const state={from:from.value,to:to.value,type,q:query.value,student:student.value};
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
    if(reset)studentTable(state);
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
  student.addEventListener('change',()=>render());
  query.addEventListener('input',()=>render());
  for(const btn of [get('clear-results'),get('reset-results')])btn.addEventListener('click',()=>{
    type=student.value=query.value='';
    from.value=years.at(-1);to.value=years[0];render();
  });
  more.addEventListener('click',()=>{visible+=limit;render(false);});
  render();
})();
