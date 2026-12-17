import {
  CANVAS_W,
  CELL_H,
  CELL_W,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
} from './rules';
import {
  darkenHex,
  drawFlameTongue,
  drawPointedPetal,
  drawRivetedPlate,
  drawShadedCircle,
  drawShadedRoundRect,
  lightenHex,
  makeLinearShade,
} from './renderTypes';
import type { GameSimulationState } from './types';

export type CelestialKind =
  | 'sun'
  | 'moon'
  | 'earth'
  | 'aurora'
  | 'glitch_rift'
  | 'nebula_planets'
  | 'abyssal_surface'
  | 'underwater_rays';

export interface WorldVisualTheme {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  celestial: CelestialKind;
  ridgeCol: string;
  parapetCol: string;
  patioBg: string;
  patioLine: string;
  rightMarginCol: string;
  tileA: string;
  tileB: string;
  tileGrain: string;
  tileDetail: string;
  waterA: string;
  waterB: string;
  accent: string;
}

const DEFAULT_THEME: WorldVisualTheme = {
  skyTop: '#0284c7',
  skyMid: '#38bdf8',
  skyBot: '#bae6fd',
  celestial: 'sun',
  ridgeCol: '#15803d',
  parapetCol: '#166534',
  patioBg: '#64748b',
  patioLine: '#334155',
  rightMarginCol: '#14532d',
  tileA: '#65c438',
  tileB: '#4ea82a',
  tileGrain: '#3d8b20',
  tileDetail: '#86efac',
  waterA: '#0284c7',
  waterB: '#0369a1',
  accent: '#facc15',
};

