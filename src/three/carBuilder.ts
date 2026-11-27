import * as THREE from 'three';
import { CarModelId, CarUpgrades } from '../types/game';
import { CAR_CATALOG } from '../data/catalog';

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
  underglowMesh: THREE.Mesh;
  steeringWheel: THREE.Group;
  cabinGlassMesh: THREE.Mesh;
  windshieldMesh: THREE.Mesh;
  cockpitEyeOffset: THREE.Vector3;
  dashEyeOffset: THREE.Vector3;
  passengerEyeOffset: THREE.Vector3;
  rearCabinEyeOffset: THREE.Vector3;
  dispose: () => void;
}

function createPaintMaterial(upgrades: CarUpgrades): THREE.MeshPhysicalMaterial {
  const isMatte = upgrades.paintFinish === 'matte';
  const isPearl = upgrades.paintFinish === 'pearl';
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(upgrades.paintColor),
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
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): { wheelSpinGroup: THREE.Group } {
  const spinGroup = new THREE.Group();

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.85,
    metalness: 0.08,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(rimColorHex),
    roughness: 0.22,
    metalness: 0.9,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.35,
    metalness: 0.85,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(caliperColorHex),
    roughness: 0.3,
    metalness: 0.5,
  });
  materials.push(tireMat, rimMat, rotorMat, caliperMat);

  // Tire outer cylinder
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  geometries.push(tireGeo);
  const tireMesh = new THREE.Mesh(tireGeo, tireMat);
  tireMesh.castShadow = true;
  spinGroup.add(tireMesh);

  // Rim barrel
  const rimRadius = radius * 0.67;
  const barrelGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.86, 20);
  barrelGeo.rotateZ(Math.PI / 2);
  geometries.push(barrelGeo);
  const barrelMesh = new THREE.Mesh(barrelGeo, rimMat);
  spinGroup.add(barrelMesh);

  // Brake rotor disc
  const rotorGeo = new THREE.CylinderGeometry(rimRadius * 0.78, rimRadius * 0.78, 0.04, 18);
  rotorGeo.rotateZ(Math.PI / 2);
  geometries.push(rotorGeo);
  const rotorMesh = new THREE.Mesh(rotorGeo, rotorMat);
  spinGroup.add(rotorMesh);

  // Brake caliper (visual accent)
  const calGeo = new THREE.BoxGeometry(0.09, rimRadius * 0.55, rimRadius * 0.35);
  geometries.push(calGeo);
  const calMesh = new THREE.Mesh(calGeo, caliperMat);
  calMesh.position.set(0, rimRadius * 0.32, rimRadius * 0.32);
  spinGroup.add(calMesh);

  // Spokes based on selected Rim Style
  const spokeCount =
    rimStyle === 'm_sport' ? 5 : rimStyle === 'mesh' ? 8 : rimStyle === 'deep_dish' ? 6 : 12;
  const spokeGeo = new THREE.BoxGeometry(0.035, rimRadius * 1.82, rimStyle === 'turbofan' ? 0.08 : 0.045);
  geometries.push(spokeGeo);

  for (let i = 0; i < spokeCount; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (i / spokeCount) * Math.PI;
    spoke.position.x = width * 0.42;
    spinGroup.add(spoke);

    const spokeInner = spoke.clone();
    spokeInner.position.x = -width * 0.42;
    spinGroup.add(spokeInner);
  }

  // Center hub cap
  const hubGeo = new THREE.CylinderGeometry(rimRadius * 0.22, rimRadius * 0.22, width * 0.92, 12);
  hubGeo.rotateZ(Math.PI / 2);
  geometries.push(hubGeo);
  const hubMesh = new THREE.Mesh(hubGeo, rimMat);
  spinGroup.add(hubMesh);

  return { wheelSpinGroup: spinGroup };
}

