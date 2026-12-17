import { useEffect, useRef, useState } from 'react';
import { Almanac } from './components/Almanac';
import { CrazyDaveShopView } from './components/CrazyDaveShopView';
import { DailyStreakModal } from './components/DailyStreakModal';
import { Day7PlantChoiceModal } from './components/Day7PlantChoiceModal';
import { GameBoard, VictoryOutcome } from './components/GameBoard';
import { IntroSplash } from './components/IntroSplash';
import { MobileQRModal } from './components/MobileQRModal';
import { PlantUnlockModal } from './components/PlantUnlockModal';
import { PWAInstallGuideModal } from './components/PWAInstallGuideModal';
import { SaveBackupModal } from './components/SaveBackupModal';
import { SeedSelect } from './components/SeedSelect';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { TutorialBoard } from './components/TutorialBoard';
import { WorldMapCanvas } from './components/WorldMapCanvas';
import { WorkshopHub } from './components/WorkshopHub';
import { ZombBox } from './components/ZombBox';
import { soundEngine } from './game/audio';
import { I18nProvider } from './game/i18n';
import { useOnlineStatus, usePWAInstall } from './game/pwa';
import { AppSettings, loadSettings, saveSettings } from './game/settings';
import {
  DEFAULT_SAVE,
  applyLevelVictoryToSave,
  claimDailyStreakReward,
  getDailyStreakStatus,
  getEffectiveMaxSlots,
  getEffectiveUnlockedPlants,
  getEffectiveUnlockedWorlds,
  getStarterSunBonus,
  hasGoldenShovel,
  loadAndMigrateSave,
  markTutorialCompleted,
  purchaseShopItem,
  safeWriteTutorialCompletedFlag,
  saveDeckSlot,
  saveGameData,
  unlockCreatorPlantFromDay7,
  unlockWorldWithKey,
} from './game/storage';
import { EnemyId, LevelConfig, PlantId, SaveData, ShopItemId } from './game/types';
import {
  CustomWorkshopLevel,
  getWorkshopPlantsList,
} from './game/workshopData';
import { WORLDS_BY_ID, WORLDS_DB, buildLevelConfig } from './game/worldsData';

