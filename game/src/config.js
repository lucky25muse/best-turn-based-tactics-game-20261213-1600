// IRONVIGIL — every tuning number, layout box and colour in one place. The battlefield is drawn on
// a fixed 1280x720 logical stage that the renderer scales to the window, so no rule depends on the
// screen size. A square grid of tiles (9 x 6) sits between a top bar and a bottom command rail.

export const FIELD = { width: 1280, height: 720 };

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_SERIF = 'Georgia, "Times New Roman", serif';

export const GRID = { cols: 9, rows: 6, tile: 84 };
export const BOARD = {
  originX: (FIELD.width - GRID.cols * GRID.tile) / 2,
  originY: 98,
  get width() { return GRID.cols * GRID.tile; },
  get height() { return GRID.rows * GRID.tile; },
};

export const PALETTE = {
  bg0: '#0a0e14',
  bg1: '#111823',
  bg2: '#18222f',
  bg3: '#20303f',
  text: '#eef2f6',
  muted: '#aab7c4',
  dim: '#6f7d8a',
  faint: '#33414f',
  panel: 'rgba(14,20,28,0.86)',
  panelEdge: '#2e3d4c',
  gold: '#e8c766',
  goldDeep: '#a8892f',
  steel: '#7fa8c9',
  steelDeep: '#365066',
  ally: '#4fd0a3',
  allyDeep: '#1f6f57',
  enemy: '#e5645c',
  enemyDeep: '#7c2d2b',
  hp: '#57c98a',
  hpMid: '#e0b34a',
  hpLow: '#e05a4f',
  hpBack: 'rgba(0,0,0,0.55)',
  move: 'rgba(86,150,230,0.36)',
  moveEdge: 'rgba(120,180,255,0.85)',
  attackRange: 'rgba(224,90,76,0.30)',
  attackEdge: 'rgba(240,120,100,0.9)',
  healRange: 'rgba(90,200,150,0.30)',
  healEdge: 'rgba(110,220,170,0.9)',
  select: '#ffe08a',
  grassA: '#1d2a24',
  grassB: '#22312a',
  rock: '#39424b',
  cover: '#2f4038',
  water: '#1b2b3d',
  tileEdge: 'rgba(0,0,0,0.30)',
  button: '#2c6f57',
  buttonDeep: '#174234',
  buttonOff: '#39424b',
};

// Class definitions: the squad and the foe. `role` picks the figure the renderer draws.
export const CLASSES = {
  vanguard: { name: 'Vanguard', role: 'blade', hp: 34, atk: 11, move: 3, range: 1, armor: 3, heal: 0, color: '#d9b46a', glyph: 'sword' },
  ranger:   { name: 'Ranger',   role: 'bow',   hp: 26, atk: 10, move: 4, range: 3, armor: 1, heal: 0, color: '#6fd6a2', glyph: 'arrow' },
  warden:   { name: 'Warden',   role: 'staff', hp: 28, atk: 6,  move: 3, range: 1, armor: 2, heal: 8, color: '#7fb6e6', glyph: 'cross' },
  brute:    { name: 'Brute',    role: 'blade', hp: 30, atk: 10, move: 2, range: 1, armor: 3, heal: 0, color: '#c0504a', glyph: 'sword' },
  archer:   { name: 'Archer',   role: 'bow',   hp: 22, atk: 9,  move: 3, range: 3, armor: 1, heal: 0, color: '#cf7a5a', glyph: 'arrow' },
  captain:  { name: 'Captain',  role: 'blade', hp: 46, atk: 13, move: 2, range: 1, armor: 4, heal: 0, color: '#b23b6a', glyph: 'sword' },
};

// Terrain codes on the grid: 0 grass, 1 rock (blocks), 2 cover (+2 damage reduction, walkable), 3 water (blocks).
export const TERRAIN = {
  grass: 0,
  rock: 1,
  cover: 2,
  water: 3,
};

export const LAYOUT = {
  topBarH: 82,
  hudY: 606,
  endTurn: { x: FIELD.width - 214, y: 622, w: 190, h: 62 },
  panel: { x: 22, y: 606, w: 300, h: 92 },
};
