import { PLANTS_DB } from './plantsData';
import { PlantId, ShopItemId, ShopPlantId, ShopUpgradeId } from './types';

export interface ShopCatalogItem {
  id: ShopItemId;
  kind: 'plant' | 'upgrade';
  name: string;
  price: number;
  tag: string;
  badge?: string;
  summary: string;
  daveQuote: string;
}

export const DAY7_CREATOR_PLANTS: PlantId[] = [
  'specter_rose',
  'glacier_shroom',
  'brawny_pea',
  'tangerine',
  'obsidian_fig',
];

export const SHOP_PLANT_IDS: ShopPlantId[] = [
  'goopeashooter',
  'fumeshroom',
  'tangerine',
  'dodder_link',
  'pitcher_pit',
  'voltaic_vine',
  'polar_gentian',
  'bulwark_baobab',
  'sulfur_shroom',
  'floral_mill',
  'brawny_pea',
  'jalapeno',
  'squash',
  'tall_nut',
  'torchwood',
  'spikerock',
  'winter_melon',
  'kernel_pult',
  'cabbage_pult',
  'magnet_shroom',
  'cob_cannon',
  'magma_pepper',
  'frost_mint',
  'chrono_sage',
  'quake_root',
  'venom_nettle',
  'star_anise',
  'shadow_rose',
  'banana_launcher',
  'tile_turnip',
  'obsidian_fig',
  'specter_rose',
  'glacier_shroom',
  'imitater',
  'ink_blackberry',
  'snooze_shroom',
  'sap_peashooter',
  'killer_sunflower',
  'sprouting_avocado',
  'stink_rafflesia',
  'seed_watermelon',
  'toxic_belladonna',
  'pomegranate_pult',
  'screaming_mandrake',
  'phoenix_flower',
  'pokra',
  'gloom_shroom',
  'twin_chili_shooter',
  'dream_mist_orchid',
  'agave_boomerang',
  'thistle_down',
  'pulse_lotus',
  'bramble_peashooter',
  'eclipse_sunflower',
  'aloe_sap_healer',
  'mandrake_root',
  'electric_dragon_mouth',
  'splinter_bamboo',
  'crystal_sunflower',
  'spiky_pinecone',
  'mist_hydrangea',
  'iron_thistle',
  'acid_pitcher_plant',
  'goo_nut',
  'goo_dragon_mouth',
  'parsley',
  'cilantro',
  'ultimate_snapdragon',
  'acid_pineapple',
  'gloomy_orchid',
  'golden_tomato',
  'ghost_pepper',
  'electric_rose',
  'whip_ivy',
  'lavender',
];

export const SHOP_UPGRADE_IDS: ShopUpgradeId[] = [
  'extra_seed_slot',
  'golden_shovel',
  'starter_sun_pouch',
];

