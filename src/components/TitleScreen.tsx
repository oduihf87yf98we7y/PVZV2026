import { useEffect, useRef } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  Coins,
  Compass,
  Download,
  FileJson,
  FlaskConical,
  KeyRound,
  Play,
  QrCode,
  Settings,
  ShoppingBag,
  Smartphone,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { useI18n } from '../game/i18n';
import { PLANT_ORDER } from '../game/plantsData';
import { renderTitleBackdrop } from '../game/renderer';
import { VisualQuality, getQualityDpr } from '../game/settings';
import { useDeviceMode } from '../game/useDeviceMode';
import { SELECTABLE_ENEMY_ORDER } from '../game/zombiesData';
import { PWAInstallBanner } from './PWAInstallBanner';

interface TitleScreenProps {
  unlockedWorldsCount: number;
  unlockedPlantsCount: number;
  universalKeys: number;
  coins: number;
  canClaimDaily: boolean;
  finalTrophyEarned?: boolean;
  muted: boolean;
  quality: VisualQuality;
  isOnline: boolean;
  isStandalone: boolean;
  canPromptInstall: boolean;
  showPwaBanner: boolean;
  onInstallApp: () => void;
  onDismissPwaBanner: () => void;
  onOpenMobileQr: () => void;
  onOpenSaveBackup: () => void;
  onToggleMute: () => void;
  onPlayCampaign: () => void;
  onOpenWorldMap: () => void;
  onOpenShop: () => void;
  onOpenDailyStreak: () => void;
  onOpenAlmanac: () => void;
  onOpenZombBox: () => void;
  onOpenOptions: () => void;
}

