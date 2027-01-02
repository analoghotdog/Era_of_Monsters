'use strict';

// =========================================================================
// 3. UNITS — Procedural Mech & Monster models, creation, animation
// =========================================================================
const unitGroup = new THREE.Group();
scene.add(unitGroup);

function buildMechMesh(rosterSpec, classCfg) {
  const root = new THREE.Group();
  const chassisScale = classCfg.key === 'SCOUT' ? 0.86 : (classCfg.key === 'HEAVY' ? 1.16 : 1.0);

  const armorMat = new THREE.MeshStandardMaterial({
    color: rosterSpec.armorTint,
    map: ASSETS.metalTex,
    roughness: 0.68,
    metalness: 0.42
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: rosterSpec.stripeColor,
    map: ASSETS.metalTex,
    roughness: 0.62,
    metalness: 0.35
  });
  const ventGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3a4246,
    emissive: 0x000000,
    emissiveIntensity: 1.0,
    roughness: 0.45,
    metalness: 0.6
  });
  const darkMat = ASSETS.darkSteelMat;
  const gunMat = ASSETS.gunMetalMat;

  // Legs group (rotates toward movement heading)
  const legsPivot = new THREE.Group();
  root.add(legsPivot);

  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 1.15, 2.75, 0);

    // Hip actuator drum
    const hipJoint = new THREE.Mesh(ASSETS.cyl1, darkMat);
    hipJoint.rotation.z = Math.PI / 2;
    hipJoint.scale.set(0.95, 0.8, 0.95);
    hipJoint.castShadow = true;
    hip.add(hipJoint);

    // Upper thigh armor
    const thigh = new THREE.Mesh(ASSETS.box1, armorMat);
    thigh.scale.set(classCfg.key === 'SCOUT' ? 0.66 : 0.84, 1.45, 0.92);
    thigh.position.set(0, -0.68, 0.12);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    // Knee & lower shin group (reverse-bent armored greave)
    const knee = new THREE.Group();
    knee.position.set(0, -1.32, 0.2);

    const shin = new THREE.Mesh(ASSETS.box1, armorMat);
    shin.scale.set(classCfg.key === 'HEAVY' ? 1.04 : 0.86, 1.55, 1.02);
    shin.position.set(0, -0.72, -0.15);
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    // Side hydraulic piston
    const piston = new THREE.Mesh(ASSETS.cyl1, gunMat);
    piston.scale.set(0.24, 1.3, 0.24);
    piston.position.set(side * 0.42, -0.62, 0.18);
    knee.add(piston);

    // Heavy armored footpad + toe guard + heel stabilizer
    const foot = new THREE.Mesh(ASSETS.box1, darkMat);
    foot.scale.set(classCfg.key === 'HEAVY' ? 1.42 : 1.14, 0.46, 1.82);
    foot.position.set(0, -1.25, 0.18);
    foot.castShadow = true;
    foot.receiveShadow = true;
    knee.add(foot);

    const kneeCap = new THREE.Mesh(ASSETS.box1, stripeMat);
    kneeCap.scale.set(classCfg.key === 'HEAVY' ? 0.92 : 0.72, 0.54, 0.45);
    kneeCap.position.set(0, -0.12, 0.46);
    knee.add(kneeCap);

    // Calf heat-dissipation louver (glows with reactor heat)
    const calfVent = new THREE.Mesh(ASSETS.box1, ventGlowMat);
    calfVent.scale.set(0.16, 0.55, 0.46);
    calfVent.position.set(side * (classCfg.key === 'HEAVY' ? 0.54 : 0.45), -0.78, -0.15);
    knee.add(calfVent);

    hip.add(knee);
    return { hip: hip, knee: knee };
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  legsPivot.add(leftLeg.hip);
  legsPivot.add(rightLeg.hip);

  // Pelvis / waist block + armored hip skirts
  const pelvis = new THREE.Mesh(ASSETS.box1, darkMat);
  pelvis.scale.set(2.15, 0.82, 1.48);
  pelvis.position.set(0, 2.95, 0);
  pelvis.castShadow = true;
  legsPivot.add(pelvis);

  [-1, 1].forEach(function (side) {
    const skirt = new THREE.Mesh(ASSETS.box1, stripeMat);
    skirt.scale.set(0.28, 0.72, 1.24);
    skirt.position.set(side * 1.18, 2.86, 0.04);
    skirt.rotation.z = side * 0.18;
    legsPivot.add(skirt);
  });
  legsPivot.scale.setScalar(chassisScale);

  // Torso group (twists independently to aim weapons!)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 3.45 * chassisScale, 0);
  root.add(torsoPivot);

  const torsoBody = new THREE.Group();
  torsoBody.scale.setScalar(chassisScale);
  torsoPivot.add(torsoBody);

  // Central reactor hull
  const hull = new THREE.Mesh(ASSETS.box1, armorMat);
  hull.scale.set(
    classCfg.key === 'HEAVY' ? 3.05 : (classCfg.key === 'SCOUT' ? 2.15 : 2.65),
    classCfg.key === 'SCOUT' ? 1.65 : 1.95,
    classCfg.key === 'SCOUT' ? 2.35 : 2.15
  );
  hull.position.set(0, 1.05, 0.05);
  hull.castShadow = true;
  hull.receiveShadow = true;
  torsoBody.add(hull);

  // Sloped glacis chest plate with unit stripe
  const chestPlate = new THREE.Mesh(ASSETS.box1, stripeMat);
  chestPlate.scale.set(classCfg.key === 'HEAVY' ? 2.6 : 2.1, 0.72, 0.42);
  chestPlate.position.set(0, 1.22, 1.15);
  chestPlate.rotation.x = -0.22;
  chestPlate.castShadow = true;
  torsoBody.add(chestPlate);

  // Reactor heat vent grille on chest (glows amber/red as heat builds)
  const chestVent = new THREE.Mesh(ASSETS.box1, ventGlowMat);
  chestVent.scale.set(0.95, 0.24, 0.16);
  chestVent.position.set(0, 0.82, 1.28);
  torsoBody.add(chestVent);

  // Recessed armored cockpit visor + brow canopy hood
  const cockpit = new THREE.Mesh(ASSETS.box1, ASSETS.cockpitMat);
  cockpit.scale.set(classCfg.key === 'SCOUT' ? 1.35 : 1.12, 0.42, 0.35);
  cockpit.position.set(0, 1.56, 1.18);
  torsoBody.add(cockpit);

  const canopyHood = new THREE.Mesh(ASSETS.box1, darkMat);
  canopyHood.scale.set(classCfg.key === 'SCOUT' ? 1.52 : 1.32, 0.18, 0.56);
  canopyHood.position.set(0, 1.84, 1.24);
  torsoBody.add(canopyHood);

  // Rear fusion engine backpack + twin exhaust stacks + radiator fins
  const backpack = new THREE.Mesh(ASSETS.box1, darkMat);
  backpack.scale.set(1.95, 1.55, 1.05);
  backpack.position.set(0, 1.15, -1.35);
  backpack.castShadow = true;
  torsoBody.add(backpack);

  [-0.62, 0.62].forEach(function (ex) {
    const vent = new THREE.Mesh(ASSETS.cyl1, ventGlowMat);
    vent.scale.set(classCfg.key === 'HEAVY' ? 0.48 : 0.36, 1.15, classCfg.key === 'HEAVY' ? 0.48 : 0.36);
    vent.position.set(ex, 2.15, -1.38);
    vent.rotation.x = -0.35;
    torsoBody.add(vent);
  });

  // Dual whip antennas / scout sensor mast
  const antenna = new THREE.Mesh(ASSETS.cyl1, gunMat);
  antenna.scale.set(0.08, classCfg.key === 'SCOUT' ? 2.75 : 1.95, 0.08);
  antenna.position.set(-0.95, classCfg.key === 'SCOUT' ? 3.1 : 2.75, -1.2);
  torsoBody.add(antenna);

  const antennaR = new THREE.Mesh(ASSETS.cyl1, gunMat);
  antennaR.scale.set(0.06, 1.35, 0.06);
  antennaR.position.set(0.95, 2.45, -1.25);
  torsoBody.add(antennaR);

  // Shoulder armor pods (left & right) + angled upper pauldrons
  [-1, 1].forEach(function (side) {
    const podW = classCfg.key === 'HEAVY' ? 1.32 : (classCfg.key === 'SCOUT' ? 0.82 : 1.02);
    const podH = classCfg.key === 'HEAVY' ? 1.48 : 1.18;
    const podX = side * (classCfg.key === 'HEAVY' ? 1.98 : 1.75);
    const pod = new THREE.Mesh(ASSETS.box1, armorMat);
    pod.scale.set(podW, podH, 1.52);
    pod.position.set(podX, 1.48, 0.05);
    pod.castShadow = true;
    pod.receiveShadow = true;
    torsoBody.add(pod);

    const band = new THREE.Mesh(ASSETS.box1, stripeMat);
    band.scale.set(podW + 0.08, 0.28, 1.58);
    band.position.set(podX, 1.74, 0.05);
    torsoBody.add(band);

    const pauldronCap = new THREE.Mesh(ASSETS.box1, armorMat);
    pauldronCap.scale.set(podW * 0.92, 0.24, 1.38);
    pauldronCap.position.set(podX + side * 0.14, 1.48 + podH * 0.54, 0.05);
    pauldronCap.rotation.z = -side * 0.28;
    torsoBody.add(pauldronCap);
  });

  // Class-specific dorsal ordnance
  if (classCfg.key === 'LINE') {
    // Rampart: right-shoulder SRM-4 missile pod
    const launcher = new THREE.Mesh(ASSETS.box1, darkMat);
    launcher.scale.set(0.95, 0.85, 1.22);
    launcher.position.set(1.68, 2.42, -0.05);
    launcher.castShadow = true;
    torsoBody.add(launcher);
    const warheadFace = new THREE.Mesh(ASSETS.box1, stripeMat);
    warheadFace.scale.set(0.75, 0.62, 0.14);
    warheadFace.position.set(1.68, 2.42, 0.56);
    torsoBody.add(warheadFace);
  } else if (classCfg.key === 'HEAVY') {
    // Siegebreaker: dorsal heat-sink bank + twin heavy missile/mortar pylons
    const dorsal = new THREE.Mesh(ASSETS.box1, darkMat);
    dorsal.scale.set(1.75, 0.92, 1.35);
    dorsal.position.set(0, 2.48, -0.35);
    dorsal.castShadow = true;
    torsoBody.add(dorsal);
    [-1.95, 1.95].forEach(function (sx) {
      const pylon = new THREE.Mesh(ASSETS.box1, gunMat);
      pylon.scale.set(0.72, 0.95, 1.35);
      pylon.position.set(sx, 2.6, -0.1);
      pylon.castShadow = true;
      torsoBody.add(pylon);
    });
  } else {
    // Strider: compact scout recon dish on left shoulder
    const dish = new THREE.Mesh(ASSETS.cyl1, stripeMat);
    dish.scale.set(0.75, 0.14, 0.75);
    dish.position.set(-1.55, 2.38, -0.1);
    dish.rotation.x = 0.6;
    torsoBody.add(dish);
  }

  // Twin forearm weapons (muzzle anchors) with cooling collars & glowing rail coils
  const muzzles = [];
  const barrelLen = classCfg.key === 'HEAVY' ? 3.6 : (classCfg.key === 'SCOUT' ? 2.4 : 2.2);
  const barrelThick = classCfg.key === 'HEAVY' ? 0.44 : (classCfg.key === 'SCOUT' ? 0.26 : 0.34);
  const armX = classCfg.key === 'HEAVY' ? 2.15 : 1.88;
  [-1, 1].forEach(function (side) {
    const arm = new THREE.Mesh(ASSETS.box1, darkMat);
    arm.scale.set(0.72, 0.76, 1.48);
    arm.position.set(side * armX, 0.65, 0.62);
    arm.castShadow = true;
    torsoBody.add(arm);

    const barrel = new THREE.Mesh(ASSETS.cyl1, gunMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.scale.set(barrelThick, barrelLen, barrelThick);
    barrel.position.set(side * armX, 0.62, 1.35 + barrelLen * 0.42);
    barrel.castShadow = true;
    torsoBody.add(barrel);

    // Barrel cooling jacket collar
    const collar = new THREE.Mesh(ASSETS.cyl1, darkMat);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(barrelThick * 1.48, barrelLen * 0.32, barrelThick * 1.48);
    collar.position.set(side * armX, 0.62, 1.55 + barrelLen * 0.16);
    torsoBody.add(collar);

    if (classCfg.key === 'HEAVY') {
      // Railgun accelerator shroud + glowing plasma accelerator coils
      const rail = new THREE.Mesh(ASSETS.box1, stripeMat);
      rail.scale.set(0.58, 0.24, barrelLen * 0.78);
      rail.position.set(side * armX, 0.90, 1.45 + barrelLen * 0.35);
      torsoBody.add(rail);

      const coil = new THREE.Mesh(ASSETS.box1, ASSETS.railCoilMat);
      coil.scale.set(0.62, 0.14, barrelLen * 0.62);
      coil.position.set(side * armX, 0.62, 1.52 + barrelLen * 0.35);
      torsoBody.add(coil);
    }

    const muzzleAnchor = new THREE.Object3D();
    muzzleAnchor.position.set(side * armX, 0.62, 1.45 + barrelLen);
    torsoBody.add(muzzleAnchor);
    muzzles.push(muzzleAnchor);
  });

  // Selection ring on ground
  const ringMat = new THREE.MeshBasicMaterial({
    color: CONFIG.COLORS.SELECT_RING,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const ring = new THREE.Mesh(ASSETS.ringUnit, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.16;
  ring.scale.setScalar(classCfg.RADIUS * 1.38);
  ring.visible = false;
  unitRingGroup.add(ring);

  // Weapon range ring on ground (shown when selected & range rings enabled)
  const rangeGeo = new THREE.RingGeometry(0.986, 1.0, 48);
  const rangeMat = new THREE.MeshBasicMaterial({
    color: classCfg.RANGE_COLOR,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const rangeRing = new THREE.Mesh(rangeGeo, rangeMat);
  rangeRing.rotation.x = -Math.PI / 2;
  rangeRing.position.y = 0.12;
  rangeRing.scale.setScalar(classCfg.WEAPON_RANGE);
  rangeRing.visible = false;
  unitRingGroup.add(rangeRing);

  return {
    root: root,
    chassisScale: chassisScale,
    baseTorsoY: 3.45 * chassisScale,
    legsPivot: legsPivot,
    torsoPivot: torsoPivot,
    leftLeg: leftLeg,
    rightLeg: rightLeg,
    muzzles: muzzles,
    ring: ring,
    rangeRing: rangeRing,
    ventGlowMat: ventGlowMat,
    flashMaterials: [armorMat, stripeMat]
  };
}
