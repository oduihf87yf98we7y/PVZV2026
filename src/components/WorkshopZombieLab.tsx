import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Brush, Check, Plus, Save, Sparkles, Upload, Volume2 } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { drawCustomZombieDef } from '../game/renderCache';
import { useDeviceMode } from '../game/useDeviceMode';
import type { EnemyId } from '../game/types';
import {
  CustomWorkshopZombie,
  WorkshopZombieAccessory,
  WorkshopZombieCategory,
  WorkshopZombieMobility,
  WorkshopZombieOffense,
  WorkshopZombieSupport,
  ZombatarAura,
  ZombatarEyes,
  ZombatarFacialHair,
  ZombatarGlasses,
  ZombatarHair,
  ZombatarHandItem,
  ZombatarSkinTone,
  ZombatarSuit,
  ZombatarHat,
  ZombieDeathAnim,
  ZombieVoiceSound,
  createDefaultFusionConfig,
  createDefaultWorkshopZombie,
  createDefaultZombatarWardrobe,
} from '../game/workshopData';
import { ALL_ENEMIES_DB, SELECTABLE_ENEMY_ORDER } from '../game/zombiesData';
import { ModularFusionPanel } from './ModularFusionPanel';
import { ZombieThumb } from './SpriteThumb';

// Lazy-loaded ONLY on desktop/PC — never imported or rendered on mobile/touch devices
const LazySpriteEditorModal = lazy(() => import('./SpriteEditorModal'));

interface WorkshopZombieLabProps {
  initialZombie?: CustomWorkshopZombie | null;
  onSaveZombie: (zombie: CustomWorkshopZombie) => void;
}

function cloneZombieDraft(z: CustomWorkshopZombie): CustomWorkshopZombie {
  return {
    ...z,
    fusion: createDefaultFusionConfig('zombie', z.fusion),
    zombatar: createDefaultZombatarWardrobe(z.zombatar),
    immunities: { ...z.immunities },
  };
}

