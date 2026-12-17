import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Coins,
  Compass,
  FastForward,
  GraduationCap,
  KeyRound,
  RotateCcw,
  Shovel,
  Sparkles,
  Sun,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { renderGameScene, HoverInfo } from '../game/renderer';
import { AppSettings, getQualityDpr } from '../game/settings';
import { useDeviceMode } from '../game/useDeviceMode';
import {
  CANVAS_H,
  CANVAS_W,
  CELL_H,
  CELL_W,
  COLS,
  CanvasViewport,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  MOWER_X,
  ROWS,
  canPlantAt,
  clearAllBattleTimersAndEntities,
  collectCoinAtPoint,
  collectSunAtPoint,
  computeCanvasViewport,
  createGameSimulation,
  createPlantInstance,
  getLogicalMousePos,
  getPlantCost,
  pixelToGrid,
  plantSeedAt,
  shovelAt,
  spawnZombie,
  stepSimulation,
  triggerPlantFood,
} from '../game/rules';
import { GameSimulationState, PlantId } from '../game/types';
import { PlantThumb } from './SpriteThumb';

export type TutorialLevelNum = 1 | 2 | 3;

interface TutorialBoardProps {
  settings: AppSettings;
  alreadyRewarded: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

interface TutorialSetup {
  levelNum: TutorialLevelNum;
  title: string;
  deck: PlantId[];
  activeRows: number[];
}

const TUTORIAL_SETUPS: Record<TutorialLevelNum, TutorialSetup> = {
  1: {
    levelNum: 1,
    title: 'Nivel 1 · Soles y Defensa',
    deck: ['sunflower', 'peashooter'],
    activeRows: [0, 1, 2, 3, 4],
  },
  2: {
    levelNum: 2,
    title: 'Nivel 2 · Pala y Muro',
    deck: ['sunflower', 'peashooter', 'wallnut'],
    activeRows: [0, 1, 2, 3, 4],
  },
  3: {
    levelNum: 3,
    title: 'Nivel 3 · Nutriente y Podadora',
    deck: ['sunflower', 'peashooter', 'wallnut', 'cherry_bomb'],
    activeRows: [0, 1, 2, 3, 4],
  },
};

interface TutorialRuntimeState {
  levelNum: TutorialLevelNum;
  // Level 1 checkpoints
  l1PlantedSunflower: boolean;
  l1CollectedSun: boolean;
  l1PlantedPeashooter: boolean;
  l1PeashooterRow: number;
  l1WaveSpawned: boolean;
  l1BonusSunTimer: number;
  // Level 2 checkpoints
  l2ShoveledMisplaced: boolean;
  l2PlantedWallnut: boolean;
  l2WallnutRow: number;
  l2WaveSpawned: boolean;
  // Level 3 checkpoints
  l3UsedPlantFood: boolean;
  l3RunnerSpawned: boolean;
  l3RunnerRow: number;
  l3MowerTriggered: boolean;
  l3FinalWaveSpawned: boolean;
  // Completion
  levelDone: boolean;
}

function createTutorialSimulation(levelNum: TutorialLevelNum, defaultSpeed: 1 | 1.5): {
  sim: GameSimulationState;
  tut: TutorialRuntimeState;
} {
  const setup = TUTORIAL_SETUPS[levelNum];
  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: setup.deck,
  });
  sim.isTutorial = true;
  sim.spawnQueue = [];
  sim.totalSpawns = 0;
  sim.graceTimer = 999999;
  sim.weatherEvent = 'none';
  sim.activeWeather = null;
  sim.boardHazard = 'none';
  sim.simulationSpeed = defaultSpeed;

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      sim.grid[r][c].hazard = null;
    }
  }

  const tut: TutorialRuntimeState = {
    levelNum,
    l1PlantedSunflower: false,
    l1CollectedSun: false,
    l1PlantedPeashooter: false,
    l1PeashooterRow: 2,
    l1WaveSpawned: false,
    l1BonusSunTimer: 2.5,
    l2ShoveledMisplaced: false,
    l2PlantedWallnut: false,
    l2WallnutRow: 2,
    l2WaveSpawned: false,
    l3UsedPlantFood: false,
    l3RunnerSpawned: false,
    l3RunnerRow: 4,
    l3MowerTriggered: false,
    l3FinalWaveSpawned: false,
    levelDone: false,
  };

  if (levelNum === 1) {
    // Enough sun from second 0 to plant Girasol (50) + Lanzaguisantes (100) right away without stalling
    sim.sun = 150;
    sim.plantFood = 0;
    sim.skySunTimer = 4.0;
  } else if (levelNum === 2) {
    sim.sun = 225;
    sim.plantFood = 0;
    sim.skySunTimer = 5.0;
    // Pre-place 1 Girasol and 1 misplaced Lanzaguisantes right at the front
    sim.grid[2][0].inner = createPlantInstance(sim, 'sunflower', 2, 0);
    sim.grid[2][7].inner = createPlantInstance(sim, 'peashooter', 2, 7);
  } else {
    sim.sun = 300;
    sim.plantFood = 2;
    sim.skySunTimer = 5.5;
    for (const r of [1, 2, 3]) {
      sim.grid[r][0].inner = createPlantInstance(sim, 'sunflower', r, 0);
      sim.grid[r][2].inner = createPlantInstance(sim, 'peashooter', r, 2);
      sim.grid[r][5].inner = createPlantInstance(sim, 'wallnut', r, 5);
    }
    // Initial targets in rows 1-3 so Plant Food feels epic immediately
    spawnZombie(sim, 'conehead', 2, CANVAS_W - 70);
    spawnZombie(sim, 'basic', 1, CANVAS_W - 35);
    spawnZombie(sim, 'basic', 3, CANVAS_W - 20);
  }

  return { sim, tut };
}

