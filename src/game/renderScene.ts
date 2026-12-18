import {
  blitStaticBackground,
  drawAnyPlantSprite,
  drawCachedLawnmower,
  drawCachedPlantSprite,
  drawCachedZombieSprite,
  getOrDecodeWorkshopBitmap,
} from './renderCache';
import { getWorkshopPlant, getWorkshopSpriteDataUrl, isWorkshopPlantId } from './workshopData';
import { drawPlantSprite } from './renderPlants';
import {
  HoverInfo,
  RenderSettings,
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
  makeLinearShade,
} from './renderTypes';
import { drawWorldBaseHouse } from './renderWorldHouses';
import { drawStaticHorizonLayer, drawWorldTile, getWorldTheme, renderLiveSceneOverlay } from './renderWorlds';
import { drawArmorPieceGeometry, drawZombieSprite } from './renderZombies';
import {
  CANVAS_H,
  CANVAS_W,
  CELL_W,
  COLS,
  CanvasViewport,
  GRID_ORIGIN_X,
  getSimGridMetrics,
  simGridToPixel,
} from './rules';
import type { GameSimulationState } from './types';

export function renderGameScene(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulationState,
  hover: HoverInfo | null,
  renderSettings?: RenderSettings,
  viewport?: CanvasViewport,
): void {
  const th = getWorldTheme(sim.worldId);
  const { rows, originY, cellH } = getSimGridMetrics(sim);
  const allowShake = renderSettings?.screenShake !== false;
  const showHealthAndDamage = renderSettings?.showHealthAndDamage !== false;
  const isPerf = renderSettings?.quality === 'performance';
  const quality = renderSettings?.quality ?? 'standard';

  ctx.save();
  if (viewport && (viewport.viewW !== CANVAS_W || viewport.viewH !== CANVAS_H)) {
    const { viewW, viewH, offsetX, offsetY } = viewport;
    const horizonScreenY = offsetY + originY + 8;

    const effTod = sim.workshopTimeOfDay ?? sim.timeOfDay;
    // Seamless full-bleed ground base (no black bars anywhere)
    ctx.fillStyle = effTod === 'night' || effTod === 'storm' ? darkenHex(th.rightMarginCol, 0.35) : th.rightMarginCol;
    ctx.fillRect(0, 0, viewW, viewH);

    // Seamless full-bleed sky gradient across entire extended viewport
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonScreenY);
    if (effTod === 'sunset') {
      skyGrad.addColorStop(0, '#3b0764');
      skyGrad.addColorStop(0.48, '#db2777');
      skyGrad.addColorStop(0.82, '#f97316');
      skyGrad.addColorStop(1, '#fde047');
    } else if (effTod === 'storm') {
      skyGrad.addColorStop(0, '#090d16');
      skyGrad.addColorStop(0.55, '#1e293b');
      skyGrad.addColorStop(1, '#334155');
    } else if (effTod === 'night' && th.celestial === 'sun') {
      skyGrad.addColorStop(0, '#070a19');
      skyGrad.addColorStop(0.6, darkenHex(th.skyMid, 0.55));
      skyGrad.addColorStop(1, darkenHex(th.skyBot, 0.45));
    } else {
      skyGrad.addColorStop(0, th.skyTop);
      skyGrad.addColorStop(0.55, th.skyMid);
      skyGrad.addColorStop(1, th.skyBot);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewW, horizonScreenY);

    if (sim.workshopSkyColor) {
      ctx.save();
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = sim.workshopSkyColor;
      ctx.fillRect(0, 0, viewW, horizonScreenY);
      ctx.restore();
    }

    // Left patio extension strip (for widescreen phones)
    if (offsetX > 0) {
      ctx.fillStyle = makeLinearShade(ctx, 0, offsetY + originY, offsetX + GRID_ORIGIN_X, offsetY + originY, th.patioBg);
      ctx.fillRect(0, offsetY + originY, offsetX + 2, rows * cellH + 65 + Math.max(0, viewH - (offsetY + CANVAS_H)));
      ctx.strokeStyle = th.patioLine;
      ctx.lineWidth = 1.6;
      for (let rowIdx = 0; rowIdx * 36 < rows * cellH + 60; rowIdx++) {
        const fy = offsetY + originY + rowIdx * 36;
        ctx.beginPath();
        ctx.moveTo(0, fy);
        ctx.lineTo(offsetX + 2, fy);
        ctx.stroke();
      }
      // Subtle right-side lane extensions so zombies emerge naturally from extended lawn
      for (let r = 0; r < rows; r++) {
        const ry = offsetY + originY + r * cellH;
        ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(offsetX + CANVAS_W - 2, ry, Math.max(0, viewW - (offsetX + CANVAS_W) + 2), cellH);
      }
    }

    ctx.translate(offsetX, offsetY);
  }

  if (allowShake && sim.cameraShakeTimer > 0 && sim.cameraShakeIntensity > 0) {
    const mag = sim.cameraShakeIntensity * Math.min(1, sim.cameraShakeTimer / 0.22);
    const sx = (Math.sin(sim.battleTime * 95) * 0.7 + Math.cos(sim.battleTime * 143) * 0.3) * mag;
    const sy = (Math.cos(sim.battleTime * 112) * 0.7 + Math.sin(sim.battleTime * 167) * 0.3) * mag;
    ctx.translate(sx, sy);
  }

  const usedBgCache = blitStaticBackground(ctx, sim, renderSettings);

  if (!usedBgCache) {
    ctx.fillStyle = sim.timeOfDay === 'night' ? '#0f172a' : th.rightMarginCol;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    drawStaticHorizonLayer(ctx, sim);
    if (sim.workshopSkyColor) {
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = sim.workshopSkyColor;
      ctx.fillRect(0, 0, CANVAS_W, originY + 8);
      ctx.restore();
    }
    renderLiveSceneOverlay(ctx, sim);

    // Flagstone Patio (left column) & Masonry Curb Border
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
    drawWorldBaseHouse(ctx, sim);

    ctx.fillStyle = sim.timeOfDay === 'night' ? darkenHex(th.rightMarginCol, 0.35) : th.rightMarginCol;
    ctx.fillRect(GRID_ORIGIN_X + COLS * CELL_W, originY, CANVAS_W - (GRID_ORIGIN_X + COLS * CELL_W), rows * cellH + 65);
  } else {
    // Lightweight world-aware live celestial & "escena viva" overlay
    renderLiveSceneOverlay(ctx, sim);
  }

  // Dynamic Water Ripples, Cart Highlight & Textured Hazards
  for (let r = 0; r < rows; r++) {
    const terrain = sim.laneTerrains?.[r] ?? 'grass';
    for (let c = 0; c < COLS; c++) {
      const x = GRID_ORIGIN_X + c * CELL_W;
      const y = originY + r * cellH;
      const cell = sim.grid[r]?.[c];
      if (!cell) continue;

      if (!usedBgCache) {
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

      if (cell.hasWater) {
        ctx.strokeStyle = 'rgba(186,230,253,0.34)';
        ctx.lineWidth = 1.8;
        const rx = x + 18 + ((sim.battleTime * 18 + c * 15) % 36);
        ctx.beginPath();
        ctx.moveTo(rx, y + cellH * 0.29);
        ctx.quadraticCurveTo(rx + 14, y + cellH * 0.24, rx + 28, y + cellH * 0.29);
        ctx.moveTo(rx - 8, y + cellH * 0.6);
        ctx.quadraticCurveTo(rx + 6, y + cellH * 0.56, rx + 20, y + cellH * 0.6);
        ctx.stroke();
      }
      if (cell.hasMineCart && sim.selectedCartCell && sim.selectedCartCell.row === r && sim.selectedCartCell.col === c) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.5;
        ctx.strokeRect(x + 6, y + 6, CELL_W - 12, cellH - 12);
      }
      if (cell.hazard) {
        const cxCell = x + CELL_W / 2;
        const cyCell = y + cellH / 2;
        if (cell.hazard.kind === 'grave' || cell.hazard.kind === 'tomb_obstacle') {
          // Chiseled beveled tombstone slab with angled shoulders, engraved skull/cross & mossy dirt mound
          ctx.fillStyle = '#451a03';
          ctx.beginPath();
          ctx.ellipse(cxCell, y + cellH - 9, 29, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(x + 21, y + cellH - 13);
          ctx.lineTo(x + 21, y + 32);
          ctx.lineTo(x + 31, y + 17);
          ctx.lineTo(cxCell, y + 13);
          ctx.lineTo(x + CELL_W - 31, y + 17);
          ctx.lineTo(x + CELL_W - 21, y + 32);
          ctx.lineTo(x + CELL_W - 21, y + cellH - 13);
          ctx.closePath();
          ctx.fillStyle = makeLinearShade(ctx, x + 21, y + 13, x + CELL_W - 21, y + cellH - 13, '#64748b');
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = '#1e293b';
          ctx.stroke();
          // Chisel bevel highlight
          ctx.strokeStyle = 'rgba(226,232,240,0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + 24, y + cellH - 16);
          ctx.lineTo(x + 24, y + 33);
          ctx.lineTo(x + 32, y + 20);
          ctx.lineTo(cxCell, y + 16);
          ctx.stroke();
          drawRivetedPlate(ctx, x + 15, y + cellH - 18, CELL_W - 30, 10, 3, '#475569', '#1e293b', 1.8);
          // Engraved cross & R.I.P. stone grooves
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cxCell, y + 25);
          ctx.lineTo(cxCell, y + 46);
          ctx.moveTo(cxCell - 8, y + 33);
          ctx.lineTo(cxCell + 8, y + 33);
          ctx.stroke();
          drawShadedCircle(ctx, x + 23, y + cellH - 14, 5, '#16a34a', '#14532d', 1.2, false);
          drawShadedCircle(ctx, x + 29, y + cellH - 12, 3.5, '#22c55e', '#14532d', 1, false);
          ctx.save();
          ctx.translate(cxCell, cyCell);
          drawBruiseCracks(ctx, cell.hazard.hp / Math.max(1, cell.hazard.maxHp), 20, 20, '#0f172a');
          ctx.restore();
        } else if (cell.hazard.kind === 'coral_obstacle') {
          drawPointedPetal(ctx, cxCell - 8, cyCell + 20, -0.35, 42, 11, '#fb7185', '#9f1239', '#ffe4e6', 2);
          drawPointedPetal(ctx, cxCell + 8, cyCell + 20, 0.35, 38, 10, '#f43f5e', '#9f1239', '#ffe4e6', 2);
          drawPointedPetal(ctx, cxCell, cyCell + 22, 0, 48, 12, '#fb7185', '#9f1239', '#ffe4e6', 2);
          ctx.save();
          ctx.translate(cxCell, cyCell);
          drawBruiseCracks(ctx, cell.hazard.hp / Math.max(1, cell.hazard.maxHp), 18, 18, '#881337');
          ctx.restore();
        } else if (cell.hazard.kind === 'crystal_obstacle') {
          drawPointedPetal(ctx, cxCell - 10, cyCell + 24, -0.25, 46, 12, '#38bdf8', '#0284c7', '#e0f2fe', 2);
          drawPointedPetal(ctx, cxCell + 10, cyCell + 24, 0.25, 42, 11, '#0ea5e9', '#0369a1', '#e0f2fe', 2);
          drawPointedPetal(ctx, cxCell, cyCell + 26, 0, 56, 14, '#7dd3fc', '#0284c7', '#ffffff', 2.2);
          ctx.save();
          ctx.translate(cxCell, cyCell);
          drawBruiseCracks(ctx, cell.hazard.hp / Math.max(1, cell.hazard.maxHp), 18, 18, '#0369a1');
          ctx.restore();
        } else if (cell.hazard.kind === 'frost_floor' || cell.hazard.kind === 'ice_trail') {
          ctx.save();
          ctx.fillStyle = cell.hazard.kind === 'frost_floor' ? 'rgba(56,189,248,0.44)' : 'rgba(186,230,253,0.4)';
          ctx.fillRect(x + 2, y + 2, CELL_W - 4, cellH - 4);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 14, y + 22);
          ctx.lineTo(x + 34, y + 12);
          ctx.moveTo(x + CELL_W - 32, y + cellH - 18);
          ctx.lineTo(x + CELL_W - 12, y + cellH - 28);
          ctx.stroke();
          ctx.restore();
        } else if (cell.hazard.kind === 'rift_portal') {
          drawShadedCircle(ctx, cxCell, cyCell, 28, '#9333ea', '#e879f9', 2.4);
          drawShadedCircle(ctx, cxCell, cyCell, 16, '#4c1d95', '#c084fc', 1.6);
        } else if (cell.hazard.kind === 'crater') {
          drawShadedCircle(ctx, cxCell, cyCell, 34, '#292524', '#44403c', 2.2, false);
          drawShadedCircle(ctx, cxCell, cyCell + 2, 22, '#1c1917', '#57534e', 1.4, false);
        } else if (cell.hazard.kind === 'sticky_dew') {
          drawShadedCircle(ctx, cxCell, cyCell + 16, 36, 'rgba(163,230,53,0.45)', '#4d7c0f', 1.6);
        } else if (cell.hazard.kind === 'ember_patch') {
          drawShadedCircle(ctx, cxCell, cyCell + 12, 32, 'rgba(249,115,22,0.52)', '#ea580c', 1.8);
        } else if (cell.hazard.kind === 'coral_spikes') {
          drawShadedCircle(ctx, cxCell, cyCell + 10, 28, 'rgba(251,113,133,0.45)', '#9f1239', 1.8);
        } else if (cell.hazard.kind === 'bridge') {
          drawRivetedPlate(ctx, x + 6, y + 18, CELL_W - 12, cellH - 36, 6, '#92400e', '#451a03', 2.2, '#d97706');
        } else if (cell.hazard.kind === 'sap_puddle') {
          drawShadedCircle(ctx, cxCell, cyCell + 12, 34, 'rgba(245,158,11,0.52)', '#b45309', 1.8);
        } else if (cell.hazard.kind === 'avocado_pit') {
          drawRibbedFruitBody(ctx, cxCell, cyCell + 12, 18, 15, '#78350f', '#451a03', 2);
          drawPointedPetal(ctx, cxCell, cyCell + 2, 0, 18, 6, '#4ade80', '#15803d', '#bbf7d0', 1.4);
        } else if (cell.hazard.kind === 'phoenix_seed') {
          drawShadedCircle(ctx, cxCell, cyCell + 8, 22, 'rgba(249,115,22,0.35)', '#fb923c', 1.5, false);
          drawFlameTongue(ctx, cxCell, cyCell + 12, 11, 22, '#f97316', '#fde047', '#9a3412');
        } else if (cell.hazard.kind === 'holly_berry_wall') {
          drawShadedCircle(ctx, cxCell, cyCell + 6, 26, '#15803d', '#052e16', 2.2);
          drawShadedCircle(ctx, cxCell - 8, cyCell - 2, 5, '#ef4444', '#7f1d1d', 1.2);
          drawShadedCircle(ctx, cxCell + 8, cyCell + 4, 5, '#ef4444', '#7f1d1d', 1.2);
        } else if (cell.hazard.kind === 'bramble_thorns') {
          ctx.strokeStyle = '#365314';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x + 12, cyCell + 14);
          ctx.quadraticCurveTo(cxCell, cyCell + 2, x + CELL_W - 12, cyCell + 18);
          ctx.moveTo(x + 16, cyCell + 24);
          ctx.quadraticCurveTo(cxCell, cyCell + 12, x + CELL_W - 14, cyCell + 26);
          ctx.stroke();
          for (let ti = -2; ti <= 2; ti++) {
            drawPointedPetal(ctx, cxCell + ti * 14, cyCell + 16, (ti % 2) * 0.4 - 0.2, 11, 3, '#65a30d', '#1a2e05', '#bef264', 1.1);
          }
        } else if (cell.hazard.kind === 'acid_pool') {
          ctx.fillStyle = 'rgba(132,204,22,0.5)';
          ctx.beginPath();
          ctx.ellipse(cxCell, cyCell + 14, 34, 15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#4d7c0f';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          const bOff = Math.sin(sim.battleTime * 5 + r + c) * 3;
          drawShadedCircle(ctx, cxCell - 12, cyCell + 12 + bOff, 4, '#bef264', '#4d7c0f', 1, false);
          drawShadedCircle(ctx, cxCell + 11, cyCell + 16 - bOff, 3.5, '#d9f99d', '#4d7c0f', 1, false);
        }
      }
    }
  }

  // Hover Cell Highlight & Range / Manual Aim Preview
  if (hover && hover.row >= 0 && hover.row < rows && hover.col >= 0 && hover.col < COLS) {
    const hx = GRID_ORIGIN_X + hover.col * CELL_W;
    const hy = originY + hover.row * cellH;
    const activeAim = hover.aimMode ?? (hover.cobAiming ? 'cob_cannon' : null);
    if (activeAim) {
      const center = simGridToPixel(sim, hover.row, hover.col);
      if (activeAim === 'cob_cannon' || activeAim === 'banana_launcher') {
        const rx = GRID_ORIGIN_X + Math.max(0, hover.col - 1) * CELL_W;
        const ry = originY + Math.max(0, hover.row - 1) * cellH;
        const rw = (Math.min(COLS - 1, hover.col + 1) - Math.max(0, hover.col - 1) + 1) * CELL_W;
        const rh = (Math.min(rows - 1, hover.row + 1) - Math.max(0, hover.row - 1) + 1) * cellH;
        ctx.fillStyle = 'rgba(239,68,68,0.24)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.strokeRect(rx + 2, ry + 2, rw - 4, rh - 4);
      } else {
        ctx.fillStyle =
          activeAim === 'cotton_plant'
            ? 'rgba(248,250,252,0.3)'
            : activeAim === 'holly_barrier'
            ? 'rgba(34,197,94,0.28)'
            : activeAim === 'metal_lettuce'
            ? 'rgba(148,163,184,0.32)'
            : activeAim === 'mecha_pea'
            ? 'rgba(34,211,238,0.28)'
            : 'rgba(250,204,21,0.28)';
        ctx.fillRect(hx, hy, CELL_W, cellH);
        ctx.strokeStyle =
          activeAim === 'cotton_plant'
            ? '#f8fafc'
            : activeAim === 'holly_barrier'
            ? '#22c55e'
            : activeAim === 'metal_lettuce'
            ? '#cbd5e1'
            : activeAim === 'mecha_pea'
            ? '#22d3ee'
            : '#facc15';
        ctx.lineWidth = 3;
        ctx.strokeRect(hx + 2, hy + 2, CELL_W - 4, cellH - 4);
      }
      ctx.beginPath();
      ctx.arc(center.x, center.y, 26, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = hover.shovelActive
        ? 'rgba(239,68,68,0.28)'
        : hover.plantFoodActive
        ? 'rgba(74,222,128,0.32)'
        : hover.canPlace
        ? 'rgba(255,255,255,0.24)'
        : 'rgba(239,68,68,0.25)';
      ctx.fillRect(hx, hy, CELL_W, cellH);

      if (hover.selectedPlant === 'pen_ka' && hover.canPlace) {
        ctx.fillStyle = 'rgba(34,197,94,0.2)';
        ctx.fillRect(hx, hy - cellH, CELL_W, cellH * 3);
      }
      if (hover.selectedPlant && hover.canPlace) {
        if (hover.selectedPlant === 'celerystalker' && hover.col > 0) {
          ctx.fillStyle = 'rgba(190,242,100,0.2)';
          ctx.fillRect(hx - CELL_W, hy, CELL_W, cellH);
        }
        const center = simGridToPixel(sim, hover.row, hover.col);
        ctx.save();
        ctx.globalAlpha = 0.58;
        drawAnyPlantSprite(ctx, hover.selectedPlant, center.x, center.y, 1, {
          time: sim.battleTime,
          fullSpan: hover.selectedPlant === 'pen_ka',
          plantCol: hover.col,
        });
        ctx.restore();
      }
    }
  }

  // Bespoke 38-world last-line defenses ("Podadoras", cached 2D HD atlas blit)
  for (const m of sim.lawnmowers) {
    if (m.state === 'used' || (m.used && !m.active && m.state !== 'active')) continue;
    const my = simGridToPixel(sim, m.row, 0).y;
    drawCachedLawnmower(ctx, m.x, my, sim.worldId, m.state === 'active', sim.battleTime, quality);
  }

  // Infinut Projectors
  for (const proj of sim.infinutProjectors) {
    const pt = simGridToPixel(sim, proj.row, proj.col);
    drawRivetedPlate(ctx, pt.x - 18, pt.y + 8, 36, 18, 6, '#0891b2', '#cffafe', 2.2);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(proj.rebuildTimer)}s`, pt.x, pt.y + 4);
  }

  // Plants (waterPlatform -> inner -> outer) using LRU Sprite Atlas Cache
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = sim.grid[r]?.[c];
      if (!cell) continue;
      const pt = simGridToPixel(sim, r, c);
      if (cell.waterPlatform) {
        const wp = cell.waterPlatform;
        drawCachedPlantSprite(ctx, wp.id, pt.x, pt.y + 6, 1.02, {
          time: sim.battleTime,
          hpRatio: wp.hp / Math.max(1, wp.maxHp),
          hitFlash: wp.hitFlashTimer > 0,
          isPlantFood: wp.plantFoodTimer > 0,
        }, quality);
      }
      if (cell.inner) {
        const p = cell.inner;
        if (p.id === 'mist_hydrangea') {
          ctx.save();
          ctx.fillStyle = 'rgba(125,211,252,0.16)';
          const rx = GRID_ORIGIN_X + Math.max(0, c - 1) * CELL_W;
          const ry = originY + Math.max(0, r - 1) * cellH;
          const rw = (Math.min(COLS - 1, c + 1) - Math.max(0, c - 1) + 1) * CELL_W;
          const rh = (Math.min(rows - 1, r + 1) - Math.max(0, r - 1) + 1) * cellH;
          ctx.fillRect(rx, ry, rw, rh);
          ctx.restore();
        }
        const drawX = p.rushing && p.rushX !== undefined ? p.rushX : p.rolling && p.rollX !== undefined ? p.rollX : pt.x;
        const drawY = p.id === 'spiky_pinecone' && p.rolling ? simGridToPixel(sim, p.row, 0).y : pt.y;
        drawCachedPlantSprite(ctx, p.id, drawX, drawY, 1, {
          time: sim.battleTime,
          attackAnim: p.attackAnimTimer > 0 ? Math.min(1, p.attackAnimTimer / 0.25) : 0,
          punchHand: p.punchHand,
          hpRatio: p.hp / Math.max(1, p.maxHp),
          armed: p.armed,
          hidden: p.hidden,
          grown: p.grown,
          hitFlash: p.hitFlashTimer > 0,
          isPlantFood: p.plantFoodTimer > 0,
          folded: p.foldedTimer > 0,
          blinded: p.blindTimer > 0,
          sheep: p.shepherdSheepTimer > 0,
          octoBound: p.octoBindHp > 0,
          netBound: (p.netBindHp ?? 0) > 0,
          isProtectedSeed: Boolean(p.isProtectedSeed),
          fullSpan: p.id === 'pen_ka',
          cobCooldown: p.cobCooldown,
          spikerockHits: p.spikerockHits,
          charges: p.charges,
          shadowPowered: p.shadowPowered,
          shadowShield: (p.shadowShieldHp ?? 0) > 0,
          imitaterTint: p.imitaterTint,
          imitaterTimer: p.imitaterTimer,
          petalsLit: p.petalsLit,
          avocadoStage: p.avocadoStage,
          chomping: (p.chomperChewTimer ?? 0) > 0,
          permanentEmpowered: p.permanentEmpowered,
          eclipsePhase: p.eclipsePhase,
          ultimateDragonLanes: p.ultimateDragonLanes,
          plantCol: c,
          cottonShieldRatio: (p.maxCottonShieldHp ?? 0) > 0 ? (p.cottonShieldHp ?? 0) / Math.max(1, p.maxCottonShieldHp ?? 1) : 0,
        }, quality);
      }
      if (cell.outer) {
        const o = cell.outer;
        drawCachedPlantSprite(ctx, o.id, pt.x, pt.y, 1.05, {
          time: sim.battleTime,
          hpRatio: o.hp / Math.max(1, o.maxHp),
          hitFlash: o.hitFlashTimer > 0,
          cottonShieldRatio: (o.maxCottonShieldHp ?? 0) > 0 ? (o.cottonShieldHp ?? 0) / Math.max(1, o.maxCottonShieldHp ?? 1) : 0,
        }, quality);
      }
    }
  }

  for (const g of sim.rushingGuacs) {
    drawPlantSprite(ctx, 'guacodile', g.x, simGridToPixel(sim, g.row, 0).y, 1, { time: sim.battleTime, attackAnim: 0.9 });
  }

  for (const mw of sim.mirageWalls) {
    if (mw.hp <= 0) continue;
    const pt = simGridToPixel(sim, mw.row, mw.col);
    ctx.save();
    ctx.globalAlpha = 0.6;
    drawRivetedPlate(ctx, pt.x - 16, pt.y - 36, 32, 72, 10, '#38bdf8', '#fef08a', 2.2);
    ctx.restore();
  }
  for (const sh of sim.infinutShields) {
    const sx = simGridToPixel(sim, 0, sh.col).x;
    drawShadedRoundRect(ctx, sx - 12, originY + 6, 24, rows * cellH - 12, 10, 'rgba(34,211,238,0.42)', '#a5f3fc', 3);
  }

  for (const s of sim.tangerineSeeds) {
    const dest = simGridToPixel(sim, s.row, s.col);
    const t = Math.max(0, 1 - s.flightTimer / 0.45);
    const sx = s.startX + (dest.x - s.startX) * t;
    const sy = s.startY + (dest.y - s.startY) * t - Math.sin(t * Math.PI) * 45;
    drawRibbedFruitBody(ctx, sx, sy, 14, 13, '#fb923c', '#7c2d12', 3);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 18, -Math.PI / 2, -Math.PI / 2 + (s.germinateTimer / 5.0) * Math.PI * 2);
    ctx.stroke();
  }
  for (const sh of sim.tangerineShells) {
    const sy = simGridToPixel(sim, sh.row, 0).y;
    drawRibbedFruitBody(ctx, sh.x, sy, 18, 16, '#ea580c', '#431407', 4);
  }

  // Zombies sorted by row & x (using LRU Sprite Atlas Cache)
  const sortedZombies = [...sim.zombies].sort((a, b) => a.row - b.row || a.x - b.x);
  for (const z of sortedZombies) {
    const zy = simGridToPixel(sim, z.row, 0).y + z.yOffset;
    drawCachedZombieSprite(ctx, z.id, z.x, zy, 1, {
      time: sim.battleTime,
      walkPhase: z.walkPhase,
      bitePhase: z.biteAnimPhase,
      isBiting: !z.isGargantuar && z.bitingTargetUid !== null,
      smashProgress: z.smashWindupTimer > 0 ? 1 - z.smashWindupTimer / 1.35 : 0,
      isSmashingImpact: z.smashCooldownTimer > 1.15,
      hpRatio: z.hp / Math.max(1, z.maxHp),
      armorRatio: z.maxArmorHp > 0 ? z.armorHp / z.maxArmorHp : 0,
      hasArmor: z.armorHp > 0,
      shieldRatio: z.maxShieldHp > 0 ? z.shieldHp / z.maxShieldHp : 0,
      hasShield: z.shieldHp > 0,
      enraged: z.enraged,
      hasPole: z.hasPole,
      poisonStacks: z.poisonStacks,
      slowed: z.slowTimer > 0 || (z.mistSlowTimer ?? 0) > 0,
      stunned: z.stunTimer > 0,
      frozen: z.freezeTimer > 0,
      isFrozenIceBlock: Boolean(z.isFrozenIceBlock),
      buttered: (z.butterTimer ?? 0) > 0,
      bubbled: (z.bubbleHp ?? 0) > 0,
      underground: z.underground,
      submerged: z.submerged,
      paragliding: z.paragliding,
      invisible: !z.stealthRevealed,
      trappedShellRatio: z.trappedShellMaxHp > 0 ? z.trappedShellHp / z.trappedShellMaxHp : 0,
      hitFlash: z.hitFlashTimer > 0,
      dyingProgress: z.isDead ? 1 - z.dyingTimer / 0.45 : 0,
      deathKind: z.deathKind,
      isPunching: z.id === 'boxer_zombie' && z.boxerPunchTimer < 0.25,
      impThrown: z.impThrown,
      shrunk: z.shrunk,
      sunInfected: z.sunInfected,
      burning: (z.burnTimer ?? 0) > 0,
      staffSpinning: (z.staffSpinTimer ?? 0) > 0,
      stolenSunCount: z.stolenSunCount,
      hypnotized: Boolean(z.hypnotized),
      walkingRight: z.baseSpeed < 0 && !z.hypnotized,
      inked: (z.inkedTimer ?? 0) > 0,
      sleeping: (z.sleepTimer ?? 0) > 0,
      confused: (z.confusedTimer ?? 0) > 0,
      sapped: (z.sapTimer ?? 0) > 0,
      tearBlinded: (z.tearBlindTimer ?? 0) > 0,
      bossPhase: z.bossPhase,
      flyingHeight: z.flyingHeight,
    }, Boolean(z.isGargantuar || z.isZomboss || z.scale > 1.15), quality);

    if ((z.pinnedTimer ?? 0) > 0 && !z.isDead) {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(z.x - 16, zy + 22);
      ctx.quadraticCurveTo(z.x - 6, zy + 2, z.x + 8, zy + 16);
      ctx.moveTo(z.x + 15, zy + 22);
      ctx.quadraticCurveTo(z.x + 5, zy + 4, z.x - 9, zy + 18);
      ctx.stroke();
    }

    if ((z.acidCorrodeTimer ?? 0) > 0 && !z.isDead) {
      ctx.save();
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(z.x, zy - 6 * z.scale, 22 * z.scale, 30 * z.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#bef264';
      for (let d = 0; d < 3; d++) {
        const dx = z.x + Math.sin(sim.battleTime * 5 + d * 2.1) * 14 * z.scale;
        const dy = zy + ((sim.battleTime * 28 + d * 17) % 24) - 18;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (z.dropsPlantFood && !z.isDead) {
      drawPointedPetal(ctx, z.x, zy - 50 * z.scale, 0.35, 16, 7, '#4ade80', '#14532d', '#bbf7d0', 1.6);
    }

    if (showHealthAndDamage && !z.isDead && !z.underground && !z.submerged && z.stealthRevealed) {
      const totalMax = Math.max(1, z.maxHp + z.maxArmorHp + z.maxShieldHp);
      const totalCur = Math.max(0, z.hp + z.armorHp + z.shieldHp);
      if (totalCur < totalMax || z.hypnotized) {
        const bw = Math.round(38 * Math.min(1.4, z.scale));
        const bh = 5;
        const bx = z.x - bw / 2;
        const by = zy - 44 * z.scale;
        const ratio = Math.max(0, Math.min(1, totalCur / totalMax));
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = z.hypnotized ? '#ec4899' : ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#facc15' : '#ef4444';
        ctx.fillRect(bx, by, bw * ratio, bh);
        ctx.restore();
      }
    }
  }

  for (const ba of sim.brokenArmors) {
    ctx.save();
    ctx.translate(ba.x, ba.y);
    ctx.rotate(ba.rot);
    ctx.globalAlpha = Math.max(0.15, Math.min(1, ba.life / 0.4));
    drawArmorPieceGeometry(ctx, ba.kind, 22, 0.2);
    ctx.restore();
  }

  renderBattleEffects(ctx, sim, showHealthAndDamage, isPerf);
  if (renderSettings?.debugMode) {
    renderDebugOverlay(ctx, sim);
  }
  ctx.restore();

  if (renderSettings?.debugMode) {
    renderDebugStatsPanel(ctx, sim, renderSettings.fps ?? 60, viewport);
  }
}

export function renderBattleEffects(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulationState,
  showHealthAndDamage = true,
  isPerf = false,
): void {
  // Sculpted Projectiles with Custom Geometry & Custom Sprites
  for (const pr of sim.projectiles) {
    const baseCol =
      pr.kind === 'goo' || pr.kind === 'shadow_orb' || pr.kind === 'spectral_seed' || pr.kind === 'belladonna_berry'
        ? pr.damage >= 35
          ? '#67e8f9'
          : '#a855f7'
        : pr.kind === 'kaboom_berry' || pr.kind === 'ink_berry'
        ? '#3b82f6'
        : pr.kind === 'cactus_spine' ||
          pr.kind === 'cactus_needle' ||
          pr.kind === 'poison_dart' ||
          pr.kind === 'pokra_stinger' ||
          pr.kind === 'artichoke_leaf' ||
          pr.kind === 'bramble_seed' ||
          pr.kind === 'splinter_bamboo'
        ? '#22c55e'
        : pr.kind === 'acid_glob' || pr.kind === 'acid_slice'
        ? '#a3e635'
        : pr.kind === 'cilantro_leaf'
        ? '#22c55e'
        : pr.kind === 'orchid_spore' || pr.kind === 'lavender_burst'
        ? '#c084fc'
        : pr.kind === 'electric_thorn'
        ? '#facc15'
        : pr.kind === 'star' || pr.kind === 'kernel' || pr.kind === 'butter' || pr.kind === 'gladiator_net' || pr.kind === 'popcorn' || pr.kind === 'sap_pea' || pr.kind === 'sap_cone'
        ? '#fde047'
        : pr.kind === 'ember' ||
          pr.kind === 'fire_pea' ||
          pr.kind === 'lava' ||
          pr.kind === 'obsidian_shard' ||
          pr.kind === 'jester_rocket' ||
          pr.kind === 'ember_petal' ||
          pr.kind === 'akee_seed' ||
          pr.kind === 'chili_flame'
        ? '#f97316'
        : pr.kind === 'blue_fire_pea' || pr.kind === 'winter_melon' || pr.kind === 'crystal_shard' || pr.kind === 'electric_orb' || pr.kind === 'frost_berry' || pr.kind === 'snow_pea'
        ? '#38bdf8'
        : pr.kind === 'boomerang' || pr.kind === 'agave_boomerang'
        ? '#2dd4bf'
        : pr.kind === 'guac_seed' || pr.kind === 'zucchini'
        ? '#84cc16'
        : pr.kind === 'sonic_ring' || pr.kind === 'roto_shot'
        ? '#818cf8'
        : pr.kind === 'laser' || pr.kind === 'plasma' || pr.kind === 'cyber_laser' || pr.kind === 'pomegranate' || pr.kind === 'ruby_seed' || pr.kind === 'stinger_bolt' || pr.kind === 'holly_berry' || pr.kind === 'prickly_tuna'
        ? '#ef4444'
        : pr.kind === 'thorn_homing' || pr.kind === 'confetti' || pr.kind === 'pitaya_orb' || pr.kind === 'thistle_down'
        ? '#ec4899'
        : pr.kind === 'giant_coconut' || pr.kind === 'iron_thistle'
        ? '#78350f'
        : pr.kind === 'cloud_spore'
        ? '#f8fafc'
        : '#4ade80';

    const col = pr.customColor || baseCol;
    const pScale = pr.customScale ?? 1;
    const speedMag = Math.hypot(pr.vx, pr.vy) || 1;
    const tx = -(pr.vx / speedMag) * 14;
    const ty = -(pr.vy / speedMag) * 14;

    const trailCol =
      pr.customTrail === 'fire'
        ? '#f97316'
        : pr.customTrail === 'ice'
        ? '#38bdf8'
        : pr.customTrail === 'stars'
        ? '#fde047'
        : pr.customTrail === 'poison'
        ? '#a855f7'
        : pr.customTrail === 'electric'
        ? '#22d3ee'
        : col;

    ctx.save();
    ctx.globalAlpha = pr.customTrail && pr.customTrail !== 'none' ? 0.52 : 0.35;
    drawShadedCircle(ctx, pr.x + tx, pr.y + ty, 4.5 * pScale, trailCol, 'transparent', 0, false);
    ctx.globalAlpha = pr.customTrail && pr.customTrail !== 'none' ? 0.32 : 0.18;
    drawShadedCircle(ctx, pr.x + tx * 2, pr.y + ty * 2, 3 * pScale, trailCol, 'transparent', 0, false);
    ctx.restore();

    drawContactShadow(ctx, pr.x, pr.y + 18, 7 * pScale, 3);

    const customUrl = pr.customSpriteRef
      ? pr.customSpriteRef.startsWith('data:')
        ? pr.customSpriteRef
        : getWorkshopSpriteDataUrl(pr.customSpriteRef)
      : undefined;
    const customBmp = customUrl ? getOrDecodeWorkshopBitmap(pr.customSpriteRef!, customUrl) : null;

    if (customBmp && customBmp.status === 'ready') {
      const sz = 28 * pScale;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.spinAngle ?? 0);
      ctx.drawImage(customBmp.img, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
      continue;
    }

    if (pr.kind === 'boomerang' || pr.kind === 'artichoke_leaf' || pr.kind === 'agave_boomerang' || pr.kind === 'cilantro_leaf') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.scale(pScale, pScale);
      ctx.rotate((pr.spinAngle ?? 0) || sim.battleTime * 16);
      ctx.beginPath();
      ctx.moveTo(-11, 4);
      ctx.quadraticCurveTo(0, -10, 11, 4);
      ctx.quadraticCurveTo(0, -2, -11, 4);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = darkenHex(col, 0.38);
      ctx.stroke();
      ctx.restore();
    } else if (pr.kind === 'star' || pr.kind === 'roto_shot' || pr.kind === 'thistle_down' || pr.kind === 'acid_slice') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.scale(pScale, pScale);
      ctx.rotate((pr.spinAngle ?? 0) || sim.battleTime * 9);
      ctx.fillStyle = col;
      ctx.strokeStyle = darkenHex(col, 0.38);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 10 : 4.5;
        const a = (Math.PI * i) / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (pr.kind === 'fire_pea' || pr.kind === 'blue_fire_pea' || pr.kind === 'ember' || pr.kind === 'chili_flame') {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.scale(pScale, pScale);
      ctx.rotate(-Math.PI / 2 + (pr.spinAngle ?? 0));
      drawFlameTongue(
        ctx,
        0,
        0,
        9,
        18,
        pr.customColor || (pr.kind === 'blue_fire_pea' ? '#38bdf8' : '#f97316'),
        pr.kind === 'blue_fire_pea' ? '#e0f2fe' : '#fde047',
        pr.kind === 'blue_fire_pea' ? '#0284c7' : '#9a3412',
      );
      ctx.restore();
    } else if (pr.kind === 'melon' || pr.kind === 'winter_melon' || pr.kind === 'pineapple' || pr.kind === 'zucchini') {
      drawRibbedFruitBody(ctx, pr.x, pr.y, 12 * pScale, 10 * pScale, col, darkenHex(col, 0.42), 3);
    } else if (
      pr.kind === 'cactus_spine' ||
      pr.kind === 'cactus_needle' ||
      pr.kind === 'cyber_laser' ||
      pr.kind === 'poison_dart' ||
      pr.kind === 'stinger_bolt' ||
      pr.kind === 'pokra_stinger' ||
      pr.kind === 'splinter_bamboo' ||
      pr.kind === 'iron_thistle' ||
      pr.kind === 'electric_thorn' ||
      pr.kind === 'lavender_burst'
    ) {
      drawPointedPetal(ctx, pr.x - 9 * pScale, pr.y, Math.PI / 2, 20 * pScale, 4.5 * pScale, col, darkenHex(col, 0.4), '#ffffff', 1.4);
    } else {
      const radius =
        (pr.kind === 'giant_coconut'
          ? 15
          : pr.kind === 'electric_orb' || pr.kind === 'pomegranate' || (pr.kind === 'spectral_seed' && pr.damage >= 35)
          ? 11
          : pr.kind === 'kaboom_berry' || pr.kind === 'holly_berry' || pr.kind === 'pitaya_orb' || pr.kind === 'prickly_tuna' || pr.kind === 'acid_glob' || pr.kind === 'orchid_spore'
          ? 9
          : 7.5) * pScale;
      drawShadedCircle(ctx, pr.x, pr.y, radius, col, darkenHex(col, 0.38), 1.8);
    }
  }

  for (const mf of sim.muzzleFlashes) {
    const ratio = Math.max(0, mf.life / mf.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio * 0.85;
    drawShadedCircle(ctx, mf.x, mf.y, mf.radius * (1.2 - ratio * 0.3), mf.color, '#ffffff', 1.4, false);
    ctx.restore();
  }

  for (const cl of sim.fumeClouds) {
    ctx.save();
    const alpha = Math.max(0.15, cl.life / cl.maxLife);
    if (cl.kind === 'laser_beam' || cl.kind === 'dark_beam') {
      ctx.globalAlpha = alpha * 0.9;
      const h = cl.height ?? 16;
      const mainCol = cl.kind === 'laser_beam' ? '#ef4444' : '#7e22ce';
      const coreCol = cl.kind === 'laser_beam' ? '#fef08a' : '#e9d5ff';
      ctx.fillStyle = mainCol;
      ctx.fillRect(cl.x, cl.y - h / 2, cl.radius, h);
      ctx.fillStyle = coreCol;
      ctx.fillRect(cl.x, cl.y - h * 0.25, cl.radius, h * 0.5);
    } else if (cl.kind === 'steam') {
      ctx.globalAlpha = alpha * 0.72;
      for (let b = -2; b <= 2; b++) {
        const bx = cl.x + b * (cl.radius * 0.28);
        const by = cl.y + (b % 2 === 0 ? -7 : 7);
        drawShadedCircle(ctx, bx, by, 26 + Math.abs(b) * 4, '#f8fafc', '#94a3b8', 1.6, false);
      }
    } else {
      ctx.globalAlpha = alpha * 0.55;
      const col =
        cl.kind === 'fire'
          ? '#f97316'
          : cl.kind === 'explosion'
          ? '#ef4444'
          : cl.kind === 'ink'
          ? '#0f172a'
          : cl.kind === 'thyme'
          ? '#f472b6'
          : cl.kind === 'solar_beam'
          ? '#facc15'
          : cl.kind === 'shadow_bomb'
          ? '#4c1d95'
          : cl.kind === 'violet_shrink'
          ? '#c084fc'
          : cl.kind === 'spectral_fire'
          ? '#38bdf8'
          : cl.kind === 'lavender_mist'
          ? '#c084fc'
          : cl.kind === 'dragon_wind'
          ? '#34d399'
          : '#a855f7';
      drawShadedCircle(ctx, cl.x, cl.y, cl.radius * 0.65, col, darkenHex(col, 0.35), 1.5, false);
    }
    ctx.restore();
  }

  for (const arc of sim.lightningArcs) {
    if (arc.points.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = arc.color ?? '#38bdf8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(arc.points[0].x, arc.points[0].y);
    for (let i = 1; i < arc.points.length; i++) {
      ctx.lineTo(arc.points[i].x, arc.points[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (sim.activeWeather) {
    ctx.save();
    ctx.fillStyle =
      sim.activeWeather === 'sandstorm'
        ? 'rgba(217,119,6,0.16)'
        : sim.activeWeather === 'blizzard'
        ? 'rgba(186,230,253,0.2)'
        : sim.activeWeather === 'wind_gust'
        ? 'rgba(224,242,254,0.12)'
        : 'rgba(168,85,247,0.12)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }

  // Deterministic 60 FPS Mini-World Weather Particles & Fog Layers
  const wp = sim.workshopWeatherParticle;
  const fogDensity = sim.workshopFogDensity ?? (sim.workshopWeatherKind === 'fog' ? 0.55 : 0);
  const effectiveBlackout = (sim.blackoutFogTimer ?? 0) > 0;
  if (wp && wp !== 'sunny') {
    const t = sim.battleTime;
    const count = isPerf ? 28 : 56;
    ctx.save();
    if (wp === 'rain') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < count; i++) {
        const px = ((i * 97 + t * 240) % (CANVAS_W + 80)) - 40;
        const py = ((i * 61 + t * 620) % (CANVAS_H + 80)) - 40;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 8, py + 18);
        ctx.stroke();
      }
    } else if (wp === 'snow') {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      for (let i = 0; i < count; i++) {
        const px = ((i * 113 + Math.sin(t + i) * 28 + t * 32) % CANVAS_W + CANVAS_W) % CANVAS_W;
        const py = ((i * 71 + t * (55 + (i % 4) * 14)) % CANVAS_H);
        ctx.beginPath();
        ctx.arc(px, py, 2.2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (wp === 'sandstorm') {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = 'rgba(253, 230, 138, 0.55)';
      for (let i = 0; i < count; i++) {
        const px = CANVAS_W - ((i * 89 + t * 440) % (CANVAS_W + 60));
        const py = ((i * 47 + Math.sin(t * 2 + i) * 16) % CANVAS_H);
        ctx.fillRect(px, py, 10 + (i % 8), 2);
      }
    } else if (wp === 'ash') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      for (let i = 0; i < count; i++) {
        const px = ((i * 107 + Math.sin(t * 1.4 + i) * 24 + t * 42) % CANVAS_W);
        const py = CANVAS_H - ((i * 63 + t * 48) % CANVAS_H);
        ctx.fillStyle = i % 5 === 0 ? 'rgba(249, 115, 22, 0.65)' : 'rgba(203, 213, 225, 0.45)';
        ctx.fillRect(px, py, 3, 3);
      }
    }
    ctx.restore();
  }
  if (wp === 'fog' || fogDensity > 0.02 || effectiveBlackout) {
    const alpha = effectiveBlackout
      ? Math.max(0.68, fogDensity * 0.72)
      : Math.max(0.18, Math.min(0.75, (wp === 'fog' ? Math.max(0.45, fogDensity) : fogDensity) * 0.75));
    const startX = effectiveBlackout ? GRID_ORIGIN_X + 2 * CELL_W : GRID_ORIGIN_X + 4 * CELL_W;
    ctx.save();
    const grad = ctx.createLinearGradient(startX, 0, CANVAS_W, 0);
    grad.addColorStop(0, 'rgba(226, 232, 240, 0)');
    grad.addColorStop(0.3, `rgba(226, 232, 240, ${alpha})`);
    grad.addColorStop(1, `rgba(203, 213, 225, ${Math.min(0.84, alpha + 0.12)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(startX, 0, CANVAS_W - startX, CANVAS_H);
    ctx.restore();
  }

  // Sun Orbs with crisp pointed solar-ray corona (Zero shadowBlur)
  for (const s of sim.suns) {
    const r = s.amount <= 25 ? 14 : 19;
    drawContactShadow(ctx, s.x, s.y + r + 10, r * 0.75, 5);
    const spin = sim.battleTime * 1.1 + s.uid;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + spin;
      drawPointedPetal(ctx, s.x, s.y, a, r * 1.48, r * 0.34, '#facc15', '#ca8a04', '#fef9c3', 1.2);
    }
    drawShadedCircle(ctx, s.x, s.y, r, '#fde047', '#b45309', 2);
  }

  // Coin Orbs
  for (const c of sim.coins) {
    const r = c.kind === 'gold' ? 16 : 13;
    const spinX = Math.max(0.35, Math.abs(Math.cos(sim.battleTime * 4 + c.uid)));
    const main = c.kind === 'gold' ? '#facc15' : '#cbd5e1';
    const edge = c.kind === 'gold' ? '#a16207' : '#475569';
    drawContactShadow(ctx, c.x, c.y + r + 5, r * 0.7 * spinX, 4);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(spinX, 1);
    drawShadedCircle(ctx, 0, 0, r, main, edge, 2.2);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = edge;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
    ctx.restore();
  }

  for (let pi = 0; pi < sim.particles.length; pi++) {
    if (isPerf && pi % 2 === 1) continue;
    const pt = sim.particles[pi];
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.font = 'bold 15px sans-serif';
  for (const ft of sim.floatingTexts) {
    if (ft.text.startsWith('-')) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  if (sim.flagBannerTimer > 0) {
    drawRivetedPlate(ctx, CANVAS_W / 2 - 280, 148, 560, 48, 12, '#991b1b', '#fca5a5', 2.4, '#fde047');
    ctx.fillStyle = '#fef2f2';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sim.flagBannerText, CANVAS_W / 2, 179);
  }
}

function renderDebugOverlay(ctx: CanvasRenderingContext2D, sim: GameSimulationState): void {
  const { rows, originY, cellH } = getSimGridMetrics(sim);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Cuadrícula del tablero (líneas finas y coordenadas fila,col)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1;
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (let r = 0; r <= rows; r++) {
    const gy = originY + r * cellH;
    ctx.beginPath();
    ctx.moveTo(GRID_ORIGIN_X, gy);
    ctx.lineTo(GRID_ORIGIN_X + COLS * CELL_W, gy);
    ctx.stroke();
  }
  for (let c = 0; c <= COLS; c++) {
    const gx = GRID_ORIGIN_X + c * CELL_W;
    ctx.beginPath();
    ctx.moveTo(gx, originY);
    ctx.lineTo(gx, originY + rows * cellH);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(226, 232, 240, 0.62)';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      ctx.fillText(`${r},${c}`, GRID_ORIGIN_X + c * CELL_W + 4, originY + r * cellH + 3);
    }
  }

  // 2. Podadoras (área de activación azul)
  for (const m of sim.lawnmowers) {
    if (m.used && m.x > CANVAS_W + 40) continue;
    const rowY = originY + m.row * cellH + cellH * 0.56;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fillRect(m.x - 24, rowY - 22, 48, 44);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(m.x - 24, rowY - 22, 48, 44);
  }

  // 3. Plantas (caja de colisión verde brillante + área de ataque/alcance verde translúcida)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = sim.grid[r]?.[c];
      if (!cell) continue;
      const layers = [cell.outer, cell.inner, cell.waterPlatform];
      for (const p of layers) {
        if (!p || p.hp <= 0) continue;
        const pos = simGridToPixel(sim, r, c);
        const px = pos.x;
        const py = pos.y + 4;

        // Rango de ataque / aura en verde translúcido
        ctx.save();
        const wsPlant = isWorkshopPlantId(p.id) ? getWorkshopPlant(p.id) : null;
        if (wsPlant && wsPlant.attackPattern === 'melee') {
          const rangePx = (wsPlant.meleeRangeTiles ?? 1) * CELL_W;
          const dir = wsPlant.meleeDirection ?? 'front';
          const rx = dir === 'back' ? px - rangePx : dir === 'both' ? px - rangePx : px - 24;
          const rw = dir === 'both' ? rangePx * 2 : rangePx + 24;
          ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
          ctx.setLineDash([4, 3]);
          ctx.fillRect(rx, py - 34, rw, 68);
          ctx.strokeRect(rx, py - 34, rw, 68);
        } else if (
          p.id.includes('cherry') ||
          p.id.includes('jalapeno') ||
          p.id.includes('bomb') ||
          p.id.includes('squash') ||
          p.id.includes('bonk') ||
          p.id.includes('snap') ||
          p.id.includes('aura') ||
          p.id === 'chomper' ||
          p.id === 'guardian_potato' ||
          p.id === 'pen_ka'
        ) {
          ctx.fillStyle = 'rgba(34, 197, 94, 0.12)';
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(px, py, CELL_W * 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (!p.id.includes('sunflower') && !p.id.includes('wallnut') && !p.id.includes('tallnut')) {
          const beamW = Math.max(40, GRID_ORIGIN_X + COLS * CELL_W - px);
          ctx.fillStyle = 'rgba(34, 197, 94, 0.08)';
          ctx.fillRect(px + 12, py - 8, beamW, 16);
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.48)';
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(px + 12, py);
          ctx.lineTo(px + 12 + beamW, py);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(34, 197, 94, 0.10)';
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.42)';
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(px, py, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();

        // Hitbox de colisión/daño de la planta en verde brillante
        ctx.fillStyle = 'rgba(34, 197, 94, 0.12)';
        ctx.fillRect(px - 26, py - 34, 52, 66);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1.7;
        ctx.strokeRect(px - 26, py - 34, 52, 66);
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 4. Zombis (hitbox roja exacta + punto base/pies en rojo)
  for (const z of sim.zombies) {
    if (z.isDead) continue;
    const rowY = originY + z.row * cellH + cellH * 0.58;
    const zy = rowY + (z.flyingHeight ? -26 : 0);
    const hbScale = z.customHitboxScale ?? 1;
    const bw = Math.max(32, 52 * z.scale * hbScale);
    const bh = Math.max(54, 86 * z.scale * hbScale);
    const bx = z.x - bw * 0.5;
    const by = zy + 28 - bh;

    ctx.fillStyle = 'rgba(239, 68, 68, 0.11)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(bx, by, bw, bh);

    // Línea base y coordenada exacta de pies
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(z.x - 10, rowY);
    ctx.lineTo(z.x + 10, rowY);
    ctx.moveTo(z.x, rowY - 8);
    ctx.lineTo(z.x, rowY + 8);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(z.x, rowY, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Proyectiles (contorno amarillo exacto + vector de velocidad/dirección cian)
  for (const pr of sim.projectiles) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    if (pr.customHitbox) {
      const hx = pr.x + pr.customHitbox.offsetX;
      const hy = pr.y + pr.customHitbox.offsetY;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      if (pr.customHitbox.shape === 'rect') {
        ctx.fillRect(hx - pr.customHitbox.width / 2, hy - pr.customHitbox.height / 2, pr.customHitbox.width, pr.customHitbox.height);
        ctx.strokeRect(hx - pr.customHitbox.width / 2, hy - pr.customHitbox.height / 2, pr.customHitbox.width, pr.customHitbox.height);
      } else {
        ctx.beginPath();
        ctx.arc(hx, hy, pr.customHitbox.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      const r = pr.isLobbed ? 13 : 9;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const vx = pr.vx ?? 360;
    const vy = pr.vy ?? 0;
    const mag = Math.hypot(vx, vy) || 1;
    const dx = (vx / mag) * 24;
    const dy = (vy / mag) * 24;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pr.x, pr.y);
    ctx.lineTo(pr.x + dx, pr.y + dy);
    ctx.stroke();
  }

  // 6. Soles (dorado) y Monedas (azul cielo)
  for (const s of sim.suns) {
    if (s.collected) continue;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const coin of sim.coins) {
    if (coin.collected) continue;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function renderDebugStatsPanel(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulationState,
  fps: number,
  viewport?: CanvasViewport,
): void {
  const { rows } = getSimGridMetrics(sim);
  let plantCount = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = sim.grid[r]?.[c];
      if (!cell) continue;
      if (cell.outer && cell.outer.hp > 0) plantCount++;
      if (cell.inner && cell.inner.hp > 0) plantCount++;
      if (cell.waterPlatform && cell.waterPlatform.hp > 0) plantCount++;
    }
  }
  let zombieCount = 0;
  for (let i = 0; i < sim.zombies.length; i++) {
    if (!sim.zombies[i].isDead) zombieCount++;
  }

  const vh = viewport?.viewH ?? CANVAS_H;
  const text = `TÉCNICO (F3/F4) | FPS: ${Math.max(0, Math.round(fps))} | Plantas: ${plantCount} | Zombis: ${zombieCount} | Proy: ${sim.projectiles.length} | Motor: ${
    sim.phase === 'paused' ? 'PAUSA' : `${sim.simulationSpeed}x`
  }`;

  ctx.save();
  ctx.font = 'bold 11px "JetBrains Mono", monospace';
  const tw = ctx.measureText(text).width;
  const px = 12;
  const py = Math.max(8, vh - 34);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.84)';
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(px, py, tw + 16, 24, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#a5f3fc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + 8, py + 12.5);
  ctx.restore();
}

export interface CrazyDaveReactionState {
  excited?: number;
  talking?: number;
}

export function drawCrazyDavePortrait(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  time: number,
  reaction?: CrazyDaveReactionState,
): void {
  const s = size * 0.42;
  const excited = Math.max(0, Math.min(1, reaction?.excited ?? 0));
  const talking = Math.max(0, Math.min(1, reaction?.talking ?? 0));
  const bob = Math.sin(time * 2.6) * s * 0.04 + excited * Math.sin(time * 12) * s * 0.03;
  const sway = Math.sin(time * 1.4) * 0.025 + excited * Math.sin(time * 9) * 0.05;
  const blinkPhase = time % 3.4;
  const isBlinking = blinkPhase > 3.22 && blinkPhase < 3.36;

  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(sway);

  // Subtle shoulder breathing scale
  const breathY = 1 + Math.sin(time * 2.6) * 0.025;
  ctx.save();
  ctx.scale(1, breathY);

  // Sculpted broad shoulders + crumpled collared polo & pocket + crooked tie
  ctx.beginPath();
  ctx.moveTo(-s * 0.72, s * 0.96);
  ctx.quadraticCurveTo(-s * 0.72, s * 0.4, -s * 0.32, s * 0.34);
  ctx.lineTo(s * 0.32, s * 0.34);
  ctx.quadraticCurveTo(s * 0.72, s * 0.4, s * 0.72, s * 0.96);
  ctx.closePath();
  ctx.fillStyle = makeLinearShade(ctx, -s * 0.7, s * 0.34, s * 0.7, s * 0.96, '#f1f5f9');
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  // Polo collar flaps & knotted red tie
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, s * 0.34);
  ctx.lineTo(-s * 0.06, s * 0.52);
  ctx.lineTo(-s * 0.32, s * 0.56);
  ctx.closePath();
  ctx.moveTo(s * 0.24, s * 0.34);
  ctx.lineTo(s * 0.06, s * 0.52);
  ctx.lineTo(s * 0.32, s * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-s * 0.08, s * 0.4);
  ctx.lineTo(s * 0.08, s * 0.4);
  ctx.lineTo(s * 0.14, s * 0.86);
  ctx.lineTo(0, s * 0.94);
  ctx.lineTo(-s * 0.14, s * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Animated waving hand when reacting / hovering / tapping
  if (excited > 0.08) {
    ctx.save();
    ctx.translate(s * 0.64, s * 0.54 - excited * s * 0.24);
    ctx.rotate(-0.2 + Math.sin(time * 13) * 0.28 * excited);
    drawShadedCircle(ctx, 0, 0, s * 0.15, '#fed7aa', '#9a3412', 2);
    // Raised thumb
    drawShadedRoundRect(ctx, -s * 0.04, -s * 0.22, s * 0.09, s * 0.15, 4, '#fed7aa', '#9a3412', 1.8);
    ctx.restore();
  }

  // Ears & tousled brown hair tufts
  drawShadedCircle(ctx, -s * 0.46, -s * 0.04, s * 0.12, '#fdba74', '#9a3412', 2);
  drawShadedCircle(ctx, s * 0.46, -s * 0.04, s * 0.12, '#fdba74', '#9a3412', 2);

  // Sculpted cheeks & cranium
  drawShadedCircle(ctx, 0, -s * 0.06, s * 0.45, '#fed7aa', '#9a3412', 2.4);

  // Wild asymmetrical eyes (with natural blink) + animated bushy eyebrows
  if (isBlinking) {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-s * 0.16, -s * 0.15, s * 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.15, -s * 0.15, s * 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    drawArticulatedEyes(ctx, -s * 0.16, s * 0.15, -s * 0.15, s * 0.098, false, true);
  }
  const browLift = excited * s * 0.055 + talking * Math.abs(Math.sin(time * 9)) * s * 0.025;
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, -s * 0.28 - browLift);
  ctx.quadraticCurveTo(-s * 0.16, -s * 0.36 - browLift, -s * 0.04, -s * 0.26 - browLift * 0.6);
  ctx.moveTo(s * 0.04, -s * 0.24 - browLift * 0.6);
  ctx.quadraticCurveTo(s * 0.16, -s * 0.32 - browLift, s * 0.27, -s * 0.25 - browLift);
  ctx.stroke();
  drawShadedCircle(ctx, 0, -s * 0.02, s * 0.11, '#fb923c', '#9a3412', 1.8);

  // Shaggy layered chestnut beard & mustache curls
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, s * 0.06);
  ctx.quadraticCurveTo(-s * 0.5, s * 0.44, -s * 0.16, s * 0.54);
  ctx.quadraticCurveTo(0, s * 0.64, s * 0.16, s * 0.54);
  ctx.quadraticCurveTo(s * 0.5, s * 0.44, s * 0.42, s * 0.06);
  ctx.quadraticCurveTo(0, s * 0.16, -s * 0.42, s * 0.06);
  ctx.closePath();
  ctx.fillStyle = makeLinearShade(ctx, -s * 0.4, s * 0.06, s * 0.4, s * 0.6, '#92400e');
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#451a03';
  ctx.stroke();

  // Expressive animated grin / talking jaw
  const talkOpen = talking * (0.35 + 0.65 * Math.abs(Math.sin(time * 15)));
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, s * 0.14, s * (0.21 + talkOpen * 0.04), 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (talkOpen > 0.25) {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.24, s * 0.11, s * 0.055 * talkOpen, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3D Cylindrical Cooking Saucepan Helmet with wobbling tilt
  const panTilt = -0.18 + Math.sin(time * 2.1) * 0.032 + excited * Math.sin(time * 16) * 0.095;
  ctx.save();
  ctx.translate(-s * 0.04, -s * 0.46 - excited * s * 0.04);
  ctx.rotate(panTilt);
  drawShadedRoundRect(ctx, s * 0.44, -s * 0.2, s * 0.5, s * 0.11, 4, '#475569', '#0f172a', 2);
  ctx.beginPath();
  ctx.moveTo(-s * 0.46, 0);
  ctx.lineTo(-s * 0.48, -s * 0.36);
  ctx.lineTo(s * 0.48, -s * 0.36);
  ctx.lineTo(s * 0.46, 0);
  ctx.closePath();
  ctx.fillStyle = makeLinearShade(ctx, -s * 0.48, -s * 0.2, s * 0.48, -s * 0.2, '#94a3b8');
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#334155';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.49, s * 0.09, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#475569';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.36, s * 0.48, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function renderTitleBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#070b1a');
  sky.addColorStop(0.55, '#1e293b');
  sky.addColorStop(1, '#14532d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const isCompact = width < 760 || height < 520;
  const groundY = height * (isCompact ? 0.67 : 0.62);

  // Distant Moon with Craters, Subtle Halo Rings & Twinkling Stars
  for (let i = 0; i < 56; i++) {
    const h1 = Math.sin(i * 12.9898 + 1.3) * 43758.5453;
    const h2 = Math.sin(i * 78.233 + 5.7) * 43758.5453;
    const sx = (h1 - Math.floor(h1)) * width;
    const sy = (h2 - Math.floor(h2)) * (groundY - 24);
    ctx.fillStyle = `rgba(248,250,252,${0.35 + 0.45 * Math.sin(time * 2 + i)})`;
    ctx.fillRect(sx, sy, i % 4 === 0 ? 2.6 : 1.6, i % 4 === 0 ? 2.6 : 1.6);
  }
  const mx = width * 0.88;
  const my = height * 0.14;
  ctx.fillStyle = 'rgba(254,249,195,0.08)';
  ctx.beginPath();
  ctx.arc(mx, my, 46, 0, Math.PI * 2);
  ctx.fill();
  drawShadedCircle(ctx, mx, my, isCompact ? 20 : 28, '#fef9c3', '#fde68a', 0, false);
  ctx.fillStyle = 'rgba(202,138,4,0.22)';
  ctx.beginPath();
  ctx.arc(mx - 6, my - 5, 5, 0, Math.PI * 2);
  ctx.arc(mx + 8, my + 6, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Layered Suburban House silhouette behind lawn
  const hx0 = width * 0.42;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(hx0 + 28, groundY - 120, 22, 40);
  ctx.beginPath();
  ctx.moveTo(hx0, groundY);
  ctx.lineTo(hx0, groundY - 68);
  ctx.lineTo(hx0 + width * 0.11, groundY - 118);
  ctx.lineTo(hx0 + width * 0.22, groundY - 68);
  ctx.lineTo(hx0 + width * 0.22, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(hx0 - 10, groundY - 70, width * 0.22 + 20, 8);
  ctx.fillStyle = 'rgba(250,204,21,0.52)';
  ctx.fillRect(hx0 + width * 0.045, groundY - 50, 24, 24);
  ctx.fillRect(hx0 + width * 0.145, groundY - 50, 24, 24);
  ctx.fillRect(hx0 + width * 0.098, groundY - 92, 16, 16);

  // Layered Tree Canopy Silhouettes + Hedge + White Picket Fence
  for (let tx = 0; tx <= width; tx += 140) {
    ctx.fillStyle = '#0b3b24';
    ctx.beginPath();
    ctx.arc(tx + 40, groundY - 18, 34, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = '#15803d';
  for (let hx = 0; hx <= width; hx += 36) {
    ctx.beginPath();
    ctx.arc(hx, groundY - 4, 20, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(226,232,240,0.28)';
  ctx.fillRect(0, groundY - 16, width, 4);
  for (let px = 8; px < width; px += 28) {
    ctx.fillRect(px, groundY - 22, 8, 22);
  }

  // Alternating Mowed Suburban Lawn Strips + Swaying Grass Blades
  ctx.fillStyle = '#166534';
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, groundY + 14, width, 28);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, groundY + 66, width, 34);
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.32)';
  ctx.lineWidth = 1.6;
  for (let gx = 18; gx < width; gx += 46) {
    const sway = Math.sin(time * 2.2 + gx * 0.05) * 4;
    ctx.beginPath();
    ctx.moveTo(gx, groundY + 6);
    ctx.quadraticCurveTo(gx + sway, groundY - 6, gx + sway * 1.4, groundY - 12);
    ctx.stroke();
  }

  // LIVE MINI-GAMEPLAY BATTLE STRICTLY IN RIGHT THIRD COLUMN (El Apio Protagonista!)
  const sc = Math.max(0.58, Math.min(1.14, (width * 0.34) / 360));
  const laneY = groundY + (height - groundY) * 0.48;
  const sunX = width * 0.67;
  const pea1X = width * 0.74;
  const celeryX = width * 0.818;
  const zombieStart = width * 0.975;
  const zombieEnd = width * 0.858;

  const cycleLen = 5.4;
  const zProgress = (time % cycleLen) / cycleLen;
  const z1X = zombieStart - (zombieStart - zombieEnd) * zProgress;
  const z2X = zombieStart + 42 * sc - (zombieStart - zombieEnd) * ((time + 2.6) % cycleLen / cycleLen);

  // Peashooter cadence + Celery Stalker rapid melee boxing combo when zombies approach
  const shootPeriod = 1.1;
  const shotPhase1 = (time % shootPeriod) / shootPeriod;
  const p1Attack = shotPhase1 < 0.22 ? 1 - shotPhase1 / 0.22 : 0;

  const frontZDist = Math.min(Math.abs(z1X - celeryX), Math.abs(z2X - celeryX));
  const celeryInRange = frontZDist < 105 * sc;
  const punchCycle = (time * 3.8) % 1;
  const celeryAttack = celeryInRange ? Math.sin(punchCycle * Math.PI) : Math.max(0, Math.sin(time * 1.6) * 0.25);
  const celeryHand = (Math.floor(time * 3.8) % 2) as 0 | 1;

  // Ground contact shadows under defenders & zombies
  drawContactShadow(ctx, sunX, laneY + 18 * sc, 20 * sc, 7 * sc);
  drawContactShadow(ctx, pea1X, laneY + 28 * sc, 20 * sc, 7 * sc);
  drawContactShadow(ctx, celeryX, laneY + 22 * sc, 24 * sc, 8 * sc);

  // Draw Sunflower + Peashooter + Lead Defender El Apio (celerystalker facing right into zombies!)
  drawPlantSprite(ctx, 'sunflower', sunX, laneY - 6 * sc, 1.04 * sc, { time });
  drawPlantSprite(ctx, 'peashooter', pea1X, laneY + 4 * sc, 1.06 * sc, {
    time,
    attackAnim: p1Attack,
  });

  // Celery Stalker mirrored horizontally so its boxing fists punch rightwards into incoming zombies
  ctx.save();
  ctx.translate(celeryX, laneY - 2 * sc);
  ctx.scale(-1, 1);
  drawPlantSprite(ctx, 'celerystalker', 0, 0, 1.16 * sc, {
    time,
    hidden: false,
    attackAnim: celeryAttack,
    punchHand: celeryHand,
  });
  ctx.restore();

  // Melee impact shockwave flash when El Apio strikes an incoming zombie
  if (celeryInRange && celeryAttack > 0.72) {
    ctx.save();
    ctx.strokeStyle = 'rgba(190, 242, 100, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(celeryX + 32 * sc, laneY - 8 * sc, 16 * sc * (1.2 - celeryAttack * 0.4), -0.9, 0.9);
    ctx.stroke();
    ctx.restore();
  }

  // Draw floating mini-suns over Sunflower
  const sunBob = (time % 2.6) / 2.6;
  const orbX = sunX + Math.sin(time * 2.4) * 8 * sc;
  const orbY = laneY - 38 * sc - sunBob * 26 * sc;
  ctx.save();
  ctx.globalAlpha = Math.sin(sunBob * Math.PI);
  drawShadedCircle(ctx, orbX, orbY, 12 * sc, '#fde047', '#ca8a04', 1.6, false);
  ctx.restore();

  // Draw Peashooter projectile + splash impact
  let z1Hit = celeryInRange && celeryAttack > 0.76 && z1X <= z2X;
  let z2Hit = celeryInRange && celeryAttack > 0.76 && z2X < z1X;
  const peaStartX = pea1X + 22 * sc;
  const peaTargetX = Math.min(z1X, z2X);
  if (peaTargetX > peaStartX) {
    const hitWindow = 0.84;
    if (shotPhase1 < hitWindow) {
      const tNorm = shotPhase1 / hitWindow;
      const px = peaStartX + (peaTargetX - peaStartX) * tNorm;
      const py = laneY - 12 * sc;
      ctx.fillStyle = 'rgba(134,239,172,0.34)';
      ctx.beginPath();
      ctx.arc(px - 6 * sc, py, 7 * sc, 0, Math.PI * 2);
      ctx.fill();
      drawShadedCircle(ctx, px, py, 7.5 * sc, '#86efac', '#15803d', 1.8, false);
    } else {
      const burst = (shotPhase1 - hitWindow) / (1 - hitWindow);
      if (Math.abs(peaTargetX - z1X) < 12) z1Hit = true;
      else z2Hit = true;
      for (let b = 0; b < 5; b++) {
        const ang = (b / 5) * Math.PI * 2 + time * 2;
        const bx = peaTargetX + Math.cos(ang) * burst * 20 * sc;
        const by = laneY - 12 * sc + Math.sin(ang) * burst * 20 * sc;
        ctx.fillStyle = `rgba(134,239,172,${1 - burst})`;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Draw zombies sorted cleanly by Y
  const zombiesToDraw = [
    { id: 'conehead' as const, x: z2X, y: laneY - 4 * sc, hit: z2Hit, hasArmor: true, phase: time * 4.5 + 1.2 },
    { id: 'basic' as const, x: z1X, y: laneY + 8 * sc, hit: z1Hit, hasArmor: false, phase: time * 5.2 },
  ].sort((a, b) => a.y - b.y);

  for (const zd of zombiesToDraw) {
    drawContactShadow(ctx, zd.x, zd.y + 24 * sc, 20 * sc, 7 * sc);
    drawZombieSprite(ctx, zd.id, zd.x, zd.y, 1.06 * sc, {
      time,
      walkPhase: zd.phase,
      hasArmor: zd.hasArmor,
      armorRatio: 0.85,
      hitFlash: zd.hit,
    });
  }

  // Ambient glowing firefly motes across the lawn
  for (let i = 0; i < 12; i++) {
    const fx = width * (0.42 + ((i * 0.071 + time * 0.025) % 0.56));
    const fy = groundY - 14 + Math.sin(time * 2.1 + i * 1.7) * 34;
    const pulse = 0.28 + 0.42 * Math.abs(Math.sin(time * 2.8 + i));
    ctx.fillStyle = i % 3 === 0 ? `rgba(190,242,100,${pulse})` : `rgba(167,243,208,${pulse})`;
    ctx.beginPath();
    ctx.arc(fx, fy, i % 3 === 0 ? 2.8 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
}
