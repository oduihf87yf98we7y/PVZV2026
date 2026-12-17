import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Brush, Check, Crosshair, Plus, Save, Sparkles, Swords, Upload, Volume2 } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { PLANT_ORDER, PLANTS_DB } from '../game/plantsData';
import { drawCustomPlantDef } from '../game/renderCache';
import { drawZombieSprite } from '../game/renderZombies';
import { useDeviceMode } from '../game/useDeviceMode';
import type { PlantId } from '../game/types';
import {
  CustomWorkshopPlant,
  MeleeImpactFx,
  PlantAccessoryKind,
  PlantEyeExpression,
  PlantPotKind,
  PlantShootSound,
  ProjectileTrailFx,
  SeedCardRarity,
  WorkshopAttackPattern,
  WorkshopPassiveFx,
  WorkshopPlantFoodFx,
  WorkshopPlantType,
  WorkshopProjectileKind,
  createDefaultCustomProjectile,
  createDefaultFusionConfig,
  createDefaultPlantWardrobe,
  createDefaultWorkshopPlant,
} from '../game/workshopData';
import { ModularFusionPanel } from './ModularFusionPanel';
import { PlantThumb } from './SpriteThumb';

// Lazy-loaded ONLY on desktop/PC — never imported or rendered on mobile/touch devices
const LazySpriteEditorModal = lazy(() => import('./SpriteEditorModal'));

interface WorkshopPlantLabProps {
  initialPlant?: CustomWorkshopPlant | null;
  onSavePlant: (plant: CustomWorkshopPlant) => void;
}

function clonePlantDraft(p: CustomWorkshopPlant): CustomWorkshopPlant {
  return {
    ...p,
    fusion: createDefaultFusionConfig('plant', p.fusion),
    wardrobe: createDefaultPlantWardrobe(p.wardrobe),
    customProjectile: createDefaultCustomProjectile(p.customProjectile),
    onHitEffects: { ...p.onHitEffects },
    economy: { ...p.economy },
  };
}

