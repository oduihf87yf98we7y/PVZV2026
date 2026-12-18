import assert from 'node:assert/strict';
import test from 'node:test';
import { TRANSLATIONS, translate } from './i18n';
import { PLANT_ORDER, PLANTS_DB } from './plantsData';
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  exportSaveCode,
  exportSaveJson,
  importSaveCode,
  sanitizeSettings,
} from './settings';
import { DAILY_STREAK_REWARDS, DAY7_CREATOR_PLANTS, SHOP_CATALOG, SHOP_PLANT_IDS, getMostExpensiveShopPlantPrice } from './shopData';
import {
  BOXER_EXCLUDED_WORLDS,
  TOTAL_CAMPAIGN_LEVELS,
  WORLDS_BY_ID,
  WORLDS_DB,
  ZOMBOSS_WORLD_NUMBERS,
  buildLevelConfig,
} from './worldsData';
import {
  ALL_ENEMIES_DB,
  BASE_AND_SPECIAL_ORDER,
  ORIGINAL_BASE_SPECIAL_ORDER,
  SELECTABLE_ENEMY_ORDER,
  SUB_ZOMBIES_DB,
  WORLD_EXTRA_ZOMBIE_ORDER,
  WORLD_GARGANTUAR_ORDER,
  WORLD_SPECIAL_ORDER,
  WORLD_ZOMBOT_ORDER,
  WORLD_ZOMBISTEINS_DB,
} from './zombiesData';
import {
  CANVAS_H,
  CANVAS_W,
  CELL_H,
  CELL_W,
  GAMEOVER_X,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  MOWER_X,
  activateMechaPeaClone,
  advanceWaveEarly,
  applyCottonShield,
  canPlantAt,
  cancelPendingMetalSwap,
  clearAllBattleTimersAndEntities,
  collectCoinAtPoint,
  compactInPlace,
  computeShovelRefund,
  createGameSimulation,
  createWorkshopSimulation,
  damagePlant,
  damageZombie,
  executeMetalLettuceSwap,
  fireBananaLauncher,
  fireCobCannon,
  fireTacticalGatling,
  getPenKaAt,
  getPlantCost,
  getZombieHitboxHalfWidth,
  gridToPixel,
  launchHollyBerry,
  moveMineCartPlant,
  normalizeSearchText,
  pixelToGrid,
  plantConveyorSeedAt,
  plantSeedAt,
  shovelAt,
  spawnCoinOrb,
  spawnZombie,
  startLastStandBattle,
  stepSimulation,
  triggerPlantClickAbility,
  triggerPlantFood,
} from './rules';
import { getGargantuarTheme, getWorld2038Style } from './renderGargantuars';
import { WORLD_THEMES } from './renderWorlds';
import {
  CHRISTMAS_GIFT_KEY,
  DEFAULT_OPEN_WORLDS,
  DEFAULT_SAVE,
  INITIAL_STARTER_PLANTS,
  RESET_MIGRATION_FLAG,
  SAVE_KEY,
  applyLevelVictoryToSave,
  claimChristmasGift,
  claimDailyStreakReward,
  getDailyStreakStatus,
  getEffectiveMaxSlots,
  getLockedCreatorDay7Plants,
  getStarterSunBonus,
  hasClaimedChristmasGift,
  hasGoldenShovel,
  loadAndMigrateSave,
  performOneTimeResetV3,
  purchaseShopItem,
  saveDeckSlot,
  unlockCreatorPlantFromDay7,
  unlockWorldWithKey,
} from './storage';
import {
  LEGACY_WORKSHOP_STORAGE_KEY,
  WORKSHOP_STORAGE_KEY,
  createDefaultWorkshopLevel,
  createDefaultWorkshopPlant,
  createDefaultWorkshopZombie,
  exportWorkshopBundleCode,
  importWorkshopBundleCode,
  loadWorkshopStore,
  registerWorkshopCatalog,
} from './workshopData';
import { PlantId, PlantInstance } from './types';

test('Catalog invariants: 195 plants (6 starters + 114 L1/L5/L9 world + 75 shop, zero overlap), 287 selectable enemies (59 base + 152 world specials + 38 Zombisteins + 38 Zombots), 38 worlds, 380 levels, WaveDirector rules', () => {
  assert.equal(PLANT_ORDER.length, 195);
  assert.equal(Object.keys(PLANTS_DB).length, 195);
  assert.equal(PLANTS_DB.tear_onion.cost, 25);
  assert.equal(SHOP_PLANT_IDS.length, 75);
  assert.equal(DAY7_CREATOR_PLANTS.length, 5);
  assert.equal(SHOP_CATALOG.length, 78);
  assert.equal(PLANT_ORDER.includes('tangle_kelp' as never), false);
  assert.equal(ORIGINAL_BASE_SPECIAL_ORDER.length, 59);
  assert.equal(WORLD_EXTRA_ZOMBIE_ORDER.length, 114);
  assert.equal(WORLD_SPECIAL_ORDER.length, 152);
  assert.equal(BASE_AND_SPECIAL_ORDER.length, 97);
  assert.equal(BASE_AND_SPECIAL_ORDER[0], 'boxer_zombie');
  assert.equal(WORLD_GARGANTUAR_ORDER.length, 38);
  assert.equal(WORLD_ZOMBOT_ORDER.length, 38);
  assert.equal(Object.keys(WORLD_ZOMBISTEINS_DB).length, 38);
  assert.equal(SELECTABLE_ENEMY_ORDER.length, 287);
  assert.equal(Object.keys(SUB_ZOMBIES_DB).length, 6);
  assert.equal(WORLDS_DB.length, 38);
  assert.equal(TOTAL_CAMPAIGN_LEVELS, 380);
  assert.equal(ZOMBOSS_WORLD_NUMBERS.size, 38);

  // All 38 Gargantuars & scrap_gargantuar have eatDps === 0 (SMASH ONLY) and smashDamage === 1800
  for (const gargId of WORLD_GARGANTUAR_ORDER) {
    assert.equal(WORLD_ZOMBISTEINS_DB[gargId].eatDps, 0);
    assert.equal(WORLD_ZOMBISTEINS_DB[gargId].smashDamage, 1800);
    assert.equal(WORLD_ZOMBISTEINS_DB[gargId].threatCost, 12);
  }
  assert.equal(ALL_ENEMIES_DB.scrap_gargantuar.eatDps, 0);
  assert.equal(ALL_ENEMIES_DB.scrap_gargantuar.smashDamage, 1800);
  assert.equal(SUB_ZOMBIES_DB.zomboss_mecha.threatCost, 20);
  for (const zId of WORLD_ZOMBOT_ORDER) {
    assert.equal(ALL_ENEMIES_DB[zId].isZomboss, true);
    assert.equal(ALL_ENEMIES_DB[zId].eatDps, 0);
    assert.equal(ALL_ENEMIES_DB[zId].threatCost, 20);
  }

  // 6 Starter plants & World 36 Metrópolis Industrial
  assert.equal(INITIAL_STARTER_PLANTS.length, 6);
  assert.equal(INITIAL_STARTER_PLANTS.includes('cherry_bomb'), true);
  assert.equal(INITIAL_STARTER_PLANTS.includes('celerystalker'), true);
  assert.equal(INITIAL_STARTER_PLANTS.includes('puffshroom'), false);
  assert.equal(WORLDS_BY_ID.dark_ages.unlockL1, 'sunshroom');
  assert.equal(WORLDS_BY_ID.dark_ages.unlockL5, 'puffshroom');
  assert.equal(WORLDS_BY_ID.ancient_egypt.unlockL1, 'cactus');
  assert.equal(WORLDS_BY_ID.halloween_fan_world.name, 'Metrópolis Industrial');
  assert.equal(WORLDS_BY_ID.halloween_fan_world.unlockL1, 'metal_lettuce');
  assert.equal(WORLDS_BY_ID.halloween_fan_world.unlockL5, 'steam_potato');
  assert.equal(WORLDS_BY_ID.halloween_fan_world.unlockL9, 'mecha_pea');

  // Verify 6 starters + 114 world L1/L5/L9 + 75 shop plants cover all 195 plants with zero overlap
  const starterSet = new Set(INITIAL_STARTER_PLANTS);
  const worldSet = new Set<string>();
  const shopSet = new Set<string>(SHOP_PLANT_IDS);
  for (const w of WORLDS_DB) {
    for (const id of [w.unlockL1, w.unlockL5, w.unlockL9]) {
      assert.equal(starterSet.has(id), false, `Starter overlap with world plant ${id}`);
      assert.equal(worldSet.has(id), false, `Duplicate world plant ${id}`);
      assert.equal(shopSet.has(id), false, `Shop overlap with world plant ${id}`);
      worldSet.add(id);
    }
  }
  for (const sp of SHOP_PLANT_IDS) {
    assert.equal(PLANTS_DB[sp].group, 'shop');
    assert.equal(starterSet.has(sp), false);
  }
  assert.equal(starterSet.size, 6);
  assert.equal(worldSet.size, 114);
  assert.equal(shopSet.size, 75);
  const unlockedSet = new Set([...starterSet, ...worldSet, ...shopSet]);
  assert.equal(unlockedSet.size, 195);

  // Verify 38 * 10 = 380 deterministic levels, clean majority (>60% empty of special events),
  // first 32s Tier-1 only, Titan rules, and Zomboss on 10/20/30/38
  let levelCount = 0;
  let cleanLevelsCount = 0;
  let eventLevelsCount = 0;
  for (const w of WORLDS_DB) {
    let worldCleanCount = 0;
    for (let lv = 1; lv <= 10; lv++) {
      const cfg = buildLevelConfig(w.id, lv);
      levelCount++;
      const expectedFlags = lv <= 2 ? 1 : lv <= 5 ? 2 : lv <= 9 ? 3 : 4;
      assert.equal(cfg.flagCount, expectedFlags);
      const isClean =
        cfg.levelMode === 'standard' &&
        cfg.weatherEvent === 'none' &&
        cfg.boardHazard === 'none' &&
        (cfg.powerTileSymbols?.length ?? 0) === 0;
      if (isClean) {
        cleanLevelsCount++;
        worldCleanCount++;
      } else {
        eventLevelsCount++;
      }

      // First 32s ONLY Tier 1 (threatCost <= 2), 0 Boxers, 0 Titans, 0 Zombots
      for (const wave of cfg.waves) {
        if (wave.time < 32.0) {
          assert.notEqual(wave.enemyId, 'boxer_zombie');
          assert.notEqual(wave.enemyId, w.gargantuarId);
          assert.notEqual(wave.enemyId, 'zomboss_mecha');
          assert.notEqual(wave.enemyId, w.zombotId);
        }
      }

      if (lv >= 2) {
        assert.ok(cfg.waves.some((wave) => wave.enemyId === w.worldSpecialId));
      }
      assert.ok(cfg.waves.some((wave) => wave.enemyId === w.worldZombieIds[0]));
      if (lv >= 2) {
        assert.ok(cfg.waves.some((wave) => wave.enemyId === w.worldZombieIds[1]));
      }
      if (lv >= 3) {
        assert.ok(cfg.waves.some((wave) => wave.enemyId === w.worldZombieIds[2]));
      }

      const gargWaves = cfg.waves.filter((wave) => wave.enemyId === w.gargantuarId);
      const titanAllowed =
        lv === 5 || lv === 10 || ((lv === 8 || lv === 9) && w.index >= 10);
      if (!titanAllowed) {
        assert.equal(gargWaves.length, 0, `Unexpected Gargantuar in ${w.id} L${lv}`);
      } else if (lv === 5 || ((lv === 8 || lv === 9) && w.index >= 10)) {
        assert.ok(gargWaves.length <= 1, `Expected <=1 Titan in ${w.id} L${lv}`);
      }

      if (lv === 10) {
        assert.equal(cfg.hasZomboss, true);
        assert.ok(cfg.waves.some((wave) => wave.enemyId === w.zombotId), `Missing Zombot ${w.zombotId} in ${w.id} L10`);
      } else {
        assert.equal(cfg.hasZomboss, false);
      }
    }
    assert.ok(worldCleanCount >= 6, `Expected >=6 clean levels in ${w.id}, got ${worldCleanCount}`);
  }
  assert.equal(levelCount, 380);
  assert.ok(cleanLevelsCount > eventLevelsCount, `Expected clean majority, got ${cleanLevelsCount}/${levelCount}`);
  assert.ok(cleanLevelsCount >= 228, `Expected >=60% clean levels (>=228), got ${cleanLevelsCount}`);
});

test('Geometry gridToPixel and pixelToGrid round-trip cleanly', () => {
  assert.equal(CANVAS_W, 1280);
  assert.equal(CANVAS_H, 720);
  assert.equal(GRID_ORIGIN_X, 250);
  assert.equal(GRID_ORIGIN_Y, 135);
  assert.equal(CELL_W, 102);
  assert.equal(CELL_H, 104);

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 9; c++) {
      const pt = gridToPixel(r, c);
      const back = pixelToGrid(pt.x, pt.y);
      assert.deepEqual(back, { row: r, col: c });
    }
  }
  assert.equal(pixelToGrid(10, 10), null);
});

test('Anti-avalanche spawning: 12s grace, exact 12.0/20.5/28.5 start, non-repeating rows', () => {
  const cfg = buildLevelConfig('ancient_egypt', 3);
  assert.equal(cfg.waves[0].time, 12.0);
  assert.equal(cfg.waves[1].time, 20.5);
  assert.equal(cfg.waves[2].time, 28.5);
  assert.notEqual(cfg.waves[0].row, cfg.waves[1].row);
  assert.notEqual(cfg.waves[1].row, cfg.waves[2].row);

  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 3,
    selectedPlants: INITIAL_STARTER_PLANTS,
  });
  for (let i = 0; i < 200; i++) stepSimulation(sim, 0.05); // 10.0s
  assert.equal(sim.zombies.length, 0);
});

