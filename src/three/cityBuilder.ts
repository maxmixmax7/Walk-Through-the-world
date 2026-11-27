import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { WORLD_INTERACTABLES } from '../data/catalog';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface TrafficCar {
  group: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
  laneCoord: number;
}

export interface PedestrianNPC {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  minBound: number;
  maxBound: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
  phase: number;
}

export interface BuiltCity {
  root: THREE.Group;
  asphaltMaterial: THREE.MeshStandardMaterial;
  colliders: ColliderBox[];
  trafficCars: TrafficCar[];
  pedestrians: PedestrianNPC[];
  interactableMarkers: Map<string, THREE.Group>;
  questBeacon: THREE.Group;
  updateDynamic: (dt: number, elapsed: number, collectedBriefcases: Set<string>) => void;
  getDistrictAt: (x: number, z: number) => string;
  dispose: () => void;
}

const ROAD_CENTERS = [-180, -90, 0, 90, 180];
const ROAD_HALF_W = 11;
const BLOCK_CENTERS = [-135, -45, 45, 135];

// Deterministic pseudo-random helper so city layout is repeatable & cohesive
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
  const rand = seededRand(42069);

  // 1. Extended Ground & Harbor Ocean Perimeter (No empty void)
  const asphaltMaterial = new THREE.MeshStandardMaterial({
    map: textures.asphaltMap,
    roughnessMap: textures.asphaltRoughnessMap,
    roughness: 0.72,
    metalness: 0.14,
    envMapIntensity: 1.25,
  });
  materials.push(asphaltMaterial);

  const groundGeo = new THREE.PlaneGeometry(540, 540);
  groundGeo.rotateX(-Math.PI / 2);
  geometries.push(groundGeo);
  const groundMesh = new THREE.Mesh(groundGeo, asphaltMaterial);
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  // Harbor water bay beyond outer perimeter (+X and -Z coastal edge)
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x091a2c,
    roughness: 0.15,
    metalness: 0.35,
    clearcoat: 0.9,
    envMapIntensity: 1.5,
  });
  materials.push(waterMat);
  const waterGeo = new THREE.PlaneGeometry(1400, 1400);
  waterGeo.rotateX(-Math.PI / 2);
  geometries.push(waterGeo);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.35;
  root.add(waterMesh);

  // Harbor seawall border
  const seawallMat = new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.85 });
  materials.push(seawallMat);
  const wallN = new THREE.BoxGeometry(544, 0.9, 4);
  const wallE = new THREE.BoxGeometry(4, 0.9, 544);
  geometries.push(wallN, wallE);
  [
    [0, -270, wallN],
    [0, 270, wallN],
    [-270, 0, wallE],
    [270, 0, wallE],
  ].forEach(([wx, wz, wg]) => {
    const m = new THREE.Mesh(wg as THREE.BufferGeometry, seawallMat);
    m.position.set(wx as number, 0.25, wz as number);
    m.receiveShadow = true;
    root.add(m);
  });

  // 2. Crisp Road Markings (InstancedMesh for lane dashes & crosswalks)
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

  const dashGeo = new THREE.PlaneGeometry(0.28, 3.6);
  dashGeo.rotateX(-Math.PI / 2);
  geometries.push(dashGeo);

  const dashPositions: Array<{ x: number; z: number; rotY: number }> = [];
  for (const r of ROAD_CENTERS) {
    for (let s = -240; s <= 240; s += 10) {
      const onIntersection = ROAD_CENTERS.some((rc) => Math.abs(s - rc) < ROAD_HALF_W + 2);
      if (onIntersection) continue;
      dashPositions.push({ x: r - 5.2, z: s, rotY: 0 });
      dashPositions.push({ x: r + 5.2, z: s, rotY: 0 });
      dashPositions.push({ x: s, z: r - 5.2, rotY: Math.PI / 2 });
      dashPositions.push({ x: s, z: r + 5.2, rotY: Math.PI / 2 });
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

  // Double yellow center lines
  const yellowGeo = new THREE.PlaneGeometry(0.2, 460);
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

  // 3. Sidewalks & City Blocks (Skyscrapers, Parks, Kiosk Plaza, Garage, Dealership)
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
  materials.push(sidewalkMat, parkMat, trimMat);

  const buildingMaterials = textures.buildingFacades.map((tex) => {
    const m = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffe9b8),
      emissiveIntensity: 0.42,
      roughness: 0.42,
      metalness: 0.35,
    });
    materials.push(m);
    return m;
  });

  const blockGeo = new THREE.BoxGeometry(68, 0.14, 68);
  geometries.push(blockGeo);

  const treeTrunkPositions: Array<{ x: number; z: number; scale: number; tint: number }> = [];
  const lampPositions: Array<{ x: number; z: number; rotY: number }> = [];

  for (const bx of BLOCK_CENTERS) {
    for (const bz of BLOCK_CENTERS) {
      const isPark = bx === -45 && bz === -45;
      const isKioskPlaza = bx === 45 && bz === 45;
      const isGarageBlock = bx === -135 && bz === 45;
      const isDealershipBlock = bx === 135 && bz === -45;

      // Sidewalk base platform
      const baseMesh = new THREE.Mesh(blockGeo, isPark ? parkMat : sidewalkMat);
      baseMesh.position.set(bx, 0.07, bz);
      baseMesh.receiveShadow = true;
      root.add(baseMesh);

      // Streetlamps on block corners
      [
        [bx - 32.5, bz - 32.5, Math.PI * 0.25],
        [bx + 32.5, bz + 32.5, -Math.PI * 0.75],
      ].forEach(([lx, lz, rot]) => {
        lampPositions.push({ x: lx, z: lz, rotY: rot });
      });

      if (isPark) {
        // Central Monument Park: Open walkable plaza with monument & trees
        const pedGeo = new THREE.CylinderGeometry(3.8, 4.5, 0.8, 8);
        const obeliskGeo = new THREE.ConeGeometry(1.1, 11, 4);
        const neonRingMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 1.6,
          roughness: 0.2,
        });
        geometries.push(pedGeo, obeliskGeo);
        materials.push(neonRingMat);

        const ped = new THREE.Mesh(pedGeo, trimMat);
        ped.position.set(bx, 0.54, bz);
        ped.castShadow = true;
        ped.receiveShadow = true;
        const ob = new THREE.Mesh(obeliskGeo, neonRingMat);
        ob.position.set(bx, 6.2, bz);
        ob.castShadow = true;
        root.add(ped, ob);

        colliders.push({ minX: bx - 4, maxX: bx + 4, minZ: bz - 4, maxZ: bz + 4, height: 12 });

        // Trees around park perimeter
        for (let t = 0; t < 8; t++) {
          const ang = (t / 8) * Math.PI * 2;
          treeTrunkPositions.push({
            x: bx + Math.cos(ang) * 23,
            z: bz + Math.sin(ang) * 23,
            scale: 0.9 + rand() * 0.3,
            tint: rand(),
          });
        }
        continue;
      }

      if (isKioskPlaza) {
        // Walkable Espresso Kiosk Plaza
        const kioskGeo = new THREE.BoxGeometry(9, 4.2, 6);
        const awningMat = new THREE.MeshStandardMaterial({
          color: 0xd97706,
          emissive: 0x78350f,
          emissiveIntensity: 0.6,
          roughness: 0.4,
        });
        const awningGeo = new THREE.BoxGeometry(10.5, 0.35, 7.5);
        geometries.push(kioskGeo, awningGeo);
        materials.push(awningMat);

        const kiosk = new THREE.Mesh(kioskGeo, trimMat);
        kiosk.position.set(bx + 6, 2.24, bz - 6);
        kiosk.castShadow = true;
        const awning = new THREE.Mesh(awningGeo, awningMat);
        awning.position.set(bx + 6, 4.4, bz - 6);
        root.add(kiosk, awning);

        colliders.push({ minX: bx + 1.5, maxX: bx + 10.5, minZ: bz - 9, maxZ: bz - 3, height: 4.5 });
        treeTrunkPositions.push({ x: bx - 22, z: bz + 20, scale: 1.0, tint: 0.4 });
        treeTrunkPositions.push({ x: bx + 20, z: bz + 20, scale: 1.1, tint: 0.7 });
        continue;
      }

      if (isGarageBlock) {
        // M-Sport Custom Garage Complex (facing x = -90 road!)
        const bayGeo = new THREE.BoxGeometry(28, 8.5, 36);
        geometries.push(bayGeo);
        const bay = new THREE.Mesh(bayGeo, trimMat);
        bay.position.set(bx + 10, 4.39, bz - 12);
        bay.castShadow = true;
        bay.receiveShadow = true;
        root.add(bay);

        // Glowing M-Sport Garage Archway Sign
        const signMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 2.2,
        });
        materials.push(signMat);
        const signGeo = new THREE.BoxGeometry(0.4, 1.8, 16);
        geometries.push(signGeo);
        const sign = new THREE.Mesh(signGeo, signMat);
        sign.position.set(bx + 24.3, 6.4, bz - 12);
        root.add(sign);

        colliders.push({ minX: bx - 4, maxX: bx + 24, minZ: bz - 30, maxZ: bz + 6, height: 8.5 });
        continue;
      }

      if (isDealershipBlock) {
        // Apex Exotic Dealership Glass Showroom (facing x = 90 road!)
        const showGeo = new THREE.BoxGeometry(28, 9.5, 36);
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
        geometries.push(showGeo);
        materials.push(glassShowMat, amberSignMat);

        const showroom = new THREE.Mesh(showGeo, glassShowMat);
        showroom.position.set(bx - 10, 4.89, bz + 12);
        showroom.castShadow = true;
        root.add(showroom);

        const signGeo = new THREE.BoxGeometry(0.4, 1.6, 18);
        geometries.push(signGeo);
        const sign = new THREE.Mesh(signGeo, amberSignMat);
        sign.position.set(bx - 24.3, 7.6, bz + 12);
        root.add(sign);

        colliders.push({ minX: bx - 24, maxX: bx + 4, minZ: bz - 6, maxZ: bz + 30, height: 9.5 });
        continue;
      }

      // Standard Dense Urban Building Blocks (2-3 multi-tier skyscrapers per block!)
      const isDowntownCore = Math.abs(bx) < 90 && Math.abs(bz) < 90;
      const subOffsets = [
        [-14, -14, 24, 24],
        [14, -14, 24, 24],
        [0, 15, 50, 22],
      ];

      subOffsets.forEach(([ox, oz, bw, bd]) => {
        const bHeight = isDowntownCore ? 34 + rand() * 48 : 18 + rand() * 30;
        const bMat = buildingMaterials[Math.floor(rand() * buildingMaterials.length)];
        const bGeo = new THREE.BoxGeometry(bw, bHeight, bd);
        geometries.push(bGeo);

        const bMesh = new THREE.Mesh(bGeo, bMat);
        bMesh.position.set(bx + ox, 0.14 + bHeight * 0.5, bz + oz);
        bMesh.castShadow = true;
        bMesh.receiveShadow = true;
        root.add(bMesh);

        // Stepped Rooftop Crown + Accent Beacon
        const crownGeo = new THREE.BoxGeometry(bw * 0.72, 3.2, bd * 0.72);
        geometries.push(crownGeo);
        const crown = new THREE.Mesh(crownGeo, trimMat);
        crown.position.set(bx + ox, 0.14 + bHeight + 1.6, bz + oz);
        root.add(crown);

        colliders.push({
          minX: bx + ox - bw * 0.5,
          maxX: bx + ox + bw * 0.5,
          minZ: bz + oz - bd * 0.5,
          maxZ: bz + oz + bd * 0.5,
          height: bHeight,
        });
      });

      // Sidewalk trees
      if (rand() > 0.35) {
        treeTrunkPositions.push({
          x: bx - 30,
          z: bz + 2,
          scale: 0.85 + rand() * 0.3,
          tint: rand(),
        });
      }
    }
  }

  // Harborfront Drift Pad & Containers at (180, -180)
  const driftPadGeo = new THREE.PlaneGeometry(72, 72);
  driftPadGeo.rotateX(-Math.PI / 2);
  geometries.push(driftPadGeo);
  const driftPadMat = new THREE.MeshStandardMaterial({
    color: 0x161a22,
    roughness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  materials.push(driftPadMat);
  const driftPad = new THREE.Mesh(driftPadGeo, driftPadMat);
  driftPad.position.set(180, 0.025, -180);
  root.add(driftPad);

  // Outer Skyline Silhouette Towers beyond roads for deep horizon depth
  const outerRingPositions = [
    [-235, -180, 34, 65, 34],
    [-235, -90, 32, 82, 32],
    [-235, 45, 36, 54, 36],
    [-235, 160, 32, 70, 32],
    [235, 90, 32, 60, 32],
    [235, 180, 34, 75, 34],
    [-120, -235, 36, 62, 30],
    [20, -235, 40, 88, 32],
    [-90, 235, 38, 72, 32],
    [80, 235, 36, 64, 32],
  ];
  outerRingPositions.forEach(([ox, oz, ow, oh, od], i) => {
    const bGeo = new THREE.BoxGeometry(ow, oh, od);
    geometries.push(bGeo);
    const mesh = new THREE.Mesh(bGeo, buildingMaterials[i % buildingMaterials.length]);
    mesh.position.set(ox, oh * 0.5, oz);
    root.add(mesh);
    colliders.push({
      minX: ox - ow * 0.5,
      maxX: ox + ow * 0.5,
      minZ: oz - od * 0.5,
      maxZ: oz + od * 0.5,
      height: oh,
    });
  });

  // 4. Instanced Streetlamps (Pole + Arm + Warm Glowing Bulb)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.35 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xfbbf24,
    emissiveIntensity: 2.6,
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
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  root.add(poleInst, bulbInst);

  // 5. Instanced Urban Trees (Trunk + Foliage Canopy with ±15% scale & tint)
  if (treeTrunkPositions.length > 0) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e4d34, roughness: 0.85 });
    materials.push(trunkMat, leafMat);

    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.24, 2.4, 8);
    const leafGeo = new THREE.DodecahedronGeometry(1.65, 1);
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

      dummy.position.set(tp.x, 3.2 * tp.scale, tp.z);
      dummy.updateMatrix();
      leafInst.setMatrixAt(idx, dummy.matrix);

      tintColor.setHSL(0.38 + (tp.tint - 0.5) * 0.06, 0.42, 0.22 + tp.tint * 0.08);
      leafInst.setColorAt(idx, tintColor);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    leafInst.computeBoundingSphere();
    root.add(trunkInst, leafInst);
  }

  // 6. Interactive World Markers & Floating Beacons
  const interactableMarkers = new Map<string, THREE.Group>();
  const ringGeo = new THREE.RingGeometry(1.6, 2.0, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const diamondGeo = new THREE.OctahedronGeometry(0.55, 0);
  geometries.push(ringGeo, diamondGeo);

  WORLD_INTERACTABLES.forEach((item) => {
    const markerGroup = new THREE.Group();
    markerGroup.position.set(item.x, 0.04, item.z);

    const colorHex =
      item.kind === 'garage'
        ? 0x38bdf8
        : item.kind === 'dealership'
          ? 0xf59e0b
          : item.kind === 'tailor'
            ? 0xec4899
            : item.kind === 'briefcase'
              ? 0x10b981
              : item.kind === 'quest_board'
                ? 0xeab308
                : 0xa855f7;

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
      beacon.position.y = 1.9;
      markerGroup.add(beacon);
    }

    root.add(markerGroup);
    interactableMarkers.set(item.id, markerGroup);
  });

  // Active Quest Checkpoint Beacon
  const questBeacon = new THREE.Group();
  const qRingGeo = new THREE.RingGeometry(3.2, 4.0, 32);
  qRingGeo.rotateX(-Math.PI / 2);
  const qPillarGeo = new THREE.CylinderGeometry(0.35, 2.2, 22, 16, 1, true);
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
  qPillar.position.y = 11;
  questBeacon.add(qRing, qPillar);
  questBeacon.visible = false;
  root.add(questBeacon);

  // 7. AI Ambient Traffic Vehicles (6 cruising city sedans/SUVs)
  const trafficCars: TrafficCar[] = [];
  const tBodyGeo = new THREE.BoxGeometry(1.85, 0.72, 4.3);
  const tCabinGeo = new THREE.BoxGeometry(1.55, 0.52, 2.1);
  const tWheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 12);
  tWheelGeo.rotateZ(Math.PI / 2);
  const tHeadGeo = new THREE.BoxGeometry(0.3, 0.14, 0.06);
  geometries.push(tBodyGeo, tCabinGeo, tWheelGeo, tHeadGeo);

  const tWheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const tHeadMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tTailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  materials.push(tWheelMat, tHeadMat, tTailMat);

  const trafficColors = [0x64748b, 0x334155, 0x991b1b, 0x1e3a8a, 0xd1d5db, 0x065f46];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({
      color: trafficColors[i % trafficColors.length],
      roughness: 0.28,
      metalness: 0.7,
    });
    materials.push(paint);

    const body = new THREE.Mesh(tBodyGeo, paint);
    body.position.y = 0.58;
    body.castShadow = true;
    const cabin = new THREE.Mesh(tCabinGeo, tWheelMat);
    cabin.position.set(0, 1.16, -0.2);
    g.add(body, cabin);

    [
      [-0.88, 0.33, 1.35],
      [0.88, 0.33, 1.35],
      [-0.88, 0.33, -1.35],
      [0.88, 0.33, -1.35],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(tWheelGeo, tWheelMat);
      w.position.set(wx, wy, wz);
      g.add(w);
    });

    const hl1 = new THREE.Mesh(tHeadGeo, tHeadMat);
    hl1.position.set(-0.6, 0.65, 2.16);
    const hl2 = hl1.clone();
    hl2.position.x = 0.6;
    const tl1 = new THREE.Mesh(tHeadGeo, tTailMat);
    tl1.position.set(-0.6, 0.65, -2.16);
    const tl2 = tl1.clone();
    tl2.position.x = 0.6;
    g.add(hl1, hl2, tl1, tl2);

    const axis: 'x' | 'z' = i % 2 === 0 ? 'z' : 'x';
    const dir: 1 | -1 = i % 3 === 0 ? -1 : 1;
    const roadBase = ROAD_CENTERS[(i + 1) % ROAD_CENTERS.length];
    const laneOffset = dir * 4.5;
    const laneCoord = roadBase + (axis === 'z' ? -laneOffset : laneOffset);
    const startPos = -180 + i * 65;

    const x = axis === 'z' ? laneCoord : startPos;
    const z = axis === 'z' ? startPos : laneCoord;
    const yaw = axis === 'z' ? (dir === 1 ? 0 : Math.PI) : dir === 1 ? Math.PI / 2 : -Math.PI / 2;

    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    root.add(g);

    trafficCars.push({
      group: g,
      x,
      z,
      yaw,
      speed: 11 + (i % 3) * 3.5,
      axis,
      dir,
      laneCoord,
    });
  }

  // 8. Ambient Walking Pedestrians (10 NPCs strolling on sidewalks)
  const pedestrians: PedestrianNPC[] = [];
  const pTorsoGeo = new THREE.BoxGeometry(0.42, 0.56, 0.22);
  const pHeadGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  const pLegGeo = new THREE.BoxGeometry(0.15, 0.72, 0.16);
  geometries.push(pTorsoGeo, pHeadGeo, pLegGeo);

  const pSkinMat = new THREE.MeshStandardMaterial({ color: 0xd6a184, roughness: 0.7 });
  const pLegMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  materials.push(pSkinMat, pLegMat);

  const coatColors = [0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b, 0x6366f1, 0x94a3b8];
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({
      color: coatColors[i % coatColors.length],
      roughness: 0.75,
    });
    materials.push(coatMat);

    const torso = new THREE.Mesh(pTorsoGeo, coatMat);
    torso.position.y = 1.04;
    const head = new THREE.Mesh(pHeadGeo, pSkinMat);
    head.position.y = 1.46;
    const leftLeg = new THREE.Mesh(pLegGeo, pLegMat);
    leftLeg.position.set(-0.11, 0.36, 0);
    const rightLeg = new THREE.Mesh(pLegGeo, pLegMat);
    rightLeg.position.set(0.11, 0.36, 0);
    g.add(torso, head, leftLeg, rightLeg);

    const bx = BLOCK_CENTERS[i % BLOCK_CENTERS.length];
    const bz = BLOCK_CENTERS[(i + 1) % BLOCK_CENTERS.length];
    const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
    const x = axis === 'x' ? bx : bx + 32;
    const z = axis === 'x' ? bz + 32 : bz;
    g.position.set(x, 0.14, z);
    root.add(g);

    pedestrians.push({
      group: g,
      leftLeg,
      rightLeg,
      x,
      z,
      yaw: 0,
      speed: 1.8 + (i % 3) * 0.45,
      minBound: (axis === 'x' ? bx : bz) - 30,
      maxBound: (axis === 'x' ? bx : bz) + 30,
      axis,
      dir: 1,
      phase: i * 1.3,
    });
  }

  const updateDynamic = (dt: number, elapsed: number, collectedBriefcases: Set<string>) => {
    // Rotate interactable floating beacons & hide collected briefcases
    interactableMarkers.forEach((group, id) => {
      if (collectedBriefcases.has(id)) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const floatingChild = group.children[1];
      if (floatingChild) {
        floatingChild.rotation.y = elapsed * 1.8;
        floatingChild.position.y = (id.startsWith('briefcase') ? 0.85 : 1.9) + Math.sin(elapsed * 2.5) * 0.15;
      }
    });

    if (questBeacon.visible) {
      questBeacon.rotation.y = elapsed * 1.4;
    }

    // Update AI traffic
    for (const tc of trafficCars) {
      if (tc.axis === 'z') {
        tc.z += tc.dir * tc.speed * dt;
        if (tc.z > 230) tc.z = -230;
        if (tc.z < -230) tc.z = 230;
      } else {
        tc.x += tc.dir * tc.speed * dt;
        if (tc.x > 230) tc.x = -230;
        if (tc.x < -230) tc.x = 230;
      }
      tc.group.position.set(tc.x, 0, tc.z);
    }

    // Update Pedestrians
    for (const p of pedestrians) {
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
      p.group.position.set(p.x, 0.14, p.z);
      p.group.rotation.y = p.yaw;
      const swing = Math.sin(elapsed * 5.2 + p.phase) * 0.45;
      p.leftLeg.rotation.x = swing;
      p.rightLeg.rotation.x = -swing;
    }
  };

  const getDistrictAt = (x: number, z: number): string => {
    if (x > 130 && z < -130) return 'Harborfront Drift Docks';
    if (x < -75 && z > 0 && z < 75) return 'M-Sport Garage District';
    if (x > 75 && z < 0 && z > -75) return 'Apex Dealership Row';
    if (x < -10 && x > -80 && z < -10 && z > -80) return 'Central Monument Park';
    if (Math.abs(x) < 85 && Math.abs(z) < 85) return 'Downtown Financial Core';
    if (z > 120) return 'South Marina Boulevard';
    if (z < -120) return 'North Harbor Expressway';
    return 'Midtown Urban Grid';
  };

  return {
    root,
    asphaltMaterial,
    colliders,
    trafficCars,
    pedestrians,
    interactableMarkers,
    questBeacon,
    updateDynamic,
    getDistrictAt,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
