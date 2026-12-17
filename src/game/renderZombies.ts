import { WORLDS_BY_ID } from './worldsData';
import { ALL_ENEMIES_DB } from './zombiesData';
import {
  drawGargantuarHeadgear,
  drawGargantuarWeapon,
  getGargantuarTheme,
  drawWorld2038HeadpieceAndProps,
  getWorld2038Style,
} from './renderGargantuars';
import { drawZombotBoss } from './renderZombots';
import {
  ZombieDrawOpts,
  darkenHex,
  drawArticulatedEyes,
  drawBruiseCracks,
  drawContactShadow,
  drawFlameTongue,
  drawPointedPetal,
  drawRibbedFruitBody,
  drawRivetedPlate,
  drawShadedCircle,
  drawShadedRoundRect,
  drawTaperedLimb,
  makeLinearShade,
  makeRadialShade,
} from './renderTypes';
import type { EnemyId, ZombieDef } from './types';

export function drawArmorPieceGeometry(
  ctx: CanvasRenderingContext2D,
  kind: NonNullable<ZombieDef['armorType']> | 'generic',
  s: number,
  ratio = 1,
): void {
  if (kind === 'cone') {
    // Sculpted road cone seated cleanly on skull crown with flanged square base & reflective band
    drawShadedRoundRect(ctx, -s * 0.34, -s * 0.56, s * 0.62, s * 0.09, 3, '#ea580c', '#7c2d12', 2);
    ctx.beginPath();
    ctx.moveTo(-s * 0.27, -s * 0.54);
    ctx.lineTo(s * 0.2, -s * 0.54);
    ctx.lineTo(s * 0.04, -s * 1.08);
    ctx.lineTo(-s * 0.11, -s * 1.08);
    ctx.closePath();
    ctx.fillStyle = makeLinearShade(ctx, -s * 0.22, -s, s * 0.22, -s * 0.5, '#f97316');
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#7c2d12';
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.14, -s * 0.87);
    ctx.lineTo(s * 0.07, -s * 0.87);
    ctx.lineTo(s * 0.11, -s * 0.73);
    ctx.lineTo(-s * 0.18, -s * 0.73);
    ctx.closePath();
    ctx.fill();
    drawBruiseCracks(ctx, ratio, s * 0.22, s * 0.24, '#7c2d12');
  } else if (kind === 'bucket') {
    // Dented galvanized steel bucket seated down onto brow with paint rim & dangling wire handle
    ctx.beginPath();
    ctx.moveTo(-s * 0.28, -s * 0.5);
    ctx.lineTo(-s * 0.33, -s * 0.9);
    ctx.lineTo(s * 0.25, -s * 0.9);
    ctx.lineTo(s * 0.2, -s * 0.5);
    ctx.closePath();
    ctx.fillStyle = makeLinearShade(ctx, -s * 0.32, -s * 0.9, s * 0.26, -s * 0.5, '#94a3b8');
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#334155';
    ctx.stroke();
    // Vertical steel seam & top beaded rim
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-s * 0.04, -s * 0.86);
    ctx.lineTo(-s * 0.04, -s * 0.53);
    ctx.stroke();
    drawShadedRoundRect(ctx, -s * 0.35, -s * 0.92, s * 0.62, s * 0.08, 3, '#cbd5e1', '#334155', 1.8);
    // Curved wire bail handle hanging over face
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-s * 0.04, -s * 0.52, s * 0.25, 0.12, Math.PI - 0.12);
    ctx.stroke();
    ctx.save();
    ctx.translate(-s * 0.04, -s * 0.68);
    drawBruiseCracks(ctx, ratio, s * 0.24, s * 0.18, '#1e293b');
    ctx.restore();
  } else if (kind === 'helmet') {
    // Sculpted football/combat helmet with ear-pad badge, racing stripe & steel wire faceguard cage
    ctx.beginPath();
    ctx.arc(-s * 0.04, -s * 0.52, s * 0.31, Math.PI * 0.88, Math.PI * 2.08);
    ctx.lineTo(s * 0.24, -s * 0.32);
    ctx.quadraticCurveTo(s * 0.14, -s * 0.3, s * 0.1, -s * 0.42);
    ctx.lineTo(-s * 0.28, -s * 0.44);
    ctx.closePath();
    ctx.fillStyle = makeRadialShade(ctx, -s * 0.06, -s * 0.62, s * 0.34, '#dc2626');
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#7f1d1d';
    ctx.stroke();
    // Top center white racing stripe & side star badge
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-s * 0.04, -s * 0.52, s * 0.26, Math.PI * 1.28, Math.PI * 1.72);
    ctx.stroke();
    drawShadedCircle(ctx, s * 0.08, -s * 0.49, s * 0.06, '#f8fafc', '#7f1d1d', 1.3, false);
    // Steel faceguard bars in front of snout
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, -s * 0.48);
    ctx.lineTo(-s * 0.35, -s * 0.42);
    ctx.lineTo(-s * 0.33, -s * 0.3);
    ctx.lineTo(-s * 0.12, -s * 0.34);
    ctx.moveTo(-s * 0.34, -s * 0.36);
    ctx.lineTo(-s * 0.14, -s * 0.4);
    ctx.stroke();
    ctx.save();
    ctx.translate(-s * 0.04, -s * 0.64);
    drawBruiseCracks(ctx, ratio, s * 0.2, s * 0.16, '#450a0a');
    ctx.restore();
  } else if (kind === 'plate' || kind === 'sphere') {
    const isSphere = kind === 'sphere';
    if (isSphere) {
      ctx.beginPath();
      ctx.arc(-s * 0.04, -s * 0.48, s * 0.33, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(125,211,252,0.36)';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#bae6fd';
      ctx.stroke();
      drawShadedRoundRect(ctx, -s * 0.26, -s * 0.24, s * 0.44, s * 0.08, 3, '#94a3b8', '#334155', 1.6);
    } else {
      drawRivetedPlate(ctx, -s * 0.3, -s * 0.78, s * 0.54, s * 0.38, 8, '#64748b', '#1e293b', 2.2, '#e2e8f0');
      drawShadedRoundRect(ctx, -s * 0.26, -s * 0.56, s * 0.24, s * 0.09, 2, '#0f172a', '#475569', 1.3, false);
    }
  } else if (kind === 'brick') {
    // Stacked 3-brick masonry helmet with recessed mortar seams
    drawShadedRoundRect(ctx, -s * 0.32, -s * 0.68, s * 0.28, s * 0.18, 2, '#dc2626', '#450a0a', 1.9);
    drawShadedRoundRect(ctx, -s * 0.02, -s * 0.68, s * 0.26, s * 0.18, 2, '#b91c1c', '#450a0a', 1.9);
    drawShadedRoundRect(ctx, -s * 0.2, -s * 0.87, s * 0.34, s * 0.19, 2, '#ef4444', '#450a0a', 2.0);
    ctx.save();
    ctx.translate(-s * 0.04, -s * 0.68);
    drawBruiseCracks(ctx, ratio, s * 0.26, s * 0.18, '#450a0a');
    ctx.restore();
  } else if (kind === 'crystal') {
    for (const [dx, rot, h] of [
      [-s * 0.14, -0.38, s * 0.34],
      [s * 0.06, 0.34, s * 0.34],
      [-s * 0.04, 0, s * 0.45],
    ] as const) {
      drawPointedPetal(ctx, dx, -s * 0.5, rot, h, s * 0.13, '#38bdf8', '#0284c7', '#e0f2fe', 1.8);
    }
  } else if (kind === 'hive') {
    drawRibbedFruitBody(ctx, -s * 0.04, -s * 0.72, s * 0.26, s * 0.24, '#facc15', '#854d0e', 5, '#b45309');
    drawShadedCircle(ctx, -s * 0.04, -s * 0.68, s * 0.075, '#451a03', '#854d0e', 1.2, false);
  } else if (kind === 'newspaper') {
    // Open folded broadsheet with banner headline, grayscale photo & news columns
    ctx.save();
    ctx.rotate(-0.08);
    drawShadedRoundRect(ctx, -s * 0.58, -s * 0.32, s * 0.4, s * 0.58, 3, '#f8fafc', '#334155', 2);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-s * 0.53, -s * 0.26, s * 0.3, s * 0.08);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-s * 0.53, -s * 0.14, s * 0.15, s * 0.15);
    ctx.fillRect(-s * 0.34, -s * 0.14, s * 0.11, s * 0.04);
    ctx.fillRect(-s * 0.34, -s * 0.06, s * 0.11, s * 0.04);
    ctx.fillRect(-s * 0.53, s * 0.06, s * 0.3, s * 0.035);
    ctx.fillRect(-s * 0.53, s * 0.13, s * 0.24, s * 0.035);
    ctx.restore();
  } else if (kind === 'mirror') {
    drawRivetedPlate(ctx, -s * 0.56, -s * 0.48, s * 0.22, s * 0.94, 5, '#bae6fd', '#0284c7', 2.2, '#f8fafc');
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, -s * 0.32);
    ctx.lineTo(-s * 0.4, -s * 0.08);
    ctx.moveTo(-s * 0.5, s * 0.06);
    ctx.lineTo(-s * 0.4, s * 0.28);
    ctx.stroke();
  } else {
    // Bolted metal screen door shield with mesh grid
    drawRivetedPlate(ctx, -s * 0.56, -s * 0.48, s * 0.22, s * 0.94, 4, '#64748b', '#1e293b', 2.2, '#e2e8f0');
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    for (let gy = -s * 0.34; gy <= s * 0.32; gy += s * 0.13) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.52, gy);
      ctx.lineTo(-s * 0.38, gy);
      ctx.stroke();
    }
  }
}

