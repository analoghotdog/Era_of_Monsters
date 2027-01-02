'use strict';

// =========================================================================
// 7. UI — HUD, roster cards (HP + Heat), joystick overlay, bars, modals, loop
// =========================================================================
const hudWaveEl = document.getElementById('hud-wave');
const hudHostilesEl = document.getElementById('hud-hostiles');
const hudTimerEl = document.getElementById('hud-timer');
const hudLanceEl = document.getElementById('hud-lance');
const rosterPanelEl = document.getElementById('roster-panel');
const debugOverlayEl = document.getElementById('debug-overlay');
const debugBodyEl = document.getElementById('debug-body');
const btnNextWave = document.getElementById('btn-next-wave');
const btnPlaceBase = document.getElementById('btn-place-base');
const btnBaseTypeSentinel = document.getElementById('btn-base-sentinel');
const btnBaseTypeStrider = document.getElementById('btn-base-strider');
const btnBaseTypeSiege = document.getElementById('btn-base-siege');
const waveCountInput = document.getElementById('wave-count-input');
const btnPause = document.getElementById('btn-pause');
const btnRestart = document.getElementById('btn-restart');
const btnDebug = document.getElementById('btn-debug');
const btnVent = document.getElementById('btn-vent');
const btnRanges = document.getElementById('btn-ranges');
const btnSelectAll = document.getElementById('btn-select-all');
const btnClearSel = document.getElementById('btn-clear-sel');
const btnTouchMode = document.getElementById('btn-touch-mode');
const btnZoomIn = document.getElementById('btn-zoom-in');
const btnZoomOut = document.getElementById('btn-zoom-out');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalBox = document.getElementById('modal-box');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const modalRestartBtn = document.getElementById('modal-restart-btn');

function buildRosterCards() {
  rosterPanelEl.innerHTML = '';
  state.mechs.forEach(function (m, idx) {
    const card = document.createElement('div');
    card.className = 'mech-card';
    card.dataset.mechId = m.id;
    card.style.borderLeftColor = m.stripeHex;
    card.innerHTML =
      '<div class="mech-card-head">' +
        '<span class="mech-name">' + m.callsign + '</span>' +
        '<span class="mech-key">[' + (idx + 1) + ']</span>' +
      '</div>' +
      '<div class="mech-sub">' +
        '<span>' + m.name + '</span>' +
        '<span>R:' + Math.round(m.classCfg.WEAPON_RANGE) + '</span>' +
      '</div>' +
      '<div class="hp-track"><div class="hp-fill" style="width:100%"></div></div>' +
      '<div class="heat-track"><div class="heat-fill" style="width:0%"></div></div>' +
      '<div class="mech-meta">' +
        '<span class="card-hp">' + m.hp + '/' + m.maxHp + '</span>' +
        '<span class="card-heat">H:0%</span>' +
        '<span class="card-state">' + m.statusText + '</span>' +
      '</div>';

    card.addEventListener('click', function () {
      if (!m.alive) return;
      toggleMechSelection(m);
    });
    rosterPanelEl.appendChild(card);
  });
}

function syncRosterUI() {
  const cards = rosterPanelEl.children;
  let anySelectedReadyToVent = false;
  for (let i = 0; i < state.mechs.length; i++) {
    const m = state.mechs[i];
    const card = cards[i];
    if (!card) continue;
    const isSelected = m.alive && state.selectedIds.has(m.id);
    if (isSelected && m.ventCooldown <= 0 && m.heat >= 4) anySelectedReadyToVent = true;
    const pct = Math.max(0, Math.round((m.hp / m.maxHp) * 100));
    const heatPct = Math.min(100, Math.round((m.heat / m.maxHeat) * 100));
    card.classList.toggle('selected', isSelected);
    card.classList.toggle('overheated', m.alive && m.overheated);
    card.classList.toggle('dead', !m.alive);

    const fill = card.querySelector('.hp-fill');
    fill.style.width = pct + '%';
    fill.style.background = pct > 55 ? '#58b86a' : (pct > 25 ? '#d8ae48' : '#d94c3d');

    const hFill = card.querySelector('.heat-fill');
    hFill.style.width = heatPct + '%';
    hFill.style.background = m.overheated ? '#e24d3e' : (heatPct >= 60 ? '#df9b3c' : '#5596ba');

    card.querySelector('.card-hp').textContent = m.alive ? (Math.ceil(m.hp) + '/' + m.maxHp) : 'DESTROYED';
    card.querySelector('.card-heat').textContent = m.alive ? ('H:' + heatPct + '%') : '';
    card.querySelector('.card-state').textContent = m.alive ? m.statusText : 'KIA';
  }
  btnVent.disabled = !anySelectedReadyToVent;
}

