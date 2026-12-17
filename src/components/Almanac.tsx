import { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Lock, Search } from 'lucide-react';
import { useI18n } from '../game/i18n';
import { PLANT_ORDER, PLANTS_DB } from '../game/plantsData';
import { normalizeSearchText } from '../game/rules';
import { INITIAL_STARTER_PLANTS } from '../game/storage';
import { EnemyId, PlantDef, PlantId } from '../game/types';
import { WORLDS_BY_ID, WORLDS_DB } from '../game/worldsData';
import {
  ALL_ENEMIES_DB,
  ORIGINAL_BASE_SPECIAL_ORDER,
  SELECTABLE_ENEMY_ORDER,
  WORLD_GARGANTUAR_ORDER,
  WORLD_SPECIAL_ORDER,
  WORLD_ZOMBOT_ORDER,
} from '../game/zombiesData';
import { PlantMiniArena } from './PlantMiniArena';
import { PlantThumb, ZombieThumb } from './SpriteThumb';

interface AlmanacProps {
  unlockedPlants: PlantId[];
  onBack: () => void;
}

type PlantRoleFilter = 'all' | 'attack' | 'defense' | 'economy' | 'control' | 'shop';

function matchesPlantRoleFilter(def: PlantDef, filter: PlantRoleFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'shop') return def.group === 'shop';
  const hay = normalizeSearchText(`${def.name} ${def.role} ${def.description}`);
  if (filter === 'economy') {
    return (
      hay.includes('sol') ||
      hay.includes('moneda') ||
      hay.includes('oro') ||
      hay.includes('econom') ||
      hay.includes('productor') ||
      hay.includes('nutriente')
    );
  }
  if (filter === 'defense') {
    return (
      def.hp >= 900 ||
      hay.includes('defens') ||
      hay.includes('muro') ||
      hay.includes('escudo') ||
      hay.includes('blindaje') ||
      hay.includes('barrera') ||
      hay.includes('curaci') ||
      hay.includes('cura ') ||
      hay.includes('armadura')
    );
  }
  if (filter === 'control') {
    return (
      hay.includes('veneno') ||
      hay.includes('pringue') ||
      hay.includes('empuje') ||
      hay.includes('empuja') ||
      hay.includes('ralentiz') ||
      hay.includes('hielo') ||
      hay.includes('gélid') ||
      hay.includes('gelid') ||
      hay.includes('congel') ||
      hay.includes('atrap') ||
      hay.includes('confus') ||
      hay.includes('desvi') ||
      hay.includes('hipnot') ||
      hay.includes('control') ||
      hay.includes('aturd') ||
      hay.includes('tinta') ||
      hay.includes('acido') ||
      hay.includes('tóxic') ||
      hay.includes('toxic')
    );
  }
  return (
    def.damage > 0 ||
    hay.includes('ataque') ||
    hay.includes('artiller') ||
    hay.includes('dispar') ||
    hay.includes('explos') ||
    hay.includes('lanzador') ||
    hay.includes('fuego') ||
    hay.includes('laser') ||
    hay.includes('rayo') ||
    hay.includes('cuerpo a cuerpo')
  );
}

