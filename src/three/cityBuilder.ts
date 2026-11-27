import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { WORLD_INTERACTABLES } from '../data/catalog';
import { buildCharacter, BuiltCharacter } from './characterBuilder';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface StuntRamp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
  peakHeight: number;
}

export interface TrafficCar {
  group: THREE.Group;
  tailMat: THREE.MeshBasicMaterial;
  hoodMesh: THREE.Mesh;
  bumperMesh: THREE.Mesh;
  variant: 'sedan' | 'taxi' | 'suv' | 'van';
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  spinRate: number;
  targetYaw: number;
  cruiseSpeed: number;
  currentSpeed: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
  roadCenter: number;
  lastCrossCoord: number;
  stunTimer: number;
  hp: number;
  destroyedTimer: number;
}

export interface PoliceCruiser {
  group: THREE.Group;
  redBar: THREE.Mesh;
  blueBar: THREE.Mesh;
  tailMat: THREE.MeshBasicMaterial;
  hoodMesh: THREE.Mesh;
  bumperMesh: THREE.Mesh;
  driverDoorPivot: THREE.Group;
  passDoorPivot: THREE.Group;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  spinRate: number;
  patrolAxis: 'x' | 'z';
  patrolDir: 1 | -1;
  patrolLane: number;
  pursuing: boolean;
  officersOut: boolean;
  stoppedForArrest: boolean;
  stunTimer: number;
  hp: number;
  destroyedTimer: number;
}

export interface PoliceOfficerNPC {
  id: string;
  cruiserIdx: number;
  sideOffset: number;
  name: string;
  built: BuiltCharacter;
  muzzleFlash: THREE.Mesh;
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  hp: number;
  knockedTimer: number;
  fireCooldown: number;
  arrestHitCooldown: number;
}

export interface DestructibleProp {
  mesh: THREE.Object3D;
  kind: 'cone' | 'crate' | 'bin';
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotVx: number;
  rotVz: number;
  broken: boolean;
  respawnTimer: number;
}

export interface PedestrianNPC {
  id: string;
  name: string;
  role: string;
  dialogue: string;
  built: BuiltCharacter;
  hasGun: boolean;
  muzzleFlash?: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  speed: number;
  minBound: number;
  maxBound: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
  phase: number;
  knockedTimer: number;
  talkTimer: number;
  hp: number;
  maxHp: number;
  personality: 'fighter' | 'reactive' | 'timid';
  aggroTimer: number;
  panicTimer: number;
  panicX: number;
  panicZ: number;
  attackCooldown: number;
  punchAnimTimer: number;
}

export interface StrandedMotorist {
  id: string;
  driverName: string;
  carGroup: THREE.Group;
  hoodPivot: THREE.Group;
  hazardMat: THREE.MeshBasicMaterial;
  driverBuilt: BuiltCharacter;
  homeX: number;
  homeZ: number;
  homeYaw: number;
  x: number;
  z: number;
  yaw: number;
  fixed: boolean;
  driveStage: 'broken' | 'entering' | 'driving';
  driveSpeed: number;
  enterTimer: number;
  respawnTimer: number;
  knockedTimer: number;
}

export interface EjectedDriver {
  id: string;
  name: string;
  isPolice: boolean;
  hasGun: boolean;
  carLabel: string;
  carColorHex: number;
  built: BuiltCharacter;
  muzzleFlash: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  hp: number;
  aggroTimer: number;
  knockedTimer: number;
  attackCooldown: number;
  punchAnimTimer: number;
  yankedOnce: boolean;
}

export interface BuiltCity {
  root: THREE.Group;
  asphaltMaterial: THREE.MeshStandardMaterial;
  colliders: ColliderBox[];
  ramps: StuntRamp[];
  trafficCars: TrafficCar[];
  policeCars: PoliceCruiser[];
  policeOfficers: PoliceOfficerNPC[];
  pedestrians: PedestrianNPC[];
  destructibles: DestructibleProp[];
  strandedMotorists: StrandedMotorist[];
  ejectedDrivers: EjectedDriver[];
  interactableMarkers: Map<string, THREE.Group>;
  questBeacon: THREE.Group;
  alertNearbyPeople: (gx: number, gz: number, radius?: number) => { fightersAlerted: number; copsAlerted: number };
  spawnEjectedDriver: (
    x: number,
    z: number,
    yaw: number,
    driverName: string,
    carLabel: string,
    isPolice: boolean,
    carColorHex: number,
  ) => EjectedDriver;
  updateDynamic: (
    dt: number,
    elapsed: number,
    collectedBriefcases: Set<string>,
    nightFactor: number,
    wantedStars: number,
    targetX: number,
    targetZ: number,
    targetY?: number,
    playerOnFoot?: boolean,
    playerSpeedMs?: number,
    onNpcAttackPlayer?: (npcName: string, damage: number) => void,
    onNpcFireShot?: (
      shooterName: string,
      sx: number,
      sy: number,
      sz: number,
      tx: number,
      ty: number,
      tz: number,
      damage: number,
    ) => void,
    drivingStolenCar?: boolean,
    onDriverYankPlayer?: (driverName: string, isPolice: boolean, carColorHex: number, carLabel: string) => void,
  ) => void;
  getLocationNames: (x: number, z: number) => { cityName: string; districtName: string };
  getRampHeightAt: (x: number, z: number) => number;
  dispose: () => void;
}