function getGuidance(
  sim: GameSimulationState,
  tut: TutorialRuntimeState,
  selectedSlot: number | null,
  shovelActive: boolean,
  plantFoodActive: boolean,
): {
  message: string;
  highlightSlot: number | null;
  highlightShovel: boolean;
  highlightPlantFood: boolean;
  targetCell: { row: number; col: number } | null;
  highlightSun: boolean;
  highlightMowerRow: number | null;
} {
  if (tut.levelDone) {
    return {
      message:
        tut.levelNum === 3
          ? '¡Tutorial completado! Ya dominas soles, pala, defensa, nutrientes y podadoras.'
          : `¡Nivel ${tut.levelNum} superado! Avanza al siguiente entrenamiento.`,
      highlightSlot: null,
      highlightShovel: false,
      highlightPlantFood: false,
      targetCell: null,
      highlightSun: false,
      highlightMowerRow: null,
    };
  }

  if (tut.levelNum === 1) {
    if (!tut.l1PlantedSunflower) {
      return {
        message: 'Paso 1/3: Toca el Girasol y plántalo en cualquier casilla libre del jardín.',
        highlightSlot: selectedSlot === 0 ? null : 0,
        highlightShovel: false,
        highlightPlantFood: false,
        targetCell: selectedSlot === 0 && canPlantAt(sim, 'sunflower', 2, 1) ? { row: 2, col: 1 } : null,
        highlightSun: false,
        highlightMowerRow: null,
      };
    }
    if (!tut.l1PlantedPeashooter && sim.sun < 100) {
      return {
        message: 'Paso 2/3: Recoge los soles cayendo hasta juntar 100 ☀.',
        highlightSlot: null,
        highlightShovel: false,
        highlightPlantFood: false,
        targetCell: null,
        highlightSun: true,
        highlightMowerRow: null,
      };
    }
    if (!tut.l1PlantedPeashooter) {
      return {
        message: 'Paso 3/3: Selecciona el Lanzaguisantes y plántalo en cualquier casilla libre.',
        highlightSlot: selectedSlot === 1 ? null : 1,
        highlightShovel: false,
        highlightPlantFood: false,
        targetCell:
          selectedSlot === 1 && canPlantAt(sim, 'peashooter', 2, 2) ? { row: 2, col: 2 } : null,
        highlightSun: false,
        highlightMowerRow: null,
      };
    }
    return {
      message: '¡Bien! Recoge soles y refuerza tu fila hasta derrotar a los 2 zombis.',
      highlightSlot: null,
      highlightShovel: false,
      highlightPlantFood: false,
      targetCell: null,
      highlightSun: sim.suns.some((s) => !s.collected),
      highlightMowerRow: null,
    };
  }

  if (tut.levelNum === 2) {
    if (!tut.l2ShoveledMisplaced) {
      return {
        message: 'Paso 1/3: Selecciona la Pala y quita el Lanzaguisantes adelantado (o cualquier planta).',
        highlightSlot: null,
        highlightShovel: !shovelActive,
        highlightPlantFood: false,
        targetCell: shovelActive && sim.grid[2][7].inner ? { row: 2, col: 7 } : null,
        highlightSun: false,
        highlightMowerRow: null,
      };
    }
    if (!tut.l2PlantedWallnut) {
      return {
        message: 'Paso 2/3: Selecciona la Nuez y colócala en cualquier casilla libre para frenar al Caracono.',
        highlightSlot: selectedSlot === 2 ? null : 2,
        highlightShovel: false,
        highlightPlantFood: false,
        targetCell: selectedSlot === 2 && canPlantAt(sim, 'wallnut', 2, 5) ? { row: 2, col: 5 } : null,
        highlightSun: false,
        highlightMowerRow: null,
      };
    }
    return {
      message: 'Paso 3/3: Cubre tus carriles con Lanzaguisantes y resiste la oleada.',
      highlightSlot: sim.sun >= 100 ? 1 : null,
      highlightShovel: false,
      highlightPlantFood: false,
      targetCell: null,
      highlightSun: sim.suns.some((s) => !s.collected),
      highlightMowerRow: null,
    };
  }

  // Level 3
  if (!tut.l3UsedPlantFood) {
    return {
      message: 'Paso 1/3: Activa Nutriente y tócalo sobre cualquier planta aliada.',
      highlightSlot: null,
      highlightShovel: false,
      highlightPlantFood: !plantFoodActive && sim.plantFood > 0,
      targetCell: plantFoodActive && sim.grid[2][2].inner ? { row: 2, col: 2 } : null,
      highlightSun: false,
      highlightMowerRow: null,
    };
  }
  if (!tut.l3MowerTriggered) {
    return {
      message: `Paso 2/3: ¡Mira el carril ${tut.l3RunnerRow + 1}! La Podadora barre toda la fila al contacto.`,
      highlightSlot: null,
      highlightShovel: false,
      highlightPlantFood: false,
      targetCell: null,
      highlightSun: false,
      highlightMowerRow: tut.l3RunnerRow,
    };
  }
  return {
    message: 'Paso 3/3: Remata la oleada final usando tus plantas, Nutriente o Petacereza.',
    highlightSlot: null,
    highlightShovel: false,
    highlightPlantFood: false,
    targetCell: null,
    highlightSun: sim.suns.some((s) => !s.collected),
    highlightMowerRow: null,
  };
}

