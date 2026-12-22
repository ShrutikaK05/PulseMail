
let servicesHealthChart = null;

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

function serviceBadge(status) {
    const value = String(status || '').toLowerCase();

    if (value === 'operational') {
        return '<span class="badge badge-success">Operational</span>';
    }

    if (value === 'down') {
        return '<span class="badge badge-danger">Down</span>';
    }

    return '<span class="badge badge-warning">Unknown</span>';
}

async function loadServices() {
    const table = document.getElementById('servicesList');

    try {
        const response = await fetch('/api/services');

        if (!response.ok) {
            throw new Error('Unable to fetch services.');
        }

        const services = await response.json();

        const total = services.length;

        const operational = services.filter(
            service => String(service.status).toLowerCase() === 'operational'
        ).length;

        const down = services.filter(
            service => String(service.status).toLowerCase() === 'down'
        ).length;

        document.getElementById('serviceTotal').textContent = total;
        document.getElementById('serviceOperational').textContent = operational;
        document.getElementById('serviceDown').textContent = down;

        if (total === 0) {
            table.innerHTML =
                '<tr><td colspan="5">No services registered yet.</td></tr>';
        } else {
            table.innerHTML = services.map(service => `
                <tr>
                    <td>
                        <strong>${escapeHTML(service.name)}</strong>
                    </td>

                    <td>${escapeHTML(service.endpoint)}</td>

                    <td>${escapeHTML(service.description || '—')}</td>

                    <td>${serviceBadge(service.status)}</td>

                    <td>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;">

                            <button
                                class="btn btn-secondary"
                                onclick="checkService(${Number(service.id)}, this)">
                                Check Now
                            </button>

                            <button
                                class="btn"
                                onclick="viewServiceDetails(${Number(service.id)})">
                                View Details →
                            </button>

                            <button
                                class="btn btn-danger"
                                onclick="deleteService(${Number(service.id)}, '${escapeHTML(service.name).replace(/'/g, '&#039;')}')">
                                Delete
                            </button>

                        </div>
                    </td>
                </tr>
            `).join('');
        }

        updateServicesChart(operational, down);

    } catch (error) {
        console.error('Services loading error:', error);

        table.innerHTML =
            '<tr><td colspan="5">Unable to load services. Check the backend.</td></tr>';
    }
}

// OPEN INDIVIDUAL SERVICE DETAILS PAGE
function viewServiceDetails(serviceId) {
    window.location.href = `/services/${serviceId}/details`;
}

// DELETE A SERVICE
async function deleteService(serviceId, serviceName) {

    // Protect the main Outlook monitoring service.
    if (String(serviceName).toLowerCase() === 'outlook') {
        alert('Outlook monitoring is protected and cannot be deleted from this page.');
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to delete "${serviceName}"?\n\n` +
        'Its related monitoring history, incidents and alerts may also be deleted.'
    );

    if (!confirmed) return;

    try {
        const response = await fetch(`/api/services/${serviceId}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Unable to delete service.');
        }

        alert(result.message || 'Service deleted successfully!');

        await loadServices();

    } catch (error) {
        console.error('Service deletion error:', error);
        alert(error.message);
    }
}

function updateServicesChart(operational, down) {
    const canvas = document.getElementById('servicesHealthChart');

    if (!canvas) return;

    if (servicesHealthChart) {
        servicesHealthChart.destroy();
    }

    servicesHealthChart = new Chart(canvas, {
        type: 'doughnut',

        data: {
            labels: ['Operational', 'Down'],

            datasets: [{
                data: [operational, down],
                backgroundColor: ['#55bd91', '#e77c91'],
                borderWidth: 0,
                hoverOffset: 9
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '70%',

            plugins: {
                legend: {
                    position: 'bottom',

                    labels: {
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

// ADD A NEW EMAIL SERVICE
document.getElementById('serviceForm').addEventListener('submit', async function(event) {

    event.preventDefault();

    const message = document.getElementById('serviceMessage');
    const button = this.querySelector('button[type="submit"]');

    const serviceData = {
        name: document.getElementById('serviceName').value.trim(),
        endpoint: document.getElementById('serviceEndpoint').value.trim(),
        description: document.getElementById('serviceDescription').value.trim()
    };

    button.disabled = true;
    button.textContent = 'Adding...';

    try {
        const response = await fetch('/api/services', {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(serviceData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error ||
                result.message ||
                'Unable to add service.'
            );
        }

        message.style.color = '#339d76';

        message.textContent =
            result.message || 'Email service added successfully!';

        this.reset();

        await loadServices();

    } catch (error) {

        message.style.color = '#d45d77';
        message.textContent = error.message;

    } finally {

        button.disabled = false;
        button.textContent = '+ Add Email Service';
    }
});

// CHECK THE AVAILABILITY OF A SERVICE
async function checkService(serviceId, button) {

    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = 'Checking...';

    try {
        const response = await fetch(
            `/api/services/${serviceId}/check`,
            {
                method: 'POST'
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Service check failed.');
        }

        alert(
            `Service check completed!\n\n` +
            `Status: ${result.status || 'Unknown'}\n` +
            `Response Time: ${result.response_time_ms ?? 'N/A'} ms`
        );

        await loadServices();

    } catch (error) {

        alert(error.message);

    } finally {

        button.disabled = false;
        button.textContent = originalText;
    }
}

// INITIAL LOAD
document.addEventListener('DOMContentLoaded', loadServices);