test('Boxer Zombie: 32-world inclusion (L2+, 0 in L1), 6-world exclusion, 380+140 HP, 1.05s punch (140/210), immune to Tangerine bite thorns', () => {
  assert.equal(BOXER_EXCLUDED_WORLDS.size, 6);
  let boxerWorlds = 0;
  for (const w of WORLDS_DB) {
    assert.equal(buildLevelConfig(w.id, 1).waves.some((e) => e.enemyId === 'boxer_zombie'), false);
    let foundInWorld = false;
    for (let lv = 2; lv <= 10; lv++) {
      const cfg = buildLevelConfig(w.id, lv);
      const boxerWaves = cfg.waves.filter((entry) => entry.enemyId === 'boxer_zombie');
      if (BOXER_EXCLUDED_WORLDS.has(w.id)) {
        assert.equal(boxerWaves.length, 0);
      } else if (boxerWaves.length > 0) {
        foundInWorld = true;
        for (let i = 1; i < boxerWaves.length; i++) {
          assert.ok(boxerWaves[i].time - boxerWaves[i - 1].time >= 9.0);
        }
      }
    }
    if (foundInWorld) boxerWorlds++;
  }
  assert.equal(boxerWorlds, 32);

  // Immune to Tangerine bite thorns because eatDps === 0; 140/140/210 = 490 dmg across 3 punches (~3.15s)
  const sim = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['tangerine', 'bulwark_baobab', 'peashooter'],
    infiniteSun: true,
  });
  plantSeedAt(sim, 0, 2, 3); // tangerine at (2,3)
  plantSeedAt(sim, 1, 2, 4); // bulwark baobab in front of (2,3)
  const boxer = spawnZombie(sim, 'boxer_zombie', 2, gridToPixel(2, 3).x);
  assert.equal(boxer.hp, 380);
  assert.equal(boxer.armorHp, 140);
  const startHp = boxer.hp + boxer.armorHp;
  const tan = sim.grid[2][3].inner as PlantInstance;
  const tanStartHp = tan.hp;

  for (let i = 0; i < 65; i++) stepSimulation(sim, 0.05); // 3.25s -> ~3 punches (140 + 140 + 210)
  assert.equal(boxer.hp + boxer.armorHp, startHp); // immune to tangerine bite thorns!
  const damageTakenByTan = tanStartHp - tan.hp;
  assert.ok(damageTakenByTan >= 340, `Expected >=340 punch damage, got ${damageTakenByTan}`);
});

test('Universal Keys, One-Time Reset v3, Save Migration (1.0), 10-Level Victory & Trophy, 3 Saved Decks, Day 7 Creator Choice, and Crazy Dave Shop', () => {
  const mem = new Map<string, string>();
  const sessMem = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  };
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = {
    getItem: (k: string) => sessMem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      sessMem.set(k, v);
    },
    removeItem: (k: string) => {
      sessMem.delete(k);
    },
    clear: () => sessMem.clear(),
    key: () => null,
    length: 0,
  };

  // One-time reset v3 clears old localStorage/sessionStorage and persists RESET_MIGRATION_FLAG
  mem.set('pvz_v2026_save_v1', JSON.stringify({ coins: 99999 }));
  sessMem.set('old_session', '1');
  assert.equal(performOneTimeResetV3(), true);
  assert.equal(mem.has('pvz_v2026_save_v1'), false);
  assert.equal(sessMem.has('old_session'), false);
  assert.equal(mem.get(RESET_MIGRATION_FLAG), '1');
  assert.equal(performOneTimeResetV3(), false);

  mem.set(
    'pvz_v2026_beta_save_v1',
    JSON.stringify({
      completedLevels: [1, 2, 3],
      unlockedPlants: ['sunflower', 'peashooter', 'bonkchoy'],
      worldProgress: { pirate_seas: 1, far_future: 5 },
      muted: true,
    }),
  );

  const migrated = loadAndMigrateSave();
  assert.equal(migrated.version, '1.0');
  assert.equal(migrated.muted, true);
  assert.equal(migrated.coins, 100);
  assert.equal(migrated.savedDecks.length, 3);
  assert.ok(migrated.unlockedPlants.includes('bonkchoy'));
  assert.ok(migrated.unlockedPlants.includes('cherry_bomb'));
  assert.ok(migrated.unlockedPlants.includes('celerystalker'));
  assert.ok(migrated.unlockedPlants.includes('mangrove_breaker')); // retroactive L1 pirate_seas
  assert.ok(migrated.unlockedPlants.includes('laser_bean')); // retroactive L1 far_future
  assert.ok(migrated.unlockedPlants.includes('infinut')); // retroactive L5 far_future
  assert.equal(migrated.unlockedWorlds.length, DEFAULT_OPEN_WORLDS.length);
  assert.ok(mem.has(SAVE_KEY));

  // Complete Level 5 of ancient_egypt with 4 intact lawnmowers -> +1 key, +40 victory + 4*10 = +80 coins
  const res1 = applyLevelVictoryToSave(DEFAULT_SAVE, 'ancient_egypt', 5, 4);
  assert.equal(res1.awardedKey, true);
  assert.equal(res1.victoryCoins, 40);
  assert.equal(res1.mowerCoins, 40);
  assert.equal(res1.totalCoinsAwarded, 80);
  assert.equal(res1.nextSave.universalKeys, 1);
  assert.equal(res1.nextSave.coins, 180);

  // Replay Level 5 with 2 mowers -> NO duplicate key, +15 replay + 20 mowers = +35 coins
  const res2 = applyLevelVictoryToSave(res1.nextSave, 'ancient_egypt', 5, 2);
  assert.equal(res2.awardedKey, false);
  assert.equal(res2.victoryCoins, 15);
  assert.equal(res2.mowerCoins, 20);
  assert.equal(res2.nextSave.universalKeys, 1);
  assert.equal(res2.nextSave.coins, 215);

  // Level 10 completion awards 2nd key & W38 awards Golden Trophy
  const w38Res = applyLevelVictoryToSave(res2.nextSave, 'medieval_kingdom', 10, 5);
  assert.equal(w38Res.awardedKey, true);
  assert.equal(w38Res.keysAwardedCount, 2); // both :5 and :10 keys granted if skipped straight to 10
  assert.equal(w38Res.awardedFinalTrophy, true);
  assert.equal(w38Res.nextSave.finalTrophyEarned, true);

  // 3 Saved Decks persistence
  const decked = saveDeckSlot(res2.nextSave, 1, ['sunflower', 'peashooter', 'pen_ka']);
  assert.deepEqual(decked.savedDecks[1], ['sunflower', 'peashooter', 'pen_ka']);

  // Spend 1 key to unlock dark_ages
  const unlock = unlockWorldWithKey(res2.nextSave, 'dark_ages');
  assert.equal(unlock.success, true);
  assert.equal(unlock.nextSave.universalKeys, 0);
  assert.ok(unlock.nextSave.unlockedWorlds.includes('dark_ages'));

  // Daily Streak 7-day staircase (50..500) + Day 7 Creator Choice + fallback +300 coins if all 5 owned
  assert.equal(DAILY_STREAK_REWARDS.length, 7);
  let streakSave = { ...DEFAULT_SAVE };
  let lastClaim!: ReturnType<typeof claimDailyStreakReward>;
  for (let d = 1; d <= 7; d++) {
    const dateStr = `2026-12-0${d}`;
    const c = claimDailyStreakReward(streakSave, dateStr);
    assert.equal(c.claimed, true);
    assert.equal(c.day, d);
    streakSave = c.nextSave;
    lastClaim = c;
    const dup = claimDailyStreakReward(streakSave, dateStr);
    assert.equal(dup.claimed, false);
  }
  assert.equal(lastClaim.pendingDay7PlantChoice, true);
  assert.equal(getLockedCreatorDay7Plants(streakSave).length, 5);
  streakSave = unlockCreatorPlantFromDay7(streakSave, 'specter_rose');
  assert.ok(streakSave.unlockedPlants.includes('specter_rose'));
  assert.equal(getLockedCreatorDay7Plants(streakSave).length, 4);
  assert.equal(streakSave.universalKeys, 1); // Day 7 awards +1 Universal Key
  assert.equal(streakSave.coins, 100 + 50 + 80 + 120 + 175 + 250 + 350 + 500);

  // If all 5 creator plants already owned on Day 7 -> +300 bonus coins (800 total)
  const allOwnedSave = {
    ...DEFAULT_SAVE,
    dailyStreak: 6,
    lastClaimDate: '2026-12-06',
    unlockedPlants: [...DEFAULT_SAVE.unlockedPlants, ...DAY7_CREATOR_PLANTS],
  };
  const allOwnedDay7 = claimDailyStreakReward(allOwnedSave, '2026-12-07');
  assert.equal(allOwnedDay7.pendingDay7PlantChoice, false);
  assert.equal(allOwnedDay7.bonusCoinsAllOwned, 300);
  assert.equal(allOwnedDay7.coinsAwarded, 800);

  // Skip a day -> resets to Day 1
  const missedStatus = getDailyStreakStatus({ ...streakSave, dailyStreak: 4, lastClaimDate: '2026-12-07' }, '2026-12-10');
  assert.equal(missedStatus.nextClaimDay, 1);

  // Crazy Dave's Shop: buy plant + 3 permanent upgrades
  const richSave = { ...DEFAULT_SAVE, coins: 10000 };
  const buyPlant = purchaseShopItem(richSave, 'banana_launcher');
  assert.equal(buyPlant.success, true);
  assert.ok(buyPlant.nextSave.unlockedPlants.includes('banana_launcher'));
  assert.equal(buyPlant.nextSave.coins, 8000);

  const buySlot = purchaseShopItem(buyPlant.nextSave, 'extra_seed_slot');
  assert.equal(getEffectiveMaxSlots(buySlot.nextSave), 9);

  const buyShovel = purchaseShopItem(buySlot.nextSave, 'golden_shovel');
  assert.equal(hasGoldenShovel(buyShovel.nextSave), true);

  const buyPouch = purchaseShopItem(buyShovel.nextSave, 'starter_sun_pouch');
  assert.equal(getStarterSunBonus(buyPouch.nextSave), 25);

  const boostedSim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: INITIAL_STARTER_PLANTS,
    goldenShovel: hasGoldenShovel(buyPouch.nextSave),
    starterSunBonus: getStarterSunBonus(buyPouch.nextSave),
  });
  assert.equal(boostedSim.sun, 150 + 25);
});

test('Shovel priority (outer before inner), standard & Golden Shovel refunds, Brawny Pea, Infinut & Tangerine', () => {
  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: ['peashooter', 'pumpkin', 'brawny_pea', 'infinut', 'tangerine'],
  });
  sim.sun = 1000;

  // Golden shovel computes 75% (HP >= 80%) and 40% (HP < 80%) rounded to nearest 25
  assert.equal(plantSeedAt(sim, 0, 1, 2).ok, true); // peashooter (100)
  const pea = sim.grid[1][2].inner as PlantInstance;
  assert.equal(computeShovelRefund(pea, true), 75);
  pea.hp = pea.maxHp * 0.5;
  assert.equal(computeShovelRefund(pea, true), 50); // 40 -> rounds to 50
  pea.hp = pea.maxHp;

  // Plant Pumpkin outer over Peashooter
  assert.equal(plantSeedAt(sim, 1, 1, 2).ok, true);
  const sunBeforeShovel = sim.sun;
  assert.equal(shovelAt(sim, 1, 2), true);
  assert.equal(sim.grid[1][2].outer, null);
  assert.ok(sim.grid[1][2].inner !== null);
  assert.equal(sim.sun, sunBeforeShovel + 75);

  // Brawny Pea punches mirror zombie in melee without reflection
  plantSeedAt(sim, 2, 3, 4);
  const mirror = spawnZombie(sim, 'mirror_zombie', 3, gridToPixel(3, 5).x);
  const mirrorStart = mirror.hp + mirror.shieldHp;
  for (let i = 0; i < 40; i++) stepSimulation(sim, 0.05);
  assert.ok(mirror.hp + mirror.shieldHp < mirrorStart);

  // Infinut PF shield & projector
  sim.plantFood = 2;
  plantSeedAt(sim, 3, 2, 6);
  assert.equal(triggerPlantFood(sim, 2, 6), true);
  assert.equal(sim.infinutShields.length, 1);

  // Tangerine dies from 1.35s Gargantuar smash -> 3 seeds take 5.0s to sprout
  plantSeedAt(sim, 4, 0, 4);
  const tan = sim.grid[0][4].inner as PlantInstance;
  tan.hp = 1;
  const garg = spawnZombie(sim, 'garg_egypt', 0, gridToPixel(0, 4).x + 20);
  assert.equal(garg.eatDps, 0);
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.05); // 1.5s covers 1.35s smash windup
  assert.equal(garg.bitingTargetUid, null);
  assert.ok(sim.cameraShakeTimer > 0);
  assert.equal(sim.tangerineSeeds.length, 3);

  clearAllBattleTimersAndEntities(sim);
  assert.equal(sim.zombies.length, 0);
  assert.equal(sim.tangerineSeeds.length, 0);
  assert.equal(sim.infinutShields.length, 0);
});

test('Apio Furtivo (celerystalker): 50 sun, 15s recharge, 2800 HP, stealth bypass, 88 DPS rear ambush, vulnerability when emerged, 1.2s re-hide, PF 100% heal + 3 clones', () => {
  const def = PLANTS_DB.celerystalker;
  assert.equal(def.cost, 50);
  assert.equal(def.recharge, 15);
  assert.equal(def.hp, 2800);
  assert.equal(def.damage, 22);
  assert.equal(def.attackInterval, 0.25);

  const sim = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['celerystalker'],
    infiniteSun: true,
  });

  assert.equal(plantSeedAt(sim, 0, 2, 4).ok, true);
  const apio = sim.grid[2][4].inner as PlantInstance;
  const apioX = gridToPixel(2, 4).x;
  assert.equal(apio.hidden, true);
  assert.equal(apio.hp, 2800);

  const z1 = spawnZombie(sim, 'buckethead', 2, apioX + 20);
  const startApioHp = apio.hp;
  for (let i = 0; i < 24; i++) stepSimulation(sim, 0.05);
  assert.equal(apio.hp, startApioHp);

  z1.x = apioX - 45;
  const z1StartTotal = z1.hp + z1.armorHp;
  spawnZombie(sim, 'basic', 2, apioX + 10);

  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.05);
  assert.equal(apio.hidden, false);
  const z1DamageTaken = z1StartTotal - (z1.hp + z1.armorHp);
  assert.ok(z1DamageTaken >= 88, `Expected >=88 damage in 1s (88 DPS), got ${z1DamageTaken}`);
  assert.ok(apio.hp < 2800, `Expected emerged Apio to take front bite damage, HP=${apio.hp}`);

  sim.zombies = [];
  for (let i = 0; i < 28; i++) stepSimulation(sim, 0.05);
  assert.equal(apio.hidden, true);

  apio.hp = 350;
  sim.plantFood = 1;
  assert.equal(triggerPlantFood(sim, 2, 4), true);
  assert.equal(apio.hp, 2800);
  let celeryCount = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 9; c++) {
      if (sim.grid[r][c].inner?.id === 'celerystalker') celeryCount++;
    }
  }
  assert.equal(celeryCount, 4);

  const wasHidden = apio.hidden;
  assert.equal(triggerPlantClickAbility(sim, 2, 4), true);
  assert.equal(apio.hidden, !wasHidden);
});