export function buildVehicle(
  modelId: CarModelId,
  upgrades: CarUpgrades,
  contactShadowMap: THREE.Texture,
  enableSpotLights: boolean,
): BuiltVehicle {
  const spec = CAR_CATALOG[modelId];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const root = new THREE.Group();
  const chassisPivot = new THREE.Group();
  root.add(chassisPivot);

  const paintMat = createPaintMaterial(upgrades);
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x171a20,
    roughness: 0.36,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0f1116,
    roughness: 0.6,
    metalness: 0.3,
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
    map: contactShadowMap,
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

  // 2. Sculpted Hood Power Dome (signature BMW M5 CS / Muscle hood)
  if (!isSUV && modelId !== 'lambo_huracan_sto') {
    const domeGeo = new THREE.BoxGeometry(W * 0.54, 0.08, L * 0.34);
    addPart(
      domeGeo,
      modelId === 'bmw_m5_cs' ? carbonMat : paintMat,
      0,
      rideClearance + bodyH * 0.93,
      L * 0.26,
      0.06,
      0,
      0,
    );
  }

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

  // Interior Cockpit: Dashboard, Glowing Gauge Cluster, Center Infotainment, A-Pillars & Steering Wheel
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0x11141a,
    roughness: 0.7,
    metalness: 0.15,
  });
  const clusterScreenMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const infoScreenMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const wheelStripeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.6,
  });
  materials.push(dashMat, clusterScreenMat, infoScreenMat, wheelStripeMat);

  const dashY = rideClearance + bodyH + 0.04;
  const dashZ = cabinZ + cabinL * 0.34;
  const dashGeo = new THREE.BoxGeometry(W * 0.76, 0.24, 0.34);
  addPart(dashGeo, dashMat, 0, dashY, dashZ, 0, 0, 0, false);

  // Driver position (left-hand drive: +X in local right-handed coords when facing +Z)
  const driverX = W * 0.21;
  const clusterGeo = new THREE.BoxGeometry(0.32, 0.12, 0.04);
  addPart(clusterGeo, clusterScreenMat, driverX, dashY + 0.08, dashZ - 0.16, -0.15, 0, 0, false);

  // Center infotainment screen
  const infoGeo = new THREE.BoxGeometry(0.28, 0.14, 0.04);
  addPart(infoGeo, infoScreenMat, 0, dashY + 0.14, dashZ - 0.14, -0.1, 0, 0, false);

  // A-pillars framing the windshield view
  const pillarGeo = new THREE.BoxGeometry(0.06, cabinH * 0.96, 0.08);
  addPart(pillarGeo, dashMat, W * 0.39, rideClearance + bodyH + cabinH * 0.46, cabinZ + cabinL * 0.44, -0.46, 0, 0, false);
  addPart(pillarGeo.clone(), dashMat, -W * 0.39, rideClearance + bodyH + cabinH * 0.46, cabinZ + cabinL * 0.44, -0.46, 0, 0, false);

  // Steering Wheel assembly (rotates dynamically with steering!)
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(driverX, dashY + 0.05, dashZ - 0.28);
  steeringWheel.rotation.x = -0.25;
  chassisPivot.add(steeringWheel);

  const rimRingGeo = new THREE.TorusGeometry(0.155, 0.022, 10, 24);
  geometries.push(rimRingGeo);
  const rimRingMesh = new THREE.Mesh(rimRingGeo, dashMat);
  steeringWheel.add(rimRingMesh);

  const wheelHubGeo = new THREE.BoxGeometry(0.26, 0.04, 0.03);
  geometries.push(wheelHubGeo);
  const wheelHubMesh = new THREE.Mesh(wheelHubGeo, carbonMat);
  steeringWheel.add(wheelHubMesh);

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

  // Front Sport Bucket Seat Backs & Headrests (placed behind front eye positions for Backseat/Passenger views)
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
  addPart(splitterGeo, carbonMat, 0, rideClearance + 0.02, halfL + 0.06);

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

  // Quad Titanium Exhausts
  const exGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.18, 12);
  exGeo.rotateX(Math.PI / 2);
  [-W * 0.34, -W * 0.24, W * 0.24, W * 0.34].forEach((ex) => {
    addPart(exGeo.clone(), exhaustMat, ex, rideClearance + 0.09, -halfL - 0.09, 0, 0, 0, false);
  });

  // Nitro flame cones (hidden unless boosting)
  const flameGeo = new THREE.ConeGeometry(0.11, 0.65, 10);
  flameGeo.rotateX(-Math.PI / 2);
  geometries.push(flameGeo);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
  });
  materials.push(flameMat);
  const nitroLeft = new THREE.Mesh(flameGeo, flameMat);
  nitroLeft.position.set(-W * 0.29, rideClearance + 0.09, -halfL - 0.42);
  nitroLeft.visible = false;
  chassisPivot.add(nitroLeft);

  const nitroRight = new THREE.Mesh(flameGeo, flameMat);
  nitroRight.position.set(W * 0.29, rideClearance + 0.09, -halfL - 0.42);
  nitroRight.visible = false;
  chassisPivot.add(nitroRight);

  // 8. Rear Spoiler / GT Aero Wing
  if (upgrades.aeroKit || modelId === 'porsche_gt3_rs' || modelId === 'lambo_huracan_sto' || modelId === 'nissan_gtr_nismo') {
    const wingY = rideClearance + bodyH + (upgrades.aeroKit ? 0.24 : 0.18);
    const wingGeo = new THREE.BoxGeometry(W * 0.94, 0.045, 0.26);
    addPart(wingGeo, carbonMat, 0, wingY, -halfL + 0.12, -0.08, 0, 0);
    const strutGeo = new THREE.BoxGeometry(0.04, 0.22, 0.12);
    addPart(strutGeo, carbonMat, -W * 0.28, wingY - 0.11, -halfL + 0.14);
    addPart(strutGeo.clone(), carbonMat, W * 0.28, wingY - 0.11, -halfL + 0.14);
  } else {
    // Subtle M5 CS carbon lip spoiler
    const lipGeo = new THREE.BoxGeometry(W * 0.82, 0.055, 0.12);
    addPart(lipGeo, carbonMat, 0, rideClearance + bodyH * 1.03, -halfL + 0.08);
  }

  // 9. Side Mirrors
  const mirrorGeo = new THREE.BoxGeometry(0.18, 0.09, 0.12);
  addPart(mirrorGeo, carbonMat, -W * 0.51, rideClearance + bodyH + 0.08, cabinZ + cabinL * 0.36);
  addPart(mirrorGeo.clone(), carbonMat, W * 0.51, rideClearance + bodyH + 0.08, cabinZ + cabinL * 0.36);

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

  const fl = createWheelAssembly(wheelRadius, wheelWidth, upgrades.rimStyle, upgrades.rimColor, caliperColor, geometries, materials);
  const fr = createWheelAssembly(wheelRadius, wheelWidth, upgrades.rimStyle, upgrades.rimColor, caliperColor, geometries, materials);
  const rl = createWheelAssembly(wheelRadius, wheelWidth, upgrades.rimStyle, upgrades.rimColor, caliperColor, geometries, materials);
  const rr = createWheelAssembly(wheelRadius, wheelWidth, upgrades.rimStyle, upgrades.rimColor, caliperColor, geometries, materials);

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
    underglowMesh,
    steeringWheel,
    cabinGlassMesh,
    windshieldMesh,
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
