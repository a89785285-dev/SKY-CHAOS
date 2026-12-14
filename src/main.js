import * as THREE from 'three';
import './style.css';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8bb9d4);
scene.fog = new THREE.Fog(0x8bb9d4, 180, 950);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 1800);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xddeeff, 0x53606a, 2));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(120, 220, 80);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -260; sun.shadow.camera.right = 260;
sun.shadow.camera.top = 260; sun.shadow.camera.bottom = -260;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1800, 1800),
  new THREE.MeshStandardMaterial({ color: 0x687b68, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -8;
ground.receiveShadow = true;
scene.add(ground);

// Soft volumetric-style cloud clusters: lightweight layered sprites made from 3D puffs.
const cloudGroups = [];
const cloudMaterial = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 1, transparent: true, opacity: 0.88 });
for (let i = 0; i < 22; i++) {
  const cloud = new THREE.Group();
  const baseX = ((i * 173) % 1500) - 750;
  const baseZ = ((i * 251) % 1300) - 650;
  for (let p = 0; p < 5; p++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(10 + ((i + p * 3) % 7), 10, 8), cloudMaterial);
    puff.position.set((p - 2) * 12, (p % 2) * 3, Math.sin(p * 1.4) * 8);
    puff.scale.set(1.6, 0.72, 1);
    cloud.add(puff);
  }
  cloud.position.set(baseX, 115 + (i % 4) * 16, baseZ);
  scene.add(cloud);
  cloudGroups.push(cloud);
}

// Medium procedural city.
const buildingColliders = [];
const roadMat = new THREE.MeshStandardMaterial({ color: 0x303943, roughness: 1 });
for (let i = -4; i <= 4; i++) {
  const roadX = new THREE.Mesh(new THREE.BoxGeometry(1800, 0.25, 13), roadMat);
  roadX.position.set(0, -7.7, i * 90);
  scene.add(roadX);
  const roadZ = new THREE.Mesh(new THREE.BoxGeometry(13, 0.25, 1800), roadMat);
  roadZ.position.set(i * 90, -7.68, 0);
  scene.add(roadZ);
}
const buildingMats = [
  0x9aa7ad, 0xb5b2a8, 0x657b89, 0xc2b9a7, 0x778b80,
  0xb9aeb0, 0x8d969c, 0xc0b7a8
].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
const glassMat = new THREE.MeshStandardMaterial({
  color: 0x24475b, metalness: 0.38, roughness: 0.22,
  emissive: 0x10212b, emissiveIntensity: 0.12
});
const windowGeometry = new THREE.BoxGeometry(3.1, 2.25, 0.18);
const windowInstances = [];
const trimMat = new THREE.MeshStandardMaterial({ color: 0xd2d2c8, roughness: 0.82 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x555d60, roughness: 0.95 });
const dummy = new THREE.Object3D();

