import { ALL_ENEMIES_DB, WORLD_ZOMBOTS_DB } from './zombiesData';
import {
  BaseZombieId,
  BoardHazard,
  EnemyId,
  LevelConfig,
  PlantId,
  WaveSpawnEntry,
  WeatherEvent,
  WorldDef,
  WorldExtraZombieId,
  ZombotId,
} from './types';

export const BOXER_EXCLUDED_WORLDS = new Set<string>([
  'underwater_world',
  'abyssal_subaquatic',
  'moon_base_z',
  'galactic_space',
  'parallel_universe_41',
  'parallel_universe_42',
]);

const WORLD_EXTRA_ASSIGNMENTS: Record<
  string,
  { worldZombieIds: [WorldExtraZombieId, WorldExtraZombieId, WorldExtraZombieId]; zombotId: ZombotId }
> = {
  ancient_egypt: {
    worldZombieIds: ['egypt_long_mummy', 'egypt_scarab_priest', 'egypt_sarcophagus_pharaoh'],
    zombotId: 'zombot_egypt',
  },
  pirate_seas: {
    worldZombieIds: ['pirate_lookout_swabbie', 'pirate_powder_gunner', 'pirate_corsair_helmsman'],
    zombotId: 'zombot_pirate',
  },
  wild_west: {
    worldZombieIds: ['west_gold_prospector', 'west_lasso_cowboy', 'west_armored_sheriff'],
    zombotId: 'zombot_west',
  },
  far_future: {
    worldZombieIds: ['future_scanner_drone_w', 'future_holo_soldier', 'future_mech_exosuit'],
    zombotId: 'zombot_future',
  },
  dark_ages: {
    worldZombieIds: ['dark_juggling_jester', 'dark_potion_alchemist', 'dark_axe_executioner'],
    zombotId: 'zombot_dark',
  },
  big_wave_beach: {
    worldZombieIds: ['beach_board_surfer', 'beach_harpoon_diver', 'beach_float_lifeguard'],
    zombotId: 'zombot_beach',
  },
  frostbite_caves: {
    worldZombieIds: ['frost_mammoth_hunter', 'frost_iceberg_carrier', 'frost_prehistoric_yeti'],
    zombotId: 'zombot_frost',
  },
  lost_city: {
    worldZombieIds: ['lost_machete_explorer', 'lost_relic_bearer', 'lost_totem_shaman'],
    zombotId: 'zombot_lost',
  },
  neon_mixtape_tour: {
    worldZombieIds: ['neon_retro_skater', 'neon_dj_speaker', 'neon_breakdancer_crew'],
    zombotId: 'zombot_neon',
  },
  jurassic_marsh: {
    worldZombieIds: ['jurassic_club_caveman', 'jurassic_amber_tamer', 'jurassic_raptor_rider'],
    zombotId: 'zombot_jurassic',
  },
  modern_day: {
    worldZombieIds: ['modern_paper_boy', 'modern_briefcase_exec', 'modern_traffic_worker'],
    zombotId: 'zombot_modern',
  },
  kung_fu_world: {
    worldZombieIds: ['kungfu_staff_monk', 'kungfu_leaping_artist', 'kungfu_gong_master'],
    zombotId: 'zombot_kungfu',
  },
  sky_city: {
    worldZombieIds: ['sky_parachute_aviator', 'sky_biplane_pilot', 'sky_airship_gunner'],
    zombotId: 'zombot_sky',
  },
  underwater_world: {
    worldZombieIds: ['underwater_bronze_diver', 'underwater_manta_rider', 'underwater_trident_triton'],
    zombotId: 'zombot_underwater',
  },
  heian_era: {
    worldZombieIds: ['heian_shadow_ninja', 'heian_taiko_monk', 'heian_armored_samurai'],
    zombotId: 'zombot_heian',
  },
  renaissance_age: {
    worldZombieIds: ['renaissance_marble_sculptor', 'renaissance_ornithopter_inventor', 'renaissance_halberd_guard'],
    zombotId: 'zombot_renaissance',
  },
  steam_age: {
    worldZombieIds: ['steam_coal_machinist', 'steam_blowtorch_welder', 'steam_boiler_automaton'],
    zombotId: 'zombot_steam',
  },
  fairy_forest: {
    worldZombieIds: ['fairy_mischief_imp', 'fairy_dark_sprite', 'fairy_thorn_knight'],
    zombotId: 'zombot_fairy',
  },
  caliginous_carnival: {
    worldZombieIds: ['carnival_torch_juggler', 'carnival_hat_illusionist', 'carnival_strongman'],
    zombotId: 'zombot_carnival',
  },
  moon_base_z: {
    worldZombieIds: ['moon_gravity_astronaut', 'moon_satellite_tech', 'moon_lunar_commander'],
    zombotId: 'zombot_moon',
  },
  secret_realms: {
    worldZombieIds: ['secret_crystal_explorer', 'secret_quartz_sentinel', 'secret_arcane_archivist'],
    zombotId: 'zombot_secret',
  },
  holiday_mashup: {
    worldZombieIds: ['holiday_gift_elf', 'holiday_snowman', 'holiday_festive_sleigh'],
    zombotId: 'zombot_holiday',
  },
  lunar_rainbow_market: {
    worldZombieIds: ['market_lantern_bearer', 'market_silk_merchant', 'market_lion_guardian'],
    zombotId: 'zombot_market',
  },
  spring_festival: {
    worldZombieIds: ['spring_ribbon_dancer', 'spring_rocket_pyro', 'spring_imperial_drummer'],
    zombotId: 'zombot_spring',
  },
  haunting_halloween: {
    worldZombieIds: ['halloween_scarecrow', 'halloween_pumpkin_warlock', 'halloween_headless_rider'],
    zombotId: 'zombot_halloween',
  },
  childrens_playpark: {
    worldZombieIds: ['playpark_skateboarder', 'playpark_watergun_kid', 'playpark_giant_mascot'],
    zombotId: 'zombot_playpark',
  },
  parkour_party: {
    worldZombieIds: ['parkour_urban_jumper', 'parkour_wall_runner', 'parkour_double_acrobat'],
    zombotId: 'zombot_parkour',
  },
  anniversary_carnival: {
    worldZombieIds: ['anniv_balloon_twister', 'anniv_confetti_thrower', 'anniv_giant_cake'],
    zombotId: 'zombot_anniversary',
  },
  snow_seek_spring: {
    worldZombieIds: ['snowspring_thaw_skater', 'snowspring_winter_gardener', 'snowspring_armored_polar_bear'],
    zombotId: 'zombot_snowspring',
  },
  parallel_universe_41: {
    worldZombieIds: ['pu41_inverted_reflection', 'pu41_paradox_walker', 'pu41_dimensional_colossus'],
    zombotId: 'zombot_pu41',
  },
  parallel_universe_42: {
    worldZombieIds: ['pu42_zero_g_drifter', 'pu42_quantum_clone', 'pu42_antimatter_titan'],
    zombotId: 'zombot_pu42',
  },
  galactic_space: {
    worldZombieIds: ['galactic_jetpack_trooper', 'galactic_alien_invader', 'galactic_asteroid_mech'],
    zombotId: 'zombot_galactic',
  },
  abyssal_subaquatic: {
    worldZombieIds: ['abyssal_lantern_fish', 'abyssal_pressure_diver', 'abyssal_coral_leviathan'],
    zombotId: 'zombot_abyssal',
  },
  circus_world: {
    worldZombieIds: ['circus_horn_clown', 'circus_trapeze_artist', 'circus_beast_tamer'],
    zombotId: 'zombot_circus',
  },
  desert_world: {
    worldZombieIds: ['desert_storm_nomad', 'desert_armored_scorpion', 'desert_sandstone_colossus'],
    zombotId: 'zombot_desert',
  },
  halloween_fan_world: {
    worldZombieIds: ['industrial_riveter_worker', 'industrial_whistle_foreman', 'industrial_steam_exo'],
    zombotId: 'zombot_industrial',
  },
  modern_expanded: {
    worldZombieIds: ['modernexp_scooter_courier', 'modernexp_riot_agent', 'modernexp_drone_tech'],
    zombotId: 'zombot_modern_exp',
  },
  medieval_kingdom: {
    worldZombieIds: ['medieval_royal_crossbow', 'medieval_pavise_squire', 'medieval_black_knight'],
    zombotId: 'zombot_medieval',
  },
};

