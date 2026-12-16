import { CELL_H, GRID_ORIGIN_Y, ROWS } from './rules';
import {
  drawFlameTongue,
  drawPointedPetal,
  drawRibbedFruitBody,
  drawRivetedPlate,
  drawShadedCircle,
  drawShadedRoundRect,
  makeLinearShade,
} from './renderTypes';
import { getWorldTheme } from './renderWorlds';
import type { GameSimulationState } from './types';

// ==========================================
// 1. 38 UNIQUE LEFT-SIDE BASES / HOUSES
// ==========================================
export function drawWorldBaseHouse(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulationState,
): void {
  const wId = sim.worldId;
  const th = getWorldTheme(wId);
  const topY = GRID_ORIGIN_Y - 12;
  const botY = GRID_ORIGIN_Y + ROWS * CELL_H + 10;
  const houseH = botY - topY;
  const doorMidY = GRID_ORIGIN_Y + 2 * CELL_H + CELL_H * 0.5;

  ctx.save();
  // Ambient base shadow
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.fillRect(0, topY + 14, 150, houseH - 6);

  // Porch threshold steps (styled by theme)
  drawShadedRoundRect(ctx, 118, doorMidY - 56, 44, 112, 4, th.patioLine, '#0f172a', 1.8, false);
  drawShadedRoundRect(ctx, 134, doorMidY - 48, 16, 96, 2, th.patioBg, '#0f172a', 1.4, false);

  // Pick bespoke base geometry by worldId (zero generic fallback!)
  switch (wId) {
    case 'ancient_egypt': {
      // Sandstone Temple Pylon + Scarab Frieze
      drawShadedRoundRect(ctx, 0, topY, 126, houseH, 3, '#e6c280', '#78350f', 2.4);
      for (let y = topY + 28; y < botY - 20; y += 30) {
        ctx.strokeStyle = 'rgba(146,64,14,0.35)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(124, y);
        ctx.stroke();
      }
      drawShadedRoundRect(ctx, 0, topY - 42, 144, 46, 4, '#eab308', '#854d0e', 2.4);
      for (let x = 14; x < 130; x += 24) {
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(x, topY - 34, 12, 26);
      }
      drawShadedCircle(ctx, 72, topY - 20, 14, '#fde047', '#92400e', 2);
      // Lotus columns & gilded doorway
      drawShadedRoundRect(ctx, 94, doorMidY - 48, 34, 96, 4, '#0369a1', '#78350f', 2.4);
      drawShadedCircle(ctx, 116, doorMidY, 5, '#facc15', '#78350f', 1.2);
      break;
    }

    case 'pirate_seas': {
      // Wooden Galleon Stern Cabin + Brass Portholes & Ship Wheel
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 6, '#92400e', '#451a03', 2.4);
      for (let y = topY + 22; y < botY - 12; y += 22) {
        ctx.strokeStyle = '#451a03';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(126, y);
        ctx.stroke();
      }
      // Curved galleon poop-deck rail + flag mast
      drawShadedRoundRect(ctx, 0, topY - 36, 142, 38, 6, '#78350f', '#451a03', 2.4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(28, topY - 82, 6, 46);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(34, topY - 80, 44, 24);
      drawShadedCircle(ctx, 56, topY - 68, 6, '#f8fafc', '#0f172a', 1);
      // Brass portholes
      for (const wy of [topY + 110, botY - 110]) {
        drawShadedCircle(ctx, 62, wy, 26, '#d97706', '#78350f', 2.4);
        drawShadedCircle(ctx, 62, wy, 18, '#38bdf8', '#0f172a', 2);
      }
      drawShadedRoundRect(ctx, 94, doorMidY - 46, 34, 92, 6, '#451a03', '#1c1917', 2.4);
      drawShadedCircle(ctx, 114, doorMidY, 10, '#f59e0b', '#78350f', 1.6);
      break;
    }

    case 'wild_west': {
      // Wooden Saloon & Train Depot with Batwing Doors
      drawShadedRoundRect(ctx, 0, topY, 126, houseH, 2, '#b45309', '#451a03', 2.4);
      drawShadedRoundRect(ctx, 0, topY - 56, 138, 56, 4, '#78350f', '#451a03', 2.4);
      drawRivetedPlate(ctx, 22, topY - 44, 94, 28, 4, '#fde68a', '#78350f', 1.8);
      drawShadedCircle(ctx, 68, topY - 30, 8, '#eab308', '#78350f', 1.4);
      // Swing saloon doors
      drawShadedRoundRect(ctx, 94, doorMidY - 40, 32, 36, 4, '#d97706', '#451a03', 2);
      drawShadedRoundRect(ctx, 94, doorMidY + 4, 32, 36, 4, '#d97706', '#451a03', 2);
      break;
    }

    case 'far_future':
    case 'galactic_space': {
      // Sleek Orbital / Alien Metallic Command Bay
      const isAlien = wId === 'galactic_space';
      const hull = isAlien ? '#312e81' : '#f1f5f9';
      const trim = isAlien ? '#4ade80' : '#00f5d4';
      drawShadedRoundRect(ctx, 0, topY, 126, houseH, 10, hull, '#0f172a', 2.4);
      for (let y = topY + 24; y < botY - 40; y += 72) {
        drawRivetedPlate(ctx, 10, y, 102, 56, 8, isAlien ? '#1e1b4b' : '#cbd5e1', '#0f172a', 1.6, trim);
      }
      // Curved space dome roof + energy spire
      ctx.fillStyle = isAlien ? '#4c1d95' : '#0e7490';
      ctx.beginPath();
      ctx.arc(62, topY, 64, Math.PI, 0);
      ctx.fill();
      drawShadedRoundRect(ctx, 94, doorMidY - 48, 34, 96, 12, '#0f172a', trim, 2.4);
      drawShadedCircle(ctx, 111, doorMidY, 12, trim, '#0f172a', 1.5);
      break;
    }

    case 'moon_base_z': {
      // White & Orange Pressurized Lunar Habitat Module with Struts & Dish Antenna
      drawShadedRoundRect(ctx, 8, topY + 8, 118, houseH - 16, 18, '#f8fafc', '#334155', 2.4);
      drawShadedRoundRect(ctx, 8, topY + 34, 118, 22, 4, '#f97316', '#7c2d12', 1.8);
      drawShadedRoundRect(ctx, 8, botY - 58, 118, 22, 4, '#f97316', '#7c2d12', 1.8);
      // Parabolic dish on roof
      drawShadedRoundRect(ctx, 48, topY - 42, 8, 48, 2, '#94a3b8', '#1e293b', 1.6);
      drawShadedCircle(ctx, 64, topY - 50, 20, '#e2e8f0', '#334155', 2);
      // Pressurized airlock hatch
      drawShadedCircle(ctx, 92, doorMidY, 34, '#cbd5e1', '#1e293b', 2.4);
      drawShadedCircle(ctx, 92, doorMidY, 18, '#38bdf8', '#0c4a6e', 2);
      break;
    }

    case 'dark_ages':
    case 'medieval_kingdom': {
      // Stone Fortress / Castle Gatehouse with Portcullis & Torches
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 2, '#64748b', '#1e293b', 2.4);
      // Battlements along top
      for (let bx = 4; bx < 130; bx += 28) {
        drawShadedRoundRect(ctx, bx, topY - 36, 18, 36, 2, '#475569', '#0f172a', 2);
      }
      // Raised portcullis iron gate
      drawShadedRoundRect(ctx, 86, doorMidY - 54, 42, 108, 14, '#0f172a', '#1e293b', 2.4);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.6;
      for (let gx = 94; gx <= 122; gx += 9) {
        ctx.beginPath();
        ctx.moveTo(gx, doorMidY - 48);
        ctx.lineTo(gx, doorMidY - 8);
        ctx.stroke();
      }
      // Flaming wall torches & royal banners
      drawFlameTongue(ctx, 130, doorMidY - 68, 9, 18, '#f97316', '#fde047', '#9a3412');
      drawFlameTongue(ctx, 130, doorMidY + 68, 9, 18, '#f97316', '#fde047', '#9a3412');
      if (wId === 'medieval_kingdom') {
        drawShadedRoundRect(ctx, 24, topY + 26, 40, 86, 4, '#dc2626', '#7f1d1d', 2);
        drawShadedCircle(ctx, 44, topY + 68, 10, '#facc15', '#854d0e', 1.4);
      }
      break;
    }

    case 'big_wave_beach': {
      // Tropical Tiki Hut with Thatched Roof & Bamboo Stilts
      drawShadedRoundRect(ctx, 12, topY + 20, 112, houseH - 30, 8, '#a16207', '#451a03', 2.4);
      // Bamboo vertical stilts
      for (const bx of [18, 56, 98]) {
        drawShadedRoundRect(ctx, bx, topY + 20, 10, houseH - 20, 4, '#eab308', '#78350f', 1.6);
      }
      // Thatched palm-frond roof
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.moveTo(0, topY - 46);
      ctx.lineTo(148, topY + 22);
      ctx.lineTo(0, topY + 28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      // Leaning surfboard beside doorway
      ctx.save();
      ctx.translate(124, doorMidY + 70);
      ctx.rotate(-0.18);
      drawShadedRoundRect(ctx, -10, -44, 20, 88, 10, '#38bdf8', '#0369a1', 2);
      ctx.restore();
      drawShadedRoundRect(ctx, 90, doorMidY - 44, 34, 88, 6, '#78350f', '#451a03', 2);
      break;
    }

    case 'frostbite_caves': {
      // Reinforced Ice Igloo Dome + Fur Doorway
      drawShadedRoundRect(ctx, 0, topY + 12, 128, houseH - 18, 36, '#bae6fd', '#0284c7', 2.4);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      for (let y = topY + 46; y < botY - 24; y += 36) {
        ctx.beginPath();
        ctx.moveTo(8, y);
        ctx.lineTo(122, y);
        ctx.stroke();
      }
      drawShadedRoundRect(ctx, 88, doorMidY - 46, 42, 92, 18, '#78350f', '#451a03', 2.4);
      drawShadedCircle(ctx, 108, doorMidY, 14, '#fb923c', '#7c2d12', 1.4);
      break;
    }

    case 'lost_city': {
      // Stepped Mayan Golden Pyramid Gate + Vines
      drawShadedRoundRect(ctx, 0, topY, 118, houseH, 4, '#ca8a04', '#713f12', 2.4);
      drawShadedRoundRect(ctx, 14, topY + 24, 116, houseH - 48, 4, '#eab308', '#78350f', 2.2);
      drawShadedRoundRect(ctx, 90, doorMidY - 48, 38, 96, 4, '#1c1917', '#78350f', 2.4);
      drawShadedCircle(ctx, 109, doorMidY - 58, 12, '#22c55e', '#14532d', 1.6);
      break;
    }

    case 'neon_mixtape_tour': {
      // 80s Concert Stage Booth with Giant Speakers
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 6, '#1e1b4b', '#f72585', 2.6);
      for (const sy of [topY + 80, botY - 90]) {
        drawShadedRoundRect(ctx, 22, sy - 38, 76, 76, 8, '#0f172a', '#00f5d4', 2);
        drawShadedCircle(ctx, 60, sy, 24, '#312e81', '#f72585', 2);
      }
      drawShadedRoundRect(ctx, 96, doorMidY - 48, 34, 96, 4, '#f72585', '#00f5d4', 2.4);
      break;
    }

    case 'jurassic_marsh': {
      // Prehistoric Bone Cave with Mammoth Tusks & Campfire
      drawShadedRoundRect(ctx, 0, topY, 126, houseH, 24, '#57534e', '#1c1917', 2.6);
      drawPointedPetal(ctx, 110, topY + 46, 0.5, 62, 14, '#fafaf9', '#57534e', '#ffffff', 2);
      drawPointedPetal(ctx, 110, botY - 46, 2.6, 62, 14, '#fafaf9', '#57534e', '#ffffff', 2);
      drawShadedRoundRect(ctx, 88, doorMidY - 46, 38, 92, 16, '#1c1917', '#44403c', 2);
      drawFlameTongue(ctx, 134, doorMidY + 62, 11, 22, '#f97316', '#fde047', '#9a3412');
      break;
    }

    case 'kung_fu_world':
    case 'heian_era':
    case 'lunar_rainbow_market':
    case 'spring_festival': {
      // Distinct Pagoda / Shogunate Torii / Rainbow Bazaar Stall / Imperial Archway
      const wall =
        wId === 'heian_era'
          ? '#5c3415'
          : wId === 'lunar_rainbow_market'
          ? '#4c1d95'
          : wId === 'spring_festival'
          ? '#9f1239'
          : '#b91c1c';
      const roof =
        wId === 'kung_fu_world'
          ? '#0f766e'
          : wId === 'lunar_rainbow_market'
          ? '#ec4899'
          : wId === 'heian_era'
          ? '#9a3412'
          : '#d97706';
      drawShadedRoundRect(ctx, 0, topY, 126, houseH, 4, wall, '#450a0a', 2.4);
      if (wId === 'heian_era') {
        // Samurai wooden shutters + sakura branch accents
        for (const sy of [topY + 80, botY - 120]) {
          drawShadedRoundRect(ctx, 22, sy, 58, 50, 4, '#fef3c7', '#451a03', 1.8);
          drawShadedCircle(ctx, 24, sy - 6, 7, '#fbcfe8', '#db2777', 1.2);
          drawShadedCircle(ctx, 78, sy - 4, 6, '#fbcfe8', '#db2777', 1.2);
        }
      } else if (wId === 'lunar_rainbow_market') {
        // Rainbow silk market awning stripes
        const bands = ['#f43f5e', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7'];
        for (let bi = 0; bi < bands.length; bi++) {
          ctx.fillStyle = bands[bi];
          ctx.fillRect(10 + bi * 22, topY + 26, 20, 44);
        }
      } else if (wId === 'kung_fu_world') {
        // Jade gong emblem & bamboo pillars
        drawShadedRoundRect(ctx, 14, topY + 14, 10, houseH - 28, 4, '#16a34a', '#052e16', 1.6);
        drawShadedCircle(ctx, 64, topY + 110, 24, '#facc15', '#854d0e', 2.2);
      } else {
        // Imperial Spring Festival gold medallions
        drawShadedCircle(ctx, 56, topY + 95, 22, '#facc15', '#854d0e', 2.2);
        drawShadedCircle(ctx, 56, botY - 115, 22, '#facc15', '#854d0e', 2.2);
      }
      ctx.fillStyle = makeLinearShade(ctx, 0, topY - 56, 152, topY + 10, roof);
      ctx.beginPath();
      ctx.moveTo(0, topY - 64);
      ctx.quadraticCurveTo(84, topY - 36, 156, topY - 8);
      ctx.quadraticCurveTo(136, topY + 14, 114, topY + 12);
      ctx.lineTo(0, topY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      const lCol = wId === 'lunar_rainbow_market' ? '#38bdf8' : wId === 'heian_era' ? '#f472b6' : '#ef4444';
      drawRibbedFruitBody(ctx, 128, doorMidY - 54, 12, 16, lCol, '#450a0a', 3);
      drawRibbedFruitBody(ctx, 128, doorMidY + 54, 12, 16, lCol, '#450a0a', 3);
      drawShadedRoundRect(ctx, 92, doorMidY - 46, 36, 92, 6, '#facc15', '#78350f', 2.2);
      break;
    }

    case 'sky_city': {
      // Airship Gondola Cabin + Overhead Balloon Envelope
      drawShadedRoundRect(ctx, 0, topY - 76, 140, 70, 32, '#e2e8f0', '#475569', 2.4);
      drawShadedRoundRect(ctx, 0, topY - 52, 140, 18, 4, '#ef4444', '#7f1d1d', 1.6);
      drawShadedRoundRect(ctx, 6, topY + 8, 122, houseH - 16, 14, '#78350f', '#451a03', 2.4);
      drawShadedCircle(ctx, 64, topY + 95, 22, '#38bdf8', '#1e293b', 2);
      drawShadedRoundRect(ctx, 94, doorMidY - 44, 34, 88, 8, '#94a3b8', '#1e293b', 2.2);
      break;
    }

    case 'underwater_world':
    case 'abyssal_subaquatic': {
      // Steel & Glass Submarine Dome / Abyssal Capsule with Yellow/Cyan Lights
      const isAb = wId === 'abyssal_subaquatic';
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 28, isAb ? '#0f172a' : '#475569', '#020617', 2.6);
      for (const wy of [topY + 90, botY - 90]) {
        drawShadedCircle(ctx, 62, wy, 26, '#94a3b8', '#1e293b', 2.4);
        drawShadedCircle(ctx, 62, wy, 18, isAb ? '#2dd4bf' : '#fde047', '#0f172a', 2);
      }
      drawShadedCircle(ctx, 96, doorMidY, 32, '#334155', '#0f172a', 2.4);
      drawShadedCircle(ctx, 96, doorMidY, 16, isAb ? '#2dd4bf' : '#facc15', '#0f172a', 1.8);
      break;
    }

    case 'renaissance_age': {
      // Cream Marble Villa with Terracotta Dome & Arches
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 4, '#f5ebd6', '#78350f', 2.4);
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(64, topY, 64, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      drawShadedRoundRect(ctx, 92, doorMidY - 48, 36, 96, 18, '#78350f', '#451a03', 2.4);
      break;
    }

    case 'steam_age':
    case 'halloween_fan_world': {
      // Copper/Brass Clockwork Factory or Brick Steel Foundry
      const isSteam = wId === 'steam_age';
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 4, isSteam ? '#9a3412' : '#7f1d1d', '#1c1917', 2.4);
      drawShadedRoundRect(ctx, 32, topY - 82, 22, 82, 4, '#475569', '#0f172a', 2);
      drawShadedRoundRect(ctx, 76, topY - 68, 18, 68, 4, '#78350f', '#1c1917', 2);
      drawShadedCircle(ctx, 64, topY + 95, 28, '#d97706', '#451a03', 2.4);
      drawShadedRoundRect(ctx, 92, doorMidY - 46, 36, 92, 6, '#334155', '#0f172a', 2.4);
      drawShadedCircle(ctx, 110, doorMidY, 12, '#f97316', '#7c2d12', 1.6);
      break;
    }

    case 'fairy_forest': {
      // Giant Luminous Ancient Treehouse
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 16, '#5c3415', '#291507', 2.6);
      drawShadedCircle(ctx, 64, topY - 18, 68, '#15803d', '#052e16', 2.4);
      drawShadedRoundRect(ctx, 88, doorMidY - 48, 38, 96, 18, '#78350f', '#1c1917', 2.4);
      drawShadedCircle(ctx, 132, doorMidY - 56, 8, '#a7f3d0', '#065f46', 1.4);
      drawShadedCircle(ctx, 132, doorMidY + 56, 8, '#a7f3d0', '#065f46', 1.4);
      break;
    }

    case 'caliginous_carnival':
    case 'anniversary_carnival':
    case 'circus_world': {
      // Dark Vintage Booth / Pastel Party Cake Pavilion / Red-White Big Top
      const stripeA =
        wId === 'caliginous_carnival' ? '#4c1d95' : wId === 'anniversary_carnival' ? '#ec4899' : '#dc2626';
      const stripeB =
        wId === 'caliginous_carnival' ? '#0f172a' : wId === 'anniversary_carnival' ? '#fef08a' : '#f8fafc';
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 6, stripeA, '#0f172a', 2.4);
      for (let sy = topY + 24; sy < botY - 24; sy += 48) {
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, sy, 126, 22);
      }
      ctx.fillStyle = stripeA;
      ctx.beginPath();
      ctx.moveTo(0, topY);
      ctx.lineTo(64, topY - 66);
      ctx.lineTo(138, topY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      drawShadedRoundRect(ctx, 92, doorMidY - 46, 36, 92, 8, '#7f1d1d', '#fde047', 2.2);
      break;
    }

    case 'secret_realms': {
      // Blue Runic Library & Portal Arch
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 6, '#1e3a8a', '#0f172a', 2.4);
      drawShadedCircle(ctx, 94, doorMidY, 44, '#7209b7', '#e0aaff', 2.6);
      drawShadedCircle(ctx, 94, doorMidY, 24, '#38bdf8', '#c084fc', 2);
      break;
    }

    case 'holiday_mashup': {
      // Snow-Dusted Christmas Log Cabin + Multicolored Lights
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 4, '#78350f', '#451a03', 2.4);
      drawShadedRoundRect(ctx, 0, topY - 50, 142, 54, 6, '#f8fafc', '#94a3b8', 2.4);
      for (let lx = 14; lx < 134; lx += 18) {
        drawShadedCircle(ctx, lx, topY + 6, 4.5, lx % 36 === 14 ? '#ef4444' : '#22c55e', '#0f172a', 1);
      }
      drawShadedRoundRect(ctx, 94, doorMidY - 46, 34, 92, 4, '#dc2626', '#7f1d1d', 2.2);
      break;
    }

    case 'haunting_halloween': {
      // Crooked Haunted Victorian Manor
      ctx.save();
      ctx.transform(1, -0.04, 0.03, 1, 0, 0);
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 4, '#27272a', '#09090b', 2.6);
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.moveTo(0, topY - 72);
      ctx.lineTo(140, topY + 8);
      ctx.lineTo(0, topY + 14);
      ctx.closePath();
      ctx.fill();
      drawShadedRoundRect(ctx, 92, doorMidY - 46, 36, 92, 12, '#18181b', '#f97316', 2.4);
      ctx.restore();
      drawRibbedFruitBody(ctx, 134, doorMidY + 64, 14, 12, '#f97316', '#7c2d12', 3);
      break;
    }

    case 'childrens_playpark': {
      // Colorful Painted Treehouse Fort
      drawShadedRoundRect(ctx, 0, topY, 126, houseH, 8, '#eab308', '#854d0e', 2.4);
      drawShadedRoundRect(ctx, 0, topY - 44, 140, 48, 8, '#3b82f6', '#1e3a8a', 2.4);
      drawShadedRoundRect(ctx, 94, doorMidY - 44, 34, 88, 6, '#ec4899', '#831843', 2.2);
      break;
    }

    case 'parkour_party':
    case 'modern_expanded': {
      // Graffiti Rooftop Stairwell or Sleek Modern Glass Lobby
      const isGlass = wId === 'modern_expanded';
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 4, isGlass ? '#38bdf8' : '#475569', '#0f172a', 2.4);
      if (!isGlass) {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(14, topY + 60, 74, 24);
        ctx.fillStyle = '#00f5d4';
        ctx.fillRect(24, botY - 120, 68, 22);
      } else {
        drawShadedRoundRect(ctx, 18, topY + 46, 62, 110, 4, '#bae6fd', '#0284c7', 1.8);
        drawShadedRoundRect(ctx, 18, botY - 156, 62, 110, 4, '#bae6fd', '#0284c7', 1.8);
      }
      drawShadedRoundRect(ctx, 92, doorMidY - 48, 36, 96, 4, isGlass ? '#e0f2fe' : '#facc15', '#0f172a', 2.2);
      break;
    }

    case 'snow_seek_spring': {
      // Glass Greenhouse with Snow Roof & Blooming Flowers
      drawShadedRoundRect(ctx, 0, topY, 128, houseH, 6, '#bae6fd', '#334155', 2.4);
      drawShadedRoundRect(ctx, 0, topY - 40, 142, 44, 12, '#f8fafc', '#94a3b8', 2.4);
      drawShadedCircle(ctx, 56, topY + 110, 16, '#f472b6', '#be185d', 1.6);
      drawShadedRoundRect(ctx, 94, doorMidY - 46, 34, 92, 6, '#4ade80', '#14532d', 2.2);
      break;
    }

    case 'parallel_universe_41': {
      // Shattered Classic White/Red House Floating in Glitch Chunks!
      for (const [cy, dx] of [[topY + 10, 0], [topY + 150, -10], [topY + 290, 8], [topY + 420, -6]] as const) {
        ctx.strokeStyle = '#00f5d4';
        ctx.lineWidth = 3;
        ctx.strokeRect(dx - 2, cy - 2, 122, 118);
        drawShadedRoundRect(ctx, dx + 2, cy + 2, 116, 112, 4, '#f1f5f9', '#f43f5e', 2.2);
      }
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(8, topY - 62);
      ctx.lineTo(140, topY - 8);
      ctx.lineTo(14, topY - 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      drawShadedRoundRect(ctx, 92, doorMidY - 44, 34, 88, 4, '#7c2d12', '#00f5d4', 2.2);
      break;
    }

    case 'parallel_universe_42': {
      // Floating Violet/Cyan Crystal Spire Citadel
      drawShadedRoundRect(ctx, 0, topY, 126, houseH, 8, '#312e81', '#38bdf8', 2.4);
      drawPointedPetal(ctx, 64, topY + 20, 0, 90, 32, '#c084fc', '#4c1d95', '#e0f2fe', 2);
      drawShadedRoundRect(ctx, 92, doorMidY - 46, 34, 92, 8, '#22d3ee', '#1e1b4b', 2.2);
      break;
    }

    case 'desert_world': {
      // Sun-Baked Adobe Fort with Canvas Tarp
      drawShadedRoundRect(ctx, 0, topY, 126, houseH, 4, '#d97706', '#78350f', 2.4);
      drawShadedRoundRect(ctx, 0, topY - 26, 144, 30, 4, '#fef3c7', '#92400e', 2.2);
      drawShadedRoundRect(ctx, 94, doorMidY - 46, 34, 92, 8, '#78350f', '#451a03', 2.2);
      break;
    }

    case 'modern_day':
    default: {
      // Classic Suburban White House with Red Shingle Roof & Mailbox
      drawShadedRoundRect(ctx, 0, topY, 126, houseH, 2, '#f8fafc', '#64748b', 2.4);
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(0, topY - 64);
      ctx.lineTo(148, topY + 6);
      ctx.lineTo(0, topY + 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      for (const wy of [topY + 95, botY - 125]) {
        drawShadedRoundRect(ctx, 34, wy, 56, 56, 4, '#bae6fd', '#1e293b', 2);
      }
      drawShadedRoundRect(ctx, 94, doorMidY - 46, 34, 92, 4, '#78350f', '#451a03', 2.4);
      drawShadedCircle(ctx, 118, doorMidY, 4, '#facc15', '#78350f', 1.2);
      break;
    }
  }

  ctx.restore();
}

