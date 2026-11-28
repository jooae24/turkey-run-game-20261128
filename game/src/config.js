// Every tuning number, colour and content table in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. The turkey runs right through three zones
// (Farmyard, Barn, Kitchen) toward 1500 m; the farmer chases from the left.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Distance, in metres, that wins the run. */
export const ESCAPE_DISTANCE = 1500;

/** The three zones, by distance in metres. */
export const ZONES = [
  { name: 'FARMYARD', from: 0, to: 500, sky: ['#f7b267', '#e07a4f'], ground: '#7a5a34', grass: '#8a9a3b' },
  { name: 'BARN', from: 500, to: 1000, sky: ['#e8935a', '#a34a3a'], ground: '#6b4a2c', grass: '#a8873f' },
  { name: 'KITCHEN', from: 1000, to: 1500, sky: ['#c96a4a', '#5e2f38'], ground: '#4a3436', grass: '#8a6a4a' },
];

export const PLAYER = {
  width: 64,
  height: 56,
  x: 240,
  gravity: 2600,
  jumpSpeed: 880,
  doubleJumpSpeed: 760,
  runSpeed: 300,
  dashSpeed: 900,
  dashTime: 0.22,
  dashCharges: 2,
  invulnerable: 1.6,
};

/** The farmer starts this far behind the turkey (in metres of gap) and closes in. */
export const FARMER = {
  startGap: 26,
  catchGap: 0,
  /** Metres per second the turkey pulls away just by running cleanly. */
  outrun: 0.45,
  /** Metres per second the farmer gains when the turkey is hit, idle or ducking. */
  hitGain: 4.5,
  idleGain: 0.9,
  /** Base closing speed per phase (m/s), before the outrun offset. */
  closeSpeed: [0.45, 0.85, 1.9],
  /** Seconds between thrown weapons per phase. */
  throwInterval: [3.2, 2.4, 1.8],
};

export const LIVES = 3;
export const MAX_LIVES = 4;

/** Six hazard kinds, each with its own behaviour and look. */
export const HAZARDS = {
  knife: { width: 46, height: 14, speed: 520, score: 5 },
  oven: { width: 90, height: 80, flameHeight: 90, score: 8 },
  dog: { width: 78, height: 44, speed: 430, score: 10 },
  bale: { width: 64, height: 64, speed: 380, score: 6 },
  pitchfork: { width: 18, height: 74, speed: 0, score: 6 },
  trap: { width: 64, height: 22, speed: 0, score: 6 },
};

export const CORN = { size: 26, points: 10, goldenPoints: 50, goldenGap: 3 };
export const FEATHER = { size: 24 };
export const HEART = { size: 28 };

/** Upgrades, earned at distance milestones, in order. */
export const UPGRADES = [
  { id: 'flap', name: 'WING FLAP', desc: 'Double jump (press jump in the air)', at: 150, icon: 'WF' },
  { id: 'dash', name: 'FEATHER DASH', desc: 'Shift: burst of speed, +gap', at: 300, icon: 'FD' },
  { id: 'magnet', name: 'CORN MAGNET', desc: 'Corn flies to you', at: 450, icon: 'CM' },
  { id: 'boots', name: 'SPEED BOOTS', desc: 'Run 25% faster', at: 600, icon: 'SB' },
  { id: 'plating', name: 'IRON PLATING', desc: '+1 max heart', at: 750, icon: 'IP' },
  { id: 'repellent', name: 'FARMER REPELLENT', desc: 'Farmer closes 40% slower', at: 900, icon: 'FR' },
  { id: 'beak', name: 'GOLDEN BEAK', desc: 'Corn scores double', at: 1100, icon: 'GB' },
  { id: 'lucky', name: 'LUCKY FOOT', desc: 'Survive one fatal hit', at: 1300, icon: 'LF' },
];

/** The five goals shown (and checked off) in the HUD. */
export const GOALS = [
  { id: 'barn', text: 'Reach the Barn (500 m)' },
  { id: 'kitchen', text: 'Reach the Kitchen (1000 m)' },
  { id: 'corn40', text: 'Collect 40 corn' },
  { id: 'dodge25', text: 'Dodge 25 knives' },
  { id: 'escape', text: 'Escape! Reach 1500 m' },
];

/** Spawn pacing: seconds between hazard spawns, shrinking with distance. */
export const SPAWN = {
  interval: 1.15,
  intervalMin: 0.42,
  intervalPerMetre: 0.00045,
  cornInterval: 0.9,
  featherInterval: 9,
  heartInterval: 26,
};

/** How many things can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 96;

/** Autumn Thanksgiving palette: warm dusk sky, barn red, corn gold, leaf brown. */
export const PALETTE = {
  panel: 'rgba(40, 22, 12, 0.82)',
  panelEdge: '#e8a33c',
  text: '#fff3d6',
  muted: '#d9b380',
  gold: '#f2c94c',
  red: '#d94f3d',
  green: '#8a9a3b',
  turkeyBody: '#8a5230',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3b1e'],
  turkeyHead: '#e8e0d0',
  wattle: '#e5534b',
  farmerShirt: '#4a6b8a',
  farmerApron: '#e8e0d0',
  farmerHat: '#c9a227',
  dog: '#6b4a2c',
  knifeBlade: '#dfe5ec',
  knifeHandle: '#7a4a26',
  flame: ['#f2c94c', '#e8935a', '#d94f3d'],
  heart: '#e5534b',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
