import { drawPlantSprite } from './renderPlants';
import {
  RenderSettings,
  SpriteDrawOpts,
  ZombieDrawOpts,
  darkenHex,
  drawRivetedPlate,
  drawShadedCircle,
  makeLinearShade,
} from './renderTypes';
import { drawWorldBaseHouse, drawWorldMowerGraphic } from './renderWorldHouses';
import { drawStaticHorizonLayer, drawWorldTile, getWorldTheme } from './renderWorlds';
import { drawArmorPieceGeometry, drawZombieSprite } from './renderZombies';
import {
  CANVAS_H,
  CANVAS_W,
  CELL_W,
  COLS,
  GRID_ORIGIN_X,
  getSimGridMetrics,
} from './rules';
import { getQualityDpr } from './settings';
import type { EnemyId, GameSimulationState, PlantId } from './types';
import {
  CustomWorkshopPlant,
  CustomWorkshopZombie,
  ModularFusionConfig,
  ModularPartSlot,
  PlantWardrobeConfig,
  ZombatarWardrobeConfig,
  getWorkshopPlant,
  getWorkshopSpriteDataUrl,
  getWorkshopZombie,
  isWorkshopPlantId,
  isWorkshopZombieId,
} from './workshopData';

type SurfaceCanvas = OffscreenCanvas | HTMLCanvasElement;

function createOffscreenSurface(w: number, h: number): SurfaceCanvas | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  return null;
}

function get2dContext(surface: SurfaceCanvas): CanvasRenderingContext2D | null {
  return surface.getContext('2d') as CanvasRenderingContext2D | null;
}

// ==========================================
// 0. ASYNC IMAGEBITMAP CACHE FOR CUSTOM WORKSHOP PNG SPRITES
// ==========================================
type DecodedSpriteEntry =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; img: CanvasImageSource; w: number; h: number };

const workshopBitmapCache = new Map<string, DecodedSpriteEntry>();

export function getOrDecodeWorkshopBitmap(key: string, dataUrl?: string): DecodedSpriteEntry | null {
  if (!dataUrl || typeof window === 'undefined') return null;
  const sig = `${key}:${dataUrl.length}:${dataUrl.slice(-16)}`;
  const cached = workshopBitmapCache.get(sig);
  if (cached) return cached;

  workshopBitmapCache.set(sig, { status: 'loading' });
  const img = new Image();
  img.onload = () => {
    const w = img.naturalWidth || 64;
    const h = img.naturalHeight || 64;
    if (typeof createImageBitmap === 'function') {
      createImageBitmap(img)
        .then((bmp) => {
          workshopBitmapCache.set(sig, { status: 'ready', img: bmp, w, h });
        })
        .catch(() => {
          workshopBitmapCache.set(sig, { status: 'ready', img, w, h });
        });
    } else {
      workshopBitmapCache.set(sig, { status: 'ready', img, w, h });
    }
  };
  img.onerror = () => {
    workshopBitmapCache.set(sig, { status: 'failed' });
  };
  img.src = dataUrl;
  return workshopBitmapCache.get(sig) ?? null;
}

function drawTintedSurfaceOrVector(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tintColor: string,
  tintStrength: number,
  drawContent: (subCtx: CanvasRenderingContext2D) => void,
): void {
  const scratch = createOffscreenSurface(w, h);
  if (!scratch) {
    drawContent(ctx);
    return;
  }
  const sub = get2dContext(scratch);
  if (!sub) {
    drawContent(ctx);
    return;
  }
  drawContent(sub);
  if (tintStrength > 0.02) {
    sub.save();
    sub.globalCompositeOperation = 'source-atop';
    sub.globalAlpha = Math.min(0.85, tintStrength);
    sub.fillStyle = tintColor;
    sub.fillRect(0, 0, w, h);
    sub.restore();
  }
  ctx.drawImage(scratch as CanvasImageSource, 0, 0);
}

// ==========================================
// 1. MULTI-LAYER STATIC BACKDROP + GRID CACHE
// ==========================================
interface BgCacheEntry {
  key: string;
  surface: SurfaceCanvas;
  dpr: number;
}

let cachedBg: BgCacheEntry | null = null;

function computeStaticGridSig(sim: GameSimulationState): string {
  const { rows } = getSimGridMetrics(sim);
  let sig = `${rows}|${sim.workshopTimeOfDay ?? ''}|${sim.workshopTileStyle ?? ''}|${sim.workshopSkyColor ?? ''}|${sim.workshopGrassTint ?? ''}|${(sim.laneTerrains ?? []).join(',')}|`;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = sim.grid[r]?.[c];
      if (!cell) continue;
      sig += cell.hasWater ? 'W' : 'G';
      if (cell.hasBoostTile) sig += 'B';
      if (cell.hasPowerTile || cell.powerTileSymbol) sig += cell.powerTileSymbol ?? 'P';
      if (cell.hasMineCart) sig += 'M';
      sig += '|';
    }
  }
  return sig;
}

