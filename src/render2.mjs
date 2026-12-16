import fs from 'fs'; import sharp from 'sharp'; import {SETUP} from './setup.mjs';
const m=JSON.parse(fs.readFileSync('map.json'));
console.log('Warsaw adj',m.adj['Warsaw'].join(','),'| Lublin adj',m.adj['Lublin'].join(','),'| Iasi adj',m.adj['Iasi'].join(','),'| Hungary adj',m.adj['Hungary'].join(','));
const fill={G:'#a3a8ac',F:'#c3ccd6',R:'#d6c392',H:'#b9c4a3',S:'#e3b3a0',X:'#ebe8e1'};
const cc={G:'#3d4348',S:'#9b2c1f',r:'#8a6d1f',f:'#3f5f86',h:'#55702f'};
const dPoly=mp=>mp.map(poly=>poly.map(r=>'M'+r.map(p=>p.join(',')).join('L')+'Z').join('')).join('');
let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.W} ${m.H}" width="${m.W*1.6}" height="${m.H*1.6}" font-family="Helvetica,Arial,sans-serif">
<defs><pattern id="marsh" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 6h5M4 2h4" stroke="#5b7a5a" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="#c5d8e4"/>`;
for(const t of m.terr){ s+=`<path d="${dPoly(t.mp)}" fill="${fill[t.owner]}" stroke="${t.owner==='X'?'#d9d5cc':'#6b5a52'}" stroke-width="${t.owner==='X'?0.5:1}" fill-rule="evenodd"/>`; if(t.flags.includes('marsh')) s+=`<path d="${dPoly(t.mp)}" fill="url(#marsh)"/>`; }
for(const r of Object.values(m.rivers)) s+=`<path d="M${r.map(p=>p.join(',')).join('L')}" fill="none" stroke="#4f86b5" stroke-width="2.5" opacity=".8"/>`;
function counter(x,y,col,kind,n){ let g=`<g transform="translate(${x},${y})"><rect x="-11" y="-8" width="22" height="16" rx="2" fill="${col}" stroke="#fff" stroke-width="1"/>`;
  if(kind==='i') g+=`<path d="M-7,-5L7,5M-7,5L7,-5" stroke="#fff" stroke-width="1.2" opacity=".55"/>`;
  if(kind==='a') g+=`<ellipse rx="7.5" ry="4.5" fill="none" stroke="#fff" stroke-width="1.2" opacity=".55"/>`;
  if(kind==='air') g+=`<path d="M-7,0L7,0M0,-5L0,5" stroke="#fff" stroke-width="1.2" opacity=".55"/>`;
  return g+`<text y="4" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${n}</text></g>`; }
let tot={};
for(const t of m.terr){ if(t.owner==='X') continue; const [x,y]=t.xy; const obj=t.flags.includes('obj');
  s+=`<text x="${x}" y="${y-12}" text-anchor="middle" font-size="${obj?12:10}" font-weight="${obj?700:400}" fill="#1d1d1d" stroke="#fff" stroke-width="2.5" paint-order="stroke" stroke-opacity=".6">${obj?'★ ':''}${t.name}</text>`;
  const u=SETUP[t.name]; if(!u) continue; const side=t.owner==='S'?'S':'G'; const list=[];
  for(const k of ['i','a','r','f','h','air']) if(u[k]){ list.push([k,u[k]]); const key=(side==='S'?'S_':'A_')+k; tot[key]=(tot[key]||0)+u[k]; }
  list.forEach(([k,n],j)=>{ const col=k==='r'?cc.r:k==='f'?cc.f:k==='h'?cc.h:cc[side]; const kind=(k==='a'||k==='h')?'a':k==='air'?'air':'i'; s+=counter(x+(j-(list.length-1)/2)*24,y+2,col,kind,n); }); }
s+='</svg>'; await sharp(Buffer.from(s)).png().toFile('setup_draft.png');
// crop of the border zone for phone legibility
await sharp('setup_draft.png').extract({left:300,top:0,width:900,height:760}).toFile('setup_north.png');
console.log(JSON.stringify(tot));
