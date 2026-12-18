export type TimeOfDay = 'day' | 'twilight' | 'night';

export type WeatherEvent =
  | 'none'
  | 'wind_gust'
  | 'sandstorm'
  | 'blizzard'
  | 'solar_surge'
  | 'low_gravity'
  | 'tidal_surge'
  | 'portal_rift';

export type BoardHazard =
  | 'none'
  | 'graves'
  | 'mine_rails'
  | 'boost_tiles'
  | 'crater_tiles'
  | 'tidal_surge';

export type PlantId =
  // Grupo 1 — Plantas Base (18)
  | 'sunflower'
  | 'peashooter'
  | 'wallnut'
  | 'potatomine'
  | 'bonkchoy'
  | 'celerystalker'
  | 'starfruit'
  | 'dandelion'
  | 'goopeashooter'
  | 'pumpkin'
  | 'lightningreed'
  | 'thymewarp'
  | 'sunshroom'
  | 'scaredyshroom'
  | 'fumeshroom'
  | 'puffshroom'
  | 'infinut'
  | 'tangerine'
  // Grupo 2 — Plantas Botánicas Originales (8)
  | 'hura_dynamite'
  | 'sticky_dew'
  | 'welwitschia_mirage'
  | 'rose_of_jericho'
  | 'dodder_link'
  | 'horsetail_rod'
  | 'pitcher_pit'
  | 'mangrove_breaker'
  // Grupo 3 — Plantas Tácticas Versátiles (25)
  | 'rhizome_clover'
  | 'resonator_bamboo'
  | 'capacitor_nopal'
  | 'symbiotic_orchid'
  | 'voltaic_vine'
  | 'hydraulic_cucumber'
  | 'orbit_thistle'
  | 'gravimetric_elder'
  | 'spiral_fern'
  | 'cluster_pineapple'
  | 'slip_moss'
  | 'catapult_liana'
  | 'ink_puffball'
  | 'sinkhole_tule'
  | 'polar_gentian'
  | 'echo_cypress'
  | 'hollowthorn_acacia'
  | 'portal_lotus'
  | 'bulwark_baobab'
  | 'mimosa_pudica'
  | 'luminous_mycelium'
  | 'sonar_shroom'
  | 'sulfur_shroom'
  | 'floral_mill'
  | 'ash_flower'
  // Grupo 4 — Incorporaciones Finales (3)
  | 'snapdragon'
  | 'cattail'
  | 'brawny_pea'
  // Grupo 5 — Expansión ALPHA 26 (46 plantas, #55–#100)
  | 'twin_sunflower'
  | 'cherry_bomb'
  | 'jalapeno'
  | 'squash'
  | 'tall_nut'
  | 'torchwood'
  | 'spikeweed'
  | 'spikerock'
  | 'melon_pult'
  | 'winter_melon'
  | 'kernel_pult'
  | 'cabbage_pult'
  | 'magnet_shroom'
  | 'blover'
  | 'gold_bloom'
  | 'cob_cannon'
  | 'solar_ivy'
  | 'magma_pepper'
  | 'crystal_fern'
  | 'bamboo_cannon'
  | 'frost_mint'
  | 'amber_sap'
  | 'sonic_bell'
  | 'void_lotus'
  | 'thorn_brier'
  | 'chrono_sage'
  | 'prism_tulip'
  | 'coral_wall'
  | 'gear_nut'
  | 'lantern_berry'
  | 'quake_root'
  | 'plasma_pod'
  | 'mist_moss'
  | 'mirror_leaf'
  | 'venom_nettle'
  | 'wind_reed'
  | 'star_anise'
  | 'iron_oak'
  | 'nectar_cup'
  | 'bolt_cactus'
  | 'shadow_rose'
  | 'spring_onion'
  | 'lava_lichen'
  | 'bubble_kelp'
  | 'rune_thistle'
  | 'confetti_pop'
  // Grupo 6 — Tienda de Crazy Dave (12 plantas, #101–#112)
  | 'laser_bean'
  | 'electric_peashooter'
  | 'guacodile'
  | 'banana_launcher'
  | 'bloomerang'
  | 'chard_guard'
  | 'shrinking_violet'
  | 'moonflower'
  | 'shadow_peashooter'
  | 'tile_turnip'
  | 'sun_bean'
  | 'obsidian_fig'
  // Grupo 7 — Expansión de Autor (#113–#117)
  | 'specter_rose'
  | 'aran_kaboom'
  | 'guardian_potato'
  | 'pen_ka'
  | 'glacier_shroom'
  // Grupo 8 — Expansión Maestra Final (#118–#165, 46 únicas + #154 Frijol Láser & #162 Jalapeño actualizados)
  | 'imitater'
  | 'cloud_cauliflower'
  | 'artichoke_guard'
  | 'night_dahlia'
  | 'flamethrower_chili'
  | 'ink_blackberry'
  | 'mantis_orchid'
  | 'snooze_shroom'
  | 'popcorn_maize'
  | 'zucchini_mortar'
  | 'sap_peashooter'
  | 'killer_sunflower'
  | 'sprouting_avocado'
  | 'stink_rafflesia'
  | 'drum_beet'
  | 'frost_blueberry'
  | 'healing_lotus'
  | 'wasabi_root'
  | 'blowgun_bamboo'
  | 'seed_watermelon'
  | 'tactical_gatling_pea'
  | 'winter_snowdrop'
  | 'ember_poppy'
  | 'toxic_belladonna'
  | 'prickly_pear_nopal'
  | 'lucky_clover'
  | 'tear_onion'
  | 'cotton_plant'
  | 'dragon_pitaya'
  | 'coconut_palm'
  | 'pomegranate_pult'
  | 'screaming_mandrake'
  | 'phoenix_flower'
  | 'rotobaga'
  | 'red_stinger'
  | 'akee'
  | 'snow_pea'
  | 'chomper'
  | 'cactus'
  | 'cold_snapdragon'
  | 'caulipower'
  | 'hypno_shroom'
  | 'holly_barrier'
  | 'peanut'
  | 'sap_fling'
  | 'pokra'
  // Grupo 9 — Metrópolis Industrial (3 nuevas, #164–#166)
  | 'metal_lettuce'
  | 'steam_potato'
  | 'mecha_pea'
  // Grupo 10 — Expansión Tienda Crazy Dave (#167–#185, 19 nuevas + bulwark_baobab = 20 tienda)
  | 'gloom_shroom'
  | 'twin_chili_shooter'
  | 'dream_mist_orchid'
  | 'agave_boomerang'
  | 'thistle_down'
  | 'pulse_lotus'
  | 'bramble_peashooter'
  | 'eclipse_sunflower'
  | 'aloe_sap_healer'
  | 'mandrake_root'
  | 'electric_dragon_mouth'
  | 'splinter_bamboo'
  | 'crystal_sunflower'
  | 'spiky_pinecone'
  | 'mist_hydrangea'
  | 'iron_thistle'
  | 'acid_pitcher_plant'
  | 'goo_nut'
  | 'goo_dragon_mouth'
  // Grupo 11 — 10 Nuevas Plantas Exclusivas de Tienda (#186–#195)
  | 'parsley'
  | 'cilantro'
  | 'ultimate_snapdragon'
  | 'acid_pineapple'
  | 'gloomy_orchid'
  | 'golden_tomato'
  | 'ghost_pepper'
  | 'electric_rose'
  | 'whip_ivy'
  | 'lavender';

