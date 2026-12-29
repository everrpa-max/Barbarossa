import fs from 'fs'; import sharp from 'sharp';
const m=JSON.parse(fs.readFileSync('map_af.json')); const by={}; m.terr.forEach(t=>by[t.name]=t);
const dPoly=mp=>mp.map(poly=>poly.map(r=>'M'+r.map(p=>p.join(',')).join('L')+'Z').join('')).join('');
const fill=t=>t.owner==='X'?'#e9e2d0':t.owner==='I'?(t.flags.includes('desert')?'#d9c9a0':'#c9b98f'):(t.flags.includes('desert')?'#e2c3ae':'#d9a995');
let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.W} ${m.H}" width="${m.W*1.5}" height="${m.H*1.5}" font-family="Helvetica,Arial,sans-serif">
<defs><pattern id="dune" width="14" height="10" patternUnits="userSpaceOnUse"><path d="M1 7q3-4 6 0M8 3q2-3 5 0" stroke="#a08a5a" stroke-width=".8" fill="none" opacity=".55"/></pattern>
<pattern id="salt" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" stroke="#8a8a8a" stroke-width=".8" opacity=".5"/></pattern></defs><rect width="100%" height="100%" fill="#b9d2de"/>`;
for(const t of m.terr){ const X=t.owner==='X'; s+=`<path d="${dPoly(t.mp)}" fill="${fill(t)}" stroke="${X?'#ddd5c0':'#5f5140'}" stroke-width="${X?0.4:1.1}" fill-rule="evenodd"/>`;
  if(t.flags.includes('desert')) s+=`<path d="${dPoly(t.mp)}" fill="url(#dune)" fill-rule="evenodd"/>`;
  if(t.name==='Qattara') s+=`<path d="${dPoly(t.mp)}" fill="url(#salt)" fill-rule="evenodd"/>`; }
// frontier wire
// coast road
s+=`<path d="M${m.road.map(n=>by[n].xy.join(',')).join('L')}" fill="none" stroke="#2b2b2b" stroke-width="3"/><path d="M${m.road.map(n=>by[n].xy.join(',')).join('L')}" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="7 5"/>`;
// desert tracks: every link that touches a desert territory
const seen=new Set(); for(const a in m.adj) for(const b of m.adj[a]){ const k=[a,b].sort().join('|'); if(seen.has(k)) continue; seen.add(k); const A=by[a],B=by[b]; if(A.owner==='X'||B.owner==='X') continue; if(!(A.flags.includes('desert')||B.flags.includes('desert'))) continue;
  s+=`<path d="M${A.xy.join(',')}L${B.xy.join(',')}" stroke="#7a5c2e" stroke-width="1.6" stroke-dasharray="2 4" fill="none"/>`; }
// convoys from Italy, past Malta
const top=[m.malta[0]-30,0]; for(const p of ['Tripoli','Benghazi','Tobruk']){ const [x,y]=by[p].xy; s+=`<path d="M${top[0]},${top[1]+40}Q${(top[0]+x)/2},${(40+y)/2-30} ${x},${y-10}" fill="none" stroke="#2f5f8a" stroke-width="1.6" stroke-dasharray="9 6" opacity=".85"/>`; }
s+=`<g transform="translate(${m.malta[0]},${m.malta[1]})"><circle r="9" fill="#9b2c1f" stroke="#fff" stroke-width="1.5"/><text y="-13" text-anchor="middle" font-size="12" font-weight="700" fill="#7a1f15">MALTA</text></g>`;
for(const t of m.terr){ const [x,y]=t.xy; if(t.owner==='X'){ if(['Qattara','Sicily','Crete','Tunisia'].includes(t.name)) s+=`<text x="${x}" y="${y}" text-anchor="middle" font-size="10" font-style="italic" fill="#7d7460">${t.name==='Qattara'?'Qattara Depression (impassable)':t.name}</text>`; continue; }
  const f=t.flags, obj=f.includes('obj'); let tag=(f.includes('port')?'⚓':'')+(f.includes('fort')?'▣':'');
  s+=`<circle cx="${x}" cy="${y}" r="${obj?5:3.5}" fill="${t.owner==='I'?'#3d4348':'#9b2c1f'}" stroke="#fff" stroke-width="1"/>`;
  s+=`<text x="${x}" y="${y-(f.includes('desert')?-16:9)}" text-anchor="middle" font-size="${obj?13:11}" font-weight="${obj||f.includes('port')?700:400}" fill="#1d1d1d" stroke="#fff" stroke-width="2.6" paint-order="stroke" stroke-opacity=".7">${obj?'★ ':''}${t.name}${tag?' '+tag:''}</text>`; }
s+=`<g font-size="11" fill="#222"><rect x="14" y="${m.H-98}" width="500" height="86" fill="#fff" opacity=".82" rx="4"/>
<text x="24" y="${m.H-80}"><tspan font-weight="700">Coast road</tspan> (solid): all pieces. <tspan font-weight="700">Desert</tspan> (dunes, dotted tracks): panzer and motorised only.</text>
<text x="24" y="${m.H-64}">Grey dot: Axis-held on 22 June 1941. Red dot: British-held. ★ objective, anchor = port, ▣ fortress</text>
<text x="24" y="${m.H-48}">Blue dashes: convoy routes from Italy, all within reach of Malta.</text>
<text x="24" y="${m.H-32}">24 territories: 17 on the road, 7 in the desert.</text></g>`;
s+='</svg>'; await sharp(Buffer.from(s)).png().toFile('af_draft.png');
const meta=await sharp('af_draft.png').metadata(); console.log(meta.width,meta.height);
await sharp('af_draft.png').extract({left:Math.round(meta.width*0.40),top:Math.round(meta.height*0.36),width:Math.round(meta.width*0.52),height:Math.round(meta.height*0.5)}).toFile('af_east.png');
