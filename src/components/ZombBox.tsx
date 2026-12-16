import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Infinity as InfinityIcon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shovel,
  Skull,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../game/i18n';
import { PLANT_ORDER, PLANTS_DB } from '../game/plantsData';
import {
  HoverInfo,
  ManualAimMode,
  drawPlantSprite,
  drawZombieSprite,
  renderGameScene,
} from '../game/renderer';
import { AppSettings, DEFAULT_SETTINGS, getQualityDpr } from '../game/settings';
import { useDeviceMode } from '../game/useDeviceMode';
import {
  CANVAS_H,
  CANVAS_W,
  ROWS,
  activateMechaPeaClone,
  applyCottonShield,
  applyGlacierFrostTiles,
  canPlantAt,
  cancelPendingMetalSwap,
  clearAllBattleTimersAndEntities,
  createGameSimulation,
  createPlantInstance,
  executeMetalLettuceSwap,
  fireBananaLauncher,
  fireCobCannon,
  fireTacticalGatling,
  getLogicalMousePos,
  getPlantCost,
  gridToPixel,
  launchHollyBerry,
  normalizeSearchText,
  pixelToGrid,
  shovelAt,
  spawnParticles,
  spawnZombie,
  stepSimulation,
  triggerPlantClickAbility,
  triggerPlantFood,
} from '../game/rules';
import {
  BaseZombieId,
  EnemyId,
  GameSimulationState,
  GargantuarId,
  PlantGroup,
  PlantId,
  WorldExtraZombieId,
  ZombotId,
} from '../game/types';
import { WORLDS_BY_ID, WORLDS_DB } from '../game/worldsData';
import {
  ALL_ENEMIES_DB,
  ORIGINAL_BASE_SPECIAL_ORDER,
  SELECTABLE_ENEMY_ORDER,
  WORLD_GARGANTUAR_ORDER,
  WORLD_SPECIAL_ORDER,
  WORLD_ZOMBOT_ORDER,
} from '../game/zombiesData';
import { PlantThumb, ZombieThumb } from './SpriteThumb';

interface ZombBoxProps {
  settings?: AppSettings;
  onBack: () => void;
}

type PlantAnimState = 'idle' | 'attack' | 'ability' | 'damage' | 'death' | 'pf';
type ZombieAnimState = 'walk' | 'attack' | 'damage' | 'ability' | 'death';

