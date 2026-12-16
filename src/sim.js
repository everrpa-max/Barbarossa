const E=require('./engine.js'); const {mk,battle,supplied}=E;
const P = { surrender: +process.env.SURR||0.67, surpriseMod:-1, N:+process.env.N||20000 };
// --- Minsk sandbox map ---
const adjL = `GN:Grodno,Bial|GC:Bial|GS:Bial,Brest|Bial:Grodno,Volk,Brest|Grodno:Volk,Molod|Brest:Volk,Baran|Volk:Baran,Molod|Molod:Minsk,Boris|Baran:Minsk,Slutsk|Minsk:Boris|Slutsk:Boris`;
function mkMap(){ const adj={}; for(const l of adjL.split('|')){ const [a,bs]=l.split(':'); for(const b of bs.split(',')){ (adj[a]=adj[a]||[]).push(b); (adj[b]=adj[b]||[]).push(a);} } return {adj,sources:{G:['GN','GC','GS'],S:['Boris']}}; }
const map=mkMap();
function setup(){
  const U={}, ctrl={}; for(const t in map.adj){U[t]=[]; ctrl[t]='S';}
  for(const t of ['GN','GC','GS']) ctrl[t]='G';
  const put=(t,ty,n)=>{for(let i=0;i<n;i++)U[t].push(mk(ty));};
  put('GN','G_pz',2);put('GN','G_inf',3);put('GC','G_inf',3);put('GS','G_pz',2);put('GS','G_inf',2);
  put('Bial','S_rifle',2);put('Bial','S_mech',2);put('Grodno','S_rifle',1);put('Grodno','S_mech',1);
  put('Brest','S_rifle',1);put('Brest','S_mech',1);put('Volk','S_rifle',1);put('Baran','S_rifle',1);
  put('Minsk','S_rifle',1);put('Minsk','S_mech',1);put('Boris','S_rifle',1);
  return {U,ctrl,air:[mk('G_air'),mk('G_air')],surr:0,sKilled:0};
}
const live=us=>us.filter(u=>u.steps>0);
function attack(st, from, to, pick, o={}){ // from: list of [terr, filter]; moves winners in
  let att=[]; for(const [t,f] of from){ const m=st.U[t].filter(u=>u.steps>0&&f(u)); att.push(...m); st.U[t]=st.U[t].filter(u=>!m.includes(u)); }
  if(!att.length) return false;
  const side=att[0].side, def=live(st.U[to]);
  let air=[]; if(o.air) air=st.air.splice(0,o.air);
  const before=def.length;
  if(def.length){ const r=battle(att.concat(air),def,o); if(side==='G') st.sKilled+=before-live(def).length; }
  st.air.push(...air); att=live(att); st.U[to]=live(st.U[to]);
  if(!st.U[to].length && att.length){ st.U[to]=att; st.ctrl[to]=side; return true; }
  // failed: survivors return to first origin
  st.U[from[0][0]].push(...att); return false;
}
const pz=u=>u.type==='G_pz', inf=u=>u.type==='G_inf', any=u=>true, mech=u=>u.type==='S_mech';
function sovietTurn(st, turn){
  const mod = turn===1?P.surpriseMod:0;
  const sup=supplied(map,st.ctrl,'S');
  const pocket=Object.keys(st.U).filter(t=>st.ctrl[t]==='S'&&!sup.has(t)&&live(st.U[t]).length);
  if(pocket.length){ for(const t of pocket) st.U[t].forEach(u=>u.oos=true);
    // breakout: target German-held terr adjacent to pocket AND to supplied Soviet terr, weakest defence
    const cands=new Set(); for(const t of pocket) for(const n of map.adj[t]) if(st.ctrl[n]==='G'&&map.adj[n].some(x=>sup.has(x))) cands.add(n);
    let best=null,bp=1e9; for(const c of cands){ const p=live(st.U[c]).reduce((s,u)=>s+E.val(u,'d'),0); if(p<bp){bp=p;best=c;} }
    if(best){
      // mechs anywhere in pocket shift toward the breakout point (move 2); rifles adjacent attack
      const from=[]; for(const t of pocket){ if(map.adj[t].includes(best)) from.push([t,any]); else { // mech moves through
          const m=st.U[t].filter(u=>u.steps>0&&mech(u)); const via=pocket.find(p=>map.adj[p].includes(best)&&map.adj[p].includes(t));
          if(via&&m.length){ st.U[t]=st.U[t].filter(u=>!m.includes(u)); st.U[via].push(...m); if(!from.find(f=>f[0]===via)) from.push([via,any]); } } }
      for(const n of map.adj[best]) if(sup.has(n)&&st.ctrl[n]==='S'&&n!=='Boris') from.push([n,any]); // relief
      if(from.length) attack(st,from,best,null,{attMod:mod,breakOff:(a,d,r)=>r>=3});
    }
    const sup2=supplied(map,st.ctrl,'S');
    for(const t of Object.keys(st.U)) if(st.ctrl[t]==='S'&&!sup2.has(t)){
      st.U[t]=st.U[t].filter(u=>{ if(u.steps<=0) return false; if(u.late||Math.random()<P.surrender){st.surr++;return false;} u.late=true; return true; });
    } else if(st.ctrl[t]==='S') st.U[t].forEach(u=>u.oos=false);
  }
}
function gSteps(st){ let s=0; for(const t in st.U) for(const u of st.U[t]) if(u.side==='G') s+=u.max-u.steps; // lost steps incl dead removed? track separately
  return s; }
