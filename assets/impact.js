(() => {
  const nodes=[...document.querySelectorAll('[data-metric]')];
  if(!nodes.length)return;
  function show(data){
    for(const node of nodes){
      const key=node.dataset.metric;
      const value=data?.[key];
      if(!Number.isSafeInteger(value?.count)||value.count<0||!/^\d{4}-\d\d-\d\d$/.test(value.date)||node.dataset.asof>value.date)continue;
      const n=value.count.toLocaleString('ko-KR');
      const [text,description]=key.startsWith('doi:')?['인용 '+n+'회','Crossref 인용 횟수']:
        key.startsWith('github:')?['★ '+n,'GitHub 스타']:['다운로드 '+n+'회 · 30일','Hugging Face 최근 30일 다운로드'];
      node.dataset.asof=value.date;
      node.dataset.countValue=String(value.count);
      node.title=description+' · '+value.date+' 기준';
      node.setAttribute('aria-label',description+' '+n+' · '+value.date+' 기준');
      node.textContent=text;
      node.hidden=false;
    }
    document.dispatchEvent(new Event('research-counts'));
  }
  show(window.IBDP_METRICS);
  if(location.protocol!=='file:'){
    fetch('https://raw.githubusercontent.com/IBDP-Lab/ibdp-lab.github.io/research-metrics/metrics.json',
      {credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.json():null).then(show).catch(()=>{});
  }
})();
