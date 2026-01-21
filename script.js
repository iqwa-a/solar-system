
// SCENE SETUP WITH CINEMATIC QUALITY

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 15000);

camera.position.set(0, 200, 400);



const renderer = new THREE.WebGLRenderer({

  antialias: true, // Keep AA, but can be disabled if still laggy

  alpha: true,

  powerPreference: "high-performance",

  precision: "mediump"

});

renderer.setSize(window.innerWidth, window.innerHeight);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.2)); // Balance between sharp and fast

renderer.shadowMap.enabled = true;

renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Keep soft shadows

renderer.toneMapping = THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 1.2; // Slightly brighter to compensate

renderer.outputEncoding = THREE.sRGBEncoding;

renderer.physicallyCorrectLights = true;



document.getElementById('canvas-container').appendChild(renderer.domElement);



// POST-PROCESSING: UNREAL BLOOM

const renderScene = new THREE.RenderPass(scene, camera);

const bloomPass = new THREE.UnrealBloomPass(

  new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), // Restored to half resolution for decent quality

  1.5, 0.4, 0.85

);

bloomPass.threshold = 0.05;

bloomPass.strength = 2.0;

bloomPass.radius = 1.0;



const composer = new THREE.EffectComposer(renderer);

composer.addPass(renderScene);

composer.addPass(bloomPass);



// ============================================
// AUDIO SYSTEM - BGM & SFX
// ============================================

const audioManager = {
  bgm: null,
  sfxClickSound: null,
  bgmEnabled: true,
  sfxEnabled: true,
  bgmVolume: 0.4,
  sfxVolume: 0.6,

  init() {
    // Create BGM Audio
    this.bgm = new Audio('sound/bgm.mp3');
    this.bgm.loop = true;
    this.bgm.volume = this.bgmVolume;
    
    // Create SFX Audio
    this.sfxClickSound = new Audio('sound/click.mp3');
    this.sfxClickSound.volume = this.sfxVolume;

    console.log('Audio System Initialized');
  },

  playBGM() {
    if (this.bgmEnabled && this.bgm) {
      this.bgm.play().catch(err => console.log('BGM play prevented:', err));
    }
  },

  stopBGM() {
    if (this.bgm) {
      this.bgm.pause();
      this.bgm.currentTime = 0;
    }
  },

  toggleBGM() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled) {
      this.playBGM();
    } else {
      this.stopBGM();
    }
    return this.bgmEnabled;
  },

  playSFX(soundType = 'click') {
    // Ensure audio is initialized
    if (!this.bgm) {
      this.init();
    }
    if (!this.sfxEnabled) return;
    if (soundType === 'click' && this.sfxClickSound) {
      try {
        this.sfxClickSound.currentTime = 0;
        this.sfxClickSound.play().catch(err => console.log('SFX play prevented:', err));
      } catch (e) {
        console.log('Error playing SFX:', e);
      }
    }
  },

  toggleSFX() {
    this.sfxEnabled = !this.sfxEnabled;
    return this.sfxEnabled;
  },

  setBGMVolume(volume) {
    this.bgmVolume = Math.max(0, Math.min(1, volume));
    if (this.bgm) this.bgm.volume = this.bgmVolume;
  },

  setSFXVolume(volume) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    if (this.sfxClickSound) this.sfxClickSound.volume = this.sfxVolume;
  }
};

// Initialize audio on first interaction
let audioInitialized = false;
document.addEventListener('click', () => {
  if (!audioInitialized) {
    audioManager.init();
    audioManager.playBGM();
    audioInitialized = true;
  }
}, { once: true });



// HIGH-RESOLUTION REALISTIC TEXTURE URLS

const textures = {

  sun: "images/sun.jpg",

  mercury: "images/mercury.jpg",

  venus: {

    atmosphere: "images/venus_atmosphere.jpg",

    surface: "images/venus_surface.jpg",

  },

  earth: {

    daymap: "images/earth.jpg",

    // clouds: "images/earth_clouds.jpg", // Missing

    // normal: "images/earth_normal_map.jpg", // Missing

    // specular: "images/earth_specular_map.tif" // Missing

  },

  mars: "images/mars.jpg",

  jupiter: "images/jupiter.jpg",

  saturn: {

    planet: "images/saturn.jpg",

    ringAlpha: "images/saturn_ring.png",

  },

  uranus: "images/uranus.jpg",

  neptune: "images/neptune.jpg",

  pluto: "images/pluto.jpg",

  moon: "images/moon.jpg",

  eris: "images/eris.jpg",

  haumea: "images/haumea.jpg",

  makemake: "images/makemake.jpg",

  comet: "images/comet.jpg", // Optional if needed, but we will use particles

  lensflare0: "images/lensflare0.png",

  lensflare3: "images/lensflare3.png"

};





const textureLoader = new THREE.TextureLoader();



// CONTROLS

class SimpleOrbitControls {

  constructor(camera, domElement) {

    this.camera = camera;

    this.domElement = domElement;

    this.enabled = true;

    this.enableDamping = true;

    this.dampingFactor = 0.08; // Smoother damping

    this.minDistance = 50;

    this.maxDistance = 15000; // Increased to cover larger solar system

    this.target = new THREE.Vector3(0, 0, 0);

    this.spherical = new THREE.Spherical();

    this.sphericalDelta = new THREE.Spherical();

    this.scale = 1;

    this.panOffset = new THREE.Vector3();

    this.rotateStart = new THREE.Vector2();

    this.rotateEnd = new THREE.Vector2();

    this.rotateDelta = new THREE.Vector2();

    this.panStart = new THREE.Vector2();

    this.panEnd = new THREE.Vector2();

    this.panDelta = new THREE.Vector2();

    this.state = 'none';

    this.onMouseDown = this.onMouseDown.bind(this);

    this.onMouseMove = this.onMouseMove.bind(this);

    this.onMouseUp = this.onMouseUp.bind(this);

    this.onMouseWheel = this.onMouseWheel.bind(this);

    this.domElement.addEventListener('mousedown', this.onMouseDown);

    this.domElement.addEventListener('wheel', this.onMouseWheel, { passive: false });

  }



