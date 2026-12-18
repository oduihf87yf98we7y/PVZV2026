import { Coins, Gift, Sparkles } from 'lucide-react';

interface ChristmasGiftModalProps {
  visible: boolean;
  amount: number;
  onClaim: () => void;
}

export function ChristmasGiftModal({ visible, amount, onClaim }: ChristmasGiftModalProps) {
  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="christmas-gift-title"
      data-testid="christmas-gift-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-red-400/70 bg-gradient-to-b from-[#2b0c12] via-[#1b2e1b] to-[#111812] p-5 sm:p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-red-500 via-amber-300 to-emerald-500"
        />

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-300/70 bg-gradient-to-br from-red-600 to-red-800 shadow-lg">
          <Gift className="h-9 w-9 text-amber-200" />
        </div>

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-emerald-400/40 bg-emerald-950/75 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          Regalo Único de Temporada
        </div>

        <h2
          id="christmas-gift-title"
          className="mt-2 text-2xl sm:text-3xl font-extrabold font-display tracking-wide text-amber-200 drop-shadow"
        >
          ¡FELIZ NAVIDAD!
        </h2>

        <p className="mt-2 text-xs sm:text-sm leading-relaxed text-stone-200">
          De parte de <strong className="text-amber-300">Jalil&apos;s Entertainment</strong>, gracias por jugar y defender el jardín con nosotros esta temporada.
        </p>

        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-amber-400/60 bg-stone-950/75 px-4 py-3.5 shadow-inner">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-200/85">
            Tu regalo navideño
          </span>
          <div
            data-testid="christmas-gift-amount"
            className="mt-1 flex items-center gap-2 text-2xl sm:text-3xl font-extrabold text-amber-300 font-mono-nums"
          >
            <Coins className="h-7 w-7 text-amber-400" />
            <span>{amount.toLocaleString('es-ES')} monedas</span>
          </div>
          <span className="mt-1 text-[11px] text-emerald-300">
            ¡Justo lo necesario para cualquier planta élite de la Tienda!
          </span>
        </div>

        <button
          type="button"
          data-testid="claim-christmas-gift-btn"
          onClick={onClaim}
          className="mt-5 flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-amber-200/80 bg-gradient-to-b from-emerald-500 to-emerald-700 px-6 py-3 text-base font-extrabold font-display tracking-wide text-white shadow-[0_8px_24px_rgba(16,185,129,0.45)] transition-transform hover:brightness-110 active:scale-[0.98] touch-manipulation"
        >
          RECLAMAR
        </button>
      </div>
    </div>
  );
}
