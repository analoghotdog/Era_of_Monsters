'use strict';

const MECHS = {
  TURN_SPEED: 5.8,
  TORSO_TURN_SPEED: 7.8,
  FIELD_PATCH_HP: 35,      // Inter-wave emergency armor repair
  CLASSES: {
    SCOUT: {
      key: 'SCOUT',
      model: 'SC-2 STRIDER',
      role: 'SHORT / FAST',
      MAX_HP: 215,
      RADIUS: 1.95,
      HEIGHT: 5.7,
      MOVE_SPEED: 17.0,
      WEAPON_RANGE: 22.0,
      ACQUIRE_RANGE: 27.0,
      FIRE_COOLDOWN: 0.40,
      DAMAGE: 11,
      BURST_SHELLS: 2,
      BURST_INTERVAL: 0.075,
      SHELL_SPEED: 92.0,
      SPREAD: 0.65,
      HEAT_PER_VOLLEY: 4.6,
      HEAT_COOL_RATE: 15.5,
      HEAVY_SHELL: false,
      SRM_EVERY: 0,
      RANGE_COLOR: 0xd8b44a,
      TRACER_COLOR: 0xffe484
    },
    LINE: {
      key: 'LINE',
      model: 'M-4 RAMPART',
      role: 'MID / LINE',
      MAX_HP: 310,
      RADIUS: 2.35,
      HEIGHT: 6.6,
      MOVE_SPEED: 12.6,
      WEAPON_RANGE: 31.0,
      ACQUIRE_RANGE: 36.0,
      FIRE_COOLDOWN: 0.62,
      DAMAGE: 17,
      BURST_SHELLS: 2,
      BURST_INTERVAL: 0.095,
      SHELL_SPEED: 84.0,
      SPREAD: 0.45,
      HEAT_PER_VOLLEY: 8.2,
      HEAT_COOL_RATE: 13.5,
      HEAVY_SHELL: false,
      SRM_EVERY: 2,
      SRM_DAMAGE: 26,
      RANGE_COLOR: 0xe07b42,
      TRACER_COLOR: 0xffc668
    },
    HEAVY: {
      key: 'HEAVY',
      model: 'HV-8 SIEGEBREAKER',
      role: 'LONG / SIEGE',
      MAX_HP: 410,
      RADIUS: 2.75,
      HEIGHT: 7.5,
      MOVE_SPEED: 9.0,
      WEAPON_RANGE: 44.0,
      ACQUIRE_RANGE: 48.0,
      FIRE_COOLDOWN: 1.12,
      DAMAGE: 74,
      BURST_SHELLS: 1,
      BURST_INTERVAL: 0,
      SHELL_SPEED: 122.0,
      SPREAD: 0.25,
      HEAT_PER_VOLLEY: 24.0,
      HEAT_COOL_RATE: 11.6,
      HEAVY_SHELL: true,
      SRM_EVERY: 0,
      RANGE_COLOR: 0x62c6e8,
      TRACER_COLOR: 0x92ebff
    }
  }
};;

const MECH_ROSTER = [
  { id: 'mech-1', callsign: 'ANVIL-1', classKey: 'SCOUT', stripeHex: '#d4a23a', stripeColor: 0xd4a23a, armorTint: 0x6b7462, startX: -14, startZ: 54 },
  { id: 'mech-2', callsign: 'ANVIL-2', classKey: 'LINE',  stripeHex: '#d65e32', stripeColor: 0xd65e32, armorTint: 0x5c6369, startX: 0,   startZ: 57 },
  { id: 'mech-3', callsign: 'ANVIL-3', classKey: 'HEAVY', stripeHex: '#62c6e8', stripeColor: 0x62c6e8, armorTint: 0x4f5961, startX: 14,  startZ: 55 }
];;
