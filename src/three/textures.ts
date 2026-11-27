import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltRoughnessMap: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  buildingFacades: THREE.CanvasTexture[];
  contactShadowMap: THREE.CanvasTexture;
  parkGroundMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const created: THREE.Texture[] = [];
  const register = (tex: THREE.CanvasTexture, isColor: boolean, repeatX = 1, repeatY = 1) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  // 1. Asphalt Road Albedo & Roughness
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 512;
  asphaltCanvas.height = 512;
  const actx = asphaltCanvas.getContext('2d')!;
  actx.fillStyle = '#1b1f27';
  actx.fillRect(0, 0, 512, 512);

  // Subtle aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 22 + Math.floor(Math.random() * 24);
    actx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    actx.fillRect(x, y, 2, 2);
  }

  // Subtle puddle / tire wear strips
  actx.fillStyle = 'rgba(10, 12, 16, 0.25)';
  actx.fillRect(108, 0, 44, 512);
  actx.fillRect(360, 0, 44, 512);

  const asphaltMap = register(new THREE.CanvasTexture(asphaltCanvas), true, 16, 16);

  // Asphalt roughness map (puddles are darker = smoother / more reflective)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#b8b8b8';
  rctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const pr = 35 + Math.random() * 65;
    const grad = rctx.createRadialGradient(px, py, 4, px, py, pr);
    grad.addColorStop(0, '#282828');
    grad.addColorStop(0.65, '#555555');
    grad.addColorStop(1, 'rgba(184,184,184,0)');
    rctx.fillStyle = grad;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }
  const asphaltRoughnessMap = register(new THREE.CanvasTexture(roughCanvas), false, 16, 16);

  // 2. Sidewalk Concrete Slabs
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const sctx = swCanvas.getContext('2d')!;
  sctx.fillStyle = '#3c424d';
  sctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 54 + Math.floor(Math.random() * 18);
    sctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    sctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  sctx.strokeStyle = 'rgba(15, 18, 24, 0.55)';
  sctx.lineWidth = 3;
  for (let g = 0; g <= 256; g += 64) {
    sctx.beginPath();
    sctx.moveTo(g, 0);
    sctx.lineTo(g, 256);
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(0, g);
    sctx.lineTo(256, g);
    sctx.stroke();
  }
  const sidewalkMap = register(new THREE.CanvasTexture(swCanvas), true, 12, 12);

  // 3. Park Plaza Turf & Paving
  const parkCanvas = document.createElement('canvas');
  parkCanvas.width = 256;
  parkCanvas.height = 256;
  const pctx = parkCanvas.getContext('2d')!;
  pctx.fillStyle = '#1e3528';
  pctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    pctx.fillStyle = Math.random() > 0.5 ? '#264433' : '#182b20';
    pctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const parkGroundMap = register(new THREE.CanvasTexture(parkCanvas), true, 6, 6);

  // 4. Four Architectural Building Facades (Lit windows & modern mullions)
  const facadeThemes = [
    { wall: '#141923', mullion: '#222b3a', lit1: '#fef08a', lit2: '#bae6fd', darkWin: '#0c121c' },
    { wall: '#1c2029', mullion: '#2d3340', lit1: '#fde68a', lit2: '#fed7aa', darkWin: '#10141d' },
    { wall: '#111822', mullion: '#1e293b', lit1: '#7dd3fc', lit2: '#e0f2fe', darkWin: '#09101a' },
    { wall: '#211c1a', mullion: '#342c28', lit1: '#fdba74', lit2: '#fef3c7', darkWin: '#141110' },
  ];

  const buildingFacades = facadeThemes.map((theme) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = theme.wall;
    ctx.fillRect(0, 0, 256, 512);

    const cols = 8;
    const rows = 16;
    const cellW = 256 / cols;
    const cellH = 512 / rows;

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cellW + 4;
        const y = r * cellH + 5;
        const w = cellW - 8;
        const h = cellH - 10;
        const roll = Math.random();
        if (roll < 0.42) {
          ctx.fillStyle = theme.darkWin;
        } else if (roll < 0.78) {
          ctx.fillStyle = theme.lit1;
        } else {
          ctx.fillStyle = theme.lit2;
        }
        ctx.fillRect(x, y, w, h);

        // Subtle curtain / interior bar
        if (roll >= 0.42) {
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(x, y + h * 0.55, w, h * 0.45);
        }
      }
      // Horizontal floor spandrel
      ctx.fillStyle = theme.mullion;
      ctx.fillRect(0, r * cellH, 256, 4);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAnisotropy;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  });

  // 5. Soft Radial Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shctx = shadowCanvas.getContext('2d')!;
  const grad = shctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shctx.fillStyle = grad;
  shctx.fillRect(0, 0, 256, 256);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  contactShadowMap.needsUpdate = true;
  created.push(contactShadowMap);

  return {
    asphaltMap,
    asphaltRoughnessMap,
    sidewalkMap,
    buildingFacades,
    contactShadowMap,
    parkGroundMap,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
