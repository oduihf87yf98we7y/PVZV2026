import React from 'react';
import { Download, Smartphone } from 'lucide-react';
import { useI18n } from '../game/i18n';

interface PWAInstallBannerProps {
  visible: boolean;
  compact?: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({
  visible,
  compact = false,
  onInstall,
  onDismiss,
}) => {
  const { t } = useI18n();

  if (!visible) return null;

  if (compact) {
    return (
      <div
        data-testid="pwa-install-banner"
        className="w-full rounded-xl border border-emerald-400/70 bg-emerald-950/90 px-3 py-2 shadow-lg backdrop-blur-sm flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Smartphone size={16} className="shrink-0 text-emerald-300" />
          <span className="font-display font-bold text-xs text-emerald-100 truncate">
            {t('pwaBannerTitle')}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onInstall}
            data-testid="pwa-install-now-btn"
            className="flex min-h-[36px] items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-display font-bold text-[11px] cursor-pointer whitespace-nowrap"
          >
            <Download size={12} />
            {t('installAppBtn')}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            data-testid="pwa-later-btn"
            className="min-h-[36px] px-2 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-300 text-[11px] cursor-pointer whitespace-nowrap"
          >
            ✕
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="pwa-install-banner"
      className="w-full max-w-md mb-3 rounded-2xl border-2 border-emerald-400/70 bg-gradient-to-br from-emerald-950/95 via-green-950/95 to-stone-900/95 px-4 py-3 shadow-2xl flex flex-col gap-2.5"
    >
      <div className="flex items-start gap-2.5 text-left">
        <div className="shrink-0 mt-0.5 w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
          <Smartphone size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display font-bold text-sm text-emerald-200 leading-snug">
            {t('pwaBannerTitle')}
          </div>
          <p className="text-[11px] text-stone-300 mt-0.5 leading-snug">
            {t('pwaBannerSub')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onInstall}
          data-testid="pwa-install-now-btn"
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-lime-500 hover:from-emerald-400 hover:to-lime-400 text-stone-950 font-display font-bold text-xs shadow-lg transition cursor-pointer whitespace-nowrap"
        >
          <Download size={14} />
          {t('pwaInstallNow')}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          data-testid="pwa-later-btn"
          className="px-3 py-2 rounded-xl bg-stone-800/90 hover:bg-stone-700 border border-stone-600 text-stone-300 text-xs font-medium transition cursor-pointer whitespace-nowrap"
        >
          {t('pwaLater')}
        </button>
      </div>
    </div>
  );
};
