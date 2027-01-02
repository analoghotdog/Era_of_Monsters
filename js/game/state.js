'use strict';

// Shared runtime state
const state = {
  phase: 'playing',        // 'playing' | 'victory' | 'defeat'
  paused: false,
  debugVisible: false,
  showRangeRings: true,
  elapsed: 0,
  waveIndex: -1,           // Last launched wave index (0..totalWaves-1)
  totalWaves: CONFIG.WAVE_COUNT_DEFAULT,
  buildPhase: true,        // true = build/placement pause before the next wave
  waveTimer: CONFIG.BUILD_PHASE,
  allWavesSpawned: false,
  selectedBaseType: 'SENTINEL',
  placingBase: false,
  kills: 0,
  shotsFired: 0,
  overheats: 0,
  mechs: [],
  bases: [],
  miniMechs: [],
  monsters: [],
  baseKits: CONFIG.BASES.STARTING_KITS,
  globalRallyMode: 'follow', // 'follow' | 'roam'
  placementValid: false,
  placementPos: new THREE.Vector3(0, 0, 34),
  cameraShake: 0,
  selectedIds: new Set(),
  commandMarkers: [],
  touchDragMode: 'joystick', // 'joystick' | 'box' (when mechs selected on touch)
  joystick: {
    active: false,
    originX: 0,
    originY: 0,
    curX: 0,
    curY: 0,
    normX: 0,
    normY: 0,
    throttle: 0,
    worldDir: new THREE.Vector3()
  },
  radioTimer: 0,
  fps: 60,
  frameMs: 16.6,
  fpsAccum: 0,
  fpsFrames: 0,
  fpsTimer: 0,
  drawCalls: 0,
  triangles: 0
};
