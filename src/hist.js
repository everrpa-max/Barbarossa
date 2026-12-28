// Calibration test: both sides follow the historical plan by fortnight; only the dice vary.
// Axis: each territory has the turn it actually fell. The Axis attacks what history says it should hold by now, never more.
// Soviets: dated counteroffensives, the July 1942 retreat order, and arrivals sent where the real ones went.
// Output: game against history, by quarter. Run: node hist.js   (N=200 ODDS=1.2 BARB='{...}')
const G = require('./game.js'); const fs = require('fs'); const m = JSON.parse(fs.readFileSync(__dirname + '/map.json'));
const RIVER = ['Riga', 'Daugavpils', 'Polotsk', 'Vitebsk', 'Mogilev', 'Kiev', 'Cherkassy', 'Dnepropetrovsk', 'Zaporozhye'];
const FORT = ['Moscow', 'Leningrad', 'Stalingrad', 'Crimea'];

// turn n begins 22 Jun 1941 + 14(n-1) days. CAP: the fortnight a place fell. LOSS: the fortnight the Red Army took it back. RECAP: fell again.
const CAP = {
  Kaunas: 1, Riga: 1, Daugavpils: 1, Vilnius: 1, Grodno: 1, Bialystok: 1, Brest: 1, Baranovichi: 1, Minsk: 1, Bobruisk: 1, Lvov: 1, Lutsk: 1,
  Pskov: 2, 'Pinsk Marshes': 2, Polotsk: 2, Vitebsk: 2, Smolensk: 2, Zhitomir: 2, Kishinev: 2,
  Mogilev: 3, Roslavl: 3, Vinnitsa: 3,
  Novgorod: 4, Uman: 4,
  Tallinn: 5, Luga: 5, Vyborg: 5, Gomel: 5, 'Velikiye Luki': 5, Cherkassy: 5, Nikolaev: 5, Dnepropetrovsk: 5,
  Demyansk: 6, Chernigov: 6, Konotop: 6,
  Kiev: 7, Poltava: 7,
  Petrozavodsk: 8, Vyazma: 8, Bryansk: 8, Orel: 8, Zaporozhye: 8,
  Kaluga: 9, Kalinin: 9, Rzhev: 9, Mozhaisk: 9, Odessa: 9, Stalino: 9, Kharkov: 9,
  Tikhvin: 10, Kursk: 10, Crimea: 27, Rostov: 11, Medvezhyegorsk: 12,
  Voronezh: 28, Millerovo: 28, Morozovsk: 29, Salsk: 30, Krasnodar: 30, Maikop: 30, Stavropol: 30, Pyatigorsk: 30, Elista: 30,
};
const LOSS = { Rostov: 12, Tikhvin: 13, Kalinin: 13, Kaluga: 14, Mozhaisk: 16 }, RECAP = { Rostov: 29 };
const TRY = { Leningrad: [6, 7], Crimea: [10, 26], Tula: [10, 12], Stalingrad: [32, 37], Grozny: [33, 35] }; // attacked, never taken
// encirclements the map can show: these are left alone until the ring closes round them (or the date passes), and anything already cut off is left to surrender
const ENVELOP = process.env.FRONTAL ? 0 : 1;
const inH = (n, t) => CAP[n] !== undefined && CAP[n] <= t && !(LOSS[n] !== undefined && LOSS[n] <= t && !(RECAP[n] !== undefined && RECAP[n] <= t));
const trying = (n, t) => TRY[n] && t >= TRY[n][0] && t <= TRY[n][1];