export type DragonElement = 'fire' | 'ice' | 'electric' | 'poison' | 'laser' | 'wind';

export type PlantGroup = 'base' | 'botanical' | 'tactical' | 'final' | 'expansion' | 'shop';

export type ShopUpgradeId = 'extra_seed_slot' | 'golden_shovel' | 'starter_sun_pouch';
export type ShopPlantId =
  | 'goopeashooter'
  | 'fumeshroom'
  | 'tangerine'
  | 'dodder_link'
  | 'pitcher_pit'
  | 'voltaic_vine'
  | 'polar_gentian'
  | 'bulwark_baobab'
  | 'sulfur_shroom'
  | 'floral_mill'
  | 'brawny_pea'
  | 'jalapeno'
  | 'squash'
  | 'tall_nut'
  | 'torchwood'
  | 'spikerock'
  | 'winter_melon'
  | 'kernel_pult'
  | 'cabbage_pult'
  | 'magnet_shroom'
  | 'cob_cannon'
  | 'magma_pepper'
  | 'frost_mint'
  | 'chrono_sage'
  | 'quake_root'
  | 'venom_nettle'
  | 'star_anise'
  | 'shadow_rose'
  | 'banana_launcher'
  | 'tile_turnip'
  | 'obsidian_fig'
  | 'specter_rose'
  | 'glacier_shroom'
  | 'imitater'
  | 'ink_blackberry'
  | 'snooze_shroom'
  | 'sap_peashooter'
  | 'killer_sunflower'
  | 'sprouting_avocado'
  | 'stink_rafflesia'
  | 'seed_watermelon'
  | 'toxic_belladonna'
  | 'pomegranate_pult'
  | 'screaming_mandrake'
  | 'phoenix_flower'
  | 'pokra'
  // 19 nuevas exclusivas de tienda (+ bulwark_baobab = 20 de la actualización)
  | 'gloom_shroom'
  | 'twin_chili_shooter'
  | 'dream_mist_orchid'
  | 'agave_boomerang'
  | 'thistle_down'
  | 'pulse_lotus'
  | 'bramble_peashooter'
  | 'eclipse_sunflower'
  | 'aloe_sap_healer'
  | 'mandrake_root'
  | 'electric_dragon_mouth'
  | 'splinter_bamboo'
  | 'crystal_sunflower'
  | 'spiky_pinecone'
  | 'mist_hydrangea'
  | 'iron_thistle'
  | 'acid_pitcher_plant'
  | 'goo_nut'
  | 'goo_dragon_mouth'
  | 'parsley'
  | 'cilantro'
  | 'ultimate_snapdragon'
  | 'acid_pineapple'
  | 'gloomy_orchid'
  | 'golden_tomato'
  | 'ghost_pepper'
  | 'electric_rose'
  | 'whip_ivy'
  | 'lavender';
export type ShopItemId = ShopPlantId | ShopUpgradeId;

export interface PlantDef {
  id: PlantId;
  name: string;
  group: PlantGroup;
  cost: number;
  recharge: number;
  hp: number;
  damage: number;
  attackInterval: number;
  rangeLabel: string;
  isMushroom: boolean;
  isOuter?: boolean; // pumpkin, symbiotic_orchid, solar_ivy
  isGround?: boolean; // slip_moss, sinkhole_tule, pitcher_pit, potatomine, celerystalker, spikeweed, spikerock, lava_lichen
  isAmphibious?: boolean; // cattail, mangrove_breaker, pitcher_pit, void_lotus, coral_wall, bubble_kelp, guacodile
  isTall?: boolean; // wallnut, tall_nut, infinut, bulwark_baobab, mangrove_breaker, echo_cypress, coral_wall, gear_nut, iron_oak
  isInstant?: boolean; // cherry_bomb, jalapeno, squash, blover, gold_bloom, frost_mint, shrinking_violet
  isOriginal?: boolean;
  isCreatorDay7?: boolean; // #113-#117 author plants eligible on Day 7 Daily Streak
  floating?: boolean; // can be planted over glacier_shroom frozen lane tiles
  isTilePlant?: boolean; // tile_turnip
  isWaterPlatform?: boolean; // healing_lotus aquatic platform
  isManualAim?: boolean; // cob_cannon, banana_launcher, tactical_gatling_pea, cotton_plant, holly_barrier, metal_lettuce, mecha_pea
  isImitater?: boolean; // imitater
  isSwapPlant?: boolean; // metal_lettuce
  shopPrice?: number;
  clickableAbility?: boolean;
  role: string;
  specialSummary: string;
  description: string;
  plantFoodEffect: string;
}

