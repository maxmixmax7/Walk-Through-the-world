import * as THREE from 'three';
import { InteriorId } from '../types/game';
import { ProceduralTextureSet } from './textures';
import { ColliderBox } from './cityBuilder';

export const INTERIOR_ORIGIN_X = 2400;
export const INTERIOR_ORIGIN_Z = 2400;

export interface InteriorInteractSpot {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  z: number;
  radius: number;
  action:
    | 'exit'
    | 'open_garage'
    | 'open_dealership'
    | 'open_character'
    | 'heal_clear_wanted'
    | 'rest_house'
    | 'drink_cooler'
    | 'eat_kitchen';
}

export interface BuiltInterior {
  root: THREE.Group;
  spawnX: number;
  spawnZ: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: ColliderBox[];
  interactSpots: InteriorInteractSpot[];
  dispose: () => void;
}

export function buildInteriorStage(
  interiorId: InteriorId,
  textures: ProceduralTextureSet,
): BuiltInterior {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const colliders: ColliderBox[] = [];
  const interactSpots: InteriorInteractSpot[] = [];

  const ox = INTERIOR_ORIGIN_X;
  const oz = INTERIOR_ORIGIN_Z;

  const addBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    lx: number,
    ly: number,
    lz: number,
    collide = false,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(ox + lx, ly, oz + lz);
    mesh.receiveShadow = true;
    root.add(mesh);
    if (collide) {
      colliders.push({
        minX: ox + lx - w * 0.5,
        maxX: ox + lx + w * 0.5,
        minZ: oz + lz - d * 0.5,
        maxZ: oz + lz + d * 0.5,
        height: h,
      });
    }
    return mesh;
  };

  // Dedicated bright interior lighting
  const amb = new THREE.PointLight(0xfff7ed, 95, 36, 1.4);
  amb.position.set(ox, 4.4, oz);
  const fill = new THREE.PointLight(0xe0f2fe, 55, 32, 1.5);
  fill.position.set(ox - 5, 4.0, oz - 5);
  root.add(amb, fill);

  const halfW = interiorId === 'house' ? 9 : 12;
  const halfD = interiorId === 'house' ? 8 : 11;
  const wallH = 4.8;

  const floorColors: Record<InteriorId, number> = {
    hospital: 0xdbeafe,
    house: 0x78492a,
    garage: 0x1f2937,
    dealership: 0x111827,
  };
  const wallColors: Record<InteriorId, number> = {
    hospital: 0xf1f5f9,
    house: 0xe7dfd3,
    garage: 0x334155,
    dealership: 0x1e293b,
  };

  const floorMat = new THREE.MeshStandardMaterial({
    color: floorColors[interiorId],
    roughness: interiorId === 'dealership' ? 0.16 : 0.45,
    metalness: interiorId === 'dealership' ? 0.45 : 0.08,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallColors[interiorId],
    roughness: 0.72,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.65,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.25,
  });
  const fabricMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    map: textures.fabricMap,
    roughness: 0.85,
  });
  const exitGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.8,
  });
  materials.push(floorMat, wallMat, woodMat, metalMat, fabricMat, exitGlowMat);

  // Room shell: Floor, Ceiling, 4 Walls
  addBox(halfW * 2, 0.2, halfD * 2, floorMat, 0, -0.1, 0, false);
  addBox(halfW * 2, 0.2, halfD * 2, wallMat, 0, wallH + 0.1, 0, false);
  addBox(halfW * 2, wallH, 0.4, wallMat, 0, wallH * 0.5, -halfD, false);
  addBox(halfW * 2, wallH, 0.4, wallMat, 0, wallH * 0.5, halfD, false);
  addBox(0.4, wallH, halfD * 2, wallMat, -halfW, wallH * 0.5, 0, false);
  addBox(0.4, wallH, halfD * 2, wallMat, halfW, wallH * 0.5, 0, false);

  // Exit Door on South Wall (+Z)
  addBox(2.4, 2.7, 0.25, exitGlowMat, 0, 1.35, halfD - 0.25, false);
  interactSpots.push({
    id: 'interior_exit_door',
    label: 'Exit Building Door',
    sublabel: 'Step back outside to the city street',
    x: ox,
    z: oz + halfD - 1.4,
    radius: 2.5,
    action: 'exit',
  });

  // Reusable Blue-Jug Water Cooler inside every building interior
  const jugMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  const dispenserMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  materials.push(jugMat, dispenserMat);
  const coolerLx = -halfW + 1.4;
  const coolerLz = halfD - 3.2;
  addBox(0.55, 1.05, 0.55, dispenserMat, coolerLx, 0.52, coolerLz, true);
  addBox(0.42, 0.52, 0.42, jugMat, coolerLx, 1.32, coolerLz, false);
  interactSpots.push({
    id: 'interior_water_cooler',
    label: 'Office Water Cooler',
    sublabel: 'Drink Free Chilled Water (+45% Thirst)',
    x: ox + coolerLx + 1.1,
    z: oz + coolerLz,
    radius: 2.3,
    action: 'drink_cooler',
  });

  if (interiorId === 'hospital') {
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.4,
    });
    const bedMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 1.5,
    });
    materials.push(redMat, bedMat, screenMat);

    // Reception Desk & Glowing Red Cross
    addBox(5.2, 1.1, 1.3, metalMat, 0, 0.55, -2.5, true);
    addBox(1.8, 0.5, 0.15, redMat, 0, 2.8, -halfD + 0.35, false);
    addBox(0.5, 1.8, 0.15, redMat, 0, 2.8, -halfD + 0.35, false);

    // 3 ER Hospital Beds + Medical Monitors
    [-6.5, 0, 6.5].forEach((bx) => {
      addBox(1.4, 0.72, 2.6, bedMat, bx, 0.36, -7.2, true);
      addBox(0.45, 0.4, 0.25, screenMat, bx + 1.0, 1.35, -8.2, false);
    });

    // Waiting Room Chairs
    [-7, -5.2, 5.2, 7].forEach((cx) => {
      addBox(0.85, 0.5, 0.85, fabricMat, cx, 0.25, 4.5, true);
    });

    interactSpots.push({
      id: 'hospital_desk_heal',
      label: 'St. Jude Triage Desk',
      sublabel: 'Full Medical Checkup, Sprint Restore & Clear Police Heat',
      x: ox,
      z: oz - 0.8,
      radius: 3.0,
      action: 'heal_clear_wanted',
    });
  } else if (interiorId === 'house') {
    const tvMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.4,
    });
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 });
    materials.push(tvMat, bedMat);

    // Living Room Sofa, Coffee Table & Big TV
    addBox(3.6, 0.85, 1.2, fabricMat, -3.5, 0.42, 0.5, true);
    addBox(1.8, 0.45, 1.0, woodMat, -3.5, 0.22, -1.6, true);
    addBox(2.8, 1.5, 0.15, tvMat, -3.5, 1.8, -halfD + 0.45, false);

    // Kitchen Counter
    addBox(4.0, 1.0, 1.2, woodMat, 4.5, 0.5, -halfD + 1.1, true);

    // Bed & Wardrobe Closet
    addBox(2.4, 0.65, 3.0, bedMat, 5.2, 0.32, 2.2, true);
    addBox(1.8, 2.4, 0.9, woodMat, 7.6, 1.2, -1.0, true);

    interactSpots.push(
      {
        id: 'house_sofa_rest',
        label: 'Oakwood Safehouse Couch',
        sublabel: 'Rest, Stash Heat & Clear Wanted Level',
        x: ox - 3.5,
        z: oz + 2.0,
        radius: 2.6,
        action: 'rest_house',
      },
      {
        id: 'house_wardrobe',
        label: 'Walk-In Wardrobe Mirror',
        sublabel: 'Change Character Name, Hair & Outfit',
        x: ox + 6.4,
        z: oz - 1.0,
        radius: 2.6,
        action: 'open_character',
      },
      {
        id: 'house_kitchen_snack',
        label: 'Home Kitchen & Fridge',
        sublabel: 'Eat Fresh Meal & Hydrate (+60% Hunger & Thirst)',
        x: ox + 4.5,
        z: oz - halfD + 2.5,
        radius: 2.6,
        action: 'eat_kitchen',
      },
    );
  } else if (interiorId === 'garage') {
    const toolMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 });
    const liftMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.3 });
    materials.push(toolMat, liftMat);

    // Hydraulic Lift Posts & Carbon Tool Chests
    [-2.4, 2.4].forEach((lx) => {
      addBox(0.45, 3.4, 0.45, liftMat, lx, 1.7, -2.5, true);
    });
    addBox(3.4, 1.1, 1.0, toolMat, -7.5, 0.55, -7.5, true);
    addBox(3.4, 1.1, 1.0, toolMat, 7.5, 0.55, -7.5, true);
    addBox(2.2, 1.2, 1.2, metalMat, 0, 0.6, -7.8, true);

    interactSpots.push({
      id: 'garage_tuning_bay',
      label: 'M-Sport Tuning Terminal',
      sublabel: 'Open Custom Garage (Upgrades, Paint, Rims)',
      x: ox,
      z: oz - 6.2,
      radius: 3.2,
      action: 'open_garage',
    });
  } else {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.7,
      metalness: 0.7,
      roughness: 0.25,
    });
    materials.push(goldMat);

    // Center Car Display Plinth + Sales Desk
    addBox(5.8, 0.35, 7.4, goldMat, 0, 0.17, -1.5, true);
    addBox(3.4, 1.0, 1.2, woodMat, -6.5, 0.5, -7.2, true);

    interactSpots.push({
      id: 'dealership_sales_desk',
      label: 'Apex Exotic Sales Desk',
      sublabel: 'Buy Supercars or Sell Your Vehicles',
      x: ox - 6.5,
      z: oz - 5.4,
      radius: 3.2,
      action: 'open_dealership',
    });
  }

  return {
    root,
    spawnX: ox,
    spawnZ: oz + halfD - 2.6,
    bounds: {
      minX: ox - halfW + 0.8,
      maxX: ox + halfW - 0.8,
      minZ: oz - halfD + 0.8,
      maxZ: oz + halfD - 0.8,
    },
    colliders,
    interactSpots,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
