import { drawPlantSprite } from './renderPlants';
import {
  RenderSettings,
  SpriteDrawOpts,
  ZombieDrawOpts,
  darkenHex,
  drawRivetedPlate,
  makeLinearShade,
} from './renderTypes';
import { drawWorldBaseHouse, drawWorldMowerGraphic } from './renderWorldHouses';
import { drawStaticHorizonLayer, drawWorldTile, getWorldTheme } from './renderWorlds';
import { drawZombieSprite } from './renderZombies';
import {
  CANVAS_H,
  CANVAS_W,
  CELL_H,
  CELL_W,
  COLS,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  ROWS,
} from './rules';
import { getQualityDpr } from './settings';
import type { EnemyId, GameSimulationState, PlantId } from './types';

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
// 1. MULTI-LAYER STATIC BACKDROP + GRID CACHE
// ==========================================
interface BgCacheEntry {
  key: string;
  surface: SurfaceCanvas;
  dpr: number;
}

let cachedBg: BgCacheEntry | null = null;

function computeStaticGridSig(sim: GameSimulationState): string {
  let sig = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = sim.grid[r][c];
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

  ctx.fillStyle = sim.timeOfDay === 'night' ? '#0f172a' : th.rightMarginCol;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // 1) Custom Sky Gradient + World-Specific Horizon Silhouettes
  drawStaticHorizonLayer(ctx, sim);

  // 2) Themed Left Patio & Masonry Curb Border
  ctx.fillStyle = makeLinearShade(ctx, 0, GRID_ORIGIN_Y, GRID_ORIGIN_X, GRID_ORIGIN_Y, th.patioBg);
  ctx.fillRect(0, GRID_ORIGIN_Y, GRID_ORIGIN_X, ROWS * CELL_H + 65);
  ctx.strokeStyle = th.patioLine;
  ctx.lineWidth = 1.6;
  for (let rowIdx = 0; rowIdx * 36 < ROWS * CELL_H + 60; rowIdx++) {
    const fy = GRID_ORIGIN_Y + rowIdx * 36;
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
  drawRivetedPlate(ctx, GRID_ORIGIN_X - 10, GRID_ORIGIN_Y, 10, ROWS * CELL_H, 2, th.patioBg, th.patioLine, 1.6);

  // 3) 38 Bespoke Left-Side Architectural Bases (no recycled red-roof template)
  drawWorldBaseHouse(ctx, sim);

  // Right zombie spawn margin
  ctx.fillStyle = sim.timeOfDay === 'night' ? darkenHex(th.rightMarginCol, 0.35) : th.rightMarginCol;
  ctx.fillRect(
    GRID_ORIGIN_X + COLS * CELL_W,
    GRID_ORIGIN_Y,
    CANVAS_W - (GRID_ORIGIN_X + COLS * CELL_W),
    ROWS * CELL_H + 65,
  );

  // 4) Static 5x9 Textured Board Tiles + Boost/Power Tiles + Mine Rails
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = GRID_ORIGIN_X + c * CELL_W;
      const y = GRID_ORIGIN_Y + r * CELL_H;
      const cell = sim.grid[r][c];

      drawWorldTile(ctx, sim.worldId, r, c, x, y, cell.hasWater);

      if (cell.hasBoostTile) {
        ctx.strokeStyle = th.accent;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 5, y + 5, CELL_W - 10, CELL_H - 10);
      }
      if (cell.hasPowerTile || cell.powerTileSymbol) {
        const sym = cell.powerTileSymbol;
        const borderCol = sym === 'beta' ? '#f472b6' : sym === 'gamma' ? '#facc15' : '#22d3ee';
        const fillCol = sym === 'beta' ? 'rgba(244,114,182,0.22)' : sym === 'gamma' ? 'rgba(250,204,21,0.22)' : 'rgba(34,211,238,0.22)';
        ctx.save();
        ctx.fillStyle = fillCol;
        ctx.fillRect(x + 8, y + 8, CELL_W - 16, CELL_H - 16);
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2.6;
        ctx.strokeRect(x + 8, y + 8, CELL_W - 16, CELL_H - 16);
        ctx.beginPath();
        ctx.arc(x + CELL_W / 2, y + CELL_H / 2, 22, 0, Math.PI * 2);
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
        ctx.lineTo(x + 15, y + CELL_H);
        ctx.moveTo(x + CELL_W - 15, y);
        ctx.lineTo(x + CELL_W - 15, y + CELL_H);
        ctx.stroke();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        for (let ry = y + 12; ry < y + CELL_H; ry += 18) {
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
    // Evict oldest 1/4 entries cleanly in Map insertion order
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

export function drawCachedPlantSprite(
  ctx: CanvasRenderingContext2D,
  id: PlantId,
  x: number,
  y: number,
  scale: number,
  opts: SpriteDrawOpts,
  quality: RenderSettings['quality'] = 'standard',
): void {
  const isTransient =
    Boolean(opts.hitFlash) ||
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
    drawPlantSprite(ctx, id, x, y, scale, opts);
    return;
  }

  const dpr = quality === 'performance' ? 1 : 1.5;
  const qt = Math.floor(opts.time * 16) / 16;
  const hpTier =
    opts.hpRatio !== undefined ? (opts.hpRatio > 0.66 ? 3 : opts.hpRatio > 0.33 ? 2 : 1) : 3;
  const pc = opts.plantCol ?? 0;
  const colTier = id === 'red_stinger' ? (pc <= 2 ? 0 : pc <= 5 ? 1 : 2) : 0;

  const key = `P|${id}|${scale.toFixed(2)}|${dpr}|${qt}|${hpTier}|${opts.armed ? 1 : 0}|${opts.hidden ? 1 : 0}|${opts.grown ? 1 : 0}|${opts.folded ? 1 : 0}|${opts.fullSpan ? 1 : 0}|${opts.shadowPowered ? 1 : 0}|${opts.shadowShield ? 1 : 0}|${opts.petalsLit ?? 0}|${opts.avocadoStage ?? 1}|${opts.chomping ? 1 : 0}|${opts.permanentEmpowered ? 1 : 0}|${opts.charges ?? 0}|${opts.spikerockHits ?? 0}|${Math.ceil(opts.cobCooldown ?? 0)}|${opts.eclipsePhase ?? ''}|${colTier}`;

  const w = opts.fullSpan ? 168 : 164;
  const h = opts.fullSpan ? 360 : 172;
  const ax = w * 0.5;
  const ay = opts.fullSpan ? h * 0.5 : h * 0.54;

  const entry = getOrBakeAtlas(key, w, h, ax, ay, dpr, (subCtx) => {
    drawPlantSprite(subCtx, id, ax, ay, scale, { ...opts, time: qt });
  });

  if (!entry) {
    drawPlantSprite(ctx, id, x, y, scale, opts);
    return;
  }

  ctx.drawImage(entry.surface as CanvasImageSource, x - entry.anchorX, y - entry.anchorY, entry.w, entry.h);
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
  const isBoss = String(id).startsWith('zombot_') || id === 'zomboss_mecha';
  const isTransient =
    Boolean(opts.hitFlash) ||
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
    drawZombieSprite(ctx, id, x, y, scale, opts);
    return;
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

  const key = `Z|${id}|${scale.toFixed(2)}|${dpr}|${phaseIdx}|${armorTier}|${shieldTier}|${hpTier}|${opts.enraged ? 1 : 0}|${opts.hasPole ? 1 : 0}|${opts.slowed ? 1 : 0}|${opts.frozen ? 1 : 0}|${opts.underground ? 1 : 0}|${opts.submerged ? 1 : 0}|${opts.invisible ? 1 : 0}|${opts.impThrown ? 1 : 0}|${opts.shrunk ? 1 : 0}|${opts.sunInfected ? 1 : 0}|${opts.hypnotized ? 1 : 0}|${opts.walkingRight ? 1 : 0}|${opts.inked ? 1 : 0}|${opts.sapped ? 1 : 0}|${opts.tearBlinded ? 1 : 0}|${opts.bossPhase ?? 1}`;

  const w = isBoss ? 320 : isLarge ? 260 : 176;
  const h = isBoss ? 320 : isLarge ? 260 : 188;
  const ax = w * 0.5;
  const ay = isBoss ? h * 0.64 : isLarge ? h * 0.67 : h * 0.64;

  const entry = getOrBakeAtlas(key, w, h, ax, ay, dpr, (subCtx) => {
    drawZombieSprite(subCtx, id, ax, ay, scale, {
      ...opts,
      walkPhase: quantWalk,
      time: 0,
    });
  });

  if (!entry) {
    drawZombieSprite(ctx, id, x, y, scale, opts);
    return;
  }

  ctx.drawImage(entry.surface as CanvasImageSource, x - entry.anchorX, y - entry.anchorY, entry.w, entry.h);
}

export function drawCachedLawnmower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  worldId = 'modern_day',
  quality: RenderSettings['quality'] = 'standard',
): void {
  const dpr = quality === 'performance' ? 1 : getQualityDpr(quality ?? 'standard');
  const key = `MOWER|${worldId}|${dpr}`;
  const w = 78;
  const h = 68;
  const ax = 40;
  const ay = 38;
  const entry = getOrBakeAtlas(key, w, h, ax, ay, dpr, (subCtx) => {
    drawWorldMowerGraphic(subCtx, worldId, ax, ay);
  });
  if (entry) {
    ctx.drawImage(entry.surface as CanvasImageSource, x - entry.anchorX, y - entry.anchorY, entry.w, entry.h);
  }
}

export function clearRenderCaches(): void {
  cachedBg = null;
  spriteAtlas.clear();
}
