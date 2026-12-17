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

function getOrDecodeWorkshopBitmap(key: string, dataUrl?: string): DecodedSpriteEntry | null {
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
  let sig = `${rows}|${sim.workshopSkyColor ?? ''}|${sim.workshopGrassTint ?? ''}|${(sim.laneTerrains ?? []).join(',')}|`;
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
        drawWorldTile(ctx, sim.worldId, r, c, 0, 0, cell.hasWater || terrain === 'water');
        ctx.restore();
      } else {
        drawWorldTile(ctx, sim.worldId, r, c, x, y, cell.hasWater || terrain === 'water');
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

  const effScale = scale * custom.scale;
  drawPassiveFxRing(ctx, x, y, effScale, custom.passiveFx, opts.time);

  const dataUrl =
    custom.spriteSource === 'custom_png'
      ? getWorkshopSpriteDataUrl(custom.customSpriteDataUrl ?? custom.id)
      : undefined;
  const decoded = dataUrl ? getOrDecodeWorkshopBitmap(custom.id, dataUrl) : null;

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

  const effScale = scale * custom.scale;
  if (custom.accessory === 'glow_aura') {
    drawPassiveFxRing(ctx, x, y, effScale, 'electric', opts.time);
  }

  const dataUrl =
    custom.spriteSource === 'custom_png'
      ? getWorkshopSpriteDataUrl(custom.customSpriteDataUrl ?? custom.id)
      : undefined;
  const decoded = dataUrl ? getOrDecodeWorkshopBitmap(custom.id, dataUrl) : null;

  if (decoded && decoded.status === 'ready') {
    const walkBob = Math.abs(Math.sin(opts.walkPhase ?? 0)) * 3.5 * effScale;
    const drawW = 84 * effScale;
    const drawH = 92 * effScale;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y - walkBob);
    ctx.drawImage(decoded.img, -drawW / 2, -drawH * 0.62, drawW, drawH);
    ctx.restore();
  } else {
    const w = 160;
    const h = 174;
    ctx.save();
    ctx.translate(x - w / 2, y - h * 0.64);
    drawTintedSurfaceOrVector(ctx, w, h, custom.tintColor, custom.tintStrength, (sub) => {
      drawZombieSprite(sub, custom.baseSpriteId, w / 2, h * 0.64, effScale, { ...opts, hitFlash: false });
    });
    ctx.restore();
  }

  // Attach selected accessory if not already defeated
  if (custom.accessory === 'cone' && (opts.armorRatio ?? 1) > 0) {
    ctx.save();
    ctx.translate(x, y - 48 * effScale);
    drawArmorPieceGeometry(ctx, 'cone', 22 * effScale, 0);
    ctx.restore();
  } else if (custom.accessory === 'bucket' && (opts.armorRatio ?? 1) > 0) {
    ctx.save();
    ctx.translate(x, y - 48 * effScale);
    drawArmorPieceGeometry(ctx, 'bucket', 24 * effScale, 0);
    ctx.restore();
  } else if (custom.accessory === 'football_helmet' && (opts.armorRatio ?? 1) > 0) {
    ctx.save();
    ctx.translate(x, y - 42 * effScale);
    drawArmorPieceGeometry(ctx, 'helmet', 24 * effScale, 0);
    ctx.restore();
  } else if (custom.accessory === 'screen_door' && (opts.shieldRatio ?? 1) > 0) {
    ctx.save();
    ctx.translate(x - 18 * effScale, y - 6 * effScale);
    drawArmorPieceGeometry(ctx, 'shield', 28 * effScale, 0);
    ctx.restore();
  } else if (custom.accessory === 'flag') {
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

  const key = `P|${id}|${wsVer}|${scale.toFixed(2)}|${dpr}|${qt}|${hpTier}|${opts.armed ? 1 : 0}|${opts.hidden ? 1 : 0}|${opts.grown ? 1 : 0}|${opts.folded ? 1 : 0}|${opts.fullSpan ? 1 : 0}|${opts.shadowPowered ? 1 : 0}|${opts.shadowShield ? 1 : 0}|${opts.petalsLit ?? 0}|${opts.avocadoStage ?? 1}|${opts.chomping ? 1 : 0}|${opts.permanentEmpowered ? 1 : 0}|${opts.charges ?? 0}|${opts.spikerockHits ?? 0}|${Math.ceil(opts.cobCooldown ?? 0)}|${opts.eclipsePhase ?? ''}|${colTier}`;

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
