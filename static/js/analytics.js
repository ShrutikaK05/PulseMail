
let analyticsCharts = {};
let analyticsLoading = false;

const ANALYTICS_REFRESH_INTERVAL = 15000;

const analyticsColors = {
    purple: '#A477FF',
    blue: '#35C9FF',
    lavender: '#C4ADFF',
    green: '#42D6A0',
    red: '#FF668C',
    orange: '#FFBB69',
    text: '#C4BDDF',
    grid: 'rgba(170,155,230,0.14)'
};

async function fetchAnalyticsData(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Unable to load ${url}`);
    }

    return response.json();
}

function removeAnalyticsEmptyState(canvasId) {
    const canvas = document.getElementById(canvasId);
    const container = canvas?.closest('.chart-container');

    const emptyState = container?.querySelector('.analytics-empty-state');

    if (emptyState) emptyState.remove();

    if (canvas) canvas.style.display = 'block';
}

// CREATE ANALYTICS CHARTS
function createAnalyticsChart(canvasId, type, labels, values, colors) {
    const canvas = document.getElementById(canvasId);

    if (!canvas || typeof Chart === 'undefined') return;

    const container = canvas.closest('.chart-container');

    if (analyticsCharts[canvasId]) {
        analyticsCharts[canvasId].destroy();
        analyticsCharts[canvasId] = null;
    }

    removeAnalyticsEmptyState(canvasId);

    if (container) {
        container.style.display = 'block';
        container.style.minHeight = '260px';
    }

    analyticsCharts[canvasId] = new Chart(canvas, {
        type,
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
            cutout: type === 'doughnut' ? '68%' : undefined,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: analyticsColors.text,
                        usePointStyle: true,
                        padding: 18,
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

// EMPTY STATE
function showAnalyticsEmptyState(canvasId, icon, heading, description) {
    const canvas = document.getElementById(canvasId);

    if (!canvas) return;

    const container = canvas.closest('.chart-container');

    if (!container) return;

    if (analyticsCharts[canvasId]) {
        analyticsCharts[canvasId].destroy();
        analyticsCharts[canvasId] = null;
    }

    canvas.style.display = 'none';

    container.style.display = 'flex';
    container.style.alignItems = 'center';
    container.style.justifyContent = 'center';
    container.style.minHeight = '260px';
    container.style.position = 'relative';

    let emptyState = container.querySelector('.analytics-empty-state');

    if (!emptyState) {
        emptyState = document.createElement('div');
        emptyState.className = 'analytics-empty-state';
        container.appendChild(emptyState);
    }

    emptyState.innerHTML = `
        <div style="text-align:center;max-width:300px;padding:25px 15px;">
            <div style="
                width:58px;height:58px;margin:0 auto 15px;
                display:flex;align-items:center;justify-content:center;
                border-radius:18px;
                background:rgba(164,119,255,0.14);
                border:1px solid rgba(164,119,255,0.25);
                font-size:27px;
            ">${icon}</div>

            <h3 style="
                color:#E3D9FF;font-size:16px;font-weight:700;
                margin-bottom:9px;
            ">${heading}</h3>

            <p style="
                color:#C4BDDF;font-size:12px;
                line-height:1.8;margin:0;
            ">${description}</p>
        </div>
    `;
}

// MONITORING PERFORMANCE INSIGHTS
function updateMonitoringInsights(monitoringResult, monitoringRecords) {
    const averageTime = Number(
        monitoringResult.average_response_time || 0
    );

    const fastestTime = Number(
        monitoringResult.fastest_response_time || 0
    );

    const slowestTime = Number(
        monitoringResult.slowest_response_time || 0
    );

    const totalChecks = Number(
        monitoringResult.total_checks ?? monitoringRecords.length
    );

    document.getElementById('averageResponseTime').textContent =
        `${averageTime.toFixed(2)} ms`;

    document.getElementById('fastestResponseTime').textContent =
        `${fastestTime.toFixed(2)} ms`;

    document.getElementById('slowestResponseTime').textContent =
        `${slowestTime.toFixed(2)} ms`;

    document.getElementById('totalMonitoringChecks').textContent =
        totalChecks;
}

// RESPONSE TIME LINE CHART
function createResponseTimeChart(records) {
    const canvas = document.getElementById('responseTimeChart');
    const message = document.getElementById('responseTimeMessage');

    if (!canvas) return;

    const container = canvas.closest('.chart-container');

    if (analyticsCharts.responseTimeChart) {
        analyticsCharts.responseTimeChart.destroy();
        analyticsCharts.responseTimeChart = null;
    }

    const validRecords = records.filter(item =>
        item.response_time !== null &&
        item.response_time !== undefined &&
        Number.isFinite(Number(item.response_time))
    );

    if (validRecords.length === 0) {
        showAnalyticsEmptyState(
            'responseTimeChart',
            '⏱️',
            'No monitoring history yet',
            'Run a service health check to start collecting real response-time measurements.'
        );

        if (message) {
            message.textContent = 'Waiting for monitoring measurements.';
        }

        return;
    }

    removeAnalyticsEmptyState('responseTimeChart');

    if (container) {
        container.style.display = 'block';
        container.style.minHeight = '260px';
    }

    if (message) {
        message.textContent =
            `${validRecords.length} real monitoring measurements displayed.`;
    }

    const labels = validRecords.map(item => {
        if (!item.checked_at) return 'Unknown';

        return new Date(item.checked_at).toLocaleString([], {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    });

    const values = validRecords.map(item =>
        Number(item.response_time)
    );

    analyticsCharts.responseTimeChart = new Chart(canvas, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Response Time (ms)',
                data: values,
                borderColor: analyticsColors.blue,
                backgroundColor: 'rgba(53,201,255,0.12)',
                fill: true,
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 7,
                pointBackgroundColor: analyticsColors.purple
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: 'index'
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        color: analyticsColors.text
                    }
                },
                tooltip: {
                    callbacks: {
                        label: context =>
                            `Response Time: ${context.parsed.y} ms`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Milliseconds (ms)',
                        color: analyticsColors.text
                    },
                    ticks: {
                        color: analyticsColors.text
                    },
                    grid: {
                        color: analyticsColors.grid
                    }
                },
                x: {
                    ticks: {
                        color: analyticsColors.text
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// MAIN ANALYTICS LOADER
async function loadAnalytics() {
    if (analyticsLoading) return;

    analyticsLoading = true;

    try {
        const [
            stats,
            servicesResult,
            incidentsResult,
            simulationsResult,
            monitoringResult
        ] = await Promise.all([
            fetchAnalyticsData('/api/dashboard/stats'),
            fetchAnalyticsData('/api/services'),
            fetchAnalyticsData('/api/incidents'),
            fetchAnalyticsData('/api/email-simulations'),
            fetchAnalyticsData('/api/monitoring/history')
        ]);

        const services = Array.isArray(servicesResult)
            ? servicesResult
            : servicesResult.services || [];

        const incidents = Array.isArray(incidentsResult)
            ? incidentsResult
            : incidentsResult.incidents || [];

        const simulations = Array.isArray(simulationsResult)
            ? simulationsResult
            : simulationsResult.simulations || [];

        const monitoringRecords = monitoringResult.checks || [];

        // MONITORING PERFORMANCE INSIGHTS
        updateMonitoringInsights(monitoringResult, monitoringRecords);

        // SERVICE ANALYSIS
        const operational = services.filter(item =>
            String(item.status || '').toLowerCase() === 'operational'
        );

        const down = services.filter(item =>
            String(item.status || '').toLowerCase() !== 'operational'
        );

        // INCIDENT ANALYSIS
        const openIncidents = incidents.filter(item =>
            String(item.status || '').toLowerCase() === 'open'
        );

        const resolvedIncidents = incidents.filter(item =>
            String(item.status || '').toLowerCase() === 'resolved'
        );

        // EMAIL DELIVERY ANALYSIS
        const delivered = simulations.filter(item =>
            String(item.delivery_status || '').toLowerCase() === 'delivered'
        );

        const failed = simulations.filter(item =>
            String(item.delivery_status || '').toLowerCase() === 'failed'
        );

        const emailRate = simulations.length
            ? ((delivered.length / simulations.length) * 100).toFixed(1)
            : '0.0';

        const availability = services.length
            ? ((operational.length / services.length) * 100).toFixed(1)
            : '0.0';

        // UPDATE STATISTICS
        document.getElementById('analyticsServices').textContent =
            services.length;

        document.getElementById('analyticsOperational').textContent =
            operational.length;

        document.getElementById('analyticsIncidents').textContent =
            openIncidents.length;

        document.getElementById('analyticsEmailRate').textContent =
            `${emailRate}%`;

        // PERFORMANCE SUMMARY
        document.getElementById('reportAvailability').textContent =
            `${availability}%`;

        document.getElementById('reportIncidentStatus').textContent =
            `${openIncidents.length} Open`;

        document.getElementById('reportDelivery').textContent =
            `${emailRate}%`;

        // SERVICE HEALTH CHART
        if (services.length === 0) {
            showAnalyticsEmptyState(
                'analyticsServiceChart',
                '✉️',
                'No services available',
                'Add an email service to begin tracking service availability.'
            );
        } else {
            createAnalyticsChart(
                'analyticsServiceChart',
                'doughnut',
                ['Operational', 'Unavailable'],
                [operational.length, down.length],
                [analyticsColors.green, analyticsColors.red]
            );
        }

        // INCIDENT ANALYSIS
        if (incidents.length === 0) {
            showAnalyticsEmptyState(
                'analyticsIncidentChart',
                '✨',
                'No incidents recorded',
                'No service disruptions have been recorded. Incident analytics will appear here when an outage is detected.'
            );
        } else {
            createAnalyticsChart(
                'analyticsIncidentChart',
                'doughnut',
                ['Open', 'Resolved'],
                [openIncidents.length, resolvedIncidents.length],
                [analyticsColors.red, analyticsColors.green]
            );
        }

        // EMAIL DELIVERY CHART
        if (simulations.length === 0) {
            showAnalyticsEmptyState(
                'analyticsEmailChart',
                '✉️',
                'No email activity yet',
                'Run an email delivery simulation to see delivery performance.'
            );
        } else {
            createAnalyticsChart(
                'analyticsEmailChart',
                'doughnut',
                ['Delivered', 'Failed'],
                [delivered.length, failed.length],
                [analyticsColors.green, analyticsColors.red]
            );
        }

        // RESPONSE TIME CHART
        createResponseTimeChart(monitoringRecords);

        // MONITORING SUMMARY
        const reportMonitoring =
            document.getElementById('reportMonitoring');

        if (reportMonitoring) {
            reportMonitoring.textContent =
                monitoringRecords.length
                    ? `${monitoringRecords.length} checks | Average: ${monitoringResult.average_response_time} ms`
                    : 'No monitoring checks recorded';
        }

    } catch (error) {
        console.error('Analytics loading error:', error);

        const message = document.getElementById('responseTimeMessage');

        if (message) {
            message.textContent =
                'Unable to load analytics. Please check the backend.';
        }

    } finally {
        analyticsLoading = false;
    }
}

// INITIAL LOAD + AUTOMATIC REFRESH
document.addEventListener('DOMContentLoaded', () => {
    loadAnalytics();

    setInterval(() => {
        if (!document.hidden) {
            loadAnalytics();
        }
    }, ANALYTICS_REFRESH_INTERVAL);
});
