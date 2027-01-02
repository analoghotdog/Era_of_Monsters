'use strict';

// Base placement validation & deployment
function canPlaceBaseAt(x, z) {
  if (state.baseKits <= 0) return false;
  if (countLiving(state.bases) >= CONFIG.BASES.MAX_ACTIVE) return false;
  const margin = CONFIG.WORLD.PLAY_HALF - CONFIG.BASES.RADIUS - 2;
  if (Math.abs(x) > margin || z < -CONFIG.WORLD.PLAY_HALF + CONFIG.BASES.MIN_HIVE_SEPARATION || z > margin) {
    return false;
  }
  for (let i = 0; i < state.bases.length; i++) {
    const b = state.bases[i];
    if (!b.alive) continue;
    if (Math.hypot(x - b.pos.x, z - b.pos.z) < CONFIG.BASES.MIN_BASE_SEPARATION) return false;
  }
  for (let i = 0; i < CONFIG.WORLD.SPAWN_ZONES.length; i++) {
    const hz = CONFIG.WORLD.SPAWN_ZONES[i];
    if (Math.hypot(x - hz.x, z - hz.z) < CONFIG.BASES.MIN_HIVE_SEPARATION) return false;
  }
  return true;
}

function tryPlaceBaseAt(x, z) {
  if (!canPlaceBaseAt(x, z)) {
    showRadio('INVALID DEPLOYMENT SITE — CLEAR OF BASES, HIVES & MAP EDGE REQUIRED', true);
    return null;
  }
  state.baseKits--;
  const typeLabel = (CONFIG.BASE_TYPES[state.selectedBaseType] || CONFIG.BASE_TYPES.SENTINEL).label;
  const base = createBase(x, z, state.globalRallyMode, state.selectedBaseType);
  spawnShockwave(x, z, 9.5, 0x58e878, 0.45);
  spawnImpactBurst(new THREE.Vector3(x, 1.2, z), true);
  addCameraShake(0.35);
  showRadio(base.callsign + ' ' + typeLabel + ' MECH-BAY DEPLOYED (' + base.rallyMode.toUpperCase() + ' STANCE)', false);
  syncTopHud();
  syncBaseStripUI();
  return base;
}

// Enter/exit base deployment (placement) mode
function toggleBasePlacement(forceOff) {
  if (state.phase !== 'playing') return;
  if (state.placingBase || forceOff) {
    state.placingBase = false;
    syncTopHud();
    return;
  }
  if (state.baseKits <= 0) {
    showRadio('NO FORWARD BASE KITS REMAINING — CLEAR WAVES TO EARN KITS', true);
    return;
  }
  if (countLiving(state.bases) >= CONFIG.BASES.MAX_ACTIVE) {
    showRadio('FORWARD BASE LIMIT REACHED (' + CONFIG.BASES.MAX_ACTIVE + ' ACTIVE FOBs)', true);
    return;
  }
  state.placingBase = true;
  const typeLabel = (CONFIG.BASE_TYPES[state.selectedBaseType] || CONFIG.BASE_TYPES.SENTINEL).label;
  showRadio('DEPLOYMENT MODE: CLICK THE BATTLEFIELD TO PLACE A ' + typeLabel + ' MECH-BAY (' + state.baseKits + ' KIT' + (state.baseKits === 1 ? '' : 'S') + ') — [B] OR [ESC] TO CANCEL', false);
  syncTopHud();
}

// Track cursor/touch ground position while placing a base (drives the ghost preview)
function updateBasePlacementGhost() {
  if (!state.placingBase) return;
  const px = pointerState.curX;
  const py = pointerState.curY;
  if (px == null || py == null) return;
  const g = screenToGround(px, py);
  if (!g) return;
  state.placementPos.set(g.x, 0, g.z);
  state.placementValid = canPlaceBaseAt(g.x, g.z);
}

function selectBaseType(typeKey) {
  if (!CONFIG.BASE_TYPES[typeKey]) return;
  state.selectedBaseType = typeKey;
  syncTopHud();
  if (state.placingBase) {
    const typeLabel = CONFIG.BASE_TYPES[typeKey].label;
    showRadio('BUILD QUEUED: ' + typeLabel + ' MECH-BAY — CLICK TO DEPLOY', false);
  }
}

// Render the Active Forward Bases strip (was referenced but never implemented)
function syncBaseStripUI() {
  const strip = document.getElementById('base-strip');
  if (!strip) return;
  strip.innerHTML = '';
  for (let i = 0; i < state.bases.length; i++) {
    const b = state.bases[i];
    if (!b.alive) continue;
    const chip = document.createElement('div');
    chip.className = 'base-chip' + (b.rallyMode === 'roam' ? ' roam' : '');
    chip.innerHTML =
      '<span class="base-mode-tag">' + (b.rallyMode === 'roam' ? 'ROAM' : 'FOLLOW') + '</span>' +
      '<span class="base-chip-name">' + b.callsign + '</span>' +
      '<div class="base-chip-bar"><div class="base-chip-fill" style="width:' + Math.max(0, Math.round((b.hp / b.maxHp) * 100)) + '%"></div></div>';
    chip.addEventListener('click', function () { toggleBaseRallyMode(b); });
    strip.appendChild(chip);
  }
}