const PLANT_QUOTES: Record<ShopPlantId, string> = {
  goopeashooter: '¡Guisantes tóxicos que atraviesan cualquier blindaje y dejan a los zombis bien frenados!',
  fumeshroom: '¡Sus esporas atraviesan puertas de rejilla y escudos como si fueran de papel!',
  tangerine: '¡Siembra gajos que luego ruedan como bolos por todo el carril! ¡Chuuza!',
  dodder_link: '¡Enreda a los zombis cercanos para que compartan todo el daño entre ellos!',
  pitcher_pit: '¡Traga zombis enteros bajo tierra y luego suelta ácido que los disuelve!',
  voltaic_vine: '¡Conecta tus filas con chispas eléctricas que potencian cada guisante que las cruza!',
  polar_gentian: '¡Congela y paraliza a cualquiera que ose acercarse demasiado a tu patio!',
  bulwark_baobab: '¡Un árbol tan ancho y noble que reduce un 25% el daño que recibe quien va detrás!',
  sulfur_shroom: '¡Impregna de azufre a los zombis para que exploten con cualquier chispa o fuego!',
  floral_mill: '¡Aspas florales que empujan zombis hacia atrás mientras reparten golpes continuos!',
  brawny_pea: '¡Puro músculo vegetal! Guisantes enormes que empujan y aturden al más grandote.',
  jalapeno: '¡Una fila entera en llamas en un parpadeo! Descongela todo y barre el hielo.',
  squash: '¡Míralo enfadarse antes de caer encima! 1,800 de puro aplastón vegetal.',
  tall_nut: '¡8,000 de pura cáscara dura! Ni los saltadores ni los voladores bajos la brincan.',
  torchwood: '¡Enciende los guisantes al rojo vivo o en fuego azul! ¡El combo clásico de mi patio!',
  spikerock: '¡Roca afilada indestructible contra un solo martillazo: resiste 3 aplastones de Zombistein!',
  winter_melon: '¡Sandías heladas de alto impacto que congelan áreas enteras de un solo golpe!',
  kernel_pult: '¡Lanza granos de maíz y, de vez en cuando, un bloque pegajoso de mantequilla!',
  cabbage_pult: '¡Coles parabólicas que vuelan directo por encima de escudos y lápidas!',
  magnet_shroom: '¡Adiós cubos, cascos y herramientas metálicas! ¡Se los arranca en un suspiro!',
  cob_cannon: '¡Mi artillería pesada de mazorca! Apunta donde quieras para una explosión colosal.',
  magma_pepper: '¡Pimiento volcánico que deja brasas ardientes derritiendo hielo a su paso!',
  frost_mint: '¡Enfría y congela todo el jardín de golpe dando tiempo extra para recargar!',
  chrono_sage: '¡Acelera tus recargas un 30%! Perfecta cuando quieres plantar sin parar.',
  quake_root: '¡Sacude toda la fila bajo tierra y desentierra a los zombis mineros al instante!',
  venom_nettle: '¡Espinas dobles llenas de veneno que derriten armaduras pesadas sin esfuerzo!',
  star_anise: '¡Cinco estrellas perforantes a la vez! ¡Cobertura perfecta en todas direcciones!',
  shadow_rose: '¡De noche o bajo luces micológicas dispara pétalos sombríos con daño brutal!',
  banana_launcher: '¡Apunta con el dedo y BOOM! Nadie espera un plátano supersónico.',
  tile_turnip: '¡Plántalo bajo tus defensas favoritas y dispara varios Nutrientes con uno solo!',
  obsidian_fig: '¡Mi higo volcánico secreto! Absorbe golpes cercanos y dispara semillas incandescentes.',
  specter_rose: '¡Una rosa fantasmal que cambia de carril al azar y suelta críticos azules! ¡Booo!',
  glacier_shroom: '¡Congela todo su carril hacia adelante y frena zombis voladores en seco! ¡Brrr!',
  imitater: '¡Dos copias de tu planta favorita en el mismo mazo! ¡Mi truco de papa favorita!',
  ink_blackberry: '¡Su tinta hace que TODAS tus plantas peguen un 25% más fuerte! ¡Combo loco!',
  snooze_shroom: '¡Bosteza una nube lila y deja roncando a los zombis más bravos!',
  sap_peashooter: '¡Resina dorada tan pegajosa que ni el fuego de Plantorcha la derrite!',
  killer_sunflower: '¡Guarda tus soles para darle fuerza y mírala cortar zombis sin piedad!',
  sprouting_avocado: '¡Aunque se coman el aguacate, del hueso brota un árbol todavía más fuerte!',
  stink_rafflesia: '¡Huele tan mal que los zombis prefieren cambiar de fila antes que olerla!',
  seed_watermelon: '¡Escupe diez pepitas de sandía de golpe barriendo tres carriles!',
  toxic_belladonna: '¡Veneno acumulativo que ignora armaduras y salta al morir!',
  pomegranate_pult: '¡Lanza granadas por todo el jardín que estallan en lluvia de semillas rubí!',
  screaming_mandrake: '¡Grita tan agudo que los zombis dan media vuelta asustados!',
  phoenix_flower: '¡Ave del Paraíso inmortal que barre tres filas y renace de su semilla dorada!',
  pokra: '¡Espadachina equilibrada que frena la fila y remata con hojas aguijón!',
  gloom_shroom: '¡Ocho chorros de esporas a la vez alrededor! Ponla tras una nuez y nadie pasa.',
  twin_chili_shooter: '¡Doble guindilla en diagonal que derrite zombis helados y calienta todo el jardín!',
  dream_mist_orchid: '¡Polen hipnótico tan dulce que los zombis olvidan hacia dónde iban!',
  agave_boomerang: '¡Rebota cuatro veces seguidas ganando fuerza en cada corte! ¡Zas, zas, zas!',
  thistle_down: '¡Tres cardos flotantes que barren los cielos y bajan globos al instante!',
  pulse_lotus: '¡Onda expansiva en tierra o agua! Empuja a toda la pandilla lejos de tus flores.',
  bramble_peashooter: '¡Guisantes con zarza incluida para que hasta el suelo pinche a los zombis!',
  eclipse_sunflower: '¡Soles en el día, soles y plata en el eclipse! ¡Negocio redondo para el patio!',
  aloe_sap_healer: '¡Savia curativa fresca que limpia hielo, redes y devuelve vida a tus nueces!',
  mandrake_root: '¡Raíces que agarran por los tobillos hasta a tres zombis blindados a la vez!',
  electric_dragon_mouth: '¡Aliento de tormenta eléctrica en 3x2 con chispas que saltan de zombi en zombi!',
  splinter_bamboo: '¡Cuatro astillas de bambú en fila india que atraviesan a toda la oleada!',
  crystal_sunflower: '¡Un girasol con cúpula de ámbar que regala soles extras cuando intentan morderlo!',
  spiky_pinecone: '¡Piña rodante que rebota en zigzag por los carriles como un bólido del bosque!',
  mist_hydrangea: '¡Bruma azulada 3x3 que frena a la mitad cualquier ataque y apaga antorchas al instante!',
  iron_thistle: '¡Espinas de madera petrificada hechas para abrir cubos y cascos como latas!',
  acid_pitcher_plant: '¡Charcos digestivos en el suelo que derriten puertas metálicas y escudos espejo!',
  goo_nut: '¡4,000 de resistencia con sabor a goma tóxica! Quien la muerde se envenena al momento.',
  goo_dragon_mouth: '¡Aliento viscoso 3x2 que derrite armaduras desde adentro y frena a toda la fila!',
  parsley: '¡La joya de mi furgoneta! Golpea delante y detrás ultra rápido, ¡y si lo lastiman entra en Furia total!',
  cilantro: '¡Ráfagas de hojas afiladas que atraviesan tres zombis de golpe sin que las armaduras sirvan de nada!',
  ultimate_snapdragon: '¡Tres cabezas de dragón con poderes sorpresa distintos en cada carril! ¡Nunca repite elemento!',
  acid_pineapple: '¡Jugo cítrico corrosivo! Ablanda a los zombis para que todas tus plantas hagan un 30% más de daño!',
  gloomy_orchid: '¡Esporas moradas directas y confiables que frenan cualquier fila desde el primer disparo!',
  golden_tomato: '¡Soles frescos y jugo dorado que cura a tu defensa delantera al mismo tiempo! ¡Dos por uno!',
  ghost_pepper: '¡Es un fantasma picante! Los zombis la atraviesan sin poder morderla mientras se queman sin parar.',
  electric_rose: '¡Espinas con alto voltaje que saltan en chispas a los zombis vecinos! ¡Bzzzz!',
  whip_ivy: '¡Látigo botánico de largo alcance que azota y empuja hacia atrás antes de que se acerquen!',
  lavender: '¡Aroma morado perforante en tres carriles a la vez que ignora todos los escudos frontales!',
};