  onMouseDown(event) {

    if (!this.enabled) return;

    event.preventDefault();

    if (event.button === 0) {

      this.state = 'rotate';

      this.rotateStart.set(event.clientX, event.clientY);

    } else if (event.button === 2) {

      this.state = 'pan';

      this.panStart.set(event.clientX, event.clientY);

    }

    document.addEventListener('mousemove', this.onMouseMove);

    document.addEventListener('mouseup', this.onMouseUp);

  }



  onMouseMove(event) {

    if (!this.enabled) return;

    event.preventDefault();

    if (this.state === 'rotate') {

      this.rotateEnd.set(event.clientX, event.clientY);

      this.rotateDelta.subVectors(this.rotateEnd, this.rotateStart).multiplyScalar(0.5);

      const element = this.domElement;

      this.sphericalDelta.theta -= 2 * Math.PI * this.rotateDelta.x / element.clientHeight;

      this.sphericalDelta.phi -= 2 * Math.PI * this.rotateDelta.y / element.clientHeight;

      this.rotateStart.copy(this.rotateEnd);

    } else if (this.state === 'pan') {

      this.panEnd.set(event.clientX, event.clientY);

      this.panDelta.subVectors(this.panEnd, this.panStart).multiplyScalar(0.5);

      this.pan(this.panDelta.x, this.panDelta.y);

      this.panStart.copy(this.panEnd);

    }

  }



  onMouseUp() {

    if (!this.enabled) return;

    document.removeEventListener('mousemove', this.onMouseMove);

    document.removeEventListener('mouseup', this.onMouseUp);

    this.state = 'none';

  }



  onMouseWheel(event) {

    if (!this.enabled) return;

    event.preventDefault();

    if (event.deltaY < 0) {

      this.scale *= 0.95;

    } else {

      this.scale /= 0.95;

    }

  }



  pan(deltaX, deltaY) {

    const offset = this.camera.position.clone().sub(this.target);

    let targetDistance = offset.length();

    targetDistance *= Math.tan((this.camera.fov / 2) * Math.PI / 180.0);

    const panLeft = new THREE.Vector3();

    panLeft.setFromMatrixColumn(this.camera.matrix, 0);

    panLeft.multiplyScalar(-2 * deltaX * targetDistance / this.domElement.clientHeight);

    const panUp = new THREE.Vector3();

    panUp.setFromMatrixColumn(this.camera.matrix, 1);

    panUp.multiplyScalar(2 * deltaY * targetDistance / this.domElement.clientHeight);

    this.panOffset.add(panLeft).add(panUp);

  }



  update() {

    const offset = this.camera.position.clone().sub(this.target);

    this.spherical.setFromVector3(offset);

    this.spherical.theta += this.sphericalDelta.theta;

    this.spherical.phi += this.sphericalDelta.phi;

    this.spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, this.spherical.phi));

    this.spherical.radius *= this.scale;

    this.spherical.radius = Math.max(this.minDistance, Math.min(this.maxDistance, this.spherical.radius));

    this.target.add(this.panOffset);

    offset.setFromSpherical(this.spherical);

    this.camera.position.copy(this.target).add(offset);

    this.camera.lookAt(this.target);

    if (this.enableDamping) {

      this.sphericalDelta.theta *= (1 - this.dampingFactor);

      this.sphericalDelta.phi *= (1 - this.dampingFactor);

      this.scale = 1 + (this.scale - 1) * (1 - this.dampingFactor);

    } else {

      this.sphericalDelta.set(0, 0, 0);

      this.scale = 1;

    }

    this.panOffset.set(0, 0, 0);

  }

}



const controls = new SimpleOrbitControls(camera, renderer.domElement);



// LIGHTING & SUN

const ambientLight = new THREE.AmbientLight(0x404040, 1.5);

scene.add(ambientLight);



const sunLight = new THREE.PointLight(0xffffff, 4.0, 5000);

sunLight.castShadow = true;

sunLight.shadow.mapSize.width = 2048; // Restored to 2048 for better shadows

sunLight.shadow.mapSize.height = 2048;

sunLight.shadow.camera.near = 1;

sunLight.shadow.camera.far = 5000;

sunLight.shadow.bias = -0.00005;

sunLight.shadow.radius = 2;

scene.add(sunLight);



// Lensflare

if (textures.lensflare0 && textures.lensflare3) {

  const textureFlare0 = textureLoader.load(textures.lensflare0);

  const textureFlare3 = textureLoader.load(textures.lensflare3);

  const lensflare = new THREE.Lensflare();

  lensflare.addElement(new THREE.LensflareElement(textureFlare0, 600, 0, new THREE.Color(0xffdd44)));

  lensflare.addElement(new THREE.LensflareElement(textureFlare3, 60, 0.6));

  lensflare.addElement(new THREE.LensflareElement(textureFlare3, 70, 0.7));

  lensflare.addElement(new THREE.LensflareElement(textureFlare3, 120, 0.9));

  lensflare.addElement(new THREE.LensflareElement(textureFlare3, 70, 1));

  sunLight.add(lensflare);

}



// Sun Mesh

const sunGeometry = new THREE.SphereGeometry(80, 96, 96); // Restored smooth geometry

const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffdd88 });

const sun = new THREE.Mesh(sunGeometry, sunMaterial);

scene.add(sun);



textureLoader.load(textures.sun, (texture) => {

  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  sunMaterial.map = texture;

  sunMaterial.needsUpdate = true;

});



// Corona (DISABLED per request "without valid particles")

