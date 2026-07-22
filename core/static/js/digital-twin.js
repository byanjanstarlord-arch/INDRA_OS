// INDRA OS - Digital Twin Page Controller
let scene, camera, renderer, factoryGroup;
let cameraRadius = 22;
let cameraAngle = Math.PI / 4;
let cameraHeight = 12;
let modelLoaded = false;
let is2DMode = false;
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };

// 3D coordinates for the overlay pins on the model
const zonePins = [
    { id: 'pin-zone-a', layer: 'assets', pos: new THREE.Vector3(-3.5, 0.5, 3), title: 'Storage Area', subtitle: 'Zone A', status: 'Normal', statusClass: 'normal' },
    { id: 'pin-zone-b', layer: 'assets', pos: new THREE.Vector3(-4.0, 1.2, -2), title: 'Turbine Area', subtitle: 'Zone B', status: 'Normal', statusClass: 'normal' },
    { id: 'pin-zone-c', layer: 'critical', pos: new THREE.Vector3(4.0, 3.4, 2), title: 'Boiler House', subtitle: 'Zone C', status: 'High Risk', statusClass: 'critical' },
    { id: 'pin-zone-d', layer: 'sensors', pos: new THREE.Vector3(3.0, 4.0, -3), title: 'Cooling Towers', subtitle: 'Zone D', status: 'Normal', statusClass: 'normal' },
    { id: 'pin-zone-e', layer: 'pipelines', pos: new THREE.Vector3(3.5, 0.5, -0.5), title: 'Utility Area', subtitle: 'Zone E', status: 'Normal', statusClass: 'normal' }
];

// Initialize WebGL Scene
function initDigitalTwin() {

    const container = document.getElementById('three-canvas-container');
    const loadingEl = document.getElementById('three-loading-spinner');
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Create Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090e1a);
    scene.fog = new THREE.FogExp2(0x090e1a, 0.015);

    // 2. Create Camera
    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    updateCameraPosition();

    // 3. Create WebGL Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    container.appendChild(renderer.domElement);

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0x1e293b, 1.5);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0x60a5fa, 2.5);
    dirLight1.position.set(15, 25, 10);
    dirLight1.castShadow = true;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x818cf8, 2.0);
    dirLight2.position.set(-15, 20, -10);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight(0xef4444, 2.5, 20);
    pointLight.position.set(4, 2.8, 2); // Placed at Boiler House
    scene.add(pointLight);

    // 5. Floor Grid
    const gridHelper = new THREE.GridHelper(50, 40, 0x1e293b, 0x0f172a);
    gridHelper.position.y = -0.5;
    scene.add(gridHelper);

    // 6. Factory Group
    factoryGroup = new THREE.Group();
    scene.add(factoryGroup);

    // 7. Load GLB Model
    const loader = new THREE.GLTFLoader();
    const modelUrl = '/static/models/factory.glb';

    loader.load(
        modelUrl,
        function (gltf) {
            const model = gltf.scene;
            
            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                    if (child.material) {
                        child.material.roughness = 0.35;
                        child.material.metalness = 0.8;
                    }
                }
            });

            // Scale and center the model
            const box = new THREE.Box3().setFromObject(model);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());

            model.position.x += (model.position.x - center.x);
            model.position.y += (-center.y + (size.y / 2) - 0.5);
            model.position.z += (model.position.z - center.z);

            const maxDim = Math.max(size.x, size.y, size.z);
            const scaleFactor = 16 / maxDim;
            model.scale.set(scaleFactor, scaleFactor, scaleFactor);

            factoryGroup.add(model);
            modelLoaded = true;
            if (loadingEl) loadingEl.style.display = 'none';
        },
        undefined,
        function (error) {
            console.warn('Failed to load 3D GLB model in Digital Twin. Running procedural generator.', error);
            createProceduralFactory();
            if (loadingEl) loadingEl.style.display = 'none';
        }
    );

    // 8. Orbit rotation controls (Drag on canvas to rotate)
    isDragging = false;
    previousMousePosition = { x: 0, y: 0 };
    
    renderer.domElement.addEventListener('mousedown', () => { isDragging = true; });
    renderer.domElement.addEventListener('mousemove', (e) => {
        const deltaMove = {
            x: e.offsetX - previousMousePosition.x,
            y: e.offsetY - previousMousePosition.y
        };

        if (isDragging && !is2DMode) {
            cameraAngle -= deltaMove.x * 0.005;
            cameraHeight += deltaMove.y * 0.05;
            cameraHeight = Math.max(2, Math.min(cameraHeight, 25));
            updateCameraPosition();
        }

        previousMousePosition = { x: e.offsetX, y: e.offsetY };
    });
    window.addEventListener('mouseup', () => { isDragging = false; });

    // Handle mouse wheel zoom
    renderer.domElement.addEventListener('wheel', (e) => {
        e.preventDefault();
        zoomCamera(e.deltaY > 0 ? 1.05 : 0.95);
    });

    window.addEventListener('resize', onWindowResize);
    
    // Start loop
    animate();
}

