// Kart modell Three.js-primitívekből. A modell előre a +z irányba néz.
// Az M1-ben egy általános kart és sofőr; a Turbó Brigád karakterei az M5-ben jönnek.
import * as THREE from 'three';

export function createKartModel({ body = '#047857', accent = '#d4a72c', helmet = '#1d4ed8' } = {}) {
  const root = new THREE.Group();     // pozíció és irány
  const tilt = new THREE.Group();     // lejtés és bedőlés
  root.add(tilt);
  const mat = c => new THREE.MeshLambertMaterial({ color: c });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 2.4), mat(body));
  chassis.position.y = 0.45;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.7), mat(body));
  nose.position.set(0, 0.42, 1.4);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 0.2), mat(accent));
  bumper.position.set(0, 0.35, 1.8);
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.45), mat(accent));
  spoiler.position.set(0, 1.05, -1.15);
  const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.08), mat('#334155'));
  strutL.position.set(-0.5, 0.8, -1.1);
  const strutR = strutL.clone();
  strutR.position.x = 0.5;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.25), mat('#0f172a'));
  seat.position.set(0, 0.85, -0.55);
  tilt.add(chassis, nose, bumper, spoiler, strutL, strutR, seat);

  // Sofőr: törzs, fej, sisak, szemüveg
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.4, 4, 8), mat('#f8fafc'));
  torso.position.set(0, 1.05, -0.3);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), mat(helmet));
  head.position.set(0, 1.6, -0.25);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.12), mat('#0f172a'));
  visor.position.set(0, 1.62, 0.06);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 16), mat('#0f172a'));
  wheel.position.set(0, 1.05, 0.25);
  wheel.rotation.x = -0.5;
  tilt.add(torso, head, visor, wheel);

  // Kerekek: az elsők kormányoznak, mind forog a megtett úttal
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.34, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const tyre = mat('#111827');
  const hub = mat(accent);
  const wheels = [];
  for (const [x, z, front] of [[-0.9, 0.85, true], [0.9, 0.85, true], [-0.9, -0.85, false], [0.9, -0.85, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.36, z);
    const w = new THREE.Mesh(wheelGeo, tyre);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 8).rotateZ(Math.PI / 2), hub);
    w.add(cap);
    pivot.add(w);
    tilt.add(pivot);
    wheels.push({ pivot, w, front });
  }

  // Árnyékfolt a kart alatt (olcsóbb, mint a valódi árnyéktérkép)
  const blobCv = document.createElement('canvas');
  blobCv.width = blobCv.height = 64;
  const g = blobCv.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(15,23,42,0.55)');
  grad.addColorStop(1, 'rgba(15,23,42,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blobCv), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  tilt.add(shadow);

  let spin = 0;
  function update(state, dt) {
    for (const wh of wheels) {
      if (wh.front) wh.pivot.rotation.y = -state.steer * 0.45;
    }
    spin += (state.forwardOnTrack >= 0 ? 1 : -1) * state.speed * dt / 0.36;
    for (const wh of wheels) wh.w.rotation.x = spin;
  }

  return { root, tilt, update };
}
