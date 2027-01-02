'use strict';

// =========================================================================
// 6. INPUT — Click-toggle select (1+), cursor joystick move, camera & touch
// =========================================================================
const selectBoxEl = document.getElementById('select-box');
const keysDown = new Set();

const pointerState = {
  leftDown: false,
  middleDown: false,
  rightDown: false,
  draggingBox: false,
  panningMouse: false,
  rightPanned: false,
  startX: 0,
  startY: 0,
  curX: 0,
  curY: 0,
  panLastX: 0,
  panLastY: 0,
  shiftHeld: false
};

// Multi-touch state (Android tablet joystick, pinch-zoom & 2-finger pan)
const activeTouches = new Map();
let pinchLastDist = 0;
let pinchLastMid = null;
let touchMoved = false;
let touchStartTime = 0;
let touchStartPos = { x: 0, y: 0 };

function clampWorldPoint(pt) {
  const lim = CONFIG.WORLD.PLAY_HALF - 3;
  pt.x = Math.max(-lim, Math.min(lim, pt.x));
  pt.z = Math.max(-lim, Math.min(lim, pt.z));
  return pt;
}

// Hit-test mechs/monsters in screen space so clicking tall silhouettes always registers cleanly
function pickMechAtScreen(sx, sy, maxPx) {
  let best = null;
  let bestD = maxPx;
  for (let i = 0; i < state.mechs.length; i++) {
    const m = state.mechs[i];
    if (!m.alive) continue;
    const p = worldToScreen(m.pos, m.height * 0.45);
    const d = Math.hypot(p.x - sx, p.y - sy);
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  return best;
}

function pickMonsterAtScreen(sx, sy, maxPx) {
  let best = null;
  let bestD = maxPx;
  for (let i = 0; i < state.monsters.length; i++) {
    const mon = state.monsters[i];
    if (!mon.alive) continue;
    const p = worldToScreen(mon.pos, mon.height * 0.45);
    const d = Math.hypot(p.x - sx, p.y - sy);
    if (d < bestD) {
      bestD = d;
      best = mon;
    }
  }
  return best;
}

function toggleMechSelection(mech) {
  if (!mech || !mech.alive) return;
  if (state.selectedIds.has(mech.id)) {
    state.selectedIds.delete(mech.id);
  } else {
    state.selectedIds.add(mech.id);
  }
  if (state.selectedIds.size === 0) {
    deactivateJoystick();
  }
  syncRosterUI();
}

function clearSelection() {
  state.selectedIds.clear();
  deactivateJoystick();
  syncRosterUI();
}

function selectAllLivingMechs() {
  state.selectedIds.clear();
  for (let i = 0; i < state.mechs.length; i++) {
    if (state.mechs[i].alive) state.selectedIds.add(state.mechs[i].id);
  }
  syncRosterUI();
}

function updateJoystickVector(originX, originY, curX, curY) {
  const dx = curX - originX;
  const dy = curY - originY;
  const dist = Math.hypot(dx, dy);
  const dead = CONFIG.JOYSTICK.DEADZONE_PX;
  const maxR = CONFIG.JOYSTICK.MAX_RADIUS_PX;

  state.joystick.originX = originX;
  state.joystick.originY = originY;

  if (dist < dead) {
    state.joystick.curX = curX;
    state.joystick.curY = curY;
    state.joystick.normX = 0;
    state.joystick.normY = 0;
    state.joystick.throttle = 0;
    state.joystick.worldDir.set(0, 0, 0);
    return;
  }

  const ux = dx / dist;
  const uy = dy / dist;
  const clamped = Math.min(maxR, dist);
  state.joystick.curX = originX + ux * clamped;
  state.joystick.curY = originY + uy * clamped;
  state.joystick.normX = (ux * clamped) / maxR;
  state.joystick.normY = (uy * clamped) / maxR;

  const rawMag = Math.min(1, (dist - dead) / Math.max(1, maxR - dead));
  state.joystick.throttle = CONFIG.JOYSTICK.MIN_THROTTLE + (1 - CONFIG.JOYSTICK.MIN_THROTTLE) * rawMag;

  // Convert screen-space push vector to ortho-camera ground-plane direction
  const sinPitch = Math.max(0.55, cameraRig.offset.y / cameraRig.offset.length());
  const wx = ux * cameraRig.rightXZ.x + (-uy / sinPitch) * cameraRig.forwardXZ.x;
  const wz = ux * cameraRig.rightXZ.z + (-uy / sinPitch) * cameraRig.forwardXZ.z;
  state.joystick.worldDir.set(wx, 0, wz).normalize();
}

function activateJoystick(originX, originY, curX, curY) {
  state.joystick.active = true;
  updateJoystickVector(originX, originY, curX, curY);
}

function deactivateJoystick() {
  if (!state.joystick.active) return;
  state.joystick.active = false;
  state.joystick.throttle = 0;
  state.joystick.normX = 0;
  state.joystick.normY = 0;
  state.joystick.worldDir.set(0, 0, 0);
  for (let i = 0; i < state.mechs.length; i++) {
    const m = state.mechs[i];
    if (m.alive && m.order.type === 'move') {
      m.order.type = 'hold';
      m.order.targetPos = null;
    }
  }
}

function handleShortClickSelectOrOrder(clientX, clientY, hitPx) {
  if (state.phase !== 'playing') return;
  // Base deployment mode: a click on the battlefield places the queued Mech-Bay
  if (state.placingBase) {
    const g = screenToGround(clientX, clientY);
    if (g) {
      const placed = tryPlaceBaseAt(g.x, g.z);
      if (placed) state.placingBase = false;
    }
    syncTopHud();
    return;
  }
  const mech = pickMechAtScreen(clientX, clientY, hitPx);
  if (mech) {
    toggleMechSelection(mech);
    return;
  }
  const mon = pickMonsterAtScreen(clientX, clientY, hitPx + 4);
  if (mon && state.selectedIds.size > 0) {
    issueAttackOrder(mon);
    return;
  }
  // Clicking empty terrain deselects all selected mechs
  if (state.selectedIds.size > 0) {
    clearSelection();
  }
}

function issueAttackOrder(monster) {
  const selected = state.mechs.filter(function (m) { return m.alive && state.selectedIds.has(m.id); });
  if (selected.length === 0) return;

  selected.forEach(function (m) {
    m.order.type = 'attack';
    m.order.targetId = monster.id;
    m.order.targetPos = null;
    m.statusText = 'ENGAGE';
  });

  spawnCommandMarker(monster.pos.x, monster.pos.z, true);
  syncRosterUI();
}

function finishBoxSelection(x1, y1, x2, y2, additive) {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);

  if (!additive) state.selectedIds.clear();

  for (let i = 0; i < state.mechs.length; i++) {
    const m = state.mechs[i];
    if (!m.alive) continue;
    const p = worldToScreen(m.pos, m.height * 0.45);
    if (p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY) {
      state.selectedIds.add(m.id);
    }
  }
  syncRosterUI();
}

