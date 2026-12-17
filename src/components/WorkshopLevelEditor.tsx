import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CloudLightning,
  Flag,
  Music,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import type { EnemyId, PlantId } from '../game/types';
import { WORLDS_DB } from '../game/worldsData';
import {
  CustomWorkshopLevel,
  WorkshopLaneTerrain,
  WorkshopPreplacedItem,
  WorkshopTileStyle,
  WorkshopTimeOfDay,
  WorkshopWave,
  WorkshopWaveSpecialEvent,
  WorkshopWeatherParticle,
  createDefaultWorkshopLevel,
  getAllSelectableEnemyIdsWithWorkshop,
  getAllSelectablePlantIdsWithWorkshop,
  resolveEnemyDef,
  resolvePlantDef,
  subscribeWorkshopUpdates,
} from '../game/workshopData';
import { PlantThumb, ZombieThumb } from './SpriteThumb';

interface WorkshopLevelEditorProps {
  initialLevel?: CustomWorkshopLevel | null;
  onSaveLevel: (level: CustomWorkshopLevel) => void;
  onTestLevel: (level: CustomWorkshopLevel) => void;
}

type GridBrush = 'erase' | 'plant' | 'grave' | 'ice' | 'zombie';

export function WorkshopLevelEditor({
  initialLevel,
  onSaveLevel,
  onTestLevel,
}: WorkshopLevelEditorProps) {
  const [draft, setDraft] = useState<CustomWorkshopLevel>(() =>
    initialLevel ? { ...initialLevel } : createDefaultWorkshopLevel(),
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [gridBrush, setGridBrush] = useState<GridBrush>('plant');
  const [brushPlantId, setBrushPlantId] = useState<string>('sunflower');
  const [brushZombieId, setBrushZombieId] = useState<string>('basic');
  const [plantSearch, setPlantSearch] = useState('');
  const [workshopRev, setWorkshopRev] = useState(0);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeWorkshopUpdates(() => setWorkshopRev((v) => v + 1));
  }, []);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (initialLevel) setDraft({ ...initialLevel });
  }, [initialLevel]);

  const allPlants = useMemo(() => getAllSelectablePlantIdsWithWorkshop(), [workshopRev]);
  const allEnemies = useMemo(() => getAllSelectableEnemyIdsWithWorkshop(), [workshopRev]);

  const filteredDeckPlants = useMemo(() => {
    const q = plantSearch.trim().toLowerCase();
    return (q
      ? allPlants.filter((id) => resolvePlantDef(id).name.toLowerCase().includes(q))
      : allPlants
    ).slice(0, 48);
  }, [allPlants, plantSearch]);

  const handleSave = () => {
    const num = (v: number | undefined, min: number, max: number, fallback: number) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
    const toSave: CustomWorkshopLevel = {
      ...draft,
      name: draft.name.trim() || 'Nivel del Taller',
      startingSun: Math.round(num(draft.startingSun, 0, 9999, 150)),
      fogDensity: num(draft.fogDensity, 0, 1, 0),
      globalSeedRechargeMult: num(draft.globalSeedRechargeMult, 0.5, 3.0, 1.0),
      zombieHpMult: num(draft.zombieHpMult, 0.5, 5.0, 1.0),
      maxPlantsOnBoard:
        draft.maxPlantsOnBoard && Number.isFinite(draft.maxPlantsOnBoard) && draft.maxPlantsOnBoard > 0
          ? Math.max(1, Math.min(45, Math.round(draft.maxPlantsOnBoard)))
          : null,
      conditions: {
        ...draft.conditions,
        maxPlantsLost:
          draft.conditions.maxPlantsLost !== null && Number.isFinite(draft.conditions.maxPlantsLost)
            ? Math.max(0, Math.min(50, Math.round(draft.conditions.maxPlantsLost)))
            : null,
        surviveSeconds:
          draft.conditions.surviveSeconds !== null && Number.isFinite(draft.conditions.surviveSeconds)
            ? Math.max(15, Math.min(600, Math.round(draft.conditions.surviveSeconds)))
            : null,
        hasPreplaced: draft.preplaced.length > 0,
      },
      updatedAt: Date.now(),
    };
    setDraft(toSave);
    onSaveLevel(toSave);
    setSavedNotice(true);
    if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedNotice(false), 1800);
    return toSave;
  };

  const handleGridCellClick = (row: number, col: number) => {
    setDraft((prev) => {
      const filtered = prev.preplaced.filter((it) => !(it.row === row && it.col === col));
      if (gridBrush !== 'erase') {
        const item: WorkshopPreplacedItem = {
          row,
          col,
          kind: gridBrush,
          id: gridBrush === 'plant' ? brushPlantId : gridBrush === 'zombie' ? brushZombieId : undefined,
        };
        filtered.push(item);
      }
      return {
        ...prev,
        preplaced: filtered,
        conditions: { ...prev.conditions, hasPreplaced: filtered.length > 0 },
      };
    });
  };

  const addWave = () => {
    setDraft((prev) => ({
      ...prev,
      waves: [
        ...prev.waves,
        {
          id: `w_${Date.now().toString(36)}`,
          isFlag: false,
          delayAfterPrevSec: 7,
          ambushMidBoard: false,
          specialEvent: 'none',
          spawns: [{ enemyId: 'basic', count: 3, row: 'random', intervalSec: 1.6 }],
        },
      ],
    }));
  };

  const updateWave = (idx: number, updater: (w: WorkshopWave) => WorkshopWave) => {
    setDraft((prev) => ({
      ...prev,
      waves: prev.waves.map((w, i) => (i === idx ? updater(w) : w)),
    }));
  };

  const moveWave = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.waves.length) return prev;
      const copy = [...prev.waves];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return { ...prev, waves: copy };
    });
  };

  const laneRows = Array.from({ length: draft.lanes }, (_, i) => i);

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {/* Pinned Top Action Strip */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-amber-700/60 bg-stone-900/90 p-2 sm:p-2.5 shadow">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDraft(createDefaultWorkshopLevel())}
            className="flex min-h-[36px] items-center gap-1 rounded-xl border border-stone-700 bg-stone-800 px-2.5 py-1 text-xs font-bold text-stone-200 hover:bg-stone-700"
          >
            <Plus className="h-3.5 w-3.5" /> Nuevo
          </button>
          <div className="flex min-h-[36px] items-center gap-0.5 rounded-xl border border-amber-800/50 bg-stone-950/70 px-2 py-1 text-xs">
            <span className="hidden sm:inline text-amber-300 font-bold mr-1">Dificultad:</span>
            {([1, 2, 3, 4, 5] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDraft((p) => ({ ...p, difficulty: d }))}
                className={`px-0.5 transition ${d <= draft.difficulty ? 'opacity-100 scale-105' : 'opacity-30'}`}
              >
                💀
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="workshop-save-level-btn"
            onClick={() => void handleSave()}
            className="flex min-h-[36px] sm:min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/70 bg-amber-600/30 px-3 sm:px-4 py-1 text-xs font-bold text-amber-100 hover:bg-amber-600/50"
          >
            {savedNotice ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {savedNotice ? '¡Guardado!' : 'Guardar'}
          </button>
          <button
            type="button"
            data-testid="workshop-test-level-btn"
            onClick={() => {
              const ready = handleSave();
              onTestLevel(ready);
            }}
            className="flex min-h-[36px] sm:min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 sm:px-5 py-1 text-xs sm:text-sm font-bold text-white shadow-lg transition hover:bg-emerald-500 active:scale-95"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            PROBAR NIVEL
          </button>
        </div>
      </div>

      {/* Main Scrollable 2-Column Builder */}
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-0.5 pb-4">
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
        {/* Column 1: Identity, World, Lanes, Conditions */}
        <div className="min-w-0 space-y-2.5">
          <div className="grid grid-cols-1 gap-2 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-2.5 sm:p-3 text-xs sm:grid-cols-2">
            <label className="block">
              <span className="font-bold text-amber-300">Nombre del Nivel</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-sm text-amber-50"
              />
            </label>
            <label className="block">
              <span className="font-bold text-amber-300">Mundo / Escenario (38 mundos)</span>
              <select
                value={draft.worldId}
                onChange={(e) => setDraft((p) => ({ ...p, worldId: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-xs text-amber-100"
              >
                {WORLDS_DB.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.index}. {w.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="font-bold text-amber-300">Descripción</span>
              <input
                type="text"
                value={draft.description}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-xs text-amber-100"
              />
            </label>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-stone-800 bg-stone-950/60 px-2.5 py-1.5">
              <span className="text-amber-200">Tinte Cielo</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={draft.customSkyColor || '#1e3a8a'}
                  onChange={(e) => setDraft((p) => ({ ...p, customSkyColor: e.target.value }))}
                  className="h-6 w-7 cursor-pointer rounded border border-stone-700 bg-transparent"
                />
                {draft.customSkyColor && (
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, customSkyColor: undefined }))}
                    title="Restablecer"
                    className="text-stone-400 hover:text-amber-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-stone-800 bg-stone-950/60 px-2.5 py-1.5">
              <span className="text-emerald-200">Tinte Césped</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={draft.customGrassTint || '#16a34a'}
                  onChange={(e) => setDraft((p) => ({ ...p, customGrassTint: e.target.value }))}
                  className="h-6 w-7 cursor-pointer rounded border border-stone-700 bg-transparent"
                />
                {draft.customGrassTint && (
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, customGrassTint: undefined }))}
                    title="Restablecer"
                    className="text-stone-400 hover:text-emerald-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mini-World Atmosphere, Tile Style, Music & Advanced Rules */}
          <div
            data-testid="mini-world-builder-panel"
            className="space-y-2.5 rounded-2xl border border-cyan-700/60 bg-stone-900/80 p-3 text-xs"
          >
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-cyan-300">
              <CloudLightning className="h-4 w-4" />
              <span>Mini-Mundo: Ambiente, Tablero, Música y Reglas</span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label className="block">
                <span className="text-cyan-200">Hora del Día</span>
                <select
                  value={draft.timeOfDay ?? 'day'}
                  onChange={(e) => setDraft((p) => ({ ...p, timeOfDay: e.target.value as WorkshopTimeOfDay }))}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                >
                  <option value="day">Día Soleado</option>
                  <option value="sunset">Atardecer Dorado</option>
                  <option value="night">Noche</option>
                  <option value="storm">Tormenta Eléctrica</option>
                </select>
              </label>
              <label className="block">
                <span className="text-cyan-200">Clima y Partículas</span>
                <select
                  value={draft.weatherParticle ?? 'sunny'}
                  onChange={(e) => {
                    const nextWeather = e.target.value as WorkshopWeatherParticle;
                    setDraft((p) => ({
                      ...p,
                      weatherParticle: nextWeather,
                      fogDensity:
                        nextWeather === 'fog' && (p.fogDensity ?? 0) < 0.25 ? 0.55 : p.fogDensity ?? 0,
                      conditions: {
                        ...p.conditions,
                        fogOrSandstorm:
                          nextWeather === 'fog'
                            ? 'fog'
                            : nextWeather === 'sandstorm'
                            ? 'sandstorm'
                            : 'none',
                      },
                    }));
                  }}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                >
                  <option value="sunny">Despejado</option>
                  <option value="rain">Lluvia</option>
                  <option value="snow">Nieve</option>
                  <option value="sandstorm">Tormenta de Arena</option>
                  <option value="ash">Cenizas Volcánicas</option>
                  <option value="fog">Niebla Densa</option>
                </select>
              </label>
              <label className="block col-span-2 sm:col-span-1">
                <span className="text-cyan-200">Estilo de Casillas</span>
                <select
                  value={draft.tileStyle ?? 'default'}
                  onChange={(e) => setDraft((p) => ({ ...p, tileStyle: e.target.value as WorkshopTileStyle }))}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                >
                  <option value="default">Estándar del Mundo</option>
                  <option value="checker">Ajedrez Marcado</option>
                  <option value="ice">Hielo Reflectante</option>
                  <option value="lava">Lava Volcánica</option>
                  <option value="neon">Neón Futurista</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="block">
                <span className="text-sky-200">
                  Densidad de Niebla ({Math.round((draft.fogDensity ?? 0) * 100)}%)
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={draft.fogDensity ?? 0}
                  onChange={(e) => setDraft((p) => ({ ...p, fogDensity: Number(e.target.value) }))}
                  className="mt-2 w-full accent-sky-400"
                />
              </label>
              <div className="flex items-end gap-1.5">
                <label className="block flex-1">
                  <span className="text-emerald-200">Música de Fondo (38 Mundos)</span>
                  <select
                    value={draft.musicWorldId ?? draft.worldId}
                    onChange={(e) => setDraft((p) => ({ ...p, musicWorldId: e.target.value }))}
                    className="mt-1 min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                  >
                    {WORLDS_DB.map((w) => (
                      <option key={w.id} value={w.id}>
                        Tema {w.index}: {w.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => soundEngine.setMusicTheme(draft.musicWorldId ?? draft.worldId)}
                  title="Escuchar tema musical"
                  className="flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-600/60 bg-emerald-700/30 px-2.5 text-emerald-100 hover:bg-emerald-700/50"
                >
                  <Music className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Advanced Balance Rules */}
            <div className="grid grid-cols-1 gap-2 border-t border-stone-800 pt-2 sm:grid-cols-3">
              <label className="block">
                <span className="text-amber-200">
                  Recarga Semillas ({(draft.globalSeedRechargeMult ?? 1).toFixed(2)}×)
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={3.0}
                  step={0.25}
                  value={draft.globalSeedRechargeMult ?? 1}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, globalSeedRechargeMult: Number(e.target.value) }))
                  }
                  className="mt-2 w-full accent-amber-400"
                />
              </label>
              <label className="block">
                <span className="text-rose-200">
                  Vida Zombis ({(draft.zombieHpMult ?? 1).toFixed(2)}×)
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={5.0}
                  step={0.25}
                  value={draft.zombieHpMult ?? 1}
                  onChange={(e) => setDraft((p) => ({ ...p, zombieHpMult: Number(e.target.value) }))}
                  className="mt-2 w-full accent-rose-400"
                />
              </label>
              <label className="block">
                <span className="text-lime-200">Límite Plantas (0 = Libre)</span>
                <input
                  type="number"
                  min={0}
                  max={45}
                  value={draft.maxPlantsOnBoard ?? 0}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDraft((p) => ({ ...p, maxPlantsOnBoard: val > 0 ? val : null }));
                  }}
                  className="mt-1 min-h-[34px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                />
              </label>
            </div>
          </div>

          {/* Lanes, Sun, Mowers, Conditions */}
          <div className="space-y-2.5 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-3 text-xs">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <label className="block">
                <span className="font-bold text-amber-300">Carriles</span>
                <select
                  value={draft.lanes}
                  onChange={(e) => setDraft((p) => ({ ...p, lanes: Number(e.target.value) === 6 ? 6 : 5 }))}
                  className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
                >
                  <option value={5}>5 Carriles</option>
                  <option value={6}>6 Carriles</option>
                </select>
              </label>
              <label className="block">
                <span className="font-bold text-yellow-300">Soles iniciales</span>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  step={25}
                  value={draft.startingSun}
                  onChange={(e) => setDraft((p) => ({ ...p, startingSun: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
                />
              </label>
              <label className="block">
                <span className="font-bold text-yellow-300">Soles del cielo</span>
                <select
                  value={draft.skySunMode}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, skySunMode: e.target.value as CustomWorkshopLevel['skySunMode'] }))
                  }
                  className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
                >
                  <option value="normal">Normal</option>
                  <option value="fast">Rápido</option>
                  <option value="slow">Lento</option>
                  <option value="none">Desactivado</option>
                </select>
              </label>
              <label className="block">
                <span className="font-bold text-amber-300">Podadoras</span>
                <select
                  value={draft.mowerMode}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, mowerMode: e.target.value as CustomWorkshopLevel['mowerMode'] }))
                  }
                  className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
                >
                  <option value="all">Todas</option>
                  <option value="none">Ninguna</option>
                  <option value="custom">Por carril</option>
                </select>
              </label>
            </div>

            {/* Per-lane terrain & optional mower toggles */}
            <div className="space-y-1">
              <div className="font-bold text-amber-200">Terreno por Carril</div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {laneRows.map((r) => (
                  <div
                    key={r}
                    className="flex items-center justify-between gap-2 rounded-lg border border-stone-800 bg-stone-950/60 px-2 py-1"
                  >
                    <span className="font-semibold text-stone-300">Fila {r + 1}</span>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={draft.laneTerrains[r] ?? 'grass'}
                        onChange={(e) =>
                          setDraft((p) => {
                            const next = [...p.laneTerrains];
                            next[r] = e.target.value as WorkshopLaneTerrain;
                            return { ...p, laneTerrains: next };
                          })
                        }
                        className="rounded border border-stone-700 bg-stone-900 px-1.5 py-0.5 text-[11px] text-amber-100"
                      >
                        <option value="grass">Césped</option>
                        <option value="water">Agua</option>
                        <option value="roof">Tejado</option>
                        <option value="sand">Arena</option>
                      </select>
                      {draft.mowerMode === 'custom' && (
                        <label className="flex items-center gap-1 text-[10px] text-amber-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(draft.mowerLanes[r])}
                            onChange={(e) =>
                              setDraft((p) => {
                                const next = [...p.mowerLanes];
                                next[r] = e.target.checked;
                                return { ...p, mowerLanes: next };
                              })
                            }
                            className="accent-amber-500"
                          />
                          Pod.
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Special Conditions */}
            <div className="grid grid-cols-2 gap-2 border-t border-stone-800 pt-2 sm:grid-cols-4">
              <label className="block">
                <span className="text-rose-300">Máx. plantas perdidas</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  placeholder="Sin límite"
                  value={draft.conditions.maxPlantsLost ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      conditions: {
                        ...p.conditions,
                        maxPlantsLost: e.target.value === '' ? null : Number(e.target.value),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                />
              </label>
              <label className="block">
                <span className="text-sky-300">Sobrevivir (seg.)</span>
                <input
                  type="number"
                  min={15}
                  max={600}
                  placeholder="Oleadas"
                  value={draft.conditions.surviveSeconds ?? ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      conditions: {
                        ...p.conditions,
                        surviveSeconds: e.target.value === '' ? null : Number(e.target.value),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                />
              </label>
              <label className="block">
                <span className="text-amber-200">Clima</span>
                <select
                  value={draft.conditions.fogOrSandstorm}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      conditions: {
                        ...p.conditions,
                        fogOrSandstorm: e.target.value as CustomWorkshopLevel['conditions']['fogOrSandstorm'],
                      },
                    }))
                  }
                  className="mt-1 w-full rounded border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                >
                  <option value="none">Despejado</option>
                  <option value="fog">Niebla densa</option>
                  <option value="sandstorm">Tormenta de arena</option>
                </select>
              </label>
              <label className="block">
                <span className="text-purple-300">Vel. Zombis ({draft.conditions.zombieSpeedMult.toFixed(2)}×)</span>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={draft.conditions.zombieSpeedMult}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      conditions: { ...p.conditions, zombieSpeedMult: Number(e.target.value) },
                    }))
                  }
                  className="mt-2 w-full accent-purple-500"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.firstZombieRule}
                onChange={(e) => setDraft((p) => ({ ...p, firstZombieRule: e.target.checked }))}
                className="accent-emerald-500"
              />
              <span className="text-stone-300">Respetar pausa inicial antes del primer zombi</span>
            </label>
          </div>

          {/* Seed Mode & Deck / Conveyor */}
          <div className="space-y-2 rounded-2xl border border-emerald-700/50 bg-stone-900/80 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold uppercase tracking-wider text-emerald-300">Modo de Semillas</span>
              <div className="flex gap-1">
                {(
                  [
                    { id: 'all', label: 'Libre' },
                    { id: 'fixed_deck', label: 'Mazo Fijo' },
                    { id: 'conveyor', label: 'Cinta' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, seedMode: m.id }))}
                    className={`rounded-lg border px-2.5 py-1 font-bold ${
                      draft.seedMode === m.id
                        ? 'border-emerald-400 bg-emerald-600/35 text-emerald-100'
                        : 'border-stone-700 bg-stone-800 text-stone-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {draft.seedMode !== 'all' && (
              <div className="space-y-2">
                <input
                  type="text"
                  value={plantSearch}
                  onChange={(e) => setPlantSearch(e.target.value)}
                  placeholder="Filtrar plantas oficiales o del Taller..."
                  className="w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1 text-amber-100"
                />
                {draft.seedMode === 'fixed_deck' ? (
                  <>
                    <div className="text-[11px] text-emerald-200">
                      Mazo Fijo ({draft.fixedDeck.length}/8): toca abajo para añadir o quitar
                    </div>
                    <div className="grid max-h-28 grid-cols-6 gap-1 overflow-y-auto rounded border border-stone-800 bg-stone-950/70 p-1">
                      {filteredDeckPlants.map((pid) => {
                        const selected = draft.fixedDeck.includes(pid);
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() =>
                              setDraft((p) => {
                                if (selected) {
                                  return { ...p, fixedDeck: p.fixedDeck.filter((x) => x !== pid) };
                                }
                                if (p.fixedDeck.length >= 8) return p;
                                return { ...p, fixedDeck: [...p.fixedDeck, pid] };
                              })
                            }
                            title={resolvePlantDef(pid).name}
                            className={`flex items-center justify-center rounded border p-1 ${
                              selected ? 'border-emerald-400 bg-emerald-700/40' : 'border-stone-800 bg-stone-900'
                            }`}
                          >
                            <PlantThumb plantId={pid as PlantId} size={28} />
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap gap-1">
                      {draft.conveyorPool.map((item, idx) => (
                        <div
                          key={`${item.id}-${idx}`}
                          className="flex items-center gap-1 rounded border border-emerald-700/50 bg-stone-950 px-1.5 py-0.5"
                        >
                          <PlantThumb plantId={item.id as PlantId} size={22} />
                          <span className="max-w-[70px] truncate">{resolvePlantDef(item.id).name}</span>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={item.weight}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                conveyorPool: p.conveyorPool.map((c, i) =>
                                  i === idx ? { ...c, weight: Number(e.target.value) } : c,
                                ),
                              }))
                            }
                            className="w-9 rounded border border-stone-700 bg-stone-900 px-1 text-center text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                conveyorPool: p.conveyorPool.filter((_, i) => i !== idx),
                              }))
                            }
                            className="text-rose-400 hover:text-rose-300"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="grid max-h-24 grid-cols-6 gap-1 overflow-y-auto rounded border border-stone-800 bg-stone-950/70 p-1">
                      {filteredDeckPlants.map((pid) => (
                        <button
                          key={pid}
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              conveyorPool: [...p.conveyorPool, { id: pid, weight: 2 }],
                            }))
                          }
                          title={`Añadir ${resolvePlantDef(pid).name}`}
                          className="flex items-center justify-center rounded border border-stone-800 bg-stone-900 p-1 hover:border-emerald-400"
                        >
                          <PlantThumb plantId={pid as PlantId} size={26} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Interactive Preplaced Grid + Visual Wave Builder */}
        <div className="min-w-0 space-y-2.5">
          {/* Interactive Preplaced Grid */}
          <div className="space-y-2 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-2.5 sm:p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-bold uppercase tracking-wider text-amber-300">
                Elementos Pre-colocados ({draft.preplaced.length})
              </span>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'plant', label: 'Planta' },
                    { id: 'grave', label: 'Lápida' },
                    { id: 'ice', label: 'Hielo' },
                    { id: 'zombie', label: 'Zombi' },
                    { id: 'erase', label: 'Borrar' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setGridBrush(b.id)}
                    className={`min-h-[34px] rounded-lg border px-2 py-1 font-bold ${
                      gridBrush === b.id
                        ? 'border-amber-400 bg-amber-600/35 text-amber-100'
                        : 'border-stone-700 bg-stone-800 text-stone-300'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            {gridBrush === 'plant' && (
              <select
                value={brushPlantId}
                onChange={(e) => setBrushPlantId(e.target.value)}
                className="min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                {allPlants.map((pid) => (
                  <option key={pid} value={pid}>
                    {resolvePlantDef(pid).name}
                  </option>
                ))}
              </select>
            )}
            {gridBrush === 'zombie' && (
              <select
                value={brushZombieId}
                onChange={(e) => setBrushZombieId(e.target.value)}
                className="min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                {allEnemies.map((eid) => (
                  <option key={eid} value={eid}>
                    {resolveEnemyDef(eid).name}
                  </option>
                ))}
              </select>
            )}

            <div className="space-y-1">
              {laneRows.map((r) => {
                const terrain = draft.laneTerrains[r] ?? 'grass';
                const cellBg =
                  terrain === 'water'
                    ? 'bg-sky-900/50 border-sky-700/60'
                    : terrain === 'roof'
                    ? 'bg-amber-900/45 border-amber-700/60'
                    : terrain === 'sand'
                    ? 'bg-yellow-900/40 border-yellow-700/60'
                    : 'bg-emerald-950/55 border-emerald-800/60';
                return (
                  <div key={r} className="grid grid-cols-9 gap-0.5 sm:gap-1 w-full">
                    {Array.from({ length: 9 }, (_, c) => {
                      const item = draft.preplaced.find((it) => it.row === r && it.col === c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleGridCellClick(r, c)}
                          className={`flex min-h-[34px] h-8 sm:h-9 w-full items-center justify-center rounded border transition hover:border-amber-400 ${cellBg}`}
                        >
                          {item?.kind === 'plant' && (
                            <PlantThumb plantId={(item.id || 'sunflower') as PlantId} size={20} />
                          )}
                          {item?.kind === 'zombie' && (
                            <ZombieThumb enemyId={(item.id || 'basic') as EnemyId} size={20} />
                          )}
                          {item?.kind === 'grave' && <span className="text-xs sm:text-sm">🪦</span>}
                          {item?.kind === 'ice' && <span className="text-xs sm:text-sm">🧊</span>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Visual Wave Builder */}
          <div className="space-y-2 rounded-2xl border border-rose-700/50 bg-stone-900/80 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold uppercase tracking-wider text-rose-300">
                Constructor de Oleadas ({draft.waves.length})
              </span>
              <button
                type="button"
                onClick={addWave}
                className="flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white hover:bg-rose-500"
              >
                <Plus className="h-3.5 w-3.5" /> Oleada
              </button>
            </div>

            <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {draft.waves.map((wave, wIdx) => (
                <div
                  key={wave.id}
                  className="space-y-2 rounded-xl border border-stone-700 bg-stone-950/75 p-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-amber-200">
                      Oleada #{wIdx + 1} {wave.isFlag ? '🚩' : ''}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={wave.isFlag}
                          onChange={(e) =>
                            updateWave(wIdx, (w) => ({ ...w, isFlag: e.target.checked }))
                          }
                          className="accent-rose-500"
                        />
                        <Flag className="h-3 w-3 text-rose-400" />
                        <span>Bandera</span>
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={wave.ambushMidBoard}
                          onChange={(e) =>
                            updateWave(wIdx, (w) => ({ ...w, ambushMidBoard: e.target.checked }))
                          }
                          className="accent-amber-500"
                        />
                        <span>Emboscada</span>
                      </label>
                      <label className="flex items-center gap-1">
                        <span className="text-stone-400">Espera(s):</span>
                        <input
                          type="number"
                          min={0}
                          max={60}
                          value={wave.delayAfterPrevSec}
                          onChange={(e) =>
                            updateWave(wIdx, (w) => ({
                              ...w,
                              delayAfterPrevSec: Number(e.target.value),
                            }))
                          }
                          className="w-12 rounded border border-stone-700 bg-stone-900 px-1 py-0.5 text-center text-amber-100"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => moveWave(wIdx, -1)}
                        className="rounded border border-stone-700 bg-stone-800 p-1 hover:bg-stone-700"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveWave(wIdx, 1)}
                        className="rounded border border-stone-700 bg-stone-800 p-1 hover:bg-stone-700"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      {draft.waves.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              waves: p.waves.filter((_, i) => i !== wIdx),
                            }))
                          }
                          className="rounded border border-rose-700/60 bg-rose-900/30 p-1 text-rose-300 hover:bg-rose-800/50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Wave Special Event Selector */}
                  <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-stone-800 bg-stone-900/70 p-2 sm:grid-cols-3">
                    <label className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <select
                        value={wave.specialEvent ?? 'none'}
                        onChange={(e) =>
                          updateWave(wIdx, (w) => ({
                            ...w,
                            specialEvent: e.target.value as WorkshopWaveSpecialEvent,
                          }))
                        }
                        className="w-full rounded border border-stone-700 bg-stone-950 px-1.5 py-1 text-[11px] text-amber-100"
                      >
                        <option value="none">Sin evento especial</option>
                        <option value="sun_storm">Lluvia de Soles (+150)</option>
                        <option value="ambush">Emboscada en Tablero</option>
                        <option value="blackout_fog">Apagón con Niebla</option>
                        <option value="boss_entrance">Entrada de Jefe / Gigante</option>
                      </select>
                    </label>
                    {wave.specialEvent === 'boss_entrance' && (
                      <select
                        value={wave.bossEnemyId ?? 'gargantuar'}
                        onChange={(e) =>
                          updateWave(wIdx, (w) => ({ ...w, bossEnemyId: e.target.value }))
                        }
                        className="rounded border border-rose-700/60 bg-stone-950 px-1.5 py-1 text-[11px] text-rose-100"
                      >
                        {allEnemies.map((eid) => (
                          <option key={eid} value={eid}>
                            Jefe: {resolveEnemyDef(eid).name}
                          </option>
                        ))}
                      </select>
                    )}
                    {wave.specialEvent && wave.specialEvent !== 'none' && (
                      <input
                        type="text"
                        maxLength={48}
                        placeholder="Texto alerta oleada (opcional)..."
                        value={wave.eventBannerText ?? ''}
                        onChange={(e) =>
                          updateWave(wIdx, (w) => ({ ...w, eventBannerText: e.target.value }))
                        }
                        className={`rounded border border-stone-700 bg-stone-950 px-2 py-1 text-[11px] text-amber-100 ${
                          wave.specialEvent === 'boss_entrance' ? '' : 'sm:col-span-2'
                        }`}
                      />
                    )}
                  </div>

                  {/* Spawns inside wave */}
                  <div className="space-y-1">
                    {wave.spawns.map((sp, sIdx) => (
                      <div key={sIdx} className="grid grid-cols-[minmax(0,1fr)_48px_66px_46px_30px] gap-1 items-center">
                        <select
                          value={sp.enemyId}
                          onChange={(e) =>
                            updateWave(wIdx, (w) => ({
                              ...w,
                              spawns: w.spawns.map((x, j) =>
                                j === sIdx ? { ...x, enemyId: e.target.value } : x,
                              ),
                            }))
                          }
                          className="rounded border border-stone-700 bg-stone-900 px-1.5 py-1 text-[11px] text-amber-100"
                        >
                          {allEnemies.map((eid) => (
                            <option key={eid} value={eid}>
                              {resolveEnemyDef(eid).name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={40}
                          value={sp.count}
                          title="Cantidad"
                          onChange={(e) =>
                            updateWave(wIdx, (w) => ({
                              ...w,
                              spawns: w.spawns.map((x, j) =>
                                j === sIdx ? { ...x, count: Number(e.target.value) } : x,
                              ),
                            }))
                          }
                          className="rounded border border-stone-700 bg-stone-900 px-1 py-1 text-center text-[11px] text-amber-100"
                        />
                        <select
                          value={sp.row}
                          onChange={(e) =>
                            updateWave(wIdx, (w) => ({
                              ...w,
                              spawns: w.spawns.map((x, j) =>
                                j === sIdx
                                  ? {
                                      ...x,
                                      row: e.target.value === 'random' ? 'random' : Number(e.target.value),
                                    }
                                  : x,
                              ),
                            }))
                          }
                          className="rounded border border-stone-700 bg-stone-900 px-1 py-1 text-[11px] text-amber-100"
                        >
                          <option value="random">Azar</option>
                          {laneRows.map((r) => (
                            <option key={r} value={r}>
                              Fila {r + 1}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={0.2}
                          max={15}
                          step={0.2}
                          value={sp.intervalSec}
                          title="Intervalo (s)"
                          onChange={(e) =>
                            updateWave(wIdx, (w) => ({
                              ...w,
                              spawns: w.spawns.map((x, j) =>
                                j === sIdx ? { ...x, intervalSec: Number(e.target.value) } : x,
                              ),
                            }))
                          }
                          className="rounded border border-stone-700 bg-stone-900 px-1 py-1 text-center text-[11px] text-amber-100"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateWave(wIdx, (w) => ({
                              ...w,
                              spawns: w.spawns.filter((_, j) => j !== sIdx),
                            }))
                          }
                          className="text-rose-400 hover:text-rose-300"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateWave(wIdx, (w) => ({
                          ...w,
                          spawns: [
                            ...w.spawns,
                            { enemyId: 'basic', count: 2, row: 'random', intervalSec: 1.5 },
                          ],
                        }))
                      }
                      className="text-[11px] font-semibold text-amber-300 hover:text-amber-200"
                    >
                      + Añadir grupo de zombis
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
