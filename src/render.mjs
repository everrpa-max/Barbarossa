import fs from 'fs'; import sharp from 'sharp';
const m=JSON.parse(fs.readFileSync('map.json'));
const fill={G:'#8e9499',F:'#b9c4cf',R:'#c9b27a',H:'#a9b58f',S:'#d9a08a',X:'#e9e6df'};
const dPoly=mp=>mp.map(poly=>poly.map(r=>'M'+r.map(p=>p.join(',')).join('L')+'Z').join('')).join('');
let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.W} ${m.H}" width="${m.W}" height="${m.H}" font-family="Helvetica,Arial,sans-serif">
<defs><pattern id="marsh" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 6h5M4 2h4" stroke="#5b7a5a" stroke-width="1"/></pattern></defs>
<rect width="100%" height="100%" fill="#c5d8e4"/>`;
for(const t of m.terr){ s+=`<path d="${dPoly(t.mp)}" fill="${fill[t.owner]}" stroke="${t.owner==='X'?'#d5d1c8':'#5a4a42'}" stroke-width="${t.owner==='X'?0.5:1}" fill-rule="evenodd"/>`;
  if(t.flags.includes('marsh')) s+=`<path d="${dPoly(t.mp)}" fill="url(#marsh)"/>`; }
for(const r of Object.values(m.rivers)) s+=`<path d="M${r.map(p=>p.join(',')).join('L')}" fill="none" stroke="#4f86b5" stroke-width="2.5" stroke-linejoin="round" opacity=".85"/>`;
for(const t of m.terr){ if(t.owner==='X') continue; const [x,y]=t.xy; const obj=t.flags.includes('obj');
  s+= obj?`<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="#222" stroke-width="2"/>`:`<circle cx="${x}" cy="${y}" r="2" fill="#333"/>`;
  s+=`<text x="${x}" y="${y-7}" text-anchor="middle" font-size="${obj?13:11}" font-weight="${obj?700:400}" fill="#1d1d1d" stroke="#fff" stroke-width="2.5" paint-order="stroke" stroke-opacity=".6">${t.name}</text>`; }
s+='</svg>'; fs.writeFileSync('map_draft.svg',s);
await sharp(Buffer.from(s)).png().toFile('map_draft.png');
console.log('svg bytes',s.length);
