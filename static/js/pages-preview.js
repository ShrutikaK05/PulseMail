document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('button').forEach(button => {
        button.disabled = true;
    });

    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', event => event.preventDefault());
        form.querySelectorAll('input, textarea, select').forEach(control => {
            control.disabled = true;
        });
    });

    document.querySelectorAll('.stat-value').forEach(value => {
        if (value.textContent.trim() === '--') {
            value.textContent = 'N/A';
        }
    });

    document.querySelectorAll('.chart-container').forEach(container => {
        const chart = container.querySelector('canvas');
        if (!chart) return;

        chart.remove();
        const message = document.createElement('div');
        message.className = 'preview-placeholder';
        message.textContent = 'Chart data requires the live backend.';
        container.appendChild(message);
    });

    document.querySelectorAll('body *').forEach(element => {
        if (element.children.length === 0 &&
            element.textContent.trim().startsWith('Loading')) {
            element.textContent = 'Data is unavailable in this static preview.';
        }
    });
});
