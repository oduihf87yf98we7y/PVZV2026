import { PLANTS_DB, PLANT_ORDER } from './plantsData';
import type { EnemyId, PlantDef, PlantId, ZombieDef } from './types';
import { WORLDS_BY_ID, WORLDS_DB } from './worldsData';
import { ALL_ENEMIES_DB, SELECTABLE_ENEMY_ORDER } from './zombiesData';

export const WORKSHOP_STORAGE_KEY = 'workshop_v1';
const WORKSHOP_IDB_NAME = 'pvz_v2026_workshop_db';
const WORKSHOP_IDB_STORE = 'sprites';

export type WorkshopPlantType =
  | 'ground'
  | 'aquatic'
  | 'outer'
  | 'instant'
  | 'wall'
  | 'producer'
  | 'attacker';

export type WorkshopAttackPattern =
  | 'none'
  | 'straight'
  | 'lobbed'
  | 'melee'
  | 'piercing'
  | 'area_3x3'
  | 'all_dirs'
  | 'boomerang';

export type WorkshopProjectileKind =
  | 'pea'
  | 'fire_pea'
  | 'snow_pea'
  | 'spore'
  | 'laser'
  | 'star'
  | 'melon'
  | 'boomerang';

export type WorkshopPassiveFx = 'none' | 'glow' | 'fire' | 'ice' | 'poison' | 'electric';
export type WorkshopPlantFoodFx = 'giant_burst' | 'lane_screen_blast' | 'invincible_shield' | 'sun_rain';

export interface CustomWorkshopPlant {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  spriteSource: 'existing' | 'custom_png';
  baseSpriteId: PlantId;
  customSpriteDataUrl?: string;
  tintColor: string;
  tintStrength: number; // 0..0.85
  brightness: number; // 0.6..1.5
  scale: number; // 0.6..1.5
  passiveFx: WorkshopPassiveFx;
  cost: number; // 0..1000
  recharge: number; // 1..60
  hp: number; // 50..10000
  plantType: WorkshopPlantType;
  attackPattern: WorkshopAttackPattern;
  damage: number; // 0..5000
  attackInterval: number; // 0.25..15
  burstCount: number; // 1..6
  projectileKind: WorkshopProjectileKind;
  onHitEffects: {
    slowPct: number; // 0..70
    freezeSec: number; // 0..6
    poisonDps: number; // 0..150
    poisonSec: number; // 0..12
    pushbackPx: number; // 0..120
    ignoreShields: boolean;
    pierceCount: number; // 0..8
    chainElectric: boolean;
    healNearbyDps: number; // 0..120
  };
  economy: {
    sunAmount: number; // 0..200
    sunInterval: number; // 4..40
    coinInterval: number; // 0..60 (0 = off)
    neighborDmgReductionPct: number; // 0..60
    deathExplodeDamage: number; // 0..2500
    deathExplodeRadius: number; // 60..220
  };
  plantFoodEffect: WorkshopPlantFoodFx;
  updatedAt: number;
}

export type WorkshopZombieCategory = 'basic' | 'armored' | 'special' | 'gargantuar';
export type WorkshopZombieAccessory =
  | 'none'
  | 'cone'
  | 'bucket'
  | 'screen_door'
  | 'football_helmet'
  | 'flag'
  | 'glow_aura';
export type WorkshopZombieMobility =
  | 'normal'
  | 'vault_first'
  | 'flying'
  | 'underground'
  | 'lane_switch_on_hit';
export type WorkshopZombieOffense =
  | 'normal_bite'
  | 'instant_crush'
  | 'ranged_shot'
  | 'steal_sun'
  | 'push_plant';
export type WorkshopZombieSupport =
  | 'none'
  | 'summon_basics'
  | 'heal_allies'
  | 'haste_lane'
  | 'split_or_bomb_on_death';

