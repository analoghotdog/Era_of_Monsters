'use strict';

const CONFIG = {
  VERSION: 'v3 (Stage 3 — Epic Swarm Bases + Graphics Pass)',
  WORLD: {
    SIZE: 260,               // Expanded Starship-Troopers / Epic-40k battlefield
    PLAY_HALF: 104,          // Playable corridor half-extent (-104..+104)
    PAD_POS: { x: 0, z: 58 },
    SPAWN_ZONES: [
      { x: -78, z: -90, label: 'FAR NW HIVE' },
      { x: -38, z: -94, label: 'NW BREACH' },
      { x: 0,   z: -96, label: 'CENTRAL HIVE' },
      { x: 38,  z: -94, label: 'NE BREACH' },
      { x: 78,  z: -90, label: 'FAR NE HIVE' }
    ]
  },
  CAMERA: {
    VIEW_SIZE: 78,
    ZOOM_MIN: 0.36,
    ZOOM_MAX: 2.35,
    ZOOM_DEFAULT: 0.92,
    ZOOM_SPEED: 0.14,
    PAN_SPEED: 64,           // World units/sec at zoom 1
    OFFSET_DIR: { x: 0.40, y: 0.94, z: 0.72 },
    DISTANCE: 112,
    FOG_NEAR: 118,
    FOG_FAR: 255
  },
  RENDER: {
    MAX_DPR: 1.75,           // Cap DPR for Chromebooks & Android tablets
    SHADOW_MAP_SIZE: 1024,
    BG_COLOR: 0x32383c,
    FOG_COLOR: 0x3c4246,
    MAX_TRACERS: 150,
    MAX_PARTICLES: 160,
    MAX_SCORCHES: 64,
    MAX_SHOCKWAVES: 24,
    MAX_FLASH_LIGHTS: 3
  },
  JOYSTICK: {
    DEADZONE_PX: 14,         // Drag threshold before joystick spawns under cursor
    MAX_RADIUS_PX: 68,       // Outer ring radius in screen pixels
    PUCK_RADIUS_PX: 17,
    MIN_THROTTLE: 0.35       // Minimum movement throttle once past deadzone
  },
  HEAT: {
    MAX: 100,
    WARM_THRESHOLD: 60,
    OVERHEAT_DURATION: 3.6,  // Seconds weapons scram on 100% overheat
    OVERHEAT_COOL_MULT: 2.8, // Rapid emergency cooling during scram
    MOVING_COOL_MULT: 0.78,  // Slightly lower heatsink efficiency while sprinting
    VENT_COOLDOWN: 4.0,      // Cooldown on manual coolant flush (V)
    VENT_COOL_INSTANT: 34,   // Instant heat removed by manual flush
    VENT_LOCKOUT: 1.1        // Brief weapon pause during flush
  },
  BUILD_PHASE: 25,         // Seconds of build/placement pause before each wave (and between waves)
  WAVE_COUNT_DEFAULT: 10,  // Default number of waves in a mission (5..20, set in HUD)
  BOSS_WAVES: BOSS_WAVES,
  BASE_TYPES: BASE_TYPES,
  BASES: BASES,
  MINIMECH: MINIMECH,
  MECHS: MECHS,
  MECH_ROSTER: MECH_ROSTER,
  MONSTERS: MONSTERS,
  WAVES: WAVES,
  COLORS: {
    SELECT_RING: 0xd8b44a,
    MOVE_MARKER: 0x58c46e,
    ATTACK_MARKER: 0xe04e3d,
    MUZZLE_FLASH: 0xffcb66,
    TRACER_PLAYER: 0xffd27a,
    TRACER_HEAVY: 0x92ebff,
    TRACER_MINI: 0x8ef2a0,
    TRACER_MORTAR: 0x99e638
  }
};
