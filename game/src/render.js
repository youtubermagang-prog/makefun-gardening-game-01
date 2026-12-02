// TERAS KEBUN — the renderer. All art is drawn shapes on one canvas: a terraced
// hillside at golden hour, soil beds, crops at four growth stages, the gardener
// with a watering can, the well, and the HUD (coins, season calendar, seed and
// harvest inventories, water gauge). The world stays untouched: this file only
// paints state.
import { COLORS, CROPS, CROP_ORDER, FIELD, SEASONS, TARGET_COINS, TERRACES, WELL } from './config.js';
import { plotRect } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CLOUDS = [
  { x: 180, y: 74, s: 1.0, v: 6 },
  { x: 620, y: 46, s: 0.7, v: 9 },
  { x: 1020, y: 96, s: 1.25, v: 4.5 },
];

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function ellipse(g, x, y, rx, ry) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.closePath();
}

function leaf(g, x, y, len, angle, color) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(len / 2, 0, len / 2, len / 4.2, 0, 0, Math.PI * 2);
  g.closePath();
  g.fill();
  g.restore();
}

function cropStage(crop) {
  if (!crop || !crop.type) return -1;
  if (crop.withered) return 9;
  if (crop.growth < 0.05) return 0;
  if (crop.growth < 0.4) return 1;
  if (crop.growth < 0.8) return 2;
  return 3;
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function drawSky(state) {
    // After the final season the index runs past the list; keep the last sky.
    const season = SEASONS[Math.min(state.season, SEASONS.length - 1)];
    const grad = ctx.createLinearGradient(0, 0, 0, 200);
    grad.addColorStop(0, season.sky[0]);
    grad.addColorStop(1, season.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, 200);
    // Sun with a soft glow.
    const sx = 1120;
    const sy = 66;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 90);
    glow.addColorStop(0, 'rgba(255, 236, 160, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 214, 110, 0.45)');
    glow.addColorStop(1, 'rgba(255, 214, 110, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 95, sy - 95, 190, 190);
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
    for (const c of CLOUDS) {
      const x = ((c.x + state.elapsed * c.v) % 1420) - 70;
      const s = c.s;
      ellipse(ctx, x, c.y, 52 * s, 15 * s);
      ctx.fill();
      ellipse(ctx, x + 30 * s, c.y - 9 * s, 34 * s, 13 * s);
      ctx.fill();
      ellipse(ctx, x - 34 * s, c.y - 5 * s, 28 * s, 11 * s);
      ctx.fill();
    }
    // Distant hills.
    ctx.fillStyle = season.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 200);
    ctx.quadraticCurveTo(240, 118, 520, 178);
    ctx.quadraticCurveTo(820, 228, 1080, 158);
    ctx.quadraticCurveTo(1200, 132, 1280, 168);
    ctx.lineTo(1280, 200);
    ctx.lineTo(0, 200);
    ctx.fill();
    ctx.fillStyle = season.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 200);
    ctx.quadraticCurveTo(320, 152, 640, 192);
    ctx.quadraticCurveTo(960, 226, 1280, 172);
    ctx.lineTo(1280, 200);
    ctx.lineTo(0, 200);
    ctx.fill();
  }

  function drawCrop(cx, cy, crop) {
    const stage = cropStage(crop);
    if (stage === 0) {
      // Just sown: three seed dots in the furrow.
      ctx.fillStyle = '#3d2a18';
      for (const dx of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + 8, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (stage === 9) {
      // Withered: brown drooping stems.
      ctx.strokeStyle = '#8d6e3f';
      ctx.lineWidth = 3;
      for (const [dx, lean] of [[-12, -8], [0, 2], [12, 9]]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy + 12);
        ctx.quadraticCurveTo(cx + dx + lean, cy - 6, cx + dx + lean * 1.6, cy - 16);
        ctx.stroke();
      }
      return;
    }
    const t = crop.type;
    if (stage === 1) {
      leaf(ctx, cx - 6, cy + 4, 16, -0.7, COLORS.leafLight);
      leaf(ctx, cx + 6, cy + 4, 16, 0.7, COLORS.leaf);
      ctx.strokeStyle = COLORS.leaf;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 12);
      ctx.lineTo(cx, cy - 4);
      ctx.stroke();
      return;
    }
    if (t === 'tomato') {
      // Bushy tomato plant.
      ctx.fillStyle = COLORS.leaf;
      ellipse(ctx, cx - 14, cy - 2, 16, 11);
      ctx.fill();
      ctx.fillStyle = COLORS.leafLight;
      ellipse(ctx, cx + 12, cy - 8, 15, 11);
      ctx.fill();
      ctx.fillStyle = COLORS.leaf;
      ellipse(ctx, cx + 2, cy - 14, 14, 10);
      ctx.fill();
      if (stage === 2) {
        ctx.fillStyle = COLORS.tomatoGreen;
        for (const [dx, dy] of [[-10, 2], [10, -4], [2, -10]]) {
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = COLORS.tomato;
        for (const [dx, dy] of [[-12, 2], [10, -4], [2, -12], [-2, 6]]) {
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath();
          ctx.arc(cx + dx - 2, cy + dy - 2, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = COLORS.tomato;
        }
      }
    } else if (t === 'carrot') {
      // Feathery carrot tops, orange shoulders peeking out at maturity.
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) leaf(ctx, cx, cy + 10, 26, a, a % 2 === 0 ? COLORS.leaf : COLORS.leafLight);
      if (stage === 3) {
        ctx.fillStyle = COLORS.carrot;
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy + 8);
        ctx.lineTo(cx + 9, cy + 8);
        ctx.lineTo(cx + 4, cy + 20);
        ctx.lineTo(cx - 4, cy + 20);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Pumpkin: big leaves, a winding vine, and the fruit itself.
      ctx.fillStyle = COLORS.leaf;
      ellipse(ctx, cx - 18, cy - 2, 17, 12);
      ctx.fill();
      ctx.fillStyle = COLORS.leafLight;
      ellipse(ctx, cx + 16, cy - 6, 16, 11);
      ctx.fill();
      ctx.strokeStyle = COLORS.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy + 10);
      ctx.quadraticCurveTo(cx, cy - 2, cx + 26, cy + 12);
      ctx.stroke();
      if (stage === 2) {
        ctx.fillStyle = '#9dbb6a';
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = COLORS.pumpkin;
        ctx.beginPath();
        ctx.arc(cx, cy + 6, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c96a12';
        ctx.lineWidth = 2;
        for (const dx of [-7, 0, 7]) {
          ctx.beginPath();
          ctx.moveTo(cx + dx, cy - 8);
          ctx.quadraticCurveTo(cx + dx * 1.3, cy + 6, cx + dx, cy + 20);
          ctx.stroke();
        }
        ctx.strokeStyle = COLORS.leaf;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 10);
        ctx.quadraticCurveTo(cx + 4, cy - 18, cx + 10, cy - 16);
        ctx.stroke();
      }
    }
    // Pest: purple aphids crawling on the plant. Weed: spiky tufts at the corners.
    if (crop.pest > 0) {
      ctx.fillStyle = COLORS.pest;
      for (const [dx, dy] of [[-8, -12], [6, -16], [12, -6]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', cx + 22, cy - 20);
    }
    if (crop.weed) {
      ctx.strokeStyle = COLORS.weed;
      ctx.lineWidth = 2;
      for (const bx of [-58, 58]) {
        for (const a of [-0.6, 0, 0.6]) {
          ctx.beginPath();
          ctx.moveTo(cx + bx, cy + 16);
          ctx.lineTo(cx + bx + Math.sin(a) * 14, cy - 2);
          ctx.stroke();
        }
      }
    }
  }

  function drawTerraces(state) {
    for (let t = 0; t < TERRACES.length; t += 1) {
      const ter = TERRACES[t];
      // Grass strip above the terrace.
      ctx.fillStyle = t === 0 ? COLORS.grass : COLORS.grassDark;
      ctx.fillRect(0, ter.soilY - 26, FIELD.width, 26);
      // Stone retaining wall.
      ctx.fillStyle = COLORS.wall;
      ctx.fillRect(0, ter.soilY, FIELD.width, 14);
      ctx.fillStyle = COLORS.wallDark;
      for (let x = 8; x < FIELD.width; x += 46) ctx.fillRect(x, ter.soilY + 6, 26, 3);
      // Soil bed.
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(0, ter.soilY + 14, FIELD.width, ter.soilH);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      for (let x = 20; x < FIELD.width; x += 90) ctx.fillRect(x, ter.soilY + 20, 44, 4);
    }
    // Plots.
    for (let i = 0; i < state.plots.length; i += 1) {
      const p = state.plots[i];
      const r = plotRect(i);
      const moist = p.crop && p.crop.moist > 0;
      ctx.fillStyle = moist ? COLORS.soilMoist : COLORS.soil;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.18)';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
      // Furrow lines.
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 2;
      for (const fy of [r.y + 20, r.y + 38, r.y + 56]) {
        ctx.beginPath();
        ctx.moveTo(r.x + 10, fy);
        ctx.lineTo(r.x + r.w - 10, fy);
        ctx.stroke();
      }
      if (p.crop) drawCrop(r.cx, r.cy, p.crop);
    }
  }

  function drawWell(state) {
    const { x, y, r } = WELL;
    const near = Math.hypot(state.gardener.x - x, state.gardener.y - y) < 96;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, x, y + r + 4, r + 10, 8);
    ctx.fill();
    // Stone cylinder.
    ctx.fillStyle = '#9a8f80';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f6152';
    ctx.beginPath();
    ctx.arc(x, y, r - 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = near ? '#7fd4ff' : '#2f6f8f';
    ctx.beginPath();
    ctx.arc(x, y, r - 16, 0, Math.PI * 2);
    ctx.fill();
    if (near) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(x - 8, y - 6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 9, y + 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wooden roof on two posts.
    ctx.strokeStyle = '#6d4c2f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - r + 4, y - 6);
    ctx.lineTo(x - r + 4, y - 52);
    ctx.moveTo(x + r - 4, y - 6);
    ctx.lineTo(x + r - 4, y - 52);
    ctx.stroke();
    ctx.fillStyle = '#a34d2d';
    ctx.beginPath();
    ctx.moveTo(x - r - 12, y - 50);
    ctx.lineTo(x, y - 84);
    ctx.lineTo(x + r + 12, y - 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WELL', x, y + r + 22);
  }

  function drawGardener(state) {
    const g = state.gardener;
    const bob = g.moving ? Math.sin(state.elapsed * 14) * 2.5 : 0;
    const f = g.face;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ellipse(ctx, g.x, g.y + 20, 20, 6);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(g.x - 5, g.y + 6);
    ctx.lineTo(g.x - 7, g.y + 18 + bob);
    ctx.moveTo(g.x + 5, g.y + 6);
    ctx.lineTo(g.x + 7, g.y + 18 - bob);
    ctx.stroke();
    // Body: shirt + apron.
    ctx.fillStyle = '#4e9a51';
    roundRect(ctx, g.x - 12, g.y - 10, 24, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#8d6e63';
    roundRect(ctx, g.x - 8, g.y - 4, 16, 14, 5);
    ctx.fill();
    // Head + straw hat.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(g.x, g.y - 18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c97a';
    ellipse(ctx, g.x, g.y - 24, 17, 5);
    ctx.fill();
    ctx.fillStyle = '#d9b45c';
    ctx.beginPath();
    ctx.arc(g.x, g.y - 25, 9, Math.PI, 0);
    ctx.fill();
    // Watering can in the facing hand.
    const canX = g.x + f * 16;
    const canY = g.y + 2;
    ctx.save();
    ctx.translate(canX, canY);
    ctx.rotate(g.watering > 0 ? f * -0.5 : f * 0.12);
    ctx.fillStyle = '#90a4ae';
    roundRect(ctx, -9, -7, 18, 13, 4);
    ctx.fill();
    ctx.strokeStyle = '#78909c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(f * 8, -2);
    ctx.lineTo(f * 17, -8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-f * 9, -4);
    ctx.quadraticCurveTo(-f * 16, -6, -f * 15, 2);
    ctx.stroke();
    ctx.restore();
    // Water droplets while watering.
    if (g.watering > 0) {
      ctx.fillStyle = '#4fc3f7';
      const n = 5;
      for (let i = 0; i < n; i += 1) {
        const t = ((state.elapsed * 3 + i / n) % 1);
        const dx = f * (18 + t * 34);
        const dy = -8 + t * t * 46;
        ctx.beginPath();
        ctx.arc(canX + dx, canY + dy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawFloaters(state) {
    ctx.textAlign = 'center';
    for (const fl of state.floaters) {
      ctx.globalAlpha = Math.min(1, fl.t);
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y - (1.2 - fl.t) * 34);
    }
    ctx.globalAlpha = 1;
  }

  function drawTopBar(state) {
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = COLORS.panelEdge;
    ctx.fillRect(0, 64, FIELD.width, 2);
    // Coins + target.
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(40, 32, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5b00';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('C', 40, 37);
    ctx.fillStyle = COLORS.text;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${state.coins}`, 62, 40);
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`/ ${TARGET_COINS} for the festival`, 118, 39);
    // Season calendar: three chips + day progress.
    const chipW = 108;
    const chipX0 = 480;
    ctx.textAlign = 'center';
    SEASONS.forEach((s, i) => {
      const x = chipX0 + i * (chipW + 10);
      const current = i === state.season;
      ctx.fillStyle = current ? COLORS.gold : 'rgba(255,248,231,0.14)';
      roundRect(ctx, x, 12, chipW, 26, 8);
      ctx.fill();
      ctx.fillStyle = current ? '#5d4300' : COLORS.dimText;
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText(s.name, x + chipW / 2, 30);
    });
    const season = SEASONS[Math.min(state.season, SEASONS.length - 1)];
    const prog = (state.day - 1 + state.dayClock / season.daySeconds) / season.days;
    ctx.fillStyle = 'rgba(255,248,231,0.18)';
    roundRect(ctx, chipX0, 44, chipW * 3 + 20, 8, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    roundRect(ctx, chipX0, 44, (chipW * 3 + 20) * Math.min(1, prog), 8, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(`DAY ${state.day} / ${season.days}`, chipX0 + (chipW * 3 + 20) / 2, 40 + 20);
    // Right: harvest total + combo.
    const total = state.harvest.tomato + state.harvest.carrot + state.harvest.pumpkin;
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.text;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`HARVEST ${total}`, 1252, 32);
    if (state.comboTimer > 0 && state.combo > 1) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(`COMBO x${state.combo}`, 1252, 52);
    }
  }

  function drawBottomBar(state) {
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(0, 648, FIELD.width, 72);
    ctx.fillStyle = COLORS.panelEdge;
    ctx.fillRect(0, 648, FIELD.width, 2);
    // Seed cards.
    ctx.textAlign = 'left';
    CROP_ORDER.forEach((type, i) => {
      const x = 24 + i * 176;
      const selected = state.selected === i;
      ctx.fillStyle = selected ? 'rgba(255,209,102,0.28)' : 'rgba(255,248,231,0.08)';
      roundRect(ctx, x, 658, 164, 52, 9);
      ctx.fill();
      ctx.strokeStyle = selected ? COLORS.gold : 'rgba(255,248,231,0.2)';
      ctx.lineWidth = selected ? 2.5 : 1.5;
      roundRect(ctx, x, 658, 164, 52, 9);
      ctx.stroke();
      ctx.fillStyle = COLORS.dimText;
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(CROPS[type].key, x + 10, 676);
      ctx.fillStyle = COLORS.text;
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(CROPS[type].name, x + 28, 678);
      ctx.fillStyle = state.seeds[type] > 0 ? COLORS.text : '#ffab91';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(`seeds x${state.seeds[type]}`, x + 28, 698);
      ctx.fillStyle = COLORS.dimText;
      ctx.textAlign = 'right';
      ctx.fillText(`B: ${CROPS[type].buy}c`, x + 154, 698);
      ctx.textAlign = 'left';
    });
    // Harvest inventory.
    const hx = 560;
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('HARVESTED', hx, 676);
    CROP_ORDER.forEach((type, i) => {
      const x = hx + i * 92;
      ctx.fillStyle = type === 'tomato' ? COLORS.tomato : type === 'carrot' ? COLORS.carrot : COLORS.pumpkin;
      ctx.beginPath();
      ctx.arc(x + 10, 694, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.text;
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText(`x${state.harvest[type]}`, x + 22, 699);
    });
    // Water gauge.
    const wx = 940;
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('WATER', wx, 676);
    ctx.fillStyle = 'rgba(255,248,231,0.16)';
    roundRect(ctx, wx, 684, 240, 14, 7);
    ctx.fill();
    ctx.fillStyle = COLORS.water;
    roundRect(ctx, wx, 684, 240 * (state.water / 100), 14, 7);
    ctx.fill();
    ctx.fillStyle = COLORS.text;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(state.water)}`, wx + 268, 697);
    ctx.textAlign = 'left';
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const a = Math.min(1, state.banner.t);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(30, 46, 20, 0.55)';
    roundRect(ctx, 390, 268, 500, 92, 14);
    ctx.fill();
    ctx.fillStyle = COLORS.banner;
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText(state.banner.text, 640, 306);
    ctx.fillStyle = COLORS.dimText;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(state.banner.sub, 640, 334);
    ctx.globalAlpha = 1;
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(20, 32, 14, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '700 64px system-ui, sans-serif';
    ctx.fillText(title, 640, 300);
    ctx.fillStyle = COLORS.text;
    ctx.font = '600 20px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, 640, 344 + i * 30));
  }

  function draw(state, screen, best) {
    drawSky(state);
    drawTerraces(state);
    drawWell(state);
    drawGardener(state);
    drawFloaters(state);
    drawTopBar(state);
    drawBottomBar(state);
    drawBanner(state);
    if (screen === SCREEN_TITLE) {
      overlay('TERAS KEBUN', [
        'A terrace garden on a golden hillside.',
        'Plant, water and harvest through Spring, Summer and Autumn —',
        `earn ${TARGET_COINS} coins before the festival, and mind the aphids!`,
        '',
        'WASD / arrows walk  •  SPACE tend the plot  •  1 2 3 pick a seed',
        'B buy a seed  •  click a plot to tend it  •  P pause  •  M mute',
        '',
        'Press SPACE or click to start',
        best > 0 ? `Best harvest: ${best} coins` : '',
      ], COLORS.gold);
    } else if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P to keep gardening.'], COLORS.text);
    } else if (screen === SCREEN_OVER) {
      const win = state.over === 'win';
      const total = state.harvest.tomato + state.harvest.carrot + state.harvest.pumpkin;
      overlay(win ? 'HARVEST FESTIVAL!' : 'SEASON OVER', [
        win
          ? 'You grew a feast — the whole village is celebrating!'
          : `The festival needed ${TARGET_COINS} coins — you grew ${state.coins}.`,
        '',
        `Coins earned: ${state.coins}   •   Crops harvested: ${total}`,
        `Tomatoes ${state.harvest.tomato}  •  Carrots ${state.harvest.carrot}  •  Pumpkins ${state.harvest.pumpkin}`,
        best > 0 ? `Best harvest: ${best} coins` : '',
        '',
        'Press SPACE to play again',
      ], win ? COLORS.gold : '#ffab91');
    }
  }

  return { draw };
}
