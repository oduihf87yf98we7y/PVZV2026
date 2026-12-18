import type { VisualQuality } from './settings';
import type { DragonElement, EnemyId, PlantId } from './types';

export interface RenderSettings {
  screenShake?: boolean;
  showHealthAndDamage?: boolean;
  quality?: VisualQuality;
  debugMode?: boolean;
  fps?: number;
}

export type ManualAimMode =
  | 'cob_cannon'
  | 'banana_launcher'
  | 'tactical_gatling_pea'
  | 'cotton_plant'
  | 'holly_barrier'
  | 'metal_lettuce'
  | 'mecha_pea';

export interface HoverInfo {
  row: number;
  col: number;
  selectedPlant: PlantId | null;
  shovelActive: boolean;
  plantFoodActive: boolean;
  cobAiming?: boolean;
  aimMode?: ManualAimMode | null;
  canPlace: boolean;
}

export interface SpriteDrawOpts {
  time: number;
  attackAnim?: number; // 0..1 squash & stretch / punch pulse
  punchHand?: 0 | 1;
  hpRatio?: number;
  armed?: boolean;
  hidden?: boolean;
  grown?: boolean;
  hitFlash?: boolean;
  isPlantFood?: boolean;
  isDying?: boolean;
  dyingProgress?: number;
  folded?: boolean;
  blinded?: boolean;
  sheep?: boolean;
  octoBound?: boolean;
  netBound?: boolean;
  isProtectedSeed?: boolean;
  fullSpan?: boolean;
  rolling?: boolean;
  cobCooldown?: number;
  spikerockHits?: number;
  charges?: number;
  shadowPowered?: boolean;
  shadowShield?: boolean;
  imitaterTint?: boolean;
  imitaterTimer?: number;
  petalsLit?: number;
  avocadoStage?: 1 | 2;
  chomping?: boolean;
  permanentEmpowered?: boolean;
  plantCol?: number;
  cottonShieldRatio?: number;
  eclipsePhase?: 'sun' | 'eclipse';
  ultimateDragonLanes?: DragonElement[];
}

export interface ZombieDrawOpts {
  time: number;
  walkPhase?: number;
  bitePhase?: number;
  isBiting?: boolean;
  armorRatio?: number;
  hasArmor?: boolean;
  shieldRatio?: number;
  hasShield?: boolean;
  enraged?: boolean;
  hasPole?: boolean;
  vaultingProgress?: number;
  poisonStacks?: number;
  slowed?: boolean;
  stunned?: boolean;
  frozen?: boolean;
  isFrozenIceBlock?: boolean;
  buttered?: boolean;
  bubbled?: boolean;
  underground?: boolean;
  submerged?: boolean;
  paragliding?: boolean;
  invisible?: boolean;
  trappedShellRatio?: number;
  hitFlash?: boolean;
  dyingProgress?: number;
  isPunching?: boolean;
  impThrown?: boolean;
  shrunk?: boolean;
  sunInfected?: boolean;
  burning?: boolean;
  staffSpinning?: boolean;
  stolenSunCount?: number;
  smashProgress?: number;
  isSmashingImpact?: boolean;
  hypnotized?: boolean;
  inked?: boolean;
  sleeping?: boolean;
  confused?: boolean;
  sapped?: boolean;
  tearBlinded?: boolean;
  bossPhase?: 1 | 2 | 3;
  flyingHeight?: boolean;
  walkingRight?: boolean;
  hpRatio?: number;
  deathKind?: 'normal' | 'ash' | 'ice';
}

// ---------------------------------------------------------------------------
// ArtEngine2D Color & Shading Utilities (Zero shadowBlur, crisp vector craft)
// ---------------------------------------------------------------------------