export function ZombBox({ settings = DEFAULT_SETTINGS, onBack }: ZombBoxProps) {
  const { t } = useI18n();
  const device = useDeviceMode();
  const [tab, setTab] = useState<'plants' | 'enemies' | 'sandbox'>('plants');

  // Tab A (Plants)
  const [plantGroup, setPlantGroup] = useState<'all' | PlantGroup>('all');
  const [plantQuery, setPlantQuery] = useState('');
  const [inspectedPlant, setInspectedPlant] = useState<PlantId>('brawny_pea');
  const [plantAnim, setPlantAnim] = useState<PlantAnimState>('idle');
  const [celeryEmergedPreview, setCeleryEmergedPreview] = useState<boolean>(true);
  const plantStageRef = useRef<HTMLCanvasElement | null>(null);

  // Tab B (Enemies)
  const [enemyFilter, setEnemyFilter] = useState<'all' | 'base_special' | 'world_special' | 'gargantuars' | 'zombots'>('all');
  const [enemyQuery, setEnemyQuery] = useState('');
  const [inspectedEnemy, setInspectedEnemy] = useState<EnemyId>('boxer_zombie');
  const [enemyAnim, setEnemyAnim] = useState<ZombieAnimState>('walk');
  const enemyStageRef = useRef<HTMLCanvasElement | null>(null);

  // Tab C (Sandbox 5x9 - 100% Isolated from Campaign Save)
  const [sandboxWorldId, setSandboxWorldId] = useState<string>('ancient_egypt');
  const [sandboxPlant, setSandboxPlant] = useState<PlantId>('brawny_pea');
  const [sandboxEnemy, setSandboxEnemy] = useState<BaseZombieId | WorldExtraZombieId | GargantuarId | ZombotId>('boxer_zombie');
  const [sandboxPlantSearch, setSandboxPlantSearch] = useState('');
  const [sandboxEnemySearch, setSandboxEnemySearch] = useState('');
  const [sandboxRow, setSandboxRow] = useState<number | 'random'>(2);
  const [infiniteSun, setInfiniteSun] = useState<boolean>(true);
  const [sandboxSpeed, setSandboxSpeed] = useState<number>(1);
  const [sandboxPaused, setSandboxPaused] = useState<boolean>(false);
  const [sandboxTool, setSandboxTool] = useState<'plant' | 'zombie' | 'shovel' | 'pf' | 'inspect'>('plant');
  const [sandboxStats, setSandboxStats] = useState({ sun: 9999, zombies: 0, killed: 0 });
  const [inspectedCellInfo, setInspectedCellInfo] = useState<string>('');

  const simRef = useRef<GameSimulationState>(
    createGameSimulation({
      mode: 'sandbox',
      worldId: 'ancient_egypt',
      selectedPlants: PLANT_ORDER.slice(0, 8),
      infiniteSun: true,
    }),
  );
  const sandboxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverRef = useRef<HoverInfo | null>(null);

  const [sandboxImitaterTarget, setSandboxImitaterTarget] = useState<PlantId>('peashooter');
  const [aimingArtillery, setAimingArtillery] = useState<{
    row: number;
    col: number;
    kind: ManualAimMode;
  } | null>(null);

  const sandboxPlantsList = useMemo(() => {
    const q = normalizeSearchText(sandboxPlantSearch);
    if (!q) return PLANT_ORDER;
    return PLANT_ORDER.filter((id) => {
      const def = PLANTS_DB[id];
      return (
        normalizeSearchText(def.name).includes(q) ||
        normalizeSearchText(def.role).includes(q)
      );
    });
  }, [sandboxPlantSearch]);

  const sandboxEnemiesList = useMemo(() => {
    const q = normalizeSearchText(sandboxEnemySearch);
    if (!q) return SELECTABLE_ENEMY_ORDER;
    return SELECTABLE_ENEMY_ORDER.filter((id) => {
      const def = ALL_ENEMIES_DB[id];
      return (
        normalizeSearchText(def.name).includes(q) ||
        normalizeSearchText(def.specialSummary).includes(q)
      );
    });
  }, [sandboxEnemySearch]);

  useEffect(() => {
    if (sandboxPlantsList.length > 0 && !sandboxPlantsList.includes(sandboxPlant)) {
      setSandboxPlant(sandboxPlantsList[0]);
    }
  }, [sandboxPlantsList, sandboxPlant]);

  useEffect(() => {
    if (sandboxEnemiesList.length > 0 && !sandboxEnemiesList.includes(sandboxEnemy)) {
      setSandboxEnemy(sandboxEnemiesList[0]);
    }
  }, [sandboxEnemiesList, sandboxEnemy]);

  useEffect(() => {
    return () => {
      clearAllBattleTimersAndEntities(simRef.current);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && aimingArtillery) {
        if (aimingArtillery.kind === 'metal_lettuce') {
          cancelPendingMetalSwap(simRef.current);
        }
        setAimingArtillery(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aimingArtillery]);

  // Plant Stage Preview Animation
  useEffect(() => {
    if (tab !== 'plants') return;
    const canvas = plantStageRef.current;
    if (!canvas) return;
    let raf = 0;
    const start = performance.now();
    const dpr = getQualityDpr(settings.quality);
    canvas.width = 280 * dpr;
    canvas.height = 220 * dpr;

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 280, 220);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(0, 145, 280, 75);

        const isCelery = inspectedPlant === 'celerystalker';
        const celeryHidden = isCelery
          ? plantAnim === 'idle'
            ? true
            : plantAnim === 'ability'
            ? !celeryEmergedPreview
            : false
          : false;
        const punchBeat = Math.max(0, 1 - (t % 0.25) / 0.25);
        const punchHand = (Math.floor(t / 0.25) % 2) as 0 | 1;
        const attackVal =
          isCelery && !celeryHidden && (plantAnim === 'attack' || plantAnim === 'ability')
            ? punchBeat
            : plantAnim === 'attack' || plantAnim === 'ability'
            ? Math.abs(Math.sin(t * 7))
            : 0;

        drawPlantSprite(ctx, inspectedPlant, 140, 130, 1.9, {
          time: t,
          attackAnim: attackVal,
          punchHand,
          hitFlash: plantAnim === 'damage' && Math.sin(t * 14) > 0,
          hpRatio: plantAnim === 'damage' ? 0.25 : 1,
          isDying: plantAnim === 'death',
          dyingProgress: plantAnim === 'death' ? (t % 1.4) / 1.4 : 0,
          isPlantFood: plantAnim === 'pf',
          armed: true,
          hidden: celeryHidden,
          grown: true,
          cobCooldown: 0,
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [tab, inspectedPlant, plantAnim, celeryEmergedPreview, settings.quality]);

  // Enemy Stage Preview Animation
  useEffect(() => {
    if (tab !== 'enemies') return;
    const canvas = enemyStageRef.current;
    if (!canvas) return;
    let raf = 0;
    const start = performance.now();
    const dpr = getQualityDpr(settings.quality);
    canvas.width = 280 * dpr;
    canvas.height = 220 * dpr;

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const def = ALL_ENEMIES_DB[inspectedEnemy];
        const world = def.worldId ? WORLDS_BY_ID[def.worldId] : undefined;
        ctx.fillStyle = world ? world.palette[2] : '#1c1917';
        ctx.fillRect(0, 0, 280, 220);
        ctx.fillStyle = world ? world.palette[1] : '#3f6212';
        ctx.fillRect(0, 150, 280, 70);
        drawZombieSprite(
          ctx,
          inspectedEnemy,
          140,
          def.isZomboss ? 142 : 132,
          def.isZomboss ? 1.05 : def.isGargantuar ? 1.35 : 1.7,
          {
            time: t,
            walkPhase: enemyAnim === 'walk' ? t * 6 : 0,
            isBiting: enemyAnim === 'attack',
            isPunching: enemyAnim === 'attack' && Math.sin(t * 9) > 0,
            hitFlash: enemyAnim === 'damage' && Math.sin(t * 14) > 0,
            hasArmor: def.armorHp > 0,
            armorRatio: enemyAnim === 'damage' ? 0.35 : 1,
            hpRatio: enemyAnim === 'damage' ? 0.35 : 1,
            hasShield: Boolean(def.shieldHp),
            shieldRatio: 1,
            hasPole: inspectedEnemy === 'polevaulter',
            enraged: enemyAnim === 'ability',
            bossPhase: enemyAnim === 'ability' ? 3 : 1,
            paragliding: enemyAnim === 'ability' && inspectedEnemy === 'paraglider_zombie',
            dyingProgress: enemyAnim === 'death' ? (t % 1.4) / 1.4 : 0,
          },
        );
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [tab, inspectedEnemy, enemyAnim, settings.quality]);

  // Sandbox 5x9 Simulation Loop
  useEffect(() => {
    if (tab !== 'sandbox') return;
    const canvas = sandboxCanvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let lastTs = performance.now();
    let statsAccum = 0;

    const dpr = getQualityDpr(settings.quality);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    let pausedFrameDrawn = false;

    const loop = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const sim = simRef.current;

      if (sandboxPaused && pausedFrameDrawn) {
        raf = requestAnimationFrame(loop);
        return;
      }

      if (!sandboxPaused) {
        pausedFrameDrawn = false;
        sim.simulationSpeed = sandboxSpeed;
        stepSimulation(sim, rawDt);
      } else {
        pausedFrameDrawn = true;
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderGameScene(ctx, sim, hoverRef.current, {
          screenShake: settings.screenShake,
          showHealthAndDamage: settings.showHealthAndDamage,
          quality: settings.quality,
        });
      }

      statsAccum += rawDt;
      if (statsAccum >= 0.12) {
        statsAccum = 0;
        let aliveCount = 0;
        for (let zi = 0; zi < sim.zombies.length; zi++) {
          if (!sim.zombies[zi].isDead) aliveCount++;
        }
        setSandboxStats((prev) =>
          prev.sun === sim.sun && prev.zombies === aliveCount && prev.killed === sim.zombiesKilled
            ? prev
            : { sun: sim.sun, zombies: aliveCount, killed: sim.zombiesKilled },
        );
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tab, sandboxPaused, sandboxSpeed, settings.quality, settings.screenShake, settings.showHealthAndDamage]);

  const switchSandboxWorld = (worldId: string) => {
    setSandboxWorldId(worldId);
    setAimingArtillery(null);
    clearAllBattleTimersAndEntities(simRef.current);
    simRef.current = createGameSimulation({
      mode: 'sandbox',
      worldId,
      selectedPlants: PLANT_ORDER.slice(0, 8),
      infiniteSun,
    });
  };

  const toggleInfiniteSun = () => {
    const next = !infiniteSun;
    setInfiniteSun(next);
    simRef.current.infiniteSun = next;
    simRef.current.sun = next ? 9999 : 500;
    setSandboxStats((s) => ({ ...s, sun: simRef.current.sun }));
  };

  const spawnSandboxWave = (count: number) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i++) {
      const row = sandboxRow === 'random' ? Math.floor(Math.random() * ROWS) : sandboxRow;
      spawnZombie(sim, sandboxEnemy, row, CANVAS_W - 24 - (i % 3) * 28);
    }
  };

  const handleSandboxClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) return;
    const canvas = sandboxCanvasRef.current;
    if (!canvas) return;
    const sim = simRef.current;
    const pos = getLogicalMousePos(e.clientX, e.clientY, canvas.getBoundingClientRect());
    const cell = pixelToGrid(pos.x, pos.y);
    if (!cell) return;

    if (aimingArtillery) {
      if (aimingArtillery.kind === 'metal_lettuce') {
        executeMetalLettuceSwap(sim, cell.row, cell.col);
        setAimingArtillery(null);
        return;
      }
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
      } else if (aimingArtillery.kind === 'mecha_pea') {
        activateMechaPeaClone(sim, aimingArtillery.row, aimingArtillery.col, cell.row, cell.col);
      }
      setAimingArtillery(null);
      return;
    }

    if (sandboxTool === 'zombie') {
      const spawnPt = gridToPixel(cell.row, cell.col);
      spawnZombie(sim, sandboxEnemy, cell.row, spawnPt.x);
      spawnParticles(sim, spawnPt.x, spawnPt.y, '#94a3b8', 8, 65);
      return;
    }

    if (sandboxTool === 'inspect') {
      const p =
        sim.grid[cell.row][cell.col].outer ??
        sim.grid[cell.row][cell.col].inner ??
        sim.grid[cell.row][cell.col].waterPlatform;
      const z = sim.zombies.find((zb) => !zb.isDead && zb.row === cell.row && Math.abs(zb.x - pos.x) <= 45);
      if (z) {
        setInspectedCellInfo(
          `${ALL_ENEMIES_DB[z.id].name} · HP ${Math.round(z.hp)}/${z.maxHp} · Armadura ${Math.round(z.armorHp)} · Escudo ${Math.round(z.shieldHp)}`,
        );
      } else if (p) {
        setInspectedCellInfo(
          `${PLANTS_DB[p.id].name} · HP ${Math.round(p.hp)}/${p.maxHp} · (${cell.row + 1},${cell.col + 1})`,
        );
      } else {
        setInspectedCellInfo(`Casilla vacía (${cell.row + 1}, ${cell.col + 1})`);
      }
      return;
    }

    if (sandboxTool === 'shovel') {
      shovelAt(sim, cell.row, cell.col);
      return;
    }

    if (sandboxTool === 'pf') {
      sim.plantFood = 3;
      triggerPlantFood(sim, cell.row, cell.col);
      return;
    }

    if (sandboxPlant === 'metal_lettuce') {
      if (canPlantAt(sim, 'metal_lettuce', cell.row, cell.col)) {
        const cost = getPlantCost(sim, 'metal_lettuce');
        if (!sim.infiniteSun) {
          if (sim.sun < cost) return;
          sim.sun -= cost;
        }
        sim.pendingMetalSwap = {
          row: cell.row,
          col: cell.col,
          costPaid: sim.infiniteSun ? 0 : cost,
          slotIndex: -1,
        };
        setAimingArtillery({ row: cell.row, col: cell.col, kind: 'metal_lettuce' });
      }
      return;
    }

    const existing = sim.grid[cell.row][cell.col].inner;
    if (
      (existing?.id === 'cob_cannon' ||
        existing?.id === 'banana_launcher' ||
        existing?.id === 'tactical_gatling_pea' ||
        existing?.id === 'cotton_plant') &&
      (existing.cobCooldown ?? 0) <= 0
    ) {
      setAimingArtillery({ row: cell.row, col: cell.col, kind: existing.id });
      return;
    }
    if (
      existing?.id === 'mecha_pea' &&
      (existing.cobCooldown ?? 0) <= 0 &&
      (sim.infiniteSun || sim.sun >= 50)
    ) {
      setAimingArtillery({ row: cell.row, col: cell.col, kind: 'mecha_pea' });
      return;
    }
    if (existing?.id === 'holly_barrier' && existing.charges > 0) {
      setAimingArtillery({ row: cell.row, col: cell.col, kind: 'holly_barrier' });
      return;
    }
    if (existing && PLANTS_DB[existing.id]?.clickableAbility) {
      if (triggerPlantClickAbility(sim, cell.row, cell.col)) return;
    }

    if (canPlantAt(sim, sandboxPlant, cell.row, cell.col)) {
      const def = PLANTS_DB[sandboxPlant];
      const cost = getPlantCost(sim, sandboxPlant);
      if (!sim.infiniteSun) {
        if (sim.sun < cost) return;
        sim.sun -= cost;
      }
      if (sandboxPlant === 'tile_turnip') {
        sim.grid[cell.row][cell.col].hasPowerTile = true;
        sim.tileTurnipsUsed += 1;
        return;
      }
      if (sandboxPlant === 'imitater') {
        sim.imitaterTargetId = sandboxImitaterTarget;
      }
      const inst = createPlantInstance(sim, sandboxPlant, cell.row, cell.col);
      if (def.isOuter) sim.grid[cell.row][cell.col].outer = inst;
      else if (def.isWaterPlatform) sim.grid[cell.row][cell.col].waterPlatform = inst;
      else sim.grid[cell.row][cell.col].inner = inst;
      if (sandboxPlant === 'glacier_shroom') {
        applyGlacierFrostTiles(sim, inst);
      }
    }
  };

  const normalizedPlantQuery = normalizeSearchText(plantQuery);
  const filteredPlants = PLANT_ORDER.filter((id) => {
    const def = PLANTS_DB[id];
    if (plantGroup !== 'all' && def.group !== plantGroup) return false;
    if (normalizedPlantQuery && !normalizeSearchText(def.name).includes(normalizedPlantQuery)) return false;
    return true;
  });

  const enemyPool =
    enemyFilter === 'base_special'
      ? ORIGINAL_BASE_SPECIAL_ORDER
      : enemyFilter === 'world_special'
      ? WORLD_SPECIAL_ORDER
      : enemyFilter === 'gargantuars'
      ? WORLD_GARGANTUAR_ORDER
      : enemyFilter === 'zombots'
      ? WORLD_ZOMBOT_ORDER
      : SELECTABLE_ENEMY_ORDER;
  const normalizedEnemyQuery = normalizeSearchText(enemyQuery);
  const filteredEnemies = enemyPool.filter((id) => {
    const def = ALL_ENEMIES_DB[id];
    if (normalizedEnemyQuery && !normalizeSearchText(def.name).includes(normalizedEnemyQuery)) return false;
    return true;
  });

  return (
    <div className={`min-h-[100dvh] bg-stone-950 text-stone-100 ${device.isMobileUI ? 'safe-px safe-py' : 'px-4 py-3'}`}>
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900 px-3.5 py-2 text-sm font-medium text-stone-200 hover:bg-stone-800"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('home')}
            </button>
            <div>
              <h1 className="text-2xl font-bold font-display text-amber-300">{t('zombBoxTitle')}</h1>
              <p className="text-xs text-stone-400">
                PVZ V2026 VERSIÓN 1.0 · {PLANT_ORDER.length} {t('plantsLabel')} · {SELECTABLE_ENEMY_ORDER.length} {t('enemiesLabel')} · Sandbox 5×9 (∞)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['plants', `A · ${t('plantsLabel')} (${PLANT_ORDER.length})`],
                ['enemies', `B · ${t('enemiesLabel')} (${SELECTABLE_ENEMY_ORDER.length})`],
                ['sandbox', 'C · Sandbox 5×9'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                  tab === k
                    ? 'bg-amber-500 text-stone-950'
                    : 'border border-stone-700 bg-stone-900 text-stone-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        {/* PESTAÑA A — PLANTAS */}
        {tab === 'plants' && (
          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', `Todas (${PLANT_ORDER.length})`],
                      ['base', `Base (${PLANT_ORDER.filter((id) => PLANTS_DB[id].group === 'base').length})`],
                      ['botanical', `Botánicas (${PLANT_ORDER.filter((id) => PLANTS_DB[id].group === 'botanical').length})`],
                      ['tactical', `Tácticas (${PLANT_ORDER.filter((id) => PLANTS_DB[id].group === 'tactical').length})`],
                      ['final', `Finales (${PLANT_ORDER.filter((id) => PLANTS_DB[id].group === 'final').length})`],
                      ['expansion', `Expansión (${PLANT_ORDER.filter((id) => PLANTS_DB[id].group === 'expansion').length})`],
                      ['shop', `Tienda / Autor (${PLANT_ORDER.filter((id) => PLANTS_DB[id].group === 'shop').length})`],
                    ] as const
                  ).map(([g, label]) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setPlantGroup(g)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        plantGroup === g
                          ? 'border-emerald-400 bg-emerald-950 text-emerald-200'
                          : 'border-stone-800 bg-stone-900 text-stone-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-stone-500" />
                  <input
                    type="search"
                    value={plantQuery}
                    onChange={(e) => setPlantQuery(e.target.value)}
                    placeholder="Buscar planta..."
                    className="rounded-lg border border-stone-700 bg-stone-900 py-1.5 pl-8 pr-3 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 max-h-[560px] overflow-y-auto pr-1">
                {filteredPlants.map((id) => {
                  const def = PLANTS_DB[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInspectedPlant(id)}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left ${
                        inspectedPlant === id
                          ? 'border-emerald-400 bg-emerald-950/60'
                          : 'border-stone-800 bg-stone-900 hover:bg-stone-800'
                      }`}
                    >
                      <PlantThumb plantId={id} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-white">{def.name}</div>
                        <div className="text-[10px] text-amber-300 font-mono-nums">{def.cost} ☀</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <aside className="rounded-2xl border border-stone-800 bg-stone-900 p-4 space-y-4">
              <canvas
                ref={plantStageRef}
                className="w-full rounded-xl border border-stone-800"
                style={{ height: 220 }}
              />
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['idle', 'Idle'],
                    ['attack', 'Ataque'],
                    ['ability', 'Habilidad / Ataque'],
                    ['damage', 'Daño'],
                    ['death', 'Muerte'],
                    ['pf', 'Nutriente'],
                  ] as const
                ).map(([st, lbl]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      if (st === 'ability' && inspectedPlant === 'celerystalker') {
                        if (plantAnim === 'ability') setCeleryEmergedPreview((v) => !v);
                        else setCeleryEmergedPreview(true);
                      }
                      setPlantAnim(st);
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                      plantAnim === st ? 'bg-emerald-600 text-white' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {inspectedPlant === 'celerystalker' && (
                <div className="rounded-lg border border-lime-500/40 bg-lime-950/40 px-3 py-1.5 text-xs font-semibold text-lime-200">
                  Estado actual:{' '}
                  {plantAnim === 'idle' || (plantAnim === 'ability' && !celeryEmergedPreview)
                    ? 'OCULTO (Sigilo · Invulnerable)'
                    : 'EMERGIDO (Puños alternos c/0.25s · 88 DPS)'}
                </div>
              )}
              <div>
                <h2 className="text-lg font-bold text-white">{PLANTS_DB[inspectedPlant].name}</h2>
                <p className="text-xs text-emerald-300">{PLANTS_DB[inspectedPlant].specialSummary}</p>
                <p className="mt-2 text-xs text-stone-300">{PLANTS_DB[inspectedPlant].description}</p>
                <p className="mt-2 text-xs text-amber-300">
                  <strong>Nutriente:</strong> {PLANTS_DB[inspectedPlant].plantFoodEffect}
                </p>
              </div>
            </aside>
          </div>
        )}

        {/* PESTAÑA B — ENEMIGOS */}
        {tab === 'enemies' && (
          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', `Todos (${SELECTABLE_ENEMY_ORDER.length})`],
                      ['base_special', `Base y Especiales (${ORIGINAL_BASE_SPECIAL_ORDER.length})`],
                      ['world_special', `Especiales de Mundo (${WORLD_SPECIAL_ORDER.length})`],
                      ['gargantuars', `Zombisteins (${WORLD_GARGANTUAR_ORDER.length})`],
                      ['zombots', `Jefes Zombot (${WORLD_ZOMBOT_ORDER.length})`],
                    ] as const
                  ).map(([f, label]) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setEnemyFilter(f)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        enemyFilter === f
                          ? 'border-rose-400 bg-rose-950 text-rose-200'
                          : 'border-stone-800 bg-stone-900 text-stone-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-stone-500" />
                  <input
                    type="search"
                    value={enemyQuery}
                    onChange={(e) => setEnemyQuery(e.target.value)}
                    placeholder="Buscar enemigo..."
                    className="rounded-lg border border-stone-700 bg-stone-900 py-1.5 pl-8 pr-3 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 max-h-[560px] overflow-y-auto pr-1">
                {filteredEnemies.map((id) => {
                  const def = ALL_ENEMIES_DB[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInspectedEnemy(id)}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left ${
                        inspectedEnemy === id
                          ? 'border-rose-400 bg-rose-950/60'
                          : 'border-stone-800 bg-stone-900 hover:bg-stone-800'
                      }`}
                    >
                      <ZombieThumb enemyId={id} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-white">{def.name}</div>
                        <div className="text-[10px] text-rose-300 font-mono-nums">
                          {def.hp + def.armorHp + (def.shieldHp ?? 0)} HP
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <aside className="rounded-2xl border border-stone-800 bg-stone-900 p-4 space-y-4">
              <canvas
                ref={enemyStageRef}
                className="w-full rounded-xl border border-stone-800"
                style={{ height: 220 }}
              />
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['walk', 'Caminar'],
                    ['attack', 'Golpear / Atacar'],
                    ['damage', 'Daño'],
                    ['ability', 'Habilidad / Lanzar Zombidito'],
                    ['death', 'Morir'],
                  ] as const
                ).map(([st, lbl]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEnemyAnim(st)}
                    className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                      enemyAnim === st ? 'bg-rose-600 text-white' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">{ALL_ENEMIES_DB[inspectedEnemy].name}</h2>
                <p className="text-xs text-rose-300">{ALL_ENEMIES_DB[inspectedEnemy].specialSummary}</p>
                <p className="mt-2 text-xs text-stone-300">{ALL_ENEMIES_DB[inspectedEnemy].description}</p>
                {ALL_ENEMIES_DB[inspectedEnemy].weaponTheme && (
                  <p className="mt-2 text-xs text-amber-300">
                    <strong>Arma / Equipo:</strong> {ALL_ENEMIES_DB[inspectedEnemy].weaponTheme}
                  </p>
                )}
              </div>
            </aside>
          </div>
        )}

        {/* PESTAÑA C — SANDBOX 5×9 */}
        {tab === 'sandbox' && (
          <div className="mt-2.5 space-y-2">
            {/* Sandbox Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-800 bg-stone-900 p-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-semibold text-stone-400">
                  Mundo ({WORLDS_DB.length}):
                  <select
                    aria-label="Selector de mundo sandbox"
                    value={sandboxWorldId}
                    onChange={(e) => switchSandboxWorld(e.target.value)}
                    className="ml-1.5 rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-xs text-white"
                  >
                    {WORLDS_DB.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.index}. {w.name} ({w.timeOfDay})
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={toggleInfiniteSun}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    infiniteSun
                      ? 'border-amber-400 bg-amber-500 text-stone-950'
                      : 'border-stone-700 bg-stone-800 text-stone-200'
                  }`}
                >
                  <InfinityIcon className="h-4 w-4" />
                  SOLES INFINITOS: {infiniteSun ? '∞' : sandboxStats.sun}
                </button>

                <button
                  type="button"
                  onClick={() => setSandboxPaused((p) => !p)}
                  className="flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-3 py-1.5 text-xs font-bold text-stone-200"
                >
                  {sandboxPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  {sandboxPaused ? 'Reanudar' : 'Pausar'}
                </button>

                <div className="flex items-center rounded-lg border border-stone-700 bg-stone-950 p-0.5">
                  {[0.5, 1, 2].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSandboxSpeed(sp)}
                      className={`rounded px-2 py-1 text-xs font-bold font-mono-nums ${
                        sandboxSpeed === sp ? 'bg-emerald-600 text-white' : 'text-stone-400'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['plant', 'Plantar', Sparkles],
                    ['zombie', 'Colocar Zombi', Skull],
                    ['pf', t('nutrient'), Sparkles],
                    ['shovel', t('shovel'), Shovel],
                    ['inspect', 'Inspeccionar', Search],
                  ] as const
                ).map(([toolKey, label, IconComp]) => (
                  <button
                    key={toolKey}
                    type="button"
                    data-testid={`zombbox-tool-${toolKey}`}
                    onClick={() => setSandboxTool(toolKey)}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                      sandboxTool === toolKey
                        ? toolKey === 'zombie'
                          ? 'border-rose-400 bg-rose-600 text-white'
                          : 'border-emerald-400 bg-emerald-600 text-white'
                        : 'border-stone-700 bg-stone-800 text-stone-300'
                    }`}
                  >
                    <IconComp className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    simRef.current.zombies = [];
                  }}
                  className="flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1.5 text-xs text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Limpiar Zombis
                </button>
                <button
                  type="button"
                  onClick={() => switchSandboxWorld(sandboxWorldId)}
                  className="flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1.5 text-xs text-stone-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Resetear
                </button>
              </div>
            </div>

            {/* Spawn Pickers & Real-Time Search Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-800 bg-stone-900 p-2">
              <div className="flex flex-wrap items-center gap-2">
                {/* Plant Search + Filtered Select */}
                <div className="flex items-center gap-1.5 rounded-lg border border-stone-800 bg-stone-950/70 px-2 py-1">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-stone-500" />
                    <input
                      type="search"
                      data-testid="zombbox-plant-search"
                      aria-label="Buscar planta en sandbox"
                      value={sandboxPlantSearch}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSandboxPlantSearch(val);
                        const nq = normalizeSearchText(val);
                        const nextList = nq
                          ? PLANT_ORDER.filter((id) => {
                              const d = PLANTS_DB[id];
                              return (
                                normalizeSearchText(d.name).includes(nq) ||
                                normalizeSearchText(d.role).includes(nq)
                              );
                            })
                          : PLANT_ORDER;
                        if (nextList.length > 0 && !nextList.includes(sandboxPlant)) {
                          setSandboxPlant(nextList[0]);
                        }
                      }}
                      placeholder="Buscar planta..."
                      className="w-32 rounded-md border border-stone-700 bg-stone-900 py-1 pl-7 pr-2 text-xs text-white placeholder:text-stone-500 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Selector de planta sandbox"
                    data-testid="zombbox-plant-select"
                    value={sandboxPlant}
                    onChange={(e) => {
                      setSandboxPlant(e.target.value as PlantId);
                      setSandboxTool('plant');
                    }}
                    className="max-w-[205px] rounded-md border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-white"
                  >
                    {sandboxPlantsList.length === 0 ? (
                      <option value={sandboxPlant}>Sin coincidencias</option>
                    ) : (
                      sandboxPlantsList.map((id) => (
                        <option key={id} value={id}>
                          {PLANTS_DB[id].name} ({PLANTS_DB[id].cost} ☀)
                        </option>
                      ))
                    )}
                  </select>
                  <span className="text-[10px] font-mono-nums text-emerald-300">
                    {sandboxPlantsList.length}/{PLANT_ORDER.length}
                  </span>
                </div>

                {sandboxPlant === 'imitater' && (
                  <label className="text-xs font-semibold text-stone-300">
                    Clonar:
                    <select
                      aria-label="Selector clon imitadora"
                      value={sandboxImitaterTarget}
                      onChange={(e) => setSandboxImitaterTarget(e.target.value as PlantId)}
                      className="ml-1.5 rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-xs text-white"
                    >
                      {PLANT_ORDER.filter((id) => id !== 'imitater').map((id) => (
                        <option key={id} value={id}>
                          {PLANTS_DB[id].name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {/* Zombie Search + Filtered Select */}
                <div className="flex items-center gap-1.5 rounded-lg border border-stone-800 bg-stone-950/70 px-2 py-1">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-stone-500" />
                    <input
                      type="search"
                      data-testid="zombbox-zombie-search"
                      aria-label="Buscar zombi en sandbox"
                      value={sandboxEnemySearch}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSandboxEnemySearch(val);
                        const nq = normalizeSearchText(val);
                        const nextList = nq
                          ? SELECTABLE_ENEMY_ORDER.filter((id) => {
                              const d = ALL_ENEMIES_DB[id];
                              return (
                                normalizeSearchText(d.name).includes(nq) ||
                                normalizeSearchText(d.specialSummary).includes(nq)
                              );
                            })
                          : SELECTABLE_ENEMY_ORDER;
                        if (nextList.length > 0 && !nextList.includes(sandboxEnemy)) {
                          setSandboxEnemy(nextList[0]);
                        }
                      }}
                      placeholder="Buscar zombi..."
                      className="w-32 rounded-md border border-stone-700 bg-stone-900 py-1 pl-7 pr-2 text-xs text-white placeholder:text-stone-500 focus:border-rose-400 focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Selector de enemigo sandbox"
                    data-testid="zombbox-zombie-select"
                    value={sandboxEnemy}
                    onChange={(e) => setSandboxEnemy(e.target.value as BaseZombieId | WorldExtraZombieId | GargantuarId | ZombotId)}
                    className="max-w-[205px] rounded-md border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-white"
                  >
                    {sandboxEnemiesList.length === 0 ? (
                      <option value={sandboxEnemy}>Sin coincidencias</option>
                    ) : (
                      sandboxEnemiesList.map((id) => (
                        <option key={id} value={id}>
                          {ALL_ENEMIES_DB[id].name}
                        </option>
                      ))
                    )}
                  </select>
                  <span className="text-[10px] font-mono-nums text-rose-300">
                    {sandboxEnemiesList.length}/{SELECTABLE_ENEMY_ORDER.length}
                  </span>
                </div>

                <label className="text-xs font-semibold text-stone-300">
                  Fila:
                  <select
                    aria-label="Selector de fila sandbox"
                    value={sandboxRow}
                    onChange={(e) => setSandboxRow(e.target.value === 'random' ? 'random' : Number(e.target.value))}
                    className="ml-1.5 rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-xs text-white"
                  >
                    {[0, 1, 2, 3, 4].map((r) => (
                      <option key={r} value={r}>
                        Fila {r + 1}
                      </option>
                    ))}
                    <option value="random">Aleatoria</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-1.5">
                {[1, 3, 5, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => spawnSandboxWave(n)}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    +{n}
                  </button>
                ))}
                <span className="ml-2 text-xs text-stone-400 font-mono-nums">
                  Activos: {sandboxStats.zombies} · Bajas: {sandboxStats.killed}
                </span>
              </div>
            </div>

            {sandboxTool === 'zombie' && !aimingArtillery && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/35 px-3 py-1.5 text-xs text-rose-100">
                Modo <strong>Colocar Zombi</strong> activo: haz clic en cualquier casilla del jardín para situar{' '}
                <strong>{ALL_ENEMIES_DB[sandboxEnemy].name}</strong> directamente en esa posición.
              </div>
            )}

            {inspectedCellInfo && (
              <div className="rounded-lg border border-sky-500/40 bg-sky-950/40 px-3 py-1.5 text-xs text-sky-200">
                <strong>Inspector en vivo:</strong> {inspectedCellInfo}
              </div>
            )}

            {aimingArtillery && (
              <div className="flex items-center justify-between rounded-lg border border-rose-500/50 bg-rose-950/60 px-3 py-1.5 text-xs text-rose-100">
                <span>
                  {aimingArtillery.kind === 'metal_lettuce'
                    ? 'Lechuga Metálica: haz clic en otra casilla o planta aliada para intercambiar posiciones.'
                    : aimingArtillery.kind === 'mecha_pea'
                    ? 'Mecha-Guisante (50 ☀): haz clic sobre un zombi enemigo en el tablero para desplegar una copia aliada (+25%).'
                    : `Modo mira (${PLANTS_DB[aimingArtillery.kind].name}): haz clic en una casilla objetivo en el tablero.`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (aimingArtillery.kind === 'metal_lettuce') {
                      cancelPendingMetalSwap(simRef.current);
                    }
                    setAimingArtillery(null);
                  }}
                  className="rounded border border-rose-400/50 bg-rose-900/70 px-2 py-0.5 text-[11px] font-bold hover:bg-rose-800"
                >
                  Cancelar
                </button>
              </div>
            )}

            <div className="flex justify-center rounded-xl border border-stone-800 bg-black p-1.5">
              <canvas
                ref={sandboxCanvasRef}
                data-testid="zombbox-sandbox-canvas"
                onPointerDown={handleSandboxClick}
                onContextMenu={(e) => {
                  e.preventDefault();
                  if (aimingArtillery) {
                    if (aimingArtillery.kind === 'metal_lettuce') {
                      cancelPendingMetalSwap(simRef.current);
                    }
                    setAimingArtillery(null);
                  }
                }}
                onPointerMove={(e) => {
                  const c = sandboxCanvasRef.current;
                  if (!c) return;
                  const pos = getLogicalMousePos(e.clientX, e.clientY, c.getBoundingClientRect());
                  const cell = pixelToGrid(pos.x, pos.y);
                  if (!cell) {
                    hoverRef.current = null;
                    return;
                  }
                  hoverRef.current = {
                    row: cell.row,
                    col: cell.col,
                    selectedPlant: sandboxTool === 'plant' && !aimingArtillery ? sandboxPlant : null,
                    shovelActive: sandboxTool === 'shovel',
                    plantFoodActive: sandboxTool === 'pf',
                    cobAiming: Boolean(aimingArtillery),
                    aimMode: aimingArtillery?.kind ?? null,
                    canPlace: sandboxTool === 'plant' && !aimingArtillery && canPlantAt(simRef.current, sandboxPlant, cell.row, cell.col),
                  };
                }}
                className={`aspect-[16/9] w-auto max-w-full touch-none rounded-lg ${
                  device.isMobileUI ? 'max-h-[calc(100dvh-175px)]' : 'max-h-[calc(100vh-225px)]'
                }`}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