for (let x = -8; x <= 8; x++) {
  for (let z = -8; z <= 8; z++) {
    if (Math.abs(x) % 2 === 0 && Math.abs(z) % 2 === 0) continue;
    const h = 18 + ((Math.abs(x * 17 + z * 29) * 13) % 78);
    const w = 20 + ((Math.abs(x * 7 + z * 11) * 3) % 17);
    const d = 20 + ((Math.abs(x * 13 + z * 5) * 5) % 17);
    const bx = x * 90 + (z % 2) * 18;
    const bz = z * 90 + (x % 2) * 14;
    const floors = Math.max(2, Math.floor(h / 5.2));
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      buildingMats[(x * x + z * z + Math.abs(x * z)) % buildingMats.length]
    );
    building.position.set(bx, -8 + h / 2, bz);
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);

    // Repeating inset glass windows on all four exterior facades.
    const columnsX = Math.max(2, Math.floor(w / 5.5));
    const columnsZ = Math.max(2, Math.floor(d / 5.5));
    for (let floor = 0; floor < floors; floor++) {
      const wy = -8 + 3.1 + floor * 5.1;
      if (wy > -8 + h - 2) continue;
      for (let col = 0; col < columnsX; col++) {
        const px = bx - w / 2 + (col + 0.5) * w / columnsX;
        for (const side of [-1, 1]) {
          const pz = bz + side * (d / 2 + 0.11);
          windowInstances.push({ x: px, y: wy, z: pz, ry: side < 0 ? Math.PI : 0 });
        }
      }
      for (let col = 0; col < columnsZ; col++) {
        const pz = bz - d / 2 + (col + 0.5) * d / columnsZ;
        for (const side of [-1, 1]) {
          const px = bx + side * (w / 2 + 0.11);
          windowInstances.push({ x: px, y: wy, z: pz, ry: side < 0 ? -Math.PI / 2 : Math.PI / 2 });
        }
      }
    }

    // Flat roof lip and small rooftop utility block give each silhouette more detail.
    const roofLip = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.7, d + 1.2), trimMat);
    roofLip.position.set(bx, -8 + h + 0.25, bz);
    roofLip.castShadow = true;
    scene.add(roofLip);
    const rooftop = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(4, w * 0.28), 2.2, Math.max(4, d * 0.26)),
      roofMat
    );
    rooftop.position.set(bx + w * 0.18, -8 + h + 1.7, bz - d * 0.16);
    rooftop.castShadow = true;
    scene.add(rooftop);

    // A darker ground-floor strip suggests shopfronts and entrances.
    const storefront = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, 3.2, d + 0.08),
      new THREE.MeshStandardMaterial({ color: 0x555f63, roughness: 0.8 })
    );
    storefront.position.set(bx, -6.35, bz);
    scene.add(storefront);

    buildingColliders.push({ x: bx, z: bz, halfX: w / 2 + 5, halfZ: d / 2 + 5, top: -8 + h });
  }
}

const windows = new THREE.InstancedMesh(windowGeometry, glassMat, windowInstances.length);
for (let i = 0; i < windowInstances.length; i++) {
  const win = windowInstances[i];
  dummy.position.set(win.x, win.y, win.z);
  dummy.rotation.set(0, win.ry, 0);
  dummy.updateMatrix();
  windows.setMatrixAt(i, dummy.matrix);
}
windows.instanceMatrix.needsUpdate = true;
windows.castShadow = false;
windows.receiveShadow = true;
scene.add(windows);

// Airport runway for takeoff and landing practice.
const runwayMat = new THREE.MeshStandardMaterial({ color: 0x252c32, roughness: 1 });
const runway = new THREE.Mesh(new THREE.BoxGeometry(620, 0.6, 72), runwayMat);
runway.position.set(0, -7.35, 0);
scene.add(runway);
const markingMat = new THREE.MeshBasicMaterial({ color: 0xe8e8df });
for (let x = -270; x <= 270; x += 45) {
  const mark = new THREE.Mesh(new THREE.BoxGeometry(20, 0.12, 1.5), markingMat);
  mark.position.set(x, -7.02, 0);
  scene.add(mark);
}
for (const side of [-1, 1]) {
  const edge = new THREE.Mesh(new THREE.BoxGeometry(600, 0.12, 1), markingMat);
  edge.position.set(0, -7.02, side * 33);
  scene.add(edge);
}

// Simple non-combat player aircraft model.
const plane = new THREE.Group();
const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe7e9eb, metalness: 0.2, roughness: 0.5 });
const wingMat = new THREE.MeshStandardMaterial({ color: 0x3d718c, roughness: 0.5 });
const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.35, 13, 12), bodyMat);
fuselage.rotation.z = Math.PI / 2;
plane.add(fuselage);
const nose = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.2, 12), wingMat);
nose.rotation.z = -Math.PI / 2;
nose.position.x = 8;
plane.add(nose);
plane.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 19), wingMat));
const tail = new THREE.Mesh(new THREE.BoxGeometry(2, 0.22, 7), wingMat);
tail.position.x = -5.2;
plane.add(tail);
const fin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 0.25), wingMat);
fin.position.set(-5.2, 1.2, 0);
plane.add(fin);
// Tinted cockpit canopy for a more finished aircraft silhouette.
const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x4c91ad, metalness: 0.25, roughness: 0.16, transparent: true, opacity: 0.78, clearcoat: 1 }));
canopy.scale.set(3.1, 1.05, 1.55);
canopy.position.set(2.2, 1.05, 0);
plane.add(canopy);
plane.traverse(object => { if (object.isMesh) object.castShadow = true; });
// Retractable landing gear (visual toggle only).
const gear = new THREE.Group();
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.95 });
for (const z of [-2.2, 2.2]) {
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 8), bodyMat);
  strut.position.set(-1.4, -1.8, z);
  gear.add(strut);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.32, 12), wheelMat);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(-1.4, -3, z);
  gear.add(wheel);
}
plane.add(gear);
gear.visible = true;
plane.position.set(-220, 24, 0);
scene.add(plane);

