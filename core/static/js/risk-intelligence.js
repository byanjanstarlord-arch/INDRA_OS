/**
 * INDRA OS - Risk Intelligence Orchestration Script
 */

document.addEventListener("DOMContentLoaded", function () {
    // ----------------------------------------------------
    // 1. Data Definitions
    // ----------------------------------------------------
    const riskRegisterData = [
        { id: "RISK-2505-001", title: "Methane Leak Risk", location: "Boiler House - Zone C", type: "Operational", likelihood: "Very High", impact: "Severe", score: 92, status: "Critical", trend: "up", time: "10:24 AM", x: 42, y: 55 },
        { id: "RISK-2505-002", title: "High Temperature Risk", location: "Turbine Area - Unit 3", type: "Operational", likelihood: "High", impact: "Severe", score: 89, status: "Critical", trend: "up", time: "10:18 AM", x: 58, y: 38 },
        { id: "RISK-2505-003", title: "Overpressure Risk", location: "Compressor - Unit 2", type: "Operational", likelihood: "High", impact: "Severe", score: 88, status: "Critical", trend: "up", time: "10:15 AM", x: 48, y: 45 },
        { id: "RISK-2505-004", title: "Vibration Anomaly", location: "Pump P-101A", type: "Equipment", likelihood: "Medium", impact: "High", score: 65, status: "High", trend: "stable", time: "09:58 AM", x: 38, y: 72 },
        { id: "RISK-2505-005", title: "Corrosion Risk", location: "Pipeline - Line 12B", type: "Environmental", likelihood: "Medium", impact: "Medium", score: 45, status: "Medium", trend: "down", time: "09:40 AM", x: 72, y: 48 },
        { id: "RISK-2505-006", title: "Access Control Breach", location: "Warehouse - Zone E", type: "Safety", likelihood: "Low", impact: "High", score: 32, status: "Low", trend: "down", time: "09:12 AM", x: 62, y: 78 }
    ];

    // State
    let searchFilter = "";
    let zoneFilter = "All Zones";
    let typeFilter = "All Risk Types";
    let statusFilter = "Risk Status: All";
    let mapMode = "3d"; // "2d", "3d"

    let trendChartInstance = null;
    let breakdownChartInstance = null;

    // ----------------------------------------------------
    // 2. Interactive Map Overlays
    // ----------------------------------------------------
    const mapViewport = document.getElementById("risk-map-viewport");
    const mapBg = document.getElementById("risk-map-bg");
    const mapOverlaysContainer = document.getElementById("risk-map-overlays");

    function renderRiskOverlays() {
        if (!mapOverlaysContainer) return;
        mapOverlaysContainer.innerHTML = "";

        // Position zones dynamically
        const zones = [
            { name: "Boiler House - Zone C", level: "critical", x: 38, y: 46, w: 90, h: 70 },
            { name: "Turbine Area - Unit 3", level: "high", x: 58, y: 35, w: 75, h: 55 },
            { name: "Compressor - Unit 2", level: "high", x: 48, y: 43, w: 60, h: 50 },
            { name: "Pump P-101A", level: "medium", x: 38, y: 68, w: 50, h: 40 },
            { name: "Pipeline - Line 12B", level: "low", x: 72, y: 48, w: 60, h: 45 }
        ];

        zones.forEach(zone => {
            // Apply filtering logic
            if (zoneFilter !== "All Zones" && !zone.name.includes(zoneFilter.replace("Zone ", ""))) return;

            const div = document.createElement("div");
            div.className = `risk-zone-overlay ${zone.level}`;
            div.style.left = `${zone.x}%`;
            div.style.top = `${zone.y}%`;
            div.style.width = `${zone.w}px`;
            div.style.height = `${zone.h}px`;
            div.style.cursor = "pointer";

            div.addEventListener("mouseenter", () => {
                showZoneTooltip(zone);
            });
            div.addEventListener("mouseleave", () => {
                hideZoneTooltip();
            });
            div.addEventListener("click", () => {
                filterTableByZone(zone.name);
            });

            mapOverlaysContainer.appendChild(div);
        });
    }

    // Hover Tooltip Info
    const tooltipEl = document.createElement("div");
    tooltipEl.style.position = "absolute";
    tooltipEl.style.background = "rgba(15, 23, 42, 0.95)";
    tooltipEl.style.border = "1px solid rgba(255,255,255,0.15)";
    tooltipEl.style.borderRadius = "8px";
    tooltipEl.style.padding = "8px 12px";
    tooltipEl.style.color = "#ffffff";
    tooltipEl.style.fontSize = "11px";
    tooltipEl.style.boxShadow = "0 4px 12px rgba(0,0,0,0.3)";
    tooltipEl.style.pointerEvents = "none";
    tooltipEl.style.zIndex = "1000";
    tooltipEl.style.display = "none";
    tooltipEl.style.minWidth = "140px";
    document.body.appendChild(tooltipEl);

    function showZoneTooltip(zone) {
        tooltipEl.innerHTML = `
            <div style="font-weight:700; color:#fff; margin-bottom: 2px;">${zone.name}</div>
            <div style="font-size: 10px; text-transform:uppercase; font-weight:800; color:${zone.level === 'critical' ? 'var(--danger)' : zone.level === 'high' ? 'var(--warning)' : '#eab308'}">
                Risk Level: ${zone.level}
            </div>
        `;
        tooltipEl.style.display = "block";
        document.addEventListener("mousemove", positionTooltip);
    }

    function positionTooltip(e) {
        tooltipEl.style.left = `${e.pageX + 15}px`;
        tooltipEl.style.top = `${e.pageY + 15}px`;
    }

    function hideZoneTooltip() {
        tooltipEl.style.display = "none";
        document.removeEventListener("mousemove", positionTooltip);
    }

    function filterTableByZone(zoneName) {
        const selectZone = document.getElementById("select-zone");
        if (selectZone) {
            // Find matches
            if (zoneName.includes("Zone C")) selectZone.value = "Zone C";
            else if (zoneName.includes("Zone B")) selectZone.value = "Zone B";
            else if (zoneName.includes("Zone D")) selectZone.value = "Zone D";
            else selectZone.value = "All Zones";
            
            zoneFilter = selectZone.value;
            filterAndRenderTable();
        }
    }

    // ----------------------------------------------------
    // 3. Multi-Mode Map View Toggles (2D vs 3D)
    // ----------------------------------------------------
    let threeRenderer, threeScene, threeCamera, threeAnimationId;

    window.setRiskMapMode = function (mode, btn) {
        mapMode = mode;
        document.querySelectorAll(".map-btn-toggle").forEach(b => b.classList.remove("active"));
        if (btn) btn.classList.add("active");

        if (threeAnimationId) {
            cancelAnimationFrame(threeAnimationId);
            threeAnimationId = null;
        }
        document.getElementById("three-risk-canvas")?.remove();

        if (mode === "2d") {
            mapBg.style.display = "block";
            mapOverlaysContainer.style.display = "block";
        } else if (mode === "3d") {
            mapBg.style.display = "none";
            mapOverlaysContainer.style.display = "block";

            // Initialize Three.js viewport
            initThreeDRiskView();
        }
    };

    function initThreeDRiskView() {
        if (!THREE) return;
        const width = mapViewport.clientWidth;
        const height = mapViewport.clientHeight;

        const canvas = document.createElement("canvas");
        canvas.id = "three-risk-canvas";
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
        threeCamera.position.set(12, 10, 14);
        threeCamera.lookAt(0, 0, 0);

        threeRenderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        threeRenderer.setSize(width, height);
        threeRenderer.setPixelRatio(window.devicePixelRatio);

        // Lights
        threeScene.add(new THREE.AmbientLight(0xffffff, 0.5));
        const dirLight = new THREE.DirectionalLight(0x60a5fa, 1.0);
        dirLight.position.set(10, 15, 8);
        threeScene.add(dirLight);

        // Ground Grid
        const grid = new THREE.GridHelper(30, 30, 0x1e293b, 0x111827);
        grid.position.y = -0.5;
        threeScene.add(grid);

        const group = new THREE.Group();
        threeScene.add(group);

        // Procedural plant structures
        const geometries = [
            new THREE.BoxGeometry(2, 4, 2),
            new THREE.CylinderGeometry(0.5, 0.5, 5, 12),
            new THREE.SphereGeometry(1.2, 16, 16)
        ];

        const materials = [
            new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 }),
            new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.1 }),
            new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 })
        ];

        const layout = [
            { geo: 0, mat: 0, pos: [-2, 2, -2] },
            { geo: 1, mat: 1, pos: [0, 2.5, 0] },
            { geo: 0, mat: 2, pos: [2, 2, 2] },
            { geo: 2, mat: 0, pos: [-2, 0.6, 2] }
        ];

        layout.forEach(item => {
            const mesh = new THREE.Mesh(geometries[item.geo], materials[item.mat]);
            mesh.position.set(item.pos[0], item.pos[1], item.pos[2]);
            group.add(mesh);
        });

        // Add translucent glowing risk wireframes in 3D!
        const riskBoxGeo = new THREE.BoxGeometry(3, 4, 3);
        const riskBoxMat = new THREE.MeshBasicMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.15,
            wireframe: true
        });
        const riskBox = new THREE.Mesh(riskBoxGeo, riskBoxMat);
        riskBox.position.set(0, 2, 0);
        group.add(riskBox);

        // Loop animation
        let angle = 0;
        function animate() {
            threeAnimationId = requestAnimationFrame(animate);
            angle += 0.004;
            threeCamera.position.x = 15 * Math.cos(angle);
            threeCamera.position.z = 15 * Math.sin(angle);
            threeCamera.lookAt(0, 1.5, 0);

            // wobble risk wireframe
            riskBoxMat.opacity = 0.15 + Math.sin(angle * 5) * 0.05;

            threeRenderer.render(threeScene, threeCamera);
        }
        animate();
    }

    // ----------------------------------------------------
    // 4. Chart.js Analytics (Trend & Breakdown)
    // ----------------------------------------------------
    function initRiskCharts() {
        const trendCanvas = document.getElementById("risk-trend-chart");
        if (trendCanvas) {
            const ctx = trendCanvas.getContext("2d");
            const gradient = ctx.createLinearGradient(0, 0, 0, 120);
            gradient.addColorStop(0, "rgba(249, 115, 22, 0.35)");
            gradient.addColorStop(1, "rgba(249, 115, 22, 0.00)");

            trendChartInstance = new Chart(ctx, {
                type: "line",
                data: {
                    labels: ["May 17", "May 18", "May 19", "May 20", "May 21", "May 22", "May 23"],
                    datasets: [{
                        label: "Risk Score",
                        data: [25, 42, 38, 52, 48, 62, 72],
                        borderColor: "#f97316",
                        borderWidth: 3,
                        backgroundColor: gradient,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 4,
                        pointBackgroundColor: "#f97316"
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { grid: { display: false }, ticks: { color: "var(--text-secondary)", font: { size: 10 } } },
                        y: { min: 0, max: 100, ticks: { color: "var(--text-secondary)", font: { size: 10 } } }
                    }
                }
            });
        }

        const breakdownCanvas = document.getElementById("risk-breakdown-chart");
        if (breakdownCanvas) {
            const ctx = breakdownCanvas.getContext("2d");
            breakdownChartInstance = new Chart(ctx, {
                type: "doughnut",
                data: {
                    labels: ["Operational", "Environmental", "Safety", "Equipment", "Compliance"],
                    datasets: [{
                        data: [35, 25, 20, 12, 8],
                        backgroundColor: ["#3b82f6", "#10b981", "#fbbf24", "#8b5cf6", "#ef4444"],
                        borderWidth: 2,
                        borderColor: "#ffffff"
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    cutout: "70%"
                }
            });
        }
    }

    // ----------------------------------------------------
    // 5. Checklist Interactive Tasks
    // ----------------------------------------------------
    window.toggleRiskAction = function (element) {
        element.classList.toggle("done");
        const checkbox = element.querySelector("input");
        if (checkbox) checkbox.checked = element.classList.contains("done");
        
        if (element.classList.contains("done")) {
            alert(`ACTION MITIGATED: Checklist point marked complete.`);
        }
    };

    // ----------------------------------------------------
    // 6. Risk Register Filtering & Table
    // ----------------------------------------------------
    const riskTableBody = document.getElementById("risk-table-body");
    const tableEntriesText = document.getElementById("risk-entries-text");

    function filterAndRenderTable() {
        if (!riskTableBody) return;
        riskTableBody.innerHTML = "";

        const filtered = riskRegisterData.filter(row => {
            const matchesSearch = row.id.toLowerCase().includes(searchFilter.toLowerCase()) || 
                                  row.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
                                  row.location.toLowerCase().includes(searchFilter.toLowerCase());

            const matchesZone = zoneFilter === "All Zones" || row.location.includes(zoneFilter.replace("Zone ", ""));
            const matchesType = typeFilter === "All Risk Types" || row.type === typeFilter;
            
            const cleanStatusFilter = statusFilter.replace("Risk Status: ", "");
            const matchesStatus = cleanStatusFilter === "All" || row.status === cleanStatusFilter;

            return matchesSearch && matchesZone && matchesType && matchesStatus;
        });

        if (filtered.length === 0) {
            riskTableBody.innerHTML = `
                <tr>
                    <td colspan="10" style="padding: 40px; text-align: center; color: var(--text-secondary);">
                        <p style="margin: 0; font-size: 13px;">No risk parameters match active filters.</p>
                    </td>
                </tr>
            `;
            if (tableEntriesText) tableEntriesText.innerText = "Showing 0 to 0 of 0 entries";
            return;
        }

        filtered.forEach(row => {
            const tr = document.createElement("tr");
            tr.className = "table-data-row";

            let badgeClass = "badge-success";
            if (row.status === "High") badgeClass = "badge-warning";
            if (row.status === "Critical") badgeClass = "badge-error";

            // Sparkline trends icons
            let trendHtml = `<span style="color:var(--success); font-weight:800;">&darr;</span>`;
            if (row.trend === 'up') trendHtml = `<span style="color:var(--danger); font-weight:800;">&uarr;</span>`;
            if (row.trend === 'stable') trendHtml = `<span style="color:var(--warning); font-weight:800;">&rarr;</span>`;

            tr.innerHTML = `
                <td style="font-weight:700; color:var(--text-primary); font-size:12px;">${row.id}</td>
                <td style="font-weight:600; font-size:12px;">${row.title}</td>
                <td style="font-size:12px;">${row.location}</td>
                <td style="font-size:12px;">${row.type}</td>
                <td style="font-size:12px; color:${row.likelihood === 'Very High' ? 'var(--danger)' : 'var(--text-primary)'}">${row.likelihood}</td>
                <td style="font-size:12px; color:${row.impact === 'Severe' ? 'var(--danger)' : 'var(--text-primary)'}">${row.impact}</td>
                <td style="font-weight:700; color:var(--text-primary); font-size:12px;">${row.score}%</td>
                <td style="text-align:center;">${trendHtml}</td>
                <td><span class="badge ${badgeClass}">${row.status}</span></td>
                <td style="font-size:11px; color:var(--text-secondary);">${row.time}</td>
            `;

            riskTableBody.appendChild(tr);
        });

        if (tableEntriesText) {
            tableEntriesText.innerText = `Showing 1 to ${filtered.length} of ${riskRegisterData.length} entries`;
        }
    }

    // Filter selectors
    const selectZone = document.getElementById("select-zone");
    if (selectZone) {
        selectZone.addEventListener("change", (e) => {
            zoneFilter = e.target.value;
            filterAndRenderTable();
            renderRiskOverlays();
        });
    }

    const selectType = document.getElementById("select-type");
    if (selectType) {
        selectType.addEventListener("change", (e) => {
            typeFilter = e.target.value;
            filterAndRenderTable();
        });
    }

    const selectStatus = document.getElementById("select-status");
    if (selectStatus) {
        selectStatus.addEventListener("change", (e) => {
            statusFilter = e.target.value;
            filterAndRenderTable();
        });
    }

    const searchInput = document.getElementById("risk-search");
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            searchFilter = e.target.value;
            filterAndRenderTable();
        });
    }

    // ----------------------------------------------------
    // 7. Playback Simulation Drill Drawer Controls
    // ----------------------------------------------------
    const drillDrawer = document.getElementById("drill-drawer");
    const drillBackdrop = document.getElementById("drill-backdrop");

    window.toggleDrillDrawer = function () {
        if (!drillDrawer) return;
        drillDrawer.classList.toggle("open");
        if (drillBackdrop) {
            drillBackdrop.style.display = drillDrawer.classList.contains("open") ? "block" : "none";
        }
    };

    if (drillBackdrop) {
        drillBackdrop.addEventListener("click", toggleDrillDrawer);
    }

    // Load initial views
    initRiskCharts();
    renderRiskOverlays();
    filterAndRenderTable();
});