/*

const coronaGeometry = new THREE.BufferGeometry();

const coronaPositions = [];

const coronaCount = 4000;

for (let i = 0; i < coronaCount; i++) {

  const theta = Math.random() * Math.PI * 2;

  const phi = Math.acos(Math.random() * 2 - 1);

  const radius = 38 + Math.random() * 25;

  coronaPositions.push(

    radius * Math.sin(phi) * Math.cos(theta),

    radius * Math.sin(phi) * Math.sin(theta),

    radius * Math.cos(phi)

  );

}

coronaGeometry.setAttribute('position', new THREE.Float32BufferAttribute(coronaPositions, 3));

const coronaMaterial = new THREE.PointsMaterial({

  color: 0xffaa00,

  size: 2,

  transparent: true,

  opacity: 0.6,

  blending: THREE.AdditiveBlending,

  sizeAttenuation: true,

  depthWrite: false

});

const corona = new THREE.Points(coronaGeometry, coronaMaterial);

sun.add(corona);

*/



// DATA SELURUH PLANET DENGAN TEXTURE REALISTIK (UPDATED WITH ORBIT INCLINATION & ECCENTRICITY)

const planetsData = [

  {

    name: 'Merkurius', size: 2.5, distance: 120, speed: 0.04, rotationSpeed: 0.004, tilt: 0.03,

    orbitInclination: 7, orbitNode: 48, eccentricity: 0.205,

    type: 'Planet Kebumian', diameter: '4,879 km', distanceFromSun: '57.9 juta km', moons: 0,

    texture: textures.mercury, baseColor: 0x8C7853,

    roughness: 0.95, metalness: 0.0, bumpScale: 0.5,

    description: 'Planet terkecil dengan variasi suhu ekstrem antara siang dan malam.', hasAtmosphere: false

  },

  {

    name: 'Venus', size: 5.5, distance: 200, speed: 0.03, rotationSpeed: -0.002, tilt: 177.3,

    orbitInclination: 3.4, orbitNode: 76, eccentricity: 0.007,

    type: 'Planet Kebumian', diameter: '12,104 km', distanceFromSun: '108.2 juta km', moons: 0,

    texture: textures.venus.surface, cloudTexture: textures.venus.atmosphere, baseColor: 0xFFC649,

    roughness: 0.85, metalness: 0.0, bumpScale: 0.3,

    description: 'Planet terpanas di tata surya dengan atmosfer tebal dan beracun.', hasAtmosphere: true, atmosphereColor: 0xffaa44, atmosphereOpacity: 0.8,

    hasClouds: true, cloudOpacity: 0.9, cloudSpeed: 0.0002

  },

  {

    name: 'Bumi', size: 6, distance: 300, speed: 0.025, rotationSpeed: 0.01, tilt: 23.5,

    orbitInclination: 0, orbitNode: 0, eccentricity: 0.017,

    type: 'Planet Kebumian', diameter: '12,742 km', distanceFromSun: '149.6 juta km', moons: 1,

    texture: textures.earth.daymap, normalMap: textures.earth.normal, specularMap: textures.earth.specular,

    moonTexture: textures.moon, // Earth Moon specific

    cloudTexture: textures.earth.clouds, baseColor: 0x6B93D6,

    roughness: 0.7, metalness: 0.0, bumpScale: 0.8,

    description: 'Rumah kita, satu-satunya planet yang diketahui memiliki kehidupan.', hasAtmosphere: true, atmosphereColor: 0x87CEEB, atmosphereOpacity: 0.6,

    hasClouds: true, cloudOpacity: 0.7, cloudSpeed: 0.0001

  },

  {

    name: 'Mars', size: 4, distance: 400, speed: 0.02, rotationSpeed: 0.009, tilt: 25.2,

    orbitInclination: 1.85, orbitNode: 49, eccentricity: 0.094,

    type: 'Planet Kebumian', diameter: '6,779 km', distanceFromSun: '227.9 juta km', moons: 2,

    moonTexture: textures.moon, // Use generic moon texture for Phobos/Deimos

    texture: textures.mars, baseColor: 0xCD5C5C,

    roughness: 0.9, metalness: 0.0, bumpScale: 0.6,

    description: 'Planet Merah dengan tudung es kutub dan gunung berapi terbesar.', hasAtmosphere: true, atmosphereColor: 0xDEB887, atmosphereOpacity: 0.4

  },

  {

    name: 'Jupiter', size: 70, distance: 800, speed: 0.013, rotationSpeed: 0.02, tilt: 3.1,

    orbitInclination: 1.3, orbitNode: 100, eccentricity: 0.049,

    type: 'Raksasa Gas', diameter: '139,820 km', distanceFromSun: '778.5 juta km', moons: 4,

    moonTexture: textures.moon, // Galilean moons

    texture: textures.jupiter, baseColor: 0xD8CA9D,

    roughness: 0.3, metalness: 0.0,

    description: 'Planet terbesar di tata surya dengan badai Bintik Merah Raksasa.', hasAtmosphere: true, atmosphereColor: 0xD2691E, atmosphereOpacity: 0.6

  },

  {

    name: 'Saturnus', size: 60, distance: 1200, speed: 0.01, rotationSpeed: 0.018, tilt: 26.7,

    orbitInclination: 2.5, orbitNode: 113, eccentricity: 0.057,

    type: 'Raksasa Gas', diameter: '116,460 km', distanceFromSun: '1.43 miliar km', moons: 3,

    moonTexture: textures.moon, // Titan etc

    texture: textures.saturn.planet, baseColor: 0xFAD5A5,

    roughness: 0.3, metalness: 0.0,

    description: 'Terkenal dengan sistem cincinnya yang indah dan kompleks.', hasAtmosphere: true, atmosphereColor: 0xF4A460, atmosphereOpacity: 0.6, hasRings: true, ringTexture: textures.saturn.ringAlpha

  },

  {

    name: 'Uranus', size: 28, distance: 1700, speed: 0.007, rotationSpeed: 0.012, tilt: 97.8,

    orbitInclination: 0.8, orbitNode: 74, eccentricity: 0.046,

    type: 'Raksasa Es', diameter: '50,724 km', distanceFromSun: '2.87 miliar km', moons: 2,

    moonTexture: textures.moon,

    texture: textures.uranus, baseColor: 0x4FD0E7,

    roughness: 0.4, metalness: 0.0,

    description: 'Raksasa es yang unik karena berotasi menyamping (pada sisinya).', hasAtmosphere: true, atmosphereColor: 0x87CEEB, atmosphereOpacity: 0.8, hasRings: true

  },

  {

    name: 'Neptunus', size: 28, distance: 2200, speed: 0.005, rotationSpeed: 0.013, tilt: 28.3,

    orbitInclination: 1.8, orbitNode: 131, eccentricity: 0.011,

    type: 'Raksasa Es', diameter: '49,244 km', distanceFromSun: '4.50 miliar km', moons: 2,

    moonTexture: textures.moon,

    texture: textures.neptune, baseColor: 0x4169E1,

    roughness: 0.4, metalness: 0.0,

    description: 'Planet paling berangin dengan badai supersonik dan warna biru tua.', hasAtmosphere: true, atmosphereColor: 0x1E90FF, atmosphereOpacity: 0.8

  },

  {

    name: 'Pluto', size: 6, distance: 2700, speed: 0.003, rotationSpeed: 0.005, tilt: 122.5,

    orbitInclination: 17, orbitNode: 110, eccentricity: 0.244, // High eccentricity

    type: 'Planet Kerdil', diameter: '2,377 km', distanceFromSun: '5.9 miliar km', moons: 5,

    moonTexture: textures.moon, // Charon etc

    texture: textures.pluto, baseColor: 0x8B7355,

    roughness: 0.85, metalness: 0.0, bumpScale: 0.7,

    description: 'Planet kerdil dengan atmosfer tipis dan permukaan berbatu es.', hasAtmosphere: false

  },

  {

    name: 'Eris', size: 6, distance: 3200, speed: 0.0028, rotationSpeed: 0.006, tilt: 44,

    orbitInclination: 44, orbitNode: 150, eccentricity: 0.44, // Extreme eccentricity

    type: 'Planet Kerdil', diameter: '2,326 km', distanceFromSun: '10.1 miliar km', moons: 1,

    moonTexture: textures.moon,

    texture: textures.eris, baseColor: 0xeeeeee,

    roughness: 0.9, metalness: 0.1,

    description: 'Planet kerdil masif yang terletak di piringan tersebar.', hasAtmosphere: false

  },

  {

    name: 'Haumea', size: 5, distance: 3600, speed: 0.0025, rotationSpeed: 0.03, tilt: 28,

    orbitInclination: 28, orbitNode: 200, eccentricity: 0.19,

    type: 'Planet Kerdil', diameter: '1,632 km', distanceFromSun: '6.4 miliar km', moons: 2,

    moonTexture: textures.moon,

    texture: textures.haumea, baseColor: 0xaaaaaa,

    roughness: 0.8, metalness: 0.1,

    description: 'Planet kerdil berbentuk lonjong karena rotasinya yang sangat cepat.', hasAtmosphere: false

  },

  {

    name: 'Makemake', size: 5.5, distance: 4000, speed: 0.0022, rotationSpeed: 0.005, tilt: 29,

    orbitInclination: 29, orbitNode: 290, eccentricity: 0.16,

    type: 'Planet Kerdil', diameter: '1,430 km', distanceFromSun: '6.8 miliar km', moons: 1,

    moonTexture: textures.moon,

    texture: textures.makemake, baseColor: 0xcc9966,

    roughness: 0.9, metalness: 0.0,

    description: 'Planet kerdil kedua terterang di sabuk Kuiper.', hasAtmosphere: false

  }

];



