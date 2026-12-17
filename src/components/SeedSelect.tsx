import { useState } from 'react';
import { ArrowLeft, Bookmark, Lock, Moon, Play, Sun, Sunset, Wind } from 'lucide-react';
import { useI18n } from '../game/i18n';
import { PLANT_ORDER } from '../game/plantsData';
import { LevelConfig, PlantId } from '../game/types';
import { useDeviceMode } from '../game/useDeviceMode';
import {
  getAllSelectablePlantIdsWithWorkshop,
  getSeedCardFrameStyle,
  isWorkshopPlantId,
  resolveEnemyDef,
  resolvePlantDef,
} from '../game/workshopData';
import { PlantThumb, ZombieThumb } from './SpriteThumb';

interface SeedSelectProps {
  level: LevelConfig;
  unlockedPlants: PlantId[];
  maxSlots: number;
  savedDecks: PlantId[][];
  onSaveDeckSlot: (slotIdx: number, deck: PlantId[]) => void;
  onStartBattle: (deck: PlantId[], imitaterTargetId?: PlantId) => void;
  onBack: () => void;
}

export function SeedSelect({
  level,
  unlockedPlants,
  maxSlots,
  savedDecks,
  onSaveDeckSlot,
  onStartBattle,
  onBack,
}: SeedSelectProps) {
  const { t } = useI18n();
  const device = useDeviceMode();
  const isLockedMode = level.levelMode === 'locked_loaded' && Boolean(level.lockedDeck?.length);
  const isConveyorMode = level.levelMode === 'conveyor';
  const effectiveLimit = Math.max(1, Math.min(maxSlots, 9, isLockedMode ? level.lockedDeck!.length : unlockedPlants.length));

  const defaultDeck = (): PlantId[] => {
    if (isLockedMode && level.lockedDeck) {
      return level.lockedDeck.slice(0, maxSlots);
    }
    const preferred: PlantId[] =
      level.timeOfDay === 'night'
        ? ['sunshroom', 'puffshroom', 'scaredyshroom', 'fumeshroom', 'wallnut', 'infinut', 'tangerine', 'peashooter']
        : ['sunflower', 'peashooter', 'wallnut', 'potatomine', 'bonkchoy', 'brawny_pea', 'snapdragon', 'cattail'];
    const pick: PlantId[] = [];
    for (const p of preferred) {
      if (unlockedPlants.includes(p) && pick.length < effectiveLimit) pick.push(p);
    }
    for (const p of unlockedPlants) {
      if (!pick.includes(p) && pick.length < effectiveLimit) pick.push(p);
    }
    return pick;
  };

  const [deck, setDeck] = useState<PlantId[]>(defaultDeck);
  const [filterText, setFilterText] = useState('');
  const [deckMessage, setDeckMessage] = useState<string>('');
  const [imitaterTargetId, setImitaterTargetId] = useState<PlantId>(() =>
    unlockedPlants.find((p) => p !== 'imitater' && p === 'sunflower') ??
    unlockedPlants.find((p) => p !== 'imitater') ??
    'peashooter',
  );
  const [showImitaterModal, setShowImitaterModal] = useState(false);

  const togglePlant = (id: PlantId) => {
    if (isLockedMode || isConveyorMode) return;
    if (deck.includes(id)) {
      setDeck(deck.filter((p) => p !== id));
    } else if (deck.length < effectiveLimit) {
      if (id === 'imitater') {
        setShowImitaterModal(true);
        return;
      }
      setDeck([...deck, id]);
    }
  };

  const allAvailableIds = getAllSelectablePlantIdsWithWorkshop() as PlantId[];
  const unlockedWithWorkshop = Array.from(
    new Set<PlantId>([...unlockedPlants, ...allAvailableIds.filter((id) => isWorkshopPlantId(id))]),
  );

  const loadSavedDeck = (slotIdx: number) => {
    if (isLockedMode || isConveyorMode) return;
    const saved = savedDecks[slotIdx] ?? [];
    const valid = saved.filter((id) => unlockedWithWorkshop.includes(id)).slice(0, effectiveLimit);
    if (valid.length === 0) {
      setDeckMessage(`El Mazo ${slotIdx + 1} está vacío.`);
      return;
    }
    setDeck(valid);
    setDeckMessage(`Mazo ${slotIdx + 1} cargado (${valid.length} plantas).`);
  };

  const saveCurrentDeck = (slotIdx: number) => {
    if (isLockedMode || isConveyorMode || deck.length === 0) return;
    onSaveDeckSlot(slotIdx, deck);
    setDeckMessage(`Mazo ${slotIdx + 1} guardado.`);
  };

  const visiblePlants = allAvailableIds.filter((id) => {
    if (!filterText.trim()) return true;
    const def = resolvePlantDef(id);
    const q = filterText.toLowerCase();
    return def.name.toLowerCase().includes(q) || def.role.toLowerCase().includes(q);
  });

  return (
    <div
      className={`min-h-[100dvh] bg-stone-950 text-stone-100 ${
        device.isMobileUI ? 'safe-px safe-py' : 'px-6 py-8'
      }`}
    >
      <div className="mx-auto max-w-6xl">
        <div className={`flex flex-wrap items-center justify-between gap-2.5 border-b border-stone-800 ${device.isMobileUI ? 'pb-2.5' : 'pb-4 gap-3'}`}>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[42px] sm:min-h-[44px] items-center gap-2 rounded-lg border border-stone-700 bg-stone-900 px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-stone-200 hover:bg-stone-800 whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('back')}
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-stone-400">
                <span>
                  {level.worldName} · Nivel {level.levelNum}/10
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                  {level.timeOfDay === 'night' ? (
                    <>
                      <Moon className="h-3.5 w-3.5 text-indigo-300" /> NOCHE (Sin sol cielo · +20% setas)
                    </>
                  ) : level.timeOfDay === 'twilight' ? (
                    <>
                      <Sunset className="h-3.5 w-3.5 text-fuchsia-300" /> CREPÚSCULO (Sol c/16s · +10% setas)
                    </>
                  ) : (
                    <>
                      <Sun className="h-3.5 w-3.5 text-amber-300" /> DÍA (Sol c/9.5s)
                    </>
                  )}
                </span>
                {level.weatherEvent !== 'none' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-sky-300">
                      <Wind className="h-3.5 w-3.5" /> {level.weatherEvent}
                    </span>
                  </>
                )}
                {level.boardHazard !== 'none' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300">Terreno: {level.boardHazard}</span>
                  </>
                )}
                {level.levelMode === 'standard' && level.weatherEvent === 'none' && level.boardHazard === 'none' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-stone-400">Nivel estándar (sin eventos)</span>
                  </>
                )}
              </div>
              <h1 className="text-lg sm:text-2xl font-bold font-display text-white">
                {t('seedSelectTitle')} — {level.worldName} ({level.levelNum})
              </h1>
            </div>
          </div>

          <button
            type="button"
            data-start="true"
            data-testid="seed-start-battle-btn"
            disabled={!isConveyorMode && deck.length === 0}
            onClick={() =>
              onStartBattle(
                isConveyorMode ? [] : deck,
                deck.includes('imitater') ? imitaterTargetId : undefined,
              )
            }
            className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-4 sm:px-5 py-2 text-xs sm:text-base font-bold font-display text-white shadow-lg transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />
            {isConveyorMode ? t('startConveyor') : `${t('startDefend')} (${deck.length}/${effectiveLimit})`}
          </button>
        </div>

        <div className={`${device.isMobileUI ? 'mt-3 gap-4' : 'mt-6 gap-6'} grid grid-cols-1 lg:grid-cols-3`}>
          <div className="lg:col-span-2 space-y-6">
            {isConveyorMode ? (
              <section className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-5">
                <h2 className="text-base font-bold text-amber-300">Modo Cinta Transportadora (Nivel 9)</h2>
                <p className="mt-1 text-xs text-stone-300">
                  En este nivel no usas soles ni eliges mazo: la cinta transportadora te entregará plantas del mundo gratuitas durante el combate.
                </p>
              </section>
            ) : (
              <section aria-label="Mazo seleccionado" className="rounded-xl border border-stone-800 bg-stone-900 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-stone-300 flex items-center gap-2">
                    {isLockedMode && <Lock className="h-4 w-4 text-amber-400" />}
                    {isLockedMode
                      ? `Mazo Fijo del Nivel (${deck.length} plantas)`
                      : `Tu Mazo de Semillas (${deck.length} / ${effectiveLimit} ranuras)`}
                  </h2>
                  {!isLockedMode && (
                    <button
                      type="button"
                      onClick={() => setDeck([])}
                      className="text-xs text-stone-400 hover:text-white"
                    >
                      {t('clearDeck')}
                    </button>
                  )}
                </div>

                {!isLockedMode && (
                  <div className="flex flex-wrap items-center gap-2 border-y border-stone-800 py-2">
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-stone-400">
                      <Bookmark className="h-3.5 w-3.5 text-amber-400" /> {t('savedDecks')}
                    </span>
                    {[0, 1, 2].map((slotIdx) => {
                      const count = savedDecks[slotIdx]?.length ?? 0;
                      return (
                        <div key={slotIdx} className="flex items-center rounded-lg border border-stone-700 bg-stone-950 overflow-hidden text-[11px]">
                          <button
                            type="button"
                            onClick={() => loadSavedDeck(slotIdx)}
                            className="min-h-[38px] px-2.5 py-1 font-semibold text-stone-200 hover:bg-stone-800"
                          >
                            Mazo {slotIdx + 1} ({count})
                          </button>
                          <button
                            type="button"
                            onClick={() => saveCurrentDeck(slotIdx)}
                            className="min-h-[38px] border-l border-stone-700 bg-stone-900 px-2.5 py-1 font-bold text-emerald-300 hover:bg-stone-800"
                            title={`${t('saveDeck')} #${slotIdx + 1}`}
                          >
                            {t('saveDeck')}
                          </button>
                        </div>
                      );
                    })}
                    {deckMessage && <span className="text-[11px] text-emerald-300">{deckMessage}</span>}
                  </div>
                )}

                <div className={`grid ${device.isMobileUI ? 'grid-cols-5 gap-1.5' : 'grid-cols-4 gap-2'} ${effectiveLimit >= 9 ? 'sm:grid-cols-9' : 'sm:grid-cols-8'}`}>
                  {Array.from({ length: effectiveLimit }).map((_, idx) => {
                    const pid = deck[idx];
                    if (!pid) {
                      return (
                        <div
                          key={idx}
                          className={`flex ${device.isMobileUI ? 'h-16' : 'h-20'} items-center justify-center rounded-lg border border-dashed border-stone-700 bg-stone-950/60 text-xs text-stone-600 font-mono-nums`}
                        >
                          {idx + 1}
                        </div>
                      );
                    }
                    const def = resolvePlantDef(pid);
                    const isIm = pid === 'imitater';
                    const effDef = isIm ? resolvePlantDef(imitaterTargetId) : def;
                    const frame = getSeedCardFrameStyle(isIm ? imitaterTargetId : pid);
                    return (
                      <div key={`${pid}-${idx}`} className="relative">
                        <button
                          type="button"
                          disabled={isLockedMode}
                          onClick={() => togglePlant(pid)}
                          aria-label={`Quitar ${def.name}`}
                          style={frame.customColor ? { borderColor: frame.customColor } : undefined}
                          className={`flex ${device.isMobileUI ? 'h-16 p-1' : 'h-20 p-1.5'} w-full flex-col items-center justify-between rounded-lg border ${
                            frame.borderClass || 'border-emerald-500/70'
                          } bg-stone-800 hover:bg-stone-700 disabled:hover:bg-stone-800`}
                        >
                          <PlantThumb plantId={isIm ? imitaterTargetId : pid} size={device.isMobileUI ? 28 : 34} />
                          <span className="w-full truncate text-center text-[10px] sm:text-[11px] font-semibold text-stone-100">
                            {isIm ? `Imit: ${effDef.name}` : def.name}
                          </span>
                          <span className="text-[10px] font-bold text-amber-300 font-mono-nums">{effDef.cost}</span>
                        </button>
                        {isIm && !isLockedMode && (
                          <button
                            type="button"
                            onClick={() => setShowImitaterModal(true)}
                            className="absolute -top-1.5 -right-1.5 rounded border border-stone-500 bg-stone-900 px-1.5 py-0.5 text-[9px] font-bold text-stone-200 hover:bg-stone-700"
                            title="Cambiar planta a imitar"
                          >
                            Clon
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {!isLockedMode && !isConveyorMode && (
              <section aria-label="Catálogo de plantas">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-stone-300">
                    Elige tus plantas ({unlockedPlants.length}/{PLANT_ORDER.length} desbloqueadas)
                  </h2>
                  <input
                    type="search"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder={t('filterPlantPlaceholder')}
                    className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {visiblePlants.map((id) => {
                  const def = resolvePlantDef(id);
                  const unlocked = isWorkshopPlantId(id) || unlockedPlants.includes(id);
                  const selected = deck.includes(id);
                  const frame = getSeedCardFrameStyle(id);

                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!unlocked || (!selected && deck.length >= effectiveLimit)}
                      onClick={() => togglePlant(id)}
                      style={frame.customColor && !selected ? { borderColor: frame.customColor } : undefined}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                        !unlocked
                          ? 'cursor-not-allowed border-stone-800/50 bg-stone-900/30 opacity-40'
                          : selected
                          ? 'border-emerald-400 bg-emerald-950/60'
                          : frame.borderClass
                          ? `${frame.borderClass} bg-stone-900 hover:bg-stone-800`
                          : 'border-stone-800 bg-stone-900 hover:border-stone-600 hover:bg-stone-800'
                      }`}
                    >
                      <PlantThumb plantId={id} size={38} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-white">{def.name}</div>
                        <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-mono-nums">
                          <span>{def.cost} soles</span>
                          {def.isMushroom && level.timeOfDay !== 'day' && (
                            <span className="text-indigo-300">
                              +{level.timeOfDay === 'night' ? '20%' : '10%'}
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[10px] text-stone-400">{def.role}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
            )}
          </div>

          <aside className="rounded-xl border border-stone-800 bg-stone-900 p-5 h-fit">
            <h2 className="text-base font-bold font-display text-white">{t('threatsPreview')}</h2>
            <p className="mt-1 text-xs text-stone-400">
              Enemigos confirmados ({level.waves.length} en oleadas · {level.flagCount} bandera{level.flagCount > 1 ? 's' : ''}):
            </p>
            <div className="mt-4 space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {level.previewEnemies.map((eId) => {
                const zDef = resolveEnemyDef(eId);
                const count = level.waves.filter((w) => w.enemyId === eId).length;
                return (
                  <div
                    key={eId}
                    className="flex items-center gap-3 rounded-lg border border-stone-800 bg-stone-950/60 p-2.5"
                  >
                    <ZombieThumb enemyId={eId} size={42} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-stone-100">{zDef.name}</span>
                        <span className="text-xs font-bold text-rose-400 font-mono-nums">×{count}</span>
                      </div>
                      <p className="truncate text-xs text-stone-400">{zDef.specialSummary}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </div>

      {showImitaterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-stone-700 bg-stone-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-stone-800 pb-3">
              <div>
                <h2 className="text-lg font-bold font-display text-white">
                  Imitadora — Elige la planta a clonar
                </h2>
                <p className="text-xs text-stone-400">
                  La copia hereda el coste en soles y la recarga de la planta seleccionada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImitaterModal(false)}
                className="rounded-lg border border-stone-700 bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700"
              >
                Cerrar
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
              {unlockedPlants
                .filter((id) => id !== 'imitater')
                .map((id) => {
                  const def = resolvePlantDef(id);
                  const active = imitaterTargetId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setImitaterTargetId(id);
                        if (!deck.includes('imitater') && deck.length < effectiveLimit) {
                          setDeck([...deck, 'imitater']);
                        }
                        setShowImitaterModal(false);
                      }}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-colors ${
                        active
                          ? 'border-emerald-400 bg-emerald-950/70'
                          : 'border-stone-800 bg-stone-950/70 hover:border-stone-600 hover:bg-stone-800'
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
          </div>
        </div>
      )}
    </div>
  );
}
