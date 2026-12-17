import { useEffect, useState } from 'react';
import { ArrowLeft, FolderOpen, Hammer, Map, Skull, Sprout } from 'lucide-react';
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

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-gradient-to-b from-amber-950 via-stone-900 to-stone-950 text-amber-50">
      {/* Warm Crazy Dave Workshop Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-700/70 bg-amber-950/75 px-3 py-2.5 sm:px-5 shadow-md">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-testid="workshop-back-btn"
            onClick={onBack}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-700/70 bg-stone-900/90 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-stone-800 active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" /> Inicio
          </button>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/70 bg-amber-600/25 text-amber-300">
              <Hammer className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-base sm:text-xl font-black tracking-wide text-amber-200">
                EL TALLER DE CRAZY DAVE
              </h1>
              <p className="hidden sm:block text-[11px] text-amber-300/80">
                Crea niveles, diseña plantas y ensambla zombis para jugar al instante
              </p>
            </div>
          </div>
        </div>

        {/* Section Tabs + Creations Button */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="workshop-tab-levels"
            onClick={() => setTab('levels')}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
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
            className={`flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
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
            className={`flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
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
            className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-500/70 bg-sky-700/35 px-3 py-1.5 text-xs font-bold text-sky-100 transition hover:bg-sky-700/55 active:scale-95"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Mis Creaciones ({store.levels.length + store.plants.length + store.zombies.length})
          </button>
        </div>
      </header>

      {/* Scrollable Editor Surface */}
      <main className="flex-1 overflow-y-auto p-3 sm:p-4">
        <div className="mx-auto max-w-6xl">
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
