// The battle simulation: a square grid, two squads, movement ranges, melee and ranged attacks, a
// healer, cover, and a greedy but determined enemy AI. Nothing here touches the canvas; it only
// reads and writes plain state, so it can be tested in isolation and staged exactly for a shot.
import { CLASSES, GRID, TERRAIN } from './config.js';
import { createRandom } from './random.js';

export const key = (c, r) => `${c},${r}`;
export const inBounds = (c, r) => c >= 0 && c < GRID.cols && r >= 0 && r < GRID.rows;
export const manhattan = (a, b) => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);

let NEXT_ID = 1;

export function makeUnit(cls, team, col, row) {
  const def = CLASSES[cls];
  return {
    id: `u${NEXT_ID++}`,
    cls,
    team, // 'ally' | 'enemy'
    name: def.name,
    role: def.role,
    glyph: def.glyph,
    color: def.color,
    col,
    row,
    hp: def.hp,
    maxHp: def.hp,
    atk: def.atk,
    move: def.move,
    range: def.range,
    armor: def.armor,
    heal: def.heal,
    alive: true,
    hasMoved: false,
    hasActed: false,
    flash: 0, // render-only: seconds of hit flash remaining, set on damage
    swing: 0, // render-only: attack lunge timer
  };
}

function blankGrid() {
  const g = [];
  for (let r = 0; r < GRID.rows; r += 1) {
    const row = [];
    for (let c = 0; c < GRID.cols; c += 1) row.push(TERRAIN.grass);
    g.push(row);
  }
  return g;
}

// A hand-placed pass: two rock walls narrow the middle (a choke point), cover clusters give the
// player something to hold, and a little water splits the flanks. Seeded so it is the same each run.
function buildTerrain(random) {
  const g = blankGrid();
  const set = (c, r, t) => { if (inBounds(c, r)) g[r][c] = t; };
  // a rocky ridge down the middle with a gap at rows 2-3
  set(4, 0, TERRAIN.rock);
  set(4, 1, TERRAIN.rock);
  set(4, 4, TERRAIN.rock);
  set(4, 5, TERRAIN.rock);
  // cover for the defenders (left) and the attackers (right)
  set(2, 1, TERRAIN.cover);
  set(2, 4, TERRAIN.cover);
  set(1, 2, TERRAIN.cover);
  set(6, 2, TERRAIN.cover);
  set(6, 3, TERRAIN.cover);
  set(7, 1, TERRAIN.cover);
  set(7, 4, TERRAIN.cover);
  // a shallow water band on the far flanks
  set(0, 0, TERRAIN.water);
  set(0, 5, TERRAIN.water);
  set(8, 0, TERRAIN.water);
  set(8, 5, TERRAIN.water);
  // a couple of random rocks that avoid the centre lane, for variety per seed
  for (let i = 0; i < 2; i += 1) {
    const c = random.int(1, GRID.cols - 2);
    const r = random.int(1, GRID.rows - 2);
    if (c !== 4 && g[r][c] === TERRAIN.grass) g[r][c] = TERRAIN.rock;
  }
  return g;
}

export function createBattle(seed, opts = {}) {
  const random = createRandom(seed);
  const grid = buildTerrain(random);
  const units = [];
  // Player squad holds the left; enemy holds the right. Placement avoids blocked terrain.
  const place = (cls, team, col, row) => {
    let c = col;
    let r = row;
    if (grid[r][c] === TERRAIN.rock || grid[r][c] === TERRAIN.water) r = (r + 1) % GRID.rows;
    units.push(makeUnit(cls, team, c, r));
  };
  place('vanguard', 'ally', 2, 2);
  place('ranger', 'ally', 1, 3);
  place('warden', 'ally', 2, 3);
  place('brute', 'enemy', 7, 2);
  place('archer', 'enemy', 7, 3);
  place('captain', 'enemy', 8, 3);

  const battle = {
    seed,
    random,
    grid,
    units,
    round: opts.round ?? 1,
    phase: 'player', // 'player' | 'enemy' | 'won' | 'lost'
    message: opts.message ?? 'Your move. Select a soldier.',
    selectedId: null,
  };
  return battle;
}