// GENERATE PLANETS

const planets = [];



planetsData.forEach((planetData) => {

  // 1. Setup Orbital Plane (Inclination & Node)

  const orbitBase = new THREE.Group();

  // Randomize node roughly or use data if provided, but to ensure "crossing like eyebrows", we vary the Y rotation (node)

  // If we want them to cross visibly, having different Y rotations is key.

  const nodeAngle = (planetData.orbitNode || Math.random() * 360) * (Math.PI / 180);

  const inclinationAngle = (planetData.orbitInclination || 0) * (Math.PI / 180);



  orbitBase.rotation.y = nodeAngle; // Longitude of Ascending Node

  orbitBase.rotation.z = inclinationAngle; // Inclination (tilt around local Z axis after Y rotation? No, Euler XYZ)

  // ThreeJS Default Euler is XYZ: Rot X, then Y, then Z.

  // We want: Rotate Plane in 3D.

  // Let's manually nest for clarity: Node -> Inclination



  const nodeGroup = new THREE.Group();

  nodeGroup.rotation.y = nodeAngle;

  scene.add(nodeGroup);



  const inclinationGroup = new THREE.Group();

  inclinationGroup.rotation.x = inclinationAngle; // Tilt around X axis

  nodeGroup.add(inclinationGroup);



  // 2. Draw Orbit Line (ELLIPSE in XZ plane)

  const orbitGeometry = new THREE.BufferGeometry();

  const orbitPoints = [];

  const segments = 128; // Reduced from 256 for optimization

  const e = planetData.eccentricity || 0;

  const a = planetData.distance; // Semi-major axis



  for (let i = 0; i <= segments; i++) {

    const theta = (i / segments) * Math.PI * 2;

    const r = (a * (1 - e * e)) / (1 + e * Math.cos(theta));

    // Start drawing from theta=0 (Perihelion) at x = +r?

    // At theta=0, r = a(1-e) -> Perihelion distance

    // At theta=PI, r = a(1+e) -> Aphelion distance

    // We will use standard polar coordinates: x = r*cos(theta), z = r*sin(theta)

    // The origin (0,0) is naturally one focus in this polar equation equation.



    orbitPoints.push(r * Math.cos(theta), 0, r * Math.sin(theta));

  }

  orbitGeometry.setAttribute('position', new THREE.Float32BufferAttribute(orbitPoints, 3));

  const orbitMaterial = new THREE.LineBasicMaterial({ color: 0x666666, transparent: true, opacity: 0.3 });

  const orbit = new THREE.Line(orbitGeometry, orbitMaterial);

  inclinationGroup.add(orbit); // Add orbit visual to the tilted plane



  // 3. Planet Material

  const planetGeometry = new THREE.SphereGeometry(planetData.size, 48, 48); // Increased for realism





  // Determine emissive color based on planet - more realistic values

  let emissiveColor = 0x000000;

  let emissiveIntensity = 0.02;



  switch (planetData.name) {

    case 'Merkurius':

      emissiveColor = 0x2a2a2a; // Subtle gray glow for rocky surface

      emissiveIntensity = 0.03;

      break;

    case 'Venus': // Venus remains Venus

      emissiveColor = 0x4a2a00; // Warm orange glow from hot surface

      emissiveIntensity = 0.08;

      break;

    case 'Bumi':

      emissiveColor = 0x001133; // Cool blue glow from oceans

      emissiveIntensity = 0.06;

      break;

    case 'Mars': // Mars remains Mars

      emissiveColor = 0x330a00; // Reddish glow from iron-rich soil

      emissiveIntensity = 0.04;

      break;

    case 'Jupiter': // Jupiter remains Jupiter

      emissiveColor = 0x3a2a00; // Golden glow from gas giant

      emissiveIntensity = 0.12;

      break;

    case 'Saturnus':

      emissiveColor = 0x3a3a1a; // Pale golden glow

      emissiveIntensity = 0.1;

      break;

    case 'Uranus': // Uranus remains Uranus

      emissiveColor = 0x002a3a; // Cyan glow from methane atmosphere

      emissiveIntensity = 0.07;

      break;

    case 'Neptunus':

      emissiveColor = 0x001a3a; // Deep blue glow

      emissiveIntensity = 0.08;

      break;

    case 'Pluto': // Pluto remains Pluto

      emissiveColor = 0x1a1a1a; // Very subtle gray glow

      emissiveIntensity = 0.02;

      break;

  }



  const planetMaterial = new THREE.MeshStandardMaterial({

    color: planetData.baseColor,

    roughness: planetData.roughness,

    metalness: planetData.metalness,

    emissive: emissiveColor,

    emissiveIntensity: emissiveIntensity,

  });



  // 3. Load Tekstur dengan Detail Realistik

  if (planetData.texture) {

    textureLoader.load(planetData.texture, (texture) => {

      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

      texture.encoding = THREE.sRGBEncoding;

      planetMaterial.map = texture;

      planetMaterial.color.setHex(0xffffff);



      // Load normal map untuk detail permukaan

      if (planetData.normalMap) {

        textureLoader.load(planetData.normalMap, (normalTexture) => {

          normalTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

          planetMaterial.normalMap = normalTexture;

          planetMaterial.normalScale.set(1.0, 1.0);

          planetMaterial.needsUpdate = true;

        });

      }



      // Load specular/roughness map untuk realisme

      if (planetData.specularMap) {

        textureLoader.load(planetData.specularMap, (specTexture) => {

          specTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

          planetMaterial.roughnessMap = specTexture;

          planetMaterial.metalnessMap = specTexture;

          planetMaterial.needsUpdate = true;

        });

      }



      // Load cloud texture untuk planet dengan awan

      if (planetData.cloudTexture && planetData.hasClouds) {

        textureLoader.load(planetData.cloudTexture, (cloudTexture) => {

          cloudTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

          cloudTexture.encoding = THREE.sRGBEncoding;



          // Buat material awan

          const cloudMaterial = new THREE.MeshStandardMaterial({

            map: cloudTexture,

            transparent: true,

            opacity: planetData.cloudOpacity || 0.8,

            alphaMap: cloudTexture,

            side: THREE.DoubleSide,

            roughness: 1.0,

            metalness: 0.0

          });



          const cloudGeo = new THREE.SphereGeometry(planetData.size * 1.01, 48, 48);

          const cloudMesh = new THREE.Mesh(cloudGeo, cloudMaterial);

          planetMesh.add(cloudMesh);



          // Store untuk animasi

          planetMesh.userData.cloudMesh = cloudMesh;

          planetMesh.userData.cloudSpeed = planetData.cloudSpeed || 0.0001;

        });

      }



      planetMaterial.needsUpdate = true;

    });

  }



  const planetMesh = new THREE.Mesh(planetGeometry, planetMaterial);

  planetMesh.castShadow = true;

  planetMesh.receiveShadow = true;

  planetMesh.userData.planetData = planetData;



  // 4. Atmosfer

  if (planetData.hasAtmosphere) {

    const atmoGeo = new THREE.SphereGeometry(planetData.size * 1.08, 48, 48);

    const atmoMat = new THREE.MeshPhongMaterial({

      color: planetData.atmosphereColor,

      transparent: true,

      opacity: planetData.atmosphereOpacity || 0.5,

      side: THREE.BackSide,

      blending: THREE.AdditiveBlending,

      shininess: 100,

      emissive: planetData.atmosphereColor,

      emissiveIntensity: 0.3

    });

    const atmosphere = new THREE.Mesh(atmoGeo, atmoMat);

    planetMesh.add(atmosphere);



    // Add a second, more subtle glow layer

    const glowGeo = new THREE.SphereGeometry(planetData.size * 1.15, 40, 40);

    const glowMat = new THREE.MeshBasicMaterial({

      color: planetData.atmosphereColor,

      transparent: true,

      opacity: 0.2,

      side: THREE.BackSide,

      blending: THREE.AdditiveBlending

    });

    const glow = new THREE.Mesh(glowGeo, glowMat);

    planetMesh.add(glow);

  }



  // 5. Cincin

  if (planetData.hasRings) {

    const ringGeo = new THREE.RingGeometry(planetData.size * 1.4, planetData.size * 2.5, 128);

    // Simplified ring material for better visibility

    const ringMat = new THREE.MeshStandardMaterial({

      color: 0xffffff,

      side: THREE.DoubleSide,

      transparent: true,

      opacity: 0.9,

      roughness: 0.5,

      metalness: 0.1

    });



    if (planetData.ringTexture) {

      textureLoader.load(planetData.ringTexture, (tex) => {

        tex.rotation = Math.PI / 2;

        ringMat.map = tex;

        ringMat.needsUpdate = true;

      });

    }



    const ring = new THREE.Mesh(ringGeo, ringMat);

    ring.rotation.x = Math.PI / 2;

    ring.castShadow = true;

    ring.receiveShadow = true;

    // Add ring to the planetMesh (which is in the TiltGroup)

    planetMesh.add(ring);

  }



  // HIERARCHY SETUP: Node (Y) -> Inclination (X) -> PlanetWrapper (Positioning) -> Tilt -> Planet

  // We removed `planetOrbitGroup` rotating Y because we need variable distance (elliptical motion).

  // Instead, we will update the position of `planetWrapper` manually in animate() function using Polar coords.



  const planetWrapper = new THREE.Group(); // Handles Position relative to Sun (0,0,0)



  const tiltGroup = new THREE.Group(); // Axial Tilt Center

  tiltGroup.rotation.z = (planetData.tilt || 0) * (Math.PI / 180);



  tiltGroup.add(planetMesh);

  planetWrapper.add(tiltGroup);

  inclinationGroup.add(planetWrapper); // Add directly to inclination group



  // Setup initial position (at angle 0? or random)

  // We will handle position update in animate()





  // OLD CODE REPLACEMENT COMPLETE

  // Note: scene.add(nodeGroup) was done earlier.





  // 6. Bulan (Orbit around planet, so add to systemGroup or tiltGroup?)

  // Realistic: Orbit around planet equator -> TiltGroup.

  // Simple: Orbit around planet center -> SystemGroup (ignoring tilt for orbit plane).

  // Let's attach to TiltGroup so they align with rings/equator.



  const moons = [];

  if (planetData.moons > 0) {

    for (let i = 0; i < planetData.moons; i++) {

      const moonSize = planetData.size * 0.25;

      const moonDist = planetData.size * (2 + i * 0.8);

      const moonGeo = new THREE.SphereGeometry(moonSize, 32, 32);

      const moonMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 0.9 });



      if (planetData.moonTexture || textures.moon) {

        const mTexUrl = planetData.moonTexture || textures.moon;

        textureLoader.load(mTexUrl, (tex) => {

          moonMat.map = tex;

          moonMat.needsUpdate = true;

        });

      }



      const moon = new THREE.Mesh(moonGeo, moonMat);

      moon.castShadow = true;

      moon.receiveShadow = true;



      const moonGroup = new THREE.Group();

      moon.position.x = moonDist;

      moonGroup.add(moon);



      // Add moon group to TILT GROUP to match equatorial plane

      tiltGroup.add(moonGroup);



      moons.push({ mesh: moon, group: moonGroup, speed: 0.02 + i * 0.01 });

    }

  }



  planets.push({ mesh: planetMesh, wrapper: planetWrapper, data: planetData, angle: Math.random() * Math.PI * 2, moons: moons });

});



