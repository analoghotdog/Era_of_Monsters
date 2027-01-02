'use strict';

const unitRingGroup = new THREE.Group();
scene.add(unitRingGroup);

// 3D Base Placement Ghost Preview (shown while placing a Forward Base)
const placementGhostGroup = new THREE.Group();
placementGhostGroup.visible = false;
const ghostBasePad = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.4, 9.6), ASSETS.ghostValidMat);
ghostBasePad.position.y = 0.7;
placementGhostGroup.add(ghostBasePad);
const ghostRing = new THREE.Mesh(ASSETS.ringUnit, ASSETS.ghostValidMat);
ghostRing.rotation.x = -Math.PI / 2;
ghostRing.position.y = 0.25;
ghostRing.scale.setScalar(CONFIG.BASES.RADIUS + 1.2);
placementGhostGroup.add(ghostRing);
const ghostCoverageRing = new THREE.Mesh(ASSETS.ringUnit, ASSETS.ghostValidMat);
ghostCoverageRing.rotation.x = -Math.PI / 2;
ghostCoverageRing.position.y = 0.18;
ghostCoverageRing.scale.setScalar(CONFIG.BASES.RALLY_RING_RADIUS);
placementGhostGroup.add(ghostCoverageRing);
scene.add(placementGhostGroup);

function updatePlacementGhostVisual() {
  placementGhostGroup.visible = state.placingBase && state.phase === 'playing';
  if (!placementGhostGroup.visible) return;
  placementGhostGroup.position.set(state.placementPos.x, 0, state.placementPos.z);
  const mat = state.placementValid ? ASSETS.ghostValidMat : ASSETS.ghostInvalidMat;
  ghostBasePad.material = mat;
  ghostRing.material = mat;
  ghostCoverageRing.material = mat;
}

// VFX Pools (zero runtime mesh allocations)
const vfxGroup = new THREE.Group();
scene.add(vfxGroup);

// 1) Tracers (autocannon shells, heavy rail slugs, SRM streaks, mini-mech fire, bio-mortar globs)
const tracerPool = [];
for (let i = 0; i < CONFIG.RENDER.MAX_TRACERS; i++) {
  const m = new THREE.Mesh(ASSETS.tracerGeo, ASSETS.tracerMat.clone());
  m.visible = false;
  vfxGroup.add(m);
  tracerPool.push({
    mesh: m,
    active: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    target: new THREE.Vector3(),
    targetUnit: null,
    damage: 0,
    life: 0,
    maxLife: 0.55,
    isEnemyMortar: false,
    heavy: false,
    isSrm: false,
    baseScale: new THREE.Vector3(1, 1, 1)
  });
}

// 2) Muzzle flash meshes + zero-recompile PointLights (kept visible w/ intensity 0 when idle)
const flashPool = [];
for (let i = 0; i < 18; i++) {
  const m = new THREE.Mesh(ASSETS.flashGeo, ASSETS.flashMat);
  m.visible = false;
  vfxGroup.add(m);
  flashPool.push({ mesh: m, active: false, life: 0, maxLife: 0.065 });
}
const flashLights = [];
for (let i = 0; i < CONFIG.RENDER.MAX_FLASH_LIGHTS; i++) {
  const pl = new THREE.PointLight(0xffb44c, 0, 22, 2);
  pl.visible = true; // Always visible with intensity 0 to prevent Three.js shader recompilation hitches
  scene.add(pl);
  flashLights.push({ light: pl, life: 0, maxLife: 0.085 });
}

// 3) Smoke & impact spark particles
const particlePool = [];
for (let i = 0; i < CONFIG.RENDER.MAX_PARTICLES; i++) {
  const isSpark = i < 52;
  const mat = new THREE.MeshBasicMaterial({
    color: isSpark ? 0xffbe59 : 0x4b4a48,
    transparent: true,
    opacity: 0.85
  });
  const m = new THREE.Mesh(isSpark ? ASSETS.sparkGeo : ASSETS.smokeGeo, mat);
  m.visible = false;
  vfxGroup.add(m);
  particlePool.push({
    mesh: m,
    isSpark: isSpark,
    active: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    life: 0,
    maxLife: 0.5,
    startScale: 1,
    endScale: 2
  });
}

