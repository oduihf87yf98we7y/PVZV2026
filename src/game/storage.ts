import { PLANT_ORDER } from './plantsData';
import {
  DAILY_STREAK_REWARDS,
  DAY7_CREATOR_PLANTS,
  SHOP_ITEMS_BY_ID,
  getMostExpensiveShopPlantPrice,
} from './shopData';
import { PlantId, SaveData, ShopItemId } from './types';
import { WORLDS_BY_ID, WORLDS_DB, getWorldLevelReward } from './worldsData';

export const SAVE_KEY = 'pvz_v2026_save_v1';
export const RESET_MIGRATION_FLAG = 'pvz_v2026_reset_v3';
export const TUTORIAL_COMPLETED_KEY = 'tutorialCompleted';
export const CHRISTMAS_GIFT_KEY = 'christmas_gift_2026_claimed';
const LEGACY_KEYS = ['pvz_v2026_beta_save_v1', 'pvz_v2026_save_v2'];

function safeReadTutorialCompletedFlag(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(TUTORIAL_COMPLETED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function safeWriteTutorialCompletedFlag(done: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (done) localStorage.setItem(TUTORIAL_COMPLETED_KEY, 'true');
    else localStorage.removeItem(TUTORIAL_COMPLETED_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

export const INITIAL_STARTER_PLANTS: PlantId[] = [
  'sunflower',
  'peashooter',
  'wallnut',
  'potatomine',
  'cherry_bomb',
  'celerystalker',
];

export function performOneTimeResetV3(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    if (localStorage.getItem(RESET_MIGRATION_FLAG) === '1') return false;

    localStorage.clear();

    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.clear();
      }
    } catch {
      // Ignore restricted sessionStorage
    }

    try {
      const idb = typeof indexedDB !== 'undefined' ? indexedDB : null;
      if (idb && typeof idb.databases === 'function') {
        void idb
          .databases()
          .then((dbs) => {
            for (const db of dbs) {
              if (db?.name) {
                try {
                  idb.deleteDatabase(db.name);
                } catch {
                  // Ignore delete failure
                }
              }
            }
          })
          .catch(() => undefined);
      }
    } catch {
      // Ignore IndexedDB unavailability
    }

    try {
      if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
        void caches
          .keys()
          .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
          .catch(() => undefined);
      }
    } catch {
      // Ignore Cache Storage unavailability
    }

    localStorage.setItem(RESET_MIGRATION_FLAG, '1');
    return true;
  } catch {
    return false;
  }
}

export const DEFAULT_OPEN_WORLDS: string[] = [
  'pirate_seas',
  'ancient_egypt',
  'wild_west',
  'far_future',
];

export const DEFAULT_SAVE: SaveData = {
  version: '1.0',
  unlockedPlants: [...INITIAL_STARTER_PLANTS],
  purchasedShopItems: [],
  coins: 100,
  dailyStreak: 1,
  lastClaimDate: '',
  unlockedSlots: 8,
  unlockedWorlds: [...DEFAULT_OPEN_WORLDS],
  completedWorlds: [],
  universalKeys: 0,
  keysClaimedByWorld: {},
  worldProgress: {},
  savedDecks: [[], [], []],
  finalTrophyEarned: false,
  sandboxUnlockAll: false,
  muted: false,
};

function sanitizePlants(list: unknown): PlantId[] {
  const valid = new Set<PlantId>(INITIAL_STARTER_PLANTS);
  if (Array.isArray(list)) {
    for (const item of list) {
      if (typeof item === 'string' && PLANT_ORDER.includes(item as PlantId)) {
        valid.add(item as PlantId);
      }
    }
  }
  return PLANT_ORDER.filter((id) => valid.has(id));
}

function sanitizeDeck(list: unknown): PlantId[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<PlantId>();
  const deck: PlantId[] = [];
  for (const item of list) {
    if (typeof item === 'string' && PLANT_ORDER.includes(item as PlantId) && !seen.has(item as PlantId)) {
      seen.add(item as PlantId);
      deck.push(item as PlantId);
      if (deck.length >= 9) break;
    }
  }
  return deck;
}

