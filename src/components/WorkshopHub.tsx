import { useEffect, useState } from 'react';
import { ArrowLeft, FolderOpen, Hammer, Map, Skull, Sprout } from 'lucide-react';
import { useDeviceMode } from '../game/useDeviceMode';
import {
  CustomWorkshopLevel,
  CustomWorkshopPlant,
  CustomWorkshopZombie,
  WorkshopStoreV1,
  loadWorkshopStore,
  saveWorkshopStore,
  subscribeWorkshopUpdates,
} from '../game/workshopData';
import { WorkshopCreationsModal } from './WorkshopCreationsModal';
import { WorkshopLevelEditor } from './WorkshopLevelEditor';
import { WorkshopPlantLab } from './WorkshopPlantLab';
import { WorkshopZombieLab } from './WorkshopZombieLab';

interface WorkshopHubProps {
  onBack: () => void;
  onTestLevel: (level: CustomWorkshopLevel) => void;
  initialEditLevel?: CustomWorkshopLevel | null;
}

export function WorkshopHub({ onBack, onTestLevel, initialEditLevel }: WorkshopHubProps) {
  const device = useDeviceMode();
  const isCompact = device.isMobileUI;

  const [tab, setTab] = useState<'levels' | 'plants' | 'zombies'>('levels');
  const [store, setStore] = useState<WorkshopStoreV1>(() => loadWorkshopStore());
  const [editingLevel, setEditingLevel] = useState<CustomWorkshopLevel | null>(initialEditLevel ?? null);
  const [editingPlant, setEditingPlant] = useState<CustomWorkshopPlant | null>(null);
  const [editingZombie, setEditingZombie] = useState<CustomWorkshopZombie | null>(null);
  const [showCreations, setShowCreations] = useState(false);

  useEffect(() => {
    const unsub = subscribeWorkshopUpdates(() => {
      setStore(loadWorkshopStore());
    });
    return unsub;
  }, []);

  const persistStore = (next: WorkshopStoreV1) => {
    const saved = saveWorkshopStore(next);
    setStore(saved);
  };

  const upsertLevel = (lvl: CustomWorkshopLevel) => {
    const exists = store.levels.some((x) => x.id === lvl.id);
    const levels = exists
      ? store.levels.map((x) => (x.id === lvl.id ? lvl : x))
      : [...store.levels, lvl];
    persistStore({ ...store, levels });
  };

  const upsertPlant = (plant: CustomWorkshopPlant) => {
    const exists = store.plants.some((x) => x.id === plant.id);
    const plants = exists
      ? store.plants.map((x) => (x.id === plant.id ? plant : x))
      : [...store.plants, plant];
    persistStore({ ...store, plants });
  };

  const upsertZombie = (zombie: CustomWorkshopZombie) => {
    const exists = store.zombies.some((x) => x.id === zombie.id);
    const zombies = exists
      ? store.zombies.map((x) => (x.id === zombie.id ? zombie : x))
      : [...store.zombies, zombie];
    persistStore({ ...store, zombies });
  };

  const totalCreations = store.levels.length + store.plants.length + store.zombies.length;

  return (
    <div className="flex h-[100dvh] w-[100vw] flex-col overflow-hidden bg-gradient-to-b from-amber-950 via-stone-900 to-stone-950 text-amber-50">
      {/* Compact Single-Row Responsive Header */}
      <header
        className={`flex shrink-0 items-center justify-between gap-2 border-b border-amber-700/70 bg-amber-950/80 shadow-md ${
          isCompact ? 'px-2 py-1.5' : 'px-3 py-2 sm:px-5'
        }`}
        style={
          isCompact
            ? {
                paddingTop: 'max(0.35rem, env(safe-area-inset-top))',
                paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
                paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
              }
            : undefined
        }
      >
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            data-testid="workshop-back-btn"
            onClick={onBack}
            className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-amber-700/70 bg-stone-900/90 px-2.5 py-1 text-xs font-bold text-amber-200 transition hover:bg-stone-800 active:scale-95 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Inicio
          </button>
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-500/70 bg-amber-600/25 text-amber-300">
              <Hammer className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-xs sm:text-base lg:text-lg font-black tracking-wide text-amber-200">
                {isCompact ? 'EL TALLER' : 'EL TALLER DE CRAZY DAVE'}
              </h1>
              <p className="hidden lg:block text-[11px] text-amber-300/80">
                Crea niveles, diseña plantas y ensambla zombis para jugar al instante
              </p>
            </div>
          </div>
        </div>

        {/* Section Tabs + Creations Button (Never wraps or clips offscreen) */}
        <div className="flex min-w-0 items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            data-testid="workshop-tab-levels"
            onClick={() => setTab('levels')}
            className={`flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border px-2.5 sm:px-3 py-1 text-xs font-bold whitespace-nowrap transition active:scale-95 ${
              tab === 'levels'
                ? 'border-amber-400 bg-amber-500 text-stone-950 shadow'
                : 'border-amber-800/70 bg-stone-900/80 text-amber-200 hover:bg-stone-800'
            }`}
          >
            <Map className="h-3.5 w-3.5" /> Niveles
          </button>
          <button
            type="button"
            data-testid="workshop-tab-plants"
            onClick={() => setTab('plants')}
            className={`flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border px-2.5 sm:px-3 py-1 text-xs font-bold whitespace-nowrap transition active:scale-95 ${
              tab === 'plants'
                ? 'border-emerald-400 bg-emerald-500 text-stone-950 shadow'
                : 'border-amber-800/70 bg-stone-900/80 text-emerald-200 hover:bg-stone-800'
            }`}
          >
            <Sprout className="h-3.5 w-3.5" /> Plantas
          </button>
          <button
            type="button"
            data-testid="workshop-tab-zombies"
            onClick={() => setTab('zombies')}
            className={`flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border px-2.5 sm:px-3 py-1 text-xs font-bold whitespace-nowrap transition active:scale-95 ${
              tab === 'zombies'
                ? 'border-purple-400 bg-purple-500 text-white shadow'
                : 'border-amber-800/70 bg-stone-900/80 text-purple-200 hover:bg-stone-800'
            }`}
          >
            <Skull className="h-3.5 w-3.5" /> Zombis
          </button>
          <button
            type="button"
            data-testid="workshop-creations-btn"
            onClick={() => setShowCreations(true)}
            className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-sky-500/70 bg-sky-700/35 px-2.5 sm:px-3 py-1 text-xs font-bold text-sky-100 whitespace-nowrap transition hover:bg-sky-700/55 active:scale-95"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>{isCompact ? `Creaciones (${totalCreations})` : `Mis Creaciones (${totalCreations})`}</span>
          </button>
        </div>
      </header>

      {/* Bounded Split/Scrollable Surface */}
      <main
        className={`min-h-0 flex-1 overflow-hidden ${isCompact ? 'p-1.5' : 'p-2.5 sm:p-4'}`}
        style={
          isCompact
            ? {
                paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))',
                paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
                paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
              }
            : undefined
        }
      >
        <div className="mx-auto h-full max-w-6xl min-h-0">
          {tab === 'levels' && (
            <WorkshopLevelEditor
              initialLevel={editingLevel}
              onSaveLevel={upsertLevel}
              onTestLevel={(lvl) => {
                upsertLevel(lvl);
                onTestLevel(lvl);
              }}
            />
          )}
          {tab === 'plants' && (
            <WorkshopPlantLab initialPlant={editingPlant} onSavePlant={upsertPlant} />
          )}
          {tab === 'zombies' && (
            <WorkshopZombieLab initialZombie={editingZombie} onSaveZombie={upsertZombie} />
          )}
        </div>
      </main>

      {showCreations && (
        <WorkshopCreationsModal
          store={store}
          onUpdateStore={persistStore}
          onEditLevel={(lvl) => {
            setEditingLevel(lvl);
            setTab('levels');
          }}
          onEditPlant={(plant) => {
            setEditingPlant(plant);
            setTab('plants');
          }}
          onEditZombie={(zombie) => {
            setEditingZombie(zombie);
            setTab('zombies');
          }}
          onTestLevel={(lvl) => {
            setShowCreations(false);
            onTestLevel(lvl);
          }}
          onClose={() => setShowCreations(false)}
        />
      )}
    </div>
  );
}
