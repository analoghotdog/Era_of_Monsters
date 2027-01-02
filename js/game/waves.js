'use strict';

// =========================================================================
// 4. AI — Wave spawner, Mech tactical steering/targeting, Monster pursuit
// =========================================================================
function showRadio(text, isDanger) {
  const el = document.getElementById('radio-banner');
  el.textContent = text;
  el.classList.toggle('danger', !!isDanger);
  el.classList.add('visible');
  state.radioTimer = 3.6;
}

// Resolve a wave definition for any wave index: the 5 hand-made templates first,
// then procedurally escalated copies of the final template for longer missions.
function getWaveDef(waveIdx) {
  if (waveIdx < CONFIG.WAVES.length) return CONFIG.WAVES[waveIdx];
  const template = CONFIG.WAVES[CONFIG.WAVES.length - 1];
  const tier = 1 + (waveIdx - (CONFIG.WAVES.length - 1)) * 0.18;
  return {
    spawns: template.spawns.map(function (g) {
      return { zone: g.zone, type: g.type, count: Math.max(1, Math.round(g.count * tier)) };
    })
  };
}

function spawnWave(waveIdx) {
  if (waveIdx >= state.totalWaves) return;
  state.waveIndex = waveIdx;
  const waveNumber = waveIdx + 1;
  const waveDef = getWaveDef(waveIdx);
  let spawnedCount = 0;
  const typeCounts = {};

  // Inject boss encounters (mini boss wave 5, boss wave 7, ultra boss wave 10)
  const bossType = CONFIG.BOSS_WAVES[waveNumber];
  const allGroups = waveDef.spawns.slice();
  if (bossType) {
    allGroups.push({ zone: 2, type: bossType, count: 1 });
  }

  allGroups.forEach(function (group) {
    const zone = CONFIG.WORLD.SPAWN_ZONES[group.zone];
    const monType = group.type || 'RAVAGER';
    const isSwarm = monType === 'RAVAGER';
    const spacing = isSwarm ? 3.2 : 6.8;
    for (let i = 0; i < group.count; i++) {
      const row = isSwarm ? Math.floor(i / 4) : 0;
      const col = isSwarm ? (i % 4) - 1.5 : (i - (group.count - 1) * 0.5);
      const spreadX = col * spacing + (Math.random() - 0.5) * 2.2;
      const spreadZ = row * 3.4 + (Math.random() - 0.5) * 3.2;
      const sx = Math.max(-CONFIG.WORLD.PLAY_HALF + 4, Math.min(CONFIG.WORLD.PLAY_HALF - 4, zone.x + spreadX));
      const sz = Math.max(-CONFIG.WORLD.PLAY_HALF + 4, Math.min(CONFIG.WORLD.PLAY_HALF - 4, zone.z + spreadZ));
      state.monsters.push(createMonster(sx, sz, monType));
      spawnedCount++;
      typeCounts[monType] = (typeCounts[monType] || 0) + 1;
    }
  });

  state.buildPhase = false;
  state.waveTimer = 0;
  if (state.waveIndex >= state.totalWaves - 1) {
    state.allWavesSpawned = true;
  }

  const summary = Object.keys(typeCounts).map(function (k) {
    return typeCounts[k] + ' ' + CONFIG.MONSTERS[k].shortName;
  }).join(', ');
  if (bossType) {
    showRadio('BOSS ALERT: WAVE ' + waveNumber + ' — ' + CONFIG.MONSTERS[bossType].shortName + ' DETECTED! ' + summary + ' INBOUND', true);
  } else {
    showRadio('WARNING: WAVE ' + waveNumber + ' — ' + summary + ' INBOUND (' + spawnedCount + ' HOSTILES)', true);
  }
}

function callNextWaveEarly() {
  if (state.phase !== 'playing' || state.allWavesSpawned || !state.buildPhase) return;
  state.buildPhase = false;
  if (state.waveIndex >= 0) applyInterWaveFieldPatch();
  spawnWave(state.waveIndex + 1);
  syncTopHud();
}

function applyInterWaveFieldPatch() {
  let patched = false;
  for (let i = 0; i < state.mechs.length; i++) {
    const m = state.mechs[i];
    if (!m.alive || m.hp >= m.maxHp) continue;
    m.hp = Math.min(m.maxHp, m.hp + CONFIG.MECHS.FIELD_PATCH_HP);
    patched = true;
  }
  for (let i = 0; i < state.bases.length; i++) {
    const b = state.bases[i];
    if (!b.alive || b.hp >= b.maxHp) continue;
    b.hp = Math.min(b.maxHp, b.hp + 60);
    patched = true;
  }
  const livingBases = countLiving(state.bases);
  let kitGranted = false;
  if (livingBases + state.baseKits < CONFIG.BASES.MAX_ACTIVE) {
    state.baseKits++;
    kitGranted = true;
  }
  if (kitGranted) {
    showRadio('WAVE CLEARED — +1 FORWARD BASE KIT & FIELD ARMOR REPAIR READY [B]', false);
  } else if (patched) {
    showRadio('FIELD REPAIR DRONE: +' + CONFIG.MECHS.FIELD_PATCH_HP + ' ARMOR INTEGRITY APPLIED', false);
  }
}

function updateWaveDirector(dt) {
  if (state.phase !== 'playing') return;
  if (state.allWavesSpawned) return;

  const livingMonsters = countLiving(state.monsters);
  if (!state.buildPhase) {
    if (state.waveIndex < 0 || livingMonsters > 0) return;
    state.buildPhase = true;
    state.waveTimer = CONFIG.BUILD_PHASE;
    state._patchedThisBuild = true;
    applyInterWaveFieldPatch();
    return;
  }

  state.waveTimer -= dt;
  if (state.waveTimer <= 0) {
    state._patchedThisBuild = false;
    state.buildPhase = false;
    spawnWave(state.waveIndex + 1);
  }
}

function countLiving(list) {
  let n = 0;
  for (let i = 0; i < list.length; i++) if (list[i].alive) n++;
  return n;
}

function findUnitById(list, id) {
  if (!id) return null;
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id && list[i].alive) return list[i];
  }
  return null;
}

function findPlayerTargetById(id) {
  if (!id) return null;
  return findUnitById(state.mechs, id) || findUnitById(state.bases, id) || findUnitById(state.miniMechs, id);
}

function findNearestLiving(fromPos, list, maxRange) {
  let best = null;
  let bestDistSq = maxRange * maxRange;
  for (let i = 0; i < list.length; i++) {
    const u = list[i];
    if (!u.alive) continue;
    const dx = u.pos.x - fromPos.x;
    const dz = u.pos.z - fromPos.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = u;
    }
  }
  return best;
}