// Prevent context menu on battlefield
webglCanvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

// Mouse events
webglCanvas.addEventListener('mousedown', function (ev) {
  if (state.phase !== 'playing') return;
  if (ev.button === 0) {
    pointerState.leftDown = true;
    pointerState.draggingBox = false;
    pointerState.startX = ev.clientX;
    pointerState.startY = ev.clientY;
    pointerState.curX = ev.clientX;
    pointerState.curY = ev.clientY;
    pointerState.shiftHeld = ev.shiftKey;
  } else if (ev.button === 1) {
    ev.preventDefault();
    pointerState.middleDown = true;
    pointerState.panningMouse = true;
    pointerState.panLastX = ev.clientX;
    pointerState.panLastY = ev.clientY;
  } else if (ev.button === 2) {
    pointerState.rightDown = true;
    pointerState.rightPanned = false;
    pointerState.panLastX = ev.clientX;
    pointerState.panLastY = ev.clientY;
  }
});

window.addEventListener('mousemove', function (ev) {
  // Always track cursor so the base-placement ghost follows the pointer
  pointerState.curX = ev.clientX;
  pointerState.curY = ev.clientY;
  if (state.placingBase) return;
  if (pointerState.panningMouse) {
    const dx = ev.clientX - pointerState.panLastX;
    const dy = ev.clientY - pointerState.panLastY;
    pointerState.panLastX = ev.clientX;
    pointerState.panLastY = ev.clientY;
    panCameraByPixels(-dx, -dy);
    return;
  }
  if (pointerState.rightDown) {
    const rdx = ev.clientX - pointerState.panLastX;
    const rdy = ev.clientY - pointerState.panLastY;
    if (pointerState.rightPanned || Math.hypot(rdx, rdy) > 8) {
      pointerState.rightPanned = true;
      pointerState.panLastX = ev.clientX;
      pointerState.panLastY = ev.clientY;
      panCameraByPixels(-rdx, -rdy);
    }
    return;
  }
  if (!pointerState.leftDown) return;

  pointerState.curX = ev.clientX;
  pointerState.curY = ev.clientY;
  const dist = Math.hypot(ev.clientX - pointerState.startX, ev.clientY - pointerState.startY);

  // When >=1 mech is selected (without Shift), dragging opens the onscreen joystick under cursor
  if (state.selectedIds.size > 0 && !pointerState.shiftHeld) {
    if (dist >= CONFIG.JOYSTICK.DEADZONE_PX) {
      activateJoystick(pointerState.startX, pointerState.startY, ev.clientX, ev.clientY);
    }
  } else if (dist > 6) {
    pointerState.draggingBox = true;
    const left = Math.min(pointerState.startX, pointerState.curX);
    const top = Math.min(pointerState.startY, pointerState.curY);
    selectBoxEl.style.left = left + 'px';
    selectBoxEl.style.top = top + 'px';
    selectBoxEl.style.width = Math.abs(pointerState.curX - pointerState.startX) + 'px';
    selectBoxEl.style.height = Math.abs(pointerState.curY - pointerState.startY) + 'px';
    selectBoxEl.style.display = 'block';
  }
});

