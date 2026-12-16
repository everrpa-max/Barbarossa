// Barbarossa engine core (sandbox). Units: {side,type,steps,oos}
const STATS = {
  G_inf:{a:2,d:3,m:1,steps:2}, G_pz:{a:4,d:3,m:2,steps:2,armor:1}, G_air:{a:3,d:0,m:9,steps:9,air:1},
  S_rifle:{a:1,d:2,m:1,steps:1}, S_mech:{a:2,d:2,m:2,steps:1,armor:1}, S_fe:{a:2,d:3,m:1,steps:2},
};
const d6 = () => 1 + Math.floor(Math.random()*6);
function mk(type){ const s=STATS[type]; return {type, side:type[0], steps:s.steps, max:s.steps, oos:false}; }
function val(u, mode, mod){ const s=STATS[u.type]; let v=s[mode]; if(u.steps<u.max && !s.air) v-=1; if(u.oos) v-=1; return Math.max(0, v+(mod||0)); }
function applyHits(units, hits){ // cheapest first: take step from lowest-attack ground unit
  let lost=0;
  while(hits>0){ const g=units.filter(u=>!STATS[u.type].air && u.steps>0); if(!g.length) break;
    g.sort((x,y)=>STATS[x.type].a-STATS[y.type].a || y.steps-x.steps); g[0].steps--; hits--; lost++; }
  return lost;
}
// battle to the finish (attacker breaks off if ground power gone or after maxRounds)
function battle(att, def, o={}){
  let r=0; const log={aLoss:0,dLoss:0};
  const alive=us=>us.filter(u=>u.steps>0 && !STATS[u.type].air);
  while(alive(att).length && alive(def).length && r<(o.maxRounds||12)){
    r++;
    let ah=0, dh=0;
    for(const u of att) if(u.steps>0 && d6()<=val(u,'a',o.attMod)) ah++;
    for(const u of def) if(u.steps>0 && d6()<=val(u,'d',o.defMod)) dh++;
    log.dLoss+=applyHits(def,ah); log.aLoss+=applyHits(att,dh);
    if(o.breakOff && o.breakOff(alive(att),alive(def),r)) break;
  }
  log.win = alive(def).length===0 && alive(att).length>0;
  return log;
}
// supply: BFS over territories controlled by side from its sources
function supplied(map, ctrl, side){
  const ok=new Set(), q=[];
  for(const t of map.sources[side]) if(ctrl[t]===side){ ok.add(t); q.push(t); }
  while(q.length){ const t=q.shift(); for(const n of map.adj[t]) if(ctrl[n]===side && !ok.has(n)){ ok.add(n); q.push(n); } }
  return ok;
}
module.exports={STATS,mk,val,battle,supplied,d6};
