import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Zap } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { PLANTS_DB } from '../game/plantsData';
import { drawPlantSprite } from '../game/renderPlants';
import { renderBattleEffects } from '../game/renderScene';
import { darkenHex, drawShadedRoundRect } from '../game/renderTypes';
import { drawZombieSprite } from '../game/renderZombies';
import {
  CELL_H,
  CELL_W,
  COLS,
  GRID_ORIGIN_X,
  GRID_ORIGIN_Y,
  ROWS,
  clearAllBattleTimersAndEntities,
  createGameSimulation,
  createPlantInstance,
  gridToPixel,
  plantSeedAt,
  spawnZombie,
  stepSimulation,
  triggerPlantClickAbility,
  triggerPlantFood,
} from '../game/rules';
import { EnemyId, GameSimulationState, PlantId } from '../game/types';

interface PlantMiniArenaProps {
  plantId: PlantId;
  compact?: boolean;
}

const ARENA_LOGICAL_W = 340;
const ARENA_LOGICAL_H = 160;
const FEATURED_ROW = 2;
const FEATURED_COL = 2;
const TEST_ZOMBIE_CYCLE: EnemyId[] = ['basic', 'conehead', 'buckethead'];

function buildPreviewSimulation(plantId: PlantId): GameSimulationState {
  const def = PLANTS_DB[plantId];
  const sim = createGameSimulation({
    mode: 'sandbox',
    worldId: def.isMushroom ? 'dark_ages' : 'modern_day',
    levelNum: 1,
    selectedPlants: [plantId, 'peashooter', 'wallnut', 'sunflower', 'healing_lotus', 'fumeshroom'],
    infiniteSun: true,
  });
  sim.timeOfDay = def.isMushroom ? 'night' : 'day';
  sim.phase = 'playing';
  sim.spawnQueue = [];
  sim.totalSpawns = 0;
  sim.lawnmowers = [];
  sim.sun = 9990;

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      sim.grid[r][c].hazard = null;
    }
  }

  if (def.isAmphibious || def.isWaterPlatform) {
    for (let c = 0; c < COLS; c++) {
      sim.grid[FEATURED_ROW][c].hasWater = true;
    }
  }

  const placeMainPlant = () => {
    soundEngine.runWithoutSfx(() => {
      if (def.isOuter) {
        plantSeedAt(sim, 2, FEATURED_ROW, FEATURED_COL); // wallnut base
      } else if (plantId === 'metal_lettuce') {
        plantSeedAt(sim, 3, FEATURED_ROW, FEATURED_COL - 1);
        plantSeedAt(sim, 1, FEATURED_ROW, FEATURED_COL);
      } else if (plantId === 'tile_turnip') {
        plantSeedAt(sim, 1, FEATURED_ROW, FEATURED_COL);
        plantSeedAt(sim, 1, FEATURED_ROW, FEATURED_COL + 2);
      }

      const planted = plantSeedAt(sim, 0, FEATURED_ROW, FEATURED_COL);
      if (!planted.ok) {
        // Fallback direct placement so every exotic plant previews cleanly
        const inst = createPlantInstance(sim, plantId, FEATURED_ROW, FEATURED_COL);
        if (def.isWaterPlatform) sim.grid[FEATURED_ROW][FEATURED_COL].waterPlatform = inst;
        else if (def.isOuter) sim.grid[FEATURED_ROW][FEATURED_COL].outer = inst;
        else sim.grid[FEATURED_ROW][FEATURED_COL].inner = inst;
      }

      // Speed up initial sun/coin/special demonstration so the mini-arena feels lively immediately
      const cell = sim.grid[FEATURED_ROW][FEATURED_COL];
      const main = cell.inner ?? cell.outer ?? cell.waterPlatform;
      if (main) {
        main.attackTimer = Math.min(main.attackTimer, 0.9);
      }
      if (def.isWaterPlatform) {
        plantSeedAt(sim, 1, FEATURED_ROW, FEATURED_COL);
      }
    });
  };

  placeMainPlant();

  // Spawn an initial target zombie at right side of the mini-arena viewport
  soundEngine.runWithoutSfx(() => {
    const z = spawnZombie(sim, 'conehead', FEATURED_ROW);
    z.x = gridToPixel(FEATURED_ROW, 5).x + 28;
  });

  return sim;
}