function updateCameraPosition() {
    if (is2DMode) {
        camera.position.set(0, 26, 0.01);
        camera.lookAt(0, 0, 0);
    } else {
        camera.position.x = cameraRadius * Math.sin(cameraAngle);
        camera.position.z = cameraRadius * Math.cos(cameraAngle);
        camera.position.y = cameraHeight;
        camera.lookAt(0, 1.5, 0);
    }
}

// Procedural 3D model fallback
function createProceduralFactory() {
    const group = new THREE.Group();

    // Base plate
    const baseGeo = new THREE.CylinderGeometry(8, 8.5, 0.4, 32);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.3;
    group.add(base);

    // Towers & Reactors
    const reactorGeo = new THREE.CylinderGeometry(1.5, 1.8, 6, 16);
    const reactorMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.9 });
    const reactor = new THREE.Mesh(reactorGeo, reactorMat);
    reactor.position.set(4, 3, 2); // Boiler House position
    group.add(reactor);

    const coolingTowerGeo = new THREE.CylinderGeometry(1.2, 2.2, 5, 16);
    const coolingTowerMat = new THREE.MeshStandardMaterial({ color: 0x475569 });
    const coolingTower = new THREE.Mesh(coolingTowerGeo, coolingTowerMat);
    coolingTower.position.set(3, 2.5, -3);
    group.add(coolingTower);

    factoryGroup.add(group);
    modelLoaded = true;
}

// 3D Vector to 2D Screen projection
function updateOverlayPositions() {
    const container = document.getElementById('three-canvas-container');
    if (!container || !camera) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    zonePins.forEach(pin => {
        const div = document.getElementById(pin.id);
        if (!div) return;

        // Clone and project coordinates
        const pos = pin.pos.clone();
        pos.project(camera);

        // Check if behind camera
        if (pos.z > 1) {
            div.style.display = 'none';
            return;
        }

        // Check checkbox layer switches
        const switchChecked = isLayerEnabled(pin.layer);
        if (!switchChecked) {
            div.style.display = 'none';
            return;
        }

        // Calculate screen coordinates
        const x = (pos.x * 0.5 + 0.5) * width;
        const y = (-(pos.y * 0.5) + 0.5) * height;

        div.style.display = 'flex';
        div.style.left = `${x}px`;
        div.style.top = `${y}px`;
    });
}

function isLayerEnabled(layer) {
    if (layer === 'critical') return document.getElementById('chk-heatmap').checked;
    const chk = document.getElementById('chk-' + layer);
    return chk ? chk.checked : true;
}

