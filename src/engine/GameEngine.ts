import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ActiveQuestState,
  CameraMode,
  CarModelId,
  CarUpgrades,
  CharacterConfig,
  HudSnapshot,
  InteractableKind,
  InteriorId,
  MusicStationId,
  QuestDefinition,
  RadarBlip,
  TransmissionMode,
  WalkingCameraMode,
  WeaponId,
  WeatherType,
  WorldInteractable,
} from '../types/game';
import {
  CAR_CATALOG,
  MUSIC_STATIONS,
  QUEST_CATALOG,
  WEATHER_PRESETS,
  WORLD_INTERACTABLES,
  computeCarStats,
} from '../data/catalog';
import { createProceduralTextures, ProceduralTextureSet } from '../three/textures';
import { buildVehicle, BuiltVehicle, DetachablePart } from '../three/carBuilder';
import { buildCharacter, BuiltCharacter } from '../three/characterBuilder';
import { buildCity, BuiltCity, ColliderBox, ROAD_CENTERS } from '../three/cityBuilder';
import { buildInteriorStage, BuiltInterior } from '../three/interiors';
import { WeatherAndParticles } from '../three/weatherSystem';
import { SoundEngine } from '../audio/soundEngine';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

interface StolenCarVisual {
  root: THREE.Group;
  redBar?: THREE.Mesh;
  blueBar?: THREE.Mesh;
  label: string;
  isPolice: boolean;
  dispose: () => void;
}

interface SportBikeActor {
  root: THREE.Group;
  leanGroup: THREE.Group;
  frontWheel: THREE.Mesh;
  rearWheel: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  leanAngle: number;
  wheelSpin: number;
  dispose: () => void;
}

interface HelicopterActor {
  root: THREE.Group;
  tiltGroup: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  rotorSpeed: number;
  dispose: () => void;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onEarnMoney: (amount: number, reason: string) => void;
  onInteract: (interactable: WorldInteractable) => void;
  onQuestComplete: (quest: QuestDefinition, reward: number) => void;
  onQuestFail: (quest: QuestDefinition) => void;
  onRecordStats: (driftScore: number, topSpeed: number, distKm: number) => void;
  onPauseRequest: () => void;
  onOpenModal?: (modal: 'garage' | 'dealership' | 'character' | 'restaurant' | 'fuel') => void;
  onMusicStationChange?: (station: MusicStationId) => void;
  onTogglePhone?: () => void;
  onToggleMap?: () => void;
  onPhoneNotification?: (sender: string, role: string, text: string) => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private sound: SoundEngine;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private textures!: ProceduralTextureSet;
  private city!: BuiltCity;
  private weatherSys!: WeatherAndParticles;
  private pmremRT: THREE.WebGLRenderTarget | null = null;

  private vehicle!: BuiltVehicle;
  private character!: BuiltCharacter;
  private companion!: BuiltCharacter;
  private companionActive = true;
  private readonly companionName = 'Maya Lin';
  private companionX = -1.5;
  private companionZ = 19.5;
  private companionYaw = Math.PI;

  // Additional transport vehicles
  private bike!: SportBikeActor;
  private helicopter!: HelicopterActor;
  private activeTransport: 'car' | 'bike' | 'heli' = 'car';

  // Stolen traffic/police car override
  private stolenCar: StolenCarVisual | null = null;

  // Walkable 3D Interior state
  private currentInterior: BuiltInterior | null = null;
  private insideBuilding: InteriorId | null = null;
  private outdoorReturnX = 0;
  private outdoorReturnZ = 0;

  // Weapons & tracers
  private activeWeapon: WeaponId = 'unarmed';
  private gunGroup!: THREE.Group;
  private smgAttachmentGroup!: THREE.Group;
  private gunBarrelMesh!: THREE.Mesh;
  private muzzleFlashMesh!: THREE.Mesh;
  private tracerLine!: THREE.Line;
  private tracerTimer = 0;
  private enemyTracerLine!: THREE.Line;
  private enemyTracerTimer = 0;
  private fireCooldown = 0;
  private meleeAnimTimer = 0;
  private recoilKick = 0;

  private isSoftwareGl = false;
  private frameId = 0;
  private destroyed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;

  // Game modes & audio state
  private isPlaying = false;
  private isPaused = false;
  private mode: 'driving' | 'walking' = 'driving';
  private weather: WeatherType = 'sunny_morning';
  private cameraMode: CameraMode = 'chase';
  private walkingCameraMode: WalkingCameraMode = 'third_person';
  private transmissionMode: TransmissionMode = 'auto';
  private currentStation: MusicStationId = 'bass_phonk';
  private bassBoost = true;
  private headlightsOn = true;

  // Vehicle physics state
  private carModelId: CarModelId = 'bmw_m5_cs';
  private carUpgrades!: CarUpgrades;
  private carX = 0;
  private carY = 0;
  private carVy = 0;
  private carZ = 18;
  private carYaw = Math.PI; // facing -Z down central avenue
  private carYawRate = 0;
  private carVx = 0;
  private carVz = 0;
  private steerAngle = 0;
  private wheelSpinAngle = 0;
  private bodyPitch = 0;
  private bodyRoll = 0;
  private chassisJounce = 0;
  private chassisJounceVel = 0;
  private detachedDebris: Array<{
    mesh: THREE.Object3D;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    rz: number;
    life: number;
  }> = [];
  private nitro = 100;
  private fuel = 92;
  private outOfFuel = false;
  private jerryCans = 1;
  private vehicleHealth = 100;
  private isBrokenDown = false;
  private hoodOpen = false;
  private trunkOpen = false;
  private hoodSmokeTimer = 0;
  private exhaustSmokeTimer = 0;
  private flameBlastTimer = 0;
  private flameBlastStrength = 0;
  private prevThrottleInput = 0;

  // Live "Car In Front Of You" Customizer Showcase Camera
  private showcaseActive = false;
  private showcaseFocus: 'overview' | 'wheels' | 'engine' | 'exhaust' = 'overview';
  private showcaseYaw = 0.62;
  private showcasePitch = 0.14;

  private manualGear = 1;
  private autoGear = 1;
  private revLimiter = false;
  private throttleSmooth = 0;
  private steerSmooth = 0;
  private prevPadButtons: boolean[] = [];
  private isDrifting = false;
  private driftAngleDeg = 0;
  private driftComboScore = 0;
  private driftMultiplier = 1;
  private driftSettleTimer = 0;
  private skidAccumulator = 0;
  private isAirborne = false;

  // Police & Dialogue
  private wantedStars = 0;
  private wantedEvadeTimer = 0;
  private bustedTimer = 0;
  private arrestProgress = 0;
  private policeFootAttackCooldown = 0;
  private npcDialogue: { speaker: string; text: string } | null = null;
  private npcDialogueTimer = 0;

  // On-foot player state & Real-World Survival / Daily Clock
  private charConfig!: CharacterConfig;
  private playerX = -3;
  private playerY = 0;
  private playerZ = 18;
  private playerVy = 0;
  private playerYaw = Math.PI;
  private walkSpeed = 0;
  private stamina = 100;
  private playerHealth = 100;
  private hunger = 92;
  private thirst = 88;
  private hurtFlashTimer = 0;
  private isPeekingRoof = false;
  private inGameMinutes = 8 * 60 + 45;
  private inGameDay = 1;
  private isGrounded = true;

  // Camera & pointer drag vs quick-click weapon fire
  private camPos = new THREE.Vector3(0, 5, 30);
  private camLook = new THREE.Vector3(0, 1.5, 18);
  private camOrbitYaw = 0;
  private camOrbitPitch = 0;
  private camShake = 0;
  private hitstopTimer = 0;
  private pointerLockedDrag = false;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerMovedDist = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Quests & Collectibles
  private collectedBriefcases = new Set<string>();
  private activeQuest: ActiveQuestState | null = null;
  private activeQuestDef: QuestDefinition | null = null;
  private waypointTarget: { x: number; z: number; label: string } | null = null;
  private stuntWasAirborne = false;
  private stuntCooldown = 0;

  // Toast & HUD throttle
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private hudTimer = 0;
  private distanceBufferKm = 0;

  // Input state
  private heldKeys = new Set<string>();
  private justPressed = new Set<string>();

  private lastRpm = 900;
  private lastGear = 1;

