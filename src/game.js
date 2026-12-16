// Barbarossa game rules. Pure logic, no DOM. Works in the page and in node tests.
(function (root) {
  const TYPES = {
    G_inf: { n: 'Infantry', a: 2, d: 3, m: 1, steps: 2, side: 'A', nat: 'G', k: 'i' },
    G_pz: { n: 'Panzer', a: 4, d: 3, m: 2, steps: 2, side: 'A', nat: 'G', k: 'a', armor: 1 },
    G_air: { n: 'Luftwaffe', a: 3, d: 0, m: 2, steps: 1, side: 'A', nat: 'G', k: 'air', air: 1 },
    R_inf: { n: 'Romanian infantry', a: 1, d: 2, m: 1, steps: 1, side: 'A', nat: 'R', k: 'i' },
    F_inf: { n: 'Finnish infantry', a: 2, d: 3, m: 1, steps: 2, side: 'A', nat: 'F', k: 'i' },
    H_mob: { n: 'Hungarian mobile', a: 2, d: 2, m: 2, steps: 1, side: 'A', nat: 'H', k: 'a', armor: 1 },
    S_rifle: { n: 'Rifle', a: 1, d: 2, m: 1, steps: 1, side: 'S', nat: 'S', k: 'i' },
    S_mech: { n: 'Mechanized', a: 2, d: 2, m: 2, steps: 1, side: 'S', nat: 'S', k: 'a', armor: 1 },
  };
  const ORDER = ['G_pz', 'G_inf', 'G_air', 'F_inf', 'R_inf', 'H_mob', 'S_mech', 'S_rifle'];
  const SETUP_MAP = { i: 'G_inf', a: 'G_pz', r: 'R_inf', f: 'F_inf', h: 'H_mob', air: 'G_air' };
  const LATE = ['Iasi', 'Galati', 'Hungary', 'Helsinki', 'Finnish Karelia', 'Kajaani']; // fronts that open on turn 2
  const FIN_OK = ['Helsinki', 'Finnish Karelia', 'Kajaani', 'Vyborg', 'Petrozavodsk', 'Medvezhyegorsk'];
  const SURRENDER = 0.67;
  let rng = Math.random;
  const d6 = () => 1 + Math.floor(rng() * 6);

  function newGame(D) {
    const s = { turn: 1, phase: 'move1', ctrl: {}, units: {}, battles: {}, uid: 1, lost: { A: 0, S: 0, surr: 0 } };
    for (const t of D.T) {
      if (t.o === 'X') continue;
      s.ctrl[t.n] = t.o === 'S' ? 'S' : 'A';
      s.units[t.n] = [];
      for (const k in t.u || {}) {
        const type = t.o === 'S' ? (k === 'a' ? 'S_mech' : 'S_rifle') : SETUP_MAP[k];
        for (let i = 0; i < t.u[k]; i++) s.units[t.n].push(mkUnit(s, type, LATE.includes(t.n)));
      }
    }
    return s;
  }
  function mkUnit(s, type, frozen) {
    const T = TYPES[type];
    return { id: s.uid++, type, steps: T.steps, mp: T.m, frozen: !!frozen };
  }
  const info = (D) => { if (!D._by) { D._by = {}; D.T.forEach((t) => (D._by[t.n] = t)); } return D._by; };
  const nbrs = (D, n) => D.adj[n].filter((x) => info(D)[x].o !== 'X');
  const sideOf = (u) => TYPES[u.type].side;
  const ground = (us) => us.filter((u) => u.steps > 0 && !TYPES[u.type].air);
  const enemyUnits = (s, n, side) => s.units[n].filter((u) => sideOf(u) !== side && u.steps > 0);

  function val(s, u, mode) {
    const T = TYPES[u.type];
    let v = T[mode];
    if (!T.air && u.steps < T.steps) v -= 1;
    if (u.oos) v -= 1;
    if (T.side === 'S' && s.turn === 1) v -= 1; // surprise
    return Math.max(0, v);
  }

  // why a unit cannot make this move, or null if it can
  function blocked(s, D, u, from, to) {
    const T = TYPES[u.type];
    if (!nbrs(D, from).includes(to)) return 'Not adjacent';
    if (u.frozen) return 'This front opens on turn 2';
    if (s.phase === 'move2' && !u.exploit) return 'Only panzers that won a battle can exploit';
    if (u.mp <= 0) return 'No movement left';
    if (T.nat === 'F' && !FIN_OK.includes(to)) return 'Finnish units stop at their old border';
    if (T.armor && info(D)[to].f.includes('marsh')) return 'Armor cannot enter the marshes';
    if (T.air && s.ctrl[to] !== 'A') return 'Air units only rebase to friendly territory';
    return null;
  }
  function movable(s, D, from) {
    return s.units[from].filter((u) => sideOf(u) === 'A' && u.steps > 0 && nbrs(D, from).some((to) => !blocked(s, D, u, from, to)));
  }
  function move(s, D, from, to, ids) {
    const moved = [];
    for (const u of s.units[from].slice()) {
      if (!ids.includes(u.id) || blocked(s, D, u, from, to)) continue;
      s.units[from].splice(s.units[from].indexOf(u), 1);
      if (s.ctrl[to] === 'A') { u.mp -= 1; if (TYPES[u.type].air) u.rebased = true; s.units[to].push(u); }
      else if (enemyUnits(s, to, 'A').length) { u.mp = 0; u.from = from; (s.battles[to] = s.battles[to] || []).push(u); }
      else { u.mp -= 1; s.ctrl[to] = 'A'; s.units[to].push(u); }
      moved.push(u.id);
    }
    return moved;
  }
  const snapshot = (s) => JSON.stringify(s);
  const restore = (txt) => JSON.parse(txt);

  // ---- combat ----
  function dist(D, a, b, max) {
    let frontier = [a], seen = new Set([a]);
    for (let d = 0; d <= max; d++) {
      if (frontier.includes(b)) return d;
      const next = [];
      for (const t of frontier) for (const n of nbrs(D, t)) if (!seen.has(n)) { seen.add(n); next.push(n); }
      frontier = next;
    }
    return Infinity;
  }
  function airInRange(s, D, target) {
    const out = [];
    for (const n in s.units) {
      if (s.ctrl[n] !== 'A' || dist(D, n, target, 2) > 2) continue;
      for (const u of s.units[n]) if (TYPES[u.type].air && !u.used && !u.rebased && !u.frozen) out.push({ u, base: n });
    }
    return out;
  }
  function startBattle(s, target) {
    return { target, att: s.battles[target], def: enemyUnits(s, target, 'A'), air: [], round: 0, over: false, result: null, attSide: 'A' };
  }
  function applyHits(units, hits) {
    let taken = 0;
    while (hits > 0) {
      const g = ground(units);
      if (!g.length) break;
      g.sort((x, y) => TYPES[x.type].a - TYPES[y.type].a || y.steps - x.steps);
      g[0].steps--; hits--; taken++;
    }
    return taken;
  }
  function rollRound(s, b) {
    b.round++;
    const roll = (us, mode) => us.filter((u) => u.steps > 0).map((u) => { const r = d6(), need = val(s, u, mode); return { type: u.type, r, need, hit: r <= need }; });
    const aR = roll(b.att.concat(b.air.map((x) => x.u)), 'a'), dR = roll(b.def, 'd');
    const aHits = aR.filter((x) => x.hit).length, dHits = dR.filter((x) => x.hit).length;
    const dLost = applyHits(b.def, aHits), aLost = applyHits(b.att, dHits);
    if (!ground(b.def).length || !ground(b.att).length) { b.over = true; b.result = ground(b.att).length ? 'won' : 'lost'; }
    return { aR, dR, aHits, dHits, aLost, dLost };
  }
  // close the battle: winners move in, losers or retreating attackers go back where they came from
  function endBattle(s, b, retreat) {
    if (!b.result) b.result = retreat ? 'retreat' : 'lost';
    b.over = true;
    const deadA = b.att.filter((u) => u.steps <= 0).length, defAll = s.units[b.target].filter((u) => sideOf(u) !== b.attSide);
    const deadD = defAll.filter((u) => u.steps <= 0).length;
    s.lost[b.attSide] += deadA; s.lost[b.attSide === 'A' ? 'S' : 'A'] += deadD;
    s.units[b.target] = s.units[b.target].filter((u) => u.steps > 0);
    const alive = b.att.filter((u) => u.steps > 0);
    if (b.result === 'won') {
      for (const u of s.units[b.target].slice()) if (sideOf(u) !== b.attSide) displace(s, b.target, u); // e.g. air caught on the ground
      s.ctrl[b.target] = b.attSide;
      for (const u of alive) { if (b.attSide === 'A' && s.phase === 'combat1' && TYPES[u.type].armor) u.exploit = true; delete u.from; s.units[b.target].push(u); }
    } else for (const u of alive) { const home = u.from; delete u.from; s.units[home].push(u); }
    for (const x of b.air) x.u.used = true;
    delete s.battles[b.target];
    return b.result;
  }
  function displace(s, n, u) { s.units[n].splice(s.units[n].indexOf(u), 1); s.lost[sideOf(u)]++; }

  function nextPhase(s) {
    if (s.phase === 'move1') s.phase = Object.keys(s.battles).length ? 'combat1' : 'soviet';
    else if (s.phase === 'combat1') {
      let any = false;
      for (const n in s.units) for (const u of s.units[n]) { if (sideOf(u) !== 'A') continue; u.mp = u.exploit ? 1 : 0; any = any || !!u.exploit; }
      s.phase = any ? 'move2' : 'soviet';
    } else if (s.phase === 'move2') s.phase = Object.keys(s.battles).length ? 'combat2' : 'soviet';
    else if (s.phase === 'combat2') s.phase = 'soviet';
    return s.phase;
  }

  // ---- supply and the Soviet reply ----
  function supplied(s, D, side) {
    const ok = new Set(), q = [];
    for (const t of D.T) if (t.o !== 'X' && t.f.includes('src') && (t.o === 'S') === (side === 'S') && s.ctrl[t.n] === side) { ok.add(t.n); q.push(t.n); }
    while (q.length) { const t = q.shift(); for (const n of nbrs(D, t)) if (s.ctrl[n] === side && !ok.has(n)) { ok.add(n); q.push(n); } }
    return ok;
  }
  function pockets(s, D, side) {
    const sup = supplied(s, D, side), seen = new Set(), out = [];
    for (const n in s.ctrl) {
      if (s.ctrl[n] !== side || sup.has(n) || seen.has(n)) continue;
      const comp = [], q = [n]; seen.add(n);
      while (q.length) { const t = q.shift(); comp.push(t); for (const x of nbrs(D, t)) if (s.ctrl[x] === side && !sup.has(x) && !seen.has(x)) { seen.add(x); q.push(x); } }
      if (comp.some((t) => s.units[t].some((u) => sideOf(u) === side))) out.push(comp);
    }
    return out;
  }
  function sovietPhase(s, D) {
    const log = [];
    const cnt = (comp) => comp.reduce((a, t) => a + s.units[t].filter((u) => sideOf(u) === 'S').length, 0);
    for (const comp of pockets(s, D, 'S')) {
      const name = comp.filter((t) => s.units[t].length).join(', ');
      for (const t of comp) for (const u of s.units[t]) u.oos = true;
      log.push({ k: 'pocket', text: 'Pocket closed: ' + name + ' (' + cnt(comp) + ' pieces cut off).' });
      // breakout toward the weakest ring territory that touches supplied Soviet ground
      const sup = supplied(s, D, 'S'); let best = null, bp = Infinity;
      for (const t of comp) for (const n of nbrs(D, t)) {
        if (s.ctrl[n] !== 'A' || info(D)[n].o !== 'S' || !nbrs(D, n).some((x) => sup.has(x))) continue; // breakouts head for Soviet soil, never into Axis home territory
        const p = ground(s.units[n]).reduce((a, u) => a + val(s, u, 'd'), 0);
        if (p < bp) { bp = p; best = n; }
      }
      if (!best) { log.push({ k: 'info', text: 'No route out: the pocket is too deep to attempt a breakout.' }); continue; }
      const att = [];
      const take = (t, pred, how) => { for (const u of s.units[t].slice()) if (sideOf(u) === 'S' && pred(u)) { s.units[t].splice(s.units[t].indexOf(u), 1); u.from = t; u.how = how; att.push(u); } };
      for (const t of comp) {
        if (nbrs(D, t).includes(best)) take(t, () => true, 'pocket');
        else if (comp.some((p) => nbrs(D, p).includes(best) && nbrs(D, p).includes(t))) take(t, (u) => TYPES[u.type].armor, 'pocket');
      }
      for (const n of nbrs(D, best)) if (sup.has(n)) { // relief from outside: all mechanized, half the rifles
        let half = Math.floor(s.units[n].filter((u) => u.type === 'S_rifle').length / 2);
        take(n, (u) => TYPES[u.type].armor || half-- > 0, 'relief');
      }
      const power = att.reduce((a, u) => a + val(s, u, 'a'), 0), defs = ground(s.units[best]);
      if (!att.length || (power === 0 && defs.length)) { for (const u of att) { s.units[u.from].push(u); delete u.from; } log.push({ k: 'info', text: 'The pocket is too weak to attack out.' }); continue; }
      const b = { target: best, att, def: s.units[best].filter((u) => sideOf(u) === 'A'), air: [], round: 0, attSide: 'S' };
      const before = defs.reduce((a, u) => a + u.steps, 0);
      while (!b.over && b.round < 3 && defs.length) rollRound(s, b);
      if (!defs.length) b.result = 'won';
      const stepsLost = before - ground(b.def).reduce((a, u) => a + u.steps, 0), dead = att.filter((u) => u.steps <= 0).length;
      if (b.result === 'won') { // everyone surges in, then the relief force goes home if the pocket units can hold the gap
        const homes = att.map((u) => [u, u.from, u.how]);
        endBattle(s, b);
        const stay = homes.filter((h) => h[0].steps > 0 && h[2] === 'pocket').length;
        for (const [u, home, how] of homes) if (u.steps > 0 && how === 'relief' && stay) { s.units[best].splice(s.units[best].indexOf(u), 1); s.units[home].push(u); }
        log.push({ k: 'bad', text: 'Breakout through ' + best + ' succeeds' + (stepsLost ? '. You lost ' + stepsLost + ' strength there.' : ': it was left unguarded.') });
      } else {
        b.result = 'lost'; endBattle(s, b);
        log.push({ k: 'good', text: 'Breakout toward ' + best + ' fails: ' + dead + ' Soviet piece' + (dead === 1 ? '' : 's') + ' destroyed' + (stepsLost ? ', you lost ' + stepsLost + ' strength' : '') + '.' });
      }
      for (const u of att) { delete u.how; }
    }
    // surrender: first turn cut off rolls, second turn is automatic
    const sup = supplied(s, D, 'S');
    for (const n in s.units) {
      if (s.ctrl[n] !== 'S') continue;
      const us = s.units[n].filter((u) => sideOf(u) === 'S');
      if (sup.has(n)) { us.forEach((u) => { delete u.oos; delete u.late; }); continue; }
      let gone = 0;
      for (const u of us) { u.oos = true; if (u.late || rng() < SURRENDER) { s.units[n].splice(s.units[n].indexOf(u), 1); gone++; } else u.late = true; }
      if (gone) { s.lost.S += gone; s.lost.surr += gone; log.push({ k: 'good', text: gone + ' of ' + us.length + (us.length === 1 ? ' piece surrenders at ' : ' pieces surrender at ') + n + '.' }); }
      else if (us.length) log.push({ k: 'info', text: us.length + ' pieces hold out at ' + n + '.' });
    }
    if (!log.length) log.push({ k: 'info', text: 'No Soviet forces are cut off. The Red Army holds its positions.' });
    return log;
  }
  function newTurn(s, D) {
    s.turn++; s.phase = 'move1'; s.battles = {};
    const sup = supplied(s, D, 'A');
    for (const n in s.units) for (const u of s.units[n]) {
      if (sideOf(u) !== 'A') continue;
      u.mp = TYPES[u.type].m; delete u.exploit; delete u.used; delete u.rebased; delete u.frozen;
      if (sup.has(n)) delete u.oos; else u.oos = true;
    }
  }
  function dateOf(turn) {
    const d = new Date(Date.UTC(1941, 5, 22 + 14 * (turn - 1)));
    return d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  const objectives = (s, D) => { const o = D.T.filter((t) => t.f.includes('obj')); return { held: o.filter((t) => s.ctrl[t.n] === 'A').length, total: o.length }; };

  const api = { TYPES, ORDER, FIN_OK, newGame, nbrs, sideOf, ground, enemyUnits, val, blocked, movable, move, snapshot, restore, airInRange, startBattle, rollRound, endBattle, nextPhase, supplied, pockets, sovietPhase, newTurn, dateOf, objectives, setRng: (f) => (rng = f) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Game = api;
})(typeof window !== 'undefined' ? window : globalThis);