export type BaseZombieId =
  | 'basic'
  | 'flag'
  | 'conehead'
  | 'runner'
  | 'buckethead'
  | 'newspaper'
  | 'chicken_wrangler'
  | 'zombie_chicken'
  | 'brickhead'
  | 'polevaulter'
  | 'boxer_zombie'
  | 'surveyor_miner'
  | 'mirror_zombie'
  | 'abyssal_diver'
  | 'beekeeper_zombie'
  | 'engineer_zombie'
  | 'dj_mixer'
  | 'paradox_zombie'
  | 'scrap_gargantuar'
  | 'jester_zombie'
  | 'all_star_zombie'
  | 'wizard_zombie'
  | 'zomboni'
  | 'octo_zombie'
  | 'tesla_coil_zombie'
  | 'chameleon_zombie'
  | 'puppeteer_zombie'
  | 'roller_zombie'
  | 'chrono_saboteur'
  | 'prism_shield_zombie'
  | 'human_catapult_zombie'
  | 'scrap_magnet_zombie'
  | 'termite_zombie'
  | 'paraglider_zombie'
  | 'spore_alchemist'
  | 'megaphone_zombie'
  | 'symbiont_zombie'
  | 'photographer_zombie'
  | 'recycler_zombie'
  // 38 Zombis Especiales Exclusivos de Mundo (#78–#115)
  | 'torch_explorer'
  | 'parrot_buccaneer'
  | 'pianist_zombie'
  | 'holo_shield_zombie'
  | 'knight_king_zombie'
  | 'fisherman_zombie'
  | 'ice_hunter_zombie'
  | 'excavator_zombie'
  | 'breakdancer_zombie'
  | 'dino_tamer_zombie'
  | 'sunday_veteran_zombie'
  | 'nunchaku_zombie'
  | 'jet_aviator_zombie'
  | 'electric_jelly_zombie'
  | 'smoke_ninja_zombie'
  | 'sculptor_zombie'
  | 'stoker_zombie'
  | 'spore_goblin_zombie'
  | 'fire_breather_zombie'
  | 'zero_g_zombie'
  | 'portal_bearer_zombie'
  | 'gift_goblin_zombie'
  | 'lantern_acrobat_zombie'
  | 'lion_dancer_zombie'
  | 'ghost_lantern_zombie'
  | 'skater_zombie'
  | 'urban_vaulter_zombie'
  | 'confetti_cannon_zombie'
  | 'blizzard_zombie'
  | 'inverse_zombie'
  | 'crystalline_zombie'
  | 'graviton_alien_zombie'
  | 'abyssal_angler_zombie'
  | 'juggler_zombie'
  | 'sandstorm_zombie'
  | 'vampire_count_zombie'
  | 'express_courier_zombie'
  | 'royal_crossbowman'
  // 20 Nuevos Zombis Únicos (#116–#135)
  | 'obsidian_knight'
  | 'dynamite_sapper'
  | 'field_medic_zombie'
  | 'drill_miner_zombie'
  | 'falconer_zombie'
  | 'net_gladiator'
  | 'frost_alchemist'
  | 'pirate_barrel_zombie'
  | 'scanner_drone_zombie'
  | 'seismic_sumo'
  | 'illusionist_zombie'
  | 'armored_welder'
  | 'torpedo_diver'
  | 'shaolin_monk_zombie'
  | 'sun_hunter_zombie'
  | 'sand_golem_zombie'
  | 'bridge_engineer'
  | 'firework_jester'
  | 'centurion_tortoise'
  | 'cyber_titan_zombie';

export type WorldSpecialId =
  | 'torch_explorer'
  | 'parrot_buccaneer'
  | 'pianist_zombie'
  | 'holo_shield_zombie'
  | 'knight_king_zombie'
  | 'fisherman_zombie'
  | 'ice_hunter_zombie'
  | 'excavator_zombie'
  | 'breakdancer_zombie'
  | 'dino_tamer_zombie'
  | 'sunday_veteran_zombie'
  | 'nunchaku_zombie'
  | 'jet_aviator_zombie'
  | 'electric_jelly_zombie'
  | 'smoke_ninja_zombie'
  | 'sculptor_zombie'
  | 'stoker_zombie'
  | 'spore_goblin_zombie'
  | 'fire_breather_zombie'
  | 'zero_g_zombie'
  | 'portal_bearer_zombie'
  | 'gift_goblin_zombie'
  | 'lantern_acrobat_zombie'
  | 'lion_dancer_zombie'
  | 'ghost_lantern_zombie'
  | 'skater_zombie'
  | 'urban_vaulter_zombie'
  | 'confetti_cannon_zombie'
  | 'blizzard_zombie'
  | 'inverse_zombie'
  | 'crystalline_zombie'
  | 'graviton_alien_zombie'
  | 'abyssal_angler_zombie'
  | 'juggler_zombie'
  | 'sandstorm_zombie'
  | 'vampire_count_zombie'
  | 'express_courier_zombie'
  | 'royal_crossbowman';

export type GargantuarId =
  | 'garg_egypt'
  | 'garg_pirate'
  | 'garg_west'
  | 'garg_future'
  | 'garg_dark'
  | 'garg_beach'
  | 'garg_frost'
  | 'garg_lost'
  | 'garg_neon'
  | 'garg_jurassic'
  | 'garg_modern'
  | 'garg_kungfu'
  | 'garg_sky'
  | 'garg_underwater'
  | 'garg_heian'
  | 'garg_renaissance'
  | 'garg_steam'
  | 'garg_fairy'
  | 'garg_carnival'
  | 'garg_moon'
  | 'garg_secret'
  | 'garg_holiday'
  | 'garg_market'
  | 'garg_spring'
  | 'garg_halloween'
  | 'garg_playpark'
  | 'garg_parkour'
  | 'garg_anniversary'
  | 'garg_snowspring'
  | 'garg_pu41'
  | 'garg_pu42'
  | 'garg_galactic'
  | 'garg_abyssal'
  | 'garg_circus'
  | 'garg_desert'
  | 'garg_halloween_fan'
  | 'garg_modern_exp'
  | 'garg_medieval';

export type SubZombieId =
  | 'zombie_wasp'
  | 'mini_symbiont'
  | 'imp_themed'
  | 'zombie_falcon'
  | 'mini_golem'
  | 'zomboss_mecha';

