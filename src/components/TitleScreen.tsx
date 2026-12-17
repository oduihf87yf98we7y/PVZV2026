import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  Coins,
  Compass,
  Download,
  FileJson,
  FlaskConical,
  GraduationCap,
  KeyRound,
  QrCode,
  Settings,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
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
  onOpenWorkshop: () => void;
  onStartTutorial: () => void;
  onOpenOptions: () => void;
}

const PORTAL_SPARKS = [
  { angle: 0, dist: 122, size: 6, delay: '0s' },
  { angle: 45, dist: 114, size: 5, delay: '0.3s' },
  { angle: 90, dist: 128, size: 7, delay: '0.6s' },
  { angle: 135, dist: 116, size: 5, delay: '0.9s' },
  { angle: 180, dist: 124, size: 6, delay: '1.2s' },
  { angle: 225, dist: 112, size: 5, delay: '1.5s' },
  { angle: 270, dist: 126, size: 7, delay: '1.8s' },
  { angle: 315, dist: 118, size: 5, delay: '2.1s' },
];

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
  onOpenWorkshop,
  onStartTutorial,
  onOpenOptions,
}: TitleScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { t } = useI18n();
  const device = useDeviceMode();
  const [portalAbsorbing, setPortalAbsorbing] = useState(false);

  const launchCampaignThroughPortal = () => {
    setPortalAbsorbing(true);
    try {
      soundEngine.playPlantFood();
    } catch {
      // Ignore autoplay lock
    }
    onPlayCampaign();
  };
  const launchRef = useRef(launchCampaignThroughPortal);
  launchRef.current = launchCampaignThroughPortal;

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
      if (lastDraw !== 0 && now - lastDraw < 30) return;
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
        launchRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const LogoMark = ({ compact = false }: { compact?: boolean }) => (
    <svg
      viewBox="0 0 460 118"
      className={compact ? 'w-full max-w-[195px]' : 'w-full max-w-[360px]'}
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
  );

  const CampaignPortal = ({ compact = false }: { compact?: boolean }) => {
    const outerSize = compact ? 'h-36 w-36 sm:h-44 sm:w-44' : 'h-60 w-60 lg:h-72 lg:w-72';
    return (
      <div className="relative flex flex-col items-center justify-center">
        {/* Sharp High-Contrast Title Badge Above Portal */}
        <div className="mb-1.5 sm:mb-2.5 text-center pointer-events-none select-none">
          <div className="inline-flex flex-col items-center rounded-2xl border border-cyan-300/60 bg-slate-950/70 px-3.5 py-1.5 backdrop-blur-md shadow-[0_6px_24px_rgba(6,182,212,0.4)]">
            <span
              className={`font-display font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-white via-cyan-100 to-cyan-400 drop-shadow-[0_2px_10px_rgba(34,211,238,0.8)] ${
                compact ? 'text-base sm:text-xl' : 'text-2xl sm:text-3xl lg:text-[2.1rem]'
              }`}
            >
              JUGAR CAMPAÑA
            </span>
            <span className="text-[10px] sm:text-xs font-bold text-cyan-200 font-mono-nums">
              {t('levelsCount')} · 38 Mundos
            </span>
          </div>
        </div>

        {/* Multi-Layered Glowing Energy Portal */}
        <button
          type="button"
          data-start="true"
          data-testid="campaign-portal-btn"
          onClick={launchCampaignThroughPortal}
          aria-label="Jugar Campaña"
          className={`group relative flex ${outerSize} items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300 ${
            portalAbsorbing ? 'animate-portal-absorb z-50' : 'hover:scale-105'
          }`}
        >
          {/* Outer Luminous Aura */}
          <span
            aria-hidden="true"
            className="animate-portal-breathe pointer-events-none absolute -inset-5 rounded-full bg-gradient-to-tr from-cyan-500/30 via-sky-400/25 to-emerald-400/30 blur-2xl group-hover:from-cyan-400/45 group-hover:to-emerald-300/40"
          />

          {/* Layer 1: Outer Dashed Energy Ring */}
          <span
            aria-hidden="true"
            className="animate-portal-spin pointer-events-none absolute inset-0 rounded-full border-[3px] border-dashed border-cyan-300/90 shadow-[0_0_28px_rgba(34,211,238,0.75)]"
          />

          {/* Layer 2: Mid Glowing Segmented Ring */}
          <span
            aria-hidden="true"
            className="animate-portal-spin-rev pointer-events-none absolute inset-2.5 rounded-full border-[4px] border-t-white border-r-emerald-300 border-b-sky-500/50 border-l-cyan-200/95 opacity-95 shadow-[inset_0_0_16px_rgba(103,232,249,0.7)]"
          />

          {/* Layer 3: Inner Pulse Rim */}
          <span
            aria-hidden="true"
            className="animate-portal-breathe pointer-events-none absolute inset-4 rounded-full border-2 border-cyan-100/80 shadow-[0_0_20px_rgba(165,243,252,0.8)]"
          />

          {/* Swirling Inner Vortex Gradient */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-5 rounded-full bg-[radial-gradient(circle_at_center,#ffffff_0%,#a5f3fc_24%,#22d3ee_52%,#0284c7_78%,#082f49_100%)] shadow-[inset_0_0_36px_rgba(255,255,255,0.9),0_0_42px_rgba(56,189,248,0.9)]"
          />

          {/* Inner Swirling Conic Rays */}
          <span
            aria-hidden="true"
            className="animate-portal-spin pointer-events-none absolute inset-6 rounded-full opacity-70 mix-blend-screen"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.9) 34deg, transparent 84deg, rgba(103,232,249,0.85) 160deg, transparent 220deg, rgba(52,211,153,0.75) 290deg, transparent 360deg)',
            }}
          />

          {/* Inward-Absorbing Portal Particles */}
          {PORTAL_SPARKS.map((sp, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className="animate-portal-particle-in pointer-events-none absolute left-1/2 top-1/2 rounded-full bg-cyan-100 shadow-[0_0_12px_#67e8f9]"
              style={
                {
                  width: compact ? sp.size * 0.75 : sp.size,
                  height: compact ? sp.size * 0.75 : sp.size,
                  '--ang': `${sp.angle}deg`,
                  '--dist': `${compact ? Math.round(sp.dist * 0.68) : sp.dist}px`,
                  animationDelay: sp.delay,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Portal Center Core Icon & High-Contrast CTA */}
          <span className="relative z-10 flex flex-col items-center justify-center gap-1 rounded-full bg-slate-950/50 px-5 py-3.5 backdrop-blur-sm border-2 border-white/60 shadow-[0_0_24px_rgba(255,255,255,0.45)] group-hover:bg-slate-950/35">
            <Compass className={`${compact ? 'h-8 w-8' : 'h-11 w-11'} text-white drop-shadow-[0_2px_10px_rgba(34,211,238,1)]`} />
            <span className={`${compact ? 'text-xs' : 'text-sm'} font-display font-extrabold tracking-widest text-white drop-shadow`}>
              ENTRAR
            </span>
          </span>
        </button>
      </div>
    );
  };

  return (
    <div className="relative h-[100dvh] w-[100vw] overflow-x-hidden overflow-y-auto bg-stone-950">
      <canvas
        ref={canvasRef}
        data-testid="title-canvas"
        className="fixed inset-0 h-full w-full pointer-events-none"
      />

      {/* Portal Immersion / Absorption Radial Cyan Flash */}
      {portalAbsorbing && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(236,254,255,0.95)_0%,rgba(34,211,238,0.85)_40%,rgba(8,51,68,0.95)_100%)] animate-pulse"
        />
      )}

      <div
        className="relative z-10 flex min-h-[100dvh] w-full flex-col justify-between gap-2"
        style={
          device.isMobileUI
            ? {
                paddingTop: 'max(0.45rem, env(safe-area-inset-top))',
                paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
                paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
                paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
              }
            : {
                paddingTop: '1.1rem',
                paddingBottom: '1.1rem',
                paddingLeft: '2.25rem',
                paddingRight: '2.25rem',
              }
        }
      >
        {/* Top Bar: Brand Left + Resources/Actions Right */}
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <LogoMark compact={device.isMobileUI} />
            {!device.isMobileUI && (
              <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-stone-700/70 bg-stone-950/65 px-3 py-1.5 text-xs text-stone-200 font-mono-nums backdrop-blur-sm">
                <span>
                  {t('worldsLabel')}: {unlockedWorldsCount}/38
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('plantsLabel')}: {unlockedPlantsCount}/{PLANT_ORDER.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('enemiesLabel')}: {SELECTABLE_ENEMY_ORDER.length}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            {!isOnline && (
              <div className="flex min-h-[38px] items-center gap-1 rounded-lg border border-sky-400/60 bg-sky-950/85 px-2.5 py-1 text-[11px] font-bold text-sky-200">
                <WifiOff className="h-3.5 w-3.5 text-sky-300" />
                <span className="hidden sm:inline">{t('offlineBadge')}</span>
              </div>
            )}
            {!isStandalone && (
              <button
                type="button"
                data-testid="header-install-app-btn"
                data-install-ready={canPromptInstall ? 'true' : 'false'}
                onClick={onInstallApp}
                className="flex min-h-[38px] items-center gap-1 rounded-lg border border-emerald-400/70 bg-emerald-900/85 hover:bg-emerald-800 px-2.5 py-1 text-[11px] font-bold text-emerald-100 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-emerald-300" />
                <span>{t('installAppBtn')}</span>
              </button>
            )}
            {finalTrophyEarned && (
              <div className="flex min-h-[38px] items-center gap-1 rounded-lg border border-yellow-400/70 bg-yellow-950/85 px-2.5 py-1 text-[11px] font-bold text-yellow-300">
                <span>{t('goldenTrophyBadge')}</span>
              </div>
            )}
            <div
              data-testid="title-coins-counter"
              className="flex min-h-[38px] items-center gap-1 rounded-lg border border-amber-400/50 bg-stone-900/85 px-2.5 py-1 text-xs font-bold text-amber-300 font-mono-nums backdrop-blur-sm"
            >
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span>{coins}</span>
            </div>
            <div className="flex min-h-[38px] items-center gap-1 rounded-lg border border-amber-500/40 bg-stone-900/85 px-2.5 py-1 text-xs font-bold text-amber-300 font-mono-nums backdrop-blur-sm">
              <KeyRound className="h-3.5 w-3.5 text-amber-400" />
              <span>{universalKeys}</span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? t('active') : t('muted')}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-stone-700 bg-stone-900/85 text-stone-200 backdrop-blur-sm hover:bg-stone-800 cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Explicit 3-Column Hub (PC & Mobile Landscape): Left Controls | Center Portal | Right Live Garden */}
        <main className="my-auto grid w-full max-w-[1440px] mx-auto grid-cols-12 items-center gap-2 sm:gap-4">
          {/* Column 1 (Left): Neat Scrollable Tools & Modes Panel including EL TALLER */}
          <nav
            aria-label="Menú principal"
            className={`col-span-5 sm:col-span-4 flex flex-col gap-1.5 sm:gap-2 rounded-2xl border border-amber-700/45 bg-stone-950/72 backdrop-blur-md shadow-2xl overflow-y-auto ${
              device.isMobileUI ? 'max-h-[calc(100dvh-100px)] p-2' : 'max-h-[calc(100dvh-130px)] p-3.5'
            }`}
          >
            <button
              type="button"
              data-testid="open-workshop-btn"
              onClick={onOpenWorkshop}
              className={`flex items-center justify-between gap-1.5 rounded-xl border-2 border-amber-300/80 bg-gradient-to-r from-amber-600 via-orange-500 to-amber-500 px-3 py-1.5 text-left font-bold text-stone-950 shadow-[0_4px_16px_rgba(245,158,11,0.35)] hover:brightness-110 cursor-pointer ${
                device.isMobileUI ? 'min-h-[38px] text-xs' : 'min-h-[44px] text-sm'
              }`}
            >
              <span className="flex items-center gap-1.5 font-display whitespace-nowrap">
                <Wrench className="h-4 w-4 shrink-0" />
                EL TALLER
              </span>
              <span className="rounded-md bg-stone-950/20 px-1.5 py-0.5 text-[10px] font-extrabold text-stone-950">
                Crear
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenZombBox}
              className={`flex items-center justify-between gap-1.5 rounded-xl border border-amber-400/70 bg-amber-500/95 px-3 py-1.5 text-left font-bold text-stone-950 shadow-md hover:bg-amber-400 cursor-pointer ${
                device.isMobileUI ? 'min-h-[36px] text-xs' : 'min-h-[42px] text-sm'
              }`}
            >
              <span className="flex items-center gap-1.5 font-display whitespace-nowrap">
                <FlaskConical className="h-4 w-4 shrink-0" />
                {t('zombBoxTitle')}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold text-stone-900 font-mono-nums">Sandbox ∞</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="open-shop-btn"
                onClick={onOpenShop}
                className={`flex items-center justify-center gap-1 rounded-xl border border-amber-500/60 bg-amber-950/80 px-2 py-1.5 text-[11px] sm:text-xs font-bold text-amber-200 hover:bg-amber-900/80 cursor-pointer ${
                  device.isMobileUI ? 'min-h-[36px]' : 'min-h-[42px]'
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-300 shrink-0" />
                <span className="truncate">{device.isMobileUI ? t('shopShort') : t('crazyDaveShop')}</span>
              </button>

              <button
                type="button"
                onClick={onOpenAlmanac}
                className={`flex items-center justify-center gap-1 rounded-xl border border-emerald-500/50 bg-stone-900/90 px-2 py-1.5 text-[11px] sm:text-xs font-bold text-stone-100 hover:bg-stone-800 cursor-pointer ${
                  device.isMobileUI ? 'min-h-[36px]' : 'min-h-[42px]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400 shrink-0" />
                <span className="truncate">{t('almanac')}</span>
              </button>

              <button
                type="button"
                onClick={onOpenWorldMap}
                className={`flex items-center justify-center gap-1 rounded-xl border border-stone-700 bg-stone-900/90 px-2 py-1.5 text-[11px] sm:text-xs font-semibold text-stone-100 hover:bg-stone-800 cursor-pointer ${
                  device.isMobileUI ? 'min-h-[36px]' : 'min-h-[42px]'
                }`}
              >
                <Compass className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-400 shrink-0" />
                <span className="truncate">{t('worldMap')}</span>
              </button>

              <button
                type="button"
                data-testid="open-daily-btn"
                onClick={onOpenDailyStreak}
                className={`relative flex items-center justify-center gap-1 rounded-xl border border-emerald-500/50 bg-emerald-950/80 px-2 py-1.5 text-[11px] sm:text-xs font-bold text-emerald-200 hover:bg-emerald-900/80 cursor-pointer ${
                  device.isMobileUI ? 'min-h-[36px]' : 'min-h-[42px]'
                }`}
              >
                <CalendarCheck2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-300 shrink-0" />
                <span className="truncate">{t('dailyStreak')}</span>
                {canClaimDaily && (
                  <span
                    aria-label={t('dailyStreak')}
                    className="h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-stone-950 shrink-0"
                  />
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="open-tutorial-btn"
                onClick={onStartTutorial}
                className={`flex items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-stone-900/90 px-2 py-1.5 text-[11px] sm:text-xs font-bold text-amber-200 hover:bg-amber-950/60 cursor-pointer ${
                  device.isMobileUI ? 'min-h-[34px]' : 'min-h-[40px]'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-300 shrink-0" />
                <span className="truncate">Tutorial</span>
              </button>

              <button
                type="button"
                data-testid="open-settings-btn"
                onClick={onOpenOptions}
                className={`flex items-center justify-center gap-1 rounded-xl border border-stone-700 bg-stone-900/90 px-2 py-1.5 text-[11px] sm:text-xs font-semibold text-stone-100 hover:bg-stone-800 cursor-pointer ${
                  device.isMobileUI ? 'min-h-[34px]' : 'min-h-[40px]'
                }`}
              >
                <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-stone-300 shrink-0" />
                <span className="truncate">{t('settings')}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="open-save-backup-btn"
                onClick={onOpenSaveBackup}
                className="flex min-h-[34px] items-center justify-center gap-1 rounded-xl border border-sky-400/45 bg-stone-900/90 px-2 py-1 text-[10px] sm:text-[11px] font-bold text-sky-200 hover:bg-sky-950/70 cursor-pointer"
              >
                <FileJson className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                <span className="truncate">Respaldo</span>
              </button>

              <button
                type="button"
                data-testid="open-mobile-qr-btn"
                onClick={onOpenMobileQr}
                className="flex min-h-[34px] items-center justify-center gap-1 rounded-xl border border-emerald-400/45 bg-stone-900/90 px-2 py-1 text-[10px] sm:text-[11px] font-bold text-emerald-200 hover:bg-emerald-950/70 cursor-pointer"
              >
                <Smartphone className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <QrCode className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                <span className="truncate">Celular (QR)</span>
              </button>
            </div>

            <PWAInstallBanner
              visible={showPwaBanner}
              compact={device.isMobileUI}
              onInstall={onInstallApp}
              onDismiss={onDismissPwaBanner}
            />
          </nav>

          {/* Column 2 (Center): Giant Animated Cyan Campaign Portal */}
          <section className="col-span-4 flex flex-col items-center justify-center py-1">
            <CampaignPortal compact={device.isMobileUI} />
          </section>

          {/* Column 3 (Right): Unobstructed Live Mini-Battle Lawn Window */}
          <div className="col-span-3 sm:col-span-4 flex flex-col items-end justify-end self-end pb-1 pointer-events-none">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-stone-950/70 px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-emerald-200 backdrop-blur-sm shadow-lg">
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-300" />
              <span>Jardín en vivo · El Apio</span>
            </div>
          </div>
        </main>

        {/* Bottom Subtle Footer */}
        <footer className="flex items-center justify-between text-[11px] text-stone-300/80">
          {!device.isTouchDevice ? (
            <span>{t('shortcutsHint')}</span>
          ) : (
            <span className="font-mono-nums">
              {unlockedWorldsCount}/38 {t('worldsLabel')} · {unlockedPlantsCount}/{PLANT_ORDER.length} {t('plantsLabel')}
            </span>
          )}
          <span className="hidden sm:inline text-stone-400">Jalil&apos;s Entertainment</span>
        </footer>
      </div>
    </div>
  );
}