const BASE_WORLDS_DB: Array<Omit<WorldDef, 'worldZombieIds' | 'zombotId'>> = [
  {
    id: 'ancient_egypt',
    index: 1,
    name: 'Antiguo Egipto',
    openByDefault: true,
    mapX: 250,
    mapY: 520,
    timeOfDay: 'day',
    weatherEvent: 'sandstorm',
    boardHazard: 'graves',
    startingSun: 150,
    palette: ['#e9c46a', '#c9973e', '#6f4e22'],
    arch: 'pyramids',
    acc: '#ffd166',
    unlockL1: 'cactus',
    unlockL5: 'spikeweed',
    unlockL9: 'bloomerang',
    worldSpecialId: 'torch_explorer',
    gargantuarId: 'garg_egypt',
  },
  {
    id: 'pirate_seas',
    index: 2,
    name: 'Mares Piratas',
    openByDefault: true,
    mapX: 430,
    mapY: 880,
    timeOfDay: 'day',
    weatherEvent: 'wind_gust',
    boardHazard: 'tidal_surge',
    startingSun: 150,
    palette: ['#52b788', '#1d6f8a', '#0f3d56'],
    arch: 'galleon',
    acc: '#4cc9f0',
    unlockL1: 'mangrove_breaker',
    unlockL5: 'hura_dynamite',
    unlockL9: 'coconut_palm',
    worldSpecialId: 'parrot_buccaneer',
    gargantuarId: 'garg_pirate',
  },
  {
    id: 'wild_west',
    index: 3,
    name: 'Salvaje Oeste',
    openByDefault: true,
    mapX: 610,
    mapY: 420,
    timeOfDay: 'day',
    weatherEvent: 'wind_gust',
    boardHazard: 'mine_rails',
    startingSun: 150,
    palette: ['#d4a373', '#a96e3b', '#5a351c'],
    arch: 'canyon',
    acc: '#f4a261',
    unlockL1: 'snow_pea',
    unlockL5: 'lightningreed',
    unlockL9: 'prickly_pear_nopal',
    worldSpecialId: 'pianist_zombie',
    gargantuarId: 'garg_west',
  },
  {
    id: 'far_future',
    index: 4,
    name: 'Futuro Lejano',
    openByDefault: true,
    mapX: 790,
    mapY: 820,
    timeOfDay: 'day',
    weatherEvent: 'solar_surge',
    boardHazard: 'boost_tiles',
    startingSun: 175,
    palette: ['#64dfdf', '#2b5876', '#161b33'],
    arch: 'skyline',
    acc: '#00f5d4',
    unlockL1: 'laser_bean',
    unlockL5: 'infinut',
    unlockL9: 'electric_peashooter',
    worldSpecialId: 'holo_shield_zombie',
    gargantuarId: 'garg_future',
  },
  {
    id: 'dark_ages',
    index: 5,
    name: 'Edad Oscura',
    openByDefault: false,
    mapX: 960,
    mapY: 480,
    timeOfDay: 'night',
    weatherEvent: 'none',
    boardHazard: 'graves',
    startingSun: 150,
    palette: ['#484d6d', '#292c44', '#141626'],
    arch: 'castle',
    acc: '#9d4edd',
    unlockL1: 'sunshroom',
    unlockL5: 'puffshroom',
    unlockL9: 'hypno_shroom',
    worldSpecialId: 'knight_king_zombie',
    gargantuarId: 'garg_dark',
  },
  {
    id: 'big_wave_beach',
    index: 6,
    name: 'Playa de la Gran Ola',
    openByDefault: false,
    mapX: 1120,
    mapY: 960,
    timeOfDay: 'day',
    weatherEvent: 'tidal_surge',
    boardHazard: 'tidal_surge',
    startingSun: 150,
    palette: ['#f6bd60', '#0096c7', '#023e8a'],
    arch: 'palm',
    acc: '#48cae4',
    unlockL1: 'healing_lotus',
    unlockL5: 'guacodile',
    unlockL9: 'bubble_kelp',
    worldSpecialId: 'fisherman_zombie',
    gargantuarId: 'garg_beach',
  },
  {
    id: 'frostbite_caves',
    index: 7,
    name: 'Cuevas Heladas',
    openByDefault: false,
    mapX: 1270,
    mapY: 360,
    timeOfDay: 'day',
    weatherEvent: 'blizzard',
    boardHazard: 'crater_tiles',
    startingSun: 150,
    palette: ['#caf0f8', '#4895ef', '#1d3557'],
    arch: 'glacier',
    acc: '#90e0ef',
    unlockL1: 'lava_lichen',
    unlockL5: 'crystal_fern',
    unlockL9: 'frost_blueberry',
    worldSpecialId: 'ice_hunter_zombie',
    gargantuarId: 'garg_frost',
  },
  {
    id: 'lost_city',
    index: 8,
    name: 'Ciudad Perdida',
    openByDefault: false,
    mapX: 1420,
    mapY: 790,
    timeOfDay: 'day',
    weatherEvent: 'solar_surge',
    boardHazard: 'boost_tiles',
    startingSun: 150,
    palette: ['#6a994e', '#386641', '#283618'],
    arch: 'temple',
    acc: '#ffd166',
    unlockL1: 'red_stinger',
    unlockL5: 'akee',
    unlockL9: 'solar_ivy',
    worldSpecialId: 'excavator_zombie',
    gargantuarId: 'garg_lost',
  },
  {
    id: 'neon_mixtape_tour',
    index: 9,
    name: 'Vueltacasete de Neón',
    openByDefault: false,
    mapX: 1560,
    mapY: 420,
    timeOfDay: 'night',
    weatherEvent: 'none',
    boardHazard: 'boost_tiles',
    startingSun: 175,
    palette: ['#f72585', '#3a0ca3', '#10002b'],
    arch: 'stage',
    acc: '#00f5d4',
    unlockL1: 'drum_beet',
    unlockL5: 'sonic_bell',
    unlockL9: 'thymewarp',
    worldSpecialId: 'breakdancer_zombie',
    gargantuarId: 'garg_neon',
  },
  {
    id: 'jurassic_marsh',
    index: 10,
    name: 'Pantano del Jurásico',
    openByDefault: false,
    mapX: 1710,
    mapY: 940,
    timeOfDay: 'day',
    weatherEvent: 'wind_gust',
    boardHazard: 'crater_tiles',
    startingSun: 150,
    palette: ['#8ab17d', '#4a6b3b', '#22331d'],
    arch: 'volcano',
    acc: '#e76f51',
    unlockL1: 'sinkhole_tule',
    unlockL5: 'sap_fling',
    unlockL9: 'amber_sap',
    worldSpecialId: 'dino_tamer_zombie',
    gargantuarId: 'garg_jurassic',
  },
  {
    id: 'modern_day',
    index: 11,
    name: 'Tiempos Modernos',
    openByDefault: false,
    mapX: 1850,
    mapY: 540,
    timeOfDay: 'day',
    weatherEvent: 'portal_rift',
    boardHazard: 'none',
    startingSun: 150,
    palette: ['#70e000', '#38b000', '#1b4332'],
    arch: 'suburb',
    acc: '#c77dff',
    unlockL1: 'moonflower',
    unlockL5: 'night_dahlia',
    unlockL9: 'shadow_peashooter',
    worldSpecialId: 'sunday_veteran_zombie',
    gargantuarId: 'garg_modern',
  },
  {
    id: 'kung_fu_world',
    index: 12,
    name: 'Mundo Kung-Fu',
    openByDefault: false,
    mapX: 1990,
    mapY: 1020,
    timeOfDay: 'day',
    weatherEvent: 'wind_gust',
    boardHazard: 'none',
    startingSun: 150,
    palette: ['#e63946', '#9b2226', '#370617'],
    arch: 'pagoda',
    acc: '#ffb703',
    unlockL1: 'bonkchoy',
    unlockL5: 'chard_guard',
    unlockL9: 'bamboo_cannon',
    worldSpecialId: 'nunchaku_zombie',
    gargantuarId: 'garg_kungfu',
  },
  {
    id: 'sky_city',
    index: 13,
    name: 'Ciudad del Cielo',
    openByDefault: false,
    mapX: 2130,
    mapY: 360,
    timeOfDay: 'day',
    weatherEvent: 'wind_gust',
    boardHazard: 'tidal_surge',
    startingSun: 175,
    palette: ['#a2d2ff', '#4ea8de', '#1e6091'],
    arch: 'airship',
    acc: '#bde0fe',
    unlockL1: 'blover',
    unlockL5: 'wind_reed',
    unlockL9: 'cloud_cauliflower',
    worldSpecialId: 'jet_aviator_zombie',
    gargantuarId: 'garg_sky',
  },
  {
    id: 'underwater_world',
    index: 14,
    name: 'Mundo Submarino',
    openByDefault: false,
    mapX: 2270,
    mapY: 850,
    timeOfDay: 'twilight',
    weatherEvent: 'low_gravity',
    boardHazard: 'tidal_surge',
    startingSun: 175,
    palette: ['#48cae4', '#0077b6', '#03045e'],
    arch: 'coral',
    acc: '#00f5d4',
    unlockL1: 'slip_moss',
    unlockL5: 'coral_wall',
    unlockL9: 'hydraulic_cucumber',
    worldSpecialId: 'electric_jelly_zombie',
    gargantuarId: 'garg_underwater',
  },
  {
    id: 'heian_era',
    index: 15,
    name: 'Era Heian',
    openByDefault: false,
    mapX: 2410,
    mapY: 460,
    timeOfDay: 'twilight',
    weatherEvent: 'wind_gust',
    boardHazard: 'none',
    startingSun: 150,
    palette: ['#ffafcc', '#7209b7', '#240046'],
    arch: 'torii',
    acc: '#ff8fab',
    unlockL1: 'wasabi_root',
    unlockL5: 'mantis_orchid',
    unlockL9: 'blowgun_bamboo',
    worldSpecialId: 'smoke_ninja_zombie',
    gargantuarId: 'garg_heian',
  },
  {
    id: 'renaissance_age',
    index: 16,
    name: 'Edad del Renacimiento',
    openByDefault: false,
    mapX: 2550,
    mapY: 980,
    timeOfDay: 'day',
    weatherEvent: 'none',
    boardHazard: 'graves',
    startingSun: 150,
    palette: ['#e0c097', '#9e6240', '#4a2c2a'],
    arch: 'dome',
    acc: '#ffd166',
    unlockL1: 'gear_nut',
    unlockL5: 'holly_barrier',
    unlockL9: 'zucchini_mortar',
    worldSpecialId: 'sculptor_zombie',
    gargantuarId: 'garg_renaissance',
  },
  {
    id: 'steam_age',
    index: 17,
    name: 'Era del Vapor',
    openByDefault: false,
    mapX: 2690,
    mapY: 540,
    timeOfDay: 'twilight',
    weatherEvent: 'none',
    boardHazard: 'mine_rails',
    startingSun: 150,
    palette: ['#d4a373', '#6c584c', '#2b2118'],
    arch: 'gears',
    acc: '#f4a261',
    unlockL1: 'ink_puffball',
    unlockL5: 'flamethrower_chili',
    unlockL9: 'iron_oak',
    worldSpecialId: 'stoker_zombie',
    gargantuarId: 'garg_steam',
  },
  {
    id: 'fairy_forest',
    index: 18,
    name: 'Bosque de Hadas',
    openByDefault: false,
    mapX: 2830,
    mapY: 1060,
    timeOfDay: 'night',
    weatherEvent: 'none',
    boardHazard: 'none',
    startingSun: 175,
    palette: ['#80ed99', '#2d6a4f', '#081c15'],
    arch: 'canopy',
    acc: '#b5e48c',
    unlockL1: 'luminous_mycelium',
    unlockL5: 'nectar_cup',
    unlockL9: 'rune_thistle',
    worldSpecialId: 'spore_goblin_zombie',
    gargantuarId: 'garg_fairy',
  },
  {
    id: 'caliginous_carnival',
    index: 19,
    name: 'Carnaval Caliginoso',
    openByDefault: false,
    mapX: 2970,
    mapY: 420,
    timeOfDay: 'night',
    weatherEvent: 'none',
    boardHazard: 'crater_tiles',
    startingSun: 175,
    palette: ['#9d4edd', '#3c096c', '#10002b'],
    arch: 'bigtop',
    acc: '#ff4d6d',
    unlockL1: 'mist_moss',
    unlockL5: 'mirror_leaf',
    unlockL9: 'caulipower',
    worldSpecialId: 'fire_breather_zombie',
    gargantuarId: 'garg_carnival',
  },
  {
    id: 'moon_base_z',
    index: 20,
    name: 'Base Lunar Z',
    openByDefault: false,
    mapX: 3110,
    mapY: 890,
    timeOfDay: 'night',
    weatherEvent: 'low_gravity',
    boardHazard: 'crater_tiles',
    startingSun: 175,
    palette: ['#adb5bd', '#495057', '#161a1d'],
    arch: 'crater_dome',
    acc: '#38bdf8',
    unlockL1: 'portal_lotus',
    unlockL5: 'orbit_thistle',
    unlockL9: 'gravimetric_elder',
    worldSpecialId: 'zero_g_zombie',
    gargantuarId: 'garg_moon',
  },
  {
    id: 'secret_realms',
    index: 21,
    name: 'Reinos Secretos',
    openByDefault: false,
    mapX: 3250,
    mapY: 470,
    timeOfDay: 'twilight',
    weatherEvent: 'portal_rift',
    boardHazard: 'boost_tiles',
    startingSun: 175,
    palette: ['#7209b7', '#3f37c9', '#1b1464'],
    arch: 'monolith',
    acc: '#e0aaff',
    unlockL1: 'lantern_berry',
    unlockL5: 'spiral_fern',
    unlockL9: 'dragon_pitaya',
    worldSpecialId: 'portal_bearer_zombie',
    gargantuarId: 'garg_secret',
  },
  {
    id: 'holiday_mashup',
    index: 22,
    name: 'Mezcla Festiva',
    openByDefault: false,
    mapX: 3390,
    mapY: 960,
    timeOfDay: 'day',
    weatherEvent: 'blizzard',
    boardHazard: 'none',
    startingSun: 150,
    palette: ['#e63946', '#2a9d8f', '#1d3557'],
    arch: 'pine_fest',
    acc: '#ffd166',
    unlockL1: 'confetti_pop',
    unlockL5: 'snapdragon',
    unlockL9: 'cold_snapdragon',
    worldSpecialId: 'gift_goblin_zombie',
    gargantuarId: 'garg_holiday',
  },
  {
    id: 'lunar_rainbow_market',
    index: 23,
    name: 'Mercado Arcoíris Lunar',
    openByDefault: false,
    mapX: 3530,
    mapY: 380,
    timeOfDay: 'night',
    weatherEvent: 'solar_surge',
    boardHazard: 'boost_tiles',
    startingSun: 175,
    palette: ['#ff9f1c', '#7209b7', '#1a1423'],
    arch: 'lanterns',
    acc: '#ffbf69',
    unlockL1: 'sun_bean',
    unlockL5: 'prism_tulip',
    unlockL9: 'plasma_pod',
    worldSpecialId: 'lantern_acrobat_zombie',
    gargantuarId: 'garg_market',
  },
  {
    id: 'spring_festival',
    index: 24,
    name: 'Festival de Primavera',
    openByDefault: false,
    mapX: 3670,
    mapY: 820,
    timeOfDay: 'day',
    weatherEvent: 'wind_gust',
    boardHazard: 'none',
    startingSun: 150,
    palette: ['#ff758f', '#c9184a', '#590d22'],
    arch: 'pavilion',
    acc: '#ffb703',
    unlockL1: 'gold_bloom',
    unlockL5: 'lucky_clover',
    unlockL9: 'resonator_bamboo',
    worldSpecialId: 'lion_dancer_zombie',
    gargantuarId: 'garg_spring',
  },
  {
    id: 'haunting_halloween',
    index: 25,
    name: 'Halloween Embrujado',
    openByDefault: false,
    mapX: 3810,
    mapY: 450,
    timeOfDay: 'night',
    weatherEvent: 'none',
    boardHazard: 'graves',
    startingSun: 175,
    palette: ['#fb8500', '#5a189a', '#160924'],
    arch: 'manor',
    acc: '#ff9e00',
    unlockL1: 'scaredyshroom',
    unlockL5: 'chomper',
    unlockL9: 'pumpkin',
    worldSpecialId: 'ghost_lantern_zombie',
    gargantuarId: 'garg_halloween',
  },
  {
    id: 'childrens_playpark',
    index: 26,
    name: 'Parque de Juegos',
    openByDefault: false,
    mapX: 3950,
    mapY: 960,
    timeOfDay: 'day',
    weatherEvent: 'none',
    boardHazard: 'boost_tiles',
    startingSun: 150,
    palette: ['#ffbe0b', '#3a86ff', '#1d3557'],
    arch: 'carousel',
    acc: '#ff006e',
    unlockL1: 'popcorn_maize',
    unlockL5: 'cotton_plant',
    unlockL9: 'dandelion',
    worldSpecialId: 'skater_zombie',
    gargantuarId: 'garg_playpark',
  },
  {
    id: 'parkour_party',
    index: 27,
    name: 'Fiesta Parkour',
    openByDefault: false,
    mapX: 4090,
    mapY: 500,
    timeOfDay: 'twilight',
    weatherEvent: 'wind_gust',
    boardHazard: 'mine_rails',
    startingSun: 175,
    palette: ['#06d6a0', '#118ab2', '#073b4c'],
    arch: 'rooftop',
    acc: '#ffd166',
    unlockL1: 'spring_onion',
    unlockL5: 'mimosa_pudica',
    unlockL9: 'rotobaga',
    worldSpecialId: 'urban_vaulter_zombie',
    gargantuarId: 'garg_parkour',
  },
  {
    id: 'anniversary_carnival',
    index: 28,
    name: 'Carnaval Aniversario',
    openByDefault: false,
    mapX: 4230,
    mapY: 940,
    timeOfDay: 'day',
    weatherEvent: 'solar_surge',
    boardHazard: 'boost_tiles',
    startingSun: 175,
    palette: ['#ff4d6d', '#ffb703', '#3c096c'],
    arch: 'archway',
    acc: '#ffe66d',
    unlockL1: 'sticky_dew',
    unlockL5: 'symbiotic_orchid',
    unlockL9: 'cluster_pineapple',
    worldSpecialId: 'confetti_cannon_zombie',
    gargantuarId: 'garg_anniversary',
  },
  {
    id: 'snow_seek_spring',
    index: 29,
    name: 'Nieve Busca Primavera',
    openByDefault: false,
    mapX: 4360,
    mapY: 390,
    timeOfDay: 'day',
    weatherEvent: 'blizzard',
    boardHazard: 'crater_tiles',
    startingSun: 150,
    palette: ['#e2ece9', '#ffafcc', '#3d5a80'],
    arch: 'sakura_ice',
    acc: '#ffcad4',
    unlockL1: 'rhizome_clover',
    unlockL5: 'winter_snowdrop',
    unlockL9: 'ember_poppy',
    worldSpecialId: 'blizzard_zombie',
    gargantuarId: 'garg_snowspring',
  },
  {
    id: 'parallel_universe_41',
    index: 30,
    name: 'Universo Paralelo 41',
    openByDefault: false,
    mapX: 4490,
    mapY: 840,
    timeOfDay: 'twilight',
    weatherEvent: 'portal_rift',
    boardHazard: 'boost_tiles',
    startingSun: 175,
    palette: ['#00bbf9', '#9b5de5', '#1b1464'],
    arch: 'tesseract',
    acc: '#00f5d4',
    unlockL1: 'twin_sunflower',
    unlockL5: 'welwitschia_mirage',
    unlockL9: 'echo_cypress',
    worldSpecialId: 'inverse_zombie',
    gargantuarId: 'garg_pu41',
  },
  {
    id: 'parallel_universe_42',
    index: 31,
    name: 'Universo Paralelo 42',
    openByDefault: false,
    mapX: 4610,
    mapY: 420,
    timeOfDay: 'night',
    weatherEvent: 'portal_rift',
    boardHazard: 'crater_tiles',
    startingSun: 175,
    palette: ['#f15bb5', '#00bbf9', '#10002b'],
    arch: 'prism_tower',
    acc: '#fee440',
    unlockL1: 'capacitor_nopal',
    unlockL5: 'aran_kaboom',
    unlockL9: 'ash_flower',
    worldSpecialId: 'crystalline_zombie',
    gargantuarId: 'garg_pu42',
  },
  {
    id: 'galactic_space',
    index: 32,
    name: 'Espacio Galáctico',
    openByDefault: false,
    mapX: 4730,
    mapY: 960,
    timeOfDay: 'night',
    weatherEvent: 'low_gravity',
    boardHazard: 'crater_tiles',
    startingSun: 175,
    palette: ['#7b2cbf', '#240046', '#0b0914'],
    arch: 'nebula',
    acc: '#4cc9f0',
    unlockL1: 'starfruit',
    unlockL5: 'void_lotus',
    unlockL9: 'bolt_cactus',
    worldSpecialId: 'graviton_alien_zombie',
    gargantuarId: 'garg_galactic',
  },
  {
    id: 'abyssal_subaquatic',
    index: 33,
    name: 'Fosa Abisal Subacuática',
    openByDefault: false,
    mapX: 4840,
    mapY: 500,
    timeOfDay: 'night',
    weatherEvent: 'tidal_surge',
    boardHazard: 'tidal_surge',
    startingSun: 175,
    palette: ['#00b4d8', '#023e8a', '#03045e'],
    arch: 'trench',
    acc: '#72efdd',
    unlockL1: 'guardian_potato',
    unlockL5: 'sonar_shroom',
    unlockL9: 'cattail',
    worldSpecialId: 'abyssal_angler_zombie',
    gargantuarId: 'garg_abyssal',
  },
  {
    id: 'circus_world',
    index: 34,
    name: 'Mundo del Circo',
    openByDefault: false,
    mapX: 4950,
    mapY: 980,
    timeOfDay: 'night',
    weatherEvent: 'none',
    boardHazard: 'mine_rails',
    startingSun: 175,
    palette: ['#ef476f', '#ffd166', '#2b0938'],
    arch: 'circus',
    acc: '#06d6a0',
    unlockL1: 'peanut',
    unlockL5: 'shrinking_violet',
    unlockL9: 'catapult_liana',
    worldSpecialId: 'juggler_zombie',
    gargantuarId: 'garg_circus',
  },
  {
    id: 'desert_world',
    index: 35,
    name: 'Desierto Salvaje',
    openByDefault: false,
    mapX: 5050,
    mapY: 460,
    timeOfDay: 'day',
    weatherEvent: 'sandstorm',
    boardHazard: 'crater_tiles',
    startingSun: 150,
    palette: ['#f4a261', '#e76f51', '#6b2d1c'],
    arch: 'dunes',
    acc: '#ffd166',
    unlockL1: 'rose_of_jericho',
    unlockL5: 'hollowthorn_acacia',
    unlockL9: 'pen_ka',
    worldSpecialId: 'sandstorm_zombie',
    gargantuarId: 'garg_desert',
  },
  {
    id: 'halloween_fan_world',
    index: 36,
    name: 'Metrópolis Industrial',
    openByDefault: false,
    mapX: 5140,
    mapY: 880,
    timeOfDay: 'twilight',
    weatherEvent: 'none',
    boardHazard: 'mine_rails',
    startingSun: 175,
    palette: ['#d97706', '#475569', '#1e293b'],
    arch: 'factory',
    acc: '#38bdf8',
    unlockL1: 'metal_lettuce',
    unlockL5: 'steam_potato',
    unlockL9: 'mecha_pea',
    worldSpecialId: 'vampire_count_zombie',
    gargantuarId: 'garg_halloween_fan',
  },
  {
    id: 'modern_expanded',
    index: 37,
    name: 'Moderno Expandido',
    openByDefault: false,
    mapX: 5220,
    mapY: 500,
    timeOfDay: 'day',
    weatherEvent: 'wind_gust',
    boardHazard: 'boost_tiles',
    startingSun: 175,
    palette: ['#52b788', '#40916c', '#1b4332'],
    arch: 'metro',
    acc: '#95d5b2',
    unlockL1: 'tear_onion',
    unlockL5: 'horsetail_rod',
    unlockL9: 'tactical_gatling_pea',
    worldSpecialId: 'express_courier_zombie',
    gargantuarId: 'garg_modern_exp',
  },
  {
    id: 'medieval_kingdom',
    index: 38,
    name: 'Reino Medieval',
    openByDefault: false,
    mapX: 5290,
    mapY: 790,
    timeOfDay: 'twilight',
    weatherEvent: 'none',
    boardHazard: 'graves',
    startingSun: 175,
    palette: ['#e9c46a', '#495057', '#212529'],
    arch: 'citadel',
    acc: '#ffd166',
    unlockL1: 'thorn_brier',
    unlockL5: 'artichoke_guard',
    unlockL9: 'melon_pult',
    worldSpecialId: 'royal_crossbowman',
    gargantuarId: 'garg_medieval',
  },
];

