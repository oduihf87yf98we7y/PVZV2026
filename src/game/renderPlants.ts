import { PLANTS_DB } from './plantsData';
import { CELL_H } from './rules';
import {
  SpriteDrawOpts,
  darkenHex,
  drawArticulatedEyes,
  drawBezierLeafBase,
  drawBotanicalLeaf,
  drawBruiseCracks,
  drawContactShadow,
  drawFlameTongue,
  drawHydraulicPiston,
  drawOrganicMushroom,
  drawPeashooterHead,
  drawPointedPetal,
  drawRibbedFruitBody,
  drawRivetedPlate,
  drawShadedCircle,
  drawShadedRoundRect,
  drawSwayingStem,
  drawTaperedLimb,
  lightenHex,
  makeLinearShade,
  makeRadialShade,
} from './renderTypes';
import type { PlantId } from './types';

// Complete 168-plant palette table (enforced exhaustively by Record<PlantId, ...>)
export const PLANT_PALETTE: Record<PlantId, [string, string, string]> = {
  // Base (18)
  sunflower: ['#facc15', '#78350f', '#22c55e'],
  peashooter: ['#4ade80', '#16a34a', '#14532d'],
  wallnut: ['#d97706', '#92400e', '#451a03'],
  potatomine: ['#b45309', '#78350f', '#ef4444'],
  bonkchoy: ['#86efac', '#16a34a', '#14532d'],
  celerystalker: ['#bef264', '#4d7c0f', '#365314'],
  starfruit: ['#fde047', '#eab308', '#ca8a04'],
  dandelion: ['#fef08a', '#f8fafc', '#22c55e'],
  goopeashooter: ['#a855f7', '#581c87', '#3b0764'],
  pumpkin: ['#fb923c', '#c2410c', '#7c2d12'],
  lightningreed: ['#38bdf8', '#0284c7', '#22c55e'],
  thymewarp: ['#f472b6', '#be185d', '#86efac'],
  sunshroom: ['#fde047', '#a855f7', '#f59e0b'],
  scaredyshroom: ['#c084fc', '#6b21a8', '#e9d5ff'],
  fumeshroom: ['#9333ea', '#581c87', '#d8b4fe'],
  puffshroom: ['#a78bfa', '#5b21b6', '#f3e8ff'],
  infinut: ['#22d3ee', '#0891b2', '#cffafe'],
  tangerine: ['#fb923c', '#ea580c', '#22c55e'],
  // Botanical (8)
  hura_dynamite: ['#f97316', '#7c2d12', '#fef08a'],
  sticky_dew: ['#a3e635', '#4d7c0f', '#ecfccb'],
  welwitschia_mirage: ['#f59e0b', '#78350f', '#38bdf8'],
  rose_of_jericho: ['#d6d3d1', '#78716c', '#16a34a'],
  dodder_link: ['#facc15', '#ea580c', '#7c2d12'],
  horsetail_rod: ['#22c55e', '#0f766e', '#bae6fd'],
  pitcher_pit: ['#4ade80', '#9f1239', '#881337'],
  mangrove_breaker: ['#15803d', '#78350f', '#14532d'],
  // Tactical (25)
  rhizome_clover: ['#4ade80', '#16a34a', '#fde047'],
  resonator_bamboo: ['#86efac', '#15803d', '#38bdf8'],
  capacitor_nopal: ['#22c55e', '#14532d', '#facc15'],
  symbiotic_orchid: ['#f472b6', '#db2777', '#fdf2f8'],
  voltaic_vine: ['#22c55e', '#38bdf8', '#0284c7'],
  hydraulic_cucumber: ['#4ade80', '#0ea5e9', '#15803d'],
  orbit_thistle: ['#c084fc', '#22c55e', '#a855f7'],
  gravimetric_elder: ['#6366f1', '#312e81', '#a855f7'],
  spiral_fern: ['#34d399', '#059669', '#064e3b'],
  cluster_pineapple: ['#facc15', '#b45309', '#16a34a'],
  slip_moss: ['#2dd4bf', '#0f766e', '#99f6e4'],
  catapult_liana: ['#84cc16', '#3f6212', '#78350f'],
  ink_puffball: ['#475569', '#0f172a', '#cbd5e1'],
  sinkhole_tule: ['#14532d', '#78350f', '#365314'],
  polar_gentian: ['#60a5fa', '#1d4ed8', '#e0f2fe'],
  echo_cypress: ['#166534', '#064e3b', '#38bdf8'],
  hollowthorn_acacia: ['#854d0e', '#451a03', '#ef4444'],
  portal_lotus: ['#38bdf8', '#f97316', '#f472b6'],
  bulwark_baobab: ['#a16207', '#451a03', '#22c55e'],
  mimosa_pudica: ['#f9a8d4', '#16a34a', '#be185d'],
  luminous_mycelium: ['#a5f3fc', '#0ea5e9', '#e0f2fe'],
  sonar_shroom: ['#38bdf8', '#0369a1', '#e0f2fe'],
  sulfur_shroom: ['#facc15', '#a16207', '#fef08a'],
  floral_mill: ['#f8fafc', '#cbd5e1', '#38bdf8'],
  ash_flower: ['#f97316', '#7f1d1d', '#fde047'],
  // Final (3)
  snapdragon: ['#ef4444', '#16a34a', '#facc15'],
  cattail: ['#f472b6', '#9a3412', '#22c55e'],
  brawny_pea: ['#22c55e', '#15803d', '#fde047'],
  // Expansion ALPHA 26 (46)
  twin_sunflower: ['#facc15', '#78350f', '#fde047'],
  cherry_bomb: ['#dc2626', '#7f1d1d', '#22c55e'],
  jalapeno: ['#ef4444', '#991b1b', '#22c55e'],
  squash: ['#84cc16', '#3f6212', '#d9f99d'],
  tall_nut: ['#b45309', '#78350f', '#fde68a'],
  torchwood: ['#ea580c', '#78350f', '#fde047'],
  spikeweed: ['#4d7c0f', '#365314', '#bef264'],
  spikerock: ['#64748b', '#334155', '#e2e8f0'],
  melon_pult: ['#4ade80', '#15803d', '#166534'],
  winter_melon: ['#38bdf8', '#0284c7', '#e0f2fe'],
  kernel_pult: ['#fde047', '#ca8a04', '#22c55e'],
  cabbage_pult: ['#86efac', '#16a34a', '#dcfce7'],
  magnet_shroom: ['#ef4444', '#94a3b8', '#f8fafc'],
  blover: ['#4ade80', '#16a34a', '#bbf7d0'],
  gold_bloom: ['#fde047', '#d97706', '#fef9c3'],
  cob_cannon: ['#facc15', '#15803d', '#94a3b8'],
  solar_ivy: ['#a3e635', '#65a30d', '#fde047'],
  magma_pepper: ['#ef4444', '#991b1b', '#22c55e'],
  crystal_fern: ['#16a34a', '#14532d', '#bae6fd'],
  bamboo_cannon: ['#22c55e', '#14532d', '#86efac'],
  frost_mint: ['#7dd3fc', '#0369a1', '#f0f9ff'],
  amber_sap: ['#f59e0b', '#92400e', '#fef08a'],
  sonic_bell: ['#818cf8', '#3730a3', '#e0e7ff'],
  void_lotus: ['#7e22ce', '#3b0764', '#e9d5ff'],
  thorn_brier: ['#be123c', '#4c0519', '#84cc16'],
  chrono_sage: ['#2dd4bf', '#115e59', '#facc15'],
  prism_tulip: ['#d946ef', '#16a34a', '#fde047'],
  coral_wall: ['#0d9488', '#115e59', '#99f6e4'],
  gear_nut: ['#92400e', '#451a03', '#22c55e'],
  lantern_berry: ['#f97316', '#16a34a', '#fef08a'],
  quake_root: ['#92400e', '#451a03', '#f59e0b'],
  plasma_pod: ['#22c55e', '#15803d', '#e879f9'],
  mist_moss: ['#86efac', '#166534', '#e2e8f0'],
  mirror_leaf: ['#a7f3d0', '#065f46', '#f0fdfa'],
  venom_nettle: ['#84cc16', '#365314', '#a855f7'],
  wind_reed: ['#6ee7b7', '#047857', '#d1fae5'],
  star_anise: ['#b45309', '#451a03', '#fde68a'],
  iron_oak: ['#78350f', '#451a03', '#16a34a'],
  nectar_cup: ['#fbbf24', '#b45309', '#f472b6'],
  bolt_cactus: ['#16a34a', '#065f46', '#facc15'],
  shadow_rose: ['#4c1d95', '#1e1b4b', '#c084fc'],
  spring_onion: ['#a3e635', '#15803d', '#f8fafc'],
  lava_lichen: ['#ef4444', '#7f1d1d', '#fde047'],
  bubble_kelp: ['#0d9488', '#115e59', '#cffafe'],
  rune_thistle: ['#8b5cf6', '#4c1d95', '#38bdf8'],
  confetti_pop: ['#f472b6', '#db2777', '#fde047'],
  // Grupo 6 — Tienda de Crazy Dave (12)
  laser_bean: ['#84cc16', '#3f6212', '#ef4444'],
  electric_peashooter: ['#38bdf8', '#1d4ed8', '#a5f3fc'],
  guacodile: ['#65a30d', '#365314', '#bef264'],
  banana_launcher: ['#facc15', '#a16207', '#fef08a'],
  bloomerang: ['#2dd4bf', '#0f766e', '#99f6e4'],
  chard_guard: ['#4ade80', '#166534', '#bbf7d0'],
  shrinking_violet: ['#a855f7', '#581c87', '#e879f9'],
  moonflower: ['#6366f1', '#1e1b4b', '#fde047'],
  shadow_peashooter: ['#4c1d95', '#0f172a', '#c084fc'],
  tile_turnip: ['#d946ef', '#701a75', '#22d3ee'],
  sun_bean: ['#fde047', '#ca8a04', '#fef9c3'],
  obsidian_fig: ['#5b21b6', '#312e81', '#fb923c'],
  // Grupo 7 — Plantas de Autor (#113–#117)
  specter_rose: ['#38bdf8', '#4c1d95', '#c084fc'],
  aran_kaboom: ['#3b82f6', '#1e3a8a', '#67e8f9'],
  guardian_potato: ['#d97706', '#0ea5e9', '#38bdf8'],
  pen_ka: ['#22c55e', '#14532d', '#fde047'],
  glacier_shroom: ['#38bdf8', '#0284c7', '#e0f2fe'],
  // Grupo 8 — Expansión Maestra Final (#118–#165)
  imitater: ['#e2e8f0', '#94a3b8', '#f8fafc'],
  cloud_cauliflower: ['#f8fafc', '#16a34a', '#cbd5e1'],
  artichoke_guard: ['#65a30d', '#3f6212', '#a855f7'],
  night_dahlia: ['#7e22ce', '#3b0764', '#fde047'],
  flamethrower_chili: ['#ef4444', '#991b1b', '#f97316'],
  ink_blackberry: ['#312e81', '#1e1b4b', '#818cf8'],
  mantis_orchid: ['#a3e635', '#3f6212', '#f472b6'],
  snooze_shroom: ['#c084fc', '#6b21a8', '#e9d5ff'],
  popcorn_maize: ['#facc15', '#b45309', '#fef9c3'],
  zucchini_mortar: ['#15803d', '#14532d', '#86efac'],
  sap_peashooter: ['#f59e0b', '#92400e', '#fef08a'],
  killer_sunflower: ['#f97316', '#7c2d12', '#facc15'],
  sprouting_avocado: ['#65a30d', '#365314', '#78350f'],
  stink_rafflesia: ['#be123c', '#4c0519', '#fde68a'],
  drum_beet: ['#e11d48', '#881337', '#22c55e'],
  frost_blueberry: ['#38bdf8', '#0369a1', '#e0f2fe'],
  healing_lotus: ['#f9a8d4', '#16a34a', '#fef9c3'],
  wasabi_root: ['#84cc16', '#3f6212', '#bef264'],
  blowgun_bamboo: ['#22c55e', '#14532d', '#a3e635'],
  seed_watermelon: ['#16a34a', '#14532d', '#ef4444'],
  tactical_gatling_pea: ['#4ade80', '#15803d', '#f97316'],
  winter_snowdrop: ['#e0f2fe', '#0284c7', '#7dd3fc'],
  ember_poppy: ['#dc2626', '#7f1d1d', '#fb923c'],
  toxic_belladonna: ['#6b21a8', '#3b0764', '#a3e635'],
  prickly_pear_nopal: ['#16a34a', '#14532d', '#e11d48'],
  lucky_clover: ['#22c55e', '#15803d', '#fde047'],
  tear_onion: ['#a855f7', '#581c87', '#7dd3fc'],
  cotton_plant: ['#f8fafc', '#78350f', '#e2e8f0'],
  dragon_pitaya: ['#ec4899', '#831843', '#84cc16'],
  coconut_palm: ['#92400e', '#451a03', '#22c55e'],
  pomegranate_pult: ['#dc2626', '#7f1d1d', '#fda4af'],
  screaming_mandrake: ['#d6b384', '#78350f', '#4ade80'],
  phoenix_flower: ['#f97316', '#9a3412', '#4f46e5'],
  rotobaga: ['#a855f7', '#581c87', '#fef3c7'],
  red_stinger: ['#ef4444', '#991b1b', '#fca5a5'],
  akee: ['#ef4444', '#b91c1c', '#fde047'],
  snow_pea: ['#38bdf8', '#0284c7', '#bae6fd'],
  chomper: ['#9333ea', '#581c87', '#f472b6'],
  cactus: ['#16a34a', '#14532d', '#f472b6'],
  cold_snapdragon: ['#38bdf8', '#0e7490', '#6ee7b7'],
  caulipower: ['#c084fc', '#6b21a8', '#22d3ee'],
  hypno_shroom: ['#ec4899', '#6b21a8', '#2dd4bf'],
  holly_barrier: ['#15803d', '#14532d', '#ef4444'],
  peanut: ['#d97706', '#78350f', '#4ade80'],
  sap_fling: ['#b45309', '#78350f', '#fbbf24'],
  pokra: ['#10b981', '#065f46', '#fb7185'],
  // Grupo 9 — Metrópolis Industrial (3 nuevas)
  metal_lettuce: ['#4ade80', '#94a3b8', '#38bdf8'],
  steam_potato: ['#d97706', '#64748b', '#e2e8f0'],
  mecha_pea: ['#b45309', '#4ade80', '#22d3ee'],
  // Grupo 10 — Expansión Tienda Crazy Dave (19 nuevas)
  gloom_shroom: ['#9333ea', '#4c1d95', '#e879f9'],
  twin_chili_shooter: ['#ef4444', '#991b1b', '#facc15'],
  dream_mist_orchid: ['#c084fc', '#6b21a8', '#f472b6'],
  agave_boomerang: ['#14b8a6', '#115e59', '#99f6e4'],
  thistle_down: ['#f8fafc', '#15803d', '#f472b6'],
  pulse_lotus: ['#38bdf8', '#15803d', '#f9a8d4'],
  bramble_peashooter: ['#22c55e', '#14532d', '#84cc16'],
  eclipse_sunflower: ['#f59e0b', '#312e81', '#fef08a'],
  aloe_sap_healer: ['#34d399', '#065f46', '#a7f3d0'],
  mandrake_root: ['#d6b384', '#78350f', '#22c55e'],
  electric_dragon_mouth: ['#38bdf8', '#0284c7', '#fef08a'],
  splinter_bamboo: ['#4ade80', '#166534', '#fde68a'],
  crystal_sunflower: ['#facc15', '#92400e', '#fef9c3'],
  spiky_pinecone: ['#92400e', '#451a03', '#15803d'],
  mist_hydrangea: ['#60a5fa', '#1e40af', '#bae6fd'],
  iron_thistle: ['#64748b', '#1e293b', '#c084fc'],
  acid_pitcher_plant: ['#a3e635', '#881337', '#bef264'],
  goo_nut: ['#a855f7', '#581c87', '#d8b4fe'],
  goo_dragon_mouth: ['#c026d3', '#4a044e', '#a3e635'],
  // Grupo 11 — 10 Nuevas Plantas de la Tienda Crazy Dave
  parsley: ['#16a34a', '#14532d', '#4ade80'],
  cilantro: ['#22c55e', '#15803d', '#bef264'],
  ultimate_snapdragon: ['#f97316', '#312e81', '#38bdf8'],
  acid_pineapple: ['#a3e635', '#3f6212', '#fef08a'],
  gloomy_orchid: ['#7e22ce', '#3b0764', '#e879f9'],
  golden_tomato: ['#facc15', '#b45309', '#fef08a'],
  ghost_pepper: ['#38bdf8', '#4c1d95', '#a5f3fc'],
  electric_rose: ['#e11d48', '#881337', '#fef08a'],
  whip_ivy: ['#10b981', '#064e3b', '#86efac'],
  lavender: ['#a855f7', '#581c87', '#e9d5ff'],
};

function drawCactusColumnRibbed(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
  outlineCol: string,
  thornPositions: number,
): void {
  drawShadedRoundRect(ctx, x - w * 0.5, y, w, h, w * 0.45, col, outlineCol, 2.3);
  ctx.strokeStyle = darkenHex(col, 0.36);
  ctx.lineWidth = 1.6;
  for (const fx of [-0.22, 0.22]) {
    ctx.beginPath();
    ctx.moveTo(x + fx * w, y + w * 0.25);
    ctx.lineTo(x + fx * w, y + h - w * 0.25);
    ctx.stroke();
  }
  // Golden/cream V-spine clusters along flanks
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < thornPositions; i++) {
    const ty = y + h * (0.18 + (i * 0.64) / Math.max(1, thornPositions - 1));
    ctx.beginPath();
    ctx.moveTo(x - w * 0.48, ty);
    ctx.lineTo(x - w * 0.68, ty - 3);
    ctx.moveTo(x - w * 0.48, ty);
    ctx.lineTo(x - w * 0.66, ty + 3);
    ctx.moveTo(x + w * 0.48, ty);
    ctx.lineTo(x + w * 0.68, ty - 3);
    ctx.moveTo(x + w * 0.48, ty);
    ctx.lineTo(x + w * 0.66, ty + 3);
    ctx.stroke();
  }
}

function drawDragonHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  s: number,
  bodyCol: string,
  snoutCol: string,
  crestCol: string,
  tipCol: string,
  darkOutline: string,
  isBlinking: boolean,
  attack: number,
): void {
  // Swept dragon scales/horns at back of crown
  for (const [ang, len, col] of [
    [-0.75, s * 0.34, crestCol],
    [-0.35, s * 0.4, tipCol],
    [0.05, s * 0.3, crestCol],
  ] as const) {
    drawPointedPetal(ctx, hx - s * 0.08, hy - s * 0.16, ang, len, s * 0.1, col, darkOutline, 'rgba(255,255,255,0.45)', 1.7);
  }

  // Sculpted dragon snout & lower jaw
  const jawOpen = attack * 0.28;
  ctx.beginPath();
  ctx.moveTo(hx - s * 0.24, hy + s * 0.08);
  ctx.bezierCurveTo(hx - s * 0.28, hy - s * 0.26, hx + s * 0.1, hy - s * 0.28, hx + s * 0.26, hy - s * 0.14);
  ctx.bezierCurveTo(hx + s * 0.42, hy - s * 0.16, hx + s * 0.5, hy - s * 0.02, hx + s * 0.44, hy + s * 0.04);
  ctx.lineTo(hx + s * 0.14, hy + s * 0.04);
  // Lower jaw hinged
  ctx.lineTo(hx + s * 0.42, hy + s * 0.08 + jawOpen * s * 0.3);
  ctx.bezierCurveTo(hx + s * 0.38, hy + s * 0.22 + jawOpen * s * 0.3, hx - s * 0.05, hy + s * 0.26, hx - s * 0.24, hy + s * 0.08);
  ctx.closePath();
  ctx.fillStyle = makeRadialShade(ctx, hx, hy, s * 0.42, bodyCol);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = darkOutline;
  ctx.stroke();

  // Colored snout ridges & flared nostrils
  drawShadedRoundRect(ctx, hx + s * 0.12, hy - s * 0.15, s * 0.32, s * 0.14, 5, snoutCol, darkOutline, 1.8);
  ctx.fillStyle = darkOutline;
  ctx.beginPath();
  ctx.arc(hx + s * 0.36, hy - s * 0.1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Sharp white upper fangs
  ctx.fillStyle = '#f8fafc';
  for (const fx of [hx + s * 0.24, hx + s * 0.35]) {
    ctx.beginPath();
    ctx.moveTo(fx - 2.5, hy);
    ctx.lineTo(fx, hy + 5.5);
    ctx.lineTo(fx + 2.5, hy);
    ctx.closePath();
    ctx.fill();
  }

  drawArticulatedEyes(ctx, hx - s * 0.06, hx + s * 0.12, hy - s * 0.1, s * 0.06, true, false, 0.25, isBlinking);
}

export function drawPlantSprite(
  ctx: CanvasRenderingContext2D,
  plantId: PlantId,
  cx: number,
  cy: number,
  scale = 1,
  opts: SpriteDrawOpts = { time: 0 },
): void {
  const s = 41 * scale;
  const def = PLANTS_DB[plantId];
  const [primary, secondary, accent] = PLANT_PALETTE[plantId] || ['#4ade80', '#16a34a', '#fde047'];
  const breath = Math.sin(opts.time * 3.0 + cx * 0.05) * 0.032;
  const sway = Math.sin(opts.time * 2.4 + cx * 0.04) * s * 0.07;
  const floatBob = def.floating ? Math.sin(opts.time * 3.6 + cx * 0.04) * s * 0.14 - s * 0.1 : 0;
  const isBlinking = ((opts.time * 1.3 + cx * 0.017) % 4.2) > 4.06;
  const attack = Math.max(0, Math.min(1, opts.attackAnim ?? 0));
  const stretchX = 1 + breath + attack * 0.16;
  const stretchY = 1 - breath - attack * 0.12;

  ctx.save();

  // Crisp Contact Shadow (zero shadowBlur)
  drawContactShadow(ctx, cx, cy + s * 0.44, s * (def.floating ? 0.36 : 0.46), s * (def.floating ? 0.11 : 0.15));

  ctx.translate(cx, cy + floatBob);
  if (opts.isDying) {
    const p = opts.dyingProgress ?? 0;
    ctx.globalAlpha = Math.max(0.1, 1 - p);
    ctx.scale(1 - p * 0.35, 1 - p * 0.35);
  }
  ctx.scale(stretchX, stretchY);

  if (opts.imitaterTimer && opts.imitaterTimer > 0) {
    const spin = Math.cos(opts.time * 18);
    ctx.scale(Math.abs(spin) * 0.75 + 0.25, 1);
  }

  // Protected Seed golden halo
  if (opts.isProtectedSeed) {
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, s * 0.34, s * 0.54, s * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Floating subtle levitation ring
  if (def.floating && plantId !== 'specter_rose') {
    ctx.save();
    ctx.strokeStyle = 'rgba(125,211,252,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.42, s * 0.34, s * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Plant Food pre-aura (crisp flat radial gradient ring, zero shadowBlur)
  if (opts.isPlantFood) {
    ctx.save();
    const pulse = 0.88 + Math.sin(opts.time * 8) * 0.12;
    const aura = ctx.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 0.84 * pulse);
    aura.addColorStop(0, 'rgba(74,222,128,0.42)');
    aura.addColorStop(0.7, 'rgba(250,204,21,0.2)');
    aura.addColorStop(1, 'rgba(74,222,128,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.84 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sheep polymorph state
  if (opts.sheep) {
    drawShadedCircle(ctx, -s * 0.14, s * 0.04, s * 0.24, '#f8fafc', '#475569', 2);
    drawShadedCircle(ctx, s * 0.14, s * 0.04, s * 0.24, '#f1f5f9', '#475569', 2);
    drawShadedCircle(ctx, 0, -s * 0.08, s * 0.26, '#f8fafc', '#475569', 2);
    drawShadedCircle(ctx, s * 0.32, -s * 0.06, s * 0.22, '#334155', '#0f172a', 2);
    drawBotanicalLeaf(ctx, s * 0.2, -s * 0.2, -0.8, s * 0.18, s * 0.07, '#475569', '#0f172a', 1.4);
    drawArticulatedEyes(ctx, s * 0.25, s * 0.4, -s * 0.08, s * 0.05);
    ctx.restore();
    return;
  }

  // Specialized Outer Protections
  if (plantId === 'pumpkin' || plantId === 'solar_ivy') {
    if (plantId === 'pumpkin') {
      const darkOut = darkenHex(secondary, 0.38);
      // 3-lobed carved pumpkin hull + curved tendril stem
      drawRibbedFruitBody(ctx, 0, s * 0.06, s * 0.62, s * 0.56, primary, darkOut, 4, darkenHex(secondary, 0.35));
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.46);
      ctx.quadraticCurveTo(s * 0.08, -s * 0.7, s * 0.22, -s * 0.64);
      ctx.stroke();
      drawBotanicalLeaf(ctx, -s * 0.04, -s * 0.48, -0.75, s * 0.24, s * 0.1, '#22c55e', '#14532d', 1.6);
      // Carved Jack-o'-lantern inner smile rim
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, s * 0.12, s * 0.26, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.5, s * 0.48, '#451a03');
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + opts.time * 0.4;
        drawPointedPetal(
          ctx,
          Math.cos(a) * s * 0.38,
          Math.sin(a) * s * 0.32,
          a + Math.PI / 2,
          s * 0.34,
          s * 0.16,
          i % 2 === 0 ? primary : '#84cc16',
          darkenHex(secondary, 0.35),
          'rgba(255,255,255,0.45)',
          1.7,
        );
      }
      drawPointedPetal(ctx, 0, s * 0.44, 0, s * 0.22, s * 0.1, accent, darkenHex(secondary, 0.35), '#ffffff', 1.5);
    }
    ctx.restore();
    return;
  }

  if (plantId === 'symbiotic_orchid') {
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 + opts.time * 0.3;
      drawPointedPetal(
        ctx,
        Math.cos(a) * s * 0.34,
        Math.sin(a) * s * 0.28,
        a + Math.PI / 2,
        s * 0.36,
        s * 0.17,
        primary,
        darkenHex('#9d174d', 0.35),
        '#fdf2f8',
        1.8,
      );
    }
    drawShadedCircle(ctx, 0, s * 0.44, s * 0.13, accent, darkenHex('#9d174d', 0.35), 1.6);
    ctx.restore();
    return;
  }

  // Apio Furtivo (celerystalker) — sculpted multi-ribbed stalk & boxing gloves
  if (plantId === 'celerystalker') {
    if (opts.hidden) {
      // Soil mound with pebble dots + 3 serrated peeking leaves
      drawRibbedFruitBody(ctx, 0, s * 0.36, s * 0.36, s * 0.16, '#78350f', '#451a03', 2);
      for (const [lx, rot, len] of [
        [-s * 0.16, -0.35, s * 0.28],
        [0, 0, s * 0.34],
        [s * 0.16, 0.35, s * 0.28],
      ] as const) {
        drawBotanicalLeaf(ctx, lx, s * 0.3, rot, len, s * 0.09, primary, darkenHex(secondary, 0.38), 1.8);
      }
      drawArticulatedEyes(ctx, -s * 0.07, s * 0.07, s * 0.24, s * 0.045, true);
      ctx.restore();
      return;
    }

    drawBezierLeafBase(ctx, s, primary, secondary);
    drawRibbedFruitBody(ctx, 0, 0, s * 0.31, s * 0.41, primary, darkenHex(secondary, 0.38), 3, darkenHex(secondary, 0.25));
    for (const [rot, lx] of [
      [-0.45, -s * 0.16],
      [0, 0],
      [0.45, s * 0.16],
    ] as const) {
      drawBotanicalLeaf(ctx, lx, -s * 0.32, rot, s * 0.3, s * 0.12, '#84cc16', darkenHex(secondary, 0.38), 1.8);
    }
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.28, s * 0.34, '#365314');
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.14, s * 0.062, true);

    const hand = opts.punchHand ?? 0;
    const leftPunch = hand === 0 ? attack * s * 0.48 : 0;
    const rightPunch = hand === 1 ? attack * s * 0.48 : 0;
    // Left arm & thumb-wrapped fist
    drawShadedRoundRect(ctx, -s * 0.38 - leftPunch, -s * 0.16, s * 0.26, s * 0.22, 9, '#a3e635', darkenHex(secondary, 0.38), 2.2);
    drawShadedRoundRect(ctx, -s * 0.22 - leftPunch, -s * 0.06, s * 0.12, s * 0.11, 4, '#65a30d', darkenHex(secondary, 0.38), 1.5, false);
    // Right arm & fist
    drawShadedRoundRect(ctx, -s * 0.34 - rightPunch, s * 0.04, s * 0.24, s * 0.2, 9, '#bef264', darkenHex(secondary, 0.38), 2.2);
    ctx.restore();
    return;
  }

  // Layer 1: Serrated Botanical Leaf Rosette Base
  if (!def.isMushroom && !def.isTall && !def.isGround && plantId !== 'cattail') {
    drawBezierLeafBase(ctx, s);
  }

  // Layer 2 + 3 + 4 per plant archetype
  if (plantId === 'sunflower' || plantId === 'twin_sunflower' || plantId === 'gold_bloom') {
    const count = plantId === 'twin_sunflower' ? 2 : 1;
    const offsets = count === 2 ? [-s * 0.22, s * 0.22] : [0];
    const petalStroke = darkenHex('#b45309', 0.38);
    for (let h = 0; h < count; h++) {
      const hx = offsets[h] + sway * 0.7;
      const hy = -s * 0.2 + (count === 2 && h === 1 ? s * 0.04 : 0);
      drawSwayingStem(ctx, s, sway, '#16a34a', hx, hy, h === 0);
      const faceR = count === 2 ? s * 0.2 : s * 0.27;
      const petalLen = count === 2 ? s * 0.24 : s * 0.34;
      const petalW = count === 2 ? s * 0.075 : s * 0.1;
      const petalCount = plantId === 'gold_bloom' ? 12 : 14;
      const spin = opts.time * (0.24 + h * 0.06);
      // Back darker ring of pointed petals
      for (let i = 0; i < petalCount; i++) {
        const a = (Math.PI * 2 * i) / petalCount + spin + Math.PI / petalCount;
        drawPointedPetal(
          ctx,
          hx + Math.cos(a) * faceR * 0.65,
          hy + Math.sin(a) * faceR * 0.65,
          a + Math.PI / 2,
          petalLen * 0.94,
          petalW,
          plantId === 'gold_bloom' ? '#f59e0b' : '#eab308',
          petalStroke,
          '#fef08a',
          1.4,
        );
      }
      // Front bright pointed petals
      for (let i = 0; i < petalCount; i++) {
        const a = (Math.PI * 2 * i) / petalCount + spin;
        drawPointedPetal(
          ctx,
          hx + Math.cos(a) * faceR * 0.72,
          hy + Math.sin(a) * faceR * 0.72,
          a + Math.PI / 2,
          petalLen,
          petalW * 0.95,
          primary,
          petalStroke,
          '#fef9c3',
          1.5,
        );
      }
      // Seed disk face with inner seed ring
      drawShadedCircle(ctx, hx, hy, faceR, secondary, darkenHex(secondary, 0.38), 2.3);
      ctx.strokeStyle = 'rgba(250,204,21,0.35)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2.5, 3.5]);
      ctx.beginPath();
      ctx.arc(hx, hy, faceR * 0.76, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Rosy cheeks + eyes + smile
      ctx.fillStyle = 'rgba(244,114,182,0.45)';
      ctx.beginPath();
      ctx.ellipse(hx - faceR * 0.45, hy + faceR * 0.14, faceR * 0.14, faceR * 0.09, 0, 0, Math.PI * 2);
      ctx.ellipse(hx + faceR * 0.45, hy + faceR * 0.14, faceR * 0.14, faceR * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      drawArticulatedEyes(ctx, hx - faceR * 0.33, hx + faceR * 0.33, hy - faceR * 0.12, faceR * 0.22, false, false, 0.2, isBlinking);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(hx, hy + faceR * 0.1, faceR * 0.35, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }
  } else if (plantId === 'peashooter' || plantId === 'goopeashooter' || plantId === 'brawny_pea') {
    const hx = -s * 0.04 + sway;
    const hy = -s * 0.2;
    drawSwayingStem(ctx, s, sway, secondary, hx, hy);

    if (plantId === 'brawny_pea') {
      const punchOffset = attack * s * 0.38;
      // Back & front muscular leafy arms with boxing hand-wraps
      drawShadedRoundRect(ctx, -s * 0.38, s * 0.02, s * 0.22, s * 0.2, 8, '#16a34a', '#14532d', 2);
      drawShadedRoundRect(ctx, s * 0.24 + punchOffset, -s * 0.04, s * 0.26, s * 0.22, 9, '#22c55e', '#14532d', 2.2);
      drawShadedRoundRect(ctx, s * 0.28 + punchOffset, -s * 0.02, s * 0.1, s * 0.18, 3, '#f8fafc', '#64748b', 1.4, false);
    }

    drawPeashooterHead(ctx, hx, hy, s, primary, secondary, {
      isBlinking,
      angry: plantId === 'brawny_pea',
      mouthInnerCol: plantId === 'goopeashooter' ? '#3b0764' : '#052e16',
    });

    if (plantId === 'goopeashooter') {
      // Bubbling toxic purple goo drips on snout & brow
      drawShadedCircle(ctx, hx + s * 0.42, hy + s * 0.16, s * 0.07, '#c084fc', '#581c87', 1.3);
      drawShadedCircle(ctx, hx - s * 0.14, hy - s * 0.24, s * 0.08, '#d8b4fe', '#581c87', 1.3);
    }
    if (plantId === 'brawny_pea') {
      // Sculpted red martial headband with trailing tails
      drawShadedRoundRect(ctx, hx - s * 0.28, hy - s * 0.24, s * 0.54, s * 0.09, 4, '#ef4444', '#7f1d1d', 1.7);
      drawPointedPetal(ctx, hx - s * 0.26, hy - s * 0.19, -2.2, s * 0.22, s * 0.06, '#ef4444', '#7f1d1d', 'rgba(255,255,255,0.3)', 1.4);
    }
  } else if (plantId === 'wallnut' || plantId === 'tall_nut') {
    const isTall = plantId === 'tall_nut';
    const h = isTall ? s * 0.67 : s * 0.46;
    const w = isTall ? s * 0.36 : s * 0.38;
    const strokeCol = darkenHex(secondary, 0.38);
    // Slightly irregular sculpted walnut contour with longitudinal bark ridges
    drawRibbedFruitBody(ctx, 0, isTall ? -s * 0.08 : -s * 0.02, w, h, primary, strokeCol, isTall ? 4 : 3, darkenHex(secondary, 0.36));
    if (isTall) {
      // Heavy furrowed armored brow over intense determined eyes
      drawShadedRoundRect(ctx, -w * 0.78, -h * 0.56, w * 1.56, h * 0.16, 6, darkenHex(primary, 0.18), strokeCol, 2, false);
    }
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, w, h, darkenHex(secondary, 0.45));
    drawArticulatedEyes(ctx, -s * 0.11, s * 0.11, isTall ? -s * 0.24 : -s * 0.14, s * 0.068, isTall, false, 0.15, isBlinking);
    // Warm walnut smile
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (isTall) {
      ctx.moveTo(-s * 0.12, s * 0.12);
      ctx.lineTo(s * 0.12, s * 0.12);
    } else {
      ctx.arc(0, s * 0.04, s * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();
  } else if (plantId === 'infinut') {
    ctx.save();
    // Holographic emitter bowl with riveted base
    drawRivetedPlate(ctx, -s * 0.26, s * 0.22, s * 0.52, s * 0.2, 6, '#334155', '#0f172a', 2);
    drawShadedCircle(ctx, 0, s * 0.22, s * 0.14, '#22d3ee', '#0891b2', 1.6);
    ctx.globalAlpha *= 0.82 + Math.sin(opts.time * 6) * 0.12;
    drawRibbedFruitBody(ctx, 0, -s * 0.08, s * 0.36, s * 0.42, '#22d3ee', '#a5f3fc', 3, 'rgba(255,255,255,0.45)');
    // Scanline stripes
    ctx.strokeStyle = 'rgba(207,250,254,0.45)';
    ctx.lineWidth = 1.4;
    for (const sy of [-s * 0.24, -s * 0.06, s * 0.12]) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.24, sy);
      ctx.lineTo(s * 0.24, sy);
      ctx.stroke();
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.14, s * 0.06);
    ctx.restore();
  } else if (plantId === 'cob_cannon') {
    // Organic leafy twin-wheel cob launcher with braided husk cradle
    drawBotanicalLeaf(ctx, -s * 0.42, s * 0.16, -0.7, s * 0.42, s * 0.18, '#15803d', '#052e16', 2);
    drawBotanicalLeaf(ctx, s * 0.42, s * 0.16, 0.7, s * 0.42, s * 0.18, '#15803d', '#052e16', 2);
    drawRivetedPlate(ctx, -s * 0.54, -s * 0.12, s * 1.08, s * 0.4, 12, '#15803d', '#052e16', 2.4, '#86efac');
    // Spoked wooden wheels
    for (const wx of [-s * 0.34, s * 0.34]) {
      drawShadedCircle(ctx, wx, s * 0.28, s * 0.18, '#78350f', '#451a03', 2.2);
      drawShadedCircle(ctx, wx, s * 0.28, s * 0.07, '#cbd5e1', '#1e293b', 1.4, false);
    }
    if ((opts.cobCooldown ?? 0) <= 0) {
      // Loaded golden kernel-patterned cob missile with red warhead nose
      drawRibbedFruitBody(ctx, s * 0.04, -s * 0.26, s * 0.38, s * 0.16, '#facc15', '#854d0e', 5, '#ca8a04');
      drawPointedPetal(ctx, s * 0.34, -s * 0.26, Math.PI / 2, s * 0.24, s * 0.12, '#ef4444', '#7f1d1d', '#fca5a5', 1.8);
    } else {
      drawShadedRoundRect(ctx, -s * 0.24, -s * 0.32, s * 0.56, s * 0.2, 8, '#334155', '#0f172a', 1.8, false);
    }
    drawArticulatedEyes(ctx, -s * 0.2, -s * 0.02, s * 0.04, s * 0.055, true);
  } else if (plantId === 'melon_pult' || plantId === 'winter_melon' || plantId === 'kernel_pult' || plantId === 'cabbage_pult') {
    const headCol =
      plantId === 'winter_melon'
        ? '#38bdf8'
        : plantId === 'kernel_pult'
        ? '#fde047'
        : plantId === 'cabbage_pult'
        ? '#86efac'
        : '#4ade80';
    const outlineCol = darkenHex(secondary, 0.38);
    // Sculpted leaf-bowl cradle + braided vine catapult arm
    drawRibbedFruitBody(
      ctx,
      -s * 0.04,
      s * 0.04,
      s * 0.36,
      s * 0.32,
      headCol,
      outlineCol,
      4,
      plantId === 'melon_pult' ? '#14532d' : plantId === 'winter_melon' ? '#0369a1' : darkenHex(headCol, 0.3),
    );
    if (plantId === 'winter_melon') {
      // Frosted icicle crown
      for (const ix of [-s * 0.18, 0, s * 0.18]) {
        drawPointedPetal(ctx, ix - s * 0.04, -s * 0.22, 0, s * 0.18, s * 0.06, '#e0f2fe', '#0284c7', '#ffffff', 1.3);
      }
    }
    const slingAngle = attack * -0.55;
    ctx.save();
    ctx.translate(s * 0.08, s * 0.22);
    ctx.rotate(slingAngle);
    drawSwayingStem(ctx, s * 0.85, -s * 0.08, '#78350f', -s * 0.34, -s * 0.44, false);
    // Spoon basket cup
    drawShadedRoundRect(ctx, -s * 0.5, -s * 0.52, s * 0.28, s * 0.18, 6, '#92400e', '#451a03', 1.8);
    drawRibbedFruitBody(ctx, -s * 0.36, -s * 0.48, s * 0.16, s * 0.14, headCol, outlineCol, 2);
    ctx.restore();
    drawArticulatedEyes(ctx, -s * 0.14, s * 0.06, -s * 0.02, s * 0.056, false, false, 0.2, isBlinking);
  } else if (plantId === 'torchwood') {
    // Fluted gnarled oak stump with bark knots, glowing amber eyes & layered flame crown
    const flick = Math.sin(opts.time * 12) * s * 0.08;
    drawRibbedFruitBody(ctx, 0, s * 0.14, s * 0.36, s * 0.3, '#78350f', '#451a03', 4, '#451a03');
    // Knot hollow & burning eyes
    drawShadedCircle(ctx, -s * 0.12, s * 0.08, s * 0.085, '#fef08a', '#451a03', 1.8);
    drawShadedCircle(ctx, s * 0.12, s * 0.08, s * 0.085, '#fef08a', '#451a03', 1.8);
    drawShadedCircle(ctx, -s * 0.11, s * 0.08, s * 0.036, '#dc2626', 'transparent', 0, false);
    drawShadedCircle(ctx, s * 0.13, s * 0.08, s * 0.036, '#dc2626', 'transparent', 0, false);
    // Triple flame tongues
    drawFlameTongue(ctx, -s * 0.16, -s * 0.12, s * 0.16, s * 0.4, '#ea580c', '#fde047', '#9a3412', flick * 0.8);
    drawFlameTongue(ctx, s * 0.16, -s * 0.12, s * 0.16, s * 0.38, '#ea580c', '#fde047', '#9a3412', -flick * 0.7);
    drawFlameTongue(ctx, 0, -s * 0.14, s * 0.22, s * 0.56, '#f97316', '#fef9c3', '#9a3412', flick);
  } else if (plantId === 'cherry_bomb' || plantId === 'jalapeno' || plantId === 'squash') {
    if (plantId === 'cherry_bomb') {
      drawSwayingStem(ctx, s, sway, '#16a34a', -s * 0.16, -s * 0.18, false);
      drawSwayingStem(ctx, s, -sway, '#16a34a', s * 0.2, -s * 0.12, false);
      drawBotanicalLeaf(ctx, 0, -s * 0.24, 0.8, s * 0.26, s * 0.1, '#22c55e', '#14532d', 1.6);
      drawShadedCircle(ctx, -s * 0.2, s * 0.06, s * 0.26, '#dc2626', '#450a0a', 2.2);
      drawShadedCircle(ctx, s * 0.22, s * 0.1, s * 0.24, '#ef4444', '#450a0a', 2.2);
      drawArticulatedEyes(ctx, -s * 0.28, -s * 0.12, s * 0.02, s * 0.048, true);
      drawArticulatedEyes(ctx, s * 0.14, s * 0.3, s * 0.06, s * 0.045, true);
    } else if (plantId === 'jalapeno') {
      // Sculpted curved chili body with pointed bottom tip
      ctx.beginPath();
      ctx.moveTo(-s * 0.14, -s * 0.34);
      ctx.bezierCurveTo(s * 0.24, -s * 0.36, s * 0.3, s * 0.14, s * 0.06, s * 0.44);
      ctx.bezierCurveTo(-s * 0.14, s * 0.3, -s * 0.26, -s * 0.06, -s * 0.14, -s * 0.34);
      ctx.closePath();
      ctx.fillStyle = makeRadialShade(ctx, -s * 0.04, -s * 0.06, s * 0.42, '#ef4444');
      ctx.fill();
      ctx.lineWidth = 2.3;
      ctx.strokeStyle = '#7f1d1d';
      ctx.stroke();
      drawBotanicalLeaf(ctx, -s * 0.06, -s * 0.32, -0.35, s * 0.22, s * 0.09, '#22c55e', '#14532d', 1.7);
      drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.08, s * 0.056, true);
    } else {
      // Pear-shaped sculpted squash with heavy furrowed brow
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.42);
      ctx.bezierCurveTo(s * 0.26, -s * 0.4, s * 0.44, 0, s * 0.38, s * 0.28);
      ctx.bezierCurveTo(s * 0.28, s * 0.44, -s * 0.28, s * 0.44, -s * 0.38, s * 0.28);
      ctx.bezierCurveTo(-s * 0.44, 0, -s * 0.26, -s * 0.4, 0, -s * 0.42);
      ctx.closePath();
      ctx.fillStyle = makeRadialShade(ctx, -s * 0.08, -s * 0.06, s * 0.48, primary);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = darkenHex(secondary, 0.38);
      ctx.stroke();
      drawShadedRoundRect(ctx, -s * 0.05, -s * 0.5, s * 0.1, s * 0.12, 3, '#3f6212', '#1a2e05', 1.6);
      drawArticulatedEyes(ctx, -s * 0.12, s * 0.12, -s * 0.1, s * 0.064, true);
    }
  } else if (plantId === 'tangerine') {
    drawRibbedFruitBody(ctx, 0, 0, s * 0.42, s * 0.38, '#fb923c', '#7c2d12', 5, 'rgba(255,237,213,0.42)');
    drawBotanicalLeaf(ctx, s * 0.04, -s * 0.36, 0.72, s * 0.28, s * 0.12, '#22c55e', '#14532d', 1.8);
    drawArticulatedEyes(ctx, -s * 0.12, s * 0.12, -s * 0.06, s * 0.06, true);
  } else if (plantId === 'potatomine') {
    if (opts.armed === false) {
      drawRibbedFruitBody(ctx, 0, s * 0.26, s * 0.3, s * 0.16, '#78350f', '#451a03', 2);
      drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.22, s * 0.042, false, false, 0.2, true);
    } else {
      drawRibbedFruitBody(ctx, 0, s * 0.1, s * 0.38, s * 0.32, '#b45309', '#451a03', 2);
      // Coiled spring antenna
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.2);
      ctx.lineTo(-s * 0.06, -s * 0.3);
      ctx.lineTo(s * 0.06, -s * 0.38);
      ctx.lineTo(0, -s * 0.48);
      ctx.stroke();
      const blink = Math.sin(opts.time * 8) > 0 ? '#ef4444' : '#fca5a5';
      drawShadedCircle(ctx, 0, -s * 0.52, s * 0.095, blink, '#7f1d1d', 1.6);
      drawArticulatedEyes(ctx, -s * 0.12, s * 0.12, s * 0.06, s * 0.056);
    }
  } else if (plantId === 'snapdragon') {
    drawSwayingStem(ctx, s, sway, '#16a34a', 0, -s * 0.1);
    drawDragonHead(ctx, -s * 0.02, -s * 0.16, s, '#16a34a', '#ef4444', '#f97316', '#facc15', '#14532d', isBlinking, attack);
  } else if (plantId === 'cattail') {
    // Heart-notched lily pad base
    ctx.beginPath();
    ctx.arc(0, s * 0.32, s * 0.44, 0.15, Math.PI * 1.9);
    ctx.lineTo(0, s * 0.32);
    ctx.closePath();
    ctx.fillStyle = makeRadialShade(ctx, 0, s * 0.3, s * 0.44, '#22c55e');
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#14532d';
    ctx.stroke();
    // Brown reed cattail tail curving up on the left
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, s * 0.18);
    ctx.quadraticCurveTo(-s * 0.48, s * 0.06, -s * 0.42, -s * 0.24);
    ctx.stroke();
    drawShadedRoundRect(ctx, -s * 0.48, -s * 0.46, s * 0.13, s * 0.32, 6, '#9a3412', '#431407', 2);
    // Cat-flower head with pointed ears & whiskers
    drawPointedPetal(ctx, -s * 0.22, -s * 0.24, -0.35, s * 0.26, s * 0.11, '#f472b6', '#9d174d', '#fbcfe8', 1.8);
    drawPointedPetal(ctx, s * 0.22, -s * 0.24, 0.35, s * 0.26, s * 0.11, '#f472b6', '#9d174d', '#fbcfe8', 1.8);
    drawShadedCircle(ctx, 0, -s * 0.08, s * 0.31, '#f472b6', '#9d174d', 2.2);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.12, -s * 0.1, s * 0.058, false, false, 0.2, isBlinking);
    ctx.strokeStyle = '#fdf2f8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, -s * 0.02);
    ctx.lineTo(-s * 0.34, -s * 0.06);
    ctx.moveTo(-s * 0.16, s * 0.02);
    ctx.lineTo(-s * 0.34, s * 0.06);
    ctx.moveTo(s * 0.16, -s * 0.02);
    ctx.lineTo(s * 0.34, -s * 0.06);
    ctx.moveTo(s * 0.16, s * 0.02);
    ctx.lineTo(s * 0.34, s * 0.06);
    ctx.stroke();
  } else if (
    plantId === 'sunshroom' ||
    plantId === 'scaredyshroom' ||
    plantId === 'fumeshroom' ||
    plantId === 'puffshroom' ||
    plantId === 'magnet_shroom'
  ) {
    const capSize = plantId === 'sunshroom' && opts.grown === false ? 0.72 : 1;
    ctx.scale(capSize, capSize);
    const shroomOut = darkenHex(secondary, 0.4);
    if (plantId === 'magnet_shroom') {
      drawShadedRoundRect(ctx, -s * 0.15, -s * 0.02, s * 0.3, s * 0.4, 8, '#f5f3ff', '#6b21a8', 2.2);
      // Sculpted U-magnet horseshoe cap
      ctx.beginPath();
      ctx.arc(0, -s * 0.16, s * 0.34, Math.PI, 0);
      ctx.lineWidth = s * 0.2;
      ctx.strokeStyle = '#ef4444';
      ctx.stroke();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawRivetedPlate(ctx, -s * 0.44, -s * 0.22, s * 0.18, s * 0.19, 3, '#cbd5e1', '#334155', 1.8);
      drawRivetedPlate(ctx, s * 0.26, -s * 0.22, s * 0.18, s * 0.19, 3, '#cbd5e1', '#334155', 1.8);
      drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.12, s * 0.052, false, false, 0.2, isBlinking);
    } else if (plantId === 'scaredyshroom') {
      // Tall slender curved nervous stalk + narrow bell cap + wide trembling eyes
      ctx.save();
      ctx.translate(0, -s * 0.04);
      drawSwayingStem(ctx, s * 0.9, sway * 1.4, '#ede9fe', sway * 0.4, -s * 0.18, false);
      ctx.translate(sway * 0.4, -s * 0.14);
      drawOrganicMushroom(ctx, s * 0.86, s * 0.31, s * 0.39, primary, '#f5f3ff', accent, shroomOut, s * 0.34);
      drawArticulatedEyes(ctx, -s * 0.075, s * 0.075, s * 0.1, s * 0.056, false, true, -0.25, isBlinking);
      ctx.restore();
    } else if (plantId === 'fumeshroom') {
      // Broad dome cap with flared conical spore horn snout & side spore vents
      drawOrganicMushroom(ctx, s, s * 0.46, s * 0.42, primary, '#f3e8ff', accent, shroomOut, s * 0.4);
      ctx.beginPath();
      ctx.moveTo(s * 0.14, -s * 0.28);
      ctx.lineTo(s * 0.48, -s * 0.35);
      ctx.lineTo(s * 0.48, -s * 0.11);
      ctx.lineTo(s * 0.14, -s * 0.16);
      ctx.closePath();
      ctx.fillStyle = makeLinearShade(ctx, s * 0.14, -s * 0.35, s * 0.14, -s * 0.11, primary);
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = shroomOut;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(s * 0.48, -s * 0.23, s * 0.055, s * 0.12, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3b0764';
      ctx.fill();
      ctx.stroke();
      drawShadedCircle(ctx, -s * 0.24, -s * 0.24, s * 0.055, '#c084fc', shroomOut, 1.3);
      drawArticulatedEyes(ctx, -s * 0.08, s * 0.1, s * 0.12, s * 0.054, true, false, 0.25, isBlinking);
    } else if (plantId === 'puffshroom') {
      // Low squat compact mushroom nestled close to soil with tiny front puff snout
      ctx.save();
      ctx.translate(0, s * 0.14);
      drawOrganicMushroom(ctx, s * 0.84, s * 0.37, s * 0.3, primary, '#f5f3ff', accent, shroomOut, s * 0.28);
      drawShadedRoundRect(ctx, s * 0.14, -s * 0.18, s * 0.2, s * 0.13, 5, primary, shroomOut, 1.8);
      ctx.beginPath();
      ctx.ellipse(s * 0.33, -s * 0.115, s * 0.035, s * 0.06, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3b0764';
      ctx.fill();
      drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.09, s * 0.05, false, false, 0.2, isBlinking);
      ctx.restore();
    } else {
      // Sun-shroom: warm scalloped golden cap on plump cream stalk
      drawOrganicMushroom(ctx, s, s * 0.44, s * 0.37, primary, '#fef9c3', accent, shroomOut, s * 0.35);
      drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.1, s * 0.052, false, false, 0.2, isBlinking);
    }
  } else if (plantId === 'starfruit') {
    const pts = 5;
    ctx.fillStyle = makeRadialShade(ctx, 0, 0, s * 0.48, primary);
    ctx.strokeStyle = darkenHex(secondary, 0.38);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const r = i % 2 === 0 ? s * 0.48 : s * 0.21;
      const a = (Math.PI * i) / pts - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Starfruit ridge seams radiating to tips
    ctx.strokeStyle = 'rgba(202,138,4,0.45)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < pts; i++) {
      const a = (Math.PI * 2 * i) / pts - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4);
      ctx.stroke();
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.03, s * 0.056, false, false, 0.2, isBlinking);
  } else if (plantId === 'bonkchoy') {
    // Leafy bok-choy fighter with overlapping ruffled cabbage crest & punching leaf-fists
    drawRibbedFruitBody(ctx, 0, -s * 0.06, s * 0.34, s * 0.38, primary, '#14532d', 3, '#16a34a');
    drawBotanicalLeaf(ctx, -s * 0.14, -s * 0.34, -0.32, s * 0.26, s * 0.12, '#4ade80', '#14532d', 1.7);
    drawBotanicalLeaf(ctx, s * 0.14, -s * 0.34, 0.32, s * 0.26, s * 0.12, '#22c55e', '#14532d', 1.7);
    const punch = attack * s * 0.38;
    drawShadedRoundRect(ctx, s * 0.24 + punch, -s * 0.08, s * 0.26, s * 0.22, 9, '#22c55e', '#14532d', 2.2);
    drawShadedRoundRect(ctx, -s * 0.4, -s * 0.02, s * 0.22, s * 0.2, 8, '#16a34a', '#14532d', 2.2);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.14, -s * 0.12, s * 0.06, true, false, 0.2, isBlinking);
  } else if (plantId === 'spikeweed' || plantId === 'spikerock') {
    // Jagged coiled bramble/stone base with sculpted thorns
    drawBotanicalLeaf(ctx, -s * 0.22, s * 0.26, -1.25, s * 0.34, s * 0.14, primary, darkenHex(secondary, 0.38), 1.9);
    drawBotanicalLeaf(ctx, s * 0.22, s * 0.26, 1.25, s * 0.34, s * 0.14, primary, darkenHex(secondary, 0.38), 1.9);
    drawRibbedFruitBody(ctx, 0, s * 0.24, s * 0.46, s * 0.16, primary, darkenHex(secondary, 0.38), 3);
    const spikeCount = plantId === 'spikerock' ? 5 : 4;
    for (let i = 0; i < spikeCount; i++) {
      const sx = -s * 0.34 + (i * s * 0.68) / Math.max(1, spikeCount - 1);
      drawPointedPetal(ctx, sx, s * 0.22, 0, s * (plantId === 'spikerock' ? 0.38 : 0.3), s * 0.09, accent, darkenHex(secondary, 0.38), '#ffffff', 1.8);
    }
    if (plantId === 'spikerock' && (opts.spikerockHits ?? 3) < 3) {
      drawBruiseCracks(ctx, (opts.spikerockHits ?? 3) / 3, s * 0.4, s * 0.18, '#1e293b');
    }
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, s * 0.23, s * 0.045, true);
  } else if (plantId === 'dandelion' || plantId === 'lightningreed' || plantId === 'thymewarp' || plantId === 'blover') {
    const hx = sway * 0.65;
    const hy = -s * 0.15;
    drawSwayingStem(ctx, s, sway, secondary, hx, hy);
    const petalCount = plantId === 'blover' ? 4 : plantId === 'dandelion' ? 10 : 6;
    const spin = plantId === 'blover' ? opts.time * 6 : opts.time * 0.3;
    for (let i = 0; i < petalCount; i++) {
      const a = (Math.PI * 2 * i) / petalCount + spin;
      drawPointedPetal(
        ctx,
        hx + Math.cos(a) * s * 0.12,
        hy + Math.sin(a) * s * 0.12,
        a + Math.PI / 2,
        s * (plantId === 'blover' ? 0.32 : 0.28),
        s * (plantId === 'blover' ? 0.16 : 0.11),
        accent,
        darkenHex(secondary, 0.38),
        'rgba(255,255,255,0.45)',
        1.6,
      );
    }
    drawShadedCircle(ctx, hx, hy, s * 0.24, primary, darkenHex(secondary, 0.38), 2.2);
    drawArticulatedEyes(ctx, hx - s * 0.09, hx + s * 0.09, hy - s * 0.03, s * 0.055, false, false, 0.2, isBlinking);
  } else if (plantId === 'laser_bean') {
    const hx = sway * 0.5;
    drawSwayingStem(ctx, s, sway * 0.4, '#15803d', hx, s * 0.08);
    drawRibbedFruitBody(ctx, hx, -s * 0.06, s * 0.27, s * 0.42, primary, darkenHex(secondary, 0.38), 2);
    drawBotanicalLeaf(ctx, hx - s * 0.1, -s * 0.4, -0.5, s * 0.22, s * 0.09, '#4ade80', '#14532d', 1.6);
    drawBotanicalLeaf(ctx, hx + s * 0.1, -s * 0.4, 0.5, s * 0.2, s * 0.08, '#84cc16', '#14532d', 1.6);
    drawShadedCircle(ctx, hx + s * 0.08, -s * 0.16, s * 0.15, '#14532d', '#052e16', 1.8);
    drawShadedCircle(ctx, hx + s * 0.11, -s * 0.16, s * 0.095, '#ef4444', '#fca5a5', 1.4);
    drawShadedCircle(ctx, hx + s * 0.13, -s * 0.18, s * 0.035, '#fef08a', 'transparent', 0, false);
  } else if (plantId === 'electric_peashooter') {
    const hx = -s * 0.04 + sway;
    const hy = -s * 0.2;
    drawSwayingStem(ctx, s, sway, '#0369a1', hx, hy);
    // Crackling lightning petal horns
    drawPointedPetal(ctx, hx - s * 0.08, hy - s * 0.22, -0.45, s * 0.26, s * 0.07, '#a5f3fc', '#0369a1', '#ffffff', 1.5);
    drawPointedPetal(ctx, hx + s * 0.08, hy - s * 0.22, 0.45, s * 0.26, s * 0.07, '#a5f3fc', '#0369a1', '#ffffff', 1.5);
    drawPeashooterHead(ctx, hx, hy, s, primary, secondary, {
      isBlinking,
      angry: true,
      mouthInnerCol: '#082f49',
      lipCol: '#7dd3fc',
      crestCol: '#0284c7',
    });
  } else if (plantId === 'guacodile') {
    // Sculpted avocado-crocodile head with ridge scales & jagged white fangs
    drawRibbedFruitBody(ctx, -s * 0.04, s * 0.06, s * 0.44, s * 0.24, primary, darkenHex(secondary, 0.38), 3);
    drawShadedRoundRect(ctx, s * 0.1, -s * 0.02, s * 0.42, s * 0.2, 7, '#84cc16', '#365314', 2);
    ctx.fillStyle = '#ffffff';
    for (let tx = 0; tx < 4; tx++) {
      ctx.beginPath();
      ctx.moveTo(s * (0.14 + tx * 0.09), s * 0.09);
      ctx.lineTo(s * (0.18 + tx * 0.09), s * 0.17);
      ctx.lineTo(s * (0.22 + tx * 0.09), s * 0.09);
      ctx.closePath();
      ctx.fill();
    }
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.12, -s * 0.18, s * 0.06, true);
  } else if (plantId === 'banana_launcher') {
    drawBotanicalLeaf(ctx, -s * 0.36, s * 0.22, -0.8, s * 0.36, s * 0.15, '#15803d', '#052e16', 1.9);
    drawBotanicalLeaf(ctx, s * 0.36, s * 0.22, 0.8, s * 0.36, s * 0.15, '#15803d', '#052e16', 1.9);
    drawShadedRoundRect(ctx, -s * 0.38, s * 0.14, s * 0.76, s * 0.24, 8, '#15803d', '#14532d', 2.2);
    if ((opts.cobCooldown ?? 0) <= 0) {
      ctx.save();
      ctx.rotate(-0.32);
      // Curved tapered banana rocket body
      ctx.beginPath();
      ctx.moveTo(-s * 0.28, -s * 0.08);
      ctx.quadraticCurveTo(0, -s * 0.42, s * 0.46, -s * 0.22);
      ctx.quadraticCurveTo(s * 0.12, s * 0.02, -s * 0.28, -s * 0.08);
      ctx.closePath();
      ctx.fillStyle = makeLinearShade(ctx, -s * 0.2, -s * 0.35, s * 0.3, 0, '#facc15');
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#854d0e';
      ctx.stroke();
      ctx.restore();
    } else {
      drawShadedRoundRect(ctx, -s * 0.2, -s * 0.14, s * 0.42, s * 0.22, 6, '#334155', '#0f172a', 1.8);
    }
    drawArticulatedEyes(ctx, -s * 0.12, s * 0.08, -s * 0.06, s * 0.055, true);
  } else if (plantId === 'bloomerang') {
    drawSwayingStem(ctx, s, sway, secondary, sway * 0.5, -s * 0.16);
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4 + Math.PI / 4 + attack * 1.2;
      drawPointedPetal(
        ctx,
        sway * 0.5 + Math.cos(a) * s * 0.14,
        -s * 0.16 + Math.sin(a) * s * 0.14,
        a + Math.PI / 2,
        s * 0.34,
        s * 0.13,
        accent,
        darkenHex(secondary, 0.38),
        '#ffffff',
        1.7,
      );
    }
    drawShadedCircle(ctx, sway * 0.5, -s * 0.16, s * 0.24, primary, darkenHex(secondary, 0.38), 2.2);
    drawArticulatedEyes(ctx, sway * 0.5 - s * 0.09, sway * 0.5 + s * 0.09, -s * 0.18, s * 0.055);
  } else if (plantId === 'chard_guard') {
    const leaves = opts.charges ?? 3;
    drawRibbedFruitBody(ctx, 0, s * 0.02, s * 0.4, s * 0.38, primary, darkenHex(secondary, 0.38), 4);
    for (let l = 0; l < leaves; l++) {
      const ly = -s * 0.18 + l * s * 0.18;
      drawBotanicalLeaf(ctx, s * 0.12, ly, 1.48, s * 0.34, s * 0.11, accent, darkenHex(secondary, 0.38), 1.8);
    }
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.36, s * 0.36, darkenHex(secondary, 0.5));
    drawArticulatedEyes(ctx, -s * 0.12, s * 0.08, -s * 0.08, s * 0.06, true);
  } else if (plantId === 'shrinking_violet') {
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 + opts.time * 0.8;
      drawPointedPetal(ctx, Math.cos(a) * s * 0.12, -s * 0.06 + Math.sin(a) * s * 0.12, a + Math.PI / 2, s * 0.34, s * 0.17, primary, darkenHex(secondary, 0.38), '#f5d0fe', 1.8);
    }
    drawShadedCircle(ctx, 0, -s * 0.06, s * 0.2, accent, darkenHex(secondary, 0.38), 2);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, -s * 0.08, s * 0.052);
  } else if (plantId === 'moonflower') {
    if (opts.shadowShield) {
      drawShadedCircle(ctx, 0, 0, s * 0.62, 'rgba(139,92,246,0.28)', '#c084fc', 2.4, false);
    }
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - opts.time * 0.25;
      drawPointedPetal(ctx, Math.cos(a) * s * 0.14, -s * 0.06 + Math.sin(a) * s * 0.14, a + Math.PI / 2, s * 0.36, s * 0.17, primary, darkenHex(secondary, 0.38), '#fde047', 1.9);
    }
    drawShadedCircle(ctx, 0, -s * 0.06, s * 0.24, '#312e81', '#1e1b4b', 2.2);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.08, s * 0.055);
  } else if (plantId === 'shadow_peashooter') {
    const hx = -s * 0.04 + sway;
    const hy = -s * 0.2;
    drawSwayingStem(ctx, s, sway, '#3b0764', hx, hy);
    if (opts.shadowPowered) {
      drawShadedCircle(ctx, hx, hy, s * 0.44, 'rgba(168,85,247,0.3)', '#a855f7', 1.6, false);
    }
    drawPeashooterHead(ctx, hx, hy, s, opts.shadowPowered ? '#3b0764' : primary, '#0f172a', {
      isBlinking,
      angry: Boolean(opts.shadowPowered),
      mouthInnerCol: '#1e1b4b',
      lipCol: '#c084fc',
      crestCol: '#581c87',
      irisCol: '#a855f7',
    });
  } else if (plantId === 'tile_turnip') {
    drawShadedCircle(ctx, 0, s * 0.32, s * 0.44, 'rgba(34,211,238,0.26)', '#22d3ee', 2, false);
    drawRibbedFruitBody(ctx, 0, 0, s * 0.34, s * 0.34, primary, darkenHex(secondary, 0.38), 3);
    drawBotanicalLeaf(ctx, -s * 0.08, -s * 0.3, -0.4, s * 0.24, s * 0.1, '#22c55e', '#14532d', 1.7);
    drawBotanicalLeaf(ctx, s * 0.08, -s * 0.3, 0.4, s * 0.24, s * 0.1, '#22c55e', '#14532d', 1.7);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.02, s * 0.055);
  } else if (plantId === 'sun_bean') {
    drawShadedCircle(ctx, 0, 0, s * 0.44, 'rgba(253,224,71,0.3)', 'transparent', 0, false);
    drawRibbedFruitBody(ctx, 0, 0, s * 0.25, s * 0.36, primary, darkenHex(secondary, 0.38), 2);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.08, s * 0.055);
  } else if (plantId === 'obsidian_fig') {
    const ch = opts.charges ?? 0;
    drawBotanicalLeaf(ctx, -s * 0.08, s * 0.34, -1.12, s * 0.46, s * 0.19, '#4d7c0f', '#365314', 2);
    drawBotanicalLeaf(ctx, s * 0.08, s * 0.34, 1.12, s * 0.46, s * 0.19, '#4d7c0f', '#365314', 2);
    if (ch > 0) {
      drawShadedCircle(ctx, 0, s * 0.04, s * (0.42 + ch * 0.04), 'rgba(251,146,60,0.28)', '#fb923c', 1.5, false);
    }
    drawShadedRoundRect(ctx, -s * 0.05, -s * 0.52, s * 0.1, s * 0.14, 3, '#78350f', '#451a03', 1.6);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.42);
    ctx.bezierCurveTo(s * 0.18, -s * 0.22, s * 0.42, s * 0.02, s * 0.34, s * 0.28);
    ctx.bezierCurveTo(s * 0.24, s * 0.42, -s * 0.24, s * 0.42, -s * 0.34, s * 0.28);
    ctx.bezierCurveTo(-s * 0.42, s * 0.02, -s * 0.18, -s * 0.22, 0, -s * 0.42);
    ctx.closePath();
    ctx.fillStyle = makeRadialShade(ctx, -s * 0.06, -s * 0.04, s * 0.45, '#5b21b6');
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#1e1b4b';
    ctx.stroke();
    ctx.strokeStyle = ch > 0 ? '#fb923c' : '#c084fc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, s * 0.14);
    ctx.lineTo(-s * 0.05, s * 0.24);
    ctx.moveTo(s * 0.18, s * 0.12);
    ctx.lineTo(s * 0.08, s * 0.24);
    ctx.stroke();
    for (let k = 0; k < ch; k++) {
      const a = -Math.PI / 2 + (k - (ch - 1) / 2) * 0.48;
      drawShadedCircle(ctx, Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.26, s * 0.075, '#fb923c', '#9a3412', 1.3);
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, s * 0.02, s * 0.056, true);
  } else if (plantId === 'specter_rose') {
    const hx = sway * 0.75;
    const hy = -s * 0.22;
    drawSwayingStem(ctx, s, sway * 1.1, '#4c1d95', hx, hy);
    ctx.save();
    ctx.globalAlpha *= 0.88;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + opts.time * 0.55;
      drawPointedPetal(
        ctx,
        hx + Math.cos(a) * s * 0.12,
        hy + Math.sin(a) * s * 0.12,
        a + Math.PI / 2,
        s * 0.34,
        s * 0.17,
        i % 2 === 0 ? '#38bdf8' : '#a855f7',
        '#312e81',
        '#e0f2fe',
        1.7,
      );
    }
    drawShadedCircle(ctx, hx, hy, s * 0.23, '#1e1b4b', '#c084fc', 2.2);
    drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy - s * 0.02, s * 0.058, false, false, 0.2, isBlinking, '#38bdf8');
    ctx.restore();
  } else if (plantId === 'aran_kaboom') {
    const hx = sway * 0.5;
    const hy = -s * 0.14;
    drawSwayingStem(ctx, s, sway, '#1e3a8a', hx, hy);
    for (const ang of [-0.42, 0, 0.42]) {
      ctx.save();
      ctx.translate(hx + s * 0.14, hy);
      ctx.rotate(ang);
      drawShadedRoundRect(ctx, 0, -s * 0.09, s * 0.34, s * 0.18, 6, '#1e40af', '#172554', 2);
      drawShadedCircle(ctx, s * 0.33, 0, s * 0.08, '#67e8f9', '#0369a1', 1.4);
      ctx.restore();
    }
    drawRibbedFruitBody(ctx, hx, hy, s * 0.32, s * 0.3, '#2563eb', '#172554', 3);
    drawBotanicalLeaf(ctx, hx, hy - s * 0.26, 0, s * 0.18, s * 0.1, '#22c55e', '#14532d', 1.7);
    drawArticulatedEyes(ctx, hx - s * 0.09, hx + s * 0.09, hy - s * 0.04, s * 0.058, true, false, 0.25, isBlinking);
  } else if (plantId === 'guardian_potato') {
    drawShadedCircle(ctx, 0, s * 0.22, s * 0.48, '#0284c7', '#e0f2fe', 2.2);
    drawRibbedFruitBody(ctx, 0, 0, s * 0.36, s * 0.43, '#d97706', '#451a03', 2);
    ctx.beginPath();
    ctx.arc(0, -s * 0.16, s * 0.31, Math.PI, 0);
    ctx.fillStyle = 'rgba(56,189,248,0.52)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.32, s * 0.36, '#451a03');
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.08, s * 0.06, true, false, 0.2, isBlinking);
    const punch = attack * s * 0.28;
    drawShadedRoundRect(ctx, s * 0.28 + punch, -s * 0.04, s * 0.22, s * 0.19, 8, '#38bdf8', '#0369a1', 2);
  } else if (plantId === 'pen_ka') {
    const spanH = opts.fullSpan ? CELL_H * 1.26 : s * 0.54;
    const bodyW = opts.fullSpan ? s * 0.64 : s * 0.42;
    drawCactusColumnRibbed(ctx, -bodyW * 0.92, -spanH * 0.28, bodyW * 0.45, spanH * 0.38, '#16a34a', '#052e16', 2);
    drawCactusColumnRibbed(ctx, bodyW * 0.92, -spanH * 0.45, bodyW * 0.45, spanH * 0.42, '#16a34a', '#052e16', 2);
    drawCactusColumnRibbed(ctx, 0, -spanH, bodyW * 1.24, spanH * 2, '#22c55e', '#052e16', opts.fullSpan ? 7 : 3);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.34;
      drawPointedPetal(ctx, 0, -spanH, a, s * 0.26, s * 0.09, '#f472b6', '#831843', '#fbcfe8', 1.5);
    }
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, bodyW * 0.5, spanH * 0.5, '#14532d');
    drawArticulatedEyes(ctx, -bodyW * 0.24, bodyW * 0.24, -spanH * 0.32, s * 0.085, true, false, 0.25, isBlinking);
  } else if (plantId === 'glacier_shroom') {
    drawShadedCircle(ctx, 0, s * 0.14, s * 0.56, 'rgba(56,189,248,0.22)', '#7dd3fc', 1.8, false);
    drawOrganicMushroom(ctx, s, s * 0.46, s * 0.42, '#38bdf8', '#e0f2fe', '#bae6fd', '#0369a1');
    for (const [dx, hMul] of [
      [-s * 0.2, 0.24],
      [0, 0.34],
      [s * 0.2, 0.24],
    ] as const) {
      drawPointedPetal(ctx, dx, -s * 0.34, 0, s * hMul, s * 0.08, '#bae6fd', '#0369a1', '#ffffff', 1.5);
    }
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.12, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'gear_nut') {
    drawRibbedFruitBody(ctx, 0, s * 0.02, s * 0.38, s * 0.46, '#b45309', '#451a03', 4);
    drawBotanicalLeaf(ctx, -s * 0.06, -s * 0.4, -0.5, s * 0.24, s * 0.1, '#22c55e', '#14532d', 1.6);
    drawBotanicalLeaf(ctx, s * 0.06, -s * 0.4, 0.5, s * 0.24, s * 0.1, '#22c55e', '#14532d', 1.6);
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.36, s * 0.44, '#451a03');
    drawArticulatedEyes(ctx, -s * 0.12, s * 0.12, -s * 0.12, s * 0.064, true, false, 0.2, isBlinking);
  } else if (
    plantId === 'iron_oak' ||
    plantId === 'bulwark_baobab' ||
    plantId === 'mangrove_breaker' ||
    plantId === 'echo_cypress' ||
    plantId === 'hollowthorn_acacia'
  ) {
    if (plantId === 'mangrove_breaker') {
      for (const dir of [-1, -0.45, 0.45, 1]) {
        drawSwayingStem(ctx, s * 0.85, dir * s * 0.1, '#78350f', dir * s * 0.32, s * 0.06, false);
      }
      drawBotanicalLeaf(ctx, -s * 0.14, -s * 0.08, -0.6, s * 0.36, s * 0.16, '#16a34a', '#052e16', 1.9);
      drawBotanicalLeaf(ctx, s * 0.14, -s * 0.08, 0.6, s * 0.36, s * 0.16, '#22c55e', '#052e16', 1.9);
      drawBotanicalLeaf(ctx, 0, -s * 0.12, 0, s * 0.38, s * 0.18, '#15803d', '#052e16', 2);
      drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.22, s * 0.056, true, false, 0.2, isBlinking);
    } else if (plantId === 'echo_cypress') {
      drawShadedRoundRect(ctx, -s * 0.09, s * 0.1, s * 0.18, s * 0.32, 4, '#78350f', '#451a03', 1.8);
      for (let tier = 0; tier < 3; tier++) {
        const ty = s * 0.12 - tier * s * 0.2;
        const tw = s * (0.38 - tier * 0.08);
        ctx.beginPath();
        ctx.moveTo(-tw, ty);
        ctx.quadraticCurveTo(-tw * 0.4, ty - s * 0.14, 0, ty - s * 0.28);
        ctx.quadraticCurveTo(tw * 0.4, ty - s * 0.14, tw, ty);
        ctx.closePath();
        ctx.fillStyle = makeLinearShade(ctx, 0, ty - s * 0.28, 0, ty, tier % 2 === 0 ? '#15803d' : '#166534');
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#064e3b';
        ctx.stroke();
      }
      drawShadedCircle(ctx, 0, -s * 0.46, s * 0.08, '#38bdf8', '#0284c7', 1.4);
      drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.06, s * 0.052, false, false, 0.2, isBlinking);
    } else {
      const isBaobab = plantId === 'bulwark_baobab';
      const trunkW = isBaobab ? s * 0.32 : s * 0.24;
      const trunkH = isBaobab ? s * 0.54 : s * 0.5;
      drawRibbedFruitBody(ctx, 0, s * 0.14, trunkW, trunkH * 0.55, primary, '#451a03', 3, '#451a03');
      const canopyCol = plantId === 'hollowthorn_acacia' ? '#4d7c0f' : '#16a34a';
      drawBotanicalLeaf(ctx, -s * 0.14, -s * 0.16, -0.7, s * 0.36, s * 0.16, canopyCol, '#14532d', 1.9);
      drawBotanicalLeaf(ctx, s * 0.14, -s * 0.16, 0.7, s * 0.36, s * 0.16, canopyCol, '#14532d', 1.9);
      drawBotanicalLeaf(ctx, 0, -s * 0.18, 0, s * 0.4, s * 0.18, '#22c55e', '#14532d', 2);
      if (plantId === 'hollowthorn_acacia') {
        drawShadedCircle(ctx, -s * 0.18, -s * 0.36, s * 0.06, '#ef4444', '#7f1d1d', 1.2);
        drawShadedCircle(ctx, s * 0.18, -s * 0.28, s * 0.06, '#ef4444', '#7f1d1d', 1.2);
      }
      drawBruiseCracks(ctx, opts.hpRatio ?? 1, trunkW, trunkH * 0.6, '#451a03');
      drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, s * 0.04, s * 0.056, true, false, 0.2, isBlinking);
    }
  } else if (plantId === 'coral_wall' || plantId === 'bubble_kelp') {
    if (plantId === 'coral_wall') {
      for (let i = -2; i <= 2; i++) {
        const bx = i * s * 0.13;
        const ang = i * 0.16 + Math.sin(opts.time * 3 + i) * 0.08;
        drawPointedPetal(ctx, bx, s * 0.38, ang, s * (0.78 - Math.abs(i) * 0.08), s * 0.14, i % 2 === 0 ? '#0d9488' : '#14b8a6', '#115e59', '#99f6e4', 1.9);
      }
      drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.32, s * 0.32, '#134e4a');
      drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.06, s * 0.058, true, false, 0.2, isBlinking);
    } else {
      drawBezierLeafBase(ctx, s, '#15803d', '#14532d');
      drawPointedPetal(ctx, -s * 0.12, s * 0.26, -0.35 + Math.sin(opts.time * 3.5) * 0.08, s * 0.68, s * 0.13, '#0d9488', '#115e59', '#99f6e4', 1.8);
      drawPointedPetal(ctx, s * 0.12, s * 0.26, 0.35 - Math.sin(opts.time * 3.5) * 0.08, s * 0.68, s * 0.13, '#14b8a6', '#115e59', '#99f6e4', 1.8);
      drawShadedCircle(ctx, 0, -s * 0.1, s * 0.26, 'rgba(165,243,252,0.55)', '#22d3ee', 2.2);
      drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, -s * 0.1, s * 0.052, false, false, 0.2, isBlinking);
    }
  } else if (plantId === 'void_lotus' || plantId === 'portal_lotus') {
    drawBezierLeafBase(ctx, s, '#16a34a', '#14532d');
    const petalCount = 7;
    for (let i = 0; i < petalCount; i++) {
      const a = (Math.PI * 2 * i) / petalCount - Math.PI / 2;
      drawPointedPetal(ctx, 0, s * 0.04, a, s * 0.42, s * 0.15, i % 2 === 0 ? primary : accent, darkenHex(secondary, 0.35), '#ffffff', 1.6);
    }
    drawShadedCircle(ctx, 0, s * 0.04, s * 0.19, primary, darkenHex(secondary, 0.35), 2);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.02, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'plasma_pod') {
    const hx = sway * 0.5;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, 0);
    ctx.save();
    ctx.translate(hx, -s * 0.08);
    ctx.rotate(-0.22);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.44, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = makeLinearShade(ctx, -s * 0.4, -s * 0.2, s * 0.4, s * 0.2, '#16a34a');
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#14532d';
    ctx.stroke();
    for (let p = -1; p <= 1; p++) {
      drawShadedCircle(ctx, p * s * 0.2, 0, s * 0.125, '#e879f9', '#701a75', 1.8);
    }
    ctx.restore();
    drawArticulatedEyes(ctx, hx - s * 0.1, hx + s * 0.1, -s * 0.24, s * 0.048, false, false, 0.2, isBlinking);
  } else if (plantId === 'prism_tulip') {
    const hx = sway * 0.65;
    const hy = -s * 0.18;
    drawSwayingStem(ctx, s, sway, '#16a34a', hx, hy + s * 0.1);
    drawPointedPetal(ctx, hx - s * 0.06, hy + s * 0.14, -0.35, s * 0.44, s * 0.15, accent, '#701a75', '#fef9c3', 1.8);
    drawPointedPetal(ctx, hx + s * 0.06, hy + s * 0.14, 0.35, s * 0.44, s * 0.15, accent, '#701a75', '#fef9c3', 1.8);
    drawPointedPetal(ctx, hx, hy + s * 0.16, 0, s * 0.48, s * 0.18, primary, '#701a75', '#fdf4ff', 2);
    drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy - s * 0.04, s * 0.05, false, false, 0.2, isBlinking);
  } else if (plantId === 'crystal_fern' || plantId === 'spiral_fern') {
    for (const dir of [-1, 1]) {
      drawBotanicalLeaf(ctx, 0, s * 0.32, dir * 0.68, s * 0.66, s * 0.17, primary, darkenHex(secondary, 0.35), 2);
      drawShadedCircle(ctx, dir * s * 0.32, -s * 0.32, s * 0.08, accent, darkenHex(secondary, 0.35), 1.5);
    }
    drawBotanicalLeaf(ctx, 0, s * 0.32, 0, s * 0.72, s * 0.16, primary, darkenHex(secondary, 0.35), 2);
    drawArticulatedEyes(ctx, -s * 0.07, s * 0.07, -s * 0.06, s * 0.048, false, false, 0.2, isBlinking);
  } else if (plantId === 'mirror_leaf') {
    const hx = sway * 0.5;
    drawSwayingStem(ctx, s, sway, '#065f46', hx, -s * 0.04);
    drawBotanicalLeaf(ctx, hx, s * 0.22, 0, s * 0.68, s * 0.34, '#6ee7b7', '#065f46', 2.2);
    drawArticulatedEyes(ctx, hx - s * 0.09, hx + s * 0.09, -s * 0.12, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'magma_pepper') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.12, -s * 0.32);
    ctx.bezierCurveTo(s * 0.28, -s * 0.3, s * 0.36, s * 0.18, s * 0.04, s * 0.4);
    ctx.bezierCurveTo(-s * 0.14, s * 0.24, -s * 0.28, -s * 0.05, -s * 0.12, -s * 0.32);
    ctx.closePath();
    ctx.fillStyle = makeRadialShade(ctx, -s * 0.02, -s * 0.06, s * 0.4, '#ef4444');
    ctx.fill();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = '#7f1d1d';
    ctx.stroke();
    drawBotanicalLeaf(ctx, -s * 0.04, -s * 0.3, -0.3, s * 0.22, s * 0.09, '#22c55e', '#14532d', 1.7);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.08, s * 0.054, true, false, 0.2, isBlinking);
  } else if (plantId === 'star_anise') {
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 - Math.PI / 2;
      drawPointedPetal(ctx, 0, 0, a, s * 0.46, s * 0.13, '#b45309', '#451a03', '#fde68a', 1.8);
      drawShadedCircle(ctx, Math.cos(a - Math.PI / 2) * s * 0.28, Math.sin(a - Math.PI / 2) * s * 0.28, s * 0.052, '#fde68a', '#78350f', 1.1);
    }
    drawShadedCircle(ctx, 0, 0, s * 0.19, '#92400e', '#451a03', 1.8);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.02, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'catapult_liana') {
    drawSwayingStem(ctx, s, sway, '#78350f', 0, -s * 0.32, false);
    drawRibbedFruitBody(ctx, -s * 0.02, s * 0.08, s * 0.26, s * 0.24, '#84cc16', '#3f6212', 3);
    drawBotanicalLeaf(ctx, 0, -s * 0.24, 0, s * 0.24, s * 0.13, '#bef264', '#3f6212', 1.8);
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.08, s * 0.04, s * 0.052, true, false, 0.2, isBlinking);
  } else if (def.isMushroom) {
    if (plantId === 'ink_puffball') {
      drawRibbedFruitBody(ctx, 0, 0, s * 0.36, s * 0.34, primary, '#0f172a', 4);
      drawShadedCircle(ctx, 0, -s * 0.32, s * 0.095, accent, '#0f172a', 1.5);
    } else if (plantId === 'luminous_mycelium') {
      for (const [ox, oy, rad] of [
        [-s * 0.2, s * 0.06, s * 0.22],
        [s * 0.2, s * 0.08, s * 0.2],
        [0, -s * 0.06, s * 0.28],
      ] as const) {
        ctx.save();
        ctx.translate(ox, oy);
        drawOrganicMushroom(ctx, s * 0.72, rad, rad * 0.95, primary, '#f1f5f9', accent, darkenHex(secondary, 0.38));
        ctx.restore();
      }
    } else {
      drawOrganicMushroom(ctx, s, s * 0.42, s * 0.4, primary, '#f1f5f9', accent, darkenHex(secondary, 0.38));
    }
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.12, s * 0.05, false, false, 0.2, isBlinking);
  } else if (def.isGround) {
    if (plantId === 'sinkhole_tule') {
      drawRibbedFruitBody(ctx, 0, s * 0.2, s * 0.44, s * 0.22, '#451a03', '#292524', 3);
      for (const [lx, rot] of [
        [-s * 0.22, -0.25],
        [-s * 0.08, -0.08],
        [s * 0.08, 0.08],
        [s * 0.22, 0.25],
      ] as const) {
        drawBotanicalLeaf(ctx, lx, s * 0.24, rot, s * 0.42, s * 0.09, '#15803d', '#064e3b', 1.7);
      }
    } else {
      for (const [lx, rot] of [
        [-s * 0.26, -0.9],
        [0, 0],
        [s * 0.26, 0.9],
      ] as const) {
        drawBotanicalLeaf(ctx, lx, s * 0.26, rot, s * 0.34, s * 0.14, primary, darkenHex(secondary, 0.38), 1.8);
      }
      drawShadedCircle(ctx, -s * 0.12, s * 0.1, s * 0.075, accent, darkenHex(secondary, 0.38), 1.2);
      drawShadedCircle(ctx, s * 0.14, s * 0.14, s * 0.065, accent, darkenHex(secondary, 0.38), 1.2);
    }
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.18, s * 0.045, false, false, 0.2, isBlinking);
  } else if (plantId === 'capacitor_nopal' || plantId === 'bolt_cactus') {
    drawCactusColumnRibbed(ctx, -s * 0.26, -s * 0.14, s * 0.2, s * 0.28, primary, darkenHex(secondary, 0.38), 2);
    drawCactusColumnRibbed(ctx, s * 0.26, -s * 0.2, s * 0.2, s * 0.28, primary, darkenHex(secondary, 0.38), 2);
    drawCactusColumnRibbed(ctx, 0, -s * 0.28, s * 0.42, s * 0.64, primary, darkenHex(secondary, 0.38), 4);
    drawPointedPetal(ctx, 0, -s * 0.28, -0.35, s * 0.22, s * 0.08, accent, '#b45309', '#ffffff', 1.5);
    drawPointedPetal(ctx, 0, -s * 0.28, 0.35, s * 0.22, s * 0.08, accent, '#b45309', '#ffffff', 1.5);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.06, s * 0.052, true, false, 0.2, isBlinking);
  } else if (
    plantId === 'cluster_pineapple' ||
    plantId === 'hydraulic_cucumber' ||
    plantId === 'hura_dynamite' ||
    plantId === 'lantern_berry' ||
    plantId === 'spring_onion'
  ) {
    if (plantId === 'cluster_pineapple') {
      for (const rot of [-0.45, 0, 0.45]) {
        drawBotanicalLeaf(ctx, 0, -s * 0.26, rot, s * 0.34, s * 0.1, '#16a34a', '#14532d', 1.7);
      }
      drawRibbedFruitBody(ctx, 0, s * 0.04, s * 0.32, s * 0.37, '#facc15', '#854d0e', 5, '#b45309');
    } else if (plantId === 'spring_onion') {
      for (const [sx, rot] of [
        [-s * 0.1, -0.2],
        [0, 0],
        [s * 0.1, 0.2],
      ] as const) {
        drawBotanicalLeaf(ctx, sx, s * 0.12, rot, s * 0.58, s * 0.09, '#84cc16', '#15803d', 1.8);
      }
      drawRibbedFruitBody(ctx, 0, s * 0.18, s * 0.26, s * 0.24, '#f8fafc', '#15803d', 3);
    } else if (plantId === 'lantern_berry') {
      drawSwayingStem(ctx, s, sway, '#16a34a', s * 0.12, -s * 0.26);
      drawRibbedFruitBody(ctx, s * 0.14, -s * 0.04, s * 0.28, s * 0.28, '#f97316', '#9a3412', 4);
      drawShadedCircle(ctx, s * 0.14, -s * 0.02, s * 0.14, '#fef08a', 'transparent', 0, false);
    } else {
      drawRibbedFruitBody(ctx, 0, s * 0.02, s * 0.25, s * 0.34, primary, darkenHex(secondary, 0.38), 3);
      drawBotanicalLeaf(ctx, 0, -s * 0.28, 0, s * 0.2, s * 0.09, accent, darkenHex(secondary, 0.38), 1.6);
    }
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.02, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'resonator_bamboo' || plantId === 'bamboo_cannon' || plantId === 'horsetail_rod' || plantId === 'wind_reed') {
    const stalks = plantId === 'bamboo_cannon' ? [-0.08, 0.1] : [-0.2, 0, 0.2];
    for (let i = 0; i < stalks.length; i++) {
      const sx = stalks[i] * s;
      const sh = s * (0.64 - i * 0.06);
      drawShadedRoundRect(ctx, sx - s * 0.085, s * 0.36 - sh, s * 0.17, sh, 4, primary, darkenHex(secondary, 0.38), 2);
      // Bamboo segment node rings & sprout leaves
      ctx.strokeStyle = darkenHex(secondary, 0.42);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - s * 0.09, s * 0.12);
      ctx.lineTo(sx + s * 0.09, s * 0.12);
      ctx.moveTo(sx - s * 0.09, -s * 0.12);
      ctx.lineTo(sx + s * 0.09, -s * 0.12);
      ctx.stroke();
      drawBotanicalLeaf(ctx, sx + s * 0.06, -s * 0.12, 0.85, s * 0.2, s * 0.07, '#4ade80', '#14532d', 1.4);
    }
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.08, s * 0.05, true, false, 0.2, isBlinking);
  } else if (plantId === 'imitater') {
    drawRibbedFruitBody(ctx, 0, s * 0.04, s * 0.34, s * 0.36, '#f1f5f9', '#475569', 2);
    // Mime beret & striped scarf collar
    drawShadedRoundRect(ctx, -s * 0.24, -s * 0.38, s * 0.46, s * 0.14, 7, '#334155', '#0f172a', 2);
    drawShadedCircle(ctx, s * 0.08, -s * 0.44, s * 0.07, '#94a3b8', '#334155', 1.4);
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.02, s * 0.056, false, false, 0.2, isBlinking);
  } else if (plantId === 'cloud_cauliflower') {
    drawBotanicalLeaf(ctx, -s * 0.16, s * 0.26, -0.9, s * 0.38, s * 0.15, '#22c55e', '#14532d', 1.9);
    drawBotanicalLeaf(ctx, s * 0.16, s * 0.26, 0.9, s * 0.38, s * 0.15, '#22c55e', '#14532d', 1.9);
    for (const [fx, fy, fr] of [
      [-s * 0.2, -s * 0.1, s * 0.2],
      [s * 0.2, -s * 0.1, s * 0.2],
      [0, -s * 0.22, s * 0.24],
      [0, 0, s * 0.25],
    ] as const) {
      drawShadedCircle(ctx, fx, fy, fr, '#f8fafc', '#94a3b8', 2);
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.04, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'artichoke_guard') {
    for (let row = 0; row < 2; row++) {
      for (const dir of [-1, 0, 1]) {
        drawPointedPetal(
          ctx,
          dir * s * 0.14,
          s * (0.28 - row * 0.2),
          dir * 0.35,
          s * 0.38,
          s * 0.16,
          row === 0 ? '#4d7c0f' : '#65a30d',
          '#365314',
          '#bef264',
          1.9,
        );
      }
    }
    drawPointedPetal(ctx, 0, -s * 0.26, 0, s * 0.24, s * 0.12, '#a855f7', '#581c87', '#e9d5ff', 1.8);
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.3, s * 0.32, '#365314');
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.04, s * 0.056, true, false, 0.2, isBlinking);
  } else if (plantId === 'night_dahlia') {
    const hx = sway * 0.6;
    const hy = -s * 0.16;
    drawSwayingStem(ctx, s, sway, '#3b0764', hx, hy);
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10 + opts.time * 0.25;
      drawPointedPetal(ctx, hx + Math.cos(a) * s * 0.12, hy + Math.sin(a) * s * 0.12, a + Math.PI / 2, s * 0.32, s * 0.11, i % 2 === 0 ? '#7e22ce' : '#a855f7', '#3b0764', '#e9d5ff', 1.6);
    }
    drawShadedCircle(ctx, hx, hy, s * 0.22, '#4c1d95', '#1e1b4b', 2.2);
    drawArticulatedEyes(ctx, hx - s * 0.09, hx + s * 0.09, hy - s * 0.02, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'flamethrower_chili') {
    drawRibbedFruitBody(ctx, -s * 0.06, -s * 0.06, s * 0.32, s * 0.2, '#ef4444', '#7f1d1d', 2);
    drawBotanicalLeaf(ctx, -s * 0.22, -s * 0.22, -0.6, s * 0.2, s * 0.09, '#22c55e', '#14532d', 1.6);
    drawShadedRoundRect(ctx, s * 0.18, -s * 0.16, s * 0.26, s * 0.18, 6, '#f97316', '#9a3412', 2);
    drawFlameTongue(ctx, s * 0.48, -s * 0.04, s * 0.11, s * 0.18, '#f97316', '#fde047', '#9a3412', Math.sin(opts.time * 12) * 3);
    drawArticulatedEyes(ctx, -s * 0.12, s * 0.06, -s * 0.1, s * 0.052, true, false, 0.25, isBlinking);
  } else if (plantId === 'ink_blackberry') {
    for (const [bx, by, br] of [
      [-s * 0.16, -s * 0.06, s * 0.16],
      [s * 0.16, -s * 0.04, s * 0.16],
      [0, -s * 0.22, s * 0.18],
      [0, s * 0.06, s * 0.2],
    ] as const) {
      drawShadedCircle(ctx, bx, by, br, '#312e81', '#0f172a', 2);
    }
    drawBotanicalLeaf(ctx, 0, -s * 0.34, 0, s * 0.2, s * 0.09, '#16a34a', '#14532d', 1.6);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.04, s * 0.05, true, false, 0.2, isBlinking);
  } else if (plantId === 'mantis_orchid') {
    ctx.save();
    if (opts.hidden) ctx.globalAlpha *= 0.52;
    const hx = sway * 0.5;
    const hy = -s * 0.16;
    drawSwayingStem(ctx, s, sway, '#3f6212', hx, hy);
    for (const dir of [-1, 1]) {
      drawPointedPetal(ctx, hx + dir * s * 0.14, hy + s * 0.04, dir * (1.2 + attack * 0.35), s * 0.38, s * 0.11, '#a3e635', '#365314', '#ecfccb', 1.8);
    }
    drawPointedPetal(ctx, hx, hy - s * 0.08, -0.4, s * 0.34, s * 0.14, '#f472b6', '#9d174d', '#fdf2f8', 1.8);
    drawPointedPetal(ctx, hx, hy - s * 0.08, 0.4, s * 0.34, s * 0.14, '#f472b6', '#9d174d', '#fdf2f8', 1.8);
    drawShadedCircle(ctx, hx, hy, s * 0.2, '#f472b6', '#9d174d', 2.1);
    drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy - s * 0.02, s * 0.052, true, false, 0.25, isBlinking);
    ctx.restore();
  } else if (plantId === 'snooze_shroom') {
    drawOrganicMushroom(ctx, s, s * 0.42, s * 0.4, '#c084fc', '#f5f3ff', '#e9d5ff', '#581c87');
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.12, s * 0.05, false, false, 0.2, true);
  } else if (plantId === 'popcorn_maize') {
    drawBotanicalLeaf(ctx, -s * 0.22, s * 0.28, -0.45, s * 0.48, s * 0.14, '#22c55e', '#14532d', 1.8);
    drawBotanicalLeaf(ctx, s * 0.22, s * 0.28, 0.45, s * 0.48, s * 0.14, '#22c55e', '#14532d', 1.8);
    drawRibbedFruitBody(ctx, 0, s * 0.08, s * 0.24, s * 0.3, '#facc15', '#a16207', 4);
    for (const px of [-s * 0.16, 0, s * 0.16]) {
      drawShadedCircle(ctx, px, -s * 0.26, s * 0.13, '#fef9c3', '#ca8a04', 1.6);
    }
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, s * 0.04, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'zucchini_mortar') {
    ctx.save();
    ctx.rotate(-0.32);
    drawRibbedFruitBody(ctx, 0, -s * 0.04, s * 0.27, s * 0.38, '#15803d', '#052e16', 4, '#22c55e');
    drawShadedCircle(ctx, 0, -s * 0.38, s * 0.19, '#052e16', '#86efac', 1.8);
    ctx.restore();
    drawArticulatedEyes(ctx, -s * 0.12, s * 0.08, 0, s * 0.054, true, false, 0.2, isBlinking);
  } else if (plantId === 'sap_peashooter') {
    const hx = -s * 0.04 + sway;
    const hy = -s * 0.2;
    drawSwayingStem(ctx, s, sway, '#b45309', hx, hy);
    drawPeashooterHead(ctx, hx, hy, s, '#f59e0b', '#78350f', {
      isBlinking,
      mouthInnerCol: '#451a03',
      lipCol: '#fbbf24',
      crestCol: '#d97706',
    });
    drawShadedCircle(ctx, hx + s * 0.42, hy + s * 0.14, s * 0.075, '#fde047', '#b45309', 1.4);
  } else if (plantId === 'killer_sunflower') {
    const hx = sway * 0.6;
    const hy = -s * 0.18;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + opts.time * 0.8;
      drawPointedPetal(ctx, hx + Math.cos(a) * s * 0.15, hy + Math.sin(a) * s * 0.15, a + Math.PI / 2, s * 0.34, s * 0.1, i % 2 === 0 ? '#f97316' : '#facc15', '#7c2d12', '#fef08a', 1.6);
    }
    drawShadedCircle(ctx, hx, hy, s * 0.24, '#7c2d12', '#451a03', 2.2);
    drawArticulatedEyes(ctx, hx - s * 0.09, hx + s * 0.09, hy - s * 0.03, s * 0.055, true, false, 0.2, isBlinking);
  } else if (plantId === 'sprouting_avocado') {
    if (opts.avocadoStage === 2) {
      drawRibbedFruitBody(ctx, 0, s * 0.16, s * 0.18, s * 0.24, '#78350f', '#451a03', 2);
      drawBotanicalLeaf(ctx, -s * 0.14, -s * 0.1, -0.7, s * 0.36, s * 0.16, '#16a34a', '#14532d', 1.9);
      drawBotanicalLeaf(ctx, s * 0.14, -s * 0.1, 0.7, s * 0.36, s * 0.16, '#22c55e', '#14532d', 1.9);
      drawBotanicalLeaf(ctx, 0, -s * 0.14, 0, s * 0.38, s * 0.18, '#4d7c0f', '#14532d', 2);
      drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.26, s * 0.054, false, false, 0.2, isBlinking);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.42);
      ctx.bezierCurveTo(s * 0.2, -s * 0.38, s * 0.38, -s * 0.04, s * 0.32, s * 0.26);
      ctx.bezierCurveTo(s * 0.22, s * 0.44, -s * 0.22, s * 0.44, -s * 0.32, s * 0.26);
      ctx.bezierCurveTo(-s * 0.38, -s * 0.04, -s * 0.2, -s * 0.38, 0, -s * 0.42);
      ctx.closePath();
      ctx.fillStyle = makeRadialShade(ctx, 0, 0, s * 0.44, '#65a30d');
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#365314';
      ctx.stroke();
      drawShadedCircle(ctx, 0, s * 0.12, s * 0.17, '#78350f', '#451a03', 2);
      drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.3, s * 0.36, '#365314');
      drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.14, s * 0.056, false, false, 0.2, isBlinking);
    }
  } else if (plantId === 'stink_rafflesia') {
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      drawPointedPetal(ctx, Math.cos(a) * s * 0.12, Math.sin(a) * s * 0.12, a + Math.PI / 2, s * 0.38, s * 0.22, '#be123c', '#4c0519', '#fda4af', 2);
    }
    drawShadedCircle(ctx, 0, 0, s * 0.21, '#881337', '#4c0519', 2.2);
    drawShadedCircle(ctx, -s * 0.22, -s * 0.16, s * 0.045, '#fde68a', 'transparent', 0, false);
    drawShadedCircle(ctx, s * 0.24, s * 0.08, s * 0.045, '#fde68a', 'transparent', 0, false);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, -s * 0.02, s * 0.05, true, false, 0.2, isBlinking);
  } else if (plantId === 'drum_beet') {
    drawRibbedFruitBody(ctx, 0, s * 0.06, s * 0.36, s * 0.34, '#e11d48', '#881337', 3);
    drawShadedRoundRect(ctx, -s * 0.26, -s * 0.28, s * 0.52, s * 0.14, 6, '#fda4af', '#9f1239', 1.8);
    for (const dir of [-1, 1]) {
      drawSwayingStem(ctx, s * 0.65, 0, '#15803d', dir * s * 0.26, -s * 0.38 - attack * s * 0.12, false);
      drawShadedCircle(ctx, dir * s * 0.26, -s * 0.38 - attack * s * 0.12, s * 0.07, '#4ade80', '#14532d', 1.4);
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, s * 0.04, s * 0.055, true, false, 0.2, isBlinking);
  } else if (plantId === 'frost_blueberry') {
    for (const [bx, by, br] of [
      [-s * 0.18, s * 0.02, s * 0.18],
      [s * 0.18, s * 0.02, s * 0.18],
      [0, -s * 0.18, s * 0.22],
    ] as const) {
      drawShadedCircle(ctx, bx, by, br, '#38bdf8', '#0369a1', 2);
    }
    drawBotanicalLeaf(ctx, 0, -s * 0.36, 0, s * 0.2, s * 0.09, '#e0f2fe', '#0284c7', 1.5);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, -s * 0.18, s * 0.048, false, false, 0.2, isBlinking);
  } else if (plantId === 'healing_lotus') {
    drawBezierLeafBase(ctx, s, '#16a34a', '#14532d');
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      drawPointedPetal(ctx, 0, s * 0.04, a, s * 0.34, s * 0.14, '#f9a8d4', '#be185d', '#fdf2f8', 1.6);
    }
    drawShadedCircle(ctx, 0, s * 0.04, s * 0.14, '#fef08a', '#ca8a04', 1.5);
    drawArticulatedEyes(ctx, -s * 0.06, s * 0.06, s * 0.04, s * 0.042, false, false, 0.2, isBlinking);
  } else if (plantId === 'wasabi_root') {
    drawRibbedFruitBody(ctx, 0, s * 0.1, s * 0.3, s * 0.28, '#84cc16', '#3f6212', 4);
    drawBotanicalLeaf(ctx, -s * 0.12, -s * 0.16, -0.45, s * 0.32, s * 0.13, '#bef264', '#3f6212', 1.8);
    drawBotanicalLeaf(ctx, s * 0.12, -s * 0.16, 0.45, s * 0.32, s * 0.13, '#22c55e', '#14532d', 1.8);
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, s * 0.04, s * 0.056, true, false, 0.2, isBlinking);
  } else if (plantId === 'blowgun_bamboo') {
    drawShadedRoundRect(ctx, -s * 0.12, -s * 0.44, s * 0.24, s * 0.82, 5, '#22c55e', '#14532d', 2.2);
    drawShadedRoundRect(ctx, 0, -s * 0.3, s * 0.44, s * 0.14, 5, '#4ade80', '#14532d', 2);
    drawBotanicalLeaf(ctx, -s * 0.1, -s * 0.2, -0.9, s * 0.22, s * 0.08, '#84cc16', '#14532d', 1.5);
    drawArticulatedEyes(ctx, -s * 0.06, s * 0.08, -s * 0.24, s * 0.048, true, false, 0.25, isBlinking);
  } else if (plantId === 'seed_watermelon') {
    drawRibbedFruitBody(ctx, 0, 0, s * 0.42, s * 0.36, '#16a34a', '#14532d', 5, '#052e16');
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.04, s * 0.056, true, false, 0.2, isBlinking);
  } else if (plantId === 'tactical_gatling_pea') {
    const hx = -s * 0.06 + sway;
    const hy = -s * 0.18;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    // 4 sculpted organic pea-pod barrels arranged cleanly
    for (const by of [-s * 0.14, -s * 0.05, s * 0.04, s * 0.13]) {
      drawShadedRoundRect(ctx, hx + s * 0.12, hy + by - s * 0.05, s * 0.42, s * 0.095, 4, '#22c55e', '#14532d', 1.6);
    }
    drawPeashooterHead(ctx, hx, hy, s, '#4ade80', '#14532d', { isBlinking, angry: true, snoutScale: 0.72 });
    // Sculpted pumpkin-rind tactical helmet with chin strap & green stem
    ctx.beginPath();
    ctx.arc(hx, hy - s * 0.04, s * 0.33, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fillStyle = makeRadialShade(ctx, hx, hy - s * 0.2, s * 0.33, '#f97316');
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#9a3412';
    ctx.stroke();
    drawShadedRoundRect(ctx, hx - s * 0.05, hy - s * 0.46, s * 0.1, s * 0.13, 3, '#16a34a', '#14532d', 1.6);
    if ((opts.cobCooldown ?? 0) <= 0) {
      drawShadedCircle(ctx, hx + s * 0.42, hy - s * 0.22, s * 0.075, '#fde047', '#ca8a04', 1.4);
    }
  } else if (plantId === 'winter_snowdrop') {
    const hx = sway * 0.6;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, -s * 0.28);
    drawPointedPetal(ctx, hx, -s * 0.28, 2.55, s * 0.32, s * 0.13, '#e0f2fe', '#0284c7', '#ffffff', 1.8);
    drawPointedPetal(ctx, hx, -s * 0.28, -2.55, s * 0.32, s * 0.13, '#f0f9ff', '#0284c7', '#ffffff', 1.8);
    drawPointedPetal(ctx, hx, -s * 0.28, Math.PI, s * 0.35, s * 0.14, '#bae6fd', '#0369a1', '#ffffff', 1.9);
    drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, -s * 0.12, s * 0.048, false, false, 0.2, isBlinking);
  } else if (plantId === 'ember_poppy') {
    const hx = sway * 0.6;
    const hy = -s * 0.16;
    const lit = opts.petalsLit ?? 4;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4 + Math.PI / 4;
      const isLit = i < lit;
      drawPointedPetal(
        ctx,
        hx,
        hy,
        a + Math.PI / 2,
        s * 0.38,
        s * 0.18,
        isLit ? '#fb923c' : '#991b1b',
        isLit ? '#9a3412' : '#450a0a',
        isLit ? '#fef08a' : '#ef4444',
        1.8,
      );
    }
    drawShadedCircle(ctx, hx, hy, s * 0.19, '#450a0a', '#dc2626', 2);
    drawArticulatedEyes(ctx, hx - s * 0.07, hx + s * 0.07, hy - s * 0.02, s * 0.048, true, false, 0.2, isBlinking);
  } else if (plantId === 'toxic_belladonna') {
    drawSwayingStem(ctx, s, sway, '#14532d', sway * 0.5, -s * 0.2);
    drawPointedPetal(ctx, -s * 0.1, -s * 0.2, 2.5, s * 0.36, s * 0.15, '#6b21a8', '#3b0764', '#a3e635', 1.8);
    drawPointedPetal(ctx, s * 0.1, -s * 0.2, -2.5, s * 0.36, s * 0.15, '#7e22ce', '#3b0764', '#a3e635', 1.8);
    drawShadedCircle(ctx, 0, -s * 0.12, s * 0.22, '#581c87', '#1e1b4b', 2.2);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, -s * 0.12, s * 0.052, true, false, 0.2, isBlinking);
  } else if (plantId === 'prickly_pear_nopal') {
    drawCactusColumnRibbed(ctx, -s * 0.28, -s * 0.16, s * 0.22, s * 0.28, '#22c55e', '#14532d', 2);
    drawCactusColumnRibbed(ctx, s * 0.28, -s * 0.16, s * 0.22, s * 0.28, '#22c55e', '#14532d', 2);
    drawCactusColumnRibbed(ctx, 0, -s * 0.24, s * 0.5, s * 0.6, '#16a34a', '#14532d', 3);
    drawRibbedFruitBody(ctx, -s * 0.12, -s * 0.3, s * 0.11, s * 0.13, '#e11d48', '#881337', 2);
    drawRibbedFruitBody(ctx, s * 0.12, -s * 0.3, s * 0.11, s * 0.13, '#e11d48', '#881337', 2);
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.26, s * 0.28, '#14532d');
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.04, s * 0.055, true, false, 0.2, isBlinking);
  } else if (plantId === 'lucky_clover') {
    const hx = sway * 0.5;
    const hy = -s * 0.16;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4 + Math.PI / 4;
      drawPointedPetal(ctx, hx, hy, a + Math.PI / 2, s * 0.36, s * 0.18, '#22c55e', '#14532d', '#bbf7d0', 1.8);
    }
    drawShadedCircle(ctx, hx, hy, s * 0.17, '#fde047', '#ca8a04', 1.8);
    drawArticulatedEyes(ctx, hx - s * 0.07, hx + s * 0.07, hy - s * 0.02, s * 0.046, false, false, 0.2, isBlinking);
  } else if (plantId === 'tear_onion') {
    // Tapered purple onion bulb with glossy skin ribs & sprouting chive tip
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.36);
    ctx.bezierCurveTo(s * 0.24, -s * 0.2, s * 0.42, s * 0.04, s * 0.34, s * 0.26);
    ctx.bezierCurveTo(s * 0.22, s * 0.4, -s * 0.22, s * 0.4, -s * 0.34, s * 0.26);
    ctx.bezierCurveTo(-s * 0.42, s * 0.04, -s * 0.24, -s * 0.2, 0, -s * 0.36);
    ctx.closePath();
    ctx.fillStyle = makeRadialShade(ctx, -s * 0.06, -s * 0.04, s * 0.42, '#a855f7');
    ctx.fill();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = '#581c87';
    ctx.stroke();
    drawBotanicalLeaf(ctx, 0, -s * 0.34, 0, s * 0.22, s * 0.08, '#22c55e', '#14532d', 1.6);
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, 0, s * 0.06, false, true, 0.2, isBlinking);
    drawPointedPetal(ctx, -s * 0.14, s * 0.08, Math.PI, s * 0.14, s * 0.05, '#7dd3fc', '#0284c7', '#ffffff', 1.1);
    drawPointedPetal(ctx, s * 0.14, s * 0.08, Math.PI, s * 0.14, s * 0.05, '#7dd3fc', '#0284c7', '#ffffff', 1.1);
  } else if (plantId === 'cotton_plant') {
    const hx = sway * 0.5;
    drawSwayingStem(ctx, s, sway, '#78350f', hx, -s * 0.12);
    // Brown dried boll sepals + fluffy white cotton puffs
    for (const rot of [-0.9, 0.9, 0]) {
      drawPointedPetal(ctx, hx, -s * 0.04, rot, s * 0.28, s * 0.1, '#78350f', '#451a03', '#b45309', 1.5);
    }
    for (const [cxp, cyp, cr] of [
      [-s * 0.2, -s * 0.12, s * 0.18],
      [s * 0.2, -s * 0.12, s * 0.18],
      [0, -s * 0.26, s * 0.22],
    ] as const) {
      drawShadedCircle(ctx, hx + cxp, cyp, cr, '#f8fafc', '#94a3b8', 2);
    }
    drawArticulatedEyes(ctx, hx - s * 0.09, hx + s * 0.09, -s * 0.22, s * 0.048, false, false, 0.2, isBlinking);
    if ((opts.cobCooldown ?? 0) <= 0) {
      drawShadedCircle(ctx, hx, -s * 0.46, s * 0.075, '#7dd3fc', '#0284c7', 1.4);
    }
  } else if (plantId === 'dragon_pitaya') {
    drawRibbedFruitBody(ctx, 0, 0, s * 0.35, s * 0.36, '#ec4899', '#831843', 3);
    for (const a of [-0.9, -0.35, 0.35, 0.9]) {
      drawPointedPetal(ctx, Math.sin(a) * s * 0.24, -Math.cos(a) * s * 0.24, a, s * 0.24, s * 0.09, '#84cc16', '#365314', '#bef264', 1.5);
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.02, s * 0.056, true, false, 0.2, isBlinking);
  } else if (plantId === 'coconut_palm') {
    drawShadedRoundRect(ctx, -s * 0.11, -s * 0.14, s * 0.22, s * 0.54, 6, '#92400e', '#451a03', 2.2);
    for (const rot of [-1.1, -0.5, 0.5, 1.1]) {
      drawBotanicalLeaf(ctx, 0, -s * 0.2, rot, s * 0.42, s * 0.12, '#22c55e', '#14532d', 1.7);
    }
    drawShadedCircle(ctx, -s * 0.14, -s * 0.02, s * 0.16, '#78350f', '#451a03', 2);
    drawShadedCircle(ctx, s * 0.14, -s * 0.02, s * 0.16, '#78350f', '#451a03', 2);
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.22, s * 0.052, true, false, 0.2, isBlinking);
  } else if (plantId === 'pomegranate_pult') {
    drawRibbedFruitBody(ctx, -s * 0.04, 0, s * 0.34, s * 0.32, '#dc2626', '#7f1d1d', 3);
    drawPointedPetal(ctx, -s * 0.04, -s * 0.28, -0.3, s * 0.18, s * 0.07, '#ef4444', '#7f1d1d', '#fda4af', 1.5);
    drawPointedPetal(ctx, -s * 0.04, -s * 0.28, 0.3, s * 0.18, s * 0.07, '#ef4444', '#7f1d1d', '#fda4af', 1.5);
    drawShadedCircle(ctx, s * 0.14, -s * 0.12, s * 0.12, '#fda4af', '#be123c', 1.5);
    drawSwayingStem(ctx, s * 0.75, -s * 0.1, '#78350f', -s * 0.34, -s * 0.38, false);
    drawShadedCircle(ctx, -s * 0.34, -s * 0.38, s * 0.14, '#ef4444', '#7f1d1d', 1.8);
    drawArticulatedEyes(ctx, -s * 0.12, s * 0.06, -s * 0.04, s * 0.054, false, false, 0.2, isBlinking);
  } else if (plantId === 'screaming_mandrake') {
    drawRibbedFruitBody(ctx, 0, s * 0.04, s * 0.25, s * 0.32, '#d6b384', '#78350f', 2);
    drawBotanicalLeaf(ctx, -s * 0.08, -s * 0.24, -0.5, s * 0.28, s * 0.11, '#4ade80', '#14532d', 1.7);
    drawBotanicalLeaf(ctx, s * 0.08, -s * 0.24, 0.5, s * 0.28, s * 0.11, '#22c55e', '#14532d', 1.7);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.08, s * 0.058, true, true, 0, isBlinking);
    drawShadedCircle(ctx, 0, s * 0.12, s * 0.12, '#451a03', '#78350f', 1.5);
  } else if (plantId === 'phoenix_flower') {
    const hx = sway * 0.55;
    const hy = -s * 0.18;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.32, hy + s * 0.06);
    ctx.quadraticCurveTo(hx, hy + s * 0.22, hx + s * 0.38, hy - s * 0.04);
    ctx.closePath();
    ctx.fillStyle = '#15803d';
    ctx.fill();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (const [rot, col] of [
      [-0.45, '#f97316'],
      [0, '#facc15'],
      [0.45, '#fb923c'],
    ] as const) {
      drawPointedPetal(ctx, hx, hy, rot, s * 0.38, s * 0.1, col, '#9a3412', '#fef08a', 1.6);
    }
    drawPointedPetal(ctx, hx + s * 0.1, hy - s * 0.04, 1.15, s * 0.24, s * 0.08, '#4f46e5', '#312e81', '#a5b4fc', 1.6);
    drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy + s * 0.02, s * 0.048, true, false, 0.2, isBlinking);
  } else if (plantId === 'rotobaga') {
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4 + opts.time * 4;
      drawBotanicalLeaf(ctx, 0, -s * 0.24, a, s * 0.34, s * 0.11, '#22c55e', '#14532d', 1.6);
    }
    drawRibbedFruitBody(ctx, 0, s * 0.04, s * 0.3, s * 0.28, '#a855f7', '#581c87', 3);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, 0, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'red_stinger') {
    const col = opts.plantCol ?? 0;
    const isShield = col >= 6;
    if (isShield) {
      for (const rot of [-0.5, 0, 0.5]) {
        drawPointedPetal(ctx, 0, s * 0.28, rot, s * 0.68, s * 0.22, '#991b1b', '#450a0a', '#fca5a5', 2.1);
      }
    } else {
      drawSwayingStem(ctx, s, sway, '#15803d', sway * 0.4, -s * 0.14);
      drawPointedPetal(ctx, -s * 0.04, -s * 0.1, -0.6, s * 0.36, s * 0.15, '#ef4444', '#7f1d1d', '#fca5a5', 1.8);
      drawPointedPetal(ctx, -s * 0.04, -s * 0.04, -1.2, s * 0.34, s * 0.14, '#dc2626', '#7f1d1d', '#fca5a5', 1.8);
      drawShadedCircle(ctx, s * 0.04, -s * 0.12, s * 0.24, '#ef4444', '#7f1d1d', 2.2);
    }
    drawArticulatedEyes(ctx, -s * 0.06, s * 0.12, -s * 0.14, s * 0.052, true, false, 0.2, isBlinking);
  } else if (plantId === 'akee') {
    drawSwayingStem(ctx, s, sway, '#15803d', 0, -s * 0.08);
    drawRibbedFruitBody(ctx, 0, -s * 0.12, s * 0.34, s * 0.32, '#ef4444', '#7f1d1d', 3);
    drawShadedCircle(ctx, 0, -s * 0.08, s * 0.17, '#fde047', '#ca8a04', 1.6);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.16, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'snow_pea') {
    const hx = -s * 0.04 + sway;
    const hy = -s * 0.2;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    for (const ang of [-1.8, -1.2, -0.6]) {
      drawPointedPetal(ctx, hx - s * 0.22, hy, ang, s * 0.24, s * 0.08, '#bae6fd', '#0284c7', '#ffffff', 1.4);
    }
    drawPeashooterHead(ctx, hx, hy, s, '#38bdf8', '#0369a1', {
      isBlinking,
      mouthInnerCol: '#082f49',
      lipCol: '#7dd3fc',
      crestCol: '#0ea5e9',
    });
  } else if (plantId === 'chomper') {
    drawSwayingStem(ctx, s, sway * 0.4, '#16a34a', 0, -s * 0.12);
    // Back purple spiky mane
    for (const rot of [-0.7, -0.25]) {
      drawPointedPetal(ctx, -s * 0.12, -s * 0.18, rot, s * 0.34, s * 0.1, '#22c55e', '#14532d', '#bbf7d0', 1.5);
    }
    // Sculpted wide flytrap maw with pink inner lip & jagged teeth
    ctx.beginPath();
    ctx.arc(0, -s * 0.16, s * (opts.chomping ? 0.38 : 0.35), opts.chomping ? 0 : 0.35, opts.chomping ? Math.PI * 2 : Math.PI * 1.85);
    if (!opts.chomping) ctx.lineTo(0, -s * 0.16);
    ctx.closePath();
    ctx.fillStyle = makeRadialShade(ctx, -s * 0.06, -s * 0.18, s * 0.38, '#9333ea');
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#3b0764';
    ctx.stroke();
    if (!opts.chomping) {
      ctx.fillStyle = '#ffffff';
      for (const tx of [s * 0.1, s * 0.22, s * 0.32]) {
        ctx.beginPath();
        ctx.moveTo(tx - 3, -s * 0.22);
        ctx.lineTo(tx, -s * 0.13);
        ctx.lineTo(tx + 3, -s * 0.22);
        ctx.closePath();
        ctx.fill();
      }
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.08, -s * 0.3, s * 0.05, true, false, 0.2, isBlinking);
  } else if (plantId === 'cactus') {
    if (opts.hidden) {
      drawCactusColumnRibbed(ctx, 0, s * 0.16, s * 0.84, s * 0.22, '#16a34a', '#14532d', 1);
      drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, s * 0.22, s * 0.045, true, false, 0.2, isBlinking);
    } else {
      drawCactusColumnRibbed(ctx, -s * 0.28, -s * 0.14, s * 0.2, s * 0.26, '#22c55e', '#14532d', 2);
      drawCactusColumnRibbed(ctx, s * 0.28, -s * 0.2, s * 0.2, s * 0.26, '#22c55e', '#14532d', 2);
      drawCactusColumnRibbed(ctx, 0, -s * 0.34, s * 0.44, s * 0.72, '#16a34a', '#14532d', 4);
      const flCol = opts.permanentEmpowered ? '#38bdf8' : '#f472b6';
      drawPointedPetal(ctx, 0, -s * 0.34, -0.45, s * 0.22, s * 0.08, flCol, '#831843', '#ffffff', 1.4);
      drawPointedPetal(ctx, 0, -s * 0.34, 0.45, s * 0.22, s * 0.08, flCol, '#831843', '#ffffff', 1.4);
      drawPointedPetal(ctx, 0, -s * 0.34, 0, s * 0.25, s * 0.09, flCol, '#831843', '#ffffff', 1.5);
      drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.12, s * 0.054, true, false, 0.2, isBlinking);
    }
  } else if (plantId === 'cold_snapdragon') {
    drawSwayingStem(ctx, s, sway, '#0e7490', 0, -s * 0.1);
    drawDragonHead(ctx, -s * 0.02, -s * 0.16, s, '#38bdf8', '#6ee7b7', '#bae6fd', '#e0f2fe', '#0369a1', isBlinking, attack);
  } else if (plantId === 'caulipower') {
    drawShadedCircle(ctx, 0, -s * 0.08, s * 0.44, 'rgba(34,211,238,0.22)', '#a855f7', 1.8, false);
    drawBotanicalLeaf(ctx, -s * 0.16, s * 0.22, -0.9, s * 0.34, s * 0.14, '#581c87', '#3b0764', 1.8);
    drawBotanicalLeaf(ctx, s * 0.16, s * 0.22, 0.9, s * 0.34, s * 0.14, '#581c87', '#3b0764', 1.8);
    for (const [fx, fy, fr] of [
      [-s * 0.2, -s * 0.12, s * 0.18],
      [s * 0.2, -s * 0.12, s * 0.18],
      [0, -s * 0.24, s * 0.22],
      [0, 0, s * 0.24],
    ] as const) {
      drawShadedCircle(ctx, fx, fy, fr, '#c084fc', '#581c87', 2);
    }
    drawShadedCircle(ctx, 0, -s * 0.18, s * 0.08, '#22d3ee', '#0e7490', 1.4);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.02, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'hypno_shroom') {
    drawOrganicMushroom(ctx, s, s * 0.42, s * 0.4, '#ec4899', '#f5f3ff', '#2dd4bf', '#6b21a8');
    // Concentric hypnotic swirl ring
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -s * 0.24, s * 0.16, 0, Math.PI * 1.4);
    ctx.stroke();
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.12, s * 0.055, false, true, 0, isBlinking, '#ec4899');
  } else if (plantId === 'holly_barrier') {
    // 3 Serrated spiky holly leaves + glossy crimson holly berries
    drawBotanicalLeaf(ctx, -s * 0.14, s * 0.22, -0.55, s * 0.56, s * 0.24, '#15803d', '#052e16', 2.2);
    drawBotanicalLeaf(ctx, s * 0.14, s * 0.22, 0.55, s * 0.56, s * 0.24, '#16a34a', '#052e16', 2.2);
    drawBotanicalLeaf(ctx, 0, s * 0.24, 0, s * 0.62, s * 0.26, '#15803d', '#052e16', 2.3);
    const ch = opts.charges ?? 3;
    const berryPos = [
      [-s * 0.16, -s * 0.26],
      [s * 0.16, -s * 0.26],
      [0, -s * 0.34],
    ] as const;
    for (let i = 0; i < Math.min(3, ch); i++) {
      drawShadedCircle(ctx, berryPos[i][0], berryPos[i][1], s * 0.095, '#ef4444', '#7f1d1d', 1.6);
    }
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.32, s * 0.3, '#052e16');
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.04, s * 0.054, true, false, 0.2, isBlinking);
  } else if (plantId === 'peanut') {
    const hasTop = (opts.hpRatio ?? 1) >= 0.5;
    drawRibbedFruitBody(ctx, 0, s * 0.16, s * 0.28, s * 0.24, '#d97706', '#78350f', 3);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, s * 0.12, s * 0.048, true, false, 0.2, isBlinking);
    if (hasTop) {
      drawRibbedFruitBody(ctx, 0, -s * 0.18, s * 0.27, s * 0.24, '#d97706', '#78350f', 3);
      drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, -s * 0.22, s * 0.048, true, false, 0.2, isBlinking);
    }
    if (opts.permanentEmpowered) {
      drawShadedRoundRect(ctx, -s * 0.26, -s * 0.48, s * 0.52, s * 0.18, 8, '#16a34a', '#14532d', 2);
    }
  } else if (plantId === 'sap_fling') {
    // Tiered pinecone scales + golden sap globule
    drawRibbedFruitBody(ctx, 0, s * 0.08, s * 0.32, s * 0.28, '#92400e', '#451a03', 4);
    drawRibbedFruitBody(ctx, 0, -s * 0.18, s * 0.22, s * 0.2, '#b45309', '#451a03', 3);
    drawShadedCircle(ctx, s * 0.14, -s * 0.26, s * 0.12, '#fbbf24', '#b45309', 1.6);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, s * 0.02, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'pokra') {
    const thrust = attack * s * 0.36;
    drawRibbedFruitBody(ctx, 0, s * 0.02, s * 0.24, s * 0.36, '#10b981', '#064e3b', 3);
    drawPointedPetal(ctx, s * 0.16 + thrust, s * 0.02, Math.PI / 2, s * 0.44, s * 0.11, '#34d399', '#064e3b', '#a7f3d0', 2);
    drawPointedPetal(ctx, 0, -s * 0.34, -0.35, s * 0.22, s * 0.09, '#fb7185', '#9f1239', '#ffe4e6', 1.6);
    drawPointedPetal(ctx, 0, -s * 0.34, 0.35, s * 0.22, s * 0.09, '#fb7185', '#9f1239', '#ffe4e6', 1.6);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.11, -s * 0.14, s * 0.056, true, false, 0.25, isBlinking);
  } else if (plantId === 'metal_lettuce') {
    // Lechuga Metálica: layered sculpted metal-leaf plates with corner brass rivets & leaf veins
    const leafAngles = [-0.65, 0.65, -0.32, 0.32, 0];
    for (let i = 0; i < leafAngles.length; i++) {
      drawPointedPetal(
        ctx,
        0,
        s * 0.18,
        leafAngles[i] + Math.sin(opts.time * 2.2 + i) * 0.03,
        s * 0.64,
        s * 0.21,
        i % 2 === 0 ? '#cbd5e1' : '#94a3b8',
        '#334155',
        '#e2e8f0',
        2.0,
      );
    }
    drawShadedCircle(ctx, 0, s * 0.04, s * 0.24, '#e2e8f0', '#475569', 2.2);
    drawShadedCircle(ctx, -s * 0.26, s * 0.02, s * 0.04, '#fbbf24', '#78350f', 1.2, false);
    drawShadedCircle(ctx, s * 0.26, s * 0.02, s * 0.04, '#fbbf24', '#78350f', 1.2, false);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, 0, s * 0.054, true, false, 0.2, isBlinking);
  } else if (plantId === 'steam_potato') {
    drawHydraulicPiston(ctx, -s * 0.12, -s * 0.44, -s * 0.12, -s * 0.18, s * 0.12, '#b45309', '#d97706', '#451a03');
    drawHydraulicPiston(ctx, s * 0.12, -s * 0.42, s * 0.12, -s * 0.18, s * 0.12, '#92400e', '#d97706', '#451a03');
    drawRibbedFruitBody(ctx, 0, s * 0.06, s * 0.36, s * 0.36, '#b45309', '#451a03', 2);
    drawRivetedPlate(ctx, -s * 0.24, s * 0.04, s * 0.48, s * 0.24, 7, '#64748b', '#1e293b', 2);
    drawShadedCircle(ctx, 0, s * 0.16, s * 0.085, '#fef3c7', '#92400e', 1.6, false);
    drawShadedRoundRect(ctx, s * 0.24, -s * 0.06, s * 0.24, s * 0.14, 4, '#94a3b8', '#334155', 1.9);
    if (attack > 0.05) {
      drawShadedCircle(ctx, s * 0.56, -s * 0.02, s * (0.09 + attack * 0.08), '#f8fafc', '#94a3b8', 1.4, false);
    }
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.32, s * 0.32, '#451a03');
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.08, s * 0.054, true, false, 0.2, isBlinking);
  } else if (plantId === 'mecha_pea') {
    drawRivetedPlate(ctx, -s * 0.24, s * 0.24, s * 0.48, s * 0.16, 6, '#92400e', '#451a03', 2);
    drawHydraulicPiston(ctx, 0, s * 0.24, 0, 0, s * 0.16, '#475569', '#94a3b8', '#1e293b');
    drawShadedRoundRect(ctx, -s * 0.12, -s * 0.48, s * 0.14, s * 0.2, 4, '#d97706', '#78350f', 1.8);
    const recoil = -attack * s * 0.08;
    drawPeashooterHead(ctx, recoil, -s * 0.12, s * 0.92, '#94a3b8', '#334155', {
      isBlinking,
      angry: true,
      mouthInnerCol: '#083344',
      lipCol: '#22d3ee',
      crestCol: '#d97706',
      irisCol: '#06b6d4',
    });
    drawShadedCircle(ctx, -s * 0.15 + recoil, -s * 0.26, s * 0.04, '#fbbf24', '#78350f', 1.2, false);
    if ((opts.cobCooldown ?? 0) <= 0) {
      drawShadedCircle(ctx, s * 0.24, -s * 0.36, s * 0.085, '#22d3ee', '#083344', 1.6, false);
    }
  } else if (plantId === 'gloom_shroom') {
    // 8-nozzle organic purple mushroom
    drawOrganicMushroom(ctx, s, s * 0.44, s * 0.36, '#9333ea', '#e9d5ff', '#d8b4fe', '#3b0764', s * 0.42);
    const nozzleAngles = [-2.4, -1.65, -0.8, 0, 0.8, 1.65, 2.4, Math.PI];
    for (const ang of nozzleAngles) {
      const nx = Math.cos(ang) * s * 0.42;
      const ny = -s * 0.18 + Math.sin(ang) * s * 0.22;
      drawShadedCircle(ctx, nx, ny, s * 0.1, '#7e22ce', '#3b0764', 1.7, true);
      drawShadedCircle(ctx, nx, ny, s * 0.052, '#3b0764', '#1e1b4b', 1.0, false);
    }
    if (attack > 0.08) {
      ctx.strokeStyle = 'rgba(216,180,254,0.65)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.1, s * (0.48 + attack * 0.28), s * (0.3 + attack * 0.18), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, s * 0.08, s * 0.056, true, false, 0.1, isBlinking);
  } else if (plantId === 'twin_chili_shooter') {
    drawBezierLeafBase(ctx, s, '#22c55e', '#15803d');
    const rec = attack * s * 0.08;
    // Forked stems
    drawSwayingStem(ctx, s * 0.85, sway - s * 0.14, '#15803d', -s * 0.08, -s * 0.22, false);
    drawSwayingStem(ctx, s * 0.85, sway + s * 0.14, '#15803d', s * 0.14, -s * 0.06, false);
    // Upper chili angled up-right
    ctx.save();
    ctx.translate(-s * 0.06 - rec, -s * 0.24);
    ctx.rotate(-0.28);
    drawRibbedFruitBody(ctx, s * 0.1, 0, s * 0.26, s * 0.14, '#ef4444', '#7f1d1d', 2);
    drawBotanicalLeaf(ctx, -s * 0.14, 0, -1.6, s * 0.16, s * 0.07, '#16a34a', '#14532d', 1.5);
    drawFlameTongue(ctx, s * 0.34, -s * 0.02, s * 0.08, s * 0.14, '#f97316', '#fde047', '#9a3412', Math.sin(opts.time * 12) * 2);
    drawArticulatedEyes(ctx, -s * 0.02, s * 0.12, -s * 0.03, s * 0.048, true, false, 0.25, isBlinking);
    ctx.restore();
    // Lower chili angled down-right
    ctx.save();
    ctx.translate(s * 0.12 - rec, -s * 0.02);
    ctx.rotate(0.24);
    drawRibbedFruitBody(ctx, s * 0.1, 0, s * 0.26, s * 0.14, '#dc2626', '#7f1d1d', 2);
    drawBotanicalLeaf(ctx, -s * 0.14, 0, -1.6, s * 0.16, s * 0.07, '#16a34a', '#14532d', 1.5);
    drawFlameTongue(ctx, s * 0.34, 0, s * 0.08, s * 0.14, '#f97316', '#fde047', '#9a3412', Math.cos(opts.time * 12) * 2);
    drawArticulatedEyes(ctx, -s * 0.02, s * 0.12, -s * 0.03, s * 0.048, true, false, 0.25, isBlinking);
    ctx.restore();
  } else if (plantId === 'dream_mist_orchid') {
    drawBezierLeafBase(ctx, s, '#4ade80', '#166534');
    const hx = sway * 0.7;
    const hy = -s * 0.18;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    // Orchid outer sepals & ruffled inner petals
    const angles = [-Math.PI * 0.78, -Math.PI * 0.22, -Math.PI * 0.5, Math.PI * 0.72, Math.PI * 0.28];
    for (let i = 0; i < angles.length; i++) {
      drawPointedPetal(
        ctx,
        hx,
        hy,
        angles[i],
        s * 0.36,
        s * 0.15,
        i % 2 === 0 ? '#c084fc' : '#a855f7',
        '#4c1d95',
        'rgba(244,114,182,0.55)',
        1.7,
      );
    }
    // Spotted orchid lip labellum
    drawRibbedFruitBody(ctx, hx, hy + s * 0.08, s * 0.18, s * 0.15, '#f472b6', '#831843', 2);
    // Drifting dreamy pollen particles
    for (let k = 0; k < 3; k++) {
      const px = hx + Math.cos(opts.time * 1.8 + k * 2.1) * s * 0.38;
      const py = hy - s * 0.12 + Math.sin(opts.time * 2.2 + k * 2.1) * s * 0.22;
      drawShadedCircle(ctx, px, py, s * 0.045, '#f5d0fe', '#7e22ce', 1.1, false);
    }
    drawArticulatedEyes(ctx, hx - s * 0.075, hx + s * 0.075, hy - s * 0.04, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'agave_boomerang') {
    // Sculpted blue-green rosette of curved serrated agave blades
    const blades = [
      [-1.15, s * 0.52, '#0f766e'],
      [1.15, s * 0.52, '#0f766e'],
      [-0.72, s * 0.58, '#14b8a6'],
      [0.72, s * 0.58, '#14b8a6'],
      [-0.3, s * 0.62, '#2dd4bf'],
      [0.3, s * 0.62, '#2dd4bf'],
    ] as const;
    for (const [ang, len, col] of blades) {
      drawBotanicalLeaf(ctx, 0, s * 0.36, ang, len, s * 0.14, col, '#134e4a', 1.8);
    }
    // Central agave heart + ready crescent boomerang leaf
    drawRibbedFruitBody(ctx, 0, s * 0.14, s * 0.26, s * 0.24, '#0d9488', '#134e4a', 3);
    ctx.save();
    ctx.translate(s * 0.06, -s * 0.26 - attack * s * 0.12);
    ctx.rotate(-0.4 + attack * 0.9);
    drawBotanicalLeaf(ctx, 0, s * 0.14, 0.6, s * 0.36, s * 0.1, '#5eead4', '#0f766e', 1.7);
    ctx.restore();
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, s * 0.12, s * 0.054, true, false, 0.25, isBlinking);
  } else if (plantId === 'thistle_down') {
    drawBezierLeafBase(ctx, s, '#22c55e', '#14532d');
    const hx = sway * 0.65;
    const hy = -s * 0.12;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    // Fluffy radial pappus crown
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + Math.sin(opts.time * 2) * 0.08;
      drawPointedPetal(ctx, hx, hy - s * 0.08, a, s * 0.32, s * 0.08, '#f8fafc', '#94a3b8', '#f472b6', 1.3);
    }
    drawShadedCircle(ctx, hx, hy - s * 0.1, s * 0.17, '#f472b6', '#831843', 1.8);
    // Spiky green involucre cup beneath head
    drawRibbedFruitBody(ctx, hx, hy + s * 0.08, s * 0.24, s * 0.2, '#16a34a', '#14532d', 4);
    drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy + s * 0.07, s * 0.052, false, false, 0.25, isBlinking);
  } else if (plantId === 'pulse_lotus') {
    // Broad emerald lilypad + aquatic pulse aura
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, s * 0.28, s * 0.56, s * 0.19, 0, 0.25, Math.PI * 2 - 0.2);
    ctx.lineTo(0, s * 0.28);
    ctx.closePath();
    ctx.fillStyle = makeRadialShade(ctx, -s * 0.1, s * 0.26, s * 0.55, '#16a34a');
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = '#14532d';
    ctx.stroke();
    ctx.restore();
    if (attack > 0.05) {
      ctx.strokeStyle = 'rgba(56,189,248,0.75)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, s * 0.2, s * (0.58 + attack * 0.38), s * (0.22 + attack * 0.16), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Layered glowing cyan-pink lotus petals
    for (let i = -2; i <= 2; i++) {
      drawPointedPetal(ctx, i * s * 0.05, s * 0.2, i * 0.34, s * 0.42, s * 0.14, i % 2 === 0 ? '#38bdf8' : '#f9a8d4', '#0369a1', '#e0f2fe', 1.7);
    }
    drawShadedCircle(ctx, 0, s * 0.08, s * 0.2, '#7dd3fc', '#0284c7', 1.9);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.08, s * 0.06, s * 0.052, true, false, 0.2, isBlinking);
  } else if (plantId === 'bramble_peashooter') {
    drawBezierLeafBase(ctx, s, '#84cc16', '#14532d');
    const hx = sway * 0.7 - attack * s * 0.09;
    const hy = -s * 0.22;
    drawSwayingStem(ctx, s, sway, '#365314', hx, hy);
    // Woody stem thorns
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 1.3;
    for (const ty of [s * 0.02, s * 0.18]) {
      ctx.beginPath();
      ctx.moveTo(hx * 0.3 - s * 0.08, ty);
      ctx.lineTo(hx * 0.3 - s * 0.22, ty - s * 0.06);
      ctx.lineTo(hx * 0.3 - s * 0.06, ty + s * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    drawPeashooterHead(ctx, hx, hy, s, '#4ade80', '#14532d', {
      isBlinking,
      angry: true,
      lipCol: '#bef264',
      crestCol: '#3f6212',
    });
    // Thorned bramble sepal tips on brow
    drawPointedPetal(ctx, hx - s * 0.04, hy - s * 0.24, -0.5, s * 0.2, s * 0.065, '#84cc16', '#365314', '#bef264', 1.4);
    drawPointedPetal(ctx, hx + s * 0.1, hy - s * 0.24, 0.35, s * 0.18, s * 0.06, '#84cc16', '#365314', '#bef264', 1.4);
  } else if (plantId === 'eclipse_sunflower') {
    const isEclipse = opts.eclipsePhase === 'eclipse';
    drawBezierLeafBase(ctx, s, '#22c55e', '#14532d');
    const hx = sway * 0.65;
    const hy = -s * 0.18;
    drawSwayingStem(ctx, s, sway, '#16a34a', hx, hy);
    const petals = 12;
    for (let i = 0; i < petals; i++) {
      const a = (Math.PI * 2 * i) / petals + opts.time * 0.22;
      const isAlt = i % 2 === 0;
      drawPointedPetal(
        ctx,
        hx,
        hy,
        a,
        s * 0.44,
        s * 0.11,
        isEclipse ? (isAlt ? '#4f46e5' : '#facc15') : isAlt ? '#facc15' : '#f59e0b',
        isEclipse ? '#1e1b4b' : '#78350f',
        'rgba(255,255,255,0.45)',
        1.5,
      );
    }
    drawShadedCircle(
      ctx,
      hx,
      hy,
      s * 0.25,
      isEclipse ? '#312e81' : '#92400e',
      isEclipse ? '#1e1b4b' : '#451a03',
      2.2,
    );
    if (isEclipse) {
      // Glowing silver lunar crescent on center disc
      ctx.fillStyle = '#e0e7ff';
      ctx.beginPath();
      ctx.arc(hx + s * 0.04, hy, s * 0.16, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.arc(hx - s * 0.02, hy, s * 0.13, Math.PI * 0.5, -Math.PI * 0.5, true);
      ctx.closePath();
      ctx.fill();
    }
    drawArticulatedEyes(ctx, hx - s * 0.085, hx + s * 0.085, hy - s * 0.03, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'aloe_sap_healer') {
    // Succulent rosette of fleshy ribbed aloe blades with pale marginal teeth + soothing sap drop
    const aloeBlades = [
      [-1.05, s * 0.56, s * 0.15, '#059669'],
      [1.05, s * 0.56, s * 0.15, '#059669'],
      [-0.55, s * 0.64, s * 0.17, '#10b981'],
      [0.55, s * 0.64, s * 0.17, '#10b981'],
      [0, s * 0.7, s * 0.19, '#34d399'],
    ] as const;
    for (const [ang, len, w, col] of aloeBlades) {
      drawBotanicalLeaf(ctx, 0, s * 0.36, ang, len, w, col, '#064e3b', 1.9);
    }
    // Glowing sap droplet at heart
    drawPointedPetal(ctx, 0, s * 0.02, Math.PI, s * 0.26, s * 0.12, '#a7f3d0', '#059669', '#ffffff', 1.5);
    drawArticulatedEyes(ctx, -s * 0.085, s * 0.085, s * 0.08, s * 0.054, false, false, 0.18, isBlinking);
  } else if (plantId === 'mandrake_root') {
    // Earthy gnarled root emerging from soil crack with lush leafy sprout crest
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.38, s * 0.44, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [ang, len] of [
      [-0.55, s * 0.36],
      [0, s * 0.42],
      [0.55, s * 0.36],
    ] as const) {
      drawBotanicalLeaf(ctx, 0, -s * 0.14, ang, len, s * 0.13, '#22c55e', '#14532d', 1.8);
    }
    drawRibbedFruitBody(ctx, 0, s * 0.12, s * 0.28, s * 0.28, '#d6b384', '#78350f', 4);
    // Twisted root tendrils left & right
    drawTaperedLimb(ctx, -s * 0.22, s * 0.18, -s * 0.44, s * 0.32, s * 0.07, s * 0.025, '#a16207', '#451a03', 1.7);
    drawTaperedLimb(ctx, s * 0.22, s * 0.18, s * 0.44, s * 0.32, s * 0.07, s * 0.025, '#a16207', '#451a03', 1.7);
    drawArticulatedEyes(ctx, -s * 0.09, s * 0.09, s * 0.06, s * 0.056, true, false, 0.2, isBlinking);
  } else if (plantId === 'electric_dragon_mouth') {
    drawBezierLeafBase(ctx, s, '#38bdf8', '#0e7490');
    const hx = sway * 0.5;
    const hy = -s * 0.14;
    drawSwayingStem(ctx, s, sway, '#0369a1', hx, hy);
    drawDragonHead(ctx, hx, hy, s, '#0284c7', '#7dd3fc', '#38bdf8', '#fef08a', '#0c4a6e', isBlinking, attack);
    // Crackling botanical electric stamen arcs
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hx + s * 0.38, hy - s * 0.18);
    ctx.lineTo(hx + s * 0.52, hy - s * 0.28);
    ctx.lineTo(hx + s * 0.46, hy - s * 0.38);
    ctx.stroke();
  } else if (plantId === 'splinter_bamboo') {
    drawBezierLeafBase(ctx, s, '#22c55e', '#14532d');
    const rec = attack * s * 0.06;
    // Triple segmented bamboo culms
    for (const [bx, bh, col] of [
      [-s * 0.2, s * 0.62, '#16a34a'],
      [s * 0.18, s * 0.54, '#15803d'],
      [0, s * 0.74, '#4ade80'],
    ] as const) {
      drawShadedRoundRect(ctx, bx - s * 0.11 - rec, s * 0.34 - bh, s * 0.22, bh, 5, col, '#14532d', 1.9);
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(bx - s * 0.11 - rec, s * 0.34 - bh * 0.5);
      ctx.lineTo(bx + s * 0.11 - rec, s * 0.34 - bh * 0.5);
      ctx.stroke();
    }
    // Sharp pale bamboo splinters protruding toward right
    drawPointedPetal(ctx, s * 0.08 - rec, -s * 0.22, Math.PI * 0.5, s * 0.36, s * 0.075, '#fde68a', '#92400e', '#ffffff', 1.5);
    drawPointedPetal(ctx, s * 0.08 - rec, -s * 0.04, Math.PI * 0.5, s * 0.32, s * 0.065, '#fde68a', '#92400e', '#ffffff', 1.4);
    drawBotanicalLeaf(ctx, -s * 0.14, -s * 0.16, -0.8, s * 0.28, s * 0.09, '#86efac', '#14532d', 1.5);
    drawArticulatedEyes(ctx, -s * 0.07, s * 0.07, -s * 0.18, s * 0.048, true, false, 0.25, isBlinking);
  } else if (plantId === 'crystal_sunflower') {
    drawBezierLeafBase(ctx, s, '#22c55e', '#14532d');
    const hx = sway * 0.6;
    const hy = -s * 0.16;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    const petals = 10;
    for (let i = 0; i < petals; i++) {
      const a = (Math.PI * 2 * i) / petals + opts.time * 0.25;
      drawPointedPetal(ctx, hx, hy, a, s * 0.42, s * 0.12, i % 2 === 0 ? '#fde047' : '#facc15', '#92400e', '#fef9c3', 1.5);
    }
    drawShadedCircle(ctx, hx, hy, s * 0.23, '#b45309', '#451a03', 2.2);
    drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy - s * 0.02, s * 0.052, false, false, 0.2, isBlinking);
    // Translucent hardened amber-sap protective dome
    if (opts.shadowShield || (opts.hpRatio ?? 1) > 0.3) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, -s * 0.04, s * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(253,224,71,0.22)';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#fef08a';
      ctx.stroke();
      // Facet highlight sheen
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -s * 0.04, s * 0.44, -Math.PI * 0.8, -Math.PI * 0.35);
      ctx.stroke();
      ctx.restore();
    }
  } else if (plantId === 'spiky_pinecone') {
    ctx.save();
    if (opts.rolling) ctx.rotate(opts.time * 8);
    // Pine needle tuft behind top
    for (const ang of [-0.55, 0, 0.55]) {
      drawPointedPetal(ctx, 0, -s * 0.24, ang, s * 0.28, s * 0.06, '#15803d', '#052e16', '#4ade80', 1.4);
    }
    drawRibbedFruitBody(ctx, 0, s * 0.05, s * 0.34, s * 0.36, '#92400e', '#451a03', 4);
    // Overlapping pointed woody pinecone scales
    const scaleRows = [
      [-s * 0.16, -s * 0.1],
      [s * 0.16, -s * 0.1],
      [0, 0],
      [-s * 0.18, s * 0.12],
      [s * 0.18, s * 0.12],
      [0, s * 0.22],
    ] as const;
    for (const [sx, sy] of scaleRows) {
      drawPointedPetal(ctx, sx, sy + s * 0.08, Math.PI, s * 0.2, s * 0.11, '#b45309', '#451a03', '#fde68a', 1.4);
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.02, s * 0.056, true, false, 0.25, isBlinking);
    ctx.restore();
  } else if (plantId === 'mist_hydrangea') {
    drawBezierLeafBase(ctx, s, '#22c55e', '#14532d');
    const hx = sway * 0.55;
    const hy = -s * 0.14;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    // Dense hydrangea floret pom-pom cluster
    const florets = [
      [-0.22, -0.18, '#60a5fa'],
      [0.22, -0.18, '#93c5fd'],
      [-0.26, 0.04, '#3b82f6'],
      [0.26, 0.04, '#60a5fa'],
      [0, -0.26, '#bae6fd'],
      [-0.12, 0.14, '#93c5fd'],
      [0.12, 0.14, '#3b82f6'],
      [0, -0.04, '#60a5fa'],
    ] as const;
    for (const [fx, fy, col] of florets) {
      drawShadedCircle(ctx, hx + fx * s, hy + fy * s, s * 0.14, col, '#1e40af', 1.5, true);
    }
    // Dew mist aura halo
    ctx.strokeStyle = 'rgba(125,211,252,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.08, s * 0.62, s * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawArticulatedEyes(ctx, hx - s * 0.085, hx + s * 0.085, hy - s * 0.02, s * 0.052, false, false, 0.18, isBlinking);
  } else if (plantId === 'iron_thistle') {
    drawBezierLeafBase(ctx, s, '#475569', '#1e293b');
    const hx = sway * 0.4 - attack * s * 0.08;
    const hy = -s * 0.14;
    drawSwayingStem(ctx, s, sway * 0.6, '#334155', hx, hy);
    // Petrified wood spine crown
    for (let i = -2; i <= 2; i++) {
      drawPointedPetal(ctx, hx + i * s * 0.05, hy - s * 0.12, i * 0.34, s * 0.34, s * 0.08, '#c084fc', '#3b0764', '#f3e8ff', 1.5);
    }
    drawRibbedFruitBody(ctx, hx, hy + s * 0.04, s * 0.28, s * 0.26, '#475569', '#0f172a', 5);
    // Lignified thorn spikes pointing forward
    drawPointedPetal(ctx, hx + s * 0.22, hy + s * 0.02, Math.PI * 0.5, s * 0.28, s * 0.075, '#94a3b8', '#0f172a', '#ffffff', 1.5);
    drawArticulatedEyes(ctx, hx - s * 0.09, hx + s * 0.09, hy + s * 0.02, s * 0.054, true, false, 0.25, isBlinking);
  } else if (plantId === 'acid_pitcher_plant') {
    drawBezierLeafBase(ctx, s, '#84cc16', '#14532d');
    const hx = sway * 0.65;
    const hy = -s * 0.08;
    drawSwayingStem(ctx, s, sway, '#4d7c0f', hx, hy);
    // Ribbed crimson-lime Nepenthes digestive chalice
    drawRibbedFruitBody(ctx, hx, hy + s * 0.1, s * 0.28, s * 0.32, '#84cc16', '#365314', 4, '#9f1239');
    // Bubbling chartreuse acid meniscus inside wide crimson peristome
    drawShadedRoundRect(ctx, hx - s * 0.3, hy - s * 0.22, s * 0.6, s * 0.13, 6, '#be123c', '#4c0519', 1.8);
    drawShadedCircle(ctx, hx + s * 0.04, hy - s * 0.24, s * 0.07, '#bef264', '#3f6212', 1.2, false);
    drawBotanicalLeaf(ctx, hx - s * 0.08, hy - s * 0.22, 0.4, s * 0.28, s * 0.14, '#a3e635', '#365314', 1.7);
    drawArticulatedEyes(ctx, hx - s * 0.09, hx + s * 0.09, hy + s * 0.06, s * 0.052, true, false, 0.2, isBlinking);
  } else if (plantId === 'goo_nut') {
    drawContactShadow(ctx, 0, s * 0.44, s * 0.38, s * 0.12);
    // Tall nut coated in dripping purple toxic plant gum
    drawRibbedFruitBody(ctx, 0, -s * 0.06, s * 0.36, s * 0.5, '#a855f7', '#4c1d95', 4);
    // Dripping toxic gum cap & puddles
    drawShadedCircle(ctx, -s * 0.16, -s * 0.42, s * 0.12, '#d8b4fe', '#6b21a8', 1.3, false);
    drawShadedCircle(ctx, s * 0.14, -s * 0.44, s * 0.1, '#c084fc', '#6b21a8', 1.3, false);
    drawPointedPetal(ctx, -s * 0.22, s * 0.1, Math.PI, s * 0.22, s * 0.08, '#9333ea', '#4c1d95', '#e9d5ff', 1.3);
    drawPointedPetal(ctx, s * 0.22, s * 0.14, Math.PI, s * 0.2, s * 0.075, '#9333ea', '#4c1d95', '#e9d5ff', 1.3);
    drawBruiseCracks(ctx, opts.hpRatio ?? 1, s * 0.34, s * 0.44, '#3b0764');
    drawArticulatedEyes(ctx, -s * 0.11, s * 0.11, -s * 0.14, s * 0.062, false, true, 0.2, isBlinking);
  } else if (plantId === 'goo_dragon_mouth') {
    drawBezierLeafBase(ctx, s, '#a855f7', '#4c1d95');
    const hx = sway * 0.5;
    const hy = -s * 0.14;
    drawSwayingStem(ctx, s, sway, '#6b21a8', hx, hy);
    drawDragonHead(ctx, hx, hy, s, '#9333ea', '#c026d3', '#d8b4fe', '#a3e635', '#3b0764', isBlinking, attack);
    // Dripping acid-green botanical sap drop from fang
    drawPointedPetal(ctx, hx + s * 0.36, hy + s * 0.06, Math.PI, s * 0.16, s * 0.055, '#a3e635', '#365314', '#ecfccb', 1.2);
  } else if (plantId === 'parsley') {
    const isFury = (opts.hpRatio ?? 1) < 0.5;
    const slash = attack * 0.85;
    const jitter = isFury ? Math.sin(opts.time * 28) * s * 0.04 : 0;
    if (isFury) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239,68,68,0.65)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.56, s * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawBezierLeafBase(ctx, s, isFury ? '#15803d' : '#14532d', '#052e16');
    // Dense curled parsley foliage crown
    const tufts = [
      [-0.24, -0.06, '#15803d'],
      [0.24, -0.06, '#15803d'],
      [-0.14, -0.22, '#22c55e'],
      [0.14, -0.22, '#22c55e'],
      [0, -0.1, '#16a34a'],
    ] as const;
    for (const [fx, fy, col] of tufts) {
      drawShadedCircle(ctx, fx * s + jitter, fy * s, s * 0.2, col, '#052e16', 1.7);
    }
    // Dual forward & backward cutting leaf blades
    drawPointedPetal(ctx, -s * 0.22 + jitter, -s * 0.06, -Math.PI * 0.55 - slash, s * 0.42, s * 0.11, isFury ? '#fb923c' : '#4ade80', '#14532d', '#dcfce7', 1.6);
    drawPointedPetal(ctx, s * 0.22 + jitter, -s * 0.06, Math.PI * 0.55 + slash, s * 0.42, s * 0.11, isFury ? '#fb923c' : '#4ade80', '#14532d', '#dcfce7', 1.6);
    drawArticulatedEyes(
      ctx,
      -s * 0.09 + jitter,
      s * 0.09 + jitter,
      -s * 0.08,
      s * 0.056,
      true,
      isFury,
      0.22,
      isBlinking,
      isFury ? '#ef4444' : '#0f172a',
    );
  } else if (plantId === 'cilantro') {
    drawBezierLeafBase(ctx, s, '#16a34a', '#14532d');
    const hx = sway * 0.55 - attack * s * 0.07;
    const hy = -s * 0.1;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    // Razor-edged flat cilantro leaves fanned diagonally
    const blades = [
      [-0.7, s * 0.44, '#15803d'],
      [-0.28, s * 0.48, '#22c55e'],
      [0.2, s * 0.48, '#4ade80'],
      [0.65, s * 0.42, '#bef264'],
    ] as const;
    for (const [ang, len, col] of blades) {
      drawPointedPetal(ctx, hx, hy + s * 0.04, ang, len, s * 0.13, col, '#14532d', '#ecfccb', 1.6);
    }
    drawShadedCircle(ctx, hx, hy + s * 0.02, s * 0.19, '#22c55e', '#14532d', 1.8);
    drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy, s * 0.052, true, false, 0.25, isBlinking);
  } else if (plantId === 'ultimate_snapdragon') {
    const elemColors: Record<string, [string, string, string]> = {
      fire: ['#ef4444', '#f97316', '#fde047'],
      ice: ['#0284c7', '#38bdf8', '#e0f2fe'],
      electric: ['#eab308', '#fef08a', '#38bdf8'],
      poison: ['#9333ea', '#c026d3', '#a3e635'],
      laser: ['#db2777', '#f472b6', '#fef08a'],
      wind: ['#059669', '#34d399', '#d1fae5'],
    };
    const lanes = opts.ultimateDragonLanes ?? ['fire', 'ice', 'electric'];
    const [topC, midC, botC] = [
      elemColors[lanes[0] ?? 'fire'] ?? elemColors.fire,
      elemColors[lanes[1] ?? 'ice'] ?? elemColors.ice,
      elemColors[lanes[2] ?? 'electric'] ?? elemColors.electric,
    ];
    drawBezierLeafBase(ctx, s, midC[0], '#1e1b4b');
    const hx = sway * 0.42;
    const hy = -s * 0.12;
    drawSwayingStem(ctx, s, sway * 0.7, '#312e81', hx, hy);
    // Flanking top & bottom elemental dragon heads/crests (matching lane 0 & lane 2 elements)
    drawDragonHead(ctx, hx - s * 0.16, hy - s * 0.34, s * 0.62, topC[0], topC[1], topC[2], '#ffffff', '#1e1b4b', isBlinking, attack);
    drawDragonHead(ctx, hx - s * 0.14, hy + s * 0.22, s * 0.62, botC[0], botC[1], botC[2], '#ffffff', '#1e1b4b', isBlinking, attack);
    // Dominant central dragon head (matching lane 1 element)
    drawDragonHead(ctx, hx + s * 0.04, hy - s * 0.06, s * 0.92, midC[0], midC[1], midC[2], '#ffffff', '#0f172a', isBlinking, attack);
  } else if (plantId === 'acid_pineapple') {
    drawContactShadow(ctx, 0, s * 0.44, s * 0.38, s * 0.12);
    // Spiky chartreuse pineapple crown leaves
    for (const [ang, len, col] of [
      [-0.55, s * 0.36, '#65a30d'],
      [-0.2, s * 0.44, '#84cc16'],
      [0.2, s * 0.44, '#a3e635'],
      [0.55, s * 0.36, '#65a30d'],
    ] as const) {
      drawPointedPetal(ctx, 0, -s * 0.2, ang, len, s * 0.09, col, '#365314', '#ecfccb', 1.5);
    }
    drawRibbedFruitBody(ctx, 0, s * 0.06, s * 0.33, s * 0.34, '#a3e635', '#365314', 5, '#bef264');
    // Bubbling acid droplets
    for (let k = 0; k < 3; k++) {
      const bx = Math.sin(opts.time * 2.5 + k * 2.1) * s * 0.36;
      const by = -s * 0.1 + Math.cos(opts.time * 3 + k * 1.9) * s * 0.22;
      drawShadedCircle(ctx, bx, by, s * 0.055, '#bef264', '#3f6212', 1.1, false);
    }
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, s * 0.02, s * 0.056, true, false, 0.22, isBlinking, '#3f6212');
  } else if (plantId === 'gloomy_orchid') {
    drawBezierLeafBase(ctx, s, '#4c1d95', '#1e1b4b');
    const hx = sway * 0.6;
    const hy = -s * 0.16;
    drawSwayingStem(ctx, s, sway, '#581c87', hx, hy);
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      drawPointedPetal(
        ctx,
        hx + Math.cos(a) * s * 0.08,
        hy + Math.sin(a) * s * 0.08,
        a + Math.PI / 2,
        s * 0.37,
        s * 0.15,
        i % 2 === 0 ? '#7e22ce' : '#6b21a8',
        '#2e1065',
        '#e879f9',
        1.7,
      );
    }
    drawRibbedFruitBody(ctx, hx, hy + s * 0.05, s * 0.18, s * 0.15, '#d946ef', '#4a044e', 2);
    drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy - s * 0.04, s * 0.052, false, false, 0.2, isBlinking);
  } else if (plantId === 'golden_tomato') {
    drawContactShadow(ctx, 0, s * 0.44, s * 0.4, s * 0.12);
    // Radiant golden aura pulse
    ctx.save();
    ctx.fillStyle = 'rgba(250,204,21,0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, s * (0.5 + Math.sin(opts.time * 3) * 0.04), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawRibbedFruitBody(ctx, 0, s * 0.05, s * 0.38, s * 0.34, '#facc15', '#92400e', 5, '#fde047');
    // Star calyx leaf cap on top
    for (const ang of [-0.9, -0.3, 0.3, 0.9]) {
      drawPointedPetal(ctx, 0, -s * 0.24, ang, s * 0.24, s * 0.08, '#22c55e', '#14532d', '#86efac', 1.4);
    }
    drawArticulatedEyes(ctx, -s * 0.11, s * 0.11, s * 0.02, s * 0.056, false, false, 0.18, isBlinking);
  } else if (plantId === 'ghost_pepper') {
    ctx.save();
    ctx.globalAlpha *= 0.82;
    const hover = Math.sin(opts.time * 4.2 + cx * 0.05) * s * 0.08;
    // Spectral fire aura ring
    ctx.strokeStyle = 'rgba(103,232,249,0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.05 + hover, s * 0.42, s * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Ethereal curved chili body with ghostly tail
    ctx.beginPath();
    ctx.moveTo(-s * 0.12, -s * 0.32 + hover);
    ctx.bezierCurveTo(s * 0.32, -s * 0.34 + hover, s * 0.38, s * 0.15 + hover, 0, s * 0.42 + hover);
    ctx.bezierCurveTo(-s * 0.26, s * 0.2 + hover, -s * 0.3, -s * 0.18 + hover, -s * 0.12, -s * 0.32 + hover);
    ctx.closePath();
    ctx.fillStyle = makeRadialShade(ctx, 0, hover, s * 0.4, '#38bdf8');
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#312e81';
    ctx.stroke();
    // Spectral green calyx stem
    drawPointedPetal(ctx, -s * 0.04, -s * 0.3 + hover, -0.35, s * 0.2, s * 0.07, '#67e8f9', '#1e1b4b', '#ffffff', 1.4);
    drawArticulatedEyes(ctx, -s * 0.08, s * 0.1, -s * 0.08 + hover, s * 0.054, true, false, 0.22, isBlinking, '#e0f2fe');
    ctx.restore();
  } else if (plantId === 'electric_rose') {
    drawBezierLeafBase(ctx, s, '#16a34a', '#14532d');
    const hx = sway * 0.55;
    const hy = -s * 0.15;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);
    // Thorns + crackling electric arcs
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.36, hy - s * 0.18);
    ctx.lineTo(hx - s * 0.46, hy - s * 0.32);
    ctx.moveTo(hx + s * 0.36, hy - s * 0.12);
    ctx.lineTo(hx + s * 0.5, hy - s * 0.24);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      drawPointedPetal(
        ctx,
        hx + Math.cos(a) * s * 0.06,
        hy + Math.sin(a) * s * 0.06,
        a + Math.PI / 2,
        s * 0.35,
        s * 0.15,
        i % 2 === 0 ? '#e11d48' : '#f43f5e',
        '#4c0519',
        '#fef08a',
        1.7,
      );
    }
    drawShadedCircle(ctx, hx, hy, s * 0.2, '#be123c', '#4c0519', 2);
    drawArticulatedEyes(ctx, hx - s * 0.075, hx + s * 0.075, hy - s * 0.02, s * 0.052, true, false, 0.22, isBlinking, '#38bdf8');
  } else if (plantId === 'whip_ivy') {
    drawBezierLeafBase(ctx, s, '#059669', '#064e3b');
    const lashReach = s * (0.48 + attack * 0.45);
    // Coiled ivy body
    drawRibbedFruitBody(ctx, -s * 0.05, s * 0.06, s * 0.28, s * 0.28, '#10b981', '#064e3b', 4);
    // Extended green whipping tendril + leaf tip
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(s * 0.08, s * 0.02);
    ctx.quadraticCurveTo(s * 0.28, -s * 0.24 + attack * 0.1 * s, lashReach, -s * 0.08);
    ctx.stroke();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    drawPointedPetal(ctx, lashReach, -s * 0.08, Math.PI * 0.48, s * 0.24, s * 0.09, '#86efac', '#064e3b', '#ffffff', 1.4);
    drawArticulatedEyes(ctx, -s * 0.13, s * 0.04, -s * 0.02, s * 0.052, true, false, 0.25, isBlinking);
  } else if (plantId === 'lavender') {
    drawBezierLeafBase(ctx, s, '#15803d', '#052e16');
    // Triple swaying fragrant purple lavender stalks
    for (const [ox, hScale] of [
      [-0.2, 0.85],
      [0.2, 0.85],
      [0, 1.0],
    ] as const) {
      const tipX = ox * s + sway * (0.7 + ox * 0.4);
      const tipY = -s * 0.36 * hScale;
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ox * s * 0.4, s * 0.34);
      ctx.quadraticCurveTo(ox * s * 0.7, s * 0.05, tipX, tipY);
      ctx.stroke();
      for (let tier = 0; tier < 4; tier++) {
        const t = tier * 0.22;
        const fx = ox * s * 0.4 + (tipX - ox * s * 0.4) * (0.45 + t * 0.55);
        const fy = s * 0.34 + (tipY - s * 0.34) * (0.45 + t * 0.55);
        drawShadedCircle(ctx, fx - s * 0.05, fy, s * 0.07, '#a855f7', '#4c1d95', 1.2);
        drawShadedCircle(ctx, fx + s * 0.05, fy, s * 0.07, '#c084fc', '#4c1d95', 1.2);
      }
    }
    drawArticulatedEyes(ctx, -s * 0.08 + sway * 0.4, s * 0.08 + sway * 0.4, -s * 0.02, s * 0.05, false, false, 0.2, isBlinking);
  } else {
    // Rich archetype diversity for all remaining botanical/tactical plants (bells, pitcher traps, pinwheels, thistles, cupped chalices & multi-layered pointed flowers)
    const hx = sway * 0.6;
    const hy = -s * 0.14;
    drawSwayingStem(ctx, s, sway, '#15803d', hx, hy);

    if (plantId === 'pitcher_pit' || plantId === 'nectar_cup') {
      // Sculpted Nepenthes pitcher chalice / golden cup with flared peristome rim & hood lid
      drawRibbedFruitBody(ctx, hx, hy + s * 0.08, s * 0.26, s * 0.32, primary, darkenHex(secondary, 0.38), 3);
      drawShadedRoundRect(ctx, hx - s * 0.28, hy - s * 0.22, s * 0.56, s * 0.12, 6, accent, darkenHex(secondary, 0.38), 1.8);
      drawBotanicalLeaf(ctx, hx - s * 0.08, hy - s * 0.22, 0.45, s * 0.26, s * 0.14, accent, darkenHex(secondary, 0.38), 1.8);
      drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy + s * 0.04, s * 0.05, true, false, 0.2, isBlinking);
    } else if (plantId === 'sonic_bell' || plantId === 'polar_gentian') {
      // Hanging bellflower / trumpet corolla
      drawPointedPetal(ctx, hx - s * 0.12, hy - s * 0.18, 2.55, s * 0.38, s * 0.16, primary, darkenHex(secondary, 0.38), '#ffffff', 1.8);
      drawPointedPetal(ctx, hx + s * 0.12, hy - s * 0.18, -2.55, s * 0.38, s * 0.16, primary, darkenHex(secondary, 0.38), '#ffffff', 1.8);
      drawPointedPetal(ctx, hx, hy - s * 0.22, Math.PI, s * 0.42, s * 0.2, accent, darkenHex(secondary, 0.38), '#ffffff', 2);
      drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy - s * 0.02, s * 0.05, false, false, 0.2, isBlinking);
    } else if (plantId === 'floral_mill' || plantId === 'gravimetric_elder') {
      // Spinning multi-blade pinwheel blossom
      const blades = plantId === 'floral_mill' ? 6 : 8;
      for (let i = 0; i < blades; i++) {
        const a = (Math.PI * 2 * i) / blades + opts.time * 1.4;
        drawPointedPetal(ctx, hx, hy, a, s * 0.4, s * 0.13, i % 2 === 0 ? primary : accent, darkenHex(secondary, 0.38), '#ffffff', 1.6);
      }
      drawShadedCircle(ctx, hx, hy, s * 0.2, accent, darkenHex(secondary, 0.38), 2);
      drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy - s * 0.02, s * 0.048, false, false, 0.2, isBlinking);
    } else if (plantId === 'orbit_thistle' || plantId === 'rune_thistle' || plantId === 'thorn_brier') {
      // Spiny thistle cup with purple/crimson feathery crown
      for (let i = -2; i <= 2; i++) {
        drawPointedPetal(ctx, hx + i * s * 0.05, hy - s * 0.1, i * 0.28, s * 0.34, s * 0.09, primary, darkenHex(secondary, 0.38), '#ffffff', 1.5);
      }
      drawRibbedFruitBody(ctx, hx, hy + s * 0.04, s * 0.26, s * 0.24, secondary, '#14532d', 4);
      drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy + s * 0.04, s * 0.05, true, false, 0.2, isBlinking);
    } else {
      // Layered pointed botanical petals with midrib veins
      const petalCount =
        plantId === 'rhizome_clover' ? 4 : plantId === 'shadow_rose' || plantId === 'ash_flower' || plantId === 'confetti_pop' ? 6 : 5;
      for (let i = 0; i < petalCount; i++) {
        const a = (Math.PI * 2 * i) / petalCount - Math.PI / 2;
        drawPointedPetal(
          ctx,
          hx + Math.cos(a) * s * 0.08,
          hy + Math.sin(a) * s * 0.08,
          a + Math.PI / 2,
          s * 0.35,
          s * 0.15,
          i % 2 === 0 ? primary : accent,
          darkenHex(secondary, 0.38),
          'rgba(255,255,255,0.45)',
          1.7,
        );
      }
      drawShadedCircle(ctx, hx, hy, s * 0.21, primary, darkenHex(secondary, 0.38), 2.1);
      drawArticulatedEyes(ctx, hx - s * 0.08, hx + s * 0.08, hy - s * 0.02, s * 0.05, false, false, 0.2, isBlinking);
    }
  }

  // Layer 4: Status Overlays
  if ((opts.cottonShieldRatio ?? 0) > 0) {
    ctx.save();
    ctx.strokeStyle = '#f8fafc';
    ctx.fillStyle = 'rgba(248,250,252,0.22)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI * 2 * k) / 6 + opts.time * 0.8;
      drawShadedCircle(ctx, Math.cos(a) * s * 0.52, Math.sin(a) * s * 0.46, s * 0.11, '#f8fafc', '#cbd5e1', 1.2, false);
    }
    ctx.restore();
  }
  if (opts.imitaterTint) {
    drawShadedCircle(ctx, -s * 0.34, -s * 0.36, s * 0.1, '#f8fafc', '#64748b', 1.4);
  }
  if (opts.octoBound) {
    drawShadedCircle(ctx, 0, -s * 0.15, s * 0.34, '#9333ea', darkenHex('#581c87', 0.35), 2.2);
    drawArticulatedEyes(ctx, -s * 0.1, s * 0.1, -s * 0.16, s * 0.05, true);
  }
  if (opts.netBound) {
    ctx.save();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.2;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(k * s * 0.18, -s * 0.42);
      ctx.lineTo(k * s * 0.18 - s * 0.15, s * 0.42);
      ctx.moveTo(-s * 0.42, k * s * 0.18);
      ctx.lineTo(s * 0.42, k * s * 0.18 + s * 0.12);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (opts.blinded) {
    drawShadedCircle(ctx, 0, -s * 0.4, s * 0.15, '#fef08a', darkenHex('#ca8a04', 0.35), 1.6);
  }

  if (opts.hitFlash) {
    ctx.save();
    ctx.globalAlpha *= 0.24;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.46, s * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
