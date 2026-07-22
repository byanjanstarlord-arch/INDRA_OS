// INDRA OS - AI Command Center Page Logic

// Map suggested prompts to context-rich mock replies
const predefinedReplies = {
    "evidence": {
        user: "Show me more evidence",
        reply: `Here is the detailed historical evidence telemetry for Boiler House Zone C leading up to the 10:24 AM warning threshold:
        <div style="margin-top:12px; overflow-x:auto;">
            <table style="width:100%; border-collapse:collapse; font-size:11px; text-align:left;">
                <thead>
                    <tr style="border-bottom:1.5px solid var(--border); color:var(--text-muted); font-weight:700;">
                        <th style="padding:6px 4px;">Time</th>
                        <th style="padding:6px 4px;">Methane (CH4)</th>
                        <th style="padding:6px 4px;">Temp</th>
                        <th style="padding:6px 4px;">Pressure</th>
                        <th style="padding:6px 4px;">Status</th>
                    </tr>
                </thead>
                <tbody>
                    <tr style="border-bottom:1px solid rgba(0,0,0,0.03);">
                        <td style="padding:6px 4px;">10:09 AM</td>
                        <td style="padding:6px 4px; color:var(--text-primary);">880 PPM</td>
                        <td style="padding:6px 4px;">60.4 °C</td>
                        <td style="padding:6px 4px;">8.2 Bar</td>
                        <td style="padding:6px 4px; color:var(--success); font-weight:700;">Normal</td>
                    </tr>
                    <tr style="border-bottom:1px solid rgba(0,0,0,0.03);">
                        <td style="padding:6px 4px;">10:15 AM</td>
                        <td style="padding:6px 4px; color:var(--warning); font-weight:700;">1050 PPM</td>
                        <td style="padding:6px 4px;">64.2 °C</td>
                        <td style="padding:6px 4px;">8.4 Bar</td>
                        <td style="padding:6px 4px; color:var(--warning); font-weight:700;">Alert</td>
                    </tr>
                    <tr style="border-bottom:1px solid rgba(0,0,0,0.03);">
                        <td style="padding:6px 4px;">10:24 AM</td>
                        <td style="padding:6px 4px; color:var(--danger); font-weight:700;">1200 PPM</td>
                        <td style="padding:6px 4px; color:var(--danger); font-weight:700;">68.0 °C</td>
                        <td style="padding:6px 4px;">8.6 Bar</td>
                        <td style="padding:6px 4px; color:var(--danger); font-weight:700;">Critical</td>
                    </tr>
                </tbody>
            </table>
        </div>
        <p style="margin-top:10px; font-size:11px; color:var(--text-secondary);">Methane concentration has risen by <strong>36%</strong> within the last 15 minutes, correlating with thermal expansions on the Boiler B-202 seals.</p>`
    },
    "ignore": {
        user: "What if we ignore this?",
        reply: `<div style="padding:10px; background:rgba(220,38,38,0.04); border-left:3px solid var(--danger); border-radius:4px; font-size:12px;">
            <strong style="color:var(--danger);">CRITICAL SAFETY WARNING:</strong>
            <p style="margin:4px 0 0 0; color:var(--text-secondary); line-height:1.5;">Ignoring this alert carries an extremely high risk of catastrophic failure:
                <br>1. <strong>Explosion Hazard:</strong> Methane at 1200 PPM is within ignitable pocket thresholds. Under an active Hot Work permit (open flames/welding), a spark will trigger a flash explosion.
                <br>2. <strong>Thermal Runaway:</strong> Boiler B-202 seal breakdown will accelerate. Overpressure explosion limits will be breached within 18 minutes.
                <br>3. <strong>Casualty Risk:</strong> 3 workers are currently inside the confined space of Zone C. Immediate evacuation is mandatory.
            </p>
        </div>`
    },
    "workflow": {
        user: "Start emergency workflow",
        reply: `<strong>EMERGENCY WORKFLOW INITIATED:</strong>
        <ul style="margin:6px 0 0 0; padding-left:18px; font-size:11px; color:var(--text-secondary); display:flex; flex-direction:column; gap:4px;">
            <li><span style="color:var(--danger); font-weight:700;">● Evacuation Alarms:</span> Triggered sirens in Boiler House Zone C.</li>
            <li><span style="color:var(--warning); font-weight:700;">● Safety Valves:</span> Dispatched command to lock Gas Line GV-101.</li>
            <li><span style="color:var(--primary); font-weight:700;">● First Responders:</span> Broadcasted incident alerts to Safety Teams.</li>
        </ul>
        <p style="margin-top:10px; font-size:11px; color:var(--danger); font-weight:700;">Please verify all workers have cleared the zone immediately.</p>`
    },
    "report": {
        user: "Summarize in report",
        reply: `<strong>INCIDENT REPORT DRAFT</strong>
        <div style="background:var(--surface-hover); border:1px solid var(--border); border-radius:6px; padding:10px; font-size:11px; margin-top:8px; line-height:1.5;">
            <strong>Incident Location:</strong> Boiler House - Zone C<br>
            <strong>Trigger Time:</strong> 10:24 AM (July 20, 2026)<br>
            <strong>Telemetry Stats:</strong> Methane: 1200 PPM (High), Temp: 68°C, Pressure: 8.6 Bar<br>
            <strong>Active Threats:</strong> Active Hot Work permit (#HWP-7823), 3 workers inside zone.<br>
            <strong>Actions Taken:</strong> Suggested evacuation, gas line shut-off scheduled, permit suspension pending approval.<br>
            <strong>Confidence Score:</strong> 87% data reliability.
        </div>
        <p style="margin-top:8px; font-size:11px; color:var(--primary); font-weight:700;">Draft has been logged to the <strong>Reports</strong> database.</p>`
    }
};