function syncTopHud() {
  const displayWave = Math.min(state.totalWaves, Math.max(1, state.waveIndex + 1));
  hudWaveEl.textContent = displayWave + ' / ' + state.totalWaves;

  const hostiles = countLiving(state.monsters);
  hudHostilesEl.textContent = String(hostiles);

  const lanceAlive = countLiving(state.mechs);
  hudLanceEl.textContent = lanceAlive + ' / ' + CONFIG.MECH_ROSTER.length;
  hudLanceEl.className = 'stat-val ' + (lanceAlive <= 1 ? 'alert' : 'ok');

  if (state.allWavesSpawned) {
    hudTimerEl.textContent = hostiles > 0 ? 'FINAL' : 'CLEAR';
    btnNextWave.disabled = true;
  } else if (state.buildPhase) {
    const bossType = CONFIG.BOSS_WAVES[state.waveIndex + 2];
    hudTimerEl.textContent = 'BUILD ' + Math.max(0, Math.ceil(state.waveTimer)) + 's' + (bossType ? ' ⚠' : '');
    btnNextWave.disabled = state.phase !== 'playing';
  } else {
    hudTimerEl.textContent = 'ENGAGED';
    btnNextWave.disabled = true;
  }

  // Swarm / FOB readout
  const hudSwarmEl = document.getElementById('hud-swarm');
  if (hudSwarmEl) {
    hudSwarmEl.textContent = countLiving(state.miniMechs) + ' / ' + countLiving(state.bases) + ' FOB';
  }

  // Base type selector + deployment button state
  if (btnPlaceBase) {
    const typeLabel = (CONFIG.BASE_TYPES[state.selectedBaseType] || CONFIG.BASE_TYPES.SENTINEL).label;
    btnPlaceBase.textContent = state.placingBase ? ('CANCEL [B]') : ('PLACE ' + typeLabel + ' [B]');
    btnPlaceBase.classList.toggle('active', state.placingBase);
    btnBaseTypeSentinel.classList.toggle('active', state.selectedBaseType === 'SENTINEL');
    btnBaseTypeStrider.classList.toggle('active', state.selectedBaseType === 'STRIDER');
    btnBaseTypeSiege.classList.toggle('active', state.selectedBaseType === 'SIEGE');
  }
}