window.addEventListener('mouseup', function (ev) {
  if (ev.button === 1) {
    pointerState.middleDown = false;
    pointerState.panningMouse = false;
    return;
  }
  if (ev.button === 2) {
    const wasDrag = pointerState.rightPanned;
    pointerState.rightDown = false;
    pointerState.rightPanned = false;
    if (!wasDrag && state.phase === 'playing') {
      const mon = pickMonsterAtScreen(ev.clientX, ev.clientY, 38);
      if (mon && state.selectedIds.size > 0) issueAttackOrder(mon);
    }
    return;
  }
  if (ev.button !== 0 || !pointerState.leftDown) return;
  pointerState.leftDown = false;

  if (state.joystick.active) {
    deactivateJoystick();
    syncRosterUI();
  } else if (pointerState.draggingBox) {
    pointerState.draggingBox = false;
    selectBoxEl.style.display = 'none';
    finishBoxSelection(pointerState.startX, pointerState.startY, ev.clientX, ev.clientY, pointerState.shiftHeld);
  } else {
    handleShortClickSelectOrOrder(ev.clientX, ev.clientY, 34);
  }
});

// Mouse wheel zoom
webglCanvas.addEventListener('wheel', function (ev) {
  ev.preventDefault();
  const factor = ev.deltaY < 0 ? (1 + CONFIG.CAMERA.ZOOM_SPEED) : (1 / (1 + CONFIG.CAMERA.ZOOM_SPEED));
  cameraRig.desiredZoom = Math.max(CONFIG.CAMERA.ZOOM_MIN, Math.min(CONFIG.CAMERA.ZOOM_MAX, cameraRig.desiredZoom * factor));
}, { passive: false });

function panCameraByPixels(dxPx, dyPx) {
  const worldPerPx = (CONFIG.CAMERA.VIEW_SIZE / cameraRig.zoom) / Math.max(1, viewHeight);
  cameraRig.desiredTarget.addScaledVector(cameraRig.rightXZ, dxPx * worldPerPx);
  cameraRig.desiredTarget.addScaledVector(cameraRig.forwardXZ, -dyPx * worldPerPx / 0.78);
}

