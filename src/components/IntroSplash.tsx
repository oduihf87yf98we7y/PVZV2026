import { useEffect, useRef, useState } from 'react';
import { renderGameScene } from '../game/renderer';
import { getQualityDpr, loadSettings } from '../game/settings';
import { useDeviceMode } from '../game/useDeviceMode';
import {
  CANVAS_H,
  CANVAS_W,
  CELL_W,
  CanvasViewport,
  GRID_ORIGIN_X,
  ROWS,
  clearAllBattleTimersAndEntities,
  collectSunAtPoint,
  computeCanvasViewport,
  createGameSimulation,
  createPlantInstance,
  spawnZombie,
  stepSimulation,
} from '../game/rules';
import { GameSimulationState } from '../game/types';

interface IntroSplashProps {
  onFinish: () => void;
}

const INTRO_LOGO_SRC = '/assets/aistudio/Gemini_Generated_Image_64d96d69e1a04416_076774ef.png';

const LIGHT_MOTES = [
  { left: '14%', top: '24%', size: 4, delay: '0s', dur: '3.6s' },
  { left: '26%', top: '72%', size: 3, delay: '0.4s', dur: '4.1s' },
  { left: '38%', top: '18%', size: 5, delay: '0.7s', dur: '3.9s' },
  { left: '54%', top: '80%', size: 4, delay: '0.2s', dur: '4.4s' },
  { left: '68%', top: '22%', size: 3, delay: '0.9s', dur: '3.5s' },
  { left: '79%', top: '66%', size: 5, delay: '0.3s', dur: '4.2s' },
  { left: '86%', top: '34%', size: 3, delay: '1.1s', dur: '3.8s' },
  { left: '20%', top: '52%', size: 3, delay: '0.6s', dur: '4.5s' },
];

type IntroStage = 'logo' | 'logo_out' | 'showcase' | 'exiting';

function createShowcaseSimulation(): GameSimulationState {
  const sim = createGameSimulation({
    mode: 'campaign',
    worldId: 'ancient_egypt',
    levelNum: 1,
    selectedPlants: ['sunflower', 'peashooter', 'wallnut', 'celerystalker'],
  });
  sim.isTutorial = true;
  sim.spawnQueue = [];
  sim.totalSpawns = 0;
  sim.graceTimer = 999999;
  sim.weatherEvent = 'none';
  sim.activeWeather = null;
  sim.boardHazard = 'none';
  sim.simulationSpeed = 1;
  sim.skySunTimer = 1.4;
  sim.sun = 150;

  // Clear hazards for clean scenic lawn
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < 9; c++) {
      sim.grid[r][c].hazard = null;
    }
  }

  // Pre-placed living garden with El Apio (celerystalker) upfront in combat
  for (const r of [1, 2, 3]) {
    sim.grid[r][0].inner = createPlantInstance(sim, 'sunflower', r, 0);
    sim.grid[r][2].inner = createPlantInstance(sim, 'peashooter', r, 2);
    sim.grid[r][4].inner = createPlantInstance(sim, 'wallnut', r, 4);
    const celery = createPlantInstance(sim, 'celerystalker', r, 5);
    celery.hidden = false;
    celery.emergeCooldown = 2.0;
    sim.grid[r][5].inner = celery;
  }
  const heroCelery = createPlantInstance(sim, 'celerystalker', 2, 6);
  heroCelery.hidden = false;
  heroCelery.emergeCooldown = 3.0;
  sim.grid[2][6].inner = heroCelery;

  sim.grid[0][1].inner = createPlantInstance(sim, 'sunflower', 0, 1);
  sim.grid[0][3].inner = createPlantInstance(sim, 'peashooter', 0, 3);
  sim.grid[4][1].inner = createPlantInstance(sim, 'sunflower', 4, 1);
  sim.grid[4][3].inner = createPlantInstance(sim, 'peashooter', 4, 3);

  // Zombies both in front & right behind hero El Apio + new wave entering from the right
  spawnZombie(sim, 'basic', 2, GRID_ORIGIN_X + 5.75 * CELL_W);
  spawnZombie(sim, 'conehead', 1, GRID_ORIGIN_X + 6.9 * CELL_W);
  spawnZombie(sim, 'basic', 3, GRID_ORIGIN_X + 7.2 * CELL_W);
  spawnZombie(sim, 'basic', 2, CANVAS_W - 65);
  spawnZombie(sim, 'conehead', 1, CANVAS_W - 15);

  return sim;
}