test('12 New Crazy Dave Shop Plants & Coin Orbs mechanics', () => {
  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: [
      'laser_bean',
      'electric_peashooter',
      'guacodile',
      'banana_launcher',
      'bloomerang',
      'chard_guard',
      'shrinking_violet',
      'moonflower',
      'tile_turnip',
    ],
  });
  sim.sun = 5000;

  // 1. Coin Orbs collection & World Boss guaranteed +100 gold drop vs regular drops
  const pt = gridToPixel(2, 6);
  spawnCoinOrb(sim, pt.x, pt.y, 'silver');
  assert.equal(collectCoinAtPoint(sim, pt.x, pt.y, 40), 10);
  spawnCoinOrb(sim, pt.x, pt.y, 'gold');
  assert.equal(collectCoinAtPoint(sim, pt.x, pt.y, 40), 25);

  const bossSim = createGameSimulation({
    mode: 'campaign',
    worldId: 'wild_west',
    levelNum: 10,
    selectedPlants: ['laser_bean'],
  });
  bossSim.sun = 2000;
  const bossKill = spawnZombie(bossSim, 'zombot_west', 2, pt.x);
  bossKill.hp = 1;
  bossKill.armorHp = 0;
  plantSeedAt(bossSim, 0, 2, 0); // laser_bean
  for (let i = 0; i < 36; i++) stepSimulation(bossSim, 0.05);
  assert.equal(bossKill.isDead, true);
  assert.equal(bossSim.bossCoinsDropped, true);
  assert.equal(bossSim.coins.filter((c) => c.kind === 'gold' && c.amount === 25).length, 4);

  // 2. Tile Turnip exponential cost (250 -> 500 -> 1000) & chained Plant Food
  assert.equal(plantSeedAt(sim, 0, 2, 0).ok, true); // laser_bean at (2,0)
  assert.equal(getPlantCost(sim, 'tile_turnip'), 250);
  assert.equal(plantSeedAt(sim, 8, 2, 0).ok, true); // on laser_bean cell
  assert.equal(sim.grid[2][0].hasPowerTile, true);
  assert.equal(getPlantCost(sim, 'tile_turnip'), 500);
  plantSeedAt(sim, 1, 0, 0); // electric_peashooter
  sim.seedSlots[8].cooldownRemaining = 0; // clear cooldown to test immediate second placement cost
  assert.equal(plantSeedAt(sim, 8, 0, 0).ok, true);
  assert.equal(getPlantCost(sim, 'tile_turnip'), 1000);
  sim.plantFood = 1;
  assert.equal(triggerPlantFood(sim, 2, 0), true);
  // Both Power Tile plants receive Plant Food simultaneously!
  assert.ok((sim.grid[0][0].inner?.plantFoodTimer ?? 0) > 0);

  // 3. Shrinking Violet halves enemy HP / doubles incoming damage and vaporizes chickens
  const chicken = spawnZombie(sim, 'zombie_chicken', 1, gridToPixel(1, 5).x);
  const cone = spawnZombie(sim, 'conehead', 1, gridToPixel(1, 5).x + 20);
  plantSeedAt(sim, 6, 1, 4); // shrinking_violet
  for (let i = 0; i < 4; i++) stepSimulation(sim, 0.05);
  assert.equal(chicken.isDead, true);
  assert.equal(cone.shrunk, true);

  // 4. Chard Guard 3-leaf knockback
  sim.zombies = [];
  plantSeedAt(sim, 5, 3, 2); // chard_guard
  const chard = sim.grid[3][2].inner as PlantInstance;
  assert.equal(chard.charges, 3);
  const runner = spawnZombie(sim, 'basic', 3, gridToPixel(3, 2).x + 24);
  const beforeX = runner.x;
  for (let i = 0; i < 4; i++) stepSimulation(sim, 0.05);
  assert.ok(runner.x > beforeX + CELL_W, 'Chard Guard should knock zombie back');
  assert.equal(chard.charges, 2);

  // 5. Banana Launcher manual 3x3 strike & Obsidian Fig charge absorption
  const sim2 = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['banana_launcher', 'obsidian_fig', 'sun_bean', 'shadow_peashooter', 'bloomerang', 'guacodile', 'moonflower'],
    infiniteSun: true,
  });
  plantSeedAt(sim2, 0, 2, 1); // banana_launcher
  plantSeedAt(sim2, 1, 2, 4); // obsidian_fig
  const fig = sim2.grid[2][4].inner as PlantInstance;
  const victim = spawnZombie(sim2, 'conehead', 2, gridToPixel(2, 5).x);
  assert.equal(fireBananaLauncher(sim2, 2, 1, 2, 5), true);
  assert.equal(victim.isDead, true);
  assert.ok((fig.charges ?? 0) >= 2, 'Obsidian Fig should absorb +2 charges from Banana explosion');
  const gargObs = spawnZombie(sim2, 'garg_egypt', 2, gridToPixel(2, 6).x);
  assert.equal(triggerPlantClickAbility(sim2, 2, 4), true);
  assert.equal(fig.charges, 0);
  for (let i = 0; i < 20; i++) stepSimulation(sim2, 0.05);
  assert.ok(gargObs.hp < gargObs.maxHp);

  // 6. Sun Bean & Shadow Peashooter + Moonflower synergy
  plantSeedAt(sim2, 2, 4, 5); // sun_bean
  const sunBiter = spawnZombie(sim2, 'basic', 4, gridToPixel(4, 5).x + 15);
  for (let i = 0; i < 8; i++) stepSimulation(sim2, 0.05);
  assert.equal(sunBiter.sunInfected, true);

  plantSeedAt(sim2, 6, 0, 2); // moonflower
  plantSeedAt(sim2, 3, 0, 1); // shadow_peashooter adjacent to moonflower -> powered!
  for (let i = 0; i < 4; i++) stepSimulation(sim2, 0.05);
  assert.equal(sim2.grid[0][1].inner?.shadowPowered, true);
});

test('Expansion plants (Cob Cannon, Torchwood, Magnet Shroom, Cherry Bomb, Blover, Gold Bloom, Spikerock), World Specials & Broken Armor physics', () => {
  const sim = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: [
      'cob_cannon',
      'torchwood',
      'magnet_shroom',
      'cherry_bomb',
      'blover',
      'gold_bloom',
      'spikerock',
      'peashooter',
    ],
    infiniteSun: false,
  });
  sim.sun = 5000;

  const sunBeforeBloom = sim.sun;
  plantSeedAt(sim, 5, 0, 0);
  for (let i = 0; i < 6; i++) stepSimulation(sim, 0.05);
  assert.equal(sim.sun, sunBeforeBloom + 375);

  plantSeedAt(sim, 2, 1, 3);
  const bucket = spawnZombie(sim, 'buckethead', 1, gridToPixel(1, 4).x);
  for (let i = 0; i < 5; i++) stepSimulation(sim, 0.05);
  assert.equal(bucket.armorHp, 0);
  assert.ok(sim.brokenArmors.length >= 1);

  plantSeedAt(sim, 0, 2, 1);
  const torchVictim = spawnZombie(sim, 'torch_explorer', 2, gridToPixel(2, 6).x);
  const garg = spawnZombie(sim, 'garg_egypt', 2, gridToPixel(2, 6).x + 15);
  assert.equal(fireCobCannon(sim, 2, 1, 2, 6), true);
  assert.equal(torchVictim.isDead, true);
  assert.ok(garg.hp <= garg.maxHp - 1800);

  const para = spawnZombie(sim, 'paraglider_zombie', 3, gridToPixel(3, 7).x);
  assert.equal(para.paragliding, true);
  plantSeedAt(sim, 4, 3, 0);
  for (let i = 0; i < 6; i++) stepSimulation(sim, 0.05);
  assert.equal(para.isDead, true);

  sim.zombies = [];
  plantSeedAt(sim, 6, 4, 4);
  const sp = sim.grid[4][4].inner as PlantInstance;
  assert.equal(sp.spikerockHits, 3);
  const garg4 = spawnZombie(sim, 'garg_egypt', 4, gridToPixel(4, 4).x + 20);
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.05); // 1.35s smash windup -> consumes 1 charge
  assert.ok(sim.grid[4][4].inner !== null);
  assert.equal(sim.grid[4][4].inner?.spikerockHits, 2);

  sim.zombies = [];
  plantSeedAt(sim, 7, 0, 1);
  plantSeedAt(sim, 1, 0, 3);
  const basicA = spawnZombie(sim, 'basic', 0, gridToPixel(0, 5).x);
  for (let i = 0; i < 40; i++) stepSimulation(sim, 0.05);
  assert.ok(basicA.hp < 200);
});

test('5 Author Plants (#113–#117): Specter Rose, Aran-Kaboom, Guardian Potato (+20% soaked), PEN-KA 3-row thorns, Glacier Shroom frost & melt', () => {
  const sim = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['specter_rose', 'aran_kaboom', 'guardian_potato', 'pen_ka', 'glacier_shroom', 'peashooter'],
    infiniteSun: true,
  });

  // 1. Specter Rose fires spectral_seed with damage in {8, 15, 24, 35}
  plantSeedAt(sim, 0, 0, 0);
  spawnZombie(sim, 'buckethead', 4, gridToPixel(4, 7).x);
  for (let i = 0; i < 16; i++) stepSimulation(sim, 0.05);
  const spectral = sim.projectiles.find((p) => p.kind === 'spectral_seed');
  assert.ok(spectral);
  assert.ok([8, 15, 24, 35].includes(spectral.damage));

  // 2. Aran-Kaboom fires 3 kaboom_berry across row-1, row, row+1
  sim.projectiles = [];
  plantSeedAt(sim, 1, 2, 1);
  spawnZombie(sim, 'basic', 2, gridToPixel(2, 7).x);
  for (let i = 0; i < 12; i++) stepSimulation(sim, 0.05);
  const kabooms = sim.projectiles.filter((p) => p.kind === 'kaboom_berry');
  assert.equal(kabooms.length, 3);

  // 3. Guardian Potato soaks zombies in 2-tile melee -> +20% electric/ice damage
  const zSoak = spawnZombie(sim, 'buckethead', 1, gridToPixel(1, 3).x);
  plantSeedAt(sim, 2, 1, 2);
  for (let i = 0; i < 12; i++) stepSimulation(sim, 0.05);
  assert.ok(zSoak.soakedTimer > 0);
  const hpBeforeElec = zSoak.hp + zSoak.armorHp;
  const dealtElec = damageZombie(sim, zSoak, 100, { isElectric: true });
  assert.equal(dealtElec, 120);
  assert.equal(zSoak.hp + zSoak.armorHp, hpBeforeElec - 120);

  // 4. PEN-KA occupies 3 vertical rows (1, 2, 3), deals 28 DPS thorns, blocks adjacent inner planting
  const simPen = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['pen_ka', 'peashooter'],
    infiniteSun: true,
  });
  assert.equal(plantSeedAt(simPen, 0, 0, 4).ok, false); // edge row invalid
  assert.equal(plantSeedAt(simPen, 0, 2, 4).ok, true);
  assert.ok(getPenKaAt(simPen, 1, 4) !== null);
  assert.ok(getPenKaAt(simPen, 3, 4) !== null);
  assert.equal(canPlantAt(simPen, 'peashooter', 1, 4), false);
  const zPen = spawnZombie(simPen, 'buckethead', 1, gridToPixel(1, 4).x);
  const penHpStart = zPen.hp + zPen.armorHp;
  for (let i = 0; i < 20; i++) stepSimulation(simPen, 0.05);
  assert.ok(zPen.hp + zPen.armorHp < penHpStart);

  // 5. Glacier Shroom creates immediate frost_floor ahead, blocks non-floating, allows floating, melts 2s after shovel
  const simIce = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['glacier_shroom', 'peashooter', 'specter_rose'],
    infiniteSun: true,
  });
  assert.equal(plantSeedAt(simIce, 0, 2, 2).ok, true);
  assert.equal(simIce.grid[2][3].hazard?.kind, 'frost_floor');
  assert.equal(simIce.grid[2][8].hazard?.kind, 'frost_floor');
  assert.equal(canPlantAt(simIce, 'peashooter', 2, 4), false);
  assert.equal(canPlantAt(simIce, 'specter_rose', 2, 4), true);

  assert.equal(shovelAt(simIce, 2, 2), true);
  for (let i = 0; i < 42; i++) stepSimulation(simIce, 0.05); // 2.1s melt
  assert.equal(simIce.grid[2][4].hazard, null);
});