type Screen =
  | 'title'
  | 'map'
  | 'seed_select'
  | 'battle'
  | 'tutorial'
  | 'almanac'
  | 'zombbox'
  | 'shop'
  | 'workshop'
  | 'workshop_test';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadAndMigrateSave();
    soundEngine.setMuted(loaded.muted);
    return loaded;
  });
  const [settings, setSettings] = useState<AppSettings>(() => {
    const loaded = loadSettings();
    soundEngine.setVolumes(loaded.musicVolume, loaded.sfxVolume);
    return loaded;
  });
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });
  const [screen, setScreen] = useState<Screen>('title');
  const [selectedWorldId, setSelectedWorldId] = useState<string>('ancient_egypt');
  const [selectedLevelNum, setSelectedLevelNum] = useState<number>(1);
  const [battleDeck, setBattleDeck] = useState<PlantId[]>([]);
  const [battleImitaterTargetId, setBattleImitaterTargetId] = useState<PlantId | undefined>(undefined);
  const [workshopTestLevel, setWorkshopTestLevel] = useState<CustomWorkshopLevel | null>(null);
  const [workshopEditingLevel, setWorkshopEditingLevel] = useState<CustomWorkshopLevel | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showDailyStreak, setShowDailyStreak] = useState(false);
  const [showDay7PlantChoice, setShowDay7PlantChoice] = useState(false);
  const [showMobileQr, setShowMobileQr] = useState(false);
  const [showSaveBackup, setShowSaveBackup] = useState(false);
  const [unlockedPlantShowcase, setUnlockedPlantShowcase] = useState<PlantId | null>(null);
  const pendingVictoryPlantRef = useRef<PlantId | null>(null);

  const pwa = usePWAInstall();
  const isOnline = useOnlineStatus();

  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;
  const isInitialSaveMount = useRef(true);
  const isInitialSettingsMount = useRef(true);

  const unlockedPlants = getEffectiveUnlockedPlants(save);
  const unlockedWorlds = getEffectiveUnlockedWorlds(save);
  const maxSlots = getEffectiveMaxSlots(save);
  const goldenShovel = hasGoldenShovel(save);
  const starterSunBonus = getStarterSunBonus(save);
  const dailyStatus = getDailyStreakStatus(save);

  useEffect(() => {
    soundEngine.setMuted(save.muted);
    if (isInitialSaveMount.current) {
      isInitialSaveMount.current = false;
      return;
    }
    saveGameData(save);
  }, [save]);

  useEffect(() => {
    soundEngine.setVolumes(settings.musicVolume, settings.sfxVolume);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = settings.language;
    }
    if (isInitialSettingsMount.current) {
      isInitialSettingsMount.current = false;
      return;
    }
    saveSettings(settings);
  }, [settings]);

  // Global F3 / F4 shortcut for Modo Técnico (FPS & Hitboxes)
  useEffect(() => {
    const onDebugKey = (e: KeyboardEvent) => {
      if (e.key !== 'F3' && e.key !== 'F4') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      setSettings((prev) => ({ ...prev, debugMode: !prev.debugMode }));
    };
    window.addEventListener('keydown', onDebugKey);
    return () => window.removeEventListener('keydown', onDebugKey);
  }, []);

  // Honor ?autostart=1 test flag immediately
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && screen === 'title') {
      setBattleDeck(unlockedPlants.slice(0, Math.min(maxSlots, unlockedPlants.length)));
      setShowIntro(false);
      setScreen('battle');
    }
  }, []);

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleMute = () => {
    setSave((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleToggleUnlockAll = () => {
    setSave((prev) => ({ ...prev, sandboxUnlockAll: !prev.sandboxUnlockAll }));
  };

  const handleResetSave = () => {
    safeWriteTutorialCompletedFlag(false);
    setSave({
      ...DEFAULT_SAVE,
      unlockedPlants: [...DEFAULT_SAVE.unlockedPlants],
      purchasedShopItems: [],
      unlockedWorlds: [...DEFAULT_SAVE.unlockedWorlds],
      muted: save.muted,
      tutorialCompleted: false,
      tutorialRewardClaimed: false,
    });
  };

  const handleSelectLevel = (worldId: string, levelNum: number) => {
    pendingVictoryPlantRef.current = null;
    setSelectedWorldId(worldId);
    setSelectedLevelNum(levelNum);
    setScreen('seed_select');
  };

  const handleUnlockWorld = (worldId: string) => {
    setSave((prev) => {
      const res = unlockWorldWithKey(prev, worldId);
      if (res.success) soundEngine.playKeyUnlock();
      return res.nextSave;
    });
  };

  const handleEarnCoins = (amount: number) => {
    if (amount <= 0) return;
    setSave((prev) => ({ ...prev, coins: prev.coins + amount }));
  };

  const handleBattleVictory = (
    worldId: string,
    levelNum: number,
    unusedLawnmowers: number,
  ): VictoryOutcome => {
    const outcome = applyLevelVictoryToSave(
      saveRef.current,
      worldId,
      levelNum,
      unusedLawnmowers,
    );
    saveRef.current = outcome.nextSave;
    setSave(outcome.nextSave);
    if (outcome.awardedPlant) {
      pendingVictoryPlantRef.current = outcome.awardedPlant;
    }
    return {
      awardedKey: outcome.awardedKey,
      awardedSecondKey: levelNum >= 10 && outcome.keysAwardedCount > 0,
      awardedPlant: outcome.awardedPlant,
      unlockedFinalTrophy: outcome.awardedFinalTrophy,
      victoryCoins: outcome.victoryCoins,
      mowerCoins: outcome.mowerCoins,
      totalCoinsAwarded: outcome.totalCoinsAwarded,
    };
  };

  const handleClaimDaily = () => {
    const current = saveRef.current;
    const res = claimDailyStreakReward(current);
    if (res.claimed) {
      saveRef.current = res.nextSave;
      saveGameData(res.nextSave);
      setSave(res.nextSave);
      try {
        soundEngine.playKeyUnlock();
      } catch {
        // Ignore audio restrictions on mobile browsers
      }
      if (res.pendingDay7PlantChoice) {
        setShowDailyStreak(false);
        setShowDay7PlantChoice(true);
      }
    }
  };

  const handleCompleteTutorial = () => {
    const res = markTutorialCompleted(saveRef.current, { grantReward: true });
    saveRef.current = res.nextSave;
    setSave(res.nextSave);
    if (res.awardedKeys > 0) {
      try {
        soundEngine.playKeyUnlock();
      } catch {
        // Ignore audio restrictions
      }
    }
    setScreen('map');
  };

  const handleSkipTutorial = () => {
    const res = markTutorialCompleted(saveRef.current, { grantReward: false });
    saveRef.current = res.nextSave;
    setSave(res.nextSave);
    setScreen('title');
  };

  const handleBuyShopItem = (itemId: ShopItemId) => {
    setSave((prev) => {
      const res = purchaseShopItem(prev, itemId);
      if (res.success) {
        soundEngine.playPlantFood();
      }
      return res.nextSave;
    });
  };

  const activeLevel = buildLevelConfig(selectedWorldId, selectedLevelNum);
  const workshopLevelConfig: LevelConfig | null = workshopTestLevel
    ? (() => {
        const wDef = WORLDS_BY_ID[workshopTestLevel.worldId] ?? WORLDS_DB[0];
        const flattenedWaves = workshopTestLevel.waves.flatMap((w, wIdx) =>
          w.spawns.map((sp, sIdx) => ({
            time: Math.max(1, (wIdx + 1) * 6 + sIdx * Math.max(0.25, sp.intervalSec || 1)),
            enemyId: sp.enemyId as EnemyId,
            row: sp.row === 'random' ? undefined : sp.row,
            isFlag: Boolean(w.isFlag && sIdx === 0),
          })),
        );
        const uniqueEnemies = Array.from(new Set(flattenedWaves.map((w) => w.enemyId)));
        const customTime =
          workshopTestLevel.timeOfDay === 'night'
            ? 'night'
            : workshopTestLevel.timeOfDay === 'sunset'
            ? 'twilight'
            : workshopTestLevel.timeOfDay === 'storm'
            ? 'night'
            : workshopTestLevel.timeOfDay === 'day'
            ? 'day'
            : wDef.timeOfDay;
        const customWeather =
          workshopTestLevel.conditions.fogOrSandstorm === 'sandstorm' || workshopTestLevel.weatherParticle === 'sandstorm'
            ? 'sandstorm'
            : workshopTestLevel.weatherParticle === 'rain' || workshopTestLevel.timeOfDay === 'storm'
            ? 'wind_gust'
            : wDef.weatherEvent;
        return {
          worldId: wDef.id,
          worldName: wDef.name,
          levelNum: 1,
          levelTitle: workshopTestLevel.name,
          timeOfDay: customTime,
          weatherEvent: customWeather,
          boardHazard: 'none',
          levelMode: workshopTestLevel.seedMode === 'conveyor' ? 'conveyor' : 'standard',
          startingSun: workshopTestLevel.startingSun,
          flagCount: Math.max(1, workshopTestLevel.waves.filter((w) => w.isFlag).length),
          waves: flattenedWaves,
          previewEnemies: uniqueEnemies,
          hasZomboss: false,
          isFinalGameBattle: false,
        };
      })()
    : null;
  const fallbackSafeDeck: PlantId[] =
    unlockedPlants.length > 0
      ? unlockedPlants.slice(0, Math.min(9, Math.max(5, maxSlots)))
      : ['sunflower', 'peashooter', 'wallnut', 'potatomine', 'bonkchoy'];
  const workshopTestDeck: PlantId[] = workshopTestLevel
    ? workshopTestLevel.seedMode === 'fixed_deck' && workshopTestLevel.fixedDeck.length > 0
      ? (workshopTestLevel.fixedDeck.slice(0, 9) as PlantId[])
      : Array.from(
          new Set<PlantId>([
            ...getWorkshopPlantsList()
              .slice(0, 4)
              .map((p) => p.id as PlantId),
            ...fallbackSafeDeck,
          ]),
        ).slice(0, Math.min(9, Math.max(8, maxSlots)))
    : [];

  return (
    <I18nProvider language={settings.language}>
      {showIntro && <IntroSplash onFinish={() => setShowIntro(false)} />}

      {screen === 'title' && (
        <TitleScreen
          unlockedWorldsCount={unlockedWorlds.length}
          unlockedPlantsCount={unlockedPlants.length}
          universalKeys={save.universalKeys}
          coins={save.coins}
          canClaimDaily={dailyStatus.canClaim}
          finalTrophyEarned={Boolean(save.finalTrophyEarned)}
          muted={save.muted}
          quality={settings.quality}
          isOnline={isOnline}
          isStandalone={pwa.isStandalone}
          canPromptInstall={pwa.canPromptInstall}
          showPwaBanner={pwa.showBanner}
          onInstallApp={pwa.triggerInstall}
          onDismissPwaBanner={pwa.dismissBanner}
          onOpenMobileQr={() => setShowMobileQr(true)}
          onOpenSaveBackup={() => setShowSaveBackup(true)}
          onToggleMute={handleToggleMute}
          onPlayCampaign={() => setScreen('map')}
          onOpenWorldMap={() => setScreen('map')}
          onOpenShop={() => setScreen('shop')}
          onOpenDailyStreak={() => setShowDailyStreak(true)}
          onOpenAlmanac={() => setScreen('almanac')}
          onOpenZombBox={() => setScreen('zombbox')}
          onOpenWorkshop={() => setScreen('workshop')}
          onStartTutorial={() => setScreen('tutorial')}
          onOpenOptions={() => setShowSettings(true)}
        />
      )}

      {screen === 'map' && (
        <WorldMapCanvas
          unlockedWorlds={unlockedWorlds}
          completedWorlds={save.completedWorlds}
          worldProgress={save.worldProgress}
          universalKeys={save.universalKeys}
          coins={save.coins}
          keysClaimedByWorld={save.keysClaimedByWorld}
          finalTrophyEarned={Boolean(save.finalTrophyEarned)}
          quality={settings.quality}
          onSelectLevel={handleSelectLevel}
          onUnlockWorld={handleUnlockWorld}
          onOpenShop={() => setScreen('shop')}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'shop' && (
        <CrazyDaveShopView
          save={save}
          onBuyItem={handleBuyShopItem}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'seed_select' && (
        <SeedSelect
          level={activeLevel}
          unlockedPlants={unlockedPlants}
          maxSlots={maxSlots}
          savedDecks={save.savedDecks ?? [[], [], []]}
          onSaveDeckSlot={(slotIdx, deck) => setSave((prev) => saveDeckSlot(prev, slotIdx, deck))}
          onStartBattle={(deck, imTarget) => {
            setBattleDeck(deck.length > 0 ? deck : fallbackSafeDeck);
            setBattleImitaterTargetId(imTarget);
            setScreen('battle');
          }}
          onBack={() => setScreen('map')}
        />
      )}

      {screen === 'battle' && (
        <GameBoard
          key={`battle-${activeLevel.worldId}-${activeLevel.levelNum}`}
          level={activeLevel}
          deck={battleDeck.length > 0 ? battleDeck : fallbackSafeDeck}
          imitaterTargetId={battleImitaterTargetId}
          coins={save.coins}
          goldenShovel={goldenShovel}
          starterSunBonus={starterSunBonus}
          muted={save.muted}
          settings={settings}
          onOpenSettings={() => setShowSettings(true)}
          onToggleMute={handleToggleMute}
          onEarnCoins={handleEarnCoins}
          onVictory={handleBattleVictory}
          onExitToMap={() => {
            setScreen('map');
            if (pendingVictoryPlantRef.current) {
              setUnlockedPlantShowcase(pendingVictoryPlantRef.current);
              pendingVictoryPlantRef.current = null;
            }
          }}
        />
      )}

      {screen === 'tutorial' && (
        <TutorialBoard
          settings={settings}
          alreadyRewarded={Boolean(save.tutorialRewardClaimed)}
          onComplete={handleCompleteTutorial}
          onSkip={handleSkipTutorial}
        />
      )}

      {screen === 'almanac' && (
        <Almanac
          unlockedPlants={unlockedPlants}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'zombbox' && <ZombBox settings={settings} onBack={() => setScreen('title')} />}

      {screen === 'workshop' && (
        <WorkshopHub
          initialEditLevel={workshopEditingLevel}
          onBack={() => {
            setWorkshopEditingLevel(null);
            setScreen('title');
          }}
          onTestLevel={(lvl) => {
            setWorkshopEditingLevel(lvl);
            setWorkshopTestLevel(lvl);
            setScreen('workshop_test');
          }}
        />
      )}

      {screen === 'workshop_test' && workshopTestLevel && workshopLevelConfig && (
        <GameBoard
          key={`ws-${workshopTestLevel.id}-${workshopTestLevel.updatedAt}`}
          level={workshopLevelConfig}
          deck={workshopTestDeck.length > 0 ? workshopTestDeck : fallbackSafeDeck}
          coins={save.coins}
          goldenShovel={goldenShovel}
          starterSunBonus={0}
          muted={save.muted}
          settings={settings}
          workshopLevel={workshopTestLevel}
          onBackToWorkshop={() => setScreen('workshop')}
          onOpenSettings={() => setShowSettings(true)}
          onToggleMute={handleToggleMute}
          onEarnCoins={handleEarnCoins}
          onVictory={handleBattleVictory}
          onExitToMap={() => setScreen('workshop')}
        />
      )}

      {showDailyStreak && (
        <DailyStreakModal
          save={save}
          onClaim={handleClaimDaily}
          onClose={() => setShowDailyStreak(false)}
        />
      )}

      {showDay7PlantChoice && (
        <Day7PlantChoiceModal
          unlockedPlants={save.unlockedPlants}
          onPickPlant={(plantId) => {
            soundEngine.playPlantFood();
            setSave((prev) => unlockCreatorPlantFromDay7(prev, plantId));
            setShowDay7PlantChoice(false);
            setUnlockedPlantShowcase(plantId);
          }}
        />
      )}

      {unlockedPlantShowcase && (
        <PlantUnlockModal
          plantId={unlockedPlantShowcase}
          onContinue={() => setUnlockedPlantShowcase(null)}
        />
      )}

      {showSettings && (
        <SettingsModal
          save={save}
          settings={settings}
          isStandalone={pwa.isStandalone}
          canPromptInstall={pwa.canPromptInstall}
          onInstallApp={pwa.triggerInstall}
          onUpdateSettings={handleUpdateSettings}
          onToggleMute={handleToggleMute}
          onToggleUnlockAll={handleToggleUnlockAll}
          onImportSave={(nextSave) => setSave(nextSave)}
          onResetSave={handleResetSave}
          onReplayTutorial={() => setScreen('tutorial')}
          onClose={() => setShowSettings(false)}
        />
      )}

      <PWAInstallGuideModal
        visible={pwa.showInstallGuide}
        isIOS={pwa.isIOS}
        onClose={pwa.closeInstallGuide}
      />

      <MobileQRModal
        visible={showMobileQr}
        onClose={() => setShowMobileQr(false)}
      />

      <SaveBackupModal
        visible={showSaveBackup}
        save={save}
        isStandalone={pwa.isStandalone}
        canPromptInstall={pwa.canPromptInstall}
        onInstallApp={pwa.triggerInstall}
        onImportSave={(nextSave) => setSave(nextSave)}
        onClose={() => setShowSaveBackup(false)}
      />
    </I18nProvider>
  );
}
