'use strict';

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createTerrainTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRandom(40417);

  // Base dusty ochre-grey wasteland soil with slight north-to-south climate shift
  const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#443a35');   // Scorched northern hive approach
  baseGrad.addColorStop(0.32, '#584e43');
  baseGrad.addColorStop(0.75, '#62584a');
  baseGrad.addColorStop(1, '#58554d');   // Fortified southern approach
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Broad tonal soil & ash patches
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 96;
    const g = ctx.createRadialGradient(x, y, 3, x, y, r);
    const shade = rand();
    if (shade < 0.34) {
      g.addColorStop(0, 'rgba(64, 57, 49, 0.36)');
      g.addColorStop(1, 'rgba(64, 57, 49, 0)');
    } else if (shade < 0.70) {
      g.addColorStop(0, 'rgba(116, 102, 82, 0.28)');
      g.addColorStop(1, 'rgba(116, 102, 82, 0)');
    } else {
      g.addColorStop(0, 'rgba(48, 46, 44, 0.32)');
      g.addColorStop(1, 'rgba(48, 46, 44, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scorched Hive corruption veins along northern half (y < 0.34)
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * (size * 0.34);
    const r = 14 + rand() * 54;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.72 ? 'rgba(128, 46, 22, 0.24)' : 'rgba(34, 24, 22, 0.42)');
    g.addColorStop(1, 'rgba(34, 24, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heavy military tread tracks crisscrossing central battle approaches
  ctx.strokeStyle = 'rgba(36, 32, 28, 0.26)';
  ctx.lineWidth = 5;
  ctx.setLineDash([7, 4]);
  for (let i = 0; i < 14; i++) {
    const x0 = size * (0.20 + rand() * 0.60);
    const y0 = size * (0.28 + rand() * 0.55);
    const ang = (rand() - 0.5) * 1.4;
    const len = 120 + rand() * 260;
    const dx = Math.sin(ang) * len;
    const dy = Math.cos(ang) * len;
    const sep = 14;
    ctx.beginPath();
    ctx.moveTo(x0 - sep, y0);
    ctx.lineTo(x0 + dx - sep, y0 + dy);
    ctx.moveTo(x0 + sep, y0);
    ctx.lineTo(x0 + dx + sep, y0 + dy);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Impact craters & artillery blast depressions
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 9 + rand() * 24;
    const cg = ctx.createRadialGradient(x, y, 1, x, y, r);
    cg.addColorStop(0, 'rgba(26, 23, 20, 0.62)');
    cg.addColorStop(0.68, 'rgba(42, 37, 32, 0.40)');
    cg.addColorStop(1, 'rgba(128, 113, 92, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(136, 120, 98, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Fine gravel, pebbles, and shell-casing grit noise
  for (let i = 0; i < 7800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 2.6;
    const bright = rand() > 0.48;
    ctx.fillStyle = bright ? 'rgba(154, 138, 114, 0.22)' : 'rgba(30, 26, 22, 0.26)';
    ctx.fillRect(x, y, w, w);
  }

  // Subtle military topographic / sector grid lines
  ctx.strokeStyle = 'rgba(210, 194, 148, 0.10)';
  ctx.lineWidth = 1.2;
  const step = size / 10;
  for (let g = 0; g <= size; g += step) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(size, g);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createConcretePadTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRandom(8812);

  ctx.fillStyle = '#5a5f61';
  ctx.fillRect(0, 0, size, size);

  // Concrete slab seams
  ctx.strokeStyle = 'rgba(28, 31, 33, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
  }

  // Oil stains & weathering
  for (let i = 0; i < 45; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 5 + rand() * 22;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(30,32,34,0.22)' : 'rgba(130,132,126,0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faded military hazard border stripe
  ctx.strokeStyle = 'rgba(204, 158, 52, 0.65)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  // Center tactical cross mark
  ctx.strokeStyle = 'rgba(218, 214, 198, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(size / 2 - 28, size / 2);
  ctx.lineTo(size / 2 + 28, size / 2);
  ctx.moveTo(size / 2, size / 2 - 28);
  ctx.lineTo(size / 2, size / 2 + 28);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createWeatheredMetalTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRandom(9901);

  // Neutral grey steel base so material color tints cleanly
  ctx.fillStyle = '#c8c8c4';
  ctx.fillRect(0, 0, size, size);

  // Armor plate seams
  ctx.strokeStyle = 'rgba(30, 34, 36, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.5);
  ctx.lineTo(size, size * 0.5);
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size * 0.5, size);
  ctx.stroke();

  // Scratches & brushed wear
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 26;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(245, 245, 240, 0.25)' : 'rgba(55, 52, 48, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 6);
    ctx.stroke();
  }

  // Grime / rust specks
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 5;
    ctx.fillStyle = rand() > 0.7 ? 'rgba(110, 74, 48, 0.18)' : 'rgba(42, 42, 40, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rivet dots along seams
  ctx.fillStyle = 'rgba(40, 44, 46, 0.55)';
  for (let p = 14; p < size; p += 28) {
    ctx.fillRect(p, 10, 3, 3);
    ctx.fillRect(p, size - 13, 3, 3);
    ctx.fillRect(10, p, 3, 3);
    ctx.fillRect(size - 13, p, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createChitinTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRandom(3319);

  ctx.fillStyle = '#5c4943';
  ctx.fillRect(0, 0, size, size);

  // Craggy organic striations
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 8 + rand() * 34;
    const h = 3 + rand() * 8;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(34, 24, 22, 0.36)' : 'rgba(118, 86, 72, 0.28)';
    ctx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = 'rgba(165, 92, 52, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, 2 + rand() * 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createScorchTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRandom(7177);

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx * 0.92);
  g.addColorStop(0, 'rgba(12, 10, 9, 0.88)');
  g.addColorStop(0.45, 'rgba(22, 19, 17, 0.62)');
  g.addColorStop(0.78, 'rgba(38, 32, 26, 0.25)');
  g.addColorStop(1, 'rgba(38, 32, 26, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, cx * 0.95, 0, Math.PI * 2);
  ctx.fill();

  // Radial soot streaks
  for (let i = 0; i < 24; i++) {
    const ang = rand() * Math.PI * 2;
    const len = 26 + rand() * 30;
    ctx.strokeStyle = 'rgba(14, 12, 11, 0.45)';
    ctx.lineWidth = 2 + rand() * 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  return tex;
}

// Shared geometries & textures cache (reused across all units & restarts)