export function terrainAt(b, c, r) {
  return b.grid[r][c];
}
export function blockedTerrain(t) {
  return t === TERRAIN.rock || t === TERRAIN.water;
}
export function unitAt(b, c, r) {
  return b.units.find((u) => u.alive && u.col === c && u.row === r) || null;
}
export function unitById(b, id) {
  return b.units.find((u) => u.id === id) || null;
}
export function allies(b) { return b.units.filter((u) => u.alive && u.team === 'ally'); }
export function enemies(b) { return b.units.filter((u) => u.alive && u.team === 'enemy'); }
export function selectedUnit(b) { return b.selectedId ? unitById(b, b.selectedId) : null; }

// Breadth-first flood over walkable, unoccupied-by-enemy tiles up to `move` steps. Returns a Map of
// "c,r" -> steps used. Passes through allies, never stops on any occupied tile (handled by caller).
export function reachable(b, unit) {
  const seen = new Map();
  seen.set(key(unit.col, unit.row), 0);
  const frontier = [[unit.col, unit.row, 0]];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (frontier.length) {
    const [c, r, d] = frontier.shift();
    if (d >= unit.move) continue;
    for (const [dc, dr] of dirs) {
      const nc = c + dc;
      const nr = r + dr;
      if (!inBounds(nc, nr)) continue;
      if (blockedTerrain(terrainAt(b, nc, nr))) continue;
      const occupant = unitAt(b, nc, nr);
      if (occupant && occupant.team !== unit.team) continue; // enemies are walls
      const k = key(nc, nr);
      if (seen.has(k)) continue;
      seen.set(k, d + 1);
      frontier.push([nc, nr, d + 1]);
    }
  }
  // tiles you may actually stand on: not occupied by anyone
  return seen;
}

export function canMoveTo(b, unit, c, r) {
  if (!inBounds(c, r)) return false;
  if (blockedTerrain(terrainAt(b, c, r))) return false;
  if (unitAt(b, c, r)) return false;
  const seen = reachable(b, unit);
  return seen.has(key(c, r));
}

// Count the living allies of `attacker` (other than itself) standing adjacent (distance 1) to
// `target` — the pincer that sets up a flanking strike.
export function flankingAllies(b, attacker, target) {
  return allies(b).filter((a) => a.id !== attacker.id && manhattan(a, target) === 1).length;
}

// Compute damage after the defender's armour and any cover it stands in. A melee attacker with
// another ally adjacent to the same target strikes a flank for +2; flanking is the reward for
// surrounding a foe with two soldiers. Always at least 1.
export function damageAgainst(b, attacker, target) {
  let mitigation = target.armor;
  if (terrainAt(b, target.col, target.row) === TERRAIN.cover) mitigation += 2;
  const flank = attacker.range === 1 && flankingAllies(b, attacker, target) > 0 ? 2 : 0;
  return Math.max(1, attacker.atk + flank - mitigation);
}

export function inAttackRange(b, attacker, target) {
  const d = manhattan(attacker, target);
  return d >= 1 && d <= attacker.range;
}

// A tile is a legal attack target for `attacker` if it holds a living enemy unit within range.
export function attackableUnits(b, attacker) {
  return enemies(b).filter((e) => inAttackRange(b, attacker, e));
}
export function healableUnits(b, healer) {
  if (!healer.heal) return [];
  return allies(b).filter((a) => a.id !== healer.id && manhattan(healer, a) <= 1 && a.hp < a.maxHp);
}

export function performAttack(b, attacker, target) {
  const dmg = damageAgainst(b, attacker, target);
  target.hp -= dmg;
  target.flash = 0.35;
  attacker.swing = 0.35;
  attacker.hasActed = true;
  let killed = false;
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    killed = true;
  }
  const verb = attacker.range > 1 ? 'shoots' : 'strikes';
  const flanked = attacker.range === 1 && flankingAllies(b, attacker, target) > 0;
  b.message = `${attacker.name} ${verb} ${target.name} for ${dmg}${flanked ? ' — flanking!' : ''}${killed ? ' Down!' : '.'}`;
  checkEnd(b);
  return { dmg, killed };
}

