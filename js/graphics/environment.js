'use strict';

// Build static warzone terrain & military/basalt landmarks
const worldGroup = new THREE.Group();
scene.add(worldGroup);

function buildEnvironment() {
  // Main ground plane (260x260 warzone)
  const groundMat = new THREE.MeshStandardMaterial({
    map: ASSETS.terrainTex,
    roughness: 0.94,
    metalness: 0.04
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(CONFIG.WORLD.SIZE, CONFIG.WORLD.SIZE), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // Southern reinforced concrete Drop Pad
  const padMat = new THREE.MeshStandardMaterial({
    map: ASSETS.padTex,
    roughness: 0.88,
    metalness: 0.08
  });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(56, 0.24, 30), padMat);
  pad.position.set(CONFIG.WORLD.PAD_POS.x, 0.06, CONFIG.WORLD.PAD_POS.z);
  pad.receiveShadow = true;
  worldGroup.add(pad);

  // Tactical perimeter blast barriers & beacon towers along Drop Pad edges
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x676b68, roughness: 0.9, metalness: 0.1 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xd99b32, emissive: 0xc88016, emissiveIntensity: 1.1 });
  const px = CONFIG.WORLD.PAD_POS.x;
  const pz = CONFIG.WORLD.PAD_POS.z;
  const padCorners = [
    [px - 29.5, pz - 15.5], [px + 29.5, pz - 15.5],
    [px - 29.5, pz + 15.5], [px + 29.5, pz + 15.5]
  ];
  padCorners.forEach(function (pt) {
    const pillar = new THREE.Mesh(ASSETS.box1, barrierMat);
    pillar.scale.set(1.6, 3.2, 1.6);
    pillar.position.set(pt[0], 1.6, pt[1]);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    worldGroup.add(pillar);

    const lightCap = new THREE.Mesh(ASSETS.box1, beaconMat);
    lightCap.scale.set(0.85, 0.5, 0.85);
    lightCap.position.set(pt[0], 3.45, pt[1]);
    worldGroup.add(lightCap);
  });

  // Low concrete defensive revetment walls flanking the Drop Pad
  const wallOffsets = [
    { x: px - 29.5, z: pz, sx: 1.4, sy: 1.7, sz: 18 },
    { x: px + 29.5, z: pz, sx: 1.4, sy: 1.7, sz: 18 },
    { x: px - 16, z: pz - 15.5, sx: 14, sy: 1.5, sz: 1.4 },
    { x: px + 16, z: pz - 15.5, sx: 14, sy: 1.5, sz: 1.4 }
  ];
  wallOffsets.forEach(function (w) {
    const wall = new THREE.Mesh(ASSETS.box1, barrierMat);
    wall.scale.set(w.sx, w.sy, w.sz);
    wall.position.set(w.x, w.sy * 0.5, w.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    worldGroup.add(wall);
  });

  // 5 Northern Hive Breach volcanic fissures with jagged chimneys & glowing magma/acid pits
  const fissureMat = new THREE.MeshStandardMaterial({ color: 0x241e1c, roughness: 0.98 });
  const chimneyMat = new THREE.MeshStandardMaterial({ color: 0x3b2c28, map: ASSETS.chitinTex, roughness: 0.94, metalness: 0.08 });
  const breachGlowMat = new THREE.MeshStandardMaterial({ color: 0xd8481c, emissive: 0xb82e0c, emissiveIntensity: 1.15 });
  const rand = seededRandom(5510);

  CONFIG.WORLD.SPAWN_ZONES.forEach(function (z) {
    const pit = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 9.6, 0.55, 10), fissureMat);
    pit.position.set(z.x, 0.12, z.z);
    pit.receiveShadow = true;
    worldGroup.add(pit);

    const rim = new THREE.Mesh(new THREE.RingGeometry(6.4, 8.2, 16), breachGlowMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(z.x, 0.42, z.z);
    worldGroup.add(rim);

    const core = new THREE.Mesh(new THREE.CircleGeometry(4.2, 10), breachGlowMat);
    core.rotation.x = -Math.PI / 2;
    core.position.set(z.x, 0.41, z.z);
    worldGroup.add(core);

    // Jagged volcanic chitin spires encircling the rear half of each hive chimney
    for (let s = 0; s < 5; s++) {
      const ang = -Math.PI * 0.15 + (s / 4) * Math.PI * 1.3 - Math.PI * 0.5;
      const rad = 7.4 + rand() * 2.2;
      const spireH = 5.5 + rand() * 6.5;
      const spire = new THREE.Mesh(ASSETS.cone1, chimneyMat);
      spire.scale.set(2.8 + rand() * 1.6, spireH, 2.8 + rand() * 1.6);
      spire.position.set(z.x + Math.cos(ang) * rad, spireH * 0.42, z.z + Math.sin(ang) * rad);
      spire.rotation.y = rand() * Math.PI;
      spire.rotation.z = (rand() - 0.5) * 0.25;
      spire.castShadow = true;
      spire.receiveShadow = true;
      worldGroup.add(spire);
    }
  });

  // Vertex-displaced rugged basalt perimeter canyon ridges framing the 260x260 warzone
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x45403b, roughness: 0.95, metalness: 0.05 });
  const ridgeGeo = new THREE.DodecahedronGeometry(0.65, 1);
  const posAttr = ridgeGeo.attributes.position;
  for (let vi = 0; vi < posAttr.count; vi++) {
    const vx = posAttr.getX(vi);
    const vy = posAttr.getY(vi);
    const vz = posAttr.getZ(vi);
    const n = 0.78 + 0.36 * Math.sin(vx * 7.1 + vz * 5.3 + vy * 4.7);
    posAttr.setXYZ(vi, vx * n, vy * (vy > 0 ? n * 1.12 : 0.85), vz * n);
  }
  ridgeGeo.computeVertexNormals();
  ASSETS.ridgeGeo = ridgeGeo;

  const rockSpecs = [];
  // Outer canyon wall ring
  for (let i = 0; i < 52; i++) {
    const angle = (i / 52) * Math.PI * 2;
    const dist = 114 + rand() * 14;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    // Keep northern hive approach open across the 5 breach fissures
    if (z < -82 && Math.abs(x) < 92) continue;
    rockSpecs.push({
      x: x,
      z: z,
      sx: 10 + rand() * 14,
      sy: 8 + rand() * 18,
      sz: 10 + rand() * 14,
      ry: rand() * Math.PI
    });
  }
  // Mid-field flank rock formations (outside primary armored highway lanes)
  const flankRocks = [
    { x: -94, z: 18,  sx: 8.5, sy: 6.5, sz: 9.2, ry: 0.5 },
    { x: 94,  z: -12, sx: 9.2, sy: 7.4, sz: 8.4, ry: 1.4 },
    { x: -90, z: -48, sx: 7.8, sy: 5.8, sz: 8.6, ry: 2.1 },
    { x: 90,  z: 46,  sx: 8.4, sy: 5.4, sz: 9.4, ry: 0.9 },
    { x: -58, z: 72,  sx: 7.2, sy: 5.2, sz: 7.4, ry: 1.8 },
    { x: 58,  z: 72,  sx: 7.4, sy: 5.6, sz: 7.2, ry: 2.6 }
  ];
  rockSpecs.push.apply(rockSpecs, flankRocks);

  rockSpecs.forEach(function (rs) {
    const mesh = new THREE.Mesh(ridgeGeo, rockMat);
    mesh.scale.set(rs.sx, rs.sy, rs.sz);
    mesh.position.set(rs.x, rs.sy * 0.34, rs.z);
    mesh.rotation.y = rs.ry;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
  });
}
buildEnvironment();

// Selection rings container (one ring per mech)
