// TERAS KEBUN — configuration. All tuning lives here so the world, the renderer
// and the screenshot autopilot agree on one set of numbers.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'teras-kebun-best';

// Garden geometry: three terraces, six plots each.
export const TERRACES = [
  { y: 196, soilY: 158, soilH: 76 },
  { y: 336, soilY: 298, soilH: 76 },
  { y: 476, soilY: 438, soilH: 76 },
];
export const PLOT = { w: 150, h: 72, gapX: 22 };
export const PLOT_X0 = 150;
export const WELL = { x: 72, y: 566, r: 42 };
export const GARDENER = { speed: 400, radius: 17, startX: 640, startY: 620 };
export const GARDEN_BOUNDS = { x0: 36, x1: 1244, y0: 122, y1: 640 };

// Seasons: 30 days each, a day is 1.5 s of play. Growth factors per crop per season.
export const SEASONS = [
  { name: 'SPRING', days: 30, daySeconds: 1.5, sky: ['#ffd9a0', '#ffedc9'], hillFar: '#8fb573', hillNear: '#6da05c', growth: { tomato: 1.0, carrot: 1.0, pumpkin: 0.8 }, moistSeconds: 18 },
  { name: 'SUMMER', days: 30, daySeconds: 1.5, sky: ['#ffcf7d', '#fff3c4'], hillFar: '#a8b25e', hillNear: '#7fae4e', growth: { tomato: 1.2, carrot: 1.0, pumpkin: 1.0 }, moistSeconds: 13 },
  { name: 'AUTUMN', days: 30, daySeconds: 1.5, sky: ['#f7b267', '#ffe0b3'], hillFar: '#b08a4e', hillNear: '#8a6f3c', growth: { tomato: 0.9, carrot: 1.1, pumpkin: 1.4 }, moistSeconds: 16 },
];
export const TARGET_COINS = 600; // coins needed by the end of Autumn to win the festival

// Crops: buy cost in coins, seconds to mature at growth rate 1, sell price.
export const CROPS = {
  tomato: { name: 'Tomato', key: '1', buy: 3, growSeconds: 16, sell: 12 },
  carrot: { name: 'Carrot', key: '2', buy: 5, growSeconds: 26, sell: 22 },
  pumpkin: { name: 'Pumpkin', key: '3', buy: 8, growSeconds: 40, sell: 42 },
};
export const CROP_ORDER = ['tomato', 'carrot', 'pumpkin'];

export const WATER = { max: 100, perWater: 10, wellRate: 50, trickle: 1.2 };
export const START_SEEDS = { tomato: 6, carrot: 4, pumpkin: 2 };
export const SEASON_RESTOCK = { tomato: 3, carrot: 2, pumpkin: 1 };
export const WITHER_SECONDS = 20; // a mature crop left unharvested withers after this long
export const PEST_WITHER_SECONDS = 12; // a pest left on a crop withers it after this long

export const COMBO_WINDOW = 3; // seconds to keep the harvest combo alive
export const COMBO_MAX = 2;

export const COLORS = {
  text: '#fff8e7',
  dimText: '#e8d9b0',
  dark: '#2e4a22',
  panel: 'rgba(30, 46, 20, 0.72)',
  panelEdge: 'rgba(255, 248, 231, 0.25)',
  gold: '#ffd166',
  soil: '#7a5233',
  soilDark: '#5d3c22',
  soilMoist: '#4a2f1a',
  wall: '#8d7d6b',
  wallDark: '#6f6152',
  grass: '#5d9b4a',
  grassDark: '#4a7d3a',
  leaf: '#3f8f3a',
  leafLight: '#6fbf5a',
  tomato: '#e23b2e',
  tomatoGreen: '#7fb069',
  carrot: '#ef7d2e',
  pumpkin: '#f08c1e',
  water: '#4fc3f7',
  waterDark: '#0288d1',
  pest: '#8e24aa',
  weed: '#558b2f',
  banner: '#fff3c4',
};
