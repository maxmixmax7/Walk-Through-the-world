import * as THREE from 'three';
import { CharacterConfig } from '../types/game';
import { ProceduralTextureSet } from './textures';

export interface BuiltCharacter {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  animateStride: (speed: number, time: number, isGrounded: boolean) => void;
  dispose: () => void;
}

export function buildCharacter(
  config: CharacterConfig,
  textures: ProceduralTextureSet,
  irisHex = '#2563eb',
): BuiltCharacter {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinColor = new THREE.Color(config.skinTone);
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.65,
    metalness: 0.04,
  });
  const faceTex = textures.createFaceTexture(config.skinTone, irisHex);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.jacketColor),
    map: textures.fabricMap,
    roughness: config.jacketStyle === 'leather' ? 0.34 : config.jacketStyle === 'racing' ? 0.28 : 0.78,
    metalness: config.jacketStyle === 'leather' ? 0.16 : 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.pantsColor),
    map: textures.fabricMap,
    roughness: 0.84,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.shoeColor),
    roughness: 0.5,
    metalness: 0.08,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.headwearColor),
    map: textures.hairMap,
    roughness: config.headwear === 'helmet' ? 0.18 : 0.72,
    metalness: config.headwear === 'helmet' ? 0.45 : 0.06,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: config.eyewear === 'visor' ? 0x0ea5e9 : 0x090d16,
    roughness: 0.1,
    metalness: 0.75,
    clearcoat: 1.0,
    transparent: true,
    opacity: config.eyewear === 'visor' ? 0.82 : 0.88,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  materials.push(skinMat, faceMat, jacketMat, pantsMat, shoeMat, hairMat, visorMat, shadowMat);

  // Contact shadow
  const shadowGeo = new THREE.PlaneGeometry(0.92, 0.92);
  shadowGeo.rotateX(-Math.PI / 2);
  geometries.push(shadowGeo);
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  // 1. Torso Jacket (y: 0.85 .. 1.42)
  const torsoGeo = new THREE.BoxGeometry(0.46, 0.58, 0.25);
  geometries.push(torsoGeo);
  const torso = new THREE.Mesh(torsoGeo, jacketMat);
  torso.position.set(0, 1.13, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const accentMat = new THREE.MeshStandardMaterial({
    color: config.jacketStyle === 'racing' ? 0xf59e0b : 0x0f172a,
    roughness: 0.45,
  });
  materials.push(accentMat);
  const collarGeo = new THREE.BoxGeometry(0.24, 0.08, 0.27);
  geometries.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, accentMat);
  collar.position.set(0, 1.42, 0.01);
  bodyGroup.add(collar);

  if (config.hasBackpack) {
    const packGeo = new THREE.BoxGeometry(0.36, 0.44, 0.16);
    geometries.push(packGeo);
    const pack = new THREE.Mesh(packGeo, accentMat);
    pack.position.set(0, 1.14, -0.19);
    pack.castShadow = true;
    bodyGroup.add(pack);
  }

  // 2. Textured Head + Facial Features (+Z front face uses faceMat, sides/back/top/bottom use skinMat)
  const headGeo = new THREE.BoxGeometry(0.24, 0.26, 0.24);
  geometries.push(headGeo);
  const headMaterials = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
  const head = new THREE.Mesh(headGeo, headMaterials);
  head.position.set(0, 1.58, 0);
  head.castShadow = true;
  bodyGroup.add(head);

  // Subtle 3D Nose & Ears for silhouette realism
  const noseGeo = new THREE.BoxGeometry(0.036, 0.055, 0.035);
  const earGeo = new THREE.BoxGeometry(0.03, 0.075, 0.045);
  geometries.push(noseGeo, earGeo);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, 1.57, 0.128);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.13, 1.58, -0.01);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.13, 1.58, -0.01);
  bodyGroup.add(nose, leftEar, rightEar);

  // Layered Hair & Headwear
  if (config.headwear === 'fade') {
    const hairTopGeo = new THREE.BoxGeometry(0.258, 0.085, 0.258);
    const hairBackGeo = new THREE.BoxGeometry(0.255, 0.17, 0.08);
    const sideBurnGeo = new THREE.BoxGeometry(0.025, 0.11, 0.12);
    const hairFrontLockGeo = new THREE.BoxGeometry(0.22, 0.045, 0.06);
    geometries.push(hairTopGeo, hairBackGeo, sideBurnGeo, hairFrontLockGeo);

    const hairTop = new THREE.Mesh(hairTopGeo, hairMat);
    hairTop.position.set(0, 1.72, -0.005);
    const hairBack = new THREE.Mesh(hairBackGeo, hairMat);
    hairBack.position.set(0, 1.62, -0.1);
    const sbL = new THREE.Mesh(sideBurnGeo, hairMat);
    sbL.position.set(-0.12, 1.65, -0.03);
    const sbR = new THREE.Mesh(sideBurnGeo, hairMat);
    sbR.position.set(0.12, 1.65, -0.03);
    const frontLock = new THREE.Mesh(hairFrontLockGeo, hairMat);
    frontLock.position.set(0, 1.7, 0.11);
    bodyGroup.add(hairTop, hairBack, sbL, sbR, frontLock);
  } else if (config.headwear === 'cap') {
    const capGeo = new THREE.BoxGeometry(0.265, 0.1, 0.265);
    const brimGeo = new THREE.BoxGeometry(0.24, 0.03, 0.16);
    const hairBackGeo = new THREE.BoxGeometry(0.25, 0.12, 0.08);
    geometries.push(capGeo, brimGeo, hairBackGeo);
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.position.set(0, 1.72, 0);
    const brim = new THREE.Mesh(brimGeo, hairMat);
    brim.position.set(0, 1.67, 0.17);
    const hairBack = new THREE.Mesh(hairBackGeo, hairMat);
    hairBack.position.set(0, 1.6, -0.1);
    bodyGroup.add(cap, brim, hairBack);
  } else if (config.headwear === 'beanie') {
    const beanieGeo = new THREE.CylinderGeometry(0.125, 0.145, 0.16, 12);
    geometries.push(beanieGeo);
    const beanie = new THREE.Mesh(beanieGeo, hairMat);
    beanie.position.set(0, 1.74, 0);
    bodyGroup.add(beanie);
  } else if (config.headwear === 'helmet') {
    const helmetGeo = new THREE.BoxGeometry(0.3, 0.31, 0.31);
    const shieldGeo = new THREE.BoxGeometry(0.27, 0.12, 0.06);
    geometries.push(helmetGeo, shieldGeo);
    const helmet = new THREE.Mesh(helmetGeo, hairMat);
    helmet.position.set(0, 1.6, 0);
    const shield = new THREE.Mesh(shieldGeo, visorMat);
    shield.position.set(0, 1.6, 0.15);
    bodyGroup.add(helmet, shield);
  }

  // Eyewear (when not wearing full helmet)
  if (config.headwear !== 'helmet' && config.eyewear !== 'none') {
    const eyeGeo = new THREE.BoxGeometry(0.23, config.eyewear === 'visor' ? 0.075 : 0.05, 0.04);
    geometries.push(eyeGeo);
    const eyewear = new THREE.Mesh(eyeGeo, visorMat);
    eyewear.position.set(0, 1.605, 0.128);
    bodyGroup.add(eyewear);
  }

  // 3. Articulated Arms (Pivot at shoulder y = 1.38)
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 1.38, 0);
    const sleeveGeo = new THREE.BoxGeometry(0.14, 0.42, 0.15);
    const handGeo = new THREE.BoxGeometry(0.11, 0.12, 0.11);
    geometries.push(sleeveGeo, handGeo);

    const sleeve = new THREE.Mesh(sleeveGeo, jacketMat);
    sleeve.position.y = -0.21;
    sleeve.castShadow = true;

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.47;
    pivot.add(sleeve, hand);
    bodyGroup.add(pivot);
    return pivot;
  };

  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);

  // 4. Articulated Legs + Shoes
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.125, 0.84, 0);
    const legGeo = new THREE.BoxGeometry(0.17, 0.7, 0.18);
    const shoeGeo = new THREE.BoxGeometry(0.18, 0.14, 0.26);
    geometries.push(legGeo, shoeGeo);

    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.y = -0.35;
    leg.castShadow = true;

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.77, 0.035);
    shoe.castShadow = true;

    pivot.add(leg, shoe);
    bodyGroup.add(pivot);
    return pivot;
  };

  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);

  const animateStride = (speed: number, time: number, isGrounded: boolean) => {
    if (!isGrounded) {
      leftLegPivot.rotation.x = 0.35;
      rightLegPivot.rotation.x = -0.25;
      leftArmPivot.rotation.x = -0.5;
      rightArmPivot.rotation.x = 0.4;
      return;
    }

    if (speed < 0.25) {
      leftLegPivot.rotation.x *= 0.82;
      rightLegPivot.rotation.x *= 0.82;
      leftArmPivot.rotation.x *= 0.82;
      rightArmPivot.rotation.x *= 0.82;
      bodyGroup.position.y = Math.sin(time * 2.2) * 0.012;
      return;
    }

    const freq = speed > 5.5 ? 11.5 : 7.5;
    const amp = Math.min(0.85, speed * 0.1);
    const phase = time * freq;

    leftLegPivot.rotation.x = Math.sin(phase) * amp;
    rightLegPivot.rotation.x = -Math.sin(phase) * amp;
    leftArmPivot.rotation.x = -Math.sin(phase) * amp * 0.78;
    rightArmPivot.rotation.x = Math.sin(phase) * amp * 0.78;
    bodyGroup.position.y = Math.abs(Math.sin(phase)) * 0.045;
  };

  return {
    root,
    bodyGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    animateStride,
    dispose: () => {
      faceTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