export const WORLDS_DB: WorldDef[] = BASE_WORLDS_DB.map((w) => ({
  ...w,
  ...WORLD_EXTRA_ASSIGNMENTS[w.id],
}));

export const WORLDS_BY_ID: Record<string, WorldDef> = Object.fromEntries(
  WORLDS_DB.map((w) => [w.id, w]),
);

const SPECIAL_POOL_BY_WORLD_MOD: BaseZombieId[][] = [
  ['surveyor_miner', 'mirror_zombie', 'photographer_zombie', 'obsidian_knight', 'sun_hunter_zombie'],
  ['abyssal_diver', 'paraglider_zombie', 'engineer_zombie', 'pirate_barrel_zombie', 'bridge_engineer'],
  ['beekeeper_zombie', 'termite_zombie', 'human_catapult_zombie', 'dynamite_sapper', 'drill_miner_zombie'],
  ['tesla_coil_zombie', 'prism_shield_zombie', 'chrono_saboteur', 'scanner_drone_zombie', 'cyber_titan_zombie'],
  ['wizard_zombie', 'puppeteer_zombie', 'chameleon_zombie', 'illusionist_zombie', 'firework_jester'],
  ['octo_zombie', 'abyssal_diver', 'roller_zombie', 'torpedo_diver', 'net_gladiator'],
  ['zomboni', 'all_star_zombie', 'megaphone_zombie', 'frost_alchemist', 'seismic_sumo'],
  ['mirror_zombie', 'symbiont_zombie', 'recycler_zombie', 'field_medic_zombie', 'armored_welder'],
  ['dj_mixer', 'jester_zombie', 'roller_zombie', 'shaolin_monk_zombie', 'centurion_tortoise'],
  ['paradox_zombie', 'spore_alchemist', 'scrap_magnet_zombie', 'falconer_zombie', 'sand_golem_zombie'],
];

