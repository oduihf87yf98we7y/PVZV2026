import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Brush, Check, Plus, Save, Sparkles, Upload } from 'lucide-react';
import { PLANT_ORDER, PLANTS_DB } from '../game/plantsData';
import { drawPlantSprite } from '../game/renderPlants';
import { useDeviceMode } from '../game/useDeviceMode';
import type { PlantId } from '../game/types';
import {
  CustomWorkshopPlant,
  WorkshopAttackPattern,
  WorkshopPassiveFx,
  WorkshopPlantFoodFx,
  WorkshopPlantType,
  WorkshopProjectileKind,
  createDefaultWorkshopPlant,
} from '../game/workshopData';
import { PlantThumb } from './SpriteThumb';

// Lazy-loaded ONLY on desktop/PC — never imported or rendered on mobile/touch devices
const LazySpriteEditorModal = lazy(() => import('./SpriteEditorModal'));

interface WorkshopPlantLabProps {
  initialPlant?: CustomWorkshopPlant | null;
  onSavePlant: (plant: CustomWorkshopPlant) => void;
}

export function WorkshopPlantLab({ initialPlant, onSavePlant }: WorkshopPlantLabProps) {
  const device = useDeviceMode();
  const isMobile = device.isMobileUI || device.isTouchDevice;

  const [draft, setDraft] = useState<CustomWorkshopPlant>(() =>
    initialPlant ? { ...initialPlant, onHitEffects: { ...initialPlant.onHitEffects }, economy: { ...initialPlant.economy } } : createDefaultWorkshopPlant(),
  );
  const [spriteSearch, setSpriteSearch] = useState('');
  const [showSpriteEditor, setShowSpriteEditor] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [previewAttackPulse, setPreviewAttackPulse] = useState(0);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenPreviewRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const customImgRef = useRef<HTMLImageElement | null>(null);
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
      setDraft({
        ...initialPlant,
        onHitEffects: { ...initialPlant.onHitEffects },
        economy: { ...initialPlant.economy },
      });
    }
  }, [initialPlant]);

  useEffect(() => {
    if (draft.spriteSource === 'custom_png' && draft.customSpriteDataUrl?.startsWith('data:image/')) {
      const img = new Image();
      img.onload = () => {
        customImgRef.current = img;
      };
      img.src = draft.customSpriteDataUrl;
    } else {
      customImgRef.current = null;
    }
  }, [draft.spriteSource, draft.customSpriteDataUrl]);

  // Live 60 FPS animated plant preview canvas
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
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.ellipse(w / 2, h * 0.78, 36 * draft.scale, 11 * draft.scale, 0, 0, Math.PI * 2);
          ctx.fill();

          const elapsed = (now - t0) / 1000;
          if (draft.passiveFx !== 'none') {
            const fxCol =
              draft.passiveFx === 'fire'
                ? '#f97316'
                : draft.passiveFx === 'ice'
                ? '#38bdf8'
                : draft.passiveFx === 'poison'
                ? '#a855f7'
                : draft.passiveFx === 'electric'
                ? '#22d3ee'
                : '#fde047';
            ctx.save();
            ctx.strokeStyle = fxCol;
            ctx.globalAlpha = 0.38 + Math.sin(elapsed * 4) * 0.16;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(w / 2, h * 0.76, 38 * draft.scale, 12 * draft.scale, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          if (!offscreenPreviewRef.current) {
            offscreenPreviewRef.current = document.createElement('canvas');
          }
          const off = offscreenPreviewRef.current;
          if (off.width !== w || off.height !== h) {
            off.width = w;
            off.height = h;
          }
          const octx = off.getContext('2d');
          if (octx) {
            octx.clearRect(0, 0, w, h);
            if (draft.spriteSource === 'custom_png' && customImgRef.current) {
              const bob = Math.sin(elapsed * 3.1) * 2.5;
              const sz = 92 * draft.scale;
              octx.imageSmoothingEnabled = false;
              octx.drawImage(customImgRef.current, w / 2 - sz / 2, h * 0.56 - sz / 2 + bob, sz, sz);
            } else {
              drawPlantSprite(octx, draft.baseSpriteId, w / 2, h * 0.56, 1.45 * draft.scale, {
                time: elapsed,
                armed: true,
                grown: true,
                attackAnim: previewAttackPulse,
              });
            }
            if (draft.tintStrength > 0.02) {
              octx.save();
              octx.globalCompositeOperation = 'source-atop';
              octx.globalAlpha = draft.tintStrength;
              octx.fillStyle = draft.tintColor;
              octx.fillRect(0, 0, w, h);
              octx.restore();
            }
            ctx.save();
            ctx.globalAlpha = Math.max(0.55, Math.min(1, draft.brightness));
            ctx.drawImage(off, 0, 0);
            if (draft.brightness > 1.02) {
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = Math.min(0.45, draft.brightness - 1);
              ctx.drawImage(off, 0, 0);
            }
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
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[310px_1fr]">
      {/* Left Preview + Sprite Picker */}
      <div className="space-y-3 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-3 shadow-lg">
        <div className="flex flex-col items-center">
          <canvas
            ref={previewCanvasRef}
            width={220}
            height={170}
            className="w-full max-w-[240px] rounded-xl border-2 border-emerald-600/60 shadow-inner"
          />
          <div className="mt-2 flex w-full items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setPreviewAttackPulse(1);
                if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
                pulseTimerRef.current = window.setTimeout(() => setPreviewAttackPulse(0), 220);
              }}
              className="flex items-center gap-1 rounded-lg border border-amber-600/60 bg-amber-700/30 px-2.5 py-1 text-xs font-bold text-amber-100 hover:bg-amber-700/50"
            >
              <Sparkles className="h-3.5 w-3.5" /> Probar anim.
            </button>
            <button
              type="button"
              onClick={() => setDraft(createDefaultWorkshopPlant())}
              className="flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1 text-xs font-semibold text-stone-200 hover:bg-stone-700"
            >
              <Plus className="h-3.5 w-3.5" /> Nueva
            </button>
          </div>
        </div>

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
          <div className="text-xs font-bold text-amber-200">Sprite Base (185 plantas)</div>
          <input
            type="text"
            value={spriteSearch}
            onChange={(e) => setSpriteSearch(e.target.value)}
            placeholder="Buscar sprite de planta..."
            className="w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-xs text-amber-100"
          />
          <div className="grid max-h-40 grid-cols-5 gap-1 overflow-y-auto rounded-lg border border-stone-800 bg-stone-950/70 p-1.5">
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
                className={`flex items-center justify-center rounded-lg border p-1 transition ${
                  draft.spriteSource === 'existing' && draft.baseSpriteId === pid
                    ? 'border-emerald-400 bg-emerald-700/40'
                    : 'border-stone-800 bg-stone-900/70 hover:border-amber-600/60'
                }`}
              >
                <PlantThumb plantId={pid} size={32} />
              </button>
            ))}
          </div>
        </div>

        {/* Visual Adjustments */}
        <div className="space-y-2 rounded-xl border border-stone-800 bg-stone-950/60 p-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-amber-200">Tinte</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={draft.tintColor}
                onChange={(e) => setDraft((p) => ({ ...p, tintColor: e.target.value }))}
                className="h-6 w-8 cursor-pointer rounded border border-stone-700 bg-transparent"
              />
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.05}
                value={draft.tintStrength}
                onChange={(e) => setDraft((p) => ({ ...p, tintStrength: Number(e.target.value) }))}
                className="w-24 accent-emerald-500"
              />
            </div>
          </div>
          <label className="flex items-center justify-between gap-2">
            <span className="text-amber-200">Escala ({draft.scale.toFixed(2)}×)</span>
            <input
              type="range"
              min={0.6}
              max={1.5}
              step={0.05}
              value={draft.scale}
              onChange={(e) => setDraft((p) => ({ ...p, scale: Number(e.target.value) }))}
              className="w-28 accent-emerald-500"
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="text-amber-200">Brillo ({draft.brightness.toFixed(2)}×)</span>
            <input
              type="range"
              min={0.6}
              max={1.5}
              step={0.05}
              value={draft.brightness}
              onChange={(e) => setDraft((p) => ({ ...p, brightness: Number(e.target.value) }))}
              className="w-28 accent-emerald-500"
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="text-amber-200">Aura</span>
            <select
              value={draft.passiveFx}
              onChange={(e) => setDraft((p) => ({ ...p, passiveFx: e.target.value as WorkshopPassiveFx }))}
              className="rounded border border-stone-700 bg-stone-900 px-2 py-1 text-xs text-amber-100"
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

      {/* Right Parameter Panels */}
      <div className="space-y-3">
        {/* Identity */}
        <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-3 sm:grid-cols-2">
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

        {/* Attack & On-Hit */}
        <div className="space-y-2.5 rounded-2xl border border-amber-700/60 bg-stone-900/80 p-3 text-xs">
          <div className="font-bold uppercase tracking-wider text-amber-300">Ataque y Proyectiles</div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <label className="block">
              <span className="text-amber-200">Patrón</span>
              <select
                value={draft.attackPattern}
                onChange={(e) => setDraft((p) => ({ ...p, attackPattern: e.target.value as WorkshopAttackPattern }))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
              >
                <option value="none">Sin ataque</option>
                <option value="straight">Recto</option>
                <option value="lobbed">Catapulta (Arco)</option>
                <option value="melee">Cuerpo a cuerpo</option>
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
                onChange={(e) => setDraft((p) => ({ ...p, projectileKind: e.target.value as WorkshopProjectileKind }))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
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
              <span className="text-amber-200">Daño</span>
              <input
                type="number"
                min={0}
                max={5000}
                value={draft.damage}
                onChange={(e) => setDraft((p) => ({ ...p, damage: Number(e.target.value) }))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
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
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
              />
            </label>
            <label className="block">
              <span className="text-amber-200">Ráfaga (1–6)</span>
              <input
                type="number"
                min={1}
                max={6}
                value={draft.burstCount}
                onChange={(e) => setDraft((p) => ({ ...p, burstCount: Number(e.target.value) }))}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-2 py-1.5 text-amber-100"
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

      {/* PC-Only Lazy Sprite Editor Modal */}
      {!isMobile && showSpriteEditor && (
        <Suspense fallback={null}>
          <LazySpriteEditorModal
            mode="plant"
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
