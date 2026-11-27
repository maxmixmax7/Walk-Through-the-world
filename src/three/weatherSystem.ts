import * as THREE from 'three';
import { WeatherType } from '../types/game';
import { WEATHER_PRESETS } from '../data/catalog';

const RAIN_COUNT = 1100;
const SMOKE_POOL_SIZE = 110;
const FIRE_POOL_SIZE = 54;
const SKID_POOL_SIZE = 120;
const BLOOD_POOL_SIZE = 140;
const BLOOD_DECAL_SIZE = 48;

interface SmokeParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  scale: number;
}

export class WeatherAndParticles {
  private rainMesh: THREE.InstancedMesh;
  private rainGeo: THREE.BufferGeometry;
  private rainMat: THREE.MeshBasicMaterial;
  private rainDrops: Array<{ x: number; y: number; z: number; speed: number }> = [];

  private smokeMesh: THREE.InstancedMesh;
  private smokeGeo: THREE.BufferGeometry;
  private smokeMat: THREE.MeshBasicMaterial;
  private smokePool: SmokeParticle[] = [];
  private smokeCursor = 0;

  private fireMesh: THREE.InstancedMesh;
  private fireGeo: THREE.BufferGeometry;
  private fireMat: THREE.MeshBasicMaterial;
  private firePool: SmokeParticle[] = [];
  private fireCursor = 0;

  private bloodMesh: THREE.InstancedMesh;
  private bloodGeo: THREE.BufferGeometry;
  private bloodMat: THREE.MeshBasicMaterial;
  private bloodPool: SmokeParticle[] = [];
  private bloodCursor = 0;

  private bloodDecalMesh: THREE.InstancedMesh;
  private bloodDecalGeo: THREE.BufferGeometry;
  private bloodDecalMat: THREE.MeshBasicMaterial;
  private bloodDecalCursor = 0;

  private skidMesh: THREE.InstancedMesh;
  private skidGeo: THREE.BufferGeometry;
  private skidMat: THREE.MeshBasicMaterial;
  private skidCursor = 0;

  private dummy = new THREE.Object3D();
  private instanceColor = new THREE.Color();
  private targetColor = new THREE.Color();
  private targetSunColor = new THREE.Color(0xfff5d6);
  private targetHemiSky = new THREE.Color(0x88b4e8);
  private targetHemiGround = new THREE.Color(0x1a1e26);
  private currentFogColor = new THREE.Color(0xa5d8f3);
  private currentFogDensity = 0.0014;
  private currentRainIntensity = 0;
  private currentWetness = 0.05;
  private currentNightFactor = 0.12;
  private lightningFlash = 0;
  private lightningCooldown = 6;

  constructor(scene: THREE.Scene) {
    // 1. Volumetric-style 3D Rain Streaks (InstancedMesh)
    this.rainGeo = new THREE.BoxGeometry(0.025, 1.35, 0.025);
    this.rainMat = new THREE.MeshBasicMaterial({
      color: 0xcbe7ff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.rainMesh = new THREE.InstancedMesh(this.rainGeo, this.rainMat, RAIN_COUNT);
    this.rainMesh.frustumCulled = false;

    for (let i = 0; i < RAIN_COUNT; i++) {
      this.rainDrops.push({
        x: (Math.random() - 0.5) * 70,
        y: Math.random() * 34,
        z: (Math.random() - 0.5) * 70,
        speed: 28 + Math.random() * 14,
      });
    }
    scene.add(this.rainMesh);

    // 2. Pooled Multi-Color Smoke (Tire Burnouts, Exhaust Vapor, Breakdown Hood Smoke)
    this.smokeGeo = new THREE.DodecahedronGeometry(0.32, 0);
    this.smokeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.smokeMesh = new THREE.InstancedMesh(this.smokeGeo, this.smokeMat, SMOKE_POOL_SIZE);
    this.smokeMesh.frustumCulled = false;
    this.instanceColor.setHex(0xe5e7eb);
    for (let i = 0; i < SMOKE_POOL_SIZE; i++) {
      this.smokePool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 0.8,
        scale: 1,
      });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.smokeMesh.setMatrixAt(i, this.dummy.matrix);
      this.smokeMesh.setColorAt(i, this.instanceColor);
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    if (this.smokeMesh.instanceColor) this.smokeMesh.instanceColor.needsUpdate = true;
    scene.add(this.smokeMesh);

    // 3. Pooled Silencer Fire Blast & Glowing Sparks (Additive Blending)
    this.fireGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.fireMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.fireMesh = new THREE.InstancedMesh(this.fireGeo, this.fireMat, FIRE_POOL_SIZE);
    this.fireMesh.frustumCulled = false;
    this.instanceColor.setHex(0xf97316);
    for (let i = 0; i < FIRE_POOL_SIZE; i++) {
      this.firePool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 0.28,
        scale: 1,
      });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.fireMesh.setMatrixAt(i, this.dummy.matrix);
      this.fireMesh.setColorAt(i, this.instanceColor);
    }
    this.fireMesh.instanceMatrix.needsUpdate = true;
    if (this.fireMesh.instanceColor) this.fireMesh.instanceColor.needsUpdate = true;
    scene.add(this.fireMesh);

