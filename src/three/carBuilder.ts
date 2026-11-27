import * as THREE from 'three';
import { CarModelId, CarUpgrades } from '../types/game';
import { CAR_CATALOG } from '../data/catalog';
import { ProceduralTextureSet } from './textures';

export interface DetachablePart {
  key: 'frontSplitter' | 'leftMirror' | 'rightMirror' | 'rearWing' | 'hood' | 'trunk';
  label: string;
  mesh: THREE.Object3D;
  thresholdHp: number;
  detached: boolean;
}

export interface BuiltVehicle {
  root: THREE.Group;
  chassisPivot: THREE.Group;
  frontLeftSteer: THREE.Group;
  frontRightSteer: THREE.Group;
  wheelMeshes: THREE.Group[];
  headlightLeft: THREE.SpotLight;
  headlightRight: THREE.SpotLight;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  nitroLeft: THREE.Mesh;
  nitroRight: THREE.Mesh;
  exhaustFlames: THREE.Group[];
  exhaustTipOffsets: THREE.Vector3[];
  underglowMesh: THREE.Mesh;
  steeringWheel: THREE.Group;
  hoodPivot: THREE.Group;
  trunkPivot: THREE.Group;
  cabinGlassMesh: THREE.Mesh;
  windshieldMesh: THREE.Mesh;
  damageableParts: DetachablePart[];
  cockpitEyeOffset: THREE.Vector3;
  dashEyeOffset: THREE.Vector3;
  passengerEyeOffset: THREE.Vector3;
  rearCabinEyeOffset: THREE.Vector3;
  dispose: () => void;
}

function createPaintMaterial(upgrades: CarUpgrades, textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  const isMatte = upgrades.paintFinish === 'matte';
  const isPearl = upgrades.paintFinish === 'pearl';
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(upgrades.paintColor),
    map: isMatte ? undefined : textures.carMetallicFlakeMap,
    metalness: isMatte ? 0.55 : isPearl ? 0.85 : 0.78,
    roughness: isMatte ? 0.48 : isPearl ? 0.16 : 0.22,
    clearcoat: isMatte ? 0.12 : 1.0,
    clearcoatRoughness: isMatte ? 0.55 : 0.08,
    iridescence: isPearl ? 0.45 : 0,
    envMapIntensity: isMatte ? 0.9 : 1.35,
  });
}

