// script.js

import * as THREE from "three";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.137.0/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";

import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';


// Scene, Camera, Renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 20, 50);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; 
// ✅ Set background to black (optional, but ensures cleaner canvas edges)
renderer.setClearColor(0x000000); 
document.body.appendChild(renderer.domElement);

// Orbit Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// Texture Loader
const textureLoader = new THREE.TextureLoader();

// Background Starfield
scene.background = textureLoader.load("assets/stars.jpg");

// Post-processing setup (Bloom Effect)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

// Adjusted bloom strength for a more dramatic, professional look
const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    1.2, // Increased Strength for brighter glow
    0.0, 
    0.7  
);
composer.addPass(bloomPass);


// Lights
const sunLight = new THREE.PointLight(0xfcd8a9, 2);
sunLight.position.set(0, 0, 0);
sunLight.castShadow = true; 
sunLight.shadow.mapSize.width = 2048;  
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 50;
scene.add(sunLight);

const ambientLight = new THREE.AmbientLight(0x555555);
scene.add(ambientLight);

// Planet data (no change)
const planetsData = [
  { name: "Mercury", size: 0.5, distance: 5, speed: 0.04, texture: "assets/textures/mercury.jpg" },
  { name: "Venus", size: 0.7, distance: 7, speed: 0.03, texture: "assets/textures/venus.jpg" },
  { name: "Earth", size: 0.8, distance: 10, speed: 0.02, texture: "assets/textures/earth.jpg" },
  { name: "Mars", size: 0.6, distance: 12, speed: 0.015, texture: "assets/textures/mars.jpg" },
  { name: "Jupiter", size: 1.2, distance: 16, speed: 0.008, texture: "assets/textures/jupiter.jpg" },
  { name: "Saturn", size: 1.0, distance: 20, speed: 0.007, texture: "assets/textures/saturn.jpg", ring: "assets/textures/saturn_ring.png" },
  { name: "Uranus", size: 0.9, distance: 24, speed: 0.005, texture: "assets/textures/uranus.jpg" },
  { name: "Neptune", size: 0.9, distance: 28, speed: 0.004, texture: "assets/textures/neptune.jpg" }
];

// Sun
const sunGeometry = new THREE.SphereGeometry(3, 32, 32);
//  Use a highly emissive color in the material for a better bloom effect
const sunMaterial = new THREE.MeshBasicMaterial({ 
    map: textureLoader.load("assets/textures/sun.jpg"), 
    color: 0xff8800, // A strong orange-yellow color
    emissive: 0xff9900, // The color that is 'glowing'
    emissiveIntensity: 1.5 // How intense the glow is
});
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
scene.add(sun);

// Planets
const planets = [];
planetsData.forEach(data => {
  const geo = new THREE.SphereGeometry(data.size, 32, 32);
  const mat = new THREE.MeshStandardMaterial({ map: textureLoader.load(data.texture) });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData = { distance: data.distance, speed: data.speed, angle: Math.random() * Math.PI * 2, name: data.name };
  
  mesh.receiveShadow = true;
  mesh.castShadow = true;

  // Saturn Rings
  if (data.ring) {
    const ringTexture = textureLoader.load(data.ring);
    const ringGeo = new THREE.RingGeometry(data.size * 1.2, data.size * 2, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      map: ringTexture,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.5,
      opacity: 0.8
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.receiveShadow = true;
    ring.castShadow = false;
    mesh.add(ring);
  }

  planets.push(mesh);
  scene.add(mesh);
});

// Orbits 
const orbitLines = [];
planetsData.forEach(data => {
  const curve = new THREE.EllipseCurve(0, 0, data.distance, data.distance, 0, 2 * Math.PI, false, 0);
  const points = curve.getPoints(64);
  const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(p.x, 0, p.y)));
  const material = new THREE.LineBasicMaterial({ color: 0x888888 }); // Softer orbit lines
  const orbit = new THREE.Line(geometry, material);
  scene.add(orbit);
  orbitLines.push(orbit);
});

// Time slider and orbit toggle
const timeSlider = document.getElementById("timeSlider");
const toggleOrbits = document.getElementById("toggleOrbits");

toggleOrbits.addEventListener("change", () => {
  orbitLines.forEach(orbit => (orbit.visible = toggleOrbits.checked));
});

timeSlider.addEventListener("input", () => {
    gsap.to(controls.target, {
        duration: 0.5,
        x: 0,
        y: 0,
        z: 0
    });
});

// Planet Info
const planetInfo = document.getElementById("planetInfo");
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function onClick(event) {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(planets);
  if (intersects.length > 0) {
    const planet = intersects[0].object;
    planetInfo.innerHTML = `
      <b>${planet.userData.name}</b><br>
      Distance: ${planet.userData.distance.toFixed(1)} units<br>
      Orbital Speed: ${planet.userData.speed.toFixed(3)} factor
    `;
    gsap.to(camera.position, {
      duration: 1,
      x: planet.position.x + planet.userData.distance / 2,
      y: planet.position.y + planet.userData.distance / 2,
      z: planet.position.z + planet.userData.distance / 2
    });
    controls.target.copy(planet.position);
  }
}
window.addEventListener("click", onClick);

// Resize
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  const timeSpeed = parseFloat(timeSlider.value);

  planets.forEach(p => {
    p.userData.angle += p.userData.speed * timeSpeed;
    p.position.x = Math.cos(p.userData.angle) * p.userData.distance;
    p.position.z = Math.sin(p.userData.angle) * p.userData.distance;
    p.rotation.y += 0.01;
  });

  controls.update();
  
  composer.render();
}
animate();