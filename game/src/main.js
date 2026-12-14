// Boot, input handling and the single animation loop. The game moves through screens: the title, the
// battle, and the end. Actions resolve on click or key, not per frame, so the loop only repaints (for
// the pulsing prompt and the hit flashes).
//
// ?seed=N fixes the battlefield. ?shot=advance|strike|heal|victory (with &seed=N) stages a
// deterministic beat of the match instead of playing, paints it twice and sets window.__shotReady
// for the screenshotter.
import { BOARD, GRID, LAYOUT } from './config.js';
import {
  createBattle, selectedUnit, unitAt, unitById, allies, enemies,
  reachable, attackableUnits, healableUnits, inAttackRange, canMoveTo, moveUnit,
  performAttack, performHeal, endPlayerPhase, key, manhattan,
} from './battle.js';
import { createInput, ACTION_BACK, ACTION_CONFIRM, ACTION_END_TURN } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function inRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}
function tileFromPoint(p) {
  const c = Math.floor((p.x - BOARD.originX) / GRID.tile);
  const r = Math.floor((p.y - BOARD.originY) / GRID.tile);
  if (c < 0 || c >= GRID.cols || r < 0 || r >= GRID.rows) return null;
  return { c, r };
}

function computeHighlights(b, u) {
  const hl = {};
  if (!u) return hl;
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

function runInteractive(seed) {
  const state = {
    screen: 'title',
    battle: createBattle(seed),
    highlights: {},
    message: '',
  };
  const input = createInput(canvas);

  function announce(msg) { status.textContent = msg; }

  function newBattle(s) {
    state.battle = createBattle(s);
    state.highlights = {};
    state.screen = 'battle';
    state.message = state.battle.message;
    announce(state.message);
  }

  function refreshHighlights() {
    const b = state.battle;
    state.highlights = computeHighlights(b, selectedUnit(b));
  }

  function maybeEndScreen() {
    const b = state.battle;
    if (b.phase === 'won' || b.phase === 'lost') {
      state.screen = 'end';
      return true;
    }
    return false;
  }

  function selectAlly(u) {
    const b = state.battle;
    b.selectedId = u.id;
    refreshHighlights();
    state.message = u.hasActed
      ? `${u.name} has already acted this turn.`
      : `${u.name} selected — ${u.hasMoved ? 'strike a foe in range' : 'move, then strike'}.`;
    announce(state.message);
  }

  function handleBattleClick(p) {
    const b = state.battle;
    if (b.phase === 'won' || b.phase === 'lost') { state.screen = 'end'; return; }
    if (inRect(p, LAYOUT.endTurn)) {
      endPlayerPhase(b);
      refreshHighlights();
      state.message = b.message;
      announce(state.message);
      maybeEndScreen();
      return;
    }
    const t = tileFromPoint(p);
    if (!t) return;
    const occ = unitAt(b, t.c, t.r);
    const sel = selectedUnit(b);

    // click an ally: heal it (if a warden is selected and able) or select it
    if (occ && occ.team === 'ally') {
      if (sel && sel.team === 'ally' && sel.id !== occ.id && sel.heal && !sel.hasActed
          && manhattan(sel, occ) <= 1 && occ.hp < occ.maxHp) {
        performHeal(b, sel, occ);
        refreshHighlights();
        state.message = b.message;
        announce(state.message);
        return;
      }
      selectAlly(occ);
      return;
    }

    // click an enemy: strike it if the selected ally is in range and has not acted
    if (occ && occ.team === 'enemy') {
      if (sel && sel.team === 'ally' && !sel.hasActed && inAttackRange(b, sel, occ)) {
        performAttack(b, sel, occ);
        refreshHighlights();
        state.message = b.message;
        announce(state.message);
        if (!maybeEndScreen()) {
          state.message += allies(b).every((a) => a.hasActed) ? '  All soldiers have acted — end the turn.' : '';
        }
        return;
      }
      b.selectedId = null;
      state.highlights = {};
      state.message = `${occ.name} — ${occ.hp}/${occ.maxHp} HP, ATK ${occ.atk}, RNG ${occ.range}.`;
      announce(state.message);
      return;
    }

    // click an empty tile: move the selected ally if it can reach it
    if (sel && sel.team === 'ally' && !sel.hasMoved && canMoveTo(b, sel, t.c, t.r)) {
      moveUnit(b, sel, t.c, t.r);
      refreshHighlights();
      state.message = `${sel.name} advances. Strike a foe in range, or end the turn.`;
      announce(state.message);
      return;
    }

    // otherwise clear the selection
    b.selectedId = null;
    state.highlights = {};
    state.message = 'Your move. Select a soldier.';
    announce(state.message);
  }

  function handleClick(click) {
    const p = renderer.toField(click.clientX, click.clientY);
    if (state.screen === 'title') { newBattle(Date.now() >>> 0); return; }
    if (state.screen === 'end') { newBattle(Date.now() >>> 0); return; }
    handleBattleClick(p);
  }

  function handleKeys() {
    const actions = input.takeActions();
    const digit = input.takeDigit();
    if (actions & ACTION_CONFIRM) {
      if (state.screen === 'title' || state.screen === 'end') { newBattle(Date.now() >>> 0); return; }
    }
    if (actions & ACTION_END_TURN) {
      if (state.screen === 'battle') {
        endPlayerPhase(state.battle);
        refreshHighlights();
        state.message = state.battle.message;
        announce(state.message);
        maybeEndScreen();
      }
      return;
    }
    if (actions & ACTION_BACK) {
      if (state.battle) { state.battle.selectedId = null; state.highlights = {}; }
      return;
    }
    if (digit && state.screen === 'battle') {
      const mine = allies(state.battle);
      const u = mine[digit - 1];
      if (u) selectAlly(u);
    }
  }

  function decayFlashes() {
    for (const u of state.battle.units) {
      if (u.flash > 0) u.flash = Math.max(0, u.flash - 0.02);
      if (u.swing > 0) u.swing = Math.max(0, u.swing - 0.02);
    }
  }

  function currentView() {
    const b = state.battle;
    return {
      screen: state.screen,
      battle: b,
      highlights: state.highlights,
      selected: selectedUnit(b),
      message: state.message || b.message,
    };
  }

  function frame() {
    requestAnimationFrame(frame);
    let click;
    while ((click = input.takeClick())) handleClick(click);
    handleKeys();
    decayFlashes();
    renderer.draw(currentView());
  }

  announce('Ironvigil. Press Space or click to take the field.');
  requestAnimationFrame(frame);
}

function runShot(name) {
  const seed = Number.isInteger(seedParam) ? seedParam : 1;
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(scene);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

const initialSeed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
if (shot) runShot(shot);
else runInteractive(initialSeed);