// 4) Expanding Blast Shockwave Rings (multi-stage explosions)
const shockwavePool = [];
for (let i = 0; i < CONFIG.RENDER.MAX_SHOCKWAVES; i++) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffb858,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const m = new THREE.Mesh(ASSETS.shockRingGeo, mat);
  m.rotation.x = -Math.PI / 2;
  m.visible = false;
  vfxGroup.add(m);
  shockwavePool.push({
    mesh: m,
    active: false,
    life: 0,
    maxLife: 0.36,
    startRadius: 0.8,
    endRadius: 6.5
  });
}

function spawnShockwave(x, z, endRadius, colorHex, maxLife) {
  for (let i = 0; i < shockwavePool.length; i++) {
    const sw = shockwavePool[i];
    if (sw.active) continue;
    sw.active = true;
    sw.life = maxLife || 0.36;
    sw.maxLife = sw.life;
    sw.startRadius = 0.7;
    sw.endRadius = endRadius || 5.5;
    sw.mesh.position.set(x, 0.32, z);
    sw.mesh.material.color.setHex(colorHex || 0xffb858);
    sw.mesh.material.opacity = 0.92;
    sw.mesh.scale.setScalar(sw.startRadius);
    sw.mesh.visible = true;
    return;
  }
}

function addCameraShake(amount) {
  state.cameraShake = Math.min(1.8, state.cameraShake + amount);
}

// 5) Persistent ground scorch decals (ring-buffered pool)
const scorchPool = [];
let scorchCursor = 0;
for (let i = 0; i < CONFIG.RENDER.MAX_SCORCHES; i++) {
  const mat = new THREE.MeshBasicMaterial({
    map: ASSETS.scorchTex,
    transparent: true,
    opacity: 0.84,
    depthWrite: false
  });
  const m = new THREE.Mesh(ASSETS.plane1, mat);
  m.rotation.x = -Math.PI / 2;
  m.visible = false;
  vfxGroup.add(m);
  scorchPool.push(m);
}

function spawnScorch(x, z, diameter) {
  const m = scorchPool[scorchCursor];
  scorchCursor = (scorchCursor + 1) % scorchPool.length;
  m.position.set(x, 0.08 + scorchCursor * 0.0005, z);
  m.scale.set(diameter, diameter, 1);
  m.rotation.z = Math.random() * Math.PI * 2;
  m.visible = true;
}

function clearScorches() {
  for (let i = 0; i < scorchPool.length; i++) scorchPool[i].visible = false;
  scorchCursor = 0;
}

function spawnParticle(x, y, z, vx, vy, vz, isSpark, startScale, endScale, maxLife, colorHex) {
  for (let i = 0; i < particlePool.length; i++) {
    const p = particlePool[i];
    if (p.active || p.isSpark !== isSpark) continue;
    p.active = true;
    p.pos.set(x, y, z);
    p.vel.set(vx, vy, vz);
    p.life = maxLife;
    p.maxLife = maxLife;
    p.startScale = startScale;
    p.endScale = endScale;
    p.mesh.material.color.setHex(colorHex);
    p.mesh.material.opacity = isSpark ? 1.0 : 0.72;
    p.mesh.scale.setScalar(startScale);
    p.mesh.position.copy(p.pos);
    p.mesh.visible = true;
    return;
  }
}

function spawnImpactBurst(pos, heavy) {
  const sparks = heavy ? 8 : 3;
  for (let i = 0; i < sparks; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (heavy ? 10 : 5) + Math.random() * 8;
    spawnParticle(
      pos.x, pos.y, pos.z,
      Math.cos(a) * spd, 3 + Math.random() * 6, Math.sin(a) * spd,
      true, heavy ? 1.15 : 0.75, 0.15, 0.22 + Math.random() * 0.18,
      Math.random() > 0.4 ? 0xffc65c : 0xff7a38
    );
  }
  const puffs = heavy ? 4 : 2;
  for (let i = 0; i < puffs; i++) {
    spawnParticle(
      pos.x + (Math.random() - 0.5) * 1.1,
      pos.y + 0.3,
      pos.z + (Math.random() - 0.5) * 1.1,
      (Math.random() - 0.5) * 2.2, 2.5 + Math.random() * 2.5, (Math.random() - 0.5) * 2.2,
      false, heavy ? 1.25 : 0.65, heavy ? 3.4 : 1.8, 0.55 + Math.random() * 0.35,
      heavy ? 0x2a2826 : 0x5c5852
    );
  }
  if (heavy) {
    spawnShockwave(pos.x, pos.z, 4.4, 0xff9e42, 0.28);
    if (pos.y < 2.6) {
      spawnScorch(pos.x, pos.z, 5.2 + Math.random() * 2.0);
    }
  }
}

