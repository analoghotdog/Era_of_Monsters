'use strict';

// =========================================================================
// 2. RENDERING — Three.js scene, ortho camera, procedural textures, map, VFX
// =========================================================================
const webglCanvas = document.getElementById('webgl-canvas');
const overlayCanvas = document.getElementById('overlay-canvas');
const overlayCtx = overlayCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({
  canvas: webglCanvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.RENDER.MAX_DPR));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
  renderer.outputEncoding = THREE.sRGBEncoding;
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.RENDER.BG_COLOR);
scene.fog = new THREE.Fog(CONFIG.RENDER.FOG_COLOR, CONFIG.CAMERA.FOG_NEAR, CONFIG.CAMERA.FOG_FAR);

const camera = new THREE.OrthographicCamera(-50, 50, 35, -35, 1, 320);
const cameraRig = {
  target: new THREE.Vector3(0, 0, 14),
  desiredTarget: new THREE.Vector3(0, 0, 14),
  zoom: CONFIG.CAMERA.ZOOM_DEFAULT,
  desiredZoom: CONFIG.CAMERA.ZOOM_DEFAULT,
  offset: new THREE.Vector3(
    CONFIG.CAMERA.OFFSET_DIR.x,
    CONFIG.CAMERA.OFFSET_DIR.y,
    CONFIG.CAMERA.OFFSET_DIR.z
  ).normalize().multiplyScalar(CONFIG.CAMERA.DISTANCE),
  forwardXZ: new THREE.Vector3(),
  rightXZ: new THREE.Vector3()
};
cameraRig.forwardXZ.set(-cameraRig.offset.x, 0, -cameraRig.offset.z).normalize();
cameraRig.rightXZ.set(-cameraRig.forwardXZ.z, 0, cameraRig.forwardXZ.x).normalize();

// Lighting — gritty overcast warzone sun + dusty ground bounce
const hemiLight = new THREE.HemisphereLight(0x9aa8b4, 0x453b30, 0.72);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe7c4, 1.18);
sunLight.position.set(78, 112, 58);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(CONFIG.RENDER.SHADOW_MAP_SIZE, CONFIG.RENDER.SHADOW_MAP_SIZE);
sunLight.shadow.camera.near = 24;
sunLight.shadow.camera.far = 300;
const sc = 118;
sunLight.shadow.camera.left = -sc;
sunLight.shadow.camera.right = sc;
sunLight.shadow.camera.top = sc;
sunLight.shadow.camera.bottom = -sc;
sunLight.shadow.bias = -0.0008;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x6c849c, 0.38);
rimLight.position.set(-65, 42, -85);
scene.add(rimLight);

// Procedural texture helpers (zero external assets)
