
let deliveryChartInstance = null;

function escapeSimulationHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

async function loadSimulations() {
    const table = document.getElementById('simulationsTable');

    try {
        const response = await fetch('/api/email-simulations');

        if (!response.ok) {
            throw new Error('Unable to fetch email simulations.');
        }

        const result = await response.json();
        const simulations = Array.isArray(result)
            ? result
            : result.simulations || [];

        const delivered = simulations.filter(item =>
            String(item.delivery_status || '').toLowerCase() === 'delivered'
        );

        const failed = simulations.filter(item =>
            String(item.delivery_status || '').toLowerCase() === 'failed'
        );

        const successRate = simulations.length
            ? ((delivered.length / simulations.length) * 100).toFixed(1)
            : '0.0';

        document.getElementById('totalSimulations').textContent = simulations.length;
        document.getElementById('deliveredEmails').textContent = delivered.length;
        document.getElementById('failedEmails').textContent = failed.length;
        document.getElementById('successRate').textContent = `${successRate}%`;

        const canvas = document.getElementById('deliveryChart');

        if (canvas && typeof Chart !== 'undefined') {
            if (deliveryChartInstance) {
                deliveryChartInstance.destroy();
            }

            deliveryChartInstance = new Chart(canvas, {
                type: 'doughnut',
                data: {
                    labels: ['Delivered', 'Failed'],
                    datasets: [{
                        data: [delivered.length, failed.length],
                        backgroundColor: ['#65c6a0', '#e77c91'],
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

        if (simulations.length === 0) {
            table.innerHTML = '<tr><td colspan="5">No simulation records found.</td></tr>';
            return;
        }

        table.innerHTML = simulations.map(item => {
            const status = String(item.delivery_status || '').toLowerCase();

            return `
                <tr>
                    <td>${escapeSimulationHTML(item.recipient || '—')}</td>
                    <td><strong>${escapeSimulationHTML(item.subject || '—')}</strong></td>
                    <td>
                        ${status === 'delivered'
                            ? '<span class="badge badge-success">Delivered</span>'
                            : '<span class="badge badge-danger">Failed</span>'}
                    </td>
                    <td>${escapeSimulationHTML(item.simulated_delay ?? '—')}${item.simulated_delay != null ? ' sec' : ''}</td>
                    <td>${escapeSimulationHTML(item.created_at || '—')}</td>
                </tr>
            `;
        }).join('');

    } catch (error) {
        console.error('Simulation loading error:', error);
        table.innerHTML = '<tr><td colspan="5">Unable to load simulation history. Check the backend.</td></tr>';
    }
}

document.getElementById('simulationForm').addEventListener('submit', async function(event) {
    event.preventDefault();

    const button = document.getElementById('simulateButton');
    const message = document.getElementById('simulationMessage');

    const recipient = document.getElementById('recipient').value.trim();
    const subject = document.getElementById('subject').value.trim();

    button.disabled = true;
    button.textContent = 'Running Simulation...';
    message.textContent = 'Processing your email delivery simulation...';

    try {
        const response = await fetch('/api/email-simulations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                recipient: recipient,
                subject: subject
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || result.message || 'Simulation failed.');
        }

        message.textContent = result.message || 'Simulation completed successfully!';
        message.style.color = '#55bd91';

        document.getElementById('simulationForm').reset();

        await loadSimulations();

    } catch (error) {
        console.error('Simulation error:', error);
        message.textContent = error.message;
        message.style.color = '#d95f79';

    } finally {
        button.disabled = false;
        button.textContent = '➤ Run Delivery Simulation';
    }
});

document.addEventListener('DOMContentLoaded', loadSimulations);
