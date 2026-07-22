/**
 * INDRA OS - Incident Center Orchestration Script
 */

document.addEventListener("DOMContentLoaded", function () {

    // ─── 1. State Data ─────────────────────────────────
    const incidents = [
        { id: "INC-250517-001", title: "Fire in Turbine Area", location: "Turbine Area - Zone B", severity: "Critical", status: "Open", time: "May 24, 10:24 AM", assignee: "Ramesh Yadav", sla: "15m" },
        { id: "INC-250517-002", title: "Gas Leak Detected", location: "Pipeline Line 12B - Zone C", severity: "Critical", status: "In Progress", time: "May 24, 09:58 AM", assignee: "Suresh Patel", sla: "22m" },
        { id: "INC-250517-003", title: "High Temperature Alarm", location: "Boiler House - Zone C", severity: "High", status: "In Progress", time: "May 24, 08:32 AM", assignee: "Imran Khan", sla: "35m" },
        { id: "INC-250517-004", title: "Electrical Short Circuit", location: "Substation - Zone A", severity: "High", status: "Open", time: "May 24, 09:10 AM", assignee: "Vikram Singh", sla: "20m" },
        { id: "INC-250517-005", title: "Oil Spill Detected", location: "Storage Tank - Zone D", severity: "Medium", status: "Investigating", time: "May 24, 08:55 AM", assignee: "Neha Verma", sla: "1h 05m" }
    ];

    let severityChart = null;
    let slaChart = null;
    let responseChart = null;

    // ─── 2. Tab Navigation ─────────────────────────────
    window.setIncidentTab = function (tab, btn) {
        document.querySelectorAll(".inc-tab-btn").forEach(b => b.classList.remove("active"));
        if (btn) btn.classList.add("active");

        document.querySelectorAll(".inc-view-panel").forEach(p => p.style.display = "none");
        const panel = document.getElementById("inc-view-" + tab);
        if (panel) panel.style.display = "block";

        if (tab === "overview") {
            setTimeout(() => {
                initSeverityChart();
                initSLAChart();
                initResponseChart();
            }, 50);
        }
    };

    // ─── 3. Severity Doughnut Chart ────────────────────
    function initSeverityChart() {
        const canvas = document.getElementById("severity-doughnut");
        if (!canvas) return;
        if (severityChart) severityChart.destroy();
        severityChart = new Chart(canvas.getContext("2d"), {
            type: "doughnut",
            data: {
                labels: ["Critical", "High", "Medium", "Low", "Info"],
                datasets: [{
                    data: [7, 26, 34, 14, 6],
                    backgroundColor: ["#dc2626", "#ea580c", "#eab308", "#16a34a", "#3b82f6"],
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

    // ─── 4. SLA Compliance Doughnut ────────────────────
    function initSLAChart() {
        const canvas = document.getElementById("sla-doughnut");
        if (!canvas) return;
        if (slaChart) slaChart.destroy();
        slaChart = new Chart(canvas.getContext("2d"), {
            type: "doughnut",
            data: {
                labels: ["On Time", "At Risk", "Breached"],
                datasets: [{
                    data: [71, 10, 6],
                    backgroundColor: ["#16a34a", "#f59e0b", "#dc2626"],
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

    // ─── 5. Response Time Line Chart ───────────────────
    function initResponseChart() {
        const canvas = document.getElementById("response-line-chart");
        if (!canvas) return;
        if (responseChart) responseChart.destroy();
        responseChart = new Chart(canvas.getContext("2d"), {
            type: "line",
            data: {
                labels: ["May 17", "May 18", "May 19", "May 20", "May 21", "May 22", "May 23", "May 24"],
                datasets: [{
                    label: "Avg Response (min)",
                    data: [22, 28, 35, 30, 18, 25, 20, 18],
                    borderColor: "#3b82f6",
                    borderWidth: 2,
                    tension: 0.35,
                    fill: true,
                    backgroundColor: "rgba(59,130,246,0.08)",
                    pointRadius: 3,
                    pointBackgroundColor: "#3b82f6"
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { display: false }, ticks: { color: "var(--text-muted)", font: { size: 8 } } },
                    y: { ticks: { color: "var(--text-muted)", font: { size: 8 }, callback: v => v + "m" }, grid: { color: "#f1f5f9" } }
                }
            }
        });
    }

    // ─── 6. Heatmap Pin Clicks ─────────────────────────
    window.showPinDetail = function (title, location, severity) {
        alert(`Incident Alert:\n${title}\nLocation: ${location}\nSeverity: ${severity}`);
    };

    // ─── 7. Incident Details Modal ─────────────────────
    window.openIncidentModal = function (idx) {
        const inc = incidents[idx] || incidents[0];
        const modal = document.getElementById("incident-detail-modal");
        if (!modal) return;

        document.getElementById("inc-modal-id").innerText = inc.id;
        document.getElementById("inc-modal-title").innerText = inc.title;
        document.getElementById("inc-modal-location").innerText = inc.location;
        document.getElementById("inc-modal-severity").innerText = inc.severity;
        document.getElementById("inc-modal-status").innerText = inc.status;
        document.getElementById("inc-modal-time").innerText = inc.time;
        document.getElementById("inc-modal-assignee").innerText = inc.assignee;

        const sevEl = document.getElementById("inc-modal-severity");
        sevEl.className = "badge";
        if (inc.severity === "Critical") sevEl.classList.add("badge-error");
        else if (inc.severity === "High") sevEl.classList.add("badge-warning");
        else sevEl.classList.add("badge-info");

        modal.style.display = "flex";
    };

    window.closeIncidentModal = function () {
        const modal = document.getElementById("incident-detail-modal");
        if (modal) modal.style.display = "none";
    };

    // ─── 8. Report New Incident Modal ──────────────────
    window.openReportModal = function () {
        const modal = document.getElementById("report-incident-modal");
        if (modal) modal.style.display = "flex";
    };

    window.closeReportModal = function () {
        const modal = document.getElementById("report-incident-modal");
        if (modal) modal.style.display = "none";
    };

    window.submitNewIncident = function (event) {
        if (event) event.preventDefault();
        const title = document.getElementById("rpt-inc-title").value;
        const location = document.getElementById("rpt-inc-location").value;
        const severity = document.getElementById("rpt-inc-severity").value;

        if (!title || !location) {
            alert("Please fill in all required fields.");
            return;
        }

        alert(`Incident reported successfully:\n"${title}" at ${location}\nSeverity: ${severity}\n\nAssigned to the next available safety officer.`);
        closeReportModal();
    };

    // ─── 9. Quick Actions ──────────────────────────────
    window.quickAction = function (action) {
        const messages = {
            "report": "Opening new incident report form...",
            "investigate": "Creating investigation worksheet...",
            "broadcast": "Broadcasting emergency alert to all zones...",
            "generate": "Generating incident summary report (PDF)..."
        };
        if (action === "report") {
            openReportModal();
        } else {
            alert(messages[action] || "Action triggered.");
        }
    };

    // ─── 10. Init ──────────────────────────────────────
    initSeverityChart();
    initSLAChart();
    initResponseChart();
});