const colorShadeCache = new Map<string, string>();

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim();
  if (!clean.startsWith('#')) return null;
  if (clean.length === 4) {
    const r = parseInt(clean[1] + clean[1], 16);
    const g = parseInt(clean[2] + clean[2], 16);
    const b = parseInt(clean[3] + clean[3], 16);
    return [r, g, b];
  }
  if (clean.length === 7) {
    const r = parseInt(clean.slice(1, 3), 16);
    const g = parseInt(clean.slice(3, 5), 16);
    const b = parseInt(clean.slice(5, 7), 16);
    return [r, g, b];
  }
  return null;
}

export function darkenHex(hex: string, factor = 0.35): string {
  const key = `d:${hex}:${factor}`;
  const cached = colorShadeCache.get(key);
  if (cached) return cached;
  const rgb = parseHexRgb(hex);
  if (!rgb) return '#1e293b';
  const k = Math.max(0, 1 - factor);
  const res = `rgb(${Math.round(rgb[0] * k)},${Math.round(rgb[1] * k)},${Math.round(rgb[2] * k)})`;
  colorShadeCache.set(key, res);
  return res;
}

export function lightenHex(hex: string, factor = 0.32): string {
  const key = `l:${hex}:${factor}`;
  const cached = colorShadeCache.get(key);
  if (cached) return cached;
  const rgb = parseHexRgb(hex);
  if (!rgb) return '#f8fafc';
  const r = Math.round(rgb[0] + (255 - rgb[0]) * factor);
  const g = Math.round(rgb[1] + (255 - rgb[1]) * factor);
  const b = Math.round(rgb[2] + (255 - rgb[2]) * factor);
  const res = `rgb(${r},${g},${b})`;
  colorShadeCache.set(key, res);
  return res;
}

export function makeRadialShade(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  baseColor: string,
): CanvasGradient {
  const grad = ctx.createRadialGradient(
    cx - r * 0.28,
    cy - r * 0.32,
    Math.max(1, r * 0.08),
    cx,
    cy,
    Math.max(2, r),
  );
  grad.addColorStop(0, lightenHex(baseColor, 0.38));
  grad.addColorStop(0.55, baseColor);
  grad.addColorStop(1, darkenHex(baseColor, 0.32));
  return grad;
}

export function makeLinearShade(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  baseColor: string,
): CanvasGradient {
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0, lightenHex(baseColor, 0.28));
  grad.addColorStop(0.52, baseColor);
  grad.addColorStop(1, darkenHex(baseColor, 0.32));
  return grad;
}

export function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(2, rx), Math.max(1.5, ry), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShadedCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  baseColor: string,
  outlineColor?: string,
  lw = 2.2,
  specular = true,
): void {
  const safeR = Math.max(0.8, r);
  ctx.beginPath();
  ctx.arc(x, y, safeR, 0, Math.PI * 2);
  ctx.fillStyle = baseColor.startsWith('#') ? makeRadialShade(ctx, x, y, safeR, baseColor) : baseColor;
  ctx.fill();
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = outlineColor ?? darkenHex(baseColor, 0.38);
    ctx.stroke();
  }
  if (specular && safeR >= 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.ellipse(x - safeR * 0.28, y - safeR * 0.32, safeR * 0.3, safeR * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawShadedRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  baseColor: string,
  outlineColor?: string,
  lw = 2.2,
  specular = true,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = baseColor.startsWith('#') ? makeLinearShade(ctx, x, y, x, y + h, baseColor) : baseColor;
  ctx.fill();
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = outlineColor ?? darkenHex(baseColor, 0.38);
    ctx.stroke();
  }
  if (specular && w >= 8 && h >= 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 2.5, Math.max(2, w - 6), Math.min(4.5, h * 0.22), 2);
    ctx.fill();
  }
}

