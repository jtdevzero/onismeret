// Részecske-effektek egyetlen Points objektummal: drift-szikra, por, találati csillagok.
import * as THREE from 'three';

export function createEffects(scene, max = 900) {
  const pos = new Float32Array(max * 3);
  const col = new Float32Array(max * 3);
  const vel = new Float32Array(max * 3);
  const life = new Float32Array(max);
  const grav = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // kerek részecske (nem négyzet)
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 2, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({ size: 0.28, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.05 });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  let next = 0;
  const tmp = new THREE.Color();

  function emit(x, y, z, color, { vx = 0, vy = 0, vz = 0, spread = 1, t = 0.4, g = 9 } = {}) {
    const i = next;
    next = (next + 1) % max;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    vel[i * 3] = vx + (Math.random() - 0.5) * spread;
    vel[i * 3 + 1] = vy + Math.random() * spread;
    vel[i * 3 + 2] = vz + (Math.random() - 0.5) * spread;
    tmp.set(color);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    life[i] = t;
    grav[i] = g;
  }

  function update(dt) {
    for (let i = 0; i < max; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      if (life[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
      vel[i * 3 + 1] -= grav[i] * dt;
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  }

  // Egy kart effektjei a saját állapota alapján (minden képkockában hívva).
  function kartFx(st, dt) {
    const fx = Math.sin(st.h), fz = Math.cos(st.h), rx = -fz, rz = fx;
    if (st.drifting && !st.airborne) {
      const color = st.driftTier === 2 ? '#fb923c' : st.driftTier === 1 ? '#38bdf8' : '#f8fafc';
      const n = st.driftTier ? 3 : 1;
      for (const side of [-1, 1]) {
        for (let k = 0; k < n; k++) {
          emit(st.x - fx * 1.1 + rx * side * 1.0, st.y + 0.2, st.z - fz * 1.1 + rz * side * 1.0, color,
            { vx: -fx * 3 + rx * side * 2, vy: 2.5, vz: -fz * 3 + rz * side * 2, spread: 2, t: 0.3, g: 14 });
        }
      }
    }
    if (st.surface === 'grass' && st.speed > 6 && Math.random() < 0.7) {
      emit(st.x - fx * 1.2, st.y + 0.3, st.z - fz * 1.2, '#d6a85c', { vy: 1.5, spread: 2.5, t: 0.6, g: 3 });
    }
    if (st.boostTime > 0 && Math.random() < 0.6) {
      emit(st.x - fx * 2, st.y + 0.7, st.z - fz * 2, '#fde047', { vx: -fx * 6, vz: -fz * 6, vy: 0.5, spread: 1, t: 0.25, g: 0 });
    }
  }

  function burst(x, y, z, colors, n = 30, speed = 7) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      emit(x, y, z, colors[k % colors.length], { vx: Math.cos(a) * speed, vy: 3 + Math.random() * 4, vz: Math.sin(a) * speed, spread: 2, t: 0.8, g: 12 });
    }
  }

  return { update, kartFx, burst, emit };
}
