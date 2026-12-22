'use strict';
window.PhotoAtlas={
  mount(album,enlarge){
    const root=album.querySelector('#atlas');
    if(!root||typeof AtlasBase==='undefined')return;
    const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
    const canvas=$('#earth'),ctx=canvas.getContext('2d'),map=$('.map'),pins=$('#pins');
    if(!ctx)return;
    const toggle=album.querySelector('#map-toggle'),list=$('#placeList'),thumbs=$('#thumbs');
    const events=[...album.querySelectorAll('[data-place]')].map(card=>{
      const place=JSON.parse(card.dataset.place);
      const photos=[...card.querySelector('template').content.querySelectorAll('img')].map(p=>({url:p.getAttribute('src'),alt:p.alt}));
      return {card,place,photos,year:card.dataset.albumYear,title:card.querySelector('.album-title').textContent,
        date:card.querySelector('.album-date').textContent};
    });
    if(!events.length)return;
    const home=[128.69,35.24];
    const coords=p=>[p.lng,p.lat];
    const domestic=p=>p.country==='대한민국'&&p.lat>=32&&p.lat<=39&&p.lng>=124&&p.lng<=132;
    const asia=p=>domestic(p)||(p.lng>=60&&p.lng<=160&&p.lat>=-12&&p.lat<=56);
    const scope=p=>domestic(p)?'kr':asia(p)?'asia':'world';
    const name=p=>p.city===p.country?p.city:p.country+' · '+p.city;
    const key=p=>JSON.stringify([p.country,p.city,p.lat,p.lng]);
    const eventTitle=a=>{
      const [title,suffix]=a.title.split(' · ');
      return suffix&&(suffix===a.place.country||suffix===a.place.city||suffix===a.place.country+' '+a.place.city)?title:a.title;
    };
    const visible=(p,type)=>type==='world'||(type==='kr'?domestic(p):asia(p));
    let groups=[],current,regions,xy,frame=0,range='asia',expanded=true,ready=false;
    let w,h,cx,cy,scale,aspect,base;
    const active=()=>groups.find(g=>g.events.includes(current));
    const drawLine=(x,y,u,v)=>{
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
      ctx.strokeStyle='#6082a6';ctx.lineWidth=1.25;ctx.stroke();
    };
    function route(a,b,active){
     const [x,y]=xy(a),[u,v]=xy(b);
     const mx=(x+u)/2+(v-y)*.22,my=(y+v)/2-(u-x)*.22;
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(mx,my,u,v);
     ctx.setLineDash(active?[5,5]:[4,5]);ctx.lineWidth=active?2:1.35;ctx.strokeStyle=active?'#1b68e8':'#719ab7';ctx.stroke();ctx.setLineDash([]);
     if(active){
      const t=.38,s=1-t;
      ctx.save();ctx.translate(x*s*s+2*s*t*mx+u*t*t,y*s*s+2*s*t*my+v*t*t);
      ctx.rotate(Math.atan2(s*(my-y)+t*(v-my),s*(mx-x)+t*(u-mx))+.7854);
      const plane=new Path2D('M-8 -2L-6 -4L2 -4L7 -9Q11 -12 9 -7L4 -2L4 6L2 8L-1 2L-5 6L-5 9L-7 10L-8 7L-11 6L-10 4L-7 4L-3 0Z');
      ctx.lineWidth=2.5;ctx.strokeStyle='white';ctx.stroke(plane);ctx.fillStyle='#105add';ctx.fill(plane);ctx.restore();
     }
    }
    function view(type){
      range=type;
      if(root.hidden||!regions)return;
      for(const b of all('[data-range]'))b.setAttribute('aria-pressed',b.dataset.range===type);
      w=map.clientWidth;h=map.clientHeight;
      if(!w||!h)return;
      if(type==='world'){
        cx=0;cy=0;aspect=1;scale=Math.min((w-18)/360,(h-40)/180);
      }else{
        const local=type==='kr';
        cx=local?128:118.6;cy=local?35.55:(w<650?29.8:27);
        aspect=local ? .82 : .88;
        scale=local?Math.min(h/6.96,w/5.6):Math.min(h/(w<650?37.5:36),w/27);
        // Keep new destinations in frame, including cities outside the original albums.
        for(const {place:p} of groups.filter(g=>visible(g.place,type))){
          scale=Math.min(scale,(w/2-24)/(Math.abs(cx-p.lng)*aspect||.001),
            (h/2-48)/(Math.abs(cy-p.lat)||.001));
        }
      }
      base=scale;
      draw(true);
    }

    // Place photo labels close to their anchor, keeping zoom controls and other labels clear.
    const offsets=[[1,-.15],[-1,-.15],[1,.65],[-1,.65],[0,-1],[0,1],[1,-1],[-1,-1]];
    function position(button,x,y,used,large){
      const bw=button.offsetWidth,bh=button.offsetHeight;
      function free(left,top){
        return left>=4&&top>=4&&left+bw<w-4&&top+bh<h-4&&
          !used.some(r=>left+bw+4>r.x&&left<r.x+r.w+4&&top+bh+4>r.y&&top<r.y+r.h+4);
      }
      function place(left,top){
        used.push({x:left,y:top,w:bw,h:bh});
        button.style.left=left+'px';button.style.top=top+'px';
      }
      if(large&&free(x-bw/2,y-bh-13))return place(x-bw/2,y-bh-13);
      button.className=button.className.replace('pin','town');
      const width=button.offsetWidth,height=button.offsetHeight;
      for(const radius of [1,1.55,2.1,2.8,3.5]){
        for(const [dx,dy] of offsets){
          const u=x+dx*radius*(width/2+16),v=y+dy*radius*(height/2+25);
          const left=u-width/2,top=v-height/2;
          if(left<3||top<3||left+width>w-3||top+height>h-3||
            used.some(r=>left+width+4>r.x&&left<r.x+r.w+4&&top+height+4>r.y&&top<r.y+r.h+4))continue;
          drawLine(x,y,u,v);
          used.push({x:left,y:top,w:width,h:height});
          button.style.left=left+'px';button.style.top=top+'px';
          return;
        }
      }
      // Densely packed places remain selectable via the region list.
      button.hidden=true;
    }
    function draw(rebuild=false){
      if(!regions||root.hidden||!w)return;
      xy=AtlasBase.draw(canvas,regions,{cx,cy,scale,aspect,w,h});
      const domesticEvents=groups.filter(g=>domestic(g.place)).flatMap(g=>g.events);
      const markers=groups.filter(g=>visible(g.place,range)&&(range==='kr'||!domestic(g.place)));
      if(range!=='kr'&&domesticEvents.length)markers.push({place:{city:'대한민국',lng:home[0],lat:home[1]},events:domesticEvents,cluster:true});
      const selected=g=>g.events.includes(current);
      markers.sort((a,b)=>Number(selected(b))-Number(selected(a)));
      if(range==='asia'){
        for(const g of markers)if(!g.cluster)route(home,coords(g.place),selected(g));
      }
      const rect=map.getBoundingClientRect();
      const used=[$('.ranges'),$('.zoom'),list,$('.credit')].map(el=>{
        const r=el.getBoundingClientRect();return {x:r.left-rect.left,y:r.top-rect.top,w:r.width,h:r.height};
      });
      if(rebuild)pins.replaceChildren();
      const points=[];
      markers.forEach((g,i)=>{
        const [x,y]=xy(coords(g.place)),isActive=selected(g);
        let b=pins.children[i];
        if(!b){
          b=document.createElement('button');b.type='button';
          const img=new Image(),label=document.createElement('span');
          img.src=(isActive?current:g.events[0]).photos[0].url;img.alt='';
          label.textContent=g.place.city;
          if(g.events.length>1){
            const n=document.createElement('small');n.textContent=g.events.length;label.append(n);
          }
          b.title=g.place.city+' · 행사 '+g.events.length+'개';
          b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',isActive);
          b.append(img,label);pins.append(b);
          b.onclick=()=>{
            const event=isActive?current:g.events[0];
            select(event,g.cluster?'kr':range==='world'?scope(g.place):range);
          };
        }
        b.hidden=x<0||x>w||y<0||y>h;
        if(b.hidden)return;
        const large=range==='asia'&&markers.length<=7;
        b.className=(large?'pin':'town')+(isActive?' active':'');
        position(b,x,y,used,large);
        points.push([x,y,isActive]);
      });
      for(const [x,y,on] of points){
        ctx.fillStyle=on?'#1661ee':'#254c74';ctx.strokeStyle='#fff';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(x,y,on?6:4.5,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
    }
    function photo(index){
      const count=current.photos.length;
      frame=(index+count)%count;
      const p=current.photos[frame];
      $('#heroImg').src=p.url;$('#heroImg').alt=p.alt;
      $('#photoCount').textContent=(frame+1)+' / '+count;
      for(const b of all('.prev,.next'))b.hidden=count===1;
      [...thumbs.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===frame));
      const a=thumbs.children[frame];
      thumbs.scrollLeft=a.offsetLeft-thumbs.clientWidth/2+a.offsetWidth/2;
    }
    function detail(){
      const group=active(),p=group.place;
      list.value=groups.indexOf(group);
      $('#locationName').textContent=name(p);
      $('#eventTitle').textContent=eventTitle(current);
      $('.where time').textContent=current.date;
      const options=$('#otherEvents');
      options.hidden=group.events.length<2;
      options.replaceChildren(new Option('행사 '+group.events.length+'개',''));
      options.firstChild.disabled=true;
      group.events.forEach((a,i)=>options.add(new Option(a.date+' · '+a.title,i)));
      options.selectedIndex=0;
      options.onchange=()=>select(group.events[+options.value],range);
      thumbs.replaceChildren();
      current.photos.forEach((p,i)=>{
        const b=document.createElement('button'),img=new Image();
        img.src=p.url;img.alt='';b.append(img);b.setAttribute('aria-label',(i+1)+'번째 사진 보기');
        b.onclick=()=>photo(i);thumbs.append(b);
      });
      photo(0);
    }
    function select(a,type){
      current=a;detail();view(type);
    }
    list.onchange=()=>{const g=groups[+list.value];select(g.events[0],scope(g.place));};
    $('#big').onclick=()=>enlarge(current.card,frame);
    $('#showAlbum').onclick=()=>current.card.querySelector('.album-cover').click();
    $('.next').onclick=()=>photo(frame+1);
    $('.prev').onclick=()=>photo(frame-1);
    const hero=$('.atlas-hero');
    let start;
    hero.addEventListener('touchstart',e=>start=e.touches[0],{passive:true});
    hero.addEventListener('touchend',e=>{
      const t=e.changedTouches[0],dx=t.clientX-start.clientX;
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(t.clientY-start.clientY))photo(frame+(dx>0?-1:1));
    },{passive:true});
    for(const b of all('[data-range]'))b.onclick=()=>{
      const type=b.dataset.range;
      const target=visible(current.place,type)?current:groups.find(g=>visible(g.place,type)).events[0];
      select(target,type);
    };
    function zoom(f){
      const next=Math.min(base*12,Math.max(base,scale*f));
      if(next===base)return view(range);
      if(f>1){
        const [lon,lat]=coords(current.place);
        cx=lon+(cx-lon)*scale/next;cy=lat+(cy-lat)*scale/next;
      }
      scale=next;draw();
    }
    $('#plus').onclick=()=>zoom(1.45);$('#minus').onclick=()=>zoom(1/1.45);
    $('#atlas-reset').onclick=()=>view(range);
    let drag;
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,cx,cy];};
    canvas.onpointermove=e=>{
      if(!drag)return;
      cx=Math.max(-180,Math.min(180,drag[2]-(e.clientX-drag[0])/(scale*aspect)));
      cy=Math.max(-90,Math.min(90,drag[3]+(e.clientY-drag[1])/scale));
      draw();
    };
    canvas.onlostpointercapture=()=>drag=null;
    function refresh(){
      toggle.hidden=!groups.length;
      root.hidden=!expanded||!groups.length;
      toggle.setAttribute('aria-pressed',expanded);
      toggle.querySelector('span').textContent=expanded?'지도 접기':'지도 보기';
      if(root.hidden||!ready)return;
      detail();view(range);
      if(!regions)AtlasBase.load().then(data=>{regions=data;view(range);}).catch(()=>{
        root.hidden=true;expanded=false;toggle.setAttribute('aria-pressed','false');
        toggle.querySelector('span').textContent='지도 다시 열기';
      });
    }
    toggle.onclick=()=>{expanded=!expanded;refresh()};
    new ResizeObserver(()=>{if(!root.hidden&&(map.clientWidth!==w||map.clientHeight!==h))view(range)}).observe(map);
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){ready=true;observer.disconnect();refresh();}
    },{rootMargin:'500px'});
    observer.observe(album);
    return {filter(year){
      const grouped=new Map();
      for(const event of events){
        if(year&&event.year!==year)continue;
        const id=key(event.place);
        if(!grouped.has(id))grouped.set(id,{place:event.place,events:[]});
        grouped.get(id).events.push(event);
      }
      groups=[...grouped.values()];
      list.replaceChildren();
      groups.forEach((g,i)=>list.add(new Option(name(g.place)+' ('+g.events.length+')',i)));
      for(const b of all('[data-range]'))b.disabled=!groups.some(g=>visible(g.place,b.dataset.range));
      if(groups.length){
        const group=groups.find(g=>current&&key(g.place)===key(current.place))||groups.find(g=>!domestic(g.place))||groups[0];
        current=group.events[0];
        range=groups.some(g=>!asia(g.place))?'world':groups.every(g=>domestic(g.place))?'kr':'asia';
      }
      refresh();
    }};
  }
};