export function drawArticulatedEyes(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  r: number,
  angry = false,
  bulging = false,
  lookDir = 0.2,
  closed = false,
  irisColor = '#0f172a',
): void {
  const sizes = bulging ? [r * 1.18, r * 0.86] : [r, r];
  const xs = [x1, x2];
  for (let i = 0; i < 2; i++) {
    const ex = xs[i];
    const er = Math.max(1.6, sizes[i]);
    if (closed) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - er * 0.9, y);
      ctx.quadraticCurveTo(ex, y + er * 0.5, ex + er * 0.9, y);
      ctx.stroke();
      continue;
    }
    // Slight eye socket shadow arc
    ctx.beginPath();
    ctx.ellipse(ex, y, er * 1.04, er * 0.98, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();

    // Subtle upper sclera shade
    ctx.fillStyle = 'rgba(148,163,184,0.28)';
    ctx.beginPath();
    ctx.arc(ex, y, er * 0.96, Math.PI * 1.1, Math.PI * 1.9);
    ctx.closePath();
    ctx.fill();

    // Iris + Pupil with directional tracking
    const px = ex + er * lookDir;
    const py = y + (bulging ? 0.4 : 0);
    ctx.beginPath();
    ctx.arc(px, py, er * 0.54, 0, Math.PI * 2);
    ctx.fillStyle = irisColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, er * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#020617';
    ctx.fill();

    // Dual catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px - er * 0.16, py - er * 0.2, Math.max(0.8, er * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }

  if (angry) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1 - r * 1.15, y - r * 1.18);
    ctx.quadraticCurveTo(x1, y - r * 0.85, x1 + r * 0.78, y - r * 0.45);
    ctx.moveTo(x2 + r * 1.15, y - r * 1.18);
    ctx.quadraticCurveTo(x2, y - r * 0.85, x2 - r * 0.78, y - r * 0.45);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// High-Craft Sculpted Botanical & Mechanical Vector Primitives
// ---------------------------------------------------------------------------

/** Layered pointed Bezier petal with dual-tone shading and central midrib vein */
export function drawPointedPetal(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  angle: number,
  length: number,
  width: number,
  fillColor: string,
  outlineColor?: string,
  veinColor = 'rgba(255,255,255,0.42)',
  lw = 1.6,
): void {
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(0, 0, 0, -length);
  grad.addColorStop(0, darkenHex(fillColor, 0.22));
  grad.addColorStop(0.45, fillColor);
  grad.addColorStop(1, lightenHex(fillColor, 0.28));

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width * 0.9, -length * 0.28, -width * 0.68, -length * 0.82, 0, -length);
  ctx.bezierCurveTo(width * 0.68, -length * 0.82, width * 0.9, -length * 0.28, 0, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = outlineColor ?? darkenHex(fillColor, 0.4);
  ctx.stroke();

  // Central midrib vein
  ctx.strokeStyle = veinColor;
  ctx.lineWidth = Math.max(1, lw * 0.68);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -length * 0.14);
  ctx.quadraticCurveTo(width * 0.08, -length * 0.48, 0, -length * 0.8);
  ctx.stroke();
  ctx.restore();
}

/** Serrated botanical leaf with midrib & lateral veins */
export function drawBotanicalLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  fillColor: string,
  outlineColor?: string,
  lw = 2,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const stroke = outlineColor ?? darkenHex(fillColor, 0.4);
  const grad = ctx.createLinearGradient(0, 0, 0, -length);
  grad.addColorStop(0, darkenHex(fillColor, 0.2));
  grad.addColorStop(0.55, fillColor);
  grad.addColorStop(1, lightenHex(fillColor, 0.25));

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width * 0.95, -length * 0.24, -width * 0.92, -length * 0.56, -width * 0.54, -length * 0.7);
  ctx.lineTo(-width * 0.34, -length * 0.66);
  ctx.quadraticCurveTo(-width * 0.24, -length * 0.85, 0, -length);
  ctx.quadraticCurveTo(width * 0.24, -length * 0.85, width * 0.34, -length * 0.66);
  ctx.lineTo(width * 0.54, -length * 0.7);
  ctx.bezierCurveTo(width * 0.92, -length * 0.56, width * 0.95, -length * 0.24, 0, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  // Midrib and lateral veins
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, -length * 0.08);
  ctx.lineTo(0, -length * 0.84);
  ctx.moveTo(0, -length * 0.34);
  ctx.lineTo(-width * 0.42, -length * 0.48);
  ctx.moveTo(0, -length * 0.34);
  ctx.lineTo(width * 0.42, -length * 0.48);
  ctx.moveTo(0, -length * 0.56);
  ctx.lineTo(-width * 0.32, -length * 0.67);
  ctx.moveTo(0, -length * 0.56);
  ctx.lineTo(width * 0.32, -length * 0.67);
  ctx.stroke();
  ctx.restore();
}

