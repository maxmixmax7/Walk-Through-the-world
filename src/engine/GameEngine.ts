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
  QuestDefinition,
  RadarBlip,
  TransmissionMode,
  WeatherType,
  WorldInteractable,
} from '../types/game';
import {
  CAR_CATALOG,
  QUEST_CATALOG,
  WEATHER_PRESETS,
  WORLD_INTERACTABLES,
  computeCarStats,
} from '../data/catalog';
import { createProceduralTextures, ProceduralTextureSet } from '../three/textures';
import { buildVehicle, BuiltVehicle } from '../three/carBuilder';
import { buildCharacter, BuiltCharacter } from '../three/characterBuilder';
import { buildCity, BuiltCity, ColliderBox } from '../three/cityBuilder';
import { WeatherAndParticles } from '../three/weatherSystem';
import { SoundEngine } from '../audio/soundEngine';

// Pre-allocated math helpers outside render loop (zero GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onEarnMoney: (amount: number, reason: string) => void;
  onInteract: (interactable: WorldInteractable) => void;
  onQuestComplete: (quest: QuestDefinition, reward: number) => void;
  onQuestFail: (quest: QuestDefinition) => void;
  onRecordStats: (driftScore: number, topSpeed: number, distKm: number) => void;
  onPauseRequest: () => void;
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

  private isSoftwareGl = false;
  private frameId = 0;
  private destroyed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;

  // Game modes
  private isPlaying = false;
  private isPaused = false;
  private mode: 'driving' | 'walking' = 'driving';
  private weather: WeatherType = 'rainstorm';
  private cameraMode: CameraMode = 'chase';
  private transmissionMode: TransmissionMode = 'auto';
  private headlightsOn = true;

  // Vehicle physics state
  private carModelId: CarModelId = 'bmw_m5_cs';
  private carUpgrades!: CarUpgrades;
  private carX = 0;
  private carZ = 18;
  private carYaw = Math.PI; // facing -Z down central avenue
  private carVx = 0;
  private carVz = 0;
  private steerAngle = 0;
  private wheelSpinAngle = 0;
  private bodyPitch = 0;
  private bodyRoll = 0;
  private nitro = 100;
  private manualGear = 1; // -1 = R, 0 = N, 1..7 = Gears 1-7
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

  // On-foot player state
  private charConfig!: CharacterConfig;
  private playerX = -3;
  private playerY = 0;
  private playerZ = 18;
  private playerVy = 0;
  private playerYaw = Math.PI;
  private walkSpeed = 0;
  private stamina = 100;
  private isGrounded = true;

  // Camera state
  private camPos = new THREE.Vector3(0, 5, 30);
  private camLook = new THREE.Vector3(0, 1.5, 18);
  private camOrbitYaw = 0;
  private camOrbitPitch = 0;
  private camShake = 0;
  private hitstopTimer = 0;
  private pointerLockedDrag = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Quests & Collectibles
  private collectedBriefcases = new Set<string>();
  private activeQuest: ActiveQuestState | null = null;
  private activeQuestDef: QuestDefinition | null = null;
  private waypointTarget: { x: number; z: number; label: string } | null = null;

  // Toast & HUD throttle
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private hudTimer = 0;
  private distanceBufferKm = 0;

  // Input state: held vs edge-triggered
  private heldKeys = new Set<string>();
  private justPressed = new Set<string>();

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
    this.scene.background = new THREE.Color(preset.fogColor);
    this.scene.fog = new THREE.FogExp2(preset.fogColor, preset.fogDensity);

    // Studio & urban reflections environment map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.pmremRT.texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.2, 650);
    this.camera.position.copy(this.camPos);

    // 3-Point / Outdoor Balanced Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x88b4e8, 0x1a1e26, preset.ambientIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffedd5, preset.sunIntensity);
    this.sunLight.position.set(45, 75, 35);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    const d = 55;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 175;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    rimLight.position.set(-50, 35, -60);
    this.scene.add(rimLight);

    // Build Procedural Textures, City, Weather, Hero Car, and Character
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    this.city = buildCity(this.textures);
    this.scene.add(this.city.root);

    this.weatherSys = new WeatherAndParticles(this.scene);

    this.vehicle = buildVehicle(
      this.carModelId,
      this.carUpgrades,
      this.textures.contactShadowMap,
      !this.isSoftwareGl,
    );
    this.vehicle.root.position.set(this.carX, 0, this.carZ);
    this.vehicle.root.rotation.y = this.carYaw;
    this.scene.add(this.vehicle.root);

    this.character = buildCharacter(this.charConfig, this.textures.contactShadowMap);
    this.character.root.visible = false;
    this.scene.add(this.character.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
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
    this.pointerLockedDrag = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.pointerLockedDrag || !this.isPlaying || this.isPaused) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (this.mode === 'walking') {
      this.playerYaw -= dx * 0.006;
    } else {
      this.camOrbitYaw = THREE.MathUtils.clamp(this.camOrbitYaw - dx * 0.006, -1.75, 1.75);
      this.camOrbitPitch = THREE.MathUtils.clamp(this.camOrbitPitch - dy * 0.0045, -0.55, 0.45);
    }
  };

  private onPointerUp = () => {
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

  // Public API for React UI
  public setPlaying(playing: boolean) {
    this.isPlaying = playing;
    if (playing) {
      this.sound.unlock();
    }
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
    if (paused) {
      this.heldKeys.clear();
    }
  }

  public setWeather(w: WeatherType) {
    this.weather = w;
    this.showToast(`Weather: ${WEATHER_PRESETS[w].label}`);
  }

  public cycleWeather() {
    const order: WeatherType[] = ['clear_dusk', 'heavy_fog', 'rainstorm', 'midnight_downpour'];
    const next = order[(order.indexOf(this.weather) + 1) % order.length];
    this.setWeather(next);
    return next;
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

  public cycleCamera() {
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
    const inCockpit = this.mode === 'driving' && this.isInsideCamera(this.cameraMode);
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
    if (this.transmissionMode !== 'manual') {
      this.setTransmissionMode('manual');
    }
    if (this.manualGear < 7) {
      this.manualGear += 1;
      this.sound.playGearShift(true, this.carUpgrades.turboLevel > 0);
    }
  }

  public shiftDown() {
    if (this.mode !== 'driving') return;
    if (this.transmissionMode !== 'manual') {
      this.setTransmissionMode('manual');
    }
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
    const oldRoot = this.vehicle.root;
    this.scene.remove(oldRoot);
    this.vehicle.dispose();

    this.vehicle = buildVehicle(
      modelId,
      upgrades,
      this.textures.contactShadowMap,
      !this.isSoftwareGl,
    );
    this.vehicle.root.position.set(this.carX, 0, this.carZ);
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

    this.character = buildCharacter(config, this.textures.contactShadowMap);
    this.character.root.visible = wasVisible;
    this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.character.root.rotation.y = this.playerYaw;
    this.scene.add(this.character.root);
  }

  public toggleExitOrEnterCar() {
    if (this.mode === 'driving') {
      const speed = Math.hypot(this.carVx, this.carVz);
      if (speed > 8.5) {
        this.showToast('Slow down below 30 km/h to exit the vehicle');
        return;
      }
      this.mode = 'walking';
      this.carVx = 0;
      this.carVz = 0;
      this.throttleSmooth = 0;
      this.steerSmooth = 0;
      // Place character beside left driver door
      this.playerX = this.carX - Math.cos(this.carYaw) * 2.1;
      this.playerZ = this.carZ + Math.sin(this.carYaw) * 2.1;
      this.playerY = this.getGroundHeight(this.playerX, this.playerZ);
      this.playerYaw = this.carYaw;
      this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
      this.character.root.visible = true;
      this.updateCockpitVisibility();
      this.sound.playDoorToggle();
      this.showToast('Exploring on foot — Walk up to shops, briefcases, or press F to re-enter');
    } else {
      const dist = Math.hypot(this.playerX - this.carX, this.playerZ - this.carZ);
      if (dist > 5.2) {
        this.showToast('Move closer to your car or click Recall Vehicle');
        return;
      }
      this.mode = 'driving';
      this.character.root.visible = false;
      this.updateCockpitVisibility();
      this.sound.playDoorToggle();
      this.showToast(`Entered ${CAR_CATALOG[this.carModelId].name}`);
    }
  }

  public recallCarNearby() {
    if (this.mode === 'driving') return;
    // Place car cleanly on nearest road centerline or right beside player
    this.carX = this.playerX + Math.cos(this.playerYaw) * 3.8;
    this.carZ = this.playerZ - Math.sin(this.playerYaw) * 3.8;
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
    this.showToast('Vehicle delivered nearby');
  }

  public refillKioskBoost() {
    this.nitro = 100;
    this.stamina = 100;
    this.sound.playRewardChime();
    this.showToast('Espresso Boost: Nitro & Stamina 100% + $250 bonus!');
  }

  public startQuest(questId: string) {
    const q = QUEST_CATALOG.find((item) => item.id === questId);
    if (!q) return;

    this.activeQuestDef = q;
    const first = q.checkpoints[0];
    this.activeQuest = {
      questId: q.id,
      title: q.title,
      type: q.type,
      checkpointIndex: 0,
      totalCheckpoints: q.checkpoints.length,
      timeRemaining: q.timeLimitSec,
      progressValue: 0,
      targetValue: q.targetScore ?? q.targetSpeedKmh ?? q.checkpoints.length,
      targetX: first.x,
      targetZ: first.z,
    };

    this.city.questBeacon.position.set(first.x, 0, first.z);
    this.city.questBeacon.visible = true;
    this.waypointTarget = null;
    this.showToast(`Quest Started: ${q.title}`);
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

  private getGroundHeight(x: number, z: number): number {
    // Roads run along [-180, -90, 0, 90, 180] with half-width 11
    const onRoadX = [-180, -90, 0, 90, 180].some((r) => Math.abs(x - r) <= 11.2);
    const onRoadZ = [-180, -90, 0, 90, 180].some((r) => Math.abs(z - r) <= 11.2);
    if (onRoadX || onRoadZ) return 0;
    // Inside blocks = raised sidewalk y = 0.14
    if (Math.abs(x) < 170 && Math.abs(z) < 170) return 0.14;
    return 0;
  }

  private resolveColliderPush(
    x: number,
    z: number,
    radius: number,
    apply: (nx: number, nz: number, hitNormalX: number, hitNormalZ: number) => void,
  ): boolean {
    let hit = false;
    let nx = x;
    let nz = z;
    let hnx = 0;
    let hnz = 0;

    // City outer seawall bounds
    const maxBound = 262 - radius;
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
          // Inside AABB fallback: push out along shallowest axis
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

    if (hit) {
      apply(nx, nz, hnx, hnz);
    }
    return hit;
  }

  private stepDrivingPhysics(dt: number) {
    const stats = computeCarStats(this.carModelId, this.carUpgrades);
    const maxSpeedMs = stats.topSpeedKmh / 3.6;

    // Read keyboard + optional physical Gamepad controller (analog triggers & stick)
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
      if (rx !== 0) {
        this.camOrbitYaw = THREE.MathUtils.clamp(this.camOrbitYaw + rx * 2.2 * dt, -1.75, 1.75);
      }
      if (ry !== 0) {
        this.camOrbitPitch = THREE.MathUtils.clamp(this.camOrbitPitch + ry * 1.4 * dt, -0.55, 0.45);
      }

      const padEdge = (idx: number) => Boolean(pad.buttons[idx]?.pressed && !this.prevPadButtons[idx]);
      if (padEdge(2)) this.shiftDown(); // X / Square
      if (padEdge(1)) this.shiftUp(); // B / Circle
      if (padEdge(3)) {
        this.toggleExitOrEnterCar(); // Y / Triangle
        this.prevPadButtons = pad.buttons.map((b) => b.pressed);
        return;
      }
      if (padEdge(4)) this.cycleCamera(); // LB
      this.prevPadButtons = pad.buttons.map((b) => b.pressed);
    }

    // Progressive throttle & steering ramps so keyboard never slams to insane speed
    this.throttleSmooth += (rawThrottle - this.throttleSmooth) * (1 - Math.exp(-dt * 6.5));
    const speedKmhNow = Math.hypot(this.carVx, this.carVz) * 3.6;
    const steerResponsiveness = speedKmhNow > 120 ? 5.2 : 7.8;
    this.steerSmooth += (rawSteer - this.steerSmooth) * (1 - Math.exp(-dt * steerResponsiveness));
    const throttle = Math.abs(this.throttleSmooth) < 0.02 ? 0 : this.throttleSmooth;
    const steerInput = Math.abs(this.steerSmooth) < 0.01 ? 0 : this.steerSmooth;

    if (this.justPressed.has('KeyH')) {
      this.sound.playHorn();
    }
    if (this.justPressed.has('KeyL')) {
      this.toggleHeadlights();
    }
    if (this.justPressed.has('KeyC')) {
      this.cycleCamera();
    }
    if (this.justPressed.has('KeyB')) {
      this.cycleInsideAngle();
    }
    if (this.justPressed.has('KeyV')) {
      this.cycleWeather();
    }
    if (this.justPressed.has('KeyG')) {
      this.toggleTransmissionMode();
    }
    if (this.justPressed.has('KeyX') || this.justPressed.has('BracketRight')) {
      this.shiftUp();
    }
    if (this.justPressed.has('KeyZ') || this.justPressed.has('BracketLeft')) {
      this.shiftDown();
    }
    if (this.justPressed.has('KeyF')) {
      this.toggleExitOrEnterCar();
      return;
    }

    // Local forward & right basis vectors (Car faces +Z when yaw = 0)
    const fwdX = Math.sin(this.carYaw);
    const fwdZ = Math.cos(this.carYaw);
    const rightX = Math.cos(this.carYaw);
    const rightZ = -Math.sin(this.carYaw);

    let forwardVel = this.carVx * fwdX + this.carVz * fwdZ;
    let lateralVel = this.carVx * rightX + this.carVz * rightZ;

    // Gear speed caps scaled to vehicle top speed
    const gearCapsKmh = [
      0,
      Math.round(stats.topSpeedKmh * 0.2),
      Math.round(stats.topSpeedKmh * 0.34),
      Math.round(stats.topSpeedKmh * 0.5),
      Math.round(stats.topSpeedKmh * 0.66),
      Math.round(stats.topSpeedKmh * 0.81),
      Math.round(stats.topSpeedKmh * 0.93),
      stats.topSpeedKmh,
    ];

    // Realistic street-car acceleration curve (0-100 km/h in ~3.2s for M5 CS, progressive buildup)
    const accelPower = 5.4 + stats.acceleration * 0.55;
    const boostMult = wantsBoost && throttle > 0 ? 1.32 : 1.0;
    if (wantsBoost && throttle > 0) {
      this.nitro = Math.max(0, this.nitro - dt * 24);
    } else {
      this.nitro = Math.min(100, this.nitro + dt * (this.isDrifting ? 11 : 4.2));
    }

    this.vehicle.nitroLeft.visible = wantsBoost && throttle > 0;
    this.vehicle.nitroRight.visible = wantsBoost && throttle > 0;
    if (this.vehicle.nitroLeft.visible) {
      const flicker = 0.8 + Math.random() * 0.55;
      this.vehicle.nitroLeft.scale.set(1, flicker, 1);
      this.vehicle.nitroRight.scale.set(1, flicker, 1);
    }

    let isBraking = false;
    this.revLimiter = false;

    if (this.transmissionMode === 'manual') {
      const g = this.manualGear;
      if (throttle > 0) {
        if (g === -1) {
          const revMax = -16;
          if (forwardVel > revMax) {
            forwardVel -= accelPower * 0.72 * throttle * dt;
          } else {
            this.revLimiter = true;
          }
        } else if (g === 0) {
          forwardVel *= Math.exp(-dt * 0.4);
          this.revLimiter = true;
        } else {
          const gearCapMs = (gearCapsKmh[g] * boostMult) / 3.6;
          const lowFloorMs = g > 1 ? (gearCapsKmh[g - 1] * 0.42) / 3.6 : 0;
          const torqueMult = 1.24 - (g - 1) * 0.095;
          const lugPenalty = forwardVel < lowFloorMs ? 0.55 : 1.0;

          if (forwardVel < gearCapMs) {
            const gearRatioProg = Math.max(0, forwardVel / Math.max(8, gearCapMs));
            const force =
              accelPower *
              throttle *
              boostMult *
              torqueMult *
              lugPenalty *
              Math.max(0.28, 1 - gearRatioProg * 0.48);
            forwardVel += force * dt;
          } else {
            this.revLimiter = true;
            forwardVel += (gearCapMs - forwardVel) * Math.min(1, dt * 6);
          }
        }
      } else if (throttle < 0) {
        if (Math.abs(forwardVel) > 0.6) {
          isBraking = true;
          const brakeDecel = (24 + this.carUpgrades.brakesLevel * 6) * Math.abs(throttle);
          forwardVel -= Math.sign(forwardVel) * brakeDecel * dt;
        } else {
          forwardVel = 0;
        }
      } else {
        forwardVel *= Math.exp(-dt * 0.55);
      }
    } else {
      // Automatic transmission: smooth, controllable progression
      if (throttle > 0) {
        const speedRatio = Math.max(0, forwardVel / (maxSpeedMs * boostMult));
        const force = accelPower * throttle * boostMult * Math.max(0.16, 1 - speedRatio * 0.82);
        forwardVel += force * dt;
        if (forwardVel >= maxSpeedMs * boostMult * 0.99) {
          this.revLimiter = true;
        }
      } else if (throttle < 0) {
        if (forwardVel > 1.0) {
          isBraking = true;
          const brakeDecel = (24 + this.carUpgrades.brakesLevel * 6) * Math.abs(throttle);
          forwardVel -= brakeDecel * dt;
        } else {
          forwardVel -= 8.5 * Math.abs(throttle) * dt;
        }
      } else {
        forwardVel *= Math.exp(-dt * 0.55);
      }
    }

    if (handbrake) {
      isBraking = true;
      forwardVel *= Math.exp(-dt * 1.15);
    }

    forwardVel = THREE.MathUtils.clamp(forwardVel, -17, maxSpeedMs * boostMult);

    // Smooth visual steering wheel angle & interior steering wheel rotation
    const highSpeedSteerLimit = 1 - THREE.MathUtils.clamp((speedKmhNow - 80) / 260, 0, 0.55);
    const targetSteer = steerInput * 0.42 * highSpeedSteerLimit;
    this.steerAngle += (targetSteer - this.steerAngle) * (1 - Math.exp(-dt * 11));
    this.vehicle.frontLeftSteer.rotation.y = this.steerAngle;
    this.vehicle.frontRightSteer.rotation.y = this.steerAngle;
    this.vehicle.steeringWheel.rotation.z = -this.steerAngle * 2.25;

    // Tire & Weather grip dynamics
    const weatherWetness = WEATHER_PRESETS[this.weather].roadWetness;
    const tireGripBonus = 1 + this.carUpgrades.tiresLevel * 0.14;
    const suspDriftBonus = this.carUpgrades.suspensionLevel === 2 ? 1.2 : 1.0;

    // Speed-damped turning angular velocity for planted, controllable cornering
    const speedFactor = THREE.MathUtils.clamp(Math.abs(forwardVel) / 13, 0, 1);
    const reverseSign = forwardVel >= -0.2 ? 1 : -1;
    const turnRate =
      (1.38 + stats.handling * 0.08) *
      highSpeedSteerLimit *
      (handbrake ? 1.42 * suspDriftBonus : 1.0) *
      speedFactor *
      reverseSign;

    this.carYaw += steerInput * turnRate * dt;

    // Lateral grip (drifting when handbrake held or lateral slip exceeds threshold)
    const baseGrip = (handbrake ? 1.55 : 5.6) * tireGripBonus * (1 - weatherWetness * 0.24);
    lateralVel *= Math.exp(-dt * baseGrip);

    // Recompute world velocity from local forward + lateral
    const nFwdX = Math.sin(this.carYaw);
    const nFwdZ = Math.cos(this.carYaw);
    const nRightX = Math.cos(this.carYaw);
    const nRightZ = -Math.sin(this.carYaw);

    this.carVx = nFwdX * forwardVel + nRightX * lateralVel;
    this.carVz = nFwdZ * forwardVel + nRightZ * lateralVel;

    // Integrate position
    const prevX = this.carX;
    const prevZ = this.carZ;
    this.carX += this.carVx * dt;
    this.carZ += this.carVz * dt;

    // Collision against buildings & boundaries
    const hitBuilding = this.resolveColliderPush(this.carX, this.carZ, 2.05, (nx, nz, hnx, hnz) => {
      this.carX = nx;
      this.carZ = nz;
      const vn = this.carVx * hnx + this.carVz * hnz;
      if (vn < 0) {
        const impactStrength = Math.min(1, Math.abs(vn) / 28);
        this.carVx -= 1.45 * vn * hnx;
        this.carVz -= 1.45 * vn * hnz;
        this.carVx *= 0.65;
        this.carVz *= 0.65;
        if (impactStrength > 0.22) {
          this.camShake = Math.max(this.camShake, impactStrength * 0.65);
          this.hitstopTimer = 0.04; // brief 40ms simulation hitstop on heavy crash
          this.sound.playImpact(impactStrength);
          if (this.driftComboScore > 100) {
            this.driftComboScore = 0;
            this.driftMultiplier = 1;
            this.showToast('Drift combo broken!');
          }
        }
      }
    });

    // Collision against AI traffic cars
    for (const tc of this.city.trafficCars) {
      const dx = this.carX - tc.x;
      const dz = this.carZ - tc.z;
      const distSq = dx * dx + dz * dz;
      const minDist = 3.2;
      if (distSq < minDist * minDist && distSq > 0.001) {
        const dist = Math.sqrt(distSq);
        const push = minDist - dist;
        const ux = dx / dist;
        const uz = dz / dist;
        this.carX += ux * push;
        this.carZ += uz * push;
        this.carVx *= 0.55;
        this.carVz *= 0.55;
        this.camShake = Math.max(this.camShake, 0.35);
        this.sound.playImpact(0.5);
      }
    }

    // Distance traveled
    const movedDist = Math.hypot(this.carX - prevX, this.carZ - prevZ);
    this.distanceBufferKm += movedDist / 1000;

    // Suspension pitch & body roll weight transfer
    const targetPitch = THREE.MathUtils.clamp((throttle * -0.028) + (isBraking ? 0.045 : 0), -0.06, 0.06);
    const targetRoll = THREE.MathUtils.clamp(lateralVel * 0.0075 + steerInput * speedFactor * 0.028, -0.075, 0.075);
    this.bodyPitch += (targetPitch - this.bodyPitch) * (1 - Math.exp(-dt * 9));
    this.bodyRoll += (targetRoll - this.bodyRoll) * (1 - Math.exp(-dt * 9));

    this.vehicle.root.position.set(this.carX, 0, this.carZ);
    this.vehicle.root.rotation.y = this.carYaw;
    this.vehicle.chassisPivot.rotation.x = this.bodyPitch;
    this.vehicle.chassisPivot.rotation.z = this.bodyRoll;

    // Brake taillight flare
    this.vehicle.taillightMat.emissiveIntensity = isBraking ? 4.2 : 1.7;

    // Spin wheels
    this.wheelSpinAngle += (forwardVel / 0.36) * dt;
    for (const wm of this.vehicle.wheelMeshes) {
      wm.rotation.x = this.wheelSpinAngle;
    }

    // Drift detection & tire smoke / skidmarks / combo banking
    const totalSpeed = Math.hypot(this.carVx, this.carVz);
    const slipAngleRad = totalSpeed > 4 ? Math.atan2(Math.abs(lateralVel), Math.abs(forwardVel) + 0.1) : 0;
    this.driftAngleDeg = Math.round(THREE.MathUtils.radToDeg(slipAngleRad));
    this.isDrifting = !hitBuilding && totalSpeed > 7.5 && this.driftAngleDeg >= 13;

    if (this.isDrifting) {
      this.driftSettleTimer = 1.65;
      const ptsPerSec = (this.driftAngleDeg * 2.4 + totalSpeed * 4.5) * this.driftMultiplier;
      this.driftComboScore += ptsPerSec * dt;
      if (this.driftComboScore > 1200) this.driftMultiplier = 2;
      if (this.driftComboScore > 3200) this.driftMultiplier = 3;
      if (this.driftComboScore > 6500) this.driftMultiplier = 4;

      // Spawn rear tire smoke & skidmarks
      this.skidAccumulator += dt;
      if (this.skidAccumulator > 0.035) {
        this.skidAccumulator = 0;
        const rearCenterX = this.carX - nFwdX * 1.55;
        const rearCenterZ = this.carZ - nFwdZ * 1.55;
        const halfT = 0.85;
        const lx = rearCenterX + nRightX * halfT;
        const lz = rearCenterZ + nRightZ * halfT;
        const rx = rearCenterX - nRightX * halfT;
        const rz = rearCenterZ - nRightZ * halfT;

        this.weatherSys.spawnTireSmoke(lx, 0, lz, this.carVx, this.carVz);
        this.weatherSys.spawnTireSmoke(rx, 0, rz, this.carVx, this.carVz);
        this.weatherSys.spawnSkidmark(lx, lz, this.carYaw);
        this.weatherSys.spawnSkidmark(rx, rz, this.carYaw);
      }

      // Advance drift quest score if active
      if (this.activeQuest && this.activeQuest.type === 'drift_zone') {
        const distToPad = Math.hypot(this.carX - this.activeQuest.targetX, this.carZ - this.activeQuest.targetZ);
        if (distToPad < 52) {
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

    // Engine RPM, Gear Shift Audio & Sound Update
    const speedKmh = totalSpeed * 3.6;
    if (speedKmh > 20) {
      this.callbacks.onRecordStats(0, Math.round(speedKmh), 0);
    }

    const gearThresholds = [0, 48, 92, 138, 186, 236, 288, 360];
    let activeGear = 1;
    let rpm = 900;

    if (this.transmissionMode === 'auto') {
      if (forwardVel < -0.5) {
        activeGear = -1;
      } else if (speedKmh < 1.5 && Math.abs(throttle) === 0) {
        activeGear = 0;
      } else {
        activeGear = 1;
        for (let g = 1; g < gearThresholds.length; g++) {
          if (speedKmh > gearThresholds[g]) activeGear = Math.min(7, g + 1);
        }
      }
      if (activeGear !== this.autoGear && activeGear > 0 && this.autoGear > 0) {
        this.sound.playGearShift(activeGear > this.autoGear, this.carUpgrades.turboLevel > 0);
      }
      this.autoGear = activeGear;

      if (activeGear <= 0) {
        rpm = Math.round(920 + Math.min(2800, speedKmh * 60));
      } else {
        const low = gearThresholds[activeGear - 1];
        const high = gearThresholds[activeGear];
        const gearProgress = THREE.MathUtils.clamp((speedKmh - low) / Math.max(20, high - low), 0, 1);
        rpm = Math.round(
          980 + gearProgress * 6450 + (Math.abs(throttle) > 0 && speedKmh < 12 ? 1200 : 0),
        );
      }
    } else {
      activeGear = this.manualGear;
      if (activeGear === 0) {
        const targetNeutralRpm = throttle > 0 ? 7400 : 920;
        rpm = Math.round(this.lastRpm + (targetNeutralRpm - this.lastRpm) * Math.min(1, dt * 8));
      } else if (activeGear === -1) {
        const revProg = THREE.MathUtils.clamp(speedKmh / 65, 0, 1);
        rpm = Math.round(1050 + revProg * 5800 + (throttle > 0 ? 600 : 0));
      } else {
        const gearCapKmh = [
          0,
          Math.round(stats.topSpeedKmh * 0.2),
          Math.round(stats.topSpeedKmh * 0.34),
          Math.round(stats.topSpeedKmh * 0.5),
          Math.round(stats.topSpeedKmh * 0.66),
          Math.round(stats.topSpeedKmh * 0.81),
          Math.round(stats.topSpeedKmh * 0.93),
          stats.topSpeedKmh,
        ];
        const low = activeGear === 1 ? 0 : gearCapKmh[activeGear - 1] * 0.45;
        const high = gearCapKmh[activeGear];
        const prog = THREE.MathUtils.clamp((speedKmh - low) / Math.max(18, high - low), 0, 1);
        rpm = Math.round(1000 + prog * 6650 + (throttle > 0 && speedKmh < 10 ? 900 : 0));
        if (this.revLimiter) {
          rpm = 7550 + Math.round(Math.sin(this.elapsed * 45) * 200);
        }
      }
    }

    const cylinders =
      this.carModelId === 'lambo_huracan_sto'
        ? 10
        : this.carModelId === 'porsche_gt3_rs' || this.carModelId === 'nissan_gtr_nismo'
          ? 6
          : 8;

    this.sound.updateLoop({
      active: this.isPlaying && !this.isPaused,
      driving: true,
      rpm,
      throttle: Math.abs(throttle),
      driftIntensity: this.isDrifting ? Math.min(1, this.driftAngleDeg / 45) : 0,
      rainIntensity: WEATHER_PRESETS[this.weather].rainIntensity,
      walkSpeed: 0,
      boosting: wantsBoost && throttle > 0,
      inCockpit: this.isInsideCamera(this.cameraMode),
      revLimiter: this.revLimiter,
      cylinders,
    });

    this.lastRpm = rpm;
    this.lastGear = activeGear;
  }

  private lastRpm = 900;
  private lastGear = 1;

  private stepWalkingPhysics(dt: number) {
    if (this.justPressed.has('KeyF')) {
      this.toggleExitOrEnterCar();
      return;
    }
    if (this.justPressed.has('KeyC')) {
      this.cycleCamera();
    }
    if (this.justPressed.has('KeyV')) {
      this.cycleWeather();
    }

    // Movement relative to player facing yaw (+ optional Gamepad controller)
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

      const padEdge = (idx: number) => Boolean(pad.buttons[idx]?.pressed && !this.prevPadButtons[idx]);
      if (padEdge(0)) padJump = true; // A / Cross
      if (padEdge(2)) this.justPressed.add('KeyE'); // X / Square interact
      if (padEdge(4)) this.cycleCamera(); // LB
      if (padEdge(3)) {
        this.prevPadButtons = pad.buttons.map((b) => b.pressed);
        this.toggleExitOrEnterCar(); // Y / Triangle re-enter
        return;
      }
      this.prevPadButtons = pad.buttons.map((b) => b.pressed);
    }

    this.playerYaw += turnKeys * 2.4 * dt;

    const isMoving = Math.abs(moveFwd) > 0.05 || Math.abs(strafe) > 0.05;

    if (wantsSprint && isMoving) {
      this.stamina = Math.max(0, this.stamina - dt * 22);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 15);
    }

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

    // Jump
    if ((this.justPressed.has('Space') || padJump) && this.isGrounded) {
      this.playerVy = 6.2;
      this.isGrounded = false;
    }

    const groundY = this.getGroundHeight(this.playerX, this.playerZ);
    this.playerVy -= 18 * dt;
    this.playerY += this.playerVy * dt;
    if (this.playerY <= groundY) {
      this.playerY = groundY;
      this.playerVy = 0;
      this.isGrounded = true;
    }

    // Collide against buildings & parked car
    this.resolveColliderPush(this.playerX, this.playerZ, 0.55, (nx, nz) => {
      this.playerX = nx;
      this.playerZ = nz;
    });

    const dxCar = this.playerX - this.carX;
    const dzCar = this.playerZ - this.carZ;
    const carDist = Math.hypot(dxCar, dzCar);
    if (carDist < 1.85 && carDist > 0.001) {
      this.playerX = this.carX + (dxCar / carDist) * 1.85;
      this.playerZ = this.carZ + (dzCar / carDist) * 1.85;
    }

    this.character.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.character.root.rotation.y = this.playerYaw;
    this.character.animateStride(this.walkSpeed, this.elapsed, this.isGrounded);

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
    });
  }

  private checkWorldInteractionsAndQuests(dt: number) {
    const actorX = this.mode === 'driving' ? this.carX : this.playerX;
    const actorZ = this.mode === 'driving' ? this.carZ : this.playerZ;

    // Nearest interactable
    let nearest: WorldInteractable | null = null;
    let bestDist = Infinity;
    for (const item of WORLD_INTERACTABLES) {
      if (item.kind === 'briefcase' && this.collectedBriefcases.has(item.id)) continue;
      const dist = Math.hypot(actorX - item.x, actorZ - item.z);
      if (dist <= item.radius && dist < bestDist) {
        bestDist = dist;
        nearest = item;
      }
    }

    if (nearest && this.justPressed.has('KeyE')) {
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
      } else {
        this.callbacks.onInteract(nearest);
      }
    }

    // Active Quest progression
    if (this.activeQuest && this.activeQuestDef) {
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
        this.showToast(`Quest Failed: ${failed.title}`);
        return;
      }

      const qDef = this.activeQuestDef;
      const distToTarget = Math.hypot(actorX - this.activeQuest.targetX, actorZ - this.activeQuest.targetZ);

      if (qDef.type === 'checkpoint_race' || qDef.type === 'courier_foot' || qDef.type === 'scavenger') {
        const requiresFootOk = !qDef.requiresFoot || this.mode === 'walking';
        const requiresCarOk = !qDef.requiresCar || this.mode === 'driving';
        if (distToTarget < 7.5 && requiresFootOk && requiresCarOk) {
          this.activeQuest.checkpointIndex += 1;
          this.activeQuest.progressValue = this.activeQuest.checkpointIndex;
          this.sound.playRewardChime();

          if (this.activeQuest.checkpointIndex >= qDef.checkpoints.length) {
            this.completeCurrentQuest();
          } else {
            const nextCp = qDef.checkpoints[this.activeQuest.checkpointIndex];
            this.activeQuest.targetX = nextCp.x;
            this.activeQuest.targetZ = nextCp.z;
            this.city.questBeacon.position.set(nextCp.x, 0, nextCp.z);
            this.showToast(`Checkpoint ${this.activeQuest.checkpointIndex}/${qDef.checkpoints.length}`);
          }
        } else if (distToTarget < 7.5 && qDef.requiresFoot && this.mode === 'driving') {
          this.showToast('Step out of your car (F) to capture this foot checkpoint!');
        }
      } else if (qDef.type === 'drift_zone') {
        if (this.activeQuest.progressValue >= (qDef.targetScore ?? 4500)) {
          this.completeCurrentQuest();
        }
      } else if (qDef.type === 'speed_trap') {
        const speedKmh = Math.hypot(this.carVx, this.carVz) * 3.6;
        this.activeQuest.progressValue = Math.max(this.activeQuest.progressValue, Math.round(speedKmh));
        if (this.mode === 'driving' && distToTarget < 14 && speedKmh >= (qDef.targetSpeedKmh ?? 210)) {
          this.completeCurrentQuest();
        }
      }
    } else if (this.waypointTarget) {
      const dist = Math.hypot(actorX - this.waypointTarget.x, actorZ - this.waypointTarget.z);
      if (dist < 8) {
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
    this.showToast(`Quest Complete! +$${completed.reward.toLocaleString()}`);
  }

  private updateCamera(dt: number) {
    if (!this.isPlaying) {
      // Atmospheric Title Screen slow orbit around BMW M5 CS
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

    const insideCam = this.mode === 'driving' && this.isInsideCamera(this.cameraMode);
    const dampPos = insideCam ? 1 : 1 - Math.exp(-dt * 8.5);
    const dampLook = insideCam ? 1 : 1 - Math.exp(-dt * 12);

    if (this.mode === 'walking') {
      const yaw = this.playerYaw;
      const dist = 4.6;
      _targetCamPos.set(
        this.playerX - Math.sin(yaw) * dist,
        this.playerY + 2.25,
        this.playerZ - Math.cos(yaw) * dist,
      );
      _targetLookAt.set(
        this.playerX + Math.sin(yaw) * 2.5,
        this.playerY + 1.45,
        this.playerZ + Math.cos(yaw) * 2.5,
      );
      this.camera.fov += (58 - this.camera.fov) * (1 - Math.exp(-dt * 6));
      this.camera.updateProjectionMatrix();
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
        _targetCamPos.set(worldEyeX, eye.y, worldEyeZ);

        // Passenger slightly angles toward driver cockpit & windshield; Backseat looks straight down center cabin
        const baseYawOffset = this.cameraMode === 'passenger' ? 0.14 : 0;
        const lookYaw = this.carYaw + baseYawOffset + this.camOrbitYaw * 0.85;
        const pitchDelta = this.camOrbitPitch * 12;
        _targetLookAt.set(
          worldEyeX + Math.sin(lookYaw) * 24,
          eye.y - 0.14 + pitchDelta,
          worldEyeZ + Math.cos(lookYaw) * 24,
        );
      } else if (this.cameraMode === 'hood') {
        _targetCamPos.set(
          this.carX + Math.sin(this.carYaw) * 0.8,
          1.36,
          this.carZ + Math.cos(this.carYaw) * 0.8,
        );
        _targetLookAt.set(
          this.carX + Math.sin(this.carYaw + this.camOrbitYaw * 0.5) * 20,
          1.15 + this.camOrbitPitch * 8,
          this.carZ + Math.cos(this.carYaw + this.camOrbitYaw * 0.5) * 20,
        );
      } else if (this.cameraMode === 'bumper') {
        _targetCamPos.set(
          this.carX + Math.sin(this.carYaw) * 2.35,
          0.56,
          this.carZ + Math.cos(this.carYaw) * 2.35,
        );
        _targetLookAt.set(
          this.carX + Math.sin(this.carYaw + this.camOrbitYaw * 0.35) * 22,
          0.62 + this.camOrbitPitch * 6,
          this.carZ + Math.cos(this.carYaw + this.camOrbitYaw * 0.35) * 22,
        );
      } else if (this.cameraMode === 'cinematic') {
        const ang = this.carYaw + Math.sin(this.elapsed * 0.45) * 0.55 + this.camOrbitYaw;
        _targetCamPos.set(
          this.carX - Math.sin(ang) * 9.5,
          3.4 + this.camOrbitPitch * 2.5,
          this.carZ - Math.cos(ang) * 9.5,
        );
        _targetLookAt.set(this.carX, 1.0, this.carZ);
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
          Math.max(1.0, height),
          this.carZ - Math.cos(followYaw) * backDist,
        );
        _targetLookAt.set(
          this.carX + Math.sin(this.carYaw) * 3.2,
          1.1,
          this.carZ + Math.cos(this.carYaw) * 3.2,
        );
      }

      // Dynamic FOV widening with speed + nitro (slightly wider in rear_cabin so you see the interior framing)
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

    // Decaying camera shake on collisions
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
    const actorX = this.mode === 'driving' ? this.carX : this.playerX;
    const actorZ = this.mode === 'driving' ? this.carZ : this.playerZ;

    let nearest: WorldInteractable | null = null;
    let bestDist = Infinity;
    for (const item of WORLD_INTERACTABLES) {
      if (item.kind === 'briefcase' && this.collectedBriefcases.has(item.id)) continue;
      const dist = Math.hypot(actorX - item.x, actorZ - item.z);
      if (dist <= item.radius && dist < bestDist) {
        bestDist = dist;
        nearest = item;
      }
    }

    const radarBlips: RadarBlip[] = [];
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
      };
      radarBlips.push({ x: item.x, z: item.z, kind: kindMap[item.kind], label: item.label });
    }
    if (this.mode === 'walking') {
      radarBlips.push({ x: this.carX, z: this.carZ, kind: 'car', label: 'Your Car' });
    }
    if (this.activeQuest) {
      radarBlips.push({ x: this.activeQuest.targetX, z: this.activeQuest.targetZ, kind: 'target' });
    } else if (this.waypointTarget) {
      radarBlips.push({ x: this.waypointTarget.x, z: this.waypointTarget.z, kind: 'target' });
    }

    const speedKmh =
      this.mode === 'driving'
        ? Math.round(Math.hypot(this.carVx, this.carVz) * 3.6)
        : Math.round(this.walkSpeed * 3.6);

    const canEnterCar =
      this.mode === 'walking' && Math.hypot(this.playerX - this.carX, this.playerZ - this.carZ) <= 5.2;

    this.callbacks.onHudUpdate({
      mode: this.mode,
      speedKmh,
      rpm: this.mode === 'driving' ? this.lastRpm : 0,
      gear: this.mode === 'driving' ? this.lastGear : 1,
      transmissionMode: this.transmissionMode,
      revLimiter: this.revLimiter,
      nitro: Math.round(this.nitro),
      isDrifting: this.isDrifting,
      driftAngleDeg: this.driftAngleDeg,
      driftComboScore: Math.round(this.driftComboScore),
      driftMultiplier: this.driftMultiplier,
      headlightsOn: this.headlightsOn,
      weather: this.weather,
      cameraMode: this.cameraMode,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.mode === 'driving' ? this.carYaw : this.playerYaw,
      carX: this.carX,
      carZ: this.carZ,
      carYaw: this.carYaw,
      districtName: this.city.getDistrictAt(actorX, actorZ),
      nearestInteractable: nearest,
      canEnterCar,
      activeQuest: this.activeQuest ? { ...this.activeQuest } : null,
      radarBlips,
      toastMessage: this.toastMessage,
      stamina: Math.round(this.stamina),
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

      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        const focusX = this.mode === 'driving' ? this.carX : this.playerX;
        const focusZ = this.mode === 'driving' ? this.carZ : this.playerZ;

        // Move tight shadow frustum with player
        this.sunLight.position.set(focusX + 45, 75, focusZ + 35);
        this.sunLight.target.position.set(focusX, 0, focusZ);

        if (this.isPlaying && !this.isPaused) {
          if (this.mode === 'driving') {
            this.stepDrivingPhysics(dt);
          } else {
            this.stepWalkingPhysics(dt);
          }
          this.checkWorldInteractionsAndQuests(dt);
        }

        this.city.updateDynamic(dt, this.elapsed, this.collectedBriefcases);
        this.weatherSys.update(
          dt,
          this.weather,
          focusX,
          focusZ,
          this.scene,
          this.city.asphaltMaterial,
          this.sunLight,
          this.hemiLight,
        );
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

    this.vehicle.dispose();
    this.character.dispose();
    this.city.dispose();
    this.weatherSys.dispose();
    this.textures.dispose();
    this.pmremRT?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