export function TitleScreen({
  unlockedWorldsCount,
  unlockedPlantsCount,
  universalKeys,
  coins,
  canClaimDaily,
  finalTrophyEarned = false,
  muted,
  quality,
  isOnline,
  isStandalone,
  canPromptInstall,
  showPwaBanner,
  onInstallApp,
  onDismissPwaBanner,
  onOpenMobileQr,
  onOpenSaveBackup,
  onToggleMute,
  onPlayCampaign,
  onOpenWorldMap,
  onOpenShop,
  onOpenDailyStreak,
  onOpenAlmanac,
  onOpenZombBox,
  onOpenOptions,
}: TitleScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { t } = useI18n();
  const device = useDeviceMode();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    const start = performance.now();
    let lastDraw = 0;

    const getBackdropDpr = () => Math.min(1.5, getQualityDpr(quality));

    const resize = () => {
      const dpr = getBackdropDpr();
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      if (lastDraw !== 0 && now - lastDraw < 42) return;
      lastDraw = now;
      const dpr = getBackdropDpr();
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderTitleBackdrop(ctx, window.innerWidth, window.innerHeight, (now - start) / 1000);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [quality]);

  useEffect(() => {
    document.body.dataset.state = 'title';
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        onPlayCampaign();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPlayCampaign]);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden overflow-y-auto bg-stone-950">
      <canvas
        ref={canvasRef}
        data-testid="title-canvas"
        className="fixed inset-0 h-full w-full pointer-events-none"
      />

      <div className="relative z-20 flex flex-wrap items-center justify-end gap-2 px-4 pt-4 sm:fixed sm:top-5 sm:right-6 sm:px-0 sm:pt-0">
        {!isOnline && (
          <div className="flex items-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-950/90 px-3 py-2 text-xs font-bold text-sky-200">
            <WifiOff className="h-3.5 w-3.5 text-sky-300" />
            <span>{t('offlineBadge')}</span>
          </div>
        )}
        {!isStandalone && (
          <button
            type="button"
            data-testid="header-install-app-btn"
            data-install-ready={canPromptInstall ? 'true' : 'false'}
            onClick={onInstallApp}
            className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-emerald-400/70 bg-emerald-900/85 hover:bg-emerald-800 px-3 py-2 text-xs font-bold text-emerald-100 transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-emerald-300" />
            <span>{t('installAppBtn')}</span>
          </button>
        )}
        {finalTrophyEarned && (
          <div className="flex items-center gap-1.5 rounded-lg border border-yellow-400/70 bg-yellow-950/85 px-3 py-2 text-xs font-bold text-yellow-300">
            <span>{t('goldenTrophyBadge')}</span>
          </div>
        )}
        <div
          data-testid="title-coins-counter"
          className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-stone-900/90 px-3 py-2 text-xs font-bold text-amber-300 font-mono-nums"
        >
          <Coins className="h-4 w-4 text-amber-400" />
          <span>{coins}</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-stone-900/90 px-3 py-2 text-xs font-bold text-amber-300 font-mono-nums">
          <KeyRound className="h-4 w-4 text-amber-400" />
          <span>
            {t('universalKeysLabel')}: {universalKeys}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? t('active') : t('muted')}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-700 bg-stone-900/90 text-stone-200 transition-colors hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      <main
        className={`relative z-10 flex min-h-[100dvh] max-w-2xl flex-col justify-between px-5 sm:px-12 lg:px-16 ${
          device.isCompactLandscape ? 'py-3 pb-4' : 'pb-8 pt-4 sm:py-8'
        }`}
      >
        <div className="pt-1 sm:pt-2">
          <svg
            viewBox="0 0 460 120"
            className="w-full max-w-md"
            role="img"
            aria-label={`PVZ V2026 ${t('titleVersion')}`}
          >
            <defs>
              <linearGradient id="leafShield" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4ade80" />
                <stop offset="100%" stopColor="#15803d" />
              </linearGradient>
            </defs>
            <path
              d="M28 18 C48 8, 74 22, 74 52 C74 82, 46 100, 32 104 C18 96, 8 76, 8 48 C8 28, 18 22, 28 18 Z"
              fill="url(#leafShield)"
              stroke="#052e16"
              strokeWidth="4"
            />
            <circle cx="42" cy="48" r="14" fill="#facc15" stroke="#713f12" strokeWidth="3" />
            <circle cx="37" cy="45" r="2.5" fill="#1c1917" />
            <circle cx="47" cy="45" r="2.5" fill="#1c1917" />
            <path d="M37 52 Q42 57 47 52" fill="none" stroke="#713f12" strokeWidth="2.5" strokeLinecap="round" />
            <text
              x="92"
              y="56"
              fill="#f8fafc"
              fontSize="44"
              fontWeight="700"
              fontFamily="Fredoka, sans-serif"
              stroke="#0f172a"
              strokeWidth="6"
              paintOrder="stroke fill"
            >
              PVZ V2026
            </text>
            <text
              x="94"
              y="90"
              fill="#fde047"
              fontSize="18"
              fontWeight="700"
              letterSpacing="1.8"
              fontFamily="Fredoka, sans-serif"
              stroke="#451a03"
              strokeWidth="4"
              paintOrder="stroke fill"
            >
              {t('titleVersion')}
            </text>
          </svg>

          <p className="mt-3 max-w-md text-sm sm:text-base leading-relaxed text-stone-200">
            {t('titleTagline')}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-sm text-stone-300 font-mono-nums">
            <span>
              {t('worldsLabel')}: {unlockedWorldsCount}/38
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t('plantsLabel')}: {unlockedPlantsCount}/{PLANT_ORDER.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t('enemiesLabel')}: {SELECTABLE_ENEMY_ORDER.length}</span>
          </div>
        </div>

        <div className="my-5">
          <PWAInstallBanner
            visible={showPwaBanner}
            onInstall={onInstallApp}
            onDismiss={onDismissPwaBanner}
          />

          <nav aria-label="Menú principal" className="flex w-full max-w-md flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onPlayCampaign}
              className="flex items-center justify-between gap-3 rounded-xl border-2 border-emerald-300/60 bg-emerald-600 px-6 py-3.5 text-left text-lg font-semibold text-white shadow-lg transition-transform duration-150 hover:-translate-y-0.5 hover:bg-emerald-500 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-emerald-300 whitespace-nowrap"
            >
              <span className="flex items-center gap-3 font-display">
                <Play className="h-5 w-5 fill-current" />
                {t('playCampaign')}
              </span>
              <span className="text-sm font-mono-nums text-emerald-100">{t('levelsCount')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenZombBox}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-amber-400/70 bg-amber-600 px-5 py-3 text-left text-base font-semibold text-stone-950 shadow-md transition-transform duration-150 hover:-translate-y-0.5 hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <span className="flex items-center gap-2.5 font-display whitespace-nowrap">
                <FlaskConical className="h-5 w-5 shrink-0" />
                {t('zombBoxTitle')}
              </span>
              <span className="min-w-0 truncate text-[11px] sm:text-xs font-semibold text-stone-900">{t('zombBoxSub')}</span>
            </button>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                data-testid="open-shop-btn"
                onClick={onOpenShop}
                className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/60 bg-amber-950/80 px-4 py-3 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-900/80 focus-visible:outline-2 focus-visible:outline-amber-300 whitespace-nowrap"
              >
                <ShoppingBag className="h-4 w-4 text-amber-300" />
                {t('crazyDaveShop')}
              </button>

              <button
                type="button"
                data-testid="open-daily-btn"
                onClick={onOpenDailyStreak}
                className="relative flex items-center justify-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-950/80 px-4 py-3 text-sm font-bold text-emerald-200 transition-colors hover:bg-emerald-900/80 focus-visible:outline-2 focus-visible:outline-emerald-300 whitespace-nowrap"
              >
                <CalendarCheck2 className="h-4 w-4 text-emerald-300" />
                {t('dailyStreak')}
                {canClaimDaily && (
                  <span
                    aria-label={t('dailyStreak')}
                    className="h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-stone-950"
                  />
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={onOpenWorldMap}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-stone-700 bg-stone-900/90 px-4 py-2.5 text-sm font-medium text-stone-100 transition-colors hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-emerald-400 whitespace-nowrap"
              >
                <Compass className="h-4 w-4 text-emerald-400" />
                {t('worldMap')}
              </button>
              <button
                type="button"
                onClick={onOpenAlmanac}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-stone-700 bg-stone-900/90 px-4 py-2.5 text-sm font-medium text-stone-100 transition-colors hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-emerald-400 whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4 text-amber-400" />
                {t('almanac')}
              </button>
              <button
                type="button"
                data-testid="open-settings-btn"
                onClick={onOpenOptions}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-stone-700 bg-stone-900/90 px-4 py-2.5 text-sm font-medium text-stone-100 transition-colors hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-emerald-400 whitespace-nowrap"
              >
                <Settings className="h-4 w-4 text-stone-300" />
                {t('settings')}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                data-testid="open-mobile-qr-btn"
                onClick={onOpenMobileQr}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-stone-900/90 px-4 py-2.5 text-xs font-bold text-emerald-200 transition-colors hover:bg-emerald-950/70 whitespace-nowrap cursor-pointer"
              >
                <Smartphone className="h-4 w-4 text-emerald-400" />
                <QrCode className="h-3.5 w-3.5 text-emerald-300" />
                <span>📱 Jugar en Celular</span>
              </button>
              <button
                type="button"
                data-testid="open-save-backup-btn"
                onClick={onOpenSaveBackup}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-stone-900/90 px-4 py-2.5 text-xs font-bold text-sky-200 transition-colors hover:bg-sky-950/70 whitespace-nowrap cursor-pointer"
              >
                <FileJson className="h-4 w-4 text-sky-400" />
                <span>💾 Descargar Juego / Respaldo</span>
              </button>
            </div>
          </nav>
        </div>

        {!device.isTouchDevice && (
          <p className="text-xs text-stone-400 sm:whitespace-nowrap">{t('shortcutsHint')}</p>
        )}
      </main>
    </div>
  );
}
