
let serviceHealthChart = null;
let emailDeliveryChart = null;
let incidentChart = null;

let dashboardLoading = false;

const REFRESH_INTERVAL = 10000;

const chartColors = {
    purple: '#A477FF',
    blue: '#35C9FF',
    lavender: '#C4ADFF',
    green: '#42D6A0',
    red: '#FF668C',
    orange: '#FFBB69',
    grid: 'rgba(170, 155, 230, 0.14)',
    text: '#C4BDDf'
};

async function fetchAPI(url) {
    const response = await fetch(url, {
        cache: 'no-store'
    });

    if (!response.ok) {
        throw new Error(`Request failed: ${url}`);
    }

    return response.json();
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

function getStatusBadge(status) {
    const value = String(status || '').toLowerCase();

    if (['operational', 'delivered', 'resolved'].includes(value)) {
        return `<span class="badge badge-success">${escapeHTML(status)}</span>`;
    }

    if (['down', 'failed', 'open'].includes(value)) {
        return `<span class="badge badge-danger">${escapeHTML(status)}</span>`;
    }

    return `<span class="badge badge-warning">${escapeHTML(status || 'Unknown')}</span>`;
}

// CONVERT TECHNICAL ERRORS INTO USER-FRIENDLY MESSAGES
function getFriendlyIncidentDescription(description) {
    const error = String(description || '').toLowerCase();

    if (
        error.includes('name resolution') ||
        error.includes('failed to resolve') ||
        error.includes('getaddrinfo')
    ) {
        return 'Unable to reach the monitored endpoint. Its hostname could not be resolved.';
    }

    if (
        error.includes('timeout') ||
        error.includes('timed out')
    ) {
        return 'The monitored endpoint did not respond within the allowed time.';
    }

    if (
        error.includes('connection refused') ||
        error.includes('connectionerror') ||
        error.includes('max retries exceeded')
    ) {
        return 'Unable to establish a connection with the monitored endpoint.';
    }

    if (!description) {
        return 'The monitored service experienced an availability issue.';
    }

    return 'A monitoring issue was detected. Check the incident record for technical details.';
}

// COMMON CHART OPTIONS
function getChartDefaults() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
            duration: 500
        },
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    color: chartColors.text,
                    usePointStyle: true,
                    padding: 20,
                    font: {
                        family: 'DM Sans',
                        size: 11
                    }
                }
            }
        }
    };
}

// DOUGHNUT CHART
function createDoughnutChart(canvasId, labels, values, colors) {
    const canvas = document.getElementById(canvasId);

    if (!canvas) return null;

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
            ...getChartDefaults(),
            cutout: '70%'
        }
    });
}

// UPDATE EXISTING DOUGHNUT CHART
function updateChart(existingChart, canvasId, labels, values, colors) {
    if (!existingChart) {
        return createDoughnutChart(
            canvasId,
            labels,
            values,
            colors
        );
    }

    existingChart.data.labels = labels;
    existingChart.data.datasets[0].data = values;
    existingChart.data.datasets[0].backgroundColor = colors;
    existingChart.update('none');

    return existingChart;
}