export function Almanac({ unlockedPlants, onBack }: AlmanacProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<'plants' | 'zombies'>('plants');
  const [plantRole, setPlantRole] = useState<PlantRoleFilter>('all');
  const [enemyFilter, setEnemyFilter] = useState<'all' | 'base_special' | 'world_special' | 'gargantuars' | 'zombots'>('all');
  const [search, setSearch] = useState('');
  const [selectedPlant, setSelectedPlant] = useState<PlantId>('sunflower');
  const [selectedEnemy, setSelectedEnemy] = useState<EnemyId>('boxer_zombie');
  const [selectionPop, setSelectionPop] = useState(1);

  const q = normalizeSearchText(search);

  const filteredPlants = PLANT_ORDER.filter((id) => {
    const def = PLANTS_DB[id];
    if (!matchesPlantRoleFilter(def, plantRole)) return false;
    if (
      q &&
      !normalizeSearchText(def.name).includes(q) &&
      !normalizeSearchText(def.role).includes(q) &&
      !normalizeSearchText(def.description).includes(q)
    ) {
      return false;
    }
    return true;
  });

  const enemyPool =
    enemyFilter === 'base_special'
      ? ORIGINAL_BASE_SPECIAL_ORDER
      : enemyFilter === 'world_special'
      ? WORLD_SPECIAL_ORDER
      : enemyFilter === 'gargantuars'
      ? WORLD_GARGANTUAR_ORDER
      : enemyFilter === 'zombots'
      ? WORLD_ZOMBOT_ORDER
      : SELECTABLE_ENEMY_ORDER;

  const filteredEnemies = enemyPool.filter((id) => {
    const def = ALL_ENEMIES_DB[id];
    if (
      q &&
      !normalizeSearchText(def.name).includes(q) &&
      !normalizeSearchText(def.specialSummary).includes(q)
    ) {
      return false;
    }
    return true;
  });

  const roleCounts = useMemo(() => {
    const counts: Record<PlantRoleFilter, number> = {
      all: PLANT_ORDER.length,
      attack: 0,
      defense: 0,
      economy: 0,
      control: 0,
      shop: 0,
    };
    for (const id of PLANT_ORDER) {
      const def = PLANTS_DB[id];
      if (matchesPlantRoleFilter(def, 'attack')) counts.attack++;
      if (matchesPlantRoleFilter(def, 'defense')) counts.defense++;
      if (matchesPlantRoleFilter(def, 'economy')) counts.economy++;
      if (matchesPlantRoleFilter(def, 'control')) counts.control++;
      if (matchesPlantRoleFilter(def, 'shop')) counts.shop++;
    }
    return counts;
  }, []);

  const originMap = useMemo(() => {
    const map = new Map<PlantId, string>();
    for (const id of INITIAL_STARTER_PLANTS) {
      map.set(id, 'Planta Inicial (Gratis al comenzar)');
    }
    for (const w of WORLDS_DB) {
      map.set(w.unlockL1, `${w.name} · Nivel 1`);
      map.set(w.unlockL5, `${w.name} · Nivel 5`);
      map.set(w.unlockL9, `${w.name} · Nivel 9`);
    }
    return map;
  }, []);

  const pDef = PLANTS_DB[selectedPlant];
  const pUnlocked = unlockedPlants.includes(selectedPlant);
  const pOrigin =
    originMap.get(selectedPlant) ??
    (pDef.isCreatorDay7
      ? 'Racha Día 7 o Tienda de Crazy Dave'
      : `Tienda de Crazy Dave (${pDef.shopPrice ?? 1000} monedas)`);
  const eDef = ALL_ENEMIES_DB[selectedEnemy];

  const enemyTotalHp = eDef.hp + eDef.armorHp + (eDef.shieldHp ?? 0);
  const enemyHpRatio = Math.min(100, Math.max(12, Math.round((enemyTotalHp / 5000) * 100)));
  const enemySpeedRatio = Math.min(100, Math.max(15, Math.round((eDef.speed / 95) * 100)));
  const enemyAttackVal = eDef.eatDps === 0 ? eDef.smashDamage ?? 150 : eDef.eatDps;
  const enemyAttackRatio = Math.min(100, Math.max(14, Math.round((enemyAttackVal / 400) * 100)));

  return (
    <div
      className="min-h-[100dvh] w-[100vw] overflow-x-hidden overflow-y-auto text-[#2b1a10]"
      style={{
        background: 'radial-gradient(circle at top, #422414 0%, #241209 58%, #160a05 100%)',
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      <div className="mx-auto max-w-7xl">
        {/* Leather Book Header + Physical Colored Bookmark Tabs */}
        <header className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div className="flex items-center gap-3 pb-2">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-500/45 bg-[#331a0e] px-3.5 py-2 text-sm font-bold text-amber-100 hover:bg-[#4a2615] shadow cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('back')}
            </button>
            <div>
              <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-bold font-display text-amber-100 drop-shadow">
                <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-amber-300" />
                {t('almanacTitle')}
              </h1>
              <p className="text-[11px] sm:text-xs text-amber-200/80">
                Enciclopedia Viva · {PLANT_ORDER.length} {t('plantsLabel')} · {SELECTABLE_ENEMY_ORDER.length} {t('enemiesLabel')}
              </p>
            </div>
          </div>

          {/* Physical Top Book Tabs (Green for Plants, Violet/Slate for Zombies) */}
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => {
                setTab('plants');
                setSearch('');
              }}
              className={`min-h-[44px] rounded-t-2xl border-2 border-b-0 px-5 py-2 text-sm font-extrabold tracking-wide shadow-md cursor-pointer ${
                tab === 'plants'
                  ? 'border-emerald-300 bg-gradient-to-b from-emerald-500 to-emerald-700 text-white translate-y-0.5'
                  : 'border-emerald-900/60 bg-emerald-950/90 text-emerald-200/80 hover:text-white'
              }`}
            >
              {t('plantsLabel')} ({PLANT_ORDER.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('zombies');
                setSearch('');
              }}
              className={`min-h-[44px] rounded-t-2xl border-2 border-b-0 px-5 py-2 text-sm font-extrabold tracking-wide shadow-md cursor-pointer ${
                tab === 'zombies'
                  ? 'border-violet-300 bg-gradient-to-b from-violet-600 to-slate-700 text-white translate-y-0.5'
                  : 'border-violet-900/60 bg-slate-900/90 text-violet-200/80 hover:text-white'
              }`}
            >
              {t('zombiesTab')} ({SELECTABLE_ENEMY_ORDER.length})
            </button>
          </div>
        </header>

        {/* Leather-Bound Open Botanical Parchment Book */}
        <div className="rounded-2xl rounded-tr-none border-4 border-[#5a321b] bg-[#361d10] p-2 sm:p-3 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
          <div className="rounded-xl border-2 border-amber-900/40 bg-gradient-to-b from-[#f8eed6] via-[#f2e2bf] to-[#e7d0a3] p-3 sm:p-5 shadow-inner">
            {/* Filter Ribbon & Botanical Search */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b-2 border-[#c9ae7b] pb-3">
              <div className="flex flex-wrap gap-1.5">
                {tab === 'plants' ? (
                  <>
                    {(
                      [
                        ['all', `Todas (${roleCounts.all})`],
                        ['attack', `Ataque (${roleCounts.attack})`],
                        ['defense', `Defensa (${roleCounts.defense})`],
                        ['economy', `Sol/Monedas (${roleCounts.economy})`],
                        ['control', `Control/Veneno (${roleCounts.control})`],
                        ['shop', `Tienda Crazy Dave (${roleCounts.shop})`],
                      ] as const
                    ).map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        data-testid={`almanac-filter-${k}`}
                        onClick={() => setPlantRole(k)}
                        className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                          plantRole === k
                            ? 'border-emerald-700 bg-emerald-700 text-white shadow'
                            : 'border-[#b99c67] bg-[#efe1be] text-[#3d2817] hover:bg-[#e5d2a4]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </>
                ) : (
                  <>
                    {(
                      [
                        ['all', `Todos (${SELECTABLE_ENEMY_ORDER.length})`],
                        ['base_special', `Base y Especiales (${ORIGINAL_BASE_SPECIAL_ORDER.length})`],
                        ['world_special', `Especiales de Mundo (${WORLD_SPECIAL_ORDER.length})`],
                        ['gargantuars', `Zombisteins (${WORLD_GARGANTUAR_ORDER.length})`],
                        ['zombots', `Jefes Zombot (${WORLD_ZOMBOT_ORDER.length})`],
                      ] as const
                    ).map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setEnemyFilter(k)}
                        className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                          enemyFilter === k
                            ? 'border-violet-800 bg-violet-700 text-white shadow'
                            : 'border-[#b99c67] bg-[#efe1be] text-[#3d2817] hover:bg-[#e5d2a4]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </>
                )}
              </div>

              <label className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#6d4f2f]" />
                <input
                  type="search"
                  data-testid="almanac-search-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('searchCatalog')}
                  className="min-h-[38px] w-60 sm:w-64 rounded-lg border-2 border-[#b99c67] bg-[#fbf4e3] py-1.5 pl-9 pr-3 text-xs font-medium text-[#2b1a10] placeholder:text-[#866847] focus:border-emerald-700 focus:outline-none"
                />
              </label>
            </div>

            {/* Two-Page Book Spread: Left Folio (Catalog Grid) + Right Folio (Illuminated Showcase) */}
            <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left Parchment Page: Animated Grid */}
              <div className="lg:col-span-7 xl:col-span-8 grid content-start self-start grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 max-h-[620px] overflow-y-auto pr-1.5">
                {tab === 'plants' ? (
                  filteredPlants.length === 0 ? (
                    <div className="col-span-full rounded-xl border border-dashed border-[#b99c67] bg-[#efe1be]/60 p-6 text-center text-xs font-semibold text-[#5b3f24]">
                      No se encontraron plantas con ese filtro o búsqueda.
                    </div>
                  ) : (
                    filteredPlants.map((id, idx) => {
                      const def = PLANTS_DB[id];
                      const unlocked = unlockedPlants.includes(id);
                      const active = selectedPlant === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`almanac-plant-${id}`}
                          onClick={() => {
                            setSelectedPlant(id);
                            setSelectionPop((n) => n + 1);
                          }}
                          className={`flex items-center gap-2 rounded-xl border-2 p-2 text-left shadow-xs cursor-pointer ${
                            active
                              ? 'border-emerald-700 bg-[#dff3db] ring-2 ring-emerald-500/40'
                              : 'border-[#cbb07b] bg-[#fbf3df]/90 hover:border-emerald-600 hover:bg-[#f4ebd0]'
                          }`}
                        >
                          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#cfb888] bg-[#efe1be]/75">
                            <PlantThumb
                              plantId={id}
                              size={38}
                              animated
                              staggerIndex={idx}
                              popKey={active ? selectionPop : 0}
                            />
                            {!unlocked && <Lock className="absolute -right-1 -top-1 h-3.5 w-3.5 text-[#5b3f24]" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-extrabold text-[#231409]">{def.name}</div>
                            <div className="text-[11px] font-bold text-amber-700 font-mono-nums">{def.cost} ☀</div>
                            <div className="truncate text-[10px] font-medium text-[#64482c]">{def.role}</div>
                          </div>
                        </button>
                      );
                    })
                  )
                ) : filteredEnemies.length === 0 ? (
                  <div className="col-span-full rounded-xl border border-dashed border-[#b99c67] bg-[#efe1be]/60 p-6 text-center text-xs font-semibold text-[#5b3f24]">
                    No se encontraron zombis con ese filtro o búsqueda.
                  </div>
                ) : (
                  filteredEnemies.map((id, idx) => {
                    const def = ALL_ENEMIES_DB[id];
                    const active = selectedEnemy === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setSelectedEnemy(id);
                          setSelectionPop((n) => n + 1);
                        }}
                        className={`flex items-center gap-2 rounded-xl border-2 p-2 text-left shadow-xs cursor-pointer ${
                          active
                            ? 'border-violet-700 bg-[#eadcf7] ring-2 ring-violet-500/40'
                            : 'border-[#cbb07b] bg-[#fbf3df]/90 hover:border-violet-600 hover:bg-[#f4ebd0]'
                        }`}
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#cfb888] bg-[#efe1be]/75">
                          <ZombieThumb
                            enemyId={id}
                            size={38}
                            animated
                            staggerIndex={idx}
                            popKey={active ? selectionPop : 0}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-extrabold text-[#231409]">{def.name}</div>
                          <div className="text-[11px] font-bold text-rose-700 font-mono-nums">
                            {def.hp + def.armorHp + (def.shieldHp ?? 0)} HP
                          </div>
                          <div className="truncate text-[10px] font-medium text-[#64482c]">
                            {def.worldId ? WORLDS_BY_ID[def.worldId]?.name : def.category}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Right Parchment Page: Framed Illuminated Vitrine & Colorful Stat Bars */}
              <aside className="lg:col-span-5 xl:col-span-4 rounded-2xl border-2 border-[#b79557] bg-[#fbf4e1] p-4 shadow-lg h-fit">
                {tab === 'plants' ? (
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-3.5 border-b border-[#d4be90] pb-3">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-700/40 bg-emerald-950/10">
                        <PlantThumb plantId={selectedPlant} size={54} animated popKey={selectionPop} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-emerald-800">
                          {pDef.role} {!pUnlocked && '· (Bloqueada en campaña)'}
                        </div>
                        <h2 className="truncate text-xl font-bold font-display text-[#221308]">{pDef.name}</h2>
                        <div className="text-[11px] font-medium text-[#64482c]">{pDef.rangeLabel}</div>
                      </div>
                    </div>

                    {/* Framed Live Vitrine + Stat Bars + Glowing Ver Nutriente */}
                    <PlantMiniArena plantId={selectedPlant} />

                    <p className="text-xs leading-relaxed text-[#3a2617]">{pDef.description}</p>

                    <div className="rounded-xl border border-[#cfa862] bg-[#f3e3be] p-3 text-xs text-[#3b2511] space-y-1">
                      <div className="font-bold text-[#7c3d0c]">Origen: {pOrigin}</div>
                      {pDef.group === 'shop' && (
                        <div>
                          {pUnlocked
                            ? 'Adquirida en la Tienda de Crazy Dave o Racha Día 7.'
                            : `Disponible en la Tienda de Crazy Dave por ${pDef.shopPrice ?? 1000} monedas.`}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-emerald-600/40 bg-emerald-950/10 p-3 text-xs">
                      <div className="font-bold text-emerald-900">{t('plantFoodTitle')}</div>
                      <p className="mt-1 text-[#2b3b28]">{pDef.plantFoodEffect}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-3.5 border-b border-[#d4be90] pb-3.5">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border-2 border-violet-700/45 bg-gradient-to-b from-slate-800 to-slate-950 shadow-inner">
                        <ZombieThumb enemyId={selectedEnemy} size={66} animated popKey={selectionPop} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-violet-800">
                          {eDef.worldId
                            ? `${eDef.isZomboss ? 'Jefe Zombot' : eDef.isGargantuar ? 'Zombistein' : 'Especial de Mundo'} · ${WORLDS_BY_ID[eDef.worldId]?.name}`
                            : eDef.category.toUpperCase()}
                        </div>
                        <h2 className="text-xl font-bold font-display text-[#221308]">{eDef.name}</h2>
                      </div>
                    </div>

                    {/* Colorful Enemy Stat Bars */}
                    <div className="space-y-2 rounded-xl border border-violet-800/25 bg-stone-900 p-3 text-xs text-stone-100">
                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <span className="font-semibold text-rose-200">Resistencia Total</span>
                          <span className="font-bold text-rose-300 font-mono-nums">
                            {eDef.hp} HP {eDef.armorHp > 0 ? `+ ${eDef.armorHp}` : ''} {eDef.shieldHp ? `+ ${eDef.shieldHp} esc.` : ''}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
                          <div className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400" style={{ width: `${enemyHpRatio}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <span className="font-semibold text-sky-200">Velocidad</span>
                          <span className="font-bold text-sky-300 font-mono-nums">{eDef.speed} px/s</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
                          <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300" style={{ width: `${enemySpeedRatio}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <span className="font-semibold text-amber-200">Daño de Ataque</span>
                          <span className="font-bold text-amber-300 font-mono-nums">
                            {eDef.eatDps === 0 ? (eDef.smashDamage ? `${eDef.smashDamage} aplaste` : 'Golpea (0 mordida)') : `${eDef.eatDps} DPS`}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
                          <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300" style={{ width: `${enemyAttackRatio}%` }} />
                        </div>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-[#3a2617]">{eDef.description}</p>
                    <div className="rounded-xl border border-amber-700/35 bg-[#f3e3be] p-3 text-xs">
                      <div className="font-bold text-[#7c3d0c]">{t('weaknessesTitle')}</div>
                      <p className="mt-1 text-[#3b2511]">{eDef.vulnerabilities}</p>
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