// 38 Zombot Bosses rendered via modular ./renderZombots.ts

export function drawZombieSprite(
  ctx: CanvasRenderingContext2D,
  enemyId: EnemyId,
  cx: number,
  cy: number,
  scale = 1,
  opts: ZombieDrawOpts = { time: 0 },
): void {
  const def = ALL_ENEMIES_DB[enemyId];
  const shrunkMult = opts.shrunk ? 0.62 : 1.0;
  const finalScale = scale * (def?.scale ?? 1.0) * shrunkMult;
  const s = 41 * finalScale;
  const walk = opts.walkPhase ?? opts.time * 4;
  const stride = Math.sin(walk);
  const bob = Math.abs(Math.cos(walk)) * 2.5;
  const isGarg = Boolean(def?.isGargantuar);

  ctx.save();

  drawContactShadow(ctx, cx, cy + s * 0.86, s * 0.44, s * 0.14);

  ctx.translate(cx, cy - bob);
  if (Boolean(opts.hypnotized) || Boolean(opts.walkingRight)) {
    ctx.scale(-1, 1);
  }

  if (opts.invisible) ctx.globalAlpha *= 0.28;
  if (opts.underground || opts.submerged) ctx.globalAlpha *= 0.65;
  if (opts.dyingProgress && opts.dyingProgress > 0) {
    const dp = Math.min(1, opts.dyingProgress);
    if (opts.deathKind === 'ash') {
      ctx.globalAlpha *= Math.max(0.05, 1 - dp);
      ctx.scale(1 - dp * 0.22, 1 - dp * 0.35);
    } else if (opts.deathKind === 'ice') {
      ctx.globalAlpha *= Math.max(0.08, 1 - dp);
      ctx.scale(1 + dp * 0.12, 1 - dp * 0.12);
    } else {
      ctx.globalAlpha *= Math.max(0.05, 1 - dp);
      ctx.rotate(dp * 1.15);
    }
  }

  // Special non-humanoid creatures
  if (enemyId === 'zombie_chicken' || enemyId === 'zombie_wasp' || enemyId === 'mini_symbiont' || enemyId === 'zombie_falcon') {
    const bodyCol =
      enemyId === 'zombie_wasp'
        ? '#facc15'
        : enemyId === 'mini_symbiont'
        ? '#c084fc'
        : enemyId === 'zombie_falcon'
        ? '#7e22ce'
        : '#e2e8f0';
    if (enemyId === 'zombie_falcon' || enemyId === 'zombie_wasp') {
      const flap = Math.sin(opts.time * 18) * s * 0.22;
      drawPointedPetal(ctx, s * 0.08, -s * 0.04, 0.8 + flap * 0.02, s * 0.56, s * 0.16, enemyId === 'zombie_wasp' ? '#bae6fd' : '#581c87', '#1e293b', '#ffffff', 1.6);
    }
    drawRibbedFruitBody(ctx, 0, 0, s * 0.34, s * 0.26, bodyCol, darkenHex(bodyCol, 0.38), 2);
    drawShadedCircle(ctx, -s * 0.2, -s * 0.08, s * 0.18, '#84cc16', '#365314', 1.8);
    // Sharp beak or wasp stinger
    drawPointedPetal(ctx, -s * 0.34, -s * 0.06, -Math.PI / 2, s * 0.18, s * 0.07, '#f59e0b', '#78350f', '#fde68a', 1.4);
    drawArticulatedEyes(ctx, -s * 0.28, -s * 0.16, -s * 0.1, s * 0.05, true, false, -0.25);
    if (opts.isFrozenIceBlock) {
      drawShadedRoundRect(ctx, -s * 0.45, -s * 0.45, s * 0.9, s * 0.9, 8, 'rgba(103,232,249,0.52)', '#e0f2fe', 2.4);
    }
    ctx.restore();
    return;
  }

  if (enemyId === 'mini_golem' || enemyId === 'sand_golem_zombie') {
    const rockCol = enemyId === 'mini_golem' ? '#d97706' : '#a16207';
    drawRivetedPlate(ctx, -s * 0.42, -s * 0.32, s * 0.84, s * 0.82, 12, rockCol, '#451a03', 2.4, '#fde68a');
    drawTaperedLimb(ctx, -s * 0.42, -s * 0.04, -s * 0.58, s * 0.32, s * 0.14, s * 0.16, '#f59e0b', '#78350f', 2);
    drawTaperedLimb(ctx, s * 0.42, -s * 0.04, s * 0.58, s * 0.32, s * 0.14, s * 0.16, '#f59e0b', '#78350f', 2);
    drawRivetedPlate(ctx, -s * 0.28, -s * 0.68, s * 0.56, s * 0.42, 10, '#b45309', '#451a03', 2.2);
    drawArticulatedEyes(ctx, -s * 0.12, s * 0.06, -s * 0.46, s * 0.06, true, false, -0.25);
    if (opts.isFrozenIceBlock) {
      drawShadedRoundRect(ctx, -s * 0.55, -s * 0.8, s * 1.1, s * 1.4, 10, 'rgba(103,232,249,0.52)', '#e0f2fe', 2.4);
    }
    ctx.restore();
    return;
  }

  if (enemyId === 'scanner_drone_zombie' || enemyId === 'future_scanner_drone_w') {
    const isWorldDrone = enemyId === 'future_scanner_drone_w';
    ctx.save();
    ctx.fillStyle = isWorldDrone ? 'rgba(34,211,238,0.22)' : 'rgba(56,189,248,0.18)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.24, 0);
    ctx.lineTo(-s * 1.35, -s * 0.35);
    ctx.lineTo(-s * 1.35, s * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    drawRivetedPlate(ctx, -s * 0.44, -s * 0.28, s * 0.88, s * 0.44, 14, isWorldDrone ? '#0e7490' : '#475569', '#0f172a', 2.4);
    drawShadedCircle(ctx, -s * 0.2, -s * 0.06, s * 0.13, isWorldDrone ? '#67e8f9' : '#38bdf8', '#0284c7', 2);
    drawShadedRoundRect(ctx, -s * 0.56, -s * 0.36, s * 1.12, s * 0.1, 4, '#94a3b8', '#334155', 1.6);
    if (isWorldDrone) {
      const spin = Math.sin(opts.time * 26) * s * 0.16;
      drawShadedRoundRect(ctx, -s * 0.46 - spin * 0.4, -s * 0.48, s * 0.28 + Math.abs(spin), s * 0.08, 3, '#38bdf8', '#0369a1', 1.5);
      drawShadedRoundRect(ctx, s * 0.18 - spin * 0.4, -s * 0.48, s * 0.28 + Math.abs(spin), s * 0.08, 3, '#38bdf8', '#0369a1', 1.5);
    }
    if (opts.isFrozenIceBlock) {
      drawShadedRoundRect(ctx, -s * 0.55, -s * 0.55, s * 1.1, s * 1.0, 10, 'rgba(103,232,249,0.52)', '#e0f2fe', 2.4);
    }
    ctx.restore();
    return;
  }

  // All 38 Zombot Bosses
  if (def?.isZomboss || enemyId === 'zomboss_mecha') {
    drawZombotBoss(ctx, enemyId, s, opts, def?.worldId, def?.worldId ? WORLDS_BY_ID[def.worldId]?.acc : undefined);
    ctx.restore();
    return;
  }

  // Additional Special Non-Humanoid World-Exclusive Zombies
  if (enemyId === 'sky_biplane_pilot' || enemyId === 'sky_airship_gunner') {
    const isBiplane = enemyId === 'sky_biplane_pilot';
    drawRivetedPlate(ctx, -s * 0.68, -s * 0.16, s * 1.36, s * 0.44, 12, isBiplane ? '#b91c1c' : '#475569', '#0f172a', 2.4);
    drawRivetedPlate(ctx, -s * 0.35, -s * 0.44, s * 0.72, s * 0.16, 6, isBiplane ? '#fde047' : '#cbd5e1', '#334155', 2);
    drawShadedCircle(ctx, 0, -s * 0.32, s * 0.2, '#84cc16', '#365314', 2);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.06, -s * 0.34, s * 0.048, true);
    if (isBiplane) {
      drawShadedRoundRect(ctx, -s * 0.76, -s * 0.32 + Math.sin(opts.time * 28) * 6, s * 0.1, s * 0.64, 4, '#cbd5e1', '#334155', 1.6);
    } else {
      drawShadedRoundRect(ctx, -s * 0.82, s * 0.04, s * 0.32, s * 0.14, 4, '#1e293b', '#0f172a', 1.8);
    }
    ctx.restore();
    return;
  }

  if (enemyId === 'holiday_snowman') {
    drawShadedCircle(ctx, 0, s * 0.38, s * 0.34, '#f8fafc', '#94a3b8', 2.2);
    drawShadedCircle(ctx, 0, -s * 0.04, s * 0.26, '#f8fafc', '#94a3b8', 2.2);
    drawShadedCircle(ctx, 0, -s * 0.42, s * 0.2, '#f8fafc', '#94a3b8', 2.2);
    drawShadedRoundRect(ctx, -s * 0.18, -s * 0.76, s * 0.36, s * 0.24, 4, '#1e293b', '#0f172a', 1.8);
    drawShadedRoundRect(ctx, -s * 0.24, -s * 0.22, s * 0.48, s * 0.1, 4, '#dc2626', '#7f1d1d', 1.6);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.04, -s * 0.45, s * 0.042, false);
    drawPointedPetal(ctx, -s * 0.08, -s * 0.38, -Math.PI / 2, s * 0.2, s * 0.06, '#f97316', '#c2410c', '#fed7aa', 1.2);
    ctx.restore();
    return;
  }

  if (enemyId === 'holiday_festive_sleigh') {
    drawRivetedPlate(ctx, -s * 0.78, s * 0.36, s * 1.56, s * 0.14, 6, '#facc15', '#854d0e', 2.2);
    drawRivetedPlate(ctx, -s * 0.64, -s * 0.16, s * 1.28, s * 0.52, 12, '#b91c1c', '#450a0a', 2.4);
    drawRivetedPlate(ctx, s * 0.1, -s * 0.46, s * 0.34, s * 0.32, 4, '#22c55e', '#14532d', 1.8);
    drawShadedCircle(ctx, -s * 0.24, -s * 0.34, s * 0.2, '#84cc16', '#365314', 2);
    drawArticulatedEyes(ctx, -s * 0.32, -s * 0.18, -s * 0.36, s * 0.048, true);
    ctx.restore();
    return;
  }

  if (enemyId === 'anniv_giant_cake') {
    drawRivetedPlate(ctx, -s * 0.56, s * 0.06, s * 1.12, s * 0.48, 10, '#f472b6', '#9d174d', 2.4, '#fdf2f8');
    drawRivetedPlate(ctx, -s * 0.42, -s * 0.32, s * 0.84, s * 0.4, 8, '#fef08a', '#b45309', 2.2);
    drawShadedCircle(ctx, 0, -s * 0.5, s * 0.2, '#84cc16', '#365314', 2);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.05, -s * 0.52, s * 0.046, true);
    for (const cxp of [-s * 0.3, s * 0.22]) {
      drawShadedRoundRect(ctx, cxp, -s * 0.56, s * 0.08, s * 0.22, 2, cxp < 0 ? '#ef4444' : '#38bdf8', '#0f172a', 1.4);
      drawFlameTongue(ctx, cxp + s * 0.04, -s * 0.56, s * 0.06, s * 0.14, '#f97316', '#fde047', '#9a3412');
    }
    ctx.restore();
    return;
  }

  if (enemyId === 'abyssal_lantern_fish') {
    drawRibbedFruitBody(ctx, 0, 0, s * 0.46, s * 0.38, '#1e3a8a', '#0f172a', 3);
    drawPointedPetal(ctx, s * 0.36, 0, Math.PI / 2, s * 0.42, s * 0.18, '#0f172a', '#38bdf8', '#38bdf8', 1.8);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.14, -s * 0.36);
    ctx.quadraticCurveTo(-s * 0.48, -s * 0.78, -s * 0.62, -s * 0.32);
    ctx.stroke();
    drawShadedCircle(ctx, -s * 0.62, -s * 0.32, s * 0.11, '#fde047', '#ca8a04', 1.8);
    drawArticulatedEyes(ctx, -s * 0.24, -s * 0.08, -s * 0.1, s * 0.06, true);
    ctx.restore();
    return;
  }

  if (enemyId === 'desert_armored_scorpion') {
    drawRivetedPlate(ctx, -s * 0.48, -s * 0.08, s * 0.96, s * 0.46, 14, '#b45309', '#451a03', 2.4);
    drawTaperedLimb(ctx, s * 0.38, s * 0.04, s * 0.68, -s * 0.34, s * 0.11, s * 0.08, '#d97706', '#78350f', 2);
    drawTaperedLimb(ctx, s * 0.68, -s * 0.34, s * 0.28, -s * 0.72, s * 0.08, s * 0.04, '#f59e0b', '#78350f', 2);
    drawPointedPetal(ctx, s * 0.28, -s * 0.72, -1.1, s * 0.22, s * 0.07, '#ef4444', '#7f1d1d', '#fca5a5', 1.4);
    drawShadedCircle(ctx, -s * 0.58, s * 0.18, s * 0.16, '#f59e0b', '#78350f', 2);
    drawShadedCircle(ctx, -s * 0.24, -s * 0.26, s * 0.2, '#84cc16', '#365314', 2);
    drawArticulatedEyes(ctx, -s * 0.34, -s * 0.2, -s * 0.28, s * 0.048, true);
    ctx.restore();
    return;
  }

  if (
    enemyId === 'desert_sandstone_colossus' ||
    enemyId === 'pu41_dimensional_colossus' ||
    enemyId === 'pu42_antimatter_titan' ||
    enemyId === 'galactic_asteroid_mech' ||
    enemyId === 'steam_boiler_automaton'
  ) {
    const bodyCol =
      enemyId === 'desert_sandstone_colossus' ? '#d97706'
      : enemyId === 'pu41_dimensional_colossus' ? '#7e22ce'
      : enemyId === 'pu42_antimatter_titan' ? '#1e1b4b'
      : enemyId === 'galactic_asteroid_mech' ? '#57534e'
      : '#9a3412';
    const edgeCol = enemyId === 'pu42_antimatter_titan' ? '#818cf8' : darkenHex(bodyCol, 0.4);
    drawRivetedPlate(ctx, -s * 0.5, -s * 0.42, s * 1.0, s * 0.96, 14, bodyCol, edgeCol, 2.6);
    drawTaperedLimb(ctx, -s * 0.48, -s * 0.2, -s * 0.62, s * 0.26, s * 0.16, s * 0.18, bodyCol, edgeCol, 2);
    drawTaperedLimb(ctx, s * 0.48, -s * 0.2, s * 0.62, s * 0.26, s * 0.16, s * 0.18, bodyCol, edgeCol, 2);
    drawRivetedPlate(ctx, -s * 0.28, -s * 0.78, s * 0.56, s * 0.44, 10, bodyCol, edgeCol, 2.2);
    drawArticulatedEyes(ctx, -s * 0.12, s * 0.06, -s * 0.56, s * 0.06, true, false, -0.25);
    if (enemyId === 'steam_boiler_automaton') {
      drawShadedRoundRect(ctx, s * 0.18, -s * 0.84, s * 0.16, s * 0.34, 4, '#475569', '#0f172a', 2);
    }
    ctx.restore();
    return;
  }

  if (enemyId === 'modernexp_scooter_courier') {
    drawShadedCircle(ctx, -s * 0.44, s * 0.46, s * 0.18, '#1e293b', '#0f172a', 2.2);
    drawShadedCircle(ctx, s * 0.38, s * 0.46, s * 0.18, '#1e293b', '#0f172a', 2.2);
    drawRivetedPlate(ctx, -s * 0.48, s * 0.18, s * 0.92, s * 0.24, 8, '#ef4444', '#7f1d1d', 2.2);
    drawRivetedPlate(ctx, s * 0.18, -s * 0.18, s * 0.32, s * 0.32, 5, '#facc15', '#854d0e', 2);
    drawShadedCircle(ctx, -s * 0.14, -s * 0.3, s * 0.22, '#84cc16', '#365314', 2);
    drawShadedRoundRect(ctx, -s * 0.34, -s * 0.54, s * 0.4, s * 0.2, 6, '#38bdf8', '#0369a1', 1.8);
    drawArticulatedEyes(ctx, -s * 0.22, -s * 0.08, -s * 0.32, s * 0.05, true);
    ctx.restore();
    return;
  }

  if (enemyId === 'halloween_scarecrow') {
    drawShadedRoundRect(ctx, -s * 0.06, -s * 0.3, s * 0.12, s * 0.95, 3, '#78350f', '#451a03', 2);
    drawShadedRoundRect(ctx, -s * 0.48, -s * 0.02, s * 0.96, s * 0.14, 4, '#a16207', '#451a03', 2);
    drawRivetedPlate(ctx, -s * 0.26, -s * 0.1, s * 0.52, s * 0.52, 8, '#d97706', '#78350f', 2.2);
    drawRibbedFruitBody(ctx, 0, -s * 0.36, s * 0.26, s * 0.25, '#f97316', '#7c2d12', 4);
    drawShadedRoundRect(ctx, -s * 0.32, -s * 0.62, s * 0.64, s * 0.14, 5, '#92400e', '#451a03', 1.8);
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.08, -s * 0.38, s * 0.055, true);
    ctx.restore();
    return;
  }

  if (enemyId === 'zomboni') {
    // Detailed Ice Resurfacer Truck: rear tank, exhaust chimney, front conditioner blade, treaded tires & hunched driver
    drawRivetedPlate(ctx, -s * 0.72, -s * 0.34, s * 1.44, s * 0.64, 12, '#e0f2fe', '#0369a1', 2.4);
    drawShadedRoundRect(ctx, -s * 0.62, -s * 0.1, s * 1.24, s * 0.14, 4, '#0284c7', '#075985', 1.4, false);
    // Exhaust chimney + front ice scraper blade
    drawShadedRoundRect(ctx, s * 0.42, -s * 0.56, s * 0.12, s * 0.24, 3, '#475569', '#0f172a', 1.8);
    drawShadedRoundRect(ctx, -s * 0.84, s * 0.16, s * 0.22, s * 0.22, 4, '#94a3b8', '#334155', 1.8);
    for (const wx of [-s * 0.4, s * 0.4]) {
      drawShadedCircle(ctx, wx, s * 0.34, s * 0.19, '#1e293b', '#0f172a', 2.2);
      drawShadedCircle(ctx, wx, s * 0.34, s * 0.08, '#cbd5e1', '#475569', 1.4, false);
    }
    drawShadedCircle(ctx, s * 0.08, -s * 0.46, s * 0.21, '#84cc16', '#365314', 2);
    drawShadedRoundRect(ctx, -s * 0.04, -s * 0.64, s * 0.26, s * 0.12, 4, '#0284c7', '#0c4a6e', 1.6);
    drawArticulatedEyes(ctx, -s * 0.03, s * 0.11, -s * 0.48, s * 0.052, true);
    ctx.restore();
    return;
  }

  const gargTheme = isGarg ? getGargantuarTheme(enemyId) : null;
  const w2038 = !isGarg ? getWorld2038Style(enemyId) : undefined;
  const hpRatio = opts.hpRatio ?? 1;
  const lostForearm = !isGarg && hpRatio < 0.5;

  // Palette by status & zombie class
  const skinColor = opts.hypnotized
    ? '#f472b6'
    : opts.sunInfected
    ? '#fde047'
    : opts.burning
    ? '#fb923c'
    : opts.inked
    ? '#4338ca'
    : opts.poisonStacks
    ? '#a855f7'
    : opts.frozen || opts.slowed
    ? '#7dd3fc'
    : opts.sapped
    ? '#fbbf24'
    : gargTheme
    ? gargTheme.skin
    : w2038?.skin
    ? w2038.skin
    : enemyId === 'vampire_count_zombie' || enemyId === 'obsidian_knight' || enemyId === 'medieval_black_knight'
    ? '#cbd5e1'
    : enemyId === 'frost_prehistoric_yeti' || enemyId === 'snowspring_armored_polar_bear'
    ? '#e0f2fe'
    : '#84cc16';

  const worldCoat = def?.worldId ? WORLDS_BY_ID[def.worldId]?.palette[0] : undefined;
  const coatColor =
    gargTheme
      ? gargTheme.coat
      : w2038
      ? w2038.coat
      : enemyId === 'boxer_zombie' || enemyId === 'net_gladiator'
      ? '#991b1b'
      : enemyId === 'paradox_zombie'
      ? '#6b21a8'
      : enemyId === 'dj_mixer' || enemyId === 'breakdancer_zombie' || enemyId === 'neon_dj_speaker' || enemyId === 'neon_breakdancer_crew'
      ? '#db2777'
      : enemyId === 'shaolin_monk_zombie' || enemyId === 'kungfu_staff_monk'
      ? '#ea580c'
      : enemyId === 'centurion_tortoise'
      ? '#b91c1c'
      : enemyId === 'obsidian_knight'
      ? '#1e293b'
      : enemyId === 'knight_king_zombie'
      ? '#334155'
      : enemyId === 'egypt_long_mummy'
      ? '#fef3c7'
      : worldCoat
      ? darkenHex(worldCoat, 0.24)
      : def?.category === 'especial_mundo'
      ? '#7c2d12'
      : '#57534e';

  const pantDark = gargTheme ? darkenHex(gargTheme.pants, 0.2) : w2038 ? darkenHex(w2038.pants, 0.18) : '#334155';
  const pantLight = gargTheme ? gargTheme.pants : w2038 ? w2038.pants : '#475569';
  const skinStroke = darkenHex(skinColor, 0.4);
  const coatStroke = w2038?.glitchOutline ? '#22d3ee' : darkenHex(coatColor, 0.42);

  if (opts.paragliding) {
    ctx.beginPath();
    ctx.arc(0, -s * 0.95, s * 0.55, Math.PI, 0);
    ctx.fillStyle = makeRadialShade(ctx, 0, -s * 1.0, s * 0.55, '#38bdf8');
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#0369a1';
    ctx.stroke();
  }

  // Glitch chromatic aura for PU41
  if (w2038?.glitchOutline || enemyId === 'garg_pu41') {
    ctx.save();
    ctx.globalAlpha *= 0.48;
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(-s * 0.34, -s * 0.54, s * 0.68, s * 1.02);
    ctx.strokeStyle = '#22d3ee';
    ctx.strokeRect(-s * 0.28, -s * 0.5, s * 0.68, s * 1.02);
    ctx.restore();
  }

  // Crystal floating shards aura for PU42
  if (w2038?.crystalBody || enemyId === 'garg_pu42') {
    for (const [cxo, cyo, col] of [
      [-s * 0.38, -s * 0.15, '#38bdf8'],
      [s * 0.36, -s * 0.25, '#c084fc'],
      [-s * 0.32, s * 0.26, '#a5f3fc'],
    ] as const) {
      drawPointedPetal(ctx, cxo, cyo + Math.sin(opts.time * 5 + cxo) * 3, 0.2, s * 0.2, s * 0.08, col, '#1e1b4b', '#ffffff', 1.2);
    }
  }

  // ---- Articulated 10-Piece Anatomical Humanoid Rig (Zero Stick Lines!) ----
  const drawArticulatedLeg = (hipX: number, phase: number, trouserCol: string) => {
    const thighAng = phase * 0.45;
    const kneeX = hipX + Math.sin(thighAng) * s * 0.21;
    const kneeY = s * 0.48 + Math.cos(thighAng) * s * 0.18;
    const shinAng = thighAng - Math.max(0, -phase) * 0.42;
    const footX = kneeX + Math.sin(shinAng) * s * 0.19;
    const footY = kneeY + Math.cos(shinAng) * s * 0.19;

    drawTaperedLimb(ctx, hipX, s * 0.42, kneeX, kneeY, s * 0.1, s * 0.08, trouserCol, '#1e293b', 1.8);
    drawTaperedLimb(ctx, kneeX, kneeY, footX, footY, s * 0.08, s * 0.065, darkenHex(trouserCol, 0.12), '#1e293b', 1.8);
    drawShadedRoundRect(ctx, footX - s * 0.15, footY - s * 0.03, s * 0.22, s * 0.11, 4, '#334155', '#0f172a', 1.7, false);
  };

  // (1) Back Leg
  drawArticulatedLeg(-s * 0.08, -stride, pantDark);

  const smashWindup = isGarg ? Math.max(0, Math.min(1, opts.smashProgress ?? 0)) : 0;
  const gargArmLift = isGarg
    ? opts.isSmashingImpact
      ? -0.95
      : smashWindup > 0
      ? smashWindup * 1.45
      : 0
    : 0;

  // (2) Back Outstretched Shambling Arm
  ctx.save();
  ctx.translate(-s * 0.14, -s * 0.02);
  ctx.rotate(isGarg ? gargArmLift - 0.18 : stride * 0.16 - 0.16);
  drawTaperedLimb(ctx, 0, 0, -s * 0.24, -s * 0.02, s * 0.085, s * 0.072, coatColor, coatStroke, 1.8);
  drawTaperedLimb(ctx, -s * 0.24, -s * 0.02, -s * 0.48, 0, s * 0.068, s * 0.055, skinColor, skinStroke, 1.7);
  drawShadedCircle(ctx, -s * 0.5, 0, s * 0.065, skinColor, skinStroke, 1.5, false);
  ctx.strokeStyle = skinStroke;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-s * 0.54, -s * 0.02);
  ctx.lineTo(-s * 0.61, -s * 0.05);
  ctx.moveTo(-s * 0.55, s * 0.02);
  ctx.lineTo(-s * 0.62, s * 0.04);
  ctx.stroke();
  ctx.restore();

  // (3) Front Leg
  drawArticulatedLeg(s * 0.1, stride, pantLight);

  // (4) Sculpted Torso (Hunched Massive Torso for Gargantuars, Tailored Suit/Outfit for Standard)
  const torsoW = isGarg ? 0.34 : 0.24;
  ctx.beginPath();
  ctx.moveTo(-s * torsoW, -s * (isGarg ? 0.22 : 0.14));
  ctx.lineTo(s * (torsoW + (isGarg ? 0.06 : 0)), -s * (isGarg ? 0.26 : 0.14));
  ctx.lineTo(s * (torsoW + 0.05), s * 0.44);
  ctx.lineTo(s * 0.14, s * 0.49);
  ctx.lineTo(0, s * 0.43);
  ctx.lineTo(-s * 0.14, s * 0.5);
  ctx.lineTo(-s * (torsoW + 0.04), s * 0.44);
  ctx.closePath();
  ctx.fillStyle = makeLinearShade(ctx, -s * 0.28, -s * 0.18, s * 0.28, s * 0.48, coatColor);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = coatStroke;
  ctx.stroke();

  if (enemyId === 'egypt_long_mummy' || def?.worldId === 'ancient_egypt') {
    for (let row = 0; row < 4; row++) {
      drawShadedRoundRect(ctx, -s * 0.25, -s * 0.04 + row * s * 0.12, s * 0.5, s * 0.065, 3, '#f5f5f4', '#a8a29e', 1.2, false);
    }
    drawShadedRoundRect(ctx, -s * 0.22, -s * 0.13, s * 0.44, s * 0.1, 3, '#facc15', '#854d0e', 1.4, false);
  } else if (gargTheme) {
    // Themed Gargantuar belt/armor chest & brass buckle
    drawShadedRoundRect(ctx, -s * 0.28, s * 0.05, s * 0.56, s * 0.36, 5, gargTheme.pants, darkenHex(gargTheme.pants, 0.35), 1.8, false);
    drawShadedRoundRect(ctx, -s * 0.32, s * 0.26, s * 0.64, s * 0.08, 3, '#451a03', '#1c1917', 1.4, false);
    drawShadedCircle(ctx, 0, s * 0.3, s * 0.06, gargTheme.accent, '#451a03', 1.2, false);
    drawShadedRoundRect(ctx, -s * 0.22, -s * 0.18, s * 0.11, s * 0.24, 2, gargTheme.pants, '#1e293b', 1.4, false);
    drawShadedRoundRect(ctx, s * 0.11, -s * 0.18, s * 0.11, s * 0.24, 2, gargTheme.pants, '#1e293b', 1.4, false);
  } else if (w2038) {
    // World 20-38 distinct torso details (space stripes / festive sweater / neon harness / heraldic cross / agent tie)
    if (def?.worldId === 'moon_base_z') {
      drawShadedRoundRect(ctx, -s * 0.24, s * 0.02, s * 0.48, s * 0.08, 2, '#f97316', '#9a3412', 1.2, false);
      drawShadedRoundRect(ctx, -s * 0.14, -s * 0.1, s * 0.28, s * 0.14, 3, '#38bdf8', '#0284c7', 1.3, false);
    } else if (def?.worldId === 'holiday_mashup') {
      drawShadedRoundRect(ctx, -s * 0.24, s * 0.02, s * 0.48, s * 0.12, 3, '#fde047', '#ca8a04', 1.2, false);
    } else if (def?.worldId === 'medieval_kingdom') {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-s * 0.04, -s * 0.12, s * 0.08, s * 0.44);
      ctx.fillRect(-s * 0.18, s * 0.04, s * 0.36, s * 0.08);
    } else {
      drawShadedRoundRect(ctx, -s * 0.24, s * 0.28, s * 0.48, s * 0.07, 2, '#1e293b', '#0f172a', 1.2, false);
      drawShadedRoundRect(ctx, -s * 0.07, s * 0.27, s * 0.12, s * 0.09, 2, '#facc15', '#854d0e', 1.2, false);
    }
  } else {
    // Classic shirt V-neck, lapels, belt & crooked tie
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.13);
    ctx.lineTo(s * 0.06, -s * 0.13);
    ctx.lineTo(-s * 0.05, s * 0.11);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.06, -s * 0.09);
    ctx.lineTo(0, s * 0.23);
    ctx.lineTo(-s * 0.06, s * 0.3);
    ctx.lineTo(-s * 0.12, s * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (def?.armorType === 'helmet') {
      drawShadedRoundRect(ctx, -s * 0.3, -s * 0.16, s * 0.6, s * 0.16, 6, '#dc2626', '#7f1d1d', 1.8);
    }
    drawShadedRoundRect(ctx, -s * 0.26, s * 0.3, s * 0.52, s * 0.07, 2, '#451a03', '#1c1917', 1.2, false);
    drawShadedRoundRect(ctx, -s * 0.08, s * 0.29, s * 0.12, s * 0.09, 2, '#facc15', '#854d0e', 1.2, false);
  }

  // Theme Imp on Gargantuar back before thrown
  if (isGarg && !opts.impThrown) {
    drawShadedRoundRect(ctx, s * 0.16, -s * 0.38, s * 0.24, s * 0.26, 4, gargTheme?.impHatColor ?? '#78350f', '#0f172a', 1.6);
    drawShadedCircle(ctx, s * 0.28, -s * 0.48, s * 0.16, skinColor, skinStroke, 1.8);
    drawArticulatedEyes(ctx, s * 0.21, s * 0.31, -s * 0.5, s * 0.036, true);
  }

  // (5) Sculpted Zombie Skull + Open Snapping Jaw
  const headX = -s * 0.04;
  const headY = isGarg ? -s * 0.42 : -s * 0.38;
  const jawDrop = !isGarg && opts.isBiting ? Math.abs(Math.sin(opts.bitePhase ?? opts.time * 12)) * s * 0.11 : s * 0.035;

  ctx.fillStyle = '#450a0a';
  ctx.beginPath();
  ctx.roundRect(headX - s * 0.21, headY + s * 0.04, s * 0.35, s * 0.13 + jawDrop, 4);
  ctx.fill();

  drawShadedRoundRect(ctx, headX - s * 0.21, headY + s * 0.09 + jawDrop, s * 0.36, s * 0.14, 6, darkenHex(skinColor, 0.14), skinStroke, 2, false);
  ctx.fillStyle = '#fef9c3';
  for (const tx of [-s * 0.15, -s * 0.06, s * 0.03]) {
    ctx.fillRect(headX + tx, headY + s * 0.05, s * 0.048, s * 0.048);
    ctx.fillRect(headX + tx + 1, headY + s * 0.07 + jawDrop, s * 0.042, s * 0.042);
  }

  drawShadedCircle(ctx, headX + s * 0.24, headY - s * 0.02, s * 0.08, skinColor, skinStroke, 1.6, false);
  ctx.beginPath();
  ctx.moveTo(headX - s * 0.27, headY + s * 0.02);
  ctx.bezierCurveTo(headX - s * 0.31, headY - s * 0.35, headX + s * 0.25, headY - s * 0.35, headX + s * 0.27, headY);
  ctx.bezierCurveTo(headX + s * 0.27, headY + s * 0.11, headX + s * 0.08, headY + s * 0.08, headX - s * 0.27, headY + s * 0.08);
  ctx.closePath();
  ctx.fillStyle = makeRadialShade(ctx, headX - s * 0.05, headY - s * 0.12, s * 0.32, skinColor);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = skinStroke;
  ctx.stroke();

  if (!gargTheme && !w2038) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headX - s * 0.04, headY - s * 0.27);
    ctx.quadraticCurveTo(headX + s * 0.06, headY - s * 0.39, headX + s * 0.15, headY - s * 0.3);
    ctx.moveTo(headX + s * 0.04, headY - s * 0.27);
    ctx.quadraticCurveTo(headX + s * 0.17, headY - s * 0.38, headX + s * 0.23, headY - s * 0.24);
    ctx.stroke();
  }

  drawArticulatedEyes(ctx, headX - s * 0.13, headX + s * 0.05, headY - s * 0.05, s * 0.066, opts.enraged || enemyId === 'boxer_zombie', true, -0.25);

  if (enemyId === 'illusionist_zombie') {
    drawShadedCircle(ctx, headX + s * 0.28, headY + s * 0.06, s * 0.22, '#c084fc', '#581c87', 2);
    drawArticulatedEyes(ctx, headX + s * 0.18, headX + s * 0.34, headY + s * 0.02, s * 0.048, true, false, -0.25);
  }

  if (gargTheme) {
    drawGargantuarHeadgear(ctx, gargTheme, headX, headY, s);
  } else if (w2038) {
    drawWorld2038HeadpieceAndProps(ctx, enemyId, w2038, headX, headY, s);
  }

  // Armor / Headgear with progressive damage cracks
  if (opts.hasArmor !== false && (opts.armorRatio ?? 1) > 0) {
    const ar = opts.armorRatio ?? 1;
    if (enemyId === 'boxer_zombie') {
      ctx.beginPath();
      ctx.arc(headX, headY - s * 0.06, s * 0.32, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fillStyle = makeRadialShade(ctx, headX, headY - s * 0.1, s * 0.32, '#dc2626');
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#7f1d1d';
      ctx.stroke();
      drawShadedCircle(ctx, headX + s * 0.22, headY - s * 0.02, s * 0.09, '#991b1b', '#450a0a', 1.5);
    } else if (enemyId === 'obsidian_knight') {
      drawRivetedPlate(ctx, headX - s * 0.28, headY - s * 0.36, s * 0.56, s * 0.44, 6, '#1e293b', '#f97316', 2.4);
      drawBruiseCracks(ctx, ar, s * 0.2, s * 0.18, '#f97316');
    } else if (enemyId === 'pirate_barrel_zombie') {
      drawRivetedPlate(ctx, -s * 0.52, -s * 0.16, s * 0.66, s * 0.72, 12, '#78350f', '#451a03', 2.4, '#94a3b8');
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, s * 0.02);
      ctx.lineTo(s * 0.12, s * 0.02);
      ctx.moveTo(-s * 0.5, s * 0.34);
      ctx.lineTo(s * 0.12, s * 0.34);
      ctx.stroke();
      drawBruiseCracks(ctx, ar, s * 0.26, s * 0.24, '#451a03');
    } else if (def?.armorType) {
      drawArmorPieceGeometry(ctx, def.armorType, s, ar);
    }
  }

  // (6) Front Outstretched Articulated Arm + Weapons / Props (with progressive forearm loss < 50% HP)
  const punchReach = opts.isPunching ? s * 0.32 : 0;
  ctx.save();
  ctx.translate(s * 0.12, s * 0.03);
  ctx.rotate(isGarg ? gargArmLift : -stride * 0.14 + 0.06);
  drawTaperedLimb(ctx, 0, 0, -s * 0.26 - punchReach * 0.5, s * 0.04, s * 0.088, s * 0.074, coatColor, coatStroke, 1.8);
  drawShadedRoundRect(ctx, -s * 0.31 - punchReach * 0.5, -s * 0.02, s * 0.08, s * 0.13, 2, '#e2e8f0', '#475569', 1.2, false);

  if (lostForearm) {
    // Ragged exposed bone stump at elbow (<50% HP)
    drawShadedCircle(ctx, -s * 0.33, s * 0.045, s * 0.048, '#fef9c3', '#78350f', 1.4, false);
  } else {
    drawTaperedLimb(ctx, -s * 0.26 - punchReach * 0.5, s * 0.04, -s * 0.52 - punchReach, s * 0.06, s * 0.07, s * 0.056, skinColor, skinStroke, 1.8);

    if (gargTheme) {
      drawGargantuarWeapon(ctx, gargTheme, s, opts, smashWindup);
    } else if (enemyId === 'boxer_zombie') {
      drawShadedRoundRect(ctx, -s * 0.72 - punchReach, -s * 0.08, s * 0.28, s * 0.26, 10, '#ef4444', '#7f1d1d', 2.2);
      drawShadedRoundRect(ctx, -s * 0.5 - punchReach, -s * 0.04, s * 0.09, s * 0.18, 3, '#f8fafc', '#475569', 1.4, false);
    } else if (enemyId === 'shaolin_monk_zombie' || enemyId === 'kungfu_staff_monk') {
      ctx.save();
      ctx.translate(-s * 0.52, s * 0.04);
      ctx.rotate(opts.staffSpinning ? opts.time * 24 : 0.4);
      drawShadedRoundRect(ctx, -s * 0.46, -s * 0.05, s * 0.92, s * 0.1, 4, '#eab308', '#854d0e', 1.8);
      ctx.restore();
    } else if (enemyId === 'dynamite_sapper' || enemyId === 'west_gold_prospector') {
      drawRivetedPlate(ctx, -s * 0.62, -s * 0.16, s * 0.24, s * 0.34, 4, '#ef4444', '#7f1d1d', 1.8);
      drawShadedCircle(ctx, -s * 0.5, -s * 0.22, s * 0.07, '#fde047', '#f97316', 1.4);
    } else if (enemyId === 'torch_explorer' || enemyId === 'fire_breather_zombie' || enemyId === 'carnival_torch_juggler') {
      drawShadedRoundRect(ctx, -s * 0.58, -s * 0.2, s * 0.08, s * 0.3, 3, '#78350f', '#451a03', 1.8);
      drawFlameTongue(ctx, -s * 0.54, -s * 0.2, s * 0.12, s * 0.22, '#f97316', '#fde047', '#9a3412');
    } else if (enemyId === 'royal_crossbowman' || enemyId === 'confetti_cannon_zombie' || enemyId === 'medieval_royal_crossbow' || enemyId === 'anniv_confetti_thrower') {
      drawRivetedPlate(ctx, -s * 0.72, -s * 0.04, s * 0.28, s * 0.14, 4, '#78350f', '#451a03', 1.8);
    } else if (enemyId === 'excavator_zombie' || enemyId === 'sculptor_zombie' || enemyId === 'renaissance_halberd_guard' || enemyId === 'dark_axe_executioner') {
      drawShadedRoundRect(ctx, -s * 0.64, -s * 0.28, s * 0.1, s * 0.48, 3, '#94a3b8', '#475569', 1.8);
      if (enemyId === 'dark_axe_executioner' || enemyId === 'renaissance_halberd_guard') {
        drawPointedPetal(ctx, -s * 0.64, -s * 0.26, -Math.PI / 2, s * 0.24, s * 0.14, '#cbd5e1', '#1e293b', '#ffffff', 1.8);
      }
    } else if (enemyId === 'flag') {
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-s * 0.48, s * 0.06);
      ctx.lineTo(-s * 0.48, -s * 0.96);
      ctx.stroke();
      drawRivetedPlate(ctx, -s * 0.48, -s * 0.96, s * 0.46, s * 0.28, 3, '#ef4444', '#7f1d1d', 1.8, '#fde047');
    } else if (opts.hasPole) {
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-s * 0.74, s * 0.24);
      ctx.lineTo(s * 0.28, -s * 0.46);
      ctx.stroke();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4.5;
      ctx.setLineDash([8, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
      drawShadedCircle(ctx, -s * 0.52, s * 0.06, s * 0.07, skinColor, skinStroke, 1.5, false);
    } else if (enemyId === 'halloween_pumpkin_warlock' || enemyId === 'halloween_headless_rider') {
      drawRibbedFruitBody(ctx, -s * 0.56, 0, s * 0.18, s * 0.17, '#f97316', '#7c2d12', 3);
    } else if (enemyId === 'spring_rocket_pyro') {
      drawShadedRoundRect(ctx, -s * 0.66, -s * 0.2, s * 0.22, s * 0.36, 4, '#dc2626', '#7f1d1d', 1.8);
      drawPointedPetal(ctx, -s * 0.55, -s * 0.2, 0, s * 0.16, s * 0.1, '#fde047', '#b45309', '#ffffff', 1.4);
    } else if (enemyId === 'dark_potion_alchemist') {
      drawShadedCircle(ctx, -s * 0.54, -s * 0.02, s * 0.13, '#a855f7', '#581c87', 1.6);
    } else if (enemyId === 'market_lantern_bearer') {
      drawRibbedFruitBody(ctx, -s * 0.56, s * 0.04, s * 0.16, s * 0.18, '#ef4444', '#7f1d1d', 3);
    } else if (enemyId === 'spring_imperial_drummer') {
      drawRibbedFruitBody(ctx, -s * 0.56, s * 0.08, s * 0.22, s * 0.18, '#dc2626', '#7f1d1d', 4);
    } else if (enemyId === 'spring_ribbon_dancer') {
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-s * 0.52, s * 0.06);
      ctx.quadraticCurveTo(-s * 0.88, -s * 0.22, -s * 0.68, -s * 0.48);
      ctx.stroke();
    } else {
      drawShadedCircle(ctx, -s * 0.54, s * 0.06, s * 0.068, skinColor, skinStroke, 1.5, false);
      ctx.strokeStyle = skinStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-s * 0.58, s * 0.03);
      ctx.lineTo(-s * 0.65, s * 0.01);
      ctx.moveTo(-s * 0.59, s * 0.08);
      ctx.lineTo(-s * 0.66, s * 0.09);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Shields (progressive bruise cracks when damaged)
  if (opts.hasShield && (opts.shieldRatio ?? 1) > 0) {
    const sr = opts.shieldRatio ?? 1;
    if (enemyId === 'centurion_tortoise' || enemyId === 'medieval_pavise_squire' || enemyId === 'modernexp_riot_agent') {
      drawRivetedPlate(ctx, -s * 0.58, -s * 0.48, s * 0.24, s * 0.96, 8, enemyId === 'modernexp_riot_agent' ? '#1e293b' : '#b45309', '#fde047', 2.4);
      if (enemyId === 'medieval_pavise_squire') {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-s * 0.48, -s * 0.24, s * 0.05, s * 0.48);
        ctx.fillRect(-s * 0.55, -s * 0.06, s * 0.18, s * 0.06);
      }
      drawBruiseCracks(ctx, sr, s * 0.2, s * 0.34, '#0f172a');
    } else if (enemyId === 'beach_board_surfer') {
      drawShadedRoundRect(ctx, -s * 0.54, -s * 0.62, s * 0.2, s * 1.15, 10, '#38bdf8', '#fde047', 2.2);
    } else if (enemyId === 'pirate_corsair_helmsman') {
      drawShadedCircle(ctx, -s * 0.44, -s * 0.04, s * 0.32, '#92400e', '#451a03', 2.2);
    } else {
      drawArmorPieceGeometry(ctx, def?.armorType ?? 'shield', s, sr);
    }
  }

  // Skates / Skateboards / Balloons / Jetpack
  if (enemyId === 'playpark_skateboarder' || enemyId === 'neon_retro_skater' || enemyId === 'snowspring_thaw_skater') {
    drawShadedRoundRect(ctx, -s * 0.42, s * 0.72, s * 0.84, s * 0.12, 5, '#f97316', '#7c2d12', 1.8);
    drawShadedCircle(ctx, -s * 0.24, s * 0.84, s * 0.08, '#334155', '#0f172a', 1.4);
    drawShadedCircle(ctx, s * 0.24, s * 0.84, s * 0.08, '#334155', '#0f172a', 1.4);
  } else if (enemyId === 'anniv_balloon_twister' && opts.flyingHeight) {
    drawShadedCircle(ctx, -s * 0.16, -s * 0.96, s * 0.18, '#ec4899', '#9d174d', 1.8);
    drawShadedCircle(ctx, s * 0.16, -s * 0.92, s * 0.18, '#38bdf8', '#0369a1', 1.8);
  } else if (enemyId === 'galactic_jetpack_trooper' && opts.flyingHeight) {
    drawRivetedPlate(ctx, s * 0.22, -s * 0.14, s * 0.18, s * 0.46, 5, '#64748b', '#0f172a', 1.8);
    drawFlameTongue(ctx, s * 0.31, s * 0.34, s * 0.09, -s * 0.2, '#f97316', '#fde047', '#9a3412');
  }

  // World Special Costume Headpieces & Props
  if (enemyId === 'parrot_buccaneer') {
    drawShadedCircle(ctx, s * 0.22, -s * 0.24, s * 0.13, '#ef4444', '#7f1d1d', 1.6);
    drawPointedPetal(ctx, s * 0.26, -s * 0.24, 0.7, s * 0.22, s * 0.06, '#38bdf8', '#0284c7', '#ffffff', 1.2);
  } else if (enemyId === 'knight_king_zombie' || enemyId === 'egypt_sarcophagus_pharaoh') {
    drawRivetedPlate(ctx, headX - s * 0.2, headY - s * 0.48, s * 0.4, s * 0.16, 3, '#facc15', '#854d0e', 1.8);
  } else if (enemyId === 'electric_jelly_zombie') {
    drawShadedCircle(ctx, headX, headY - s * 0.28, s * 0.24, '#38bdf8', '#0284c7', 1.8);
  } else if (enemyId === 'centurion_tortoise') {
    drawPointedPetal(ctx, headX, headY - s * 0.26, 0, s * 0.28, s * 0.16, '#ef4444', '#7f1d1d', '#fca5a5', 1.6);
  } else if (enemyId === 'sun_hunter_zombie' && (opts.stolenSunCount ?? 0) > 0) {
    drawShadedCircle(ctx, s * 0.28, -s * 0.18, s * 0.16, '#fde047', '#ca8a04', 1.8);
  } else if (enemyId === 'egypt_long_mummy') {
    drawShadedRoundRect(ctx, headX - s * 0.26, headY - s * 0.24, s * 0.52, s * 0.1, 3, '#fef3c7', '#92400e', 1.4);
    drawShadedRoundRect(ctx, headX - s * 0.24, headY + s * 0.06, s * 0.48, s * 0.09, 3, '#f5f5f4', '#a8a29e', 1.3);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 0.2, headY + s * 0.1);
    ctx.quadraticCurveTo(s * 0.56, headY + s * 0.2 + Math.sin(opts.time * 7) * 5, s * 0.72, s * 0.26 + Math.cos(opts.time * 7) * 4);
    ctx.stroke();
  }

  // Enhanced Status Overlays (Chill Crystals, Poison Bubbles, Fire Flames, Stun Stars, Hypnotic Ring)
  if (opts.hypnotized) {
    ctx.save();
    ctx.strokeStyle = 'rgba(244,114,182,0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.48, s * 0.46, s * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (opts.frozen || opts.slowed) {
    drawPointedPetal(ctx, -s * 0.24, s * 0.62, -0.3, s * 0.24, s * 0.08, '#bae6fd', '#0284c7', '#ffffff', 1.2);
    drawPointedPetal(ctx, s * 0.22, s * 0.62, 0.3, s * 0.22, s * 0.08, '#7dd3fc', '#0369a1', '#ffffff', 1.2);
  }
  if ((opts.poisonStacks ?? 0) > 0) {
    for (let bi = 0; bi < 3; bi++) {
      const rise = ((opts.time * 28 + bi * 14) % 36);
      drawShadedCircle(ctx, -s * 0.2 + bi * s * 0.2, s * 0.15 - rise, s * 0.065, '#a3e635', '#365314', 1.2);
    }
  }
  if (opts.burning) {
    drawFlameTongue(ctx, -s * 0.16, -s * 0.14, s * 0.12, s * 0.28, '#f97316', '#fde047', '#9a3412');
    drawFlameTongue(ctx, s * 0.14, -s * 0.06, s * 0.1, s * 0.22, '#ef4444', '#fde047', '#7f1d1d');
  }
  if (opts.isFrozenIceBlock) {
    ctx.save();
    drawShadedRoundRect(ctx, -s * 0.52, -s * 0.78, s * 1.04, s * 1.48, 12, 'rgba(103,232,249,0.48)', '#e0f2fe', 2.6);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.34, -s * 0.62);
    ctx.lineTo(-s * 0.14, -s * 0.24);
    ctx.moveTo(s * 0.28, -s * 0.4);
    ctx.lineTo(s * 0.08, 0);
    ctx.stroke();
    ctx.restore();
  }
  if (opts.buttered) {
    drawShadedRoundRect(ctx, headX - s * 0.16, headY - s * 0.36, s * 0.32, s * 0.22, 4, '#fde047', '#ca8a04', 2);
  }
  if (opts.bubbled) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawShadedCircle(ctx, 0, -s * 0.05, s * 0.58, '#67e8f9', '#e0f2fe', 2.2);
    ctx.restore();
  }
  if ((opts.trappedShellRatio ?? 0) > 0) {
    ctx.save();
    ctx.globalAlpha = 0.6;
    drawShadedCircle(ctx, 0, 0, s * 0.55, '#fb923c', '#c2410c', 2.4);
    ctx.restore();
  }
  if (opts.stunned || opts.confused) {
    for (let i = 0; i < 3; i++) {
      const a = opts.time * (opts.confused ? -7 : 6) + (i * Math.PI * 2) / 3;
      drawShadedCircle(ctx, Math.cos(a) * s * 0.28, headY - s * 0.34 + Math.sin(a) * 5, 4, opts.confused ? '#e879f9' : '#fde047', '#ca8a04', 1.2);
    }
  }
  if (opts.inked) {
    drawShadedCircle(ctx, -s * 0.14, s * 0.08, s * 0.1, '#1e1b4b', '#0f172a', 1);
    drawShadedCircle(ctx, s * 0.12, -s * 0.26, s * 0.08, '#1e1b4b', '#0f172a', 1);
  }
  if (opts.sapped) {
    drawShadedCircle(ctx, 0, s * 0.36, s * 0.18, '#f59e0b', '#92400e', 1.4);
  }
  if (opts.tearBlinded) {
    drawShadedCircle(ctx, headX - s * 0.1, headY + s * 0.04, s * 0.05, '#7dd3fc', '#0284c7', 1);
  }
  if (opts.sleeping) {
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Zzz', 0, headY - s * 0.42 - Math.abs(Math.sin(opts.time * 2)) * 5);
  }

  if (opts.hitFlash) {
    ctx.save();
    ctx.globalAlpha *= 0.26;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.05, s * 0.42, s * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
