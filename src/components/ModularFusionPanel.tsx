import { useMemo, useState } from 'react';
import { Layers, RotateCcw } from 'lucide-react';
import { PLANT_ORDER, PLANTS_DB } from '../game/plantsData';
import type { EnemyId, PlantId } from '../game/types';
import {
  ModularFusionConfig,
  ModularPartSlot,
  createDefaultFusionConfig,
} from '../game/workshopData';
import { ALL_ENEMIES_DB, SELECTABLE_ENEMY_ORDER } from '../game/zombiesData';
import { PlantThumb, ZombieThumb } from './SpriteThumb';

type SlotKey = 'head' | 'eyes' | 'arms' | 'base';

const SLOT_META: Array<{ key: SlotKey; label: string; hint: string }> = [
  { key: 'head', label: 'Cabeza / Cuerpo', hint: 'Parte superior superpuesta' },
  { key: 'eyes', label: 'Ojos / Expresión', hint: 'Mirada o rasgo facial' },
  { key: 'arms', label: 'Brazos / Arma', hint: 'Hojas, guantes o arma trasera' },
  { key: 'base', label: 'Base / Tallo', hint: 'Soporte inferior o patas' },
];

interface ModularFusionPanelProps {
  kind: 'plant' | 'zombie';
  fusion: ModularFusionConfig | undefined;
  onChange: (next: ModularFusionConfig) => void;
}