export interface CustomWorkshopZombie {
  id: string;
  name: string;
  category: WorkshopZombieCategory;
  description: string;
  spriteSource: 'existing' | 'custom_png';
  baseSpriteId: EnemyId;
  customSpriteDataUrl?: string;
  tintColor: string;
  tintStrength: number;
  scale: number; // 0.7..1.8
  accessory: WorkshopZombieAccessory;
  hp: number; // 100..20000
  armorHp: number; // 0..15000
  shieldHp: number; // 0..15000
  speed: number; // 8..95 px/s
  eatDps: number; // 20..1200
  coinReward: number; // 0..500
  hitboxScale: number; // 0.6..1.8
  mobility: WorkshopZombieMobility;
  offense: WorkshopZombieOffense;
  support: WorkshopZombieSupport;
  immunities: {
    iceImmune: boolean;
    poisonImmune: boolean;
    knockbackImmune: boolean;
    fireResistPct: number; // 0..90
    frontalShield: boolean;
  };
  updatedAt: number;
}

export type WorkshopLaneTerrain = 'grass' | 'water' | 'roof' | 'sand';

export interface WorkshopWaveSpawn {
  enemyId: string;
  count: number;
  row: number | 'random';
  intervalSec: number;
}

export interface WorkshopWave {
  id: string;
  isFlag: boolean;
  delayAfterPrevSec: number;
  ambushMidBoard: boolean;
  spawns: WorkshopWaveSpawn[];
}

export interface WorkshopPreplacedItem {
  row: number;
  col: number;
  kind: 'plant' | 'grave' | 'ice' | 'zombie';
  id?: string;
}

export interface CustomWorkshopLevel {
  id: string;
  name: string;
  description: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  worldId: string;
  customSkyColor?: string;
  customGrassTint?: string;
  lanes: 5 | 6;
  laneTerrains: WorkshopLaneTerrain[];
  startingSun: number;
  skySunMode: 'normal' | 'fast' | 'slow' | 'none';
  mowerMode: 'all' | 'none' | 'custom';
  mowerLanes: boolean[];
  conditions: {
    maxPlantsLost: number | null;
    surviveSeconds: number | null;
    hasPreplaced: boolean;
    fogOrSandstorm: 'none' | 'fog' | 'sandstorm';
    zombieSpeedMult: number;
  };
  seedMode: 'all' | 'fixed_deck' | 'conveyor';
  fixedDeck: string[];
  conveyorPool: Array<{ id: string; weight: number }>;
  firstZombieRule: boolean;
  waves: WorkshopWave[];
  preplaced: WorkshopPreplacedItem[];
  updatedAt: number;
}

export interface WorkshopStoreV1 {
  version: 'workshop_v1';
  levels: CustomWorkshopLevel[];
  plants: CustomWorkshopPlant[];
  zombies: CustomWorkshopZombie[];
}

// Runtime memory caches for zero-latency 60 FPS access
const spriteDataCache = new Map<string, string>();
const customPlantsMap = new Map<string, CustomWorkshopPlant>();
const customZombiesMap = new Map<string, CustomWorkshopZombie>();
const customLevelsMap = new Map<string, CustomWorkshopLevel>();
let storeSubscribers: Array<() => void> = [];

export function subscribeWorkshopUpdates(cb: () => void): () => void {
  storeSubscribers.push(cb);
  return () => {
    storeSubscribers = storeSubscribers.filter((fn) => fn !== cb);
  };
}