export function WorkshopZombieLab({ initialZombie, onSaveZombie }: WorkshopZombieLabProps) {
  const device = useDeviceMode();
  const isMobile = device.isMobileUI || device.isTouchDevice;

  const [draft, setDraft] = useState<CustomWorkshopZombie>(() =>
    initialZombie ? cloneZombieDraft(initialZombie) : createDefaultWorkshopZombie(),
  );
  const [spriteSearch, setSpriteSearch] = useState('');
  const [showSpriteEditor, setShowSpriteEditor] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (initialZombie) {
      setDraft(cloneZombieDraft(initialZombie));
    }
  }, [initialZombie]);

  // Live 60 FPS animated zombie preview canvas (Zombatar + Fusion + SkinTone + Aura)
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const renderLoop = (now: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const grd = ctx.createLinearGradient(0, 0, 0, h);
          grd.addColorStop(0, '#1f1635');
          grd.addColorStop(0.65, '#2e1065');
          grd.addColorStop(1, '#1c1917');
          ctx.fillStyle = grd;
          ctx.fillRect(0, 0, w, h);

          const elapsed = (now - t0) / 1000;
          const walkPhase = elapsed * Math.max(1.5, draft.speed / 7.5);
          const effScale = Math.min(1.45, draft.scale * 1.15);

          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.ellipse(w / 2, h * 0.84, 34 * effScale, 10 * effScale, 0, 0, Math.PI * 2);
          ctx.fill();

          const def = ALL_ENEMIES_DB[draft.baseSpriteId];
          const baseSc = def?.isZomboss ? 0.62 : def?.isGargantuar ? 0.82 : 1.05;
          drawCustomZombieDef(ctx, draft, w / 2, h * 0.66, baseSc, {
            time: elapsed,
            walkPhase,
            hasArmor: (def?.armorHp ?? 0) > 0 || draft.armorHp > 0,
            armorRatio: 1,
            hasShield: Boolean(def?.shieldHp) || draft.shieldHp > 0,
            shieldRatio: 1,
            hasPole: draft.baseSpriteId === 'polevaulter',
          });
        }
      }
      raf = requestAnimationFrame(renderLoop);
    };
    raf = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(raf);
  }, [draft]);

  const filteredEnemyIds = useMemo(() => {
    const q = spriteSearch.trim().toLowerCase();
    const list = q
      ? SELECTABLE_ENEMY_ORDER.filter((id) => (ALL_ENEMIES_DB[id]?.name ?? id).toLowerCase().includes(q))
      : SELECTABLE_ENEMY_ORDER;
    return list.slice(0, 60);
  }, [spriteSearch]);

  const handleUploadPng = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (url.startsWith('data:image/')) {
        setDraft((p) => ({ ...p, spriteSource: 'custom_png', customSpriteDataUrl: url }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = () => {
    const num = (v: number, min: number, max: number, fallback: number) =>
      Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
    const saved: CustomWorkshopZombie = {
      ...draft,
      name: draft.name.trim() || 'Zombi del Taller',
      hp: Math.round(num(draft.hp, 100, 20000, 300)),
      armorHp: Math.round(num(draft.armorHp, 0, 15000, 0)),
      shieldHp: Math.round(num(draft.shieldHp, 0, 15000, 0)),
      speed: num(draft.speed, 8, 95, 22),
      eatDps: Math.round(num(draft.eatDps, 20, 1200, 100)),
      coinReward: Math.round(num(draft.coinReward, 0, 500, 10)),
      updatedAt: Date.now(),
    };
    setDraft(saved);
    onSaveZombie(saved);
    setSavedNotice(true);
    if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-2 min-[560px]:grid-cols-[198px_1fr] md:grid-cols-[255px_1fr] lg:grid-cols-[305px_1fr] sm:gap-3">
      {/* Left Pinned Preview + Quick Actions + Scrollable Base Picker */}
      <div className="flex min-h-0 flex-col gap-2 overflow-hidden rounded-2xl border border-purple-700/60 bg-stone-900/85 p-2 sm:p-3 shadow-lg">
        <div className="flex flex-col items-center shrink-0">
          <canvas
            ref={previewCanvasRef}
            width={220}
            height={145}
            className="w-full max-w-[175px] min-[560px]:max-w-full lg:max-w-[240px] aspect-[220/145] rounded-xl border-2 border-purple-600/60 shadow-inner"
          />
          <div className="mt-1.5 flex w-full items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDraft(createDefaultWorkshopZombie())}
              className="flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2 py-1 text-[11px] font-semibold text-stone-200 hover:bg-stone-700"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" /> Nuevo
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-lg bg-purple-600 px-2 py-1 text-[11px] font-bold text-white shadow hover:bg-purple-500 active:scale-95"
            >
              {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              {savedNotice ? '¡Listo!' : 'Guardar'}
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">

        {/* Strict PC-only Sprite Editor & PNG Upload */}
        {!isMobile && (
          <div className="space-y-1.5 rounded-xl border border-amber-700/50 bg-amber-950/35 p-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
              Estudio de Sprites (Exclusivo PC)
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setShowSpriteEditor(true)}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-500"
              >
                <Brush className="h-3.5 w-3.5" /> Abrir Editor
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1 rounded-lg border border-sky-600/60 bg-sky-700/30 px-2.5 py-1.5 text-xs font-bold text-sky-100 hover:bg-sky-700/50"
              >
                <Upload className="h-3.5 w-3.5" /> PNG
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/*"
                onChange={handleUploadPng}
                className="hidden"
              />
            </div>
            {draft.spriteSource === 'custom_png' && (
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, spriteSource: 'existing' }))}
                className="w-full rounded border border-stone-700 bg-stone-800 py-1 text-[11px] text-stone-300 hover:bg-stone-700"
              >
                Volver a usar sprite base
              </button>
            )}
          </div>
        )}

        {/* Base Sprite Picker (PC & Mobile) */}
        <div className="space-y-1.5">
          <div className="text-[11px] sm:text-xs font-bold text-purple-200">Sprite Base (287 enemigos)</div>
          <input
            type="text"
            value={spriteSearch}
            onChange={(e) => setSpriteSearch(e.target.value)}
            placeholder="Buscar sprite..."
            className="min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-amber-100"
          />
          <div className="grid max-h-28 sm:max-h-36 grid-cols-4 md:grid-cols-5 gap-1 overflow-y-auto rounded-lg border border-stone-800 bg-stone-950/70 p-1">
            {filteredEnemyIds.map((eid) => (
              <button
                key={eid}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    spriteSource: 'existing',
                    baseSpriteId: eid as EnemyId,
                  }))
                }
                title={ALL_ENEMIES_DB[eid]?.name ?? eid}
                className={`flex min-h-[36px] items-center justify-center rounded-lg border p-1 transition ${
                  draft.spriteSource === 'existing' && draft.baseSpriteId === eid
                    ? 'border-purple-400 bg-purple-700/40'
                    : 'border-stone-800 bg-stone-900/70 hover:border-amber-600/60'
                }`}
              >
                <ZombieThumb enemyId={eid} size={28} />
              </button>
            ))}
          </div>
        </div>

        {/* Visual Adjustments */}
        <div className="space-y-1.5 rounded-xl border border-stone-800 bg-stone-950/60 p-2 text-xs">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-purple-200">Tinte</span>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={draft.tintColor}
                onChange={(e) => setDraft((p) => ({ ...p, tintColor: e.target.value }))}
                className="h-7 w-7 cursor-pointer rounded border border-stone-700 bg-transparent"
              />
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.05}
                value={draft.tintStrength}
                onChange={(e) => setDraft((p) => ({ ...p, tintStrength: Number(e.target.value) }))}
                className="w-16 sm:w-20 accent-purple-500"
              />
            </div>
          </div>
          <label className="flex items-center justify-between gap-1.5">
            <span className="text-purple-200 whitespace-nowrap">Esc ({draft.scale.toFixed(1)}×)</span>
            <input
              type="range"
              min={0.7}
              max={1.8}
              step={0.05}
              value={draft.scale}
              onChange={(e) => setDraft((p) => ({ ...p, scale: Number(e.target.value) }))}
              className="w-20 sm:w-24 accent-purple-500"
            />
          </label>
          <label className="flex items-center justify-between gap-1.5">
            <span className="text-purple-200">Accesorio</span>
            <select
              value={draft.accessory}
              onChange={(e) => setDraft((p) => ({ ...p, accessory: e.target.value as WorkshopZombieAccessory }))}
              className="min-h-[34px] max-w-[115px] rounded border border-stone-700 bg-stone-900 px-1.5 py-1 text-xs text-amber-100"
            >
              <option value="none">Ninguno</option>
              <option value="cone">Cono</option>
              <option value="bucket">Cubeta</option>
              <option value="screen_door">Puerta Metálica</option>
              <option value="football_helmet">Casco Americano</option>
              <option value="flag">Bandera de Oleada</option>
              <option value="glow_aura">Aura Eléctrica</option>
            </select>
          </label>
        </div>
        </div>
      </div>

      {/* Right Scrollable Parameter Panels */}
      <div className="min-h-0 space-y-2 sm:space-y-3 overflow-y-auto overflow-x-hidden pr-0.5 sm:pr-1 pb-4">
        <div className="grid grid-cols-1 gap-2 rounded-2xl border border-purple-700/60 bg-stone-900/80 p-2.5 sm:p-3 sm:grid-cols-2">
          <label className="block text-xs">
            <span className="font-bold text-purple-300">Nombre del Zombi</span>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-sm text-amber-50"
            />
          </label>
          <label className="block text-xs">
            <span className="font-bold text-purple-300">Categoría</span>
            <select
              value={draft.category}
              onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value as WorkshopZombieCategory }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-sm text-amber-100"
            >
              <option value="basic">Básico</option>
              <option value="armored">Blindado</option>
              <option value="special">Especial</option>
              <option value="gargantuar">Zombistein / Gigante</option>
            </select>
          </label>
          <label className="block text-xs sm:col-span-2">
            <span className="font-bold text-purple-300">Descripción</span>
            <input
              type="text"
              value={draft.description}
              onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-xs text-amber-100"
            />
          </label>
        </div>

        {/* Zombatar-Style Layered Wardrobe */}
        <div
          data-testid="zombatar-wardrobe-panel"
          className="space-y-2.5 rounded-2xl border border-fuchsia-700/60 bg-stone-900/80 p-3 text-xs"
        >
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-fuchsia-300">
            <Sparkles className="h-4 w-4" />
            <span>Vestuario y Apariencia por Capas (Estilo Zombatar)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            <label className="block">
              <span className="text-fuchsia-200">Ropa / Traje</span>
              <select
                value={draft.zombatar?.suit ?? 'classic'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), suit: e.target.value as ZombatarSuit },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="none">Sin camisa</option>
                <option value="classic">Saco Clásico</option>
                <option value="tie">Traje + Corbata</option>
                <option value="sports">Camiseta Deportiva</option>
                <option value="medieval">Armadura Medieval</option>
                <option value="space">Traje Espacial</option>
                <option value="lab">Bata Laboratorio</option>
                <option value="pirate">Pirata</option>
                <option value="tactical">Chaleco Táctico</option>
              </select>
            </label>
            <div className="flex flex-col justify-between gap-1">
              <span className="text-fuchsia-200">Color Traje / Corbata</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  title="Color traje"
                  value={draft.zombatar?.suitColor ?? '#78350f'}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), suitColor: e.target.value },
                    }))
                  }
                  className="h-9 w-10 cursor-pointer rounded border border-stone-700 bg-transparent"
                />
                <input
                  type="color"
                  title="Color corbata"
                  value={draft.zombatar?.tieColor ?? '#dc2626'}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), tieColor: e.target.value },
                    }))
                  }
                  className="h-9 w-10 cursor-pointer rounded border border-stone-700 bg-transparent"
                />
              </div>
            </div>
            <label className="block">
              <span className="text-fuchsia-200">Peinado</span>
              <select
                value={draft.zombatar?.hair ?? 'bald'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), hair: e.target.value as ZombatarHair },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="bald">Calvo</option>
                <option value="mohawk">Mohicano</option>
                <option value="afro">Afro</option>
                <option value="crazy">Pelo Loco</option>
                <option value="ponytail">Cola de Caballo</option>
              </select>
            </label>
            <div className="flex flex-col justify-between gap-1">
              <span className="text-fuchsia-200">Color Pelo / Sombrero</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  title="Color pelo"
                  value={draft.zombatar?.hairColor ?? '#1c1917'}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), hairColor: e.target.value },
                    }))
                  }
                  className="h-9 w-10 cursor-pointer rounded border border-stone-700 bg-transparent"
                />
                <input
                  type="color"
                  title="Color sombrero"
                  value={draft.zombatar?.hatColor ?? '#f97316'}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), hatColor: e.target.value },
                    }))
                  }
                  className="h-9 w-10 cursor-pointer rounded border border-stone-700 bg-transparent"
                />
              </div>
            </div>

            <label className="block">
              <span className="text-fuchsia-200">Sombrero / Casco</span>
              <select
                value={draft.zombatar?.hat ?? 'none'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), hat: e.target.value as ZombatarHat },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="none">Ninguno</option>
                <option value="cone">Cono</option>
                <option value="bucket">Cubeta</option>
                <option value="tophat">Galera</option>
                <option value="cap">Gorra</option>
                <option value="football">Casco Fútbol</option>
                <option value="viking">Casco Vikingo</option>
                <option value="crown">Corona</option>
                <option value="bandana">Bandana</option>
              </select>
            </label>
            <label className="block">
              <span className="text-fuchsia-200">Ojos</span>
              <select
                value={draft.zombatar?.eyes ?? 'normal'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), eyes: e.target.value as ZombatarEyes },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="normal">Normales</option>
                <option value="red_glow">Rojos Brillantes</option>
                <option value="cyclops">Cíclope</option>
                <option value="bandaged">Vendados</option>
                <option value="laser">Láser</option>
              </select>
            </label>
            <label className="block">
              <span className="text-fuchsia-200">Gafas / Visor</span>
              <select
                value={draft.zombatar?.glasses ?? 'none'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    zombatar: {
                      ...createDefaultZombatarWardrobe(p.zombatar),
                      glasses: e.target.value as ZombatarGlasses,
                    },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="none">Sin gafas</option>
                <option value="sunglasses">Lentes de Sol</option>
                <option value="visor">Visor Futurista</option>
                <option value="monocle">Monóculo</option>
                <option value="eyepatch">Parche Pirata</option>
              </select>
            </label>
            <label className="block">
              <span className="text-fuchsia-200">Vello Facial</span>
              <select
                value={draft.zombatar?.facialHair ?? 'none'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    zombatar: {
                      ...createDefaultZombatarWardrobe(p.zombatar),
                      facialHair: e.target.value as ZombatarFacialHair,
                    },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="none">Ninguno</option>
                <option value="mustache">Bigote</option>
                <option value="long_beard">Barba Larga</option>
                <option value="goatee">Perilla</option>
              </select>
            </label>

            <label className="block">
              <span className="text-fuchsia-200">Objeto en Mano</span>
              <select
                value={draft.zombatar?.handItem ?? 'none'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    zombatar: {
                      ...createDefaultZombatarWardrobe(p.zombatar),
                      handItem: e.target.value as ZombatarHandItem,
                    },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="none">Ninguno</option>
                <option value="flag">Bandera</option>
                <option value="newspaper">Periódico</option>
                <option value="cane">Bastón</option>
                <option value="sword">Espada</option>
                <option value="sign">Cartel Personalizable</option>
                <option value="wrench">Llave Inglesa</option>
                <option value="bomb">Bomba</option>
              </select>
            </label>
            <label className="block">
              <span className="text-fuchsia-200">Tono de Piel</span>
              <select
                value={draft.zombatar?.skinTone ?? 'classic'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    zombatar: {
                      ...createDefaultZombatarWardrobe(p.zombatar),
                      skinTone: e.target.value as ZombatarSkinTone,
                    },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="classic">Verde Clásico</option>
                <option value="gray">Grisáceo</option>
                <option value="ice_blue">Azul Hielo</option>
                <option value="volcanic">Rojo Volcánico</option>
                <option value="gold">Dorado</option>
                <option value="ghost">Fantasma</option>
              </select>
            </label>
            <label className="block">
              <span className="text-fuchsia-200">Aura / Partículas</span>
              <select
                value={draft.zombatar?.auraFx ?? 'none'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), auraFx: e.target.value as ZombatarAura },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="none">Ninguna</option>
                <option value="fire">Fuego</option>
                <option value="ice">Hielo</option>
                <option value="poison">Veneno</option>
                <option value="lightning">Rayos</option>
                <option value="shadows">Sombras</option>
              </select>
            </label>
            <label className="block">
              <span className="text-fuchsia-200">Animación al Morir</span>
              <select
                value={draft.deathAnim ?? 'normal'}
                onChange={(e) => setDraft((p) => ({ ...p, deathAnim: e.target.value as ZombieDeathAnim }))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="normal">Caer normal</option>
                <option value="confetti">Explotar en confeti</option>
                <option value="ash">Desintegrarse en cenizas</option>
                <option value="smoke">Desaparecer en humo</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {draft.zombatar?.handItem === 'sign' && (
              <label className="block">
                <span className="text-amber-200">Texto del Cartel (máx. 20 car.)</span>
                <input
                  type="text"
                  maxLength={20}
                  value={draft.zombatar.signText}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      zombatar: { ...createDefaultZombatarWardrobe(p.zombatar), signText: e.target.value },
                    }))
                  }
                  className="mt-1 min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1 text-amber-100"
                />
              </label>
            )}
            <div className="flex items-end gap-1.5">
              <label className="block flex-1">
                <span className="text-fuchsia-200">Voz / Sonido (Aparecer y Morir)</span>
                <select
                  value={draft.voiceSound ?? 'normal'}
                  onChange={(e) => setDraft((p) => ({ ...p, voiceSound: e.target.value as ZombieVoiceSound }))}
                  className="mt-1 min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                >
                  <option value="normal">Normal</option>
                  <option value="deep">Grave / Jefe</option>
                  <option value="high">Agudo</option>
                  <option value="metallic">Metálico</option>
                  <option value="chicken">Gallina</option>
                  <option value="silent">Silencioso</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => soundEngine.playZombieVoice(draft.voiceSound ?? 'normal', 'spawn')}
                title="Probar voz"
                className="flex min-h-[36px] items-center justify-center rounded-lg border border-fuchsia-600/60 bg-fuchsia-700/30 px-2.5 text-fuchsia-100 hover:bg-fuchsia-700/50"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Modular Part Fusion */}
        <ModularFusionPanel
          kind="zombie"
          fusion={draft.fusion}
          onChange={(nextFusion) => setDraft((p) => ({ ...p, fusion: nextFusion }))}
        />

        {/* Combat Stats */}
        <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-3 sm:grid-cols-4 text-xs">
          <label className="block">
            <span className="font-bold text-rose-300">Vida Base (HP)</span>
            <input
              type="number"
              min={100}
              max={20000}
              step={50}
              value={draft.hp}
              onChange={(e) => setDraft((p) => ({ ...p, hp: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="font-bold text-amber-300">Armadura (HP)</span>
            <input
              type="number"
              min={0}
              max={15000}
              step={50}
              value={draft.armorHp}
              onChange={(e) => setDraft((p) => ({ ...p, armorHp: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="font-bold text-sky-300">Escudo (HP)</span>
            <input
              type="number"
              min={0}
              max={15000}
              step={50}
              value={draft.shieldHp}
              onChange={(e) => setDraft((p) => ({ ...p, shieldHp: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="font-bold text-emerald-300">Velocidad (px/s)</span>
            <input
              type="number"
              min={8}
              max={95}
              value={draft.speed}
              onChange={(e) => setDraft((p) => ({ ...p, speed: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="font-bold text-orange-300">Daño Mordida (DPS)</span>
            <input
              type="number"
              min={20}
              max={1200}
              step={10}
              value={draft.eatDps}
              onChange={(e) => setDraft((p) => ({ ...p, eatDps: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="font-bold text-yellow-300">Monedas al morir</span>
            <input
              type="number"
              min={0}
              max={500}
              step={5}
              value={draft.coinReward}
              onChange={(e) => setDraft((p) => ({ ...p, coinReward: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            />
          </label>
          <label className="block col-span-2">
            <span className="font-bold text-cyan-300">Hitbox ({draft.hitboxScale.toFixed(2)}×)</span>
            <input
              type="range"
              min={0.6}
              max={1.8}
              step={0.05}
              value={draft.hitboxScale}
              onChange={(e) => setDraft((p) => ({ ...p, hitboxScale: Number(e.target.value) }))}
              className="mt-2 w-full accent-cyan-400"
            />
          </label>
        </div>

        {/* Ability Modules */}
        <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-purple-700/60 bg-stone-900/80 p-3 sm:grid-cols-3 text-xs">
          <label className="block">
            <span className="font-bold text-purple-300">Módulo de Movilidad</span>
            <select
              value={draft.mobility}
              onChange={(e) => setDraft((p) => ({ ...p, mobility: e.target.value as WorkshopZombieMobility }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            >
              <option value="normal">Caminar normal</option>
              <option value="vault_first">Salta la 1ª planta</option>
              <option value="flying">Volador (Sobre plantas)</option>
              <option value="underground">Subterráneo (Excavador)</option>
              <option value="lane_switch_on_hit">Cambia de carril al recibir daño</option>
            </select>
          </label>
          <label className="block">
            <span className="font-bold text-purple-300">Módulo de Ataque</span>
            <select
              value={draft.offense}
              onChange={(e) => setDraft((p) => ({ ...p, offense: e.target.value as WorkshopZombieOffense }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            >
              <option value="normal_bite">Mordida estándar</option>
              <option value="instant_crush">Aplastamiento instantáneo</option>
              <option value="ranged_shot">Dispara proyectiles a distancia</option>
              <option value="steal_sun">Roba soles periódicamente</option>
              <option value="push_plant">Empuja plantas hacia atrás</option>
            </select>
          </label>
          <label className="block">
            <span className="font-bold text-purple-300">Módulo de Soporte</span>
            <select
              value={draft.support}
              onChange={(e) => setDraft((p) => ({ ...p, support: e.target.value as WorkshopZombieSupport }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            >
              <option value="none">Ninguno</option>
              <option value="summon_basics">Invoca zombis básicos</option>
              <option value="heal_allies">Cura a zombis cercanos</option>
              <option value="haste_lane">Acelera todo el carril</option>
              <option value="split_or_bomb_on_death">Explota / Se divide al morir</option>
            </select>
          </label>
        </div>

        {/* Immunities + Save */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-3 sm:flex-row sm:items-end text-xs">
          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-amber-300">Inmunidades y Defensas</div>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.immunities.iceImmune}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, immunities: { ...p.immunities, iceImmune: e.target.checked } }))
                  }
                  className="accent-cyan-400"
                />
                <span>Inmune al hielo</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.immunities.poisonImmune}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, immunities: { ...p.immunities, poisonImmune: e.target.checked } }))
                  }
                  className="accent-purple-400"
                />
                <span>Inmune al veneno</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.immunities.knockbackImmune}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, immunities: { ...p.immunities, knockbackImmune: e.target.checked } }))
                  }
                  className="accent-amber-400"
                />
                <span>Inmune a empuje</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.immunities.frontalShield}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, immunities: { ...p.immunities, frontalShield: e.target.checked } }))
                  }
                  className="accent-sky-400"
                />
                <span>Escudo frontal</span>
              </label>
            </div>
            <label className="flex items-center gap-2">
              <span className="text-orange-300">Resistencia fuego ({draft.immunities.fireResistPct}%)</span>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                value={draft.immunities.fireResistPct}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    immunities: { ...p.immunities, fireResistPct: Number(e.target.value) },
                  }))
                }
                className="w-32 accent-orange-500"
              />
            </label>
          </div>
          <button
            type="button"
            data-testid="workshop-save-zombie-btn"
            onClick={handleSave}
            className="flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-2 text-sm font-bold text-white shadow-lg transition hover:bg-purple-500 active:scale-95"
          >
            {savedNotice ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {savedNotice ? '¡Zombi Guardado!' : 'Guardar Zombi'}
          </button>
        </div>
      </div>

      {/* PC-Only Lazy Sprite Editor Modal */}
      {!isMobile && showSpriteEditor && (
        <Suspense fallback={null}>
          <LazySpriteEditorModal
            mode="zombie"
            initialDataUrl={draft.spriteSource === 'custom_png' ? draft.customSpriteDataUrl : undefined}
            onClose={() => setShowSpriteEditor(false)}
            onSave={(dataUrl) => {
              setDraft((p) => ({ ...p, spriteSource: 'custom_png', customSpriteDataUrl: dataUrl }));
              setShowSpriteEditor(false);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
