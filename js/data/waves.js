'use strict';

const BOSS_WAVES = { 5: 'MINI_BOSS', 7: 'BOSS', 10: 'ULTRA_BOSS' }; // Wave number -> boss type;

const WAVES = [
  { delay: 3.0,  spawns: [
    { zone: 1, type: 'RAVAGER', count: 5 }, { zone: 2, type: 'RAVAGER', count: 6 },
    { zone: 3, type: 'SKITTERHOUND', count: 3 }, { zone: 2, type: 'KRAGMAW', count: 2 }
  ] },
  { delay: 16.0, spawns: [
    { zone: 0, type: 'RAVAGER', count: 6 }, { zone: 1, type: 'RAVAGER', count: 5 },
    { zone: 3, type: 'RAVAGER', count: 5 }, { zone: 0, type: 'SKITTERHOUND', count: 3 },
    { zone: 4, type: 'SKITTERHOUND', count: 2 }, { zone: 2, type: 'KRAGMAW', count: 3 }
  ] },
  { delay: 18.0, spawns: [
    { zone: 0, type: 'RAVAGER', count: 6 }, { zone: 2, type: 'RAVAGER', count: 7 },
    { zone: 4, type: 'RAVAGER', count: 6 }, { zone: 1, type: 'SKITTERHOUND', count: 3 },
    { zone: 3, type: 'SKITTERHOUND', count: 3 }, { zone: 1, type: 'KRAGMAW', count: 2 },
    { zone: 3, type: 'KRAGMAW', count: 2 }, { zone: 2, type: 'SLAGBACK', count: 2 }
  ] },
  { delay: 18.0, spawns: [
    { zone: 0, type: 'RAVAGER', count: 7 }, { zone: 1, type: 'RAVAGER', count: 6 },
    { zone: 3, type: 'RAVAGER', count: 6 }, { zone: 4, type: 'RAVAGER', count: 5 },
    { zone: 0, type: 'SKITTERHOUND', count: 3 }, { zone: 4, type: 'SKITTERHOUND', count: 3 },
    { zone: 1, type: 'KRAGMAW', count: 3 }, { zone: 3, type: 'KRAGMAW', count: 2 },
    { zone: 1, type: 'SLAGBACK', count: 1 }, { zone: 3, type: 'SLAGBACK', count: 1 }
  ] },
  { delay: 20.0, spawns: [
    { zone: 0, type: 'RAVAGER', count: 8 }, { zone: 1, type: 'RAVAGER', count: 7 },
    { zone: 2, type: 'RAVAGER', count: 7 }, { zone: 3, type: 'RAVAGER', count: 7 },
    { zone: 4, type: 'RAVAGER', count: 6 }, { zone: 1, type: 'SKITTERHOUND', count: 4 },
    { zone: 3, type: 'SKITTERHOUND', count: 4 }, { zone: 0, type: 'KRAGMAW', count: 3 },
    { zone: 4, type: 'KRAGMAW', count: 3 }, { zone: 1, type: 'SLAGBACK', count: 1 },
    { zone: 2, type: 'SLAGBACK', count: 1 }, { zone: 3, type: 'SLAGBACK', count: 1 }
  ] }
];;