// ==========================================
// 2. 38 UNIQUE LAST-LINE DEFENSES ("PODADORAS")
// ==========================================
export function drawWorldMowerGraphic(
  ctx: CanvasRenderingContext2D,
  worldId: string,
  ax: number,
  ay: number,
): void {
  const TWO_PI = Math.PI * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.beginPath();
  ctx.ellipse(ax, ay + 20, 28, 8, 0, 0, TWO_PI);
  ctx.fill();

  switch (worldId) {
    case 'ancient_egypt': {
      // Golden Chariot
      drawShadedRoundRect(ctx, ax - 20, ay - 14, 38, 22, 6, '#facc15', '#854d0e', 2);
      drawShadedCircle(ctx, ax - 4, ay + 12, 11, '#d97706', '#78350f', 2);
      drawPointedPetal(ctx, ax + 18, ay - 4, Math.PI / 2, 16, 4, '#fef08a', '#854d0e', '#ffffff', 1.2);
      break;
    }
    case 'pirate_seas': {
      // Iron Pirate Cannon on Wooden Carriage
      drawShadedRoundRect(ctx, ax - 20, ay + 2, 40, 12, 3, '#78350f', '#451a03', 2);
      drawShadedRoundRect(ctx, ax - 18, ay - 14, 42, 16, 6, '#334155', '#0f172a', 2.2);
      drawShadedCircle(ctx, ax - 10, ay + 13, 8, '#92400e', '#451a03', 1.8);
      drawShadedCircle(ctx, ax + 12, ay + 13, 8, '#92400e', '#451a03', 1.8);
      break;
    }
    case 'wild_west':
    case 'desert_world': {
      // Mine Barrel Cart or Armored Dune Buggy
      const col = worldId === 'wild_west' ? '#92400e' : '#d97706';
      drawShadedRoundRect(ctx, ax - 22, ay - 12, 44, 22, 5, col, '#451a03', 2);
      drawShadedCircle(ctx, ax - 13, ay + 12, 9, '#475569', '#0f172a', 1.8);
      drawShadedCircle(ctx, ax + 13, ay + 12, 9, '#475569', '#0f172a', 1.8);
      break;
    }
    case 'far_future':
    case 'galactic_space':
    case 'parallel_universe_42': {
      // Hovering Laser Drone / Alien Blaster / Energy Prism
      const glow = worldId === 'galactic_space' ? '#4ade80' : worldId === 'parallel_universe_42' ? '#e879f9' : '#00f5d4';
      drawShadedRoundRect(ctx, ax - 22, ay - 10, 44, 18, 9, '#334155', glow, 2.2);
      drawShadedCircle(ctx, ax + 12, ay - 1, 7, glow, '#0f172a', 1.5);
      break;
    }
    case 'dark_ages': {
      // Medieval Battering Ram
      drawShadedRoundRect(ctx, ax - 22, ay - 6, 44, 14, 3, '#78350f', '#451a03', 2);
      drawShadedRoundRect(ctx, ax - 12, ay - 16, 36, 12, 4, '#94a3b8', '#1e293b', 2);
      drawShadedCircle(ctx, ax - 13, ay + 12, 8, '#451a03', '#1c1917', 1.8);
      drawShadedCircle(ctx, ax + 13, ay + 12, 8, '#451a03', '#1c1917', 1.8);
      break;
    }
    case 'medieval_kingdom': {
      // Wooden Siege Catapult
      drawShadedRoundRect(ctx, ax - 22, ay + 2, 44, 12, 3, '#78350f', '#451a03', 2);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ax - 12, ay + 4);
      ctx.lineTo(ax + 12, ay - 18);
      ctx.stroke();
      drawShadedCircle(ctx, ax + 14, ay - 18, 8, '#64748b', '#0f172a', 1.8);
      drawShadedCircle(ctx, ax - 13, ay + 13, 8, '#451a03', '#1c1917', 1.8);
      drawShadedCircle(ctx, ax + 13, ay + 13, 8, '#451a03', '#1c1917', 1.8);
      break;
    }
    case 'big_wave_beach': {
      // Motorized Surfboard
      drawShadedRoundRect(ctx, ax - 26, ay, 52, 12, 6, '#38bdf8', '#0369a1', 2);
      drawShadedRoundRect(ctx, ax - 14, ay - 12, 18, 12, 3, '#ef4444', '#7f1d1d', 1.6);
      break;
    }
    case 'frostbite_caves':
    case 'holiday_mashup':
    case 'snow_seek_spring': {
      // Spiked Ice Sled / Toy Sleigh / Floral Sled
      const sledCol = worldId === 'holiday_mashup' ? '#dc2626' : worldId === 'snow_seek_spring' ? '#22c55e' : '#38bdf8';
      drawShadedRoundRect(ctx, ax - 22, ay - 10, 40, 18, 5, sledCol, '#0f172a', 2);
      drawShadedRoundRect(ctx, ax - 24, ay + 10, 48, 5, 2, '#f8fafc', '#475569', 1.4);
      break;
    }
    case 'lost_city':
    case 'jurassic_marsh': {
      // Rolling Mayan Stone Idol or Volcanic Boulder
      const isVolc = worldId === 'jurassic_marsh';
      drawShadedCircle(ctx, ax, ay, 20, isVolc ? '#57534e' : '#ca8a04', isVolc ? '#f97316' : '#713f12', 2.4);
      drawShadedCircle(ctx, ax + 6, ay - 4, 5, isVolc ? '#f97316' : '#22c55e', '#1c1917', 1.2);
      break;
    }
    case 'neon_mixtape_tour':
    case 'parkour_party': {
      // Neon Boombox Roller-Skate / Parkour Skateboard
      drawShadedRoundRect(ctx, ax - 20, ay - 14, 40, 20, 4, worldId === 'parkour_party' ? '#06d6a0' : '#3a0ca3', '#00f5d4', 2.2);
      drawShadedCircle(ctx, ax - 12, ay + 12, 8, '#f72585', '#0f172a', 1.6);
      drawShadedCircle(ctx, ax + 12, ay + 12, 8, '#00f5d4', '#0f172a', 1.6);
      break;
    }
    case 'kung_fu_world': {
      // Bamboo Spinning Cart
      drawShadedRoundRect(ctx, ax - 20, ay - 8, 40, 16, 5, '#16a34a', '#052e16', 2);
      drawPointedPetal(ctx, ax, ay - 10, Math.PI / 2, 22, 5, '#fde047', '#854d0e', '#ffffff', 1.4);
      drawShadedCircle(ctx, ax - 12, ay + 12, 7, '#78350f', '#451a03', 1.6);
      drawShadedCircle(ctx, ax + 12, ay + 12, 7, '#78350f', '#451a03', 1.6);
      break;
    }
    case 'sky_city': {
      // Flying Brass Propeller Drone
      drawShadedRoundRect(ctx, ax - 20, ay - 8, 40, 16, 8, '#e2e8f0', '#334155', 2);
      drawShadedRoundRect(ctx, ax - 18, ay - 18, 36, 5, 2, '#facc15', '#854d0e', 1.4);
      break;
    }
    case 'heian_era':
    case 'renaissance_age': {
      // Japanese War Cart / Da Vinci Wooden Gear-Car
      const col = worldId === 'heian_era' ? '#b91c1c' : '#d97706';
      drawShadedRoundRect(ctx, ax - 20, ay - 14, 40, 22, 4, col, '#451a03', 2);
      drawShadedCircle(ctx, ax - 13, ay + 12, 9, '#78350f', '#1c1917', 1.8);
      drawShadedCircle(ctx, ax + 13, ay + 12, 9, '#78350f', '#1c1917', 1.8);
      break;
    }
    case 'lunar_rainbow_market':
    case 'spring_festival': {
      // Mini Mechanical Dragon / Rolling Crimson Drum
      const isDragon = worldId === 'lunar_rainbow_market';
      drawRibbedFruitBody(ctx, ax, ay, 20, 16, isDragon ? '#ec4899' : '#dc2626', '#7f1d1d', 4);
      drawShadedCircle(ctx, ax + 10, ay - 4, 6, '#facc15', '#854d0e', 1.4);
      break;
    }
    case 'childrens_playpark': {
      // Colorful Tricycle
      drawShadedRoundRect(ctx, ax - 18, ay - 10, 34, 14, 5, '#3b82f6', '#1e3a8a', 2);
      drawShadedCircle(ctx, ax - 14, ay + 12, 8, '#ec4899', '#831843', 1.6);
      drawShadedCircle(ctx, ax + 13, ay + 10, 11, '#facc15', '#854d0e', 1.8);
      break;
    }
    case 'moon_base_z': {
      // Lunar Drill Rover
      drawShadedRoundRect(ctx, ax - 20, ay - 12, 36, 20, 5, '#f8fafc', '#334155', 2);
      drawPointedPetal(ctx, ax + 16, ay - 2, Math.PI / 2, 16, 6, '#f97316', '#7c2d12', '#fde047', 1.4);
      drawShadedCircle(ctx, ax - 12, ay + 12, 8, '#1e293b', '#0f172a', 1.5);
      drawShadedCircle(ctx, ax + 8, ay + 12, 8, '#1e293b', '#0f172a', 1.5);
      break;
    }
    case 'modern_expanded': {
      // Sleek White & Cyan Delivery Robot
      drawShadedRoundRect(ctx, ax - 20, ay - 14, 40, 22, 8, '#f8fafc', '#0284c7', 2);
      drawShadedCircle(ctx, ax + 10, ay - 4, 5, '#38bdf8', '#0f172a', 1.2);
      drawShadedCircle(ctx, ax - 12, ay + 12, 7, '#0f172a', '#38bdf8', 1.4);
      drawShadedCircle(ctx, ax + 12, ay + 12, 7, '#0f172a', '#38bdf8', 1.4);
      break;
    }
    case 'underwater_world':
    case 'abyssal_subaquatic': {
      // Mini Torpedo / Bioluminescent Mini Sub
      const subCol = worldId === 'abyssal_subaquatic' ? '#2dd4bf' : '#facc15';
      drawShadedRoundRect(ctx, ax - 24, ay - 9, 48, 18, 9, subCol, '#0f172a', 2);
      drawShadedCircle(ctx, ax + 12, ay, 5, '#38bdf8', '#0f172a', 1.2);
      break;
    }
    case 'haunting_halloween': {
      // Glowing Rolling Jack-o'-Lantern
      drawRibbedFruitBody(ctx, ax, ay, 20, 18, '#f97316', '#7c2d12', 4);
      drawShadedCircle(ctx, ax + 6, ay - 4, 4, '#fef08a', '#7c2d12', 1);
      break;
    }
    case 'parallel_universe_41': {
      // Unstable Glitch Cube
      drawShadedRoundRect(ctx, ax - 17, ay - 17, 34, 34, 4, '#7209b7', '#00f5d4', 2.4);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.strokeRect(ax - 12, ay - 12, 24, 24);
      break;
    }
    case 'steam_age':
    case 'halloween_fan_world': {
      // Brass Steam Gear with Chimney / Hydraulic Steel Cart
      drawShadedRoundRect(ctx, ax - 20, ay - 10, 40, 20, 4, worldId === 'steam_age' ? '#b45309' : '#475569', '#0f172a', 2);
      drawShadedRoundRect(ctx, ax - 6, ay - 24, 10, 14, 2, '#334155', '#0f172a', 1.6);
      drawShadedCircle(ctx, ax - 12, ay + 12, 8, '#f59e0b', '#451a03', 1.6);
      drawShadedCircle(ctx, ax + 12, ay + 12, 8, '#f59e0b', '#451a03', 1.6);
      break;
    }
    case 'anniversary_carnival':
    case 'circus_world':
    case 'caliginous_carnival': {
      // Confetti Cannon / Circus Cannon
      const cCol = worldId === 'caliginous_carnival' ? '#6b21a8' : worldId === 'circus_world' ? '#dc2626' : '#ec4899';
      drawShadedRoundRect(ctx, ax - 20, ay - 14, 42, 18, 6, cCol, '#0f172a', 2);
      drawShadedCircle(ctx, ax - 10, ay + 12, 8, '#facc15', '#854d0e', 1.6);
      drawShadedCircle(ctx, ax + 10, ay + 12, 8, '#facc15', '#854d0e', 1.6);
      break;
    }
    case 'fairy_forest':
    case 'secret_realms': {
      // Rolling Magic Acorn or Floating Runic Orb
      if (worldId === 'secret_realms') {
        drawShadedCircle(ctx, ax, ay, 18, '#a855f7', '#e0aaff', 2.4);
      } else {
        drawRibbedFruitBody(ctx, ax, ay, 18, 16, '#d97706', '#451a03', 3);
        drawShadedRoundRect(ctx, ax - 16, ay - 16, 32, 10, 5, '#78350f', '#451a03', 1.8);
      }
      break;
    }
    case 'modern_day':
    default: {
      // Classic Improved Red Lawnmower (Modern Day only)
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ax - 16, ay - 4);
      ctx.lineTo(ax - 28, ay - 26);
      ctx.stroke();
      drawShadedRoundRect(ctx, ax - 22, ay - 10, 44, 20, 6, '#ef4444', '#7f1d1d', 2.2);
      drawShadedRoundRect(ctx, ax - 10, ay - 20, 22, 11, 3, '#334155', '#0f172a', 1.6);
      drawShadedCircle(ctx, ax - 13, ay + 12, 8.5, '#1e293b', '#0f172a', 1.6);
      drawShadedCircle(ctx, ax + 13, ay + 12, 8, '#1e293b', '#0f172a', 1.6);
      break;
    }
  }
}