export function PlantMiniArena({ plantId, compact = false }: PlantMiniArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<GameSimulationState | null>(null);
  const [nutrientPulse, setNutrientPulse] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const spawnIdxRef = useRef(1);
  const replantCooldownRef = useRef(0);
  const clickAbilityTimerRef = useRef(1.2);

  const def = PLANTS_DB[plantId];

  const resetArena = useCallback(() => {
    if (simRef.current) {
      clearAllBattleTimersAndEntities(simRef.current);
    }
    simRef.current = buildPreviewSimulation(plantId);
    replantCooldownRef.current = 0;
    clickAbilityTimerRef.current = 1.2;
    spawnIdxRef.current = 1;
    setResetNonce((n) => n + 1);
  }, [plantId]);

  useEffect(() => {
    resetArena();
    return () => {
      if (simRef.current) {
        clearAllBattleTimersAndEntities(simRef.current);
        simRef.current = null;
      }
    };
  }, [resetArena]);

  const handleTriggerNutrient = () => {
    const sim = simRef.current;
    if (!sim) return;
    const cell = sim.grid[FEATURED_ROW][FEATURED_COL];
    if (!cell.inner && !cell.outer && !cell.waterPlatform) {
      soundEngine.runWithoutSfx(() => {
        if (def.isOuter) plantSeedAt(sim, 2, FEATURED_ROW, FEATURED_COL);
        plantSeedAt(sim, 0, FEATURED_ROW, FEATURED_COL);
      });
    }
    soundEngine.runWithoutSfx(() => {
      triggerPlantFood(sim, FEATURED_ROW, FEATURED_COL, { skipCost: true });
    });
    setNutrientPulse((p) => p + 1);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(ARENA_LOGICAL_W * dpr);
    canvas.height = Math.round(ARENA_LOGICAL_H * dpr);

    let raf = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      const ctx = canvas.getContext('2d');
      if (sim && ctx) {
        soundEngine.runWithoutSfx(() => {
          sim.phase = 'playing';
          sim.sun = 9990;
          sim.spawnQueue = [];

          // Keep the featured plant cycling if single-use / eaten / swapped
          const cell = sim.grid[FEATURED_ROW][FEATURED_COL];
          const hasMain = Boolean(cell.inner || cell.outer || cell.waterPlatform);
          if (!hasMain) {
            replantCooldownRef.current += dt;
            if (replantCooldownRef.current >= 1.35) {
              replantCooldownRef.current = 0;
              if (def.isOuter && !cell.inner) {
                plantSeedAt(sim, 2, FEATURED_ROW, FEATURED_COL);
              }
              const res = plantSeedAt(sim, 0, FEATURED_ROW, FEATURED_COL);
              if (!res.ok) {
                const inst = createPlantInstance(sim, plantId, FEATURED_ROW, FEATURED_COL);
                if (def.isWaterPlatform) cell.waterPlatform = inst;
                else if (def.isOuter) cell.outer = inst;
                else cell.inner = inst;
              }
            }
          } else {
            replantCooldownRef.current = 0;
            // Periodically fire click/manual plants so their action shows automatically
            clickAbilityTimerRef.current -= dt;
            if (clickAbilityTimerRef.current <= 0) {
              clickAbilityTimerRef.current = 2.6;
              triggerPlantClickAbility(sim, FEATURED_ROW, FEATURED_COL);
            }
          }

          // Maintain 1-2 live target zombies inside the mini-arena viewport
          const aliveZombies = sim.zombies.filter((z) => !z.isDead);
          for (const z of aliveZombies) {
            if (z.x < GRID_ORIGIN_X + 20) {
              z.x = gridToPixel(FEATURED_ROW, 5).x + 40;
              z.row = FEATURED_ROW;
            }
          }
          if (aliveZombies.length === 0) {
            const nextType = TEST_ZOMBIE_CYCLE[spawnIdxRef.current % TEST_ZOMBIE_CYCLE.length];
            spawnIdxRef.current++;
            const z = spawnZombie(sim, nextType, FEATURED_ROW);
            z.x = gridToPixel(FEATURED_ROW, 5).x + 36;
          }

          stepSimulation(sim, dt);
          sim.phase = 'playing';
        });

        // Render cropped camera centered around Row 2, Cols 1..5
        const camScale = 0.56;
        const viewW = ARENA_LOGICAL_W / camScale; // ~607
        const viewH = ARENA_LOGICAL_H / camScale; // ~285
        const camX = GRID_ORIGIN_X + CELL_W * 0.68;
        const camY = gridToPixel(FEATURED_ROW, 0).y - viewH * 0.52;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = def.isMushroom ? '#0f172a' : '#14532d';
        ctx.fillRect(0, 0, ARENA_LOGICAL_W, ARENA_LOGICAL_H);

        ctx.save();
        ctx.scale(camScale, camScale);
        ctx.translate(-camX, -camY);

        // Draw manicured lawn tiles across visible rows
        for (let r = 1; r <= 3; r++) {
          for (let c = 0; c < COLS; c++) {
            const tx = GRID_ORIGIN_X + c * CELL_W;
            const ty = GRID_ORIGIN_Y + r * CELL_H;
            const cell = sim.grid[r][c];
            const even = (r + c) % 2 === 0;
            if (cell.hasWater) {
              ctx.fillStyle = even ? '#0284c7' : '#0369a1';
            } else if (def.isMushroom) {
              ctx.fillStyle = even ? '#1e293b' : '#0f172a';
            } else {
              ctx.fillStyle = even ? '#4ade80' : '#22c55e';
            }
            ctx.fillRect(tx, ty, CELL_W, CELL_H);
            ctx.strokeStyle = 'rgba(255,255,255,0.09)';
            ctx.lineWidth = 1;
            ctx.strokeRect(tx, ty, CELL_W, CELL_H);

            if (r === FEATURED_ROW && c === FEATURED_COL) {
              ctx.strokeStyle = 'rgba(253,224,71,0.38)';
              ctx.lineWidth = 2;
              ctx.strokeRect(tx + 4, ty + 4, CELL_W - 8, CELL_H - 8);
            }

            if (cell.hazard?.kind === 'grave') {
              drawShadedRoundRect(ctx, tx + 24, ty + 18, CELL_W - 48, CELL_H - 30, 10, '#64748b', '#1e293b', 2);
            }
          }
        }

        // Draw all plants
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const cell = sim.grid[r][c];
            const pt = gridToPixel(r, c);
            if (cell.waterPlatform) {
              const wp = cell.waterPlatform;
              drawPlantSprite(ctx, wp.id, pt.x, pt.y + 6, 1.02, {
                time: sim.battleTime,
                hpRatio: wp.hp / Math.max(1, wp.maxHp),
                hitFlash: wp.hitFlashTimer > 0,
                isPlantFood: wp.plantFoodTimer > 0,
              });
            }
            if (cell.inner) {
              const p = cell.inner;
              const drawX = p.rushing && p.rushX !== undefined ? p.rushX : p.rolling && p.rollX !== undefined ? p.rollX : pt.x;
              drawPlantSprite(ctx, p.id, drawX, pt.y, 1, {
                time: sim.battleTime,
                attackAnim: p.attackAnimTimer > 0 ? Math.min(1, p.attackAnimTimer / 0.25) : 0,
                punchHand: p.punchHand,
                hpRatio: p.hp / Math.max(1, p.maxHp),
                armed: p.armed,
                hidden: p.hidden,
                grown: p.grown,
                hitFlash: p.hitFlashTimer > 0,
                isPlantFood: p.plantFoodTimer > 0,
                folded: p.foldedTimer > 0,
                charges: p.charges,
                plantCol: c,
                eclipsePhase: p.eclipsePhase,
                avocadoStage: p.avocadoStage,
                chomping: (p.chomperChewTimer ?? 0) > 0,
                ultimateDragonLanes: p.ultimateDragonLanes,
              });
            }
            if (cell.outer) {
              const o = cell.outer;
              drawPlantSprite(ctx, o.id, pt.x, pt.y, 1.05, {
                time: sim.battleTime,
                hpRatio: o.hp / Math.max(1, o.maxHp),
                hitFlash: o.hitFlashTimer > 0,
              });
            }
          }
        }

        // Draw Zombies
        const sortedZ = [...sim.zombies].sort((a, b) => a.row - b.row || a.x - b.x);
        for (const z of sortedZ) {
          const zy = gridToPixel(z.row, 0).y + z.yOffset;
          drawZombieSprite(ctx, z.id, z.x, zy, 1, {
            time: sim.battleTime,
            walkPhase: z.walkPhase,
            bitePhase: z.biteAnimPhase,
            isBiting: !z.isGargantuar && z.bitingTargetUid !== null,
            armorRatio: z.maxArmorHp > 0 ? z.armorHp / z.maxArmorHp : 0,
            hasArmor: z.armorHp > 0,
            shieldRatio: z.maxShieldHp > 0 ? z.shieldHp / z.maxShieldHp : 0,
            hasShield: z.shieldHp > 0,
            poisonStacks: z.poisonStacks,
            slowed: z.slowTimer > 0 || (z.mistSlowTimer ?? 0) > 0,
            frozen: z.freezeTimer > 0,
            isFrozenIceBlock: Boolean(z.isFrozenIceBlock),
            buttered: (z.butterTimer ?? 0) > 0,
            hitFlash: z.hitFlashTimer > 0,
            dyingProgress: z.isDead ? 1 - z.dyingTimer / 0.45 : 0,
            hypnotized: Boolean(z.hypnotized),
            walkingRight: z.baseSpeed < 0 && !z.hypnotized,
            burning: (z.burnTimer ?? 0) > 0,
            inked: (z.inkedTimer ?? 0) > 0,
            confused: (z.confusedTimer ?? 0) > 0,
            sapped: (z.sapTimer ?? 0) > 0,
            tearBlinded: (z.tearBlindTimer ?? 0) > 0,
          });
        }

        // Real projectiles, clouds, sun orbs, floating texts
        renderBattleEffects(ctx, sim, true, false);
        ctx.restore();

        // Subtle vignette frame stroke inside viewport
        ctx.strokeStyle = darkenHex('#14532d', 0.35);
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, ARENA_LOGICAL_W - 2, ARENA_LOGICAL_H - 2);
        void viewW;
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [plantId, def, resetNonce]);

  const sunRatio = Math.min(100, Math.max(10, Math.round((def.cost / 500) * 100)));
  const rechargeRatio = Math.min(100, Math.max(12, Math.round((1 - Math.min(def.recharge, 35) / 40) * 100)));
  const powerValue = def.damage > 0 ? def.damage : def.hp;
  const powerMax = def.damage > 0 ? 400 : 4000;
  const powerRatio = Math.min(100, Math.max(14, Math.round((powerValue / powerMax) * 100)));

  return (
    <div className="space-y-2.5">
      <div className="relative overflow-hidden rounded-xl border-2 border-amber-500/65 bg-stone-950 shadow-[0_0_24px_rgba(245,158,11,0.22)]">
        {/* Top Showcase Vitrine Spotlight Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10 bg-gradient-to-b from-amber-200/20 to-transparent"
        />
        <canvas
          ref={canvasRef}
          data-testid={`mini-arena-${plantId}`}
          className="block w-full touch-none"
          style={{ aspectRatio: `${ARENA_LOGICAL_W} / ${ARENA_LOGICAL_H}` }}
        />

        <div className="pointer-events-none absolute left-2 top-2 z-10 rounded-md border border-amber-300/50 bg-stone-950/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200 shadow">
          Vitrina en Vivo
        </div>

        <div className="absolute bottom-2 right-2 z-10 flex items-center gap-1.5">
          <button
            type="button"
            data-testid="mini-arena-nutrient-btn"
            onClick={handleTriggerNutrient}
            className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-lime-200/80 bg-gradient-to-r from-emerald-500 via-lime-500 to-emerald-500 px-3 py-1 text-[11px] font-extrabold text-stone-950 shadow-[0_0_16px_rgba(132,204,22,0.7)] hover:brightness-110 cursor-pointer ${
              nutrientPulse > 0 ? 'ring-2 ring-lime-200' : ''
            }`}
          >
            <Zap className="h-3.5 w-3.5 fill-current" />
            Ver Nutriente
          </button>
          <button
            type="button"
            onClick={resetArena}
            title="Reiniciar demostración"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-amber-400/40 bg-stone-900/90 text-amber-100 hover:bg-stone-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-amber-700/35 bg-stone-950/85 p-2.5 text-[11px] text-stone-100">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-semibold text-amber-200">Coste Sol</span>
              <span className="font-bold text-amber-300 font-mono-nums">{def.cost} ☀</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300"
                style={{ width: `${sunRatio}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-semibold text-sky-200">Velocidad de Recarga</span>
              <span className="font-bold text-sky-300 font-mono-nums">{def.recharge}s</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300"
                style={{ width: `${rechargeRatio}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-semibold text-emerald-200">{def.damage > 0 ? 'Potencia de Daño' : 'Dureza / Vida'}</span>
              <span className="font-bold text-emerald-300 font-mono-nums">
                {def.damage > 0 ? `${def.damage} dmg` : `${def.hp} HP`}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400"
                style={{ width: `${powerRatio}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-stone-800 pt-1.5 text-[11px]">
            <span className="text-stone-400">Especialidad</span>
            <span className="font-bold text-fuchsia-300">{def.role}</span>
          </div>
        </div>
      )}
    </div>
  );
}
