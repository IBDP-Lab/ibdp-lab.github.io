// A projected surface of samples, with a sparse graph drawn over the near side.
(() => {
  const canvas = document.querySelector('#graph');
  const ctx = canvas.getContext('2d');
  const { sin, cos, exp, pow, PI } = Math;
  const bump = x => exp(-x*x);
  const W = 1000, H = 560;
  let seed;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296);
  // Multiple ridgelines run across the surface at different distances.
  function surface(u,v) {
    const x = u*W + v*52;
    const y = 360 + 120*v
      - (165-88*v)*bump((u-.49+.135*v)/.15)
      - (145+42*v)*bump((u-.95+.13*v)/.18)
      + 53*sin(u*10+v*3.2-1.2) + 27*cos(6*v+u*10)
      - 46*bump((u-.18-.06*v)/.09);
    return [x, y];
  }

  function circle(x,y,r,fill) {
    ctx.fillStyle=fill;
    ctx.beginPath();
    ctx.arc(x,y,r,0,PI*2);
    ctx.fill();
  }
  function stroke(x,y,X,Y,width,color) {
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(X,Y);
    ctx.stroke();
  }
  function draw(){
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.max(1.5, Math.min(devicePixelRatio || 1, 2.5));
    canvas.width = Math.round(rect.width*dpr);
    canvas.height = Math.round(rect.height*dpr);
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    seed = 608;
    // Fine background dust and the distant network.
    for(let i=0;i<1550;i++){
      const x=random()*W, y=random()*H;
      circle(x,y,.25+random()*.9,`rgba(39,116,239,${.05+random()*.25})`);
    }
    for(let j=0;j<=95;j++){
      const v=j/47.5-1;
      const alpha = .3+.5*(v+1)*.5;
      const hue = j%7 === 0 ? '0,186,255' : j<35 ? '30,122,250' : '12,87,239';
      ctx.beginPath();
      for(let k=0;k<=290;k++) {
        const [x,y] = surface(k/252-.08,v);
        ctx.lineTo(x,y);
      }
      ctx.strokeStyle=`rgba(${hue},${.045+alpha*.11})`;
      ctx.lineWidth=.52; ctx.stroke();
      for(let k=0;k<=210;k++) {
        const u=k/186-.06;
        const [x,y]=surface(u,v);
        const b=bump((u-.62)/.4);
        const r=(.68+.75*(v+1)/2)*(.76+random()*.5);
        circle(x,y,r,`rgba(${hue},${alpha*(.4+.6*b)})`);
        if(random()<.16)circle(x,y+(random()-.5)*82,random()*1.1,'rgba(35,125,255,.32)');
      }
    }
    // Build an irregular mesh. Larger vertices have a wider neighbourhood.
    const nodes=[];
    for(let i=0;i<430;i++) {
      const u=random()*1.04;
      const [x,y] = surface(u,random()*2-1);
      nodes.push({ x,y:y-30+(random()-.5)*145, size:.8+pow(random(),3)*3.1, depth:random() });
    }
    for(let i=0;i<85;i++){
      nodes.push({ x:random()*W,y:random()*H,size:.5+random()*2,depth:random() });
    }
    for(const [x,y,size] of [[214,362,4],[299,256,6],[356,388,8],[413,167,7],[460,313,10],[518,80,6],[569,204,10],[602,383,6],[678,293,8],[724,133,6],[762,401,7],[826,234,10],[904,92,6],[946,302,7],[503,460,5]]){
      nodes.push({x,y,size,depth:1});
    }
    nodes.forEach((a,i)=>{
      for(let j=0;j<i;j++){
        const b=nodes[j];
        const dx=a.x-b.x, dy=a.y-b.y;
        const d=dx*dx+dy*dy;
        const span = a.size>4 ? 153 : 86;
        if(d>span*span || d<200) continue;
        const t = 1 - Math.sqrt(d)/span;
        const weight = a.size>4 ? 1.4 : 1;
        stroke(a.x,a.y,b.x,b.y,.58*weight,`rgba(20,100,239,${(.09+.42*t)*weight*(.6+.4*a.depth)})`);
      }
    });
    for(const {x,y,size:r,depth} of nodes) {
      const blue = depth>.55 ? '13,92,242' : '49,152,255';
      if(r>4){
        const glow=ctx.createRadialGradient(x,y,1,x,y,r*3.5);
        glow.addColorStop(0,'#267dff70');glow.addColorStop(1,'#3687ff00');
        circle(x,y,r*3.5,glow);
        const ball=ctx.createRadialGradient(x-r*.35,y-r*.45,0,x,y,r);
        ball.addColorStop(0,'#91dcff');ball.addColorStop(.45,'#268aff');ball.addColorStop(1,'#1056ed');
        circle(x,y,r,ball);
      }else circle(x,y,r,`rgba(${blue},${.37+.62*depth})`);
    }
    // Out-of-focus foreground points.
    for(const [x,y,r] of [[377,79,8],[743,512,20],[169,451,11],[899,407,13],[647,55,5],[975,170,12],[278,169,5]]){
      const blur=ctx.createRadialGradient(x,y,1,x,y,r);
      blur.addColorStop(0,'#278bff80');blur.addColorStop(1,'#3e9bff00');circle(x,y,r,blur);
    }
  }
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
})();
