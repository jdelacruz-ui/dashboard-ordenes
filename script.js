const SHEET_ID = '1oJe2kDjho9Gk_rZPLAiLJvGwKxymdhQ8ZsjuSD_BD7I';
const API_KEY = 'AIzaSyD26QDkfDmTs6LX4E-HljLY0UjfP3jXrSs';
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
                'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

let allData = [];
let allYearData = [];
let statusChart = null;
let typeChart = null;
let showingAllYear = false;

document.getElementById('monthSelector').addEventListener('change', () => {
    showingAllYear = false;
    loadData();
});
document.getElementById('refreshBtn').addEventListener('click', loadData);
document.getElementById('yearBtn').addEventListener('click', loadAllYear);
document.getElementById('searchInput').addEventListener('input', filterTable);

async function loadData() {
    const month = document.getElementById('monthSelector').value;
    const loading = document.getElementById('loading');
    loading.classList.remove('hidden');
    
    try {
        const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${month}!A2:Z?key=${API_KEY}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.values) {
            allData = data.values;
            updateStats(allData);
            updateCharts(allData);
            updateTable(allData);
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        loading.classList.add('hidden');
    }
}

async function loadAllYear() {
    const loading = document.getElementById('loading');
    loading.classList.remove('hidden');
    showingAllYear = true;
    
    try {
        allYearData = [];
        const promises = MONTHS.map(month => 
            fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${month}!A2:Z?key=${API_KEY}`)
                .then(r => r.json())
                .then(data => {
                    if (data.values) {
                        data.values.forEach(row => row.push(month));
                        allYearData = allYearData.concat(data.values);
                    }
                })
        );
        
        await Promise.all(promises);
        updateStats(allYearData);
        updateCharts(allYearData);
        updateTable(allYearData);
    } catch (error) {
        console.error('Error:', error);
    } finally {
        loading.classList.add('hidden');
    }
}

function updateStats(data) {
    const total = data.length;
    const completed = data.filter(row => row[2] && row[2].includes('Sent')).length;
    const inProgress = data.filter(row => row[2] && !row[2].includes('Sent')).length;
    const highPriority = data.filter(row => row[3] && row[3].includes('✅')).length;
    
    animateNumber('totalOrders', total);
    animateNumber('completedOrders', completed);
    animateNumber('inProgressOrders', inProgress);
    animateNumber('highPriority', highPriority);
}

function animateNumber(elementId, target) {
    const element = document.getElementById(elementId);
    const current = parseInt(element.textContent) || 0;
    const increment = (target - current) / 20;
    let step = 0;
    
    const timer = setInterval(() => {
        step++;
        const value = Math.round(current + (increment * step));
        element.textContent = value;
        
        if (step >= 20) {
            clearInterval(timer);
            element.textContent = target;
        }
    }, 30);
}

function updateCharts(data) {
    const statusCounts = {};
    const typeCounts = {};
    
    data.forEach(row => {
        const status = row[2] || 'Sin estado';
        const type = row[5] || 'Sin tipo';
        
        statusCounts[status] = (statusCounts[status] || 0) + 1;
        typeCounts[type] = (typeCounts[type] || 0) + 1;
    });
    
    if (statusChart) statusChart.destroy();
    if (typeChart) typeChart.destroy();
    
    const statusCtx = document.getElementById('statusChart').getContext('2d');
    statusChart = new Chart(statusCtx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(statusCounts),
            datasets: [{
                data: Object.values(statusCounts),
                backgroundColor: [
                    '#00f7ff', '#b026ff', '#ff3366', '#ffa500',
                    '#00ff88', '#ff00ff', '#4169e1', '#7b68ee'
                ],
                borderColor: '#0a0e27',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Órdenes por Estado',
                    color: '#00f7ff',
                    font: { size: 14, family: 'Courier New' }
                },
                legend: {
                    position: 'bottom',
                    labels: { color: '#e0e0e0', font: { size: 10 } }
                }
            },
            animation: {
                animateRotate: true,
                duration: 2000
            }
        }
    });
    
    const typeCtx = document.getElementById('typeChart').getContext('2d');
    typeChart = new Chart(typeCtx, {
        type: 'bar',
        data: {
            labels: Object.keys(typeCounts),
            datasets: [{
                label: 'Cantidad',
                data: Object.values(typeCounts),
                backgroundColor: 'rgba(0, 247, 255, 0.6)',
                borderColor: '#00f7ff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Órdenes por Tipo',
                    color: '#00f7ff',
                    font: { size: 14, family: 'Courier New' }
                },
                legend: { display: false }
            },
            animation: {
                duration: 2000,
                easing: 'easeOutBounce'
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: '#e0e0e0', font: { size: 10 } },
                    grid: { color: 'rgba(0, 247, 255, 0.1)' }
                },
                x: {
                    ticks: { color: '#e0e0e0', font: { size: 9 } },
                    grid: { color: 'rgba(0, 247, 255, 0.1)' }
                }
            }
        }
    });
}

function updateTable(data) {
    const tbody = document.getElementById('ordersBody');
    tbody.innerHTML = '';
    
    data.forEach(row => {
        const tr = document.createElement('tr');
        
        const statusClass = row[2] && row[2].includes('Sent') ? 'status-sent' : 
                          row[2] && row[2].includes('Approved') ? 'status-approved' : 'status-ready';
        const priorityClass = row[3] && row[3].includes('✅') ? 'priority-high' : 'priority-normal';
        
        const monthLabel = row[24] || '';
        
        tr.innerHTML = `
            <td>${row[0] || ''}</td>
            <td>${row[1] || ''}</td>
            <td><span class="status-badge ${statusClass}">${row[2] || ''}</span></td>
            <td class="${priorityClass}">${row[3] || ''}</td>
            <td>${row[5] || ''}</td>
            <td>${row[7] || ''}</td>
            <td>${row[9] || '0'}</td>
            <td>${row[10] || '0'}</td>
            <td>${row[14] || ''}</td>
            <td>${row[16] || ''}</td>
            ${showingAllYear ? `<td style="color:#00f7ff">${monthLabel}</td>` : ''}
        `;
        
        tbody.appendChild(tr);
    });
    
    const ths = document.querySelectorAll('th');
    if (showingAllYear && ths.length < 11) {
        const th = document.createElement('th');
        th.textContent = 'Mes';
        document.querySelector('thead tr').appendChild(th);
    }
}

function filterTable() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const rows = document.querySelectorAll('#ordersBody tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

loadData();