function sanitizeSavedDecks(raw: unknown): PlantId[][] {
  const result: PlantId[][] = [[], [], []];
  if (Array.isArray(raw)) {
    for (let i = 0; i < 3; i++) {
      result[i] = sanitizeDeck(raw[i]);
    }
  }
  return result;
}

function sanitizeShopItems(list: unknown): ShopItemId[] {
  const valid = new Set<ShopItemId>();
  if (Array.isArray(list)) {
    for (const item of list) {
      if (typeof item === 'string' && SHOP_ITEMS_BY_ID[item as ShopItemId]) {
        valid.add(item as ShopItemId);
      }
    }
  }
  return Array.from(valid);
}

function sanitizeWorlds(list: unknown): string[] {
  const valid = new Set<string>(DEFAULT_OPEN_WORLDS);
  if (Array.isArray(list)) {
    for (const id of list) {
      if (typeof id === 'string' && WORLDS_BY_ID[id]) {
        valid.add(id);
      }
    }
  }
  return WORLDS_DB.map((w) => w.id).filter((id) => valid.has(id));
}

export function loadAndMigrateSave(): SaveData {
  try {
    const didReset = performOneTimeResetV3();
    if (didReset) {
      const fresh: SaveData = {
        ...DEFAULT_SAVE,
        unlockedPlants: [...DEFAULT_SAVE.unlockedPlants],
        purchasedShopItems: [],
        unlockedWorlds: [...DEFAULT_SAVE.unlockedWorlds],
        savedDecks: [[], [], []],
      };
      saveGameData(fresh);
      return fresh;
    }

    let raw = localStorage.getItem(SAVE_KEY);
    let fromLegacy = false;
    if (!raw) {
      for (const lk of LEGACY_KEYS) {
        const candidate = localStorage.getItem(lk);
        if (candidate) {
          raw = candidate;
          fromLegacy = true;
          break;
        }
      }
    }

    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        unlockedPlants: [...DEFAULT_SAVE.unlockedPlants],
        purchasedShopItems: [],
        unlockedWorlds: [...DEFAULT_SAVE.unlockedWorlds],
        savedDecks: [[], [], []],
      };
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const purchasedShopItems = sanitizeShopItems(parsed.purchasedShopItems);
    const unlockedPlantsSet = new Set<PlantId>(sanitizePlants(parsed.unlockedPlants));
    for (const itemId of purchasedShopItems) {
      const entry = SHOP_ITEMS_BY_ID[itemId];
      if (entry?.kind === 'plant') {
        unlockedPlantsSet.add(entry.id as PlantId);
      }
    }
    const worldProgress: Record<string, number> = {};
    if (parsed.worldProgress && typeof parsed.worldProgress === 'object') {
      for (const [k, v] of Object.entries(parsed.worldProgress as Record<string, unknown>)) {
        if (WORLDS_BY_ID[k] && typeof v === 'number') {
          worldProgress[k] = Math.max(0, Math.min(10, Math.floor(v)));
        }
      }
    }

    if (fromLegacy && Array.isArray(parsed.completedLevels)) {
      const legacyCompleted = parsed.completedLevels.length;
      if (legacyCompleted > 0 && !worldProgress.ancient_egypt) {
        worldProgress.ancient_egypt = Math.min(10, legacyCompleted);
      }
    }

    // Retroactive safe migration: award L1, L5 & L9 world plants for any worlds already progressed
    for (const [wid, prog] of Object.entries(worldProgress)) {
      if (prog >= 1) {
        const rewardL1 = getWorldLevelReward(wid, 1);
        if (rewardL1) unlockedPlantsSet.add(rewardL1);
      }
      if (prog >= 5) {
        const rewardL5 = getWorldLevelReward(wid, 5);
        if (rewardL5) unlockedPlantsSet.add(rewardL5);
      }
      if (prog >= 9) {
        const rewardL9 = getWorldLevelReward(wid, 9);
        if (rewardL9) unlockedPlantsSet.add(rewardL9);
      }
    }
    const unlockedPlants = PLANT_ORDER.filter((id) => unlockedPlantsSet.has(id));
    const unlockedWorlds = sanitizeWorlds(parsed.unlockedWorlds);
    const completedWorlds = Array.isArray(parsed.completedWorlds)
      ? parsed.completedWorlds.filter((w): w is string => typeof w === 'string' && Boolean(WORLDS_BY_ID[w]))
      : [];

    const keysClaimedByWorld: Record<string, boolean> = {};
    if (parsed.keysClaimedByWorld && typeof parsed.keysClaimedByWorld === 'object') {
      for (const [k, v] of Object.entries(parsed.keysClaimedByWorld as Record<string, unknown>)) {
        const baseId = k.endsWith(':10') ? k.slice(0, -3) : k;
        if (WORLDS_BY_ID[baseId] && v === true) {
          keysClaimedByWorld[k] = true;
        }
      }
    }

    const completedSet = new Set<string>(completedWorlds);
    for (const [wid, prog] of Object.entries(worldProgress)) {
      if (prog >= 10) completedSet.add(wid);
    }

    const hasExtraSlot = purchasedShopItems.includes('extra_seed_slot');
    const rawSlots = typeof parsed.unlockedSlots === 'number' ? parsed.unlockedSlots : 8;
    const unlockedSlots = hasExtraSlot ? 9 : Math.max(8, Math.min(9, rawSlots));
    const savedDecks = sanitizeSavedDecks(parsed.savedDecks);
    const finalTrophyEarned =
      Boolean(parsed.finalTrophyEarned) || (worldProgress.medieval_kingdom ?? 0) >= 10;

    const migrated: SaveData = {
      version: '1.0',
      unlockedPlants,
      purchasedShopItems,
      coins:
        typeof parsed.coins === 'number' && parsed.coins >= 0
          ? Math.floor(parsed.coins)
          : DEFAULT_SAVE.coins,
      dailyStreak:
        typeof parsed.dailyStreak === 'number' && parsed.dailyStreak >= 1 && parsed.dailyStreak <= 7
          ? Math.floor(parsed.dailyStreak)
          : 1,
      lastClaimDate:
        typeof parsed.lastClaimDate === 'string' ? parsed.lastClaimDate.trim().slice(0, 10) : '',
      unlockedSlots,
      unlockedWorlds,
      completedWorlds: WORLDS_DB.map((w) => w.id).filter((id) => completedSet.has(id)),
      universalKeys:
        typeof parsed.universalKeys === 'number' && parsed.universalKeys >= 0
          ? Math.floor(parsed.universalKeys)
          : 0,
      keysClaimedByWorld,
      worldProgress,
      savedDecks,
      finalTrophyEarned,
      sandboxUnlockAll: Boolean(parsed.sandboxUnlockAll ?? parsed.unlockAllTestMode),
      muted: Boolean(parsed.muted),
      tutorialCompleted: Boolean(parsed.tutorialCompleted) || safeReadTutorialCompletedFlag(),
      tutorialRewardClaimed: Boolean(parsed.tutorialRewardClaimed),
    };

    if (fromLegacy || parsed.version !== '1.0') {
      saveGameData(migrated);
    }
    return migrated;
  } catch {
    return {
      ...DEFAULT_SAVE,
      unlockedPlants: [...DEFAULT_SAVE.unlockedPlants],
      purchasedShopItems: [],
      unlockedWorlds: [...DEFAULT_SAVE.unlockedWorlds],
      savedDecks: [[], [], []],
    };
  }
}