/** Layer 1: Multi-tiered serrated botanical leaf rosette base */
export function drawBezierLeafBase(
  ctx: CanvasRenderingContext2D,
  s: number,
  leafMain = '#22c55e',
  leafDark = '#15803d',
): void {
  ctx.save();
  const stroke = darkenHex(leafDark, 0.38);
  // Back darker pair of lower leaves
  drawBotanicalLeaf(ctx, -s * 0.04, s * 0.39, -1.28, s * 0.52, s * 0.2, leafDark, stroke, 1.9);
  drawBotanicalLeaf(ctx, s * 0.04, s * 0.39, 1.28, s * 0.52, s * 0.2, leafDark, stroke, 1.9);
  // Front vibrant curled collar leaves
  drawBotanicalLeaf(ctx, -s * 0.02, s * 0.42, -0.92, s * 0.44, s * 0.18, leafMain, stroke, 2.0);
  drawBotanicalLeaf(ctx, s * 0.02, s * 0.42, 0.92, s * 0.44, s * 0.18, leafMain, stroke, 2.0);

  // Center cupped bract collar
  ctx.beginPath();
  ctx.moveTo(-s * 0.17, s * 0.4);
  ctx.quadraticCurveTo(0, s * 0.31, s * 0.17, s * 0.4);
  ctx.quadraticCurveTo(0, s * 0.49, -s * 0.17, s * 0.4);
  ctx.closePath();
  ctx.fillStyle = leafDark;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

/** Layer 2: Tapered organic swaying stem with side stipule leaf */
export function drawSwayingStem(
  ctx: CanvasRenderingContext2D,
  s: number,
  sway: number,
  stemColor: string,
  headX: number,
  headY: number,
  withSideLeaf = true,
): void {
  const stroke = darkenHex(stemColor, 0.4);
  ctx.save();
  const cpX = sway * 0.55 - s * 0.1;
  const cpY = s * 0.1;
  const baseHalf = Math.max(3.2, s * 0.12);
  const topHalf = Math.max(2.1, s * 0.075);

  ctx.beginPath();
  ctx.moveTo(-baseHalf, s * 0.38);
  ctx.quadraticCurveTo(cpX - baseHalf * 0.72, cpY, headX - topHalf, headY + s * 0.06);
  ctx.lineTo(headX + topHalf, headY + s * 0.06);
  ctx.quadraticCurveTo(cpX + baseHalf * 0.72, cpY, baseHalf, s * 0.38);
  ctx.closePath();
  ctx.fillStyle = makeLinearShade(ctx, -baseHalf, s * 0.38, baseHalf + s * 0.1, headY, stemColor);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  // Stem highlight ridge
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-baseHalf * 0.35, s * 0.34);
  ctx.quadraticCurveTo(cpX - baseHalf * 0.25, cpY, headX - topHalf * 0.2, headY + s * 0.08);
  ctx.stroke();

  if (withSideLeaf) {
    const lx = (cpX + headX) * 0.45 + topHalf * 0.8;
    const ly = (s * 0.36 + headY) * 0.5;
    drawBotanicalLeaf(ctx, lx, ly, 0.82, s * 0.22, s * 0.095, lightenHex(stemColor, 0.16), stroke, 1.5);
  }
  ctx.restore();
}

