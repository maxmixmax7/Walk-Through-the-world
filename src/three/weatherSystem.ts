import * as THREE from 'three';
import { WeatherType } from '../types/game';
import { WEATHER_PRESETS } from '../data/catalog';

const RAIN_COUNT = 1100;
const SMOKE_POOL_SIZE = 72;
const SKID_POOL_SIZE = 120;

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

  private skidMesh: THREE.InstancedMesh;
  private skidGeo: THREE.BufferGeometry;
  private skidMat: THREE.MeshBasicMaterial;
  private skidCursor = 0;

  private dummy = new THREE.Object3D();
  private targetColor = new THREE.Color();
  private currentFogColor = new THREE.Color(0x162030);
  private currentFogDensity = 0.0095;
  private currentRainIntensity = 0.75;
  private currentWetness = 0.9;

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

    // 2. Pooled Tire Smoke / Wet Spray Particles
    this.smokeGeo = new THREE.DodecahedronGeometry(0.32, 0);
    this.smokeMat = new THREE.MeshBasicMaterial({
      color: 0xd1d5db,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.smokeMesh = new THREE.InstancedMesh(this.smokeGeo, this.smokeMat, SMOKE_POOL_SIZE);
    this.smokeMesh.frustumCulled = false;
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
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    scene.add(this.smokeMesh);

    // 3. Pooled Drift Skidmark Decals on Road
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
  }

  public spawnTireSmoke(x: number, y: number, z: number, vx: number, vz: number) {
    const p = this.smokePool[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % SMOKE_POOL_SIZE;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 0.35;
    p.y = y + 0.16;
    p.z = z + (Math.random() - 0.5) * 0.35;
    p.vx = vx * 0.15 + (Math.random() - 0.5) * 1.4;
    p.vy = 0.9 + Math.random() * 1.1;
    p.vz = vz * 0.15 + (Math.random() - 0.5) * 1.4;
    p.age = 0;
    p.maxAge = 0.55 + Math.random() * 0.35;
    p.scale = 0.7 + Math.random() * 0.6;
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

  public update(
    dt: number,
    weather: WeatherType,
    focusX: number,
    focusZ: number,
    scene: THREE.Scene,
    asphaltMaterial: THREE.MeshStandardMaterial,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
  ) {
    const preset = WEATHER_PRESETS[weather];

    // Smooth atmospheric transitions
    const damp = 1 - Math.exp(-dt * 2.2);
    this.targetColor.setHex(preset.fogColor);
    this.currentFogColor.lerp(this.targetColor, damp);
    this.currentFogDensity += (preset.fogDensity - this.currentFogDensity) * damp;
    this.currentRainIntensity += (preset.rainIntensity - this.currentRainIntensity) * damp;
    this.currentWetness += (preset.roadWetness - this.currentWetness) * damp;

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(this.currentFogColor);
      scene.fog.density = this.currentFogDensity;
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(this.currentFogColor);
    }

    // Dynamic wet road specular sheen
    asphaltMaterial.roughness = 0.78 - this.currentWetness * 0.58; // 0.78 dry -> 0.20 rain-slicked
    asphaltMaterial.metalness = 0.1 + this.currentWetness * 0.28;
    asphaltMaterial.envMapIntensity = 0.9 + this.currentWetness * 1.25;

    sunLight.intensity += (preset.sunIntensity - sunLight.intensity) * damp;
    hemiLight.intensity += (preset.ambientIntensity - hemiLight.intensity) * damp;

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

    // Update pooled tire smoke / wet spray
    let smokeDirty = false;
    this.smokeMat.color.setHex(this.currentWetness > 0.55 ? 0xcbd5e1 : 0xe5e7eb);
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
      const s = p.scale * (0.7 + life * 1.9) * (1 - life * 0.4);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(life * 2, life * 1.5, 0);
      this.dummy.scale.setScalar(Math.max(0.01, s));
      this.dummy.updateMatrix();
      this.smokeMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (smokeDirty) {
      this.smokeMesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose() {
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.smokeGeo.dispose();
    this.smokeMat.dispose();
    this.skidGeo.dispose();
    this.skidMat.dispose();
  }
}
