import * as THREE from 'three';
import './style.css';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8bb9d4);
scene.fog = new THREE.Fog(0x8bb9d4, 180, 950);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 1800);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xddeeff, 0x53606a, 2));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(120, 220, 80);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1800, 1800),
  new THREE.MeshStandardMaterial({ color: 0x687b68, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -8;
scene.add(ground);

// Medium procedural city.
const roadMat = new THREE.MeshStandardMaterial({ color: 0x303943, roughness: 1 });
for (let i = -4; i <= 4; i++) {
  const roadX = new THREE.Mesh(new THREE.BoxGeometry(1800, 0.25, 13), roadMat);
  roadX.position.set(0, -7.7, i * 90);
  scene.add(roadX);
  const roadZ = new THREE.Mesh(new THREE.BoxGeometry(13, 0.25, 1800), roadMat);
  roadZ.position.set(i * 90, -7.68, 0);
  scene.add(roadZ);
}
const buildingMats = [0x9aa7ad, 0xb5b2a8, 0x657b89, 0xc2b9a7, 0x778b80]
  .map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
for (let x = -8; x <= 8; x++) {
  for (let z = -8; z <= 8; z++) {
    if (Math.abs(x) % 2 === 0 && Math.abs(z) % 2 === 0) continue;
    const h = 12 + ((Math.abs(x * 17 + z * 29) * 13) % 75);
    const w = 18 + ((Math.abs(x * 7 + z * 11) * 3) % 18);
    const d = 18 + ((Math.abs(x * 13 + z * 5) * 5) % 18);
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      buildingMats[(x * x + z * z) % buildingMats.length]
    );
    building.position.set(x * 90 + (z % 2) * 18, -8 + h / 2, z * 90 + (x % 2) * 14);
    scene.add(building);
  }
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
plane.position.set(0, 65, 0);
scene.add(plane);

let yaw = 0, pitch = 0, roll = 0, speed = 48, throttle = 0, vertical = 0, external = true;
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

function updateCamera() {
  if (external) {
    const offset = new THREE.Vector3(-25, 11, 0).applyQuaternion(plane.quaternion);
    camera.position.copy(plane.position).add(offset);
    camera.lookAt(plane.position);
  } else {
    const offset = new THREE.Vector3(3, 1.8, 0).applyQuaternion(plane.quaternion);
    camera.position.copy(plane.position).add(offset);
    camera.lookAt(plane.position.clone().add(new THREE.Vector3(35, 0, 0).applyQuaternion(plane.quaternion)));
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04);
  yaw -= stickX * 0.65 * dt;
  pitch = THREE.MathUtils.clamp(pitch - stickY * 0.55 * dt, -0.55, 0.55);
  roll = THREE.MathUtils.lerp(roll, -stickX * 0.55, 0.08);
  speed = THREE.MathUtils.clamp(speed + throttle * 12 * dt, 20, 115);
  throttle *= 0.985;
  const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
  plane.quaternion.copy(rotation);
  const forward = new THREE.Vector3(1, 0, 0).applyQuaternion(rotation);
  plane.position.addScaledVector(forward, speed * dt);
  plane.position.y = THREE.MathUtils.clamp(plane.position.y + vertical * 16 * dt + pitch * 5 * dt, 18, 240);
  vertical *= 0.96;
  updateCamera();
  status.textContent = `السرعة: ${Math.round(speed * 3.6)} كم/س · الارتفاع: ${Math.round(plane.position.y * 10)} م`;
  renderer.render(scene, camera);
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});