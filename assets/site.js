(() => {
  const menu = document.querySelector('.menu-toggle');
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.querySelector('nav').classList.toggle('open',open);
  }
  menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', ev => {
    if (!ev.target.closest('.site-header')) toggleMenu(false);
  });

  const gallery = document.querySelector('.gallery');
  if (gallery) {
    const photos = gallery.querySelectorAll('figure');
    let active=0;
    function showPhoto(step) {
      if (photos.length < 2) return;
      photos[active].hidden = true;
      active = (active+step+photos.length)%photos.length;
      photos[active].hidden = false;
      gallery.querySelector('#slide-index').textContent = String(active+1).padStart(2,'0');
    }
    gallery.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>showPhoto(Number(btn.dataset.step))));
    gallery.addEventListener('keydown', ev=>{
      if (ev.key === 'ArrowLeft') showPhoto(-1);
      if (ev.key === 'ArrowRight') showPhoto(1);
    });
    let startX;
    gallery.addEventListener('touchstart', ev => { startX = ev.changedTouches[0].clientX; },{passive:true});
    gallery.addEventListener('touchend', ev => {
      const dx = ev.changedTouches[0].clientX-startX;
      if (Math.abs(dx)>55) showPhoto(dx>0?-1:1);
    });
  }

  const rosterQuery = document.querySelector('#member-name');
  if (rosterQuery) {
    const dir=document.querySelector('#directory');
    const tabs=[...dir.querySelectorAll('[data-group-filter]')];
    const people=[...dir.querySelectorAll('[data-group]')];
    const panel=document.querySelector('.member-panel');
    const heading=dir.querySelector('.directory-head');
    const mobile=window.matchMedia('(max-width: 850px)');
    let group=people[0]?.dataset.group || 'student';
    let selected;
    const tidy=s=>s.toLowerCase().normalize('NFC').replace(/[.\s-]/g,'');
    function activate(person,jump=false) {
      selected=person;
      panel.hidden=!person;
      for(const row of people){
        const active=row===person;
        row.setAttribute('aria-pressed',active);
        document.getElementById(row.getAttribute('aria-controls')).hidden=!active;
      }
      if(!jump || !person)return;
      if(mobile.matches){
        panel.scrollIntoView({block:'start'});
        document.getElementById(person.getAttribute('aria-controls')).focus({preventScroll:true});
      } else if(panel.getBoundingClientRect().top < document.querySelector('.site-header').offsetHeight){
        panel.scrollIntoView({block:'start'});
      }
    }
    function showMembers(search=false){
      const term=tidy(rosterQuery.value);
      const matches=people.filter(p=>tidy(p.dataset.name).includes(term));
      if(search && matches.length && !matches.some(p=>p.dataset.group===group))group=matches[0].dataset.group;
      for(const tab of tabs){
        const key=tab.dataset.groupFilter;
        tab.setAttribute('aria-pressed',key===group);
        tab.querySelector('span').textContent=matches.filter(p=>p.dataset.group===key).length;
      }
      for(const p of people) p.hidden=p.dataset.group!==group || !matches.includes(p);
      const first=people.find(p=>!p.hidden);
      document.querySelector('#no-people').hidden=!!first;
      heading.hidden=!first;
      heading.children[1].textContent=group==='student'?'과정 · 학년':'졸업 연도';
      dir.querySelector('.directory-caption').hidden=!first;
      activate(selected && !selected.hidden?selected:first);
    }
    people.forEach(p=>p.addEventListener('click',()=>activate(p,true)));
    rosterQuery.addEventListener('input',()=>showMembers(true));
    tabs.forEach(tab=>tab.addEventListener('click',()=>{
      group=tab.dataset.groupFilter;
      if(tab.querySelector('span').textContent==='0')rosterQuery.value='';
      showMembers();
    }));
    document.querySelector('#no-people button').addEventListener('click',()=>{
      rosterQuery.value='';
      showMembers();
      rosterQuery.focus();
    });
    document.querySelector('#to-directory').addEventListener('click',()=>{
      dir.scrollIntoView({block:'start'});
      selected?.focus({preventScroll:true});
    });
    showMembers();
  }
  const section = document.querySelector('.searchable');
  if (!section) return;
  const query = document.querySelector('#query');
  const year = document.querySelector('#year');
  const chips = [...section.querySelectorAll('[data-filter]')];
  const more = section.querySelector('.more-rows');
  const normalize = s=>s.toLowerCase().normalize('NFC').replace(/\s+/g,'');
  const items = [...section.querySelectorAll('[data-item]')].map(el=>({
    el, text:normalize(el.textContent), type:el.dataset.type.split(' '), year:el.dataset.year
  }));
  const limit = Number(section.dataset.limit);
  const params = new URLSearchParams(location.search);
  let selected = chips.find(b=>b.dataset.filter===params.get('type')) || chips[0];
  query.value = params.get('q') || '';
  year.value = [...year.options].some(o=>o.value===params.get('year')) ? params.get('year') : '';
  let count = limit;
  function render(reset=true, save=true) {
    if(reset) count=limit;
    let found=0;
    const term=normalize(query.value);
    const filter=selected.dataset.filter;
    for (const item of items) {
      const matches = (!filter || item.type.includes(filter)) &&
        (!year.value || item.year===year.value) && item.text.includes(term);
      item.el.hidden = !matches || ++found>count;
    }
    chips.forEach(b=>b.setAttribute('aria-pressed',b===selected));
    more.hidden = found<=count;
    section.querySelector('#total').textContent = `총 ${found}건`;
    section.querySelector('.empty').hidden = found>0;
    if (save && location.protocol!=='file:') {
      const url = new URL(location.href);
      url.hash='';
      for(const [k,v] of Object.entries({q:query.value,type:filter,year:year.value}))
        v ? url.searchParams.set(k,v) : url.searchParams.delete(k);
      history.replaceState(null,'',url);
    }
  }
  function reset(){
    query.value=year.value='';
    selected=chips[0];
  }
  chips.forEach(b=>b.addEventListener('click',()=>{selected=b;render();}));
  query.addEventListener('input',()=>render());
  year.addEventListener('change',()=>render());
  section.querySelector('#reset').addEventListener('click',()=>{reset();render();query.focus();});
  more.addEventListener('click',()=>{
    count+=limit;
    render(false);
  });
  function openStory(){
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.matches('details[data-item]')) return;
    if(target.hidden){ reset(); count=items.length; render(false,false); }
    target.open=true;
    target.scrollIntoView({block:'center'});
  }
  render(true,false);
  openStory();
  window.addEventListener('hashchange',openStory);
})();
