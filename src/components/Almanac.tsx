import { useMemo, useState } from 'react';
import { ArrowLeft, Lock, Search } from 'lucide-react';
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
  // attack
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
      map.set(id, '🌱 Planta Inicial (Gratis al comenzar)');
    }
    for (const w of WORLDS_DB) {
      map.set(w.unlockL1, `🌍 ${w.name} · Nivel 1`);
      map.set(w.unlockL5, `🌍 ${w.name} · Nivel 5`);
      map.set(w.unlockL9, `🌍 ${w.name} · Nivel 9`);
    }
    return map;
  }, []);

  const pDef = PLANTS_DB[selectedPlant];
  const pUnlocked = unlockedPlants.includes(selectedPlant);
  const pOrigin =
    originMap.get(selectedPlant) ??
    (pDef.isCreatorDay7
      ? '⭐ Racha Día 7 o Tienda de Crazy Dave'
      : `🛒 Tienda de Crazy Dave (${pDef.shopPrice ?? 1000} monedas)`);
  const eDef = ALL_ENEMIES_DB[selectedEnemy];

  return (
    <div className="min-h-screen bg-stone-950 px-4 py-6 sm:px-6 sm:py-8 text-stone-100">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-800 pb-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[44px] items-center gap-2 rounded-lg border border-stone-700 bg-stone-900 px-4 py-2 text-sm font-medium text-stone-200 hover:bg-stone-800"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('back')}
            </button>
            <div>
              <h1 className="text-2xl font-bold font-display text-white">{t('almanacTitle')}</h1>
              <p className="text-xs text-stone-400">
                PVZ V2026 VERSIÓN 1.0 · {PLANT_ORDER.length} {t('plantsLabel')} · {SELECTABLE_ENEMY_ORDER.length} {t('enemiesLabel')} ({ORIGINAL_BASE_SPECIAL_ORDER.length} Base/Esp + {WORLD_SPECIAL_ORDER.length} Mundo + {WORLD_GARGANTUAR_ORDER.length} Zombisteins + {WORLD_ZOMBOT_ORDER.length} Zombots)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTab('plants');
                setSearch('');
              }}
              className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-bold ${
                tab === 'plants' ? 'bg-emerald-600 text-white' : 'bg-stone-900 text-stone-400 hover:text-white'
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
              className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-bold ${
                tab === 'zombies' ? 'bg-rose-600 text-white' : 'bg-stone-900 text-stone-400 hover:text-white'
              }`}
            >
              {t('zombiesTab')} ({SELECTABLE_ENEMY_ORDER.length})
            </button>
          </div>
        </header>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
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
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      plantRole === k
                        ? 'border-emerald-400 bg-emerald-950 text-emerald-200'
                        : 'border-stone-800 bg-stone-900 text-stone-400 hover:text-white'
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
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      enemyFilter === k
                        ? 'border-rose-400 bg-rose-950 text-rose-200'
                        : 'border-stone-800 bg-stone-900 text-stone-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </>
            )}
          </div>

          <label className="relative flex items-center">
            <Search className="absolute left-3 h-4 w-4 text-stone-500" />
            <input
              type="search"
              data-testid="almanac-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchCatalog')}
              className="min-h-[38px] w-64 rounded-lg border border-stone-700 bg-stone-900 py-1.5 pl-9 pr-3 text-xs text-white placeholder:text-stone-500 focus:border-emerald-400 focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Catalog Grid */}
          <div className="lg:col-span-2 grid content-start self-start grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 max-h-[680px] overflow-y-auto pr-1">
            {tab === 'plants'
              ? filteredPlants.map((id) => {
                  const def = PLANTS_DB[id];
                  const unlocked = unlockedPlants.includes(id);
                  const active = selectedPlant === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-testid={`almanac-plant-${id}`}
                      onClick={() => setSelectedPlant(id)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-emerald-400 bg-emerald-950/60'
                          : 'border-stone-800 bg-stone-900 hover:bg-stone-800'
                      }`}
                    >
                      <div className="relative">
                        <PlantThumb plantId={id} size={40} />
                        {!unlocked && <Lock className="absolute -right-1 -top-1 h-3.5 w-3.5 text-stone-400" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-white">{def.name}</div>
                        <div className="text-[11px] font-bold text-amber-300 font-mono-nums">{def.cost} ☀</div>
                        <div className="truncate text-[10px] text-stone-400">{def.role}</div>
                      </div>
                    </button>
                  );
                })
              : filteredEnemies.map((id) => {
                  const def = ALL_ENEMIES_DB[id];
                  const active = selectedEnemy === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedEnemy(id)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-rose-400 bg-rose-950/60'
                          : 'border-stone-800 bg-stone-900 hover:bg-stone-800'
                      }`}
                    >
                      <ZombieThumb enemyId={id} size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-white">{def.name}</div>
                        <div className="text-[11px] font-bold text-rose-300 font-mono-nums">
                          {def.hp + def.armorHp + (def.shieldHp ?? 0)} HP
                        </div>
                        <div className="truncate text-[10px] text-stone-400">
                          {def.worldId ? WORLDS_BY_ID[def.worldId]?.name : def.category}
                        </div>
                      </div>
                    </button>
                  );
                })}
          </div>

          {/* Detail Inspector Card (Clash Royale-style Live Mini-Arena) */}
          <aside className="rounded-2xl border border-stone-800 bg-stone-900 p-4 sm:p-5 h-fit">
            {tab === 'plants' ? (
              <div className="space-y-3.5">
                <div className="flex items-center gap-3.5 border-b border-stone-800 pb-3.5">
                  <PlantThumb plantId={selectedPlant} size={56} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-emerald-400">
                      {pDef.role} {!pUnlocked && '· (Bloqueada en campaña)'}
                    </div>
                    <h2 className="truncate text-xl font-bold font-display text-white">{pDef.name}</h2>
                    <div className="text-[11px] text-stone-400">{pDef.rangeLabel}</div>
                  </div>
                </div>

                {/* Live Mini-Arena Canvas + Nutriente Preview */}
                <PlantMiniArena plantId={selectedPlant} />

                <p className="text-xs leading-relaxed text-stone-300">{pDef.description}</p>
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200 space-y-1">
                  <div className="font-bold text-amber-300">Origen: {pOrigin}</div>
                  {pDef.group === 'shop' && (
                    <div>
                      {pUnlocked
                        ? 'Adquirida en la Tienda de Crazy Dave o Racha Día 7.'
                        : `Disponible en la Tienda de Crazy Dave por ${pDef.shopPrice ?? 1000} monedas.`}
                    </div>
                  )}
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs">
                  <div className="font-bold text-emerald-300">{t('plantFoodTitle')}</div>
                  <p className="mt-1 text-stone-200">{pDef.plantFoodEffect}</p>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-4 border-b border-stone-800 pb-4">
                  <ZombieThumb enemyId={selectedEnemy} size={64} />
                  <div>
                    <div className="text-xs font-semibold text-rose-400">
                      {eDef.worldId
                        ? `${eDef.isZomboss ? 'Jefe Zombot' : eDef.isGargantuar ? 'Zombistein' : 'Especial de Mundo'} · ${WORLDS_BY_ID[eDef.worldId]?.name}`
                        : eDef.category.toUpperCase()}
                    </div>
                    <h2 className="text-xl font-bold font-display text-white">{eDef.name}</h2>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-stone-950 p-2.5">
                    <dt className="text-stone-400">Salud + Blindaje</dt>
                    <dd className="font-bold text-rose-300 font-mono-nums">
                      {eDef.hp} HP {eDef.armorHp > 0 ? `+ ${eDef.armorHp}` : ''} {eDef.shieldHp ? `+ ${eDef.shieldHp} esc.` : ''}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-stone-950 p-2.5">
                    <dt className="text-stone-400">Vel. / Ataque</dt>
                    <dd className="font-bold text-amber-300 font-mono-nums">
                      {eDef.speed} px/s · {eDef.eatDps === 0 ? (eDef.smashDamage ? `${eDef.smashDamage} aplaste` : 'Golpea (0 mordida)') : `${eDef.eatDps} DPS`}
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 text-xs leading-relaxed text-stone-300">{eDef.description}</p>
                <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-950/30 p-3 text-xs">
                  <div className="font-bold text-amber-300">{t('weaknessesTitle')}</div>
                  <p className="mt-1 text-stone-200">{eDef.vulnerabilities}</p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