function spawnExplosion(pos, scale, tintHex) {
  const s = scale || 1.0;
  spawnShockwave(pos.x, pos.z, 5.2 * s, tintHex || 0xff9a3c, 0.38 + 0.08 * s);
  // Core flash sphere
  for (let i = 0; i < flashPool.length; i++) {
    const f = flashPool[i];
    if (f.active) continue;
    f.active = true;
    f.life = 0.11;
    f.maxLife = 0.11;
    f.mesh.position.set(pos.x, Math.max(0.8, pos.y), pos.z);
    f.mesh.scale.setScalar(2.4 * s);
    f.mesh.visible = true;
    break;
  }
  // Sparks + billowing dark smoke
  const sparks = Math.round(8 * s);
  for (let i = 0; i < sparks; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (8 + Math.random() * 11) * Math.sqrt(s);
    spawnParticle(
      pos.x, Math.max(0.6, pos.y), pos.z,
      Math.cos(a) * spd, 4 + Math.random() * 8, Math.sin(a) * spd,
      true, 1.25 * Math.min(1.4, s), 0.15, 0.32 + Math.random() * 0.25,
      Math.random() > 0.35 ? 0xffc852 : (tintHex || 0xff5a24)
    );
  }
  const puffs = Math.round(6 * s);
  for (let i = 0; i < puffs; i++) {
    spawnParticle(
      pos.x + (Math.random() - 0.5) * 1.8 * s,
      0.7 + Math.random() * 1.2,
      pos.z + (Math.random() - 0.5) * 1.8 * s,
      (Math.random() - 0.5) * 3.8 * s, (3.2 + Math.random() * 3.2) * Math.sqrt(s), (Math.random() - 0.5) * 3.8 * s,
      false, 1.1 * s, 3.8 * s, 0.75 + Math.random() * 0.55,
      i < 2 ? 0x7a4a28 : 0x262422
    );
  }
  spawnScorch(pos.x, pos.z, 5.5 * s + Math.random() * 1.6);
  addCameraShake(0.32 * s);
}