export type WorldExtraZombieId =
  // 1. Antiguo Egipto
  | 'egypt_long_mummy'
  | 'egypt_scarab_priest'
  | 'egypt_sarcophagus_pharaoh'
  // 2. Mares Piratas
  | 'pirate_lookout_swabbie'
  | 'pirate_powder_gunner'
  | 'pirate_corsair_helmsman'
  // 3. Salvaje Oeste
  | 'west_gold_prospector'
  | 'west_lasso_cowboy'
  | 'west_armored_sheriff'
  // 4. Futuro Lejano
  | 'future_scanner_drone_w'
  | 'future_holo_soldier'
  | 'future_mech_exosuit'
  // 5. Edad Oscura
  | 'dark_juggling_jester'
  | 'dark_potion_alchemist'
  | 'dark_axe_executioner'
  // 6. Playa de la Gran Ola
  | 'beach_board_surfer'
  | 'beach_harpoon_diver'
  | 'beach_float_lifeguard'
  // 7. Cuevas Heladas
  | 'frost_mammoth_hunter'
  | 'frost_iceberg_carrier'
  | 'frost_prehistoric_yeti'
  // 8. Ciudad Perdida
  | 'lost_machete_explorer'
  | 'lost_relic_bearer'
  | 'lost_totem_shaman'
  // 9. Vueltacasete de Neón
  | 'neon_retro_skater'
  | 'neon_dj_speaker'
  | 'neon_breakdancer_crew'
  // 10. Pantano del Jurásico
  | 'jurassic_club_caveman'
  | 'jurassic_amber_tamer'
  | 'jurassic_raptor_rider'
  // 11. Tiempos Modernos
  | 'modern_paper_boy'
  | 'modern_briefcase_exec'
  | 'modern_traffic_worker'
  // 12. Mundo Kung-Fu
  | 'kungfu_staff_monk'
  | 'kungfu_leaping_artist'
  | 'kungfu_gong_master'
  // 13. Ciudad del Cielo
  | 'sky_parachute_aviator'
  | 'sky_biplane_pilot'
  | 'sky_airship_gunner'
  // 14. Mundo Submarino
  | 'underwater_bronze_diver'
  | 'underwater_manta_rider'
  | 'underwater_trident_triton'
  // 15. Era Heian
  | 'heian_shadow_ninja'
  | 'heian_taiko_monk'
  | 'heian_armored_samurai'
  // 16. Edad del Renacimiento
  | 'renaissance_marble_sculptor'
  | 'renaissance_ornithopter_inventor'
  | 'renaissance_halberd_guard'
  // 17. Era del Vapor
  | 'steam_coal_machinist'
  | 'steam_blowtorch_welder'
  | 'steam_boiler_automaton'
  // 18. Bosque de Hadas
  | 'fairy_mischief_imp'
  | 'fairy_dark_sprite'
  | 'fairy_thorn_knight'
  // 19. Carnaval Caliginoso
  | 'carnival_torch_juggler'
  | 'carnival_hat_illusionist'
  | 'carnival_strongman'
  // 20. Base Lunar Z
  | 'moon_gravity_astronaut'
  | 'moon_satellite_tech'
  | 'moon_lunar_commander'
  // 21. Reinos Secretos
  | 'secret_crystal_explorer'
  | 'secret_quartz_sentinel'
  | 'secret_arcane_archivist'
  // 22. Mezcla Festiva
  | 'holiday_gift_elf'
  | 'holiday_snowman'
  | 'holiday_festive_sleigh'
  // 23. Mercado Arcoíris Lunar
  | 'market_lantern_bearer'
  | 'market_silk_merchant'
  | 'market_lion_guardian'
  // 24. Festival de Primavera
  | 'spring_ribbon_dancer'
  | 'spring_rocket_pyro'
  | 'spring_imperial_drummer'
  // 25. Halloween Embrujado
  | 'halloween_scarecrow'
  | 'halloween_pumpkin_warlock'
  | 'halloween_headless_rider'
  // 26. Parque de Juegos
  | 'playpark_skateboarder'
  | 'playpark_watergun_kid'
  | 'playpark_giant_mascot'
  // 27. Fiesta Parkour
  | 'parkour_urban_jumper'
  | 'parkour_wall_runner'
  | 'parkour_double_acrobat'
  // 28. Carnaval Aniversario
  | 'anniv_balloon_twister'
  | 'anniv_confetti_thrower'
  | 'anniv_giant_cake'
  // 29. Nieve Busca Primavera
  | 'snowspring_thaw_skater'
  | 'snowspring_winter_gardener'
  | 'snowspring_armored_polar_bear'
  // 30. Universo Paralelo 41
  | 'pu41_inverted_reflection'
  | 'pu41_paradox_walker'
  | 'pu41_dimensional_colossus'
  // 31. Universo Paralelo 42
  | 'pu42_zero_g_drifter'
  | 'pu42_quantum_clone'
  | 'pu42_antimatter_titan'
  // 32. Espacio Galáctico
  | 'galactic_jetpack_trooper'
  | 'galactic_alien_invader'
  | 'galactic_asteroid_mech'
  // 33. Fosa Abisal Subacuática
  | 'abyssal_lantern_fish'
  | 'abyssal_pressure_diver'
  | 'abyssal_coral_leviathan'
  // 34. Mundo del Circo
  | 'circus_horn_clown'
  | 'circus_trapeze_artist'
  | 'circus_beast_tamer'
  // 35. Desierto Salvaje
  | 'desert_storm_nomad'
  | 'desert_armored_scorpion'
  | 'desert_sandstone_colossus'
  // 36. Metrópolis Industrial
  | 'industrial_riveter_worker'
  | 'industrial_whistle_foreman'
  | 'industrial_steam_exo'
  // 37. Moderno Expandido
  | 'modernexp_scooter_courier'
  | 'modernexp_riot_agent'
  | 'modernexp_drone_tech'
  // 38. Reino Medieval
  | 'medieval_royal_crossbow'
  | 'medieval_pavise_squire'
  | 'medieval_black_knight';

export type ZombotId =
  | 'zombot_egypt'
  | 'zombot_pirate'
  | 'zombot_west'
  | 'zombot_future'
  | 'zombot_dark'
  | 'zombot_beach'
  | 'zombot_frost'
  | 'zombot_lost'
  | 'zombot_neon'
  | 'zombot_jurassic'
  | 'zombot_modern'
  | 'zombot_kungfu'
  | 'zombot_sky'
  | 'zombot_underwater'
  | 'zombot_heian'
  | 'zombot_renaissance'
  | 'zombot_steam'
  | 'zombot_fairy'
  | 'zombot_carnival'
  | 'zombot_moon'
  | 'zombot_secret'
  | 'zombot_holiday'
  | 'zombot_market'
  | 'zombot_spring'
  | 'zombot_halloween'
  | 'zombot_playpark'
  | 'zombot_parkour'
  | 'zombot_anniversary'
  | 'zombot_snowspring'
  | 'zombot_pu41'
  | 'zombot_pu42'
  | 'zombot_galactic'
  | 'zombot_abyssal'
  | 'zombot_circus'
  | 'zombot_desert'
  | 'zombot_industrial'
  | 'zombot_modern_exp'
  | 'zombot_medieval';

export type EnemyId = BaseZombieId | GargantuarId | SubZombieId | WorldExtraZombieId | ZombotId;

export type EnemyCategory = 'base' | 'especial' | 'especial_mundo' | 'zombistein' | 'zombot' | 'subunidad';

export interface ZombieDef {
  id: EnemyId;
  name: string;
  category: EnemyCategory;
  worldId?: string;
  hp: number;
  armorHp: number;
  shieldHp?: number;
  armorType?: 'cone' | 'bucket' | 'brick' | 'newspaper' | 'helmet' | 'shield' | 'mirror' | 'hive' | 'plate' | 'sphere' | 'briefcase' | 'crystal';
  speed: number; // px/s
  eatDps: number;
  smashDamage?: number;
  threatCost: number;
  isGargantuar?: boolean;
  isZomboss?: boolean;
  isUniversalEnemy?: boolean;
  isSubEntity?: boolean;
  scale?: number;
  weaponTheme?: string;
  vulnerabilities: string;
  specialSummary: string;
  description: string;
}

