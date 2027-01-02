'use strict';

const ASSETS = {
  terrainTex: createTerrainTexture(),
  padTex: createConcretePadTexture(),
  metalTex: createWeatheredMetalTexture(),
  chitinTex: createChitinTexture(),
  scorchTex: createScorchTexture(),

  box1: new THREE.BoxGeometry(1, 1, 1),
  cyl1: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cone1: new THREE.ConeGeometry(0.5, 1, 6),
  sphere1: new THREE.SphereGeometry(0.5, 8, 6),
  ringUnit: new THREE.RingGeometry(0.84, 1.0, 28),
  shockRingGeo: new THREE.RingGeometry(0.68, 1.0, 24),
  shadowDiscGeo: new THREE.CircleGeometry(1.0, 14),
  plane1: new THREE.PlaneGeometry(1, 1),

  darkSteelMat: new THREE.MeshStandardMaterial({ color: 0x2e3438, roughness: 0.65, metalness: 0.55, map: null }),
  gunMetalMat: new THREE.MeshStandardMaterial({ color: 0x3b4247, roughness: 0.52, metalness: 0.72 }),
  cockpitMat: new THREE.MeshStandardMaterial({ color: 0x1e3542, roughness: 0.25, metalness: 0.8, emissive: 0x184054, emissiveIntensity: 0.65 }),
  baseConcreteMat: new THREE.MeshStandardMaterial({ color: 0x626663, roughness: 0.88, metalness: 0.12, map: null }),
  baseHazardMat: new THREE.MeshStandardMaterial({ color: 0xc99634, roughness: 0.58, metalness: 0.35, map: null }),
  baseBeaconMat: new THREE.MeshStandardMaterial({ color: 0x58e878, emissive: 0x2ec252, emissiveIntensity: 1.5, roughness: 0.3 }),
  baseBayGlowMat: new THREE.MeshStandardMaterial({ color: 0x264834, emissive: 0x3ec468, emissiveIntensity: 0.75, roughness: 0.4 }),
  miniArmorMat: new THREE.MeshStandardMaterial({ color: 0x6b7868, roughness: 0.55, metalness: 0.52, map: null }),
  miniVisorMat: new THREE.MeshStandardMaterial({ color: 0x7ef5a2, emissive: 0x42d870, emissiveIntensity: 1.35, roughness: 0.25 }),
  railCoilMat: new THREE.MeshStandardMaterial({ color: 0x52d6ff, emissive: 0x26a6d8, emissiveIntensity: 1.2, roughness: 0.3 }),
  heatVentMat: new THREE.MeshStandardMaterial({ color: 0xff7a30, emissive: 0xd84614, emissiveIntensity: 0.7, roughness: 0.45 }),
  kragmawBaseMat: new THREE.MeshStandardMaterial({ color: 0x8b6d60, map: null, roughness: 0.86, metalness: 0.08 }),
  kragmawPlateMat: new THREE.MeshStandardMaterial({ color: 0x5c4c46, map: null, roughness: 0.92, metalness: 0.12 }),
  kragmawGlowMat: new THREE.MeshStandardMaterial({ color: 0xff5a22, emissive: 0xff3c10, emissiveIntensity: 1.65, roughness: 0.4 }),
  ravagerShellMat: new THREE.MeshStandardMaterial({ color: 0x4c3230, roughness: 0.72, metalness: 0.15, map: null }),
  ravagerGlowMat: new THREE.MeshStandardMaterial({ color: 0xd8ff3c, emissive: 0x9ce618, emissiveIntensity: 1.5, roughness: 0.35 }),
  slagCoreMat: new THREE.MeshStandardMaterial({ color: 0x88f232, emissive: 0x58c818, emissiveIntensity: 1.55, roughness: 0.35 }),
  shadowDiscMat: new THREE.MeshBasicMaterial({ color: 0x100e0c, transparent: true, opacity: 0.36, depthWrite: false }),
  tracerGeo: new THREE.BoxGeometry(0.18, 0.18, 2.7),
  tracerMat: new THREE.MeshBasicMaterial({ color: CONFIG.COLORS.TRACER_PLAYER }),
  flashGeo: new THREE.SphereGeometry(0.58, 6, 5),
  flashMat: new THREE.MeshBasicMaterial({ color: CONFIG.COLORS.MUZZLE_FLASH }),
  smokeGeo: new THREE.DodecahedronGeometry(0.65, 0),
  sparkGeo: new THREE.BoxGeometry(0.24, 0.24, 0.24),
  ghostValidMat: new THREE.MeshBasicMaterial({ color: 0x58e878, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false }),
  ghostInvalidMat: new THREE.MeshBasicMaterial({ color: 0xe8483c, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
};
ASSETS.darkSteelMat.map = ASSETS.metalTex;
ASSETS.baseConcreteMat.map = ASSETS.metalTex;
ASSETS.baseHazardMat.map = ASSETS.metalTex;
ASSETS.miniArmorMat.map = ASSETS.metalTex;
ASSETS.kragmawBaseMat.map = ASSETS.chitinTex;
ASSETS.kragmawPlateMat.map = ASSETS.chitinTex;
ASSETS.ravagerShellMat.map = ASSETS.chitinTex;
