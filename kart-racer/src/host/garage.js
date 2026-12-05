// Garázs: a Turbó Brigád karaktereinek bemutatója (forgó kartok, egyenként vagy mind egyszerre).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHARACTERS } from '../shared/characters.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createKartModel, preloadModels } from './kart.js';

const canvas = document.getElementById('garage');
const params = new URLSearchParams(location.search);
const portrait = params.get('portrait'); // portrékép-generáláshoz: átlátszó háttér, közeli kép egy karakterről
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!portrait, preserveDrawingBuffer: !!portrait });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
if (!portrait) scene.background = new THREE.Color('#e2e8f0');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6;
const sun = new THREE.DirectionalLight('#fff4e0', 2.4);
sun.position.set(6, 12, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 10, bottom: -10 });
scene.add(sun, new THREE.HemisphereLight('#f8fafc', '#94a3b8', 0.8));
const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
if (!portrait) scene.add(floor);

await preloadModels(CHARACTERS, new URL('../../assets/models/', import.meta.url));
if (params.get('set') === 'kenney') {
  const names = ['oobi', 'oodi', 'ooli', 'oopi', 'oozi'];
  const loader = new GLTFLoader();
  names.forEach((n, i) => loader.load(`./assets/models/kenney/kart-${n}.glb`, gl => {
    const m = gl.scene;
    m.scale.setScalar(2.4);
    m.position.set((i - 2) * 4.2, 0, 0);
    m.rotation.y = 0.5;
    m.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(m);
  }));
}
const only = portrait || params.get('char');
const list = params.get('set') === 'kenney' ? [] : only ? CHARACTERS.filter(c => c.id === only) : CHARACTERS;
const karts = list.map((ch, i) => {
  const k = createKartModel(ch);
  const cols = Math.min(5, list.length), row = Math.floor(i / cols), col = i % cols;
  k.root.position.set((col - (cols - 1) / 2) * 4.6, 0, -row * 5.5);
  k.root.rotation.y = 0.5;
  k.update({ steer: 0, forwardOnTrack: 0, speed: 0, drifting: 0, spin: 0, boostTime: 0, y: 0 }, 0, 0);
  scene.add(k.root);
  return k;
});
const camera = new THREE.PerspectiveCamera(portrait ? 24 : only ? 30 : 36, 1, 0.1, 200);
const rows = Math.max(1, Math.ceil(list.length / 5));
if (portrait) {
  // az egész kart a sofőrrel, háromnegyed nézetből, a befoglaló dobozra illesztve
  const k = karts[0];
  k.root.rotation.y = 0.6;
  k.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(k.root), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const r = Math.max(sz.x, sz.y, sz.z) * 0.62;
  const dist = r / Math.tan((camera.fov / 2) * Math.PI / 180);
  camera.position.set(c.x + dist * 0.18, c.y + dist * 0.32, c.z + dist * 0.93);
  camera.lookAt(c.x, c.y + sz.y * 0.08, c.z);
}
else if (only) camera.position.set(3.2, 2.6, 5.2); else camera.position.set(0, 7 + rows * 2, 14 + rows * 3);
if (!portrait) camera.lookAt(0, only ? 1.1 : 0.8, only ? 0 : -(rows - 1) * 2.75);

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const spin = params.get('still') !== '1' && !portrait;
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = (now - last) / 1000; last = now;
  if (spin) for (const k of karts) k.root.rotation.y += dt * 0.5;
  renderer.render(scene, camera);
});
document.body.classList.add('ready');
