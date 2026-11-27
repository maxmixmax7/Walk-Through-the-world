import {
  CarModelId,
  CarSpec,
  CarUpgrades,
  CharacterConfig,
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
    defaultColor: '#2d3748', // Frozen Brands Hatch Grey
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
    defaultColor: '#e2e8f0', // Pearl White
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
    defaultColor: '#111827', // Obsidian Black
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
    defaultColor: '#0284c7', // Shark Blue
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
    defaultColor: '#ea580c', // Arancio Borealis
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
  aeroKit: 9500,
  paint: 1200,
  rims: 2400,
  underglow: 1800,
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
    ambientIntensity: number;
  }
> = {
  clear_dusk: {
    label: 'Golden Dusk',
    skyColor: 0x1a2234,
    fogColor: 0x1d263b,
    fogDensity: 0.0042,
    rainIntensity: 0,
    roadWetness: 0.15,
    sunIntensity: 1.45,
    ambientIntensity: 0.72,
  },
  heavy_fog: {
    label: 'Dense Coastal Fog',
    skyColor: 0x26313d,
    fogColor: 0x334150,
    fogDensity: 0.0155,
    rainIntensity: 0.1,
    roadWetness: 0.45,
    sunIntensity: 0.65,
    ambientIntensity: 0.65,
  },
  rainstorm: {
    label: 'Urban Rainstorm',
    skyColor: 0x111824,
    fogColor: 0x162030,
    fogDensity: 0.0095,
    rainIntensity: 0.75,
    roadWetness: 0.9,
    sunIntensity: 0.55,
    ambientIntensity: 0.58,
  },
  midnight_downpour: {
    label: 'Midnight Downpour',
    skyColor: 0x090d16,
    fogColor: 0x0d1320,
    fogDensity: 0.012,
    rainIntensity: 1.0,
    roadWetness: 1.0,
    sunIntensity: 0.35,
    ambientIntensity: 0.46,
  },
};

export const QUEST_CATALOG: QuestDefinition[] = [
  {
    id: 'midtown_sprint',
    title: 'Midtown Apex Sprint',
    subtitle: 'Checkpoints · Driving',
    type: 'checkpoint_race',
    reward: 8500,
    description:
      'Thread through 5 illuminated downtown avenues at full throttle before the clock expires.',
    requiresCar: true,
    timeLimitSec: 75,
    checkpoints: [
      { x: 0, z: -90, label: 'Midtown North' },
      { x: 90, z: -90, label: 'Financial East' },
      { x: 90, z: 90, label: 'South Plaza' },
      { x: -90, z: 90, label: 'West Arcade' },
      { x: 0, z: 0, label: 'Central Finish' },
    ],
  },
  {
    id: 'harbor_drift_king',
    title: 'Harbor Docks Drift Trial',
    subtitle: 'Drift Score · Driving',
    type: 'drift_zone',
    reward: 12000,
    description:
      'Head to the Harborfront Docks and chain 4,500 drift points using Spacebar handbrake slides.',
    requiresCar: true,
    timeLimitSec: 90,
    targetScore: 4500,
    checkpoints: [{ x: 180, z: -180, label: 'Harbor Drift Pad' }],
  },
  {
    id: 'foot_espresso_courier',
    title: 'Downtown Foot Courier',
    subtitle: 'On-Foot Exploration · Walking',
    type: 'courier_foot',
    reward: 5200,
    description:
      'Exit your car (F) and sprint through the pedestrian plazas to deliver urgent blueprints to Midtown Tailor.',
    requiresFoot: true,
    timeLimitSec: 65,
    checkpoints: [
      { x: -45, z: -45, label: 'Park Fountain' },
      { x: -90, z: -45, label: 'Midtown Tailor' },
    ],
  },
  {
    id: 'highway_radar_trap',
    title: 'Midnight Speed Trap 210',
    subtitle: 'Top Speed · Driving',
    type: 'speed_trap',
    reward: 10500,
    description:
      'Engage Shift Nitro along the outer ring boulevard and blast past the East Gate at 210+ km/h.',
    requiresCar: true,
    timeLimitSec: 60,
    targetSpeedKmh: 210,
    checkpoints: [{ x: 180, z: 0, label: 'East Radar Gate' }],
  },
  {
    id: 'urban_briefcase_run',
    title: 'City Alley Drop Collection',
    subtitle: 'On-Foot Scavenger · Walking',
    type: 'scavenger',
    reward: 7500,
    description:
      'Park your ride and walk into the side plazas to retrieve 3 encrypted courier cases.',
    requiresFoot: true,
    timeLimitSec: 95,
    checkpoints: [
      { x: 45, z: -45, label: 'Plaza North' },
      { x: 45, z: 45, label: 'Kiosk Alley' },
      { x: -45, z: 45, label: 'Monument South' },
    ],
  },
];

