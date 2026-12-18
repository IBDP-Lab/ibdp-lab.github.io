// Dates use Korea Standard Time regardless of the visitor's time zone.
const LabDates=(()=>{
  const today=(now=new Date())=>new Date(now.getTime()+9*3600000).toISOString().slice(0,10);
  function month(value,end=false){
    const match=/^(\d{4})(?:[.-](0?[1-9]|1[0-2]))?$/.exec(value.trim());
    if(!match)throw Error('과제 기간은 연도 또는 연도.월 형식으로 입력해 주세요.');
    return match[1]+'-'+String(match[2]||(end?12:1)).padStart(2,'0');
  }
  function stage(start,end,at){
    if(start>end)throw Error('종료일이 시작일보다 빠릅니다.');
    return at<start?'future':at>end?'past':'active';
  }
  function project(from,to,day=today()){
    return stage(month(from),month(to,true),day.slice(0,7));
  }
  const labels={future:'접수 예정',active:'접수 중',past:'접수 마감'};
  return {today,month,stage,project,labels};
})();
if(typeof module!=='undefined')module.exports=LabDates;
if(typeof document!=='undefined')(()=>{
  const sections=[...document.querySelectorAll('[data-project-group]')];
  const rows=[...document.querySelectorAll('[data-project-start]')];
  const notice=document.querySelector('[data-apply-from]');
  let last;
  function update(){
    const day=LabDates.today();
    if(last===day)return;
    last=day;
    if(notice){
      const state=LabDates.stage(notice.dataset.applyFrom,notice.dataset.applyTo,day);
      notice.dataset.status=state;
      notice.textContent=LabDates.labels[state];
    }
    if(!sections.length)return;
    document.getElementById('project-month').textContent=day.slice(0,7).replace('-','.')+' 기준';
    for(const section of sections){
      const key=section.dataset.projectGroup;
      const matching=rows.filter(row=>LabDates.project(row.dataset.projectStart,row.dataset.projectEnd,day)===key);
      const date=row=>key==='past'?LabDates.month(row.dataset.projectEnd,true):LabDates.month(row.dataset.projectStart);
      matching.sort((a,b)=>(key==='future'?1:-1)*date(a).localeCompare(date(b)));
      section.querySelector('.projects').replaceChildren(...matching);
      section.querySelector('[data-count]').textContent=matching.length+'건';
      section.hidden=!matching.length && key!=='active';
      if(key==='active')section.querySelector('.no-entries').hidden=!!matching.length;
    }
  }
  update();
  document.addEventListener('visibilitychange',update);
  if(notice||sections.length)setInterval(update,60000);
})();