function createWheelAssembly(
  radius: number,
  width: number,
  rimStyle: CarUpgrades['rimStyle'],
  rimColorHex: string,
  caliperColorHex: string,
  tireTreadMap: THREE.Texture,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): { wheelSpinGroup: THREE.Group } {
  const spinGroup = new THREE.Group();

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tireTreadMap,
    roughness: 0.86,
    metalness: 0.08,
  });
  const innerWellMat = new THREE.MeshStandardMaterial({
    color: 0x090b0f,
    roughness: 0.9,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(rimColorHex),
    roughness: 0.2,
    metalness: 0.92,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: rimStyle === 'deep_dish' || rimStyle === 'mesh' ? 0xe5e7eb : new THREE.Color(rimColorHex),
    roughness: 0.12,
    metalness: 0.96,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.3,
    metalness: 0.88,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(caliperColorHex),
    roughness: 0.28,
    metalness: 0.55,
  });
  materials.push(tireMat, innerWellMat, rimMat, lipMat, rotorMat, caliperMat);

  // Outer rubber tire tread ring (hollow open-ended outer shell + sidewall rings so rims have REAL 3D depth!)
  const rimRadius = radius * 0.7;
  const treadGeo = new THREE.CylinderGeometry(radius, radius, width, 28, 1, true);
  treadGeo.rotateZ(Math.PI / 2);
  const sidewallGeo = new THREE.RingGeometry(rimRadius, radius, 28);
  sidewallGeo.rotateY(Math.PI / 2);
  geometries.push(treadGeo, sidewallGeo);

  const treadMesh = new THREE.Mesh(treadGeo, tireMat);
  treadMesh.castShadow = true;
  spinGroup.add(treadMesh);

  const swOuter = new THREE.Mesh(sidewallGeo, tireMat);
  swOuter.position.x = width * 0.5;
  const swInner = new THREE.Mesh(sidewallGeo, tireMat);
  swInner.position.x = -width * 0.5;
  swInner.rotation.y = Math.PI;
  spinGroup.add(swOuter, swInner);

  // Hollow inner dark wheel barrel (open-ended so spokes & brakes shine clearly inside)
  const innerBarrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.96, 24, 1, true);
  innerBarrelGeo.rotateZ(Math.PI / 2);
  geometries.push(innerBarrelGeo);
  const innerBarrel = new THREE.Mesh(innerBarrelGeo, innerWellMat);
  spinGroup.add(innerBarrel);

  // Outer machined alloy lip torus on both sides
  const lipGeo = new THREE.TorusGeometry(rimRadius * 0.97, 0.024, 10, 28);
  lipGeo.rotateY(Math.PI / 2);
  geometries.push(lipGeo);
  const lipPos = new THREE.Mesh(lipGeo, lipMat);
  lipPos.position.x = width * 0.44;
  const lipNeg = new THREE.Mesh(lipGeo, lipMat);
  lipNeg.position.x = -width * 0.44;
  spinGroup.add(lipPos, lipNeg);

  // Brake rotor disc + painted performance caliper sitting deep inside the wheel well
  const rotorGeo = new THREE.CylinderGeometry(rimRadius * 0.74, rimRadius * 0.74, 0.04, 20);
  rotorGeo.rotateZ(Math.PI / 2);
  const calGeo = new THREE.BoxGeometry(0.11, rimRadius * 0.52, rimRadius * 0.34);
  geometries.push(rotorGeo, calGeo);
  const rotorMesh = new THREE.Mesh(rotorGeo, rotorMat);
  spinGroup.add(rotorMesh);
  const calMesh = new THREE.Mesh(calGeo, caliperMat);
  calMesh.position.set(0, rimRadius * 0.34, rimRadius * 0.34);
  spinGroup.add(calMesh);

  // Distinct 3D Rim Spokes sculpted on both faces of the wheel
  const buildFaceSpokes = (faceX: number, sign: number) => {
    const faceGroup = new THREE.Group();
    faceGroup.position.x = faceX;

    if (rimStyle === 'm_sport') {
      // Twin split Y-spoke 5-pair M-Sport design
      const spokeGeo = new THREE.BoxGeometry(0.026, rimRadius * 0.92, 0.026);
      geometries.push(spokeGeo);
      for (let i = 0; i < 5; i++) {
        const baseAng = (i / 5) * Math.PI * 2;
        [-0.16, 0.16].forEach((offset) => {
          const sp = new THREE.Mesh(spokeGeo, rimMat);
          const ang = baseAng + offset;
          sp.position.set(
            -sign * 0.015,
            Math.cos(ang) * rimRadius * 0.48,
            Math.sin(ang) * rimRadius * 0.48,
          );
          sp.rotation.x = ang;
          faceGroup.add(sp);
        });
      }
    } else if (rimStyle === 'mesh') {
      // BBS Cross-Lattice 10-spoke basketweave
      const spokeGeo = new THREE.BoxGeometry(0.022, rimRadius * 1.88, 0.02);
      geometries.push(spokeGeo);
      for (let i = 0; i < 10; i++) {
        const sp = new THREE.Mesh(spokeGeo, rimMat);
        sp.rotation.x = (i / 10) * Math.PI;
        sp.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
        sp.position.x = -sign * 0.02;
        faceGroup.add(sp);
      }
    } else if (rimStyle === 'deep_dish') {
      // Stepped deep concave 6-spoke + extra chrome dish ring
      const spokeGeo = new THREE.BoxGeometry(0.032, rimRadius * 1.78, 0.046);
      geometries.push(spokeGeo);
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Mesh(spokeGeo, rimMat);
        sp.rotation.x = (i / 3) * Math.PI;
        sp.position.x = -sign * 0.06; // deeply recessed concave face!
        faceGroup.add(sp);
      }
    } else if (rimStyle === 'turbofan') {
      // Aero slotted outer shroud + 12 angled radial turbine vanes
      const ringGeo = new THREE.RingGeometry(rimRadius * 0.52, rimRadius * 0.94, 24);
      ringGeo.rotateY(Math.PI / 2);
      const bladeGeo = new THREE.BoxGeometry(0.028, rimRadius * 0.48, 0.038);
      geometries.push(ringGeo, bladeGeo);
      const ringMesh = new THREE.Mesh(ringGeo, rimMat);
      ringMesh.rotation.y = sign > 0 ? 0 : Math.PI;
      faceGroup.add(ringMesh);
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const bl = new THREE.Mesh(bladeGeo, lipMat);
        bl.position.set(sign * 0.01, Math.cos(ang) * rimRadius * 0.72, Math.sin(ang) * rimRadius * 0.72);
        bl.rotation.x = ang + 0.32;
        faceGroup.add(bl);
      }
    } else if (rimStyle === 'forged_star') {
      // Aggressive wide 5-star forged spokes
      const spokeGeo = new THREE.BoxGeometry(0.034, rimRadius * 0.9, 0.062);
      geometries.push(spokeGeo);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(spokeGeo, rimMat);
        sp.position.set(-sign * 0.01, Math.cos(ang) * rimRadius * 0.48, Math.sin(ang) * rimRadius * 0.48);
        sp.rotation.x = ang;
        faceGroup.add(sp);
      }
    } else {
      // bronze_concave: 7 sharp split motorsport spokes
      const spokeGeo = new THREE.BoxGeometry(0.028, rimRadius * 0.92, 0.032);
      geometries.push(spokeGeo);
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const sp = new THREE.Mesh(spokeGeo, rimMat);
        sp.position.set(-sign * 0.035, Math.cos(ang) * rimRadius * 0.48, Math.sin(ang) * rimRadius * 0.48);
        sp.rotation.x = ang;
        faceGroup.add(sp);
      }
    }

    // Center cap + 5 metallic lug bolts
    const hubGeo = new THREE.CylinderGeometry(rimRadius * 0.24, rimRadius * 0.24, 0.04, 14);
    hubGeo.rotateZ(Math.PI / 2);
    const lugGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.045, 6);
    lugGeo.rotateZ(Math.PI / 2);
    geometries.push(hubGeo, lugGeo);
    const hub = new THREE.Mesh(hubGeo, lipMat);
    faceGroup.add(hub);
    for (let l = 0; l < 5; l++) {
      const a = (l / 5) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, rotorMat);
      lug.position.set(sign * 0.005, Math.cos(a) * rimRadius * 0.14, Math.sin(a) * rimRadius * 0.14);
      faceGroup.add(lug);
    }

    spinGroup.add(faceGroup);
  };

  buildFaceSpokes(width * 0.43, 1);
  buildFaceSpokes(-width * 0.43, -1);

  return { wheelSpinGroup: spinGroup };
}