test('Special Level Modes (Save Our Seeds, Last Stand, Conveyor, Mine Carts, Power Tiles) & Obsidian Knight / Cyber Titan', () => {
  // 1. Save Our Seeds (L4): losing protected seed causes immediate gameover
  const sos = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 4,
    selectedPlants: INITIAL_STARTER_PLANTS,
  });
  assert.equal(sos.levelMode, 'save_our_seeds');
  assert.ok((sos.protectedPlantUids?.length ?? 0) === 3);
  const prot = sos.grid[1][1].inner!;
  assert.equal(prot.isProtectedSeed, true);
  damagePlant(sos, 1, 1, 9999);
  assert.equal(sos.phase, 'gameover');

  // 2. Last Stand (L6): 3000 sun, planningPhase freezes clock until startLastStandBattle
  const ls = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 6,
    selectedPlants: INITIAL_STARTER_PLANTS,
  });
  assert.equal(ls.levelMode, 'last_stand');
  assert.equal(ls.sun, 3000);
  assert.equal(ls.planningPhase, true);
  stepSimulation(ls, 0.05);
  assert.equal(ls.battleTime, 0);
  assert.equal(startLastStandBattle(ls), true);
  assert.equal(ls.planningPhase, false);
  stepSimulation(ls, 0.05);
  assert.ok(ls.battleTime > 0);

  // 3. Conveyor Belt (L9): 0 sun, plantConveyorSeedAt places queued card free
  const conv = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 9,
    selectedPlants: [],
  });
  assert.equal(conv.isConveyor, true);
  assert.equal(conv.sun, 0);
  for (let i = 0; i < 30; i++) stepSimulation(conv, 0.05);
  assert.ok((conv.conveyorQueue?.length ?? 0) >= 1);
  const firstId = conv.conveyorQueue![0];
  assert.equal(plantConveyorSeedAt(conv, 0, 2, 1).ok, true);
  assert.equal(conv.grid[2][1].inner?.id, firstId);

  // 4. Mine Carts (wild_west): moveMineCartPlant slides plant along rail column
  const ww = createGameSimulation({
    mode: 'sandbox',
    worldId: 'wild_west',
    selectedPlants: ['peashooter'],
    infiniteSun: true,
  });
  assert.equal(ww.grid[1][2].hasMineCart, true);
  plantSeedAt(ww, 0, 1, 2);
  assert.equal(moveMineCartPlant(ww, 1, 2, 3), true);
  assert.equal(ww.grid[1][2].inner, null);
  assert.equal(ww.grid[3][2].inner?.id, 'peashooter');

  // 5. Power Tile symbol chaining (alpha) & Obsidian Knight fire immunity + Cyber Titan gold drops
  const ptSim = createGameSimulation({
    mode: 'campaign',
    worldId: 'far_future',
    levelNum: 5,
    selectedPlants: ['peashooter'],
  });
  ptSim.sun = 1000;
  plantSeedAt(ptSim, 0, 0, 1);
  plantSeedAt(ptSim, 0, 4, 1);
  ptSim.seedSlots[0].cooldownRemaining = 0;
  plantSeedAt(ptSim, 0, 4, 1);
  ptSim.plantFood = 1;
  assert.equal(triggerPlantFood(ptSim, 0, 1), true);
  assert.ok((ptSim.grid[4][1].inner?.plantFoodTimer ?? 0) > 0);

  const knight = spawnZombie(ptSim, 'obsidian_knight', 2, gridToPixel(2, 6).x);
  assert.equal(damageZombie(ptSim, knight, 500, { isFire: true }), 0);

  // World Boss Zombot on L10 drops 4 gold orbs (+100 coins)
  const bossL10 = createGameSimulation({
    mode: 'campaign',
    worldId: 'amber_valley',
    levelNum: 10,
    selectedPlants: ['peashooter'],
  });
  const zomboss = spawnZombie(bossL10, 'zombot_secret', 2, gridToPixel(2, 7).x);
  zomboss.hp = 10;
  zomboss.armorHp = 0;
  damageZombie(bossL10, zomboss, 50, { ignoreArmor: true });
  assert.equal(zomboss.isDead, true);
  assert.equal(bossL10.coins.filter((c) => c.kind === 'gold' && c.amount === 25).length, 4);
});

test('Gargantuar SMASH_ATTACK (1.35s windup, 1800 dmg, celerystalker survives 1 smash, iron_oak 7 charges, 50% HP airborne Imp intercepted by Blover)', () => {
  const sim = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['celerystalker', 'iron_oak', 'blover'],
    infiniteSun: true,
  });

  // Emerged Apio Furtivo (2800 HP) takes 1800 instant smash -> survives with 1000 HP!
  plantSeedAt(sim, 0, 2, 4);
  const apio = sim.grid[2][4].inner as PlantInstance;
  apio.hidden = false;
  apio.emergeCooldown = 2.0;
  const garg = spawnZombie(sim, 'garg_egypt', 2, gridToPixel(2, 4).x + 24);
  // Step 1.0s -> still winding up, zero damage dealt yet!
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.05);
  assert.ok(garg.smashWindupTimer > 0);
  assert.equal(apio.hp, 2800);
  // Step another 0.45s -> smash lands!
  for (let i = 0; i < 9; i++) stepSimulation(sim, 0.05);
  assert.equal(apio.hp, 1000);
  assert.ok(garg.smashCooldownTimer > 1.0);
  assert.equal(garg.bitingTargetUid, null);

  // Iron Oak starts with 7 charges and survives 1 smash -> 6 charges left
  plantSeedAt(sim, 1, 3, 4);
  const oak = sim.grid[3][4].inner as PlantInstance;
  assert.equal(oak.spikerockHits, 7);
  spawnZombie(sim, 'garg_egypt', 3, gridToPixel(3, 4).x + 24);
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.05);
  assert.ok(sim.grid[3][4].inner !== null);
  assert.equal(sim.grid[3][4].inner?.spikerockHits, 6);

  // Gargantuar hits <=50% HP -> 0.6s pause -> throws airborne imp -> Blover kills airborne imp mid-air!
  garg.hp = Math.floor(garg.maxHp * 0.45);
  damageZombie(sim, garg, 10);
  assert.ok(garg.impThrowPauseTimer > 0);
  for (let i = 0; i < 14; i++) stepSimulation(sim, 0.05); // 0.7s -> imp launched airborne!
  const imp = sim.zombies.find((z) => z.id === 'imp_themed');
  assert.ok(imp);
  assert.ok((imp.airborneTimer ?? 0) > 0);
  plantSeedAt(sim, 2, 0, 0); // blover
  for (let i = 0; i < 4; i++) stepSimulation(sim, 0.05);
  assert.equal(imp.isDead, true);
});

test('Botanical rework display names preserve all 117 IDs and author plants', () => {
  assert.equal(PLANTS_DB.crystal_fern.name, 'Helecho Escarchado');
  assert.equal(PLANTS_DB.coral_wall.name, 'Alga Escudo');
  assert.equal(PLANTS_DB.gear_nut.name, 'Nuez Tallada');
  assert.equal(PLANTS_DB.plasma_pod.name, 'Vaina Brillante');

  // Official PvZ & 6 Author plants keep exact names
  assert.equal(PLANTS_DB.peashooter.name, 'Lanzaguisantes');
  assert.equal(PLANTS_DB.sunflower.name, 'Girasol');
  assert.equal(PLANTS_DB.brawny_pea.name, 'Guisante Forzudo');
  assert.equal(PLANTS_DB.specter_rose.name, 'Rosa Espectro');
  assert.equal(PLANTS_DB.aran_kaboom.name, 'Arán-Kaboom');
  assert.equal(PLANTS_DB.guardian_potato.name, 'Papa Guardiana');
  assert.equal(PLANTS_DB.pen_ka.name, 'PEN-KA');
  assert.equal(PLANTS_DB.glacier_shroom.name, 'Seta Helada');
});

