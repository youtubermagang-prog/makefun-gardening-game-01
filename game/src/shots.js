// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot gardener, so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { CROPS, CROP_ORDER, STEP, WATER, WELL } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 26;
const PLAY_SECONDS = 34;
const HARVEST_SECONDS = 78;
const END_LIMIT_SECONDS = 220;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The careful gardener: harvests what's ripe, clears pests and weeds, waters dry
 *  beds, plants empty ones, and walks to the well when the can runs low. */
function carefulPilot(state) {
  const g = state.gardener;
  const plots = state.plots;
  // Refill first when the can is nearly empty: a dry can cannot water anything.
  if (state.water < 30) {
    const d = dist(g.x, g.y, WELL.x, WELL.y);
    if (d > 60) return { ax: (WELL.x - g.x) / d, ay: (WELL.y - g.y) / d, mouse: null, action: false, buy: false, seed: -1 };
    return { ax: 0, ay: 0, mouse: null, action: false, buy: false, seed: -1 };
  }
  let target = null;
  let wantSeed = -1;
  let wantBuy = false;

  function consider(index, priority) {
    if (target && target.priority <= priority) return;
    target = { index, priority };
  }

  // Out of every seed: buy one of the cheapest type we can afford, and plant it
  // in the first empty bed. This outranks watering — an empty bed earns nothing.
  const hasSeed = CROP_ORDER.some((t) => state.seeds[t] > 0);
  if (!hasSeed && state.coins >= 3) {
    const affordable = CROP_ORDER.findIndex((t) => state.coins >= CROPS[t].buy);
    if (affordable >= 0) {
      for (let i = 0; i < plots.length; i += 1) {
        if (!plots[i].crop) {
          target = { index: i, priority: 0 };
          wantSeed = affordable;
          wantBuy = true;
          break;
        }
      }
    }
  }
  for (let i = 0; i < plots.length; i += 1) {
    const c = plots[i].crop;
    if (!c) continue;
    if (c.pest > 0 || c.weed || c.withered) consider(i, 1);
    else if (c.type && c.growth >= 1) consider(i, 2);
    else if (c.type && c.moist <= 0 && state.water >= WATER.perWater) consider(i, 4);
  }
  // Planting outranks watering: an empty bed earns nothing, and a dry crop
  // still grows, just slower.
  if (hasSeed) {
    let type = -1;
    let most = 0;
    CROP_ORDER.forEach((t, i) => {
      if (state.seeds[t] > most) {
        most = state.seeds[t];
        type = i;
      }
    });
    if (type >= 0) {
      for (let i = 0; i < plots.length; i += 1) {
        if (!plots[i].crop) {
          consider(i, 3);
          wantSeed = type;
          break;
        }
      }
    }
  }
  if (!target && state.water < 40) {
    // Walk to the well to refill.
    const d = dist(g.x, g.y, WELL.x, WELL.y);
    if (d > 60) return { ax: (WELL.x - g.x) / d, ay: (WELL.y - g.y) / d, mouse: null, action: false, buy: false, seed: -1 };
    return { ax: 0, ay: 0, mouse: null, action: false, buy: false, seed: -1 };
  }
  if (!target) return { ax: 0, ay: 0, mouse: null, action: false, buy: false, seed: -1 };

  const p = plots[target.index];
  const dx = p.cx - g.x;
  const dy = p.cy - g.y;
  const d = Math.hypot(dx, dy);
  if (d < 52) return { ax: 0, ay: 0, mouse: null, action: true, buy: wantBuy, seed: wantSeed };
  return { ax: dx / d, ay: dy / d, mouse: null, action: false, buy: false, seed: wantSeed };
}

/** The display gardener (staging only): tends the beds like the careful pilot
 *  but never harvests — a mature crop is left alone entirely (acting on it
 *  would harvest it), and one seed of each type is kept in hand — so the play
 *  screenshot shows ripe fruit on the vines and a non-empty seed inventory. */
