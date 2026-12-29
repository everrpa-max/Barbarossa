import fs from 'fs';
import {geoConicConformal, geoPath} from 'd3-geo';
import {Delaunay} from 'd3-delaunay';
import {feature} from 'topojson-client';
import pc from 'polygon-clipping';
import {SEEDS,ROAD,MALTA} from './seeds_af.mjs';
const L0=9.2, L1=35.2, B0=27.6, B1=38.9, LM=(L0+L1)/2; let W=1500;
const land=feature(JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json')),'land');
const proj=geoConicConformal().parallels([29,35]).rotate([-LM,0]).center([0,32]);
// fit bbox
const corners=[[L0,B0],[L1,B0],[L0,B1],[L1,B1],[LM,B0],[LM,B1]];
proj.scale(1).translate([0,0]); let xs=corners.map(c=>proj(c)[0]), ys=corners.map(c=>proj(c)[1]);
const k=W/(Math.max(...xs)-Math.min(...xs)); proj.scale(k); xs=corners.map(c=>proj(c)[0]); ys=corners.map(c=>proj(c)[1]);
proj.translate([-Math.min(...xs)+0, -Math.min(...ys)]); 
let H=Math.round(Math.max(...ys)-Math.min(...ys)); 
// project land to planar rings, clipped to canvas
proj.clipExtent([[0,0],[W,H]]);
const path=geoPath(proj); 
const rings=[]; // parse SVG path of land into polygons (M..L..Z)
const d=path(land); for(const part of d.split('M').filter(Boolean)){ const pts=part.replace('Z','').split('L').map(s=>s.split(',').map(Number)); if(pts.length>3) rings.push(pts); }
// NOT TO SCALE: the fighting ground from Benghazi to Alexandria is stretched and the long haul from Tripoli and the open sea are squeezed, so the map can be read on a phone
const X1=proj([19.4,31])[0], X2=proj([30.6,31])[0], Y1=proj([24,33.7])[1], Y2=proj([24,29.2])[1], KX=[0.6,1.9,0.9], KY=[0.5,1.75,0.8];
const wx=x=> x<X1? x*KX[0] : x<X2? X1*KX[0]+(x-X1)*KX[1] : X1*KX[0]+(X2-X1)*KX[1]+(x-X2)*KX[2];
const wy=y=> y<Y1? y*KY[0] : y<Y2? Y1*KY[0]+(y-Y1)*KY[1] : Y1*KY[0]+(Y2-Y1)*KY[1]+(y-Y2)*KY[2];
const warp=p=>[wx(p[0]),wy(p[1])];
for(const r of rings) for(let i=0;i<r.length;i++) r[i]=warp(r[i]);
W=Math.round(wx(W)); H=Math.round(wy(H));
// classify rings: outer vs holes by containment is messy; land-50m in this window: treat all rings as separate outers then subtract seas implicitly (no holes expected except Caspian not in view)
const area=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=(r[j][0]-r[i][0])*(r[j][1]+r[i][1]);return Math.abs(a/2)};
const pip0=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const holes=rings.filter(r=>area(r)>400&&rings.some(o=>o!==r&&area(o)>area(r)*3&&pip0(r[0],o)&&pip0(r[Math.floor(r.length/2)],o))); // inland seas, if the data draws them as holes
let landMP = rings.filter(r=>!holes.includes(r)).map(r=>[r.concat([r[0]])]);
landMP = pc.union(...landMP.map(p=>[p]));
if(holes.length) landMP = pc.difference(landMP, ...holes.map(h=>[[h.concat([h[0]])]]));
const lakeP = [];

const pts=SEEDS.map(s=>warp(proj([s.lon,s.lat])));
const del=Delaunay.from(pts), vor=del.voronoi([0,0,W,H]);
const terr=SEEDS.map((s,i)=>{ const cell=vor.cellPolygon(i); const mp=cell?pc.intersection([cell],landMP):[]; return {...s,i,xy:pts[i],mp}; });
// adjacency: shared voronoi edge with enough length on land
function inLand(p){ for(const poly of landMP){ if(pip(p,poly[0]) && !poly.slice(1).some(h=>pip(p,h))) return true; } return false; }
function pip(p,r){ let c=false; for(let i=0,j=r.length-1;i<r.length;j=i++){ const a=r[i],b=r[j]; if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; }
const adj={}; terr.forEach(t=>adj[t.name]=[]);
for(let i=0;i<terr.length;i++){ const ci=vor.cellPolygon(i); if(!ci) continue;
  for(const j of del.neighbors(i)){ if(j<=i) continue; const cj=vor.cellPolygon(j); if(!cj) continue;
    const key=p=>p[0].toFixed(2)+','+p[1].toFixed(2); const sj=new Map(cj.map(p=>[key(p),p])); const sh=ci.filter(p=>sj.has(key(p)));
    const u=[...new Map(sh.map(p=>[key(p),p])).values()]; if(u.length<2) continue;
    const [a,b]=u; let onLand=0; const n=40; for(let q=0;q<=n;q++){ const p=[a[0]+(b[0]-a[0])*q/n, a[1]+(b[1]-a[1])*q/n]; if(inLand(p)) onLand++; }
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])*onLand/(n+1);
    if(len>12){ adj[terr[i].name].push(terr[j].name); adj[terr[j].name].push(terr[i].name); } } }
fs.writeFileSync('map_af.json',JSON.stringify({W,H,terr:terr.map(t=>({name:t.name,owner:t.owner,flags:t.flags,xy:t.xy.map(v=>+v.toFixed(1)),mp:t.mp.map(poly=>poly.map(r=>r.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)])))})),adj,
  road:ROAD, malta:warp(proj(MALTA)).map(x=>+x.toFixed(1)),
  lakes:lakeP.map(p=>p[0].map(q=>[+q[0].toFixed(1),+q[1].toFixed(1)]))}));
const play=terr.filter(t=>t.owner!=='X'); console.log('size',W,H,'playable',play.length,'empty cells',terr.filter(t=>!t.mp.length).map(t=>t.name));
for(const t of play) if(adj[t.name].filter(n=>terr.find(x=>x.name===n).owner!=='X').length<2) console.log('low adjacency',t.name,adj[t.name]);
