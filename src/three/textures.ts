import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltRoughnessMap: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  buildingFacades: THREE.CanvasTexture[];
  houseWallMap: THREE.CanvasTexture;
  roofShingleMap: THREE.CanvasTexture;
  hospitalFacadeMap: THREE.CanvasTexture;
  neonBillboards: THREE.CanvasTexture[];
  carbonWeaveMap: THREE.CanvasTexture;
  leatherStitchMap: THREE.CanvasTexture;
  gaugeClusterMap: THREE.CanvasTexture;
  infotainmentMap: THREE.CanvasTexture;
  hairMap: THREE.CanvasTexture;
  fabricMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  parkGroundMap: THREE.CanvasTexture;
  tireTreadMap: THREE.CanvasTexture;
  grilleMeshMap: THREE.CanvasTexture;
  carMetallicFlakeMap: THREE.CanvasTexture;
  policeDoorMap: THREE.CanvasTexture;
  taxiDoorMap: THREE.CanvasTexture;
  createFaceTexture: (skinHex: string, irisHex?: string) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const created: THREE.Texture[] = [];
  const register = (
    tex: THREE.CanvasTexture,
    isColor: boolean,
    repeatX = 1,
    repeatY = 1,
  ): THREE.CanvasTexture => {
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
  for (let i = 0; i < 6500; i++) {
    const v = 22 + Math.floor(Math.random() * 24);
    actx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    actx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  actx.fillStyle = 'rgba(10, 12, 16, 0.25)';
  actx.fillRect(108, 0, 44, 512);
  actx.fillRect(360, 0, 44, 512);
  const asphaltMap = register(new THREE.CanvasTexture(asphaltCanvas), true, 28, 28);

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
  const asphaltRoughnessMap = register(new THREE.CanvasTexture(roughCanvas), false, 28, 28);

  // 2. Sidewalk Concrete Slabs
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const sctx = swCanvas.getContext('2d')!;
  sctx.fillStyle = '#474e59';
  sctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 64 + Math.floor(Math.random() * 20);
    sctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    sctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  sctx.strokeStyle = 'rgba(15, 18, 24, 0.5)';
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
  const sidewalkMap = register(new THREE.CanvasTexture(swCanvas), true, 16, 16);

  // 3. Park Plaza Turf
  const parkCanvas = document.createElement('canvas');
  parkCanvas.width = 256;
  parkCanvas.height = 256;
  const pctx = parkCanvas.getContext('2d')!;
  pctx.fillStyle = '#224732';
  pctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    pctx.fillStyle = Math.random() > 0.5 ? '#2d5c41' : '#1b3828';
    pctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const parkGroundMap = register(new THREE.CanvasTexture(parkCanvas), true, 8, 8);

  // 4. Lively Building Facades (Glass towers, warm storefronts, neon strips)
  const facadeThemes = [
    { wall: '#172130', mullion: '#263548', lit1: '#fef08a', lit2: '#bae6fd', darkWin: '#0e1726', strip: '#38bdf8' },
    { wall: '#242934', mullion: '#373e4d', lit1: '#fde68a', lit2: '#fed7aa', darkWin: '#141821', strip: '#f59e0b' },
    { wall: '#141e2b', mullion: '#233246', lit1: '#7dd3fc', lit2: '#e0f2fe', darkWin: '#0b1420', strip: '#10b981' },
    { wall: '#282120', mullion: '#3d3330', lit1: '#fdba74', lit2: '#fef3c7', darkWin: '#191413', strip: '#ec4899' },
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
        ctx.fillStyle = roll < 0.34 ? theme.darkWin : roll < 0.72 ? theme.lit1 : theme.lit2;
        ctx.fillRect(x, y, w, h);
        if (roll >= 0.34) {
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.fillRect(x, y + h * 0.56, w, h * 0.44);
        }
      }
      ctx.fillStyle = theme.mullion;
      ctx.fillRect(0, r * cellH, 256, 4);
    }
    // Ground-floor glowing storefront band
    ctx.fillStyle = theme.strip;
    ctx.fillRect(0, 472, 256, 8);
    ctx.fillStyle = '#fef9c3';
    for (let col = 0; col < 4; col++) {
      ctx.fillRect(col * 64 + 8, 484, 48, 24);
    }
    return register(new THREE.CanvasTexture(c), true, 1, 1);
  });

  // 5. Suburban House Wall & Roof Shingles
  const hwCanvas = document.createElement('canvas');
  hwCanvas.width = 256;
  hwCanvas.height = 256;
  const hwctx = hwCanvas.getContext('2d')!;
  hwctx.fillStyle = '#d6cfc2';
  hwctx.fillRect(0, 0, 256, 256);
  hwctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < 256; y += 16) {
    hwctx.fillRect(0, y, 256, 2);
  }
  // Framed home windows
  [
    [32, 40],
    [164, 40],
    [32, 146],
    [164, 146],
  ].forEach(([wx, wy]) => {
    hwctx.fillStyle = '#1e293b';
    hwctx.fillRect(wx - 4, wy - 4, 68, 68);
    hwctx.fillStyle = '#fef08a';
    hwctx.fillRect(wx, wy, 60, 60);
    hwctx.fillStyle = '#334155';
    hwctx.fillRect(wx + 28, wy, 4, 60);
    hwctx.fillRect(wx, wy + 28, 60, 4);
  });
  const houseWallMap = register(new THREE.CanvasTexture(hwCanvas), true, 1, 1);

  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = 256;
  roofCanvas.height = 256;
  const rfctx = roofCanvas.getContext('2d')!;
  rfctx.fillStyle = '#334155';
  rfctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    rfctx.fillStyle = row % 2 === 0 ? '#3f4c5e' : '#2a3545';
    rfctx.fillRect(0, y, 256, 14);
    for (let x = (row % 2) * 16; x < 256; x += 32) {
      rfctx.fillStyle = 'rgba(0,0,0,0.25)';
      rfctx.fillRect(x, y, 2, 16);
    }
  }
  const roofShingleMap = register(new THREE.CanvasTexture(roofCanvas), true, 2, 2);

  // 6. St. Jude Hospital Facade
  const hospCanvas = document.createElement('canvas');
  hospCanvas.width = 256;
  hospCanvas.height = 256;
  const hctx = hospCanvas.getContext('2d')!;
  hctx.fillStyle = '#e2e8f0';
  hctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 6; r++) {
    const y = 20 + r * 38;
    hctx.fillStyle = '#0ea5e9';
    hctx.fillRect(14, y, 228, 22);
    hctx.fillStyle = '#bae6fd';
    for (let c = 0; c < 6; c++) {
      hctx.fillRect(20 + c * 37, y + 3, 28, 16);
    }
  }
  hctx.fillStyle = '#dc2626';
  hctx.fillRect(0, 0, 256, 12);
  const hospitalFacadeMap = register(new THREE.CanvasTexture(hospCanvas), true, 1, 1);

  // 7. Neon City Billboards
  const billboardSpecs = [
    { bg: '#090d16', accent: '#38bdf8', title: 'VERIDIA MOTORSPORT', sub: 'M-POWER TUNING & DRIFT' },
    { bg: '#160d18', accent: '#f59e0b', title: '808 PHONK FM', sub: 'BASS BOOSTED LIVE IN CITY' },
    { bg: '#0b1814', accent: '#ef4444', title: 'ST. JUDE MEDICAL', sub: '24/7 EMERGENCY & HELIPAD' },
  ];
  const neonBillboards = billboardSpecs.map((b) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = b.bg;
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 176);
    ctx.fillStyle = b.accent;
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.title, 256, 86);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(b.sub, 256, 134);
    return register(new THREE.CanvasTexture(c), true, 1, 1);
  });

  // 8. Car Interior: Carbon Fiber Weave & Stitched Alcantara Leather
  const carbCanvas = document.createElement('canvas');
  carbCanvas.width = 64;
  carbCanvas.height = 64;
  const cctx = carbCanvas.getContext('2d')!;
  cctx.fillStyle = '#11141a';
  cctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      cctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1f242e' : '#0c0e13';
      cctx.fillRect(x, y, 7, 7);
    }
  }
  const carbonWeaveMap = register(new THREE.CanvasTexture(carbCanvas), true, 8, 8);

  const lthCanvas = document.createElement('canvas');
  lthCanvas.width = 128;
  lthCanvas.height = 128;
  const lctx = lthCanvas.getContext('2d')!;
  lctx.fillStyle = '#181c24';
  lctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1400; i++) {
    lctx.fillStyle = Math.random() > 0.5 ? '#202632' : '#12151c';
    lctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  // Signature M-Sport dual-tone red/blue stitching stripe along border
  lctx.strokeStyle = '#ef4444';
  lctx.lineWidth = 2;
  lctx.setLineDash([5, 4]);
  lctx.strokeRect(4, 4, 120, 120);
  const leatherStitchMap = register(new THREE.CanvasTexture(lthCanvas), true, 2, 2);

  // 9. Car Interior: Digital Instrument Cluster & Infotainment GPS Map
  const gaugeCanvas = document.createElement('canvas');
  gaugeCanvas.width = 512;
  gaugeCanvas.height = 192;
  const gctx = gaugeCanvas.getContext('2d')!;
  gctx.fillStyle = '#05080f';
  gctx.fillRect(0, 0, 512, 192);
  // Left Speed Dial & Right Tach Dial
  [120, 392].forEach((cx, idx) => {
    gctx.strokeStyle = idx === 0 ? '#38bdf8' : '#ef4444';
    gctx.lineWidth = 8;
    gctx.beginPath();
    gctx.arc(cx, 100, 68, Math.PI * 0.78, Math.PI * 2.22);
    gctx.stroke();
    gctx.fillStyle = '#f8fafc';
    gctx.font = 'bold 28px monospace';
    gctx.textAlign = 'center';
    gctx.fillText(idx === 0 ? 'KM/H' : 'RPM x1K', cx, 108);
  });
  gctx.fillStyle = '#fbbf24';
  gctx.font = 'bold 24px sans-serif';
  gctx.textAlign = 'center';
  gctx.fillText('M-DRIVE · SPORT+', 256, 60);
  gctx.fillStyle = '#38bdf8';
  gctx.font = 'bold 34px monospace';
  gctx.fillText('BOOST 1.8 BAR', 256, 120);
  const gaugeClusterMap = register(new THREE.CanvasTexture(gaugeCanvas), true, 1, 1);

  const infoCanvas = document.createElement('canvas');
  infoCanvas.width = 256;
  infoCanvas.height = 128;
  const ictx = infoCanvas.getContext('2d')!;
  ictx.fillStyle = '#0b1322';
  ictx.fillRect(0, 0, 256, 128);
  ictx.strokeStyle = '#1e3a5f';
  ictx.lineWidth = 3;
  for (let i = 32; i < 256; i += 48) {
    ictx.beginPath();
    ictx.moveTo(i, 0);
    ictx.lineTo(i, 128);
    ictx.stroke();
  }
  for (let j = 24; j < 128; j += 36) {
    ictx.beginPath();
    ictx.moveTo(0, j);
    ictx.lineTo(256, j);
    ictx.stroke();
  }
  // GPS route highlight
  ictx.strokeStyle = '#38bdf8';
  ictx.lineWidth = 6;
  ictx.beginPath();
  ictx.moveTo(40, 110);
  ictx.lineTo(128, 70);
  ictx.lineTo(205, 30);
  ictx.stroke();
  ictx.fillStyle = '#fbbf24';
  ictx.beginPath();
  ictx.arc(128, 70, 7, 0, Math.PI * 2);
  ictx.fill();
  const infotainmentMap = register(new THREE.CanvasTexture(infoCanvas), true, 1, 1);

  // 10. Hair & Fabric Textures for Player & NPCs
  const hairCanvas = document.createElement('canvas');
  hairCanvas.width = 128;
  hairCanvas.height = 128;
  const hrctx = hairCanvas.getContext('2d')!;
  hrctx.fillStyle = '#d4d4d8';
  hrctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 2) {
    hrctx.fillStyle = x % 4 === 0 ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.16)';
    hrctx.fillRect(x, 0, 1, 128);
  }
  const hairMap = register(new THREE.CanvasTexture(hairCanvas), true, 2, 2);

  const fabCanvas = document.createElement('canvas');
  fabCanvas.width = 128;
  fabCanvas.height = 128;
  const fctx = fabCanvas.getContext('2d')!;
  fctx.fillStyle = '#e5e7eb';
  fctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    fctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
    fctx.fillRect(0, y, 128, 2);
  }
  // Zipper & pocket stitching
  fctx.fillStyle = 'rgba(0,0,0,0.3)';
  fctx.fillRect(62, 0, 4, 128);
  const fabricMap = register(new THREE.CanvasTexture(fabCanvas), true, 1, 1);

  // 11. Face Texture Factory (Detailed Eyes, Iris, Pupils, Brows, Nose, Mouth)
  const createFaceTexture = (skinHex: string, irisHex = '#2563eb'): THREE.CanvasTexture => {
    const fc = document.createElement('canvas');
    fc.width = 256;
    fc.height = 256;
    const ctx = fc.getContext('2d')!;
    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle cheek & forehead warmth
    ctx.fillStyle = 'rgba(180, 90, 70, 0.14)';
    ctx.beginPath();
    ctx.arc(68, 152, 24, 0, Math.PI * 2);
    ctx.arc(188, 152, 24, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(48, 86, 52, 10);
    ctx.fillRect(156, 86, 52, 10);

    // Detailed Left & Right Eyes (Sclera + Iris + Pupil + Catchlight)
    [74, 182].forEach((ex) => {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(ex, 114, 22, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = irisHex;
      ctx.beginPath();
      ctx.arc(ex, 114, 9.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(ex, 114, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 3, 110, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Eyelash upper line
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, 116, 22, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    });

    // Nose shadow & bridge
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(122, 120, 12, 36);
    ctx.fillRect(114, 154, 28, 6);

    // Mouth / Lips
    ctx.fillStyle = '#7c3f38';
    ctx.beginPath();
    ctx.roundRect(102, 184, 52, 10, 5);
    ctx.fill();

    const tex = new THREE.CanvasTexture(fc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  // 12. Soft Radial Contact Shadow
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

  // 13. Automotive Tire Tread, Grille Honeycomb, Metallic Paint Flake, Police & Taxi Livery
  const tireCanvas = document.createElement('canvas');
  tireCanvas.width = 128;
  tireCanvas.height = 128;
  const tctx = tireCanvas.getContext('2d')!;
  tctx.fillStyle = '#15181e';
  tctx.fillRect(0, 0, 128, 128);
  tctx.strokeStyle = '#090b0f';
  tctx.lineWidth = 5;
  for (let y = 0; y < 128; y += 16) {
    tctx.beginPath();
    tctx.moveTo(0, y);
    tctx.lineTo(54, y + 10);
    tctx.moveTo(128, y);
    tctx.lineTo(74, y + 10);
    tctx.stroke();
  }
  tctx.fillStyle = '#0a0c10';
  tctx.fillRect(58, 0, 12, 128);
  const tireTreadMap = register(new THREE.CanvasTexture(tireCanvas), true, 4, 1);

  const grCanvas = document.createElement('canvas');
  grCanvas.width = 128;
  grCanvas.height = 64;
  const grctx = grCanvas.getContext('2d')!;
  grctx.fillStyle = '#090b10';
  grctx.fillRect(0, 0, 128, 64);
  grctx.strokeStyle = '#334155';
  grctx.lineWidth = 2;
  for (let x = 0; x < 128; x += 12) {
    for (let y = 0; y < 64; y += 10) {
      grctx.strokeRect(x + ((y / 10) % 2) * 5, y, 9, 8);
    }
  }
  const grilleMeshMap = register(new THREE.CanvasTexture(grCanvas), true, 3, 2);

  const flakeCanvas = document.createElement('canvas');
  flakeCanvas.width = 128;
  flakeCanvas.height = 128;
  const flctx = flakeCanvas.getContext('2d')!;
  flctx.fillStyle = '#e5e7eb';
  flctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2400; i++) {
    const shade = 210 + Math.floor(Math.random() * 45);
    flctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    flctx.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5);
  }
  const carMetallicFlakeMap = register(new THREE.CanvasTexture(flakeCanvas), true, 3, 3);

  const pdCanvas = document.createElement('canvas');
  pdCanvas.width = 256;
  pdCanvas.height = 128;
  const pdctx = pdCanvas.getContext('2d')!;
  pdctx.fillStyle = '#0f172a';
  pdctx.fillRect(0, 0, 256, 128);
  pdctx.fillStyle = '#f8fafc';
  pdctx.fillRect(68, 8, 120, 112);
  pdctx.fillStyle = '#1d4ed8';
  pdctx.fillRect(0, 86, 256, 14);
  pdctx.fillStyle = '#0f172a';
  pdctx.font = 'bold 26px sans-serif';
  pdctx.textAlign = 'center';
  pdctx.fillText('POLICE', 128, 52);
  pdctx.fillStyle = '#dc2626';
  pdctx.font = 'bold 16px monospace';
  pdctx.fillText('VERIDIA PD · 911', 128, 76);
  const policeDoorMap = register(new THREE.CanvasTexture(pdCanvas), true, 1, 1);

  const txCanvas = document.createElement('canvas');
  txCanvas.width = 256;
  txCanvas.height = 128;
  const txctx = txCanvas.getContext('2d')!;
  txctx.fillStyle = '#eab308';
  txctx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 16) {
    txctx.fillStyle = (x / 16) % 2 === 0 ? '#111827' : '#f8fafc';
    txctx.fillRect(x, 60, 16, 14);
    txctx.fillStyle = (x / 16) % 2 === 0 ? '#f8fafc' : '#111827';
    txctx.fillRect(x, 74, 16, 14);
  }
  txctx.fillStyle = '#111827';
  txctx.font = 'bold 20px sans-serif';
  txctx.textAlign = 'center';
  txctx.fillText('VERIDIA CAB', 128, 44);
  const taxiDoorMap = register(new THREE.CanvasTexture(txCanvas), true, 1, 1);

  return {
    asphaltMap,
    asphaltRoughnessMap,
    sidewalkMap,
    buildingFacades,
    houseWallMap,
    roofShingleMap,
    hospitalFacadeMap,
    neonBillboards,
    carbonWeaveMap,
    leatherStitchMap,
    gaugeClusterMap,
    infotainmentMap,
    hairMap,
    fabricMap,
    contactShadowMap,
    parkGroundMap,
    tireTreadMap,
    grilleMeshMap,
    carMetallicFlakeMap,
    policeDoorMap,
    taxiDoorMap,
    createFaceTexture,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