const msgBox = document.getElementById('chat-scroll-container');
const chatTextarea = document.getElementById('chat-textarea-input');
const typingIndicator = document.getElementById('chat-typing-indicator');

function scrollToBottom() {
    if (msgBox) {
        msgBox.scrollTop = msgBox.scrollHeight;
    }
}

// Clear input field and handle text height auto-resize
if (chatTextarea) {
    chatTextarea.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendCustomMessage();
        }
    });
}

// Function to handle suggested prompt triggers
function triggerPredefinedPrompt(key) {
    const data = predefinedReplies[key];
    if (!data) return;

    appendUserMessage(data.user);
    showTypingIndicator();

    setTimeout(() => {
        hideTypingIndicator();
        appendAIMessage(data.reply);
        
        // Custom trigger for evacuation alarms screen
        if (key === 'workflow') {
            triggerEvacuationAlarmScreen();
        }
    }, 1200);
}

// Function to send custom messages
function sendCustomMessage() {
    if (!chatTextarea) return;
    const text = chatTextarea.value.trim();
    if (!text) return;

    chatTextarea.value = '';
    appendUserMessage(text);
    showTypingIndicator();

    // Perform AJAX query to Django Safety Assistant backend
    fetch('/ai-assistant/chat/', {
        method: 'POST',
        body: JSON.stringify({ message: text }),
        headers: {
            'X-CSRFToken': getCookie('csrftoken'),
            'Content-Type': 'application/json'
        }
    })
    .then(res => res.json())
    .then(res => {
        hideTypingIndicator();
        if (res.status === 'success') {
            appendAIMessage(res.response);
        } else {
            appendAIMessage(`<span style="color:var(--danger);">Error: ${res.message || 'Could not fetch response.'}</span>`);
        }
    })
    .catch(err => {
        hideTypingIndicator();
        appendAIMessage(`<span style="color:var(--danger);">Failed to contact Safety Copilot. Ensure the local server is reachable.</span>`);
    });
}

// Helper to append message bubbles
function appendUserMessage(text) {
    // Hide initial welcome layout if present
    const welcome = document.getElementById('initial-welcome-block');
    if (welcome) welcome.style.display = 'none';

    const div = document.createElement('div');
    div.className = 'chat-bubble-user';
    
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    div.innerHTML = `
        <div>${text}</div>
        <div style="text-align:right; font-size:9px; color:var(--text-muted); font-weight:600; margin-top:4px;">
            ${timeStr} <i data-lucide="check-check" style="width:10px;height:10px;display:inline-block;vertical-align:middle;color:var(--primary);"></i>
        </div>
    `;
    
    msgBox.insertBefore(div, typingIndicator);
    lucide.createIcons();
    scrollToBottom();
}

