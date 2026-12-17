import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Coins, Shovel, ShoppingBag, Sparkles, Sun } from 'lucide-react';
import { useI18n } from '../game/i18n';
import { drawCrazyDavePortrait } from '../game/renderer';
import { SHOP_CATALOG, ShopCatalogItem } from '../game/shopData';
import { PlantId, SaveData, ShopItemId } from '../game/types';
import { PlantMiniArena } from './PlantMiniArena';
import { PlantThumb } from './SpriteThumb';

interface CrazyDaveShopViewProps {
  save: SaveData;
  onBuyItem: (itemId: ShopItemId) => void;
  onBack: () => void;
}

const VAN_GARLAND_BULBS = [
  '#fde047',
  '#fb923c',
  '#4ade80',
  '#38bdf8',
  '#f472b6',
  '#fde047',
  '#fb923c',
  '#4ade80',
  '#38bdf8',
  '#f472b6',
  '#fde047',
  '#fb923c',
];

const VAN_MOTES = [
  { left: '12%', top: '28%', delay: '0s', size: 4 },
  { left: '28%', top: '64%', delay: '0.7s', size: 3 },
  { left: '44%', top: '22%', delay: '1.3s', size: 5 },
  { left: '66%', top: '48%', delay: '0.4s', size: 4 },
  { left: '84%', top: '31%', delay: '1.1s', size: 3 },
  { left: '91%', top: '72%', delay: '1.7s', size: 4 },
];

const CONFETTI_PIECES = [
  { tx: '-75px', ty: '-85px', color: '#fde047' },
  { tx: '-42px', ty: '-105px', color: '#4ade80' },
  { tx: '-14px', ty: '-92px', color: '#38bdf8' },
  { tx: '22px', ty: '-108px', color: '#f472b6' },
  { tx: '58px', ty: '-86px', color: '#fb923c' },
  { tx: '88px', ty: '-68px', color: '#fde047' },
  { tx: '-64px', ty: '-44px', color: '#34d399' },
  { tx: '64px', ty: '-42px', color: '#facc15' },
  { tx: '0px', ty: '-120px', color: '#ffffff' },
];

