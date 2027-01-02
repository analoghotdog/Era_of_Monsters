'use strict';

function buildBaseMesh(baseIndex, baseTypeKey) {
  const typeCfg = CONFIG.BASE_TYPES[baseTypeKey] || CONFIG.BASE_TYPES.SENTINEL;
  const root = new THREE.Group();
  const concreteMat = ASSETS.baseConcreteMat;
  const darkMat = ASSETS.darkSteelMat;
  const hazardMat = ASSETS.baseHazardMat.clone();
  hazardMat.color.setHex(typeCfg.MINI.TINT);
  const beaconMat = ASSETS.baseBeaconMat.clone();
  const bayGlowMat = ASSETS.baseBayGlowMat.clone();

  // Reinforced octagonal foundation deck
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.72, 8), concreteMat);
  deck.position.y = 0.36;
  deck.castShadow = true;
  deck.receiveShadow = true;
  root.add(deck);

  // Hazard-striped perimeter curb collar
  const curb = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 6.0, 0.24, 8), hazardMat);
  curb.position.y = 0.62;
  root.add(curb);

  // Twin armored Mech-Bay hangar pods (left & right of deployment lane)
  [-2.35, 2.35].forEach(function (bx) {
    const bay = new THREE.Mesh(ASSETS.box1, concreteMat);
    bay.scale.set(2.3, 2.7, 4.4);
    bay.position.set(bx, 2.0, 0);
    bay.castShadow = true;
    bay.receiveShadow = true;
    root.add(bay);

    const roofTrim = new THREE.Mesh(ASSETS.box1, hazardMat);
    roofTrim.scale.set(2.38, 0.34, 4.48);
    roofTrim.position.set(bx, 3.22, 0);
    root.add(roofTrim);
  });

  // Overhead gantry bridge connecting both bays
  const gantry = new THREE.Mesh(ASSETS.box1, darkMat);
  gantry.scale.set(5.8, 0.78, 1.6);
  gantry.position.set(0, 3.1, -1.35);
  gantry.castShadow = true;
  root.add(gantry);

  // Glowing central deployment bay floor strip (flashes bright on fabrication)
  const bayStrip = new THREE.Mesh(ASSETS.box1, bayGlowMat);
  bayStrip.scale.set(2.1, 0.14, 4.2);
  bayStrip.position.set(0, 0.76, 0.35);
  root.add(bayStrip);

  // Central command & comms tower + rotating radar dish
  const tower = new THREE.Mesh(ASSETS.cyl1, darkMat);
  tower.scale.set(1.15, 2.6, 1.15);
  tower.position.set(0, 4.35, -1.35);
  tower.castShadow = true;
  root.add(tower);

  const radarPivot = new THREE.Group();
  radarPivot.position.set(0, 5.55, -1.35);
  const radarBar = new THREE.Mesh(ASSETS.box1, ASSETS.gunMetalMat);
  radarBar.scale.set(2.2, 0.42, 0.24);
  radarPivot.add(radarBar);
  root.add(radarPivot);

  const beacon = new THREE.Mesh(ASSETS.sphere1, beaconMat);
  beacon.scale.setScalar(0.72);
  beacon.position.set(0, 6.08, -1.35);
  root.add(beacon);

  // 4 corner defensive bollards
  [[-4.1, -4.1], [4.1, -4.1], [-4.1, 4.1], [4.1, 4.1]].forEach(function (pt) {
    const bollard = new THREE.Mesh(ASSETS.box1, darkMat);
    bollard.scale.set(0.85, 1.55, 0.85);
    bollard.position.set(pt[0], 1.1, pt[1]);
    root.add(bollard);
  });

  // Ground rally/status perimeter ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x58e878,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const statusRing = new THREE.Mesh(ASSETS.ringUnit, ringMat);
  statusRing.rotation.x = -Math.PI / 2;
  statusRing.position.y = 0.14;
  statusRing.scale.setScalar(CONFIG.BASES.RADIUS + 1.1);
  root.add(statusRing);

  return {
    root: root,
    radarPivot: radarPivot,
    beaconMat: beaconMat,
    bayGlowMat: bayGlowMat,
    statusRing: statusRing,
    flashMaterials: []
  };
}

