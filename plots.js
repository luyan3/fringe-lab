"use strict";

const ink = "#182123", muted = "#556366", sea = "#006f74", rule = "#d7dfe0";
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
const family = '"Segoe UI","Microsoft YaHei",sans-serif';
function canvas(id) {
  const el = $(id), w = el.clientWidth, h = el.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  el.width = Math.round(w * ratio);
  el.height = Math.round(h * ratio);
  const ctx = el.getContext("2d");
  ctx.scale(el.width / w, el.height / h);
  ctx.font = (w < 410 ? "11px " : "13px ") + family;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = muted;
  return [ctx,w,h];
}
function line(ctx,x,y,u,v,color=rule,width=1) {
  ctx.strokeStyle=color; ctx.lineWidth=width;
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke();
}
function point(ctx,x,y,color) {
  ctx.fillStyle=color;
  ctx.beginPath(); ctx.arc(x,y,4,0,2*Math.PI); ctx.fill();
  ctx.strokeStyle="white"; ctx.lineWidth=1.6; ctx.stroke();
}
// Data samples are evenly spaced in frequency. Use their true edges on a
// wavelength ruler. The same edges are used for the strip and matrix.
const edges = Array.from({length:O.BINS+1}, (_,i) =>
  1 / (1/O.LO - i / O.BINS * (1/O.LO - 1/O.HI)));
