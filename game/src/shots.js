// The screenshot scenes behind ?shot=cover|battle|strike|victory. Each builds a fresh, seeded
// battle and shapes it into the exact moment the shot should show — a squad poised to advance, a
// vanguard mid-strike, a won field — so the same seed always renders the same frame. The scenes take
// no random draws of their own beyond the seed, which is what makes the captures repeatable.
import { createBattle, reachable, attackableUnits, healableUnits, key, unitById } from './battle.js';

function findBy(b, team, cls) {
  return b.units.find((u) => u.team === team && u.cls === cls) || null;
}
function setPos(b, team, cls, c, r) {
  const u = findBy(b, team, cls);
  if (u) { u.col = c; u.row = r; }
  return u;
}

function highlightsFor(b, u) {
  const hl = {};
  if (!u.hasMoved && !u.hasActed) {
    const spots = reachable(b, u);
    const occupied = new Set(b.units.filter((x) => x.alive).map((x) => key(x.col, x.row)));
    hl.move = new Set([...spots.keys()].filter((k) => !occupied.has(k) && k !== key(u.col, u.row)));
  }
  if (!u.hasActed) {
    const atk = attackableUnits(b, u);
    if (atk.length) hl.attack = new Set(atk.map((e) => key(e.col, e.row)));
    const heal = healableUnits(b, u);
    if (heal.length) hl.heal = new Set(heal.map((a) => key(a.col, a.row)));
  }
  return hl;
}

export function stageShot(name, seed) {
  if (!name || name === 'cover' || name === 'title') {
    return { screen: 'title', battle: createBattle(seed) };
  }

  if (name === 'victory' || name === 'end') {
    const b = createBattle(seed + 3);
    for (const u of b.units) {
      if (u.team === 'enemy') { u.alive = false; u.hp = 0; }
    }
    b.phase = 'won';
    b.round = 5;
    b.message = 'The pass is held. Every foe is down.';
    return { screen: 'end', battle: b };
  }

  if (name === 'strike') {
    const b = createBattle(seed + 1);
    b.round = 3;
    b.phase = 'player';
    const van = setPos(b, 'ally', 'vanguard', 3, 2);
    setPos(b, 'ally', 'ranger', 2, 3);
    setPos(b, 'ally', 'warden', 2, 4);
    const brute = setPos(b, 'enemy', 'brute', 4, 2);
    setPos(b, 'enemy', 'archer', 6, 3);
    setPos(b, 'enemy', 'captain', 7, 2);
    if (brute) { brute.hp = Math.round(brute.maxHp * 0.45); brute.flash = 0.2; }
    if (van) { van.hasMoved = true; van.swing = 0.2; }
    if (brute) b.selectedId = null;
    // no unit selected: this frame reads as the instant of impact
    return {
      screen: 'battle',
      battle: b,
      highlights: { attack: new Set(['4,2']) },
      selected: van,
      message: 'Vanguard strikes the Brute — cover is what keeps you alive.',
    };
  }

  // 'battle' (default): the opening clash, vanguard selected, move range shining.
  const b = createBattle(seed);
  b.round = 2;
  b.phase = 'player';
  const van = setPos(b, 'ally', 'vanguard', 3, 2);
  setPos(b, 'ally', 'ranger', 1, 3);
  const warden = setPos(b, 'ally', 'warden', 2, 4);
  if (warden) warden.hp = Math.round(warden.maxHp * 0.7);
  setPos(b, 'enemy', 'brute', 6, 2);
  setPos(b, 'enemy', 'archer', 6, 3);
  setPos(b, 'enemy', 'captain', 7, 2);
  if (van) b.selectedId = van.id;
  const hl = van ? highlightsFor(b, van) : {};
  b.message = 'Vanguard ready — click a blue tile to advance, then strike.';
  return { screen: 'battle', battle: b, highlights: hl, selected: van, message: b.message };
}
