// Map polygons from Natural Earth 1:50m, with no remote tiles or location requests.
const AtlasBase=(()=>{
  const url=new URL('world-data.js',document.currentScript.src);
  let pending;
  function load(){
    if(!pending)pending=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=url;
      script.onerror=()=>{pending=null;reject(Error('지도 데이터를 열 수 없습니다.'));};
      script.onload=()=>resolve(paths(window.labWorld));
      document.head.append(script);
    });
    return pending;
  }
  function paths(geography){
    return geography.map(poly=>{
     let xmin=180,xmax=-180,ymin=90,ymax=-90;
     const path=new Path2D();
     for(const ring of poly){
      for(let i=0;i<ring.length;i+=2){
       const x=ring[i]/1000,y=ring[i+1]/1000;
       if(i===0)path.moveTo(x,y);else path.lineTo(x,y);
       xmin=Math.min(x,xmin);xmax=Math.max(x,xmax);ymin=Math.min(y,ymin);ymax=Math.max(y,ymax);
      }
      path.closePath();
     }
     return {xmin,xmax,ymin,ymax,path};
    });
  }

  function draw(canvas,regions,{cx,cy,scale,aspect,w,h}){
    const ctx=canvas.getContext('2d');
    const xy=([lon,lat])=>[w/2+(lon-cx)*scale*aspect,h/2-(lat-cy)*scale];
    const line=(x1,y1,x2,y2,color)=>{
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();
    };
    const dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const water=ctx.createLinearGradient(0,0,w,h);water.addColorStop(0,'#d8edfb');water.addColorStop(1,'#bedff6');ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
    const sx=scale*aspect;
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(sx,-scale);ctx.translate(-cx,-cy);
    ctx.fillStyle='#f6f7ee';ctx.strokeStyle='#b6cccb';ctx.lineWidth=.85/scale;ctx.lineJoin='round';
    for(const {xmin,xmax,ymin,ymax,path} of regions){
     if(xmax<cx-w/2/sx||xmin>cx+w/2/sx||ymax<cy-h/2/scale||ymin>cy+h/2/scale)continue;
     if((xmax-xmin)*scale<.65&&(ymax-ymin)*scale<.65)continue;
     ctx.fill(path,'evenodd');ctx.stroke(path);
    }
    ctx.restore();
    const step=scale>45?1:scale>9?5:30;
    for(let x=-180;x<=180;x+=step){const u=xy([x,0])[0];line(u,0,u,h,'#3c7ab512')}
    for(let y=-90;y<=90;y+=step){const v=xy([0,y])[1];line(0,v,w,v,'#3c7ab512')}
    return xy;
  }
  return {load,draw};
})();
