/**
 * INDRA OS - Live Monitoring Orchestration Script
 */

document.addEventListener("DOMContentLoaded", function () {
    // ----------------------------------------------------
    // 1. Data Definitions
    // ----------------------------------------------------
    const sensorsData = [
        { id: "T-CH-C-001", location: "Boiler House - Zone C", type: "Temperature", val: 68.6, unit: "°C", pressure: 8.6, gas: 1200, vibe: 2.3, status: "Critical", time: "10:24:15 AM", x: 42, y: 55 },
        { id: "P-TA-3-045", location: "Turbine Area - Unit 3", type: "Pressure", val: 8.6, unit: "Bar", temp: 61.2, pressure: 8.6, gas: 320, vibe: 1.8, status: "Warning", x: 58, y: 38 },
        { id: "G-UT-B-012", location: "Utility Area - Zone B", type: "Gas", val: 450, unit: "PPM", temp: 45.8, pressure: 6.8, gas: 450, vibe: 1.2, status: "Normal", x: 28, y: 35 },
        { id: "V-P101A-01", location: "Pump P-101A", type: "Vibration", val: 4.1, unit: "mm/s", temp: 52.1, pressure: 5.6, gas: 210, vibe: 4.1, status: "Warning", x: 38, y: 72 },
        { id: "T-ST-A-002", location: "Storage Tank - Area A", type: "Temperature", val: 38.7, unit: "°C", pressure: 1.2, gas: 180, vibe: 0.9, status: "Normal", x: 72, y: 48 },
        { id: "P-CH-C-002", location: "Compressor - Unit 2", type: "Pressure", val: 9.1, unit: "Bar", temp: 55.4, pressure: 9.1, gas: 410, vibe: 2.1, status: "High Alert", statusDisplay: "Warning", x: 48, y: 45 },
        { id: "T-TA-1-009", location: "Turbine Hall - Zone D", type: "Temperature", val: 41.5, unit: "°C", pressure: 4.5, gas: 110, vibe: 0.8, status: "Normal", x: 65, y: 62 },
        { id: "G-BH-C-009", location: "Boiler House - Zone C", type: "Gas", val: 1200, unit: "PPM", temp: 68.6, pressure: 8.6, gas: 1200, vibe: 2.3, status: "Critical", x: 40, y: 52 }
    ];

    const cameraFeeds = [
        { id: 1, title: "Boiler House - Zone C", videoSrc: "/static/videos/factory1.mp4" },
        { id: 2, title: "Turbine Area - Unit 3", videoSrc: "/static/videos/factory1.mp4" }, // reuse/loop
        { id: 3, title: "Utility Area - Zone B", videoSrc: "/static/videos/factory1.mp4" }
    ];

    // State Variables
    let activeCameraIdx = 0;
    let currentMapMode = "2d"; // "2d", "3d", "heatmap", "pid"
    let mapZoomLevel = 1.0;
    let mapOffsetX = 0;
    let mapOffsetY = 0;
    let isDraggingMap = false;
    let dragStartX = 0;
    let dragStartY = 0;

    let searchFilter = "";
    let statusFilter = "All";
    let zoneFilter = "All Zones";
    let assetFilter = "All Assets";
    let sensorTypeFilter = "All Sensor Types";

    // Chart.js Instances
    let charts = {};

    // ----------------------------------------------------
    // 2. DOM Elements & Initializers
    // ----------------------------------------------------
    const mapViewport = document.getElementById("map-viewport");
    const mapBg = document.getElementById("map-bg");
    const mapPinsContainer = document.getElementById("map-pins-container");
    const heatmapGlow = document.getElementById("heatmap-glow");
    const cctvVideo = document.getElementById("cctv-video");
    const cctvLabel = document.getElementById("cctv-label");
    const sensorTableBody = document.getElementById("sensor-table-body");
    const tableEntriesText = document.getElementById("table-entries-text");

    // Initialize map state
    function initMap() {
        if (!mapViewport) return;

        // Render standard 2D Pins
        renderPins();

        // Dragging Event Listeners
        mapViewport.addEventListener("mousedown", (e) => {
            if (e.target.classList.contains("map-zoom-btn") || e.target.closest(".map-control-overlay")) return;
            isDraggingMap = true;
            dragStartX = e.clientX - mapOffsetX;
            dragStartY = e.clientY - mapOffsetY;
            mapViewport.style.cursor = "grabbing";
        });

        window.addEventListener("mousemove", (e) => {
            if (!isDraggingMap) return;
            mapOffsetX = e.clientX - dragStartX;
            mapOffsetY = e.clientY - dragStartY;
            applyMapTransforms();
        });

        window.addEventListener("mouseup", () => {
            isDraggingMap = false;
            if (mapViewport) mapViewport.style.cursor = "grab";
        });
    }

    function applyMapTransforms() {
        if (!mapBg || !mapPinsContainer) return;
        const transformStr = `translate(${mapOffsetX}px, ${mapOffsetY}px) scale(${mapZoomLevel})`;
        mapBg.style.transform = transformStr;
        mapPinsContainer.style.transform = transformStr;
    }

    // Zoom Functions
    window.zoomMap = function (factor) {
        mapZoomLevel = Math.max(0.5, Math.min(3.0, mapZoomLevel * factor));
        applyMapTransforms();
    };

    window.resetMap = function () {
        mapZoomLevel = 1.0;
        mapOffsetX = 0;
        mapOffsetY = 0;
        applyMapTransforms();
    };

    // Render Pins on Map
    function renderPins() {
        if (!mapPinsContainer) return;
        mapPinsContainer.innerHTML = "";

        sensorsData.forEach(sensor => {
            // Apply filtering logic to map pins as well
            if (statusFilter !== "All" && sensor.status !== statusFilter) return;
            if (zoneFilter !== "All Zones" && !sensor.location.includes(zoneFilter.replace("Zone ", ""))) return;
            if (sensorTypeFilter !== "All Sensor Types" && sensor.type !== sensorTypeFilter) return;

            const pin = document.createElement("div");
            pin.className = `map-status-pin ${sensor.status.toLowerCase()}`;
            pin.style.left = `${sensor.x}%`;
            pin.style.top = `${sensor.y}%`;

            // Tooltip events
            pin.addEventListener("mouseenter", (e) => {
                showTooltip(e, sensor);
            });
            pin.addEventListener("mouseleave", () => {
                hideTooltip();
            });
            pin.addEventListener("click", () => {
                highlightSensorRow(sensor.id);
            });

            mapPinsContainer.appendChild(pin);
        });
    }

    // Floating Tooltip Info
    const tooltipEl = document.createElement("div");
    tooltipEl.style.position = "absolute";
    tooltipEl.style.background = "rgba(15, 23, 42, 0.95)";
    tooltipEl.style.border = "1px solid rgba(255,255,255,0.15)";
    tooltipEl.style.borderRadius = "8px";
    tooltipEl.style.padding = "10px 14px";
    tooltipEl.style.color = "#ffffff";
    tooltipEl.style.fontSize = "11px";
    tooltipEl.style.boxShadow = "0 4px 12px rgba(0,0,0,0.3)";
    tooltipEl.style.pointerEvents = "none";
    tooltipEl.style.zIndex = "1000";
    tooltipEl.style.display = "none";
    tooltipEl.style.minWidth = "160px";
    document.body.appendChild(tooltipEl);

    function showTooltip(e, sensor) {
        tooltipEl.innerHTML = `
            <div style="font-weight:700; color: var(--primary); margin-bottom: 4px;">${sensor.location}</div>
            <div style="font-size: 10px; color: rgba(255,255,255,0.6); margin-bottom: 6px;">ID: ${sensor.id}</div>
            <div style="display:flex; justify-content:space-between; gap:10px; margin-bottom: 4px;">
                <span>Type: <b>${sensor.type}</b></span>
                <span>Val: <b>${sensor.val} ${sensor.unit}</b></span>
            </div>
            <div style="display:flex; justify-content:space-between; gap:10px;">
                <span>Press: <b>${sensor.pressure} Bar</b></span>
                <span>Status: <b style="color:${sensor.status === 'Critical' ? 'var(--danger)' : sensor.status === 'Warning' ? 'var(--warning)' : 'var(--success)'}">${sensor.status}</b></span>
            </div>
        `;
        tooltipEl.style.display = "block";
        positionTooltip(e);
    }

    function positionTooltip(e) {
        tooltipEl.style.left = `${e.pageX + 15}px`;
        tooltipEl.style.top = `${e.pageY + 15}px`;
    }

    function hideTooltip() {
        tooltipEl.style.display = "none";
    }

    // Row highlights on pin click
    function highlightSensorRow(sensorId) {
        const rows = document.querySelectorAll(".table-data-row");
        rows.forEach(row => {
            row.classList.remove("highlighted-row");
            row.style.background = "";
            if (row.getAttribute("data-sensor-id") === sensorId) {
                row.scrollIntoView({ behavior: "smooth", block: "center" });
                row.style.background = "rgba(37, 99, 235, 0.15)";
                setTimeout(() => {
                    row.style.background = "";
                }, 3000);
            }
        });
    }

    // ----------------------------------------------------
    // 3. View Switcher Logic (3D, 2D, Heatmap, P&ID)
    // ----------------------------------------------------
    let threeRenderer, threeScene, threeCamera, threeAnimationId;

    window.setMapMode = function (mode, btn) {
        currentMapMode = mode;
        
        // Update button active state
        document.querySelectorAll(".map-btn-toggle").forEach(b => b.classList.remove("active"));
        if (btn) btn.classList.add("active");

        // Clear Three.js if moving away
        if (threeAnimationId) {
            cancelAnimationFrame(threeAnimationId);
            threeAnimationId = null;
        }
        const threeCanvas = document.getElementById("three-map-canvas");
        if (threeCanvas) threeCanvas.remove();

        // Mode behaviors
        if (mode === "2d") {
            mapBg.style.display = "block";
            mapPinsContainer.style.display = "block";
            heatmapGlow.style.display = "none";
            document.getElementById("pid-overlay")?.remove();
        } else if (mode === "heatmap") {
            mapBg.style.display = "block";
            mapPinsContainer.style.display = "block";
            heatmapGlow.style.display = "block";
            document.getElementById("pid-overlay")?.remove();

            // Align Heatmap glow near Boiler C
            heatmapGlow.style.left = "42%";
            heatmapGlow.style.top = "53%";
        } else if (mode === "pid") {
            mapBg.style.display = "none";
            mapPinsContainer.style.display = "none";
            heatmapGlow.style.display = "none";
            
            // Inject a mock P&ID SVG schema
            const pidContainer = document.createElement("div");
            pidContainer.id = "pid-overlay";
            pidContainer.style.position = "absolute";
            pidContainer.style.top = "0";
            pidContainer.style.left = "0";
            pidContainer.style.width = "100%";
            pidContainer.style.height = "100%";
            pidContainer.style.display = "flex";
            pidContainer.style.alignItems = "center";
            pidContainer.style.justifyContent = "center";
            pidContainer.style.padding = "20px";
            pidContainer.innerHTML = `
                <svg viewBox="0 0 800 400" style="width: 100%; height: 100%; opacity: 0.95;">
                    <!-- Vessels -->
                    <rect x="50" y="150" width="100" height="150" rx="10" fill="none" stroke="#60a5fa" stroke-width="3"/>
                    <text x="100" y="230" fill="#60a5fa" font-size="12" font-weight="700" text-anchor="middle">BOILER V-101</text>
                    
                    <rect x="350" y="180" width="80" height="120" rx="10" fill="none" stroke="#60a5fa" stroke-width="3"/>
                    <text x="390" y="245" fill="#60a5fa" font-size="12" font-weight="700" text-anchor="middle">SEPAR T-202</text>

                    <circle cx="650" cy="240" r="45" fill="none" stroke="#60a5fa" stroke-width="3"/>
                    <text x="650" y="245" fill="#60a5fa" font-size="12" font-weight="700" text-anchor="middle">COMP C-002</text>

                    <!-- Piping Lines -->
                    <path d="M 150 200 L 350 200" fill="none" stroke="#34d399" stroke-width="4" stroke-dasharray="10 5" id="flow-line-1"/>
                    <path d="M 430 240 L 605 240" fill="none" stroke="#fb7185" stroke-width="4" stroke-dasharray="10 5" id="flow-line-2"/>
                    <path d="M 390 180 L 390 100 L 650 100 L 650 195" fill="none" stroke="#fbbf24" stroke-width="3" stroke-dasharray="8 4" id="flow-line-3"/>

                    <!-- Valves & Transmitters -->
                    <polygon points="240,190 240,210 260,190 260,210" fill="#fbbf24" stroke="#fbbf24" stroke-width="2"/>
                    <circle cx="250" cy="170" r="12" fill="#1e293b" stroke="#fbbf24" stroke-width="2"/>
                    <text x="250" y="174" fill="#fbbf24" font-size="9" font-weight="700" text-anchor="middle">FCV</text>

                    <polygon points="500,230 500,250 520,230 520,250" fill="#fbbf24" stroke="#fbbf24" stroke-width="2"/>
                    <circle cx="510" cy="210" r="12" fill="#1e293b" stroke="#fbbf24" stroke-width="2"/>
                    <text x="510" y="214" fill="#fbbf24" font-size="9" font-weight="700" text-anchor="middle">PCV</text>

                    <!-- Indicators -->
                    <circle cx="200" cy="200" r="16" fill="#0f172a" stroke="#ef4444" stroke-width="2"/>
                    <text x="200" y="203" fill="#ef4444" font-size="9" font-weight="800" text-anchor="middle">PIT-01</text>

                    <circle cx="570" cy="240" r="16" fill="#0f172a" stroke="#22c55e" stroke-width="2"/>
                    <text x="570" y="243" fill="#22c55e" font-size="9" font-weight="800" text-anchor="middle">TIT-02</text>
                </svg>
                <style>
                    #flow-line-1, #flow-line-2, #flow-line-3 {
                        animation: dash 10s linear infinite;
                    }
                    @keyframes dash {
                        to {
                            stroke-dashoffset: -100;
                        }
                    }
                </style>
            `;
            mapViewport.appendChild(pidContainer);
        } else if (mode === "3d") {
            mapBg.style.display = "none";
            mapPinsContainer.style.display = "none";
            heatmapGlow.style.display = "none";
            document.getElementById("pid-overlay")?.remove();

            // Run Three.js rendering inside mapViewport
            initThreeD();
        }
    };

    function initThreeD() {
        if (!THREE) return;
        const width = mapViewport.clientWidth;
        const height = mapViewport.clientHeight;

        const canvas = document.createElement("canvas");
        canvas.id = "three-map-canvas";
        canvas.style.position = "absolute";
        canvas.style.top = "0";
        canvas.style.left = "0";
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        mapViewport.appendChild(canvas);

        threeScene = new THREE.Scene();
        threeScene.background = new THREE.Color(0x090e1a);
        threeScene.fog = new THREE.FogExp2(0x090e1a, 0.04);

        threeCamera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
        threeCamera.position.set(10, 8, 12);
        threeCamera.lookAt(0, 0, 0);

        threeRenderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        threeRenderer.setSize(width, height);
        threeRenderer.setPixelRatio(window.devicePixelRatio);
        threeRenderer.shadowMap.enabled = true;

        // Lighting
        const ambient = new THREE.AmbientLight(0xffffff, 0.6);
        threeScene.add(ambient);

        const dirLight = new THREE.DirectionalLight(0x60a5fa, 1.2);
        dirLight.position.set(15, 20, 10);
        threeScene.add(dirLight);

        // Ground Grid
        const grid = new THREE.GridHelper(30, 30, 0x1e293b, 0x111827);
        grid.position.y = -0.5;
        threeScene.add(grid);

        // Create group for rotation
        const factoryGroup = new THREE.Group();
        threeScene.add(factoryGroup);

        // Load factory GLTF if possible, otherwise render high-tech procedural shapes
        if (window.GLTFLoader) {
            const loader = new THREE.GLTFLoader();
            loader.load('/static/models/factory.glb', function (gltf) {
                const model = gltf.scene;
                model.position.set(0, 0, 0);
                model.scale.set(0.6, 0.6, 0.6);
                
                // Add cyber glowing materials
                model.traverse(node => {
                    if (node.isMesh) {
                        node.material.metalness = 0.85;
                        node.material.roughness = 0.15;
                        node.castShadow = true;
                        node.receiveShadow = true;
                    }
                });
                factoryGroup.add(model);
            }, undefined, function (error) {
                console.warn("Could not load factory GLB in Live Monitoring, using procedural cubes:", error);
                buildProceduralFactory(factoryGroup);
            });
        } else {
            buildProceduralFactory(factoryGroup);
        }

        // Camera auto-rotation animation loop
        let angle = 0;
        function animate() {
            threeAnimationId = requestAnimationFrame(animate);
            angle += 0.005;
            threeCamera.position.x = 14 * Math.cos(angle);
            threeCamera.position.z = 14 * Math.sin(angle);
            threeCamera.lookAt(0, 1, 0);
            
            // Slow group wobble
            factoryGroup.rotation.y = Math.sin(angle * 0.2) * 0.1;

            threeRenderer.render(threeScene, threeCamera);
        }
        animate();
    }

    function buildProceduralFactory(group) {
        // Build futuristic cyber towers
        const geometries = [
            new THREE.CylinderGeometry(0.8, 1, 4, 16),
            new THREE.BoxGeometry(2, 3, 2),
            new THREE.BoxGeometry(1.5, 4, 1.5),
            new THREE.SphereGeometry(1, 16, 16)
        ];
        
        const materials = [
            new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.9, roughness: 0.1 }),
            new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.8, roughness: 0.2 }),
            new THREE.MeshStandardMaterial({ color: 0x60a5fa, metalness: 0.9, roughness: 0.05 }),
            new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.3 })
        ];

        // Layout cyber blocks
        const layout = [
            { geo: 0, mat: 0, pos: [-3, 1.5, -2] },
            { geo: 1, mat: 1, pos: [0, 1, 0] },
            { geo: 2, mat: 2, pos: [3, 1.5, 2] },
            { geo: 3, mat: 3, pos: [-2, 0.5, 2] }
        ];

        layout.forEach(item => {
            const mesh = new THREE.Mesh(geometries[item.geo], materials[item.mat]);
            mesh.position.set(item.pos[0], item.pos[1], item.pos[2]);
            group.add(mesh);
        });
    }

    // ----------------------------------------------------
    // 4. Real-time Trends Chart.js Initialization
    // ----------------------------------------------------
    function initTrendsCharts() {
        const trendConfigs = [
            { id: "chart-temp", label: "Temperature", color: "#f97316", min: 30, max: 100 },
            { id: "chart-pressure", label: "Pressure", color: "#3b82f6", min: 1, max: 15 },
            { id: "chart-gas", label: "Gas (CH4)", color: "#ef4444", min: 100, max: 1500 },
            { id: "chart-vibe", label: "Vibration", color: "#8b5cf6", min: 0.5, max: 5.0 }
        ];

        trendConfigs.forEach(conf => {
            const canvas = document.getElementById(conf.id);
            if (!canvas) return;

            const ctx = canvas.getContext("2d");
            
            // Build gradient background
            const gradient = ctx.createLinearGradient(0, 0, 0, 40);
            gradient.addColorStop(0, conf.color + "22");
            gradient.addColorStop(1, conf.color + "00");

            // Seed mock labels/data for the last 30 minutes
            const labels = [];
            const data = [];
            let baseVal = (conf.min + conf.max) / 2;

            for (let i = 20; i >= 0; i--) {
                const date = new Date(Date.now() - i * 60 * 1000);
                labels.push(date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
                baseVal = baseVal + (Math.random() - 0.5) * (conf.max - conf.min) * 0.1;
                baseVal = Math.max(conf.min, Math.min(conf.max, baseVal));
                data.push(baseVal.toFixed(1));
            }

            charts[conf.id] = new Chart(ctx, {
                type: "line",
                data: {
                    labels: labels,
                    datasets: [{
                        label: conf.label,
                        data: data,
                        borderColor: conf.color,
                        borderWidth: 2,
                        backgroundColor: gradient,
                        fill: true,
                        tension: 0.3,
                        pointRadius: 0,
                        pointHoverRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: { enabled: true }
                    },
                    scales: {
                        x: { display: false },
                        y: {
                            display: false,
                            min: conf.min - (conf.max - conf.min) * 0.1,
                            max: conf.max + (conf.max - conf.min) * 0.1
                        }
                    }
                }
            });
        });

        // Start real-time ticked updates (updates line trends & KPI counters)
        setInterval(updateRealtimeTrends, 1500);
    }

    function updateRealtimeTrends() {
        // Ticking loop: add fresh value, drop oldest
        const activeAlertsCard = document.getElementById("kpi-alerts-val");
        
        Object.keys(charts).forEach(id => {
            const chart = charts[id];
            if (!chart) return;

            const dataset = chart.data.datasets[0];
            let currentVal = parseFloat(dataset.data[dataset.data.length - 1]);
            const delta = (Math.random() - 0.48) * 4; // slight upward drift for alerts demo
            let newVal = currentVal + delta;

            // clamp values
            if (id === "chart-temp") {
                newVal = Math.max(30, Math.min(100, newVal));
                document.getElementById("kpi-temp-val").innerText = newVal.toFixed(1) + " °C";
                document.getElementById("trend-temp-title-val").innerText = newVal.toFixed(1) + " °C";
            } else if (id === "chart-pressure") {
                newVal = Math.max(1, Math.min(15, newVal));
                document.getElementById("kpi-pressure-val").innerText = newVal.toFixed(1) + " Bar";
                document.getElementById("trend-pressure-title-val").innerText = newVal.toFixed(1) + " Bar";
            } else if (id === "chart-gas") {
                newVal = Math.max(100, Math.min(1500, newVal));
                document.getElementById("kpi-gas-val").innerText = Math.round(newVal) + " PPM";
                document.getElementById("trend-gas-title-val").innerText = Math.round(newVal) + " PPM";
                
                // If methane goes above 1000 PPM, show critical badge
                if (newVal > 1100 && activeAlertsCard) {
                    activeAlertsCard.innerText = "07";
                }
            } else if (id === "chart-vibe") {
                newVal = Math.max(0.5, Math.min(5.0, newVal));
                document.getElementById("kpi-vibe-val").innerText = newVal.toFixed(1) + " mm/s";
                document.getElementById("trend-vibe-title-val").innerText = newVal.toFixed(1) + " mm/s";
            }

            dataset.data.push(newVal.toFixed(1));
            dataset.data.shift();

            // add new timestamp
            const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            chart.data.labels.push(nowStr);
            chart.data.labels.shift();

            chart.update("none"); // update without layout recalculation animations
        });

        // Update clock in camera overlay
        const clockEl = document.getElementById("cctv-clock-overlay");
        if (clockEl) {
            clockEl.innerText = new Date().toLocaleTimeString();
        }
    }

    // ----------------------------------------------------
    // 5. CCTV Camera Carousel Logic
    // ----------------------------------------------------
    window.changeCamera = function (direction) {
        activeCameraIdx = (activeCameraIdx + direction + cameraFeeds.length) % cameraFeeds.length;
        const feed = cameraFeeds[activeCameraIdx];
        
        if (cctvVideo) {
            cctvVideo.src = feed.videoSrc;
            cctvVideo.play().catch(e => console.log("Video auto play halted until user interaction:", e));
        }
        if (cctvLabel) {
            cctvLabel.innerText = feed.title;
        }

        // Active indicator dots styling
        document.querySelectorAll(".cctv-dot").forEach((dot, idx) => {
            if (idx === activeCameraIdx) {
                dot.style.background = "var(--primary)";
            } else {
                dot.style.background = "var(--border)";
            }
        });
    };

    // CCTV Modal on click
    if (cctvVideo) {
        cctvVideo.addEventListener("click", () => {
            openCCTVModal();
        });
    }

    function openCCTVModal() {
        const feed = cameraFeeds[activeCameraIdx];
        const modal = document.createElement("div");
        modal.style.position = "fixed";
        modal.style.top = "0";
        modal.style.left = "0";
        modal.style.width = "100%";
        modal.style.height = "100%";
        modal.style.background = "rgba(15, 23, 42, 0.9)";
        modal.style.display = "flex";
        modal.style.alignItems = "center";
        modal.style.justifyContent = "center";
        modal.style.zIndex = "9999";
        modal.innerHTML = `
            <div class="card" style="width: 700px; max-width: 90%; background: #ffffff; padding: 24px; position: relative;">
                <button style="position: absolute; top: 16px; right: 16px; background: none; border: none; font-size: 18px; cursor: pointer; color: var(--text-secondary);" onclick="this.closest('.cctv-modal-overlay').remove()">×</button>
                <h3 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 700; color: var(--text-primary);">${feed.title} - High Fidelity Stream</h3>
                <video src="${feed.videoSrc}" autoplay loop muted style="width: 100%; border-radius: 8px; margin-bottom: 16px; background: #000;"></video>
                <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--text-secondary);">
                    <span>Resolution: <b>1080p @ 30 FPS</b></span>
                    <span>Bitrate: <b>4.8 Mbps</b></span>
                    <span>Status: <b style="color:var(--success);">Connected</b></span>
                </div>
            </div>
        `;
        modal.className = "cctv-modal-overlay";
        modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.remove();
        });
        document.body.appendChild(modal);
    }

    // ----------------------------------------------------
    // 6. Data Table and Filters Orchestration
    // ----------------------------------------------------
    function filterAndRenderTable() {
        if (!sensorTableBody) return;
        sensorTableBody.innerHTML = "";

        // Filter the rows matching queries
        const filtered = sensorsData.filter(row => {
            const matchesSearch = row.id.toLowerCase().includes(searchFilter.toLowerCase()) || 
                                  row.location.toLowerCase().includes(searchFilter.toLowerCase()) ||
                                  row.type.toLowerCase().includes(searchFilter.toLowerCase());
            
            const matchesStatus = statusFilter === "All" || row.status === statusFilter || (row.statusDisplay && row.statusDisplay === statusFilter);
            
            const matchesZone = zoneFilter === "All Zones" || row.location.includes(zoneFilter.replace("Zone ", ""));
            
            const matchesType = sensorTypeFilter === "All Sensor Types" || row.type === sensorTypeFilter;

            return matchesSearch && matchesStatus && matchesZone && matchesType;
        });

        if (filtered.length === 0) {
            sensorTableBody.innerHTML = `
                <tr>
                    <td colspan="10" style="padding: 40px; text-align: center; color: var(--text-secondary);">
                        <i data-lucide="info" style="width: 24px; height: 24px; margin-bottom: 8px; opacity: 0.5;"></i>
                        <p style="margin: 0; font-size: 13px;">No sensors match the active filter configurations.</p>
                    </td>
                </tr>
            `;
            if (tableEntriesText) tableEntriesText.innerText = "Showing 0 to 0 of 0 entries";
            return;
        }

        filtered.forEach(row => {
            const tr = document.createElement("tr");
            tr.className = "table-data-row";
            tr.setAttribute("data-sensor-id", row.id);

            // Determine status badge color
            let statusBadgeClass = "badge-success";
            if (row.status === "Warning" || row.status === "High Alert") statusBadgeClass = "badge-warning";
            if (row.status === "Critical") statusBadgeClass = "badge-error";

            // Sparkline canvas cell (simplified using mini canvas or inline elements)
            const canvasId = `spark-${row.id}`;

            tr.innerHTML = `
                <td style="font-weight: 700; color: var(--text-primary); font-size:12px;">${row.id}</td>
                <td style="font-size:12px;">${row.location}</td>
                <td style="font-size:12px;">${row.type}</td>
                <td style="font-size:12px;">${row.temp !== undefined ? row.temp + ' °C' : row.type === 'Temperature' ? row.val + ' °C' : '—'}</td>
                <td style="font-size:12px;">${row.pressure !== undefined ? row.pressure + ' Bar' : row.type === 'Pressure' ? row.val + ' Bar' : '—'}</td>
                <td style="font-size:12px;">${row.gas !== undefined ? row.gas + ' PPM' : row.type === 'Gas' ? row.val + ' PPM' : '—'}</td>
                <td style="font-size:12px;">${row.vibe !== undefined ? row.vibe + ' mm/s' : row.type === 'Vibration' ? row.val + ' mm/s' : '—'}</td>
                <td><span class="badge ${statusBadgeClass}">${row.status}</span></td>
                <td style="font-size:11px; color: var(--text-secondary);">${row.time}</td>
                <td>
                    <button class="btn btn-secondary" style="padding: 4px 8px;" onclick="toggleActionMenu(event, '${row.id}')">
                        <i data-lucide="more-vertical" style="width: 14px; height: 14px;"></i>
                    </button>
                </td>
            `;

            sensorTableBody.appendChild(tr);
        });

        if (tableEntriesText) {
            tableEntriesText.innerText = `Showing 1 to ${filtered.length} of ${sensorsData.length} entries`;
        }

        // Re-run lucide icons rendering
        if (window.lucide) window.lucide.createIcons();
    }

    // Interactive action menu handler
    window.toggleActionMenu = function (event, id) {
        event.stopPropagation();
        
        // Remove existing menus
        document.querySelectorAll(".table-context-menu").forEach(m => m.remove());

        const menu = document.createElement("div");
        menu.className = "table-context-menu";
        menu.style.position = "absolute";
        menu.style.background = "#ffffff";
        menu.style.border = "1px solid var(--border)";
        menu.style.borderRadius = "8px";
        menu.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
        menu.style.padding = "6px 0";
        menu.style.zIndex = "999";
        menu.style.minWidth = "140px";
        menu.style.left = `${event.clientX - 120}px`;
        menu.style.top = `${event.clientY + window.scrollY + 10}px`;

        menu.innerHTML = `
            <div style="padding: 8px 16px; font-size:11px; cursor:pointer;" onclick="triggerSensorAction('recalibrate', '${id}')">Recalibrate Sensor</div>
            <div style="padding: 8px 16px; font-size:11px; cursor:pointer;" onclick="triggerSensorAction('silence', '${id}')">Silence Alert</div>
            <div style="padding: 8px 16px; font-size:11px; cursor:pointer;" onclick="triggerSensorAction('maintenance', '${id}')">Request Maintenance</div>
        `;

        document.body.appendChild(menu);

        document.addEventListener("click", () => menu.remove(), { once: true });
    };

    window.triggerSensorAction = function (action, id) {
        if (action === 'recalibrate') {
            alert(`SUCCESS: Recalibration command dispatched to transmitter ${id}. Expected duration: 45s.`);
        } else if (action === 'silence') {
            alert(`SUCCESS: Alert notifications silenced for sensor ${id} for the next 2 hours.`);
        } else if (action === 'maintenance') {
            alert(`SUCCESS: Maintenance work permit ticket created for asset linked to ${id}.`);
        }
    };

    // Filter Listeners
    const searchInput = document.getElementById("sensor-search");
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            searchFilter = e.target.value;
            filterAndRenderTable();
        });
    }

    // Pill Filters
    window.setTableStatusFilter = function (status, btn) {
        statusFilter = status;
        document.querySelectorAll(".pill-filter-btn").forEach(b => b.classList.remove("active"));
        if (btn) btn.classList.add("active");
        
        filterAndRenderTable();
        renderPins();
    };

    // Top Select Dropdowns
    const selectZone = document.getElementById("select-zone");
    if (selectZone) {
        selectZone.addEventListener("change", (e) => {
            zoneFilter = e.target.value;
            filterAndRenderTable();
            renderPins();
        });
    }

    const selectType = document.getElementById("select-type");
    if (selectType) {
        selectType.addEventListener("change", (e) => {
            sensorTypeFilter = e.target.value;
            filterAndRenderTable();
            renderPins();
        });
    }

    // Init Execution
    initMap();
    initTrendsCharts();
    filterAndRenderTable();
});
