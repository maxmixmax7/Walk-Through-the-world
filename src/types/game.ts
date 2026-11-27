export type CarModelId =
  | 'bmw_m5_cs'
  | 'porsche_gt3_rs'
  | 'nissan_gtr_nismo'
  | 'mercedes_g63'
  | 'lambo_huracan_sto';

export type PaintFinishType = 'metallic' | 'matte' | 'pearl';
export type RimStyle =
  | 'm_sport'
  | 'mesh'
  | 'deep_dish'
  | 'turbofan'
  | 'forged_star'
  | 'bronze_concave';
export type ExhaustFlameColor = 'amber' | 'blue' | 'violet';
export type TireSmokeColor = 'white' | 'blue' | 'crimson' | 'emerald';
export type WeatherType =
  | 'sunny_morning'
  | 'golden_afternoon'
  | 'overcast_breeze'
  | 'clear_dusk'
  | 'heavy_fog'
  | 'rainstorm'
  | 'midnight_downpour';
export type CameraMode =
  | 'chase'
  | 'drift'
  | 'cockpit'
  | 'dash'
  | 'passenger'
  | 'rear_cabin'
  | 'hood'
  | 'bumper'
  | 'cinematic';
export type TransmissionMode = 'auto' | 'manual';
export type MusicStationId = 'bass_phonk' | 'synthwave' | 'lofi_rain' | 'euro_track';
export type InteriorId = 'hospital' | 'house' | 'garage' | 'dealership';
export type WeaponId = 'unarmed' | 'pistol' | 'smg';

export interface CarUpgrades {
  engineLevel: number; // 0..3
  turboLevel: number; // 0..2
  suspensionLevel: number; // 0..2 (0=Street, 1=Sport, 2=Pro Drift)
  tiresLevel: number; // 0..2 (0=Street, 1=Semi-Slick, 2=Drift Compound)
  brakesLevel: number; // 0..2
  exhaustLevel?: number; // 0=Dual Street, 1=Quad Titanium, 2=Flame Straight-Pipe
  exhaustFlameColor?: ExhaustFlameColor;
  tireSmokeColor?: TireSmokeColor;
  carbonHood?: boolean;
  aeroKit: boolean;
  paintColor: string;
  paintFinish: PaintFinishType;
  rimStyle: RimStyle;
  rimColor: string;
  underglowColor: string | null;
  windowTint: number; // 0.25 .. 0.9
}

export interface OwnedCar {
  instanceId: string;
  modelId: CarModelId;
  upgrades: CarUpgrades;
  mileageKm: number;
}

export interface CarSpec {
  id: CarModelId;
  name: string;
  brand: string;
  category: string;
  description: string;
  price: number;
  baseHorsepower: number;
  topSpeedKmh: number;
  acceleration: number; // 1..10
  handling: number; // 1..10
  driftRating: number; // 1..10
  massKg: number;
  length: number;
  width: number;
  height: number;
  defaultColor: string;
}

export type HeadwearStyle = 'fade' | 'cap' | 'beanie' | 'helmet';
export type EyewearStyle = 'none' | 'aviators' | 'visor';
export type JacketStyle = 'leather' | 'bomber' | 'hoodie' | 'racing';

export interface CharacterConfig {
  name: string;
  skinTone: string;
  headwear: HeadwearStyle;
  headwearColor: string;
  eyewear: EyewearStyle;
  jacketStyle: JacketStyle;
  jacketColor: string;
  pantsColor: string;
  shoeColor: string;
  hasBackpack: boolean;
}

export type QuestType =
  | 'checkpoint_race'
  | 'drift_zone'
  | 'courier_foot'
  | 'speed_trap'
  | 'scavenger'
  | 'heist_escape'
  | 'bounty_hunt'
  | 'heli_airlift'
  | 'stunt_jump'
  | 'mechanic_rush'
  | 'carjack_delivery';

export interface QuestDefinition {
  id: string;
  title: string;
  subtitle: string;
  type: QuestType;
  reward: number;
  description: string;
  requiresFoot?: boolean;
  requiresCar?: boolean;
  timeLimitSec: number;
  targetScore?: number;
  targetSpeedKmh?: number;
  targetCount?: number;
  checkpoints: Array<{ x: number; z: number; y?: number; label?: string }>;
}

