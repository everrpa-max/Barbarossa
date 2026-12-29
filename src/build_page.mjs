import fs from 'fs'; import {SETUP} from './setup.mjs';
const here=new URL('.',import.meta.url).pathname;
const m=JSON.parse(fs.readFileSync(here+'map.json'));
const MTN=['Sukhumi','Tbilisi','Batumi','Yerevan'];
const RIVER=['Riga','Daugavpils','Polotsk','Vitebsk','Mogilev','Kiev','Cherkassy','Dnepropetrovsk','Zaporozhye'];
const T=m.terr.map(t=>({n:t.name,o:t.owner,f:t.flags.concat(MTN.includes(t.name)?['mtn']:[],RIVER.includes(t.name)?['river']:[],['Moscow','Leningrad','Stalingrad','Crimea'].includes(t.name)?['fort']:[]),xy:t.xy,d:t.mp.map(poly=>poly.map(r=>'M'+r.map(p=>p.join(',')).join('L')+'Z').join('')).join(''),u:SETUP[t.name]||null}));
import {createRequire} from 'module'; const G=createRequire(import.meta.url)('./game.js');
// army group boundaries: the borders shared by neighbouring territories that sit on different rail lines
const zoneOf=n=>G.ZONE[n]||G.HOME[n]; const edges={};
for(const t of m.terr){ if(t.owner==='X') continue; const set=new Set(); for(const poly of t.mp) for(const r of poly) for(let i=0;i<r.length-1;i++){ const a=r[i].join(','), b=r[i+1].join(','); set.add(a<b?a+'|'+b:b+'|'+a); } edges[t.name]=set; }
const zb=[]; for(const a in edges) for(const b of m.adj[a]) if(a<b && edges[b] && zoneOf(a) && zoneOf(b) && zoneOf(a)!==zoneOf(b)) for(const e of edges[a]) if(edges[b].has(e)) zb.push('M'+e.replace('|','L'));
const b41=[]; for(const a in edges) for(const b of m.adj[a]) if(edges[b]){ const oa=m.terr.find(t=>t.name===a).owner, ob=m.terr.find(t=>t.name===b).owner; if(oa!=='S'&&ob==='S') for(const e of edges[a]) if(edges[b].has(e)) b41.push('M'+e.replace('|','L')); }
const data={W:m.W,H:m.H,T,adj:m.adj,rivers:m.rivers,zb:zb.join(''),b41:b41.join('')};
const ma=JSON.parse(fs.readFileSync(here+'map_af.json'));
const dataAf={W:ma.W,H:ma.H,T:ma.terr.map(t=>({n:t.name,o:t.owner,f:t.flags,xy:t.xy,d:t.mp.map(poly=>poly.map(r=>'M'+r.map(p=>p.join(',')).join('L')+'Z').join('')).join('')})),adj:ma.adj,road:ma.road,malta:ma.malta};
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Barbarossa</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,500;0,600;0,700;1,500&family=Barlow:wght@400;600&family=Courier+Prime:wght@400;700&display=swap" rel="stylesheet">
<meta name="claude:search" content="A turn-based strategy game of the 1941 German invasion of the Soviet Union, played as the Axis on a map from Poland to Moscow. Tap a territory, choose units, and tap a neighbour to move or attack; battles are fought with dice, and cut-off Soviet forces may surrender. Flat-colour vector board with unit counters, in the style of Axis and Allies or TripleA. Work in progress.">
<style>
:root{ /* layout: full-height app; header on top, map fills the middle, unit sheet docks at the bottom */
 --sea:#c5d8e4; --ink:#1f2326; --paper:#f4f1ea; --line:#6b5a52; --axis:#3d4348; --sov:#9b2c1f; --hi:#f2c84b; --atk:#d0281c;
 --font:-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif; color-scheme:light }
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
html,body{height:100%;width:100%;margin:0;position:fixed;inset:0;background:var(--paper);color:var(--ink);font-family:var(--font);overflow:hidden;-webkit-text-size-adjust:100%}
#app{height:100%;width:100%;display:flex;flex-direction:column;overflow:hidden}
button{font:inherit;color:inherit;touch-action:manipulation} button:focus-visible{outline:2px solid var(--hi);outline-offset:2px}
[hidden]{display:none!important}
</style></head><body><div id="app">
<style>
header{background:var(--ink);color:#fff;padding:8px 12px;display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px 8px;align-items:center}
header h1{font-size:15px;margin:0;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
#objs{font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap} #phase{font-size:13px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
header button{font-size:13px;color:#fff;background:#3a4046;border:0;border-radius:6px;padding:7px 10px;white-space:nowrap}
header button:disabled{opacity:.4} #go{background:var(--hi);color:#1f2326;font-weight:700}
</style>
<header><div class="hr"><h1 id="date">22 Jun 1941</h1><span id="objs"></span><button id="fit" type="button">Whole map</button></div>
<div class="hr"><span id="phase">Move and attack</span><button id="undo" type="button" disabled>Undo</button><button id="go" type="button">End moves</button></div></header>
<style>
#wrap{flex:1;min-height:0;position:relative;background:var(--sea)}
svg{width:100%;height:100%;display:block;touch-action:none;user-select:none;-webkit-user-select:none}
.t{stroke:var(--line);stroke-width:1;vector-effect:non-scaling-stroke}
.t.x{stroke:#d9d5cc;stroke-width:.5}
.t.oos{stroke:var(--sov);stroke-width:2.5;stroke-dasharray:5 4}
.t.nb{stroke:var(--hi);stroke-width:4}.t.atk{stroke:var(--atk);stroke-width:4}.t.sel{stroke:#000;stroke-width:4}
.lab{font-size:10px;fill:var(--ink);paint-order:stroke;stroke:#fff;stroke-width:2.5px;stroke-opacity:.6;pointer-events:none}
.lab.obj{font-size:12px;font-weight:700}
.cn{font-size:11px;font-weight:700;fill:#fff} g.c{pointer-events:none}
.zb1{fill:none;stroke:#fff;stroke-width:6;stroke-linecap:round;opacity:.85;pointer-events:none;vector-effect:non-scaling-stroke}.zb2{fill:none;stroke:#1f2326;stroke-width:2.5;stroke-dasharray:9 6;stroke-linecap:round;pointer-events:none;vector-effect:non-scaling-stroke}
.zl{font-size:7.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;pointer-events:none;paint-order:stroke;stroke:#fff;stroke-width:2px;stroke-opacity:.7}
.sw{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px}
.rl1{stroke:#1f2326;stroke-width:3.6;fill:none;pointer-events:none}.rl2{stroke:#fff;stroke-width:1.6;stroke-dasharray:5 5;fill:none;pointer-events:none}
.cutx{font-size:20px;font-weight:700;fill:#d0281c;paint-order:stroke;stroke:#fff;stroke-width:3px;pointer-events:none}
.loot{stroke:#fff;stroke-width:.8;pointer-events:none}.loot.fresh,.loot.active{fill:#3c9a52}.loot.spent{fill:none;stroke:#8a8a8a;stroke-width:1.2}.lootn{font-size:8px;font-weight:700;fill:#1f5a2c;pointer-events:none}
.cr{stroke:#fff;stroke-width:1}.free .cr{stroke-width:2}.spent{opacity:.42}.atkc .cr{stroke:var(--hi);stroke-width:2.5}.cut .cr{stroke-dasharray:3 2}
#toast{position:absolute;left:12px;right:12px;bottom:12px;background:var(--ink);color:#fff;font-size:14px;padding:10px 12px;border-radius:8px;text-align:center}
</style>
<div id="wrap"><button id="th" type="button" aria-label="Switch theatre">Africa ›</button><svg id="map" role="img" aria-label="Game map"></svg><div id="toast" hidden></div></div>
<style>
#sheet{background:#fff;border-top:2px solid var(--ink);padding:10px 16px 14px;min-height:118px;max-height:52%;overflow:auto}
#sheet h2,#card h2{font-size:17px;margin:0 0 2px} #sheet p,#card p{margin:0 0 8px;font-size:13px;color:#555}
.units{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;margin-bottom:8px} .units i{font-style:normal;color:#8a6d1f}
.rows{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}
.row{display:grid;grid-template-columns:1fr 40px 44px 40px;align-items:center;gap:6px;font-size:15px}
.row small{color:#777;font-size:12px;margin-left:4px} .q{text-align:center;font-variant-numeric:tabular-nums}
.st{height:36px;border:1px solid #bbb;background:var(--paper);border-radius:8px;font-size:20px;line-height:1}
.hint{font-size:12.5px!important}
.k{font-weight:700}.k.f{color:#2f7d43}.k.s{color:#b9770f}.k.o{color:#d0281c}.k.g{color:#777}
.row.ln small.bad{color:#d0281c;font-weight:700}.row.ln small.ok{color:#2f7d43}
.prio{display:flex;align-items:center;gap:6px;margin:4px 0 8px;font-size:13px}.prio button{flex:1;min-height:34px;border:1px solid #bbb;background:var(--paper);border-radius:8px;font-size:13px}.prio button.on{background:var(--ink);color:#fff;border-color:var(--ink);font-weight:700}
.next{display:block;width:100%;min-height:40px;margin:2px 0 8px;border:1px solid var(--ink);background:var(--ink);color:#fff;border-radius:10px;font-size:14px;font-weight:700}.next small{font-weight:400;opacity:.8;margin-left:6px}.next.alt{background:#fff;color:var(--ink)}.next:disabled{background:var(--paper);color:#777;border-color:#ccc;font-weight:400}
</style>
<section id="sheet" aria-live="polite"></section>
<style>
#modal{position:fixed;inset:0;background:rgba(20,22,24,.55);display:flex;align-items:flex-end;justify-content:center}
#card{background:#fff;width:100%;max-width:520px;max-height:92%;overflow:auto;border-radius:14px 14px 0 0;padding:16px;box-sizing:border-box}
.vs{display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13.5px;margin:8px 0 10px} .vs small{color:#777}
.row.air{margin-bottom:10px}
.rounds{max-height:210px;overflow:auto;border-top:1px solid #ddd;border-bottom:1px solid #ddd;padding:8px 0;margin-bottom:10px}
.rd{font-size:13px;margin-bottom:8px} .rd div{display:flex;flex-wrap:wrap;align-items:center;gap:3px;margin-top:3px} .rd span{margin-left:6px;color:#555}
.die{font-style:normal;display:inline-block;width:20px;height:20px;line-height:20px;text-align:center;border:1px solid #bbb;border-radius:4px;font-size:12px;font-variant-numeric:tabular-nums;color:#888}
.die.hit{background:var(--ink);border-color:var(--ink);color:#fff;font-weight:700}
.res{font-size:15px!important;font-weight:700;color:var(--ink)!important}.res.won{color:#2f6b3a!important}.res.lost{color:var(--atk)!important}
.btns{display:flex;gap:8px;flex-wrap:wrap}
.btns button{flex:1;min-height:44px;border:1px solid #bbb;background:var(--paper);border-radius:10px;font-size:15px;padding:0 10px}
.btns .pri{background:var(--ink);color:#fff;border-color:var(--ink);font-weight:700;flex:2}
.log{margin:6px 0 10px;padding:0;list-style:none;font-size:14px} .log li{padding:7px 0 7px 12px;border-left:4px solid #bbb;margin-bottom:6px}
#card h3{font-size:14px;margin:14px 0 6px;padding-top:10px;border-top:1px solid #ddd}
.plain{list-style:none;margin:0 0 4px;padding:0;font-size:13.5px}.plain li{margin-bottom:6px}.pipe li{padding-left:10px;border-left:3px solid #bbb}
.acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px}.acts button{border:1px solid #bbb;background:var(--paper);border-radius:8px;font-size:12.5px;padding:6px 9px}.acts button:disabled{opacity:.45}.acts small{color:#666;font-size:12px}
.item{background:#f4f1ea;border-radius:10px;padding:2px 12px 12px;margin:12px 0}.item h3{border:0!important;padding-top:10px!important}
.opt{display:block;width:100%;text-align:left;border:1px solid #bbb;background:#fff;border-radius:10px;padding:9px 11px;margin-top:8px;font-size:14px}.opt span{display:block;font-size:12.5px;color:#555;margin-top:3px}.opt.on{border:2px solid var(--ink);background:#fffbe9}
.btns button:disabled{opacity:.5}
.log .good{border-color:#2f6b3a}.log .bad{border-color:var(--atk)}.log .pocket{border-color:var(--hi)}.log .sov{border-color:var(--sov)}
.log{max-height:46vh;overflow:auto}
.link{border:0;background:none;color:#555;text-decoration:underline;font-size:13px;padding:6px 0}
</style>
<div id="modal" hidden><div id="card" role="dialog" aria-modal="true"></div></div>
${fs.readFileSync(here+'skin.css','utf8')}
</div>
<script>
window.D=${JSON.stringify(data)};
window.DA=${JSON.stringify(dataAf)};
</script>
<script>
${fs.readFileSync(here+'game.js','utf8')}
</script>
<script>
${fs.readFileSync(here+'ui.js','utf8')}
</script></body></html>`;
fs.writeFileSync(here+'../index.html',html); console.log('bytes',html.length);