  constructor(
    container: HTMLElement,
    initialCarModel: CarModelId,
    initialUpgrades: CarUpgrades,
    initialChar: CharacterConfig,
    initialWeather: WeatherType,
    collectedBriefcases: string[],
    callbacks: EngineCallbacks,
    sound: SoundEngine,
  ) {
    this.container = container;
    this.carModelId = initialCarModel;
    this.carUpgrades = initialUpgrades;
    this.charConfig = initialChar;
    this.weather = initialWeather;
    this.collectedBriefcases = new Set(collectedBriefcases);
    this.callbacks = callbacks;
    this.sound = sound;

    this.initRendererAndScene();
    this.bindEvents();
    this.startLoop();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private initRendererAndScene() {
    this.isSoftwareGl = this.detectSoftwareWebGL();
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const preset = WEATHER_PRESETS[this.weather];
    this.scene.background = new THREE.Color(preset.skyColor);
    this.scene.fog = new THREE.FogExp2(preset.fogColor, preset.fogDensity);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.pmremRT.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.2, 850);
    this.camera.position.copy(this.camPos);

    this.hemiLight = new THREE.HemisphereLight(
      preset.hemiSkyColor,
      preset.hemiGroundColor,
      preset.ambientIntensity,
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    this.sunLight.position.set(55, 95, 45);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    const d = 62;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 210;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.4);
    rimLight.position.set(-55, 40, -65);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    this.city = buildCity(this.textures);
    this.scene.add(this.city.root);

    this.weatherSys = new WeatherAndParticles(this.scene);

    // 1. Player's Garage Vehicle (BMW M5 CS or selected supercar)
    this.vehicle = buildVehicle(
      this.carModelId,
      this.carUpgrades,
      this.textures,
      !this.isSoftwareGl,
    );
    this.vehicle.root.position.set(this.carX, 0, this.carZ);
    this.vehicle.root.rotation.y = this.carYaw;
    this.scene.add(this.vehicle.root);

    // 2. Player Character + Held Weapon Mesh
    this.character = buildCharacter(this.charConfig, this.textures);
    this.character.root.visible = false;
    this.attachWeaponToCharacter();
    this.scene.add(this.character.root);

    // 3. Companion Co-Driver (Maya Lin) - sits beside you in the car or walks with you!
    this.companion = buildCharacter(
      {
        name: this.companionName,
        skinTone: '#e8be9e',
        headwear: 'fade',
        headwearColor: '#27272a',
        eyewear: 'aviators',
        jacketStyle: 'bomber',
        jacketColor: '#db2777',
        pantsColor: '#1e293b',
        shoeColor: '#f8fafc',
        hasBackpack: false,
      },
      this.textures,
      '#0284c7',
    );
    this.scene.add(this.companion.root);
    this.syncCompanionPose(0);

    // 4. Additional Transport: Sport Superbike (Downtown Central Avenue) & City Helicopter (Helipad Plaza)
    this.bike = this.buildSportBike();
    this.scene.add(this.bike.root);

    this.helicopter = this.buildHelicopter();
    this.scene.add(this.helicopter.root);

    // Tracer beams for player & enemy gunfire
    const tracerGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 1),
    ]);
    const tracerMat = new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 });
    this.tracerLine = new THREE.Line(tracerGeo, tracerMat);
    this.tracerLine.visible = false;
    this.scene.add(this.tracerLine);

    const enemyTracerGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 1),
    ]);
    const enemyTracerMat = new THREE.LineBasicMaterial({ color: 0xf87171, transparent: true, opacity: 0.92 });
    this.enemyTracerLine = new THREE.Line(enemyTracerGeo, enemyTracerMat);
    this.enemyTracerLine.visible = false;
    this.scene.add(this.enemyTracerLine);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private buildSportBike(): SportBikeActor {
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const root = new THREE.Group();
    const leanGroup = new THREE.Group();
    root.add(leanGroup);

    const redPaint = new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      metalness: 0.72,
      roughness: 0.22,
      clearcoat: 1.0,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.4 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.2 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    mats.push(redPaint, darkMat, chromeMat, headMat);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.16, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const frameGeo = new THREE.BoxGeometry(0.28, 0.32, 1.25);
    const tankGeo = new THREE.BoxGeometry(0.34, 0.26, 0.52);
    const cowlGeo = new THREE.BoxGeometry(0.32, 0.34, 0.45);
    const barGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.68, 8);
    barGeo.rotateZ(Math.PI / 2);
    const forkGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.65, 8);
    const pipeGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.58, 8);
    pipeGeo.rotateX(Math.PI / 2);
    const hlGeo = new THREE.BoxGeometry(0.2, 0.1, 0.06);
    geos.push(wheelGeo, frameGeo, tankGeo, cowlGeo, barGeo, forkGeo, pipeGeo, hlGeo);

    const frontWheel = new THREE.Mesh(wheelGeo, darkMat);
    frontWheel.position.set(0, 0.32, 0.72);
    const rearWheel = new THREE.Mesh(wheelGeo, darkMat);
    rearWheel.position.set(0, 0.32, -0.72);

    const frame = new THREE.Mesh(frameGeo, darkMat);
    frame.position.set(0, 0.56, 0);
    const tank = new THREE.Mesh(tankGeo, redPaint);
    tank.position.set(0, 0.82, 0.18);
    const cowl = new THREE.Mesh(cowlGeo, redPaint);
    cowl.position.set(0, 0.86, 0.56);
    cowl.rotation.x = 0.28;
    const bars = new THREE.Mesh(barGeo, chromeMat);
    bars.position.set(0, 0.98, 0.48);
    const forkL = new THREE.Mesh(forkGeo, chromeMat);
    forkL.position.set(0.11, 0.62, 0.6);
    forkL.rotation.x = -0.35;
    const forkR = forkL.clone();
    forkR.position.x = -0.11;
    const pipe = new THREE.Mesh(pipeGeo, chromeMat);
    pipe.position.set(0.18, 0.36, -0.52);
    const hl = new THREE.Mesh(hlGeo, headMat);
    hl.position.set(0, 0.82, 0.8);

    leanGroup.add(frontWheel, rearWheel, frame, tank, cowl, bars, forkL, forkR, pipe, hl);

    const startX = -10;
    const startZ = 10;
    root.position.set(startX, 0, startZ);
    root.rotation.y = Math.PI;

    return {
      root,
      leanGroup,
      frontWheel,
      rearWheel,
      x: startX,
      y: 0,
      z: startZ,
      vx: 0,
      vz: 0,
      yaw: Math.PI,
      leanAngle: 0,
      wheelSpin: 0,
      dispose: () => {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
      },
    };
  }

  private buildHelicopter(): HelicopterActor {
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const root = new THREE.Group();
    const tiltGroup = new THREE.Group();
    root.add(tiltGroup);

    const hullMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 0.9,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.42,
    });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
    mats.push(hullMat, accentMat, glassMat, metalMat);

    const cabinGeo = new THREE.BoxGeometry(1.75, 1.35, 3.2);
    const canopyGeo = new THREE.BoxGeometry(1.62, 0.95, 1.35);
    const boomGeo = new THREE.BoxGeometry(0.38, 0.42, 3.4);
    const skidGeo = new THREE.CylinderGeometry(0.06, 0.06, 3.5, 8);
    skidGeo.rotateX(Math.PI / 2);
    const strutGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8);
    const mastGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.5, 10);
    const bladeGeo = new THREE.BoxGeometry(6.8, 0.04, 0.22);
    const tailBladeGeo = new THREE.BoxGeometry(0.04, 1.15, 0.12);
    geos.push(cabinGeo, canopyGeo, boomGeo, skidGeo, strutGeo, mastGeo, bladeGeo, tailBladeGeo);

    const cabin = new THREE.Mesh(cabinGeo, hullMat);
    cabin.position.set(0, 1.25, 0);
    cabin.castShadow = true;
    const canopy = new THREE.Mesh(canopyGeo, glassMat);
    canopy.position.set(0, 1.28, 1.55);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 3.22), accentMat);
    geos.push(stripe.geometry);
    stripe.position.set(0, 0.95, 0);

    const boom = new THREE.Mesh(boomGeo, hullMat);
    boom.position.set(0, 1.38, -2.9);

    [-0.85, 0.85].forEach((sx) => {
      const skid = new THREE.Mesh(skidGeo, metalMat);
      skid.position.set(sx, 0.08, 0.2);
      const st1 = new THREE.Mesh(strutGeo, metalMat);
      st1.position.set(sx * 0.88, 0.38, 0.9);
      const st2 = new THREE.Mesh(strutGeo, metalMat);
      st2.position.set(sx * 0.88, 0.38, -0.7);
      tiltGroup.add(skid, st1, st2);
    });

    const mast = new THREE.Mesh(mastGeo, metalMat);
    mast.position.set(0, 2.15, 0);

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 2.38, 0);
    const b1 = new THREE.Mesh(bladeGeo, metalMat);
    const b2 = new THREE.Mesh(bladeGeo, metalMat);
    b2.rotation.y = Math.PI / 2;
    mainRotor.add(b1, b2);

    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.24, 1.45, -4.45);
    const tb1 = new THREE.Mesh(tailBladeGeo, accentMat);
    const tb2 = new THREE.Mesh(tailBladeGeo, accentMat);
    tb2.rotation.x = Math.PI / 2;
    tailRotor.add(tb1, tb2);

    tiltGroup.add(cabin, canopy, stripe, boom, mast, mainRotor, tailRotor);

    // Park right near Central Plaza so player can walk up and fly immediately!
    const startX = 12;
    const startZ = -18;
    root.position.set(startX, 0, startZ);
    root.rotation.y = Math.PI;

    return {
      root,
      tiltGroup,
      mainRotor,
      tailRotor,
      x: startX,
      y: 0,
      z: startZ,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      rotorSpeed: 1.5,
      dispose: () => {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
      },
    };
  }

  private attachWeaponToCharacter() {
    this.gunGroup = new THREE.Group();
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.88, roughness: 0.24 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.94, roughness: 0.16 });
    const polymerMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78, metalness: 0.12 });
    const sightGlowMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const opticLensMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const tacLightMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });

    // Multi-part Tactical Pistol base
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.125, 0.062), polymerMat);
    grip.position.set(0, -0.055, 0.03);
    grip.rotation.x = 0.18;
    const magBase = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.018, 0.068), gunMetal);
    magBase.position.set(0, -0.118, 0.018);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.21), polymerMat);
    frame.position.set(0, 0.008, 0.105);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 0.052), polymerMat);
    guard.position.set(0, -0.02, 0.085);
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.042, 0.235), gunMetal);
    slide.position.set(0, 0.036, 0.112);
    this.gunBarrelMesh = slide;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.08, 10), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.034, 0.235);

    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.018), sightGlowMat);
    rearSight.position.set(0, 0.062, 0.015);
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.014, 0.016), sightGlowMat);
    frontSight.position.set(0, 0.062, 0.215);

    const tacLight = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.065), polymerMat);
    tacLight.position.set(0, -0.014, 0.165);
    const tacLens = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 8), tacLightMat);
    tacLens.rotation.x = Math.PI / 2;
    tacLens.position.set(0, -0.014, 0.2);

    this.gunGroup.add(grip, magBase, frame, guard, slide, barrel, rearSight, frontSight, tacLight, tacLens);

    // Modular SMG / Tactical Carbine Attachment Assembly (toggled cleanly for 'smg')
    this.smgAttachmentGroup = new THREE.Group();
    const upperShroud = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.068, 0.34), polymerMat);
    upperShroud.position.set(0, 0.036, 0.18);
    const extBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.16, 10), steelMat);
    extBarrel.rotation.x = Math.PI / 2;
    extBarrel.position.set(0, 0.036, 0.38);
    const extMag = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.17, 0.052), gunMetal);
    extMag.position.set(0, -0.085, 0.16);
    extMag.rotation.x = 0.22;
    const stockBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.055, 0.22), polymerMat);
    stockBar.position.set(0, 0.02, -0.11);
    const opticHousing = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.038, 0.085), gunMetal);
    opticHousing.position.set(0, 0.088, 0.12);
    const opticDot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.012), opticLensMat);
    opticDot.position.set(0, 0.088, 0.125);
    this.smgAttachmentGroup.add(upperShroud, extBarrel, extMag, stockBar, opticHousing, opticDot);
    this.smgAttachmentGroup.visible = this.activeWeapon === 'smg';
    this.gunGroup.add(this.smgAttachmentGroup);

    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.94 });
    this.muzzleFlashMesh = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), flashMat);
    this.muzzleFlashMesh.position.set(0, 0.036, 0.31);
    this.muzzleFlashMesh.visible = false;

    this.gunGroup.add(this.muzzleFlashMesh);
    this.gunGroup.position.set(0, -0.44, 0.08);
    this.gunGroup.visible = this.activeWeapon !== 'unarmed';
    this.character.rightArmPivot.add(this.gunGroup);
  }

  private syncCompanionPose(dt: number) {
    if (!this.companionActive || this.insideBuilding) {
      this.companion.root.visible = false;
      return;
    }
    this.companion.root.visible = true;

    if (this.mode === 'driving') {
      if (this.activeTransport === 'car') {
        const passengerOffset = this.vehicle.passengerEyeOffset;
        const px = passengerOffset.x; // -driverX
        const sinY = Math.sin(this.carYaw);
        const cosY = Math.cos(this.carYaw);
        const wx = this.carX + px * cosY + (passengerOffset.z - 0.12) * sinY;
        const wz = this.carZ - px * sinY + (passengerOffset.z - 0.12) * cosY;
        this.companion.root.position.set(wx, this.carY + 0.16, wz);
        this.companion.root.rotation.y = this.carYaw;
        // Seated pose inside front passenger seat
        this.companion.leftLegPivot.rotation.x = -Math.PI * 0.46;
        this.companion.rightLegPivot.rotation.x = -Math.PI * 0.46;
        this.companion.leftArmPivot.rotation.x = -0.35;
        this.companion.rightArmPivot.rotation.x = -0.35;
        this.companion.bodyGroup.position.y = 0;
      } else if (this.activeTransport === 'bike') {
        // Pillion passenger sitting behind rider
        const sinY = Math.sin(this.bike.yaw);
        const cosY = Math.cos(this.bike.yaw);
        this.companion.root.position.set(this.bike.x - sinY * 0.48, this.bike.y + 0.22, this.bike.z - cosY * 0.48);
        this.companion.root.rotation.y = this.bike.yaw;
        this.companion.leftLegPivot.rotation.x = -Math.PI * 0.35;
        this.companion.rightLegPivot.rotation.x = -Math.PI * 0.35;
        this.companion.leftArmPivot.rotation.x = -0.5;
        this.companion.rightArmPivot.rotation.x = -0.5;
      } else {
        // Co-pilot inside Helicopter
        const sinY = Math.sin(this.helicopter.yaw);
        const cosY = Math.cos(this.helicopter.yaw);
        this.companion.root.position.set(
          this.helicopter.x - 0.38 * cosY + 0.45 * sinY,
          this.helicopter.y + 0.55,
          this.helicopter.z + 0.38 * sinY + 0.45 * cosY,
        );
        this.companion.root.rotation.y = this.helicopter.yaw;
        this.companion.leftLegPivot.rotation.x = -Math.PI * 0.44;
        this.companion.rightLegPivot.rotation.x = -Math.PI * 0.44;
      }
      return;
    }

    // Walking companion: follow smoothly beside player
    this.companion.leftLegPivot.rotation.x = 0;
    this.companion.rightLegPivot.rotation.x = 0;
    const goalX = this.playerX - Math.cos(this.playerYaw) * 1.45 - Math.sin(this.playerYaw) * 1.1;
    const goalZ = this.playerZ + Math.sin(this.playerYaw) * 1.45 - Math.cos(this.playerYaw) * 1.1;
    const dx = goalX - this.companionX;
    const dz = goalZ - this.companionZ;
    const dist = Math.hypot(dx, dz);

    let compSpeed = 0;
    if (dist > 14) {
      this.companionX = goalX;
      this.companionZ = goalZ;
    } else if (dist > 0.65) {
      compSpeed = Math.min(8.4, dist * 3.4);
      this.companionX += (dx / dist) * compSpeed * dt;
      this.companionZ += (dz / dist) * compSpeed * dt;
      this.companionYaw = Math.atan2(dx, dz);
    } else {
      this.companionYaw = this.playerYaw;
    }
    const gy = this.getGroundHeight(this.companionX, this.companionZ);
    this.companion.root.position.set(this.companionX, gy, this.companionZ);
    this.companion.root.rotation.y = this.companionYaw;
    this.companion.animateStride(compSpeed, this.elapsed + 0.8, true);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    this.sound.unlock();
    const code = e.code;

    if (!this.heldKeys.has(code)) {
      this.justPressed.add(code);
    }
    this.heldKeys.add(code);

    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') {
      if (this.isPlaying && !this.isPaused) {
        e.preventDefault();
      }
    }

    if (code === 'Escape' && this.isPlaying) {
      this.callbacks.onPauseRequest();
    }
    if ((code === 'KeyN' || code === 'Tab') && this.isPlaying && !this.isPaused) {
      e.preventDefault();
      this.callbacks.onTogglePhone?.();
    }
    if (code === 'KeyU' && this.isPlaying) {
      e.preventDefault();
      this.callbacks.onToggleMap?.();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = () => {
    this.heldKeys.clear();
    this.justPressed.clear();
  };

  private onPointerDown = (e: PointerEvent) => {
    this.sound.unlock();
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl && typeof activeEl.blur === 'function' && activeEl.tagName !== 'INPUT') {
      activeEl.blur();
    }
    this.pointerLockedDrag = true;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.pointerMovedDist = 0;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.pointerLockedDrag) return;
    if (this.showcaseActive) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.pointerMovedDist += Math.hypot(dx, dy);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.showcaseYaw -= dx * 0.008;
      this.showcasePitch = THREE.MathUtils.clamp(this.showcasePitch + dy * 0.004, -0.05, 0.55);
      return;
    }
    if (!this.isPlaying || this.isPaused) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.pointerMovedDist += Math.hypot(dx, dy);
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (this.mode === 'walking') {
      if (this.walkingCameraMode === 'wide_orbit' && !this.isPeekingRoof) {
        this.camOrbitYaw -= dx * 0.007;
        this.camOrbitPitch = THREE.MathUtils.clamp(this.camOrbitPitch + dy * 0.0045, -0.35, 0.65);
      } else {
        this.playerYaw -= dx * 0.006;
        this.camOrbitPitch = THREE.MathUtils.clamp(this.camOrbitPitch - dy * 0.0045, -0.55, 0.45);
      }
    } else {
      this.camOrbitYaw = THREE.MathUtils.clamp(this.camOrbitYaw - dx * 0.006, -1.75, 1.75);
      this.camOrbitPitch = THREE.MathUtils.clamp(this.camOrbitPitch - dy * 0.0045, -0.55, 0.45);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.pointerLockedDrag && this.isPlaying && !this.isPaused && !this.showcaseActive) {
      if (this.pointerMovedDist < 7 && e.button === 0 && this.mode === 'walking' && !this.insideBuilding) {
        this.fireActiveWeapon();
      }
    }
    this.pointerLockedDrag = false;
  };

  private onResize = () => {
    if (this.destroyed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  // Public API
  public setPlaying(playing: boolean) {
    this.isPlaying = playing;
    if (playing) this.sound.unlock();
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
    if (paused) this.heldKeys.clear();
  }

  public setWeather(w: WeatherType) {
    this.weather = w;
    this.showToast(`Atmosphere: ${WEATHER_PRESETS[w].label}`);
  }

  public cycleWeather(): WeatherType {
    const order: WeatherType[] = [
      'sunny_morning',
      'golden_afternoon',
      'overcast_breeze',
      'clear_dusk',
      'heavy_fog',
      'rainstorm',
      'midnight_downpour',
    ];
    const next = order[(order.indexOf(this.weather) + 1) % order.length];
    this.setWeather(next);
    return next;
  }

  public setMusicStation(station: MusicStationId) {
    this.currentStation = station;
    this.sound.setMusicStation(station);
  }

  public cycleMusicStation(): MusicStationId {
    const order: MusicStationId[] = ['bass_phonk', 'synthwave', 'lofi_rain', 'euro_track'];
    const next = order[(order.indexOf(this.currentStation) + 1) % order.length];
    this.setMusicStation(next);
    this.callbacks.onMusicStationChange?.(next);
    this.showToast(`Radio: ${MUSIC_STATIONS[next].label} (${MUSIC_STATIONS[next].genre})`);
    return next;
  }

  public setBassBoost(enabled: boolean) {
    this.bassBoost = enabled;
    this.sound.setBassBoost(enabled);
  }

  public toggleBassBoost(): boolean {
    const next = !this.bassBoost;
    this.setBassBoost(next);
    this.showToast(`Bass Boost: ${next ? 'ON (+11dB Sub)' : 'OFF'}`);
    return next;
  }

  public toggleCompanion() {
    this.companionActive = !this.companionActive;
    this.syncCompanionPose(0);
    this.showToast(
      this.companionActive
        ? `${this.companionName} joined your ride!`
        : `${this.companionName} stepped away for now`,
    );
  }

  public toggleHood() {
    if (this.stolenCar) return;
    this.hoodOpen = !this.hoodOpen;
    this.sound.playDoorToggle();
    this.showToast(this.hoodOpen ? 'Front Hood Opened — Engine Bay Exposed' : 'Front Hood Closed');
  }

  public toggleTrunk() {
    if (this.stolenCar) return;
    this.trunkOpen = !this.trunkOpen;
    this.sound.playDoorToggle();
    this.showToast(this.trunkOpen ? 'Rear Trunk Lid Opened' : 'Rear Trunk Lid Closed');
  }

  public callMechanic() {
    if (this.vehicleHealth >= 98 && !this.isBrokenDown && this.fuel >= 25) {
      this.showToast('Vehicle is already in top mechanical condition!');
      return;
    }
    this.restoreCarBody();
    this.nitro = 100;
    if (this.fuel < 25) {
      this.fuel = 45;
      this.outOfFuel = false;
    }
    this.callbacks.onEarnMoney(-250, 'Mobile Mechanic Dispatch');
    this.sound.playRewardChime();
    this.callbacks.onPhoneNotification?.('Veridia Roadside', 'Mechanic', 'Service truck fixed your engine, reattached body panels & topped off emergency fuel!');
    this.showToast('Mobile Mechanic arrived & rebuilt engine (-$250)! Ready to drive.');
  }

  public toggleRoofPeek() {
    if (this.mode !== 'walking' || this.insideBuilding) {
      this.showToast('Step outside on foot to peek over ledges & rooftops!');
      return;
    }
    this.isPeekingRoof = !this.isPeekingRoof;
    this.showToast(
      this.isPeekingRoof
        ? this.playerY > 3.5
          ? 'Rooftop Ledge Peek ON — Mouse drag to scout Veridia streets below!'
          : 'Corner Peek ON — Press R to exit peek'
        : 'Exited Peek View',
    );
  }

  public useJerryCan() {
    if (this.jerryCans <= 0) {
      this.showToast('No spare Fuel Jerry Cans! Buy one at any Fuel Station or Phone Delivery.');
      return;
    }
    if (this.fuel >= 96) {
      this.showToast('Fuel tank is already nearly full!');
      return;
    }
    this.jerryCans -= 1;
    this.fuel = Math.min(100, this.fuel + 60);
    this.outOfFuel = false;
    this.sound.playFuelPump();
    this.showToast(`Poured Fuel Jerry Can (+60% Fuel, ${this.jerryCans} left)!`);
  }

  public refuelAtStation(customPrice?: number) {
    const missing = Math.max(0, 100 - this.fuel);
    if (missing < 2 && this.nitro >= 98) {
      this.showToast('Tank & Nitro are already full!');
      return;
    }
    const cost = customPrice ?? Math.max(12, Math.round(missing * 2.1));
    this.fuel = 100;
    this.outOfFuel = false;
    this.nitro = 100;
    this.restoreCarBody();
    this.callbacks.onEarnMoney(-cost, 'Fuel Station Refuel');
    this.sound.playFuelPump();
    this.showToast(`Filled 100% Fuel & Nitro (-$${cost})!`);
  }

  public buyJerryCan() {
    if (this.jerryCans >= 3) {
      this.showToast('Trunk can hold up to 3 Fuel Jerry Cans max.');
      return;
    }
    this.jerryCans += 1;
    this.callbacks.onEarnMoney(-120, 'Portable Fuel Jerry Can');
    this.sound.playFuelPump();
    this.showToast(`Bought Spare Fuel Jerry Can (-$120) · Total: ${this.jerryCans}`);
  }

  public buyFoodOrDrink(
    label: string,
    price: number,
    hungerRestore: number,
    thirstRestore: number,
    healthRestore: number,
    staminaRestore: number,
    isDrinkOnly: boolean,
  ) {
    this.hunger = Math.min(100, this.hunger + hungerRestore);
    this.thirst = Math.min(100, this.thirst + thirstRestore);
    this.playerHealth = Math.min(100, this.playerHealth + healthRestore);
    this.stamina = Math.min(100, this.stamina + staminaRestore);
    if (price > 0) this.callbacks.onEarnMoney(-price, label);
    if (isDrinkOnly) this.sound.playWaterDrink();
    else this.sound.playEatMeal();
    this.showToast(`${label}: Hunger ${Math.round(this.hunger)}% · Thirst ${Math.round(this.thirst)}%`);
  }

  public drinkFreeWater() {
    this.thirst = Math.min(100, this.thirst + 45);
    this.playerHealth = Math.min(100, this.playerHealth + 8);
    this.stamina = Math.min(100, this.stamina + 15);
    this.sound.playWaterDrink();
    this.showToast(`Drank Fresh Cold Water (FREE) — Thirst ${Math.round(this.thirst)}%`);
  }

  public deliverOrderFromPhone(order: 'meal' | 'drink' | 'fuel_can' | 'valet') {
    if (order === 'meal') {
      this.buyFoodOrDrink('QuickDelivery Bistro Meal', 32, 80, 35, 25, 25, false);
      this.callbacks.onPhoneNotification?.('QuickDelivery', 'Courier', 'Hot meal delivered right to your location!');
    } else if (order === 'drink') {
      this.buyFoodOrDrink('QuickDelivery Cold Brew & Water', 18, 5, 58, 12, 48, true);
      this.callbacks.onPhoneNotification?.('QuickDelivery', 'Courier', 'Chilled drinks dropped off!');
    } else if (order === 'fuel_can') {
      if (this.jerryCans >= 3) {
        this.useJerryCan();
        return;
      }
      this.jerryCans += 1;
      this.callbacks.onEarnMoney(-145, 'Mobile Fuel Can Delivery');
      this.sound.playFuelPump();
      this.callbacks.onPhoneNotification?.('PetroExpress', 'Fuel Van', 'Delivered emergency 20L Jerry Can!');
      this.showToast('Mobile Fuel Jerry Can Delivered (-$145)!');
    } else if (order === 'valet') {
      this.callbacks.onEarnMoney(-120, 'Valet Car Summon');
      if (this.mode === 'walking' && !this.insideBuilding) {
        this.recallCarNearby();
      } else {
        this.fuel = Math.max(this.fuel, 50);
        this.outOfFuel = false;
        this.showToast('Valet serviced your active car (-$120)!');
      }
      this.callbacks.onPhoneNotification?.('Veridia Valet', 'Driver', 'Your car is parked curbside!');
    }
  }

  public advanceTimeHours(hours: number) {
    this.inGameMinutes += hours * 60;
    while (this.inGameMinutes >= 24 * 60) {
      this.inGameMinutes -= 24 * 60;
      this.inGameDay += 1;
    }
    this.stamina = 100;
    this.playerHealth = Math.min(100, this.playerHealth + 15);
    this.sound.playRewardChime();
    this.showToast(`Rested +${hours}h · ${this.formatClock()}`);
  }

  public captureViewportPhoto(): string | null {
    try {
      this.renderer.render(this.scene, this.camera);
      this.sound.playCameraShutter();
      const url = this.renderer.domElement.toDataURL('image/jpeg', 0.82);
      this.showToast('Photo saved to Smartphone Gallery!');
      return url;
    } catch {
      return null;
    }
  }

  private formatClock(): string {
    const mins = Math.floor(this.inGameMinutes) % (24 * 60);
    const h24 = Math.floor(mins / 60);
    const m = mins % 60;
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
  }

  private getFlameColorHex(): number {
    const choice = this.carUpgrades.exhaustFlameColor ?? 'amber';
    return choice === 'blue' ? 0x38bdf8 : choice === 'violet' ? 0xc084fc : 0xf97316;
  }

  private getTireSmokeColorHex(): number {
    const choice = this.carUpgrades.tireSmokeColor ?? 'white';
    return choice === 'blue'
      ? 0x60a5fa
      : choice === 'crimson'
        ? 0xf87171
        : choice === 'emerald'
          ? 0x34d399
          : 0xe5e7eb;
  }

  public triggerExhaustFireBlast(strength = 1.0) {
    if (this.stolenCar) return;
    this.flameBlastTimer = 0.24 + strength * 0.14;
    this.flameBlastStrength = Math.max(this.flameBlastStrength, strength);
    this.sound.playExhaustFireBlast(strength);

    // Emit additive fire sparks + dark exhaust smoke directly from the silencer pipes
    const sinY = Math.sin(this.carYaw);
    const cosY = Math.cos(this.carYaw);
    const fHex = this.getFlameColorHex();
    const backVx = this.carVx - sinY * (9 + strength * 7);
    const backVz = this.carVz - cosY * (9 + strength * 7);

    for (const tip of this.vehicle.exhaustTipOffsets) {
      const wx = this.carX + tip.x * cosY + tip.z * sinY;
      const wz = this.carZ - tip.x * sinY + tip.z * cosY;
      const wy = this.carY + tip.y;
      for (let k = 0; k < 2; k++) {
        this.weatherSys.spawnExhaustFire(wx, wy, wz, backVx, 0.2, backVz, fHex);
      }
      this.weatherSys.spawnExhaustSmoke(wx, wy, wz, backVx * 0.55, backVz * 0.55, 0.72);
    }
  }

  public setShowcaseMode(
    active: boolean,
    focus: 'overview' | 'wheels' | 'engine' | 'exhaust' = 'overview',
  ) {
    this.showcaseActive = active;
    this.showcaseFocus = focus;
    if (active) {
      this.clearStolenCar();
      this.activeTransport = 'car';
      this.vehicle.root.visible = true;
      if (focus === 'wheels') {
        this.showcaseYaw = 1.32;
        this.showcasePitch = 0.05;
        this.hoodOpen = false;
      } else if (focus === 'engine') {
        this.showcaseYaw = 0.28;
        this.showcasePitch = 0.28;
        this.hoodOpen = true;
      } else if (focus === 'exhaust') {
        this.showcaseYaw = 2.68;
        this.showcasePitch = 0.08;
        this.hoodOpen = false;
        this.triggerExhaustFireBlast(1.15);
      } else {
        this.showcaseYaw = 0.62;
        this.showcasePitch = 0.14;
        this.hoodOpen = false;
      }
    } else {
      this.hoodOpen = false;
    }
  }

  public selectWeapon(w: WeaponId) {
    this.activeWeapon = w;
    if (this.gunGroup) {
      this.gunGroup.visible = w !== 'unarmed';
      if (this.smgAttachmentGroup) {
        this.smgAttachmentGroup.visible = w === 'smg';
      }
      this.muzzleFlashMesh.position.z = w === 'smg' ? 0.45 : 0.31;
      void this.gunBarrelMesh;
    }
    const labels: Record<WeaponId, string> = {
      unarmed: 'Fists / Melee',
      pistol: '9mm Tactical Pistol',
      smg: 'Tactical SMG Carbine',
    };
    this.showToast(`Equipped: ${labels[w]}`);
  }

  private isInsideCamera(mode: CameraMode): boolean {
    return mode === 'cockpit' || mode === 'dash' || mode === 'passenger' || mode === 'rear_cabin';
  }

  private getCameraLabel(mode: CameraMode): string {
    switch (mode) {
      case 'cockpit':
        return 'INSIDE: DRIVER SEAT';
      case 'dash':
        return 'INSIDE: DASHBOARD';
      case 'passenger':
        return 'INSIDE: PASSENGER';
      case 'rear_cabin':
        return 'INSIDE: BACKSEAT';
      case 'bumper':
        return 'BUMPER CAM';
      default:
        return mode.toUpperCase();
    }
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.camOrbitYaw = 0;
    this.camOrbitPitch = 0;
    this.updateCockpitVisibility();
    this.showToast(`Camera: ${this.getCameraLabel(mode)}`);
  }

  public cycleWalkingCamera() {
    const order: WalkingCameraMode[] = ['third_person', 'wide_orbit', 'first_person'];
    const next = order[(order.indexOf(this.walkingCameraMode) + 1) % order.length];
    this.walkingCameraMode = next;
    this.camOrbitYaw = 0;
    this.camOrbitPitch = 0;
    const labels: Record<WalkingCameraMode, string> = {
      third_person: 'OUTSIDE PLAYER (CLOSE)',
      wide_orbit: 'OUTSIDE PLAYER (360 ORBIT)',
      first_person: 'FIRST PERSON POV',
    };
    this.showToast(`Foot Camera: ${labels[next]}`);
  }

  public cycleCamera() {
    if (this.mode === 'walking') {
      this.cycleWalkingCamera();
      return;
    }
    const order: CameraMode[] = [
      'chase',
      'drift',
      'cockpit',
      'dash',
      'passenger',
      'rear_cabin',
      'hood',
      'bumper',
      'cinematic',
    ];
    const next = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    this.setCameraMode(next);
  }

  public cycleInsideAngle() {
    const insideOrder: CameraMode[] = ['cockpit', 'dash', 'passenger', 'rear_cabin'];
    const idx = insideOrder.indexOf(this.cameraMode);
    const next = idx >= 0 ? insideOrder[(idx + 1) % insideOrder.length] : 'cockpit';
    this.setCameraMode(next);
  }

  public toggleInsideCar() {
    const next: CameraMode = this.isInsideCamera(this.cameraMode) ? 'chase' : 'cockpit';
    this.setCameraMode(next);
  }

  private updateCockpitVisibility() {
    if (!this.vehicle) return;
    const inCockpit =
      this.mode === 'driving' &&
      this.activeTransport === 'car' &&
      !this.stolenCar &&
      this.isInsideCamera(this.cameraMode);
    this.vehicle.cabinGlassMesh.visible = !inCockpit;
    const wMat = this.vehicle.windshieldMesh.material as THREE.MeshPhysicalMaterial;
    wMat.opacity = inCockpit ? 0.12 : this.carUpgrades.windowTint;
  }

  public setTransmissionMode(mode: TransmissionMode) {
    if (this.transmissionMode === mode) return;
    this.transmissionMode = mode;
    if (mode === 'manual') {
      this.manualGear = Math.max(1, this.autoGear);
    }
    this.sound.playGearShift(true, this.carUpgrades.turboLevel > 0);
    this.showToast(`Transmission: ${mode === 'manual' ? 'MANUAL (Z/X Gears)' : 'AUTOMATIC'}`);
  }

  public toggleTransmissionMode(): TransmissionMode {
    const next: TransmissionMode = this.transmissionMode === 'auto' ? 'manual' : 'auto';
    this.setTransmissionMode(next);
    return next;
  }

  public shiftUp() {
    if (this.mode !== 'driving') return;
    if (this.transmissionMode !== 'manual') this.setTransmissionMode('manual');
    if (this.manualGear < 7) {
      this.manualGear += 1;
      this.sound.playGearShift(true, this.carUpgrades.turboLevel > 0);
    }
  }

  public shiftDown() {
    if (this.mode !== 'driving') return;
    if (this.transmissionMode !== 'manual') this.setTransmissionMode('manual');
    if (this.manualGear > -1) {
      this.manualGear -= 1;
      this.sound.playGearShift(false, this.carUpgrades.turboLevel > 0);
    }
  }

  public toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
    const spotInt = this.headlightsOn && !this.isSoftwareGl ? 36 : 0;
    this.vehicle.headlightLeft.intensity = spotInt;
    this.vehicle.headlightRight.intensity = spotInt;
    this.vehicle.headlightMat.emissiveIntensity = this.headlightsOn ? 2.4 : 0.2;
  }

  public updateVehicle(modelId: CarModelId, upgrades: CarUpgrades) {
    this.carModelId = modelId;
    this.carUpgrades = upgrades;
    this.clearStolenCar();
    this.vehicleHealth = 100;
    this.isBrokenDown = false;

    this.scene.remove(this.vehicle.root);
    this.vehicle.dispose();

    this.vehicle = buildVehicle(modelId, upgrades, this.textures, !this.isSoftwareGl);
    this.vehicle.root.position.set(this.carX, this.carY, this.carZ);
    this.vehicle.root.rotation.y = this.carYaw;
    const spotInt = this.headlightsOn && !this.isSoftwareGl ? 36 : 0;
    this.vehicle.headlightLeft.intensity = spotInt;
    this.vehicle.headlightRight.intensity = spotInt;
    this.scene.add(this.vehicle.root);
    this.updateCockpitVisibility();
  }

  public updateCharacter(config: CharacterConfig) {
    this.charConfig = config;
    const wasVisible = this.character.root.visible;
    this.scene.remove(this.character.root);
    this.character.dispose();

    this.character = buildCharacter(config, this.textures);
    this.character.root.visible = wasVisible;
    this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.character.root.rotation.y = this.playerYaw;
    this.attachWeaponToCharacter();
    this.scene.add(this.character.root);
  }

  private clearStolenCar() {
    if (this.stolenCar) {
      this.scene.remove(this.stolenCar.root);
      this.stolenCar.dispose();
      this.stolenCar = null;
      this.vehicle.root.visible = true;
    }
  }

  private spawnStolenCarMesh(label: string, isPolice: boolean, bodyHex: number) {
    this.clearStolenCar();
    this.vehicle.root.visible = false;

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const root = new THREE.Group();
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: bodyHex,
      map: this.textures.carMetallicFlakeMap,
      roughness: 0.24,
      metalness: 0.72,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const cabinMat = new THREE.MeshStandardMaterial({ color: isPolice ? 0xf8fafc : 0x111827, roughness: 0.25 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.72,
    });
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.tireTreadMap,
      roughness: 0.85,
    });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.22 });
    const grilleMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      map: this.textures.grilleMeshMap,
      metalness: 0.7,
      roughness: 0.35,
    });
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    mats.push(bodyMat, cabinMat, glassMat, wheelMat, rimMat, grilleMat, hlMat, tlMat);

    const bGeo = new THREE.BoxGeometry(1.94, 0.72, 4.48);
    const cGeo = new THREE.BoxGeometry(1.58, 0.56, 2.18);
    const wsGeo = new THREE.PlaneGeometry(1.48, 0.52);
    const wGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 14);
    wGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.26, 12);
    rimGeo.rotateZ(Math.PI / 2);
    const grilleGeo = new THREE.BoxGeometry(1.15, 0.26, 0.08);
    const lampGeo = new THREE.BoxGeometry(0.34, 0.14, 0.08);
    const mirrorGeo = new THREE.BoxGeometry(0.18, 0.1, 0.14);
    geos.push(bGeo, cGeo, wsGeo, wGeo, rimGeo, grilleGeo, lampGeo, mirrorGeo);

    const body = new THREE.Mesh(bGeo, bodyMat);
    body.position.y = 0.58;
    body.castShadow = true;
    const cabin = new THREE.Mesh(cGeo, cabinMat);
    cabin.position.set(0, 1.2, -0.18);
    cabin.castShadow = true;

    const windshield = new THREE.Mesh(wsGeo, glassMat);
    windshield.position.set(0, 1.2, 0.92);
    windshield.rotation.x = -0.35;

    const grille = new THREE.Mesh(grilleGeo, grilleMat);
    grille.position.set(0, 0.54, 2.25);

    const mirrorL = new THREE.Mesh(mirrorGeo, bodyMat);
    mirrorL.position.set(-1.04, 0.98, 0.62);
    const mirrorR = new THREE.Mesh(mirrorGeo, bodyMat);
    mirrorR.position.set(1.04, 0.98, 0.62);

    const hlL = new THREE.Mesh(lampGeo, hlMat);
    hlL.position.set(-0.68, 0.62, 2.24);
    const hlR = new THREE.Mesh(lampGeo, hlMat);
    hlR.position.set(0.68, 0.62, 2.24);
    const tlL = new THREE.Mesh(lampGeo, tlMat);
    tlL.position.set(-0.68, 0.64, -2.24);
    const tlR = new THREE.Mesh(lampGeo, tlMat);
    tlR.position.set(0.68, 0.64, -2.24);

    root.add(body, cabin, windshield, grille, mirrorL, mirrorR, hlL, hlR, tlL, tlR);

    if (isPolice || label.includes('Taxi')) {
      const doorTex = isPolice ? this.textures.policeDoorMap : this.textures.taxiDoorMap;
      const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.32, metalness: 0.35 });
      const doorGeo = new THREE.PlaneGeometry(1.55, 0.56);
      geos.push(doorGeo);
      mats.push(doorMat);
      const dLeft = new THREE.Mesh(doorGeo, doorMat);
      dLeft.position.set(-0.98, 0.62, -0.05);
      dLeft.rotation.y = -Math.PI / 2;
      const dRight = new THREE.Mesh(doorGeo, doorMat);
      dRight.position.set(0.98, 0.62, -0.05);
      dRight.rotation.y = Math.PI / 2;
      root.add(dLeft, dRight);
    }

    [
      [-0.94, 0.35, 1.38],
      [0.94, 0.35, 1.38],
      [-0.94, 0.35, -1.38],
      [0.94, 0.35, -1.38],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wGeo, wheelMat);
      w.position.set(wx, wy, wz);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.set(wx, wy, wz);
      root.add(w, r);
    });

    let redBar: THREE.Mesh | undefined;
    let blueBar: THREE.Mesh | undefined;
    if (isPolice) {
      const lbGeo = new THREE.BoxGeometry(0.52, 0.14, 0.22);
      const rMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 3 });
      const bMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 3 });
      geos.push(lbGeo);
      mats.push(rMat, bMat);
      redBar = new THREE.Mesh(lbGeo, rMat);
      redBar.position.set(-0.3, 1.54, -0.15);
      blueBar = new THREE.Mesh(lbGeo, bMat);
      blueBar.position.set(0.3, 1.54, -0.15);
      root.add(redBar, blueBar);
    } else if (label.includes('Taxi')) {
      const tGeo = new THREE.BoxGeometry(0.6, 0.16, 0.28);
      const tMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      geos.push(tGeo);
      mats.push(tMat);
      const sign = new THREE.Mesh(tGeo, tMat);
      sign.position.set(0, 1.54, 0.1);
      root.add(sign);
    }

    root.position.set(this.carX, this.carY, this.carZ);
    root.rotation.y = this.carYaw;
    this.scene.add(root);

    this.stolenCar = {
      root,
      redBar,
      blueBar,
      label,
      isPolice,
      dispose: () => {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
      },
    };
  }

  private findHijackableVehicle(): {
    type: 'traffic' | 'police' | 'stranded';
    index: number;
    label: string;
    dist: number;
  } | null {
    if (this.mode !== 'walking' || this.insideBuilding) return null;
    let best: { type: 'traffic' | 'police' | 'stranded'; index: number; label: string; dist: number } | null = null;
    let bestDist = 7.2;

    this.city.trafficCars.forEach((tc, idx) => {
      if (tc.destroyedTimer > 0) return;
      const d = Math.hypot(this.playerX - tc.x, this.playerZ - tc.z);
      if (d < bestDist) {
        bestDist = d;
        const name =
          tc.variant === 'taxi'
            ? 'City Yellow Taxi'
            : tc.variant === 'suv'
              ? 'Urban SUV'
              : tc.variant === 'van'
                ? 'Cargo Van'
                : 'Street Sedan';
        best = { type: 'traffic', index: idx, label: name, dist: d };
      }
    });

    this.city.policeCars.forEach((pc, idx) => {
      if (pc.destroyedTimer > 0) return;
      const d = Math.hypot(this.playerX - pc.x, this.playerZ - pc.z);
      if (d < bestDist) {
        bestDist = d;
        best = { type: 'police', index: idx, label: 'Veridia Police Cruiser', dist: d };
      }
    });

    this.city.strandedMotorists.forEach((sm, idx) => {
      if (!sm.carGroup.visible) return;
      const d = Math.hypot(this.playerX - sm.x, this.playerZ - sm.z);
      if (d < bestDist) {
        bestDist = d;
        best = { type: 'stranded', index: idx, label: `${sm.driverName}'s Sedan`, dist: d };
      }
    });

    return best;
  }

  private yankPlayerOutOfStolenCar(driverName: string, isPolice: boolean, carLabel: string) {
    if (this.mode !== 'driving' || !this.stolenCar) return;
    this.mode = 'walking';
    this.carVx = Math.sin(this.carYaw) * 1.2;
    this.carVz = Math.cos(this.carYaw) * 1.2;
    this.playerX = this.carX + Math.cos(this.carYaw) * 2.2;
    this.playerZ = this.carZ - Math.sin(this.carYaw) * 2.2;
    this.playerY = this.getGroundHeight(this.playerX, this.playerZ, 0) + 0.35;
    this.playerVy = 3.4;
    this.isGrounded = false;
    this.playerYaw = Math.atan2(this.carX - this.playerX, this.carZ - this.playerZ);
    this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.character.root.visible = true;
    this.sound.playDoorToggle();
    this.sound.playMeleeHit();
    this.syncCompanionPose(0);
    this.damagePlayer(isPolice ? 16 : 12, driverName);
    this.npcDialogue = {
      speaker: `${driverName} (Furious Owner)`,
      text: `Get out of my ${carLabel}! Nobody snatches my ride!`,
    };
    this.npcDialogueTimer = 4.5;
    this.showToast(`${driverName} yanked the door open & THREW YOU OUT!`);
  }

  public toggleExitOrEnterCar() {
    if (this.insideBuilding) {
      this.showToast('Step outside the building door [E] first!');
      return;
    }

    if (this.mode === 'driving') {
      const speed =
        this.activeTransport === 'car'
          ? Math.hypot(this.carVx, this.carVz)
          : this.activeTransport === 'bike'
            ? Math.hypot(this.bike.vx, this.bike.vz)
            : Math.hypot(this.helicopter.vx, this.helicopter.vz);

      if (this.activeTransport === 'heli' && this.helicopter.y > 2.2) {
        this.showToast('Land the Helicopter closer to the ground to exit!');
        return;
      }
      if (speed > 9.5) {
        this.showToast('Slow down below 34 km/h to exit safely');
        return;
      }

      const curX =
        this.activeTransport === 'car'
          ? this.carX
          : this.activeTransport === 'bike'
            ? this.bike.x
            : this.helicopter.x;
      const curZ =
        this.activeTransport === 'car'
          ? this.carZ
          : this.activeTransport === 'bike'
            ? this.bike.z
            : this.helicopter.z;
      const curYaw =
        this.activeTransport === 'car'
          ? this.carYaw
          : this.activeTransport === 'bike'
            ? this.bike.yaw
            : this.helicopter.yaw;

      this.mode = 'walking';
      this.carVx = 0;
      this.carVz = 0;
      this.bike.vx = 0;
      this.bike.vz = 0;
      this.helicopter.vx = 0;
      this.helicopter.vz = 0;
      this.throttleSmooth = 0;
      this.steerSmooth = 0;

      this.playerX = curX + Math.cos(curYaw) * 2.1;
      this.playerZ = curZ - Math.sin(curYaw) * 2.1;
      this.playerY = this.getGroundHeight(this.playerX, this.playerZ);
      this.playerYaw = curYaw;
      this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
      this.character.root.visible = true;
      this.updateCockpitVisibility();
      this.sound.playDoorToggle();
      this.syncCompanionPose(0);
      this.showToast('On Foot — Press F near your Car, Superbike, Helicopter, or ANY NPC Car!');
      return;
    }

    // Walking -> Priority 1: Nearby Helicopter
    if (Math.hypot(this.playerX - this.helicopter.x, this.playerZ - this.helicopter.z) <= 4.8) {
      this.mode = 'driving';
      this.activeTransport = 'heli';
      this.character.root.visible = false;
      this.sound.playDoorToggle();
      this.syncCompanionPose(0);
      this.showToast('Piloting AeroMed Helicopter — Space: Ascend · Q: Descend · WASD: Fly');
      return;
    }

    // Priority 2: Nearby Sport Superbike
    if (Math.hypot(this.playerX - this.bike.x, this.playerZ - this.bike.z) <= 3.6) {
      this.mode = 'driving';
      this.activeTransport = 'bike';
      this.character.root.visible = true; // rider visible on the bike!
      this.sound.playDoorToggle();
      this.syncCompanionPose(0);
      this.showToast('Riding Apex V4 Superbike — Lean into corners with A/D!');
      return;
    }

    // Priority 3: Nearby Hijackable Traffic, Police Cruiser, or Stranded Motorist Car
    const hijack = this.findHijackableVehicle();
    const distPersonal = Math.hypot(this.playerX - this.carX, this.playerZ - this.carZ);
    if (hijack && (distPersonal > 4.2 || hijack.dist <= distPersonal + 0.85)) {
      let colorHex = 0x64748b;
      let driverName = '';
      let isPolice = false;
      if (hijack.type === 'traffic') {
        const tc = this.city.trafficCars[hijack.index];
        this.carX = tc.x;
        this.carZ = tc.z;
        this.carY = 0;
        this.carYaw = tc.yaw;
        this.carVx = 0;
        this.carVz = 0;
        colorHex = tc.variant === 'taxi' ? 0xeab308 : tc.variant === 'suv' ? 0x334155 : 0x64748b;
        this.spawnStolenCarMesh(hijack.label, false, colorHex);
        // Relocate the traffic AI car cleanly far away
        tc.z = -430;
        tc.x = ROAD_CENTERS[hijack.index % ROAD_CENTERS.length] - 4.8;
        this.addWantedStars(1, 'Grand Theft Auto reported!');
      } else if (hijack.type === 'police') {
        const pc = this.city.policeCars[hijack.index];
        isPolice = true;
        colorHex = 0x0f172a;
        this.carX = pc.x;
        this.carZ = pc.z;
        this.carY = 0;
        this.carYaw = pc.yaw;
        this.carVx = 0;
        this.carVz = 0;
        this.spawnStolenCarMesh('Veridia Police Cruiser', true, 0x0f172a);
        pc.z = 410;
        this.addWantedStars(2, 'Police Cruiser Hijacked!');
      } else {
        const sm = this.city.strandedMotorists[hijack.index];
        driverName = sm.driverName;
        colorHex = 0x0284c7;
        this.carX = sm.x;
        this.carZ = sm.z;
        this.carY = 0;
        this.carYaw = sm.yaw;
        this.carVx = 0;
        this.carVz = 0;
        this.spawnStolenCarMesh(hijack.label, false, colorHex);
        sm.carGroup.visible = false;
        sm.driverBuilt.root.visible = false;
        sm.fixed = true;
        sm.driveStage = 'driving';
        sm.respawnTimer = 32;
        this.addWantedStars(1, 'Motorist Car Snatched!');
      }

      // Eject the angry driver onto the street so they chase, fight, & throw you out if you don't speed off!
      const ejected = this.city.spawnEjectedDriver(
        this.carX,
        this.carZ,
        this.carYaw,
        driverName,
        hijack.label,
        isPolice,
        colorHex,
      );
      this.npcDialogue = {
        speaker: `${ejected.name} (Ejected Driver)`,
        text: isPolice
          ? 'Step out of the patrol cruiser RIGHT NOW!'
          : `Hey! Give back my ${hijack.label}!!`,
      };
      this.npcDialogueTimer = 4.5;

      this.activeTransport = 'car';
      this.vehicleHealth = 100;
      this.isBrokenDown = false;
      this.outOfFuel = false;
      this.fuel = Math.max(this.fuel, 55);
      this.mode = 'driving';
      this.character.root.visible = false;
      this.sound.playDoorToggle();
      this.syncCompanionPose(0);
      this.showToast(`Snatched ${hijack.label}! Hit gas [W] fast before ${ejected.name} pulls you out!`);
      return;
    }

    // Priority 4: Personal / Active Car
    if (distPersonal <= 5.6) {
      this.activeTransport = 'car';
      this.mode = 'driving';
      this.character.root.visible = false;
      this.updateCockpitVisibility();
      this.sound.playDoorToggle();
      this.syncCompanionPose(0);
      this.showToast(
        `Entered ${this.stolenCar ? this.stolenCar.label : CAR_CATALOG[this.carModelId].name}`,
      );
      return;
    }

    this.showToast('Walk closer to a Car, Taxi, Police Cruiser, Bike, or Helicopter (F)');
  }

  public recallCarNearby() {
    if (this.insideBuilding) return;
    if (this.mode === 'driving') return;
    this.clearStolenCar();
    this.activeTransport = 'car';
    this.carX = this.playerX + Math.cos(this.playerYaw) * 3.8;
    this.carZ = this.playerZ - Math.sin(this.playerYaw) * 3.8;
    this.carY = 0;
    this.carYaw = this.playerYaw;
    this.carVx = 0;
    this.carVz = 0;
    this.resolveColliderPush(this.carX, this.carZ, 2.2, (nx, nz) => {
      this.carX = nx;
      this.carZ = nz;
    });
    this.vehicle.root.position.set(this.carX, 0, this.carZ);
    this.vehicle.root.rotation.y = this.carYaw;
    this.sound.playHorn();
    this.showToast(`${CAR_CATALOG[this.carModelId].name} delivered nearby!`);
  }

  private restoreCarBody() {
    this.vehicleHealth = 100;
    this.isBrokenDown = false;
    this.hoodOpen = false;
    if (this.vehicle) {
      for (const p of this.vehicle.damageableParts) {
        p.detached = false;
        p.mesh.visible = true;
      }
    }
  }

  private healPlayerAndClearHeat(clearWanted = true) {
    this.stamina = 100;
    this.playerHealth = 100;
    if (clearWanted) {
      this.wantedStars = 0;
      this.wantedEvadeTimer = 0;
      this.arrestProgress = 0;
    }
    this.sound.playRewardChime();
  }

  public repairVehicleAndClearHeat(clearWanted = true) {
    this.restoreCarBody();
    this.nitro = 100;
    this.healPlayerAndClearHeat(clearWanted);
  }

  public refillKioskBoost() {
    this.nitro = 100;
    this.stamina = 100;
    this.thirst = Math.min(100, this.thirst + 35);
    this.sound.playWaterDrink();
    this.showToast('Espresso Boost: Nitro, Stamina & Thirst Up + $250!');
  }

  public startQuest(questId: string) {
    const q = QUEST_CATALOG.find((item) => item.id === questId);
    if (!q) return;

    this.activeQuestDef = q;
    this.stuntWasAirborne = false;
    this.stuntCooldown = 0;

    let firstX = q.checkpoints[0].x;
    let firstZ = q.checkpoints[0].z;
    let hintLabel = q.checkpoints[0].label ?? q.title;

    if (q.type === 'bounty_hunt') {
      // Refresh all armed enforcers and point to the closest one
      let bestDist = Infinity;
      for (const npc of this.city.pedestrians) {
        if (npc.hasGun) {
          npc.knockedTimer = 0;
          npc.hp = npc.maxHp;
          npc.aggroTimer = 60;
          const d = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
          if (d < bestDist) {
            bestDist = d;
            firstX = npc.x;
            firstZ = npc.z;
            hintLabel = `Eliminate ${npc.name} (${npc.role})`;
          }
        }
      }
    } else if (q.type === 'mechanic_rush') {
      let bestDist = Infinity;
      for (const sm of this.city.strandedMotorists) {
        if (sm.fixed) {
          sm.fixed = false;
          sm.driveStage = 'broken';
          sm.x = sm.homeX;
          sm.z = sm.homeZ;
          sm.carGroup.visible = true;
          sm.carGroup.position.set(sm.x, 0, sm.z);
          sm.driverBuilt.root.visible = true;
        }
        const d = Math.hypot(sm.x - this.playerX, sm.z - this.playerZ);
        if (d < bestDist) {
          bestDist = d;
          firstX = sm.x;
          firstZ = sm.z;
          hintLabel = `Fix ${sm.driverName}'s Car [E]`;
        }
      }
    } else if (q.type === 'heli_airlift') {
      firstX = this.helicopter.x;
      firstZ = this.helicopter.z;
      hintLabel = this.activeTransport === 'heli' ? q.checkpoints[0].label ?? 'Skyview Rooftop' : 'Board AeroMed Helicopter [F]';
    } else if (q.type === 'carjack_delivery') {
      hintLabel = this.stolenCar ? 'Deliver Stolen Car to Kurogane Dock' : 'Snatch [F] any NPC Traffic/Police Car';
    }

    this.activeQuest = {
      questId: q.id,
      title: q.title,
      type: q.type,
      checkpointIndex: 0,
      totalCheckpoints: q.checkpoints.length,
      timeRemaining: q.timeLimitSec,
      progressValue: 0,
      targetValue: q.targetCount ?? q.targetScore ?? q.targetSpeedKmh ?? q.checkpoints.length,
      targetX: firstX,
      targetZ: firstZ,
      hintLabel,
    };

    this.city.questBeacon.position.set(firstX, 0, firstZ);
    this.city.questBeacon.visible = true;
    this.waypointTarget = null;
    this.showToast(`Mission Started: ${q.title}`);
  }

  public cancelQuest() {
    this.activeQuest = null;
    this.activeQuestDef = null;
    this.city.questBeacon.visible = false;
    this.showToast('Quest cancelled');
  }

  public setWaypoint(x: number, z: number, label: string) {
    this.waypointTarget = { x, z, label };
    if (!this.activeQuest) {
      this.city.questBeacon.position.set(x, 0, z);
      this.city.questBeacon.visible = true;
    }
    this.showToast(`GPS Waypoint set: ${label}`);
  }

  public syncCollectedBriefcases(ids: string[]) {
    this.collectedBriefcases = new Set(ids);
  }

  public showToast(msg: string) {
    this.toastMessage = msg;
    this.toastTimer = 3.6;
  }

  private addWantedStars(stars: number, reason: string) {
    const prev = this.wantedStars;
    this.wantedStars = Math.min(3, Math.max(this.wantedStars, stars));
    if (stars > 0 && prev < 3 && this.wantedStars === prev) {
      this.wantedStars = Math.min(3, prev + 1);
    }
    this.wantedEvadeTimer = 0;
    if (this.wantedStars > prev) {
      this.showToast(`WANTED ${'★'.repeat(this.wantedStars)} — ${reason}`);
    }
  }

  private enterInterior(interiorId: InteriorId, streetX: number, streetZ: number) {
    if (this.mode === 'driving') {
      this.carVx = 0;
      this.carVz = 0;
    }
    this.outdoorReturnX = streetX;
    this.outdoorReturnZ = streetZ;

    if (this.currentInterior) {
      this.scene.remove(this.currentInterior.root);
      this.currentInterior.dispose();
    }

    this.currentInterior = buildInteriorStage(interiorId, this.textures);
    this.scene.add(this.currentInterior.root);
    this.insideBuilding = interiorId;
    this.mode = 'walking';
    this.playerX = this.currentInterior.spawnX;
    this.playerZ = this.currentInterior.spawnZ;
    this.playerY = 0;
    this.playerYaw = Math.PI;
    this.character.root.visible = true;
    this.character.root.position.set(this.playerX, 0, this.playerZ);
    this.syncCompanionPose(0);
    this.sound.playDoorToggle();
    this.showToast(`Entered ${interiorId.toUpperCase()} — Walk around and press E at desks`);
  }

  private exitInterior() {
    if (!this.currentInterior) return;
    this.scene.remove(this.currentInterior.root);
    this.currentInterior.dispose();
    this.currentInterior = null;
    this.insideBuilding = null;

    this.playerX = this.outdoorReturnX;
    this.playerZ = this.outdoorReturnZ;
    this.playerY = this.getGroundHeight(this.playerX, this.playerZ);
    this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.sound.playDoorToggle();
    this.syncCompanionPose(0);
    this.showToast('Stepped back outside onto Veridia streets');
  }

  private damagePlayer(amount: number, attackerName: string) {
    if (this.insideBuilding || this.playerHealth <= 0) return;
    this.playerHealth = Math.max(0, this.playerHealth - amount);
    this.hurtFlashTimer = 0.44;
    this.camShake = Math.max(this.camShake, 0.38);
    this.sound.playPlayerHurt();
    this.weatherSys.spawnBloodSplatter(
      this.playerX,
      this.playerY + 1.15,
      this.playerZ,
      -Math.sin(this.playerYaw),
      -Math.cos(this.playerYaw),
      12,
    );
    this.weatherSys.spawnBloodPool(this.playerX, this.playerZ, 0.9, Math.max(0.032, this.playerY + 0.03));
    this.showToast(`${attackerName} hit you! (-${amount} HP · ${Math.round(this.playerHealth)}%)`);

    if (this.playerHealth <= 0) {
      this.playerHealth = 100;
      this.hunger = 85;
      this.thirst = 85;
      this.stamina = 100;
      this.wantedStars = 0;
      this.wantedEvadeTimer = 0;
      this.arrestProgress = 0;
      this.isPeekingRoof = false;
      this.mode = 'walking';
      this.playerX = 132;
      this.playerZ = 186;
      this.playerY = this.getGroundHeight(132, 186, 0);
      this.playerVy = 0;
      this.character.root.visible = true;
      this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
      this.callbacks.onEarnMoney(-400, 'St. Jude Hospital ER Triage');
      this.callbacks.onPhoneNotification?.(
        'St. Jude Medical',
        'ER Dispatch',
        'You were treated in the ER after blacking out (-$400 bill). Rest up & stay hydrated!',
      );
      this.showToast('Downed! Paramedics treated you at St. Jude Hospital (-$400).');
    }
  }

  public fireActiveWeapon() {
    if (this.mode !== 'walking' || this.insideBuilding || this.fireCooldown > 0) return;

    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);

    if (this.activeWeapon === 'unarmed') {
      this.fireCooldown = 0.42;
      this.meleeAnimTimer = 0.28;
      this.sound.playMeleeHit();
      const alertedMelee = this.city.alertNearbyPeople(this.playerX, this.playerZ, 18);
      if (alertedMelee.copsAlerted > 0 && this.wantedStars === 0) {
        this.addWantedStars(1, 'Officer Witnessed Assault!');
      }

      // Melee check in front of player (range 3.1m) -> hits NPCs, Police Officers, Stranded Drivers, & Parked Car
      for (const npc of this.city.pedestrians) {
        if (npc.knockedTimer > 0) continue;
        const dx = npc.x - this.playerX;
        const dz = npc.z - this.playerZ;
        const dist = Math.hypot(dx, dz);
        if (dist < 3.1 && Math.abs(npc.y - this.playerY) < 2.8 && dx * fwdX + dz * fwdZ > -0.25) {
          npc.hp -= 45;
          npc.vx = fwdX * 7.5;
          npc.vz = fwdZ * 7.5;
          this.weatherSys.spawnBloodSplatter(npc.x, npc.y + 1.2, npc.z, fwdX, fwdZ, 14);
          this.weatherSys.spawnBloodPool(npc.x, npc.z, 0.95);
          if (npc.hp <= 0) {
            npc.knockedTimer = 3.6;
            npc.vy = 4.4;
            this.showToast(`Knocked ${npc.name} down!`);
          } else {
            npc.x += fwdX * 0.9;
            npc.z += fwdZ * 0.9;
            if (npc.personality !== 'timid') {
              npc.aggroTimer = 15;
              this.npcDialogue = {
                speaker: `${npc.name} (${npc.role})`,
                text: 'Wrong person to swing on — watch this!',
              };
              this.npcDialogueTimer = 3.5;
              this.showToast(`${npc.name} is fighting back!`);
            } else {
              npc.knockedTimer = 2.6;
              npc.vy = 3.2;
            }
          }
          this.addWantedStars(1, 'Street Fight!');
        }
      }

      for (const off of this.city.policeOfficers) {
        if (!off.active || off.knockedTimer > 0) continue;
        const dx = off.x - this.playerX;
        const dz = off.z - this.playerZ;
        if (Math.hypot(dx, dz) < 3.1 && dx * fwdX + dz * fwdZ > -0.25) {
          off.hp -= 45;
          off.vx = fwdX * 7.5;
          off.vz = fwdZ * 7.5;
          this.weatherSys.spawnBloodSplatter(off.x, off.y + 1.2, off.z, fwdX, fwdZ, 15);
          this.weatherSys.spawnBloodPool(off.x, off.z, 1.0);
          if (off.hp <= 0) {
            off.knockedTimer = 4.2;
            off.vy = 4.5;
          }
          this.addWantedStars(3, 'Assaulted Police Officer!');
        }
      }

      for (const sm of this.city.strandedMotorists) {
        if (sm.fixed || sm.knockedTimer > 0) continue;
        const driverX = sm.x + Math.sin(sm.yaw) * 2.8 + 0.9;
        const driverZ = sm.z + Math.cos(sm.yaw) * 2.8;
        if (Math.hypot(driverX - this.playerX, driverZ - this.playerZ) < 3.0) {
          sm.knockedTimer = 3.0;
          this.weatherSys.spawnBloodSplatter(driverX, 1.2, driverZ, fwdX, fwdZ, 12);
          this.weatherSys.spawnBloodPool(driverX, driverZ, 0.85);
          this.addWantedStars(1, 'Assaulted Motorist!');
          this.showToast(`Punched ${sm.driverName}!`);
        }
      }

      for (const ed of this.city.ejectedDrivers) {
        if (ed.hp <= 0) continue;
        const dx = ed.x - this.playerX;
        const dz = ed.z - this.playerZ;
        if (Math.hypot(dx, dz) < 3.2 && dx * fwdX + dz * fwdZ > -0.25) {
          ed.hp -= 45;
          ed.vx = fwdX * 8.0;
          ed.vz = fwdZ * 8.0;
          this.weatherSys.spawnBloodSplatter(ed.x, ed.y + 1.2, ed.z, fwdX, fwdZ, 15);
          this.weatherSys.spawnBloodPool(ed.x, ed.z, 0.95);
          if (ed.hp <= 0) {
            ed.knockedTimer = 3.2;
            ed.vy = 4.4;
            this.showToast(`Knocked out ${ed.name}!`);
          }
        }
      }

      if (!this.stolenCar && Math.hypot(this.carX - this.playerX, this.carZ - this.playerZ) < 3.5) {
        this.sound.playImpact(0.3);
        this.chassisJounceVel -= 0.25;
        this.damagePlayerVehicle(8, fwdX, fwdZ);
      }

      for (const dp of this.city.destructibles) {
        if (dp.broken) continue;
        if (Math.hypot(dp.x - this.playerX, dp.z - this.playerZ) < 2.6) {
          this.smashProp(dp, fwdX * 8, fwdZ * 8);
        }
      }
      return;
    }

    const isSmg = this.activeWeapon === 'smg';
    this.fireCooldown = isSmg ? 0.13 : 0.32;
    this.recoilKick = isSmg ? 0.14 : 0.22;
    this.sound.playGunshot(isSmg);
    this.camShake = Math.max(this.camShake, isSmg ? 0.08 : 0.12);

    this.muzzleFlashMesh.visible = true;
    this.tracerTimer = 0.08;

    // Alert nearby citizens (panic sprint!) & armed enforcers/cops within 32m
    const alerted = this.city.alertNearbyPeople(this.playerX, this.playerZ, 32);
    if (alerted.copsAlerted > 0 && this.wantedStars === 0) {
      this.addWantedStars(1, 'Gunfire Reported Nearby!');
    }

    const originX = this.playerX;
    const originY = this.playerY + 1.25;
    const originZ = this.playerZ;
    const maxRange = 68;
    let hitDist = maxRange;

    // Hit NPCs (with real blood splatter + ground blood pool!)
    for (const npc of this.city.pedestrians) {
      if (npc.knockedTimer > 0) continue;
      const dx = npc.x - originX;
      const dz = npc.z - originZ;
      const proj = dx * fwdX + dz * fwdZ;
      if (proj > 0 && proj < hitDist) {
        const perp = Math.abs(dx * fwdZ - dz * fwdX);
        if (perp < 0.95) {
          hitDist = proj;
          npc.hp -= isSmg ? 42 : 60;
          npc.vx = fwdX * 9.5;
          npc.vz = fwdZ * 9.5;
          this.weatherSys.spawnBloodSplatter(npc.x, npc.y + 1.25, npc.z, fwdX, fwdZ, 18);
          this.weatherSys.spawnBloodPool(npc.x, npc.z, 1.15);
          if (npc.hp <= 0) {
            npc.knockedTimer = 3.8;
            npc.vy = 4.6;
            if (npc.hasGun && this.activeQuest?.type === 'bounty_hunt') {
              this.activeQuest.progressValue += 1;
              this.sound.playRewardChime();
              this.showToast(`Syndicate Target Down (${this.activeQuest.progressValue}/${this.activeQuest.targetValue})!`);
            }
          } else if (npc.personality !== 'timid') {
            npc.aggroTimer = 15;
          }
          this.addWantedStars(1, 'Shots Fired at Citizens!');
        }
      }
    }

    // Hit Angry Ejected Drivers
    for (const ed of this.city.ejectedDrivers) {
      if (ed.hp <= 0) continue;
      const dx = ed.x - originX;
      const dz = ed.z - originZ;
      const proj = dx * fwdX + dz * fwdZ;
      if (proj > 0 && proj < hitDist) {
        const perp = Math.abs(dx * fwdZ - dz * fwdX);
        if (perp < 0.95) {
          hitDist = proj;
          ed.hp -= isSmg ? 42 : 60;
          ed.vx = fwdX * 9.5;
          ed.vz = fwdZ * 9.5;
          this.weatherSys.spawnBloodSplatter(ed.x, ed.y + 1.25, ed.z, fwdX, fwdZ, 16);
          this.weatherSys.spawnBloodPool(ed.x, ed.z, 1.05);
          if (ed.hp <= 0) {
            ed.knockedTimer = 3.4;
            ed.vy = 4.5;
            this.showToast(`Neutralized ${ed.name}!`);
          }
        }
      }
    }

    // Hit Deployed Police Officers
    for (const off of this.city.policeOfficers) {
      if (!off.active || off.knockedTimer > 0) continue;
      const dx = off.x - originX;
      const dz = off.z - originZ;
      const proj = dx * fwdX + dz * fwdZ;
      if (proj > 0 && proj < hitDist) {
        const perp = Math.abs(dx * fwdZ - dz * fwdX);
        if (perp < 0.95) {
          hitDist = proj;
          off.hp -= isSmg ? 42 : 60;
          off.vx = fwdX * 9.5;
          off.vz = fwdZ * 9.5;
          this.weatherSys.spawnBloodSplatter(off.x, off.y + 1.25, off.z, fwdX, fwdZ, 18);
          this.weatherSys.spawnBloodPool(off.x, off.z, 1.15);
          if (off.hp <= 0) {
            off.knockedTimer = 4.5;
            off.vy = 4.6;
            this.showToast(`Neutralized ${off.name}!`);
          }
          this.addWantedStars(3, 'Officer Under Fire!');
        }
      }
    }

    // Hit Stranded Roadside Motorists
    for (const sm of this.city.strandedMotorists) {
      if (sm.fixed || sm.knockedTimer > 0) continue;
      const driverX = sm.x + Math.sin(sm.yaw) * 2.8 + 0.9;
      const driverZ = sm.z + Math.cos(sm.yaw) * 2.8;
      const dx = driverX - originX;
      const dz = driverZ - originZ;
      const proj = dx * fwdX + dz * fwdZ;
      if (proj > 0 && proj < hitDist) {
        const perp = Math.abs(dx * fwdZ - dz * fwdX);
        if (perp < 0.95) {
          hitDist = proj;
          sm.knockedTimer = 3.6;
          this.weatherSys.spawnBloodSplatter(driverX, 1.2, driverZ, fwdX, fwdZ, 14);
          this.weatherSys.spawnBloodPool(driverX, driverZ, 1.0);
          this.addWantedStars(1, 'Shot Motorist!');
        }
      }
    }

    // Hit Player's Parked Personal Car -> Sparks + Detaching Body Parts!
    if (!this.stolenCar) {
      const dxCar = this.carX - originX;
      const dzCar = this.carZ - originZ;
      const projCar = dxCar * fwdX + dzCar * fwdZ;
      if (projCar > 0 && projCar < hitDist) {
        const perpCar = Math.abs(dxCar * fwdZ - dzCar * fwdX);
        if (perpCar < 1.35) {
          hitDist = projCar;
          this.sound.playImpact(0.32);
          this.chassisJounceVel -= 0.3;
          this.weatherSys.spawnExhaustFire(
            originX + fwdX * projCar,
            0.85,
            originZ + fwdZ * projCar,
            -fwdX * 3,
            1.4,
            -fwdZ * 3,
            0xfef08a,
          );
          this.damagePlayerVehicle(isSmg ? 9 : 15, fwdX, fwdZ);
        }
      }
    }

    // Hit Destructible Props
    for (const dp of this.city.destructibles) {
      if (dp.broken) continue;
      const dx = dp.x - originX;
      const dz = dp.z - originZ;
      const proj = dx * fwdX + dz * fwdZ;
      if (proj > 0 && proj < hitDist) {
        const perp = Math.abs(dx * fwdZ - dz * fwdX);
        if (perp < 0.85) {
          hitDist = proj;
          this.smashProp(dp, fwdX * 12, fwdZ * 12);
        }
      }
    }

    // Hit Traffic & Police Cars (sparks, knockback, spin, explosion)
    const dmg = isSmg ? 22 : 36;
    for (const tc of this.city.trafficCars) {
      if (tc.destroyedTimer > 0) continue;
      const dx = tc.x - originX;
      const dz = tc.z - originZ;
      const proj = dx * fwdX + dz * fwdZ;
      if (proj > 0 && proj < hitDist) {
        const perp = Math.abs(dx * fwdZ - dz * fwdX);
        if (perp < 1.35) {
          hitDist = proj;
          tc.hp -= dmg;
          tc.stunTimer = 2.6;
          tc.vx = fwdX * 7.5;
          tc.vz = fwdZ * 7.5;
          tc.spinRate = (Math.random() > 0.5 ? 1 : -1) * 1.4;
          this.sound.playImpact(0.35);
          this.addWantedStars(1, 'Vehicle Damage!');
          if (tc.hp <= 0) {
            tc.destroyedTimer = 15;
            this.sound.playExplosion();
            this.camShake = Math.max(this.camShake, 0.5);
            this.weatherSys.spawnTireSmoke(tc.x, 0.5, tc.z, 0, 0);
            this.callbacks.onEarnMoney(350, 'Traffic Vehicle Destroyed');
            this.showToast('Vehicle Exploded! +$350');
          }
          break;
        }
      }
    }

    for (const pc of this.city.policeCars) {
      if (pc.destroyedTimer > 0) continue;
      const dx = pc.x - originX;
      const dz = pc.z - originZ;
      const proj = dx * fwdX + dz * fwdZ;
      if (proj > 0 && proj < hitDist) {
        const perp = Math.abs(dx * fwdZ - dz * fwdX);
        if (perp < 1.35) {
          hitDist = proj;
          pc.hp -= dmg;
          pc.stunTimer = 1.6;
          pc.vx = fwdX * 5.5;
          pc.vz = fwdZ * 5.5;
          this.sound.playImpact(0.4);
          this.addWantedStars(2, 'Fired on Police Cruiser!');
          if (pc.hp <= 0) {
            pc.destroyedTimer = 16;
            this.sound.playExplosion();
            this.camShake = Math.max(this.camShake, 0.55);
            this.addWantedStars(3, 'Police Unit Disabled!');
            this.callbacks.onEarnMoney(750, 'Police Cruiser Disabled');
            this.showToast('Police Interceptor Disabled! +$750');
          }
          break;
        }
      }
    }

    const posAttr = this.tracerLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    posAttr.setXYZ(0, originX + fwdX * 0.45, originY, originZ + fwdZ * 0.45);
    posAttr.setXYZ(1, originX + fwdX * hitDist, Math.max(0.2, originY - (this.playerY > 3.5 ? 6 : 0.1)), originZ + fwdZ * hitDist);
    posAttr.needsUpdate = true;
    this.tracerLine.visible = true;
  }

  private smashProp(dp: BuiltCity['destructibles'][number], ivx: number, ivz: number) {
    dp.broken = true;
    dp.respawnTimer = 18;
    dp.vx = ivx + (Math.random() - 0.5) * 3;
    dp.vy = 5.5 + Math.random() * 3.5;
    dp.vz = ivz + (Math.random() - 0.5) * 3;
    dp.rotVx = (Math.random() - 0.5) * 14;
    dp.rotVz = (Math.random() - 0.5) * 14;
    this.sound.playPropSmash();
  }

  private getGroundHeight(x: number, z: number, currentY = 0): number {
    if (this.insideBuilding) return 0;

    // Rooftop support: when actor is near or above a building's roof elevation, stand/land cleanly on top!
    if (currentY > 1.8) {
      const colliders = this.city.colliders;
      let bestRoof = -1;
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        if (x >= b.minX - 0.3 && x <= b.maxX + 0.3 && z >= b.minZ - 0.3 && z <= b.maxZ + 0.3) {
          const roofTop = b.height + 0.14;
          if (currentY >= roofTop - 1.35 && roofTop > bestRoof) {
            bestRoof = roofTop;
          }
        }
      }
      if (bestRoof > 0) return bestRoof;
    }

    const rampH = this.city.getRampHeightAt(x, z);
    if (rampH > 0.01) return rampH;

    const onRoadX = ROAD_CENTERS.some((r) => Math.abs(x - r) <= 11.5);
    const onRoadZ = ROAD_CENTERS.some((r) => Math.abs(z - r) <= 11.5);
    if (onRoadX || onRoadZ) return 0;
    if (Math.abs(x) < 485 && Math.abs(z) < 485) return 0.14;
    return 0;
  }

  private resolveColliderPush(
    x: number,
    z: number,
    radius: number,
    apply: (nx: number, nz: number, hitNormalX: number, hitNormalZ: number) => void,
    actorY = 0,
  ): boolean {
    let hit = false;
    let nx = x;
    let nz = z;
    let hnx = 0;
    let hnz = 0;

    if (this.currentInterior) {
      const b = this.currentInterior.bounds;
      if (nx > b.maxX - radius) {
        nx = b.maxX - radius;
        hnx = -1;
        hit = true;
      } else if (nx < b.minX + radius) {
        nx = b.minX + radius;
        hnx = 1;
        hit = true;
      }
      if (nz > b.maxZ - radius) {
        nz = b.maxZ - radius;
        hnz = -1;
        hit = true;
      } else if (nz < b.minZ + radius) {
        nz = b.minZ + radius;
        hnz = 1;
        hit = true;
      }
      const list = this.currentInterior.colliders;
      for (let i = 0; i < list.length; i++) {
        const box = list[i];
        const cx = Math.max(box.minX, Math.min(nx, box.maxX));
        const cz = Math.max(box.minZ, Math.min(nz, box.maxZ));
        const dx = nx - cx;
        const dz = nz - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          hit = true;
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const ux = dx / dist;
            const uz = dz / dist;
            nx += ux * (radius - dist);
            nz += uz * (radius - dist);
            hnx = ux;
            hnz = uz;
          }
        }
      }
      if (hit) apply(nx, nz, hnx, hnz);
      return hit;
    }

    const maxBound = 505 - radius;
    if (nx > maxBound) {
      nx = maxBound;
      hnx = -1;
      hit = true;
    } else if (nx < -maxBound) {
      nx = -maxBound;
      hnx = 1;
      hit = true;
    }
    if (nz > maxBound) {
      nz = maxBound;
      hnz = -1;
      hit = true;
    } else if (nz < -maxBound) {
      nz = -maxBound;
      hnz = 1;
      hit = true;
    }

    const colliders: ColliderBox[] = this.city.colliders;
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      // Allow walking/flying freely over any building roof when elevated above it!
      if (actorY >= b.height - 0.65) continue;

      const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          const ux = dx / dist;
          const uz = dz / dist;
          nx += ux * push;
          nz += uz * push;
          hnx = ux;
          hnz = uz;
        } else {
          const penLeft = Math.abs(nx - b.minX);
          const penRight = Math.abs(b.maxX - nx);
          const penTop = Math.abs(nz - b.minZ);
          const penBot = Math.abs(b.maxZ - nz);
          const m = Math.min(penLeft, penRight, penTop, penBot);
          if (m === penLeft) {
            nx = b.minX - radius;
            hnx = -1;
          } else if (m === penRight) {
            nx = b.maxX + radius;
            hnx = 1;
          } else if (m === penTop) {
            nz = b.minZ - radius;
            hnz = -1;
          } else {
            nz = b.maxZ + radius;
            hnz = 1;
          }
        }
      }
    }

    if (hit) apply(nx, nz, hnx, hnz);
    return hit;
  }

  private resolveCarOBB(
    px: number,
    pz: number,
    pradius: number,
    cx: number,
    cz: number,
    cyaw: number,
    halfW: number,
    halfL: number,
  ): { nx: number; nz: number; ux: number; uz: number } | null {
    const sinY = Math.sin(cyaw);
    const cosY = Math.cos(cyaw);
    const dx = px - cx;
    const dz = pz - cz;
    const lx = dx * cosY - dz * sinY;
    const lz = dx * sinY + dz * cosY;

    const clampedX = THREE.MathUtils.clamp(lx, -halfW, halfW);
    const clampedZ = THREE.MathUtils.clamp(lz, -halfL, halfL);
    const diffX = lx - clampedX;
    const diffZ = lz - clampedZ;
    const distSq = diffX * diffX + diffZ * diffZ;
    if (distSq >= pradius * pradius) return null;

    let pushLocalX = 0;
    let pushLocalZ = 0;
    let normLocalX = 0;
    let normLocalZ = 0;

    if (distSq > 0.00001) {
      const dist = Math.sqrt(distSq);
      normLocalX = diffX / dist;
      normLocalZ = diffZ / dist;
      const pen = pradius - dist;
      pushLocalX = normLocalX * pen;
      pushLocalZ = normLocalZ * pen;
    } else {
      const penX = halfW - Math.abs(lx) + pradius;
      const penZ = halfL - Math.abs(lz) + pradius;
      if (penX < penZ) {
        normLocalX = lx >= 0 ? 1 : -1;
        pushLocalX = normLocalX * penX;
      } else {
        normLocalZ = lz >= 0 ? 1 : -1;
        pushLocalZ = normLocalZ * penZ;
      }
    }

    const pushWorldX = pushLocalX * cosY + pushLocalZ * sinY;
    const pushWorldZ = -pushLocalX * sinY + pushLocalZ * cosY;
    const ux = normLocalX * cosY + normLocalZ * sinY;
    const uz = -normLocalX * sinY + normLocalZ * cosY;
    return { nx: px + pushWorldX, nz: pz + pushWorldZ, ux, uz };
  }

  private spawnDetachedPartDebris(part: DetachablePart, dirX: number, dirZ: number, speed: number) {
    part.detached = true;
    part.mesh.getWorldPosition(_v1);
    part.mesh.getWorldQuaternion(_q1);
    part.mesh.visible = false;

    const clone = part.mesh.clone(true);
    clone.visible = true;
    clone.position.copy(_v1);
    clone.quaternion.copy(_q1);
    this.scene.add(clone);

    this.detachedDebris.push({
      mesh: clone,
      vx: dirX * (3.5 + speed * 0.25) + (Math.random() - 0.5) * 4.5,
      vy: 4.5 + Math.random() * 4.2,
      vz: dirZ * (3.5 + speed * 0.25) + (Math.random() - 0.5) * 4.5,
      rx: (Math.random() - 0.5) * 11,
      rz: (Math.random() - 0.5) * 11,
      life: 14,
    });
    this.sound.playPropSmash();
  }

  private damagePlayerVehicle(amount: number, hitDirX = 0, hitDirZ = 1) {
    if (this.vehicleHealth <= 0) return;
    this.vehicleHealth = Math.max(0, this.vehicleHealth - amount);
    this.chassisJounceVel -= Math.min(0.48, amount * 0.025);

    if (!this.stolenCar && this.vehicle?.damageableParts) {
      const spd = Math.hypot(this.carVx, this.carVz);
      for (const part of this.vehicle.damageableParts) {
        if (!part.detached && part.mesh.visible && this.vehicleHealth <= part.thresholdHp) {
          this.spawnDetachedPartDebris(part, hitDirX, hitDirZ, spd);
          this.showToast(`${part.label} ripped off! (${Math.round(this.vehicleHealth)}% HP)`);
        }
      }
    }

    if (this.vehicleHealth <= 22 && !this.isBrokenDown && !this.stolenCar) {
      this.isBrokenDown = true;
      this.hoodOpen = true;
      this.showToast('ENGINE BROKEN DOWN! Exit (F) & fix at open front hood [E], or Call Mechanic ($250)');
    }
    if (this.vehicleHealth <= 0) {
      this.sound.playExplosion();
      this.camShake = 0.85;
      this.weatherSys.spawnTireSmoke(this.carX, 0.8, this.carZ, 0, 0, 0x1e293b, 1.35);
      this.clearStolenCar();
      this.activeTransport = 'car';
      this.restoreCarBody();
      this.carVx = 0;
      this.carVz = 0;
      this.carY = 0;
      this.carVy = 0;
      // Tow safely to St. Jude Hospital Plaza
      this.carX = 140;
      this.carZ = 180;
      this.carYaw = Math.PI;
      this.vehicle.root.position.set(this.carX, 0, this.carZ);
      this.vehicle.root.rotation.y = this.carYaw;
      this.showToast('Vehicle Totaled! Towed & repaired outside St. Jude Hospital.');
    }
  }

  private handleCommonDrivingKeys() {
    if (this.justPressed.has('KeyH')) this.sound.playHorn();
    if (this.justPressed.has('KeyJ')) this.useJerryCan();
    if (this.justPressed.has('KeyL')) this.toggleHeadlights();
    if (this.justPressed.has('KeyO')) this.toggleHood();
    if (this.justPressed.has('KeyP')) this.toggleTrunk();
    if (this.justPressed.has('KeyC')) this.cycleCamera();
    if (this.justPressed.has('KeyB')) this.cycleInsideAngle();
    if (this.justPressed.has('KeyV')) this.cycleWeather();
    if (this.justPressed.has('KeyM')) this.cycleMusicStation();
    if (this.justPressed.has('KeyK')) this.toggleCompanion();
    if (this.justPressed.has('KeyG')) this.toggleTransmissionMode();
    if (this.justPressed.has('KeyX') || this.justPressed.has('BracketRight')) {
      this.shiftUp();
      if (this.lastRpm > 4200) this.triggerExhaustFireBlast(0.9);
    }
    if (this.justPressed.has('KeyZ') || this.justPressed.has('BracketLeft')) {
      this.shiftDown();
      if (this.lastRpm > 3400) this.triggerExhaustFireBlast(1.05);
    }
  }

  private stepDrivingPhysics(dt: number) {
    this.handleCommonDrivingKeys();
    if (this.justPressed.has('KeyF')) {
      this.toggleExitOrEnterCar();
      return;
    }

    if (this.activeTransport === 'bike') {
      this.stepBikePhysics(dt);
      return;
    }
    if (this.activeTransport === 'heli') {
      this.stepHeliPhysics(dt);
      return;
    }

    const stats = computeCarStats(this.carModelId, this.carUpgrades);
    const maxSpeedMs = stats.topSpeedKmh / 3.6;

    // Keyboard + Gamepad input
    let rawThrottle =
      (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp') ? 1 : 0) -
      (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown') ? 1 : 0);
    let rawSteer =
      (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft') ? 1 : 0) -
      (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight') ? 1 : 0);
    let handbrake = this.heldKeys.has('Space');
    let wantsBoost =
      (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')) && this.nitro > 2;

    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      const lx = Math.abs(pad.axes[0] ?? 0) > 0.12 ? -(pad.axes[0] ?? 0) : 0;
      const r2 = pad.buttons[7]?.value ?? 0;
      const l2 = pad.buttons[6]?.value ?? 0;
      if (Math.abs(lx) > Math.abs(rawSteer)) rawSteer = lx;
      if (r2 > 0.08 || l2 > 0.08) rawThrottle = r2 - l2;
      if (pad.buttons[0]?.pressed) handbrake = true;
      if (pad.buttons[5]?.pressed && this.nitro > 2) wantsBoost = true;

      const rx = Math.abs(pad.axes[2] ?? 0) > 0.14 ? -(pad.axes[2] ?? 0) : 0;
      const ry = Math.abs(pad.axes[3] ?? 0) > 0.14 ? -(pad.axes[3] ?? 0) : 0;
      if (rx !== 0) this.camOrbitYaw = THREE.MathUtils.clamp(this.camOrbitYaw + rx * 2.2 * dt, -1.75, 1.75);
      if (ry !== 0) this.camOrbitPitch = THREE.MathUtils.clamp(this.camOrbitPitch + ry * 1.4 * dt, -0.55, 0.45);

      const padEdge = (idx: number) => Boolean(pad.buttons[idx]?.pressed && !this.prevPadButtons[idx]);
      if (padEdge(2)) this.shiftDown();
      if (padEdge(1)) this.shiftUp();
      if (padEdge(3)) {
        this.prevPadButtons = pad.buttons.map((b) => b.pressed);
        this.toggleExitOrEnterCar();
        return;
      }
      if (padEdge(4)) this.cycleCamera();
      this.prevPadButtons = pad.buttons.map((b) => b.pressed);
    }

    this.throttleSmooth += (rawThrottle - this.throttleSmooth) * (1 - Math.exp(-dt * 5.8));
    const speedKmhNow = Math.hypot(this.carVx, this.carVz) * 3.6;
    const steerResp = speedKmhNow > 120 ? 4.8 : 7.5;
    this.steerSmooth += (rawSteer - this.steerSmooth) * (1 - Math.exp(-dt * steerResp));
    const throttle = Math.abs(this.throttleSmooth) < 0.02 ? 0 : this.throttleSmooth;
    const steerInput = Math.abs(this.steerSmooth) < 0.01 ? 0 : this.steerSmooth;

    const fwdX = Math.sin(this.carYaw);
    const fwdZ = Math.cos(this.carYaw);
    const rightX = Math.cos(this.carYaw);
    const rightZ = -Math.sin(this.carYaw);

    let forwardVel = this.carVx * fwdX + this.carVz * fwdZ;
    let lateralVel = this.carVx * rightX + this.carVz * rightZ;

    // Force / Torque / Gear Ratio Engine Acceleration Model
    const gearCapsKmh = [
      0,
      Math.round(stats.topSpeedKmh * 0.19),
      Math.round(stats.topSpeedKmh * 0.34),
      Math.round(stats.topSpeedKmh * 0.50),
      Math.round(stats.topSpeedKmh * 0.66),
      Math.round(stats.topSpeedKmh * 0.81),
      Math.round(stats.topSpeedKmh * 0.92),
      stats.topSpeedKmh,
    ];
    const gearTorqueRatios = [0, 1.32, 1.05, 0.85, 0.70, 0.58, 0.49, 0.42];

    const boostMult = wantsBoost && throttle > 0 && !this.isBrokenDown ? 1.3 : 1.0;
    if (wantsBoost && throttle > 0 && !this.isBrokenDown) {
      this.nitro = Math.max(0, this.nitro - dt * 24);
      this.flameBlastTimer = Math.max(this.flameBlastTimer, 0.14);
      this.flameBlastStrength = Math.max(this.flameBlastStrength, 1.15);
    } else {
      this.nitro = Math.min(100, this.nitro + dt * (this.isDrifting ? 11 : 4.5));
    }

    if (!this.stolenCar) {
      this.vehicle.nitroLeft.visible = wantsBoost && throttle > 0 && !this.isBrokenDown;
      this.vehicle.nitroRight.visible = wantsBoost && throttle > 0 && !this.isBrokenDown;
      if (this.vehicle.nitroLeft.visible) {
        const flicker = 0.8 + Math.random() * 0.55;
        this.vehicle.nitroLeft.scale.set(1, flicker, 1);
        this.vehicle.nitroRight.scale.set(1, flicker, 1);
      }
    }

    const baseAccel = 6.2 + stats.acceleration * 0.65;
    let activeGear = this.transmissionMode === 'manual' ? this.manualGear : this.autoGear;
    let isBraking = false;
    let accelLong = 0;
    this.revLimiter = false;

    // Aerodynamic drag + rolling friction (real cars feel force & resistance!)
    const aeroDrag = 0.00052 * forwardVel * Math.abs(forwardVel) + forwardVel * 0.085;
    forwardVel -= aeroDrag * dt;

    if (this.transmissionMode === 'auto') {
      if (forwardVel < -0.5) activeGear = -1;
      else if (Math.abs(forwardVel) < 0.8 && throttle <= 0) activeGear = 0;
      else {
        const spdK = Math.max(0, forwardVel) * 3.6;
        activeGear = 1;
        for (let g = 1; g <= 6; g++) {
          if (spdK > gearCapsKmh[g] * 0.94) activeGear = g + 1;
        }
      }
      if (activeGear !== this.autoGear && activeGear > 0 && this.autoGear > 0) {
        this.sound.playGearShift(activeGear > this.autoGear, this.carUpgrades.turboLevel > 0);
        if (this.lastRpm > 4600) {
          this.triggerExhaustFireBlast(0.95);
        }
      }
      this.autoGear = activeGear;
    }

    // Decel fire pop from silencer when lifting off throttle at high RPM
    if (this.prevThrottleInput > 0.35 && throttle < 0.08 && this.lastRpm > 3200 && !this.isBrokenDown) {
      this.triggerExhaustFireBlast(0.85);
    }
    this.prevThrottleInput = throttle;

    if (!this.isAirborne) {
      if (Math.abs(throttle) > 0.05 && !this.isBrokenDown && !this.outOfFuel) {
        const fuelBurn = (0.06 + Math.abs(throttle) * (0.13 + this.carUpgrades.engineLevel * 0.025)) * dt;
        this.fuel = Math.max(0, this.fuel - fuelBurn);
        if (this.fuel <= 0) {
          this.outOfFuel = true;
          this.showToast('OUT OF FUEL! Use Jerry Can [HUD], visit a Fuel Station, or order Mobile Fuel on Phone (N)!');
        }
      }

      if (this.isBrokenDown || this.outOfFuel) {
        // Broken down or empty fuel tank stalls out
        if (throttle > 0.25 && this.hoodSmokeTimer > 0.07) {
          this.showToast(
            this.outOfFuel
              ? 'Out of Fuel! Use a Jerry Can or open Smartphone (N) -> Delivery!'
              : 'Engine Broken Down! Exit (F) to fix hood [E] or Call Mechanic',
          );
        }
      } else if (throttle > 0) {
        if (activeGear === -1) {
          if (forwardVel > -17) {
            accelLong = -baseAccel * 0.72 * throttle;
            forwardVel += accelLong * dt;
          } else {
            this.revLimiter = true;
          }
        } else if (activeGear === 0) {
          if (this.transmissionMode === 'manual') {
            this.revLimiter = true;
          } else {
            accelLong = baseAccel * gearTorqueRatios[1] * throttle;
            forwardVel += accelLong * dt;
          }
        } else {
          const capMs = (gearCapsKmh[activeGear] * boostMult) / 3.6;
          const lowMs = activeGear > 1 ? (gearCapsKmh[activeGear - 1] * 0.44) / 3.6 : 0;
          const prog = THREE.MathUtils.clamp((forwardVel - lowMs) / Math.max(8, capMs - lowMs), 0, 1);
          // Realistic combustion torque curve: peaks at mid-RPM, tapers near redline
          const rpmTorqueFactor = 0.68 + 0.38 * Math.sin(prog * Math.PI);
          const lugPenalty = forwardVel < lowMs * 0.8 ? 0.52 : 1.0;

          if (forwardVel < capMs) {
            accelLong = baseAccel * gearTorqueRatios[activeGear] * rpmTorqueFactor * lugPenalty * throttle * boostMult;
            forwardVel += accelLong * dt;
          } else {
            this.revLimiter = true;
            forwardVel += (capMs - forwardVel) * Math.min(1, dt * 6);
          }
        }
      } else if (throttle < 0) {
        if (forwardVel > 0.75) {
          isBraking = true;
          const brakeDecel = (25 + this.carUpgrades.brakesLevel * 6.5) * Math.abs(throttle);
          accelLong = -brakeDecel;
          forwardVel = Math.max(0, forwardVel - brakeDecel * dt);
        } else if (this.transmissionMode === 'auto' || activeGear === -1) {
          forwardVel = Math.max(-17, forwardVel - 8.5 * Math.abs(throttle) * dt);
        } else {
          isBraking = true;
          forwardVel = Math.max(0, forwardVel - 18 * Math.abs(throttle) * dt);
        }
      }
    }

    if (handbrake) {
      isBraking = true;
      forwardVel *= Math.exp(-dt * 1.15);
    }
    forwardVel = THREE.MathUtils.clamp(forwardVel, -18, maxSpeedMs * boostMult);

    // Visual steering wheel & front knuckle angle
    const highSpeedSteerLimit = 1 - THREE.MathUtils.clamp((speedKmhNow - 70) / 250, 0, 0.58);
    const targetSteer = steerInput * 0.46 * highSpeedSteerLimit;
    this.steerAngle += (targetSteer - this.steerAngle) * (1 - Math.exp(-dt * 11));
    if (!this.stolenCar) {
      this.vehicle.frontLeftSteer.rotation.y = this.steerAngle;
      this.vehicle.frontRightSteer.rotation.y = this.steerAngle;
      this.vehicle.steeringWheel.rotation.z = -this.steerAngle * 2.25;
    }

    // Real Bicycle Slip-Angle & Weight-Transfer Turning + Drift Physics
    if (!this.isAirborne) {
      const weatherWetness = WEATHER_PRESETS[this.weather].roadWetness;
      const tireGripBonus = 1 + this.carUpgrades.tiresLevel * 0.14;
      const suspDriftBonus = this.carUpgrades.suspensionLevel === 2 ? 1.18 : 1.0;

      const lf = 1.42;
      const lr = 1.45;
      const speedAbs = Math.abs(forwardVel);

      if (speedAbs > 0.35) {
        const fwdSign = forwardVel >= 0 ? 1 : -1;
        // Front & rear lateral velocities
        const vyF = lateralVel + this.carYawRate * lf;
        const vyR = lateralVel - this.carYawRate * lr;

        const alphaF = Math.atan2(vyF, speedAbs + 1.6) - this.steerAngle * fwdSign;
        const alphaR = Math.atan2(vyR, speedAbs + 1.6);

        // Longitudinal weight transfer: braking loads front & lightens rear -> authentic trail-braking turn-in!
        const weightShift = THREE.MathUtils.clamp(accelLong * 0.02, -0.24, 0.24);
        const frontLoad = 1.0 - weightShift;
        const rearLoad = 1.0 + weightShift;

        const surfaceGrip = (1 - weatherWetness * 0.25) * tireGripBonus;
        const cornerStiffF = (7.2 + stats.handling * 0.42) * frontLoad * surfaceGrip;
        const cornerStiffR =
          (handbrake ? 1.85 : (7.0 + stats.handling * 0.36) * (this.carUpgrades.tiresLevel === 2 ? 0.92 : 1.0)) *
          rearLoad *
          surfaceGrip;

        const maxLatF = 18.5 * frontLoad * surfaceGrip;
        const maxLatR = (handbrake ? 5.2 : 17.8) * rearLoad * surfaceGrip * (1 / suspDriftBonus);

        const FyF = -Math.tanh((alphaF * cornerStiffF) / maxLatF) * maxLatF;
        const FyR = -Math.tanh((alphaR * cornerStiffR) / maxLatR) * maxLatR;

        const yawInertia = 1.55;
        const yawTorque = (FyF * lf - FyR * lr) / yawInertia;
        this.carYawRate += yawTorque * dt;
        // Counter-steer damping & stability when wheels straighten
        this.carYawRate *= Math.exp(-dt * (handbrake ? 1.35 : 2.8));

        lateralVel += (FyF + FyR) * 0.62 * dt;
        lateralVel *= Math.exp(-dt * (handbrake ? 0.85 : 2.1));
      } else {
        this.carYawRate = 0;
        lateralVel *= Math.exp(-dt * 6);
      }

      this.carYaw += this.carYawRate * dt;
    }

    const nFwdX = Math.sin(this.carYaw);
    const nFwdZ = Math.cos(this.carYaw);
    const nRightX = Math.cos(this.carYaw);
    const nRightZ = -Math.sin(this.carYaw);

    this.carVx = nFwdX * forwardVel + nRightX * lateralVel;
    this.carVz = nFwdZ * forwardVel + nRightZ * lateralVel;

    const prevX = this.carX;
    const prevZ = this.carZ;
    this.carX += this.carVx * dt;
    this.carZ += this.carVz * dt;

    // Vertical ramp jump & gravity physics
    const rampY = this.city.getRampHeightAt(this.carX, this.carZ);
    const prevRampY = this.city.getRampHeightAt(prevX, prevZ);
    if (this.carY <= rampY + 0.05 && this.carVy <= 0) {
      if (prevRampY > rampY + 0.5 && Math.hypot(this.carVx, this.carVz) > 12) {
        // Launched off the top lip of a stunt ramp!
        this.carVy = Math.hypot(this.carVx, this.carVz) * 0.36;
        this.isAirborne = true;
      } else {
        this.carY = rampY;
        this.carVy = 0;
        this.isAirborne = false;
      }
    } else {
      this.carVy -= 21 * dt;
      this.carY += this.carVy * dt;
      if (this.carY <= rampY) {
        this.carY = rampY;
        if (this.carVy < -5) this.sound.playImpact(0.35);
        this.carVy = 0;
        this.isAirborne = false;
      }
    }

    // Building Collisions
    const hitBuilding = this.resolveColliderPush(this.carX, this.carZ, 2.05, (nx, nz, hnx, hnz) => {
      this.carX = nx;
      this.carZ = nz;
      const vn = this.carVx * hnx + this.carVz * hnz;
      if (vn < 0) {
        const impactStrength = Math.min(1, Math.abs(vn) / 28);
        this.carVx -= 1.42 * vn * hnx;
        this.carVz -= 1.42 * vn * hnz;
        this.carVx *= 0.65;
        this.carVz *= 0.65;
        this.carYawRate *= 0.4;
        if (impactStrength > 0.16) {
          this.camShake = Math.max(this.camShake, impactStrength * 0.6);
          this.hitstopTimer = 0.035;
          this.sound.playImpact(impactStrength);
          this.damagePlayerVehicle(Math.max(4, Math.round(impactStrength * 18)), hnx, hnz);
          if (this.driftComboScore > 100) {
            this.driftComboScore = 0;
            this.driftMultiplier = 1;
            this.showToast('Drift combo broken!');
          }
        }
      }
    });

    // Traffic & Police Collisions (Real momentum throw, spin, sparks & persistent body damage!)
    const playerSpeed = Math.hypot(this.carVx, this.carVz);
    const massFactor = Math.sqrt(stats.massKg / 1800);
    for (const tc of this.city.trafficCars) {
      if (tc.destroyedTimer > 0) continue;
      const dx = this.carX - tc.x;
      const dz = this.carZ - tc.z;
      const distSq = dx * dx + dz * dz;
      const minDist = 3.35;
      if (distSq < minDist * minDist && distSq > 0.001) {
        const dist = Math.sqrt(distSq);
        const ux = dx / dist;
        const uz = dz / dist;
        this.carX += ux * (minDist - dist);
        this.carZ += uz * (minDist - dist);
        const throwVel = Math.max(9.5, playerSpeed * 0.88 * massFactor);
        tc.vx = -ux * throwVel + this.carVx * 0.35;
        tc.vz = -uz * throwVel + this.carVz * 0.35;
        tc.spinRate = (Math.random() > 0.5 ? 1 : -1) * Math.min(7.2, 1.8 + playerSpeed * 0.22);
        tc.stunTimer = 4.2;
        tc.hp -= Math.max(14, playerSpeed * 1.8 * massFactor);
        this.carVx *= 0.62;
        this.carVz *= 0.62;
        this.camShake = Math.max(this.camShake, 0.38);
        this.hitstopTimer = 0.025;
        this.sound.playImpact(Math.min(1, 0.4 + playerSpeed * 0.025));
        this.weatherSys.spawnExhaustFire((this.carX + tc.x) * 0.5, 0.6, (this.carZ + tc.z) * 0.5, -ux * 4, 2.2, -uz * 4, 0xfef08a);
        this.damagePlayerVehicle(Math.max(4, Math.round(playerSpeed * 0.45 / massFactor)), ux, uz);
        if (playerSpeed > 14) this.addWantedStars(1, 'Hit & Run!');
        if (tc.hp <= 0) {
          tc.destroyedTimer = 15;
          this.sound.playExplosion();
          this.callbacks.onEarnMoney(350, 'Traffic Collision Bonus');
        }
      }
    }

    for (const pc of this.city.policeCars) {
      if (pc.destroyedTimer > 0) continue;
      const dx = this.carX - pc.x;
      const dz = this.carZ - pc.z;
      const distSq = dx * dx + dz * dz;
      const minDist = 3.35;
      if (distSq < minDist * minDist && distSq > 0.001) {
        const dist = Math.sqrt(distSq);
        const ux = dx / dist;
        const uz = dz / dist;
        this.carX += ux * (minDist - dist);
        this.carZ += uz * (minDist - dist);
        const throwVel = Math.max(9.0, playerSpeed * 0.85 * massFactor);
        pc.vx = -ux * throwVel + this.carVx * 0.32;
        pc.vz = -uz * throwVel + this.carVz * 0.32;
        pc.spinRate = (Math.random() > 0.5 ? 1 : -1) * Math.min(6.8, 1.6 + playerSpeed * 0.2);
        pc.stunTimer = 3.6;
        pc.hp -= Math.max(12, playerSpeed * 1.45 * massFactor);
        this.carVx *= 0.62;
        this.carVz *= 0.62;
        this.camShake = Math.max(this.camShake, 0.42);
        this.hitstopTimer = 0.03;
        this.sound.playImpact(0.6);
        this.weatherSys.spawnExhaustFire((this.carX + pc.x) * 0.5, 0.6, (this.carZ + pc.z) * 0.5, -ux * 4, 2.2, -uz * 4, 0xfef08a);
        this.damagePlayerVehicle(Math.max(6, Math.round(playerSpeed * 0.5 / massFactor)), ux, uz);
        this.addWantedStars(2, 'Rammed Police Cruiser!');
        if (pc.hp <= 0) {
          pc.destroyedTimer = 16;
          this.sound.playExplosion();
          this.addWantedStars(3, 'Police Unit Disabled!');
          this.callbacks.onEarnMoney(750, 'Police Cruiser Disabled');
        }
      } else if (playerSpeed * 3.6 > 150 && Math.hypot(dx, dz) < 22 && this.wantedStars === 0) {
        this.addWantedStars(1, 'Excessive Speeding Past Police!');
      }
    }

    // Ramming Destructible Props & Pedestrians (with Blood Splatter!)
    for (const dp of this.city.destructibles) {
      if (dp.broken) continue;
      if (Math.hypot(this.carX - dp.x, this.carZ - dp.z) < 2.2) {
        this.smashProp(dp, this.carVx * 0.85, this.carVz * 0.85);
      }
    }

    for (const npc of this.city.pedestrians) {
      if (npc.knockedTimer > 0) continue;
      if (Math.hypot(this.carX - npc.x, this.carZ - npc.z) < 2.1 && playerSpeed > 4.5) {
        npc.knockedTimer = 3.4;
        npc.vx = this.carVx * 0.8;
        npc.vz = this.carVz * 0.8;
        npc.vy = 4.6 + Math.min(4, playerSpeed * 0.16);
        this.weatherSys.spawnBloodSplatter(npc.x, 1.0, npc.z, nFwdX, nFwdZ, 18);
        this.weatherSys.spawnBloodPool(npc.x, npc.z, 1.2);
        this.sound.playMeleeHit();
        if (npc.hasGun && this.activeQuest?.type === 'bounty_hunt') {
          this.activeQuest.progressValue += 1;
          this.sound.playRewardChime();
          this.showToast(`Syndicate Target Rammed (${this.activeQuest.progressValue}/${this.activeQuest.targetValue})!`);
        }
        this.addWantedStars(2, 'Reckless Driving!');
      } else if (Math.hypot(this.carX - npc.x, this.carZ - npc.z) < 2.8 && playerSpeed > 1.2) {
        if (npc.personality !== 'timid') npc.aggroTimer = 10;
      }
    }

    for (const ed of this.city.ejectedDrivers) {
      if (ed.hp <= 0) continue;
      if (Math.hypot(this.carX - ed.x, this.carZ - ed.z) < 2.15 && playerSpeed > 4.5) {
        ed.hp = 0;
        ed.knockedTimer = 3.4;
        ed.vx = this.carVx * 0.85;
        ed.vz = this.carVz * 0.85;
        ed.vy = 4.8;
        this.weatherSys.spawnBloodSplatter(ed.x, 1.0, ed.z, nFwdX, nFwdZ, 18);
        this.weatherSys.spawnBloodPool(ed.x, ed.z, 1.15);
        this.sound.playMeleeHit();
      }
    }

    // Engine smoke when broken down or damaged (< 42% HP)
    if (this.vehicleHealth < 42 || this.isBrokenDown) {
      this.hoodSmokeTimer += dt;
      if (this.hoodSmokeTimer > (this.isBrokenDown ? 0.065 : 0.1)) {
        this.hoodSmokeTimer = 0;
        this.weatherSys.spawnTireSmoke(
          this.carX + nFwdX * 1.7,
          this.carY + 0.95,
          this.carZ + nFwdZ * 1.7,
          this.carVx,
          this.carVz,
          this.isBrokenDown ? 0x1e293b : 0x64748b,
          this.isBrokenDown ? 1.1 : 0.78,
        );
      }
    }

    // Silencer Exhaust Smoke puffs (idle vapor & throttle smoke)
    if (!this.stolenCar && !this.isBrokenDown) {
      this.exhaustSmokeTimer += dt;
      const exInterval = Math.abs(throttle) > 0.2 ? 0.055 : 0.14;
      if (this.exhaustSmokeTimer >= exInterval) {
        this.exhaustSmokeTimer = 0;
        const backVx = this.carVx - nFwdX * (4.5 + Math.abs(throttle) * 6);
        const backVz = this.carVz - nFwdZ * (4.5 + Math.abs(throttle) * 6);
        const exTip = this.vehicle.exhaustTipOffsets[0];
        if (exTip) {
          const wx1 = this.carX + exTip.x * nRightX + exTip.z * nFwdX;
          const wz1 = this.carZ + exTip.x * nRightZ + exTip.z * nFwdZ;
          this.weatherSys.spawnExhaustSmoke(wx1, this.carY + exTip.y, wz1, backVx, backVz, 0.35 + Math.abs(throttle) * 0.4);
          const lastTip = this.vehicle.exhaustTipOffsets[this.vehicle.exhaustTipOffsets.length - 1];
          if (lastTip && lastTip !== exTip) {
            const wx2 = this.carX + lastTip.x * nRightX + lastTip.z * nFwdX;
            const wz2 = this.carZ + lastTip.x * nRightZ + lastTip.z * nFwdZ;
            this.weatherSys.spawnExhaustSmoke(wx2, this.carY + lastTip.y, wz2, backVx, backVz, 0.35 + Math.abs(throttle) * 0.4);
          }
        }
      }
    }

    // Standing Burnout (Throttle + Handbrake at low speed -> massive colored rear tire smoke!)
    const isBurnout = !this.isAirborne && !this.isBrokenDown && throttle > 0.35 && handbrake && Math.hypot(this.carVx, this.carVz) < 12;
    if (isBurnout && Math.random() < 0.65) {
      const tireHex = this.getTireSmokeColorHex();
      const rearCenterX = this.carX - nFwdX * 1.55;
      const rearCenterZ = this.carZ - nFwdZ * 1.55;
      this.weatherSys.spawnTireSmoke(rearCenterX + nRightX * 0.85, 0, rearCenterZ + nRightZ * 0.85, 0, 0, tireHex, 1.2);
      this.weatherSys.spawnTireSmoke(rearCenterX - nRightX * 0.85, 0, rearCenterZ - nRightZ * 0.85, 0, 0, tireHex, 1.2);
    }

    this.distanceBufferKm += Math.hypot(this.carX - prevX, this.carZ - prevZ) / 1000;

    // Suspension jounce, pitch & roll + Mesh sync
    const springForce = -95 * this.chassisJounce - 11 * this.chassisJounceVel;
    this.chassisJounceVel += springForce * dt;
    this.chassisJounce = THREE.MathUtils.clamp(this.chassisJounce + this.chassisJounceVel * dt, -0.14, 0.14);

    const targetPitch = THREE.MathUtils.clamp(throttle * -0.032 + (isBraking ? 0.05 : 0), -0.068, 0.068);
    const targetRoll = THREE.MathUtils.clamp(lateralVel * 0.009 + steerInput * 0.028, -0.09, 0.09);
    this.bodyPitch += (targetPitch - this.bodyPitch) * (1 - Math.exp(-dt * 9));
    this.bodyRoll += (targetRoll - this.bodyRoll) * (1 - Math.exp(-dt * 9));

    if (this.stolenCar) {
      this.stolenCar.root.position.set(this.carX, this.carY + this.chassisJounce * 0.65, this.carZ);
      this.stolenCar.root.rotation.y = this.carYaw;
      if (this.stolenCar.redBar && this.stolenCar.blueBar) {
        const flash = Math.sin(this.elapsed * 18) > 0;
        (this.stolenCar.redBar.material as THREE.MeshStandardMaterial).emissiveIntensity = flash ? 4 : 0.2;
        (this.stolenCar.blueBar.material as THREE.MeshStandardMaterial).emissiveIntensity = flash ? 0.2 : 4;
      }
    } else {
      this.vehicle.root.position.set(this.carX, this.carY, this.carZ);
      this.vehicle.root.rotation.y = this.carYaw;
      this.vehicle.chassisPivot.position.y = this.chassisJounce;
      this.vehicle.chassisPivot.rotation.x = this.bodyPitch;
      this.vehicle.chassisPivot.rotation.z = this.bodyRoll;
      this.vehicle.taillightMat.emissiveIntensity = isBraking ? 4.2 : 1.7;
      const spinVel = isBurnout ? 18 : forwardVel / 0.36;
      this.wheelSpinAngle += spinVel * dt;
      for (const wm of this.vehicle.wheelMeshes) wm.rotation.x = this.wheelSpinAngle;
    }

    // Drift detection & combo banking
    const totalSpeed = Math.hypot(this.carVx, this.carVz);
    const slipAngleRad = totalSpeed > 4 ? Math.atan2(Math.abs(lateralVel), Math.abs(forwardVel) + 0.1) : 0;
    this.driftAngleDeg = Math.round(THREE.MathUtils.radToDeg(slipAngleRad));
    this.isDrifting = !hitBuilding && !this.isAirborne && totalSpeed > 7.5 && this.driftAngleDeg >= 13;

    if (this.isDrifting) {
      this.driftSettleTimer = 1.65;
      const ptsPerSec = (this.driftAngleDeg * 2.4 + totalSpeed * 4.5) * this.driftMultiplier;
      this.driftComboScore += ptsPerSec * dt;
      if (this.driftComboScore > 1200) this.driftMultiplier = 2;
      if (this.driftComboScore > 3200) this.driftMultiplier = 3;
      if (this.driftComboScore > 6500) this.driftMultiplier = 4;

      this.skidAccumulator += dt;
      if (this.skidAccumulator > 0.032) {
        this.skidAccumulator = 0;
        const tireHex = this.getTireSmokeColorHex();
        const rearCenterX = this.carX - nFwdX * 1.55;
        const rearCenterZ = this.carZ - nFwdZ * 1.55;
        const halfT = 0.85;
        const lx = rearCenterX + nRightX * halfT;
        const lz = rearCenterZ + nRightZ * halfT;
        const rx = rearCenterX - nRightX * halfT;
        const rz = rearCenterZ - nRightZ * halfT;
        this.weatherSys.spawnTireSmoke(lx, 0, lz, this.carVx, this.carVz, tireHex, 1.05);
        this.weatherSys.spawnTireSmoke(rx, 0, rz, this.carVx, this.carVz, tireHex, 1.05);
        this.weatherSys.spawnSkidmark(lx, lz, this.carYaw);
        this.weatherSys.spawnSkidmark(rx, rz, this.carYaw);
      }

      if (this.activeQuest && this.activeQuest.type === 'drift_zone') {
        const distToPad = Math.hypot(this.carX - this.activeQuest.targetX, this.carZ - this.activeQuest.targetZ);
        if (distToPad < 60) {
          this.activeQuest.progressValue += ptsPerSec * dt;
        }
      }
    } else if (this.driftComboScore > 0) {
      this.driftSettleTimer -= dt;
      if (this.driftSettleTimer <= 0) {
        const banked = Math.round(this.driftComboScore);
        if (banked >= 150) {
          const payout = Math.max(50, Math.round(banked * 0.22));
          this.callbacks.onEarnMoney(payout, `Drift Bonus (${banked.toLocaleString()} pts)`);
          this.callbacks.onRecordStats(banked, 0, 0);
          this.sound.playRewardChime();
          this.showToast(`Clean Drift! +$${payout.toLocaleString()}`);
        }
        this.driftComboScore = 0;
        this.driftMultiplier = 1;
      }
    }

    // RPM readout & Sound Engine Update
    const speedKmh = totalSpeed * 3.6;
    if (speedKmh > 20) this.callbacks.onRecordStats(0, Math.round(speedKmh), 0);

    let rpm = 900;
    if (activeGear === 0) {
      const targetNeutral = throttle > 0 ? 7200 : 900;
      rpm = Math.round(this.lastRpm + (targetNeutral - this.lastRpm) * Math.min(1, dt * 7));
    } else if (activeGear === -1) {
      rpm = Math.round(1050 + THREE.MathUtils.clamp(speedKmh / 62, 0, 1) * 5600);
    } else {
      const low = activeGear === 1 ? 0 : gearCapsKmh[activeGear - 1] * 0.45;
      const high = gearCapsKmh[activeGear];
      const prog = THREE.MathUtils.clamp((speedKmh - low) / Math.max(18, high - low), 0, 1);
      rpm = Math.round(980 + prog * 6550 + (throttle > 0 && speedKmh < 10 ? 800 : 0));
      if (this.revLimiter) rpm = 7480 + Math.round(Math.sin(this.elapsed * 42) * 180);
    }

    const cylinders =
      this.carModelId === 'lambo_huracan_sto'
        ? 10
        : this.carModelId === 'porsche_gt3_rs' || this.carModelId === 'nissan_gtr_nismo'
          ? 6
          : 8;

    const nearestCopDist = this.getNearestPoliceDist(this.carX, this.carZ);
    this.sound.updateLoop({
      active: this.isPlaying && !this.isPaused,
      driving: true,
      rpm,
      throttle: Math.abs(throttle),
      driftIntensity: this.isDrifting ? Math.min(1, this.driftAngleDeg / 45) : 0,
      rainIntensity: WEATHER_PRESETS[this.weather].rainIntensity,
      walkSpeed: 0,
      boosting: wantsBoost && throttle > 0,
      inCockpit: this.isInsideCamera(this.cameraMode) && !this.stolenCar,
      revLimiter: this.revLimiter,
      cylinders,
      policeWantedStars: this.wantedStars,
      nearestPoliceDist: nearestCopDist,
    });

    this.lastRpm = rpm;
    this.lastGear = activeGear;
  }

  private stepBikePhysics(dt: number) {
    const rawThrottle =
      (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp') ? 1 : 0) -
      (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown') ? 1 : 0);
    const rawSteer =
      (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft') ? 1 : 0) -
      (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight') ? 1 : 0);
    const boost = (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')) && this.nitro > 2;
    if (boost && rawThrottle > 0) this.nitro = Math.max(0, this.nitro - dt * 20);
    else this.nitro = Math.min(100, this.nitro + dt * 5);

    const fwdX = Math.sin(this.bike.yaw);
    const fwdZ = Math.cos(this.bike.yaw);
    let forwardVel = this.bike.vx * fwdX + this.bike.vz * fwdZ;

    if (rawThrottle > 0) {
      forwardVel += (boost ? 32 : 22) * rawThrottle * dt;
    } else if (rawThrottle < 0) {
      forwardVel -= (forwardVel > 0.5 ? 26 : 9) * Math.abs(rawThrottle) * dt;
    } else {
      forwardVel *= Math.exp(-dt * 0.7);
    }
    forwardVel = THREE.MathUtils.clamp(forwardVel, -10, boost ? 68 : 54);

    const speedFactor = THREE.MathUtils.clamp(Math.abs(forwardVel) / 8, 0, 1);
    this.bike.yaw += rawSteer * 2.2 * speedFactor * dt;

    // Authentic motorcycle chassis lean into corners!
    const targetLean = -rawSteer * speedFactor * 0.48;
    this.bike.leanAngle += (targetLean - this.bike.leanAngle) * (1 - Math.exp(-dt * 8));
    this.bike.leanGroup.rotation.z = this.bike.leanAngle;

    this.bike.vx = Math.sin(this.bike.yaw) * forwardVel;
    this.bike.vz = Math.cos(this.bike.yaw) * forwardVel;
    this.bike.x += this.bike.vx * dt;
    this.bike.z += this.bike.vz * dt;
    this.bike.y = this.getGroundHeight(this.bike.x, this.bike.z);

    this.resolveColliderPush(this.bike.x, this.bike.z, 1.05, (nx, nz) => {
      this.bike.x = nx;
      this.bike.z = nz;
      this.bike.vx *= 0.4;
      this.bike.vz *= 0.4;
    });

    // Solid traffic & police collisions on Superbike
    const bikeSpd = Math.hypot(this.bike.vx, this.bike.vz);
    for (const tc of this.city.trafficCars) {
      if (tc.destroyedTimer > 0) continue;
      const hit = this.resolveCarOBB(this.bike.x, this.bike.z, 0.9, tc.x, tc.z, tc.yaw, 1.05, 2.25);
      if (hit) {
        this.bike.x = hit.nx;
        this.bike.z = hit.nz;
        tc.vx = -hit.ux * Math.max(5, bikeSpd * 0.45);
        tc.vz = -hit.uz * Math.max(5, bikeSpd * 0.45);
        tc.spinRate = (Math.random() > 0.5 ? 1 : -1) * 1.4;
        tc.stunTimer = 2.6;
        this.bike.vx *= 0.35;
        this.bike.vz *= 0.35;
        this.sound.playImpact(0.45);
        if (bikeSpd > 14) this.damagePlayer(10, 'Traffic Collision');
      }
    }
    for (const pc of this.city.policeCars) {
      if (pc.destroyedTimer > 0) continue;
      const hit = this.resolveCarOBB(this.bike.x, this.bike.z, 0.9, pc.x, pc.z, pc.yaw, 1.05, 2.25);
      if (hit) {
        this.bike.x = hit.nx;
        this.bike.z = hit.nz;
        pc.vx = -hit.ux * Math.max(5, bikeSpd * 0.45);
        pc.vz = -hit.uz * Math.max(5, bikeSpd * 0.45);
        pc.stunTimer = 2.2;
        this.bike.vx *= 0.35;
        this.bike.vz *= 0.35;
        this.sound.playImpact(0.45);
        this.addWantedStars(2, 'Rammed Police Cruiser!');
      }
    }

    this.bike.wheelSpin += (forwardVel / 0.32) * dt;
    this.bike.frontWheel.rotation.x = this.bike.wheelSpin;
    this.bike.rearWheel.rotation.x = this.bike.wheelSpin;
    this.bike.root.position.set(this.bike.x, this.bike.y, this.bike.z);
    this.bike.root.rotation.y = this.bike.yaw;

    // Position visible rider character seated on the bike!
    this.character.root.visible = true;
    this.character.root.position.set(this.bike.x, this.bike.y + 0.25, this.bike.z - 0.12);
    this.character.root.rotation.set(0.22, this.bike.yaw, this.bike.leanAngle);
    this.character.leftLegPivot.rotation.x = -0.65;
    this.character.rightLegPivot.rotation.x = -0.65;

    const speedKmh = Math.abs(forwardVel) * 3.6;
    const rpm = Math.round(1200 + (speedKmh / 195) * 6600);
    this.lastRpm = rpm;
    this.lastGear = Math.max(1, Math.min(6, Math.ceil(speedKmh / 35)));
    this.sound.updateLoop({
      active: this.isPlaying && !this.isPaused,
      driving: true,
      rpm,
      throttle: Math.max(0, rawThrottle),
      driftIntensity: 0,
      rainIntensity: WEATHER_PRESETS[this.weather].rainIntensity,
      walkSpeed: 0,
      boosting: boost,
      inCockpit: false,
      revLimiter: false,
      cylinders: 4,
      policeWantedStars: this.wantedStars,
      nearestPoliceDist: this.getNearestPoliceDist(this.bike.x, this.bike.z),
    });
  }

  private stepHeliPhysics(dt: number) {
    const fwdIn =
      (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp') ? 1 : 0) -
      (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown') ? 1 : 0);
    const yawIn =
      (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft') ? 1 : 0) -
      (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight') ? 1 : 0);
    const ascend = this.heldKeys.has('Space') ? 1 : 0;
    const descend = this.heldKeys.has('KeyQ') || this.heldKeys.has('ControlLeft') ? 1 : 0;
    const boost = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight') ? 1.45 : 1.0;

    this.helicopter.yaw += yawIn * 1.65 * dt;
    const fwdX = Math.sin(this.helicopter.yaw);
    const fwdZ = Math.cos(this.helicopter.yaw);

    const targetVx = fwdX * fwdIn * 36 * boost;
    const targetVz = fwdZ * fwdIn * 36 * boost;
    this.helicopter.vx += (targetVx - this.helicopter.vx) * (1 - Math.exp(-dt * 2.5));
    this.helicopter.vz += (targetVz - this.helicopter.vz) * (1 - Math.exp(-dt * 2.5));

    const targetVy = (ascend - descend) * 14;
    this.helicopter.vy += (targetVy - this.helicopter.vy) * (1 - Math.exp(-dt * 4));

    this.helicopter.x = THREE.MathUtils.clamp(this.helicopter.x + this.helicopter.vx * dt, -490, 490);
    this.helicopter.z = THREE.MathUtils.clamp(this.helicopter.z + this.helicopter.vz * dt, -490, 490);
    const heliFloor = this.getGroundHeight(this.helicopter.x, this.helicopter.z, this.helicopter.y);
    this.helicopter.y = THREE.MathUtils.clamp(this.helicopter.y + this.helicopter.vy * dt, heliFloor, 145);

    this.helicopter.tiltGroup.rotation.x = fwdIn * 0.16;
    this.helicopter.tiltGroup.rotation.z = yawIn * 0.14;
    this.helicopter.rotorSpeed = 16 + (this.helicopter.y > 0.2 ? 10 : 0);
    this.helicopter.mainRotor.rotation.y += this.helicopter.rotorSpeed * dt;
    this.helicopter.tailRotor.rotation.x += this.helicopter.rotorSpeed * 1.4 * dt;

    this.helicopter.root.position.set(this.helicopter.x, this.helicopter.y, this.helicopter.z);
    this.helicopter.root.rotation.y = this.helicopter.yaw;

    const speedKmh = Math.hypot(this.helicopter.vx, this.helicopter.vz) * 3.6;
    this.lastRpm = 4200 + Math.round(speedKmh * 15);
    this.lastGear = 1;
    this.sound.updateLoop({
      active: this.isPlaying && !this.isPaused,
      driving: true,
      rpm: 3100,
      throttle: 0.45,
      driftIntensity: 0,
      rainIntensity: WEATHER_PRESETS[this.weather].rainIntensity,
      walkSpeed: 0,
      boosting: boost > 1,
      inCockpit: false,
      revLimiter: false,
      cylinders: 6,
      policeWantedStars: this.wantedStars,
      nearestPoliceDist: this.getNearestPoliceDist(this.helicopter.x, this.helicopter.z),
    });
  }

  private stepWalkingPhysics(dt: number) {
    if (this.justPressed.has('KeyF')) {
      this.isPeekingRoof = false;
      this.toggleExitOrEnterCar();
      return;
    }
    if (this.justPressed.has('KeyO')) this.toggleHood();
    if (this.justPressed.has('KeyP')) this.toggleTrunk();
    if (this.justPressed.has('KeyR')) this.toggleRoofPeek();
    if (this.justPressed.has('KeyC')) this.cycleCamera();
    if (this.justPressed.has('KeyV')) this.cycleWeather();
    if (this.justPressed.has('KeyM')) this.cycleMusicStation();
    if (this.justPressed.has('KeyK')) this.toggleCompanion();
    if (this.justPressed.has('Digit1')) this.selectWeapon('unarmed');
    if (this.justPressed.has('Digit2')) this.selectWeapon('pistol');
    if (this.justPressed.has('Digit3')) this.selectWeapon('smg');
    if (this.justPressed.has('KeyJ') || this.justPressed.has('Enter')) {
      this.fireActiveWeapon();
    }

    let moveFwd =
      (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp') ? 1 : 0) -
      (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown') ? 1 : 0);
    let strafe =
      (this.heldKeys.has('KeyD') ? 1 : 0) -
      (this.heldKeys.has('KeyA') ? 1 : 0);
    let turnKeys =
      (this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyQ') ? 1 : 0) -
      (this.heldKeys.has('ArrowRight') ? 1 : 0);
    let wantsSprint =
      (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')) && this.stamina > 3;
    let padJump = false;

    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      const lx = Math.abs(pad.axes[0] ?? 0) > 0.14 ? (pad.axes[0] ?? 0) : 0;
      const ly = Math.abs(pad.axes[1] ?? 0) > 0.14 ? -(pad.axes[1] ?? 0) : 0;
      const rx = Math.abs(pad.axes[2] ?? 0) > 0.14 ? -(pad.axes[2] ?? 0) : 0;
      if (Math.abs(ly) > Math.abs(moveFwd)) moveFwd = ly;
      if (Math.abs(lx) > Math.abs(strafe)) strafe = lx;
      if (Math.abs(rx) > Math.abs(turnKeys)) turnKeys = rx;
      if (pad.buttons[5]?.pressed && this.stamina > 3) wantsSprint = true;
      if ((pad.buttons[7]?.value ?? 0) > 0.5) this.fireActiveWeapon();

      const padEdge = (idx: number) => Boolean(pad.buttons[idx]?.pressed && !this.prevPadButtons[idx]);
      if (padEdge(0)) padJump = true;
      if (padEdge(2)) this.justPressed.add('KeyE');
      if (padEdge(4)) this.cycleCamera();
      if (padEdge(3)) {
        this.prevPadButtons = pad.buttons.map((b) => b.pressed);
        this.toggleExitOrEnterCar();
        return;
      }
      this.prevPadButtons = pad.buttons.map((b) => b.pressed);
    }

    this.playerYaw += turnKeys * 2.4 * dt;

    const isMoving = Math.abs(moveFwd) > 0.05 || Math.abs(strafe) > 0.05;
    if (wantsSprint && isMoving) this.stamina = Math.max(0, this.stamina - dt * 22);
    else this.stamina = Math.min(100, this.stamina + dt * 15);

    const targetSpeed = isMoving ? (wantsSprint ? 8.2 : 4.2) : 0;
    this.walkSpeed += (targetSpeed - this.walkSpeed) * (1 - Math.exp(-dt * 12));

    if (isMoving) {
      const fwdX = Math.sin(this.playerYaw);
      const fwdZ = Math.cos(this.playerYaw);
      const rightX = -Math.cos(this.playerYaw);
      const rightZ = Math.sin(this.playerYaw);

      let vx = fwdX * moveFwd + rightX * strafe;
      let vz = fwdZ * moveFwd + rightZ * strafe;
      const len = Math.hypot(vx, vz) || 1;
      vx = (vx / len) * this.walkSpeed;
      vz = (vz / len) * this.walkSpeed;

      this.playerX += vx * dt;
      this.playerZ += vz * dt;
    }

    if ((this.justPressed.has('Space') || padJump) && this.isGrounded) {
      this.playerVy = 6.2;
      this.isGrounded = false;
    }

    const groundY = this.getGroundHeight(this.playerX, this.playerZ, this.playerY);
    this.playerVy -= 18 * dt;
    this.playerY += this.playerVy * dt;
    if (this.playerY <= groundY) {
      if (this.playerVy < -14) {
        const fallDmg = Math.min(48, Math.round((Math.abs(this.playerVy) - 13) * 3.2));
        this.damagePlayer(fallDmg, 'Rooftop Fall');
      }
      this.playerY = groundY;
      this.playerVy = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    this.resolveColliderPush(
      this.playerX,
      this.playerZ,
      0.55,
      (nx, nz) => {
        this.playerX = nx;
        this.playerZ = nz;
      },
      this.playerY,
    );

    if (!this.insideBuilding && this.playerY < 2.2) {
      // Exact OBB solid collision against player's parked car + stranded cars + moving/stopped traffic & police cars!
      const hitPersonal = this.resolveCarOBB(
        this.playerX,
        this.playerZ,
        0.55,
        this.carX,
        this.carZ,
        this.carYaw,
        1.02,
        2.25,
      );
      if (hitPersonal) {
        this.playerX = hitPersonal.nx;
        this.playerZ = hitPersonal.nz;
      }

      for (const sm of this.city.strandedMotorists) {
        const hitSm = this.resolveCarOBB(this.playerX, this.playerZ, 0.55, sm.x, sm.z, sm.yaw, 1.02, 2.25);
        if (hitSm) {
          this.playerX = hitSm.nx;
          this.playerZ = hitSm.nz;
        }
      }

      for (const tc of this.city.trafficCars) {
        if (tc.destroyedTimer > 0) continue;
        const hitTc = this.resolveCarOBB(this.playerX, this.playerZ, 0.55, tc.x, tc.z, tc.yaw, 1.02, 2.25);
        if (hitTc) {
          this.playerX = hitTc.nx;
          this.playerZ = hitTc.nz;
          const tcSpeed = tc.stunTimer > 0 ? Math.hypot(tc.vx, tc.vz) : tc.currentSpeed;
          if (tcSpeed > 3.2) {
            this.playerVy = Math.max(this.playerVy, 4.6);
            this.isGrounded = false;
            this.playerX += hitTc.ux * 1.1;
            this.playerZ += hitTc.uz * 1.1;
            tc.stunTimer = 1.6;
            tc.vx *= 0.25;
            tc.vz *= 0.25;
            this.damagePlayer(Math.min(28, Math.round(tcSpeed * 1.5)), 'Traffic Vehicle');
          }
        }
      }

      for (const pc of this.city.policeCars) {
        if (pc.destroyedTimer > 0) continue;
        const hitPc = this.resolveCarOBB(this.playerX, this.playerZ, 0.55, pc.x, pc.z, pc.yaw, 1.02, 2.25);
        if (hitPc) {
          this.playerX = hitPc.nx;
          this.playerZ = hitPc.nz;
          const pcSpeed = pc.pursuing || pc.stunTimer > 0 ? Math.hypot(pc.vx, pc.vz) : 14.5;
          if (pcSpeed > 3.2 && !pc.stoppedForArrest) {
            this.playerVy = Math.max(this.playerVy, 4.4);
            this.isGrounded = false;
            this.playerX += hitPc.ux * 0.9;
            this.playerZ += hitPc.uz * 0.9;
            pc.vx *= 0.3;
            pc.vz *= 0.3;
            this.damagePlayer(Math.min(24, Math.round(pcSpeed * 1.2)), 'Police Cruiser');
          }
        }
      }
    }

    this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.character.root.rotation.set(this.isPeekingRoof ? 0.22 : 0, this.playerYaw, 0);
    this.character.animateStride(this.walkSpeed, this.elapsed, this.isGrounded);

    // Hide character head/hair/eyewear in First-Person POV so camera never clips inside player's skull!
    const hideHeadInFp = this.walkingCameraMode === 'first_person' && !this.isPeekingRoof;
    for (const child of this.character.bodyGroup.children) {
      if (child.position.y >= 1.5) {
        child.visible = !hideHeadInFp;
      }
    }

    if (this.activeWeapon !== 'unarmed' || this.meleeAnimTimer > 0) {
      this.character.rightArmPivot.rotation.x = this.meleeAnimTimer > 0 ? -1.4 : -1.22;
    }
    if (this.gunGroup) {
      this.gunGroup.position.z = 0.08 - this.recoilKick * 0.16;
      this.gunGroup.rotation.x = -this.recoilKick * 0.9;
    }

    this.sound.updateLoop({
      active: this.isPlaying && !this.isPaused,
      driving: false,
      rpm: 0,
      throttle: 0,
      driftIntensity: 0,
      rainIntensity: WEATHER_PRESETS[this.weather].rainIntensity,
      walkSpeed: this.walkSpeed,
      boosting: false,
      inCockpit: false,
      revLimiter: false,
      policeWantedStars: this.wantedStars,
      nearestPoliceDist: this.getNearestPoliceDist(this.playerX, this.playerZ),
    });
  }

  private getNearestPoliceDist(x: number, z: number): number {
    let minD = 999;
    for (const pc of this.city.policeCars) {
      if (pc.destroyedTimer > 0) continue;
      const d = Math.hypot(x - pc.x, z - pc.z);
      if (d < minD) minD = d;
    }
    return minD;
  }

  private stepPoliceWantedAndBusted(dt: number, actorX: number, actorZ: number) {
    if (this.wantedStars <= 0 || this.insideBuilding) {
      this.arrestProgress = 0;
      return;
    }

    const nearestCruiserDist = this.getNearestPoliceDist(actorX, actorZ);
    let nearestOfficerDist = 999;
    for (const off of this.city.policeOfficers) {
      if (!off.active || off.knockedTimer > 0) continue;
      const d = Math.hypot(actorX - off.x, actorZ - off.z);
      if (d < nearestOfficerDist) nearestOfficerDist = d;
    }

    const nearestThreatDist = Math.min(nearestCruiserDist, nearestOfficerDist);
    const speed =
      this.mode === 'driving'
        ? this.activeTransport === 'car'
          ? Math.hypot(this.carVx, this.carVz)
          : this.activeTransport === 'bike'
            ? Math.hypot(this.bike.vx, this.bike.vz)
            : Math.hypot(this.helicopter.vx, this.helicopter.vz)
        : this.walkSpeed;

    // Active Officer Arrest Charge (0% -> 100%) when Officers corner you up close or pin a slow car
    const officerPinning = nearestOfficerDist < 4.2 && this.playerY < 3.0;
    const cruiserPinning = nearestCruiserDist < 7.5 && speed < 3.5;

    if ((officerPinning || cruiserPinning) && this.activeTransport !== 'heli') {
      this.arrestProgress = Math.min(100, this.arrestProgress + dt * (officerPinning ? 45 : 32));
      this.bustedTimer = (this.arrestProgress / 100) * 3.4;
      if (this.arrestProgress >= 100) {
        this.bustedTimer = 0;
        this.arrestProgress = 0;
        this.wantedStars = 0;
        this.wantedEvadeTimer = 0;
        this.callbacks.onEarnMoney(-800, 'Police Bail Fine');
        this.clearStolenCar();
        this.activeTransport = 'car';
        this.mode = 'walking';
        this.playerX = -45;
        this.playerZ = -140;
        this.playerY = this.getGroundHeight(-45, -140, 0);
        this.carX = -35;
        this.carZ = -140;
        this.vehicle.root.position.set(this.carX, 0, this.carZ);
        this.character.root.visible = true;
        this.showToast('BUSTED & ARRESTED by Veridia Police! -$800 Bail Fee.');
      }
      return;
    } else {
      this.arrestProgress = Math.max(0, this.arrestProgress - dt * 28);
      this.bustedTimer = Math.max(0, this.bustedTimer - dt * 2);
    }

    // Evade check
    if (nearestThreatDist > 115 || (this.activeTransport === 'heli' && this.helicopter.y > 28)) {
      this.wantedEvadeTimer += dt;
      if (this.wantedEvadeTimer >= 12) {
        this.wantedStars = 0;
        this.wantedEvadeTimer = 0;
        this.arrestProgress = 0;
        this.sound.playRewardChime();
        this.callbacks.onEarnMoney(1500, 'Evaded Police Pursuit');
        this.showToast('Police Evaded! +$1,500 Heat Bonus');
      }
    } else {
      this.wantedEvadeTimer = Math.max(0, this.wantedEvadeTimer - dt * 1.5);
    }
  }

  private isNearPlayerCarHood(actorX: number, actorZ: number): boolean {
    if (this.mode !== 'walking' || this.insideBuilding || this.stolenCar) return false;
    const hoodX = this.carX + Math.sin(this.carYaw) * 2.35;
    const hoodZ = this.carZ + Math.cos(this.carYaw) * 2.35;
    return Math.hypot(actorX - hoodX, actorZ - hoodZ) <= 2.7;
  }

  private getNearestInteractable(actorX: number, actorZ: number): WorldInteractable | null {
    if (this.currentInterior) {
      let best: WorldInteractable | null = null;
      let bestDist = Infinity;
      for (const spot of this.currentInterior.interactSpots) {
        const d = Math.hypot(actorX - spot.x, actorZ - spot.z);
        if (d <= spot.radius && d < bestDist) {
          bestDist = d;
          best = {
            id: spot.id,
            kind: spot.action === 'exit' ? 'interior_exit' : 'bench',
            label: spot.label,
            sublabel: spot.sublabel,
            x: spot.x,
            z: spot.z,
            radius: spot.radius,
          };
        }
      }
      return best;
    }

    // Priority 0: Stranded Roadside Motorists needing hood repair ($1,200 reward)
    for (const sm of this.city.strandedMotorists) {
      if (sm.fixed) continue;
      if (Math.hypot(actorX - sm.x, actorZ - sm.z) <= 5.2) {
        return {
          id: sm.id,
          kind: 'stranded_car',
          label: `Fix ${sm.driverName}'s Broken Car`,
          sublabel: 'Repair open front hood & earn +$1,200',
          x: sm.x,
          z: sm.z,
          radius: 5.2,
          reward: 1200,
        };
      }
    }

    // Priority 0b: Standing in front of your own car's hood when broken down or damaged
    if (this.isNearPlayerCarHood(actorX, actorZ) && (this.isBrokenDown || this.vehicleHealth < 98 || this.hoodOpen)) {
      return {
        id: 'diy_hood_repair',
        kind: 'garage',
        label: this.isBrokenDown ? 'Pop Hood & Repair Engine' : 'Inspect & Tune Open Front Hood',
        sublabel: 'Restore 100% Engine Health (Free DIY)',
        x: this.carX,
        z: this.carZ,
        radius: 2.8,
      };
    }

    let nearest: WorldInteractable | null = null;
    let bestDist = Infinity;
    const { actorY } = this.getActiveActorCoords();
    for (const item of WORLD_INTERACTABLES) {
      if (item.kind === 'briefcase' && this.collectedBriefcases.has(item.id)) continue;
      if (item.kind === 'rooftop_access' && Math.abs(actorY - (item.y ?? 0.14)) > 4.0) continue;
      const dist = Math.hypot(actorX - item.x, actorZ - item.z);
      if (dist <= item.radius && dist < bestDist) {
        bestDist = dist;
        nearest = item;
      }
    }

    // Also allow talking to nearby friendly sidewalk NPCs on foot!
    if (!nearest && this.mode === 'walking' && actorY < 2.2) {
      for (const npc of this.city.pedestrians) {
        if (npc.knockedTimer > 0 || npc.aggroTimer > 0) continue;
        const d = Math.hypot(actorX - npc.x, actorZ - npc.z);
        if (d <= 3.2 && d < bestDist) {
          bestDist = d;
          nearest = {
            id: npc.id,
            kind: 'npc',
            label: `Talk to ${npc.name}`,
            sublabel: npc.role,
            x: npc.x,
            z: npc.z,
            radius: 3.2,
          };
        }
      }
    }

    return nearest;
  }

  public triggerNearestInteractable() {
    const { actorX, actorZ } = this.getActiveActorCoords();
    const nearest = this.getNearestInteractable(actorX, actorZ);
    if (!nearest) return;

    if (nearest.id === 'diy_hood_repair') {
      this.restoreCarBody();
      this.hoodOpen = true;
      this.sound.playRewardChime();
      this.showToast('Engine & Body Restored under Front Hood (100% HP)! Press O to close hood.');
      return;
    }

    if (nearest.kind === 'rooftop_access') {
      if (this.mode !== 'walking') {
        this.showToast('Exit vehicle (F) first to use Rooftop Elevator / Ladder!');
        return;
      }
      this.isPeekingRoof = false;
      this.playerX = nearest.targetX ?? nearest.x;
      this.playerZ = nearest.targetZ ?? nearest.z;
      this.playerY = nearest.targetY ?? 0.14;
      this.playerVy = 0;
      this.isGrounded = true;
      this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
      this.syncCompanionPose(0);
      this.sound.playDoorToggle();
      this.showToast(
        this.playerY > 4
          ? 'Arrived on Rooftop! Walk to edge & press R to Peek Down at the city!'
          : 'Returned down to street level.',
      );
      return;
    }

    if (nearest.kind === 'water_cooler') {
      this.drinkFreeWater();
      return;
    }

    if (nearest.kind === 'restaurant') {
      this.callbacks.onOpenModal?.('restaurant');
      return;
    }

    if (nearest.kind === 'gas_station') {
      this.callbacks.onOpenModal?.('fuel');
      return;
    }

    if (nearest.kind === 'stranded_car') {
      const sm = this.city.strandedMotorists.find((s) => s.id === nearest.id);
      if (sm && !sm.fixed) {
        sm.fixed = true;
        sm.driveStage = 'entering';
        sm.enterTimer = 0;
        sm.driveSpeed = 0;
        sm.respawnTimer = 28;
        this.sound.playRewardChime();
        this.callbacks.onEarnMoney(1200, `Helped ${sm.driverName}`);
        this.npcDialogue = {
          speaker: `${sm.driverName} (Stranded Motorist)`,
          text: 'Lifesaver! Thanks for fixing my engine under the hood — hopping in and heading home! (+$1,200)',
        };
        this.npcDialogueTimer = 6.5;
        this.showToast(`Fixed ${sm.driverName}'s Car (+$1,200)! Watch them get in & drive away!`);
        if (this.activeQuest?.type === 'mechanic_rush') {
          this.activeQuest.progressValue += 1;
        }
      }
      return;
    }

    if (this.currentInterior) {
      const spot = this.currentInterior.interactSpots.find((s) => s.id === nearest.id);
      if (!spot) return;
      if (spot.action === 'exit') {
        this.exitInterior();
      } else if (spot.action === 'drink_cooler') {
        this.drinkFreeWater();
      } else if (spot.action === 'eat_kitchen') {
        this.buyFoodOrDrink('Home Kitchen Meal', 0, 60, 55, 25, 35, false);
      } else if (spot.action === 'heal_clear_wanted') {
        this.healPlayerAndClearHeat(true);
        this.showToast('St. Jude ER Triage: 100% Health, Stamina & Police Heat Cleared!');
      } else if (spot.action === 'rest_house') {
        this.healPlayerAndClearHeat(true);
        this.advanceTimeHours(6);
        this.showToast('Oakwood Safehouse: Rested 6h & Wanted Level Cleared!');
      } else if (spot.action === 'open_garage') {
        this.restoreCarBody();
        this.callbacks.onOpenModal?.('garage');
      } else if (spot.action === 'open_dealership') {
        this.callbacks.onOpenModal?.('dealership');
      } else if (spot.action === 'open_character') {
        this.callbacks.onOpenModal?.('character');
      }
      return;
    }

    if (nearest.interiorId && this.mode === 'walking') {
      this.enterInterior(nearest.interiorId, nearest.x, nearest.z);
      return;
    }

    if (nearest.kind === 'npc') {
      const npc = this.city.pedestrians.find((p) => p.id === nearest.id);
      if (npc) {
        npc.talkTimer = 5.0;
        npc.yaw = Math.atan2(actorX - npc.x, actorZ - npc.z);
        this.npcDialogue = { speaker: `${npc.name} (${npc.role})`, text: npc.dialogue };
        this.npcDialogueTimer = 6.5;
        this.sound.playRewardChime();
      }
      return;
    }

    if (nearest.kind === 'hospital') {
      this.healPlayerAndClearHeat(true);
      this.showToast('St. Jude Hospital: Healed & Heat Cleared! Exit car (F) & press E to walk inside');
      return;
    }

    if (nearest.kind === 'house') {
      this.healPlayerAndClearHeat(true);
      this.showToast('Oakwood House: Heat Cleared! Exit car (F) & press E to step inside');
      return;
    }

    if (nearest.kind === 'police_hq') {
      if (this.wantedStars > 0) {
        this.wantedStars = 0;
        this.wantedEvadeTimer = 0;
        this.arrestProgress = 0;
        this.callbacks.onEarnMoney(-500, 'Police Precinct Fine');
        this.sound.playRewardChime();
        this.showToast('Paid $500 Fine — Wanted Level Cleared!');
      } else {
        this.showToast('Veridia Police Precinct: Clean record!');
      }
      return;
    }

    if (nearest.kind === 'briefcase') {
      if (this.mode === 'driving') {
        this.showToast('Exit your vehicle (F) to pick up the cash briefcase!');
      } else {
        this.collectedBriefcases.add(nearest.id);
        const reward = nearest.reward ?? 2500;
        this.callbacks.onEarnMoney(reward, nearest.label);
        this.callbacks.onInteract(nearest);
        this.sound.playRewardChime();
        this.showToast(`Collected ${nearest.label}: +$${reward.toLocaleString()}!`);
      }
      return;
    }

    if (nearest.kind === 'garage') {
      this.restoreCarBody();
    }
    this.callbacks.onInteract(nearest);
  }

  private checkWorldInteractionsAndQuests(dt: number) {
    const { actorX, actorZ } = this.getActiveActorCoords();

    if (this.justPressed.has('KeyE')) {
      this.triggerNearestInteractable();
    }

    if (this.activeQuest && this.activeQuestDef && !this.insideBuilding) {
      this.activeQuest.timeRemaining -= dt;
      if (this.activeQuest.timeRemaining <= 0) {
        const failed = this.activeQuestDef;
        this.activeQuest = null;
        this.activeQuestDef = null;
        this.city.questBeacon.visible = Boolean(this.waypointTarget);
        if (this.waypointTarget) {
          this.city.questBeacon.position.set(this.waypointTarget.x, 0, this.waypointTarget.z);
        }
        this.callbacks.onQuestFail(failed);
        this.showToast(`Mission Failed: ${failed.title}`);
        return;
      }

      const qDef = this.activeQuestDef;
      const distToTarget = Math.hypot(actorX - this.activeQuest.targetX, actorZ - this.activeQuest.targetZ);

      if (qDef.type === 'checkpoint_race' || qDef.type === 'courier_foot' || qDef.type === 'scavenger') {
        const requiresFootOk = !qDef.requiresFoot || this.mode === 'walking';
        const requiresCarOk = !qDef.requiresCar || this.mode === 'driving';
        if (distToTarget < 8.5 && requiresFootOk && requiresCarOk) {
          this.activeQuest.checkpointIndex += 1;
          this.activeQuest.progressValue = this.activeQuest.checkpointIndex;
          this.sound.playRewardChime();

          if (this.activeQuest.checkpointIndex >= qDef.checkpoints.length) {
            this.completeCurrentQuest();
          } else {
            const nextCp = qDef.checkpoints[this.activeQuest.checkpointIndex];
            this.activeQuest.targetX = nextCp.x;
            this.activeQuest.targetZ = nextCp.z;
            this.activeQuest.hintLabel = nextCp.label;
            this.city.questBeacon.position.set(nextCp.x, 0, nextCp.z);
            this.showToast(`Checkpoint ${this.activeQuest.checkpointIndex}/${qDef.checkpoints.length}`);
          }
        } else if (distToTarget < 8.5 && qDef.requiresFoot && this.mode === 'driving') {
          this.showToast('Step out of your vehicle (F) to capture this foot checkpoint!');
        }
      } else if (qDef.type === 'heist_escape') {
        if (this.activeQuest.checkpointIndex === 0) {
          this.activeQuest.hintLabel = 'Grab Bank Vault Stash in Downtown Plaza';
          if (distToTarget < 9) {
            this.activeQuest.checkpointIndex = 1;
            this.activeQuest.progressValue = 1;
            const escapeCp = qDef.checkpoints[1];
            this.activeQuest.targetX = escapeCp.x;
            this.activeQuest.targetZ = escapeCp.z;
            this.activeQuest.hintLabel = 'Escape 3-Star Cops -> Oakwood Safehouse!';
            this.city.questBeacon.position.set(escapeCp.x, 0, escapeCp.z);
            this.addWantedStars(3, 'Veridia Bank Vault Alarm!');
            this.sound.playRewardChime();
            this.showToast('VAULT STASH GRABBED! Outrun the 3-Star Cops to Oakwood Safehouse!');
          }
        } else {
          if (distToTarget < 11) {
            this.healPlayerAndClearHeat(true);
            this.completeCurrentQuest();
          }
        }
      } else if (qDef.type === 'bounty_hunt') {
        if (this.activeQuest.progressValue >= this.activeQuest.targetValue) {
          this.completeCurrentQuest();
        } else {
          let bestDist = Infinity;
          let tx = this.activeQuest.targetX;
          let tz = this.activeQuest.targetZ;
          let lbl = 'Syndicate Enforcer';
          for (const npc of this.city.pedestrians) {
            if (npc.hasGun && npc.knockedTimer <= 0) {
              const d = Math.hypot(npc.x - actorX, npc.z - actorZ);
              if (d < bestDist) {
                bestDist = d;
                tx = npc.x;
                tz = npc.z;
                lbl = `${npc.name} (${Math.round(d)}m)`;
              }
            }
          }
          this.activeQuest.targetX = tx;
          this.activeQuest.targetZ = tz;
          this.activeQuest.hintLabel = `Eliminate ${lbl}`;
          this.city.questBeacon.position.set(tx, 0, tz);
        }
      } else if (qDef.type === 'carjack_delivery') {
        if (!this.stolenCar) {
          this.activeQuest.hintLabel = 'Walk near ANY NPC Car/Taxi/Police & press [F]';
          let bestDist = Infinity;
          let tx = actorX;
          let tz = actorZ;
          for (const tc of this.city.trafficCars) {
            if (tc.destroyedTimer > 0) continue;
            const d = Math.hypot(tc.x - actorX, tc.z - actorZ);
            if (d < bestDist) {
              bestDist = d;
              tx = tc.x;
              tz = tc.z;
            }
          }
          this.activeQuest.targetX = tx;
          this.activeQuest.targetZ = tz;
          this.city.questBeacon.position.set(tx, 0, tz);
        } else {
          const drop = qDef.checkpoints[0];
          this.activeQuest.targetX = drop.x;
          this.activeQuest.targetZ = drop.z;
          this.activeQuest.hintLabel = `Deliver ${this.stolenCar.label} to Kurogane Dock`;
          this.city.questBeacon.position.set(drop.x, 0, drop.z);
          if (this.mode === 'driving' && Math.hypot(actorX - drop.x, actorZ - drop.z) < 12) {
            this.clearStolenCar();
            this.healPlayerAndClearHeat(true);
            this.completeCurrentQuest();
          }
        }
      } else if (qDef.type === 'heli_airlift') {
        if (this.activeTransport !== 'heli' || this.mode !== 'driving') {
          this.activeQuest.targetX = this.helicopter.x;
          this.activeQuest.targetZ = this.helicopter.z;
          this.activeQuest.hintLabel = 'Board AeroMed Helicopter [F] near Central Plaza';
          this.city.questBeacon.position.set(this.helicopter.x, 0, this.helicopter.z);
        } else {
          const cp = qDef.checkpoints[this.activeQuest.checkpointIndex];
          this.activeQuest.targetX = cp.x;
          this.activeQuest.targetZ = cp.z;
          this.activeQuest.hintLabel = cp.label;
          this.city.questBeacon.position.set(cp.x, cp.y ?? 0, cp.z);
          const distXZ = Math.hypot(this.helicopter.x - cp.x, this.helicopter.z - cp.z);
          const distY = Math.abs(this.helicopter.y - (cp.y ?? 0));
          if (distXZ < 15 && distY < 9.5) {
            this.activeQuest.checkpointIndex += 1;
            this.activeQuest.progressValue = this.activeQuest.checkpointIndex;
            this.sound.playRewardChime();
            if (this.activeQuest.checkpointIndex >= qDef.checkpoints.length) {
              this.completeCurrentQuest();
            } else {
              this.showToast('VIP Boarded Helicopter! Fly to St. Jude Hospital Helipad!');
            }
          }
        }
      } else if (qDef.type === 'stunt_jump') {
        if (this.stuntCooldown > 0) this.stuntCooldown -= dt;
        const airborneNow = this.mode === 'driving' && this.activeTransport === 'car' && this.isAirborne && this.carY > 1.4;
        if (airborneNow && !this.stuntWasAirborne && this.stuntCooldown <= 0) {
          this.stuntWasAirborne = true;
          this.stuntCooldown = 2.0;
          this.activeQuest.progressValue += 1;
          this.sound.playRewardChime();
          this.showToast(`Mega Stunt Air! (${this.activeQuest.progressValue}/${this.activeQuest.targetValue})`);
          if (this.activeQuest.progressValue >= this.activeQuest.targetValue) {
            this.completeCurrentQuest();
            return;
          }
        } else if (!this.isAirborne) {
          this.stuntWasAirborne = false;
        }
        const nextCp = qDef.checkpoints[Math.min(this.activeQuest.progressValue, qDef.checkpoints.length - 1)];
        this.activeQuest.targetX = nextCp.x;
        this.activeQuest.targetZ = nextCp.z;
        this.activeQuest.hintLabel = `Launch off ${nextCp.label}`;
        this.city.questBeacon.position.set(nextCp.x, 0, nextCp.z);
      } else if (qDef.type === 'mechanic_rush') {
        if (this.activeQuest.progressValue >= this.activeQuest.targetValue) {
          this.completeCurrentQuest();
        } else {
          let bestDist = Infinity;
          let tx = this.activeQuest.targetX;
          let tz = this.activeQuest.targetZ;
          let lbl = 'Broken Roadside Car';
          for (const sm of this.city.strandedMotorists) {
            if (!sm.fixed) {
              const d = Math.hypot(sm.x - actorX, sm.z - actorZ);
              if (d < bestDist) {
                bestDist = d;
                tx = sm.x;
                tz = sm.z;
                lbl = `Fix ${sm.driverName}'s Hood [E] (${Math.round(d)}m)`;
              }
            }
          }
          this.activeQuest.targetX = tx;
          this.activeQuest.targetZ = tz;
          this.activeQuest.hintLabel = lbl;
          this.city.questBeacon.position.set(tx, 0, tz);
        }
      } else if (qDef.type === 'drift_zone') {
        if (this.activeQuest.progressValue >= (qDef.targetScore ?? 5000)) {
          this.completeCurrentQuest();
        }
      } else if (qDef.type === 'speed_trap') {
        const speedKmh = Math.hypot(this.carVx, this.carVz) * 3.6;
        this.activeQuest.progressValue = Math.max(this.activeQuest.progressValue, Math.round(speedKmh));
        if (this.mode === 'driving' && distToTarget < 16 && speedKmh >= (qDef.targetSpeedKmh ?? 220)) {
          this.completeCurrentQuest();
        }
      }
    } else if (this.waypointTarget && !this.insideBuilding) {
      const dist = Math.hypot(actorX - this.waypointTarget.x, actorZ - this.waypointTarget.z);
      if (dist < 8.5) {
        this.showToast(`Arrived at ${this.waypointTarget.label}`);
        this.waypointTarget = null;
        this.city.questBeacon.visible = false;
      }
    }
  }

  private completeCurrentQuest() {
    if (!this.activeQuestDef) return;
    const completed = this.activeQuestDef;
    this.activeQuest = null;
    this.activeQuestDef = null;
    this.city.questBeacon.visible = false;
    this.sound.playRewardChime();
    this.callbacks.onEarnMoney(completed.reward, completed.title);
    this.callbacks.onQuestComplete(completed, completed.reward);
    this.showToast(`Mission Complete! +$${completed.reward.toLocaleString()}`);
  }

  private getActiveActorCoords(): { actorX: number; actorY: number; actorZ: number; actorYaw: number; vx: number; vz: number } {
    if (this.mode === 'walking') {
      return {
        actorX: this.playerX,
        actorY: this.playerY,
        actorZ: this.playerZ,
        actorYaw: this.playerYaw,
        vx: 0,
        vz: 0,
      };
    }
    if (this.activeTransport === 'bike') {
      return {
        actorX: this.bike.x,
        actorY: this.bike.y,
        actorZ: this.bike.z,
        actorYaw: this.bike.yaw,
        vx: this.bike.vx,
        vz: this.bike.vz,
      };
    }
    if (this.activeTransport === 'heli') {
      return {
        actorX: this.helicopter.x,
        actorY: this.helicopter.y,
        actorZ: this.helicopter.z,
        actorYaw: this.helicopter.yaw,
        vx: this.helicopter.vx,
        vz: this.helicopter.vz,
      };
    }
    return {
      actorX: this.carX,
      actorY: this.carY,
      actorZ: this.carZ,
      actorYaw: this.carYaw,
      vx: this.carVx,
      vz: this.carVz,
    };
  }

  private updateCamera(dt: number) {
    if (this.showcaseActive) {
      // Frame the player's actual car right in front of the camera (shifted slightly left of screen center so right-side Mod Dock never hides it!)
      const sinY = Math.sin(this.carYaw);
      const cosY = Math.cos(this.carYaw);
      const rightX = cosY;
      const rightZ = -sinY;
      const angle = this.carYaw + this.showcaseYaw;
      const dist =
        this.showcaseFocus === 'wheels'
          ? 4.1
          : this.showcaseFocus === 'engine'
            ? 4.4
            : this.showcaseFocus === 'exhaust'
              ? 4.5
              : 6.4;
      const targetH = this.showcaseFocus === 'engine' ? 2.15 : this.showcaseFocus === 'wheels' ? 0.95 : 1.75;
      const lookZShift =
        this.showcaseFocus === 'wheels'
          ? 1.1
          : this.showcaseFocus === 'engine'
            ? 1.5
            : this.showcaseFocus === 'exhaust'
              ? -1.8
              : 0;
      const camOffsetRight = 0.85; // shifts framing slightly right of car so car sits cleanly on open left/center!

      _targetCamPos.set(
        this.carX + Math.sin(angle) * dist + rightX * camOffsetRight,
        this.carY + targetH + this.showcasePitch * 2.2,
        this.carZ + Math.cos(angle) * dist + rightZ * camOffsetRight,
      );
      _targetLookAt.set(
        this.carX + sinY * lookZShift + rightX * 0.65,
        this.carY + (this.showcaseFocus === 'wheels' ? 0.45 : 0.88),
        this.carZ + cosY * lookZShift + rightZ * 0.65,
      );
      this.camera.fov += (50 - this.camera.fov) * (1 - Math.exp(-dt * 8));
      this.camera.updateProjectionMatrix();
      this.camPos.lerp(_targetCamPos, 1 - Math.exp(-dt * 8));
      this.camLook.lerp(_targetLookAt, 1 - Math.exp(-dt * 10));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    if (!this.isPlaying) {
      const orbitAngle = this.elapsed * 0.22 + 0.6;
      const radius = 8.4;
      _targetCamPos.set(
        this.carX + Math.sin(orbitAngle) * radius,
        2.65 + Math.sin(this.elapsed * 0.4) * 0.35,
        this.carZ + Math.cos(orbitAngle) * radius,
      );
      _targetLookAt.set(this.carX, 1.0, this.carZ);
      this.camera.position.lerp(_targetCamPos, 1 - Math.exp(-dt * 4));
      this.camera.lookAt(_targetLookAt);
      return;
    }

    const insideCam =
      this.mode === 'driving' &&
      this.activeTransport === 'car' &&
      !this.stolenCar &&
      this.isInsideCamera(this.cameraMode);
    const dampPos = insideCam ? 1 : 1 - Math.exp(-dt * 8.5);
    const dampLook = insideCam ? 1 : 1 - Math.exp(-dt * 12);

    if (this.mode === 'walking') {
      const yaw = this.playerYaw;
      if (this.isPeekingRoof && !this.insideBuilding) {
        // Over-the-Ledge Rooftop / Corner Peek Camera
        const lookYaw = yaw + this.camOrbitYaw * 0.9;
        const leanFwd = 1.05;
        _targetCamPos.set(
          this.playerX + Math.sin(yaw) * leanFwd,
          this.playerY + 1.98,
          this.playerZ + Math.cos(yaw) * leanFwd,
        );
        const downDrop = this.playerY > 3.5 ? -8.5 : -1.5;
        _targetLookAt.set(
          this.playerX + Math.sin(lookYaw) * 18,
          this.playerY + 1.4 + downDrop + this.camOrbitPitch * 10,
          this.playerZ + Math.cos(lookYaw) * 18,
        );
        this.camera.fov += (64 - this.camera.fov) * (1 - Math.exp(-dt * 8));
        this.camera.updateProjectionMatrix();
      } else if (this.walkingCameraMode === 'first_person') {
        // First-Person Eye-Level POV with zero skull clipping + clear weapon view
        _targetCamPos.set(
          this.playerX + Math.sin(yaw) * 0.16,
          this.playerY + 1.56,
          this.playerZ + Math.cos(yaw) * 0.16,
        );
        _targetLookAt.set(
          this.playerX + Math.sin(yaw) * 18,
          this.playerY + 1.52 + this.camOrbitPitch * 11,
          this.playerZ + Math.cos(yaw) * 18,
        );
        this.camera.fov += (66 - this.camera.fov) * (1 - Math.exp(-dt * 8));
        this.camera.updateProjectionMatrix();
      } else {
        const isWide = this.walkingCameraMode === 'wide_orbit' && !this.insideBuilding;
        const camYaw = isWide ? yaw + this.camOrbitYaw : yaw;
        let dist = this.insideBuilding ? 3.5 : isWide ? 7.2 : 4.5;
        let cx = this.playerX - Math.sin(camYaw) * dist;
        let cz = this.playerZ - Math.cos(camYaw) * dist;
        const cy =
          this.playerY + (this.insideBuilding ? 2.05 : isWide ? 3.2 + this.camOrbitPitch * 3.2 : 2.22 + this.camOrbitPitch * 1.4);

        if (!this.insideBuilding) {
          for (const b of this.city.colliders) {
            if (cx >= b.minX - 0.35 && cx <= b.maxX + 0.35 && cz >= b.minZ - 0.35 && cz <= b.maxZ + 0.35 && cy < b.height + 0.25) {
              dist = 1.6;
              cx = this.playerX - Math.sin(camYaw) * dist;
              cz = this.playerZ - Math.cos(camYaw) * dist;
              break;
            }
          }
        }
        _targetCamPos.set(cx, Math.max(this.playerY + 0.75, cy), cz);
        _targetLookAt.set(
          this.playerX + (isWide ? 0 : Math.sin(yaw) * 2.4),
          this.playerY + (isWide ? 1.25 : 1.45),
          this.playerZ + (isWide ? 0 : Math.cos(yaw) * 2.4),
        );
        this.camera.fov += ((isWide ? 62 : 58) - this.camera.fov) * (1 - Math.exp(-dt * 6));
        this.camera.updateProjectionMatrix();
      }
    } else if (this.activeTransport === 'heli') {
      const yaw = this.helicopter.yaw + this.camOrbitYaw;
      if (!this.pointerLockedDrag) {
        this.camOrbitYaw *= Math.exp(-dt * 2.2);
        this.camOrbitPitch *= Math.exp(-dt * 2.6);
      }
      _targetCamPos.set(
        this.helicopter.x - Math.sin(yaw) * 12.5,
        this.helicopter.y + 4.4 + this.camOrbitPitch * 4,
        this.helicopter.z - Math.cos(yaw) * 12.5,
      );
      _targetLookAt.set(
        this.helicopter.x + Math.sin(this.helicopter.yaw) * 3,
        this.helicopter.y + 1.3,
        this.helicopter.z + Math.cos(this.helicopter.yaw) * 3,
      );
    } else if (this.activeTransport === 'bike') {
      const yaw = this.bike.yaw + this.camOrbitYaw;
      if (!this.pointerLockedDrag) {
        this.camOrbitYaw *= Math.exp(-dt * 2.2);
        this.camOrbitPitch *= Math.exp(-dt * 2.6);
      }
      _targetCamPos.set(
        this.bike.x - Math.sin(yaw) * 4.9,
        this.bike.y + 2.05 + this.camOrbitPitch * 1.8,
        this.bike.z - Math.cos(yaw) * 4.9,
      );
      _targetLookAt.set(
        this.bike.x + Math.sin(this.bike.yaw) * 2.4,
        this.bike.y + 1.05,
        this.bike.z + Math.cos(this.bike.yaw) * 2.4,
      );
    } else {
      const speedKmh = Math.hypot(this.carVx, this.carVz) * 3.6;
      const yaw = this.carYaw + this.camOrbitYaw;
      if (!this.pointerLockedDrag) {
        this.camOrbitYaw *= Math.exp(-dt * 2.2);
        this.camOrbitPitch *= Math.exp(-dt * 2.6);
      }

      if (insideCam) {
        const eye =
          this.cameraMode === 'dash'
            ? this.vehicle.dashEyeOffset
            : this.cameraMode === 'passenger'
              ? this.vehicle.passengerEyeOffset
              : this.cameraMode === 'rear_cabin'
                ? this.vehicle.rearCabinEyeOffset
                : this.vehicle.cockpitEyeOffset;

        const sinY = Math.sin(this.carYaw);
        const cosY = Math.cos(this.carYaw);
        const worldEyeX = this.carX + eye.x * cosY + eye.z * sinY;
        const worldEyeZ = this.carZ - eye.x * sinY + eye.z * cosY;
        _targetCamPos.set(worldEyeX, this.carY + eye.y, worldEyeZ);

        const baseYawOffset = this.cameraMode === 'passenger' ? 0.14 : 0;
        const lookYaw = this.carYaw + baseYawOffset + this.camOrbitYaw * 0.95;
        const pitchDelta = this.camOrbitPitch * 12;
        _targetLookAt.set(
          worldEyeX + Math.sin(lookYaw) * 24,
          this.carY + eye.y - 0.14 + pitchDelta,
          worldEyeZ + Math.cos(lookYaw) * 24,
        );
      } else if (this.cameraMode === 'hood') {
        _targetCamPos.set(
          this.carX + Math.sin(this.carYaw) * 0.8,
          this.carY + 1.36,
          this.carZ + Math.cos(this.carYaw) * 0.8,
        );
        _targetLookAt.set(
          this.carX + Math.sin(this.carYaw + this.camOrbitYaw * 0.5) * 20,
          this.carY + 1.15 + this.camOrbitPitch * 8,
          this.carZ + Math.cos(this.carYaw + this.camOrbitYaw * 0.5) * 20,
        );
      } else if (this.cameraMode === 'bumper') {
        _targetCamPos.set(
          this.carX + Math.sin(this.carYaw) * 2.35,
          this.carY + 0.56,
          this.carZ + Math.cos(this.carYaw) * 2.35,
        );
        _targetLookAt.set(
          this.carX + Math.sin(this.carYaw + this.camOrbitYaw * 0.35) * 22,
          this.carY + 0.62 + this.camOrbitPitch * 6,
          this.carZ + Math.cos(this.carYaw + this.camOrbitYaw * 0.35) * 22,
        );
      } else if (this.cameraMode === 'cinematic') {
        const ang = this.carYaw + Math.sin(this.elapsed * 0.45) * 0.55 + this.camOrbitYaw;
        _targetCamPos.set(
          this.carX - Math.sin(ang) * 9.5,
          this.carY + 3.4 + this.camOrbitPitch * 2.5,
          this.carZ - Math.cos(ang) * 9.5,
        );
        _targetLookAt.set(this.carX, this.carY + 1.0, this.carZ);
      } else {
        const backDist = this.cameraMode === 'drift' ? 8.2 : 7.1;
        const height = (this.cameraMode === 'drift' ? 2.95 : 2.55) + this.camOrbitPitch * 2.2;
        const velMag = Math.hypot(this.carVx, this.carVz);
        let followYaw = yaw;
        if (this.cameraMode === 'drift' && velMag > 6) {
          const velYaw = Math.atan2(this.carVx, this.carVz);
          const diff = Math.atan2(Math.sin(velYaw - yaw), Math.cos(velYaw - yaw));
          followYaw = yaw + diff * 0.45;
        }
        _targetCamPos.set(
          this.carX - Math.sin(followYaw) * backDist,
          this.carY + Math.max(1.0, height),
          this.carZ - Math.cos(followYaw) * backDist,
        );
        _targetLookAt.set(
          this.carX + Math.sin(this.carYaw) * 3.2,
          this.carY + 1.1,
          this.carZ + Math.cos(this.carYaw) * 3.2,
        );
      }

      const baseFov =
        this.cameraMode === 'rear_cabin'
          ? 70
          : this.cameraMode === 'passenger' || this.cameraMode === 'cockpit'
            ? 64
            : 58;
      const targetFov = baseFov + Math.min(16, speedKmh * 0.06);
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-dt * 5));
      this.camera.updateProjectionMatrix();
    }

    this.camPos.lerp(_targetCamPos, dampPos);
    this.camLook.lerp(_targetLookAt, dampLook);

    if (this.camShake > 0.005) {
      this.camera.position.set(
        this.camPos.x + (Math.random() - 0.5) * this.camShake,
        this.camPos.y + (Math.random() - 0.5) * this.camShake * 0.7,
        this.camPos.z + (Math.random() - 0.5) * this.camShake,
      );
      this.camShake *= Math.exp(-dt * 12);
    } else {
      this.camera.position.copy(this.camPos);
      this.camShake = 0;
    }

    this.camera.lookAt(this.camLook);
  }

  private emitHudSnapshot() {
    const { actorX, actorZ, actorYaw, vx, vz } = this.getActiveActorCoords();
    const nearest = this.getNearestInteractable(actorX, actorZ);
    const loc = this.insideBuilding
      ? { cityName: 'Veridia Metro', districtName: `${this.insideBuilding.toUpperCase()} INTERIOR` }
      : this.city.getLocationNames(actorX, actorZ);

    const radarBlips: RadarBlip[] = [];
    if (!this.insideBuilding) {
      for (const item of WORLD_INTERACTABLES) {
        if (item.kind === 'briefcase' && this.collectedBriefcases.has(item.id)) continue;
        const kindMap: Record<InteractableKind, RadarBlip['kind']> = {
          garage: 'garage',
          dealership: 'dealership',
          tailor: 'tailor',
          kiosk: 'kiosk',
          quest_board: 'quest',
          briefcase: 'briefcase',
          bench: 'kiosk',
          hospital: 'hospital',
          house: 'house',
          police_hq: 'police',
          gas_station: 'fuel',
          restaurant: 'food',
          water_cooler: 'water',
          rooftop_access: 'roof',
          interior_exit: 'kiosk',
          npc: 'kiosk',
          stranded_car: 'quest',
        };
        radarBlips.push({ x: item.x, z: item.z, kind: kindMap[item.kind], label: item.label });
      }
      radarBlips.push({ x: this.bike.x, z: this.bike.z, kind: 'bike', label: 'Superbike' });
      radarBlips.push({ x: this.helicopter.x, z: this.helicopter.z, kind: 'heli', label: 'Helicopter' });
      for (const pc of this.city.policeCars) {
        if (pc.destroyedTimer <= 0 && (this.wantedStars > 0 || pc.pursuing)) {
          radarBlips.push({ x: pc.x, z: pc.z, kind: 'police', label: 'Police' });
        }
      }
      if (this.mode === 'walking') {
        radarBlips.push({ x: this.carX, z: this.carZ, kind: 'car', label: 'Your Car' });
      }
      if (this.activeQuest) {
        radarBlips.push({ x: this.activeQuest.targetX, z: this.activeQuest.targetZ, kind: 'target' });
      } else if (this.waypointTarget) {
        radarBlips.push({ x: this.waypointTarget.x, z: this.waypointTarget.z, kind: 'target' });
      }
    }

    const speedKmh =
      this.mode === 'driving' ? Math.round(Math.hypot(vx, vz) * 3.6) : Math.round(this.walkSpeed * 3.6);

    const hijack = this.findHijackableVehicle();
    const distBike = Math.hypot(this.playerX - this.bike.x, this.playerZ - this.bike.z);
    const distHeli = Math.hypot(this.playerX - this.helicopter.x, this.playerZ - this.helicopter.z);
    const distCar = Math.hypot(this.playerX - this.carX, this.playerZ - this.carZ);

    const canEnterCar =
      !this.insideBuilding &&
      this.mode === 'walking' &&
      (distCar <= 5.6 || distBike <= 3.6 || distHeli <= 4.8 || Boolean(hijack));

    let canHijackLabel: string | null = null;
    if (!this.insideBuilding && this.mode === 'walking') {
      if (distHeli <= 4.8) canHijackLabel = 'Fly AeroMed Helicopter';
      else if (distBike <= 3.6) canHijackLabel = 'Ride Apex V4 Superbike';
      else if (hijack && (distCar > 4.2 || hijack.dist <= distCar + 0.85)) {
        canHijackLabel = `Snatch / Enter ${hijack.label}`;
      }
    }

    const activeCarLabel =
      this.activeTransport === 'bike'
        ? 'Apex V4 Superbike'
        : this.activeTransport === 'heli'
          ? 'AeroMed Helicopter'
          : this.stolenCar
            ? this.stolenCar.label
            : CAR_CATALOG[this.carModelId].name;

    this.callbacks.onHudUpdate({
      mode: this.mode,
      speedKmh,
      rpm: this.mode === 'driving' ? this.lastRpm : 0,
      gear: this.mode === 'driving' ? this.lastGear : 1,
      transmissionMode: this.transmissionMode,
      revLimiter: this.revLimiter,
      nitro: Math.round(this.nitro),
      fuel: Math.round(this.fuel),
      outOfFuel: this.outOfFuel,
      jerryCans: this.jerryCans,
      isDrifting: this.isDrifting,
      driftAngleDeg: this.driftAngleDeg,
      driftComboScore: Math.round(this.driftComboScore),
      driftMultiplier: this.driftMultiplier,
      headlightsOn: this.headlightsOn,
      weather: this.weather,
      cameraMode: this.cameraMode,
      walkingCameraMode: this.walkingCameraMode,
      playerX: this.playerX,
      playerY: this.playerY,
      playerZ: this.playerZ,
      playerYaw: actorYaw,
      carX: this.carX,
      carZ: this.carZ,
      carYaw: this.carYaw,
      cityName: loc.cityName,
      districtName: loc.districtName,
      nearestInteractable: nearest,
      canEnterCar,
      activeQuest: this.activeQuest ? { ...this.activeQuest } : null,
      radarBlips,
      toastMessage: this.toastMessage,
      stamina: Math.round(this.stamina),
      playerHealth: Math.round(this.playerHealth),
      hunger: Math.round(this.hunger),
      thirst: Math.round(this.thirst),
      playerHurtFlash: this.hurtFlashTimer > 0,
      arrestProgress: Math.round(this.arrestProgress),
      detachedPartsCount: this.stolenCar
        ? 0
        : this.vehicle.damageableParts.filter((p) => p.detached).length,
      isPeekingRoof: this.isPeekingRoof,
      onRooftop: this.mode === 'walking' && !this.insideBuilding && this.playerY > 3.5,
      inGameClock: this.formatClock(),
      inGameDay: this.inGameDay,
      wantedStars: this.wantedStars,
      wantedEvadePct: Math.min(100, Math.round((this.wantedEvadeTimer / 12) * 100)),
      insideBuilding: this.insideBuilding,
      npcDialogue: this.npcDialogue,
      isAirborne: this.isAirborne || (this.activeTransport === 'heli' && this.helicopter.y > 0.5),
      vehicleHealth: Math.round(this.vehicleHealth),
      activeWeapon: this.activeWeapon,
      canHijackLabel,
      isDrivingStolen: Boolean(this.stolenCar),
      activeCarLabel,
      currentStation: this.currentStation,
      bassBoost: this.bassBoost,
      activeTransport: this.activeTransport,
      companionActive: this.companionActive,
      companionName: this.companionName,
      isBrokenDown: this.isBrokenDown,
      hoodOpen: this.hoodOpen,
      trunkOpen: this.trunkOpen,
      canRepairAtHood: this.isNearPlayerCarHood(actorX, actorZ),
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.destroyed) return;

      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      this.elapsed += dt;

      if (this.fireCooldown > 0) this.fireCooldown -= dt;
      if (this.meleeAnimTimer > 0) this.meleeAnimTimer -= dt;
      if (this.recoilKick > 0) this.recoilKick = Math.max(0, this.recoilKick - dt * 2.4);
      if (this.tracerTimer > 0) {
        this.tracerTimer -= dt;
        if (this.tracerTimer <= 0) {
          this.tracerLine.visible = false;
          this.muzzleFlashMesh.visible = false;
        }
      }
      if (this.enemyTracerTimer > 0) {
        this.enemyTracerTimer -= dt;
        if (this.enemyTracerTimer <= 0) {
          this.enemyTracerLine.visible = false;
        }
      }
      if (this.npcDialogueTimer > 0) {
        this.npcDialogueTimer -= dt;
        if (this.npcDialogueTimer <= 0) this.npcDialogue = null;
      }

      // Tumbling detached car body parts physics
      for (let i = this.detachedDebris.length - 1; i >= 0; i--) {
        const d = this.detachedDebris[i];
        d.life -= dt;
        d.vy -= 19 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += d.rx * dt;
        d.mesh.rotation.z += d.rz * dt;
        if (d.mesh.position.y <= 0.16) {
          d.mesh.position.y = 0.16;
          d.vy = Math.abs(d.vy) > 1.4 ? -d.vy * 0.36 : 0;
          d.vx *= 0.68;
          d.vz *= 0.68;
          d.rx *= 0.5;
          d.rz *= 0.5;
        }
        if (d.life <= 0) {
          this.scene.remove(d.mesh);
          this.detachedDebris.splice(i, 1);
        }
      }

      // Smoothly articulate car front hood, rear trunk, and silencer fire blast cones every frame
      if (!this.stolenCar) {
        const targetHood = this.hoodOpen ? -0.82 : 0;
        const targetTrunk = this.trunkOpen ? 0.85 : 0;
        this.vehicle.hoodPivot.rotation.x += (targetHood - this.vehicle.hoodPivot.rotation.x) * Math.min(1, dt * 8);
        this.vehicle.trunkPivot.rotation.x += (targetTrunk - this.vehicle.trunkPivot.rotation.x) * Math.min(1, dt * 8);

        if (this.flameBlastTimer > 0) {
          this.flameBlastTimer -= dt;
          const flick = 0.72 + Math.random() * 0.68 * this.flameBlastStrength;
          for (const fg of this.vehicle.exhaustFlames) {
            fg.visible = true;
            fg.scale.set(1, 1, flick);
          }
          if (Math.random() < 0.55) {
            const sinY = Math.sin(this.carYaw);
            const cosY = Math.cos(this.carYaw);
            const fHex = this.getFlameColorHex();
            for (const tip of this.vehicle.exhaustTipOffsets) {
              const wx = this.carX + tip.x * cosY + tip.z * sinY;
              const wz = this.carZ - tip.x * sinY + tip.z * cosY;
              this.weatherSys.spawnExhaustFire(wx, this.carY + tip.y, wz, this.carVx - sinY * 8, 0.25, this.carVz - cosY * 8, fHex);
            }
          }
        } else {
          this.flameBlastStrength = 0;
          for (const fg of this.vehicle.exhaustFlames) {
            fg.visible = false;
          }
        }

        if (this.showcaseActive && this.showcaseFocus === 'wheels') {
          this.wheelSpinAngle += dt * 3.8;
          for (const wm of this.vehicle.wheelMeshes) wm.rotation.x = this.wheelSpinAngle;
        }
      }

      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        const { actorX, actorZ } = this.getActiveActorCoords();

        this.sunLight.position.set(actorX + 55, 95, actorZ + 45);
        this.sunLight.target.position.set(actorX, 0, actorZ);

        if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
        if (this.policeFootAttackCooldown > 0) {
          this.policeFootAttackCooldown = Math.max(0, this.policeFootAttackCooldown - dt);
        }

        if (this.isPlaying && !this.isPaused) {
          // Real-world daily clock & Hunger / Thirst survival drain
          this.inGameMinutes += dt * 2.1;
          if (this.inGameMinutes >= 24 * 60) {
            this.inGameMinutes -= 24 * 60;
            this.inGameDay += 1;
          }
          const isSprinting = this.mode === 'walking' && this.walkSpeed > 5.5;
          this.hunger = Math.max(0, this.hunger - (isSprinting ? 0.3 : this.mode === 'walking' ? 0.16 : 0.08) * dt);
          this.thirst = Math.max(0, this.thirst - (isSprinting ? 0.42 : this.mode === 'walking' ? 0.22 : 0.11) * dt);
          if (this.hunger <= 0 || this.thirst <= 0) {
            this.playerHealth = Math.max(1, this.playerHealth - dt * 1.4);
          }

          if (this.mode === 'driving') {
            this.stepDrivingPhysics(dt);
          } else {
            this.stepWalkingPhysics(dt);
          }
          this.syncCompanionPose(dt);
          this.checkWorldInteractionsAndQuests(dt);
          this.stepPoliceWantedAndBusted(dt, actorX, actorZ);
        }

        const nightFactor = this.weatherSys.update(
          dt,
          this.weather,
          actorX,
          actorZ,
          this.scene,
          this.city.asphaltMaterial,
          this.sunLight,
          this.hemiLight,
        );

        if (!this.insideBuilding) {
          const { actorY, vx, vz } = this.getActiveActorCoords();
          const actorSpeedMs = this.mode === 'driving' ? Math.hypot(vx, vz) : this.walkSpeed;
          this.city.updateDynamic(
            dt,
            this.elapsed,
            this.collectedBriefcases,
            nightFactor,
            this.wantedStars,
            actorX,
            actorZ,
            actorY,
            this.mode === 'walking',
            actorSpeedMs,
            (npcName, dmg) => {
              this.damagePlayer(dmg, npcName);
            },
            (shooterName, sx, sy, sz, tx, ty, tz, dmg) => {
              this.sound.playGunshot(false);
              const posAttr = this.enemyTracerLine.geometry.getAttribute('position') as THREE.BufferAttribute;
              posAttr.setXYZ(0, sx, sy, sz);
              posAttr.setXYZ(1, tx, ty, tz);
              posAttr.needsUpdate = true;
              this.enemyTracerLine.visible = true;
              this.enemyTracerTimer = 0.09;

              if (this.mode === 'walking') {
                if (Math.random() < 0.72) {
                  this.damagePlayer(dmg, shooterName);
                }
              } else if (this.activeTransport === 'car') {
                this.sound.playImpact(0.22);
                const dirLen = Math.hypot(tx - sx, tz - sz) || 1;
                this.damagePlayerVehicle(Math.max(3, Math.round(dmg * 0.5)), (tx - sx) / dirLen, (tz - sz) / dirLen);
              } else {
                this.damagePlayer(Math.round(dmg * 0.7), shooterName);
              }
            },
            Boolean(this.stolenCar),
            (driverName, isPolice, _carColorHex, carLabel) => {
              this.yankPlayerOutOfStolenCar(driverName, isPolice, carLabel);
            },
          );
        }

        this.updateCamera(dt);

        if (this.toastTimer > 0) {
          this.toastTimer -= dt;
          if (this.toastTimer <= 0) this.toastMessage = null;
        }

        this.hudTimer += dt;
        if (this.hudTimer >= 0.055) {
          this.hudTimer = 0;
          if (this.distanceBufferKm >= 0.1) {
            this.callbacks.onRecordStats(0, 0, this.distanceBufferKm);
            this.distanceBufferKm = 0;
          }
          if (this.isPlaying) {
            this.emitHudSnapshot();
          }
        }
      }

      this.justPressed.clear();
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    this.detachedDebris.forEach((d) => this.scene.remove(d.mesh));
    this.detachedDebris = [];
    this.vehicle.dispose();
    this.stolenCar?.dispose();
    this.bike.dispose();
    this.helicopter.dispose();
    this.character.dispose();
    this.companion.dispose();
    this.currentInterior?.dispose();
    this.city.dispose();
    this.weatherSys.dispose();
    this.textures.dispose();
    this.pmremRT?.dispose();
    this.tracerLine.geometry.dispose();
    (this.tracerLine.material as THREE.Material).dispose();
    this.enemyTracerLine.geometry.dispose();
    (this.enemyTracerLine.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