// SIDEBAR GENERATION (PROFESSIONAL UI)

const planetSidebar = document.getElementById('planetSidebar');

if (planetSidebar) {

  planetsData.forEach((pData) => {

    const item = document.createElement('div');

    item.className = 'planet-item';

    item.textContent = pData.name;

    item.onclick = () => {

      // Find planet object

      const pObj = planets.find(p => p.data.name === pData.name);

      if (pObj) {

        focusedPlanet = pObj.mesh;

        showInfo(pData);

        audioManager.playSFX('click'); // Play click sound

      }

      // Active class logic

      document.querySelectorAll('.planet-item').forEach(el => el.classList.remove('active'));

      item.classList.add('active');

    };

    planetSidebar.appendChild(item);

  });

}



// ASTEROID & BINTANG

const asteroidGeo = new THREE.DodecahedronGeometry(0.5, 0); // Detail 0 is enough

const asteroidMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.8, metalness: 0.2 });

const asteroidBelt = new THREE.InstancedMesh(asteroidGeo, asteroidMat, 3000); // Reduced count

const dummy = new THREE.Object3D();



for (let i = 0; i < 3000; i++) {

  const angle = Math.random() * Math.PI * 2;

  const dist = 550 + Math.random() * 150; // Values between Mars (400) and Jupiter (800)

  const height = (Math.random() - 0.5) * 15;

  dummy.position.set(Math.cos(angle) * dist, height, Math.sin(angle) * dist);

  dummy.scale.setScalar(0.5 + Math.random());

  dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

  dummy.updateMatrix();

  asteroidBelt.setMatrixAt(i, dummy.matrix);

}

