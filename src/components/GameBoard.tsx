import { useEffect, useRef, useState } from 'react';
import {
  Coins,
  FastForward,
  KeyRound,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shovel,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { useI18n } from '../game/i18n';
import { PLANTS_DB } from '../game/plantsData';
import { HoverInfo, ManualAimMode, renderGameScene } from '../game/renderer';
import { AppSettings, getQualityDpr } from '../game/settings';
import { useDeviceMode } from '../game/useDeviceMode';
import {
  CANVAS_H,
  CANVAS_W,
  CanvasViewport,
  activateMechaPeaClone,
  advanceWaveEarly,
  applyCottonShield,
  canPlantAt,
  cancelPendingMetalSwap,
  clearAllBattleTimersAndEntities,
  collectCoinAtPoint,
  collectSunAtPoint,
  computeCanvasViewport,
  createGameSimulation,
  createWorkshopSimulation,
  executeMetalLettuceSwap,
  fireBananaLauncher,
  fireCobCannon,
  fireTacticalGatling,
  getLogicalMousePos,
  getPlantCost,
  launchHollyBerry,
  moveMineCartPlant,
  plantConveyorSeedAt,
  plantSeedAt,
  shovelAt,
  simPixelToGrid,
  startLastStandBattle,
  stepSimulation,
  triggerPlantClickAbility,
  triggerPlantFood,
} from '../game/rules';
import { GameSimulationState, LevelConfig, PlantId } from '../game/types';
import {
  CustomWorkshopLevel,
  getSeedCardFrameStyle,
  resolveEnemyDef,
  resolvePlantDef,
} from '../game/workshopData';
import { PlantThumb } from './SpriteThumb';

export interface VictoryOutcome {
  awardedKey: boolean;
  awardedSecondKey?: boolean;
  awardedPlant?: PlantId;
  unlockedFinalTrophy?: boolean;
  victoryCoins: number;
  mowerCoins: number;
  totalCoinsAwarded: number;
}

interface GameBoardProps {
  level: LevelConfig;
  deck: PlantId[];
  imitaterTargetId?: PlantId;
  coins: number;
  goldenShovel: boolean;
  starterSunBonus: number;
  muted: boolean;
  settings: AppSettings;
  workshopLevel?: CustomWorkshopLevel;
  onBackToWorkshop?: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onEarnCoins: (amount: number) => void;
  onVictory: (worldId: string, levelNum: number, unusedLawnmowers: number) => VictoryOutcome;
  onExitToMap: () => void;
}

export function GameBoard({
  level,
  deck,
  imitaterTargetId,
  coins,
  goldenShovel,
  starterSunBonus,
  muted,
  settings,
  workshopLevel,
  onBackToWorkshop,
  onOpenSettings,
  onToggleMute,
  onEarnCoins,
  onVictory,
  onExitToMap,
}: GameBoardProps) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const settingsRef = useRef<AppSettings>(settings);
  settingsRef.current = settings;
  const fpsRef = useRef<number>(60);
  const buildSim = () => {
    const sim = workshopLevel
      ? createWorkshopSimulation(workshopLevel, deck, { goldenShovel })
      : createGameSimulation({
          mode: 'campaign',
          worldId: level.worldId,
          levelNum: level.levelNum,
          selectedPlants: deck,
          imitaterTargetId,
          goldenShovel,
          starterSunBonus,
        });
    sim.simulationSpeed = settings.defaultSpeed;
    return sim;
  };
  const initialSimRef = useRef<GameSimulationState | null>(null);
  if (!initialSimRef.current) {
    initialSimRef.current = buildSim();
  }
  const simRef = useRef<GameSimulationState>(initialSimRef.current);

  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [shovelActive, setShovelActive] = useState(false);
  const [plantFoodActive, setPlantFoodActive] = useState(false);
  const [aimingArtillery, setAimingArtillery] = useState<{
    row: number;
    col: number;
    kind: ManualAimMode;
  } | null>(null);
  const [hud, setHud] = useState(() => ({
    sun: simRef.current.sun,
    plantFood: simRef.current.plantFood,
    phase: simRef.current.phase,
    speed: simRef.current.simulationSpeed,
    canAdvanceWave: false,
    progressPct: 0,
    tileTurnipsUsed: simRef.current.tileTurnipsUsed,
    slots: simRef.current.seedSlots.map((s) => ({ ...s })),
    planningPhase: Boolean(simRef.current.planningPhase),
    isConveyor: Boolean(simRef.current.isConveyor),
    conveyorQueue: [...(simRef.current.conveyorQueue ?? [])],
    protectedCount: simRef.current.protectedPlantUids?.length ?? 0,
    zombossHp: null as number | null,
    zombossMaxHp: 0,
    zombossName: '',
    zombossPhase: 1 as 1 | 2 | 3,
    surviveRemaining:
      simRef.current.surviveSeconds !== null && simRef.current.surviveSeconds !== undefined
        ? Math.max(0, Math.ceil(simRef.current.surviveSeconds - simRef.current.battleTime))
        : null,
    plantsLostCount: simRef.current.plantsLost,
    maxPlantsLost: simRef.current.maxPlantsLost ?? null,
    loseReason: simRef.current.loseReason ?? null,
    boardPlantCount: simRef.current.grid.reduce(
      (acc, row) =>
        acc +
        row.reduce(
          (rAcc, c) => rAcc + (c.inner && c.inner.hp > 0 ? 1 : 0) + (c.outer && c.outer.hp > 0 ? 1 : 0),
          0,
        ),
      0,
    ),
    maxPlantsOnBoard: simRef.current.workshopMaxPlantsOnBoard ?? null,
  }));
  const device = useDeviceMode();
  const isCompact = device.isMobileUI;
  const isCompactRef = useRef(isCompact);
  isCompactRef.current = isCompact;
  const viewportRef = useRef<CanvasViewport>({
    viewW: CANVAS_W,
    viewH: CANVAS_H,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  });
  const isPortraitMobile = device.isPortrait && (device.isTouchDevice || device.viewportWidth < 860);
  const showKeyHints = !device.isTouchDevice;
  const [victoryOutcome, setVictoryOutcome] = useState<VictoryOutcome | null>(null);
  const [portraitDismissed, setPortraitDismissed] = useState(false);

  const hoverRef = useRef<HoverInfo | null>(null);
  const victoryRecordedRef = useRef(false);
  const toolRef = useRef({ selectedSlot, shovelActive, plantFoodActive, aimingArtillery });
  toolRef.current = { selectedSlot, shovelActive, plantFoodActive, aimingArtillery };

  useEffect(() => {
    document.body.dataset.state =
      hud.phase === 'paused' ? 'paused' : hud.phase === 'gameover' || hud.phase === 'victory' ? 'gameover' : 'playing';
  }, [hud.phase]);

  useEffect(() => {
    return () => {
      document.body.dataset.state = 'title';
    };
  }, []);

  const syncHud = () => {
    const sim = simRef.current;
    const spawned = sim.totalSpawns - sim.spawnQueue.length;
    const progressPct = sim.totalSpawns > 0 ? Math.min(100, Math.round((spawned / sim.totalSpawns) * 100)) : 0;
    const canAdvanceWave =
      !sim.planningPhase &&
      sim.battleTime > 15.0 &&
      sim.spawnQueue.length > 0 &&
      sim.zombies.every((z) => z.isDead || z.hypnotized);
    const boss = sim.zombies.find((z) => !z.isDead && z.isZomboss);
    const nextZombossHp = boss ? Math.max(0, Math.round(boss.hp)) : null;
    const nextZombossMaxHp = boss ? boss.maxHp : 0;
    const nextZombossName = boss ? resolveEnemyDef(boss.id).name : '';
    const nextZombossPhase = boss?.bossPhase ?? 1;
    const nextPlanning = Boolean(sim.planningPhase);
    const nextConveyor = Boolean(sim.isConveyor);
    const nextQueue = sim.conveyorQueue ?? [];
    const nextProtected = sim.protectedPlantUids?.length ?? 0;
    const nextSurvive =
      sim.surviveSeconds !== null && sim.surviveSeconds !== undefined
        ? Math.max(0, Math.ceil(sim.surviveSeconds - sim.battleTime))
        : null;
    const nextLost = sim.plantsLost;
    const nextMaxLost = sim.maxPlantsLost ?? null;
    const nextLoseReason = sim.loseReason ?? null;
    const nextBoardPlants = sim.grid.reduce(
      (acc, row) =>
        acc +
        row.reduce(
          (rAcc, c) => rAcc + (c.inner && c.inner.hp > 0 ? 1 : 0) + (c.outer && c.outer.hp > 0 ? 1 : 0),
          0,
        ),
      0,
    );
    const nextMaxOnBoard = sim.workshopMaxPlantsOnBoard ?? null;

    setHud((prev) => {
      const slotsSame =
        prev.slots.length === sim.seedSlots.length &&
        prev.slots.every((ps, idx) => {
          const ns = sim.seedSlots[idx];
          return (
            ps.plantId === ns.plantId &&
            Math.round(ps.cooldownRemaining * 10) === Math.round(ns.cooldownRemaining * 10)
          );
        });
      const queueSame =
        prev.conveyorQueue.length === nextQueue.length &&
        prev.conveyorQueue.every((q, idx) => q === nextQueue[idx]);

      if (
        prev.sun === sim.sun &&
        prev.plantFood === sim.plantFood &&
        prev.phase === sim.phase &&
        prev.speed === sim.simulationSpeed &&
        prev.canAdvanceWave === canAdvanceWave &&
        prev.progressPct === progressPct &&
        prev.tileTurnipsUsed === sim.tileTurnipsUsed &&
        prev.planningPhase === nextPlanning &&
        prev.isConveyor === nextConveyor &&
        prev.protectedCount === nextProtected &&
        prev.zombossHp === nextZombossHp &&
        prev.zombossMaxHp === nextZombossMaxHp &&
        prev.zombossName === nextZombossName &&
        prev.zombossPhase === nextZombossPhase &&
        prev.surviveRemaining === nextSurvive &&
        prev.plantsLostCount === nextLost &&
        prev.maxPlantsLost === nextMaxLost &&
        prev.loseReason === nextLoseReason &&
        prev.boardPlantCount === nextBoardPlants &&
        prev.maxPlantsOnBoard === nextMaxOnBoard &&
        slotsSame &&
        queueSame
      ) {
        return prev;
      }

      return {
        sun: sim.sun,
        plantFood: sim.plantFood,
        phase: sim.phase,
        speed: sim.simulationSpeed,
        canAdvanceWave,
        progressPct,
        tileTurnipsUsed: sim.tileTurnipsUsed,
        slots: sim.seedSlots.map((s) => ({ ...s })),
        planningPhase: nextPlanning,
        isConveyor: nextConveyor,
        conveyorQueue: [...nextQueue],
        protectedCount: nextProtected,
        zombossHp: nextZombossHp,
        zombossMaxHp: nextZombossMaxHp,
        zombossName: nextZombossName,
        zombossPhase: nextZombossPhase,
        surviveRemaining: nextSurvive,
        plantsLostCount: nextLost,
        maxPlantsLost: nextMaxLost,
        loseReason: nextLoseReason,
        boardPlantCount: nextBoardPlants,
        maxPlantsOnBoard: nextMaxOnBoard,
      };
    });
  };

  const restartLevel = () => {
    clearAllBattleTimersAndEntities(simRef.current);
    const nextSim = buildSim();
    nextSim.simulationSpeed = settingsRef.current.defaultSpeed;
    simRef.current = nextSim;
    victoryRecordedRef.current = false;
    setVictoryOutcome(null);
    setSelectedSlot(null);
    setShovelActive(false);
    setPlantFoodActive(false);
    setAimingArtillery(null);
    syncHud();
  };

  useEffect(() => {
    return () => {
      clearAllBattleTimersAndEntities(simRef.current);
      soundEngine.setMusicTheme('modern_day');
    };
  }, [level.worldId, level.levelNum, workshopLevel?.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let lastTs = performance.now();
    let hudAccum = 0;

    const syncCanvasBackingSize = (activeDpr: number) => {
      const vp = computeCanvasViewport(
        canvas.clientWidth || window.innerWidth || CANVAS_W,
        canvas.clientHeight || window.innerHeight || CANVAS_H,
        isCompactRef.current ? 16 : 0,
      );
      viewportRef.current = vp;
      const targetW = Math.max(1, Math.round(vp.viewW * activeDpr));
      const targetH = Math.max(1, Math.round(vp.viewH * activeDpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      return vp;
    };

    const dpr = getQualityDpr(settingsRef.current.quality);
    syncCanvasBackingSize(dpr);
    let pausedFrameDrawn = false;
    let lastPausedDebug = settingsRef.current.debugMode;
    let lastPausedQuality = settingsRef.current.quality;

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      if (rawDt > 0.0005 && rawDt < 0.25) {
        const instFps = 1 / rawDt;
        fpsRef.current = fpsRef.current * 0.88 + instFps * 0.12;
      }
      const sim = simRef.current;

      if (sim.phase === 'paused') {
        const curDebug = settingsRef.current.debugMode;
        const curQual = settingsRef.current.quality;
        if (!pausedFrameDrawn || curDebug !== lastPausedDebug || curQual !== lastPausedQuality) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const curSettings = settingsRef.current;
            const activeDpr = getQualityDpr(curSettings.quality);
            const vp = syncCanvasBackingSize(activeDpr);
            ctx.setTransform(activeDpr, 0, 0, activeDpr, 0, 0);
            renderGameScene(
              ctx,
              sim,
              hoverRef.current,
              {
                screenShake: curSettings.screenShake,
                showHealthAndDamage: curSettings.showHealthAndDamage,
                quality: curSettings.quality,
                debugMode: curSettings.debugMode,
                fps: fpsRef.current,
              },
              vp,
            );
          }
          pausedFrameDrawn = true;
          lastPausedDebug = curDebug;
          lastPausedQuality = curQual;
        }
        raf = requestAnimationFrame(loop);
        return;
      }
      pausedFrameDrawn = false;

      stepSimulation(sim, rawDt);

      if (sim.phase === 'victory' && !victoryRecordedRef.current) {
        victoryRecordedRef.current = true;
        if (!workshopLevel) {
          const unusedLawnmowers = sim.lawnmowers.filter((m) => m.armed && !m.used).length;
          const outcome = onVictory(level.worldId, level.levelNum, unusedLawnmowers);
          setVictoryOutcome(outcome);
          if (outcome.awardedKey) soundEngine.playKeyUnlock();
        }
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        const curSettings = settingsRef.current;
        const activeDpr = getQualityDpr(curSettings.quality);
        const vp = syncCanvasBackingSize(activeDpr);
        ctx.setTransform(activeDpr, 0, 0, activeDpr, 0, 0);
        renderGameScene(
          ctx,
          sim,
          hoverRef.current,
          {
            screenShake: curSettings.screenShake,
            showHealthAndDamage: curSettings.showHealthAndDamage,
            quality: curSettings.quality,
            debugMode: curSettings.debugMode,
            fps: fpsRef.current,
          },
          vp,
        );
      }

      hudAccum += rawDt;
      if (hudAccum >= 0.08) {
        hudAccum = 0;
        syncHud();
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [level.worldId, level.levelNum, workshopLevel?.id]);

  // Keyboard shortcuts (supports 1..9 slots)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        if (idx < sim.seedSlots.length) {
          setSelectedSlot((prev) => (prev === idx ? null : idx));
          setShovelActive(false);
          setPlantFoodActive(false);
        }
      } else if (e.key === 'q' || e.key === 'Q') {
        setShovelActive((v) => !v);
        setSelectedSlot(null);
        setPlantFoodActive(false);
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'f' || e.key === 'F') {
        setPlantFoodActive((v) => !v);
        setSelectedSlot(null);
        setShovelActive(false);
      } else if (e.key === 'v' || e.key === 'V') {
        sim.simulationSpeed = sim.simulationSpeed === 1 ? 1.5 : sim.simulationSpeed === 1.5 ? 2 : 1;
        syncHud();
      } else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        if (sim.phase === 'playing') sim.phase = 'paused';
        else if (sim.phase === 'paused') sim.phase = 'playing';
        syncHud();
      } else if (e.key === 'Escape') {
        const cur = toolRef.current;
        const hasActiveTool =
          cur.selectedSlot !== null ||
          cur.shovelActive ||
          cur.plantFoodActive ||
          cur.aimingArtillery !== null ||
          Boolean(sim.pendingMetalSwap);
        if (hasActiveTool) {
          setSelectedSlot(null);
          setShovelActive(false);
          setPlantFoodActive(false);
          cancelPendingMetalSwap(sim);
          setAimingArtillery(null);
        } else if (sim.phase === 'playing') {
          sim.phase = 'paused';
        } else if (sim.phase === 'paused') {
          sim.phase = 'playing';
        }
        syncHud();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pos = getLogicalMousePos(e.clientX, e.clientY, canvas.getBoundingClientRect(), viewportRef.current);
    const sim = simRef.current;
    // Hover sun & coin collection QoL
    if (collectSunAtPoint(sim, pos.x, pos.y, 40)) {
      syncHud();
    }
    const coinsGained = collectCoinAtPoint(sim, pos.x, pos.y, 42);
    if (coinsGained > 0) {
      onEarnCoins(coinsGained);
      syncHud();
    }

    const cell = simPixelToGrid(sim, pos.x, pos.y);
    const { selectedSlot: slotIdx, shovelActive: sh, plantFoodActive: pf, aimingArtillery: aimCell } = toolRef.current;
    if (!cell) {
      hoverRef.current = null;
      return;
    }
    const plantId =
      slotIdx !== null
        ? sim.isConveyor
          ? sim.conveyorQueue?.[slotIdx] ?? null
          : sim.seedSlots[slotIdx]?.plantId ?? null
        : null;
    hoverRef.current = {
      row: cell.row,
      col: cell.col,
      selectedPlant: aimCell ? null : plantId,
      shovelActive: sh,
      plantFoodActive: pf,
      cobAiming: Boolean(aimCell),
      aimMode: aimCell?.kind ?? null,
      canPlace: plantId && !aimCell ? canPlantAt(sim, plantId, cell.row, cell.col) : false,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) return;
    handleCanvasMove(e);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sim = simRef.current;
    if (sim.phase !== 'playing') return;

    const pos = getLogicalMousePos(e.clientX, e.clientY, canvas.getBoundingClientRect(), viewportRef.current);
    if (collectSunAtPoint(sim, pos.x, pos.y, 44)) {
      syncHud();
      return;
    }
    const coinsGained = collectCoinAtPoint(sim, pos.x, pos.y, 44);
    if (coinsGained > 0) {
      onEarnCoins(coinsGained);
      syncHud();
      return;
    }

    const cell = simPixelToGrid(sim, pos.x, pos.y);
    if (!cell) return;

    if (aimingArtillery) {
      if (aimingArtillery.kind === 'cob_cannon') {
        fireCobCannon(sim, aimingArtillery.row, aimingArtillery.col, cell.row, cell.col);
      } else if (aimingArtillery.kind === 'banana_launcher') {
        fireBananaLauncher(sim, aimingArtillery.row, aimingArtillery.col, cell.row, cell.col);
      } else if (aimingArtillery.kind === 'tactical_gatling_pea') {
        fireTacticalGatling(sim, aimingArtillery.row, aimingArtillery.col, cell.row, cell.col);
      } else if (aimingArtillery.kind === 'cotton_plant') {
        applyCottonShield(sim, aimingArtillery.row, aimingArtillery.col, cell.row, cell.col);
      } else if (aimingArtillery.kind === 'holly_barrier') {
        launchHollyBerry(sim, aimingArtillery.row, aimingArtillery.col, cell.row, cell.col);
      } else if (aimingArtillery.kind === 'metal_lettuce') {
        executeMetalLettuceSwap(sim, cell.row, cell.col);
      } else if (aimingArtillery.kind === 'mecha_pea') {
        activateMechaPeaClone(sim, aimingArtillery.row, aimingArtillery.col, cell.row, cell.col);
      }
      setAimingArtillery(null);
      syncHud();
      return;
    }

    if (shovelActive) {
      if (shovelAt(sim, cell.row, cell.col)) {
        setShovelActive(false);
        syncHud();
      }
      return;
    }

    if (plantFoodActive) {
      if (triggerPlantFood(sim, cell.row, cell.col)) {
        setPlantFoodActive(false);
        syncHud();
      }
      return;
    }

    if (selectedSlot !== null) {
      const res = sim.isConveyor
        ? plantConveyorSeedAt(sim, selectedSlot, cell.row, cell.col)
        : plantSeedAt(sim, selectedSlot, cell.row, cell.col);
      if (res.ok) {
        setSelectedSlot(null);
        if (res.pendingSwap) {
          setAimingArtillery({ row: res.pendingSwap.row, col: res.pendingSwap.col, kind: 'metal_lettuce' });
        }
        syncHud();
      }
      return;
    }

    // Mine Cart plant relocation in Wild West / Mine Rail levels
    const gridCell = sim.grid[cell.row]?.[cell.col];
    if (gridCell?.hasMineCart) {
      if (
        sim.selectedCartCell &&
        sim.selectedCartCell.col === cell.col &&
        sim.selectedCartCell.row !== cell.row &&
        !gridCell.inner
      ) {
        if (moveMineCartPlant(sim, sim.selectedCartCell.row, sim.selectedCartCell.col, cell.row)) {
          sim.selectedCartCell = null;
          syncHud();
          return;
        }
      }
      if (gridCell.inner && gridCell.inner.id !== 'pen_ka' && !gridCell.inner.isProtectedSeed) {
        sim.selectedCartCell =
          sim.selectedCartCell?.row === cell.row && sim.selectedCartCell?.col === cell.col
            ? null
            : { row: cell.row, col: cell.col };
        syncHud();
        return;
      }
      sim.selectedCartCell = null;
    } else if (sim.selectedCartCell) {
      sim.selectedCartCell = null;
    }

    const clickedInner = gridCell?.inner;
    if (
      (clickedInner?.id === 'cob_cannon' ||
        clickedInner?.id === 'banana_launcher' ||
        clickedInner?.id === 'tactical_gatling_pea' ||
        clickedInner?.id === 'cotton_plant' ||
        clickedInner?.id === 'mecha_pea') &&
      (clickedInner.cobCooldown ?? 0) <= 0
    ) {
      setAimingArtillery({ row: cell.row, col: cell.col, kind: clickedInner.id });
      return;
    }
    if (clickedInner?.id === 'holly_barrier' && clickedInner.charges > 0) {
      setAimingArtillery({ row: cell.row, col: cell.col, kind: 'holly_barrier' });
      return;
    }

    // Check clickable active plant abilities (Apio Furtivo, Higo de Obsidiana, Rosa de Jericó, etc.)
    if (triggerPlantClickAbility(sim, cell.row, cell.col)) {
      syncHud();
    }
  };

  return (
    <div className="fixed inset-0 h-[100dvh] w-[100vw] overflow-hidden bg-stone-950 text-stone-100 select-none">
      {/* True 100vw x 100dvh Full-Bleed Garden Canvas Stage (zero black bars on PC & mobile) */}
      <div className="h-full w-full">
        <canvas
          ref={canvasRef}
          data-testid="battle-canvas"
          onPointerMove={handleCanvasMove}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={() => {
            // Release transient hover after touch lift so ghost preview does not stick
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            cancelPendingMetalSwap(simRef.current);
            setAimingArtillery(null);
            setSelectedSlot(null);
            setShovelActive(false);
            setPlantFoodActive(false);
            syncHud();
          }}
          className="block h-full w-full touch-none"
        />
      </div>

      {/* Minimal Floating Top-Left HUD: Sun, Coins & Single-Row Seed/Conveyor Bar */}
      <div
        className="pointer-events-none fixed z-20 flex items-center gap-1.5 sm:gap-2"
        style={
          isCompact
            ? {
                top: 'max(0.25rem, env(safe-area-inset-top))',
                left: 'max(0.5rem, env(safe-area-inset-left))',
                right: 'calc(max(0.5rem, env(safe-area-inset-right)) + 46px)',
              }
            : {
                top: '0.75rem',
                left: '0.75rem',
                right: '4.5rem',
              }
        }
      >
        <div className="pointer-events-auto flex shrink-0 items-center gap-1">
          {!hud.isConveyor && (
            <div
              className={`flex items-center gap-1 rounded-xl border border-amber-400/50 bg-stone-950/85 backdrop-blur-sm font-mono-nums shadow-lg ${
                isCompact ? 'h-10 px-2 py-0.5' : 'min-h-[44px] px-3 py-1.5'
              }`}
            >
              <Sun className={`${isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} text-amber-300 shrink-0`} />
              <span data-testid="hud-sun" className={`${isCompact ? 'text-xs' : 'text-sm'} font-bold text-amber-200`}>
                {hud.sun}
              </span>
            </div>
          )}

          <div
            data-testid="hud-coins"
            className={`flex items-center gap-1 rounded-xl border border-amber-500/40 bg-stone-950/85 backdrop-blur-sm font-mono-nums shadow-lg ${
              isCompact ? 'h-10 px-2 py-0.5' : 'min-h-[44px] px-2.5 py-1.5'
            }`}
          >
            <Coins className={`${isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} text-amber-400 shrink-0`} />
            <span className={`${isCompact ? 'text-[11px]' : 'text-xs'} font-bold text-amber-300`}>{coins}</span>
          </div>
        </div>

        <div
          className={`pointer-events-auto flex min-w-0 flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-stone-700/70 bg-stone-950/80 backdrop-blur-sm shadow-lg ${
            isCompact ? 'p-0.5' : 'p-1'
          }`}
        >
          {hud.isConveyor ? (
            <>
              <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
                {t('conveyorLabel')}
              </span>
              {hud.conveyorQueue.length === 0 ? (
                <span className="px-2 text-[11px] text-stone-400">...</span>
              ) : (
                hud.conveyorQueue.map((pid, idx) => {
                  const def = resolvePlantDef(pid);
                  const active = selectedSlot === idx;
                  return (
                    <button
                      key={`${pid}-${idx}`}
                      type="button"
                      onClick={() => {
                        setSelectedSlot((p) => (p === idx ? null : idx));
                        setShovelActive(false);
                        setPlantFoodActive(false);
                      }}
                      title={`${def.name} (${t('freeLabel')})`}
                      className={`flex shrink-0 flex-col items-center justify-center rounded-lg border p-0.5 transition-colors ${
                        isCompact ? 'h-9 w-9 min-h-[38px] min-w-[38px]' : 'min-h-[44px] min-w-[44px] h-12 w-12 p-1'
                      } ${
                        active ? 'border-emerald-400 bg-emerald-950' : 'border-stone-700 bg-stone-800/90 hover:border-stone-500'
                      }`}
                    >
                      <PlantThumb plantId={pid} size={isCompact ? 21 : 28} />
                      <span className="text-[8px] font-bold text-emerald-300 leading-none">{t('freeLabel')}</span>
                    </button>
                  );
                })
              )}
            </>
          ) : (
            hud.slots.map((slot, idx) => {
              const def = resolvePlantDef(slot.plantId);
              const cost = getPlantCost(simRef.current, slot.plantId);
              const ready = slot.cooldownRemaining <= 0;
              const affordable = hud.sun >= cost;
              const active = selectedSlot === idx;
              const frame = getSeedCardFrameStyle(slot.plantId);
              const pct =
                slot.cooldownTotal > 0 ? Math.min(100, (slot.cooldownRemaining / slot.cooldownTotal) * 100) : 0;

              return (
                <button
                  key={`${slot.plantId}-${idx}`}
                  type="button"
                  disabled={!ready || !affordable}
                  onClick={() => {
                    setSelectedSlot((p) => (p === idx ? null : idx));
                    setShovelActive(false);
                    setPlantFoodActive(false);
                  }}
                  title={showKeyHints ? `${def.name} (${cost} soles) [${idx + 1}]` : `${def.name} (${cost} soles)`}
                  style={frame.customColor && !active ? { borderColor: frame.customColor } : undefined}
                  className={`relative flex shrink-0 flex-col items-center justify-between overflow-hidden rounded-lg border transition-colors ${
                    isCompact ? 'h-9 w-10 min-h-[38px] min-w-[40px] p-0.5' : 'min-h-[44px] min-w-[44px] h-13 w-14 p-1'
                  } ${
                    active
                      ? 'border-emerald-400 bg-emerald-950'
                      : !affordable || !ready
                      ? 'border-stone-800 bg-stone-900/60 opacity-50'
                      : frame.borderClass
                      ? `${frame.borderClass} bg-stone-800/90`
                      : 'border-stone-700 bg-stone-800/90 hover:border-stone-500'
                  }`}
                >
                  {pct > 0 && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                      style={{ height: `${pct}%` }}
                    />
                  )}
                  {showKeyHints && (
                    <span className="pointer-events-none absolute top-0.5 left-1 text-[8px] font-bold text-stone-400 font-mono-nums">
                      {idx + 1}
                    </span>
                  )}
                  <PlantThumb plantId={slot.plantId} size={isCompact ? 21 : 28} />
                  <span className={`${isCompact ? 'text-[9px]' : 'text-[10px]'} font-bold text-amber-300 font-mono-nums leading-none`}>
                    {cost}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Minimal Floating Top-Right Pause Button + Optional Zomboss HP Bar */}
      <div
        className="fixed z-20 flex flex-col items-end gap-1.5"
        style={
          isCompact
            ? {
                top: 'max(0.25rem, env(safe-area-inset-top))',
                right: 'max(0.5rem, env(safe-area-inset-right))',
              }
            : {
                top: '0.75rem',
                right: '0.75rem',
              }
        }
      >
        <button
          type="button"
          data-testid="battle-pause-btn"
          onClick={() => {
            simRef.current.phase = simRef.current.phase === 'paused' ? 'playing' : 'paused';
            syncHud();
          }}
          aria-label={hud.phase === 'paused' ? t('resumeBtn') : t('pauseTitle')}
          className={`flex items-center justify-center rounded-xl border border-stone-600/80 bg-stone-950/85 text-stone-100 backdrop-blur-sm shadow-lg transition-colors hover:bg-stone-800 ${
            isCompact ? 'h-10 w-10 min-h-[40px] min-w-[40px] p-2' : 'min-h-[44px] min-w-[44px] p-2.5'
          }`}
        >
          {hud.phase === 'paused' ? <Play className="h-4 w-4 sm:h-5 sm:w-5" /> : <Pause className="h-4 w-4 sm:h-5 sm:w-5" />}
        </button>

        {hud.zombossHp !== null && (
          <div
            data-testid="zomboss-hp-bar"
            className="pointer-events-none w-48 sm:w-68 rounded-xl border border-rose-500/70 bg-stone-950/85 p-1.5 sm:p-2 backdrop-blur-sm shadow-lg"
          >
            <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-bold text-rose-300">
              <span className="truncate">{hud.zombossName} · F{hud.zombossPhase}/3</span>
              <span className="shrink-0 font-mono-nums">{hud.zombossHp}/{hud.zombossMaxHp}</span>
            </div>
            <div className="mt-1 h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-stone-800">
              <div
                className="h-full bg-rose-500 transition-all duration-150"
                style={{ width: `${Math.max(0, Math.min(100, (hud.zombossHp / Math.max(1, hud.zombossMaxHp)) * 100))}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Minimal Floating Bottom-Left Tools: Nutriente & Pala */}
      <div
        className="fixed z-20 flex items-center gap-1.5"
        style={
          isCompact
            ? {
                bottom: 'max(0.25rem, env(safe-area-inset-bottom))',
                left: 'max(0.5rem, env(safe-area-inset-left))',
              }
            : {
                bottom: '0.75rem',
                left: '0.75rem',
              }
        }
      >
        <button
          type="button"
          disabled={hud.plantFood <= 0}
          onClick={() => {
            setPlantFoodActive((v) => !v);
            setSelectedSlot(null);
            setShovelActive(false);
          }}
          className={`flex items-center gap-1 rounded-xl border font-bold backdrop-blur-sm shadow-lg whitespace-nowrap transition-colors ${
            isCompact ? 'min-h-[38px] px-2.5 py-1 text-[11px]' : 'min-h-[44px] min-w-[44px] gap-1.5 px-3 py-2 text-xs'
          } ${
            plantFoodActive
              ? 'border-emerald-400 bg-emerald-600/95 text-white'
              : 'border-emerald-600/60 bg-stone-950/85 text-emerald-300 hover:bg-emerald-950/85 disabled:opacity-40'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span>
            {t('nutrient')} ({hud.plantFood}/3)
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShovelActive((v) => !v);
            setSelectedSlot(null);
            setPlantFoodActive(false);
          }}
          title={goldenShovel ? t('goldenShovel') : t('shovel')}
          className={`flex items-center gap-1 rounded-xl border font-bold backdrop-blur-sm shadow-lg whitespace-nowrap transition-colors ${
            isCompact ? 'min-h-[38px] px-2.5 py-1 text-[11px]' : 'min-h-[44px] min-w-[44px] gap-1.5 px-3 py-2 text-xs'
          } ${
            shovelActive
              ? 'border-rose-400 bg-rose-600/95 text-white'
              : goldenShovel
              ? 'border-amber-400/70 bg-stone-950/85 text-amber-200 hover:bg-amber-950/80'
              : 'border-stone-600/70 bg-stone-950/85 text-stone-200 hover:bg-stone-800/90'
          }`}
        >
          <Shovel className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span>
            {goldenShovel ? t('goldenShovel') : t('shovel')}
            {showKeyHints ? ' (Q)' : ''}
          </span>
        </button>
      </div>

      {/* Minimal Floating Bottom-Right Level & Wave Progress Capsule */}
      <div
        className={`pointer-events-none fixed z-20 flex flex-col items-end gap-0.5 rounded-xl border border-stone-700/70 bg-stone-950/80 backdrop-blur-sm shadow-lg ${
          isCompact ? 'px-2.5 py-1' : 'px-3 py-1.5 gap-1'
        }`}
        style={
          isCompact
            ? {
                bottom: 'max(0.25rem, env(safe-area-inset-bottom))',
                right: 'max(0.5rem, env(safe-area-inset-right))',
              }
            : {
                bottom: '0.75rem',
                right: '0.75rem',
              }
        }
      >
        <div className={`flex items-center gap-1.5 font-semibold text-stone-200 ${isCompact ? 'text-[10px]' : 'text-[11px] gap-2'}`}>
          <span className="max-w-[125px] truncate sm:max-w-none">
            {workshopLevel ? workshopLevel.name : level.worldName}
          </span>
          <span className="text-stone-400 font-mono-nums">
            {workshopLevel ? 'Taller' : `Nv.${level.levelNum}/10`}
          </span>
          {level.levelMode === 'save_our_seeds' && (
            <span className="text-emerald-300">· Prot:{hud.protectedCount}</span>
          )}
          {hud.surviveRemaining !== null && (
            <span className="text-sky-300 font-mono-nums">· ⏱{hud.surviveRemaining}s</span>
          )}
          {hud.maxPlantsLost !== null && (
            <span className="text-rose-300 font-mono-nums">
              · Bajas:{hud.plantsLostCount}/{hud.maxPlantsLost}
            </span>
          )}
          {hud.maxPlantsOnBoard !== null && (
            <span className="text-lime-300 font-mono-nums">
              · Plantas:{hud.boardPlantCount}/{hud.maxPlantsOnBoard}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] sm:text-[10px] text-stone-400">{t('waveProgress')}</span>
          <div className="h-1.5 w-20 sm:w-32 overflow-hidden rounded-full bg-stone-800">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${hud.progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Portrait Mobile Orientation Prompt */}
      {isPortraitMobile && !portraitDismissed && (
        <div
          data-testid="portrait-orientation-warning"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-stone-950/92 p-6 text-center"
        >
          <div className="max-w-xs space-y-3 rounded-2xl border-2 border-amber-400/60 bg-stone-900 p-6 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/20 text-amber-300">
              <Smartphone className="h-6 w-6 rotate-90" />
            </div>
            <h2 className="font-display text-lg font-bold text-white">Gira tu celular a horizontal</h2>
            <p className="text-xs leading-relaxed text-stone-300">
              PVZ V2026 está optimizado para modo horizontal (landscape) para ver todo el jardín y tocar las casillas con precisión.
            </p>
            <button
              type="button"
              data-testid="dismiss-portrait-warning-btn"
              onClick={() => setPortraitDismissed(true)}
              className="min-h-[44px] w-full rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
            >
              Continuar así
            </button>
          </div>
        </div>
      )}

      {/* Manual Artillery / Ability Aim Banner */}
      {aimingArtillery && (
        <div className="pointer-events-none fixed top-12 sm:top-16 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-rose-400 bg-rose-950/90 px-3 py-1 text-center text-[11px] sm:text-xs font-bold text-rose-100 shadow-lg backdrop-blur-sm whitespace-nowrap">
          Modo mira (
          {aimingArtillery.kind === 'banana_launcher'
            ? 'Lanzaplátanos'
            : aimingArtillery.kind === 'tactical_gatling_pea'
            ? 'Guisantralladora Táctica'
            : aimingArtillery.kind === 'cotton_plant'
            ? 'Planta de Algodón'
            : aimingArtillery.kind === 'holly_barrier'
            ? 'Barrera de Acebo'
            : aimingArtillery.kind === 'metal_lettuce'
            ? 'Lechuga Metálica ↔'
            : aimingArtillery.kind === 'mecha_pea'
            ? 'Mecha-Guisante (Clon 50 ☀)'
            : 'Mazorcañón'}
          ):{' '}
          {aimingArtillery.kind === 'mecha_pea'
            ? 'toca sobre un zombi enemigo'
            : aimingArtillery.kind === 'metal_lettuce'
            ? 'toca la casilla o planta destino'
            : 'toca una casilla objetivo'}
          {showKeyHints ? ' · Esc cancela' : ''}
        </div>
      )}

      {/* Last Stand Prep Banner */}
      {hud.planningPhase && hud.phase === 'playing' && (
        <div className="fixed top-12 sm:top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-xl border border-amber-400/70 bg-stone-900/95 px-3 py-1.5 shadow-xl backdrop-blur-sm">
          <span className="text-[11px] sm:text-xs font-bold text-amber-300 whitespace-nowrap">
            {t('lastStandPrep', { sun: hud.sun })}
          </span>
          <button
            type="button"
            data-testid="start-last-stand-btn"
            onClick={() => {
              startLastStandBattle(simRef.current);
              syncHud();
            }}
            className="min-h-[38px] sm:min-h-[44px] rounded-lg bg-emerald-600 px-3 sm:px-4 py-1 text-xs font-bold text-white hover:bg-emerald-500 whitespace-nowrap"
          >
            {t('toBattle')}
          </button>
        </div>
      )}

      {/* Centered Pause Modal */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl border border-stone-700 bg-stone-900 p-4 sm:p-6 text-center shadow-2xl">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">{t('pauseTitle')}</h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-400">
              {workshopLevel ? workshopLevel.name : `${level.worldName} · Nv. ${level.levelNum}/10`} ·{' '}
              {workshopLevel?.timeOfDay === 'sunset'
                ? 'Atardecer'
                : workshopLevel?.timeOfDay === 'storm'
                ? 'Tormenta'
                : workshopLevel?.timeOfDay === 'night' || level.timeOfDay === 'night'
                ? 'Noche'
                : level.timeOfDay === 'twilight'
                ? 'Crepúsculo'
                : 'Día'}
            </p>
            <div className="mt-3 sm:mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  simRef.current.phase = 'playing';
                  syncHud();
                }}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
              >
                <Play className="h-4 w-4 fill-current" />
                {t('resumeBtn')}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="battle-speed-btn"
                  onClick={() => {
                    const cur = simRef.current.simulationSpeed;
                    simRef.current.simulationSpeed = cur === 1 ? 1.5 : cur === 1.5 ? 2 : 1;
                    syncHud();
                  }}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-bold text-stone-200 hover:bg-stone-700 font-mono-nums"
                >
                  <FastForward className="h-4 w-4 text-amber-300" />
                  {t('speedLabel')}: {hud.speed}x
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-bold text-stone-200 hover:bg-stone-700"
                >
                  {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
                  {t('soundLabel')}: {muted ? t('muted') : t('active')}
                </button>
              </div>

              <button
                type="button"
                disabled={!hud.canAdvanceWave}
                onClick={() => {
                  if (advanceWaveEarly(simRef.current)) {
                    simRef.current.phase = 'playing';
                    syncHud();
                  }
                }}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-500/50 bg-amber-950/60 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-900/60 disabled:opacity-40"
              >
                <FastForward className="h-4 w-4" />
                {t('advanceWave')}
              </button>

              <button
                type="button"
                data-testid="pause-settings-btn"
                onClick={onOpenSettings}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-950/70 px-5 py-2.5 text-sm font-semibold text-emerald-200 hover:bg-emerald-900/70"
              >
                <Settings className="h-4 w-4" />
                {t('settings')}
              </button>

              <button
                type="button"
                onClick={restartLevel}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-stone-700 bg-stone-800 px-5 py-2.5 text-sm font-semibold text-stone-200 hover:bg-stone-700"
              >
                <RotateCcw className="h-4 w-4" />
                {t('restartLevelBtn')}
              </button>

              <button
                type="button"
                data-testid={onBackToWorkshop ? 'back-to-workshop-btn' : undefined}
                onClick={onBackToWorkshop ?? onExitToMap}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-stone-800 px-5 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-950/60"
              >
                <LogOut className="h-4 w-4" />
                {onBackToWorkshop ? 'Volver al Taller' : t('exitMenuBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Overlay */}
      {hud.phase === 'victory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-emerald-500/60 bg-stone-900 p-4 sm:p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-emerald-400">
              {level.isFinalGameBattle ? t('championTitle') : t('victoryTitle')}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-300">
              {workshopLevel
                ? `¡Completaste el nivel del Taller "${workshopLevel.name}"!`
                : `Completaste ${level.worldName} — Nivel ${level.levelNum}`}
            </p>

            {(level.isFinalGameBattle || victoryOutcome?.unlockedFinalTrophy) && (
              <div className="mt-3 space-y-1 rounded-xl border border-yellow-400/70 bg-yellow-950/50 p-3 text-xs text-yellow-200">
                <div className="text-sm font-bold text-yellow-300">TROFEO DORADO PVZ V2026 VERSIÓN 1.0</div>
                <p>¡Derrotaste al Zombot Fortaleza Asedio en el Reino Medieval y completaste los 380 niveles de la campaña!</p>
              </div>
            )}

            {victoryOutcome && (
              <div className="mt-3 space-y-1 rounded-xl border border-amber-500/40 bg-amber-950/40 p-2.5 text-xs text-amber-200">
                <div className="flex items-center justify-center gap-1.5 text-sm font-bold text-amber-300 font-mono-nums">
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span>+{victoryOutcome.totalCoinsAwarded} monedas ganadas</span>
                </div>
                <div className="text-stone-300 font-mono-nums">
                  +{victoryOutcome.victoryCoins} victoria · +{victoryOutcome.mowerCoins} por podadoras intactas
                </div>
              </div>
            )}

            {victoryOutcome?.awardedPlant && (
              <div className="mt-3 flex items-center justify-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-2.5">
                <PlantThumb plantId={victoryOutcome.awardedPlant} size={42} />
                <div className="text-left">
                  <div className="text-xs font-bold text-emerald-300">¡Nueva Planta Desbloqueada!</div>
                  <div className="text-sm sm:text-base font-bold text-white">
                    {resolvePlantDef(victoryOutcome.awardedPlant).name}
                  </div>
                </div>
              </div>
            )}

            {(victoryOutcome?.awardedKey || victoryOutcome?.awardedSecondKey) && (
              <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-950/60 p-2.5 font-bold text-amber-300">
                <KeyRound className="h-5 w-5 text-amber-400" />
                <span>+1 Llave Universal obtenida</span>
              </div>
            )}

            <div className="mt-4 sm:mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={restartLevel}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-4 py-2 text-sm font-semibold text-stone-200 hover:bg-stone-700"
              >
                <RotateCcw className="h-4 w-4" />
                {t('replayBtn')}
              </button>
              <button
                type="button"
                data-testid={onBackToWorkshop ? 'back-to-workshop-btn' : undefined}
                onClick={onBackToWorkshop ?? onExitToMap}
                className="min-h-[44px] rounded-xl bg-emerald-600 px-6 py-2 text-sm font-bold text-white hover:bg-emerald-500"
              >
                {onBackToWorkshop ? 'Volver al Taller' : t('continueMapBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {hud.phase === 'gameover' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-4">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-rose-500/60 bg-stone-900 p-5 sm:p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-rose-400">{t('defeatTitle')}</h2>
            <p className="mt-2 text-xs sm:text-sm text-stone-300">
              {hud.loseReason || t('defeatSub')}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                data-testid={onBackToWorkshop ? 'back-to-workshop-btn' : undefined}
                onClick={onBackToWorkshop ?? onExitToMap}
                className="min-h-[44px] rounded-xl border border-stone-700 bg-stone-800 px-4 py-2 text-sm font-semibold text-stone-200 hover:bg-stone-700"
              >
                {onBackToWorkshop ? 'Volver al Taller' : t('backToMapBtn')}
              </button>
              <button
                type="button"
                onClick={restartLevel}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-600 px-6 py-2 text-sm font-bold text-white hover:bg-rose-500"
              >
                <RotateCcw className="h-4 w-4" />
                {t('retryBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