export function TutorialBoard({
  settings,
  alreadyRewarded,
  onComplete,
  onSkip,
}: TutorialBoardProps) {
  const device = useDeviceMode();
  const isCompact = device.isMobileUI;
  const isCompactRef = useRef(isCompact);
  isCompactRef.current = isCompact;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverRef = useRef<HoverInfo | null>(null);
  const viewportRef = useRef<CanvasViewport>({
    viewW: CANVAS_W,
    viewH: CANVAS_H,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  });

  const [levelNum, setLevelNum] = useState<TutorialLevelNum>(1);
  const initialRef = useRef(createTutorialSimulation(1, settings.defaultSpeed));
  const simRef = useRef<GameSimulationState>(initialRef.current.sim);
  const tutRef = useRef<TutorialRuntimeState>(initialRef.current.tut);

  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [shovelActive, setShovelActive] = useState(false);
  const [plantFoodActive, setPlantFoodActive] = useState(false);
  const [transientAlert, setTransientAlert] = useState<string | null>(null);

  const toolRef = useRef({ selectedSlot, shovelActive, plantFoodActive });
  toolRef.current = { selectedSlot, shovelActive, plantFoodActive };

  const [hud, setHud] = useState(() => ({
    sun: simRef.current.sun,
    plantFood: simRef.current.plantFood,
    speed: simRef.current.simulationSpeed,
    slots: simRef.current.seedSlots.map((s) => ({ ...s })),
    levelDone: false,
    failed: false,
  }));

  const syncHud = () => {
    const curSim = simRef.current;
    const curTut = tutRef.current;
    setHud({
      sun: curSim.sun,
      plantFood: curSim.plantFood,
      speed: curSim.simulationSpeed,
      slots: curSim.seedSlots.map((s) => ({ ...s })),
      levelDone: curTut.levelDone,
      failed: curSim.phase === 'gameover',
    });
  };

  const applyToolState = (nextSlot: number | null, nextShovel: boolean, nextPF: boolean) => {
    toolRef.current = { selectedSlot: nextSlot, shovelActive: nextShovel, plantFoodActive: nextPF };
    setSelectedSlot(nextSlot);
    setShovelActive(nextShovel);
    setPlantFoodActive(nextPF);
  };

  useEffect(() => {
    document.body.dataset.state = 'playing';
    return () => {
      document.body.dataset.state = 'title';
      clearAllBattleTimersAndEntities(simRef.current);
    };
  }, []);

  useEffect(() => {
    if (!transientAlert) return;
    const t = setTimeout(() => setTransientAlert(null), 2200);
    return () => clearTimeout(t);
  }, [transientAlert]);

  const loadTutorialLevel = (nextLv: TutorialLevelNum) => {
    clearAllBattleTimersAndEntities(simRef.current);
    const created = createTutorialSimulation(nextLv, settingsRef.current.defaultSpeed);
    simRef.current = created.sim;
    tutRef.current = created.tut;
    setLevelNum(nextLv);
    applyToolState(null, false, false);
    setTransientAlert(null);
    setHud({
      sun: created.sim.sun,
      plantFood: created.sim.plantFood,
      speed: created.sim.simulationSpeed,
      slots: created.sim.seedSlots.map((s) => ({ ...s })),
      levelDone: false,
      failed: false,
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let lastTs = performance.now();
    let hudAccum = 0;
    let fpsAccum = 0;
    let fpsFrames = 0;
    let currentFps = 60;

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

    syncCanvasBackingSize(getQualityDpr(settingsRef.current.quality));

    const loop = (now: number) => {
      const rawDt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      fpsAccum += rawDt;
      fpsFrames += 1;
      if (fpsAccum >= 0.25) {
        currentFps = Math.round(fpsFrames / fpsAccum);
        fpsAccum = 0;
        fpsFrames = 0;
      }
      const sim = simRef.current;
      const tut = tutRef.current;

      if (!tut.levelDone && sim.phase === 'playing') {
        stepSimulation(sim, rawDt);

        const dt = rawDt * sim.simulationSpeed;
        if (tut.levelNum === 1) {
          if (tut.l1PlantedSunflower && !tut.l1PlantedPeashooter && sim.sun < 100) {
            tut.l1BonusSunTimer -= dt;
            if (tut.l1BonusSunTimer <= 0 && sim.suns.filter((s) => !s.collected).length < 2) {
              tut.l1BonusSunTimer = 2.6;
              sim.suns.push({
                uid: sim.nextUid++,
                x: GRID_ORIGIN_X + 3.6 * CELL_W,
                y: 85,
                targetY: GRID_ORIGIN_Y + 1.4 * CELL_H,
                amount: 50,
                lifetime: 14,
                maxLifetime: 14,
                fromSky: true,
                collected: false,
                collectProgress: 0,
              });
            }
          }
          if (tut.l1PlantedPeashooter && !tut.l1WaveSpawned) {
            tut.l1WaveSpawned = true;
            const targetRow = tut.l1PeashooterRow;
            spawnZombie(sim, 'basic', targetRow, CANVAS_W - 45);
            spawnZombie(sim, 'basic', targetRow, CANVAS_W + 95);
          }
          if (tut.l1WaveSpawned && sim.zombies.every((z) => z.isDead)) {
            tut.levelDone = true;
            soundEngine.playVictory();
          }
        } else if (tut.levelNum === 2) {
          if (tut.l2PlantedWallnut && !tut.l2WaveSpawned) {
            tut.l2WaveSpawned = true;
            const mainRow = tut.l2WallnutRow;
            const rowAbove = mainRow > 0 ? mainRow - 1 : mainRow + 1;
            const rowBelow = mainRow < ROWS - 1 ? mainRow + 1 : mainRow - 1;
            spawnZombie(sim, 'conehead', mainRow, CANVAS_W - 35);
            spawnZombie(sim, 'basic', rowAbove, CANVAS_W + 65);
            spawnZombie(sim, 'basic', rowBelow, CANVAS_W + 95);
          }
          if (tut.l2WaveSpawned && sim.zombies.every((z) => z.isDead)) {
            tut.levelDone = true;
            soundEngine.playVictory();
          }
        } else if (tut.levelNum === 3) {
          if (tut.l3UsedPlantFood && !tut.l3RunnerSpawned) {
            tut.l3RunnerSpawned = true;
            const idleRow =
              sim.lawnmowers[4]?.state === 'idle'
                ? 4
                : sim.lawnmowers.findIndex((m) => m.state === 'idle');
            const chosenRow = idleRow >= 0 ? idleRow : 4;
            tut.l3RunnerRow = chosenRow;
            spawnZombie(sim, 'runner', chosenRow, MOWER_X + 420);
          }
          if (
            tut.l3RunnerSpawned &&
            !tut.l3MowerTriggered &&
            sim.lawnmowers[tut.l3RunnerRow]?.state !== 'idle'
          ) {
            tut.l3MowerTriggered = true;
          }
          if (tut.l3MowerTriggered && !tut.l3FinalWaveSpawned) {
            tut.l3FinalWaveSpawned = true;
            spawnZombie(sim, 'conehead', 1, CANVAS_W - 35);
            spawnZombie(sim, 'buckethead', 2, CANVAS_W + 30);
            spawnZombie(sim, 'conehead', 3, CANVAS_W + 45);
          }
          if (tut.l3FinalWaveSpawned && sim.zombies.every((z) => z.isDead)) {
            tut.levelDone = true;
            soundEngine.playVictory();
          }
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
            fps: currentFps,
          },
          vp,
        );

        const pulse = 0.5 + 0.5 * Math.sin(now / 170);
        const guide = getGuidance(
          sim,
          tut,
          toolRef.current.selectedSlot,
          toolRef.current.shovelActive,
          toolRef.current.plantFoodActive,
        );

        ctx.save();
        ctx.translate(vp.offsetX, vp.offsetY);

        // Pulsing Target Tile Halo + Bouncing Arrow (visual guide only, never blocks other valid tiles!)
        if (guide.targetCell) {
          const tx = GRID_ORIGIN_X + guide.targetCell.col * CELL_W;
          const ty = GRID_ORIGIN_Y + guide.targetCell.row * CELL_H;
          ctx.save();
          ctx.strokeStyle = `rgba(250, 204, 21, ${0.55 + pulse * 0.45})`;
          ctx.lineWidth = 4;
          ctx.fillStyle = `rgba(250, 204, 21, ${0.12 + pulse * 0.14})`;
          ctx.fillRect(tx + 4, ty + 4, CELL_W - 8, CELL_H - 8);
          ctx.strokeRect(tx + 4, ty + 4, CELL_W - 8, CELL_H - 8);

          const cx = tx + CELL_W / 2;
          const tipY = ty + 14 - pulse * 10;
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#1c1917';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(cx, tipY);
          ctx.lineTo(cx - 13, tipY - 16);
          ctx.lineTo(cx - 5, tipY - 16);
          ctx.lineTo(cx - 5, tipY - 30);
          ctx.lineTo(cx + 5, tipY - 30);
          ctx.lineTo(cx + 5, tipY - 16);
          ctx.lineTo(cx + 13, tipY - 16);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Pulsing Highlight over Falling Sun Orbs
        if (guide.highlightSun) {
          for (const sunOrb of sim.suns) {
            if (sunOrb.collected) continue;
            ctx.save();
            ctx.strokeStyle = `rgba(253, 224, 71, ${0.6 + pulse * 0.4})`;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(sunOrb.x, sunOrb.y, 28 + pulse * 7, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Highlight Lawnmower during Level 3 showcase
        if (guide.highlightMowerRow !== null) {
          const r = guide.highlightMowerRow;
          const my = GRID_ORIGIN_Y + r * CELL_H + CELL_H * 0.5;
          ctx.save();
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.6 + pulse * 0.4})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(MOWER_X, my, 36 + pulse * 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      }

      hudAccum += rawDt;
      if (hudAccum >= 0.08) {
        hudAccum = 0;
        setHud({
          sun: sim.sun,
          plantFood: sim.plantFood,
          speed: sim.simulationSpeed,
          slots: sim.seedSlots.map((s) => ({ ...s })),
          levelDone: tut.levelDone,
          failed: sim.phase === 'gameover',
        });
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [levelNum]);

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pos = getLogicalMousePos(e.clientX, e.clientY, canvas.getBoundingClientRect(), viewportRef.current);
    const sim = simRef.current;
    const tut = tutRef.current;
    let collected = false;
    if (collectSunAtPoint(sim, pos.x, pos.y, 40)) {
      tut.l1CollectedSun = true;
      collected = true;
    }
    if (collectCoinAtPoint(sim, pos.x, pos.y, 40)) {
      collected = true;
    }
    if (collected) syncHud();

    if (e.pointerType !== 'mouse') return;
    const cell = pixelToGrid(pos.x, pos.y);
    const { selectedSlot: slotIdx, shovelActive: sh, plantFoodActive: pf } = toolRef.current;
    if (!cell) {
      hoverRef.current = null;
      return;
    }
    const plantId = slotIdx !== null ? sim.seedSlots[slotIdx]?.plantId ?? null : null;
    hoverRef.current = {
      row: cell.row,
      col: cell.col,
      selectedPlant: plantId,
      shovelActive: sh,
      plantFoodActive: pf,
      cobAiming: false,
      aimMode: null,
      canPlace: Boolean(plantId && canPlantAt(sim, plantId, cell.row, cell.col)),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sim = simRef.current;
    const tut = tutRef.current;
    if (sim.phase !== 'playing' || tut.levelDone) return;

    const pos = getLogicalMousePos(e.clientX, e.clientY, canvas.getBoundingClientRect(), viewportRef.current);
    const cell = pixelToGrid(pos.x, pos.y);
    const { selectedSlot: curSlot, shovelActive: curShovel, plantFoodActive: curPF } = toolRef.current;

    // Collect sun & coin on tap; when a planting/tool action targets a grid cell, do NOT let sun collection cancel the tile action
    const hasActiveTool = curShovel || curPF || curSlot !== null;
    let collectedAny = false;
    if (collectSunAtPoint(sim, pos.x, pos.y, hasActiveTool ? 28 : 48)) {
      tut.l1CollectedSun = true;
      collectedAny = true;
      if (!hasActiveTool || !cell) {
        syncHud();
        return;
      }
    }
    if (collectCoinAtPoint(sim, pos.x, pos.y, 44)) {
      collectedAny = true;
    }

    if (!cell) {
      if (collectedAny) syncHud();
      return;
    }

    if (curShovel) {
      if (shovelAt(sim, cell.row, cell.col)) {
        if (tut.levelNum === 2) {
          tut.l2ShoveledMisplaced = true;
        }
        applyToolState(null, false, false);
        syncHud();
      } else {
        if (collectedAny) syncHud();
        setTransientAlert('Toca una casilla que tenga una planta para retirarla.');
      }
      return;
    }

    if (curPF) {
      if (triggerPlantFood(sim, cell.row, cell.col)) {
        tut.l3UsedPlantFood = true;
        applyToolState(null, false, false);
        syncHud();
      } else {
        if (collectedAny) syncHud();
        setTransientAlert('Toca sobre una planta aliada para darle Nutriente.');
      }
      return;
    }

    if (curSlot !== null) {
      const slotPlant = sim.seedSlots[curSlot]?.plantId;
      const res = plantSeedAt(sim, curSlot, cell.row, cell.col);
      if (res.ok) {
        if (tut.levelNum === 1) {
          if (slotPlant === 'sunflower') tut.l1PlantedSunflower = true;
          if (slotPlant === 'peashooter') {
            tut.l1PlantedPeashooter = true;
            tut.l1PeashooterRow = cell.row;
          }
        } else if (tut.levelNum === 2 && slotPlant === 'wallnut') {
          tut.l2PlantedWallnut = true;
          tut.l2WallnutRow = cell.row;
        }
        applyToolState(null, false, false);
        syncHud();
      } else if (res.reason === 'occupied') {
        if (collectedAny) syncHud();
        setTransientAlert('Esa casilla ya está ocupada; elige una casilla libre.');
      } else if (res.reason === 'no_sun') {
        if (collectedAny) syncHud();
        setTransientAlert('No tienes suficientes soles todavía.');
      } else if (res.reason === 'cooldown') {
        if (collectedAny) syncHud();
        setTransientAlert('La semilla aún se está recargando.');
      }
    } else if (collectedAny) {
      syncHud();
    }
  };

  const sim = simRef.current;
  const tut = tutRef.current;
  const guide = getGuidance(sim, tut, selectedSlot, shovelActive, plantFoodActive);
  const setup = TUTORIAL_SETUPS[levelNum];

  const activeSeedId = selectedSlot !== null ? sim.seedSlots[selectedSlot]?.plantId ?? null : null;
  const activeCardKey: 'sunflower' | 'peashooter' | 'wallnut' | 'shovel' | 'cherry_bomb' = shovelActive
    ? 'shovel'
    : activeSeedId === 'sunflower' || activeSeedId === 'peashooter' || activeSeedId === 'wallnut' || activeSeedId === 'cherry_bomb'
    ? activeSeedId
    : levelNum === 1
    ? !tut.l1PlantedSunflower
      ? 'sunflower'
      : 'peashooter'
    : levelNum === 2
    ? !tut.l2ShoveledMisplaced
      ? 'shovel'
      : !tut.l2PlantedWallnut
      ? 'wallnut'
      : 'peashooter'
    : 'cherry_bomb';

  const TUTORIAL_PLANT_CARDS: Record<
    'sunflower' | 'peashooter' | 'wallnut' | 'shovel' | 'cherry_bomb',
    { title: string; desc: string; plantId?: PlantId }
  > = {
    sunflower: {
      title: 'Girasol',
      desc: 'Genera soles cada pocos segundos para comprar más plantas.',
      plantId: 'sunflower',
    },
    peashooter: {
      title: 'Lanzaguisantes',
      desc: 'Dispara guisantes en línea recta para atacar zombis.',
      plantId: 'peashooter',
    },
    wallnut: {
      title: 'Nuez',
      desc: 'Tiene mucha vida; úsala para frenar zombis y proteger tus plantas.',
      plantId: 'wallnut',
    },
    shovel: {
      title: 'Pala',
      desc: 'Sirve para quitar una planta mal colocada.',
    },
    cherry_bomb: {
      title: 'Petacereza',
      desc: 'Explota al instante eliminando grupos de zombis cercanos.',
      plantId: 'cherry_bomb',
    },
  };
  const infoCard = TUTORIAL_PLANT_CARDS[activeCardKey];

  return (
    <div className="fixed inset-0 h-[100dvh] w-[100vw] overflow-hidden bg-stone-950 text-stone-100 select-none">
      {/* Fullscreen 100vw x 100dvh Canvas Stage (zero black bars) */}
      <div className="h-full w-full">
        <canvas
          ref={canvasRef}
          data-testid="tutorial-canvas"
          onPointerMove={handleCanvasMove}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={() => {
            hoverRef.current = null;
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            applyToolState(null, false, false);
          }}
          className="block h-full w-full touch-none"
        />
      </div>

      {/* Top HUD: Sun + Seed Cards + Always-Visible Skip Tutorial */}
      <div
        className="pointer-events-none fixed z-20 flex items-center justify-between gap-2"
        style={
          isCompact
            ? {
                top: 'max(0.25rem, env(safe-area-inset-top))',
                left: 'max(0.5rem, env(safe-area-inset-left))',
                right: 'max(0.5rem, env(safe-area-inset-right))',
              }
            : {
                top: '0.75rem',
                left: '0.75rem',
                right: '0.75rem',
              }
        }
      >
        {/* Left: Sun + Seed Packet Strip */}
        <div className="pointer-events-auto flex items-center gap-1.5 min-w-0">
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-amber-400/70 bg-stone-950/90 px-2.5 py-1.5 shadow-lg">
            <Sun className="h-4 w-4 text-amber-300" />
            <span className="text-xs sm:text-sm font-bold text-amber-200 font-mono-nums">{hud.sun}</span>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-stone-700/80 bg-stone-950/90 p-1 shadow-lg">
            {hud.slots.map((slot, idx) => {
              const cost = getPlantCost(sim, slot.plantId);
              const affordable = hud.sun >= cost;
              const onCooldown = slot.cooldownRemaining > 0;
              const active = selectedSlot === idx;
              const isHighlighted = guide.highlightSlot === idx;

              return (
                <button
                  key={`${slot.plantId}-${idx}`}
                  type="button"
                  data-testid={`tutorial-seed-${slot.plantId}`}
                  disabled={!affordable || onCooldown}
                  onClick={() => applyToolState(selectedSlot === idx ? null : idx, false, false)}
                  className={`relative flex touch-manipulation items-center gap-1 rounded-lg border px-1.5 py-1 transition cursor-pointer ${
                    isCompact ? 'min-h-[38px]' : 'min-h-[46px] px-2'
                  } ${
                    active
                      ? 'border-emerald-300 bg-emerald-800/90 ring-2 ring-emerald-300'
                      : isHighlighted
                      ? 'border-amber-300 bg-amber-900/80 ring-2 ring-amber-300 animate-pulse'
                      : affordable && !onCooldown
                      ? 'border-stone-700 bg-stone-900 hover:bg-stone-800'
                      : 'border-stone-800 bg-stone-950 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <PlantThumb plantId={slot.plantId} size={isCompact ? 26 : 34} />
                  <span className="text-[11px] font-bold text-amber-200 font-mono-nums">{cost}</span>
                  {onCooldown && (
                    <span
                      className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                      style={{
                        height: `${Math.min(100, Math.round((slot.cooldownRemaining / Math.max(0.1, slot.cooldownTotal)) * 100))}%`,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Level Pill + Speed + Always-Visible Skip Tutorial */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          <div className="hidden md:flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-stone-950/90 px-3 py-1.5 text-xs font-bold text-emerald-200">
            <GraduationCap className="h-4 w-4 text-emerald-400" />
            <span>{setup.title}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              sim.simulationSpeed = sim.simulationSpeed === 1 ? 1.5 : 1;
              setHud((prev) => ({ ...prev, speed: sim.simulationSpeed }));
            }}
            className="flex min-h-[38px] items-center gap-1 rounded-xl border border-stone-700 bg-stone-950/90 px-2.5 py-1 text-xs font-bold text-stone-200 hover:bg-stone-800 cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5 text-sky-300" />
            <span className="font-mono-nums">{hud.speed}x</span>
          </button>

          <button
            type="button"
            data-testid="skip-tutorial-btn"
            onClick={onSkip}
            className="flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-400/60 bg-stone-950/95 px-3 py-1 text-xs font-bold text-amber-200 hover:bg-amber-950 cursor-pointer"
          >
            <span>Saltar Tutorial</span>
          </button>
        </div>
      </div>

      {/* Illustrated Lateral Plant / Tool Card (Non-blocking pointer-events-none) */}
      <aside
        key={activeCardKey}
        data-testid="tutorial-plant-card"
        className="pointer-events-none fixed z-20 animate-screen-enter"
        style={
          isCompact
            ? {
                top: 'calc(max(0.25rem, env(safe-area-inset-top)) + 44px)',
                left: 'max(0.5rem, env(safe-area-inset-left))',
                maxWidth: '188px',
              }
            : {
                top: '4.5rem',
                left: '0.75rem',
                maxWidth: '250px',
              }
        }
      >
        <div className="flex items-center gap-2.5 rounded-2xl border-2 border-amber-300/65 bg-stone-950/88 px-3 py-2 shadow-xl backdrop-blur-md">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/45 bg-emerald-950/60">
            {infoCard.plantId ? (
              <PlantThumb plantId={infoCard.plantId} size={36} animated />
            ) : (
              <Shovel className="h-6 w-6 text-amber-300" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold font-display text-amber-300">{infoCard.title}</div>
            <p className="mt-0.5 text-[11px] leading-snug text-stone-100">{infoCard.desc}</p>
          </div>
        </div>
      </aside>

      {/* Single-Line Non-Blocking Instruction Banner */}
      <div
        className="pointer-events-none fixed left-1/2 z-20 -translate-x-1/2 max-w-[94vw]"
        style={{
          bottom: isCompact ? 'calc(max(0.25rem, env(safe-area-inset-bottom)) + 44px)' : '4.25rem',
        }}
      >
        <div
          data-testid="tutorial-instruction"
          className={`flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] sm:text-xs font-bold shadow-lg backdrop-blur-md whitespace-nowrap ${
            transientAlert
              ? 'border-rose-400/80 bg-rose-950/90 text-rose-100'
              : 'border-amber-400/70 bg-stone-950/88 text-amber-100'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span className="truncate max-w-[82vw]">{transientAlert ?? guide.message}</span>
        </div>
      </div>

      {/* Bottom Tools Bar: Plant Food (Lv3) & Shovel (Lv2+) + Level Step Indicators */}
      <div
        className="pointer-events-none fixed bottom-0 left-0 right-0 z-20 flex items-center justify-between px-3"
        style={{
          paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        <div className="pointer-events-auto flex items-center gap-1.5">
          {levelNum >= 3 && (
            <button
              type="button"
              data-testid="tutorial-plantfood-btn"
              disabled={hud.plantFood <= 0}
              onClick={() => applyToolState(null, false, !plantFoodActive)}
              className={`flex min-h-[38px] touch-manipulation items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition cursor-pointer ${
                plantFoodActive
                  ? 'border-emerald-300 bg-emerald-600 text-white ring-2 ring-emerald-300'
                  : guide.highlightPlantFood
                  ? 'border-amber-300 bg-emerald-900/90 text-amber-200 ring-2 ring-amber-300 animate-pulse'
                  : 'border-stone-700 bg-stone-950/90 text-emerald-200 disabled:opacity-45'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Nutriente ({hud.plantFood})</span>
            </button>
          )}

          {levelNum >= 2 && (
            <button
              type="button"
              data-testid="tutorial-shovel-btn"
              onClick={() => applyToolState(null, !shovelActive, false)}
              className={`flex min-h-[38px] touch-manipulation items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition cursor-pointer ${
                shovelActive
                  ? 'border-amber-300 bg-amber-600 text-stone-950 ring-2 ring-amber-300'
                  : guide.highlightShovel
                  ? 'border-amber-300 bg-amber-900/90 text-amber-100 ring-2 ring-amber-300 animate-pulse'
                  : 'border-stone-700 bg-stone-950/90 text-stone-200 hover:bg-stone-800'
              }`}
            >
              <Shovel className="h-3.5 w-3.5" />
              <span>Pala</span>
            </button>
          )}
        </div>

        {/* Step Dots */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-stone-800 bg-stone-950/85 px-2.5 py-1 text-[11px] font-bold text-stone-300">
          {([1, 2, 3] as TutorialLevelNum[]).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => loadTutorialLevel(lv)}
              className={`min-h-[26px] rounded-md px-2 py-0.5 transition cursor-pointer ${
                levelNum === lv
                  ? 'bg-emerald-600 text-white'
                  : lv < levelNum
                  ? 'bg-emerald-950 text-emerald-300'
                  : 'bg-stone-900 text-stone-400 hover:text-white'
              }`}
            >
              Nv.{lv}
            </button>
          ))}
        </div>
      </div>

      {/* Level Complete / Tutorial Complete / Retry Modal */}
      {(hud.levelDone || hud.failed) && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 safe-px safe-py">
          <div className="w-full max-w-md rounded-2xl border border-emerald-400/50 bg-stone-900 p-5 text-center text-stone-100 shadow-2xl">
            {hud.failed ? (
              <>
                <h2 className="text-xl font-bold font-display text-rose-300">¡Los zombis avanzaron demasiado!</h2>
                <p className="mt-1.5 text-xs text-stone-300">
                  Reinicia este nivel del tutorial para volver a intentarlo.
                </p>
                <div className="mt-4 flex justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => loadTutorialLevel(levelNum)}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reintentar Nivel {levelNum}
                  </button>
                </div>
              </>
            ) : levelNum < 3 ? (
              <>
                <h2 className="text-xl font-bold font-display text-emerald-300">
                  ¡Nivel {levelNum} de 3 completado!
                </h2>
                <p className="mt-1.5 text-xs text-stone-300">
                  {levelNum === 1
                    ? 'Ahora aprenderás a usar la Pala y defender con la Nuez.'
                    : '¡Último entrenamiento! Descubre el Nutriente y las Podadoras en los 5 carriles.'}
                </p>
                <div className="mt-4 flex justify-center gap-2.5">
                  <button
                    type="button"
                    data-testid="tutorial-next-level-btn"
                    onClick={() => loadTutorialLevel((levelNum + 1) as TutorialLevelNum)}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-emerald-500 cursor-pointer"
                  >
                    <span>Siguiente: Nivel {levelNum + 1}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold font-display text-amber-300">
                  ¡Tutorial Completado al 100%!
                </h2>
                <p className="mt-1.5 text-xs text-stone-300">
                  Estás listo para defender los 38 mundos de PVZ V2026.
                </p>
                {!alreadyRewarded && (
                  <div className="mt-3 flex items-center justify-center gap-3 rounded-xl border border-amber-500/40 bg-stone-950/80 px-4 py-2.5 text-xs font-bold">
                    <span className="flex items-center gap-1 text-amber-300">
                      <Coins className="h-4 w-4" /> +100 Monedas
                    </span>
                    <span className="flex items-center gap-1 text-emerald-300">
                      <KeyRound className="h-4 w-4" /> +1 Llave Universal
                    </span>
                  </div>
                )}
                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    data-testid="tutorial-finish-map-btn"
                    onClick={onComplete}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-emerald-500 cursor-pointer"
                  >
                    <Compass className="h-4 w-4" />
                    <span>Ir al Mapa de Expedición</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
