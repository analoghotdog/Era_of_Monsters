'use strict';

const BASE_TYPES = {
  SENTINEL: {
    key: 'SENTINEL',
    label: 'SENTINEL',
    role: 'BALANCED SWARM',
    MAX_HP: 540,
    MINI: {
      MAX_HP: 62, MOVE_SPEED: 17.8, WEAPON_RANGE: 20.0, ACQUIRE_RANGE: 27.0,
      LEASH_RADIUS: 24.0, FIRE_COOLDOWN: 0.48, DAMAGE: 7.5, SHELL_SPEED: 74.0,
      SPREAD: 0.55, TINT: 0x6f7d6c
    }
  },
  STRIDER: {
    key: 'STRIDER',
    label: 'STRIDER',
    role: 'FAST INTERCEPT',
    MAX_HP: 420,
    MINI: {
      MAX_HP: 44, MOVE_SPEED: 23.5, WEAPON_RANGE: 15.0, ACQUIRE_RANGE: 22.0,
      LEASH_RADIUS: 30.0, FIRE_COOLDOWN: 0.30, DAMAGE: 5.0, SHELL_SPEED: 88.0,
      SPREAD: 0.75, TINT: 0xc9a646
    }
  },
  SIEGE: {
    key: 'SIEGE',
    label: 'SIEGE',
    role: 'LONG RANGE',
    MAX_HP: 660,
    MINI: {
      MAX_HP: 90, MOVE_SPEED: 11.5, WEAPON_RANGE: 38.0, ACQUIRE_RANGE: 46.0,
      LEASH_RADIUS: 18.0, FIRE_COOLDOWN: 1.35, DAMAGE: 30, SHELL_SPEED: 108.0,
      SPREAD: 0.30, TINT: 0x62c6e8
    }
  }
};;

const BASES = {
  MAX_HP: 540,
  RADIUS: 5.8,
  HEIGHT: 5.4,
  MAX_ACTIVE: 5,
  STARTING_PREBUILT: 1,    // 1 starter FOB on the Drop Pad
  STARTING_KITS: 2,        // 2 extra player-placeable Base Kits at start (+1 per wave)
  SPAWN_INTERVAL: 2.2,     // Seconds per continuous mini-mech deployment
  FIRST_SPAWN_DELAY: 0.9,
  MAX_MINIS_PER_BASE: 8,
  MAX_MINIS_GLOBAL: 36,    // Chromebook / Android tablet safe swarm cap
  MIN_BASE_SEPARATION: 16,
  MIN_HIVE_SEPARATION: 20,
  RALLY_RING_RADIUS: 28
};;

const MINIMECH = {
  MODEL: 'MK-I SENTINEL',
  MAX_HP: 62,
  RADIUS: 1.15,
  HEIGHT: 2.35,
  MOVE_SPEED: 17.8,
  TURN_SPEED: 9.0,
  WEAPON_RANGE: 20.0,
  ACQUIRE_RANGE: 27.0,
  LEASH_RADIUS: 24.0,      // Stay in tactical screen around followed hero lance
  FIRE_COOLDOWN: 0.48,
  DAMAGE: 7.5,
  SHELL_SPEED: 74.0,
  SPREAD: 0.55
};;
