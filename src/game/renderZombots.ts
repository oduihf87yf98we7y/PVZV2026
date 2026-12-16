import {
  ZombieDrawOpts,
  darkenHex,
  drawArticulatedEyes,
  drawBruiseCracks,
  drawFlameTongue,
  drawHydraulicPiston,
  drawPointedPetal,
  drawRibbedFruitBody,
  drawRivetedPlate,
  drawShadedCircle,
  drawShadedRoundRect,
  drawTaperedLimb,
  lightenHex,
  makeLinearShade,
  makeRadialShade,
} from './renderTypes';
import type { EnemyId } from './types';

/** Sculpted Zomboss glass cockpit + Dr. Zomboss with wrinkled brain, brow ridges & controls */
export function drawZombossCockpit(
  ctx: CanvasRenderingContext2D,
  s: number,
  bossPhase: 1 | 2 | 3,
  cx = 0,
  cy = -s * 0.54,
): void {
  drawRivetedPlate(ctx, cx - s * 0.42, cy - s * 0.06, s * 0.84, s * 0.15, 6, '#334155', '#0f172a', 2.2, '#cbd5e1');

  // Lab coat torso + dual control joysticks
  drawShadedRoundRect(ctx, cx - s * 0.18, cy - s * 0.24, s * 0.36, s * 0.2, 5, '#f8fafc', '#475569', 1.6);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.24, cy - s * 0.08);
  ctx.lineTo(cx - s * 0.28, cy - s * 0.26);
  ctx.moveTo(cx + s * 0.24, cy - s * 0.08);
  ctx.lineTo(cx + s * 0.28, cy - s * 0.26);
  ctx.stroke();

  // Giant wrinkled brain-cranium Dr. Zomboss head
  drawRibbedFruitBody(ctx, cx, cy - s * 0.28, s * 0.21, s * 0.19, '#84cc16', '#365314', 4, '#4d7c0f');
  drawArticulatedEyes(ctx, cx - s * 0.09, cx + s * 0.04, cy - s * 0.26, s * 0.046, true, true, -0.25, false, '#dc2626');

  // Framed glass canopy dome
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.38, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = bossPhase === 3 ? 'rgba(251,113,133,0.36)' : 'rgba(125,211,252,0.4)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = bossPhase === 3 ? '#fda4af' : '#bae6fd';
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.31, Math.PI * 1.15, Math.PI * 1.48);
  ctx.stroke();
}

function drawMechBipedalLegs(
  ctx: CanvasRenderingContext2D,
  s: number,
  walk: number,
  baseCol: string,
  outlineCol: string,
): void {
  for (const [lx, step] of [
    [-s * 0.34, walk],
    [s * 0.34, -walk],
  ] as const) {
    drawHydraulicPiston(ctx, lx, s * 0.22, lx + step * 0.48, s * 0.52, s * 0.18, '#475569', '#94a3b8');
    drawRivetedPlate(ctx, lx - s * 0.15 + step * 0.48, s * 0.46, s * 0.3, s * 0.32, 6, '#334155', '#0f172a', 2);
    drawRivetedPlate(ctx, lx - s * 0.23 + step * 0.48, s * 0.72, s * 0.42, s * 0.15, 5, baseCol, outlineCol, 2);
  }
}

