import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Infinity as InfinityIcon,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shovel,
  Skull,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../game/i18n';
import { PLANT_ORDER, PLANTS_DB } from '../game/plantsData';
import { drawAnyPlantSprite, drawAnyZombieSprite } from '../game/renderCache';
import {
  HoverInfo,
  ManualAimMode,
  renderGameScene,
} from '../game/renderer';
import { AppSettings, DEFAULT_SETTINGS, getQualityDpr } from '../game/settings';
import { useDeviceMode } from '../game/useDeviceMode';
import {
  CANVAS_H,
  CANVAS_W,
  CanvasViewport,
  ROWS,
  activateMechaPeaClone,
  applyCottonShield,
  applyGlacierFrostTiles,
  canPlantAt,
  cancelPendingMetalSwap,
  clearAllBattleTimersAndEntities,
  computeCanvasViewport,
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
import {
  getWorkshopPlantsList,
  getWorkshopZombiesList,
  resolveEnemyDef,
  resolvePlantDef,
  subscribeWorkshopUpdates,
} from '../game/workshopData';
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
  const [workshopRev, setWorkshopRev] = useState(0);
  useEffect(() => subscribeWorkshopUpdates(() => setWorkshopRev((v) => v + 1)), []);
  const workshopPlants = useMemo(() => getWorkshopPlantsList(), [workshopRev]);
  const workshopZombies = useMemo(() => getWorkshopZombiesList(), [workshopRev]);

  // Tab A (Plants)
  const [plantGroup, setPlantGroup] = useState<'all' | 'workshop' | PlantGroup>('all');
  const [plantQuery, setPlantQuery] = useState('');
  const [inspectedPlant, setInspectedPlant] = useState<PlantId>('brawny_pea');
  const [plantAnim, setPlantAnim] = useState<PlantAnimState>('idle');
  const [celeryEmergedPreview, setCeleryEmergedPreview] = useState<boolean>(true);
  const plantStageRef = useRef<HTMLCanvasElement | null>(null);

  // Tab B (Enemies)
  const [enemyFilter, setEnemyFilter] = useState<'all' | 'workshop' | 'base_special' | 'world_special' | 'gargantuars' | 'zombots'>('all');
  const [enemyQuery, setEnemyQuery] = useState('');
  const [inspectedEnemy, setInspectedEnemy] = useState<EnemyId>('boxer_zombie');
  const [enemyAnim, setEnemyAnim] = useState<ZombieAnimState>('walk');
  const enemyStageRef = useRef<HTMLCanvasElement | null>(null);

  // Tab C (Sandbox 5x9 - 100% Isolated from Campaign Save)
  const [sandboxWorldId, setSandboxWorldId] = useState<string>('ancient_egypt');
  const [sandboxPlant, setSandboxPlant] = useState<PlantId>('brawny_pea');
  const [sandboxEnemy, setSandboxEnemy] = useState<EnemyId>('boxer_zombie');
  const [sandboxPlantSearch, setSandboxPlantSearch] = useState('');
  const [sandboxEnemySearch, setSandboxEnemySearch] = useState('');
  const [sandboxPlantGroup, setSandboxPlantGroup] = useState<'all' | 'workshop' | PlantGroup>('all');
  const [sandboxEnemyFilter, setSandboxEnemyFilter] = useState<'all' | 'workshop' | 'base_special' | 'world_special' | 'gargantuars' | 'zombots'>('all');
  const [sandboxPickerOpen, setSandboxPickerOpen] = useState<boolean>(false);
  const [sandboxPickerKind, setSandboxPickerKind] = useState<'plants' | 'enemies'>('plants');
  const [mobileSandboxModalOpen, setMobileSandboxModalOpen] = useState<boolean>(false);
  const [mobileSandboxTab, setMobileSandboxTab] = useState<'plants' | 'zombies' | 'controls'>('plants');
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
  const sandboxDirtyRef = useRef<boolean>(true);
  const fpsRef = useRef<number>(60);
  const viewportRef = useRef<CanvasViewport>({
    viewW: CANVAS_W,
    viewH: CANVAS_H,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  });

  const [sandboxImitaterTarget, setSandboxImitaterTarget] = useState<PlantId>('peashooter');
  const [aimingArtillery, setAimingArtillery] = useState<{
    row: number;
    col: number;
    kind: ManualAimMode;
  } | null>(null);

  const sandboxPlantsList = useMemo(() => {
    const q = normalizeSearchText(sandboxPlantSearch);
    const workshopIds = workshopPlants.map((p) => p.id as PlantId);
    const pool =
      sandboxPlantGroup === 'workshop'
        ? workshopIds
        : sandboxPlantGroup === 'all'
        ? [...PLANT_ORDER, ...workshopIds]
        : PLANT_ORDER.filter((id) => PLANTS_DB[id].group === sandboxPlantGroup);
    if (!q) return pool;
    return pool.filter((id) => {
      const def = resolvePlantDef(id);
      return normalizeSearchText(def.name).includes(q) || normalizeSearchText(def.role).includes(q);
    });
  }, [sandboxPlantSearch, sandboxPlantGroup, workshopPlants]);

  const sandboxEnemiesPool = useMemo((): EnemyId[] => {
    const wsIds = workshopZombies.map((z) => z.id as EnemyId);
    if (sandboxEnemyFilter === 'workshop') return wsIds;
    if (sandboxEnemyFilter === 'base_special') return ORIGINAL_BASE_SPECIAL_ORDER;
    if (sandboxEnemyFilter === 'world_special') return WORLD_SPECIAL_ORDER;
    if (sandboxEnemyFilter === 'gargantuars') return WORLD_GARGANTUAR_ORDER;
    if (sandboxEnemyFilter === 'zombots') return WORLD_ZOMBOT_ORDER;
    return [...SELECTABLE_ENEMY_ORDER, ...wsIds];
  }, [sandboxEnemyFilter, workshopZombies]);

  const sandboxEnemiesList = useMemo(() => {
    const q = normalizeSearchText(sandboxEnemySearch);
    if (!q) return sandboxEnemiesPool;
    return sandboxEnemiesPool.filter((id) => {
      const def = resolveEnemyDef(id);
      return (
        normalizeSearchText(def.name).includes(q) ||
        normalizeSearchText(def.specialSummary ?? def.description ?? '').includes(q)
      );
    });
  }, [sandboxEnemySearch, sandboxEnemiesPool]);

  const syncSandboxStatsNow = () => {
    const sim = simRef.current;
    let aliveCount = 0;
    for (let zi = 0; zi < sim.zombies.length; zi++) {
      if (!sim.zombies[zi].isDead) aliveCount++;
    }
    setSandboxStats({ sun: sim.sun, zombies: aliveCount, killed: sim.zombiesKilled });
  };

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
    if (
      inspectedPlant.startsWith('ws_plant_') &&
      !workshopPlants.some((p) => p.id === inspectedPlant)
    ) {
      setInspectedPlant('brawny_pea');
    }
  }, [workshopPlants, inspectedPlant]);

  useEffect(() => {
    if (
      inspectedEnemy.startsWith('ws_zombie_') &&
      !workshopZombies.some((z) => z.id === inspectedEnemy)
    ) {
      setInspectedEnemy('boxer_zombie');
    }
  }, [workshopZombies, inspectedEnemy]);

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
        sandboxDirtyRef.current = true;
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

        drawAnyPlantSprite(ctx, inspectedPlant, 140, 130, 1.9, {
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
        const def = resolveEnemyDef(inspectedEnemy);
        const world = def.worldId ? WORLDS_BY_ID[def.worldId] : undefined;
        ctx.fillStyle = world ? world.palette[2] : '#1c1917';
        ctx.fillRect(0, 0, 280, 220);
        ctx.fillStyle = world ? world.palette[1] : '#3f6212';
        ctx.fillRect(0, 150, 280, 70);
        drawAnyZombieSprite(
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

  // Sandbox 5x9 Simulation Loop (with immediate dirty redraw even while paused & responsive full-bleed viewport)
  useEffect(() => {
    if (tab !== 'sandbox') return;
    const canvas = sandboxCanvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let lastTs = performance.now();
    let statsAccum = 0;
    const dpr = getQualityDpr(settings.quality);

    const syncCanvasBackingSize = () => {
      const vp = computeCanvasViewport(
        canvas.clientWidth || window.innerWidth || CANVAS_W,
        canvas.clientHeight || window.innerHeight || CANVAS_H,
        device.isMobileUI ? 16 : 0,
      );
      viewportRef.current = vp;
      const targetW = Math.max(1, Math.round(vp.viewW * dpr));
      const targetH = Math.max(1, Math.round(vp.viewH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        sandboxDirtyRef.current = true;
      }
      return vp;
    };

    syncCanvasBackingSize();
    sandboxDirtyRef.current = true;

    const onResize = () => {
      sandboxDirtyRef.current = true;
    };
    window.addEventListener('resize', onResize);

    const loop = (now: number) => {
      const rawFrameDt = (now - lastTs) / 1000;
      const rawDt = Math.min(0.1, rawFrameDt);
      lastTs = now;
      if (rawFrameDt > 0.0005 && rawFrameDt < 0.25) {
        fpsRef.current = fpsRef.current * 0.88 + (1 / rawFrameDt) * 0.12;
      }
      const sim = simRef.current;
      const vp = syncCanvasBackingSize();

      if (sandboxPaused && !sandboxDirtyRef.current) {
        raf = requestAnimationFrame(loop);
        return;
      }

      if (!sandboxPaused) {
        sim.simulationSpeed = sandboxSpeed;
        stepSimulation(sim, rawDt);
      }
      sandboxDirtyRef.current = false;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderGameScene(
          ctx,
          sim,
          hoverRef.current,
          {
            screenShake: settings.screenShake,
            showHealthAndDamage: settings.showHealthAndDamage,
            quality: settings.quality,
            debugMode: settings.debugMode,
            fps: fpsRef.current,
          },
          vp,
        );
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
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [tab, sandboxPaused, sandboxSpeed, settings.quality, settings.screenShake, settings.showHealthAndDamage, settings.debugMode, device.isMobileUI]);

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
    sandboxDirtyRef.current = true;
    syncSandboxStatsNow();
  };

  const toggleInfiniteSun = () => {
    const next = !infiniteSun;
    setInfiniteSun(next);
    simRef.current.infiniteSun = next;
    simRef.current.sun = next ? 9999 : 500;
    sandboxDirtyRef.current = true;
    syncSandboxStatsNow();
  };

  const spawnSandboxWave = (count: number) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i++) {
      const row = sandboxRow === 'random' ? Math.floor(Math.random() * ROWS) : sandboxRow;
      spawnZombie(sim, sandboxEnemy, row, CANVAS_W - 24 - (i % 3) * 28);
    }
    sandboxDirtyRef.current = true;
    syncSandboxStatsNow();
  };

  const handleSandboxClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) return;
    const canvas = sandboxCanvasRef.current;
    if (!canvas) return;
    const sim = simRef.current;
    const pos = getLogicalMousePos(e.clientX, e.clientY, canvas.getBoundingClientRect(), viewportRef.current);
    const cell = pixelToGrid(pos.x, pos.y);
    if (!cell) return;

    const markUpdated = () => {
      sandboxDirtyRef.current = true;
      syncSandboxStatsNow();
    };

    if (aimingArtillery) {
      if (aimingArtillery.kind === 'metal_lettuce') {
        executeMetalLettuceSwap(sim, cell.row, cell.col);
        setAimingArtillery(null);
        markUpdated();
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
      markUpdated();
      return;
    }

    if (sandboxTool === 'zombie') {
      const spawnPt = gridToPixel(cell.row, cell.col);
      spawnZombie(sim, sandboxEnemy, cell.row, spawnPt.x);
      spawnParticles(sim, spawnPt.x, spawnPt.y, '#94a3b8', 8, 65);
      markUpdated();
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
          `${resolveEnemyDef(z.id).name} · HP ${Math.round(z.hp)}/${z.maxHp} · Armadura ${Math.round(z.armorHp)} · Escudo ${Math.round(z.shieldHp)}`,
        );
      } else if (p) {
        setInspectedCellInfo(
          `${resolvePlantDef(p.id).name} · HP ${Math.round(p.hp)}/${p.maxHp} · (${cell.row + 1},${cell.col + 1})`,
        );
      } else {
        setInspectedCellInfo(`Casilla vacía (${cell.row + 1}, ${cell.col + 1})`);
      }
      return;
    }

    if (sandboxTool === 'shovel') {
      shovelAt(sim, cell.row, cell.col);
      markUpdated();
      return;
    }

    if (sandboxTool === 'pf') {
      sim.plantFood = 3;
      triggerPlantFood(sim, cell.row, cell.col);
      markUpdated();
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
        markUpdated();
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
      markUpdated();
      return;
    }
    if (
      existing?.id === 'mecha_pea' &&
      (existing.cobCooldown ?? 0) <= 0 &&
      (sim.infiniteSun || sim.sun >= 50)
    ) {
      setAimingArtillery({ row: cell.row, col: cell.col, kind: 'mecha_pea' });
      markUpdated();
      return;
    }
    if (existing?.id === 'holly_barrier' && existing.charges > 0) {
      setAimingArtillery({ row: cell.row, col: cell.col, kind: 'holly_barrier' });
      markUpdated();
      return;
    }
    if (existing && resolvePlantDef(existing.id)?.clickableAbility) {
      if (triggerPlantClickAbility(sim, cell.row, cell.col)) {
        markUpdated();
        return;
      }
    }

    if (canPlantAt(sim, sandboxPlant, cell.row, cell.col)) {
      const def = resolvePlantDef(sandboxPlant);
      const cost = getPlantCost(sim, sandboxPlant);
      if (!sim.infiniteSun) {
        if (sim.sun < cost) return;
        sim.sun -= cost;
      }
      if (sandboxPlant === 'tile_turnip') {
        sim.grid[cell.row][cell.col].hasPowerTile = true;
        sim.tileTurnipsUsed += 1;
        markUpdated();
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
      markUpdated();
    }
  };

  const normalizedPlantQuery = normalizeSearchText(plantQuery);
  const allTabPlantsPool: PlantId[] =
    plantGroup === 'workshop'
      ? workshopPlants.map((p) => p.id as PlantId)
      : plantGroup === 'all'
      ? [...PLANT_ORDER, ...workshopPlants.map((p) => p.id as PlantId)]
      : PLANT_ORDER.filter((id) => PLANTS_DB[id].group === plantGroup);
  const filteredPlants = allTabPlantsPool.filter((id) => {
    const def = resolvePlantDef(id);
    if (normalizedPlantQuery && !normalizeSearchText(def.name).includes(normalizedPlantQuery)) return false;
    return true;
  });

  const enemyPool: EnemyId[] =
    enemyFilter === 'workshop'
      ? workshopZombies.map((z) => z.id as EnemyId)
      : enemyFilter === 'base_special'
      ? ORIGINAL_BASE_SPECIAL_ORDER
      : enemyFilter === 'world_special'
      ? WORLD_SPECIAL_ORDER
      : enemyFilter === 'gargantuars'
      ? WORLD_GARGANTUAR_ORDER
      : enemyFilter === 'zombots'
      ? WORLD_ZOMBOT_ORDER
      : [...SELECTABLE_ENEMY_ORDER, ...workshopZombies.map((z) => z.id as EnemyId)];
  const normalizedEnemyQuery = normalizeSearchText(enemyQuery);
  const filteredEnemies = enemyPool.filter((id) => {
    const def = resolveEnemyDef(id);
    if (normalizedEnemyQuery && !normalizeSearchText(def.name).includes(normalizedEnemyQuery)) return false;
    return true;
  });

  const isMobileSandbox = device.isMobileUI && tab === 'sandbox';

  return (
    <div
      className={`min-h-[100dvh] bg-stone-950 text-stone-100 flex flex-col ${
        tab === 'sandbox' ? 'h-[100dvh] overflow-hidden' : ''
      } ${isMobileSandbox ? '' : device.isMobileUI ? 'safe-px safe-py' : 'px-4 py-3'}`}
    >
      <div
        className={`mx-auto w-full ${
          isMobileSandbox
            ? 'relative h-[100dvh] w-[100vw] max-w-none flex-1 min-h-0'
            : `max-w-7xl ${tab === 'sandbox' ? 'flex flex-1 min-h-0 flex-col' : ''}`
        }`}
      >
        {/* Header (hidden on mobile Sandbox to keep the 5x9 board 100% clear) */}
        {!isMobileSandbox && (
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onBack}
                className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs sm:text-sm font-medium text-stone-200 hover:bg-stone-800 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                {t('home')}
              </button>
              <div>
                <h1 className="text-base sm:text-2xl font-bold font-display text-amber-300 leading-tight">
                  {t('zombBoxTitle')}
                </h1>
                {!device.isMobileUI && (
                  <p className="text-xs text-stone-400">
                    PVZ V2026 VERSIÓN 1.0 · {PLANT_ORDER.length} {t('plantsLabel')} · {SELECTABLE_ENEMY_ORDER.length} {t('enemiesLabel')} · Sandbox 5×9 (∞)
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 sm:gap-2">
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
                  className={`min-h-[38px] rounded-lg px-3 sm:px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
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
        )}

        {/* PESTAÑA A — PLANTAS */}
        {tab === 'plants' && (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', `Todas (${PLANT_ORDER.length + workshopPlants.length})`],
                      ['workshop', `Mis Creaciones (${workshopPlants.length})`],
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
                      className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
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
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-500" />
                  <input
                    type="search"
                    value={plantQuery}
                    onChange={(e) => setPlantQuery(e.target.value)}
                    placeholder="Buscar planta..."
                    className="min-h-[36px] rounded-lg border border-stone-700 bg-stone-900 py-1.5 pl-8 pr-3 text-xs text-white"
                  />
                </div>
              </div>

              <div
                className={`grid grid-cols-2 gap-2 sm:grid-cols-4 overflow-y-auto overscroll-contain touch-pan-y pr-1 ${
                  device.isMobileUI ? 'max-h-[48dvh]' : 'max-h-[560px]'
                }`}
              >
                {filteredPlants.map((id) => {
                  const def = resolvePlantDef(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInspectedPlant(id)}
                      className={`flex min-h-[48px] items-center gap-2 rounded-xl border p-2 text-left cursor-pointer ${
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

            <aside className="rounded-2xl border border-stone-800 bg-stone-900 p-4 space-y-3">
              <canvas
                ref={plantStageRef}
                className="w-full rounded-xl border border-stone-800"
                style={{ height: device.isMobileUI ? 160 : 220 }}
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
                    className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer ${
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
                <h2 className="text-lg font-bold text-white">{resolvePlantDef(inspectedPlant).name}</h2>
                <p className="text-xs text-emerald-300">{resolvePlantDef(inspectedPlant).specialSummary}</p>
                <p className="mt-2 text-xs text-stone-300">{resolvePlantDef(inspectedPlant).description}</p>
                <p className="mt-2 text-xs text-amber-300">
                  <strong>Nutriente:</strong> {resolvePlantDef(inspectedPlant).plantFoodEffect}
                </p>
              </div>
            </aside>
          </div>
        )}

        {/* PESTAÑA B — ENEMIGOS */}
        {tab === 'enemies' && (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', `Todos (${SELECTABLE_ENEMY_ORDER.length + workshopZombies.length})`],
                      ['workshop', `Mis Creaciones (${workshopZombies.length})`],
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
                      className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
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
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-500" />
                  <input
                    type="search"
                    value={enemyQuery}
                    onChange={(e) => setEnemyQuery(e.target.value)}
                    placeholder="Buscar enemigo..."
                    className="min-h-[36px] rounded-lg border border-stone-700 bg-stone-900 py-1.5 pl-8 pr-3 text-xs text-white"
                  />
                </div>
              </div>

              <div
                className={`grid grid-cols-2 gap-2 sm:grid-cols-4 overflow-y-auto overscroll-contain touch-pan-y pr-1 ${
                  device.isMobileUI ? 'max-h-[48dvh]' : 'max-h-[560px]'
                }`}
              >
                {filteredEnemies.map((id) => {
                  const def = resolveEnemyDef(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInspectedEnemy(id)}
                      className={`flex min-h-[48px] items-center gap-2 rounded-xl border p-2 text-left cursor-pointer ${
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

            <aside className="rounded-2xl border border-stone-800 bg-stone-900 p-4 space-y-3">
              <canvas
                ref={enemyStageRef}
                className="w-full rounded-xl border border-stone-800"
                style={{ height: device.isMobileUI ? 160 : 220 }}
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
                    className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      enemyAnim === st ? 'bg-rose-600 text-white' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">{resolveEnemyDef(inspectedEnemy).name}</h2>
                <p className="text-xs text-rose-300">{resolveEnemyDef(inspectedEnemy).specialSummary}</p>
                <p className="mt-2 text-xs text-stone-300">{resolveEnemyDef(inspectedEnemy).description}</p>
                {resolveEnemyDef(inspectedEnemy).weaponTheme && (
                  <p className="mt-2 text-xs text-amber-300">
                    <strong>Arma / Equipo:</strong> {resolveEnemyDef(inspectedEnemy).weaponTheme}
                  </p>
                )}
              </div>
            </aside>
          </div>
        )}

        {/* PESTAÑA C — SANDBOX 5×9 (Móvil Minimalista + Escritorio Completo) */}
        {tab === 'sandbox' && (
          <div className={isMobileSandbox ? 'relative h-[100dvh] w-[100vw] overflow-hidden' : 'relative mt-2 flex flex-1 min-h-0 flex-col gap-1.5'}>
            {/* Desktop Full Toolbar (hidden on mobile) */}
            {!isMobileSandbox && (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 rounded-xl border border-stone-800 bg-stone-900/95 p-1.5 sm:p-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="zombbox-open-plant-drawer"
                    onClick={() => {
                      setSandboxPickerKind('plants');
                      setSandboxPickerOpen((open) => (sandboxPickerKind === 'plants' ? !open : true));
                    }}
                    className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-bold cursor-pointer ${
                      sandboxTool === 'plant'
                        ? 'border-emerald-400 bg-emerald-950/80 text-emerald-100'
                        : 'border-stone-700 bg-stone-950 text-stone-200'
                    }`}
                  >
                    <PlantThumb plantId={sandboxPlant} size={24} />
                    <span className="max-w-[130px] truncate">{resolvePlantDef(sandboxPlant).name}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  </button>

                  <button
                    type="button"
                    data-testid="zombbox-open-zombie-drawer"
                    onClick={() => {
                      setSandboxPickerKind('enemies');
                      setSandboxPickerOpen((open) => (sandboxPickerKind === 'enemies' ? !open : true));
                    }}
                    className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-bold cursor-pointer ${
                      sandboxTool === 'zombie'
                        ? 'border-rose-400 bg-rose-950/80 text-rose-100'
                        : 'border-stone-700 bg-stone-950 text-stone-200'
                    }`}
                  >
                    <ZombieThumb enemyId={sandboxEnemy} size={24} />
                    <span className="max-w-[130px] truncate">{resolveEnemyDef(sandboxEnemy).name}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  </button>

                  <button
                    type="button"
                    data-testid="zombbox-toggle-picker-btn"
                    onClick={() => setSandboxPickerOpen((v) => !v)}
                    className="flex min-h-[38px] items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-950/70 px-2.5 py-1 text-xs font-bold text-amber-200 hover:bg-amber-900/70 cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Catálogo</span>
                    {sandboxPickerOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>

                  <select
                    aria-label="Selector de mundo sandbox"
                    value={sandboxWorldId}
                    onChange={(e) => switchSandboxWorld(e.target.value)}
                    className="min-h-[38px] max-w-[200px] rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-white"
                  >
                    {WORLDS_DB.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.index}. {w.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={toggleInfiniteSun}
                    className={`flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      infiniteSun
                        ? 'border-amber-400 bg-amber-500 text-stone-950'
                        : 'border-stone-700 bg-stone-800 text-stone-200'
                    }`}
                  >
                    <InfinityIcon className="h-3.5 w-3.5" />
                    <span>{infiniteSun ? '∞' : sandboxStats.sun}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSandboxPaused((p) => !p);
                      sandboxDirtyRef.current = true;
                    }}
                    className={`flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      sandboxPaused
                        ? 'border-amber-400 bg-amber-600 text-white'
                        : 'border-stone-700 bg-stone-800 text-stone-200'
                    }`}
                  >
                    {sandboxPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    <span className="hidden md:inline">{sandboxPaused ? 'Reanudar' : 'Pausar'}</span>
                  </button>

                  <div className="flex items-center rounded-lg border border-stone-700 bg-stone-950 p-0.5">
                    {[0.5, 1, 2].map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSandboxSpeed(sp)}
                        className={`min-h-[32px] rounded px-2 py-0.5 text-xs font-bold font-mono-nums cursor-pointer ${
                          sandboxSpeed === sp ? 'bg-emerald-600 text-white' : 'text-stone-400'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      ['plant', 'Plantar', Sparkles],
                      ['zombie', 'Zombi', Skull],
                      ['pf', t('nutrient'), Sparkles],
                      ['shovel', t('shovel'), Shovel],
                      ['inspect', 'Info', Search],
                    ] as const
                  ).map(([toolKey, label, IconComp]) => (
                    <button
                      key={toolKey}
                      type="button"
                      data-testid={`zombbox-tool-${toolKey}`}
                      onClick={() => {
                        setSandboxTool(toolKey);
                        sandboxDirtyRef.current = true;
                      }}
                      className={`flex min-h-[38px] items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold cursor-pointer ${
                        sandboxTool === toolKey
                          ? toolKey === 'zombie'
                            ? 'border-rose-400 bg-rose-600 text-white'
                            : 'border-emerald-400 bg-emerald-600 text-white'
                          : 'border-stone-700 bg-stone-800 text-stone-300'
                      }`}
                    >
                      <IconComp className="h-3.5 w-3.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  ))}

                  <div className="flex items-center gap-1 pl-1">
                    {[1, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => spawnSandboxWave(n)}
                        className="min-h-[38px] rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                      >
                        +{n}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    aria-label="Limpiar Zombis"
                    onClick={() => {
                      simRef.current.zombies = [];
                      sandboxDirtyRef.current = true;
                      syncSandboxStatsNow();
                    }}
                    className="flex min-h-[38px] items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1 text-xs text-rose-300 hover:bg-stone-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden lg:inline">Limpiar Zombis</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Resetear Sandbox"
                    onClick={() => switchSandboxWorld(sandboxWorldId)}
                    className="flex min-h-[38px] items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1 text-xs text-stone-200 hover:bg-stone-700 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden lg:inline">Resetear</span>
                  </button>
                </div>
              </div>
            )}

            {/* Desktop Inline Quick Pickers */}
            {!isMobileSandbox && !sandboxPickerOpen && (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-800 bg-stone-900 px-2.5 py-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 rounded-lg border border-stone-800 bg-stone-950/70 px-2 py-1">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-stone-500" />
                      <input
                        type="search"
                        data-testid="zombbox-plant-search"
                        aria-label="Buscar planta en sandbox"
                        value={sandboxPlantSearch}
                        onChange={(e) => setSandboxPlantSearch(e.target.value)}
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
                      className="max-w-[195px] rounded-md border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-white"
                    >
                      {sandboxPlantsList.length === 0 ? (
                        <option value={sandboxPlant}>Sin coincidencias</option>
                      ) : (
                        sandboxPlantsList.map((id) => {
                          const pDef = resolvePlantDef(id);
                          return (
                            <option key={id} value={id}>
                              {pDef.name} ({pDef.cost} ☀)
                            </option>
                          );
                        })
                      )}
                    </select>
                  </div>

                  {sandboxPlant === 'imitater' && (
                    <select
                      aria-label="Selector clon imitadora"
                      value={sandboxImitaterTarget}
                      onChange={(e) => setSandboxImitaterTarget(e.target.value as PlantId)}
                      className="rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-white"
                    >
                      {PLANT_ORDER.filter((id) => id !== 'imitater').map((id) => (
                        <option key={id} value={id}>
                          Clonar: {PLANTS_DB[id].name}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="flex items-center gap-1.5 rounded-lg border border-stone-800 bg-stone-950/70 px-2 py-1">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-stone-500" />
                      <input
                        type="search"
                        data-testid="zombbox-zombie-search"
                        aria-label="Buscar zombi en sandbox"
                        value={sandboxEnemySearch}
                        onChange={(e) => setSandboxEnemySearch(e.target.value)}
                        placeholder="Buscar zombi..."
                        className="w-32 rounded-md border border-stone-700 bg-stone-900 py-1 pl-7 pr-2 text-xs text-white placeholder:text-stone-500 focus:border-rose-400 focus:outline-none"
                      />
                    </div>
                    <select
                      aria-label="Selector de enemigo sandbox"
                      data-testid="zombbox-zombie-select"
                      value={sandboxEnemy}
                      onChange={(e) => setSandboxEnemy(e.target.value as EnemyId)}
                      className="max-w-[195px] rounded-md border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-white"
                    >
                      {sandboxEnemiesList.length === 0 ? (
                        <option value={sandboxEnemy}>Sin coincidencias</option>
                      ) : (
                        sandboxEnemiesList.map((id) => (
                          <option key={id} value={id}>
                            {resolveEnemyDef(id).name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <select
                    aria-label="Selector de fila sandbox"
                    value={sandboxRow}
                    onChange={(e) => setSandboxRow(e.target.value === 'random' ? 'random' : Number(e.target.value))}
                    className="rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-white"
                  >
                    {[0, 1, 2, 3, 4].map((r) => (
                      <option key={r} value={r}>
                        Fila {r + 1}
                      </option>
                    ))}
                    <option value="random">Aleatoria</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-stone-400 font-mono-nums">
                  {[3, 10].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => spawnSandboxWave(n)}
                      className="rounded-lg bg-rose-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-600 cursor-pointer"
                    >
                      +{n}
                    </button>
                  ))}
                  <span className="ml-1">
                    Activos: {sandboxStats.zombies} · Bajas: {sandboxStats.killed}
                  </span>
                </div>
              </div>
            )}

            {/* Desktop Visual Catalog Drawer */}
            {!isMobileSandbox && sandboxPickerOpen && (
              <div
                data-testid="zombbox-picker-drawer"
                className="flex max-h-[54dvh] shrink-0 flex-col overflow-hidden rounded-xl border border-amber-500/50 bg-stone-900 shadow-2xl"
              >
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-stone-800 bg-stone-950/90 px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSandboxPickerKind('plants')}
                      className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                        sandboxPickerKind === 'plants'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-800 text-stone-300'
                      }`}
                    >
                      Plantas ({PLANT_ORDER.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSandboxPickerKind('enemies')}
                      className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                        sandboxPickerKind === 'enemies'
                          ? 'bg-rose-600 text-white'
                          : 'bg-stone-800 text-stone-300'
                      }`}
                    >
                      Enemigos ({SELECTABLE_ENEMY_ORDER.length})
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-500" />
                      <input
                        type="search"
                        data-testid={
                          sandboxPickerKind === 'plants' ? 'zombbox-plant-search' : 'zombbox-zombie-search'
                        }
                        value={sandboxPickerKind === 'plants' ? sandboxPlantSearch : sandboxEnemySearch}
                        onChange={(e) =>
                          sandboxPickerKind === 'plants'
                            ? setSandboxPlantSearch(e.target.value)
                            : setSandboxEnemySearch(e.target.value)
                        }
                        placeholder={sandboxPickerKind === 'plants' ? 'Buscar planta...' : 'Buscar zombi...'}
                        className="min-h-[36px] w-40 sm:w-52 rounded-lg border border-stone-700 bg-stone-900 py-1 pl-8 pr-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    {sandboxPickerKind === 'enemies' && (
                      <select
                        aria-label="Selector de fila sandbox"
                        value={sandboxRow}
                        onChange={(e) =>
                          setSandboxRow(e.target.value === 'random' ? 'random' : Number(e.target.value))
                        }
                        className="min-h-[36px] rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-white"
                      >
                        {[0, 1, 2, 3, 4].map((r) => (
                          <option key={r} value={r}>
                            Fila {r + 1}
                          </option>
                        ))}
                        <option value="random">Aleatoria</option>
                      </select>
                    )}

                    <button
                      type="button"
                      onClick={() => setSandboxPickerOpen(false)}
                      className="min-h-[36px] rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
                    >
                      Minimizar
                    </button>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-stone-800/80 px-3 py-1.5 touch-pan-x">
                  {sandboxPickerKind === 'plants'
                    ? (
                        [
                          ['all', `Todas (${PLANT_ORDER.length + workshopPlants.length})`],
                          ['workshop', `Mis Creaciones (${workshopPlants.length})`],
                          ['base', 'Base'],
                          ['botanical', 'Botánicas'],
                          ['tactical', 'Tácticas'],
                          ['final', 'Finales'],
                          ['expansion', 'Expansión'],
                          ['shop', 'Tienda / Autor'],
                        ] as const
                      ).map(([g, lbl]) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setSandboxPlantGroup(g)}
                          className={`shrink-0 min-h-[32px] rounded-lg border px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                            sandboxPlantGroup === g
                              ? 'border-emerald-400 bg-emerald-950 text-emerald-200'
                              : 'border-stone-800 bg-stone-950 text-stone-400'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))
                    : (
                        [
                          ['all', `Todos (${SELECTABLE_ENEMY_ORDER.length + workshopZombies.length})`],
                          ['workshop', `Mis Creaciones (${workshopZombies.length})`],
                          ['base_special', 'Base y Esp.'],
                          ['world_special', 'Esp. Mundo'],
                          ['gargantuars', 'Zombisteins'],
                          ['zombots', 'Zombots'],
                        ] as const
                      ).map(([f, lbl]) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setSandboxEnemyFilter(f)}
                          className={`shrink-0 min-h-[32px] rounded-lg border px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                            sandboxEnemyFilter === f
                              ? 'border-rose-400 bg-rose-950 text-rose-200'
                              : 'border-stone-800 bg-stone-950 text-stone-400'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-2.5">
                  {sandboxPickerKind === 'plants' ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                      {sandboxPlantsList.map((id) => {
                        const def = resolvePlantDef(id);
                        const active = sandboxPlant === id && sandboxTool === 'plant';
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setSandboxPlant(id);
                              setSandboxTool('plant');
                            }}
                            className={`flex min-h-[48px] items-center gap-2 rounded-xl border p-1.5 text-left active:scale-[0.98] cursor-pointer ${
                              active
                                ? 'border-emerald-400 bg-emerald-950/75'
                                : 'border-stone-800 bg-stone-950/70 hover:bg-stone-800'
                            }`}
                          >
                            <PlantThumb plantId={id} size={34} />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[11px] font-bold text-white">{def.name}</div>
                              <div className="text-[10px] text-amber-300 font-mono-nums">{def.cost} ☀</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                      {sandboxEnemiesList.map((id) => {
                        const def = resolveEnemyDef(id);
                        const active = sandboxEnemy === id && sandboxTool === 'zombie';
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setSandboxEnemy(id);
                              setSandboxTool('zombie');
                            }}
                            className={`flex min-h-[48px] items-center gap-2 rounded-xl border p-1.5 text-left active:scale-[0.98] cursor-pointer ${
                              active
                                ? 'border-rose-400 bg-rose-950/75'
                                : 'border-stone-800 bg-stone-950/70 hover:bg-stone-800'
                            }`}
                          >
                            <ZombieThumb enemyId={id} size={34} />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[11px] font-bold text-white">{def.name}</div>
                              <div className="text-[10px] text-rose-300 font-mono-nums">
                                {def.hp + def.armorHp + (def.shieldHp ?? 0)} HP
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Desktop Status / Inspect / Artillery Banner */}
            {!isMobileSandbox && (inspectedCellInfo || aimingArtillery || sandboxTool === 'zombie') && (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-800 bg-stone-900/90 px-3 py-1 text-[11px] sm:text-xs">
                {aimingArtillery ? (
                  <>
                    <span className="text-rose-100">
                      {aimingArtillery.kind === 'metal_lettuce'
                        ? 'Lechuga Metálica: toca otra casilla aliada para intercambiar posiciones.'
                        : aimingArtillery.kind === 'mecha_pea'
                        ? 'Mecha-Guisante (50 ☀): toca un zombi enemigo en el tablero para desplegar una copia.'
                        : `Modo mira (${resolvePlantDef(aimingArtillery.kind).name}): toca una casilla objetivo en el tablero.`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (aimingArtillery.kind === 'metal_lettuce') {
                          cancelPendingMetalSwap(simRef.current);
                        }
                        setAimingArtillery(null);
                      }}
                      className="rounded border border-rose-400/50 bg-rose-900/70 px-2.5 py-0.5 text-[11px] font-bold text-white"
                    >
                      Cancelar
                    </button>
                  </>
                ) : inspectedCellInfo ? (
                  <span className="text-sky-200">
                    <strong>Inspector:</strong> {inspectedCellInfo}
                  </span>
                ) : (
                  <span className="text-rose-200">
                    Modo <strong>Colocar Zombi</strong>: toca cualquier casilla del jardín para situar{' '}
                    <strong>{resolveEnemyDef(sandboxEnemy).name}</strong> · Activos: {sandboxStats.zombies} · Bajas:{' '}
                    {sandboxStats.killed}
                  </span>
                )}
              </div>
            )}

            {/* Fullscreen 5x9 Garden Stage (zero black bars) */}
            <div className={isMobileSandbox ? 'h-full w-full' : 'flex flex-1 min-h-0 items-center justify-center rounded-xl border border-stone-800 bg-stone-950 overflow-hidden'}>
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
                  if (e.pointerType !== 'mouse') return;
                  const c = sandboxCanvasRef.current;
                  if (!c) return;
                  const pos = getLogicalMousePos(e.clientX, e.clientY, c.getBoundingClientRect(), viewportRef.current);
                  const cell = pixelToGrid(pos.x, pos.y);
                  if (!cell) {
                    hoverRef.current = null;
                    sandboxDirtyRef.current = true;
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
                    canPlace:
                      sandboxTool === 'plant' &&
                      !aimingArtillery &&
                      canPlantAt(simRef.current, sandboxPlant, cell.row, cell.col),
                  };
                  sandboxDirtyRef.current = true;
                }}
                onPointerUp={(e) => {
                  if (e.pointerType !== 'mouse') {
                    hoverRef.current = null;
                    sandboxDirtyRef.current = true;
                  }
                }}
                onPointerCancel={() => {
                  hoverRef.current = null;
                  sandboxDirtyRef.current = true;
                }}
                onPointerLeave={() => {
                  hoverRef.current = null;
                  sandboxDirtyRef.current = true;
                }}
                className="block h-full w-full touch-none"
              />
            </div>

            {/* MOBILE SANDBOX: Single Clean Floating Button in Top Corner */}
            {isMobileSandbox && (
              <>
                <div
                  className="fixed z-30 flex items-center gap-2"
                  style={{
                    top: 'max(0.4rem, env(safe-area-inset-top))',
                    left: 'max(0.5rem, env(safe-area-inset-left))',
                  }}
                >
                  <button
                    type="button"
                    data-testid="zombbox-mobile-menu-btn"
                    onClick={() => setMobileSandboxModalOpen(true)}
                    className="flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-400/75 bg-stone-950/92 px-3.5 py-1.5 text-xs font-bold text-amber-200 shadow-xl backdrop-blur-md cursor-pointer"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-amber-300" />
                    <span>OPCIONES / PLANTAS</span>
                  </button>

                  {aimingArtillery && (
                    <button
                      type="button"
                      onClick={() => {
                        if (aimingArtillery.kind === 'metal_lettuce') {
                          cancelPendingMetalSwap(simRef.current);
                        }
                        setAimingArtillery(null);
                      }}
                      className="flex min-h-[40px] items-center gap-1 rounded-xl border border-rose-400 bg-rose-950/95 px-3 py-1.5 text-xs font-bold text-rose-100 shadow-lg cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Cancelar mira</span>
                    </button>
                  )}
                </div>

                {/* Compact Touch-Scrollable Mobile Sandbox Modal (Plantas / Zombis / Controles + Cerrar [X]) */}
                {mobileSandboxModalOpen && (
                  <div
                    data-testid="zombbox-mobile-modal"
                    className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 safe-px safe-py backdrop-blur-xs"
                  >
                    <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-stone-700 bg-stone-900 shadow-2xl">
                      {/* Sticky Header: 3 Tabs + Cerrar [X] */}
                      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-stone-800 bg-stone-950 px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          {(
                            [
                              ['plants', 'Plantas'],
                              ['zombies', 'Zombis'],
                              ['controls', 'Controles'],
                            ] as const
                          ).map(([tKey, tLabel]) => (
                            <button
                              key={tKey}
                              type="button"
                              data-testid={`zombbox-mobile-tab-${tKey}`}
                              onClick={() => setMobileSandboxTab(tKey)}
                              className={`min-h-[38px] rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                                mobileSandboxTab === tKey
                                  ? tKey === 'zombies'
                                    ? 'bg-rose-600 text-white'
                                    : tKey === 'controls'
                                    ? 'bg-amber-500 text-stone-950'
                                    : 'bg-emerald-600 text-white'
                                  : 'bg-stone-800 text-stone-300'
                              }`}
                            >
                              {tLabel}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          data-testid="zombbox-mobile-close-btn"
                          aria-label="Cerrar"
                          onClick={() => setMobileSandboxModalOpen(false)}
                          className="flex min-h-[38px] items-center gap-1 rounded-lg border border-stone-600 bg-stone-800 px-3 py-1 text-xs font-bold text-white hover:bg-stone-700 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                          <span>Cerrar</span>
                        </button>
                      </div>

                      {/* Scrollable Modal Body */}
                      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 space-y-3">
                        {mobileSandboxTab === 'plants' && (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="relative flex-1 min-w-[160px]">
                                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-500" />
                                <input
                                  type="search"
                                  data-testid="zombbox-plant-search"
                                  value={sandboxPlantSearch}
                                  onChange={(e) => setSandboxPlantSearch(e.target.value)}
                                  placeholder="Buscar planta..."
                                  className="min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 py-1.5 pl-8 pr-3 text-xs text-white focus:border-emerald-400 focus:outline-none"
                                />
                              </div>
                              {sandboxPlant === 'imitater' && (
                                <select
                                  aria-label="Selector clon imitadora"
                                  value={sandboxImitaterTarget}
                                  onChange={(e) => setSandboxImitaterTarget(e.target.value as PlantId)}
                                  className="min-h-[38px] rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-white"
                                >
                                  {PLANT_ORDER.filter((id) => id !== 'imitater').map((id) => (
                                    <option key={id} value={id}>
                                      Clonar: {PLANTS_DB[id].name}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 touch-pan-x">
                              {(
                                [
                                  ['all', `Todas (${PLANT_ORDER.length + workshopPlants.length})`],
                                  ['workshop', `Mis Creaciones (${workshopPlants.length})`],
                                  ['base', 'Base'],
                                  ['botanical', 'Botánicas'],
                                  ['tactical', 'Tácticas'],
                                  ['final', 'Finales'],
                                  ['expansion', 'Expansión'],
                                  ['shop', 'Tienda'],
                                ] as const
                              ).map(([g, lbl]) => (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => setSandboxPlantGroup(g)}
                                  className={`shrink-0 min-h-[34px] rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                    sandboxPlantGroup === g
                                      ? 'border-emerald-400 bg-emerald-950 text-emerald-200'
                                      : 'border-stone-800 bg-stone-950 text-stone-400'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {sandboxPlantsList.map((id) => {
                                const def = resolvePlantDef(id);
                                const active = sandboxPlant === id && sandboxTool === 'plant';
                                return (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => {
                                      setSandboxPlant(id);
                                      setSandboxTool('plant');
                                      setMobileSandboxModalOpen(false);
                                    }}
                                    className={`flex min-h-[50px] items-center gap-2 rounded-xl border p-2 text-left active:scale-[0.98] cursor-pointer ${
                                      active
                                        ? 'border-emerald-400 bg-emerald-950/75'
                                        : 'border-stone-800 bg-stone-950/80 hover:bg-stone-800'
                                    }`}
                                  >
                                    <PlantThumb plantId={id} size={34} />
                                    <div className="min-w-0 flex-1">
                                      <div className="truncate text-xs font-bold text-white">{def.name}</div>
                                      <div className="text-[10px] text-amber-300 font-mono-nums">{def.cost} ☀</div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}

                        {mobileSandboxTab === 'zombies' && (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="relative flex-1 min-w-[160px]">
                                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-500" />
                                <input
                                  type="search"
                                  data-testid="zombbox-zombie-search"
                                  value={sandboxEnemySearch}
                                  onChange={(e) => setSandboxEnemySearch(e.target.value)}
                                  placeholder="Buscar zombi..."
                                  className="min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 py-1.5 pl-8 pr-3 text-xs text-white focus:border-rose-400 focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 touch-pan-x">
                              {(
                                [
                                  ['all', `Todos (${SELECTABLE_ENEMY_ORDER.length + workshopZombies.length})`],
                                  ['workshop', `Mis Creaciones (${workshopZombies.length})`],
                                  ['base_special', 'Base y Esp.'],
                                  ['world_special', 'Esp. Mundo'],
                                  ['gargantuars', 'Zombisteins'],
                                  ['zombots', 'Zombots'],
                                ] as const
                              ).map(([f, lbl]) => (
                                <button
                                  key={f}
                                  type="button"
                                  onClick={() => setSandboxEnemyFilter(f)}
                                  className={`shrink-0 min-h-[34px] rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                    sandboxEnemyFilter === f
                                      ? 'border-rose-400 bg-rose-950 text-rose-200'
                                      : 'border-stone-800 bg-stone-950 text-stone-400'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {sandboxEnemiesList.map((id) => {
                                const def = resolveEnemyDef(id);
                                const active = sandboxEnemy === id && sandboxTool === 'zombie';
                                return (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => {
                                      setSandboxEnemy(id);
                                      setSandboxTool('zombie');
                                      setMobileSandboxModalOpen(false);
                                    }}
                                    className={`flex min-h-[50px] items-center gap-2 rounded-xl border p-2 text-left active:scale-[0.98] cursor-pointer ${
                                      active
                                        ? 'border-rose-400 bg-rose-950/75'
                                        : 'border-stone-800 bg-stone-950/80 hover:bg-stone-800'
                                    }`}
                                  >
                                    <ZombieThumb enemyId={id} size={34} />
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
                          </>
                        )}

                        {mobileSandboxTab === 'controls' && (
                          <div className="space-y-3">
                            <div>
                              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                                Herramienta en el tablero
                              </div>
                              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                                {(
                                  [
                                    ['plant', 'Plantar', Sparkles],
                                    ['zombie', 'Zombi', Skull],
                                    ['pf', t('nutrient'), Sparkles],
                                    ['shovel', t('shovel'), Shovel],
                                    ['inspect', 'Info', Search],
                                  ] as const
                                ).map(([toolKey, label, IconComp]) => (
                                  <button
                                    key={toolKey}
                                    type="button"
                                    data-testid={`zombbox-tool-${toolKey}`}
                                    onClick={() => {
                                      setSandboxTool(toolKey);
                                      sandboxDirtyRef.current = true;
                                      setMobileSandboxModalOpen(false);
                                    }}
                                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer ${
                                      sandboxTool === toolKey
                                        ? toolKey === 'zombie'
                                          ? 'border-rose-400 bg-rose-600 text-white'
                                          : 'border-emerald-400 bg-emerald-600 text-white'
                                        : 'border-stone-700 bg-stone-950 text-stone-200'
                                    }`}
                                  >
                                    <IconComp className="h-4 w-4 shrink-0" />
                                    <span>{label}</span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                                  Escenario (38 mundos)
                                </div>
                                <select
                                  aria-label="Selector de mundo sandbox"
                                  value={sandboxWorldId}
                                  onChange={(e) => switchSandboxWorld(e.target.value)}
                                  className="min-h-[42px] w-full rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs text-white"
                                >
                                  {WORLDS_DB.map((w) => (
                                    <option key={w.id} value={w.id}>
                                      {w.index}. {w.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                                  Fila y oleadas rápidas ({resolveEnemyDef(sandboxEnemy).name})
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <select
                                    aria-label="Selector de fila sandbox"
                                    value={sandboxRow}
                                    onChange={(e) =>
                                      setSandboxRow(e.target.value === 'random' ? 'random' : Number(e.target.value))
                                    }
                                    className="min-h-[42px] flex-1 rounded-xl border border-stone-700 bg-stone-950 px-2.5 py-2 text-xs text-white"
                                  >
                                    {[0, 1, 2, 3, 4].map((r) => (
                                      <option key={r} value={r}>
                                        Fila {r + 1}
                                      </option>
                                    ))}
                                    <option value="random">Aleatoria</option>
                                  </select>
                                  {[1, 5, 10].map((n) => (
                                    <button
                                      key={n}
                                      type="button"
                                      onClick={() => {
                                        spawnSandboxWave(n);
                                        setMobileSandboxModalOpen(false);
                                      }}
                                      className="min-h-[42px] rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                                    >
                                      +{n}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={toggleInfiniteSun}
                                className={`flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                                  infiniteSun
                                    ? 'border-amber-400 bg-amber-500 text-stone-950'
                                    : 'border-stone-700 bg-stone-950 text-stone-200'
                                }`}
                              >
                                <InfinityIcon className="h-4 w-4" />
                                <span>{infiniteSun ? 'Sol ∞ Activo' : `Sol: ${sandboxStats.sun}`}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setSandboxPaused((p) => !p);
                                  sandboxDirtyRef.current = true;
                                }}
                                className={`flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                                  sandboxPaused
                                    ? 'border-amber-400 bg-amber-600 text-white'
                                    : 'border-stone-700 bg-stone-950 text-stone-200'
                                }`}
                              >
                                {sandboxPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                                <span>{sandboxPaused ? 'Reanudar' : 'Pausar'}</span>
                              </button>

                              <div className="flex items-center rounded-xl border border-stone-700 bg-stone-950 p-1">
                                {[0.5, 1, 2].map((sp) => (
                                  <button
                                    key={sp}
                                    type="button"
                                    onClick={() => setSandboxSpeed(sp)}
                                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-bold font-mono-nums cursor-pointer ${
                                      sandboxSpeed === sp ? 'bg-emerald-600 text-white' : 'text-stone-400'
                                    }`}
                                  >
                                    {sp}x
                                  </button>
                                ))}
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  simRef.current.zombies = [];
                                  sandboxDirtyRef.current = true;
                                  syncSandboxStatsNow();
                                }}
                                className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs font-bold text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                                <span>Limpiar Zombis</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => switchSandboxWorld(sandboxWorldId)}
                                className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs font-bold text-stone-200 cursor-pointer"
                              >
                                <RotateCcw className="h-4 w-4" />
                                <span>Resetear</span>
                              </button>
                            </div>

                            {inspectedCellInfo && (
                              <div className="rounded-xl border border-sky-500/40 bg-sky-950/50 px-3 py-2 text-xs text-sky-200">
                                <strong>Inspector:</strong> {inspectedCellInfo}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-800 pt-2.5 text-xs text-stone-400">
                              <span className="font-mono-nums">
                                Activos: {sandboxStats.zombies} · Bajas: {sandboxStats.killed}
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMobileSandboxModalOpen(false);
                                    setTab('plants');
                                  }}
                                  className="min-h-[38px] rounded-lg border border-stone-700 bg-stone-800 px-3 py-1 font-bold text-stone-200 cursor-pointer"
                                >
                                  Ver Catálogo
                                </button>
                                <button
                                  type="button"
                                  onClick={onBack}
                                  className="flex min-h-[38px] items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-950/70 px-3 py-1 font-bold text-rose-200 cursor-pointer"
                                >
                                  <ArrowLeft className="h-3.5 w-3.5" />
                                  <span>Salir</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