// Compact low-draw-call MK-I SENTINEL mini-mech escort model
function buildMiniMechMesh(tintHex) {
  const root = new THREE.Group();

  // Ground shadow disc (no shadow-map cost for 36 mini-mechs)
  const shadow = new THREE.Mesh(ASSETS.shadowDiscGeo, ASSETS.shadowDiscMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.09;
  shadow.scale.setScalar(1.15);
  root.add(shadow);

  const legsPivot = new THREE.Group();
  root.add(legsPivot);

  // Compact bipedal legs
  const leftLeg = new THREE.Mesh(ASSETS.box1, ASSETS.darkSteelMat);
  leftLeg.scale.set(0.42, 1.05, 0.56);
  leftLeg.position.set(-0.46, 0.54, 0);
  legsPivot.add(leftLeg);

  const rightLeg = new THREE.Mesh(ASSETS.box1, ASSETS.darkSteelMat);
  rightLeg.scale.set(0.42, 1.05, 0.56);
  rightLeg.position.set(0.46, 0.54, 0);
  legsPivot.add(rightLeg);

  // Torso & twin autocannon pods
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.38, 0);
  root.add(torsoPivot);

  let hullMat = ASSETS.miniArmorMat;
  if (tintHex) {
    hullMat = ASSETS.miniArmorMat.clone();
    hullMat.color.setHex(tintHex);
  }
  const hull = new THREE.Mesh(ASSETS.box1, hullMat);
  hull.scale.set(1.32, 0.98, 1.18);
  hull.position.set(0, 0.28, 0);
  torsoPivot.add(hull);

  const visor = new THREE.Mesh(ASSETS.box1, ASSETS.miniVisorMat);
  visor.scale.set(0.76, 0.24, 0.22);
  visor.position.set(0, 0.46, 0.56);
  torsoPivot.add(visor);

  const gunPod = new THREE.Mesh(ASSETS.box1, ASSETS.gunMetalMat);
  gunPod.scale.set(1.82, 0.36, 1.12);
  gunPod.position.set(0, 0.18, 0.42);
  torsoPivot.add(gunPod);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.18, 1.12);
  torsoPivot.add(muzzle);

  return {
    root: root,
    legsPivot: legsPivot,
    torsoPivot: torsoPivot,
    baseTorsoY: 1.38,
    leftLeg: leftLeg,
    rightLeg: rightLeg,
    muzzle: muzzle
  };
}

function createMech(spec, index) {
  const classCfg = CONFIG.MECHS.CLASSES[spec.classKey] || CONFIG.MECHS.CLASSES.LINE;
  const rig = buildMechMesh(spec, classCfg);
  rig.root.position.set(spec.startX, 0, spec.startZ);
  unitGroup.add(rig.root);

  return {
    id: spec.id,
    index: index,
    callsign: spec.callsign,
    classKey: classCfg.key,
    classCfg: classCfg,
    name: classCfg.model,
    role: classCfg.role,
    stripeHex: spec.stripeHex,
    team: 'player',
    alive: true,
    hp: classCfg.MAX_HP,
    maxHp: classCfg.MAX_HP,
    heat: 0,
    maxHeat: CONFIG.HEAT.MAX,
    overheated: false,
    overheatTimer: 0,
    ventCooldown: 0,
    ventLockout: 0,
    heatSteamTimer: 0,
    volleyCount: 0,
    radius: classCfg.RADIUS,
    height: classCfg.HEIGHT,
    pos: new THREE.Vector3(spec.startX, 0, spec.startZ),
    vel: new THREE.Vector3(),
    legYaw: Math.PI,      // Facing North (-Z)
    torsoYaw: Math.PI,
    walkPhase: index * 1.4,
    stepTimer: 0,
    hitFlash: 0,
    cooldown: 0.2 + index * 0.15,
    burstRemaining: 0,
    burstTimer: 0,
    muzzleToggle: 0,
    recoil: 0,
    smokeTimer: 0,
    deathProgress: 0,
    order: { type: 'hold', targetPos: null, targetId: null },
    statusText: 'HOLD',
    rig: rig
  };
}

