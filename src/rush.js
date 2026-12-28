// How fast can a single-minded drive on Moscow get there? Centre army group only, everything else sits still.
const G=require('./game.js'); const fs=require('fs'); const m=JSON.parse(fs.readFileSync(__dirname+'/map.json'));
const RIVER=['Riga','Daugavpils','Polotsk','Vitebsk','Mogilev','Kiev','Cherkassy','Dnepropetrovsk','Zaporozhye'];
(async()=>{ const {SETUP}=await import('./setup.mjs');
const D={T:m.terr.map(t=>({n:t.name,o:t.owner,f:t.flags.concat(RIVER.includes(t.name)?['river']:[],['Moscow','Leningrad','Stalingrad','Crimea'].includes(t.name)?['fort']:[]),xy:t.xy,u:SETUP[t.name]||null})),adj:m.adj};
const T=G.TYPES; const dM=(()=>{const d={Moscow:0},q=['Moscow'];while(q.length){const t=q.shift();for(const x of G.nbrs(D,t))if(d[x]===undefined&&!(D.T.find(y=>y.n===x).f.includes('marsh'))){d[x]=d[t]+1;q.push(x);}}return d;})();
const CENTRE=['Suwalki','Warsaw','Siedlce'];
function fight(s){ for(const t of Object.keys(s.battles)){ const b=G.startBattle(s,t,D); for(const a of G.airInRange(s,D,t)) if(b.air.length<s.fuel) b.air.push(a); let r=0; while(!b.over&&r++<10) G.rollRound(s,b); G.endBattle(s,b,!b.over);} }
function moves(s,mine){ const order=Object.keys(s.units).filter(n=>s.ctrl[n]==='A'&&dM[n]!==undefined).sort((a,b)=>dM[a]-dM[b]);
  for(const from of order){ let mv=G.movable(s,D,from).filter(u=>!T[u.type].air&&mine.has(u.id)); if(!mv.length) continue;
    const opts=G.nbrs(D,from).filter(to=>dM[to]<dM[from]&&mv.some(u=>!G.blocked(s,D,u,from,to))); if(!opts.length) continue;
    // prefer joining an existing battle, else weakest defended step toward Moscow
    const dp=to=>s.ctrl[to]==='S'?G.enemyUnits(s,to,'A').reduce((a,u)=>a+G.val(s,u,'d')+0.4,0):0;
    opts.sort((a,b)=>(s.battles[b]?1:0)-(s.battles[a]?1:0)||dp(a)-dp(b)); const to=opts[0];
    const pw=mv.reduce((a,u)=>a+G.val(s,u,'a'),0)+(s.battles[to]||[]).reduce((a,u)=>a+G.val(s,u,'a'),0)+3;
    if(dp(to)>0 && pw<1.2*dp(to)) continue;
    const keep = mv.filter(u=>!T[u.type].armor).length>1 && s.ctrl[to]==='S' && s.units[from].length===mv.length ? 1 : 0; // leave one infantry behind as garrison
    const inf=mv.filter(u=>!T[u.type].armor), arm=mv.filter(u=>T[u.type].armor);
    G.move(s,D,from,to,arm.concat(inf.slice(keep)).map(u=>u.id)); } }
function game(){ const s=G.newGame(D); const mine=new Set(); for(const n of CENTRE) s.units[n].forEach(u=>mine.add(u.id)); const log=[];
  for(let t=1;t<=20;t++){ if(s.phase==='logistics'){ s.prio='C'; G.setPriority(s,D,'C'); G.signOff(s,D);} 
    for(const u of s.units.Warsaw) mine.add(u.id); // reserves join the drive
    moves(s,mine); moves(s,mine); G.nextPhase(s); if(s.phase==='combat1'){fight(s);G.nextPhase(s);} if(s.phase==='move2'){moves(s,mine);G.nextPhase(s); if(s.phase==='combat2'){fight(s);G.nextPhase(s);} }
    G.sovietPhase(s,D);
    let pz=0,st=0,head=99; for(const n in s.units) for(const u of s.units[n]) if(mine.has(u.id)&&T[u.type].armor){pz+=u.steps; if(u.strained||u.oos)st++; head=Math.min(head,dM[n]);}
    log.push({t,fuel:s.fuel,pz,st,head});
    if(s.ctrl.Moscow==='A') return {turn:t,log};
    G.newTurn(s,D); }
  return {turn:99,log}; }
const N=+process.env.N||150; const res=[]; for(let i=0;i<N;i++) res.push(game());
const got=res.filter(r=>r.turn<99).map(r=>r.turn).sort((a,b)=>a-b); const med=got.length?got[Math.floor(got.length/2)]:null;
const by={}; got.forEach(t=>by[t]=(by[t]||0)+1);
console.log((process.env.BARB||'current rules').padEnd(70),'| Moscow taken',Math.round(got.length/N*100)+'%','| median turn',med, med?G.dateOf(med):'-','| by turn',JSON.stringify(by));
if(process.env.TRACE){ const r=res.find(x=>x.turn===med)||res[0]; r.log.forEach(l=>console.log('  T'+l.t,G.dateOf(l.t),'fuel',l.fuel,'panzer strength',l.pz,'strained pz',l.st,'steps from Moscow',l.head)); }
})();