function drawOnscreenJoystick() {
  const js = state.joystick;
  if (!js.active) return;

  const ox = js.originX;
  const oy = js.originY;
  const maxR = CONFIG.JOYSTICK.MAX_RADIUS_PX;
  const deadR = CONFIG.JOYSTICK.DEADZONE_PX;
  const puckR = CONFIG.JOYSTICK.PUCK_RADIUS_PX;

  overlayCtx.save();

  // Outer tactical glass ring
  overlayCtx.beginPath();
  overlayCtx.arc(ox, oy, maxR, 0, Math.PI * 2);
  overlayCtx.fillStyle = 'rgba(14, 19, 22, 0.44)';
  overlayCtx.fill();
  overlayCtx.lineWidth = 2;
  overlayCtx.strokeStyle = js.throttle > 0 ? 'rgba(216, 174, 72, 0.92)' : 'rgba(160, 172, 168, 0.55)';
  overlayCtx.stroke();

  // Cardinal ticks around ring
  overlayCtx.strokeStyle = 'rgba(216, 174, 72, 0.55)';
  overlayCtx.lineWidth = 1.5;
  for (let k = 0; k < 4; k++) {
    const ang = k * Math.PI * 0.5;
    overlayCtx.beginPath();
    overlayCtx.moveTo(ox + Math.cos(ang) * (maxR - 7), oy + Math.sin(ang) * (maxR - 7));
    overlayCtx.lineTo(ox + Math.cos(ang) * (maxR + 3), oy + Math.sin(ang) * (maxR + 3));
    overlayCtx.stroke();
  }

  // Inner deadzone circle
  overlayCtx.beginPath();
  overlayCtx.arc(ox, oy, deadR, 0, Math.PI * 2);
  overlayCtx.strokeStyle = 'rgba(216, 174, 72, 0.35)';
  overlayCtx.lineWidth = 1;
  overlayCtx.stroke();

  // Active push vector & puck
  if (js.throttle > 0) {
    const ang = Math.atan2(js.normY, js.normX);
    overlayCtx.beginPath();
    overlayCtx.arc(ox, oy, maxR - 4, ang - 0.32, ang + 0.32);
    overlayCtx.strokeStyle = 'rgba(244, 206, 104, 0.95)';
    overlayCtx.lineWidth = 4;
    overlayCtx.stroke();

    overlayCtx.beginPath();
    overlayCtx.moveTo(ox, oy);
    overlayCtx.lineTo(js.curX, js.curY);
    overlayCtx.strokeStyle = 'rgba(244, 206, 104, 0.78)';
    overlayCtx.lineWidth = 2.5;
    overlayCtx.stroke();
  }

  // Center anchor dot
  overlayCtx.beginPath();
  overlayCtx.arc(ox, oy, 3.5, 0, Math.PI * 2);
  overlayCtx.fillStyle = '#d8ae48';
  overlayCtx.fill();

  // Thumbstick puck under cursor
  overlayCtx.beginPath();
  overlayCtx.arc(js.curX, js.curY, puckR, 0, Math.PI * 2);
  overlayCtx.fillStyle = js.throttle > 0 ? 'rgba(216, 174, 72, 0.88)' : 'rgba(60, 70, 74, 0.85)';
  overlayCtx.fill();
  overlayCtx.lineWidth = 2;
  overlayCtx.strokeStyle = '#fff2c6';
  overlayCtx.stroke();

  overlayCtx.beginPath();
  overlayCtx.arc(js.curX, js.curY, 5, 0, Math.PI * 2);
  overlayCtx.fillStyle = '#181e21';
  overlayCtx.fill();

  // Compact throttle readout
  overlayCtx.font = 'bold 10px Consolas, monospace';
  overlayCtx.textAlign = 'center';
  overlayCtx.fillStyle = '#f2d984';
  const label = js.throttle > 0 ? ('MOVE ' + Math.round(js.throttle * 100) + '%') : 'DRAG TO STEER';
  overlayCtx.fillText(label, ox, oy + maxR + 15);

  overlayCtx.restore();
}

function drawOverlay2D() {
  overlayCtx.clearRect(0, 0, viewWidth, viewHeight);

  // Draw crisp tactical floating health bars (+ heat bar for mechs)
  function drawBar(unit, isMech) {
    if (!unit.alive) return;
    const p = worldToScreen(unit.pos, unit.height + 1.05);
    if (!p.visible) return;
    if (p.x < -60 || p.x > viewWidth + 60 || p.y < -30 || p.y > viewHeight + 30) return;

    const w = isMech ? 54 : (unit.type === 'ULTRA_BOSS' ? 110 : (unit.type === 'BOSS' ? 90 : (unit.type === 'MINI_BOSS' ? 74 : (unit.type === 'SLAGBACK' ? 66 : (unit.type === 'SKITTERHOUND' ? 40 : 50)))));
    const h = 6;
    const x = Math.round(p.x - w * 0.5);
    const y = Math.round(p.y - h * 0.5);
    const ratio = Math.max(0, unit.hp / unit.maxHp);

    // Backing frame
    overlayCtx.fillStyle = 'rgba(10, 14, 16, 0.84)';
    overlayCtx.fillRect(x - 1, y - 1, w + 2, h + 2);

    // HP Fill
    if (isMech) {
      overlayCtx.fillStyle = ratio > 0.55 ? '#5bc46d' : (ratio > 0.25 ? '#dfb044' : '#e24d3e');
    } else {
      overlayCtx.fillStyle = unit.type === 'SLAGBACK' ? '#e06c28' : (unit.type === 'SKITTERHOUND' ? '#e2a83a' : '#d9483b');
    }
    overlayCtx.fillRect(x, y, Math.round(w * ratio), h);

    // Segment ticks
    overlayCtx.fillStyle = 'rgba(12, 16, 18, 0.55)';
    overlayCtx.fillRect(x + Math.round(w * 0.25), y, 1, h);
    overlayCtx.fillRect(x + Math.round(w * 0.50), y, 1, h);
    overlayCtx.fillRect(x + Math.round(w * 0.75), y, 1, h);

    if (isMech) {
      // Mini heat gauge directly under HP bar
      const heatRatio = Math.min(1, unit.heat / unit.maxHeat);
      if (heatRatio > 0.02 || state.selectedIds.has(unit.id)) {
        const hy = y + h + 2;
        const hh = 3;
        overlayCtx.fillStyle = 'rgba(10, 14, 16, 0.85)';
        overlayCtx.fillRect(x - 1, hy - 1, w + 2, hh + 2);
        overlayCtx.fillStyle = unit.overheated ? '#ff4b3a' : (heatRatio >= 0.6 ? '#eba038' : '#58a6cf');
        overlayCtx.fillRect(x, hy, Math.round(w * heatRatio), hh);
      }

      overlayCtx.font = 'bold 10px Consolas, monospace';
      overlayCtx.textAlign = 'center';
      if (unit.overheated) {
        overlayCtx.fillStyle = '#ff6959';
        overlayCtx.fillText('OVERHEAT!', p.x, y - 5);
      } else if (state.selectedIds.has(unit.id)) {
        overlayCtx.fillStyle = '#f2d984';
        overlayCtx.fillText(unit.callsign, p.x, y - 4);
      }
    } else if (unit.type === 'SLAGBACK' || unit.type === 'MINI_BOSS' || unit.type === 'BOSS' || unit.type === 'ULTRA_BOSS') {
      overlayCtx.font = 'bold ' + (unit.cfg.MESH_SCALE > 1.8 ? 12 : 9) + 'px Consolas, monospace';
      overlayCtx.textAlign = 'center';
      overlayCtx.fillStyle = unit.type === 'SLAGBACK' ? '#f5b178' : '#ff6d5e';
      overlayCtx.fillText(unit.shortName, p.x, y - 4);
    }
  }

  for (let i = 0; i < state.mechs.length; i++) drawBar(state.mechs[i], true);
  for (let i = 0; i < state.monsters.length; i++) drawBar(state.monsters[i], false);

  drawOnscreenJoystick();
}

