// Barbarossa touch interface. Expects window.D (map data) and window.Game (rules).
(function () {
  const G = Game, T = G.TYPES;
  const FILL = { G: '#9aa3a6', F: '#bcc8cf', R: '#d2c08c', H: '#b3bf9c', S: '#deb09b', X: '#e9e4d4' };
  const CC = { G: '#3f4a52', S: '#a3312a', R: '#8a6d1f', F: '#3f5f86', H: '#55702f', I: '#6b5b8a', B: '#a35a1f' };
  const WX = { clear: 'Clear', mud: 'Mud', frost: 'Frost', winter: 'Winter' };
  const WXNOTE = { mud: 'Mud season: panzers move 1 and cannot exploit.', winter: 'Deep winter: German attacks are at −1.', frost: 'The ground has frozen: movement is back to normal.', clear: 'The weather has cleared.' };
  const KEY = 'barbarossa.save.v4'; // v4: North Africa runs on the same clock, so earlier games are not carried over
  try { localStorage.removeItem('barbarossa.save.v3'); } catch (e) {}
  const ZC = { N: '#2f6fb0', C: '#7a4fa3', S: '#8a5a2b', K: '#2f7d74' }; // rail line colours, kept apart from the green/amber/red of supply
  const zoneOf = (n) => G.ZONE[n] || (by[n].o === 'F' ? null : G.HOME[n]);
  const OWN = { G: 'Germany', F: 'Finland', R: 'Romania', H: 'Hungary', S: 'Soviet Union' };
  const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('map');
  const $ = (id) => document.getElementById(id);
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
  const by = {}; D.T.forEach((t) => (by[t.n] = t));

  // ---- static map ----
  const defs = el('defs', {}), pat = el('pattern', { id: 'marsh', width: 8, height: 8, patternUnits: 'userSpaceOnUse' }, defs);
  el('path', { d: 'M0 6h5M4 2h4', stroke: '#5b7a5a', 'stroke-width': 1 }, pat);
  const mp = el('pattern', { id: 'mtnp', width: 22, height: 16, patternUnits: 'userSpaceOnUse' }, defs); el('path', { d: 'M2 12l5 -8l5 8M13 15l4 -6l4 6', fill: 'none', stroke: '#5d5248', 'stroke-width': 1.1, 'stroke-linejoin': 'round', opacity: 0.55 }, mp); el('path', { d: 'M7 4l1.6 2.6l-3.2 0z', fill: '#fff', opacity: 0.7 }, mp);
  const hatch = el('pattern', { id: 'sea', width: 14, height: 14, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-8)' }, defs); el('path', { d: 'M0 4q3.5 -2 7 0t7 0M0 11q3.5 -2 7 0t7 0', fill: 'none', stroke: '#9db7c2', 'stroke-width': 0.7, opacity: 0.7 }, hatch);
  const fogp = el('pattern', { id: 'fogp', width: 130, height: 84, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-9)' }, defs); for (const [cx, cy, rx, ry, o] of [[28, 20, 40, 15, 0.16], [96, 58, 46, 17, 0.15], [112, 10, 24, 9, 0.1], [12, 66, 28, 11, 0.1], [62, 40, 30, 8, 0.08]]) el('ellipse', { cx, cy, rx, ry, fill: '#0e1114', opacity: o }, fogp);
  const dots = el('pattern', { id: 'grain', width: 5, height: 5, patternUnits: 'userSpaceOnUse' }, defs); el('circle', { cx: 1, cy: 1, r: 0.45, fill: '#5d5248', opacity: 0.16 }, dots); el('circle', { cx: 3.5, cy: 3.4, r: 0.35, fill: '#fff', opacity: 0.22 }, dots);
  el('rect', { x: -400, y: -400, width: D.W + 800, height: D.H + 800, fill: 'url(#sea)', 'pointer-events': 'none' });
  const gC = el('g', {});
  const land = D.T.map((t) => t.d).join(''); el('path', { d: land, class: 'coast' }, gC); el('path', { d: land, class: 'coast2' }, gC);
  const gT = el('g', {}), gM = el('g', {}), gS = el('g', { 'pointer-events': 'none' }), gR = el('g', {}), gF = el('g', { 'pointer-events': 'none' }), gL = el('g', {}), gN = el('g', {}), gI = el('g', { 'pointer-events': 'none' }), gU = el('g', {});
  // one row of pictograms over each name says what the ground does: f = fill, s = stroke, C = colour chosen by state
  const IC = {
    fort: [['M-4.5 4V-1.5h2v-2.5h1.6v2.5h1.8v-2.5h1.6v2.5h2V4z', 'f#20262b']],
    mtn: [['M-5.5 4L-1.5 -4.5L1 -0.5L2.6 -2.6L5.5 4Z', 'f#5d5248'], ['M-1.5 -4.5l-1.4 2.9l1.4 0.8l1.3 -0.9z', 'f#fff']],
    snow: [['M0 -4.5V4.5M-3.9 -2.2L3.9 2.2M-3.9 2.2L3.9 -2.2', 's#2f6fb0']],
    river: [['M-5 -1.5q2.5 -3 5 0t5 0M-5 2.5q2.5 -3 5 0t5 0', 's#2f6fb0']],
    marsh: [['M-5 4H5M-3 4V-1M0 4V-4M3 4V-2M-3 -1l-1.5 -1.5M0 -4l1.5 -1M3 -2l1.5 -1.5', 's#4d7a4c']],
    oil: [['M-3.5 4L0 -5L3.5 4M-2.3 1h4.6M-1.2 -2h2.4M-5 4h10', 's#20262b']],
    part: [['M-5.5 3.2h4M1.5 3.2h4M-4.2 5v-3.6M4.2 5v-3.6M-2.6 5v-3.6M2.6 5v-3.6', 'sC'], ['M0.6 -5l-2.2 3.6h2.6l-1.6 3.4', 'sC']],
    food: [['M0 5V-4.5M0 -2.2l-2.8 -1.6M0 -2.2l2.8 -1.6M0 0.4l-3 -1.7M0 0.4l3 -1.7M0 3l-3 -1.7M0 3l3 -1.7', 'sC']],
  };
  const icAttr = (k, c) => (k[0] === 'f' ? { fill: k.slice(1) } : { fill: 'none', stroke: k === 'sC' ? c : k.slice(1), 'stroke-width': 1.25, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const icHtml = (name, c) => '<svg class="ic" viewBox="-6.5 -6.5 13 13" aria-hidden="true">' + IC[name].map(([d, k]) => { const a = icAttr(k, c); return '<path d="' + d + '" ' + Object.keys(a).map((x) => x + '="' + a[x] + '"').join(' ') + '/>'; }).join('') + '</svg>';
  const FOODC = { fresh: '#2f7d3a', active: '#b8741a' };
  function iconsOf(t) { // what to show over a territory's name, in a fixed order
    const out = [];
    if (t.f.includes('fort')) out.push(['fort']);
    if (t.f.includes('mtn')) { out.push(['mtn']); if (G.nbrs(D, t.n).some((x) => G.passShut(S, t.n, x))) out.push(['snow']); }
    if (t.f.includes('river')) out.push(['river']);
    if (t.f.includes('marsh')) out.push(['marsh']);
    if (t.f.includes('oil')) out.push(['oil']);
    { const pc = G.partisanChance(S, D, t.n); if (pc > 0 && !(S.cutRail && S.cutRail[t.n])) out.push(['part', pc >= 0.2 ? '#c4281c' : '#b8741a']); }
    const ls = G.lootState(S, D, t.n); if (ls === 'fresh') out.push(['food', FOODC.fresh, G.forageTurns(D, t.n, S.turn) + 1]); else if (ls === 'active') out.push(['food', FOODC.active, G.lootLeft(S, t.n, D)]);
    return out;
  }
  const paths = {};
  D.T.forEach((t) => {
    const p = el('path', { d: t.d, fill: FILL[t.o], 'fill-rule': 'evenodd', class: 't' + (t.o === 'X' ? ' x' : '') }, gT);
    paths[t.n] = p; p.dataset.n = t.n;
    if (t.f.includes('marsh')) el('path', { d: t.d, fill: 'url(#marsh)', 'pointer-events': 'none' }, gM);
    if (t.f.includes('mtn')) el('path', { d: t.d, fill: 'url(#mtnp)', 'pointer-events': 'none' }, gM);
    if (t.o !== 'X' && zoneOf(t.n)) el('path', { d: t.d, fill: ZC[zoneOf(t.n)], opacity: 0.3, 'pointer-events': 'none' }, gM);
  });
  el('path', { d: land, fill: 'url(#grain)', 'pointer-events': 'none' }, gM);
  if (D.b41) el('path', { d: D.b41, class: 'border41' }, gR);
  if (D.zb) { el('path', { d: D.zb, class: 'zb1' }, gR); el('path', { d: D.zb, class: 'zb2' }, gR); }
  for (const k in D.rivers) el('path', { d: 'M' + D.rivers[k].map((p) => p.join(',')).join('L'), fill: 'none', stroke: '#4f86b5', 'stroke-width': 2.5, opacity: 0.8, 'pointer-events': 'none', class: 'riv' }, gR);
  D.T.forEach((t) => {
    if (t.o === 'X') return;
    const obj = t.f.includes('obj');
    el('text', { x: t.xy[0], y: t.xy[1] - 12, 'text-anchor': 'middle', class: 'lab' + (obj ? ' obj' : '') }, gN).textContent = (obj ? '★ ' : '') + t.n;
    if (zoneOf(t.n)) el('text', { x: t.xy[0], y: t.xy[1] + 22, 'text-anchor': 'middle', class: 'zl', fill: ZC[zoneOf(t.n)] }, gN).textContent = G.LINES[zoneOf(t.n)].name;
  });

  // the land wears the season: snow, mud and rain, frost, autumn and spring tints
  { const sn = el('pattern', { id: 'snowp', width: 64, height: 56, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-7)' }, defs);
    for (const [cx, cy, rx, ry, o] of [[18, 14, 22, 7, 0.5], [50, 40, 20, 6, 0.42], [6, 44, 12, 4, 0.34]]) el('ellipse', { cx, cy, rx, ry, fill: '#fff', opacity: o }, sn);
    for (const [cx, cy, r] of [[8, 6, 1.1], [30, 28, 0.9], [44, 10, 1.3], [58, 24, 0.8], [22, 46, 1.1], [38, 50, 0.9], [52, 52, 1.2], [14, 30, 0.8]]) el('circle', { cx, cy, r, fill: '#fff', opacity: 0.95 }, sn);
    const mu = el('pattern', { id: 'mudp', width: 30, height: 26, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(18)' }, defs);
    el('path', { d: 'M4 2v7M15 12v7M25 4v6M9 17v6M21 20v5', stroke: '#4d5f6b', 'stroke-width': 0.9, 'stroke-linecap': 'round', opacity: 0.5 }, mu);
    for (const [cx, cy, rx, ry] of [[9, 11, 5, 1.6], [23, 15, 4, 1.3]]) el('ellipse', { cx, cy, rx, ry, fill: '#4a3a28', opacity: 0.22 }, mu);
    el('path', { d: land, id: 'tint', class: 'tint' }, gS); el('path', { d: land, id: 'tex', class: 'tint' }, gS); }
  const SEASON = { summer: ['#000', 0, null, 0, '#b9cdd4'], autumn: ['#c98a2b', 0.13, null, 0, '#b6c9cf'], mud: ['#7a5a36', 0.24, 'mudp', 1, '#aebfc4'], frost: ['#eef3f5', 0.3, 'snowp', 0.35, '#bfced3'], winter: ['#fff', 0.5, 'snowp', 1, '#ccd7da'], thaw: ['#eef3f5', 0.22, 'mudp', 0.6, '#b9c9ce'], spring: ['#86b35c', 0.12, null, 0, '#b9cdd4'] };
  function season() { const w = G.weather(S.turn), m = +new Date(Date.UTC(1941, 5, 22) + (S.turn - 1) * 14 * 864e5).getUTCMonth() + 1; return w === 'winter' ? 'winter' : w === 'frost' ? 'frost' : w === 'mud' ? 'mud' : m === 3 ? 'thaw' : m === 5 ? 'spring' : m >= 9 && m <= 10 ? 'autumn' : 'summer'; }
  function dress() { const k = season(), [c, o, pat, po, sea] = SEASON[k]; if (svg.dataset.season === k) return; svg.dataset.season = k;
    const t = document.getElementById('tint'), x = document.getElementById('tex'); t.setAttribute('fill', c); t.style.fillOpacity = o; x.setAttribute('fill', pat ? 'url(#' + pat + ')' : 'none'); x.style.opacity = po; $('wrap').style.background = sea; }
  { // names for seas and neutral lands, and the map's title block
    const mid = (a, b, fx, fy) => [by[a].xy[0] + (by[b].xy[0] - by[a].xy[0]) * fx, by[a].xy[1] + (by[b].xy[1] - by[a].xy[1]) * fy];
    const sea = (txt, p, rot) => (el('text', { x: p[0], y: p[1], 'text-anchor': 'middle', class: 'sealab', transform: 'rotate(' + (rot || 0) + ' ' + p[0] + ' ' + p[1] + ')' }, gN).textContent = txt);
    if (by.Baku && by.Astrakhan) sea('Caspian', [by.Baku.xy[0] + 62, (by.Baku.xy[1] + by.Astrakhan.xy[1]) / 2], 75);
    sea('Baltic Sea', mid('Sweden', 'Riga', 0.6, 0.72), -62); sea('Black Sea', [(by.Odessa.xy[0] + by.Crimea.xy[0]) / 2 - 10, Math.max(by.Odessa.xy[1], by.Crimea.xy[1]) + 52], 0);
    for (const [n, txt] of [['Germany', 'German Reich'], ['Slovakia', 'Slovakia'], ['Sweden', 'Sweden'], ['Yugoslavia', 'Yugoslavia'], ['Bulgaria', 'Bulgaria'], ['Ankara', 'Turkey'], ['Persia', 'Persia']]) if (by[n]) el('text', { x: by[n].xy[0], y: by[n].xy[1], 'text-anchor': 'middle', class: 'neut' }, gN).textContent = txt;
    const c = el('g', { class: 'cart', transform: 'translate(' + 14 + ',' + (D.H - 150) + ')', 'pointer-events': 'none' }, gN);
    el('rect', { width: 214, height: 132 }, c); el('rect', { x: 4, y: 4, width: 206, height: 124, fill: 'none', 'stroke-width': 0.5 }, c);
    el('text', { x: 107, y: 24, 'text-anchor': 'middle', class: 'c1' }, c).textContent = 'LAGE OST · 1 : 4 000 000';
    el('text', { x: 107, y: 50, 'text-anchor': 'middle', class: 'c2' }, c).textContent = 'BARBAROSSA';
    el('text', { x: 107, y: 64, 'text-anchor': 'middle', class: 'c1' }, c).textContent = '22 JUNE 1941';
    el('line', { x1: 20, x2: 194, y1: 73, y2: 73, 'stroke-width': 0.6 }, c);
    [['i', 'Infantry'], ['a', 'Armour'], ['air', 'Air']].forEach(([k, n], i) => { const g = el('g', { transform: 'translate(' + (38 + i * 68) + ',90)' }, c); el('rect', { x: -11, y: -8, width: 22, height: 16, rx: 2, fill: '#3f4a52', stroke: '#f3efe2' }, g);
      glyph(k, el('g', { transform: 'translate(4.5,0) scale(1.25)' }, g));
      el('text', { y: 20, 'text-anchor': 'middle', class: 'c3' }, g).textContent = n; });
    el('path', { d: 'M20 122h60M20 119v6M50 119v6M80 119v6', fill: 'none', 'stroke-width': 1 }, c); el('text', { x: 86, y: 125, class: 'c3' }, c).textContent = '0 — 150 — 300 km';
  }
  // ---- game state ----
  let S = load() || G.newGame(D), undo = [], sel = null, pick = {}, battle = null, battleAf = null, wipe = false;
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.ctrl && o.units && o.ctrl.Moscow ? G.migrate(o, D) : null; } catch (e) { return null; } }
  // saves go to this device and, when the page is allowed to, to the artifact's own store, which survives updates and other devices
  let cloud = null, cloudBusy = false, cloudNext = null, cloudOffer = null, touched = false;
  let booting = true; // nothing is saved until the page has finished starting up
  function persist() { if (booting) return; S.savedAt = Date.now(); touched = true; const str = G.snapshot(S); try { localStorage.setItem(KEY, str); } catch (e) {} pushCloud({ json: str, at: S.savedAt, turn: S.turn }); }
  function pushCloud(rec) {
    if (!cloud || cloudBusy) { cloudNext = rec; return; }
    cloudBusy = true; cloudNext = null;
    Promise.resolve().then(() => cloud.set(rec)).catch(() => {}).then(() => { cloudBusy = false; if (cloudNext) { const n = cloudNext; setTimeout(() => pushCloud(n), 1500); } });
  }
  function adopt(rec) { try { const o = JSON.parse(rec.json); if (!(o && o.ctrl && o.units && o.ctrl.Moscow)) return; booting = true; S = G.migrate(o, D); undo = []; battle = null; railMode = false; $('modal').hidden = true; select(null); boot(); booting = false; cloudNext = null; toast('Saved game restored: ' + G.dateOf(S.turn) + '.'); } catch (e) {} }
  function save() { if (battle || battleAf || S.phase === 'soviet') return; persist(); }
  const groups = (us) => { const g = {}; for (const u of us) { const k = u.hvy && u.known ? 'S_hvy' : u.type; (g[k] = g[k] || []).push(u); } return G.ORDER.filter((k) => g[k]).map((k) => [k, g[k]]); };

  const SUPC = { full: '#3c9a52', strained: '#f2a93b', out: '#d0281c' };
  // silhouettes, drawn in the left half of a counter: tank in profile, aircraft from above, helmet for infantry
  function glyph(k, g) {
    const GLYPH = {
      a: 'M-9.6,2.2h10.2a1.7,1.7 0 0 1 0,3.4h-10.2a1.7,1.7 0 0 1 0,-3.4zM-9,-0.6h9l0.8,2.2h-10.4zM-7.6,-4.4h4.6l0.8,1.2h3.6v1.1h-3.4v1.5h-5.6z',
      air: 'M-4.5,-6.6l1,2.6v2.2l4.6,1.6v1.5l-4.6,-0.5v2.6l1.9,1.3v1.1l-2.9,-0.6l-2.9,0.6v-1.1l1.9,-1.3v-2.6l-4.6,0.5v-1.5l4.6,-1.6v-2.2z',
      i: 'M-9.3,1.2c-0.2,-7.6 9.4,-7.6 9.4,-0.6l1,2.3h-4.2l-0.6,-1.4h-5.3zM-8.2,2.6h3.6l0.5,1.3h-4.1zM-7.8,4.7h3.9v0.9h-3.9z' };
    GLYPH.sec = 'M-9.4,-5.2h9.6v4.6c0,3.6 -2.6,5.2 -4.8,6.2c-2.2,-1 -4.8,-2.6 -4.8,-6.2zM-6.2,-1.2h3.2M-4.6,-2.8v3.2';
    if (k === 'sec') { el('path', { d: GLYPH.sec.split('M-6.2')[0], fill: '#fff' }, g); el('path', { d: 'M-6.4,-1.4h3.6M-4.6,-3.2v3.6', stroke: '#6f7a5c', 'stroke-width': 1.1, fill: 'none' }, g); return; }
    el('path', { d: GLYPH[k === 'a' || k === 'air' ? k : 'i'], fill: '#fff' }, g); }
  let vis = null, seen = { turn: 0, m: {} };
  const fogged = (n) => (vis && S.ctrl[n] === 'S' && vis[n] !== 'contact' ? vis[n] || 'none' : null);
  const BAND = ['no troops seen', 'a weak force', 'a moderate force', 'a strong force'];
  function counter(x, y, type, us, cls, sup, parent) {
    const t = T[type], g = el('g', { class: 'c ' + (cls || ''), transform: 'translate(' + x + ',' + y + ')' }, parent || gU);
    el('rect', { x: -10, y: -6.5, width: 22, height: 16, rx: 2, class: 'csh' }, g);
    el('rect', { x: -11, y: -8, width: 22, height: 16, rx: 2, fill: t.col || CC[t.nat], class: 'cr' }, g);
    glyph(t.k, g);
    el('line', { x1: 1.6, x2: 1.6, y1: -6, y2: 6, stroke: '#fff', 'stroke-width': 0.5, opacity: 0.35 }, g);
    el('text', { x: 6.3, y: 4, 'text-anchor': 'middle', class: 'cn' }, g).textContent = us.length;
    if (sup) el('rect', { x: -11, y: 9, width: 22, height: 3.5, rx: 1, fill: SUPC[sup], stroke: '#fff', 'stroke-width': 0.5 }, g);
    if (us.some((u) => u.steps < t.steps)) el('circle', { cx: 9, cy: -6, r: 3, fill: '#f2c84b', stroke: '#222', 'stroke-width': 0.6 }, g);
  }
  function draw() {
    while (gU.firstChild) gU.removeChild(gU.firstChild);
    while (gL.firstChild) gL.removeChild(gL.firstChild);
    const sup = G.supplyInfo(S, D), seenE = {};
    for (const a of sup.net) { if (by[a].o !== 'S') continue; for (const b of G.nbrs(D, a)) { if (!sup.net.has(b) || seenE[b + '|' + a]) continue; seenE[a + '|' + b] = 1; const A = by[a].xy, B = by[b].xy; el('path', { d: 'M' + A + 'L' + B, class: 'rl1', stroke: ZC[zoneOf(a)] || '#1f2326' }, gL); el('path', { d: 'M' + A + 'L' + B, class: 'rl2' }, gL); } }
    const dest = sel ? destinations() : {}, mvPhase = S.phase === 'move1' || S.phase === 'move2';
    const prev = S.phase === 'logistics' ? G.supplyStatus(S, D, S.alloc).st : null;
    vis = G.FOG ? G.sight(S, D) : null;
    dress();
    while (gF.firstChild) gF.removeChild(gF.firstChild);
    while (gI.firstChild) gI.removeChild(gI.firstChild);
    for (const t of D.T) { if (t.o === 'X') continue; const list = iconsOf(t); if (!list.length) continue;
      const w = list.reduce((a, i) => a + (i[2] !== undefined ? 17 : 12), 0), g = el('g', { transform: 'translate(' + (t.xy[0] - w / 2) + ',' + (t.xy[1] - 28) + ')' }, gI); let cx = 0;
      el('rect', { x: -2.5, y: -6.5, width: w + 5, height: 13, rx: 6.5, class: 'icbg' }, g);
      for (const [name, c, num] of list) { const gi = el('g', { transform: 'translate(' + (cx + 6) + ',0) scale(0.92)' }, g); for (const [d, k] of IC[name]) el('path', Object.assign({ d }, icAttr(k, c)), gi); if (num !== undefined) el('text', { x: cx + 14, y: 3.2, 'text-anchor': 'middle', class: 'icn', fill: c }, g).textContent = num; cx += num !== undefined ? 17 : 12; } }
    if (vis) { if (seen.turn !== S.turn) seen = { turn: S.turn, m: {} }; for (const n in vis) if (vis[n] === 'contact') seen.m[n] = 1; for (const n in seen.m) if (S.ctrl[n] === 'S') vis[n] = 'contact'; }
    for (const t of D.T) {
      if (t.o === 'X') continue;
      const p = paths[t.n], axis = S.ctrl[t.n] === 'A', fg = fogged(t.n), us = fg ? [] : S.units[t.n];
      p.setAttribute('fill', axis ? (t.o === 'S' ? '#b9bdc1' : FILL[t.o]) : FILL.S);
      p.setAttribute('class', 't' + (t.n === sel ? ' sel' : '') + (dest[t.n] ? (dest[t.n] === 'attack' ? ' atk' : ' nb') : '') + (us.some((u) => u.oos) ? ' oos' : ''));
      const [x, y] = t.xy, g = [];
      if (fg) { el('path', { d: t.d, class: fg === 'recon' ? 'fog1' : 'fog2' }, gF); if (fg !== 'recon') el('path', { d: t.d, fill: 'url(#fogp)' }, gF); }
      if (fg === 'recon') { const b = G.intel(S, D, t.n), c = el('g', { class: 'rc', transform: 'translate(' + x + ',' + (y + 2) + ')' }, gU); el('rect', { x: -13, y: -7, width: 26, height: 14, rx: 2 }, c); if (b) for (let i = 0; i < b; i++) el('rect', { x: -8.5 + i * 6.5, y: -3.5, width: 4.5, height: 7, class: 'pip' }, c); else el('text', { y: 3.5, 'text-anchor': 'middle' }, c).textContent = 'clear'; }
      const free = mvPhase && axis ? new Set(G.movable(S, D, t.n).map((u) => u.id)) : null;
      for (const [k, list] of groups(us)) {
        if (!free || T[k].side !== 'A') { g.push([k, list, '']); continue; }
        const can = list.filter((u) => free.has(u.id)), not = list.filter((u) => !free.has(u.id));
        if (can.length) g.push([k, can, 'free']); if (not.length) g.push([k, not, 'spent']);
      }
      const worst = (list) => { if (T[list[0].type].side !== 'A') return null; const v = list.map((u) => (prev ? prev[u.id] : u.oos ? 'out' : u.strained ? 'strained' : 'full')); const w = v.includes('out') ? 'out' : v.includes('strained') ? 'strained' : 'full'; return w === 'full' && !prev ? null : w; };
      g.forEach(([k, list, st], j) => counter(x + (j - (g.length - 1) / 2) * 24, y + 2, k, list, (list.some((u) => u.oos) ? 'cut ' : '') + st, worst(list)));
      if (dest[t.n]) el('circle', { cx: x + 9, cy: y - 27, r: 4.5, fill: SUPC[G.forecast(S, D, t.n, sup)], stroke: '#fff', 'stroke-width': 1.2, 'pointer-events': 'none' }, gU);
      const b = S.battles[t.n];
      if (b) { const ga = groups(b); ga.forEach(([k, list], j) => counter(x + (j - (ga.length - 1) / 2) * 24, y + 21, k, list, 'atkc')); }
    }
    if (battle && by[battle.target]) el('circle', { cx: by[battle.target].xy[0], cy: by[battle.target].xy[1], r: 16, class: 'bring' }, gU);
    for (const n in S.cutRail || {}) if (S.ctrl[n] === 'A') el('text', { x: by[n].xy[0] + 16, y: by[n].xy[1] - 6, class: 'cutx' }, gU).textContent = '✕';
    for (const n of Object.keys(dest)) gT.appendChild(paths[n]);
    if (sel) gT.appendChild(paths[sel]);
    const o = G.objectives(S, D);
    $('date').textContent = G.dateOf(S.turn) + ' · ' + WX[G.weather(S.turn)];
    $('objs').textContent = '★ ' + o.held + '/' + o.total;
    const nb = Object.keys(S.battles).length, mv = S.phase === 'move1' || S.phase === 'move2';
    $('phase').textContent = (S.phase === 'logistics' ? (G.SIMPLE ? 'Briefing' : 'Logistics') : S.phase === 'move1' ? 'Move' : S.phase === 'move2' ? 'Exploit' : 'Battles') + ' · Fuel ' + S.fuel;
    $('go').textContent = S.phase === 'logistics' ? (G.SIMPLE ? 'Briefing' : 'Sign off plan') : nb ? 'Fight ' + nb + (nb > 1 ? ' battles' : ' battle') : S.phase === 'move1' ? 'End moves' : 'End turn';
    save();
    if (theatre === 'af') afChrome();
    $('undo').disabled = !mv || !undo.length;
    $('undo').textContent = undo.length > 1 ? 'Undo (' + undo.length + ')' : 'Undo';
  }

  // ---- selection and movement ----
  const pickedIds = () => { const ids = []; if (!sel) return ids; for (const [k, list] of groups(G.movable(S, D, sel))) ids.push(...list.slice(0, pick[k] || 0).map((u) => u.id)); return ids; };
  let railMode = false;
  const railIds = () => { const ids = pickedIds(); return S.units[sel].filter((x) => ids.includes(x.id) && G.canRail(S, x)).map((x) => x.id); }; // of the chosen pieces, those that can still entrain
  function destinations() {
    const out = {}, ids = pickedIds(), us = S.units[sel].filter((u) => ids.includes(u.id));
    if (railMode) { const rd = G.railDests(S, D, sel, railIds()); for (const to in rd) out[to] = 'rail'; return out; }
    for (const to of G.nbrs(D, sel)) if (us.some((u) => !G.blocked(S, D, u, sel, to)))
      out[to] = S.ctrl[to] !== 'A' && G.enemyUnits(S, to, 'A').length ? 'attack' : 'move';
    return out;
  }
  const ready = () => D.T.filter((t) => t.o !== 'X' && S.ctrl[t.n] === 'A' && G.movable(S, D, t.n).some((u) => !T[u.type].air)).map((t) => t.n);
  const readyCount = () => ready().reduce((a, n) => a + G.movable(S, D, n).filter((u) => !T[u.type].air).length, 0);
  function nextReady() { const r = ready(); if (!r.length) return; const n = r[(r.indexOf(sel) + 1) % r.length]; vb.x = by[n].xy[0] - vb.w / 2; vb.y = by[n].xy[1] - vb.h / 2; setVB(); select(n); }
  // what the logistics report used to say, as a standing summary: nothing here needs an answer
  function situation() {
    const info = G.supplyInfo(S, D), lines = G.linePlan(S, D, info), res = G.supplyStatus(S, D, S.alloc || G.defaultAlloc(S, lines), info, lines), fp = G.OIL ? G.fuelPlan(S, D) : null;
    let h = '<div class="item"><h3>Supply</h3>', any = false;
    for (const k in G.LINES) { const L = lines[k]; if (!L.demand && !(fp && fp[k].open)) continue; any = true; const sh = res.short[k];
      h += '<p><i class="sw" style="background:' + ZC[k] + '"></i><b>' + L.name + '</b> needs ' + L.demand + ', line carries ' + L.ceiling + (L.cutLoss ? ' <b class="k o">(' + L.cuts + ' partisan cut' + (L.cuts > 1 ? 's' : '') + ', −' + L.cutLoss + ')</b>' : '') + (sh > 0 ? ' · <b class="k o">short ' + sh + '</b>' : '') + (fp && fp[k].open ? ' · fuel depot <b class="' + (fp[k].have < 3 ? 'k o' : '') + '">' + fp[k].have + '</b>/' + G.DEPOT_CAP + ', +' + fp[k].lift + ' a turn' : '') + '</p>'; }
    if (!any) h += '<p>No troops beyond the border yet.</p>';
    h += '<p>Reich fuel ' + S.fuel + ' (+' + G.fuelIncome(S) + ' a turn).' + (G.FOG && S.fho ? ' Red Army estimated at ' + S.fho.est + ' pieces.' : '') + '</p></div>';
    return h;
  }
  const nextBtn = () => { const mv = S.phase === 'move1' || S.phase === 'move2', c = mv ? readyCount() : 0; return mv ? '<button type="button" class="next" id="next"' + (c ? '' : ' disabled') + '>' + (c ? 'Next units to move \u2192 <small>' + c + ' piece' + (c === 1 ? '' : 's') + ' left</small>' : 'All units have moved') + '</button>' : ''; };
  let more = false; // the sheet stays small so the map shows; More opens the detail
  function select(n) {
    if (n !== sel) railMode = false;
    sel = n; pick = {};
    if (n && (S.phase === 'move1' || S.phase === 'move2')) for (const [k, list] of groups(G.movable(S, D, n))) pick[k] = T[k].air || T[k].sec ? 0 : list.length;
    sheet(); draw();
  }
  function tap(n) {
    if (!by[n] || by[n].o === 'X') return;
    if (sel && n !== sel && (S.phase === 'move1' || S.phase === 'move2')) {
      const dest = destinations();
      if (dest[n] === 'rail') { const rid = railIds(), rd = G.railDests(S, D, sel, rid)[n]; undo.push({ txt: G.snapshot(S), sel }); G.railMove(S, D, sel, n, rid); railMode = false; toast('Moved by rail to ' + n + '. ' + (rd.ks.length ? rd.ks.map((k) => G.LINES[k].name).join(' and ') + ' carr' + (rd.ks.length > 1 ? 'y ' : 'ies ') + rd.cost + ' fewer trains next turn.' : 'No cost on home rails.')); save(); select(n); return; }
      if (dest[n]) { undo.push({ txt: G.snapshot(S), sel }); G.move(S, D, sel, n, pickedIds()); select(dest[n] === 'move' && S.ctrl[n] === 'A' && G.movable(S, D, n).length ? n : sel); return; }
    }
    select(n);
  }
  const unitLine = (s, us) => groups(us).map(([k, list]) => { const dmg = list.filter((u) => u.steps < T[k].steps).length; return '<span><b>' + list.length + '</b> ' + T[k].n.toLowerCase() + (dmg ? ' <i>(' + dmg + ' damaged)</i>' : '') + (T[k].armor && T[k].side === 'A' ? ' <small>wear ' + Math.max(...list.map((u) => u.wear || 0)) + '/' + G.WEAR_MAX + '</small>' : '') + '</span>'; }).join('');
  function sheet() {
    if (theatre === 'af') return sheetAf();
    const box = $('sheet');
    const sup = G.supplyInfo(S, D);
    box.className = more ? 'open' : '';
    const moreBtn = '<button type="button" id="more" aria-expanded="' + more + '">' + (more ? 'Less' : 'More') + '</button>';
    if (!sel) { box.innerHTML = '<div class="bar"><h2>Turn ' + S.turn + '</h2><span class="tip">Tap a territory</span>' + moreBtn + '</div><div class="x"><p>Tap one of your territories, choose units, then tap a highlighted neighbour. Yellow is a move, red is an attack. Bright counters can still move; faded ones are done.</p>' + situation() + '<p class="hint">A bar under a counter means supply trouble: <b class="k s">amber</b> strained (attack −1, no exploitation), <b class="k o">red</b> out of supply. Soviet pieces do not always stand when attacked: some fall back, and the more of a territory’s neighbours you hold, the more of them give up instead. Fortress cities always stand. From December 1941 the Red Army picks a few targets, masses its reserves opposite them for a turn or more, and garrisons its great cities first; the Soviet reply tells you where it is massing when your troops are in contact. From the first winter your German pieces defend at +1 unless cut off, and a Soviet mass can bring only so many pieces to bear on a small defence. Between late November and mid-January your pieces may fall back from an overwhelming attack instead of being destroyed. A rail line carries less the deeper it runs, but each stretch recovers the longer you hold it (worst in its first six weeks, better after four months), and every line carries less in deep winter. Supply follows your pieces as they move: a panzer that outruns it stops and fights weaker at once. When you pick units, a dot on each target shows the supply you would have there. A red ✕ is a rail line cut by partisans; a piece left in a captured territory prevents that. Signs over a name: ' + icHtml('food', FOODC.fresh) + ' food your infantry could live off, with the number of turns it lasts (' + icHtml('food', FOODC.active) + ' amber once they are eating it; no sign means nothing to take) · ' + icHtml('mtn') + ' mountains · ' + icHtml('snow') + ' passes snowed in · ' + icHtml('river') + ' river line · ' + icHtml('marsh') + ' marsh · ' + icHtml('fort') + ' fortress city · ' + icHtml('oil') + ' oilfield · ' + icHtml('part', '#c4281c') + ' track open to partisans because no ground piece stands there (red is a high risk, amber lower); a red ✕ is a cut made this turn. Tap any territory for what each does.</p></div>' + nextBtn() + (cloudOffer ? '<button type="button" class="next alt" id="restore">Restore the saved game of ' + G.dateOf(cloudOffer.turn) + '</button>' : '') + '<button type="button" class="link x" id="newgame">' + (wipe ? 'Tap again to erase this game and restart' : 'Start a new game') + '</button>'; return; }
    wipe = false;
    const fgS = fogged(sel);
    const t = by[sel], us = fgS ? [] : S.units[sel], mv = S.phase === 'move1' || S.phase === 'move2', own = S.ctrl[sel] === 'A', sup0 = G.supplyInfo(S, D);
    const tags = [own ? (t.o === 'S' ? 'Captured' : OWN[t.o]) : 'Soviet Union'];
    if (t.f.includes('obj')) tags.push('objective'); if (t.f.includes('fort') && S.ctrl[t.n] === 'S' && G.SEA_FORT.includes(t.n)) tags.push('supplied by water: it cannot be starved out, only stormed'); if (t.f.includes('fort') && S.ctrl[t.n] === 'S' && !G.SEA_FORT.includes(t.n)) { const open = G.nbrs(D, t.n).filter((x) => S.ctrl[x] !== 'A'), k = (S.siege || {})[t.n] || 0; tags.push(k ? '<b class="k o">encircled ' + k + ' fortnight' + (k > 1 ? 's' : '') + ': fortress bonus goes after 2, garrison cut off after 3</b>' : open.length ? 'to besiege it take every neighbour; still open: ' + open.join(', ') : '<b class="k f">ringed: you hold every neighbour, and the siege starts counting when you end the turn</b>'); } if (t.f.includes('src')) tags.push('supply source'); if (t.f.includes('marsh')) tags.push('marsh, no armor'); if (t.f.includes('mtn')) tags.push('mountains: no armor attacks, defenders +1 every round, supply reaches one less' + (G.nbrs(D, sel).some((x) => G.passShut(S, sel, x)) ? ', <b class="k o">passes snowed in</b>' : '')); if (t.f.includes('river')) tags.push('river line: defenders +1 in round 1'); if (t.f.includes('fort')) { const sg = (S.siege || {})[sel] || 0; tags.push('fortress city: Soviet defenders +1 every round, raises militia' + (sel === 'Leningrad' ? ', supplied across Lake Ladoga so it cannot be starved' : sg >= 3 ? '. <b class="k o">Encircled ' + sg + ' turns: bonus lost, garrison starving</b>' : sg === 2 ? '. <b class="k o">Encircled 2 turns: defence bonus lost</b>, starves next turn' : sg === 1 ? '. Encircled 1 turn: bonus is lost after 2, the garrison starves after 3' : '. Take every neighbouring territory and it loses the bonus after 2 turns and starves after 3')); }
    if (S.cutRail && S.cutRail[sel] && own) tags.push('<b class="k o">rail cut by partisans this turn: the ' + G.LINES[zoneOf(sel)].name + ' line carries ' + G.CUT_TRAINS + ' fewer trains</b>'); else if (own && G.partisanChance(S, D, sel) > 0) tags.push('no garrison here: ' + Math.round(G.partisanChance(S, D, sel) * 100) + '% partisan risk a turn');
    if (own) { const d = sup0.dist[sel]; tags.push(S.rail[sel] && sup0.net.has(sel) ? 'rail' : d === undefined ? 'no rail link' : d + ' from rail'); }
    if (zoneOf(sel) && t.o === 'S') tags.push('<b style="color:' + ZC[zoneOf(sel)] + '">' + G.LINES[zoneOf(sel)].name + ' line</b>' + (G.OIL && own ? ' · depot fuel ' + G.fuelAt(S, sel) : ''));
    if (t.f.includes('oil')) tags.push(t.o === 'S' ? 'oilfield' + (own && S.wells && S.wells[sel] ? (S.turn - S.wells[sel] >= G.WELLS[sel].after ? ': ' + G.WELLS[sel].n + ' fuel a turn to the Caucasus depot' + (S.turn - S.wells[sel] >= G.WELL_HOME ? (S.ctrl.Batumi === 'A' ? ' and to the Reich' : '; none reaches the Reich without Batumi') : '') : ': wrecked, ' + (G.WELLS[sel].after - (S.turn - S.wells[sel])) + ' turns to repair') : '') : 'oilfield: ' + G.fuelParts(S).ploesti + ' fuel a turn');
    { const ls = G.lootState(S, D, sel); if (ls) tags.push(ls === 'fresh' ? (G.forageTurns(D, sel, S.turn) === 3 ? 'rich farmland' : G.forageTurns(D, sel, S.turn) === 1 ? 'rich farmland, out of season' : 'plunder untouched') + ': feeds infantry ' + (G.forageTurns(D, sel, S.turn) + 1) + ' turns if taken now' : ls === 'active' ? 'infantry live off the land for ' + G.lootLeft(S, sel, D) + ' more turn' + (G.lootLeft(S, sel, D) > 1 ? 's' : '') : ls === 'barren' ? 'nothing to live off here' : 'picked clean'); }
    if (us.some((u) => u.strained)) tags.push('strained: attack −1, panzers move 1, no exploitation');
    if (us.some((u) => u.oos)) tags.push(own ? (us.some((x) => x.cut) ? 'cut off: cannot attack, defends at −1' : 'out of supply: cannot attack') : 'cut off: fights at −1');
    let h = '<div class="bar"><h2>' + sel + '</h2>' + moreBtn + '</div><p class="x">' + tags.join(' · ') + '</p>';
    const can = own && mv ? groups(G.movable(S, D, sel)) : [];
    if (can.length) {
      h += '<div class="rows">' + can.map(([k, list]) => '<div class="row"><span class="nm">' + T[k].n + ' <small>' + (T[k].air ? 'rebase · 1 fuel' : 'att ' + T[k].a + ' · def ' + T[k].d + (T[k].armor ? ' · ' + G.fuelCost(list[0]) + ' fuel/step · wear ' + Math.max(...list.map((u) => u.wear || 0)) + '/' + G.WEAR_MAX : '')) + '</small></span><button type="button" class="st" data-k="' + k + '" data-d="-1" aria-label="Fewer ' + T[k].n + '">−</button><b class="q">' + (pick[k] || 0) + '/' + list.length + '</b><button type="button" class="st" data-k="' + k + '" data-d="1" aria-label="More ' + T[k].n + '">+</button></div>').join('') + '</div>';
      const stuck = us.length - can.reduce((a, c) => a + c[1].length, 0);
      h += '<p class="hint x">Tap a highlighted territory to send them.' + (stuck ? ' ' + stuck + ' other piece' + (stuck > 1 ? 's' : '') + ' here cannot move now.' : '') + '</p>';
    } else {
      h += '<div class="units">' + (fgS === 'recon' ? '<span>Air reconnaissance reports ' + BAND[G.intel(S, D, sel)] + '.</span>' : fgS ? '<span>No reports. Nothing of yours can see this far.</span>' : us.length ? unitLine(S, us) : '<span>No units here</span>') + '</div>';
      if (own && mv && us.length) { const u = us[0], why = G.nbrs(D, sel).map((to) => G.blocked(S, D, u, sel, to)).find((x) => x && x !== 'Not adjacent'); if (why) h += '<p class="hint">' + why + '.</p>'; }
    }
    if (own && S.phase === 'move1' && can.length) { const ids = railIds(), n = ids.length ? Object.keys(G.railDests(S, D, sel, ids)).length : 0, ok = S.units[sel].some((x) => G.canRail(S, x)) && G.supplyInfo(S, D).net.has(sel);
      if (ok) h += '<button type="button" class="next alt" id="rail"' + (n || railMode ? '' : ' disabled') + '>' + (railMode ? 'Cancel rail move' : 'Move by rail\u2026') + '</button><p class="hint' + (railMode ? '' : ' x') + '">' + (railMode ? (n ? 'Tap any highlighted rail territory. ' : 'No rail territory can take them. ') : '') + 'Infantry costs ' + G.RAIL_COST + ' trains and panzers ' + G.RAIL_PZ + ', taken from the lines at both ends next turn. It uses the whole turn. Panzers cannot unload next to the enemy.</p>'; }
    if (G.FOG && G.SIMPLE && S.ctrl[sel] === 'A' && S.phase === 'move1') { const r = G.reconAt(S, sel); if (r.max) h += G.reconOK(S) ? '<button type="button" class="next alt" data-recon="' + sel + '" data-d="1"' + (r.n >= r.max ? ' disabled' : '') + '>Fly reconnaissance (' + r.n + ' of ' + r.max + ' out)</button><p class="hint x">Each aircraft sent sees ' + G.RECON_R + ' territories deep for this turn and supports no battle. It cannot be recalled.</p>' : '<p class="hint">No reconnaissance flights in this weather.</p>'; }
    h += nextBtn();
    if (S.battles[sel]) h += '<p class="hint x"><b>Attacking with:</b> ' + unitLine(S, S.battles[sel]).replace(/<\/?span>/g, ' ') + '</p>';
    box.innerHTML = h;
  }
  $('sheet').addEventListener('click', (e) => {
    if (theatre === 'af') return sheetAfClick(e);
    if (e.target.closest('#more')) { more = !more; return sheet(); }
    if (e.target.closest('#rail')) { railMode = !railMode; sheet(); return draw(); }
    if (e.target.closest('#restore')) { const o = cloudOffer; cloudOffer = null; return adopt(o); }
    if (e.target.closest('#next')) return nextReady();
    if (e.target.closest('#toreport')) return select(null);
    if (e.target.closest('#emerg')) return startMeeting(true);
    { const rc = e.target.closest('[data-recon]'); if (rc) { G.setRecon(S, rc.dataset.recon, +rc.dataset.d); sheet(); return draw(); } }
    { const a = e.target.closest('[data-line]'); if (a) { G.setAlloc(S, D, a.dataset.line, +a.dataset.d); sheet(); return draw(); } const pr = e.target.closest('[data-prio]'); if (pr) { G.setPriority(S, D, pr.dataset.prio); sheet(); return draw(); } if (e.target.closest('#signoff')) { G.signOff(S, D); undo = []; return select(null); } }
    if (e.target.id === 'newgame') { if (!wipe) { wipe = true; return sheet(); } wipe = false; S = G.newGame(D); undo = []; return select(null); }
    const b = e.target.closest('.st'); if (!b) return;
    const k = b.dataset.k, max = G.movable(S, D, sel).filter((u) => u.type === k).length;
    pick[k] = Math.min(max, Math.max(0, (pick[k] || 0) + +b.dataset.d)); sheet(); draw();
  });
  $('undo').addEventListener('click', () => { const u = undo.pop(); if (!u) return; S = G.restore(u.txt); if (theatre === 'af') { selAf = u.selAf || null; pickAf = {}; return refreshAf(); } select(u.sel); });
  $('go').addEventListener('click', () => {
    if (theatre === 'af') return afGo();
    if (S.phase === 'logistics') { G.signOff(S, D); undo = []; return select(null); }
    if (S.phase === 'move1' || S.phase === 'move2') { G.nextPhase(S); undo = []; }
    select(null); advance();
  });
  function advance() {
    if (S.phase === 'combat1' || S.phase === 'combat2') {
      const next = Object.keys(S.battles)[0];
      if (next) return openBattle(next);
      G.nextPhase(S);
      if (S.phase === 'move2') { undo = []; toast(S.turn === 1 && S.blitz2 ? 'First day’s surprise: panzers that won again may advance a third time.' : 'Panzers that won may now advance one more territory.'); select(null); return; }
    }
    if (S.phase === 'soviet') { // both theatres must be finished before the enemy replies
      if (G.afPending(S)) { toast('You still have battles to fight in North Africa.'); if (theatre !== 'af') setTheatre('af'); return afAdvance(); }
      if (theatre === 'af') setTheatre('ru');
      return sovietTurn();
    }
  }

  // ---- battle dialog ----
  const PIPS = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6.5], [17, 6.5], [7, 12], [17, 12], [7, 17.5], [17, 17.5]] };
  const dice = (rolls) => rolls.map((r) => '<svg class="die' + (r.hit ? ' hit' : '') + '" viewBox="0 0 24 24" role="img" aria-label="' + r.r + (r.hit ? ', hit' : '') + '"><rect x="1.5" y="1.5" width="21" height="21" rx="4"/>' + PIPS[r.r].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.1"/>').join('') + '</svg>').join('') || '<small>none</small>';
  const sideList = (us, mode) => groups(us.filter((u) => u.steps > 0)).map(([k, list]) => list.length + ' ' + T[k].n.toLowerCase() + ' <small>(' + (T[k].air ? 3 : Math.max(...list.map((u) => G.val(S, u, mode) - (u.hvy && !u.known && mode === 'd' ? 1 : 0))) ) + ')</small>').join(', ') || 'none left';
  let vbHome = null, flyT = null;
  function flyTo(target) { // glide the view to a new frame
    cancelAnimationFrame(flyT); const from = Object.assign({}, vb), t0 = performance.now(), still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = (now) => { const k = still ? 1 : Math.min(1, (now - t0) / 420), e = 1 - Math.pow(1 - k, 3); for (const a of ['x', 'y', 'w', 'h']) vb[a] = from[a] + (target[a] - from[a]) * e; setVB(); if (k < 1) flyT = requestAnimationFrame(step); };
    flyT = requestAnimationFrame(step);
  }
  function focusBattle(n) { // put the territory in the strip of map left visible above the battle card
    const r = svg.getBoundingClientRect(), w = 330, h = w * r.height / r.width, [x, y] = by[n].xy;
    flyTo({ x: x - w / 2, y: y - h * 0.2, w, h });
  }
  function openBattle(n) {
    battle = G.startBattle(S, n, D); battle.avail = G.airInRange(S, D, n); battle.html = '';
    const pcs = (k) => k + ' piece' + (k === 1 ? '' : 's');
    if (battle.shock) { const x = battle.shock; battle.html = '<div class="rd"><b>Before a shot is fired</b><div>' + (x.gaveUp ? pcs(x.gaveUp) + ' lay down their arms. ' : '') + (x.fled ? pcs(x.fled) + ' fall back rather than stand.' : '') + '</div></div>'; }
    if (!G.ground(battle.def).length) { battle.over = true; battle.result = 'won'; G.endBattle(S, battle); }
    if (!vbHome) vbHome = Object.assign({}, vb);
    $('card').className = ''; $('modal').className = 'peek'; $('modal').hidden = false; focusBattle(n); draw(); paintBattle();
  }
  function paintBattle() {
    const b = battle, done = b.over;
    let h = '<h2>Battle of ' + b.target + '</h2>';
    h += '<div class="vs"><div><b>You attack</b><br>' + sideList(b.att.concat(b.air.map((x) => x.u)), 'a') + '</div><div><b>Soviets defend</b><br>' + sideList(b.def, 'd') + '</div></div>';
    if (!b.round && b.avail.length) h += '<div class="row air"><span class="nm">Luftwaffe support <small>' + b.avail.length + ' in range</small></span><button type="button" class="st" data-a="-1" aria-label="Less air support">−</button><b class="q">' + b.air.length + '</b><button type="button" class="st" data-a="1" aria-label="More air support">+</button></div>';
    h += '<div class="rounds">' + (b.html || '<p class="hint">Numbers in brackets are what each piece needs to roll, or lower, to hit.' + (b.river ? ' The defenders hold a river line: +1 for them in round 1.' : '') + (b.mtn ? ' Mountain ground: +1 for the defenders every round.' : '') + (b.fort ? ' This is a fortress city: +1 for the defenders every round.' : '') + (G.weather(S.turn) === 'winter' ? ' Winter: your attack values are already reduced by 1.' : '') + '</p>') + '</div>';
    if (done) h += '<p class="res ' + b.result + '">' + (b.result === 'won' ? 'Victory. ' + b.target + ' is yours.' : b.result === 'retreat' ? 'You broke off the attack.' : 'The attack failed.') + '</p><div class="btns"><button type="button" id="bnext" class="pri">Continue</button></div>';
    else h += '<div class="btns"><button type="button" id="broll" class="pri">Roll round ' + (b.round + 1) + '</button><button type="button" id="ball">Finish battle</button><button type="button" id="bret">' + (b.round ? 'Retreat' : 'Call off') + '</button></div>';
    $('card').innerHTML = h; const r = $('card').querySelector('.rounds'); r.scrollTop = r.scrollHeight;
  }
  function round() {
    const r = G.rollRound(S, battle);
    battle.html = battle.html.replace(/class="rd new"/g, 'class="rd"') + '<div class="rd new"><b>Round ' + battle.round + '</b><div>You ' + dice(r.aR) + ' <span>' + r.aHits + ' hit' + (r.aHits === 1 ? '' : 's') + '</span></div><div>They ' + dice(r.dR) + ' <span>' + r.dHits + ' hit' + (r.dHits === 1 ? '' : 's') + '</span></div>' + (r.gaveUp || r.fled ? '<div><b>The defence gives way.</b> ' + (r.gaveUp ? r.gaveUp + ' give up. ' : '') + (r.fled ? r.fled + ' fall back.' : '') + '</div>' : '') + (battle.heavy ? '<div class="hv">' + (battle.heavyFirst ? 'Your anti-tank guns are bouncing off. These are tanks nobody briefed you on: T-34 and KV. ' : '') + battle.heavy + ' heavy tank piece' + (battle.heavy > 1 ? 's' : '') + ' identified (defence 3).</div>' : '') + '</div>'; battle.heavy = 0; battle.heavyFirst = false;
  }
  $('card').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rail) { const at = G.detrain(S, D, b.dataset.rail); if (at) toast('Infantry detrained at ' + at + '.'); save2(); return afterArrivals(); }
    if (b.id === 'railok') { for (const f of G.freshInf(S)) delete f.u.fresh; save2(); return afterArrivals(); }
    if (b.id === 'snext') { $('modal').hidden = true; const rpt = G.newTurn(S, D); ensureAf(); for (const x of G.afNewTurn(S, DA)) rpt.arrivals.push(x); selAf = null; pickAf = {}; undo = []; select(null); const msg = (rpt.changed ? WXNOTE[rpt.weather] + ' ' : '') + (rpt.arrivals.length ? 'Reinforcements: ' + rpt.arrivals.join(', ') + '. ' : '') + (rpt.converted ? 'Rail regauged in ' + rpt.converted + ' territor' + (rpt.converted > 1 ? 'ies' : 'y') + '. ' : '') + (rpt.worn ? rpt.worn + ' panzer piece' + (rpt.worn > 1 ? 's' : '') + ' worn down a step.' : ''); if (msg) toast(msg); return afterArrivals(); }
    if (b.dataset.m && S.todt && S.todt.open) return meetingClick(b);
    if (battleAf) return battleAfClick(b);
    if (!battle) return;
    if (b.dataset.a) { const d = +b.dataset.a; if (d > 0 && battle.air.length < battle.avail.length) { const nx = battle.avail[battle.air.length], same = battle.air.filter((a) => G.depotOf(a.base) === G.depotOf(nx.base)).length; if (same < G.fuelAt(S, nx.base)) battle.air.push(nx); } if (d < 0) battle.air.pop(); return paintBattle(); }
    if (b.id === 'broll') { round(); if (battle.over) G.endBattle(S, battle); draw(); return paintBattle(); }
    if (b.id === 'ball') { let n = 0; while (!battle.over && n++ < 40) round(); G.endBattle(S, battle); draw(); return paintBattle(); }
    if (b.id === 'bret') { G.endBattle(S, battle, true); draw(); return paintBattle(); }
    if (b.id === 'bnext') { battle = null; $('modal').hidden = true; $('modal').className = ''; if (!Object.keys(S.battles).length && vbHome) { flyTo(vbHome); vbHome = null; } draw(); return advance(); }
  });
  // ---- the monthly OKW situation report ----
  // the monthly OKW situation report: what has arrived, what is coming and when. Nothing is built or bought
  function paintMeeting() {
    const t = S.todt, d = (turn) => G.dateOf(turn).replace(/ \d{4}$/, '');
    let h = '<div class="lh"><b>Oberkommando der Wehrmacht</b><span>Wolfsschanze</span></div><div class="stamp">Secret</div>';
    h += '<h2>Situation report</h2><p class="hint">' + G.dateOf(S.turn) + '. You fight with what you are sent: nothing here is yours to order.</p>';
    h += '<h3>Since the last report</h3><ul class="plain">';
    h += '<li>' + (t.arrived.length ? 'Delivered: ' + t.arrived.join(', ') + '.' : 'No new units were delivered.') + (t.repaired ? ' ' + t.repaired + ' damaged piece' + (t.repaired > 1 ? 's' : '') + ' repaired.' : '') + '</li>';
    h += '<li>Losses so far: ' + S.lost.A + ' of your pieces destroyed. Soviet: ' + S.lost.S + ', of which ' + S.lost.surr + ' surrendered.</li>';
    if (G.FOG && S.fho) h += '<li>Foreign Armies East now puts the Red Army at about ' + S.fho.est + ' pieces' + (S.fho.prev !== null && S.fho.prev !== S.fho.est ? ', revised from ' + S.fho.prev : '') + '.</li>';
    if (G.OIL) { const f = G.fuelParts(S); h += '<li>Fuel: Reich stock ' + S.fuel + ', income ' + G.fuelIncome(S) + ' a turn' + (f.raid ? ' (Soviet bombers in Crimea are costing Ploesti ' + f.raid + ')' : '') + '.</li>'; }
    h += '</ul><h3>On the way</h3>';
    const KEY2 = { G_pz: ['Pz', '#3f4a52'], G_inf: ['Inf', '#6f7a52'], G_res: ['Res', '#77838a'], G_air: ['Air', '#3f5f86'], I_inf: ['It', '#6b5b8a'], H_inf: ['Hu', '#55702f'], R_inf: ['Ro', '#8a6d1f'] };
    const all = G.upcoming(S), soon = all.filter((o) => o.arrive - S.turn <= 8);
    if (soon.length) { const span = 8, W2 = 330, x = (turn) => W2 - 30 - (W2 - 46) * (turn - S.turn) / span, at = {};
      let g = '<svg class="tl" viewBox="0 0 ' + W2 + ' 74" role="img" aria-label="Weeks until each arrival reaches the front"><line class="ax" x1="12" x2="' + (W2 - 16) + '" y1="52" y2="52"/><path d="M' + (W2 - 16) + ' 47l9 5l-9 5z" fill="#20262b"/>';
      for (let k = 0; k <= span; k += 2) g += '<line class="tk" x1="' + x(S.turn + k) + '" x2="' + x(S.turn + k) + '" y1="8" y2="56"/><text x="' + x(S.turn + k) + '" y="68" text-anchor="middle">' + (k ? k * 2 + ' wk' : 'Front') + '</text>';
      for (const e of soon) for (let i = 0; i < e.n; i++) { const n = at[e.arrive] = (at[e.arrive] || 0) + 1, cx = x(e.arrive), cy = 52 - n * 13 + 3, K = KEY2[e.type] || [e.type, '#20262b']; g += '<rect x="' + (cx - 13) + '" y="' + (cy - 6) + '" width="26" height="11" fill="' + K[1] + '"/><text class="lbl" x="' + cx + '" y="' + (cy + 2.5) + '" text-anchor="middle" style="fill:#fff">' + K[0] + '</text>'; }
      h += g + '</svg>'; }
    h += '<ul class="plain pipe">';
    for (const o of soon) h += '<li><b>' + d(o.arrive) + '</b> ' + o.n + ' ' + T[o.type].n + ' piece' + (o.n > 1 ? 's' : '') + ' at ' + o.at + (T[o.type].air ? ' <small>(only to make good losses)</small>' : '') + '</li>';
    if (!soon.length) h += '<li>Nothing arrives in the next four months.</li>';
    if (all.length > soon.length) h += '<li><small>' + (all.length - soon.length) + ' more deliveries are scheduled after ' + d(S.turn + 8) + '.</small></li>';
    h += '</ul><p class="hint">Replacements in hand: ' + Math.floor(t.credit.inf || 0) + ' infantry step' + (Math.floor(t.credit.inf || 0) === 1 ? '' : 's') + ', ' + Math.floor(t.credit.tank || 0) + ' panzer. About two men in three lost are replaced, and one tank in ' + (S.turn < 21 ? 'four' : 'two') + '. They go to damaged pieces that are in supply.</p>';
    h += '<div class="sig"><i>Keitel</i>Chief of the High Command of the Armed Forces</div>';
    h += '<div class="btns"><button type="button" class="pri" data-m="close">Noted</button></div>';
    const sc = $('card').scrollTop; $('card').className = 'memo'; $('modal').className = ''; $('card').innerHTML = h; $('card').scrollTop = sc; $('modal').hidden = false;
  }
  function meetingClick(b) {
    if (b.dataset.m === 'close') { G.closeMeeting(S, D); $('modal').hidden = true; S.alloc = G.defaultAlloc(S, G.linePlan(S, D)); autoSign(); select(null); return; }
  }
  // new infantry: leave it at home, or rail it to the front at the cost of that line's supplies this turn
  function afterArrivals() {
    const fresh = G.freshInf(S), heads = G.railheads(S, D), ks = Object.keys(heads);
    if (S.phase !== 'logistics' || !fresh.length || !ks.length) { $('modal').hidden = true; if (G.meetingDue(S)) startMeeting(false); else autoSign(); return; }
    const lines = G.linePlan(S, D);
    let h = '<h2>' + fresh.length + ' new infantry piece' + (fresh.length > 1 ? 's' : '') + ' at ' + fresh[0].n + '</h2><p class="hint">They can march from here, or ride to a railhead now. One piece takes ' + G.RAIL_COST + ' trains, and the line carries that much less supply this turn. Panzers and aircraft always unload at home.</p>';
    for (const k of ks) { const L = lines[k], after = Math.max(0, L.ceiling - G.RAIL_COST); h += '<button type="button" class="opt" data-rail="' + k + '"><b><i class="sw" style="background:' + ZC[k] + '"></i>Send one to ' + heads[k] + ' (' + L.name + ')</b><span>Line needs ' + L.demand + ' and would carry ' + after + ', down from ' + L.ceiling + '.' + (after < L.demand ? ' <b class="k o">Troops there go short.</b>' : '') + '</span></button>'; }
    h += '<div class="btns"><button type="button" class="pri" id="railok">' + (fresh.length > 1 ? 'The rest march from ' : 'It marches from ') + fresh[0].n + '</button></div>';
    $('card').className = ''; $('modal').className = ''; $('card').innerHTML = h; $('modal').hidden = false; draw();
  }
  // the supply plan is the even default, signed without asking
  function autoSign() { if (G.SIMPLE && S.phase === 'logistics' && !(S.todt && S.todt.open)) { S.prio = null; G.setPriority(S, D, null); G.signOff(S, D); undo = []; save2(); select(null); } }
  function startMeeting(em) { if (em) S.todt.emTurn = S.turn; G.openMeeting(S, em); save2(); paintMeeting(); }
  function save2() { persist(); }
  function sovietTurn() {
    const log = G.sovietPhase(S, D).filter((l) => !(G.FOG && l.fog)); seen = { turn: 0, m: {} }; draw();
    ensureAf(); const logB = G.afReply(S, DA);
    $('card').className = ''; $('modal').className = '';
    $('card').innerHTML = '<h2>Soviet reply</h2><p class="hint">' + G.dateOf(S.turn) + '. ' + (S.turn < 9 ? 'The Red Army is under orders to stand fast.' : 'The Red Army may now give ground.') + '</p><ul class="log">' + log.map((l) => '<li class="' + l.k + '">' + l.text + '</li>').join('') + '</ul><h2 style="margin-top:14px">British reply</h2><ul class="log">' + logB.map((l) => '<li class="' + l.k + '">' + l.text + '</li>').join('') + '</ul><p class="hint">Losses so far: Soviet ' + S.lost.S + ' pieces (' + S.lost.surr + ' surrendered), Axis ' + S.lost.A + '.</p>' + (G.victory(S) && !S.vicShown ? '<div class="item"><h3>Victory</h3><p>You have held Moscow, Leningrad and Rostov together through two Soviet replies. The Soviet state can no longer sustain the war west of the Urals. You may play on.</p></div>' : '') + '<div class="btns"><button type="button" id="snext" class="pri">Start turn ' + (S.turn + 1) + '</button></div>'; if (G.victory(S)) S.vicShown = true;
    $('modal').hidden = false;
  }
  let toastT; function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 6000); }

  // ---- pan, pinch and tap ----
  let theatre = 'ru', selAf = null, pickAf = {}; const vbSaved = { af: null };
  let vb = { x: 60, y: 560, w: 520, h: 520 };
  const setVB = () => { // the view never leaves the drawn map
    const M = theatre === 'af' ? DA : D, r = svg.getBoundingClientRect(), ar = r.width ? r.height / r.width : vb.h / vb.w, maxW = Math.min(M.W, M.H / ar);
    if (vb.w > maxW) { const cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2; vb.w = maxW; vb.x = cx - vb.w / 2; vb.h = vb.w * ar; vb.y = cy - vb.h / 2; }
    if (vb.h > M.H) vb.h = M.H;
    vb.x = Math.min(Math.max(vb.x, 0), M.W - vb.w); vb.y = Math.min(Math.max(vb.y, 0), Math.max(0, M.H - vb.h));
    svg.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h); };
  function toMap(cx, cy) { const r = svg.getBoundingClientRect(), s = Math.max(vb.w / r.width, vb.h / r.height), ox = (r.width - vb.w / s) / 2, oy = (r.height - vb.h / s) / 2; return { x: vb.x + (cx - r.left - ox) * s, y: vb.y + (cy - r.top - oy) * s, s }; }
  function zoom(k, cx, cy) { const p = toMap(cx, cy), nw = Math.min(Math.max(vb.w * k, 160), (theatre === 'af' ? DA : D).W * 1.6), kk = nw / vb.w; vb.x = p.x - (p.x - vb.x) * kk; vb.y = p.y - (p.y - vb.y) * kk; vb.w = nw; vb.h *= kk; }
  const pts = new Map(); let moved = 0, last = null, downT = null;
  svg.addEventListener('pointerdown', (e) => { svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = 0; downT = e.target; } last = null; });
  svg.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; const prev = pts.get(e.pointerId), cur = { x: e.clientX, y: e.clientY };
    if (pts.size === 1) { const s = toMap(0, 0).s; vb.x -= (cur.x - prev.x) * s; vb.y -= (cur.y - prev.y) * s; moved += Math.abs(cur.x - prev.x) + Math.abs(cur.y - prev.y); }
    pts.set(e.pointerId, cur);
    if (pts.size === 2) { const [a, b] = [...pts.values()], dist = Math.hypot(a.x - b.x, a.y - b.y), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (last) { zoom(Math.min(Math.max(last.dist / dist, 0.5), 2), mid.x, mid.y); const s = toMap(0, 0).s; vb.x -= (mid.x - last.mid.x) * s; vb.y -= (mid.y - last.mid.y) * s; }
      last = { dist, mid }; moved += 10; }
    setVB();
  });
  svg.addEventListener('pointerup', (e) => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); last = null; if (pts.size === 0 && moved < 8 && downT && downT.dataset && downT.dataset.n) tap(downT.dataset.n); else if (pts.size === 0 && moved < 8 && downT && downT.dataset && downT.dataset.af) tapAf(downT.dataset.af); });
  svg.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); last = null; });
  svg.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 0.87, e.clientX, e.clientY); setVB(); }, { passive: false });
  $('fit').addEventListener('click', () => { const M = theatre === 'af' ? DA : D; vb = { x: 0, y: 0, w: M.W, h: M.H }; setVB(); });
  const r0 = svg.getBoundingClientRect(); if (r0.width) vb.h = vb.w * r0.height / r0.width;

  // ---- North Africa: the second theatre. So far the ground and the starting pieces only; orders come with the next build ----
  const DA = window.DA, byA = {}; DA.T.forEach((t) => (byA[t.n] = t));
  const gRU = el('g', {}); [...svg.children].forEach((c) => { if (c !== gRU && c.tagName !== 'defs') gRU.appendChild(c); });
  const gAF = el('g', { display: 'none' });
  { const dn = el('pattern', { id: 'dune', width: 16, height: 11, patternUnits: 'userSpaceOnUse' }, defs); el('path', { d: 'M1 8q3.5 -4.5 7 0M9 3.5q2.5 -3.5 6 0', fill: 'none', stroke: '#8c7748', 'stroke-width': 0.8, opacity: 0.5 }, dn);
    const sl = el('pattern', { id: 'salt', width: 9, height: 9, patternUnits: 'userSpaceOnUse' }, defs); el('path', { d: 'M0 9L9 0', stroke: '#77706a', 'stroke-width': 0.8, opacity: 0.45 }, sl); }
  el('rect', { x: -400, y: -400, width: DA.W + 800, height: DA.H + 800, fill: '#b9cdd4', 'pointer-events': 'none' }, gAF);
  el('rect', { x: -400, y: -400, width: DA.W + 800, height: DA.H + 800, fill: 'url(#sea)', 'pointer-events': 'none' }, gAF);
  { const landA = DA.T.map((t) => t.d).join(''); el('path', { d: landA, class: 'coast' }, gAF); el('path', { d: landA, class: 'coast2' }, gAF); }
  const gAT = el('g', {}, gAF), gAM = el('g', { 'pointer-events': 'none' }, gAF), gAN = el('g', { 'pointer-events': 'none' }, gAF), gAU = el('g', { 'pointer-events': 'none' }, gAF), pathsA = {};
  const AFILL = { A: '#c6b78c', Ad: '#d8cba4', B: '#dba58e', Bd: '#e6c0ad', X: '#e9e4d4' };
  DA.T.forEach((t) => { const p = el('path', { d: t.d, fill: AFILL.X, 'fill-rule': 'evenodd', class: 't' + (t.o === 'X' ? ' x' : '') }, gAT); pathsA[t.n] = p; if (t.o !== 'X') p.dataset.af = t.n;
    if (t.f.includes('desert')) el('path', { d: t.d, fill: 'url(#dune)' }, gAM); if (t.n === 'Qattara') el('path', { d: t.d, fill: 'url(#salt)' }, gAM); });
  { const seenE = {}; for (const a in DA.adj) for (const b of DA.adj[a]) { if (seenE[b + '|' + a] || byA[a].o === 'X' || byA[b].o === 'X') continue; seenE[a + '|' + b] = 1;
      if (byA[a].f.includes('desert') || byA[b].f.includes('desert')) el('path', { d: 'M' + byA[a].xy + 'L' + byA[b].xy, fill: 'none', stroke: '#7a5c2e', 'stroke-width': 1.5, 'stroke-dasharray': '2 4' }, gAM); }
    const rd = 'M' + DA.road.map((n) => byA[n].xy.join(',')).join('L'); el('path', { d: rd, class: 'rl1', stroke: '#1f2326' }, gAM); el('path', { d: rd, class: 'rl2' }, gAM);
    for (const p of ['Tripoli', 'Benghazi', 'Tobruk']) { const [x, y] = byA[p].xy, x0 = DA.malta[0] - 30; el('path', { d: 'M' + x0 + ',30Q' + (x0 + x) / 2 + ',' + (y / 2 - 20) + ' ' + x + ',' + (y - 12), fill: 'none', stroke: '#2f5f8a', 'stroke-width': 1.5, 'stroke-dasharray': '9 6', opacity: 0.8 }, gAM); }
    el('circle', { cx: DA.malta[0], cy: DA.malta[1], r: 8, fill: '#a35a1f', stroke: '#fff', 'stroke-width': 1.5 }, gAM); el('text', { x: DA.malta[0], y: DA.malta[1] - 13, 'text-anchor': 'middle', class: 'lab obj' }, gAN).textContent = 'Malta';
    el('text', { x: byA.Qattara.xy[0], y: byA.Qattara.xy[1] + 10, 'text-anchor': 'middle', class: 'zl', fill: '#6b655c' }, gAN).textContent = 'Qattara Depression';
    DA.T.forEach((t) => { if (t.o === 'X') return; const obj = t.f.includes('obj'), ds = t.f.includes('desert');
      el('text', { x: t.xy[0], y: t.xy[1] - 12, 'text-anchor': 'middle', class: 'lab' + (obj ? ' obj' : '') }, gAN).textContent = (obj ? '★ ' : '') + t.n + (t.f.includes('port') ? ' ⚓' : ''); }); }
  function ensureAf() { if (!S.af || !S.af.phase) G.afInit(S, DA); return G.afNorm(S); }
  const afMv = () => S.af.phase === 'move1' || S.af.phase === 'move2';
  const pickedAf = () => { const out = []; for (const [k, list] of groups(G.afMovable(S, DA, selAf))) list.slice(0, pickAf[k] || 0).forEach((x) => out.push(x.id)); return out; };
  function destAf() { const out = {}; if (!selAf || !afMv() || S.af.ctrl[selAf] !== 'A') return out; const ids = pickedAf(), us = S.af.units[selAf].filter((x) => ids.includes(x.id));
    for (const to of G.nbrs(DA, selAf)) if (us.some((x) => !G.afBlocked(S, DA, x, selAf, to))) out[to] = S.af.ctrl[to] !== 'A' && S.af.units[to].some((x) => T[x.type].side === 'B' && !T[x.type].air && x.steps > 0) ? 'attack' : 'move'; return out; }
  function drawAf() {
    const A = ensureAf(), dest = destAf(), supA = G.afSupplied(A, DA, 'A'); while (gAU.firstChild) gAU.removeChild(gAU.firstChild);
    DA.T.forEach((t) => { if (t.o === 'X') return; const c = A.ctrl[t.n], ds = t.f.includes('desert'), us = A.units[t.n];
      pathsA[t.n].setAttribute('fill', AFILL[c + (ds ? 'd' : '')]);
      pathsA[t.n].setAttribute('class', 't' + (t.n === selAf ? ' sel' : '') + (dest[t.n] ? (dest[t.n] === 'attack' ? ' atk' : ' nb') : '') + (us.some((x) => x.oos) ? ' oos' : ''));
      const rows = groups(us), can = afMv() && c === 'A' ? G.afMovable(S, DA, t.n).map((x) => x.id) : [];
      rows.forEach(([k, list], j) => counter(t.xy[0] + (j - (rows.length - 1) / 2) * 24, t.xy[1] + 4, k, list, T[k].side === 'A' && afMv() && !list.some((x) => can.includes(x.id)) ? 'spent' : '', list.some((x) => x.oos) ? 'out' : list.some((x) => x.far) ? 'strained' : null, gAU));
      const at = groups(A.battles[t.n] || []); at.forEach(([k, list], j) => counter(t.xy[0] + (j - (at.length - 1) / 2) * 24, t.xy[1] + 23, k, list, 'atkc', null, gAU)); });
  }
  const AFP = { move1: 'Move', combat1: 'Battles', move2: 'Exploit', combat2: 'Battles', done: 'Done for this fortnight' };
  function afChrome() { const A = ensureAf(), nb = Object.keys(A.battles).length;
    $('date').textContent = G.dateOf(S.turn); $('objs').textContent = '★ ' + G.afObjectives(S) + '/3'; $('phase').textContent = 'Africa · ' + AFP[A.phase] + ' · Sup ' + Math.floor(A.sup);
    $('go').textContent = A.phase === 'done' ? 'Done' : nb ? 'Fight ' + nb + (nb > 1 ? ' battles' : ' battle') : A.phase === 'move1' ? 'End moves' : 'End turn'; $('go').disabled = A.phase === 'done'; $('undo').disabled = !undo.length; }
  function refreshAf() { drawAf(); afChrome(); sheetAf(); save(); }
  function sheetAf() {
    const box = $('sheet'), A = ensureAf(); box.className = 'open';
    if (!selAf) { const c = G.afConvoy(S, DA), mv = A.phase === 'move1', pc = G.afHerkChance(S), pct = (x) => Math.round(x * 100) + '%';
      let h = '<h2>Mediterranean</h2><p class="hint"><b>Supply ' + Math.floor(A.sup) + '</b>: 1 per ground piece sent to attack. Reach is ' + G.RANGE + ' road steps from a port you hold (a desert track counts 3). ' + (A.malta < 0 ? '<b>Malta has fallen:</b> convoys sail unmolested.' : '<b>Malta is ' + G.MALTA_WORD[G.afMalta(S)] + '</b>, sinking about ' + pct(c.sink) + ' of each convoy.') + '</p>';
      h += '<div class="rows"><div class="row" style="grid-template-columns:1fr repeat(' + G.afPorts(S).length + ',auto)"><span class="nm">Next convoy to <small>' + (c.held ? c.sent + ' sent, about ' + c.front + ' reach the front' : 'port lost') + '</small></span>' + G.afPorts(S).map((p) => '<button type="button" class="st' + (p === A.port ? ' on' : '') + '" data-port="' + p + '" style="width:auto;min-width:0;flex:none;padding:0 9px;font-size:13px">' + p + '</button>').join('') + '</div>';
      if (A.malta >= 0) h += '<div class="row"><span class="nm">Aircraft in Sicily <small>each lowers Malta a level per turn; it recovers slowly</small></span><button type="button" class="st" data-sic="-1" aria-label="Back to Africa"' + (mv ? '' : ' disabled') + '>−</button><b class="q">' + A.sicily.length + '</b><button type="button" class="st" data-sic="1" aria-label="To Sicily"' + (mv ? '' : ' disabled') + '>+</button></div>';
      h += '</div>';
      if (A.malta >= 0 && !A.herk) h += '<div class="btns"><button type="button" id="herk"' + (pc && mv ? '' : ' disabled') + '>Invade Malta' + (pc ? ' · ' + pct(pc) + ' chance' : '') + '</button></div><p class="hint">One throw. Failure costs an air piece and the airborne division due in autumn 1942.' + (pc ? '' : ' Needs aircraft in Sicily.') + '</p>';
      else if (A.herk === 'lost') h += '<p class="hint">The landing on Malta failed. It will not be tried again.</p>';
      box.innerHTML = h; return; }
    const t = byA[selAf], own = A.ctrl[selAf] === 'A', tags = [own ? 'Axis-held' : 'British-held'];
    tags.push(t.f.includes('desert') ? 'open desert: armour +1, no marching infantry' : 'on the coast road');
    if (t.f.includes('port')) tags.push('port: a supply source for whoever holds it'); if (t.f.includes('fort')) tags.push('fortress: defenders +1, armour −2 attacking it, one assault round a fortnight' + (t.f.includes('port') && !own ? ', garrison fed by sea' : '')); if (t.f.includes('obj')) tags.push('objective'); if (selAf === 'El Alamein') tags.push('the Qattara Depression closes the desert to the south: no way round');
    if (own && !G.afSupplied(A, DA, 'A').has(selAf)) tags.push('<b class="k o">cut off</b>'); else if (own && !G.afReach(A, DA, 'A').has(selAf)) tags.push('<b>beyond supply reach: pieces here cannot attack and defend at −1</b>');
    const us = A.units[selAf], mine = us.filter((x) => T[x.type].side === 'A'), theirs = us.filter((x) => T[x.type].side !== 'A'), can = own && afMv() ? groups(G.afMovable(S, DA, selAf)) : [];
    const line = (list) => groups(list).map(([k, l]) => { const dmg = l.filter((x) => x.steps < T[k].steps).length; return '<span><b>' + l.length + '</b> ' + T[k].n.toLowerCase() + (dmg ? ' <i>(' + dmg + ' damaged)</i>' : '') + '</span>'; }).join('');
    let h = '<h2>' + selAf + '</h2><p class="hint">' + tags.join(' · ') + '</p>';
    if (can.length) { h += '<div class="rows">' + can.map(([k, list]) => '<div class="row"><span class="nm">' + T[k].n + ' <small>' + (T[k].air ? 'rebase or support a battle' : 'att ' + T[k].a + ' · def ' + T[k].d + (G.mobile(list[0]) ? ' · desert' : ' · road only')) + '</small></span><button type="button" class="st" data-k="' + k + '" data-d="-1" aria-label="Fewer">−</button><b class="q">' + (pickAf[k] || 0) + '/' + list.length + '</b><button type="button" class="st" data-k="' + k + '" data-d="1" aria-label="More">+</button></div>').join('') + '</div><p class="hint">Tap a highlighted territory to send them. Yellow is a move, red is an attack.</p>'; }
    else { h += (mine.length ? '<p class="units">' + line(mine) + '</p>' : '') + (theirs.length ? '<p class="units">' + line(theirs) + '</p>' : '') + (!us.length ? '<p class="hint">Nobody here.</p>' : ''); }
    if (A.battles[selAf]) h += '<p class="hint"><b>Attacking with:</b> ' + line(A.battles[selAf]).replace(/<\/?span>/g, ' ') + '</p>';
    box.innerHTML = h;
  }
  function sheetAfClick(e) { const hk = e.target.closest('#herk'), b = e.target.closest('.st');
    if (hk) { undo = []; const r = G.afHerkules(S); toast(r === 'won' ? 'Malta has fallen. The convoys sail unmolested.' : 'The landing is thrown back into the sea.'); return refreshAf(); }
    if (b && b.dataset.port) { G.afSetPort(S, b.dataset.port); return refreshAf(); }
    if (b && b.dataset.sic) { const snap = G.snapshot(S), err = G.afSicily(S, DA, +b.dataset.sic); if (err) toast(err); else undo.push({ txt: snap, selAf: null }); return refreshAf(); }
    if (!b || !selAf) return; const k = b.dataset.k, max = G.afMovable(S, DA, selAf).filter((x) => x.type === k).length; pickAf[k] = Math.min(max, Math.max(0, (pickAf[k] || 0) + +b.dataset.d)); drawAf(); sheetAf(); }
  function selectAf(n) { selAf = n; pickAf = {}; if (n && afMv() && S.af.ctrl[n] === 'A') for (const [k, list] of groups(G.afMovable(S, DA, n))) pickAf[k] = T[k].air ? 0 : list.length; refreshAf(); }
  function tapAf(n) { ensureAf();
    if (selAf && n !== selAf && afMv()) { const dest = destAf(); if (dest[n]) { undo.push({ txt: G.snapshot(S), selAf }); G.afMove(S, DA, selAf, n, pickedAf()); return selectAf(dest[n] === 'move' && G.afMovable(S, DA, n).length ? n : selAf); } }
    selectAf(selAf === n ? null : n); }
  function afGo() { const A = ensureAf(); if (A.phase === 'move1' || A.phase === 'move2') { G.afNextPhase(S); undo = []; } selAf = null; afAdvance(); }
  function afAdvance() { const A = S.af;
    if (A.phase === 'combat1' || A.phase === 'combat2') { const next = Object.keys(A.battles)[0]; if (next) return openBattleAf(next); G.afNextPhase(S); if (A.phase === 'move2') { undo = []; toast('Armour and motorised pieces that won may advance one more territory.'); return refreshAf(); } }
    refreshAf(); if (A.phase === 'done' && S.phase === 'soviet') return advance(); if (A.phase === 'done') toast('North Africa is done for this fortnight.'); }
  const sideAf = (us, mode, b) => groups(us.filter((x) => x.steps > 0)).map(([k, list]) => list.length + ' ' + T[k].n.toLowerCase() + ' <small>(' + Math.max(...list.map((x) => G.afVal(x, mode, b))) + ')</small>').join(', ') || 'none left';
  function openBattleAf(n) { battleAf = G.afStartBattle(S, DA, n); battleAf.avail = G.afAir(S, DA, n, 'A'); battleAf.html = ''; if (!vbHome) vbHome = Object.assign({}, vb);
    $('card').className = ''; $('modal').className = 'peek'; $('modal').hidden = false; const r = svg.getBoundingClientRect(), w = 330, hh = w * r.height / r.width, [x, y] = byA[n].xy; flyTo({ x: x - w / 2, y: y - hh * 0.2, w, h: hh }); drawAf(); paintBattleAf(); }
  function paintBattleAf() { const b = battleAf;
    let h = '<h2>Battle of ' + b.target + '</h2><div class="vs"><div><b>You attack</b><br>' + sideAf(b.att.concat(b.air), 'a', b) + '</div><div><b>British defend</b><br>' + sideAf(b.def, 'd', b) + '</div></div>';
    if (!b.round && b.avail.length) h += '<div class="row air"><span class="nm">Luftwaffe support <small>' + b.avail.length + ' in range</small></span><button type="button" class="st" data-a="-1" aria-label="Less air support">−</button><b class="q">' + b.air.length + '</b><button type="button" class="st" data-a="1" aria-label="More air support">+</button></div>';
    h += '<div class="rounds">' + (b.html || '<p class="hint">Numbers in brackets are what each piece needs to roll, or lower, to hit.' + (b.desert ? ' Open desert: armour on both sides is at +1.' : '') + (b.fort ? ' A fortress: defenders +1, your armour −2 among the mines and ditches, and one round is all you get this fortnight.' : ' British armour and lorried infantry may slip away if a round goes against them.') + '</p>') + '</div>';
    if (b.over) h += '<p class="res ' + b.result + '">' + (b.result === 'won' ? 'Victory. ' + b.target + ' is yours.' : b.spent ? 'The assault is spent. The fortress holds.' : b.result === 'retreat' ? 'You broke off the attack.' : 'The attack failed.') + '</p><div class="btns"><button type="button" id="bnext" class="pri">Continue</button></div>';
    else h += '<div class="btns"><button type="button" id="broll" class="pri">Roll round ' + (b.round + 1) + '</button><button type="button" id="ball">Finish battle</button><button type="button" id="bret">' + (b.round ? 'Retreat' : 'Call off') + '</button></div>';
    $('card').innerHTML = h; const rr = $('card').querySelector('.rounds'); rr.scrollTop = rr.scrollHeight; }
  function roundAf() { const b = battleAf, r = G.afRound(S, b);
    b.html = b.html.replace(/class="rd new"/g, 'class="rd"') + '<div class="rd new"><b>Round ' + b.round + '</b><div>You ' + dice(r.aR) + ' <span>' + r.aHits + ' hit' + (r.aHits === 1 ? '' : 's') + '</span></div><div>They ' + dice(r.dR) + ' <span>' + r.dHits + ' hit' + (r.dHits === 1 ? '' : 's') + '</span></div>' + (r.fled ? '<div><b>' + r.fled + ' British piece' + (r.fled > 1 ? 's slip' : ' slips') + ' away down the road.</b></div>' : '') + '</div>'; }
  function battleAfClick(b) { const B = battleAf;
    if (b.dataset.a) { const d = +b.dataset.a; if (d > 0 && B.air.length < B.avail.length) B.air.push(B.avail[B.air.length]); if (d < 0) B.air.pop(); return paintBattleAf(); }
    if (b.id === 'broll') { roundAf(); if (B.over) G.afEndBattle(S, B); drawAf(); return paintBattleAf(); }
    if (b.id === 'ball') { let n = 0; while (!B.over && n++ < 40) roundAf(); G.afEndBattle(S, B); drawAf(); return paintBattleAf(); }
    if (b.id === 'bret') { G.afEndBattle(S, B, true); drawAf(); return paintBattleAf(); }
    if (b.id === 'bnext') { battleAf = null; $('modal').hidden = true; $('modal').className = ''; if (!Object.keys(S.af.battles).length && vbHome) { flyTo(vbHome); vbHome = null; } return afAdvance(); } }
  function setTheatre(k) {
    if (k === theatre) return; const keep = { x: vb.x, y: vb.y, w: vb.w, h: vb.h }, ar = vb.h / vb.w; vbSaved[theatre] = keep; theatre = k; undo = [];
    gRU.setAttribute('display', k === 'ru' ? '' : 'none'); gAF.setAttribute('display', k === 'af' ? '' : 'none'); $('th').textContent = k === 'af' ? '‹ Russia' : 'Africa ›';
    vb = vbSaved[k] || { x: byA.Tobruk.xy[0] - 250, y: byA.Tobruk.xy[1] - 230 * ar, w: 520, h: 520 * ar }; setVB();
    if (k === 'af') { selAf = null; refreshAf(); } else { $('go').disabled = false; draw(); sheet(); }
  }
  $('th').addEventListener('click', () => { if (battle || !$('modal').hidden) return; setTheatre(theatre === 'af' ? 'ru' : 'af'); });
  setVB(); select(null);
  function boot() {
    if (S.phase === 'combat1' || S.phase === 'combat2' || S.phase === 'soviet') advance(); // resume a saved game mid-turn
    else if (S.todt && S.todt.open) paintMeeting(); else if (S.phase === 'logistics' && G.meetingDue(S)) startMeeting(false); else autoSign();
  }
  boot(); booting = false; // starting up is not the player doing anything, so it saves nothing
  (async () => { // look for a stored game once the page's store answers; never overwrite one the player has not seen
    try {
      if (!window.claude || !window.claude.use) return;
      const db = await window.claude.use('db'); if (!db) return;
      const ref = db.doc('saves/game4'); let rec = null;
      try { const snap = await ref.get(); if (snap && snap.exists) rec = snap.data(); } catch (e) {}
      if (rec && rec.json && (rec.at || 0) > (S.savedAt || 0)) { if (!touched) adopt(rec); else if (rec.turn > S.turn) { cloudOffer = { json: rec.json, at: rec.at, turn: rec.turn }; sheet(); toast('A saved game from ' + G.dateOf(rec.turn) + ' was found. Open More to restore it.'); } }
      cloud = ref; if (cloudNext) pushCloud(cloudNext);
    } catch (e) {}
  })();
  window.__dbg = { DA, G, setTheatre, tapAf, theatre: () => theatre, tap, state: () => S, pos: (n) => { const r = svg.getBoundingClientRect(), s = Math.max(vb.w / r.width, vb.h / r.height), ox = (r.width - vb.w / s) / 2, oy = (r.height - vb.h / s) / 2; return { x: r.left + ox + (by[n].xy[0] - vb.x) / s, y: r.top + oy + (by[n].xy[1] - 30 - vb.y) / s }; } };
})();