asteroidBelt.castShadow = true;

asteroidBelt.receiveShadow = true;

scene.add(asteroidBelt);



const starGeo = new THREE.BufferGeometry();

const starPos = [];

const starColors = [];

const starSizes = [];

const starCount = 12000;



for (let i = 0; i < starCount; i++) {

  const x = (Math.random() - 0.5) * 15000; // Expanded starfield

  const y = (Math.random() - 0.5) * 15000;

  const z = (Math.random() - 0.5) * 15000;

  starPos.push(x, y, z);



  const color = new THREE.Color();

  color.setHSL(Math.random() * 0.2 + 0.6, 0.2, Math.random() * 0.5 + 0.5);

  starColors.push(color.r, color.g, color.b);

  starSizes.push(Math.random() * 2);

}

starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));

starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));

starGeo.setAttribute('size', new THREE.Float32BufferAttribute(starSizes, 1));



const starMat = new THREE.PointsMaterial({

  size: 1.5,

  vertexColors: true,

  transparent: true,

  opacity: 0.8,

  sizeAttenuation: true

});

const stars = new THREE.Points(starGeo, starMat);

scene.add(stars);



// COMETS & SHOOTING STARS SYSTEM

const comets = [];

const boxSize = 3000;



class Comet {

  constructor() {

    this.active = false;

    // Head

    const geo = new THREE.SphereGeometry(1, 16, 16);

    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    this.mesh = new THREE.Mesh(geo, mat);



    // Trail (Tail)

    const trailGeo = new THREE.BufferGeometry();

    const trailPos = new Float32Array(80 * 3); // Longer trail (80 segments)

    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));

    const trailMat = new THREE.LineBasicMaterial({

      color: 0x00f0ff,

      transparent: true,

      opacity: 0.8,

      blending: THREE.AdditiveBlending

    });

    this.trail = new THREE.Line(trailGeo, trailMat);



    // Glow/Flare

    const spriteMat = new THREE.SpriteMaterial({

      map: textureLoader.load(textures.lensflare0),

      color: 0x00ffff,

      blending: THREE.AdditiveBlending,

      transparent: true

    });

    this.flare = new THREE.Sprite(spriteMat);

    this.flare.scale.set(30, 30, 1);



    this.mesh.add(this.flare);



    scene.add(this.mesh);

    scene.add(this.trail);



    this.mesh.visible = false;

    this.trail.visible = false;



    this.velocity = new THREE.Vector3();

    this.trailPoints = [];

  }



  spawn() {

    // Start from random edge

    const x = (Math.random() - 0.5) * 10000;

    const y = (Math.random() - 0.5) * 4000;

    const z = (Math.random() - 0.5) * 10000;

    this.mesh.position.set(x, y, z);



    // Target somewhere near center but scattered

    const target = new THREE.Vector3(

      (Math.random() - 0.5) * 500,

      (Math.random() - 0.5) * 200,

      (Math.random() - 0.5) * 500

    );



    this.velocity.subVectors(target, this.mesh.position).normalize().multiplyScalar(5 + Math.random() * 5); // Speed

    this.active = true;

    this.mesh.visible = true;

    this.trail.visible = true;

    this.trailPoints = [];

  }



  update() {

    if (!this.active) return;



    this.mesh.position.add(this.velocity);



    // Update Trail

    this.trailPoints.unshift(this.mesh.position.clone());

    if (this.trailPoints.length > 80) this.trailPoints.pop();



    const positions = this.trail.geometry.attributes.position.array;

    for (let i = 0; i < this.trailPoints.length; i++) {

      positions[i * 3] = this.trailPoints[i].x;

      positions[i * 3 + 1] = this.trailPoints[i].y;

      positions[i * 3 + 2] = this.trailPoints[i].z;

    }

    this.trail.geometry.attributes.position.needsUpdate = true;



    // Fade out if far away

    if (this.mesh.position.length() > 12000) {

      this.reset();

    }

  }



  reset() {

    this.active = false;

    this.mesh.visible = false;

    this.trail.visible = false;

    // Respawn strictly timed handled by main loop

  }

}



