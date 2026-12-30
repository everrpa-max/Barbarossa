// a simple Axis player: bomb Malta when it is dangerous, ship to the nearest held port, push east along the road with what supply allows
const G=require('./game.js');const fs=require('fs');const ma=JSON.parse(fs.readFileSync('./map_af.json'));
const DA={T:ma.terr.map(t=>({n:t.name,o:t.owner,f:t.flags,xy:t.xy})),adj:ma.adj};const N=300,road=ma.road,MODE=process.env.MODE||'bomb';
const st={tob:0,alam:0,alex:0,trip:0,sup:0,far:0,err:0};
for(let g=0;g<N;g++){const s={turn:1,uid:1};G.afInit(s,DA);const a=s.af;let far=0;
 try{for(let t=1;t<=40;t++){
  if(MODE==='bomb'&&a.malta>=2)G.afSicily(s,DA,1);else if(a.sicily.length&&a.malta<=0)G.afSicily(s,DA,-1);
  const ports=G.afPorts(s);let bestP=ports[0],bv=-1;for(const p of ports){const c=G.afConvoy(s,DA,p);if(c.front>bv){bv=c.front;bestP=p}}if(bestP)G.afSetPort(s,bestP);
  // attack the eastern-most British road territory touching ours if odds look fine; else move up
  for(let i=road.length-1;i>=0;i--){const T=road[i];if(a.ctrl[T]!=='B')continue;const froms=G.nbrs(DA,T).filter(n=>a.ctrl[n]==='A');if(!froms.length)continue;
    const def=a.units[T].filter(u=>!G.TYPES[u.type].air).reduce((x,u)=>x+u.steps,0);let n=0;
    for(const f of froms){const ids=G.afMovable(s,DA,f).filter(u=>!G.TYPES[u.type].air&&!G.afBlocked(s,DA,u,f,T)).map(u=>u.id);n+=G.afMove(s,DA,f,T,ids).length}
  }
  G.afNextPhase(s);for(const T of Object.keys(a.battles)){const b=G.afStartBattle(s,DA,T);b.air=G.afAir(s,DA,T,'A').slice(0,1);let n=0;while(!b.over&&n++<4)G.afRound(s,b);G.afEndBattle(s,b,!b.over)}
  G.afNextPhase(s);if(a.phase==='move2'){G.afNextPhase(s)}
  // bring the rear up the road
  G.afReply(s,DA);s.turn++;G.afNewTurn(s,DA);
  for(let i=road.length-2;i>=0;i--){const f=road[i],to=road[i+1];if(a.ctrl[f]==='A'&&a.ctrl[to]==='A'&&f!=='Tripoli'&&f!=='Benghazi'){/* leave */}}
  const e=Math.max(...road.map((n,i)=>a.ctrl[n]==='A'?i:-1));far=Math.max(far,e);
 }}catch(e){st.err++;if(st.err<3)console.log(e.stack.split('\n').slice(0,3).join(' '))}
 st.tob+=a.ctrl.Tobruk==='A';st.alam+=a.ctrl['El Alamein']==='A';st.alex+=a.ctrl.Alexandria==='A';st.trip+=a.ctrl.Tripoli==='B';st.sup+=a.sup;st.far+=far}
console.log(MODE,'| errors',st.err,'| Axis holds Tobruk',(100*st.tob/N).toFixed(0)+'%','Alamein',(100*st.alam/N).toFixed(0)+'%','Alexandria',(100*st.alex/N).toFixed(0)+'%','| British in Tripoli',(100*st.trip/N).toFixed(0)+'%','| farthest east reached:',road[Math.round(st.far/N)])