function appendAIMessage(htmlContent) {
    const div = document.createElement('div');
    div.className = 'chat-bubble-ai';
    
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    div.innerHTML = `
        <div class="ai-header">
            <div class="ai-brand">
                <i data-lucide="sparkles" style="width:14px;height:14px;color:var(--primary);"></i>
                <span>INDRA AI</span>
            </div>
            <span style="font-size:10px; color:var(--text-muted); font-weight:600;">${timeStr}</span>
        </div>
        <div>${htmlContent}</div>
    `;
    
    msgBox.insertBefore(div, typingIndicator);
    lucide.createIcons();
    scrollToBottom();
}

function showTypingIndicator() {
    if (typingIndicator) {
        typingIndicator.style.display = 'block';
        scrollToBottom();
    }
}

function hideTypingIndicator() {
    if (typingIndicator) {
        typingIndicator.style.display = 'none';
    }
}

// --- Right side Tab Navigation ---
function switchCommandTab(tabId) {
    // Toggle active state on buttons
    const buttons = document.querySelectorAll('.tab-navigation-btn');
    buttons.forEach(btn => {
        if (btn.getAttribute('onclick').includes(tabId)) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Hide all tabs
    const tabs = document.querySelectorAll('.command-tab-content');
    tabs.forEach(tab => {
        tab.style.display = 'none';
    });

    // Show selected tab
    const activeTab = document.getElementById('tab-content-' + tabId);
    if (activeTab) {
        activeTab.style.display = 'block';
    }
}

// --- Bottom Recommended Actions Handlers ---
function triggerEvacuationAlarmScreen() {
    // Check if alarm screen is already present
    if (document.getElementById('evacuation-alarm-overlay')) return;

    const overlay = document.createElement('div');
    overlay.className = 'alarm-overlay';
    overlay.id = 'evacuation-alarm-overlay';
    overlay.innerHTML = `
        <i data-lucide="alert-triangle" style="width: 72px; height: 72px; color: white; margin-bottom: 24px; animation: bounce 1s infinite;"></i>
        <h1 style="font-size: 32px; font-weight: 900; letter-spacing: 0.1em; text-transform: uppercase; margin: 0 0 10px 0;">Evacuation Alarm Active</h1>
        <p style="font-size: 16px; font-weight: 700; margin: 0 0 30px 0; color: rgba(255,255,255,0.85);">BOILER HOUSE - ZONE C EVACUATION IN PROGRESS</p>
        <button class="btn btn-secondary" onclick="dismissAlarmScreen()" style="background:#ffffff; color:var(--danger); border:none; padding:12px 24px; font-weight:800; font-size:13px; border-radius:8px;">
            Mute & Close Alarm
        </button>
    `;
    document.body.appendChild(overlay);
    lucide.createIcons();
}

function dismissAlarmScreen() {
    const overlay = document.getElementById('evacuation-alarm-overlay');
    if (overlay) {
        overlay.remove();
        showNotification('info', 'Evacuation alarms muted. Monitoring continues.');
    }
}

function suspendHotWorkPermit() {
    showNotification('warning', 'Permit #HWP-7823 has been suspended. Supervisors notified.');
    // Append to chat
    appendAIMessage(`<strong>SAFETY COMPLIANCE LOGGED:</strong><br>Permit #HWP-7823 suspended immediately. Hot work tools powered down in Zone C.`);
}

function activateVentilationSystem() {
    showNotification('info', 'Activating ventilation system blowers in Zone C...');
    setTimeout(() => {
        showNotification('success', 'Ventilation system active. Gas extraction rate: 4,500 CFM.');
        appendAIMessage(`<strong>VENTILATION ACTION SUCCESS:</strong><br>Auxiliary ventilation fans activated in Boiler House - Zone C. Methane levels predicted to decrease by 25% within 10 minutes.`);
    }, 1500);
}

function configurePollingRate() {
    showNotification('info', 'Sensor polling rate set to 30 seconds.');
}

function dispatchResponseTeam() {
    showNotification('success', 'Emergency Response Team dispatched to Boiler House Zone C.');
}

// Reset conversation
function startNewConversation() {
    // Clear chat bubbles except typing indicator
    const bubbles = msgBox.querySelectorAll('.chat-bubble-user, .chat-bubble-ai');
    bubbles.forEach(b => b.remove());
    
    // Show welcome block
    const welcome = document.getElementById('initial-welcome-block');
    if (welcome) welcome.style.display = 'flex';
    
    showNotification('info', 'New conversation started.');
}

// Fetch CSRF Token
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// Load initial scroll
document.addEventListener('DOMContentLoaded', () => {
    scrollToBottom();
});
