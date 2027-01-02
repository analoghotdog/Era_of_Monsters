'use strict';

let viewWidth = window.innerWidth;
let viewHeight = window.innerHeight;

function updateCameraTransform(dt) {
  // Clamp desired target to map bounds
  const limit = CONFIG.WORLD.PLAY_HALF + 4;
  cameraRig.desiredTarget.x = Math.max(-limit, Math.min(limit, cameraRig.desiredTarget.x));
  cameraRig.desiredTarget.z = Math.max(-limit, Math.min(limit, cameraRig.desiredTarget.z));
  cameraRig.desiredZoom = Math.max(CONFIG.CAMERA.ZOOM_MIN, Math.min(CONFIG.CAMERA.ZOOM_MAX, cameraRig.desiredZoom));

  const lerp = Math.min(1, dt * 12);
  cameraRig.target.lerp(cameraRig.desiredTarget, lerp);
  cameraRig.zoom += (cameraRig.desiredZoom - cameraRig.zoom) * lerp;

  const aspect = viewWidth / Math.max(1, viewHeight);
  const halfH = CONFIG.CAMERA.VIEW_SIZE / (2 * cameraRig.zoom);
  const halfW = halfH * aspect;
  camera.left = -halfW;
  camera.right = halfW;
  camera.top = halfH;
  camera.bottom = -halfH;
  camera.updateProjectionMatrix();

  // Apply damped tactical camera shake on explosions & heavy impacts
  let shakeX = 0, shakeY = 0, shakeZ = 0;
  if (state.cameraShake > 0.005) {
    const mag = state.cameraShake * 1.1;
    shakeX = (Math.random() - 0.5) * mag;
    shakeY = (Math.random() - 0.5) * mag * 0.6;
    shakeZ = (Math.random() - 0.5) * mag;
    state.cameraShake = Math.max(0, state.cameraShake - dt * 3.8);
  } else {
    state.cameraShake = 0;
  }

  camera.position.set(
    cameraRig.target.x + cameraRig.offset.x + shakeX,
    cameraRig.target.y + cameraRig.offset.y + shakeY,
    cameraRig.target.z + cameraRig.offset.z + shakeZ
  );
  camera.lookAt(
    cameraRig.target.x + shakeX * 0.4,
    cameraRig.target.y,
    cameraRig.target.z + shakeZ * 0.4
  );
}

function handleResize() {
  viewWidth = window.innerWidth;
  viewHeight = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.RENDER.MAX_DPR));
  renderer.setSize(viewWidth, viewHeight, false);

  const dpr2d = Math.min(window.devicePixelRatio || 1, 2);
  overlayCanvas.width = Math.floor(viewWidth * dpr2d);
  overlayCanvas.height = Math.floor(viewHeight * dpr2d);
  overlayCtx.setTransform(dpr2d, 0, 0, dpr2d, 0, 0);

  updateCameraTransform(1);
}

const _projVec = new THREE.Vector3();
function worldToScreen(worldPos, yOffset) {
  _projVec.set(worldPos.x, worldPos.y + (yOffset || 0), worldPos.z);
  _projVec.project(camera);
  return {
    x: (_projVec.x * 0.5 + 0.5) * viewWidth,
    y: (-_projVec.y * 0.5 + 0.5) * viewHeight,
    visible: _projVec.z >= -1 && _projVec.z <= 1
  };
}

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _ndc = new THREE.Vector2();
const _hitPt = new THREE.Vector3();

function screenToGround(clientX, clientY) {
  _ndc.x = (clientX / Math.max(1, viewWidth)) * 2 - 1;
  _ndc.y = -(clientY / Math.max(1, viewHeight)) * 2 + 1;
  raycaster.setFromCamera(_ndc, camera);
  const hit = raycaster.ray.intersectPlane(groundPlane, _hitPt);
  return hit ? _hitPt.clone() : null;
}
