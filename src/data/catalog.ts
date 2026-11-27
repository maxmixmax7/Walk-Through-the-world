import {
  CarModelId,
  CarSpec,
  CarUpgrades,
  CharacterConfig,
  MusicStationId,
  PhoneMessage,
  PlayerSaveData,
  QuestDefinition,
  WeatherType,
  WorldInteractable,
} from '../types/game';

export const CAR_CATALOG: Record<CarModelId, CarSpec> = {
  bmw_m5_cs: {
    id: 'bmw_m5_cs',
    name: 'BMW M5 CS',
    brand: 'BMW M',
    category: 'Super Sedan',
    description:
      '4.4L TwinPower Turbo V8 flagship. Balanced AWD traction with rear-biased M Drift mode, carbon hood dome, and razor-sharp chassis response.',
    price: 95000,
    baseHorsepower: 627,
    topSpeedKmh: 305,
    acceleration: 8.8,
    handling: 8.6,
    driftRating: 9.2,
    massKg: 1825,
    length: 4.98,
    width: 1.94,
    height: 1.44,
    defaultColor: '#2d3748',
  },
  nissan_gtr_nismo: {
    id: 'nissan_gtr_nismo',
    name: 'Nissan GT-R Nismo',
    brand: 'Nissan',
    category: 'Street Coupe',
    description:
      'Twin-turbocharged VR38DETT icon tuned for midnight highway sprints and sustained high-angle corners.',
    price: 145000,
    baseHorsepower: 600,
    topSpeedKmh: 315,
    acceleration: 9.2,
    handling: 8.8,
    driftRating: 9.0,
    massKg: 1720,
    length: 4.71,
    width: 1.9,
    height: 1.37,
    defaultColor: '#e2e8f0',
  },
  mercedes_g63: {
    id: 'mercedes_g63',
    name: 'Mercedes-AMG G63',
    brand: 'AMG',
    category: 'Luxury SUV',
    description:
      'Commanding urban presence with a thunderous 4.0L V8 biturbo, high ride height, and heavy momentum slides.',
    price: 160000,
    baseHorsepower: 577,
    topSpeedKmh: 255,
    acceleration: 7.7,
    handling: 7.2,
    driftRating: 7.5,
    massKg: 2485,
    length: 4.87,
    width: 1.98,
    height: 1.92,
    defaultColor: '#111827',
  },
  porsche_gt3_rs: {
    id: 'porsche_gt3_rs',
    name: 'Porsche 911 GT3 RS',
    brand: 'Porsche',
    category: 'Track Coupe',
    description:
      'Naturally aspirated 9,000 RPM flat-six precision instrument with active swan-neck aero and instantaneous turn-in.',
    price: 185000,
    baseHorsepower: 518,
    topSpeedKmh: 298,
    acceleration: 9.0,
    handling: 9.7,
    driftRating: 8.7,
    massKg: 1450,
    length: 4.57,
    width: 1.9,
    height: 1.32,
    defaultColor: '#0284c7',
  },
  lambo_huracan_sto: {
    id: 'lambo_huracan_sto',
    name: 'Lamborghini Huracán STO',
    brand: 'Lamborghini',
    category: 'V10 Supercar',
    description:
      'Track-homologated 5.2L V10 wedge supercar delivering explosive top-end acceleration and brutal downforce.',
    price: 265000,
    baseHorsepower: 631,
    topSpeedKmh: 332,
    acceleration: 9.7,
    handling: 9.5,
    driftRating: 8.5,
    massKg: 1339,
    length: 4.54,
    width: 1.95,
    height: 1.22,
    defaultColor: '#ea580c',
  },
};

export const PAINT_SWATCHES = [
  { name: 'Frozen Grey', hex: '#374151' },
  { name: 'Marina Bay Blue', hex: '#1d4ed8' },
  { name: 'Isle of Man Green', hex: '#065f46' },
  { name: 'Toronto Red', hex: '#b91c1c' },
  { name: 'Obsidian Black', hex: '#111827' },
  { name: 'Alpine White', hex: '#e5e7eb' },
  { name: 'Amber Gold', hex: '#d97706' },
  { name: 'Arancio Orange', hex: '#ea580c' },
  { name: 'Shark Cyan', hex: '#0284c7' },
  { name: 'Midnight Violet', hex: '#5b21b6' },
];