function updateDebugOverlay() {
  if (!state.debugVisible) return;
  let activeTracers = 0, activeParticles = 0, activeScorches = 0;
  for (let i = 0; i < tracerPool.length; i++) if (tracerPool[i].active) activeTracers++;
  for (let i = 0; i < particlePool.length; i++) if (particlePool[i].active) activeParticles++;
  for (let i = 0; i < scorchPool.length; i++) if (scorchPool[i].visible) activeScorches++;

  const heatStr = state.mechs.map(function (m) {
    return m.alive ? Math.round(m.heat) + '%' : 'X';
  }).join('/');

  debugBodyEl.innerHTML =
    'FPS: ' + state.fps.toFixed(1) + ' (' + state.frameMs.toFixed(1) + ' ms)<br>' +
    'Draw Calls: ' + state.drawCalls + ' | Tris: ' + state.triangles + '<br>' +
    'Mechs: ' + countLiving(state.mechs) + '/' + state.mechs.length +
    ' | Monsters: ' + countLiving(state.monsters) + '/' + state.monsters.length + '<br>' +
    'Selected: ' + state.selectedIds.size + ' | Joy: ' + (state.joystick.active ? 'ON' : 'off') + '<br>' +
    'Heat: ' + heatStr + ' | Scrams: ' + state.overheats + '<br>' +
    'Wave: ' + (state.waveIndex + 1) + '/' + state.totalWaves + (state.buildPhase ? ' (BUILD)' : '') + ' | Next: ' + state.waveTimer.toFixed(1) + 's<br>' +
    'VFX: tr=' + activeTracers + ' pt=' + activeParticles + ' sc=' + activeScorches + '<br>' +
    'Cam: (' + cameraRig.target.x.toFixed(1) + ', ' + cameraRig.target.z.toFixed(1) + ') z=' + cameraRig.zoom.toFixed(2);
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function openEndModal(isVictory) {
  modalBox.classList.remove('victory', 'defeat');
  modalBox.classList.add(isVictory ? 'victory' : 'defeat');
  modalTitle.textContent = isVictory ? 'SECTOR SECURED' : 'LANCE LOST';
  modalDesc.textContent = isVictory
    ? 'All hostile bio-titan waves eliminated in Sector 04. Ironwake perimeter holds.'
    : 'All assigned Ironwake mechs have been neutralized. Sector 04 overrun by hostile megafauna.';

  document.getElementById('rep-survivors').textContent = countLiving(state.mechs) + ' / ' + state.mechs.length;
  document.getElementById('rep-kills').textContent = String(state.kills);
  document.getElementById('rep-waves').textContent = Math.min(state.totalWaves, state.waveIndex + 1) + ' / ' + state.totalWaves;
  document.getElementById('rep-time').textContent = formatTime(state.elapsed);
  modalBackdrop.classList.add('visible');
}

function togglePause() {
  if (state.phase !== 'playing') return;
  state.paused = !state.paused;
  btnPause.textContent = state.paused ? 'RESUME [P]' : 'PAUSE [P]';
  btnPause.classList.toggle('active', state.paused);
}

function toggleRangeRings() {
  state.showRangeRings = !state.showRangeRings;
  btnRanges.classList.toggle('active', state.showRangeRings);
}

function toggleDebugOverlay() {
  state.debugVisible = !state.debugVisible;
  debugOverlayEl.style.display = state.debugVisible ? 'block' : 'none';
  btnDebug.classList.toggle('active', state.debugVisible);
  if (state.debugVisible) updateDebugOverlay();
}

function restartGame() {
  deactivateJoystick();
  // Clear existing unit meshes, rings & per-unit materials cleanly
  state.mechs.forEach(function (m) {
    unitGroup.remove(m.rig.root);
    unitRingGroup.remove(m.rig.ring);
    unitRingGroup.remove(m.rig.rangeRing);
    m.rig.flashMaterials.forEach(function (mat) { mat.dispose(); });
    m.rig.ventGlowMat.dispose();
    m.rig.ring.material.dispose();
    m.rig.rangeRing.geometry.dispose();
    m.rig.rangeRing.material.dispose();
  });
  state.monsters.forEach(function (mon) {
    unitGroup.remove(mon.rig.root);
    mon.rig.flashMaterials.forEach(function (mat) { mat.dispose(); });
    mon.rig.glowMat.dispose();
  });

  state.bases.forEach(function (b) {
    unitGroup.remove(b.rig.root);
  });
  state.miniMechs.forEach(function (mm) {
    unitGroup.remove(mm.rig.root);
  });
  state.mechs = [];
  state.monsters = [];
  state.bases = [];
  state.miniMechs = [];
  state.selectedIds.clear();
  state.phase = 'playing';
  state.paused = false;
  state.elapsed = 0;
  state.placingBase = false;
  state.waveIndex = -1;
  state.totalWaves = Math.max(5, Math.min(20, parseInt(waveCountInput && waveCountInput.value, 10) || CONFIG.WAVE_COUNT_DEFAULT));
  state.buildPhase = true;
  state._patchedThisBuild = false;
  state.waveTimer = CONFIG.BUILD_PHASE;
  state.allWavesSpawned = false;
  state.kills = 0;
  state.shotsFired = 0;
  state.overheats = 0;
  state.baseKits = CONFIG.BASES.STARTING_KITS;
  monsterIdCounter = 1;
  baseIdCounter = 1;
  miniMechIdCounter = 1;

  clearVfx();
  markerPool.forEach(function (mk) { mk.active = false; mk.mesh.visible = false; });
  modalBackdrop.classList.remove('visible');
  btnPause.textContent = 'PAUSE [P]';
  btnPause.classList.remove('active');

  // Spawn 3 class-distinct starting mechs (start unselected so first click selects cleanly)
  CONFIG.MECH_ROSTER.forEach(function (spec, idx) {
    const m = createMech(spec, idx);
    state.mechs.push(m);
  });

  // Pre-built starter Mech-Bay on the Drop Pad
  createBase(CONFIG.WORLD.PAD_POS.x, CONFIG.WORLD.PAD_POS.z - 6, 'follow', 'SENTINEL');

  // Center camera on staging area looking north toward incoming breach
  cameraRig.target.set(0, 0, 12);
  cameraRig.desiredTarget.set(0, 0, 12);
  cameraRig.zoom = CONFIG.CAMERA.ZOOM_DEFAULT;
  cameraRig.desiredZoom = CONFIG.CAMERA.ZOOM_DEFAULT;

  buildRosterCards();
  syncRosterUI();
  syncTopHud();
  syncBaseStripUI();
  showRadio('BUILD PHASE: ' + CONFIG.BUILD_PHASE + 's UNTIL WAVE 1 — DEPLOY MECH-BAYS WITH [B] • CLICK MECHS TO SELECT', false);
}
