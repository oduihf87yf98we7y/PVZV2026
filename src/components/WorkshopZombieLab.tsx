import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Brush, Check, Plus, Save, Upload } from 'lucide-react';
import { drawShadedCircle } from '../game/renderTypes';
import { drawArmorPieceGeometry, drawZombieSprite } from '../game/renderZombies';
import { useDeviceMode } from '../game/useDeviceMode';
import type { EnemyId } from '../game/types';
import {
  CustomWorkshopZombie,
  WorkshopZombieAccessory,
  WorkshopZombieCategory,
  WorkshopZombieMobility,
  WorkshopZombieOffense,
  WorkshopZombieSupport,
  createDefaultWorkshopZombie,
} from '../game/workshopData';
import { ALL_ENEMIES_DB, SELECTABLE_ENEMY_ORDER } from '../game/zombiesData';
import { ZombieThumb } from './SpriteThumb';

// Lazy-loaded ONLY on desktop/PC — never imported or rendered on mobile/touch devices
const LazySpriteEditorModal = lazy(() => import('./SpriteEditorModal'));

interface WorkshopZombieLabProps {
  initialZombie?: CustomWorkshopZombie | null;
  onSaveZombie: (zombie: CustomWorkshopZombie) => void;
}

export function WorkshopZombieLab({ initialZombie, onSaveZombie }: WorkshopZombieLabProps) {
  const device = useDeviceMode();
  const isMobile = device.isMobileUI || device.isTouchDevice;

  const [draft, setDraft] = useState<CustomWorkshopZombie>(() =>
    initialZombie
      ? { ...initialZombie, immunities: { ...initialZombie.immunities } }
      : createDefaultWorkshopZombie(),
  );
  const [spriteSearch, setSpriteSearch] = useState('');
  const [showSpriteEditor, setShowSpriteEditor] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenPreviewRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const customImgRef = useRef<HTMLImageElement | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (initialZombie) {
      setDraft({ ...initialZombie, immunities: { ...initialZombie.immunities } });
    }
  }, [initialZombie]);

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

  // Live 60 FPS animated zombie preview canvas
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

          if (draft.accessory === 'glow_aura') {
            ctx.save();
            ctx.strokeStyle = '#22d3ee';
            ctx.globalAlpha = 0.4 + Math.sin(elapsed * 4.5) * 0.2;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(w / 2, h * 0.82, 36 * effScale, 12 * effScale, 0, 0, Math.PI * 2);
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
              const bob = Math.abs(Math.sin(walkPhase)) * 3;
              const sz = 92 * effScale;
              octx.imageSmoothingEnabled = false;
              octx.drawImage(customImgRef.current, w / 2 - sz / 2, h * 0.62 - sz * 0.62 - bob, sz, sz);
            } else {
              const def = ALL_ENEMIES_DB[draft.baseSpriteId];
              const baseSc = def?.isZomboss ? 0.68 : def?.isGargantuar ? 0.9 : 1.15;
              drawZombieSprite(octx, draft.baseSpriteId, w / 2, h * 0.66, baseSc * effScale, {
                time: elapsed,
                walkPhase,
                hasArmor: (def?.armorHp ?? 0) > 0,
                armorRatio: 1,
                hasShield: Boolean(def?.shieldHp),
                shieldRatio: 1,
                hasPole: draft.baseSpriteId === 'polevaulter',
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
            ctx.drawImage(off, 0, 0);
          }

          // Accessory overlay preview
          if (draft.accessory === 'cone') {
            ctx.save();
            ctx.translate(w / 2, h * 0.66 - 50 * effScale);
            drawArmorPieceGeometry(ctx, 'cone', 22 * effScale, 0);
            ctx.restore();
          } else if (draft.accessory === 'bucket') {
            ctx.save();
            ctx.translate(w / 2, h * 0.66 - 50 * effScale);
            drawArmorPieceGeometry(ctx, 'bucket', 24 * effScale, 0);
            ctx.restore();
          } else if (draft.accessory === 'football_helmet') {
            ctx.save();
            ctx.translate(w / 2, h * 0.66 - 44 * effScale);
            drawArmorPieceGeometry(ctx, 'helmet', 24 * effScale, 0);
            ctx.restore();
          } else if (draft.accessory === 'screen_door') {
            ctx.save();
            ctx.translate(w / 2 - 20 * effScale, h * 0.66 - 6 * effScale);
            drawArmorPieceGeometry(ctx, 'shield', 28 * effScale, 0);
            ctx.restore();
          } else if (draft.accessory === 'flag') {
            ctx.save();
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(w / 2 + 16 * effScale, h * 0.66 + 4);
            ctx.lineTo(w / 2 + 16 * effScale, h * 0.66 - 56 * effScale);
            ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.moveTo(w / 2 + 16 * effScale, h * 0.66 - 56 * effScale);
            ctx.lineTo(w / 2 + 44 * effScale, h * 0.66 - 46 * effScale);
            ctx.lineTo(w / 2 + 16 * effScale, h * 0.66 - 36 * effScale);
            ctx.closePath();
            ctx.fill();
            drawShadedCircle(ctx, w / 2 + 16 * effScale, h * 0.66 - 57 * effScale, 3, '#facc15', '#713f12', 1, false);
            ctx.restore();
          }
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
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[310px_1fr]">
      {/* Left Preview + Sprite Picker */}
      <div className="space-y-3 rounded-2xl border border-purple-700/60 bg-stone-900/80 p-3 shadow-lg">
        <div className="flex flex-col items-center">
          <canvas
            ref={previewCanvasRef}
            width={220}
            height={170}
            className="w-full max-w-[240px] rounded-xl border-2 border-purple-600/60 shadow-inner"
          />
          <div className="mt-2 flex w-full items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDraft(createDefaultWorkshopZombie())}
              className="flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-2.5 py-1 text-xs font-semibold text-stone-200 hover:bg-stone-700"
            >
              <Plus className="h-3.5 w-3.5" /> Nuevo Zombi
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
          <div className="text-xs font-bold text-purple-200">Sprite Base (287 enemigos)</div>
          <input
            type="text"
            value={spriteSearch}
            onChange={(e) => setSpriteSearch(e.target.value)}
            placeholder="Buscar sprite de zombi..."
            className="w-full rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1.5 text-xs text-amber-100"
          />
          <div className="grid max-h-40 grid-cols-5 gap-1 overflow-y-auto rounded-lg border border-stone-800 bg-stone-950/70 p-1.5">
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
                className={`flex items-center justify-center rounded-lg border p-1 transition ${
                  draft.spriteSource === 'existing' && draft.baseSpriteId === eid
                    ? 'border-purple-400 bg-purple-700/40'
                    : 'border-stone-800 bg-stone-900/70 hover:border-amber-600/60'
                }`}
              >
                <ZombieThumb enemyId={eid} size={32} />
              </button>
            ))}
          </div>
        </div>

        {/* Visual Adjustments */}
        <div className="space-y-2 rounded-xl border border-stone-800 bg-stone-950/60 p-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-purple-200">Tinte</span>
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
                className="w-24 accent-purple-500"
              />
            </div>
          </div>
          <label className="flex items-center justify-between gap-2">
            <span className="text-purple-200">Escala ({draft.scale.toFixed(2)}×)</span>
            <input
              type="range"
              min={0.7}
              max={1.8}
              step={0.05}
              value={draft.scale}
              onChange={(e) => setDraft((p) => ({ ...p, scale: Number(e.target.value) }))}
              className="w-28 accent-purple-500"
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="text-purple-200">Accesorio</span>
            <select
              value={draft.accessory}
              onChange={(e) => setDraft((p) => ({ ...p, accessory: e.target.value as WorkshopZombieAccessory }))}
              className="rounded border border-stone-700 bg-stone-900 px-2 py-1 text-xs text-amber-100"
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

      {/* Right Parameter Panels */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-purple-700/60 bg-stone-900/80 p-3 sm:grid-cols-2">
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
