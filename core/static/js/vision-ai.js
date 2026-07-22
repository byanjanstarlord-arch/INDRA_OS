/**
 * INDRA OS - Vision AI Orchestration Script
 */

document.addEventListener("DOMContentLoaded", function () {
    // ----------------------------------------------------
    // 1. Camera Configurations and Detections Data
    // ----------------------------------------------------
    const cameras = [
        {
            id: "cam-01",
            index: 0,
            title: "Camera 01",
            location: "Boiler House - Zone C",
            videoSrc: "/static/videos/factory1.mp4",
            detections: [
                { class: "fire", name: "Fire 99%", x: 18, y: 35, w: 10, h: 22 },
                { class: "smoke", name: "Smoke 92%", x: 38, y: 28, w: 10, h: 20 },
                { class: "helmet", name: "Helmet 98%", x: 45, y: 38, w: 8, h: 18 },
                { class: "gas", name: "Gas Leak 96%", x: 28, y: 48, w: 12, h: 15 }
            ]
        },
        {
            id: "cam-02",
            index: 1,
            title: "Camera 02",
            location: "Turbine Area - Zone B",
            videoSrc: "/static/videos/factory1.mp4",
            detections: [
                { class: "helmet", name: "PPE 93%", x: 62, y: 25, w: 12, h: 20 }
            ]
        },
        {
            id: "cam-03",
            index: 2,
            title: "Camera 03",
            location: "Storage Tank - Zone A",
            videoSrc: "/static/videos/factory1.mp4",
            detections: [
                { class: "smoke", name: "Smoke 91%", x: 64, y: 38, w: 12, h: 20 }
            ]
        },
        {
            id: "cam-04",
            index: 3,
            title: "Camera 04",
            location: "Warehouse - Zone D",
            videoSrc: "/static/videos/factory1.mp4",
            detections: [
                { class: "helmet", name: "Helmet 97%", x: 55, y: 48, w: 10, h: 20 }
            ]
        },
        {
            id: "cam-05",
            index: 4,
            title: "Camera 05",
            location: "Control Room Entry",
            videoSrc: "/static/videos/factory1.mp4",
            detections: [
                { class: "nomask", name: "No Mask 90%", x: 68, y: 48, w: 10, h: 22 }
            ]
        }
    ];

    // State Variables
    let mainCamIdx = 0; // index of the camera currently displayed in the main feed
    let currentLayout = "split"; // "split", "2x2", "single"
    let currentTab = "live"; // "live", "playback", "detections", "analytics", "config"
    
    // Playback state
    let isPlayingTimeline = false;
    let timelineTimer = null;
    let timelineTick = 30; // matches 10:20 AM default

    // Chart.js Instances
    let summaryChart = null;
    let trendChart = null;

    // ----------------------------------------------------
    // 2. DOM Elements
    // ----------------------------------------------------
    const cctvGridContainer = document.getElementById("cctv-grid-container");
    const mainFeedFrame = document.getElementById("main-feed-frame");
    const smallStack = document.getElementById("cctv-small-stack");

    const selectZone = document.getElementById("select-zone");
    const selectDetection = document.getElementById("select-detection");
    const searchDetections = document.getElementById("search-detections");
    const detectionListContainer = document.getElementById("detections-feed-list");

    // ----------------------------------------------------
    // 3. Tab Navigation Logic
    // ----------------------------------------------------
    window.setVisionTab = function (tab, btn) {
        currentTab = tab;
        document.querySelectorAll(".vision-tab-btn").forEach(b => b.classList.remove("active"));
        if (btn) btn.classList.add("active");

        // Hide all views, display the selected view
        document.querySelectorAll(".vision-view-panel").forEach(panel => {
            panel.style.display = "none";
        });
        const selectedPanel = document.getElementById(`view-${tab}`);
        if (selectedPanel) selectedPanel.style.display = "block";

        // Re-render chart layouts if clicking analytics
        if (tab === "analytics" || tab === "live") {
            setTimeout(initCharts, 100);
        }
    };

    // ----------------------------------------------------
    // 4. CCTV Grid Layout Modes Toggles
    // ----------------------------------------------------
    window.setCameraLayout = function (layout, btn) {
        currentLayout = layout;
        document.querySelectorAll(".layout-btn-mode").forEach(b => b.style.borderColor = "");
        if (btn) btn.style.borderColor = "var(--primary)";

        if (!cctvGridContainer) return;
        cctvGridContainer.className = "cctv-layout-container";

        if (layout === "split") {
            cctvGridContainer.classList.add("cctv-layout-split");
            mainFeedFrame.style.display = "block";
            smallStack.style.display = "grid";
        } else if (layout === "2x2") {
            cctvGridContainer.classList.add("cctv-layout-2x2");
            mainFeedFrame.style.display = "none";
            smallStack.style.display = "grid";
        } else if (layout === "single") {
            cctvGridContainer.classList.add("cctv-layout-single");
            mainFeedFrame.style.display = "block";
            smallStack.style.display = "none";
        }

        renderCCTVFeeds();
    };

    // ----------------------------------------------------
    // 5. Swap Cameras & Render Streams
    // ----------------------------------------------------
    function renderCCTVFeeds() {
        if (!mainFeedFrame || !smallStack) return;

        // Clean containers
        smallStack.innerHTML = "";

        // Render main feed if layout allows
        if (currentLayout === "split" || currentLayout === "single") {
            const mainCam = cameras[mainCamIdx];
            renderSingleFeed(mainFeedFrame, mainCam, true);
        }

        // Render remaining cameras
        cameras.forEach((cam, idx) => {
            if (currentLayout === "split" && idx === mainCamIdx) return; // skip main in stack

            const cell = document.createElement("div");
            cell.className = "camera-feed-frame";
            if (currentLayout === "2x2" && idx === mainCamIdx) {
                cell.classList.add("selected-main");
            }
            
            cell.addEventListener("click", () => {
                if (currentLayout === "split") {
                    // Swap clicked with main
                    mainCamIdx = idx;
                    renderCCTVFeeds();
                } else if (currentLayout === "2x2") {
                    mainCamIdx = idx;
                    document.querySelectorAll(".camera-feed-frame").forEach(f => f.classList.remove("selected-main"));
                    cell.classList.add("selected-main");
                }
            });

            smallStack.appendChild(cell);
            renderSingleFeed(cell, cam, false);
        });
    }

    function renderSingleFeed(container, cam, isMain) {
        container.innerHTML = `
            <video class="camera-feed-video" autoplay loop muted playsinline style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;">
                <source src="${cam.videoSrc}" type="video/mp4">
            </video>
            <div style="position: absolute; top: 12px; left: 12px; background: rgba(15,23,42,0.8); backdrop-filter: blur(4px); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.1); z-index: 10;">
                <div style="font-size: 11px; font-weight: 800; color: #ffffff;">${cam.location}</div>
                <div style="font-size: 9px; color: rgba(255,255,255,0.6); margin-top: 1px;">${cam.title} &bull; Resolution: 1920x1080 &bull; FPS: 30</div>
            </div>
            
            <!-- Live status badge -->
            <span style="position: absolute; top: 12px; right: 12px; display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; background: var(--danger); border-radius: 4px; font-size: 8px; color: #ffffff; font-weight: 800; z-index: 10;">
                <span style="width: 4px; height: 4px; border-radius: 50%; background: #ffffff; display: block; animation: pulse-glow-feed 1s infinite alternate;"></span> LIVE
            </span>

            <!-- YOLO Bounding box overlays -->
            <div class="bbox-container" style="position: absolute; inset: 0; pointer-events: none; z-index: 5;">
                ${cam.detections.map(det => `
                    <div class="bbox-label ${det.class}" style="position: absolute; left: ${det.x}%; top: ${det.y}%; width: ${det.w}%; height: ${det.h}%;">
                        <span class="bbox-header">${det.name}</span>
                    </div>
                `).join('')}
            </div>
        `;

        if (isMain) {
            // Append controls bar on main feed
            const controls = document.createElement("div");
            controls.className = "feed-overlay-controls";
            controls.innerHTML = `
                <div class="feed-control-icon" onclick="event.stopPropagation(); alert('Capturing CCTV snapshot frame...')">
                    <i data-lucide="camera" style="width:14px; height:14px;"></i>
                </div>
                <div class="feed-control-icon" onclick="event.stopPropagation(); alert('Initiating voice intercom stream...')">
                    <i data-lucide="mic" style="width:14px; height:14px;"></i>
                </div>
                <div class="feed-control-icon" onclick="event.stopPropagation(); toggleVolumeIcon(this)">
                    <i data-lucide="volume-2" style="width:14px; height:14px;"></i>
                </div>
                <div class="feed-control-icon" onclick="event.stopPropagation(); alert('Refreshing stream connection...')">
                    <i data-lucide="refresh-cw" style="width:14px; height:14px;"></i>
                </div>
                <div class="feed-control-icon" onclick="event.stopPropagation(); alert('Expanding CCTV viewport full-screen...')">
                    <i data-lucide="maximize" style="width:14px; height:14px;"></i>
                </div>
                <div class="feed-control-icon" onclick="event.stopPropagation(); alert('Displaying diagnostic layers logs...')">
                    <i data-lucide="sliders" style="width:14px; height:14px;"></i>
                </div>
            `;
            container.appendChild(controls);
            if (window.lucide) window.lucide.createIcons();
        }

        // Play video
        const video = container.querySelector("video");
        if (video) {
            video.play().catch(e => console.log("Auto play wait:", e));
        }
    }

    // Toggle Volume Icon
    window.toggleVolumeIcon = function (el) {
        const icon = el.querySelector("i");
        if (icon.getAttribute("data-lucide") === "volume-2") {
            icon.setAttribute("data-lucide", "volume-x");
            icon.style.color = "var(--danger)";
        } else {
            icon.setAttribute("data-lucide", "volume-2");
            icon.style.color = "";
        }
        if (window.lucide) window.lucide.createIcons();
    };

    // ----------------------------------------------------
    // 6. Detection Timeline Playback
    // ----------------------------------------------------
    const playBtn = document.getElementById("timeline-play-btn");
    const slider = document.getElementById("timeline-slider");
    const currentTimeText = document.getElementById("timeline-current-time");

    window.toggleTimelinePlayback = function () {
        isPlayingTimeline = !isPlayingTimeline;
        if (!playBtn) return;

        const icon = playBtn.querySelector("i");
        if (isPlayingTimeline) {
            icon.setAttribute("data-lucide", "pause");
            timelineTimer = setInterval(tickTimeline, 800);
        } else {
            icon.setAttribute("data-lucide", "play");
            clearInterval(timelineTimer);
            timelineTimer = null;
        }
        if (window.lucide) window.lucide.createIcons();
    };

    function tickTimeline() {
        if (!slider) return;
        timelineTick = (timelineTick + 1) % 61; // 0 to 60 (represents 09:50 AM to 10:50 AM)
        slider.value = timelineTick;
        updateSliderTime();
    }

    if (slider) {
        slider.addEventListener("input", () => {
            timelineTick = parseInt(slider.value);
            updateSliderTime();
        });
    }

    function updateSliderTime() {
        // Start time is 09:50 AM (590 minutes from midnight)
        const startMinutes = 9 * 60 + 50;
        const currentMinutes = startMinutes + timelineTick;
        
        const hours = Math.floor(currentMinutes / 60);
        const minutes = currentMinutes % 60;
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const formattedHours = hours > 12 ? hours - 12 : hours;
        const formattedMinutes = minutes < 10 ? '0' + minutes : minutes;

        if (currentTimeText) {
            currentTimeText.innerText = `${formattedHours}:${formattedMinutes} ${ampm}`;
        }

        // Toggles active colors on markers if matching ticks
        const markers = document.querySelectorAll(".timeline-marker");
        markers.forEach((m, idx) => {
            const mTick = idx * 10;
            if (mTick <= timelineTick) {
                m.style.opacity = "1";
                m.style.transform = "scale(1.2)";
            } else {
                m.style.opacity = "0.4";
                m.style.transform = "scale(1.0)";
            }
        });
    }

    // ----------------------------------------------------
    // 7. Chart.js Analytics Initialization
    // ----------------------------------------------------
    function initCharts() {
        const doughnutCanvas = document.getElementById("vision-doughnut-chart");
        if (doughnutCanvas) {
            if (summaryChart) summaryChart.destroy();
            
            const ctx = doughnutCanvas.getContext("2d");
            summaryChart = new Chart(ctx, {
                type: "doughnut",
                data: {
                    labels: ["Fire", "Gas Leak", "Smoke", "PPE Violation", "No Mask", "Others"],
                    datasets: [{
                        data: [72, 156, 214, 326, 198, 282],
                        backgroundColor: ["#ef4444", "#f97316", "#fbbf24", "#8b5cf6", "#3b82f6", "#64748b"],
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

        const trendCanvas = document.getElementById("vision-trend-line-chart");
        if (trendCanvas) {
            if (trendChart) trendChart.destroy();

            const ctx = trendCanvas.getContext("2d");
            const grad1 = ctx.createLinearGradient(0, 0, 0, 120);
            grad1.addColorStop(0, "rgba(59, 130, 246, 0.25)");
            grad1.addColorStop(1, "rgba(59, 130, 246, 0.00)");

            trendChartInstance = new Chart(ctx, {
                type: "line",
                data: {
                    labels: ["May 17", "May 18", "May 19", "May 20", "May 21", "May 22", "May 23", "May 24"],
                    datasets: [{
                        label: "This Week",
                        data: [120, 150, 135, 180, 165, 210, 195, 230],
                        borderColor: "#3b82f6",
                        borderWidth: 3,
                        backgroundColor: grad1,
                        fill: true,
                        tension: 0.3,
                        pointRadius: 3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { grid: { display: false }, ticks: { color: "var(--text-secondary)", font: { size: 10 } } },
                        y: { min: 0, max: 300, ticks: { color: "var(--text-secondary)", font: { size: 10 } } }
                    }
                }
            });
        }
    }

    // ----------------------------------------------------
    // 8. Detections Filtering
    // ----------------------------------------------------
    const detectionsList = [
        { title: "Fire Detected", location: "Boiler House - Zone C &bull; Camera 01", time: "10:24:15 AM", status: "Critical", icon: "flame", badge: "badge-error" },
        { title: "Gas Leak Detected", location: "Boiler House - Zone C &bull; Camera 01", time: "10:24:10 AM", status: "Critical", icon: "alert-octagon", badge: "badge-error" },
        { title: "Smoke Detected", location: "Storage Tank - Zone A &bull; Camera 03", time: "10:24:08 AM", status: "High", icon: "alert-triangle", badge: "badge-warning" },
        { title: "PPE Violation", location: "Turbine Area - Zone B &bull; Camera 02", time: "10:24:05 AM", status: "High", icon: "shield-alert", badge: "badge-warning" },
        { title: "No Mask Detected", location: "Control Room Entry &bull; Camera 05", time: "10:24:02 AM", status: "Medium", icon: "info", badge: "badge-warning", badgeColor: "#eab308" }
    ];

    function filterAndRenderDetections() {
        if (!detectionListContainer) return;
        detectionListContainer.innerHTML = "";

        const zoneVal = selectZone ? selectZone.value : "All Zones";
        const detVal = selectDetection ? selectDetection.value : "All Detections";
        const query = searchDetections ? searchDetections.value.toLowerCase() : "";

        const filtered = detectionsList.filter(row => {
            const matchesSearch = row.title.toLowerCase().includes(query) || row.location.toLowerCase().includes(query);
            const matchesZone = zoneVal === "All Zones" || row.location.includes(zoneVal.replace("Zone ", ""));
            
            // Map types
            let typeKey = "All Detections";
            if (row.title.includes("Fire")) typeKey = "Fire";
            else if (row.title.includes("Gas")) typeKey = "Gas Leak";
            else if (row.title.includes("Smoke")) typeKey = "Smoke";
            else if (row.title.includes("PPE")) typeKey = "PPE Violation";
            else if (row.title.includes("Mask")) typeKey = "No Mask";

            const matchesDet = detVal === "All Detections" || typeKey === detVal;

            return matchesSearch && matchesZone && matchesDet;
        });

        if (filtered.length === 0) {
            detectionListContainer.innerHTML = `
                <div style="padding: 24px; text-align: center; color: var(--text-secondary); font-size:12px;">
                    No detections match the active filters.
                </div>
            `;
            return;
        }

        filtered.forEach(row => {
            const div = document.createElement("div");
            div.className = "alert-feed-item";
            
            // Badge color
            let badgeStyle = ``;
            if (row.badgeColor) {
                badgeStyle = `style="background: rgba(234,179,8,0.1); color: #eab308;"`;
            }

            div.innerHTML = `
                <i data-lucide="${row.icon}" style="color:${row.status === 'Critical' ? 'var(--danger)' : row.status === 'High' ? 'var(--warning)' : '#eab308'}; width: 18px; height: 18px;"></i>
                <div style="flex-grow: 1;">
                    <div style="display: flex; justify-content: space-between; font-size: 11px; font-weight: 700;">
                        <span style="color: var(--text-primary);">${row.title}</span>
                        <span class="badge ${row.badge}" ${badgeStyle}>${row.status}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-size: 9px; color: var(--text-muted); margin-top: 2px;">
                        <span>${row.location}</span>
                        <span>${row.time}</span>
                    </div>
                </div>
            `;
            detectionListContainer.appendChild(div);
        });

        if (window.lucide) window.lucide.createIcons();
    }

    if (selectZone) selectZone.addEventListener("change", filterAndRenderDetections);
    if (selectDetection) selectDetection.addEventListener("change", filterAndRenderDetections);
    if (searchDetections) searchDetections.addEventListener("input", filterAndRenderDetections);

    // ----------------------------------------------------
    // 9. YOLO Config Weights Updates
    // ----------------------------------------------------
    window.updateConfigThreshold = function (id, val) {
        const span = document.getElementById(`${id}-val`);
        if (span) span.innerText = val + "%";
    };

    window.saveYoloWeights = function () {
        alert("SUCCESS: YOLO model confidence weight coefficients written to disk and compiled. GPU pipelines refreshed.");
    };

    // ----------------------------------------------------
    // 10. Init Execution
    // ----------------------------------------------------
    renderCCTVFeeds();
    initCharts();
    filterAndRenderDetections();
});
