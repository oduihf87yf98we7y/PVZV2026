import { soundEngine } from './audio';
import {
  BoardHazard,
  CellState,
  DragonElement,
  EnemyId,
  GameSimulationState,
  Lawnmower,
  LevelConfig,
  PlantId,
  PlantInstance,
  Projectile,
  SeedSlotState,
  TimeOfDay,
  WaveSpawnEntry,
  WeatherEvent,
  ZombieInstance,
} from './types';
import {
  CustomWorkshopLevel,
  getWorkshopPlant,
  getWorkshopZombie,
  isWorkshopPlantId,
  isWorkshopZombieId,
  resolveEnemyDef,
  resolvePlantDef,
} from './workshopData';
import { WORLDS_BY_ID, WORLDS_DB, buildLevelConfig } from './worldsData';

// ==========================================
// 1.1 EXACT LOGICAL CANVAS & GRID GEOMETRY
// ==========================================
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const ROWS = 5;
export const COLS = 9;
export const GRID_ORIGIN_X = 250;
export const GRID_ORIGIN_Y = 135;
export const CELL_W = 102;
export const CELL_H = 104;
export const MOWER_X = 195;
export const MOWER_TRIGGER_X = 230;
export const GAMEOVER_X = 118;
export const MOWER_SPEED = 680;
export const MAX_PLANT_FOOD = 3;

export function gridToPixel(row: number, col: number): { x: number; y: number } {
  return {
    x: GRID_ORIGIN_X + col * CELL_W + CELL_W / 2,
    y: GRID_ORIGIN_Y + row * CELL_H + CELL_H / 2,
  };
}

export function pixelToGrid(px: number, py: number): { row: number; col: number } | null {
  const row = Math.floor((py - GRID_ORIGIN_Y) / CELL_H);
  const col = Math.floor((px - GRID_ORIGIN_X) / CELL_W);
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
  return { row, col };
}

export function getSimGridMetrics(sim?: { activeRows?: number }): {
  rows: number;
  originY: number;
  cellH: number;
} {
  const rows = sim?.activeRows === 6 ? 6 : ROWS;
  return {
    rows,
    originY: rows === 6 ? 120 : GRID_ORIGIN_Y,
    cellH: rows === 6 ? 88 : CELL_H,
  };
}

export function simGridToPixel(
  sim: { activeRows?: number } | undefined,
  row: number,
  col: number,
): { x: number; y: number } {
  const { originY, cellH } = getSimGridMetrics(sim);
  return {
    x: GRID_ORIGIN_X + col * CELL_W + CELL_W / 2,
    y: originY + row * cellH + cellH / 2,
  };
}

export function simPixelToGrid(
  sim: { activeRows?: number } | undefined,
  px: number,
  py: number,
): { row: number; col: number } | null {
  const { rows, originY, cellH } = getSimGridMetrics(sim);
  const row = Math.floor((py - originY) / cellH);
  const col = Math.floor((px - GRID_ORIGIN_X) / CELL_W);
  if (row < 0 || row >= rows || col < 0 || col >= COLS) return null;
  return { row, col };
}

export interface CanvasViewport {
  viewW: number;
  viewH: number;
  offsetX: number;
  offsetY: number;
  scale: number;
}

export function computeCanvasViewport(cssW: number, cssH: number, padY = 0): CanvasViewport {
  const safeW = Math.max(1, cssW);
  const safeH = Math.max(1, cssH);
  const baseH = CANVAS_H + padY * 2;
  const aspect = safeW / safeH;
  const baseAspect = CANVAS_W / baseH;

  if (aspect >= baseAspect) {
    // Wider than 16:9 (e.g., 19.5:9 / 20:9 mobile landscape): fit height, expand horizontal world margins
    const viewH = baseH;
    const viewW = Math.max(CANVAS_W, Math.round(viewH * aspect));
    return {
      viewW,
      viewH,
      offsetX: (viewW - CANVAS_W) / 2,
      offsetY: padY,
      scale: safeH / viewH,
    };
  }
  // Taller than 16:9: fit width, expand top sky & bottom ground margins
  const viewW = CANVAS_W;
  const viewH = Math.max(baseH, Math.round(viewW / aspect));
  return {
    viewW,
    viewH,
    offsetX: 0,
    offsetY: (viewH - CANVAS_H) / 2,
    scale: safeW / viewW,
  };
}

export function getLogicalMousePos(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  viewport?: CanvasViewport,
): { x: number; y: number } {
  if (viewport) {
    const scaleX = rect.width > 0 ? viewport.viewW / rect.width : 1;
    const scaleY = rect.height > 0 ? viewport.viewH / rect.height : 1;
    return {
      x: (clientX - rect.left) * scaleX - viewport.offsetX,
      y: (clientY - rect.top) * scaleY - viewport.offsetY,
    };
  }
  const scaleX = rect.width > 0 ? CANVAS_W / rect.width : 1;
  const scaleY = rect.height > 0 ? CANVAS_H / rect.height : 1;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function createEmptyGrid(boardHazard: BoardHazard = 'none', rows = ROWS): CellState[][] {
  const grid: CellState[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowCells: CellState[] = [];
    for (let c = 0; c < COLS; c++) {
      rowCells.push({
        inner: null,
        outer: null,
        waterPlatform: null,
        hazard: null,
        hasBoostTile: false,
        hasMineCart: false,
        hasWater: boardHazard === 'tidal_surge' && c >= 7,
      });
    }
    grid.push(rowCells);
  }

  if (boardHazard === 'graves') {
    const spots: Array<[number, number]> = [
      [0, 6],
      [1, 5],
      [2, 7],
      [3, 5],
      [4, 6],
    ];
    for (const [r, c] of spots) {
      if (grid[r]?.[c]) grid[r][c].hazard = { kind: 'grave', hp: 400, maxHp: 400, timer: 0 };
    }
  } else if (boardHazard === 'boost_tiles') {
    if (grid[1]?.[3]) grid[1][3].hasBoostTile = true;
    if (grid[2]?.[5]) grid[2][5].hasBoostTile = true;
    if (grid[3]?.[3]) grid[3][3].hasBoostTile = true;
  } else if (boardHazard === 'mine_rails') {
    for (let r = 0; r < rows; r++) {
      grid[r][2].hasMineCart = true;
    }
  } else if (boardHazard === 'crater_tiles') {
    if (grid[1]?.[5]) grid[1][5].hazard = { kind: 'crater', hp: 9999, maxHp: 9999, timer: 25 };
    if (grid[3]?.[6]) grid[3][6].hazard = { kind: 'crater', hp: 9999, maxHp: 9999, timer: 25 };
  }

  return grid;
}

function setMowerState(m: Lawnmower, next: Lawnmower['state']): void {
  m.state = next;
  m.armed = next === 'idle';
  m.active = next === 'active';
  m.used = next === 'used';
}

export function createInitialLawnmowers(rows = ROWS): Lawnmower[] {
  const mowers: Lawnmower[] = [];
  for (let r = 0; r < rows; r++) {
    mowers.push({ row: r, x: MOWER_X, state: 'idle', armed: true, active: false, used: false });
  }
  return mowers;
}

export function clearAllBattleTimersAndEntities(sim: GameSimulationState): void {
  for (let i = 0; i < sim.projectiles.length; i++) releaseProjectile(sim.projectiles[i]);
  for (let i = 0; i < sim.particles.length; i++) releaseParticle(sim.particles[i]);
  for (let i = 0; i < sim.suns.length; i++) releaseSunOrb(sim.suns[i]);
  sim.zombies = [];
  sim.projectiles = [];
  sim.suns = [];
  sim.particles = [];
  sim.tangerineSeeds = [];
  sim.tangerineShells = [];
  sim.infinutProjectors = [];
  sim.infinutShields = [];
  sim.lightningArcs = [];
  sim.fumeClouds = [];
  sim.guardianWasps = [];
  sim.lianaAnts = [];
  sim.rushingGuacs = [];
  sim.coins = [];
  sim.brokenArmors = [];
  sim.muzzleFlashes = [];
  sim.floatingTexts = [];
  sim.pendingRebirths = [];
  sim.mirageWalls = [];
  sim.portals = {};
  sim.spawnQueue = [];
  sim.firstZombieSpawned = false;
  sim.firstZombieUid = null;
  sim.firstZombieDefeated = false;
  sim.activeWeather = null;
  sim.weatherTimer = sim.levelMode === 'chaos' ? 13 : 26;
  sim.activeWeatherDuration = 0;
  sim.flagBannerTimer = 0;
  sim.flagBannerText = '';
  sim.globalHasteTimer = 0;
  sim.globalLightTimer = 0;
  sim.selectedCartCell = null;
  sim.pendingMetalSwap = null;
  if (sim.isConveyor) {
    sim.conveyorQueue = [];
    sim.conveyorTimer = 1.0;
  }
  soundEngine.stopAll();
}

export interface CreateSimulationOptions {
  mode: 'campaign' | 'sandbox';
  worldId: string;
  levelNum?: number;
  selectedPlants: PlantId[];
  imitaterTargetId?: PlantId;
  infiniteSun?: boolean;
  goldenShovel?: boolean;
  starterSunBonus?: number;
}

export function createGameSimulation(opts: CreateSimulationOptions): GameSimulationState {
  const levelNum = opts.levelNum ?? 1;
  const worldDef = WORLDS_BY_ID[opts.worldId] || WORLDS_DB[0];
  const level: LevelConfig =
    opts.mode === 'campaign'
      ? buildLevelConfig(opts.worldId, levelNum)
      : {
          ...buildLevelConfig(opts.worldId, 1),
          levelMode: 'standard',
          weatherEvent: worldDef.weatherEvent,
          boardHazard: worldDef.boardHazard,
          waves: [],
          protectedSeeds: undefined,
          lockedDeck: undefined,
          conveyorPool: undefined,
          hasZomboss: false,
          isFinalGameBattle: false,
          startingSun: opts.infiniteSun ? 9999 : 500,
        };

  const resolvedImitaterTarget: PlantId =
    opts.imitaterTargetId && opts.imitaterTargetId !== 'imitater'
      ? opts.imitaterTargetId
      : opts.selectedPlants.find((pid) => pid !== 'imitater') ?? 'peashooter';

  const seedSlots: SeedSlotState[] = opts.selectedPlants.map((plantId) => {
    const effId = plantId === 'imitater' ? resolvedImitaterTarget : plantId;
    return {
      plantId,
      cooldownRemaining: 0,
      cooldownTotal: resolvePlantDef(effId).recharge,
    };
  });

  const bonusSun = opts.mode === 'campaign' && level.levelMode !== 'conveyor' ? (opts.starterSunBonus ?? 0) : 0;
  const grid = createEmptyGrid(level.boardHazard);

  // Place Alfa / Beta / Gamma Power Tiles from LevelConfig
  if (level.powerTileSymbols) {
    for (const pt of level.powerTileSymbols) {
      if (grid[pt.row]?.[pt.col]) {
        grid[pt.row][pt.col].powerTileSymbol = pt.symbol;
      }
    }
  }

  // Place destructible obstacles & dimensional portals only on levels with special events
  if (opts.mode === 'campaign' && (level.boardHazard !== 'none' || level.weatherEvent !== 'none' || level.levelMode !== 'standard')) {
    if (level.boardHazard === 'tidal_surge' || level.weatherEvent === 'tidal_surge') {
      if (!grid[1][6].hazard) grid[1][6].hazard = { kind: 'coral_obstacle', hp: 350, maxHp: 350, timer: 0 };
      if (!grid[3][6].hazard) grid[3][6].hazard = { kind: 'coral_obstacle', hp: 350, maxHp: 350, timer: 0 };
    } else if (
      (opts.worldId === 'parallel_universe_42' ||
        opts.worldId === 'galactic_space' ||
        opts.worldId === 'moon_base_z' ||
        (opts.worldId === 'lost_city' && level.levelNum >= 5)) &&
      level.boardHazard !== 'none'
    ) {
      if (!grid[0][6].hazard) grid[0][6].hazard = { kind: 'crystal_obstacle', hp: 400, maxHp: 400, timer: 0 };
      if (!grid[4][6].hazard) grid[4][6].hazard = { kind: 'crystal_obstacle', hp: 400, maxHp: 400, timer: 0 };
    }
    if (level.weatherEvent === 'portal_rift') {
      if (!grid[1][7].hazard) grid[1][7].hazard = { kind: 'rift_portal', hp: 9999, maxHp: 9999, timer: 0 };
      if (!grid[3][7].hazard) grid[3][7].hazard = { kind: 'rift_portal', hp: 9999, maxHp: 9999, timer: 0 };
    }
  }

  const sim: GameSimulationState = {
    mode: opts.mode,
    worldId: level.worldId,
    levelNum: level.levelNum,
    timeOfDay: level.timeOfDay,
    weatherEvent: level.weatherEvent,
    boardHazard: level.boardHazard,
    activeWeather: null,
    weatherTimer: level.levelMode === 'chaos' ? 13 : 26,
    activeWeatherDuration: 0,
    phase: 'playing',
    battleTime: 0,
    graceTimer: 12.0,
    skySunTimer:
      level.levelMode === 'last_stand' || level.levelMode === 'conveyor' || level.timeOfDay === 'night'
        ? 999999
        : level.timeOfDay === 'day'
        ? 7.0
        : 12.0,
    waveIndex: 0,
    flagBannerTimer: 0,
    flagBannerText: '',
    sun: opts.infiniteSun ? 9999 : level.startingSun + bonusSun,
    infiniteSun: Boolean(opts.infiniteSun),
    plantFood: opts.mode === 'sandbox' ? 3 : 1,
    simulationSpeed: 1,
    score: 0,
    coinsEarned: 0,
    tileTurnipsUsed: 0,
    goldenShovel: Boolean(opts.goldenShovel),
    zombiesKilled: 0,
    plantsLost: 0,
    grid,
    zombies: [],
    projectiles: [],
    suns: [],
    coins: [],
    particles: [],
    brokenArmors: [],
    muzzleFlashes: [],
    tangerineSeeds: [],
    tangerineShells: [],
    infinutProjectors: [],
    infinutShields: [],
    lightningArcs: [],
    fumeClouds: [],
    guardianWasps: [],
    lianaAnts: [],
    rushingGuacs: [],
    portals: {},
    spawnQueue: opts.mode === 'campaign' ? [...level.waves] : [],
    totalSpawns: opts.mode === 'campaign' ? level.waves.length : 0,
    firstZombieSpawned: false,
    firstZombieUid: null,
    firstZombieDefeated: false,
    lawnmowers: createInitialLawnmowers(),
    seedSlots,
    floatingTexts: [],
    globalHasteTimer: 0,
    globalLightTimer: 0,
    nextUid: 1,
    lastSpawnRow: -1,
    lastBoxerSpawnTime: -99,
    lastGargSpawnTime: -99,
    laneLastSpawnTime: [-99, -99, -99, -99, -99],
    laneLastEliteTime: [-99, -99, -99, -99, -99],
    cameraShakeTimer: 0,
    cameraShakeIntensity: 0,
    bossCoinsDropped: false,
    pendingRebirths: [],
    mirageWalls: [],
    levelMode: level.levelMode,
    planningPhase: level.levelMode === 'last_stand',
    isConveyor: level.levelMode === 'conveyor',
    conveyorQueue: level.levelMode === 'conveyor' ? [] : undefined,
    conveyorTimer: level.levelMode === 'conveyor' ? 1.0 : undefined,
    conveyorPool: level.conveyorPool,
    protectedPlantUids: [],
    selectedCartCell: null,
    pendingMetalSwap: null,
    hasZomboss: Boolean(level.hasZomboss),
    isFinalGameBattle: Boolean(level.isFinalGameBattle),
    imitaterTargetId: resolvedImitaterTarget,
  };

  // Pre-plant Save Our Seeds protected plants (Level 4)
  if (opts.mode === 'campaign' && level.protectedSeeds) {
    for (const ps of level.protectedSeeds) {
      if (sim.grid[ps.row]?.[ps.col]) {
        sim.grid[ps.row][ps.col].hazard = null;
        const inst = createPlantInstance(sim, ps.plantId, ps.row, ps.col);
        inst.isProtectedSeed = true;
        sim.grid[ps.row][ps.col].inner = inst;
        sim.protectedPlantUids!.push(inst.uid);
      }
    }
  }

  return sim;
}

export function createWorkshopSimulation(
  level: CustomWorkshopLevel,
  selectedPlants: PlantId[],
  opts?: { infiniteSun?: boolean; goldenShovel?: boolean },
): GameSimulationState {
  const rows = level.lanes === 6 ? 6 : 5;
  const worldDef = WORLDS_BY_ID[level.worldId] || WORLDS_DB[0];
  const grid = createEmptyGrid('none', rows);

  for (let r = 0; r < rows; r++) {
    const terrain = level.laneTerrains[r] ?? 'grass';
    if (terrain === 'water') {
      for (let c = 0; c < COLS; c++) {
        grid[r][c].hasWater = true;
      }
    }
  }

  const lawnmowers: Lawnmower[] = [];
  if (level.mowerMode === 'all') {
    lawnmowers.push(...createInitialLawnmowers(rows));
  } else if (level.mowerMode === 'custom') {
    for (let r = 0; r < rows; r++) {
      if (level.mowerLanes[r]) {
        lawnmowers.push({ row: r, x: MOWER_X, state: 'idle', armed: true, active: false, used: false });
      }
    }
  }

  const deckSource =
    level.seedMode === 'fixed_deck' && level.fixedDeck.length > 0
      ? (level.fixedDeck as PlantId[])
      : selectedPlants;

  const isConveyor = level.seedMode === 'conveyor';
  const expandedConveyorPool: PlantId[] = [];
  if (isConveyor) {
    for (const entry of level.conveyorPool) {
      const w = Math.max(1, Math.min(10, Math.round(entry.weight || 1)));
      for (let k = 0; k < w; k++) expandedConveyorPool.push(entry.id as PlantId);
    }
    if (expandedConveyorPool.length === 0) expandedConveyorPool.push('peashooter');
  }

  const seedSlots: SeedSlotState[] = isConveyor
    ? []
    : deckSource.map((plantId) => ({
        plantId,
        cooldownRemaining: 0,
        cooldownTotal: resolvePlantDef(plantId).recharge,
      }));

  const spawnQueue: WaveSpawnEntry[] = [];
  let cumTime = level.firstZombieRule ? 3.5 : 1.0;
  for (const w of level.waves) {
    cumTime += Math.max(0, Number(w.delayAfterPrevSec) || 0);
    let localTime = cumTime;
    let firstInWave = true;
    const hasEvent = Boolean(w.specialEvent && w.specialEvent !== 'none');
    if (w.spawns.length === 0 && hasEvent) {
      spawnQueue.push({
        time: Number(localTime.toFixed(2)),
        enemyId: 'basic',
        isFlag: Boolean(w.isFlag),
        ambushMidBoard: Boolean(w.ambushMidBoard),
        specialEvent: w.specialEvent,
        bossEnemyId: w.bossEnemyId,
        eventBannerText: w.eventBannerText,
        eventOnly: true,
      });
    }
    for (const sp of w.spawns) {
      const cnt = Math.max(1, Math.round(sp.count || 1));
      const interval = Math.max(0.15, Number(sp.intervalSec) || 1.2);
      for (let k = 0; k < cnt; k++) {
        spawnQueue.push({
          time: Number(localTime.toFixed(2)),
          enemyId: sp.enemyId as EnemyId,
          row: sp.row === 'random' ? undefined : Math.max(0, Math.min(rows - 1, Number(sp.row))),
          isFlag: Boolean(w.isFlag && firstInWave),
          ambushMidBoard: Boolean(w.ambushMidBoard),
          specialEvent: firstInWave ? w.specialEvent : undefined,
          bossEnemyId: firstInWave ? w.bossEnemyId : undefined,
          eventBannerText: firstInWave ? w.eventBannerText : undefined,
        });
        firstInWave = false;
        localTime += interval;
      }
    }
    cumTime = localTime;
  }
  spawnQueue.sort((a, b) => a.time - b.time);

  const skyTimer =
    level.skySunMode === 'none' || isConveyor
      ? 999999
      : level.skySunMode === 'fast'
      ? 4.5
      : level.skySunMode === 'slow'
      ? 16.0
      : 8.5;

  const sim: GameSimulationState = {
    mode: 'campaign',
    worldId: worldDef.id,
    levelNum: 1,
    timeOfDay: worldDef.timeOfDay,
    weatherEvent:
      level.conditions.fogOrSandstorm === 'sandstorm'
        ? 'sandstorm'
        : worldDef.weatherEvent === 'none'
        ? 'none'
        : worldDef.weatherEvent,
    boardHazard: 'none',
    activeWeather: level.conditions.fogOrSandstorm === 'sandstorm' ? 'sandstorm' : null,
    weatherTimer: 999999,
    activeWeatherDuration: level.conditions.fogOrSandstorm === 'sandstorm' ? 999999 : 0,
    phase: 'playing',
    battleTime: 0,
    graceTimer: 12.0,
    skySunTimer: skyTimer,
    waveIndex: 0,
    flagBannerTimer: 0,
    flagBannerText: '',
    sun: opts?.infiniteSun ? 9999 : level.startingSun,
    infiniteSun: Boolean(opts?.infiniteSun),
    plantFood: 1,
    simulationSpeed: 1,
    score: 0,
    coinsEarned: 0,
    tileTurnipsUsed: 0,
    goldenShovel: Boolean(opts?.goldenShovel),
    zombiesKilled: 0,
    plantsLost: 0,
    grid,
    zombies: [],
    projectiles: [],
    suns: [],
    coins: [],
    particles: [],
    brokenArmors: [],
    muzzleFlashes: [],
    tangerineSeeds: [],
    tangerineShells: [],
    infinutProjectors: [],
    infinutShields: [],
    lightningArcs: [],
    fumeClouds: [],
    guardianWasps: [],
    lianaAnts: [],
    rushingGuacs: [],
    portals: {},
    spawnQueue,
    totalSpawns: spawnQueue.length,
    firstZombieSpawned: !level.firstZombieRule,
    firstZombieUid: null,
    firstZombieDefeated: !level.firstZombieRule,
    lawnmowers,
    seedSlots,
    floatingTexts: [],
    globalHasteTimer: 0,
    globalLightTimer: 0,
    nextUid: 1,
    lastSpawnRow: -1,
    lastBoxerSpawnTime: -99,
    lastGargSpawnTime: -99,
    laneLastSpawnTime: Array(rows).fill(-99),
    laneLastEliteTime: Array(rows).fill(-99),
    cameraShakeTimer: 0,
    cameraShakeIntensity: 0,
    bossCoinsDropped: false,
    pendingRebirths: [],
    mirageWalls: [],
    levelMode: isConveyor ? 'conveyor' : 'standard',
    planningPhase: false,
    isConveyor,
    conveyorQueue: isConveyor ? [] : undefined,
    conveyorTimer: isConveyor ? 0.8 : undefined,
    conveyorPool: isConveyor ? expandedConveyorPool : undefined,
    protectedPlantUids: [],
    selectedCartCell: null,
    pendingMetalSwap: null,
    hasZomboss: false,
    isFinalGameBattle: false,
    activeRows: rows,
    laneTerrains: level.laneTerrains.slice(0, rows),
    workshopLevelId: level.id,
    workshopLevelName: level.name,
    firstZombieRuleDisabled: !level.firstZombieRule,
    zombieSpeedMult: level.conditions.zombieSpeedMult,
    maxPlantsLost: level.conditions.maxPlantsLost,
    surviveSeconds: level.conditions.surviveSeconds,
    workshopWeatherKind: level.conditions.fogOrSandstorm,
    workshopSkyColor: level.customSkyColor,
    workshopGrassTint: level.customGrassTint,
    skySunRateMode: level.skySunMode,
    workshopTimeOfDay: level.timeOfDay ?? (worldDef.timeOfDay === 'night' ? 'night' : 'day'),
    workshopWeatherParticle:
      level.weatherParticle ??
      (level.conditions.fogOrSandstorm === 'fog'
        ? 'fog'
        : level.conditions.fogOrSandstorm === 'sandstorm'
        ? 'sandstorm'
        : 'sunny'),
    workshopFogDensity: level.fogDensity ?? (level.conditions.fogOrSandstorm === 'fog' ? 0.55 : 0),
    workshopTileStyle: level.tileStyle ?? 'default',
    workshopMusicWorldId: level.musicWorldId ?? worldDef.id,
    workshopSeedRechargeMult: level.globalSeedRechargeMult ?? 1.0,
    workshopMaxPlantsOnBoard: level.maxPlantsOnBoard ?? null,
    workshopZombieHpMult: level.zombieHpMult ?? 1.0,
    blackoutFogTimer: 0,
  };

  soundEngine.setMusicTheme(sim.workshopMusicWorldId || sim.worldId);

  for (const item of level.preplaced) {
    if (item.row < 0 || item.row >= rows || item.col < 0 || item.col >= COLS) continue;
    if (item.kind === 'grave') {
      sim.grid[item.row][item.col].hazard = { kind: 'grave', hp: 400, maxHp: 400, timer: 0 };
    } else if (item.kind === 'ice') {
      sim.grid[item.row][item.col].hazard = { kind: 'frost_floor', hp: 999, maxHp: 999, timer: 999 };
    } else if (item.kind === 'plant') {
      const pid = (item.id || 'sunflower') as PlantId;
      const def = resolvePlantDef(pid);
      const inst = createPlantInstance(sim, pid, item.row, item.col);
      if (def.isWaterPlatform) sim.grid[item.row][item.col].waterPlatform = inst;
      else if (def.isOuter) sim.grid[item.row][item.col].outer = inst;
      else sim.grid[item.row][item.col].inner = inst;
    } else if (item.kind === 'zombie') {
      const zPx = simGridToPixel(sim, item.row, item.col).x;
      spawnZombie(sim, (item.id || 'basic') as EnemyId, item.row, zPx);
    }
  }

  return sim;
}

export function startLastStandBattle(sim: GameSimulationState): boolean {
  if (!sim.planningPhase) return false;
  sim.planningPhase = false;
  addFloatingText(sim, CANVAS_W / 2, 130, '¡COMIENZA LA ÚLTIMA RESISTENCIA!', '#fde047', 1.8);
  soundEngine.playPlantFood();
  return true;
}

export function plantConveyorSeedAt(
  sim: GameSimulationState,
  queueIndex: number,
  row: number,
  col: number,
): { ok: boolean; reason?: string; pendingSwap?: { row: number; col: number } } {
  if (sim.phase !== 'playing' || !sim.isConveyor || !sim.conveyorQueue) {
    return { ok: false, reason: 'invalid' };
  }
  const plantId = sim.conveyorQueue[queueIndex];
  if (!plantId) return { ok: false, reason: 'invalid_slot' };
  if (!canPlantAt(sim, plantId, row, col)) return { ok: false, reason: 'occupied' };

  sim.conveyorQueue.splice(queueIndex, 1);
  const effectiveId = plantId === 'imitater' ? (sim.imitaterTargetId ?? 'peashooter') : plantId;
  if (effectiveId === 'metal_lettuce') {
    sim.pendingMetalSwap = { row, col, costPaid: 0, slotIndex: -1 };
    const px = gridToPixel(row, col);
    spawnParticles(sim, px.x, px.y, '#cbd5e1', 10, 75);
    addFloatingText(sim, px.x, px.y - 20, 'Elige destino ↔', '#cbd5e1');
    soundEngine.playPlant();
    return { ok: true, pendingSwap: { row, col } };
  }
  const def = resolvePlantDef(plantId);
  if (def.isTilePlant) {
    sim.grid[row][col].hasPowerTile = true;
    soundEngine.playPlant();
    return { ok: true };
  }
  const inst = createPlantInstance(sim, plantId, row, col);
  if (def.isWaterPlatform || (plantId === 'imitater' && resolvePlantDef(inst.imitaterTargetId ?? 'peashooter').isWaterPlatform)) {
    sim.grid[row][col].waterPlatform = inst;
  } else if (def.isOuter || (plantId === 'imitater' && resolvePlantDef(inst.imitaterTargetId ?? 'peashooter').isOuter)) {
    sim.grid[row][col].outer = inst;
  } else {
    sim.grid[row][col].inner = inst;
  }
  if (plantId === 'glacier_shroom') {
    applyGlacierFrostTiles(sim, inst);
  }
  const px = simGridToPixel(sim, row, col);
  spawnParticles(sim, px.x, px.y, '#86efac', 7, 65);
  soundEngine.playPlant();
  return { ok: true };
}

export function moveMineCartPlant(
  sim: GameSimulationState,
  fromRow: number,
  col: number,
  toRow: number,
): boolean {
  const { rows } = getSimGridMetrics(sim);
  if (fromRow === toRow) return false;
  if (fromRow < 0 || fromRow >= rows || toRow < 0 || toRow >= rows || col < 0 || col >= COLS) return false;
  const fromCell = sim.grid[fromRow]?.[col];
  const toCell = sim.grid[toRow]?.[col];
  if (!fromCell || !toCell || !fromCell.hasMineCart || !toCell.hasMineCart) return false;
  if (!fromCell.inner || toCell.inner) return false;
  if (fromCell.inner.id === 'pen_ka' || fromCell.inner.isProtectedSeed) return false;

  const moving = fromCell.inner;
  fromCell.inner = null;
  moving.row = toRow;
  toCell.inner = moving;
  if (fromCell.outer && !toCell.outer) {
    const outerMoving = fromCell.outer;
    fromCell.outer = null;
    outerMoving.row = toRow;
    toCell.outer = outerMoving;
  }
  const px = simGridToPixel(sim, toRow, col);
  spawnParticles(sim, px.x, px.y, '#fbbf24', 6, 55);
  soundEngine.playPlant();
  return true;
}

export function getPlantCost(sim: GameSimulationState, plantId: PlantId): number {
  const effectiveId = plantId === 'imitater' ? (sim.imitaterTargetId ?? 'peashooter') : plantId;
  if (effectiveId === 'tile_turnip') {
    return 250 * Math.pow(2, sim.tileTurnipsUsed);
  }
  return resolvePlantDef(effectiveId).cost;
}

// ==========================================
// HELPERS
// ==========================================
function allocUid(sim: GameSimulationState): number {
  return sim.nextUid++;
}

export function addFloatingText(
  sim: GameSimulationState,
  x: number,
  y: number,
  text: string,
  color = '#ffffff',
  duration = 1.1,
): void {
  sim.floatingTexts.push({ x, y, text, color, life: duration, maxLife: duration });
}

const MAX_POOL_SIZE = 240;
const projectilePool: Projectile[] = [];
const particlePool: import('./types').Particle[] = [];
const sunPool: import('./types').SunOrb[] = [];

function releaseProjectile(pr: Projectile): void {
  if (projectilePool.length < MAX_POOL_SIZE) {
    pr.hitUids.length = 0;
    projectilePool.push(pr);
  }
}

function releaseParticle(pt: import('./types').Particle): void {
  if (particlePool.length < MAX_POOL_SIZE) particlePool.push(pt);
}

function releaseSunOrb(orb: import('./types').SunOrb): void {
  if (sunPool.length < MAX_POOL_SIZE) sunPool.push(orb);
}

function allocSunOrb(
  sim: GameSimulationState,
  x: number,
  y: number,
  targetY: number,
  amount: number,
  fromSky: boolean,
  maxLifetime = 10,
): import('./types').SunOrb {
  const reused = sunPool.pop();
  if (reused) {
    reused.uid = allocUid(sim);
    reused.x = x;
    reused.y = y;
    reused.targetY = targetY;
    reused.amount = amount;
    reused.lifetime = 0;
    reused.maxLifetime = maxLifetime;
    reused.fromSky = fromSky;
    reused.collected = false;
    reused.collectProgress = 0;
    return reused;
  }
  return {
    uid: allocUid(sim),
    x,
    y,
    targetY,
    amount,
    lifetime: 0,
    maxLifetime,
    fromSky,
    collected: false,
    collectProgress: 0,
  };
}

export function spawnParticles(
  sim: GameSimulationState,
  x: number,
  y: number,
  color: string,
  count = 8,
  speed = 90,
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const mag = speed * (0.4 + Math.random() * 0.7);
    const pt = particlePool.pop();
    if (pt) {
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(angle) * mag;
      pt.vy = Math.sin(angle) * mag - 25;
      pt.size = 2.5 + Math.random() * 3;
      pt.color = color;
      pt.alpha = 1;
      pt.life = 0.45 + Math.random() * 0.25;
      pt.maxLife = 0.65;
      pt.gravity = 180;
      sim.particles.push(pt);
    } else {
      sim.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 25,
        size: 2.5 + Math.random() * 3,
        color,
        alpha: 1,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.65,
        gravity: 180,
      });
    }
  }
}

export function getCellPlants(cell: CellState): PlantInstance[] {
  const list: PlantInstance[] = [];
  if (cell.outer) list.push(cell.outer);
  if (cell.inner) list.push(cell.inner);
  if (cell.waterPlatform) list.push(cell.waterPlatform);
  return list;
}

export function getPenKaAt(sim: GameSimulationState, row: number, col: number): PlantInstance | null {
  const { rows } = getSimGridMetrics(sim);
  if (col < 0 || col >= COLS) return null;
  for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
    const p = sim.grid[r]?.[col]?.inner;
    if (p && p.id === 'pen_ka') return p;
  }
  return null;
}

export function getPlantAt(sim: GameSimulationState, row: number, col: number): PlantInstance | null {
  const { rows } = getSimGridMetrics(sim);
  if (row < 0 || row >= rows || col < 0 || col >= COLS) return null;
  const cell = sim.grid[row]?.[col];
  if (!cell) return null;
  return cell.outer ?? cell.inner ?? getPenKaAt(sim, row, col) ?? cell.waterPlatform ?? null;
}

export function canPlantAt(
  sim: GameSimulationState,
  plantId: PlantId,
  row: number,
  col: number,
): boolean {
  const { rows } = getSimGridMetrics(sim);
  if (row < 0 || row >= rows || col < 0 || col >= COLS) return false;
  if (plantId === 'imitater') {
    const targetId = sim.imitaterTargetId ?? 'peashooter';
    if (targetId !== 'imitater') return canPlantAt(sim, targetId, row, col);
  }
  const def = resolvePlantDef(plantId);
  if (
    sim.workshopMaxPlantsOnBoard !== null &&
    sim.workshopMaxPlantsOnBoard !== undefined &&
    sim.workshopMaxPlantsOnBoard > 0 &&
    !def.isTilePlant
  ) {
    let boardPlants = 0;
    for (let rr = 0; rr < rows; rr++) {
      for (let cc = 0; cc < COLS; cc++) {
        const cCell = sim.grid[rr]?.[cc];
        if (!cCell) continue;
        if (cCell.inner && cCell.inner.hp > 0) boardPlants++;
        if (cCell.outer && cCell.outer.hp > 0) boardPlants++;
      }
    }
    if (boardPlants >= sim.workshopMaxPlantsOnBoard) return false;
  }
  const cell = sim.grid[row]?.[col];
  if (!cell) return false;

  const isBlockingHazard = (h: CellState['hazard']) =>
    Boolean(
      h &&
        (h.kind === 'grave' ||
          h.kind === 'crater' ||
          h.kind === 'tomb_obstacle' ||
          h.kind === 'coral_obstacle' ||
          h.kind === 'crystal_obstacle' ||
          h.kind === 'avocado_pit' ||
          h.kind === 'phoenix_seed'),
    );

  if (isBlockingHazard(cell.hazard)) {
    return false;
  }

  // Glacier Shroom frost floor: ONLY floating plants may be planted on frozen ahead tiles
  if (cell.hazard?.kind === 'frost_floor' && !def.floating && !def.isTilePlant && plantId !== 'metal_lettuce') {
    return false;
  }

  // Metal Lettuce: instant swap plant that must be planted onto an existing allied inner plant
  if (plantId === 'metal_lettuce') {
    return Boolean(
      cell.inner &&
        cell.inner.id !== 'pen_ka' &&
        !cell.inner.isProtectedSeed &&
        cell.inner.id !== 'metal_lettuce',
    );
  }

  if (def.isTilePlant) {
    if (cell.hasPowerTile || cell.powerTileSymbol) return false;
    if (cell.hasWater && !cell.inner && !cell.waterPlatform && cell.hazard?.kind !== 'bridge') return false;
    return true;
  }

  if (def.isWaterPlatform) {
    return cell.hasWater && (cell.waterPlatform ?? null) === null;
  }

  if (def.isOuter) {
    if (cell.outer !== null) return false;
    if (cell.hasWater && !cell.inner && !cell.waterPlatform && cell.hazard?.kind !== 'bridge') return false;
    return true;
  }

  // PEN-KA occupies 3 vertical cells: row-1, row, row+1
  if (plantId === 'pen_ka') {
    if (row < 1 || row > rows - 2) return false;
    for (let r = row - 1; r <= row + 1; r++) {
      const c2 = sim.grid[r]?.[col];
      if (!c2) return false;
      if (c2.inner !== null || getPenKaAt(sim, r, col) !== null) return false;
      if (c2.hasWater && !c2.waterPlatform && c2.hazard?.kind !== 'bridge') return false;
      if (isBlockingHazard(c2.hazard) || c2.hazard?.kind === 'frost_floor') return false;
    }
    return true;
  }

  if (cell.inner !== null || getPenKaAt(sim, row, col) !== null) return false;
  if (cell.hasWater && !def.isAmphibious && !cell.waterPlatform && cell.hazard?.kind !== 'bridge') {
    return false;
  }
  return true;
}

export function createPlantInstance(
  sim: GameSimulationState,
  plantId: PlantId,
  row: number,
  col: number,
): PlantInstance {
  const def = resolvePlantDef(plantId);
  const customWs = isWorkshopPlantId(plantId) ? getWorkshopPlant(plantId) : undefined;
  const isProducer =
    Boolean(customWs && (customWs.economy.sunAmount > 0 || customWs.economy.coinInterval > 0)) ||
    plantId === 'sunflower' ||
    plantId === 'twin_sunflower' ||
    plantId === 'sunshroom' ||
    plantId === 'rhizome_clover' ||
    plantId === 'moonflower' ||
    plantId === 'night_dahlia' ||
    plantId === 'eclipse_sunflower' ||
    plantId === 'crystal_sunflower' ||
    plantId === 'golden_tomato';
  const baseHp =
    plantId === 'red_stinger'
      ? col <= 2
        ? 300
        : col <= 5
        ? 700
        : 1400
      : def.hp;
  const p: PlantInstance = {
    uid: allocUid(sim),
    id: plantId,
    row,
    col,
    hp: baseHp,
    maxHp: baseHp,
    attackTimer: isProducer
      ? 6.5
      : plantId === 'thymewarp'
      ? 4.0
      : plantId === 'solar_ivy'
      ? 9.0
      : plantId === 'magnet_shroom'
      ? 0
      : plantId === 'mandrake_root'
      ? 0.05
      : plantId === 'aloe_sap_healer' || plantId === 'mist_hydrangea'
      ? 1.0
      : plantId === 'caulipower'
      ? 4.0
      : plantId === 'parsley' || plantId === 'ghost_pepper' || plantId === 'whip_ivy'
      ? 0.25
      : 0.4,
    specialTimer: plantId === 'tangerine' ? 12.0 : plantId === 'welwitschia_mirage' ? 0.1 : 0,
    chargeTimer: 0,
    armTimer: plantId === 'potatomine' ? 12.0 : 0,
    armed: plantId !== 'potatomine',
    hidden: plantId === 'celerystalker' || plantId === 'mantis_orchid',
    foldedTimer: 0,
    emergeCooldown: 0,
    grown: plantId !== 'sunshroom',
    growthTimer: plantId === 'sunshroom' ? (sim.timeOfDay === 'night' ? 20.0 : 25.0) : 0,
    lastDamagedAt: -1,
    attackAnimTimer: 0,
    hitFlashTimer: 0,
    plantFoodTimer: 0,
    laneCycleIndex: 0,
    stateAge: 0,
    charges:
      plantId === 'chard_guard' || plantId === 'holly_barrier' || plantId === 'spiky_pinecone' ? 3 : 0,
    shotsEmpowered: 0,
    orbitExpandedTimer: 0,
    swallowedCount: 0,
    digestTimer: 0,
    rebirthCount: 0,
    shepherdSheepTimer: 0,
    octoBindHp: 0,
    blindTimer: 0,
    chillTimer: 0,
    stunTimer: 0,
    rolling: plantId === 'spiky_pinecone',
    rollX: gridToPixel(row, col).x,
    rootedForward: false,
    acaciaLostBucket: 0,
    hitCounter: 0,
    punchHand: 0,
    cobCooldown: 0,
    squashTimer: 0,
    spikerockHits: plantId === 'spikerock' ? 3 : plantId === 'iron_oak' ? 7 : 0,
    springBounces: plantId === 'spring_onion' ? 4 : 0,
    nectarCooldown: plantId === 'nectar_cup' ? 16.0 : 0,
    shadowPowered: plantId === 'shadow_peashooter' && sim.timeOfDay === 'night',
    swallowUsed: false,
    shadowShieldHp: plantId === 'crystal_sunflower' ? 900 : 0,
    rushing: false,
    rushX: gridToPixel(row, col).x,
    rushedHitUids: [],
    imitaterTargetId: plantId === 'imitater' ? (sim.imitaterTargetId ?? 'peashooter') : undefined,
    imitaterTimer: plantId === 'imitater' ? 1.5 : undefined,
    petalsLit: 0,
    waveKillsEarned: 0,
    lostDamageBucket: 0,
    avocadoStage: plantId === 'sprouting_avocado' ? 1 : undefined,
    chomperChewTimer: 0,
    permanentEmpowered: false,
    cloverCritTimer: 0,
    eclipsePhase: plantId === 'eclipse_sunflower' ? 'sun' : undefined,
    crystalBiteCount: 0,
    crystalDropTotal: 0,
    ultimateDragonLanes:
      plantId === 'ultimate_snapdragon' ? pickThreeUniqueDragonElements() : undefined,
  };

  if (plantId === 'portal_lotus') {
    if (!sim.portals.blue) {
      sim.portals.blue = { row, col };
      p.portalColor = 'blue';
    } else if (!sim.portals.orange) {
      sim.portals.orange = { row, col };
      p.portalColor = 'orange';
    } else {
      sim.portals.orange = { row, col };
      p.portalColor = 'orange';
    }
  }

  return p;
}

export function plantSeedAt(
  sim: GameSimulationState,
  slotIndex: number,
  row: number,
  col: number,
): { ok: boolean; reason?: string; pendingSwap?: { row: number; col: number } } {
  if (sim.phase !== 'playing') return { ok: false, reason: 'paused' };
  const slot = sim.seedSlots[slotIndex];
  if (!slot) return { ok: false, reason: 'invalid_slot' };
  if (slot.cooldownRemaining > 0 && !sim.infiniteSun) return { ok: false, reason: 'cooldown' };
  const isImitater = slot.plantId === 'imitater';
  const effectiveId = isImitater ? (sim.imitaterTargetId ?? 'peashooter') : slot.plantId;
  const def = resolvePlantDef(slot.plantId);
  const effectiveDef = resolvePlantDef(effectiveId);
  const cost = getPlantCost(sim, slot.plantId);
  if (!sim.infiniteSun && sim.sun < cost) return { ok: false, reason: 'no_sun' };
  if (!canPlantAt(sim, slot.plantId, row, col)) return { ok: false, reason: 'occupied' };

  if (!sim.infiniteSun) {
    sim.sun -= cost;
    const chronoActive = sim.zombies.some((z) => !z.isDead && z.id === 'chrono_saboteur');
    slot.cooldownRemaining = effectiveDef.recharge * (chronoActive ? 1.25 : 1);
  }

  if (effectiveId === 'metal_lettuce') {
    sim.pendingMetalSwap = { row, col, costPaid: cost, slotIndex };
    const px = simGridToPixel(sim, row, col);
    spawnParticles(sim, px.x, px.y, '#cbd5e1', 10, 75);
    addFloatingText(sim, px.x, px.y - 20, 'Elige destino ↔', '#cbd5e1');
    soundEngine.playPlant();
    return { ok: true, pendingSwap: { row, col } };
  }

  if (def.isTilePlant) {
    sim.grid[row][col].hasPowerTile = true;
    sim.tileTurnipsUsed += 1;
    const px = simGridToPixel(sim, row, col);
    spawnParticles(sim, px.x, px.y, '#c084fc', 12, 80);
    addFloatingText(sim, px.x, px.y - 16, '¡Baldosa de Poder!', '#e879f9');
    soundEngine.playPlant();
    return { ok: true };
  }

  const inst = createPlantInstance(sim, slot.plantId, row, col);
  if (effectiveDef.isWaterPlatform) {
    sim.grid[row][col].waterPlatform = inst;
  } else if (effectiveDef.isOuter) {
    sim.grid[row][col].outer = inst;
  } else {
    sim.grid[row][col].inner = inst;
  }

  // Immediate trigger for mangrove_breaker destroying bridge in cell
  if (slot.plantId === 'mangrove_breaker' && sim.grid[row][col].hazard?.kind === 'bridge') {
    sim.grid[row][col].hazard = null;
  }
  if (slot.plantId === 'glacier_shroom') {
    applyGlacierFrostTiles(sim, inst);
  }

  const px = simGridToPixel(sim, row, col);
  spawnParticles(sim, px.x, px.y, isImitater ? '#e2e8f0' : '#86efac', 7, 65);
  soundEngine.playPlant();
  return { ok: true };
}

export function computeShovelRefund(plant: PlantInstance, goldenShovel = false): number {
  const effectiveId = plant.id === 'imitater' ? (plant.imitaterTargetId ?? 'peashooter') : plant.id;
  const cost = resolvePlantDef(effectiveId).cost;
  if (goldenShovel) {
    const ratio = plant.hp >= plant.maxHp * 0.8 ? 0.75 : 0.4;
    return Math.round((cost * ratio) / 25) * 25;
  }
  const fullHp = plant.hp >= plant.maxHp && plant.lastDamagedAt < 0;
  const ratio = fullHp ? 0.5 : 0.25;
  return Math.round((cost * ratio) / 25) * 25;
}

export function shovelAt(sim: GameSimulationState, row: number, col: number): boolean {
  const { rows } = getSimGridMetrics(sim);
  if (row < 0 || row >= rows || col < 0 || col >= COLS) return false;
  const cell = sim.grid[row][col];
  let removed: PlantInstance | null = null;
  let removedRow = row;
  // Priority to outer protective layer (Pumpkin / Symbiotic Orchid) -> inner -> waterPlatform
  if (cell.outer) {
    if (cell.outer.isProtectedSeed) return false;
    removed = cell.outer;
    cell.outer = null;
  } else if (cell.inner) {
    if (cell.inner.isProtectedSeed) return false;
    removed = cell.inner;
    cell.inner = null;
  } else {
    const pen = getPenKaAt(sim, row, col);
    if (pen && !pen.isProtectedSeed) {
      removed = pen;
      removedRow = pen.row;
      sim.grid[pen.row][pen.col].inner = null;
    } else if (cell.waterPlatform && !cell.waterPlatform.isProtectedSeed) {
      removed = cell.waterPlatform;
      cell.waterPlatform = null;
    } else {
      return false;
    }
  }

  if (removed.id === 'glacier_shroom') {
    releaseGlacierFrostMelt(sim, removed.uid, removedRow);
  }

  if (removed.id === 'portal_lotus') {
    if (sim.portals.blue?.row === removedRow && sim.portals.blue?.col === col) delete sim.portals.blue;
    if (sim.portals.orange?.row === removedRow && sim.portals.orange?.col === col) delete sim.portals.orange;
  }

  const refund = computeShovelRefund(removed, sim.goldenShovel);
  if (!sim.infiniteSun && refund > 0) {
    sim.sun += refund;
  }
  const px = gridToPixel(removedRow, col);
  addFloatingText(sim, px.x, px.y - 12, refund > 0 ? `+${refund} ☀` : 'Pala', '#fde047');
  spawnParticles(sim, px.x, px.y, '#d6d3d1', 6, 55);
  soundEngine.playShovel();
  return true;
}

export function collectSunOrb(sim: GameSimulationState, uid: number): boolean {
  const orb = sim.suns.find((s) => s.uid === uid && !s.collected);
  if (!orb) return false;
  orb.collected = true;
  if (!sim.infiniteSun) {
    sim.sun += orb.amount;
  }
  // Capacitor Nopal gains +1 charge per collected sun (max 5)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = sim.grid[r][c].inner;
      if (p && p.id === 'capacitor_nopal' && p.charges < 5) {
        p.charges += 1;
      }
    }
  }
  soundEngine.playSun();
  return true;
}

export function collectSunAtPoint(sim: GameSimulationState, px: number, py: number, radius = 38): boolean {
  let picked = false;
  for (const orb of sim.suns) {
    if (orb.collected) continue;
    const dx = orb.x - px;
    const dy = orb.y - py;
    if (dx * dx + dy * dy <= radius * radius) {
      if (collectSunOrb(sim, orb.uid)) picked = true;
    }
  }
  return picked;
}

export function spawnCoinOrb(sim: GameSimulationState, x: number, y: number, kind: 'silver' | 'gold'): void {
  sim.coins.push({
    uid: allocUid(sim),
    x,
    y: y - 14,
    vy: -115,
    targetY: y + 14,
    amount: kind === 'gold' ? 25 : 10,
    kind,
    lifetime: 0,
    maxLifetime: 10,
    collected: false,
    collectProgress: 0,
  });
}

export function collectCoinOrb(sim: GameSimulationState, uid: number): number {
  const orb = sim.coins.find((c) => c.uid === uid && !c.collected);
  if (!orb) return 0;
  orb.collected = true;
  sim.coinsEarned += orb.amount;
  addFloatingText(sim, orb.x, orb.y - 16, `+${orb.amount} 🪙`, orb.kind === 'gold' ? '#fde047' : '#e2e8f0', 1.1);
  soundEngine.playSun();
  return orb.amount;
}

export function collectCoinAtPoint(sim: GameSimulationState, px: number, py: number, radius = 44): number {
  let gained = 0;
  for (const orb of sim.coins) {
    if (orb.collected) continue;
    const dx = orb.x - px;
    const dy = orb.y - py;
    if (dx * dx + dy * dy <= radius * radius) {
      gained += collectCoinOrb(sim, orb.uid);
    }
  }
  return gained;
}

// ==========================================
// ZOMBIE SPAWN & COMBAT HELPERS
// ==========================================
export function spawnZombie(
  sim: GameSimulationState,
  enemyId: EnemyId,
  row: number,
  x = GRID_ORIGIN_X + COLS * CELL_W + 25,
  dropsPlantFood = false,
): ZombieInstance {
  const { rows } = getSimGridMetrics(sim);
  const def = resolveEnemyDef(enemyId);
  const wsZombie = isWorkshopZombieId(enemyId) ? getWorkshopZombie(enemyId) : undefined;
  const clampedRow = Math.max(0, Math.min(rows - 1, row));
  const isZombot = Boolean(def.isZomboss);
  const hpMult = sim.workshopZombieHpMult && sim.workshopZombieHpMult > 0 ? sim.workshopZombieHpMult : 1;
  const effHp = Math.round(def.hp * hpMult);
  const effArmor = Math.round(def.armorHp * hpMult);
  const effShield = Math.round((def.shieldHp ?? 0) * hpMult);
  const z: ZombieInstance = {
    uid: allocUid(sim),
    id: enemyId,
    row: clampedRow,
    x,
    yOffset: 0,
    hp: effHp,
    maxHp: effHp,
    armorHp: effArmor,
    maxArmorHp: effArmor,
    shieldHp: effShield,
    maxShieldHp: effShield,
    armorType: def.armorType,
    baseSpeed: def.speed,
    eatDps: def.eatDps,
    smashDamage: def.smashDamage ?? 0,
    isGargantuar: Boolean(def.isGargantuar),
    scale: def.scale ?? 1.0,
    enraged: false,
    releasedSubUnits: false,
    impThrown: false,
    hasPole: enemyId === 'polevaulter',
    vaultingTimer: 0,
    vaultStartX: x,
    vaultTargetX: x,
    underground:
      wsZombie?.mobility === 'underground' ||
      enemyId === 'surveyor_miner' ||
      enemyId === 'drill_miner_zombie',
    submerged: enemyId === 'abyssal_diver' || enemyId === 'garg_abyssal' || enemyId === 'beach_harpoon_diver',
    paragliding:
      enemyId === 'paraglider_zombie' ||
      enemyId === 'garg_sky' ||
      enemyId === 'pirate_lookout_swabbie' ||
      enemyId === 'sky_parachute_aviator' ||
      enemyId === 'renaissance_ornithopter_inventor' ||
      enemyId === 'circus_trapeze_artist',
    stealthRevealed: enemyId !== 'chameleon_zombie' && enemyId !== 'heian_shadow_ninja',
    allStarCharged:
      enemyId === 'all_star_zombie' ||
      enemyId === 'skater_zombie' ||
      enemyId === 'neon_retro_skater' ||
      enemyId === 'playpark_skateboarder' ||
      enemyId === 'spring_rocket_pyro' ||
      enemyId === 'modernexp_scooter_courier',
    boxerHitCount: 0,
    boxerPunchTimer: 0.25,
    gargSmashTimer: 1.35,
    smashWindupTimer: 0,
    smashCooldownTimer: 0,
    impThrowPauseTimer: 0,
    abilityTimer:
      wsZombie && (wsZombie.offense === 'ranged_shot' || wsZombie.support === 'summon_basics' || wsZombie.support === 'heal_allies')
        ? 4.2
        : enemyId === 'dj_mixer' ||
          enemyId === 'wizard_zombie' ||
          enemyId === 'octo_zombie' ||
          enemyId === 'neon_dj_speaker' ||
          enemyId === 'neon_breakdancer_crew' ||
          enemyId === 'circus_horn_clown'
        ? 4.5
        : enemyId === 'seismic_sumo' || enemyId === 'market_lion_guardian'
        ? 4.0
        : enemyId === 'shaolin_monk_zombie' || enemyId === 'kungfu_staff_monk'
        ? 5.0
        : enemyId === 'firework_jester' || enemyId === 'medieval_royal_crossbow'
        ? 5.5
        : enemyId === 'net_gladiator' || isZombot
        ? 5.5
        : 6.5,
    recentDamage: 0,
    recentDamageTimer: 0,
    paradoxUsed: false,
    puppeteerGraceTimer: 0,
    poisonStacks: 0,
    poisonTimer: 0,
    sulfurTimer: 0,
    soakedTimer: 0,
    slowAmount: 0,
    slowTimer: 0,
    freezeTimer: 0,
    stunTimer: 0,
    butterTimer: 0,
    bubbleHp: 0,
    bubbleTimer: 0,
    jumpsLeft:
      wsZombie?.mobility === 'vault_first'
        ? 1
        : enemyId === 'urban_vaulter_zombie' || enemyId === 'parkour_urban_jumper'
        ? 2
        : enemyId === 'zero_g_zombie' ||
          enemyId === 'lantern_acrobat_zombie' ||
          enemyId === 'egypt_scarab_priest' ||
          enemyId === 'jurassic_raptor_rider' ||
          enemyId === 'kungfu_leaping_artist' ||
          enemyId === 'moon_gravity_astronaut' ||
          enemyId === 'playpark_skateboarder'
        ? 1
        : 0,
    ccImmunityTimer: 0,
    silencedTimer: 0,
    trappedShellHp: 0,
    trappedShellMaxHp: 0,
    linkedGroupId: 0,
    dropsPlantFood,
    bitingTargetUid: null,
    biteAnimPhase: 0,
    hitFlashTimer: 0,
    walkPhase: Math.random() * Math.PI * 2,
    dyingTimer: 0,
    isDead: false,
    staffSpinTimer: 0,
    stolenSunCount: 0,
    isIllusion: false,
    isZomboss: isZombot,
    bossPhase: isZombot ? 1 : undefined,
    flyingHeight:
      wsZombie?.mobility === 'flying' ||
      enemyId === 'future_scanner_drone_w' ||
      enemyId === 'sky_biplane_pilot' ||
      enemyId === 'sky_airship_gunner' ||
      enemyId === 'anniv_balloon_twister' ||
      enemyId === 'pu42_zero_g_drifter' ||
      enemyId === 'galactic_jetpack_trooper',
    isFrozenIceBlock: false,
    customWorkshopId: wsZombie?.id,
    customHitboxScale: wsZombie?.hitboxScale,
    customCoinReward: wsZombie?.coinReward,
    customDeathAnim: wsZombie?.deathAnim,
    customVoiceSound: wsZombie?.voiceSound,
  };
  sim.zombies.push(z);
  if (enemyId === 'zombie_wasp') {
    sim.guardianWasps.push(z);
  }
  if (wsZombie?.voiceSound && wsZombie.voiceSound !== 'silent') {
    soundEngine.playZombieVoice(wsZombie.voiceSound, 'spawn');
  }
  return z;
}

export interface DamageZombieOptions {
  ignoreArmor?: boolean;
  ignoreShield?: boolean;
  isFire?: boolean;
  isIce?: boolean;
  isElectric?: boolean;
  isArmorBonus?: boolean; // horsetail_rod 3.5x vs armor/mirror
  isDirectSimple?: boolean;
  skipLinked?: boolean;
  isAntiAirBonus?: boolean;
  isZucchiniBonus?: boolean;
  isCrit?: boolean;
  isCloverBonus?: boolean;
  isBelladonnaPoison?: boolean;
  iceBonus?: number;
  armorBonusMult?: number;
}

function isIceZombie(z: ZombieInstance): boolean {
  return (
    z.id === 'zomboni' ||
    z.id === 'ice_hunter_zombie' ||
    z.id === 'blizzard_zombie' ||
    z.id === 'frost_alchemist' ||
    z.id === 'frost_mammoth_hunter' ||
    z.id === 'frost_iceberg_carrier' ||
    z.id === 'frost_prehistoric_yeti' ||
    z.id === 'snowspring_thaw_skater' ||
    z.id === 'snowspring_armored_polar_bear' ||
    z.id === 'garg_frost' ||
    z.id === 'zombot_frost' ||
    z.id === 'zombot_snowspring' ||
    z.id === 'holiday_snowman'
  );
}

export function getZombieHitboxHalfWidth(z: ZombieInstance): number {
  const shrunkMult = z.shrunk ? 0.65 : 1.0;
  const hbMult = z.customHitboxScale ?? 1.0;
  if (z.isZomboss) return Math.round(72 * shrunkMult * hbMult);
  if (z.isGargantuar || z.scale >= 1.35 || z.id === 'zomboni' || z.id === 'holiday_festive_sleigh') {
    return Math.round(44 * shrunkMult * hbMult);
  }
  if (z.scale <= 0.78) return Math.round(20 * shrunkMult * hbMult);
  return Math.max(16, Math.round(28 * z.scale * shrunkMult * hbMult));
}

export function damageZombie(
  sim: GameSimulationState,
  z: ZombieInstance,
  amount: number,
  opts: DamageZombieOptions = {},
): number {
  if (z.isDead || amount <= 0) return 0;

  const wsZombie = z.customWorkshopId ? getWorkshopZombie(z.customWorkshopId) : undefined;

  // Obsidian Knight: 100% immune to all fire damage
  if (opts.isFire && z.id === 'obsidian_knight') {
    return 0;
  }
  if (opts.isIce && wsZombie?.immunities.iceImmune) {
    amount *= 0.25;
  }

  // Silk Merchant dodges 1 direct shot every 4s
  if (z.id === 'market_silk_merchant' && opts.isDirectSimple && (z.dodgeTimer ?? 0) <= 0 && z.silencedTimer <= 0) {
    z.dodgeTimer = 4.0;
    addFloatingText(sim, z.x, gridToPixel(z.row, 0).y - 26, '¡Esquiva!', '#f472b6');
    return 0;
  }

  let dmg = amount;
  if (z.shrunk) {
    dmg *= 2.0;
  }
  if ((z.inkedTimer ?? 0) > 0) {
    dmg *= 1.25;
  }
  if ((z.tearBlindTimer ?? 0) > 0) {
    dmg *= 1.15;
  }
  if ((z.acidCorrodeTimer ?? 0) > 0) {
    dmg *= 1.3;
  }
  if (z.isFrozenIceBlock) {
    dmg *= 1.2;
  }
  if (opts.isAntiAirBonus && isAirborneZombie(z)) {
    dmg *= 1.5;
  }
  if (opts.iceBonus && opts.iceBonus > 1 && isIceZombie(z)) {
    dmg *= opts.iceBonus;
  }
  if (
    opts.isZucchiniBonus &&
    (z.armorHp > 0 || z.armorType === 'cone' || z.armorType === 'bucket' || z.armorType === 'helmet' || z.id === 'pirate_barrel_zombie')
  ) {
    dmg *= 2.0;
  }
  if (opts.isArmorBonus && (z.armorHp > 0 || z.shieldHp > 0 || z.id === 'zomboni')) {
    dmg *= 3.5;
  }
  if (
    opts.armorBonusMult &&
    opts.armorBonusMult > 1 &&
    (z.armorHp > 0 || z.shieldHp > 0 || z.armorType === 'cone' || z.armorType === 'bucket' || z.armorType === 'helmet' || z.armorType === 'brick')
  ) {
    dmg *= opts.armorBonusMult;
  }
  if (opts.isCrit) {
    dmg *= 1.75;
  }
  if (opts.isDirectSimple && z.id === 'garg_renaissance') {
    dmg *= 0.8;
  }
  if (opts.isDirectSimple && !opts.ignoreArmor && z.id === 'lion_dancer_zombie') {
    dmg *= 0.7;
  }
  if (opts.isDirectSimple && z.id === 'jurassic_amber_tamer' && z.armorHp > 0) {
    dmg *= 0.7;
  }
  if (opts.isDirectSimple && z.id === 'playpark_giant_mascot' && z.armorHp > 0) {
    dmg *= 0.75;
  }
  if (z.id === 'pu42_antimatter_titan' && !opts.isDirectSimple && dmg >= 250) {
    dmg *= 0.35;
  }
  if (
    z.id !== 'spring_imperial_drummer' &&
    sim.zombies.some(
      (a) =>
        !a.isDead &&
        a.id === 'spring_imperial_drummer' &&
        Math.abs(a.row - z.row) <= 1 &&
        Math.abs(a.x - z.x) <= 1.6 * CELL_W,
    )
  ) {
    dmg *= 0.75;
  }
  // Soaked zombies take +20% damage from electric and ice attacks
  if ((opts.isElectric || opts.isIce) && z.soakedTimer > 0) {
    dmg *= 1.2;
  }
  if (opts.isIce && z.id === 'holiday_snowman') {
    dmg *= 0.35;
    z.hp = Math.min(z.maxHp, z.hp + 20);
  }
  if (opts.isElectric && (z.id === 'crystalline_zombie' || z.id === 'secret_crystal_explorer')) {
    dmg *= 0.5;
  }

  if (opts.isCloverBonus) {
    (z as ZombieInstance & { _cloverBonus?: boolean })._cloverBonus = true;
  }
  if (opts.isBelladonnaPoison) {
    (z as ZombieInstance & { _belladonnaTagged?: boolean })._belladonnaTagged = true;
  }

  // Tesla Coil absorbs pure electrical hits
  if (opts.isElectric && z.id === 'tesla_coil_zombie') {
    z.boxerHitCount += 1;
    if (z.boxerHitCount % 3 === 0) {
      const py = gridToPixel(z.row, 0).y;
      const nearby = findNearestPlantToX(sim, z.row, z.x, 180);
      if (nearby) {
        nearby.stunTimer = Math.max(nearby.stunTimer, 2.0);
        sim.lightningArcs.push({
          points: [
            { x: z.x, y: py - 20 },
            { x: gridToPixel(nearby.row, nearby.col).x, y: py - 15 },
          ],
          color: '#38bdf8',
          life: 0.35,
          maxLife: 0.35,
        });
      }
    }
    return 0;
  }

  // Sulfur Shroom detonation combo
  if (z.sulfurTimer > 0 && (opts.isElectric || opts.isFire)) {
    z.sulfurTimer = 0;
    const zy = gridToPixel(z.row, 0).y;
    sim.fumeClouds.push({
      kind: 'explosion',
      x: z.x,
      y: zy,
      radius: 110,
      life: 0.4,
      maxLife: 0.4,
    });
    soundEngine.playExplosion();
    for (const other of sim.zombies) {
      if (!other.isDead && Math.abs(other.row - z.row) <= 1 && Math.abs(other.x - z.x) <= 115) {
        damageZombie(sim, other, 140, { ignoreArmor: true, skipLinked: true });
      }
    }
  }

  // Burn off newspaper/ice/scales with fire (NEVER cancels Sap resin slow!)
  if (opts.isFire) {
    z.freezeTimer = 0;
    z.isFrozenIceBlock = false;
    z.cryoExposureTimer = 0;
    z.frostHits = 0;
    z.slowTimer = 0;
    if ((z.id === 'newspaper' || z.id === 'sunday_veteran_zombie' || z.id === 'modern_paper_boy') && z.shieldHp > 0) {
      z.shieldHp = 0;
      z.enraged = true;
      z.baseSpeed = z.id === 'sunday_veteran_zombie' ? 58 : 48;
      z.eatDps = z.id === 'sunday_veteran_zombie' ? 220 : 200;
    }
  }

  if (opts.isFire && wsZombie && wsZombie.immunities.fireResistPct > 0) {
    dmg *= Math.max(0.1, 1 - wsZombie.immunities.fireResistPct / 100);
  }
  if (opts.isDirectSimple && wsZombie?.immunities.frontalShield && !opts.ignoreShield && z.shieldHp > 0) {
    dmg *= 0.8;
  }

  z.hitFlashTimer = 0.12;
  const beforeHpTotal = z.hp + z.armorHp + z.shieldHp;
  const zyPos = simGridToPixel(sim, z.row, 0).y;

  // Apply shield -> armor -> hp
  let rem = dmg;
  if (!opts.ignoreShield && z.shieldHp > 0) {
    const abs = Math.min(z.shieldHp, rem);
    z.shieldHp -= abs;
    rem -= abs;
    if (z.shieldHp <= 0) {
      sim.brokenArmors.push({
        x: z.x - 10,
        y: zyPos - 26,
        vx: 70 + Math.random() * 50,
        vy: -170 - Math.random() * 60,
        rot: 0,
        vrot: (Math.random() < 0.5 ? -1 : 1) * 7,
        kind: z.armorType ?? 'shield',
        life: 0.95,
      });
      if (z.id === 'newspaper' || z.id === 'sunday_veteran_zombie' || z.id === 'modern_paper_boy') {
        z.enraged = true;
        z.baseSpeed = z.id === 'sunday_veteran_zombie' ? 58 : 48;
        z.eatDps = z.id === 'sunday_veteran_zombie' ? 220 : 200;
      }
    }
  }
  if (!opts.ignoreArmor && rem > 0 && z.armorHp > 0) {
    const abs = Math.min(z.armorHp, rem);
    z.armorHp -= abs;
    rem -= abs;
    if (z.armorHp <= 0) {
      sim.brokenArmors.push({
        x: z.x,
        y: zyPos - 44,
        vx: 65 + Math.random() * 60,
        vy: -195 - Math.random() * 60,
        rot: 0,
        vrot: (Math.random() < 0.5 ? -1 : 1) * 9,
        kind: z.armorType ?? 'generic',
        life: 0.95,
      });
      if (z.id === 'egypt_sarcophagus_pharaoh') {
        z.enraged = true;
        z.baseSpeed = 30;
      }
      if (z.id === 'halloween_headless_rider') {
        z.headlessFrenzy = true;
        z.baseSpeed = 42;
      }
      if (z.id === 'beekeeper_zombie' && !z.releasedSubUnits) {
        z.releasedSubUnits = true;
        for (let i = 0; i < 4; i++) {
          spawnZombie(sim, 'zombie_wasp', z.row, z.x + (i - 1.5) * 18);
        }
      }
      if (z.id === 'pirate_barrel_zombie' && !z.releasedSubUnits) {
        z.releasedSubUnits = true;
        spawnZombie(sim, 'imp_themed', z.row, z.x - 16);
        spawnZombie(sim, 'imp_themed', z.row, z.x + 16);
      }
      // Recycler zombie in lane picks up fallen armor
      const rec = sim.zombies.find(
        (other) => !other.isDead && other.id === 'recycler_zombie' && other.row === z.row && other.uid !== z.uid,
      );
      if (rec && rec.armorHp < 600) {
        rec.armorHp = Math.min(600, rec.armorHp + 150);
        rec.baseSpeed = Math.min(28, rec.baseSpeed * 1.15);
      }
    }
  }

  if (rem > 0) {
    z.hp -= rem;
  }

  const dealt = Math.max(0, beforeHpTotal - Math.max(0, z.hp + z.armorHp + z.shieldHp));

  // Illusionist Zombie & Carnival Hat Illusionist create 2 1-HP illusions in adjacent rows on first hit
  if (
    (z.id === 'illusionist_zombie' || z.id === 'carnival_hat_illusionist') &&
    !z.isIllusion &&
    !z.releasedSubUnits &&
    dealt > 0 &&
    z.hp > 0
  ) {
    z.releasedSubUnits = true;
    const rows = [Math.max(0, z.row - 1), Math.min(ROWS - 1, z.row + 1)];
    for (const rr of rows) {
      const clone = spawnZombie(sim, z.id, rr, z.x + 12);
      clone.hp = 1;
      clone.maxHp = 1;
      clone.armorHp = 0;
      clone.maxArmorHp = 0;
      clone.shieldHp = 0;
      clone.isIllusion = true;
      clone.releasedSubUnits = true;
    }
    spawnParticles(sim, z.x, zyPos - 18, '#c084fc', 10, 80);
  }

  // Pirate Powder Gunner detonates barrel on first impact
  if (z.id === 'pirate_powder_gunner' && !z.releasedSubUnits && dealt > 0) {
    z.releasedSubUnits = true;
    sim.fumeClouds.push({ kind: 'explosion', x: z.x, y: zyPos, radius: 110, life: 0.4, maxLife: 0.4 });
    soundEngine.playExplosion();
    for (let rr = Math.max(0, z.row - 1); rr <= Math.min(ROWS - 1, z.row + 1); rr++) {
      for (let cc = 0; cc < COLS; cc++) {
        if (Math.abs(gridToPixel(rr, cc).x - z.x) <= 1.25 * CELL_W) {
          damagePlant(sim, rr, cc, 180);
        }
      }
    }
  }

  // Anniv Balloon Twister pops balloons and drops to ground
  if (z.id === 'anniv_balloon_twister' && z.flyingHeight && dealt > 0) {
    z.flyingHeight = false;
    spawnParticles(sim, z.x, zyPos - 30, '#f472b6', 8, 70);
  }

  // Fairy Mischief Imp / Workshop lane_switch_on_hit shifts lane on hit
  if (
    (z.id === 'fairy_mischief_imp' || wsZombie?.mobility === 'lane_switch_on_hit') &&
    dealt > 0 &&
    z.hp > 0 &&
    z.silencedTimer <= 0
  ) {
    const { rows } = getSimGridMetrics(sim);
    z.row = z.row === 0 ? 1 : z.row === rows - 1 ? rows - 2 : z.row + (Math.random() < 0.5 ? -1 : 1);
  }

  // Quantum Clone splits into neighbor row when dropping below 50% HP
  if (
    z.id === 'pu42_quantum_clone' &&
    !z.releasedSubUnits &&
    z.hp > 0 &&
    z.hp <= z.maxHp * 0.5 &&
    z.silencedTimer <= 0
  ) {
    z.releasedSubUnits = true;
    const altRow = z.row === 0 ? 1 : z.row - 1;
    const clone = spawnZombie(sim, 'pu42_quantum_clone', altRow, z.x);
    clone.hp = Math.round(z.maxHp * 0.5);
    clone.maxHp = Math.round(z.maxHp * 0.5);
    clone.releasedSubUnits = true;
    spawnParticles(sim, z.x, zyPos - 18, '#38bdf8', 10, 80);
  }

  // Sun Bean infection: +15 sun dropped per 20 HP damage taken
  if (z.sunInfected && dealt > 0) {
    z.sunDamageAccum = (z.sunDamageAccum ?? 0) + dealt;
    while (z.sunDamageAccum >= 20) {
      z.sunDamageAccum -= 20;
      sim.suns.push({
        uid: allocUid(sim),
        x: z.x + (Math.random() - 0.5) * 26,
        y: zyPos - 14,
        targetY: zyPos + 14,
        amount: 15,
        lifetime: 0,
        maxLifetime: 10,
        fromSky: false,
        collected: false,
        collectProgress: 0,
      });
    }
  }

  // Smoke Ninja blinks 1.5 cells forward in smoke on first hit
  if (z.id === 'smoke_ninja_zombie' && !z.releasedSubUnits && dealt > 0 && z.hp > 0) {
    z.releasedSubUnits = true;
    z.x = Math.max(GRID_ORIGIN_X + 20, z.x - 1.5 * CELL_W);
    spawnParticles(sim, z.x, zyPos - 18, '#94a3b8', 10, 75);
  }

  // Inverse Zombie shifts row on strong hit (> 80)
  if (z.id === 'inverse_zombie' && dealt > 80 && z.hp > 0 && z.silencedTimer <= 0) {
    z.row = z.row === 0 ? 1 : z.row === ROWS - 1 ? ROWS - 2 : z.row + (Math.random() < 0.5 ? -1 : 1);
  }

  // Paradox zombie tracks 3s burst
  if (z.id === 'paradox_zombie' && !z.paradoxUsed && z.silencedTimer <= 0) {
    z.recentDamage += dealt;
    z.recentDamageTimer = 3.0;
    if (z.recentDamage > 250 && z.hp > 0) {
      z.paradoxUsed = true;
      z.x = Math.min(CANVAS_W - 25, z.x + 153);
      z.hp = Math.min(z.maxHp, z.hp + z.recentDamage * 0.5);
      addFloatingText(sim, z.x, gridToPixel(z.row, 0).y - 30, 'PARADOJA', '#c084fc');
    }
  }

  // Chicken Wrangler releases 6 chickens on first damage
  if (z.id === 'chicken_wrangler' && !z.releasedSubUnits && dealt > 0) {
    z.releasedSubUnits = true;
    for (let i = 0; i < 6; i++) {
      const r = Math.max(0, Math.min(ROWS - 1, z.row + ((i % 3) - 1)));
      spawnZombie(sim, 'zombie_chicken', r, z.x - 10 + i * 8);
    }
  }

  // Gargantuar PU41 shifts row on >300 critical damage
  if (z.id === 'garg_pu41' && dealt > 300 && z.hp > 0) {
    z.row = z.row === 0 ? 1 : z.row === ROWS - 1 ? ROWS - 2 : z.row + (Math.random() < 0.5 ? -1 : 1);
  }

  // Gargantuar Egypt drops tomb every 33% HP lost
  if (z.id === 'garg_egypt' && z.hp > 0) {
    const threshold = z.boxerHitCount === 0 ? 0.67 : z.boxerHitCount === 1 ? 0.34 : -1;
    if (threshold > 0 && z.hp <= z.maxHp * threshold) {
      z.boxerHitCount += 1;
      const gCell = pixelToGrid(z.x - 45, gridToPixel(z.row, 0).y);
      if (gCell && !sim.grid[gCell.row][gCell.col].hazard) {
        sim.grid[gCell.row][gCell.col].hazard = { kind: 'tomb_obstacle', hp: 400, maxHp: 400, timer: 0 };
      }
    }
  }

  // Gargantuar Imp throw at 50% HP
  if (z.isGargantuar && !z.impThrown && z.hp > 0 && z.hp <= z.maxHp * 0.5) {
    z.impThrown = true;
    if (z.id === 'garg_heian') {
      z.poisonStacks = 0;
      z.poisonTimer = 0;
    }
    if (z.id === 'garg_moon') {
      z.x = Math.max(GRID_ORIGIN_X + 40, z.x - 153);
    }
    if (z.id === 'garg_modern') {
      const altRow = (z.row + 2) % ROWS;
      spawnZombie(sim, 'conehead', altRow, gridToPixel(altRow, 6).x);
    }
    if (z.id === 'garg_halloween_fan') {
      spawnZombie(sim, 'chameleon_zombie', Math.max(0, z.row - 1), z.x - 40);
      spawnZombie(sim, 'chameleon_zombie', Math.min(ROWS - 1, z.row + 1), z.x - 40);
    }
    if (z.id === 'garg_anniversary') {
      for (const ally of sim.zombies) {
        if (!ally.isDead && Math.abs(ally.x - z.x) <= 220) {
          ally.shieldHp = Math.max(ally.shieldHp, 250);
          ally.maxShieldHp = Math.max(ally.maxShieldHp, 250);
        }
      }
    }
    const launchAirborneImp = (targetRow: number, targetCol: number) => {
      const imp = spawnZombie(sim, 'imp_themed', targetRow, z.x - 12);
      const destX = Math.min(z.x - 40, gridToPixel(targetRow, targetCol).x);
      if (z.x > destX + 35) {
        imp.airborneDuration = 0.95;
        imp.airborneTimer = 0.95;
        imp.airborneStartX = z.x - 12;
        imp.airborneTargetX = destX;
      }
      return imp;
    };
    if (z.id === 'garg_carnival') {
      sim.projectiles.push({
        uid: allocUid(sim),
        kind: 'barrel',
        fromZombie: true,
        row: z.row,
        x: z.x - 20,
        y: gridToPixel(z.row, 0).y,
        vx: -180,
        vy: 0,
        damage: 400,
        piercing: false,
        pierceLeft: 1,
        appliesPoison: false,
        aoeRadius: 0,
        maxX: z.x - 3 * CELL_W,
        hitUids: [],
      });
    } else if (z.id === 'garg_playpark') {
      z.impThrowPauseTimer = 0.6;
      launchAirborneImp(z.row, 2);
      launchAirborneImp(Math.min(ROWS - 1, z.row + 1), 3);
    } else if (z.id === 'garg_circus' || z.id === 'garg_pirate') {
      z.impThrowPauseTimer = 0.6;
      launchAirborneImp(z.row, 2);
    } else if (!z.isZomboss) {
      z.impThrowPauseTimer = 0.6;
      launchAirborneImp(z.row, z.uid % 2 === 0 ? 2 : 3);
    }
  }

  // Dodder link 50% shared damage across linked zombies
  if (!opts.skipLinked && z.linkedGroupId > 0 && dealt > 0) {
    const share = sim.globalHasteTimer > 0 ? 0.65 : 0.5;
    for (const other of sim.zombies) {
      if (!other.isDead && other.uid !== z.uid && other.linkedGroupId === z.linkedGroupId) {
        damageZombie(sim, other, dealt * share, { ignoreArmor: true, ignoreShield: true, skipLinked: true });
      }
    }
  }

  if (z.hp <= 0) {
    if (!z.deathKind) {
      z.deathKind = opts.isFire ? 'ash' : opts.isIce || z.isFrozenIceBlock || z.freezeTimer > 0 ? 'ice' : 'normal';
    }
    handleZombieZeroHp(sim, z);
  }
  return dealt;
}

function handleZombieZeroHp(sim: GameSimulationState, z: ZombieInstance): void {
  if (z.isDead) return;
  // PU41 Paradox Walker revives 1 time 3 cells behind with 50% HP
  if (z.id === 'pu41_paradox_walker' && !z.revivedOnce && z.silencedTimer <= 0) {
    z.revivedOnce = true;
    z.hp = Math.round(z.maxHp * 0.5);
    z.x = Math.min(CANVAS_W - 25, z.x + 3 * CELL_W);
    addFloatingText(sim, z.x, gridToPixel(z.row, 0).y - 30, '¡Paradoja!', '#a855f7');
    return;
  }
  // Puppeteer zombie keeps up to 2 zombies ahead alive for 4.0s
  if (z.puppeteerGraceTimer <= 0 && z.id !== 'puppeteer_zombie') {
    const pup = sim.zombies.find(
      (p) => !p.isDead && p.id === 'puppeteer_zombie' && p.row === z.row && p.x > z.x,
    );
    if (pup) {
      z.hp = 1;
      z.puppeteerGraceTimer = 4.0;
      return;
    }
  }

  z.isDead = true;
  z.dyingTimer = 0.45;
  sim.zombiesKilled += 1;
  sim.score += z.isZomboss ? 1500 : z.isGargantuar ? 500 : 100;

  const zy = simGridToPixel(sim, z.row, 0).y;
  if (z.customDeathAnim === 'confetti') {
    const cols = ['#f43f5e', '#facc15', '#38bdf8', '#4ade80', '#a855f7'];
    for (const cCol of cols) spawnParticles(sim, z.x, zy - 12, cCol, 4, 150);
  } else if (z.customDeathAnim === 'ash') {
    spawnParticles(sim, z.x, zy - 10, '#475569', 14, 90);
    spawnParticles(sim, z.x, zy - 14, '#f97316', 5, 110);
  } else if (z.customDeathAnim === 'smoke') {
    spawnParticles(sim, z.x, zy - 10, '#cbd5e1', 16, 85);
  } else {
    spawnParticles(sim, z.x, zy, '#a3e635', 8, 80);
  }
  if (z.customVoiceSound && z.customVoiceSound !== 'silent') {
    soundEngine.playZombieVoice(z.customVoiceSound, 'death');
  }

  if (z.customWorkshopId) {
    const wsZ = getWorkshopZombie(z.customWorkshopId);
    if (wsZ?.support === 'split_or_bomb_on_death' && !z.releasedSubUnits) {
      z.releasedSubUnits = true;
      sim.fumeClouds.push({ kind: 'explosion', x: z.x, y: zy, radius: 115, life: 0.4, maxLife: 0.4 });
      soundEngine.playExplosion();
      const { rows } = getSimGridMetrics(sim);
      for (let rr = Math.max(0, z.row - 1); rr <= Math.min(rows - 1, z.row + 1); rr++) {
        for (let cc = 0; cc < COLS; cc++) {
          if (Math.abs(simGridToPixel(sim, rr, cc).x - z.x) <= 1.2 * CELL_W) {
            damagePlant(sim, rr, cc, 160);
          }
        }
      }
    }
    if (wsZ && wsZ.coinReward > 0) {
      spawnCoinOrb(sim, z.x, zy, wsZ.coinReward >= 25 ? 'gold' : 'silver');
      if (sim.coins.length > 0) {
        sim.coins[sim.coins.length - 1].amount = wsZ.coinReward;
      }
    }
  }

  if (z.sunSuperInfected) {
    for (let k = 0; k < 3; k++) {
      sim.suns.push({
        uid: allocUid(sim),
        x: z.x + (k - 1) * 22,
        y: zy - 16,
        targetY: zy + 16,
        amount: 75,
        lifetime: 0,
        maxLifetime: 10,
        fromSky: false,
        collected: false,
        collectProgress: 0,
      });
    }
    addFloatingText(sim, z.x, zy - 34, '+225 ☀ Frijol Solar', '#fde047', 1.4);
  }

  const cloverBoosted = Boolean((z as ZombieInstance & { _cloverBonus?: boolean })._cloverBonus);
  const cloverCoinMult = cloverBoosted ? 1.1 : 1.0;

  // 100% F2P Coin Drops: World Boss 100% (+100 = 4x25 gold), Heavyweights 50% Gold (+25), Normal/Special 6% Silver (+10)
  const isWorldBossDrop =
    z.isZomboss ||
    (sim.mode === 'campaign' &&
      sim.levelNum === 10 &&
      !sim.hasZomboss &&
      z.isGargantuar &&
      !sim.bossCoinsDropped);
  if (isWorldBossDrop) {
    sim.bossCoinsDropped = true;
    for (let k = 0; k < 4; k++) {
      spawnCoinOrb(sim, z.x + (k - 1.5) * 16, zy, 'gold');
    }
  } else if (
    !z.customWorkshopId &&
    (z.isGargantuar ||
      z.id === 'boxer_zombie' ||
      z.id === 'cyber_titan_zombie' ||
      z.id === 'scrap_gargantuar')
  ) {
    if (Math.random() < 0.5) {
      spawnCoinOrb(sim, z.x, zy, 'gold');
      if (cloverBoosted && sim.coins.length > 0) {
        sim.coins[sim.coins.length - 1].amount = Math.round(sim.coins[sim.coins.length - 1].amount * cloverCoinMult);
      }
    }
  } else if (
    !z.customWorkshopId &&
    !z.isIllusion &&
    z.id !== 'zombie_chicken' &&
    z.id !== 'zombie_wasp' &&
    z.id !== 'zombie_falcon' &&
    z.id !== 'mini_symbiont' &&
    z.id !== 'mini_golem' &&
    z.id !== 'imp_themed' &&
    Math.random() < (cloverBoosted ? 0.08 : 0.06)
  ) {
    spawnCoinOrb(sim, z.x, zy, 'silver');
    if (cloverBoosted && sim.coins.length > 0) {
      sim.coins[sim.coins.length - 1].amount = Math.round(sim.coins[sim.coins.length - 1].amount * cloverCoinMult);
    }
  }

  // Toxic Belladonna spreads poison stacks on death to up to 2 nearby zombies
  if (z.poisonStacks > 0 && ((z as ZombieInstance & { _belladonnaTagged?: boolean })._belladonnaTagged || z.poisonTimer > 4.0)) {
    const nearby = sim.zombies
      .filter((o) => !o.isDead && o.uid !== z.uid && Math.hypot(o.x - z.x, gridToPixel(o.row, 0).y - zy) <= 1.85 * CELL_W)
      .sort((a, b) => Math.abs(a.x - z.x) - Math.abs(b.x - z.x))
      .slice(0, 2);
    for (const o of nearby) {
      o.poisonStacks = Math.min(4, Math.max(o.poisonStacks, z.poisonStacks));
      o.poisonTimer = Math.max(o.poisonTimer, 6.0);
      (o as ZombieInstance & { _belladonnaTagged?: boolean })._belladonnaTagged = true;
    }
  }

  // Night Dahlia harvest bounty in 3x3 (max 4 kills per wave/cycle) + Killer Sunflower +25 sun drop on nearby kill
  let dahliaRewarded = false;
  for (let rr = Math.max(0, z.row - 1); rr <= Math.min(ROWS - 1, z.row + 1); rr++) {
    for (let cc = 0; cc < COLS; cc++) {
      const nb = sim.grid[rr][cc].inner;
      if (!nb) continue;
      const npx = gridToPixel(rr, cc);
      if (Math.abs(npx.x - z.x) > 1.6 * CELL_W) continue;
      if (!dahliaRewarded && nb.id === 'night_dahlia' && (nb.waveKillsEarned ?? 0) < 4) {
        nb.waveKillsEarned = (nb.waveKillsEarned ?? 0) + 1;
        dahliaRewarded = true;
        let moonLinked = sim.timeOfDay === 'night';
        if (!moonLinked) {
          for (let mr = Math.max(0, rr - 1); mr <= Math.min(ROWS - 1, rr + 1); mr++) {
            for (let mc = Math.max(0, cc - 1); mc <= Math.min(COLS - 1, cc + 1); mc++) {
              if (sim.grid[mr][mc].inner?.id === 'moonflower') moonLinked = true;
            }
          }
        }
        const amt = Math.round((moonLinked ? 25 : 6) * cloverCoinMult);
        if (!sim.infiniteSun) {
          sim.suns.push({
            uid: allocUid(sim),
            x: npx.x,
            y: npx.y - 16,
            targetY: npx.y + 14,
            amount: amt,
            lifetime: 0,
            maxLifetime: 10,
            fromSky: false,
            collected: false,
            collectProgress: 0,
          });
        }
      }
      if (nb.id === 'killer_sunflower') {
        const amt = Math.round(25 * cloverCoinMult);
        if (!sim.infiniteSun) {
          sim.suns.push({
            uid: allocUid(sim),
            x: z.x,
            y: zy - 14,
            targetY: zy + 14,
            amount: amt,
            lifetime: 0,
            maxLifetime: 10,
            fromSky: false,
            collected: false,
            collectProgress: 0,
          });
        }
      }
    }
  }

  if (cloverBoosted && !sim.infiniteSun && !dahliaRewarded) {
    sim.sun += 5;
  }

  if (z.dropsPlantFood && sim.plantFood < MAX_PLANT_FOOD) {
    sim.plantFood = Math.min(MAX_PLANT_FOOD, sim.plantFood + 1);
    addFloatingText(sim, z.x, zy - 26, '+1 Nutriente!', '#4ade80', 1.4);
  }

  // Sticky Dew dissolves enemy for +25 sun
  const cellCoord = pixelToGrid(z.x, zy);
  if (cellCoord) {
    const cell = sim.grid[cellCoord.row][cellCoord.col];
    if (cell.hazard?.kind === 'sticky_dew' && !sim.infiniteSun) {
      sim.suns.push({
        uid: allocUid(sim),
        x: z.x,
        y: zy - 12,
        targetY: zy + 10,
        amount: 25,
        lifetime: 0,
        maxLifetime: 9,
        fromSky: false,
        collected: false,
        collectProgress: 0,
      });
    }
  }

  // Luminous Mycelium heals +80 HP to nearby plants on kill
  for (let r = Math.max(0, z.row - 1); r <= Math.min(ROWS - 1, z.row + 1); r++) {
    for (let c = 0; c < COLS; c++) {
      const m = sim.grid[r][c].inner;
      if (m && m.id === 'luminous_mycelium') {
        const px = gridToPixel(r, c);
        if (Math.abs(px.x - z.x) <= CELL_W * 1.6) {
          healCellAndNeighbors(sim, r, c, 80);
        }
      }
    }
  }

  if (z.id === 'beekeeper_zombie' && !z.releasedSubUnits) {
    z.releasedSubUnits = true;
    for (let i = 0; i < 4; i++) {
      spawnZombie(sim, 'zombie_wasp', z.row, z.x + (i - 1.5) * 16);
    }
  }

  if (z.id === 'symbiont_zombie' && !z.releasedSubUnits) {
    z.releasedSubUnits = true;
    spawnZombie(sim, 'mini_symbiont', Math.max(0, z.row - 1), z.x);
    spawnZombie(sim, 'mini_symbiont', Math.min(ROWS - 1, z.row + 1), z.x);
  }

  if (z.id === 'sand_golem_zombie' && !z.releasedSubUnits) {
    z.releasedSubUnits = true;
    spawnZombie(sim, 'mini_golem', z.row, z.x - 18);
    spawnZombie(sim, 'mini_golem', z.row, z.x + 18);
  }

  if (z.id === 'dynamite_sapper' && z.freezeTimer <= 0 && z.slowTimer <= 0 && z.soakedTimer <= 0 && z.silencedTimer <= 0) {
    sim.fumeClouds.push({ kind: 'explosion', x: z.x, y: zy, radius: 145, life: 0.45, maxLife: 0.45 });
    soundEngine.playExplosion();
    for (let r = Math.max(0, z.row - 1); r <= Math.min(ROWS - 1, z.row + 1); r++) {
      for (let c = 0; c < COLS; c++) {
        if (Math.abs(gridToPixel(r, c).x - z.x) <= 1.55 * CELL_W) {
          damagePlant(sim, r, c, 900);
        }
      }
    }
  }

  if (z.id === 'frost_alchemist' && z.silencedTimer <= 0) {
    for (let r = Math.max(0, z.row - 1); r <= Math.min(ROWS - 1, z.row + 1); r++) {
      for (let c = 0; c < COLS; c++) {
        const pl = getPlantAt(sim, r, c);
        if (
          pl &&
          pl.id !== 'snapdragon' &&
          pl.id !== 'torchwood' &&
          pl.id !== 'lava_lichen' &&
          pl.id !== 'flamethrower_chili' &&
          pl.id !== 'ember_poppy' &&
          Math.abs(gridToPixel(r, c).x - z.x) <= 1.45 * CELL_W
        ) {
          pl.chillTimer = Math.max(pl.chillTimer, 3.0);
          pl.stunTimer = Math.max(pl.stunTimer, 1.5);
        }
      }
    }
    if (cellCoord && !sim.grid[cellCoord.row][cellCoord.col].hazard) {
      sim.grid[cellCoord.row][cellCoord.col].hazard = { kind: 'ice_trail', hp: 999, maxHp: 999, timer: 10.0 };
    }
  }

  if (z.id === 'spore_alchemist') {
    sim.fumeClouds.push({
      kind: 'spore_toxic',
      x: z.x,
      y: zy,
      radius: 110,
      life: 5.0,
      maxLife: 5.0,
      damagePerSec: 18,
    });
  }

  if (z.id === 'garg_holiday') {
    for (let i = 0; i < 2; i++) {
      sim.suns.push({
        uid: allocUid(sim),
        x: z.x + (i === 0 ? -24 : 24),
        y: zy - 15,
        targetY: zy + 15,
        amount: 50,
        lifetime: 0,
        maxLifetime: 10,
        fromSky: false,
        collected: false,
        collectProgress: 0,
      });
    }
  }

  if (z.id === 'garg_lost' && cellCoord) {
    sim.grid[cellCoord.row][cellCoord.col].hasBoostTile = true;
  }

  // World Special death effects
  if (z.id === 'sculptor_zombie' && cellCoord && !sim.grid[cellCoord.row][cellCoord.col].hazard) {
    sim.grid[cellCoord.row][cellCoord.col].hazard = { kind: 'tomb_obstacle', hp: 450, maxHp: 450, timer: 0 };
  }
  if (z.id === 'spore_goblin_zombie') {
    for (const ally of sim.zombies) {
      if (!ally.isDead && Math.abs(ally.row - z.row) <= 1 && Math.abs(ally.x - z.x) <= 120) {
        ally.hp = Math.min(ally.maxHp, ally.hp + 150);
      }
    }
  }
  if (z.id === 'gift_goblin_zombie' && cellCoord) {
    if (getPlantAt(sim, cellCoord.row, cellCoord.col)) {
      damagePlant(sim, cellCoord.row, cellCoord.col, 200);
    } else if (!sim.infiniteSun) {
      sim.suns.push({
        uid: allocUid(sim),
        x: z.x,
        y: zy - 12,
        targetY: zy + 10,
        amount: 25,
        lifetime: 0,
        maxLifetime: 9,
        fromSky: false,
        collected: false,
        collectProgress: 0,
      });
    }
  }
  if (z.id === 'express_courier_zombie' && cellCoord && getPlantAt(sim, cellCoord.row, cellCoord.col)) {
    damagePlant(sim, cellCoord.row, cellCoord.col, 250);
    spawnParticles(sim, z.x, zy, '#f97316', 12, 120);
  }

  // New World Zombie Death Effects
  if (z.id === 'modern_briefcase_exec') {
    spawnCoinOrb(sim, z.x - 14, zy, 'silver');
    spawnCoinOrb(sim, z.x + 14, zy, 'gold');
  }
  if (z.id === 'steam_boiler_automaton') {
    sim.fumeClouds.push({ kind: 'steam', x: z.x, y: zy, radius: 120, life: 0.8, maxLife: 0.8 });
    for (let r = Math.max(0, z.row - 1); r <= Math.min(ROWS - 1, z.row + 1); r++) {
      for (let c = 0; c < COLS; c++) {
        if (Math.abs(gridToPixel(r, c).x - z.x) <= 1.3 * CELL_W) {
          damagePlant(sim, r, c, 150);
        }
      }
    }
  }
  if ((z.id === 'secret_quartz_sentinel' || z.id === 'desert_sandstone_colossus') && !z.releasedSubUnits) {
    z.releasedSubUnits = true;
    spawnZombie(sim, 'mini_golem', z.row, z.x - 16);
    spawnZombie(sim, 'mini_golem', z.row, z.x + 16);
  }
  if (z.id === 'holiday_gift_elf' && !z.releasedSubUnits) {
    z.releasedSubUnits = true;
    const pool: EnemyId[] = ['basic', 'conehead', 'runner'];
    spawnZombie(sim, pool[z.uid % pool.length], z.row, z.x);
  }
  if (z.id === 'anniv_giant_cake' && !z.releasedSubUnits) {
    z.releasedSubUnits = true;
    for (let k = -1; k <= 1; k++) {
      spawnZombie(sim, 'imp_themed', Math.max(0, Math.min(ROWS - 1, z.row + k)), z.x + k * 14);
    }
  }
}

function healCellAndNeighbors(sim: GameSimulationState, row: number, col: number, amount: number): void {
  for (let r = Math.max(0, row - 1); r <= Math.min(ROWS - 1, row + 1); r++) {
    for (let c = Math.max(0, col - 1); c <= Math.min(COLS - 1, col + 1); c++) {
      const cell = sim.grid[r][c];
      if (cell.inner) cell.inner.hp = Math.min(cell.inner.maxHp, cell.inner.hp + amount);
      if (cell.outer) cell.outer.hp = Math.min(cell.outer.maxHp, cell.outer.hp + amount);
      if (cell.waterPlatform) cell.waterPlatform.hp = Math.min(cell.waterPlatform.maxHp, cell.waterPlatform.hp + amount);
    }
  }
}

function findNearestPlantToX(sim: GameSimulationState, row: number, x: number, maxDist: number): PlantInstance | null {
  let best: PlantInstance | null = null;
  let bestDist = maxDist;
  for (let c = 0; c < COLS; c++) {
    const p = getPlantAt(sim, row, c);
    if (!p) continue;
    const dist = Math.abs(gridToPixel(row, c).x - x);
    if (dist <= bestDist) {
      bestDist = dist;
      best = p;
    }
  }
  return best;
}

export function applyGlacierFrostTiles(sim: GameSimulationState, p: PlantInstance): void {
  for (let c = p.col + 1; c < COLS; c++) {
    const ahead = sim.grid[p.row]?.[c];
    if (!ahead) continue;
    if (!ahead.hazard || ahead.hazard.kind === 'ice_trail' || ahead.hazard.kind === 'frost_floor') {
      ahead.hazard = { kind: 'frost_floor', hp: 999, maxHp: 999, timer: 2.0, sourceUid: p.uid };
    }
  }
}

function releaseGlacierFrostMelt(sim: GameSimulationState, glacierUid: number, row: number): void {
  for (let c = 0; c < COLS; c++) {
    const hz = sim.grid[row]?.[c]?.hazard;
    if (hz && hz.kind === 'frost_floor' && hz.sourceUid === glacierUid) {
      hz.timer = 2.0;
      hz.sourceUid = undefined;
    }
  }
}

export function damagePlant(
  sim: GameSimulationState,
  row: number,
  col: number,
  amount: number,
  options: { ignorePassiveMitigation?: boolean; isGargSmash?: boolean } = {},
): void {
  const cell = sim.grid[row]?.[col];
  if (!cell) return;
  const target = cell.outer ?? cell.inner ?? getPenKaAt(sim, row, col) ?? cell.waterPlatform ?? null;
  if (!target) return;

  // Mist Moss 30% evasion in 3x3
  for (let mr = Math.max(0, row - 1); mr <= Math.min(ROWS - 1, row + 1); mr++) {
    for (let mc = Math.max(0, col - 1); mc <= Math.min(COLS - 1, col + 1); mc++) {
      if (sim.grid[mr][mc].inner?.id === 'mist_moss') {
        if (Math.random() < 0.3) return;
        mr = ROWS;
        break;
      }
    }
  }

  // Bulwark Baobab or Workshop neighbor damage reduction aura reduces damage
  let dmg = amount;
  if (!options.ignorePassiveMitigation && col + 1 < COLS) {
    const front = sim.grid[row][col + 1].inner;
    if (front && front.id === 'bulwark_baobab') {
      dmg *= 0.75;
    }
  }
  if (!options.ignorePassiveMitigation) {
    const { rows } = getSimGridMetrics(sim);
    let maxWsReduc = 0;
    for (let rr = Math.max(0, row - 1); rr <= Math.min(rows - 1, row + 1); rr++) {
      for (let cc = Math.max(0, col - 1); cc <= Math.min(COLS - 1, col + 1); cc++) {
        const nb = sim.grid[rr]?.[cc]?.inner;
        if (nb && isWorkshopPlantId(nb.id)) {
          const wsNb = getWorkshopPlant(nb.id);
          if (wsNb && wsNb.economy.neighborDmgReductionPct > maxWsReduc) {
            maxWsReduc = wsNb.economy.neighborDmgReductionPct;
          }
        }
      }
    }
    if (maxWsReduc > 0) {
      dmg *= Math.max(0.25, 1 - maxWsReduc / 100);
    }
  }

  // Prickly Pear Nopal caps single Gargantuar smash at 700; Bulwark Baobab resists instant-crush one-shots
  if (target.id === 'prickly_pear_nopal' && options.isGargSmash) {
    dmg = Math.min(700, dmg);
  }
  if (target.id === 'bulwark_baobab' && !options.isGargSmash && dmg >= 5000) {
    dmg = 600;
  }

  // Scanner Drone marks nearby plants for +20% damage taken
  const tPx = gridToPixel(row, col);
  if (
    sim.zombies.some(
      (z) =>
        !z.isDead &&
        z.id === 'scanner_drone_zombie' &&
        z.silencedTimer <= 0 &&
        Math.abs(z.row - row) <= 1 &&
        Math.abs(z.x - tPx.x) <= 2.1 * CELL_W,
    )
  ) {
    dmg *= 1.2;
  }

  // Obsidian Fig kinetic charge absorption in 3x3
  addObsidianChargesIn3x3(sim, row, col, 1, false);

  // Crystal Sunflower drops +10 sun every ~90 HP damage absorbed (approx. 2 bites, up to 3 drops)
  if (target.id === 'crystal_sunflower' && !sim.infiniteSun && (target.crystalDropTotal ?? 0) < 3 && dmg > 0) {
    target.lostDamageBucket = (target.lostDamageBucket ?? 0) + dmg;
    while (target.lostDamageBucket >= 90 && (target.crystalDropTotal ?? 0) < 3) {
      target.lostDamageBucket -= 90;
      target.crystalDropTotal = (target.crystalDropTotal ?? 0) + 1;
      sim.suns.push({
        uid: allocUid(sim),
        x: tPx.x + (Math.random() - 0.5) * 18,
        y: tPx.y - 16,
        targetY: tPx.y + 14,
        amount: 10,
        lifetime: 0,
        maxLifetime: 9,
        fromSky: false,
        collected: false,
        collectProgress: 0,
      });
    }
  }

  // Cotton Plant padded shield absorbs first (halves Gargantuar smash while active)
  if (target.cottonShieldHp && target.cottonShieldHp > 0) {
    const effective = options.isGargSmash ? dmg * 0.5 : dmg;
    const absorbed = Math.min(target.cottonShieldHp, effective);
    target.cottonShieldHp -= absorbed;
    dmg = Math.max(0, effective - absorbed);
  }

  // Moonflower PF / Pen-Ka / Glacier Shroom / Crystal Sunflower / Baobab shield absorbs damage first
  if (target.shadowShieldHp && target.shadowShieldHp > 0) {
    const absorbed = Math.min(target.shadowShieldHp, dmg);
    target.shadowShieldHp -= absorbed;
    dmg -= absorbed;
  }

  target.hp -= dmg;
  target.lastDamagedAt = sim.battleTime;
  target.hitFlashTimer = 0.1;

  // Symbiotic Orchid shares health pool feel (gentle drain)
  if (target === cell.outer && target.id === 'symbiotic_orchid' && cell.inner && target.hp <= 0) {
    cell.outer = null;
  }

  // Hollowthorn Acacia counterattack every 400 HP lost
  if (target.id === 'hollowthorn_acacia') {
    const totalLost = target.maxHp - Math.max(0, target.hp);
    const nextBuckets = Math.floor(totalLost / 400);
    if (nextBuckets > (target.acaciaLostBucket ?? 0)) {
      target.acaciaLostBucket = nextBuckets;
      sim.lianaAnts.push({
        uid: allocUid(sim),
        row,
        x: gridToPixel(row, col).x,
        distanceLeft: 3 * CELL_W,
        damageLeft: 90,
      });
    }
  }

  // Artichoke Guard launches piercing boomerang leaf every 600 HP lost
  if (target.id === 'artichoke_guard') {
    const totalLost = target.maxHp - Math.max(0, target.hp);
    const nextBuckets = Math.floor(totalLost / 600);
    if (nextBuckets > (target.lostDamageBucket ?? 0)) {
      target.lostDamageBucket = nextBuckets;
      const apx = gridToPixel(row, col);
      sim.projectiles.push(
        makeProj(sim, 'artichoke_leaf', row, apx.x + 18, apx.y - 6, 450, 0, 90, {
          piercing: true,
          pierceLeft: 6,
          boomerangOriginX: apx.x,
          boomerangReturning: false,
        }),
      );
    }
  }

  // Prickly Pear Nopal launches explosive tuna every 800 HP lost
  if (target.id === 'prickly_pear_nopal') {
    const totalLost = target.maxHp - Math.max(0, target.hp);
    const nextBuckets = Math.floor(totalLost / 800);
    if (nextBuckets > (target.lostDamageBucket ?? 0)) {
      target.lostDamageBucket = nextBuckets;
      const ppx = gridToPixel(row, col);
      sim.projectiles.push(
        makeProj(sim, 'prickly_tuna', row, ppx.x + 20, ppx.y - 8, 430, 0, 140, {
          aoeRadius: 68,
          splashDamage: 140,
        }),
      );
    }
  }

  // Rose of Jericho rolls forward at <50% HP
  if (target.id === 'rose_of_jericho' && !target.rolling && !target.rootedForward && target.hp < target.maxHp * 0.5) {
    target.rolling = true;
    target.rollX = gridToPixel(row, col).x;
  }

  if (target.hp <= 0) {
    if (target === cell.outer) {
      if (target.id === 'solar_ivy') {
        const px = gridToPixel(row, col);
        for (const z of sim.zombies) {
          if (!z.isDead && z.row === row && Math.abs(z.x - px.x) <= 70) {
            z.stunTimer = Math.max(z.stunTimer, 1.5);
          }
        }
      }
      cell.outer = null;
    } else if (target === cell.waterPlatform) {
      cell.waterPlatform = null;
      sim.plantsLost += 1;
      onPlantDestroyed(sim, target);
    } else {
      sim.grid[target.row][target.col].inner = null;
      sim.plantsLost += 1;
      onPlantDestroyed(sim, target);
    }
  }
}

function onPlantDestroyed(sim: GameSimulationState, p: PlantInstance): void {
  const px = simGridToPixel(sim, p.row, p.col);
  if (p.isProtectedSeed && sim.levelMode === 'save_our_seeds' && sim.mode === 'campaign') {
    sim.phase = 'gameover';
    soundEngine.playDefeat();
    return;
  }
  if (isWorkshopPlantId(p.id)) {
    const ws = getWorkshopPlant(p.id);
    if (ws && ws.economy.deathExplodeDamage > 0) {
      const rad = ws.economy.deathExplodeRadius || 120;
      for (const z of sim.zombies) {
        if (!z.isDead && Math.hypot(z.x - px.x, simGridToPixel(sim, z.row, 0).y - px.y) <= rad) {
          damageZombie(sim, z, ws.economy.deathExplodeDamage, { isFire: true, ignoreShield: true });
        }
      }
      sim.fumeClouds.push({ kind: 'explosion', x: px.x, y: px.y, radius: rad, life: 0.45, maxLife: 0.45 });
      soundEngine.playExplosion();
    }
    return;
  }
  if (p.id === 'glacier_shroom') {
    releaseGlacierFrostMelt(sim, p.uid, p.row);
  } else if (p.id === 'infinut') {
    sim.infinutProjectors.push({
      uid: allocUid(sim),
      row: p.row,
      col: p.col,
      hp: 400,
      maxHp: 400,
      rebuildTimer: 10.0,
      hitFlashTimer: 0,
    });
  } else if (p.id === 'ash_flower' && p.rebirthCount < 2) {
    sim.pendingRebirths.push({
      row: p.row,
      col: p.col,
      timer: 8.0,
      count: p.rebirthCount + 1,
    });
  } else if (p.id === 'sprouting_avocado' && (p.avocadoStage ?? 1) === 1) {
    sim.grid[p.row][p.col].hazard = { kind: 'avocado_pit', hp: 300, maxHp: 300, timer: 6.0 };
  } else if (p.id === 'phoenix_flower') {
    for (const z of sim.zombies) {
      if (!z.isDead && Math.abs(z.row - p.row) <= 1 && Math.abs(z.x - px.x) <= 1.55 * CELL_W) {
        damageZombie(sim, z, 300, { isFire: true, ignoreShield: true });
      }
    }
    sim.fumeClouds.push({ kind: 'fire', x: px.x, y: px.y, radius: 145, life: 0.5, maxLife: 0.5 });
    soundEngine.playExplosion();
    sim.grid[p.row][p.col].hazard = { kind: 'phoenix_seed', hp: 300, maxHp: 300, timer: 8.0 };
  } else if (p.id === 'tangerine') {
    // 3 germination seeds landing on valid free cells with 5.0s timer
    const freeCells: Array<{ r: number; c: number }> = [];
    const { rows } = getSimGridMetrics(sim);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        if (canPlantAt(sim, 'tangerine', r, c)) {
          freeCells.push({ r, c });
        }
      }
    }
    // Prefer adjacent cells first, then random free cells
    freeCells.sort((a, b) => {
      const da = Math.abs(a.r - p.row) + Math.abs(a.c - p.col);
      const db = Math.abs(b.r - p.row) + Math.abs(b.c - p.col);
      return da - db;
    });
    for (let i = 0; i < Math.min(3, freeCells.length); i++) {
      const dest = freeCells[i];
      sim.tangerineSeeds.push({
        uid: allocUid(sim),
        row: dest.r,
        col: dest.c,
        startX: px.x,
        startY: px.y,
        flightTimer: 0.45,
        germinateTimer: 5.0,
      });
    }
  } else if (p.id === 'coral_wall') {
    sim.grid[p.row][p.col].hazard = { kind: 'coral_spikes', hp: 999, maxHp: 999, timer: 8.0 };
  } else if (p.id === 'portal_lotus') {
    if (sim.portals.blue?.row === p.row && sim.portals.blue?.col === p.col) delete sim.portals.blue;
    if (sim.portals.orange?.row === p.row && sim.portals.orange?.col === p.col) delete sim.portals.orange;
  }
}

// ==========================================
// PLANT FOOD & CLICK ABILITIES
// ==========================================
export function fireCobCannon(
  sim: GameSimulationState,
  cannonRow: number,
  cannonCol: number,
  targetRow: number,
  targetCol: number,
): boolean {
  const cell = sim.grid[cannonRow]?.[cannonCol];
  const p = cell?.inner;
  if (!p || p.id !== 'cob_cannon' || (p.cobCooldown ?? 0) > 0) return false;
  p.cobCooldown = 28.0;
  p.attackAnimTimer = 0.45;
  const tx = gridToPixel(
    Math.max(0, Math.min(ROWS - 1, targetRow)),
    Math.max(0, Math.min(COLS - 1, targetCol)),
  );
  for (const z of sim.zombies) {
    if (
      !z.isDead &&
      Math.abs(z.row - targetRow) <= 1 &&
      Math.abs(z.x - tx.x) <= 1.65 * CELL_W
    ) {
      damageZombie(sim, z, 1800, { isFire: true, ignoreShield: true });
    }
  }
  sim.fumeClouds.push({ kind: 'explosion', x: tx.x, y: tx.y, radius: 170, life: 0.55, maxLife: 0.55 });
  spawnParticles(sim, tx.x, tx.y, '#fbbf24', 22, 190);
  addFloatingText(sim, tx.x, tx.y - 30, '¡MAZORCAÑÓN!', '#fde047', 1.4);
  soundEngine.playExplosion();
  return true;
}

export function fireObsidianShards(
  sim: GameSimulationState,
  p: PlantInstance,
  shardCount: number,
  damagePerShard = 55,
  pierce = 4,
): void {
  if (shardCount <= 0) return;
  const px = gridToPixel(p.row, p.col);
  const spread = Math.min(180, shardCount * 28);
  for (let s = 0; s < shardCount; s++) {
    const ratio = shardCount === 1 ? 0 : (s / (shardCount - 1)) * 2 - 1;
    const vy = ratio * spread;
    sim.projectiles.push(
      makeProj(sim, 'obsidian_shard', p.row, px.x + 18, px.y - 6, 490, vy, damagePerShard, {
        piercing: true,
        pierceLeft: pierce,
        appliesBurn: true,
        isFire: true,
      }),
    );
  }
  p.attackAnimTimer = 0.35;
  spawnParticles(sim, px.x + 12, px.y, '#fb923c', 12, 110);
  soundEngine.playShoot();
}

export function addObsidianChargesIn3x3(
  sim: GameSimulationState,
  row: number,
  col: number,
  amount = 1,
  bypassThrottle = true,
): void {
  for (let mr = Math.max(0, row - 1); mr <= Math.min(ROWS - 1, row + 1); mr++) {
    for (let mc = Math.max(0, col - 1); mc <= Math.min(COLS - 1, col + 1); mc++) {
      const fig = sim.grid[mr][mc].inner;
      if (!fig || fig.id !== 'obsidian_fig' || fig.stunTimer > 0) continue;
      if (!bypassThrottle && fig.specialTimer > 0) continue;
      if (!bypassThrottle) fig.specialTimer = 0.42;
      fig.charges = Math.min(6, fig.charges + amount);
      if (fig.charges >= 6) {
        const count = fig.charges;
        fig.charges = 0;
        fireObsidianShards(sim, fig, count, 55, 4);
      }
    }
  }
}

export function fireBananaLauncher(
  sim: GameSimulationState,
  sourceRow: number,
  sourceCol: number,
  targetRow: number,
  targetCol: number,
): boolean {
  const cell = sim.grid[sourceRow]?.[sourceCol];
  const p = cell?.inner;
  if (!p || p.id !== 'banana_launcher' || (p.cobCooldown ?? 0) > 0) return false;
  p.cobCooldown = 16.0;
  p.attackAnimTimer = 0.45;
  const clampedR = Math.max(0, Math.min(ROWS - 1, targetRow));
  const clampedC = Math.max(0, Math.min(COLS - 1, targetCol));
  const tx = gridToPixel(clampedR, clampedC);
  for (const z of sim.zombies) {
    if (z.isDead) continue;
    const inCenter = z.row === clampedR && Math.abs(z.x - tx.x) <= 0.6 * CELL_W;
    const inSplash = Math.abs(z.row - clampedR) <= 1 && Math.abs(z.x - tx.x) <= 1.65 * CELL_W;
    if (inCenter) {
      damageZombie(sim, z, 1200, { isFire: true, ignoreShield: true });
    } else if (inSplash) {
      damageZombie(sim, z, 300, { isFire: true, ignoreShield: true });
    }
  }
  addObsidianChargesIn3x3(sim, clampedR, clampedC, 2, true);
  sim.fumeClouds.push({ kind: 'explosion', x: tx.x, y: tx.y, radius: 135, life: 0.45, maxLife: 0.45 });
  spawnParticles(sim, tx.x, tx.y, '#fde047', 18, 170);
  addFloatingText(sim, tx.x, tx.y - 28, '¡PLÁTANO!', '#fde047', 1.3);
  soundEngine.playExplosion();
  return true;
}

export function fireTacticalGatling(
  sim: GameSimulationState,
  sourceRow: number,
  sourceCol: number,
  targetRow: number,
  targetCol: number,
): boolean {
  const cell = sim.grid[sourceRow]?.[sourceCol];
  const p = cell?.inner;
  if (!p || p.id !== 'tactical_gatling_pea' || (p.cobCooldown ?? 0) > 0) return false;
  p.cobCooldown = 3.2;
  p.attackAnimTimer = 0.45;
  const px = gridToPixel(sourceRow, sourceCol);
  const clampedR = Math.max(0, Math.min(ROWS - 1, targetRow));
  const clampedC = Math.max(0, Math.min(COLS - 1, targetCol));
  const tx = gridToPixel(clampedR, clampedC);
  const dx = tx.x - (px.x + 20);
  const dy = tx.y - (px.y - 8);
  const dist = Math.hypot(dx, dy);
  const ux = dist > 8 ? dx / dist : 1;
  const uy = dist > 8 ? dy / dist : 0;
  const dmgMult = cell.hasBoostTile ? 1.15 : 1.0;
  const boost = getLuckyCloverBoost(sim, sourceRow, sourceCol);
  for (let i = 0; i < 16; i++) {
    const isCrit = Math.random() < boost.critChance;
    sim.projectiles.push(
      makeProj(
        sim,
        'gatling_pea',
        clampedR,
        px.x + 20 + ux * i * 12,
        px.y - 8 + uy * i * 12,
        ux * 560,
        uy * 560,
        22 * dmgMult * (isCrit ? 1.75 : 1),
        { killsAwardBonus: boost.hasClover, critSpectral: isCrit },
      ),
    );
  }
  sim.muzzleFlashes.push({ x: px.x + 24, y: px.y - 8, color: '#84cc16', life: 0.22, maxLife: 0.22, radius: 18 });
  addFloatingText(sim, tx.x, tx.y - 24, '¡Ráfaga Táctica!', '#bef264', 1.1);
  soundEngine.playShoot();
  return true;
}

export function applyCottonShield(
  sim: GameSimulationState,
  sourceRow: number,
  sourceCol: number,
  targetRow: number,
  targetCol: number,
): boolean {
  const cell = sim.grid[sourceRow]?.[sourceCol];
  const p = cell?.inner;
  if (!p || p.id !== 'cotton_plant' || (p.cobCooldown ?? 0) > 0) return false;
  const clampedR = Math.max(0, Math.min(ROWS - 1, targetRow));
  const clampedC = Math.max(0, Math.min(COLS - 1, targetCol));
  const target = getPlantAt(sim, clampedR, clampedC);
  if (!target) return false;
  p.cobCooldown = 10.0;
  p.attackAnimTimer = 0.35;
  target.cottonShieldHp = 300;
  target.maxCottonShieldHp = 300;
  const tx = gridToPixel(clampedR, clampedC);
  spawnParticles(sim, tx.x, tx.y, '#f8fafc', 14, 90);
  addFloatingText(sim, tx.x, tx.y - 26, '¡Escudo +300!', '#f8fafc', 1.2);
  soundEngine.playPlant();
  return true;
}

export function launchHollyBerry(
  sim: GameSimulationState,
  sourceRow: number,
  sourceCol: number,
  targetRow: number,
  targetCol: number,
): boolean {
  const cell = sim.grid[sourceRow]?.[sourceCol];
  const p = cell?.inner;
  if (!p || p.id !== 'holly_barrier' || p.charges <= 0) return false;
  p.charges -= 1;
  p.attackAnimTimer = 0.35;
  const clampedR = Math.max(0, Math.min(ROWS - 1, targetRow));
  const clampedC = Math.max(0, Math.min(COLS - 1, targetCol));
  const tx = gridToPixel(clampedR, clampedC);
  for (const z of sim.zombies) {
    if (!z.isDead && z.row === clampedR && Math.abs(z.x - tx.x) <= 0.65 * CELL_W) {
      damageZombie(sim, z, 120, { ignoreShield: true });
      z.x = Math.min(CANVAS_W - 20, z.x + 0.75 * CELL_W);
    }
  }
  const destCell = sim.grid[clampedR][clampedC];
  if (!destCell.hazard || destCell.hazard.kind === 'holly_berry_wall') {
    destCell.hazard = { kind: 'holly_berry_wall', hp: 450, maxHp: 450, timer: 0 };
  }
  spawnParticles(sim, tx.x, tx.y, '#ef4444', 12, 110);
  addFloatingText(sim, tx.x, tx.y - 24, '¡Baya Acebo!', '#fca5a5', 1.1);
  soundEngine.playHit();
  return true;
}

export function cancelPendingMetalSwap(sim: GameSimulationState): void {
  const pending = sim.pendingMetalSwap;
  if (!pending) return;
  if (!sim.infiniteSun && pending.costPaid > 0) {
    sim.sun += pending.costPaid;
  }
  if (pending.slotIndex >= 0 && sim.seedSlots[pending.slotIndex]) {
    sim.seedSlots[pending.slotIndex].cooldownRemaining = 0;
  }
  sim.pendingMetalSwap = null;
}

export function executeMetalLettuceSwap(
  sim: GameSimulationState,
  targetRow: number,
  targetCol: number,
): boolean {
  const pending = sim.pendingMetalSwap;
  if (!pending) return false;
  const { row: srcRow, col: srcCol } = pending;
  if (
    targetRow < 0 ||
    targetRow >= ROWS ||
    targetCol < 0 ||
    targetCol >= COLS ||
    (targetRow === srcRow && targetCol === srcCol)
  ) {
    cancelPendingMetalSwap(sim);
    return false;
  }

  const srcCell = sim.grid[srcRow]?.[srcCol];
  const destCell = sim.grid[targetRow]?.[targetCol];
  const srcPlant = srcCell?.inner;
  if (!srcCell || !destCell || !srcPlant || srcPlant.id === 'pen_ka' || srcPlant.isProtectedSeed) {
    cancelPendingMetalSwap(sim);
    return false;
  }

  const hz = destCell.hazard;
  if (
    hz &&
    (hz.kind === 'grave' ||
      hz.kind === 'crater' ||
      hz.kind === 'tomb_obstacle' ||
      hz.kind === 'coral_obstacle' ||
      hz.kind === 'crystal_obstacle' ||
      hz.kind === 'avocado_pit' ||
      hz.kind === 'phoenix_seed')
  ) {
    return false;
  }
  if (hz?.kind === 'frost_floor' && !resolvePlantDef(srcPlant.id).floating) {
    return false;
  }
  if (getPenKaAt(sim, targetRow, targetCol) !== null) {
    return false;
  }

  const canSitOnCell = (plant: PlantInstance, cell: CellState): boolean => {
    if (!cell.hasWater) return true;
    return Boolean(
      resolvePlantDef(plant.id).isAmphibious ||
        cell.waterPlatform ||
        cell.hazard?.kind === 'bridge',
    );
  };

  const destPlant = destCell.inner;
  if (destPlant) {
    if (destPlant.id === 'pen_ka' || destPlant.isProtectedSeed) return false;
    if (!canSitOnCell(srcPlant, destCell) || !canSitOnCell(destPlant, srcCell)) return false;
  } else {
    if (!canSitOnCell(srcPlant, destCell)) return false;
  }

  if (srcPlant.id === 'glacier_shroom') releaseGlacierFrostMelt(sim, srcPlant.uid, srcRow);
  if (destPlant?.id === 'glacier_shroom') releaseGlacierFrostMelt(sim, destPlant.uid, targetRow);

  const syncMovedPlant = (plant: PlantInstance, newRow: number, newCol: number) => {
    const oldRow = plant.row;
    const oldCol = plant.col;
    plant.row = newRow;
    plant.col = newCol;
    plant.rollX = gridToPixel(newRow, newCol).x;
    if (plant.id === 'portal_lotus') {
      if (sim.portals.blue?.row === oldRow && sim.portals.blue?.col === oldCol) {
        sim.portals.blue = { row: newRow, col: newCol };
      } else if (sim.portals.orange?.row === oldRow && sim.portals.orange?.col === oldCol) {
        sim.portals.orange = { row: newRow, col: newCol };
      }
    }
    if (plant.id === 'glacier_shroom') {
      applyGlacierFrostTiles(sim, plant);
    }
  };

  srcCell.inner = destPlant ?? null;
  destCell.inner = srcPlant;
  syncMovedPlant(srcPlant, targetRow, targetCol);
  if (destPlant) syncMovedPlant(destPlant, srcRow, srcCol);

  sim.pendingMetalSwap = null;
  const px1 = gridToPixel(srcRow, srcCol);
  const px2 = gridToPixel(targetRow, targetCol);
  spawnParticles(sim, px1.x, px1.y, '#94a3b8', 10, 85);
  spawnParticles(sim, px2.x, px2.y, '#94a3b8', 10, 85);
  addFloatingText(sim, px2.x, px2.y - 24, '¡Intercambio!', '#e2e8f0', 1.2);
  soundEngine.playWarp();
  return true;
}

export function spawnAlliedZombieClone(
  sim: GameSimulationState,
  sourceId: EnemyId,
  row: number,
  spawnX: number,
): ZombieInstance {
  const clone = spawnZombie(sim, sourceId, row, spawnX);
  clone.hypnotized = true;
  clone.underground = false;
  clone.submerged = false;
  clone.paragliding = false;
  clone.stealthRevealed = true;
  clone.baseSpeed = Math.max(18, Math.abs(clone.baseSpeed) || 20);
  clone.hp = Math.round(clone.hp * 1.25);
  clone.maxHp = clone.hp;
  clone.armorHp = Math.round(clone.armorHp * 1.25);
  clone.maxArmorHp = clone.armorHp;
  clone.shieldHp = Math.round(clone.shieldHp * 1.25);
  clone.maxShieldHp = clone.shieldHp;
  return clone;
}

export function activateMechaPeaClone(
  sim: GameSimulationState,
  sourceRow: number,
  sourceCol: number,
  targetRow: number,
  targetCol: number,
): boolean {
  const cell = sim.grid[sourceRow]?.[sourceCol];
  const p = cell?.inner;
  if (!p || p.id !== 'mecha_pea' || (p.cobCooldown ?? 0) > 0) return false;
  if (!sim.infiniteSun && sim.sun < 50) {
    const px = gridToPixel(sourceRow, sourceCol);
    addFloatingText(sim, px.x, px.y - 24, 'Requiere 50 ☀', '#fca5a5');
    return false;
  }

  const clampedR = Math.max(0, Math.min(ROWS - 1, targetRow));
  const clampedC = Math.max(0, Math.min(COLS - 1, targetCol));
  const tx = gridToPixel(clampedR, clampedC);

  const candidates = sim.zombies.filter(
    (z) => !z.isDead && !z.hypnotized && !z.isZomboss && !z.isIllusion && !z.underground,
  );
  if (candidates.length === 0) return false;

  const sameRow = candidates
    .filter((z) => z.row === clampedR && Math.abs(z.x - tx.x) <= 1.35 * CELL_W)
    .sort((a, b) => Math.abs(a.x - tx.x) - Math.abs(b.x - tx.x));
  const nearBoard = candidates
    .filter((z) => Math.hypot(z.x - tx.x, gridToPixel(z.row, 0).y - tx.y) <= 1.35 * CELL_W)
    .sort(
      (a, b) =>
        Math.hypot(a.x - tx.x, gridToPixel(a.row, 0).y - tx.y) -
        Math.hypot(b.x - tx.x, gridToPixel(b.row, 0).y - tx.y),
    );
  const target = sameRow[0] ?? nearBoard[0] ?? candidates.filter((z) => z.row === clampedR).sort((a, b) => Math.abs(a.x - tx.x) - Math.abs(b.x - tx.x))[0];
  if (!target) return false;

  if (!sim.infiniteSun) sim.sun -= 50;
  p.cobCooldown = 10.0;
  p.attackAnimTimer = 0.4;

  const px = gridToPixel(sourceRow, sourceCol);
  spawnAlliedZombieClone(sim, target.id, sourceRow, px.x + 28);
  spawnParticles(sim, px.x + 28, px.y, '#67e8f9', 14, 110);
  addFloatingText(sim, px.x, px.y - 28, '¡Clon +25%!', '#67e8f9', 1.3);
  soundEngine.playWarp();
  return true;
}

export function triggerPlantClickAbility(sim: GameSimulationState, row: number, col: number): boolean {
  const cell = sim.grid[row]?.[col];
  const p = cell?.inner;
  if (!p) return false;
  if (p.id === 'celerystalker') {
    p.hidden = !p.hidden;
    p.emergeCooldown = p.hidden ? 0 : 2.5;
    p.attackTimer = 0;
    p.punchHand = p.punchHand === 1 ? 0 : 1;
    p.attackAnimTimer = 0.22;
    return true;
  }
  if (p.id === 'rose_of_jericho' && !p.rolling && !p.rootedForward) {
    p.rolling = true;
    p.rollX = gridToPixel(row, col).x;
    return true;
  }
  if (p.id === 'orbit_thistle' && p.specialTimer <= 0) {
    p.orbitExpandedTimer = 3.0;
    p.specialTimer = 8.0;
    return true;
  }
  if (p.id === 'ink_puffball' && p.specialTimer <= 0) {
    const px = gridToPixel(row, col);
    sim.fumeClouds.push({
      kind: 'ink',
      x: px.x,
      y: px.y,
      radius: 165,
      life: 6.0,
      maxLife: 6.0,
    });
    p.specialTimer = 14.0;
    return true;
  }
  if (p.id === 'obsidian_fig' && p.charges >= 2) {
    const count = p.charges;
    p.charges = 0;
    fireObsidianShards(sim, p, count, 55, 4);
    return true;
  }
  return false;
}

function breakNetsNear(sim: GameSimulationState, x: number, y: number, radius: number, dmg: number): void {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const pl = getPlantAt(sim, r, c);
      if (pl && pl.netBindHp && pl.netBindHp > 0) {
        const px = gridToPixel(r, c);
        if (Math.hypot(px.x - x, px.y - y) <= radius) {
          pl.netBindHp = Math.max(0, pl.netBindHp - dmg);
        }
      }
    }
  }
}

export function triggerPlantFood(
  sim: GameSimulationState,
  row: number,
  col: number,
  opts: { skipCost?: boolean; skipTileChain?: boolean } = {},
): boolean {
  if (!opts.skipCost && sim.plantFood <= 0 && !sim.infiniteSun) return false;
  const cell = sim.grid[row]?.[col];
  if (!cell) return false;
  const p = cell.inner ?? cell.outer ?? getPenKaAt(sim, row, col) ?? cell.waterPlatform ?? null;
  if (!p) return false;

  if (!opts.skipCost && !sim.infiniteSun) sim.plantFood -= 1;
  p.plantFoodTimer = 2.0;
  p.stunTimer = 0;
  p.octoBindHp = 0;
  p.netBindHp = 0;
  p.shepherdSheepTimer = 0;
  p.blindTimer = 0;
  soundEngine.playPlantFood();

  const { rows } = getSimGridMetrics(sim);
  const px = simGridToPixel(sim, p.row, p.col);
  addFloatingText(sim, px.x, px.y - 25, opts.skipCost ? '¡CADENA!' : '¡NUTRIENTE!', '#4ade80', 1.3);

  // Tile Turnip Power Tile & Alpha/Beta/Gamma Power Tile symbol chaining!
  if (!opts.skipTileChain && (cell.hasPowerTile || cell.powerTileSymbol)) {
    for (let rr = 0; rr < rows; rr++) {
      for (let cc = 0; cc < COLS; cc++) {
        if (rr === row && cc === col) continue;
        const lc = sim.grid[rr][cc];
        const shareTurnip = Boolean(cell.hasPowerTile && lc.hasPowerTile);
        const shareSymbol = Boolean(cell.powerTileSymbol && lc.powerTileSymbol === cell.powerTileSymbol);
        if ((shareTurnip || shareSymbol) && (lc.inner || lc.outer || lc.waterPlatform)) {
          triggerPlantFood(sim, rr, cc, { skipCost: true, skipTileChain: true });
        }
      }
    }
  }

  if (p.id === 'imitater') {
    const targetId = p.imitaterTargetId ?? sim.imitaterTargetId ?? 'peashooter';
    const targetDef = resolvePlantDef(targetId);
    if (targetDef.isTilePlant) {
      cell.hasPowerTile = true;
      cell.inner = null;
      return true;
    }
    const morphed = createPlantInstance(sim, targetId, row, col);
    morphed.imitaterTint = true;
    if (targetDef.isWaterPlatform) cell.waterPlatform = morphed;
    else if (targetDef.isOuter) cell.outer = morphed;
    else cell.inner = morphed;
    spawnParticles(sim, px.x, px.y, '#f8fafc', 18, 120);
    return triggerPlantFood(sim, row, col, { skipCost: true, skipTileChain: true });
  }

  if (isWorkshopPlantId(p.id)) {
    const ws = getWorkshopPlant(p.id);
    if (ws) {
      if (ws.plantFoodEffect === 'giant_burst') {
        const projKind = ws.projectileKind === 'melon' ? 'melon' : ws.projectileKind === 'star' ? 'star' : ws.projectileKind === 'laser' ? 'laser' : ws.projectileKind === 'fire_pea' ? 'fire_pea' : ws.projectileKind === 'snow_pea' ? 'snow_pea' : 'pea';
        const perDmg = Math.max(40, ws.damage * 1.4);
        for (let k = 0; k < 24; k++) {
          const vy = (k % 3 - 1) * 45;
          sim.projectiles.push(
            makeProj(sim, projKind as Projectile['kind'], row, px.x + 18 + (k % 6) * 14, px.y - 8, 520, vy, perDmg, {
              isFire: ws.projectileKind === 'fire_pea',
              isIce: ws.projectileKind === 'snow_pea',
              piercing: ws.onHitEffects.pierceCount > 0 || ws.projectileKind === 'laser',
              pierceLeft: Math.max(1, ws.onHitEffects.pierceCount + 1),
              appliesSlow: ws.onHitEffects.slowPct > 0 ? ws.onHitEffects.slowPct / 100 : undefined,
              chainElectric: ws.onHitEffects.chainElectric,
            }),
          );
        }
      } else if (ws.plantFoodEffect === 'lane_screen_blast') {
        sim.fumeClouds.push({ kind: 'laser_beam', x: px.x, y: px.y, radius: CANVAS_W - px.x, height: 32, life: 0.55, maxLife: 0.55 });
        for (const z of sim.zombies) {
          if (!z.isDead && z.row === row && z.x >= px.x - 40) {
            damageZombie(sim, z, Math.max(850, ws.damage * 12), { ignoreShield: true });
          }
        }
        soundEngine.playExplosion();
      } else if (ws.plantFoodEffect === 'invincible_shield') {
        p.maxHp = Math.max(p.maxHp, ws.hp * 2);
        p.hp = p.maxHp;
        p.shadowShieldHp = (p.shadowShieldHp ?? 0) + 2500;
        spawnParticles(sim, px.x, px.y, '#38bdf8', 16, 110);
      } else if (ws.plantFoodEffect === 'sun_rain') {
        if (!sim.infiniteSun) sim.sun += 200;
        addFloatingText(sim, px.x, px.y - 38, '+200 ☀', '#fde047');
        for (let k = 0; k < 4; k++) {
          sim.suns.push(allocSunOrb(sim, GRID_ORIGIN_X + 160 + k * 210, 40, 220 + (k % 2) * 140, 50, true, 10));
        }
      }
      return true;
    }
  }

  switch (p.id) {
    case 'sunflower':
      if (!sim.infiniteSun) sim.sun += 150;
      addFloatingText(sim, px.x, px.y - 40, '+150 ☀', '#fde047');
      break;
    case 'sunshroom':
      p.grown = true;
      if (!sim.infiniteSun) sim.sun += 225;
      addFloatingText(sim, px.x, px.y - 40, '+225 ☀', '#fde047');
      break;
    case 'peashooter':
      for (let i = 0; i < 60; i++) {
        sim.projectiles.push(makeProj(sim, 'pea', row, px.x + 18 + i * 8, px.y - 8, 520, 0, 20));
      }
      break;
    case 'wallnut':
      p.maxHp = Math.max(p.maxHp, 10000);
      p.hp += 6000;
      break;
    case 'potatomine':
      p.armed = true;
      p.armTimer = 0;
      for (let k = 0; k < 2; k++) {
        const free = findRandomFreeCell(sim, 'potatomine');
        if (free) {
          const clone = createPlantInstance(sim, 'potatomine', free.row, free.col);
          clone.armed = true;
          clone.armTimer = 0;
          sim.grid[free.row][free.col].inner = clone;
        }
      }
      break;
    case 'bonkchoy':
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 165) {
          damageZombie(sim, z, 1500, { ignoreArmor: false });
        }
      }
      break;
    case 'celerystalker': {
      p.hp = p.maxHp; // Restores 100% of 1500 HP
      const free: Array<{ row: number; col: number }> = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (canPlantAt(sim, 'celerystalker', r, c)) free.push({ row: r, col: c });
        }
      }
      free.sort((a, b) => Math.abs(a.row - row) + Math.abs(a.col - col) - (Math.abs(b.row - row) + Math.abs(b.col - col)));
      for (let k = 0; k < Math.min(3, free.length); k++) {
        const dest = free[k];
        sim.grid[dest.row][dest.col].inner = createPlantInstance(sim, 'celerystalker', dest.row, dest.col);
      }
      break;
    }
    case 'starfruit':
      spawnStarVolley(sim, row, px.x, px.y, 60);
      spawnStarVolley(sim, row, px.x + 14, px.y, 60);
      break;
    case 'dandelion':
      for (let k = 0; k < 12; k++) {
        const targetRow = k % ROWS;
        sim.projectiles.push(makeProj(sim, 'dandelion', targetRow, px.x + 15, gridToPixel(targetRow, col).y, 380, 0, 60, { aoeRadius: 76 }));
      }
      break;
    case 'goopeashooter':
      sim.projectiles.push(makeProj(sim, 'goo', row, px.x + 20, px.y - 8, 420, 0, 120, { piercing: true, pierceLeft: 99, appliesPoison: true }));
      break;
    case 'pumpkin':
      p.hp = 6000;
      p.maxHp = 6000;
      break;
    case 'lightningreed':
      triggerLightningChain(sim, row, px.x, 35, 8);
      break;
    case 'thymewarp':
      soundEngine.playWarp();
      for (const z of sim.zombies) {
        if (!z.isDead) {
          z.x = gridToPixel(z.row, 8).x;
          z.stunTimer = Math.max(z.stunTimer, 2.0);
          damageZombie(sim, z, 180, { ignoreArmor: true });
        }
      }
      break;
    case 'scaredyshroom':
      for (let i = 0; i < 40; i++) {
        sim.projectiles.push(makeProj(sim, 'spore', row, px.x + 16 + i * 9, px.y - 6, 480, 0, 30));
      }
      break;
    case 'fumeshroom':
      sim.fumeClouds.push({ kind: 'fume', x: px.x + 360, y: px.y, radius: 420, life: 0.7, maxLife: 0.7 });
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x) {
          z.x = Math.min(CANVAS_W - 20, z.x + 120);
          damageZombie(sim, z, 900, { ignoreShield: true });
        }
      }
      break;
    case 'puffshroom':
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const sh = sim.grid[r][c].inner;
          if (sh && sh.id === 'puffshroom') {
            const spx = gridToPixel(r, c);
            for (let i = 0; i < 12; i++) {
              sim.projectiles.push(makeProj(sim, 'spore', r, spx.x + 15 + i * 10, spx.y, 460, 0, 20, { maxX: spx.x + 3.2 * CELL_W }));
            }
          }
        }
      }
      break;
    case 'infinut':
      sim.infinutShields.push({
        uid: allocUid(sim),
        col,
        hp: 4000,
        maxHp: 4000,
        remainingTime: 12.0,
        hitFlashTimer: 0,
      });
      break;
    case 'tangerine': {
      p.hp = p.maxHp;
      for (let r = 0; r < ROWS; r++) {
        sim.tangerineShells.push({ uid: allocUid(sim), row: r, x: px.x + 20, vx: 210 });
      }
      const free = findRandomFreeCell(sim, 'tangerine');
      if (free) {
        sim.tangerineSeeds.push({
          uid: allocUid(sim),
          row: free.row,
          col: free.col,
          startX: px.x,
          startY: px.y,
          flightTimer: 0.4,
          germinateTimer: 5.0,
        });
      }
      break;
    }
    case 'snapdragon':
      sim.fumeClouds.push({ kind: 'fire', x: px.x + CELL_W, y: px.y, radius: 170, life: 0.9, maxLife: 0.9 });
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - (px.x + CELL_W)) <= 185) {
          damageZombie(sim, z, 1200, { isFire: true, ignoreShield: true });
        }
      }
      break;
    case 'cattail':
      for (let i = 0; i < 30; i++) {
        sim.projectiles.push(makeProj(sim, 'thorn_homing', row, px.x + (i % 5) * 6, px.y - 12, 460, 0, 40));
      }
      break;
    case 'brawny_pea':
      for (let i = 0; i < 35; i++) {
        sim.projectiles.push(makeProj(sim, 'pea', row, px.x + 18 + i * 9, px.y - 8, 520, 0, 20));
      }
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x - 30 && z.x <= px.x + 2.1 * CELL_W) {
          damageZombie(sim, z, 900, { ignoreShield: true });
          z.x = Math.min(CANVAS_W - 20, z.x + 2 * CELL_W);
        }
      }
      break;
    case 'resonator_bamboo':
      sim.globalHasteTimer = 6.0;
      break;
    case 'luminous_mycelium':
      sim.globalLightTimer = 10.0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const pl = sim.grid[r][c].inner;
          if (pl) pl.hp = Math.min(pl.maxHp, pl.hp + 400);
        }
      }
      break;
    case 'twin_sunflower':
      if (!sim.infiniteSun) sim.sun += 250;
      addFloatingText(sim, px.x, px.y - 40, '+250 ☀', '#fde047');
      break;
    case 'torchwood':
      p.shotsEmpowered = 1; // Blue flame 3x permanent boost
      addFloatingText(sim, px.x, px.y - 38, '¡Llama Azul 3×!', '#60a5fa');
      break;
    case 'tall_nut':
      p.maxHp = Math.max(p.maxHp, 16000);
      p.hp += 8000;
      break;
    case 'iron_oak':
      p.hp = p.maxHp;
      p.plantFoodTimer = 10.0;
      break;
    case 'chrono_sage':
      for (const sl of sim.seedSlots) sl.cooldownRemaining = 0;
      break;
    case 'cob_cannon': {
      p.cobCooldown = 0;
      let bestRow = row;
      let bestCol = Math.min(COLS - 1, col + 4);
      let bestScore = -1;
      for (let tr = 0; tr < ROWS; tr++) {
        for (let tc = 0; tc < COLS; tc++) {
          const tpx = gridToPixel(tr, tc);
          const count = sim.zombies.filter(
            (z) => !z.isDead && Math.abs(z.row - tr) <= 1 && Math.abs(z.x - tpx.x) <= 1.5 * CELL_W,
          ).length;
          if (count > bestScore) {
            bestScore = count;
            bestRow = tr;
            bestCol = tc;
          }
        }
      }
      fireCobCannon(sim, row, col, bestRow, bestCol);
      break;
    }
    case 'nectar_cup':
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const pl = sim.grid[r][c].inner;
          if (pl) pl.hp = pl.maxHp;
        }
      }
      if (!sim.infiniteSun) sim.sun += 100;
      break;
    case 'gold_bloom':
      if (!sim.infiniteSun) sim.sun += 500;
      addFloatingText(sim, px.x, px.y - 40, '+500 ☀', '#fde047');
      break;
    case 'blover':
      for (let idx = sim.zombies.length - 1; idx >= 0; idx--) {
        const z = sim.zombies[idx];
        if (!z.isDead && isAirborneZombie(z)) {
          z.hp = 0;
          handleZombieZeroHp(sim, z);
        } else if (!z.isDead) {
          z.x = Math.min(CANVAS_W - 20, z.x + 2 * CELL_W);
        }
      }
      break;
    case 'magnet_shroom': {
      let stripped = 0;
      for (const z of sim.zombies) {
        if (!z.isDead && stripped < 12 && stripMetalFromZombie(sim, z)) {
          stripped++;
        }
      }
      break;
    }
    case 'melon_pult':
    case 'winter_melon':
    case 'cabbage_pult':
    case 'kernel_pult': {
      for (const z of sim.zombies) {
        if (!z.isDead && !z.underground) {
          if (p.id === 'kernel_pult') {
            z.butterTimer = Math.max(z.butterTimer ?? 0, 4.5);
            damageZombie(sim, z, 60, { ignoreShield: true });
          } else {
            const d = p.id === 'cabbage_pult' ? 200 : 300;
            damageZombie(sim, z, d, { ignoreShield: true });
            if (p.id === 'winter_melon') {
              z.slowAmount = Math.max(z.slowAmount, 0.5);
              z.slowTimer = Math.max(z.slowTimer, 5.0);
            }
          }
        }
      }
      break;
    }
    case 'laser_bean': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x - 10) {
          damageZombie(sim, z, 950, { ignoreShield: true });
        }
      }
      for (let cc = col; cc < COLS; cc++) {
        const hz = sim.grid[row][cc].hazard;
        if (hz && (hz.kind === 'grave' || hz.kind === 'tomb_obstacle')) hz.hp -= 950;
      }
      sim.fumeClouds.push({ kind: 'laser_beam', x: px.x + 18, y: px.y - 10, radius: CANVAS_W - px.x, height: 34, life: 0.55, maxLife: 0.55 });
      soundEngine.playZap();
      break;
    }
    case 'electric_peashooter': {
      const targetRows = [row - 1, row, row + 1].filter((rr) => rr >= 0 && rr < ROWS);
      for (const tr of targetRows) {
        sim.projectiles.push(
          makeProj(sim, 'electric_orb', tr, px.x + 22, gridToPixel(tr, col).y - 8, 250, 0, 600, {
            piercing: true,
            pierceLeft: 99,
            isElectric: true,
            aoeRadius: 110,
            splashDamage: 250,
          }),
        );
      }
      soundEngine.playZap();
      break;
    }
    case 'guacodile': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x - 30) {
          z.x = Math.min(CANVAS_W - 20, z.x + 2 * CELL_W);
        }
      }
      sim.rushingGuacs.push({ uid: allocUid(sim), row, x: Math.max(GRID_ORIGIN_X, px.x - 40), hitUids: [] });
      sim.rushingGuacs.push({ uid: allocUid(sim), row, x: Math.max(GRID_ORIGIN_X - 70, px.x - 110), hitUids: [] });
      break;
    }
    case 'banana_launcher': {
      p.cobCooldown = 0;
      const sorted = [...sim.zombies]
        .filter((z) => !z.isDead)
        .sort((a, b) => b.hp + b.armorHp + b.shieldHp - (a.hp + a.armorHp + a.shieldHp))
        .slice(0, 4);
      for (const z of sorted) {
        const g = pixelToGrid(z.x, gridToPixel(z.row, 0).y) ?? { row: z.row, col: Math.min(COLS - 1, Math.max(0, col + 2)) };
        const tx = gridToPixel(g.row, g.col);
        for (const other of sim.zombies) {
          if (!other.isDead && Math.abs(other.row - g.row) <= 1 && Math.abs(other.x - tx.x) <= 1.5 * CELL_W) {
            damageZombie(sim, other, other.uid === z.uid ? 1200 : 300, { isFire: true, ignoreShield: true });
          }
        }
        sim.fumeClouds.push({ kind: 'explosion', x: tx.x, y: tx.y, radius: 115, life: 0.45, maxLife: 0.45 });
      }
      soundEngine.playExplosion();
      break;
    }
    case 'bloomerang': {
      const dirs: Array<[number, number]> = [
        [440, 0],
        [-440, 0],
        [0, 380],
        [0, -380],
      ];
      for (let wave = 0; wave < 5; wave++) {
        for (const [vx, vy] of dirs) {
          sim.projectiles.push(
            makeProj(sim, 'boomerang', row, px.x + wave * 6, px.y - 6, vx, vy, 45, {
              piercing: true,
              pierceLeft: 6,
              boomerangOriginX: px.x,
            }),
          );
        }
      }
      soundEngine.playShoot();
      break;
    }
    case 'chard_guard': {
      p.charges = 3;
      p.hp = 1500;
      p.maxHp = 1500;
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 2.2 * CELL_W) {
          z.x = Math.min(CANVAS_W - 20, z.x + 3 * CELL_W);
          z.stunTimer = Math.max(z.stunTimer, 1.0);
        }
      }
      break;
    }
    case 'shrinking_violet': {
      for (let zi = sim.zombies.length - 1; zi >= 0; zi--) {
        const z = sim.zombies[zi];
        if (z.isDead) continue;
        if (z.id === 'imp_themed' || z.id === 'zombie_chicken' || z.id === 'zombie_wasp' || z.id === 'mini_symbiont') {
          z.hp = 0;
          handleZombieZeroHp(sim, z);
        } else {
          z.shrunk = true;
        }
      }
      sim.fumeClouds.push({ kind: 'violet_shrink', x: CANVAS_W / 2, y: CANVAS_H / 2, radius: 600, life: 0.65, maxLife: 0.65 });
      break;
    }
    case 'moonflower': {
      p.shadowShieldHp = 1200;
      let adjShadow = 0;
      for (let rr = Math.max(0, row - 1); rr <= Math.min(rows - 1, row + 1); rr++) {
        for (let cc = Math.max(0, col - 1); cc <= Math.min(COLS - 1, col + 1); cc++) {
          if (rr === row && cc === col) continue;
          const nb = sim.grid[rr][cc].inner;
          if (nb && (nb.id === 'moonflower' || nb.id === 'shadow_peashooter' || nb.id === 'shadow_rose' || resolvePlantDef(nb.id).isMushroom)) {
            adjShadow++;
          }
        }
      }
      const bonus = 100 + adjShadow * 25;
      if (!sim.infiniteSun) sim.sun += bonus;
      addFloatingText(sim, px.x, px.y - 42, `+${bonus} ☀`, '#c084fc');
      break;
    }
    case 'shadow_peashooter': {
      let bestX = px.x + 2.5 * CELL_W;
      let bestRow = row;
      let bestScore = -1;
      for (const z of sim.zombies) {
        if (z.isDead) continue;
        const cnt = sim.zombies.filter((o) => !o.isDead && Math.abs(o.row - z.row) <= 1 && Math.abs(o.x - z.x) <= 1.5 * CELL_W).length;
        if (cnt > bestScore) {
          bestScore = cnt;
          bestX = z.x;
          bestRow = z.row;
        }
      }
      const by = gridToPixel(bestRow, 0).y;
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - bestRow) <= 1 && Math.abs(z.x - bestX) <= 1.65 * CELL_W) {
          damageZombie(sim, z, 1100, { ignoreShield: true });
          if (z.ccImmunityTimer <= 0) {
            z.slowAmount = Math.max(z.slowAmount, 0.35);
            z.slowTimer = Math.max(z.slowTimer, 5.0);
          }
        }
      }
      sim.fumeClouds.push({ kind: 'shadow_bomb', x: bestX, y: by, radius: 160, life: 0.55, maxLife: 0.55 });
      soundEngine.playExplosion();
      break;
    }
    case 'sun_bean': {
      p.plantFoodTimer = 999; // Superinfected next biter
      if (!sim.infiniteSun) sim.sun += 75;
      addFloatingText(sim, px.x, px.y - 40, '+75 ☀ Súper Frijol', '#fde047');
      break;
    }
    case 'obsidian_fig': {
      p.maxHp += 1500;
      p.hp += 1500;
      fireObsidianShards(sim, p, 12, 95, 6);
      addFloatingText(sim, px.x, px.y - 42, '+1500 Armadura Volcánica', '#fb923c');
      break;
    }
    case 'specter_rose': {
      p.plantFoodShotsLeft = 45;
      p.plantFoodShotTimer = 0;
      p.attackAnimTimer = 0.4;
      addFloatingText(sim, px.x, px.y - 42, '¡Tormenta Espectral (45)!', '#a855f7');
      break;
    }
    case 'aran_kaboom': {
      const lanes = [row - 1, row, row + 1].filter((rr) => rr >= 0 && rr < ROWS);
      for (let v = 0; v < 10; v++) {
        for (const tr of lanes) {
          sim.projectiles.push(
            makeProj(sim, 'kaboom_berry', tr, px.x + 18 + v * 16, gridToPixel(tr, col).y - 8, 440, 0, 65, {
              isFire: true,
              aoeRadius: 68,
              splashDamage: 25,
            }),
          );
        }
      }
      soundEngine.playExplosion();
      addFloatingText(sim, px.x, px.y - 42, '¡30 Arándanos Gigantes!', '#60a5fa');
      break;
    }
    case 'guardian_potato': {
      p.hp = p.maxHp;
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x - 24 && z.x <= px.x + 3.1 * CELL_W) {
          damageZombie(sim, z, 750, { ignoreShield: true });
          z.x = Math.min(CANVAS_W - 20, z.x + 2 * CELL_W);
          z.soakedTimer = Math.max(z.soakedTimer, 6.0);
        }
      }
      sim.fumeClouds.push({ kind: 'thyme', x: px.x + 1.5 * CELL_W, y: px.y, radius: 155, life: 0.45, maxLife: 0.45 });
      addFloatingText(sim, px.x, px.y - 42, '¡Maremoto Guardián!', '#38bdf8');
      break;
    }
    case 'pen_ka': {
      p.hp = p.maxHp;
      p.shadowShieldHp = 2500;
      const lanes = [p.row - 1, p.row, p.row + 1].filter((rr) => rr >= 0 && rr < ROWS);
      for (let v = 0; v < 15; v++) {
        for (const tr of lanes) {
          sim.projectiles.push(
            makeProj(sim, 'cactus_spine', tr, px.x + 22 + v * 14, gridToPixel(tr, col).y - 8, 520, 0, 45, {
              piercing: true,
              pierceLeft: 3,
            }),
          );
        }
      }
      soundEngine.playShoot();
      addFloatingText(sim, px.x, px.y - 46, '¡PEN-KA Dorada (+2500)!', '#facc15');
      break;
    }
    case 'glacier_shroom': {
      p.hp = p.maxHp;
      p.shadowShieldHp = 2000;
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - p.row) <= 1) {
          z.freezeTimer = Math.max(z.freezeTimer, 4.5);
          z.isFrozenIceBlock = true;
          z.paragliding = false;
        }
      }
      spawnParticles(sim, px.x, px.y, '#a5f3fc', 24, 190);
      addFloatingText(sim, px.x, px.y - 44, '¡Glaciación Total!', '#67e8f9');
      break;
    }
    case 'cloud_cauliflower': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x - 20) {
          damageZombie(sim, z, 320, { ignoreShield: true });
          z.x = Math.min(CANVAS_W - 20, z.x + 3 * CELL_W);
          z.stunTimer = Math.max(z.stunTimer, 1.5);
        }
      }
      soundEngine.playWind();
      addFloatingText(sim, px.x, px.y - 40, '¡Vendaval Nube!', '#e0f2fe');
      break;
    }
    case 'artichoke_guard': {
      p.hp = p.maxHp;
      for (let i = 0; i < 12; i++) {
        sim.projectiles.push(
          makeProj(sim, 'artichoke_leaf', row, px.x + 18 + i * 14, px.y - 6, 480, 0, 110, {
            piercing: true,
            pierceLeft: 6,
            boomerangOriginX: px.x,
            boomerangReturning: false,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'night_dahlia': {
      let linked = sim.timeOfDay === 'night';
      if (!linked) {
        for (let rr = Math.max(0, row - 1); rr <= Math.min(ROWS - 1, row + 1); rr++) {
          for (let cc = Math.max(0, col - 1); cc <= Math.min(COLS - 1, col + 1); cc++) {
            if (sim.grid[rr][cc].inner?.id === 'moonflower') linked = true;
          }
        }
      }
      const sunAmt = linked ? 250 : 65;
      const pulseDmg = linked ? 180 : 90;
      if (!sim.infiniteSun) sim.sun += sunAmt;
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 1.65 * CELL_W) {
          damageZombie(sim, z, pulseDmg, { ignoreShield: true });
        }
      }
      sim.fumeClouds.push({ kind: 'shadow_bomb', x: px.x, y: px.y, radius: 155, life: 0.45, maxLife: 0.45 });
      addFloatingText(sim, px.x, px.y - 40, `+${sunAmt} ☀`, '#c084fc');
      break;
    }
    case 'flamethrower_chili': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x - 15 && z.x <= px.x + 4.2 * CELL_W) {
          damageZombie(sim, z, 900, { isFire: true, ignoreShield: true });
        }
      }
      for (let cc = col; cc < Math.min(COLS, col + 4); cc++) {
        sim.grid[row][cc].hazard = { kind: 'ember_patch', hp: 999, maxHp: 999, timer: 4.0 };
      }
      sim.fumeClouds.push({ kind: 'fire', x: px.x + 2 * CELL_W, y: px.y, radius: 210, life: 0.6, maxLife: 0.6 });
      soundEngine.playExplosion();
      break;
    }
    case 'ink_blackberry': {
      const alive = sim.zombies.filter((z) => !z.isDead);
      for (let i = 0; i < 18; i++) {
        const tz = alive.length > 0 ? alive[i % alive.length] : null;
        const tr = tz ? tz.row : i % ROWS;
        const tpx = tz ? tz.x : GRID_ORIGIN_X + (4 + (i % 5)) * CELL_W;
        const tpy = gridToPixel(tr, 0).y;
        if (tz) {
          damageZombie(sim, tz, 120, { ignoreShield: true });
          tz.inkedTimer = Math.max(tz.inkedTimer ?? 0, 8.0);
        }
        spawnParticles(sim, tpx, tpy, '#312e81', 6, 85);
      }
      soundEngine.playExplosion();
      break;
    }
    case 'mantis_orchid': {
      p.plantFoodTimer = 6.0;
      p.hidden = false;
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 1.75 * CELL_W) {
          damageZombie(sim, z, 650, { ignoreShield: true });
        }
      }
      breakNetsNear(sim, px.x, px.y, 2 * CELL_W, 999);
      spawnParticles(sim, px.x, px.y, '#f472b6', 18, 150);
      soundEngine.playHit();
      break;
    }
    case 'snooze_shroom': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row) {
          z.sleepTimer = Math.max(z.sleepTimer ?? 0, 6.0);
        }
      }
      sim.fumeClouds.push({ kind: 'fume', x: GRID_ORIGIN_X + 4.5 * CELL_W, y: px.y, radius: 460, life: 0.6, maxLife: 0.6 });
      break;
    }
    case 'popcorn_maize': {
      const alive = sim.zombies.filter((z) => !z.isDead);
      for (let i = 0; i < 25; i++) {
        const tz = alive.length > 0 ? alive[Math.floor(Math.random() * alive.length)] : null;
        const tr = tz ? tz.row : i % ROWS;
        const tx = tz ? tz.x : GRID_ORIGIN_X + (2 + (i % 7)) * CELL_W;
        const ty = gridToPixel(tr, 0).y;
        sim.projectiles.push(
          makeProj(sim, 'popcorn', tr, px.x + 12, px.y - 24, (tx - px.x) * 2.2, (ty - px.y) * 2.2, 65, {
            isLobbed: true,
            aoeRadius: 68,
            splashDamage: 35,
            appliesStun: 0.5,
            targetX: tx,
            targetY: ty,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'zucchini_mortar': {
      const top5 = [...sim.zombies]
        .filter((z) => !z.isDead && !z.underground)
        .sort((a, b) => b.hp + b.armorHp - (a.hp + a.armorHp))
        .slice(0, 5);
      for (const tz of top5) {
        damageZombie(sim, tz, 450, { ignoreShield: true, isZucchiniBonus: true });
        spawnParticles(sim, tz.x, gridToPixel(tz.row, 0).y, '#84cc16', 12, 120);
      }
      soundEngine.playExplosion();
      break;
    }
    case 'sap_peashooter': {
      for (let i = 0; i < 45; i++) {
        sim.projectiles.push(
          makeProj(sim, 'sap_pea', row, px.x + 18 + i * 9, px.y - 8, 520, 0, 35, { appliesSap: 5.0 }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'killer_sunflower': {
      const solarBonus = Math.min(100, Math.floor(sim.sun / 25));
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 1.7 * CELL_W) {
          damageZombie(sim, z, 500 + solarBonus, { ignoreShield: true });
        }
      }
      if (!sim.infiniteSun) sim.sun += 100;
      addFloatingText(sim, px.x, px.y - 38, '+100 ☀', '#fde047');
      soundEngine.playHit();
      break;
    }
    case 'sprouting_avocado': {
      p.avocadoStage = 2;
      p.maxHp = 3500;
      p.hp = 3500;
      if (!sim.infiniteSun) sim.sun += 75;
      addFloatingText(sim, px.x, px.y - 38, '¡Árbol 3500 HP +75 ☀!', '#84cc16');
      break;
    }
    case 'stink_rafflesia': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row) {
          damageZombie(sim, z, 280, { ignoreArmor: true, ignoreShield: true });
          z.stunTimer = Math.max(z.stunTimer, 3.0);
        }
      }
      sim.fumeClouds.push({ kind: 'spore_toxic', x: GRID_ORIGIN_X + 4.5 * CELL_W, y: px.y, radius: 460, life: 0.7, maxLife: 0.7 });
      break;
    }
    case 'drum_beet': {
      for (let k = 0; k < 4; k++) {
        for (const z of sim.zombies) {
          if (!z.isDead && z.row === row) {
            if (z.underground) {
              z.underground = false;
              z.baseSpeed = 22;
            }
            if (isAirborneZombie(z)) z.paragliding = false;
            damageZombie(sim, z, 160, { ignoreShield: true });
          }
        }
      }
      sim.cameraShakeTimer = 0.25;
      sim.cameraShakeIntensity = 5;
      soundEngine.playExplosion();
      break;
    }
    case 'frost_blueberry': {
      for (let i = 0; i < 20; i++) {
        sim.projectiles.push(
          makeProj(sim, 'frost_berry', row, px.x + 16 + i * 10, px.y - 6, 470, 0, 28, {
            isIce: true,
            appliesFrostHit: true,
            bouncesLeft: 1,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'healing_lotus': {
      for (let rr = Math.max(0, row - 1); rr <= Math.min(ROWS - 1, row + 1); rr++) {
        for (let cc = Math.max(0, col - 1); cc <= Math.min(COLS - 1, col + 1); cc++) {
          const nc = sim.grid[rr][cc];
          if (nc.hasWater && !nc.waterPlatform) {
            nc.waterPlatform = createPlantInstance(sim, 'healing_lotus', rr, cc);
          }
          if (nc.inner) nc.inner.hp = nc.inner.maxHp;
          if (nc.outer) nc.outer.hp = nc.outer.maxHp;
          if (nc.waterPlatform) nc.waterPlatform.hp = nc.waterPlatform.maxHp;
        }
      }
      addFloatingText(sim, px.x, px.y - 34, '¡Tapiz 3×3 Curado!', '#f9a8d4');
      break;
    }
    case 'wasabi_root': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row) {
          damageZombie(sim, z, 450, { isFire: true, ignoreShield: true });
          z.x = Math.min(CANVAS_W - 20, z.x + 2.5 * CELL_W);
          z.stunTimer = Math.max(z.stunTimer, 1.5);
        }
      }
      for (let cc = 0; cc < COLS; cc++) {
        const pl = sim.grid[row][cc].inner;
        if (pl) {
          pl.netBindHp = 0;
          pl.chillTimer = 0;
        }
      }
      sim.fumeClouds.push({ kind: 'fire', x: GRID_ORIGIN_X + 4.5 * CELL_W, y: px.y, radius: 460, life: 0.5, maxLife: 0.5 });
      soundEngine.playExplosion();
      break;
    }
    case 'blowgun_bamboo': {
      for (let i = 0; i < 35; i++) {
        sim.projectiles.push(
          makeProj(sim, 'poison_dart', row, px.x + 18 + i * 11, px.y - 8, 560, 0, 35, {
            appliesPoison: true,
            isAntiAirBonus: true,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'seed_watermelon': {
      const lanes = [row - 1, row, row + 1].filter((rr) => rr >= 0 && rr < ROWS);
      for (let i = 0; i < 90; i++) {
        const tr = lanes[i % lanes.length];
        const vy = (tr - row) * 95 + ((i % 5) - 2) * 28;
        sim.projectiles.push(
          makeProj(sim, 'melon_seed', tr, px.x + 20 + Math.floor(i / 3) * 7, px.y - 8, 490, vy, 18),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'tactical_gatling_pea': {
      p.cobCooldown = 0;
      const targets = [...sim.zombies]
        .filter((z) => !z.isDead && !z.underground)
        .sort((a, b) => b.hp + b.armorHp - (a.hp + a.armorHp));
      for (let i = 0; i < 60; i++) {
        const tz = targets.length > 0 ? targets[i % Math.min(targets.length, 4)] : null;
        const tr = tz ? tz.row : row;
        const ty = gridToPixel(tr, 0).y - 8;
        const tx = tz ? tz.x : CANVAS_W;
        const dx = tx - (px.x + 20);
        const dy = ty - (px.y - 8);
        const dist = Math.hypot(dx, dy) || 1;
        sim.projectiles.push(
          makeProj(sim, 'gatling_pea', tr, px.x + 20 + (dx / dist) * (i % 15) * 14, px.y - 8, (dx / dist) * 580, (dy / dist) * 580, 25),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'winter_snowdrop': {
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 2 && Math.abs(z.x - px.x) <= 2.6 * CELL_W) {
          damageZombie(sim, z, 180, { isIce: true, ignoreShield: true });
          z.freezeTimer = Math.max(z.freezeTimer, 3.5);
          z.isFrozenIceBlock = true;
        }
      }
      spawnParticles(sim, px.x, px.y, '#bae6fd', 24, 185);
      break;
    }
    case 'ember_poppy': {
      for (let rr = 0; rr < ROWS; rr++) {
        for (let cc = 0; cc < COLS; cc++) {
          const pl = sim.grid[rr][cc].inner;
          if (pl) pl.chillTimer = 0;
          if (sim.grid[rr][cc].hazard?.kind === 'ice_trail') sim.grid[rr][cc].hazard = null;
        }
      }
      for (let i = 0; i < 16; i++) {
        sim.projectiles.push(
          makeProj(sim, 'ember_petal', row, px.x + (i % 4) * 8, px.y - 14, 440, (i - 8) * 15, 120, {
            isFire: true,
            appliesBurn: true,
            homingMode: 'highest_hp',
          }),
        );
      }
      soundEngine.playExplosion();
      break;
    }
    case 'toxic_belladonna': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row) {
          z.poisonStacks = 4;
          z.poisonTimer = 6.0;
          (z as ZombieInstance & { _belladonnaTagged?: boolean })._belladonnaTagged = true;
          damageZombie(sim, z, 60, { ignoreArmor: true, ignoreShield: true, isBelladonnaPoison: true });
        }
      }
      sim.fumeClouds.push({ kind: 'spore_toxic', x: GRID_ORIGIN_X + 4.5 * CELL_W, y: px.y, radius: 460, life: 0.7, maxLife: 0.7 });
      break;
    }
    case 'prickly_pear_nopal': {
      p.maxHp += 2000;
      p.hp = p.maxHp;
      for (let i = 0; i < 5; i++) {
        sim.projectiles.push(
          makeProj(sim, 'prickly_tuna', row, px.x + 20 + i * 24, px.y - 8, 460, 0, 140, {
            aoeRadius: 68,
            splashDamage: 140,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'lucky_clover': {
      p.cloverCritTimer = 6.0;
      addFloatingText(sim, px.x, px.y - 38, '¡Críticos 100% (6s)!', '#fde047');
      break;
    }
    case 'tear_onion': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row) {
          z.stunTimer = Math.max(z.stunTimer, 3.5);
          z.enraged = false;
          z.tearBlindTimer = Math.max(z.tearBlindTimer ?? 0, 4.0);
        }
      }
      sim.fumeClouds.push({ kind: 'fume', x: GRID_ORIGIN_X + 4.5 * CELL_W, y: px.y, radius: 460, life: 0.6, maxLife: 0.6 });
      break;
    }
    case 'cotton_plant': {
      p.cobCooldown = 0;
      for (let rr = Math.max(0, row - 1); rr <= Math.min(ROWS - 1, row + 1); rr++) {
        for (let cc = Math.max(0, col - 1); cc <= Math.min(COLS - 1, col + 1); cc++) {
          const tp = getPlantAt(sim, rr, cc);
          if (tp) {
            tp.cottonShieldHp = 500;
            tp.maxCottonShieldHp = 500;
          }
        }
      }
      addFloatingText(sim, px.x, px.y - 38, '¡Escudos 3×3 (+500)!', '#f8fafc');
      break;
    }
    case 'dragon_pitaya': {
      for (let i = 0; i < 12; i++) {
        const vy = i % 2 === 0 ? -240 : 240;
        sim.projectiles.push(
          makeProj(sim, 'pitaya_orb', row, px.x + 18 + (i % 4) * 14, px.y - 6, 450, vy, 110, {
            borderBouncesLeft: 3,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'coconut_palm': {
      for (let i = 0; i < 3; i++) {
        sim.projectiles.push(
          makeProj(sim, 'giant_coconut', row, px.x + 22 + i * 28, px.y - 4, 420, 0, 400, {
            isCoconut: true,
            splashDamage: 220,
            aoeRadius: 155,
          }),
        );
      }
      soundEngine.playExplosion();
      break;
    }
    case 'pomegranate_pult': {
      const alive = sim.zombies
        .filter((z) => !z.isDead && !z.underground)
        .sort((a, b) => a.x - b.x);
      for (let i = 0; i < 4; i++) {
        const tz = alive.length > 0 ? alive[i % alive.length] : null;
        const tr = tz ? tz.row : i % ROWS;
        const tx = tz ? tz.x : GRID_ORIGIN_X + 6 * CELL_W;
        const ty = gridToPixel(tr, 0).y;
        const dx = tx - px.x;
        const dy = ty - px.y;
        const dist = Math.hypot(dx, dy) || 1;
        sim.projectiles.push(
          makeProj(sim, 'pomegranate', tr, px.x + 14, px.y - 16, (dx / dist) * 440, (dy / dist) * 440, 140, {
            isLobbed: true,
            isPomegranate: true,
            pierceLeft: 6, // marks 6 ruby seeds each -> 24 total
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'screaming_mandrake': {
      for (const z of sim.zombies) {
        if (!z.isDead) {
          damageZombie(sim, z, 260, { ignoreShield: true });
          z.isFrozenIceBlock = false;
          z.ccImmunityTimer = 0;
          z.confusedTimer = Math.max(z.confusedTimer ?? 0, 4.5);
          z.x = Math.min(CANVAS_W - 20, z.x + 1.5 * CELL_W);
        }
      }
      sim.cameraShakeTimer = 0.3;
      sim.cameraShakeIntensity = 7;
      soundEngine.playExplosion();
      break;
    }
    case 'phoenix_flower': {
      for (let rr = 0; rr < ROWS; rr++) {
        for (const z of sim.zombies) {
          if (!z.isDead && z.row === rr && z.x >= px.x - 30) {
            damageZombie(sim, z, 550, { isFire: true, ignoreShield: true });
            z.burnTimer = 4.0;
            z.burnDps = 25;
          }
        }
        sim.fumeClouds.push({ kind: 'fire', x: GRID_ORIGIN_X + 4.5 * CELL_W, y: gridToPixel(rr, 0).y, radius: 460, life: 0.45, maxLife: 0.45 });
      }
      // Revive any dormant phoenix seeds on board
      for (let rr = 0; rr < ROWS; rr++) {
        for (let cc = 0; cc < COLS; cc++) {
          if (sim.grid[rr][cc].hazard?.kind === 'phoenix_seed' && !sim.grid[rr][cc].inner) {
            sim.grid[rr][cc].hazard = null;
            sim.grid[rr][cc].inner = createPlantInstance(sim, 'phoenix_flower', rr, cc);
          }
        }
      }
      soundEngine.playExplosion();
      break;
    }
    case 'rotobaga': {
      const dirs: Array<[number, number]> = [
        [340, -250],
        [340, 250],
        [-340, -250],
        [-340, 250],
      ];
      for (let w = 0; w < 6; w++) {
        for (const [vx, vy] of dirs) {
          sim.projectiles.push(
            makeProj(sim, 'roto_shot', row, px.x + w * 4, px.y - 6, vx, vy, 45),
          );
        }
      }
      soundEngine.playShoot();
      break;
    }
    case 'red_stinger': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x - 10) {
          damageZombie(sim, z, 600, { ignoreShield: true });
          z.slowAmount = Math.max(z.slowAmount, 0.4);
          z.slowTimer = Math.max(z.slowTimer, 4.0);
        }
      }
      sim.fumeClouds.push({ kind: 'laser_beam', x: px.x + 18, y: px.y - 8, radius: CANVAS_W - px.x, height: 28, life: 0.5, maxLife: 0.5 });
      soundEngine.playZap();
      break;
    }
    case 'akee': {
      for (let rr = 0; rr < ROWS; rr++) {
        const rpx = gridToPixel(rr, col);
        sim.projectiles.push(
          makeProj(sim, 'akee_seed', rr, px.x + 16, rpx.y - 12, 430, 0, 240, {
            isLobbed: true,
            piercing: true,
            pierceLeft: 25,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'snow_pea': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x - 10) {
          z.freezeTimer = Math.max(z.freezeTimer, 2.5);
          z.isFrozenIceBlock = true;
        }
      }
      for (let i = 0; i < 60; i++) {
        sim.projectiles.push(
          makeProj(sim, 'snow_pea', row, px.x + 18 + i * 8, px.y - 8, 520, 0, 25, { isIce: true, appliesSlow: 0.45 }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'chomper': {
      p.chomperChewTimer = 0;
      const victims = sim.zombies
        .filter((z) => !z.isDead && z.row === row && !z.isGargantuar && z.x >= px.x - 20)
        .sort((a, b) => a.x - b.x)
        .slice(0, 3);
      for (const vz of victims) {
        damageZombie(sim, vz, 99999, { ignoreArmor: true, ignoreShield: true });
      }
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x) {
          z.x = Math.min(CANVAS_W - 20, z.x + 2 * CELL_W);
          damageZombie(sim, z, 200, { ignoreShield: true });
        }
      }
      soundEngine.playChomp();
      break;
    }
    case 'cactus': {
      p.permanentEmpowered = true;
      p.hidden = false;
      addFloatingText(sim, px.x, px.y - 38, '¡Espinas 65 Permanentes!', '#4ade80');
      break;
    }
    case 'cold_snapdragon': {
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 2.1 * CELL_W) {
          damageZombie(sim, z, 450, { isIce: true, ignoreShield: true });
          z.freezeTimer = Math.max(z.freezeTimer, 3.5);
          z.isFrozenIceBlock = true;
        }
      }
      spawnParticles(sim, px.x + 30, px.y, '#67e8f9', 24, 180);
      break;
    }
    case 'caulipower': {
      const pool = sim.zombies.filter((z) => !z.isDead && !z.isGargantuar && !z.hypnotized && !z.isZomboss);
      for (let i = 0; i < Math.min(4, pool.length); i++) {
        const idx = Math.floor(Math.random() * pool.length);
        const picked = pool.splice(idx, 1)[0];
        picked.hypnotized = true;
        picked.confusedTimer = 0;
        addFloatingText(sim, picked.x, gridToPixel(picked.row, 0).y - 26, '¡Hipnosis!', '#f472b6');
      }
      soundEngine.playWarp();
      break;
    }
    case 'hypno_shroom': {
      p.plantFoodTimer = 999; // Gargantuar conversion on first bite
      addFloatingText(sim, px.x, px.y - 36, '¡Conversión Zombistein!', '#f472b6');
      break;
    }
    case 'holly_barrier': {
      p.charges = 3;
      p.maxHp += 1200;
      p.hp += 1200;
      for (let i = 0; i < 3; i++) {
        sim.projectiles.push(
          makeProj(sim, 'holly_berry', row, px.x + 20 + i * 24, px.y - 8, 460, 0, 180, { pushbackPx: 0.75 * CELL_W }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'peanut': {
      p.permanentEmpowered = true;
      p.maxHp = Math.max(p.maxHp, 4000);
      p.hp = p.maxHp;
      for (let i = 0; i < 60; i++) {
        sim.projectiles.push(makeProj(sim, 'pea', row, px.x + 18 + i * 8, px.y - 8, 520, 0, 20));
      }
      soundEngine.playShoot();
      break;
    }
    case 'sap_fling': {
      for (let k = 0; k < 15; k++) {
        const rr = Math.floor(Math.random() * ROWS);
        const cc = Math.floor(Math.random() * COLS);
        if (!sim.grid[rr][cc].hazard || sim.grid[rr][cc].hazard?.kind === 'sap_puddle') {
          sim.grid[rr][cc].hazard = { kind: 'sap_puddle', hp: 999, maxHp: 999, timer: 14.0 };
        }
      }
      break;
    }
    case 'pokra': {
      for (let i = 0; i < 8; i++) {
        sim.projectiles.push(
          makeProj(sim, 'pokra_stinger', row, px.x + 20 + i * 16, px.y - 6, 520, 0, 105, {
            piercing: true,
            pierceLeft: 20,
            appliesSlow: 0.2,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'steam_potato': {
      p.maxHp = Math.max(p.maxHp, 6000);
      p.hp += 2000;
      sim.fumeClouds.push({ kind: 'steam', x: px.x + 360, y: px.y, radius: 420, life: 0.75, maxLife: 0.75 });
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x) {
          z.x = Math.min(CANVAS_W - 20, z.x + 120);
          damageZombie(sim, z, 900, { ignoreShield: true });
        }
      }
      soundEngine.playSpore();
      break;
    }
    case 'mecha_pea': {
      p.cobCooldown = 0;
      const targets = [...sim.zombies]
        .filter((z) => !z.isDead && !z.hypnotized && !z.isZomboss && !z.isIllusion)
        .sort((a, b) => b.hp + b.armorHp + b.shieldHp - (a.hp + a.armorHp + a.shieldHp))
        .slice(0, 2);
      for (let k = 0; k < targets.length; k++) {
        spawnAlliedZombieClone(sim, targets[k].id, row, px.x + 28 + k * 22);
      }
      for (let i = 0; i < 25; i++) {
        sim.projectiles.push(makeProj(sim, 'pea', row, px.x + 18 + i * 9, px.y - 8, 520, 0, 28));
      }
      soundEngine.playWarp();
      break;
    }
    case 'metal_lettuce': {
      p.hp = p.maxHp;
      break;
    }
    case 'bulwark_baobab': {
      p.hp = p.maxHp;
      p.shadowShieldHp = (p.shadowShieldHp ?? 0) + 6000;
      p.plantFoodTimer = 10.0;
      addFloatingText(sim, px.x, px.y - 38, '¡Corteza +6000 HP!', '#4ade80');
      break;
    }
    case 'gloom_shroom': {
      sim.fumeClouds.push({ kind: 'spore_toxic', x: px.x, y: px.y, radius: 170, life: 0.65, maxLife: 0.65 });
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 1.75 * CELL_W) {
          damageZombie(sim, z, 450, { ignoreShield: true });
        }
      }
      soundEngine.playSpore();
      break;
    }
    case 'twin_chili_shooter': {
      for (let rr = Math.max(0, row - 1); rr <= Math.min(ROWS - 1, row + 1); rr++) {
        for (let cc = Math.max(0, col - 1); cc <= Math.min(COLS - 1, col + 1); cc++) {
          const hz = sim.grid[rr][cc].hazard;
          if (hz && (hz.kind === 'ice_trail' || hz.kind === 'frost_floor')) sim.grid[rr][cc].hazard = null;
          const pl = sim.grid[rr][cc].inner;
          if (pl) pl.chillTimer = 0;
        }
      }
      for (let i = 0; i < 18; i++) {
        const laneOff = (i % 3) - 1;
        const tr = Math.max(0, Math.min(ROWS - 1, row + laneOff));
        sim.projectiles.push(
          makeProj(sim, 'chili_flame', tr, px.x + 18 + Math.floor(i / 3) * 14, gridToPixel(tr, col).y - 6, 480, laneOff * 35, 60, {
            isFire: true,
            iceBonus: 1.5,
          }),
        );
      }
      soundEngine.playExplosion();
      break;
    }
    case 'dream_mist_orchid': {
      for (const z of sim.zombies) {
        if (!z.isDead && !z.hypnotized) {
          z.confusedTimer = Math.max(z.confusedTimer ?? 0, 5.0);
          if (z.ccImmunityTimer <= 0) {
            z.slowAmount = Math.max(z.slowAmount, 0.45);
            z.slowTimer = Math.max(z.slowTimer, 6.0);
          }
        }
      }
      sim.fumeClouds.push({ kind: 'fume', x: CANVAS_W * 0.55, y: px.y, radius: 420, life: 0.75, maxLife: 0.75 });
      soundEngine.playWarp();
      break;
    }
    case 'agave_boomerang': {
      for (let k = 0; k < 3; k++) {
        sim.projectiles.push(
          makeProj(sim, 'agave_boomerang', row, px.x + 18 + k * 14, px.y - 6, 460, (k - 1) * 90, 95, {
            bounceChainDiagonal: true,
            bouncesLeft: 8,
            bounceCount: 0,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'thistle_down': {
      for (let k = 0; k < 12; k++) {
        const tr = k % ROWS;
        sim.projectiles.push(
          makeProj(sim, 'thistle_down', tr, px.x + 16 + (k % 3) * 10, gridToPixel(tr, col).y - 6, 460, 0, 55, {
            isAntiAirBonus: true,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'pulse_lotus': {
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row) {
          damageZombie(sim, z, 180, { ignoreShield: true });
          z.x = Math.min(CANVAS_W - 20, z.x + 3 * CELL_W);
          if (z.ccImmunityTimer <= 0) z.stunTimer = Math.max(z.stunTimer, 1.5);
        }
      }
      soundEngine.playLotusPush();
      break;
    }
    case 'bramble_peashooter': {
      for (let i = 0; i < 15; i++) {
        sim.projectiles.push(
          makeProj(sim, 'bramble_seed', row, px.x + 18 + i * 12, px.y - 6, 510, 0, 35, { leavesBramble: true }),
        );
      }
      for (let cc = col + 1; cc < COLS; cc++) {
        if (!sim.grid[row][cc].hazard) {
          sim.grid[row][cc].hazard = { kind: 'bramble_thorns', hp: 999, maxHp: 999, timer: 6.0 };
        }
      }
      soundEngine.playShoot();
      break;
    }
    case 'eclipse_sunflower': {
      if (!sim.infiniteSun) sim.sun += 150;
      for (let k = 0; k < 3; k++) {
        spawnCoinOrb(sim, px.x + (k - 1) * 20, px.y - 10, 'gold');
      }
      addFloatingText(sim, px.x, px.y - 38, '+150 ☀ +3 Oro!', '#fde047');
      break;
    }
    case 'aloe_sap_healer': {
      for (let rr = Math.max(0, row - 1); rr <= Math.min(ROWS - 1, row + 1); rr++) {
        for (let cc = Math.max(0, col - 1); cc <= Math.min(COLS - 1, col + 1); cc++) {
          const tp = getPlantAt(sim, rr, cc);
          if (tp) {
            tp.hp = tp.maxHp;
            tp.chillTimer = 0;
            tp.stunTimer = 0;
            tp.blindTimer = 0;
            tp.netBindHp = 0;
            tp.shadowShieldHp = (tp.shadowShieldHp ?? 0) + 500;
          }
        }
      }
      soundEngine.playHeal();
      addFloatingText(sim, px.x, px.y - 36, '¡Savia 3×3 +500!', '#34d399');
      break;
    }
    case 'mandrake_root': {
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 1.85 * CELL_W) {
          z.pinnedTimer = Math.max(z.pinnedTimer ?? 0, 4.0);
          z.armorHp = Math.floor(z.armorHp * 0.5);
          damageZombie(sim, z, 240, { ignoreArmor: true, ignoreShield: true });
        }
      }
      soundEngine.playSmash();
      break;
    }
    case 'electric_dragon_mouth': {
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && z.x >= px.x - 15 && z.x <= px.x + 3.2 * CELL_W) {
          damageZombie(sim, z, 650, { isElectric: true, ignoreShield: true });
          if (z.ccImmunityTimer <= 0) z.stunTimer = Math.max(z.stunTimer, 2.0);
        }
      }
      sim.lightningArcs.push({
        points: [
          { x: px.x + 15, y: px.y },
          { x: px.x + 2.5 * CELL_W, y: px.y },
        ],
        color: '#38bdf8',
        life: 0.4,
        maxLife: 0.4,
      });
      soundEngine.playZap();
      break;
    }
    case 'splinter_bamboo': {
      for (let i = 0; i < 24; i++) {
        sim.projectiles.push(
          makeProj(sim, 'splinter_bamboo', row, px.x + 18 + i * 10, px.y - 6, 560, 0, 32, {
            piercing: true,
            pierceLeft: 99,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'crystal_sunflower': {
      if (!sim.infiniteSun) sim.sun += 200;
      p.hp = p.maxHp;
      p.shadowShieldHp = 1200;
      addFloatingText(sim, px.x, px.y - 38, '+200 ☀ Cúpula 1200!', '#fef08a');
      break;
    }
    case 'spiky_pinecone': {
      for (const dr of [-1, 0, 1]) {
        const tr = Math.max(0, Math.min(rows - 1, row + dr));
        const laneY = simGridToPixel(sim, tr, col).y;
        for (const z of sim.zombies) {
          if (!z.isDead && z.row === tr && z.x >= px.x - 20) {
            damageZombie(sim, z, 280, { ignoreShield: true });
          }
        }
        spawnParticles(sim, px.x + 120, laneY, '#92400e', 12, 130);
      }
      soundEngine.playSmash();
      break;
    }
    case 'mist_hydrangea': {
      for (const z of sim.zombies) {
        if (!z.isDead && !z.hypnotized) {
          z.soakedTimer = Math.max(z.soakedTimer, 6.0);
          (z as ZombieInstance & { mistSlowTimer?: number }).mistSlowTimer = 6.0;
          if (z.ccImmunityTimer <= 0 && z.id !== 'zomboni' && z.id !== 'garg_frost') {
            z.slowAmount = Math.max(z.slowAmount, 0.55);
            z.slowTimer = Math.max(z.slowTimer, 6.0);
          }
          if (
            z.id === 'torch_explorer' ||
            z.id === 'fire_breather_zombie' ||
            z.id === 'spring_rocket_pyro' ||
            z.id === 'carnival_torch_juggler' ||
            z.id === 'dynamite_sapper' ||
            z.id === 'pirate_powder_gunner'
          ) {
            z.releasedSubUnits = true;
            z.allStarCharged = false;
          }
        }
      }
      soundEngine.playHeal();
      break;
    }
    case 'iron_thistle': {
      for (let i = 0; i < 10; i++) {
        sim.projectiles.push(
          makeProj(sim, 'iron_thistle', row, px.x + 20 + i * 16, px.y - 6, 540, 0, 95, {
            piercing: true,
            pierceLeft: 6,
            armorBonusMult: 1.6,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'acid_pitcher_plant': {
      for (let dc = 1; dc <= 3; dc++) {
        const tc = Math.min(COLS - 1, col + dc);
        sim.grid[row][tc].hazard = { kind: 'acid_pool', hp: 999, maxHp: 999, timer: 12.0 };
      }
      for (const z of sim.zombies) {
        if (!z.isDead && z.row === row && z.x >= px.x && z.x <= px.x + 3.6 * CELL_W) {
          z.shieldHp = 0;
          damageZombie(sim, z, 250, { ignoreArmor: true, ignoreShield: true });
        }
      }
      soundEngine.playAcid();
      break;
    }
    case 'goo_nut': {
      p.hp = p.maxHp;
      p.shadowShieldHp = (p.shadowShieldHp ?? 0) + 6000;
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 1.85 * CELL_W) {
          z.poisonStacks = Math.max(z.poisonStacks, 3);
          z.poisonTimer = 6.0;
          if (z.ccImmunityTimer <= 0) {
            z.slowAmount = Math.max(z.slowAmount, 0.45);
            z.slowTimer = Math.max(z.slowTimer, 5.0);
          }
        }
      }
      soundEngine.playAcid();
      break;
    }
    case 'goo_dragon_mouth': {
      for (let dr = -1; dr <= 1; dr++) {
        const tr = row + dr;
        if (tr < 0 || tr >= rows) continue;
        for (let dc = 1; dc <= 3; dc++) {
          const tc = Math.min(COLS - 1, col + dc);
          if (!sim.grid[tr][tc].hazard) {
            sim.grid[tr][tc].hazard = { kind: 'acid_pool', hp: 999, maxHp: 999, timer: 6.0 };
          }
        }
      }
      for (const z of sim.zombies) {
        if (!z.isDead && Math.abs(z.row - row) <= 1 && z.x >= px.x && z.x <= px.x + 3.5 * CELL_W) {
          damageZombie(sim, z, 320, { ignoreArmor: true, ignoreShield: true });
          z.poisonStacks = 3;
          z.poisonTimer = 5.0;
        }
      }
      soundEngine.playAcid();
      break;
    }
    case 'parsley': {
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.4));
      for (const z of sim.zombies) {
        if (!z.isDead && !z.hypnotized && z.row === row && Math.abs(z.x - px.x) <= 2.3 * CELL_W) {
          damageZombie(sim, z, 540, { ignoreShield: true });
          const wsZ = z.customWorkshopId ? getWorkshopZombie(z.customWorkshopId) : undefined;
          if (!wsZ?.immunities.knockbackImmune) {
            z.x = Math.min(CANVAS_W - 20, Math.max(GRID_ORIGIN_X, z.x + (z.x >= px.x ? 1 : -1) * 0.5 * CELL_W));
          }
        }
      }
      sim.fumeClouds.push({ kind: 'thyme', x: px.x, y: px.y, radius: 165, life: 0.38, maxLife: 0.38 });
      spawnParticles(sim, px.x, px.y, '#22c55e', 18, 140);
      addFloatingText(sim, px.x, px.y - 34, '¡Torbellino +HP!', '#4ade80');
      soundEngine.playSmash();
      break;
    }
    case 'cilantro': {
      for (let i = 0; i < 18; i++) {
        sim.projectiles.push(
          makeProj(sim, 'cilantro_leaf', row, px.x + 18 + i * 10, px.y - 6, 620, 0, 48, {
            piercing: true,
            pierceLeft: 99,
            ignoreArmor: true,
            ignoreShield: true,
          }),
        );
      }
      soundEngine.playShoot();
      break;
    }
    case 'ultimate_snapdragon': {
      const lanes = p.ultimateDragonLanes ?? pickThreeUniqueDragonElements();
      for (let off = -1; off <= 1; off++) {
        const tr = row + off;
        if (tr < 0 || tr >= rows) continue;
        fireUltimateDragonElement(sim, tr, col, px.x, lanes[off + 1], true, 1);
      }
      addFloatingText(sim, px.x, px.y - 36, '¡Tridente Dragón!', '#fbbf24');
      break;
    }
    case 'acid_pineapple': {
      for (const z of sim.zombies) {
        if (!z.isDead && !z.hypnotized && Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 2.5 * CELL_W) {
          damageZombie(sim, z, 360, { ignoreShield: true });
          z.acidCorrodeTimer = Math.max(z.acidCorrodeTimer ?? 0, 8.0);
          z.customPoisonDps = Math.max(z.customPoisonDps ?? 0, 22);
          z.customPoisonTimer = Math.max(z.customPoisonTimer ?? 0, 5.0);
        }
      }
      sim.fumeClouds.push({ kind: 'spore_toxic', x: px.x + 40, y: px.y, radius: 195, life: 0.45, maxLife: 0.45 });
      spawnParticles(sim, px.x + 30, px.y, '#a3e635', 22, 160);
      addFloatingText(sim, px.x, px.y - 34, '¡Ácido 3×3 (+30%)!', '#bef264');
      soundEngine.playAcid();
      break;
    }
    case 'gloomy_orchid': {
      for (const z of sim.zombies) {
        if (!z.isDead && !z.hypnotized && z.row === row && z.x >= px.x - 15) {
          damageZombie(sim, z, 240, { ignoreShield: true });
          if (z.ccImmunityTimer <= 0 && z.id !== 'zomboni' && z.id !== 'garg_frost') {
            z.slowAmount = Math.max(z.slowAmount, 0.65);
            z.slowTimer = Math.max(z.slowTimer, 7.0);
          }
        }
      }
      sim.fumeClouds.push({ kind: 'lavender_mist', x: px.x + 170, y: px.y, radius: 220, life: 0.5, maxLife: 0.5 });
      soundEngine.playHeal();
      break;
    }
    case 'golden_tomato': {
      if (!sim.infiniteSun) {
        for (let k = 0; k < 4; k++) {
          sim.suns.push({
            uid: allocUid(sim),
            x: px.x + (k - 1.5) * 20,
            y: px.y - 16,
            targetY: px.y + 18,
            amount: 50,
            lifetime: 0,
            maxLifetime: 12,
            fromSky: false,
            collected: false,
            collectProgress: 0,
          });
        }
      }
      if (col + 1 < COLS) {
        const front = getPlantAt(sim, row, col + 1);
        if (front) {
          front.hp = front.maxHp;
          front.chillTimer = 0;
          front.stunTimer = 0;
          const fpx = gridToPixel(row, col + 1);
          spawnParticles(sim, fpx.x, fpx.y - 8, '#fde047', 16, 100);
          addFloatingText(sim, fpx.x, fpx.y - 30, '¡Curación 100%!', '#fde047');
        }
      }
      addFloatingText(sim, px.x, px.y - 38, '+200 ☀ Dorado!', '#facc15');
      soundEngine.playHeal();
      break;
    }
    case 'ghost_pepper': {
      for (const z of sim.zombies) {
        if (
          !z.isDead &&
          !z.hypnotized &&
          ((z.row === row && z.x >= px.x - 1.5 * CELL_W) ||
            (Math.abs(z.row - row) <= 1 && Math.abs(z.x - px.x) <= 1.8 * CELL_W))
        ) {
          damageZombie(sim, z, 520, { isFire: true, ignoreArmor: true, ignoreShield: true });
          z.burnTimer = Math.max(z.burnTimer ?? 0, 4.0);
          z.burnDps = Math.max(z.burnDps ?? 0, 35);
        }
      }
      sim.fumeClouds.push({ kind: 'spectral_fire', x: px.x + 120, y: px.y, radius: 220, life: 0.5, maxLife: 0.5 });
      spawnParticles(sim, px.x, px.y, '#38bdf8', 20, 150);
      soundEngine.playExplosion();
      break;
    }
    case 'electric_rose': {
      for (const dr of [-1, 0, 1]) {
        const tr = row + dr;
        if (tr < 0 || tr >= rows) continue;
        const ty = simGridToPixel(sim, tr, col).y - 6;
        for (let k = 0; k < 4; k++) {
          sim.projectiles.push(
            makeProj(sim, 'electric_thorn', tr, px.x + 20 + k * 14, ty, 520, dr * 18, 75, {
              isElectric: true,
              chainElectric: true,
              splitElectricOnHit: true,
              aoeRadius: 80,
              splashDamage: 40,
            }),
          );
        }
      }
      soundEngine.playZap();
      break;
    }
    case 'whip_ivy': {
      for (const z of sim.zombies) {
        if (!z.isDead && !z.hypnotized && z.row === row && z.x >= px.x - 20 && z.x <= px.x + 3.2 * CELL_W) {
          damageZombie(sim, z, 420, { ignoreShield: true });
          const wsZ = z.customWorkshopId ? getWorkshopZombie(z.customWorkshopId) : undefined;
          if (!wsZ?.immunities.knockbackImmune) {
            z.x = Math.min(CANVAS_W - 20, z.x + 1.6 * CELL_W);
          }
        }
      }
      sim.fumeClouds.push({ kind: 'dragon_wind', x: px.x + 120, y: px.y, radius: 170, life: 0.35, maxLife: 0.35 });
      spawnParticles(sim, px.x + 90, px.y, '#4ade80', 18, 140);
      soundEngine.playSmash();
      break;
    }
    case 'lavender': {
      for (const dr of [-1, 0, 1]) {
        const tr = row + dr;
        if (tr < 0 || tr >= rows) continue;
        const ty = simGridToPixel(sim, tr, col).y - 6;
        sim.projectiles.push(
          makeProj(sim, 'lavender_burst', tr, px.x + 22, ty, 560, 0, 220, {
            piercing: true,
            pierceLeft: 99,
            ignoreShield: true,
          }),
        );
        sim.fumeClouds.push({ kind: 'lavender_mist', x: px.x + 150, y: ty, radius: 165, life: 0.42, maxLife: 0.42 });
      }
      soundEngine.playShoot();
      break;
    }
    default: {
      // Tactical & Botanical & Expansion universal burst matching plant profile
      const burstDmg = Math.max(300, p.maxHp > 1000 ? 0 : 450);
      p.hp = p.maxHp;
      if (burstDmg > 0) {
        for (const z of sim.zombies) {
          if (!z.isDead && Math.abs(z.row - row) <= 1 && z.x >= px.x - 80 && z.x <= px.x + 360) {
            damageZombie(sim, z, burstDmg, { ignoreArmor: p.id === 'dodder_link' });
            if (p.id === 'polar_gentian' || p.id === 'frost_mint') z.freezeTimer = Math.max(z.freezeTimer, 3.5);
            if (p.id === 'catapult_liana' || p.id === 'floral_mill' || p.id === 'wind_reed' || p.id === 'spring_onion') {
              z.x = Math.min(CANVAS_W - 20, z.x + 240);
            }
            if (p.id === 'venom_nettle') {
              z.poisonStacks = 3;
              z.poisonTimer = 5.0;
            }
            if (p.id === 'rune_thistle') z.silencedTimer = Math.max(z.silencedTimer, 6.0);
            if (p.id === 'confetti_pop' || p.id === 'sonic_bell') z.stunTimer = Math.max(z.stunTimer, 3.0);
          }
        }
      }
      if (p.id === 'capacitor_nopal') {
        for (const z of sim.zombies) {
          if (!z.isDead && z.row === row) damageZombie(sim, z, 540, { ignoreArmor: true });
        }
      }
      if (p.id === 'rhizome_clover' && !sim.infiniteSun) {
        sim.sun += 100;
      }
      break;
    }
  }
  return true;
}

function isAirborneZombie(z: ZombieInstance): boolean {
  if (
    z.id === 'zombie_wasp' ||
    z.id === 'jet_aviator_zombie' ||
    z.id === 'zombie_falcon' ||
    z.id === 'scanner_drone_zombie' ||
    z.flyingHeight
  ) {
    return true;
  }
  if (z.paragliding) return true;
  if (z.vaultingTimer > 0) return true;
  if ((z.airborneTimer ?? 0) > 0) return true;
  return false;
}

function stripMetalFromZombie(sim: GameSimulationState, z: ZombieInstance): boolean {
  let did = false;
  if (z.armorHp > 0 && (z.armorType === 'bucket' || z.armorType === 'helmet')) {
    z.armorHp = 0;
    did = true;
  }
  if (z.shieldHp > 0 && (z.armorType === 'plate' || z.armorType === 'shield')) {
    z.shieldHp = 0;
    did = true;
  }
  if (z.hasPole) {
    z.hasPole = false;
    z.baseSpeed = 22;
    did = true;
  }
  if (did) {
    const zy = simGridToPixel(sim, z.row, 0).y;
    sim.brokenArmors.push({
      x: z.x,
      y: zy - 44,
      vx: -90,
      vy: -140,
      rot: 0,
      vrot: -8,
      kind: z.armorType ?? 'bucket',
      life: 0.85,
    });
  }
  return did;
}

function findRandomFreeCell(sim: GameSimulationState, plantId: PlantId): { row: number; col: number } | null {
  const { rows } = getSimGridMetrics(sim);
  const free: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      if (canPlantAt(sim, plantId, r, c)) free.push({ row: r, col: c });
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(Math.random() * free.length)];
}

function makeProj(
  sim: GameSimulationState,
  kind: Projectile['kind'],
  row: number,
  x: number,
  y: number,
  vx: number,
  vy: number,
  damage: number,
  extra: Partial<Projectile> = {},
): Projectile {
  const reused = projectilePool.pop();
  if (reused) {
    for (const k of Object.keys(reused) as Array<keyof Projectile>) {
      delete (reused as unknown as Record<string, unknown>)[k];
    }
    Object.assign(reused, {
      uid: allocUid(sim),
      kind,
      row,
      x,
      y,
      vx,
      vy,
      damage,
      piercing: false,
      pierceLeft: 1,
      appliesPoison: false,
      aoeRadius: 0,
      hitUids: [],
      ...extra,
    });
    return reused;
  }
  return {
    uid: allocUid(sim),
    kind,
    row,
    x,
    y,
    vx,
    vy,
    damage,
    piercing: false,
    pierceLeft: 1,
    appliesPoison: false,
    aoeRadius: 0,
    hitUids: [],
    ...extra,
  };
}

function spawnStarVolley(sim: GameSimulationState, row: number, x: number, y: number, dmg: number): void {
  const dirs: Array<[number, number]> = [
    [0, -340],
    [0, 340],
    [-340, 0],
    [290, -180],
    [290, 180],
  ];
  for (const [vx, vy] of dirs) {
    sim.projectiles.push(makeProj(sim, 'star', row, x, y, vx, vy, dmg));
  }
}

function triggerLightningChain(
  sim: GameSimulationState,
  sourceRow: number,
  sourceX: number,
  baseDamage: number,
  maxJumps: number,
): void {
  const candidates = sim.zombies
    .filter((z) => !z.isDead && Math.abs(z.row - sourceRow) <= 1 && z.x >= sourceX - 40)
    .sort((a, b) => a.x - b.x);
  if (candidates.length === 0) return;

  const points: Array<{ x: number; y: number }> = [{ x: sourceX, y: simGridToPixel(sim, sourceRow, 0).y - 12 }];
  const picked = candidates.slice(0, maxJumps);
  for (const z of picked) {
    const mult = z.id === 'zombie_chicken' || z.id === 'zombie_wasp' ? 3 : 1;
    damageZombie(sim, z, baseDamage * mult, { isElectric: true });
    points.push({ x: z.x, y: simGridToPixel(sim, z.row, 0).y - 18 });
  }
  sim.lightningArcs.push({ points, color: '#7dd3fc', life: 0.25, maxLife: 0.25 });
  soundEngine.playZap();
}

export function advanceWaveEarly(sim: GameSimulationState): boolean {
  if (sim.phase !== 'playing' || sim.mode !== 'campaign') return false;
  if (sim.battleTime <= 15.0) return false;
  if (sim.zombies.some((z) => !z.isDead && !z.hypnotized) || sim.spawnQueue.length === 0) return false;

  const nextTime = sim.spawnQueue[0].time;
  if (nextTime > sim.battleTime) {
    const shift = nextTime - sim.battleTime - 0.1;
    for (const w of sim.spawnQueue) {
      w.time = Math.max(sim.battleTime, w.time - shift);
    }
    if (!sim.infiniteSun) {
      sim.sun += 25;
      addFloatingText(sim, CANVAS_W / 2, 110, '+25 ☀ Adelanto de Oleada', '#fde047', 1.4);
    }
    soundEngine.playSun();
    return true;
  }
  return false;
}

export function compactInPlace<T>(arr: T[], keep: (item: T) => boolean): void {
  let writeIdx = 0;
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    if (keep(item)) {
      if (writeIdx !== i) arr[writeIdx] = item;
      writeIdx++;
    }
  }
  arr.length = writeIdx;
}

const ROW_BUCKETS: ZombieInstance[][] = Array.from({ length: 6 }, () => []);

// ==========================================
// MAIN SIMULATION STEP
// ==========================================
export function stepSimulation(sim: GameSimulationState, rawDt: number): void {
  if (sim.phase !== 'playing') return;
  const clampedDt = Math.min(rawDt, 0.05);
  const dt = clampedDt * sim.simulationSpeed;
  if (dt <= 0) return;

  const { rows, originY, cellH } = getSimGridMetrics(sim);

  // Last Stand preparation phase freezes combat & wave clock until player starts
  if (sim.planningPhase) {
    for (let i = sim.particles.length - 1; i >= 0; i--) {
      const pt = sim.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.life <= 0) sim.particles.splice(i, 1);
    }
    for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
      const ft = sim.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 28 * dt;
      if (ft.life <= 0) sim.floatingTexts.splice(i, 1);
    }
    return;
  }

  sim.battleTime += dt;
  sim.graceTimer = Math.max(0, 12.0 - sim.battleTime);
  if (sim.globalHasteTimer > 0) sim.globalHasteTimer = Math.max(0, sim.globalHasteTimer - dt);
  if (sim.globalLightTimer > 0) sim.globalLightTimer = Math.max(0, sim.globalLightTimer - dt);
  if (sim.flagBannerTimer > 0) sim.flagBannerTimer = Math.max(0, sim.flagBannerTimer - dt);
  if (sim.cameraShakeTimer > 0) sim.cameraShakeTimer = Math.max(0, sim.cameraShakeTimer - dt);
  if ((sim.blackoutFogTimer ?? 0) > 0) sim.blackoutFogTimer = Math.max(0, (sim.blackoutFogTimer ?? 0) - dt);

  // Weather cycle (Level 8 Chaos runs 2x faster & longer)
  const chaosWeatherCooldown = sim.levelMode === 'chaos' ? 13 : 26;
  const chaosWeatherDur = sim.levelMode === 'chaos' ? 10.0 : 8.0;
  if (sim.weatherEvent !== 'none') {
    if (sim.activeWeather) {
      sim.activeWeatherDuration -= dt;
      if (sim.activeWeatherDuration <= 0) {
        sim.activeWeather = null;
        sim.weatherTimer = chaosWeatherCooldown;
      }
    } else {
      sim.weatherTimer -= dt;
      if (sim.weatherTimer <= 0) {
        sim.activeWeather = sim.weatherEvent;
        sim.activeWeatherDuration = chaosWeatherDur;
        if (sim.weatherEvent === 'wind_gust') {
          soundEngine.playWind();
          addFloatingText(sim, CANVAS_W / 2, 115, '¡Ráfaga de Viento!', '#bae6fd', 1.8);
        } else if (sim.weatherEvent === 'solar_surge' && !sim.infiniteSun) {
          for (let i = 0; i < 2; i++) {
            sim.suns.push(allocSunOrb(sim, GRID_ORIGIN_X + 180 + i * 320, 50, 220 + i * 140, 50, true, 10));
          }
        }
      }
    }
  }

  // Conveyor Belt card delivery (Level 9, no sun economy)
  if (sim.isConveyor && sim.conveyorQueue && sim.conveyorPool && sim.conveyorPool.length > 0) {
    sim.conveyorTimer = (sim.conveyorTimer ?? 2.5) - dt;
    if (sim.conveyorTimer <= 0) {
      sim.conveyorTimer = 3.2;
      if (sim.conveyorQueue.length < 8) {
        const pick = sim.conveyorPool[Math.floor(Math.random() * sim.conveyorPool.length)];
        sim.conveyorQueue.push(pick);
      }
    }
  }

  // Sky Sun (day 9.5s, twilight 16s, night 0, disabled in Last Stand & Conveyor or Workshop 'none')
  const allowSkySun =
    sim.skySunRateMode !== 'none' &&
    (sim.skySunRateMode === 'fast' ||
      sim.skySunRateMode === 'slow' ||
      (sim.timeOfDay !== 'night' && sim.levelMode !== 'last_stand' && !sim.isConveyor));
  if (allowSkySun && !sim.isConveyor) {
    sim.skySunTimer -= dt;
    if (sim.skySunTimer <= 0) {
      sim.skySunTimer =
        sim.skySunRateMode === 'fast'
          ? 5.0
          : sim.skySunRateMode === 'slow'
          ? 16.0
          : sim.timeOfDay === 'day'
          ? 9.5
          : 16.0;
      const colX = GRID_ORIGIN_X + 60 + Math.random() * (COLS * CELL_W - 120);
      const targetY = originY + 50 + Math.random() * Math.max(80, rows * cellH - 100);
      sim.suns.push(allocSunOrb(sim, colX, 35, targetY, 50, true, 10));
    }
  }

  // Seed slot cooldowns (Chrono Sage accelerates cooldowns -30%)
  let hasChronoSage = false;
  for (let rr = 0; rr < rows && !hasChronoSage; rr++) {
    for (let cc = 0; cc < COLS; cc++) {
      if (sim.grid[rr]?.[cc]?.inner?.id === 'chrono_sage') {
        hasChronoSage = true;
        break;
      }
    }
  }
  const chronoSlow =
    (sim.zombies.some((z) => !z.isDead && z.id === 'chrono_saboteur') ? 0.6 : 1.0) *
    (hasChronoSage ? 1.3 : 1.0) *
    (sim.workshopSeedRechargeMult ?? 1.0);
  for (const slot of sim.seedSlots) {
    if (slot.cooldownRemaining > 0) {
      slot.cooldownRemaining = Math.max(0, slot.cooldownRemaining - dt * chronoSlow);
    }
  }

  // Universal First-Zombie Death Gate:
  if (sim.mode === 'campaign' && !sim.firstZombieRuleDisabled && sim.firstZombieSpawned && !sim.firstZombieDefeated) {
    const firstZ = sim.zombies.find((z) => z.uid === sim.firstZombieUid);
    if (!firstZ || firstZ.isDead || firstZ.hypnotized) {
      sim.firstZombieDefeated = true;
      sim.firstZombieUid = null;
      if (sim.spawnQueue.length > 0) {
        const nextScheduled = sim.spawnQueue[0].time;
        const desiredNext = sim.battleTime + 3.0;
        if (desiredNext > nextScheduled) {
          const shift = desiredNext - nextScheduled;
          for (const queued of sim.spawnQueue) {
            queued.time = Number((queued.time + shift).toFixed(2));
          }
        }
      }
    }
  }

  // Wave Spawner (campaign) with Runtime Anti-Spam WaveDirector Guard
  const allowWaveSpawner = sim.firstZombieRuleDisabled || !sim.firstZombieSpawned || Boolean(sim.firstZombieDefeated);
  while (allowWaveSpawner && sim.spawnQueue.length > 0 && sim.spawnQueue[0].time <= sim.battleTime) {
    const entry: WaveSpawnEntry = sim.spawnQueue[0];
    const def = resolveEnemyDef(entry.enemyId);
    const isBoxer = entry.enemyId === 'boxer_zombie';
    const isTitan = Boolean(def?.isGargantuar || entry.enemyId === 'cyber_titan_zombie');
    const isElite = (def?.threatCost ?? 1) >= 7;

    if (isBoxer) {
      const aliveBoxers = sim.zombies.filter((z) => !z.isDead && z.id === 'boxer_zombie').length;
      if (aliveBoxers >= 2 || sim.battleTime - sim.lastBoxerSpawnTime < 9.0) {
        entry.time = sim.battleTime + 2.0;
        sim.spawnQueue.sort((a, b) => a.time - b.time);
        break;
      }
    }
    const isEntryZomboss = Boolean(def?.isZomboss);
    if (isTitan && !isEntryZomboss) {
      const aliveTitans = sim.zombies.filter((z) => !z.isDead && z.isGargantuar && !z.isZomboss).length;
      if (aliveTitans >= 2 || sim.battleTime - sim.lastGargSpawnTime < 10.0) {
        entry.time = sim.battleTime + 2.0;
        sim.spawnQueue.sort((a, b) => a.time - b.time);
        break;
      }
    }

    sim.spawnQueue.shift();

    // Pick balanced lane respecting cooldowns & avoiding active elite stacking
    let row = entry.row !== undefined ? Math.max(0, Math.min(rows - 1, entry.row)) : Math.floor(Math.random() * rows);
    if (isEntryZomboss) {
      row = Math.floor(rows / 2);
    } else if (entry.row === undefined) {
      let bestRow = row;
      let bestScore = Infinity;
      for (let r = 0; r < rows; r++) {
        const aliveInRow = sim.zombies.filter((z) => !z.isDead && z.row === r).length;
        const boxerInRow = isBoxer && sim.zombies.some((z) => !z.isDead && z.row === r && z.id === 'boxer_zombie');
        const titanInRow = isTitan && sim.zombies.some((z) => !z.isDead && z.row === r && z.isGargantuar);
        const sinceSpawn = sim.battleTime - (sim.laneLastSpawnTime[r] ?? -99);
        const sinceElite = sim.battleTime - (sim.laneLastEliteTime[r] ?? -99);
        let penalty = aliveInRow * 10 + (r === sim.lastSpawnRow ? 6 : 0);
        if (r === row) penalty -= 2;
        if (sinceSpawn < 2.2) penalty += 200;
        if (isElite && sinceElite < 12.0) penalty += 250;
        if (boxerInRow || titanInRow) penalty += 500;
        if (penalty < bestScore) {
          bestScore = penalty;
          bestRow = r;
        }
      }
      row = bestRow;
    }

    sim.lastSpawnRow = row;
    sim.laneLastSpawnTime[row] = sim.battleTime;
    if (isElite) sim.laneLastEliteTime[row] = sim.battleTime;
    if (isBoxer) sim.lastBoxerSpawnTime = sim.battleTime;
    if (isTitan) sim.lastGargSpawnTime = sim.battleTime;

    if (entry.isFlag) {
      sim.flagBannerTimer = 3.0;
      sim.flagBannerText = '¡SE ACERCA UNA GRAN OLEADA DE ZOMBIS!';
    }

    if (entry.specialEvent && entry.specialEvent !== 'none') {
      if (entry.specialEvent === 'sun_storm') {
        sim.flagBannerTimer = 2.8;
        sim.flagBannerText = entry.eventBannerText || '☀ ¡TORMENTA DE SOLES!';
        for (let sIdx = 0; sIdx < 4; sIdx++) {
          sim.suns.push(allocSunOrb(sim, GRID_ORIGIN_X + 120 + sIdx * 210, 35, originY + 90 + (sIdx % 2) * 140, 50, true, 10));
        }
      } else if (entry.specialEvent === 'ambush') {
        sim.flagBannerTimer = 2.8;
        sim.flagBannerText = entry.eventBannerText || '⚠ ¡EMBOSCADA SORPRESA!';
        for (let aIdx = 0; aIdx < 3; aIdx++) {
          const aRow = (row + aIdx) % rows;
          const ax = simGridToPixel(sim, aRow, 4 + (aIdx % 3)).x;
          spawnZombie(sim, 'basic', aRow, ax);
          spawnParticles(sim, ax, simGridToPixel(sim, aRow, 4).y, '#a855f7', 12, 95);
        }
      } else if (entry.specialEvent === 'blackout_fog') {
        sim.blackoutFogTimer = 14.0;
        sim.flagBannerTimer = 3.0;
        sim.flagBannerText = entry.eventBannerText || '🌫 ¡APAGÓN DE NIEBLA!';
      } else if (entry.specialEvent === 'boss_entrance') {
        sim.cameraShakeTimer = 0.65;
        sim.cameraShakeIntensity = 7;
        sim.flagBannerTimer = 3.4;
        sim.flagBannerText = entry.eventBannerText || '💀 ¡ENTRADA DE JEFE!';
        const bossId = (entry.bossEnemyId || 'gargantuar') as EnemyId;
        spawnZombie(sim, bossId, Math.floor(rows / 2), CANVAS_W - 15, true);
      }
    }

    if (entry.eventOnly) {
      continue;
    }

    const spawnX = entry.ambushMidBoard
      ? simGridToPixel(sim, row, 4 + Math.floor(Math.random() * 2)).x
      : CANVAS_W - 15;
    const spawned = spawnZombie(sim, entry.enemyId, row, spawnX, Boolean(entry.dropsPlantFood));
    if (entry.ambushMidBoard) {
      spawnParticles(sim, spawnX, simGridToPixel(sim, row, 4).y, '#a855f7', 12, 95);
    }
    if (sim.mode === 'campaign' && !sim.firstZombieRuleDisabled && !sim.firstZombieSpawned) {
      sim.firstZombieSpawned = true;
      sim.firstZombieUid = spawned.uid;
      sim.firstZombieDefeated = false;
      break;
    }
  }

  // Step pending ash_flower rebirths
  for (let i = sim.pendingRebirths.length - 1; i >= 0; i--) {
    const reb = sim.pendingRebirths[i];
    reb.timer -= dt;
    if (reb.timer <= 0) {
      if (canPlantAt(sim, 'ash_flower', reb.row, reb.col)) {
        const reborn = createPlantInstance(sim, 'ash_flower', reb.row, reb.col);
        reborn.rebirthCount = reb.count;
        sim.grid[reb.row][reb.col].inner = reborn;
      }
      sim.pendingRebirths.splice(i, 1);
    }
  }

  // Step Infinut projectors & shields
  for (let i = sim.infinutProjectors.length - 1; i >= 0; i--) {
    const proj = sim.infinutProjectors[i];
    if (proj.hitFlashTimer > 0) proj.hitFlashTimer = Math.max(0, proj.hitFlashTimer - dt);
    proj.rebuildTimer -= dt;
    if (proj.rebuildTimer <= 0) {
      if (canPlantAt(sim, 'infinut', proj.row, proj.col)) {
        sim.grid[proj.row][proj.col].inner = createPlantInstance(sim, 'infinut', proj.row, proj.col);
      }
      sim.infinutProjectors.splice(i, 1);
    }
  }
  for (let i = sim.infinutShields.length - 1; i >= 0; i--) {
    const sh = sim.infinutShields[i];
    if (sh.hitFlashTimer > 0) sh.hitFlashTimer = Math.max(0, sh.hitFlashTimer - dt);
    sh.remainingTime -= dt;
    if (sh.remainingTime <= 0 || sh.hp <= 0) {
      sim.infinutShields.splice(i, 1);
    }
  }

  // Step Tangerine Seeds (strict 5.0s timer, recheck free cell)
  for (let i = sim.tangerineSeeds.length - 1; i >= 0; i--) {
    const s = sim.tangerineSeeds[i];
    if (s.flightTimer > 0) s.flightTimer = Math.max(0, s.flightTimer - dt);
    s.germinateTimer -= dt;
    if (s.germinateTimer <= 0) {
      if (canPlantAt(sim, 'tangerine', s.row, s.col)) {
        sim.grid[s.row][s.col].inner = createPlantInstance(sim, 'tangerine', s.row, s.col);
      } else {
        const adj = [
          [s.row - 1, s.col],
          [s.row + 1, s.col],
          [s.row, s.col - 1],
          [s.row, s.col + 1],
        ];
        for (const [ar, ac] of adj) {
          if (canPlantAt(sim, 'tangerine', ar, ac)) {
            sim.grid[ar][ac].inner = createPlantInstance(sim, 'tangerine', ar, ac);
            break;
          }
        }
      }
      sim.tangerineSeeds.splice(i, 1);
    }
  }

  // Step Tangerine Shells
  for (let i = sim.tangerineShells.length - 1; i >= 0; i--) {
    const sh = sim.tangerineShells[i];
    sh.x += sh.vx * dt;
    const hit = sim.zombies.find(
      (z) => !z.isDead && z.row === sh.row && z.trappedShellHp <= 0 && !z.underground && Math.abs(z.x - sh.x) <= 28,
    );
    if (hit) {
      hit.trappedShellHp = 2000;
      hit.trappedShellMaxHp = 2000;
      sim.tangerineShells.splice(i, 1);
    } else if (sh.x > CANVAS_W + 40) {
      sim.tangerineShells.splice(i, 1);
    }
  }

  // Step Liana Ants
  for (let i = sim.lianaAnts.length - 1; i >= 0; i--) {
    const ant = sim.lianaAnts[i];
    const step = 220 * dt;
    ant.x += step;
    ant.distanceLeft -= step;
    for (const z of sim.zombies) {
      if (!z.isDead && z.row === ant.row && Math.abs(z.x - ant.x) <= 24) {
        damageZombie(sim, z, 30 * dt * 6, { ignoreShield: true });
      }
    }
    if (ant.distanceLeft <= 0 || ant.x > CANVAS_W) sim.lianaAnts.splice(i, 1);
  }

  // Step Plant Food Rushing Guacodiles
  for (let i = sim.rushingGuacs.length - 1; i >= 0; i--) {
    const g = sim.rushingGuacs[i];
    g.x += 460 * dt;
    for (const z of sim.zombies) {
      if (!z.isDead && z.row === g.row && !g.hitUids.includes(z.uid) && Math.abs(z.x - g.x) <= 34) {
        g.hitUids.push(z.uid);
        damageZombie(sim, z, 300, { ignoreShield: true });
      }
    }
    if (g.x > CANVAS_W + 50) sim.rushingGuacs.splice(i, 1);
  }

  // Step Plants
  stepPlants(sim, dt);

  // Step Projectiles
  stepProjectiles(sim, dt);

  // Step Fume / Cloud Hazards
  for (let i = sim.fumeClouds.length - 1; i >= 0; i--) {
    const cl = sim.fumeClouds[i];
    cl.life -= dt;
    if (cl.kind === 'spore_toxic' && cl.damagePerSec) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < COLS; c++) {
          const p = sim.grid[r][c].inner;
          if (p) {
            const px = simGridToPixel(sim, r, c);
            if (Math.hypot(px.x - cl.x, px.y - cl.y) <= cl.radius) {
              damagePlant(sim, r, c, cl.damagePerSec * dt);
            }
          }
        }
      }
    } else if (cl.kind === 'ink') {
      for (const z of sim.zombies) {
        if (!z.isDead && Math.hypot(z.x - cl.x, simGridToPixel(sim, z.row, 0).y - cl.y) <= cl.radius) {
          z.stealthRevealed = true;
          if (z.ccImmunityTimer <= 0) {
            z.slowAmount = Math.max(z.slowAmount, 0.35);
            z.slowTimer = Math.max(z.slowTimer, 0.4);
          }
        }
      }
    }
    if (cl.life <= 0) sim.fumeClouds.splice(i, 1);
  }

  // Step Cell Hazards (acid/dew/ice_trail/frost_floor/ember_patch/coral_spikes/obstacles)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const hz = sim.grid[r][c].hazard;
      if (!hz) continue;
      if (hz.kind === 'ember_patch' || hz.kind === 'coral_spikes') {
        const px = simGridToPixel(sim, r, c);
        const dps = hz.kind === 'ember_patch' ? 20 : 25;
        for (const z of sim.zombies) {
          if (!z.isDead && z.row === r && Math.abs(z.x - px.x) <= 46) {
            damageZombie(sim, z, dps * dt, { isFire: hz.kind === 'ember_patch' });
          }
        }
      } else if (hz.kind === 'frost_floor') {
        const px = simGridToPixel(sim, r, c);
        for (const z of sim.zombies) {
          if (!z.isDead && z.row === r && z.ccImmunityTimer <= 0 && z.id !== 'zomboni' && z.id !== 'garg_frost' && Math.abs(z.x - px.x) <= 52) {
            z.slowAmount = Math.max(z.slowAmount, 0.5);
            z.slowTimer = Math.max(z.slowTimer, 0.35);
          }
        }
      } else if (hz.kind === 'ice_trail') {
        const px = simGridToPixel(sim, r, c);
        for (const z of sim.zombies) {
          if (!z.isDead && z.row === r && Math.abs(z.x - px.x) <= 52) {
            z.slowAmount = Math.min(z.slowAmount, -0.35);
            z.slowTimer = Math.max(z.slowTimer, 0.35);
          }
        }
      } else if (hz.kind === 'sap_puddle') {
        const px = simGridToPixel(sim, r, c);
        for (const z of sim.zombies) {
          if (!z.isDead && !z.hypnotized && z.row === r && z.ccImmunityTimer <= 0 && Math.abs(z.x - px.x) <= 52) {
            z.sapTimer = Math.max(z.sapTimer ?? 0, 0.45);
            z.sapStacks = Math.max(z.sapStacks ?? 0, 2);
          }
        }
      } else if (hz.kind === 'bramble_thorns') {
        const px = simGridToPixel(sim, r, c);
        for (const z of sim.zombies) {
          if (!z.isDead && !z.hypnotized && !z.flyingHeight && z.row === r && Math.abs(z.x - px.x) <= 52) {
            damageZombie(sim, z, 20 * dt);
            if (z.ccImmunityTimer <= 0 && z.id !== 'zomboni' && z.id !== 'garg_frost') {
              z.slowAmount = Math.max(z.slowAmount, 0.3);
              z.slowTimer = Math.max(z.slowTimer, 0.35);
            }
          }
        }
      } else if (hz.kind === 'acid_pool') {
        const px = simGridToPixel(sim, r, c);
        for (const z of sim.zombies) {
          if (!z.isDead && !z.hypnotized && !z.flyingHeight && z.row === r && Math.abs(z.x - px.x) <= 52) {
            if (z.shieldHp > 0) z.shieldHp = Math.max(0, z.shieldHp - 180 * dt);
            damageZombie(sim, z, 25 * dt, { ignoreArmor: true });
          }
        }
      }
      if (hz.timer > 0) {
        hz.timer -= dt;
        if (hz.timer <= 0) {
          if (hz.kind === 'avocado_pit') {
            sim.grid[r][c].hazard = null;
            if (!sim.grid[r][c].inner) {
              const tree = createPlantInstance(sim, 'sprouting_avocado', r, c);
              tree.avocadoStage = 2;
              tree.hp = 2400;
              tree.maxHp = 2400;
              tree.attackTimer = 20.0;
              sim.grid[r][c].inner = tree;
              const px = simGridToPixel(sim, r, c);
              spawnParticles(sim, px.x, px.y, '#4ade80', 12, 85);
              addFloatingText(sim, px.x, px.y - 24, '¡Árbol Aguacate!', '#4ade80');
            }
          } else if (hz.kind === 'phoenix_seed') {
            sim.grid[r][c].hazard = null;
            if (!sim.grid[r][c].inner) {
              sim.grid[r][c].inner = createPlantInstance(sim, 'phoenix_flower', r, c);
              const px = simGridToPixel(sim, r, c);
              spawnParticles(sim, px.x, px.y, '#fb923c', 16, 110);
              addFloatingText(sim, px.x, px.y - 26, '¡Fénix Renacida!', '#fb923c');
            }
          } else if (
            hz.kind !== 'grave' &&
            hz.kind !== 'tomb_obstacle' &&
            hz.kind !== 'coral_obstacle' &&
            hz.kind !== 'crystal_obstacle' &&
            hz.kind !== 'rift_portal' &&
            hz.kind !== 'holly_berry_wall'
          ) {
            sim.grid[r][c].hazard = null;
          }
        }
      }
      if (
        hz.kind === 'grave' ||
        hz.kind === 'tomb_obstacle' ||
        hz.kind === 'coral_obstacle' ||
        hz.kind === 'crystal_obstacle' ||
        hz.kind === 'holly_berry_wall'
      ) {
        if (hz.hp <= 0) {
          if (hz.kind === 'coral_obstacle' || hz.kind === 'crystal_obstacle') {
            const px = simGridToPixel(sim, r, c);
            spawnCoinOrb(sim, px.x, px.y, 'silver');
            if (!sim.infiniteSun) {
              sim.suns.push({
                uid: allocUid(sim),
                x: px.x - 12,
                y: px.y - 12,
                targetY: px.y + 12,
                amount: 50,
                lifetime: 0,
                maxLifetime: 9,
                fromSky: false,
                collected: false,
                collectProgress: 0,
              });
            }
          }
          sim.grid[r][c].hazard = null;
        }
      }
    }
  }

  // Pre-step Lawnmower trigger check (prevents fast zombies from tunneling past idle mowers)
  for (const m of sim.lawnmowers) {
    if (!m.state) m.state = m.used ? 'used' : m.active ? 'active' : 'idle';
    if (m.state === 'idle') {
      const triggered = sim.zombies.some(
        (z) => !z.isDead && !z.hypnotized && z.row === m.row && z.x <= m.x + 35,
      );
      if (triggered) {
        setMowerState(m, 'active');
        soundEngine.playExplosion();
      }
    }
  }

  // Step Zombies
  stepZombies(sim, dt);

  // Step Lawnmowers (Anti-Tunneling Swept AABB: [prevX - 75, m.x + 50])
  for (const m of sim.lawnmowers) {
    if (!m.state) m.state = m.used ? 'used' : m.active ? 'active' : 'idle';
    if (m.state === 'idle') {
      const triggered = sim.zombies.some(
        (z) => !z.isDead && !z.hypnotized && z.row === m.row && z.x <= m.x + 35,
      );
      if (triggered) {
        setMowerState(m, 'active');
        soundEngine.playExplosion();
      }
    }
    if (m.state === 'active') {
      const prevX = m.x;
      m.x += MOWER_SPEED * dt;
      const sweepMin = Math.min(prevX, m.x) - 75;
      const sweepMax = m.x + 50;
      for (const z of sim.zombies) {
        if (!z.isDead && !z.hypnotized && z.row === m.row && z.x <= sweepMax && z.x >= sweepMin) {
          damageZombie(sim, z, 999999, { ignoreArmor: true, ignoreShield: true });
        }
      }
      if (m.x > CANVAS_W + 60) {
        setMowerState(m, 'used');
      }
    }
  }

  // Step Suns (Graviton Alien accelerates uncollected sun expiry after 4s)
  const hasGraviton = sim.zombies.some((z) => !z.isDead && z.id === 'graviton_alien_zombie');
  for (let i = sim.suns.length - 1; i >= 0; i--) {
    const s = sim.suns[i];
    if (s.collected) {
      releaseSunOrb(s);
      sim.suns.splice(i, 1);
      continue;
    }
    s.lifetime += dt * (hasGraviton && s.lifetime > 4.0 ? 2.5 : 1.0);
    if (s.y < s.targetY) {
      s.y = Math.min(s.targetY, s.y + 72 * dt);
    }
    if (s.lifetime >= s.maxLifetime) {
      releaseSunOrb(s);
      sim.suns.splice(i, 1);
    }
  }

  // Step Coin Orbs (10s lifetime)
  for (let i = sim.coins.length - 1; i >= 0; i--) {
    const c = sim.coins[i];
    if (c.collected) {
      sim.coins.splice(i, 1);
      continue;
    }
    c.lifetime += dt;
    if (c.vy !== 0 || c.y < c.targetY) {
      c.vy += 320 * dt;
      c.y += c.vy * dt;
      if (c.vy > 0 && c.y >= c.targetY) {
        c.y = c.targetY;
        c.vy = 0;
      }
    }
    if (c.lifetime >= c.maxLifetime) {
      sim.coins.splice(i, 1);
    }
  }

  // Step Visual Particles, Broken Armor Pieces, Muzzle Flashes, Arcs & Floating Texts (zero-GC in-place compaction + pool release)
  for (let i = 0; i < sim.particles.length; i++) {
    const pt = sim.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += pt.gravity * dt;
    pt.alpha = Math.max(0, pt.life / pt.maxLife);
  }
  compactInPlace(sim.particles, (pt) => {
    if (pt.life <= 0) {
      releaseParticle(pt);
      return false;
    }
    return true;
  });

  for (let i = 0; i < sim.brokenArmors.length; i++) {
    const ba = sim.brokenArmors[i];
    ba.life -= dt;
    ba.x += ba.vx * dt;
    ba.y += ba.vy * dt;
    ba.vy += 420 * dt;
    ba.rot += ba.vrot * dt;
  }
  compactInPlace(sim.brokenArmors, (ba) => ba.life > 0);

  for (let i = 0; i < sim.muzzleFlashes.length; i++) {
    sim.muzzleFlashes[i].life -= dt;
  }
  compactInPlace(sim.muzzleFlashes, (mf) => mf.life > 0);

  for (let i = 0; i < sim.lightningArcs.length; i++) {
    sim.lightningArcs[i].life -= dt;
  }
  compactInPlace(sim.lightningArcs, (arc) => arc.life > 0);

  for (let i = 0; i < sim.floatingTexts.length; i++) {
    const ft = sim.floatingTexts[i];
    ft.life -= dt;
    ft.y -= 28 * dt;
  }
  compactInPlace(sim.floatingTexts, (ft) => ft.life > 0);

  // Workshop defeat condition: Max Plants Lost exceeded
  if (
    sim.mode === 'campaign' &&
    sim.maxPlantsLost !== null &&
    sim.maxPlantsLost !== undefined &&
    sim.plantsLost > sim.maxPlantsLost
  ) {
    sim.loseReason = `Perdiste más de ${sim.maxPlantsLost} planta${sim.maxPlantsLost === 1 ? '' : 's'} permitida${sim.maxPlantsLost === 1 ? '' : 's'}.`;
    sim.phase = 'gameover';
    soundEngine.playDefeat();
    return;
  }

  // Victory condition (campaign or Workshop timed survival; skipped in TutorialBoard which manages its own step progression)
  if (sim.mode === 'campaign' && !sim.isTutorial) {
    const survivedOk =
      sim.surviveSeconds !== null && sim.surviveSeconds !== undefined && sim.battleTime >= sim.surviveSeconds;
    const wavesClearedOk =
      (!sim.workshopLevelId || sim.totalSpawns > 0) &&
      sim.spawnQueue.length === 0 &&
      sim.zombies.every((z) => z.isDead || z.hypnotized);
    if (survivedOk || wavesClearedOk) {
      sim.phase = 'victory';
      soundEngine.playVictory();
    }
  }
}

function getPlantRateMultiplier(sim: GameSimulationState, p: PlantInstance): number {
  const def = resolvePlantDef(p.id);
  const { rows } = getSimGridMetrics(sim);
  const cell = sim.grid[p.row]?.[p.col];
  if (!cell) return 1.0;
  let mult = 1.0;

  if (def.isMushroom) {
    if (sim.timeOfDay === 'night') mult *= 1.2;
    else if (sim.timeOfDay === 'twilight') mult *= 1.1;
    // Luminous mycelium 3x3 aura
    if (sim.globalLightTimer > 0) {
      mult *= 1.2;
    } else {
      let lit = false;
      for (let r = Math.max(0, p.row - 1); r <= Math.min(rows - 1, p.row + 1); r++) {
        for (let c = Math.max(0, p.col - 1); c <= Math.min(COLS - 1, p.col + 1); c++) {
          if (sim.grid[r][c].inner?.id === 'luminous_mycelium') lit = true;
        }
      }
      if (lit && sim.timeOfDay !== 'night') mult *= 1.2;
    }
  }

  if (cell.outer?.id === 'symbiotic_orchid') {
    mult *= 1.35;
    p.hp = Math.min(p.maxHp, p.hp + 15 * 0.016);
  }

  if (cell.hasBoostTile) mult *= 1.2;
  if (cell.hasMineCart) mult *= 1.15;
  if (sim.globalHasteTimer > 0) mult *= 1.5;

  // Resonator bamboo orthogonal neighbors +25%, Lantern Berry / Chrono Sage 3x3 aura
  const ortho = [
    [p.row - 1, p.col],
    [p.row + 1, p.col],
    [p.row, p.col - 1],
    [p.row, p.col + 1],
  ];
  for (const [nr, nc] of ortho) {
    if (nr >= 0 && nr < rows && nc >= 0 && nc < COLS && sim.grid[nr][nc].inner?.id === 'resonator_bamboo') {
      mult *= 1.25;
      break;
    }
  }
  for (let rr = Math.max(0, p.row - 1); rr <= Math.min(rows - 1, p.row + 1); rr++) {
    for (let cc = Math.max(0, p.col - 1); cc <= Math.min(COLS - 1, p.col + 1); cc++) {
      const nb = sim.grid[rr][cc].inner;
      if (nb?.id === 'lantern_berry') mult *= 1.2;
      if (nb?.id === 'chrono_sage') mult *= 1.15;
    }
  }

  // Weather effects (Snapdragon, Torchwood, Lava Lichen, Flamethrower Chili, Ember Poppy, Twin Chili protect 3x3 from cold)
  if (
    sim.activeWeather === 'blizzard' &&
    p.id !== 'snapdragon' &&
    p.id !== 'torchwood' &&
    p.id !== 'lava_lichen' &&
    p.id !== 'flamethrower_chili' &&
    p.id !== 'ember_poppy' &&
    p.id !== 'twin_chili_shooter'
  ) {
    let warmed = false;
    for (let r = Math.max(0, p.row - 1); r <= Math.min(rows - 1, p.row + 1); r++) {
      for (let c = Math.max(0, p.col - 1); c <= Math.min(COLS - 1, p.col + 1); c++) {
        const wid = sim.grid[r][c].inner?.id;
        if (
          wid === 'snapdragon' ||
          wid === 'torchwood' ||
          wid === 'lava_lichen' ||
          wid === 'flamethrower_chili' ||
          wid === 'ember_poppy' ||
          wid === 'twin_chili_shooter'
        ) {
          warmed = true;
        }
      }
    }
    if (!warmed) mult *= 0.75;
  }
  if (sim.activeWeather === 'sandstorm' && p.id !== 'welwitschia_mirage' && p.id !== 'rose_of_jericho') {
    mult *= 0.85;
  }
  if (
    p.id === 'floral_mill' &&
    (sim.activeWeather === 'wind_gust' || sim.activeWeather === 'sandstorm' || sim.activeWeather === 'blizzard')
  ) {
    mult *= 2.0;
  }

  // Chrono saboteur aura (-25% rate within 205px)
  const px = simGridToPixel(sim, p.row, p.col);
  for (const z of sim.zombies) {
    if (!z.isDead && z.id === 'chrono_saboteur' && Math.hypot(z.x - px.x, simGridToPixel(sim, z.row, 0).y - px.y) <= 205) {
      mult *= 0.75;
      break;
    }
  }

  if (p.chillTimer > 0) mult *= 0.7;
  return mult;
}

function getLuckyCloverBoost(
  sim: GameSimulationState,
  row: number,
  col: number,
): { critChance: number; hasClover: boolean } {
  const { rows } = getSimGridMetrics(sim);
  const dirs = [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ];
  let hasClover = false;
  let critChance = 0;
  for (const [nr, nc] of dirs) {
    if (nr < 0 || nr >= rows || nc < 0 || nc >= COLS) continue;
    const nb = sim.grid[nr][nc].inner;
    if (
      nb &&
      nb.id === 'lucky_clover' &&
      nb.stunTimer <= 0 &&
      nb.octoBindHp <= 0 &&
      (nb.netBindHp ?? 0) <= 0 &&
      nb.shepherdSheepTimer <= 0
    ) {
      hasClover = true;
      critChance = Math.max(critChance, (nb.cloverCritTimer ?? 0) > 0 ? 1.0 : 0.15);
    }
  }
  return { critChance, hasClover };
}

function stepPlants(sim: GameSimulationState, dt: number): void {
  const { rows } = getSimGridMetrics(sim);
  // Update mirage walls
  for (let i = sim.mirageWalls.length - 1; i >= 0; i--) {
    const mw = sim.mirageWalls[i];
    if (mw.hp <= 0) {
      mw.respawnTimer -= dt;
      if (mw.respawnTimer <= 0) {
        const ownerStillThere = sim.grid[mw.row]?.[mw.col]?.inner !== undefined;
        if (ownerStillThere) mw.hp = mw.maxHp;
        else sim.mirageWalls.splice(i, 1);
      }
    }
  }

  // Collect global rhizome clovers count
  let cloverCount = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      if (sim.grid[r][c].inner?.id === 'rhizome_clover') cloverCount++;
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = sim.grid[r][c];
      for (const p of getCellPlants(cell)) {
        p.stateAge += dt;
        if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
        if (p.attackAnimTimer > 0) p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
        if (p.plantFoodTimer > 0) p.plantFoodTimer = Math.max(0, p.plantFoodTimer - dt);
        if (p.blindTimer > 0) p.blindTimer = Math.max(0, p.blindTimer - dt);
        if (p.chillTimer > 0) p.chillTimer = Math.max(0, p.chillTimer - dt);
        if ((p.cloverCritTimer ?? 0) > 0) p.cloverCritTimer = Math.max(0, (p.cloverCritTimer ?? 0) - dt);
        if ((p.chomperChewTimer ?? 0) > 0) p.chomperChewTimer = Math.max(0, (p.chomperChewTimer ?? 0) - dt);
        if (p.stunTimer > 0) {
          p.stunTimer = Math.max(0, p.stunTimer - dt);
          continue;
        }
        if (p.octoBindHp > 0 || (p.netBindHp ?? 0) > 0 || p.shepherdSheepTimer > 0) {
          if (p.netBindHp && p.netBindHp > 0) {
            p.netBindHp = Math.max(0, p.netBindHp - 25 * dt);
          }
          if (p.shepherdSheepTimer > 0) {
            const wizAlive = sim.zombies.some((z) => !z.isDead && z.id === 'wizard_zombie');
            if (!wizAlive) p.shepherdSheepTimer = 0;
          }
          continue;
        }

        const beforeProjLen = sim.projectiles.length;
        stepSinglePlant(sim, cell, p, r, c, dt, cloverCount);
        const clover = getLuckyCloverBoost(sim, r, c);
        if (clover.hasClover && sim.projectiles.length > beforeProjLen) {
          for (let pi = beforeProjLen; pi < sim.projectiles.length; pi++) {
            const np = sim.projectiles[pi];
            if (np.fromZombie) continue;
            np.killsAwardBonus = true;
            if (clover.critChance > 0 && Math.random() < clover.critChance) {
              np.damage *= 1.75;
              np.critSpectral = true;
            }
          }
        }
      }
    }
  }
}

function stepSinglePlant(
  sim: GameSimulationState,
  cell: CellState,
  p: PlantInstance,
  r: number,
  c: number,
  dt: number,
  cloverCount: number,
): void {
        const { rows } = getSimGridMetrics(sim);
        const px = simGridToPixel(sim, r, c);
        const rate = getPlantRateMultiplier(sim, p);
        const dmgMult = cell.hasBoostTile ? 1.15 : 1.0;
        const clover = getLuckyCloverBoost(sim, r, c);
        const rollMeleeOpts = (extra: DamageZombieOptions = {}): { mult: number; opts: DamageZombieOptions } => {
          const isCrit = clover.critChance > 0 && Math.random() < clover.critChance;
          return {
            mult: isCrit ? 1.75 : 1.0,
            opts: { ...extra, isCrit: false, isCloverBonus: clover.hasClover },
          };
        };

        // Workshop Custom Plants full runtime behavior
        if (isWorkshopPlantId(p.id)) {
          const ws = getWorkshopPlant(p.id);
          if (!ws) return;

          // 1) Passive 3x3 aura healing
          if (ws.onHitEffects.healNearbyDps > 0) {
            for (let rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
              for (let cc = Math.max(0, c - 1); cc <= Math.min(COLS - 1, c + 1); cc++) {
                const nb = sim.grid[rr][cc].inner;
                if (nb && nb.hp < nb.maxHp) {
                  nb.hp = Math.min(nb.maxHp, nb.hp + ws.onHitEffects.healNearbyDps * dt);
                }
              }
            }
          }

          // 2) Sun production
          if (ws.economy.sunAmount > 0) {
            if (p.stateAge <= dt * 1.5 && p.specialTimer <= 0) {
              p.specialTimer = Math.max(2, ws.economy.sunInterval * 0.45);
            }
            p.specialTimer -= dt * rate;
            if (p.specialTimer <= 0) {
              p.specialTimer = ws.economy.sunInterval;
              p.attackAnimTimer = 0.28;
              if (!sim.infiniteSun) {
                sim.suns.push({
                  uid: allocUid(sim),
                  x: px.x + (Math.random() - 0.5) * 18,
                  y: px.y - 18,
                  targetY: px.y + 18,
                  amount: ws.economy.sunAmount,
                  lifetime: 0,
                  maxLifetime: 10,
                  fromSky: false,
                  collected: false,
                  collectProgress: 0,
                });
              }
            }
          }

          // 3) Coin production
          if (ws.economy.coinInterval > 0) {
            if (p.stateAge <= dt * 1.5 && p.chargeTimer <= 0) {
              p.chargeTimer = ws.economy.coinInterval;
            }
            p.chargeTimer -= dt * rate;
            if (p.chargeTimer <= 0) {
              p.chargeTimer = ws.economy.coinInterval;
              p.attackAnimTimer = 0.24;
              spawnCoinOrb(sim, px.x + 8, px.y - 10, ws.economy.coinInterval <= 12 ? 'silver' : 'gold');
            }
          }

          // 4) Combat attack
          if (ws.attackPattern === 'none' || ws.damage <= 0 || p.blindTimer > 0) return;

          if (ws.plantType === 'instant') {
            if (p.stateAge < 0.14) return;
            for (const z of sim.zombies) {
              if (!z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.7 * CELL_W) {
                damageZombie(sim, z, ws.damage * dmgMult, {
                  isFire: ws.projectileKind === 'fire_pea',
                  isIce: ws.projectileKind === 'snow_pea' || ws.onHitEffects.freezeSec > 0,
                  isElectric: ws.onHitEffects.chainElectric,
                  ignoreShield: ws.onHitEffects.ignoreShields,
                });
                if (ws.onHitEffects.freezeSec > 0 && z.ccImmunityTimer <= 0) {
                  z.freezeTimer = Math.max(z.freezeTimer, ws.onHitEffects.freezeSec);
                }
                if (ws.onHitEffects.slowPct > 0 && z.ccImmunityTimer <= 0) {
                  z.slowAmount = Math.max(z.slowAmount, ws.onHitEffects.slowPct / 100);
                  z.slowTimer = Math.max(z.slowTimer, 4.0);
                }
                if (ws.onHitEffects.pushbackPx > 0) {
                  z.x = Math.min(CANVAS_W - 20, z.x + ws.onHitEffects.pushbackPx);
                }
              }
            }
            sim.fumeClouds.push({
              kind: ws.projectileKind === 'fire_pea' ? 'explosion' : 'thyme',
              x: px.x,
              y: px.y,
              radius: 165,
              life: 0.48,
              maxLife: 0.48,
            });
            spawnParticles(sim, px.x, px.y, ws.tintColor || '#f97316', 18, 165);
            soundEngine.playExplosion();
            cell.inner = null;
            return;
          }

          p.attackTimer -= dt * rate;
          if (p.attackTimer > 0) return;

          const projKind: Projectile['kind'] =
            ws.projectileKind === 'fire_pea'
              ? 'fire_pea'
              : ws.projectileKind === 'snow_pea'
              ? 'snow_pea'
              : ws.projectileKind === 'spore'
              ? 'spore'
              : ws.projectileKind === 'laser'
              ? 'laser'
              : ws.projectileKind === 'star'
              ? 'star'
              : ws.projectileKind === 'melon'
              ? 'melon'
              : ws.projectileKind === 'boomerang'
              ? 'boomerang'
              : 'pea';

          const isFire = ws.projectileKind === 'fire_pea';
          const isIce = ws.projectileKind === 'snow_pea' || ws.onHitEffects.freezeSec > 0 || ws.onHitEffects.slowPct > 0;
          const isElectric = ws.onHitEffects.chainElectric;
          const perShotDmg = ws.damage * dmgMult;
          const bursts = Math.max(1, Math.min(6, ws.burstCount));

          const customProj = ws.customProjectile;
          const projSpeed = customProj?.enabled ? customProj.speed : 470;
          const projColor = ws.projectileColor;
          const projScale = ws.projectileScale ?? 1;
          const projTrail = customProj?.enabled ? customProj.trail : (ws.trailFx ?? 'none');
          const projSpin = customProj?.enabled ? customProj.spinSpeed : 0;
          const projSpriteRef = customProj?.enabled ? (customProj.dataUrl || `${ws.id}_proj`) : undefined;
          const projHitbox = customProj?.enabled
            ? {
                shape: customProj.hitboxShape,
                offsetX: customProj.hitboxOffsetX,
                offsetY: customProj.hitboxOffsetY,
                width: customProj.hitboxWidth,
                height: customProj.hitboxHeight,
                radius: customProj.hitboxRadius,
              }
            : undefined;

          if (
            ws.attackPattern === 'straight' ||
            ws.attackPattern === 'lobbed' ||
            ws.attackPattern === 'piercing' ||
            ws.attackPattern === 'boomerang'
          ) {
            if (!hasVisibleTargetInLane(sim, r, px.x)) return;
            p.attackTimer = ws.attackInterval;
            p.attackAnimTimer = 0.24;
            const isBoomerang = ws.attackPattern === 'boomerang' || ws.projectileKind === 'boomerang';
            const isPiercing = ws.attackPattern === 'piercing' || isBoomerang || ws.onHitEffects.pierceCount > 0;
            const pierceLeft = Math.max(
              1,
              ws.onHitEffects.pierceCount > 0
                ? ws.onHitEffects.pierceCount + 1
                : ws.attackPattern === 'piercing'
                ? 5
                : isBoomerang
                ? 4
                : 1,
            );
            const isFan = ws.burstPattern === 'fan' && bursts > 1;
            for (let k = 0; k < bursts; k++) {
              const fanVy = isFan ? (k - (bursts - 1) / 2) * 75 : 0;
              const startX = isFan ? px.x + 20 : px.x + 20 + k * 14;
              sim.projectiles.push(
                makeProj(sim, projKind, r, startX, px.y - 8, projSpeed, fanVy, perShotDmg, {
                  isFire,
                  isIce,
                  isElectric,
                  chainElectric: ws.onHitEffects.chainElectric,
                  piercing: isPiercing,
                  pierceLeft,
                  isLobbed: ws.attackPattern === 'lobbed' || ws.onHitEffects.ignoreShields,
                  aoeRadius: ws.projectileKind === 'melon' ? 95 : 0,
                  splashDamage: ws.projectileKind === 'melon' ? perShotDmg * 0.5 : undefined,
                  appliesSlow: ws.onHitEffects.slowPct > 0 ? ws.onHitEffects.slowPct / 100 : undefined,
                  appliesFreeze: ws.onHitEffects.freezeSec > 0 ? ws.onHitEffects.freezeSec : undefined,
                  appliesCustomPoisonDps: ws.onHitEffects.poisonDps > 0 ? ws.onHitEffects.poisonDps : undefined,
                  appliesCustomPoisonSec: ws.onHitEffects.poisonSec > 0 ? ws.onHitEffects.poisonSec : undefined,
                  pushbackPx: ws.onHitEffects.pushbackPx > 0 ? ws.onHitEffects.pushbackPx : undefined,
                  boomerangOriginX: isBoomerang ? px.x : undefined,
                  boomerangReturning: isBoomerang ? false : undefined,
                  customColor: projColor,
                  customScale: projScale,
                  customTrail: projTrail,
                  customSpinSpeed: projSpin,
                  spinAngle: 0,
                  customSpriteRef: projSpriteRef,
                  customHitbox: projHitbox,
                }),
              );
            }
            sim.muzzleFlashes.push({ x: px.x + 22, y: px.y - 8, color: projColor || ws.tintColor || '#bef264', life: 0.14, maxLife: 0.14, radius: 13 });
            soundEngine.playCustomShoot(ws.shootSound ?? 'plop');
            return;
          }

          if (ws.attackPattern === 'melee') {
            const rangeTiles = Math.max(0.8, Math.min(2.5, ws.meleeRangeTiles ?? 1));
            const rangePx = rangeTiles * CELL_W;
            const dir = ws.meleeDirection ?? 'front';
            const meleeTargets = sim.zombies
              .filter((z) => {
                if (z.isDead || z.hypnotized || z.row !== r || z.underground || z.paragliding) return false;
                if (dir === 'front') return z.x >= px.x - 24 && z.x <= px.x + rangePx;
                if (dir === 'back') return z.x <= px.x + 24 && z.x >= px.x - rangePx;
                return Math.abs(z.x - px.x) <= rangePx;
              })
              .sort((a, b) => Math.abs(a.x - px.x) - Math.abs(b.x - px.x))
              .slice(0, 3);
            if (meleeTargets.length > 0) {
              p.attackTimer = ws.attackInterval;
              p.attackAnimTimer = 0.28;
              const impactFx = ws.meleeImpactFx ?? 'punch';
              const fxCol =
                impactFx === 'slash'
                  ? '#f8fafc'
                  : impactFx === 'shockwave'
                  ? '#38bdf8'
                  : impactFx === 'bite'
                  ? '#a855f7'
                  : (ws.projectileColor || '#fde047');
              for (const tz of meleeTargets) {
                const rm = rollMeleeOpts({ isFire, isIce, isElectric, ignoreShield: ws.onHitEffects.ignoreShields });
                damageZombie(sim, tz, perShotDmg * rm.mult, rm.opts);
                spawnParticles(sim, tz.x, px.y - 6, fxCol, impactFx === 'shockwave' ? 12 : 7, 110);
                if (ws.onHitEffects.slowPct > 0 && tz.ccImmunityTimer <= 0) {
                  tz.slowAmount = Math.max(tz.slowAmount, ws.onHitEffects.slowPct / 100);
                  tz.slowTimer = Math.max(tz.slowTimer, 4.0);
                }
                if (ws.onHitEffects.freezeSec > 0 && tz.ccImmunityTimer <= 0) {
                  tz.freezeTimer = Math.max(tz.freezeTimer, ws.onHitEffects.freezeSec);
                }
                if (ws.onHitEffects.poisonDps > 0 && ws.onHitEffects.poisonSec > 0) {
                  tz.customPoisonDps = ws.onHitEffects.poisonDps;
                  tz.customPoisonTimer = ws.onHitEffects.poisonSec;
                }
                const knockPx = Math.max(ws.meleeKnockbackPx ?? 0, ws.onHitEffects.pushbackPx);
                if (knockPx > 0) {
                  const wsTz = tz.customWorkshopId ? getWorkshopZombie(tz.customWorkshopId) : undefined;
                  if (!wsTz?.immunities.knockbackImmune) {
                    const sign = tz.x >= px.x ? 1 : -1;
                    tz.x = Math.max(GRID_ORIGIN_X, Math.min(CANVAS_W - 20, tz.x + knockPx * sign));
                  }
                }
                if (ws.onHitEffects.chainElectric) {
                  triggerLightningChain(sim, tz.row, tz.x, Math.round(perShotDmg * 0.5), 2);
                }
              }
              soundEngine.playCustomShoot(ws.shootSound ?? 'whip');
            }
            return;
          }

          if (ws.attackPattern === 'area_3x3') {
            const nearby = sim.zombies.filter(
              (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.65 * CELL_W,
            );
            if (nearby.length > 0) {
              p.attackTimer = ws.attackInterval;
              p.attackAnimTimer = 0.28;
              for (const tz of nearby) {
                const rm = rollMeleeOpts({ isFire, isIce, isElectric, ignoreShield: ws.onHitEffects.ignoreShields });
                damageZombie(sim, tz, perShotDmg * rm.mult, rm.opts);
                if (ws.onHitEffects.slowPct > 0 && tz.ccImmunityTimer <= 0) {
                  tz.slowAmount = Math.max(tz.slowAmount, ws.onHitEffects.slowPct / 100);
                  tz.slowTimer = Math.max(tz.slowTimer, 4.0);
                }
                if (ws.onHitEffects.freezeSec > 0 && tz.ccImmunityTimer <= 0) {
                  tz.freezeTimer = Math.max(tz.freezeTimer, ws.onHitEffects.freezeSec);
                }
                if (ws.onHitEffects.poisonDps > 0 && ws.onHitEffects.poisonSec > 0) {
                  tz.customPoisonDps = ws.onHitEffects.poisonDps;
                  tz.customPoisonTimer = ws.onHitEffects.poisonSec;
                }
                if (ws.onHitEffects.pushbackPx > 0) {
                  tz.x = Math.min(CANVAS_W - 20, tz.x + ws.onHitEffects.pushbackPx);
                }
              }
              sim.fumeClouds.push({ kind: isFire ? 'fire' : 'thyme', x: px.x, y: px.y, radius: 1.55 * CELL_W, life: 0.3, maxLife: 0.3 });
              soundEngine.playCustomShoot(ws.shootSound ?? 'explosion');
            }
            return;
          }

          if (ws.attackPattern === 'all_dirs') {
            if (sim.zombies.some((z) => !z.isDead && !z.hypnotized)) {
              p.attackTimer = ws.attackInterval;
              p.attackAnimTimer = 0.25;
              const spdFactor = projSpeed / 470;
              const dirs: Array<[number, number]> = [
                [0, -340 * spdFactor],
                [0, 340 * spdFactor],
                [-340 * spdFactor, 0],
                [290 * spdFactor, -180 * spdFactor],
                [290 * spdFactor, 180 * spdFactor],
              ];
              for (const [vx, vy] of dirs) {
                sim.projectiles.push(
                  makeProj(sim, projKind === 'pea' ? 'star' : projKind, r, px.x, px.y, vx, vy, perShotDmg, {
                    isFire,
                    isIce,
                    isElectric,
                    piercing: ws.onHitEffects.pierceCount > 0,
                    pierceLeft: Math.max(1, ws.onHitEffects.pierceCount + 1),
                    appliesSlow: ws.onHitEffects.slowPct > 0 ? ws.onHitEffects.slowPct / 100 : undefined,
                    appliesFreeze: ws.onHitEffects.freezeSec > 0 ? ws.onHitEffects.freezeSec : undefined,
                    appliesCustomPoisonDps: ws.onHitEffects.poisonDps > 0 ? ws.onHitEffects.poisonDps : undefined,
                    appliesCustomPoisonSec: ws.onHitEffects.poisonSec > 0 ? ws.onHitEffects.poisonSec : undefined,
                    pushbackPx: ws.onHitEffects.pushbackPx > 0 ? ws.onHitEffects.pushbackPx : undefined,
                    customColor: projColor,
                    customScale: projScale,
                    customTrail: projTrail,
                    customSpinSpeed: projSpin,
                    spinAngle: 0,
                    customSpriteRef: projSpriteRef,
                    customHitbox: projHitbox,
                  }),
                );
              }
              soundEngine.playCustomShoot(ws.shootSound ?? 'plop');
            }
            return;
          }
          return;
        }

        // #118 Imitater: spin 1.5s then transform into copied target plant
        if (p.id === 'imitater') {
          p.imitaterTimer = (p.imitaterTimer ?? 1.5) - dt;
          if (p.imitaterTimer <= 0) {
            const targetId = p.imitaterTargetId ?? sim.imitaterTargetId ?? 'peashooter';
            const targetDef = resolvePlantDef(targetId);
            if (targetDef.isTilePlant) {
              cell.hasPowerTile = true;
              cell.inner = null;
            } else {
              const morphed = createPlantInstance(sim, targetId, r, c);
              morphed.imitaterTint = true;
              if (cell.waterPlatform === p) cell.waterPlatform = null;
              if (cell.outer === p) cell.outer = null;
              if (cell.inner === p) cell.inner = null;
              if (targetDef.isWaterPlatform) cell.waterPlatform = morphed;
              else if (targetDef.isOuter) cell.outer = morphed;
              else cell.inner = morphed;
              if (targetId === 'glacier_shroom') applyGlacierFrostTiles(sim, morphed);
              if (targetId === 'mangrove_breaker' && cell.hazard?.kind === 'bridge') cell.hazard = null;
            }
            spawnParticles(sim, px.x, px.y, '#f8fafc', 16, 110);
            addFloatingText(sim, px.x, px.y - 24, `¡${targetDef.name}!`, '#e2e8f0');
          }
          return;
        }

        // #134 Loto Sanador: heals plant sitting on top (+15 HP/s)
        if (p.id === 'healing_lotus') {
          if (cell.inner && cell.inner.hp < cell.inner.maxHp) {
            cell.inner.hp = Math.min(cell.inner.maxHp, cell.inner.hp + 15 * dt);
          }
          return;
        }

        // #113 Rosa Espectro: curving spectral seeds toward random row + PF 45-seed storm
        if (p.id === 'specter_rose') {
          if ((p.plantFoodShotsLeft ?? 0) > 0) {
            p.plantFoodShotTimer = (p.plantFoodShotTimer ?? 0) - dt;
            if (p.plantFoodShotTimer <= 0) {
              p.plantFoodShotTimer = 0.044;
              p.plantFoodShotsLeft = (p.plantFoodShotsLeft ?? 1) - 1;
              const targetRow = Math.floor(Math.random() * rows);
              const dmg = (25 + Math.floor(Math.random() * 36)) * dmgMult;
              sim.projectiles.push(
                makeProj(sim, 'spectral_seed', targetRow, px.x + 18, px.y - 14, 430, 0, dmg, {
                  targetRow,
                  targetY: simGridToPixel(sim, targetRow, c).y - 6,
                  critSpectral: true,
                }),
              );
            }
          }
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0 && sim.zombies.some((z) => !z.isDead && !z.underground && z.stealthRevealed)) {
            p.attackTimer = 0.55;
            p.attackAnimTimer = 0.2;
            const targetRow = Math.floor(Math.random() * rows);
            const pool = [8, 15, 24, 35];
            const baseDmg = pool[Math.floor(Math.random() * pool.length)];
            sim.projectiles.push(
              makeProj(sim, 'spectral_seed', targetRow, px.x + 16, px.y - 12, 410, 0, baseDmg * dmgMult, {
                targetRow,
                targetY: simGridToPixel(sim, targetRow, c).y - 6,
                critSpectral: baseDmg === 35,
              }),
            );
            soundEngine.playShoot();
          }
          return;
        }

        // #114 Arán-Kaboom: 3 explosive blueberries across row-1, row, row+1 every 1.65s
        if (p.id === 'aran_kaboom') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const hasTarget = sim.zombies.some(
              (z) => !z.isDead && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && !z.underground && z.stealthRevealed,
            );
            if (hasTarget) {
              p.attackTimer = 1.65;
              p.attackAnimTimer = 0.28;
              for (const tr of [r - 1, r, r + 1]) {
                if (tr >= 0 && tr < rows) {
                  sim.projectiles.push(
                    makeProj(sim, 'kaboom_berry', tr, px.x + 18, simGridToPixel(sim, tr, c).y - 8, 450, 0, 32 * dmgMult, {
                      isFire: true,
                      aoeRadius: 52,
                      splashDamage: 10 * dmgMult,
                    }),
                  );
                }
              }
              sim.muzzleFlashes.push({ x: px.x + 22, y: px.y - 6, color: '#60a5fa', life: 0.16, maxLife: 0.16, radius: 14 });
              soundEngine.playShoot();
            }
          }
          return;
        }

        // #115 Papa Guardiana: amphibious melee 2 tiles forward, 34 dmg to up to 2 zombies + soaked (+20% electric/ice)
        if (p.id === 'guardian_potato') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const meleeTargets = sim.zombies
              .filter(
                (z) =>
                  !z.isDead &&
                  z.row === r &&
                  !z.underground &&
                  !z.paragliding &&
                  z.x >= px.x - 20 &&
                  z.x <= px.x + 2.0 * CELL_W,
              )
              .sort((a, b) => a.x - b.x)
              .slice(0, 2);
            if (meleeTargets.length > 0) {
              p.attackTimer = 1.1;
              p.attackAnimTimer = 0.25;
              for (const tz of meleeTargets) {
                damageZombie(sim, tz, 34 * dmgMult);
                tz.soakedTimer = Math.max(tz.soakedTimer, 5.0);
              }
              spawnParticles(sim, px.x + 48, px.y, '#38bdf8', 8, 90);
              soundEngine.playHit();
            }
          }
          return;
        }

        // #116 PEN-KA: occupies 3 rows (r-1..r+1), fires 3 piercing cactus spines every 1.5s
        if (p.id === 'pen_ka') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const hasTarget = sim.zombies.some(
              (z) => !z.isDead && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && !z.underground && z.stealthRevealed,
            );
            if (hasTarget) {
              p.attackTimer = 1.5;
              p.attackAnimTimer = 0.24;
              for (const tr of [r - 1, r, r + 1]) {
                if (tr >= 0 && tr < rows) {
                  sim.projectiles.push(
                    makeProj(sim, 'cactus_spine', tr, px.x + 22, simGridToPixel(sim, tr, c).y - 6, 510, 0, 24 * dmgMult, {
                      piercing: true,
                      pierceLeft: 2,
                    }),
                  );
                }
              }
              soundEngine.playShoot();
            }
          }
          return;
        }

        // #117 Seta Helada (Glacier Shroom): halts airborne zombies over tile & freezes ahead row tiles
        if (p.id === 'glacier_shroom') {
          for (let cc = c + 1; cc < COLS; cc++) {
            const ahead = sim.grid[r][cc];
            if (!ahead.hazard || ahead.hazard.kind === 'ice_trail' || ahead.hazard.kind === 'frost_floor') {
              ahead.hazard = { kind: 'frost_floor', hp: 999, maxHp: 999, timer: 2.0, sourceUid: p.uid };
            }
          }
          for (const z of sim.zombies) {
            if (!z.isDead && z.row === r && isAirborneZombie(z) && Math.abs(z.x - px.x) <= 58) {
              z.paragliding = false;
              z.airborneTimer = 0;
              z.yOffset = 0;
              z.freezeTimer = Math.max(z.freezeTimer, 0.4);
              z.x = Math.max(z.x, px.x);
            }
          }
          return;
        }

        // Rose of Jericho rolling
        if (p.id === 'rose_of_jericho' && p.rolling && p.rollX !== undefined) {
          p.rollX += 340 * dt;
          for (const z of sim.zombies) {
            if (!z.isDead && z.row === r && Math.abs(z.x - p.rollX) <= 32) {
              damageZombie(sim, z, 180);
              z.x = Math.min(CANVAS_W - 20, z.x + 70);
            }
          }
          const destX = gridToPixel(r, 7).x;
          if (p.rollX >= destX) {
            p.rolling = false;
            p.rootedForward = true;
            if (canPlantAt(sim, 'rose_of_jericho', r, 7)) {
              sim.grid[r][c].inner = null;
              p.col = 7;
              sim.grid[r][7].inner = p;
            }
          }
          return;
        }

        // Guacodile rushing across row (300 dmg per zombie touched)
        if (p.id === 'guacodile' && p.rushing) {
          p.rushX = (p.rushX ?? px.x) + 460 * dt;
          if (!p.rushedHitUids) p.rushedHitUids = [];
          for (const z of sim.zombies) {
            if (!z.isDead && z.row === r && !p.rushedHitUids.includes(z.uid) && Math.abs(z.x - p.rushX) <= 34) {
              p.rushedHitUids.push(z.uid);
              damageZombie(sim, z, 300, { ignoreShield: true });
            }
          }
          if (p.rushX > CANVAS_W + 45) {
            cell.inner = null;
          }
          return;
        }

        // Infinut self regeneration (120 HP/s)
        if (p.id === 'infinut' && p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + 120 * dt);
        }
        // Mangrove / Coral Wall regeneration in water
        if ((p.id === 'mangrove_breaker' || p.id === 'coral_wall') && cell.hasWater && p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + (p.id === 'coral_wall' ? 30 : 40) * dt);
        }
        // Symbiotic Orchid healing
        if (p.id === 'symbiotic_orchid' && cell.inner) {
          cell.inner.hp = Math.min(cell.inner.maxHp, cell.inner.hp + 15 * dt);
        }

        // Cob Cannon / Banana Launcher / Tactical Gatling / Cotton Plant / Mecha-Pea manual cooldown tick
        if (p.id === 'mecha_pea') {
          if ((p.cobCooldown ?? 0) > 0) {
            p.cobCooldown = Math.max(0, (p.cobCooldown ?? 0) - dt * rate);
          }
        }
        if (
          p.id === 'cob_cannon' ||
          p.id === 'banana_launcher' ||
          p.id === 'tactical_gatling_pea' ||
          p.id === 'cotton_plant'
        ) {
          if ((p.cobCooldown ?? 0) > 0) {
            p.cobCooldown = Math.max(0, (p.cobCooldown ?? 0) - dt * rate);
          }
          return;
        }

        // Obsidian Fig passive throttle cooldown tick
        if (p.id === 'obsidian_fig') {
          if (p.specialTimer > 0) p.specialTimer = Math.max(0, p.specialTimer - dt);
          return;
        }

        // Spiky Pinecone rolling diagonally across lanes (up to 3 bounces)
        if (p.id === 'spiky_pinecone' && p.rolling && p.rollX !== undefined) {
          p.rollX += 360 * dt;
          if (!p.rushedHitUids) p.rushedHitUids = [];
          for (const z of sim.zombies) {
            if (
              !z.isDead &&
              !z.hypnotized &&
              z.row === p.row &&
              !p.rushedHitUids.includes(z.uid) &&
              Math.abs(z.x - p.rollX) <= 34
            ) {
              p.rushedHitUids.push(z.uid);
              damageZombie(sim, z, 90 * dmgMult);
              soundEngine.playHit();
              spawnParticles(sim, p.rollX, simGridToPixel(sim, p.row, 0).y, '#a16207', 8, 95);
              if (p.charges > 0) {
                p.charges -= 1;
                if (p.row <= 0) p.row = 1;
                else if (p.row >= rows - 1) p.row = rows - 2;
                else p.row = p.laneCycleIndex++ % 2 === 0 ? p.row - 1 : p.row + 1;
              }
            }
          }
          if (p.rollX > CANVAS_W + 45) {
            cell.inner = null;
          }
          return;
        }

        // Passive defensive / aura / trap plants with no periodic attack
        if (
          p.id === 'chard_guard' ||
          p.id === 'sun_bean' ||
          p.id === 'artichoke_guard' ||
          p.id === 'prickly_pear_nopal' ||
          p.id === 'holly_barrier' ||
          p.id === 'hypno_shroom' ||
          p.id === 'lucky_clover' ||
          p.id === 'goo_nut' ||
          p.id === 'bulwark_baobab'
        ) {
          return;
        }

        // Eclipse Sunflower: alternates Sun (+50) & Eclipse (+25 sun + silver coin) every 12s
        if (p.id === 'eclipse_sunflower') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = 12.0;
            p.attackAnimTimer = 0.3;
            const isEclipse = p.eclipsePhase === 'eclipse';
            if (!sim.infiniteSun) {
              sim.suns.push({
                uid: allocUid(sim),
                x: px.x + (Math.random() - 0.5) * 18,
                y: px.y - 18,
                targetY: px.y + 18,
                amount: isEclipse ? 25 : 50,
                lifetime: 0,
                maxLifetime: 10,
                fromSky: false,
                collected: false,
                collectProgress: 0,
              });
            }
            if (isEclipse) {
              spawnCoinOrb(sim, px.x + 12, px.y - 10, 'silver');
              p.eclipsePhase = 'sun';
            } else {
              p.eclipsePhase = 'eclipse';
            }
          }
          return;
        }

        // Crystal Sunflower: +50 sun every 24s (900 HP shield & hit sun drops handled in createPlantInstance & damagePlant)
        if (p.id === 'crystal_sunflower') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = 24.0;
            p.attackAnimTimer = 0.3;
            if (!sim.infiniteSun) {
              sim.suns.push({
                uid: allocUid(sim),
                x: px.x + (Math.random() - 0.5) * 16,
                y: px.y - 18,
                targetY: px.y + 18,
                amount: 50,
                lifetime: 0,
                maxLifetime: 10,
                fromSky: false,
                collected: false,
                collectProgress: 0,
              });
            }
          }
          return;
        }

        // Aloe Sap Healer: every 5s heals plant ahead (+350 HP) & cleanses chill, stun, blind, nets
        if (p.id === 'aloe_sap_healer') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0 && c + 1 < COLS) {
            const front = getPlantAt(sim, r, c + 1);
            if (
              front &&
              (front.hp < front.maxHp ||
                front.chillTimer > 0 ||
                front.stunTimer > 0 ||
                front.blindTimer > 0 ||
                (front.netBindHp ?? 0) > 0)
            ) {
              p.attackTimer = 5.0;
              p.attackAnimTimer = 0.28;
              front.hp = Math.min(front.maxHp, front.hp + 350);
              front.chillTimer = 0;
              front.stunTimer = 0;
              front.blindTimer = 0;
              front.netBindHp = 0;
              const fpx = gridToPixel(r, c + 1);
              spawnParticles(sim, fpx.x, fpx.y - 10, '#34d399', 10, 75);
              addFloatingText(sim, fpx.x, fpx.y - 26, '+350 Savia', '#34d399');
              soundEngine.playHeal();
            }
          }
          return;
        }

        // Mist Hydrangea: 3x3 cooling mist (-50% move/bite, 12 DPS, extinguishes fire/dynamite)
        if (p.id === 'mist_hydrangea') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = 1.0;
            for (const z of sim.zombies) {
              if (!z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.65 * CELL_W) {
                z.soakedTimer = Math.max(z.soakedTimer, 1.5);
                z.mistSlowTimer = Math.max(z.mistSlowTimer ?? 0, 1.5);
                damageZombie(sim, z, 12 * dmgMult, { ignoreArmor: false });
                if (
                  z.id === 'torch_explorer' ||
                  z.id === 'fire_breather_zombie' ||
                  z.id === 'spring_rocket_pyro' ||
                  z.id === 'carnival_torch_juggler' ||
                  z.id === 'dynamite_sapper' ||
                  z.id === 'pirate_powder_gunner' ||
                  z.id === 'west_gold_prospector'
                ) {
                  z.releasedSubUnits = true;
                  z.allStarCharged = false;
                }
              }
            }
          }
          return;
        }

        // #144 Tear Onion: continuous frontal irritating vapor 1.5 cells ahead
        if (p.id === 'tear_onion') {
          for (const z of sim.zombies) {
            if (!z.isDead && !z.hypnotized && z.row === r && z.x >= px.x - 15 && z.x <= px.x + 1.55 * CELL_W) {
              z.tearBlindTimer = Math.max(z.tearBlindTimer ?? 0, 0.4);
            }
          }
          return;
        }

        // #130 Sprouting Avocado: Stage 1 is a 1600 HP wall; Stage 2 generates +25 sun every 20s
        if (p.id === 'sprouting_avocado') {
          if ((p.avocadoStage ?? 1) === 1) return;
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = 20.0;
            p.attackAnimTimer = 0.28;
            if (!sim.infiniteSun) {
              sim.suns.push({
                uid: allocUid(sim),
                x: px.x,
                y: px.y - 18,
                targetY: px.y + 18,
                amount: 25,
                lifetime: 0,
                maxLifetime: 10,
                fromSky: false,
                collected: false,
                collectProgress: 0,
              });
            }
          }
          return;
        }

        // #121 Night Dahlia: +40 sun c/16s in night or Moonflower 3x3 (-75% = +10 in day alone)
        if (p.id === 'night_dahlia') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = 16.0;
            p.attackAnimTimer = 0.28;
            let moonLinked = sim.timeOfDay === 'night';
            if (!moonLinked) {
              for (let mr = Math.max(0, r - 1); mr <= Math.min(rows - 1, r + 1); mr++) {
                for (let mc = Math.max(0, c - 1); mc <= Math.min(COLS - 1, c + 1); mc++) {
                  if (sim.grid[mr][mc].inner?.id === 'moonflower') moonLinked = true;
                }
              }
            }
            const amount = moonLinked ? 40 : 10;
            if (!sim.infiniteSun) {
              sim.suns.push({
                uid: allocUid(sim),
                x: px.x,
                y: px.y - 18,
                targetY: px.y + 18,
                amount,
                lifetime: 0,
                maxLifetime: 10,
                fromSky: false,
                collected: false,
                collectProgress: 0,
              });
            }
          }
          return;
        }

        // #122 Flamethrower Chili: continuous 1.5-cell fire jet (12 dmg c/0.25s = 48 DPS) + melts 3x3 ice
        if (p.id === 'flamethrower_chili') {
          for (let mr = Math.max(0, r - 1); mr <= Math.min(rows - 1, r + 1); mr++) {
            for (let mc = Math.max(0, c - 1); mc <= Math.min(COLS - 1, c + 1); mc++) {
              const hz = sim.grid[mr][mc].hazard;
              if (hz && (hz.kind === 'ice_trail' || hz.kind === 'frost_floor')) sim.grid[mr][mc].hazard = null;
              const pl = sim.grid[mr][mc].inner;
              if (pl) pl.chillTimer = 0;
            }
          }
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const hits = sim.zombies.filter(
              (z) =>
                !z.isDead &&
                !z.hypnotized &&
                z.row === r &&
                !z.underground &&
                !z.paragliding &&
                z.x >= px.x - 15 &&
                z.x <= px.x + 1.65 * CELL_W,
            );
            if (hits.length > 0) {
              p.attackTimer = 0.25;
              p.attackAnimTimer = 0.22;
              for (const tz of hits) {
                const rm = rollMeleeOpts({ isFire: true, ignoreShield: true });
                damageZombie(sim, tz, 12 * dmgMult * rm.mult, rm.opts);
              }
              sim.fumeClouds.push({ kind: 'fire', x: px.x + 70, y: px.y, radius: 72, life: 0.22, maxLife: 0.22 });
            }
          }
          return;
        }

        // #124 Mantis Orchid: camouflaged when no enemy <= 1.55 cells; 0.65s scythe slash (38, 3rd 95 + break nets)
        if (p.id === 'mantis_orchid') {
          const targets = sim.zombies
            .filter(
              (z) =>
                !z.isDead &&
                !z.hypnotized &&
                z.row === r &&
                !z.underground &&
                !z.paragliding &&
                z.x >= px.x - 20 &&
                z.x <= px.x + 1.55 * CELL_W,
            )
            .sort((a, b) => a.x - b.x);
          if (targets.length === 0) {
            p.hidden = true;
            return;
          }
          p.hidden = false;
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = 0.65;
            p.attackAnimTimer = 0.22;
            p.hitCounter = (p.hitCounter ?? 0) + 1;
            const isThird = p.hitCounter % 3 === 0;
            const base = isThird ? 95 : 38;
            const rm = rollMeleeOpts({ ignoreShield: targets[0].id === 'mirror_zombie' });
            damageZombie(sim, targets[0], base * dmgMult * rm.mult, rm.opts);
            if (isThird) {
              breakNetsNear(sim, px.x + 40, px.y, 1.65 * CELL_W, 350);
              spawnParticles(sim, targets[0].x, px.y - 12, '#f472b6', 8, 90);
            }
            soundEngine.playHit();
          }
          return;
        }

        // #125 Snooze Shroom: on close contact puts up to 4 zombies in 2x2 to sleep for 5s and consumes
        if (p.id === 'snooze_shroom') {
          const trigger = sim.zombies.some(
            (z) =>
              !z.isDead &&
              !z.hypnotized &&
              !z.underground &&
              !z.paragliding &&
              Math.abs(z.row - r) <= 1 &&
              Math.abs(z.x - px.x) <= 0.95 * CELL_W,
          );
          if (trigger) {
            const victims = sim.zombies
              .filter(
                (z) =>
                  !z.isDead &&
                  !z.hypnotized &&
                  !z.underground &&
                  Math.abs(z.row - r) <= 1 &&
                  Math.abs(z.x - px.x) <= 1.55 * CELL_W,
              )
              .slice(0, 4);
            for (const vz of victims) {
              vz.sleepTimer = Math.max(vz.sleepTimer ?? 0, 5.0);
              vz.bitingTargetUid = null;
            }
            sim.fumeClouds.push({ kind: 'fume', x: px.x, y: px.y, radius: 130, life: 0.45, maxLife: 0.45 });
            spawnParticles(sim, px.x, px.y, '#c084fc', 16, 95);
            addFloatingText(sim, px.x, px.y - 24, '¡Zzz 5s!', '#d8b4fe');
            cell.inner = null;
          }
          return;
        }

        // #135 Wasabi Root: explodes on close approach (240 fire dmg in 1x1.5), burns nets/newspapers, pushes 0.8 + 1s stun
        if (p.id === 'wasabi_root') {
          const trigger = sim.zombies.some(
            (z) =>
              !z.isDead &&
              !z.hypnotized &&
              z.row === r &&
              !z.paragliding &&
              z.x >= px.x - 25 &&
              z.x <= px.x + 1.25 * CELL_W,
          );
          if (trigger) {
            for (const z of sim.zombies) {
              if (!z.isDead && !z.hypnotized && z.row === r && Math.abs(z.x - px.x) <= 1.55 * CELL_W) {
                const rm = rollMeleeOpts({ isFire: true, ignoreShield: false });
                damageZombie(sim, z, 240 * dmgMult * rm.mult, rm.opts);
                z.x = Math.min(CANVAS_W - 20, z.x + 0.8 * CELL_W);
                if (z.ccImmunityTimer <= 0) z.stunTimer = Math.max(z.stunTimer, 1.0);
              }
            }
            breakNetsNear(sim, px.x, px.y, 1.6 * CELL_W, 999);
            sim.fumeClouds.push({ kind: 'fire', x: px.x + 25, y: px.y, radius: 115, life: 0.42, maxLife: 0.42 });
            spawnParticles(sim, px.x, px.y, '#84cc16', 16, 145);
            soundEngine.playExplosion();
            cell.inner = null;
          }
          return;
        }

        // #131 Stink Rafflesia: 2x2 foul poison aura (6 dmg c/0.5s = 12 DPS) + 70% lane diversion outward
        if (p.id === 'stink_rafflesia') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const nearby = sim.zombies.filter(
              (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.25 * CELL_W,
            );
            if (nearby.length > 0) {
              p.attackTimer = 0.5;
              p.attackAnimTimer = 0.25;
              for (const z of nearby) {
                const rm = rollMeleeOpts({ ignoreArmor: true, ignoreShield: true });
                damageZombie(sim, z, 6 * dmgMult * rm.mult, rm.opts);
                z.poisonStacks = Math.max(z.poisonStacks, 1);
                z.poisonTimer = Math.max(z.poisonTimer, 2.5);
                if (!z.isGargantuar && Math.random() < 0.7) {
                  if (z.row === r) {
                    z.row = r === 0 ? 1 : r === rows - 1 ? rows - 2 : Math.random() < 0.5 ? r - 1 : r + 1;
                  } else if (z.row > r && z.row < rows - 1) {
                    z.row += 1;
                  } else if (z.row < r && z.row > 0) {
                    z.row -= 1;
                  }
                }
              }
            }
          }
          return;
        }

        // #139 Winter Snowdrop: 3x3 cryo pulse c/2.4s (20 ice + -40% slow; >=4s exposure = solid ice block 2.5s)
        if (p.id === 'winter_snowdrop') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const targets = sim.zombies.filter(
              (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.65 * CELL_W,
            );
            if (targets.length > 0) {
              p.attackTimer = 2.4;
              p.attackAnimTimer = 0.3;
              for (const z of targets) {
                const rm = rollMeleeOpts({ isIce: true });
                damageZombie(sim, z, 20 * dmgMult * rm.mult, rm.opts);
                if (z.ccImmunityTimer <= 0 && z.id !== 'zomboni' && z.id !== 'garg_frost') {
                  z.slowAmount = Math.max(z.slowAmount, 0.4);
                  z.slowTimer = Math.max(z.slowTimer, 2.6);
                  z.cryoExposureTimer = (z.cryoExposureTimer ?? 0) + 2.4;
                  if (z.cryoExposureTimer >= 4.0) {
                    z.cryoExposureTimer = 0;
                    z.freezeTimer = Math.max(z.freezeTimer, 2.5);
                    z.isFrozenIceBlock = true;
                  }
                }
              }
              spawnParticles(sim, px.x, px.y, '#bae6fd', 12, 95);
            }
          }
          return;
        }

        // #140 Ember Poppy: keeps 3x3 warm; lights 4 petals (c/1.2s) then launches 4 homing ember petals (85 + burn)
        if (p.id === 'ember_poppy') {
          for (let mr = Math.max(0, r - 1); mr <= Math.min(rows - 1, r + 1); mr++) {
            for (let mc = Math.max(0, c - 1); mc <= Math.min(COLS - 1, c + 1); mc++) {
              const hz = sim.grid[mr][mc].hazard;
              if (hz && (hz.kind === 'ice_trail' || hz.kind === 'frost_floor')) sim.grid[mr][mc].hazard = null;
              const pl = sim.grid[mr][mc].inner;
              if (pl) pl.chillTimer = 0;
            }
          }
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            if ((p.petalsLit ?? 0) < 4) {
              p.petalsLit = (p.petalsLit ?? 0) + 1;
              p.attackTimer = 1.2;
            } else if (sim.zombies.some((z) => !z.isDead && !z.hypnotized && !z.underground)) {
              p.petalsLit = 0;
              p.attackTimer = 1.2;
              p.attackAnimTimer = 0.3;
              for (let k = 0; k < 4; k++) {
                sim.projectiles.push(
                  makeProj(sim, 'ember_petal', r, px.x + (k - 1.5) * 8, px.y - 14, 420, (k - 1.5) * 45, 85 * dmgMult, {
                    isFire: true,
                    appliesBurn: true,
                    homingMode: 'highest_hp',
                  }),
                );
              }
              soundEngine.playShoot();
            }
          }
          return;
        }

        // #156 Chomper: swallows non-Garg <= 1.5 cells (1500 dmg + 18s chew) or bites Gargantuar (320 c/1.5s)
        if (p.id === 'chomper') {
          if ((p.chomperChewTimer ?? 0) > 0) return;
          const prey = sim.zombies
            .filter(
              (z) =>
                !z.isDead &&
                !z.hypnotized &&
                z.row === r &&
                !z.underground &&
                !z.paragliding &&
                z.x >= px.x - 15 &&
                z.x <= px.x + 1.55 * CELL_W,
            )
            .sort((a, b) => a.x - b.x)[0];
          if (!prey) return;
          if (!prey.isGargantuar) {
            const rm = rollMeleeOpts({ ignoreArmor: true, ignoreShield: true });
            damageZombie(sim, prey, 1500 * dmgMult * rm.mult, rm.opts);
            p.chomperChewTimer = 18.0;
            p.attackAnimTimer = 0.45;
            soundEngine.playChomp();
          } else {
            p.attackTimer -= dt * rate;
            if (p.attackTimer <= 0) {
              p.attackTimer = 1.5;
              p.attackAnimTimer = 0.35;
              const rm = rollMeleeOpts({ ignoreArmor: false });
              damageZombie(sim, prey, 320 * dmgMult * rm.mult, rm.opts);
              soundEngine.playChomp();
            }
          }
          return;
        }

        // #159 Caulipower: every 11s hypnotizes 1 random non-Gargantuar enemy
        if (p.id === 'caulipower') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const pool = sim.zombies.filter(
              (z) => !z.isDead && !z.hypnotized && !z.isGargantuar && !z.underground && !z.isIllusion && !z.isZomboss,
            );
            if (pool.length > 0) {
              p.attackTimer = 11.0;
              p.attackAnimTimer = 0.35;
              const picked = pool[Math.floor(Math.random() * pool.length)];
              picked.hypnotized = true;
              picked.sleepTimer = 0;
              picked.freezeTimer = 0;
              picked.stunTimer = 0;
              picked.confusedTimer = 0;
              picked.bitingTargetUid = null;
              const zy = gridToPixel(picked.row, 0).y;
              spawnParticles(sim, picked.x, zy - 18, '#f472b6', 12, 95);
              addFloatingText(sim, picked.x, zy - 30, '¡Hipnosis!', '#f472b6');
              soundEngine.playWarp();
            }
          }
          return;
        }

        // #157 Cactus: hides <= 1 cell as invulnerable 22 DPS ground spikes, else fires piercing cactus_needle (30 or 65)
        if (p.id === 'cactus') {
          const closeNonAir = sim.zombies.some(
            (z) => !z.isDead && !z.hypnotized && z.row === r && !z.paragliding && Math.abs(z.x - px.x) <= 1.0 * CELL_W,
          );
          if (closeNonAir) {
            p.hidden = true;
            for (const z of sim.zombies) {
              if (!z.isDead && !z.hypnotized && z.row === r && !z.paragliding && z.id !== 'jet_aviator_zombie' && Math.abs(z.x - px.x) <= 46) {
                damageZombie(sim, z, 22 * dmgMult * dt, { ignoreArmor: false });
              }
            }
            return;
          }
          p.hidden = false;
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0 && hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 1.5;
            p.attackAnimTimer = 0.2;
            const needleDmg = (p.permanentEmpowered ? 65 : 30) * dmgMult;
            sim.projectiles.push(
              makeProj(sim, 'cactus_needle', r, px.x + 20, px.y - 8, 520, 0, needleDmg, {
                piercing: true,
                pierceLeft: 3,
                isAntiAirBonus: true,
              }),
            );
            soundEngine.playShoot();
          }
          return;
        }

        // #150 Screaming Mandrake: screams 3x3 at <= 2 cells (c/8.5s): 65 dmg, breaks ice/immunity, push 1.5 + 3s reverse
        if (p.id === 'screaming_mandrake') {
          p.attackTimer = Math.max(0, p.attackTimer - dt * rate);
          if (p.attackTimer <= 0) {
            const trigger = sim.zombies.some(
              (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 2.0 * CELL_W,
            );
            if (trigger) {
              p.attackTimer = 8.5;
              p.attackAnimTimer = 0.45;
              for (const z of sim.zombies) {
                if (!z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.85 * CELL_W) {
                  const rm = rollMeleeOpts({ ignoreShield: true });
                  damageZombie(sim, z, 65 * dmgMult * rm.mult, rm.opts);
                  z.freezeTimer = 0;
                  z.isFrozenIceBlock = false;
                  z.ccImmunityTimer = 0;
                  z.silencedTimer = Math.max(z.silencedTimer, 4.0);
                  z.confusedTimer = Math.max(z.confusedTimer ?? 0, 3.0);
                  z.x = Math.min(CANVAS_W - 20, z.x + 1.5 * CELL_W);
                }
              }
              sim.fumeClouds.push({ kind: 'thyme', x: px.x, y: px.y, radius: 155, life: 0.4, maxLife: 0.4 });
              addFloatingText(sim, px.x, px.y - 26, '¡AAAH!', '#facc15');
              soundEngine.playExplosion();
            }
          }
          return;
        }

        // #132 Drum Beet: seismic 3.5-cell wave c/1.9s (55 dmg, 110 & unearth miners, ground flyers)
        if (p.id === 'drum_beet') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const hits = sim.zombies.filter(
              (z) => !z.isDead && !z.hypnotized && z.row === r && z.x >= px.x - 15 && z.x <= px.x + 3.6 * CELL_W,
            );
            if (hits.length > 0) {
              p.attackTimer = 1.9;
              p.attackAnimTimer = 0.28;
              for (const z of hits) {
                const wasUnder = z.underground;
                if (wasUnder) {
                  z.underground = false;
                  z.baseSpeed = Math.abs(z.baseSpeed) || 22;
                }
                if (isAirborneZombie(z)) {
                  z.paragliding = false;
                  z.airborneTimer = 0;
                  z.yOffset = 0;
                }
                const rm = rollMeleeOpts({ ignoreShield: true });
                damageZombie(sim, z, (wasUnder ? 110 : 55) * dmgMult * rm.mult, rm.opts);
              }
              sim.fumeClouds.push({ kind: 'thyme', x: px.x + 130, y: px.y, radius: 155, life: 0.3, maxLife: 0.3 });
              soundEngine.playHit();
            }
          }
          return;
        }

        // #129 Killer Sunflower: melee 1.5 cells c/0.8s scaling with sun reserve (25 + floor(sun/25), max +100)
        if (p.id === 'killer_sunflower') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const targets = sim.zombies
              .filter(
                (z) =>
                  !z.isDead &&
                  !z.hypnotized &&
                  z.row === r &&
                  !z.underground &&
                  !z.paragliding &&
                  z.x >= px.x - 20 &&
                  z.x <= px.x + 1.55 * CELL_W,
              )
              .sort((a, b) => a.x - b.x)
              .slice(0, 2);
            if (targets.length > 0) {
              p.attackTimer = 0.8;
              p.attackAnimTimer = 0.24;
              const bonus = Math.min(100, Math.floor(sim.sun / 25));
              for (const tz of targets) {
                const rm = rollMeleeOpts({ ignoreShield: tz.id === 'mirror_zombie' });
                damageZombie(sim, tz, (25 + bonus) * dmgMult * rm.mult, rm.opts);
              }
              soundEngine.playHit();
            }
          }
          return;
        }

        // #165 Pokra: 2-cell piercing melee c/0.65s (22 dmg + -20% slow up to 3 targets), every 5th hit launches stinger (65)
        if (p.id === 'pokra') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const targets = sim.zombies
              .filter(
                (z) =>
                  !z.isDead &&
                  !z.hypnotized &&
                  z.row === r &&
                  !z.underground &&
                  !z.paragliding &&
                  z.x >= px.x - 15 &&
                  z.x <= px.x + 2.1 * CELL_W,
              )
              .sort((a, b) => a.x - b.x)
              .slice(0, 3);
            if (targets.length > 0) {
              p.attackTimer = 0.65;
              p.attackAnimTimer = 0.22;
              p.hitCounter = (p.hitCounter ?? 0) + 1;
              for (const tz of targets) {
                const rm = rollMeleeOpts({ ignoreShield: true });
                damageZombie(sim, tz, 22 * dmgMult * rm.mult, rm.opts);
                if (tz.ccImmunityTimer <= 0) {
                  tz.slowAmount = Math.max(tz.slowAmount, 0.2);
                  tz.slowTimer = Math.max(tz.slowTimer, 2.0);
                }
              }
              if (p.hitCounter % 5 === 0) {
                sim.projectiles.push(
                  makeProj(sim, 'pokra_stinger', r, px.x + 24, px.y - 6, 520, 0, 65 * dmgMult, {
                    piercing: true,
                    pierceLeft: 5,
                    appliesSlow: 0.2,
                  }),
                );
              }
              soundEngine.playHit();
            }
          }
          return;
        }

        // Instant One-Use Plants (cherry_bomb, jalapeno, frost_mint, blover, gold_bloom, confetti_pop, shrinking_violet)
        if (
          p.id === 'cherry_bomb' ||
          p.id === 'jalapeno' ||
          p.id === 'frost_mint' ||
          p.id === 'blover' ||
          p.id === 'gold_bloom' ||
          p.id === 'confetti_pop' ||
          p.id === 'shrinking_violet'
        ) {
          if (p.stateAge < 0.14) return;
          if (p.id === 'cherry_bomb') {
            for (const z of sim.zombies) {
              if (!z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.65 * CELL_W) {
                damageZombie(sim, z, 1800, { isFire: true, ignoreShield: true });
              }
            }
            breakNetsNear(sim, px.x, px.y, 1.75 * CELL_W, 999);
            addObsidianChargesIn3x3(sim, r, c, 2, true);
            sim.fumeClouds.push({ kind: 'explosion', x: px.x, y: px.y, radius: 165, life: 0.5, maxLife: 0.5 });
            spawnParticles(sim, px.x, px.y, '#ef4444', 18, 175);
            soundEngine.playExplosion();
          } else if (p.id === 'shrinking_violet') {
            for (let zi = sim.zombies.length - 1; zi >= 0; zi--) {
              const z = sim.zombies[zi];
              if (!z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.65 * CELL_W) {
                if (z.id === 'imp_themed' || z.id === 'zombie_chicken' || z.id === 'zombie_wasp' || z.id === 'mini_symbiont') {
                  z.hp = 0;
                  handleZombieZeroHp(sim, z);
                } else {
                  z.shrunk = true;
                }
              }
            }
            sim.fumeClouds.push({ kind: 'violet_shrink', x: px.x, y: px.y, radius: 170, life: 0.55, maxLife: 0.55 });
            spawnParticles(sim, px.x, px.y, '#c084fc', 18, 160);
            soundEngine.playWarp();
          } else if (p.id === 'jalapeno') {
            for (const z of sim.zombies) {
              if (!z.isDead && z.row === r) {
                damageZombie(sim, z, 1800, { isFire: true, ignoreShield: true });
              }
            }
            for (let cc = 0; cc < COLS; cc++) {
              if (sim.grid[r][cc].hazard?.kind === 'ice_trail') sim.grid[r][cc].hazard = null;
              const pl = sim.grid[r][cc].inner;
              if (pl) pl.chillTimer = 0;
            }
            sim.fumeClouds.push({ kind: 'fire', x: GRID_ORIGIN_X + 4.5 * CELL_W, y: px.y, radius: 480, life: 0.55, maxLife: 0.55 });
            soundEngine.playExplosion();
          } else if (p.id === 'frost_mint') {
            for (const z of sim.zombies) {
              if (!z.isDead) {
                z.slowAmount = Math.max(z.slowAmount, 0.5);
                z.slowTimer = Math.max(z.slowTimer, 6.0);
                if (z.row === r) {
                  z.freezeTimer = Math.max(z.freezeTimer, 2.0);
                  damageZombie(sim, z, 40, { ignoreArmor: true });
                }
              }
            }
            spawnParticles(sim, px.x, px.y, '#67e8f9', 20, 180);
          } else if (p.id === 'blover') {
            for (let idx = sim.zombies.length - 1; idx >= 0; idx--) {
              const z = sim.zombies[idx];
              if (!z.isDead && isAirborneZombie(z)) {
                z.hp = 0;
                handleZombieZeroHp(sim, z);
              }
            }
            soundEngine.playWind();
            addFloatingText(sim, px.x, px.y - 20, '¡VENDAVAL!', '#a5f3fc');
          } else if (p.id === 'gold_bloom') {
            if (!sim.infiniteSun) sim.sun += 375;
            addFloatingText(sim, px.x, px.y - 24, '+375 ☀', '#fde047', 1.4);
            soundEngine.playSun();
          } else if (p.id === 'confetti_pop') {
            for (const z of sim.zombies) {
              if (!z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.6 * CELL_W) {
                damageZombie(sim, z, 450, { ignoreShield: true });
                z.stunTimer = Math.max(z.stunTimer, 3.0);
              }
            }
            if (!sim.infiniteSun) sim.sun += 50;
            spawnParticles(sim, px.x, px.y, '#f472b6', 24, 185);
            soundEngine.playExplosion();
          }
          cell.inner = null;
          return;
        }

        // Squash leap & slam
        if (p.id === 'squash') {
          if ((p.squashTimer ?? 0) > 0) {
            p.squashTimer = (p.squashTimer ?? 0) - dt;
            if (p.squashTimer <= 0) {
              const target = sim.zombies.find(
                (z) => !z.isDead && z.row === r && !z.paragliding && Math.abs(z.x - px.x) <= 1.5 * CELL_W,
              );
              const slamX = target ? target.x : px.x;
              for (const z of sim.zombies) {
                if (!z.isDead && z.row === r && !z.paragliding && Math.abs(z.x - slamX) <= 72) {
                  damageZombie(sim, z, 1800, { ignoreArmor: false });
                }
              }
              sim.fumeClouds.push({ kind: 'explosion', x: slamX, y: px.y, radius: 75, life: 0.35, maxLife: 0.35 });
              soundEngine.playExplosion();
              cell.inner = null;
            }
          } else {
            const trigger = sim.zombies.find(
              (z) => !z.isDead && z.row === r && !z.paragliding && Math.abs(z.x - px.x) <= 1.45 * CELL_W,
            );
            if (trigger) {
              p.squashTimer = 0.35;
              p.attackAnimTimer = 0.35;
            }
          }
          return;
        }

        // Spikeweed / Spikerock / Lava Lichen ground DPS
        if (p.id === 'spikeweed' || p.id === 'spikerock' || p.id === 'lava_lichen') {
          if (p.id === 'lava_lichen') {
            for (let mr = Math.max(0, r - 1); mr <= Math.min(ROWS - 1, r + 1); mr++) {
              for (let mc = Math.max(0, c - 1); mc <= Math.min(COLS - 1, c + 1); mc++) {
                if (sim.grid[mr][mc].hazard?.kind === 'ice_trail') sim.grid[mr][mc].hazard = null;
                const pl = sim.grid[mr][mc].inner;
                if (pl) pl.chillTimer = 0;
              }
            }
          }
          const dps = p.id === 'spikerock' ? 45 : p.id === 'spikeweed' ? 25 : 20;
          for (const z of sim.zombies) {
            if (!z.isDead && z.row === r && !z.paragliding && z.id !== 'jet_aviator_zombie' && Math.abs(z.x - px.x) <= 46) {
              damageZombie(sim, z, dps * dmgMult * dt, { isFire: p.id === 'lava_lichen' });
            }
          }
          return;
        }

        // Void Lotus vortex pull + DPS
        if (p.id === 'void_lotus') {
          for (const z of sim.zombies) {
            if (!z.isDead && Math.hypot(z.x - px.x, gridToPixel(z.row, 0).y - px.y) <= 1.55 * CELL_W) {
              if (!z.isGargantuar) {
                z.x += (px.x - z.x) * Math.min(1, dt * 1.5);
              }
              damageZombie(sim, z, 25 * dmgMult * dt, { ignoreShield: true });
            }
          }
          return;
        }

        // Gear Nut periodic saw
        if (p.id === 'gear_nut') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const biter = sim.zombies.find((z) => !z.isDead && z.row === r && Math.abs(z.x - px.x) <= 65);
            if (biter) {
              p.attackTimer = 1.5;
              p.attackAnimTimer = 0.2;
              damageZombie(sim, biter, 35 * dmgMult);
            }
          }
          return;
        }

        // Lantern Berry clears ink and reveals stealth in 3x3
        if (p.id === 'lantern_berry') {
          for (const z of sim.zombies) {
            if (!z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.8 * CELL_W) {
              z.stealthRevealed = true;
            }
          }
          for (let fi = sim.fumeClouds.length - 1; fi >= 0; fi--) {
            const cl = sim.fumeClouds[fi];
            if (cl.kind === 'ink' && Math.hypot(cl.x - px.x, cl.y - px.y) <= 220) {
              sim.fumeClouds.splice(fi, 1);
            }
          }
          return;
        }

        // Magnet Shroom strips metallic armor/poles in 3x3 every 10s
        if (p.id === 'magnet_shroom') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const metalTarget = sim.zombies.find(
              (z) =>
                !z.isDead &&
                Math.abs(z.row - r) <= 1 &&
                Math.abs(z.x - px.x) <= 1.85 * CELL_W &&
                ((z.armorHp > 0 && (z.armorType === 'bucket' || z.armorType === 'helmet')) ||
                  (z.shieldHp > 0 && (z.armorType === 'plate' || z.armorType === 'shield')) ||
                  z.hasPole),
            );
            if (metalTarget && stripMetalFromZombie(sim, metalTarget)) {
              p.attackTimer = 10.0;
              p.attackAnimTimer = 0.3;
              soundEngine.playZap();
            }
          }
          return;
        }

        // Nectar Cup heals 3x3 (+200 HP) and spawns +25 sun every 16s
        if (p.id === 'nectar_cup') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = 16.0;
            healCellAndNeighbors(sim, r, c, 200);
            sim.suns.push({
              uid: allocUid(sim),
              x: px.x,
              y: px.y - 16,
              targetY: px.y + 18,
              amount: 25,
              lifetime: 0,
              maxLifetime: 10,
              fromSky: false,
              collected: false,
              collectProgress: 0,
            });
          }
          return;
        }

        // Solar Ivy outer producer (+25 sun c/18s)
        if (p.id === 'solar_ivy') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = 18.0;
            sim.suns.push({
              uid: allocUid(sim),
              x: px.x,
              y: px.y - 16,
              targetY: px.y + 18,
              amount: 25,
              lifetime: 0,
              maxLifetime: 10,
              fromSky: false,
              collected: false,
              collectProgress: 0,
            });
          }
          return;
        }

        // Potato Mine arming & explosion
        if (p.id === 'potatomine') {
          if (!p.armed) {
            p.armTimer -= dt;
            if (p.armTimer <= 0) p.armed = true;
          } else {
            const trigger = sim.zombies.find(
              (z) => !z.isDead && z.row === r && !z.paragliding && Math.abs(z.x - px.x) <= 44,
            );
            if (trigger) {
              for (const z of sim.zombies) {
                if (!z.isDead && z.row === r && Math.abs(z.x - px.x) <= 68) {
                  damageZombie(sim, z, 1800, { ignoreArmor: false, isFire: true });
                }
              }
              sim.fumeClouds.push({ kind: 'explosion', x: px.x, y: px.y, radius: 75, life: 0.4, maxLife: 0.4 });
              spawnParticles(sim, px.x, px.y, '#fb923c', 14, 150);
              soundEngine.playExplosion();
              cell.inner = null;
              return;
            }
          }
          return;
        }

        // Sun producers (including twin_sunflower and moonflower)
        if (
          p.id === 'sunflower' ||
          p.id === 'twin_sunflower' ||
          p.id === 'sunshroom' ||
          p.id === 'rhizome_clover' ||
          p.id === 'moonflower'
        ) {
          if (p.id === 'sunshroom' && !p.grown) {
            p.growthTimer -= dt;
            if (p.growthTimer <= 0) p.grown = true;
          }
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = p.id === 'rhizome_clover' || p.id === 'moonflower' ? 22 : 24;
            if (p.id === 'twin_sunflower') {
              for (const offX of [-16, 16]) {
                sim.suns.push({
                  uid: allocUid(sim),
                  x: px.x + offX,
                  y: px.y - 18,
                  targetY: px.y + 18,
                  amount: 50,
                  lifetime: 0,
                  maxLifetime: 10,
                  fromSky: false,
                  collected: false,
                  collectProgress: 0,
                });
              }
            } else {
              let amount = 50;
              if (p.id === 'sunshroom') {
                amount = p.grown ? 50 : 25;
              } else if (p.id === 'rhizome_clover') {
                amount = Math.min(55, 15 + Math.max(0, cloverCount - 1) * 10);
              } else if (p.id === 'moonflower') {
                let adjShadow = 0;
                for (let rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
                  for (let cc = Math.max(0, c - 1); cc <= Math.min(COLS - 1, c + 1); cc++) {
                    if (rr === r && cc === c) continue;
                    const nb = sim.grid[rr][cc].inner;
                    if (
                      nb &&
                      (nb.id === 'moonflower' ||
                        nb.id === 'shadow_peashooter' ||
                        nb.id === 'shadow_rose' ||
                        resolvePlantDef(nb.id).isMushroom)
                    ) {
                      adjShadow++;
                    }
                  }
                }
                amount = Math.min(100, 25 + adjShadow * 25);
              }
              sim.suns.push({
                uid: allocUid(sim),
                x: px.x + (Math.random() - 0.5) * 20,
                y: px.y - 18,
                targetY: px.y + 18,
                amount,
                lifetime: 0,
                maxLifetime: 10,
                fromSky: false,
                collected: false,
                collectProgress: 0,
              });
            }
            p.attackAnimTimer = 0.3;
          }
          return;
        }

        // Tangerine periodic shell
        if (p.id === 'tangerine') {
          p.specialTimer -= dt * rate;
          if (p.specialTimer <= 0) {
            p.specialTimer = 12.0;
            if (sim.zombies.some((z) => !z.isDead && z.row === r && z.x > px.x)) {
              sim.tangerineShells.push({ uid: allocUid(sim), row: r, x: px.x + 20, vx: 210 });
            }
          }
          return;
        }

        // Welwitschia Mirage projection 2 cells ahead
        if (p.id === 'welwitschia_mirage') {
          p.specialTimer -= dt;
          if (p.specialTimer <= 0) {
            p.specialTimer = 14.0;
            const mc = Math.min(COLS - 1, c + 2);
            const existing = sim.mirageWalls.find((m) => m.plantUid === p.uid);
            if (!existing) {
              sim.mirageWalls.push({
                uid: allocUid(sim),
                plantUid: p.uid,
                row: r,
                col: mc,
                hp: 1200,
                maxHp: 1200,
                respawnTimer: 14.0,
              });
            } else {
              existing.hp = 1200;
            }
          }
          return;
        }

        // Pitcher Pit trap
        if (p.id === 'pitcher_pit') {
          if (p.digestTimer > 0) {
            p.digestTimer -= dt;
            if (p.digestTimer <= 0) p.swallowedCount = 0;
            return;
          }
          const prey = sim.zombies.find(
            (z) =>
              !z.isDead &&
              z.row === r &&
              !z.isGargantuar &&
              Math.abs(z.x - px.x) <= 44,
          );
          if (prey) {
            if (prey.id === 'zombie_wasp') {
              damageZombie(sim, prey, 500, { ignoreArmor: true });
              p.swallowedCount += 1;
              if (p.swallowedCount >= 3) p.digestTimer = 3.0;
            } else {
              damageZombie(sim, prey, 99999, { ignoreArmor: true, ignoreShield: true });
              p.digestTimer = prey.underground || prey.submerged ? 3.0 : 6.0;
            }
          }
          return;
        }

        // Sticky Dew mucilage aura (self + 1 forward cell)
        if (p.id === 'sticky_dew') {
          cell.hazard = { kind: 'sticky_dew', hp: 999, maxHp: 999, timer: 1.5, sourceUid: p.uid };
          if (c + 1 < COLS && !sim.grid[r][c + 1].hazard) {
            sim.grid[r][c + 1].hazard = { kind: 'sticky_dew', hp: 999, maxHp: 999, timer: 1.5, sourceUid: p.uid };
          }
          for (const z of sim.zombies) {
            if (!z.isDead && z.row === r && z.x >= px.x - 45 && z.x <= px.x + CELL_W + 45) {
              if (z.ccImmunityTimer <= 0) {
                z.slowAmount = Math.max(z.slowAmount, 0.55);
                z.slowTimer = Math.max(z.slowTimer, 0.35);
              }
              damageZombie(sim, z, 15 * dmgMult * dt, { ignoreArmor: true });
            }
          }
          return;
        }

        // Sinkhole Tule
        if (p.id === 'sinkhole_tule') {
          if (p.digestTimer > 0) {
            p.digestTimer -= dt;
            if (p.digestTimer <= 0) p.swallowedCount = 0;
            return;
          }
          let count = 0;
          for (const z of sim.zombies) {
            if (!z.isDead && z.row === r && Math.abs(z.x - px.x) <= 46) {
              z.slowAmount = Math.max(z.slowAmount, 0.5);
              z.slowTimer = Math.max(z.slowTimer, 0.25);
              damageZombie(sim, z, 18 * dmgMult * dt, { ignoreArmor: true });
              count++;
              if (count >= 3) break;
            }
          }
          if (count >= 3) {
            p.swallowedCount += 1;
            p.digestTimer = 5.0;
          }
          return;
        }

        // Slip Moss
        if (p.id === 'slip_moss') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const onTile = sim.zombies.filter((z) => !z.isDead && z.row === r && Math.abs(z.x - px.x) <= 48);
            if (onTile.length > 0) {
              p.attackTimer = 2.5;
              for (const z of onTile) {
                z.x = Math.min(CANVAS_W - 20, z.x + 0.8 * CELL_W);
                z.soakedTimer = 5.0;
              }
            }
          }
          return;
        }

        // Polar Gentian aura (-30% speed in 3x3 + periodic 1.2s freeze every 6s)
        if (p.id === 'polar_gentian') {
          let frontZ: ZombieInstance | null = null;
          for (const z of sim.zombies) {
            if (!z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.5 * CELL_W) {
              if (z.ccImmunityTimer <= 0 && z.id !== 'zomboni' && z.id !== 'garg_frost') {
                z.slowAmount = Math.max(z.slowAmount, 0.3);
                z.slowTimer = Math.max(z.slowTimer, 0.35);
                if (!frontZ || z.x < frontZ.x) frontZ = z;
              }
            }
          }
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0 && frontZ) {
            p.attackTimer = 6.0;
            frontZ.freezeTimer = Math.max(frontZ.freezeTimer, 1.2);
          }
          return;
        }

        // Orbit Thistle
        if (p.id === 'orbit_thistle') {
          if (p.specialTimer > 0) p.specialTimer = Math.max(0, p.specialTimer - dt);
          if (p.orbitExpandedTimer > 0) p.orbitExpandedTimer = Math.max(0, p.orbitExpandedTimer - dt);
          const orbitRad = (p.orbitExpandedTimer > 0 ? 2.5 : 1.2) * CELL_W;
          for (const z of sim.zombies) {
            if (!z.isDead && Math.hypot(z.x - px.x, gridToPixel(z.row, 0).y - px.y) <= orbitRad) {
              damageZombie(sim, z, 28 * dmgMult * dt);
            }
          }
          return;
        }

        // Ink Puffball auto trigger on step
        if (p.id === 'ink_puffball') {
          if (p.specialTimer > 0) p.specialTimer = Math.max(0, p.specialTimer - dt);
          else if (sim.zombies.some((z) => !z.isDead && z.row === r && Math.abs(z.x - px.x) <= 55)) {
            triggerPlantClickAbility(sim, r, c);
          }
          return;
        }

        // Dodder Link (links up to 3 zombies in 3x3)
        if (p.id === 'dodder_link') {
          const nearby = sim.zombies
            .filter((z) => !z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.6 * CELL_W)
            .slice(0, 3);
          for (const z of nearby) {
            z.linkedGroupId = p.uid;
          }
          return;
        }

        // Capacitor Nopal laser discharge when >= 1 charge & zombie in lane
        if (p.id === 'capacitor_nopal') {
          if (p.charges > 0 && sim.zombies.some((z) => !z.isDead && z.row === r && z.x > px.x)) {
            p.charges -= 1;
            for (const z of sim.zombies) {
              if (!z.isDead && z.row === r && z.x > px.x) {
                damageZombie(sim, z, 180 * dmgMult, { ignoreArmor: true });
              }
            }
            if (!sim.infiniteSun) sim.sun += 25;
            sim.fumeClouds.push({ kind: 'solar_beam', x: px.x + 360, y: px.y, radius: 420, life: 0.35, maxLife: 0.35 });
          }
          return;
        }

        // Echo Cypress copies plant 1 col behind at 50% rate/power
        if (p.id === 'echo_cypress') {
          const behind = c > 0 ? sim.grid[r][c - 1].inner : null;
          const behindDef = behind ? resolvePlantDef(behind.id) : null;
          if (behind && behindDef && behindDef.damage > 0) {
            p.attackTimer -= dt * rate;
            if (p.attackTimer <= 0) {
              const target = sim.zombies.find((z) => !z.isDead && z.row === r && z.x >= px.x);
              if (target) {
                p.attackTimer = Math.max(0.8, (behindDef.attackInterval || 1.4) * 1.5);
                sim.projectiles.push(
                  makeProj(sim, 'pea', r, px.x + 18, px.y - 6, 460, 0, Math.round(behindDef.damage * 0.75)),
                );
              }
            }
          }
          return;
        }

        // Skip blind plants
        if (p.blindTimer > 0) return;

        // Celery Stalker (Apio Furtivo) exact ambush state machine
        if (p.id === 'celerystalker') {
          const rearZombies = sim.zombies.filter(
            (z) =>
              !z.isDead &&
              z.row === r &&
              !z.underground &&
              !z.paragliding &&
              z.x >= px.x - 115 &&
              z.x < px.x - 15,
          );
          if (rearZombies.length > 0) {
            if (p.hidden) {
              p.hidden = false;
              p.attackTimer = 0; // Immediate first punch upon emergence
            }
            p.emergeCooldown = 1.2;
            p.attackTimer -= dt * rate;
            if (p.attackTimer <= 0) {
              p.attackTimer = 0.25;
              p.punchHand = p.punchHand === 1 ? 0 : 1;
              p.attackAnimTimer = 0.18;
              for (const rz of rearZombies) {
                damageZombie(sim, rz, 22 * dmgMult, { ignoreShield: rz.id === 'mirror_zombie' });
                if (rz.id === 'fairy_thorn_knight' && rz.silencedTimer <= 0) {
                  damagePlant(sim, p.row, p.col, 10);
                }
              }
              soundEngine.playHit();
            }
          } else {
            if (!p.hidden && sim.mode === 'sandbox' && p.emergeCooldown > 0) {
              p.attackTimer -= dt * rate;
              if (p.attackTimer <= 0) {
                p.attackTimer = 0.25;
                p.punchHand = p.punchHand === 1 ? 0 : 1;
                p.attackAnimTimer = 0.18;
              }
            }
            p.emergeCooldown = Math.max(0, p.emergeCooldown - dt);
            if (p.emergeCooldown <= 0) p.hidden = true;
          }
          return;
        }

        // Mimosa Pudica (folds 4s when zombie <= 1 cell, shoots behind)
        if (p.id === 'mimosa_pudica') {
          if (p.foldedTimer > 0) {
            p.foldedTimer = Math.max(0, p.foldedTimer - dt);
            p.attackTimer -= dt * rate;
            if (p.attackTimer <= 0) {
              const rear = sim.zombies.find((z) => !z.isDead && z.row === r && z.x <= px.x && px.x - z.x <= 5 * CELL_W);
              if (rear) {
                p.attackTimer = 1.3;
                sim.projectiles.push(makeProj(sim, 'dart', r, px.x - 16, px.y, -480, 0, 45 * dmgMult));
              }
            }
            return;
          }
          if (sim.zombies.some((z) => !z.isDead && z.row === r && Math.abs(z.x - px.x) <= CELL_W)) {
            p.foldedTimer = 4.0;
            return;
          }
        }

        // Update Shadow Peashooter moonflower aura status every tick (for rendering and bite trap)
        if (p.id === 'shadow_peashooter') {
          let moonNearby = sim.timeOfDay === 'night';
          if (!moonNearby) {
            for (let mr = Math.max(0, r - 1); mr <= Math.min(ROWS - 1, r + 1); mr++) {
              for (let mc = Math.max(0, c - 1); mc <= Math.min(COLS - 1, c + 1); mc++) {
                if (sim.grid[mr][mc].inner?.id === 'moonflower') moonNearby = true;
              }
            }
          }
          p.shadowPowered = moonNearby;
        }

        // Standard cooldown tick for offensive plants
        p.attackTimer -= dt * rate;
        if (p.attackTimer > 0) return;

        // Rose of Jericho auto-roll in wind_gust
        if (p.id === 'rose_of_jericho' && sim.activeWeather === 'wind_gust' && !p.rootedForward) {
          p.rolling = true;
          p.rollX = px.x;
          return;
        }

        // Dandelion wind_gust 5-seed volley
        if (p.id === 'dandelion' && sim.activeWeather === 'wind_gust' && p.specialTimer <= 0) {
          p.specialTimer = 14.0;
          p.attackTimer = 8.0;
          for (let k = 0; k < 5; k++) {
            const tr = k % rows;
            sim.projectiles.push(makeProj(sim, 'dandelion', tr, px.x + 15, px.y - 10, 390, (tr - r) * 65, 45 * dmgMult, { aoeRadius: 76 }));
          }
          soundEngine.playShoot();
          return;
        }
        if (p.specialTimer > 0) p.specialTimer = Math.max(0, p.specialTimer - dt);

        // Hura Dynamite (detonates 2x2 if zombie <= 1.5 cells, else 3 piercing fan seeds)
        if (p.id === 'hura_dynamite') {
          const close = sim.zombies.some((z) => !z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.5 * CELL_W);
          const anyAhead = sim.zombies.some((z) => !z.isDead && Math.abs(z.row - r) <= 1 && z.x >= px.x);
          if (!close && !anyAhead) return;
          p.attackTimer = 5.5;
          if (close) {
            for (const z of sim.zombies) {
              if (!z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.6 * CELL_W) {
                damageZombie(sim, z, 220 * dmgMult, { isFire: true });
                z.x = Math.min(CANVAS_W - 20, z.x + 55);
              }
            }
            sim.fumeClouds.push({ kind: 'explosion', x: px.x, y: px.y, radius: 130, life: 0.4, maxLife: 0.4 });
            soundEngine.playExplosion();
          } else {
            for (const vy of [-70, 0, 70]) {
              sim.projectiles.push(makeProj(sim, 'dynamite', r, px.x + 20, px.y, 440, vy, 45 * dmgMult, { piercing: true, pierceLeft: 4 }));
            }
            soundEngine.playShoot();
          }
          p.attackAnimTimer = 0.25;
          return;
        }

        // Brawny Pea (Guisante Forzudo) Hybrid
        if (p.id === 'brawny_pea') {
          const meleeTarget = sim.zombies.find(
            (z) => !z.isDead && z.row === r && !z.underground && z.x >= px.x - 25 && z.x <= px.x + 1.3 * CELL_W,
          );
          if (meleeTarget) {
            p.attackTimer = 0.65;
            p.attackAnimTimer = 0.25;
            damageZombie(sim, meleeTarget, 45 * dmgMult, { ignoreShield: meleeTarget.id === 'mirror_zombie' });
            meleeTarget.x = Math.min(CANVAS_W - 20, meleeTarget.x + 16);
            soundEngine.playHit();
            return;
          }
          const rangedTarget = hasVisibleTargetInLane(sim, r, px.x);
          if (rangedTarget) {
            p.attackTimer = 1.4;
            p.attackAnimTimer = 0.2;
            sim.projectiles.push(makeProj(sim, 'pea', r, px.x + 22, px.y - 10, 480, 0, 20 * dmgMult));
            soundEngine.playShoot();
          }
          return;
        }

        // Bonk Choi
        if (p.id === 'bonkchoy') {
          const target = sim.zombies.find(
            (z) => !z.isDead && z.row === r && !z.paragliding && Math.abs(z.x - px.x) <= 1.25 * CELL_W,
          );
          if (target) {
            p.attackTimer = 0.25;
            p.attackAnimTimer = 0.16;
            damageZombie(sim, target, 15 * dmgMult, { ignoreShield: target.id === 'mirror_zombie' });
            if (target.id === 'fairy_thorn_knight' && target.silencedTimer <= 0) {
              damagePlant(sim, p.row, p.col, 8);
            }
            soundEngine.playHit();
          }
          return;
        }

        // Scaredy Shroom (hides <= 2.0 cells)
        if (p.id === 'scaredyshroom') {
          const scared = sim.zombies.some(
            (z) => !z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 2.0 * CELL_W,
          );
          p.hidden = scared;
          if (!scared && hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 1.4;
            p.attackAnimTimer = 0.18;
            sim.projectiles.push(makeProj(sim, 'spore', r, px.x + 18, px.y - 8, 460, 0, 20 * dmgMult));
            soundEngine.playSpore();
          }
          return;
        }

        // Cattail homing 2 thorns
        if (p.id === 'cattail') {
          const anyTarget = sim.zombies.some((z) => !z.isDead && !z.underground);
          if (anyTarget) {
            p.attackTimer = 1.3;
            p.attackAnimTimer = 0.22;
            sim.projectiles.push(makeProj(sim, 'thorn_homing', r, px.x + 10, px.y - 14, 420, -40, 20 * dmgMult));
            sim.projectiles.push(makeProj(sim, 'thorn_homing', r, px.x + 10, px.y - 8, 420, 40, 20 * dmgMult));
            soundEngine.playShoot();
          }
          return;
        }

        // Snapdragon 3x2 breath
        if (p.id === 'snapdragon') {
          const hasClose = sim.zombies.some(
            (z) => !z.isDead && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && z.x <= px.x + 2.4 * CELL_W,
          );
          if (hasClose) {
            p.attackTimer = 1.5;
            p.attackAnimTimer = 0.3;
            for (const z of sim.zombies) {
              if (!z.isDead && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && z.x <= px.x + 2.4 * CELL_W) {
                damageZombie(sim, z, 30 * dmgMult, { isFire: true, ignoreShield: true });
              }
            }
            sim.fumeClouds.push({ kind: 'fire', x: px.x + 95, y: px.y, radius: 135, life: 0.35, maxLife: 0.35 });
          }
          return;
        }

        // Lightning Reed
        if (p.id === 'lightningreed') {
          const hasAdj = sim.zombies.some((z) => !z.isDead && Math.abs(z.row - r) <= 1 && z.x >= px.x - 40);
          if (hasAdj) {
            p.attackTimer = 1.4;
            p.attackAnimTimer = 0.2;
            triggerLightningChain(sim, r, px.x + 10, 12 * dmgMult, 4);
          }
          return;
        }

        // Thyme Warp
        if (p.id === 'thymewarp') {
          const targets = sim.zombies.filter(
            (z) => !z.isDead && Math.hypot(z.x - px.x, gridToPixel(z.row, 0).y - px.y) <= 3.0 * CELL_W,
          );
          if (targets.length > 0) {
            p.attackTimer = 14.0;
            const stunDur = sim.activeWeather === 'low_gravity' ? 1.6 : 1.2;
            for (const z of targets) {
              z.x = gridToPixel(z.row, 8).x;
              z.stunTimer = Math.max(z.stunTimer, stunDur);
              damageZombie(sim, z, 120 * dmgMult, { ignoreArmor: true });
            }
            sim.fumeClouds.push({ kind: 'thyme', x: px.x, y: px.y, radius: 3.0 * CELL_W, life: 0.45, maxLife: 0.45 });
            soundEngine.playWarp();
          }
          return;
        }

        // Catapult Liana
        if (p.id === 'catapult_liana') {
          const close = sim.zombies.find(
            (z) => !z.isDead && z.row === r && z.x >= px.x - 20 && z.x <= px.x + 1.4 * CELL_W,
          );
          if (close) {
            p.attackTimer = 7.0;
            p.attackAnimTimer = 0.3;
            damageZombie(sim, close, 60 * dmgMult);
            close.x = Math.min(CANVAS_W - 20, close.x + 3 * CELL_W);
            close.stunTimer = Math.max(close.stunTimer, 1.0);
          }
          return;
        }

        // Sonic Bell 3x3 pulse, Quake Root lane tremor, Wind Reed 3-lane gust, Bubble Kelp trap
        if (p.id === 'sonic_bell') {
          const near = sim.zombies.some((z) => !z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.65 * CELL_W);
          if (near) {
            p.attackTimer = 8.0;
            p.attackAnimTimer = 0.35;
            for (const z of sim.zombies) {
              if (!z.isDead && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.65 * CELL_W) {
                z.stealthRevealed = true;
                z.stunTimer = Math.max(z.stunTimer, 1.0);
                damageZombie(sim, z, 40 * dmgMult, { ignoreShield: true });
              }
            }
            sim.fumeClouds.push({ kind: 'thyme', x: px.x, y: px.y, radius: 140, life: 0.35, maxLife: 0.35 });
          }
          return;
        }
        if (p.id === 'quake_root') {
          if (sim.zombies.some((z) => !z.isDead && z.row === r)) {
            p.attackTimer = 6.0;
            p.attackAnimTimer = 0.3;
            for (const z of sim.zombies) {
              if (!z.isDead && z.row === r) {
                if (z.underground) {
                  z.underground = false;
                  z.baseSpeed = 22;
                }
                z.stunTimer = Math.max(z.stunTimer, 0.8);
                damageZombie(sim, z, 60 * dmgMult, { ignoreShield: true });
              }
            }
          }
          return;
        }
        if (p.id === 'wind_reed') {
          if (sim.zombies.some((z) => !z.isDead && Math.abs(z.row - r) <= 1 && z.x >= px.x)) {
            p.attackTimer = 3.0;
            p.attackAnimTimer = 0.3;
            for (const z of sim.zombies) {
              if (!z.isDead && Math.abs(z.row - r) <= 1 && z.x >= px.x) {
                z.x = Math.min(CANVAS_W - 20, z.x + 0.6 * CELL_W);
                damageZombie(sim, z, 20 * dmgMult, { ignoreShield: true });
              }
            }
            // Activates Dandelion salves in row!
            for (let cc = 0; cc < COLS; cc++) {
              const dl = sim.grid[r][cc].inner;
              if (dl && dl.id === 'dandelion' && dl.specialTimer <= 0) {
                dl.specialTimer = 14.0;
                const dpx = simGridToPixel(sim, r, cc);
                for (let k = 0; k < 5; k++) {
                  const tr = k % rows;
                  sim.projectiles.push(makeProj(sim, 'dandelion', tr, dpx.x + 15, dpx.y - 10, 390, (tr - r) * 65, 45, { aoeRadius: 76 }));
                }
              }
            }
            soundEngine.playWind();
          }
          return;
        }
        if (p.id === 'bubble_kelp') {
          const prey = sim.zombies.find(
            (z) => !z.isDead && z.row === r && !z.isGargantuar && (z.bubbleTimer ?? 0) <= 0 && z.x >= px.x - 30,
          );
          if (prey) {
            p.attackTimer = 8.0;
            p.attackAnimTimer = 0.3;
            prey.bubbleHp = 600;
            prey.bubbleTimer = 5.0;
          }
          return;
        }

        // Standard lane & expansion shooters
        if (
          p.id === 'peashooter' ||
          p.id === 'goopeashooter' ||
          p.id === 'horsetail_rod' ||
          p.id === 'ash_flower' ||
          p.id === 'sulfur_shroom' ||
          p.id === 'rose_of_jericho' ||
          p.id === 'mimosa_pudica' ||
          p.id === 'melon_pult' ||
          p.id === 'winter_melon' ||
          p.id === 'kernel_pult' ||
          p.id === 'cabbage_pult' ||
          p.id === 'magma_pepper' ||
          p.id === 'crystal_fern' ||
          p.id === 'bamboo_cannon' ||
          p.id === 'amber_sap' ||
          p.id === 'plasma_pod' ||
          p.id === 'venom_nettle' ||
          p.id === 'bolt_cactus' ||
          p.id === 'shadow_rose' ||
          p.id === 'rune_thistle' ||
          p.id === 'laser_bean' ||
          p.id === 'electric_peashooter' ||
          p.id === 'guacodile' ||
          p.id === 'bloomerang' ||
          p.id === 'shadow_peashooter' ||
          p.id === 'cloud_cauliflower' ||
          p.id === 'ink_blackberry' ||
          p.id === 'zucchini_mortar' ||
          p.id === 'sap_peashooter' ||
          p.id === 'frost_blueberry' ||
          p.id === 'blowgun_bamboo' ||
          p.id === 'toxic_belladonna' ||
          p.id === 'coconut_palm' ||
          p.id === 'red_stinger' ||
          p.id === 'akee' ||
          p.id === 'snow_pea' ||
          p.id === 'peanut' ||
          p.id === 'sap_fling' ||
          p.id === 'mecha_pea'
        ) {
          if (p.id === 'red_stinger' && c >= 6) return;
          if (!hasVisibleTargetInLane(sim, r, px.x)) return;
          p.attackAnimTimer = 0.22;
          let flashColor = '#bef264';
          if (p.id === 'peashooter') {
            p.attackTimer = 1.4;
            sim.projectiles.push(makeProj(sim, 'pea', r, px.x + 20, px.y - 8, 480, 0, 20 * dmgMult));
          } else if (p.id === 'mecha_pea') {
            p.attackTimer = 1.4;
            flashColor = '#67e8f9';
            sim.projectiles.push(makeProj(sim, 'pea', r, px.x + 20, px.y - 8, 490, 0, 28 * dmgMult));
          } else if (p.id === 'laser_bean') {
            p.attackTimer = 2.2;
            flashColor = '#ef4444';
            for (const z of sim.zombies) {
              if (!z.isDead && !z.hypnotized && z.row === r && z.x >= px.x - 10) {
                const rm = rollMeleeOpts({ ignoreShield: true });
                damageZombie(sim, z, 42 * dmgMult * rm.mult, rm.opts);
              }
            }
            for (let cc = c; cc < COLS; cc++) {
              const hz = sim.grid[r][cc].hazard;
              if (hz && (hz.kind === 'grave' || hz.kind === 'tomb_obstacle')) hz.hp -= 42 * dmgMult;
            }
            sim.fumeClouds.push({ kind: 'laser_beam', x: px.x + 18, y: px.y - 10, radius: CANVAS_W - px.x, height: 14, life: 0.26, maxLife: 0.26 });
            soundEngine.playZap();
          } else if (p.id === 'electric_peashooter') {
            p.attackTimer = 1.6;
            flashColor = '#38bdf8';
            sim.projectiles.push(
              makeProj(sim, 'electric_orb', r, px.x + 20, px.y - 8, 280, 0, 25 * dmgMult, {
                piercing: true,
                pierceLeft: 99,
                isElectric: true,
                sparkTimer: 0.18,
              }),
            );
            soundEngine.playZap();
          } else if (p.id === 'guacodile') {
            p.attackTimer = 1.4;
            flashColor = '#84cc16';
            sim.projectiles.push(makeProj(sim, 'guac_seed', r, px.x + 22, px.y - 6, 480, 0, 20 * dmgMult));
          } else if (p.id === 'bloomerang') {
            p.attackTimer = 1.8;
            flashColor = '#2dd4bf';
            sim.projectiles.push(
              makeProj(sim, 'boomerang', r, px.x + 18, px.y - 8, 420, 0, 20 * dmgMult, {
                piercing: true,
                pierceLeft: 3,
                boomerangOriginX: px.x,
                boomerangReturning: false,
              }),
            );
          } else if (p.id === 'shadow_peashooter') {
            p.attackTimer = 1.4;
            flashColor = '#a855f7';
            if (p.shadowPowered) {
              for (const z of sim.zombies) {
                if (!z.isDead && z.row === r && z.x >= px.x - 10) {
                  damageZombie(sim, z, 40 * dmgMult, { ignoreShield: true });
                  if (z.ccImmunityTimer <= 0) {
                    z.slowAmount = Math.max(z.slowAmount, 0.35);
                    z.slowTimer = Math.max(z.slowTimer, 4.0);
                  }
                }
              }
              sim.fumeClouds.push({ kind: 'dark_beam', x: px.x + 18, y: px.y - 10, radius: CANVAS_W - px.x, height: 18, life: 0.25, maxLife: 0.25 });
              soundEngine.playZap();
            } else {
              sim.projectiles.push(makeProj(sim, 'shadow_orb', r, px.x + 20, px.y - 8, 470, 0, 30 * dmgMult));
            }
          } else if (p.id === 'goopeashooter') {
            p.attackTimer = 1.4;
            flashColor = '#4ade80';
            sim.projectiles.push(makeProj(sim, 'goo', r, px.x + 20, px.y - 8, 460, 0, 32 * dmgMult, { appliesPoison: true }));
          } else if (p.id === 'horsetail_rod') {
            p.attackTimer = 1.0;
            p.hitCounter = (p.hitCounter ?? 0) + 1;
            const isFourth = p.hitCounter % 4 === 0;
            flashColor = '#fde047';
            sim.projectiles.push(
              makeProj(sim, 'needle', r, px.x + 20, px.y - 6, 540, 0, 12 * dmgMult, {
                isArmorBonus: true,
                pushbackPx: isFourth ? 12 : 0,
              }),
            );
          } else if (p.id === 'ash_flower') {
            p.attackTimer = 1.5;
            flashColor = '#fb923c';
            const rebirthBonus = 1 + p.rebirthCount * 0.3;
            sim.projectiles.push(makeProj(sim, 'ember', r, px.x + 20, px.y - 8, 460, 0, 35 * dmgMult * rebirthBonus, { isFire: true }));
          } else if (p.id === 'sulfur_shroom') {
            p.attackTimer = 1.4;
            flashColor = '#fde047';
            sim.projectiles.push(makeProj(sim, 'spore', r, px.x + 18, px.y - 6, 440, 0, 18 * dmgMult, { appliesSulfur: true }));
          } else if (p.id === 'rose_of_jericho') {
            p.attackTimer = 1.1;
            sim.projectiles.push(makeProj(sim, 'needle', r, px.x + 18, px.y - 6, 470, 0, 25 * dmgMult));
          } else if (p.id === 'mimosa_pudica') {
            p.attackTimer = 1.3;
            flashColor = '#f472b6';
            sim.projectiles.push(makeProj(sim, 'dart', r, px.x + 18, px.y - 6, 500, 0, 45 * dmgMult, { maxX: px.x + 5 * CELL_W }));
          } else if (p.id === 'melon_pult') {
            p.attackTimer = 2.9;
            flashColor = '#4ade80';
            sim.projectiles.push(
              makeProj(sim, 'melon', r, px.x + 16, px.y - 22, 390, 0, 80 * dmgMult, {
                isLobbed: true,
                aoeRadius: 110,
                splashDamage: 40 * dmgMult,
              }),
            );
          } else if (p.id === 'winter_melon') {
            p.attackTimer = 2.9;
            flashColor = '#67e8f9';
            sim.projectiles.push(
              makeProj(sim, 'winter_melon', r, px.x + 16, px.y - 22, 390, 0, 80 * dmgMult, {
                isLobbed: true,
                isIce: true,
                aoeRadius: 110,
                splashDamage: 40 * dmgMult,
                appliesSlow: 0.5,
              }),
            );
          } else if (p.id === 'kernel_pult') {
            p.attackTimer = 2.9;
            const isButter = Math.random() < 0.25;
            flashColor = '#fde047';
            sim.projectiles.push(
              makeProj(sim, isButter ? 'butter' : 'kernel', r, px.x + 16, px.y - 18, 410, 0, (isButter ? 40 : 20) * dmgMult, {
                isLobbed: true,
                appliesButter: isButter ? 4.0 : 0,
              }),
            );
          } else if (p.id === 'cabbage_pult') {
            p.attackTimer = 2.9;
            sim.projectiles.push(makeProj(sim, 'cabbage', r, px.x + 16, px.y - 18, 400, 0, 40 * dmgMult, { isLobbed: true }));
          } else if (p.id === 'magma_pepper') {
            p.attackTimer = 2.4;
            flashColor = '#f97316';
            sim.projectiles.push(
              makeProj(sim, 'lava', r, px.x + 20, px.y - 8, 420, 0, 65 * dmgMult, { isFire: true, leavesEmbers: true }),
            );
          } else if (p.id === 'crystal_fern') {
            p.attackTimer = 1.5;
            flashColor = '#a5f3fc';
            sim.projectiles.push(
              makeProj(sim, 'crystal_shard', r, px.x + 18, px.y - 6, 520, 0, 30 * dmgMult, {
                piercing: true,
                pierceLeft: 2,
                isCrystalPiercing: true,
              }),
            );
          } else if (p.id === 'bamboo_cannon') {
            p.attackTimer = 3.0;
            flashColor = '#86efac';
            sim.projectiles.push(
              makeProj(sim, 'bamboo_pierce', r, px.x + 22, px.y - 8, 560, 0, 90 * dmgMult, {
                piercing: true,
                pierceLeft: 3,
                pushbackPx: 60,
              }),
            );
          } else if (p.id === 'amber_sap') {
            p.attackTimer = 2.0;
            flashColor = '#f59e0b';
            sim.projectiles.push(
              makeProj(sim, 'amber_drop', r, px.x + 18, px.y - 8, 410, 0, 15 * dmgMult, {
                isLobbed: true,
                aoeRadius: 115,
                splashDamage: 15 * dmgMult,
                appliesSlow: 0.6,
              }),
            );
          } else if (p.id === 'plasma_pod') {
            p.attackTimer = 1.4;
            flashColor = '#38bdf8';
            sim.projectiles.push(
              makeProj(sim, 'plasma', r, px.x + 20, px.y - 8, 490, 0, 55 * dmgMult, {
                isElectric: true,
                aoeRadius: 95,
                splashDamage: 20 * dmgMult,
              }),
            );
          } else if (p.id === 'venom_nettle') {
            p.attackTimer = 1.5;
            flashColor = '#a855f7';
            sim.projectiles.push(makeProj(sim, 'venom_thorn', r, px.x + 18, px.y - 6, 480, 0, 25 * dmgMult, { appliesPoison: true }));
          } else if (p.id === 'bolt_cactus') {
            p.attackTimer = 1.4;
            flashColor = '#7dd3fc';
            sim.projectiles.push(
              makeProj(sim, 'bolt_spine', r, px.x + 18, px.y - 6, 510, 0, 32 * dmgMult, {
                isElectric: true,
                chainElectric: true,
              }),
            );
          } else if (p.id === 'shadow_rose') {
            p.attackTimer = 1.8;
            flashColor = '#c084fc';
            let nightBonus = sim.timeOfDay === 'night' ? 1.5 : 1.0;
            if (nightBonus === 1.0) {
              for (let mr = Math.max(0, r - 1); mr <= Math.min(rows - 1, r + 1); mr++) {
                for (let mc = Math.max(0, c - 1); mc <= Math.min(COLS - 1, c + 1); mc++) {
                  const nbId = sim.grid[mr][mc].inner?.id;
                  if (nbId === 'luminous_mycelium' || nbId === 'moonflower') nightBonus = 1.5;
                }
              }
            }
            sim.projectiles.push(makeProj(sim, 'shadow_petal', r, px.x + 18, px.y - 6, 480, 0, 45 * dmgMult * nightBonus));
          } else if (p.id === 'rune_thistle') {
            p.attackTimer = 1.3;
            p.hitCounter = (p.hitCounter ?? 0) + 1;
            const silences = p.hitCounter % 5 === 0;
            flashColor = '#e879f9';
            sim.projectiles.push(
              makeProj(sim, 'rune_bolt', r, px.x + 18, px.y - 6, 490, 0, 34 * dmgMult, {
                appliesSilence: silences ? 4.0 : 0,
              }),
            );
          } else if (p.id === 'cloud_cauliflower') {
            p.attackTimer = 1.3;
            flashColor = '#f1f5f9';
            sim.projectiles.push(makeProj(sim, 'cloud_spore', r, px.x + 20, px.y - 10, 470, 0, 42 * dmgMult));
          } else if (p.id === 'ink_blackberry') {
            p.attackTimer = 1.6;
            flashColor = '#312e81';
            for (const vy of [-55, 0, 55]) {
              sim.projectiles.push(
                makeProj(sim, 'ink_berry', r, px.x + 18, px.y - 8, 450, vy, 28 * dmgMult, {
                  maxX: px.x + 4.2 * CELL_W,
                  appliesInk: 5.0,
                }),
              );
            }
          } else if (p.id === 'zucchini_mortar') {
            p.attackTimer = 2.8;
            flashColor = '#16a34a';
            sim.projectiles.push(
              makeProj(sim, 'zucchini', r, px.x + 16, px.y - 20, 410, 0, 110 * dmgMult, {
                isLobbed: true,
                aoeRadius: 72,
                splashDamage: 40 * dmgMult,
                isZucchiniBonus: true,
              }),
            );
          } else if (p.id === 'sap_peashooter') {
            p.attackTimer = 1.5;
            flashColor = '#f59e0b';
            sim.projectiles.push(
              makeProj(sim, 'sap_pea', r, px.x + 20, px.y - 8, 470, 0, 25 * dmgMult, {
                appliesSap: 5.0,
              }),
            );
          } else if (p.id === 'frost_blueberry') {
            p.attackTimer = 1.7;
            flashColor = '#60a5fa';
            sim.projectiles.push(
              makeProj(sim, 'frost_berry', r, px.x + 18, px.y - 8, 460, 0, 24 * dmgMult, {
                isIce: true,
                appliesFrostHit: true,
                bouncesLeft: 1,
              }),
            );
          } else if (p.id === 'blowgun_bamboo') {
            p.attackTimer = 1.2;
            flashColor = '#4ade80';
            sim.projectiles.push(
              makeProj(sim, 'poison_dart', r, px.x + 22, px.y - 10, 550, 0, 28 * dmgMult, {
                appliesPoison: true,
                isAntiAirBonus: true,
              }),
            );
          } else if (p.id === 'toxic_belladonna') {
            p.attackTimer = 1.6;
            flashColor = '#a855f7';
            sim.projectiles.push(
              makeProj(sim, 'belladonna_berry', r, px.x + 18, px.y - 8, 465, 0, 18 * dmgMult, {
                isBelladonna: true,
              }),
            );
          } else if (p.id === 'coconut_palm') {
            p.attackTimer = 3.8;
            flashColor = '#d97706';
            sim.projectiles.push(
              makeProj(sim, 'giant_coconut', r, px.x + 22, px.y - 6, 400, 0, 240 * dmgMult, {
                isCoconut: true,
                splashDamage: 140 * dmgMult,
                aoeRadius: 120,
              }),
            );
          } else if (p.id === 'red_stinger') {
            p.attackTimer = 1.4;
            flashColor = '#ef4444';
            const shotCount = c <= 2 ? 2 : 1;
            const shotDmg = (c <= 2 ? 28 : 32) * dmgMult;
            for (let k = 0; k < shotCount; k++) {
              sim.projectiles.push(
                makeProj(sim, 'stinger_bolt', r, px.x + 20 + k * 14, px.y - 8, 510, 0, shotDmg),
              );
            }
          } else if (p.id === 'akee') {
            p.attackTimer = 1.9;
            flashColor = '#facc15';
            sim.projectiles.push(
              makeProj(sim, 'akee_seed', r, px.x + 18, px.y - 14, 420, 0, 55 * dmgMult, {
                isLobbed: true,
                isAkee: true,
                bouncesLeft: 2,
              }),
            );
          } else if (p.id === 'snow_pea') {
            p.attackTimer = 1.5;
            flashColor = '#67e8f9';
            sim.projectiles.push(
              makeProj(sim, 'snow_pea', r, px.x + 20, px.y - 8, 480, 0, 22 * dmgMult, {
                isIce: true,
                appliesSlow: 0.45,
              }),
            );
          } else if (p.id === 'peanut') {
            p.attackTimer = 1.6;
            flashColor = '#fde68a';
            const heads = p.hp >= 1100 || p.permanentEmpowered ? 2 : 1;
            for (let k = 0; k < heads; k++) {
              sim.projectiles.push(
                makeProj(sim, 'pea', r, px.x + 20 + k * 12, px.y - 12 + k * 8, 480, 0, 20 * dmgMult),
              );
            }
          } else if (p.id === 'sap_fling') {
            p.attackTimer = 2.2;
            flashColor = '#d97706';
            sim.projectiles.push(
              makeProj(sim, 'sap_cone', r, px.x + 18, px.y - 16, 400, 0, 0, {
                isLobbed: true,
                isSapCone: true,
              }),
            );
          }
          sim.muzzleFlashes.push({ x: px.x + 22, y: px.y - 8, color: flashColor, life: 0.14, maxLife: 0.14, radius: 13 });
          soundEngine.playShoot();
          return;
        }

        // Puffshroom / Fumeshroom / Sonar Shroom / Spiral Fern
        if (p.id === 'puffshroom') {
          if (sim.zombies.some((z) => !z.isDead && z.row === r && z.x >= px.x && z.x <= px.x + 3.2 * CELL_W)) {
            p.attackTimer = 1.4;
            sim.projectiles.push(makeProj(sim, 'spore', r, px.x + 14, px.y, 440, 0, 20 * dmgMult, { maxX: px.x + 3.2 * CELL_W }));
            soundEngine.playSpore();
          }
          return;
        }
        if (p.id === 'fumeshroom') {
          if (sim.zombies.some((z) => !z.isDead && z.row === r && z.x >= px.x && z.x <= px.x + 4.3 * CELL_W)) {
            p.attackTimer = 1.5;
            p.attackAnimTimer = 0.25;
            sim.fumeClouds.push({ kind: 'fume', x: px.x + 210, y: px.y, radius: 220, life: 0.3, maxLife: 0.3 });
            for (const z of sim.zombies) {
              if (!z.isDead && z.row === r && z.x >= px.x && z.x <= px.x + 4.3 * CELL_W) {
                damageZombie(sim, z, 25 * dmgMult, { ignoreShield: true });
              }
            }
            soundEngine.playSpore();
          }
          return;
        }
        if (p.id === 'steam_potato') {
          if (sim.zombies.some((z) => !z.isDead && z.row === r && z.x >= px.x && z.x <= px.x + 4.3 * CELL_W)) {
            p.attackTimer = 1.5;
            p.attackAnimTimer = 0.28;
            sim.fumeClouds.push({ kind: 'steam', x: px.x + 190, y: px.y, radius: 210, life: 0.35, maxLife: 0.35 });
            for (const z of sim.zombies) {
              if (!z.isDead && z.row === r && z.x >= px.x && z.x <= px.x + 4.3 * CELL_W) {
                damageZombie(sim, z, 30 * dmgMult, { ignoreShield: true });
              }
            }
            soundEngine.playSpore();
          }
          return;
        }
        if (p.id === 'sonar_shroom') {
          if (sim.zombies.some((z) => !z.isDead && z.row === r && z.x >= px.x && z.x <= px.x + 5.2 * CELL_W)) {
            p.attackTimer = 1.8;
            sim.projectiles.push(
              makeProj(sim, 'sonic_ring', r, px.x + 16, px.y - 6, 420, 0, 24 * dmgMult, {
                piercing: true,
                pierceLeft: 20,
                maxX: px.x + 5.2 * CELL_W,
              }),
            );
            soundEngine.playSpore();
          }
          return;
        }
        if (p.id === 'spiral_fern') {
          if (sim.zombies.some((z) => !z.isDead && Math.hypot(z.x - px.x, simGridToPixel(sim, z.row, 0).y - px.y) <= 2.6 * CELL_W)) {
            p.attackTimer = 2.0;
            for (const z of sim.zombies) {
              if (!z.isDead && Math.hypot(z.x - px.x, simGridToPixel(sim, z.row, 0).y - px.y) <= 2.6 * CELL_W) {
                damageZombie(sim, z, 22 * dmgMult, { ignoreShield: true });
              }
            }
          }
          return;
        }

        // Starfruit, Star Anise, Dandelion, Hydraulic Cucumber, Gravimetric Elder, Cluster Pineapple, Floral Mill
        if (p.id === 'starfruit' || p.id === 'star_anise') {
          if (sim.zombies.some((z) => !z.isDead)) {
            p.attackTimer = p.id === 'star_anise' ? 1.5 : 1.4;
            const d = (p.id === 'star_anise' ? 28 : 20) * dmgMult;
            const dirs: Array<[number, number]> = [
              [0, -340],
              [0, 340],
              [-340, 0],
              [290, -180],
              [290, 180],
            ];
            for (const [vx, vy] of dirs) {
              sim.projectiles.push(
                makeProj(sim, 'star', r, px.x, px.y, vx, vy, d, {
                  piercing: p.id === 'star_anise',
                  pierceLeft: p.id === 'star_anise' ? 2 : 1,
                }),
              );
            }
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'dandelion') {
          const offsets = [0, -1, 1];
          const tr = Math.max(0, Math.min(rows - 1, r + offsets[p.laneCycleIndex % 3]));
          p.laneCycleIndex++;
          if (sim.zombies.some((z) => !z.isDead && z.row === tr && z.x >= px.x)) {
            p.attackTimer = 2.8;
            sim.projectiles.push(
              makeProj(sim, 'dandelion', tr, px.x + 18, px.y - 8, 360, (tr - r) * 55, 40 * dmgMult, { aoeRadius: 76 }),
            );
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'hydraulic_cucumber') {
          if (sim.zombies.some((z) => !z.isDead && z.x >= px.x - 40)) {
            p.attackTimer = 1.8;
            const vy = p.laneCycleIndex++ % 2 === 0 ? -190 : 190;
            sim.projectiles.push(makeProj(sim, 'cucumber_bounce', r, px.x + 18, px.y, 380, vy, 35 * dmgMult, { bouncesLeft: 3 }));
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'gravimetric_elder') {
          if (sim.zombies.some((z) => !z.isDead && Math.abs(z.row - r) <= 1 && z.x >= px.x)) {
            p.attackTimer = 2.2;
            sim.projectiles.push(makeProj(sim, 'berry_grav', r, px.x + 18, px.y - 8, 380, 0, 50 * dmgMult, { gravityWell: true }));
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'cluster_pineapple') {
          if (hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 3.2;
            sim.projectiles.push(makeProj(sim, 'pineapple', r, px.x + 18, px.y - 8, 360, 0, 40 * dmgMult));
            soundEngine.playShoot();
          }
          return;
        }
        // Group 8 multi-lane / global / diagonal / breath attackers
        if (p.id === 'popcorn_maize') {
          const alive = sim.zombies.filter((z) => !z.isDead && !z.hypnotized && !z.underground);
          if (alive.length > 0) {
            p.attackTimer = 2.2;
            p.attackAnimTimer = 0.3;
            for (let k = 0; k < 3; k++) {
              const tz = alive[Math.floor(Math.random() * alive.length)];
              const ty = simGridToPixel(sim, tz.row, 0).y - 8;
              const dx = tz.x - px.x;
              const dy = ty - px.y;
              const dist = Math.hypot(dx, dy) || 1;
              sim.projectiles.push(
                makeProj(sim, 'popcorn', tz.row, px.x + 10, px.y - 16, (dx / dist) * 430, (dy / dist) * 430, 35 * dmgMult, {
                  isLobbed: true,
                  aoeRadius: 68,
                  splashDamage: 35 * dmgMult,
                  appliesStun: 0.4,
                  homingMode: 'random_zombie',
                  targetUid: tz.uid,
                }),
              );
            }
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'seed_watermelon') {
          if (sim.zombies.some((z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15)) {
            p.attackTimer = 2.3;
            p.attackAnimTimer = 0.28;
            const lanes = [r - 1, r, r + 1].filter((rr) => rr >= 0 && rr < rows);
            for (let k = 0; k < 10; k++) {
              const tr = lanes[k % lanes.length];
              const spreadVy = (tr - r) * 85 + ((k % 3) - 1) * 28;
              sim.projectiles.push(
                makeProj(sim, 'melon_seed', tr, px.x + 20, px.y - 8, 490, spreadVy, 15 * dmgMult),
              );
            }
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'dragon_pitaya') {
          if (sim.zombies.some((z) => !z.isDead && !z.hypnotized)) {
            p.attackTimer = 1.8;
            p.attackAnimTimer = 0.25;
            const vy = p.laneCycleIndex++ % 2 === 0 ? -195 : 195;
            sim.projectiles.push(
              makeProj(sim, 'pitaya_orb', r, px.x + 18, px.y - 8, 420, vy, 36 * dmgMult, {
                borderBouncesLeft: 3,
              }),
            );
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'pomegranate_pult') {
          const alive = sim.zombies
            .filter((z) => !z.isDead && !z.hypnotized && !z.underground)
            .sort((a, b) => a.x - b.x);
          if (alive.length > 0) {
            p.attackTimer = 2.3;
            p.attackAnimTimer = 0.3;
            const tz = alive[0];
            const ty = simGridToPixel(sim, tz.row, 0).y - 8;
            const dx = tz.x - px.x;
            const dy = ty - px.y;
            const dist = Math.hypot(dx, dy) || 1;
            sim.projectiles.push(
              makeProj(sim, 'pomegranate', tz.row, px.x + 14, px.y - 16, (dx / dist) * 430, (dy / dist) * 430, 85 * dmgMult, {
                isLobbed: true,
                isPomegranate: true,
                pierceLeft: 5,
              }),
            );
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'phoenix_flower') {
          if (sim.zombies.some((z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15)) {
            p.attackTimer = 2.4;
            p.attackAnimTimer = 0.35;
            for (let dr = -1; dr <= 1; dr++) {
              const tr = r + dr;
              if (tr < 0 || tr >= rows) continue;
              for (const z of sim.zombies) {
                if (!z.isDead && !z.hypnotized && z.row === tr && z.x >= px.x - 15) {
                  const rm = rollMeleeOpts({ isFire: true, ignoreShield: true });
                  damageZombie(sim, z, 70 * dmgMult * rm.mult, rm.opts);
                  z.burnTimer = Math.max(z.burnTimer ?? 0, 3.0);
                  z.burnDps = Math.max(z.burnDps ?? 0, 18);
                }
              }
              sim.fumeClouds.push({
                kind: 'fire',
                x: px.x + (CANVAS_W - px.x) * 0.5,
                y: simGridToPixel(sim, tr, 0).y,
                radius: CANVAS_W - px.x,
                life: 0.28,
                maxLife: 0.28,
              });
            }
            soundEngine.playExplosion();
          }
          return;
        }
        if (p.id === 'rotobaga') {
          if (sim.zombies.some((z) => !z.isDead && !z.hypnotized)) {
            p.attackTimer = 1.6;
            p.attackAnimTimer = 0.25;
            const dirs: Array<[number, number]> = [
              [320, -220],
              [320, 220],
              [-320, -220],
              [-320, 220],
            ];
            for (const [vx, vy] of dirs) {
              sim.projectiles.push(makeProj(sim, 'roto_shot', r, px.x, px.y - 6, vx, vy, 20 * dmgMult));
            }
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'cold_snapdragon') {
          const hasClose = sim.zombies.some(
            (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && z.x <= px.x + 2.4 * CELL_W,
          );
          if (hasClose) {
            p.attackTimer = 1.8;
            p.attackAnimTimer = 0.3;
            for (const z of sim.zombies) {
              if (!z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && z.x <= px.x + 2.4 * CELL_W) {
                const rm = rollMeleeOpts({ isIce: true, ignoreShield: true });
                damageZombie(sim, z, 32 * dmgMult * rm.mult, rm.opts);
                if (z.ccImmunityTimer <= 0 && z.id !== 'zomboni' && z.id !== 'garg_frost') {
                  z.slowAmount = Math.max(z.slowAmount, 0.45);
                  z.slowTimer = Math.max(z.slowTimer, 4.0);
                }
              }
            }
            spawnParticles(sim, px.x + 75, px.y, '#67e8f9', 14, 115);
          }
          return;
        }
        // 20 Shop Botanical Plants — Active Combat & Support Handlers
        if (p.id === 'gloom_shroom') {
          const nearby = sim.zombies.filter(
            (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && Math.abs(z.x - px.x) <= 1.65 * CELL_W,
          );
          if (nearby.length > 0) {
            p.attackTimer = 1.6;
            p.attackAnimTimer = 0.3;
            for (const z of nearby) {
              const rm = rollMeleeOpts({ ignoreShield: true });
              damageZombie(sim, z, 88 * dmgMult * rm.mult, rm.opts);
            }
            sim.fumeClouds.push({ kind: 'fume', x: px.x, y: px.y, radius: 1.55 * CELL_W, life: 0.32, maxLife: 0.32 });
            soundEngine.playSpore();
          }
          return;
        }
        if (p.id === 'twin_chili_shooter') {
          for (let mr = Math.max(0, r - 1); mr <= Math.min(rows - 1, r + 1); mr++) {
            for (let mc = Math.max(0, c - 1); mc <= Math.min(COLS - 1, c + 1); mc++) {
              const hz = sim.grid[mr][mc].hazard;
              if (hz && (hz.kind === 'ice_trail' || hz.kind === 'frost_floor')) sim.grid[mr][mc].hazard = null;
              const pl = sim.grid[mr][mc].inner;
              if (pl) pl.chillTimer = 0;
            }
          }
          const hasTarget = sim.zombies.some(
            (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && !z.underground,
          );
          if (hasTarget) {
            p.attackTimer = 1.7;
            p.attackAnimTimer = 0.24;
            const vyList = r === 0 ? [0, 88] : r === rows - 1 ? [-88, 0] : [-88, 88];
            for (const vy of vyList) {
              sim.projectiles.push(
                makeProj(sim, 'chili_flame', r, px.x + 20, px.y - 8, 460, vy, 34 * dmgMult, {
                  isFire: true,
                  iceBonus: 1.5,
                }),
              );
            }
            sim.muzzleFlashes.push({ x: px.x + 22, y: px.y - 8, color: '#fb923c', life: 0.16, maxLife: 0.16, radius: 14 });
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'dream_mist_orchid') {
          const trigger = sim.zombies.some(
            (z) => !z.isDead && !z.hypnotized && z.row === r && z.x >= px.x - 20 && z.x <= px.x + 2.3 * CELL_W,
          );
          if (trigger) {
            p.attackTimer = 8.0;
            p.attackAnimTimer = 0.35;
            for (const z of sim.zombies) {
              if (!z.isDead && !z.hypnotized && z.row === r && z.x >= px.x - 20) {
                if (z.x <= px.x + 2.3 * CELL_W && z.ccImmunityTimer <= 0) {
                  z.confusedTimer = Math.max(z.confusedTimer ?? 0, 4.0);
                }
                if (z.ccImmunityTimer <= 0) {
                  z.slowAmount = Math.max(z.slowAmount, 0.35);
                  z.slowTimer = Math.max(z.slowTimer, 5.0);
                }
              }
            }
            sim.fumeClouds.push({ kind: 'fume', x: px.x + 90, y: px.y, radius: 140, life: 0.45, maxLife: 0.45 });
            soundEngine.playWarp();
          }
          return;
        }
        if (p.id === 'agave_boomerang') {
          if (hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 1.9;
            p.attackAnimTimer = 0.24;
            sim.projectiles.push(
              makeProj(sim, 'agave_boomerang', r, px.x + 20, px.y - 8, 460, 0, 38 * dmgMult, {
                bounceChainDiagonal: true,
                bouncesLeft: 3,
                bounceCount: 0,
              }),
            );
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'thistle_down') {
          const hasAirOrLane = sim.zombies.some(
            (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && !z.underground,
          );
          if (hasAirOrLane) {
            p.attackTimer = 2.0;
            p.attackAnimTimer = 0.25;
            for (const dr of [-1, 0, 1]) {
              const tr = Math.max(0, Math.min(rows - 1, r + dr));
              sim.projectiles.push(
                makeProj(sim, 'thistle_down', tr, px.x + 18, simGridToPixel(sim, tr, c).y - 10, 410, 0, 28 * dmgMult, {
                  isAntiAirBonus: true,
                }),
              );
            }
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'pulse_lotus') {
          const near = sim.zombies.filter(
            (z) => !z.isDead && !z.hypnotized && z.row === r && Math.abs(z.x - px.x) <= 1.6 * CELL_W,
          );
          if (near.length > 0) {
            p.attackTimer = 4.0;
            p.attackAnimTimer = 0.3;
            for (const z of near) {
              const rm = rollMeleeOpts();
              damageZombie(sim, z, 35 * dmgMult * rm.mult, rm.opts);
              if (z.id !== 'abyssal_pressure_diver') {
                z.x = Math.min(CANVAS_W - 20, z.x + 1.5 * CELL_W);
              }
              if (z.ccImmunityTimer <= 0) {
                z.slowAmount = Math.max(z.slowAmount, 0.2);
                z.slowTimer = Math.max(z.slowTimer, 2.5);
              }
            }
            sim.fumeClouds.push({ kind: 'thyme', x: px.x, y: px.y, radius: 135, life: 0.3, maxLife: 0.3 });
            soundEngine.playLotusPush();
          }
          return;
        }
        if (p.id === 'bramble_peashooter') {
          if (hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 1.6;
            p.attackAnimTimer = 0.22;
            sim.projectiles.push(
              makeProj(sim, 'bramble_seed', r, px.x + 20, px.y - 8, 480, 0, 30 * dmgMult, {
                leavesBramble: true,
              }),
            );
            sim.muzzleFlashes.push({ x: px.x + 22, y: px.y - 8, color: '#84cc16', life: 0.14, maxLife: 0.14, radius: 13 });
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'mandrake_root') {
          const targets = sim.zombies
            .filter((z) => !z.isDead && !z.hypnotized && z.row === r && !z.underground && z.x >= px.x - 25)
            .sort((a, b) => a.x - b.x)
            .slice(0, 3);
          if (targets.length > 0) {
            p.attackTimer = 9.0;
            p.attackAnimTimer = 0.35;
            for (const z of targets) {
              z.pinnedTimer = Math.max(z.pinnedTimer ?? 0, 3.0);
              z.armorHp = Math.floor(z.armorHp * 0.7);
              spawnParticles(sim, z.x, simGridToPixel(sim, z.row, 0).y, '#854d0e', 10, 85);
            }
            addFloatingText(sim, px.x, px.y - 24, '¡Raíces!', '#a16207');
            soundEngine.playSmash();
          }
          return;
        }
        if (p.id === 'electric_dragon_mouth') {
          const targets = sim.zombies.filter(
            (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && z.x <= px.x + 2.4 * CELL_W,
          );
          if (targets.length > 0) {
            p.attackTimer = 1.2;
            p.attackAnimTimer = 0.3;
            for (const z of targets) {
              const rm = rollMeleeOpts({ isElectric: true, ignoreShield: true });
              damageZombie(sim, z, 42 * dmgMult * rm.mult, rm.opts);
              if (z.ccImmunityTimer <= 0) z.stunTimer = Math.max(z.stunTimer, 0.4);
              const chain = sim.zombies.find(
                (o) =>
                  !o.isDead &&
                  !o.hypnotized &&
                  o.uid !== z.uid &&
                  Math.abs(o.row - z.row) <= 1 &&
                  Math.abs(o.x - z.x) <= 135,
              );
              if (chain) {
                damageZombie(sim, chain, 21 * dmgMult, { isElectric: true });
                sim.lightningArcs.push({
                  points: [
                    { x: z.x, y: simGridToPixel(sim, z.row, 0).y - 14 },
                    { x: chain.x, y: simGridToPixel(sim, chain.row, 0).y - 14 },
                  ],
                  color: '#38bdf8',
                  life: 0.2,
                  maxLife: 0.2,
                });
              }
            }
            soundEngine.playZap();
          }
          return;
        }
        if (p.id === 'splinter_bamboo') {
          if (hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 2.2;
            p.attackAnimTimer = 0.25;
            for (let k = 0; k < 4; k++) {
              sim.projectiles.push(
                makeProj(sim, 'splinter_bamboo', r, px.x + 20 + k * 14, px.y - 8, 560, 0, 20 * dmgMult, {
                  piercing: true,
                  pierceLeft: 99,
                }),
              );
            }
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'iron_thistle') {
          if (hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 1.8;
            p.attackAnimTimer = 0.22;
            sim.projectiles.push(
              makeProj(sim, 'iron_thistle', r, px.x + 20, px.y - 8, 540, 0, 55 * dmgMult, {
                piercing: true,
                pierceLeft: 3,
                armorBonusMult: 1.6,
              }),
            );
            soundEngine.playShoot();
          }
          return;
        }
        if (p.id === 'acid_pitcher_plant') {
          const closeTarget = sim.zombies.some(
            (z) => !z.isDead && !z.hypnotized && z.row === r && z.x >= px.x && z.x <= px.x + 3.6 * CELL_W,
          );
          if (closeTarget) {
            p.attackTimer = 4.0;
            p.attackAnimTimer = 0.28;
            sim.projectiles.push(
              makeProj(sim, 'acid_glob', r, px.x + 18, px.y - 14, 410, 0, 25 * dmgMult, {
                isLobbed: true,
                spawnsAcidPool: true,
                maxX: Math.min(CANVAS_W - 30, px.x + 3.0 * CELL_W),
              }),
            );
            soundEngine.playAcid();
          }
          return;
        }
        if (p.id === 'goo_dragon_mouth') {
          const targets = sim.zombies.filter(
            (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && z.x <= px.x + 2.4 * CELL_W,
          );
          if (targets.length > 0) {
            p.attackTimer = 1.2;
            p.attackAnimTimer = 0.3;
            for (const z of targets) {
              const rm = rollMeleeOpts({ ignoreShield: true });
              damageZombie(sim, z, 28 * dmgMult * rm.mult, rm.opts);
              z.poisonStacks = Math.max(z.poisonStacks, 2);
              z.poisonTimer = Math.max(z.poisonTimer, 4.0);
              if (z.ccImmunityTimer <= 0) {
                z.slowAmount = Math.max(z.slowAmount, 0.3);
                z.slowTimer = Math.max(z.slowTimer, 3.5);
              }
            }
            sim.fumeClouds.push({ kind: 'fume', x: px.x + 90, y: px.y, radius: 130, life: 0.3, maxLife: 0.3 });
            soundEngine.playAcid();
          }
          return;
        }
        if (p.id === 'floral_mill') {
          if (sim.zombies.some((z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x)) {
            p.attackTimer = 1.4;
            for (const dr of [-1, 0, 1]) {
              const tr = r + dr;
              if (tr >= 0 && tr < rows) {
                sim.projectiles.push(
                  makeProj(sim, 'pea', tr, px.x + 18, simGridToPixel(sim, tr, c).y - 6, 460, 0, 30 * dmgMult, { pushbackPx: 30 }),
                );
              }
            }
            soundEngine.playShoot();
          }
          return;
        }
        // #186 Perejil: fast 1.5-cell melee forward & backward ignoring shields; <50% HP Furia (x2 speed)
        if (p.id === 'parsley') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const targets = sim.zombies
              .filter(
                (z) =>
                  !z.isDead &&
                  !z.hypnotized &&
                  z.row === r &&
                  !z.underground &&
                  Math.abs(z.x - px.x) <= 1.55 * CELL_W,
              )
              .sort((a, b) => Math.abs(a.x - px.x) - Math.abs(b.x - px.x))
              .slice(0, 3);
            if (targets.length > 0) {
              const enraged = p.hp < p.maxHp * 0.5;
              p.attackTimer = enraged ? 0.2 : 0.4;
              p.attackAnimTimer = enraged ? 0.16 : 0.24;
              p.punchHand = p.punchHand === 0 ? 1 : 0;
              for (const tz of targets) {
                const rm = rollMeleeOpts({ ignoreShield: true });
                damageZombie(sim, tz, 28 * dmgMult * rm.mult, rm.opts);
              }
              soundEngine.playHit();
            }
          }
          return;
        }
        // #187 Cilantro: 3 sharp leaves piercing up to 3 zombies with pure damage (ignores armor & shield)
        if (p.id === 'cilantro') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0 && hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 1.5;
            p.attackAnimTimer = 0.28;
            for (let k = 0; k < 3; k++) {
              sim.projectiles.push(
                makeProj(sim, 'cilantro_leaf', r, px.x + 20 + k * 14, px.y - 6, 560, 0, 26 * dmgMult, {
                  piercing: true,
                  pierceLeft: 3,
                  ignoreArmor: true,
                  ignoreShield: true,
                }),
              );
            }
            soundEngine.playShoot();
          }
          return;
        }
        // #188 Boca de Dragón Definitivo: 3 distinct random dragon elements across rows r-1, r, r+1
        if (p.id === 'ultimate_snapdragon') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const hasTarget = sim.zombies.some(
              (z) =>
                !z.isDead &&
                !z.hypnotized &&
                Math.abs(z.row - r) <= 1 &&
                z.x >= px.x - 15 &&
                z.x <= px.x + 3.4 * CELL_W,
            );
            if (hasTarget) {
              p.attackTimer = 1.35;
              p.attackAnimTimer = 0.34;
              const lanes = p.ultimateDragonLanes ?? pickThreeUniqueDragonElements();
              if (!p.ultimateDragonLanes) p.ultimateDragonLanes = lanes;
              for (let off = -1; off <= 1; off++) {
                const tr = r + off;
                if (tr < 0 || tr >= rows) continue;
                fireUltimateDragonElement(sim, tr, c, px.x, lanes[off + 1], false, dmgMult);
              }
            }
          }
          return;
        }
        // #189 Piña Ácida: acid slices with DoT + +30% damage taken debuff (acidCorrodeTimer)
        if (p.id === 'acid_pineapple') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0 && hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 1.8;
            p.attackAnimTimer = 0.25;
            sim.projectiles.push(
              makeProj(sim, 'acid_slice', r, px.x + 20, px.y - 6, 460, 0, 34 * dmgMult, {
                corrodesArmor: true,
                appliesCustomPoisonDps: 14,
                appliesCustomPoisonSec: 4.0,
              }),
            );
            soundEngine.playAcid();
          }
          return;
        }
        // #190 Orquídea Sombría: purple spores in straight line that slow zombies reliably
        if (p.id === 'gloomy_orchid') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0 && hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 1.4;
            p.attackAnimTimer = 0.22;
            sim.projectiles.push(
              makeProj(sim, 'orchid_spore', r, px.x + 20, px.y - 6, 470, 0, 24 * dmgMult, {
                appliesSlow: 0.4,
              }),
            );
            soundEngine.playShoot();
          }
          return;
        }
        // #191 Tomate Dorado: produces +50 sun every 11s + heals plant directly ahead (+120 HP)
        if (p.id === 'golden_tomato') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            p.attackTimer = 11.0;
            p.attackAnimTimer = 0.32;
            if (!sim.infiniteSun) {
              sim.suns.push({
                uid: allocUid(sim),
                x: px.x + (Math.random() - 0.5) * 16,
                y: px.y - 18,
                targetY: px.y + 18,
                amount: 50,
                lifetime: 0,
                maxLifetime: 10,
                fromSky: false,
                collected: false,
                collectProgress: 0,
              });
            }
            if (c + 1 < COLS) {
              const front = getPlantAt(sim, r, c + 1);
              if (front && front.hp < front.maxHp) {
                front.hp = Math.min(front.maxHp, front.hp + 120);
                const fpx = gridToPixel(r, c + 1);
                spawnParticles(sim, fpx.x, fpx.y - 8, '#fde047', 10, 70);
                addFloatingText(sim, fpx.x, fpx.y - 24, '+120 ♥', '#fde047');
                soundEngine.playHeal();
              }
            }
          }
          return;
        }
        // #192 Chile Fantasma: intangible, continuously burns passing zombies on/near its tile
        if (p.id === 'ghost_pepper') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const victims = sim.zombies.filter(
              (z) =>
                !z.isDead &&
                !z.hypnotized &&
                !z.underground &&
                Math.abs(z.row - r) <= 1 &&
                Math.abs(z.x - px.x) <= 0.85 * CELL_W,
            );
            if (victims.length > 0) {
              p.attackTimer = 0.5;
              p.attackAnimTimer = 0.28;
              for (const tz of victims) {
                const rm = rollMeleeOpts({ isFire: true, ignoreArmor: true, ignoreShield: true });
                damageZombie(sim, tz, 22 * dmgMult * rm.mult, rm.opts);
                tz.burnTimer = Math.max(tz.burnTimer ?? 0, 2.5);
                tz.burnDps = Math.max(tz.burnDps ?? 0, 18);
              }
              sim.fumeClouds.push({ kind: 'spectral_fire', x: px.x, y: px.y, radius: 75, life: 0.25, maxLife: 0.25 });
            }
          }
          return;
        }
        // #193 Rosa (Eléctrica): charged thorns splitting on hit and shocking nearby zombies in small radius
        if (p.id === 'electric_rose') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0 && hasVisibleTargetInLane(sim, r, px.x)) {
            p.attackTimer = 1.6;
            p.attackAnimTimer = 0.24;
            sim.projectiles.push(
              makeProj(sim, 'electric_thorn', r, px.x + 20, px.y - 6, 480, 0, 32 * dmgMult, {
                isElectric: true,
                splitElectricOnHit: true,
                aoeRadius: 72,
                splashDamage: 18 * dmgMult,
              }),
            );
            soundEngine.playZap();
          }
          return;
        }
        // #194 Hiedra Látigo: fast 2.5-tile melee whip with slight knockback
        if (p.id === 'whip_ivy') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const targets = sim.zombies
              .filter(
                (z) =>
                  !z.isDead &&
                  !z.hypnotized &&
                  z.row === r &&
                  !z.underground &&
                  z.x >= px.x - 20 &&
                  z.x <= px.x + 2.55 * CELL_W,
              )
              .sort((a, b) => a.x - b.x)
              .slice(0, 3);
            if (targets.length > 0) {
              p.attackTimer = 0.9;
              p.attackAnimTimer = 0.26;
              for (const tz of targets) {
                const rm = rollMeleeOpts({ ignoreShield: true });
                damageZombie(sim, tz, 36 * dmgMult * rm.mult, rm.opts);
                const wsZ = tz.customWorkshopId ? getWorkshopZombie(tz.customWorkshopId) : undefined;
                if (!wsZ?.immunities.knockbackImmune) {
                  tz.x = Math.min(CANVAS_W - 20, tz.x + 0.28 * CELL_W);
                }
              }
              soundEngine.playHit();
            }
          }
          return;
        }
        // #195 Lavanda: 3-lane piercing aromatic bursts ignoring frontal shields
        if (p.id === 'lavender') {
          p.attackTimer -= dt * rate;
          if (p.attackTimer <= 0) {
            const hasTarget = sim.zombies.some(
              (z) => !z.isDead && !z.hypnotized && Math.abs(z.row - r) <= 1 && z.x >= px.x - 15 && !z.underground,
            );
            if (hasTarget) {
              p.attackTimer = 1.5;
              p.attackAnimTimer = 0.28;
              for (const dr of [-1, 0, 1]) {
                const tr = r + dr;
                if (tr < 0 || tr >= rows) continue;
                const ty = simGridToPixel(sim, tr, c).y - 6;
                sim.projectiles.push(
                  makeProj(sim, 'lavender_burst', tr, px.x + 22, ty, 520, 0, 34 * dmgMult, {
                    piercing: true,
                    pierceLeft: 99,
                    ignoreShield: true,
                  }),
                );
              }
              soundEngine.playShoot();
            }
          }
          return;
        }
}

const ULTIMATE_DRAGON_POOL: DragonElement[] = ['fire', 'ice', 'electric', 'poison', 'laser', 'wind'];

function pickThreeUniqueDragonElements(): [DragonElement, DragonElement, DragonElement] {
  const pool = [...ULTIMATE_DRAGON_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return [pool[0], pool[1], pool[2]];
}

function fireUltimateDragonElement(
  sim: GameSimulationState,
  targetRow: number,
  col: number,
  originX: number,
  element: DragonElement,
  isPlantFood: boolean,
  dmgMult: number,
): void {
  const laneY = simGridToPixel(sim, targetRow, col).y;
  const maxRange = isPlantFood ? CANVAS_W : originX + (element === 'laser' ? 4.5 : 2.9) * CELL_W;
  const targets = sim.zombies.filter(
    (z) => !z.isDead && !z.hypnotized && z.row === targetRow && z.x >= originX - 15 && z.x <= maxRange,
  );

  if (element === 'fire') {
    const dmg = (isPlantFood ? 550 : 45) * dmgMult;
    for (const z of targets) {
      damageZombie(sim, z, dmg, { isFire: true, ignoreShield: true });
      z.burnTimer = Math.max(z.burnTimer ?? 0, isPlantFood ? 4.5 : 3.0);
      z.burnDps = Math.max(z.burnDps ?? 0, isPlantFood ? 28 : 15);
    }
    sim.fumeClouds.push({ kind: 'fire', x: originX + 115, y: laneY, radius: isPlantFood ? 220 : 120, life: 0.36, maxLife: 0.36 });
    if (isPlantFood) {
      for (let cc = col + 1; cc < Math.min(COLS, col + 4); cc++) {
        if (!sim.grid[targetRow][cc].hazard) {
          sim.grid[targetRow][cc].hazard = { kind: 'ember_patch', hp: 999, maxHp: 999, timer: 5.0 };
        }
      }
      soundEngine.playExplosion();
    }
  } else if (element === 'ice') {
    const dmg = (isPlantFood ? 420 : 42) * dmgMult;
    for (const z of targets) {
      damageZombie(sim, z, dmg, { isIce: true, ignoreShield: true });
      if (z.ccImmunityTimer <= 0 && z.id !== 'zomboni' && z.id !== 'garg_frost') {
        z.slowAmount = Math.max(z.slowAmount, isPlantFood ? 0.6 : 0.45);
        z.slowTimer = Math.max(z.slowTimer, isPlantFood ? 6.0 : 3.5);
        if (isPlantFood) {
          z.freezeTimer = Math.max(z.freezeTimer, 3.5);
          z.isFrozenIceBlock = true;
        }
      }
    }
    spawnParticles(sim, originX + 95, laneY, '#7dd3fc', isPlantFood ? 18 : 9, 110);
  } else if (element === 'electric') {
    const dmg = (isPlantFood ? 520 : 45) * dmgMult;
    for (const z of targets) {
      damageZombie(sim, z, dmg, { isElectric: true, ignoreShield: true });
      if (z.ccImmunityTimer <= 0) z.stunTimer = Math.max(z.stunTimer, isPlantFood ? 2.0 : 0.45);
    }
    sim.lightningArcs.push({
      points: [
        { x: originX + 18, y: laneY - 8 },
        { x: Math.min(CANVAS_W - 20, originX + (isPlantFood ? 5.5 : 2.6) * CELL_W), y: laneY - 8 },
      ],
      color: '#38bdf8',
      life: 0.25,
      maxLife: 0.25,
    });
    soundEngine.playZap();
  } else if (element === 'poison') {
    const dmg = (isPlantFood ? 360 : 38) * dmgMult;
    for (const z of targets) {
      damageZombie(sim, z, dmg, { ignoreArmor: true, ignoreShield: true });
      z.poisonStacks = Math.min(3, z.poisonStacks + (isPlantFood ? 3 : 1));
      z.poisonTimer = Math.max(z.poisonTimer, isPlantFood ? 6.0 : 4.0);
    }
    sim.fumeClouds.push({ kind: 'spore_toxic', x: originX + 115, y: laneY, radius: isPlantFood ? 200 : 115, life: 0.36, maxLife: 0.36 });
    if (isPlantFood) {
      for (let cc = col + 1; cc < Math.min(COLS, col + 4); cc++) {
        if (!sim.grid[targetRow][cc].hazard) {
          sim.grid[targetRow][cc].hazard = { kind: 'acid_pool', hp: 999, maxHp: 999, timer: 6.0 };
        }
      }
    }
  } else if (element === 'laser') {
    const dmg = (isPlantFood ? 620 : 52) * dmgMult;
    for (const z of targets) {
      damageZombie(sim, z, dmg, { ignoreArmor: true, ignoreShield: true });
    }
    sim.fumeClouds.push({
      kind: 'laser_beam',
      x: originX + 20,
      y: laneY - 8,
      radius: isPlantFood ? CANVAS_W - originX : 4.4 * CELL_W,
      height: isPlantFood ? 24 : 14,
      life: 0.24,
      maxLife: 0.24,
    });
  } else {
    // 'wind'
    const dmg = (isPlantFood ? 320 : 35) * dmgMult;
    for (const z of targets) {
      damageZombie(sim, z, dmg, { ignoreShield: true });
      if (isAirborneZombie(z)) {
        z.paragliding = false;
        z.airborneTimer = 0;
        z.yOffset = 0;
      }
      const wsZ = z.customWorkshopId ? getWorkshopZombie(z.customWorkshopId) : undefined;
      if (!wsZ?.immunities.knockbackImmune) {
        z.x = Math.min(CANVAS_W - 20, z.x + (isPlantFood ? 2.4 : 0.7) * CELL_W);
      }
    }
    sim.fumeClouds.push({ kind: 'dragon_wind', x: originX + 125, y: laneY, radius: isPlantFood ? 230 : 130, life: 0.34, maxLife: 0.34 });
  }
}

function hasVisibleTargetInLane(sim: GameSimulationState, row: number, fromX: number): boolean {
  const hasZombie = sim.zombies.some(
    (z) => !z.isDead && !z.hypnotized && z.row === row && z.x >= fromX - 15 && !z.underground && z.stealthRevealed,
  );
  if (hasZombie) return true;
  // Check grave or tomb obstacle ahead
  for (let c = 0; c < COLS; c++) {
    const hz = sim.grid[row][c].hazard;
    if (hz && (hz.kind === 'grave' || hz.kind === 'tomb_obstacle') && simGridToPixel(sim, row, c).x > fromX) {
      return true;
    }
  }
  return false;
}

function stepProjectiles(sim: GameSimulationState, dt: number): void {
  const { rows, originY, cellH } = getSimGridMetrics(sim);
  // Spatial Partitioning: populate pre-allocated per-row zombie buckets once per frame
  for (let r = 0; r < rows; r++) ROW_BUCKETS[r].length = 0;
  for (let zi = 0; zi < sim.zombies.length; zi++) {
    const zb = sim.zombies[zi];
    if (!zb.isDead && zb.row >= 0 && zb.row < rows) {
      ROW_BUCKETS[zb.row].push(zb);
    }
  }

  const removedIds = new Set<number>();
  const initialLen = sim.projectiles.length;

  for (let i = 0; i < initialLen; i++) {
    const pr = sim.projectiles[i];
    if (removedIds.has(pr.uid)) continue;

    // Homing Cattail thorns
    if (pr.kind === 'thorn_homing') {
      const target =
        sim.zombies.find((z) => !z.isDead && !z.underground && (z.id === 'zombie_wasp' || z.id === 'zombie_chicken')) ??
        sim.zombies.find((z) => !z.isDead && !z.underground);
      if (target) {
        const ty = simGridToPixel(sim, target.row, 0).y - 12;
        const dx = target.x - pr.x;
        const dy = ty - pr.y;
        const dist = Math.hypot(dx, dy) || 1;
        pr.vx = (dx / dist) * 480;
        pr.vy = (dy / dist) * 480;
        pr.row = target.row;
      }
    }

    // Spectral Seed curved homing toward random target row
    if (pr.kind === 'spectral_seed' && pr.targetY !== undefined) {
      const dy = pr.targetY - pr.y;
      pr.vy = Math.max(-280, Math.min(280, dy * 6));
      if (Math.abs(dy) < 10 && pr.targetRow !== undefined) pr.row = pr.targetRow;
    }

    // Ember Petal homing toward highest-HP non-hypnotized zombie
    if (pr.homingMode === 'highest_hp') {
      let target =
        pr.targetUid !== undefined ? sim.zombies.find((z) => z.uid === pr.targetUid && !z.isDead && !z.hypnotized) : undefined;
      if (!target) {
        let bestHp = -1;
        for (let zi = 0; zi < sim.zombies.length; zi++) {
          const z = sim.zombies[zi];
          if (!z.isDead && !z.hypnotized && !z.underground && z.hp + z.armorHp > bestHp) {
            bestHp = z.hp + z.armorHp;
            target = z;
          }
        }
      }
      if (target) {
        pr.targetUid = target.uid;
        const ty = simGridToPixel(sim, target.row, 0).y - 10;
        const dx = target.x - pr.x;
        const dy = ty - pr.y;
        const dist = Math.hypot(dx, dy) || 1;
        pr.vx = (dx / dist) * 460;
        pr.vy = (dy / dist) * 460;
        pr.row = target.row;
      }
    } else if (pr.homingMode === 'random_zombie' && pr.targetUid !== undefined) {
      const target = sim.zombies.find((z) => z.uid === pr.targetUid && !z.isDead && !z.hypnotized);
      if (target) {
        const ty = simGridToPixel(sim, target.row, 0).y - 10;
        const dx = target.x - pr.x;
        const dy = ty - pr.y;
        const dist = Math.hypot(dx, dy) || 1;
        pr.vx = (dx / dist) * 430;
        pr.vy = (dy / dist) * 430;
        pr.row = target.row;
      }
    }

    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    if (pr.customSpinSpeed) {
      pr.spinAngle = (pr.spinAngle ?? 0) + pr.customSpinSpeed * dt;
    }
    if (pr.customTrail && pr.customTrail !== 'none' && Math.random() < dt * 16) {
      const tCol =
        pr.customTrail === 'fire'
          ? '#f97316'
          : pr.customTrail === 'ice'
          ? '#38bdf8'
          : pr.customTrail === 'stars'
          ? '#fde047'
          : pr.customTrail === 'poison'
          ? '#a855f7'
          : '#22d3ee';
      spawnParticles(sim, pr.x, pr.y, tCol, 1, 24);
    }

    // Update row dynamically for angled/diagonal shots (e.g. chili_flame, agave_boomerang)
    if (pr.vy !== 0) {
      const movedCell = simPixelToGrid(sim, pr.x, pr.y);
      if (movedCell) pr.row = movedCell.row;
    }

    // Dragon Pitaya top/bottom border bounce (up to 3 bounces)
    if (pr.borderBouncesLeft && pr.borderBouncesLeft > 0) {
      if (pr.y < originY + 14) {
        pr.y = originY + 14;
        pr.vy = Math.abs(pr.vy);
        pr.borderBouncesLeft -= 1;
      } else if (pr.y > originY + rows * cellH - 14) {
        pr.y = originY + rows * cellH - 14;
        pr.vy = -Math.abs(pr.vy);
        pr.borderBouncesLeft -= 1;
      }
      const gCoord = simPixelToGrid(sim, pr.x, pr.y);
      if (gCoord) pr.row = gCoord.row;
    }

    // Electric Orb lateral sparks to neighboring lanes (+-1 row, 12 dmg)
    if (pr.kind === 'electric_orb' && pr.sparkTimer !== undefined) {
      pr.sparkTimer -= dt;
      if (pr.sparkTimer <= 0) {
        pr.sparkTimer = 0.35;
        for (const rOff of [-1, 1]) {
          const adjRow = pr.row + rOff;
          if (adjRow < 0 || adjRow >= rows) continue;
          const bucket = ROW_BUCKETS[adjRow];
          for (let bi = 0; bi < bucket.length; bi++) {
            const z = bucket[bi];
            if (!z.isDead && !z.hypnotized && Math.abs(z.x - pr.x) <= 95) {
              damageZombie(sim, z, 12, { isElectric: true });
              sim.lightningArcs.push({
                points: [
                  { x: pr.x, y: pr.y },
                  { x: z.x, y: simGridToPixel(sim, z.row, 0).y - 16 },
                ],
                color: '#38bdf8',
                life: 0.18,
                maxLife: 0.18,
              });
            }
          }
        }
      }
    }

    // Boomerang turnaround at max distance or 3 hits
    if ((pr.kind === 'boomerang' || pr.kind === 'artichoke_leaf') && !pr.boomerangReturning && pr.boomerangOriginX !== undefined) {
      const reachedEnd = pr.x >= Math.min(CANVAS_W - 25, pr.boomerangOriginX + 4.5 * CELL_W);
      if (reachedEnd && pr.vx > 0) {
        pr.boomerangReturning = true;
        pr.vx = -Math.abs(pr.vx);
        pr.hitUids = [];
        pr.pierceLeft = 6;
      }
    }
    if ((pr.kind === 'boomerang' || pr.kind === 'artichoke_leaf') && pr.boomerangReturning && pr.boomerangOriginX !== undefined && pr.vx < 0 && pr.x <= pr.boomerangOriginX) {
      removedIds.add(pr.uid);
      continue;
    }

    // Hydraulic cucumber bounce on top/bottom bounds
    if (pr.kind === 'cucumber_bounce') {
      if (pr.y < originY + 15) {
        pr.y = originY + 15;
        pr.vy = Math.abs(pr.vy);
      } else if (pr.y > originY + rows * cellH - 15) {
        pr.y = originY + rows * cellH - 15;
        pr.vy = -Math.abs(pr.vy);
      }
    }

    // Voltaic vine cable cross check (+6 electric damage) & Torchwood / Prism Tulip conversions
    if (!pr.fromZombie) {
      const cellCoord = simPixelToGrid(sim, pr.x, pr.y);
      if (cellCoord) {
        const crossPlant = sim.grid[cellCoord.row][cellCoord.col].inner;
        if (!pr.voltaicBoosted && crossPlant?.id === 'voltaic_vine') {
          pr.voltaicBoosted = true;
          pr.damage += 6;
          pr.isElectric = true;
        }
        if ((pr.kind === 'pea' || pr.kind === 'fire_pea') && !pr.torchBoosted && crossPlant?.id === 'torchwood') {
          const isBlue = crossPlant.shotsEmpowered > 0;
          pr.torchBoosted = isBlue ? 2 : 1;
          pr.kind = isBlue ? 'blue_fire_pea' : 'fire_pea';
          pr.damage *= isBlue ? 3 : 2;
          pr.isFire = true;
          pr.aoeRadius = Math.max(pr.aoeRadius, isBlue ? 72 : 48);
          pr.splashDamage = pr.damage * 0.45;
        }
        if (pr.kind === 'pea' && !pr.prismBoosted && crossPlant?.id === 'prism_tulip') {
          pr.prismBoosted = true;
          pr.kind = 'laser';
          pr.damage += 15;
          pr.piercing = true;
          pr.pierceLeft = 4;
        }
      }
    }

    // Portal Lotus duplication
    if (!pr.fromZombie && !pr.portalUsed && sim.portals.blue && sim.portals.orange) {
      const cellCoord = simPixelToGrid(sim, pr.x, pr.y);
      if (cellCoord) {
        const inBlue = cellCoord.row === sim.portals.blue.row && cellCoord.col === sim.portals.blue.col;
        const inOrange = cellCoord.row === sim.portals.orange.row && cellCoord.col === sim.portals.orange.col;
        if (inBlue || inOrange) {
          pr.portalUsed = true;
          const exitCell = inBlue ? sim.portals.orange : sim.portals.blue;
          const epx = simGridToPixel(sim, exitCell.row, exitCell.col);
          sim.projectiles.push({
            ...pr,
            uid: allocUid(sim),
            row: exitCell.row,
            x: epx.x + 26,
            y: epx.y - 6,
            portalUsed: true,
            hitUids: [],
          });
        }
      }
    }

    if (pr.maxX !== undefined && (pr.vx > 0 ? pr.x >= pr.maxX : pr.x <= pr.maxX)) {
      if (pr.spawnsAcidPool) {
        const ac = simPixelToGrid(sim, pr.x, pr.y);
        if (ac) {
          sim.grid[ac.row][ac.col].hazard = { kind: 'acid_pool', hp: 999, maxHp: 999, timer: 8.0 };
        }
      }
      removedIds.add(pr.uid);
      continue;
    }
    if (pr.x < 0 || pr.x > CANVAS_W + 40 || pr.y < 0 || pr.y > CANVAS_H + 40) {
      removedIds.add(pr.uid);
      continue;
    }

    // Enemy projectile
    if (pr.fromZombie) {
      const gCell = simPixelToGrid(sim, pr.x, pr.y);
      const targetPlant = gCell ? getPlantAt(sim, gCell.row, gCell.col) : null;
      if (gCell && targetPlant && !pr.hitUids.includes(targetPlant.uid)) {
        if (targetPlant.id === 'ghost_pepper' || (targetPlant.id === 'mantis_orchid' && targetPlant.hidden)) {
          continue;
        }
        if (
          targetPlant.id === 'cloud_cauliflower' ||
          (gCell.col + 1 < COLS && sim.grid[gCell.row][gCell.col + 1].inner?.id === 'cloud_cauliflower')
        ) {
          spawnParticles(sim, pr.x, pr.y, '#e2e8f0', 6, 80);
          removedIds.add(pr.uid);
          continue;
        }
        if (pr.kind === 'jester_rocket' && gCell.col > 2) {
          continue;
        }
        pr.hitUids.push(targetPlant.uid);
        if (targetPlant.id === 'mirror_leaf') {
          pr.fromZombie = false;
          pr.vx = Math.abs(pr.vx) || 440;
          pr.damage *= 2;
          pr.hitUids = [];
          continue;
        }
        if (pr.kind === 'gladiator_net') {
          targetPlant.netBindHp = 350;
          spawnParticles(sim, pr.x, pr.y, '#cbd5e1', 8, 70);
          removedIds.add(pr.uid);
          continue;
        }
        damagePlant(sim, gCell.row, gCell.col, pr.damage);
        if (
          pr.appliesFreeze &&
          targetPlant.id !== 'snapdragon' &&
          targetPlant.id !== 'torchwood' &&
          targetPlant.id !== 'lava_lichen' &&
          targetPlant.id !== 'flamethrower_chili' &&
          targetPlant.id !== 'ember_poppy' &&
          targetPlant.id !== 'twin_chili_shooter'
        ) {
          targetPlant.chillTimer = Math.max(targetPlant.chillTimer, pr.appliesFreeze);
        }
        if (pr.appliesStun) {
          targetPlant.stunTimer = Math.max(targetPlant.stunTimer, pr.appliesStun);
        }
        if (pr.piercing && pr.pierceLeft > 1) {
          pr.pierceLeft -= 1;
          continue;
        }
        removedIds.add(pr.uid);
      }
      continue;
    }

    // Scrap Magnet Zombie pulls neighboring lane projectiles within 155 px
    if (pr.kind === 'pea' || pr.kind === 'spore' || pr.kind === 'needle') {
      let mag: ZombieInstance | undefined;
      for (let rOff = -1; rOff <= 1 && !mag; rOff++) {
        const br = pr.row + rOff;
        if (br < 0 || br >= rows) continue;
        const bucket = ROW_BUCKETS[br];
        for (let bi = 0; bi < bucket.length; bi++) {
          const z = bucket[bi];
          if (!z.isDead && !z.hypnotized && z.id === 'scrap_magnet_zombie' && Math.hypot(z.x - pr.x, simGridToPixel(sim, z.row, 0).y - pr.y) <= 155) {
            mag = z;
            break;
          }
        }
      }
      if (mag) {
        pr.y += (simGridToPixel(sim, mag.row, 0).y - pr.y) * Math.min(1, dt * 7);
      }
    }

    // Friendly projectile hit grave/tomb/coral/crystal obstacle (lobbed shots fly over!)
    const hitCell = simPixelToGrid(sim, pr.x, pr.y);
    if (hitCell && !pr.isLobbed) {
      const hz = sim.grid[hitCell.row][hitCell.col].hazard;
      if (
        hz &&
        (hz.kind === 'grave' ||
          hz.kind === 'tomb_obstacle' ||
          hz.kind === 'coral_obstacle' ||
          hz.kind === 'crystal_obstacle')
      ) {
        hz.hp -= pr.damage;
        if (!pr.piercing) {
          removedIds.add(pr.uid);
          continue;
        }
      }
    }

    // Holo-Shield / Holo Soldier / Pavise Squire intercepts non-lobbed/non-piercing shots (using row buckets)
    if (!pr.isLobbed && !pr.piercing) {
      let holo: ZombieInstance | undefined;
      for (let rOff = -1; rOff <= 1 && !holo; rOff++) {
        const br = pr.row + rOff;
        if (br < 0 || br >= rows) continue;
        const bucket = ROW_BUCKETS[br];
        for (let bi = 0; bi < bucket.length; bi++) {
          const z = bucket[bi];
          if (
            !z.isDead &&
            !z.hypnotized &&
            (z.id === 'holo_shield_zombie' || z.id === 'future_holo_soldier' || z.id === 'medieval_pavise_squire') &&
            z.shieldHp > 0 &&
            (z.id === 'holo_shield_zombie' ? Math.abs(z.row - pr.row) <= 1 : z.row === pr.row) &&
            Math.abs(z.x - pr.x) <= getZombieHitboxHalfWidth(z) &&
            !pr.hitUids.includes(z.uid)
          ) {
            holo = z;
            break;
          }
        }
      }
      if (holo) {
        pr.hitUids.push(holo.uid);
        damageZombie(sim, holo, pr.damage, { isDirectSimple: true, isCloverBonus: pr.killsAwardBonus });
        removedIds.add(pr.uid);
        continue;
      }
    }

    // Row-Bucket Spatial Partitioning lookup across candidate rows (wider if customHitbox spans tall vertical area)
    const rowSpan = pr.customHitbox ? 2 : 1;
    const candRowStart = Math.max(0, pr.row - rowSpan);
    const candRowEnd = Math.min(rows - 1, pr.row + rowSpan);
    let scarecrowTarget: ZombieInstance | undefined;
    let normalTarget: ZombieInstance | undefined;

    for (let br = candRowStart; br <= candRowEnd; br++) {
      const bucket = ROW_BUCKETS[br];
      const rowCenterY = simGridToPixel(sim, br, 0).y;
      if (!pr.customHitbox) {
        const laneDeltaY = Math.abs(rowCenterY - pr.y);
        if (laneDeltaY > 46) continue;
      }
      for (let bi = 0; bi < bucket.length; bi++) {
        const z = bucket[bi];
        if (z.isDead || z.hypnotized || pr.hitUids.includes(z.uid)) continue;
        const hw = getZombieHitboxHalfWidth(z);
        let hitsX = Math.abs(z.x - pr.x) <= hw;
        let hitsBox = hitsX;
        if (pr.customHitbox) {
          const hx = pr.x + pr.customHitbox.offsetX;
          const hy = pr.y + pr.customHitbox.offsetY;
          const zbTop = rowCenterY - 44 * z.scale * (z.customHitboxScale ?? 1);
          const zbBot = rowCenterY + 28;
          const zbLeft = z.x - hw;
          const zbRight = z.x + hw;
          if (pr.customHitbox.shape === 'rect') {
            const pHalfW = pr.customHitbox.width * 0.5;
            const pHalfH = pr.customHitbox.height * 0.5;
            hitsBox =
              hx + pHalfW >= zbLeft &&
              hx - pHalfW <= zbRight &&
              hy + pHalfH >= zbTop &&
              hy - pHalfH <= zbBot;
          } else {
            const closestX = Math.max(zbLeft, Math.min(hx, zbRight));
            const closestY = Math.max(zbTop, Math.min(hy, zbBot));
            const distSq = (hx - closestX) ** 2 + (hy - closestY) ** 2;
            hitsBox = distSq <= pr.customHitbox.radius ** 2;
          }
          hitsX = hitsBox;
        }
        if (!scarecrowTarget && z.id === 'halloween_scarecrow' && z.row === pr.row && Math.abs(z.x - pr.x) <= 32) {
          scarecrowTarget = z;
        }
        if (
          !normalTarget &&
          !z.underground &&
          (!z.flyingHeight ||
            pr.isAntiAirBonus ||
            pr.isLobbed ||
            pr.piercing ||
            pr.kind === 'thorn_homing' ||
            pr.kind === 'sonic_ring' ||
            pr.kind === 'star' ||
            pr.kind === 'cactus_spine' ||
            pr.kind === 'cactus_needle' ||
            pr.kind === 'laser' ||
            pr.kind === 'electric_orb' ||
            pr.kind === 'thistle_down' ||
            pr.kind === 'agave_boomerang') &&
          (!z.submerged || pr.kind === 'thorn_homing' || pr.kind === 'sonic_ring' || pr.isLobbed) &&
          (z.stealthRevealed || pr.kind === 'sonic_ring' || pr.piercing || pr.kind === 'spectral_seed') &&
          hitsBox &&
          hitsX
        ) {
          normalTarget = z;
        }
      }
    }

    const target = scarecrowTarget ?? normalTarget;

    if (target) {
      pr.hitUids.push(target.uid);
      if (pr.kind === 'sonic_ring') target.stealthRevealed = true;

      // Mirror / Jester / Sheriff / Reflection / Monk / Ribbon / Storm Nomad reflection/block
      const isSimpleStraight =
        pr.kind === 'pea' ||
        pr.kind === 'spore' ||
        pr.kind === 'dart' ||
        pr.kind === 'bolt_spine' ||
        pr.kind === 'sap_pea' ||
        pr.kind === 'snow_pea' ||
        pr.kind === 'gatling_pea' ||
        pr.kind === 'bramble_seed';
      const mirageBlocks = sim.mirageWalls.some((m) => m.row === target.row && m.hp > 0);
      if (
        isSimpleStraight &&
        !mirageBlocks &&
        ((target.id === 'mirror_zombie' && target.shieldHp > 0) ||
          target.id === 'jester_zombie' ||
          target.id === 'dark_juggling_jester' ||
          (target.id === 'west_armored_sheriff' && target.shieldHp > 0) ||
          (target.id === 'pu41_inverted_reflection' && target.shieldHp > 0))
      ) {
        pr.fromZombie = true;
        pr.vx = -Math.abs(pr.vx);
        continue;
      }
      if (
        isSimpleStraight &&
        (target.id === 'shaolin_monk_zombie' || target.id === 'kungfu_staff_monk') &&
        (target.staffSpinTimer ?? 0) > 0
      ) {
        spawnParticles(sim, pr.x, pr.y, '#fbbf24', 4, 65);
        removedIds.add(pr.uid);
        continue;
      }
      if (isSimpleStraight && target.id === 'nunchaku_zombie' && Math.random() < 0.5) {
        removedIds.add(pr.uid);
        continue;
      }
      if (pr.isLobbed && target.id === 'spring_ribbon_dancer' && Math.random() < 0.45) {
        spawnParticles(sim, pr.x, pr.y, '#f472b6', 4, 65);
        removedIds.add(pr.uid);
        continue;
      }
      if (isSimpleStraight && target.id === 'desert_storm_nomad' && Math.random() < 0.4) {
        spawnParticles(sim, pr.x, pr.y, '#fcd34d', 4, 65);
        removedIds.add(pr.uid);
        continue;
      }
      if (
        (isSimpleStraight || pr.isLobbed) &&
        target.id === 'centurion_tortoise' &&
        target.armorHp > 0 &&
        !pr.piercing
      ) {
        damageZombie(sim, target, pr.damage * 0.5, { isDirectSimple: isSimpleStraight, isCloverBonus: pr.killsAwardBonus });
        removedIds.add(pr.uid);
        continue;
      }
      if (
        isSimpleStraight &&
        (target.id === 'excavator_zombie' ||
          target.id === 'lost_relic_bearer' ||
          target.id === 'renaissance_marble_sculptor' ||
          target.id === 'modernexp_riot_agent') &&
        target.shieldHp > 0 &&
        !pr.isLobbed
      ) {
        damageZombie(sim, target, pr.damage * 0.5, { isDirectSimple: true, isCloverBonus: pr.killsAwardBonus });
        removedIds.add(pr.uid);
        continue;
      }

      if (isSimpleStraight && target.id === 'prism_shield_zombie' && target.shieldHp > 0) {
        for (const rOff of [-1, 1]) {
          const nr = Math.max(0, Math.min(rows - 1, target.row + rOff));
          sim.projectiles.push(makeProj(sim, 'pea', nr, pr.x + 12, simGridToPixel(sim, nr, 0).y, 440, 0, pr.damage * 0.5));
        }
      }

      if (pr.isAntiAirBonus && isAirborneZombie(target)) {
        target.paragliding = false;
        target.airborneTimer = 0;
        target.yOffset = 0;
      }

      if (pr.spawnsAcidPool) {
        target.shieldHp = 0;
        const ac = simPixelToGrid(sim, target.x, pr.y) ?? hitCell;
        if (ac) {
          sim.grid[ac.row][ac.col].hazard = { kind: 'acid_pool', hp: 999, maxHp: 999, timer: 8.0 };
        }
      }

      const bonusDmg =
        pr.kind === 'sonic_ring'
          ? Math.min(64, (pr.hitUids.length - 1) * 8)
          : pr.isCrystalPiercing
          ? (pr.hitUids.length - 1) * 10
          : 0;
      const agaveMult = pr.bounceChainDiagonal && pr.bounceCount ? 1 + pr.bounceCount * 0.25 : 1.0;

      damageZombie(sim, target, (pr.damage + bonusDmg) * agaveMult, {
        ignoreArmor: Boolean(pr.ignoreArmor),
        ignoreShield:
          Boolean(pr.ignoreShield) ||
          pr.kind === 'sonic_ring' ||
          Boolean(pr.isLobbed) ||
          Boolean(pr.boomerangReturning) ||
          pr.kind === 'artichoke_leaf' ||
          Boolean(pr.spawnsAcidPool),
        isFire: pr.isFire,
        isIce: pr.isIce,
        isElectric: pr.isElectric,
        isArmorBonus: pr.isArmorBonus,
        isDirectSimple: isSimpleStraight,
        isAntiAirBonus: pr.isAntiAirBonus,
        isZucchiniBonus: pr.isZucchiniBonus,
        isCloverBonus: pr.killsAwardBonus,
        isBelladonnaPoison: pr.isBelladonna,
        iceBonus: pr.iceBonus,
        armorBonusMult: pr.armorBonusMult,
      });

      if (pr.leavesBramble) {
        const bc = simPixelToGrid(sim, target.x, pr.y) ?? hitCell;
        if (
          bc &&
          (!sim.grid[bc.row][bc.col].hazard ||
            sim.grid[bc.row][bc.col].hazard?.kind === 'bramble_thorns' ||
            sim.grid[bc.row][bc.col].hazard?.kind === 'ice_trail' ||
            sim.grid[bc.row][bc.col].hazard?.kind === 'frost_floor')
        ) {
          sim.grid[bc.row][bc.col].hazard = { kind: 'bramble_thorns', hp: 999, maxHp: 999, timer: 3.0 };
        }
      }

      if (pr.kind === 'cloud_spore' && !(target as ZombieInstance & { _cloudPushed?: boolean })._cloudPushed) {
        (target as ZombieInstance & { _cloudPushed?: boolean })._cloudPushed = true;
        target.x = Math.min(CANVAS_W - 20, target.x + 0.4 * CELL_W);
      }

      if (pr.kind === 'snow_pea') {
        target.soakedTimer = Math.max(target.soakedTimer, 3.0);
        if (target.id === 'torch_explorer' && !target.releasedSubUnits) {
          target.releasedSubUnits = true;
          addFloatingText(sim, target.x, simGridToPixel(sim, target.row, 0).y - 26, '¡Apagado!', '#67e8f9');
        }
      }

      const wsTarget = target.customWorkshopId ? getWorkshopZombie(target.customWorkshopId) : undefined;

      if (pr.appliesBurn) {
        target.burnTimer = 3.0;
        target.burnDps = 15;
      }

      if (pr.appliesInk && pr.appliesInk > 0) {
        target.inkedTimer = Math.max(target.inkedTimer ?? 0, pr.appliesInk);
      }

      if (pr.appliesSap && pr.appliesSap > 0 && target.ccImmunityTimer <= 0) {
        target.sapStacks = Math.min(2, (target.sapStacks ?? 0) + 1);
        target.sapTimer = Math.max(target.sapTimer ?? 0, pr.appliesSap);
      }

      if (
        pr.appliesFreeze &&
        pr.appliesFreeze > 0 &&
        target.ccImmunityTimer <= 0 &&
        !wsTarget?.immunities.iceImmune &&
        target.id !== 'zomboni' &&
        target.id !== 'garg_frost'
      ) {
        target.freezeTimer = Math.max(target.freezeTimer, pr.appliesFreeze);
        target.isFrozenIceBlock = true;
      }

      if (
        pr.appliesFrostHit &&
        target.ccImmunityTimer <= 0 &&
        !wsTarget?.immunities.iceImmune &&
        target.id !== 'zomboni' &&
        target.id !== 'garg_frost'
      ) {
        target.frostHits = (target.frostHits ?? 0) + 1;
        if (target.frostHits >= 3) {
          target.frostHits = 0;
          target.freezeTimer = Math.max(target.freezeTimer, 2.5);
          target.isFrozenIceBlock = true;
        } else {
          target.slowAmount = Math.max(target.slowAmount, 0.3);
          target.slowTimer = Math.max(target.slowTimer, 2.5);
        }
      }

      if (pr.corrodesArmor) {
        target.acidCorrodeTimer = Math.max(target.acidCorrodeTimer ?? 0, 5.0);
      }

      if (pr.appliesCustomPoisonDps && pr.appliesCustomPoisonDps > 0 && pr.appliesCustomPoisonSec && pr.appliesCustomPoisonSec > 0 && !wsTarget?.immunities.poisonImmune) {
        target.customPoisonDps = Math.max(target.customPoisonDps ?? 0, pr.appliesCustomPoisonDps);
        target.customPoisonTimer = Math.max(target.customPoisonTimer ?? 0, pr.appliesCustomPoisonSec);
      }

      if (!wsTarget?.immunities.poisonImmune) {
        if (pr.isBelladonna) {
          target.poisonStacks = Math.min(4, target.poisonStacks + 1);
          target.poisonTimer = 6.0;
        } else if (pr.appliesPoison) {
          const stacks = pr.kind === 'venom_thorn' ? 2 : 1;
          target.poisonStacks = Math.min(3, target.poisonStacks + stacks);
          target.poisonTimer = 4.0;
          if (target.ccImmunityTimer <= 0 && pr.kind === 'goo') {
            target.slowAmount = Math.max(target.slowAmount, 0.5);
            target.slowTimer = Math.max(target.slowTimer, 3.0);
          }
        }
      }
      if (pr.appliesSlow && target.ccImmunityTimer <= 0 && !wsTarget?.immunities.iceImmune && target.id !== 'zomboni' && target.id !== 'garg_frost') {
        target.slowAmount = Math.max(target.slowAmount, pr.appliesSlow);
        target.slowTimer = Math.max(target.slowTimer, 4.0);
      }
      if (pr.appliesButter && pr.appliesButter > 0 && target.ccImmunityTimer <= 0) {
        target.butterTimer = Math.max(target.butterTimer ?? 0, pr.appliesButter);
      }
      if (pr.appliesStun && pr.appliesStun > 0 && target.ccImmunityTimer <= 0) {
        target.stunTimer = Math.max(target.stunTimer, pr.appliesStun);
      }
      if (pr.appliesSilence && pr.appliesSilence > 0) {
        target.silencedTimer = Math.max(target.silencedTimer, pr.appliesSilence);
      }
      if (pr.appliesSulfur) {
        target.sulfurTimer = 5.0;
      }
      if (pr.leavesEmbers && hitCell && !sim.grid[hitCell.row][hitCell.col].hazard) {
        sim.grid[hitCell.row][hitCell.col].hazard = { kind: 'ember_patch', hp: 999, maxHp: 999, timer: 3.0 };
      }
      if (pr.isSapCone) {
        target.sapStacks = Math.max(target.sapStacks ?? 0, 2);
        target.sapTimer = Math.max(target.sapTimer ?? 0, 2.0);
        const sapCell = simPixelToGrid(sim, target.x, pr.y) ?? hitCell;
        if (
          sapCell &&
          (!sim.grid[sapCell.row][sapCell.col].hazard ||
            sim.grid[sapCell.row][sapCell.col].hazard?.kind === 'sap_puddle' ||
            sim.grid[sapCell.row][sapCell.col].hazard?.kind === 'ice_trail')
        ) {
          sim.grid[sapCell.row][sapCell.col].hazard = { kind: 'sap_puddle', hp: 999, maxHp: 999, timer: 10.0 };
        }
      }
      if (pr.chainElectric) {
        const chain = sim.zombies.find(
          (other) =>
            !other.isDead &&
            !other.hypnotized &&
            other.uid !== target.uid &&
            Math.abs(other.row - target.row) <= 1 &&
            Math.abs(other.x - target.x) <= 135,
        );
        if (chain) {
          damageZombie(sim, chain, 18, { isElectric: true, isCloverBonus: pr.killsAwardBonus });
          sim.lightningArcs.push({
            points: [
              { x: target.x, y: simGridToPixel(sim, target.row, 0).y - 12 },
              { x: chain.x, y: simGridToPixel(sim, chain.row, 0).y - 12 },
            ],
            color: '#7dd3fc',
            life: 0.2,
            maxLife: 0.2,
          });
        }
      }
      if (pr.pushbackPx && pr.pushbackPx > 0 && !wsTarget?.immunities.knockbackImmune) {
        target.x = Math.min(CANVAS_W - 20, target.x + pr.pushbackPx);
        if (target.id === 'dj_mixer' || target.id === 'paradox_zombie') {
          target.silencedTimer = 4.0;
        }
      }
      if (pr.gravityWell) {
        for (const other of sim.zombies) {
          if (!other.isDead && !other.hypnotized && Math.abs(other.row - target.row) <= 1 && Math.abs(other.x - target.x) <= 130) {
            other.row = target.row;
            other.x += (target.x - other.x) * 0.45;
          }
        }
      }

      const allowCoconutSplash =
        !pr.isCoconut ||
        target.armorHp > 0 ||
        target.shieldHp > 0 ||
        target.isGargantuar ||
        pr.damage >= 350;

      if (pr.aoeRadius > 0 && allowCoconutSplash) {
        const splashDmg = pr.splashDamage ?? pr.damage * 0.75;
        breakNetsNear(sim, pr.x, pr.y, pr.aoeRadius + 24, splashDmg);
        if (pr.kind === 'kaboom_berry') {
          sim.fumeClouds.push({ kind: 'thyme', x: pr.x, y: pr.y, radius: pr.aoeRadius, life: 0.25, maxLife: 0.25 });
        } else if (pr.isCoconut) {
          sim.fumeClouds.push({ kind: 'explosion', x: pr.x, y: pr.y, radius: pr.aoeRadius, life: 0.35, maxLife: 0.35 });
          soundEngine.playExplosion();
        }
        for (const other of sim.zombies) {
          if (
            !other.isDead &&
            !other.hypnotized &&
            other.uid !== target.uid &&
            Math.hypot(other.x - pr.x, simGridToPixel(sim, other.row, 0).y - pr.y) <= pr.aoeRadius
          ) {
            const wsOther = other.customWorkshopId ? getWorkshopZombie(other.customWorkshopId) : undefined;
            damageZombie(sim, other, splashDmg, {
              isFire: pr.isFire,
              isIce: pr.isIce,
              isElectric: pr.isElectric,
              isCloverBonus: pr.killsAwardBonus,
            });
            if (pr.appliesSlow && other.ccImmunityTimer <= 0 && !wsOther?.immunities.iceImmune && other.id !== 'zomboni' && other.id !== 'garg_frost') {
              other.slowAmount = Math.max(other.slowAmount, pr.appliesSlow);
              other.slowTimer = Math.max(other.slowTimer, 4.0);
            }
            if (pr.appliesStun && pr.appliesStun > 0 && other.ccImmunityTimer <= 0) {
              other.stunTimer = Math.max(other.stunTimer, pr.appliesStun);
            }
          }
        }
      }
      if (pr.splitElectricOnHit) {
        const splitDmg = Math.max(10, Math.round(pr.damage * 0.55));
        for (const vy of [-150, 150]) {
          sim.projectiles.push(
            makeProj(sim, 'electric_thorn', target.row, pr.x, pr.y, 350, vy, splitDmg, {
              isElectric: true,
              aoeRadius: 48,
              splashDamage: Math.round(splitDmg * 0.6),
              hitUids: [target.uid],
              maxX: Math.min(CANVAS_W - 20, pr.x + 1.35 * CELL_W),
            }),
          );
        }
        sim.lightningArcs.push({
          points: [
            { x: pr.x, y: pr.y },
            { x: pr.x + 28, y: pr.y - 26 },
          ],
          color: '#38bdf8',
          life: 0.16,
          maxLife: 0.16,
        });
      }
      if (pr.kind === 'pineapple') {
        const dirs: Array<[number, number]> = [
          [260, 0],
          [-260, 0],
          [0, 220],
          [0, -220],
        ];
        for (const [vx, vy] of dirs) {
          sim.projectiles.push(makeProj(sim, 'pineapple_frag', target.row, pr.x, pr.y, vx, vy, 25));
        }
      }
      if (pr.isPomegranate) {
        const count = pr.pierceLeft > 1 ? pr.pierceLeft : 5;
        const seedDmg = pr.damage >= 120 ? 75 : 28;
        for (let k = 0; k < count; k++) {
          const ang = (k / count) * Math.PI * 2;
          sim.projectiles.push(
            makeProj(sim, 'ruby_seed', target.row, pr.x, pr.y, Math.cos(ang) * 320, Math.sin(ang) * 260, seedDmg, {
              maxX: Math.max(GRID_ORIGIN_X, Math.min(CANVAS_W - 20, pr.x + Math.cos(ang) * 1.4 * CELL_W)),
            }),
          );
        }
        spawnParticles(sim, pr.x, pr.y, '#e11d48', 12, 110);
      }

      soundEngine.playHit();

      // Agave Boomerang diagonal chain bounce across lanes
      if (pr.bounceChainDiagonal && (pr.bouncesLeft ?? 0) > 0) {
        let bestNext: ZombieInstance | undefined;
        let bestDist = Infinity;
        for (let br = 0; br < rows; br++) {
          const bucket = ROW_BUCKETS[br];
          for (let bi = 0; bi < bucket.length; bi++) {
            const o = bucket[bi];
            if (!o.isDead && !o.hypnotized && !o.underground && !pr.hitUids.includes(o.uid)) {
              const dist = Math.hypot(o.x - pr.x, simGridToPixel(sim, o.row, 0).y - pr.y);
              if (dist <= 2.6 * CELL_W && dist < bestDist) {
                bestDist = dist;
                bestNext = o;
              }
            }
          }
        }
        if (bestNext) {
          pr.bouncesLeft = (pr.bouncesLeft ?? 1) - 1;
          pr.bounceCount = (pr.bounceCount ?? 0) + 1;
          const ny = simGridToPixel(sim, bestNext.row, 0).y - 8;
          const dx = bestNext.x - pr.x;
          const dy = ny - pr.y;
          const d = Math.hypot(dx, dy) || 1;
          pr.vx = (dx / d) * 480;
          pr.vy = (dy / d) * 480;
          pr.row = bestNext.row;
          continue;
        }
      }

      if (pr.kind === 'frost_berry' && (pr.bouncesLeft ?? 0) > 0) {
        pr.bouncesLeft = (pr.bouncesLeft ?? 1) - 1;
        pr.damage = Math.round(pr.damage * 0.75);
        pr.vx = -Math.abs(pr.vx);
        pr.hitUids = [target.uid];
        pr.maxX = Math.max(GRID_ORIGIN_X, pr.x - 1.6 * CELL_W);
        continue;
      }

      if (pr.isAkee && (pr.bouncesLeft ?? 0) > 0) {
        const nextT = sim.zombies.find(
          (o) =>
            !o.isDead &&
            !o.hypnotized &&
            o.row === target.row &&
            !pr.hitUids.includes(o.uid) &&
            Math.abs(o.x - target.x) <= 2.6 * CELL_W,
        );
        if (nextT) {
          pr.bouncesLeft = (pr.bouncesLeft ?? 1) - 1;
          pr.damage = pr.bouncesLeft === 1 ? 40 : 25;
          pr.vx = nextT.x >= pr.x ? 380 : -380;
          continue;
        }
      }

      if (pr.kind === 'cucumber_bounce' && (pr.bouncesLeft ?? 0) > 0) {
        pr.bouncesLeft = (pr.bouncesLeft ?? 1) - 1;
        pr.vy = -pr.vy || 180;
        continue;
      }

      if ((pr.kind === 'boomerang' || pr.kind === 'artichoke_leaf') && !pr.boomerangReturning && pr.pierceLeft <= 1) {
        pr.boomerangReturning = true;
        pr.vx = -Math.abs(pr.vx);
        pr.hitUids = [];
        pr.pierceLeft = 6;
        continue;
      }

      if (pr.piercing && pr.pierceLeft > 1) {
        pr.pierceLeft -= 1;
        continue;
      }

      removedIds.add(pr.uid);
    }
  }

  if (removedIds.size > 0) {
    compactInPlace(sim.projectiles, (p) => {
      if (removedIds.has(p.uid)) {
        releaseProjectile(p);
        return false;
      }
      return true;
    });
  }
}

function stepZombies(sim: GameSimulationState, dt: number): void {
  const { rows } = getSimGridMetrics(sim);
  for (let i = sim.zombies.length - 1; i >= 0; i--) {
    const z = sim.zombies[i];
    if (z.isDead) {
      z.dyingTimer -= dt;
      if (z.dyingTimer <= 0) sim.zombies.splice(i, 1);
      continue;
    }
    const wsZ = z.customWorkshopId ? getWorkshopZombie(z.customWorkshopId) : undefined;

    if (z.hitFlashTimer > 0) z.hitFlashTimer = Math.max(0, z.hitFlashTimer - dt);
    if (z.ccImmunityTimer > 0) z.ccImmunityTimer = Math.max(0, z.ccImmunityTimer - dt);
    if (z.silencedTimer > 0) z.silencedTimer = Math.max(0, z.silencedTimer - dt);
    if (z.sulfurTimer > 0) z.sulfurTimer = Math.max(0, z.sulfurTimer - dt);
    if (z.soakedTimer > 0) z.soakedTimer = Math.max(0, z.soakedTimer - dt);
    if ((z.inkedTimer ?? 0) > 0) z.inkedTimer = Math.max(0, (z.inkedTimer ?? 0) - dt);
    if ((z.tearBlindTimer ?? 0) > 0) z.tearBlindTimer = Math.max(0, (z.tearBlindTimer ?? 0) - dt);
    if ((z.mistSlowTimer ?? 0) > 0) z.mistSlowTimer = Math.max(0, (z.mistSlowTimer ?? 0) - dt);
    if ((z.acidCorrodeTimer ?? 0) > 0) z.acidCorrodeTimer = Math.max(0, (z.acidCorrodeTimer ?? 0) - dt);
    if ((z.sapTimer ?? 0) > 0) {
      z.sapTimer = Math.max(0, (z.sapTimer ?? 0) - dt);
      if (z.sapTimer <= 0) z.sapStacks = 0;
    }
    if ((z.cryoExposureTimer ?? 0) > 0) {
      z.cryoExposureTimer = Math.max(0, (z.cryoExposureTimer ?? 0) - dt * 0.2);
    }
    if (z.recentDamageTimer > 0) {
      z.recentDamageTimer -= dt;
      if (z.recentDamageTimer <= 0) z.recentDamage = 0;
    }

    // Puppeteer grace expiration
    if (z.puppeteerGraceTimer > 0) {
      z.puppeteerGraceTimer -= dt;
      if (z.puppeteerGraceTimer <= 0) {
        handleZombieZeroHp(sim, z);
        continue;
      }
    }

    // Poison ticks (ignores armor/shield; Belladonna scales up to 4 stacks at 15 DPS = 60 DPS)
    if (z.poisonTimer > 0 && z.poisonStacks > 0) {
      z.poisonTimer -= dt;
      if (!wsZ?.immunities.poisonImmune) {
        const tickDps = (z as ZombieInstance & { _belladonnaTagged?: boolean })._belladonnaTagged ? 15 : 14;
        damageZombie(sim, z, tickDps * z.poisonStacks * dt, { ignoreArmor: true, ignoreShield: true });
        if (z.isDead) continue;
      }
    }
    if ((z.customPoisonTimer ?? 0) > 0 && (z.customPoisonDps ?? 0) > 0) {
      z.customPoisonTimer = Math.max(0, (z.customPoisonTimer ?? 0) - dt);
      if (!wsZ?.immunities.poisonImmune) {
        damageZombie(sim, z, (z.customPoisonDps ?? 0) * dt, { ignoreArmor: true, ignoreShield: true });
        if (z.isDead) continue;
      }
    }

    // Obsidian Fig / Phoenix thermal burn tick
    if (z.burnTimer && z.burnTimer > 0) {
      z.burnTimer = Math.max(0, z.burnTimer - dt);
      damageZombie(sim, z, (z.burnDps ?? 15) * dt, { isFire: true, ignoreArmor: true });
      if (z.isDead) continue;
    }

    // Gargantuar Fairy regeneration if no poison/fire
    if (z.id === 'garg_fairy' && z.poisonStacks === 0 && z.hp < z.maxHp) {
      z.hp = Math.min(z.maxHp, z.hp + 35 * dt);
    }

    // Sleep (Snooze Shroom) / Stun / Freeze / Butter / Bubble Kelp
    if ((z.sleepTimer ?? 0) > 0) {
      z.sleepTimer = Math.max(0, (z.sleepTimer ?? 0) - dt);
      z.bitingTargetUid = null;
      continue;
    }
    if ((z.bubbleTimer ?? 0) > 0 && (z.bubbleHp ?? 0) > 0) {
      z.bubbleTimer = (z.bubbleTimer ?? 0) - dt;
      damageZombie(sim, z, 20 * dt, { ignoreArmor: true });
      continue;
    }
    if ((z.butterTimer ?? 0) > 0) {
      z.butterTimer = Math.max(0, (z.butterTimer ?? 0) - dt);
      continue;
    }
    if (z.stunTimer > 0) {
      z.stunTimer = Math.max(0, z.stunTimer - dt);
      continue;
    }
    if (z.freezeTimer > 0) {
      z.freezeTimer = Math.max(0, z.freezeTimer - dt);
      if (z.freezeTimer <= 0) z.isFrozenIceBlock = false;
      continue;
    }
    if ((z.pinnedTimer ?? 0) > 0) {
      z.pinnedTimer = Math.max(0, (z.pinnedTimer ?? 0) - dt);
      z.bitingTargetUid = null;
      damageZombie(sim, z, 45 * dt, { ignoreArmor: true, ignoreShield: true });
      continue;
    }

    if (z.slowTimer > 0) {
      z.slowTimer -= dt;
      if (z.slowTimer <= 0) z.slowAmount = 0;
    }

    if ((z.dodgeTimer ?? 0) > 0) {
      z.dodgeTimer = Math.max(0, (z.dodgeTimer ?? 0) - dt);
    }

    if ((z.staffSpinTimer ?? 0) > 0) {
      z.staffSpinTimer = Math.max(0, (z.staffSpinTimer ?? 0) - dt);
    }

    // Double Acrobat enters in duo
    if (z.id === 'parkour_double_acrobat' && !z.releasedSubUnits && z.x <= CANVAS_W - 60) {
      z.releasedSubUnits = true;
      const partner = spawnZombie(sim, 'parkour_double_acrobat', z.row, z.x - 28);
      partner.releasedSubUnits = true;
    }

    // Jetpack Trooper runs out of fuel by column 5
    if (z.id === 'galactic_jetpack_trooper' && z.flyingHeight && z.x <= simGridToPixel(sim, z.row, 5).x) {
      z.flyingHeight = false;
    }

    // Shadow Ninja reveals near plants
    if (z.id === 'heian_shadow_ninja' && !z.stealthRevealed) {
      const nearPl = findNearestPlantToX(sim, z.row, z.x, 75);
      if (nearPl) z.stealthRevealed = true;
    }

    // West Gold Prospector ignites dynamite at col 7 if on lawn & not chilled/soaked
    if (
      z.id === 'west_gold_prospector' &&
      !z.releasedSubUnits &&
      z.x <= simGridToPixel(sim, z.row, 7).x &&
      z.x >= simGridToPixel(sim, z.row, 2).x &&
      z.slowTimer <= 0 &&
      z.soakedTimer <= 0 &&
      z.silencedTimer <= 0
    ) {
      z.releasedSubUnits = true;
      z.x = simGridToPixel(sim, z.row, 1).x - 20;
      z.baseSpeed = -20;
      addFloatingText(sim, z.x, simGridToPixel(sim, z.row, 0).y - 28, '¡Dinamita!', '#f97316');
    }

    // Hypnotized zombies march rightwards and attack enemy zombies!
    if (z.hypnotized) {
      z.yOffset = 0;
      const enemy = sim.zombies
        .filter((o) => !o.isDead && !o.hypnotized && o.row === z.row && !o.underground && Math.abs(o.x - z.x) <= 52)
        .sort((a, b) => a.x - b.x)[0];
      if (enemy) {
        z.bitingTargetUid = enemy.uid;
        z.biteAnimPhase += dt * 10;
        const allyDps = z.isGargantuar ? 450 : Math.max(85, z.eatDps || 100);
        damageZombie(sim, enemy, allyDps * dt, { ignoreShield: false });
      } else {
        z.bitingTargetUid = null;
        z.walkPhase += dt * 5;
        z.x += Math.max(24, Math.abs(z.baseSpeed)) * dt;
        if (z.x > CANVAS_W + 30) {
          z.isDead = true;
          z.dyingTimer = 0.05;
        }
      }
      continue;
    }

    // Screaming Mandrake confusion reverse walk
    if ((z.confusedTimer ?? 0) > 0) {
      z.confusedTimer = Math.max(0, (z.confusedTimer ?? 0) - dt);
      z.bitingTargetUid = null;
      z.yOffset = 0;
      z.walkPhase += dt * 4;
      z.x = Math.min(CANVAS_W - 20, z.x + Math.max(18, Math.abs(z.baseSpeed)) * 0.85 * dt);
      continue;
    }

    // Trapped in Tangerine shell
    if (z.trappedShellHp > 0) {
      z.trappedShellHp -= 90 * dt;
      continue;
    }

    // Airborne Imp throw arc (interceptable mid-air by Blover / Glacier Shroom)
    if ((z.airborneTimer ?? 0) > 0) {
      const dur = z.airborneDuration || 0.95;
      z.airborneTimer = Math.max(0, (z.airborneTimer ?? 0) - dt);
      const t = 1 - z.airborneTimer / dur;
      z.x = (z.airborneStartX ?? z.x) + ((z.airborneTargetX ?? z.x) - (z.airborneStartX ?? z.x)) * t;
      z.yOffset = -Math.sin(t * Math.PI) * 110;
      if (z.airborneTimer <= 0) {
        z.yOffset = 0;
        spawnParticles(sim, z.x, simGridToPixel(sim, z.row, 0).y, '#a3e635', 6, 55);
      }
      continue;
    }

    // Gargantuar brief Imp-throw telegraph pause
    if (z.impThrowPauseTimer > 0) {
      z.impThrowPauseTimer = Math.max(0, z.impThrowPauseTimer - dt);
      z.bitingTargetUid = null;
      continue;
    }

    // Vaulting animation
    if (z.vaultingTimer > 0) {
      z.vaultingTimer = Math.max(0, z.vaultingTimer - dt);
      const t = 1 - z.vaultingTimer / 0.55;
      z.x = z.vaultStartX + (z.vaultTargetX - z.vaultStartX) * t;
      z.yOffset = -Math.sin(t * Math.PI) * 38;
      continue;
    }
    z.yOffset = 0;

    // Paraglider arrival
    if (z.paragliding) {
      const landCol = sim.activeWeather === 'wind_gust' ? 4 : 5;
      const landX = simGridToPixel(sim, z.row, z.id === 'garg_sky' ? 6 : landCol).x;
      z.x -= 36 * dt;
      if (z.x <= landX) z.paragliding = false;
      continue;
    }

    // Surveyor miner, Drill miner & Workshop underground digging to col 0..1, then surfacing rightwards
    if ((z.id === 'surveyor_miner' || z.id === 'drill_miner_zombie' || wsZ?.mobility === 'underground') && z.underground) {
      if (z.id === 'drill_miner_zombie') {
        const curCell = simPixelToGrid(sim, z.x, simGridToPixel(sim, z.row, 0).y);
        const gp = curCell ? sim.grid[z.row][curCell.col].inner : null;
        if (gp && resolvePlantDef(gp.id).isGround) {
          damagePlant(sim, z.row, curCell!.col, 9999);
        }
      }
      z.x -= z.baseSpeed * dt;
      const emergeX =
        z.id === 'drill_miner_zombie' || wsZ?.mobility === 'underground'
          ? simGridToPixel(sim, z.row, 1).x
          : GRID_ORIGIN_X + 35;
      if (z.x <= emergeX) {
        z.underground = false;
        if (z.x >= GRID_ORIGIN_X) {
          z.baseSpeed = -18; // walks rightwards from rear lawn
        }
      }
      continue;
    }

    // Falconer releases 2 Zombie Falcons on entry
    if (z.id === 'falconer_zombie' && !z.releasedSubUnits && z.x <= CANVAS_W - 60) {
      z.releasedSubUnits = true;
      spawnZombie(sim, 'zombie_falcon', Math.max(0, z.row - 1), z.x - 16);
      spawnZombie(sim, 'zombie_falcon', Math.min(rows - 1, z.row + 1), z.x - 16);
    }

    // Field Medic / Totem Shaman (+45 HP/s 3x3), Workshop heal_allies (+40 HP/s), & Armored Welder / Riveter Worker (+80 armor/s 3x3)
    if ((z.id === 'field_medic_zombie' || z.id === 'lost_totem_shaman') && z.silencedTimer <= 0) {
      for (const ally of sim.zombies) {
        if (!ally.isDead && Math.abs(ally.row - z.row) <= 1 && Math.abs(ally.x - z.x) <= 1.5 * CELL_W) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 45 * dt);
        }
      }
    }
    if (wsZ?.support === 'heal_allies' && z.silencedTimer <= 0) {
      for (const ally of sim.zombies) {
        if (!ally.isDead && Math.abs(ally.row - z.row) <= 1 && Math.abs(ally.x - z.x) <= 1.5 * CELL_W) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 40 * dt);
        }
      }
    }
    if ((z.id === 'armored_welder' || z.id === 'industrial_riveter_worker') && z.silencedTimer <= 0) {
      for (const ally of sim.zombies) {
        if (!ally.isDead && ally.maxArmorHp > 0 && Math.abs(ally.row - z.row) <= 1 && Math.abs(ally.x - z.x) <= 1.65 * CELL_W) {
          ally.armorHp = Math.min(ally.maxArmorHp, ally.armorHp + 80 * dt);
        }
      }
    }

    // Scanner Drone / Future Scanner Drone reveals hidden plants & disrupts nearby producers
    if ((z.id === 'scanner_drone_zombie' || z.id === 'future_scanner_drone_w') && z.silencedTimer <= 0) {
      for (let rr = Math.max(0, z.row - 1); rr <= Math.min(rows - 1, z.row + 1); rr++) {
        for (let cc = 0; cc < COLS; cc++) {
          const pl = sim.grid[rr][cc].inner;
          if (pl && Math.abs(simGridToPixel(sim, rr, cc).x - z.x) <= 1.8 * CELL_W) {
            pl.hidden = false;
            if (z.id === 'future_scanner_drone_w' && resolvePlantDef(pl.id).role.toLowerCase().includes('sol')) {
              pl.chillTimer = Math.max(pl.chillTimer, 1.0);
            }
          }
        }
      }
    }

    // Sun Hunter & Workshop steal_sun steals uncollected sun orbs within 1.2 tiles (+15% speed/damage per sun)
    if ((z.id === 'sun_hunter_zombie' || wsZ?.offense === 'steal_sun') && z.silencedTimer <= 0) {
      const zyPx = simGridToPixel(sim, z.row, 0).y;
      for (const orb of sim.suns) {
        if (!orb.collected && Math.hypot(orb.x - z.x, orb.y - zyPx) <= 1.2 * CELL_W) {
          orb.collected = true;
          z.stolenSunCount = (z.stolenSunCount ?? 0) + 1;
          addFloatingText(sim, z.x, zyPx - 26, '¡Sol Robado!', '#facc15', 1.0);
        }
      }
    }

    // Abyssal diver resurfacing near plant
    if (z.submerged) {
      const aheadPlant = findNearestPlantToX(sim, z.row, z.x, 102);
      if (aheadPlant || z.x <= simGridToPixel(sim, z.row, 6).x) {
        z.submerged = false;
      }
    }

    // Gargantuar Lantern reveals hidden plants
    if (z.id === 'garg_market') {
      for (let c = 0; c < COLS; c++) {
        const pl = sim.grid[z.row][c].inner;
        if (pl) pl.hidden = false;
      }
    }

    // Periodic special abilities
    if (z.silencedTimer <= 0) {
      z.abilityTimer -= dt;
      if (z.abilityTimer <= 0) {
        if (wsZ) {
          if (wsZ.offense === 'ranged_shot') {
            z.abilityTimer = 4.5;
            sim.projectiles.push(
              makeProj(sim, 'cyber_laser', z.row, z.x - 20, simGridToPixel(sim, z.row, 0).y - 12, -480, 0, Math.max(25, Math.round(z.eatDps * 0.45)), {
                fromZombie: true,
              }),
            );
          } else if (wsZ.offense === 'push_plant') {
            z.abilityTimer = 5.5;
            const nearPl = findNearestPlantToX(sim, z.row, z.x, 2.4 * CELL_W);
            if (nearPl && nearPl.col > 0 && !sim.grid[z.row][nearPl.col - 1].inner && !sim.grid[z.row][nearPl.col - 1].hasWater) {
              sim.grid[z.row][nearPl.col].inner = null;
              nearPl.col -= 1;
              sim.grid[z.row][nearPl.col].inner = nearPl;
            }
          } else if (wsZ.support === 'summon_basics') {
            z.abilityTimer = 7.5;
            if (sim.zombies.filter((o) => !o.isDead).length < 14) {
              spawnZombie(sim, 'basic', (z.row + 1) % rows, z.x - 20);
            }
          } else if (wsZ.support === 'haste_lane') {
            z.abilityTimer = 6.5;
            for (const ally of sim.zombies) {
              if (!ally.isDead && ally.row === z.row) {
                ally.slowAmount = -0.35;
                ally.slowTimer = 3.0;
              }
            }
          } else {
            z.abilityTimer = 99;
          }
        } else if (z.id === 'dj_mixer') {
          z.abilityTimer = 6.0;
          for (const ally of sim.zombies) {
            if (!ally.isDead && Math.abs(ally.row - z.row) <= 1) {
              ally.slowAmount = -0.4;
              ally.slowTimer = 3.5;
            }
          }
        } else if (z.id === 'wizard_zombie') {
          z.abilityTimer = 7.0;
          const victim = findNearestPlantToX(sim, z.row, z.x, 800);
          if (victim) victim.shepherdSheepTimer = 999;
        } else if (z.id === 'octo_zombie') {
          z.abilityTimer = 6.5;
          const victim = findNearestPlantToX(sim, z.row, z.x, 700);
          if (victim) victim.octoBindHp = 400;
        } else if (z.id === 'megaphone_zombie') {
          z.abilityTimer = 8.0;
          for (const ally of sim.zombies) {
            if (!ally.isDead && ally.row === z.row) {
              ally.slowTimer = 0;
              ally.slowAmount = 0;
              ally.freezeTimer = 0;
              ally.stunTimer = 0;
              ally.ccImmunityTimer = 2.5;
            }
          }
        } else if (z.id === 'photographer_zombie') {
          z.abilityTimer = 10.0;
          const mirageBlocks = sim.mirageWalls.some((m) => m.row === z.row && m.hp > 0);
          if (!mirageBlocks) {
            const victim = findNearestPlantToX(sim, z.row, z.x, 650);
            if (victim) victim.blindTimer = 3.0;
          }
        } else if (z.id === 'garg_west') {
          z.abilityTimer = 10.0;
          const targetCell = simPixelToGrid(sim, z.x - 2 * CELL_W, simGridToPixel(sim, z.row, 0).y);
          if (targetCell && getPlantAt(sim, targetCell.row, targetCell.col)) {
            damagePlant(sim, targetCell.row, targetCell.col, 250);
          }
        } else if (z.id === 'garg_future') {
          z.abilityTimer = 12.0;
          sim.projectiles.push(
            makeProj(sim, 'laser', z.row, z.x - 20, simGridToPixel(sim, z.row, 0).y - 12, -520, 0, 150, { fromZombie: true }),
          );
        } else if (z.id === 'garg_neon') {
          z.abilityTimer = 9.0;
          for (let c = 0; c < COLS; c++) {
            const pl = getPlantAt(sim, z.row, c);
            if (pl && Math.abs(simGridToPixel(sim, z.row, c).x - z.x) <= 2.1 * CELL_W) {
              pl.stunTimer = Math.max(pl.stunTimer, 1.0);
            }
          }
        } else if (z.id === 'garg_jurassic') {
          z.abilityTimer = 11.0;
          for (const ally of sim.zombies) {
            if (!ally.isDead && ally.row === z.row) {
              ally.slowAmount = -0.25;
              ally.slowTimer = 3.0;
            }
          }
        } else if (z.id === 'garg_steam') {
          z.abilityTimer = 9.0;
          for (let rr = Math.max(0, z.row - 1); rr <= Math.min(rows - 1, z.row + 1); rr++) {
            for (let c = 0; c < COLS; c++) {
              const pl = getPlantAt(sim, rr, c);
              if (pl && Math.abs(simGridToPixel(sim, rr, c).x - z.x) <= 1.5 * CELL_W) {
                pl.chillTimer = 3.0;
              }
            }
          }
        } else if (z.id === 'garg_secret') {
          z.abilityTimer = 12.0;
          const ally = sim.zombies.find((a) => !a.isDead && a.uid !== z.uid && a.row !== z.row);
          if (ally) {
            const tmp = z.row;
            z.row = ally.row;
            ally.row = tmp;
          }
        } else if (z.id === 'garg_spring') {
          z.abilityTimer = 10.0;
          const pl = findNearestPlantToX(sim, z.row, z.x, 1.5 * CELL_W);
          if (pl) pl.stunTimer = Math.max(pl.stunTimer, 1.2);
        } else if (z.id === 'parrot_buccaneer') {
          z.abilityTimer = 14.0;
          for (let cc = 0; cc < COLS; cc++) {
            const victim = sim.grid[z.row][cc].inner;
            if (victim && victim.id !== 'infinut') {
              sim.grid[z.row][cc].inner = null;
              addFloatingText(sim, simGridToPixel(sim, z.row, cc).x, simGridToPixel(sim, z.row, cc).y - 20, '¡Loro!', '#f97316');
              break;
            }
          }
        } else if (z.id === 'pianist_zombie') {
          z.abilityTimer = 3.5;
          for (const ally of sim.zombies) {
            if (!ally.isDead && ally.uid !== z.uid && !ally.isGargantuar && Math.abs(ally.x - z.x) <= 180) {
              ally.row = ally.row === 0 ? 1 : ally.row === rows - 1 ? rows - 2 : ally.row + (Math.random() < 0.5 ? -1 : 1);
            }
          }
        } else if (z.id === 'knight_king_zombie') {
          z.abilityTimer = 10.0;
          const basicAlly = sim.zombies.find((a) => !a.isDead && a.id === 'basic' && a.armorHp === 0 && Math.abs(a.row - z.row) <= 1);
          if (basicAlly) {
            basicAlly.armorHp = 180;
            basicAlly.maxArmorHp = 180;
            basicAlly.armorType = 'helmet';
          }
        } else if (z.id === 'fisherman_zombie') {
          z.abilityTimer = 8.0;
          for (let cc = COLS - 2; cc >= 0; cc--) {
            const targetPl = sim.grid[z.row][cc].inner;
            if (targetPl && targetPl.id !== 'infinut' && targetPl.id !== 'iron_oak' && !sim.grid[z.row][cc + 1].inner && !sim.grid[z.row][cc + 1].hasWater) {
              sim.grid[z.row][cc].inner = null;
              targetPl.col = cc + 1;
              sim.grid[z.row][cc + 1].inner = targetPl;
              break;
            }
          }
        } else if (z.id === 'ice_hunter_zombie') {
          z.abilityTimer = 5.5;
          sim.projectiles.push(
            makeProj(sim, 'snowball', z.row, z.x - 18, simGridToPixel(sim, z.row, 0).y - 10, -400, 0, 25, { fromZombie: true, appliesFreeze: 2.5 }),
          );
        } else if (z.id === 'breakdancer_zombie') {
          z.abilityTimer = 6.0;
          for (const ally of sim.zombies) {
            if (!ally.isDead && ally.uid !== z.uid && ally.row === z.row && Math.abs(ally.x - z.x) <= 85) {
              ally.x = Math.max(GRID_ORIGIN_X + 20, ally.x - 75);
            }
          }
        } else if (z.id === 'dino_tamer_zombie') {
          z.abilityTimer = 7.5;
          for (const ally of sim.zombies) {
            if (!ally.isDead && Math.abs(ally.row - z.row) <= 1) {
              ally.slowAmount = -0.35;
              ally.slowTimer = 3.0;
            }
          }
        } else if (z.id === 'fire_breather_zombie') {
          z.abilityTimer = 4.5;
          const nearPl = findNearestPlantToX(sim, z.row, z.x, 1.55 * CELL_W);
          if (nearPl) damagePlant(sim, nearPl.row, nearPl.col, 60);
        } else if (z.id === 'stoker_zombie') {
          z.abilityTimer = 7.0;
          sim.fumeClouds.push({ kind: 'ink', x: z.x - 40, y: simGridToPixel(sim, z.row, 0).y, radius: 135, life: 4.0, maxLife: 4.0 });
        } else if (z.id === 'confetti_cannon_zombie') {
          z.abilityTimer = 6.5;
          sim.projectiles.push(
            makeProj(sim, 'confetti', z.row, z.x - 18, simGridToPixel(sim, z.row, 0).y - 12, -430, 0, 30, { fromZombie: true, appliesStun: 1.5 }),
          );
        } else if (z.id === 'juggler_zombie') {
          z.abilityTimer = 4.5;
          sim.projectiles.push(
            makeProj(sim, 'bowling_pin', z.row, z.x - 18, simGridToPixel(sim, z.row, 0).y - 14, -440, 0, 40, { fromZombie: true }),
          );
        } else if (z.id === 'royal_crossbowman') {
          z.abilityTimer = 4.5;
          sim.projectiles.push(
            makeProj(sim, 'crossbow_bolt', z.row, z.x - 20, simGridToPixel(sim, z.row, 0).y - 12, -500, 0, 35, { fromZombie: true }),
          );
        } else if (z.id === 'net_gladiator') {
          z.abilityTimer = 6.5;
          sim.projectiles.push(
            makeProj(sim, 'gladiator_net', z.row, z.x - 18, simGridToPixel(sim, z.row, 0).y - 12, -460, 0, 0, { fromZombie: true }),
          );
        } else if (z.id === 'seismic_sumo') {
          z.abilityTimer = 4.0;
          for (let rr = Math.max(0, z.row - 1); rr <= Math.min(rows - 1, z.row + 1); rr++) {
            for (let cc = 0; cc < COLS; cc++) {
              const pl = getPlantAt(sim, rr, cc);
              if (pl && Math.abs(simGridToPixel(sim, rr, cc).x - z.x) <= 1.6 * CELL_W) {
                pl.stunTimer = Math.max(pl.stunTimer, 1.5);
              }
            }
          }
          sim.fumeClouds.push({ kind: 'thyme', x: z.x, y: simGridToPixel(sim, z.row, 0).y, radius: 130, life: 0.3, maxLife: 0.3 });
        } else if (z.id === 'shaolin_monk_zombie' || z.id === 'kungfu_staff_monk') {
          z.abilityTimer = 5.0;
          z.staffSpinTimer = 2.2;
        } else if (z.id === 'firework_jester') {
          z.abilityTimer = 6.0;
          sim.projectiles.push(
            makeProj(sim, 'jester_rocket', z.row, z.x - 20, simGridToPixel(sim, z.row, 0).y - 14, -470, 0, 180, { fromZombie: true }),
          );
        } else if (z.id === 'cyber_titan_zombie' || z.id === 'future_mech_exosuit' || z.id === 'galactic_alien_invader') {
          z.abilityTimer = 6.5;
          sim.projectiles.push(
            makeProj(sim, 'cyber_laser', z.row, z.x - 24, simGridToPixel(sim, z.row, 0).y - 12, -520, 0, z.id === 'cyber_titan_zombie' ? 120 : 65, {
              fromZombie: true,
              piercing: z.id === 'cyber_titan_zombie',
              pierceLeft: 2,
              appliesStun: z.id === 'galactic_alien_invader' ? 1.4 : undefined,
              maxX: z.id === 'cyber_titan_zombie' ? undefined : Math.max(GRID_ORIGIN_X, z.x - 3 * CELL_W),
            }),
          );
          soundEngine.playZap();
        } else if (z.id === 'egypt_long_mummy' || z.id === 'dark_potion_alchemist' || z.id === 'halloween_pumpkin_warlock') {
          z.abilityTimer = 7.0;
          const victim = findNearestPlantToX(sim, z.row, z.x, 420);
          if (victim) {
            victim.stunTimer = Math.max(
              victim.stunTimer,
              z.id === 'halloween_pumpkin_warlock' ? 6.0 : z.id === 'dark_potion_alchemist' ? 5.0 : 4.0,
            );
          }
        } else if (z.id === 'west_lasso_cowboy') {
          z.abilityTimer = 7.5;
          for (let cc = COLS - 2; cc >= 0; cc--) {
            const targetPl = sim.grid[z.row][cc].inner;
            if (targetPl && targetPl.id !== 'infinut' && !sim.grid[z.row][cc + 1].inner && !sim.grid[z.row][cc + 1].hasWater) {
              sim.grid[z.row][cc].inner = null;
              targetPl.col = cc + 1;
              sim.grid[z.row][cc + 1].inner = targetPl;
              break;
            }
          }
        } else if (z.id === 'frost_mammoth_hunter' || z.id === 'holiday_snowman') {
          z.abilityTimer = 5.5;
          sim.projectiles.push(
            makeProj(sim, 'snowball', z.row, z.x - 18, simGridToPixel(sim, z.row, 0).y - 10, -400, 0, 25, {
              fromZombie: true,
              appliesFreeze: 2.0,
            }),
          );
        } else if (
          z.id === 'neon_dj_speaker' ||
          z.id === 'market_lion_guardian' ||
          z.id === 'moon_satellite_tech' ||
          z.id === 'playpark_watergun_kid' ||
          z.id === 'anniv_confetti_thrower' ||
          z.id === 'abyssal_lantern_fish' ||
          z.id === 'steam_coal_machinist'
        ) {
          z.abilityTimer = 6.0;
          for (let rr = Math.max(0, z.row - 1); rr <= Math.min(rows - 1, z.row + 1); rr++) {
            for (let cc = 0; cc < COLS; cc++) {
              const pl = getPlantAt(sim, rr, cc);
              if (pl && Math.abs(simGridToPixel(sim, rr, cc).x - z.x) <= 2.0 * CELL_W) {
                if (z.id === 'neon_dj_speaker' || z.id === 'market_lion_guardian') {
                  pl.stunTimer = Math.max(pl.stunTimer, 1.3);
                } else {
                  pl.chillTimer = Math.max(pl.chillTimer, 2.5);
                }
              }
            }
          }
        } else if (z.id === 'neon_breakdancer_crew' || z.id === 'circus_horn_clown' || z.id === 'beach_float_lifeguard') {
          z.abilityTimer = 5.5;
          for (const ally of sim.zombies) {
            if (!ally.isDead && ally.uid !== z.uid && ally.row === z.row && !ally.isZomboss && Math.abs(ally.x - z.x) <= 115) {
              ally.x = Math.max(GRID_ORIGIN_X + 24, ally.x - 65);
            }
          }
        } else if (z.id === 'industrial_whistle_foreman' || z.id === 'heian_taiko_monk') {
          z.abilityTimer = 6.5;
          for (const ally of sim.zombies) {
            if (!ally.isDead && ally.row === z.row) {
              ally.slowAmount = -0.35;
              ally.slowTimer = 3.0;
            }
          }
        } else if (z.id === 'fairy_dark_sprite') {
          z.abilityTimer = 6.5;
          const ally = sim.zombies.find((a) => !a.isDead && a.uid !== z.uid && a.shieldHp === 0 && Math.abs(a.x - z.x) <= 180);
          if (ally) {
            ally.shieldHp = 220;
            ally.maxShieldHp = Math.max(ally.maxShieldHp, 220);
          }
        } else if (z.id === 'secret_arcane_archivist') {
          z.abilityTimer = 7.0;
          const ally = sim.zombies
            .filter((a) => !a.isDead && a.uid !== z.uid && a.row === z.row && !a.isZomboss)
            .sort((a, b) => b.x - a.x)[0];
          if (ally) {
            ally.x = Math.max(GRID_ORIGIN_X + 30, ally.x - 2 * CELL_W);
          }
        } else if (z.id === 'kungfu_gong_master' || z.id === 'modernexp_drone_tech') {
          z.abilityTimer = 8.0;
          if (sim.zombies.filter((o) => !o.isDead).length < 12) {
            const altRow = (z.row + 1) % rows;
            spawnZombie(sim, z.id === 'modernexp_drone_tech' ? 'zombie_wasp' : 'basic', altRow, z.x - 20);
          }
        } else if (z.id === 'carnival_strongman' || z.id === 'medieval_royal_crossbow' || z.id === 'sky_airship_gunner') {
          z.abilityTimer = 5.0;
          sim.projectiles.push(
            makeProj(sim, 'crossbow_bolt', z.row, z.x - 20, simGridToPixel(sim, z.row, 0).y - 12, -470, 0, 50, { fromZombie: true }),
          );
        } else if (z.id === 'underwater_trident_triton' || z.id === 'circus_beast_tamer' || z.id === 'renaissance_halberd_guard') {
          z.abilityTimer = 4.0;
          const nearPl = findNearestPlantToX(sim, z.row, z.x, 2.2 * CELL_W);
          if (nearPl) damagePlant(sim, nearPl.row, nearPl.col, 85);
        } else if (z.id === 'abyssal_coral_leviathan') {
          z.abilityTimer = 6.5;
          const nearPl = findNearestPlantToX(sim, z.row, z.x, 2.2 * CELL_W);
          if (nearPl) {
            if (!resolvePlantDef(nearPl.id).isTall && nearPl.id !== 'infinut' && nearPl.id !== 'iron_oak' && nearPl.col > 0 && !sim.grid[z.row][nearPl.col - 1].inner && !sim.grid[z.row][nearPl.col - 1].hasWater) {
              sim.grid[z.row][nearPl.col].inner = null;
              nearPl.col -= 1;
              sim.grid[z.row][nearPl.col].inner = nearPl;
              addFloatingText(sim, simGridToPixel(sim, z.row, nearPl.col).x, simGridToPixel(sim, z.row, 0).y - 24, '¡Marejada!', '#38bdf8');
            } else {
              damagePlant(sim, nearPl.row, nearPl.col, 90);
            }
          }
        } else if (z.isZomboss) {
          // Phased Zombot Boss AI across all 38 worlds + Dr. Zomboss Mecha
          const hpRatio = z.hp / Math.max(1, z.maxHp);
          const phase: 1 | 2 | 3 = hpRatio <= 0.33 ? 3 : hpRatio <= 0.66 ? 2 : 1;
          z.bossPhase = phase;
          z.abilityTimer = phase === 3 ? 4.2 : phase === 2 ? 5.5 : 6.8;
          z.boxerHitCount += 1;
          const actionIdx = z.boxerHitCount % 3;
          const worldDef = WORLDS_BY_ID[sim.worldId];

          if (actionIdx === 1) {
            // Phase Summon: Era Troops from the world's own roster!
            const aliveCount = sim.zombies.filter((o) => !o.isDead && !o.isZomboss).length;
            if (aliveCount < 11) {
              const r1 = (z.row + 1) % rows;
              const r2 = (z.row + 4) % rows;
              const eraPool: EnemyId[] = worldDef
                ? [worldDef.worldSpecialId, ...worldDef.worldZombieIds]
                : ['buckethead', 'obsidian_knight'];
              const pick1 = eraPool[z.boxerHitCount % eraPool.length];
              const pick2 = eraPool[(z.boxerHitCount + 1) % eraPool.length];
              spawnZombie(sim, pick1, r1, z.x - 36);
              if (phase >= 2) {
                spawnZombie(sim, pick2, r2, z.x - 44);
              }
              if (phase === 3) {
                spawnZombie(sim, 'conehead', z.row, z.x - 30);
              }
              addFloatingText(sim, z.x, simGridToPixel(sim, z.row, 0).y - 54, `¡${resolveEnemyDef(z.id).name} invoca tropas!`, '#ef4444');
            }
          } else if (actionIdx === 2) {
            // Phase Barrage: Multi-lane Zombot projectiles
            const targetRows = phase === 3 ? [z.row, (z.row + 1) % rows, (z.row + 3) % rows] : [z.row, (z.row + 2) % rows];
            const isFrostBoss =
              z.id === 'zombot_frost' || z.id === 'zombot_snowspring' || z.id === 'zombot_holiday';
            const projKind = isFrostBoss ? 'snowball' : 'cyber_laser';
            for (const tr of targetRows) {
              sim.projectiles.push(
                makeProj(sim, projKind, tr, z.x - 30, simGridToPixel(sim, tr, 0).y - 12, -520, 0, phase === 3 ? 250 : 190, {
                  fromZombie: true,
                  piercing: !isFrostBoss,
                  pierceLeft: 2,
                  appliesFreeze: isFrostBoss ? 2.5 : undefined,
                }),
              );
            }
            soundEngine.playZap();
          } else {
            // Phase Maneuver: Shift lane & deploy themed hazard
            z.row = (z.row + 1 + Math.floor(Math.random() * 3)) % rows;
            const cHazard = Math.max(3, Math.min(COLS - 2, 4 + (z.boxerHitCount % 3)));
            if (!sim.grid[z.row][cHazard].hazard) {
              const hazardKind =
                z.id === 'zombot_egypt' || z.id === 'zombot_dark' || z.id === 'zombot_halloween'
                  ? 'tomb_obstacle'
                  : z.id === 'zombot_frost' || z.id === 'zombot_snowspring'
                  ? 'ice_trail'
                  : z.id === 'zombot_secret' || z.id === 'zombot_pu41' || z.id === 'zombot_pu42'
                  ? 'crystal_obstacle'
                  : 'ember_patch';
              sim.grid[z.row][cHazard].hazard = {
                kind: hazardKind,
                hp: hazardKind === 'tomb_obstacle' || hazardKind === 'crystal_obstacle' ? 420 : 999,
                maxHp: 420,
                timer: hazardKind === 'tomb_obstacle' || hazardKind === 'crystal_obstacle' ? 0 : 8.0,
              };
            }
          }
        } else {
          z.abilityTimer = 99;
        }
      }
    }

    // Portal Bearer spawns 2 basics upon reaching col 6
    if (z.id === 'portal_bearer_zombie' && !z.releasedSubUnits && z.x <= simGridToPixel(sim, z.row, 5).x && z.silencedTimer <= 0) {
      z.releasedSubUnits = true;
      spawnZombie(sim, 'basic', z.row, z.x - 24);
      spawnZombie(sim, 'basic', z.row, z.x + 24);
    }

    // Blizzard Zombie continuous cold aura
    if (z.id === 'blizzard_zombie' && z.silencedTimer <= 0) {
      for (let rr = Math.max(0, z.row - 1); rr <= Math.min(rows - 1, z.row + 1); rr++) {
        for (let cc = 0; cc < COLS; cc++) {
          const pl = getPlantAt(sim, rr, cc);
          if (
            pl &&
            pl.id !== 'snapdragon' &&
            pl.id !== 'torchwood' &&
            pl.id !== 'lava_lichen' &&
            pl.id !== 'flamethrower_chili' &&
            pl.id !== 'ember_poppy' &&
            pl.id !== 'twin_chili_shooter' &&
            Math.abs(simGridToPixel(sim, rr, cc).x - z.x) <= 1.4 * CELL_W
          ) {
            pl.chillTimer = Math.max(pl.chillTimer, 0.5);
          }
        }
      }
    }

    const sapSlow = (z.sapTimer ?? 0) > 0 ? ((z.sapStacks ?? 1) >= 2 ? 0.55 : 0.35) : 0;
    const inkSlow = (z.inkedTimer ?? 0) > 0 ? 0.2 : 0;
    const mistSlow = (z.mistSlowTimer ?? 0) > 0 ? 0.5 : 0;
    const attackSlow = Math.min(0.65, sapSlow + inkSlow + mistSlow);
    const atkRate = Math.max(0.35, 1 - attackSlow);

    // Gargantuar post-smash recovery cooldown before moving or starting next windup
    if (z.isGargantuar && z.smashCooldownTimer > 0) {
      z.smashCooldownTimer = Math.max(0, z.smashCooldownTimer - dt * atkRate);
      z.bitingTargetUid = null;
      continue;
    }

    const gargRangePx = z.id === 'garg_modern_exp' ? 132 : 68;
    const performGargantuarImpact = (onImpact: () => void): void => {
      z.bitingTargetUid = null;
      if (z.smashWindupTimer <= 0) {
        z.smashWindupTimer = 1.35;
        return;
      }
      z.smashWindupTimer = Math.max(0, z.smashWindupTimer - dt * atkRate);
      if (z.smashWindupTimer > 0) {
        return;
      }
      z.smashCooldownTimer = 1.4;
      if ((z.tearBlindTimer ?? 0) > 0 && Math.random() < 0.5) {
        addFloatingText(sim, z.x, simGridToPixel(sim, z.row, 0).y - 36, '¡Fallo!', '#e2e8f0');
        return;
      }
      sim.cameraShakeTimer = 0.22;
      sim.cameraShakeIntensity = 6;
      const zyImpact = simGridToPixel(sim, z.row, 0).y;
      spawnParticles(sim, z.x - 36, zyImpact + 8, '#d6d3d1', 12, 130);
      spawnParticles(sim, z.x - 36, zyImpact + 8, '#78716c', 8, 95);
      soundEngine.playSmash();
      onImpact();
    };

    // Check Infinut Column Shield blocking
    const blockingShield = sim.infinutShields.find(
      (s) => s.hp > 0 && Math.abs(simGridToPixel(sim, z.row, s.col).x - z.x) <= (z.isGargantuar ? gargRangePx : 28),
    );
    if (blockingShield) {
      if (z.isGargantuar) {
        performGargantuarImpact(() => {
          blockingShield.hp -= z.smashDamage || 1800;
          blockingShield.hitFlashTimer = 0.14;
        });
      } else if (z.id === 'boxer_zombie') {
        z.boxerPunchTimer -= dt * atkRate;
        if (z.boxerPunchTimer <= 0) {
          z.boxerPunchTimer = 1.05;
          z.boxerHitCount += 1;
          blockingShield.hp -= z.boxerHitCount % 3 === 0 ? 210 : 140;
          soundEngine.playHit();
        }
        blockingShield.hitFlashTimer = 0.1;
      } else {
        blockingShield.hp -= Math.max(80, z.eatDps) * atkRate * dt;
        blockingShield.hitFlashTimer = 0.1;
      }
      continue;
    }

    // Check Mirage Wall blocking
    const mirage = sim.mirageWalls.find(
      (m) => m.row === z.row && m.hp > 0 && Math.abs(simGridToPixel(sim, m.row, m.col).x - z.x) <= (z.isGargantuar ? gargRangePx : 28),
    );
    if (mirage) {
      if (z.isGargantuar) {
        performGargantuarImpact(() => {
          mirage.hp -= z.smashDamage || 1800;
        });
      } else if (z.id === 'boxer_zombie') {
        z.boxerPunchTimer -= dt * atkRate;
        if (z.boxerPunchTimer <= 0) {
          z.boxerPunchTimer = 1.05;
          z.boxerHitCount += 1;
          mirage.hp -= z.boxerHitCount % 3 === 0 ? 210 : 140;
          soundEngine.playHit();
        }
      } else {
        mirage.hp -= z.eatDps * atkRate * dt;
      }
      continue;
    }

    // Check Holly Berry mini-wall hazard blocking
    const zCell = simPixelToGrid(sim, z.x, simGridToPixel(sim, z.row, 0).y);
    const hollyWallHazard = zCell ? sim.grid[z.row][zCell.col].hazard : null;
    if (hollyWallHazard && hollyWallHazard.kind === 'holly_berry_wall' && !isAirborneZombie(z)) {
      if (z.isGargantuar) {
        performGargantuarImpact(() => {
          hollyWallHazard.hp = 0;
        });
      } else if (z.id === 'boxer_zombie') {
        z.boxerPunchTimer -= dt * atkRate;
        if (z.boxerPunchTimer <= 0) {
          z.boxerPunchTimer = 1.05;
          z.boxerHitCount += 1;
          hollyWallHazard.hp -= z.boxerHitCount % 3 === 0 ? 210 : 140;
          soundEngine.playHit();
        }
      } else {
        hollyWallHazard.hp -= Math.max(60, z.eatDps) * atkRate * dt;
        if (z.eatDps > 0) damageZombie(sim, z, 20 * dt, { ignoreArmor: true });
      }
      continue;
    }

    // Check Plant blocking at current cell (or <= 68px [132px garg_modern_exp] ahead for Gargantuars)
    let blockingPlant = zCell ? getPlantAt(sim, z.row, zCell.col) : null;
    if (z.isGargantuar && !blockingPlant) {
      let bestDist = Infinity;
      for (let cc = COLS - 1; cc >= 0; cc--) {
        const cand = getPlantAt(sim, z.row, cc);
        if (!cand || cand.id === 'ghost_pepper' || cand.hidden || cand.rushing || cand.foldedTimer > 0) continue;
        const candX = simGridToPixel(sim, cand.row, cand.col).x;
        const dist = z.x - candX;
        if (dist >= -18 && dist <= gargRangePx && dist < bestDist) {
          bestDist = dist;
          blockingPlant = cand;
        }
      }
    }
    let ghostLit = false;
    if (blockingPlant && z.id === 'ghost_lantern_zombie') {
      for (let rr = Math.max(0, z.row - 1); rr <= Math.min(rows - 1, z.row + 1); rr++) {
        for (let cc = Math.max(0, blockingPlant.col - 1); cc <= Math.min(COLS - 1, blockingPlant.col + 1); cc++) {
          const lid = sim.grid[rr][cc].inner?.id;
          if (lid === 'lantern_berry' || lid === 'luminous_mycelium') ghostLit = true;
        }
      }
    }
    const blockingPx = blockingPlant ? simGridToPixel(sim, blockingPlant.row, blockingPlant.col) : null;
    const blockingDef = blockingPlant ? resolvePlantDef(blockingPlant.id) : null;
    const isCelerystalkerFrontZone =
      blockingPlant && blockingPx
        ? blockingPlant.id !== 'celerystalker' ||
          (!blockingPlant.hidden && z.x >= blockingPx.x - 15 && z.x <= blockingPx.x + 48)
        : true;
    const canInteractPlant =
      blockingPlant &&
      blockingDef &&
      blockingPlant.id !== 'ghost_pepper' &&
      !blockingPlant.hidden &&
      !blockingPlant.rushing &&
      !(blockingPlant.id === 'spiky_pinecone' && blockingPlant.rolling) &&
      isCelerystalkerFrontZone &&
      blockingPlant.foldedTimer <= 0 &&
      !(z.id === 'termite_zombie' && blockingDef.isGround) &&
      !(
        (z.id === 'zombie_wasp' ||
          z.id === 'jet_aviator_zombie' ||
          z.id === 'zombie_falcon' ||
          z.id === 'scanner_drone_zombie' ||
          z.flyingHeight) &&
        !blockingDef.isTall
      ) &&
      !(z.id === 'ghost_lantern_zombie' && !ghostLit) &&
      !(
        blockingDef.isGround &&
        blockingPlant.id !== 'celerystalker' &&
        !z.isGargantuar &&
        z.id !== 'zomboni' &&
        z.id !== 'roller_zombie' &&
        z.id !== 'pianist_zombie' &&
        z.id !== 'holiday_festive_sleigh' &&
        z.id !== 'snowspring_winter_gardener' &&
        !(z.id === 'pirate_barrel_zombie' && z.armorHp > 0)
      );

    // Engineer Zombie & Bridge Engineer build bridge over water/craters
    if (
      (z.id === 'engineer_zombie' || z.id === 'bridge_engineer') &&
      zCell &&
      (sim.grid[z.row][zCell.col].hasWater || sim.grid[z.row][zCell.col].hazard?.kind === 'crater') &&
      sim.grid[z.row][zCell.col].hazard?.kind !== 'bridge'
    ) {
      sim.grid[z.row][zCell.col].hazard = { kind: 'bridge', hp: 999, maxHp: 999, timer: 999 };
    }

    if (canInteractPlant && blockingPlant && blockingDef) {
      // Workshop instant_crush offense
      if (wsZ?.offense === 'instant_crush') {
        damagePlant(sim, z.row, blockingPlant.col, 9999);
        continue;
      }
      // Parkour Wall Runner shifts lane when hitting tall wall
      if (z.id === 'parkour_wall_runner' && blockingDef.isTall) {
        z.row = z.row === 0 ? 1 : z.row === rows - 1 ? rows - 2 : z.row + (Math.random() < 0.5 ? -1 : 1);
        continue;
      }
      // Snowspring Winter Gardener digs up ground traps instantly
      if (z.id === 'snowspring_winter_gardener' && blockingDef.isGround) {
        damagePlant(sim, z.row, blockingPlant.col, 9999);
        continue;
      }
      // Pole Vaulter / Urban Vaulter / New Jumpers
      if (z.hasPole || (z.jumpsLeft ?? 0) > 0) {
        if (z.hasPole) {
          z.hasPole = false;
          z.baseSpeed = 22;
        } else {
          z.jumpsLeft = Math.max(0, (z.jumpsLeft ?? 1) - 1);
        }
        if (!blockingDef.isTall) {
          z.vaultingTimer = 0.55;
          z.vaultStartX = z.x;
          z.vaultTargetX =
            z.x - (z.id === 'zero_g_zombie' || z.id === 'moon_gravity_astronaut' ? 165 : 105);
          continue;
        }
      }

      // All-Star Zombie / Scooter / Rocket / Skater charges
      if (z.id === 'all_star_zombie' && z.allStarCharged) {
        z.allStarCharged = false;
        z.baseSpeed = 22;
        damagePlant(sim, z.row, blockingPlant.col, 1800);
        continue;
      }
      if ((z.id === 'modernexp_scooter_courier' || z.id === 'spring_rocket_pyro') && z.allStarCharged) {
        z.allStarCharged = false;
        z.baseSpeed = 22;
        damagePlant(sim, z.row, blockingPlant.col, 240);
        spawnParticles(sim, z.x, simGridToPixel(sim, z.row, 0).y, '#f97316', 10, 95);
        continue;
      }
      if (z.id === 'torpedo_diver' && !z.releasedSubUnits) {
        z.releasedSubUnits = true;
        z.baseSpeed = 22;
        damagePlant(sim, z.row, blockingPlant.col, 220);
        continue;
      }
      if ((z.id === 'skater_zombie' || z.id === 'neon_retro_skater') && z.allStarCharged) {
        z.allStarCharged = false;
        z.baseSpeed = 22;
      }

      // Pirate Barrel Zombie crushes ground plants with barrel, popped by spikeweed/spikerock
      if (z.id === 'pirate_barrel_zombie' && z.armorHp > 0 && blockingDef.isGround) {
        if (blockingPlant.id === 'spikeweed' || blockingPlant.id === 'spikerock') {
          damageZombie(sim, z, 450, { ignoreShield: true });
        }
        damagePlant(sim, z.row, blockingPlant.col, 9999);
        continue;
      }

      // Torch Explorer instant burn unless extinguished
      if (z.id === 'torch_explorer' && !z.releasedSubUnits && z.slowTimer <= 0 && z.soakedTimer <= 0) {
        damagePlant(sim, z.row, blockingPlant.col, 9999);
        continue;
      }

      // Express Courier explosive delivery on first bite
      if (z.id === 'express_courier_zombie' && !z.releasedSubUnits) {
        z.releasedSubUnits = true;
        damagePlant(sim, z.row, blockingPlant.col, 250);
        continue;
      }

      // Excavator Zombie tosses non-tall plant 2 cols back
      if (z.id === 'excavator_zombie' && !blockingDef.isTall) {
        const destCol = blockingPlant.col - 2;
        if (destCol >= 0 && !sim.grid[blockingPlant.row][destCol].inner) {
          sim.grid[blockingPlant.row][blockingPlant.col].inner = null;
          blockingPlant.col = destCol;
          sim.grid[blockingPlant.row][destCol].inner = blockingPlant;
        } else {
          damagePlant(sim, z.row, blockingPlant.col, 9999);
        }
        continue;
      }

      // Zomboni / Pianist / Festive Sleigh crush
      if (z.id === 'zomboni' || z.id === 'pianist_zombie' || z.id === 'holiday_festive_sleigh') {
        if (blockingPlant.id === 'spikeweed') {
          damageZombie(sim, z, 99999, { ignoreArmor: true });
          damagePlant(sim, z.row, blockingPlant.col, 99999);
        } else if (blockingPlant.id === 'spikerock') {
          damageZombie(sim, z, 99999, { ignoreArmor: true });
          blockingPlant.spikerockHits = Math.max(0, (blockingPlant.spikerockHits ?? 3) - 1);
          if (blockingPlant.spikerockHits <= 0) {
            damagePlant(sim, z.row, blockingPlant.col, 99999);
          }
        } else if (z.id === 'holiday_festive_sleigh' && blockingDef.isTall) {
          // Festive sleigh stops on tall walls and loses vehicle
          damagePlant(sim, z.row, blockingPlant.col, 300);
          z.baseSpeed = 20;
        } else {
          damagePlant(sim, z.row, blockingPlant.col, 99999);
        }
        continue;
      }

      // Roller zombie bounces back off tall walls taking 200 dmg, or popped by Spikeweed/Spikerock
      if (z.id === 'roller_zombie') {
        if (blockingPlant.id === 'spikeweed' || blockingPlant.id === 'spikerock') {
          damageZombie(sim, z, 99999, { ignoreArmor: true });
          if (blockingPlant.id === 'spikeweed') damagePlant(sim, z.row, blockingPlant.col, 99999);
          else {
            blockingPlant.spikerockHits = Math.max(0, (blockingPlant.spikerockHits ?? 3) - 1);
            if (blockingPlant.spikerockHits <= 0) damagePlant(sim, z.row, blockingPlant.col, 99999);
          }
          continue;
        }
        if (blockingDef.isTall) {
          z.x = Math.min(CANVAS_W - 20, z.x + 153);
          damageZombie(sim, z, 200, { ignoreShield: true });
          continue;
        }
      }

      // Chard Guard 3-leaf knockback (3 tiles back)
      if (blockingPlant.id === 'chard_guard' && blockingPlant.charges > 0 && !blockingPlant.stunTimer) {
        blockingPlant.charges -= 1;
        blockingPlant.attackAnimTimer = 0.3;
        if (z.id !== 'abyssal_pressure_diver') {
          z.x = Math.min(CANVAS_W - 20, z.x + 3 * CELL_W);
        }
        z.stunTimer = Math.max(z.stunTimer, 0.6);
        addFloatingText(sim, blockingPx ? blockingPx.x : z.x, simGridToPixel(sim, z.row, 0).y - 26, '¡Acelga!', '#4ade80');
        continue;
      }

      // Guacodile rush trigger on contact/bite
      if (blockingPlant.id === 'guacodile' && !blockingPlant.rushing) {
        blockingPlant.rushing = true;
        blockingPlant.rushX = blockingPx ? blockingPx.x : z.x;
        blockingPlant.rushedHitUids = [z.uid];
        damageZombie(sim, z, 300, { ignoreShield: true });
        addFloatingText(sim, z.x, simGridToPixel(sim, z.row, 0).y - 26, '¡CHOMP!', '#84cc16');
        continue;
      }

      // Sun Bean biter infection
      if (blockingPlant.id === 'sun_bean') {
        z.sunInfected = true;
        if (blockingPlant.plantFoodTimer > 0) {
          z.sunSuperInfected = true;
        }
        sim.grid[blockingPlant.row][blockingPlant.col].inner = null;
        addFloatingText(sim, z.x, simGridToPixel(sim, z.row, 0).y - 28, '¡Frijol Solar!', '#fde047');
        continue;
      }

      // Hypno Shroom contact conversion (PF transforms biter into hypnotized Gargantuar!)
      if (blockingPlant.id === 'hypno_shroom') {
        sim.grid[blockingPlant.row][blockingPlant.col].inner = null;
        if (blockingPlant.plantFoodTimer > 0) {
          if (z.isGargantuar) {
            z.hypnotized = true;
            z.hp = z.maxHp;
          } else {
            const gAlly = spawnZombie(sim, 'garg_modern', z.row, z.x);
            gAlly.hypnotized = true;
            z.isDead = true;
            z.dyingTimer = 0.01;
          }
          addFloatingText(sim, z.x, simGridToPixel(sim, z.row, 0).y - 30, '¡Zombistein Aliado!', '#f472b6');
        } else {
          z.hypnotized = true;
          z.hp = z.maxHp;
          z.sleepTimer = 0;
          z.freezeTimer = 0;
          z.confusedTimer = 0;
          addFloatingText(sim, z.x, simGridToPixel(sim, z.row, 0).y - 28, '¡Hipnoseta!', '#f472b6');
        }
        soundEngine.playWarp();
        continue;
      }

      // Shadow Peashooter powered 1-time ambush swallow
      if (blockingPlant.id === 'shadow_peashooter' && blockingPlant.shadowPowered && !blockingPlant.swallowUsed) {
        blockingPlant.swallowUsed = true;
        blockingPlant.attackAnimTimer = 0.4;
        if (!z.isGargantuar) {
          damageZombie(sim, z, 99999, { ignoreArmor: true, ignoreShield: true });
        } else {
          damageZombie(sim, z, 1200, { ignoreArmor: true, ignoreShield: true });
        }
        addFloatingText(sim, z.x, simGridToPixel(sim, z.row, 0).y - 26, '¡Emboscada Sombría!', '#c084fc');
        continue;
      }

      const stolenMult = 1 + (z.stolenSunCount ?? 0) * 0.15;
      const shrunkDmgMult = (z.shrunk ? 0.5 : 1.0) * stolenMult;

      // PEN-KA contact thorns (28 DPS to any zombie attacking/touching its 3 rows)
      if (blockingPlant.id === 'pen_ka') {
        damageZombie(sim, z, 28 * dt, { ignoreArmor: true });
      }

      // Boxer Zombie: punches instead of biting (1.05s interval, 140 / 210 3rd-hit uppercut)
      if (z.id === 'boxer_zombie') {
        z.boxerPunchTimer -= dt * atkRate;
        if (z.boxerPunchTimer <= 0) {
          z.boxerPunchTimer = 1.05;
          if ((z.tearBlindTimer ?? 0) > 0 && Math.random() < 0.5) {
            addFloatingText(sim, z.x, simGridToPixel(sim, z.row, 0).y - 26, '¡Fallo!', '#e2e8f0');
          } else {
            z.boxerHitCount += 1;
            const isUppercut = z.boxerHitCount % 3 === 0;
            damagePlant(sim, z.row, blockingPlant.col, (isUppercut ? 210 : 140) * shrunkDmgMult, {
              ignorePassiveMitigation: isUppercut,
            });
            soundEngine.playHit();
          }
        }
        continue;
      }

      // Gargantuar SMASH_ATTACK (NEVER bites; 1.35s windup -> 1800 instant dmg -> 1.4s cooldown)
      if (z.isGargantuar) {
        performGargantuarImpact(() => {
          if (blockingPlant.id === 'spikerock' || blockingPlant.id === 'iron_oak') {
            const defaultCharges = blockingPlant.id === 'iron_oak' ? 7 : 3;
            blockingPlant.spikerockHits = Math.max(0, (blockingPlant.spikerockHits ?? defaultCharges) - 1);
            blockingPlant.hitFlashTimer = 0.14;
            if (blockingPlant.id === 'iron_oak') {
              blockingPlant.hp = Math.round((blockingPlant.spikerockHits / 7) * blockingPlant.maxHp);
            }
            if (blockingPlant.spikerockHits <= 0) {
              damagePlant(sim, z.row, blockingPlant.col, 99999, { isGargSmash: true });
            }
          } else {
            const rawSmash = (z.smashDamage || 1800) * shrunkDmgMult;
            damagePlant(sim, z.row, blockingPlant.col, rawSmash, { isGargSmash: true });
          }
          if (z.id === 'garg_dark' && blockingPlant.col - 1 >= 0) {
            damagePlant(sim, z.row, blockingPlant.col - 1, (z.smashDamage || 1800) * 0.5 * shrunkDmgMult, { isGargSmash: true });
          }
          if (z.id === 'garg_frost') {
            blockingPlant.chillTimer = 1.5;
          }
          if (z.id === 'garg_halloween' && blockingPlant.id !== 'pumpkin') {
            z.hp = Math.min(z.maxHp, z.hp + 100);
          }
        });
        continue;
      }

      // Spring Onion knockback on bite
      if (blockingPlant.id === 'spring_onion' && (blockingPlant.springBounces ?? 0) > 0) {
        blockingPlant.springBounces = (blockingPlant.springBounces ?? 1) - 1;
        if (z.id !== 'abyssal_pressure_diver') {
          z.x = Math.min(CANVAS_W - 20, z.x + 2 * CELL_W);
        }
        damageZombie(sim, z, 25);
        continue;
      }

      // Normal biting zombie
      z.bitingTargetUid = blockingPlant.uid;
      z.biteAnimPhase += dt * 10;
      const blindMult = (z.tearBlindTimer ?? 0) > 0 ? 0.5 : 1.0;
      const isHeavyMelee =
        (z.id === 'dark_axe_executioner' || z.id === 'heian_armored_samurai' || z.id === 'medieval_black_knight') &&
        !blockingDef.isTall;
      const dmg =
        ((z.id === 'termite_zombie' && blockingDef.isTall
          ? 160
          : isHeavyMelee
          ? z.eatDps * 1.65
          : z.eatDps) +
          (z.id === 'desert_armored_scorpion' ? 35 : 0)) *
        shrunkDmgMult *
        blindMult *
        atkRate;
      damagePlant(sim, z.row, blockingPlant.col, dmg * dt);
      soundEngine.playChomp();

      if (z.id === 'electric_jelly_zombie' && Math.random() < dt * 0.6) {
        blockingPlant.stunTimer = Math.max(blockingPlant.stunTimer, 1.0);
      }
      if (z.id === 'frost_prehistoric_yeti') {
        blockingPlant.chillTimer = Math.max(blockingPlant.chillTimer, 1.8);
      }
      if (z.id === 'vampire_count_zombie') {
        z.hp = Math.min(z.maxHp, z.hp + 50 * dt);
      }

      // Pulse Lotus contact repel fallback
      if (blockingPlant.id === 'pulse_lotus' && blockingPlant.attackTimer <= 0) {
        blockingPlant.attackTimer = 4.0;
        blockingPlant.attackAnimTimer = 0.3;
        damageZombie(sim, z, 35);
        if (z.id !== 'abyssal_pressure_diver') {
          z.x = Math.min(CANVAS_W - 20, z.x + 1.5 * CELL_W);
        }
        if (z.ccImmunityTimer <= 0) {
          z.slowAmount = Math.max(z.slowAmount, 0.2);
          z.slowTimer = Math.max(z.slowTimer, 2.5);
        }
        soundEngine.playLotusPush();
        continue;
      }

      // Contact bite thorns & toxic goo (only to biting zombies with eatDps > 0 -> Boxer immune!)
      if (z.eatDps > 0) {
        if (blockingPlant.id === 'tangerine') {
          damageZombie(sim, z, 22 * dt, { ignoreArmor: true });
        } else if (blockingPlant.id === 'thorn_brier') {
          damageZombie(sim, z, (blockingPlant.plantFoodTimer > 0 ? 70 : 30) * dt, { ignoreArmor: true });
        } else if (blockingPlant.id === 'ink_blackberry') {
          damageZombie(sim, z, 18 * dt, { ignoreArmor: true });
        } else if (blockingPlant.id === 'artichoke_guard') {
          damageZombie(sim, z, 25 * dt, { ignoreArmor: true });
        } else if (blockingPlant.id === 'prickly_pear_nopal') {
          damageZombie(sim, z, 30 * dt, { ignoreArmor: true });
        } else if (blockingPlant.id === 'holly_barrier') {
          damageZombie(sim, z, 20 * dt, { ignoreArmor: true });
        } else if (blockingPlant.id === 'goo_nut') {
          z.poisonStacks = Math.max(z.poisonStacks, 2);
          z.poisonTimer = Math.max(z.poisonTimer, 5.0);
          if (z.ccImmunityTimer <= 0) {
            z.slowAmount = Math.max(z.slowAmount, 0.35);
            z.slowTimer = Math.max(z.slowTimer, 3.0);
          }
        }
      }
      continue;
    }

    // Move forward (cancel windup if target disappeared)
    if (z.isGargantuar && z.smashWindupTimer > 0) {
      z.smashWindupTimer = 0;
    }
    z.bitingTargetUid = null;
    z.walkPhase += dt * 5;
    const effectiveMoveSlow =
      z.slowAmount < 0
        ? z.slowAmount + sapSlow + inkSlow + mistSlow
        : Math.min(0.75, Math.max(z.slowAmount, sapSlow, mistSlow) + inkSlow);
    let speed = z.baseSpeed * (1 - effectiveMoveSlow) * (1 + (z.stolenSunCount ?? 0) * 0.15) * (sim.zombieSpeedMult ?? 1);
    if (z.id === 'modern_traffic_worker') {
      const greenLight = Math.floor(sim.battleTime / 4) % 2 === 1;
      speed = greenLight ? 36 : 12;
    }
    if (z.id === 'garg_desert' && sim.activeWeather === 'sandstorm') speed = 21;
    if (z.id === 'garg_beach' && zCell && sim.grid[z.row][zCell.col].hasWater) speed = 18;
    if (z.id === 'dj_mixer' && z.x <= simGridToPixel(sim, z.row, 5).x) speed = 0;
    if (z.id === 'wizard_zombie' && z.x <= simGridToPixel(sim, z.row, 6).x) speed = 0;
    if (z.id === 'fisherman_zombie' && z.x <= simGridToPixel(sim, z.row, 6).x) speed = 0;
    if ((z.id === 'royal_crossbowman' || z.id === 'medieval_royal_crossbow') && z.x <= simGridToPixel(sim, z.row, 7).x) speed = 0;
    if (z.id === 'firework_jester' && z.x <= simGridToPixel(sim, z.row, 7).x) speed = 0;
    if (z.isZomboss && z.x <= simGridToPixel(sim, z.row, 7).x) speed = 0;
    if (
      sim.zombies.some(
        (a) =>
          !a.isDead &&
          (a.id === 'abyssal_angler_zombie' || a.id === 'market_lantern_bearer' || a.id === 'pirate_corsair_helmsman' || a.id === 'pu41_dimensional_colossus') &&
          a.uid !== z.uid &&
          a.row === z.row &&
          Math.abs(a.x - z.x) <= 180,
      )
    ) {
      speed *= 1.3;
    }

    z.x -= speed * dt;

    // Trigger Lawnmower (idle <= x + 35) or House Entry / GameOver (only when mower is used)
    const rowMower = sim.lawnmowers[z.row];
    const mowerState = rowMower ? (rowMower.state ?? (rowMower.used ? 'used' : rowMower.active ? 'active' : 'idle')) : 'used';
    if (rowMower && mowerState === 'idle' && z.x <= rowMower.x + 35) {
      setMowerState(rowMower, 'active');
      soundEngine.playExplosion();
    } else if (z.x <= GAMEOVER_X && mowerState !== 'idle' && mowerState !== 'active') {
      if (sim.mode === 'sandbox') {
        z.isDead = true;
        z.dyingTimer = 0.08;
      } else {
        sim.phase = 'gameover';
        soundEngine.playDefeat();
        return;
      }
    } else if ((mowerState === 'idle' || mowerState === 'active') && z.x < MOWER_X - 70) {
      // Keep ultra-fast zombies inside the mower's swept elimination zone
      z.x = MOWER_X - 70;
    } else if (z.baseSpeed < 0 && z.x > CANVAS_W + 30) {
      // Surveyor miner walked off right
      z.isDead = true;
      z.dyingTimer = 0.1;
    }
  }
}