/** Sculpted classic PvZ organic Peashooter head with sweeping trumpet snout, sepal back-crest & curled mouth rim */
export function drawPeashooterHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  s: number,
  bodyCol: string,
  darkCol: string,
  opts: {
    isBlinking?: boolean;
    angry?: boolean;
    snoutScale?: number;
    mouthInnerCol?: string;
    lipCol?: string;
    crestCol?: string;
    irisCol?: string;
  } = {},
): void {
  const stroke = darkenHex(darkCol, 0.42);
  const snoutS = opts.snoutScale ?? 1;
  const mouthInner = opts.mouthInnerCol ?? '#052e16';
  const lipColor = opts.lipCol ?? lightenHex(bodyCol, 0.12);
  const crestCol = opts.crestCol ?? darkCol;

  // Back leafy sepal crest (signature PvZ back-head leaf)
  drawBotanicalLeaf(ctx, hx - s * 0.24, hy - s * 0.08, -1.2, s * 0.27, s * 0.11, crestCol, stroke, 1.8);

  // Unified sculpted cranium + flared trumpet snout polygon
  const grad = ctx.createRadialGradient(hx - s * 0.08, hy - s * 0.14, s * 0.05, hx + s * 0.1, hy, s * 0.56);
  grad.addColorStop(0, lightenHex(bodyCol, 0.34));
  grad.addColorStop(0.55, bodyCol);
  grad.addColorStop(1, darkenHex(bodyCol, 0.3));

  ctx.beginPath();
  ctx.moveTo(hx - s * 0.28, hy + s * 0.04);
  // Cranium top curve
  ctx.bezierCurveTo(hx - s * 0.3, hy - s * 0.34, hx + s * 0.08, hy - s * 0.34, hx + s * 0.2, hy - s * 0.14);
  // Top trumpet flare to snout lip
  ctx.bezierCurveTo(hx + s * 0.3, hy - s * 0.1, hx + s * 0.38 * snoutS, hy - s * 0.18, hx + s * 0.47 * snoutS, hy - s * 0.18);
  // Lip outer arc
  ctx.bezierCurveTo(hx + s * 0.55 * snoutS, hy - s * 0.14, hx + s * 0.55 * snoutS, hy + s * 0.12, hx + s * 0.47 * snoutS, hy + s * 0.16);
  // Bottom trumpet curve to chin
  ctx.bezierCurveTo(hx + s * 0.36 * snoutS, hy + s * 0.16, hx + s * 0.28, hy + s * 0.09, hx + s * 0.14, hy + s * 0.2);
  // Jawline back to neck
  ctx.bezierCurveTo(hx - s * 0.04, hy + s * 0.32, hx - s * 0.26, hy + s * 0.26, hx - s * 0.28, hy + s * 0.04);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  // Cheek fold curve
  ctx.strokeStyle = darkenHex(bodyCol, 0.34);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(hx + s * 0.16, hy + s * 0.03, s * 0.11, -0.7, 1.1);
  ctx.stroke();

  // Specular brow highlight
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.beginPath();
  ctx.ellipse(hx - s * 0.06, hy - s * 0.2, s * 0.14, s * 0.06, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted flared snout rim + dark mouth cavity
  ctx.beginPath();
  ctx.ellipse(hx + s * 0.47 * snoutS, hy - s * 0.01, s * 0.08, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fillStyle = lipColor;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(hx + s * 0.47 * snoutS, hy - s * 0.01, s * 0.052, s * 0.115, 0, 0, Math.PI * 2);
  ctx.fillStyle = mouthInner;
  ctx.fill();

  // Expressive eyes
  drawArticulatedEyes(
    ctx,
    hx - s * 0.06,
    hx + s * 0.11,
    hy - s * 0.07,
    s * 0.064,
    Boolean(opts.angry),
    false,
    0.25,
    Boolean(opts.isBlinking),
    opts.irisCol ?? '#0f172a',
  );
}

/** Sculpted vertical ribbed dome/nut/pumpkin/melon with curved furrows */
export function drawRibbedFruitBody(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  baseCol: string,
  outlineCol: string,
  ribCount = 4,
  ribColor?: string,
): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = makeRadialShade(ctx, cx, cy - ry * 0.1, Math.max(rx, ry), baseCol);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outlineCol;
  ctx.stroke();

  // Curved organic longitudinal ribs
  ctx.strokeStyle = ribColor ?? darkenHex(baseCol, 0.32);
  ctx.lineWidth = 1.7;
  for (let i = 1; i <= ribCount; i++) {
    const frac = (i / (ribCount + 1)) * 2 - 1; // -1..1
    const xOff = frac * rx * 0.85;
    ctx.beginPath();
    ctx.moveTo(cx + xOff * 0.4, cy - ry * 0.92);
    ctx.quadraticCurveTo(cx + xOff * 1.25, cy, cx + xOff * 0.4, cy + ry * 0.92);
    ctx.stroke();
  }

  // Specular shine
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.34, cy - ry * 0.4, rx * 0.24, ry * 0.14, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

/** Organic mushroom with bulbous volva stem, flared collar, gill underside & spotted cap */
export function drawOrganicMushroom(
  ctx: CanvasRenderingContext2D,
  s: number,
  capW: number,
  capH: number,
  capCol: string,
  stemCol: string,
  spotCol: string,
  outlineCol: string,
  stemH = s * 0.4,
): void {
  // Bulbous stalk
  ctx.beginPath();
  ctx.moveTo(-s * 0.14, -s * 0.04);
  ctx.bezierCurveTo(-s * 0.16, s * 0.14, -s * 0.24, stemH * 0.85, -s * 0.18, stemH);
  ctx.quadraticCurveTo(0, stemH + s * 0.06, s * 0.18, stemH);
  ctx.bezierCurveTo(s * 0.24, stemH * 0.85, s * 0.16, s * 0.14, s * 0.14, -s * 0.04);
  ctx.closePath();
  ctx.fillStyle = makeLinearShade(ctx, -s * 0.18, 0, s * 0.18, stemH, stemCol);
  ctx.fill();
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = outlineCol;
  ctx.stroke();

  // Underside gill rim
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.03, capW * 0.96, capH * 0.22, 0, 0, Math.PI * 2);
  ctx.fillStyle = darkenHex(stemCol, 0.24);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = outlineCol;
  ctx.stroke();

  // Radial gills
  ctx.strokeStyle = darkenHex(stemCol, 0.42);
  ctx.lineWidth = 1;
  for (let g = -3; g <= 3; g++) {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.02);
    ctx.lineTo(g * capW * 0.26, -s * 0.02 + capH * 0.14);
    ctx.stroke();
  }

  // Organic bell/umbrella cap
  ctx.beginPath();
  ctx.moveTo(-capW, -s * 0.04);
  ctx.bezierCurveTo(-capW * 1.02, -capH * 0.88, -capW * 0.45, -capH * 1.08, 0, -capH * 1.08);
  ctx.bezierCurveTo(capW * 0.45, -capH * 1.08, capW * 1.02, -capH * 0.88, capW, -s * 0.04);
  ctx.quadraticCurveTo(0, -s * 0.14, -capW, -s * 0.04);
  ctx.closePath();
  ctx.fillStyle = makeRadialShade(ctx, -capW * 0.18, -capH * 0.65, capW * 1.1, capCol);
  ctx.fill();
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = outlineCol;
  ctx.stroke();

  // Irregular fungal spots
  drawShadedCircle(ctx, -capW * 0.42, -capH * 0.52, capW * 0.18, spotCol, outlineCol, 1.2, false);
  drawShadedCircle(ctx, capW * 0.36, -capH * 0.62, capW * 0.14, spotCol, outlineCol, 1.2, false);
  drawShadedCircle(ctx, -capW * 0.05, -capH * 0.82, capW * 0.11, spotCol, outlineCol, 1.1, false);
}