export const SHOP_UPGRADES: Record<ShopUpgradeId, ShopCatalogItem> = {
  extra_seed_slot: {
    id: 'extra_seed_slot',
    kind: 'upgrade',
    name: '9.ª Ranura de Semillas',
    price: 1800,
    tag: 'Mejora Permanente · Barra 9',
    summary: 'Amplía permanentemente tu mazo de batalla de 8 a 9 plantas en campaña.',
    daveQuote: '¡Nueve semillas caben mejor que ocho en la furgoneta! ¡Palabra de cacerola!',
  },
  golden_shovel: {
    id: 'golden_shovel',
    kind: 'upgrade',
    name: 'Pala Dorada',
    price: 1200,
    tag: 'Mejora Permanente · Reembolso 75%/40%',
    summary: 'Aumenta el reembolso al desenterrar plantas al 75% (HP ≥ 80%) y 40% (HP < 80%).',
    daveQuote: '¡Oro puro del jardín! Te devuelve muchos más soles cada vez que cambies de táctica.',
  },
  starter_sun_pouch: {
    id: 'starter_sun_pouch',
    kind: 'upgrade',
    name: 'Bolsa Solar Inicial',
    price: 1500,
    tag: 'Mejora Permanente · +25 Soles',
    summary: 'Comienza cada nivel de campaña con +25 soles adicionales desde el segundo 0.',
    daveQuote: '¡Un buen puñado extra de soles frescos antes de que salga el primer zombi!',
  },
};

export const SHOP_CATALOG: ShopCatalogItem[] = [
  ...SHOP_PLANT_IDS.map((id) => {
    const def = PLANTS_DB[id];
    const isCreator = DAY7_CREATOR_PLANTS.includes(id);
    return {
      id,
      kind: 'plant' as const,
      name: def.name,
      price: def.shopPrice ?? 1000,
      tag: `${def.cost} sol · ${def.role}`,
      badge: isCreator ? '⭐ Racha Día 7 / Tienda' : undefined,
      summary: def.specialSummary,
      daveQuote: PLANT_QUOTES[id],
    };
  }),
  SHOP_UPGRADES.extra_seed_slot,
  SHOP_UPGRADES.golden_shovel,
  SHOP_UPGRADES.starter_sun_pouch,
];

export const SHOP_ITEMS_BY_ID: Record<ShopItemId, ShopCatalogItem> = Object.fromEntries(
  SHOP_CATALOG.map((item) => [item.id, item]),
) as Record<ShopItemId, ShopCatalogItem>;

export interface DailyRewardTier {
  day: number;
  coins: number;
  universalKey: number;
  label: string;
}

export const DAILY_STREAK_REWARDS: DailyRewardTier[] = [
  { day: 1, coins: 50, universalKey: 0, label: '+50 monedas' },
  { day: 2, coins: 80, universalKey: 0, label: '+80 monedas' },
  { day: 3, coins: 120, universalKey: 0, label: '+120 monedas' },
  { day: 4, coins: 175, universalKey: 0, label: '+175 monedas' },
  { day: 5, coins: 250, universalKey: 0, label: '+250 monedas' },
  { day: 6, coins: 350, universalKey: 0, label: '+350 monedas' },
  { day: 7, coins: 500, universalKey: 1, label: '+500 monedas + 1 Llave + Planta Racha Día 7' },
];

export function getMostExpensiveShopPlantPrice(): number {
  let maxPrice = 0;
  for (const item of SHOP_CATALOG) {
    if (item.kind === 'plant' && item.price > maxPrice) {
      maxPrice = item.price;
    }
  }
  return maxPrice;
}
