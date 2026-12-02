// Jelenet, fények, kamera és átméretezés.
import * as THREE from 'three';

export function createRenderer(canvas, cfg) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9fd3f5');
  scene.fog = new THREE.Fog('#bfe3f8', 120, 520);

  const hemi = new THREE.HemisphereLight('#e0f2fe', '#c9b27c', 1.1);
  const sun = new THREE.DirectionalLight('#fff7e6', 1.6);
  sun.position.set(80, 140, 40);
  scene.add(hemi, sun);

  const camera = new THREE.PerspectiveCamera(cfg.CAMERA.fov, 1, 0.3, 1500);

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // Követő kamera: a kart mögött és fölött, simított mozgással
  const camPos = new THREE.Vector3();
  const look = new THREE.Vector3();
  let first = true;
  function follow(x, y, z, h, dt, constrain) {
    const C = cfg.CAMERA;
    const fx = Math.sin(h), fz = Math.cos(h);
    const tx = x - fx * C.distance, ty = y + C.height, tz = z - fz * C.distance;
    const k = first ? 1 : 1 - Math.exp(-C.follow * dt);
    first = false;
    camPos.x += (tx - camPos.x) * k;
    camPos.y += (ty - camPos.y) * k;
    camPos.z += (tz - camPos.z) * k;
    if (constrain) constrain(camPos);
    camera.position.copy(camPos);
    look.set(x + fx * C.lookAhead, y + C.lookHeight, z + fz * C.lookAhead);
    camera.lookAt(look);
  }

  return { renderer, scene, camera, follow, render: () => renderer.render(scene, camera), snapCamera: () => { first = true; } };
}
