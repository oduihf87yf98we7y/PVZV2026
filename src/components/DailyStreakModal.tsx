import { CalendarCheck2, CheckCircle2, Coins, KeyRound, Sparkles, X } from 'lucide-react';
import { useI18n } from '../game/i18n';
import { DAILY_STREAK_REWARDS } from '../game/shopData';
import { getDailyStreakStatus } from '../game/storage';
import { SaveData } from '../game/types';

interface DailyStreakModalProps {
  save: SaveData;
  onClaim: () => void;
  onClose: () => void;
}

export function DailyStreakModal({ save, onClaim, onClose }: DailyStreakModalProps) {
  const { t } = useI18n();
  const status = getDailyStreakStatus(save);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-streak-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-amber-500/40 bg-stone-900 p-6 text-stone-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-950/60 text-amber-300">
              <CalendarCheck2 className="h-6 w-6" />
            </div>
            <div>
              <h2 id="daily-streak-title" className="text-xl font-bold font-display text-white">
                {t('dailyTitle')}
              </h2>
              <p className="text-xs text-stone-400">{t('dailySub')}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar racha diaria"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-800 bg-stone-950/70 px-4 py-2.5 text-xs">
          <span className="text-stone-300">
            Saldo actual:{' '}
            <strong data-testid="daily-coins-balance" className="text-amber-300 font-mono-nums">
              {save.coins} monedas
            </strong>
          </span>
          <span className="text-stone-400 font-mono-nums">
            {status.alreadyClaimedToday
              ? `Día ${status.nextClaimDay}/7 reclamado hoy`
              : `Disponible hoy: Día ${status.nextClaimDay}/7`}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {DAILY_STREAK_REWARDS.map((tier) => {
            const isPast =
              status.alreadyClaimedToday
                ? tier.day <= status.nextClaimDay
                : tier.day < status.nextClaimDay;
            const isCurrentClaimable = !status.alreadyClaimedToday && tier.day === status.nextClaimDay;

            return (
              <div
                key={tier.day}
                className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                  tier.day === 7 ? 'sm:col-span-2' : ''
                } ${
                  isCurrentClaimable
                    ? 'border-amber-400 bg-amber-950/50 shadow-md'
                    : isPast
                    ? 'border-emerald-500/60 bg-emerald-950/30'
                    : 'border-stone-800 bg-stone-950/60 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-200">Día {tier.day}</span>
                  {isPast ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : isCurrentClaimable ? (
                    <Sparkles className="h-4 w-4 text-amber-300" />
                  ) : null}
                </div>

                <div className="my-2.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-base font-bold text-amber-300 font-mono-nums">
                    <Coins className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>+{tier.coins}</span>
                  </div>
                  {tier.universalKey > 0 && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <KeyRound className="h-3.5 w-3.5 shrink-0" />
                      <span>+{tier.universalKey} Llave Universal</span>
                    </div>
                  )}
                  {tier.day === 7 && (
                    <div className="text-[11px] font-bold text-amber-200">
                      +1 Planta de Autor (#113–#117) a elegir (o +300 monedas extra)
                    </div>
                  )}
                </div>

                <div className="text-[11px] font-medium text-stone-400">
                  {isPast ? 'Reclamado' : isCurrentClaimable ? '¡Listo hoy!' : 'Próximo'}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-stone-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-stone-700 bg-stone-800 px-4 py-2 text-sm font-semibold text-stone-200 hover:bg-stone-700"
          >
            {t('close')}
          </button>
          <button
            type="button"
            data-testid="claim-daily-btn"
            disabled={!status.canClaim}
            onClick={onClaim}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-stone-950 shadow-lg transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-stone-800 disabled:text-stone-500"
          >
            <Sparkles className="h-4 w-4" />
            {status.canClaim
              ? t('claimToday', {
                  day: status.nextClaimDay,
                  coins: DAILY_STREAK_REWARDS[status.nextClaimDay - 1].coins,
                })
              : t('claimedToday')}
          </button>
        </div>
      </div>
    </div>
  );
}
