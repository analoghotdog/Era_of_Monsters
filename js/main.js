'use strict';

// Wire HUD buttons
btnNextWave.addEventListener('click', callNextWaveEarly);
btnPlaceBase.addEventListener('click', function () { toggleBasePlacement(); });
btnBaseTypeSentinel.addEventListener('click', function () { selectBaseType('SENTINEL'); });
btnBaseTypeStrider.addEventListener('click', function () { selectBaseType('STRIDER'); });
btnBaseTypeSiege.addEventListener('click', function () { selectBaseType('SIEGE'); });
waveCountInput.addEventListener('change', function () {
  let n = parseInt(waveCountInput.value, 10);
  if (isNaN(n)) n = CONFIG.WAVE_COUNT_DEFAULT;
  n = Math.max(5, Math.min(20, n));
  waveCountInput.value = n;
  // Changing wave count only affects missions not yet finished
  if (state.waveIndex < 0) {
    state.totalWaves = n;
    state.buildPhase = true;
    state.waveTimer = CONFIG.BUILD_PHASE;
  } else {
    state.totalWaves = Math.max(state.waveIndex + 1, n);
    if (state.waveIndex + 1 >= state.totalWaves) {
      state.allWavesSpawned = true;
      state.buildPhase = false;
    }
  }
  syncTopHud();
});
btnPause.addEventListener('click', togglePause);
btnRestart.addEventListener('click', restartGame);
modalRestartBtn.addEventListener('click', restartGame);
btnDebug.addEventListener('click', toggleDebugOverlay);
btnVent.addEventListener('click', triggerManualVent);
btnRanges.addEventListener('click', toggleRangeRings);
btnSelectAll.addEventListener('click', selectAllLivingMechs);
btnClearSel.addEventListener('click', clearSelection);
btnTouchMode.addEventListener('click', function () {
  state.touchDragMode = state.touchDragMode === 'joystick' ? 'box' : 'joystick';
  btnTouchMode.textContent = state.touchDragMode === 'joystick' ? 'DRAG: JOY' : 'DRAG: BOX';
  btnTouchMode.classList.toggle('active', state.touchDragMode === 'box');
});
btnZoomIn.addEventListener('click', function () {
  cameraRig.desiredZoom = Math.min(CONFIG.CAMERA.ZOOM_MAX, cameraRig.desiredZoom * 1.18);
});
btnZoomOut.addEventListener('click', function () {
  cameraRig.desiredZoom = Math.max(CONFIG.CAMERA.ZOOM_MIN, cameraRig.desiredZoom / 1.18);
});
window.addEventListener('resize', handleResize);

// Main fixed-clamped animation loop
let lastTime = performance.now();
let hudSyncTimer = 0;

function frame(now) {
  try {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    // FPS measurement
    state.fpsAccum += rawDt;
    state.fpsFrames++;
    state.fpsTimer += rawDt;
    if (state.fpsTimer >= 0.25) {
      state.fps = state.fpsFrames / Math.max(0.001, state.fpsAccum);
      state.frameMs = (state.fpsAccum / state.fpsFrames) * 1000;
      state.fpsAccum = 0;
      state.fpsFrames = 0;
      state.fpsTimer = 0;
      updateDebugOverlay();
    }

    updateKeyboardCamera(dt);
    updateCameraTransform(dt);
    updateBasePlacementGhost();

    if (state.radioTimer > 0) {
      state.radioTimer -= dt;
      if (state.radioTimer <= 0) {
        document.getElementById('radio-banner').classList.remove('visible');
      }
    }

    if (!state.paused && state.phase === 'playing') {
      state.elapsed += dt;
      updateAI(dt);
      updateCombat(dt);
    }

    updateUnitAnimations(dt);
    updateVfx(dt);
    updateCommandMarkers(dt);

    renderer.render(scene, camera);
    state.drawCalls = renderer.info.render.calls;
    state.triangles = renderer.info.render.triangles;

    drawOverlay2D();

    hudSyncTimer += dt;
    if (hudSyncTimer >= 0.12) {
      hudSyncTimer = 0;
      syncTopHud();
      syncRosterUI();
      syncBaseStripUI();
    }
  } catch (err) {
    showRuntimeError(err, 'frame');
    return;
  }
  requestAnimationFrame(frame);
}

// Kick off Stage 1
handleResize();
restartGame();
requestAnimationFrame(frame);

// Lightweight diagnostic hook for automated verification (harmless in production)
window.__MECHS_DEBUG__ = { CONFIG: CONFIG, state: state, restartGame: restartGame, spawnWave: spawnWave };