export function loadSaveData(): SaveData {
  return loadAndMigrateSave();
}

export function saveGameData(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function saveDeckSlot(save: SaveData, slotIndex: number, deck: PlantId[]): SaveData {
  if (slotIndex < 0 || slotIndex > 2) return save;
  const nextDecks = [...(save.savedDecks || [[], [], []])];
  while (nextDecks.length < 3) nextDecks.push([]);
  nextDecks[slotIndex] = [...deck];
  return {
    ...save,
    version: '1.0',
    savedDecks: nextDecks,
  };
}

export function isTutorialCompleted(save: SaveData): boolean {
  return Boolean(save.tutorialCompleted) || safeReadTutorialCompletedFlag();
}

export function markTutorialCompleted(
  save: SaveData,
  opts?: { grantReward?: boolean },
): { nextSave: SaveData; awardedCoins: number; awardedKeys: number } {
  const shouldReward = Boolean(opts?.grantReward && !save.tutorialRewardClaimed);
  const awardedCoins = shouldReward ? 100 : 0;
  const awardedKeys = shouldReward ? 1 : 0;
  safeWriteTutorialCompletedFlag(true);
  const nextSave: SaveData = {
    ...save,
    version: '1.0',
    coins: save.coins + awardedCoins,
    universalKeys: save.universalKeys + awardedKeys,
    tutorialCompleted: true,
    tutorialRewardClaimed: Boolean(save.tutorialRewardClaimed || shouldReward),
  };
  saveGameData(nextSave);
  return { nextSave, awardedCoins, awardedKeys };
}

export function getEffectiveUnlockedPlants(save: SaveData): PlantId[] {
  if (save.sandboxUnlockAll) return [...PLANT_ORDER];
  return save.unlockedPlants;
}

export function getEffectiveUnlockedWorlds(save: SaveData): string[] {
  if (save.sandboxUnlockAll) return WORLDS_DB.map((w) => w.id);
  return save.unlockedWorlds;
}

export function getEffectiveMaxSlots(save: SaveData): number {
  const purchasedSlot = save.purchasedShopItems.includes('extra_seed_slot') ? 9 : 8;
  return Math.max(8, purchasedSlot, save.unlockedSlots);
}

export function hasGoldenShovel(save: SaveData): boolean {
  return save.purchasedShopItems.includes('golden_shovel');
}

export function getStarterSunBonus(save: SaveData): number {
  return save.purchasedShopItems.includes('starter_sun_pouch') ? 25 : 0;
}

export function applyLevelVictoryToSave(
  save: SaveData,
  worldId: string,
  levelNum: number,
  unusedLawnmowers = 0,
): {
  nextSave: SaveData;
  awardedKey: boolean;
  keysAwardedCount: number;
  awardedPlant?: PlantId;
  victoryCoins: number;
  mowerCoins: number;
  totalCoinsAwarded: number;
  awardedFinalTrophy: boolean;
} {
  const prevProg = save.worldProgress[worldId] || 0;
  const firstClear = levelNum > prevProg;
  const nextProg = Math.max(prevProg, Math.min(10, levelNum));

  const unlockedSet = new Set<PlantId>(save.unlockedPlants);
  const rewardPlant = getWorldLevelReward(worldId, levelNum);
  const awardedPlant = rewardPlant && !unlockedSet.has(rewardPlant) ? rewardPlant : undefined;
  if (rewardPlant) {
    unlockedSet.add(rewardPlant);
  }

  let nextKeys = save.universalKeys;
  const nextClaimed = { ...save.keysClaimedByWorld };
  const nextCompleted = new Set<string>(save.completedWorlds);
  let keysAwardedCount = 0;

  if (levelNum >= 5 && !nextClaimed[worldId]) {
    nextClaimed[worldId] = true;
    nextKeys += 1;
    keysAwardedCount += 1;
  }

  if (levelNum >= 10) {
    nextCompleted.add(worldId);
    const key10 = `${worldId}:10`;
    if (!nextClaimed[key10]) {
      nextClaimed[key10] = true;
      nextKeys += 1;
      keysAwardedCount += 1;
    }
  }

  const awardedFinalTrophy =
    worldId === 'medieval_kingdom' && levelNum >= 10 && !save.finalTrophyEarned;

  const victoryCoins = firstClear ? 40 : 15;
  const mowerCoins = Math.max(0, Math.min(5, unusedLawnmowers)) * 10;
  const totalCoinsAwarded = victoryCoins + mowerCoins;

  const nextSave: SaveData = {
    ...save,
    version: '1.0',
    unlockedPlants: PLANT_ORDER.filter((p) => unlockedSet.has(p)),
    coins: save.coins + totalCoinsAwarded,
    completedWorlds: WORLDS_DB.map((w) => w.id).filter((id) => nextCompleted.has(id)),
    universalKeys: nextKeys,
    keysClaimedByWorld: nextClaimed,
    worldProgress: {
      ...save.worldProgress,
      [worldId]: nextProg,
    },
    finalTrophyEarned: Boolean(save.finalTrophyEarned || awardedFinalTrophy),
  };

  return {
    nextSave,
    awardedKey: keysAwardedCount > 0,
    keysAwardedCount,
    awardedPlant,
    victoryCoins,
    mowerCoins,
    totalCoinsAwarded,
    awardedFinalTrophy,
  };
}

export function unlockWorldWithKey(save: SaveData, worldId: string): { success: boolean; nextSave: SaveData } {
  if (!WORLDS_BY_ID[worldId]) return { success: false, nextSave: save };
  if (save.unlockedWorlds.includes(worldId)) return { success: false, nextSave: save };
  if (save.universalKeys < 1) return { success: false, nextSave: save };

  const unlockedSet = new Set<string>(save.unlockedWorlds);
  unlockedSet.add(worldId);

  return {
    success: true,
    nextSave: {
      ...save,
      universalKeys: save.universalKeys - 1,
      unlockedWorlds: WORLDS_DB.map((w) => w.id).filter((id) => unlockedSet.has(id)),
    },
  };
}

export function purchaseShopItem(
  save: SaveData,
  itemId: ShopItemId,
): { success: boolean; reason?: 'unknown' | 'owned' | 'no_coins'; nextSave: SaveData } {
  const item = SHOP_ITEMS_BY_ID[itemId];
  if (!item) return { success: false, reason: 'unknown', nextSave: save };
  if (
    save.purchasedShopItems.includes(itemId) ||
    (item.kind === 'plant' && save.unlockedPlants.includes(item.id as PlantId))
  ) {
    return { success: false, reason: 'owned', nextSave: save };
  }
  if (save.coins < item.price) {
    return { success: false, reason: 'no_coins', nextSave: save };
  }

  const nextPurchased = [...save.purchasedShopItems, itemId];
  const unlockedSet = new Set<PlantId>(save.unlockedPlants);
  if (item.kind === 'plant') {
    unlockedSet.add(item.id as PlantId);
  }
  const nextSlots = itemId === 'extra_seed_slot' ? 9 : save.unlockedSlots;

  return {
    success: true,
    nextSave: {
      ...save,
      version: '1.0',
      coins: save.coins - item.price,
      purchasedShopItems: nextPurchased,
      unlockedPlants: PLANT_ORDER.filter((p) => unlockedSet.has(p)),
      unlockedSlots: nextSlots,
    },
  };
}

export function getLockedCreatorDay7Plants(save: SaveData): PlantId[] {
  return DAY7_CREATOR_PLANTS.filter((id) => !save.unlockedPlants.includes(id));
}

export function unlockCreatorPlantFromDay7(save: SaveData, plantId: PlantId): SaveData {
  if (!DAY7_CREATOR_PLANTS.includes(plantId)) return save;
  const unlockedSet = new Set<PlantId>(save.unlockedPlants);
  unlockedSet.add(plantId);
  const purchasedSet = new Set<ShopItemId>(save.purchasedShopItems);
  purchasedSet.add(plantId as ShopItemId);
  return {
    ...save,
    version: '1.0',
    unlockedPlants: PLANT_ORDER.filter((p) => unlockedSet.has(p)),
    purchasedShopItems: Array.from(purchasedSet),
  };
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateUTC(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  return Date.UTC(y, m - 1, d);
}

export function getDailyStreakStatus(
  save: SaveData,
  todayStr = getLocalDateString(),
): {
  canClaim: boolean;
  nextClaimDay: number;
  alreadyClaimedToday: boolean;
} {
  const normalizedToday = todayStr.trim().slice(0, 10);
  const normalizedLast = (save.lastClaimDate || '').trim().slice(0, 10);
  if (normalizedLast === normalizedToday) {
    return {
      canClaim: false,
      nextClaimDay: Math.max(1, Math.min(7, save.dailyStreak)),
      alreadyClaimedToday: true,
    };
  }
  const todayMs = parseDateUTC(normalizedToday);
  const lastMs = normalizedLast ? parseDateUTC(normalizedLast) : null;
  if (todayMs !== null && lastMs !== null) {
    const diffDays = Math.round((todayMs - lastMs) / 86400000);
    if (diffDays === 1) {
      const nextDay = save.dailyStreak >= 7 ? 1 : save.dailyStreak + 1;
      return { canClaim: true, nextClaimDay: nextDay, alreadyClaimedToday: false };
    }
  }
  return { canClaim: true, nextClaimDay: 1, alreadyClaimedToday: false };
}

export function claimDailyStreakReward(
  save: SaveData,
  todayStr = getLocalDateString(),
): {
  claimed: boolean;
  day: number;
  coinsAwarded: number;
  keysAwarded: number;
  pendingDay7PlantChoice: boolean;
  bonusCoinsAllOwned: number;
  nextSave: SaveData;
} {
  const status = getDailyStreakStatus(save, todayStr);
  if (!status.canClaim) {
    return {
      claimed: false,
      day: status.nextClaimDay,
      coinsAwarded: 0,
      keysAwarded: 0,
      pendingDay7PlantChoice: false,
      bonusCoinsAllOwned: 0,
      nextSave: save,
    };
  }

  const tier = DAILY_STREAK_REWARDS[status.nextClaimDay - 1] ?? DAILY_STREAK_REWARDS[0];
  let pendingDay7PlantChoice = false;
  let bonusCoinsAllOwned = 0;

  if (status.nextClaimDay === 7) {
    const lockedCreator = getLockedCreatorDay7Plants(save);
    if (lockedCreator.length > 0) {
      pendingDay7PlantChoice = true;
    } else {
      bonusCoinsAllOwned = 300;
    }
  }

  const totalCoins = tier.coins + bonusCoinsAllOwned;
  const nextSave: SaveData = {
    ...save,
    version: '1.0',
    coins: save.coins + totalCoins,
    universalKeys: save.universalKeys + tier.universalKey,
    dailyStreak: status.nextClaimDay,
    lastClaimDate: todayStr,
  };

  return {
    claimed: true,
    day: status.nextClaimDay,
    coinsAwarded: totalCoins,
    keysAwarded: tier.universalKey,
    pendingDay7PlantChoice,
    bonusCoinsAllOwned,
    nextSave,
  };
}

export function hasClaimedChristmasGift(
  storageObj: { getItem: (k: string) => string | null } | null = typeof localStorage !== 'undefined' ? localStorage : null,
): boolean {
  try {
    return storageObj?.getItem(CHRISTMAS_GIFT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function claimChristmasGift(
  save: SaveData,
  storageObj: { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void } | null =
    typeof localStorage !== 'undefined' ? localStorage : null,
): { claimed: boolean; amount: number; nextSave: SaveData } {
  try {
    if (storageObj?.getItem(CHRISTMAS_GIFT_KEY) === 'true') {
      return { claimed: false, amount: 0, nextSave: save };
    }
    const amount = getMostExpensiveShopPlantPrice();
    storageObj?.setItem(CHRISTMAS_GIFT_KEY, 'true');
    return {
      claimed: true,
      amount,
      nextSave: {
        ...save,
        version: '1.0',
        coins: save.coins + amount,
      },
    };
  } catch {
    return { claimed: false, amount: 0, nextSave: save };
  }
}
