import * as THREE from 'three';

export function createWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c58b52';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#bc8048' : '#cc945b';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#8d5b2e';
    ctx.fillRect(0, y + 30, 256, 2);
  }

  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#6f451f';
  for (let i = 0; i < 120; i++) {
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + (Math.random() - 0.5) * 6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createPlayRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fff3d8';
  ctx.fillRect(0, 0, 512, 512);

  // Concentric cheerful woven stripes
  const rings = [
    { r: 238, c: '#f28b6b', w: 22 },
    { r: 196, c: '#f7c548', w: 18 },
    { r: 148, c: '#74c2b2', w: 16 },
    { r: 96, c: '#f28b6b', w: 12 },
  ];
  for (const ring of rings) {
    ctx.strokeStyle = ring.c;
    ctx.lineWidth = ring.w;
    ctx.beginPath();
    ctx.arc(256, 256, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft woven dot speckle
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#5c4028';
  for (let i = 0; i < 1400; i++) {
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createChalkboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d4f43';
  ctx.fillRect(0, 0, 256, 192);

  // Crisp chalk school heading showing Ahmad's elementary school
  ctx.fillStyle = 'rgba(255, 250, 232, 0.94)';
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SDN JMT 4', 128, 42);

  ctx.strokeStyle = 'rgba(255, 214, 102, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(28, 62);
  ctx.lineTo(228, 62);
  ctx.stroke();

  // Playful chalk sketches (triangle, globe circle, chalk lines)
  ctx.strokeStyle = 'rgba(255, 250, 232, 0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(46, 134);
  ctx.lineTo(78, 84);
  ctx.lineTo(110, 134);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 214, 102, 0.92)';
  ctx.beginPath();
  ctx.arc(178, 108, 25, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 250, 232, 0.78)';
  ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
  ctx.fillText('Elementary School', 128, 164);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createCodeScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#182b30';
  ctx.fillRect(0, 0, 256, 160);

  // Top bar dots
  const dotColors = ['#ff7b61', '#ffd43b', '#38d9a9'];
  dotColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(20 + i * 16, 18, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Crisp colorful syntax lines
  const lines = [
    { y: 42, x: 20, w: 68, c: '#ffd43b' },
    { y: 42, x: 96, w: 48, c: '#63e6be' },
    { y: 60, x: 34, w: 92, c: '#a5d8ff' },
    { y: 78, x: 34, w: 54, c: '#ffa8a8' },
    { y: 78, x: 96, w: 80, c: '#ffe066' },
    { y: 96, x: 34, w: 120, c: '#63e6be' },
    { y: 114, x: 20, w: 44, c: '#ffd43b' },
    { y: 132, x: 20, w: 96, c: '#74c0fc' },
  ];
  for (const line of lines) {
    ctx.fillStyle = line.c;
    ctx.beginPath();
    ctx.roundRect(line.x, line.y, line.w, 8, 4);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createEaselArtTexture(
  variant: 0 | 1,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(0, 0, 256, 192);

  if (variant === 0) {
    // Cheerful UI wireframe sketch
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(22, 22, 212, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#0f8b7c';
    ctx.beginPath();
    ctx.roundRect(22, 72, 100, 96, 10);
    ctx.fill();
    ctx.fillStyle = '#e85d3f';
    ctx.beginPath();
    ctx.roundRect(136, 72, 98, 42, 8);
    ctx.fill();
    ctx.fillStyle = '#fde29b';
    ctx.beginPath();
    ctx.roundRect(136, 126, 98, 42, 8);
    ctx.fill();
  } else {
    // Warm sunlit palette swatches & sun disc
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(128, 76, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e85d3f';
    ctx.beginPath();
    ctx.arc(108, 92, 28, 0, Math.PI * 2);
    ctx.fill();
    const swatches = ['#f59e0b', '#e85d3f', '#0f8b7c', '#2563eb'];
    swatches.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.roundRect(24 + i * 54, 140, 44, 28, 6);
      ctx.fill();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createCompassFloorTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e8cfa0';
  ctx.fillRect(0, 0, 512, 512);

  // Outer stone rim circle
  ctx.strokeStyle = '#c49d5e';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  // Inner golden compass ring
  ctx.strokeStyle = '#d98800';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();

  // 8-point starburst compass rose
  ctx.save();
  ctx.translate(256, 256);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i % 2 === 0 ? '#d98800' : '#b89152';
    const len = i % 2 === 0 ? 156 : 104;
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(18, 0);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#fff5dc';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createBlockLetterTexture(
  letter: string,
  bgColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 128, 128);

  // Carved inner wooden frame border
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.72)';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 104, 104);

  ctx.fillStyle = '#fff9ec';
  ctx.font = 'bold 68px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createPosterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, 240);
  bg.addColorStop(0, '#f8b16a');
  bg.addColorStop(0.65, '#ffe0a3');
  bg.addColorStop(1, '#e85d3f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 192, 240);

  ctx.fillStyle = '#fff8e1';
  ctx.beginPath();
  ctx.arc(96, 102, 42, 0, Math.PI * 2);
  ctx.fill();

  // Rolling hill silhouette
  ctx.fillStyle = '#2d4f43';
  ctx.beginPath();
  ctx.moveTo(0, 240);
  ctx.lineTo(0, 175);
  ctx.quadraticCurveTo(60, 130, 125, 172);
  ctx.quadraticCurveTo(165, 195, 192, 160);
  ctx.lineTo(192, 240);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createRetroComputerTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 144);
  grad.addColorStop(0, '#184e5e');
  grad.addColorStop(1, '#0f2f3d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 192, 144);

  // Cheerful retro smiling face + "Hi!" prompt
  ctx.fillStyle = '#73f7d4';
  ctx.beginPath();
  ctx.arc(70, 52, 8, 0, Math.PI * 2);
  ctx.arc(122, 52, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#73f7d4';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(96, 62, 26, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('AGE 6 · HI!', 96, 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createSignTexture(
  line1: string,
  line2: string,
  bgColor: string,
  textColor: string,
  accentColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 384, 144);

  // Clean inner painted border
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 364, 124);

  ctx.fillStyle = textColor;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 192, 56);

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText(line2, 192, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(38, 28, 16, 0.45)');
  grad.addColorStop(0.55, 'rgba(38, 28, 16, 0.18)');
  grad.addColorStop(1, 'rgba(38, 28, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let _cachedPoolGlowTex: THREE.CanvasTexture | null = null;
export function createPoolGlowTexture(): THREE.CanvasTexture {
  if (_cachedPoolGlowTex) return _cachedPoolGlowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,0.68)');
  grad.addColorStop(0.42, 'rgba(255,255,255,0.28)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  _cachedPoolGlowTex = tex;
  return tex;
}

export interface DynamicSkyTexture {
  texture: THREE.CanvasTexture;
  update: (topColor: THREE.Color, bottomColor: THREE.Color) => void;
}

export function createDynamicSkyTexture(): DynamicSkyTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const mid = new THREE.Color();
  let lastKey = '';

  const update = (topColor: THREE.Color, bottomColor: THREE.Color) => {
    const key = `${topColor.getHexString()}-${bottomColor.getHexString()}`;
    if (key === lastKey) return;
    lastKey = key;

    mid.copy(topColor).lerp(bottomColor, 0.56);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, `#${topColor.getHexString()}`);
    grad.addColorStop(0.55, `#${mid.getHexString()}`);
    grad.addColorStop(1, `#${bottomColor.getHexString()}`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);
    texture.needsUpdate = true;
  };

  update(new THREE.Color('#73bdf2'), new THREE.Color('#fff0be'));
  return { texture, update };
}

export function createExhibitionFloorTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep architectural slate-terrazzo base
  const bg = ctx.createRadialGradient(256, 256, 24, 256, 256, 260);
  bg.addColorStop(0, '#27354d');
  bg.addColorStop(0.65, '#1d2738');
  bg.addColorStop(1, '#141c29');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle terrazzo mineral flecks
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const sz = 1 + Math.random() * 2.2;
    ctx.fillStyle =
      i % 5 === 0
        ? 'rgba(245, 183, 0, 0.22)'
        : i % 3 === 0
          ? 'rgba(130, 175, 220, 0.16)'
          : 'rgba(255, 250, 235, 0.1)';
    ctx.fillRect(x, y, sz, sz);
  }

  // Concentric inlaid brass exhibition rings
  ctx.strokeStyle = 'rgba(232, 178, 56, 0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 217, 169, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(256, 256, 170, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(232, 178, 56, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 98, 0, Math.PI * 2);
  ctx.stroke();

  // Radial architectural floor seams pointing toward the exhibits
  ctx.save();
  ctx.translate(256, 256);
  ctx.strokeStyle = 'rgba(232, 178, 56, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(98, 0);
    ctx.lineTo(232, 0);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createNotebookPageTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fff9ec';
  ctx.fillRect(0, 0, 256, 192);

  // Subtle cream grid lines
  ctx.strokeStyle = 'rgba(205, 185, 148, 0.42)';
  ctx.lineWidth = 1;
  for (let x = 16; x < 256; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 192);
    ctx.stroke();
  }
  for (let y = 16; y < 192; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Warm center spine shadow
  const spine = ctx.createLinearGradient(118, 0, 138, 0);
  spine.addColorStop(0, 'rgba(90, 68, 42, 0)');
  spine.addColorStop(0.5, 'rgba(90, 68, 42, 0.18)');
  spine.addColorStop(1, 'rgba(90, 68, 42, 0)');
  ctx.fillStyle = spine;
  ctx.fillRect(118, 0, 20, 192);

  // Left page sketched heading & notes
  ctx.fillStyle = '#e68a00';
  ctx.fillRect(22, 24, 78, 12);
  ctx.fillStyle = '#4a3b2f';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(22, 52 + i * 20, 62 + (i % 2) * 20, 5);
  }

  // Right page wireframe box
  ctx.strokeStyle = '#0f8b7c';
  ctx.lineWidth = 3;
  ctx.strokeRect(148, 28, 84, 54);
  ctx.fillStyle = '#f5b700';
  ctx.fillRect(156, 36, 40, 10);
  ctx.fillStyle = '#4a3b2f';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(148, 100 + i * 20, 74 - i * 10, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createAwningStripeTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const stripeW = 32;
  for (let x = 0; x < 256; x += stripeW) {
    ctx.fillStyle = (x / stripeW) % 2 === 0 ? '#d95f2e' : '#fff5e1';
    ctx.fillRect(x, 0, stripeW, 128);
  }

  // Subtle bottom hem shade
  ctx.fillStyle = 'rgba(42, 24, 14, 0.18)';
  ctx.fillRect(0, 114, 256, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

