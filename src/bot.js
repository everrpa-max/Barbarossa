// A competent automated Axis player, used to measure difficulty. Combined-arms attacks at good odds,
// garrisons the corridor, drives each army group at its objectives. Run: node bot.js  (BARB='{"LUNGE":1}' to override rules)
const G = require('./game.js'); const fs = require('fs'); const m = JSON.parse(fs.readFileSync(__dirname + '/map.json'));
const RIVER = ['Riga', 'Daugavpils', 'Polotsk', 'Vitebsk', 'Mogilev', 'Kiev', 'Cherkassy', 'Dnepropetrovsk', 'Zaporozhye'];
const FORT = ['Moscow', 'Leningrad', 'Stalingrad', 'Crimea'];
(async () => {
  const { SETUP } = await import('./setup.mjs');
  const D = { T: m.terr.map((t) => ({ n: t.name, o: t.owner, f: t.flags.concat(RIVER.includes(t.name) ? ['river'] : [], FORT.includes(t.name) ? ['fort'] : []), xy: t.xy, u: SETUP[t.name] || null })), adj: m.adj };
  const T = G.TYPES, by = {}; D.T.forEach((t) => (by[t.n] = t));
  const bfs = (start) => { const d = { [start]: 0 }, q = [start]; while (q.length) { const t = q.shift(); for (const x of G.nbrs(D, t)) if (d[x] === undefined) { d[x] = d[t] + 1; q.push(x); } } return d; };
  const DIST = {}; for (const o of ['Leningrad', 'Moscow', 'Kiev', 'Kharkov', 'Rostov', 'Odessa', 'Smolensk', 'Minsk']) DIST[o] = bfs(o);
  const PLAN = { N: ['Leningrad', 'Moscow'], C: ['Minsk', 'Smolensk', 'Moscow'], S: ['Kiev', 'Kharkov', 'Rostov', 'Moscow'], K: ['Rostov', 'Stalingrad', 'Moscow'] };
  const goalOf = (s, n) => { const z = G.ZONE[n] || G.HOME[n] || 'C'; return PLAN[z].find((o) => s.ctrl[o] !== 'A') || 'Moscow'; };
  const defP = (s, to) => G.enemyUnits(s, to, 'A').reduce((a, u) => a + G.val(s, u, 'd') + (by[to].f.includes('river') ? 0.4 : 0) + (by[to].f.includes('fort') ? 1 : 0), 0);
  const attP = (s, us) => us.reduce((a, u) => a + G.val(s, u, 'a'), 0);
  const hp = (us) => us.reduce((a, u) => a + u.steps, 0);
  const sovNbr = (s, n, except) => G.nbrs(D, n).some((x) => x !== except && s.ctrl[x] === 'S' && s.units[x].length);

  function plan(s, exploit) {
    // 1. what each stack could send toward its goal
    const offers = {}; // target -> [{from, units}]
    for (const from in s.units) {
      if (s.ctrl[from] !== 'A') continue;
      const mv = G.movable(s, D, from).filter((u) => !T[u.type].air); if (!mv.length) continue;
      const dg = DIST[goalOf(s, from)] || DIST.Moscow; // every goal on this line already taken
      for (const to of G.nbrs(D, from)) {
        if (dg[to] > dg[from]) continue; if (dg[to] === dg[from] && s.ctrl[to] === 'A') continue; // sideways only to attack
        const us = mv.filter((u) => !G.blocked(s, D, u, from, to)); if (us.length) (offers[to] = offers[to] || []).push({ from, us, closer: dg[to] < dg[from] });
      }
    }
    const used = new Set(), sent = [];
    const garrison = (from, to, us) => { // leave one infantry on any territory still facing the enemy
      const foot = us.filter((u) => !T[u.type].armor); const stay = s.units[from].filter((u) => !us.includes(u) && !T[u.type].air).length;
      return !exploit && by[from].o === 'S' && sovNbr(s, from, to) && !stay && foot.length > 1 ? [foot[0].id] : [];
    };
    // 2. battles, best odds first
    const battles = Object.keys(offers).filter((to) => s.ctrl[to] === 'S' && G.enemyUnits(s, to, 'A').length).map((to) => {
      const us = [].concat(...offers[to].map((o) => o.us)), air = G.airInRange(s, D, to).length;
      const d = defP(s, to) + (s.battles[to] ? 0 : 0), a = attP(s, us) + (s.battles[to] ? attP(s, s.battles[to]) : 0) + Math.min(air, 2) * 2.5;
      return { to, ratio: a / Math.max(0.5, d), n: us.length, def: G.enemyUnits(s, to, 'A').length };
    }).sort((x, y) => y.ratio - x.ratio);
    for (const b of battles) {
      const need = exploit ? 2.0 : 1.5;
      let us = [].concat(...offers[b.to].map((o) => o.us.filter((u) => !used.has(u.id)).map((u) => ({ u, from: o.from }))));
      const a = attP(s, us.map((x) => x.u)) + (s.battles[b.to] ? attP(s, s.battles[b.to]) : 0) + Math.min(G.airInRange(s, D, b.to).length, 2) * 2.5, d = defP(s, b.to);
      if (a < need * d || hp(us.map((x) => x.u)) + (s.battles[b.to] ? hp(s.battles[b.to]) : 0) < b.def) continue;
      const byFrom = {}; us.forEach((x) => (byFrom[x.from] = byFrom[x.from] || []).push(x.u));
      for (const from in byFrom) { const keep = garrison(from, b.to, byFrom[from]); const ids = byFrom[from].map((u) => u.id).filter((id) => !keep.includes(id)); ids.forEach((id) => used.add(id)); keep.forEach((id) => used.add(id)); sent.push([from, b.to, ids]); }
    }
    // 3. everything else walks toward its goal: empty enemy ground first, then friendly ground
    for (const pass of ['S', 'A']) for (const to in offers) {
      if (s.ctrl[to] !== pass || (pass === 'S' && G.enemyUnits(s, to, 'A').length)) continue;
      for (const o of offers[to]) { if (!o.closer) continue; const us = o.us.filter((u) => !used.has(u.id)); if (!us.length) continue;
        const keep = garrison(o.from, to, us); const ids = us.map((u) => u.id).filter((id) => !keep.includes(id)); us.forEach((u) => used.add(u.id)); if (ids.length) sent.push([o.from, to, ids]); }
    }
    for (const [from, to, ids] of sent) G.move(s, D, from, to, ids);
    return sent.length;
  }
  function fight(s) {
    for (const t of Object.keys(s.battles)) {
      const b = G.startBattle(s, t, D); for (const a of G.airInRange(s, D, t)) if (b.air.length < Math.min(2, s.fuel)) b.air.push(a);
      if (t === 'Moscow' && process.env.TRACE) console.log('   T' + s.turn, G.dateOf(s.turn), 'assault on Moscow: attackers', b.att.map((u) => u.type.slice(2) + (u.strained ? '~' : u.oos ? '!' : '') + u.steps).join(' '), '| air', b.air.length, '| defenders', b.def.map((u) => u.type.slice(2) + (u.oos ? '!' : '')).join(' '), '| neighbours held by Axis', G.nbrs(D, 'Moscow').filter((x) => s.ctrl[x] === 'A').length + '/' + G.nbrs(D, 'Moscow').length);
      let r = 0; while (!b.over && r++ < 10) { G.rollRound(s, b); if (!b.over && attP(s, b.att.filter((u) => u.steps > 0)) < 0.8 * b.def.filter((u) => u.steps > 0).reduce((a, u) => a + G.val(s, u, 'd'), 0)) break; }
      G.endBattle(s, b, !b.over);
    }
  }
  function game(turns) {
    const s = G.newGame(D); const rows = []; let moscow = 99, won = 99;
    for (let t = 1; t <= turns; t++) {
      if (G.meetingDue(s)) { G.openMeeting(s, false);
        const want = process.env.STRAT; // put the whole budget on one production line, to see whether the meetings can change anything
        if (want) { for (const k of ['rep', 'inf', 'pz', 'air', 'fuel', 'rail']) while (k !== want && s.todt.alloc[k] > 0) G.todtAlloc(s, k, -1); while (G.todtAlloc(s, want, 1)); }
        G.closeMeeting(s, D); }
      if (s.phase === 'logistics') { const pr = process.env.PRIO === undefined ? 'C' : process.env.PRIO; s.prio = pr || null; G.setPriority(s, D, pr || null); G.signOff(s, D); }
      plan(s, false); plan(s, false); G.nextPhase(s);
      if (s.phase === 'combat1') { fight(s); G.nextPhase(s); }
      if (s.phase === 'move2') { plan(s, true); G.nextPhase(s); if (s.phase === 'combat2') { fight(s); G.nextPhase(s); } }
      G.sovietPhase(s, D);
      let A = 0, S = 0, pz = 0, short = 0; for (const n in s.units) for (const u of s.units[n]) { if (G.sideOf(u) === 'A') { A++; if (T[u.type].armor) pz += u.steps; if (u.strained || u.oos) short++; } else S++; }
      if (s.ctrl.Moscow === 'A' && moscow === 99) moscow = t;
      if (G.victory && G.victory(s, D) === 'axis' && won === 99) won = t;
      rows.push({ t, A, S, pz, short, obj: G.objectives(s, D).held, fuel: s.fuel, dep: s.depot ? ['N', 'C', 'S'].map((k) => s.depot[k]).join('/') : '', dN: s.depot ? s.depot.N : 0, dC: s.depot ? s.depot.C : 0, dS: s.depot ? s.depot.S : 0, moscow: s.ctrl.Moscow === 'A' });
      G.newTurn(s, D);
    }
    return { rows, moscow, won };
  }
  const N = +process.env.N || 120, TURNS = +process.env.TURNS || 20, res = [];
  for (let i = 0; i < N; i++) res.push(game(TURNS));
  const pct = (f) => Math.round(res.filter(f).length / N * 100);
  const avg = (t, k) => (res.reduce((a, r) => a + r.rows[t - 1][k], 0) / N).toFixed(1);
  console.log((process.env.LABEL || process.env.BARB || 'default rules'));
  console.log('  Moscow taken by: 31 Aug ' + pct((r) => r.moscow <= 6) + '%  |  28 Sep ' + pct((r) => r.moscow <= 8) + '%  |  23 Nov ' + pct((r) => r.moscow <= 12) + '%  |  ' + G.dateOf(TURNS) + ' ' + pct((r) => r.moscow <= TURNS) + '%' + (G.victory ? '  |  victory ' + pct((r) => r.won <= TURNS) + '%' : ''));
  for (const t of [2, 4, 6, 8, 10, 12, 16, TURNS]) console.log('  ' + G.dateOf(t).padEnd(12) + 'objectives ' + avg(t, 'obj') + '  Axis pieces ' + avg(t, 'A') + '  Soviet ' + avg(t, 'S') + '  panzer strength ' + avg(t, 'pz') + '  short of supply ' + avg(t, 'short') + '  fuel ' + avg(t, 'fuel') + '  depots N/C/S ' + avg(t, 'dN') + '/' + avg(t, 'dC') + '/' + avg(t, 'dS') + '  Moscow held now ' + Math.round(res.filter((r) => r.rows[t - 1].moscow).length / N * 100) + '%');
})();