function notifyWorkshopSubscribers(): void {
  for (const fn of storeSubscribers) {
    try {
      fn();
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function isWorkshopPlantId(id: string): boolean {
  return id.startsWith('ws_plant_') && customPlantsMap.has(id);
}

export function isWorkshopZombieId(id: string): boolean {
  return id.startsWith('ws_zombie_') && customZombiesMap.has(id);
}

export function getWorkshopPlant(id: string): CustomWorkshopPlant | undefined {
  return customPlantsMap.get(id);
}

export function getWorkshopZombie(id: string): CustomWorkshopZombie | undefined {
  return customZombiesMap.get(id);
}

export function getWorkshopLevel(id: string): CustomWorkshopLevel | undefined {
  return customLevelsMap.get(id);
}

export function getWorkshopPlantsList(): CustomWorkshopPlant[] {
  return Array.from(customPlantsMap.values());
}

export function getWorkshopZombiesList(): CustomWorkshopZombie[] {
  return Array.from(customZombiesMap.values());
}

export function getWorkshopLevelsList(): CustomWorkshopLevel[] {
  return Array.from(customLevelsMap.values());
}

export function getWorkshopSpriteDataUrl(spriteRefOrId: string | undefined): string | undefined {
  if (!spriteRefOrId) return undefined;
  if (spriteRefOrId.startsWith('data:image/')) return spriteRefOrId;
  if (spriteRefOrId.startsWith('idb:')) {
    return spriteDataCache.get(spriteRefOrId.slice(4));
  }
  return spriteDataCache.get(spriteRefOrId);
}

export function resolvePlantDef(id: string): PlantDef {
  const custom = customPlantsMap.get(id);
  if (custom) {
    return {
      id: id as PlantId,
      name: custom.name,
      group: 'botanical',
      cost: custom.cost,
      recharge: custom.recharge,
      hp: custom.hp,
      damage: custom.damage,
      attackInterval: custom.attackInterval,
      rangeLabel: custom.attackPattern,
      isMushroom: false,
      isOuter: custom.plantType === 'outer',
      isGround: false,
      isAmphibious: custom.plantType === 'aquatic',
      isTall: custom.plantType === 'wall',
      isInstant: custom.plantType === 'instant',
      isOriginal: true,
      role: custom.subtitle || 'Planta de Taller',
      specialSummary: custom.subtitle || 'Creación personalizada',
      description: custom.description || 'Planta creada en El Taller.',
      plantFoodEffect: custom.plantFoodEffect,
    };
  }
  return PLANTS_DB[id as PlantId] ?? PLANTS_DB.peashooter;
}

export function resolveEnemyDef(id: string): ZombieDef {
  const custom = customZombiesMap.get(id);
  if (custom) {
    const armorType: ZombieDef['armorType'] =
      custom.accessory === 'cone'
        ? 'cone'
        : custom.accessory === 'bucket'
        ? 'bucket'
        : custom.accessory === 'football_helmet'
        ? 'helmet'
        : custom.accessory === 'screen_door'
        ? 'shield'
        : undefined;
    const category: ZombieDef['category'] =
      custom.category === 'gargantuar'
        ? 'zombistein'
        : custom.category === 'special'
        ? 'especial'
        : 'base';
    return {
      id: id as EnemyId,
      name: custom.name,
      category,
      hp: custom.hp,
      armorHp: custom.armorHp,
      shieldHp: custom.shieldHp,
      armorType,
      speed: custom.speed,
      eatDps: custom.eatDps,
      smashDamage: custom.offense === 'instant_crush' ? 9999 : 0,
      isGargantuar: custom.category === 'gargantuar',
      scale: custom.scale,
      threatCost: custom.category === 'gargantuar' ? 9 : custom.category === 'armored' ? 4 : 2,
      vulnerabilities: 'Según módulos del Taller.',
      specialSummary: custom.description || 'Zombi creado en El Taller.',
      description: custom.description || 'Zombi creado en El Taller.',
    };
  }
  return ALL_ENEMIES_DB[id as EnemyId] ?? ALL_ENEMIES_DB.basic;
}

export function createDefaultWorkshopPlant(seed?: Partial<CustomWorkshopPlant>): CustomWorkshopPlant {
  const uid = `ws_plant_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: seed?.id || uid,
    name: seed?.name || 'Lanzador del Taller',
    subtitle: seed?.subtitle || 'Tirador personalizado',
    description: seed?.description || 'Diseñado en el Laboratorio de Plantas.',
    spriteSource: seed?.spriteSource === 'custom_png' ? 'custom_png' : 'existing',
    baseSpriteId: seed?.baseSpriteId && PLANTS_DB[seed.baseSpriteId] ? seed.baseSpriteId : 'peashooter',
    customSpriteDataUrl: seed?.customSpriteDataUrl,
    tintColor: seed?.tintColor || '#22c55e',
    tintStrength: clampNum(seed?.tintStrength, 0, 0.85, 0),
    brightness: clampNum(seed?.brightness, 0.6, 1.5, 1),
    scale: clampNum(seed?.scale, 0.6, 1.5, 1),
    passiveFx: seed?.passiveFx || 'none',
    cost: clampNum(seed?.cost, 0, 1000, 125),
    recharge: clampNum(seed?.recharge, 1, 60, 7.5),
    hp: clampNum(seed?.hp, 50, 10000, 350),
    plantType: seed?.plantType || 'attacker',
    attackPattern: seed?.attackPattern || 'straight',
    damage: clampNum(seed?.damage, 0, 5000, 28),
    attackInterval: clampNum(seed?.attackInterval, 0.25, 15, 1.35),
    burstCount: clampNum(seed?.burstCount, 1, 6, 1),
    projectileKind: seed?.projectileKind || 'pea',
    onHitEffects: {
      slowPct: clampNum(seed?.onHitEffects?.slowPct, 0, 70, 0),
      freezeSec: clampNum(seed?.onHitEffects?.freezeSec, 0, 6, 0),
      poisonDps: clampNum(seed?.onHitEffects?.poisonDps, 0, 150, 0),
      poisonSec: clampNum(seed?.onHitEffects?.poisonSec, 0, 12, 0),
      pushbackPx: clampNum(seed?.onHitEffects?.pushbackPx, 0, 120, 0),
      ignoreShields: Boolean(seed?.onHitEffects?.ignoreShields),
      pierceCount: clampNum(seed?.onHitEffects?.pierceCount, 0, 8, 0),
      chainElectric: Boolean(seed?.onHitEffects?.chainElectric),
      healNearbyDps: clampNum(seed?.onHitEffects?.healNearbyDps, 0, 120, 0),
    },
    economy: {
      sunAmount: clampNum(seed?.economy?.sunAmount, 0, 200, 0),
      sunInterval: clampNum(seed?.economy?.sunInterval, 4, 40, 20),
      coinInterval: clampNum(seed?.economy?.coinInterval, 0, 60, 0),
      neighborDmgReductionPct: clampNum(seed?.economy?.neighborDmgReductionPct, 0, 60, 0),
      deathExplodeDamage: clampNum(seed?.economy?.deathExplodeDamage, 0, 2500, 0),
      deathExplodeRadius: clampNum(seed?.economy?.deathExplodeRadius, 60, 220, 120),
    },
    plantFoodEffect: seed?.plantFoodEffect || 'giant_burst',
    updatedAt: seed?.updatedAt || Date.now(),
  };
}

export function createDefaultWorkshopZombie(seed?: Partial<CustomWorkshopZombie>): CustomWorkshopZombie {
  const uid = `ws_zombie_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: seed?.id || uid,
    name: seed?.name || 'Zombi Prototipo',
    category: seed?.category || 'special',
    description: seed?.description || 'Ensamblado en la Fábrica de Zombis.',
    spriteSource: seed?.spriteSource === 'custom_png' ? 'custom_png' : 'existing',
    baseSpriteId: seed?.baseSpriteId && ALL_ENEMIES_DB[seed.baseSpriteId] ? seed.baseSpriteId : 'basic',
    customSpriteDataUrl: seed?.customSpriteDataUrl,
    tintColor: seed?.tintColor || '#a855f7',
    tintStrength: clampNum(seed?.tintStrength, 0, 0.85, 0),
    scale: clampNum(seed?.scale, 0.7, 1.8, 1),
    accessory: seed?.accessory || 'none',
    hp: clampNum(seed?.hp, 100, 20000, 320),
    armorHp: clampNum(seed?.armorHp, 0, 15000, 0),
    shieldHp: clampNum(seed?.shieldHp, 0, 15000, 0),
    speed: clampNum(seed?.speed, 8, 95, 21),
    eatDps: clampNum(seed?.eatDps, 20, 1200, 100),
    coinReward: clampNum(seed?.coinReward, 0, 500, 25),
    hitboxScale: clampNum(seed?.hitboxScale, 0.6, 1.8, 1),
    mobility: seed?.mobility || 'normal',
    offense: seed?.offense || 'normal_bite',
    support: seed?.support || 'none',
    immunities: {
      iceImmune: Boolean(seed?.immunities?.iceImmune),
      poisonImmune: Boolean(seed?.immunities?.poisonImmune),
      knockbackImmune: Boolean(seed?.immunities?.knockbackImmune),
      fireResistPct: clampNum(seed?.immunities?.fireResistPct, 0, 90, 0),
      frontalShield: Boolean(seed?.immunities?.frontalShield),
    },
    updatedAt: seed?.updatedAt || Date.now(),
  };
}

export function createDefaultWorkshopLevel(seed?: Partial<CustomWorkshopLevel>): CustomWorkshopLevel {
  const uid = `ws_level_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const validWorld = seed?.worldId && WORLDS_BY_ID[seed.worldId] ? seed.worldId : WORLDS_DB[0].id;
  return {
    id: seed?.id || uid,
    name: seed?.name || 'Desafío del Taller',
    description: seed?.description || 'Nivel personalizado creado por el jugador.',
    difficulty: (clampNum(seed?.difficulty, 1, 5, 2) as 1 | 2 | 3 | 4 | 5) || 2,
    worldId: validWorld,
    customSkyColor: seed?.customSkyColor,
    customGrassTint: seed?.customGrassTint,
    lanes: seed?.lanes === 6 ? 6 : 5,
    laneTerrains: Array.isArray(seed?.laneTerrains) && seed.laneTerrains.length >= 6
      ? seed.laneTerrains.slice(0, 6)
      : ['grass', 'grass', 'grass', 'grass', 'grass', 'grass'],
    startingSun: clampNum(seed?.startingSun, 0, 9999, 150),
    skySunMode: seed?.skySunMode || 'normal',
    mowerMode: seed?.mowerMode || 'all',
    mowerLanes: Array.isArray(seed?.mowerLanes) && seed.mowerLanes.length >= 6
      ? seed.mowerLanes.slice(0, 6)
      : [true, true, true, true, true, true],
    conditions: {
      maxPlantsLost:
        typeof seed?.conditions?.maxPlantsLost === 'number'
          ? Math.max(0, Math.min(50, Math.round(seed.conditions.maxPlantsLost)))
          : null,
      surviveSeconds:
        typeof seed?.conditions?.surviveSeconds === 'number'
          ? Math.max(15, Math.min(600, Math.round(seed.conditions.surviveSeconds)))
          : null,
      hasPreplaced: Boolean(seed?.conditions?.hasPreplaced),
      fogOrSandstorm: seed?.conditions?.fogOrSandstorm || 'none',
      zombieSpeedMult: clampNum(seed?.conditions?.zombieSpeedMult, 0.5, 2.0, 1.0),
    },
    seedMode: seed?.seedMode || 'all',
    fixedDeck: Array.isArray(seed?.fixedDeck) && seed.fixedDeck.length > 0
      ? seed.fixedDeck.slice(0, 8)
      : ['sunflower', 'peashooter', 'wallnut', 'potatomine', 'bonkchoy'],
    conveyorPool: Array.isArray(seed?.conveyorPool) && seed.conveyorPool.length > 0
      ? seed.conveyorPool
      : [
          { id: 'peashooter', weight: 3 },
          { id: 'wallnut', weight: 2 },
          { id: 'bonkchoy', weight: 2 },
        ],
    firstZombieRule: seed?.firstZombieRule !== undefined ? Boolean(seed.firstZombieRule) : true,
    waves:
      Array.isArray(seed?.waves) && seed.waves.length > 0
        ? seed.waves
        : [
            {
              id: 'w1',
              isFlag: false,
              delayAfterPrevSec: 4,
              ambushMidBoard: false,
              spawns: [{ enemyId: 'basic', count: 1, row: 2, intervalSec: 1.5 }],
            },
            {
              id: 'w2',
              isFlag: false,
              delayAfterPrevSec: 6,
              ambushMidBoard: false,
              spawns: [
                { enemyId: 'basic', count: 2, row: 'random', intervalSec: 2.4 },
                { enemyId: 'conehead', count: 1, row: 'random', intervalSec: 2.5 },
              ],
            },
            {
              id: 'w3',
              isFlag: true,
              delayAfterPrevSec: 8,
              ambushMidBoard: false,
              spawns: [
                { enemyId: 'flag', count: 1, row: 2, intervalSec: 1 },
                { enemyId: 'conehead', count: 3, row: 'random', intervalSec: 1.8 },
                { enemyId: 'buckethead', count: 1, row: 'random', intervalSec: 2.0 },
              ],
            },
          ],
    preplaced: Array.isArray(seed?.preplaced) ? seed.preplaced : [],
    updatedAt: seed?.updatedAt || Date.now(),
  };
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

export function sanitizeWorkshopPlant(raw: unknown): CustomWorkshopPlant | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<CustomWorkshopPlant>;
  if (!obj.id || typeof obj.id !== 'string') return null;
  const safeId = obj.id.startsWith('ws_plant_') ? obj.id : `ws_plant_${obj.id}`;
  const out = createDefaultWorkshopPlant({ ...obj, id: safeId });
  if (obj.customSpriteDataUrl && typeof obj.customSpriteDataUrl === 'string') {
    if (obj.customSpriteDataUrl.startsWith('data:image/')) {
      spriteDataCache.set(safeId, obj.customSpriteDataUrl);
      out.customSpriteDataUrl = obj.customSpriteDataUrl;
    } else if (obj.customSpriteDataUrl.startsWith('idb:')) {
      out.customSpriteDataUrl = obj.customSpriteDataUrl;
    }
  }
  return out;
}

export function sanitizeWorkshopZombie(raw: unknown): CustomWorkshopZombie | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<CustomWorkshopZombie>;
  if (!obj.id || typeof obj.id !== 'string') return null;
  const safeId = obj.id.startsWith('ws_zombie_') ? obj.id : `ws_zombie_${obj.id}`;
  const out = createDefaultWorkshopZombie({ ...obj, id: safeId });
  if (obj.customSpriteDataUrl && typeof obj.customSpriteDataUrl === 'string') {
    if (obj.customSpriteDataUrl.startsWith('data:image/')) {
      spriteDataCache.set(safeId, obj.customSpriteDataUrl);
      out.customSpriteDataUrl = obj.customSpriteDataUrl;
    } else if (obj.customSpriteDataUrl.startsWith('idb:')) {
      out.customSpriteDataUrl = obj.customSpriteDataUrl;
    }
  }
  return out;
}

export function sanitizeWorkshopLevel(raw: unknown): CustomWorkshopLevel | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<CustomWorkshopLevel>;
  if (!obj.id || typeof obj.id !== 'string') return null;
  const safeId = obj.id.startsWith('ws_level_') ? obj.id : `ws_level_${obj.id}`;
  return createDefaultWorkshopLevel({ ...obj, id: safeId });
}

export function registerWorkshopCatalog(store: WorkshopStoreV1): void {
  customPlantsMap.clear();
  customZombiesMap.clear();
  customLevelsMap.clear();
  for (const p of store.plants) customPlantsMap.set(p.id, p);
  for (const z of store.zombies) customZombiesMap.set(z.id, z);
  for (const l of store.levels) customLevelsMap.set(l.id, l);
  notifyWorkshopSubscribers();
}

function openWorkshopIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(WORKSHOP_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(WORKSHOP_IDB_STORE)) {
          db.createObjectStore(WORKSHOP_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function putSpriteInIdb(key: string, dataUrl: string): Promise<void> {
  const db = await openWorkshopIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(WORKSHOP_IDB_STORE, 'readwrite');
      tx.objectStore(WORKSHOP_IDB_STORE).put(dataUrl, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      resolve();
    }
  });
}

export async function hydrateWorkshopSpritesFromIdb(): Promise<void> {
  const db = await openWorkshopIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(WORKSHOP_IDB_STORE, 'readonly');
      const store = tx.objectStore(WORKSHOP_IDB_STORE);
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          if (typeof cursor.key === 'string' && typeof cursor.value === 'string') {
            spriteDataCache.set(cursor.key, cursor.value);
          }
          cursor.continue();
        } else {
          db.close();
          notifyWorkshopSubscribers();
          resolve();
        }
      };
      req.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      resolve();
    }
  });
}

export function loadWorkshopStore(): WorkshopStoreV1 {
  const empty: WorkshopStoreV1 = { version: 'workshop_v1', levels: [], plants: [], zombies: [] };
  try {
    if (typeof localStorage === 'undefined') {
      registerWorkshopCatalog(empty);
      return empty;
    }
    const raw = localStorage.getItem(WORKSHOP_STORAGE_KEY);
    if (!raw) {
      registerWorkshopCatalog(empty);
      return empty;
    }
    const parsed = JSON.parse(raw) as Partial<WorkshopStoreV1>;
    const levels = Array.isArray(parsed.levels)
      ? parsed.levels.map(sanitizeWorkshopLevel).filter((x): x is CustomWorkshopLevel => Boolean(x))
      : [];
    const plants = Array.isArray(parsed.plants)
      ? parsed.plants.map(sanitizeWorkshopPlant).filter((x): x is CustomWorkshopPlant => Boolean(x))
      : [];
    const zombies = Array.isArray(parsed.zombies)
      ? parsed.zombies.map(sanitizeWorkshopZombie).filter((x): x is CustomWorkshopZombie => Boolean(x))
      : [];
    const store: WorkshopStoreV1 = { version: 'workshop_v1', levels, plants, zombies };
    registerWorkshopCatalog(store);
    return store;
  } catch {
    registerWorkshopCatalog(empty);
    return empty;
  }
}

export function saveWorkshopStore(store: WorkshopStoreV1): WorkshopStoreV1 {
  const normalized: WorkshopStoreV1 = {
    version: 'workshop_v1',
    levels: store.levels.map(sanitizeWorkshopLevel).filter((x): x is CustomWorkshopLevel => Boolean(x)),
    plants: store.plants.map(sanitizeWorkshopPlant).filter((x): x is CustomWorkshopPlant => Boolean(x)),
    zombies: store.zombies.map(sanitizeWorkshopZombie).filter((x): x is CustomWorkshopZombie => Boolean(x)),
  };

  // Offload large base64 sprites to IndexedDB if payload grows large, keeping lightweight idb:<id> refs in localStorage
  const toPersist: WorkshopStoreV1 = {
    version: 'workshop_v1',
    levels: normalized.levels,
    plants: normalized.plants.map((p) => {
      if (p.customSpriteDataUrl?.startsWith('data:image/')) {
        spriteDataCache.set(p.id, p.customSpriteDataUrl);
        if (p.customSpriteDataUrl.length > 28000) {
          void putSpriteInIdb(p.id, p.customSpriteDataUrl);
          return { ...p, customSpriteDataUrl: `idb:${p.id}` };
        }
      }
      return p;
    }),
    zombies: normalized.zombies.map((z) => {
      if (z.customSpriteDataUrl?.startsWith('data:image/')) {
        spriteDataCache.set(z.id, z.customSpriteDataUrl);
        if (z.customSpriteDataUrl.length > 28000) {
          void putSpriteInIdb(z.id, z.customSpriteDataUrl);
          return { ...z, customSpriteDataUrl: `idb:${z.id}` };
        }
      }
      return z;
    }),
  };

  registerWorkshopCatalog(normalized);

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(WORKSHOP_STORAGE_KEY, JSON.stringify(toPersist));
    } catch {
      // Quota fallback: offload ALL sprites to IndexedDB and store slim references
      const ultraSlim: WorkshopStoreV1 = {
        ...toPersist,
        plants: toPersist.plants.map((p) => {
          if (p.customSpriteDataUrl?.startsWith('data:image/')) {
            void putSpriteInIdb(p.id, p.customSpriteDataUrl);
            return { ...p, customSpriteDataUrl: `idb:${p.id}` };
          }
          return p;
        }),
        zombies: toPersist.zombies.map((z) => {
          if (z.customSpriteDataUrl?.startsWith('data:image/')) {
            void putSpriteInIdb(z.id, z.customSpriteDataUrl);
            return { ...z, customSpriteDataUrl: `idb:${z.id}` };
          }
          return z;
        }),
      };
      try {
        localStorage.setItem(WORKSHOP_STORAGE_KEY, JSON.stringify(ultraSlim));
      } catch {
        // Ignore non-fatal storage exhaustion
      }
    }
  }
  return normalized;
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function exportWorkshopBundleCode(bundle: {
  levels?: CustomWorkshopLevel[];
  plants?: CustomWorkshopPlant[];
  zombies?: CustomWorkshopZombie[];
}): string {
  // Resolve idb:<id> refs back into full DataURLs for portable export codes
  const resolvePlant = (p: CustomWorkshopPlant): CustomWorkshopPlant => {
    const resolved = getWorkshopSpriteDataUrl(p.customSpriteDataUrl ?? p.id);
    return resolved ? { ...p, customSpriteDataUrl: resolved } : p;
  };
  const resolveZombie = (z: CustomWorkshopZombie): CustomWorkshopZombie => {
    const resolved = getWorkshopSpriteDataUrl(z.customSpriteDataUrl ?? z.id);
    return resolved ? { ...z, customSpriteDataUrl: resolved } : z;
  };
  const payload = {
    version: 'workshop_v1',
    levels: bundle.levels ?? [],
    plants: (bundle.plants ?? []).map(resolvePlant),
    zombies: (bundle.zombies ?? []).map(resolveZombie),
  };
  return `PVZW1:${utf8ToBase64(JSON.stringify(payload))}`;
}

export function exportWorkshopBundleJson(bundle: {
  levels?: CustomWorkshopLevel[];
  plants?: CustomWorkshopPlant[];
  zombies?: CustomWorkshopZombie[];
}): string {
  const code = exportWorkshopBundleCode(bundle);
  const decoded = JSON.parse(base64ToUtf8(code.slice(6)));
  return JSON.stringify(decoded, null, 2);
}

export function importWorkshopBundleCode(
  input: string,
):
  | {
      ok: true;
      levels: CustomWorkshopLevel[];
      plants: CustomWorkshopPlant[];
      zombies: CustomWorkshopZombie[];
    }
  | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, error: 'El código o archivo está vacío.' };
  try {
    const jsonText = trimmed.startsWith('{')
      ? trimmed
      : base64ToUtf8(trimmed.startsWith('PVZW1:') ? trimmed.slice(6) : trimmed);
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Estructura inválida.' };
    }
    const levels = Array.isArray(parsed.levels)
      ? parsed.levels.map(sanitizeWorkshopLevel).filter((x): x is CustomWorkshopLevel => Boolean(x))
      : [];
    const plants = Array.isArray(parsed.plants)
      ? parsed.plants.map(sanitizeWorkshopPlant).filter((x): x is CustomWorkshopPlant => Boolean(x))
      : [];
    const zombies = Array.isArray(parsed.zombies)
      ? parsed.zombies.map(sanitizeWorkshopZombie).filter((x): x is CustomWorkshopZombie => Boolean(x))
      : [];
    if (levels.length === 0 && plants.length === 0 && zombies.length === 0) {
      return { ok: false, error: 'No se encontraron niveles, plantas ni zombis válidos.' };
    }
    return { ok: true, levels, plants, zombies };
  } catch {
    return { ok: false, error: 'Código o JSON corrupto / incompatible.' };
  }
}

export function getAllSelectablePlantIdsWithWorkshop(): string[] {
  return [...PLANT_ORDER, ...Array.from(customPlantsMap.keys())];
}

export function getAllSelectableEnemyIdsWithWorkshop(): string[] {
  return [...SELECTABLE_ENEMY_ORDER, ...Array.from(customZombiesMap.keys())];
}

// Hydrate Workshop store immediately on module load
loadWorkshopStore();
if (typeof window !== 'undefined') {
  void hydrateWorkshopSpritesFromIdb();
}