for (let i = 0; i < 3; i++) comets.push(new Comet());







// ANIMASI & INTERAKSI

let animationSpeed = 1;

let isPaused = false;

let focusedPlanet = null; // Variable for tracking

const raycaster = new THREE.Raycaster();

const mouse = new THREE.Vector2();



const infoPanel = document.getElementById('infoPanel');

const infoContent = document.getElementById('infoPanelContent');

const closeBtn = document.getElementById('closeInfo');

const pauseBtn = document.getElementById('pauseBtn');

const playBtn = document.getElementById('playBtn');

const fastBtn = document.getElementById('fastBtn');

const speedVal = document.getElementById('speedValue');

const musicBtn = document.getElementById('musicBtn');

const sfxBtn = document.getElementById('sfxBtn');



window.addEventListener('click', onMouseClick);

window.addEventListener('resize', onWindowResize);

closeBtn.addEventListener('click', () => {

  infoPanel.classList.remove('visible');

  focusedPlanet = null; // Stop tracking

});



pauseBtn.addEventListener('click', () => setSpeed(0, true));

playBtn.addEventListener('click', () => setSpeed(1, false));

fastBtn.addEventListener('click', () => setSpeed(3, false));



// Audio Control Buttons
musicBtn.addEventListener('click', () => {
  const bgmOn = audioManager.toggleBGM();
  musicBtn.classList.toggle('active', bgmOn);
});

sfxBtn.addEventListener('click', () => {
  const sfxOn = audioManager.toggleSFX();
  sfxBtn.classList.toggle('active', sfxOn);
});



function setSpeed(speed, paused) {

  isPaused = paused;

  animationSpeed = speed;

  speedVal.textContent = isPaused ? 'PAUSED' : speed + 'x';

  pauseBtn.classList.toggle('active', isPaused);

  playBtn.classList.toggle('active', !isPaused && speed === 1);

  fastBtn.classList.toggle('active', speed === 3);

}



function onMouseClick(event) {

  if (event.target.closest('.ui-overlay') && !event.target.closest('#canvas-container')) return;

  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;

  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  // Intersect logic: need to traverse since meshes are deeper in hierarchy

  const intersects = raycaster.intersectObjects(scene.children, true);

  if (intersects.length > 0) {

    let obj = intersects[0].object;

    // Traverse up to find object with planetData

    while (obj && !obj.userData.planetData) obj = obj.parent;

    if (obj) {

      focusedPlanet = obj; // Set focus

      showInfo(obj.userData.planetData);

      audioManager.playSFX('click'); // Play click sound when planet is selected

    }

  }

}