export const WORLD_THEMES: Record<string, WorldVisualTheme> = {
  ancient_egypt: {
    skyTop: '#d97706',
    skyMid: '#f59e0b',
    skyBot: '#fde68a',
    celestial: 'sun',
    ridgeCol: '#b45309',
    parapetCol: '#92400e',
    patioBg: '#d6b47c',
    patioLine: '#9a6b32',
    rightMarginCol: '#a16207',
    tileA: '#e9c46a',
    tileB: '#d9ac52',
    tileGrain: '#a16207',
    tileDetail: '#fef08a',
    waterA: '#0284c7',
    waterB: '#0369a1',
    accent: '#ffd166',
  },
  pirate_seas: {
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyBot: '#cffafe',
    celestial: 'sun',
    ridgeCol: '#0f766e',
    parapetCol: '#78350f',
    patioBg: '#854d0e',
    patioLine: '#451a03',
    rightMarginCol: '#0369a1',
    tileA: '#b97a45',
    tileB: '#9e6232',
    tileGrain: '#5c3415',
    tileDetail: '#fde68a',
    waterA: '#06b6d4',
    waterB: '#0e7490',
    accent: '#38bdf8',
  },
  wild_west: {
    skyTop: '#c2410c',
    skyMid: '#f97316',
    skyBot: '#fed7aa',
    celestial: 'sun',
    ridgeCol: '#9a3412',
    parapetCol: '#7c2d12',
    patioBg: '#92400e',
    patioLine: '#451a03',
    rightMarginCol: '#7c2d12',
    tileA: '#d48d59',
    tileB: '#be7644',
    tileGrain: '#7c2d12',
    tileDetail: '#fde68a',
    waterA: '#0284c7',
    waterB: '#0369a1',
    accent: '#fb923c',
  },
  far_future: {
    skyTop: '#0f172a',
    skyMid: '#0e7490',
    skyBot: '#67e8f9',
    celestial: 'sun',
    ridgeCol: '#1e293b',
    parapetCol: '#0f172a',
    patioBg: '#334155',
    patioLine: '#00f5d4',
    rightMarginCol: '#0f172a',
    tileA: '#3b5169',
    tileB: '#2d3f54',
    tileGrain: '#1e293b',
    tileDetail: '#22d3ee',
    waterA: '#0891b2',
    waterB: '#155e75',
    accent: '#00f5d4',
  },
  dark_ages: {
    skyTop: '#090916',
    skyMid: '#1e1b4b',
    skyBot: '#312e81',
    celestial: 'moon',
    ridgeCol: '#1e293b',
    parapetCol: '#0f172a',
    patioBg: '#334155',
    patioLine: '#1e293b',
    rightMarginCol: '#0f172a',
    tileA: '#3e485c',
    tileB: '#30394a',
    tileGrain: '#1e293b',
    tileDetail: '#4ade80',
    waterA: '#1d4ed8',
    waterB: '#1e3a8a',
    accent: '#a855f7',
  },
  big_wave_beach: {
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyBot: '#e0f2fe',
    celestial: 'sun',
    ridgeCol: '#0e7490',
    parapetCol: '#ca8a04',
    patioBg: '#d9a45b',
    patioLine: '#78350f',
    rightMarginCol: '#0284c7',
    tileA: '#f5cb7f',
    tileB: '#e8b968',
    tileGrain: '#b45309',
    tileDetail: '#fef9c3',
    waterA: '#00b4d8',
    waterB: '#0077b6',
    accent: '#48cae4',
  },
  frostbite_caves: {
    skyTop: '#0c2340',
    skyMid: '#1e4e79',
    skyBot: '#90e0ef',
    celestial: 'aurora',
    ridgeCol: '#4895ef',
    parapetCol: '#bae6fd',
    patioBg: '#94a3b8',
    patioLine: '#475569',
    rightMarginCol: '#1d3557',
    tileA: '#d8f3fc',
    tileB: '#bae6fd',
    tileGrain: '#38bdf8',
    tileDetail: '#ffffff',
    waterA: '#38bdf8',
    waterB: '#0284c7',
    accent: '#7dd3fc',
  },
  lost_city: {
    skyTop: '#065f46',
    skyMid: '#10b981',
    skyBot: '#a7f3d0',
    celestial: 'sun',
    ridgeCol: '#14532d',
    parapetCol: '#3f6212',
    patioBg: '#57534e',
    patioLine: '#292524',
    rightMarginCol: '#1a2e05',
    tileA: '#7a8a52',
    tileB: '#647340',
    tileGrain: '#365314',
    tileDetail: '#facc15',
    waterA: '#0d9488',
    waterB: '#115e59',
    accent: '#ffd166',
  },
  neon_mixtape_tour: {
    skyTop: '#0b001a',
    skyMid: '#3a0ca3',
    skyBot: '#f72585',
    celestial: 'moon',
    ridgeCol: '#1e1b4b',
    parapetCol: '#312e81',
    patioBg: '#1e1b4b',
    patioLine: '#f72585',
    rightMarginCol: '#10002b',
    tileA: '#231347',
    tileB: '#190b36',
    tileGrain: '#f72585',
    tileDetail: '#00f5d4',
    waterA: '#7209b7',
    waterB: '#480ca8',
    accent: '#00f5d4',
  },
  jurassic_marsh: {
    skyTop: '#7c2d12',
    skyMid: '#c2410c',
    skyBot: '#fcd34d',
    celestial: 'sun',
    ridgeCol: '#3f6212',
    parapetCol: '#365314',
    patioBg: '#57534e',
    patioLine: '#292524',
    rightMarginCol: '#1c1917',
    tileA: '#7d8c45',
    tileB: '#667534',
    tileGrain: '#365314',
    tileDetail: '#fb923c',
    waterA: '#0f766e',
    waterB: '#134e4a',
    accent: '#f97316',
  },
  modern_day: {
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyBot: '#bae6fd',
    celestial: 'sun',
    ridgeCol: '#15803d',
    parapetCol: '#166534',
    patioBg: '#94a3b8',
    patioLine: '#475569',
    rightMarginCol: '#14532d',
    tileA: '#65c438',
    tileB: '#4ea82a',
    tileGrain: '#15803d',
    tileDetail: '#bbf7d0',
    waterA: '#0284c7',
    waterB: '#0369a1',
    accent: '#c77dff',
  },
  kung_fu_world: {
    skyTop: '#991b1b',
    skyMid: '#ef4444',
    skyBot: '#fde68a',
    celestial: 'sun',
    ridgeCol: '#7f1d1d',
    parapetCol: '#450a0a',
    patioBg: '#78350f',
    patioLine: '#451a03',
    rightMarginCol: '#370617',
    tileA: '#64a37f',
    tileB: '#4b8a66',
    tileGrain: '#14532d',
    tileDetail: '#facc15',
    waterA: '#0d9488',
    waterB: '#115e59',
    accent: '#ffb703',
  },
  sky_city: {
    skyTop: '#0284c7',
    skyMid: '#60a5fa',
    skyBot: '#e0f2fe',
    celestial: 'sun',
    ridgeCol: '#cbd5e1',
    parapetCol: '#475569',
    patioBg: '#64748b',
    patioLine: '#1e293b',
    rightMarginCol: '#334155',
    tileA: '#7ea2c4',
    tileB: '#678cb0',
    tileGrain: '#1e3a8a',
    tileDetail: '#e0f2fe',
    waterA: '#38bdf8',
    waterB: '#0284c7',
    accent: '#bde0fe',
  },
  underwater_world: {
    skyTop: '#082f49',
    skyMid: '#0369a1',
    skyBot: '#22d3ee',
    celestial: 'underwater_rays',
    ridgeCol: '#0e7490',
    parapetCol: '#155e75',
    patioBg: '#334155',
    patioLine: '#0f172a',
    rightMarginCol: '#082f49',
    tileA: '#2bb0c7',
    tileB: '#1b94ab',
    tileGrain: '#0e7490',
    tileDetail: '#fb7185',
    waterA: '#06b6d4',
    waterB: '#0891b2',
    accent: '#72efdd',
  },
  heian_era: {
    skyTop: '#1e1b4b',
    skyMid: '#6d28d9',
    skyBot: '#f9a8d4',
    celestial: 'moon',
    ridgeCol: '#312e81',
    parapetCol: '#581c87',
    patioBg: '#78350f',
    patioLine: '#451a03',
    rightMarginCol: '#240046',
    tileA: '#c9b88b',
    tileB: '#b5a376',
    tileGrain: '#78350f',
    tileDetail: '#fbcfe8',
    waterA: '#4338ca',
    waterB: '#312e81',
    accent: '#ff8fab',
  },
  renaissance_age: {
    skyTop: '#0284c7',
    skyMid: '#7dd3fc',
    skyBot: '#fef3c7',
    celestial: 'sun',
    ridgeCol: '#9a3412',
    parapetCol: '#78350f',
    patioBg: '#e7d5b8',
    patioLine: '#9a6b32',
    rightMarginCol: '#5c3415',
    tileA: '#e5d4b7',
    tileB: '#c97e57',
    tileGrain: '#78350f',
    tileDetail: '#fef08a',
    waterA: '#0284c7',
    waterB: '#0369a1',
    accent: '#ffd166',
  },
  steam_age: {
    skyTop: '#292524',
    skyMid: '#78350f',
    skyBot: '#d97706',
    celestial: 'sun',
    ridgeCol: '#44403c',
    parapetCol: '#292524',
    patioBg: '#57534e',
    patioLine: '#1c1917',
    rightMarginCol: '#1c1917',
    tileA: '#856c56',
    tileB: '#6e5744',
    tileGrain: '#292524',
    tileDetail: '#f59e0b',
    waterA: '#0f766e',
    waterB: '#115e59',
    accent: '#f4a261',
  },
  fairy_forest: {
    skyTop: '#022c22',
    skyMid: '#065f46',
    skyBot: '#34d399',
    celestial: 'moon',
    ridgeCol: '#064e3b',
    parapetCol: '#14532d',
    patioBg: '#3f2e1e',
    patioLine: '#1c1917',
    rightMarginCol: '#052e16',
    tileA: '#2fa866',
    tileB: '#228750',
    tileGrain: '#064e3b',
    tileDetail: '#a7f3d0',
    waterA: '#10b981',
    waterB: '#047857',
    accent: '#b5e48c',
  },
  caliginous_carnival: {
    skyTop: '#090014',
    skyMid: '#240046',
    skyBot: '#5a189a',
    celestial: 'moon',
    ridgeCol: '#1e1b4b',
    parapetCol: '#312e81',
    patioBg: '#2e1065',
    patioLine: '#090014',
    rightMarginCol: '#10002b',
    tileA: '#4c2673',
    tileB: '#381a57',
    tileGrain: '#1e1b4b',
    tileDetail: '#ff4d6d',
    waterA: '#6b21a8',
    waterB: '#4c1d95',
    accent: '#ff4d6d',
  },
  moon_base_z: {
    skyTop: '#020617',
    skyMid: '#0f172a',
    skyBot: '#1e293b',
    celestial: 'earth',
    ridgeCol: '#475569',
    parapetCol: '#334155',
    patioBg: '#64748b',
    patioLine: '#1e293b',
    rightMarginCol: '#1e293b',
    tileA: '#7a8494',
    tileB: '#636d7d',
    tileGrain: '#334155',
    tileDetail: '#cbd5e1',
    waterA: '#0284c7',
    waterB: '#0369a1',
    accent: '#38bdf8',
  },
  secret_realms: {
    skyTop: '#170d3b',
    skyMid: '#3f37c9',
    skyBot: '#7209b7',
    celestial: 'moon',
    ridgeCol: '#312e81',
    parapetCol: '#1e1b4b',
    patioBg: '#2e1065',
    patioLine: '#4c1d95',
    rightMarginCol: '#1b1464',
    tileA: '#4f3b8f',
    tileB: '#3d2c73',
    tileGrain: '#1e1b4b',
    tileDetail: '#e0aaff',
    waterA: '#6d28d9',
    waterB: '#4c1d95',
    accent: '#e0aaff',
  },
  holiday_mashup: {
    skyTop: '#0f172a',
    skyMid: '#1e3a8a',
    skyBot: '#bae6fd',
    celestial: 'moon',
    ridgeCol: '#166534',
    parapetCol: '#dc2626',
    patioBg: '#78350f',
    patioLine: '#451a03',
    rightMarginCol: '#1d3557',
    tileA: '#e2f1f8',
    tileB: '#cae4f0',
    tileGrain: '#64748b',
    tileDetail: '#ef4444',
    waterA: '#38bdf8',
    waterB: '#0284c7',
    accent: '#ffd166',
  },
  lunar_rainbow_market: {
    skyTop: '#140b24',
    skyMid: '#4c1d95',
    skyBot: '#db2777',
    celestial: 'moon',
    ridgeCol: '#7f1d1d',
    parapetCol: '#991b1b',
    patioBg: '#78350f',
    patioLine: '#451a03',
    rightMarginCol: '#1a1423',
    tileA: '#7a5166',
    tileB: '#623d50',
    tileGrain: '#3b0764',
    tileDetail: '#fbbf24',
    waterA: '#7e22ce',
    waterB: '#581c87',
    accent: '#ffbf69',
  },
  spring_festival: {
    skyTop: '#9f1239',
    skyMid: '#f43f5e',
    skyBot: '#fde68a',
    celestial: 'sun',
    ridgeCol: '#be123c',
    parapetCol: '#881337',
    patioBg: '#991b1b',
    patioLine: '#450a0a',
    rightMarginCol: '#590d22',
    tileA: '#d9907e',
    tileB: '#c47967',
    tileGrain: '#881337',
    tileDetail: '#facc15',
    waterA: '#0d9488',
    waterB: '#115e59',
    accent: '#ffb703',
  },
  haunting_halloween: {
    skyTop: '#0d0517',
    skyMid: '#3b0764',
    skyBot: '#9a3412',
    celestial: 'moon',
    ridgeCol: '#292524',
    parapetCol: '#1c1917',
    patioBg: '#27272a',
    patioLine: '#09090b',
    rightMarginCol: '#160924',
    tileA: '#4a3d52',
    tileB: '#3a2e42',
    tileGrain: '#18181b',
    tileDetail: '#f97316',
    waterA: '#4c1d95',
    waterB: '#2e1065',
    accent: '#ff9e00',
  },
  childrens_playpark: {
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyBot: '#fef08a',
    celestial: 'sun',
    ridgeCol: '#16a34a',
    parapetCol: '#2563eb',
    patioBg: '#d97706',
    patioLine: '#78350f',
    rightMarginCol: '#15803d',
    tileA: '#4ade80',
    tileB: '#22c55e',
    tileGrain: '#15803d',
    tileDetail: '#fef08a',
    waterA: '#38bdf8',
    waterB: '#0284c7',
    accent: '#ff006e',
  },
  parkour_party: {
    skyTop: '#0f172a',
    skyMid: '#0e7490',
    skyBot: '#2dd4bf',
    celestial: 'sun',
    ridgeCol: '#1e293b',
    parapetCol: '#334155',
    patioBg: '#475569',
    patioLine: '#0f172a',
    rightMarginCol: '#073b4c',
    tileA: '#64748b',
    tileB: '#526175',
    tileGrain: '#1e293b',
    tileDetail: '#facc15',
    waterA: '#06b6d4',
    waterB: '#0e7490',
    accent: '#06d6a0',
  },
  anniversary_carnival: {
    skyTop: '#4c1d95',
    skyMid: '#ec4899',
    skyBot: '#fde047',
    celestial: 'sun',
    ridgeCol: '#7e22ce',
    parapetCol: '#be185d',
    patioBg: '#6b21a8',
    patioLine: '#3b0764',
    rightMarginCol: '#3c096c',
    tileA: '#a864bd',
    tileB: '#8e4da3',
    tileGrain: '#4c1d95',
    tileDetail: '#ffe66d',
    waterA: '#06b6d4',
    waterB: '#0284c7',
    accent: '#ffe66d',
  },
  snow_seek_spring: {
    skyTop: '#38bdf8',
    skyMid: '#bae6fd',
    skyBot: '#fbcfe8',
    celestial: 'sun',
    ridgeCol: '#64748b',
    parapetCol: '#86efac',
    patioBg: '#94a3b8',
    patioLine: '#475569',
    rightMarginCol: '#3d5a80',
    tileA: '#d9eff5',
    tileB: '#82cf8e',
    tileGrain: '#15803d',
    tileDetail: '#f472b6',
    waterA: '#38bdf8',
    waterB: '#0284c7',
    accent: '#f472b6',
  },
  parallel_universe_41: {
    skyTop: '#09001f',
    skyMid: '#581c87',
    skyBot: '#06b6d4',
    celestial: 'glitch_rift',
    ridgeCol: '#3b0764',
    parapetCol: '#00f5d4',
    patioBg: '#1e1b4b',
    patioLine: '#f43f5e',
    rightMarginCol: '#1b1464',
    tileA: '#323a6e',
    tileB: '#4f2269',
    tileGrain: '#00f5d4',
    tileDetail: '#f43f5e',
    waterA: '#06b6d4',
    waterB: '#9333ea',
    accent: '#00f5d4',
  },
  parallel_universe_42: {
    skyTop: '#050114',
    skyMid: '#240046',
    skyBot: '#7209b7',
    celestial: 'glitch_rift',
    ridgeCol: '#312e81',
    parapetCol: '#4c1d95',
    patioBg: '#1e1b4b',
    patioLine: '#38bdf8',
    rightMarginCol: '#10002b',
    tileA: '#433875',
    tileB: '#2d2459',
    tileGrain: '#38bdf8',
    tileDetail: '#f472b6',
    waterA: '#3b82f6',
    waterB: '#1d4ed8',
    accent: '#fee440',
  },
  galactic_space: {
    skyTop: '#02010a',
    skyMid: '#1e0b38',
    skyBot: '#4c1d95',
    celestial: 'nebula_planets',
    ridgeCol: '#312e81',
    parapetCol: '#1e1b4b',
    patioBg: '#1e293b',
    patioLine: '#4cc9f0',
    rightMarginCol: '#0b0914',
    tileA: '#4a336b',
    tileB: '#382357',
    tileGrain: '#1e1b4b',
    tileDetail: '#4cc9f0',
    waterA: '#6366f1',
    waterB: '#4338ca',
    accent: '#4cc9f0',
  },
  abyssal_subaquatic: {
    skyTop: '#020617',
    skyMid: '#04142b',
    skyBot: '#082f49',
    celestial: 'abyssal_surface',
    ridgeCol: '#0f172a',
    parapetCol: '#0e7490',
    patioBg: '#0f172a',
    patioLine: '#2dd4bf',
    rightMarginCol: '#03045e',
    tileA: '#123a5c',
    tileB: '#0c2b47',
    tileGrain: '#020617',
    tileDetail: '#2dd4bf',
    waterA: '#0891b2',
    waterB: '#0c4a6e',
    accent: '#72efdd',
  },
  circus_world: {
    skyTop: '#1a0526',
    skyMid: '#581c87',
    skyBot: '#be123c',
    celestial: 'moon',
    ridgeCol: '#881337',
    parapetCol: '#dc2626',
    patioBg: '#7f1d1d',
    patioLine: '#fde047',
    rightMarginCol: '#2b0938',
    tileA: '#d9a45b',
    tileB: '#b9783e',
    tileGrain: '#78350f',
    tileDetail: '#fde047',
    waterA: '#0284c7',
    waterB: '#0369a1',
    accent: '#06d6a0',
  },
  desert_world: {
    skyTop: '#9a3412',
    skyMid: '#ea580c',
    skyBot: '#fed7aa',
    celestial: 'sun',
    ridgeCol: '#9a3412',
    parapetCol: '#78350f',
    patioBg: '#b45309',
    patioLine: '#451a03',
    rightMarginCol: '#6b2d1c',
    tileA: '#df9153',
    tileB: '#c9783c',
    tileGrain: '#7c2d12',
    tileDetail: '#fde68a',
    waterA: '#0d9488',
    waterB: '#115e59',
    accent: '#ffd166',
  },
  halloween_fan_world: {
    skyTop: '#1c1917',
    skyMid: '#44403c',
    skyBot: '#d97706',
    celestial: 'sun',
    ridgeCol: '#334155',
    parapetCol: '#1e293b',
    patioBg: '#475569',
    patioLine: '#0f172a',
    rightMarginCol: '#1e293b',
    tileA: '#646e78',
    tileB: '#525b63',
    tileGrain: '#1e293b',
    tileDetail: '#f59e0b',
    waterA: '#0f766e',
    waterB: '#115e59',
    accent: '#38bdf8',
  },
  modern_expanded: {
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyBot: '#e0f2fe',
    celestial: 'sun',
    ridgeCol: '#334155',
    parapetCol: '#475569',
    patioBg: '#cbd5e1',
    patioLine: '#64748b',
    rightMarginCol: '#1e293b',
    tileA: '#4b5563',
    tileB: '#3f4752',
    tileGrain: '#1f2937',
    tileDetail: '#f8fafc',
    waterA: '#0284c7',
    waterB: '#0369a1',
    accent: '#95d5b2',
  },
  medieval_kingdom: {
    skyTop: '#1e293b',
    skyMid: '#475569',
    skyBot: '#f59e0b',
    celestial: 'moon',
    ridgeCol: '#334155',
    parapetCol: '#1e293b',
    patioBg: '#64748b',
    patioLine: '#334155',
    rightMarginCol: '#212529',
    tileA: '#78716c',
    tileB: '#635d58',
    tileGrain: '#292524',
    tileDetail: '#92400e',
    waterA: '#0369a1',
    waterB: '#1e3a8a',
    accent: '#ffd166',
  },
};

