const G=require('./game.js'); const fs=require('fs');
const m=JSON.parse(fs.readFileSync(__dirname+'/map.json'));
(async()=>{ const {SETUP}=await import('./setup.mjs');
const D={T:m.terr.map(t=>({n:t.name,o:t.owner,f:t.flags,xy:t.xy,u:SETUP[t.name]||null})),adj:m.adj};
function playTurn1(){ const s=G.newGame(D); const all=(n,f)=>s.units[n].filter(f||(()=>true)).map(u=>u.id);
  G.move(s,D,'Suwalki','Grodno',all('Suwalki')); G.move(s,D,'Siedlce','Brest',all('Siedlce')); 
  G.nextPhase(s); const fight=()=>{ for(const t of Object.keys(s.battles)){ const b=G.startBattle(s,t); const air=G.airInRange(s,D,t); if(air.length) b.air.push(air[0]); while(!b.over) G.rollRound(s,b); G.endBattle(s,b);} };
  fight(); G.nextPhase(s);
  if(s.phase==='move2'){ // exploit: panzers to Baranovichi from both sides if possible
    for(const from of ['Grodno','Brest']) if(s.ctrl[from]==='A') G.move(s,D,from,'Baranovichi',all(from,u=>u.exploit));
    G.nextPhase(s); if(s.phase==='combat2'){ fight(); G.nextPhase(s);} }
  const pk=G.pockets(s,D,'S'); const log=G.sovietPhase(s,D); G.newTurn(s,D); return {s,log,pk}; }
const r=playTurn1(); console.log('pockets',JSON.stringify(r.pk)); r.log.forEach(l=>console.log(' ',l.k,l.text)); console.log('lost',JSON.stringify(r.s.lost),'turn',r.s.turn,G.dateOf(r.s.turn),'phase',r.s.phase);
let closed=0,surr=0,aLost=0,N=3000,err=0; for(let i=0;i<N;i++){ try{const x=playTurn1(); closed+=x.pk.length>0; surr+=x.s.lost.surr; aLost+=x.s.lost.A; 
  // invariants: no unit in two places, no dead units, units only in own-side territory
  const ids=new Set(); for(const n in x.s.units) for(const u of x.s.units[n]){ if(ids.has(u.id)||u.steps<=0||G.sideOf(u)!==x.s.ctrl[n]) throw new Error('invariant '+n+' '+u.type); ids.add(u.id);} }catch(e){err++; if(err<3)console.log(e.message);} }
console.log('pocket closed',(closed/N*100).toFixed(0)+'%','avg surrendered',(surr/N).toFixed(2),'avg Axis pieces lost',(aLost/N).toFixed(2),'errors',err);
})();