function toggleBaseRallyMode(base) {
  if (!base || !base.alive) return;
  base.rallyMode = base.rallyMode === 'follow' ? 'roam' : 'follow';
  spawnCommandMarker(base.pos.x, base.pos.z, false);
  showRadio(
    base.callsign + ' SWARM ORDER: ' + (base.rallyMode === 'follow' ? 'FOLLOW HERO LANCE' : 'ROAM & GUARD SECTOR'),
    false
  );
  syncBaseStripUI();
}

function setGlobalRallyMode(mode) {
  const targetMode = mode || (state.globalRallyMode === 'follow' ? 'roam' : 'follow');
  state.globalRallyMode = targetMode;
  let changed = 0;
  for (let i = 0; i < state.bases.length; i++) {
    const b = state.bases[i];
    if (!b.alive) continue;
    b.rallyMode = targetMode;
    spawnCommandMarker(b.pos.x, b.pos.z, false);
    changed++;
  }
  showRadio(
    'ALL BASE SWARMS (' + changed + ' FOB' + (changed === 1 ? '' : 's') + '): ' +
      (targetMode === 'follow' ? 'FOLLOW HERO LANCE' : 'AUTO-ENGAGE / GUARD SECTOR'),
    false
  );
  syncTopHud();
  syncBaseStripUI();
}

// Compute dynamic hero-lance escort anchor for FOLLOW-mode mini-mechs
function computeEscortAnchor() {
  let sx = 0, sz = 0, count = 0;
  for (let i = 0; i < state.mechs.length; i++) {
    const m = state.mechs[i];
    if (!m.alive) continue;
    if (state.selectedIds.size > 0 && !state.selectedIds.has(m.id)) continue;
    sx += m.pos.x;
    sz += m.pos.z;
    count++;
  }
  if (count === 0) {
    for (let i = 0; i < state.mechs.length; i++) {
      const m = state.mechs[i];
      if (!m.alive) continue;
      sx += m.pos.x;
      sz += m.pos.z;
      count++;
    }
  }
  if (count === 0) {
    return { x: CONFIG.WORLD.PAD_POS.x, z: CONFIG.WORLD.PAD_POS.z - 10, valid: false };
  }
  return { x: sx / count, z: sz / count, valid: true };
}

function updateBases(dt) {
  if (state.phase !== 'playing') return;
  let globalLivingMinis = countLiving(state.miniMechs);

  for (let i = 0; i < state.bases.length; i++) {
    const b = state.bases[i];
    if (!b.alive) continue;
    b.spawnTimer -= dt;
    if (b.spawnTimer > 0) continue;

    // Count living mini-mechs belonging to this base
    let ownedLiving = 0;
    for (let j = 0; j < state.miniMechs.length; j++) {
      const mm = state.miniMechs[j];
      if (mm.alive && mm.baseId === b.id) ownedLiving++;
    }
    if (ownedLiving >= CONFIG.BASES.MAX_MINIS_PER_BASE || globalLivingMinis >= CONFIG.BASES.MAX_MINIS_GLOBAL) {
      b.spawnTimer = 0.6;
      continue;
    }

    const slotIndex = b.spawnedTotal % CONFIG.BASES.MAX_MINIS_PER_BASE;
    b.spawnedTotal++;
    const sx = b.pos.x + (Math.random() - 0.5) * 2.4;
    const sz = b.pos.z - CONFIG.BASES.RADIUS - 1.2;
    createMiniMech(b, sx, sz, slotIndex);
    globalLivingMinis++;
    b.spawnTimer = CONFIG.BASES.SPAWN_INTERVAL;
    b.fabPulse = 1.0;

    spawnShockwave(b.pos.x, b.pos.z - 1.5, 4.2, 0x58e878, 0.32);
    spawnParticle(sx, 0.5, sz, 0, 2.2, -2.5, false, 0.65, 1.8, 0.45, 0x6d756c);
  }
}

function triggerManualVent() {
  if (state.phase !== 'playing') return;
  let vented = 0;
  for (let i = 0; i < state.mechs.length; i++) {
    const m = state.mechs[i];
    if (!m.alive || !state.selectedIds.has(m.id)) continue;
    if (m.ventCooldown > 0 || m.heat < 4) continue;
    m.heat = Math.max(0, m.heat - CONFIG.HEAT.VENT_COOL_INSTANT);
    m.ventCooldown = CONFIG.HEAT.VENT_COOLDOWN;
    m.ventLockout = CONFIG.HEAT.VENT_LOCKOUT;
    if (m.overheated && m.heat <= 45) {
      m.overheated = false;
      m.overheatTimer = 0;
    }
    spawnHeatSteam(m, true);
    vented++;
  }
  if (vented > 0) {
    showRadio('COOLANT FLUSH: ' + vented + ' MECH' + (vented > 1 ? 'S' : '') + ' VENTED (-' + CONFIG.HEAT.VENT_COOL_INSTANT + ' HEAT)', false);
    syncRosterUI();
  }
}