let yaw = 0, pitch = 0, roll = 0, speed = 48, throttle = 0, vertical = 0, external = true;
let gearDown = true, landed = false, crashed = false, crashTimer = 0, slowMotion = 1;
const crashEffects = [];
let crashOverlay = null;

function createCrashOverlay() {
  crashOverlay = document.createElement('div');
  crashOverlay.id = 'crash-overlay';
  crashOverlay.innerHTML = '<div class="crash-card"><div class="crash-title">انتهت الجولة</div><div class="crash-subtitle">فقدت السيطرة على الطائرة</div><button id="restart-crash">إعادة المحاولة</button></div>';
  document.body.appendChild(crashOverlay);
  document.querySelector('#restart-crash').addEventListener('click', resetFlight);
}

function spawnCrashEffect(position) {
  const core = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.95 }));
  core.position.copy(position);
  scene.add(core);
  const light = new THREE.PointLight(0xff762e, 12, 95);
  light.position.copy(position);
  scene.add(light);
  const particles = [];
  const particleMats = [0xffc04a, 0xff6a2b, 0x555b60, 0xd8d0c4].map(color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }));
  for (let i = 0; i < 42; i++) {
    const isSmoke = i > 23;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(isSmoke ? 1.8 : 0.45 + Math.random() * 0.65, 8, 7), particleMats[isSmoke ? 2 : i % 2]);
    mesh.position.copy(position);
    const direction = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 1.5, Math.random() * 2 - 1).normalize();
    particles.push({ mesh, velocity: direction.multiplyScalar(isSmoke ? 7 + Math.random() * 8 : 18 + Math.random() * 30), smoke: isSmoke });
    scene.add(mesh);
  }
  crashEffects.push({ core, light, particles, age: 0, materials: particleMats });
}

function triggerCrash() {
  if (crashed) return;
  crashed = true;
  landed = true;
  crashTimer = 0;
  slowMotion = 0.16;
  spawnCrashEffect(plane.position.clone());
  if (!crashOverlay) createCrashOverlay();
  crashOverlay.classList.add('visible');
}

function resetFlight() {
  plane.position.copy(startPosition);
  yaw = 0; pitch = 0; roll = 0; speed = 48; throttle = 0; vertical = 0;
  landed = false; crashed = false; crashTimer = 0; slowMotion = 1;
  if (crashOverlay) crashOverlay.classList.remove('visible');
}
const startPosition = new THREE.Vector3(-220, 24, 0);
const clock = new THREE.Clock();
const status = document.querySelector('#status');
const loading = document.querySelector('#loading');
setTimeout(() => loading.classList.add('hidden'), 900);

let stickX = 0, stickY = 0, dragging = false;
const stick = document.querySelector('#stick');
const knob = document.querySelector('#knob');
function setStick(event) {
  const rect = stick.getBoundingClientRect();
  let dx = event.clientX - (rect.left + rect.width / 2);
  let dy = event.clientY - (rect.top + rect.height / 2);
  const length = Math.hypot(dx, dy), max = 42;
  if (length > max) { dx = dx / length * max; dy = dy / length * max; }
  stickX = dx / max;
  stickY = dy / max;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
}
stick.addEventListener('pointerdown', event => {
  dragging = true;
  stick.setPointerCapture(event.pointerId);
  setStick(event);
});
stick.addEventListener('pointermove', event => { if (dragging) setStick(event); });
function releaseStick() {
  dragging = false;
  stickX = 0;
  stickY = 0;
  knob.style.transform = 'translate(0,0)';
}
stick.addEventListener('pointerup', releaseStick);
stick.addEventListener('pointercancel', releaseStick);