export function WorkshopPlantLab({ initialPlant, onSavePlant }: WorkshopPlantLabProps) {
  const device = useDeviceMode();
  const isMobile = device.isMobileUI || device.isTouchDevice;

  const [draft, setDraft] = useState<CustomWorkshopPlant>(() =>
    initialPlant ? clonePlantDraft(initialPlant) : createDefaultWorkshopPlant(),
  );
  const [spriteSearch, setSpriteSearch] = useState('');
  const [spriteEditorTab, setSpriteEditorTab] = useState<'sprite' | 'projectile'>('sprite');
  const [showSpriteEditor, setShowSpriteEditor] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [previewAttackPulse, setPreviewAttackPulse] = useState(0);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const savedTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (initialPlant) {
      setDraft(clonePlantDraft(initialPlant));
    }
  }, [initialPlant]);

  // Live 60 FPS animated plant preview canvas (with Fusion, Wardrobe, Melee dummy, and Shot preview)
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

          // Warm lawn backdrop in preview
          const grd = ctx.createLinearGradient(0, 0, 0, h);
          grd.addColorStop(0, '#1e3a2f');
          grd.addColorStop(0.62, '#14532d');
          grd.addColorStop(1, '#166534');
          ctx.fillStyle = grd;
          ctx.fillRect(0, 0, w, h);

          const isMelee = draft.attackPattern === 'melee';
          const plantX = isMelee ? w * 0.36 : w * 0.5;
          const plantY = h * 0.58;

          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.ellipse(plantX, h * 0.79, 34 * draft.scale, 10 * draft.scale, 0, 0, Math.PI * 2);
          ctx.fill();

          const elapsed = (now - t0) / 1000;
          const autoCycle = Math.max(0.35, draft.attackInterval);
          const phaseInCycle = (elapsed % autoCycle) / autoCycle;
          const autoPulse = phaseInCycle < 0.22 ? 1 - phaseInCycle / 0.22 : 0;
          const activeAnim = Math.max(previewAttackPulse, draft.attackPattern !== 'none' ? autoPulse : 0);

          if (isMelee) {
            const dummyX = w * 0.78 + (activeAnim > 0.2 ? 5 * activeAnim : 0);
            drawZombieSprite(ctx, 'basic', dummyX, h * 0.64, 0.85, {
              time: elapsed,
              walkPhase: elapsed * 1.4,
              hitFlash: activeAnim > 0.35,
            });
          }

          drawCustomPlantDef(ctx, draft, plantX, plantY, 1.38, {
            time: elapsed,
            armed: true,
            grown: true,
            attackAnim: activeAnim,
          });

          if (isMelee && activeAnim > 0.1) {
            const fx = draft.meleeImpactFx ?? 'punch';
            const dir = draft.meleeDirection === 'back' ? -1 : 1;
            const impactX = plantX + 46 * dir;
            ctx.save();
            ctx.globalAlpha = Math.min(1, activeAnim);
            ctx.strokeStyle = fx === 'slash' ? '#38bdf8' : fx === 'shockwave' ? '#f59e0b' : '#fde047';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(impactX, plantY - 4, (12 + (1 - activeAnim) * 18) * (draft.meleeRangeTiles ?? 1.5) * 0.75, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          } else if (!isMelee && draft.attackPattern !== 'none' && draft.damage > 0) {
            const travel = ((elapsed % autoCycle) / autoCycle);
            const px = plantX + 26 + travel * (w - plantX - 20);
            const py = plantY - 12;
            const pScale = draft.projectileScale ?? 1;
            ctx.save();
            ctx.fillStyle = draft.projectileColor || '#4ade80';
            ctx.beginPath();
            ctx.arc(px, py, 6.5 * pScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      raf = requestAnimationFrame(renderLoop);
    };
    raf = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(raf);
  }, [draft, previewAttackPulse]);

  const filteredPlantIds = useMemo(() => {
    const q = spriteSearch.trim().toLowerCase();
    const list = q
      ? PLANT_ORDER.filter((id) => (PLANTS_DB[id]?.name ?? id).toLowerCase().includes(q))
      : PLANT_ORDER;
    return list.slice(0, 60);
  }, [spriteSearch]);

  const handleUploadPng = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (url.startsWith('data:image/')) {
        setDraft((prev) => ({ ...prev, spriteSource: 'custom_png', customSpriteDataUrl: url }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = () => {
    const num = (v: number, min: number, max: number, fallback: number) =>
      Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
    const saved: CustomWorkshopPlant = {
      ...draft,
      name: draft.name.trim() || 'Planta del Taller',
      cost: Math.round(num(draft.cost, 0, 1000, 100)),
      recharge: num(draft.recharge, 1, 60, 7.5),
      hp: Math.round(num(draft.hp, 50, 10000, 300)),
      damage: Math.round(num(draft.damage, 0, 5000, 20)),
      attackInterval: num(draft.attackInterval, 0.25, 15, 1.4),
      burstCount: Math.round(num(draft.burstCount, 1, 6, 1)),
      updatedAt: Date.now(),
    };
    setDraft(saved);
    onSavePlant(saved);
    setSavedNotice(true);
    if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-2 min-[560px]:grid-cols-[198px_1fr] md:grid-cols-[255px_1fr] lg:grid-cols-[305px_1fr] sm:gap-3">
      {/* Left Pinned Preview + Quick Actions + Scrollable Base Picker */}
      <div className="flex min-h-0 flex-col gap-2 overflow-hidden rounded-2xl border border-amber-700/60 bg-stone-900/85 p-2 sm:p-3 shadow-lg">
        <div className="flex flex-col items-center shrink-0">
          <canvas
            ref={previewCanvasRef}
            width={220}
            height={145}
            className="w-full max-w-[175px] min-[560px]:max-w-full lg:max-w-[240px] aspect-[220/145] rounded-xl border-2 border-emerald-600/60 shadow-inner"
          />
          <div className="mt-1.5 grid w-full grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => {
                setPreviewAttackPulse(1);
                if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
                pulseTimerRef.current = window.setTimeout(() => setPreviewAttackPulse(0), 220);
              }}
              className="flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-amber-600/60 bg-amber-700/30 px-1.5 py-1 text-[11px] font-bold text-amber-100 hover:bg-amber-700/50"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" /> Anim.
            </button>
            <button
              type="button"
              onClick={() => setDraft(createDefaultWorkshopPlant())}
              className="flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-1.5 py-1 text-[11px] font-semibold text-stone-200 hover:bg-stone-700"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" /> Nueva
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex min-h-[36px] items-center justify-center gap-1 rounded-lg bg-emerald-600 px-1.5 py-1 text-[11px] font-bold text-white shadow transition hover:bg-emerald-500 active:scale-95"
            >
              {savedNotice ? <Check className="h-3.5 w-3.5 shrink-0" /> : <Save className="h-3.5 w-3.5 shrink-0" />}
              {savedNotice ? 'OK' : 'Guardar'}
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">

        {/* Strict PC-only Sprite & Projectile Editor + PNG Upload */}
        {!isMobile && (
          <div className="space-y-1.5 rounded-xl border border-amber-700/50 bg-amber-950/35 p-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
              Estudio de Sprites (Exclusivo PC)
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSpriteEditorTab('sprite');
                  setShowSpriteEditor(true);
                }}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-500"
              >
                <Brush className="h-3.5 w-3.5" /> Sprite
              </button>
              <button
                type="button"
                data-testid="open-projectile-editor-btn"
                onClick={() => {
                  setSpriteEditorTab('projectile');
                  setShowSpriteEditor(true);
                }}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-cyan-500"
              >
                <Crosshair className="h-3.5 w-3.5" /> Proyectil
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
          <div className="text-[11px] sm:text-xs font-bold text-amber-200">Sprite Base (185 plantas)</div>
          <input
            type="text"
            value={spriteSearch}
            onChange={(e) => setSpriteSearch(e.target.value)}
            placeholder="Buscar sprite..."
            className="min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-xs text-amber-100"
          />
          <div className="grid max-h-28 sm:max-h-36 grid-cols-4 md:grid-cols-5 gap-1 overflow-y-auto rounded-lg border border-stone-800 bg-stone-950/70 p-1">
            {filteredPlantIds.map((pid) => (
              <button
                key={pid}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    spriteSource: 'existing',
                    baseSpriteId: pid as PlantId,
                  }))
                }
                title={PLANTS_DB[pid]?.name ?? pid}
                className={`flex min-h-[36px] items-center justify-center rounded-lg border p-1 transition ${
                  draft.spriteSource === 'existing' && draft.baseSpriteId === pid
                    ? 'border-emerald-400 bg-emerald-700/40'
                    : 'border-stone-800 bg-stone-900/70 hover:border-amber-600/60'
                }`}
              >
                <PlantThumb plantId={pid} size={28} />
              </button>
            ))}
          </div>
        </div>

        {/* Visual Adjustments */}
        <div className="space-y-1.5 rounded-xl border border-stone-800 bg-stone-950/60 p-2 text-xs">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-amber-200">Tinte</span>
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
                className="w-16 sm:w-20 accent-emerald-500"
              />
            </div>
          </div>
          <label className="flex items-center justify-between gap-1.5">
            <span className="text-amber-200 whitespace-nowrap">Esc ({draft.scale.toFixed(1)}×)</span>
            <input
              type="range"
              min={0.6}
              max={1.5}
              step={0.05}
              value={draft.scale}
              onChange={(e) => setDraft((p) => ({ ...p, scale: Number(e.target.value) }))}
              className="w-20 sm:w-24 accent-emerald-500"
            />
          </label>
          <label className="flex items-center justify-between gap-1.5">
            <span className="text-amber-200 whitespace-nowrap">Luz ({draft.brightness.toFixed(1)}×)</span>
            <input
              type="range"
              min={0.6}
              max={1.5}
              step={0.05}
              value={draft.brightness}
              onChange={(e) => setDraft((p) => ({ ...p, brightness: Number(e.target.value) }))}
              className="w-20 sm:w-24 accent-emerald-500"
            />
          </label>
          <label className="flex items-center justify-between gap-1.5">
            <span className="text-amber-200">Aura</span>
            <select
              value={draft.passiveFx}
              onChange={(e) => setDraft((p) => ({ ...p, passiveFx: e.target.value as WorkshopPassiveFx }))}
              className="min-h-[34px] max-w-[115px] rounded border border-stone-700 bg-stone-900 px-1.5 py-1 text-xs text-amber-100"
            >
              <option value="none">Ninguna</option>
              <option value="glow">Brillo Solar</option>
              <option value="fire">Fuego</option>
              <option value="ice">Hielo</option>
              <option value="poison">Veneno</option>
              <option value="electric">Eléctrica</option>
            </select>
          </label>
        </div>
        </div>
      </div>

      {/* Right Scrollable Parameter Panels */}
      <div className="min-h-0 space-y-2 sm:space-y-3 overflow-y-auto overflow-x-hidden pr-0.5 sm:pr-1 pb-4">
        {/* Identity */}
        <div className="grid grid-cols-1 gap-2 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-2.5 sm:p-3 sm:grid-cols-2">
          <label className="block text-xs">
            <span className="font-bold text-amber-300">Nombre de la Planta</span>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-sm text-amber-50"
            />
          </label>
          <label className="block text-xs">
            <span className="font-bold text-amber-300">Rol / Subtítulo</span>
            <input
              type="text"
              value={draft.subtitle}
              onChange={(e) => setDraft((p) => ({ ...p, subtitle: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-sm text-amber-50"
            />
          </label>
          <label className="block text-xs sm:col-span-2">
            <span className="font-bold text-amber-300">Descripción del Almanaque</span>
            <input
              type="text"
              value={draft.description}
              onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-xs text-amber-100"
            />
          </label>
        </div>

        {/* Core Stats */}
        <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-emerald-700/50 bg-stone-900/80 p-3 sm:grid-cols-4 text-xs">
          <label className="block">
            <span className="font-bold text-emerald-300">Costo (Soles)</span>
            <input
              type="number"
              min={0}
              max={1000}
              step={25}
              value={draft.cost}
              onChange={(e) => setDraft((p) => ({ ...p, cost: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="font-bold text-emerald-300">Recarga (s)</span>
            <input
              type="number"
              min={1}
              max={60}
              step={0.5}
              value={draft.recharge}
              onChange={(e) => setDraft((p) => ({ ...p, recharge: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="font-bold text-emerald-300">Vida (HP)</span>
            <input
              type="number"
              min={50}
              max={10000}
              step={50}
              value={draft.hp}
              onChange={(e) => setDraft((p) => ({ ...p, hp: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="font-bold text-emerald-300">Tipo</span>
            <select
              value={draft.plantType}
              onChange={(e) => setDraft((p) => ({ ...p, plantType: e.target.value as WorkshopPlantType }))}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            >
              <option value="attacker">Atacante</option>
              <option value="producer">Productora</option>
              <option value="wall">Muro / Escudo</option>
              <option value="aquatic">Acuática (Anfibia)</option>
              <option value="instant">Instantánea (Explosiva)</option>
              <option value="outer">Exterior (Sobre otra)</option>
              <option value="ground">Terrestre</option>
            </select>
          </label>
        </div>

        {/* Vestuario por Capas de Planta */}
        <div className="space-y-2.5 rounded-2xl border border-lime-700/50 bg-stone-900/80 p-3 text-xs">
          <div className="font-bold uppercase tracking-wider text-lime-300">Vestuario de Planta por Capas</div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <label className="block">
              <span className="text-amber-200">Maceta / Base</span>
              <select
                value={draft.wardrobe?.pot ?? 'none'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    wardrobe: { ...createDefaultPlantWardrobe(p.wardrobe), pot: e.target.value as PlantPotKind },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="none">Ninguna</option>
                <option value="wood">Madera</option>
                <option value="ice">Hielo</option>
                <option value="lava">Lava</option>
              </select>
            </label>
            <label className="block">
              <span className="text-amber-200">Ojos / Expresión</span>
              <select
                value={draft.wardrobe?.eyes ?? 'default'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    wardrobe: {
                      ...createDefaultPlantWardrobe(p.wardrobe),
                      eyes: e.target.value as PlantEyeExpression,
                    },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="default">Originales</option>
                <option value="happy">Alegres</option>
                <option value="angry">Enojados</option>
                <option value="determined">Decididos</option>
                <option value="laser">Brillantes / Láser</option>
                <option value="sunglasses">Lentes de Sol</option>
                <option value="mask">Antifaz</option>
                <option value="thick_brows">Cejas Gruesas</option>
              </select>
            </label>
            <label className="block">
              <span className="text-amber-200">Accesorio / Ropa</span>
              <select
                value={draft.wardrobe?.accessory ?? 'none'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    wardrobe: {
                      ...createDefaultPlantWardrobe(p.wardrobe),
                      accessory: e.target.value as PlantAccessoryKind,
                    },
                  }))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="none">Ninguno</option>
                <option value="cap">Gorra</option>
                <option value="helmet">Casco Militar</option>
                <option value="crown">Corona</option>
                <option value="scarf">Bufanda</option>
                <option value="cape">Capa Superhéroe</option>
                <option value="mustache">Bigote</option>
                <option value="ninja_band">Cinta Ninja</option>
                <option value="elemental_aura">Aura Elemental</option>
              </select>
            </label>
            <div className="flex flex-col justify-between gap-1">
              <span className="text-amber-200">Color Accesorio / Tinte</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  title="Color de accesorio"
                  value={draft.wardrobe?.accessoryColor ?? '#f59e0b'}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      wardrobe: { ...createDefaultPlantWardrobe(p.wardrobe), accessoryColor: e.target.value },
                    }))
                  }
                  className="h-9 w-10 cursor-pointer rounded border border-stone-700 bg-transparent"
                />
                <input
                  type="color"
                  title="Tinte cabeza"
                  value={draft.wardrobe?.headTint ?? '#4ade80'}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      wardrobe: {
                        ...createDefaultPlantWardrobe(p.wardrobe),
                        headTint: e.target.value,
                        headTintStrength: Math.max(0.25, p.wardrobe?.headTintStrength ?? 0.3),
                      },
                    }))
                  }
                  className="h-9 w-10 cursor-pointer rounded border border-stone-700 bg-transparent"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Modular Part Fusion */}
        <ModularFusionPanel
          kind="plant"
          fusion={draft.fusion}
          onChange={(nextFusion) => setDraft((p) => ({ ...p, fusion: nextFusion }))}
        />

        {/* Attack, Melee & Projectile Customization */}
        <div className="space-y-2.5 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold uppercase tracking-wider text-amber-300">
              Ataque, Cuerpo a Cuerpo y Proyectiles
            </div>
            {draft.attackPattern === 'melee' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-200">
                <Swords className="h-3.5 w-3.5" /> Modo Melee Activo
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            <label className="block">
              <span className="text-amber-200">Patrón</span>
              <select
                data-testid="plant-attack-pattern-select"
                value={draft.attackPattern}
                onChange={(e) => setDraft((p) => ({ ...p, attackPattern: e.target.value as WorkshopAttackPattern }))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              >
                <option value="none">Sin ataque</option>
                <option value="straight">Recto</option>
                <option value="lobbed">Catapulta (Arco)</option>
                <option value="melee">Cuerpo a cuerpo (Melee)</option>
                <option value="piercing">Láser perforante</option>
                <option value="area_3x3">Área 3×3</option>
                <option value="all_dirs">Todas direcciones</option>
                <option value="boomerang">Búmeran</option>
              </select>
            </label>
            <label className="block">
              <span className="text-amber-200">Proyectil</span>
              <select
                value={draft.projectileKind}
                disabled={draft.attackPattern === 'melee'}
                onChange={(e) => setDraft((p) => ({ ...p, projectileKind: e.target.value as WorkshopProjectileKind }))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100 disabled:opacity-45"
              >
                <option value="pea">Guisante</option>
                <option value="fire_pea">Guisante Ígneo</option>
                <option value="snow_pea">Guisante Helado</option>
                <option value="spore">Espora</option>
                <option value="laser">Rayo Láser</option>
                <option value="star">Estrella</option>
                <option value="melon">Melón</option>
                <option value="boomerang">Búmeran</option>
              </select>
            </label>
            <label className="block">
              <span className="text-amber-200">{draft.attackPattern === 'melee' ? 'Daño por golpe' : 'Daño'}</span>
              <input
                type="number"
                min={0}
                max={5000}
                value={draft.damage}
                onChange={(e) => setDraft((p) => ({ ...p, damage: Number(e.target.value) }))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              />
            </label>
            <label className="block">
              <span className="text-amber-200">Cadencia (s)</span>
              <input
                type="number"
                min={0.25}
                max={15}
                step={0.1}
                value={draft.attackInterval}
                onChange={(e) => setDraft((p) => ({ ...p, attackInterval: Number(e.target.value) }))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              />
            </label>
            <label className="block">
              <span className="text-amber-200">Disparos (1–6)</span>
              <input
                type="number"
                min={1}
                max={6}
                disabled={draft.attackPattern === 'melee'}
                value={draft.burstCount}
                onChange={(e) => setDraft((p) => ({ ...p, burstCount: Number(e.target.value) }))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100 disabled:opacity-45"
              />
            </label>
          </div>

          {/* Dedicated Melee Subpanel */}
          {draft.attackPattern === 'melee' ? (
            <div
              data-testid="melee-config-panel"
              className="grid grid-cols-1 gap-2.5 rounded-xl border border-rose-600/60 bg-rose-950/30 p-2.5 sm:grid-cols-4"
            >
              <label className="block">
                <span className="font-bold text-rose-200">
                  Alcance ({(draft.meleeRangeTiles ?? 1.5).toFixed(2)} casillas)
                </span>
                <input
                  type="range"
                  min={1}
                  max={2}
                  step={0.25}
                  value={draft.meleeRangeTiles ?? 1.5}
                  onChange={(e) => setDraft((p) => ({ ...p, meleeRangeTiles: Number(e.target.value) }))}
                  className="mt-2 w-full accent-rose-400"
                />
              </label>
              <label className="block">
                <span className="font-bold text-rose-200">Dirección de Golpe</span>
                <select
                  value={draft.meleeDirection ?? 'front'}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      meleeDirection: e.target.value as 'front' | 'back' | 'both',
                    }))
                  }
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                >
                  <option value="front">Adelante</option>
                  <option value="back">Atrás</option>
                  <option value="both">Ambos lados (Bonk)</option>
                </select>
              </label>
              <label className="block">
                <span className="font-bold text-rose-200">Empuje ({draft.meleeKnockbackPx ?? 0} px)</span>
                <input
                  type="range"
                  min={0}
                  max={140}
                  step={5}
                  value={draft.meleeKnockbackPx ?? 0}
                  onChange={(e) => setDraft((p) => ({ ...p, meleeKnockbackPx: Number(e.target.value) }))}
                  className="mt-2 w-full accent-rose-400"
                />
              </label>
              <label className="block">
                <span className="font-bold text-rose-200">Efecto al Impactar</span>
                <select
                  value={draft.meleeImpactFx ?? 'punch'}
                  onChange={(e) => setDraft((p) => ({ ...p, meleeImpactFx: e.target.value as MeleeImpactFx }))}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
                >
                  <option value="punch">Puñetazo</option>
                  <option value="slash">Tajo</option>
                  <option value="shockwave">Onda expansiva</option>
                  <option value="bite">Mordida</option>
                </select>
              </label>
            </div>
          ) : (
            /* Custom Shot & Trail Row */
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-cyan-800/50 bg-stone-950/60 p-2 sm:grid-cols-3 md:grid-cols-5">
              <label className="flex items-center justify-between gap-2">
                <span className="text-cyan-200">Color bala</span>
                <input
                  type="color"
                  value={draft.projectileColor ?? '#4ade80'}
                  onChange={(e) => setDraft((p) => ({ ...p, projectileColor: e.target.value }))}
                  className="h-8 w-10 cursor-pointer rounded border border-stone-700 bg-transparent"
                />
              </label>
              <label className="block">
                <span className="text-cyan-200">Tamaño ({(draft.projectileScale ?? 1).toFixed(1)}×)</span>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={draft.projectileScale ?? 1}
                  onChange={(e) => setDraft((p) => ({ ...p, projectileScale: Number(e.target.value) }))}
                  className="mt-2 w-full accent-cyan-400"
                />
              </label>
              <label className="block">
                <span className="text-cyan-200">Patrón Múltiple</span>
                <select
                  value={draft.burstPattern ?? 'burst'}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, burstPattern: e.target.value as 'burst' | 'fan' }))
                  }
                  className="mt-1 min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-amber-100"
                >
                  <option value="burst">Ráfaga en línea</option>
                  <option value="fan">Abanico</option>
                </select>
              </label>
              <label className="block">
                <span className="text-cyan-200">Estela Partículas</span>
                <select
                  value={draft.trailFx ?? 'none'}
                  onChange={(e) => setDraft((p) => ({ ...p, trailFx: e.target.value as ProjectileTrailFx }))}
                  className="mt-1 min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-amber-100"
                >
                  <option value="none">Ninguna</option>
                  <option value="fire">Fuego</option>
                  <option value="ice">Hielo</option>
                  <option value="stars">Estrellas</option>
                  <option value="poison">Veneno</option>
                  <option value="electric">Electricidad</option>
                </select>
              </label>
              <div className="flex items-end">
                {!isMobile && (
                  <button
                    type="button"
                    onClick={() => {
                      setSpriteEditorTab('projectile');
                      setShowSpriteEditor(true);
                    }}
                    className="flex min-h-[36px] w-full items-center justify-center gap-1 rounded-lg border border-cyan-500/70 bg-cyan-900/40 px-2 py-1 font-bold text-cyan-100 hover:bg-cyan-800/60"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    {draft.customProjectile?.enabled ? 'Editar Hitbox' : 'Proyectil PC'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Shoot Sound + Seed Card Customization */}
          <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-stone-800 bg-stone-950/60 p-2.5 sm:grid-cols-3">
            <div className="flex items-end gap-1.5">
              <label className="block flex-1">
                <span className="text-amber-200">Sonido de Ataque</span>
                <select
                  value={draft.shootSound ?? 'plop'}
                  onChange={(e) => setDraft((p) => ({ ...p, shootSound: e.target.value as PlantShootSound }))}
                  className="mt-1 min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-amber-100"
                >
                  <option value="plop">Plop clásico</option>
                  <option value="laser">Láser</option>
                  <option value="explosion">Explosión</option>
                  <option value="whip">Látigo / Golpe</option>
                  <option value="whistle">Silbido</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => soundEngine.playCustomShoot(draft.shootSound ?? 'plop')}
                title="Escuchar sonido"
                className="flex min-h-[36px] items-center justify-center rounded-lg border border-amber-600/60 bg-amber-700/30 px-2.5 text-amber-100 hover:bg-amber-700/50"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
            <label className="block">
              <span className="text-amber-200">Rareza / Marco de Carta</span>
              <select
                value={draft.cardRarity ?? 'common'}
                onChange={(e) => setDraft((p) => ({ ...p, cardRarity: e.target.value as SeedCardRarity }))}
                className="mt-1 min-h-[36px] w-full rounded-lg border border-stone-700 bg-stone-900 px-2 py-1 text-amber-100"
              >
                <option value="common">Común (Verde)</option>
                <option value="rare">Rara (Azul Zafiro)</option>
                <option value="epic">Épica (Púrpura)</option>
                <option value="legendary">Legendaria (Dorado)</option>
                <option value="custom">Color Libre</option>
              </select>
            </label>
            <label className="flex items-center justify-between gap-2 pt-3 sm:pt-4">
              <span className="text-amber-200">Color Marco Carta</span>
              <input
                type="color"
                value={draft.cardBorderColor ?? '#22c55e'}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, cardRarity: 'custom', cardBorderColor: e.target.value }))
                }
                className="h-8 w-12 cursor-pointer rounded border border-stone-700 bg-transparent"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
            <label className="block">
              <span className="text-sky-300">Ralentizar (%)</span>
              <input
                type="number"
                min={0}
                max={70}
                value={draft.onHitEffects.slowPct}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, onHitEffects: { ...p.onHitEffects, slowPct: Number(e.target.value) } }))
                }
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              />
            </label>
            <label className="block">
              <span className="text-cyan-300">Congelar (s)</span>
              <input
                type="number"
                min={0}
                max={6}
                step={0.5}
                value={draft.onHitEffects.freezeSec}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, onHitEffects: { ...p.onHitEffects, freezeSec: Number(e.target.value) } }))
                }
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
              />
            </label>
            <label className="block">
              <span className="text-purple-300">Veneno DPS / s</span>
              <div className="mt-1 flex gap-1">
                <input
                  type="number"
                  min={0}
                  max={150}
                  value={draft.onHitEffects.poisonDps}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, onHitEffects: { ...p.onHitEffects, poisonDps: Number(e.target.value) } }))
                  }
                  className="w-1/2 rounded-lg border border-stone-700 bg-stone-950 px-1.5 py-1 text-amber-100"
                />
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={draft.onHitEffects.poisonSec}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, onHitEffects: { ...p.onHitEffects, poisonSec: Number(e.target.value) } }))
                  }
                  className="w-1/2 rounded-lg border border-stone-700 bg-stone-950 px-1.5 py-1 text-amber-100"
                />
              </div>
            </label>
            <label className="block">
              <span className="text-amber-300">Empuje (px) / Perf.</span>
              <div className="mt-1 flex gap-1">
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={draft.onHitEffects.pushbackPx}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, onHitEffects: { ...p.onHitEffects, pushbackPx: Number(e.target.value) } }))
                  }
                  className="w-1/2 rounded-lg border border-stone-700 bg-stone-950 px-1.5 py-1 text-amber-100"
                />
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={draft.onHitEffects.pierceCount}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, onHitEffects: { ...p.onHitEffects, pierceCount: Number(e.target.value) } }))
                  }
                  className="w-1/2 rounded-lg border border-stone-700 bg-stone-950 px-1.5 py-1 text-amber-100"
                />
              </div>
            </label>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.onHitEffects.ignoreShields}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, onHitEffects: { ...p.onHitEffects, ignoreShields: e.target.checked } }))
                }
                className="accent-amber-500"
              />
              <span>Ignora escudos frontales</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.onHitEffects.chainElectric}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, onHitEffects: { ...p.onHitEffects, chainElectric: e.target.checked } }))
                }
                className="accent-cyan-500"
              />
              <span>Cadena eléctrica (3 objetivos)</span>
            </label>
          </div>
        </div>

        {/* Economy, Defense & Plant Food */}
        <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-3 sm:grid-cols-4 text-xs">
          <label className="block">
            <span className="text-yellow-300">Soles generados</span>
            <input
              type="number"
              min={0}
              max={200}
              step={25}
              value={draft.economy.sunAmount}
              onChange={(e) =>
                setDraft((p) => ({ ...p, economy: { ...p.economy, sunAmount: Number(e.target.value) } }))
              }
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="text-yellow-300">Cada (s)</span>
            <input
              type="number"
              min={4}
              max={40}
              value={draft.economy.sunInterval}
              onChange={(e) =>
                setDraft((p) => ({ ...p, economy: { ...p.economy, sunInterval: Number(e.target.value) } }))
              }
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="text-emerald-300">Curar aliadas (DPS)</span>
            <input
              type="number"
              min={0}
              max={120}
              value={draft.onHitEffects.healNearbyDps}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  onHitEffects: { ...p.onHitEffects, healNearbyDps: Number(e.target.value) },
                }))
              }
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
            />
          </label>
          <label className="block">
            <span className="text-rose-300">Explosión al morir</span>
            <input
              type="number"
              min={0}
              max={2500}
              step={50}
              value={draft.economy.deathExplodeDamage}
              onChange={(e) =>
                setDraft((p) => ({ ...p, economy: { ...p.economy, deathExplodeDamage: Number(e.target.value) } }))
              }
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1 text-amber-100"
            />
          </label>
          <label className="block col-span-2">
            <span className="text-lime-300 font-bold">Efecto de Nutriente (Plant Food)</span>
            <select
              value={draft.plantFoodEffect}
              onChange={(e) =>
                setDraft((p) => ({ ...p, plantFoodEffect: e.target.value as WorkshopPlantFoodFx }))
              }
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
            >
              <option value="giant_burst">Ráfaga Gigante de Proyectiles</option>
              <option value="lane_screen_blast">Explosión de Carril Completo</option>
              <option value="invincible_shield">Armadura Invencible (+2500 HP)</option>
              <option value="sun_rain">Lluvia Masiva de Soles (+200)</option>
            </select>
          </label>
          <div className="col-span-2 flex items-end justify-end">
            <button
              type="button"
              data-testid="workshop-save-plant-btn"
              onClick={handleSave}
              className="flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-500 active:scale-95"
            >
              {savedNotice ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {savedNotice ? '¡Planta Guardada!' : 'Guardar Planta'}
            </button>
          </div>
        </div>
      </div>

      {/* PC-Only Lazy Sprite & Projectile Editor Modal */}
      {!isMobile && showSpriteEditor && (
        <Suspense fallback={null}>
          <LazySpriteEditorModal
            mode="plant"
            initialTab={spriteEditorTab}
            initialDataUrl={draft.spriteSource === 'custom_png' ? draft.customSpriteDataUrl : undefined}
            initialProjectile={draft.customProjectile}
            onClose={() => setShowSpriteEditor(false)}
            onSave={(dataUrl) => {
              setDraft((p) => ({ ...p, spriteSource: 'custom_png', customSpriteDataUrl: dataUrl }));
              setShowSpriteEditor(false);
            }}
            onSaveProjectile={(proj) => {
              setDraft((p) => ({ ...p, customProjectile: proj }));
              setShowSpriteEditor(false);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