function showInfo(data) {

  infoContent.innerHTML = `

<h2 class="planet-name">${data.name}</h2>

<span class="planet-type">${data.type}</span>

<div class="info-grid">

<div class="info-item"><div class="info-label">Diameter</div><div class="info-value">${data.diameter}</div></div>

<div class="info-item"><div class="info-label">Jarak Matahari</div><div class="info-value">${data.distanceFromSun}</div></div>

<div class="info-item"><div class="info-label">Bulan</div><div class="info-value">${data.moons}</div></div>

</div>

<p class="info-description">${data.description}</p>

`;

  infoPanel.classList.add('visible');

}



function onWindowResize() {

  camera.aspect = window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);

  composer.setSize(window.innerWidth, window.innerHeight); // Ensure composer resizes too

  bloomPass.resolution.set(window.innerWidth / 2, window.innerHeight / 2); // Update bloom resolution

}



function animate() {

  requestAnimationFrame(animate);

  const time = Date.now() * 0.001;



  sun.rotation.y += 0.0005 * animationSpeed;

  // corona.rotation.y += 0.001 * animationSpeed;



  const sizes = starGeo.attributes.size.array;

  for (let i = 0; i < starCount; i++) {

    sizes[i] = 1.5 + Math.sin(time * 2 + i) * 0.5;

  }

  starGeo.attributes.size.needsUpdate = true;



  if (!isPaused) {

    // Spawn Random Comets

    if (Math.random() < 0.015) { // 1.5% chance per frame (Increased for visibility)

      const inactive = comets.find(c => !c.active);

      if (inactive) inactive.spawn();

    }

    comets.forEach(c => c.update());



    planets.forEach(p => {

      // Orbit Motion (Elliptical)

      // r = a(1-e^2) / (1 + e*cos(theta))

      const e = p.data.eccentricity || 0;

      const a = p.data.distance;



      p.angle += p.data.speed * 0.5 * animationSpeed; // Mean anomaly approximation

      const r = (a * (1 - e * e)) / (1 + e * Math.cos(p.angle));



      p.wrapper.position.x = r * Math.cos(p.angle);

      p.wrapper.position.z = r * Math.sin(p.angle);

      // Height is 0 in the inclinationGroup's local space (XZ plane)



      // Keeping rotation logic for moons which are children

      // Moons need to rotate. BUT strict orbit group is gone.

      // We can rotate the moon container inside the tilt group?

      // Moons were attached to TiltGroup. TiltGroup doesn't rotate Y (Orbit).

      // We need to rotate the moons around the planet.

      p.moons.forEach(m => m.group.rotation.y += m.speed * animationSpeed);



      // Axial Spin (Rotate the mesh itself, which is inside the tilt group)

      p.mesh.rotation.y += p.data.rotationSpeed * animationSpeed;



      // Cloud Animation

      if (p.mesh.userData.cloudMesh) {

        p.mesh.userData.cloudMesh.rotation.y += p.mesh.userData.cloudSpeed * animationSpeed;

      }



      // Moon Orbit (Moons are in the TiltGroup, so we rotate their groups Y axis to orbit planet equator)

      p.moons.forEach(m => m.group.rotation.y += m.speed * animationSpeed);

    });

    asteroidBelt.rotation.y += 0.0002 * animationSpeed;

  }



  if (focusedPlanet) {

    const center = new THREE.Vector3();

    focusedPlanet.getWorldPosition(center);

    controls.target.lerp(center, 0.08); // Even smoother follow

  }



  controls.update();

  composer.render();

}



animate();



// ============================================

// HOME PAGE INTERACTION

// ============================================

document.getElementById('startBtn').addEventListener('click', () => {

  const home = document.getElementById('home-screen');

  const game = document.getElementById('game-ui');



  // 2. Animate Out

  home.classList.add('fade-out');



  // 3. Zoom Camera Effect (Simple Tween)

  const duration = 2000;

  const startPos = camera.position.clone();

  const targetPos = new THREE.Vector3(0, 100, 250); // Zoom in closer

  const startTime = Date.now();



  function zoomAnim() {

    const elapsed = Date.now() - startTime;

    const progress = Math.min(elapsed / duration, 1);

    const ease = 1 - Math.pow(1 - progress, 3); // Cubic ease out



    camera.position.lerpVectors(startPos, targetPos, ease);



    if (progress < 1) {

      requestAnimationFrame(zoomAnim);

    }

  }

  // Start zoom only if user hasn't moved camera manually yet

  if (!isPaused) zoomAnim();



  // 4. Show Game UI

  setTimeout(() => {

    home.style.display = 'none';

    game.classList.add('visible');

  }, 1000);

});

// BACK TO HOME BUTTON
document.getElementById('backBtn').addEventListener('click', () => {
  const home = document.getElementById('home-screen');
  const game = document.getElementById('game-ui');

  // Close info panel if open
  infoPanel.classList.remove('visible');
  focusedPlanet = null;

  // Stop BGM
  audioManager.stopBGM();

  // Animate Out Game UI
  game.classList.remove('visible');

  // Animate camera back
  const duration = 1500;
  const startPos = camera.position.clone();
  const targetPos = new THREE.Vector3(0, 200, 400); // Original position
  const startTime = Date.now();

  function zoomOutAnim() {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);

    camera.position.lerpVectors(startPos, targetPos, ease);

    if (progress < 1) {
      requestAnimationFrame(zoomOutAnim);
    }
  }

  zoomOutAnim();

  // Show Home Screen
  setTimeout(() => {
    home.classList.remove('fade-out');
    home.style.display = 'flex';
  }, 500);
});

console.log("Solar System Initialized: v2.0 (Tilt + Rings Enabled)");