
let incidentStatusChart = null;
let incidentSeverityChart = null;

const incidentColors = {
    purple: '#A477FF',
    blue: '#35C9FF',
    lavender: '#C4ADFF',
    green: '#42D6A0',
    red: '#FF668C',
    orange: '#FFBB69',
    text: '#C4BDDF'
};

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

function statusBadge(status) {
    const value = String(status || '').toLowerCase();

    if (value === 'resolved') {
        return '<span class="badge badge-success">Resolved</span>';
    }

    return '<span class="badge badge-danger">Open</span>';
}

function severityBadge(severity) {
    const value = String(severity || 'medium').toLowerCase();

    if (value === 'critical' || value === 'high') {
        return `<span class="badge badge-danger">${escapeHTML(severity)}</span>`;
    }

    if (value === 'medium') {
        return `<span class="badge badge-warning">${escapeHTML(severity)}</span>`;
    }

    return `<span class="badge badge-purple">${escapeHTML(severity)}</span>`;
}

// Professional empty state for charts
function showChartEmptyState(canvasId, message) {
    const canvas = document.getElementById(canvasId);

    if (!canvas) return;

    const container = canvas.parentElement;

    if (!container) return;

    container.style.position = 'relative';

    let emptyState = container.querySelector('.incident-chart-empty');

    if (!emptyState) {
        emptyState = document.createElement('div');
        emptyState.className = 'incident-chart-empty';

        emptyState.style.cssText = `
            position: absolute;
            inset: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            padding: 20px;
            color: ${incidentColors.text};
            pointer-events: none;
        `;

        container.appendChild(emptyState);
    }

    emptyState.innerHTML = `
        <div style="
            width: 54px;
            height: 54px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 18px;
            background: rgba(164,119,255,0.13);
            border: 1px solid rgba(164,119,255,0.25);
            font-size: 25px;
            margin-bottom: 14px;
        ">✨</div>

        <strong style="
            color: #E3D9FF;
            font-size: 14px;
            margin-bottom: 7px;
        ">All clear!</strong>

        <span style="
            color: ${incidentColors.text};
            font-size: 12px;
            line-height: 1.6;
            max-width: 230px;
        ">${escapeHTML(message)}</span>
    `;

    canvas.style.display = 'none';
}

// Remove empty state when chart data becomes available
function hideChartEmptyState(canvasId) {
    const canvas = document.getElementById(canvasId);

    if (!canvas) return;

    canvas.style.display = 'block';

    const container = canvas.parentElement;

    const emptyState = container?.querySelector('.incident-chart-empty');

    if (emptyState) {
        emptyState.remove();
    }
}

function createIncidentDoughnut(
    canvasId,
    labels,
    values,
    colors,
    existingChart
) {
    const canvas = document.getElementById(canvasId);

    if (!canvas) return null;

    const total = values.reduce((sum, value) => sum + value, 0);

    if (existingChart) {
        existingChart.destroy();
    }

    if (total === 0) {
        showChartEmptyState(
            canvasId,
            'Incident analytics will appear here when an incident is detected.'
        );

        return null;
    }

    hideChartEmptyState(canvasId);

    return new Chart(canvas, {
        type: 'doughnut',

        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderWidth: 0,
                hoverOffset: 9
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
                        color: incidentColors.text,
                        usePointStyle: true,
                        padding: 20,

                        font: {
                            family: 'DM Sans',
                            size: 11
                        }
                    }
                }
            }
        }
    });
}

async function loadIncidents() {
    const table = document.getElementById('incidentsTable');

    try {
        const response = await fetch('/api/incidents');

        if (!response.ok) {
            throw new Error('Unable to fetch incidents.');
        }

        const result = await response.json();

        const incidents = Array.isArray(result)
            ? result
            : result.incidents || [];

        const open = incidents.filter(
            item => String(item.status || '').toLowerCase() === 'open'
        );

        const resolved = incidents.filter(
            item => String(item.status || '').toLowerCase() === 'resolved'
        );

        const high = incidents.filter(item =>
            ['high', 'critical'].includes(
                String(item.severity || '').toLowerCase()
            )
        );

        document.getElementById('totalIncidents').textContent =
            incidents.length;

        document.getElementById('openIncidentsCount').textContent =
            open.length;

        document.getElementById('resolvedIncidents').textContent =
            resolved.length;

        document.getElementById('highSeverity').textContent =
            high.length;

        // Incident Status Distribution
        incidentStatusChart = createIncidentDoughnut(
            'incidentStatusChart',
            ['Open', 'Resolved'],
            [open.length, resolved.length],
            [incidentColors.red, incidentColors.green],
            incidentStatusChart
        );

        // Incident Severity Distribution
        const severityCounts = {
            Critical: 0,
            High: 0,
            Medium: 0,
            Low: 0
        };

        incidents.forEach(item => {
            const severity = String(
                item.severity || 'medium'
            ).toLowerCase();

            const key = severity.charAt(0).toUpperCase()
                + severity.slice(1);

            if (
                Object.prototype.hasOwnProperty.call(
                    severityCounts,
                    key
                )
            ) {
                severityCounts[key]++;
            } else {
                severityCounts.Medium++;
            }
        });

        incidentSeverityChart = createIncidentDoughnut(
            'incidentSeverityChart',
            Object.keys(severityCounts),
            Object.values(severityCounts),
            [
                incidentColors.red,
                incidentColors.orange,
                incidentColors.purple,
                incidentColors.blue
            ],
            incidentSeverityChart
        );

        // Incident Table
        if (table) {
            if (incidents.length === 0) {
                table.innerHTML = `
                    <tr>
                        <td colspan="6" style="
                            text-align: center;
                            padding: 25px;
                            color: ${incidentColors.text};
                        ">
                            ✨ No incidents recorded yet.
                            Your services are running smoothly.
                        </td>
                    </tr>
                `;
            } else {
                table.innerHTML = incidents.map(item => `
                    <tr>
                        <td>
                            <strong>
                                ${escapeHTML(item.title || 'Service Incident')}
                            </strong>
                        </td>

                        <td>
                            ${escapeHTML(
                                item.service_name ||
                                item.service?.name ||
                                'Email Service'
                            )}
                        </td>

                        <td>${severityBadge(item.severity)}</td>

                        <td>${statusBadge(item.status)}</td>

                        <td>${escapeHTML(item.started_at || '—')}</td>

                        <td>
                            ${
                                String(item.status || '').toLowerCase() === 'open'
                                ? `<button class="btn btn-secondary"
                                    onclick="resolveIncident(${Number(item.id)}, this)">
                                    Resolve
                                   </button>`
                                : '<span style="color:#C4BDDF;font-size:11px;">Completed</span>'
                            }
                        </td>
                    </tr>
                `).join('');
            }
        }

    } catch (error) {
        console.error('Incident loading error:', error);

        if (table) {
            table.innerHTML = `
                <tr>
                    <td colspan="6">
                        Unable to load incidents. Check the backend.
                    </td>
                </tr>
            `;
        }
    }
}

async function resolveIncident(incidentId, button) {
    button.disabled = true;
    button.textContent = 'Resolving...';

    try {
        const response = await fetch(
            `/api/incidents/${incidentId}/resolve`,
            { method: 'PUT' }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error ||
                result.message ||
                'Unable to resolve incident.'
            );
        }

        await loadIncidents();

        alert('Incident resolved successfully!');

    } catch (error) {
        alert(error.message);

        button.disabled = false;
        button.textContent = 'Resolve';
    }
}

document.addEventListener('DOMContentLoaded', loadIncidents);