export function ModularFusionPanel({ kind, fusion, onChange }: ModularFusionPanelProps) {
  const [activeSlot, setActiveSlot] = useState<SlotKey>('head');
  const [search, setSearch] = useState('');

  const normalized = useMemo(() => createDefaultFusionConfig(kind, fusion), [kind, fusion]);
  const slot: ModularPartSlot = normalized[activeSlot]!;

  const updateSlot = (patch: Partial<ModularPartSlot>) => {
    onChange({
      ...normalized,
      [activeSlot]: {
        ...slot,
        ...patch,
      },
    });
  };

  const resetSlot = () => {
    const def = createDefaultFusionConfig(kind)[activeSlot]!;
    onChange({
      ...normalized,
      [activeSlot]: def,
    });
  };

  const filteredIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (kind === 'plant') {
      const list = q
        ? PLANT_ORDER.filter((id) => (PLANTS_DB[id]?.name ?? id).toLowerCase().includes(q))
        : PLANT_ORDER;
      return list.slice(0, 48);
    }
    const list = q
      ? SELECTABLE_ENEMY_ORDER.filter((id) => (ALL_ENEMIES_DB[id]?.name ?? id).toLowerCase().includes(q))
      : SELECTABLE_ENEMY_ORDER;
    return list.slice(0, 48);
  }, [kind, search]);

  const accentBorder = kind === 'plant' ? 'border-emerald-700/60' : 'border-purple-700/60';
  const accentText = kind === 'plant' ? 'text-emerald-300' : 'text-purple-300';

  return (
    <div className={`space-y-2 rounded-2xl border ${accentBorder} bg-stone-900/80 p-2.5 sm:p-3 text-xs`}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className={`flex items-center gap-1.5 font-bold uppercase tracking-wider ${accentText}`}>
          <Layers className="h-4 w-4 shrink-0" />
          <span>Fusión Modular por Partes</span>
        </div>
        <button
          type="button"
          onClick={resetSlot}
          className="flex min-h-[36px] items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1 text-[11px] font-semibold text-stone-300 hover:bg-stone-700"
        >
          <RotateCcw className="h-3 w-3" /> Restablecer
        </button>
      </div>

      {/* 4 Layer Tabs */}
      <div className="grid grid-cols-2 gap-1.5 min-[540px]:grid-cols-4">
        {SLOT_META.map((m) => {
          const isEnabled = Boolean(normalized[m.key]?.enabled);
          const selected = activeSlot === m.key;
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => setActiveSlot(m.key)}
              className={`flex min-h-[38px] items-center justify-between gap-1 rounded-xl border px-2 py-1 text-left text-[11px] font-bold transition ${
                selected
                  ? kind === 'plant'
                    ? 'border-emerald-400 bg-emerald-700/35 text-emerald-50'
                    : 'border-purple-400 bg-purple-700/35 text-purple-50'
                  : 'border-stone-700 bg-stone-950/70 text-stone-300 hover:border-stone-500'
              }`}
            >
              <span className="truncate">{m.label}</span>
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  isEnabled ? 'bg-amber-400 shadow-[0_0_6px_#fbbf24]' : 'bg-stone-700'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Active Slot Controls */}
      <div className="space-y-2 rounded-xl border border-stone-800 bg-stone-950/65 p-2 sm:p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <label className="flex min-h-[36px] cursor-pointer items-center gap-2 font-bold text-amber-200">
            <input
              type="checkbox"
              checked={slot.enabled}
              onChange={(e) => updateSlot({ enabled: e.target.checked })}
              className="h-4 w-4 accent-amber-400"
            />
            <span>Activar: {SLOT_META.find((m) => m.key === activeSlot)?.label}</span>
          </label>
          <span className="text-[11px] text-stone-400 truncate max-w-full">
            Origen:{' '}
            <strong className="text-amber-300">
              {kind === 'plant'
                ? PLANTS_DB[slot.sourceId as PlantId]?.name ?? slot.sourceId
                : ALL_ENEMIES_DB[slot.sourceId as EnemyId]?.name ?? slot.sourceId}
            </strong>
          </span>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={kind === 'plant' ? 'Buscar planta para fusionar...' : 'Buscar zombi para fusionar...'}
          className="min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-xs text-amber-100"
        />

        <div className="grid max-h-28 grid-cols-5 gap-1 overflow-y-auto rounded-lg border border-stone-800 bg-stone-900/70 p-1 sm:grid-cols-6 md:grid-cols-8">
          {filteredIds.map((id) => {
            const active = slot.sourceId === id;
            const title =
              kind === 'plant'
                ? PLANTS_DB[id as PlantId]?.name ?? id
                : ALL_ENEMIES_DB[id as EnemyId]?.name ?? id;
            return (
              <button
                key={id}
                type="button"
                title={title}
                onClick={() => updateSlot({ sourceId: id, enabled: true })}
                className={`flex min-h-[38px] items-center justify-center rounded-lg border p-1 transition ${
                  active
                    ? 'border-amber-400 bg-amber-600/30'
                    : 'border-stone-800 bg-stone-950/70 hover:border-stone-600'
                }`}
              >
                {kind === 'plant' ? (
                  <PlantThumb plantId={id as PlantId} size={26} />
                ) : (
                  <ZombieThumb enemyId={id as EnemyId} size={26} />
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-1.5 pt-1 sm:grid-cols-2">
          <label className="flex min-h-[32px] items-center justify-between gap-2">
            <span className="text-stone-300 whitespace-nowrap">X ({slot.offsetX}px)</span>
            <input
              type="range"
              min={-32}
              max={32}
              step={1}
              value={slot.offsetX}
              onChange={(e) => updateSlot({ offsetX: Number(e.target.value) })}
              className="w-24 sm:w-28 accent-amber-400"
            />
          </label>
          <label className="flex min-h-[32px] items-center justify-between gap-2">
            <span className="text-stone-300 whitespace-nowrap">Y ({slot.offsetY}px)</span>
            <input
              type="range"
              min={-32}
              max={32}
              step={1}
              value={slot.offsetY}
              onChange={(e) => updateSlot({ offsetY: Number(e.target.value) })}
              className="w-24 sm:w-28 accent-amber-400"
            />
          </label>
          <label className="flex min-h-[32px] items-center justify-between gap-2">
            <span className="text-stone-300 whitespace-nowrap">Escala ({slot.scale.toFixed(2)}×)</span>
            <input
              type="range"
              min={0.5}
              max={1.6}
              step={0.05}
              value={slot.scale}
              onChange={(e) => updateSlot({ scale: Number(e.target.value) })}
              className="w-24 sm:w-28 accent-amber-400"
            />
          </label>
          <div className="flex min-h-[32px] items-center justify-between gap-2">
            <span className="text-stone-300">Tinte</span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={slot.tintColor}
                onChange={(e) => updateSlot({ tintColor: e.target.value })}
                className="h-7 w-8 cursor-pointer rounded border border-stone-700 bg-transparent"
              />
              <input
                type="range"
                min={0}
                max={0.9}
                step={0.05}
                value={slot.tintStrength}
                onChange={(e) => updateSlot({ tintStrength: Number(e.target.value) })}
                className="w-16 sm:w-20 accent-amber-400"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