export const TOTAL_LEVELS_PER_WORLD = 10;
export const TOTAL_CAMPAIGN_LEVELS = WORLDS_DB.length * TOTAL_LEVELS_PER_WORLD;
export const ZOMBOSS_WORLD_NUMBERS = new Set<number>(
  Array.from({ length: 38 }, (_, i) => i + 1),
);

function deterministicHash(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function getWorldLevelReward(worldId: string, levelNum: number): PlantId | undefined {
  const world = WORLDS_BY_ID[worldId];
  if (!world) return undefined;
  if (levelNum === 1) return world.unlockL1;
  if (levelNum === 5) return world.unlockL5;
  if (levelNum === 9) return world.unlockL9;
  return undefined;
}

export function getWorldSpecialRoster(world: WorldDef): Array<BaseZombieId | WorldExtraZombieId> {
  const idx = (world.index - 1) % SPECIAL_POOL_BY_WORLD_MOD.length;
  const basePool: Array<BaseZombieId | WorldExtraZombieId> = [
    world.worldSpecialId,
    ...world.worldZombieIds,
    ...SPECIAL_POOL_BY_WORLD_MOD[idx],
  ].filter((id) => id !== 'cyber_titan_zombie' && id !== 'scrap_gargantuar');
  return basePool;
}

function buildCuratedDeck(world: WorldDef, levelNum: number): PlantId[] {
  const base: PlantId[] = ['sunflower', 'peashooter', 'wallnut', 'cherry_bomb', 'potatomine'];
  if (world.timeOfDay === 'night') {
    base[0] = 'sunshroom';
    base.push('fumeshroom', 'puffshroom');
  } else if (world.boardHazard === 'tidal_surge') {
    base.push('cattail', 'mangrove_breaker');
  } else if (world.weatherEvent === 'blizzard') {
    base.push('snapdragon', 'torchwood');
  } else {
    base.push('bonkchoy', 'celerystalker');
  }
  if (world.unlockL1 && !base.includes(world.unlockL1)) base.push(world.unlockL1);
  if (world.unlockL5 && !base.includes(world.unlockL5)) base.push(world.unlockL5);
  if (world.unlockL9 && !base.includes(world.unlockL9)) base.push(world.unlockL9);
  if (levelNum >= 7 && !base.includes('aran_kaboom') && world.index % 2 === 0) {
    base.push('aran_kaboom');
  }
  return Array.from(new Set(base)).slice(0, 8);
}

function buildConveyorPool(world: WorldDef): PlantId[] {
  const pool: PlantId[] = ['peashooter', 'bonkchoy', 'wallnut', 'cherry_bomb', 'snapdragon', 'celerystalker'];
  if (world.boardHazard === 'tidal_surge') pool.push('cattail', 'guardian_potato');
  if (world.timeOfDay === 'night') pool.push('fumeshroom', 'glacier_shroom');
  if (world.unlockL1 && !pool.includes(world.unlockL1)) pool.push(world.unlockL1);
  if (world.unlockL5 && !pool.includes(world.unlockL5)) pool.push(world.unlockL5);
  if (world.unlockL9 && !pool.includes(world.unlockL9)) pool.push(world.unlockL9);
  if (world.index % 3 === 0) pool.push('specter_rose');
  else pool.push('aran_kaboom');
  return Array.from(new Set(pool));
}

function buildPowerTiles(
  world: WorldDef,
  levelNum: number,
  effectiveHazard: BoardHazard,
): Array<{ row: number; col: number; symbol: 'alpha' | 'beta' | 'gamma' }> {
  if (effectiveHazard !== 'boost_tiles') return [];
  const tiles: Array<{ row: number; col: number; symbol: 'alpha' | 'beta' | 'gamma' }> = [
    { row: 0, col: 1 + (world.index % 2), symbol: 'alpha' },
    { row: 4, col: 1 + (world.index % 2), symbol: 'alpha' },
    { row: 1, col: 3, symbol: 'beta' },
    { row: 3, col: 3, symbol: 'beta' },
  ];
  if (levelNum >= 5 || world.boardHazard === 'boost_tiles') {
    tiles.push({ row: 2, col: 2, symbol: 'gamma' }, { row: 2, col: 4, symbol: 'gamma' });
  }
  return tiles;
}

function getEnemyThreatCost(enemyId: EnemyId): number {
  return ALL_ENEMIES_DB[enemyId]?.threatCost ?? 1;
}

export function buildLevelConfig(worldId: string, levelNum: number): LevelConfig {
  const world = WORLDS_BY_ID[worldId] || WORLDS_DB[0];
  const clampedLevel = Math.max(1, Math.min(10, Math.floor(levelNum)));
  const flagCount = clampedLevel <= 2 ? 1 : clampedLevel <= 5 ? 2 : clampedLevel <= 9 ? 3 : 4;
  const allowBoxer = clampedLevel >= 2 && !BOXER_EXCLUDED_WORLDS.has(world.id);
  const specialRoster = getWorldSpecialRoster(world);

  // Leave the majority of levels (6–7 out of 10 per world, ~67% overall) clean/empty of special events.
  // Only selected minority levels receive special level modes, weather events, or board hazards.
  const levelMode: LevelConfig['levelMode'] =
    clampedLevel === 4 && (world.index === 1 || world.index % 2 === 0)
      ? 'save_our_seeds'
      : clampedLevel === 5 && world.index % 4 === 0
      ? 'ambush'
      : clampedLevel === 6 && (world.index === 2 || world.index % 3 === 1)
      ? 'last_stand'
      : clampedLevel === 7 && world.index % 4 === 3
      ? 'locked_loaded'
      : clampedLevel === 8 && world.index > 1 && world.index % 4 === 1
      ? 'chaos'
      : clampedLevel === 9 && (world.index === 2 || world.index % 2 === 1)
      ? 'conveyor'
      : clampedLevel === 10
      ? 'boss'
      : 'standard';

  const hasSpecialEvent = levelMode !== 'standard';
  const weatherEvent: WeatherEvent =
    levelMode === 'boss' || levelMode === 'chaos' || levelMode === 'last_stand'
      ? world.weatherEvent
      : (levelMode === 'save_our_seeds' || levelMode === 'ambush' || levelMode === 'locked_loaded') &&
        (world.index + clampedLevel) % 2 === 0
      ? world.weatherEvent
      : 'none';
  const boardHazard: BoardHazard =
    levelMode === 'boss' ||
    levelMode === 'save_our_seeds' ||
    levelMode === 'ambush' ||
    levelMode === 'locked_loaded'
      ? world.boardHazard
      : 'none';

  const standardTitleMap: Record<number, string> = {
    1: 'Día 1 · Desembarco',
    2: 'Día 2 · Avance Táctico',
    3: 'Día 3 · Asedio Blindado',
    4: 'Día 4 · Defensa Clásica',
    5: 'Día 5 · Patrulla del Jardín',
    6: 'Día 6 · Resistencia Estándar',
    7: 'Día 7 · Línea Firme',
    8: 'Día 8 · Asalto Principal',
    9: 'Día 9 · Antesala Final',
  };

  const specialTitleMap: Record<LevelConfig['levelMode'], string> = {
    standard: standardTitleMap[clampedLevel] || `Día ${clampedLevel}`,
    save_our_seeds: `Día ${clampedLevel} · Protege las Plantas`,
    ambush: `Día ${clampedLevel} · Emboscada Especial`,
    last_stand: `Día ${clampedLevel} · Última Resistencia`,
    locked_loaded: `Día ${clampedLevel} · Mazo Preseleccionado`,
    chaos: `Día ${clampedLevel} · Tormenta de Caos`,
    conveyor: `Día ${clampedLevel} · Cinta Transportadora`,
    boss: `Día 10 · ¡${WORLD_ZOMBOTS_DB[world.zombotId].name}!`,
  };

  const hasZomboss = clampedLevel === 10;
  const isFinalGameBattle = clampedLevel === 10 && world.id === 'medieval_kingdom';

  const waves: WaveSpawnEntry[] = [];
  let lastRow = -1;
  const laneLastSpawn = [-99, -99, -99, -99, -99];
  const laneLastElite = [-99, -99, -99, -99, -99];
  const laneThreatCount = [0, 0, 0, 0, 0];

  const pickDirectorRow = (time: number, isElite: boolean, seed: number, forcedRow?: number): number => {
    if (typeof forcedRow === 'number') {
      laneLastSpawn[forcedRow] = time;
      if (isElite) laneLastElite[forcedRow] = time;
      laneThreatCount[forcedRow] += 1;
      lastRow = forcedRow;
      return forcedRow;
    }
    const startOffset = Math.floor(deterministicHash(seed) * 5);
    let bestRow = startOffset;
    let bestScore = Infinity;
    for (let i = 0; i < 5; i++) {
      const r = (startOffset + i) % 5;
      const sinceSpawn = time - laneLastSpawn[r];
      const sinceElite = time - laneLastElite[r];
      if (sinceSpawn < 2.2) continue;
      if (isElite && sinceElite < 12.0) continue;
      const score = laneThreatCount[r] * 10 + (r === lastRow ? 5 : 0) - Math.min(8, sinceSpawn * 0.5);
      if (score < bestScore) {
        bestScore = score;
        bestRow = r;
      }
    }
    laneLastSpawn[bestRow] = time;
    if (isElite) laneLastElite[bestRow] = time;
    laneThreatCount[bestRow] += isElite ? 2 : 1;
    lastRow = bestRow;
    return bestRow;
  };

  // WaveDirector Phase 1: First 32.0s ONLY Tier 1 (threatCost <= 2), max 1 per lane, zero Boxers
  const openingTimes = levelMode === 'last_stand' ? [4.0, 9.0, 14.0] : [12.0, 20.5, 28.5];
  for (let i = 0; i < openingTimes.length; i++) {
    const enemyId: BaseZombieId = i === 2 && clampedLevel >= 3 ? 'conehead' : 'basic';
    waves.push({
      time: openingTimes[i],
      enemyId,
      row: pickDirectorRow(openingTimes[i], false, world.index * 100 + clampedLevel * 20 + i),
      dropsPlantFood: i === 2,
    });
  }

  let cursorTime =
    levelMode === 'last_stand'
      ? 20.0
      : clampedLevel === 1
      ? 40.0
      : clampedLevel === 2
      ? 38.0
      : 36.0;
  let lastBoxerTime = -999;
  let lastTitanTime = -999;
  let titansSpawned = 0;

  // Filtered candidate pools strictly separated by Tier (no Titans inside normal pools)
  // Smooth progression: L1 introduces basics + worldZombieIds[0], L2 adds coneheads & worldSpecial, L3 adds buckethead/polevaulter/boxer
  const tier1Pool: BaseZombieId[] = clampedLevel === 1 ? ['basic', 'runner'] : ['basic', 'conehead', 'runner'];
  const tier2Pool: Array<BaseZombieId | WorldExtraZombieId> = [world.worldZombieIds[0]];
  if (clampedLevel >= 2) {
    tier2Pool.push(world.worldSpecialId, world.worldZombieIds[1]);
  }
  if (clampedLevel >= 3) {
    tier2Pool.push('buckethead', 'polevaulter', 'newspaper', 'chicken_wrangler', ...specialRoster.slice(0, 4));
    if (getEnemyThreatCost(world.worldZombieIds[2]) < 7) {
      tier2Pool.push(world.worldZombieIds[2]);
    }
  }
  if (clampedLevel >= 4) tier2Pool.push('brickhead', 'dynamite_sapper', 'net_gladiator', ...specialRoster.filter((id) => getEnemyThreatCost(id) < 7));
  if (clampedLevel >= 6) tier2Pool.push('armored_welder', 'shaolin_monk_zombie');
  if (clampedLevel >= 8) tier2Pool.push('centurion_tortoise');

  const elitePool: Array<BaseZombieId | WorldExtraZombieId> = [];
  if (allowBoxer && clampedLevel >= 3) elitePool.push('boxer_zombie');
  if (clampedLevel >= 3 && getEnemyThreatCost(world.worldZombieIds[2]) >= 7) {
    elitePool.push(world.worldZombieIds[2]);
  }
  if (clampedLevel >= 4) elitePool.push('all_star_zombie', 'roller_zombie');
  if (clampedLevel >= 6) elitePool.push('obsidian_knight', 'seismic_sumo', 'zomboni');
  if (clampedLevel >= 8) elitePool.push('sand_golem_zombie');

  // Titan eligibility strictly governed by level & world progression
  const allowSingleFinalFlagTitan =
    clampedLevel === 5 || (clampedLevel >= 8 && clampedLevel <= 9 && world.index >= 10);
  const allowLevel10Titans = clampedLevel === 10;

  const pickBudgetedEnemy = (
    budgetLeft: number,
    time: number,
    seed: number,
    allowElite: boolean,
  ): EnemyId => {
    const h = deterministicHash(seed);
    if (allowElite && clampedLevel >= 3 && budgetLeft >= 7 && elitePool.length > 0 && time >= 32.0 && h < 0.26) {
      const candidate = elitePool[Math.floor(deterministicHash(seed + 11) * elitePool.length) % elitePool.length];
      if (candidate === 'boxer_zombie') {
        if (allowBoxer && clampedLevel >= 3 && time - lastBoxerTime >= 9.0) {
          lastBoxerTime = time;
          return candidate;
        }
      } else {
        return candidate;
      }
    }
    const tier2Chance = clampedLevel === 1 ? 0.35 : clampedLevel === 2 ? 0.45 : clampedLevel === 3 ? 0.55 : 0.72;
    if (budgetLeft >= 3 && tier2Pool.length > 0 && h < tier2Chance) {
      const candidates = tier2Pool.filter((id) => getEnemyThreatCost(id) <= budgetLeft);
      if (candidates.length > 0) {
        return candidates[Math.floor(deterministicHash(seed + 19) * candidates.length) % candidates.length];
      }
    }
    const t1Candidates = tier1Pool.filter((id) => getEnemyThreatCost(id) <= budgetLeft);
    if (t1Candidates.length > 0) {
      return t1Candidates[Math.floor(deterministicHash(seed + 29) * t1Candidates.length) % t1Candidates.length];
    }
    return 'basic';
  };

  for (let f = 1; f <= flagCount; f++) {
    const worldScale = Math.min(2.5, (world.index - 1) * 0.06);
    const waveBudget =
      clampedLevel === 1
        ? 5
        : clampedLevel === 2
        ? 7
        : clampedLevel === 3
        ? 9 + f
        : 6.5 + clampedLevel * 1.35 + f * 2.3 + worldScale;
    let remainingBudget = Math.round(waveBudget);
    let stepIndex = 0;
    let waveElites = 0;

    while (
      (remainingBudget > 0 ||
        (cursorTime >= 32.0 &&
          (!waves.some((wv) => wv.enemyId === world.worldZombieIds[0]) ||
            (clampedLevel >= 2 && !waves.some((wv) => wv.enemyId === world.worldSpecialId)) ||
            (clampedLevel >= 2 && !waves.some((wv) => wv.enemyId === world.worldZombieIds[1])) ||
            (clampedLevel >= 3 && f === flagCount && !waves.some((wv) => wv.enemyId === world.worldZombieIds[2]))))) &&
      stepIndex < 16
    ) {
      const seed = world.index * 500 + clampedLevel * 70 + f * 17 + stepIndex;
      const allowEliteHere = clampedLevel >= 3 && waveElites < 1 && stepIndex >= 2;
      let enemyId: EnemyId;

      if (levelMode === 'ambush' && stepIndex === 2 && f === flagCount) {
        enemyId = world.worldSpecialId;
      } else if (
        cursorTime >= 32.0 &&
        !waves.some((wv) => wv.enemyId === world.worldZombieIds[0])
      ) {
        enemyId = world.worldZombieIds[0];
      } else if (
        clampedLevel >= 2 &&
        cursorTime >= 32.0 &&
        !waves.some((wv) => wv.enemyId === world.worldSpecialId)
      ) {
        enemyId = world.worldSpecialId;
      } else if (
        clampedLevel >= 2 &&
        cursorTime >= 32.0 &&
        !waves.some((wv) => wv.enemyId === world.worldZombieIds[1])
      ) {
        enemyId = world.worldZombieIds[1];
      } else if (
        clampedLevel >= 3 &&
        f === flagCount &&
        stepIndex >= 2 &&
        cursorTime >= 32.0 &&
        !waves.some((wv) => wv.enemyId === world.worldZombieIds[2])
      ) {
        enemyId = world.worldZombieIds[2];
      } else if (
        allowBoxer &&
        clampedLevel === 4 &&
        f === flagCount &&
        stepIndex >= 3 &&
        cursorTime >= 32.0 &&
        cursorTime - lastBoxerTime >= 9.0 &&
        !waves.some((wv) => wv.enemyId === 'boxer_zombie')
      ) {
        lastBoxerTime = cursorTime;
        enemyId = 'boxer_zombie';
      } else {
        enemyId = pickBudgetedEnemy(remainingBudget, cursorTime, seed, allowEliteHere);
      }

      const cost = getEnemyThreatCost(enemyId);
      const isElite = cost >= 7;
      if (isElite) waveElites += 1;
      remainingBudget -= cost;

      waves.push({
        time: Number(cursorTime.toFixed(1)),
        enemyId,
        row: pickDirectorRow(cursorTime, isElite, world.index * 1000 + f * 50 + stepIndex),
        dropsPlantFood: stepIndex === 3 || (clampedLevel <= 2 && stepIndex === 1),
      });

      const baseInterval =
        clampedLevel === 1
          ? 5.6
          : clampedLevel === 2
          ? 5.0
          : clampedLevel === 3
          ? 4.4
          : Math.max(2.1, 4.35 - clampedLevel * 0.22 - (world.index > 20 ? 0.2 : 0));
      cursorTime += baseInterval + (isElite ? 1.5 : 0);
      stepIndex += 1;
    }

    // Flag Wave announcement + surge
    cursorTime += clampedLevel <= 2 ? 4.5 : 3.2;
    waves.push({
      time: Number(cursorTime.toFixed(1)),
      enemyId: 'flag',
      row: pickDirectorRow(cursorTime, false, world.index * 2000 + f * 99),
      isFlag: true,
      dropsPlantFood: true,
    });

    let surgeBudget =
      clampedLevel === 1
        ? 6
        : clampedLevel === 2
        ? 8
        : clampedLevel === 3
        ? 11
        : Math.round(waveBudget * 1.38);
    let surgeStep = 0;
    let surgeTime = cursorTime + (clampedLevel <= 2 ? 1.6 : 0.9);
    let surgeElites = 0;

    // Controlled Zombot Boss + World Gargantuar injection ONLY at Final Flag (f === flagCount)
    if (f === flagCount && allowLevel10Titans) {
      if (hasZomboss) {
        waves.push({
          time: Number(surgeTime.toFixed(1)),
          enemyId: world.zombotId,
          row: pickDirectorRow(surgeTime, true, world.index * 4000 + f * 80, 2),
          dropsPlantFood: false,
        });
        lastTitanTime = surgeTime;
        titansSpawned += 1;
        surgeBudget = Math.max(8, surgeBudget - 10);
      }
      // Also deploy world Gargantuar >= 10.5s apart and on a distinct lane from row 2
      const gargTime = hasZomboss ? Number((surgeTime + 10.5).toFixed(1)) : Number(surgeTime.toFixed(1));
      const gargRow = hasZomboss ? (world.index % 2 === 0 ? 0 : 4) : undefined;
      waves.push({
        time: gargTime,
        enemyId: world.gargantuarId,
        row: pickDirectorRow(gargTime, true, world.index * 4100 + f * 80, gargRow),
        dropsPlantFood: false,
      });
      lastTitanTime = gargTime;
      titansSpawned += 1;
      surgeBudget = Math.max(6, surgeBudget - 12);
    } else if (f === flagCount && allowSingleFinalFlagTitan && titansSpawned === 0) {
      waves.push({
        time: Number(surgeTime.toFixed(1)),
        enemyId: world.gargantuarId,
        row: pickDirectorRow(surgeTime, true, world.index * 4300 + f * 80),
        dropsPlantFood: false,
      });
      lastTitanTime = surgeTime;
      titansSpawned += 1;
      surgeBudget = Math.max(4, surgeBudget - 12);
    }

    while (surgeBudget > 0 && surgeStep < 14) {
      const seed = world.index * 3000 + clampedLevel * 120 + f * 31 + surgeStep;
      const allowEliteHere = clampedLevel >= 3 && surgeElites < 1 && surgeStep >= 1;
      const enemyId = pickBudgetedEnemy(surgeBudget, surgeTime, seed, allowEliteHere);
      const cost = getEnemyThreatCost(enemyId);
      const isElite = cost >= 7;
      if (isElite) surgeElites += 1;
      surgeBudget -= cost;

      waves.push({
        time: Number(surgeTime.toFixed(1)),
        enemyId,
        row: pickDirectorRow(surgeTime, isElite, world.index * 4500 + f * 80 + surgeStep),
        dropsPlantFood: surgeStep === 2 && f < flagCount,
      });

      const surgeGap =
        clampedLevel === 1
          ? 3.0
          : clampedLevel === 2
          ? 2.6
          : clampedLevel === 3
          ? 2.2
          : isElite
          ? 2.6
          : 1.75;
      surgeTime += surgeGap;
      surgeStep += 1;
    }

    cursorTime = Math.max(cursorTime + 14.0, surgeTime + 6.5);
  }

  // Sort waves chronologically to ensure clean queue ordering
  waves.sort((a, b) => a.time - b.time);

  // Unique preview list for pre-level inspection
  const previewSet = new Set<EnemyId>();
  for (const w of waves) {
    if (w.enemyId !== 'flag') previewSet.add(w.enemyId);
  }
  const previewEnemies = Array.from(previewSet).filter((id) => Boolean(ALL_ENEMIES_DB[id]));

  const protectedSeeds: LevelConfig['protectedSeeds'] =
    levelMode === 'save_our_seeds'
      ? [
          { plantId: world.timeOfDay === 'night' ? 'sunshroom' : 'sunflower', row: 1, col: 1 },
          { plantId: world.unlockL1 || 'wallnut', row: 2, col: 4 },
          { plantId: world.timeOfDay === 'night' ? 'fumeshroom' : 'peashooter', row: 3, col: 2 },
        ]
      : undefined;

  const startingSun =
    levelMode === 'last_stand'
      ? 3000
      : levelMode === 'conveyor'
      ? 0
      : world.startingSun + (clampedLevel >= 5 ? 25 : 0);

  return {
    worldId: world.id,
    worldName: world.name,
    levelNum: clampedLevel,
    levelMode,
    levelTitle: hasSpecialEvent ? specialTitleMap[levelMode] : standardTitleMap[clampedLevel] || `Día ${clampedLevel}`,
    timeOfDay: world.timeOfDay,
    weatherEvent,
    boardHazard,
    startingSun,
    flagCount,
    rewardPlant: getWorldLevelReward(world.id, clampedLevel),
    waves,
    previewEnemies,
    protectedSeeds,
    lockedDeck: levelMode === 'locked_loaded' ? buildCuratedDeck(world, clampedLevel) : undefined,
    conveyorPool: levelMode === 'conveyor' ? buildConveyorPool(world) : undefined,
    powerTileSymbols: buildPowerTiles(world, clampedLevel, boardHazard),
    hasZomboss,
    isFinalGameBattle,
  };
}