// INCIDENT BAR CHART
function createIncidentChart(openCount, resolvedCount) {
    const canvas = document.getElementById('incidentChart');

    if (!canvas) return null;

    return new Chart(canvas, {
        type: 'bar',
        data: {
            labels: ['Incidents'],
            datasets: [
                {
                    label: 'Open',
                    data: [openCount],
                    backgroundColor: chartColors.red,
                    borderRadius: 8,
                    barThickness: 35
                },
                {
                    label: 'Resolved',
                    data: [resolvedCount],
                    backgroundColor: chartColors.green,
                    borderRadius: 8,
                    barThickness: 35
                }
            ]
        },
        options: {
            ...getChartDefaults(),
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0,
                        color: chartColors.text
                    },
                    grid: {
                        color: chartColors.grid
                    }
                },
                x: {
                    ticks: {
                        color: chartColors.text
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// INCIDENT EMPTY STATE
function updateIncidentDisplay(openCount, resolvedCount) {
    const canvas = document.getElementById('incidentChart');

    if (!canvas) return;

    const chartContainer = canvas.closest('.chart-container');

    if (!chartContainer) return;

    const card = chartContainer.parentElement;

    let emptyState = card.querySelector('.incident-empty-state');

    if (openCount === 0 && resolvedCount === 0) {
        chartContainer.style.display = 'none';

        if (incidentChart) {
            incidentChart.destroy();
            incidentChart = null;
        }

        if (!emptyState) {
            emptyState = document.createElement('div');
            emptyState.className = 'incident-empty-state';

            emptyState.innerHTML = `
                <div style="
                    width:76px;
                    height:76px;
                    margin:10px auto 18px;
                    border-radius:24px;
                    background:linear-gradient(135deg,#392565,#203e75);
                    border:1px solid rgba(164,119,255,0.25);
                    display:flex;
                    align-items:center;
                    justify-content:center;
                    font-size:32px;
                    box-shadow:0 8px 25px rgba(50,70,180,0.2);
                ">
                    ✨
                </div>

                <h3 style="
                    color:#eeeaff;
                    font-size:16px;
                    margin:0 0 8px;
                ">
                    No incidents to report
                </h3>

                <p style="
                    color:#aaa1cb;
                    font-size:12px;
                    line-height:1.7;
                    max-width:270px;
                    margin:0 auto;
                ">
                    Your monitored email services are running smoothly.
                    Incident analytics will appear here whenever an
                    issue is detected.
                </p>

                <div style="
                    display:inline-flex;
                    align-items:center;
                    gap:7px;
                    margin-top:18px;
                    padding:8px 14px;
                    border-radius:30px;
                    background:rgba(54,214,160,0.13);
                    color:#60e8b5;
                    font-size:11px;
                    font-weight:600;
                ">
                    <span style="
                        width:7px;
                        height:7px;
                        border-radius:50%;
                        background:#42d6a0;
                    "></span>
                    All clear
                </div>
            `;

            chartContainer.insertAdjacentElement('afterend', emptyState);
        }

        emptyState.style.display = 'block';

    } else {
        chartContainer.style.display = 'block';

        if (emptyState) {
            emptyState.remove();
        }

        if (!incidentChart) {
            incidentChart = createIncidentChart(
                openCount,
                resolvedCount
            );
        } else {
            incidentChart.data.datasets[0].data = [openCount];
            incidentChart.data.datasets[1].data = [resolvedCount];
            incidentChart.update('none');
        }
    }
}

// RECENT INCIDENTS
function updateRecentIncidents(incidentList) {
    const container = document.getElementById('recentIncidents');

    if (!container) return;

    if (!Array.isArray(incidentList) || incidentList.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div style="font-size:26px;margin-bottom:10px;">✨</div>
                <strong style="color:#eeeaff;">No recent incidents</strong>
                <p style="font-size:12px;color:#aaa1cb;margin-top:6px;">
                    Your email services are currently running smoothly.
                </p>
            </div>
        `;
        return;
    }

    container.innerHTML = incidentList.slice(0, 5).map(item => `
        <div style="
            padding:13px 0;
            border-bottom:1px solid rgba(143,124,255,0.15);
        ">
            <div style="
                display:flex;
                justify-content:space-between;
                gap:10px;
                align-items:center;
            ">
                <strong style="font-size:12px;color:#eeeaff;">
                    ${escapeHTML(item.title || 'Service Incident')}
                </strong>

                ${getStatusBadge(item.status)}
            </div>

            <p style="
                font-size:11px;
                color:#aaa1cb;
                margin-top:6px;
                line-height:1.6;
            ">
                ${escapeHTML(
                    getFriendlyIncidentDescription(item.description)
                )}
            </p>
        </div>
    `).join('');
}

// MONITORED SERVICES TABLE
function updateServicesTable(services) {
    const table = document.getElementById('servicesTable');

    if (!table) return;

    if (!Array.isArray(services) || services.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="3">No email services added yet.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = services.map(service => `
        <tr>
            <td>
                <strong>${escapeHTML(service.name)}</strong>
            </td>
            <td>${escapeHTML(service.endpoint)}</td>
            <td>${getStatusBadge(service.status)}</td>
        </tr>
    `).join('');
}

// LAST UPDATED INDICATOR
function updateLastUpdated() {
    const indicator = document.getElementById('dashboardLastUpdated');

    if (indicator) {
        indicator.textContent =
            'Last updated: ' + new Date().toLocaleTimeString();
    }
}

// MAIN DASHBOARD LOADER
async function loadDashboard() {
    if (dashboardLoading) return;

    dashboardLoading = true;

    try {
        const [stats, services, incidents] = await Promise.all([
            fetchAPI('/api/dashboard/stats'),
            fetchAPI('/api/services'),
            fetchAPI('/api/incidents')
        ]);

        // STATISTICS
        document.getElementById('totalServices').textContent =
            stats.services?.total ?? 0;

        document.getElementById('operationalServices').textContent =
            stats.services?.operational ?? 0;

        document.getElementById('openIncidents').textContent =
            stats.incidents?.open ?? 0;

        document.getElementById('totalEmails').textContent =
            stats.emails?.total ?? 0;

        // SERVICE HEALTH
        serviceHealthChart = updateChart(
            serviceHealthChart,
            'serviceHealthChart',
            ['Operational', 'Down'],
            [
                stats.services?.operational ?? 0,
                stats.services?.down ?? 0
            ],
            [chartColors.green, chartColors.red]
        );

        // EMAIL DELIVERY
        emailDeliveryChart = updateChart(
            emailDeliveryChart,
            'emailDeliveryChart',
            ['Delivered', 'Failed'],
            [
                stats.emails?.delivered ?? 0,
                stats.emails?.failed ?? 0
            ],
            [chartColors.purple, chartColors.orange]
        );

        // INCIDENT DATA
        const incidentList = Array.isArray(incidents)
            ? incidents
            : incidents.incidents || [];

        const openCount = incidentList.filter(
            item => String(item.status).toLowerCase() === 'open'
        ).length;

        const resolvedCount = incidentList.filter(
            item => String(item.status).toLowerCase() === 'resolved'
        ).length;

        updateIncidentDisplay(openCount, resolvedCount);

        // RECENT INCIDENTS
        updateRecentIncidents(incidentList);

        // MONITORED SERVICES
        const serviceList = Array.isArray(services)
            ? services
            : services.services || [];

        updateServicesTable(serviceList);

        // LAST UPDATED
        updateLastUpdated();

        console.log(
            'PulseMail dashboard refreshed:',
            new Date().toLocaleTimeString()
        );

    } catch (error) {
        console.error('Dashboard loading error:', error);

        const recentContainer = document.getElementById('recentIncidents');

        if (recentContainer) {
            recentContainer.innerHTML = `
                <div class="empty-state">
                    Unable to refresh dashboard data.
                    Please check that the backend is running.
                </div>
            `;
        }

    } finally {
        dashboardLoading = false;
    }
}

// AUTOMATIC DASHBOARD REFRESH
document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();

    setInterval(() => {
        if (!document.hidden) {
            loadDashboard();
        }
    }, REFRESH_INTERVAL);
});