    // 4. Pooled Drift Skidmark Decals on Road
    this.skidGeo = new THREE.PlaneGeometry(0.34, 1.25);
    this.skidGeo.rotateX(-Math.PI / 2);
    this.skidMat = new THREE.MeshBasicMaterial({
      color: 0x090b0f,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.skidMesh = new THREE.InstancedMesh(this.skidGeo, this.skidMat, SKID_POOL_SIZE);
    this.skidMesh.frustumCulled = false;
    for (let i = 0; i < SKID_POOL_SIZE; i++) {
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.skidMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.skidMesh.instanceMatrix.needsUpdate = true;
    scene.add(this.skidMesh);

    // 5. Pooled Crimson Blood Splatter Droplets & Ground Blood Pools
    this.bloodGeo = new THREE.DodecahedronGeometry(0.085, 0);
    this.bloodMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94,
    });
    this.bloodMesh = new THREE.InstancedMesh(this.bloodGeo, this.bloodMat, BLOOD_POOL_SIZE);
    this.bloodMesh.frustumCulled = false;
    this.instanceColor.setHex(0xb91c1c);
    for (let i = 0; i < BLOOD_POOL_SIZE; i++) {
      this.bloodPool.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 0.65,
        scale: 1,
      });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.bloodMesh.setMatrixAt(i, this.dummy.matrix);
      this.bloodMesh.setColorAt(i, this.instanceColor);
    }
    this.bloodMesh.instanceMatrix.needsUpdate = true;
    if (this.bloodMesh.instanceColor) this.bloodMesh.instanceColor.needsUpdate = true;
    scene.add(this.bloodMesh);

    this.bloodDecalGeo = new THREE.CircleGeometry(0.55, 10);
    this.bloodDecalGeo.rotateX(-Math.PI / 2);
    this.bloodDecalMat = new THREE.MeshBasicMaterial({
      color: 0x7f1d1d,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    this.bloodDecalMesh = new THREE.InstancedMesh(this.bloodDecalGeo, this.bloodDecalMat, BLOOD_DECAL_SIZE);
    this.bloodDecalMesh.frustumCulled = false;
    for (let i = 0; i < BLOOD_DECAL_SIZE; i++) {
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.bloodDecalMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.bloodDecalMesh.instanceMatrix.needsUpdate = true;
    scene.add(this.bloodDecalMesh);
  }

  public spawnTireSmoke(
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    colorHex = 0xe5e7eb,
    scale = 0.85,
  ) {
    const idx = this.smokeCursor;
    const p = this.smokePool[idx];
    this.smokeCursor = (this.smokeCursor + 1) % SMOKE_POOL_SIZE;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 0.32;
    p.y = y + 0.16;
    p.z = z + (Math.random() - 0.5) * 0.32;
    p.vx = vx * 0.14 + (Math.random() - 0.5) * 1.4;
    p.vy = 0.85 + Math.random() * 1.1;
    p.vz = vz * 0.14 + (Math.random() - 0.5) * 1.4;
    p.age = 0;
    p.maxAge = 0.65 + Math.random() * 0.4;
    p.scale = scale * (0.85 + Math.random() * 0.4);
    this.instanceColor.setHex(colorHex);
    this.smokeMesh.setColorAt(idx, this.instanceColor);
    if (this.smokeMesh.instanceColor) this.smokeMesh.instanceColor.needsUpdate = true;
  }

  public spawnExhaustSmoke(
    x: number,
    y: number,
    z: number,
    backVx: number,
    backVz: number,
    darkness = 0.55,
  ) {
    const idx = this.smokeCursor;
    const p = this.smokePool[idx];
    this.smokeCursor = (this.smokeCursor + 1) % SMOKE_POOL_SIZE;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 0.08;
    p.y = y;
    p.z = z + (Math.random() - 0.5) * 0.08;
    p.vx = backVx + (Math.random() - 0.5) * 0.8;
    p.vy = 0.45 + Math.random() * 0.55;
    p.vz = backVz + (Math.random() - 0.5) * 0.8;
    p.age = 0;
    p.maxAge = 0.45 + Math.random() * 0.25;
    p.scale = 0.35 + Math.random() * 0.22;
    const gray = Math.round(80 + (1 - darkness) * 110);
    this.instanceColor.setRGB(gray / 255, gray / 255, (gray + 8) / 255);
    this.smokeMesh.setColorAt(idx, this.instanceColor);
    if (this.smokeMesh.instanceColor) this.smokeMesh.instanceColor.needsUpdate = true;
  }

  public spawnExhaustFire(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex = 0xf97316,
  ) {
    const idx = this.fireCursor;
    const p = this.firePool[idx];
    this.fireCursor = (this.fireCursor + 1) % FIRE_POOL_SIZE;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 0.06;
    p.y = y + (Math.random() - 0.5) * 0.06;
    p.z = z + (Math.random() - 0.5) * 0.06;
    p.vx = vx + (Math.random() - 0.5) * 1.2;
    p.vy = vy + Math.random() * 0.6;
    p.vz = vz + (Math.random() - 0.5) * 1.2;
    p.age = 0;
    p.maxAge = 0.16 + Math.random() * 0.14;
    p.scale = 0.75 + Math.random() * 0.7;
    this.instanceColor.setHex(colorHex);
    this.fireMesh.setColorAt(idx, this.instanceColor);
    if (this.fireMesh.instanceColor) this.fireMesh.instanceColor.needsUpdate = true;
  }

  public spawnSkidmark(x: number, z: number, yaw: number) {
    this.dummy.position.set(x, 0.028, z);
    this.dummy.rotation.set(0, yaw, 0);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    this.skidMesh.setMatrixAt(this.skidCursor, this.dummy.matrix);
    this.skidMesh.instanceMatrix.needsUpdate = true;
    this.skidCursor = (this.skidCursor + 1) % SKID_POOL_SIZE;
  }

  public spawnBloodPool(x: number, z: number, scale = 1.0, groundY = 0.032) {
    this.dummy.position.set(x + (Math.random() - 0.5) * 0.25, groundY, z + (Math.random() - 0.5) * 0.25);
    this.dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    this.dummy.scale.set(scale * (0.75 + Math.random() * 0.45), 1, scale * (0.75 + Math.random() * 0.45));
    this.dummy.updateMatrix();
    this.bloodDecalMesh.setMatrixAt(this.bloodDecalCursor, this.dummy.matrix);
    this.bloodDecalMesh.instanceMatrix.needsUpdate = true;
    this.bloodDecalCursor = (this.bloodDecalCursor + 1) % BLOOD_DECAL_SIZE;
  }

  public spawnBloodSplatter(
    x: number,
    y: number,
    z: number,
    dirX = 0,
    dirZ = 0,
    count = 14,
  ) {
    for (let k = 0; k < count; k++) {
      const idx = this.bloodCursor;
      const p = this.bloodPool[idx];
      this.bloodCursor = (this.bloodCursor + 1) % BLOOD_POOL_SIZE;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.16;
      p.y = y + (Math.random() - 0.5) * 0.24;
      p.z = z + (Math.random() - 0.5) * 0.16;
      const spd = 2.6 + Math.random() * 4.5;
      p.vx = dirX * spd + (Math.random() - 0.5) * 3.8;
      p.vy = 1.4 + Math.random() * 3.2;
      p.vz = dirZ * spd + (Math.random() - 0.5) * 3.8;
      p.age = 0;
      p.maxAge = 0.42 + Math.random() * 0.28;
      p.scale = 0.7 + Math.random() * 0.9;
      this.instanceColor.setHex(k % 3 === 0 ? 0xef4444 : k % 2 === 0 ? 0xdc2626 : 0x991b1b);
      this.bloodMesh.setColorAt(idx, this.instanceColor);
    }
    if (this.bloodMesh.instanceColor) this.bloodMesh.instanceColor.needsUpdate = true;
  }

  public getNightFactor(): number {
    return this.currentNightFactor;
  }

  public update(
    dt: number,
    weather: WeatherType,
    focusX: number,
    focusZ: number,
    scene: THREE.Scene,
    asphaltMaterial: THREE.MeshStandardMaterial,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
  ): number {
    const preset = WEATHER_PRESETS[weather];

    const damp = 1 - Math.exp(-dt * 2.2);
    this.targetColor.setHex(preset.fogColor);
    this.currentFogColor.lerp(this.targetColor, damp);
    this.currentFogDensity += (preset.fogDensity - this.currentFogDensity) * damp;
    this.currentRainIntensity += (preset.rainIntensity - this.currentRainIntensity) * damp;
    this.currentWetness += (preset.roadWetness - this.currentWetness) * damp;
    this.currentNightFactor += (preset.nightLightsFactor - this.currentNightFactor) * damp;

    // Occasional lightning flash during Midnight Thunder
    if (weather === 'midnight_downpour') {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningFlash = 1.0;
        this.lightningCooldown = 6 + Math.random() * 10;
      }
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 5.5);

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(this.currentFogColor);
      scene.fog.density = this.currentFogDensity;
    }
    if (scene.background instanceof THREE.Color) {
      this.targetColor.setHex(preset.skyColor);
      scene.background.lerp(this.targetColor, damp);
      if (this.lightningFlash > 0.1) {
        scene.background.offsetHSL(0, 0, this.lightningFlash * 0.25);
      }
    }

    // Dynamic wet road specular sheen
    asphaltMaterial.roughness = 0.82 - this.currentWetness * 0.62;
    asphaltMaterial.metalness = 0.08 + this.currentWetness * 0.28;
    asphaltMaterial.envMapIntensity = 0.85 + this.currentWetness * 1.25;

    this.targetSunColor.setHex(preset.sunColor);
    sunLight.color.lerp(this.targetSunColor, damp);
    sunLight.intensity += (preset.sunIntensity + this.lightningFlash * 2.4 - sunLight.intensity) * damp;

    this.targetHemiSky.setHex(preset.hemiSkyColor);
    this.targetHemiGround.setHex(preset.hemiGroundColor);
    hemiLight.color.lerp(this.targetHemiSky, damp);
    hemiLight.groundColor.lerp(this.targetHemiGround, damp);
    hemiLight.intensity += (preset.ambientIntensity + this.lightningFlash * 0.8 - hemiLight.intensity) * damp;

    // Update rain streaks around player/camera focus
    const activeRainCount = Math.floor(RAIN_COUNT * this.currentRainIntensity);
    this.rainMesh.visible = activeRainCount > 5;
    if (this.rainMesh.visible) {
      this.rainMesh.count = activeRainCount;
      this.rainMat.opacity = 0.18 + this.currentRainIntensity * 0.3;
      const windX = 3.2 * this.currentRainIntensity;
      for (let i = 0; i < activeRainCount; i++) {
        const d = this.rainDrops[i];
        d.y -= d.speed * dt;
        d.x += windX * dt;
        if (d.y < 0) {
          d.y = 26 + Math.random() * 10;
          d.x = (Math.random() - 0.5) * 70;
          d.z = (Math.random() - 0.5) * 70;
        }
        this.dummy.position.set(focusX + d.x, d.y, focusZ + d.z);
        this.dummy.rotation.set(0, 0, -0.11 * this.currentRainIntensity);
        this.dummy.scale.set(1, 0.8 + this.currentRainIntensity * 0.6, 1);
        this.dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    }

    // Update pooled multi-color smoke particles
    let smokeDirty = false;
    for (let i = 0; i < SMOKE_POOL_SIZE; i++) {
      const p = this.smokePool[i];
      if (!p.active) continue;
      smokeDirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.smokeMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const life = p.age / p.maxAge;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (0.7 + life * 2.1) * (1 - life * 0.35);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(life * 2, life * 1.5, 0);
      this.dummy.scale.setScalar(Math.max(0.01, s));
      this.dummy.updateMatrix();
      this.smokeMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (smokeDirty) {
      this.smokeMesh.instanceMatrix.needsUpdate = true;
    }

    // Update pooled silencer fire embers
    let fireDirty = false;
    for (let i = 0; i < FIRE_POOL_SIZE; i++) {
      const p = this.firePool[i];
      if (!p.active) continue;
      fireDirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.fireMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const life = p.age / p.maxAge;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (1.15 - life * 0.95);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(life * 6, life * 4, 0);
      this.dummy.scale.setScalar(Math.max(0.01, s));
      this.dummy.updateMatrix();
      this.fireMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (fireDirty) {
      this.fireMesh.instanceMatrix.needsUpdate = true;
    }

    // Update pooled blood droplets with gravity
    let bloodDirty = false;
    for (let i = 0; i < BLOOD_POOL_SIZE; i++) {
      const p = this.bloodPool[i];
      if (!p.active) continue;
      bloodDirty = true;
      p.age += dt;
      if (p.age >= p.maxAge || p.y < -0.5) {
        p.active = false;
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.bloodMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const life = p.age / p.maxAge;
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (1.0 - life * 0.55);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(life * 8, life * 5, 0);
      this.dummy.scale.setScalar(Math.max(0.01, s));
      this.dummy.updateMatrix();
      this.bloodMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (bloodDirty) {
      this.bloodMesh.instanceMatrix.needsUpdate = true;
    }

    return this.currentNightFactor;
  }

  public dispose() {
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.smokeGeo.dispose();
    this.smokeMat.dispose();
    this.fireGeo.dispose();
    this.fireMat.dispose();
    this.skidGeo.dispose();
    this.skidMat.dispose();
    this.bloodGeo.dispose();
    this.bloodMat.dispose();
    this.bloodDecalGeo.dispose();
    this.bloodDecalMat.dispose();
  }
}
