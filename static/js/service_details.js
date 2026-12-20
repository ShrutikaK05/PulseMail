
let serviceResponseChart = null;
let serviceDetailsLoading = false;

// GET SERVICE ID FROM HTML DATA ATTRIBUTE
const serviceConfig = document.getElementById('serviceDetailsConfig');
const SERVICE_ID = serviceConfig
    ? Number(serviceConfig.dataset.serviceId)
    : null;

async function loadServiceDetails() {

    if (serviceDetailsLoading) return;

    if (!SERVICE_ID || !Number.isInteger(SERVICE_ID)) {
        console.error('Invalid Service ID.');
        document.getElementById('serviceChartMessage').textContent =
            'Unable to identify this service.';
        return;
    }

    serviceDetailsLoading = true;

    try {
        const response = await fetch(
            `/api/monitoring/history/${SERVICE_ID}`
        );

        if (!response.ok) {
            throw new Error('Unable to retrieve service monitoring history.');
        }

        const result = await response.json();

        const service = result.service;
        const checks = result.checks || [];

        // SERVICE INFORMATION
        document.getElementById('detailServiceName').textContent =
            service.name;

        document.getElementById('detailServiceEndpoint').textContent =
            service.endpoint;

        const statusElement =
            document.getElementById('detailServiceStatus');

        statusElement.textContent = service.status;

        statusElement.style.background =
            service.status.toLowerCase() === 'operational'
                ? 'rgba(66,214,160,.13)'
                : 'rgba(255,102,140,.13)';

        statusElement.style.color =
            service.status.toLowerCase() === 'operational'
                ? '#55e6ae'
                : '#ff789e';

        // PERFORMANCE METRICS
        document.getElementById('detailAverage').textContent =
            `${Number(result.average_response_time || 0).toFixed(2)} ms`;

        document.getElementById('detailFastest').textContent =
            `${Number(result.fastest_response_time || 0).toFixed(2)} ms`;

        document.getElementById('detailSlowest').textContent =
            `${Number(result.slowest_response_time || 0).toFixed(2)} ms`;

        document.getElementById('detailTotalChecks').textContent =
            result.total_checks || 0;

        // MONITORING HISTORY TABLE
        const historyBody =
            document.getElementById('serviceHistoryBody');

        if (checks.length === 0) {

            historyBody.innerHTML = `
                <tr>
                    <td colspan="5" class="service-empty-state">
                        No monitoring records available yet.
                    </td>
                </tr>
            `;

        } else {

            historyBody.innerHTML = checks.slice().reverse().map(check => {

                const successful = check.is_available;

                const statusBadge = successful
                    ? '<span class="check-status check-success">Operational</span>'
                    : '<span class="check-status check-failed">Unavailable</span>';

                const checkedAt = check.checked_at
                    ? new Date(check.checked_at).toLocaleString()
                    : 'Unknown';

                const responseTime =
                    check.response_time !== null &&
                    check.response_time !== undefined
                        ? `${Number(check.response_time).toFixed(2)} ms`
                        : 'N/A';

                return `
                    <tr>
                        <td>#${check.id}</td>
                        <td>${checkedAt}</td>
                        <td>${statusBadge}</td>
                        <td>${check.status_code ?? 'N/A'}</td>
                        <td>${responseTime}</td>
                    </tr>
                `;

            }).join('');
        }

        // RESPONSE TIME CHART
        const validChecks = checks.filter(check =>
            check.response_time !== null &&
            check.response_time !== undefined &&
            Number.isFinite(Number(check.response_time))
        );

        const chartMessage =
            document.getElementById('serviceChartMessage');

        if (serviceResponseChart) {
            serviceResponseChart.destroy();
            serviceResponseChart = null;
        }

        if (validChecks.length === 0) {

            document.getElementById('serviceResponseChart').style.display =
                'none';

            chartMessage.textContent =
                'No response-time measurements available yet.';

        } else {

            document.getElementById('serviceResponseChart').style.display =
                'block';

            chartMessage.textContent =
                `${validChecks.length} real monitoring measurements displayed.`;

            const labels = validChecks.map(check => {
                return new Date(check.checked_at).toLocaleString([], {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            });

            const values = validChecks.map(check =>
                Number(check.response_time)
            );

            const canvas =
                document.getElementById('serviceResponseChart');

            serviceResponseChart = new Chart(canvas, {
                type: 'line',

                data: {
                    labels,

                    datasets: [{
                        label: 'Response Time (ms)',
                        data: values,
                        borderColor: '#35C9FF',
                        backgroundColor: 'rgba(53,201,255,.12)',
                        fill: true,
                        tension: 0.4,
                        borderWidth: 3,
                        pointRadius: 4,
                        pointHoverRadius: 7,
                        pointBackgroundColor: '#A477FF'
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
                            labels: {
                                color: '#C4BDDF',
                                usePointStyle: true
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
                                text: 'Response Time (ms)',
                                color: '#C4BDDF'
                            },

                            ticks: {
                                color: '#C4BDDF'
                            },

                            grid: {
                                color: 'rgba(170,155,230,.14)'
                            }
                        },

                        x: {
                            ticks: {
                                color: '#C4BDDF'
                            },

                            grid: {
                                display: false
                            }
                        }
                    }
                }
            });
        }

    } catch (error) {

        console.error('Service Details Error:', error);

        document.getElementById('serviceChartMessage').textContent =
            'Unable to load service monitoring data.';

    } finally {

        serviceDetailsLoading = false;
    }
}

// INITIAL LOAD
document.addEventListener('DOMContentLoaded', () => {

    loadServiceDetails();

    // Refresh displayed API data every 15 seconds
    setInterval(() => {
        if (!document.hidden) {
            loadServiceDetails();
        }
    }, 15000);

});