export const RIM_COLORS = [
  { name: 'Forged Gold', hex: '#c89b3c' },
  { name: 'Satin Black', hex: '#18181b' },
  { name: 'Gunmetal', hex: '#52525b' },
  { name: 'Brushed Silver', hex: '#d4d4d8' },
  { name: 'Bronze', hex: '#92400e' },
];

export const UNDERGLOW_COLORS: Array<{ name: string; hex: string | null }> = [
  { name: 'Off', hex: null },
  { name: 'Ice Blue', hex: '#38bdf8' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Crimson', hex: '#ef4444' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Violet', hex: '#a855f7' },
];

export const UPGRADE_COSTS = {
  engine: [0, 6500, 14000, 26000],
  turbo: [0, 8500, 19000],
  suspension: [0, 4500, 11000],
  tires: [0, 3500, 8000],
  brakes: [0, 3200, 7500],
  exhaust: [0, 3800, 8200],
  aeroKit: 9500,
  paint: 1200,
  rims: 2400,
  underglow: 1800,
};

export const EXHAUST_FLAME_SWATCHES = [
  { id: 'amber' as const, name: 'Amber Fire', hex: '#f97316' },
  { id: 'blue' as const, name: 'Blue Titanium', hex: '#38bdf8' },
  { id: 'violet' as const, name: 'Violet Race', hex: '#c084fc' },
];

export const TIRE_SMOKE_SWATCHES = [
  { id: 'white' as const, name: 'Pure White', hex: '#e5e7eb' },
  { id: 'blue' as const, name: 'Cobalt Blue', hex: '#60a5fa' },
  { id: 'crimson' as const, name: 'Crimson Red', hex: '#f87171' },
  { id: 'emerald' as const, name: 'Nitro Green', hex: '#34d399' },
];

export const MUSIC_STATIONS: Record<MusicStationId, { label: string; genre: string; bpm: number }> = {
  bass_phonk: { label: '808 Phonk FM', genre: 'Bass Boosted Trap', bpm: 138 },
  synthwave: { label: 'Neon Horizon', genre: 'Midnight Synthwave', bpm: 124 },
  lofi_rain: { label: 'Velvet Rain', genre: 'Lo-Fi Chill', bpm: 88 },
  euro_track: { label: 'Apex Autobahn', genre: 'Euro Techno', bpm: 136 },
};

export const WEATHER_PRESETS: Record<
  WeatherType,
  {
    label: string;
    skyColor: number;
    fogColor: number;
    fogDensity: number;
    rainIntensity: number;
    roadWetness: number;
    sunIntensity: number;
    sunColor: number;
    ambientIntensity: number;
    hemiSkyColor: number;
    hemiGroundColor: number;
    isDaylight: boolean;
    nightLightsFactor: number;
  }
> = {
  sunny_morning: {
    label: 'Sunny Morning',
    skyColor: 0x7dd3fc,
    fogColor: 0xa5d8f3,
    fogDensity: 0.0014,
    rainIntensity: 0,
    roadWetness: 0.05,
    sunIntensity: 2.35,
    sunColor: 0xfff5d6,
    ambientIntensity: 1.15,
    hemiSkyColor: 0xbae6fd,
    hemiGroundColor: 0x475569,
    isDaylight: true,
    nightLightsFactor: 0.12,
  },
  golden_afternoon: {
    label: 'Golden Afternoon',
    skyColor: 0xf59e0b,
    fogColor: 0xd99b66,
    fogDensity: 0.0022,
    rainIntensity: 0,
    roadWetness: 0.08,
    sunIntensity: 2.1,
    sunColor: 0xffcf8b,
    ambientIntensity: 0.95,
    hemiSkyColor: 0xfde68a,
    hemiGroundColor: 0x334155,
    isDaylight: true,
    nightLightsFactor: 0.35,
  },
  overcast_breeze: {
    label: 'Cloudy Day',
    skyColor: 0x64748b,
    fogColor: 0x7a8a9e,
    fogDensity: 0.0038,
    rainIntensity: 0,
    roadWetness: 0.25,
    sunIntensity: 1.25,
    sunColor: 0xe2e8f0,
    ambientIntensity: 0.98,
    hemiSkyColor: 0xcbd5e1,
    hemiGroundColor: 0x334155,
    isDaylight: true,
    nightLightsFactor: 0.4,
  },
  clear_dusk: {
    label: 'Neon Dusk',
    skyColor: 0x1e293b,
    fogColor: 0x263147,
    fogDensity: 0.0034,
    rainIntensity: 0,
    roadWetness: 0.18,
    sunIntensity: 1.35,
    sunColor: 0xfdba74,
    ambientIntensity: 0.72,
    hemiSkyColor: 0x818cf8,
    hemiGroundColor: 0x1e293b,
    isDaylight: false,
    nightLightsFactor: 0.85,
  },
  heavy_fog: {
    label: 'Dense Harbor Fog',
    skyColor: 0x3b4856,
    fogColor: 0x475569,
    fogDensity: 0.0115,
    rainIntensity: 0.08,
    roadWetness: 0.45,
    sunIntensity: 0.85,
    sunColor: 0xcbd5e1,
    ambientIntensity: 0.75,
    hemiSkyColor: 0x94a3b8,
    hemiGroundColor: 0x1e293b,
    isDaylight: true,
    nightLightsFactor: 0.75,
  },
  rainstorm: {
    label: 'Evening Rainstorm',
    skyColor: 0x111824,
    fogColor: 0x162030,
    fogDensity: 0.0068,
    rainIntensity: 0.75,
    roadWetness: 0.92,
    sunIntensity: 0.65,
    sunColor: 0x93c5fd,
    ambientIntensity: 0.64,
    hemiSkyColor: 0x60a5fa,
    hemiGroundColor: 0x0f172a,
    isDaylight: false,
    nightLightsFactor: 1.0,
  },
  midnight_downpour: {
    label: 'Midnight Thunder',
    skyColor: 0x090d16,
    fogColor: 0x0d1320,
    fogDensity: 0.0082,
    rainIntensity: 1.0,
    roadWetness: 1.0,
    sunIntensity: 0.42,
    sunColor: 0x60a5fa,
    ambientIntensity: 0.52,
    hemiSkyColor: 0x3b82f6,
    hemiGroundColor: 0x090d16,
    isDaylight: false,
    nightLightsFactor: 1.0,
  },
};

export const QUEST_CATALOG: QuestDefinition[] = [
  {
    id: 'vault_heist_escape',
    title: 'Veridia Vault Heist & 3-Star Getaway',
    subtitle: 'Heist & Police Escape · High Risk',
    type: 'heist_escape',
    reward: 28000,
    description:
      'Grab the encrypted Bank Vault stash in Financial Plaza, trigger a 3-Star Police Chase, and escape to Oakwood Safehouse!',
    timeLimitSec: 120,
    checkpoints: [
      { x: 52, z: -64, label: 'Downtown Bank Vault Drop' },
      { x: -210, z: 195, label: 'Oakwood Safehouse Escape' },
    ],
  },
  {
    id: 'syndicate_bounty_hunt',
    title: 'Syndicate Enforcer Takedown',
    subtitle: 'Combat Bounty · Weapons / Ramming',
    type: 'bounty_hunt',
    reward: 22000,
    description:
      'Track down and knock out 3 armed Syndicate Enforcers across Veridia using your Pistol [2], SMG [3], or high-speed car impact!',
    timeLimitSec: 150,
    targetCount: 3,
    checkpoints: [{ x: 0, z: -48, label: 'Nearest Armed Enforcer' }],
  },
  {
    id: 'carjack_chop_run',
    title: 'Hot Ride Snatch & Port Delivery',
    subtitle: 'Carjack & Delivery · Street',
    type: 'carjack_delivery',
    reward: 19500,
    description:
      'Snatch [F] any NPC Traffic Car or Police Cruiser on the street, fight off or outrun the angry driver, and deliver it to Kurogane Docks!',
    timeLimitSec: 115,
    checkpoints: [{ x: -280, z: -140, label: 'Kurogane Chop Shop Dock' }],
  },
  {
    id: 'aeromed_sky_airlift',
    title: 'AeroMed Rooftop VIP Airlift',
    subtitle: 'Helicopter Flight · Skyscrapers',
    type: 'heli_airlift',
    reward: 25000,
    description:
      'Board the AeroMed Helicopter [F], fly up to the 48m Skyview Tower roof to pick up the VIP, and land on St. Jude Hospital Helipad!',
    timeLimitSec: 135,
    checkpoints: [
      { x: 70, z: -42, y: 48.2, label: 'Skyview 48m Rooftop Pickup' },
      { x: 210, z: 218, y: 22.6, label: 'St. Jude Hospital Helipad' },
    ],
  },
  {
    id: 'stunt_mega_air',
    title: 'Veridia Stunt Ramp Mega-Air',
    subtitle: 'Airborne Stunts · Driving / Bike',
    type: 'stunt_jump',
    reward: 16500,
    description:
      'Hit Veridia yellow Stunt Ramps at full throttle and Nitro [Shift] to pull off 3 massive airborne jumps!',
    requiresCar: true,
    timeLimitSec: 105,
    targetCount: 3,
    checkpoints: [
      { x: 0, z: 70, label: 'Central Ave Stunt Ramp' },
      { x: 280, z: -250, label: 'Bayfront Harbor Ramp' },
      { x: -280, z: 0, label: 'West Ring Ramp' },
    ],
  },
  {
    id: 'roadside_mechanic_rush',
    title: 'Emergency Roadside Rescue Rush',
    subtitle: 'Mechanic Service · Fix Cars',
    type: 'mechanic_rush',
    reward: 15000,
    description:
      'Race to 2 broken-down motorists, exit [F] & repair their open front hoods [E] so they can drive away safely!',
    timeLimitSec: 140,
    targetCount: 2,
    checkpoints: [{ x: 8.5, z: -85, label: 'Nearest Broken Car' }],
  },
  {
    id: 'midtown_sprint',
    title: 'Veridia City Grand Circuit',
    subtitle: 'Checkpoints · Driving',
    type: 'checkpoint_race',
    reward: 11500,
    description:
      'Race across Veridia Central, past St. Jude Hospital, through Oakwood Heights, and back to Downtown.',
    requiresCar: true,
    timeLimitSec: 95,
    checkpoints: [
      { x: 0, z: -140, label: 'Midtown North' },
      { x: 140, z: -140, label: 'Apex Dealership Row' },
      { x: 140, z: 140, label: 'St. Jude Hospital Ave' },
      { x: -140, z: 140, label: 'Oakwood Suburb Gate' },
      { x: 0, z: 0, label: 'Veridia Central Finish' },
    ],
  },
  {
    id: 'harbor_drift_king',
    title: 'Bayfront Drift Arena',
    subtitle: 'Drift Score · Driving',
    type: 'drift_zone',
    reward: 14000,
    description:
      'Drive to the Bayfront Drift Pad and chain 5,000 drift points using Spacebar slides and counter-steer.',
    requiresCar: true,
    timeLimitSec: 95,
    targetScore: 5000,
    checkpoints: [{ x: 280, z: -280, label: 'Bayfront Drift Pad' }],
  },
  {
    id: 'highway_radar_trap',
    title: 'Outer Ring Speed Trap 220',
    subtitle: 'Top Speed · Driving',
    type: 'speed_trap',
    reward: 12500,
    description:
      'Stretch your gearbox down the long East Ring Expressway and blast past the Radar Gate at 220+ km/h.',
    requiresCar: true,
    timeLimitSec: 70,
    targetSpeedKmh: 220,
    checkpoints: [{ x: 280, z: 0, label: 'East Highway Radar' }],
  },
  {
    id: 'urban_briefcase_run',
    title: 'Downtown Cash Drop Run',
    subtitle: 'On-Foot Scavenger · Walking',
    type: 'scavenger',
    reward: 8500,
    description:
      'Step onto the sidewalks around Central Plaza to collect 3 encrypted courier briefcases.',
    requiresFoot: true,
    timeLimitSec: 95,
    checkpoints: [
      { x: 70, z: -70, label: 'North Skybridge' },
      { x: 70, z: 70, label: 'Espresso Plaza' },
      { x: -70, z: 70, label: 'Monument South' },
    ],
  },
];

export interface FoodMenuItem {
  id: string;
  name: string;
  category: 'food' | 'drink' | 'combo';
  price: number;
  hungerRestore: number;
  thirstRestore: number;
  healthRestore: number;
  staminaRestore: number;
  description: string;
}

export const FOOD_MENU_ITEMS: FoodMenuItem[] = [
  {
    id: 'water_bottle',
    name: 'Chilled Mineral Water',
    category: 'drink',
    price: 6,
    hungerRestore: 0,
    thirstRestore: 42,
    healthRestore: 5,
    staminaRestore: 15,
    description: 'Pure spring hydration on the move.',
  },
  {
    id: 'espresso_cup',
    name: 'Double Shot Iced Espresso',
    category: 'drink',
    price: 10,
    hungerRestore: 4,
    thirstRestore: 34,
    healthRestore: 6,
    staminaRestore: 55,
    description: 'Sharp caffeine kick + instant sprint recovery.',
  },
  {
    id: 'taco_box',
    name: 'Street Taco Trio',
    category: 'food',
    price: 16,
    hungerRestore: 45,
    thirstRestore: 0,
    healthRestore: 12,
    staminaRestore: 15,
    description: 'Warm grilled street tacos with salsa verde.',
  },
  {
    id: 'smash_burger',
    name: 'Veridia Double Smash Burger',
    category: 'food',
    price: 22,
    hungerRestore: 62,
    thirstRestore: 0,
    healthRestore: 18,
    staminaRestore: 20,
    description: 'Double aged cheddar smash burger & crispy fries.',
  },
  {
    id: 'steak_combo',
    name: 'Bistro Steak & Craft Soda Combo',
    category: 'combo',
    price: 42,
    hungerRestore: 100,
    thirstRestore: 55,
    healthRestore: 38,
    staminaRestore: 45,
    description: 'Full sit-down meal — completely satisfies hunger & boosts HP.',
  },
];

export const INITIAL_PHONE_MESSAGES: PhoneMessage[] = [
  {
    id: 'msg-welcome-maya',
    sender: 'Maya Lin',
    role: 'Co-Driver',
    text: 'Engine is warmed up in Veridia Plaza! Open the World Map [U] or Missions if you want to pull off a Vault Heist or Bounty Hunt.',
    timeLabel: '08:45 AM',
    unread: true,
  },
  {
    id: 'msg-garage',
    sender: 'Kai Takahashi',
    role: 'M-Sport Garage',
    text: 'Brought in new flame exhausts, colored tire smoke & widebody kits. Pull up or tap Mod Car anytime!',
    timeLabel: '08:30 AM',
    unread: true,
  },
];

export const WORLD_INTERACTABLES: WorldInteractable[] = [
  {
    id: 'main_garage',
    kind: 'garage',
    label: 'M-Sport Custom Garage',
    sublabel: 'Enter Garage / Upgrade Engine, Drift & Paint',
    x: -140,
    z: 45,
    radius: 10,
    interiorId: 'garage',
  },
  {
    id: 'auto_dealership',
    kind: 'dealership',
    label: 'Apex Exotic Dealership',
    sublabel: 'Enter Showroom / Buy & Sell Cars',
    x: 140,
    z: -45,
    radius: 10,
    interiorId: 'dealership',
  },
  {
    id: 'st_jude_hospital',
    kind: 'hospital',
    label: 'St. Jude Metro Hospital',
    sublabel: 'Enter Hospital Interior / Heal & Clear Heat',
    x: 140,
    z: 195,
    radius: 9,
    interiorId: 'hospital',
  },
  {
    id: 'oakwood_house',
    kind: 'house',
    label: 'Oakwood Residence (Your House)',
    sublabel: 'Enter Safehouse Interior / Rest & Wardrobes',
    x: -210,
    z: 195,
    radius: 8,
    interiorId: 'house',
  },
  {
    id: 'police_hq',
    kind: 'police_hq',
    label: 'Veridia Police Precinct HQ',
    sublabel: 'Pay Fine / Clear Wanted Stars ($500)',
    x: -45,
    z: -140,
    radius: 8,
  },
  // 3 Usable Fuel Stations across the Metro
  {
    id: 'gas_station_east',
    kind: 'gas_station',
    label: 'Apex Fuel & Nitro Station',
    sublabel: 'Pump Gas, Buy Fuel Jerry Can & Refill Nitro',
    x: 210,
    z: -154,
    radius: 11,
  },
  {
    id: 'gas_station_west',
    kind: 'gas_station',
    label: 'Westside Petro & Mart',
    sublabel: 'Pump Gas, Buy Jerry Can & Refill Nitro',
    x: -210,
    z: -70,
    radius: 11,
  },
  {
    id: 'gas_station_south',
    kind: 'gas_station',
    label: 'Harbor Shell Pitstop',
    sublabel: 'Pump Gas, Buy Jerry Can & Refill Nitro',
    x: 70,
    z: 210,
    radius: 11,
  },
  // 3 Restaurants & Diners
  {
    id: 'restaurant_bistro',
    kind: 'restaurant',
    label: 'Veridia Flame Bistro',
    sublabel: 'Order Meals, Coffee & Drinks (Restore Hunger & Thirst)',
    x: 30,
    z: 22,
    radius: 7.5,
  },
  {
    id: 'restaurant_diner',
    kind: 'restaurant',
    label: 'Oakwood Family Diner',
    sublabel: 'Burgers, Tacos & Cold Drinks',
    x: -162,
    z: 225,
    radius: 7.5,
  },
  {
    id: 'restaurant_bayfront',
    kind: 'restaurant',
    label: 'Bayfront Harbor Grill',
    sublabel: 'Steak Combos, Espresso & Hydration',
    x: 298,
    z: -304,
    radius: 7.5,
  },
  // Free Outdoor Water Coolers & Drinking Fountains
  {
    id: 'cooler_park',
    kind: 'water_cooler',
    label: 'Central Park Water Cooler',
    sublabel: 'Drink Free Cold Spring Water (+45% Thirst)',
    x: -56,
    z: -56,
    radius: 4.5,
  },
  {
    id: 'cooler_hospital',
    kind: 'water_cooler',
    label: 'St. Jude ER Water Cooler',
    sublabel: 'Drink Free Chilled Water (+45% Thirst)',
    x: 130,
    z: 184,
    radius: 4.5,
  },
  {
    id: 'cooler_petro_east',
    kind: 'water_cooler',
    label: 'Apex Station Water Dispenser',
    sublabel: 'Drink Free Filtered Water (+45% Thirst)',
    x: 202,
    z: -152,
    radius: 4.5,
  },
  {
    id: 'cooler_petro_west',
    kind: 'water_cooler',
    label: 'Westside Water Dispenser',
    sublabel: 'Drink Free Filtered Water (+45% Thirst)',
    x: -198,
    z: -82,
    radius: 4.5,
  },
  // Climbable Rooftop Access & Return Hatches (Walk on Roofs & Peek Over Ledges!)
  {
    id: 'roof_up_skyview',
    kind: 'rooftop_access',
    label: 'Skyview Tower Roof Elevator',
    sublabel: 'Go Up to 48m Rooftop Deck (Peek Over Veridia City!)',
    x: 42,
    z: -24,
    y: 0.14,
    radius: 5.5,
    targetX: 70,
    targetZ: -42,
    targetY: 48.2,
  },
  {
    id: 'roof_down_skyview',
    kind: 'rooftop_access',
    label: 'Skyview Roof Return Elevator',
    sublabel: 'Take Elevator Back Down to Street Level',
    x: 70,
    z: -42,
    y: 48.2,
    radius: 5.5,
    targetX: 42,
    targetZ: -24,
    targetY: 0.14,
  },
  {
    id: 'roof_up_hospital',
    kind: 'rooftop_access',
    label: 'St. Jude Roof Helipad Lift',
    sublabel: 'Go Up to Hospital Roof & Helipad (22m High)',
    x: 175,
    z: 218,
    y: 0.14,
    radius: 5.5,
    targetX: 210,
    targetZ: 218,
    targetY: 22.6,
  },
  {
    id: 'roof_down_hospital',
    kind: 'rooftop_access',
    label: 'Hospital Roof Return Stairs',
    sublabel: 'Return Down to St. Jude Street Courtyard',
    x: 210,
    z: 218,
    y: 22.6,
    radius: 5.5,
    targetX: 175,
    targetZ: 218,
    targetY: 0.14,
  },
  {
    id: 'roof_up_garage',
    kind: 'rooftop_access',
    label: 'M-Sport Roof Terrace Ladder',
    sublabel: 'Climb Onto M-Sport Garage Roof Deck',
    x: -165,
    z: 52,
    y: 0.14,
    radius: 5.5,
    targetX: -188,
    targetZ: 52,
    targetY: 10.2,
  },
  {
    id: 'roof_down_garage',
    kind: 'rooftop_access',
    label: 'Garage Roof Return Ladder',
    sublabel: 'Climb Down to Street Sidewalk',
    x: -188,
    z: 52,
    y: 10.2,
    radius: 5.5,
    targetX: -165,
    targetZ: 52,
    targetY: 0.14,
  },
  {
    id: 'style_tailor',
    kind: 'tailor',
    label: 'Atelier Style Boutique',
    sublabel: 'Edit Character Name, Hair & Outfit',
    x: -140,
    z: -70,
    radius: 6.5,
  },
  {
    id: 'espresso_kiosk',
    kind: 'kiosk',
    label: 'Veridia Espresso Kiosk',
    sublabel: 'Refill Sprint, Thirst & Nitro (+$250 Tip)',
    x: 70,
    z: 70,
    radius: 6,
  },
  {
    id: 'quest_hub',
    kind: 'quest_board',
    label: 'Street Contract Terminal',
    sublabel: 'Accept Races, Drift & Hospital Runs',
    x: 0,
    z: -48,
    radius: 6.5,
  },
  {
    id: 'park_bench',
    kind: 'bench',
    label: 'Central Fountain Bench',
    sublabel: 'Rest & watch the bustling city plaza',
    x: -70,
    z: -70,
    radius: 5,
  },
  // Collectible Cash Briefcases across all districts & suburbs
  {
    id: 'briefcase_1',
    kind: 'briefcase',
    label: 'Financial Plaza Cash Case',
    sublabel: 'Collect $2,500',
    x: 52,
    z: -64,
    radius: 3.5,
    reward: 2500,
  },
  {
    id: 'briefcase_2',
    kind: 'briefcase',
    label: 'Bayfront Docks Stash',
    sublabel: 'Collect $4,500',
    x: 265,
    z: -265,
    radius: 3.5,
    reward: 4500,
  },
  {
    id: 'briefcase_3',
    kind: 'briefcase',
    label: 'Oakwood Backyard Stash',
    sublabel: 'Collect $3,500',
    x: -240,
    z: 225,
    radius: 3.5,
    reward: 3500,
  },
  {
    id: 'briefcase_4',
    kind: 'briefcase',
    label: 'Hospital Helipad Cache',
    sublabel: 'Collect $4,000',
    x: 215,
    z: 215,
    radius: 3.5,
    reward: 4000,
  },
  {
    id: 'briefcase_5',
    kind: 'briefcase',
    label: 'Kurogane Yard Cash Case',
    sublabel: 'Collect $5,000',
    x: -310,
    z: -290,
    radius: 3.5,
    reward: 5000,
  },
];

export function createDefaultUpgrades(modelId: CarModelId): CarUpgrades {
  return {
    engineLevel: 0,
    turboLevel: 0,
    suspensionLevel: 0,
    tiresLevel: 0,
    brakesLevel: 0,
    exhaustLevel: modelId === 'bmw_m5_cs' ? 1 : 0,
    exhaustFlameColor: 'amber',
    tireSmokeColor: 'white',
    carbonHood: modelId === 'bmw_m5_cs',
    aeroKit: false,
    paintColor: CAR_CATALOG[modelId].defaultColor,
    paintFinish: modelId === 'bmw_m5_cs' ? 'matte' : 'metallic',
    rimStyle: 'm_sport',
    rimColor: modelId === 'bmw_m5_cs' ? '#c89b3c' : '#52525b',
    underglowColor: null,
    windowTint: 0.72,
  };
}

export const DEFAULT_CHARACTER: CharacterConfig = {
  name: 'Alex Mercer',
  skinTone: '#d9a482',
  headwear: 'fade',
  headwearColor: '#1f2937',
  eyewear: 'aviators',
  jacketStyle: 'leather',
  jacketColor: '#1e293b',
  pantsColor: '#111827',
  shoeColor: '#e5e7eb',
  hasBackpack: false,
};

export function createInitialSaveData(): PlayerSaveData {
  return {
    money: 28000,
    character: { ...DEFAULT_CHARACTER },
    ownedCars: [
      {
        instanceId: 'starter-m5-cs',
        modelId: 'bmw_m5_cs',
        upgrades: createDefaultUpgrades('bmw_m5_cs'),
        mileageKm: 12.4,
      },
    ],
    activeCarInstanceId: 'starter-m5-cs',
    completedQuestIds: [],
    collectedBriefcaseIds: [],
    bestDriftScore: 0,
    topSpeedReached: 0,
    totalDistanceKm: 0,
    weather: 'sunny_morning',
    transmissionMode: 'auto',
    musicEnabled: true,
    musicStation: 'bass_phonk',
    bassBoost: true,
    sfxEnabled: true,
  };
}

export function computeCarStats(modelId: CarModelId, upgrades: CarUpgrades) {
  const base = CAR_CATALOG[modelId];
  const hp = Math.round(
    base.baseHorsepower * (1 + upgrades.engineLevel * 0.12 + upgrades.turboLevel * 0.14),
  );
  const topSpeedKmh = Math.round(
    base.topSpeedKmh + upgrades.engineLevel * 18 + upgrades.turboLevel * 20 + (upgrades.aeroKit ? 8 : 0),
  );
  const acceleration = Math.min(
    10,
    +(base.acceleration + upgrades.engineLevel * 0.35 + upgrades.turboLevel * 0.45).toFixed(1),
  );
  const handling = Math.min(
    10,
    +(
      base.handling +
      upgrades.suspensionLevel * 0.3 +
      upgrades.tiresLevel * 0.35 +
      upgrades.brakesLevel * 0.25 +
      (upgrades.aeroKit ? 0.4 : 0)
    ).toFixed(1),
  );
  const driftRating = Math.min(
    10,
    +(
      base.driftRating +
      (upgrades.suspensionLevel === 2 ? 0.7 : upgrades.suspensionLevel * 0.25) +
      (upgrades.tiresLevel === 2 ? 0.6 : 0)
    ).toFixed(1),
  );

  const upgradeInvestment =
    UPGRADE_COSTS.engine.slice(0, upgrades.engineLevel + 1).reduce((a, b) => a + b, 0) +
    UPGRADE_COSTS.turbo.slice(0, upgrades.turboLevel + 1).reduce((a, b) => a + b, 0) +
    UPGRADE_COSTS.suspension.slice(0, upgrades.suspensionLevel + 1).reduce((a, b) => a + b, 0) +
    UPGRADE_COSTS.tires.slice(0, upgrades.tiresLevel + 1).reduce((a, b) => a + b, 0) +
    UPGRADE_COSTS.brakes.slice(0, upgrades.brakesLevel + 1).reduce((a, b) => a + b, 0) +
    (upgrades.aeroKit ? UPGRADE_COSTS.aeroKit : 0);

  const resaleValue = Math.round((base.price + upgradeInvestment) * 0.72);

  return {
    hp,
    topSpeedKmh,
    acceleration,
    handling,
    driftRating,
    resaleValue,
  };
}
