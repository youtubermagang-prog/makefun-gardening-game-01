// TERAS KEBUN — the game's rules and state, with no drawing and no browser in it:
// the gardener, the terrace plots, crops and their growth, water, pests, weeds,
// seasons, coins and the festival target. step() advances one fixed step and returns
// what happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  COMBO_MAX, COMBO_WINDOW, CROPS, CROP_ORDER, GARDENER, GARDEN_BOUNDS,
  PEST_WITHER_SECONDS, PLOT, PLOT_X0, SEASONS, SEASON_RESTOCK, START_SEEDS,
  TARGET_COINS, TERRACES, WATER, WELL, WITHER_SECONDS,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_PEST = 8;
export const EVENT_SEASON = 16;
export const EVENT_OVER = 32;
export const EVENT_BUY = 64;
export const EVENT_CLEAR = 128;

export function plotRect(index) {
  const terrace = Math.floor(index / 6);
  const col = index % 6;
  const cx = PLOT_X0 + col * (PLOT.w + PLOT.gapX) + PLOT.w / 2;
  const cy = TERRACES[terrace].y;
  return { x: cx - PLOT.w / 2, y: cy - PLOT.h / 2, w: PLOT.w, h: PLOT.h, cx, cy };
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < 18; i += 1) {
    const r = plotRect(i);
    plots.push({ ...r, crop: null });
  }
  const state = {
    gardener: { x: GARDENER.startX, y: GARDENER.startY, face: -1, moving: false, watering: 0 },
    plots,
    water: WATER.max,
    coins: 0,
    combo: 1,
    comboTimer: 0,
    season: 0,
    day: 1,
    dayClock: 0,
    seeds: { ...START_SEEDS },
    harvest: { tomato: 0, carrot: 0, pumpkin: 0 },
    selected: 0,
    over: null,
    banner: null,
    floaters: [],
    pestTimer: 20,
    weedTimer: 15,
    elapsed: 0,
  };

  function reset() {
    state.gardener.x = GARDENER.startX;
    state.gardener.y = GARDENER.startY;
    state.gardener.face = -1;
    state.gardener.moving = false;
    state.gardener.watering = 0;
    for (const p of plots) p.crop = null;
    state.water = WATER.max;
    state.coins = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.season = 0;
    state.day = 1;
    state.dayClock = 0;
    state.seeds = { ...START_SEEDS };
    state.harvest = { tomato: 0, carrot: 0, pumpkin: 0 };
    state.selected = 0;
    state.over = null;
    state.banner = null;
    state.floaters = [];
    state.pestTimer = 20;
    state.weedTimer = 15;
    state.elapsed = 0;
  }

  function addFloater(x, y, text, color) {
    if (state.floaters.length > 12) state.floaters.shift();
    state.floaters.push({ x, y, text, t: 1.2, color });
  }

  function nearestPlot(x, y, maxDist) {
    let best = -1;
    let bestD = maxDist;
    for (let i = 0; i < plots.length; i += 1) {
      const dx = plots[i].cx - x;
      const dy = plots[i].cy - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  function plantAt(index) {
    const type = CROP_ORDER[state.selected];
    if (state.seeds[type] <= 0) return 0;
    const p = plots[index];
    if (p.crop) return 0;
    state.seeds[type] -= 1;
    p.crop = { type, growth: 0, moist: 0, pest: 0, weed: false, withered: false, matureTime: 0 };
    return EVENT_PLANT;
  }

  function waterAt(index) {
    const p = plots[index];
    if (!p.crop || p.crop.withered) return 0;
    if (state.water < WATER.perWater) return 0;
    state.water -= WATER.perWater;
    p.crop.moist = SEASONS[state.season].moistSeconds;
    state.gardener.watering = 0.45;
    return EVENT_WATER;
  }

  function harvestAt(index) {
    const p = plots[index];
    if (!p.crop || p.crop.withered || p.crop.growth < 1) return 0;
    const type = p.crop.type;
    state.combo = state.comboTimer > 0 ? Math.min(COMBO_MAX, state.combo + 1) : 1;
    state.comboTimer = COMBO_WINDOW;
    const price = CROPS[type].sell * state.combo;
    state.coins += price;
    state.harvest[type] += 1;
    addFloater(p.cx, p.cy - 46, `+${price}`, state.combo > 1 ? '#ffd166' : '#fff8e7');
    p.crop = null;
    return EVENT_HARVEST;
  }

  function clearAt(index) {
    const p = plots[index];
    if (!p.crop) return 0;
    if (p.crop.pest > 0) {
      p.crop.pest = 0;
      return EVENT_CLEAR;
    }
    if (p.crop.weed) {
      p.crop.weed = false;
      return EVENT_CLEAR;
    }
    if (p.crop.withered) {
      p.crop = null;
      return EVENT_CLEAR;
    }
    return 0;
  }

  // The context action on a plot: clear a pest/weed/withered crop first, then
  // harvest, then water, then plant. Returns the event flag (0 if nothing applied).
  function tendPlot(index) {
    if (index < 0) return 0;
    const p = plots[index];
    if (p.crop && (p.crop.pest > 0 || p.crop.weed || p.crop.withered)) return clearAt(index);
    if (p.crop && p.crop.growth >= 1) return harvestAt(index);
    if (p.crop) return waterAt(index);
    return plantAt(index);
  }

  function spawnPest() {
    const candidates = [];
    for (let i = 0; i < plots.length; i += 1) {
      const c = plots[i].crop;
      if (c && !c.withered && c.pest === 0) candidates.push(i);
    }
    if (candidates.length === 0) return 0;
    const pick = candidates[Math.floor(random.next() * candidates.length)];
    plots[pick].crop.pest = 0.001;
    addFloater(plots[pick].cx, plots[pick].cy - 46, 'Aphids!', '#e1bee7');
    return EVENT_PEST;
  }

  function spawnWeed() {
    const candidates = [];
    for (let i = 0; i < plots.length; i += 1) {
      const c = plots[i].crop;
      if (!c || !c.weed) candidates.push(i);
    }
    if (candidates.length === 0) return 0;
    const pick = candidates[Math.floor(random.next() * candidates.length)];
    if (plots[pick].crop) plots[pick].crop.weed = true;
    else plots[pick].crop = { type: null, growth: 0, moist: 0, pest: 0, weed: true, withered: false, matureTime: 0 };
    return 0;
  }

  function nextSeason() {
    state.season += 1;
    state.day = 1;
    state.dayClock = 0;
    if (state.season >= SEASONS.length) {
      state.over = state.coins >= TARGET_COINS ? 'win' : 'lose';
      return EVENT_OVER;
    }
    for (const type of CROP_ORDER) state.seeds[type] += SEASON_RESTOCK[type];
    const s = SEASONS[state.season];
    state.banner = { text: `${s.name} HAS COME`, sub: s.name === 'SUMMER' ? 'Crops grow faster — but the soil dries out sooner.' : 'Pumpkins love the cool air. The festival is near.', t: 3 };
    return EVENT_SEASON;
  }

  /**
   * One fixed step. `input` is { ax, ay, mouse: {x, y, clicked} | null,
   * action, buy, seed } where action/buy are edge booleans and seed is the
   * newly picked seed index (or -1). With `harmless` set (the title screen's
   * backdrop) crops grow and the day drifts, but nothing spawns, nothing
   * withers and the season never changes.
   */
  function step(dt, input, harmless) {
    let events = 0;
    const g = state.gardener;
    state.elapsed += dt;
    if (g.watering > 0) g.watering = Math.max(0, g.watering - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    for (const f of state.floaters) f.t -= dt;
    state.floaters = state.floaters.filter((f) => f.t > 0);
    if (state.banner) {
      state.banner.t -= dt;
      if (state.banner.t <= 0) state.banner = null;
    }

    // --- movement ------------------------------------------------------------
    let ax = input ? input.ax : 0;
    let ay = input ? input.ay : 0;
    if (input && input.mouse && input.mouse.clicked && ax === 0 && ay === 0) {
      // Clicked somewhere empty: walk toward it.
      const dx = input.mouse.x - g.x;
      const dy = input.mouse.y - g.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 12) {
        ax = dx / d;
        ay = dy / d;
      }
    }
    const moving = ax !== 0 || ay !== 0;
    g.moving = moving;
    if (moving) {
      if (ax !== 0) g.face = ax > 0 ? 1 : -1;
      g.x = Math.min(GARDEN_BOUNDS.x1, Math.max(GARDEN_BOUNDS.x0, g.x + ax * GARDENER.speed * dt));
      g.y = Math.min(GARDEN_BOUNDS.y1, Math.max(GARDEN_BOUNDS.y0, g.y + ay * GARDENER.speed * dt));
    }

    // --- commands ------------------------------------------------------------
    if (input && !harmless) {
      if (input.seed >= 0) state.selected = input.seed;
      if (input.buy) {
        const type = CROP_ORDER[state.selected];
        if (state.coins >= CROPS[type].buy) {
          state.coins -= CROPS[type].buy;
          state.seeds[type] += 1;
          events |= EVENT_BUY;
        }
      }
      if (input.action) {
        let target = -1;
        if (input.mouse && input.mouse.clicked) target = nearestPlot(input.mouse.x, input.mouse.y, 110);
        if (target < 0) target = nearestPlot(g.x, g.y, 78);
        events |= tendPlot(target);
      }
    }

    // --- water ---------------------------------------------------------------
    state.water = Math.min(WATER.max, state.water + WATER.trickle * dt);
    const wellDx = g.x - WELL.x;
    const wellDy = g.y - WELL.y;
    if (Math.sqrt(wellDx * wellDx + wellDy * wellDy) < 96) {
      state.water = Math.min(WATER.max, state.water + WATER.wellRate * dt);
    }

    // --- growth --------------------------------------------------------------
    const season = SEASONS[Math.min(state.season, SEASONS.length - 1)];
    for (const p of plots) {
      const c = p.crop;
      if (!c || !c.type) continue;
      if (c.moist > 0) c.moist = Math.max(0, c.moist - dt);
      if (c.withered) continue;
      if (c.pest > 0) {
        c.pest += dt;
        if (c.pest > PEST_WITHER_SECONDS) {
          c.withered = true;
          addFloater(p.cx, p.cy - 46, 'Withered!', '#ffab91');
        }
        continue;
      }
      if (c.growth < 1) {
        const rate = (1 / CROPS[c.type].growSeconds)
          * season.growth[c.type]
          * (c.moist > 0 ? 1.6 : 0.35)
          * (c.weed ? 0.5 : 1);
        c.growth = Math.min(1, c.growth + rate * dt);
      } else {
        c.matureTime += dt;
        if (!harmless && c.matureTime > WITHER_SECONDS) {
          c.withered = true;
          addFloater(p.cx, p.cy - 46, 'Withered!', '#ffab91');
        }
      }
    }

    if (harmless) return events;

    // --- pests & weeds --------------------------------------------------------
    state.pestTimer -= dt;
    if (state.pestTimer <= 0) {
      events |= spawnPest();
      state.pestTimer = 18 + random.next() * 8;
    }
    state.weedTimer -= dt;
    if (state.weedTimer <= 0) {
      spawnWeed();
      state.weedTimer = 14 + random.next() * 6;
    }

    // --- day & season clock ---------------------------------------------------
    state.dayClock += dt;
    if (state.dayClock >= season.daySeconds) {
      state.dayClock -= season.daySeconds;
      state.day += 1;
      if (state.day > season.days) events |= nextSeason();
    }
    return events;
  }

  reset();
  return { state, reset, step, tendPlot, nearestPlot };
}