export function CrazyDaveShopView({ save, onBuyItem, onBack }: CrazyDaveShopViewProps) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<'all' | 'plant' | 'upgrade'>('all');
  const [hoveredId, setHoveredId] = useState<ShopItemId>(SHOP_CATALOG[0].id);
  const [feedback, setFeedback] = useState<string>(
    '¡Bienvenido a la cajuela de mi furgoneta! Toca cualquier planta para probarla en vivo.',
  );
  const [confettiNonce, setConfettiNonce] = useState(0);
  const daveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const reactionRef = useRef<{ excited: number; talking: number }>({ excited: 0.4, talking: 0.6 });

  const activeItem: ShopCatalogItem =
    SHOP_CATALOG.find((i) => i.id === hoveredId) ?? SHOP_CATALOG[0];

  // Typewriter effect for Crazy Dave's dynamic dialogue
  const fullQuote = activeItem.daveQuote;
  const [typedQuote, setTypedQuote] = useState(fullQuote);

  useEffect(() => {
    reactionRef.current = { excited: 0.95, talking: 1.0 };
    let idx = 0;
    setTypedQuote('');
    const interval = window.setInterval(() => {
      idx += 2;
      if (idx >= fullQuote.length) {
        setTypedQuote(fullQuote);
        reactionRef.current.talking = 0;
        window.clearInterval(interval);
      } else {
        setTypedQuote(fullQuote.slice(0, idx));
      }
    }, 18);
    return () => window.clearInterval(interval);
  }, [fullQuote]);

  useEffect(() => {
    const canvas = daveCanvasRef.current;
    if (!canvas) return;
    let raf = 0;
    const start = performance.now();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(280 * dpr);
    canvas.height = Math.round(210 * dpr);

    const frame = (now: number) => {
      const elapsed = (now - start) / 1000;
      // Smoothly decay excited reaction back toward subtle lively idle
      reactionRef.current.excited = Math.max(0.1, reactionRef.current.excited * 0.975);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Warm illuminated wooden van interior backdrop behind Crazy Dave
        const bg = ctx.createRadialGradient(140, 82, 16, 140, 105, 170);
        bg.addColorStop(0, '#78350f');
        bg.addColorStop(0.55, '#451a03');
        bg.addColorStop(1, '#1c1109');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 280, 210);

        // Wooden van slats + metal frame trim
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.12)';
        ctx.lineWidth = 1.5;
        for (let y = 26; y < 210; y += 30) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(280, y);
          ctx.stroke();
        }
        // Hanging warm bulb glow at top of trunk
        for (let i = 0; i < 5; i++) {
          const bx = 34 + i * 53;
          const by = 14 + Math.sin(i * 0.8) * 5;
          const pulse = 0.65 + 0.35 * Math.sin(elapsed * 3.2 + i);
          ctx.fillStyle = `rgba(253, 224, 71, ${0.22 * pulse})`;
          ctx.beginPath();
          ctx.arc(bx, by, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
          ctx.beginPath();
          ctx.arc(bx, by, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        drawCrazyDavePortrait(ctx, 140, 128, 168, elapsed, reactionRef.current);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const visibleItems = SHOP_CATALOG.filter((item) => {
    if (filter === 'all') return true;
    return item.kind === filter;
  });

  const handleSelectItem = (item: ShopCatalogItem) => {
    setHoveredId(item.id);
    reactionRef.current = { excited: 1, talking: 1 };
  };

  const handleBuy = (item: ShopCatalogItem) => {
    if (save.purchasedShopItems.includes(item.id)) return;
    if (save.coins < item.price) {
      reactionRef.current = { excited: 0.7, talking: 0.9 };
      setFeedback(`¡Te faltan ${item.price - save.coins} monedas para ${item.name}! Juega niveles o reclama tu racha diaria.`);
      return;
    }
    onBuyItem(item.id);
    reactionRef.current = { excited: 1.0, talking: 1.0 };
    setConfettiNonce((n) => n + 1);
    setFeedback(`¡Trato hecho! "${item.name}" ya está listo en tu inventario.`);
  };

  const renderUpgradeIcon = (id: ShopItemId) => {
    if (id === 'golden_shovel') return <Shovel className="h-7 w-7 text-amber-300" />;
    if (id === 'starter_sun_pouch') return <Sun className="h-7 w-7 text-amber-300" />;
    return <Sparkles className="h-7 w-7 text-emerald-300" />;
  };

  return (
    <div
      className="relative min-h-[100dvh] w-[100vw] overflow-x-hidden overflow-y-auto text-amber-50"
      style={{
        background:
          'repeating-linear-gradient(180deg, #321d10 0px, #321d10 42px, #29170c 42px, #29170c 46px, #3a2314 46px, #3a2314 88px)',
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      {/* Warm Van Roof Metal Trim + Garland Lights */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-around border-b-4 border-stone-800/80 bg-gradient-to-b from-stone-900/90 to-transparent py-1.5"
      >
        {VAN_GARLAND_BULBS.map((col, idx) => (
          <span
            key={idx}
            className="h-2.5 w-2.5 rounded-full animate-pulse"
            style={{
              backgroundColor: col,
              boxShadow: `0 0 12px ${col}`,
              animationDelay: `${idx * 180}ms`,
            }}
          />
        ))}
      </div>

      {/* Floating Warm Dust Motes */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {VAN_MOTES.map((m, idx) => (
          <span
            key={idx}
            className="animate-float-mote absolute rounded-full bg-amber-200/45 shadow-[0_0_8px_rgba(251,191,36,0.45)]"
            style={{
              left: m.left,
              top: m.top,
              width: m.size,
              height: m.size,
              animationDelay: m.delay,
            }}
          />
        ))}
      </div>

      {/* Purchase Celebration Confetti & Coins Burst */}
      {confettiNonce > 0 && (
        <div
          key={confettiNonce}
          aria-hidden="true"
          className="pointer-events-none fixed left-1/2 top-1/3 z-50"
        >
          {CONFETTI_PIECES.map((c, idx) => (
            <span
              key={idx}
              className="animate-confetti-pop absolute h-3 w-3 rounded-sm shadow"
              style={
                {
                  backgroundColor: c.color,
                  '--tx': c.tx,
                  '--ty': c.ty,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-7xl pt-2">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-700/60 bg-stone-900/85 px-4 py-3 shadow-xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/80 px-3.5 py-2 text-sm font-bold text-amber-100 hover:bg-amber-900 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('back')}
            </button>
            <div>
              <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-bold font-display text-amber-300 drop-shadow">
                <ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6 text-amber-400" />
                {t('crazyDaveShop')}
              </h1>
              <p className="text-xs text-amber-200/80">{t('shopSub')}</p>
            </div>
          </div>

          <div
            data-testid="shop-coins-balance"
            className="flex items-center gap-2 rounded-xl border-2 border-amber-400/70 bg-amber-950/90 px-4 py-2 text-base font-bold text-amber-300 font-mono-nums shadow-lg"
          >
            <Coins className="h-5 w-5 text-amber-400" />
            <span>
              {save.coins} {t('coinsWord')}
            </span>
          </div>
        </header>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Crazy Dave Animated Host + Wide Live Preview */}
          <aside className="lg:col-span-5 xl:col-span-4 rounded-2xl border-2 border-amber-600/50 bg-[#24160d]/95 p-3.5 sm:p-4 h-fit space-y-3.5 shadow-2xl">
            <div className="relative overflow-hidden rounded-xl border-2 border-amber-500/45 bg-[#1c1109] shadow-inner">
              <canvas
                ref={daveCanvasRef}
                data-testid="crazy-dave-canvas"
                className="block w-full"
                style={{ height: 205 }}
              />
              <div className="pointer-events-none absolute bottom-2 left-2 rounded-md border border-amber-400/40 bg-stone-950/75 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                Crazy Dave · Cajuela Viva
              </div>
            </div>

            {/* Typewriter Speech Bubble */}
            <div className="relative rounded-xl border-2 border-amber-400/55 bg-amber-50 px-3.5 py-3 text-stone-900 shadow-lg">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
                {t('daveSays')}
              </div>
              <p
                data-testid="crazy-dave-quote"
                className="mt-1 min-h-[3.2rem] text-sm font-medium leading-relaxed text-stone-900"
              >
                “{typedQuote}”
              </p>
            </div>

            {/* Enlarged Dynamic Live Plant Preview */}
            {activeItem.kind === 'plant' && (
              <div className="space-y-1.5 rounded-xl border border-emerald-500/40 bg-stone-950/75 p-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                  <span>Vista previa en vivo · {activeItem.name}</span>
                  <span className="text-amber-300 font-mono-nums">{activeItem.price} 🪙</span>
                </div>
                <PlantMiniArena plantId={activeItem.id as PlantId} />
              </div>
            )}

            <div className="rounded-xl border border-amber-600/35 bg-stone-950/75 p-2.5 text-xs font-medium text-amber-100">
              {feedback}
            </div>
          </aside>

          {/* Living Craft-Wood Shop Catalog */}
          <section className="lg:col-span-7 xl:col-span-8 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-700/45 bg-stone-900/75 px-3 py-2 backdrop-blur-sm">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', `${t('filterAll')} (${SHOP_CATALOG.length})`],
                    ['plant', `${t('filterPlants')} (${SHOP_CATALOG.filter((i) => i.kind === 'plant').length})`],
                    ['upgrade', `${t('filterUpgrades')} (3)`],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilter(k)}
                    className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer ${
                      filter === k
                        ? 'border-amber-300 bg-amber-500 text-stone-950 shadow'
                        : 'border-amber-700/40 bg-stone-950/70 text-amber-100/80 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-xs font-bold text-amber-200 font-mono-nums">
                {t('ownedBadge')}: {save.purchasedShopItems.length}/{SHOP_CATALOG.length}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {visibleItems.map((item) => {
                const owned = save.purchasedShopItems.includes(item.id);
                const canAfford = save.coins >= item.price;
                const isSelected = hoveredId === item.id;

                return (
                  <article
                    key={item.id}
                    onMouseEnter={() => handleSelectItem(item)}
                    onFocus={() => handleSelectItem(item)}
                    onClick={() => handleSelectItem(item)}
                    className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border-2 p-3.5 shadow-lg transition-all duration-150 hover:-translate-y-0.5 ${
                      owned
                        ? 'border-emerald-400/70 bg-gradient-to-b from-emerald-950/85 to-stone-900/95'
                        : isSelected
                        ? 'border-amber-300 bg-gradient-to-b from-[#4a2e18] to-[#2c1b0e] ring-2 ring-amber-400/40'
                        : canAfford
                        ? 'border-amber-500/60 bg-gradient-to-b from-[#3d2514] to-[#25160c] hover:border-amber-300'
                        : 'border-amber-900/50 bg-[#23160d]/90 hover:border-amber-700/70'
                    }`}
                  >
                    {/* Affordable Golden Sparkle Glint */}
                    {canAfford && !owned && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-2 top-2 text-amber-300 animate-pulse"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                    )}

                    <div>
                      <div className="flex items-start gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-[#f6ebd3]/10 shadow-inner">
                          {item.kind === 'plant' ? (
                            <PlantThumb plantId={item.id as PlantId} size={46} animated popKey={isSelected ? 1 : 0} />
                          ) : (
                            renderUpgradeIcon(item.id)
                          )}
                        </div>
                        <div className="min-w-0 flex-1 pr-4">
                          <h2 className="truncate text-sm font-bold text-amber-50">{item.name}</h2>
                          <div className="mt-0.5 text-[11px] font-semibold text-amber-300">{item.tag}</div>
                          {item.badge && (
                            <div className="mt-0.5 text-[10px] font-bold text-sky-300">{item.badge}</div>
                          )}
                        </div>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-amber-100/85">{item.summary}</p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-amber-700/35 pt-2.5">
                      <span className="flex items-center gap-1 text-sm font-bold text-amber-300 font-mono-nums">
                        <Coins className="h-4 w-4 text-amber-400" />
                        {item.price}
                      </span>

                      {owned ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-900/70 px-3 py-1.5 text-xs font-bold text-emerald-200">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t('ownedBadge')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-testid={`buy-${item.id}`}
                          disabled={!canAfford}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleBuy(item);
                          }}
                          className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                            canAfford
                              ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-stone-950 shadow-md hover:from-amber-200 hover:to-amber-400 cursor-pointer'
                              : 'cursor-not-allowed border border-stone-700 bg-stone-800/80 text-stone-500'
                          }`}
                        >
                          {canAfford ? t('buyBtn') : t('insufficientBtn')}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