export type InteractableKind =
  | 'garage'
  | 'dealership'
  | 'tailor'
  | 'kiosk'
  | 'quest_board'
  | 'briefcase'
  | 'bench'
  | 'hospital'
  | 'house'
  | 'police_hq'
  | 'gas_station'
  | 'restaurant'
  | 'water_cooler'
  | 'rooftop_access'
  | 'interior_exit'
  | 'npc'
  | 'stranded_car';

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  label: string;
  sublabel: string;
  x: number;
  z: number;
  y?: number;
  radius: number;
  reward?: number;
  interiorId?: InteriorId;
  targetY?: number;
  targetX?: number;
  targetZ?: number;
}

export interface ActiveQuestState {
  questId: string;
  title: string;
  type: QuestType;
  checkpointIndex: number;
  totalCheckpoints: number;
  timeRemaining: number;
  progressValue: number;
  targetValue: number;
  targetX: number;
  targetZ: number;
  hintLabel?: string;
}

export interface RadarBlip {
  x: number;
  z: number;
  kind:
    | 'garage'
    | 'dealership'
    | 'tailor'
    | 'kiosk'
    | 'quest'
    | 'briefcase'
    | 'car'
    | 'target'
    | 'hospital'
    | 'house'
    | 'police'
    | 'bike'
    | 'heli'
    | 'fuel'
    | 'food'
    | 'water'
    | 'roof';
  label?: string;
}

export interface PhoneMessage {
  id: string;
  sender: string;
  role: string;
  text: string;
  timeLabel: string;
  unread?: boolean;
}

export interface BankTransaction {
  id: string;
  label: string;
  amount: number;
  timeLabel: string;
}

export type WalkingCameraMode = 'third_person' | 'wide_orbit' | 'first_person';

export interface HudSnapshot {
  mode: 'driving' | 'walking';
  speedKmh: number;
  rpm: number;
  gear: number; // -1 = R, 0 = N, 1..7 = Gears 1-7
  transmissionMode: TransmissionMode;
  revLimiter: boolean;
  nitro: number; // 0..100
  fuel: number; // 0..100
  outOfFuel: boolean;
  jerryCans: number;
  isDrifting: boolean;
  driftAngleDeg: number;
  driftComboScore: number;
  driftMultiplier: number;
  headlightsOn: boolean;
  weather: WeatherType;
  cameraMode: CameraMode;
  walkingCameraMode: WalkingCameraMode;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  carX: number;
  carZ: number;
  carYaw: number;
  cityName: string;
  districtName: string;
  nearestInteractable: WorldInteractable | null;
  canEnterCar: boolean;
  activeQuest: ActiveQuestState | null;
  radarBlips: RadarBlip[];
  toastMessage: string | null;
  stamina: number; // 0..100 for sprint on foot
  playerHealth: number; // 0..100
  hunger: number; // 0..100
  thirst: number; // 0..100
  playerHurtFlash: boolean;
  arrestProgress: number; // 0..100 when police are actively arresting player
  detachedPartsCount: number;
  isPeekingRoof: boolean;
  onRooftop: boolean;
  inGameClock: string;
  inGameDay: number;
  wantedStars: number; // 0..3
  wantedEvadePct: number; // 0..100 progress to losing cops
  insideBuilding: InteriorId | null;
  npcDialogue: { speaker: string; text: string } | null;
  isAirborne: boolean;
  vehicleHealth: number; // 0..100
  activeWeapon: WeaponId;
  canHijackLabel: string | null;
  isDrivingStolen: boolean;
  activeCarLabel: string;
  currentStation: MusicStationId;
  bassBoost: boolean;
  activeTransport: 'car' | 'bike' | 'heli';
  companionActive: boolean;
  companionName: string;
  isBrokenDown: boolean;
  hoodOpen: boolean;
  trunkOpen: boolean;
  canRepairAtHood: boolean;
}

export interface PlayerSaveData {
  money: number;
  character: CharacterConfig;
  ownedCars: OwnedCar[];
  activeCarInstanceId: string;
  completedQuestIds: string[];
  collectedBriefcaseIds: string[];
  bestDriftScore: number;
  topSpeedReached: number;
  totalDistanceKm: number;
  weather: WeatherType;
  transmissionMode: TransmissionMode;
  musicEnabled: boolean;
  musicStation: MusicStationId;
  bassBoost: boolean;
  sfxEnabled: boolean;
}