// Soviet offensives by fortnight (only places the Axis holds at the time are attacked)
const SOV_ATT = [
  [1, 1, ['Lutsk', 'Lvov', 'Grodno', 'Kaunas']], [2, 2, ['Vitebsk', 'Zhitomir']], [3, 3, ['Bobruisk']],
  [3, 6, ['Smolensk', 'Roslavl']], [4, 4, ['Novgorod']],
  [12, 12, ['Rostov']], [13, 14, ['Tikhvin', 'Kalinin', 'Kaluga']],
  [14, 16, ['Crimea']], [15, 20, ['Kaluga', 'Mozhaisk', 'Vyazma', 'Rzhev', 'Bryansk', 'Demyansk', 'Novgorod']], [15, 17, ['Kursk', 'Kharkov', 'Stalino', 'Orel']],
  [19, 22, ['Crimea']], [24, 24, ['Kharkov']], [28, 29, ['Voronezh', 'Orel']], [30, 33, ['Rzhev']], [32, 32, ['Demyansk']],
  [32, 40, ['Stalingrad']], [38, 40, ['Rzhev', 'Morozovsk', 'Millerovo', 'Velikiye Luki']],
];
// where new Soviet armies were sent, by period
const SOV_PLACE = [
  [1, 3, { Smolensk: 2, Vyazma: 2, Rzhev: 1, Bryansk: 1, Gomel: 1, Kiev: 2, Luga: 1, Cherkassy: 1 }],
  [4, 7, { Vyazma: 3, Bryansk: 2, Rzhev: 1, Kiev: 2, Leningrad: 2, Kharkov: 1, Poltava: 1, Dnepropetrovsk: 1, Demyansk: 1 }],
  [8, 12, { Moscow: 3, Mozhaisk: 2, Tula: 2, Kalinin: 1, Ryazan: 1, Yaroslavl: 1, Tikhvin: 1, Rostov: 1, Voronezh: 1 }],
  [13, 20, { Moscow: 3, Tula: 1, Kaluga: 1, Kalinin: 2, Tikhvin: 2, Voronezh: 2, Millerovo: 1, Rostov: 1 }],
  [21, 27, { Moscow: 3, Tula: 2, Voronezh: 2, Millerovo: 2, Rostov: 1, Tikhvin: 1, Kalinin: 1 }],
  [28, 99, { Stalingrad: 2, Kamyshin: 2, Voronezh: 2, Borisoglebsk: 1, Grozny: 1, Sukhumi: 1, Astrakhan: 1, Moscow: 2, Kalinin: 1, Tula: 1 }], // the new armies went mostly to the fronts north of the city, not into it
];

// history, by quarter. Strength: quarterly average as a share of the 22 June 1941 figure (German 3.05m, Soviet fronts 2.68m).
// Losses: share of that same starting figure. German losses are all casualties; Soviet losses are irrecoverable (dead, missing, captured).
const Q = [['Q3 41', 1, 7], ['Q4 41', 8, 14], ['Q1 42', 15, 20], ['Q2 42', 21, 27], ['Q3 42', 28, 33], ['Q4 42', 34, 40]];
const HIST = {
  gStr: [2.8, 2.675, 2.525, 2.6, 2.825, 2.9].map((x) => x / 3.05),
  sStr: [3.3344, 2.8185, 4.186, 5.0603, 5.6646, 6.3436].map((x) => x / 2.68),
  gLoss: [551189, 279861, null, null, 383750, 177050].map((x) => (x === null ? null : x / 3.05e6)),
  sLoss: [2129677, 1007996, 675315, 842898, 1224495, 515508].map((x) => x / 2.68e6),
};

