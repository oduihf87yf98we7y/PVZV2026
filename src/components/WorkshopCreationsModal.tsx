import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  Play,
  Skull,
  Sprout,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { EnemyId, PlantId } from '../game/types';
import { WORLDS_BY_ID } from '../game/worldsData';
import {
  CustomWorkshopLevel,
  CustomWorkshopPlant,
  CustomWorkshopZombie,
  WorkshopStoreV1,
  exportWorkshopBundleCode,
  exportWorkshopBundleJson,
  importWorkshopBundleCode,
} from '../game/workshopData';
import { PlantThumb, ZombieThumb } from './SpriteThumb';

interface WorkshopCreationsModalProps {
  store: WorkshopStoreV1;
  onUpdateStore: (next: WorkshopStoreV1) => void;
  onEditLevel: (level: CustomWorkshopLevel) => void;
  onEditPlant: (plant: CustomWorkshopPlant) => void;
  onEditZombie: (zombie: CustomWorkshopZombie) => void;
  onTestLevel: (level: CustomWorkshopLevel) => void;
  onClose: () => void;
}

function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function WorkshopCreationsModal({
  store,
  onUpdateStore,
  onEditLevel,
  onEditPlant,
  onEditZombie,
  onTestLevel,
  onClose,
}: WorkshopCreationsModalProps) {
  const [tab, setTab] = useState<'levels' | 'plants' | 'zombies' | 'share'>('levels');
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const handleCopyCode = async (key: string, bundle: Parameters<typeof exportWorkshopBundleCode>[0]) => {
    const code = exportWorkshopBundleCode(bundle);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKey(key);
      setStatusMsg('Código PVZW2 copiado al portapapeles.');
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setImportText(code);
      setTab('share');
      setStatusMsg('Código generado abajo para copiar manualmente.');
    }
  };

  const applyImportedPayload = (raw: string) => {
    const res = importWorkshopBundleCode(raw);
    if (!res.ok) {
      setStatusMsg(`Error: ${res.error}`);
      return;
    }
    const upsertById = <T extends { id: string }>(prev: T[], incoming: T[]): T[] => {
      const map = new Map(prev.map((item) => [item.id, item]));
      for (const item of incoming) map.set(item.id, item);
      return Array.from(map.values());
    };
    const next: WorkshopStoreV1 = {
      version: 'workshop_v2',
      levels: upsertById(store.levels, res.levels),
      plants: upsertById(store.plants, res.plants),
      zombies: upsertById(store.zombies, res.zombies),
    };
    onUpdateStore(next);
    setImportText('');
    setStatusMsg(
      `Importados: ${res.levels.length} niveles, ${res.plants.length} plantas y ${res.zombies.length} zombis.`,
    );
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      applyImportedPayload(String(reader.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4 backdrop-blur-sm">
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-amber-700/70 bg-gradient-to-b from-amber-950 via-stone-900 to-stone-950 text-amber-50 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-800/60 bg-amber-950/60 px-3 py-2 sm:px-4 sm:py-3">
          <div className="min-w-0">
            <h2 className="truncate font-display text-base sm:text-xl font-bold text-amber-200">
              Mis Creaciones del Taller
            </h2>
            <p className="text-[11px] sm:text-xs text-amber-300/80 truncate">
              {store.levels.length} niveles • {store.plants.length} plantas • {store.zombies.length} zombis
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-stone-700 bg-stone-800 p-1.5 text-stone-300 hover:bg-stone-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Single-line horizontal scrollable tabs */}
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-amber-800/40 bg-stone-900/80 px-3 py-1.5 sm:px-4 sm:py-2 no-scrollbar">
          {(
            [
              { id: 'levels', label: `Niveles (${store.levels.length})` },
              { id: 'plants', label: `Plantas (${store.plants.length})` },
              { id: 'zombies', label: `Zombis (${store.zombies.length})` },
              { id: 'share', label: 'Importar / Exportar' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg border px-3 py-1 text-xs font-bold transition ${
                tab === item.id
                  ? 'border-amber-400 bg-amber-600/35 text-amber-100'
                  : 'border-stone-700 bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className="shrink-0 border-b border-emerald-700/50 bg-emerald-950/60 px-3 py-1.5 text-xs font-semibold text-emerald-200 sm:px-4">
            {statusMsg}
          </div>
        )}

        {/* Content */}
        <div className="min-h-0 flex-1 overflow-y-auto p-2.5 sm:p-4">
          {tab === 'levels' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {store.levels.length === 0 ? (
                <div className="col-span-full rounded-xl border border-amber-800/40 bg-stone-900/50 p-6 text-center text-sm text-amber-200/75">
                  Aún no has guardado niveles personalizados. Crea uno en la pestaña Niveles del Taller.
                </div>
              ) : (
                store.levels.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-amber-700/50 bg-stone-900/80 p-3 shadow"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-amber-100">{lvl.name}</h3>
                        <span className="text-xs text-amber-300">
                          {'💀'.repeat(lvl.difficulty)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-stone-300 line-clamp-2">{lvl.description}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-amber-300/85">
                        <span className="rounded bg-stone-800 px-1.5 py-0.5">
                          {WORLDS_BY_ID[lvl.worldId]?.name ?? lvl.worldId}
                        </span>
                        <span className="rounded bg-stone-800 px-1.5 py-0.5">{lvl.lanes} carriles</span>
                        <span className="rounded bg-stone-800 px-1.5 py-0.5">{lvl.waves.length} oleadas</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onTestLevel(lvl)}
                        className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        <Play className="h-3.5 w-3.5" /> Probar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onEditLevel(lvl);
                          onClose();
                        }}
                        className="flex items-center gap-1 rounded-lg border border-amber-600/60 bg-amber-700/30 px-2.5 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-700/50"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStore({
                            ...store,
                            levels: [
                              ...store.levels,
                              {
                                ...lvl,
                                id: `ws_level_${Date.now().toString(36)}`,
                                name: `${lvl.name} (Copia)`,
                                updatedAt: Date.now(),
                              },
                            ],
                          })
                        }
                        className="flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700"
                      >
                        <Copy className="h-3.5 w-3.5" /> Duplicar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(lvl.id, { levels: [lvl] })}
                        className="flex items-center gap-1 rounded-lg border border-sky-700/60 bg-sky-900/30 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-800/40"
                      >
                        {copiedKey === lvl.id ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                        Código
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStore({
                            ...store,
                            levels: store.levels.filter((x) => x.id !== lvl.id),
                          })
                        }
                        className="ml-auto rounded-lg border border-rose-700/60 bg-rose-900/30 p-1.5 text-rose-200 hover:bg-rose-800/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'plants' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {store.plants.length === 0 ? (
                <div className="col-span-full rounded-xl border border-amber-800/40 bg-stone-900/50 p-6 text-center text-sm text-amber-200/75">
                  Aún no has guardado plantas personalizadas. Crea una en el Laboratorio de Plantas.
                </div>
              ) : (
                store.plants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-emerald-700/50 bg-stone-900/80 p-3 shadow"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-emerald-600/50 bg-stone-950/70">
                        <PlantThumb plantId={p.id as PlantId} size={46} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-200 truncate">
                          <Sprout className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{p.name}</span>
                        </div>
                        <div className="text-[11px] text-stone-300">
                          {p.cost} Soles • {p.hp} HP • {p.damage} Daño
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onEditPlant(p);
                          onClose();
                        }}
                        className="rounded-lg border border-amber-600/60 bg-amber-700/30 p-1.5 text-amber-100 hover:bg-amber-700/50"
                        title="Editar"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(p.id, { plants: [p] })}
                        className="rounded-lg border border-sky-700/60 bg-sky-900/30 p-1.5 text-sky-200 hover:bg-sky-800/40"
                        title="Copiar código"
                      >
                        {copiedKey === p.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStore({
                            ...store,
                            plants: store.plants.filter((x) => x.id !== p.id),
                          })
                        }
                        className="rounded-lg border border-rose-700/60 bg-rose-900/30 p-1.5 text-rose-200 hover:bg-rose-800/50"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'zombies' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {store.zombies.length === 0 ? (
                <div className="col-span-full rounded-xl border border-amber-800/40 bg-stone-900/50 p-6 text-center text-sm text-amber-200/75">
                  Aún no has guardado zombis personalizados. Crea uno en la Fábrica de Zombis.
                </div>
              ) : (
                store.zombies.map((z) => (
                  <div
                    key={z.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-purple-700/50 bg-stone-900/80 p-3 shadow"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-purple-600/50 bg-stone-950/70">
                        <ZombieThumb enemyId={z.id as EnemyId} size={46} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-bold text-purple-200 truncate">
                          <Skull className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{z.name}</span>
                        </div>
                        <div className="text-[11px] text-stone-300">
                          {z.hp} HP • {z.speed} px/s • {z.eatDps} DPS
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onEditZombie(z);
                          onClose();
                        }}
                        className="rounded-lg border border-amber-600/60 bg-amber-700/30 p-1.5 text-amber-100 hover:bg-amber-700/50"
                        title="Editar"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(z.id, { zombies: [z] })}
                        className="rounded-lg border border-sky-700/60 bg-sky-900/30 p-1.5 text-sky-200 hover:bg-sky-800/40"
                        title="Copiar código"
                      >
                        {copiedKey === z.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStore({
                            ...store,
                            zombies: store.zombies.filter((x) => x.id !== z.id),
                          })
                        }
                        className="rounded-lg border border-rose-700/60 bg-rose-900/30 p-1.5 text-rose-200 hover:bg-rose-800/50"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'share' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-700/50 bg-stone-900/80 p-4">
                <h3 className="font-bold text-amber-200">Exportar Todo el Taller</h3>
                <p className="mt-1 text-xs text-stone-300">
                  Comparte tus niveles, plantas, zombis, fusiones, vestuarios y proyectiles como código PVZW2 o archivo .json.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        `pvz-v2026-taller-${new Date().toISOString().slice(0, 10)}.json`,
                        exportWorkshopBundleJson(store),
                      )
                    }
                    className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-500"
                  >
                    <Download className="h-4 w-4" />
                    Exportar Todo (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyCode('all', store)}
                    className="flex items-center gap-1.5 rounded-xl border border-sky-600/60 bg-sky-700/30 px-4 py-2 text-xs font-bold text-sky-100 hover:bg-sky-700/50"
                  >
                    {copiedKey === 'all' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    Exportar Todo (Código PVZW2)
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-700/50 bg-stone-900/80 p-4">
                <h3 className="font-bold text-emerald-200">Importar Niveles, Plantas o Zombis</h3>
                <p className="mt-1 text-xs text-stone-300">
                  Pega un código <code className="text-amber-300">PVZW2:...</code>, <code className="text-amber-300">PVZW1:...</code> o contenido JSON, o selecciona un archivo <code className="text-amber-300">.json</code>.
                </p>
                <textarea
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Pega aquí tu código PVZW2:..., PVZW1:... o JSON"
                  className="mt-2 w-full rounded-xl border border-stone-700 bg-stone-950 p-2.5 font-mono text-xs text-amber-100"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyImportedPayload(importText)}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    Importar desde Texto
                  </button>
                  <button
                    type="button"
                    onClick={() => jsonInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-xl border border-stone-600 bg-stone-800 px-4 py-2 text-xs font-bold text-amber-100 hover:bg-stone-700"
                  >
                    <Upload className="h-4 w-4" />
                    Cargar Archivo .json
                  </button>
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