export interface WorldDef {
  id: string;
  index: number; // 1..38
  name: string;
  openByDefault: boolean;
  mapX: number; // 0..5400
  mapY: number; // 0..1500
  timeOfDay: TimeOfDay;
  weatherEvent: WeatherEvent;
  boardHazard: BoardHazard;
  startingSun: number;
  palette: [string, string, string];
  arch: string;
  acc: string;
  unlockL1: PlantId;
  unlockL5: PlantId;
  unlockL9: PlantId;
  worldSpecialId: WorldSpecialId;
  worldZombieIds: [WorldExtraZombieId, WorldExtraZombieId, WorldExtraZombieId];
  gargantuarId: GargantuarId;
  zombotId: ZombotId;
}

export interface WaveSpawnEntry {
  time: number;
  enemyId: EnemyId;
  row?: number;
  isFlag?: boolean;
  dropsPlantFood?: boolean;
  ambushMidBoard?: boolean;
  specialEvent?: 'none' | 'sun_storm' | 'ambush' | 'blackout_fog' | 'boss_entrance';
  bossEnemyId?: string;
  eventBannerText?: string;
  eventOnly?: boolean;
}

export type LevelMode =
  | 'standard'
  | 'save_our_seeds'
  | 'ambush'
  | 'last_stand'
  | 'locked_loaded'
  | 'chaos'
  | 'conveyor'
  | 'boss';

export interface LevelConfig {
  worldId: string;
  worldName: string;
  levelNum: number; // 1..10
  levelMode: LevelMode;
  levelTitle: string;
  timeOfDay: TimeOfDay;
  weatherEvent: WeatherEvent;
  boardHazard: BoardHazard;
  startingSun: number;
  flagCount: number;
  rewardPlant?: PlantId;
  waves: WaveSpawnEntry[];
  previewEnemies: EnemyId[];
  protectedSeeds?: Array<{ plantId: PlantId; row: number; col: number }>;
  lockedDeck?: PlantId[];
  conveyorPool?: PlantId[];
  powerTileSymbols?: Array<{ row: number; col: number; symbol: 'alpha' | 'beta' | 'gamma' }>;
  hasZomboss?: boolean;
  isFinalGameBattle?: boolean;
}

export interface PlantInstance {
  uid: number;
  id: PlantId;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  specialTimer: number;
  chargeTimer: number;
  armTimer: number;
  armed: boolean;
  hidden: boolean;
  foldedTimer: number; // mimosa_pudica invulnerable pass-through
  emergeCooldown: number;
  grown: boolean;
  growthTimer: number;
  lastDamagedAt: number;
  attackAnimTimer: number;
  hitFlashTimer: number;
  plantFoodTimer: number;
  laneCycleIndex: number;
  stateAge: number;
  // Special plant states
  charges: number; // capacitor_nopal 0..5, chard_guard 0..3, obsidian_fig 0..6
  shotsEmpowered: number; // voltaic_vine
  orbitExpandedTimer: number; // orbit_thistle
  swallowedCount: number; // pitcher_pit / sinkhole_tule
  digestTimer: number;
  rebirthCount: number; // ash_flower 0..2
  shepherdSheepTimer: number; // wizard_zombie sheep transformation
  octoBindHp: number; // octo_zombie octopus bind
  netBindHp?: number; // net_gladiator 350 HP net
  blindTimer: number; // photographer_zombie blind
  chillTimer: number; // blizzard/garg_frost slow
  stunTimer: number; // tesla/garg_neon/spring stun
  portalColor?: 'blue' | 'orange';
  rolling?: boolean; // rose_of_jericho rolling
  rollX?: number;
  rootedForward?: boolean;
  mirageHp?: number; // welwitschia_mirage spawned shield tracking
  acaciaLostBucket?: number; // hollowthorn_acacia 400HP tracker
  hitCounter?: number; // horsetail_rod 4th hit tracker
  punchHand?: 0 | 1; // celerystalker alternating fist visual
  cobCooldown?: number; // cob_cannon / banana_launcher missile recharge
  squashTimer?: number; // squash jump/slam countdown
  spikerockHits?: number; // spikerock crush survivals remaining
  springBounces?: number; // spring_onion knockback uses
  nectarCooldown?: number; // nectar_cup buff cooldown
  shadowPowered?: boolean; // powered by Moonflower or night
  swallowUsed?: boolean; // shadow_peashooter 1-time ambush swallow
  shadowShieldHp?: number; // moonflower PF 1200 HP shield
  rushing?: boolean; // guacodile charging across row
  rushX?: number;
  rushedHitUids?: number[];
  isProtectedSeed?: boolean; // Save Our Seeds protected ring
  plantFoodShotsLeft?: number; // specter_rose 45 seeds over 2s
  plantFoodShotTimer?: number;
  // #118-#165 special states
  imitaterTargetId?: PlantId;
  imitaterTimer?: number; // 1.5s spin smoke morph
  imitaterTint?: boolean; // white-silver copy marker
  cottonShieldHp?: number;
  maxCottonShieldHp?: number;
  petalsLit?: number; // ember_poppy 0..4
  waveKillsEarned?: number; // night_dahlia cap
  lostDamageBucket?: number; // artichoke_guard 600 HP / prickly_pear_nopal 800 HP
  avocadoStage?: 1 | 2; // sprouting_avocado stage 1 wall -> stage 2 tree
  avocadoSproutTimer?: number; // 6s pit germination
  chomperChewTimer?: number; // chomper 18s chew
  permanentEmpowered?: boolean; // cactus PF permanent empower & peanut helmet
  cloverCritTimer?: number; // lucky_clover PF 6s 100% crit
  eclipsePhase?: 'sun' | 'eclipse'; // eclipse_sunflower alternating cycle
  crystalBiteCount?: number; // crystal_sunflower sun drop every 2 bites (max 3)
  crystalDropTotal?: number;
  ultimateDragonLanes?: [DragonElement, DragonElement, DragonElement]; // 3 distinct random elements for top/mid/bot
}

export type PowerTileSymbol = 'alpha' | 'beta' | 'gamma';

