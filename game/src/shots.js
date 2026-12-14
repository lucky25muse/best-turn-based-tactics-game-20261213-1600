// The screenshot scenes behind ?shot=advance|strike|heal|victory. Each builds a fresh, seeded battle
// and shapes it into one beat of a single playable match — the squad poised to advance, a vanguard's
// strike landing, the warden mending the line, the held pass — so the four frames read as one fight.
// A scene takes no random draws of its own beyond the seed; that is what makes each capture repeatable.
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

// A shared enemy line so every frame shows the same three foes in the same places.
function enemyLine(b) {
  const brute = setPos(b, 'enemy', 'brute', 6, 2);
  setPos(b, 'enemy', 'archer', 6, 3);
  setPos(b, 'enemy', 'captain', 7, 2);
  return brute;
}

export function stageShot(name, seed) {
  if (name === 'title' || name === 'cover') {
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
    // Beat 2: the vanguard has closed and struck the brute; the damage number is still hanging.
    const b = createBattle(seed + 1);
    b.round = 3;
    b.phase = 'player';
    const van = setPos(b, 'ally', 'vanguard', 3, 2);
    setPos(b, 'ally', 'ranger', 2, 3);
    setPos(b, 'ally', 'warden', 2, 4);
    const brute = setPos(b, 'enemy', 'brute', 4, 2);
    setPos(b, 'enemy', 'archer', 6, 3);
    setPos(b, 'enemy', 'captain', 7, 2);
    if (brute) { brute.hp = Math.max(1, brute.maxHp - 8); brute.flash = 0.35; }
    if (van) { van.hasMoved = true; van.hasActed = true; van.swing = 0.35; }
    b.selectedId = null;
    return {
      screen: 'battle',
      battle: b,
      highlights: {},
      selected: null,
      floats: brute ? [{ col: brute.col, row: brute.row, text: '-8', color: '#ffb4a8' }] : [],
      message: 'Vanguard strikes the Brute for 8 — hold the choke, one foe at a time.',
    };
  }

  if (name === 'heal') {
    // Beat 3: the warden has moved up beside the wounded vanguard and mends him.
    const b = createBattle(seed + 2);
    b.round = 4;
    b.phase = 'player';
    const van = setPos(b, 'ally', 'vanguard', 3, 2);
    setPos(b, 'ally', 'ranger', 2, 3);
    const warden = setPos(b, 'ally', 'warden', 3, 3);
    if (van) { van.hp = 14; van.hasMoved = true; van.hasActed = true; }
    if (warden) { warden.hasMoved = true; warden.hasActed = false; }
    const brute = enemyLine(b);
    if (brute) brute.hp = Math.max(1, brute.maxHp - 8);
    b.selectedId = warden ? warden.id : null;
    return {
      screen: 'battle',
      battle: b,
      highlights: van ? { heal: new Set([key(van.col, van.row)]) } : {},
      selected: warden,
      floats: van ? [{ col: van.col, row: van.row, text: '+8', color: '#9ff0c9' }] : [],
      message: 'Warden mends the Vanguard for 8 — the line stands another round.',
    };
  }

  // 'advance' (default): beat 1 — the vanguard is selected with its move range shining, the wall ahead.
  const b = createBattle(seed);
  b.round = 2;
  b.phase = 'player';
  const van = setPos(b, 'ally', 'vanguard', 3, 2);
  setPos(b, 'ally', 'ranger', 1, 3);
  const warden = setPos(b, 'ally', 'warden', 2, 4);
  if (warden) warden.hp = Math.round(warden.maxHp * 0.7);
  enemyLine(b);
  if (van) b.selectedId = van.id;
  const hl = van ? highlightsFor(b, van) : {};
  b.message = 'Round 2 — click a blue tile to advance to the wall, then strike.';
  return { screen: 'battle', battle: b, highlights: hl, selected: van, message: b.message };
}