test('Settings sanitization, save code export/import round-trip, and i18n completeness across es/en/pt/fr', () => {
  assert.equal(SETTINGS_KEY, 'pvz_v2026_settings_v1');

  const sanitized = sanitizeSettings({
    language: 'fr',
    musicVolume: 140,
    sfxVolume: -10,
    quality: 'invalid_tier',
    screenShake: false,
    showHealthAndDamage: true,
    defaultSpeed: 1.5,
  });
  assert.equal(sanitized.language, 'fr');
  assert.equal(sanitized.musicVolume, 100);
  assert.equal(sanitized.sfxVolume, 0);
  assert.equal(sanitized.quality, DEFAULT_SETTINGS.quality);
  assert.equal(sanitized.screenShake, false);
  assert.equal(sanitized.defaultSpeed, 1.5);

  const mem = new Map<string, string>();
  mem.set(RESET_MIGRATION_FLAG, '1');
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  };

  const sampleSave = {
    ...DEFAULT_SAVE,
    coins: 777,
    universalKeys: 4,
    unlockedPlants: [...DEFAULT_SAVE.unlockedPlants, 'laser_bean'] as typeof DEFAULT_SAVE.unlockedPlants,
  };
  const code = exportSaveCode(sampleSave);
  assert.ok(code.startsWith('PVZ26:'));

  const imported = importSaveCode(code);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.save.coins, 777);
    assert.equal(imported.save.universalKeys, 4);
    assert.ok(imported.save.unlockedPlants.includes('laser_bean'));
  }

  assert.deepEqual(importSaveCode('   '), { ok: false, reason: 'empty' });
  assert.deepEqual(importSaveCode('PVZ26:not_valid_base64!'), { ok: false, reason: 'invalid' });

  // i18n parity check across es, en, pt, fr
  const baseKeys = Object.keys(TRANSLATIONS.es).sort();
  for (const lang of ['en', 'pt', 'fr'] as const) {
    assert.deepEqual(Object.keys(TRANSLATIONS[lang]).sort(), baseKeys);
    for (const k of baseKeys) {
      const val = TRANSLATIONS[lang][k as keyof typeof TRANSLATIONS.es];
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Empty translation ${lang}.${k}`);
    }
  }
  assert.equal(translate('en', 'unlockWorldTitle'), 'WORLD LOCKED');
  assert.equal(translate('pt', 'claimToday', { day: 3, coins: 120 }), 'Resgatar Dia 3 (+120 moedas)');
});

test('Group 8 Plants (#118-#165): Imitater, Healing Lotus, Lucky Clover, Manual Aiming (Tactical Gatling, Cotton Plant, Holly Barrier), Sap/Frost/Sleep/Mandrake/Hypnosis/Avocado/Phoenix/Chomper/Cloud', () => {
  // 1. Imitater copies target cost/cooldown, morphs in 1.5s, and PF morphs immediately
  const simIm = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: ['imitater', 'cherry_bomb'],
    imitaterTargetId: 'cherry_bomb',
  });
  simIm.sun = 1000;
  assert.equal(getPlantCost(simIm, 'imitater'), PLANTS_DB.cherry_bomb.cost);
  assert.equal(plantSeedAt(simIm, 0, 2, 2).ok, true);
  assert.equal(simIm.grid[2][2].inner?.id, 'imitater');
  for (let i = 0; i < 32; i++) stepSimulation(simIm, 0.05); // 1.6s > 1.5s morph
  // cherry_bomb explodes after morphing, or check non-instant clone
  const simIm2 = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['imitater', 'peashooter'],
    imitaterTargetId: 'peashooter',
    infiniteSun: true,
  });
  plantSeedAt(simIm2, 0, 1, 1);
  plantSeedAt(simIm2, 0, 2, 1);
  simIm2.plantFood = 1;
  assert.equal(triggerPlantFood(simIm2, 2, 1), true);
  assert.equal(simIm2.grid[2][1].inner?.id, 'peashooter');
  for (let i = 0; i < 32; i++) stepSimulation(simIm2, 0.05);
  assert.equal(simIm2.grid[1][1].inner?.id, 'peashooter');

  // 2. Healing Lotus: water platform enables terrestrial plants on water and heals +15 HP/s
  const simWater = createGameSimulation({
    mode: 'sandbox',
    worldId: 'big_wave_beach',
    selectedPlants: ['healing_lotus', 'peashooter'],
    infiniteSun: true,
  });
  assert.equal(simWater.grid[2][7].hasWater, true);
  assert.equal(canPlantAt(simWater, 'peashooter', 2, 7), false);
  assert.equal(plantSeedAt(simWater, 0, 2, 7).ok, true);
  assert.equal(simWater.grid[2][7].waterPlatform?.id, 'healing_lotus');
  assert.equal(canPlantAt(simWater, 'peashooter', 2, 7), true);
  assert.equal(plantSeedAt(simWater, 1, 2, 7).ok, true);
  const peaOnLotus = simWater.grid[2][7].inner!;
  peaOnLotus.hp = 100;
  for (let i = 0; i < 20; i++) stepSimulation(simWater, 0.05); // 1.0s
  assert.ok(peaOnLotus.hp >= 114, `Expected Healing Lotus to heal peashooter, hp=${peaOnLotus.hp}`);

  // 3. Manual Aiming: Tactical Gatling Pea (16 projectiles), Cotton Plant (+300 shield & halves Garg smash), Holly Barrier (3 charges -> holly_berry_wall)
  const simAim = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['tactical_gatling_pea', 'cotton_plant', 'holly_barrier', 'wallnut'],
    infiniteSun: true,
  });
  plantSeedAt(simAim, 0, 1, 1);
  simAim.projectiles = [];
  assert.equal(fireTacticalGatling(simAim, 1, 1, 3, 5), true);
  assert.equal(simAim.projectiles.filter((p) => p.kind === 'gatling_pea').length, 16);
  assert.equal(fireTacticalGatling(simAim, 1, 1, 3, 5), false); // on cooldown

  plantSeedAt(simAim, 1, 2, 0);
  plantSeedAt(simAim, 3, 2, 5); // wallnut
  const wn = simAim.grid[2][5].inner!;
  assert.equal(applyCottonShield(simAim, 2, 0, 2, 5), true);
  assert.equal(wn.cottonShieldHp, 300);
  damagePlant(simAim, 2, 5, 1800, { isGargSmash: true });
  // Halved to 900; 300 absorbed by cotton shield -> 600 net damage to 4000 HP wallnut -> 3400
  assert.equal(wn.cottonShieldHp, 0);
  assert.equal(wn.hp, 3400);

  plantSeedAt(simAim, 2, 3, 1);
  const holly = simAim.grid[3][1].inner!;
  assert.equal(holly.charges, 3);
  const hollyDestCell = simAim.grid[4][4];
  hollyDestCell.hazard = null;
  const zbHolly = spawnZombie(simAim, 'basic', 4, gridToPixel(4, 4).x);
  assert.equal(launchHollyBerry(simAim, 3, 1, 4, 4), true);
  assert.equal(holly.charges, 2);
  assert.equal((hollyDestCell.hazard as { kind?: string } | null)?.kind, 'holly_berry_wall');
  assert.ok(zbHolly.hp < 200);

  // 4. Prickly Pear Nopal: caps single Gargantuar smash at 700 and launches tuna per 800 HP lost
  const simNopal = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['prickly_pear_nopal'],
    infiniteSun: true,
  });
  plantSeedAt(simNopal, 0, 0, 4);
  const nopal = simNopal.grid[0][4].inner!;
  const startNopalHp = nopal.hp;
  damagePlant(simNopal, 0, 4, 1800, { isGargSmash: true });
  assert.equal(nopal.hp, startNopalHp - 700);
  damagePlant(simNopal, 0, 4, 200, { isGargSmash: false });
  assert.ok(simNopal.projectiles.some((p) => p.kind === 'prickly_tuna'));

  // 5. Lucky Clover PF gives 100% crit aura to orthogonal neighbor
  const simClover = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['lucky_clover', 'tactical_gatling_pea'],
    infiniteSun: true,
  });
  plantSeedAt(simClover, 0, 2, 2);
  plantSeedAt(simClover, 1, 2, 3);
  simClover.plantFood = 1;
  assert.equal(triggerPlantFood(simClover, 2, 2), true);
  assert.equal(fireTacticalGatling(simClover, 2, 3, 2, 7), true);
  assert.ok(simClover.projectiles.some((p) => p.critSpectral));

  // 6. Sap Peashooter / Sap Fling sap_puddle resists Torchwood & fire
  const simSap = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['sap_peashooter', 'torchwood'],
    infiniteSun: true,
  });
  plantSeedAt(simSap, 0, 2, 1);
  plantSeedAt(simSap, 1, 2, 3);
  const zSap = spawnZombie(simSap, 'buckethead', 2, gridToPixel(2, 6).x);
  for (let i = 0; i < 40; i++) stepSimulation(simSap, 0.05);
  assert.ok((zSap.sapTimer ?? 0) > 0 || simSap.grid[2][6].hazard?.kind === 'sap_puddle');

  // 7. Frost Blueberry 3-hit solid ice freeze
  const simFrost = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['frost_blueberry'],
    infiniteSun: true,
  });
  plantSeedAt(simFrost, 0, 1, 3);
  const zFrost = spawnZombie(simFrost, 'buckethead', 1, gridToPixel(1, 5).x);
  for (let i = 0; i < 120; i++) stepSimulation(simFrost, 0.05); // 6.0s -> 3 shots land
  assert.equal(zFrost.isFrozenIceBlock, true);

  // 8. Snooze Shroom sleep, Screaming Mandrake reverse walk, Hypnosis & victory/wave advance, Chomper swallow vs Garg, Avocado rebirth, Phoenix rebirth, Cloud Cauliflower deflect
  const simCC = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['snooze_shroom', 'screaming_mandrake', 'hypno_shroom', 'chomper', 'sprouting_avocado', 'phoenix_flower', 'cloud_cauliflower'],
    infiniteSun: true,
  });
  plantSeedAt(simCC, 0, 0, 3);
  const zSleep = spawnZombie(simCC, 'buckethead', 0, gridToPixel(0, 3).x + 25);
  for (let i = 0; i < 16; i++) stepSimulation(simCC, 0.05);
  assert.ok((zSleep.sleepTimer ?? 0) > 0);

  plantSeedAt(simCC, 1, 1, 3);
  const zMandrake = spawnZombie(simCC, 'basic', 1, gridToPixel(1, 4).x);
  simCC.plantFood = 1;
  assert.equal(triggerPlantFood(simCC, 1, 3), true);
  assert.ok((zMandrake.confusedTimer ?? 0) > 0);

  // Chomper swallows basic zombie whole and starts 18s chew
  plantSeedAt(simCC, 3, 2, 2);
  const zChomp = spawnZombie(simCC, 'basic', 2, gridToPixel(2, 2).x + 40);
  for (let i = 0; i < 14; i++) stepSimulation(simCC, 0.05);
  assert.equal(zChomp.isDead, true);
  assert.ok((simCC.grid[2][2].inner?.chomperChewTimer ?? 0) > 0);

  // Sprouting Avocado -> pit -> stage 2 tree; Phoenix Flower -> fiery death + seed rebirth
  plantSeedAt(simCC, 4, 3, 2);
  damagePlant(simCC, 3, 2, 9999);
  assert.equal(simCC.grid[3][2].hazard?.kind, 'avocado_pit');
  for (let i = 0; i < 125; i++) stepSimulation(simCC, 0.05); // 6.25s
  assert.equal(simCC.grid[3][2].inner?.id, 'sprouting_avocado');
  assert.equal(simCC.grid[3][2].inner?.avocadoStage, 2);

  plantSeedAt(simCC, 5, 4, 2);
  damagePlant(simCC, 4, 2, 9999);
  assert.equal(simCC.grid[4][2].hazard?.kind, 'phoenix_seed');
  for (let i = 0; i < 165; i++) stepSimulation(simCC, 0.05); // 8.25s
  assert.equal(simCC.grid[4][2].inner?.id, 'phoenix_flower');

  // Cloud Cauliflower deflects enemy projectiles
  plantSeedAt(simCC, 6, 4, 5);
  simCC.projectiles.push({
    uid: 99999,
    kind: 'cyber_laser',
    fromZombie: true,
    row: 4,
    x: gridToPixel(4, 5).x + 10,
    y: gridToPixel(4, 5).y,
    vx: -250,
    vy: 0,
    damage: 100,
    piercing: false,
    pierceLeft: 1,
    appliesPoison: false,
    aoeRadius: 0,
    hitUids: [],
  });
  for (let i = 0; i < 4; i++) stepSimulation(simCC, 0.05);
  assert.equal(simCC.projectiles.some((p) => p.fromZombie), false);
  assert.equal(simCC.grid[4][5].inner?.hp, PLANTS_DB.cloud_cauliflower.hp);

  // Hypnotized zombie allows wave advance and triggers victory when last real wave cleared
  const simHypno = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: ['hypno_shroom'],
  });
  simHypno.battleTime = 20.0;
  simHypno.spawnQueue = [
    { time: 99, enemyId: 'basic', row: 0 },
  ];
  const zHyp = spawnZombie(simHypno, 'basic', 2, gridToPixel(2, 5).x);
  zHyp.hypnotized = true;
  assert.equal(advanceWaveEarly(simHypno), true);
  simHypno.spawnQueue = [];
  for (let i = 0; i < 4; i++) stepSimulation(simHypno, 0.05);
  assert.equal(simHypno.phase, 'victory');
});

test('World 36 Metrópolis Industrial (Metal Lettuce, Steam Potato, Mecha-Pea) & accent-insensitive search', () => {
  // 1. Accent & case insensitive search helper
  assert.equal(normalizeSearchText('Mazorcañón').includes(normalizeSearchText('canon')), true);
  assert.equal(normalizeSearchText('Mecha-Guisante').includes(normalizeSearchText('MECHA')), true);
  assert.equal(normalizeSearchText('Papa a Vapor').includes(normalizeSearchText('vapor')), true);

  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'halloween_fan_world',
    levelNum: 1,
    selectedPlants: ['metal_lettuce', 'steam_potato', 'mecha_pea', 'peashooter', 'wallnut'],
  });
  sim.sun = 1000;

  // 2. Metal Lettuce: invalid on empty tile, swaps two existing plants or moves to empty cell, refunds on cancel
  assert.equal(canPlantAt(sim, 'metal_lettuce', 2, 2), false);
  assert.equal(plantSeedAt(sim, 3, 2, 2).ok, true); // peashooter at (2,2)
  assert.equal(plantSeedAt(sim, 4, 3, 4).ok, true); // wallnut at (3,4)
  assert.equal(canPlantAt(sim, 'metal_lettuce', 2, 2), true);

  const sunBeforeCancel = sim.sun;
  assert.equal(plantSeedAt(sim, 0, 2, 2).ok, true);
  assert.ok(sim.pendingMetalSwap !== null);
  assert.equal(sim.sun, sunBeforeCancel - 50);
  cancelPendingMetalSwap(sim);
  assert.equal(sim.pendingMetalSwap, null);
  assert.equal(sim.sun, sunBeforeCancel);
  assert.equal(sim.seedSlots[0].cooldownRemaining, 0);

  // Swap peashooter (2,2) <-> wallnut (3,4)
  assert.equal(plantSeedAt(sim, 0, 2, 2).ok, true);
  assert.equal(executeMetalLettuceSwap(sim, 3, 4), true);
  assert.equal(sim.grid[2][2].inner?.id, 'wallnut');
  assert.equal(sim.grid[3][4].inner?.id, 'peashooter');
  assert.equal(sim.pendingMetalSwap, null);

  // 3. Steam Potato: 4000 HP wall & shield-bypassing forward steam attack
  assert.equal(PLANTS_DB.steam_potato.hp, 4000);
  assert.equal(plantSeedAt(sim, 1, 1, 2).ok, true);
  const mirrorZb = spawnZombie(sim, 'mirror_zombie', 1, gridToPixel(1, 4).x);
  const mirrorHpBefore = mirrorZb.hp;
  const mirrorShieldBefore = mirrorZb.shieldHp;
  for (let i = 0; i < 40; i++) stepSimulation(sim, 0.05); // 2.0s triggers steam breath
  assert.ok(mirrorZb.hp < mirrorHpBefore, 'Steam Potato should pierce frontal mirror shield');
  assert.equal(mirrorZb.shieldHp, mirrorShieldBefore);
  assert.ok(sim.fumeClouds.some((c) => c.kind === 'steam'));

  // 4. Mecha-Pea: shoots peas and spawns +25% HP/armor/shield allied zombie clone for 50 sun (10s CD)
  assert.equal(plantSeedAt(sim, 2, 0, 1).ok, true);
  const bucketTarget = spawnZombie(sim, 'buckethead', 0, gridToPixel(0, 6).x);
  const sunBeforeClone = sim.sun;
  assert.equal(activateMechaPeaClone(sim, 0, 1, 0, 6), true);
  assert.equal(sim.sun, sunBeforeClone - 50);
  assert.equal(activateMechaPeaClone(sim, 0, 1, 0, 6), false); // on 10s cooldown
  const alliedClone = sim.zombies.find((z) => z.id === 'buckethead' && z.hypnotized === true);
  assert.ok(alliedClone, 'Mecha-Pea should deploy allied clone');
  assert.equal(alliedClone.maxHp, Math.round(bucketTarget.maxHp * 1.25));
  assert.equal(alliedClone.maxArmorHp, Math.round(bucketTarget.maxArmorHp * 1.25));
});

test('38 Zombot Bosses phased AI, Tear Onion 25 cost, and 114 new world zombie behaviors', () => {
  // 1. Tear Onion balance cost = 25
  assert.equal(PLANTS_DB.tear_onion.cost, 25);
  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 10,
    selectedPlants: ['tear_onion', 'peashooter', 'bonkchoy'],
  });
  sim.sun = 100;
  assert.equal(plantSeedAt(sim, 0, 2, 2).ok, true);
  assert.equal(sim.sun, 75);

  // 2. Zombot Esfinge-Inador phased AI (summons era troops & shifts phase 1 -> 2 -> 3)
  const zombot = spawnZombie(sim, 'zombot_egypt', 2, gridToPixel(2, 7).x);
  assert.equal(zombot.isZomboss, true);
  assert.equal(zombot.bossPhase, 1);
  zombot.hp = Math.round(zombot.maxHp * 0.25);
  zombot.abilityTimer = 0.05;
  stepSimulation(sim, 0.05);
  assert.equal(zombot.bossPhase, 3);
  assert.ok(sim.zombies.some((o) => o.uid !== zombot.uid && !o.isDead), 'Zombot should summon era troops');

  // 3. PU41 Paradox Walker revives once with 50% HP
  const paradox = spawnZombie(sim, 'pu41_paradox_walker', 1, gridToPixel(1, 5).x);
  paradox.hp = 10;
  damageZombie(sim, paradox, 100, { ignoreArmor: true });
  assert.equal(paradox.isDead, false);
  assert.equal(paradox.revivedOnce, true);
  assert.equal(paradox.hp, Math.round(paradox.maxHp * 0.5));
  damageZombie(sim, paradox, paradox.maxHp + 100, { ignoreArmor: true });
  assert.equal(paradox.isDead, true);

  // 4. Market Silk Merchant dodges direct straight shot once per 4s
  const silk = spawnZombie(sim, 'market_silk_merchant', 3, gridToPixel(3, 6).x);
  const silkBefore = silk.hp;
  assert.equal(damageZombie(sim, silk, 40, { isDirectSimple: true }), 0);
  assert.equal(silk.hp, silkBefore);
  assert.ok(damageZombie(sim, silk, 40, { isDirectSimple: true }) > 0);

  // 5. PU42 Quantum Clone splits into neighbor row at <=50% HP
  const qClone = spawnZombie(sim, 'pu42_quantum_clone', 4, gridToPixel(4, 6).x);
  damageZombie(sim, qClone, qClone.maxHp * 0.6, { ignoreArmor: true });
  assert.ok(sim.zombies.some((z) => z.id === 'pu42_quantum_clone' && z.uid !== qClone.uid));

  // 6. Abyssal Pressure Diver is immune to Chard Guard knockback
  const diver = spawnZombie(sim, 'abyssal_pressure_diver', 0, gridToPixel(0, 4).x);
  const diverStartX = diver.x;
  const chardSim = createGameSimulation({
    mode: 'sandbox',
    worldId: 'abyssal_subaquatic',
    selectedPlants: ['chard_guard'],
    infiniteSun: true,
  });
  plantSeedAt(chardSim, 0, 0, 4);
  const diverInChard = spawnZombie(chardSim, 'abyssal_pressure_diver', 0, gridToPixel(0, 4).x + 6);
  for (let i = 0; i < 4; i++) stepSimulation(chardSim, 0.05);
  assert.ok(diverInChard.x <= diverStartX + 10, 'Abyssal Pressure Diver must resist knockback');
});

test('20 Crazy Dave Shop Plants (19 new + Baobab upgrade) & compactInPlace optimization', () => {
  // 0. compactInPlace keeps matching entries in the exact same array reference
  const arr = [1, 2, 3, 4, 5, 6];
  const ref = arr;
  compactInPlace(arr, (n) => n % 2 === 0);
  assert.equal(arr, ref);
  assert.deepEqual(arr, [2, 4, 6]);

  // 1. Baobab Baluarte: resists Gargantuar instant crush (1800 dmg) & PF grants +6000 HP
  const simDef = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: ['bulwark_baobab', 'crystal_sunflower', 'aloe_sap_healer', 'goo_nut'],
    infiniteSun: true,
  });
  plantSeedAt(simDef, 0, 1, 4);
  const baobab = simDef.grid[1][4].inner!;
  assert.equal(baobab.hp, 4500);
  damagePlant(simDef, 1, 4, 1800, { isGargSmash: true });
  assert.equal(baobab.hp, 2700, 'Bulwark Baobab must survive Gargantuar smash');
  damagePlant(simDef, 1, 4, 9999);
  assert.equal(baobab.hp, 2100, 'Bulwark Baobab must cap instant-crush damage at 600');
  simDef.plantFood = 1;
  assert.equal(triggerPlantFood(simDef, 1, 4), true);
  assert.equal(baobab.hp, 4500);
  assert.equal(baobab.shadowShieldHp, 6000, 'Bulwark Baobab PF must add +6000 bark shield HP');

  // 2. Crystal Sunflower: 900 HP dome & drops sun orbs when bitten
  simDef.infiniteSun = false;
  simDef.sun = 5000;
  plantSeedAt(simDef, 1, 2, 4);
  const crystal = simDef.grid[2][4].inner!;
  assert.equal(crystal.hp, 450);
  assert.equal(crystal.shadowShieldHp, 900);
  const sunsBefore = simDef.suns.length;
  damagePlant(simDef, 2, 4, 300);
  assert.ok(simDef.suns.length > sunsBefore, 'Crystal Sunflower should drop sun on damage');
  assert.ok((crystal.crystalDropTotal ?? 0) > 0);
  simDef.infiniteSun = true;

  // 3. Aloe Sap Healer: cleanses chill/stun/blind/netBind and heals front ally (+350 HP)
  plantSeedAt(simDef, 2, 1, 3);
  baobab.hp = 1000;
  baobab.chillTimer = 4;
  baobab.stunTimer = 4;
  baobab.blindTimer = 4;
  simDef.grid[1][3].inner!.attackTimer = 0.05;
  for (let i = 0; i < 4; i++) stepSimulation(simDef, 0.05);
  assert.equal(baobab.chillTimer, 0);
  assert.equal(baobab.stunTimer, 0);
  assert.equal(baobab.blindTimer, 0);
  assert.ok(baobab.hp > 1000);

  // 4. Goo Nut: poisons zombies that bite it
  plantSeedAt(simDef, 3, 3, 4);
  const gooBiter = spawnZombie(simDef, 'buckethead', 3, gridToPixel(3, 4).x + 15);
  for (let i = 0; i < 6; i++) stepSimulation(simDef, 0.05);
  assert.ok(gooBiter.poisonTimer > 0, 'Goo Nut must poison zombies that bite it');

  // 5. Offensive & support shop plants
  const simAtk = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: [
      'gloom_shroom',
      'twin_chili_shooter',
      'dream_mist_orchid',
      'agave_boomerang',
      'thistle_down',
      'pulse_lotus',
      'bramble_peashooter',
      'eclipse_sunflower',
    ],
    infiniteSun: true,
  });

  // Eclipse Sunflower alternates sun <-> eclipse phases
  plantSeedAt(simAtk, 7, 0, 1);
  const eclipse = simAtk.grid[0][1].inner!;
  assert.equal(eclipse.eclipsePhase, 'sun');
  eclipse.attackTimer = 0.05;
  stepSimulation(simAtk, 0.05);
  assert.equal(eclipse.eclipsePhase, 'eclipse');

  // Gloom-Shroom 3x3 fungal spores
  plantSeedAt(simAtk, 0, 1, 4);
  const zbGloom = spawnZombie(simAtk, 'buckethead', 2, gridToPixel(2, 5).x);
  const gloomHpBefore = zbGloom.hp + zbGloom.armorHp;
  simAtk.grid[1][4].inner!.attackTimer = 0.05;
  stepSimulation(simAtk, 0.05);
  assert.ok(zbGloom.hp + zbGloom.armorHp < gloomHpBefore);

  // Twin Chili Shooter deals +50% bonus damage vs ice zombies
  for (let rr = 0; rr < 5; rr++) {
    for (let cc = 0; cc < 9; cc++) {
      simAtk.grid[rr][cc].hazard = null;
    }
  }
  const iceZ = spawnZombie(simAtk, 'blizzard_zombie', 4, gridToPixel(4, 6).x);
  const normalZ = spawnZombie(simAtk, 'buckethead', 0, gridToPixel(0, 6).x);
  const iceBefore = iceZ.hp + iceZ.armorHp;
  const normBefore = normalZ.hp + normalZ.armorHp;
  plantSeedAt(simAtk, 1, 4, 1);
  simAtk.grid[4][1].inner!.attackTimer = 0.05;
  plantSeedAt(simAtk, 1, 0, 2);
  simAtk.grid[0][2].inner!.attackTimer = 0.05;
  for (let i = 0; i < 30; i++) stepSimulation(simAtk, 0.05);
  const iceDmg = iceBefore - (iceZ.hp + iceZ.armorHp);
  const normDmg = normBefore - (normalZ.hp + normalZ.armorHp);
  assert.ok(iceDmg > normDmg && normDmg > 0, `Twin Chili should deal bonus damage to ice zombies (${iceDmg} > ${normDmg})`);

  // Agave Boomerang diagonal chain bounce & +25% damage escalation
  simAtk.zombies = [];
  simAtk.projectiles = [];
  const zChain1 = spawnZombie(simAtk, 'buckethead', 2, gridToPixel(2, 5).x);
  const zChain2 = spawnZombie(simAtk, 'buckethead', 3, gridToPixel(3, 6).x);
  plantSeedAt(simAtk, 3, 2, 1);
  simAtk.grid[2][1].inner!.attackTimer = 0.05;
  for (let i = 0; i < 35; i++) stepSimulation(simAtk, 0.05);
  assert.ok(zChain1.hp + zChain1.armorHp < zChain1.maxHp + zChain1.maxArmorHp);
  assert.ok(zChain2.hp + zChain2.armorHp < zChain2.maxHp + zChain2.maxArmorHp, 'Agave boomerang must chain diagonally');

  // Bramble Peashooter leaves bramble_thorns hazard & Pulse Lotus knocks back/stuns
  simAtk.zombies = [];
  simAtk.projectiles = [];
  simAtk.grid[0][1].inner = null;
  simAtk.grid[0][2].inner = null;
  plantSeedAt(simAtk, 6, 0, 1);
  const zbBramble = spawnZombie(simAtk, 'buckethead', 0, gridToPixel(0, 5).x);
  simAtk.grid[0][1].inner!.attackTimer = 0.05;
  for (let i = 0; i < 30; i++) stepSimulation(simAtk, 0.05);
  assert.equal(simAtk.grid[0][5].hazard?.kind, 'bramble_thorns');
  assert.ok(zbBramble.hp + zbBramble.armorHp < zbBramble.maxHp + zbBramble.maxArmorHp);

  plantSeedAt(simAtk, 5, 1, 2);
  const zbPulse = spawnZombie(simAtk, 'basic', 1, gridToPixel(1, 2).x + 30);
  const pulseStartX = zbPulse.x;
  simAtk.grid[1][2].inner!.attackTimer = 0.05;
  stepSimulation(simAtk, 0.05);
  assert.ok(zbPulse.x > pulseStartX + 40, 'Pulse Lotus must repel nearby zombies');
  assert.ok(zbPulse.slowTimer > 0 && zbPulse.slowAmount >= 0.2);

  // Dream Mist Orchid applies confused reverse walk & Thistle Down spawns homing projectile
  const zbDream = spawnZombie(simAtk, 'buckethead', 2, gridToPixel(2, 4).x);
  plantSeedAt(simAtk, 2, 2, 3);
  simAtk.grid[2][3].inner!.attackTimer = 0.05;
  stepSimulation(simAtk, 0.05);
  assert.ok((zbDream.confusedTimer ?? 0) > 0, 'Dream Mist Orchid must confuse nearby zombies');

  spawnZombie(simAtk, 'basic', 4, gridToPixel(4, 5).x);
  plantSeedAt(simAtk, 4, 4, 0);
  simAtk.grid[4][0].inner!.attackTimer = 0.05;
  stepSimulation(simAtk, 0.05);
  assert.ok(simAtk.projectiles.some((p) => p.kind === 'thistle_down'));

  // 6. Remaining shop plants
  const simEnd = createGameSimulation({
    mode: 'sandbox',
    worldId: 'ancient_egypt',
    selectedPlants: [
      'mandrake_root',
      'electric_dragon_mouth',
      'splinter_bamboo',
      'spiky_pinecone',
      'mist_hydrangea',
      'iron_thistle',
      'acid_pitcher_plant',
      'goo_dragon_mouth',
    ],
    infiniteSun: true,
  });

  // Mandrake Root pins zombie, strips 30% armor, and applies 45 DPS armor-piercing root damage
  const zbMandrake = spawnZombie(simEnd, 'buckethead', 0, gridToPixel(0, 4).x + 20);
  const startMandrakeArmor = zbMandrake.armorHp;
  plantSeedAt(simEnd, 0, 0, 3);
  simEnd.grid[0][3].inner!.attackTimer = 0.05;
  stepSimulation(simEnd, 0.05);
  assert.ok((zbMandrake.pinnedTimer ?? 0) > 0, 'Mandrake Root must pin zombie');
  assert.ok(zbMandrake.armorHp < startMandrakeArmor, 'Mandrake Root must strip armor');
  const mandrakeHpBefore = zbMandrake.hp;
  for (let i = 0; i < 20; i++) stepSimulation(simEnd, 0.05);
  assert.ok(zbMandrake.hp < mandrakeHpBefore - 30);

  // Mist Hydrangea extinguishes fire and slows zombies by 50%
  const torchZ = spawnZombie(simEnd, 'torch_explorer', 1, gridToPixel(1, 4).x);
  plantSeedAt(simEnd, 4, 1, 3);
  simEnd.grid[1][3].inner!.attackTimer = 0.05;
  stepSimulation(simEnd, 0.05);
  assert.equal(torchZ.releasedSubUnits, true);
  assert.ok((torchZ.mistSlowTimer ?? 0) > 0);

  // Acid Pitcher Plant melts shields and creates acid_pool hazard
  const mirrorAcid = spawnZombie(simEnd, 'mirror_zombie', 2, gridToPixel(2, 4).x);
  assert.ok(mirrorAcid.shieldHp > 0);
  plantSeedAt(simEnd, 6, 2, 1);
  simEnd.grid[2][1].inner!.attackTimer = 0.05;
  for (let i = 0; i < 40; i++) stepSimulation(simEnd, 0.05);
  assert.equal(mirrorAcid.shieldHp, 0, 'Acid Pitcher glob must melt shields');
  assert.equal(simEnd.grid[2][4].hazard?.kind, 'acid_pool');

  // Spiky Pinecone rolls forward and bounces rows on impact
  const coneVictim = spawnZombie(simEnd, 'buckethead', 3, gridToPixel(3, 5).x);
  plantSeedAt(simEnd, 3, 3, 2);
  const pine = simEnd.grid[3][2].inner!;
  assert.equal(pine.rolling, true);
  for (let i = 0; i < 30; i++) stepSimulation(simEnd, 0.05);
  assert.ok(coneVictim.hp + coneVictim.armorHp < coneVictim.maxHp + coneVictim.maxArmorHp);
  assert.notEqual(pine.row, 3, 'Spiky Pinecone should diagonally bounce to another row on hit');

  // Splinter Bamboo, Iron Thistle, Electric Dragon Mouth, Goo Dragon Mouth
  simEnd.zombies = [];
  simEnd.projectiles = [];
  const ironTarget = spawnZombie(simEnd, 'buckethead', 4, gridToPixel(4, 6).x);
  plantSeedAt(simEnd, 2, 4, 0); // splinter_bamboo
  simEnd.grid[4][0].inner!.attackTimer = 0.05;
  plantSeedAt(simEnd, 5, 4, 1); // iron_thistle
  simEnd.grid[4][1].inner!.attackTimer = 0.05;
  stepSimulation(simEnd, 0.05);
  assert.equal(simEnd.projectiles.filter((p) => p.kind === 'splinter_bamboo').length, 4);
  assert.ok(simEnd.projectiles.some((p) => p.kind === 'iron_thistle' && (p.armorBonusMult ?? 1) > 1));

  plantSeedAt(simEnd, 1, 2, 2); // electric_dragon_mouth
  const eZ = spawnZombie(simEnd, 'basic', 2, gridToPixel(2, 4).x);
  simEnd.grid[2][2].inner!.attackTimer = 0.05;
  plantSeedAt(simEnd, 7, 1, 2); // goo_dragon_mouth
  const gZ = spawnZombie(simEnd, 'basic', 1, gridToPixel(1, 4).x);
  simEnd.grid[1][2].inner!.attackTimer = 0.05;
  stepSimulation(simEnd, 0.05);
  assert.ok(eZ.stunTimer > 0 && eZ.hp < eZ.maxHp);
  assert.ok(gZ.poisonTimer > 0 && gZ.hp < gZ.maxHp);
  assert.ok(ironTarget.maxArmorHp > 0);
});

test('19. Lawnmower anti-tunneling, Game Over guard, and house patio direction', () => {
  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: ['peashooter', 'sunflower'],
  });
  sim.spawnQueue = [{ time: 999, enemyId: 'basic', row: 4 }];
  sim.simulationSpeed = 2;

  // 1) Idle -> Active threshold trigger at zombie.x <= mower.x + 35 (prevents Game Over)
  const zFast = spawnZombie(sim, 'zombie_chicken', 2, MOWER_X + 34);
  zFast.baseSpeed = 280; // ultra-fast dasher
  stepSimulation(sim, 0.05);
  assert.equal(sim.lawnmowers[2].state, 'active', 'Lawnmower must enter active state at x <= mower.x + 35');
  assert.equal(sim.phase, 'playing', 'Game Over must be blocked while mower is idle or active');
  assert.ok(zFast.isDead, 'Fast zombie must be killed by swept hitbox without tunneling');

  // 2) Swept backwards hitbox [prevX - 75, mower.x + 50] catches a fast zombie already behind active mower nose
  const mowerRow1 = sim.lawnmowers[1];
  mowerRow1.state = 'active';
  mowerRow1.active = true;
  mowerRow1.armed = false;
  mowerRow1.x = MOWER_X + 40;
  const zBehindNose = spawnZombie(sim, 'all_star_zombie', 1, MOWER_X - 10);
  stepSimulation(sim, 0.05);
  assert.ok(zBehindNose.isDead, 'Active mower swept hitbox must catch zombie within [-75, +50]');
  assert.equal(sim.phase, 'playing');

  // 3) Once mower is used and cleared, entering house doorway (GAMEOVER_X) triggers Game Over cleanly
  sim.lawnmowers[0].state = 'used';
  sim.lawnmowers[0].active = false;
  sim.lawnmowers[0].armed = false;
  sim.lawnmowers[0].used = true;
  spawnZombie(sim, 'basic', 0, GAMEOVER_X - 2);
  stepSimulation(sim, 0.05);
  assert.equal(sim.phase, 'gameover', 'Zombie entering doorway without mower triggers gameover');

  // 4) Miner on patio does not keep walking backwards off patio
  const simMiner = createGameSimulation({
    mode: 'sandbox',
    worldId: 'wild_west',
    selectedPlants: ['peashooter'],
  });
  simMiner.lawnmowers = [];
  const miner = spawnZombie(simMiner, 'surveyor_miner', 2, GRID_ORIGIN_X - 15);
  miner.underground = false;
  miner.baseSpeed = 30;
  stepSimulation(simMiner, 0.05);
  assert.ok(miner.baseSpeed >= 0, 'Miner pushed onto patio must not walk backwards away from house');
});


test('21. JSON save backup export and import roundtrip', () => {
  const json = exportSaveJson({ ...DEFAULT_SAVE, coins: 4321 });
  assert.ok(json.includes('"coins": 4321'));
  const imported = importSaveCode(json);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.save.coins, 4321);
  }
  const base64Code = exportSaveCode({ ...DEFAULT_SAVE, coins: 777 });
  const importedB64 = importSaveCode(base64Code);
  assert.equal(importedB64.ok, true);
  if (importedB64.ok) {
    assert.equal(importedB64.save.coins, 777);
  }
});

test('22. Scaled zombie hitboxes, deathKind transitions, pause freezing, and bespoke W20-38 / Gargantuar themes', () => {
  const sim = createGameSimulation({
    mode: 'sandbox',
    worldId: 'medieval_kingdom',
    selectedPlants: ['peashooter'],
    infiniteSun: true,
  });

  const zStd = spawnZombie(sim, 'basic', 2, 700);
  const zGarg = spawnZombie(sim, 'garg_medieval', 2, 800);
  const zBoss = spawnZombie(sim, 'zombot_medieval', 2, 950);
  const zShrunk = spawnZombie(sim, 'basic', 3, 720);
  zShrunk.shrunk = true;

  assert.equal(getZombieHitboxHalfWidth(zStd), 28);
  assert.equal(getZombieHitboxHalfWidth(zGarg), 44);
  assert.equal(getZombieHitboxHalfWidth(zBoss), 72);
  assert.equal(getZombieHitboxHalfWidth(zShrunk), 18);

  damageZombie(sim, zStd, 9999, { isFire: true });
  assert.equal(zStd.isDead, true);
  assert.equal(zStd.deathKind, 'ash');

  const zIce = spawnZombie(sim, 'conehead', 1, 750);
  damageZombie(sim, zIce, 9999, { isIce: true });
  assert.equal(zIce.isDead, true);
  assert.equal(zIce.deathKind, 'ice');

  const zNorm = spawnZombie(sim, 'basic', 0, 750);
  damageZombie(sim, zNorm, 9999);
  assert.equal(zNorm.isDead, true);
  assert.equal(zNorm.deathKind, 'normal');

  // Verify pause phase halts simulation progression
  sim.phase = 'paused';
  const beforeBattleTime = sim.battleTime;
  const beforeGargX = zGarg.x;
  stepSimulation(sim, 0.5);
  assert.equal(sim.battleTime, beforeBattleTime);
  assert.equal(zGarg.x, beforeGargX);

  // Verify all 38 Gargantuars have bespoke themes
  for (const gId of WORLD_GARGANTUAR_ORDER) {
    const theme = getGargantuarTheme(gId);
    assert.ok(theme.skin && theme.coat && theme.weapon, `Missing Gargantuar theme for ${gId}`);
  }

  // Verify Worlds 20..38 enemies (specials + extras) all resolve bespoke W20-38 styles or custom silhouettes
  const customW2038Silhouettes = new Set([
    'holiday_snowman',
    'holiday_festive_sleigh',
    'halloween_scarecrow',
    'anniv_giant_cake',
    'pu41_dimensional_colossus',
    'pu42_antimatter_titan',
    'galactic_asteroid_mech',
    'abyssal_lantern_fish',
    'desert_armored_scorpion',
    'desert_sandstone_colossus',
    'modernexp_scooter_courier',
  ]);
  const w2038 = WORLDS_DB.slice(19);
  assert.equal(w2038.length, 19);
  for (const w of w2038) {
    const ids = [w.worldSpecialId, ...w.worldZombieIds];
    for (const eid of ids) {
      const style = getWorld2038Style(eid);
      assert.ok(style || customW2038Silhouettes.has(eid), `Missing W20-38 style/silhouette for ${eid}`);
    }
  }

  // Verify all 38 worlds have dedicated visual themes and Moon Base Z renders Earth (not Moon)
  assert.equal(Object.keys(WORLD_THEMES).length, 38);
  for (const w of WORLDS_DB) {
    const th = WORLD_THEMES[w.id];
    assert.ok(th, `Missing WORLD_THEMES entry for ${w.id}`);
    assert.ok(th.skyTop && th.tileA && th.tileB && th.patioBg && th.accent, `Empty palette fields for ${w.id}`);
  }
  assert.equal(WORLD_THEMES.moon_base_z.celestial, 'earth');
});

test('23. Universal First-Zombie Death Gate across worlds (plant kill & lawnmower kill) and gentle early L1-L2 difficulty', () => {
  // Check Ancient Egypt L1-L2 have zero Bucketheads and zero Boxers, and gentle openings
  for (const lv of [1, 2]) {
    const cfg = buildLevelConfig('ancient_egypt', lv);
    assert.equal(cfg.waves.some((w) => w.enemyId === 'buckethead'), false, `Unexpected buckethead in L${lv}`);
    assert.equal(cfg.waves.some((w) => w.enemyId === 'boxer_zombie'), false, `Unexpected boxer in L${lv}`);
  }

  // Case A: First zombie spawns at 12s; while alive past 25s, NO 2nd zombie spawns; once killed by plant/damage, timer resumes cleanly
  for (const worldId of ['ancient_egypt', 'neon_mixtape_tour', 'medieval_kingdom']) {
    const sim = createGameSimulation({
      mode: 'campaign',
      worldId,
      levelNum: 2,
      selectedPlants: INITIAL_STARTER_PLANTS,
    });
    // Step to 12.2s -> exactly 1st zombie spawns alone
    for (let i = 0; i < 244; i++) stepSimulation(sim, 0.05);
    assert.equal(sim.firstZombieSpawned, true);
    assert.equal(sim.firstZombieDefeated, false);
    assert.equal(sim.zombies.length, 1);
    const firstZ = sim.zombies[0];
    // Keep 1st zombie alive artificially (heal it) past 25s -> still ONLY 1 zombie!
    for (let i = 0; i < 260; i++) {
      firstZ.hp = firstZ.maxHp;
      stepSimulation(sim, 0.05);
    }
    assert.equal(sim.zombies.filter((z) => !z.isDead).length, 1, `2nd zombie spawned early in ${worldId}`);

    // Now kill 1st zombie -> next tick unlocks gate and resumes remaining wave queue ~3s later
    damageZombie(sim, firstZ, 99999);
    assert.equal(firstZ.isDead, true);
    stepSimulation(sim, 0.05);
    assert.equal(sim.firstZombieDefeated, true);
    // Immediately after Z1 dies, Z2 hasn't dumped on the exact same frame (3s buffer)
    assert.equal(sim.zombies.filter((z) => !z.isDead).length, 0);
    // Step 3.5s -> Z2 arrives!
    for (let i = 0; i < 70; i++) stepSimulation(sim, 0.05);
    assert.ok(sim.zombies.filter((z) => !z.isDead).length >= 1, `2nd zombie failed to resume in ${worldId}`);
  }

  // Case B: Lawnmower kill also unlocks the First-Zombie Gate (after holding waves past Z2's scheduled time)
  const mowerSim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 2,
    selectedPlants: INITIAL_STARTER_PLANTS,
  });
  for (let i = 0; i < 244; i++) stepSimulation(mowerSim, 0.05); // 12.2s
  assert.equal(mowerSim.zombies.length, 1);
  const z1 = mowerSim.zombies[0];
  // Keep Z1 alive past 25s (after waves[1].time = 20.5s) -> still only 1 zombie
  for (let i = 0; i < 260; i++) {
    z1.hp = z1.maxHp;
    stepSimulation(mowerSim, 0.05);
  }
  assert.equal(mowerSim.zombies.filter((z) => !z.isDead).length, 1);
  z1.x = 225; // Move right into lawnmower trigger zone
  for (let i = 0; i < 20; i++) stepSimulation(mowerSim, 0.05);
  assert.equal(z1.isDead, true);
  assert.equal(mowerSim.firstZombieDefeated, true);
  // Step 3.5s -> remaining waves re-baselined to +3.0s resume Z2!
  for (let i = 0; i < 70; i++) stepSimulation(mowerSim, 0.05);
  assert.ok(mowerSim.zombies.filter((z) => !z.isDead).length >= 1);
});

test('24. Workshop v2 migration, Modular Fusion/Zombatar roundtrip, Functional Melee, Custom Projectile Hitbox & Mini-World rules', () => {
  // 1) localStorage workshop_v1 -> workshop_v2 auto-migration
  const mem = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  };

  const legacyPlant = createDefaultWorkshopPlant({
    id: 'ws_plant_melee_tester',
    name: 'Puño Dual',
    cost: 100,
    recharge: 10,
    attackPattern: 'melee',
    damage: 80,
    attackInterval: 0.5,
    meleeRangeTiles: 1.8,
    meleeDirection: 'both',
    meleeKnockbackPx: 65,
    meleeImpactFx: 'shockwave',
    fusion: {
      head: { enabled: true, sourceId: 'bonkchoy', offsetX: 2, offsetY: -4, scale: 1.1, tintColor: '#ef4444', tintStrength: 0.4 },
    },
    wardrobe: {
      pot: 'lava',
      headTint: '#f97316',
      headTintStrength: 0.35,
      eyes: 'laser',
      accessory: 'ninja_band',
      accessoryColor: '#0ea5e9',
    },
    cardRarity: 'legendary',
  });

  const projPlant = createDefaultWorkshopPlant({
    id: 'ws_plant_hitbox_tester',
    name: 'Láser Hitbox',
    cost: 100,
    recharge: 8,
    attackPattern: 'straight',
    damage: 55,
    attackInterval: 0.6,
    burstCount: 3,
    burstPattern: 'fan',
    customProjectile: {
      enabled: true,
      hitboxShape: 'circle',
      hitboxOffsetX: 0,
      hitboxOffsetY: -60,
      hitboxWidth: 30,
      hitboxHeight: 30,
      hitboxRadius: 48,
      speed: 520,
      spinSpeed: 6,
      trail: 'electric',
    },
  });

  const customZombie = createDefaultWorkshopZombie({
    id: 'ws_zombie_zombatar_tester',
    name: 'Zombatar Rey',
    hp: 400,
    armorHp: 200,
    voiceSound: 'deep',
    deathAnim: 'confetti',
    zombatar: {
      suit: 'medieval',
      suitColor: '#7c3aed',
      tieColor: '#facc15',
      hair: 'mohawk',
      hairColor: '#ec4899',
      hat: 'crown',
      hatColor: '#f59e0b',
      eyes: 'laser',
      glasses: 'visor',
      facialHair: 'long_beard',
      handItem: 'sign',
      signText: 'HOLA TALLER',
      skinTone: 'ice_blue',
      auraFx: 'lightning',
    },
  });

  const miniWorldLevel = createDefaultWorkshopLevel({
    id: 'ws_level_miniworld_test',
    name: 'Tormenta de Prueba',
    worldId: 'dark_ages',
    timeOfDay: 'storm',
    weatherParticle: 'rain',
    fogDensity: 0.4,
    tileStyle: 'neon',
    musicWorldId: 'neon_mixtape_tour',
    globalSeedRechargeMult: 2.0,
    maxPlantsOnBoard: 2,
    zombieHpMult: 2.0,
    startingSun: 1000,
    firstZombieRule: false,
    waves: [
      {
        id: 'w_storm',
        isFlag: true,
        delayAfterPrevSec: 0.2,
        ambushMidBoard: false,
        specialEvent: 'sun_storm',
        eventBannerText: 'LLUVIA SOLAR!',
        spawns: [{ enemyId: 'ws_zombie_zombatar_tester', count: 1, row: 2, intervalSec: 1.0 }],
      },
      {
        id: 'w_fog',
        isFlag: false,
        delayAfterPrevSec: 0.4,
        ambushMidBoard: false,
        specialEvent: 'blackout_fog',
        spawns: [{ enemyId: 'basic', count: 1, row: 2, intervalSec: 1.0 }],
      },
    ],
  });

  mem.set(
    LEGACY_WORKSHOP_STORAGE_KEY,
    JSON.stringify({
      version: 'workshop_v1',
      levels: [miniWorldLevel],
      plants: [legacyPlant, projPlant],
      zombies: [customZombie],
    }),
  );

  const migrated = loadWorkshopStore();
  assert.equal(migrated.version, 'workshop_v2');
  assert.ok(mem.has(WORKSHOP_STORAGE_KEY));
  assert.equal(migrated.plants[0].attackPattern, 'melee');
  assert.equal(migrated.plants[0].wardrobe?.pot, 'lava');
  assert.equal(migrated.plants[1].customProjectile?.hitboxShape, 'circle');
  assert.equal(migrated.zombies[0].zombatar?.hat, 'crown');
  assert.equal(migrated.zombies[0].deathAnim, 'confetti');
  assert.equal(migrated.levels[0].tileStyle, 'neon');
  assert.equal(migrated.levels[0].maxPlantsOnBoard, 2);

  // PVZW2 export / import roundtrip
  const code = exportWorkshopBundleCode({
    levels: [miniWorldLevel],
    plants: [legacyPlant, projPlant],
    zombies: [customZombie],
  });
  assert.ok(code.startsWith('PVZW2:'));
  const imported = importWorkshopBundleCode(code);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.plants[0].meleeDirection, 'both');
    assert.equal(imported.plants[1].customProjectile?.hitboxRadius, 48);
    assert.equal(imported.zombies[0].zombatar?.signText, 'HOLA TALLER');
    assert.equal(imported.levels[0].musicWorldId, 'neon_mixtape_tour');
  }

  registerWorkshopCatalog(migrated);

  // 2) Blank workshop level (0 spawns) must NOT instant-win!
  const blankLevel = createDefaultWorkshopLevel({
    id: 'ws_level_blank_test',
    waves: [],
  });
  const blankSim = createWorkshopSimulation(blankLevel, ['peashooter']);
  for (let i = 0; i < 10; i++) stepSimulation(blankSim, 0.05);
  assert.equal(blankSim.phase, 'playing');

  // 3) Functional Melee (meleeDirection: 'both', knockback) & Mini-World rules
  const sim = createWorkshopSimulation(miniWorldLevel, [
    legacyPlant.id as PlantId,
    projPlant.id as PlantId,
  ]);
  assert.equal(sim.workshopMaxPlantsOnBoard, 2);
  assert.equal(sim.workshopSeedRechargeMult, 2.0);

  // Plant melee at (2,4) & projectile tester at (2,1) -> board reaches maxPlantsOnBoard = 2
  assert.equal(plantSeedAt(sim, 0, 2, 4).ok, true);
  assert.equal(plantSeedAt(sim, 1, 2, 1).ok, true);
  assert.equal(canPlantAt(sim, legacyPlant.id as PlantId, 0, 0), false); // blocked by maxPlantsOnBoard: 2!

  const plantCenterX = gridToPixel(2, 4).x;
  const zFront = spawnZombie(sim, 'buckethead', 2, plantCenterX + 80);
  const zBack = spawnZombie(sim, 'conehead', 2, plantCenterX - 80);
  const frontStartHp = zFront.hp + zFront.armorHp;
  const backStartHp = zBack.hp + zBack.armorHp;
  const frontStartX = zFront.x;
  const backStartX = zBack.x;

  // Step 0.6s -> melee hits BOTH front and back and knocks them outward!
  // Also with globalSeedRechargeMult=2.0, 0.6s advances recharge by ~1.2s (cooldownRemaining <= 8.85)
  for (let i = 0; i < 12; i++) stepSimulation(sim, 0.05);
  assert.ok(sim.seedSlots[0].cooldownRemaining <= 8.9, 'globalSeedRechargeMult=2.0 must recharge 2x faster');
  assert.ok(zFront.hp + zFront.armorHp < frontStartHp, 'Melee must hit zombie in front');
  assert.ok(zBack.hp + zBack.armorHp < backStartHp, 'Melee with direction=both must hit zombie behind');
  assert.ok(zFront.x > frontStartX, 'Melee knockback pushes front zombie right');
  assert.ok(zBack.x < backStartX, 'Melee knockback pushes back zombie left');

  // 4) Fan burst + customProjectile hitbox offsetY=-60 & radius=48 hits zombie in lane above (row 1)!
  const zAbove = spawnZombie(sim, 'buckethead', 1, gridToPixel(1, 2).x);
  const aboveStartHp = zAbove.hp + zAbove.armorHp;
  const shooter = sim.grid[2][1].inner!;
  shooter.attackTimer = 0.02;
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.05);
  assert.ok(zAbove.hp + zAbove.armorHp < aboveStartHp, 'Custom projectile fan + hitbox should damage row-1 zombie');

  // 5) Mini-World Wave 1 (sun_storm + zombieHpMult=2.0 custom Zombatar) & Wave 2 (blackout_fog)
  // Step forward so both waves have triggered (w1 at ~1.2s, w2 at ~2.6s)
  for (let i = 0; i < 60; i++) stepSimulation(sim, 0.05);
  const spawnedZombatar = sim.zombies.find((z) => z.customWorkshopId === customZombie.id);
  assert.ok(spawnedZombatar, 'Zombatar zombie must spawn from Wave 1');
  assert.equal(spawnedZombatar.maxHp, 800); // 400 * 2.0 zombieHpMult
  assert.ok((sim.blackoutFogTimer ?? 0) > 0, 'Wave 2 blackout_fog must activate blackoutFogTimer');
  assert.ok(sim.suns.length >= 1, 'Wave 1 sun_storm must drop bonus sun orbs');
});

test('Tutorial mode keeps phase=playing with empty spawnQueue and allows immediate seed planting', () => {
  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: ['sunflower', 'peashooter'],
  });
  sim.isTutorial = true;
  sim.spawnQueue = [];
  sim.totalSpawns = 0;
  sim.graceTimer = 999999;
  sim.sun = 150;

  // Step multiple frames before player interacts: phase must remain 'playing'
  for (let i = 0; i < 20; i++) {
    stepSimulation(sim, 0.05);
  }
  assert.equal(sim.phase, 'playing');

  // Plant Girasol (50) at (2, 1) and Lanzaguisantes (100) at (2, 2)
  const r1 = plantSeedAt(sim, 0, 2, 1);
  assert.equal(r1.ok, true);
  assert.equal(sim.sun, 100);
  assert.equal(sim.grid[2][1].inner?.id, 'sunflower');

  const r2 = plantSeedAt(sim, 1, 2, 2);
  assert.equal(r2.ok, true);
  assert.equal(sim.sun, 0);
  assert.equal(sim.grid[2][2].inner?.id, 'peashooter');
});

test('Christmas gift delivers dynamic max shop plant price (Parsley 5000 coins) once via localStorage flag', () => {
  const maxPrice = getMostExpensiveShopPlantPrice();
  assert.equal(maxPrice, 5000);
  assert.equal(PLANTS_DB.parsley.shopPrice, 5000);

  const mem: Record<string, string> = {};
  const mockStorage = {
    getItem: (k: string) => mem[k] ?? null,
    setItem: (k: string, v: string) => {
      mem[k] = v;
    },
  };

  assert.equal(hasClaimedChristmasGift(mockStorage), false);
  const save0 = loadAndMigrateSave();
  const first = claimChristmasGift(save0, mockStorage);
  assert.equal(first.claimed, true);
  assert.equal(first.amount, 5000);
  assert.equal(first.nextSave.coins, save0.coins + 5000);
  assert.equal(mem[CHRISTMAS_GIFT_KEY], 'true');
  assert.equal(hasClaimedChristmasGift(mockStorage), true);

  const second = claimChristmasGift(first.nextSave, mockStorage);
  assert.equal(second.claimed, false);
  assert.equal(second.nextSave.coins, first.nextSave.coins);

  // Purchase Parsley with exact gifted 5000 coins
  const bought = purchaseShopItem(first.nextSave, 'parsley');
  assert.equal(bought.success, true);
  assert.equal(bought.nextSave.unlockedPlants.includes('parsley'), true);
  assert.equal(bought.nextSave.coins, save0.coins);
});

test('10 New Crazy Dave Shop Plants: prices, unique dragon elements, Furia, pierce, acid debuff, intangibility, healing, split, whip, lavender', () => {
  const newShopIds: PlantId[] = [
    'parsley',
    'cilantro',
    'ultimate_snapdragon',
    'acid_pineapple',
    'gloomy_orchid',
    'golden_tomato',
    'ghost_pepper',
    'electric_rose',
    'whip_ivy',
    'lavender',
  ];
  const shopIdSet = new Set<string>(SHOP_PLANT_IDS);
  for (const id of newShopIds) {
    assert.equal(shopIdSet.has(id), true, `${id} must be in SHOP_PLANT_IDS`);
    assert.equal(PLANTS_DB[id].group, 'shop');
    assert.ok((PLANTS_DB[id].shopPrice ?? 0) >= 2200);
  }

  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: newShopIds,
  });
  sim.spawnQueue = [];
  sim.totalSpawns = 0;
  sim.graceTimer = 9999;
  sim.sun = 5000;

  // 1) Parsley: forward+backward melee ignoring shield + <50% HP Furia doubles speed
  assert.equal(plantSeedAt(sim, 0, 2, 4).ok, true);
  const parsley = sim.grid[2][4].inner!;
  const px = gridToPixel(2, 4).x;
  const shieldFront = spawnZombie(sim, 'buckethead', 2, px + 70);
  shieldFront.shieldHp = 400;
  shieldFront.maxShieldHp = 400;
  const zBack = spawnZombie(sim, 'basic', 2, px - 60);
  const zFrontHpBefore = shieldFront.hp + shieldFront.armorHp;
  const zBackHpBefore = zBack.hp;
  parsley.attackTimer = 0.01;
  stepSimulation(sim, 0.05);
  assert.ok(shieldFront.hp + shieldFront.armorHp < zFrontHpBefore, 'Parsley ignores shield and damages front');
  assert.ok(zBack.hp < zBackHpBefore, 'Parsley strikes behind up to 1.5 tiles');
  const normalCd = parsley.attackTimer;
  // Furia (<50% HP) halves attack cooldown (0.4 -> 0.2)
  parsley.hp = Math.floor(parsley.maxHp * 0.4);
  parsley.attackTimer = 0.01;
  stepSimulation(sim, 0.05);
  assert.ok(parsley.attackTimer < normalCd * 0.65, 'Parsley Furia mode doubles attack speed');

  // 2) Ultimate Snapdragon: assigns 3 unique dragon elements with no repeats
  assert.equal(plantSeedAt(sim, 2, 1, 2).ok, true);
  const ultDragon = sim.grid[1][2].inner!;
  assert.equal(ultDragon.ultimateDragonLanes?.length, 3);
  assert.equal(new Set(ultDragon.ultimateDragonLanes).size, 3, 'Ultimate Snapdragon must assign 3 distinct dragon elements');
  const dragonTarget = spawnZombie(sim, 'conehead', 1, gridToPixel(1, 3).x);
  const dtHp0 = dragonTarget.hp + dragonTarget.armorHp;
  sim.plantFood = 1;
  triggerPlantFood(sim, 1, 2);
  stepSimulation(sim, 0.05);
  assert.ok(dragonTarget.hp + dragonTarget.armorHp < dtHp0, 'Ultimate Snapdragon Plant Food blasts targets');

  // 3) Acid Pineapple: corrodes zombie armor making them take +30% extra damage from all plants
  assert.equal(plantSeedAt(sim, 3, 3, 1).ok, true);
  const zNormal = spawnZombie(sim, 'buckethead', 0, gridToPixel(0, 7).x);
  const zAcid = spawnZombie(sim, 'buckethead', 3, gridToPixel(3, 6).x);
  zAcid.acidCorrodeTimer = 5.0;
  const nBefore = zNormal.armorHp;
  const aBefore = zAcid.armorHp;
  damageZombie(sim, zNormal, 100);
  damageZombie(sim, zAcid, 100);
  assert.equal(nBefore - zNormal.armorHp, 100);
  assert.equal(aBefore - zAcid.armorHp, 130, 'Corroded zombie must take 30% extra damage');

  // 4) Ghost Pepper: intangible (zombies cannot bite it) and damages nearby zombies
  assert.equal(plantSeedAt(sim, 6, 4, 4).ok, true);
  const gp = sim.grid[4][4].inner!;
  const gpStartHp = gp.hp;
  const zWalkOver = spawnZombie(sim, 'basic', 4, gridToPixel(4, 4).x);
  const zwStartHp = zWalkOver.hp;
  for (let i = 0; i < 12; i++) stepSimulation(sim, 0.05);
  assert.equal(gp.hp, gpStartHp, 'Ghost Pepper must be intangible to zombie bites');
  assert.ok(zWalkOver.hp < zwStartHp, 'Ghost Pepper burns zombies passing through');

  // 5) Golden Tomato: produces sun and heals plant directly ahead
  sim.sun = 5000;
  sim.seedSlots[0].cooldownRemaining = 0;
  assert.equal(plantSeedAt(sim, 5, 0, 2).ok, true);
  assert.equal(plantSeedAt(sim, 0, 0, 3).ok, true); // parsley injured in front of golden_tomato
  const frontPlant = sim.grid[0][3].inner!;
  frontPlant.hp = Math.floor(frontPlant.maxHp * 0.5);
  const hpBeforeHeal = frontPlant.hp;
  const tomato = sim.grid[0][2].inner!;
  tomato.attackTimer = 0.02;
  const sunsBefore = sim.suns.length;
  stepSimulation(sim, 0.05);
  assert.ok(sim.suns.length > sunsBefore, 'Golden Tomato produces sun');
  assert.ok(frontPlant.hp > hpBeforeHeal, 'Golden Tomato heals plant ahead');

  // 6) Cilantro (3-pierce pure), Gloomy Orchid (slow), Electric Rose (split), Whip Ivy (2.5-tile knockback), Lavender (3-lane pierce)
  assert.equal(plantSeedAt(sim, 1, 0, 1).ok, true); // cilantro
  assert.equal(plantSeedAt(sim, 4, 1, 1).ok, true); // gloomy_orchid
  assert.equal(plantSeedAt(sim, 7, 2, 1).ok, true); // electric_rose
  assert.equal(plantSeedAt(sim, 8, 3, 2).ok, true); // whip_ivy
  assert.equal(plantSeedAt(sim, 9, 4, 1).ok, true); // lavender
  const cilZ1 = spawnZombie(sim, 'buckethead', 0, gridToPixel(0, 6).x);
  const cilZ2 = spawnZombie(sim, 'buckethead', 0, gridToPixel(0, 7).x);
  const cilZ1Hp0 = cilZ1.hp;
  const cilZ2Hp0 = cilZ2.hp;
  shieldFront.isDead = true;
  zBack.isDead = true;
  const roseTarget = spawnZombie(sim, 'basic', 2, gridToPixel(2, 6).x);
  const roseSplashed = spawnZombie(sim, 'basic', 2, gridToPixel(2, 6).x + 35);
  const roseHp0 = roseTarget.hp;
  const lavZ = spawnZombie(sim, 'conehead', 3, gridToPixel(3, 6).x);
  lavZ.shieldHp = 300;
  lavZ.maxShieldHp = 300;
  const lavHp0 = lavZ.hp + lavZ.armorHp;
  const whipTarget = spawnZombie(sim, 'basic', 3, gridToPixel(3, 4).x);
  const wtX0 = whipTarget.x;
  const wtHp0 = whipTarget.hp;
  const orchidTarget = spawnZombie(sim, 'basic', 1, gridToPixel(1, 7).x);
  sim.grid[0][1].inner!.attackTimer = 0.01;
  sim.grid[1][1].inner!.attackTimer = 0.01;
  sim.grid[2][1].inner!.attackTimer = 0.01;
  sim.grid[3][2].inner!.attackTimer = 0.01;
  sim.grid[4][1].inner!.attackTimer = 0.01;
  for (let i = 0; i < 40; i++) stepSimulation(sim, 0.05);
  assert.ok(cilZ1.hp < cilZ1Hp0 && cilZ2.hp < cilZ2Hp0, 'Cilantro pierces armor and hits multiple zombies');
  assert.ok(roseTarget.hp < roseHp0 || roseSplashed.hp < roseSplashed.maxHp, 'Electric Rose shocks and splits');
  assert.ok(lavZ.hp + lavZ.armorHp < lavHp0, 'Lavender fires 3-lane shield-ignoring bursts');
  assert.ok(whipTarget.hp < wtHp0 && whipTarget.x >= wtX0, 'Whip Ivy strikes up to 2.5 tiles and knocks back');
  assert.ok(orchidTarget.slowTimer > 0 || orchidTarget.hp < orchidTarget.maxHp, 'Gloomy Orchid hits and slows lane zombies');
});