function drawStaticWorldAndGrid(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulationState,
): void {
  const th = getWorldTheme(sim.worldId);
  const { rows, originY, cellH } = getSimGridMetrics(sim);

  ctx.fillStyle = sim.timeOfDay === 'night' ? '#0f172a' : th.rightMarginCol;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // 1) Custom Sky Gradient + World-Specific Horizon Silhouettes
  drawStaticHorizonLayer(ctx, sim);

  if (sim.workshopSkyColor) {
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = sim.workshopSkyColor;
    ctx.fillRect(0, 0, CANVAS_W, originY + 8);
    ctx.restore();
  }

  // 2) Themed Left Patio & Masonry Curb Border
  ctx.fillStyle = makeLinearShade(ctx, 0, originY, GRID_ORIGIN_X, originY, th.patioBg);
  ctx.fillRect(0, originY, GRID_ORIGIN_X, rows * cellH + 65);
  ctx.strokeStyle = th.patioLine;
  ctx.lineWidth = 1.6;
  for (let rowIdx = 0; rowIdx * 36 < rows * cellH + 60; rowIdx++) {
    const fy = originY + rowIdx * 36;
    ctx.beginPath();
    ctx.moveTo(0, fy);
    ctx.lineTo(GRID_ORIGIN_X - 8, fy);
    ctx.stroke();
    const vx = rowIdx % 2 === 0 ? GRID_ORIGIN_X * 0.48 : GRID_ORIGIN_X * 0.28;
    ctx.beginPath();
    ctx.moveTo(vx, fy);
    ctx.lineTo(vx, fy + 36);
    ctx.stroke();
  }
  drawRivetedPlate(ctx, GRID_ORIGIN_X - 10, originY, 10, rows * cellH, 2, th.patioBg, th.patioLine, 1.6);

  // 3) 38 Bespoke Left-Side Architectural Bases (no recycled red-roof template)
  drawWorldBaseHouse(ctx, sim);

  // Right zombie spawn margin
  ctx.fillStyle = sim.timeOfDay === 'night' ? darkenHex(th.rightMarginCol, 0.35) : th.rightMarginCol;
  ctx.fillRect(
    GRID_ORIGIN_X + COLS * CELL_W,
    originY,
    CANVAS_W - (GRID_ORIGIN_X + COLS * CELL_W),
    rows * cellH + 65,
  );

  // 4) Static Textured Board Tiles (5x9 or 6x9) + Lane Terrains + Boost/Power Tiles + Mine Rails
  for (let r = 0; r < rows; r++) {
    const terrain = sim.laneTerrains?.[r] ?? 'grass';
    for (let c = 0; c < COLS; c++) {
      const x = GRID_ORIGIN_X + c * CELL_W;
      const y = originY + r * cellH;
      const cell = sim.grid[r]?.[c];
      if (!cell) continue;

      if (rows === 6) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, cellH / 104);
        drawWorldTile(ctx, sim.worldId, r, c, 0, 0, cell.hasWater || terrain === 'water', sim.workshopTileStyle);
        ctx.restore();
      } else {
        drawWorldTile(ctx, sim.worldId, r, c, x, y, cell.hasWater || terrain === 'water', sim.workshopTileStyle);
      }

      if (terrain === 'roof') {
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(180, 83, 9, 0.42)' : 'rgba(146, 64, 14, 0.46)';
        ctx.fillRect(x, y, CELL_W, cellH);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 2, y + 2, CELL_W - 4, cellH - 4);
      } else if (terrain === 'sand') {
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(217, 119, 6, 0.28)' : 'rgba(245, 158, 11, 0.24)';
        ctx.fillRect(x, y, CELL_W, cellH);
      }

      if (sim.workshopGrassTint && terrain !== 'water') {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = sim.workshopGrassTint;
        ctx.fillRect(x, y, CELL_W, cellH);
        ctx.restore();
      }

      if (cell.hasBoostTile) {
        ctx.strokeStyle = th.accent;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 5, y + 5, CELL_W - 10, cellH - 10);
      }
      if (cell.hasPowerTile || cell.powerTileSymbol) {
        const sym = cell.powerTileSymbol;
        const borderCol = sym === 'beta' ? '#f472b6' : sym === 'gamma' ? '#facc15' : '#22d3ee';
        const fillCol = sym === 'beta' ? 'rgba(244,114,182,0.22)' : sym === 'gamma' ? 'rgba(250,204,21,0.22)' : 'rgba(34,211,238,0.22)';
        ctx.save();
        ctx.fillStyle = fillCol;
        ctx.fillRect(x + 8, y + 8, CELL_W - 16, cellH - 16);
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2.6;
        ctx.strokeRect(x + 8, y + 8, CELL_W - 16, cellH - 16);
        ctx.beginPath();
        ctx.arc(x + CELL_W / 2, y + cellH / 2, 22, 0, Math.PI * 2);
        ctx.stroke();
        if (sym) {
          ctx.fillStyle = borderCol;
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sym === 'alpha' ? 'α' : sym === 'beta' ? 'β' : 'γ', x + 20, y + 20);
        }
        ctx.restore();
      }
      if (cell.hasMineCart) {
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 15, y);
        ctx.lineTo(x + 15, y + cellH);
        ctx.moveTo(x + CELL_W - 15, y);
        ctx.lineTo(x + CELL_W - 15, y + cellH);
        ctx.stroke();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        for (let ry = y + 12; ry < y + cellH; ry += 18) {
          ctx.beginPath();
          ctx.moveTo(x + 11, ry);
          ctx.lineTo(x + CELL_W - 11, ry);
          ctx.stroke();
        }
      }
    }
  }
}

export function blitStaticBackground(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulationState,
  renderSettings?: RenderSettings,
): boolean {
  const isPerf = renderSettings?.quality === 'performance';
  const dpr = isPerf ? 1 : getQualityDpr(renderSettings?.quality ?? 'standard');
  const key = `${sim.worldId}|${sim.timeOfDay}|${dpr}|${computeStaticGridSig(sim)}`;

  if (!cachedBg || cachedBg.key !== key) {
    const surface = createOffscreenSurface(CANVAS_W * dpr, CANVAS_H * dpr);
    if (!surface) return false;
    const bgCtx = get2dContext(surface);
    if (!bgCtx) return false;
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawStaticWorldAndGrid(bgCtx, sim);
    cachedBg = { key, surface, dpr };
  }

  ctx.drawImage(cachedBg.surface as CanvasImageSource, 0, 0, CANVAS_W, CANVAS_H);
  return true;
}

// ==========================================
// 2. BOUNDED LRU SPRITE ATLAS CACHE
// ==========================================
interface AtlasEntry {
  surface: SurfaceCanvas;
  w: number;
  h: number;
  anchorX: number;
  anchorY: number;
}

const MAX_ATLAS_ENTRIES = 420;
const TWO_PI = Math.PI * 2;
const spriteAtlas = new Map<string, AtlasEntry>();

function touchOrInsertAtlas(key: string, entry: AtlasEntry): void {
  if (spriteAtlas.size >= MAX_ATLAS_ENTRIES) {
    let removeCount = Math.floor(MAX_ATLAS_ENTRIES * 0.25);
    for (const k of spriteAtlas.keys()) {
      spriteAtlas.delete(k);
      removeCount--;
      if (removeCount <= 0) break;
    }
  }
  spriteAtlas.set(key, entry);
}

function getOrBakeAtlas(
  key: string,
  w: number,
  h: number,
  anchorX: number,
  anchorY: number,
  dpr: number,
  renderFn: (subCtx: CanvasRenderingContext2D) => void,
): AtlasEntry | null {
  const existing = spriteAtlas.get(key);
  if (existing) {
    spriteAtlas.delete(key);
    spriteAtlas.set(key, existing);
    return existing;
  }

  const surface = createOffscreenSurface(w * dpr, h * dpr);
  if (!surface) return null;
  const subCtx = get2dContext(surface);
  if (!subCtx) return null;
  subCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderFn(subCtx);

  const entry: AtlasEntry = { surface, w, h, anchorX, anchorY };
  touchOrInsertAtlas(key, entry);
  return entry;
}

function drawPassiveFxRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  fx: string,
  time: number,
): void {
  if (fx === 'none') return;
  const color =
    fx === 'fire'
      ? '#f97316'
      : fx === 'ice'
      ? '#38bdf8'
      : fx === 'poison'
      ? '#a855f7'
      : fx === 'electric'
      ? '#22d3ee'
      : '#fde047';
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
  ctx.save();
  ctx.globalAlpha = 0.22 + pulse * 0.2;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(x, y + 20 * scale, 26 * scale, 10 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const ang = time * 2.4 + (i * Math.PI * 2) / 3;
    const ox = x + Math.cos(ang) * 24 * scale;
    const oy = y - 6 * scale + Math.sin(ang * 1.4) * 14 * scale;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox, oy, 2.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawModularSlotPart(
  ctx: CanvasRenderingContext2D,
  slot: ModularPartSlot | undefined,
  slotName: 'base' | 'arms' | 'head' | 'eyes',
  x: number,
  y: number,
  scale: number,
  isPlant: boolean,
  plantOpts?: SpriteDrawOpts,
  zombieOpts?: ZombieDrawOpts,
): void {
  if (!slot || !slot.enabled || !slot.sourceId) return;
  const partScale = scale * Math.max(0.5, Math.min(1.6, slot.scale || 1));
  const ox = x + (slot.offsetX || 0) * scale;
  const oy = y + (slot.offsetY || 0) * scale;
  const w = 152;
  const h = 160;

  ctx.save();
  ctx.translate(ox - w / 2, oy - h * 0.56);

  // Clip region per modular slot so parts fuse cleanly without clutter
  ctx.beginPath();
  if (slotName === 'base') {
    ctx.rect(0, h * 0.52, w, h * 0.48);
  } else if (slotName === 'head') {
    ctx.rect(w * 0.14, 0, w * 0.72, h * 0.58);
  } else if (slotName === 'eyes') {
    ctx.rect(w * 0.28, h * 0.24, w * 0.44, h * 0.24);
  } else {
    // arms / accessory lateral wings
    ctx.rect(0, h * 0.22, w * 0.34, h * 0.58);
    ctx.rect(w * 0.66, h * 0.22, w * 0.34, h * 0.58);
  }
  ctx.clip();

  drawTintedSurfaceOrVector(ctx, w, h, slot.tintColor || '#ffffff', slot.tintStrength ?? 0, (sub) => {
    if (isPlant) {
      drawPlantSprite(sub, slot.sourceId as PlantId, w / 2, h * 0.56, partScale, {
        ...(plantOpts ?? { time: 0 }),
        hitFlash: false,
      });
    } else {
      drawZombieSprite(sub, slot.sourceId as EnemyId, w / 2, h * 0.64, partScale, {
        ...(zombieOpts ?? { time: 0 }),
        hitFlash: false,
      });
    }
  });
  ctx.restore();
}

function drawModularFusionLayer(
  ctx: CanvasRenderingContext2D,
  fusion: ModularFusionConfig | undefined,
  slotOrder: Array<'base' | 'arms' | 'head' | 'eyes'>,
  x: number,
  y: number,
  scale: number,
  isPlant: boolean,
  plantOpts?: SpriteDrawOpts,
  zombieOpts?: ZombieDrawOpts,
): void {
  if (!fusion) return;
  for (const sName of slotOrder) {
    drawModularSlotPart(ctx, fusion[sName], sName, x, y, scale, isPlant, plantOpts, zombieOpts);
  }
}

function drawPlantPot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  pot: PlantWardrobeConfig['pot'],
): void {
  if (!pot || pot === 'none') return;
  const fill = pot === 'ice' ? '#38bdf8' : pot === 'lava' ? '#dc2626' : '#b45309';
  const rim = pot === 'ice' ? '#bae6fd' : pot === 'lava' ? '#f97316' : '#d97706';
  const stroke = pot === 'ice' ? '#0369a1' : pot === 'lava' ? '#450a0a' : '#451a03';
  ctx.save();
  ctx.translate(x, y + 20 * s);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20 * s, -4 * s);
  ctx.lineTo(20 * s, -4 * s);
  ctx.lineTo(14 * s, 16 * s);
  ctx.lineTo(-14 * s, 16 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.roundRect(-23 * s, -10 * s, 46 * s, 8 * s, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPlantWardrobeFront(
  ctx: CanvasRenderingContext2D,
  custom: CustomWorkshopPlant,
  x: number,
  y: number,
  s: number,
  time: number,
  attackAnim: number,
): void {
  const wb = custom.wardrobe;
  if (wb) {
    // Head tint aura
    if ((wb.headTintStrength ?? 0) > 0.04) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.42, wb.headTintStrength * 0.5);
      ctx.fillStyle = wb.headTint;
      ctx.beginPath();
      ctx.arc(x, y - 10 * s, 20 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Cape behind/under shoulders
    if (wb.accessory === 'cape') {
      ctx.save();
      ctx.fillStyle = wb.accessoryColor || '#dc2626';
      ctx.strokeStyle = darkenHex(wb.accessoryColor || '#dc2626', 0.45);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - 16 * s, y + 2 * s);
      ctx.lineTo(x - 28 * s, y + 28 * s);
      ctx.lineTo(x + 12 * s, y + 26 * s);
      ctx.lineTo(x + 12 * s, y + 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Eye expression overlay
    if (wb.eyes !== 'default') {
      ctx.save();
      const ex = x + 4 * s;
      const ey = y - 14 * s;
      if (wb.eyes === 'sunglasses') {
        ctx.fillStyle = '#09090b';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.4;
        ctx.fillRect(ex - 13 * s, ey - 5 * s, 12 * s, 8 * s);
        ctx.strokeRect(ex - 13 * s, ey - 5 * s, 12 * s, 8 * s);
        ctx.fillRect(ex + 2 * s, ey - 5 * s, 12 * s, 8 * s);
        ctx.strokeRect(ex + 2 * s, ey - 5 * s, 12 * s, 8 * s);
      } else if (wb.eyes === 'laser') {
        drawShadedCircle(ctx, ex - 6 * s, ey, 4 * s, '#ef4444', '#7f1d1d', 1, false);
        drawShadedCircle(ctx, ex + 6 * s, ey, 4 * s, '#ef4444', '#7f1d1d', 1, false);
        ctx.strokeStyle = 'rgba(239,68,68,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ex + 6 * s, ey);
        ctx.lineTo(ex + 28 * s, ey - 2 * s);
        ctx.stroke();
      } else if (wb.eyes === 'mask') {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(ex - 14 * s, ey - 6 * s, 28 * s, 10 * s, 4);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(ex - 6 * s, ey - 1 * s, 2.8 * s, 0, Math.PI * 2);
        ctx.arc(ex + 6 * s, ey - 1 * s, 2.8 * s, 0, Math.PI * 2);
        ctx.fill();
      } else if (wb.eyes === 'angry' || wb.eyes === 'thick_brows' || wb.eyes === 'determined') {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = wb.eyes === 'thick_brows' ? 3.5 * s : 2.4 * s;
        ctx.beginPath();
        ctx.moveTo(ex - 12 * s, ey - 8 * s);
        ctx.lineTo(ex - 2 * s, wb.eyes === 'determined' ? ey - 5 * s : ey - 3 * s);
        ctx.moveTo(ex + 12 * s, ey - 8 * s);
        ctx.lineTo(ex + 2 * s, wb.eyes === 'determined' ? ey - 5 * s : ey - 3 * s);
        ctx.stroke();
      } else if (wb.eyes === 'happy') {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.arc(ex - 6 * s, ey, 4 * s, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex + 6 * s, ey, 4 * s, Math.PI, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Accessory overlay
    const accCol = wb.accessoryColor || '#facc15';
    ctx.save();
    if (wb.accessory === 'cap') {
      ctx.fillStyle = accCol;
      ctx.strokeStyle = darkenHex(accCol, 0.4);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y - 24 * s, 16 * s, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(x, y - 26 * s, 22 * s, 5 * s);
    } else if (wb.accessory === 'helmet') {
      ctx.fillStyle = '#4d7c0f';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y - 22 * s, 18 * s, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    } else if (wb.accessory === 'crown') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 13 * s, y - 26 * s);
      ctx.lineTo(x - 10 * s, y - 39 * s);
      ctx.lineTo(x - 3 * s, y - 31 * s);
      ctx.lineTo(x, y - 41 * s);
      ctx.lineTo(x + 4 * s, y - 31 * s);
      ctx.lineTo(x + 11 * s, y - 39 * s);
      ctx.lineTo(x + 13 * s, y - 26 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (wb.accessory === 'scarf') {
      ctx.fillStyle = accCol;
      ctx.beginPath();
      ctx.roundRect(x - 14 * s, y + 3 * s, 28 * s, 8 * s, 4);
      ctx.fill();
      ctx.fillRect(x - 12 * s, y + 8 * s, 7 * s, 14 * s);
    } else if (wb.accessory === 'mustache') {
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.ellipse(x - 5 * s, y - 2 * s, 7 * s, 3.5 * s, -0.25, 0, Math.PI * 2);
      ctx.ellipse(x + 7 * s, y - 2 * s, 7 * s, 3.5 * s, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (wb.accessory === 'ninja_band') {
      ctx.fillStyle = accCol;
      ctx.fillRect(x - 16 * s, y - 24 * s, 32 * s, 6 * s);
      ctx.beginPath();
      ctx.moveTo(x - 16 * s, y - 22 * s);
      ctx.lineTo(x - 28 * s, y - 18 * s + Math.sin(time * 6) * 3 * s);
      ctx.lineTo(x - 26 * s, y - 13 * s + Math.sin(time * 6) * 3 * s);
      ctx.closePath();
      ctx.fill();
    } else if (wb.accessory === 'elemental_aura') {
      drawPassiveFxRing(ctx, x, y, s * 1.15, 'electric', time * 1.3);
    }
    ctx.restore();
  }

  // Melee active strike arc when attacking
  if (custom.attackPattern === 'melee' && attackAnim > 0.05) {
    const dirSign = custom.meleeDirection === 'back' ? -1 : 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, attackAnim * 0.9);
    ctx.strokeStyle = custom.projectileColor || '#fde047';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.arc(x + 22 * s * dirSign, y - 4 * s, 26 * s, dirSign > 0 ? -0.9 : Math.PI - 0.9, dirSign > 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawCustomPlantDef(
  ctx: CanvasRenderingContext2D,
  custom: CustomWorkshopPlant,
  x: number,
  y: number,
  scale: number,
  opts: SpriteDrawOpts,
): void {
  const effScale = scale * custom.scale;
  drawPassiveFxRing(ctx, x, y, effScale, custom.passiveFx, opts.time);
  drawPlantPot(ctx, x, y, effScale, custom.wardrobe?.pot ?? 'none');

  // Modular base & arms behind main body
  drawModularFusionLayer(ctx, custom.fusion, ['base', 'arms'], x, y, effScale, true, opts);

  const dataUrl =
    custom.spriteSource === 'custom_png'
      ? getWorkshopSpriteDataUrl(custom.customSpriteDataUrl ?? custom.id)
      : undefined;
  const cacheKey = dataUrl ? `${custom.id}:${dataUrl.length}:${dataUrl.slice(-16)}` : custom.id;
  const decoded = dataUrl ? getOrDecodeWorkshopBitmap(cacheKey, dataUrl) : null;

  ctx.save();
  if (custom.brightness < 0.99) {
    ctx.globalAlpha *= Math.max(0.55, custom.brightness);
  }

  if (decoded && decoded.status === 'ready') {
    const bob = Math.sin(opts.time * 3.1) * 2 * effScale;
    const punch = (opts.attackAnim ?? 0) * 0.14;
    const drawW = 74 * effScale * (1 + punch);
    const drawH = 74 * effScale * (1 - punch * 0.5);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y + bob);
    if (custom.tintStrength > 0.02) {
      drawTintedSurfaceOrVector(ctx, Math.ceil(drawW + 8), Math.ceil(drawH + 8), custom.tintColor, custom.tintStrength, (sub) => {
        sub.imageSmoothingEnabled = false;
        sub.drawImage(decoded.img, 4, 4, drawW, drawH);
      });
    } else {
      ctx.drawImage(decoded.img, -drawW / 2, -drawH / 2, drawW, drawH);
    }
    ctx.restore();
  } else {
    const w = 136;
    const h = 140;
    ctx.save();
    ctx.translate(x - w / 2, y - h * 0.56);
    drawTintedSurfaceOrVector(ctx, w, h, custom.tintColor, custom.tintStrength, (sub) => {
      drawPlantSprite(sub, custom.baseSpriteId, w / 2, h * 0.56, effScale, { ...opts, hitFlash: false });
    });
    ctx.restore();
  }

  // Modular head & eyes fused over base
  drawModularFusionLayer(ctx, custom.fusion, ['head', 'eyes'], x, y, effScale, true, opts);
  drawPlantWardrobeFront(ctx, custom, x, y, effScale, opts.time, opts.attackAnim ?? 0);
  ctx.restore();

  if (opts.hitFlash) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x, y - 4 * effScale, 24 * effScale, 28 * effScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawAnyPlantSprite(
  ctx: CanvasRenderingContext2D,
  id: PlantId | string,
  x: number,
  y: number,
  scale: number,
  opts: SpriteDrawOpts,
): void {
  if (!isWorkshopPlantId(id)) {
    drawPlantSprite(ctx, id as PlantId, x, y, scale, opts);
    return;
  }
  const custom = getWorkshopPlant(id);
  if (!custom) {
    drawPlantSprite(ctx, 'peashooter', x, y, scale, opts);
    return;
  }
  drawCustomPlantDef(ctx, custom, x, y, scale, opts);
}

function getSkinToneOverlay(tone: ZombatarWardrobeConfig['skinTone']): { color: string; strength: number; alpha: number } {
  switch (tone) {
    case 'gray':
      return { color: '#94a3b8', strength: 0.45, alpha: 1 };
    case 'ice_blue':
      return { color: '#38bdf8', strength: 0.45, alpha: 1 };
    case 'volcanic':
      return { color: '#dc2626', strength: 0.48, alpha: 1 };
    case 'gold':
      return { color: '#facc15', strength: 0.55, alpha: 1 };
    case 'ghost':
      return { color: '#cbd5e1', strength: 0.4, alpha: 0.56 };
    default:
      return { color: '#84cc16', strength: 0, alpha: 1 };
  }
}

function drawZombatarWardrobe(
  ctx: CanvasRenderingContext2D,
  zb: ZombatarWardrobeConfig | undefined,
  x: number,
  y: number,
  s: number,
  opts: ZombieDrawOpts,
): void {
  if (!zb) return;
  const walkBob = Math.abs(Math.sin(opts.walkPhase ?? 0)) * 3 * s;
  const cy = y - walkBob;

  // 1. Suit / Outfit over torso
  if (zb.suit !== 'none') {
    const suitCol = zb.suitColor || '#334155';
    ctx.save();
    ctx.fillStyle = suitCol;
    ctx.strokeStyle = darkenHex(suitCol, 0.45);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x - 14 * s, cy - 12 * s, 28 * s, 28 * s, 5 * s);
    ctx.fill();
    ctx.stroke();

    if (zb.suit === 'tie' || zb.suit === 'classic') {
      ctx.fillStyle = zb.tieColor || '#dc2626';
      ctx.beginPath();
      ctx.moveTo(x - 3 * s, cy - 10 * s);
      ctx.lineTo(x + 3 * s, cy - 10 * s);
      ctx.lineTo(x + 4 * s, cy + 8 * s);
      ctx.lineTo(x, cy + 12 * s);
      ctx.lineTo(x - 4 * s, cy + 8 * s);
      ctx.closePath();
      ctx.fill();
    } else if (zb.suit === 'sports') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 13 * s, cy - 5 * s, 26 * s, 4 * s);
      ctx.font = `bold ${Math.round(10 * s)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('26', x, cy + 9 * s);
    } else if (zb.suit === 'medieval') {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x - 14 * s, cy - 12 * s, 28 * s, 22 * s);
      ctx.strokeStyle = '#475569';
      ctx.strokeRect(x - 14 * s, cy - 12 * s, 28 * s, 22 * s);
    } else if (zb.suit === 'space') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 15 * s, cy - 12 * s, 30 * s, 27 * s);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x - 9 * s, cy - 6 * s, 18 * s, 9 * s);
    } else if (zb.suit === 'lab') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 14 * s, cy - 12 * s, 28 * s, 30 * s);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x + 4 * s, cy - 2 * s, 5 * s, 8 * s);
    } else if (zb.suit === 'pirate') {
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(x - 13 * s, cy - 11 * s, 26 * s, 24 * s);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(x - 12 * s, cy - 11 * s);
      ctx.lineTo(x + 12 * s, cy + 12 * s);
      ctx.stroke();
    } else if (zb.suit === 'tactical') {
      ctx.fillStyle = '#365314';
      ctx.fillRect(x - 14 * s, cy - 11 * s, 28 * s, 24 * s);
      ctx.fillStyle = '#1a2e05';
      ctx.fillRect(x - 10 * s, cy - 4 * s, 8 * s, 8 * s);
      ctx.fillRect(x + 2 * s, cy - 4 * s, 8 * s, 8 * s);
    }
    ctx.restore();
  }

  const headX = x - 2 * s;
  const headY = cy - 30 * s;

  // 2. Hair
  if (zb.hair !== 'bald') {
    const hCol = zb.hairColor || '#1e293b';
    ctx.save();
    ctx.fillStyle = hCol;
    ctx.strokeStyle = darkenHex(hCol, 0.45);
    ctx.lineWidth = 1.4;
    if (zb.hair === 'mohawk') {
      ctx.beginPath();
      ctx.moveTo(headX - 4 * s, headY - 12 * s);
      ctx.lineTo(headX - 2 * s, headY - 28 * s);
      ctx.lineTo(headX + 6 * s, headY - 26 * s);
      ctx.lineTo(headX + 7 * s, headY - 12 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (zb.hair === 'afro') {
      ctx.beginPath();
      ctx.arc(headX, headY - 12 * s, 19 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (zb.hair === 'crazy') {
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(headX + i * 5 * s, headY - 11 * s);
        ctx.lineTo(headX + i * 8 * s, headY - 25 * s);
        ctx.lineTo(headX + i * 5 * s + 4 * s, headY - 11 * s);
        ctx.fill();
      }
    } else if (zb.hair === 'ponytail') {
      ctx.beginPath();
      ctx.arc(headX, headY - 10 * s, 13 * s, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(headX + 16 * s, headY - 4 * s, 6 * s, 12 * s, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Eyes
  if (zb.eyes !== 'normal') {
    ctx.save();
    if (zb.eyes === 'red_glow' || zb.eyes === 'laser') {
      drawShadedCircle(ctx, headX - 6 * s, headY - 2 * s, 3.6 * s, '#ef4444', '#7f1d1d', 1, false);
      drawShadedCircle(ctx, headX + 4 * s, headY - 2 * s, 3.6 * s, '#ef4444', '#7f1d1d', 1, false);
      if (zb.eyes === 'laser') {
        ctx.strokeStyle = 'rgba(239,68,68,0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(headX - 6 * s, headY - 2 * s);
        ctx.lineTo(headX - 28 * s, headY);
        ctx.stroke();
      }
    } else if (zb.eyes === 'cyclops') {
      drawShadedCircle(ctx, headX - 1 * s, headY - 3 * s, 7 * s, '#f8fafc', '#0f172a', 1.5, false);
      drawShadedCircle(ctx, headX - 2 * s, headY - 3 * s, 3 * s, '#dc2626', '#450a0a', 1, false);
    } else if (zb.eyes === 'bandaged') {
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.fillRect(headX - 13 * s, headY - 7 * s, 26 * s, 9 * s);
      ctx.strokeRect(headX - 13 * s, headY - 7 * s, 26 * s, 9 * s);
    }
    ctx.restore();
  }

  // 4. Glasses
  if (zb.glasses !== 'none') {
    ctx.save();
    if (zb.glasses === 'sunglasses') {
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.fillRect(headX - 12 * s, headY - 6 * s, 10 * s, 6 * s);
      ctx.strokeRect(headX - 12 * s, headY - 6 * s, 10 * s, 6 * s);
      ctx.fillRect(headX + 1 * s, headY - 6 * s, 10 * s, 6 * s);
      ctx.strokeRect(headX + 1 * s, headY - 6 * s, 10 * s, 6 * s);
    } else if (zb.glasses === 'visor') {
      ctx.fillStyle = 'rgba(34,211,238,0.82)';
      ctx.strokeStyle = '#0e7490';
      ctx.lineWidth = 1.5;
      ctx.fillRect(headX - 13 * s, headY - 6 * s, 24 * s, 7 * s);
      ctx.strokeRect(headX - 13 * s, headY - 6 * s, 24 * s, 7 * s);
    } else if (zb.glasses === 'monocle') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(headX - 6 * s, headY - 2 * s, 5 * s, 0, Math.PI * 2);
      ctx.stroke();
    } else if (zb.glasses === 'eyepatch') {
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(headX - 13 * s, headY - 8 * s);
      ctx.lineTo(headX + 13 * s, headY + 2 * s);
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(headX - 5 * s, headY - 2 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Facial Hair
  if (zb.facialHair !== 'none') {
    ctx.save();
    ctx.fillStyle = zb.hairColor || '#451a03';
    if (zb.facialHair === 'mustache') {
      ctx.beginPath();
      ctx.ellipse(headX - 4 * s, headY + 5 * s, 6 * s, 2.5 * s, -0.2, 0, Math.PI * 2);
      ctx.ellipse(headX + 3 * s, headY + 5 * s, 6 * s, 2.5 * s, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (zb.facialHair === 'goatee') {
      ctx.beginPath();
      ctx.moveTo(headX - 4 * s, headY + 9 * s);
      ctx.lineTo(headX + 4 * s, headY + 9 * s);
      ctx.lineTo(headX, headY + 18 * s);
      ctx.closePath();
      ctx.fill();
    } else if (zb.facialHair === 'long_beard') {
      ctx.beginPath();
      ctx.moveTo(headX - 9 * s, headY + 6 * s);
      ctx.quadraticCurveTo(headX, headY + 28 * s, headX + 9 * s, headY + 6 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Hat (respect armorRatio if armor-type hat)
  if (zb.hat !== 'none') {
    const hatCol = zb.hatColor || '#f97316';
    const hasArmorLeft = (opts.armorRatio ?? 1) > 0;
    ctx.save();
    if (zb.hat === 'cone' && hasArmorLeft) {
      ctx.translate(headX, headY - 14 * s);
      drawArmorPieceGeometry(ctx, 'cone', 20 * s, 0);
    } else if (zb.hat === 'bucket' && hasArmorLeft) {
      ctx.translate(headX, headY - 14 * s);
      drawArmorPieceGeometry(ctx, 'bucket', 22 * s, 0);
    } else if (zb.hat === 'football' && hasArmorLeft) {
      ctx.translate(headX, headY - 8 * s);
      drawArmorPieceGeometry(ctx, 'helmet', 22 * s, 0);
    } else if (zb.hat === 'tophat') {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = hatCol;
      ctx.lineWidth = 1.6;
      ctx.fillRect(headX - 16 * s, headY - 16 * s, 32 * s, 4 * s);
      ctx.fillRect(headX - 11 * s, headY - 34 * s, 22 * s, 18 * s);
      ctx.fillStyle = hatCol;
      ctx.fillRect(headX - 11 * s, headY - 21 * s, 22 * s, 4 * s);
    } else if (zb.hat === 'cap') {
      ctx.fillStyle = hatCol;
      ctx.beginPath();
      ctx.arc(headX, headY - 12 * s, 14 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(headX - 20 * s, headY - 14 * s, 20 * s, 4 * s);
    } else if (zb.hat === 'viking') {
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(headX, headY - 12 * s, 15 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(headX - 14 * s, headY - 15 * s);
      ctx.lineTo(headX - 24 * s, headY - 28 * s);
      ctx.lineTo(headX - 10 * s, headY - 20 * s);
      ctx.moveTo(headX + 14 * s, headY - 15 * s);
      ctx.lineTo(headX + 24 * s, headY - 28 * s);
      ctx.lineTo(headX + 10 * s, headY - 20 * s);
      ctx.fill();
    } else if (zb.hat === 'crown') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(headX - 11 * s, headY - 13 * s);
      ctx.lineTo(headX - 9 * s, headY - 25 * s);
      ctx.lineTo(headX - 2 * s, headY - 18 * s);
      ctx.lineTo(headX, headY - 27 * s);
      ctx.lineTo(headX + 3 * s, headY - 18 * s);
      ctx.lineTo(headX + 9 * s, headY - 25 * s);
      ctx.lineTo(headX + 11 * s, headY - 13 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (zb.hat === 'bandana') {
      ctx.fillStyle = hatCol;
      ctx.fillRect(headX - 14 * s, headY - 17 * s, 28 * s, 6 * s);
      ctx.beginPath();
      ctx.moveTo(headX + 13 * s, headY - 15 * s);
      ctx.lineTo(headX + 24 * s, headY - 10 * s);
      ctx.lineTo(headX + 22 * s, headY - 5 * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. Hand Item / Weapon
  if (zb.handItem !== 'none') {
    const hx = x - 20 * s;
    const hy = cy - 4 * s;
    ctx.save();
    if (zb.handItem === 'flag') {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 10 * s);
      ctx.lineTo(hx, hy - 42 * s);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(hx, hy - 42 * s);
      ctx.lineTo(hx + 24 * s, hy - 34 * s);
      ctx.lineTo(hx, hy - 25 * s);
      ctx.closePath();
      ctx.fill();
    } else if (zb.handItem === 'newspaper') {
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.fillRect(hx - 10 * s, hy - 10 * s, 20 * s, 16 * s);
      ctx.strokeRect(hx - 10 * s, hy - 10 * s, 20 * s, 16 * s);
      ctx.fillStyle = '#334155';
      ctx.fillRect(hx - 7 * s, hy - 6 * s, 14 * s, 2.5 * s);
      ctx.fillRect(hx - 7 * s, hy - 1 * s, 10 * s, 2 * s);
    } else if (zb.handItem === 'cane') {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 24 * s);
      ctx.lineTo(hx, hy - 6 * s);
      ctx.arc(hx + 5 * s, hy - 6 * s, 5 * s, Math.PI, 0);
      ctx.stroke();
    } else if (zb.handItem === 'sword') {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.5 * s;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx - 14 * s, hy - 28 * s);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.moveTo(hx - 6 * s, hy + 2 * s);
      ctx.lineTo(hx + 5 * s, hy - 4 * s);
      ctx.stroke();
    } else if (zb.handItem === 'sign') {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 10 * s);
      ctx.lineTo(hx, hy - 36 * s);
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#78350f';
      ctx.fillRect(hx - 18 * s, hy - 54 * s, 38 * s, 22 * s);
      ctx.strokeRect(hx - 18 * s, hy - 54 * s, 38 * s, 22 * s);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = `bold ${Math.max(7, Math.round(8 * s))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((zb.signText || 'CEREBROS').slice(0, 10), hx + 1 * s, hy - 43 * s);
    } else if (zb.handItem === 'wrench') {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 4 * s);
      ctx.lineTo(hx - 12 * s, hy - 18 * s);
      ctx.stroke();
      drawShadedCircle(ctx, hx - 13 * s, hy - 20 * s, 5 * s, '#cbd5e1', '#475569', 1.2, false);
    } else if (zb.handItem === 'bomb') {
      drawShadedCircle(ctx, hx - 4 * s, hy - 4 * s, 9 * s, '#1e293b', '#09090b', 1.5, false);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx - 4 * s, hy - 13 * s);
      ctx.lineTo(hx, hy - 20 * s);
      ctx.stroke();
      drawShadedCircle(ctx, hx + 1 * s, hy - 21 * s, 3 * s, '#fde047', '#ef4444', 1, false);
    }
    ctx.restore();
  }
}

export function drawCustomZombieDef(
  ctx: CanvasRenderingContext2D,
  custom: CustomWorkshopZombie,
  x: number,
  y: number,
  scale: number,
  opts: ZombieDrawOpts,
): void {
  const effScale = scale * custom.scale;
  const aura = custom.zombatar?.auraFx ?? 'none';
  if (aura !== 'none') {
    const fxKey = aura === 'lightning' ? 'electric' : aura === 'shadows' ? 'poison' : aura;
    drawPassiveFxRing(ctx, x, y, effScale, fxKey, opts.time);
  } else if (custom.accessory === 'glow_aura') {
    drawPassiveFxRing(ctx, x, y, effScale, 'electric', opts.time);
  }

  const skin = getSkinToneOverlay(custom.zombatar?.skinTone ?? 'classic');
  const effTintColor = custom.tintStrength > 0.04 ? custom.tintColor : skin.color;
  const effTintStrength = Math.max(custom.tintStrength, skin.strength);

  ctx.save();
  ctx.globalAlpha *= skin.alpha;

  // Modular base & arms
  drawModularFusionLayer(ctx, custom.fusion, ['base', 'arms'], x, y, effScale, false, undefined, opts);

  const dataUrl =
    custom.spriteSource === 'custom_png'
      ? getWorkshopSpriteDataUrl(custom.customSpriteDataUrl ?? custom.id)
      : undefined;
  const cacheKey = dataUrl ? `${custom.id}:${dataUrl.length}:${dataUrl.slice(-16)}` : custom.id;
  const decoded = dataUrl ? getOrDecodeWorkshopBitmap(cacheKey, dataUrl) : null;

  if (decoded && decoded.status === 'ready') {
    const walkBob = Math.abs(Math.sin(opts.walkPhase ?? 0)) * 3.5 * effScale;
    const drawW = 84 * effScale;
    const drawH = 92 * effScale;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y - walkBob);
    if (effTintStrength > 0.02) {
      drawTintedSurfaceOrVector(ctx, Math.ceil(drawW + 8), Math.ceil(drawH + 8), effTintColor, effTintStrength, (sub) => {
        sub.imageSmoothingEnabled = false;
        sub.drawImage(decoded.img, 4, 4, drawW, drawH);
      });
    } else {
      ctx.drawImage(decoded.img, -drawW / 2, -drawH * 0.62, drawW, drawH);
    }
    ctx.restore();
  } else {
    const w = 160;
    const h = 174;
    ctx.save();
    ctx.translate(x - w / 2, y - h * 0.64);
    drawTintedSurfaceOrVector(ctx, w, h, effTintColor, effTintStrength, (sub) => {
      drawZombieSprite(sub, custom.baseSpriteId, w / 2, h * 0.64, effScale, { ...opts, hitFlash: false });
    });
    ctx.restore();
  }

  // Modular head & eyes
  drawModularFusionLayer(ctx, custom.fusion, ['head', 'eyes'], x, y, effScale, false, undefined, opts);

  // Zombatar Layered Wardrobe
  drawZombatarWardrobe(ctx, custom.zombatar, x, y, effScale, opts);

  // Legacy accessory fallback if zombatar hat/handItem aren't overriding it
  if (custom.accessory === 'cone' && (opts.armorRatio ?? 1) > 0 && custom.zombatar?.hat !== 'cone') {
    ctx.save();
    ctx.translate(x, y - 48 * effScale);
    drawArmorPieceGeometry(ctx, 'cone', 22 * effScale, 0);
    ctx.restore();
  } else if (custom.accessory === 'bucket' && (opts.armorRatio ?? 1) > 0 && custom.zombatar?.hat !== 'bucket') {
    ctx.save();
    ctx.translate(x, y - 48 * effScale);
    drawArmorPieceGeometry(ctx, 'bucket', 24 * effScale, 0);
    ctx.restore();
  } else if (custom.accessory === 'football_helmet' && (opts.armorRatio ?? 1) > 0 && custom.zombatar?.hat !== 'football') {
    ctx.save();
    ctx.translate(x, y - 42 * effScale);
    drawArmorPieceGeometry(ctx, 'helmet', 24 * effScale, 0);
    ctx.restore();
  } else if (custom.accessory === 'screen_door' && (opts.shieldRatio ?? 1) > 0) {
    ctx.save();
    ctx.translate(x - 18 * effScale, y - 6 * effScale);
    drawArmorPieceGeometry(ctx, 'shield', 28 * effScale, 0);
    ctx.restore();
  } else if (custom.accessory === 'flag' && custom.zombatar?.handItem !== 'flag') {
    ctx.save();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 14 * effScale, y + 6 * effScale);
    ctx.lineTo(x + 14 * effScale, y - 54 * effScale);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(x + 14 * effScale, y - 54 * effScale);
    ctx.lineTo(x + 40 * effScale, y - 46 * effScale);
    ctx.lineTo(x + 14 * effScale, y - 36 * effScale);
    ctx.closePath();
    ctx.fill();
    drawShadedCircle(ctx, x + 14 * effScale, y - 55 * effScale, 3.2, '#facc15', '#713f12', 1, false);
    ctx.restore();
  }

  ctx.restore();

  if (opts.hitFlash) {
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x, y - 10 * effScale, 24 * effScale, 38 * effScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawAnyZombieSprite(
  ctx: CanvasRenderingContext2D,
  id: EnemyId | string,
  x: number,
  y: number,
  scale: number,
  opts: ZombieDrawOpts,
): void {
  if (!isWorkshopZombieId(id)) {
    drawZombieSprite(ctx, id as EnemyId, x, y, scale, opts);
    return;
  }
  const custom = getWorkshopZombie(id);
  if (!custom) {
    drawZombieSprite(ctx, 'basic', x, y, scale, opts);
    return;
  }
  drawCustomZombieDef(ctx, custom, x, y, scale, opts);
}

export function drawCachedPlantSprite(
  ctx: CanvasRenderingContext2D,
  id: PlantId,
  x: number,
  y: number,
  scale: number,
  opts: SpriteDrawOpts,
  quality: RenderSettings['quality'] = 'standard',
): void {
  const isWorkshop = isWorkshopPlantId(id);
  const isTransient =
    Boolean(opts.isPlantFood) ||
    (opts.attackAnim ?? 0) > 0 ||
    Boolean(opts.isDying) ||
    Boolean(opts.imitaterTint) ||
    opts.imitaterTimer !== undefined ||
    Boolean(opts.blinded) ||
    Boolean(opts.sheep) ||
    Boolean(opts.octoBound) ||
    Boolean(opts.netBound) ||
    (opts.cottonShieldRatio ?? 0) > 0;

  if (isTransient) {
    drawAnyPlantSprite(ctx, id, x, y, scale, opts);
    return;
  }

  // Ensure Workshop custom PNG finishes async bitmap decoding before baking atlas
  if (isWorkshop) {
    const custom = getWorkshopPlant(id);
    if (custom?.spriteSource === 'custom_png') {
      const dataUrl = getWorkshopSpriteDataUrl(custom.customSpriteDataUrl ?? custom.id);
      const dec = getOrDecodeWorkshopBitmap(custom.id, dataUrl);
      if (!dec || dec.status === 'loading') {
        drawAnyPlantSprite(ctx, id, x, y, scale, opts);
        return;
      }
    }
  }

  const dpr = quality === 'performance' ? 1 : 1.5;
  const qt = Math.floor(opts.time * 16) / 16;
  const hpTier =
    opts.hpRatio !== undefined ? (opts.hpRatio > 0.66 ? 3 : opts.hpRatio > 0.33 ? 2 : 1) : 3;
  const pc = opts.plantCol ?? 0;
  const colTier = id === 'red_stinger' ? (pc <= 2 ? 0 : pc <= 5 ? 1 : 2) : 0;
  const wsVer = isWorkshop ? (getWorkshopPlant(id)?.updatedAt ?? 0) : 0;

  const dragonSig = opts.ultimateDragonLanes?.join(',') ?? '';
  const key = `P|${id}|${wsVer}|${scale.toFixed(2)}|${dpr}|${qt}|${hpTier}|${opts.armed ? 1 : 0}|${opts.hidden ? 1 : 0}|${opts.grown ? 1 : 0}|${opts.folded ? 1 : 0}|${opts.fullSpan ? 1 : 0}|${opts.shadowPowered ? 1 : 0}|${opts.shadowShield ? 1 : 0}|${opts.petalsLit ?? 0}|${opts.avocadoStage ?? 1}|${opts.chomping ? 1 : 0}|${opts.permanentEmpowered ? 1 : 0}|${opts.charges ?? 0}|${opts.spikerockHits ?? 0}|${Math.ceil(opts.cobCooldown ?? 0)}|${opts.eclipsePhase ?? ''}|${colTier}|${dragonSig}`;

  const w = opts.fullSpan ? 168 : 164;
  const h = opts.fullSpan ? 360 : 172;
  const ax = w * 0.5;
  const ay = opts.fullSpan ? h * 0.5 : h * 0.54;

  const entry = getOrBakeAtlas(key, w, h, ax, ay, dpr, (subCtx) => {
    drawAnyPlantSprite(subCtx, id, ax, ay, scale, { ...opts, hitFlash: false, time: qt });
  });

  if (!entry) {
    drawAnyPlantSprite(ctx, id, x, y, scale, opts);
    return;
  }

  ctx.drawImage(entry.surface as CanvasImageSource, x - entry.anchorX, y - entry.anchorY, entry.w, entry.h);
  if (opts.hitFlash) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.26;
    ctx.drawImage(entry.surface as CanvasImageSource, x - entry.anchorX, y - entry.anchorY, entry.w, entry.h);
    ctx.restore();
  }
}

export function drawCachedZombieSprite(
  ctx: CanvasRenderingContext2D,
  id: EnemyId,
  x: number,
  y: number,
  scale: number,
  opts: ZombieDrawOpts,
  isLarge: boolean,
  quality: RenderSettings['quality'] = 'standard',
): void {
  const isWorkshop = isWorkshopZombieId(id);
  const isBoss = String(id).startsWith('zombot_') || id === 'zomboss_mecha';
  const isTransient =
    (opts.dyingProgress ?? 0) > 0 ||
    (opts.smashProgress ?? 0) > 0 ||
    Boolean(opts.isSmashingImpact) ||
    Boolean(opts.isBiting) ||
    Boolean(opts.isPunching) ||
    Boolean(opts.staffSpinning) ||
    Boolean(opts.stunned) ||
    Boolean(opts.confused) ||
    Boolean(opts.sleeping) ||
    Boolean(opts.flyingHeight) ||
    Boolean(opts.paragliding) ||
    (opts.trappedShellRatio ?? 0) > 0 ||
    (opts.poisonStacks ?? 0) > 0 ||
    Boolean(opts.isFrozenIceBlock) ||
    Boolean(opts.buttered) ||
    Boolean(opts.bubbled) ||
    Boolean(opts.burning);

  if (isTransient) {
    drawAnyZombieSprite(ctx, id, x, y, scale, opts);
    return;
  }

  if (isWorkshop) {
    const custom = getWorkshopZombie(id);
    if (custom?.spriteSource === 'custom_png') {
      const dataUrl = getWorkshopSpriteDataUrl(custom.customSpriteDataUrl ?? custom.id);
      const dec = getOrDecodeWorkshopBitmap(custom.id, dataUrl);
      if (!dec || dec.status === 'loading') {
        drawAnyZombieSprite(ctx, id, x, y, scale, opts);
        return;
      }
    }
  }

  const dpr = quality === 'performance' ? 1 : 1.5;
  const rawPhase = opts.walkPhase ?? 0;
  const normPhase = ((rawPhase % TWO_PI) + TWO_PI) % TWO_PI;
  const phaseIdx = Math.floor((normPhase / TWO_PI) * 24) % 24;
  const quantWalk = (phaseIdx / 24) * TWO_PI;

  const armorTier = opts.hasArmor
    ? (opts.armorRatio ?? 1) > 0.66
      ? 3
      : (opts.armorRatio ?? 1) > 0.33
      ? 2
      : 1
    : 0;
  const shieldTier = opts.hasShield ? ((opts.shieldRatio ?? 1) > 0.5 ? 2 : 1) : 0;
  const hpTier = (opts.hpRatio ?? 1) < 0.5 ? 0 : (opts.hpRatio ?? 1) < 0.65 && isBoss ? 1 : 2;
  const wsVer = isWorkshop ? (getWorkshopZombie(id)?.updatedAt ?? 0) : 0;

  const key = `Z|${id}|${wsVer}|${scale.toFixed(2)}|${dpr}|${phaseIdx}|${armorTier}|${shieldTier}|${hpTier}|${opts.enraged ? 1 : 0}|${opts.hasPole ? 1 : 0}|${opts.slowed ? 1 : 0}|${opts.frozen ? 1 : 0}|${opts.underground ? 1 : 0}|${opts.submerged ? 1 : 0}|${opts.invisible ? 1 : 0}|${opts.impThrown ? 1 : 0}|${opts.shrunk ? 1 : 0}|${opts.sunInfected ? 1 : 0}|${opts.hypnotized ? 1 : 0}|${opts.walkingRight ? 1 : 0}|${opts.inked ? 1 : 0}|${opts.sapped ? 1 : 0}|${opts.tearBlinded ? 1 : 0}|${opts.bossPhase ?? 1}`;

  const w = isBoss ? 320 : isLarge ? 260 : 176;
  const h = isBoss ? 320 : isLarge ? 260 : 188;
  const ax = w * 0.5;
  const ay = isBoss ? h * 0.64 : isLarge ? h * 0.67 : h * 0.64;

  const entry = getOrBakeAtlas(key, w, h, ax, ay, dpr, (subCtx) => {
    drawAnyZombieSprite(subCtx, id, ax, ay, scale, {
      ...opts,
      hitFlash: false,
      walkPhase: quantWalk,
      time: 0,
    });
  });

  if (!entry) {
    drawAnyZombieSprite(ctx, id, x, y, scale, opts);
    return;
  }

  ctx.drawImage(entry.surface as CanvasImageSource, x - entry.anchorX, y - entry.anchorY, entry.w, entry.h);
  if (opts.hitFlash) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.28;
    ctx.drawImage(entry.surface as CanvasImageSource, x - entry.anchorX, y - entry.anchorY, entry.w, entry.h);
    ctx.restore();
  }
}

export function drawCachedLawnmower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  worldId: string,
  active: boolean,
  time: number,
  quality: RenderSettings['quality'] = 'standard',
): void {
  const dpr = quality === 'performance' ? 1 : 1.5;
  const spinStep = active ? Math.floor((time * 16) % 8) : 0;
  const key = `M|${worldId}|${dpr}|${spinStep}`;
  const w = 80;
  const h = 68;
  const entry = getOrBakeAtlas(key, w, h, 40, 34, dpr, (subCtx) => {
    if (active) {
      subCtx.save();
      subCtx.translate(40, 34);
      subCtx.rotate(Math.sin(spinStep * 0.8) * 0.05);
      drawWorldMowerGraphic(subCtx, worldId, 0, 0);
      subCtx.restore();
    } else {
      drawWorldMowerGraphic(subCtx, worldId, 40, 34);
    }
  });

  if (!entry) {
    drawWorldMowerGraphic(ctx, worldId, x, y);
    return;
  }
  ctx.drawImage(entry.surface as CanvasImageSource, x - entry.anchorX, y - entry.anchorY, entry.w, entry.h);
}