export const WORLD_INTERACTABLES: WorldInteractable[] = [
  {
    id: 'main_garage',
    kind: 'garage',
    label: 'M-Sport Custom Garage',
    sublabel: 'Upgrade Engine, Drift Kit, Paint & Rims',
    x: -90,
    z: 30,
    radius: 9,
  },
  {
    id: 'auto_dealership',
    kind: 'dealership',
    label: 'Apex Exotic Dealership',
    sublabel: 'Buy New Supercars & Sell Vehicles',
    x: 90,
    z: -30,
    radius: 9,
  },
  {
    id: 'style_tailor',
    kind: 'tailor',
    label: 'Atelier Style Boutique',
    sublabel: 'Edit Character Name & Outfit',
    x: -90,
    z: -45,
    radius: 6,
  },
  {
    id: 'espresso_kiosk',
    kind: 'kiosk',
    label: 'Midnight Espresso Kiosk',
    sublabel: 'Refill Sprint & Nitro (+$250 Tip Bonus)',
    x: 45,
    z: 45,
    radius: 5.5,
  },
  {
    id: 'quest_hub',
    kind: 'quest_board',
    label: 'Street Contract Terminal',
    sublabel: 'Accept Races, Drift & Courier Quests',
    x: 0,
    z: -36,
    radius: 6,
  },
  {
    id: 'park_bench',
    kind: 'bench',
    label: 'Central Monument Bench',
    sublabel: 'Rest & admire the rain-lit skyline',
    x: -45,
    z: -45,
    radius: 4.5,
  },
  // Collectible cash briefcases scattered around pedestrian areas
  {
    id: 'briefcase_1',
    kind: 'briefcase',
    label: 'Abandoned Cash Case',
    sublabel: 'Collect $2,500',
    x: 36,
    z: -54,
    radius: 3.5,
    reward: 2500,
  },
  {
    id: 'briefcase_2',
    kind: 'briefcase',
    label: 'Harbor Stash Case',
    sublabel: 'Collect $3,500',
    x: 162,
    z: -158,
    radius: 3.5,
    reward: 3500,
  },
  {
    id: 'briefcase_3',
    kind: 'briefcase',
    label: 'Tower Plaza Briefcase',
    sublabel: 'Collect $3,000',
    x: -145,
    z: 140,
    radius: 3.5,
    reward: 3000,
  },
  {
    id: 'briefcase_4',
    kind: 'briefcase',
    label: 'Neon Alley Briefcase',
    sublabel: 'Collect $4,000',
    x: 135,
    z: 135,
    radius: 3.5,
    reward: 4000,
  },
];

export function createDefaultUpgrades(modelId: CarModelId): CarUpgrades {
  return {
    engineLevel: 0,
    turboLevel: 0,
    suspensionLevel: 0,
    tiresLevel: 0,
    brakesLevel: 0,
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
    weather: 'rainstorm',
    transmissionMode: 'auto',
    musicEnabled: true,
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