export function buildVehicle(
  modelId: CarModelId,
  upgrades: CarUpgrades,
  textures: ProceduralTextureSet,
  enableSpotLights: boolean,
): BuiltVehicle {
  const spec = CAR_CATALOG[modelId];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const root = new THREE.Group();
  const chassisPivot = new THREE.Group();
  root.add(chassisPivot);

  const paintMat = createPaintMaterial(upgrades, textures);
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.carbonWeaveMap,
    roughness: 0.34,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.grilleMeshMap,
    roughness: 0.55,
    metalness: 0.35,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.16,
    metalness: 0.95,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1220,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: upgrades.windowTint,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: modelId === 'bmw_m5_cs' ? 0xfacc15 : 0xf8fafc, // M5 CS signature yellow motorsport DRLs!
    emissive: modelId === 'bmw_m5_cs' ? 0xeab308 : 0xe0f2fe,
    emissiveIntensity: 2.0,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.2,
    metalness: 0.92,
  });
  materials.push(
    paintMat,
    carbonMat,
    trimMat,
    chromeMat,
    glassMat,
    headlightMat,
    drlMat,
    taillightMat,
    exhaustMat,
  );

  const L = spec.length;
  const W = spec.width;
  const isSUV = modelId === 'mercedes_g63';
  const isSupercar = modelId === 'lambo_huracan_sto' || modelId === 'porsche_gt3_rs';
  const wheelRadius = isSUV ? 0.43 : 0.36;
  const wheelWidth = isSUV ? 0.32 : 0.28;
  const rideClearance = isSUV ? 0.32 : upgrades.suspensionLevel > 0 ? 0.16 : 0.2;

  // Contact shadow grounding plane
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  materials.push(shadowMat);
  const shadowGeo = new THREE.PlaneGeometry(W * 1.45, L * 1.24);
  shadowGeo.rotateX(-Math.PI / 2);
  geometries.push(shadowGeo);
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  // Neon underglow plane
  const underglowMat = new THREE.MeshBasicMaterial({
    color: upgrades.underglowColor ? new THREE.Color(upgrades.underglowColor) : 0x000000,
    transparent: true,
    opacity: upgrades.underglowColor ? 0.42 : 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  materials.push(underglowMat);
  const ugGeo = new THREE.PlaneGeometry(W * 1.12, L * 0.96);
  ugGeo.rotateX(-Math.PI / 2);
  geometries.push(ugGeo);
  const underglowMesh = new THREE.Mesh(ugGeo, underglowMat);
  underglowMesh.position.y = 0.032;
  underglowMesh.visible = Boolean(upgrades.underglowColor);
  root.add(underglowMesh);

  // Helper to add beveled or box parts cleanly
  const addPart = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    castShadow = true,
  ) => {
    geometries.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    chassisPivot.add(m);
    return m;
  };

  // 1. Primary Lower Hull (Sculpted Extrude side profile for authentic automotive silhouette!)
  const halfL = L * 0.5;
  const bodyH = isSUV ? 0.72 : isSupercar ? 0.48 : 0.56;
  const profile = new THREE.Shape();
  profile.moveTo(-halfL, 0);
  profile.lineTo(halfL, 0);
  profile.lineTo(halfL - 0.06, bodyH * 0.55);
  if (isSUV) {
    profile.lineTo(halfL - 0.14, bodyH);
    profile.lineTo(-halfL + 0.12, bodyH);
  } else if (isSupercar) {
    profile.lineTo(halfL * 0.52, bodyH * 0.82);
    profile.lineTo(halfL * 0.18, bodyH);
    profile.lineTo(-halfL + 0.1, bodyH * 1.05);
  } else {
    // BMW M5 CS / GT-R muscular three-box sedan/coupe beltline
    profile.lineTo(halfL - 0.25, bodyH * 0.84);
    profile.lineTo(halfL * 0.34, bodyH * 0.95);
    profile.lineTo(-halfL + 0.12, bodyH * 1.02);
  }
  profile.lineTo(-halfL, bodyH * 0.7);
  profile.closePath();

  const bodyExtrude = new THREE.ExtrudeGeometry(profile, {
    depth: W - 0.12,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  bodyExtrude.rotateY(Math.PI / 2);
  bodyExtrude.center();
  addPart(bodyExtrude, paintMat, 0, rideClearance + bodyH * 0.5, 0);

  // 2. Articulated Front Hood + Detailed 3D Engine Bay + Rear Trunk Lid
  const hoodHingeZ = L * 0.14;
  const hoodLen = L * 0.34;
  const hoodY = rideClearance + bodyH * 0.91;

  // Detailed 3D Twin-Turbo Engine Bay sitting inside front compartment
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.32 });
  const plenumMat = new THREE.MeshStandardMaterial({ color: 0x111827, map: textures.carbonWeaveMap, roughness: 0.38, metalness: 0.45 });
  const goldBraceMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.22 });
  const radiatorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.3 });
  materials.push(blockMat, plenumMat, goldBraceMat, radiatorMat);

  const bayFloor = new THREE.BoxGeometry(W * 0.72, 0.08, hoodLen * 0.85);
  addPart(bayFloor, blockMat, 0, hoodY - 0.14, hoodHingeZ + hoodLen * 0.45);
  const engPlenum = new THREE.BoxGeometry(W * 0.36, 0.14, hoodLen * 0.48);
  addPart(engPlenum, plenumMat, 0, hoodY - 0.03, hoodHingeZ + hoodLen * 0.46);
  const intakeTube = new THREE.CylinderGeometry(0.05, 0.05, hoodLen * 0.42, 8);
  intakeTube.rotateX(Math.PI / 2);
  addPart(intakeTube, radiatorMat, -0.24, hoodY - 0.04, hoodHingeZ + hoodLen * 0.48);
  addPart(intakeTube.clone(), radiatorMat, 0.24, hoodY - 0.04, hoodHingeZ + hoodLen * 0.48);
  const strutBrace = new THREE.BoxGeometry(W * 0.74, 0.035, 0.05);
  addPart(strutBrace, goldBraceMat, 0, hoodY + 0.02, hoodHingeZ + 0.18);

  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, hoodY, hoodHingeZ);
  chassisPivot.add(hoodPivot);

  const useCarbonHood = upgrades.carbonHood ?? modelId === 'bmw_m5_cs';
  const hoodGeo = new THREE.BoxGeometry(W * 0.78, 0.055, hoodLen);
  geometries.push(hoodGeo);
  const hoodPanel = new THREE.Mesh(hoodGeo, useCarbonHood ? carbonMat : paintMat);
  hoodPanel.position.set(0, 0.03, hoodLen * 0.48);
  hoodPanel.rotation.x = 0.05;
  hoodPivot.add(hoodPanel);

  if (!isSUV && modelId !== 'lambo_huracan_sto') {
    const domeGeo = new THREE.BoxGeometry(W * 0.48, 0.045, hoodLen * 0.82);
    geometries.push(domeGeo);
    const domeMesh = new THREE.Mesh(domeGeo, useCarbonHood ? carbonMat : paintMat);
    domeMesh.position.set(0, 0.065, hoodLen * 0.48);
    hoodPivot.add(domeMesh);
  }

  // Rear Articulated Trunk Deck
  const trunkPivot = new THREE.Group();
  trunkPivot.position.set(0, rideClearance + bodyH * 0.94, -L * 0.29);
  chassisPivot.add(trunkPivot);
  const trunkGeo = new THREE.BoxGeometry(W * 0.74, 0.05, L * 0.19);
  geometries.push(trunkGeo);
  const trunkPanel = new THREE.Mesh(trunkGeo, paintMat);
  trunkPanel.position.set(0, 0.02, -L * 0.095);
  trunkPivot.add(trunkPanel);

  // 3. Cabin Glasshouse + Roofline + Detailed 3D Interior Cockpit
  const cabinL = isSUV ? L * 0.64 : isSupercar ? L * 0.44 : L * 0.48;
  const cabinH = isSUV ? 0.68 : isSupercar ? 0.38 : 0.46;
  const cabinZ = isSUV ? -0.35 : isSupercar ? -0.05 : -0.18;
  const cabinGeo = new THREE.BoxGeometry(W * 0.82, cabinH, cabinL);
  const cabinGlassMesh = addPart(cabinGeo, glassMat, 0, rideClearance + bodyH + cabinH * 0.42, cabinZ);

  // Sloped windshield wedge & rear glass deck
  const windGeo = new THREE.BoxGeometry(W * 0.8, 0.04, cabinL * 0.55);
  const windshieldMat = glassMat.clone();
  materials.push(windshieldMat);
  const windshieldMesh = addPart(
    windGeo,
    windshieldMat,
    0,
    rideClearance + bodyH + cabinH * 0.44,
    cabinZ + cabinL * 0.52,
    isSUV ? 1.15 : 0.52,
    0,
    0,
    false,
  );

  // Roof panel (Carbon roof on M5 CS / GT3 RS!)
  const roofMat = modelId === 'bmw_m5_cs' || modelId === 'porsche_gt3_rs' ? carbonMat : paintMat;
  const roofGeo = new THREE.BoxGeometry(W * 0.78, 0.06, cabinL * 0.92);
  addPart(roofGeo, roofMat, 0, rideClearance + bodyH + cabinH * 0.86, cabinZ - 0.02);

  // Interior Cockpit: Textured Stitched Alcantara Dashboard, Digital Gauge Cluster, GPS Infotainment, Door Panels, Pedals & Steering Wheel
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.leatherStitchMap,
    roughness: 0.62,
    metalness: 0.14,
  });
  const clusterScreenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.gaugeClusterMap,
    emissive: 0xffffff,
    emissiveMap: textures.gaugeClusterMap,
    emissiveIntensity: 1.25,
    roughness: 0.18,
  });
  const infoScreenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.infotainmentMap,
    emissive: 0xffffff,
    emissiveMap: textures.infotainmentMap,
    emissiveIntensity: 1.15,
    roughness: 0.18,
  });
  const wheelStripeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.6,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x101319,
    roughness: 0.92,
  });
  materials.push(dashMat, clusterScreenMat, infoScreenMat, wheelStripeMat, floorMat);

  const dashY = rideClearance + bodyH + 0.04;
  const dashZ = cabinZ + cabinL * 0.34;
  const dashGeo = new THREE.BoxGeometry(W * 0.78, 0.24, 0.36);
  addPart(dashGeo, dashMat, 0, dashY, dashZ, 0, 0, 0, false);

  // Carbon dash inlay trim strip
  const dashTrimGeo = new THREE.BoxGeometry(W * 0.74, 0.055, 0.04);
  addPart(dashTrimGeo, carbonMat, 0, dashY + 0.02, dashZ - 0.18, 0, 0, 0, false);

  // Driver position (left-hand drive: +X in local coords)
  const driverX = W * 0.21;
  const clusterGeo = new THREE.BoxGeometry(0.36, 0.13, 0.04);
  addPart(clusterGeo, clusterScreenMat, driverX, dashY + 0.09, dashZ - 0.165, -0.14, 0, 0, false);

  // Center infotainment GPS screen
  const infoGeo = new THREE.BoxGeometry(0.32, 0.15, 0.04);
  addPart(infoGeo, infoScreenMat, 0, dashY + 0.14, dashZ - 0.145, -0.1, 0, 0, false);

  // Interior Cabin Floor & Aluminum Pedals
  const cabinFloorGeo = new THREE.BoxGeometry(W * 0.78, 0.04, cabinL * 0.88);
  addPart(cabinFloorGeo, floorMat, 0, rideClearance + 0.12, cabinZ - 0.04, 0, 0, 0, false);
  const pedalGeo = new THREE.BoxGeometry(0.05, 0.09, 0.02);
  addPart(pedalGeo, chromeMat, driverX - 0.06, rideClearance + 0.26, dashZ - 0.05, -0.4, 0, 0, false);
  addPart(pedalGeo.clone(), chromeMat, driverX + 0.04, rideClearance + 0.26, dashZ - 0.05, -0.4, 0, 0, false);

  // Sculpted Interior Door Panels + Armrests + Speakers
  const doorPanelGeo = new THREE.BoxGeometry(0.07, 0.36, cabinL * 0.85);
  const armrestGeo = new THREE.BoxGeometry(0.09, 0.06, cabinL * 0.45);
  [-W * 0.39, W * 0.39].forEach((dx) => {
    addPart(doorPanelGeo.clone(), dashMat, dx, rideClearance + bodyH - 0.06, cabinZ, 0, 0, 0, false);
    addPart(armrestGeo.clone(), carbonMat, dx * 0.96, rideClearance + bodyH - 0.08, cabinZ, 0, 0, 0, false);
  });

  // A-pillars & Interior Headliner
  const pillarGeo = new THREE.BoxGeometry(0.065, cabinH * 0.96, 0.08);
  addPart(pillarGeo, dashMat, W * 0.39, rideClearance + bodyH + cabinH * 0.46, cabinZ + cabinL * 0.44, -0.46, 0, 0, false);
  addPart(pillarGeo.clone(), dashMat, -W * 0.39, rideClearance + bodyH + cabinH * 0.46, cabinZ + cabinL * 0.44, -0.46, 0, 0, false);

  // Steering Wheel assembly with Paddle Shifters & M-Sport Stitching
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(driverX, dashY + 0.05, dashZ - 0.28);
  steeringWheel.rotation.x = -0.25;
  chassisPivot.add(steeringWheel);

  const rimRingGeo = new THREE.TorusGeometry(0.155, 0.024, 10, 24);
  geometries.push(rimRingGeo);
  const rimRingMesh = new THREE.Mesh(rimRingGeo, dashMat);
  steeringWheel.add(rimRingMesh);

  const wheelHubGeo = new THREE.BoxGeometry(0.26, 0.042, 0.032);
  const paddleGeo = new THREE.BoxGeometry(0.035, 0.11, 0.015);
  geometries.push(wheelHubGeo, paddleGeo);
  const wheelHubMesh = new THREE.Mesh(wheelHubGeo, carbonMat);
  const leftPaddle = new THREE.Mesh(paddleGeo, wheelStripeMat);
  leftPaddle.position.set(0.11, 0.02, 0.03);
  const rightPaddle = new THREE.Mesh(paddleGeo, wheelStripeMat);
  rightPaddle.position.set(-0.11, 0.02, 0.03);
  steeringWheel.add(wheelHubMesh, leftPaddle, rightPaddle);

  const topStripeGeo = new THREE.BoxGeometry(0.03, 0.045, 0.05);
  geometries.push(topStripeGeo);
  const topStripeMesh = new THREE.Mesh(topStripeGeo, wheelStripeMat);
  topStripeMesh.position.set(0, 0.155, 0);
  steeringWheel.add(topStripeMesh);

  const eyeY = rideClearance + bodyH + cabinH * 0.48;
  const cockpitEyeOffset = new THREE.Vector3(driverX, eyeY, cabinZ + 0.08);
  const dashEyeOffset = new THREE.Vector3(0, dashY + 0.27, dashZ - 0.14);
  const passengerEyeOffset = new THREE.Vector3(-driverX, eyeY, cabinZ + 0.08);
  const rearCabinEyeOffset = new THREE.Vector3(0, eyeY + 0.06, cabinZ - cabinL * 0.34);

  // Center Console & Sport Shifter between front seats
  const consoleGeo = new THREE.BoxGeometry(0.24, 0.16, cabinL * 0.68);
  addPart(consoleGeo, dashMat, 0, dashY - 0.12, cabinZ - 0.04, 0, 0, 0, false);
  const shifterGeo = new THREE.CylinderGeometry(0.018, 0.024, 0.13, 10);
  addPart(shifterGeo, carbonMat, 0, dashY - 0.01, dashZ - 0.24, -0.15, 0, 0, false);
  const shiftKnobGeo = new THREE.SphereGeometry(0.028, 10, 8);
  addPart(shiftKnobGeo, wheelStripeMat, 0, dashY + 0.05, dashZ - 0.25, 0, 0, 0, false);

  // Interior Rearview Mirror mounted to upper windshield
  const rvmGeo = new THREE.BoxGeometry(0.2, 0.055, 0.03);
  addPart(rvmGeo, dashMat, 0, rideClearance + bodyH + cabinH * 0.72, dashZ + 0.06, 0.05, 0, 0, false);

  // Front Sport Bucket Seat Backs & Headrests (leather stitched!)
  const seatBackGeo = new THREE.BoxGeometry(0.38, 0.42, 0.09);
  const headrestGeo = new THREE.BoxGeometry(0.18, 0.13, 0.07);
  [driverX, -driverX].forEach((sx) => {
    addPart(seatBackGeo.clone(), dashMat, sx, rideClearance + bodyH + 0.12, cabinZ - 0.14, -0.18, 0, 0, false);
    addPart(headrestGeo.clone(), carbonMat, sx, rideClearance + bodyH + 0.38, cabinZ - 0.19, -0.1, 0, 0, false);
  });

  // 4. Side Skirts & Flared Wheel Arches (4 fenders)
  const skirtGeo = new THREE.BoxGeometry(W + 0.05, 0.09, L * 0.62);
  addPart(skirtGeo, carbonMat, 0, rideClearance + 0.04, 0);

  const archGeo = new THREE.BoxGeometry(0.12, 0.16, wheelRadius * 2.15);
  const frontZ = L * 0.32;
  const rearZ = -L * 0.32;
  [
    [-W * 0.49, frontZ],
    [W * 0.49, frontZ],
    [-W * 0.49, rearZ],
    [W * 0.49, rearZ],
  ].forEach(([ax, az]) => {
    addPart(archGeo.clone(), paintMat, ax, rideClearance + wheelRadius * 0.82, az);
  });

  // 5. Front Aero Splitter & Signature Grille
  const splitterW = upgrades.aeroKit ? W + 0.08 : W * 0.96;
  const splitterGeo = new THREE.BoxGeometry(splitterW, 0.06, 0.34);
  const frontSplitterMesh = addPart(splitterGeo, carbonMat, 0, rideClearance + 0.02, halfL + 0.06);

  if (modelId === 'bmw_m5_cs') {
    // Signature BMW Twin-Kidney Grilles with bronze-gold/chrome M5 CS surround
    const kidneySurroundMat = new THREE.MeshStandardMaterial({
      color: 0xc89b3c,
      metalness: 0.88,
      roughness: 0.22,
    });
    materials.push(kidneySurroundMat);
    const kidneyGeo = new THREE.BoxGeometry(0.32, 0.24, 0.06);
    addPart(kidneyGeo, kidneySurroundMat, -0.19, rideClearance + 0.31, halfL + 0.02);
    addPart(kidneyGeo.clone(), kidneySurroundMat, 0.19, rideClearance + 0.31, halfL + 0.02);
    const innerGrilleGeo = new THREE.BoxGeometry(0.26, 0.18, 0.07);
    addPart(innerGrilleGeo, trimMat, -0.19, rideClearance + 0.31, halfL + 0.025);
    addPart(innerGrilleGeo.clone(), trimMat, 0.19, rideClearance + 0.31, halfL + 0.025);
  } else {
    const grilleGeo = new THREE.BoxGeometry(W * 0.56, 0.22, 0.06);
    addPart(grilleGeo, trimMat, 0, rideClearance + 0.26, halfL + 0.02);
  }

  // 6. Quad LED Headlights + Angel-Eye DRLs
  const hlGeo = new THREE.BoxGeometry(0.34, 0.11, 0.08);
  const hlY = rideClearance + bodyH * 0.62;
  addPart(hlGeo, headlightMat, -W * 0.34, hlY, halfL - 0.01, 0, 0, 0, false);
  addPart(hlGeo.clone(), headlightMat, W * 0.34, hlY, halfL - 0.01, 0, 0, 0, false);

  const drlGeo = new THREE.BoxGeometry(0.32, 0.03, 0.09);
  addPart(drlGeo, drlMat, -W * 0.34, hlY - 0.06, halfL, 0, 0, 0, false);
  addPart(drlGeo.clone(), drlMat, W * 0.34, hlY - 0.06, halfL, 0, 0, 0, false);

  // Real Headlight SpotLights
  const headlightLeft = new THREE.SpotLight(0xeef6ff, enableSpotLights ? 36 : 0, 52, Math.PI / 5.2, 0.55, 1.4);
  headlightLeft.position.set(-W * 0.34, hlY, halfL + 0.1);
  headlightLeft.target.position.set(-W * 0.2, 0, halfL + 18);
  chassisPivot.add(headlightLeft);
  chassisPivot.add(headlightLeft.target);

  const headlightRight = new THREE.SpotLight(0xeef6ff, enableSpotLights ? 36 : 0, 52, Math.PI / 5.2, 0.55, 1.4);
  headlightRight.position.set(W * 0.34, hlY, halfL + 0.1);
  headlightRight.target.position.set(W * 0.2, 0, halfL + 18);
  chassisPivot.add(headlightRight);
  chassisPivot.add(headlightRight.target);

  // 7. LED Taillights + Rear Diffuser + Quad Exhausts
  const tlGeo = new THREE.BoxGeometry(0.42, 0.11, 0.07);
  const tlY = rideClearance + bodyH * 0.68;
  addPart(tlGeo, taillightMat, -W * 0.33, tlY, -halfL - 0.01, 0, 0, 0, false);
  addPart(tlGeo.clone(), taillightMat, W * 0.33, tlY, -halfL - 0.01, 0, 0, 0, false);

  const diffGeo = new THREE.BoxGeometry(W * 0.88, 0.16, 0.16);
  addPart(diffGeo, carbonMat, 0, rideClearance + 0.08, -halfL - 0.02);

  // Quad / Dual Titanium Silencers + Burnt Tip Collars + Multi-Layer Engine Fire Blast Cones
  const exLevel = upgrades.exhaustLevel ?? (modelId === 'bmw_m5_cs' ? 1 : 0);
  const tipRadius = exLevel === 2 ? 0.072 : exLevel === 1 ? 0.06 : 0.052;
  const exGeo = new THREE.CylinderGeometry(tipRadius, tipRadius, 0.24, 14);
  exGeo.rotateX(Math.PI / 2);
  const tipRingGeo = new THREE.TorusGeometry(tipRadius * 0.96, 0.012, 8, 16);
  const burntTipMat = new THREE.MeshStandardMaterial({
    color: exLevel >= 1 ? 0x60a5fa : 0x94a3b8,
    emissive: exLevel === 2 ? 0x3b0764 : 0x000000,
    emissiveIntensity: 0.45,
    metalness: 0.94,
    roughness: 0.16,
  });
  materials.push(burntTipMat);
  geometries.push(tipRingGeo);

  const exhaustPositions =
    exLevel === 0
      ? [-W * 0.3, W * 0.3]
      : [-W * 0.35, -W * 0.24, W * 0.24, W * 0.35];

  const flameChoice = upgrades.exhaustFlameColor ?? 'amber';
  const outerFlameHex =
    flameChoice === 'blue' ? 0x38bdf8 : flameChoice === 'violet' ? 0xa855f7 : 0xf97316;
  const innerCoreHex =
    flameChoice === 'blue' ? 0xe0f2fe : flameChoice === 'violet' ? 0xf5d0fe : 0xfef08a;

  const outerFlameGeo = new THREE.ConeGeometry(tipRadius * 1.45, 0.85, 10);
  outerFlameGeo.rotateX(-Math.PI / 2);
  outerFlameGeo.translate(0, 0, -0.42);
  const innerFlameGeo = new THREE.ConeGeometry(tipRadius * 0.82, 0.48, 8);
  innerFlameGeo.rotateX(-Math.PI / 2);
  innerFlameGeo.translate(0, 0, -0.24);
  geometries.push(outerFlameGeo, innerFlameGeo);

  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: outerFlameHex,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: innerCoreHex,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(outerFlameMat, innerFlameMat);

  const exhaustFlames: THREE.Group[] = [];
  const exhaustTipOffsets: THREE.Vector3[] = [];
  const exY = rideClearance + 0.095;
  const exZ = -halfL - 0.11;

  exhaustPositions.forEach((ex) => {
    addPart(exGeo.clone(), exhaustMat, ex, exY, exZ, 0, 0, 0, false);
    const tipRing = new THREE.Mesh(tipRingGeo, burntTipMat);
    tipRing.position.set(ex, exY, exZ - 0.11);
    chassisPivot.add(tipRing);

    const flameGroup = new THREE.Group();
    flameGroup.position.set(ex, exY, exZ - 0.12);
    const fOuter = new THREE.Mesh(outerFlameGeo, outerFlameMat);
    const fInner = new THREE.Mesh(innerFlameGeo, innerFlameMat);
    flameGroup.add(fOuter, fInner);
    flameGroup.visible = false;
    chassisPivot.add(flameGroup);
    exhaustFlames.push(flameGroup);
    exhaustTipOffsets.push(new THREE.Vector3(ex, exY, exZ - 0.14));
  });

  // Nitro flame cones (hidden unless boosting)
  const flameGeo = new THREE.ConeGeometry(0.11, 0.72, 10);
  flameGeo.rotateX(-Math.PI / 2);
  geometries.push(flameGeo);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(flameMat);
  const nitroLeft = new THREE.Mesh(flameGeo, flameMat);
  nitroLeft.position.set(-W * 0.29, exY, -halfL - 0.45);
  nitroLeft.visible = false;
  chassisPivot.add(nitroLeft);

  const nitroRight = new THREE.Mesh(flameGeo, flameMat);
  nitroRight.position.set(W * 0.29, exY, -halfL - 0.45);
  nitroRight.visible = false;
  chassisPivot.add(nitroRight);

  // 8. Rear Spoiler / GT Aero Wing
  const wingGroup = new THREE.Group();
  chassisPivot.add(wingGroup);
  if (upgrades.aeroKit || modelId === 'porsche_gt3_rs' || modelId === 'lambo_huracan_sto' || modelId === 'nissan_gtr_nismo') {
    const wingY = rideClearance + bodyH + (upgrades.aeroKit ? 0.24 : 0.18);
    const wingGeo = new THREE.BoxGeometry(W * 0.94, 0.045, 0.26);
    geometries.push(wingGeo);
    const wMain = new THREE.Mesh(wingGeo, carbonMat);
    wMain.position.set(0, wingY, -halfL + 0.12);
    wMain.rotation.x = -0.08;
    const strutGeo = new THREE.BoxGeometry(0.04, 0.22, 0.12);
    geometries.push(strutGeo);
    const sL = new THREE.Mesh(strutGeo, carbonMat);
    sL.position.set(-W * 0.28, wingY - 0.11, -halfL + 0.14);
    const sR = new THREE.Mesh(strutGeo, carbonMat);
    sR.position.set(W * 0.28, wingY - 0.11, -halfL + 0.14);
    wingGroup.add(wMain, sL, sR);
  } else {
    // Subtle M5 CS carbon lip spoiler
    const lipGeo = new THREE.BoxGeometry(W * 0.82, 0.055, 0.12);
    geometries.push(lipGeo);
    const lip = new THREE.Mesh(lipGeo, carbonMat);
    lip.position.set(0, rideClearance + bodyH * 1.03, -halfL + 0.08);
    wingGroup.add(lip);
  }

  // 9. Side Mirrors
  const mirrorGeo = new THREE.BoxGeometry(0.18, 0.09, 0.12);
  const leftMirrorMesh = addPart(mirrorGeo, carbonMat, W * 0.51, rideClearance + bodyH + 0.08, cabinZ + cabinL * 0.36);
  const rightMirrorMesh = addPart(mirrorGeo.clone(), carbonMat, -W * 0.51, rideClearance + bodyH + 0.08, cabinZ + cabinL * 0.36);

  const damageableParts: DetachablePart[] = [
    { key: 'leftMirror', label: 'Left Side Mirror', mesh: leftMirrorMesh, thresholdHp: 84, detached: false },
    { key: 'frontSplitter', label: 'Front Carbon Splitter', mesh: frontSplitterMesh, thresholdHp: 66, detached: false },
    { key: 'rightMirror', label: 'Right Side Mirror', mesh: rightMirrorMesh, thresholdHp: 52, detached: false },
    { key: 'rearWing', label: 'Rear Aero Spoiler', mesh: wingGroup, thresholdHp: 38, detached: false },
    { key: 'trunk', label: 'Rear Trunk Lid', mesh: trunkPivot, thresholdHp: 24, detached: false },
    { key: 'hood', label: 'Front Carbon Hood', mesh: hoodPivot, thresholdHp: 14, detached: false },
  ];

  // 10. 4 Wheel Assemblies (Grounded at y = wheelRadius so bottom sits at y = 0!)
  const caliperColor = upgrades.brakesLevel > 0 ? '#ef4444' : '#eab308';
  const trackHalfW = W * 0.47;

  const frontLeftSteer = new THREE.Group();
  frontLeftSteer.position.set(trackHalfW, wheelRadius, frontZ);
  root.add(frontLeftSteer);

  const frontRightSteer = new THREE.Group();
  frontRightSteer.position.set(-trackHalfW, wheelRadius, frontZ);
  root.add(frontRightSteer);

  const rearLeftMount = new THREE.Group();
  rearLeftMount.position.set(trackHalfW, wheelRadius, rearZ);
  root.add(rearLeftMount);

  const rearRightMount = new THREE.Group();
  rearRightMount.position.set(-trackHalfW, wheelRadius, rearZ);
  root.add(rearRightMount);

  const fl = createWheelAssembly(wheelRadius, wheelWidth, upgrades.rimStyle, upgrades.rimColor, caliperColor, textures.tireTreadMap, geometries, materials);
  const fr = createWheelAssembly(wheelRadius, wheelWidth, upgrades.rimStyle, upgrades.rimColor, caliperColor, textures.tireTreadMap, geometries, materials);
  const rl = createWheelAssembly(wheelRadius, wheelWidth, upgrades.rimStyle, upgrades.rimColor, caliperColor, textures.tireTreadMap, geometries, materials);
  const rr = createWheelAssembly(wheelRadius, wheelWidth, upgrades.rimStyle, upgrades.rimColor, caliperColor, textures.tireTreadMap, geometries, materials);

  frontLeftSteer.add(fl.wheelSpinGroup);
  frontRightSteer.add(fr.wheelSpinGroup);
  rearLeftMount.add(rl.wheelSpinGroup);
  rearRightMount.add(rr.wheelSpinGroup);

  const wheelMeshes = [fl.wheelSpinGroup, fr.wheelSpinGroup, rl.wheelSpinGroup, rr.wheelSpinGroup];

  return {
    root,
    chassisPivot,
    frontLeftSteer,
    frontRightSteer,
    wheelMeshes,
    headlightLeft,
    headlightRight,
    headlightMat,
    taillightMat,
    nitroLeft,
    nitroRight,
    exhaustFlames,
    exhaustTipOffsets,
    underglowMesh,
    steeringWheel,
    hoodPivot,
    trunkPivot,
    cabinGlassMesh,
    windshieldMesh,
    damageableParts,
    cockpitEyeOffset,
    dashEyeOffset,
    passengerEyeOffset,
    rearCabinEyeOffset,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