export const ROAD_CENTERS = [-420, -280, -140, 0, 140, 280, 420];
export const ROAD_HALF_W = 11.5;
const BLOCK_CENTERS = [-350, -210, -70, 70, 210, 350];

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildCity(textures: ProceduralTextureSet): BuiltCity {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const colliders: ColliderBox[] = [];
  const ramps: StuntRamp[] = [];
  const rand = seededRand(84729);

  // 1. Expanded Asphalt Ground & Harbor Ocean Perimeter (~1km x 1km metro!)
  const asphaltMaterial = new THREE.MeshStandardMaterial({
    map: textures.asphaltMap,
    roughnessMap: textures.asphaltRoughnessMap,
    roughness: 0.72,
    metalness: 0.14,
    envMapIntensity: 1.25,
  });
  materials.push(asphaltMaterial);

  const groundGeo = new THREE.PlaneGeometry(1020, 1020);
  groundGeo.rotateX(-Math.PI / 2);
  geometries.push(groundGeo);
  const groundMesh = new THREE.Mesh(groundGeo, asphaltMaterial);
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a2540,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.9,
    envMapIntensity: 1.5,
  });
  materials.push(waterMat);
  const waterGeo = new THREE.PlaneGeometry(2400, 2400);
  waterGeo.rotateX(-Math.PI / 2);
  geometries.push(waterGeo);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.38;
  root.add(waterMesh);

  // Seawall Perimeter at +-510
  const seawallMat = new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.85 });
  materials.push(seawallMat);
  const wallN = new THREE.BoxGeometry(1024, 1.0, 5);
  const wallE = new THREE.BoxGeometry(5, 1.0, 1024);
  geometries.push(wallN, wallE);
  [
    [0, -510, wallN],
    [0, 510, wallN],
    [-510, 0, wallE],
    [510, 0, wallE],
  ].forEach(([wx, wz, wg]) => {
    const m = new THREE.Mesh(wg as THREE.BufferGeometry, seawallMat);
    m.position.set(wx as number, 0.3, wz as number);
    root.add(m);
  });

  // 2. Crisp Road Markings
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const yellowLineMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  materials.push(dashMat, yellowLineMat);

  const dashGeo = new THREE.PlaneGeometry(0.28, 4.2);
  dashGeo.rotateX(-Math.PI / 2);
  geometries.push(dashGeo);

  const dashPositions: Array<{ x: number; z: number; rotY: number }> = [];
  for (const r of ROAD_CENTERS) {
    for (let s = -475; s <= 475; s += 12) {
      if (ROAD_CENTERS.some((rc) => Math.abs(s - rc) < ROAD_HALF_W + 2)) continue;
      dashPositions.push({ x: r - 5.4, z: s, rotY: 0 });
      dashPositions.push({ x: r + 5.4, z: s, rotY: 0 });
      dashPositions.push({ x: s, z: r - 5.4, rotY: Math.PI / 2 });
      dashPositions.push({ x: s, z: r + 5.4, rotY: Math.PI / 2 });
    }
  }
  const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, dashPositions.length);
  const dummy = new THREE.Object3D();
  dashPositions.forEach((p, idx) => {
    dummy.position.set(p.x, 0.02, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashInst.setMatrixAt(idx, dummy.matrix);
  });
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.computeBoundingSphere();
  root.add(dashInst);

  const yellowGeo = new THREE.PlaneGeometry(0.2, 950);
  yellowGeo.rotateX(-Math.PI / 2);
  geometries.push(yellowGeo);
  for (const r of ROAD_CENTERS) {
    const l1 = new THREE.Mesh(yellowGeo, yellowLineMat);
    l1.position.set(r - 0.22, 0.022, 0);
    const l2 = new THREE.Mesh(yellowGeo, yellowLineMat);
    l2.position.set(r + 0.22, 0.022, 0);
    const l3 = new THREE.Mesh(yellowGeo, yellowLineMat);
    l3.rotation.y = Math.PI / 2;
    l3.position.set(0, 0.022, r - 0.22);
    const l4 = new THREE.Mesh(yellowGeo, yellowLineMat);
    l4.rotation.y = Math.PI / 2;
    l4.position.set(0, 0.022, r + 0.22);
    root.add(l1, l2, l3, l4);
  }

  // 3. Shared Materials for District Architecture
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    roughness: 0.78,
    metalness: 0.08,
  });
  const parkMat = new THREE.MeshStandardMaterial({
    map: textures.parkGroundMap,
    roughness: 0.9,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.5,
    metalness: 0.45,
  });
  const houseMat = new THREE.MeshStandardMaterial({
    map: textures.houseWallMap,
    roughness: 0.75,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofShingleMap,
    roughness: 0.8,
  });
  const hospitalMat = new THREE.MeshStandardMaterial({
    map: textures.hospitalFacadeMap,
    roughness: 0.45,
    metalness: 0.15,
  });
  materials.push(sidewalkMat, parkMat, trimMat, houseMat, roofMat, hospitalMat);

  const buildingMaterials = textures.buildingFacades.map((tex) => {
    const m = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffe9b8),
      emissiveIntensity: 0.35,
      roughness: 0.42,
      metalness: 0.35,
    });
    materials.push(m);
    return m;
  });

  const blockGeo = new THREE.BoxGeometry(117, 0.14, 117);
  geometries.push(blockGeo);

  const treeTrunkPositions: Array<{ x: number; z: number; scale: number; tint: number }> = [];
  const lampPositions: Array<{ x: number; z: number; rotY: number }> = [];

  // Reusable roof geometry for Oakwood houses (4-sided pyramid cone rotated 45deg!)
  const houseRoofGeo = new THREE.ConeGeometry(8.5, 3.6, 4);
  houseRoofGeo.rotateY(Math.PI / 4);
  geometries.push(houseRoofGeo);

  const addHouse = (hx: number, hz: number, highlightPlayerHome = false) => {
    const w = 10.5;
    const h = 5.4;
    const d = 10.5;
    const bodyGeo = new THREE.BoxGeometry(w, h, d);
    geometries.push(bodyGeo);
    const body = new THREE.Mesh(bodyGeo, houseMat);
    body.position.set(hx, 0.14 + h * 0.5, hz);
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const roof = new THREE.Mesh(houseRoofGeo, roofMat);
    roof.position.set(hx, 0.14 + h + 1.8, hz);
    roof.castShadow = true;
    root.add(roof);

    // Front Porch & Door
    const doorMat = new THREE.MeshStandardMaterial({
      color: highlightPlayerHome ? 0xf59e0b : 0x7c2d12,
      emissive: highlightPlayerHome ? 0xb45309 : 0x000000,
      emissiveIntensity: highlightPlayerHome ? 0.6 : 0,
    });
    materials.push(doorMat);
    const doorGeo = new THREE.BoxGeometry(1.8, 2.7, 0.3);
    geometries.push(doorGeo);
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(hx, 1.5, hz + d * 0.5 + 0.1);
    root.add(door);

    colliders.push({
      minX: hx - w * 0.5,
      maxX: hx + w * 0.5,
      minZ: hz - d * 0.5,
      maxZ: hz + d * 0.5,
      height: h,
    });
  };

  for (const bx of BLOCK_CENTERS) {
    for (const bz of BLOCK_CENTERS) {
      const isPark = bx === -70 && bz === -70;
      const isKioskPlaza = bx === 70 && bz === 70;
      const isGarageBlock = bx === -210 && bz === 70;
      const isDealershipBlock = bx === 210 && bz === -70;
      const isHospitalBlock = bx === 210 && bz === 210;
      const isOakwoodSuburb = bx <= -210 && bz >= 210;
      const isPlayerHomeBlock = bx === -210 && bz === 210;
      const isPoliceBlock = bx === -70 && bz === -210;
      const isGasStationBlock = bx === 210 && bz === -210;
      const isBayfrontArena = bx === 350 && bz === -350;
      const isIndustrial = bx <= -210 && bz <= -210;

      const baseMesh = new THREE.Mesh(
        blockGeo,
        isPark || isOakwoodSuburb ? parkMat : sidewalkMat,
      );
      baseMesh.position.set(bx, 0.07, bz);
      baseMesh.receiveShadow = true;
      root.add(baseMesh);

      // Streetlamps on block corners
      [
        [bx - 56, bz - 56, Math.PI * 0.25],
        [bx + 56, bz + 56, -Math.PI * 0.75],
      ].forEach(([lx, lz, rot]) => {
        lampPositions.push({ x: lx, z: lz, rotY: rot });
      });

      if (isPark) {
        // Central Monument Park & Fountain
        const pedGeo = new THREE.CylinderGeometry(5.2, 6.2, 0.9, 10);
        const obeliskGeo = new THREE.ConeGeometry(1.4, 14, 4);
        const neonRingMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 1.6,
          roughness: 0.2,
        });
        geometries.push(pedGeo, obeliskGeo);
        materials.push(neonRingMat);

        const ped = new THREE.Mesh(pedGeo, trimMat);
        ped.position.set(bx, 0.59, bz);
        const ob = new THREE.Mesh(obeliskGeo, neonRingMat);
        ob.position.set(bx, 8, bz);
        root.add(ped, ob);
        colliders.push({ minX: bx - 5.5, maxX: bx + 5.5, minZ: bz - 5.5, maxZ: bz + 5.5, height: 14 });

        for (let t = 0; t < 12; t++) {
          const ang = (t / 12) * Math.PI * 2;
          treeTrunkPositions.push({
            x: bx + Math.cos(ang) * 34,
            z: bz + Math.sin(ang) * 34,
            scale: 0.95 + rand() * 0.35,
            tint: rand(),
          });
        }
        continue;
      }

      if (isHospitalBlock) {
        // St. Jude Metro Hospital Campus (Main Wing + Helipad + Red Cross Emblem)
        const hGeo = new THREE.BoxGeometry(58, 22, 46);
        const erCanopyGeo = new THREE.BoxGeometry(16, 0.8, 12);
        const crossMat = new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 2.0,
        });
        const heliPadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
        geometries.push(hGeo, erCanopyGeo);
        materials.push(crossMat, heliPadMat);

        const hospMesh = new THREE.Mesh(hGeo, hospitalMat);
        hospMesh.position.set(bx, 11.14, bz + 8);
        hospMesh.castShadow = true;
        hospMesh.receiveShadow = true;
        root.add(hospMesh);

        // Glowing Red Cross on North & West face (towards road at x = 140)
        const crossH = new THREE.BoxGeometry(0.6, 2.2, 7.5);
        const crossV = new THREE.BoxGeometry(0.6, 7.5, 2.2);
        geometries.push(crossH, crossV);
        const c1 = new THREE.Mesh(crossH, crossMat);
        c1.position.set(bx - 29.2, 16, bz + 8);
        const c2 = new THREE.Mesh(crossV, crossMat);
        c2.position.set(bx - 29.2, 16, bz + 8);
        root.add(c1, c2);

        // ER Entrance Canopy facing x = 140 road
        const canopy = new THREE.Mesh(erCanopyGeo, crossMat);
        canopy.position.set(bx - 36, 4.6, bz - 10);
        root.add(canopy);

        // Helipad on Roof
        const heliGeo = new THREE.CylinderGeometry(9, 9, 0.4, 16);
        geometries.push(heliGeo);
        const heli = new THREE.Mesh(heliGeo, heliPadMat);
        heli.position.set(bx, 22.3, bz + 8);
        root.add(heli);

        colliders.push({
          minX: bx - 29,
          maxX: bx + 29,
          minZ: bz - 15,
          maxZ: bz + 31,
          height: 22,
        });
        treeTrunkPositions.push({ x: bx - 44, z: bz + 40, scale: 1.1, tint: 0.5 });
        continue;
      }

      if (isOakwoodSuburb) {
        // Oakwood Heights Residential Neighborhood (Houses with lawns, fences & trees!)
        const housePlots: Array<[number, number, boolean]> = [
          [-26, -24, isPlayerHomeBlock],
          [24, -24, false],
          [-26, 24, false],
          [24, 24, false],
        ];
        housePlots.forEach(([ox, oz, isHome]) => {
          addHouse(bx + ox, bz + oz, isHome);
          treeTrunkPositions.push({
            x: bx + ox + 14,
            z: bz + oz - 8,
            scale: 0.9 + rand() * 0.3,
            tint: rand(),
          });
        });
        continue;
      }

      if (isGarageBlock) {
        // M-Sport Custom Garage Complex (facing x = -140 road!)
        const bayGeo = new THREE.BoxGeometry(36, 10, 44);
        const signMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 2.2,
        });
        const signGeo = new THREE.BoxGeometry(0.5, 2.2, 22);
        geometries.push(bayGeo, signGeo);
        materials.push(signMat);

        const bay = new THREE.Mesh(bayGeo, trimMat);
        bay.position.set(bx + 22, 5.14, bz - 18);
        bay.castShadow = true;
        const sign = new THREE.Mesh(signGeo, signMat);
        sign.position.set(bx + 40.3, 7.2, bz - 18);
        root.add(bay, sign);
        colliders.push({ minX: bx + 4, maxX: bx + 40, minZ: bz - 40, maxZ: bz + 4, height: 10 });
        continue;
      }

      if (isDealershipBlock) {
        // Apex Exotic Dealership Showroom (facing x = 140 road!)
        const showGeo = new THREE.BoxGeometry(36, 11, 44);
        const glassShowMat = new THREE.MeshPhysicalMaterial({
          color: 0x1e293b,
          roughness: 0.12,
          metalness: 0.3,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.72,
        });
        const amberSignMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 2.2,
        });
        const signGeo = new THREE.BoxGeometry(0.5, 2.0, 22);
        geometries.push(showGeo, signGeo);
        materials.push(glassShowMat, amberSignMat);

        const showroom = new THREE.Mesh(showGeo, glassShowMat);
        showroom.position.set(bx - 22, 5.64, bz + 18);
        const sign = new THREE.Mesh(signGeo, amberSignMat);
        sign.position.set(bx - 40.3, 8.2, bz + 18);
        root.add(showroom, sign);
        colliders.push({ minX: bx - 40, maxX: bx - 4, minZ: bz - 4, maxZ: bz + 40, height: 11 });
        continue;
      }

      if (isPoliceBlock) {
        // Veridia Police Precinct HQ
        const pGeo = new THREE.BoxGeometry(42, 13, 38);
        const polBlueMat = new THREE.MeshStandardMaterial({
          color: 0x2563eb,
          emissive: 0x1d4ed8,
          emissiveIntensity: 2.2,
        });
        const stripGeo = new THREE.BoxGeometry(42.4, 1.2, 38.4);
        geometries.push(pGeo, stripGeo);
        materials.push(polBlueMat);

        const hq = new THREE.Mesh(pGeo, trimMat);
        hq.position.set(bx + 12, 6.64, bz + 14);
        const strip = new THREE.Mesh(stripGeo, polBlueMat);
        strip.position.set(bx + 12, 12.2, bz + 14);
        root.add(hq, strip);
        colliders.push({ minX: bx - 9, maxX: bx + 33, minZ: bz - 5, maxZ: bz + 33, height: 13 });
        continue;
      }

      const isSkyviewBlock = bx === 70 && bz === -70;
      const isWestFuelBlock = bx === -210 && bz === -70;
      const isSouthFuelBlock = bx === 70 && bz === 210;

      if (isGasStationBlock || isWestFuelBlock || isSouthFuelBlock) {
        // Usable Multi-District Fuel & Nitro Pit Stop Stations
        const canopyGeo = new THREE.BoxGeometry(24, 0.9, 16);
        const shopGeo = new THREE.BoxGeometry(16, 4.8, 10);
        const pumpGeo = new THREE.BoxGeometry(1.2, 2.2, 0.8);
        const neonOrange = new THREE.MeshStandardMaterial({
          color: isWestFuelBlock ? 0x38bdf8 : isSouthFuelBlock ? 0x10b981 : 0xf97316,
          emissive: isWestFuelBlock ? 0x0284c7 : isSouthFuelBlock ? 0x059669 : 0xea580c,
          emissiveIntensity: 1.8,
        });
        geometries.push(canopyGeo, shopGeo, pumpGeo);
        materials.push(neonOrange);

        const forecourtZ = isGasStationBlock ? bz + 54 : bz;
        const shopZ = isGasStationBlock ? bz + 26 : bz - 28;
        const canopy = new THREE.Mesh(canopyGeo, neonOrange);
        canopy.position.set(bx, 5.2, forecourtZ);
        const shop = new THREE.Mesh(shopGeo, trimMat);
        shop.position.set(bx, 2.54, shopZ);
        root.add(canopy, shop);

        [-6, 6].forEach((px) => {
          const pump = new THREE.Mesh(pumpGeo, neonOrange);
          pump.position.set(bx + px, 1.25, forecourtZ);
          root.add(pump);
        });

        colliders.push({ minX: bx - 8, maxX: bx + 8, minZ: shopZ - 5, maxZ: shopZ + 5, height: 5 });
        continue;
      }

      if (isSkyviewBlock) {
        // Downtown Skyview Lookout Block (48m Walkable Roof Terrace + Parapet Rails + North Towers)
        const towerGeo = new THREE.BoxGeometry(42, 48, 32);
        const railMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          roughness: 0.15,
          transparent: true,
          opacity: 0.52,
        });
        const boothMat = new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0369a1,
          emissiveIntensity: 1.2,
        });
        const nTowerGeo = new THREE.BoxGeometry(36, 56, 36);
        const railGeoNS = new THREE.BoxGeometry(42, 1.15, 0.3);
        const railGeoEW = new THREE.BoxGeometry(0.3, 1.15, 32);
        const boothGeo = new THREE.BoxGeometry(3.2, 2.6, 3.2);
        geometries.push(towerGeo, nTowerGeo, railGeoNS, railGeoEW, boothGeo);
        materials.push(railMat, boothMat);

        const skyTower = new THREE.Mesh(towerGeo, buildingMaterials[0]);
        skyTower.position.set(bx, 24.14, bz + 28);
        skyTower.castShadow = true;
        skyTower.receiveShadow = true;
        root.add(skyTower);

        // Rooftop glass parapet edges so player can safely walk & peek over city below!
        const rN = new THREE.Mesh(railGeoNS, railMat);
        rN.position.set(bx, 48.72, bz + 12.15);
        const rS = new THREE.Mesh(railGeoNS, railMat);
        rS.position.set(bx, 48.72, bz + 43.85);
        const rW = new THREE.Mesh(railGeoEW, railMat);
        rW.position.set(bx - 20.85, 48.72, bz + 28);
        const rE = new THREE.Mesh(railGeoEW, railMat);
        rE.position.set(bx + 20.85, 48.72, bz + 28);
        const booth = new THREE.Mesh(boothGeo, boothMat);
        booth.position.set(bx - 16, 49.44, bz + 18);
        root.add(rN, rS, rW, rE, booth);

        colliders.push({ minX: bx - 21, maxX: bx + 21, minZ: bz + 12, maxZ: bz + 44, height: 48 });

        [-24, 24].forEach((ox, idx) => {
          const nt = new THREE.Mesh(nTowerGeo, buildingMaterials[(idx + 1) % buildingMaterials.length]);
          nt.position.set(bx + ox, 28.14, bz - 22);
          nt.castShadow = true;
          root.add(nt);
          colliders.push({ minX: bx + ox - 18, maxX: bx + ox + 18, minZ: bz - 40, maxZ: bz - 4, height: 56 });
        });
        continue;
      }

      if (isKioskPlaza) {
        const kioskGeo = new THREE.BoxGeometry(11, 4.4, 7);
        const awningMat = new THREE.MeshStandardMaterial({
          color: 0xd97706,
          emissive: 0x78350f,
          emissiveIntensity: 0.7,
        });
        const awningGeo = new THREE.BoxGeometry(13, 0.4, 8.5);
        geometries.push(kioskGeo, awningGeo);
        materials.push(awningMat);

        const kiosk = new THREE.Mesh(kioskGeo, trimMat);
        kiosk.position.set(bx + 8, 2.34, bz - 8);
        const awning = new THREE.Mesh(awningGeo, awningMat);
        awning.position.set(bx + 8, 4.6, bz - 8);
        root.add(kiosk, awning);
        colliders.push({ minX: bx + 2.5, maxX: bx + 13.5, minZ: bz - 11.5, maxZ: bz - 4.5, height: 4.5 });
        treeTrunkPositions.push({ x: bx - 24, z: bz + 22, scale: 1.0, tint: 0.4 });
        treeTrunkPositions.push({ x: bx + 22, z: bz + 22, scale: 1.1, tint: 0.7 });
        continue;
      }

      if (isBayfrontArena) {
        // Wide open paved stunt & drift arena!
        treeTrunkPositions.push({ x: bx - 48, z: bz - 48, scale: 1.0, tint: 0.3 });
        continue;
      }

      if (isIndustrial) {
        // Kurogane Industrial Warehouses & Shipping Containers
        const whGeo = new THREE.BoxGeometry(44, 14, 34);
        const contMat = new THREE.MeshStandardMaterial({
          color: rand() > 0.5 ? 0x991b1b : 0x1e40af,
          roughness: 0.65,
        });
        const contGeo = new THREE.BoxGeometry(12, 3.2, 4.5);
        geometries.push(whGeo, contGeo);
        materials.push(contMat);

        const wh = new THREE.Mesh(whGeo, trimMat);
        wh.position.set(bx - 16, 7.14, bz - 18);
        root.add(wh);
        colliders.push({ minX: bx - 38, maxX: bx + 6, minZ: bz - 35, maxZ: bz - 1, height: 14 });

        const c1 = new THREE.Mesh(contGeo, contMat);
        c1.position.set(bx + 26, 1.74, bz + 22);
        root.add(c1);
        colliders.push({ minX: bx + 20, maxX: bx + 32, minZ: bz + 19.7, maxZ: bz + 24.3, height: 3.4 });
        continue;
      }

      // Lively Urban Blocks (Towers + Animated Neon Billboards + Awnings + Sidewalk Trees)
      const isDowntownCore = Math.abs(bx) < 150 && Math.abs(bz) < 150;
      const subOffsets = [
        [-24, -22, 36, 36],
        [24, -22, 36, 36],
        [0, 24, 78, 34],
      ];

      subOffsets.forEach(([ox, oz, bw, bd], subIdx) => {
        const bHeight = isDowntownCore ? 38 + rand() * 54 : 20 + rand() * 34;
        const bMat = buildingMaterials[Math.floor(rand() * buildingMaterials.length)];
        const bGeo = new THREE.BoxGeometry(bw, bHeight, bd);
        geometries.push(bGeo);

        const bMesh = new THREE.Mesh(bGeo, bMat);
        bMesh.position.set(bx + ox, 0.14 + bHeight * 0.5, bz + oz);
        bMesh.castShadow = true;
        bMesh.receiveShadow = true;
        root.add(bMesh);

        // Stepped Rooftop Crown
        const crownGeo = new THREE.BoxGeometry(bw * 0.72, 3.4, bd * 0.72);
        geometries.push(crownGeo);
        const crown = new THREE.Mesh(crownGeo, trimMat);
        crown.position.set(bx + ox, 0.14 + bHeight + 1.7, bz + oz);
        root.add(crown);

        // Vibrant Neon Billboards on facing urban towers!
        if (isDowntownCore && subIdx === 2) {
          const bbTex = textures.neonBillboards[Math.abs(bx + bz) % textures.neonBillboards.length];
          const bbMat = new THREE.MeshStandardMaterial({
            map: bbTex,
            emissiveMap: bbTex,
            emissive: 0xffffff,
            emissiveIntensity: 1.15,
            roughness: 0.2,
          });
          materials.push(bbMat);
          const bbGeo = new THREE.PlaneGeometry(24, 9);
          geometries.push(bbGeo);
          const bb = new THREE.Mesh(bbGeo, bbMat);
          bb.position.set(bx + ox, 13, bz + oz + bd * 0.5 + 0.25);
          root.add(bb);
        }

        colliders.push({
          minX: bx + ox - bw * 0.5,
          maxX: bx + ox + bw * 0.5,
          minZ: bz + oz - bd * 0.5,
          maxZ: bz + oz + bd * 0.5,
          height: bHeight,
        });
      });

      treeTrunkPositions.push({ x: bx - 48, z: bz + 2, scale: 0.9 + rand() * 0.3, tint: rand() });
      treeTrunkPositions.push({ x: bx + 48, z: bz - 2, scale: 0.9 + rand() * 0.3, tint: rand() });
    }
  }

  // 3b. Restaurants, Cafes & Outdoor Blue-Jug Water Coolers
  const restWallMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 });
  const restAwningMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x9f1239,
    emissiveIntensity: 1.4,
  });
  const coolerBaseMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const coolerJugMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.12,
    transparent: true,
    opacity: 0.85,
  });
  materials.push(restWallMat, restAwningMat, coolerBaseMat, coolerJugMat);

  const restBodyGeo = new THREE.BoxGeometry(11, 4.4, 8);
  const restAwningGeo = new THREE.BoxGeometry(12.2, 0.45, 4.5);
  const patioTableGeo = new THREE.CylinderGeometry(0.65, 0.12, 0.85, 10);
  const coolerBodyGeo = new THREE.BoxGeometry(0.58, 1.08, 0.58);
  const coolerJugGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.54, 12);
  geometries.push(restBodyGeo, restAwningGeo, patioTableGeo, coolerBodyGeo, coolerJugGeo);

  [
    { x: 24, z: 28, signZ: -4.2 },
    { x: -158, z: 228, signZ: -4.2 },
    { x: 294, z: -298, signZ: -4.2 },
  ].forEach((r) => {
    const b = new THREE.Mesh(restBodyGeo, restWallMat);
    b.position.set(r.x, 2.34, r.z);
    b.castShadow = true;
    const aw = new THREE.Mesh(restAwningGeo, restAwningMat);
    aw.position.set(r.x, 3.8, r.z + r.signZ);
    const tbl1 = new THREE.Mesh(patioTableGeo, restAwningMat);
    tbl1.position.set(r.x - 2.6, 0.56, r.z + r.signZ - 0.5);
    const tbl2 = new THREE.Mesh(patioTableGeo, restAwningMat);
    tbl2.position.set(r.x + 2.6, 0.56, r.z + r.signZ - 0.5);
    root.add(b, aw, tbl1, tbl2);
    colliders.push({ minX: r.x - 5.5, maxX: r.x + 5.5, minZ: r.z - 4, maxZ: r.z + 4, height: 4.5 });
  });

  [
    [-56, -56],
    [130, 184],
    [202, -152],
    [-198, -82],
  ].forEach(([cx, cz]) => {
    const base = new THREE.Mesh(coolerBodyGeo, coolerBaseMat);
    base.position.set(cx, 0.68, cz);
    const jug = new THREE.Mesh(coolerJugGeo, coolerJugMat);
    jug.position.set(cx, 1.48, cz);
    root.add(base, jug);
  });

  // 4. Stunt Ramps on Bayfront Drift Arena & Highway Straights!
  const rampMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.45,
    metalness: 0.3,
  });
  materials.push(rampMat);
  const addRamp = (rx: number, rz: number, width: number, length: number, peakHeight: number, axis: 'x' | 'z', dir: 1 | -1) => {
    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(0, 0);
    wedgeShape.lineTo(length, 0);
    wedgeShape.lineTo(length, peakHeight);
    wedgeShape.closePath();

    const geo = new THREE.ExtrudeGeometry(wedgeShape, { depth: width, bevelEnabled: false });
    geo.translate(-length * 0.5, 0, -width * 0.5);
    if (axis === 'z') {
      geo.rotateY(dir === 1 ? -Math.PI / 2 : Math.PI / 2);
    } else {
      geo.rotateY(dir === 1 ? 0 : Math.PI);
    }
    geometries.push(geo);

    const mesh = new THREE.Mesh(geo, rampMat);
    mesh.position.set(rx, 0, rz);
    mesh.receiveShadow = true;
    root.add(mesh);

    const halfX = (axis === 'x' ? length : width) * 0.5;
    const halfZ = (axis === 'z' ? length : width) * 0.5;
    ramps.push({
      minX: rx - halfX,
      maxX: rx + halfX,
      minZ: rz - halfZ,
      maxZ: rz + halfZ,
      axis,
      dir,
      peakHeight,
    });
  };
  addRamp(280, -250, 9, 14, 2.8, 'z', -1); // Bayfront Drift Jump
  addRamp(0, 70, 8, 12, 2.3, 'z', -1); // Downtown Central Avenue Jump!
  addRamp(-280, 0, 9, 14, 2.7, 'x', 1); // West Expressway Jump

  // 5. Instanced Streetlamps & Urban Trees
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.35 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.2,
  });
  materials.push(poleMat, bulbMat);

  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8);
  const bulbGeo = new THREE.BoxGeometry(0.9, 0.16, 0.36);
  geometries.push(poleGeo, bulbGeo);

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPositions.length);
  lampPositions.forEach((lp, idx) => {
    dummy.position.set(lp.x, 3.24, lp.z);
    dummy.rotation.set(0, lp.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lp.x + Math.sin(lp.rotY) * 0.4, 6.3, lp.z + Math.cos(lp.rotY) * 0.4);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  root.add(poleInst, bulbInst);

  if (treeTrunkPositions.length > 0) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x246141, roughness: 0.85 });
    materials.push(trunkMat, leafMat);

    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.24, 2.4, 8);
    const leafGeo = new THREE.DodecahedronGeometry(1.7, 1);
    geometries.push(trunkGeo, leafGeo);

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeTrunkPositions.length);
    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, treeTrunkPositions.length);
    const tintColor = new THREE.Color();

    treeTrunkPositions.forEach((tp, idx) => {
      dummy.position.set(tp.x, 1.34 * tp.scale, tp.z);
      dummy.rotation.set(0, tp.tint * Math.PI * 2, 0);
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tp.x, 3.25 * tp.scale, tp.z);
      dummy.updateMatrix();
      leafInst.setMatrixAt(idx, dummy.matrix);

      tintColor.setHSL(0.36 + (tp.tint - 0.5) * 0.06, 0.46, 0.24 + tp.tint * 0.1);
      leafInst.setColorAt(idx, tintColor);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    root.add(trunkInst, leafInst);
  }

  // 6. Interactive World Markers & Quest Beacon
  const interactableMarkers = new Map<string, THREE.Group>();
  const ringGeo = new THREE.RingGeometry(1.6, 2.1, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const diamondGeo = new THREE.OctahedronGeometry(0.58, 0);
  geometries.push(ringGeo, diamondGeo);

  WORLD_INTERACTABLES.forEach((item) => {
    const markerGroup = new THREE.Group();
    markerGroup.position.set(item.x, item.y ?? 0.04, item.z);

    const colorHex =
      item.kind === 'garage'
        ? 0x38bdf8
        : item.kind === 'dealership'
          ? 0xf59e0b
          : item.kind === 'hospital'
            ? 0xef4444
            : item.kind === 'house'
              ? 0x4ade80
              : item.kind === 'police_hq'
                ? 0x3b82f6
                : item.kind === 'gas_station'
                  ? 0xf97316
                  : item.kind === 'restaurant'
                    ? 0xe11d48
                    : item.kind === 'water_cooler'
                      ? 0x38bdf8
                      : item.kind === 'rooftop_access'
                        ? 0x22d3ee
                        : item.kind === 'tailor'
                          ? 0xec4899
                          : item.kind === 'briefcase'
                            ? 0x10b981
                            : 0xeab308;

    const markerMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    materials.push(markerMat);

    const ring = new THREE.Mesh(ringGeo, markerMat);
    markerGroup.add(ring);

    if (item.kind === 'briefcase') {
      const caseGeo = new THREE.BoxGeometry(0.75, 0.48, 0.28);
      geometries.push(caseGeo);
      const caseMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 1.1,
        metalness: 0.65,
        roughness: 0.25,
      });
      materials.push(caseMat);
      const briefcase = new THREE.Mesh(caseGeo, caseMat);
      briefcase.position.y = 0.9;
      markerGroup.add(briefcase);
    } else {
      const beacon = new THREE.Mesh(diamondGeo, markerMat);
      beacon.position.y = 2.0;
      markerGroup.add(beacon);
    }

    root.add(markerGroup);
    interactableMarkers.set(item.id, markerGroup);
  });

  const questBeacon = new THREE.Group();
  const qRingGeo = new THREE.RingGeometry(3.2, 4.0, 32);
  qRingGeo.rotateX(-Math.PI / 2);
  const qPillarGeo = new THREE.CylinderGeometry(0.35, 2.2, 26, 16, 1, true);
  geometries.push(qRingGeo, qPillarGeo);
  const qMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  materials.push(qMat);
  const qRing = new THREE.Mesh(qRingGeo, qMat);
  qRing.position.y = 0.05;
  const qPillar = new THREE.Mesh(qPillarGeo, qMat);
  qPillar.position.y = 13;
  questBeacon.add(qRing, qPillar);
  questBeacon.visible = false;
  root.add(questBeacon);

  // 7. Ambient Textured Traffic Cars (24 vehicles) + 4 Police Interceptor Cruisers + 8 Armed Officers
  const trafficCars: TrafficCar[] = [];
  const policeCars: PoliceCruiser[] = [];
  const policeOfficers: PoliceOfficerNPC[] = [];

  const tBodyGeo = new THREE.BoxGeometry(1.9, 0.68, 4.44);
  const tCabinGeo = new THREE.BoxGeometry(1.58, 0.5, 2.15);
  const tWheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16);
  tWheelGeo.rotateZ(Math.PI / 2);
  const tRimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.25, 10);
  tRimGeo.rotateZ(Math.PI / 2);
  const tSpokeGeo = new THREE.BoxGeometry(0.26, 0.38, 0.045);
  const tHeadGeo = new THREE.BoxGeometry(0.32, 0.14, 0.06);
  const tGrilleGeo = new THREE.BoxGeometry(0.88, 0.22, 0.06);
  const tBumperGeo = new THREE.BoxGeometry(1.94, 0.2, 0.18);
  const tHoodGeo = new THREE.BoxGeometry(1.62, 0.06, 1.32);
  const tDoorPanelGeo = new THREE.BoxGeometry(0.06, 0.44, 1.05);
  const lightbarGeo = new THREE.BoxGeometry(0.52, 0.14, 0.22);
  geometries.push(
    tBodyGeo,
    tCabinGeo,
    tWheelGeo,
    tRimGeo,
    tSpokeGeo,
    tHeadGeo,
    tGrilleGeo,
    tBumperGeo,
    tHoodGeo,
    tDoorPanelGeo,
    lightbarGeo,
  );

  const tWheelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.tireTreadMap,
    roughness: 0.85,
  });
  const tRimMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.9, roughness: 0.22 });
  const tGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1220,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.82,
  });
  const tGrilleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.grilleMeshMap,
    roughness: 0.45,
    metalness: 0.4,
  });
  const tBumperMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.35 });
  const tHeadMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.24, metalness: 0.5 });
  const policeBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    map: textures.carMetallicFlakeMap,
    roughness: 0.22,
    metalness: 0.72,
    clearcoat: 0.9,
  });
  const policeDoorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.policeDoorMap,
    roughness: 0.26,
    metalness: 0.35,
  });
  const taxiDoorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.taxiDoorMap,
    roughness: 0.28,
    metalness: 0.35,
  });
  materials.push(
    tWheelMat,
    tRimMat,
    tGlassMat,
    tGrilleMat,
    tBumperMat,
    tHeadMat,
    whiteMat,
    policeBlackMat,
    policeDoorMat,
    taxiDoorMat,
  );

  const makeBasicCarMesh = (
    bodyMat: THREE.Material,
    cabinMat: THREE.Material,
    variant: 'sedan' | 'taxi' | 'suv' | 'van' | 'police' = 'sedan',
  ): {
    group: THREE.Group;
    tailMat: THREE.MeshBasicMaterial;
    hoodMesh: THREE.Mesh;
    bumperMesh: THREE.Mesh;
    driverDoorPivot: THREE.Group;
    passDoorPivot: THREE.Group;
  } => {
    const g = new THREE.Group();
    const isTall = variant === 'suv' || variant === 'van';
    const body = new THREE.Mesh(tBodyGeo, bodyMat);
    body.position.y = isTall ? 0.66 : 0.58;
    if (variant === 'van') body.scale.set(1.04, 1.35, 1.08);
    body.castShadow = true;

    const cabin = new THREE.Mesh(tCabinGeo, variant === 'van' ? bodyMat : cabinMat);
    cabin.position.set(0, isTall ? 1.28 : 1.16, variant === 'suv' || variant === 'van' ? -0.4 : -0.2);
    if (variant === 'suv') cabin.scale.set(1.02, 1.18, 1.35);
    if (variant === 'van') cabin.scale.set(1.04, 1.3, 1.65);

    // Metallic roof cap over cabin glass
    const roofCap = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.06, variant === 'suv' || variant === 'van' ? 2.5 : 1.75),
      variant === 'police' ? whiteMat : bodyMat,
    );
    geometries.push(roofCap.geometry);
    roofCap.position.set(0, isTall ? 1.58 : 1.42, variant === 'suv' || variant === 'van' ? -0.4 : -0.22);

    // Detachable Front Hood + Detachable Front Bumper + Textured Grille
    const hoodMesh = new THREE.Mesh(tHoodGeo, bodyMat);
    hoodMesh.position.set(0, isTall ? 1.03 : 0.94, 1.52);

    const bumperMesh = new THREE.Mesh(tBumperGeo, tBumperMat);
    bumperMesh.position.set(0, 0.36, 2.26);

    const grille = new THREE.Mesh(tGrilleGeo, tGrilleMat);
    grille.position.set(0, 0.64, 2.23);

    const rearBumper = new THREE.Mesh(tBumperGeo, tBumperMat);
    rearBumper.position.set(0, 0.36, -2.24);

    // Opening front doors with livery (Police / Taxi decals!)
    const doorMat = variant === 'police' ? policeDoorMat : variant === 'taxi' ? taxiDoorMat : bodyMat;
    const driverDoorPivot = new THREE.Group();
    driverDoorPivot.position.set(0.95, 0.66, 0.66);
    const dDoor = new THREE.Mesh(tDoorPanelGeo, doorMat);
    dDoor.position.set(0, 0, -0.52);
    driverDoorPivot.add(dDoor);

    const passDoorPivot = new THREE.Group();
    passDoorPivot.position.set(-0.95, 0.66, 0.66);
    const pDoor = new THREE.Mesh(tDoorPanelGeo, doorMat);
    pDoor.position.set(0, 0, -0.52);
    passDoorPivot.add(pDoor);

    g.add(body, cabin, roofCap, hoodMesh, bumperMesh, grille, rearBumper, driverDoorPivot, passDoorPivot);

    if (variant === 'taxi') {
      const taxiMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const signGeo = new THREE.BoxGeometry(0.62, 0.18, 0.3);
      materials.push(taxiMat);
      geometries.push(signGeo);
      const sign = new THREE.Mesh(signGeo, taxiMat);
      sign.position.set(0, 1.52, 0.1);
      g.add(sign);
    }

    [
      [-0.92, 0.34, 1.38],
      [0.92, 0.34, 1.38],
      [-0.92, 0.34, -1.38],
      [0.92, 0.34, -1.38],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(tWheelGeo, tWheelMat);
      w.position.set(wx, wy, wz);
      const rim = new THREE.Mesh(tRimGeo, tRimMat);
      rim.position.set(wx, wy, wz);
      const sp1 = new THREE.Mesh(tSpokeGeo, tBumperMat);
      sp1.position.set(wx, wy, wz);
      const sp2 = new THREE.Mesh(tSpokeGeo, tBumperMat);
      sp2.position.set(wx, wy, wz);
      sp2.rotation.x = Math.PI / 2;
      g.add(w, rim, sp1, sp2);
    });

    const hl1 = new THREE.Mesh(tHeadGeo, tHeadMat);
    hl1.position.set(-0.62, 0.66, 2.22);
    const hl2 = hl1.clone();
    hl2.position.x = 0.62;
    const carTailMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    materials.push(carTailMat);
    const tl1 = new THREE.Mesh(tHeadGeo, carTailMat);
    tl1.position.set(-0.62, 0.66, -2.22);
    const tl2 = tl1.clone();
    tl2.position.x = 0.62;
    g.add(hl1, hl2, tl1, tl2);
    return { group: g, tailMat: carTailMat, hoodMesh, bumperMesh, driverDoorPivot, passDoorPivot };
  };

  const trafficColors = [0x475569, 0xeab308, 0xb91c1c, 0x1d4ed8, 0xe2e8f0, 0x047857, 0x334155, 0xcbd5e1];
  const variants: Array<'sedan' | 'taxi' | 'suv' | 'van'> = ['sedan', 'taxi', 'suv', 'van', 'sedan', 'suv'];
  for (let i = 0; i < 24; i++) {
    const variant = variants[i % variants.length];
    const paint = new THREE.MeshPhysicalMaterial({
      color: variant === 'taxi' ? 0xeab308 : trafficColors[i % trafficColors.length],
      map: textures.carMetallicFlakeMap,
      roughness: 0.24,
      metalness: 0.72,
      clearcoat: 0.95,
    });
    materials.push(paint);
    const { group: g, tailMat, hoodMesh, bumperMesh } = makeBasicCarMesh(paint, tGlassMat, variant);

    const axis: 'x' | 'z' = i % 2 === 0 ? 'z' : 'x';
    const dir: 1 | -1 = i % 3 === 0 ? -1 : 1;
    const roadBase = ROAD_CENTERS[(i + 1) % ROAD_CENTERS.length];
    const laneOffset = dir * 4.8;
    const laneCoord = roadBase + (axis === 'z' ? -laneOffset : laneOffset);
    const startPos = -390 + (i * 34) % 780;

    const x = axis === 'z' ? laneCoord : startPos;
    const z = axis === 'z' ? startPos : laneCoord;
    const yaw = axis === 'z' ? (dir === 1 ? 0 : Math.PI) : dir === 1 ? Math.PI / 2 : -Math.PI / 2;

    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    root.add(g);

    const cruiseSpeed = 11.0 + (i % 4) * 2.5;
    trafficCars.push({
      group: g,
      tailMat,
      hoodMesh,
      bumperMesh,
      variant,
      x,
      z,
      vx: 0,
      vz: 0,
      yaw,
      spinRate: 0,
      targetYaw: yaw,
      cruiseSpeed,
      currentSpeed: cruiseSpeed,
      axis,
      dir,
      roadCenter: roadBase,
      lastCrossCoord: 9999,
      stunTimer: 0,
      hp: 100,
      destroyedTimer: 0,
    });
  }

  // Helper to attach a detailed 3D Service Pistol to armed Police & Security NPCs
  const attachNpcPistol = (charBuilt: BuiltCharacter): THREE.Mesh => {
    const gunG = new THREE.Group();
    const gunSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.85 });
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
    materials.push(gunSteel, gripMat, flashMat);

    const gripGeo = new THREE.BoxGeometry(0.045, 0.12, 0.06);
    const slideGeo = new THREE.BoxGeometry(0.045, 0.055, 0.22);
    const railGeo = new THREE.BoxGeometry(0.036, 0.03, 0.14);
    const flashGeo = new THREE.SphereGeometry(0.07, 6, 6);
    geometries.push(gripGeo, slideGeo, railGeo, flashGeo);

    const grip = new THREE.Mesh(gripGeo, gripMat);
    grip.position.set(0, -0.04, 0.03);
    grip.rotation.x = -0.18;
    const slide = new THREE.Mesh(slideGeo, gunSteel);
    slide.position.set(0, 0.02, 0.1);
    const rail = new THREE.Mesh(railGeo, gripMat);
    rail.position.set(0, -0.015, 0.12);
    const flash = new THREE.Mesh(flashGeo, flashMat);
    flash.position.set(0, 0.02, 0.24);
    flash.visible = false;

    gunG.add(grip, slide, rail, flash);
    gunG.position.set(0, -0.42, 0.07);
    charBuilt.rightArmPivot.add(gunG);
    return flash;
  };

  // 4 Police Interceptor Cruisers + 8 Armed Police Officers ready to jump out!
  const policeSpawns: Array<[number, 'x' | 'z', 1 | -1, number]> = [
    [-140, 'z', 1, -120],
    [140, 'z', -1, 140],
    [0, 'x', 1, 210],
    [280, 'x', -1, -220],
  ];
  policeSpawns.forEach(([roadBase, axis, dir, startPos], cIdx) => {
    const { group: g, tailMat, hoodMesh, bumperMesh, driverDoorPivot, passDoorPivot } = makeBasicCarMesh(
      policeBlackMat,
      tGlassMat,
      'police',
    );
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.5,
    });
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.5,
    });
    materials.push(redMat, blueMat);

    const redBar = new THREE.Mesh(lightbarGeo, redMat);
    redBar.position.set(-0.3, 1.5, -0.15);
    const blueBar = new THREE.Mesh(lightbarGeo, blueMat);
    blueBar.position.set(0.3, 1.5, -0.15);
    g.add(redBar, blueBar);

    const laneCoord = roadBase + (axis === 'z' ? -dir * 4.8 : dir * 4.8);
    const x = axis === 'z' ? laneCoord : startPos;
    const z = axis === 'z' ? startPos : laneCoord;
    const yaw = axis === 'z' ? (dir === 1 ? 0 : Math.PI) : dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    root.add(g);

    policeCars.push({
      group: g,
      redBar,
      blueBar,
      tailMat,
      hoodMesh,
      bumperMesh,
      driverDoorPivot,
      passDoorPivot,
      x,
      z,
      vx: 0,
      vz: 0,
      yaw,
      spinRate: 0,
      patrolAxis: axis,
      patrolDir: dir,
      patrolLane: laneCoord,
      pursuing: false,
      officersOut: false,
      stoppedForArrest: false,
      stunTimer: 0,
      hp: 150,
      destroyedTimer: 0,
    });

    [-1.4, 1.4].forEach((sideOffset, oIdx) => {
      const offBuilt = buildCharacter(
        {
          name: `Officer #${cIdx * 2 + oIdx + 1}`,
          skinTone: oIdx === 0 ? '#d9a482' : '#8d5524',
          headwear: 'cap',
          headwearColor: '#0f172a',
          eyewear: 'aviators',
          jacketStyle: 'bomber',
          jacketColor: '#1e3a8a',
          pantsColor: '#0f172a',
          shoeColor: '#090d16',
          hasBackpack: false,
        },
        textures,
        '#1d4ed8',
      );
      const flash = attachNpcPistol(offBuilt);
      offBuilt.root.visible = false;
      root.add(offBuilt.root);
      policeOfficers.push({
        id: `cop_unit_${cIdx}_${oIdx}`,
        cruiserIdx: cIdx,
        sideOffset,
        name: `Veridia PD Officer ${cIdx + 1}-${oIdx + 1}`,
        built: offBuilt,
        muzzleFlash: flash,
        active: false,
        x,
        y: 0.14,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw,
        hp: 110,
        knockedTimer: 0,
        fireCooldown: 0.8 + oIdx * 0.45,
        arrestHitCooldown: 0,
      });
    });
  });

  // 7b. 28 Destructible Street Props (Traffic Cones, Wooden Crates & Street Bins)
  const destructibles: DestructibleProp[] = [];
  const coneGeo = new THREE.ConeGeometry(0.26, 0.72, 10);
  const crateGeo = new THREE.BoxGeometry(0.85, 0.85, 0.85);
  const binGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.95, 10);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 });
  const binMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.45 });
  geometries.push(coneGeo, crateGeo, binGeo);
  materials.push(coneMat, crateMat, binMat);

  const propAnchors: Array<[number, number, 'cone' | 'crate' | 'bin']> = [
    [-11.5, 6, 'cone'],
    [-11.5, -14, 'cone'],
    [11.5, -24, 'cone'],
    [11.5, 22, 'bin'],
    [-126, 48, 'cone'],
    [-126, 52, 'crate'],
    [126, -42, 'cone'],
    [126, -46, 'bin'],
    [14, -46, 'bin'],
    [-14, -46, 'crate'],
    [62, 58, 'bin'],
    [76, 58, 'crate'],
    [-58, -58, 'bin'],
    [152, 188, 'cone'],
    [152, 196, 'bin'],
    [-198, 186, 'crate'],
    [-198, 192, 'bin'],
    [270, -260, 'cone'],
    [274, -260, 'cone'],
    [278, -260, 'cone'],
    [282, -260, 'crate'],
    [286, -260, 'crate'],
    [-270, -145, 'crate'],
    [-274, -145, 'crate'],
    [202, -135, 'cone'],
    [216, -135, 'bin'],
    [-38, -132, 'cone'],
    [-52, -132, 'bin'],
  ];
  propAnchors.forEach(([px, pz, kind]) => {
    const geo = kind === 'cone' ? coneGeo : kind === 'crate' ? crateGeo : binGeo;
    const mat = kind === 'cone' ? coneMat : kind === 'crate' ? crateMat : binMat;
    const mesh = new THREE.Mesh(geo, mat);
    const halfH = kind === 'cone' ? 0.36 : kind === 'crate' ? 0.425 : 0.475;
    mesh.position.set(px, halfH + 0.14, pz);
    mesh.castShadow = true;
    root.add(mesh);
    destructibles.push({
      mesh,
      kind,
      homeX: px,
      homeZ: pz,
      x: px,
      y: halfH + 0.14,
      z: pz,
      vx: 0,
      vy: 0,
      vz: 0,
      rotVx: 0,
      rotVz: 0,
      broken: false,
      respawnTimer: 0,
    });
  });

  // 7c. 3 Broken-Down Stranded Roadside Cars (Open Hood + Flashing Hazards + Waving Motorist!)
  const strandedMotorists: StrandedMotorist[] = [];
  const strandedSpawns: Array<{ id: string; name: string; x: number; z: number; yaw: number; color: number; jacket: string }> = [
    { id: 'stranded_1', name: 'Carlos Rivera', x: 8.5, z: -85, yaw: 0, color: 0x0284c7, jacket: '#f59e0b' },
    { id: 'stranded_2', name: 'Nina Patel', x: -131.5, z: -15, yaw: Math.PI, color: 0x10b981, jacket: '#ec4899' },
    { id: 'stranded_3', name: 'Liam Brooks', x: 131.5, z: 95, yaw: 0, color: 0x991b1b, jacket: '#3b82f6' },
  ];
  const sEngGeo = new THREE.BoxGeometry(0.95, 0.35, 1.0);
  const sHoodGeo = new THREE.BoxGeometry(1.5, 0.06, 1.25);
  const sEngMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.35 });
  geometries.push(sEngGeo, sHoodGeo);
  materials.push(sEngMat);

  strandedSpawns.forEach((sp) => {
    const carMat = new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.3, metalness: 0.6 });
    const hazardMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    materials.push(carMat, hazardMat);

    const { group } = makeBasicCarMesh(carMat, tWheelMat, 'sedan');
    group.position.set(sp.x, 0, sp.z);
    group.rotation.y = sp.yaw;

    // Open front hood revealing smoking engine block
    const engMesh = new THREE.Mesh(sEngGeo, sEngMat);
    engMesh.position.set(0, 0.85, 1.45);
    group.add(engMesh);

    const hoodPivot = new THREE.Group();
    hoodPivot.position.set(0, 0.96, 0.85);
    hoodPivot.rotation.x = -0.82; // Hood propped wide open!
    const hoodMesh = new THREE.Mesh(sHoodGeo, carMat);
    hoodMesh.position.set(0, 0, 0.62);
    hoodPivot.add(hoodMesh);
    group.add(hoodPivot);

    // Hazard blinkers on front & rear corners
    const hazGeo = new THREE.BoxGeometry(0.22, 0.12, 0.08);
    geometries.push(hazGeo);
    [
      [-0.78, 0.65, 2.22],
      [0.78, 0.65, 2.22],
      [-0.78, 0.65, -2.22],
      [0.78, 0.65, -2.22],
    ].forEach(([hx, hy, hz]) => {
      const hm = new THREE.Mesh(hazGeo, hazardMat);
      hm.position.set(hx, hy, hz);
      group.add(hm);
    });
    root.add(group);

    // Stranded driver standing beside open hood
    const driverBuilt = buildCharacter(
      {
        name: sp.name,
        skinTone: '#e0ac69',
        headwear: 'cap',
        headwearColor: '#1e293b',
        eyewear: 'none',
        jacketStyle: 'hoodie',
        jacketColor: sp.jacket,
        pantsColor: '#111827',
        shoeColor: '#e2e8f0',
        hasBackpack: false,
      },
      textures,
    );
    const fwdX = Math.sin(sp.yaw);
    const fwdZ = Math.cos(sp.yaw);
    driverBuilt.root.position.set(sp.x + fwdX * 2.8 + 0.9, 0, sp.z + fwdZ * 2.8);
    driverBuilt.root.rotation.y = sp.yaw + Math.PI * 0.75;
    root.add(driverBuilt.root);

    strandedMotorists.push({
      id: sp.id,
      driverName: sp.name,
      carGroup: group,
      hoodPivot,
      hazardMat,
      driverBuilt,
      homeX: sp.x,
      homeZ: sp.z,
      homeYaw: sp.yaw,
      x: sp.x,
      z: sp.z,
      yaw: sp.yaw,
      fixed: false,
      driveStage: 'broken',
      driveSpeed: 0,
      enterTimer: 0,
      respawnTimer: 0,
      knockedTimer: 0,
    });
  });

  // 7d. Angry Ejected Drivers from Snatched / Hijacked Cars
  const ejectedDrivers: EjectedDriver[] = [];
  const ejectedNames = [
    'Victor Cruz',
    'Denise Holloway',
    'Omar Hassan',
    'Kira Sato',
    'Brendan Shaw',
    'Mateo Silva',
    'Carmen Reyes',
    'Andre Miller',
  ];
  const spawnEjectedDriver = (
    carX: number,
    carZ: number,
    carYaw: number,
    driverName: string,
    carLabel: string,
    isPolice: boolean,
    carColorHex: number,
  ): EjectedDriver => {
    const rightX = Math.cos(carYaw);
    const rightZ = -Math.sin(carYaw);
    const spawnX = carX + rightX * 1.95;
    const spawnZ = carZ + rightZ * 1.95;
    const pickedName =
      driverName ||
      (isPolice
        ? 'Officer Miller'
        : ejectedNames[(ejectedDrivers.length + Math.floor(Math.abs(carX + carZ))) % ejectedNames.length]);
    const hasGun = isPolice || Math.random() < 0.35;
    const built = buildCharacter(
      {
        name: pickedName,
        skinTone: '#d9a482',
        headwear: isPolice ? 'cap' : 'fade',
        headwearColor: isPolice ? '#0f172a' : '#27272a',
        eyewear: isPolice ? 'aviators' : 'none',
        jacketStyle: 'bomber',
        jacketColor: isPolice ? '#1e3a8a' : '#b45309',
        pantsColor: '#111827',
        shoeColor: '#e2e8f0',
        hasBackpack: false,
      },
      textures,
      isPolice ? '#1d4ed8' : '#7c2d12',
    );
    const muzzleFlash = attachNpcPistol(built);
    built.root.position.set(spawnX, 0.14, spawnZ);
    built.root.rotation.y = Math.atan2(carX - spawnX, carZ - spawnZ);
    root.add(built.root);

    const drv: EjectedDriver = {
      id: `ejected_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: pickedName,
      isPolice,
      hasGun,
      carLabel,
      carColorHex,
      built,
      muzzleFlash,
      x: spawnX,
      y: 0.14,
      z: spawnZ,
      vx: rightX * 3.5,
      vy: 0,
      vz: rightZ * 3.5,
      yaw: Math.atan2(carX - spawnX, carZ - spawnZ),
      hp: isPolice ? 110 : 85,
      aggroTimer: 26,
      knockedTimer: 0.25,
      attackCooldown: 0.55,
      punchAnimTimer: 0,
      yankedOnce: false,
    };
    ejectedDrivers.push(drv);
    if (ejectedDrivers.length > 8) {
      const oldest = ejectedDrivers.shift();
      if (oldest) {
        root.remove(oldest.built.root);
        oldest.built.dispose();
      }
    }
    return drv;
  };

  // 8. 26 Textured, Interactable & Hittable NPCs across Downtown, Hospital, Oakwood, and Plazas!
  const pedestrians: PedestrianNPC[] = [];
  const npcCatalog: Array<{
    name: string;
    role: string;
    dialogue: string;
    x: number;
    z: number;
    axis: 'x' | 'z';
    jacketColor: string;
    hairColor: string;
    skinTone: string;
    headwear: 'fade' | 'cap' | 'beanie';
  }> = [
    {
      name: 'Dr. Elena Vance',
      role: 'St. Jude ER Surgeon',
      dialogue: 'Welcome to St. Jude Hospital! Step inside our lobby door anytime for medical triage or to clear your heat.',
      x: 155,
      z: 195,
      axis: 'z',
      jacketColor: '#f8fafc',
      hairColor: '#451a03',
      skinTone: '#e8be9e',
      headwear: 'fade',
    },
    {
      name: 'Marcus Cole',
      role: 'Oakwood Neighbor',
      dialogue: 'Great morning in Oakwood Heights! Your safehouse is just across the lawn — great place to lay low from cops.',
      x: -195,
      z: 195,
      axis: 'x',
      jacketColor: '#0284c7',
      hairColor: '#111827',
      skinTone: '#8d5524',
      headwear: 'cap',
    },
    {
      name: 'Kai Takahashi',
      role: 'M-Sport Master Tech',
      dialogue: 'Step into the garage or pull up out front — twin-turbo upgrades and Pro Drift suspension transform the M5 CS.',
      x: -124,
      z: 50,
      axis: 'z',
      jacketColor: '#dc2626',
      hairColor: '#18181b',
      skinTone: '#f1c27d',
      headwear: 'beanie',
    },
    {
      name: 'Officer Hayes',
      role: 'Veridia Patrol',
      dialogue: 'Keep it under 140 km/h past our cruisers and watch the sidewalks, driver. We patrol every avenue.',
      x: -36,
      z: -126,
      axis: 'x',
      jacketColor: '#1e3a8a',
      hairColor: '#78350f',
      skinTone: '#d9a482',
      headwear: 'cap',
    },
    {
      name: 'Sienna Cruz',
      role: 'Atelier Designer',
      dialogue: 'Check out the Downtown billboards or stop by our boutique for new racing jackets, helmets, and shades.',
      x: -124,
      z: -66,
      axis: 'z',
      jacketColor: '#db2777',
      hairColor: '#27272a',
      skinTone: '#c68642',
      headwear: 'fade',
    },
    {
      name: 'Devon Brooks',
      role: 'Bayfront Drifter',
      dialogue: 'Pro tip: Tap Spacebar to kick out the rear axle, then counter-steer cleanly to hold massive Bayfront drift combos!',
      x: 78,
      z: 66,
      axis: 'x',
      jacketColor: '#d97706',
      hairColor: '#111827',
      skinTone: '#8d5524',
      headwear: 'cap',
    },
  ];

  const jacketSwatches = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#6366f1', '#475569', '#0d9488'];
  const skinSwatches = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#d9a482'];
  const hairSwatches = ['#111827', '#451a03', '#78350f', '#92400e', '#334155'];
  const genericNames = [
    'Jordan Vance',
    'Rico Santos',
    'Hannah Kim',
    'Malik Grant',
    'Chloe Bennett',
    'Tariq Ali',
    'Lana Novak',
    'Owen Reid',
    'Nadia Foster',
    'Kieran Walsh',
    'Priya Sharma',
    'Dante Morales',
    'Zoe Carter',
    'Viktor Petrov',
    'Camila Ortiz',
    'Jasper Wu',
    'Leah Meyer',
    'Troy Parker',
  ];
  const genericLines = [
    'Loving the sound of that twin-turbo exhaust echoing off Veridia towers!',
    'Have you tried the highway stunt ramp down Central Avenue yet?',
    'Heard there is an abandoned cash briefcase tucked behind Oakwood backyards.',
    'Apex Dealership just stocked the Huracán STO — insane top speed!',
    'Watch out for police cruisers if you clip someone or blast past at full boost.',
    'Grab a cold espresso or hot ramen over on Veridia Plaza if you are hungry.',
    'Saw guys jumping off the Skyview rooftop terrace with the elevator earlier!',
    'Keep a spare Jerry Can in the trunk so you never stall out on the ringway.',
    'Check your phone map GPS if you need the closest fuel station.',
  ];

  for (let i = 0; i < 24; i++) {
    const preset = i < npcCatalog.length ? npcCatalog[i] : null;
    const bx = BLOCK_CENTERS[i % BLOCK_CENTERS.length];
    const bz = BLOCK_CENTERS[(i * 2 + 1) % BLOCK_CENTERS.length];
    const axis: 'x' | 'z' = preset ? preset.axis : i % 2 === 0 ? 'x' : 'z';
    const x = preset ? preset.x : axis === 'x' ? bx : bx + 56;
    const z = preset ? preset.z : axis === 'x' ? bz + 56 : bz;

    const npcName = preset ? preset.name : genericNames[(i - npcCatalog.length) % genericNames.length];
    const built = buildCharacter(
      {
        name: npcName,
        skinTone: preset ? preset.skinTone : skinSwatches[i % skinSwatches.length],
        headwear: preset ? preset.headwear : i % 3 === 0 ? 'cap' : i % 3 === 1 ? 'beanie' : 'fade',
        headwearColor: preset ? preset.hairColor : hairSwatches[i % hairSwatches.length],
        eyewear: i % 4 === 0 ? 'aviators' : 'none',
        jacketStyle: i % 2 === 0 ? 'bomber' : 'hoodie',
        jacketColor: preset ? preset.jacketColor : jacketSwatches[i % jacketSwatches.length],
        pantsColor: '#1e293b',
        shoeColor: '#e2e8f0',
        hasBackpack: i % 5 === 0,
      },
      textures,
      i % 2 === 0 ? '#2563eb' : '#451a03',
    );
    built.root.position.set(x, 0.14, z);
    root.add(built.root);

    const anchor = axis === 'x' ? x : z;
    const personality: PedestrianNPC['personality'] =
      preset?.role.includes('Patrol') || i % 4 === 1
        ? 'fighter'
        : i % 3 === 0
          ? 'timid'
          : 'reactive';
    let muzzleFlash: THREE.Mesh | undefined;
    const hasGun = personality === 'fighter';
    if (hasGun) {
      muzzleFlash = attachNpcPistol(built);
    }
    pedestrians.push({
      id: `npc_${i}`,
      name: npcName,
      role: preset ? preset.role : personality === 'fighter' ? 'Armed Enforcer' : 'Veridia Citizen',
      dialogue: preset ? preset.dialogue : genericLines[i % genericLines.length],
      built,
      hasGun,
      muzzleFlash,
      x,
      y: 0.14,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      speed: 1.7 + (i % 3) * 0.45,
      minBound: anchor - 36,
      maxBound: anchor + 36,
      axis,
      dir: i % 2 === 0 ? 1 : -1,
      phase: i * 1.1,
      knockedTimer: 0,
      talkTimer: 0,
      hp: 100,
      maxHp: 100,
      personality,
      aggroTimer: 0,
      panicTimer: 0,
      panicX: x,
      panicZ: z,
      attackCooldown: 0,
      punchAnimTimer: 0,
    });
  }

  const alertNearbyPeople = (
    gx: number,
    gz: number,
    radius = 30,
  ): { fightersAlerted: number; copsAlerted: number } => {
    let fightersAlerted = 0;
    let copsAlerted = 0;
    for (const p of pedestrians) {
      if (p.knockedTimer > 0) continue;
      const d = Math.hypot(p.x - gx, p.z - gz);
      if (p.hasGun && d <= radius + 10) {
        p.aggroTimer = Math.max(p.aggroTimer, 22);
        p.panicTimer = 0;
        fightersAlerted += 1;
      } else if (d <= radius) {
        p.panicTimer = Math.max(p.panicTimer, 9.0);
        p.panicX = gx;
        p.panicZ = gz;
      }
    }
    for (const pc of policeCars) {
      if (pc.destroyedTimer > 0) continue;
      if (Math.hypot(pc.x - gx, pc.z - gz) <= radius + 24) {
        copsAlerted += 1;
      }
    }
    for (const off of policeOfficers) {
      if (off.active && off.knockedTimer <= 0 && Math.hypot(off.x - gx, off.z - gz) <= radius + 16) {
        copsAlerted += 1;
      }
    }
    return { fightersAlerted, copsAlerted };
  };

  const updateDynamic = (
    dt: number,
    elapsed: number,
    collectedBriefcases: Set<string>,
    nightFactor: number,
    wantedStars: number,
    targetX: number,
    targetZ: number,
    targetY = 0,
    playerOnFoot = false,
    playerSpeedMs = 0,
    onNpcAttackPlayer?: (npcName: string, damage: number) => void,
    onNpcFireShot?: (
      shooterName: string,
      sx: number,
      sy: number,
      sz: number,
      tx: number,
      ty: number,
      tz: number,
      damage: number,
    ) => void,
    drivingStolenCar = false,
    onDriverYankPlayer?: (driverName: string, isPolice: boolean, carColorHex: number, carLabel: string) => void,
  ) => {
    // Dynamic Night vs Day building & streetlight glow
    bulbMat.emissiveIntensity = 0.25 + nightFactor * 2.5;
    buildingMaterials.forEach((bm) => {
      bm.emissiveIntensity = 0.06 + nightFactor * 0.48;
    });

    interactableMarkers.forEach((group, id) => {
      if (collectedBriefcases.has(id)) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const floatingChild = group.children[1];
      if (floatingChild) {
        floatingChild.rotation.y = elapsed * 1.8;
        floatingChild.position.y = (id.startsWith('briefcase') ? 0.85 : 2.0) + Math.sin(elapsed * 2.5) * 0.15;
      }
    });

    if (questBeacon.visible) {
      questBeacon.rotation.y = elapsed * 1.4;
    }

    // Update Realistic AI Traffic (Throws, Spins, Parts Falling Off, No Snap-Back Into Lane!)
    for (let i = 0; i < trafficCars.length; i++) {
      const tc = trafficCars[i];

      tc.bumperMesh.visible = tc.hp > 72;
      tc.hoodMesh.visible = tc.hp > 42;
      if (tc.hp <= 68 && tc.hp > 42) {
        tc.hoodMesh.rotation.x = -0.38;
      } else {
        tc.hoodMesh.rotation.x = 0;
      }

      if (tc.destroyedTimer > 0) {
        tc.destroyedTimer -= dt;
        tc.x += tc.vx * dt;
        tc.z += tc.vz * dt;
        tc.yaw += tc.spinRate * dt;
        tc.vx *= Math.exp(-dt * 2.2);
        tc.vz *= Math.exp(-dt * 2.2);
        tc.spinRate *= Math.exp(-dt * 2.4);
        tc.tailMat.color.setHex(0x1f2937);
        tc.group.position.set(tc.x, 0, tc.z);
        tc.group.rotation.set(0.11, tc.yaw, -0.07);
        if (tc.destroyedTimer <= 0) {
          tc.hp = 100;
          tc.stunTimer = 0;
          tc.vx = 0;
          tc.vz = 0;
          tc.spinRate = 0;
          tc.currentSpeed = tc.cruiseSpeed;
          tc.bumperMesh.visible = true;
          tc.hoodMesh.visible = true;
          tc.group.rotation.set(0, tc.yaw, 0);
        }
        continue;
      }

      if (tc.stunTimer > 0) {
        tc.stunTimer -= dt;
        tc.x += tc.vx * dt;
        tc.z += tc.vz * dt;
        tc.yaw += tc.spinRate * dt;
        tc.vx *= Math.exp(-dt * 1.9);
        tc.vz *= Math.exp(-dt * 1.9);
        tc.spinRate *= Math.exp(-dt * 2.4);
        tc.tailMat.color.setHex(0xff3333);
        tc.group.position.set(tc.x, 0, tc.z);
        tc.group.rotation.y = tc.yaw;
        if (tc.stunTimer <= 0) {
          tc.currentSpeed = 1.5;
          tc.targetYaw = tc.yaw;
        }
        continue;
      }

      const fwdX = Math.sin(tc.yaw);
      const fwdZ = Math.cos(tc.yaw);

      // Forward obstacle radar (Player + other traffic + police)
      let blocked = false;
      const checkBoxAhead = (ox: number, oz: number, minGap = 13.5) => {
        const dx = ox - tc.x;
        const dz = oz - tc.z;
        const forwardDist = dx * fwdX + dz * fwdZ;
        if (forwardDist > 1.0 && forwardDist < minGap) {
          const lateralDist = Math.abs(dx * fwdZ - dz * fwdX);
          if (lateralDist < 2.8) blocked = true;
        }
      };

      checkBoxAhead(targetX, targetZ, playerOnFoot ? 7.4 : 15);
      for (let j = 0; j < trafficCars.length; j++) {
        if (i !== j) checkBoxAhead(trafficCars[j].x, trafficCars[j].z, 13);
      }
      for (const pc of policeCars) {
        checkBoxAhead(pc.x, pc.z, 13);
      }

      const targetSpd = blocked ? 0 : tc.cruiseSpeed;
      const rate = blocked ? 7.5 : 2.6;
      tc.currentSpeed += (targetSpd - tc.currentSpeed) * (1 - Math.exp(-dt * rate));
      tc.tailMat.color.setHex(blocked || tc.currentSpeed < tc.cruiseSpeed * 0.45 ? 0xff3b3b : 0x881313);

      // Intersection Turning Decision at ROAD_CENTERS
      const progCoord = tc.axis === 'z' ? tc.z : tc.x;
      for (const rc of ROAD_CENTERS) {
        if (Math.abs(progCoord - rc) < 3.6 && tc.lastCrossCoord !== rc) {
          tc.lastCrossCoord = rc;
          const roll = rand();
          if (roll < 0.42 && Math.abs(rc) < 420) {
            const turnRight = roll < 0.22;
            const prevAxis = tc.axis;
            const prevDir = tc.dir;
            tc.axis = prevAxis === 'z' ? 'x' : 'z';
            if (prevAxis === 'z') {
              tc.dir = (turnRight ? -prevDir : prevDir) as 1 | -1;
            } else {
              tc.dir = (turnRight ? prevDir : -prevDir) as 1 | -1;
            }
            tc.roadCenter = rc;
            tc.targetYaw =
              tc.axis === 'z'
                ? tc.dir === 1
                  ? 0
                  : Math.PI
                : tc.dir === 1
                  ? Math.PI / 2
                  : -Math.PI / 2;
          }
          break;
        }
      }

      // Smoothly steer yaw & gently track road lane only when near road
      const yawDiff = Math.atan2(Math.sin(tc.targetYaw - tc.yaw), Math.cos(tc.targetYaw - tc.yaw));
      tc.yaw += yawDiff * Math.min(1, dt * 4.5);

      const desiredLane = tc.roadCenter + (tc.axis === 'z' ? -tc.dir * 4.8 : tc.dir * 4.8);
      if (tc.axis === 'z') {
        if (Math.abs(desiredLane - tc.x) < 12) {
          tc.x += (desiredLane - tc.x) * Math.min(1, dt * 2.4);
        }
        tc.z += Math.cos(tc.yaw) * tc.currentSpeed * dt;
      } else {
        if (Math.abs(desiredLane - tc.z) < 12) {
          tc.z += (desiredLane - tc.z) * Math.min(1, dt * 2.4);
        }
        tc.x += Math.sin(tc.yaw) * tc.currentSpeed * dt;
      }

      // Clean perimeter wrap
      if (tc.z > 460) {
        tc.z = -460;
        tc.lastCrossCoord = 9999;
      } else if (tc.z < -460) {
        tc.z = 460;
        tc.lastCrossCoord = 9999;
      }
      if (tc.x > 460) {
        tc.x = -460;
        tc.lastCrossCoord = 9999;
      } else if (tc.x < -460) {
        tc.x = 460;
        tc.lastCrossCoord = 9999;
      }

      tc.group.position.set(tc.x, 0, tc.z);
      tc.group.rotation.y = tc.yaw;
    }

    // Update Police Cruisers (Intercept, Slam Brakes, Open Doors & Deploy Armed Officers!)
    const flash = Math.sin(elapsed * 18) > 0;
    for (let cIdx = 0; cIdx < policeCars.length; cIdx++) {
      const pc = policeCars[cIdx];
      pc.bumperMesh.visible = pc.hp > 95;
      pc.hoodMesh.visible = pc.hp > 50;

      if (pc.destroyedTimer > 0) {
        pc.destroyedTimer -= dt;
        pc.pursuing = false;
        pc.stoppedForArrest = false;
        pc.x += pc.vx * dt;
        pc.z += pc.vz * dt;
        pc.yaw += pc.spinRate * dt;
        pc.vx *= Math.exp(-dt * 2.2);
        pc.vz *= Math.exp(-dt * 2.2);
        pc.spinRate *= Math.exp(-dt * 2.5);
        pc.group.position.set(pc.x, 0, pc.z);
        pc.group.rotation.set(0.11, pc.yaw, -0.06);
        if (pc.destroyedTimer <= 0) {
          pc.hp = 150;
          pc.vx = 0;
          pc.vz = 0;
          pc.spinRate = 0;
          pc.officersOut = false;
          pc.bumperMesh.visible = true;
          pc.hoodMesh.visible = true;
          pc.group.rotation.set(0, pc.yaw, 0);
        }
        continue;
      }

      if (pc.stunTimer > 0) {
        pc.stunTimer -= dt;
        pc.x += pc.vx * dt;
        pc.z += pc.vz * dt;
        pc.yaw += pc.spinRate * dt;
        pc.vx *= Math.exp(-dt * 2.0);
        pc.vz *= Math.exp(-dt * 2.0);
        pc.spinRate *= Math.exp(-dt * 2.4);
        pc.group.position.set(pc.x, 0, pc.z);
        pc.group.rotation.y = pc.yaw;
        continue;
      }

      const rMat = pc.redBar.material as THREE.MeshStandardMaterial;
      const bMat = pc.blueBar.material as THREE.MeshStandardMaterial;
      if (wantedStars > 0) {
        rMat.emissiveIntensity = flash ? 4.2 : 0.2;
        bMat.emissiveIntensity = flash ? 0.2 : 4.2;
      } else {
        rMat.emissiveIntensity = 0.3;
        bMat.emissiveIntensity = 0.3;
      }

      const distToPlayer = Math.hypot(targetX - pc.x, targetZ - pc.z);
      pc.pursuing = wantedStars > 0 && distToPlayer < 260 + wantedStars * 80;

      if (pc.pursuing) {
        const shouldStopToArrest =
          (playerOnFoot && distToPlayer < 21) || (!playerOnFoot && playerSpeedMs < 7.5 && distToPlayer < 16);

        if (shouldStopToArrest) {
          pc.stoppedForArrest = true;
          pc.vx *= Math.exp(-dt * 6.5);
          pc.vz *= Math.exp(-dt * 6.5);
          pc.x += pc.vx * dt;
          pc.z += pc.vz * dt;
          pc.tailMat.color.setHex(0xff3b3b);

          // Swing cruiser front doors open and deploy 2 armed Officers!
          if (!pc.officersOut) {
            pc.officersOut = true;
            const rightX = Math.cos(pc.yaw);
            const rightZ = -Math.sin(pc.yaw);
            policeOfficers.forEach((off) => {
              if (off.cruiserIdx === cIdx && off.hp > 0) {
                off.active = true;
                off.knockedTimer = 0;
                off.x = pc.x + rightX * off.sideOffset;
                off.z = pc.z + rightZ * off.sideOffset;
                off.y = 0.14;
                off.built.root.visible = true;
              }
            });
          }
        } else {
          pc.stoppedForArrest = false;
          pc.tailMat.color.setHex(0x881313);
          // Re-board officers if player speeds far away (> 36m) so cruiser chases again!
          if (pc.officersOut && distToPlayer > 38) {
            pc.officersOut = false;
            policeOfficers.forEach((off) => {
              if (off.cruiserIdx === cIdx) {
                off.active = false;
                off.built.root.visible = false;
              }
            });
          }
          if (!pc.officersOut) {
            const desiredYaw = Math.atan2(targetX - pc.x, targetZ - pc.z);
            const diff = Math.atan2(Math.sin(desiredYaw - pc.yaw), Math.cos(desiredYaw - pc.yaw));
            pc.yaw += THREE.MathUtils.clamp(diff, -2.6 * dt, 2.6 * dt);
            const chaseSpeed = 23 + wantedStars * 4.2;
            pc.vx = Math.sin(pc.yaw) * chaseSpeed;
            pc.vz = Math.cos(pc.yaw) * chaseSpeed;
            pc.x += pc.vx * dt;
            pc.z += pc.vz * dt;
          }
        }
      } else {
        pc.stoppedForArrest = false;
        pc.tailMat.color.setHex(0x881313);
        if (pc.officersOut) {
          pc.officersOut = false;
          policeOfficers.forEach((off) => {
            if (off.cruiserIdx === cIdx) {
              off.active = false;
              off.built.root.visible = false;
            }
          });
        }
        // Patrol avenue loop
        const patrolSpeed = 14.5;
        if (pc.patrolAxis === 'z') {
          pc.z += pc.patrolDir * patrolSpeed * dt;
          if (pc.z > 440) pc.z = -440;
          if (pc.z < -440) pc.z = 440;
          pc.yaw = pc.patrolDir === 1 ? 0 : Math.PI;
        } else {
          pc.x += pc.patrolDir * patrolSpeed * dt;
          if (pc.x > 440) pc.x = -440;
          if (pc.x < -440) pc.x = 440;
          pc.yaw = pc.patrolDir === 1 ? Math.PI / 2 : -Math.PI / 2;
        }
      }

      // Smoothly animate front doors opening when officers exit!
      const doorTarget = pc.officersOut ? 1.05 : 0;
      pc.driverDoorPivot.rotation.y += (-doorTarget - pc.driverDoorPivot.rotation.y) * Math.min(1, dt * 7);
      pc.passDoorPivot.rotation.y += (doorTarget - pc.passDoorPivot.rotation.y) * Math.min(1, dt * 7);

      pc.group.position.set(pc.x, 0, pc.z);
      pc.group.rotation.y = pc.yaw;
    }

    // Update Deployed Armed Police Officers (Run after player, Fire Pistols, & Arrest!)
    for (const off of policeOfficers) {
      if (!off.active) continue;
      if (off.fireCooldown > 0) off.fireCooldown -= dt;
      if (off.muzzleFlash.visible && off.fireCooldown < 1.15) {
        off.muzzleFlash.visible = false;
      }

      if (off.knockedTimer > 0) {
        off.knockedTimer -= dt;
        off.vy -= 20 * dt;
        off.x += off.vx * dt;
        off.y += off.vy * dt;
        off.z += off.vz * dt;
        off.vx *= Math.exp(-dt * 2.2);
        off.vz *= Math.exp(-dt * 2.2);
        if (off.y <= 0.14) {
          off.y = 0.14;
          off.vy = 0;
        }
        off.built.root.position.set(off.x, off.y, off.z);
        off.built.bodyGroup.rotation.x = Math.min(Math.PI * 0.48, (3.2 - off.knockedTimer) * 4);
        if (off.knockedTimer <= 0) {
          off.built.bodyGroup.rotation.x = 0;
          off.hp = 110;
          off.y = 0.14;
        }
        continue;
      }

      const dx = targetX - off.x;
      const dz = targetZ - off.z;
      const dist = Math.hypot(dx, dz);
      off.yaw = Math.atan2(dx, dz);

      if (dist > 2.3 && dist < 55) {
        const sprintSpd = 5.4;
        off.x += (dx / dist) * sprintSpd * dt;
        off.z += (dz / dist) * sprintSpd * dt;
        off.built.animateStride(sprintSpd, elapsed, true);
      } else {
        off.built.animateStride(0, elapsed, true);
      }

      // Aim pistol & shoot live rounds at wanted player!
      off.built.rightArmPivot.rotation.x = -1.35;
      if (dist < 32 && dist > 3.2 && wantedStars >= 1 && off.fireCooldown <= 0 && Math.abs(targetY - off.y) < 12) {
        off.fireCooldown = Math.max(0.75, 1.5 - wantedStars * 0.22);
        off.muzzleFlash.visible = true;
        onNpcFireShot?.(
          off.name,
          off.x + Math.sin(off.yaw) * 0.4,
          off.y + 1.28,
          off.z + Math.cos(off.yaw) * 0.4,
          targetX,
          targetY + 1.15,
          targetZ,
          wantedStars >= 2 ? 12 : 7,
        );
      }

      off.built.root.position.set(off.x, 0.14, off.z);
      off.built.root.rotation.y = off.yaw;
    }

    // Update Destructible Props Physics
    for (const dp of destructibles) {
      if (!dp.broken) continue;
      dp.respawnTimer -= dt;
      dp.vy -= 22 * dt;
      dp.x += dp.vx * dt;
      dp.y += dp.vy * dt;
      dp.z += dp.vz * dt;
      dp.vx *= Math.exp(-dt * 2.4);
      dp.vz *= Math.exp(-dt * 2.4);
      dp.mesh.rotation.x += dp.rotVx * dt;
      dp.mesh.rotation.z += dp.rotVz * dt;
      const floorY = 0.35;
      if (dp.y <= floorY) {
        dp.y = floorY;
        dp.vy = Math.abs(dp.vy) > 1.2 ? -dp.vy * 0.35 : 0;
        dp.rotVx *= 0.6;
        dp.rotVz *= 0.6;
      }
      dp.mesh.position.set(dp.x, dp.y, dp.z);
      if (dp.respawnTimer <= 0) {
        const halfH = dp.kind === 'cone' ? 0.36 : dp.kind === 'crate' ? 0.425 : 0.475;
        dp.broken = false;
        dp.x = dp.homeX;
        dp.z = dp.homeZ;
        dp.y = halfH + 0.14;
        dp.vx = 0;
        dp.vy = 0;
        dp.vz = 0;
        dp.rotVx = 0;
        dp.rotVz = 0;
        dp.mesh.position.set(dp.x, dp.y, dp.z);
        dp.mesh.rotation.set(0, 0, 0);
      }
    }

    // Update Textured Interactive + Mutual-Combat Armed NPCs
    for (const p of pedestrians) {
      if (p.attackCooldown > 0) p.attackCooldown -= dt;
      if (p.punchAnimTimer > 0) p.punchAnimTimer -= dt;
      if (p.muzzleFlash && p.muzzleFlash.visible && p.attackCooldown < 0.85) {
        p.muzzleFlash.visible = false;
      }

      if (p.knockedTimer > 0) {
        p.knockedTimer -= dt;
        p.vy -= 20 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vx *= Math.exp(-dt * 2.2);
        p.vz *= Math.exp(-dt * 2.2);
        if (p.y <= 0.14) {
          p.y = 0.14;
          p.vy = 0;
        }
        p.built.root.position.set(p.x, p.y, p.z);
        p.built.bodyGroup.rotation.x = Math.min(Math.PI * 0.48, (3.2 - p.knockedTimer) * 4);
        if (p.knockedTimer <= 0) {
          p.built.bodyGroup.rotation.x = 0;
          p.y = 0.14;
          p.hp = p.maxHp;
        }
        continue;
      }

      // Hostile NPC retaliation: Armed fighters shoot pistols from distance & fight up close!
      if (p.aggroTimer > 0 && Math.abs(targetY - p.y) < 10) {
        p.aggroTimer -= dt;
        const dx = targetX - p.x;
        const dz = targetZ - p.z;
        const dist = Math.hypot(dx, dz);
        p.yaw = Math.atan2(dx, dz);
        if (p.hasGun && dist > 3.2 && dist < 38) {
          if (dist > 14) {
            const closeSpd = 3.6;
            p.x += (dx / dist) * closeSpd * dt;
            p.z += (dz / dist) * closeSpd * dt;
            p.built.animateStride(closeSpd, elapsed + p.phase, true);
          } else {
            p.built.animateStride(0, elapsed + p.phase, true);
          }
          p.built.rightArmPivot.rotation.x = -1.35;
          if (p.attackCooldown <= 0) {
            p.attackCooldown = 1.05;
            if (p.muzzleFlash) p.muzzleFlash.visible = true;
            onNpcFireShot?.(
              p.name,
              p.x + Math.sin(p.yaw) * 0.4,
              p.y + 1.25,
              p.z + Math.cos(p.yaw) * 0.4,
              targetX,
              targetY + 1.1,
              targetZ,
              11,
            );
          }
        } else if (dist > 1.35 && dist < 48 && playerOnFoot) {
          const chaseSpd = 4.6;
          p.x += (dx / dist) * chaseSpd * dt;
          p.z += (dz / dist) * chaseSpd * dt;
          p.built.animateStride(chaseSpd, elapsed + p.phase, true);
        } else {
          p.built.animateStride(0, elapsed + p.phase, true);
          if (playerOnFoot && dist <= 2.1 && p.attackCooldown <= 0) {
            p.attackCooldown = 0.95;
            p.punchAnimTimer = 0.3;
            onNpcAttackPlayer?.(p.name, p.role.includes('Patrol') ? 14 : 10);
          }
        }
        p.built.root.position.set(p.x, 0.14, p.z);
        p.built.root.rotation.y = p.yaw;
        if (p.punchAnimTimer > 0) {
          p.built.rightArmPivot.rotation.x = -1.65;
        }
        continue;
      }

      // Panicked Civilian Sprinting Away From Gunfire / Chaos
      if (p.panicTimer > 0) {
        p.panicTimer -= dt;
        const ax = p.x - p.panicX;
        const az = p.z - p.panicZ;
        const len = Math.hypot(ax, az) || 1;
        const runSpd = 6.2;
        p.x = THREE.MathUtils.clamp(p.x + (ax / len) * runSpd * dt, -475, 475);
        p.z = THREE.MathUtils.clamp(p.z + (az / len) * runSpd * dt, -475, 475);
        p.yaw = Math.atan2(ax, az);
        p.built.root.position.set(p.x, 0.14, p.z);
        p.built.root.rotation.y = p.yaw;
        p.built.animateStride(runSpd, elapsed + p.phase, true);
        // Hands raised in panic while fleeing!
        p.built.leftArmPivot.rotation.x = -2.4;
        p.built.rightArmPivot.rotation.x = -2.4;
        continue;
      }

      if (p.talkTimer > 0) {
        p.talkTimer -= dt;
        p.built.root.position.set(p.x, 0.14, p.z);
        p.built.root.rotation.y = p.yaw;
        p.built.animateStride(0, elapsed + p.phase, true);
        continue;
      }

      if (p.axis === 'x') {
        p.x += p.dir * p.speed * dt;
        if (p.x > p.maxBound) {
          p.x = p.maxBound;
          p.dir = -1;
        } else if (p.x < p.minBound) {
          p.x = p.minBound;
          p.dir = 1;
        }
        p.yaw = p.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        p.z += p.dir * p.speed * dt;
        if (p.z > p.maxBound) {
          p.z = p.maxBound;
          p.dir = -1;
        } else if (p.z < p.minBound) {
          p.z = p.minBound;
          p.dir = 1;
        }
        p.yaw = p.dir === 1 ? 0 : Math.PI;
      }
      p.built.root.position.set(p.x, 0.14, p.z);
      p.built.root.rotation.y = p.yaw;
      p.built.animateStride(p.speed, elapsed + p.phase, true);
    }

    // Update Angry Ejected Drivers (Sprint after snatched car, throw player out if too slow, or punch/shoot!)
    for (let eIdx = ejectedDrivers.length - 1; eIdx >= 0; eIdx--) {
      const ed = ejectedDrivers[eIdx];
      if (ed.attackCooldown > 0) ed.attackCooldown -= dt;
      if (ed.punchAnimTimer > 0) ed.punchAnimTimer -= dt;
      if (ed.muzzleFlash.visible && ed.attackCooldown < 0.75) {
        ed.muzzleFlash.visible = false;
      }

      if (ed.knockedTimer > 0) {
        ed.knockedTimer -= dt;
        ed.vy -= 20 * dt;
        ed.x += ed.vx * dt;
        ed.y += ed.vy * dt;
        ed.z += ed.vz * dt;
        ed.vx *= Math.exp(-dt * 2.5);
        ed.vz *= Math.exp(-dt * 2.5);
        if (ed.y <= 0.14) {
          ed.y = 0.14;
          ed.vy = 0;
        }
        ed.built.root.position.set(ed.x, ed.y, ed.z);
        if (ed.hp <= 0) {
          ed.built.bodyGroup.rotation.x = Math.min(Math.PI * 0.48, (3.2 - ed.knockedTimer) * 4);
          if (ed.knockedTimer <= 0) {
            root.remove(ed.built.root);
            ed.built.dispose();
            ejectedDrivers.splice(eIdx, 1);
          }
          continue;
        } else {
          ed.built.bodyGroup.rotation.x = 0;
        }
        continue;
      }

      ed.aggroTimer -= dt;
      const dx = targetX - ed.x;
      const dz = targetZ - ed.z;
      const dist = Math.hypot(dx, dz);
      if (ed.aggroTimer <= 0 || dist > 95) {
        root.remove(ed.built.root);
        ed.built.dispose();
        ejectedDrivers.splice(eIdx, 1);
        continue;
      }

      ed.yaw = Math.atan2(dx, dz);
      if (!playerOnFoot && drivingStolenCar && !ed.yankedOnce && dist < 3.1 && playerSpeedMs < 11.5) {
        // Furious driver catches up to the snatched car door and THROWS PLAYER OUT!
        ed.yankedOnce = true;
        ed.punchAnimTimer = 0.42;
        ed.attackCooldown = 1.1;
        onDriverYankPlayer?.(ed.name, ed.isPolice, ed.carColorHex, ed.carLabel);
      } else if (dist > 1.75) {
        const sprintSpd = drivingStolenCar ? 7.1 : 5.6;
        ed.x += (dx / dist) * sprintSpd * dt;
        ed.z += (dz / dist) * sprintSpd * dt;
        ed.built.animateStride(sprintSpd, elapsed, true);
      } else {
        ed.built.animateStride(0, elapsed, true);
      }

      if (ed.hasGun && dist > 3.2 && dist < 36 && ed.attackCooldown <= 0 && Math.abs(targetY - ed.y) < 12) {
        ed.attackCooldown = 1.05;
        ed.muzzleFlash.visible = true;
        onNpcFireShot?.(
          ed.name,
          ed.x + Math.sin(ed.yaw) * 0.4,
          ed.y + 1.25,
          ed.z + Math.cos(ed.yaw) * 0.4,
          targetX,
          targetY + 1.1,
          targetZ,
          ed.isPolice ? 12 : 9,
        );
      } else if (playerOnFoot && dist <= 2.3 && ed.attackCooldown <= 0) {
        ed.attackCooldown = 0.9;
        ed.punchAnimTimer = 0.32;
        onNpcAttackPlayer?.(ed.name, ed.isPolice ? 15 : 11);
      }

      ed.built.root.position.set(ed.x, 0.14, ed.z);
      ed.built.root.rotation.y = ed.yaw;
      ed.built.rightArmPivot.rotation.x = ed.punchAnimTimer > 0 ? -1.7 : ed.hasGun ? -1.35 : -0.4;
    }

    // Animate & Drive Fixed Stranded Roadside Motorists (They get in and actually drive away!)
    const hazOn = Math.sin(elapsed * 8) > 0;
    const altDrivers = ['Elena Gomez', 'Samir Patel', 'Marcus Vance', 'Claire Novak', 'Devon Cole', 'Tara Lin'];
    for (let sIdx = 0; sIdx < strandedMotorists.length; sIdx++) {
      const sm = strandedMotorists[sIdx];
      if (sm.knockedTimer > 0) {
        sm.knockedTimer -= dt;
        sm.driverBuilt.bodyGroup.rotation.x = Math.PI * 0.45;
        if (sm.knockedTimer <= 0) {
          sm.driverBuilt.bodyGroup.rotation.x = 0;
        }
      }
      if (sm.fixed) {
        sm.respawnTimer -= dt;
        sm.hoodPivot.rotation.x += (0 - sm.hoodPivot.rotation.x) * Math.min(1, dt * 8);
        sm.hazardMat.color.setHex(0x475569);

        if (sm.driveStage === 'entering') {
          sm.enterTimer += dt;
          const doorX = sm.x + Math.cos(sm.yaw) * 1.15;
          const doorZ = sm.z - Math.sin(sm.yaw) * 1.15;
          const dx = doorX - sm.driverBuilt.root.position.x;
          const dz = doorZ - sm.driverBuilt.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.35 && sm.enterTimer < 1.35) {
            const walkSpd = 2.9;
            sm.driverBuilt.root.position.x += (dx / dist) * walkSpd * dt;
            sm.driverBuilt.root.position.z += (dz / dist) * walkSpd * dt;
            sm.driverBuilt.root.rotation.y = Math.atan2(dx, dz);
            sm.driverBuilt.animateStride(walkSpd, elapsed, true);
          } else {
            sm.driverBuilt.root.visible = false;
            sm.driveStage = 'driving';
            sm.driveSpeed = 2.0;
          }
        } else if (sm.driveStage === 'driving') {
          sm.driveSpeed = Math.min(16.5, sm.driveSpeed + 7.5 * dt);
          sm.x += Math.sin(sm.yaw) * sm.driveSpeed * dt;
          sm.z += Math.cos(sm.yaw) * sm.driveSpeed * dt;
          sm.carGroup.position.set(sm.x, 0, sm.z);
          sm.carGroup.rotation.y = sm.yaw;
          // Hide far down the road until respawn timer completes
          if (Math.hypot(sm.x - sm.homeX, sm.z - sm.homeZ) > 220) {
            sm.carGroup.visible = false;
          }
        }

        if (sm.respawnTimer <= 0) {
          sm.fixed = false;
          sm.driveStage = 'broken';
          sm.driveSpeed = 0;
          sm.enterTimer = 0;
          sm.x = sm.homeX;
          sm.z = sm.homeZ;
          sm.yaw = sm.homeYaw;
          sm.carGroup.visible = true;
          sm.carGroup.position.set(sm.x, 0, sm.z);
          sm.carGroup.rotation.y = sm.yaw;
          sm.driverName = altDrivers[(sIdx + Math.floor(elapsed)) % altDrivers.length];
          sm.hoodPivot.rotation.x = -0.82;
          const fwdX = Math.sin(sm.yaw);
          const fwdZ = Math.cos(sm.yaw);
          sm.driverBuilt.root.position.set(sm.x + fwdX * 2.8 + 0.9, 0, sm.z + fwdZ * 2.8);
          sm.driverBuilt.root.rotation.y = sm.yaw + Math.PI * 0.75;
          sm.driverBuilt.root.visible = true;
        }
      } else {
        sm.hazardMat.color.setHex(hazOn ? 0xf59e0b : 0x78350f);
        sm.hoodPivot.rotation.x = -0.82;
        if (sm.knockedTimer <= 0) {
          sm.driverBuilt.rightArmPivot.rotation.x = -2.35 + Math.sin(elapsed * 6) * 0.45;
        }
      }
    }
  };

  const getLocationNames = (x: number, z: number): { cityName: string; districtName: string } => {
    if (x > 160 && z < -160) return { cityName: 'Bayfront Harbor', districtName: 'Bayfront Drift Docks' };
    if (x > 140 && z > 140) return { cityName: 'Veridia South', districtName: 'St. Jude Medical Campus' };
    if (x < -140 && z > 140) return { cityName: 'Oakwood Town', districtName: 'Oakwood Residential Heights' };
    if (x < -160 && z < -160) return { cityName: 'Kurogane Port', districtName: 'Kurogane Industrial Yard' };
    if (x < -120 && z > 0 && z < 130) return { cityName: 'Veridia West', districtName: 'M-Sport Motorsport District' };
    if (x > 120 && z < 0 && z > -130) return { cityName: 'Veridia East', districtName: 'Apex Dealership Row' };
    if (x < -10 && x > -130 && z < -10 && z > -130) {
      return { cityName: 'Veridia Central', districtName: 'Central Monument Park' };
    }
    if (Math.abs(x) < 150 && Math.abs(z) < 150) {
      return { cityName: 'Veridia Central', districtName: 'Downtown Financial Core' };
    }
    if (z > 150) return { cityName: 'South Coast', districtName: 'Marina Boulevard' };
    if (z < -150) return { cityName: 'Northport', districtName: 'Police Precinct & Ringway' };
    return { cityName: 'Veridia Metro', districtName: 'Midtown Expressway' };
  };

  const getRampHeightAt = (x: number, z: number): number => {
    for (const r of ramps) {
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const t =
          r.axis === 'z'
            ? r.dir === 1
              ? (z - r.minZ) / (r.maxZ - r.minZ)
              : (r.maxZ - z) / (r.maxZ - r.minZ)
            : r.dir === 1
              ? (x - r.minX) / (r.maxX - r.minX)
              : (r.maxX - x) / (r.maxX - r.minX);
        return Math.max(0, Math.min(1, t)) * r.peakHeight;
      }
    }
    return 0;
  };

  return {
    root,
    asphaltMaterial,
    colliders,
    ramps,
    trafficCars,
    policeCars,
    policeOfficers,
    pedestrians,
    destructibles,
    strandedMotorists,
    ejectedDrivers,
    interactableMarkers,
    questBeacon,
    alertNearbyPeople,
    spawnEjectedDriver,
    updateDynamic,
    getLocationNames,
    getRampHeightAt,
    dispose: () => {
      pedestrians.forEach((p) => p.built.dispose());
      policeOfficers.forEach((o) => o.built.dispose());
      strandedMotorists.forEach((sm) => sm.driverBuilt.dispose());
      ejectedDrivers.forEach((ed) => ed.built.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
