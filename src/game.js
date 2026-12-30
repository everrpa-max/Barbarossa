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
    S_hvy: { n: 'Heavy tanks', a: 2, d: 3, m: 2, steps: 1, side: 'S', nat: 'S', k: 'a', armor: 1 }, // display only: a mechanized piece with u.hvy, once identified
    S_fe: { n: 'Far East rifle', a: 2, d: 3, m: 1, steps: 2, side: 'S', nat: 'S', k: 'i', elite: 1 },
    G_res: { n: 'Reserve infantry', a: 1, d: 2, m: 1, steps: 1, side: 'A', nat: 'G', k: 'i', col: '#77838a' }, // occupation and emergency divisions: thin on guns, transport and training
    G_sec: { n: 'Security', a: 0, d: 1, m: 1, steps: 1, side: 'A', nat: 'G', k: 'sec', sec: 1, col: '#6f7a5c' }, // rear-area troops: they hold the railways, they do not fight the Red Army
    H_inf: { n: 'Hungarian infantry', a: 1, d: 2, m: 1, steps: 1, side: 'A', nat: 'H', k: 'i' },
    I_inf: { n: 'Italian infantry', a: 1, d: 2, m: 1, steps: 1, side: 'A', nat: 'I', k: 'i' },
    // North Africa: a piece is one division. Anything on wheels or tracks (mot) can leave the coast road; marching infantry cannot
    G_mot: { n: 'Motorised infantry', a: 2, d: 3, m: 2, steps: 2, side: 'A', nat: 'G', k: 'i', mot: 1 },
    I_arm: { n: 'Italian armour', a: 2, d: 2, m: 2, steps: 1, side: 'A', nat: 'I', k: 'a', armor: 1 },
    I_mot: { n: 'Italian motorised', a: 1, d: 2, m: 2, steps: 1, side: 'A', nat: 'I', k: 'i', mot: 1 },
    B_arm: { n: 'British armour', a: 3, d: 3, m: 2, steps: 2, side: 'B', nat: 'B', k: 'a', armor: 1 },
    B_inf: { n: 'British infantry', a: 2, d: 3, m: 2, steps: 2, side: 'B', nat: 'B', k: 'i', mot: 1 },
    B_air: { n: 'Desert Air Force', a: 3, d: 0, m: 2, steps: 1, side: 'B', nat: 'B', k: 'air', air: 1 },
  };
  const ORDER = ['G_pz', 'G_inf', 'G_res', 'G_sec', 'G_air', 'F_inf', 'R_inf', 'G_mot', 'I_arm', 'I_mot', 'I_inf', 'H_mob', 'H_inf', 'B_arm', 'B_inf', 'B_air', 'S_hvy', 'S_mech', 'S_fe', 'S_rifle'];
  const SETUP_MAP = { i: 'G_inf', a: 'G_pz', r: 'R_inf', f: 'F_inf', h: 'H_mob', air: 'G_air', sec: 'G_sec' };
  const LATE = ['Iasi', 'Galati', 'Bucharest', 'Hungary', 'Helsinki', 'Finnish Karelia', 'Kajaani']; // fronts that open on turn 2
  const FIN_OK = ['Helsinki', 'Finnish Karelia', 'Kajaani', 'Vyborg', 'Petrozavodsk', 'Medvezhyegorsk'];
  const SURRENDER = 0.67;
  const TUNE = typeof process !== 'undefined' && process.env && process.env.BARB ? JSON.parse(process.env.BARB) : {};
  const tn = (k, d) => (TUNE[k] === undefined ? d : TUNE[k]);
  const OIL = tn('OIL', 1), FUEL_START = tn('FUEL_START', OIL ? 80 : 60), FUEL_IN = tn('FUEL_IN', 14), FUEL_CAP = tn('FUEL_CAP', OIL ? 250 : 80), DEPOT_CAP = tn('DEPOT_CAP', 16), DEPOT_START = tn('DEPOT_START', 10), LIFT = tn('LIFT', 0.4), PLOESTI = tn('PLOESTI', 4), RAID = tn('RAID', 2), SOV_OIL_LAG = tn('SOV_OIL_LAG', 9), SOV_OIL_END = tn('SOV_OIL_END', 17), WELL_HOME = tn('WELL_HOME', 26),
    WELLS = { Maikop: { n: 1, after: 12 }, Grozny: { n: 2, after: 12 }, Baku: { n: 4, after: 16 } }, // wrecked wells: nothing for half a year, then fuel for the troops on the spot; none reaches the Reich for a year, and then only by tanker from Batumi
    WEAR_MAX = tn('WEAR_MAX', 10), WEAR_REST = 3, FORAGE_TURNS = 2, FORAGE_GEO = tn('FORAGE_GEO', 1);
  const REACH = tn('REACH', 2), CONV = tn('CONV', 1), LUNGE = tn('LUNGE', 0), OOS_NOATT = tn('OOS_NOATT', 1);
  const RAIL_COST = tn('RAIL_COST', 3), CUT_SEVERS = tn('CUT_SEVERS', 0), CUT_TRAINS = tn('CUT_TRAINS', 2), RAIL_PZ = tn('RAIL_PZ', 6), LIFT_MIN = tn('LIFT_MIN', 3);
  const VICTORY = tn('VICTORY', 0); // no win condition for now: the game simply runs on
  const SIMPLE = tn('SIMPLE', 1); // no logistics step and no production choices: the meeting only reports the pipeline and asks about prisoners
  const FORT_HOLD = tn('FORT_HOLD', 1), FOG = tn('FOG', 1), HEAVY = tn('HEAVY', 1), RECON_R = tn('RECON_R', 3), FHO0 = tn('FHO0', 0.58);
  const WINTER_KIT = tn('WINTER_KIT', 20), WINTER_ATT = tn('WINTER_ATT', 0), G_BACK = tn('G_BACK', 0), G_PRE = tn('G_PRE', 0.6), G_DEF = tn('G_DEF', 1), OOS_DEF_CUT = tn('OOS_DEF_CUT', 1), T34_LATE = tn('T34_LATE', 1), G_PRE_FROM = tn('G_PRE_FROM', 12), G_PRE_TO = tn('G_PRE_TO', 16), S_ROUNDS = tn('S_ROUNDS', 2), S_TIRED = tn('S_TIRED', 0), G_PRE_ODDS = tn('G_PRE_ODDS', 3), S_FRONT = tn('S_FRONT', 1), MARCH = tn('MARCH', 0), SHOCK41 = tn('SHOCK41', 0.7), SHOCK42 = tn('SHOCK42', 0.3), SHOCK43 = tn('SHOCK43', 0.15), SHOCK_END = tn('SHOCK_END', 10), BRK = tn('BRK', 0.5), ENC_BASE = tn('ENC_BASE', 0.5), ENC_LATE = tn('ENC_LATE', 29), BLITZ = tn('BLITZ', 1);
  const FORT = tn('FORT', 1), DEPTH = tn('DEPTH', 1), FLANK = tn('FLANK', 1), RETREAT_FROM = tn('RETREAT_FROM', 4), SOV_LATE = tn('SOV_LATE', 4), SOV_SKILL = tn('SOV_SKILL', 1), MILITIA = tn('MILITIA', 4), PARTISANS = tn('PARTISANS', 1), WINTER_RAIL = tn('WINTER_RAIL', 0.7), ESCALATE = tn('ESCALATE', 1), LEASH = tn('LEASH', 1), SCREEN = tn('SCREEN', 1), FRONT = tn('FRONT', 0), FORT_KEEP = tn('FORT_KEEP', 5), SOV_DEF_FROM = tn('SOV_DEF_FROM', 99), STOCK_CAP = tn('STOCK_CAP', 12), STOCK_RATE = tn('STOCK_RATE', 4), MUD_ATT = tn('MUD_ATT', 0);
  // rail lines: every line draws on the one German pool of trains. Minor allies supply themselves only on their own soil
  const TRAINS = tn('TRAINS', 34), LINE_BASE = tn('LINE_BASE', 22), LINE_DROP = tn('LINE_DROP', 3), LINE_MIN = 4, LINE_AGE = tn('LINE_AGE', 1), LINE_WINTER = tn('LINE_WINTER', 0.6);
  // a captured line costs most while it is being regauged, less once stations, water and signals are rebuilt: 3 trains for its first 3 fortnights, 2 until the eighth, 1 after
  const dropOf = (s, n) => { if (!LINE_AGE) return LINE_DROP; const age = s.cap && s.cap[n] !== undefined ? s.turn - s.cap[n] : 99; return age < 3 ? 3 : age < 8 ? 2 : 1; };
  const LINES = { N: { name: 'North', pool: 1 }, C: { name: 'Centre', pool: 1 }, S: { name: 'South', pool: 1 }, K: { name: 'Caucasus', pool: 1 } }; // the Caucasus hangs off one track through Rostov
  const HOME = { 'East Prussia': 'N', Suwalki: 'C', Warsaw: 'C', Siedlce: 'C', Lublin: 'S', Rzeszow: 'S', Hungary: 'S', Iasi: 'S', Galati: 'S', Ploesti: 'S', Bucharest: 'S', Constanta: 'S', Helsinki: 'N', 'Finnish Karelia': 'N', Kajaani: 'N' }; // Romanian, Hungarian and Italian units count as German for supply, on the South line; Finns are exempt
  // historical arrivals until the production layer replaces the Axis side
  // what actually reached the front, by turn (one infantry piece is about four divisions). 1941: the high command's reserve and the Italian corps.
  // Winter: occupation and emergency divisions from the West. 1942: rebuilt divisions, three new panzer divisions, and the Italian, Hungarian and Romanian armies
  const SCHED_ON = 1, REPL_INF = tn('REPL_INF', 0.67), REPL_PZ0 = tn('REPL_PZ0', 0.25), REPL_PZ1 = tn('REPL_PZ1', 0.5), AIR_CAP = tn('AIR_CAP', 4), SEC_ADJ = tn('SEC_ADJ', 0.25);
  const SCHED = { 2: [['G_inf', 2]], 3: [['G_inf', 1]], 4: [['G_inf', 1], ['I_inf', 1]], 5: [['G_inf', 1]], 7: [['G_pz', 1]],
    13: [['G_res', 1]], 15: [['G_res', 1]], 16: [['G_res', 1]], 18: [['G_res', 1]],
    22: [['G_inf', 1], ['G_air', 1]], 24: [['G_inf', 1], ['H_inf', 1]], 25: [['G_pz', 1]], 26: [['G_inf', 1], ['H_inf', 1], ['G_air', 1]], 28: [['G_inf', 1], ['H_inf', 1], ['I_inf', 1]],
    29: [['R_inf', 1]], 30: [['I_inf', 1]], 31: [['R_inf', 1]], 33: [['R_inf', 1]], 34: [['G_res', 1]], 38: [['G_res', 1]] };
  const ARRIVE_AT = { G: 'Warsaw', I: 'Iasi', R: 'Galati', H: 'Hungary' };
  const upcoming = (s) => { const out = []; if (!SCHED_ON) return out; for (const t in SCHED) if (+t > s.turn) for (const [type, n] of SCHED[t]) out.push({ arrive: +t, type, n, at: ARRIVE_AT[TYPES[type].nat] }); return out.sort((a, b) => a.arrive - b.arrive); };
  const AX_REINF = SCHED_ON ? {} : { 4: [['I_inf', 1, 'Iasi']] }; // allied arrivals; German ones come through the production pipeline
  const SOV_RIFLE = { 1: 4, 2: 8, 3: 8, 4: 7, 5: 7, 6: 7, 7: 1, 8: 1, 9: 3, 10: 3, 11: 3, 12: 3, 13: 3, 14: 3 }; // new armies at about 1.5 pieces each
  const sovArrivals = (turn) => { const out = []; const n = SOV_RIFLE[turn] === undefined ? SOV_LATE : SOV_RIFLE[turn]; for (let i = 0; i < n; i++) out.push('S_rifle'); if (turn >= 9 && turn <= 11) out.push('S_fe'); if (turn >= 8 && turn % 2 === 0) out.push('S_mech'); return out; };
  const OBJ_W = { Moscow: 4, Leningrad: 3, Kiev: 2.5, Kharkov: 2, Rostov: 2, Stalingrad: 2, Baku: 2, Smolensk: 1.5, Odessa: 1, Crimea: 1, Minsk: 1 };
  // the high passes of the main Caucasus range are snowed in from November to April
  const PASSES = ['Pyatigorsk|Sukhumi', 'Pyatigorsk|Tbilisi', 'Pyatigorsk|Batumi', 'Grozny|Tbilisi', 'Makhachkala|Tbilisi'];
  const passShut = (s, a, b) => { if (!PASSES.includes(a + '|' + b) && !PASSES.includes(b + '|' + a)) return false; const m = turnDate(s.turn).getUTCMonth() + 1; return m >= 11 || m <= 4; };
  const turnDate = (turn) => new Date(Date.UTC(1941, 5, 22 + 14 * (turn - 1)));
  function weather(turn) {
    const d = turnDate(turn), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    if ((md >= 1008 && md <= 1108) || (md >= 315 && md <= 430)) return 'mud';
    if (md >= 1201 || md <= 228) return 'winter';
    if (md >= 1109 && md <= 1130) return 'frost';
    return 'clear';
  }
  // which army group's rail line feeds each Soviet territory: fixed by geography, so position alone decides who supplies a piece
  const ZONES = {
    N: ['Kaunas', 'Riga', 'Daugavpils', 'Tallinn', 'Pskov', 'Luga', 'Leningrad', 'Novgorod', 'Demyansk', 'Tikhvin', 'Vyborg', 'Petrozavodsk', 'Medvezhyegorsk', 'Belomorsk', 'Vologda'],
    C: ['Vilnius', 'Grodno', 'Bialystok', 'Brest', 'Baranovichi', 'Minsk', 'Pinsk Marshes', 'Bobruisk', 'Polotsk', 'Vitebsk', 'Mogilev', 'Gomel', 'Smolensk', 'Roslavl', 'Velikiye Luki', 'Rzhev', 'Kalinin', 'Vyazma', 'Mozhaisk', 'Bryansk', 'Kaluga', 'Moscow', 'Tula', 'Orel', 'Yaroslavl', 'Vladimir', 'Ryazan', 'Gorky', 'Tambov', 'Penza', 'Kuibyshev'],
    S: ['Lvov', 'Lutsk', 'Zhitomir', 'Vinnitsa', 'Kiev', 'Uman', 'Kishinev', 'Odessa', 'Chernigov', 'Konotop', 'Cherkassy', 'Poltava', 'Nikolaev', 'Dnepropetrovsk', 'Zaporozhye', 'Crimea', 'Kharkov', 'Kursk', 'Stalino', 'Rostov', 'Voronezh', 'Millerovo', 'Borisoglebsk', 'Saratov', 'Kamyshin', 'Morozovsk', 'Stalingrad'],
    K: ['Salsk', 'Elista', 'Astrakhan', 'Krasnodar', 'Maikop', 'Stavropol', 'Pyatigorsk', 'Grozny', 'Makhachkala', 'Sukhumi', 'Tbilisi', 'Batumi', 'Yerevan', 'Baku'],
  };
  const ZONE = {}; for (const k in ZONES) for (const n of ZONES[k]) ZONE[n] = k;
  let rng = Math.random;
  const SMALL_FORT = ['Stalingrad', 'Crimea'], FORT_CAP = tn('FORT_CAP', 4); // a city fortress, not a capital: only so many pieces fit inside, the rest stand outside it
  const fortFull = (s, n) => SMALL_FORT.includes(n) && s.units[n].filter((u) => sideOf(u) === 'S').length >= FORT_CAP;
  const SEA_FORT = ['Leningrad', 'Crimea']; // fed across Lake Ladoga and the Black Sea: ringing them on land does not starve them
  let SCRIPT = null; // the historical test replaces the Soviet AI's choices with dated orders; the dice stay
  const d6 = () => 1 + Math.floor(rng() * 6);

  function newGame(D) {
    const s = { turn: 1, phase: 'move1', ctrl: {}, units: {}, battles: {}, uid: 1, lost: { A: 0, S: 0, surr: 0 }, fuel: FUEL_START, depot: { N: DEPOT_START, C: DEPOT_START, S: DEPOT_START, K: 0 }, wells: {}, rail: {}, cap: {}, loot: {}, poolV2: true, pool: TRAINS, prio: null, alloc: null };
    for (const t of D.T) {
      if (t.o === 'X') continue;
      s.ctrl[t.n] = t.o === 'S' ? 'S' : 'A';
      if (t.o !== 'S') s.rail[t.n] = HOME[t.n] || 'C';
      s.units[t.n] = [];
      for (const k in t.u || {}) {
        const type = t.o === 'S' ? (k === 'a' ? 'S_mech' : 'S_rifle') : SETUP_MAP[k];
        for (let i = 0; i < t.u[k]; i++) s.units[t.n].push(mkUnit(s, type, LATE.includes(t.n)));
      }
    }
    initTodt(s); initFog(s);
    return s;
  }
  // ---- North Africa: the second theatre. So far only the ground and who stands on it on 22 June 1941 ----
  // After the failed British relief attempt of 15-17 June: 15th Panzer on the frontier, 5th Light and Ariete south of Tobruk, Italian infantry round the fortress,
  // 9th Australian inside it; 7th Armoured (worn down) and 4th Indian back at Sidi Barrani
  const AF_SETUP = {
    Tripoli: [['I_inf', 1]], Benghazi: [['I_inf', 1]], Derna: [['G_air', 1]], Gazala: [['I_inf', 2]],
    'Bir el Gubi': [['G_pz', 1], ['I_arm', 1]], Sollum: [['G_pz', 1], ['I_mot', 1], ['I_inf', 1]],
    Tobruk: [['B_inf', 2]], 'Sidi Barrani': [['B_arm', 1, 1], ['B_inf', 1]], 'Mersa Matruh': [['B_inf', 1], ['B_air', 1]], Alexandria: [['B_inf', 1]], Cairo: [['B_inf', 1]],
  };
  // Rules of the desert. A piece is a division. Anything on wheels or tracks may leave the coast road; marching infantry may not.
  // A side is in supply where it can trace through its own ground to a port it holds (the British also to their Egyptian base). What is cut off gives up within two fortnights.
  const AF_BACK = tn('AF_BACK', 0.5), AF_SURR = tn('AF_SURR', 0.5), AF_CAUTION = tn('AF_CAUTION', 1.5), AF_OBJ = ['Alexandria', 'Cairo', 'Suez'];
  // what reached each side, by fortnight. Axis: 90th Light, Trieste, Littorio, 164th Light, Folgore. British: the build-up to eleven divisions by October 1942
  const AF_ARRIVE = {
    // Axis: 90th Light (formed in Africa, autumn 1941), Trieste, Littorio (early 1942), 164th Light (July 1942), Folgore (August 1942)
    A: { 6: [['G_mot', 1]], 7: [['I_mot', 1]], 18: [['I_arm', 1]], 28: [['G_mot', 1]], 30: [['I_inf', 1]] },
    // British: armour built up for Crusader (738 tanks to 390 by November 1941); 1st Armoured, 50th and 5th Indian for Gazala (849 to 560);
    // then New Zealand, 9th Australian, 8th and 10th Armoured, 44th, 51st and the Shermans: eleven divisions by October 1942
    B: { 5: [['B_arm', 1]], 9: [['B_arm', 1]], 14: [['B_arm', 1]], 17: [['B_inf', 1]], 20: [['B_inf', 1]], 22: [['B_arm', 1]], 26: [['B_inf', 1]], 27: [['B_inf', 1]], 28: [['B_inf', 1], ['B_arm', 1]], 31: [['B_inf', 1], ['B_arm', 1]], 32: [['B_inf', 1]], 33: [['B_arm', 1]] },
    // the Far East takes its share after Pearl Harbor: 7th Armoured Brigade to Burma, 70th Division to India
    OUT: { 16: [['B_arm', 1], ['B_inf', 1]] },
  };
  const FORT_ARM = tn('FORT_ARM', 2), FORT_ROUNDS = tn('FORT_ROUNDS', 1);
  // Convoys and Malta. Each fortnight one convoy sails for the port you name. Malta sinks a share of it, the lorries burn a share for every road step from port to front,
  // and what is left is the stock your attacks draw on: one point per ground piece sent into a battle. Aircraft based in Sicily keep Malta down; left alone it recovers.
  const PORT_CAP = { Tripoli: tn('CAP_TRIPOLI', 6), Benghazi: tn('CAP_BENGHAZI', 4), Tobruk: tn('CAP_TOBRUK', 3) }, HAUL = tn('HAUL', 0.08), TRACK = tn('TRACK', 3), BR_CONVOY = tn('BR_CONVOY', 1.5), BR_PORT = tn('BR_PORT', 1), BR_GO = tn('BR_GO', 12), BR_MAX = tn('BR_MAX', 20), RANGE = tn('RANGE', 9), REBUILD = tn('REBUILD', 1), MALTA_RISE = tn('MALTA_RISE', 0.25), HAUL_MIN = tn('HAUL_MIN', 0.2);
  const MALTA_SINK = [0.05, 0.2, 0.4, 0.62], MALTA_WORD = ['neutralised', 'subdued', 'dangerous', 'dominant'], MALTA0 = tn('MALTA0', 1), SUP0 = tn('SUP0', 4), SUP_MAX = tn('SUP_MAX', 12);
  const HERK_BASE = tn('HERK_BASE', 0.35), HERK_AIR = tn('HERK_AIR', 0.15), HERK_LVL = tn('HERK_LVL', 0.15);
  function afNorm(s) { const a = s.af; if (a && a.sup === undefined) { a.sup = SUP0; a.malta = MALTA0; a.sicily = []; a.port = 'Tripoli'; a.herk = null; } if (a && a.bsup === undefined) { a.bsup = 0; a.bOff = false; } return a; }
  const afMalta = (s) => (s.af.malta < 0 ? -1 : Math.min(3, Math.floor(s.af.malta + 1e-9)));
  // haulage distance: a step along the coast road counts one, a step onto a desert track counts three
  function afHaul(a, DA, side, src) { const d = { [src]: 0 }, done = new Set(); if (a.ctrl[src] !== side) return {};
    for (;;) { let at = null; for (const k in d) if (!done.has(k) && (at === null || d[k] < d[at])) at = k; if (at === null) break; done.add(at);
      for (const n of nbrs(DA, at)) { if (a.ctrl[n] !== side) continue; const c = d[at] + (afFlags(DA, n).includes('desert') ? TRACK : 1); if (d[n] === undefined || c < d[n]) d[n] = c; } }
    return d; }
  // reach: supply columns can keep a force in fighting order only so far from a port (or, for the British, the railhead). Beyond it pieces cannot attack and defend at -1
  function afReach(a, DA, side) { const ok = new Set(), srcs = side === 'A' ? Object.keys(PORT_CAP) : ['Alexandria', 'Mersa Matruh', 'Tobruk', 'Benghazi'];
    for (const p of srcs) { const d = afHaul(a, DA, side, p); for (const n in d) if (d[n] <= RANGE) ok.add(n); } return ok; }
  function afMark(s, DA) { const a = s.af; for (const side of ['A', 'B']) { const r = afReach(a, DA, side); for (const n in a.units) for (const u of a.units[n]) if (TYPES[u.type].side === side) { if (a.ctrl[n] === side && !r.has(n)) u.far = true; else delete u.far; } } }
  // the British are fed by rail to Mersa Matruh (or from the Delta), or through Tobruk; the further west they go the less arrives
  function afBritConvoy(s, DA) { const a = afNorm(s); let best = { front: 0, steps: 0 };
    for (const [src, cap] of [[a.ctrl['Mersa Matruh'] === 'B' ? 'Mersa Matruh' : 'Alexandria', BR_CONVOY], ['Tobruk', BR_PORT]]) { const d = afHaul(a, DA, 'B', src); let far = 0;
      for (const n in a.units) if (a.ctrl[n] === 'B' && d[n] !== undefined && !afFlags(DA, n).includes('fort') && afGround(a, n, 'B').length) far = Math.max(far, d[n]);
      if (d[src] === undefined) continue; const f = cap * Math.max(HAUL_MIN, 1 - HAUL * far); if (f > best.front) best = { front: f, steps: far, src }; }
    return best; }
  function afFrontDist(a, DA, port) { // haulage from the port to your farthest supplied ground piece
    const d = afHaul(a, DA, 'A', port); let far = 0; for (const n in a.units) if (a.ctrl[n] === 'A' && d[n] !== undefined && afGround(a, n, 'A').length) far = Math.max(far, d[n]); return far; }
  function afConvoy(s, DA, port) { const a = afNorm(s), p = port || a.port, held = a.ctrl[p] === 'A', sent = held ? PORT_CAP[p] : 0, sink = a.malta < 0 ? 0 : MALTA_SINK[afMalta(s)], steps = held ? afFrontDist(a, DA, p) : 0, keep = Math.max(HAUL_MIN, 1 - HAUL * steps);
    return { port: p, held, sent, sink, landed: sent * (1 - sink), steps, keep, front: Math.round(sent * (1 - sink) * keep * 10) / 10 }; }
  const afPorts = (s) => Object.keys(PORT_CAP).filter((p) => s.af.ctrl[p] === 'A');
  function afSetPort(s, p) { if (s.af.ctrl[p] === 'A' && PORT_CAP[p]) s.af.port = p; }
  function afSicily(s, DA, dir) { const a = afNorm(s); if (a.phase !== 'move1') return 'Aircraft rebase before the fighting starts';
    if (dir > 0) { for (const n in a.units) { if (a.ctrl[n] !== 'A') continue; const u = a.units[n].find((x) => TYPES[x.type].air && TYPES[x.type].side === 'A' && x.mp > 0 && !x.used); if (u) { a.units[n].splice(a.units[n].indexOf(u), 1); u.mp = 0; a.sicily.push(u); return null; } } return 'No aircraft in Africa free to go'; }
    const u = a.sicily.find((x) => x.mp > 0); if (!u) return a.sicily.length ? 'They only just arrived' : 'No aircraft in Sicily';
    const to = ['Benghazi', 'Tripoli'].find((p) => a.ctrl[p] === 'A'); if (!to) return 'No port to fly to'; a.sicily.splice(a.sicily.indexOf(u), 1); u.mp = 0; a.units[to].push(u); return null; }
  // Operation Herkules: one throw. Needs aircraft in Sicily. Win and Malta is out of the war; lose and the airborne force and an air piece are gone
  const afHerkChance = (s) => { const a = afNorm(s); return a.herk || !a.sicily.length ? 0 : Math.min(0.85, Math.max(0.05, HERK_BASE + HERK_AIR * (a.sicily.length - 1) + HERK_LVL * (2 - afMalta(s)))); };
  function afHerkules(s) { const a = afNorm(s), p = afHerkChance(s); if (!p || a.phase !== 'move1') return null;
    if (rng() < p) { a.herk = 'won'; a.malta = -1; return 'won'; } a.herk = 'lost'; a.sicily.pop(); a.lost.A += 1; return 'lost'; }
  const mobile = (u) => { const T = TYPES[u.type]; return !!(T.armor || T.mot || T.air); };
  const afGround = (a, n, side) => a.units[n].filter((u) => u.steps > 0 && !TYPES[u.type].air && TYPES[u.type].side === side);
  const afFlags = (DA, n) => info(DA)[n].f;
  function afInit(s, DA) {
    const a = { units: {}, ctrl: {}, battles: {}, phase: 'move1', lost: { A: 0, B: 0, surrA: 0, surrB: 0 }, sup: SUP0, malta: MALTA0, sicily: [], port: 'Tripoli', herk: null };
    for (const t of DA.T) { if (t.o === 'X') continue; a.ctrl[t.n] = t.o === 'I' ? 'A' : 'B'; a.units[t.n] = [];
      for (const [type, n, steps] of AF_SETUP[t.n] || []) for (let i = 0; i < n; i++) { const u = mkUnit(s, type); if (steps) u.steps = steps; a.units[t.n].push(u); } }
    s.af = a; return a;
  }
  function afSupplied(a, DA, side) {
    const ok = new Set(), q = [];
    for (const t of DA.T) if (t.o !== 'X' && a.ctrl[t.n] === side && (t.f.includes('port') || (side === 'B' && t.f.includes('obj')))) { ok.add(t.n); q.push(t.n); }
    while (q.length) { const t = q.shift(); for (const n of nbrs(DA, t)) if (a.ctrl[n] === side && !ok.has(n)) { ok.add(n); q.push(n); } }
    return ok;
  }
  // what a piece needs to roll: armour is at its best in the open desert, a fortress helps whoever holds it
  function afVal(u, mode, b) { const T = TYPES[u.type]; if (T.air) return T.a; let v = T[mode]; if (u.steps < T.steps) v -= 1; if (u.oos || u.far) v -= 1; if (b && b.desert && T.armor) v += 1; if (b && b.fort && mode === 'd') v += 1; if (b && b.fort && mode === 'a' && T.armor) v -= FORT_ARM; // minefields and the anti-tank ditch
    return Math.max(0, v); }
  function afBlocked(s, DA, u, from, to) {
    const a = s.af, T = TYPES[u.type];
    if (!nbrs(DA, from).includes(to)) return 'Not adjacent';
    if (a.phase !== 'move1' && a.phase !== 'move2') return 'Not now';
    if (a.phase === 'move2' && !u.exploit) return 'Only armour and motorised pieces that won a battle can exploit';
    if (u.mp <= 0) return 'No movement left';
    if (afFlags(DA, to).includes('desert') && !mobile(u)) return 'Marching infantry cannot leave the coast road';
    if (!T.air && a.ctrl[to] !== 'A' && afGround(a, to, 'B').length && afNorm(s).sup < 1) return 'No fuel or ammunition for another attack';
    if (T.air && a.ctrl[to] !== 'A') return 'Air units only rebase to friendly territory';
    if (!T.air && u.oos && a.ctrl[to] !== 'A' && afGround(a, to, 'B').length) return 'Cut off: cannot attack';
    if (!T.air && u.far && a.ctrl[to] !== 'A' && afGround(a, to, 'B').length) return 'Beyond the reach of your supply columns: cannot attack';
    return null;
  }
  const afMovable = (s, DA, from) => s.af.units[from].filter((u) => TYPES[u.type].side === 'A' && u.steps > 0 && nbrs(DA, from).some((to) => !afBlocked(s, DA, u, from, to)));
  function afMove(s, DA, from, to, ids) {
    const a = s.af, moved = [];
    for (const u of a.units[from].slice()) {
      if (!ids.includes(u.id) || afBlocked(s, DA, u, from, to)) continue;
      a.units[from].splice(a.units[from].indexOf(u), 1);
      if (a.ctrl[to] === 'A') { u.mp -= 1; a.units[to].push(u); }
      else if (afGround(a, to, 'B').length) { u.mp = 0; u.from = from; a.sup -= 1; (a.battles[to] = a.battles[to] || []).push(u); }
      else { u.mp -= 1; a.lost.B += a.units[to].length; a.units[to] = []; a.ctrl[to] = 'A'; a.units[to].push(u); } // aircraft caught on the ground are lost
      moved.push(u.id);
    }
    afMark(s, DA);
    return moved;
  }
  const afAir = (s, DA, target, side) => { const a = s.af, out = []; for (const n in a.units) { if (a.ctrl[n] !== side || dist(DA, n, target, 2) > 2) continue; for (const u of a.units[n]) if (TYPES[u.type].air && TYPES[u.type].side === side && !u.used && !u.oos) out.push(u); } return out; };
  function afStartBattle(s, DA, target, att, attSide) {
    const a = s.af, side = attSide || 'A', f = afFlags(DA, target);
    return { target, att: att || a.battles[target], def: afGround(a, target, side === 'A' ? 'B' : 'A'), air: [], round: 0, over: false, result: null, attSide: side, fort: f.includes('fort'), desert: f.includes('desert'), nb: nbrs(DA, target) };
  }
  function afRound(s, b) {
    const a = s.af, defSide = b.attSide === 'A' ? 'B' : 'A'; b.round++;
    const roll = (us, mode) => us.filter((u) => u.steps > 0).map((u) => { const r = d6(), need = afVal(u, mode, b); return { type: u.type, r, need, hit: r <= need }; });
    const aR = roll(b.att.concat(b.air), 'a'), dR = roll(b.def, 'd'), aHits = aR.filter((x) => x.hit).length, dHits = dR.filter((x) => x.hit).length;
    applyHits(b.def, aHits); applyHits(b.att, dHits);
    // a mobile defence that is losing slips away down the road; marching infantry and a fortress garrison stay and take it
    let fled = 0;
    if (!b.fort && aHits > dHits) { const outs = b.nb.filter((x) => a.ctrl[x] === defSide && !a.battles[x]);
      if (outs.length) for (const u of ground(b.def)) if (mobile(u) && rng() < AF_BACK) { a.units[b.target].splice(a.units[b.target].indexOf(u), 1); a.units[outs[0]].push(u); fled++; }
      b.def = b.def.filter((u) => a.units[b.target].includes(u)); b.fled = (b.fled || 0) + fled; }
    if (!ground(b.def).length || !ground(b.att).length) { b.over = true; b.result = ground(b.att).length ? 'won' : 'lost'; }
    else if (b.fort && b.round >= FORT_ROUNDS) { b.over = true; b.result = 'retreat'; b.spent = true; } // an assault on a fortress that has not broken in is called off
    return { aR, dR, aHits, dHits, fled };
  }
  function afEndBattle(s, b, retreat) {
    const a = s.af, defSide = b.attSide === 'A' ? 'B' : 'A';
    if (!b.result) b.result = retreat ? 'retreat' : 'lost'; b.over = true;
    a.lost[b.attSide] += b.att.filter((u) => u.steps <= 0).length; a.lost[defSide] += a.units[b.target].filter((u) => TYPES[u.type].side === defSide && u.steps <= 0).length;
    { const dead = (b.attSide === 'A' ? b.att : a.units[b.target].filter((u) => TYPES[u.type].side === 'A')).filter((u) => u.steps <= 0 && !TYPES[u.type].air); a.pool = (a.pool || []).concat(dead.map((u) => u.type)); } // formations broken in battle are rebuilt at home and shipped back
    a.units[b.target] = a.units[b.target].filter((u) => u.steps > 0);
    const alive = b.att.filter((u) => u.steps > 0);
    if (b.result === 'won') {
      a.lost[defSide] += a.units[b.target].filter((u) => TYPES[u.type].side === defSide).length; a.units[b.target] = a.units[b.target].filter((u) => TYPES[u.type].side !== defSide);
      a.ctrl[b.target] = b.attSide;
      for (const u of alive) { if (b.attSide === 'A' && a.phase === 'combat1' && mobile(u)) u.exploit = true; delete u.from; a.units[b.target].push(u); }
    } else for (const u of alive) { const home = u.from; delete u.from; a.units[home].push(u); }
    for (const u of b.air) u.used = true;
    if (b.attSide === 'A') delete a.battles[b.target];
    return b.result;
  }
  function afNextPhase(s) {
    const a = s.af, all = () => { const out = []; for (const n in a.units) for (const u of a.units[n]) if (TYPES[u.type].side === 'A') out.push(u); return out; };
    if (a.phase === 'move1') a.phase = Object.keys(a.battles).length ? 'combat1' : 'done';
    else if (a.phase === 'combat1') { let any = false; for (const u of all()) { if (u.oos) delete u.exploit; u.mp = u.exploit ? 1 : 0; any = any || !!u.exploit; } a.phase = any ? 'move2' : 'done'; }
    else if (a.phase === 'move2') { const on = Object.keys(a.battles).length > 0; for (const u of all()) delete u.exploit; a.phase = on ? 'combat2' : 'done'; }
    else if (a.phase === 'combat2') a.phase = 'done';
    return a.phase;
  }
  const afPending = (s) => !!s.af && (Object.keys(s.af.battles).length > 0 || s.af.phase === 'combat1' || s.af.phase === 'combat2');
  const afObjectives = (s) => (s.af ? AF_OBJ.filter((n) => s.af.ctrl[n] === 'A').length : 0);
  // the British reply: your cut-off pieces give up, the Eighth Army is reinforced, moves and attacks, then its own cut-off pieces give up
  function afReply(s, DA) {
    const a = s.af, log = [], F = (n) => afFlags(DA, n), name = (side) => (side === 'A' ? 'Axis' : 'British');
    const giveUp = (side) => { const sup = afSupplied(a, DA, side);
      for (const n in a.units) { if (a.ctrl[n] !== side) continue; const us = a.units[n].filter((u) => TYPES[u.type].side === side);
        if (sup.has(n)) { us.forEach((u) => { delete u.oos; delete u.cutT; }); continue; }
        let gone = 0; for (const u of us) { u.oos = true; if (u.cutT || rng() < AF_SURR) { a.units[n].splice(a.units[n].indexOf(u), 1); gone++; } else u.cutT = true; }
        if (gone) { a.lost[side] += gone; a.lost['surr' + side] += gone; log.push({ k: side === 'A' ? 'bad' : 'good', text: gone + ' ' + name(side) + ' piece' + (gone > 1 ? 's' : '') + ' cut off at ' + n + ' surrender' + (gone > 1 ? '' : 's') + '.' }); if (!a.units[n].length) { /* the ground stays theirs until someone walks in */ } }
        else if (us.length) log.push({ k: 'info', text: us.length + ' ' + name(side) + ' piece' + (us.length > 1 ? 's are' : ' is') + ' cut off at ' + n + ' and holding out.' }); } };
    giveUp('A'); afNorm(s);
    for (const [type, k] of AF_ARRIVE.OUT[s.turn] || []) for (let i = 0; i < k; i++) { const at = ['Cairo', 'Alexandria', 'El Alamein', 'Mersa Matruh', 'Sidi Barrani', 'Tobruk'].find((n) => a.ctrl[n] === 'B' && a.units[n].some((u) => u.type === type)) || Object.keys(a.units).find((n) => a.ctrl[n] === 'B' && a.units[n].some((u) => u.type === type));
      if (at) { a.units[at].splice(a.units[at].findIndex((u) => u.type === type), 1); log.push({ k: 'good', text: 'War in the Far East: a British ' + (type === 'B_arm' ? 'armoured formation' : 'division') + ' is shipped out of Egypt.' }); } }
    { const c = afBritConvoy(s, DA); a.bsup = Math.min(BR_MAX, a.bsup + c.front); const was = a.bOff; if (a.bsup >= BR_GO) a.bOff = true; if (a.bsup < 2) a.bOff = false; if (a.bOff && !was) log.push({ k: 'bad', text: 'The Eighth Army has built up its dumps and opens an offensive.' }); if (!a.bOff && was) log.push({ k: 'good', text: 'The British offensive has run out of supplies.' }); }
    for (const n in a.units) for (const u of a.units[n]) if (TYPES[u.type].side === 'B') { u.mp = TYPES[u.type].m; delete u.used; delete u.acted; }
    if (a.ctrl.Alexandria === 'B') { let got = 0; for (const [type, k] of AF_ARRIVE.B[s.turn] || []) for (let i = 0; i < k; i++) { a.units.Alexandria.push(mkUnit(s, type)); got++; } if (got) log.push({ k: 'sov', text: got + ' fresh British division' + (got > 1 ? 's reach' : ' reaches') + ' Alexandria.' }); }
    { const sup = afSupplied(a, DA, 'B'); let done = false; for (const n in a.units) { if (done || !sup.has(n)) continue; const u = a.units[n].find((x) => TYPES[x.type].side === 'B' && !TYPES[x.type].air && x.steps < TYPES[x.type].steps); if (u) { u.steps++; done = true; } } }
    for (const n in a.units) if (a.ctrl[n] === 'B' && F(n).includes('fort') && F(n).includes('port')) { const u = a.units[n].find((x) => TYPES[x.type].side === 'B' && !TYPES[x.type].air && x.steps < TYPES[x.type].steps); if (u) { u.steps++; log.push({ k: 'sov', text: 'Destroyers run replacements into ' + n + ' by night.' }); } }
    afMark(s, DA); const reachB = afReach(a, DA, 'B');
    const dAlex = bfs(DA, 'Alexandria'), str = (n, side, mode) => afGround(a, n, side).reduce((x, u) => x + afVal(u, mode, { desert: F(n).includes('desert'), fort: mode === 'd' && F(n).includes('fort') }), 0);
    const front = () => Object.keys(a.ctrl).filter((n) => a.ctrl[n] === 'B' && nbrs(DA, n).some((x) => a.ctrl[x] === 'A'));
    // give ground rather than be destroyed: never from a fortress, an objective or the Alamein line
    for (const n of front()) { if (F(n).includes('fort') || F(n).includes('obj') || n === 'El Alamein') continue;
      const own = str(n, 'B', 'd'), ax = nbrs(DA, n).filter((x) => a.ctrl[x] === 'A').reduce((x, y) => x + str(y, 'A', 'a'), 0); if (!own || ax < 2 * own) continue;
      const back = nbrs(DA, n).filter((x) => a.ctrl[x] === 'B' && dAlex[x] < dAlex[n] && !nbrs(DA, x).every((y) => a.ctrl[y] === 'A'))[0]; if (!back) continue;
      for (const u of a.units[n].slice()) if (TYPES[u.type].side === 'B') { a.units[n].splice(a.units[n].indexOf(u), 1); a.units[back].push(u); u.acted = true; }
      log.push({ k: 'sov', text: 'The British fall back from ' + n + ' to ' + back + '.' }); }
    // attacks: only with the odds, except to reach a besieged fortress
    const besieged = Object.keys(a.ctrl).filter((n) => a.ctrl[n] === 'B' && F(n).includes('fort') && (() => { const d = bfs(DA, n, (x) => a.ctrl[x] === 'B'); return d.Alexandria === undefined; })());
    for (let guard = 0; guard < 6; guard++) {
      const sup = afSupplied(a, DA, 'B'); let best = null;
      for (const T in a.ctrl) { if (a.ctrl[T] !== 'A') continue; const desert = F(T).includes('desert'), force = [];
        for (const n of nbrs(DA, T)) { if (a.ctrl[n] !== 'B' || !sup.has(n)) continue; const us = afGround(a, n, 'B').filter((u) => !u.acted && !u.oos && !u.far && (!desert || mobile(u)));
          const keep = F(n).includes('fort') ? 2 : F(n).includes('obj') ? 1 : us.length >= 3 ? 1 : 0; us.sort((x, y) => afVal(y, 'a') - afVal(x, 'a')).slice(0, Math.max(0, us.length - keep)).forEach((u) => force.push([u, n])); }
        if (!force.length) continue; const defs = afGround(a, T, 'A'), relief = besieged.some((f) => nbrs(DA, f).includes(T));
        if (defs.length) { if (!a.bOff || a.bsup < 1) continue; force.sort((x, y) => afVal(y[0], 'a', { desert }) - afVal(x[0], 'a', { desert })); force.length = Math.min(force.length, Math.floor(a.bsup)); }
        if (!defs.length) { const cuts = (() => { const s0 = afSupplied(a, DA, 'A'); a.ctrl[T] = 'B'; const s1 = afSupplied(a, DA, 'A'); a.ctrl[T] = 'A'; let k = 0; for (const x in a.units) if (a.ctrl[x] === 'A' && s0.has(x) && !s1.has(x)) k += afGround(a, x, 'A').length; return k; })();
          const sc = cuts * 3 + (relief ? 4 : 0) + (F(T).includes('desert') ? 0 : 1); if (sc >= 1 && (!best || 50 + sc > best.sc)) best = { T, force: force.slice(0, cuts || relief ? 2 : 1), sc: 50 + sc, empty: true, cuts }; continue; }
        const b0 = { desert, fort: false }, air = afAir(s, DA, T, 'B').length ? 3 : 0, attP = force.reduce((x, [u]) => x + afVal(u, 'a', b0), 0) + air, defP = str(T, 'A', 'd');
        if (attP >= 2 && attP >= (relief ? 1.2 : AF_CAUTION) * defP) { const sc = attP / Math.max(0.5, defP) + (relief ? 2 : 0); if (!best || sc > best.sc) best = { T, force, sc }; }
      }
      if (!best) break; const T = best.T, n0 = best.force.length;
      const att = best.force.map(([u, from]) => { a.units[from].splice(a.units[from].indexOf(u), 1); u.from = from; u.acted = true; return u; });
      if (best.empty) { a.lost.A += a.units[T].length; a.units[T] = []; a.ctrl[T] = 'B'; for (const u of att) { delete u.from; a.units[T].push(u); } log.push({ k: 'bad', text: 'British columns occupy undefended ' + T + (best.cuts ? ', cutting off ' + best.cuts + ' of your pieces' : '') + '.' }); continue; }
      a.bsup -= att.length;
      const b = afStartBattle(s, DA, T, att, 'B'), before = b.def.reduce((x, u) => x + u.steps, 0); b.air = afAir(s, DA, T, 'B').slice(0, 1);
      while (!b.over && b.round < 3) { afRound(s, b); if (!b.over && b.att.filter((u) => u.steps > 0).reduce((x, u) => x + afVal(u, 'a', b), 0) < b.def.reduce((x, u) => x + afVal(u, 'd', b), 0)) break; }
      const lostSteps = before - afGround(a, T, 'A').reduce((x, u) => x + u.steps, 0) - 0, dead = att.filter((u) => u.steps <= 0).length, fled = b.fled || 0;
      afEndBattle(s, b);
      log.push(b.result === 'won' ? { k: 'bad', text: 'The British take ' + T + ' with ' + n0 + ' division' + (n0 > 1 ? 's' : '') + '.' + (fled ? ' ' + fled + ' of your mobile pieces got away.' : '') }
        : { k: 'good', text: 'A British attack on ' + T + ' with ' + n0 + ' division' + (n0 > 1 ? 's' : '') + ' is beaten off' + (dead ? ': ' + dead + ' destroyed' : '') + '.' });
    }
    // the reserves come up the road to the front, towards a besieged fortress first
    { const fr = front().filter((n) => !F(n).includes('fort') && reachB.has(n)); if (fr.length) { // a line, not a heap: each piece goes to the thinnest part of the front it can reach
        const cnt = {}, dGs = {}, dOf = (t) => dGs[t] || (dGs[t] = bfs(DA, t, (x) => a.ctrl[x] === 'B')); fr.forEach((n) => (cnt[n] = afGround(a, n, 'B').length)); let up = 0; const went = {};
        const axNear = (n) => { const d = bfs(DA, n); return Object.keys(a.ctrl).some((x) => a.ctrl[x] === 'A' && d[x] <= 2 && afGround(a, x, 'A').length); };
        const pri = (t) => cnt[t] - (F(t).includes('desert') ? 0 : 0.5) - (besieged.some((f) => nbrs(DA, f).includes(t)) ? 0.25 : 0);
        for (const n in a.units) { if (a.ctrl[n] !== 'B' || F(n).includes('fort')) continue; const onFront = fr.includes(n), us = afGround(a, n, 'B').filter((u) => !u.acted), keep = onFront ? 0 : F(n).includes('obj') ? (axNear(n) ? us.length : 1) : n === 'El Alamein' && us.length ? 1 : 0;
          for (const u of us.slice(0, Math.max(0, us.length - keep))) { const opts = fr.filter((t) => t !== n && dOf(t)[n] !== undefined && (!F(t).includes('desert') || mobile(u)) && (!onFront || cnt[t] + 2 <= cnt[n])).sort((x, y) => pri(x) - pri(y) || dOf(x)[n] - dOf(y)[n]); const goal = opts[0]; if (!goal) continue;
            const dG = dOf(goal); let at = n, steps = TYPES[u.type].m; while (steps-- > 0 && at !== goal) { const nx = nbrs(DA, at).find((x) => a.ctrl[x] === 'B' && dG[x] === dG[at] - 1 && (!F(x).includes('desert') || mobile(u))); if (!nx) break; at = nx; }
            if (at !== n) { a.units[n].splice(a.units[n].indexOf(u), 1); a.units[at].push(u); u.acted = true; up++; if (onFront) cnt[n]--; if (at === goal) cnt[goal]++; else cnt[goal] += 0.5; went[goal] = 1; } } }
        if (up) log.push({ k: 'sov', text: up + ' British division' + (up > 1 ? 's move' : ' moves') + ' up towards ' + Object.keys(went).join(' and ') + '.' }); } }
    giveUp('B');
    { const sup = afSupplied(a, DA, 'A'); for (const n in a.units) if (a.ctrl[n] === 'A') for (const u of a.units[n]) if (TYPES[u.type].side === 'A') { if (sup.has(n)) { delete u.oos; delete u.cutT; } else u.oos = true; } }
    if (a.malta >= 0) { const was = afMalta(s); if (a.sicily.length) a.malta = Math.max(0, was - a.sicily.length); else a.malta = Math.min(3, a.malta + MALTA_RISE); const now = afMalta(s);
      if (now !== was) log.push({ k: now < was ? 'good' : 'bad', text: now < was ? 'Your aircraft in Sicily pound Malta: it is now ' + MALTA_WORD[now] + '.' : 'Left alone, Malta recovers: it is now ' + MALTA_WORD[now] + '.' }); }
    afMark(s, DA);
    if (!log.length) log.push({ k: 'info', text: 'The desert front is quiet.' });
    return log;
  }
  function afNewTurn(s, DA) {
    const a = afNorm(s), out = [];
    for (const n in a.units) for (const u of a.units[n]) { u.mp = TYPES[u.type].m; delete u.exploit; delete u.used; delete u.from; delete u.acted; }
    for (const u of a.sicily) u.mp = 1;
    a.battles = {}; a.phase = 'move1';
    if (a.ctrl[a.port] !== 'A') a.port = afPorts(s)[0] || a.port;
    const c = afConvoy(s, DA); a.last = c;
    if (c.held) { a.sup = Math.min(SUP_MAX, Math.round((a.sup + c.front) * 10) / 10); out.push('convoy to ' + c.port + ': ' + c.sent + ' sent, ' + Math.round(c.landed * 10) / 10 + ' landed, ' + c.front + ' reach the front'); }
    else out.push('no port in Africa: nothing can be landed');
    if (a.ctrl.Tripoli === 'A') for (const [type, k] of AF_ARRIVE.A[s.turn] || []) { if (type === 'I_inf' && s.turn === 30 && a.herk === 'lost') continue; for (let i = 0; i < k; i++) a.units.Tripoli.push(mkUnit(s, type)); out.push(k + ' ' + TYPES[type].n.toLowerCase() + ' at Tripoli'); }
    if (a.pool && a.pool.length && s.turn % REBUILD === 0 && c.held) { // one rebuilt formation sails with the convoy, and may be sunk on the way
      if (rng() < c.sink) out.push('replacements for Africa lost at sea off Malta'); else { const type = a.pool.shift(); a.units[c.port].push(mkUnit(s, type)); out.push('rebuilt ' + TYPES[type].n.toLowerCase() + ' lands at ' + c.port); } }
    afMark(s, DA);
    { const sup = afSupplied(a, DA, 'A'), nat = s.turn % 2 ? 'I' : 'G'; let done = false; if (a.sup >= 1) for (const n in a.units) { if (done || !sup.has(n)) continue; const u = a.units[n].find((x) => TYPES[x.type].side === 'A' && TYPES[x.type].nat === nat && !TYPES[x.type].air && x.steps < TYPES[x.type].steps); if (u) { u.steps++; a.sup -= 1; done = true; out.push('a damaged piece in Africa brought back to strength'); } } }
    return out;
  }
  function mkUnit(s, type, frozen) {
    const T = TYPES[type];
    const u = { id: s.uid++, type, steps: T.steps, mp: T.m, frozen: !!frozen };
    if (HEAVY && type === 'S_mech' && rng() < (s.turn < 9 ? 0.15 : s.turn < 15 ? 0.4 : 0.6)) u.hvy = true; // T-34 and KV: few in June, most of the tank park by 1942
    return u;
  }
  const info = (D) => { if (!D._by) { D._by = {}; D.T.forEach((t) => (D._by[t.n] = t)); } return D._by; };
  const terr = (D, n) => info(D)[n];
  const nbrs = (D, n) => D.adj[n].filter((x) => info(D)[x].o !== 'X');
  const sideOf = (u) => TYPES[u.type].side;
  const ground = (us) => us.filter((u) => u.steps > 0 && !TYPES[u.type].air);
  const enemyUnits = (s, n, side) => s.units[n].filter((u) => sideOf(u) !== side && u.steps > 0);

  function val(s, u, mode) {
    const T = TYPES[u.type];
    let v = T[mode];
    if (!T.air && u.steps < T.steps) v -= 1;
    if (u.hvy && mode === 'd') v += 1;
    if (u.oos && !(OOS_DEF_CUT && T.side === 'A' && mode === 'd' && !u.cut)) v -= 1; // short rations blunt an attack; they weaken a defence only when the piece is truly cut off
    else if (u.strained && mode === 'a') v -= 1; // beyond comfortable reach of the railhead
    if (T.side === 'S' && s.turn === 1) v -= 1; // surprise
    if (T.side === 'S' && mode === 'd' && !T.armor && s.turn >= SOV_DEF_FROM && !u.oos) v += 1; // a Red Army that has learned to dig in
    if (MUD_ATT && T.side === 'A' && mode === 'a' && weather(s.turn) === 'mud') v -= 1;
    if (SOV_SKILL && T.side === 'S' && mode === 'a') { if (T.armor && s.turn >= 9 && !(T34_LATE && weather(s.turn) === 'winter' && s.turn < 21)) v += 1; if (WINTER_ATT && weather(s.turn) === 'winter' && s.turn >= 13) v += 1; } // T-34 brigades from October; the winter counteroffensive
    if (mode === 'a' && T.side === 'A' && T.nat !== 'F' && weather(s.turn) === 'winter' && s.turn <= WINTER_KIT) v -= 1; // not equipped for the cold in the first winter
    if (G_DEF && mode === 'd' && T.nat === 'G' && !T.air && !T.sec && s.turn >= 13 && !u.cut) v += 1; // from the first winter the Germans fight from fortified villages and towns
    return Math.max(0, v);
  }

  // why a unit cannot make this move, or null if it can
  function blocked(s, D, u, from, to) {
    const T = TYPES[u.type];
    if (!nbrs(D, from).includes(to)) return 'Not adjacent';
    if (u.frozen) return 'This front opens on turn 2';
    if (s.phase === 'move2' && !u.exploit) return 'Only panzers that won a battle can exploit';
    if (u.mp <= 0) return 'No movement left';
    if (u.march && u.mp < 2 && s.ctrl[to] !== 'A') return 'A second march must stay on ground you hold';
    if (T.nat === 'F' && !FIN_OK.includes(to)) return 'Finnish units stop at their old border';
    if (T.armor && info(D)[to].f.includes('marsh')) return 'Armor cannot enter the marshes';
    if (T.armor && info(D)[to].f.includes('mtn') && s.ctrl[to] !== 'A') return 'Armor cannot fight its way into the mountains';
    if (!T.air && passShut(s, from, to)) return 'The passes are snowed in until May';
    if (u.railed === s.turn) return 'Just arrived by rail';
    if (T.sec && s.ctrl[to] !== 'A') return 'Security troops do not attack';
    if (T.sec && nbrs(D, to).some((x) => s.ctrl[x] === 'S' && ground(s.units[x]).length)) return 'Security troops stay out of the front line';
    if (T.air && s.ctrl[to] !== 'A') return 'Air units only rebase to friendly territory';
    if (fuelCost(u) > fuelAt(s, from)) return depotOf(from) ? 'No fuel at the ' + LINES[depotOf(from)].name + ' depot' : 'Not enough fuel';
    if (FRONT && !T.air && s.battles[to] && s.battles[to].length >= FRONT) return 'No room: only ' + FRONT + ' pieces can attack one territory';
    if (OOS_NOATT && !T.air && u.oos && s.ctrl[to] !== 'A' && enemyUnits(s, to, 'A').length) return 'Out of supply: cannot attack';
    return null;
  }
  // fuel per territory entered: armor and aircraft only, doubled when the unit has outrun its supply
  // beyond the 1941 border armor and aircraft draw on the fuel depot at their line's railhead; on Axis soil, straight from the Reich's stock
  const depotOf = (n) => (OIL && ZONE[n]) || null;
  const fuelAt = (s, n) => { const k = depotOf(n); return k ? (s.depot && s.depot[k]) || 0 : s.fuel; };
  function burn(s, n, c) { const k = depotOf(n); if (k) s.depot[k] = Math.max(0, (s.depot[k] || 0) - c); else s.fuel = Math.max(0, s.fuel - c); }
  function fuelCost(u) { const T = TYPES[u.type]; return T.armor || T.air ? (u.oos || u.strained ? 2 : 1) : 0; }
  function movable(s, D, from) {
    return s.units[from].filter((u) => sideOf(u) === 'A' && u.steps > 0 && nbrs(D, from).some((to) => !blocked(s, D, u, from, to)));
  }
  function move(s, D, from, to, ids) {
    const moved = [];
    for (const u of s.units[from].slice()) {
      if (!ids.includes(u.id) || blocked(s, D, u, from, to)) continue;
      s.units[from].splice(s.units[from].indexOf(u), 1);
      burn(s, from, fuelCost(u)); u.moved = true; u.active = true;
      if (!LUNGE && TYPES[u.type].nat !== 'F' && !(['fresh', 'active'].includes(lootState(s, D, to)) && !TYPES[u.type].armor && !TYPES[u.type].air)) { const f = forecast(s, D, to); if (f === 'out') { u.oos = true; delete u.strained; } else if (f === 'strained' && !u.oos) u.strained = true; if (LEASH && f !== 'full' && TYPES[u.type].armor) u.leashed = true; } if (TYPES[u.type].armor) u.wear = (u.wear || 0) + (s.phase === 'move2' ? 2 : 1);
      if (u.leashed) { u.mp = Math.min(u.mp, 1); delete u.leashed; }
      if (s.ctrl[to] === 'A') { u.mp -= 1; if (TYPES[u.type].air) u.rebased = true; s.units[to].push(u); }
      else if (enemyUnits(s, to, 'A').length) { u.mp = 0; u.from = from; (s.battles[to] = s.battles[to] || []).push(u); }
      else { u.mp = u.march ? 0 : u.mp - 1; s.ctrl[to] = 'A'; s.cap[to] = s.turn; if (s.loot[to] === undefined) s.loot[to] = s.turn; s.units[to].push(u); }
      moved.push(u.id);
    }
    return moved;
  }
  // rail transfer: pieces already in the field ride between rail territories you hold. It takes their whole turn, and the lines involved carry that many fewer supply trains next turn
  const railCost = (u) => (TYPES[u.type].armor ? RAIL_PZ : RAIL_COST);
  const canRail = (s, u) => { const T = TYPES[u.type]; return sideOf(u) === 'A' && !T.air && T.nat !== 'F' && u.steps > 0 && !u.moved && !u.oos && !u.frozen && u.mp > 0; };
  function railDests(s, D, from, ids) {
    const out = {}; if (s.phase !== 'move1' || s.ctrl[from] !== 'A' || !ids.length) return out;
    const us = s.units[from].filter((u) => ids.includes(u.id)); if (us.length !== ids.length || !us.every((u) => canRail(s, u))) return out;
    const sup = supplyInfo(s, D); if (!sup.net.has(from)) return out;
    const lines = linePlan(s, D, sup), cost = us.reduce((a, u) => a + railCost(u), 0), armor = us.some((u) => TYPES[u.type].armor), debt = s.railDebt || {};
    for (const to of sup.net) {
      if (to === from || s.ctrl[to] !== 'A' || info(D)[to].o === 'F' || info(D)[from].o === 'F') continue; // Finland's railways are not joined to the rest
      if (armor && nbrs(D, to).some((x) => s.ctrl[x] === 'S')) continue; // tanks unload in the rear
      if (us.every((u) => TYPES[u.type].sec) && nbrs(D, to).some((x) => s.ctrl[x] === 'S' && ground(s.units[x]).length)) continue; // security troops do not go to the front; in a mixed group they stay behind
      const ks = [...new Set([ZONE[from], ZONE[to]].filter(Boolean))];
      if (ks.some((k) => (debt[k] || 0) + cost > 2 * lines[k].ceiling)) continue; // the line has no more trains to give
      out[to] = { cost, ks };
    }
    return out;
  }
  function railMove(s, D, from, to, ids) {
    const d = railDests(s, D, from, ids)[to]; if (!d) return false;
    const front = nbrs(D, to).some((x) => s.ctrl[x] === 'S' && ground(s.units[x]).length);
    for (const u of s.units[from].filter((x) => ids.includes(x.id) && !(front && TYPES[x.type].sec))) { s.units[from].splice(s.units[from].indexOf(u), 1); s.units[to].push(u); u.moved = true; u.mp = 0; u.railed = s.turn; delete u.strained; }
    s.railDebt = s.railDebt || {}; for (const k of d.ks) s.railDebt[k] = (s.railDebt[k] || 0) + d.cost;
    return true;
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
      for (const u of s.units[n]) if (TYPES[u.type].air && !u.used && !u.recon && !u.rebased && !u.frozen && !u.oos && fuelAt(s, n) >= 1) out.push({ u, base: n });
    }
    return out;
  }
  // how far round a territory you are: the share of its neighbours you hold
  const encircled = (s, D, n) => { const nb = nbrs(D, n); return nb.length ? nb.filter((x) => s.ctrl[x] === 'A').length / nb.length : 0; };
  // how likely a Soviet piece is to stand when attacked: least in the 1941 campaign season, more by 1942, most after Order 227 (28 July 1942)
  const shockChance = (s) => (s.turn <= SHOCK_END ? SHOCK41 : s.turn < ENC_LATE ? SHOCK42 : SHOCK43);
  // of those that do not stand, the share that lay down their arms rather than fall back: all of them if you are right round, few if the way east is open
  const giveUpShare = (s, e) => Math.min(1, (ENC_BASE + (1 - ENC_BASE) * Math.max(0, 2 * e - 1)) * ((s.surr || SURRENDER) / SURRENDER));
  function unstand(s, b, us) { // pieces that will not stand: give up, or fall back to ground the Red Army still holds
    const e = b.nb.filter((x) => s.ctrl[x] === 'A').length / b.nb.length, q = giveUpShare(s, e); let gaveUp = 0, fled = 0;
    let outs = b.nb.filter((x) => s.ctrl[x] === 'S' && !s.battles[x] && !(s._shut && s._shut(b.target, x))); if (!outs.length) outs = b.nb.filter((x) => s.ctrl[x] === 'S' && !(s._shut && s._shut(b.target, x)));
    for (const u of us) {
      outs = outs.filter((x) => !fortFull(s, x)); // a packed fortress takes in no more
      if (!outs.length || rng() < (TYPES[u.type].elite ? q / 2 : q)) { u.steps = 0; gaveUp++; }
      else { const best = Math.min(...outs.map((x) => (b.rank || {})[x] || 0)), far = outs.filter((x) => ((b.rank || {})[x] || 0) <= best + 0.01), to = far[Math.floor(rng() * far.length)]; s.units[b.target].splice(s.units[b.target].indexOf(u), 1); s.units[to].push(u); u.fled = s.turn; fled++; }
    }
    b.def = b.def.filter((u) => s.units[b.target].includes(u));
    s.lost.surr += gaveUp; b.gaveUp = (b.gaveUp || 0) + gaveUp; b.fled = (b.fled || 0) + fled;
    return { gaveUp, fled };
  }
  function startBattle(s, target, D) {
    const b = startBattle0(s, target, D);
    if (D && !b.fort && SHOCK41 + SHOCK42 + SHOCK43 > 0) { // before a shot is fired
      s.shock = s.shock || {}; const key = s.turn + ':' + s.phase;
      if (s.shock[target] !== key) { s.shock[target] = key; const p = shockChance(s), go = ground(b.def).filter((u) => rng() < (TYPES[u.type].elite ? p / 2 : p)); if (go.length) { s._shut = (a, c) => passShut(s, a, c); b.shock = unstand(s, b, go); delete s._shut; } }
    }
    return b;
  }
  function startBattle0(s, target, D) {
    const rank = {}; if (D) for (const x of nbrs(D, target)) rank[x] = encircled(s, D, x);
    return { target, rank, nb: D ? nbrs(D, target) : null, att: s.battles[target], def: enemyUnits(s, target, 'A'), air: [], round: 0, over: false, result: null, attSide: 'A', mtn: !!D && info(D)[target].f.includes('mtn'), river: !!D && info(D)[target].f.includes('river'), fort: !!(FORT && D && info(D)[target].f.includes('fort') && s.ctrl[target] === 'S' && ((s.siege || {})[target] || 0) < 2) };
  }
  function applyHits(units, hits) {
    let taken = 0;
    while (hits > 0) {
      const g = ground(units);
      if (!g.length) break;
      g.sort((x, y) => (TYPES[x.type].sec || 0) - (TYPES[y.type].sec || 0) || TYPES[x.type].a - TYPES[y.type].a || y.steps - x.steps); // security troops are no shield for the line
      g[0].steps--; hits--; taken++;
    }
    return taken;
  }
  function rollRound(s, b) {
    b.round++;
    const bonus = (b.river && b.round === 1 ? 1 : 0) + (b.fort ? FORT : 0) + (b.mtn ? 1 : 0); // river line: +1 in round 1. Fortress city: +1 every round
    const roll = (us, mode) => us.filter((u) => u.steps > 0).map((u) => { const r = d6(), need = val(s, u, mode) + (mode === 'd' && !TYPES[u.type].air ? bonus : 0); return { type: u.type, r, need, hit: r <= need }; });
    // a Soviet mass cannot all get at a small defence: only so many pieces per defender come to grips each round
    const firing = b.attSide === 'S' && S_FRONT && b.backs ? b.att.filter((u) => u.steps > 0).sort((x, y) => val(s, y, 'a') - val(s, x, 'a')).slice(0, Math.max(2, S_FRONT * ground(b.def).length)) : b.att.concat(b.air.map((x) => x.u));
    const aR = roll(firing, 'a'), dR = roll(b.def, 'd');
    const aHits = aR.filter((x) => x.hit).length, dHits = dR.filter((x) => x.hit).length;
    const dLost = applyHits(b.def, aHits), aLost = applyHits(b.att, dHits);
    // a Soviet defence that loses a round may give way: its pieces fall back to ground they still hold, or lay down their arms if you are round them.
    // Fortress cities never give way. Halved after Order 227 (28 July 1942)
    let gaveUp = 0, fled = 0;
    if (G_BACK && b.attSide === 'S' && b.backs && dHits < aHits && ground(b.def).length && rng() < G_BACK) { // a German defence that is losing gives ground rather than die where it stands
      const outs = b.backs.filter((x) => s.ctrl[x] === 'A');
      if (outs.length) { for (const u of ground(b.def)) { const T2 = TYPES[u.type]; const ok = outs.filter((x) => !(T2.nat === 'F' && !FIN_OK.includes(x))); if (!ok.length) continue; s.units[b.target].splice(s.units[b.target].indexOf(u), 1); s.units[ok[Math.floor(rng() * ok.length)]].push(u); b.backSteps = (b.backSteps || 0) + u.steps; fled++; }
        b.def = b.def.filter((u) => s.units[b.target].includes(u)); b.gBack = (b.gBack || 0) + fled; fled = 0; }
    }
    if (BRK && b.attSide !== 'S' && b.nb && !b.fort && aHits > dHits && ground(b.def).length && rng() < BRK * (s.turn >= ENC_LATE ? 0.5 : 1)) {
      const r = unstand(s, b, ground(b.def)); gaveUp = r.gaveUp; fled = r.fled; b.broke = true;
    }
    const found = b.def.concat(b.att).filter((u) => u.hvy && !u.known); found.forEach((u) => (u.known = true)); if (found.length && b.attSide !== 'S') { b.heavy = found.length; if (!s.kvSeen) { s.kvSeen = s.turn; b.heavyFirst = true; } }
    if (!ground(b.def).length || !ground(b.att).length) { b.over = true; b.result = ground(b.att).length ? 'won' : 'lost'; }
    return { aR, dR, aHits, dHits, aLost, dLost, gaveUp, fled };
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
      if (b.attSide === 'A') { s.cap[b.target] = s.turn; if (s.loot[b.target] === undefined) s.loot[b.target] = s.turn; } else delete s.rail[b.target];
      for (const u of b.att.concat(b.def)) u.active = true;
      for (const u of alive) { if (b.attSide === 'A' && (s.phase === 'combat1' || (BLITZ && s.phase === 'combat2' && s.turn === 1 && !s.blitz2)) && TYPES[u.type].armor) u.exploit = true; delete u.from; s.units[b.target].push(u); }
    } else for (const u of alive) { const home = u.from; delete u.from; s.units[home].push(u); }
    for (const x of b.air) { x.u.used = true; burn(s, x.base, 1); }
    delete s.battles[b.target];
    return b.result;
  }
  function displace(s, n, u) { s.units[n].splice(s.units[n].indexOf(u), 1); const side = sideOf(u), home = s._adj && s._adj(n).find((x) => s.ctrl[x] === side); if (TYPES[u.type].air && home) s.units[home].push(u); else s.lost[side]++; }

  function nextPhase(s) {
    if (s.phase === 'move1') s.phase = Object.keys(s.battles).length ? 'combat1' : 'soviet';
    else if (s.phase === 'combat1') {
      let any = false;
      const mud = weather(s.turn) === 'mud';
      for (const n in s.units) for (const u of s.units[n]) { if (sideOf(u) !== 'A') continue; if (mud || u.strained || u.oos) delete u.exploit; u.mp = u.exploit ? 1 : 0; any = any || !!u.exploit; }
      s.phase = any ? 'move2' : 'soviet';
    } else if (s.phase === 'move2') { const fightOn = Object.keys(s.battles).length > 0; if (fightOn) for (const n in s.units) for (const u of s.units[n]) delete u.exploit; s.phase = fightOn ? 'combat2' : 'soviet'; }
    else if (s.phase === 'combat2') { // on the first day's surprise the panzers that break through twice may go on a third time
      let any = false;
      if (BLITZ && s.turn === 1 && !s.blitz2) for (const n in s.units) for (const u of s.units[n]) { if (sideOf(u) !== 'A') continue; if (u.strained || u.oos) delete u.exploit; u.mp = u.exploit ? 1 : 0; any = any || !!u.exploit; }
      if (any) { s.blitz2 = true; s.phase = 'move2'; } else s.phase = 'soviet';
    }
    return s.phase;
  }

  // ---- supply and the Soviet reply ----
  function supplied(s, D, side) {
    const ok = new Set(), q = [];
    for (const t of D.T) if (t.o !== 'X' && (t.f.includes('src') || (FORT && t.f.includes('fort'))) && !(side === 'S' && t.f.includes('fort') && !SEA_FORT.includes(t.n) && ((s.siege || {})[t.n] || 0) >= 3) && (t.o === 'S') === (side === 'S') && s.ctrl[t.n] === side) { ok.add(t.n); q.push(t.n); } // a fortress city feeds its own garrison
    while (q.length) { const t = q.shift(); for (const n of nbrs(D, t)) if (s.ctrl[n] === side && !ok.has(n)) { ok.add(n); q.push(n); } }
    return ok;
  }
  // ---- Axis logistics: rail lines, trains, supply reach, fuel and wear ----
  function supplyInfo(s, D) {
    const net = new Set(), depth = {}, q = [];
    const cut = CUT_SEVERS ? s.cutRail || {} : {}; // a cut now slows a line (see linePlan) instead of closing it
    const drop = {};
    for (const n in HOME) if (s.ctrl[n] === 'A' && s.rail[n]) { net.add(n); depth[n] = 0; drop[n] = 0; q.push(n); }
    while (q.length) { const t = q.shift(); for (const n of nbrs(D, t)) if (s.ctrl[n] === 'A' && s.rail[n] && !cut[n] && !net.has(n)) { net.add(n); depth[n] = depth[t] + 1; drop[n] = drop[t] + dropOf(s, n); q.push(n); } }
    const dist = {}, root = {}, lineOf = {}, q2 = [];
    for (const n of [...net].sort((a, b) => depth[a] - depth[b])) { dist[n] = 0; root[n] = n; lineOf[n] = ZONE[n] || HOME[n] || s.rail[n]; q2.push(n); }
    while (q2.length) { const t = q2.shift(); for (const n of nbrs(D, t)) if (s.ctrl[n] === 'A' && dist[n] === undefined) { dist[n] = dist[t] + 1; root[n] = root[t]; lineOf[n] = ZONE[n] || HOME[n] || lineOf[t]; q2.push(n); } }
    const R = weather(s.turn) === 'mud' ? REACH - 1 : REACH, level = {};
    for (const n in s.ctrl) if (s.ctrl[n] === 'A') { const r = info(D)[n].f.includes('mtn') ? R - 1 : R; level[n] = dist[n] === undefined ? 'out' : dist[n] <= r ? 'full' : dist[n] === r + 1 ? 'strained' : 'out'; } // pack animals: supply reaches one territory less into the mountains
    return { net, depth, drop, dist, root, lineOf, level, range: R };
  }
  // what a territory's supply would be if the Axis took it now
  function forecast(s, D, n, info) {
    info = info || supplyInfo(s, D);
    if (s.ctrl[n] === 'A') return info.level[n];
    let d = Infinity; for (const x of nbrs(D, n)) if (s.ctrl[x] === 'A' && info.dist[x] !== undefined) d = Math.min(d, info.dist[x] + 1);
    const r = terr(D, n).f.includes('mtn') ? info.range - 1 : info.range;
    return d <= r ? 'full' : d === r + 1 ? 'strained' : 'out';
  }
  // how long infantry can live off a newly taken territory: the black-earth south feeds an army, forest and marsh do not, and nothing does outside the growing season
  const RICH = new Set(ZONES.S.concat(['Krasnodar', 'Maikop', 'Stavropol', 'Salsk']).filter((n) => n !== 'Crimea'));
  const POOR = new Set(['Vyborg', 'Petrozavodsk', 'Medvezhyegorsk', 'Belomorsk', 'Vologda', 'Tikhvin', 'Elista', 'Astrakhan']);
  function forageTurns(D, n, turn) {
    const t = info(D)[n]; if (!FORAGE_GEO) return FORAGE_TURNS;
    if (POOR.has(n) || t.f.includes('marsh') || t.f.includes('mtn')) return 0;
    const m = turnDate(turn).getUTCMonth() + 1, season = m >= 6 && m <= 10;
    return RICH.has(n) ? (season ? 3 : 1) : season ? 2 : 0;
  }
  const lootState = (s, D, n) => { if (info(D)[n].o !== 'S') return null; if (s.loot[n] === undefined) return forageTurns(D, n, s.turn) ? 'fresh' : 'barren'; const ft = forageTurns(D, n, s.loot[n]); return !ft ? 'barren' : s.turn - s.loot[n] <= ft ? 'active' : 'spent'; };
  const lootLeft = (s, n, D) => forageTurns(D, n, s.loot[n]) - (s.turn - s.loot[n]) + 1;
  const need = (u) => { const T = TYPES[u.type]; return T.air ? 1 : (T.armor ? 2 : 1) * (u.wasActive === false ? 0.5 : 1); };
  // demand, ceiling and served units for every rail line
  // new infantry may ride forward to a line's railhead instead of marching from home, but a division's trains crowd out that line's supplies for the turn
  function railheads(s, D) { const info = supplyInfo(s, D), out = {}; for (const r in info.depth) { const k = ZONE[r]; if (!k || s.ctrl[r] !== 'A') continue; if (!out[k] || info.depth[r] > info.depth[out[k]]) out[k] = r; } return out; }
  const freshInf = (s) => { const out = []; for (const n in s.units) for (const u of s.units[n]) if (u.fresh === s.turn && s.ctrl[n] === 'A') out.push({ u, n }); return out; };
  function detrain(s, D, k) {
    if (s.phase !== 'logistics') return null; const h = railheads(s, D)[k], f = freshInf(s)[0]; if (!h || !f) return null;
    s.units[f.n] = s.units[f.n].filter((x) => x !== f.u); s.units[h].push(f.u); delete f.u.fresh;
    s.railUsed = s.railUsed || {}; s.railUsed[k] = (s.railUsed[k] || 0) + RAIL_COST; s.alloc = defaultAlloc(s, linePlan(s, D)); return h;
  }
  const cutsOn = (s, k) => ZONES[k].filter((n) => s.cutRail && s.cutRail[n] && s.ctrl[n] === 'A').length;
  function linePlan(s, D, info) {
    info = info || supplyInfo(s, D);
    const lines = {}; for (const k in LINES) lines[k] = { id: k, name: LINES[k].name, pool: !!LINES[k].pool, demand: 0, depth: 0, head: null, units: [] };
    for (const n in s.units) {
      if (s.ctrl[n] !== 'A' || info.dist[n] === undefined || info.level[n] === 'out') continue;
      const L = lines[info.lineOf[n]], forage = lootState(s, D, n) === 'active';
      for (const u of s.units[n]) {
        if (sideOf(u) !== 'A') continue; const T = TYPES[u.type];
        if (forage && !T.armor && !T.air) continue; // living off the land
        if (T.nat === 'F') continue; // the Finns stay close to home and supply themselves
        if (terr(D, n).o !== 'S') continue; // logistics only matters beyond the June 1941 Soviet border
        L.units.push({ u, n, far: info.depth[info.root[n]] + info.dist[n], need: need(u) }); L.demand += need(u);
        if (info.depth[info.root[n]] >= L.depth) { L.depth = info.depth[info.root[n]]; L.head = info.root[n]; }
        L.drop = Math.max(L.drop || 0, info.drop[info.root[n]] || 0);
      }
    }
    for (const k in lines) { const L = lines[k]; L.demand = Math.ceil(L.demand); L.ceiling = Math.max(0, Math.max(LINES[k].min || LINE_MIN, (LINES[k].base || LINE_BASE) + ((s.todt && s.todt.lineBonus[k]) || 0) - (L.drop || 0)) - ((s.railUsed && s.railUsed[k]) || 0)); if (LINE_AGE && weather(s.turn) === 'winter') L.ceiling = Math.max(LINES[k].min || LINE_MIN, Math.round(L.ceiling * LINE_WINTER)); if (!CUT_SEVERS) { L.cuts = cutsOn(s, k); L.cutLoss = Math.min(CUT_TRAINS * L.cuts, Math.floor(L.ceiling / 2)); L.ceiling -= L.cutLoss; } L.units.sort((a, b) => a.far - b.far); }
    return lines;
  }
  // even provision per piece on every line until a ceiling forces otherwise; a priority line is filled first
  function defaultAlloc(s, lines) {
    const al = {}, cap = {}; let pool = poolNow(s);
    for (const k in lines) { const L = lines[k]; cap[k] = Math.min(L.ceiling, L.demand); al[k] = L.pool ? 0 : cap[k]; }
    if (s.prio && lines[s.prio]) { al[s.prio] = Math.min(cap[s.prio], pool); pool -= al[s.prio]; }
    while (pool > 0) {
      let best = null, br = Infinity;
      for (const k in lines) { if (!lines[k].pool || al[k] >= cap[k]) continue; const r = al[k] / lines[k].demand; if (r < br) { br = r; best = k; } }
      if (!best) break; al[best]++; pool--;
    }
    return al;
  }
  // status of every Axis unit under a given train allocation
  function supplyStatus(s, D, alloc, info, lines) {
    info = info || supplyInfo(s, D); lines = lines || linePlan(s, D, info); alloc = alloc || defaultAlloc(s, lines);
    const st = {}, short = {};
    for (const n in s.units) for (const u of s.units[n]) if (sideOf(u) === 'A') {
      const T = TYPES[u.type]; let lvl = s.ctrl[n] === 'A' ? info.level[n] : 'out';
      if (lvl !== 'full' && !T.armor && !T.air && lootState(s, D, n) === 'active') lvl = 'full';
      if (T.nat === 'F' || (s.ctrl[n] === 'A' && terr(D, n).o !== 'S')) lvl = 'full';
      st[u.id] = lvl;
    }
    // trains first, then the line's stockpile; whatever a line cannot use is banked at its railhead for later
    const stock = s.stock || {}, use = {}, gain = {};
    let free = poolNow(s) - Object.keys(lines).reduce((a, k) => a + (alloc[k] || 0), 0);
    for (const k of [s.prio].concat(Object.keys(lines)).filter((k, i, a) => k && lines[k] && a.indexOf(k) === i)) {
      let b = alloc[k] || 0, left = stock[k] || 0; short[k] = 0; use[k] = 0;
      for (const x of lines[k].units) {
        if (b >= x.need) b -= x.need;
        else if (b + left >= x.need) { const d = x.need - b; left -= d; use[k] += d; b = 0; }
        else { short[k]++; if (st[x.u.id] === 'full') st[x.u.id] = 'strained'; }
      }
      const extra = Math.max(0, Math.min(free, lines[k].ceiling - (alloc[k] || 0))); free -= extra; // unassigned trains fill spare capacity
      gain[k] = lines[k].units.length ? Math.max(0, Math.min(STOCK_CAP - left, STOCK_RATE, Math.floor(b + extra))) : 0; // only a line with troops beyond the border builds a forward dump, a few trains a turn
    }
    return { st, short, use, gain };
  }
  function setAlloc(s, D, k, delta) {
    const lines = linePlan(s, D), al = s.alloc || defaultAlloc(s, lines); if (!lines[k] || !lines[k].pool) return al;
    const used = Object.keys(lines).filter((x) => lines[x].pool).reduce((a, x) => a + al[x], 0);
    const v = al[k] + delta; if (v < 0 || v > lines[k].ceiling || (delta > 0 && used + delta > poolNow(s))) return al;
    al[k] = v; s.alloc = al; return al;
  }
  function setPriority(s, D, k) { s.prio = k || null; s.alloc = defaultAlloc(s, linePlan(s, D)); }
  // the player signs off the plan: statuses are fixed for the turn
  function signOff(s, D) {
    const info = supplyInfo(s, D), lines = linePlan(s, D, info), res = supplyStatus(s, D, s.alloc || defaultAlloc(s, lines), info, lines), mud = weather(s.turn) === 'mud';
    for (const n in s.units) for (const u of s.units[n]) if (sideOf(u) === 'A') {
      const was = u.strained || u.oos; delete u.oos; delete u.strained; if (info.dist[n] === undefined && !HOME[n] && info.dist) u.cut = true; else delete u.cut;
      if (res.st[u.id] === 'out' || (ESCALATE && res.st[u.id] === 'strained' && was && u.short >= ESCALATE)) u.oos = true; else if (res.st[u.id] === 'strained') u.strained = true;
      u.short = res.st[u.id] === 'full' ? 0 : (u.short || 0) + 1; // turns in a row without full supply
      const T = TYPES[u.type]; u.mp = (mud || u.oos || (LEASH && u.strained)) && T.armor ? 1 : T.m;
      // infantry behind the front marches two territories a fortnight; the second must be ground you already hold
      if (MARCH && T.side === 'A' && T.m === 1 && !T.sec && !T.air && T.nat !== 'F' && !u.oos && !u.frozen && !mud) { u.mp = 2; u.march = true; }
    }
    s.stock = s.stock || {}; for (const k in res.gain) s.stock[k] = Math.max(0, (s.stock[k] || 0) - res.use[k] + res.gain[k]);
    s.phase = 'move1'; return res;
  }
  // track is regauged behind the advance: up to two territories a turn along each line, one turn after capture
  function autoConvert(s, D) {
    let done = 0; if (s.todt && s.turn <= s.todt.noConv) return 0; // the railway troops are building depots
    for (let pass = 0; pass < CONV; pass++) {
      const net = supplyInfo(s, D).net, add = [];
      for (const n in s.ctrl) { if (s.ctrl[n] !== 'A' || s.rail[n] || !(s.cap[n] < s.turn)) continue; const from = nbrs(D, n).filter((x) => net.has(x)); if (from.length) add.push([n, s.rail[from[0]]]); }
      for (const [n, line] of add) { s.rail[n] = line; done++; }
    }
    return done;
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
    s._adj = (n) => nbrs(D, n);
    if (OIL) { const was = sovDry(s);
      if (s.ctrl.Baku !== 'S') s.bakuLost = s.bakuLost || s.turn; else delete s.bakuLost;
      if (s.ctrl.Stalingrad === 'A' && s.ctrl.Astrakhan === 'A') s.volgaCut = s.volgaCut || s.turn; else delete s.volgaCut;
      const now = sovDry(s); if (now > was) log.push({ k: 'sov', text: now === 2 ? 'A year without Baku: Soviet fuel stocks are gone. No new mechanized pieces will form.' : 'Soviet fuel is running short' + (s.bakuLost ? ' without Baku' : ' with the Volga closed to Baku\u2019s oil') + ': new mechanized pieces form at half the rate.' }); }
    s.siege = s.siege || {}; for (const t of D.T) if (t.f.includes('fort') && !SEA_FORT.includes(t.n)) s.siege[t.n] = s.ctrl[t.n] === 'S' && nbrs(D, t.n).every((x) => s.ctrl[x] === 'A') ? (s.siege[t.n] || 0) + 1 : 0; // turns fully encircled
    for (const n in s.siege) { const k = s.siege[n]; if (!k || s.ctrl[n] !== 'S') continue; const left = nbrs(D, n).filter((x) => s.ctrl[x] !== 'A'); // say so: a fortress city is not cut off like a field army
      log.push({ k: 'good', text: n + ' is encircled (fortnight ' + k + '). A fortress city feeds its own garrison for a time: ' + (k < 2 ? 'after 2 fortnights it loses its fortress bonus, and after 3 its garrison is cut off and begins to surrender.' : k < 3 ? 'its fortress bonus is gone, and after one more fortnight its garrison is cut off and begins to surrender.' : 'its stores are gone and the garrison is cut off.') }); }
    for (const n in s.units) for (const u of s.units[n]) delete u.acted;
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
      for (const u of us) { u.oos = true; if (u.late || rng() < (TYPES[u.type].elite ? (s.surr || SURRENDER) / 2 : s.surr || SURRENDER)) { s.units[n].splice(s.units[n].indexOf(u), 1); gone++; } else u.late = true; }
      if (gone) { s.lost.S += gone; s.lost.surr += gone; log.push({ k: 'good', text: gone + ' of ' + us.length + (us.length === 1 ? ' piece surrenders at ' : ' pieces surrender at ') + n + '.' }); }
      else if (us.length) log.push({ k: 'info', text: us.length + ' pieces hold out at ' + n + '.' });
    }
    if (!log.length) log.push({ k: 'info', text: 'No Soviet forces are cut off.' });
    sovietMilitia(s, D, log); sovietReinforce(s, D, log); sovietReserve(s, D, log); sovietGarrison(s, D, log); sovietConcentrate(s, D, log); sovietAttacks(s, D, log); sovietRedeploy(s, D, log);
    partisans(s, D, log);
    const v3 = ['Moscow', 'Leningrad', 'Rostov'].every((n) => s.ctrl[n] === 'A'); s.vicHold = v3 ? (s.vicHold || 0) + 1 : 0;
    delete s._adj;
    return log;
  }

  // ---- Soviet AI ----
  function bfs(D, start, pass) { const d = { [start]: 0 }, q = [start]; while (q.length) { const t = q.shift(); for (const x of nbrs(D, t)) if (d[x] === undefined && (!pass || pass(x))) { d[x] = d[t] + 1; q.push(x); } } return d; }
  function frontDist(s, D) { const d = {}, q = []; for (const n in s.ctrl) if (s.ctrl[n] === 'A') { d[n] = 0; q.push(n); } while (q.length) { const t = q.shift(); for (const x of nbrs(D, t)) if (d[x] === undefined) { d[x] = d[t] + 1; q.push(x); } } return d; }
  const isObj = (D, n) => info(D)[n].f.includes('obj');
  // new armies form one line back from the front, weighted toward the objectives still in Soviet hands
  function sovietReinforce(s, D, log) {
    const arr = sovArrivals(s.turn).filter((t) => !(t === 'S_mech' && (sovDry(s) === 2 || (sovDry(s) === 1 && s.turn % 4)))); if (!arr.length) return;
    const sup = supplied(s, D, 'S'), fd = frontDist(s, D);
    let cand = Object.keys(s.ctrl).filter((n) => s.ctrl[n] === 'S' && sup.has(n) && fd[n] >= 2);
    if (!cand.length) cand = Object.keys(s.ctrl).filter((n) => s.ctrl[n] === 'S' && sup.has(n));
    if (!cand.length) { // every source has fallen: the new armies form beyond the map and come back for the eastern edge
      if (!DEPTH) return; s.reserve = s.reserve || []; for (const type of arr) { const u = mkUnit(s, type); u.acted = true; s.reserve.push(u); }
      log.push({ k: 'sov', text: arr.length + ' new Soviet pieces are forming beyond the Volga.', fog: true }); return;
    }
    const objs = Object.keys(OBJ_W).map((o) => [OBJ_W[o] * (s.ctrl[o] === 'S' ? 1 : 0.6), bfs(D, o)]); // lost cities still pull armies toward them
    for (const t of D.T) if (t.f.includes('fort') && s.ctrl[t.n] === 'S' && sup.has(t.n) && fd[t.n] <= 3 && !cand.includes(t.n)) cand.push(t.n);
    cand = cand.filter((n) => nbrs(D, n).some((x) => s.ctrl[x] === 'S') && !fortFull(s, n)); // nothing new reaches a city you have ringed
    if (!cand.length) return;
    const fortNeed = (n) => (info(D)[n].f.includes('fort') && fd[n] <= 3 ? Math.max(0, (SMALL_FORT.includes(n) ? FORT_CAP : FORT_KEEP + 4) - s.units[n].length) : 0);
    const stageD = stavkaOn(s) ? (s.opsPlan || []).filter((o) => s.ctrl[o.F] === 'S').map((o) => bfs(D, o.F, (x) => s.ctrl[x] === 'S')) : [];
    const placed = {};
    for (const type of arr) {
      let best = SCRIPT && SCRIPT.place ? SCRIPT.place(s, cand.filter((n) => !fortFull(s, n)), type) : null, bs = -Infinity;
      if (!best) for (const n of cand) {
        if (fortFull(s, n)) continue;
        let sc = (fd[n] === 2 ? 1.5 : fd[n] === 3 ? 0.7 : 0) - 0.5 * s.units[n].length + (fortNeed(n) ? 6 + 0.5 * s.units[n].length : 0);
        for (const [w, d] of objs) sc += w / (1 + (d[n] === undefined ? 9 : d[n]));
        for (const d of stageD) if (d[n] !== undefined) sc += 3 / (1 + d[n]);
        if (sc > bs) { bs = sc; best = n; }
      }
      const u = mkUnit(s, type); u.acted = true; if (!best) { (s.reserve = s.reserve || []).push(u); continue; } s.units[best].push(u); placed[best] = (placed[best] || 0) + 1;
    }
    const where = Object.keys(placed).sort((a, b) => placed[b] - placed[a]);
    log.push({ k: 'sov', text: arr.length + ' new Soviet pieces mobilized: ' + where.slice(0, 4).map((n) => placed[n] + ' at ' + n).join(', ') + (where.length > 4 ? ' and elsewhere' : '') + '.', fog: true });
  }
  const FOREST = ['Pinsk Marshes', 'Minsk', 'Bobruisk', 'Baranovichi', 'Polotsk', 'Vitebsk', 'Mogilev', 'Gomel', 'Roslavl', 'Bryansk', 'Velikiye Luki', 'Demyansk', 'Novgorod', 'Luga'];
  // partisans cut the rail in captured territory left without a garrison; light in 1941, heavier from 1942 and under a brutal occupation
  const PART = [tn('PART41', 0.02), tn('PART42A', 0.05), tn('PART42B', 0.12)], PART_STEPPE = tn('PART_STEPPE', 0.01);
  function partisanChance(s, D, n) {
    if (!PARTISANS || s.ctrl[n] !== 'A' || info(D)[n].o !== 'S' || !s.rail[n] || ground(s.units[n]).length) return 0;
    // partisans were a forest war: Belorussia, Bryansk and the north. Almost nothing in 1941, little until the summer of 1942, and next to none on the open steppe of the south
    const harsh = s.todt && s.todt.pow.seen > 0, k = ZONE[n]; // the occupation's treatment of prisoners and civilians feeds the partisans
    let p = s.turn < 15 ? PART[0] : s.turn < 26 ? PART[1] : PART[2];
    if (!FOREST.includes(n)) p = k === 'S' || k === 'K' ? (s.turn < 26 ? 0 : PART_STEPPE) : p / 3;
    if (harsh) p *= 1.5;
    if (nbrs(D, n).some((x) => s.ctrl[x] === 'A' && s.units[x].some((u) => TYPES[u.type].sec))) p *= SEC_ADJ; // security troops next door patrol this track too
    return Math.min(0.35, p * PARTISANS);
  }
  function partisans(s, D, log) {
    s.cutRail = {}; const hit = [];
    for (const n in s.ctrl) if (rng() < partisanChance(s, D, n)) { s.cutRail[n] = true; hit.push(n); }
    if (hit.length) log.push({ k: 'bad', text: 'Partisans cut the railway at ' + hit.join(', ') + '. ' + (CUT_SEVERS ? 'No trains pass there this turn.' : 'Each cut costs that line ' + CUT_TRAINS + ' trains this turn, up to half of what it carries. A ground piece in a territory keeps its track safe.') });
  }
  const EDGE = ['Belomorsk', 'Vologda', 'Gorky', 'Kuibyshev', 'Saratov', 'Astrakhan', 'Baku'];
  // the reserve beyond the map re-enters through any eastern edge territory, by force if it must
  function sovietReserve(s, D, log) {
    if (!DEPTH || !s.reserve || !s.reserve.length) return;
    const open = EDGE.filter((n) => s.ctrl[n] === 'S');
    if (open.length) { s.reserve.forEach((u, i) => s.units[open[i % open.length]].push(u)); log.push({ k: 'sov', text: s.reserve.length + ' Soviet pieces return from beyond the Volga at ' + open.slice(0, 3).join(', ') + '.', fog: true }); s.reserve = []; return; }
    const target = EDGE.slice().sort((a, b) => ground(s.units[a]).reduce((x, u) => x + val(s, u, 'd'), 0) - ground(s.units[b]).reduce((x, u) => x + val(s, u, 'd'), 0))[0];
    const att = s.reserve.slice(), defs = ground(s.units[target]);
    if (att.reduce((a, u) => a + val(s, u, 'a'), 0) < defs.reduce((a, u) => a + val(s, u, 'd'), 0)) return; // keep massing
    s.units.__res = []; s.ctrl.__res = 'S'; att.forEach((u) => (u.from = '__res'));
    const b = { target, att, def: s.units[target].filter((u) => sideOf(u) === 'A'), air: [], round: 0, attSide: 'S', river: false };
    while (!b.over && b.round < 4 && ground(b.def).length) rollRound(s, b);
    if (!ground(b.def).length && ground(att).length) b.result = 'won'; else b.result = 'lost';
    endBattle(s, b);
    s.reserve = s.units.__res; delete s.units.__res; delete s.ctrl.__res;
    log.push(b.result === 'won' ? { k: 'bad', text: 'A Soviet army from beyond the Volga retakes ' + target + '.' } : { k: 'good', text: 'A Soviet attack from beyond the Volga on ' + target + ' is thrown back.' });
  }
  // threatened fortress cities raise workers' militia
  function sovietMilitia(s, D, log) {
    if (!MILITIA) return; const fd = frontDist(s, D); s.militia = s.militia || {};
    for (const t of D.T) { if (!t.f.includes('fort') || s.ctrl[t.n] !== 'S' || fd[t.n] > 2 || fortFull(s, t.n)) continue; const had = s.militia[t.n] || 0; if (had >= MILITIA) continue;
      const n = had === 0 ? 2 : 1; for (let i = 0; i < n; i++) { const u = mkUnit(s, 'S_rifle'); u.acted = true; s.units[t.n].push(u); } s.militia[t.n] = had + n;
      log.push({ k: 'sov', text: t.n + ' raises ' + n + ' piece' + (n > 1 ? 's' : '') + ' of workers\u2019 militia.', fog: true }); }
  }
  // ---- Stavka: from the first winter the Red Army chooses its battles, masses for them, and looks after the cities that matter ----
  const STAVKA = tn('STAVKA', 12), OPS = tn('OPS', 3), STAGE_CAP = tn('STAGE_CAP', 10), ATT_TOL = tn('ATT_TOL', 2.5), TAKE_MIN = tn('TAKE_MIN', 0.35), S_RAIL = tn('S_RAIL', 3), FORT_WANT = tn('FORT_WANT', 8);
  const stavkaOn = (s) => !!STAVKA && !SCRIPT && s.turn >= STAVKA;
  const sovCnt = (s, n) => s.units[n].filter((u) => sideOf(u) === 'S').length;
  const isFort = (D, n) => info(D)[n].f.includes('fort');
  const prizeWant = (D, n) => (isFort(D, n) ? (SMALL_FORT.includes(n) ? FORT_CAP : FORT_WANT) : 4);
  const cutCount = (s, D, T) => { const a0 = supplyInfo(s, D); s.ctrl[T] = 'S'; const a1 = supplyInfo(s, D); s.ctrl[T] = 'A'; let n = 0; for (const x in s.units) if (x !== T && s.ctrl[x] === 'A' && a0.dist[x] !== undefined && a1.dist[x] === undefined) n += ground(s.units[x]).length; return n; };
  const lostObjDist = (s, D) => Object.keys(OBJ_W).filter((o) => s.ctrl[o] === 'A').map((o) => [OBJ_W[o], bfs(D, o)]);
  // what an Axis-held territory is worth: a lost city itself, the ground round a threatened city (most of all a ringed fortress), the road back to a lost city
  function worth(s, D, T, lost) {
    let v = 0.5 + (isObj(D, T) ? 3 * (OBJ_W[T] || 1) : 0), road = 0;
    for (const x of nbrs(D, T)) { if (s.ctrl[x] !== 'S' || !(isFort(D, x) || isObj(D, x))) continue; const e = encircled(s, D, x); v += (OBJ_W[x] || 1) * (isFort(D, x) ? 1 + 3 * e : 0.5 * e); }
    for (const [w, d] of lost) if (d[T] !== undefined && d[T] > 0) road = Math.max(road, 1.5 * w / (1 + d[T]));
    return v + road;
  }
  // what an attack should cost and gain: German steps hit, Soviet pieces lost, and the chance the ground is taken
  function assault(s, D, T, force) {
    const defs = ground(s.units[T]), nD = defs.length; if (!nD) return { hit: 0, own: 0, take: 1 };
    const f = info(D)[T].f, six = (v) => Math.min(6, Math.max(0, v)) / 6;
    const fire = force.map(([u]) => val(s, u, 'a')).sort((a, b) => b - a).slice(0, S_FRONT ? Math.max(2, S_FRONT * nD) : force.length);
    const hit = S_ROUNDS * fire.reduce((a, v) => a + six(v), 0);
    const own = Math.min(force.length, S_ROUNDS * defs.reduce((a, u) => a + six(val(s, u, 'd') + (f.includes('mtn') ? 1 : 0)), 0) + (f.includes('river') ? nD / 6 : 0));
    const pull = G_PRE && s.turn >= G_PRE_FROM && s.turn <= G_PRE_TO && force.length >= G_PRE_ODDS * nD ? G_PRE : 0;
    return { hit, own, take: Math.min(1, hit / (defs.reduce((a, u) => a + u.steps, 0) * (1 - pull) + 0.01)) };
  }
  // the cities that matter are garrisoned first, from whatever stands next to them
  function sovietGarrison(s, D, log) {
    if (!stavkaOn(s)) return;
    const sup = supplied(s, D, 'S'), fd = frontDist(s, D);
    const prizes = D.T.filter((t) => s.ctrl[t.n] === 'S' && sup.has(t.n) && fd[t.n] === 1 && (t.f.includes('fort') || isObj(D, t.n))).sort((a, b) => (OBJ_W[b.n] || 1) - (OBJ_W[a.n] || 1));
    for (const t of prizes) {
      let need = prizeWant(D, t.n) - sovCnt(s, t.n), got = 0; if (need <= 0) continue;
      const ds = nbrs(D, t.n).filter((m) => s.ctrl[m] === 'S' && sup.has(m) && !passShut(s, m, t.n)).sort((a, b) => sovCnt(s, b) - sovCnt(s, a));
      for (const m of ds) {
        const keep = isFort(D, m) || isObj(D, m) ? prizeWant(D, m) : fd[m] === 1 ? 1 : 0; let give = Math.min(need, sovCnt(s, m) - keep);
        const us = s.units[m].filter((u) => sideOf(u) === 'S' && !u.acted && !u.oos).sort((a, b) => val(s, a, 'a') - val(s, b, 'a')); // the infantry goes in; the armour stays outside for the counterstroke
        for (const u of us) { if (give <= 0) break; s.units[m].splice(s.units[m].indexOf(u), 1); s.units[t.n].push(u); u.acted = true; give--; need--; got++; }
      }
      if (got) log.push({ k: 'sov', text: got + ' Soviet piece' + (got > 1 ? 's move' : ' moves') + ' into ' + t.n + ' to hold it.' });
    }
  }
  // the reserves are massed opposite a few chosen targets instead of sitting where they formed
  function sovietConcentrate(s, D, log) {
    s.ops = [];
    if (!stavkaOn(s)) return;
    const sup = supplied(s, D, 'S'), fd = frontDist(s, D), mud = weather(s.turn) === 'mud', lost = lostObjDist(s, D), cands = [];
    for (const T in s.ctrl) {
      if (s.ctrl[T] !== 'A' || info(D)[T].o !== 'S') continue;
      const stages = nbrs(D, T).filter((n) => s.ctrl[n] === 'S' && sup.has(n) && !passShut(s, n, T)); if (!stages.length) continue;
      const defs = ground(s.units[T]), w = worth(s, D, T, lost) + (defs.length ? Math.min(4, cutCount(s, D, T)) : 0);
      const window = G_PRE && s.turn + 1 >= G_PRE_FROM && s.turn + 1 <= G_PRE_TO, req = window ? G_PRE_ODDS * defs.length : 2 * defs.reduce((a, u) => a + u.steps, 0); // pieces a promising attack needs
      cands.push({ T, w, stages, req, sc: w / (3 + req) });
    }
    // an operation once begun is kept up for a season unless something half as good again turns up
    const old = (s.opsPlan || []).filter((o) => s.turn - o.since < 6), was = (T) => old.find((o) => o.T === T);
    for (const c of cands) if (was(c.T)) c.sc *= 1.5;
    cands.sort((a, b) => b.sc - a.sc);
    const perZone = {}, ops = [], staged = new Set();
    for (const c of cands) { if (ops.length >= OPS) break; const z = ZONE[c.T] || '-'; if ((perZone[z] || 0) >= 2) continue;
      const prev = was(c.T), ok = c.stages.filter((n) => !staged.has(n) && !SMALL_FORT.includes(n));
      // mass in the fortress itself when the target lies under its walls; otherwise where the most already stand
      const F = prev && ok.includes(prev.F) ? prev.F : ok.sort((a, b) => (isFort(D, b) ? 1 : 0) - (isFort(D, a) ? 1 : 0) || sovCnt(s, b) - sovCnt(s, a))[0]; if (!F) continue;
      perZone[z] = (perZone[z] || 0) + 1; staged.add(F); ops.push({ T: c.T, F, w: c.w, req: c.req, since: prev ? prev.since : s.turn }); }
    s.ops = ops.map((o) => o.T); s.opsPlan = ops.map((o) => ({ T: o.T, F: o.F, since: o.since }));
    for (const o of ops) {
      let need = Math.min(16, Math.max(STAGE_CAP, o.req + 2)) + (isFort(D, o.F) ? FORT_WANT : 0) - sovCnt(s, o.F), got = 0; if (need <= 0) continue;
      const dF = bfs(D, o.F, (x) => s.ctrl[x] === 'S'), donors = [];
      for (const M in s.ctrl) {
        if (s.ctrl[M] !== 'S' || !sup.has(M) || M === o.F || staged.has(M) || dF[M] === undefined) continue;
        const prize = isFort(D, M) || isObj(D, M), keep = prize ? prizeWant(D, M) : fd[M] === 1 ? 2 : 0;
        let spare = sovCnt(s, M) - keep; if (fd[M] >= 2 && !prize) spare = Math.ceil(spare * 0.75); // something is always left to plug the line
        const us = s.units[M].filter((u) => sideOf(u) === 'S' && !u.acted && !u.oos).sort((a, b) => val(s, b, 'a') - val(s, a, 'a'));
        for (const u of us.slice(0, Math.max(0, spare))) { const reach = mud ? 1 : fd[M] >= 2 ? Math.max(S_RAIL, TYPES[u.type].m) : TYPES[u.type].m; if (dF[M] <= reach) donors.push([dF[M], -val(s, u, 'a'), u, M]); }
      }
      donors.sort((a, b) => a[1] - b[1] || a[0] - b[0]); // the tanks and the Siberians first
      for (const [d, v, u, M] of donors) { if (need <= 0) break; s.units[M].splice(s.units[M].indexOf(u), 1); s.units[o.F].push(u); u.acted = true; need--; got++; }
      if (got) log.push({ k: 'sov', text: 'The Red Army is massing at ' + o.F + ' opposite ' + o.T + ': ' + got + ' more piece' + (got > 1 ? 's arrive' : ' arrives') + '.', fog: !ground(s.units[o.T]).length }); // seen only where your troops are in contact
    }
  }
  function sovietAttacks(s, D, log) {
    const stv = stavkaOn(s), lost = stv ? lostObjDist(s, D) : null, firstWinter = s.turn >= 12 && s.turn <= 20;
    const w = weather(s.turn), winter = w === 'winter', thr = s.turn <= 3 || winter ? 1.0 : 1.6;
    const plan = (T, sup, allout) => {
      const force = [];
      for (const n of nbrs(D, T)) {
        if (s.ctrl[n] !== 'S' || !sup.has(n) || passShut(s, n, T)) continue;
        const us = s.units[n].filter((u) => !u.acted && !u.oos && u.steps > 0 && !(S_TIRED && u.tired && u.tired >= s.turn - S_TIRED)), rifles = us.filter((u) => !TYPES[u.type].armor), mech = us.filter((u) => TYPES[u.type].armor);
        let keep = winter || allout ? 1 : Math.max(1, Math.ceil(rifles.length / 2)); if (isObj(D, n)) keep = Math.max(keep, 3); if (info(D)[n].f.includes('fort')) keep = Math.max(keep, FORT_KEEP);
        let send = mech.concat(rifles.slice(0, Math.max(0, rifles.length - keep)));
        if (FORT_HOLD && info(D)[n].f.includes('fort') && stv) send = allout ? us.slice().sort((a, b) => val(s, b, 'a') - val(s, a, 'a')).slice(0, Math.max(0, s.units[n].length - ((s.siege || {})[n] ? FORT_KEEP : prizeWant(D, n)))) : []; // a garrison sallies only for an operation, and hardest when it is ringed
        else if (FORT_HOLD && info(D)[n].f.includes('fort')) send = winter ? us.slice().sort((a, b) => val(s, b, 'a') - val(s, a, 'a')).slice(0, Math.max(0, s.units[n].length - (FORT_KEEP + 3))) : []; // a fortress garrison stays put; only the winter offensive draws on its surplus
        if (send.length && send.length === s.units[n].length) send.shift(); // never empty the territory
        for (const u of send) force.push([u, n]);
      }
      const defs = ground(s.units[T]), bonus = info(D)[T].f.includes('river') ? 0.5 : 0;
      return { T, force, empty: !defs.length, defP: defs.reduce((a, u) => a + val(s, u, 'd') + bonus, 0), attP: force.reduce((a, [u]) => a + val(s, u, 'a'), 0) };
    };
    // empty ground is only worth a piece if it is an objective, cuts Axis supply, or reconnects cut-off Soviet troops
    const whyTake = (T) => {
      if (isObj(D, T)) return 'retake the objective';
      const a0 = supplied(s, D, 'A'), s0 = supplied(s, D, 'S'); s.ctrl[T] = 'S';
      const a1 = supplied(s, D, 'A'), s1 = supplied(s, D, 'S'); s.ctrl[T] = 'A';
      for (const n in s.ctrl) if (s.ctrl[n] === 'S' && n !== T && !s0.has(n) && s1.has(n) && s.units[n].length) return 'reach their cut-off troops';
      for (const n in s.ctrl) if (s.ctrl[n] === 'A' && n !== T && a0.has(n) && !a1.has(n) && ground(s.units[n]).length) return 'cut your supply line';
      return null;
    };
    const orders = SCRIPT && SCRIPT.attacks ? SCRIPT.attacks(s) : null, tried = new Set();
    for (let guard = 0; guard < 40; guard++) {
      const sup = supplied(s, D, 'S'); let best = null;
      for (const T in s.ctrl) {
        if (s.ctrl[T] !== 'A' || info(D)[T].o !== 'S') continue;
        if (orders && (!orders.has(T) || tried.has(T))) continue;
        let p = plan(T, sup, orders && winter); if (!p.force.length) continue;
        if (orders) { p.why = 'carry out its orders'; p.score = p.empty ? 100 : p.attP >= 1 ? 1 + p.attP / Math.max(0.5, p.defP) : 0; if (p.score > 0 && (!best || p.score > best.score)) best = p; continue; }
        if (stv) { // weigh what the ground is worth against what the attack will cost
          const w0 = worth(s, D, T, lost); if (w0 >= 2) p = plan(T, sup, true); if (!p.force.length) continue;
          if (p.empty) { p.why = whyTake(T) || (w0 >= 2 ? 'press its offensive' : null); p.score = p.why ? 100 + w0 : 0; }
          else { const e = assault(s, D, T, p.force), cut = e.take >= 0.2 || w0 >= 2 ? cutCount(s, D, T) : 0, w = w0 + Math.min(4, cut), tol = Math.min(ATT_TOL, 1.5 + (firstWinter ? 0.5 : 0) + w / 8), nD = ground(s.units[T]).length;
            // strike when the ground can be taken, or when the exchange is bearable and there is weight enough behind it
            const go = p.force.length >= 2 && (e.take >= TAKE_MIN || (p.force.length >= 2 * nD && e.hit >= 1 && e.own <= tol * e.hit));
            if (cut >= 2) p.cut = cut; p.score = go ? w + 4 * e.take + e.hit / Math.max(1, e.own) : 0; }
          if (p.score > 0 && (!best || p.score > best.score)) best = p; continue;
        }
        if (p.empty) p.why = whyTake(T);
        p.score = p.empty ? (p.why ? 100 : 0) : p.attP >= 2 && p.attP >= thr * p.defP ? p.attP / p.defP : 0;
        if (FLANK && !p.empty && s.turn >= 2) { const cut = cutCount(s, D, T); if (cut >= 2) { const q = plan(T, sup, true); if (q.attP >= 2 && q.attP >= 1.0 * q.defP) { p = q; p.cut = cut; p.score = q.attP / q.defP + cut; } } } // a spearhead's supply corridor is worth an all-out attack
        if (p.score > 0 && (!best || p.score > best.score)) best = p;
      }
      if (!best) break;
      const T = best.T; tried.add(T);
      if (best.empty) {
        const pickU = best.force.find(([u]) => !TYPES[u.type].armor) || best.force[0], [u, from] = pickU;
        s.units[from].splice(s.units[from].indexOf(u), 1); u.acted = true;
        for (const a of s.units[T].slice()) displace(s, T, a);
        s.units[T].push(u); s.ctrl[T] = 'S'; delete s.rail[T];
        log.push({ k: 'bad', text: 'Soviet troops reoccupy unguarded ' + T + ' to ' + best.why + '.' });
        continue;
      }
      const att = best.force.map(([u, from]) => { s.units[from].splice(s.units[from].indexOf(u), 1); u.from = from; u.acted = true; return u; });
      const b = { target: T, att, def: s.units[T].filter((u) => sideOf(u) === 'A'), air: [], round: 0, attSide: 'S', backs: nbrs(D, T), mtn: info(D)[T].f.includes('mtn'), river: info(D)[T].f.includes('river') };
      // faced with a mass, German pieces may give ground before the blow lands rather than be destroyed where they stand
      if (G_PRE && s.turn >= G_PRE_FROM && s.turn <= G_PRE_TO && att.length >= G_PRE_ODDS * ground(b.def).length) { const outs = b.backs.filter((x) => s.ctrl[x] === 'A' && info(D)[x].o !== 'X'), rank = (x) => nbrs(D, x).filter((y) => s.ctrl[y] === 'S').length;
        if (outs.length) { outs.sort((x, y) => rank(x) - rank(y)); for (const u of ground(b.def)) { if (rng() >= G_PRE) continue; const ok = outs.filter((x) => !(TYPES[u.type].nat === 'F' && !FIN_OK.includes(x))); if (!ok.length) continue; s.units[T].splice(s.units[T].indexOf(u), 1); s.units[ok[0]].push(u); b.gBack = (b.gBack || 0) + 1; b.backSteps = (b.backSteps || 0) + u.steps; }
          b.def = b.def.filter((u) => s.units[T].includes(u)); if (!ground(b.def).length) { b.over = true; b.result = 'won'; } } }
      const before = ground(b.def).reduce((a, u) => a + u.steps, 0) + (b.backSteps || 0), n0 = att.length;
      while (!b.over && b.round < S_ROUNDS) rollRound(s, b);
      const stepsLost = before - ground(b.def).reduce((a, u) => a + u.steps, 0) - (b.backSteps || 0), dead = att.filter((u) => u.steps <= 0).length, back = b.gBack ? ' ' + b.gBack + ' of your pieces fell back.' : '';
      if (b.result !== 'won') { b.result = 'lost'; for (const u of att) u.tired = s.turn; }
      endBattle(s, b);
      log.push(b.result === 'won'
        ? { k: 'bad', text: 'Soviet counterattack retakes ' + T + ' with ' + n0 + ' pieces' + (best.cut ? ', cutting off ' + best.cut + ' of yours' : '') + '. You lost ' + stepsLost + ' strength.' + back }
        : { k: 'good', text: 'Soviet counterattack on ' + T + ' with ' + n0 + ' pieces is repulsed: ' + dead + ' destroyed' + (stepsLost ? ', you lost ' + stepsLost + ' strength' : '') + '.' });
    }
  }
  function sovietRedeploy(s, D, log) {
    const sup = supplied(s, D, 'S'), fd = frontDist(s, D), cnt = (n) => s.units[n].filter((u) => sideOf(u) === 'S').length;
    const want = (n) => (SMALL_FORT.includes(n) ? FORT_CAP : info(D)[n].f.includes('fort') ? 6 : isObj(D, n) ? 4 : nbrs(D, n).some((x) => isObj(D, x) && s.ctrl[x] === 'S') ? 3 : 2);
    let movedN = 0;
    // from October the Red Army may give ground instead of being pinned and encircled
    if (SCRIPT || s.turn >= RETREAT_FROM) for (const n in s.ctrl) {
      if (SCRIPT && !(SCRIPT.retreat && SCRIPT.retreat(s, n))) continue;
      if (s.ctrl[n] !== 'S' || !sup.has(n) || fd[n] !== 1 || isObj(D, n) || !cnt(n)) continue;
      const axisP = nbrs(D, n).filter((x) => s.ctrl[x] === 'A').reduce((a, x) => a + ground(s.units[x]).reduce((b, u) => b + val(s, u, 'a'), 0), 0);
      const ownD = s.units[n].reduce((a, u) => a + val(s, u, 'd'), 0);
      const back = nbrs(D, n).filter((x) => s.ctrl[x] === 'S' && sup.has(x) && fd[x] >= 2 && !(SMALL_FORT.includes(x) && cnt(x) + cnt(n) > FORT_CAP))[0];
      if (back && axisP >= 3 * ownD) { for (const u of s.units[n].slice()) { u.acted = true; s.units[back].push(u); } s.units[n] = []; log.push({ k: 'sov', text: 'Soviet forces fall back from ' + n + ' to ' + back + '.' }); }
    }
    const needy = Object.keys(s.ctrl).filter((n) => s.ctrl[n] === 'S' && sup.has(n) && (fd[n] === 1 || (isObj(D, n) && fd[n] === 2) || (SCREEN && fd[n] === 2 && cnt(n) === 0)) && cnt(n) < (fd[n] === 2 && !isObj(D, n) ? 1 : want(n))).sort((a, b) => (cnt(a) - want(a)) - (cnt(b) - want(b)));
    for (const N of needy) {
      const dN = bfs(D, N, (x) => s.ctrl[x] === 'S');
      const donors = [];
      for (const M in s.ctrl) { if (s.ctrl[M] !== 'S' || !sup.has(M) || fd[M] < 2 || (fd[N] === 2 && fd[M] < 3 && cnt(M) < 2) || M === N || dN[M] === undefined || dN[M] > 3) continue; const spare = FORT_HOLD && info(D)[M].f.includes('fort') ? (fd[M] <= 3 ? 0 : cnt(M) - (FORT_KEEP + 3)) : cnt(M) - (isObj(D, M) ? 2 : 0); s.units[M].filter((u) => !u.acted).slice(0, Math.max(0, spare)).forEach((u) => donors.push([dN[M], u, M])); }
      donors.sort((a, b) => a[0] - b[0]);
      let need = want(N) - cnt(N);
      for (const [d, u, M] of donors) {
        if (need <= 0) break; if (u.acted) continue;
        let at = M, steps = weather(s.turn) === 'mud' ? 1 : TYPES[u.type].m;
        while (steps-- > 0 && at !== N) { const nx = nbrs(D, at).find((x) => s.ctrl[x] === 'S' && dN[x] === dN[at] - 1); if (!nx) break; at = nx; }
        if (at === M) continue;
        if (fortFull(s, at)) continue;
        s.units[M].splice(s.units[M].indexOf(u), 1); s.units[at].push(u); u.acted = true; movedN++; if (at === N) need--;
      }
    }
    if (movedN) log.push({ k: 'sov', text: movedN + ' Soviet pieces move up toward the front.', fog: true });
  }
  function newTurn(s, D) {
    s.turn++; s.phase = 'move1'; s.battles = {}; s.railUsed = s.railDebt || {}; s.railDebt = {};
    const converted = autoConvert(s, D);
    if (OIL) { s.wells = s.wells || {}; for (const n in WELLS) { if (s.ctrl[n] === 'A') s.wells[n] = s.wells[n] || s.turn; else delete s.wells[n]; } }
    s.fuel = Math.min(FUEL_CAP, (s.fuel || 0) + fuelIncome(s));
    if (OIL) shipFuel(s, D);
    const log = { worn: 0 };
    for (const n in s.units) for (const u of s.units[n]) {
      if (sideOf(u) !== 'A') continue;
      const T = TYPES[u.type];
      if (T.armor) {
        if (!u.moved && !u.oos && !u.strained) u.wear = Math.max(0, (u.wear || 0) - WEAR_REST);
        if ((u.wear || 0) >= WEAR_MAX) { u.wear -= WEAR_MAX; if (u.steps > 1) { u.steps--; log.worn++; } }
      }
      u.wasActive = !!u.active; u.mp = T.m; delete u.march; delete u.active; delete u.moved; delete u.exploit; delete u.used; delete u.recon; delete u.rebased; delete u.frozen;
    }
    const report = { weather: weather(s.turn), changed: weather(s.turn) !== weather(s.turn - 1), arrivals: [], fuel: s.fuel, worn: log.worn, converted };
    for (const [type, n, where] of AX_REINF[s.turn] || []) {
      const at = s.ctrl[where] === 'A' ? where : D.T.find((t) => t.o !== 'S' && t.o !== 'X' && t.f.includes('src') && s.ctrl[t.n] === 'A');
      const name = at && (at.n || at); if (!name) continue;
      for (let i = 0; i < n; i++) s.units[name].push(mkUnit(s, type));
      report.arrivals.push(n + ' ' + TYPES[type].n.toLowerCase() + ' at ' + name);
    }
    todtTurn(s, D, report);
    s.alloc = defaultAlloc(s, linePlan(s, D)); s.phase = 'logistics';
    return report;
  }
  // ---- fog of war: the front is seen, the depth is not ----
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const sovTotal = (s) => Object.keys(s.units).reduce((a, n) => a + s.units[n].filter((u) => sideOf(u) === 'S' && u.steps > 0).length, 0) + (s.reserve ? s.reserve.length : 0);
  function initFog(s) { s.fogSeed = Math.floor(Math.random() * 1e9); const t = sovTotal(s); s.fho = { est: Math.round(FHO0 * t), prev: null, truth: t, at: s.turn }; }
  const reconOK = (s) => weather(s.turn) === 'clear';
  // contact: Soviet ground next to your ground troops. recon: within reach of an aircraft flying reconnaissance, in clear weather
  function sight(s, D) {
    const v = {};
    for (const n in s.units) { if (s.ctrl[n] !== 'A' || !ground(s.units[n]).some((u) => sideOf(u) === 'A')) continue; for (const x of nbrs(D, n)) if (s.ctrl[x] === 'S') v[x] = 'contact'; }
    if (reconOK(s)) for (const n in s.units) { if (s.ctrl[n] !== 'A' || !s.units[n].some((u) => u.recon)) continue; for (const x in s.ctrl) if (s.ctrl[x] === 'S' && !v[x] && dist(D, n, x, RECON_R) <= RECON_R) v[x] = 'recon'; }
    return v;
  }
  // what the observers report: 0 nothing seen, 1 weak, 2 moderate, 3 strong. One report in four is off by a band; empty ground is never misread
  function intel(s, D, n) {
    const c = ground(s.units[n]).length; if (!c) return 0;
    let b = c <= 2 ? 1 : c <= 5 ? 2 : 3; const r = hash(s.fogSeed + '|' + s.turn + '|' + n);
    if (r < 0.125) b = Math.max(1, b - 1); else if (r < 0.25) b = Math.min(3, b + 1);
    return b;
  }
  const reconAt = (s, n) => { const air = s.units[n].filter((u) => TYPES[u.type].air && !u.frozen && !u.oos && !u.rebased); return { n: air.filter((u) => u.recon).length, max: air.length }; };
  function setRecon(s, n, d) { // committed with the logistics plan: an aircraft watching the roads supports no battle this turn
    if (s.ctrl[n] !== 'A' || !(s.phase === 'logistics' || (SIMPLE && s.phase === 'move1' && d > 0))) return; // once sent they stay out for the turn
    const air = s.units[n].filter((u) => TYPES[u.type].air && !u.frozen && !u.oos && !u.rebased);
    if (d > 0) { const u = air.find((x) => !x.recon && !x.used); if (u) u.recon = true; } else { const u = air.find((x) => x.recon); if (u) delete u.recon; }
  }
  // Foreign Armies East revises its count of the Red Army at each monthly meeting, from what was true a month before, and still short of it
  function fhoRevise(s) { const f = Math.min(0.9, 0.6 + 0.03 * (s.turn / 2)), t = sovTotal(s); s.fho = { est: Math.round(f * s.fho.truth), prev: s.fho.est, truth: t, at: s.turn }; }
  function migrate(s, D) {
    if (!s.fho) initFog(s);
    for (const t of D.T) if (s.ctrl[t.n] === undefined) { s.units[t.n] = []; s.ctrl[t.n] = t.o === 'S' ? (nbrs(D, t.n).filter((x) => s.ctrl[x] === 'A').length * 2 > nbrs(D, t.n).filter((x) => s.ctrl[x] !== undefined).length ? 'A' : 'S') : t.o === 'X' ? 'X' : 'A'; } // a territory added to the map since this game was saved
    if (OIL && !s.depot) { s.depot = { N: DEPOT_START, C: DEPOT_START, S: DEPOT_START, K: 0 }; s.wells = {}; s.fuel = Math.max(s.fuel || 0, FUEL_START - 4 * s.turn); }
    if (!s.rail) { s.rail = {}; s.fuel = FUEL_START; }
    if (!s.cap) s.cap = {}; if (!s.loot) { s.loot = {}; for (const n in s.cap) s.loot[n] = s.cap[n]; for (const t of D.T) if (t.o === 'S' && s.ctrl[t.n] === 'A' && s.loot[t.n] === undefined) s.loot[t.n] = 0; }
    if (s.pool === undefined) { s.pool = TRAINS; s.prio = null; s.alloc = null; }
    if (s.pool === 40 || (s.pool === 46 && !s.poolV2)) { s.pool = TRAINS; s.alloc = null; }
    s.poolV2 = true;
    if (!s.todt) { initTodt(s); s.todt.pow.seen = s.lost.surr; s.todt.last = s.turn % 2 === 0 ? s.turn : s.turn - 1; }
    { const t = s.todt; t.credit = { inf: (t.credit && t.credit.inf) || 0, tank: (t.credit && t.credit.tank) || 0 }; t.pow = { seen: (t.pow && t.pow.seen) || 0 }; t.lineBonus = {}; t.noConv = 0; t.open = null; for (const k of ['alloc', 'builds', 'orders', 'fx', 'agenda', 'done', 'penalty', 'man', 'focus', 'dest', 'spent', 'debt', 'growth', 'winterKit', 'before']) delete t[k]; } // a game saved before production was removed
    for (const n in s.rail) { if (s.rail[n] === 'R') s.rail[n] = 'S'; if (s.rail[n] === 'F') s.rail[n] = 'N'; }
    if (s.alloc && (s.alloc.R !== undefined || s.alloc.F !== undefined)) s.alloc = null;
    for (const n in HOME) if (s.ctrl[n] === 'A') s.rail[n] = HOME[n];
    for (let guard = 0; guard < 30; guard++) { let ch = false; for (const n in s.rail) if (s.rail[n] === true) { const from = nbrs(D, n).find((x) => typeof s.rail[x] === 'string'); if (from) { s.rail[n] = s.rail[from]; ch = true; } } if (!ch) break; }
    for (const n in s.rail) if (s.rail[n] === true) delete s.rail[n];
    return s;
  }
  function dateOf(turn) {
    const d = turnDate(turn);
    return d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  const victory = (s) => (VICTORY && (s.vicHold || 0) >= 2 ? 'axis' : null); // Moscow, Leningrad and Rostov held together through two Soviet replies
  const objectives = (s, D) => { const o = D.T.filter((t) => t.f.includes('obj')); return { held: o.filter((t) => s.ctrl[t.n] === 'A').length, total: o.length }; };

  // ---- OKW: you are sent what history sent, and fight with it ----
  const FUEL_ALLOT = tn('FUEL_ALLOT', 8), FUEL_BASE = tn('FUEL_BASE', 6); // fuel the Reich allots to the East each fortnight
  // OKW's books: replacements in hand, what has arrived since the last report, and the prisoners taken. Nothing is built or bought: you fight with what you are sent
  function initTodt(s) {
    s.todt = { last: 0, open: null, credit: { inf: 0, tank: 0 }, lineBonus: {}, noConv: 0, pow: { seen: 0 }, arrived: [], repaired: 0 };
    s.surr = SURRENDER;
  }
  const poolNow = (s) => Math.max(0, Math.floor(s.pool * (weather(s.turn) === 'winter' ? WINTER_RAIL : 1))); // German locomotives froze in the Russian winter
  // 0 none, 1 mechanized arrivals halved, 2 stopped. Losing Baku bites after half a year and fully after a year; closing the Volga (Stalingrad and Astrakhan) only ever halves
  const sovDry = (s) => { if (!OIL) return 0; const lost = s.bakuLost ? s.turn - s.bakuLost : -1, cut = s.volgaCut ? s.turn - s.volgaCut : -1; return lost >= SOV_OIL_END ? 2 : lost >= SOV_OIL_LAG || cut >= SOV_OIL_LAG ? 1 : 0; };
  const wellsLocal = (s) => { let n = 0; for (const k in WELLS) if (s.wells && s.wells[k] && s.turn - s.wells[k] >= WELLS[k].after) n += WELLS[k].n; return n; };
  // Reich fuel income: what the ministry allots to the East, Ploesti (less while Soviet bombers fly from Crimea), and captured wells once repaired
  function fuelParts(s) {
    if (!OIL) return { alloc: FUEL_BASE + FUEL_ALLOT, ploesti: 0, raid: 0, wells: 0, fx: 0 };
    const held = s.ctrl.Ploesti === 'A', raid = held && s.ctrl.Crimea === 'S' ? RAID : 0;
    let wells = 0; if (s.ctrl.Batumi === 'A') for (const n in WELLS) if (s.wells && s.wells[n] && s.turn - s.wells[n] >= WELL_HOME) wells += WELLS[n].n;
    return { alloc: FUEL_ALLOT, ploesti: held ? PLOESTI : 0, raid, wells, fx: 0 };
  }
  const fuelIncome = (s) => { const p = fuelParts(s); return p.alloc + p.ploesti - p.raid + p.wells + p.fx; };
  const zoneArmor = (s, k) => ZONES[k].reduce((a, n) => a + (s.ctrl[n] === 'A' ? s.units[n].filter((u) => sideOf(u) === 'A' && u.steps > 0 && (TYPES[u.type].armor || TYPES[u.type].air)).length : 0), 0);
  // what each line can carry forward to its depot this turn, and what its tanks and aircraft could burn
  // tank wagons are finite: favouring one line shorts the others
  function fuelPlan(s, D) {
    const lines = linePlan(s, D), out = {};
    for (const k in LINES) { const open = ZONES[k].some((n) => s.ctrl[n] === 'A'); out[k] = { open, lift: open ? Math.max(LIFT_MIN, Math.round(lines[k].ceiling * LIFT * (weather(s.turn) === 'winter' ? WINTER_RAIL : 1) * (s.prio ? (s.prio === k ? 1.5 : 0.75) : 1))) : 0, want: 2 * zoneArmor(s, k), have: (s.depot && s.depot[k]) || 0 }; }
    return out;
  }
  function shipFuel(s, D) {
    s.depot = s.depot || { N: 0, C: 0, S: 0, K: 0 };
    const plan = fuelPlan(s, D), sent = {};
    const order = Object.keys(LINES).sort((a, b) => (b === s.prio) - (a === s.prio) || plan[b].want - plan[a].want);
    for (const k of order) { const p = plan[k]; const n = Math.max(0, Math.min(p.lift, DEPOT_CAP - p.have, s.prio === k ? p.lift : p.want, s.fuel)); s.depot[k] = p.have + n; s.fuel -= n; sent[k] = n; }
    const loc = wellsLocal(s); if (loc) { const n = Math.min(loc, DEPOT_CAP - s.depot.K); s.depot.K += n; sent.K = (sent.K || 0) + n; } // captured wells fuel the Caucasus front directly
    s.fuelSent = sent;
  }
  const meetingDue = (s) => !!s.todt && s.turn % 2 === 0 && s.todt.last !== s.turn;
  // the monthly OKW situation report: nothing to decide yet, only what has come and what is coming
  function openMeeting(s) { s.todt.open = 'regular'; return s.todt; }
  function closeMeeting(s) { const t = s.todt; t.last = s.turn; t.open = null; t.arrived = []; t.repaired = 0; return []; }
  // every turn: deliveries, repairs, prisoners
  // German ground steps in the field, for counting what a fortnight cost
  const census = (s) => { const c = { inf: 0, pz: 0 }; for (const n in s.units) for (const u of s.units[n]) { const T = TYPES[u.type]; if (T.nat !== 'G' || T.air || T.sec) continue; c[T.armor ? 'pz' : 'inf'] += u.steps; } return c; };
  // replacements and arrivals on the historical pattern: about two men in three were replaced, and one tank in four until spring 1942
  function schedTurn(s, D, report) {
    const t = s.todt, now = census(s), was = s.cen || now;
    const lostInf = Math.max(0, was.inf - now.inf), lostPz = Math.max(0, was.pz - now.pz);
    t.credit.inf = (t.credit.inf || 0) + lostInf * REPL_INF; t.credit.tank = (t.credit.tank || 0) + lostPz * (s.turn < 21 ? REPL_PZ0 : REPL_PZ1);
    t.lostSteps = (t.lostSteps || 0) + lostInf + lostPz;
    const dmg = []; for (const n in s.units) for (const u of s.units[n]) { const T = TYPES[u.type]; if (T.nat === 'G' && !T.air && u.steps < T.steps && !u.oos) dmg.push(u); }
    dmg.sort((a, b) => (TYPES[b.type].armor || 0) - (TYPES[a.type].armor || 0));
    let fixed = 0; for (const u of dmg) { const key = TYPES[u.type].armor ? 'tank' : 'inf'; if (t.credit[key] >= 1) { t.credit[key] -= 1; u.steps++; fixed++; } }
    if (fixed) { report.arrivals.push(fixed + ' damaged piece' + (fixed > 1 ? 's' : '') + ' brought back to strength'); t.repaired += fixed; }
    for (const [type, n] of SCHED[s.turn] || []) {
      const T = TYPES[type]; let k = n;
      if (T.air) { let have = 0; for (const x in s.units) have += s.units[x].filter((u) => u.type === type).length; k = Math.max(0, Math.min(n, AIR_CAP - have)); if (!k) continue; } // air strength is made good, never increased
      const want = ARRIVE_AT[T.nat], at = s.ctrl[want] === 'A' ? want : Object.keys(HOME).find((x) => s.ctrl[x] === 'A' && info(D)[x].o !== 'F'); if (!at) continue;
      for (let i = 0; i < k; i++) { const u = mkUnit(s, type); if (T.nat === 'G' && T.k === 'i') u.fresh = s.turn; s.units[at].push(u); }
      const txt = k + ' ' + T.n.toLowerCase() + ' at ' + at; report.arrivals.push(txt); t.arrived.push(txt);
    }
    s.cen = census(s);
  }
  function todtTurn(s, D, report) {
    if (s.fho && s.turn % 2 === 0 && s.fho.at !== s.turn) fhoRevise(s);
    const t = s.todt; if (!t) return;
    // prisoners were left to starve in open camps. Word got round: the longer the war runs, the fewer Soviet soldiers give themselves up
    t.pow.seen = s.lost.surr; if (t.pow.seen > 0) s.surr = Math.max(0.35, (s.surr || SURRENDER) - 0.03);
    schedTurn(s, D, report);
  }
  const api = { afInit, AF_SETUP, afSupplied, afVal, afBlocked, afMovable, afMove, afAir, afStartBattle, afRound, afEndBattle, afNextPhase, afPending, afObjectives, afReply, afNewTurn, AF_ARRIVE, mobile, afNorm, afReach, afMark, RANGE, afMalta, afBritConvoy, afConvoy, afPorts, afSetPort, afSicily, afHerkChance, afHerkules, PORT_CAP, MALTA_SINK, MALTA_WORD, FORT_ROUNDS, mkUnit, SEA_FORT, encircled, BRK, shockChance, giveUpShare, setScript: (x) => { SCRIPT = x; }, weather, frontDist, upcoming, SCHED_ON, census, railDests, railMove, railCost, canRail, RAIL_PZ, CUT_TRAINS, cutsOn, RAIL_COST, railheads, freshInf, detrain, SIMPLE, forageTurns, passShut, OIL, DEPOT_CAP, WELLS, depotOf, fuelAt, fuelParts, fuelPlan, sovDry, wellsLocal, WELL_HOME, FOG, sight, intel, reconAt, setRecon, reconOK, RECON_R, sovTotal, TYPES, ORDER, FIN_OK, newGame, nbrs, sideOf, ground, enemyUnits, val, blocked, movable, move, snapshot, restore, airInRange, startBattle, rollRound, endBattle, nextPhase, supplied, pockets, sovietPhase, newTurn, dateOf, objectives, victory, partisanChance, weather, frontDist, supplyInfo, migrate, forecast, lootState, lootLeft, linePlan, defaultAlloc, supplyStatus, setAlloc, setPriority, signOff, LINES, ZONE, HOME, STOCK_CAP, STOCK_RATE, poolNow, fuelIncome, meetingDue, openMeeting, closeMeeting, fuelCost, FUEL_IN, WEAR_MAX, setRng: (f) => (rng = f) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Game = api;
})(typeof window !== 'undefined' ? window : globalThis);
