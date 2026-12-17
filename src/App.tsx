import { useEffect, useRef, useState } from 'react';
import { Almanac } from './components/Almanac';
import { CrazyDaveShopView } from './components/CrazyDaveShopView';
import { DailyStreakModal } from './components/DailyStreakModal';
import { Day7PlantChoiceModal } from './components/Day7PlantChoiceModal';
import { GameBoard, VictoryOutcome } from './components/GameBoard';
import { IntroSplash } from './components/IntroSplash';
import { MobileQRModal } from './components/MobileQRModal';
import { PWAInstallGuideModal } from './components/PWAInstallGuideModal';
import { SaveBackupModal } from './components/SaveBackupModal';
import { SeedSelect } from './components/SeedSelect';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { TutorialBoard } from './components/TutorialBoard';
import { WorldMapCanvas } from './components/WorldMapCanvas';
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
import { PlantId, SaveData, ShopItemId } from './game/types';
import { buildLevelConfig } from './game/worldsData';

type Screen = 'title' | 'map' | 'seed_select' | 'battle' | 'tutorial' | 'almanac' | 'zombbox' | 'shop';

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
  const [showSettings, setShowSettings] = useState(false);
  const [showDailyStreak, setShowDailyStreak] = useState(false);
  const [showDay7PlantChoice, setShowDay7PlantChoice] = useState(false);
  const [showMobileQr, setShowMobileQr] = useState(false);
  const [showSaveBackup, setShowSaveBackup] = useState(false);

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

  return (
    <I18nProvider language={settings.language}>
      {showIntro && <IntroSplash onFinish={() => setShowIntro(false)} />}

      <div key={screen} className="animate-screen-enter">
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
              setBattleDeck(deck);
              setBattleImitaterTargetId(imTarget);
              setScreen('battle');
            }}
            onBack={() => setScreen('map')}
          />
        )}

        {screen === 'battle' && (
          <GameBoard
            level={activeLevel}
            deck={battleDeck.length > 0 ? battleDeck : unlockedPlants.slice(0, 5)}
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
            onExitToMap={() => setScreen('map')}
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
      </div>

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
          }}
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