// Touch events for Android tablet support
webglCanvas.addEventListener('touchstart', function (ev) {
  if (state.phase !== 'playing') return;
  ev.preventDefault();
  for (let i = 0; i < ev.changedTouches.length; i++) {
    const t = ev.changedTouches[i];
    activeTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
  }
  if (activeTouches.size === 1) {
    const only = Array.from(activeTouches.values())[0];
    touchMoved = false;
    touchStartTime = performance.now();
    touchStartPos = { x: only.x, y: only.y };
    pointerState._lastSingleTouch = { x: only.x, y: only.y };
    pointerState.curX = only.x;
    pointerState.curY = only.y;
  } else if (activeTouches.size >= 2) {
    selectBoxEl.style.display = 'none';
    pointerState.draggingBox = false;
    deactivateJoystick();
    const pts = Array.from(activeTouches.values());
    pinchLastDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    pinchLastMid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
  }
}, { passive: false });

webglCanvas.addEventListener('touchmove', function (ev) {
  if (activeTouches.size === 0) return;
  ev.preventDefault();
  if (state.placingBase && ev.changedTouches.length > 0) {
    const t0 = ev.changedTouches[0];
    pointerState.curX = t0.clientX;
    pointerState.curY = t0.clientY;
    return;
  }
  for (let i = 0; i < ev.changedTouches.length; i++) {
    const t = ev.changedTouches[i];
    if (activeTouches.has(t.identifier)) {
      activeTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
    }
  }
  if (activeTouches.size === 1) {
    const only = Array.from(activeTouches.values())[0];
    const dx = only.x - touchStartPos.x;
    const dy = only.y - touchStartPos.y;
    if (Math.hypot(dx, dy) >= CONFIG.JOYSTICK.DEADZONE_PX) touchMoved = true;

    if (touchMoved && state.selectedIds.size > 0 && state.touchDragMode === 'joystick') {
      activateJoystick(touchStartPos.x, touchStartPos.y, only.x, only.y);
    } else if (touchMoved && state.touchDragMode === 'box') {
      pointerState.draggingBox = true;
      const left = Math.min(touchStartPos.x, only.x);
      const top = Math.min(touchStartPos.y, only.y);
      selectBoxEl.style.left = left + 'px';
      selectBoxEl.style.top = top + 'px';
      selectBoxEl.style.width = Math.abs(only.x - touchStartPos.x) + 'px';
      selectBoxEl.style.height = Math.abs(only.y - touchStartPos.y) + 'px';
      selectBoxEl.style.display = 'block';
    } else if (touchMoved) {
      const prev = pointerState._lastSingleTouch || touchStartPos;
      panCameraByPixels(-(only.x - prev.x), -(only.y - prev.y));
    }
    pointerState._lastSingleTouch = { x: only.x, y: only.y };
  } else if (activeTouches.size >= 2) {
    const pts = Array.from(activeTouches.values());
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
    if (pinchLastDist > 4) {
      const scale = dist / pinchLastDist;
      cameraRig.desiredZoom = Math.max(CONFIG.CAMERA.ZOOM_MIN, Math.min(CONFIG.CAMERA.ZOOM_MAX, cameraRig.desiredZoom * scale));
    }
    if (pinchLastMid) {
      panCameraByPixels(-(mid.x - pinchLastMid.x), -(mid.y - pinchLastMid.y));
    }
    pinchLastDist = dist;
    pinchLastMid = mid;
    touchMoved = true;
  }
}, { passive: false });

webglCanvas.addEventListener('touchend', function (ev) {
  if (ev.changedTouches.length === 0) return;
  const ended = ev.changedTouches[0];

  if (activeTouches.size === 1) {
    if (state.joystick.active) {
      deactivateJoystick();
      syncRosterUI();
    } else if (pointerState.draggingBox && state.touchDragMode === 'box') {
      pointerState.draggingBox = false;
      selectBoxEl.style.display = 'none';
      finishBoxSelection(touchStartPos.x, touchStartPos.y, ended.clientX, ended.clientY, false);
    } else if (!touchMoved && (performance.now() - touchStartTime) < 420) {
      handleShortClickSelectOrOrder(ended.clientX, ended.clientY, 42);
    }
    pointerState._lastSingleTouch = null;
  }

  for (let i = 0; i < ev.changedTouches.length; i++) {
    activeTouches.delete(ev.changedTouches[i].identifier);
  }
  if (activeTouches.size < 2) {
    pinchLastDist = 0;
    pinchLastMid = null;
  }
  if (activeTouches.size === 1) {
    pointerState._lastSingleTouch = Array.from(activeTouches.values())[0];
  }
}, { passive: false });

