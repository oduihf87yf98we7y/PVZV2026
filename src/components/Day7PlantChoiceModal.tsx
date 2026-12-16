import { CheckCircle2, Sparkles, Star } from 'lucide-react';
import { useI18n } from '../game/i18n';
import { PLANTS_DB } from '../game/plantsData';
import { DAY7_CREATOR_PLANTS } from '../game/shopData';
import { PlantId } from '../game/types';
import { PlantThumb } from './SpriteThumb';

interface Day7PlantChoiceModalProps {
  unlockedPlants: PlantId[];
  onPickPlant: (plantId: PlantId) => void;
}

export function Day7PlantChoiceModal({
  unlockedPlants,
  onPickPlant,
}: Day7PlantChoiceModalProps) {
  const { t } = useI18n();
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 safe-px safe-py"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day7-choice-title"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-400/60 bg-stone-900 text-stone-100 shadow-2xl">
        <div className="flex shrink-0 items-center gap-3 border-b border-stone-800 bg-stone-950/80 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-950/60 text-amber-300">
            <Star className="h-5 w-5 sm:h-6 sm:w-6 fill-amber-400" />
          </div>
          <div className="min-w-0">
            <h2 id="day7-choice-title" className="truncate text-base sm:text-xl font-bold font-display text-amber-300">
              {t('day7Title')}
            </h2>
            <p className="line-clamp-2 text-[11px] sm:text-xs text-stone-300">{t('day7Sub')}</p>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-4 py-3 sm:px-6 sm:py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DAY7_CREATOR_PLANTS.map((plantId) => {
              const def = PLANTS_DB[plantId];
              const alreadyOwned = unlockedPlants.includes(plantId);

              return (
                <div
                  key={plantId}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 sm:p-4 ${
                    alreadyOwned
                      ? 'border-stone-800 bg-stone-950/50 opacity-60'
                      : 'border-amber-500/50 bg-stone-950/90 hover:border-amber-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl border border-stone-700 bg-stone-900">
                        <PlantThumb plantId={plantId} size={44} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-bold text-white">{def.name}</h3>
                        <div className="text-[11px] font-semibold text-amber-300 font-mono-nums">
                          {def.cost} ☀ · {def.hp} HP · {def.recharge}s
                        </div>
                      </div>
                    </div>
                    <p className="mt-2 text-xs font-semibold text-emerald-300">{def.specialSummary}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-stone-400">{def.description}</p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-stone-800">
                    {alreadyOwned ? (
                      <div className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-stone-800 py-2 text-xs font-bold text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                        {t('alreadyOwned')}
                      </div>
                    ) : (
                      <button
                        type="button"
                        data-testid={`pick-day7-${plantId}`}
                        onClick={() => onPickPlant(plantId)}
                        className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 py-2 text-xs font-bold text-stone-950 transition-colors hover:bg-amber-400 active:scale-95 cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {t('pickUnlock')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