let baseIdCounter = 1;
function createBase(x, z, rallyMode, baseTypeKey) {
  const idx = baseIdCounter++;
  const typeKey = baseTypeKey || state.selectedBaseType || 'SENTINEL';
  const typeCfg = CONFIG.BASE_TYPES[typeKey] || CONFIG.BASE_TYPES.SENTINEL;
  const rig = buildBaseMesh(idx, typeKey);
  rig.root.position.set(x, 0, z);
  unitGroup.add(rig.root);

  const mode = rallyMode || state.globalRallyMode || 'follow';
  const base = {
    id: 'base-' + idx,
    callsign: typeCfg.label.charAt(0) + 'FOB-' + idx,
    baseType: typeKey,
    team: 'player',
    alive: true,
    hp: typeCfg.MAX_HP,
    maxHp: typeCfg.MAX_HP,
    radius: CONFIG.BASES.RADIUS,
    height: CONFIG.BASES.HEIGHT,
    pos: new THREE.Vector3(x, 0, z),
    rallyMode: mode,       // 'follow' | 'roam'
    spawnTimer: CONFIG.BASES.FIRST_SPAWN_DELAY,
    spawnedTotal: 0,
    fabPulse: 0.6,
    hitFlash: 0,
    smokeTimer: 0,
    deathProgress: 0,
    rig: rig
  };
  state.bases.push(base);
  return base;
}

let miniMechIdCounter = 1;
function createMiniMech(base, x, z, slotIndex) {
  const typeCfg = CONFIG.BASE_TYPES[base.baseType] || CONFIG.BASE_TYPES.SENTINEL;
  const stats = Object.assign({}, CONFIG.MINIMECH, typeCfg.MINI);
  const rig = buildMiniMechMesh(typeCfg.MINI.TINT);
  rig.root.position.set(x, 0, z);
  unitGroup.add(rig.root);

  const mini = {
    id: 'mini-' + miniMechIdCounter++,
    baseId: base.id,
    baseType: base.baseType,
    callsign: base.callsign + '-S' + (slotIndex + 1),
    team: 'player',
    alive: true,
    hp: stats.MAX_HP,
    maxHp: stats.MAX_HP,
    radius: CONFIG.MINIMECH.RADIUS,
    height: CONFIG.MINIMECH.HEIGHT,
    pos: new THREE.Vector3(x, 0, z),
    vel: new THREE.Vector3(),
    legYaw: Math.PI,
    torsoYaw: Math.PI,
    walkPhase: Math.random() * Math.PI * 2,
    cooldown: 0.2 + Math.random() * 0.35,
    muzzleSide: slotIndex % 2 === 0 ? -0.58 : 0.58,
    recoil: 0,
    targetId: null,
    scanTimer: Math.random() * 0.22,
    orbitAngle: (slotIndex / Math.max(1, CONFIG.BASES.MAX_MINIS_PER_BASE)) * Math.PI * 2 + (Math.random() - 0.5) * 0.4,
    orbitDist: 6.5 + (slotIndex % 3) * 3.8,
    stats: stats,
    smokeTimer: 0,
    rig: rig
  };
  state.miniMechs.push(mini);
  return mini;
}

let monsterIdCounter = 1;
function createMonster(x, z, typeKey) {
  const cfg = CONFIG.MONSTERS[typeKey] || CONFIG.MONSTERS.KRAGMAW;
  const rig = buildMonsterMesh(cfg.type);
  rig.root.position.set(x, 0, z);
  rig.root.rotation.y = 0; // Facing South (+Z)
  unitGroup.add(rig.root);

  return {
    id: 'mon-' + (monsterIdCounter++),
    type: cfg.type,
    shortName: cfg.shortName,
    name: cfg.name,
    cfg: cfg,
    isSwarm: !!cfg.IS_SWARM,
    team: 'enemy',
    alive: true,
    hp: cfg.MAX_HP,
    maxHp: cfg.MAX_HP,
    radius: cfg.RADIUS,
    height: cfg.HEIGHT,
    pos: new THREE.Vector3(x, 0, z),
    vel: new THREE.Vector3(),
    yaw: 0,
    walkPhase: Math.random() * Math.PI * 2,
    attackCooldown: 0.35 + Math.random() * 0.45,
    windupTimer: 0,
    windupIsMortar: false,
    lungeOffset: 0,
    targetId: null,
    targetType: 'mech',
    scanTimer: Math.random() * 0.22,
    hitFlash: 0,
    smokeTimer: 0,
    deathProgress: 0,
    rig: rig
  };
}
