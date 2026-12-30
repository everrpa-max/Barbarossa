const G=require('./game.js');const fs=require('fs');const ma=JSON.parse(fs.readFileSync('./map_af.json'));
const DA={T:ma.terr.map(t=>({n:t.name,o:t.owner,f:t.flags,xy:t.xy})),adj:ma.adj};
function run(pick,air,N=4000){let w=0,l=0,dl=0;for(let i=0;i<N;i++){const s={turn:1,uid:1};G.afInit(s,DA);const a=s.af;a.sup=99;
 for(const [from,type,k] of pick){const ids=a.units[from].filter(u=>u.type===type).slice(0,k).map(u=>u.id);G.afMove(s,DA,from,'Tobruk',ids)}
 const b=G.afStartBattle(s,DA,'Tobruk');if(air)b.air=G.afAir(s,DA,'Tobruk','A').slice(0,1);const st0=b.att.reduce((x,u)=>x+u.steps,0),d0=b.def.reduce((x,u)=>x+u.steps,0);let n=0;while(!b.over&&n++<30)G.afRound(s,b);if(b.result==='won')w++;l+=st0-b.att.reduce((x,u)=>x+Math.max(0,u.steps),0);dl+=d0-b.def.reduce((x,u)=>x+Math.max(0,u.steps),0)}
 return (100*w/N).toFixed(0)+'% take, Axis steps lost '+(l/N).toFixed(1)+', garrison steps lost '+(dl/N).toFixed(1)+' of 4'}
console.log('all-in (2pz,arm,mot,3inf,air):',run([['Sollum','G_pz',1],['Bir el Gubi','G_pz',1],['Bir el Gubi','I_arm',1],['Sollum','I_mot',1],['Sollum','I_inf',1],['Gazala','I_inf',2]],1));
console.log('2pz,mot,inf + air:',run([['Sollum','G_pz',1],['Bir el Gubi','G_pz',1],['Sollum','I_mot',1],['Sollum','I_inf',1]],1));