function ruler(w) {
  const l = w < 460 ? 33 : 39, r = w - (w < 460 ? 18 : 27);
  return {l,r,x:n => l+(n-O.LO)*(r-l)/(O.HI-O.LO)};
}
function ticks(ctx,w,base) {
  const {l,r,x} = ruler(w);
  const step = w < 245 ? 4 : w < 475 ? 2 : 1;
  ctx.textAlign="center";
  ctx.fillStyle=muted;
  for (let j=0;j<=80;j++) {
    const n=O.LO+j/10;
    if (w<500 && j%5) continue;
    const xx=x(n);
    const major=j%(10*step)===0;
    line(ctx,xx,base,xx,base+(major?7:3),major?"#637574":"#a0aaaa");
    if (major) ctx.fillText(n===O.HI&&w>=460?"1554 nm":n,xx,base+18);
  }
}
// One color stop every nanometre, for the NIR false-color image only.
const hues = [
  [108,64,240],[62,105,244],[4,174,238],[1,196,167],[143,209,62],
  [255,213,50],[255,139,48],[241,71,74],[193,42,137]
];
function hue(n) {
  const i=Math.min(7,Math.floor(n-O.LO)), t=n-O.LO-i;
  return hues[i].map((a,k)=>Math.round(a+(hues[i+1][k]-a)*t));
}
function drawSpectrum() {
  const [ctx,w,h]=canvas("spectrum");
  const {l,r,x}=ruler(w);
  const compact=w<500;
  const top=compact?57:55, bottom=h-(compact?64:77);
  const stripY=bottom+9, end=h-28;
  const peak=Math.max(...data.x);
  const value=Math.max(...data.truth,peak)*100;
  const step=[.2,.25,.5,1,2,3,4,5,10,20,25,50,100].find(s=>s*5>=value) || Math.ceil(value/4);
  const levels=Math.ceil(value/step);
  const y=v=>bottom-v*100*(bottom-top)/(levels*step);
  ctx.fillText(t("y"),0,9);
  ctx.textAlign="right";
  for(let i=0;i<=levels;i++) {
    const yy=y(step*i/100);
    line(ctx,l,yy,r,yy,i?"#e6eceb":"#a4b3b3");
    ctx.fillText(Number((step*i).toFixed(2)),l-8,yy);
  }
  function trace(values) {
    ctx.beginPath();
    O.axis.forEach((wave,i)=>ctx.lineTo(x(wave),y(values[i])));
  }
  // Every segment of the lower strip represents the recovered power in
  // one bin. Use sqrt(P/Pmax) for display only. The trace stays linear.
  const ramp=ctx.createLinearGradient(l,0,r,0);
  hues.forEach((color,i)=>ramp.addColorStop(i/8,"rgb("+color+")"));
  ctx.fillStyle=ramp;
  ctx.fillRect(l,end-5,r-l,5);
  const scale=ctx.canvas.width/w;
  for (let j=0;j<O.BINS;j++) {
    const start=Math.round(x(edges[j])*scale)/scale;
    const stop=Math.round(x(edges[j+1])*scale)/scale;
    const amp=peak ? Math.sqrt(data.x[j]/peak) : 0;
    ctx.fillStyle="rgb("+hue(O.axis[j]).map(c=>Math.round(c*amp))+")";
    ctx.fillRect(start,stripY,stop-start,end-stripY-5);
  }
  ticks(ctx,w,end);
  trace(data.x);
  ctx.lineTo(x(O.axis.at(-1)),bottom); ctx.lineTo(x(O.axis[0]),bottom);
  ctx.closePath(); ctx.fillStyle=ramp; ctx.globalAlpha=.48; ctx.fill(); ctx.globalAlpha=1;
  if (visible) {
    trace(data.truth); ctx.strokeStyle="#68747a"; ctx.lineWidth=1.8;
    ctx.setLineDash([5,4]); ctx.stroke(); ctx.setLineDash([]);
  }
  trace(data.x); ctx.strokeStyle=sea; ctx.lineWidth=2.7; ctx.stroke();

  const best=data.x.indexOf(peak), strongest=data.truth.indexOf(Math.max(...data.truth));
  // Name both traces directly at their maxima. The labels live in a
  // dedicated band so they never cover a second line or an imported peak.
  const primaryLeft=visible ? best<strongest : best>O.BINS/2;
  function label(values,index,title,color,left,dashed) {
    const sx=x(O.axis[index]), sy=y(values[index]);
    const text=title+"  "+(100*values[index]).toFixed(2)+"%";
    ctx.font=(dashed?"500 ":"600 ")+(compact?"11.5px ":"14px ")+family;
    const width=ctx.measureText(text).width;
    const middle=(l+r)/2, margin=compact?4:16;
    const anchor=left
      ? clamp(sx-35,Math.max(width+1,l+width-12),middle-margin)
      : clamp(sx+35,middle+margin,w-width-2);
    const ty=compact?32:30;
    ctx.textAlign=left?"right":"left"; ctx.fillStyle=color;
    ctx.fillText(text,anchor,ty);
    const start=anchor+(left?-5:5);
    const edge=sx+(left?-5:5);
    ctx.beginPath();ctx.moveTo(start,ty+10);ctx.lineTo(edge,top-4);
    ctx.lineTo(edge,Math.max(top-4,sy-10));ctx.lineTo(sx,sy-4);
    ctx.strokeStyle=color;ctx.lineWidth=1;
    if (dashed) ctx.setLineDash([3,3]);
    ctx.stroke();ctx.setLineDash([]);
    point(ctx,sx,sy,color);
  }
  if (visible) label(data.truth,strongest,t("input"),muted,!primaryLeft,true);
  label(data.x,best,t("recovered"),sea,primaryLeft,false);

  const tip=$("tooltip"), mark=cursor??best;
  $("spectrum").setAttribute("aria-valuenow",mark);
  const reading=O.axis[mark].toFixed(3)+" nm"+
    (visible?"\n"+t("input")+"  "+(100*data.truth[mark]).toFixed(3)+"%":"")+
    "\n"+t("recovered")+"  "+(100*data.x[mark]).toFixed(3)+"%";
  $("spectrum").setAttribute("aria-valuetext",reading.replaceAll("\n",", "));
  tip.hidden=cursor===null;
  if(cursor!==null) {
    const xx=x(O.axis[cursor]);
    line(ctx,xx,top-3,xx,stripY-3,ink);
    line(ctx,xx,stripY,xx,end,"#fff");
    if(visible)point(ctx,xx,y(data.truth[cursor]),muted);
    point(ctx,xx,y(data.x[cursor]),sea);
    tip.textContent=reading;
    tip.style.left=clamp(xx+14+tip.offsetWidth<w?xx+14:xx-tip.offsetWidth-14,0,w-tip.offsetWidth)+"px";
    tip.style.top=(top+6)+"px";
  }
}

