export type CarModelId =
  | 'bmw_m5_cs'
  | 'porsche_gt3_rs'
  | 'nissan_gtr_nismo'
  | 'mercedes_g63'
  | 'lambo_huracan_sto';

export type PaintFinishType = 'metallic' | 'matte' | 'pearl';
export type RimStyle = 'm_sport' | 'mesh' | 'deep_dish' | 'turbofan';
export type WeatherType = 'clear_dusk' | 'heavy_fog' | 'rainstorm' | 'midnight_downpour';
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

export interface CarUpgrades {
  engineLevel: number; // 0..3
  turboLevel: number; // 0..2
  suspensionLevel: number; // 0..2 (0=Street, 1=Sport, 2=Pro Drift)
  tiresLevel: number; // 0..2 (0=Street, 1=Semi-Slick, 2=Drift Compound)
  brakesLevel: number; // 0..2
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

export type QuestType = 'checkpoint_race' | 'drift_zone' | 'courier_foot' | 'speed_trap' | 'scavenger';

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
  checkpoints: Array<{ x: number; z: number; label?: string }>;
}

export type InteractableKind =
  | 'garage'
  | 'dealership'
  | 'tailor'
  | 'kiosk'
  | 'quest_board'
  | 'briefcase'
  | 'bench';

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  label: string;
  sublabel: string;
  x: number;
  z: number;
  radius: number;
  reward?: number;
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
}

export interface RadarBlip {
  x: number;
  z: number;
  kind: 'garage' | 'dealership' | 'tailor' | 'kiosk' | 'quest' | 'briefcase' | 'car' | 'target';
  label?: string;
}

export interface HudSnapshot {
  mode: 'driving' | 'walking';
  speedKmh: number;
  rpm: number;
  gear: number; // -1 = R, 0 = N, 1..7 = Gears 1-7
  transmissionMode: TransmissionMode;
  revLimiter: boolean;
  nitro: number; // 0..100
  isDrifting: boolean;
  driftAngleDeg: number;
  driftComboScore: number;
  driftMultiplier: number;
  headlightsOn: boolean;
  weather: WeatherType;
  cameraMode: CameraMode;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  carX: number;
  carZ: number;
  carYaw: number;
  districtName: string;
  nearestInteractable: WorldInteractable | null;
  canEnterCar: boolean;
  activeQuest: ActiveQuestState | null;
  radarBlips: RadarBlip[];
  toastMessage: string | null;
  stamina: number; // 0..100 for sprint on foot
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
  sfxEnabled: boolean;
}
