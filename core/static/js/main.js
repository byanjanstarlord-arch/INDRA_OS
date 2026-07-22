/**
 * INDRA OS - Main JavaScript Controller
 * Brand Inspiration: Siemens, Stripe, Apple
 */

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Navigation active states dynamically if not handled by Django
    initNavigation();
    
    // Initialize Notification Center listeners
    initNotifications();

    // Log startup
    console.log("INDRA OS Core Runtime Client started successfully.");
});

/**
 * Handles highlight active state for sidebar links
 */
function initNavigation() {
    const currentPath = window.location.pathname;
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        const href = item.getAttribute('href');
        if (href === currentPath) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

/**
 * Notification Center controller
 */
function initNotifications() {
    const bellBtn = document.querySelector('.notification-bell');
    if (bellBtn) {
        bellBtn.addEventListener('click', () => {
            showToast('System Status', 'All services operating within normal parameters.', 'info');
        });
    }
}

/**
 * Dynamic Toast Notification Creator
 * @param {string} title - The title of the alert
 * @param {string} message - The body message
 * @param {string} type - 'info', 'success', 'warning', 'danger'
 */
function showToast(title, message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Type visual styling classes
    let color = 'var(--primary)';
    if (type === 'success') color = 'var(--success)';
    if (type === 'warning') color = 'var(--warning)';
    if (type === 'danger') color = 'var(--danger)';

    toast.style.borderLeft = `4px solid ${color}`;

    toast.innerHTML = `
        <div style="flex: 1;">
            <div style="font-size: 0.85rem; font-weight: 600; color: var(--text-primary);">${title}</div>
            <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 2px;">${message}</div>
        </div>
        <button style="background: none; border: none; font-size: 1rem; color: var(--text-muted); cursor: pointer;" onclick="this.parentElement.remove()">×</button>
    `;

    container.appendChild(toast);

    // Auto-remove toast after 5 seconds
    setTimeout(() => {
        toast.remove();
    }, 5000);
}
