
let alertChartInstance = null;

function escapeAlertHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

async function loadAlerts() {
    const table = document.getElementById('alertsTable');

    try {
        const response = await fetch('/api/alerts');

        if (!response.ok) {
            throw new Error('Unable to fetch alerts.');
        }

        const result = await response.json();
        const alerts = Array.isArray(result) ? result : result.alerts || [];

        const unread = alerts.filter(alert => !alert.is_read);
        const read = alerts.filter(alert => alert.is_read);

        const incidentCount = alerts.filter(alert =>
            String(alert.alert_type || '').toLowerCase().includes('incident')
        ).length;

        document.getElementById('totalAlerts').textContent = alerts.length;
        document.getElementById('unreadAlerts').textContent = unread.length;
        document.getElementById('readAlerts').textContent = read.length;
        document.getElementById('incidentAlerts').textContent = incidentCount;

        document.getElementById('unreadOverview').textContent = unread.length;
        document.getElementById('readOverview').textContent = read.length;

        const canvas = document.getElementById('alertChart');

        if (canvas && typeof Chart !== 'undefined') {
            if (alertChartInstance) {
                alertChartInstance.destroy();
            }

            alertChartInstance = new Chart(canvas, {
                type: 'doughnut',
                data: {
                    labels: ['Unread', 'Read'],
                    datasets: [{
                        data: [unread.length, read.length],
                        backgroundColor: ['#a88de8', '#65c6a0'],
                        borderWidth: 0,
                        hoverOffset: 10
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '68%',
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                usePointStyle: true,
                                padding: 20
                            }
                        }
                    }
                }
            });
        }

        if (alerts.length === 0) {
            table.innerHTML = '<tr><td colspan="5">No notifications available yet.</td></tr>';
            return;
        }

        table.innerHTML = alerts.map(alert => `
            <tr>
                <td>
                    <strong>${escapeAlertHTML(alert.message || 'System notification')}</strong>
                </td>
                <td>${escapeAlertHTML(alert.alert_type || 'General')}</td>
                <td>${escapeAlertHTML(alert.created_at || '—')}</td>
                <td>
                    ${alert.is_read
                        ? '<span class="badge badge-success">Read</span>'
                        : '<span class="badge badge-warning">Unread</span>'}
                </td>
                <td>
                    ${!alert.is_read
                        ? `<button class="btn btn-secondary"
                            onclick="markAlertRead(${Number(alert.id)}, this)">
                            Mark as Read
                           </button>`
                        : '<span style="color:#8b829c;font-size:11px;">Completed</span>'}
                </td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('Alert loading error:', error);
        table.innerHTML = '<tr><td colspan="5">Unable to load alerts. Check the backend.</td></tr>';
    }
}

async function markAlertRead(alertId, button) {
    button.disabled = true;
    button.textContent = 'Updating...';

    try {
        const response = await fetch(`/api/alerts/${alertId}/read`, {
            method: 'PUT'
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || result.message || 'Unable to update alert.');
        }

        await loadAlerts();
        alert('Alert marked as read!');

    } catch (error) {
        alert(error.message);
        button.disabled = false;
        button.textContent = 'Mark as Read';
    }
}

document.addEventListener('DOMContentLoaded', loadAlerts);
