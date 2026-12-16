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

export function CrazyDaveShopView({ save, onBuyItem, onBack }: CrazyDaveShopViewProps) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<'all' | 'plant' | 'upgrade'>('all');
  const [hoveredId, setHoveredId] = useState<ShopItemId>(SHOP_CATALOG[0].id);
  const [feedback, setFeedback] = useState<string>(
    '¡Bienvenido a la cajuela de la furgoneta! Todo se compra jugando, sin trucos.',
  );
  const daveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = daveCanvasRef.current;
    if (!canvas) return;
    let raf = 0;
    const start = performance.now();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 220 * dpr;
    canvas.height = 190 * dpr;

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const bg = ctx.createLinearGradient(0, 0, 0, 190);
        bg.addColorStop(0, '#1e293b');
        bg.addColorStop(1, '#0f172a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 220, 190);
        drawCrazyDavePortrait(ctx, 110, 114, 150, t);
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

  const activeItem: ShopCatalogItem =
    SHOP_CATALOG.find((i) => i.id === hoveredId) ?? SHOP_CATALOG[0];

  const handleBuy = (item: ShopCatalogItem) => {
    if (save.purchasedShopItems.includes(item.id)) return;
    if (save.coins < item.price) {
      setFeedback(`¡Te faltan ${item.price - save.coins} monedas para ${item.name}! Juega niveles o reclama tu racha diaria.`);
      return;
    }
    onBuyItem(item.id);
    setFeedback(`¡Trato hecho! "${item.name}" ya está desbloqueado en tu inventario.`);
  };

  const renderUpgradeIcon = (id: ShopItemId) => {
    if (id === 'golden_shovel') return <Shovel className="h-7 w-7 text-amber-300" />;
    if (id === 'starter_sun_pouch') return <Sun className="h-7 w-7 text-amber-300" />;
    return <Sparkles className="h-7 w-7 text-emerald-300" />;
  };

  return (
    <div className="min-h-screen bg-stone-950 px-6 py-7 text-stone-100">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-800 pb-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 rounded-lg border border-stone-700 bg-stone-900 px-4 py-2 text-sm font-medium text-stone-200 hover:bg-stone-800 whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('back')}
            </button>
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold font-display text-amber-300">
                <ShoppingBag className="h-6 w-6" />
                {t('crazyDaveShop')}
              </h1>
              <p className="text-xs text-stone-400">{t('shopSub')}</p>
            </div>
          </div>

          <div
            data-testid="shop-coins-balance"
            className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-950/60 px-4 py-2 text-base font-bold text-amber-300 font-mono-nums"
          >
            <Coins className="h-5 w-5 text-amber-400" />
            <span>
              {save.coins} {t('coinsWord')}
            </span>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Crazy Dave Animated Host Panel */}
          <aside className="rounded-2xl border border-amber-500/35 bg-stone-900 p-4 h-fit space-y-4">
            <div className="overflow-hidden rounded-xl border border-stone-800">
              <canvas
                ref={daveCanvasRef}
                data-testid="crazy-dave-canvas"
                className="w-full"
                style={{ height: 190 }}
              />
            </div>

            <div className="rounded-xl border border-amber-400/40 bg-stone-950 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                {t('daveSays')}
              </div>
              <p data-testid="crazy-dave-quote" className="mt-1.5 text-sm leading-relaxed text-stone-100">
                “{activeItem.daveQuote}”
              </p>
            </div>

            {activeItem.kind === 'plant' && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Vista previa en vivo · {activeItem.name}
                </div>
                <PlantMiniArena plantId={activeItem.id as PlantId} compact />
              </div>
            )}

            <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-3 text-xs text-stone-300">
              {feedback}
            </div>

            <div className="text-[11px] text-stone-400 space-y-1">
              <div>• Zombis: +10 plata / +25 oro · Jefe +100</div>
              <div>• Victoria: +40 nueva / +15 rep.</div>
              <div>• Podadoras intactas: +10 c/u</div>
            </div>
          </aside>

          {/* Shop Catalog */}
          <section className="lg:col-span-3 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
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
                    className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      filter === k
                        ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                        : 'border-stone-800 bg-stone-900 text-stone-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-stone-400 font-mono-nums">
                {t('ownedBadge')}: {save.purchasedShopItems.length}/{SHOP_CATALOG.length}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {visibleItems.map((item) => {
                const owned = save.purchasedShopItems.includes(item.id);
                const canAfford = save.coins >= item.price;

                return (
                  <article
                    key={item.id}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onFocus={() => setHoveredId(item.id)}
                    onClick={() => setHoveredId(item.id)}
                    className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 transition-colors ${
                      owned
                        ? 'border-emerald-500/60 bg-emerald-950/25'
                        : hoveredId === item.id
                        ? 'border-amber-400/70 bg-stone-900'
                        : 'border-stone-800 bg-stone-900/90 hover:border-stone-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-start gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-stone-700 bg-stone-950">
                          {item.kind === 'plant' ? (
                            <PlantThumb plantId={item.id as PlantId} size={46} />
                          ) : (
                            renderUpgradeIcon(item.id)
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate text-sm font-bold text-white">{item.name}</h2>
                          <div className="mt-0.5 text-[11px] font-semibold text-amber-300">{item.tag}</div>
                          {item.badge && (
                            <div className="mt-0.5 text-[10px] font-bold text-sky-300">{item.badge}</div>
                          )}
                        </div>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-stone-300">{item.summary}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-800/80 pt-3">
                      <span className="flex items-center gap-1 text-sm font-bold text-amber-300 font-mono-nums">
                        <Coins className="h-4 w-4 text-amber-400" />
                        {item.price}
                      </span>

                      {owned ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/50 bg-emerald-950/70 px-3 py-1.5 text-xs font-bold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t('ownedBadge')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-testid={`buy-${item.id}`}
                          disabled={!canAfford}
                          onClick={() => handleBuy(item)}
                          className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                            canAfford
                              ? 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                              : 'cursor-not-allowed border border-stone-700 bg-stone-800 text-stone-500'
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