function displayPilot(state) {
  const g = state.gardener;
  const plots = state.plots;
  if (state.water < 30) {
    const d = dist(g.x, g.y, WELL.x, WELL.y);
    if (d > 60) return { ax: (WELL.x - g.x) / d, ay: (WELL.y - g.y) / d, mouse: null, action: false, buy: false, seed: -1 };
    return { ax: 0, ay: 0, mouse: null, action: false, buy: false, seed: -1 };
  }
  let target = null;
  let wantSeed = -1;
  let wantBuy = false;
  function consider(index, priority) {
    if (target && target.priority <= priority) return;
    target = { index, priority };
  }
  // When every seed type is down to the single reserve seed, buy one more of
  // the cheapest type and plant it, so the beds stay full.
  const allAtReserve = CROP_ORDER.every((t) => state.seeds[t] <= 1);
  if (allAtReserve && state.coins >= 3) {
    const affordable = CROP_ORDER.findIndex((t) => state.coins >= CROPS[t].buy);
    if (affordable >= 0) {
      for (let i = 0; i < plots.length; i += 1) {
        if (!plots[i].crop) {
          target = { index: i, priority: 0 };
          wantSeed = affordable;
          wantBuy = true;
          break;
        }
      }
    }
  }
  for (let i = 0; i < plots.length; i += 1) {
    const c = plots[i].crop;
    if (!c) continue;
    if (c.pest > 0 || c.weed || c.withered) consider(i, 1);
    // Water only crops that are still growing: watering a mature crop would
    // harvest it (the context action), and this pilot never harvests.
    else if (c.type && c.growth < 1 && c.moist <= 0 && state.water >= WATER.perWater) consider(i, 4);
  }
  // Plant, but keep one seed of each type in hand for the inventory.
  let type = -1;
  let most = 0;
  CROP_ORDER.forEach((t, i) => {
    if (state.seeds[t] > 1 && state.seeds[t] > most) {
      most = state.seeds[t];
      type = i;
    }
  });
  if (type >= 0) {
    for (let i = 0; i < plots.length; i += 1) {
      if (!plots[i].crop) {
        consider(i, 3);
        wantSeed = type;
        break;
      }
    }
  }
  if (!target && state.water < 40) {
    const d = dist(g.x, g.y, WELL.x, WELL.y);
    if (d > 60) return { ax: (WELL.x - g.x) / d, ay: (WELL.y - g.y) / d, mouse: null, action: false, buy: false, seed: -1 };
    return { ax: 0, ay: 0, mouse: null, action: false, buy: false, seed: -1 };
  }
  if (!target) return { ax: 0, ay: 0, mouse: null, action: false, buy: false, seed: -1 };
  const p = plots[target.index];
  const dx = p.cx - g.x;
  const dy = p.cy - g.y;
  const d = Math.hypot(dx, dy);
  if (d < 52) return { ax: 0, ay: 0, mouse: null, action: true, buy: wantBuy, seed: wantSeed };
  return { ax: dx / d, ay: dy / d, mouse: null, action: false, buy: false, seed: wantSeed };
}

/** The lazy gardener: plants and waters for the first 25 seconds, then gives up
 *  and stands idle — the beds dry out, aphids move in, crops wither, and the
 *  seasons roll past with almost nothing harvested. */
function lazyPilot(state, seconds) {
  if (seconds > 25) return { ax: 0, ay: 0, mouse: null, action: false, buy: false, seed: -1 };
  const g = state.gardener;
  const plots = state.plots;
  let target = null;
  let wantSeed = -1;
  for (let i = 0; i < plots.length; i += 1) {
    const c = plots[i].crop;
    if (c && c.type && c.moist <= 0 && state.water >= WATER.perWater) {
      target = i;
      break;
    }
  }
  if (target === null) {
    let type = -1;
    let most = 0;
    CROP_ORDER.forEach((t, i) => {
      if (state.seeds[t] > most) {
        most = state.seeds[t];
        type = i;
      }
    });
    if (type >= 0) {
      for (let i = 0; i < plots.length; i += 1) {
        if (!plots[i].crop) {
          target = i;
          wantSeed = type;
          break;
        }
      }
    }
  }
  if (target === null) return { ax: 0, ay: 0, mouse: null, action: false, buy: false, seed: -1 };
  const p = plots[target];
  const dx = p.cx - g.x;
  const dy = p.cy - g.y;
  const d = Math.hypot(dx, dy);
  if (d < 52) return { ax: 0, ay: 0, mouse: null, action: true, buy: false, seed: wantSeed };
  return { ax: dx / d, ay: dy / d, mouse: null, action: false, buy: false, seed: wantSeed };
}

/**
 * Set `world` to the named scene (start, play, harvest or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'harvest' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, carefulPilot(world.state), false);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const pilot = name === 'end' ? lazyPilot : name === 'play' ? displayPilot : carefulPilot;
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'harvest' ? HARVEST_SECONDS : PLAY_SECONDS;
  // The display pilot never harvests, so it earns nothing: give the play scene
  // the coins of a gardener a few harvests in, so it can buy seeds and fill
  // the beds (staging setup only — the real game starts at 0 coins; the
  // counters in the shot are the honest result of the staged simulation).
  if (name === 'play') world.state.coins = 100;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, pilot(world.state, index * STEP), false) & EVENT_OVER) break;
  }
  const over = world.state.over !== null;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.coins };
}

// Exported for the local smoke test / debugging only.
export { carefulPilot, displayPilot, lazyPilot };
