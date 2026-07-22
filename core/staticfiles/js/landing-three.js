// INDRA OS - Landing Page Three.js 3D Viewport Controller

let scene, camera, renderer, factoryGroup;
let cameraRadius = 24;
let cameraAngle = Math.PI / 4;
let modelLoaded = false;

function initThree() {
    const container = document.getElementById('three-canvas-container');
    const loadingEl = document.getElementById('three-loading-spinner');
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Create Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    scene.fog = new THREE.FogExp2(0x020617, 0.015);

    // 2. Create Camera
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(cameraRadius * Math.sin(cameraAngle), 12, cameraRadius * Math.cos(cameraAngle));
    camera.lookAt(0, 2, 0);

    // 3. Create Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0x1e293b, 1.2);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0x60a5fa, 2.5);
    mainLight.position.set(15, 25, 10);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    scene.add(mainLight);

    const accentLight1 = new THREE.DirectionalLight(0x818cf8, 2.0);
    accentLight1.position.set(-15, 15, -10);
    scene.add(accentLight1);

    const pointLight = new THREE.PointLight(0xf97316, 2.0, 30);
    pointLight.position.set(0, 5, 0);
    scene.add(pointLight);

    // 5. Grid Helper on Floor
    const gridHelper = new THREE.GridHelper(50, 40, 0x1e293b, 0x0f172a);
    gridHelper.position.y = -0.5;
    scene.add(gridHelper);

    // 6. Create Factory Group to rotate everything together
    factoryGroup = new THREE.Group();
    scene.add(factoryGroup);

    // 7. Load GLB Model using GLTFLoader
    const loader = new THREE.GLTFLoader();
    
    // Path to the GLB model (configured via STATICFILES_DIRS to serve under /static/)
    const modelUrl = '/static/models/factory.glb';

    loader.load(
        modelUrl,
        function (gltf) {
            // Successfully loaded
            const model = gltf.scene;
            
            // Adjust materials and shadows
            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                    // Inject rich sci-fi metallic materials if not set
                    if (child.material) {
                        child.material.roughness = 0.4;
                        child.material.metalness = 0.7;
                    }
                }
            });

            // Center and scale the model
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());

            model.position.x += (model.position.x - center.x);
            model.position.y += (-center.y + (size.y / 2) - 0.5); // Place bottom on grid
            model.position.z += (model.position.z - center.z);

            // Scale to look good in the viewport
            const maxDim = Math.max(size.x, size.y, size.z);
            const scaleFactor = 16 / maxDim;
            model.scale.set(scaleFactor, scaleFactor, scaleFactor);

            factoryGroup.add(model);
            modelLoaded = true;

            // Hide spinner
            if (loadingEl) loadingEl.style.display = 'none';
        },
        function (xhr) {
            // Progress tracker
            if (xhr.total > 0) {
                const percent = Math.round((xhr.loaded / xhr.total) * 100);
                const textEl = container.querySelector('.three-loading span');
                if (textEl) textEl.textContent = `Loading 3D Model: ${percent}%`;
            }
        },
        function (error) {
            console.warn('Failed to load 3D GLB model. Initializing procedural fallback. Details:', error);
            createProceduralFallback();
            if (loadingEl) loadingEl.style.display = 'none';
        }
    );

    // 8. Event listeners
    window.addEventListener('resize', onWindowResize);

    // 9. Start Rendering Loop
    animate();
}

function createProceduralFallback() {
    // Generate a sleek 3D procedural plant with cylinders, boxes, glowing towers
    const fallbackNode = new THREE.Group();

    // Floor Base (Sleek dark circular platform)
    const baseGeo = new THREE.CylinderGeometry(8, 8.5, 0.4, 32);
    const baseMat = new THREE.MeshPhongMaterial({ color: 0x1e293b, shininess: 80, metalness: 0.8, roughness: 0.2 });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.3;
    fallbackNode.add(baseMesh);

    // Primary Reactor Tower (Cyan Glowing Cylinders)
    const towerGeo = new THREE.CylinderGeometry(1.5, 1.8, 6, 16);
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3, metalness: 0.9 });
    const tower = new THREE.Mesh(towerGeo, towerMat);
    tower.position.set(-2, 3, -1);
    tower.castShadow = true;
    tower.receiveShadow = true;
    fallbackNode.add(tower);

    // Glowing energy ring on tower
    const ringGeo = new THREE.TorusGeometry(1.9, 0.15, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-2, 4.5, -1);
    fallbackNode.add(ring);

    // Cooling Towers (Hyperbolic cone simulations)
    const coolingGeo = new THREE.CylinderGeometry(1.2, 2.2, 5, 16);
    const coolingMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });
    const coolingTower = new THREE.Mesh(coolingGeo, coolingMat);
    coolingTower.position.set(3, 2.5, 2);
    coolingTower.castShadow = true;
    coolingTower.receiveShadow = true;
    fallbackNode.add(coolingTower);

    // Hot steam glow indicator inside cooling tower top
    const steamGeo = new THREE.SphereGeometry(1.1, 16, 16);
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true });
    const steam = new THREE.Mesh(steamGeo, steamMat);
    steam.position.set(3, 5.2, 2);
    fallbackNode.add(steam);
    
    // Storage Tanks (Metallic spheres/cylinders)
    const tankGeo = new THREE.CylinderGeometry(1.4, 1.4, 3, 16);
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.2, metalness: 0.8 });
    const tank1 = new THREE.Mesh(tankGeo, tankMat);
    tank1.position.set(2, 1.5, -3);
    tank1.castShadow = true;
    fallbackNode.add(tank1);

    const sphereTankGeo = new THREE.SphereGeometry(1.3, 16, 16);
    const sphereTankMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.1, metalness: 0.9 });
    const tank2 = new THREE.Mesh(sphereTankGeo, sphereTankMat);
    tank2.position.set(-3, 1.3, 3);
    tank2.castShadow = true;
    fallbackNode.add(tank2);

    // Complex industrial piping grid (connected lines)
    const pipeMaterial = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.1 });
    
    const pipe1Geo = new THREE.CylinderGeometry(0.15, 0.15, 6, 8);
    const pipe1 = new THREE.Mesh(pipe1Geo, pipeMaterial);
    pipe1.rotation.z = Math.PI / 2;
    pipe1.position.set(0, 0.8, -0.5);
    fallbackNode.add(pipe1);

    const pipe2Geo = new THREE.CylinderGeometry(0.12, 0.12, 5, 8);
    const pipe2 = new THREE.Mesh(pipe2Geo, pipeMaterial);
    pipe2.rotation.x = Math.PI / 2;
    pipe2.position.set(2, 0.5, 0);
    fallbackNode.add(pipe2);

    factoryGroup.add(fallbackNode);
    modelLoaded = true;
}

function onWindowResize() {
    const container = document.getElementById('three-canvas-container');
    if (!container) return;
    const width = container.clientWidth;
    const height = container.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

function animate() {
    requestAnimationFrame(animate);

    // Slowly rotate the factory model & scene
    if (modelLoaded && factoryGroup) {
        factoryGroup.rotation.y += 0.002;
    }

    // Oscillate points/lights dynamically
    const time = Date.now() * 0.001;
    scene.traverse((child) => {
        if (child.isPointLight) {
            child.intensity = 2.0 + Math.sin(time * 2.0) * 0.5;
        }
    });

    renderer.render(scene, camera);
}

document.addEventListener('DOMContentLoaded', initThree);
