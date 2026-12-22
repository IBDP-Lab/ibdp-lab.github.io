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

  function bindPhotos(root,step) {
    root.querySelectorAll('[data-step]').forEach(btn=>btn.addEventListener('click',()=>step(Number(btn.dataset.step))));
    root.addEventListener('keydown',ev=>{
      if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
        ev.preventDefault();
        step(ev.key==='ArrowLeft'?-1:1);
      }
    });
    let start;
    root.addEventListener('touchstart',ev=>{start=ev.changedTouches[0];},{passive:true});
    root.addEventListener('touchend',ev=>{
      if(!start)return;
      const t=ev.changedTouches[0],dx=t.clientX-start.clientX;
      if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(t.clientY-start.clientY))step(dx>0?-1:1);
      start=null;
    });
  }
  const album=document.querySelector('#album');
  if(album){
    const filters=[...album.querySelectorAll('[data-album-filter]')];
    const cards=[...album.querySelectorAll('.album-event')];
    const more=album.querySelector('.album-more'),batch=6;
    const view=album.querySelector('.event-view'),grid=view.querySelector('.event-photos');
    const lightbox=album.querySelector('.lightbox'),image=lightbox.querySelector('img');
    let year='',limit=batch,images=[],active=0;
    const atlas=window.PhotoAtlas?.mount(album,(card,index)=>{
      const frames=document.importNode(card.querySelector('template').content,true);
      images=[...frames.querySelectorAll('img')];
      view.querySelector('h3').textContent=card.querySelector('.album-title').textContent;
      for(const b of lightbox.querySelectorAll('[data-step]'))b.hidden=images.length<2;
      display(index);
      lightbox.showModal();
    });
    function filter(){
      let count=0,photos=0;
      for(const card of cards){
        const match=!year||card.dataset.albumYear===year;
        if(match){
          count++;
          photos+=card.querySelector('template').content.childElementCount;
        }
        card.hidden=!match||count>limit;
      }
      more.hidden=count<=limit;
      atlas?.filter(year);
      for(const btn of filters)btn.setAttribute('aria-pressed',btn.dataset.albumFilter===year);
      album.querySelector('.album-count').textContent=`행사 ${count}개 · 사진 ${photos}장`;
    }
    for(const btn of filters)btn.onclick=()=>{
      year=btn.dataset.albumFilter;
      limit=batch;
      filter();
    };
    more.onclick=()=>{
      const first=cards.filter(c=>!year||c.dataset.albumYear===year)[limit];
      limit+=batch;
      filter();
      first?.querySelector('button').focus({preventScroll:true});
    };
    filter();
    function display(index){
      active=(index+images.length)%images.length;
      const photo=images[active];
      image.src=photo.src;image.alt=photo.alt;
      lightbox.querySelector('b').textContent=view.querySelector('h3').textContent;
      lightbox.querySelector('.photo-info span').textContent=`${active+1} / ${images.length}`;
    }
    for(const card of cards){
      card.querySelector('.album-cover').onclick=()=>{
        grid.replaceChildren(document.importNode(card.querySelector('template').content,true));
        images=[...grid.querySelectorAll('img')];
        view.querySelector('h3').textContent=card.querySelector('.album-title').textContent;
        view.querySelector('.event-heading span').textContent=card.querySelector('.album-date').textContent+(card.querySelector('.album-place')?.textContent||'')+' · 사진 '+images.length+'장';
        for(const btn of lightbox.querySelectorAll('[data-step]'))btn.hidden=images.length<2;
        view.showModal();
        view.scrollTop=0;
      };
    }
    grid.onclick=ev=>{
      const thumb=ev.target.closest('button');
      if(!thumb)return;
      display(images.indexOf(thumb.querySelector('img')));
      lightbox.showModal();
    };
    bindPhotos(lightbox,step=>display(active+step));
    view.querySelector('.event-close').onclick=()=>view.close();
    lightbox.querySelector('.close-photo').onclick=()=>lightbox.close();
    for(const modal of [view,lightbox])modal.addEventListener('click',ev=>{
      if(ev.target!==modal)return;
      const r=modal.getBoundingClientRect();
      if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)modal.close();
    });
    view.addEventListener('close',()=>{if(!view.open){grid.replaceChildren();images=[];}});
  }
  const wall=document.querySelector('.photo-wall');
  if(wall){
    const grid=wall.querySelector('.photo-grid'),toggle=wall.querySelector('.slideshow');
    const dialog=wall.querySelector('dialog'),large=dialog.querySelector('img');
    const cells=[...grid.querySelectorAll('button')];
    const images=[...grid.querySelectorAll('img'),...wall.querySelector('template').content.querySelectorAll('img')];
    const order=[0,2,3,1].filter(i=>i<cells.length);
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const dates=images.map(img=>img.dataset.date);
    let deck=photoOrder(dates);
    let active=0,cycle=0,playing=!motion.matches,timer,hover=false;
    function createImage(index){
      // Template nodes must belong to this document to preload before insertion.
      const img=document.importNode(images[index],false);
      img.src=img.dataset.src;
      return img;
    }
    for(const cell of cells){
      const index=deck.shift();
      replaceCell(cell,index,createImage(index),false);
    }
    function display(index){
      active=(index+images.length)%images.length;
      const img=images[active];
      large.src=img.dataset.src;large.alt=img.alt;
      dialog.querySelector('b').textContent=img.dataset.title;
      dialog.querySelector('time').textContent=img.dataset.date;
    }
    function replaceCell(cell,index,img,animate=true){
      cell.dataset.index=index;
      cell.setAttribute('aria-label',img.dataset.title+' 크게 보기');
      cell.querySelector('span').textContent=img.dataset.title;
      cell.querySelector('img').replaceWith(img);
      const frame=()=>img.classList.toggle('portrait',img.naturalWidth<img.naturalHeight);
      if(img.complete)frame();else img.addEventListener('load',frame,{once:true});
      if(animate&&!motion.matches)img.animate([{opacity:.35},{opacity:1}],{duration:700});
    }
    let swaps=0;
    function tick(){
      cycle=(cycle+1)%order.length;
      const slot=order[cycle];
      grid.dataset.feature=slot;
      if(images.length<=4){
        if(cycle===0 || (cycle===2 && images.length===4)){
          const a=cells[swaps%cells.length],b=cells[(swaps+1)%cells.length];
          swaps++;
          const i=Number(a.dataset.index),j=Number(b.dataset.index);
          replaceCell(a,j,createImage(j));
          replaceCell(b,i,createImage(i));
        }
        return;
      }
      const visible=cells.map(c=>Number(c.dataset.index));
      if(!deck.length)deck=photoOrder(dates,visible);
      const pos=deck.findIndex(i=>!visible.includes(i));
      if(pos===-1){deck=photoOrder(dates,visible);return;}
      const index=deck[pos],incoming=createImage(index);
      incoming.onload=()=>{
        if(!playing || dialog.open || document.hidden || hover || grid.querySelector(':focus-visible') || grid.dataset.feature!==String(slot) || deck[pos]!==index)return;
        deck.splice(pos,1);
        replaceCell(cells[slot],index,incoming);
      };
      incoming.onerror=()=>{if(deck[pos]===index)deck.splice(pos,1);};
    }
    function schedule(){
      clearInterval(timer);
      if(!toggle)return;
      toggle.classList.toggle('playing',playing);
      toggle.setAttribute('aria-label',playing?'사진 자동 재생 일시정지':'사진 자동 재생');
      if(playing && !document.hidden && !dialog.open && !hover && !grid.querySelector(':focus-visible'))
        timer=setInterval(tick,3500);
    }
    for(const cell of cells)cell.onclick=()=>{
      display(Number(cell.dataset.index));dialog.showModal();schedule();
    };
    bindPhotos(dialog,step=>display(active+step));
    dialog.querySelector('.close-photo').onclick=()=>dialog.close();
    dialog.addEventListener('click',ev=>{if(ev.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{hover=grid.matches(':hover')&&matchMedia('(hover:hover)').matches;schedule();});
    grid.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse'){hover=true;schedule();}});
    grid.addEventListener('pointerleave',()=>{hover=false;schedule();});
    grid.addEventListener('focusin',schedule);
    grid.addEventListener('focusout',()=>queueMicrotask(schedule));
    toggle?.addEventListener('click',()=>{playing=!playing;schedule();});
    motion.addEventListener('change',()=>{if(motion.matches){playing=false;schedule();}});
    document.addEventListener('visibilitychange',schedule);
    schedule();
  }

  const dir=document.querySelector('#directory');
  if (dir) {
    const tabs=[...dir.querySelectorAll('[data-group-filter]')];
    const people=[...dir.querySelectorAll('[data-group]')];
    const panel=document.querySelector('.member-panel');
    const heading=dir.querySelector('.directory-head');
    const mobile=window.matchMedia('(max-width: 850px)');
    const requested=new URLSearchParams(location.search).get('member');
    let selected=people.find(row=>row.dataset.name===requested);
    let group=selected?.dataset.group||people[0]?.dataset.group||'student';
    function activate(person,jump=false) {
      selected=person;
      if(location.protocol!=='file:'){
        const url=new URL(location.href);
        if(person&&person!==people[0])url.searchParams.set('member',person.dataset.name);
        else url.searchParams.delete('member');
        history.replaceState(null,'',url);
      }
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
    function showMembers(){
      for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.groupFilter===group);
      for(const p of people)p.hidden=p.dataset.group!==group;
      const first=people.find(p=>!p.hidden);
      document.querySelector('#no-people').hidden=!!first;
      heading.hidden=!first;
      heading.children[1].textContent=group==='student'?'과정 · 학년/학기':'졸업 연도';
      dir.querySelector('.directory-caption').hidden=!first;
      activate(selected && !selected.hidden?selected:first);
    }
    people.forEach(p=>p.addEventListener('click',()=>activate(p,true)));
    tabs.forEach(tab=>tab.addEventListener('click',()=>{
      group=tab.dataset.groupFilter;
      showMembers();
    }));
    document.querySelector('#to-directory').addEventListener('click',()=>{
      dir.scrollIntoView({block:'start'});
      selected?.focus({preventScroll:true});
    });
    showMembers();
    if(requested&&selected?.dataset.name===requested&&mobile.matches)panel.scrollIntoView({block:'start'});
  }
  const demos=document.getElementById('demo-day');
  if(demos){
    const tabs=[...document.querySelectorAll('.work-tabs a')];
    const years=document.getElementById('demo-year');
    const events=[...demos.querySelectorAll('.demo-event')];
    function chooseYear(){
      for(const event of events)event.hidden=!!years.value&&event.dataset.edition!==years.value;
      const first=events.find(event=>!event.hidden);
      if(first && !events.some(event=>!event.hidden&&event.open))first.open=true;
    }
    function showTab(){
      const event=events.find(el=>'#'+el.id===location.hash);
      const demo=!!event||location.hash==='#demo-day';
      demos.hidden=!demo;
      document.getElementById('projects').hidden=demo;
      tabs.forEach((tab,i)=>tab.setAttribute('aria-current',String(i===Number(demo))));
      if(event){
        years.value='';chooseYear();
        events.forEach(el=>el.open=el===event);
        requestAnimationFrame(()=>event.scrollIntoView({block:'start'}));
      }
    }
    for(const tab of tabs)tab.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||location.protocol==='file:')return;
      e.preventDefault();
      history.pushState(null,'',tab.hash);
      showTab();
    };
    years.onchange=()=>{
      chooseYear();
      if(location.protocol!=='file:')history.replaceState(null,'','#demo-day');
    };
    window.addEventListener('hashchange',showTab);
    showTab();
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

// Only the public site can load a configured analytics provider.
if(location.origin==='https://ibdp-lab.github.io' && navigator.doNotTrack!=='1' && !navigator.globalPrivacyControl){
  fetch('/assets/visits.json',{credentials:'omit',cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(({id})=>{
    if(!id)return;
    const script=document.createElement('script');
    script.async=true;
    script.referrerPolicy='origin';
    if(/^[a-f0-9]{32}$/i.test(id)){
      script.src='https://static.cloudflareinsights.com/beacon.min.js';
      script.dataset.cfBeacon=JSON.stringify({token:id,spa:false});
    }else if(/^G-[A-Z0-9]{6,20}$/.test(id)){
      script.src='https://www.googletagmanager.com/gtag/js?id='+id;
      window.dataLayer=window.dataLayer||[];
      function gtag(){window.dataLayer.push(arguments);}
      gtag('js',new Date());
      gtag('config',id,{page_location:location.origin+location.pathname,allow_google_signals:false,allow_ad_personalization_signals:false});
    }else return;
    document.head.append(script);
  }).catch(()=>{});
}