function run(strategy){
  const st=setup(); const g0=24;
  const gNow=()=>{let s=0;for(const t in st.U)for(const u of st.U[t])if(u.side==='G')s+=u.steps;return s;};
  let pocketClosed=false;
  if(strategy==='pincer'){
    // T1 impulse 1
    const n=attack(st,[['GN',any]],'Grodno',null,{air:1,defMod:P.surpriseMod});
    const s=attack(st,[['GS',any]],'Brest',null,{air:1,defMod:P.surpriseMod});
    // impulse 2: exploitation (armor only)
    if(n) attack(st,[['Grodno',pz]],'Molod',null,{});
    if(s) attack(st,[['Brest',pz]],'Baran',null,{defMod:P.surpriseMod});
    pocketClosed = !supplied(map,st.ctrl,'S').has('Bial');
    sovietTurn(st,1);
    // T2: infantry liquidates, armor goes for Minsk
    attack(st,[['GC',any],['Grodno',inf],['Brest',inf]],'Bial',null,{air:1});
    if(st.ctrl.Molod==='G'&&st.ctrl.Baran==='G') attack(st,[['Molod',pz]],'Minsk',null,{air:1});
    sovietTurn(st,2);
    attack(st,[['Bial',inf]],'Volk',null,{air:1}); sovietTurn(st,3);
  } else {
    attack(st,[['GC',any],['GN',any],['GS',any]],'Bial',null,{air:2,defMod:P.surpriseMod});
    sovietTurn(st,1);
    attack(st,[['Bial',any]],'Volk',null,{air:2}); sovietTurn(st,2);
    attack(st,[['Volk',any]],'Baran',null,{air:2}); sovietTurn(st,3);
  }
  let sLeft=0; for(const t in st.U) sLeft+=st.U[t].filter(u=>u.side==='S'&&u.steps>0).length;
  return {closed:pocketClosed, surr:st.surr, killed:st.sKilled, sLeft, gLost:g0-gNow(), minsk:st.ctrl.Minsk==='G'};
}
for(const strat of ['pincer','frontal']){
  const a={closed:0,surr:0,killed:0,sLeft:0,gLost:0,minsk:0};
  for(let i=0;i<P.N;i++){ const r=run(strat); for(const k in a) a[k]+=+r[k]; }
  for(const k in a) a[k]=(a[k]/P.N).toFixed(2);
  console.log(strat, JSON.stringify(a));
}
