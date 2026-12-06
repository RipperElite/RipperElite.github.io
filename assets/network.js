/* Abstract signal manifold: an artistic illustration, not a measured model. */
(() => {
  "use strict";
  const canvas = document.getElementById("network");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const state = document.getElementById("network-state");
  const count = document.getElementById("network-count");
  const progress = document.getElementById("network-progress");
  const pause = document.getElementById("pause-network");
  const reset = document.getElementById("reset-network");
  const W = 720, H = 540, TAU = Math.PI * 2, DURATION = 12000, ARRIVAL = 7600, SPREAD = 650;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let time = 0, playing = !reduce.matches, frame = 0, last = null;
  let visible = true, scale = 1, pointer = null, deviation = 1, lastPercent = -1;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const gaussian = (x, center, width) => Math.exp(-(((x-center)/width)**2));
  const rgba = (rgb, a) => "rgba(" + rgb + "," + clamp(a,0,1) + ")";
  const mixColor = (a,b,t) => a.split(",").map((v,i)=>Math.round(Number(v)+(Number(b.split(",")[i])-Number(v))*t)).join(",");
  const smooth = x => { const t=clamp(x,0,1); return t*t*(3-2*t); };
  const palette = () => document.documentElement.dataset.theme === "light"
    ? { mesh:"110,91,68", bright:"85,66,43", red:"166,47,35", hot:"192,62,44", light:true }
    : { mesh:"207,193,161", bright:"245,231,196", red:"212,72,47", hot:"255,115,79", light:false };
  let colors = palette();
  let seed = 827;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const dust = Array.from({length:180}, () => {
    const angle = random()*TAU, radius = Math.sqrt(random());
    return [Math.cos(angle)*radius,Math.sin(angle)*radius,.15+random()*.85,.35+random()*.75];
  });

  function warp(x,y) {
    if (!pointer || reduce.matches) return [x,y];
    const dx=x-pointer.x, dy=y-pointer.y;
    const f=10*Math.exp(-(dx*dx+dy*dy)/8500);
    return [x+dx/65*f,y+dy/65*f];
  }
  function stroke(points,color,width) {
    ctx.beginPath();
    for (let i=0;i<points.length;i++) {
      const [x,y]=warp(points[i][0],points[i][1]);
      if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
  }
  function sample(n,fn) {
    return Array.from({length:n+1},(_,i)=>fn(i/n));
  }
  // A projected tube whose cross-section opens and folds into a flowing ribbon.
  function surface(u,v,phase) {
    const x=11+550*u;
    const envelope=Math.sin(Math.PI*u)**.77;
    const amplitude=envelope*(23+32*gaussian(u,.24,.11)+65*gaussian(u,.49,.15)+89*gaussian(u,.81,.15));
    const center=271+(21*Math.sin(u*TAU*1.35-.8)+29*gaussian(u,.78,.14)-32*gaussian(u,.45,.18))*Math.min(1,(1-u)*6);
    const twist=v+u*4.8+.16*Math.sin(phase+u*5);
    const y=center+amplitude*Math.sin(twist)+amplitude*.19*Math.sin(twist*2+u*3);
    return [x+amplitude*.24*Math.cos(twist),y];
  }
  const lobes=[
    [-2.29,147,48],[-1.76,202,51],[-1.05,206,59],[-.42,162,65],
    [.27,159,71],[1.01,183,58],[1.79,151,54],[2.44,111,45]
  ];
  function petal(t,angle,length,width,phase,offset) {
    const s=Math.sin(Math.PI*t);
    const along=length*s*(.96+.04*Math.cos(t*TAU));
    const across=width*Math.sin(TAU*t)*s+offset*s*s;
    const a=angle+.043*Math.sin(phase+angle);
    return [561+along*Math.cos(a)-across*Math.sin(a),
      271+along*Math.sin(a)+across*Math.cos(a)];
  }
  function anomaly(u,phase) {
    // The beacon physically lands on a longitudinal contour of the mesh.
    const v=Math.round((-3.65+deviation*.85)*36/TAU)*TAU/36;
    const [endX,endY]=surface(.87,v,phase);
    return [15+(endX-15)*u,241+22*Math.sin(Math.PI*u)+(endY-241)*u*u+3*Math.sin(phase+u*5)*Math.sin(Math.PI*u)];
  }
  function dot(x,y,r,fill) {
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill();
  }
  function draw(t) {
    const c=colors, p=t/DURATION, phase=p*TAU;
    const activation=smooth((t-ARRIVAL)/SPREAD);
    const meshColor=mixColor(c.mesh,c.red,activation);
    const brightColor=mixColor(c.bright,c.light?c.red:c.hot,activation);
    const intensity=1+.65*activation;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,W,H);ctx.lineCap="round";ctx.lineJoin="round";
    // Subtle tonal gradient, with linework slowly emerging toward the center.
    const mesh=ctx.createLinearGradient(0,0,W,0);
    [[0,.025],[.23,.15],[.52,.29],[.82,.32],[1,.16]].forEach(([at,a]) =>
      mesh.addColorStop(at,rgba(meshColor,a*(c.light?1.2:1)*intensity)));
    for(let k=0;k<37;k++) {
      const v=k*TAU/36;
      stroke(sample(105,u=>surface(u,v,phase)),mesh,k%9===0?.75:.48);
    }
    for(let k=2;k<72;k++) {
      const u=k/73;
      stroke(sample(43,v=>surface(u,v*TAU,phase)),rgba(meshColor,(.055+.12*Math.sin(Math.PI*u))*intensity),.48);
    }
    // Overlapping nested petals form an attractor-like shape at the output.
    for(const [a,len,w] of lobes) {
      for(let k=0;k<14;k++) {
        const q=k/13, length=len*(.40+.60*q), width=w*(.35+.65*q);
        stroke(sample(64,t=>petal(t,a,length,width,phase,(q-.5)*12)),
          rgba(meshColor,(.085+.105*q)*(c.light?1.25:1)*intensity),k===13?.9:.55);
      }
    }
    // One coherent ivory path against one departing vermilion trajectory.
    const trail=ctx.createLinearGradient(0,0,560,0);
    trail.addColorStop(0,rgba(brightColor,.025));
    trail.addColorStop(.32,rgba(brightColor,.62));
    trail.addColorStop(1,rgba(brightColor,.92));
    stroke(sample(160,u=>surface(u,1.6-4.8*u,phase)),trail,1.18);
    const end=anomaly(1,phase), [ex,ey]=warp(...end);
    for(const [dx,dy,a,r] of dust) {
      const alpha=a*(.05+.22*Math.max(0,1-Math.hypot(dx,dy)));
      dot(ex+dx*49,ey+dy*37,r,rgba(c.red,alpha));
    }
    const red=ctx.createLinearGradient(10,0,ex,0);
    red.addColorStop(0,rgba(c.red,.015));red.addColorStop(.35,rgba(c.red,.6));
    red.addColorStop(1,rgba(c.hot,.96));
    stroke(sample(125,u=>anomaly(u,phase)),red,1.45);
    // A faint orbit around the anomaly, as in the reference.
    stroke(sample(70,u=>{
      const a=u*TAU;
      return [end[0]-34+39*Math.cos(a),end[1]+22+19*Math.sin(a)-11*Math.cos(a)];
    }),rgba(c.red,.32),.75);
    const u=clamp(t/ARRIVAL,0,1), [sx,sy]=warp(...anomaly(u,phase));
    if(u>=1) {
      const flash=1-smooth((t-ARRIVAL)/900);
      const radius=17+flash*16;
      const glow=ctx.createRadialGradient(ex,ey,0,ex,ey,radius);
      glow.addColorStop(0,rgba(c.hot,.73));glow.addColorStop(.34,rgba(c.red,.18+flash*.12));glow.addColorStop(1,rgba(c.red,0));
      dot(ex,ey,radius,glow);dot(ex,ey,2.3,rgba(c.hot,.98));
    }
    if (u<1 && !reduce.matches) {
      const pulse=ctx.createRadialGradient(sx,sy,0,sx,sy,10);
      pulse.addColorStop(0,rgba(c.hot,.8));pulse.addColorStop(1,rgba(c.red,0));
      dot(sx,sy,10,pulse);dot(sx,sy,1.5,rgba(c.hot,.95));
    }
    dot(...warp(561,271),1.8,rgba(brightColor,.8));
    const percent=Math.round(u*100);
    if(percent!==lastPercent) {
      count.textContent=String(percent).padStart(2,"0")+"%";
      progress.style.width=percent+"%";lastPercent=percent;
    }
    state.textContent=playing?(activation>=1?"DEVIATED":u>=1?"PROPAGATING":"ACTIVE"):"PAUSED";
  }
  function resize() {
    const rect=canvas.getBoundingClientRect();
    const w=Math.max(1,Math.round(rect.width*Math.min(2,devicePixelRatio||1)));
    if(canvas.width!==w) canvas.width=w;
    const h=Math.round(w*H/W);if(canvas.height!==h)canvas.height=h;
    scale=w/W;draw(time);
  }
  function tick(ts) {
    if(!playing||!visible||document.hidden)return;
    if(last!==null) time=(time+Math.min(ts-last,65))%DURATION;
    last=ts;draw(time);frame=requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);last=null;
    if(playing&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function setPlaying(value) {
    playing=value;pause.textContent=value?"Ⅱ Pause":"▷ Resume";
    pause.setAttribute("aria-label",value?"Pause animation":"Resume animation");
    draw(time);resume();
  }
  function replay() {
    time=reduce.matches?DURATION*.82:0;
    setPlaying(!reduce.matches);
  }
  function locate(e) {
    const rect=canvas.getBoundingClientRect();
    return {x:(e.clientX-rect.left)/rect.width*W,y:(e.clientY-rect.top)/rect.height*H};
  }
  pause.addEventListener("click",()=>setPlaying(!playing));
  reset.addEventListener("click",replay);
  canvas.addEventListener("pointermove",e=>{pointer=locate(e);if(!playing)draw(time)});
  canvas.addEventListener("pointerleave",()=>{pointer=null;if(!playing)draw(time)});
  canvas.addEventListener("click",e=>{
    const p=locate(e);
    deviation=clamp((p.y-270)/95,-1.6,1.6);replay();
  });
  canvas.addEventListener("keydown",e=>{
    if(e.key==="Enter"||e.key===" "){e.preventDefault();deviation=deviation>0?-1:1;replay();}
  });
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(()=>{colors=palette();draw(time)})
    .observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;resume()}).observe(canvas);
  document.addEventListener("visibilitychange",resume);
  reduce.addEventListener("change",e=>{if(e.matches){time=DURATION*.82;setPlaying(false)}});
  if(reduce.matches)time=DURATION*.82;
  resize();setPlaying(playing);
})();
