import fs from 'fs'; import {SETUP} from './setup.mjs';
const m=JSON.parse(fs.readFileSync('map.json'));
const T=m.terr.map(t=>({n:t.name,o:t.owner,f:t.flags,xy:t.xy,d:t.mp.map(poly=>poly.map(r=>'M'+r.map(p=>p.join(',')).join('L')+'Z').join('')).join(''),u:SETUP[t.name]||null}));
const data={W:m.W,H:m.H,T,adj:m.adj,rivers:m.rivers};
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Barbarossa map test</title>
<meta name="claude:search" content="A touch test of a strategy game map of the 1941 Eastern Front, from Poland to Moscow and the White Sea to Crimea. Drag to pan, pinch to zoom, and tap a territory to see its starting units and neighbours. Flat-colour vector board with unit counters. An early wargame prototype with no rules yet.">
<style>
:root{ /* layout: full-height app; map fills the screen, info sheet docks at the bottom */
 --sea:#c5d8e4; --ink:#1f2326; --paper:#f4f1ea; --line:#6b5a52; --axis:#3d4348; --sov:#9b2c1f; --hi:#f2c84b;
 --font:-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif; color-scheme:light }
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
html,body{height:100%;margin:0;background:var(--paper);color:var(--ink);font-family:var(--font);overflow:hidden;-webkit-text-size-adjust:100%}
#app{height:100%;display:flex;flex-direction:column}
</style></head><body><div id="app">
<style>
header{display:flex;align-items:baseline;gap:10px;padding:10px 16px;background:var(--ink);color:#fff}
header h1{white-space:nowrap;font-size:16px;margin:0;font-weight:700;letter-spacing:.02em} header span{white-space:nowrap;font-size:13px;opacity:.75;font-variant-numeric:tabular-nums}
header button{margin-left:auto;font:inherit;font-size:13px;color:#fff;background:#3a4046;border:0;border-radius:6px;padding:6px 10px}
header button:focus-visible,.chip:focus-visible{outline:2px solid var(--hi);outline-offset:2px}
</style>
<header><h1>Barbarossa map test</h1><span>22 June 1941</span><button id="fit" type="button">Whole map</button></header>
<style>
#wrap{flex:1;min-height:0;position:relative;background:var(--sea)}
svg{width:100%;height:100%;display:block;touch-action:none;user-select:none;-webkit-user-select:none}
.t{stroke:var(--line);stroke-width:1;vector-effect:non-scaling-stroke}
.t.x{stroke:#d9d5cc;stroke-width:.5}
.t.sel{stroke:#000;stroke-width:3}.t.nb{stroke:var(--hi);stroke-width:3}
.lab{font-size:10px;fill:var(--ink);paint-order:stroke;stroke:#fff;stroke-width:2.5px;stroke-opacity:.6;pointer-events:none}
.lab.obj{font-size:12px;font-weight:700}
.cn{font-size:11px;font-weight:700;fill:#fff;pointer-events:none}
g.c{pointer-events:none}
#status{position:absolute;left:8px;top:8px;font-size:12px;background:rgba(255,255,255,.85);padding:4px 8px;border-radius:6px;font-variant-numeric:tabular-nums}
</style>
<div id="wrap"><svg id="map" role="img" aria-label="Game map"></svg><div id="status">Loading map</div></div>
<style>
#sheet{background:#fff;border-top:2px solid var(--ink);padding:12px 16px 16px;min-height:112px;max-height:38%;overflow:auto}
#sheet h2{font-size:17px;margin:0 0 2px} #sheet p{margin:0 0 8px;font-size:13px;color:#555}
.units{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;margin-bottom:10px}
.units b{font-variant-numeric:tabular-nums}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{font:inherit;font-size:13px;border:1px solid #bbb;background:var(--paper);border-radius:14px;padding:5px 10px;color:var(--ink)}
</style>
<section id="sheet" aria-live="polite"><h2>Tap a territory</h2><p>Drag to pan. Pinch to zoom. Tapping shows the starting units and highlights the neighbours in yellow.</p></section>
</div>
<script>
const D=${JSON.stringify(data)};
const FILL={G:'#a3a8ac',F:'#c3ccd6',R:'#d6c392',H:'#b9c4a3',S:'#e3b3a0',X:'#ebe8e1'};
const OWN={G:'Germany',F:'Finland',R:'Romania',H:'Hungary',S:'Soviet Union'};
const UN={i:['infantry','rifle'],a:['panzer','mechanized'],r:['Romanian infantry'],f:['Finnish infantry'],h:['Hungarian mobile'],air:['Luftwaffe']};
const CC={G:'#3d4348',S:'#9b2c1f',r:'#8a6d1f',f:'#3f5f86',h:'#55702f'};
const NS='http://www.w3.org/2000/svg', svg=document.getElementById('map');
const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e;};
const defs=el('defs',{}); const pat=el('pattern',{id:'marsh',width:8,height:8,patternUnits:'userSpaceOnUse'},defs); el('path',{d:'M0 6h5M4 2h4',stroke:'#5b7a5a','stroke-width':1},pat);
const gT=el('g',{}), gR=el('g',{}), gL=el('g',{});
const byName={}, paths={};
D.T.forEach(t=>{ byName[t.n]=t; const p=el('path',{d:t.d,fill:FILL[t.o],'fill-rule':'evenodd','class':'t'+(t.o==='X'?' x':'')},gT); paths[t.n]=p; p.dataset.n=t.n;
  if(t.f.includes('marsh')) el('path',{d:t.d,fill:'url(#marsh)','pointer-events':'none'},gT); });
for(const k in D.rivers) el('path',{d:'M'+D.rivers[k].map(p=>p.join(',')).join('L'),fill:'none',stroke:'#4f86b5','stroke-width':2.5,opacity:.8,'pointer-events':'none'},gR);
let pieces=0;
D.T.forEach(t=>{ if(t.o==='X')return; const [x,y]=t.xy, obj=t.f.includes('obj');
  const tx=el('text',{x,y:y-12,'text-anchor':'middle','class':'lab'+(obj?' obj':'')},gL); tx.textContent=(obj?'\\u2605 ':'')+t.n;
  if(!t.u)return; const list=Object.keys(UN).filter(k=>t.u[k]); const side=t.o==='S'?'S':'G';
  list.forEach((k,j)=>{ pieces+=t.u[k]; const g=el('g',{'class':'c',transform:'translate('+(x+(j-(list.length-1)/2)*24)+','+(y+2)+')'},gL);
    const col=CC[k]||CC[side]; el('rect',{x:-11,y:-8,width:22,height:16,rx:2,fill:col,stroke:'#fff'},g);
    if(k==='a'||k==='h') el('ellipse',{rx:7.5,ry:4.5,fill:'none',stroke:'#fff','stroke-width':1.2,opacity:.5},g);
    else if(k==='air') el('path',{d:'M-7,0L7,0M0,-5L0,5',stroke:'#fff','stroke-width':1.2,opacity:.5},g);
    else el('path',{d:'M-7,-5L7,5M-7,5L7,-5',stroke:'#fff','stroke-width':1.2,opacity:.5},g);
    const n=el('text',{y:4,'text-anchor':'middle','class':'cn'},g); n.textContent=t.u[k]; }); });
// view: pan and pinch by editing the viewBox
let vb={x:0,y:0,w:D.W,h:D.H};
const setVB=()=>svg.setAttribute('viewBox',vb.x+' '+vb.y+' '+vb.w+' '+vb.h);
function fit(start){ const r=svg.getBoundingClientRect(); if(start){ // open on the border zone, where the action starts
    const w=520,h=w*r.height/r.width; vb={x:60,y:560,w,h}; } else vb={x:0,y:0,w:D.W,h:D.H}; setVB(); }
function toMap(cx,cy){ const r=svg.getBoundingClientRect(); const s=Math.max(vb.w/r.width,vb.h/r.height); // preserveAspectRatio meet
  const ox=(r.width-vb.w/s)/2, oy=(r.height-vb.h/s)/2; return {x:vb.x+(cx-r.left-ox)*s,y:vb.y+(cy-r.top-oy)*s,s}; }
const pts=new Map(); let moved=0, last=null, downT=null;
svg.addEventListener('pointerdown',e=>{ svg.setPointerCapture(e.pointerId); pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(pts.size===1){moved=0; downT=e.target;} last=null; });
svg.addEventListener('pointermove',e=>{ if(!pts.has(e.pointerId))return; const prev=pts.get(e.pointerId); const cur={x:e.clientX,y:e.clientY};
  if(pts.size===1){ const s=toMap(0,0).s; vb.x-=(cur.x-prev.x)*s; vb.y-=(cur.y-prev.y)*s; moved+=Math.abs(cur.x-prev.x)+Math.abs(cur.y-prev.y); }
  pts.set(e.pointerId,cur);
  if(pts.size===2){ const [a,b]=[...pts.values()]; const dist=Math.hypot(a.x-b.x,a.y-b.y), mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    if(last){ const k=Math.min(Math.max(last.dist/dist,.5),2); const p=toMap(mid.x,mid.y); const nw=Math.min(Math.max(vb.w*k,160),D.W*1.6); const kk=nw/vb.w;
      vb.x=p.x-(p.x-vb.x)*kk; vb.y=p.y-(p.y-vb.y)*kk; vb.w=nw; vb.h*=kk; const s=toMap(0,0).s; vb.x-=(mid.x-last.mid.x)*s; vb.y-=(mid.y-last.mid.y)*s; }
    last={dist,mid}; moved+=10; }
  setVB(); });
const up=e=>{ if(!pts.has(e.pointerId))return; pts.delete(e.pointerId); last=null; if(pts.size===0&&moved<8&&downT&&downT.dataset&&downT.dataset.n) select(downT.dataset.n); };
svg.addEventListener('pointerup',up); svg.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);last=null;});
svg.addEventListener('wheel',e=>{ e.preventDefault(); const k=e.deltaY>0?1.15:.87; const p=toMap(e.clientX,e.clientY); const nw=Math.min(Math.max(vb.w*k,160),D.W*1.6), kk=nw/vb.w; vb.x=p.x-(p.x-vb.x)*kk; vb.y=p.y-(p.y-vb.y)*kk; vb.w=nw; vb.h*=kk; setVB(); },{passive:false});
const sheet=document.getElementById('sheet'); let sel=null;
function select(n){ const t=byName[n]; if(!t||t.o==='X')return; for(const k in paths) paths[k].classList.remove('sel','nb');
  sel=n; const nb=D.adj[n].filter(x=>byName[x].o!=='X'); nb.forEach(x=>{paths[x].classList.add('nb'); gT.appendChild(paths[x]);}); paths[n].classList.add('sel'); gT.appendChild(paths[n]);
  const side=t.o==='S'?1:0; let h='<h2>'+n+'</h2><p>'+OWN[t.o]+(t.f.includes('obj')?' \\u00b7 objective city':'')+(t.f.includes('src')?' \\u00b7 supply source':'')+(t.f.includes('marsh')?' \\u00b7 marsh, infantry only':'')+'</p><div class="units">';
  if(t.u){ for(const k in UN) if(t.u[k]) h+='<span><b>'+t.u[k]+'</b> '+(UN[k][side]||UN[k][0])+'</span>'; } else h+='<span>No units at start</span>';
  h+='</div><div class="chips">'+nb.map(x=>'<button type="button" class="chip" data-n="'+x+'">'+x+'</button>').join('')+'</div>'; sheet.innerHTML=h; }
sheet.addEventListener('click',e=>{ const n=e.target.dataset&&e.target.dataset.n; if(n){ select(n); const t=byName[n]; vb.x=t.xy[0]-vb.w/2; vb.y=t.xy[1]-vb.h/2; setVB(); } });
document.getElementById('fit').addEventListener('click',()=>fit(false));
fit(true); window.addEventListener('resize',()=>setVB());
document.getElementById('status').textContent=D.T.filter(t=>t.o!=='X').length+' territories \\u00b7 '+pieces+' pieces \\u00b7 loaded';
</script></body></html>`;
fs.writeFileSync('index.html',html); console.log('bytes',html.length);