export function IntroSplash({ onFinish }: IntroSplashProps) {
  const device = useDeviceMode();
  const isCompactRef = useRef(device.isMobileUI);
  isCompactRef.current = device.isMobileUI;

  const [imgReady, setImgReady] = useState(false);
  const [stage, setStage] = useState<IntroStage>('logo');
  const [loadProgress, setLoadProgress] = useState(0);
  const [readyToStart, setReadyToStart] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<GameSimulationState | null>(null);
  const viewportRef = useRef<CanvasViewport>({
    viewW: CANVAS_W,
    viewH: CANVAS_H,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  });
  const finishedRef = useRef(false);
  const readyRef = useRef(false);
  readyRef.current = readyToStart;

  const triggerExitToMenu = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setStage('exiting');
    window.setTimeout(() => {
      if (simRef.current) {
        clearAllBattleTimersAndEntities(simRef.current);
      }
      onFinish();
    }, 360);
  };

  // Immediate skip button works at any stage
  const handleSkipNow = () => {
    triggerExitToMenu();
  };

  // Ensure Stage 1 logo never stalls
  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImgReady(true);
    }
    const safetyTimer = window.setTimeout(() => {
      setImgReady(true);
    }, 800);
    return () => window.clearTimeout(safetyTimer);
  }, []);

  // Stage 1 -> Stage 2 timing
  useEffect(() => {
    if (!imgReady) return;
    const fadeOutTimer = window.setTimeout(() => {
      setStage((prev) => (prev === 'logo' ? 'logo_out' : prev));
    }, 1550);
    const startShowcaseTimer = window.setTimeout(() => {
      setStage((prev) => (prev === 'logo' || prev === 'logo_out' ? 'showcase' : prev));
    }, 2000);
    return () => {
      window.clearTimeout(fadeOutTimer);
      window.clearTimeout(startShowcaseTimer);
    };
  }, [imgReady]);

  // Stage 2: Smooth progress bar (0 -> 100%) + live auto-gameplay canvas loop
  useEffect(() => {
    if (stage !== 'showcase' && stage !== 'exiting') return;

    if (!simRef.current) {
      simRef.current = createShowcaseSimulation();
    }
    const sim = simRef.current;
    const qualitySettings = loadSettings();
    const canvas = canvasRef.current;
    if (!canvas) return;

    let raf = 0;
    let lastTs = performance.now();
    const stageStartTs = lastTs;
    let zombieTrickleTimer = 1.6;
    let sunCollectScanTimer = 0.35;
    let lastBarPct = -1;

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

    const activeDpr = getQualityDpr(qualitySettings.quality);
    syncCanvasBackingSize(activeDpr);

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // Advance live garden simulation cleanly with zero hitstop
      sim.cameraShakeTimer = 0;
      stepSimulation(sim, rawDt);

      // Keep Celery Stalkers & defense healthy and lively indefinitely in showcase
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < 9; c++) {
          const p = sim.grid[r][c].inner;
          if (p && p.hp < p.maxHp * 0.45) {
            p.hp = p.maxHp;
          }
        }
      }

      // Auto-collect generated & sky suns cleanly so the garden feels alive
      sunCollectScanTimer -= rawDt;
      if (sunCollectScanTimer <= 0) {
        sunCollectScanTimer = 0.25;
        for (const s of sim.suns) {
          if (!s.collected && s.lifetime > 0.75) {
            collectSunAtPoint(sim, s.x, s.y, 48);
            break;
          }
        }
      }

      // Trickle fresh zombies from the right so action never stalls
      zombieTrickleTimer -= rawDt;
      if (zombieTrickleTimer <= 0) {
        const aliveCount = sim.zombies.filter((z) => !z.isDead).length;
        if (aliveCount < 5) {
          const rows = [1, 2, 3, 0, 4];
          const chosenRow = rows[Math.floor(Math.random() * 3)]; // Focus mainly on rows 1..3 where El Apio shines
          const kind = Math.random() < 0.28 ? 'conehead' : 'basic';
          spawnZombie(sim, kind, chosenRow, CANVAS_W - 10 + Math.random() * 40);
          zombieTrickleTimer = 2.1;
        } else {
          zombieTrickleTimer = 0.9;
        }
      }

      // Progress bar fills smoothly over 1.85s
      const elapsedSec = (now - stageStartTs) / 1000;
      const pct = Math.min(100, Math.round((elapsedSec / 1.85) * 100));
      if (pct !== lastBarPct) {
        lastBarPct = pct;
        setLoadProgress(pct);
        if (pct >= 100 && !readyRef.current) {
          readyRef.current = true;
          setReadyToStart(true);
        }
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr = getQualityDpr(qualitySettings.quality);
        const vp = syncCanvasBackingSize(dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderGameScene(
          ctx,
          sim,
          null,
          {
            screenShake: false,
            showHealthAndDamage: false,
            quality: qualitySettings.quality,
            debugMode: false,
            fps: 60,
          },
          vp,
        );
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [stage]);

  // Cleanup simulation on unmount
  useEffect(() => {
    return () => {
      if (simRef.current) {
        clearAllBattleTimersAndEntities(simRef.current);
        simRef.current = null;
      }
    };
  }, []);

  // Any key exits once Stage 2 is ready (or skips directly)
  useEffect(() => {
    const onKeyDown = () => {
      if (stage === 'showcase' && readyRef.current) {
        triggerExitToMenu();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage]);

  const showShowcase = stage === 'showcase' || stage === 'exiting';

  return (
    <div
      data-testid="intro-splash"
      onPointerDown={() => {
        if (showShowcase && readyRef.current) {
          triggerExitToMenu();
        }
      }}
      onClick={() => {
        if (showShowcase && readyRef.current) {
          triggerExitToMenu();
        }
      }}
      className={`fixed inset-0 z-50 flex h-[100dvh] w-[100vw] flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,#141d2e_0%,#090d16_62%,#04060b_100%)] text-stone-100 select-none transition-opacity duration-400 ${
        stage === 'exiting' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Always-accessible discrete Skip Button Top-Right */}
      <button
        type="button"
        data-testid="intro-skip-btn"
        onPointerDown={(e) => {
          e.stopPropagation();
          handleSkipNow();
        }}
        onClick={(e) => {
          e.stopPropagation();
          handleSkipNow();
        }}
        className="fixed z-30 flex min-h-[44px] items-center rounded-xl border border-stone-500/70 bg-stone-950/80 px-3.5 py-1.5 text-xs font-bold text-stone-200 backdrop-blur-sm transition hover:border-amber-400 hover:bg-stone-900 hover:text-white cursor-pointer"
        style={{
          top: 'max(0.75rem, env(safe-area-inset-top))',
          right: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        Saltar
      </button>

      {/* STAGE 1: Jalil's Entertainment Logo */}
      {!showShowcase && (
        <div
          className={`relative flex h-full w-full flex-col items-center justify-center px-4 transition-opacity duration-500 ${
            stage === 'logo_out' ? 'opacity-0' : imgReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
            {LIGHT_MOTES.map((m, i) => (
              <span
                key={i}
                className="animate-float-mote absolute rounded-full bg-emerald-200/75 shadow-[0_0_12px_rgba(167,243,208,0.65)]"
                style={{
                  left: m.left,
                  top: m.top,
                  width: m.size,
                  height: m.size,
                  animationDelay: m.delay,
                  animationDuration: m.dur,
                }}
              />
            ))}
          </div>

          <div className="relative flex max-w-full flex-col items-center justify-center gap-3 animate-intro-logo">
            <div className="relative flex items-center justify-center rounded-3xl bg-white p-3 sm:p-5 shadow-[0_0_70px_rgba(255,255,255,0.22),0_0_32px_rgba(16,185,129,0.24)] ring-1 ring-white/50">
              <img
                ref={imgRef}
                src={INTRO_LOGO_SRC}
                alt="Jalil's Entertainment"
                loading="eager"
                decoding="sync"
                onLoad={() => setImgReady(true)}
                onError={() => setImgReady(true)}
                className="block max-w-[75vw] max-h-[58dvh] w-auto h-auto object-contain select-none"
              />
              {imgReady && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden="true">
                  <div className="animate-intro-sheen absolute -inset-y-10 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
                </div>
              )}
            </div>
            <p className="text-center text-xs sm:text-sm font-medium tracking-wide text-stone-300/90">
              Presentado por Jalil&apos;s Entertainment
            </p>
          </div>
        </div>
      )}

      {/* STAGE 2: Fullscreen Live Auto-Gameplay Showcase + Bottom Progress / Start Prompt */}
      {showShowcase && (
        <div className="relative h-full w-full animate-screen-enter">
          <canvas
            ref={canvasRef}
            data-testid="intro-showcase-canvas"
            className="block h-full w-full"
          />

          {/* Subtle top branding */}
          <div
            className="pointer-events-none fixed left-1/2 z-20 -translate-x-1/2 text-center"
            style={{ top: 'max(0.65rem, env(safe-area-inset-top))' }}
          >
            <div className="rounded-xl border border-amber-300/50 bg-stone-950/75 px-4 py-1 shadow-xl backdrop-blur-sm">
              <span className="font-display text-sm sm:text-lg font-black tracking-wide text-amber-300">
                PVZ V2026
              </span>
              <span className="ml-2 text-[11px] sm:text-xs font-semibold text-emerald-300">
                Apio en Primera Línea
              </span>
            </div>
          </div>

          {/* Bottom Loading Progress Bar -> "Tocar para empezar" CTA */}
          <div
            className="fixed left-1/2 z-20 flex w-[min(88vw,440px)] -translate-x-1/2 flex-col items-center gap-2"
            style={{ bottom: 'max(0.9rem, env(safe-area-inset-bottom))' }}
          >
            {!readyToStart ? (
              <div className="w-full rounded-2xl border border-amber-400/50 bg-stone-950/85 px-4 py-2.5 shadow-2xl backdrop-blur-md">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-amber-200">
                  <span>Cargando...</span>
                  <span className="font-mono-nums">{loadProgress}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-stone-800 border border-stone-700">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-lime-400 to-amber-300 transition-[width] duration-100 ease-out"
                    style={{ width: `${loadProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <button
                type="button"
                data-testid="intro-start-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  triggerExitToMenu();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerExitToMenu();
                }}
                className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border-2 border-emerald-300/80 bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-500 px-6 py-2.5 font-display text-base sm:text-lg font-black tracking-wide text-stone-950 shadow-[0_0_28px_rgba(16,185,129,0.55)] transition hover:brightness-110 active:scale-95 cursor-pointer animate-pulse"
              >
                Tocar para empezar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