/** Tapered anatomical limb segment (for zombie arms, legs, tails) */
export function drawTaperedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
  fill: string,
  stroke: string,
  lw = 1.9,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
  ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
  ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
  ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
  ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
  ctx.closePath();

  ctx.fillStyle = fill.startsWith('#') ? makeLinearShade(ctx, x1, y1, x2, y2, fill) : fill;
  ctx.fill();
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

/** Multi-beveled riveted mechanical armor plate for Zombots & armored plants/zombies */
export function drawRivetedPlate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke: string,
  lw = 2.4,
  rivetColor = '#e2e8f0',
): void {
  drawShadedRoundRect(ctx, x, y, w, h, r, fill, stroke, lw, true);
  // Subtle inner panel groove
  if (w >= 24 && h >= 18) {
    ctx.strokeStyle = 'rgba(15,23,42,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x + 5, y + 5, w - 10, h - 10, Math.max(2, r - 3));
    ctx.stroke();

    // 4 Corner rivets
    const pad = 6.5;
    const rivets = [
      [x + pad, y + pad],
      [x + w - pad, y + pad],
      [x + pad, y + h - pad],
      [x + w - pad, y + h - pad],
    ];
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = rivetColor;
      ctx.fill();
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
}

/** Mechanical hydraulic piston connecting two points */
export function drawHydraulicPiston(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  cylCol = '#475569',
  rodCol = '#cbd5e1',
  stroke = '#0f172a',
): void {
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  drawTaperedLimb(ctx, x1, y1, mx, my, width * 0.55, width * 0.5, cylCol, stroke, 1.8);
  drawTaperedLimb(ctx, mx, my, x2, y2, width * 0.34, width * 0.3, rodCol, stroke, 1.6);
  drawShadedCircle(ctx, mx, my, width * 0.45, '#d97706', '#451a03', 1.4, false);
}

/** Multi-layered flame tongue polygon */
export function drawFlameTongue(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  outerCol = '#f97316',
  innerCol = '#fde047',
  stroke = '#9a3412',
  flick = 0,
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy + h * 0.25);
  ctx.bezierCurveTo(cx - w, cy + h * 0.1, cx - w * 0.85, cy - h * 0.45, cx + flick, cy - h);
  ctx.bezierCurveTo(cx + w * 0.85, cy - h * 0.45, cx + w, cy + h * 0.1, cx, cy + h * 0.25);
  ctx.closePath();
  ctx.fillStyle = outerCol;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy + h * 0.18);
  ctx.bezierCurveTo(cx - w * 0.55, cy + h * 0.04, cx - w * 0.45, cy - h * 0.3, cx + flick * 0.6, cy - h * 0.65);
  ctx.bezierCurveTo(cx + w * 0.45, cy - h * 0.3, cx + w * 0.55, cy + h * 0.04, cx, cy + h * 0.18);
  ctx.closePath();
  ctx.fillStyle = innerCol;
  ctx.fill();
}

export function drawBruiseCracks(
  ctx: CanvasRenderingContext2D,
  hpRatio: number,
  w: number,
  h: number,
  color: string,
): void {
  if (hpRatio >= 0.66) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.45, -h * 0.38);
  ctx.lineTo(-w * 0.08, -h * 0.12);
  ctx.lineTo(w * 0.34, -h * 0.25);
  ctx.moveTo(-w * 0.08, -h * 0.12);
  ctx.lineTo(-w * 0.14, h * 0.05);
  ctx.stroke();
  if (hpRatio < 0.33) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.25, h * 0.14);
    ctx.lineTo(w * 0.05, h * 0.28);
    ctx.lineTo(w * 0.32, h * 0.44);
    ctx.moveTo(w * 0.18, -h * 0.5);
    ctx.lineTo(0, -h * 0.28);
    ctx.stroke();
  }
  ctx.restore();
}

export type { EnemyId, PlantId };