export function getWorldTheme(worldId: string): WorldVisualTheme {
  return WORLD_THEMES[worldId] ?? DEFAULT_THEME;
}

// ==========================================
// 1. STATIC SKY + HORIZON SILHOUETTE (CACHED IN OffscreenCanvas)
// ==========================================
export function drawStaticHorizonLayer(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulationState,
): void {
  const th = getWorldTheme(sim.worldId);
  const wId = sim.worldId;

  const effectiveTod = sim.workshopTimeOfDay ?? sim.timeOfDay;

  // Sky Gradient tuned to world & timeOfDay
  const skyGrad = ctx.createLinearGradient(0, 0, 0, GRID_ORIGIN_Y + 8);
  if (effectiveTod === 'sunset') {
    skyGrad.addColorStop(0, '#3b0764');
    skyGrad.addColorStop(0.48, '#db2777');
    skyGrad.addColorStop(0.82, '#f97316');
    skyGrad.addColorStop(1, '#fde047');
  } else if (effectiveTod === 'storm') {
    skyGrad.addColorStop(0, '#090d16');
    skyGrad.addColorStop(0.55, '#1e293b');
    skyGrad.addColorStop(1, '#334155');
  } else if (effectiveTod === 'night' && th.celestial === 'sun') {
    skyGrad.addColorStop(0, '#070a19');
    skyGrad.addColorStop(0.6, darkenHex(th.skyMid, 0.55));
    skyGrad.addColorStop(1, darkenHex(th.skyBot, 0.45));
  } else {
    skyGrad.addColorStop(0, th.skyTop);
    skyGrad.addColorStop(0.55, th.skyMid);
    skyGrad.addColorStop(1, th.skyBot);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, GRID_ORIGIN_Y + 8);

  // World-specific background horizon architecture / landforms
  if (wId === 'ancient_egypt') {
    for (let k = 0; k < 4; k++) {
      const bx = 180 + k * 290;
      const peakX = bx + 110;
      const peakY = 24 + (k % 2) * 14;
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.moveTo(bx, GRID_ORIGIN_Y - 10);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(peakX + 24, GRID_ORIGIN_Y - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a16207';
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(bx + 230, GRID_ORIGIN_Y - 10);
      ctx.lineTo(peakX + 24, GRID_ORIGIN_Y - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(peakX - 16, peakY + 18);
      ctx.lineTo(peakX + 6, peakY + 18);
      ctx.closePath();
      ctx.fill();
    }
    // Sphinx silhouette
    drawShadedRoundRect(ctx, 640, GRID_ORIGIN_Y - 38, 76, 28, 6, '#d97706', '#78350f', 1.6, false);
    drawShadedCircle(ctx, 650, GRID_ORIGIN_Y - 46, 15, '#eab308', '#78350f', 1.6, false);
  } else if (wId === 'pirate_seas' || wId === 'big_wave_beach') {
    // Sea horizon band
    ctx.fillStyle = wId === 'pirate_seas' ? '#0e7490' : '#0284c7';
    ctx.fillRect(0, GRID_ORIGIN_Y - 36, CANVAS_W, 36);
    if (wId === 'pirate_seas') {
      // Distant galleon masts
      for (const gx of [320, 760, 1020]) {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(gx - 28, GRID_ORIGIN_Y - 46, 56, 14);
        ctx.fillRect(gx - 2, GRID_ORIGIN_Y - 94, 4, 48);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(gx + 2, GRID_ORIGIN_Y - 90);
        ctx.quadraticCurveTo(gx + 28, GRID_ORIGIN_Y - 72, gx + 2, GRID_ORIGIN_Y - 54);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Tropical volcanic island silhouettes
      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.arc(460, GRID_ORIGIN_Y - 22, 60, Math.PI, 0);
      ctx.arc(930, GRID_ORIGIN_Y - 22, 74, Math.PI, 0);
      ctx.fill();
    }
  } else if (wId === 'wild_west' || wId === 'desert_world') {
    // Red mesa / desert canyon cliffs
    for (const [mx, mw, mh] of [[200, 140, 78], [480, 180, 62], [820, 160, 84], [1080, 140, 58]]) {
      ctx.fillStyle = wId === 'wild_west' ? '#9a3412' : '#b45309';
      ctx.beginPath();
      ctx.moveTo(mx, GRID_ORIGIN_Y);
      ctx.lineTo(mx + 22, GRID_ORIGIN_Y - mh);
      ctx.lineTo(mx + mw - 22, GRID_ORIGIN_Y - mh);
      ctx.lineTo(mx + mw, GRID_ORIGIN_Y);
      ctx.closePath();
      ctx.fill();
    }
    if (wId === 'desert_world') {
      // Oasis palms & water glint
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(680, GRID_ORIGIN_Y - 20, 90, 10);
    }
  } else if (
    wId === 'far_future' ||
    wId === 'modern_expanded' ||
    wId === 'parkour_party' ||
    wId === 'neon_mixtape_tour'
  ) {
    // City skyline silhouettes
    for (let k = 0; k < 14; k++) {
      const bx = 140 + k * 84;
      const bh = 42 + ((k * 37) % 58);
      ctx.fillStyle = wId === 'modern_expanded' ? '#1e3a8a' : '#1e1b4b';
      ctx.fillRect(bx, GRID_ORIGIN_Y - bh, 60, bh);
      ctx.fillStyle = th.accent;
      ctx.fillRect(bx + 8, GRID_ORIGIN_Y - bh + 6, 44, 3);
      ctx.fillStyle = 'rgba(224,242,254,0.28)';
      for (let wy = GRID_ORIGIN_Y - bh + 15; wy < GRID_ORIGIN_Y - 14; wy += 11) {
        ctx.fillRect(bx + 10, wy, 14, 4);
        ctx.fillRect(bx + 36, wy, 14, 4);
      }
    }
  } else if (wId === 'dark_ages' || wId === 'medieval_kingdom' || wId === 'haunting_halloween') {
    // Gothic castle / manor hill & silhouettes
    for (const cx of [280, 680, 1040]) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - 42, GRID_ORIGIN_Y - 72, 84, 72);
      ctx.fillRect(cx - 52, GRID_ORIGIN_Y - 92, 22, 92);
      ctx.fillRect(cx + 30, GRID_ORIGIN_Y - 92, 22, 92);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(cx - 55, GRID_ORIGIN_Y - 92);
      ctx.lineTo(cx - 41, GRID_ORIGIN_Y - 110);
      ctx.lineTo(cx - 27, GRID_ORIGIN_Y - 92);
      ctx.moveTo(cx + 27, GRID_ORIGIN_Y - 92);
      ctx.lineTo(cx + 41, GRID_ORIGIN_Y - 110);
      ctx.lineTo(cx + 55, GRID_ORIGIN_Y - 92);
      ctx.fill();
    }
  } else if (wId === 'frostbite_caves' || wId === 'holiday_mashup' || wId === 'snow_seek_spring') {
    // Jagged icy mountains & evergreens
    for (let k = 0; k < 6; k++) {
      const mx = 160 + k * 200;
      const mh = 68 + (k % 2) * 24;
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(mx, GRID_ORIGIN_Y);
      ctx.lineTo(mx + 100, GRID_ORIGIN_Y - mh);
      ctx.lineTo(mx + 200, GRID_ORIGIN_Y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(mx + 100, GRID_ORIGIN_Y - mh);
      ctx.lineTo(mx + 62, GRID_ORIGIN_Y - mh * 0.55);
      ctx.lineTo(mx + 138, GRID_ORIGIN_Y - mh * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  } else if (wId === 'lost_city' || wId === 'jurassic_marsh') {
    if (wId === 'jurassic_marsh') {
      // Volcano silhouette
      ctx.fillStyle = '#44403c';
      ctx.beginPath();
      ctx.moveTo(520, GRID_ORIGIN_Y);
      ctx.lineTo(630, 22);
      ctx.lineTo(690, 22);
      ctx.lineTo(800, GRID_ORIGIN_Y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(634, 22, 52, 8);
    } else {
      // Jungle temple ruins
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(540, GRID_ORIGIN_Y - 54, 140, 54);
      ctx.fillRect(565, GRID_ORIGIN_Y - 78, 90, 24);
      ctx.fillRect(585, GRID_ORIGIN_Y - 96, 50, 18);
    }
  } else if (wId === 'kung_fu_world' || wId === 'heian_era' || wId === 'spring_festival' || wId === 'lunar_rainbow_market') {
    // Misty Eastern mountains & distant pagoda silhouettes
    for (let k = 0; k < 5; k++) {
      const mx = 180 + k * 230;
      ctx.fillStyle = darkenHex(th.ridgeCol, 0.25);
      ctx.beginPath();
      ctx.arc(mx + 80, GRID_ORIGIN_Y, 110, Math.PI, 0);
      ctx.fill();
    }
    const px = 780;
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(px - 22, GRID_ORIGIN_Y - 70, 44, 70);
    ctx.beginPath();
    ctx.moveTo(px - 40, GRID_ORIGIN_Y - 70);
    ctx.quadraticCurveTo(px, GRID_ORIGIN_Y - 94, px + 40, GRID_ORIGIN_Y - 70);
    ctx.fill();
  } else if (wId === 'steam_age' || wId === 'halloween_fan_world') {
    // Industrial factory skyline & smokestacks
    for (let k = 0; k < 8; k++) {
      const bx = 180 + k * 140;
      ctx.fillStyle = '#292524';
      ctx.fillRect(bx, GRID_ORIGIN_Y - 54, 90, 54);
      ctx.fillRect(bx + 18, GRID_ORIGIN_Y - 94, 14, 40);
      ctx.fillRect(bx + 56, GRID_ORIGIN_Y - 86, 12, 32);
    }
  } else if (wId === 'renaissance_age') {
    // Classical dome & marble colonnade
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(360, GRID_ORIGIN_Y - 46, 540, 46);
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(630, GRID_ORIGIN_Y - 46, 48, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e7d5b8';
    for (let cx = 380; cx <= 880; cx += 48) {
      ctx.fillRect(cx, GRID_ORIGIN_Y - 44, 12, 44);
    }
  } else if (wId === 'moon_base_z' || wId === 'galactic_space' || wId === 'parallel_universe_41' || wId === 'parallel_universe_42') {
    // Starfield + cratered/crystalline horizon
    for (let i = 0; i < 60; i++) {
      const sx = ((Math.sin(i * 19.3) * 43758) % 1 + 1) % 1 * CANVAS_W;
      const sy = ((Math.sin(i * 73.1) * 43758) % 1 + 1) % 1 * (GRID_ORIGIN_Y - 12);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1.2, i % 4 === 0 ? 2 : 1.2);
    }
    if (wId === 'moon_base_z') {
      // Orbital station silhouette in upper left
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(360, 32, 62, 7);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(344, 22, 16, 26);
      ctx.fillRect(422, 22, 16, 26);
    }
  } else if (wId === 'underwater_world' || wId === 'abyssal_subaquatic') {
    // Distant reefs / abyssal rock spires & sunken ship
    for (let k = 0; k < 6; k++) {
      const rx = 200 + k * 190;
      ctx.fillStyle = wId === 'abyssal_subaquatic' ? '#041226' : '#0e7490';
      ctx.beginPath();
      ctx.moveTo(rx, GRID_ORIGIN_Y);
      ctx.lineTo(rx + 36, GRID_ORIGIN_Y - 64 - (k % 2) * 20);
      ctx.lineTo(rx + 74, GRID_ORIGIN_Y);
      ctx.closePath();
      ctx.fill();
    }
    if (wId === 'underwater_world') {
      // Sunken ship wreck
      ctx.save();
      ctx.translate(880, GRID_ORIGIN_Y - 22);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(-54, -14, 108, 28);
      ctx.fillRect(-6, -54, 6, 42);
      ctx.restore();
    }
  } else if (wId === 'circus_world' || wId === 'anniversary_carnival' || wId === 'caliginous_carnival') {
    // Distant carnival tents & poles
    for (const tx of [340, 680, 980]) {
      ctx.fillStyle = wId === 'caliginous_carnival' ? '#3b0764' : '#dc2626';
      ctx.beginPath();
      ctx.moveTo(tx - 60, GRID_ORIGIN_Y);
      ctx.lineTo(tx, GRID_ORIGIN_Y - 72);
      ctx.lineTo(tx + 60, GRID_ORIGIN_Y);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Suburban / Park / Fairy / Secret Realms gentle horizon hills
    for (let k = 0; k < 7; k++) {
      const hx = 170 + k * 165;
      ctx.fillStyle = th.ridgeCol;
      ctx.beginPath();
      ctx.arc(hx, GRID_ORIGIN_Y, 88, Math.PI, 0);
      ctx.fill();
    }
  }

  // Rolling foreground ridge + world parapet trim
  ctx.fillStyle = th.ridgeCol;
  ctx.beginPath();
  ctx.moveTo(0, GRID_ORIGIN_Y);
  for (let x = 0; x <= CANVAS_W + 120; x += 120) {
    ctx.lineTo(x, GRID_ORIGIN_Y - 18 - Math.abs(Math.sin(x * 0.015)) * 14);
  }
  ctx.lineTo(CANVAS_W, GRID_ORIGIN_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = makeLinearShade(ctx, 0, GRID_ORIGIN_Y - 14, 0, GRID_ORIGIN_Y, th.parapetCol);
  ctx.fillRect(0, GRID_ORIGIN_Y - 14, CANVAS_W, 14);
  ctx.fillStyle = darkenHex(th.parapetCol, 0.4);
  ctx.fillRect(0, GRID_ORIGIN_Y - 3, CANVAS_W, 3);
}

// ==========================================
// 2. LIVE ANIMATED "ESCENA VIVA" OVERLAY (60 FPS, ZERO ALLOCATIONS)
// ==========================================
export function renderLiveSceneOverlay(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulationState,
): void {
  const t = sim.battleTime;
  const th = getWorldTheme(sim.worldId);
  const wId = sim.worldId;

  const effectiveTod = sim.workshopTimeOfDay ?? sim.timeOfDay;
  // Celestial Body Layer
  if (effectiveTod === 'storm') {
    // Dark storm clouds + occasional distant lightning pulse
    const flash = Math.sin(t * 2.1) > 0.94 ? 0.25 : 0;
    if (flash > 0) {
      ctx.fillStyle = `rgba(224,242,254,${flash})`;
      ctx.fillRect(0, 0, CANVAS_W, GRID_ORIGIN_Y);
    }
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    for (let c = 0; c < 6; c++) {
      const cx = ((c * 240 + t * 22) % (CANVAS_W + 180)) - 90;
      const cy = 22 + (c % 2) * 14;
      ctx.beginPath();
      ctx.arc(cx - 20, cy + 4, 18, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy - 4, 24, 0, Math.PI * 2);
      ctx.arc(cx + 28, cy + 4, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (effectiveTod === 'sunset') {
    const sx = CANVAS_W - 180;
    const sy = GRID_ORIGIN_Y - 18;
    ctx.fillStyle = 'rgba(251,146,60,0.28)';
    ctx.beginPath();
    ctx.arc(sx, sy, 48, Math.PI, 0);
    ctx.fill();
    drawShadedCircle(ctx, sx, sy, 28, '#fb923c', '#facc15', 0, false);
  } else if (th.celestial === 'earth') {
    // Moon Base Z: GIANT BLUE EARTH IN THE SKY (NO MOON!)
    const ex = CANVAS_W - 180;
    const ey = 54;
    drawShadedCircle(ctx, ex, ey, 40, '#0284c7', '#0c4a6e', 1.8, false);
    // Continents
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(ex - 12, ey - 8, 12, 8, 0.3, 0, Math.PI * 2);
    ctx.ellipse(ex + 14, ey + 10, 10, 13, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Swirling white cloud band
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(ex + Math.sin(t * 0.4) * 6, ey - 14, 24, 5, -0.15, 0, Math.PI * 2);
    ctx.ellipse(ex - Math.cos(t * 0.35) * 5, ey + 6, 20, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Passing satellite
    const satX = ((t * 36) % (CANVAS_W + 120)) - 60;
    const satY = 26 + Math.sin(t * 1.4) * 6;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(satX - 6, satY - 3, 12, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(satX - 18, satY - 2, 10, 4);
    ctx.fillRect(satX + 8, satY - 2, 10, 4);
  } else if (th.celestial === 'aurora') {
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(220, 38);
    ctx.bezierCurveTo(450, 16 + Math.sin(t) * 14, 720, 64 + Math.cos(t) * 14, 1060, 30);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
  } else if (th.celestial === 'glitch_rift') {
    const rx = CANVAS_W - 220;
    const ry = 48;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(rx - 30 + Math.sin(t * 7) * 3, ry - 20);
    ctx.lineTo(rx, ry + 4);
    ctx.lineTo(rx + 28, ry - 14);
    ctx.stroke();
    ctx.strokeStyle = '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(rx - 24, ry - 14);
    ctx.lineTo(rx + 4 + Math.cos(t * 8) * 3, ry + 8);
    ctx.lineTo(rx + 34, ry - 8);
    ctx.stroke();
  } else if (th.celestial === 'nebula_planets') {
    drawShadedCircle(ctx, CANVAS_W - 155, 48, 26, '#a855f7', '#4c1d95', 0, false);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(CANVAS_W - 155, 48, 46, 10, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (th.celestial === 'underwater_rays') {
    ctx.save();
    ctx.fillStyle = 'rgba(186,230,253,0.14)';
    for (let i = 0; i < 4; i++) {
      const rx = 240 + i * 240 + Math.sin(t * 0.7 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 34, 0);
      ctx.lineTo(rx + 78, GRID_ORIGIN_Y);
      ctx.lineTo(rx - 20, GRID_ORIGIN_Y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (th.celestial === 'abyssal_surface') {
    // Glowing jellyfish drifting
    for (let i = 0; i < 4; i++) {
      const jx = 260 + i * 250 + Math.sin(t * 0.8 + i) * 16;
      const jy = 52 + Math.cos(t * 1.1 + i * 2) * 14;
      ctx.fillStyle = 'rgba(45,212,191,0.55)';
      ctx.beginPath();
      ctx.arc(jx, jy, 10, Math.PI, 0);
      ctx.fill();
    }
  } else if (effectiveTod !== 'day' || th.celestial === 'moon') {
    const mx = CANVAS_W - 140;
    const my = 44;
    drawShadedCircle(ctx, mx, my, 23, '#fef9c3', '#fde68a', 0, false);
  } else {
    const sx = CANVAS_W - 140;
    const sy = 44;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + t * 0.25;
      drawPointedPetal(ctx, sx, sy, a, 36, 6, 'rgba(253,224,71,0.45)', 'transparent', 'transparent', 0);
    }
    drawShadedCircle(ctx, sx, sy, 23, '#fde047', '#facc15', 0, false);
  }

  // World-Specific Live Animated Action ("Escena Viva")
  if (wId === 'wild_west') {
    // Steam train puffing across desert canyon + spinning windmill
    const tx = ((t * 58) % (CANVAS_W + 220)) - 140;
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(tx, GRID_ORIGIN_Y - 26, 48, 14);
    ctx.fillRect(tx + 54, GRID_ORIGIN_Y - 24, 34, 12);
    ctx.fillStyle = '#e7e5e4';
    ctx.beginPath();
    ctx.arc(tx + 38, GRID_ORIGIN_Y - 34 - ((t * 14) % 14), 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (wId === 'pirate_seas' || wId === 'big_wave_beach') {
    // Animated gulls & rocking horizon waves
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const gx = ((t * 44 + i * 320) % (CANVAS_W + 80)) - 40;
      const gy = 38 + i * 16 + Math.sin(t * 4 + i) * 5;
      ctx.beginPath();
      ctx.moveTo(gx - 8, gy);
      ctx.quadraticCurveTo(gx - 3, gy - 6, gx, gy);
      ctx.quadraticCurveTo(gx + 3, gy - 6, gx + 8, gy);
      ctx.stroke();
    }
  } else if (wId === 'far_future' || wId === 'modern_expanded') {
    // Flying hover cars / city traffic glints
    for (let i = 0; i < 4; i++) {
      const vx = ((t * (70 + i * 18) + i * 260) % (CANVAS_W + 100)) - 50;
      const vy = 44 + (i % 3) * 20;
      ctx.fillStyle = i % 2 === 0 ? '#22d3ee' : '#f43f5e';
      ctx.fillRect(vx, vy, 18, 5);
    }
  } else if (wId === 'neon_mixtape_tour') {
    // Pulsing equalizer bars across skyline
    for (let k = 0; k < 18; k++) {
      const bh = 12 + Math.abs(Math.sin(t * 6 + k * 0.7)) * 34;
      ctx.fillStyle = k % 2 === 0 ? 'rgba(247,37,133,0.45)' : 'rgba(0,245,212,0.45)';
      ctx.fillRect(210 + k * 54, GRID_ORIGIN_Y - bh, 18, bh);
    }
  } else if (wId === 'jurassic_marsh') {
    // Erupting volcano embers + distant dinosaur silhouette walking
    const dx = ((t * 22) % (CANVAS_W + 140)) - 70;
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.ellipse(dx, GRID_ORIGIN_Y - 22, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(dx + 12, GRID_ORIGIN_Y - 40, 5, 20);
    drawFlameTongue(ctx, 660, 20, 12, 18 + Math.sin(t * 8) * 5, '#f97316', '#fde047', '#9a3412');
  } else if (wId === 'medieval_kingdom') {
    // Distant silhouettes of dueling knights & waving banners
    for (let k = 0; k < 3; k++) {
      const kx = 320 + k * 280;
      const clash = Math.sin(t * 5 + k) * 4;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(kx - 14 + clash, GRID_ORIGIN_Y - 30, 8, 16);
      ctx.fillRect(kx + 8 - clash, GRID_ORIGIN_Y - 30, 8, 16);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(kx - 8 + clash, GRID_ORIGIN_Y - 24);
      ctx.lineTo(kx + 2, GRID_ORIGIN_Y - 34);
      ctx.moveTo(kx + 10 - clash, GRID_ORIGIN_Y - 24);
      ctx.lineTo(kx, GRID_ORIGIN_Y - 34);
      ctx.stroke();
    }
  } else if (wId === 'caliginous_carnival') {
    // Rotating Ferris wheel in misty background
    const fx = 580;
    const fy = 68;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(fx, fy, 42, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + t * 0.45;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(a) * 42, fy + Math.sin(a) * 42);
      ctx.stroke();
    }
  } else if (wId === 'steam_age' || wId === 'halloween_fan_world') {
    // Steam clouds & welding sparks / steampunk airship
    const ax = ((t * 28) % (CANVAS_W + 140)) - 70;
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(ax, 42, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(226,232,240,0.45)';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(240 + k * 240, 32 - ((t * 16 + k * 5) % 24), 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (wId === 'sky_city') {
    // Cruising biplanes
    const px = ((t * 68) % (CANVAS_W + 120)) - 60;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px, 46, 26, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(px + 6, 38, 12, 3);
  } else if (wId === 'lunar_rainbow_market' || wId === 'spring_festival' || wId === 'heian_era' || wId === 'kung_fu_world') {
    // Floating sky lanterns / falling sakura petals
    for (let i = 0; i < 6; i++) {
      const lx = 200 + i * 170 + Math.sin(t + i) * 14;
      const ly = ((95 - t * 14 - i * 17) % 90 + 90) % 90 + 10;
      ctx.fillStyle = wId === 'heian_era' ? '#fbcfe8' : '#fb923c';
      ctx.beginPath();
      ctx.arc(lx, ly, wId === 'heian_era' ? 3.5 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (wId === 'haunting_halloween' || wId === 'fairy_forest') {
    // Bats or fireflies
    for (let i = 0; i < 6; i++) {
      const bx = ((t * 34 + i * 180) % (CANVAS_W + 80)) - 40;
      const by = 32 + Math.sin(t * 3 + i * 2) * 18;
      ctx.fillStyle = wId === 'fairy_forest' ? '#bef264' : '#09090b';
      ctx.beginPath();
      ctx.arc(bx, by, wId === 'fairy_forest' ? 2.5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (wId === 'parkour_party') {
    // Leaping parkour silhouettes
    const px = ((t * 82) % (CANVAS_W + 100)) - 50;
    const py = GRID_ORIGIN_Y - 38 - Math.abs(Math.sin(t * 4)) * 22;
    ctx.fillStyle = '#00f5d4';
    ctx.fillRect(px, py, 8, 16);
  } else if (wId === 'anniversary_carnival' || wId === 'childrens_playpark' || wId === 'circus_world') {
    // Rising party balloons / spotlights
    for (let i = 0; i < 5; i++) {
      const bx = 220 + i * 200 + Math.sin(t + i) * 12;
      const by = ((105 - t * 18 - i * 21) % 95 + 95) % 95 + 10;
      ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Gentle drifting clouds (Modern, Renaissance, Snow, Lost City)
    const cloudShift = (t * 10) % (CANVAS_W + 240);
    ctx.fillStyle = sim.timeOfDay === 'night' ? 'rgba(148,163,184,0.14)' : 'rgba(255,255,255,0.42)';
    for (let c = 0; c < 4; c++) {
      const cx = ((c * 320 + cloudShift) % (CANVAS_W + 220)) - 110;
      const cy = 28 + (c % 2) * 16;
      ctx.beginPath();
      ctx.arc(cx - 16, cy + 2, 11, 0, Math.PI * 2);
      ctx.arc(cx, cy - 3, 15, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy + 2, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ==========================================
// 3. TEXTURED FLOOR TILES FOR ALL 38 WORLDS (CACHED IN OffscreenCanvas)
// ==========================================
export function drawWorldTile(
  ctx: CanvasRenderingContext2D,
  worldId: string,
  r: number,
  c: number,
  x: number,
  y: number,
  hasWater: boolean,
  tileStyle?: 'default' | 'checker' | 'ice' | 'lava' | 'neon',
): void {
  const th = getWorldTheme(worldId);
  const even = (r + c) % 2 === 0;

  if (hasWater) {
    ctx.fillStyle = even ? th.waterA : th.waterB;
    ctx.fillRect(x, y, CELL_W, CELL_H);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 26);
    ctx.quadraticCurveTo(x + 30, y + 20, x + 48, y + 26);
    ctx.stroke();
    return;
  }

  if (tileStyle && tileStyle !== 'default') {
    if (tileStyle === 'checker') {
      ctx.fillStyle = even ? '#f8fafc' : '#1e293b';
      ctx.fillRect(x, y, CELL_W, CELL_H);
      ctx.strokeStyle = even ? 'rgba(15,23,42,0.2)' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 1, y + 1, CELL_W - 2, CELL_H - 2);
      return;
    }
    if (tileStyle === 'ice') {
      ctx.fillStyle = even ? '#cffafe' : '#bae6fd';
      ctx.fillRect(x, y, CELL_W, CELL_H);
      ctx.strokeStyle = 'rgba(14,116,144,0.32)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 1, y + 1, CELL_W - 2, CELL_H - 2);
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 20);
      ctx.lineTo(x + 42, y + 36);
      ctx.lineTo(x + 28, y + 66);
      ctx.stroke();
      return;
    }
    if (tileStyle === 'lava') {
      ctx.fillStyle = even ? '#450a0a' : '#292524';
      ctx.fillRect(x, y, CELL_W, CELL_H);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 2, y + 2, CELL_W - 4, CELL_H - 4);
      ctx.strokeStyle = 'rgba(250,204,21,0.45)';
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 18);
      ctx.lineTo(x + CELL_W * 0.55, y + CELL_H * 0.52);
      ctx.lineTo(x + CELL_W - 14, y + CELL_H - 18);
      ctx.stroke();
      return;
    }
    if (tileStyle === 'neon') {
      ctx.fillStyle = even ? '#13072e' : '#090218';
      ctx.fillRect(x, y, CELL_W, CELL_H);
      ctx.strokeStyle = even ? '#00f5d4' : '#f72585';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, CELL_W - 8, CELL_H - 8);
      ctx.fillStyle = even ? 'rgba(0,245,212,0.1)' : 'rgba(247,37,133,0.1)';
      ctx.fillRect(x + 8, y + 8, CELL_W - 16, CELL_H - 16);
      return;
    }
  }

  ctx.fillStyle = even ? th.tileA : th.tileB;
  ctx.fillRect(x, y, CELL_W, CELL_H);
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, CELL_W - 1, CELL_H - 1);

  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = th.tileGrain;
  ctx.fillStyle = th.tileDetail;
  ctx.lineWidth = 1.4;

  switch (worldId) {
    case 'ancient_egypt': {
      // Sandstone slab bevel + subtle hieroglyph symbol
      ctx.strokeRect(x + 4, y + 4, CELL_W - 8, CELL_H - 8);
      if ((r + c) % 3 === 0) {
        ctx.beginPath();
        ctx.arc(x + CELL_W * 0.5, y + CELL_H * 0.5, 8, 0, Math.PI * 2);
        ctx.moveTo(x + CELL_W * 0.5, y + CELL_H * 0.5 + 8);
        ctx.lineTo(x + CELL_W * 0.5, y + CELL_H * 0.5 + 16);
        ctx.stroke();
      }
      break;
    }
    case 'pirate_seas':
    case 'sky_city': {
      // Wood planks or steel sky deck rivets
      for (let py = y + 22; py < y + CELL_H; py += 26) {
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + CELL_W, py);
        ctx.stroke();
      }
      ctx.fillRect(x + 8, y + 8, 4, 4);
      ctx.fillRect(x + CELL_W - 12, y + CELL_H - 12, 4, 4);
      break;
    }
    case 'far_future':
    case 'galactic_space':
    case 'parallel_universe_42': {
      // Glowing hex/circuit trim
      ctx.strokeStyle = th.tileDetail;
      ctx.strokeRect(x + 7, y + 7, CELL_W - 14, CELL_H - 14);
      ctx.fillRect(x + CELL_W / 2 - 4, y + 4, 8, 4);
      break;
    }
    case 'neon_mixtape_tour': {
      // Synthwave fuchsia/cyan grid lines
      ctx.globalAlpha = 0.52;
      ctx.strokeStyle = even ? '#f72585' : '#00f5d4';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(x + 3, y + 3, CELL_W - 6, CELL_H - 6);
      break;
    }
    case 'moon_base_z':
    case 'desert_world':
    case 'wild_west': {
      // Craters / sand ripples / desert cracks
      ctx.beginPath();
      ctx.arc(x + 28 + (r * 11) % 30, y + 34 + (c * 13) % 30, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 14, y + CELL_H - 18);
      ctx.quadraticCurveTo(x + CELL_W / 2, y + CELL_H - 28, x + CELL_W - 14, y + CELL_H - 16);
      ctx.stroke();
      break;
    }
    case 'dark_ages':
    case 'medieval_kingdom':
    case 'lost_city':
    case 'secret_realms':
    case 'haunting_halloween': {
      // Cobblestones + runes/moss/cracks
      ctx.strokeRect(x + 6, y + 6, CELL_W * 0.44, CELL_H * 0.42);
      ctx.strokeRect(x + CELL_W * 0.5, y + CELL_H * 0.48, CELL_W * 0.42, CELL_H * 0.44);
      if (worldId === 'secret_realms') {
        ctx.strokeStyle = '#e0aaff';
        ctx.beginPath();
        ctx.arc(x + CELL_W / 2, y + CELL_H / 2, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'frostbite_caves':
    case 'holiday_mashup':
    case 'snow_seek_spring': {
      if (worldId === 'holiday_mashup' && r === 2) {
        // Red festive carpet down center lane
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x, y + 10, CELL_W, CELL_H - 20);
      } else {
        // Ice fracture lines & snow sparkle
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 18);
        ctx.lineTo(x + 36, y + 34);
        ctx.lineTo(x + 26, y + 54);
        ctx.stroke();
      }
      break;
    }
    case 'renaissance_age':
    case 'kung_fu_world':
    case 'heian_era': {
      // Marble diamond inlay or zen sand raked lines
      if (worldId === 'heian_era') {
        for (let wy = y + 18; wy < y + CELL_H; wy += 16) {
          ctx.beginPath();
          ctx.moveTo(x + 8, wy);
          ctx.lineTo(x + CELL_W - 8, wy);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(x + CELL_W / 2, y + 12);
        ctx.lineTo(x + CELL_W - 14, y + CELL_H / 2);
        ctx.lineTo(x + CELL_W / 2, y + CELL_H - 12);
        ctx.lineTo(x + 14, y + CELL_H / 2);
        ctx.closePath();
        ctx.stroke();
      }
      break;
    }
    case 'parallel_universe_41': {
      ctx.strokeStyle = '#00f5d4';
      ctx.strokeRect(x + 4, y + 4, CELL_W - 8, CELL_H - 8);
      ctx.strokeStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 14);
      ctx.lineTo(x + CELL_W - 18, y + CELL_H - 16);
      ctx.stroke();
      break;
    }
    case 'modern_expanded':
    case 'parkour_party': {
      // Asphalt lane stripes / rooftop safety stripes
      if (r === 2) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + 18, y + CELL_H / 2 - 4, CELL_W - 36, 8);
      }
      break;
    }
    case 'steam_age':
    case 'halloween_fan_world': {
      // Metal riveted industrial grating
      drawRivetedPlate(ctx, x + 6, y + 6, CELL_W - 12, CELL_H - 12, 4, 'transparent', th.tileGrain, 1.2);
      break;
    }
    default: {
      // Textured turf tufts / petals / sparkles
      ctx.beginPath();
      ctx.moveTo(x + 18, y + CELL_H - 16);
      ctx.lineTo(x + 14, y + CELL_H - 26);
      ctx.moveTo(x + 21, y + CELL_H - 16);
      ctx.lineTo(x + 24, y + CELL_H - 25);
      ctx.stroke();
      ctx.fillRect(x + CELL_W - 22, y + 18, 5, 5);
      break;
    }
  }
  ctx.restore();
}
