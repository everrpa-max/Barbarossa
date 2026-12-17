// crash and sanity test: a crude Axis bot plays 20 turns against the Soviet AI
const G=require('./game.js'); const fs=require('fs'); const m=JSON.parse(fs.readFileSync(__dirname+'/map.json'));
const RIVER=['Riga','Daugavpils','Polotsk','Vitebsk','Mogilev','Kiev','Cherkassy','Dnepropetrovsk','Zaporozhye'];
(async()=>{ const {SETUP}=await import('./setup.mjs');
const D={T:m.terr.map(t=>({n:t.name,o:t.owner,f:t.flags.concat(RIVER.includes(t.name)?['river']:[]),xy:t.xy,u:SETUP[t.name]||null})),adj:m.adj};
const T=G.TYPES;
function fight(s){ for(const t of Object.keys(s.battles)){ const b=G.startBattle(s,t,D); const air=G.airInRange(s,D,t); if(air.length) b.air.push(air[0]); let r=0; while(!b.over&&r++<8) G.rollRound(s,b); G.endBattle(s,b,!b.over);} }
function botMoves(s){ // attack where strong, else walk into empty enemy ground, else move toward the front
  const fd=(()=>{const d={},q=[];for(const n in s.ctrl)if(s.ctrl[n]==='S'){d[n]=0;q.push(n);}while(q.length){const t=q.shift();for(const x of G.nbrs(D,t))if(d[x]===undefined){d[x]=d[t]+1;q.push(x);}}return d;})();
  for(const from of Object.keys(s.units)){ if(s.ctrl[from]!=='A') continue; const mv=G.movable(s,D,from).filter(u=>!T[u.type].air); if(!mv.length) continue;
    const opts=G.nbrs(D,from).filter(to=>mv.some(u=>!G.blocked(s,D,u,from,to))); if(!opts.length) continue;
    const pw=mv.reduce((a,u)=>a+G.val(s,u,'a'),0);
    let best=null,bs=0; for(const to of opts){ let sc=0; if(s.ctrl[to]==='S'){ const dp=G.enemyUnits(s,to,'A').reduce((a,u)=>a+G.val(s,u,'d')+0.5,0)+(s.battles[to]?-2:0); sc= dp<=0?5 : pw/dp>=1.3? 3+pw/dp : 0; } else sc = fd[to]<fd[from]? 1:0; if(sc>bs){bs=sc;best=to;} }
    if(!best) continue; const keep = s.ctrl[best]==='S' && fd[from]===1 ? 1 : 0; // leave a garrison at the front
    G.move(s,D,from,best,mv.slice(keep).map(u=>u.id)); } }
function autoRail(s){ const fd=G.frontDist(s,D); for(let i=0;i<3;i++){ const c=Object.keys(s.ctrl).filter(n=>G.canConvert(s,D,n)); if(!c.length) break; const d=(n)=>{let q=[n],seen={[n]:0}; while(q.length){const x=q.shift(); if(s.ctrl[x]==='S') return seen[x]; for(const y of G.nbrs(D,x)) if(seen[y]===undefined){seen[y]=seen[x]+1;q.push(y);} } return 99;}; c.sort((a,b)=>d(a)-d(b)); G.convert(s,D,c[0]); } }
function game(turns,trace){ const s=G.newGame(D); const rows=[];
  for(let t=1;t<=turns;t++){ autoRail(s); botMoves(s); G.nextPhase(s); if(s.phase==='combat1'){fight(s);G.nextPhase(s);} if(s.phase==='move2'){botMoves(s);G.nextPhase(s); if(s.phase==='combat2'){fight(s);G.nextPhase(s);} }
    const log=G.sovietPhase(s,D);
    const ids=new Set(); let A=0,S=0; for(const n in s.units) for(const u of s.units[n]){ if(ids.has(u.id)||u.steps<=0||G.sideOf(u)!==s.ctrl[n]) throw new Error('invariant T'+t+' '+n+' '+u.type+' ctrl '+s.ctrl[n]); ids.add(u.id); G.sideOf(u)==='A'?A++:S++; }
    rows.push([t,G.dateOf(t),G.weather(t),A,S,G.objectives(s,D).held,s.lost.surr,'fuel '+s.fuel,'rail '+Object.keys(s.rail).length]); if(trace&&t<=3) log.forEach(l=>console.log('  T'+t,l.k,l.text));
    G.newTurn(s,D); }
  return rows; }
const r=game(20,true); console.log('turn date weather axis sov objs surrendered'); r.forEach(x=>console.log(x.join('  ')));
let err=0,obj=0,N=150; for(let i=0;i<N;i++){ try{ const x=game(20); obj+=x[19][5]; }catch(e){ err++; if(err<4) console.log(e.message); } } console.log('games',N,'errors',err,'avg objectives at turn 20',(obj/(N-err)).toFixed(1));
})();