const yTop=5, yBottom=28;
function rowScale(h) {
  const pitch=(h-yTop-yBottom)/state.count;
  return {pitch,center:j=>yTop+(j+.5)*pitch};
}
function drawRows() {
  const [ctx,w,h]=canvas("matrix");
  const {l,r,x}=ruler(w);
  const {center,pitch}=rowScale(h);
  $("slice").setAttribute("aria-pressed",showRow);
  $("slice").textContent=t(showRow?"all":"single");
  document.querySelector(".scale").hidden=showRow;
  $("projected").hidden=!showRow;
  $("channelHint").textContent=t(showRow?"channelGuide":"channelHint");
  $("dimension").textContent=showRow?t("signal")+" "+selected:state.count+" × "+O.BINS;
  if (showRow) {
    const base=(yTop+h-yBottom)/2, amplitude=base-yTop;
    ctx.textAlign="right";
    for (const v of [1,0,-1]) {
      const y=base-v*amplitude;
      ctx.fillText(v>0?"+1":v,l-8,y);
      line(ctx,l,y,r,y,v?"#e6eceb":"#8f9b9d");
    }
    let response=0;
    data.actual[selected].forEach((v,j)=>{
      const width=(x(edges[j+1])-x(edges[j]))*.84;
      ctx.fillStyle=v>0?"#007a80":"#b4375d";
      ctx.fillRect(x(O.axis[j])-width/2,base,width,-amplitude*v);
      response+=v*data.truth[j];
    });
    $("projected").textContent=t("projected")+" "+response.toFixed(4);
    ticks(ctx,w,h-yBottom);
    drawSignals();
    return;
  }
  const colors=[[180,55,93],[244,246,245],[0,122,128]];
  // Rasterize columns by their true wavelength edges and keep all row
  // boundaries on the same physical pixel as the detector bars.
  const physicalW=ctx.canvas.width, physicalH=ctx.canvas.height;
  const sx=physicalW/w, sy=physicalH/h;
  const pixels=ctx.createImageData(physicalW,physicalH);
  const edgesPx=edges.map(n=>Math.round(sx*x(n)));
  for(let j=0;j<state.count;j++) {
    const start=Math.round((yTop+j*pitch)*sy), stop=Math.round((yTop+(j+1)*pitch)*sy);
    for(let i=0;i<O.BINS;i++) {
      const v=data.actual[j][i], f=Math.abs(v), tint=colors[v<0?0:2];
      const rgb=tint.map((c,k)=>c*f+colors[1][k]*(1-f));
      for(let row=start;row<stop;row++) {
        let p=(physicalW*row+edgesPx[i])*4;
        for(let col=edgesPx[i];col<edgesPx[i+1];col++) {
          pixels.data[p++]=rgb[0];pixels.data[p++]=rgb[1];pixels.data[p++]=rgb[2];pixels.data[p++]=255;
        }
      }
    }
  }
  ctx.putImageData(pixels,0,0);
  ctx.textAlign="right";
  for(const j of [0,state.count/4,state.count/2,state.count*3/4,state.count-1])
    ctx.fillText(j,l-10,center(j));
  ticks(ctx,w,h-yBottom);
  const yy=center(selected);
  ctx.fillStyle=ink;
  ctx.beginPath();ctx.moveTo(r+1,yy);ctx.lineTo(r+10,yy-5);ctx.lineTo(r+10,yy+5);ctx.fill();
  for (const edge of [-1,1]) {
    const y=yy+edge*Math.max(1.5,pitch/2);
    line(ctx,l,y,r,y,"#fff",2);
    line(ctx,l,y,r,y,ink,.8);
  }
  drawSignals();
}
function drawSignals() {
  const [ctx,w,h]=canvas("measured");
  const {center,pitch}=rowScale(h);
  const max=Math.max(1,...data.measured.map(Math.abs),...data.fitted.map(Math.abs));
  const x=v=>w/2+v*(w/2-12)/max;
  const zero=x(0), tail=h-yBottom;
  ctx.textAlign="center";
  for(const v of w<190?[-1,0,1]:[-1,-.5,0,.5,1]) {
    line(ctx,x(v),yTop,x(v),tail,v===0?"#879597":"#e2e9e8");
    ctx.fillText(v>0?"+"+v:v,x(v),tail+18);
  }
  const band=Math.max(1,pitch*.68);
  for(let j=0;j<state.count;j++) {
    const v=data.measured[j];
    ctx.fillStyle=v>=0?"#007a80":"#b4375d";
    ctx.fillRect(zero,center(j)-band/2,x(v)-zero,band);
    const fit=x(data.fitted[j]);
    line(ctx,fit,center(j)-band/2,fit,center(j)+band/2,ink,1.2);
  }
  const v=data.measured[selected];
  line(ctx,0,center(selected),w,center(selected),"#384549",.75);
  point(ctx,x(v),center(selected),v>=0?sea:"#b4375d");
  const fit=x(data.fitted[selected]);
  line(ctx,fit,center(selected)-6,fit,center(selected)+6,ink,2);
  const signed=v=>(v>0?"+":"")+v.toFixed(4);
  $("channel").textContent=t("signal")+" "+selected;
  $("arm").textContent="ΔL = "+(O.step*selected).toFixed(2)+" µm";
  $("reading").textContent=t("balanced")+" "+signed(v);
  $("fit").textContent=t("fitted")+" "+signed(data.fitted[selected]);
  $("prev").disabled=selected===0;
  $("next").disabled=selected===state.count-1;
  const description=["channel","arm","reading","fit"].map(id=>$(id).textContent).join(", ");
  for(const id of ["matrix","measured"]) {
    $(id).setAttribute("aria-valuenow",selected);
    $(id).setAttribute("aria-valuemax",state.count-1);
    $(id).setAttribute("aria-valuetext",description);
  }
}
function paint(){drawSpectrum();drawRows();}
function inspect(e) {
  const {l,r}=ruler($("spectrum").clientWidth);
  const target=O.LO+(e.offsetX-l)/(r-l)*(O.HI-O.LO);
  cursor=O.axis.reduce((k,w,i)=>Math.abs(w-target)<Math.abs(O.axis[k]-target)?i:k,0);
  drawSpectrum();
}
$("spectrum").onpointermove=inspect;
$("spectrum").onpointerdown=inspect;
$("spectrum").onpointerleave=e=>{
  if(e.pointerType==="mouse") {cursor=null;drawSpectrum();}
};
$("spectrum").onfocus=()=>{cursor??=data.x.indexOf(Math.max(...data.x));drawSpectrum();};
$("spectrum").onblur=()=>{cursor=null;drawSpectrum();};
$("spectrum").onkeydown=e=>{
  const i=cursor??data.x.indexOf(Math.max(...data.x));
  const options={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:O.BINS-1};
  if (e.key==="Escape") cursor=null;
  else if (Object.hasOwn(options,e.key)) {
    e.preventDefault();cursor=clamp(options[e.key],0,O.BINS-1);
  } else return;
  drawSpectrum();
};
function pick(j) {selected=clamp(j,0,state.count-1);drawRows();}
$("slice").onclick=()=>{showRow=!showRow;drawRows();};
$("prev").onclick=()=>pick(selected-1);
$("next").onclick=()=>pick(selected+1);
for(const id of ["matrix","measured"]) {
  $(id).onpointerdown=$(id).onpointermove=e=>{
    if (id==="matrix" && showRow) return;
    const {pitch}=rowScale($(id).clientHeight);
    const j=Math.floor((e.offsetY-yTop)/pitch);
    if (selected!==j) pick(j);
  };
  $(id).onkeydown=e=>{
    const options={ArrowDown:selected+1,ArrowUp:selected-1,Home:0,End:state.count-1};
    if (Object.hasOwn(options,e.key)) {
      e.preventDefault();
      pick(options[e.key]);
    }
  };
}
localize();
const observer=new ResizeObserver(paint);
for(const id of ["spectrum","matrix","measured"]) observer.observe($(id).parentElement);