export function drawZombotBoss(
  ctx: CanvasRenderingContext2D,
  enemyId: EnemyId,
  s: number,
  opts: ZombieDrawOpts,
  _worldId?: string,
  worldAcc?: string,
): void {
  const accCol = worldAcc ?? '#ef4444';
  const bossPhase = opts.bossPhase ?? 1;
  const visorCol = bossPhase === 3 ? '#f43f5e' : bossPhase === 2 ? '#f97316' : '#ef4444';
  const walk = Math.sin(opts.walkPhase ?? opts.time * 2.4) * s * 0.08;
  const hpRatio = opts.hpRatio ?? 1;

  // Undercarriage per Zombot architecture
  if (enemyId === 'zombot_west' || enemyId === 'zombot_snowspring' || enemyId === 'zombot_steam') {
    // Iron drive wheels + piston rod
    for (const wx of [-s * 0.46, 0, s * 0.46]) {
      drawShadedCircle(ctx, wx, s * 0.62, s * 0.22, '#334155', '#0f172a', 2.4);
      drawShadedCircle(ctx, wx, s * 0.62, s * 0.08, '#cbd5e1', '#0f172a', 1.4, false);
    }
    drawHydraulicPiston(ctx, -s * 0.46, s * 0.62, s * 0.46, s * 0.62, s * 0.08, '#94a3b8', '#e2e8f0');
    if (enemyId === 'zombot_west') {
      // Red locomotive cowcatcher
      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-s * 0.62, s * 0.14);
      ctx.lineTo(-s * 1.0, s * 0.72);
      ctx.lineTo(-s * 0.54, s * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (enemyId === 'zombot_snowspring') {
      // Blue steel snowplow scoop
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-s * 0.64, s * 0.1);
      ctx.lineTo(-s * 1.04, s * 0.68);
      ctx.lineTo(-s * 0.56, s * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (enemyId === 'zombot_holiday') {
    // Golden sleigh runners
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-s * 0.92, s * 0.52);
    ctx.quadraticCurveTo(-s * 1.06, s * 0.68, -s * 0.74, s * 0.74);
    ctx.lineTo(s * 0.86, s * 0.74);
    ctx.lineTo(s * 0.86, s * 0.6);
    ctx.lineTo(-s * 0.72, s * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemyId === 'zombot_underwater' || enemyId === 'zombot_abyssal') {
    // Kraken / Abyssal tentacles
    const tentCol = enemyId === 'zombot_underwater' ? '#0f766e' : '#1d4ed8';
    for (let ti = -2; ti <= 2; ti++) {
      const tipX = ti * s * 0.36 + Math.sin(opts.time * 4 + ti) * 6;
      drawTaperedLimb(ctx, ti * s * 0.2, s * 0.26, tipX, s * 0.8, s * 0.11, s * 0.045, tentCol, '#042f2e', 2);
      drawShadedCircle(ctx, tipX, s * 0.76, s * 0.04, enemyId === 'zombot_abyssal' ? '#38bdf8' : '#a7f3d0', '#0f172a', 1, false);
    }
  } else if (enemyId === 'zombot_galactic' || enemyId === 'zombot_sky' || enemyId === 'zombot_pu42') {
    // Hover / thruster / gravity undercarriage
    drawRivetedPlate(ctx, -s * 0.76, s * 0.28, s * 1.52, s * 0.2, 10, '#334155', '#0f172a', 2.2);
    for (const tx of [-s * 0.48, 0, s * 0.48]) {
      drawFlameTongue(
        ctx,
        tx,
        s * 0.6,
        s * 0.12,
        -s * 0.22,
        enemyId === 'zombot_pu42' ? '#a855f7' : '#38bdf8',
        '#e0f2fe',
        '#1e1b4b',
      );
    }
  } else if (enemyId === 'zombot_circus' || enemyId === 'zombot_industrial' || enemyId === 'zombot_medieval') {
    // Heavy caterpillar / siege wheels
    drawShadedRoundRect(ctx, -s * 0.78, s * 0.46, s * 1.56, s * 0.34, 14, '#1e293b', '#0f172a', 2.4);
    for (const wx of [-s * 0.54, -s * 0.18, s * 0.18, s * 0.54]) {
      drawShadedCircle(ctx, wx, s * 0.63, s * 0.12, '#64748b', '#0f172a', 1.8);
    }
  } else if (enemyId === 'zombot_desert') {
    // 6 mechanical scorpion legs
    for (let li = -1; li <= 1; li++) {
      const lx = li * s * 0.34;
      drawTaperedLimb(ctx, lx, s * 0.28, lx - s * 0.2, s * 0.56, s * 0.08, s * 0.06, '#b45309', '#451a03', 1.8);
      drawTaperedLimb(ctx, lx - s * 0.2, s * 0.56, lx - s * 0.12, s * 0.78, s * 0.06, s * 0.035, '#d97706', '#451a03', 1.8);
    }
  } else if (enemyId === 'zombot_fairy') {
    // Gnarled tree roots base
    for (let ri = -2; ri <= 2; ri++) {
      drawTaperedLimb(ctx, ri * s * 0.14, s * 0.28, ri * s * 0.34, s * 0.8, s * 0.12, s * 0.04, '#581c87', '#2e1065', 2);
    }
  } else {
    const legCol =
      enemyId === 'zombot_egypt' ? '#ca8a04'
      : enemyId === 'zombot_future' ? '#0284c7'
      : enemyId === 'zombot_neon' ? '#be185d'
      : enemyId === 'zombot_jurassic' ? '#15803d'
      : enemyId === 'zombot_moon' ? '#cbd5e1'
      : '#475569';
    drawMechBipedalLegs(ctx, s, walk, legCol, darkenHex(legCol, 0.45));
  }

  // Bespoke Zombot Hull & Era Architecture (all 38 unique)
  let cockpitY = -s * 0.52;
  switch (enemyId) {
    case 'zombot_egypt': {
      // Golden Sphinx chassis + cobra nemes wings + jackal paws + sun disc
      drawRivetedPlate(ctx, -s * 0.7, -s * 0.46, s * 1.4, s * 0.84, 14, '#ca8a04', '#713f12', 2.6, '#fde047');
      for (const dir of [-1, 1]) {
        ctx.fillStyle = makeLinearShade(ctx, 0, -s * 0.7, dir * s, s * 0.2, '#facc15');
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.52, -s * 0.62);
        ctx.lineTo(dir * s * 1.0, -s * 0.16);
        ctx.lineTo(dir * s * 0.86, s * 0.26);
        ctx.lineTo(dir * s * 0.52, s * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#1d4ed8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.66, -s * 0.4);
        ctx.lineTo(dir * s * 0.92, -s * 0.14);
        ctx.stroke();
      }
      drawRivetedPlate(ctx, -s * 0.98, -s * 0.26, s * 0.42, s * 0.34, 8, '#eab308', '#854d0e', 2.2);
      drawShadedCircle(ctx, 0, -s * 0.98, s * 0.16, '#facc15', '#92400e', 2);
      break;
    }

    case 'zombot_pirate': {
      // Pirate wooden galleon hull + cannon ports + mainmast & skull sail + bowsprit plank
      drawRivetedPlate(ctx, -s * 0.78, -s * 0.32, s * 1.56, s * 0.72, 16, '#78350f', '#451a03', 2.6, '#d97706');
      drawShadedRoundRect(ctx, -s * 1.06, -s * 0.16, s * 0.46, s * 0.22, 5, '#1e293b', '#0f172a', 2.2);
      drawShadedRoundRect(ctx, -s * 0.92, s * 0.18, s * 0.42, s * 0.1, 3, '#b45309', '#451a03', 1.8);
      for (const px of [-s * 0.36, 0, s * 0.36]) {
        drawShadedCircle(ctx, px, s * 0.08, s * 0.11, '#0f172a', '#d97706', 2);
      }
      // Mast + billowing sail behind cockpit
      drawShadedRoundRect(ctx, s * 0.4, -s * 0.94, s * 0.1, s * 0.74, 3, '#78350f', '#451a03', 1.8);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s * 0.48, -s * 0.9);
      ctx.quadraticCurveTo(s * 1.02, -s * 0.64, s * 0.48, -s * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'zombot_west': {
      // Wild West Steam War Locomotive: boiler barrel, chimney smokestack, headlamp & gold bell
      drawRivetedPlate(ctx, -s * 0.72, -s * 0.34, s * 1.44, s * 0.68, 12, '#44403c', '#1c1917', 2.6, '#fbbf24');
      drawShadedRoundRect(ctx, -s * 0.76, -s * 0.26, s * 0.22, s * 0.36, 4, '#1c1917', '#0f172a', 2);
      drawShadedCircle(ctx, -s * 0.68, -s * 0.18, s * 0.1, '#fef08a', '#b45309', 1.8);
      // Flared Smokestack on front
      ctx.fillStyle = '#1c1917';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.56, -s * 0.34);
      ctx.lineTo(-s * 0.66, -s * 0.82);
      ctx.lineTo(-s * 0.34, -s * 0.82);
      ctx.lineTo(-s * 0.44, -s * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawShadedCircle(ctx, -s * 0.12, -s * 0.42, s * 0.11, '#facc15', '#854d0e', 1.6);
      break;
    }

    case 'zombot_future': {
      // Far Future Tomorrow-Tron: sleek white/cyan mecha + plasma core + shoulder holo emitters
      drawRivetedPlate(ctx, -s * 0.68, -s * 0.46, s * 1.36, s * 0.84, 18, '#e2e8f0', '#0369a1', 2.6, '#38bdf8');
      drawShadedCircle(ctx, 0, -s * 0.04, s * 0.24, '#0f172a', '#38bdf8', 2.4);
      drawShadedCircle(ctx, 0, -s * 0.04, s * 0.14, '#22d3ee', '#0891b2', 1.8);
      drawRivetedPlate(ctx, -s * 0.94, -s * 0.34, s * 0.34, s * 0.52, 8, '#0284c7', '#0c4a6e', 2.2);
      drawRivetedPlate(ctx, s * 0.6, -s * 0.34, s * 0.34, s * 0.52, 8, '#0284c7', '#0c4a6e', 2.2);
      break;
    }

    case 'zombot_dark': {
      // Dark Dragon Zombot: scaled violet/black body, bat wings, horned dragon snout & fire maw
      drawRivetedPlate(ctx, -s * 0.66, -s * 0.44, s * 1.32, s * 0.82, 16, '#312e81', '#0f172a', 2.6, '#c084fc');
      ctx.fillStyle = '#4c1d95';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(s * 0.42, -s * 0.36);
      ctx.lineTo(s * 1.14, -s * 0.96);
      ctx.lineTo(s * 0.92, -s * 0.48);
      ctx.lineTo(s * 1.06, -s * 0.16);
      ctx.lineTo(s * 0.6, -s * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawRivetedPlate(ctx, -s * 0.98, -s * 0.3, s * 0.44, s * 0.28, 6, '#1e1b4b', '#0f172a', 2.2);
      drawFlameTongue(ctx, -s * 0.98, -s * 0.12, s * 0.12, s * 0.22, '#f97316', '#fde047', '#9a3412');
      break;
    }

    case 'zombot_beach': {
      // Shark Sub Zombot: torpedo hull, dorsal fin, sawtooth shark jaws & brass portholes
      drawRivetedPlate(ctx, -s * 0.84, -s * 0.36, s * 1.68, s * 0.72, 32, '#0369a1', '#0c4a6e', 2.6);
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(s * 0.08, -s * 0.36);
      ctx.quadraticCurveTo(s * 0.22, -s * 0.84, s * 0.46, -s * 0.92);
      ctx.lineTo(s * 0.48, -s * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White shark teeth along front nose
      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i < 4; i++) {
        const ty = -s * 0.14 + i * s * 0.09;
        ctx.beginPath();
        ctx.moveTo(-s * 0.84, ty);
        ctx.lineTo(-s * 0.96, ty + s * 0.04);
        ctx.lineTo(-s * 0.84, ty + s * 0.08);
        ctx.closePath();
        ctx.fill();
      }
      for (const px of [-s * 0.4, 0, s * 0.4]) {
        drawShadedCircle(ctx, px, s * 0.04, s * 0.11, '#bae6fd', '#334155', 2);
      }
      break;
    }

    case 'zombot_frost': {
      // Tuskmaster Ice Mammoth: furry armor, huge curved ivory tusks, frozen cannon trunk
      drawRivetedPlate(ctx, -s * 0.7, -s * 0.46, s * 1.4, s * 0.84, 18, '#0ea5e9', '#0369a1', 2.6, '#e0f2fe');
      drawShadedRoundRect(ctx, -s * 0.62, s * 0.12, s * 1.24, s * 0.24, 8, '#78350f', '#451a03', 2);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.44, -s * 0.04);
      ctx.quadraticCurveTo(-s * 1.06, s * 0.16, -s * 0.96, -s * 0.44);
      ctx.stroke();
      drawRivetedPlate(ctx, -s * 0.92, -s * 0.36, s * 0.42, s * 0.24, 6, '#38bdf8', '#0284c7', 2);
      break;
    }

    case 'zombot_lost': {
      // Golden Maya Golem: carved gold blocks, glowing emerald rune eyes & plumed sun crest
      drawRivetedPlate(ctx, -s * 0.68, -s * 0.46, s * 1.36, s * 0.84, 10, '#ca8a04', '#713f12', 2.8, '#fde047');
      drawShadedRoundRect(ctx, -s * 0.38, -s * 0.2, s * 0.76, s * 0.34, 6, '#14532d', '#4ade80', 2.2);
      drawShadedCircle(ctx, -s * 0.16, -s * 0.04, s * 0.08, '#4ade80', '#052e16', 1.4);
      drawShadedCircle(ctx, s * 0.16, -s * 0.04, s * 0.08, '#4ade80', '#052e16', 1.4);
      for (const ang of [-0.5, -0.25, 0, 0.25, 0.5]) {
        drawPointedPetal(ctx, 0, -s * 0.84, ang, s * 0.32, s * 0.09, '#22c55e', '#14532d', '#fde047', 1.5);
      }
      drawRivetedPlate(ctx, -s * 0.94, -s * 0.32, s * 0.3, s * 0.58, 6, '#a16207', '#451a03', 2.2);
      drawRivetedPlate(ctx, s * 0.64, -s * 0.32, s * 0.3, s * 0.58, 6, '#a16207', '#451a03', 2.2);
      break;
    }

    case 'zombot_neon': {
      // Multi-Stage Speaker Tower: equalizer grid chest + twin giant woofer speakers
      drawRivetedPlate(ctx, -s * 0.62, -s * 0.5, s * 1.24, s * 0.88, 10, '#be185d', '#500724', 2.6, '#f472b6');
      drawShadedRoundRect(ctx, -s * 0.42, -s * 0.26, s * 0.84, s * 0.44, 6, '#0f172a', '#22d3ee', 2);
      for (let i = -3; i <= 3; i++) {
        const bh = s * (0.14 + ((i + 3) % 3) * 0.08);
        ctx.fillStyle = i % 2 === 0 ? '#22d3ee' : '#f472b6';
        ctx.fillRect(i * s * 0.1 - s * 0.03, s * 0.12 - bh, s * 0.06, bh);
      }
      for (const sx of [-s * 0.84, s * 0.56]) {
        drawRivetedPlate(ctx, sx, -s * 0.48, s * 0.3, s * 0.66, 6, '#1e293b', '#22d3ee', 2.2);
        drawShadedCircle(ctx, sx + s * 0.15, -s * 0.3, s * 0.11, '#ec4899', '#0f172a', 1.6);
        drawShadedCircle(ctx, sx + s * 0.15, 0, s * 0.11, '#22d3ee', '#0f172a', 1.6);
      }
      break;
    }

    case 'zombot_jurassic': {
      // Mech T-Rex: armored dino chassis, giant toothed jaw & spiked armored tail
      drawRivetedPlate(ctx, -s * 0.66, -s * 0.44, s * 1.32, s * 0.8, 14, '#15803d', '#052e16', 2.6, '#fde047');
      drawRivetedPlate(ctx, -s * 1.06, -s * 0.42, s * 0.52, s * 0.38, 8, '#16a34a', '#14532d', 2.4);
      ctx.fillStyle = '#f8fafc';
      for (let tx = 0; tx < 4; tx++) {
        ctx.beginPath();
        ctx.moveTo(-s * (1.0 - tx * 0.11), -s * 0.08);
        ctx.lineTo(-s * (0.94 - tx * 0.11), s * 0.04);
        ctx.lineTo(-s * (0.88 - tx * 0.11), -s * 0.08);
        ctx.closePath();
        ctx.fill();
      }
      drawTaperedLimb(ctx, s * 0.56, s * 0.06, s * 1.06, -s * 0.24, s * 0.18, s * 0.06, '#16a34a', '#052e16', 2.2);
      break;
    }

    case 'zombot_modern':
    case 'zomboss_mecha': {
      // Dinatronic Multi-Era Zombot: titanium hull, glowing portal ring core & multi-era missile racks
      drawRivetedPlate(ctx, -s * 0.68, -s * 0.48, s * 1.36, s * 0.86, 14, '#475569', '#0f172a', 2.8, '#38bdf8');
      drawShadedCircle(ctx, 0, -s * 0.05, s * 0.26, '#0f172a', '#a855f7', 2.6);
      drawShadedCircle(ctx, 0, -s * 0.05, s * 0.16, visorCol, '#38bdf8', 2);
      drawHydraulicPiston(ctx, -s * 0.66, -s * 0.22, -s * 0.94, s * 0.12, s * 0.16, '#334155', '#cbd5e1');
      drawHydraulicPiston(ctx, s * 0.66, -s * 0.22, s * 0.94, s * 0.12, s * 0.16, '#334155', '#cbd5e1');
      drawRivetedPlate(ctx, -s * 0.92, -s * 0.5, s * 0.3, s * 0.4, 6, '#dc2626', '#450a0a', 2);
      drawRivetedPlate(ctx, s * 0.62, -s * 0.5, s * 0.3, s * 0.4, 6, '#0284c7', '#0c4a6e', 2);
      break;
    }

    case 'zombot_kungfu': {
      // Emperor Gong-Mecha: crimson lacquer armor, giant bronze gong chest & dragon shoulder plates
      drawRivetedPlate(ctx, -s * 0.68, -s * 0.46, s * 1.36, s * 0.84, 14, '#b91c1c', '#450a0a', 2.6, '#facc15');
      drawShadedCircle(ctx, 0, -s * 0.04, s * 0.28, '#eab308', '#854d0e', 2.6);
      drawShadedCircle(ctx, 0, -s * 0.04, s * 0.14, '#ca8a04', '#713f12', 1.6);
      drawRivetedPlate(ctx, -s * 0.96, -s * 0.46, s * 0.34, s * 0.44, 8, '#eab308', '#854d0e', 2.2);
      drawRivetedPlate(ctx, s * 0.62, -s * 0.46, s * 0.34, s * 0.44, 8, '#eab308', '#854d0e', 2.2);
      break;
    }

    case 'zombot_sky': {
      // Armored Zeppelin Airship: huge riveted dirigible balloon above steel gondola
      drawRivetedPlate(ctx, -s * 0.96, -s * 0.92, s * 1.92, s * 0.62, 34, '#cbd5e1', '#334155', 2.6, '#ef4444');
      drawShadedRoundRect(ctx, -s * 0.78, -s * 0.66, s * 1.56, s * 0.12, 4, '#b91c1c', '#450a0a', 1.8);
      drawRivetedPlate(ctx, -s * 0.56, -s * 0.26, s * 1.12, s * 0.52, 10, '#0369a1', '#0c4a6e', 2.4);
      cockpitY = -s * 0.24;
      break;
    }

    case 'zombot_underwater': {
      // Abyssal Kraken Sub: domed cephalopod mantle, glowing sonar eyes & torpedo pods
      drawRivetedPlate(ctx, -s * 0.74, -s * 0.5, s * 1.48, s * 0.82, 28, '#0f766e', '#042f2e', 2.6, '#5eead4');
      drawShadedCircle(ctx, -s * 0.34, -s * 0.12, s * 0.14, '#fde047', '#042f2e', 2);
      drawShadedCircle(ctx, s * 0.34, -s * 0.12, s * 0.14, '#fde047', '#042f2e', 2);
      drawRivetedPlate(ctx, -s * 0.98, -s * 0.18, s * 0.34, s * 0.3, 8, '#0284c7', '#0c4a6e', 2);
      drawRivetedPlate(ctx, s * 0.64, -s * 0.18, s * 0.34, s * 0.3, 8, '#0284c7', '#0c4a6e', 2);
      break;
    }

    case 'zombot_heian': {
      // Oni Shogun: samurai crimson lamellar armor, giant golden crescent kabuto & battle sashimono flags
      drawRivetedPlate(ctx, -s * 0.66, -s * 0.44, s * 1.32, s * 0.82, 12, '#7f1d1d', '#450a0a', 2.6, '#facc15');
      drawShadedRoundRect(ctx, -s * 0.42, -s * 0.16, s * 0.84, s * 0.32, 6, '#1e293b', '#facc15', 2);
      // Giant golden Oni horns
      drawPointedPetal(ctx, -s * 0.38, -s * 0.54, -0.55, s * 0.46, s * 0.11, '#facc15', '#854d0e', '#fef08a', 1.8);
      drawPointedPetal(ctx, s * 0.38, -s * 0.54, 0.55, s * 0.46, s * 0.11, '#facc15', '#854d0e', '#fef08a', 1.8);
      // Back samurai war banner
      drawShadedRoundRect(ctx, s * 0.64, -s * 0.96, s * 0.24, s * 0.64, 4, '#dc2626', '#450a0a', 2);
      break;
    }

    case 'zombot_renaissance': {
      // Da Vinci Flying Timber Machine: wooden beams, canvas ornithopter wings & brass gear chest
      drawRivetedPlate(ctx, -s * 0.68, -s * 0.44, s * 1.36, s * 0.8, 10, '#a16207', '#451a03', 2.6, '#fde68a');
      drawShadedCircle(ctx, 0, -s * 0.04, s * 0.22, '#d97706', '#451a03', 2.2);
      // Canvas ornithopter wings
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#fef3c7';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(dir * s * 0.48, -s * 0.32);
        ctx.lineTo(dir * s * 1.12, -s * 0.72);
        ctx.lineTo(dir * s * 0.98, -s * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'zombot_steam': {
      // Armored Copper Boiler: copper rivets, pressure gauge dial, dual brass smokestacks & steam vents
      drawRivetedPlate(ctx, -s * 0.72, -s * 0.44, s * 1.44, s * 0.82, 16, '#9a3412', '#431407', 2.8, '#fbbf24');
      drawShadedCircle(ctx, 0, -s * 0.04, s * 0.24, '#fef3c7', '#78350f', 2.4);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.04);
      ctx.lineTo(s * 0.12, -s * 0.18);
      ctx.stroke();
      drawShadedRoundRect(ctx, -s * 0.56, -s * 0.88, s * 0.16, s * 0.44, 4, '#b45309', '#451a03', 2);
      drawShadedRoundRect(ctx, s * 0.4, -s * 0.88, s * 0.16, s * 0.44, 4, '#b45309', '#451a03', 2);
      break;
    }

    case 'zombot_fairy': {
      // Corrupted Ancient Tree: dark purple bark trunk, glowing toxic mushrooms & stag antlers
      drawRivetedPlate(ctx, -s * 0.64, -s * 0.46, s * 1.28, s * 0.84, 18, '#581c87', '#2e1065', 2.6, '#c084fc');
      drawShadedCircle(ctx, -s * 0.22, -s * 0.1, s * 0.1, '#a855f7', '#0f172a', 1.8);
      drawShadedCircle(ctx, s * 0.22, -s * 0.1, s * 0.1, '#a855f7', '#0f172a', 1.8);
      for (const dir of [-1, 1]) {
        drawTaperedLimb(ctx, dir * s * 0.48, -s * 0.26, dir * s * 0.94, -s * 0.72, s * 0.12, s * 0.05, '#4c1d95', '#1e1b4b', 2);
        drawShadedCircle(ctx, dir * s * 0.94, -s * 0.72, s * 0.14, '#e879f9', '#581c87', 1.8);
      }
      break;
    }

    case 'zombot_carnival': {
      // Cursed Ferris Wheel: giant spinning spoked wheel frame + hanging gondolas
      const rot = opts.time * 1.4;
      ctx.save();
      ctx.translate(0, -s * 0.06);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.76, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#9333ea';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) {
        const a = rot + (i * Math.PI) / 3;
        const gx = Math.cos(a) * s * 0.76;
        const gy = Math.sin(a) * s * 0.76;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        drawShadedRoundRect(ctx, gx - s * 0.12, gy - s * 0.08, s * 0.24, s * 0.2, 5, i % 2 === 0 ? '#ef4444' : '#38bdf8', '#0f172a', 1.6);
      }
      ctx.restore();
      drawRivetedPlate(ctx, -s * 0.5, -s * 0.36, s * 1.0, s * 0.66, 12, '#7e22ce', '#3b0764', 2.4);
      break;
    }

    case 'zombot_moon': {
      // Orbital Lunar Module: gold thermal foil octagon, solar array wings & telemetry dish
      drawRivetedPlate(ctx, -s * 0.6, -s * 0.44, s * 1.2, s * 0.78, 12, '#eab308', '#854d0e', 2.6, '#fef08a');
      drawRivetedPlate(ctx, -s * 0.34, -s * 0.22, s * 0.68, s * 0.36, 6, '#e2e8f0', '#334155', 2);
      // Blue solar wings left/right
      for (const sx of [-s * 1.06, s * 0.62]) {
        drawRivetedPlate(ctx, sx, -s * 0.28, s * 0.44, s * 0.42, 4, '#1d4ed8', '#0f172a', 2, '#38bdf8');
      }
      break;
    }

    case 'zombot_secret': {
      // Secret Crystal Guardian: dark cobalt runic armor + floating crystal spire shoulders + prism reactor
      drawRivetedPlate(ctx, -s * 0.64, -s * 0.46, s * 1.28, s * 0.84, 14, '#1e3a8a', '#0f172a', 2.6, '#38bdf8');
      drawPointedPetal(ctx, 0, s * 0.16, 0, s * 0.44, s * 0.18, '#c084fc', '#581c87', '#f5d0fe', 2);
      drawPointedPetal(ctx, -s * 0.78, -s * 0.12, -0.3, s * 0.56, s * 0.14, '#38bdf8', '#0284c7', '#e0f2fe', 2);
      drawPointedPetal(ctx, s * 0.78, -s * 0.12, 0.3, s * 0.56, s * 0.14, '#38bdf8', '#0284c7', '#e0f2fe', 2);
      break;
    }

    case 'zombot_holiday': {
      // Chaotic Sleigh: festive crimson sleigh body, gift artillery box & peppermint cannon
      drawRivetedPlate(ctx, -s * 0.78, -s * 0.26, s * 1.56, s * 0.72, 16, '#b91c1c', '#450a0a', 2.6, '#fde047');
      drawRivetedPlate(ctx, s * 0.2, -s * 0.56, s * 0.46, s * 0.4, 6, '#16a34a', '#14532d', 2);
      drawShadedRoundRect(ctx, -s * 1.02, -s * 0.12, s * 0.44, s * 0.22, 6, '#f8fafc', '#dc2626', 2);
      break;
    }

    case 'zombot_market': {
      // Lantern Dragon Zombot: crimson/gold dragon armor + glowing paper lanterns hanging from horns
      drawRivetedPlate(ctx, -s * 0.68, -s * 0.46, s * 1.36, s * 0.82, 14, '#c2410c', '#431407', 2.6, '#fde047');
      drawRivetedPlate(ctx, -s * 0.98, -s * 0.36, s * 0.44, s * 0.34, 8, '#f59e0b', '#78350f', 2.2);
      drawRibbedFruitBody(ctx, -s * 0.9, s * 0.12, s * 0.16, s * 0.2, '#ef4444', '#7f1d1d', 3);
      drawRibbedFruitBody(ctx, s * 0.86, -s * 0.16, s * 0.18, s * 0.22, '#ef4444', '#7f1d1d', 3);
      break;
    }

    case 'zombot_spring': {
      // Imperial Lion Zombot: ornate golden-pink lion mask chest, swirling mane & firework drums
      drawRivetedPlate(ctx, -s * 0.68, -s * 0.46, s * 1.36, s * 0.84, 16, '#db2777', '#831843', 2.6, '#fde047');
      drawRibbedFruitBody(ctx, 0, -s * 0.04, s * 0.34, s * 0.3, '#f59e0b', '#92400e', 5);
      drawShadedCircle(ctx, -s * 0.14, -s * 0.08, s * 0.07, '#fef08a', '#78350f', 1.4);
      drawShadedCircle(ctx, s * 0.14, -s * 0.08, s * 0.07, '#fef08a', '#78350f', 1.4);
      drawRivetedPlate(ctx, -s * 0.92, -s * 0.46, s * 0.3, s * 0.44, 6, '#dc2626', '#7f1d1d', 2);
      drawRivetedPlate(ctx, s * 0.62, -s * 0.46, s * 0.3, s * 0.44, 6, '#dc2626', '#7f1d1d', 2);
      break;
    }

    case 'zombot_halloween': {
      // Pumpkin Reaper Zombot: giant glowing jack-o'-lantern torso, dark cape & huge curved scythe
      drawRivetedPlate(ctx, -s * 0.68, -s * 0.42, s * 1.36, s * 0.78, 20, '#3b0764', '#0f172a', 2.6);
      drawRibbedFruitBody(ctx, 0, -s * 0.04, s * 0.46, s * 0.38, '#f97316', '#7c2d12', 5);
      drawShadedCircle(ctx, -s * 0.16, -s * 0.08, s * 0.09, '#fde047', '#7c2d12', 1.4);
      drawShadedCircle(ctx, s * 0.16, -s * 0.08, s * 0.09, '#fde047', '#7c2d12', 1.4);
      // Giant scythe on left
      drawShadedRoundRect(ctx, -s * 0.9, -s * 0.88, s * 0.1, s * 1.24, 3, '#78350f', '#451a03', 2);
      drawPointedPetal(ctx, -s * 0.86, -s * 0.82, -1.25, s * 0.56, s * 0.14, '#cbd5e1', '#1e293b', '#ffffff', 1.8);
      break;
    }

    case 'zombot_playpark': {
      // Giant Carousel Zombot: red-blue circus carousel tent canopy, brass poles & wooden horses
      drawRivetedPlate(ctx, -s * 0.74, -s * 0.16, s * 1.48, s * 0.54, 12, '#0284c7', '#0c4a6e', 2.6, '#fde047');
      for (const px of [-s * 0.54, 0, s * 0.54]) {
        drawShadedRoundRect(ctx, px - s * 0.04, -s * 0.54, s * 0.08, s * 0.44, 2, '#facc15', '#854d0e', 1.6);
      }
      drawShadedRoundRect(ctx, -s * 0.84, -s * 0.58, s * 1.68, s * 0.18, 6, '#ef4444', '#7f1d1d', 2.2);
      break;
    }

    case 'zombot_parkour': {
      // Acrobat Titan: agile teal-neon mech with spring-loaded heel coils & neon visor chest
      drawRivetedPlate(ctx, -s * 0.62, -s * 0.48, s * 1.24, s * 0.84, 16, '#0d9488', '#042f2e', 2.6, '#2dd4bf');
      drawShadedRoundRect(ctx, -s * 0.44, -s * 0.22, s * 0.88, s * 0.22, 6, '#0f172a', '#2dd4bf', 2);
      drawShadedRoundRect(ctx, -s * 0.36, -s * 0.14, s * 0.72, s * 0.08, 3, '#38bdf8', '#0284c7', 1.2, false);
      drawHydraulicPiston(ctx, -s * 0.62, -s * 0.24, -s * 0.9, s * 0.18, s * 0.15, '#14b8a6', '#e2e8f0');
      drawHydraulicPiston(ctx, s * 0.62, -s * 0.24, s * 0.9, s * 0.18, s * 0.15, '#14b8a6', '#e2e8f0');
      break;
    }

    case 'zombot_anniversary': {
      // Pyrotechnic Cake Zombot: 2-tier frosted birthday cake armor with flaming candles & confetti launchers
      drawRivetedPlate(ctx, -s * 0.76, -s * 0.02, s * 1.52, s * 0.46, 14, '#f472b6', '#831843', 2.6, '#fdf2f8');
      drawRivetedPlate(ctx, -s * 0.56, -s * 0.44, s * 1.12, s * 0.44, 12, '#fef08a', '#b45309', 2.4);
      for (const cxp of [-s * 0.44, s * 0.34]) {
        drawShadedRoundRect(ctx, cxp, -s * 0.7, s * 0.1, s * 0.26, 3, cxp < 0 ? '#ef4444' : '#38bdf8', '#0f172a', 1.6);
        drawFlameTongue(ctx, cxp + s * 0.05, -s * 0.7, s * 0.08, s * 0.18, '#f97316', '#fde047', '#9a3412');
      }
      break;
    }

    case 'zombot_snowspring': {
      // Winter Blizzard Zombot: frost-armored chassis with spring blossom crest & ice cannon
      drawRivetedPlate(ctx, -s * 0.68, -s * 0.44, s * 1.36, s * 0.8, 14, '#38bdf8', '#0369a1', 2.6, '#f8fafc');
      drawShadedRoundRect(ctx, -s * 0.96, -s * 0.24, s * 0.4, s * 0.24, 6, '#bae6fd', '#0284c7', 2);
      drawPointedPetal(ctx, s * 0.58, -s * 0.44, 0.3, s * 0.34, s * 0.14, '#f472b6', '#9d174d', '#fbcfe8', 1.6);
      break;
    }

    case 'zombot_pu41': {
      // Dimensional Mirror Zombot: floating cracked glass mirrors & cyan/magenta glitch double outlines
      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3;
      ctx.strokeRect(-s * 0.72, -s * 0.48, s * 1.36, s * 0.84);
      ctx.strokeStyle = '#e879f9';
      ctx.strokeRect(-s * 0.64, -s * 0.42, s * 1.36, s * 0.84);
      ctx.restore();
      drawRivetedPlate(ctx, -s * 0.66, -s * 0.45, s * 1.32, s * 0.82, 12, '#6b21a8', '#22d3ee', 2.4, '#e879f9');
      drawRivetedPlate(ctx, -s * 0.96, -s * 0.4, s * 0.26, s * 0.68, 5, '#bae6fd', '#e879f9', 2);
      drawRivetedPlate(ctx, s * 0.7, -s * 0.4, s * 0.26, s * 0.68, 5, '#bae6fd', '#22d3ee', 2);
      break;
    }

    case 'zombot_pu42': {
      // Quantum Singularity Zombot: glowing black-hole singularity orb + tilted atomic orbital rings
      drawRivetedPlate(ctx, -s * 0.58, -s * 0.44, s * 1.16, s * 0.76, 18, '#312e81', '#818cf8', 2.6, '#38bdf8');
      drawShadedCircle(ctx, 0, -s * 0.06, s * 0.26, '#020617', '#a855f7', 2.6, false);
      drawShadedCircle(ctx, 0, -s * 0.06, s * 0.14, '#38bdf8', '#c084fc', 1.6);
      ctx.save();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.06, s * 0.92, s * 0.26, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#c084fc';
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.06, s * 0.92, s * 0.26, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'zombot_galactic': {
      // Galactic Mothership Z: wide alien UFO saucer + glowing tractor beam cone + plasma emitters
      ctx.save();
      ctx.fillStyle = 'rgba(56,189,248,0.18)';
      ctx.beginPath();
      ctx.moveTo(-s * 0.44, s * 0.26);
      ctx.lineTo(-s * 0.72, s * 0.84);
      ctx.lineTo(s * 0.72, s * 0.84);
      ctx.lineTo(s * 0.44, s * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawRivetedPlate(ctx, -s * 0.96, -s * 0.26, s * 1.92, s * 0.56, 28, '#1e293b', '#38bdf8', 2.8, '#a855f7');
      for (const [lx, col] of [
        [-s * 0.58, '#38bdf8'],
        [0, '#a855f7'],
        [s * 0.58, '#38bdf8'],
      ] as const) {
        drawShadedCircle(ctx, lx, s * 0.02, s * 0.1, col, '#0f172a', 1.6);
      }
      cockpitY = -s * 0.26;
      break;
    }

    case 'zombot_abyssal': {
      // Abyssal Sonar Leviathan: deep-ocean armored beast with glowing angler lure & sonar fins
      drawRivetedPlate(ctx, -s * 0.76, -s * 0.42, s * 1.52, s * 0.78, 26, '#0f172a', '#1d4ed8', 2.8, '#38bdf8');
      drawShadedCircle(ctx, -s * 0.34, -s * 0.06, s * 0.14, '#22d3ee', '#0369a1', 2);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-s * 0.28, -s * 0.42);
      ctx.quadraticCurveTo(-s * 0.72, -s * 0.94, -s * 0.94, -s * 0.34);
      ctx.stroke();
      drawShadedCircle(ctx, -s * 0.94, -s * 0.34, s * 0.15, '#fde047', '#ca8a04', 2);
      break;
    }

    case 'zombot_circus': {
      // Ringmaster Cannon Zombot: red-white striped circus tent hull + oversized brass cannon barrel
      drawRivetedPlate(ctx, -s * 0.72, -s * 0.36, s * 1.44, s * 0.76, 16, '#dc2626', '#7f1d1d', 2.6, '#fde047');
      ctx.fillStyle = '#f8fafc';
      for (let sx = -s * 0.46; sx <= s * 0.36; sx += s * 0.36) {
        ctx.fillRect(sx, -s * 0.34, s * 0.14, s * 0.7);
      }
      drawShadedRoundRect(ctx, -s * 1.06, -s * 0.2, s * 0.56, s * 0.3, 8, '#1e293b', '#facc15', 2.4);
      break;
    }

    case 'zombot_desert': {
      // Sand Scorpion Zombot: segmented amber carapace, crusher claws & raised tail stinger
      drawRivetedPlate(ctx, -s * 0.72, -s * 0.34, s * 1.44, s * 0.68, 22, '#b45309', '#451a03', 2.8, '#fde047');
      drawTaperedLimb(ctx, s * 0.46, -s * 0.08, s * 0.92, -s * 0.52, s * 0.14, s * 0.1, '#d97706', '#78350f', 2.2);
      drawTaperedLimb(ctx, s * 0.92, -s * 0.52, s * 0.44, -s * 0.94, s * 0.1, s * 0.05, '#f59e0b', '#78350f', 2);
      drawPointedPetal(ctx, s * 0.44, -s * 0.94, -1.2, s * 0.28, s * 0.09, '#ef4444', '#7f1d1d', '#fca5a5', 1.6);
      drawRivetedPlate(ctx, -s * 1.02, -s * 0.06, s * 0.42, s * 0.3, 10, '#f59e0b', '#78350f', 2.2);
      break;
    }

    case 'zombot_industrial': {
      // Colossal Foundry Zombot: steel furnace chest leaking molten orange magma + giant overhead crane/pipes
      drawRivetedPlate(ctx, -s * 0.74, -s * 0.44, s * 1.48, s * 0.84, 10, '#52525b', '#18181b', 2.8, '#f97316');
      drawShadedRoundRect(ctx, -s * 0.44, -s * 0.18, s * 0.88, s * 0.36, 6, '#18181b', '#f97316', 2);
      for (let tx = -2; tx <= 2; tx++) {
        drawFlameTongue(ctx, tx * s * 0.14, s * 0.12, s * 0.07, s * 0.24, '#f97316', '#fde047', '#9a3412');
      }
      drawShadedRoundRect(ctx, -s * 0.58, -s * 0.92, s * 0.18, s * 0.48, 4, '#27272a', '#09090b', 2);
      drawShadedRoundRect(ctx, s * 0.4, -s * 0.92, s * 0.18, s * 0.48, 4, '#27272a', '#09090b', 2);
      break;
    }

    case 'zombot_modern_exp': {
      // Corporate Tower Zombot: sleek glass-curtain skyscraper mech with neon visor & helipad shoulders
      drawRivetedPlate(ctx, -s * 0.64, -s * 0.5, s * 1.28, s * 0.88, 10, '#1e293b', '#0f172a', 2.8, '#38bdf8');
      for (let wy = -s * 0.34; wy <= s * 0.18; wy += s * 0.16) {
        for (let wx = -s * 0.44; wx <= s * 0.28; wx += s * 0.24) {
          drawShadedRoundRect(ctx, wx, wy, s * 0.18, s * 0.1, 2, '#38bdf8', '#0284c7', 1.2, false);
        }
      }
      drawRivetedPlate(ctx, -s * 0.92, -s * 0.46, s * 0.28, s * 0.5, 6, '#334155', '#0f172a', 2);
      drawRivetedPlate(ctx, s * 0.64, -s * 0.46, s * 0.28, s * 0.5, 6, '#334155', '#0f172a', 2);
      break;
    }

    case 'zombot_medieval':
    default: {
      // Final Boss Siege Fortress: battlement crenellations, iron drawbridge jaw, battering ram & templar shields
      drawRivetedPlate(ctx, -s * 0.74, -s * 0.46, s * 1.48, s * 0.86, 8, '#3f3f46', '#18181b', 2.8, '#e4e4e7');
      // Castle battlements
      for (const bx of [-s * 0.66, -s * 0.38, s * 0.22, s * 0.5]) {
        drawRivetedPlate(ctx, bx, -s * 0.62, s * 0.18, s * 0.18, 2, '#52525b', '#18181b', 1.8);
      }
      // Drawbridge grille + red templar crosses on shoulders
      drawShadedRoundRect(ctx, -s * 0.4, -s * 0.16, s * 0.8, s * 0.46, 6, '#18181b', '#facc15', 2.2);
      drawRivetedPlate(ctx, -s * 1.0, -s * 0.44, s * 0.28, s * 0.76, 6, '#e2e8f0', '#dc2626', 2.4);
      drawRivetedPlate(ctx, s * 0.72, -s * 0.44, s * 0.28, s * 0.76, 6, '#e2e8f0', '#dc2626', 2.4);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-s * 0.9, -s * 0.32, s * 0.08, s * 0.52);
      ctx.fillRect(-s * 0.97, -s * 0.12, s * 0.22, s * 0.08);
      break;
    }
  }

  // Damage cracks & warning sparks on Zombot hull below 65% HP
  if (hpRatio < 0.65) {
    drawBruiseCracks(ctx, hpRatio, s * 0.55, s * 0.42, '#0f172a');
    if (hpRatio < 0.35) {
      drawFlameTongue(ctx, -s * 0.32, -s * 0.42, s * 0.08, s * 0.18, '#ef4444', '#fde047', '#7f1d1d');
    }
  }

  // Accent indicator beacon + Dr. Zomboss Cockpit
  drawShadedCircle(ctx, -s * 0.44, cockpitY + s * 0.04, s * 0.06, accCol, '#0f172a', 1.4, false);
  drawZombossCockpit(ctx, s, bossPhase, 0, cockpitY);
}