export interface CellHazard {
  kind:
    | 'grave'
    | 'crater'
    | 'ice_trail'
    | 'frost_floor'
    | 'sticky_dew'
    | 'acid_pool'
    | 'ink_cloud'
    | 'tomb_obstacle'
    | 'coral_obstacle'
    | 'crystal_obstacle'
    | 'rift_portal'
    | 'bridge'
    | 'ember_patch'
    | 'coral_spikes'
    | 'sap_puddle'
    | 'phoenix_seed'
    | 'avocado_pit'
    | 'holly_berry_wall'
    | 'bramble_thorns';
  hp: number;
  maxHp: number;
  timer: number;
  sourceUid?: number;
}

export interface CellState {
  inner: PlantInstance | null;
  outer: PlantInstance | null; // pumpkin, symbiotic_orchid, solar_ivy
  waterPlatform?: PlantInstance | null; // healing_lotus platform on water tiles
  hazard: CellHazard | null;
  hasBoostTile: boolean;
  hasMineCart: boolean;
  hasWater: boolean;
  hasPowerTile?: boolean; // tile_turnip linked Power Tile
  powerTileSymbol?: PowerTileSymbol; // Alfa / Beta / Gamma Power Tiles
}

export interface ZombieInstance {
  uid: number;
  id: EnemyId;
  row: number;
  x: number; // px in 0..1280
  yOffset: number;
  hp: number;
  maxHp: number;
  armorHp: number;
  maxArmorHp: number;
  shieldHp: number;
  maxShieldHp: number;
  armorType?: ZombieDef['armorType'];
  baseSpeed: number; // px/s
  eatDps: number;
  smashDamage: number;
  isGargantuar: boolean;
  scale: number;
  // Special states
  enraged: boolean;
  releasedSubUnits: boolean;
  impThrown: boolean;
  hasPole: boolean;
  vaultingTimer: number;
  vaultStartX: number;
  vaultTargetX: number;
  underground: boolean; // surveyor_miner
  submerged: boolean; // abyssal_diver
  paragliding: boolean; // paraglider_zombie
  stealthRevealed: boolean; // chameleon_zombie
  allStarCharged: boolean; // all_star_zombie tackle ready
  boxerHitCount: number; // boxer_zombie every 3rd hit is uppercut
  boxerPunchTimer: number;
  gargSmashTimer: number;
  smashWindupTimer: number; // 1.35s overhead windup before smash
  smashCooldownTimer: number; // 1.4s recovery after smash
  impThrowPauseTimer: number; // brief throw telegraph pause at 50% HP
  airborneTimer?: number; // imp_themed airborne arc
  airborneDuration?: number;
  airborneStartX?: number;
  airborneTargetX?: number;
  abilityTimer: number;
  // Paradox damage tracker
  recentDamage: number;
  recentDamageTimer: number;
  paradoxUsed: boolean;
  // Puppeteer undead extension
  puppeteerGraceTimer: number;
  // Status effects
  poisonStacks: number;
  poisonTimer: number;
  sulfurTimer: number;
  soakedTimer: number;
  slowAmount: number;
  slowTimer: number;
  freezeTimer: number;
  stunTimer: number;
  butterTimer?: number;
  bubbleHp?: number;
  bubbleTimer?: number;
  jumpsLeft?: number;
  ccImmunityTimer: number;
  silencedTimer: number;
  trappedShellHp: number;
  trappedShellMaxHp: number;
  linkedGroupId: number;
  // Visuals
  dropsPlantFood: boolean;
  bitingTargetUid: number | null;
  biteAnimPhase: number;
  hitFlashTimer: number;
  walkPhase: number;
  dyingTimer: number;
  isDead: boolean;
  deathKind?: 'normal' | 'ash' | 'ice';
  shrunk?: boolean; // shrinking_violet: 2x damage taken, 50% attack dmg
  sunInfected?: boolean; // sun_bean: +15 sun per 20 dmg
  sunSuperInfected?: boolean; // sun_bean PF: +225 sun burst on death
  sunDamageAccum?: number;
  burnTimer?: number; // obsidian_fig thermal burn 15 DPS x 3s
  burnDps?: number;
  staffSpinTimer?: number; // shaolin_monk_zombie deflects straight shots
  stolenSunCount?: number; // sun_hunter_zombie speed/dmg stacks
  isIllusion?: boolean; // illusionist_zombie 1 HP clone
  isZomboss?: boolean; // zomboss_mecha boss
  isFrozenIceBlock?: boolean; // glacier_shroom PF ice block
  // #118-#165 statuses
  inkedTimer?: number; // +25% damage taken & -20% slow
  sleepTimer?: number; // snooze_shroom immobile & silent
  confusedTimer?: number; // screaming_mandrake reverse walk
  hypnotized?: boolean; // caulipower / hypno_shroom fights for player
  sapTimer?: number; // sap_peashooter / sap_fling (immune to fire)
  sapStacks?: number; // 1 or 2
  cryoExposureTimer?: number; // winter_snowdrop 4s exposure -> ice block
  tearBlindTimer?: number; // tear_onion 50% miss & +15% dmg taken
  frostHits?: number; // frost_blueberry 3-hit solid freeze
  isRangedBlockedByCamo?: boolean;
  bossPhase?: 1 | 2 | 3;
  revivedOnce?: boolean;
  dodgeTimer?: number;
  flyingHeight?: boolean;
  headlessFrenzy?: boolean;
  pinnedTimer?: number; // mandrake_root immobilized root trap
  acidSlowTimer?: number; // acid_pool / goo_nut / goo_dragon_mouth corrosive slow
  acidCorrodeTimer?: number; // acid_pineapple +30% damage vulnerability from all plants
  mistSlowTimer?: number; // mist_hydrangea 3x3 cooling mist slow
  customWorkshopId?: string;
  customHitboxScale?: number;
  customCoinReward?: number;
  customPoisonDps?: number;
  customPoisonTimer?: number;
  customDeathAnim?: 'normal' | 'confetti' | 'ash' | 'smoke';
  customVoiceSound?: 'normal' | 'deep' | 'high' | 'metallic' | 'chicken' | 'silent';
}

