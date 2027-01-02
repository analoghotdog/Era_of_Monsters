'use strict';

function buildMonsterMesh(typeKey) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const isRavager = typeKey === 'RAVAGER';
  const isHound = typeKey === 'SKITTERHOUND';
  const BOSS_SCALES = { MINI_BOSS: 1.3, BOSS: 1.7, ULTRA_BOSS: 2.25 };
  const isBoss = !!BOSS_SCALES[typeKey];
  const isSlag = typeKey === 'SLAGBACK' || isBoss;

  // Lightweight swarm bug rig for BM-04 RAVAGER (5 meshes + shadow disc, no shadow-map cost)
  if (isRavager) {
    const baseBodyY = 0.95;
    bodyPivot.position.set(0, baseBodyY, 0);
    root.add(bodyPivot);

    const shadow = new THREE.Mesh(ASSETS.shadowDiscGeo, ASSETS.shadowDiscMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.08;
    shadow.scale.setScalar(1.05);
    root.add(shadow);

    const thorax = new THREE.Mesh(ASSETS.box1, ASSETS.ravagerShellMat);
    thorax.scale.set(1.1, 0.72, 1.95);
    bodyPivot.add(thorax);

    const ridge = new THREE.Mesh(ASSETS.cone1, ASSETS.kragmawPlateMat);
    ridge.scale.set(0.75, 1.15, 1.45);
    ridge.position.set(0, 0.42, -0.35);
    ridge.rotation.x = -0.5;
    bodyPivot.add(ridge);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.12, 1.05);
    bodyPivot.add(headPivot);

    const skull = new THREE.Mesh(ASSETS.box1, ASSETS.kragmawPlateMat);
    skull.scale.set(0.92, 0.62, 0.96);
    headPivot.add(skull);

    const eyes = new THREE.Mesh(ASSETS.box1, ASSETS.ravagerGlowMat);
    eyes.scale.set(0.72, 0.22, 0.25);
    eyes.position.set(0, 0.10, 0.45);
    headPivot.add(eyes);

    const jaw = new THREE.Mesh(ASSETS.box1, ASSETS.ravagerShellMat);
    jaw.scale.set(0.76, 0.26, 0.85);
    jaw.position.set(0, -0.24, 0.34);
    headPivot.add(jaw);

    // Twin scythe forelimbs
    const legs = [];
    [-0.68, 0.68].forEach(function (lx, idx) {
      const limb = new THREE.Group();
      limb.position.set(lx, -0.1, 0.35);
      const blade = new THREE.Mesh(ASSETS.box1, ASSETS.kragmawPlateMat);
      blade.scale.set(0.26, 0.92, 0.55);
      blade.position.set(lx > 0 ? 0.14 : -0.14, -0.36, 0.2);
      limb.add(blade);
      bodyPivot.add(limb);
      legs.push({ pivot: limb, phase: idx * Math.PI });
    });

    const tail = new THREE.Mesh(ASSETS.cone1, ASSETS.ravagerShellMat);
    tail.scale.set(0.45, 1.35, 0.45);
    tail.rotation.x = -Math.PI * 0.56;
    tail.position.set(0, 0.02, -1.45);
    bodyPivot.add(tail);

    return {
      root: root,
      baseBodyY: baseBodyY,
      bodyPivot: bodyPivot,
      headPivot: headPivot,
      jaw: jaw,
      legs: legs,
      tail: tail,
      flashMaterials: [],
      glowMat: ASSETS.ravagerGlowMat
    };
  }

  const bodyBaseY = isHound ? 1.65 : (isSlag ? 3.85 : 2.55);
  bodyPivot.position.set(0, bodyBaseY, 0);
  root.add(bodyPivot);

  const baseMat = ASSETS.kragmawBaseMat.clone();
  const plateMat = ASSETS.kragmawPlateMat.clone();
  if (isHound) {
    baseMat.color.setHex(0x6e5a44);
    plateMat.color.setHex(0x3a322c);
  } else if (isSlag) {
    baseMat.color.setHex(0x4a3d3a);
    plateMat.color.setHex(0x282424);
  }
  const glowMat = new THREE.MeshStandardMaterial({
    color: typeKey === 'MINI_BOSS' ? 0xff4422 : (typeKey === 'BOSS' ? 0xff2266 : (isSlag ? 0x99ee38 : (isHound ? 0xffb830 : 0xff5a22))),
    emissive: isSlag ? 0x66bb18 : (isHound ? 0xdd7a10 : 0xff3c10),
    emissiveIntensity: 1.65,
    roughness: 0.38
  });

  // Torso chassis per monster type
  const thorax = new THREE.Mesh(ASSETS.box1, baseMat);
  if (isHound) {
    thorax.scale.set(1.75, 1.25, 3.25);
  } else if (isSlag) {
    thorax.scale.set(4.95, 3.55, 5.6);
  } else {
    thorax.scale.set(3.3, 2.45, 4.4);
  }
  thorax.castShadow = true;
  thorax.receiveShadow = true;
  bodyPivot.add(thorax);

  // Dorsal armor plates / bio-furnace mortar stacks
  const plateCount = isSlag ? 5 : (isHound ? 3 : 4);
  for (let i = 0; i < plateCount; i++) {
    const plate = new THREE.Mesh(ASSETS.box1, plateMat);
    if (isHound) {
      plate.scale.set(1.9 - i * 0.2, 0.55, 0.8);
      plate.position.set(0, 0.65 - i * 0.05, 0.9 - i * 0.95);
    } else if (isSlag) {
      plate.scale.set(5.25 - i * 0.35, 1.35, 1.15);
      plate.position.set(0, 1.85 - i * 0.08, 1.9 - i * 1.12);
    } else {
      plate.scale.set(3.6 - i * 0.25, 0.95, 1.05);
      plate.position.set(0, 1.25 - i * 0.08, 1.3 - i * 1.12);
    }
    plate.rotation.x = 0.24;
    plate.castShadow = true;
    bodyPivot.add(plate);
  }

  // Glowing dorsal vents / Slagback mortar furnace core + exhaust chimneys
  if (isSlag) {
    const furnace = new THREE.Mesh(ASSETS.cyl1, glowMat);
    furnace.scale.set(2.35, 2.2, 2.35);
    furnace.position.set(0, 2.75, -0.35);
    furnace.rotation.x = -0.22;
    bodyPivot.add(furnace);

    const coreOrb = new THREE.Mesh(ASSETS.sphere1, ASSETS.slagCoreMat);
    coreOrb.scale.setScalar(2.45);
    coreOrb.position.set(0, 3.55, -0.45);
    bodyPivot.add(coreOrb);

    [-1.65, 1.65].forEach(function (vx) {
      const sideCore = new THREE.Mesh(ASSETS.box1, glowMat);
      sideCore.scale.set(0.55, 1.35, 2.4);
      sideCore.position.set(vx, 1.55, 0.4);
      bodyPivot.add(sideCore);
    });
    [-1.3, 0, 1.3].forEach(function (cx) {
      const stack = new THREE.Mesh(ASSETS.cyl1, plateMat);
      stack.scale.set(0.62, 1.65, 0.62);
      stack.position.set(cx, 3.1, -1.55);
      stack.rotation.x = -0.35;
      bodyPivot.add(stack);
    });
  } else {
    [-0.5, -1.55].forEach(function (vz) {
      const vent = new THREE.Mesh(ASSETS.box1, glowMat);
      vent.scale.set(isHound ? 0.75 : 1.4, isHound ? 0.22 : 0.35, isHound ? 0.32 : 0.45);
      vent.position.set(0, isHound ? 0.85 : 1.55, vz);
      bodyPivot.add(vent);
    });
  }

  // Head & jaw
  const headPivot = new THREE.Group();
  headPivot.position.set(0, isSlag ? 0.4 : (isHound ? 0.22 : 0.32), isHound ? 1.85 : (isSlag ? 3.25 : 2.45));
  bodyPivot.add(headPivot);

  const skull = new THREE.Mesh(ASSETS.box1, plateMat);
  skull.scale.set(isHound ? 1.35 : (isSlag ? 3.15 : 2.2), isHound ? 1.05 : (isSlag ? 2.45 : 1.75), isHound ? 1.65 : (isSlag ? 2.7 : 2.1));
  skull.castShadow = true;
  headPivot.add(skull);

  const jaw = new THREE.Mesh(ASSETS.box1, baseMat);
  jaw.scale.set(isHound ? 1.05 : (isSlag ? 2.55 : 1.7), isHound ? 0.42 : (isSlag ? 0.95 : 0.65), isHound ? 1.3 : (isSlag ? 2.15 : 1.65));
  jaw.position.set(0, isHound ? -0.48 : (isSlag ? -1.05 : -0.78), isHound ? 0.28 : 0.38);
  headPivot.add(jaw);

  // Kragmaw serrated pincer mandibles + glowing throat maw
  if (!isHound && !isSlag) {
    [-0.86, 0.86].forEach(function (mx) {
      const mandible = new THREE.Mesh(ASSETS.cone1, plateMat);
      mandible.scale.set(0.42, 1.45, 0.42);
      mandible.position.set(mx, -0.58, 1.42);
      mandible.rotation.x = Math.PI * 0.46;
      mandible.rotation.z = mx > 0 ? 0.32 : -0.32;
      headPivot.add(mandible);
    });
    const throat = new THREE.Mesh(ASSETS.sphere1, glowMat);
    throat.scale.set(0.95, 0.65, 0.75);
    throat.position.set(0, -0.35, 1.02);
    headPivot.add(throat);
  }

  // Horns / tusks / crest
  const hornX = isHound ? 0.48 : (isSlag ? 1.35 : 0.85);
  [-hornX, hornX].forEach(function (hx) {
    const horn = new THREE.Mesh(ASSETS.cone1, plateMat);
    horn.scale.set(isHound ? 0.34 : (isSlag ? 0.85 : 0.55), isHound ? 1.5 : (isSlag ? 2.8 : 2.1), isHound ? 0.34 : (isSlag ? 0.85 : 0.55));
    horn.position.set(hx, isHound ? 0.52 : 0.78, isHound ? 0.25 : 1.35);
    horn.rotation.x = isHound ? -0.65 : Math.PI * 0.38;
    horn.rotation.z = hx > 0 ? -0.25 : 0.25;
    horn.castShadow = true;
    headPivot.add(horn);
  });

  // Glowing eyes
  const eyeX = isHound ? 0.42 : (isSlag ? 0.95 : 0.65);
  const eyeZ = isHound ? 0.8 : (isSlag ? 1.32 : 1.02);
  [-eyeX, eyeX].forEach(function (ex) {
    const eye = new THREE.Mesh(ASSETS.sphere1, glowMat);
    eye.scale.set(isSlag ? 0.58 : 0.42, isSlag ? 0.42 : 0.32, isSlag ? 0.58 : 0.42);
    eye.position.set(ex, 0.16, eyeZ);
    headPivot.add(eye);
  });

  // Four limbs scaled to monster class
  const legs = [];
  const lx = isHound ? 0.95 : (isSlag ? 2.45 : 1.65);
  const lz = isHound ? 1.05 : (isSlag ? 2.05 : 1.45);
  const limbDrop = isHound ? -0.2 : (isSlag ? -0.55 : -0.35);
  const upperH = isHound ? 1.35 : (isSlag ? 3.2 : 2.1);
  const upperW = isHound ? 0.58 : (isSlag ? 1.45 : 0.95);
  const clawY = isHound ? -1.25 : (isSlag ? -2.95 : -1.95);
  [
    { x: -lx, z:  lz, phase: 0 },
    { x:  lx, z:  lz, phase: Math.PI },
    { x: -lx, z: -lz, phase: Math.PI },
    { x:  lx, z: -lz, phase: 0 }
  ].forEach(function (lo) {
    const limb = new THREE.Group();
    limb.position.set(lo.x, limbDrop, lo.z);

    const upper = new THREE.Mesh(ASSETS.box1, baseMat);
    upper.scale.set(upperW, upperH, upperW * 1.1);
    upper.position.set(lo.x > 0 ? 0.22 : -0.22, -upperH * 0.45, 0);
    upper.castShadow = true;
    limb.add(upper);

    const claw = new THREE.Mesh(ASSETS.box1, plateMat);
    claw.scale.set(upperW * 1.2, upperW * 0.55, upperW * 1.55);
    claw.position.set(lo.x > 0 ? 0.26 : -0.26, clawY, 0.25);
    claw.castShadow = true;
    limb.add(claw);

    bodyPivot.add(limb);
    legs.push({ pivot: limb, phase: lo.phase });
  });

  // Tail
  const tail = new THREE.Mesh(ASSETS.cone1, plateMat);
  tail.scale.set(isHound ? 0.52 : (isSlag ? 1.7 : 1.15), isHound ? 2.9 : (isSlag ? 4.3 : 3.2), isHound ? 0.52 : (isSlag ? 1.7 : 1.15));
  tail.rotation.x = -Math.PI * 0.54;
  tail.position.set(0, -0.1, isHound ? -2.6 : (isSlag ? -4.6 : -3.45));
  tail.castShadow = true;
  bodyPivot.add(tail);

  if (BOSS_SCALES[typeKey]) {
    root.scale.setScalar(BOSS_SCALES[typeKey]);
  }
  return {
    root: root,
    baseBodyY: bodyBaseY,
    bodyPivot: bodyPivot,
    headPivot: headPivot,
    jaw: jaw,
    legs: legs,
    tail: tail,
    flashMaterials: [baseMat, plateMat],
    glowMat: glowMat
  };
}

// Forward Mech-Bay Base model (player-placeable mini-mech factory)