function onWindowResize() {
    const container = document.getElementById('three-canvas-container');
    if (!container) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// Control pad functions
function rotateCamera(delta) {
    if (is2DMode) return;
    cameraAngle += delta;
    updateCameraPosition();
}

function zoomCamera(factor) {
    cameraRadius *= factor;
    cameraRadius = Math.max(8, Math.min(cameraRadius, 40));
    updateCameraPosition();
}

function moveCameraHeight(delta) {
    if (is2DMode) return;
    cameraHeight += delta;
    cameraHeight = Math.max(2, Math.min(cameraHeight, 25));
    updateCameraPosition();
}

function resetCameraView() {
    cameraAngle = Math.PI / 4;
    cameraRadius = 22;
    cameraHeight = 12;
    updateCameraPosition();
}

function toggle2D3D(mode) {
    is2DMode = (mode === '2d');
    
    // Toggle active state on buttons
    document.getElementById('btn-view-2d').className = is2DMode ? 'btn btn-primary' : 'btn btn-secondary';
    document.getElementById('btn-view-3d').className = is2DMode ? 'btn btn-secondary' : 'btn btn-primary';
    
    updateCameraPosition();
}

// Animation Render Loop
function animate() {
    requestAnimationFrame(animate);

    // Slowly rotate model if loaded
    if (modelLoaded && factoryGroup && !is2DMode && !isDragging) {
        factoryGroup.rotation.y += 0.0008;
    }

    // Oscillate warning alarms
    const time = Date.now() * 0.001;
    scene.traverse((child) => {
        if (child.isPointLight) {
            child.intensity = 2.0 + Math.sin(time * 3.0) * 0.5;
        }
    });

    renderer.render(scene, camera);
    updateOverlayPositions();
}

// --- Live Telemetry Data ticking ---
let charts = {};
const chartDataHistory = {
    temp: [60, 62, 65, 63, 67, 66, 68],
    press: [8.2, 8.4, 8.3, 8.5, 8.4, 8.6, 8.6],
    gas: [980, 1050, 1100, 1080, 1150, 1120, 1200],
    vib: [2.1, 2.2, 2.1, 2.3, 2.2, 2.3, 2.3]
};

function initSensorCharts() {
    const config = (label, data, color) => ({
        type: 'line',
        data: {
            labels: ['', '', '', '', '', '', ''],
            datasets: [{
                data: data,
                borderColor: color,
                borderWidth: 1.5,
                fill: false,
                pointRadius: 0,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { display: false },
                y: { display: false }
            }
        }
    });

    charts.temp = new Chart(document.getElementById('chart-feed-temp').getContext('2d'), config('Temp', chartDataHistory.temp, '#f97316'));
    charts.press = new Chart(document.getElementById('chart-feed-press').getContext('2d'), config('Press', chartDataHistory.press, '#2563eb'));
    charts.gas = new Chart(document.getElementById('chart-feed-gas').getContext('2d'), config('Gas', chartDataHistory.gas, '#ef4444'));
    charts.vib = new Chart(document.getElementById('chart-feed-vib').getContext('2d'), config('Vib', chartDataHistory.vib, '#8b5cf6'));

    // Start ticking data every 1.5s
    setInterval(tickSensorData, 1500);
}

function tickSensorData() {
    // Generate slight random fluctuations
    const deltaTemp = (Math.random() - 0.4) * 0.8;
    const deltaPress = (Math.random() - 0.5) * 0.15;
    const deltaGas = (Math.random() - 0.3) * 20;
    const deltaVib = (Math.random() - 0.5) * 0.08;

    // Update arrays
    updateArray(chartDataHistory.temp, deltaTemp, 50, 85);
    updateArray(chartDataHistory.press, deltaPress, 6, 12);
    updateArray(chartDataHistory.gas, deltaGas, 800, 1500);
    updateArray(chartDataHistory.vib, deltaVib, 1.5, 3.5);

    // Update chart objects
    Object.keys(charts).forEach(key => {
        charts[key].data.datasets[0].data = chartDataHistory[key];
        charts[key].update('none');
    });

    // Update inspector labels
    document.getElementById('val-inspector-temp').textContent = chartDataHistory.temp[6].toFixed(1) + ' °C';
    document.getElementById('val-inspector-press').textContent = chartDataHistory.press[6].toFixed(2) + ' Bar';
    document.getElementById('val-inspector-gas').textContent = Math.round(chartDataHistory.gas[6]) + ' PPM';
    document.getElementById('val-inspector-vib').textContent = chartDataHistory.vib[6].toFixed(2) + ' mm/s';

    // Update bottom grid display values
    document.getElementById('val-feed-temp').textContent = chartDataHistory.temp[6].toFixed(0) + ' °C';
    document.getElementById('val-feed-press').textContent = chartDataHistory.press[6].toFixed(1) + ' Bar';
    document.getElementById('val-feed-gas').textContent = Math.round(chartDataHistory.gas[6]) + ' PPM';
    document.getElementById('val-feed-vib').textContent = chartDataHistory.vib[6].toFixed(1) + ' mm/s';
}

function updateArray(arr, delta, min, max) {
    let nextVal = arr[arr.length - 1] + delta;
    nextVal = Math.max(min, Math.min(nextVal, max));
    arr.push(nextVal);
    arr.shift();
}

// --- Timeline Playback controls ---
let timelineInterval = null;
let currentSliderVal = 20; // represents 10:20 AM

function initTimeline() {
    const slider = document.getElementById('timeline-slider-el');
    const playBtn = document.getElementById('timeline-play-btn');
    const timeLabel = document.getElementById('timeline-active-time');
    
    if (!slider) return;

    slider.addEventListener('input', (e) => {
        currentSliderVal = parseInt(e.target.value);
        updateTimelineLabel();
    });

    playBtn.addEventListener('click', () => {
        if (timelineInterval) {
            // Pause
            clearInterval(timelineInterval);
            timelineInterval = null;
            playBtn.innerHTML = '<i data-lucide="play" style="width:16px;height:16px;"></i>';
        } else {
            // Play
            timelineInterval = setInterval(() => {
                currentSliderVal = (currentSliderVal + 1) % 41; // Loop 10:00 to 10:40
                slider.value = currentSliderVal;
                updateTimelineLabel();
            }, 1000);
            playBtn.innerHTML = '<i data-lucide="pause" style="width:16px;height:16px;"></i>';
        }
        lucide.createIcons();
    });
}

function updateTimelineLabel() {
    const timeLabel = document.getElementById('timeline-active-time');
    const minute = currentSliderVal;
    const timeStr = `10:${minute.toString().padStart(2, '0')} AM`;
    timeLabel.textContent = timeStr;
    
    // Also update Inspector date-time display
    const inspectorTime = document.getElementById('inspector-clock');
    if (inspectorTime) inspectorTime.textContent = timeStr;
}

// --- Inspector Tab Switching ---
function showInspectorTab(tabId) {
    const tabs = document.querySelectorAll('.inspector-tab-content');
    tabs.forEach(tab => {
        tab.style.display = 'none';
    });

    const activeTab = document.getElementById('inspector-tab-' + tabId);
    if (activeTab) {
        activeTab.style.display = 'block';
    }

    const buttons = document.querySelectorAll('.inspector-tab-btn');
    buttons.forEach(btn => {
        if (btn.getAttribute('onclick').includes(tabId)) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// Initialise everything
document.addEventListener('DOMContentLoaded', () => {
    initDigitalTwin();
    initSensorCharts();
    initTimeline();
});
