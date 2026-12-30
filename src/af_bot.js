// Africa-only run. Axis player: bombs Malta when it is dangerous (MODE=bomb), ships to the best port, attacks east along the road at 1.3:1 or better, falls back when beaten.
const G=require('./game.js');const fs=require('fs');const ma=JSON.parse(fs.readFileSync('./map_af.json'));
const DA={T:ma.terr.map(t=>({n:t.name,o:t.owner,f:t.flags,xy:t.xy})),adj:ma.adj};const N=+process.env.N||300,road=ma.road,MODE=process.env.MODE||'bomb',F=n=>DA.T.find(t=>t.n===n).f;
const CHK=[1,6,11,16,21,26,29,33,37,40],pos=CHK.map(()=>0),brit=CHK.map(()=>0),axis=CHK.map(()=>0),st={tob:0,alex:0,trip:0,err:0,swing:0};
for(let g=0;g<N;g++){const s={turn:1,uid:1};G.afInit(s,DA);const a=s.af;let last=null,turns=0,tobT=0;
 const east=()=>Math.max(...road.map((n,i)=>a.ctrl[n]==='A'?i:-1));
 try{for(let t=1;t<=40;t++){
  if(MODE==='bomb'){if(G.afMalta(s)>=2)G.afSicily(s,DA,1);else if(a.sicily.length&&G.afMalta(s)<=0)G.afSicily(s,DA,-1)}
  let bestP=null,bv=-1;for(const p of G.afPorts(s)){const c=G.afConvoy(s,DA,p);if(c.front>bv){bv=c.front;bestP=p}}if(bestP)G.afSetPort(s,bestP);
  const val=(n,side,m)=>a.units[n].filter(u=>!G.TYPES[u.type].air&&G.TYPES[u.type].side===side&&u.steps>0).reduce((x,u)=>x+G.afVal(u,m,{desert:F(n).includes('desert'),fort:F(n).includes('fort')}),0);
  // attacks
  for(const T of Object.keys(a.ctrl)){if(a.ctrl[T]!=='B'||F(T).includes('fort')&&a.sup<4)continue;a.ctrl[T]='A';const inR=G.afReach(a,DA,'A').has(T);a.ctrl[T]='B';if(!inR)continue;const froms=G.nbrs(DA,T).filter(n=>a.ctrl[n]==='A');if(!froms.length)continue;
    const defP=val(T,'B','d');let attP=0;const plan=[];for(const f of froms)for(const u of G.afMovable(s,DA,f)){if(G.TYPES[u.type].air||G.afBlocked(s,DA,u,f,T))continue;plan.push([f,u]);attP+=G.afVal(u,'a',{desert:F(T).includes('desert'),fort:F(T).includes('fort')})}
    if(!plan.length)continue;if(defP===0){G.afMove(s,DA,plan[0][0],T,[plan[0][1].id]);continue}
    plan.length=Math.min(plan.length,Math.floor(a.sup));if(plan.length&&(attP>=(+process.env.ODDS||1.3)*defP||F(T).includes('fort')))for(const [f,u] of plan)G.afMove(s,DA,f,T,[u.id])}
  G.afNextPhase(s);for(const T of Object.keys(a.battles)){const b=G.afStartBattle(s,DA,T);b.air=G.afAir(s,DA,T,'A').slice(0,1);let n=0;while(!b.over&&n++<4)G.afRound(s,b);G.afEndBattle(s,b,!b.over)}
  G.afNextPhase(s);if(a.phase==='move2')G.afNextPhase(s);
  G.afReply(s,DA);s.turn++;G.afNewTurn(s,DA);
  // close up: rear pieces follow the road east one step toward the front
  const e=east();for(let pass=0;pass<2;pass++)for(let i=e-1;i>=0;i--){const f=road[i],to=road[i+1];if(a.ctrl[f]!=='A'||a.ctrl[to]!=='A'||!G.afReach(a,DA,'A').has(to))continue;let us=G.afMovable(s,DA,f).filter(u=>!G.TYPES[u.type].air&&!G.afBlocked(s,DA,u,f,to));if(F(f).includes('port'))us=us.slice(0,Math.max(0,a.units[f].filter(u=>!G.TYPES[u.type].air).length-1));if(us.length)G.afMove(s,DA,f,to,us.map(u=>u.id))}
  const k=CHK.indexOf(s.turn);if(k>=0){pos[k]+=e;let ax=0,br=0;for(const n in a.units)for(const u of a.units[n]){if(G.TYPES[u.type].air)continue;if(G.TYPES[u.type].side==='A')ax+=u.steps;else br+=u.steps}axis[k]+=ax;brit[k]+=br}
  if(last!==null&&Math.abs(e-last)>=1){turns++}last=e;if(!tobT&&a.ctrl.Tobruk==='A'){tobT=s.turn;st.tobEver=(st.tobEver||0)+1;st.tobWhen=(st.tobWhen||0)+s.turn}
  if(a.ctrl.Alexandria==='A'&&!st['x'+g]){st['x'+g]=1;st.alexEver=(st.alexEver||0)+1}
 }}catch(e){st.err++;if(st.err<3)console.log(e.stack.split('\n').slice(0,3).join(' '))}
 if(!tobT&&a.ctrl.Tobruk==='A'){tobT=1}st.tob+=a.ctrl.Tobruk==='A';st.alex+=a.ctrl.Alexandria==='A';st.trip+=a.ctrl.Tripoli==='B';st.swing+=turns}
const D0=new Date(Date.UTC(1941,5,22));const dt=t=>new Date(D0.getTime()+(t-1)*14*864e5).toISOString().slice(0,7);
console.log(MODE,'N',N,'errors',st.err,'| Axis holds Tobruk at end',(100*st.tob/N).toFixed(0)+'%','Alexandria',(100*st.alex/N).toFixed(0)+'%','| British in Tripoli',(100*st.trip/N).toFixed(0)+'%','| turns the front moved',(st.swing/N).toFixed(1));
console.log('Tobruk ever taken',(100*(st.tobEver||0)/N).toFixed(0)+'%','avg turn',((st.tobWhen||0)/(st.tobEver||1)).toFixed(0),'| Alexandria ever taken',(100*(st.alexEver||0)/N).toFixed(0)+'%');
console.log('date     front (avg Axis road head)        Axis steps  British steps');
CHK.forEach((t,k)=>{if(k===0)return;console.log(dt(t).padEnd(8),(pos[k]/N).toFixed(1).padStart(4),('~'+road[Math.round(pos[k]/N)]).padEnd(28),(axis[k]/N).toFixed(1).padStart(6),(brit[k]/N).toFixed(1).padStart(10))});