export interface Projectile {
  uid: number;
  kind:
    | 'pea'
    | 'goo'
    | 'star'
    | 'dandelion'
    | 'spore'
    | 'needle'
    | 'ember'
    | 'thorn_homing'
    | 'cucumber_bounce'
    | 'berry_grav'
    | 'pineapple'
    | 'pineapple_frag'
    | 'sonic_ring'
    | 'dart'
    | 'dynamite'
    | 'laser'
    | 'barrel'
    | 'reflected_pea'
    | 'melon'
    | 'winter_melon'
    | 'kernel'
    | 'butter'
    | 'cabbage'
    | 'fire_pea'
    | 'blue_fire_pea'
    | 'lava'
    | 'crystal_shard'
    | 'bamboo_pierce'
    | 'amber_drop'
    | 'plasma'
    | 'venom_thorn'
    | 'wind_gust_shot'
    | 'bolt_spine'
    | 'shadow_petal'
    | 'rune_bolt'
    | 'confetti'
    | 'snowball'
    | 'crossbow_bolt'
    | 'bowling_pin'
    | 'electric_orb'
    | 'boomerang'
    | 'shadow_orb'
    | 'obsidian_shard'
    | 'guac_seed'
    | 'spectral_seed'
    | 'kaboom_berry'
    | 'cactus_spine'
    | 'jester_rocket'
    | 'cyber_laser'
    | 'gladiator_net'
    | 'cloud_spore'
    | 'artichoke_leaf'
    | 'ink_berry'
    | 'popcorn'
    | 'zucchini'
    | 'sap_pea'
    | 'frost_berry'
    | 'poison_dart'
    | 'melon_seed'
    | 'gatling_pea'
    | 'ember_petal'
    | 'belladonna_berry'
    | 'prickly_tuna'
    | 'pitaya_orb'
    | 'giant_coconut'
    | 'pomegranate'
    | 'ruby_seed'
    | 'roto_shot'
    | 'stinger_bolt'
    | 'akee_seed'
    | 'snow_pea'
    | 'cactus_needle'
    | 'holly_berry'
    | 'sap_cone'
    | 'pokra_stinger'
    | 'chili_flame'
    | 'agave_boomerang'
    | 'thistle_down'
    | 'bramble_seed'
    | 'splinter_bamboo'
    | 'iron_thistle'
    | 'acid_glob'
    | 'cilantro_leaf'
    | 'acid_slice'
    | 'orchid_spore'
    | 'electric_thorn'
    | 'lavender_burst';
  fromZombie?: boolean;
  row: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  piercing: boolean;
  pierceLeft: number;
  appliesPoison: boolean;
  appliesSulfur?: boolean;
  appliesSoaked?: boolean;
  appliesSlow?: number;
  appliesFreeze?: number;
  appliesStun?: number;
  appliesButter?: number;
  appliesSilence?: number;
  appliesBurn?: boolean;
  isFire?: boolean;
  isIce?: boolean;
  isElectric?: boolean;
  isArmorBonus?: boolean; // horsetail_rod 3.5x vs armor/mirror
  isLobbed?: boolean; // ignores frontal shields
  isCrystalPiercing?: boolean;
  chainElectric?: boolean;
  leavesEmbers?: boolean;
  aoeRadius: number;
  splashDamage?: number;
  pushbackPx?: number;
  bouncesLeft?: number;
  borderBouncesLeft?: number; // dragon_pitaya top/bottom border bounce
  gravityWell?: boolean;
  fragment?: boolean;
  maxX?: number; // short-range cap in px
  targetUid?: number;
  targetX?: number;
  targetY?: number;
  targetRow?: number; // specter_rose curved row homing
  homingMode?: 'random_zombie' | 'highest_hp' | 'frozen_or_hp';
  hitUids: number[];
  voltaicBoosted?: boolean;
  torchBoosted?: number; // 0 none, 1 fire, 2 blue fire
  prismBoosted?: boolean;
  portalUsed?: boolean;
  boomerangOriginX?: number;
  boomerangReturning?: boolean;
  sparkTimer?: number;
  critSpectral?: boolean;
  // #118-#165 projectile behaviors
  appliesInk?: number;
  appliesSap?: number;
  appliesFrostHit?: boolean;
  isBelladonna?: boolean;
  isZucchiniBonus?: boolean; // 2x vs armor/helmets/barrels
  isAntiAirBonus?: boolean; // +50% vs flying + pops balloons
  isCoconut?: boolean; // 1.5x1.5 explosion on heavy/shielded
  isPomegranate?: boolean; // bursts 5 ruby_seed on impact
  isAkee?: boolean; // bounces backward in lane up to 3 targets
  isSapCone?: boolean; // spawns sap_puddle at targetX
  killsAwardBonus?: boolean; // lucky_clover +10% coins/sun
  leavesBramble?: boolean; // bramble_peashooter spawns 3s bramble_thorns
  spawnsAcidPool?: boolean; // acid_pitcher_plant spawns 8s acid_pool + strips shield
  bounceChainDiagonal?: boolean; // agave_boomerang chains between nearby zombies
  bounceCount?: number;
  iceBonus?: number; // twin_chili_shooter +50% vs ice enemies
  armorBonusMult?: number; // iron_thistle +60% vs armor/helmets
  appliesCustomPoisonDps?: number;
  appliesCustomPoisonSec?: number;
  ignoreArmor?: boolean;
  ignoreShield?: boolean;
  corrodesArmor?: boolean;
  splitElectricOnHit?: boolean;
  customColor?: string;
  customScale?: number;
  customTrail?: 'none' | 'fire' | 'ice' | 'stars' | 'poison' | 'electric';
  customSpinSpeed?: number;
  spinAngle?: number;
  customSpriteRef?: string;
  customHitbox?: {
    shape: 'rect' | 'circle';
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    radius: number;
  };
}

export interface SunOrb {
  uid: number;
  x: number;
  y: number;
  targetY: number;
  amount: number;
  lifetime: number;
  maxLifetime: number;
  fromSky: boolean;
  collected: boolean;
  collectProgress: number;
}

export interface CoinOrb {
  uid: number;
  x: number;
  y: number;
  vy: number;
  targetY: number;
  amount: number; // 10 silver or 25 gold
  kind: 'silver' | 'gold';
  lifetime: number;
  maxLifetime: number;
  collected: boolean;
  collectProgress: number;
}

export interface TangerineSeed {
  uid: number;
  row: number;
  col: number;
  startX: number;
  startY: number;
  flightTimer: number;
  germinateTimer: number;
}

export interface TangerineShell {
  uid: number;
  row: number;
  x: number;
  vx: number;
}

export interface InfinutProjector {
  uid: number;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  rebuildTimer: number;
  hitFlashTimer: number;
}

export interface InfinutShield {
  uid: number;
  col: number;
  hp: number;
  maxHp: number;
  remainingTime: number;
  hitFlashTimer: number;
}

