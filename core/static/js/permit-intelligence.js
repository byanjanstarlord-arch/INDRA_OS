/**
 * INDRA OS - Permit Intelligence Orchestration Script
 */

document.addEventListener("DOMContentLoaded", function () {
    // ----------------------------------------------------
    // 1. Initial State Data & Configuration
    // ----------------------------------------------------
    let permits = [
        { id: "PTW-250517-001", type: "Hot Work", title: "Hot Work - Boiler House Zone C", location: "Boiler House - Zone C", status: "Active", risk: "high", validTill: "May 17, 2025 06:00 PM", assignee: "Ramesh Yadav", timeRemaining: 9915 }, // seconds
        { id: "PTW-250517-002", type: "Confined Space", title: "Confined Space Entry", location: "Storage Tank - Zone A", status: "Active", risk: "medium", validTill: "May 17, 2025 08:00 PM", assignee: "Suresh Patel", timeRemaining: 16522 },
        { id: "PTW-250517-003", type: "Electrical", title: "Electrical Maintenance", location: "Substation - Zone B", status: "Active", risk: "low", validTill: "May 17, 2025 05:30 PM", assignee: "Imran Khan", timeRemaining: 8100 },
        
        { id: "PTW-250524-001", type: "Hot Work", title: "Hot Work - Pipeline Area", location: "Pipeline - Line 12B", status: "Pending Approval", risk: "high", validTill: "May 24, 2025 09:15 AM", assignee: "Vikram Singh" },
        { id: "PTW-250524-002", type: "Work at Height", title: "Work at Height", location: "Cooling Tower - Zone D", status: "Pending Approval", risk: "medium", assignee: "Arjun Mehta" },
        { id: "PTW-250524-003", type: "Electrical", title: "Instrument Calibration", location: "Control Room - Zone A", status: "Pending Approval", risk: "low", assignee: "Priya Sharma" },

        { id: "PTW-250523-001", type: "Excavation", title: "Excavation Work", location: "Utility Area - Zone E", status: "Under Review", risk: "high", assignee: "Anil Kumar" },
        { id: "PTW-250523-002", type: "Blinding", title: "Blinding Work", location: "New Project Site", status: "Under Review", risk: "medium", assignee: "Neha Verma" },
        { id: "PTW-250523-003", type: "Valve", title: "Valve Replacement", location: "Water Treatment - Zone B", status: "Under Review", risk: "low", assignee: "Rajesh Nair" },

        { id: "PTW-250516-001", type: "Hot Work", title: "Hot Work - Old Workshop", location: "Old Workshop - Zone F", status: "Expired", risk: "high", assignee: "Rakesh Das" },
        { id: "PTW-250515-002", type: "Confined Space", title: "Confined Space Entry", location: "Silo - Zone C", status: "Rejected", risk: "high", assignee: "Supervisor" },
        { id: "PTW-250514-003", type: "Electrical", title: "Electrical Work", location: "Panel Room - Zone D", status: "Expired", risk: "low", assignee: "Manoj Singh" }
    ];

    let currentTab = "dashboard";
    let chartInstance = null;

    // ----------------------------------------------------
    // 2. Tab Toggles Navigation
    // ----------------------------------------------------
    window.setPermitTab = function (tab, btn) {
        currentTab = tab;
        document.querySelectorAll(".permit-tab-btn").forEach(b => b.classList.remove("active"));
        if (btn) btn.classList.add("active");

        // Hide panels, show selected
        document.querySelectorAll(".permit-view-panel").forEach(p => p.style.display = "none");
        const panel = document.getElementById(`view-${tab}`);
        if (panel) panel.style.display = "block";

        if (tab === "dashboard") {
            setTimeout(initChart, 100);
        }
    };

    // ----------------------------------------------------
    // 3. Render Kanban Board columns
    // ----------------------------------------------------
    function renderKanban() {
        const activeCol = document.getElementById("kanban-active-list");
        const pendingCol = document.getElementById("kanban-pending-list");
        const reviewCol = document.getElementById("kanban-review-list");
        const expiredCol = document.getElementById("kanban-expired-list");

        if (!activeCol) return;

        // Clean
        activeCol.innerHTML = "";
        pendingCol.innerHTML = "";
        reviewCol.innerHTML = "";
        expiredCol.innerHTML = "";

        permits.forEach(permit => {
            const card = document.createElement("div");
            card.className = "permit-kanban-card";
            card.addEventListener("click", () => openPermitDetails(permit));

            let riskColor = "var(--success)";
            if (permit.risk === "high") riskColor = "var(--danger)";
            else if (permit.risk === "medium") riskColor = "var(--warning)";

            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; font-size:9px; font-weight:800; color:var(--text-muted); margin-bottom:6px;">
                    <span style="font-family:monospace;">${permit.id}</span>
                    <span style="color:${riskColor}; text-transform:uppercase;">● ${permit.risk} Risk</span>
                </div>
                <h4 style="font-size:11px; font-weight:800; color:var(--text-primary); margin:0 0 6px 0;">${permit.title}</h4>
                <div style="font-size:9px; color:var(--text-secondary); line-height:1.4;">
                    <div>Location: ${permit.location}</div>
                    ${permit.validTill ? `<div>Valid Till: ${permit.validTill}</div>` : ''}
                    <div style="margin-top:4px; font-weight:700; color:var(--text-primary);">Assigned To: ${permit.assignee}</div>
                </div>
            `;

            // Append to appropriate columns
            if (permit.status === "Active") {
                activeCol.appendChild(card);
            } else if (permit.status === "Pending Approval") {
                pendingCol.appendChild(card);
            } else if (permit.status === "Under Review") {
                reviewCol.appendChild(card);
            } else if (permit.status === "Expired" || permit.status === "Rejected") {
                expiredCol.appendChild(card);
            }
        });

        // Set counts
        document.getElementById("count-active").innerText = permits.filter(p => p.status === "Active").length;
        document.getElementById("count-pending").innerText = permits.filter(p => p.status === "Pending Approval").length;
        document.getElementById("count-review").innerText = permits.filter(p => p.status === "Under Review").length;
        document.getElementById("count-expired").innerText = permits.filter(p => p.status === "Expired" || p.status === "Rejected").length;
    }

    // ----------------------------------------------------
    // 4. Countdown Expirations Timer ticks
    // ----------------------------------------------------
    function startCountdownTicks() {
        setInterval(() => {
            // Tick remaining times
            const timer1 = document.getElementById("countdown-timer-1");
            const timer2 = document.getElementById("countdown-timer-2");

            if (timer1) {
                let time = parseInt(timer1.getAttribute("data-seconds")) - 1;
                if (time < 0) time = 0;
                timer1.setAttribute("data-seconds", time);
                timer1.innerText = formatTime(time);
            }

            if (timer2) {
                let time = parseInt(timer2.getAttribute("data-seconds")) - 1;
                if (time < 0) time = 0;
                timer2.setAttribute("data-seconds", time);
                timer2.innerText = formatTime(time);
            }
        }, 1000);
    }

    function formatTime(sec) {
        const hrs = Math.floor(sec / 3600);
        const mins = Math.floor((sec % 3600) / 60);
        const secs = sec % 60;
        const formattedHrs = hrs < 10 ? "0" + hrs : hrs;
        const formattedMins = mins < 10 ? "0" + mins : mins;
        const formattedSecs = secs < 10 ? "0" + secs : secs;
        return `${formattedHrs}:${formattedMins}:${formattedSecs}`;
    }

    // ----------------------------------------------------
    // 5. AI Permit Assistant Chatbot Responses
    // ----------------------------------------------------
    const chatLogs = document.getElementById("chatbot-logs");
    const chatInput = document.getElementById("chatbot-input-field");

    window.sendChatQuery = function (query) {
        const text = query || (chatInput ? chatInput.value : "");
        if (!text.trim() || !chatLogs) return;

        // Append user bubble
        appendBubble(text, "user");
        if (chatInput) chatInput.value = "";

        // Trigger AI thinking reply
        setTimeout(() => {
            const answer = getAIAnswer(text);
            appendBubble(answer, "ai");
        }, 600);
    };

    function appendBubble(content, type) {
        if (!chatLogs) return;
        const bubble = document.createElement("div");
        bubble.className = `chat-message-bubble ${type}`;
        bubble.innerHTML = `
            <div style="width:20px; height:20px; border-radius:50%; background:${type === 'user' ? 'var(--primary)' : '#8b5cf6'}; color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:700; flex-shrink:0;">
                ${type === 'user' ? 'U' : 'AI'}
            </div>
            <div class="chat-bubble-content">
                ${content.replace(/\n/g, "<br>")}
            </div>
        `;
        chatLogs.appendChild(bubble);
        chatLogs.scrollTop = chatLogs.scrollHeight;
    }

    function getAIAnswer(query) {
        const q = query.toLowerCase();
        if (q.includes("high risk")) {
            return "Here are the currently active high-risk permits:\n1. <b>PTW-250517-001</b>: Hot Work in Boiler House C.\n2. <b>PTW-250524-001</b>: Pipeline Area Welding.\nVerify gas test signs before starting.";
        } else if (q.includes("expire") || q.includes("expiring")) {
            return "Two permits expire today:\n1. <b>PTW-250517-001</b>: Hot Work (06:00 PM)\n2. <b>PTW-250517-002</b>: Confined Space (08:00 PM)";
        } else if (q.includes("trend") || q.includes("analysis")) {
            return "Permit volumes are down 15% compared to last week. Overall PPE safety compliance is at <b>96.4%</b>.";
        } else if (q.includes("create") || q.includes("new permit")) {
            return "To create a permit, click the '+ Create Permit' button at the top right of this screen to open the enrollment panel.";
        } else {
            return "I can assist you with searching permits, monitoring expirations, or verifying signoffs. Let me know what you need!";
        }
    }

    // ----------------------------------------------------
    // 6. Create Permit Modal
    // ----------------------------------------------------
    window.openCreatePermitModal = function () {
        const modal = document.getElementById("create-permit-modal");
        if (modal) modal.style.display = "flex";
    };

    window.closeCreatePermitModal = function () {
        const modal = document.getElementById("create-permit-modal");
        if (modal) modal.style.display = "none";
    };

    window.saveNewPermit = function (event) {
        if (event) event.preventDefault();

        const id = document.getElementById("new-permit-id").value;
        const title = document.getElementById("new-permit-title").value;
        const type = document.getElementById("new-permit-type").value;
        const risk = document.getElementById("new-permit-risk").value;
        const assignee = document.getElementById("new-permit-assignee").value;

        if (!id || !title || !assignee) {
            alert("Please complete required fields.");
            return;
        }

        const newObj = {
            id: id,
            type: type,
            title: title,
            location: "Zone A - Compressor Unit",
            status: "Pending Approval",
            risk: risk,
            assignee: assignee
        };

        permits.push(newObj);
        renderKanban();

        // Increment count card
        const countCard = document.getElementById("count-pending-kpi");
        if (countCard) {
            countCard.innerText = parseInt(countCard.innerText) + 1;
        }

        alert(`Permit ${id} successfully created and sent to supervisors for authorization.`);
        closeCreatePermitModal();
    };

    // ----------------------------------------------------
    // 7. Permit Details Modal
    // ----------------------------------------------------
    window.openPermitDetails = function (permit) {
        const modal = document.getElementById("permit-details-modal");
        if (!modal) return;

        document.getElementById("modal-permit-id").innerText = permit.id;
        document.getElementById("modal-permit-title").innerText = permit.title;
        document.getElementById("modal-permit-type").innerText = permit.type;
        document.getElementById("modal-permit-assignee").innerText = permit.assignee;
        document.getElementById("modal-permit-location").innerText = permit.location;
        document.getElementById("modal-permit-status").innerText = permit.status;

        // Signoffs indicators
        const gasBadge = document.getElementById("modal-signoff-gas");
        const safetyBadge = document.getElementById("modal-signoff-safety");

        if (permit.risk === "high") {
            gasBadge.innerText = "Verified (Oxygen 20.9%, LEL 0%)";
            gasBadge.className = "badge badge-success";
            safetyBadge.innerText = "Approved (Safety Supervisor)";
            safetyBadge.className = "badge badge-success";
        } else {
            gasBadge.innerText = "Not Required";
            gasBadge.className = "badge badge-secondary";
            safetyBadge.innerText = "Pending Supervisor Signoff";
            safetyBadge.className = "badge badge-warning";
        }

        modal.style.display = "flex";
    };

    window.closePermitDetails = function () {
        const modal = document.getElementById("permit-details-modal");
        if (modal) modal.style.display = "none";
    };

    window.triggerSignoff = function () {
        alert("Authorization Confirmed: Digital signature and seal applied to work permit file.");
        closePermitDetails();
    };

    // ----------------------------------------------------
    // 8. Chart.js Analytics
    // ----------------------------------------------------
    function initChart() {
        const canvas = document.getElementById("permit-doughnut-chart");
        if (canvas) {
            if (chartInstance) chartInstance.destroy();
            const ctx = canvas.getContext("2d");
            chartInstance = new Chart(ctx, {
                type: "doughnut",
                data: {
                    labels: ["Active", "Pending Approval", "Under Review", "Expired", "Rejected", "Completed"],
                    datasets: [{
                        data: [58, 16, 10, 4, 10, 44],
                        backgroundColor: ["#22c55e", "#f59e0b", "#3b82f6", "#ef4444", "#991b1b", "#64748b"],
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
    }

    // ----------------------------------------------------
    // 9. Initial Execution
    // ----------------------------------------------------
    renderKanban();
    startCountdownTicks();
    initChart();
});