function spawnHeatSteam(mech, heavyBurst) {
  const count = heavyBurst ? 4 : 1;
  const topY = mech.height * 0.85;
  for (let i = 0; i < count; i++) {
    const side = (i % 2 === 0 ? -1 : 1) * 0.7;
    spawnParticle(
      mech.pos.x + side + (Math.random() - 0.5) * 0.5,
      topY,
      mech.pos.z + (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 1.6,
      (heavyBurst ? 5.5 : 3.2) + Math.random() * 2.2,
      (Math.random() - 0.5) * 1.6,
      false,
      heavyBurst ? 0.9 : 0.55,
      heavyBurst ? 2.8 : 1.8,
      heavyBurst ? 0.72 : 0.52,
      mech.overheated ? 0xd8d5ce : 0xb5b8ba
    );
  }
}

function spawnMuzzleFlash(worldPos, colorHex) {
  for (let i = 0; i < flashPool.length; i++) {
    const f = flashPool[i];
    if (f.active) continue;
    f.active = true;
    f.life = f.maxLife;
    f.mesh.position.copy(worldPos);
    f.mesh.scale.setScalar(0.95 + Math.random() * 0.55);
    f.mesh.visible = true;
    break;
  }
  for (let i = 0; i < flashLights.length; i++) {
    const fl = flashLights[i];
    if (fl.life > 0) continue;
    fl.light.color.setHex(colorHex || 0xffb44c);
    fl.light.position.copy(worldPos);
    fl.light.intensity = 3.4;
    fl.life = fl.maxLife;
    break;
  }
  // Light muzzle smoke puff
  spawnParticle(
    worldPos.x, worldPos.y, worldPos.z,
    (Math.random() - 0.5) * 1.5, 1.8 + Math.random() * 1.2, (Math.random() - 0.5) * 1.5,
    false, 0.5, 1.6, 0.42, 0x6f6a61
  );
}

function clearVfx() {
  tracerPool.forEach(function (t) {
    t.active = false;
    t.mesh.visible = false;
    t.targetUnit = null;
    t.isEnemyMortar = false;
    t.heavy = false;
    t.isSrm = false;
    t.mesh.scale.set(1, 1, 1);
  });
  flashPool.forEach(function (f) { f.active = false; f.mesh.visible = false; });
  flashLights.forEach(function (fl) { fl.life = 0; fl.light.intensity = 0; });
  particlePool.forEach(function (p) { p.active = false; p.mesh.visible = false; });
  shockwavePool.forEach(function (sw) { sw.active = false; sw.mesh.visible = false; });
  clearScorches();
}

function updateVfx(dt) {
  for (let i = 0; i < flashPool.length; i++) {
    const f = flashPool[i];
    if (!f.active) continue;
    f.life -= dt;
    if (f.life <= 0) {
      f.active = false;
      f.mesh.visible = false;
    } else {
      const k = f.life / f.maxLife;
      f.mesh.scale.setScalar(0.4 + k * 1.1);
    }
  }

  for (let i = 0; i < flashLights.length; i++) {
    const fl = flashLights[i];
    if (fl.life <= 0) continue;
    fl.life -= dt;
    if (fl.life <= 0) {
      fl.light.intensity = 0;
    } else {
      fl.light.intensity = 3.4 * (fl.life / fl.maxLife);
    }
  }

  for (let i = 0; i < shockwavePool.length; i++) {
    const sw = shockwavePool[i];
    if (!sw.active) continue;
    sw.life -= dt;
    if (sw.life <= 0) {
      sw.active = false;
      sw.mesh.visible = false;
    } else {
      const t = 1 - sw.life / sw.maxLife;
      const ease = 1 - (1 - t) * (1 - t);
      sw.mesh.scale.setScalar(sw.startRadius + (sw.endRadius - sw.startRadius) * ease);
      sw.mesh.material.opacity = (1 - t) * 0.88;
    }
  }

  for (let i = 0; i < particlePool.length; i++) {
    const p = particlePool[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    if (p.isSpark) {
      p.vel.y -= 24 * dt;
    }
    p.pos.addScaledVector(p.vel, dt);
    if (p.pos.y < 0.15) {
      p.pos.y = 0.15;
      p.vel.multiplyScalar(0.4);
    }
    p.mesh.position.copy(p.pos);
    const t = 1 - (p.life / p.maxLife);
    p.mesh.scale.setScalar(p.startScale + (p.endScale - p.startScale) * t);
    p.mesh.material.opacity = (1 - t) * (p.isSpark ? 1.0 : 0.68);
  }
}

// Command ground marker rings (move / attack visual feedback)
const markerPool = [];
for (let i = 0; i < 10; i++) {
  const mat = new THREE.MeshBasicMaterial({
    color: CONFIG.COLORS.MOVE_MARKER,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const m = new THREE.Mesh(ASSETS.ringUnit, mat);
  m.rotation.x = -Math.PI / 2;
  m.visible = false;
  vfxGroup.add(m);
  markerPool.push({ mesh: m, active: false, life: 0, maxLife: 0.75 });
}

function spawnCommandMarker(x, z, isAttack) {
  for (let i = 0; i < markerPool.length; i++) {
    const mk = markerPool[i];
    if (mk.active) continue;
    mk.active = true;
    mk.life = mk.maxLife;
    mk.mesh.position.set(x, 0.22, z);
    mk.mesh.material.color.setHex(isAttack ? CONFIG.COLORS.ATTACK_MARKER : CONFIG.COLORS.MOVE_MARKER);
    mk.mesh.scale.setScalar(isAttack ? 3.2 : 1.4);
    mk.mesh.visible = true;
    return;
  }
}

function updateCommandMarkers(dt) {
  for (let i = 0; i < markerPool.length; i++) {
    const mk = markerPool[i];
    if (!mk.active) continue;
    mk.life -= dt;
    if (mk.life <= 0) {
      mk.active = false;
      mk.mesh.visible = false;
      continue;
    }
    const t = 1 - mk.life / mk.maxLife;
    const base = mk.mesh.material.color.getHex() === CONFIG.COLORS.ATTACK_MARKER ? 3.6 : 0.8;
    mk.mesh.scale.setScalar(base + t * 2.4);
    mk.mesh.material.opacity = (1 - t) * 0.88;
  }
}

// Resize & coordinate helpers