document.querySelector('#up').onclick = () => vertical = Math.min(1, vertical + 0.25);
document.querySelector('#down').onclick = () => vertical = Math.max(-1, vertical - 0.25);
document.querySelector('#throttle').onclick = () => throttle = Math.min(1, throttle + 0.15);
document.querySelector('#brake').onclick = () => throttle = Math.max(-1, throttle - 0.15);
document.querySelector('#camera').onclick = () => external = !external;
document.querySelector('#gear').onclick = () => {
  gearDown = !gearDown;
  gear.visible = gearDown;
  document.querySelector('#gear').textContent = gearDown ? 'العجلات: مفتوحة' : 'العجلات: مطوية';
};
document.querySelector('#reset').onclick = () => {
  resetFlight();
};

function updateCamera() {
  let desiredPosition, target;
  if (external) {
    const offset = new THREE.Vector3(-25, 11, 0).applyQuaternion(plane.quaternion);
    desiredPosition = plane.position.clone().add(offset);
    target = plane.position.clone();
  } else {
    const offset = new THREE.Vector3(3, 1.8, 0).applyQuaternion(plane.quaternion);
    desiredPosition = plane.position.clone().add(offset);
    target = plane.position.clone().add(new THREE.Vector3(35, 0, 0).applyQuaternion(plane.quaternion));
  }
  camera.position.lerp(desiredPosition, 0.12);
  camera.lookAt(target);
}

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(clock.getDelta(), 0.04);
  const dt = rawDt * slowMotion;
  if (crashed) {
    crashTimer += rawDt;
    slowMotion = THREE.MathUtils.lerp(slowMotion, 0.55, 0.018);
  }
  yaw -= stickX * 0.52 * dt;
  pitch = THREE.MathUtils.clamp(pitch - stickY * 0.42 * dt, -0.48, 0.48);
  roll = THREE.MathUtils.lerp(roll, -stickX * 0.48, 0.055);
  speed = THREE.MathUtils.clamp(speed + throttle * 12 * dt, 20, 115);
  throttle *= 0.985;
  const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
  plane.quaternion.copy(rotation);
  const forward = new THREE.Vector3(1, 0, 0).applyQuaternion(rotation);
  if (!landed) plane.position.addScaledVector(forward, speed * dt);
  plane.position.y = THREE.MathUtils.clamp(plane.position.y + vertical * 16 * dt + pitch * 5 * dt, -5.5, 240);
  if (!crashed) {
    const nearGround = plane.position.y <= -4.2;
    const hitsBuilding = buildingColliders.some(b => Math.abs(plane.position.x - b.x) < b.halfX && Math.abs(plane.position.z - b.z) < b.halfZ && plane.position.y < b.top + 7);
    if ((nearGround && speed > 25) || hitsBuilding) triggerCrash();
  }
  for (const effect of crashEffects) {
    effect.age += rawDt;
    const t = effect.age;
    effect.core.scale.setScalar(1 + t * 8);
    effect.core.material.opacity = Math.max(0, 0.9 - t * 0.8);
    effect.light.intensity = Math.max(0, 12 * (1 - t / 1.5));
    for (const p of effect.particles) {
      p.mesh.position.addScaledVector(p.velocity, rawDt * (p.smoke ? 0.35 : 0.7));
      p.velocity.y += (p.smoke ? 2.5 : -10) * rawDt;
      p.mesh.scale.multiplyScalar(1 + rawDt * (p.smoke ? 0.65 : 0.15));
      p.mesh.material.opacity = Math.max(0, 1 - t / (p.smoke ? 3.8 : 1.8));
    }
  }
  for (let i = crashEffects.length - 1; i >= 0; i--) {
    const e = crashEffects[i];
    if (e.age > 4) {
      scene.remove(e.core); scene.remove(e.light);
      e.particles.forEach(p => scene.remove(p.mesh));
      e.materials.forEach(m => m.dispose());
      e.core.geometry.dispose(); e.core.material.dispose();
      crashEffects.splice(i, 1);
    }
  }
  vertical *= 0.96;
  for (const cloud of cloudGroups) {
    cloud.position.x += rawDt * 1.7;
    if (cloud.position.x > 850) cloud.position.x = -850;
  }
  updateCamera();
  status.textContent = crashed ? 'انتهت الجولة · اضغط إعادة المحاولة' : `السرعة: ${Math.round(speed * 3.6)} كم/س · الارتفاع: ${Math.round(plane.position.y * 10)} م`;
  renderer.render(scene, camera);
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});