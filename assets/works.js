// Used by both the static build and the student submission form.
const Works = (() => {
  const labels = {
    github: 'GitHub', huggingface: 'Hugging Face', paper: '논문',
    poster: '포스터', demo: '데모', project: '프로젝트 소개'
  };
  const escape = value => String(value).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  function https(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && !/\s/.test(value);
    } catch { return false; }
  }

  function validStamp(stamp) {
    if (typeof stamp!=='string'||!/^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/.test(stamp)) return false;
    return stamp.length===7 || (Number.isFinite(Date.parse(stamp)) && new Date(stamp).toISOString().slice(0,10)===stamp);
  }

  function validate(work) {
    for (const [key, name, limit] of [['title','제목',90], ['authors','참여자',180], ['summary','소개',240]]) {
      if (typeof work[key] !== 'string' || !work[key].trim() || work[key].length > limit)
        throw Error(`${name} 항목을 1~${limit}자로 입력해 주세요.`);
    }
    if (!validStamp(work.date)) throw Error('공개일을 YYYY-MM 또는 YYYY-MM-DD 형식으로 입력해 주세요.');
    if (!work.links || typeof work.links !== 'object' || !Object.keys(work.links).length)
      throw Error('공개 링크를 하나 이상 입력해 주세요.');
    for (const [key, value] of Object.entries(work.links)) {
      if (!Object.hasOwn(labels, key) || typeof value !== 'string' || !https(value))
        throw Error('링크는 https://로 시작하는 공개 주소를 입력해 주세요.');
      const url = new URL(value);
      const domain = { github: 'github.com', huggingface: 'huggingface.co' }[key];
      if (domain && (url.hostname !== domain || url.pathname.split('/').filter(Boolean).length < 2))
        throw Error(`${labels[key]} 항목에는 https://${domain}/계정/이름 형식의 링크를 입력해 주세요.`);
    }
  }

  const icon = {
    github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .3a12 12 0 0 0-3.8 23.39c.6.11.82-.26.82-.58v-2.25c-3.34.73-4.04-1.42-4.04-1.42-.55-1.4-1.34-1.77-1.34-1.77-1.09-.75.09-.73.09-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5.99.1-.78.41-1.3.76-1.6-2.67-.31-5.47-1.34-5.47-5.94 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.93.43.37.81 1.1.81 2.22v3.33c0 .32.22.7.83.58A12 12 0 0 0 12 .3Z"/></svg>',
    huggingface: '<span aria-hidden="true" class="hf">🤗</span>',
    poster: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 3h18M5 3v13h14V3m-7 13v5m-4 0h8M8 12l3-4 3 2 2-3"/></svg>'
  };
  const out = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>';

  const actions={github:'코드 보기',paper:'논문 보기',poster:'포스터 보기',project:'소개 보기',demo:'데모 보기'};
  function sourceLink(key, url, title) {
    let action = actions[key];
    if (key === 'huggingface') {
      const section = new URL(url).pathname.split('/')[1];
      action = section === 'datasets' ? '데이터 보기' : section === 'spaces' ? '데모 보기' : '모델 보기';
    }
    return `<a aria-label="${action} · ${escape(title)} (${labels[key]})" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${action} ${out}</a>`;
  }
  function metrics(links){
    const keys=new Set();
    for(const link of Object.values(links||{})){
      if(!https(link))continue;
      const url=new URL(link);
      const parts=url.pathname.split('/').filter(Boolean);
      const host=url.hostname;
      if(['doi.org','dx.doi.org'].includes(host)){
        let doi;
        try{doi=decodeURIComponent(url.pathname.slice(1)).toLowerCase();}catch{continue;}
        if(/^10\.\d{4,9}\/\S{1,240}$/.test(doi))keys.add('doi:'+doi);
      }else if(host==='github.com'&&parts.length>=2&& !['orgs','topics','users','search'].includes(parts[0])){
        keys.add('github:'+parts[0]+'/'+parts[1].replace(/\.git$/i,''));
      }else if(host==='huggingface.co'&&parts.length>=2){
        if(parts[0]==='datasets'&&parts.length>=3)keys.add('dataset:'+parts[1]+'/'+parts[2]);
        else if(!['spaces','datasets','collections','papers','docs','models'].includes(parts[0]))keys.add('model:'+parts[0]+'/'+parts[1]);
      }
    }
    return [...keys].map(key=>`<span class="impact" data-metric="${escape(key)}" hidden></span>`).join('');
  }
  function card(work) {
    const { title, authors, date, summary, links } = work;
    const keys = Object.keys(links);
    const type = links.huggingface ? 'huggingface' : links.github ? 'github' : links.poster ? 'poster' : keys[0];
    const tags = keys.map(k => ['github','huggingface'].includes(k) ? k : 'other');
    if (links.project && new URL(links.project).hostname === 'github.com') tags.push('github');
    const titleIcon = icon[type] || (type === 'project' && tags.includes('github') ? icon.github : icon.poster);
    return `<article class="work work-${type}" data-item data-type="${tags.join(' ')}" data-year="${date.slice(0,4)}">
      <div class="work-meta"><span class="platform">${titleIcon}${labels[type]}</span><time datetime="${date}">${date.replaceAll('-','.')}</time></div>
      <div class="work-text"><h3>${escape(title)}</h3><div class="authors">${escape(authors).replace(/,\s*/g,' · ')}</div>
      <p>${escape(summary)}</p>${metrics(links)}</div>
      <div class="sources">${keys.map(key => sourceLink(key, links[key], title)).join('')}</div>
    </article>`;
  }
  return { escape, labels, validStamp, validate, card, https, metrics };
})();
if (typeof module !== 'undefined') module.exports = Works;
