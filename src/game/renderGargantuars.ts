import {
  ZombieDrawOpts,
  darkenHex,
  drawArticulatedEyes,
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
import type { EnemyId } from './types';

export interface GargTheme {
  skin: string;
  coat: string;
  pants: string;
  accent: string;
  headgear:
    | 'nemes'
    | 'tricorn'
    | 'cowboy'
    | 'exo_helm'
    | 'exec_hood'
    | 'lei'
    | 'fur_hood'
    | 'maya_mask'
    | 'rocker'
    | 'bone_mask'
    | 'none'
    | 'monk_beads'
    | 'admiral'
    | 'diver'
    | 'kabuto'
    | 'laurel'
    | 'steam_goggles'
    | 'antlers'
    | 'mustache'
    | 'astro_helm'
    | 'runic_crown'
    | 'santa_yeti'
    | 'lantern_crest'
    | 'imperial_helm'
    | 'pumpkin'
    | 'propeller'
    | 'parkour_hood'
    | 'party_crown'
    | 'floral_hood'
    | 'glitch_crest'
    | 'crystal_horns'
    | 'alien_antennae'
    | 'angler_lure'
    | 'tophat'
    | 'turban'
    | 'vampire_hair'
    | 'shades'
    | 'knight_helm';
  weapon:
    | 'obelisk'
    | 'anchor'
    | 'wood_post'
    | 'plasma_cannon'
    | 'spiked_mace'
    | 'surfboard'
    | 'mammoth_tusk'
    | 'maya_totem'
    | 'guitar'
    | 'dino_bone'
    | 'tel_pole'
    | 'dragon_pillar'
    | 'propeller_blade'
    | 'trident'
    | 'tetsubo'
    | 'marble_pillar'
    | 'pipe_wrench'
    | 'gnarled_log'
    | 'barbell'
    | 'lunar_flag'
    | 'rune_staff'
    | 'candy_cane'
    | 'lantern_pole'
    | 'halberd'
    | 'scythe'
    | 'toy_hammer'
    | 'street_post'
    | 'candle_baton'
    | 'frost_branch'
    | 'mirror_prism'
    | 'crystal_monolith'
    | 'plasma_mace'
    | 'ship_mast'
    | 'circus_mallet'
    | 'sand_pillar'
    | 'candelabra'
    | 'steel_girder'
    | 'greatsword';
  impHatColor: string;
}

const GARG_THEMES: Record<string, GargTheme> = {
  garg_egypt: { skin: '#d9b86c', coat: '#fef3c7', pants: '#92400e', accent: '#1d4ed8', headgear: 'nemes', weapon: 'obelisk', impHatColor: '#facc15' },
  garg_pirate: { skin: '#84cc16', coat: '#991b1b', pants: '#1e293b', accent: '#facc15', headgear: 'tricorn', weapon: 'anchor', impHatColor: '#991b1b' },
  garg_west: { skin: '#84cc16', coat: '#b45309', pants: '#451a03', accent: '#ef4444', headgear: 'cowboy', weapon: 'wood_post', impHatColor: '#92400e' },
  garg_future: { skin: '#84cc16', coat: '#e2e8f0', pants: '#334155', accent: '#22d3ee', headgear: 'exo_helm', weapon: 'plasma_cannon', impHatColor: '#0284c7' },
  garg_dark: { skin: '#94a3b8', coat: '#1e1b4b', pants: '#0f172a', accent: '#c084fc', headgear: 'exec_hood', weapon: 'spiked_mace', impHatColor: '#312e81' },
  garg_beach: { skin: '#84cc16', coat: '#0284c7', pants: '#ec4899', accent: '#fde047', headgear: 'lei', weapon: 'surfboard', impHatColor: '#38bdf8' },
  garg_frost: { skin: '#bae6fd', coat: '#78350f', pants: '#451a03', accent: '#f8fafc', headgear: 'fur_hood', weapon: 'mammoth_tusk', impHatColor: '#e0f2fe' },
  garg_lost: { skin: '#84cc16', coat: '#a16207', pants: '#14532d', accent: '#22c55e', headgear: 'maya_mask', weapon: 'maya_totem', impHatColor: '#eab308' },
  garg_neon: { skin: '#84cc16', coat: '#db2777', pants: '#312e81', accent: '#22d3ee', headgear: 'rocker', weapon: 'guitar', impHatColor: '#ec4899' },
  garg_jurassic: { skin: '#84cc16', coat: '#78350f', pants: '#3f6212', accent: '#fde68a', headgear: 'bone_mask', weapon: 'dino_bone', impHatColor: '#a16207' },
  garg_modern: { skin: '#84cc16', coat: '#57534e', pants: '#1d4ed8', accent: '#facc15', headgear: 'none', weapon: 'tel_pole', impHatColor: '#1d4ed8' },
  scrap_gargantuar: { skin: '#84cc16', coat: '#78350f', pants: '#334155', accent: '#94a3b8', headgear: 'steam_goggles', weapon: 'pipe_wrench', impHatColor: '#475569' },
  cyber_titan_zombie: { skin: '#94a3b8', coat: '#312e81', pants: '#0f172a', accent: '#22d3ee', headgear: 'exo_helm', weapon: 'plasma_cannon', impHatColor: '#06b6d4' },
  garg_kungfu: { skin: '#84cc16', coat: '#ea580c', pants: '#7c2d12', accent: '#facc15', headgear: 'monk_beads', weapon: 'dragon_pillar', impHatColor: '#ea580c' },
  garg_sky: { skin: '#84cc16', coat: '#1e3a8a', pants: '#0f172a', accent: '#facc15', headgear: 'admiral', weapon: 'propeller_blade', impHatColor: '#1e3a8a' },
  garg_underwater: { skin: '#6ee7b7', coat: '#0f766e', pants: '#042f2e', accent: '#fbbf24', headgear: 'diver', weapon: 'trident', impHatColor: '#0e7490' },
  garg_heian: { skin: '#f87171', coat: '#7f1d1d', pants: '#1e293b', accent: '#facc15', headgear: 'kabuto', weapon: 'tetsubo', impHatColor: '#b91c1c' },
  garg_renaissance: { skin: '#e2e8f0', coat: '#f8fafc', pants: '#cbd5e1', accent: '#eab308', headgear: 'laurel', weapon: 'marble_pillar', impHatColor: '#facc15' },
  garg_steam: { skin: '#84cc16', coat: '#9a3412', pants: '#431407', accent: '#fbbf24', headgear: 'steam_goggles', weapon: 'pipe_wrench', impHatColor: '#b45309' },
  garg_fairy: { skin: '#a78bfa', coat: '#581c87', pants: '#365314', accent: '#4ade80', headgear: 'antlers', weapon: 'gnarled_log', impHatColor: '#7e22ce' },
  garg_carnival: { skin: '#84cc16', coat: '#dc2626', pants: '#f8fafc', accent: '#facc15', headgear: 'mustache', weapon: 'barbell', impHatColor: '#dc2626' },
  garg_moon: { skin: '#84cc16', coat: '#f1f5f9', pants: '#cbd5e1', accent: '#f97316', headgear: 'astro_helm', weapon: 'lunar_flag', impHatColor: '#f97316' },
  garg_secret: { skin: '#93c5fd', coat: '#1e3a8a', pants: '#312e81', accent: '#c084fc', headgear: 'runic_crown', weapon: 'rune_staff', impHatColor: '#6d28d9' },
  garg_holiday: { skin: '#e0f2fe', coat: '#f8fafc', pants: '#b91c1c', accent: '#22c55e', headgear: 'santa_yeti', weapon: 'candy_cane', impHatColor: '#dc2626' },
  garg_market: { skin: '#84cc16', coat: '#dc2626', pants: '#7f1d1d', accent: '#facc15', headgear: 'lantern_crest', weapon: 'lantern_pole', impHatColor: '#f59e0b' },
  garg_spring: { skin: '#84cc16', coat: '#be185d', pants: '#831843', accent: '#fde047', headgear: 'imperial_helm', weapon: 'halberd', impHatColor: '#db2777' },
  garg_halloween: { skin: '#cbd5e1', coat: '#1e1b4b', pants: '#0f172a', accent: '#f97316', headgear: 'pumpkin', weapon: 'scythe', impHatColor: '#f97316' },
  garg_playpark: { skin: '#84cc16', coat: '#0284c7', pants: '#facc15', accent: '#ef4444', headgear: 'propeller', weapon: 'toy_hammer', impHatColor: '#ef4444' },
  garg_parkour: { skin: '#84cc16', coat: '#0d9488', pants: '#1e293b', accent: '#22d3ee', headgear: 'parkour_hood', weapon: 'street_post', impHatColor: '#14b8a6' },
  garg_anniversary: { skin: '#84cc16', coat: '#db2777', pants: '#831843', accent: '#fde047', headgear: 'party_crown', weapon: 'candle_baton', impHatColor: '#f472b6' },
  garg_snowspring: { skin: '#bae6fd', coat: '#38bdf8', pants: '#0369a1', accent: '#f472b6', headgear: 'floral_hood', weapon: 'frost_branch', impHatColor: '#f472b6' },
  garg_pu41: { skin: '#c084fc', coat: '#4c1d95', pants: '#1e1b4b', accent: '#22d3ee', headgear: 'glitch_crest', weapon: 'mirror_prism', impHatColor: '#e879f9' },
  garg_pu42: { skin: '#67e8f9', coat: '#312e81', pants: '#1e1b4b', accent: '#a855f7', headgear: 'crystal_horns', weapon: 'crystal_monolith', impHatColor: '#38bdf8' },
  garg_galactic: { skin: '#34d399', coat: '#1e293b', pants: '#0f172a', accent: '#a855f7', headgear: 'alien_antennae', weapon: 'plasma_mace', impHatColor: '#a855f7' },
  garg_abyssal: { skin: '#38bdf8', coat: '#0f172a', pants: '#1e3a8a', accent: '#fde047', headgear: 'angler_lure', weapon: 'ship_mast', impHatColor: '#0284c7' },
  garg_circus: { skin: '#84cc16', coat: '#f59e0b', pants: '#dc2626', accent: '#78350f', headgear: 'tophat', weapon: 'circus_mallet', impHatColor: '#dc2626' },
  garg_desert: { skin: '#84cc16', coat: '#d97706', pants: '#78350f', accent: '#fde047', headgear: 'turban', weapon: 'sand_pillar', impHatColor: '#b45309' },
  garg_halloween_fan: { skin: '#cbd5e1', coat: '#3f3f46', pants: '#18181b', accent: '#f97316', headgear: 'vampire_hair', weapon: 'candelabra', impHatColor: '#52525b' },
  garg_modern_exp: { skin: '#84cc16', coat: '#0f172a', pants: '#1e293b', accent: '#38bdf8', headgear: 'shades', weapon: 'steel_girder', impHatColor: '#1e293b' },
  garg_medieval: { skin: '#94a3b8', coat: '#cbd5e1', pants: '#475569', accent: '#dc2626', headgear: 'knight_helm', weapon: 'greatsword', impHatColor: '#dc2626' },
};

export function getGargantuarTheme(enemyId: EnemyId): GargTheme {
  return GARG_THEMES[enemyId] ?? GARG_THEMES.garg_modern;
}

export function drawGargantuarHeadgear(
  ctx: CanvasRenderingContext2D,
  theme: GargTheme,
  headX: number,
  headY: number,
  s: number,
): void {
  switch (theme.headgear) {
    case 'nemes':
      drawShadedRoundRect(ctx, headX - s * 0.34, headY - s * 0.34, s * 0.68, s * 0.42, 6, '#facc15', '#854d0e', 2);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(headX - s * 0.3, headY - s * 0.22, s * 0.6, s * 0.08);
      break;
    case 'tricorn':
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(headX - s * 0.42, headY - s * 0.16);
      ctx.lineTo(headX, headY - s * 0.56);
      ctx.lineTo(headX + s * 0.42, headY - s * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawShadedCircle(ctx, headX, headY - s * 0.32, s * 0.08, '#f8fafc', '#0f172a', 1.4);
      break;
    case 'cowboy':
      drawShadedRoundRect(ctx, headX - s * 0.42, headY - s * 0.24, s * 0.84, s * 0.1, 4, '#92400e', '#451a03', 1.8);
      drawShadedRoundRect(ctx, headX - s * 0.24, headY - s * 0.48, s * 0.48, s * 0.26, 6, '#b45309', '#451a03', 1.8);
      break;
    case 'exo_helm':
    case 'astro_helm': {
      const col = theme.headgear === 'astro_helm' ? '#f1f5f9' : '#e2e8f0';
      const visor = theme.headgear === 'astro_helm' ? '#f59e0b' : '#22d3ee';
      drawShadedCircle(ctx, headX, headY - s * 0.08, s * 0.34, col, '#334155', 2);
      drawShadedRoundRect(ctx, headX - s * 0.26, headY - s * 0.2, s * 0.34, s * 0.2, 6, visor, '#0f172a', 1.6);
      break;
    }
    case 'exec_hood':
      drawShadedRoundRect(ctx, headX - s * 0.3, headY - s * 0.38, s * 0.6, s * 0.46, 10, '#1e1b4b', '#0f172a', 2);
      drawArticulatedEyes(ctx, headX - s * 0.13, headX + s * 0.05, headY - s * 0.06, s * 0.055, true, false, -0.25, false, '#ef4444');
      break;
    case 'lei':
      for (let i = -2; i <= 2; i++) {
        drawShadedCircle(ctx, i * s * 0.11, s * 0.04, s * 0.075, i % 2 === 0 ? '#f472b6' : '#fde047', '#be185d', 1.2);
      }
      break;
    case 'fur_hood':
    case 'santa_yeti':
      drawShadedRoundRect(
        ctx,
        headX - s * 0.32,
        headY - s * 0.38,
        s * 0.64,
        s * 0.34,
        12,
        theme.headgear === 'santa_yeti' ? '#dc2626' : '#f1f5f9',
        '#475569',
        2,
      );
      drawShadedCircle(ctx, headX + s * 0.28, headY - s * 0.38, s * 0.1, '#f8fafc', '#94a3b8', 1.4);
      break;
    case 'maya_mask':
      drawRivetedPlate(ctx, headX - s * 0.28, headY - s * 0.32, s * 0.54, s * 0.46, 8, '#eab308', '#713f12', 2);
      drawPointedPetal(ctx, headX, headY - s * 0.34, -0.3, s * 0.34, s * 0.1, '#22c55e', '#14532d', '#fde047', 1.4);
      drawPointedPetal(ctx, headX, headY - s * 0.34, 0.3, s * 0.34, s * 0.1, '#22c55e', '#14532d', '#fde047', 1.4);
      break;
    case 'rocker':
      drawPointedPetal(ctx, headX, headY - s * 0.28, -0.5, s * 0.36, s * 0.12, '#ec4899', '#831843', '#f9a8d4', 1.5);
      drawPointedPetal(ctx, headX + s * 0.1, headY - s * 0.28, 0.2, s * 0.4, s * 0.12, '#22d3ee', '#0e7490', '#a5f3fc', 1.5);
      break;
    case 'bone_mask':
      drawShadedRoundRect(ctx, headX - s * 0.28, headY - s * 0.34, s * 0.56, s * 0.26, 6, '#fef3c7', '#78350f', 2);
      drawPointedPetal(ctx, headX - s * 0.22, headY - s * 0.3, -0.5, s * 0.24, s * 0.08, '#fef3c7', '#78350f', '#ffffff', 1.4);
      break;
    case 'monk_beads':
      for (let i = -3; i <= 3; i++) {
        drawShadedCircle(ctx, i * s * 0.08, s * 0.02 + Math.abs(i) * s * 0.015, s * 0.06, '#eab308', '#854d0e', 1.3);
      }
      break;
    case 'admiral':
      drawRivetedPlate(ctx, headX - s * 0.34, headY - s * 0.42, s * 0.68, s * 0.24, 6, '#1e3a8a', '#facc15', 2);
      break;
    case 'diver':
      drawShadedCircle(ctx, headX, headY - s * 0.08, s * 0.34, '#d97706', '#78350f', 2.2);
      drawShadedCircle(ctx, headX - s * 0.08, headY - s * 0.08, s * 0.16, '#38bdf8', '#0c4a6e', 1.8);
      break;
    case 'kabuto':
      drawShadedRoundRect(ctx, headX - s * 0.32, headY - s * 0.36, s * 0.64, s * 0.26, 8, '#7f1d1d', '#450a0a', 2);
      drawPointedPetal(ctx, headX - s * 0.18, headY - s * 0.34, -0.5, s * 0.34, s * 0.09, '#facc15', '#854d0e', '#fef08a', 1.5);
      drawPointedPetal(ctx, headX + s * 0.18, headY - s * 0.34, 0.5, s * 0.34, s * 0.09, '#facc15', '#854d0e', '#fef08a', 1.5);
      break;
    case 'laurel':
      drawPointedPetal(ctx, headX - s * 0.16, headY - s * 0.22, -0.7, s * 0.28, s * 0.08, '#eab308', '#854d0e', '#fef08a', 1.4);
      drawPointedPetal(ctx, headX + s * 0.16, headY - s * 0.22, 0.7, s * 0.28, s * 0.08, '#eab308', '#854d0e', '#fef08a', 1.4);
      break;
    case 'steam_goggles':
      drawShadedCircle(ctx, headX - s * 0.13, headY - s * 0.06, s * 0.1, '#fbbf24', '#78350f', 1.8);
      drawShadedCircle(ctx, headX + s * 0.06, headY - s * 0.06, s * 0.1, '#fbbf24', '#78350f', 1.8);
      break;
    case 'antlers':
      drawTaperedLimb(ctx, headX - s * 0.14, headY - s * 0.24, headX - s * 0.34, headY - s * 0.56, s * 0.04, s * 0.02, '#78350f', '#451a03', 1.5);
      drawTaperedLimb(ctx, headX + s * 0.14, headY - s * 0.24, headX + s * 0.34, headY - s * 0.56, s * 0.04, s * 0.02, '#78350f', '#451a03', 1.5);
      break;
    case 'mustache':
      drawShadedRoundRect(ctx, headX - s * 0.22, headY + s * 0.01, s * 0.4, s * 0.09, 4, '#451a03', '#1c1917', 1.4);
      break;
    case 'runic_crown':
    case 'party_crown':
      drawRivetedPlate(
        ctx,
        headX - s * 0.22,
        headY - s * 0.46,
        s * 0.44,
        s * 0.2,
        4,
        theme.headgear === 'party_crown' ? '#fde047' : '#38bdf8',
        '#0f172a',
        1.8,
      );
      break;
    case 'lantern_crest':
    case 'imperial_helm':
      drawShadedRoundRect(ctx, headX - s * 0.28, headY - s * 0.36, s * 0.56, s * 0.22, 6, '#dc2626', '#7f1d1d', 1.8);
      drawShadedCircle(ctx, headX, headY - s * 0.44, s * 0.12, '#facc15', '#854d0e', 1.6);
      break;
    case 'pumpkin':
      drawRibbedFruitBody(ctx, headX, headY - s * 0.06, s * 0.3, s * 0.28, '#f97316', '#7c2d12', 4);
      drawArticulatedEyes(ctx, headX - s * 0.12, headX + s * 0.06, headY - s * 0.08, s * 0.055, true, false, -0.25, false, '#fde047');
      break;
    case 'propeller':
      drawShadedRoundRect(ctx, headX - s * 0.26, headY - s * 0.36, s * 0.52, s * 0.16, 6, '#ef4444', '#7f1d1d', 1.8);
      drawShadedRoundRect(ctx, headX - s * 0.24, headY - s * 0.46, s * 0.48, s * 0.06, 2, '#fde047', '#854d0e', 1.4);
      break;
    case 'parkour_hood':
    case 'floral_hood':
      drawShadedRoundRect(
        ctx,
        headX - s * 0.3,
        headY - s * 0.36,
        s * 0.6,
        s * 0.28,
        10,
        theme.headgear === 'floral_hood' ? '#38bdf8' : '#0d9488',
        '#0f172a',
        1.8,
      );
      if (theme.headgear === 'floral_hood') {
        drawShadedCircle(ctx, headX + s * 0.2, headY - s * 0.28, s * 0.1, '#f472b6', '#9d174d', 1.4);
      }
      break;
    case 'glitch_crest':
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(headX - s * 0.3, headY - s * 0.34, s * 0.54, s * 0.46);
      ctx.strokeStyle = '#e879f9';
      ctx.strokeRect(headX - s * 0.24, headY - s * 0.28, s * 0.54, s * 0.46);
      break;
    case 'crystal_horns':
      drawPointedPetal(ctx, headX - s * 0.14, headY - s * 0.26, -0.35, s * 0.34, s * 0.1, '#38bdf8', '#0284c7', '#e0f2fe', 1.5);
      drawPointedPetal(ctx, headX + s * 0.14, headY - s * 0.26, 0.35, s * 0.34, s * 0.1, '#c084fc', '#581c87', '#f5d0fe', 1.5);
      break;
    case 'alien_antennae':
      drawShadedCircle(ctx, headX - s * 0.12, headY - s * 0.42, s * 0.065, '#a855f7', '#581c87', 1.4);
      drawShadedCircle(ctx, headX + s * 0.12, headY - s * 0.42, s * 0.065, '#a855f7', '#581c87', 1.4);
      break;
    case 'angler_lure':
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(headX, headY - s * 0.28);
      ctx.quadraticCurveTo(headX - s * 0.28, headY - s * 0.68, headX - s * 0.44, headY - s * 0.24);
      ctx.stroke();
      drawShadedCircle(ctx, headX - s * 0.44, headY - s * 0.24, s * 0.09, '#fde047', '#ca8a04', 1.6);
      break;
    case 'tophat':
      drawShadedRoundRect(ctx, headX - s * 0.3, headY - s * 0.26, s * 0.6, s * 0.08, 3, '#1e293b', '#0f172a', 1.6);
      drawShadedRoundRect(ctx, headX - s * 0.2, headY - s * 0.56, s * 0.4, s * 0.3, 4, '#334155', '#0f172a', 1.8);
      break;
    case 'turban':
      drawRibbedFruitBody(ctx, headX, headY - s * 0.22, s * 0.32, s * 0.2, '#fde68a', '#92400e', 4);
      break;
    case 'vampire_hair':
      drawShadedRoundRect(ctx, headX - s * 0.32, headY - s * 0.14, s * 0.64, s * 0.2, 4, '#4c1d95', '#0f172a', 1.6);
      break;
    case 'shades':
      drawShadedRoundRect(ctx, headX - s * 0.22, headY - s * 0.12, s * 0.36, s * 0.12, 3, '#0f172a', '#38bdf8', 1.4);
      break;
    case 'knight_helm':
      drawRivetedPlate(ctx, headX - s * 0.28, headY - s * 0.36, s * 0.56, s * 0.46, 6, '#e2e8f0', '#334155', 2);
      drawPointedPetal(ctx, headX, headY - s * 0.36, 0.2, s * 0.32, s * 0.12, '#dc2626', '#7f1d1d', '#fca5a5', 1.5);
      break;
    default:
      break;
  }
}

export function drawGargantuarWeapon(
  ctx: CanvasRenderingContext2D,
  theme: GargTheme,
  s: number,
  opts: ZombieDrawOpts,
  smashWindup: number,
): void {
  ctx.save();
  ctx.translate(-s * 0.44, s * 0.04);
  ctx.rotate(opts.isSmashingImpact ? -0.48 : smashWindup > 0 ? 0.38 * smashWindup : -0.15);

  switch (theme.weapon) {
    case 'obelisk':
      drawRivetedPlate(ctx, -s * 0.1, -s * 0.96, s * 0.2, s * 0.96, 3, '#d97706', '#78350f', 2);
      drawPointedPetal(ctx, 0, -s * 0.94, 0, s * 0.24, s * 0.11, '#facc15', '#854d0e', '#fef08a', 1.6);
      break;
    case 'anchor':
      drawTaperedLimb(ctx, 0, 0, 0, -s * 0.94, s * 0.08, s * 0.06, '#334155', '#0f172a', 2);
      drawShadedRoundRect(ctx, -s * 0.26, -s * 0.94, s * 0.52, s * 0.12, 4, '#475569', '#0f172a', 2);
      break;
    case 'plasma_cannon':
    case 'plasma_mace':
      drawRivetedPlate(ctx, -s * 0.12, -s * 0.92, s * 0.24, s * 0.92, 6, '#334155', '#0f172a', 2);
      drawShadedCircle(ctx, 0, -s * 0.92, s * 0.2, theme.accent, '#0f172a', 2);
      break;
    case 'spiked_mace':
    case 'tetsubo':
      drawTaperedLimb(ctx, 0, 0, 0, -s * 0.9, s * 0.07, s * 0.12, '#1e293b', '#0f172a', 2.2);
      for (const py of [-s * 0.56, -s * 0.72, -s * 0.86]) {
        drawShadedCircle(ctx, -s * 0.13, py, s * 0.05, '#cbd5e1', '#0f172a', 1.2, false);
        drawShadedCircle(ctx, s * 0.13, py, s * 0.05, '#cbd5e1', '#0f172a', 1.2, false);
      }
      break;
    case 'surfboard':
      drawShadedRoundRect(ctx, -s * 0.14, -s * 1.04, s * 0.28, s * 1.06, 14, '#38bdf8', '#0284c7', 2.2);
      drawShadedRoundRect(ctx, -s * 0.05, -s * 0.96, s * 0.1, s * 0.9, 4, '#fde047', '#ca8a04', 1.2, false);
      break;
    case 'mammoth_tusk':
    case 'dino_bone':
      drawTaperedLimb(ctx, 0, 0, -s * 0.18, -s * 0.92, s * 0.12, s * 0.05, '#fef3c7', '#78350f', 2.2);
      break;
    case 'guitar':
      drawShadedRoundRect(ctx, -s * 0.05, -s * 0.55, s * 0.1, s * 0.6, 3, '#1e293b', '#0f172a', 1.6);
      drawRivetedPlate(ctx, -s * 0.22, -s * 1.02, s * 0.44, s * 0.52, 10, '#ec4899', '#831843', 2);
      break;
    case 'trident':
    case 'halberd':
      drawTaperedLimb(ctx, 0, 0, 0, -s * 0.92, s * 0.06, s * 0.05, '#78350f', '#451a03', 2);
      drawPointedPetal(ctx, 0, -s * 0.9, 0, s * 0.28, s * 0.1, '#facc15', '#854d0e', '#fef08a', 1.6);
      break;
    case 'scythe':
      drawTaperedLimb(ctx, 0, 0, 0, -s * 0.96, s * 0.06, s * 0.05, '#78350f', '#451a03', 2);
      drawPointedPetal(ctx, 0, -s * 0.9, -1.25, s * 0.46, s * 0.11, '#cbd5e1', '#1e293b', '#ffffff', 1.8);
      break;
    case 'barbell':
      drawTaperedLimb(ctx, 0, 0, 0, -s * 0.92, s * 0.05, s * 0.05, '#94a3b8', '#334155', 1.8);
      drawShadedCircle(ctx, 0, -s * 0.92, s * 0.22, '#1e293b', '#0f172a', 2.2);
      break;
    case 'candy_cane':
      drawTaperedLimb(ctx, 0, 0, 0, -s * 0.92, s * 0.09, s * 0.09, '#f8fafc', '#dc2626', 2);
      drawShadedRoundRect(ctx, -s * 0.1, -s * 0.92, s * 0.2, s * 0.24, 4, '#dc2626', '#7f1d1d', 1.6, false);
      break;
    case 'lantern_pole':
      drawTaperedLimb(ctx, 0, 0, 0, -s * 0.94, s * 0.06, s * 0.05, '#78350f', '#451a03', 2);
      drawRibbedFruitBody(ctx, -s * 0.18, -s * 0.74, s * 0.15, s * 0.18, '#ef4444', '#7f1d1d', 3);
      break;
    case 'toy_hammer':
    case 'circus_mallet':
      drawTaperedLimb(ctx, 0, 0, 0, -s * 0.8, s * 0.06, s * 0.06, '#eab308', '#854d0e', 1.8);
      drawRivetedPlate(ctx, -s * 0.24, -s * 1.02, s * 0.48, s * 0.28, 8, '#ef4444', '#7f1d1d', 2);
      break;
    case 'candle_baton':
      drawShadedRoundRect(ctx, -s * 0.08, -s * 0.86, s * 0.16, s * 0.86, 4, '#f472b6', '#831843', 2);
      drawFlameTongue(ctx, 0, -s * 0.86, s * 0.1, s * 0.22, '#f97316', '#fde047', '#9a3412');
      break;
    case 'greatsword':
      drawRivetedPlate(ctx, -s * 0.18, -s * 0.2, s * 0.36, s * 0.1, 3, '#facc15', '#854d0e', 1.6);
      drawPointedPetal(ctx, 0, -s * 0.2, 0, s * 0.86, s * 0.12, '#cbd5e1', '#1e293b', '#ffffff', 2);
      break;
    default: {
      // Telephone pole / pillar / log / girder
      const wCol =
        theme.weapon === 'marble_pillar' ? '#e2e8f0'
        : theme.weapon === 'sand_pillar' ? '#d97706'
        : theme.weapon === 'crystal_monolith' || theme.weapon === 'mirror_prism' ? '#38bdf8'
        : theme.weapon === 'steel_girder' || theme.weapon === 'pipe_wrench' ? '#64748b'
        : '#78350f';
      const wEdge = darkenHex(wCol, 0.45);
      drawTaperedLimb(ctx, 0, 0, 0, -s * 0.96, s * 0.1, s * 0.065, wCol, wEdge, 2.2);
      drawShadedRoundRect(ctx, -s * 0.22, -s * 0.86, s * 0.44, s * 0.09, 3, wCol, wEdge, 1.8);
      break;
    }
  }
  ctx.restore();
}

export interface World2038Style {
  skin?: string;
  coat: string;
  pants: string;
  glitchOutline?: boolean;
  crystalBody?: boolean;
  headpiece?:
    | 'astro_visor'
    | 'runic_hood'
    | 'elf_hat'
    | 'lion_mask'
    | 'festive_bun'
    | 'witch_hat'
    | 'pumpkin_head'
    | 'headless_flame'
    | 'propeller_cap'
    | 'parkour_hood'
    | 'party_cone'
    | 'winter_scarf'
    | 'bear_ears'
    | 'glitch_ring'
    | 'crystal_crown'
    | 'alien_antennae'
    | 'diver_helm'
    | 'clown_wig'
    | 'ringmaster_hat'
    | 'turban_goggles'
    | 'hard_hat'
    | 'vampire_collar'
    | 'agent_shades'
    | 'drone_visor'
    | 'knight_helm'
    | 'archer_hood';
}

const W20_38_STYLES: Partial<Record<EnemyId, World2038Style>> = {
  // W20 Moon Base Z
  zero_g_zombie: { coat: '#f1f5f9', pants: '#cbd5e1', headpiece: 'astro_visor' },
  moon_gravity_astronaut: { coat: '#f8fafc', pants: '#f97316', headpiece: 'astro_visor' },
  moon_satellite_tech: { coat: '#e2e8f0', pants: '#475569', headpiece: 'astro_visor' },
  moon_lunar_commander: { coat: '#f8fafc', pants: '#1e3a8a', headpiece: 'astro_visor' },
  // W21 Secret Realms
  portal_bearer_zombie: { coat: '#6b21a8', pants: '#1e1b4b', headpiece: 'runic_hood' },
  secret_crystal_explorer: { coat: '#1e3a8a', pants: '#312e81', headpiece: 'crystal_crown' },
  secret_quartz_sentinel: { coat: '#312e81', pants: '#1e1b4b', headpiece: 'runic_hood' },
  secret_arcane_archivist: { coat: '#581c87', pants: '#1e1b4b', headpiece: 'runic_hood' },
  // W22 Holiday Mashup
  gift_goblin_zombie: { coat: '#dc2626', pants: '#16a34a', headpiece: 'elf_hat' },
  holiday_gift_elf: { coat: '#16a34a', pants: '#dc2626', headpiece: 'elf_hat' },
  // W23 Lunar Rainbow Market
  lantern_acrobat_zombie: { coat: '#dc2626', pants: '#991b1b', headpiece: 'festive_bun' },
  market_lantern_bearer: { coat: '#b91c1c', pants: '#7f1d1d', headpiece: 'festive_bun' },
  market_silk_merchant: { coat: '#db2777', pants: '#831843', headpiece: 'festive_bun' },
  market_lion_guardian: { coat: '#f59e0b', pants: '#b91c1c', headpiece: 'lion_mask' },
  // W24 Spring Festival
  lion_dancer_zombie: { coat: '#dc2626', pants: '#facc15', headpiece: 'lion_mask' },
  spring_ribbon_dancer: { coat: '#ec4899', pants: '#be185d', headpiece: 'festive_bun' },
  spring_rocket_pyro: { coat: '#b91c1c', pants: '#450a0a', headpiece: 'festive_bun' },
  spring_imperial_drummer: { coat: '#eab308', pants: '#991b1b', headpiece: 'festive_bun' },
  // W25 Halloween
  ghost_lantern_zombie: { coat: '#1e1b4b', pants: '#0f172a', headpiece: 'witch_hat' },
  halloween_pumpkin_warlock: { coat: '#4c1d95', pants: '#1e1b4b', headpiece: 'pumpkin_head' },
  halloween_headless_rider: { skin: '#f97316', coat: '#18181b', pants: '#09090b', headpiece: 'headless_flame' },
  // W26 Playpark
  skater_zombie: { coat: '#0284c7', pants: '#1e3a8a', headpiece: 'propeller_cap' },
  playpark_skateboarder: { coat: '#f97316', pants: '#0284c7', headpiece: 'propeller_cap' },
  playpark_watergun_kid: { coat: '#06b6d4', pants: '#facc15', headpiece: 'propeller_cap' },
  playpark_giant_mascot: { coat: '#ec4899', pants: '#a855f7', headpiece: 'bear_ears' },
  // W27 Parkour Party
  urban_vaulter_zombie: { coat: '#0d9488', pants: '#1e293b', headpiece: 'parkour_hood' },
  parkour_urban_jumper: { coat: '#0284c7', pants: '#0f172a', headpiece: 'parkour_hood' },
  parkour_wall_runner: { coat: '#14b8a6', pants: '#334155', headpiece: 'parkour_hood' },
  parkour_double_acrobat: { coat: '#7c3aed', pants: '#1e1b4b', headpiece: 'parkour_hood' },
  // W28 Anniversary Carnival
  confetti_cannon_zombie: { coat: '#f472b6', pants: '#0284c7', headpiece: 'party_cone' },
  anniv_balloon_twister: { coat: '#ec4899', pants: '#7e22ce', headpiece: 'party_cone' },
  anniv_confetti_thrower: { coat: '#eab308', pants: '#db2777', headpiece: 'party_cone' },
  // W29 Snow Seek Spring
  blizzard_zombie: { skin: '#bae6fd', coat: '#0284c7', pants: '#1e3a8a', headpiece: 'winter_scarf' },
  snowspring_thaw_skater: { skin: '#bae6fd', coat: '#38bdf8', pants: '#0369a1', headpiece: 'winter_scarf' },
  snowspring_winter_gardener: { coat: '#15803d', pants: '#0284c7', headpiece: 'winter_scarf' },
  snowspring_armored_polar_bear: { skin: '#f8fafc', coat: '#e2e8f0', pants: '#cbd5e1', headpiece: 'bear_ears' },
  // W30 PU41
  inverse_zombie: { skin: '#c084fc', coat: '#312e81', pants: '#1e1b4b', glitchOutline: true, headpiece: 'glitch_ring' },
  pu41_inverted_reflection: { skin: '#e879f9', coat: '#0e7490', pants: '#164e63', glitchOutline: true, headpiece: 'glitch_ring' },
  pu41_paradox_walker: { skin: '#a855f7', coat: '#4c1d95', pants: '#0f172a', glitchOutline: true, headpiece: 'glitch_ring' },
  // W31 PU42
  crystalline_zombie: { skin: '#67e8f9', coat: '#4338ca', pants: '#312e81', crystalBody: true, headpiece: 'crystal_crown' },
  pu42_zero_g_drifter: { skin: '#a5f3fc', coat: '#581c87', pants: '#1e1b4b', crystalBody: true, headpiece: 'crystal_crown' },
  pu42_quantum_clone: { skin: '#38bdf8', coat: '#6d28d9', pants: '#3b0764', crystalBody: true, headpiece: 'crystal_crown' },
  // W32 Galactic Space
  graviton_alien_zombie: { skin: '#34d399', coat: '#1e293b', pants: '#0f172a', headpiece: 'alien_antennae' },
  galactic_jetpack_trooper: { skin: '#a78bfa', coat: '#334155', pants: '#0f172a', headpiece: 'astro_visor' },
  galactic_alien_invader: { skin: '#4ade80', coat: '#312e81', pants: '#1e1b4b', headpiece: 'alien_antennae' },
  // W33 Abyssal Subaquatic
  abyssal_angler_zombie: { skin: '#38bdf8', coat: '#0f172a', pants: '#1e3a8a', headpiece: 'diver_helm' },
  abyssal_pressure_diver: { skin: '#7dd3fc', coat: '#0e7490', pants: '#164e63', headpiece: 'diver_helm' },
  abyssal_coral_leviathan: { skin: '#0284c7', coat: '#0f766e', pants: '#042f2e', headpiece: 'diver_helm' },
  // W34 Circus World
  juggler_zombie: { coat: '#eab308', pants: '#2563eb', headpiece: 'clown_wig' },
  circus_horn_clown: { coat: '#38bdf8', pants: '#ef4444', headpiece: 'clown_wig' },
  circus_trapeze_artist: { coat: '#ec4899', pants: '#7e22ce', headpiece: 'clown_wig' },
  circus_beast_tamer: { coat: '#dc2626', pants: '#1e293b', headpiece: 'ringmaster_hat' },
  // W35 Desert World
  sandstorm_zombie: { coat: '#d97706', pants: '#78350f', headpiece: 'turban_goggles' },
  desert_storm_nomad: { coat: '#b45309', pants: '#451a03', headpiece: 'turban_goggles' },
  // W36 Industrial / Fan
  vampire_count_zombie: { skin: '#cbd5e1', coat: '#1e1b4b', pants: '#09090b', headpiece: 'vampire_collar' },
  industrial_riveter_worker: { coat: '#52525b', pants: '#3f3f46', headpiece: 'hard_hat' },
  industrial_whistle_foreman: { coat: '#71717a', pants: '#27272a', headpiece: 'hard_hat' },
  industrial_steam_exo: { coat: '#9a3412', pants: '#431407', headpiece: 'hard_hat' },
  // W37 Modern Expanded
  express_courier_zombie: { coat: '#dc2626', pants: '#1e293b', headpiece: 'hard_hat' },
  modernexp_riot_agent: { coat: '#0f172a', pants: '#1e293b', headpiece: 'agent_shades' },
  modernexp_drone_tech: { coat: '#1e293b', pants: '#334155', headpiece: 'drone_visor' },
  // W38 Medieval Kingdom
  royal_crossbowman: { coat: '#b91c1c', pants: '#475569', headpiece: 'archer_hood' },
  medieval_royal_crossbow: { coat: '#991b1b', pants: '#334155', headpiece: 'archer_hood' },
  medieval_pavise_squire: { coat: '#e2e8f0', pants: '#475569', headpiece: 'knight_helm' },
  medieval_black_knight: { skin: '#cbd5e1', coat: '#1e293b', pants: '#0f172a', headpiece: 'knight_helm' },
};

export function getWorld2038Style(enemyId: EnemyId): World2038Style | undefined {
  return W20_38_STYLES[enemyId];
}

export function drawWorld2038HeadpieceAndProps(
  ctx: CanvasRenderingContext2D,
  enemyId: EnemyId,
  style: World2038Style,
  headX: number,
  headY: number,
  s: number,
): void {
  switch (style.headpiece) {
    case 'astro_visor':
      drawShadedCircle(ctx, headX, headY - s * 0.06, s * 0.31, 'rgba(226,232,240,0.55)', '#94a3b8', 2);
      drawShadedRoundRect(ctx, headX - s * 0.24, headY - s * 0.16, s * 0.28, s * 0.16, 5, '#f59e0b', '#78350f', 1.4);
      break;
    case 'runic_hood':
      drawShadedRoundRect(ctx, headX - s * 0.29, headY - s * 0.34, s * 0.58, s * 0.28, 10, '#4c1d95', '#1e1b4b', 1.8);
      drawShadedCircle(ctx, headX, headY - s * 0.22, s * 0.06, '#38bdf8', '#0284c7', 1.2);
      break;
    case 'elf_hat':
      drawPointedPetal(ctx, headX, headY - s * 0.24, 0.2, s * 0.42, s * 0.2, '#16a34a', '#14532d', '#facc15', 1.6);
      drawShadedCircle(ctx, headX + s * 0.06, headY - s * 0.62, s * 0.06, '#fde047', '#ca8a04', 1.2);
      break;
    case 'lion_mask':
      drawRibbedFruitBody(ctx, headX, headY - s * 0.12, s * 0.31, s * 0.27, '#f59e0b', '#92400e', 4);
      drawShadedCircle(ctx, headX - s * 0.1, headY - s * 0.14, s * 0.05, '#fef08a', '#78350f', 1.2);
      break;
    case 'festive_bun':
      drawShadedCircle(ctx, headX + s * 0.12, headY - s * 0.32, s * 0.1, '#ef4444', '#7f1d1d', 1.5);
      break;
    case 'witch_hat':
      drawShadedRoundRect(ctx, headX - s * 0.36, headY - s * 0.28, s * 0.72, s * 0.08, 4, '#1e1b4b', '#0f172a', 1.6);
      drawPointedPetal(ctx, headX, headY - s * 0.26, 0.08, s * 0.46, s * 0.2, '#312e81', '#0f172a', '#a855f7', 1.6);
      break;
    case 'pumpkin_head':
      drawRibbedFruitBody(ctx, headX, headY - s * 0.06, s * 0.28, s * 0.26, '#f97316', '#7c2d12', 4);
      drawArticulatedEyes(ctx, headX - s * 0.11, headX + s * 0.06, headY - s * 0.08, s * 0.055, true, false, -0.25, false, '#fde047');
      break;
    case 'headless_flame':
      drawFlameTongue(ctx, headX, headY - s * 0.08, s * 0.16, s * 0.34, '#38bdf8', '#e0f2fe', '#0284c7');
      break;
    case 'propeller_cap':
      drawShadedRoundRect(ctx, headX - s * 0.26, headY - s * 0.34, s * 0.52, s * 0.16, 6, '#3b82f6', '#1e3a8a', 1.6);
      drawShadedRoundRect(ctx, headX - s * 0.22, headY - s * 0.42, s * 0.44, s * 0.05, 2, '#facc15', '#854d0e', 1.2);
      break;
    case 'parkour_hood':
      drawShadedRoundRect(ctx, headX - s * 0.28, headY - s * 0.34, s * 0.56, s * 0.22, 8, style.coat, darkenHex(style.coat, 0.4), 1.6);
      break;
    case 'party_cone':
      drawPointedPetal(ctx, headX, headY - s * 0.26, 0, s * 0.42, s * 0.18, '#ec4899', '#831843', '#fde047', 1.6);
      break;
    case 'winter_scarf':
      drawShadedRoundRect(ctx, headX - s * 0.24, s * 0.08, s * 0.48, s * 0.11, 4, '#ef4444', '#7f1d1d', 1.4);
      break;
    case 'bear_ears':
      drawShadedCircle(ctx, headX - s * 0.18, headY - s * 0.28, s * 0.11, style.coat, darkenHex(style.coat, 0.4), 1.6);
      drawShadedCircle(ctx, headX + s * 0.18, headY - s * 0.28, s * 0.11, style.coat, darkenHex(style.coat, 0.4), 1.6);
      break;
    case 'glitch_ring':
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.strokeRect(headX - s * 0.3, headY - s * 0.32, s * 0.54, s * 0.48);
      ctx.strokeStyle = '#e879f9';
      ctx.strokeRect(headX - s * 0.22, headY - s * 0.26, s * 0.54, s * 0.48);
      break;
    case 'crystal_crown':
      drawPointedPetal(ctx, headX - s * 0.1, headY - s * 0.26, -0.3, s * 0.3, s * 0.09, '#38bdf8', '#0284c7', '#e0f2fe', 1.4);
      drawPointedPetal(ctx, headX + s * 0.1, headY - s * 0.26, 0.3, s * 0.3, s * 0.09, '#c084fc', '#581c87', '#f5d0fe', 1.4);
      break;
    case 'alien_antennae':
      drawShadedCircle(ctx, headX - s * 0.12, headY - s * 0.4, s * 0.06, '#38bdf8', '#0369a1', 1.3);
      drawShadedCircle(ctx, headX + s * 0.12, headY - s * 0.4, s * 0.06, '#38bdf8', '#0369a1', 1.3);
      break;
    case 'diver_helm':
      drawShadedCircle(ctx, headX, headY - s * 0.06, s * 0.31, '#b45309', '#451a03', 2);
      drawShadedCircle(ctx, headX - s * 0.08, headY - s * 0.06, s * 0.14, '#38bdf8', '#0c4a6e', 1.6);
      break;
    case 'clown_wig':
      drawShadedCircle(ctx, headX - s * 0.22, headY - s * 0.2, s * 0.13, '#ef4444', '#7f1d1d', 1.4);
      drawShadedCircle(ctx, headX + s * 0.2, headY - s * 0.2, s * 0.13, '#38bdf8', '#0284c7', 1.4);
      drawShadedCircle(ctx, headX, headY - s * 0.28, s * 0.13, '#facc15', '#854d0e', 1.4);
      drawShadedCircle(ctx, headX - s * 0.18, headY - s * 0.01, s * 0.065, '#ef4444', '#7f1d1d', 1.2);
      break;
    case 'ringmaster_hat':
      drawShadedRoundRect(ctx, headX - s * 0.28, headY - s * 0.26, s * 0.56, s * 0.07, 3, '#1e293b', '#0f172a', 1.4);
      drawShadedRoundRect(ctx, headX - s * 0.18, headY - s * 0.52, s * 0.36, s * 0.26, 4, '#dc2626', '#7f1d1d', 1.6);
      break;
    case 'turban_goggles':
      drawRibbedFruitBody(ctx, headX, headY - s * 0.2, s * 0.3, s * 0.18, '#fde68a', '#92400e', 4);
      drawShadedCircle(ctx, headX - s * 0.12, headY - s * 0.06, s * 0.08, '#38bdf8', '#0f172a', 1.4);
      break;
    case 'hard_hat':
      drawShadedRoundRect(ctx, headX - s * 0.28, headY - s * 0.34, s * 0.56, s * 0.18, 8, '#facc15', '#854d0e', 1.8);
      break;
    case 'vampire_collar':
      drawPointedPetal(ctx, headX + s * 0.18, headY + s * 0.06, 0.35, s * 0.32, s * 0.12, '#7f1d1d', '#0f172a', '#ef4444', 1.4);
      break;
    case 'agent_shades':
      drawShadedRoundRect(ctx, headX - s * 0.22, headY - s * 0.11, s * 0.34, s * 0.1, 3, '#0f172a', '#38bdf8', 1.3);
      break;
    case 'drone_visor':
      drawShadedRoundRect(ctx, headX - s * 0.24, headY - s * 0.12, s * 0.36, s * 0.12, 3, '#22d3ee', '#0e7490', 1.4);
      break;
    case 'knight_helm':
      drawRivetedPlate(ctx, headX - s * 0.27, headY - s * 0.34, s * 0.54, s * 0.44, 6, '#e2e8f0', '#334155', 1.8);
      break;
    case 'archer_hood':
      drawShadedRoundRect(ctx, headX - s * 0.28, headY - s * 0.34, s * 0.56, s * 0.26, 8, '#b91c1c', '#450a0a', 1.6);
      break;
    default:
      break;
  }

  // Extra world-specific props
  if (enemyId === 'industrial_riveter_worker' || enemyId === 'industrial_steam_exo') {
    drawRivetedPlate(ctx, -s * 0.64, -s * 0.02, s * 0.26, s * 0.14, 4, '#64748b', '#0f172a', 1.6);
  } else if (enemyId === 'modernexp_drone_tech') {
    drawRivetedPlate(ctx, -s * 0.62, -s * 0.06, s * 0.22, s * 0.18, 3, '#38bdf8', '#0f172a', 1.6);
  } else if (enemyId === 'circus_beast_tamer') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.52, s * 0.06);
    ctx.quadraticCurveTo(-s * 0.84, -s * 0.2, -s * 0.72, s * 0.36);
    ctx.stroke();
  } else if (enemyId === 'snowspring_winter_gardener') {
    drawRivetedPlate(ctx, -s * 0.66, -s * 0.02, s * 0.24, s * 0.2, 4, '#22c55e', '#14532d', 1.6);
  }
}
