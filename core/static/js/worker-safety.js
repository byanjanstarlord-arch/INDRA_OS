/**
 * INDRA OS - Worker Safety Orchestration Script
 */

document.addEventListener("DOMContentLoaded", function () {
    // ----------------------------------------------------
    // 1. Worker Tracking Data & States
    // ----------------------------------------------------
    let workersOnMap = [
        { id: "W-1245", name: "John Doe", dept: "Production", zone: "Zone C", status: "PPE Violation", x: 38, y: 48, risk: "high", heartRate: 88, temp: 37.1, ppe: "Helmet Missing" },
        { id: "W-1087", name: "Jane Smith", dept: "Maintenance", zone: "Zone B", status: "Restricted Entry", x: 55, y: 35, risk: "critical", heartRate: 92, temp: 36.9, ppe: "Compliant" },
        { id: "W-1250", name: "Suresh Patel", dept: "Safety", zone: "Zone A", status: "High Fatigue", x: 28, y: 65, risk: "high", heartRate: 104, temp: 38.2, ppe: "Compliant" },
        { id: "W-1192", name: "Ramesh Yadav", dept: "Production", zone: "Zone D", status: "Active", x: 68, y: 55, risk: "low", heartRate: 72, temp: 36.5, ppe: "No Mask" },
        { id: "W-1023", name: "Vikram Singh", dept: "Engineering", zone: "Zone C", status: "Prolonged Heat", x: 45, y: 52, risk: "medium", heartRate: 80, temp: 37.5, ppe: "Compliant" }
    ];

    // Filter states
    let activeFilters = {
        all: true,
        highRisk: true,
        fatigueRisk: true,
        ppeViolation: true,
        medicalAlert: true
    };

    let mapLayers = {
        zones: true,
        restricted: true,
        hazard: true,
        evacuation: false
    };

    // Active drill states
    let isDrillActive = false;
    let drillProgress = 0;
    let drillTimer = null;

    // Charts
    let riskDoughnutChart = null;
    let safetyTrendChart = null;

    // ----------------------------------------------------
    // 2. Tab Navigation
    // ----------------------------------------------------
    window.setSafetyTab = function (tab, btn) {
        document.querySelectorAll(".safety-tab-btn").forEach(b => b.classList.remove("active"));
        if (btn) btn.classList.add("active");

        // Toggle visibility
        document.querySelectorAll(".safety-view-panel").forEach(panel => {
            panel.style.display = "none";
        });
        const selectedPanel = document.getElementById(`view-${tab}`);
        if (selectedPanel) selectedPanel.style.display = "block";

        if (tab === "overview") {
            setTimeout(initCharts, 100);
        }
    };

    // ----------------------------------------------------
    // 3. Map Layers & Filters Toggles
    // ----------------------------------------------------
    window.toggleMapFilter = function (filter, cb) {
        activeFilters[filter] = cb.checked;
        renderMapPins();
    };

    window.toggleMapLayer = function (layer, cb) {
        mapLayers[layer] = cb.checked;
        
        // Restricted / Hazard areas divs toggle
        const rArea = document.getElementById("map-layer-restricted");
        const hArea = document.getElementById("map-layer-hazard");
        const eRoutes = document.getElementById("map-layer-evacuation");

        if (rArea) rArea.style.display = mapLayers.restricted ? "block" : "none";
        if (hArea) hArea.style.display = mapLayers.hazard ? "block" : "none";
        if (eRoutes) eRoutes.style.display = mapLayers.evacuation ? "block" : "none";
    };

    // ----------------------------------------------------
    // 4. Render Worker Map Pins
    // ----------------------------------------------------
    const pinsContainer = document.getElementById("map-pins-container");

    function renderMapPins() {
        if (!pinsContainer) return;
        pinsContainer.innerHTML = "";

        const zoneSelector = document.getElementById("map-filter-zone");
        const selectedZone = zoneSelector ? zoneSelector.value : "All Zones";

        workersOnMap.forEach(worker => {
            // Apply filtering logic
            if (selectedZone !== "All Zones" && worker.zone !== selectedZone) return;

            let matchesFilter = false;
            if (activeFilters.all) matchesFilter = true;
            if (activeFilters.highRisk && (worker.risk === "high" || worker.risk === "critical")) matchesFilter = true;
            if (activeFilters.fatigueRisk && worker.status === "High Fatigue") matchesFilter = true;
            if (activeFilters.ppeViolation && worker.status === "PPE Violation") matchesFilter = true;
            if (activeFilters.medicalAlert && worker.status === "Prolonged Heat") matchesFilter = true;

            if (!matchesFilter) return;

            // Render pin + glow ring
            const pinClass = `safety-worker-pin risk-${worker.risk}`;
            const initials = worker.name.split(" ").map(n => n[0]).join("");

            // Create pin
            const pin = document.createElement("div");
            pin.className = pinClass;
            pin.style.left = `${worker.x}%`;
            pin.style.top = `${worker.y}%`;
            pin.innerHTML = `<span style="font-size:9px; font-weight:700; color:#0f172a;">${initials}</span>`;

            // Hover Tooltip
            pin.addEventListener("mouseenter", () => showPinTooltip(worker, pin));
            pin.addEventListener("mouseleave", hidePinTooltip);
            pin.addEventListener("click", () => openWorkerModal(worker));

            // Glow Ring
            const glow = document.createElement("div");
            glow.className = "safety-pin-glow";
            glow.style.left = `${worker.x}%`;
            glow.style.top = `${worker.y}%`;

            pinsContainer.appendChild(pin);
            pinsContainer.appendChild(glow);
        });
    }

    // Zone filter listener
    const zoneSelector = document.getElementById("map-filter-zone");
    if (zoneSelector) {
        zoneSelector.addEventListener("change", renderMapPins);
    }

    // Tooltip elements
    const tooltip = document.createElement("div");
    tooltip.className = "card";
    tooltip.style.position = "absolute";
    tooltip.style.padding = "8px 12px";
    tooltip.style.zIndex = "100";
    tooltip.style.display = "none";
    tooltip.style.pointerEvents = "none";
    tooltip.style.boxShadow = "var(--shadow-md)";
    tooltip.style.background = "#ffffff";
    document.body.appendChild(tooltip);

    function showPinTooltip(worker, pinEl) {
        const rect = pinEl.getBoundingClientRect();
        tooltip.innerHTML = `
            <div style="font-size: 11px; font-weight: 800; color: var(--text-primary);">${worker.name}</div>
            <div style="font-size: 9px; color: var(--text-muted); margin-top: 2px;">ID: ${worker.id} &bull; ${worker.dept}</div>
            <div style="font-size: 9px; color: ${worker.risk === 'critical' ? 'var(--danger)' : 'var(--text-secondary)'}; font-weight: 700; margin-top: 4px;">
                Status: ${worker.status} (${worker.heartRate} bpm)
            </div>
        `;
        tooltip.style.display = "block";
        tooltip.style.left = `${rect.left + window.scrollX + 28}px`;
        tooltip.style.top = `${rect.top + window.scrollY - 10}px`;
    }

    function hidePinTooltip() {
        tooltip.style.display = "none";
    }

    // ----------------------------------------------------
    // 5. Worker Details Modal
    // ----------------------------------------------------
    window.openWorkerModal = function (worker) {
        const modal = document.getElementById("worker-details-modal");
        if (!modal) return;

        document.getElementById("modal-worker-name").innerText = worker.name;
        document.getElementById("modal-worker-id").innerText = worker.id;
        document.getElementById("modal-worker-dept").innerText = worker.dept;
        document.getElementById("modal-worker-zone").innerText = worker.zone;
        document.getElementById("modal-worker-status").innerText = worker.status;
        document.getElementById("modal-worker-heart").innerText = worker.heartRate + " bpm";
        document.getElementById("modal-worker-temp").innerText = worker.temp + " °C";
        document.getElementById("modal-worker-ppe").innerText = worker.ppe;

        // Badge color
        const statusBadge = document.getElementById("modal-worker-status");
        statusBadge.className = `badge badge-${worker.risk === 'critical' ? 'error' : worker.risk === 'high' ? 'warning' : 'success'}`;

        modal.style.display = "flex";
    };

    window.closeWorkerModal = function () {
        const modal = document.getElementById("worker-details-modal");
        if (modal) modal.style.display = "none";
    };

    window.triggerHapticAlert = function () {
        alert("Alert Sent: IoT smartwatch haptic pattern dispatched to operator device.");
    };

    window.sendWorkerWarning = function () {
        const msg = prompt("Enter warning text details to send to Smart Watch HUD:");
        if (msg) {
            alert(`Message Dispatched: "${msg}" sent to worker's connected display.`);
        }
    };

    // ----------------------------------------------------
    // 6. Add New Worker Modal
    // ----------------------------------------------------
    window.openAddWorkerModal = function () {
        const modal = document.getElementById("add-worker-modal");
        if (modal) modal.style.display = "flex";
    };

    window.closeAddWorkerModal = function () {
        const modal = document.getElementById("add-worker-modal");
        if (modal) modal.style.display = "none";
    };

    window.saveNewWorker = function (event) {
        if (event) event.preventDefault();

        const id = document.getElementById("new-worker-id").value;
        const firstName = document.getElementById("new-worker-first").value;
        const lastName = document.getElementById("new-worker-last").value;
        const dept = document.getElementById("new-worker-dept").value;
        const desig = document.getElementById("new-worker-desig").value;

        if (!id || !firstName || !lastName) {
            alert("Please complete required fields.");
            return;
        }

        // Add to map state list (with random coordinates)
        const name = `${firstName} ${lastName}`;
        const newWorkerObj = {
            id: id,
            name: name,
            dept: dept,
            zone: "Zone A",
            status: "Active",
            x: 30 + Math.random() * 40,
            y: 30 + Math.random() * 40,
            risk: "low",
            heartRate: 74,
            temp: 36.6,
            ppe: "Compliant"
        };
        workersOnMap.push(newWorkerObj);
        renderMapPins();

        // Increment count card
        const countCard = document.getElementById("total-workers-val");
        if (countCard) {
            countCard.innerText = parseInt(countCard.innerText) + 1;
        }

        alert(`Worker ${name} successfully enrolled in personnel tracking.`);
        closeAddWorkerModal();
    };

    // ----------------------------------------------------
    // 7. Evacuation Drill Control Drawer
    // ----------------------------------------------------
    const evacDrawer = document.getElementById("evac-drill-drawer");
    const evacBackdrop = document.getElementById("evac-drill-backdrop");

    window.openEvacDrawer = function () {
        if (evacDrawer) evacDrawer.classList.add("open");
        if (evacBackdrop) evacBackdrop.style.display = "block";
    };

    window.closeEvacDrawer = function () {
        if (evacDrawer) evacDrawer.classList.remove("open");
        if (evacBackdrop) evacBackdrop.style.display = "none";
    };

    window.toggleEvacDrill = function () {
        isDrillActive = !isDrillActive;
        const playBtn = document.getElementById("evac-drill-play-btn");
        const statusVal = document.getElementById("evac-drill-status");
        const evacBadge = document.getElementById("evac-status-badge");
        const evacText = document.getElementById("evac-status-text");

        if (!playBtn) return;
        const icon = playBtn.querySelector("i") || playBtn.querySelector("svg");

        if (isDrillActive) {
            if (icon) icon.setAttribute("data-lucide", "pause");
            if (statusVal) statusVal.innerText = "Drill Active: Evacuating...";
            
            // Turn on evacuation routes map layer
            const routesCb = document.getElementById("toggle-layer-evacuation");
            if (routesCb) {
                routesCb.checked = true;
                toggleMapLayer("evacuation", routesCb);
            }

            // Pulse running man red/green
            if (evacBadge) {
                evacBadge.style.background = "var(--danger)";
                evacText.innerText = "Active Drill";
                evacBadge.classList.add("evac-status-glow");
            }

            drillTimer = setInterval(() => {
                drillProgress = Math.min(drillProgress + 10, 100);
                const bar = document.getElementById("evac-drill-progress-bar");
                const val = document.getElementById("evac-drill-progress-val");
                if (bar) bar.style.width = drillProgress + "%";
                if (val) val.innerText = drillProgress + "%";

                if (drillProgress === 100) {
                    clearInterval(drillTimer);
                    alert("Evacuation drill completed: 100% personnel successfully accounted for at rally checkpoints.");
                }
            }, 1000);

        } else {
            if (icon) icon.setAttribute("data-lucide", "play");
            if (statusVal) statusVal.innerText = "Drill Suspended";
            clearInterval(drillTimer);
        }
        if (window.lucide) window.lucide.createIcons();
    };

    window.resetEvacDrill = function () {
        isDrillActive = false;
        drillProgress = 0;
        clearInterval(drillTimer);

        const playBtn = document.getElementById("evac-drill-play-btn");
        const icon = playBtn ? (playBtn.querySelector("i") || playBtn.querySelector("svg")) : null;
        if (icon) icon.setAttribute("data-lucide", "play");

        const statusVal = document.getElementById("evac-drill-status");
        if (statusVal) statusVal.innerText = "Ready to start";

        const bar = document.getElementById("evac-drill-progress-bar");
        const val = document.getElementById("evac-drill-progress-val");
        if (bar) bar.style.width = "0%";
        if (val) val.innerText = "0%";

        const routesCb = document.getElementById("toggle-layer-evacuation");
        if (routesCb) {
            routesCb.checked = false;
            toggleMapLayer("evacuation", routesCb);
        }

        const evacBadge = document.getElementById("evac-status-badge");
        const evacText = document.getElementById("evac-status-text");
        if (evacBadge) {
            evacBadge.style.background = "";
            evacText.innerText = "Normal";
            evacBadge.classList.remove("evac-status-glow");
        }

        if (window.lucide) window.lucide.createIcons();
    };
    // ----------------------------------------------------
    // 8. Chart.js Initialization
    // ----------------------------------------------------
    function initCharts() {
        const doughnutCanvas = document.getElementById("safety-doughnut-chart");
        if (doughnutCanvas) {
            if (riskDoughnutChart) riskDoughnutChart.destroy();
            const ctx = doughnutCanvas.getContext("2d");
            riskDoughnutChart = new Chart(ctx, {
                type: "doughnut",
                data: {
                    labels: ["Low Risk", "Medium Risk", "High Risk", "Critical"],
                    datasets: [{
                        data: [205, 78, 36, 8],
                        backgroundColor: ["#22c55e", "#f59e0b", "#ef4444", "#991b1b"],
                        borderWidth: 2,
                        borderColor: "#ffffff"
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    cutout: "72%"
                }
            });
        }

        const lineCanvas = document.getElementById("safety-acts-line-chart");
        if (lineCanvas) {
            if (safetyTrendChart) safetyTrendChart.destroy();
            const ctx = lineCanvas.getContext("2d");
            safetyTrendChart = new Chart(ctx, {
                type: "line",
                data: {
                    labels: ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00", "24:00"],
                    datasets: [
                        {
                            label: "Safe Acts",
                            data: [30, 45, 80, 110, 95, 120, 128],
                            borderColor: "#22c55e",
                            borderWidth: 2,
                            tension: 0.3,
                            fill: false,
                            pointRadius: 2
                        },
                        {
                            label: "Unsafe Acts",
                            data: [5, 12, 28, 18, 22, 10, 15],
                            borderColor: "#ef4444",
                            borderWidth: 2,
                            tension: 0.3,
                            fill: false,
                            pointRadius: 2
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { grid: { display: false }, ticks: { color: "var(--text-secondary)", font: { size: 9 } } },
                        y: { ticks: { color: "var(--text-secondary)", font: { size: 9 } } }
                    }
                }
            });
        }
    }

    // ----------------------------------------------------
    // 9. Initial Execution
    // ----------------------------------------------------
    renderMapPins();
    initCharts();
});
