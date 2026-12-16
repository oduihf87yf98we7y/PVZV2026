import React from 'react';
import { Monitor, Smartphone, X } from 'lucide-react';
import { useI18n } from '../game/i18n';

interface PWAInstallGuideModalProps {
  visible: boolean;
  isIOS: boolean;
  onClose: () => void;
}

export const PWAInstallGuideModal: React.FC<PWAInstallGuideModalProps> = ({
  visible,
  isIOS,
  onClose,
}) => {
  const { t } = useI18n();

  if (!visible) return null;

  return (
    <div
      data-testid="pwa-install-guide-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-emerald-500/60 bg-stone-900 p-6 text-stone-100 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-500/20 text-emerald-300">
              {isIOS ? <Smartphone className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
            </div>
            <h2 id="pwa-guide-heading" className="font-display text-lg font-bold text-white">
              {t('pwaGuideTitle')}
            </h2>
          </div>
          <button
            type="button"
            data-testid="close-pwa-guide-btn"
            onClick={onClose}
            aria-label={t('close')}
            className="rounded-lg bg-stone-800 p-1.5 text-stone-300 hover:bg-stone-700 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-stone-300">{t('pwaBannerSub')}</p>

        <div className="mt-4 space-y-3">
          <div
            className={`rounded-xl border p-3 text-xs leading-relaxed ${
              isIOS
                ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-100'
                : 'border-stone-700 bg-stone-950/70 text-stone-200'
            }`}
          >
            {t('pwaGuideIos')}
          </div>
          <div
            className={`rounded-xl border p-3 text-xs leading-relaxed ${
              !isIOS
                ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-100'
                : 'border-stone-700 bg-stone-950/70 text-stone-200'
            }`}
          >
            {t('pwaGuideDesktop')}
          </div>
        </div>

        <button
          type="button"
          data-testid="confirm-pwa-guide-btn"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 transition cursor-pointer"
        >
          {t('done')}
        </button>
      </div>
    </div>
  );
};
