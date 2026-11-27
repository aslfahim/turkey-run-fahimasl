// Harvest Moon Run — tuning constants and zone layout.
// The turkey runs 1,000 m at dusk through three zones: the coop yard, the cornfield,
// and the forest edge. One metre is 12 px of scrolling; a full escape takes ~45 s.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const TURKEY_X = 240;
export const FINISH_METRES = 1000;
export const PX_PER_METRE = 12;

// Zones are defined by distance, so the scenery, the hazards and the pace all
// change as the run goes on. The oven sits at the farmhouse door at the end of
// the coop yard; the falling carving knives only start once the cornfield opens.
export const ZONES = [
  { name: 'THE COOP YARD', from: 0, to: 333, sky: ['#2e1a4a', '#b5503c', '#f2a65a'] },
  { name: 'THE CORNFIELD', from: 333, to: 666, sky: ['#241536', '#8f3a4e', '#e07b3f'] },
  { name: 'THE FOREST EDGE', from: 666, to: 1000, sky: ['#120e2a', '#5c2a52', '#c65a3a'] },
];

export const TURKEY = {
  width: 66,
  height: 58,
  jumpVelocity: -950,
  gravity: 2300,
  dashSpeedBonus: 190,
};

export const FARMER = {
  startGap: 280,
  catchGap: 0,
  gainPerSecond: 5,
  lungeOnHit: 70,
  cornPushback: 7,
  dashPushbackPerSecond: 14,
};

export const STAMINA = { max: 100, drainPerSecond: 46, regenPerSecond: 20 };

export const PLAYER = {
  lives: 3,
  baseSpeed: 265,
  topSpeed: 430,
  cornScore: 25,
  metreScore: 1,
};

export const STEP = 1 / 60;
export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

// Dusk palette: warm amber light against a deepening violet sky, with fireflies
// that only come out once the run reaches the forest.
export const PALETTE = {
  moon: '#ffe9b0',
  moonGlow: 'rgba(255, 233, 176, 0.35)',
  dirt: '#6b4226',
  dirtDark: '#54331d',
  grass: '#7a5c2e',
  grassTip: '#a8843c',
  cornStalk: '#c98f2e',
  cornLeaf: '#7d9b3a',
  hay: '#d9a441',
  hayDark: '#b57f2a',
  fence: '#8a5a2e',
  fenceDark: '#6b4423',
  oven: '#3d3d46',
  ovenGlow: '#ff7a2a',
  knifeBlade: '#d7dde6',
  knifeHandle: '#5a2d1e',
  turkeyBody: '#8a5a2b',
  turkeyWing: '#6e4420',
  turkeyHead: '#c98d5f',
  turkeyWattle: '#c0392b',
  turkeyFeather: '#5e3a1a',
  farmerShirt: '#7a2e2e',
  farmerOveralls: '#2e4a6b',
  farmerSkin: '#e8b88a',
  farmerHat: '#4a3220',
  lanternGlow: 'rgba(255, 196, 90, 0.28)',
};
