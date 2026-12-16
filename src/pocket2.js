const E=require('./engine.js'); const {mk,battle}=E; const N=20000;
function trial(c,rule){
  const ring=[]; for(let i=0;i<c.pz;i++){const u=mk('G_pz'); u.steps=c.pzSteps; ring.push(u);} for(let i=0;i<c.inf;i++) ring.push(mk('G_inf'));
  let pocket=[]; for(let i=0;i<c.rifle;i++)pocket.push(mk('S_rifle')); for(let i=0;i<c.mech;i++)pocket.push(mk('S_mech'));
  let relief=[]; for(let i=0;i<c.relief;i++)relief.push(mk('S_rifle'));
  if(rule.oosAtt) pocket.forEach(u=>u.oos=true);
  if(rule.cap){ pocket.sort((a,b)=>E.STATS[b.type].a-E.STATS[a.type].a); pocket=pocket.slice(0,rule.cap); relief=relief.slice(0,rule.cap); }
  const g0=ring.reduce((s,u)=>s+u.steps,0);
  const r=battle(pocket.concat(relief),ring,{breakOff:(a,d,rd)=>rd>=3});
  return {out:+r.win, gLost:g0-ring.reduce((s,u)=>s+Math.max(0,u.steps),0)};
}
const cases={
 'Kiev, ring 2 worn pz':{rifle:10,mech:1,relief:3,pz:2,pzSteps:1,inf:0},
 'Kiev, ring 2 worn pz + 2 inf':{rifle:10,mech:1,relief:3,pz:2,pzSteps:1,inf:2},
 'Kiev, ring 2 fresh pz':{rifle:10,mech:1,relief:3,pz:2,pzSteps:2,inf:0},
 'Minsk-size: 2 rifle+2 mech, relief 2, ring 2 fresh pz':{rifle:2,mech:2,relief:2,pz:2,pzSteps:2,inf:0},
 'small: 3 rifle, ring 1 fresh pz':{rifle:3,mech:0,relief:0,pz:1,pzSteps:2,inf:0},
};
const rules={'A base':{}, 'B pocket attacks -1':{oosAtt:1}, 'C frontage cap 4/side':{cap:4}, 'D both':{oosAtt:1,cap:4}};
for(const rk in rules){ console.log('--',rk); for(const k in cases){ let o=0,g=0; for(let i=0;i<N;i++){const r=trial(cases[k],rules[rk]); o+=r.out; g+=r.gLost;} console.log('  ',k,'breakout',(o/N*100).toFixed(0)+'%','Ger steps lost',(g/N).toFixed(1)); } }