(async () => {
  const { SETUP } = await import('./setup.mjs');
  const D = { T: m.terr.map((t) => ({ n: t.name, o: t.owner, f: t.flags.concat(RIVER.includes(t.name) ? ['river'] : [], FORT.includes(t.name) ? ['fort'] : []), xy: t.xy, u: SETUP[t.name] || null })), adj: m.adj };
  const T = G.TYPES, by = {}; D.T.forEach((t) => (by[t.n] = t));
  const ODDS = +process.env.ODDS || 1.2, AI = process.env.AI === '1'; // AI=1: the ordinary Soviet AI, for comparison
  const zoneOf = (n) => G.ZONE[n] || G.HOME[n] || (by[n].o === 'F' ? 'N' : 'C');
  const bfsFrom = (starts, pass) => { const d = {}, q = []; for (const x of starts) { d[x] = 0; q.push(x); } while (q.length) { const t = q.shift(); for (const x of G.nbrs(D, t)) if (d[x] === undefined && pass(x)) { d[x] = d[t] + 1; q.push(x); } } return d; };
  const defP = (s, to) => G.enemyUnits(s, to, 'A').reduce((a, u) => a + G.val(s, u, 'd') + (by[to].f.includes('river') ? 0.4 : 0) + (by[to].f.includes('fort') ? 1 : 0), 0);
  const attP = (s, us) => us.reduce((a, u) => a + G.val(s, u, 'a'), 0);
  const hp = (us) => us.reduce((a, u) => a + u.steps, 0);
  const sovNbr = (s, n, except) => G.nbrs(D, n).some((x) => x !== except && s.ctrl[x] === 'S' && s.units[x].length);

  if (!AI) G.setScript({
    attacks: (s) => { const out = new Set(); for (const [a, b, list] of SOV_ATT) if (s.turn >= a && s.turn <= b) list.forEach((n) => out.add(n)); return out; },
    retreat: (s, n) => s.turn >= 28 && s.turn <= 31 && ['S', 'K'].includes(G.ZONE[n]), // Stavka's order of 6 July 1942
    place: (s, cand, type) => {
      const row = SOV_PLACE.find(([a, b]) => s.turn >= a && s.turn <= b)[2], names = Object.keys(row);
      let r = Math.random() * names.reduce((a, n) => a + row[n], 0), pick = names[0]; for (const n of names) { r -= row[n]; if (r <= 0) { pick = n; break; } }
      if (type === 'S_fe') pick = 'Moscow';
      if (cand.includes(pick)) return pick;
      const d = bfsFrom([pick], () => true); return cand.slice().sort((a, b) => (d[a] === undefined ? 99 : d[a]) - (d[b] === undefined ? 99 : d[b]))[0] || null;
    },
  });

  function plan(s, exploit) {
    const t = s.turn, sup = G.supplied(s, D, 'S'), skip = (n) => ENVELOP && s.units[n].length && (!sup.has(n) || (!exploit && s.units[n].length >= 3 && G.encircled(s, D, n) < 0.5 && t <= (CAP[n] || 0) && !trying(n, t)));
    const tgt = (n) => by[n].o === 'S' && s.ctrl[n] === 'S' && (inH(n, t) || trying(n, t)) && !skip(n);
    const stage = (n) => tgt(n) || (by[n].o === 'S' && s.ctrl[n] === 'S' && inH(n, t + 1) && !skip(n));
    const goals = D.T.map((x) => x.n).filter(stage);
    const pass = (x) => s.ctrl[x] === 'A' || stage(x);
    const dz = {}; for (const z of ['N', 'C', 'S', 'K']) { const g = goals.filter((n) => zoneOf(n) === z); dz[z] = g.length ? bfsFrom(g, pass) : null; }
    const dAll = goals.length ? bfsFrom(goals, pass) : null;
    const offers = {}, used = new Set(), sent = [];
    for (const from in s.units) {
      if (s.ctrl[from] !== 'A') continue;
      const mv = G.movable(s, D, from).filter((u) => !T[u.type].air && !T[u.type].sec); if (!mv.length) continue;
      const own = dz[zoneOf(from)];
      for (const u of mv) {
        const d = own && own[from] !== undefined ? own : dAll && (T[u.type].armor || (dAll[from] !== undefined && dAll[from] <= 5)) ? dAll : null; if (!d || d[from] === undefined || d[from] === 0) continue;
        for (const to of G.nbrs(D, from)) {
          if (d[to] === undefined || d[to] >= d[from]) continue;
          if (s.ctrl[to] !== 'A' && !tgt(to)) continue; // history did not go there yet
          if (G.blocked(s, D, u, from, to)) continue;
          (offers[to] = offers[to] || []).push({ from, u });
        }
      }
    }
    const garrison = (from, to, us) => { const foot = us.filter((u) => !T[u.type].armor); const stay = s.units[from].filter((u) => !us.includes(u) && !T[u.type].air).length; return !exploit && by[from].o === 'S' && sovNbr(s, from, to) && !stay && foot.length > 1 ? [foot[0].id] : []; };
    const go = (to, list) => { const byFrom = {}; list.forEach((x) => (byFrom[x.from] = byFrom[x.from] || []).push(x.u)); for (const from in byFrom) { const keep = garrison(from, to, byFrom[from]); const ids = byFrom[from].map((u) => u.id).filter((id) => !keep.includes(id)); byFrom[from].forEach((u) => used.add(u.id)); if (ids.length) sent.push([from, to, ids]); } };
    // battles: the target fewest pieces can reach is served first, and each gets enough for comfortable odds, not everything in reach
    const battles = Object.keys(offers).filter((to) => s.ctrl[to] === 'S' && G.enemyUnits(s, to, 'A').length).sort((x, y) => offers[x].length - offers[y].length);
    const WANT = +process.env.WANT || 2.2;
    for (const to of battles) {
      const pool = offers[to].filter((o) => !used.has(o.u.id)).sort((x, y) => G.val(s, y.u, 'a') - G.val(s, x.u, 'a')); if (!pool.length) continue;
      const d = defP(s, to), base = (s.battles[to] ? attP(s, s.battles[to]) : 0) + Math.min(G.airInRange(s, D, to).length, 2) * 2.5;
      const pick = []; let a = base; for (const o of pool) { if (a >= WANT * d && pick.length) break; pick.push(o); a += G.val(s, o.u, 'a'); }
      if (a < (exploit ? ODDS + 0.5 : ODDS) * d) continue;
      go(to, pick);
    }
    for (const pass2 of ['S', 'A']) for (const to in offers) {
      if (s.ctrl[to] !== pass2 || (pass2 === 'S' && G.enemyUnits(s, to, 'A').length)) continue;
      const us = offers[to].filter((o) => !used.has(o.u.id)); if (us.length) go(to, us);
    }
    for (const [from, to, ids] of sent) G.move(s, D, from, to, ids);
    if (!exploit && !process.env.NOHOLD) hold(s, used);
    return sent.length;
  }
  // hold the line: pieces with nothing to attack spread along the front the army should be holding, thinnest sector first
  function hold(s, used) {
    const t = s.turn, front = D.T.map((x) => x.n).filter((n) => by[n].o === 'S' && s.ctrl[n] === 'A' && G.nbrs(D, n).some((x) => s.ctrl[x] === 'S'));
    if (!front.length) return;
    const cnt = {}; for (const n of front) cnt[n] = s.units[n].filter((u) => G.sideOf(u) === 'A' && !T[u.type].air && !T[u.type].sec).length;
    const isFront = new Set(front);
    for (let pass = 0; pass < 2; pass++) for (const from in s.units) {
      if (s.ctrl[from] !== 'A') continue;
      const spare = G.movable(s, D, from).filter((u) => !T[u.type].air && !T[u.type].sec && !used.has(u.id) && T[u.type].nat !== 'F');
      for (const u of spare) {
        if (isFront.has(from) && cnt[from] <= 2) break; // keep at least two where we stand
        const need = front.filter((n) => n !== from && cnt[n] < (isFront.has(from) ? cnt[from] - 1 : 99)).sort((a, b) => cnt[a] - cnt[b]); if (!need.length) break;
        const d = bfsFrom(need.filter((n) => cnt[n] === cnt[need[0]]), (x) => s.ctrl[x] === 'A'); if (d[from] === undefined || d[from] > 4) continue;
        const to = G.nbrs(D, from).filter((x) => s.ctrl[x] === 'A' && d[x] !== undefined && d[x] < d[from] && !G.blocked(s, D, u, from, x))[0]; if (!to) continue;
        G.move(s, D, from, to, [u.id]); used.add(u.id); if (isFront.has(from)) cnt[from]--; if (isFront.has(to)) cnt[to]++;
      }
    }
  }
  function rebase(s) { // aircraft follow the front
    const t = s.turn, goals = D.T.map((x) => x.n).filter((n) => by[n].o === 'S' && s.ctrl[n] === 'S' && (inH(n, t) || trying(n, t) || inH(n, t + 1))); if (!goals.length) return;
    const d = bfsFrom(goals, () => true);
    for (const from in s.units) { if (s.ctrl[from] !== 'A' || d[from] === undefined || d[from] <= 2) continue;
      for (const u of s.units[from].filter((x) => T[x.type].air)) { const to = G.nbrs(D, from).filter((x) => s.ctrl[x] === 'A' && d[x] < d[from] && !G.blocked(s, D, u, from, x))[0]; if (to) G.move(s, D, from, to, [u.id]); } }
  }
  const KEY = ['Minsk', 'Smolensk', 'Kiev', 'Vyazma', 'Kharkov', 'Crimea', 'Rostov', 'Voronezh', 'Maikop', 'Stalingrad'];
  function fight(s) {
    for (const t of Object.keys(s.battles).sort((x, y) => G.enemyUnits(s, x, 'A').length - G.enemyUnits(s, y, 'A').length)) {
      const b = G.startBattle(s, t, D); for (const a of G.airInRange(s, D, t)) if (b.air.length < 2) b.air.push(a);
      let r = 0; while (!b.over && r++ < 10) { G.rollRound(s, b); if (!b.over && attP(s, b.att.filter((u) => u.steps > 0)) < 0.8 * b.def.filter((u) => u.steps > 0).reduce((a, u) => a + G.val(s, u, 'd'), 0)) break; }
      if (s.turn <= 7) { game.split.battles++; game.split._r += b.round; if (b.broke) game.split.broke++; game.split.fled += b.fled || 0; game.split.gave += b.gaveUp || 0; }
      G.endBattle(s, b, !b.over);
    }
  }
  const gSteps = (s) => { const c = G.census(s); return c.inf + c.pz; };
  // 'operating fronts': Soviet pieces on the line or one territory behind it. 45 pieces stood in the border districts on 22 June (171 divisions, 2.68m men)
  const S0 = 45;
  const sovN = (s) => { const fd = G.frontDist(s, D); let n = 0; for (const x in s.units) if (s.ctrl[x] === 'S' && fd[x] !== undefined && fd[x] <= 2) n += s.units[x].filter((u) => G.sideOf(u) === 'S').length; return n; };
  const sovAll = (s) => { let n = 0; for (const x in s.units) n += s.units[x].filter((u) => G.sideOf(u) === 'S').length; return n; };
  function game(turns) {
    game.split = game.split || { gOwn: 0, gSov: 0, sOwn: 0, sSov: 0, rounds: 0, _r: 0, battles: 0, broke: 0, fled: 0, gave: 0 }; game.cur = {}; game.all = game.all || []; game.all.push(game.cur);
    const s = G.newGame(D), rows = [], g0 = gSteps(s), s0 = S0, late = {}; let gLost = 0, prev = g0; const f0 = sovN(s); /* strength is counted the same way at the start and later */ if (!game.shown) { game.shown = 1; console.log('start: German steps ' + g0 + ', Soviet pieces near the front ' + sovN(s) + ' of ' + sovAll(s)); }
    for (let t = 1; t <= turns; t++) {
      if (G.meetingDue(s)) { G.openMeeting(s, false); G.closeMeeting(s, D); }
      if (s.phase === 'logistics') { const z = t < 21 ? 'C' : 'S'; let guard = 8; while (guard-- && G.freshInf(s).length && G.detrain(s, D, z)); G.signOff(s, D); }
      const sT = s.lost.S; rebase(s); plan(s, false); plan(s, false); G.nextPhase(s);
      if (s.phase === 'combat1') { fight(s); G.nextPhase(s); }
      let guard = 3; while (s.phase === 'move2' && guard--) { plan(s, true); G.nextPhase(s); if (s.phase === 'combat2') { fight(s); G.nextPhase(s); } }
      const gA = gSteps(s), sA = s.lost.S; G.sovietPhase(s, D);
      const now = gSteps(s); { const q = Q.findIndex(([nm, a, b]) => t >= a && t <= b), W = game.wq = game.wq || Q.map(() => ({ own: 0, sov: 0, sOwn: 0, sSov: 0 })); W[q].own += prev - gA; W[q].sov += gA - now; W[q].sOwn += sA - sT; W[q].sSov += s.lost.S - sA; } if (t <= 7) { game.split.gOwn += prev - gA; game.split.gSov += gA - now; game.split.sOwn += sA - sT; game.split.sSov += s.lost.S - sA; game.split.rounds += game.split._r; game.split._r = 0; } gLost += Math.max(0, prev - now);
      const due = Object.keys(CAP).filter((n) => inH(n, t)), held = due.filter((n) => s.ctrl[n] === 'A').length;
      const extra = D.T.filter((x) => x.o === 'S' && s.ctrl[x.n] === 'A' && !inH(x.n, t)).length;
      for (const n of due) if (s.ctrl[n] !== 'A') late[n] = (late[n] || 0) + 1;
      for (const n of KEY) if (s.ctrl[n] === 'A' && !game.cur[n]) game.cur[n] = t;
      if (t === 33) { game.sg = game.sg || { n: 0, def: 0, adj: 0, att: 0 }; game.sg.n++; game.sg.def += s.units.Stalingrad.filter((u) => G.sideOf(u) === 'S').length; const nb = G.nbrs(D, 'Stalingrad').filter((x) => s.ctrl[x] === 'A'); game.sg.adj += nb.length ? 1 : 0; game.sg.att += nb.reduce((a, x) => a + s.units[x].filter((u) => G.sideOf(u) === 'A' && !T[u.type].air).length, 0); }
      rows.push({ ctrlS: t === 20 ? Object.keys(CAP).filter((n) => s.ctrl[n] === 'S') : null, all: sovAll(s), late, g: now / g0, sv: sovN(s) / f0, gLost: gLost / g0, sLost: s.lost.S / s0, surr: s.lost.surr / s0, tempo: held / due.length, extra, mosc: s.ctrl.Moscow === 'A', len: s.ctrl.Leningrad === 'A' });
      G.newTurn(s, D); prev = gSteps(s);
    }
    return rows;
  }
  const N = +process.env.N || 100, TURNS = 40, res = [];
  for (let i = 0; i < N; i++) res.push(game(TURNS));
  const mean = (f) => res.reduce((a, r) => a + f(r), 0) / N;
  const pc = (x) => (x === null ? '   –' : String(Math.round(x * 100)).padStart(4));
  console.log((process.env.LABEL || 'scripted history') + '  (' + N + ' games, attack odds ' + ODDS + (AI ? ', ordinary Soviet AI' : '') + ')');
  console.log('          German strength   German losses   Soviet strength   Soviet losses   Plan on schedule');
  console.log('          game  history     game  history   game  history     game  history');
  Q.forEach(([name, a, b], i) => {
    const avgOver = (k) => mean((r) => r.slice(a - 1, b).reduce((x, row) => x + row[k], 0) / (b - a + 1));
    const delta = (k) => mean((r) => r[b - 1][k] - (a > 1 ? r[a - 2][k] : 0));
    console.log(name.padEnd(8) + pc(avgOver('g')) + '  ' + pc(HIST.gStr[i]) + '       ' + pc(delta('gLost')) + '  ' + pc(HIST.gLoss[i]) + '     ' + pc(avgOver('sv')) + '  ' + pc(HIST.sStr[i]) + '       ' + pc(delta('sLost')) + '  ' + pc(HIST.sLoss[i]) + '         ' + pc(avgOver('tempo')) + '%');
  });
  { const L = {}; for (const r of res) for (const n in r[TURNS - 1].late) L[n] = (L[n] || 0) + r[TURNS - 1].late[n] / N; console.log('most overdue (average fortnights not held when history held it): ' + Object.keys(L).sort((a, b) => L[b] - L[a]).slice(0, 12).map((n) => n + ' ' + L[n].toFixed(1)).join(', ')); }
  console.log('key cities, % of games taken and average fortnight (history): ' + KEY.map((n) => { const g = game.all.filter((c) => c[n]); return n + ' ' + Math.round(g.length / N * 100) + '% t' + (g.length ? (g.reduce((a, c) => a + c[n], 0) / g.length).toFixed(1) : '-') + ' (' + (CAP[n] || '-') + ')'; }).join(', '));
  console.log('Soviet pieces surrendered, % of 22 June strength, by quarter: ' + Q.map(([nm, a, b]) => Math.round(mean((r) => r[b - 1].surr - (a > 1 ? r[a - 2].surr : 0)) * 100)).join(', ') + '  | share of all Soviet losses: ' + Q.map(([nm, a, b]) => Math.round(mean((r) => r[b - 1].surr - (a > 1 ? r[a - 2].surr : 0)) / mean((r) => r[b - 1].sLost - (a > 1 ? r[a - 2].sLost : 0)) * 100)).join(', '));
  { const x = game.split, f = (v) => (v / N).toFixed(1); console.log('Q3 1941 per game: German steps lost in own attacks ' + f(x.gOwn) + ', in the Soviet phase ' + f(x.gSov) + ' | Soviet pieces lost to Axis attacks ' + f(x.sOwn) + ', in their own phase ' + f(x.sSov) + ' | Axis battles ' + f(x.battles) + ', rounds ' + f(x.rounds) + ', defences that gave way ' + f(x.broke) + ' (fell back ' + f(x.fled) + ', gave up ' + f(x.gave) + ')'); }
  console.log('by quarter, per game: German steps lost attacking / in the Soviet phase: ' + game.wq.map((w) => (w.own / N).toFixed(1) + '/' + (w.sov / N).toFixed(1)).join('  ') + ' | Soviet pieces lost to Axis attacks / in own phase: ' + game.wq.map((w) => (w.sOwn / N).toFixed(1) + '/' + (w.sSov / N).toFixed(1)).join('  '));
  { const lost = {}; for (const r of res) { const row = r[19]; for (const n in CAP) if (inH(n, 20) && row.ctrlS && row.ctrlS.includes(n)) lost[n] = (lost[n] || 0) + 1; } console.log('held by the Red Army on 15 Mar 1942 though history has it German, % of games: ' + Object.keys(lost).sort((a, b) => lost[b] - lost[a]).slice(0, 14).map((n) => n + ' ' + Math.round(lost[n] / N * 100)).join(', ')); }
  { const got = {}; for (const r of res) for (const n of ['Kalinin', 'Kaluga', 'Mozhaisk', 'Tikhvin', 'Rostov']) if (r[19].ctrlS && r[19].ctrlS.includes(n)) got[n] = (got[n] || 0) + 1; console.log('retaken as in history by 15 Mar 1942, % of games: ' + Object.keys(got).map((n) => n + ' ' + Math.round(got[n] / N * 100)).join(', ')); }
  if (game.sg) console.log('Stalingrad on 13 Sep 1942: Soviet pieces inside ' + (game.sg.def / game.sg.n).toFixed(1) + ', Axis next to it in ' + Math.round(game.sg.adj / game.sg.n * 100) + '% of games with ' + (game.sg.att / game.sg.n).toFixed(1) + ' ground pieces');
  console.log('Soviet pieces on the whole map at the end of each quarter: ' + Q.map(([nm, a, b]) => Math.round(mean((r) => r[b - 1].all))).join(', '));
  console.log('all figures are % of each side\'s strength on 22 June 1941');
  console.log('Moscow fell in ' + Math.round(mean((r) => (r.some((x) => x.mosc) ? 1 : 0)) * 100) + '% of games, Leningrad in ' + Math.round(mean((r) => (r.some((x) => x.len) ? 1 : 0)) * 100) + '%; territories held beyond history at the end: ' + mean((r) => r[TURNS - 1].extra).toFixed(1));
})();
