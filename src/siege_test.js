// Soviet strategy test: the Axis stands round Moscow in November 1941 and then does nothing. What does the Red Army do with the winter?
// Run: node siege_test.js   (N=200 RING=full|part BARB='{...}')
const G = require('./game.js'); const fs = require('fs'); const m = JSON.parse(fs.readFileSync(__dirname + '/map.json'));
const RIVER = ['Riga', 'Daugavpils', 'Polotsk', 'Vitebsk', 'Mogilev', 'Kiev', 'Cherkassy', 'Dnepropetrovsk', 'Zaporozhye'], FORT = ['Moscow', 'Leningrad', 'Stalingrad', 'Crimea'];
const CAP = { Kaunas: 1, Riga: 1, Daugavpils: 1, Vilnius: 1, Grodno: 1, Bialystok: 1, Brest: 1, Baranovichi: 1, Minsk: 1, Bobruisk: 1, Lvov: 1, Lutsk: 1, Pskov: 2, 'Pinsk Marshes': 2, Polotsk: 2, Vitebsk: 2, Smolensk: 2, Zhitomir: 2, Kishinev: 2,
  Mogilev: 3, Roslavl: 3, Vinnitsa: 3, Novgorod: 4, Uman: 4, Tallinn: 5, Luga: 5, Vyborg: 5, Gomel: 5, 'Velikiye Luki': 5, Cherkassy: 5, Nikolaev: 5, Dnepropetrovsk: 5, Demyansk: 6, Chernigov: 6, Konotop: 6, Kiev: 7, Poltava: 7,
  Petrozavodsk: 8, Vyazma: 8, Bryansk: 8, Orel: 8, Zaporozhye: 8, Kaluga: 9, Kalinin: 9, Rzhev: 9, Mozhaisk: 9, Odessa: 9, Stalino: 9, Kharkov: 9, Kursk: 10, Tula: 10, Rostov: 11 };
(async () => {
  const { SETUP } = await import('./setup.mjs');
  const D = { T: m.terr.map((t) => ({ n: t.name, o: t.owner, f: t.flags.concat(RIVER.includes(t.name) ? ['river'] : [], FORT.includes(t.name) ? ['fort'] : []), xy: t.xy, u: SETUP[t.name] || null })), adj: m.adj };
  const N = +process.env.N || 200, MODE = process.env.RING || 'full', ring = G.nbrs(D, 'Moscow');
  const extra = MODE === 'full' ? ['Ryazan', 'Vladimir', 'Yaroslavl'] : ['Ryazan'];
  const sov = (s, n) => s.units[n].filter((u) => G.sideOf(u) === 'S').length, ax = (s, n) => G.ground(s.units[n]).filter((u) => G.sideOf(u) === 'A').length;
  const out = { 15: [], 20: [] };
  for (let g = 0; g < N; g++) {
    const s = G.newGame(D); s.turn = 11;
    for (const n in s.units) if (D.T.find((t) => t.n === n).o === 'S') s.units[n] = [];
    for (const n of Object.keys(CAP).concat(extra)) { s.ctrl[n] = 'A'; s.rail[n] = G.ZONE[n] || 'C'; s.cap[n] = CAP[n] || 11; }
    const fd = G.frontDist(s, D);
    for (const t of D.T) { if (t.o !== 'S') continue;
      if (s.ctrl[t.n] === 'A' && G.nbrs(D, t.n).some((x) => s.ctrl[x] === 'S')) { for (let i = 0; i < 2; i++) s.units[t.n].push(G.mkUnit(s, 'G_inf')); if (['Mozhaisk', 'Tula', 'Kalinin'].includes(t.n)) s.units[t.n].push(G.mkUnit(s, 'G_pz')); }
      if (s.ctrl[t.n] === 'S' && fd[t.n] === 1 && t.n !== 'Moscow') for (let i = 0; i < 2; i++) s.units[t.n].push(G.mkUnit(s, 'S_rifle')); }
    for (let i = 0; i < 8; i++) s.units.Moscow.push(G.mkUnit(s, i < 6 ? 'S_rifle' : 'S_mech'));
    for (let t = 11; t <= 20; t++) {
      if (G.meetingDue(s)) { G.openMeeting(s, false); G.closeMeeting(s, D); } if (s.phase === 'logistics') G.signOff(s, D);
      G.sovietPhase(s, D);
      if (out[t]) { let big = null; for (const n in s.units) if (s.ctrl[n] === 'S' && n !== 'Moscow' && n !== 'Leningrad' && (!big || sov(s, n) > sov(s, big))) big = n;
        const near = ring.filter((n) => s.ctrl[n] === 'S').reduce((a, n) => a + sov(s, n), 0);
        out[t].push({ held: s.ctrl.Moscow === 'S' ? 1 : 0, gar: s.ctrl.Moscow === 'S' ? sov(s, 'Moscow') : 0, ringA: ring.filter((n) => s.ctrl[n] === 'A').length, ringAx: ring.reduce((a, n) => a + (s.ctrl[n] === 'A' ? ax(s, n) : 0), 0), big, bigN: sov(s, big), near, total: G.sovTotal(s), bigFd: G.frontDist(s, D)[big] }); }
      G.newTurn(s, D);
    }
  }
  console.log((process.env.LABEL || 'Soviet winter') + ': ' + (MODE === 'full' ? 'Moscow fully ringed' : 'Moscow ringed on 4 of 6 sides') + ' on 9 Nov 1941, Axis passive, ' + N + ' games');
  for (const t of [15, 20]) { const r = out[t], av = (k) => (r.reduce((a, x) => a + x[k], 0) / r.length).toFixed(1), where = {}; r.forEach((x) => (where[x.big] = (where[x.big] || 0) + 1));
    console.log(G.dateOf(t).padEnd(12) + ' Moscow Soviet ' + Math.round(av('held') * 100) + '%  garrison ' + av('gar') + '  ring territories still Axis ' + av('ringA') + ' (' + av('ringAx') + ' pieces)  Soviet pieces beside Moscow ' + av('near') + ' of ' + av('total') + '  | biggest stack elsewhere ' + av('bigN') + ' (' + av('bigFd') + ' from the front): ' + Object.keys(where).sort((a, b) => where[b] - where[a]).slice(0, 4).map((n) => n + ' ' + Math.round(where[n] / r.length * 100) + '%').join(', ')); }
})();
