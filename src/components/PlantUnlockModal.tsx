import { useEffect, useRef } from 'react';
import { Clock, Sparkles, Sun } from 'lucide-react';
import { drawAnyPlantSprite } from '../game/renderCache';
import { PlantId } from '../game/types';
import { resolvePlantDef } from '../game/workshopData';

interface PlantUnlockModalProps {
  plantId: PlantId;
  onContinue: () => void;
}

export function PlantUnlockModal({ plantId, onContinue }: PlantUnlockModalProps) {
  const def = resolvePlantDef(plantId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 60 FPS animated plant showcase over a painted grass patch
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    const t0 = performance.now();

    const drawFrame = (now: number) => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const w = canvas.width;
        const h = canvas.height;
        const t = (now - t0) / 1000;

        ctx.clearRect(0, 0, w, h);

        // Luminous stage backdrop
        const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 12, w * 0.5, h * 0.48, w * 0.65);
        bgGrad.addColorStop(0, 'rgba(16, 185, 129, 0.36)');
        bgGrad.addColorStop(0.55, 'rgba(6, 78, 59, 0.32)');
        bgGrad.addColorStop(1, 'rgba(12, 10, 9, 0.92)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Animated light rays / spotlight halo behind plant
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
        ctx.save();
        ctx.globalAlpha = 0.2 + pulse * 0.14;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.46, 54 + pulse * 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Lush patch of grass turf
        const turfY = h * 0.75;
        ctx.save();
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.ellipse(w * 0.5, turfY + 5, 76, 20, 0, 0, Math.PI * 2);
        ctx.fill();

        const turfGrad = ctx.createLinearGradient(w * 0.5, turfY - 14, w * 0.5, turfY + 14);
        turfGrad.addColorStop(0, '#4ade80');
        turfGrad.addColorStop(0.55, '#22c55e');
        turfGrad.addColorStop(1, '#15803d');
        ctx.fillStyle = turfGrad;
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(w * 0.5, turfY, 72, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Small grass blades on turf rim
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        for (let i = -3; i <= 3; i++) {
          const bx = w * 0.5 + i * 18;
          const by = turfY + 4 + (Math.abs(i) % 2) * 3;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + i * 1.5, by - 7);
          ctx.stroke();
        }
        ctx.restore();

        // Ground shadow under plant
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(w * 0.5, turfY - 1, 28, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Gentle rhythmic idle + showcase animation
        const swayY = Math.sin(t * 2.8) * 1.6;
        const cycle = (t % 2.4) / 2.4;
        const showcaseAttack = cycle < 0.16 ? 1 - cycle / 0.16 : 0;

        drawAnyPlantSprite(ctx, plantId, w * 0.5, h * 0.54 + swayY, 1.38, {
          time: t,
          armed: true,
          grown: true,
          attackAnim: showcaseAttack,
        });
      }
      raf = requestAnimationFrame(drawFrame);
    };

    raf = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(raf);
  }, [plantId]);

  return (
    <div
      data-testid="plant-unlock-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2.5 sm:p-4 backdrop-blur-sm animate-screen-enter"
    >
      <div className="w-full max-w-lg max-h-[94dvh] overflow-y-auto rounded-2xl border-2 border-emerald-400/75 bg-gradient-to-b from-stone-900 via-stone-950 to-emerald-950/90 p-3.5 sm:p-6 text-stone-100 shadow-[0_0_50px_rgba(16,185,129,0.35)]">
        {/* Top Title + Plant Name */}
        <div className="text-center">
          <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-amber-300">
            ¡NUEVA PLANTA DESBLOQUEADA!
          </div>
          <h2 className="mt-0.5 font-display text-2xl sm:text-3xl font-black tracking-tight text-white">
            {def.name}
          </h2>
        </div>

        {/* Center Illuminated Animated Showcase Frame */}
        <div className="mt-2.5 sm:mt-3 flex justify-center">
          <div className="relative overflow-hidden rounded-2xl border-2 border-amber-300/65 bg-stone-950 shadow-[0_0_28px_rgba(250,204,21,0.25)]">
            <canvas
              ref={canvasRef}
              width={260}
              height={176}
              className="block h-[140px] w-[210px] sm:h-[176px] sm:w-[260px]"
            />
          </div>
        </div>

        {/* Role + Usage Description */}
        <div className="mt-3 space-y-2 rounded-xl border border-stone-800 bg-stone-900/90 p-3 text-left">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-800 pb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Rol / Tipo
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-amber-200">{def.role}</span>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-stone-200">{def.description}</p>
          {def.specialSummary && (
            <p className="text-[11px] sm:text-xs leading-snug text-emerald-300/90">
              {def.specialSummary}
            </p>
          )}

          {/* Compact Cost / Recharge / Plant Food Metadata Grid */}
          <div className="grid grid-cols-2 gap-2 pt-1.5 sm:grid-cols-3">
            <div className="rounded-lg border border-amber-500/30 bg-stone-950/85 px-2.5 py-1.5">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Sun className="h-3 w-3" /> Costo
              </div>
              <div className="mt-0.5 text-xs sm:text-sm font-extrabold text-white font-mono-nums">
                {def.cost} Soles
              </div>
            </div>

            <div className="rounded-lg border border-sky-500/30 bg-stone-950/85 px-2.5 py-1.5">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <Clock className="h-3 w-3" /> Recarga
              </div>
              <div className="mt-0.5 text-xs sm:text-sm font-extrabold text-white font-mono-nums">
                {def.recharge}s
              </div>
            </div>

            <div className="col-span-2 rounded-lg border border-lime-500/30 bg-stone-950/85 px-2.5 py-1.5 sm:col-span-1">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-lime-300">
                <Sparkles className="h-3 w-3" /> Nutriente
              </div>
              <div className="mt-0.5 text-[11px] font-semibold leading-tight text-lime-100 line-clamp-2">
                {def.plantFoodEffect}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Primary CTA */}
        <div className="mt-3 sm:mt-4">
          <button
            type="button"
            data-testid="plant-unlock-continue-btn"
            onClick={onContinue}
            className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-500 px-6 py-2.5 font-display text-base font-black tracking-wide text-stone-950 shadow-lg transition hover:brightness-110 active:scale-95 cursor-pointer"
          >
            ¡ENTENDIDO! · CONTINUAR
          </button>
        </div>
      </div>
    </div>
  );
}