// Keyboard controls (desktop & Chromebook)
window.addEventListener('keydown', function (ev) {
  const code = ev.code;
  keysDown.add(code);

  if (code === 'F3' || code === 'Backquote') {
    ev.preventDefault();
    toggleDebugOverlay();
    return;
  }
  if (code === 'KeyP') {
    togglePause();
    return;
  }
  if (code === 'KeyR') {
    restartGame();
    return;
  }
  if (code === 'KeyN') {
    callNextWaveEarly();
    return;
  }
  if (code === 'KeyB') {
    toggleBasePlacement();
    return;
  }
  if (code === 'KeyF') {
    setGlobalRallyMode();
    return;
  }
  if (code === 'KeyV') {
    triggerManualVent();
    return;
  }
  if (code === 'KeyG') {
    toggleRangeRings();
    return;
  }
  if (code === 'Escape') {
    if (state.placingBase) {
      toggleBasePlacement(true);
    } else {
      clearSelection();
    }
    return;
  }
  if (code === 'Equal' || code === 'NumpadAdd') {
    cameraRig.desiredZoom = Math.min(CONFIG.CAMERA.ZOOM_MAX, cameraRig.desiredZoom * 1.15);
    return;
  }
  if (code === 'Minus' || code === 'NumpadSubtract') {
    cameraRig.desiredZoom = Math.max(CONFIG.CAMERA.ZOOM_MIN, cameraRig.desiredZoom / 1.15);
    return;
  }
  if (code === 'Digit1' && state.mechs[0] && state.mechs[0].alive) {
    toggleMechSelection(state.mechs[0]);
  } else if (code === 'Digit2' && state.mechs[1] && state.mechs[1].alive) {
    toggleMechSelection(state.mechs[1]);
  } else if (code === 'Digit3' && state.mechs[2] && state.mechs[2].alive) {
    toggleMechSelection(state.mechs[2]);
  } else if (code === 'Digit4' || code === 'Tab') {
    ev.preventDefault();
    selectAllLivingMechs();
  } else if (code === 'KeyH' || code === 'Space') {
    ev.preventDefault();
    const alive = state.mechs.filter(function (m) { return m.alive; });
    if (alive.length > 0) {
      let cx = 0, cz = 0;
      alive.forEach(function (m) { cx += m.pos.x; cz += m.pos.z; });
      cameraRig.desiredTarget.set(cx / alive.length, 0, cz / alive.length);
    }
  }
});

window.addEventListener('keyup', function (ev) {
  keysDown.delete(ev.code);
});
window.addEventListener('blur', function () {
  keysDown.clear();
  pointerState.leftDown = false;
  pointerState.rightDown = false;
  pointerState.panningMouse = false;
  pointerState.draggingBox = false;
  deactivateJoystick();
  selectBoxEl.style.display = 'none';
});

function updateKeyboardCamera(dt) {
  let moveRight = 0;
  let moveFwd = 0;
  if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) moveRight -= 1;
  if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) moveRight += 1;
  if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) moveFwd += 1;
  if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) moveFwd -= 1;

  if (moveRight !== 0 || moveFwd !== 0) {
    const len = Math.hypot(moveRight, moveFwd);
    moveRight /= len;
    moveFwd /= len;
    const spd = (CONFIG.CAMERA.PAN_SPEED / cameraRig.zoom) * dt;
    cameraRig.desiredTarget.addScaledVector(cameraRig.rightXZ, moveRight * spd);
    cameraRig.desiredTarget.addScaledVector(cameraRig.forwardXZ, moveFwd * spd);
  }
}
