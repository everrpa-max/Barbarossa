const E=require('./engine.js'); const {mk,battle}=E; const N=20000;
// generic breakout test: pocket force attacks one ring territory, relief joins. No surprise.
function trial(c){
  const ring=[]; for(let i=0;i<c.pz;i++){const u=mk('G_pz'); u.steps=c.pzSteps; ring.push(u);} for(let i=0;i<c.inf;i++) ring.push(mk('G_inf'));
  const att=[]; for(let i=0;i<c.rifle;i++)att.push(mk('S_rifle')); for(let i=0;i<c.mech;i++)att.push(mk('S_mech')); for(let i=0;i<c.relief;i++)att.push(mk('S_rifle'));
  const g0=ring.reduce((s,u)=>s+u.steps,0);
  const r=battle(att,ring,{breakOff:(a,d,rd)=>rd>=3});
  const left=att.filter(u=>u.steps>0).length - 0;
  let surr=0; if(!r.win){ for(let i=0;i<Math.max(0,left-c.relief*left/att.length);i++) if(Math.random()<c.p) surr++; }
  return {out:+r.win, gLost:g0-ring.reduce((s,u)=>s+Math.max(0,u.steps),0), sDead:att.length-left, surr};
}
const cases={
 'Kiev-like: 10 rifle+1 mech, relief 3, ring 2 worn pz':{rifle:10,mech:1,relief:3,pz:2,pzSteps:1,inf:0,p:.67},
 'same, ring 2 worn pz + 2 inf arrived':{rifle:10,mech:1,relief:3,pz:2,pzSteps:1,inf:2,p:.67},
 'same, ring 2 fresh pz':{rifle:10,mech:1,relief:3,pz:2,pzSteps:2,inf:0,p:.67},
 'small pocket: 3 rifle, no relief, ring 1 fresh pz':{rifle:3,mech:0,relief:0,pz:1,pzSteps:2,inf:0,p:.67},
};
for(const k in cases){ const a={out:0,gLost:0,sDead:0,surr:0}; for(let i=0;i<N;i++){const r=trial(cases[k]); for(const x in a)a[x]+=r[x];} for(const x in a)a[x]=(a[x]/N).toFixed(2); console.log(k,JSON.stringify(a)); }