export function performHeal(b, healer, target) {
  const amount = Math.min(healer.heal, target.maxHp - target.hp);
  target.hp += amount;
  healer.hasActed = true;
  b.message = `${healer.name} mends ${target.name} for ${amount}.`;
  return { amount };
}

export function checkEnd(b) {
  if (b.phase === 'won' || b.phase === 'lost') return;
  if (enemies(b).length === 0) {
    b.phase = 'won';
    b.message = 'The pass is held. Every foe is down.';
  } else if (allies(b).length === 0) {
    b.phase = 'lost';
    b.message = 'The line breaks. The pass is lost.';
  }
}

// Move a unit to a walkable, unoccupied tile it can reach; marks it moved. Returns true on success.
export function moveUnit(b, unit, c, r) {
  if (unit.hasMoved) return false;
  if (!canMoveTo(b, unit, c, r)) return false;
  unit.col = c;
  unit.row = r;
  unit.hasMoved = true;
  return true;
}

// ---- enemy AI ----

function bfsDistanceField(b, target) {
  // steps from every walkable tile to `target` (ignoring unit occupancy except the target itself)
  const dist = new Map();
  dist.set(key(target.col, target.row), 0);
  const q = [[target.col, target.row, 0]];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (q.length) {
    const [c, r, d] = q.shift();
    for (const [dc, dr] of dirs) {
      const nc = c + dc;
      const nr = r + dr;
      if (!inBounds(nc, nr)) continue;
      if (blockedTerrain(terrainAt(b, nc, nr))) continue;
      const k = key(nc, nr);
      if (dist.has(k)) continue;
      dist.set(k, d + 1);
      q.push([nc, nr, d + 1]);
    }
  }
  return dist;
}

function nearestAlly(b, unit) {
  let best = null;
  let bestD = Infinity;
  for (const a of allies(b)) {
    const d = manhattan(unit, a);
    if (d < bestD) { bestD = d; best = a; }
  }
  return best;
}

function enemyTakeTurn(b, unit) {
  if (!unit.alive) return;
  // 1) already able to hit someone? attack the most wounded target in range.
  let targets = attackableUnits(b, unit);
  if (targets.length === 0) {
    // 2) otherwise close the distance: pick the reachable tile that best threatens an ally.
    const target = nearestAlly(b, unit);
    if (!target) return;
    const field = bfsDistanceField(b, target);
    const spots = reachable(b, unit);
    let best = null;
    let bestScore = Infinity;
    for (const [k, steps] of spots) {
      const [c, r] = k.split(',').map(Number);
      if (unitAt(b, c, r)) continue; // cannot finish on an occupied tile
      const dToTarget = field.has(k) ? field.get(k) : 99;
      // prefer a tile from which some ally is within range; then least distance to the target
      const wouldReach = allies(b).some((a) => {
        const md = Math.abs(c - a.col) + Math.abs(r - a.row);
        return md >= 1 && md <= unit.range;
      });
      const score = (wouldReach ? 0 : 1000) + dToTarget + steps * 0.15;
      if (score < bestScore) { bestScore = score; best = { c, r }; }
    }
    if (best) { unit.col = best.c; unit.row = best.r; unit.hasMoved = true; }
    targets = attackableUnits(b, unit);
  }
  if (targets.length > 0) {
    // attack the lowest-HP target
    targets.sort((a, c) => a.hp - c.hp);
    performAttack(b, unit, targets[0]);
  }
}

export function runEnemyPhase(b) {
  b.phase = 'enemy';
  b.message = 'The enemy advances…';
  const order = enemies(b).slice().sort((a, c) => a.id.localeCompare(c.id));
  for (const e of order) {
    if (b.phase === 'lost' || b.phase === 'won') break;
    if (!e.alive) continue;
    enemyTakeTurn(b, e);
  }
  if (b.phase !== 'won' && b.phase !== 'lost') {
    b.round += 1;
    b.phase = 'player';
    for (const u of b.units) { if (u.alive) { u.hasMoved = false; u.hasActed = false; } }
    b.message = `Round ${b.round}. Your move.`;
  }
}

export function endPlayerPhase(b) {
  if (b.phase !== 'player') return;
  runEnemyPhase(b);
}

// Are there allies still able to act this player phase?
export function anyAllyToAct(b) {
  return allies(b).some((a) => !a.hasActed);
}