export interface Lawnmower {
  row: number;
  x: number;
  state: 'idle' | 'active' | 'used';
  armed: boolean;
  active: boolean;
  used: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface LightningArc {
  points: Array<{ x: number; y: number }>;
  color?: string;
  life: number;
  maxLife: number;
}

export interface FumeCloud {
  kind:
    | 'fume'
    | 'thyme'
    | 'explosion'
    | 'fire'
    | 'ink'
    | 'spore_toxic'
    | 'solar_beam'
    | 'grav_well'
    | 'laser_beam'
    | 'dark_beam'
    | 'shadow_bomb'
    | 'violet_shrink'
    | 'steam'
    | 'spectral_fire'
    | 'lavender_mist'
    | 'dragon_wind';
  x: number;
  y: number;
  radius: number;
  width?: number;
  height?: number;
  life: number;
  maxLife: number;
  damagePerSec?: number;
}

export interface LianaAnt {
  uid: number;
  row: number;
  x: number;
  distanceLeft: number;
  damageLeft: number;
}

export interface PortalPair {
  blue?: { row: number; col: number };
  orange?: { row: number; col: number };
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SeedSlotState {
  plantId: PlantId;
  cooldownRemaining: number;
  cooldownTotal: number;
}

export type GamePhase = 'playing' | 'paused' | 'victory' | 'gameover';

export interface BrokenArmorPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  kind: NonNullable<ZombieDef['armorType']> | 'generic';
  life: number;
}

export interface MuzzleFlash {
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
  radius: number;
}

export interface GameSimulationState {
  mode: 'campaign' | 'sandbox';
  isTutorial?: boolean;
  worldId: string;
  levelNum: number;
  timeOfDay: TimeOfDay;
  weatherEvent: WeatherEvent;
  boardHazard: BoardHazard;
  activeWeather: WeatherEvent | null;
  weatherTimer: number;
  activeWeatherDuration: number;
  phase: GamePhase;
  battleTime: number;
  graceTimer: number;
  skySunTimer: number;
  waveIndex: number;
  flagBannerTimer: number;
  flagBannerText: string;
  sun: number;
  infiniteSun: boolean;
  plantFood: number;
  simulationSpeed: number; // 0 | 0.5 | 1 | 2
  score: number;
  coinsEarned: number;
  tileTurnipsUsed: number;
  goldenShovel: boolean;
  zombiesKilled: number;
  plantsLost: number;
  grid: CellState[][];
  zombies: ZombieInstance[];
  projectiles: Projectile[];
  suns: SunOrb[];
  coins: CoinOrb[];
  particles: Particle[];
  brokenArmors: BrokenArmorPiece[];
  muzzleFlashes: MuzzleFlash[];
  tangerineSeeds: TangerineSeed[];
  tangerineShells: TangerineShell[];
  infinutProjectors: InfinutProjector[];
  infinutShields: InfinutShield[];
  lightningArcs: LightningArc[];
  fumeClouds: FumeCloud[];
  guardianWasps: ZombieInstance[]; // tracked inside zombies as well, kept for clean clear
  lianaAnts: LianaAnt[];
  rushingGuacs: Array<{ uid: number; row: number; x: number; hitUids: number[] }>;
  portals: PortalPair;
  spawnQueue: WaveSpawnEntry[];
  totalSpawns: number;
  firstZombieSpawned?: boolean;
  firstZombieUid?: number | null;
  firstZombieDefeated?: boolean;
  lawnmowers: Lawnmower[];
  seedSlots: SeedSlotState[];
  floatingTexts: FloatingText[];
  globalHasteTimer: number; // resonator_bamboo PF
  globalLightTimer: number; // luminous_mycelium PF
  nextUid: number;
  lastSpawnRow: number;
  lastBoxerSpawnTime: number;
  lastGargSpawnTime: number;
  laneLastSpawnTime: number[];
  laneLastEliteTime: number[];
  cameraShakeTimer: number;
  cameraShakeIntensity: number;
  bossCoinsDropped?: boolean;
  // Rebirth queue for ash_flower
  pendingRebirths: Array<{ row: number; col: number; timer: number; count: number }>;
  // Mirage respawns for welwitschia_mirage
  mirageWalls: Array<{ uid: number; plantUid: number; row: number; col: number; hp: number; maxHp: number; respawnTimer: number }>;
  // 380-level modes & special board elements
  levelMode: LevelMode;
  planningPhase?: boolean; // Level 6 Last Stand preparation before battle
  isConveyor?: boolean; // Level 9 Conveyor Belt
  conveyorQueue?: PlantId[];
  conveyorTimer?: number;
  conveyorPool?: PlantId[];
  protectedPlantUids?: number[]; // Level 4 Save Our Seeds
  selectedCartCell?: { row: number; col: number } | null;
  hasZomboss?: boolean;
  isFinalGameBattle?: boolean;
  imitaterTargetId?: PlantId;
  pendingMetalSwap?: { row: number; col: number; costPaid: number; slotIndex: number } | null;
  // Workshop level overrides
  activeRows?: number;
  laneTerrains?: Array<'grass' | 'water' | 'roof' | 'sand'>;
  workshopLevelId?: string;
  workshopLevelName?: string;
  firstZombieRuleDisabled?: boolean;
  zombieSpeedMult?: number;
  maxPlantsLost?: number | null;
  surviveSeconds?: number | null;
  workshopWeatherKind?: 'none' | 'fog' | 'sandstorm';
  workshopSkyColor?: string;
  workshopGrassTint?: string;
  skySunRateMode?: 'normal' | 'fast' | 'slow' | 'none';
  workshopTimeOfDay?: 'day' | 'sunset' | 'night' | 'storm';
  workshopWeatherParticle?: 'sunny' | 'rain' | 'snow' | 'sandstorm' | 'ash' | 'fog';
  workshopFogDensity?: number;
  workshopTileStyle?: 'default' | 'checker' | 'ice' | 'lava' | 'neon';
  workshopMusicWorldId?: string;
  workshopSeedRechargeMult?: number;
  workshopMaxPlantsOnBoard?: number | null;
  workshopZombieHpMult?: number;
  blackoutFogTimer?: number;
  loseReason?: string;
}

export interface SaveData {
  version: string;
  unlockedPlants: PlantId[];
  purchasedShopItems: ShopItemId[];
  coins: number;
  dailyStreak: number;
  lastClaimDate: string;
  unlockedSlots: number;
  unlockedWorlds: string[];
  completedWorlds: string[];
  universalKeys: number;
  keysClaimedByWorld: Record<string, boolean>;
  worldProgress: Record<string, number>; // 0..10
  savedDecks: PlantId[][]; // 3 Saved Decks
  finalTrophyEarned?: boolean;
  sandboxUnlockAll: boolean;
  muted: boolean;
  tutorialCompleted?: boolean;
  tutorialRewardClaimed?: boolean;
}
