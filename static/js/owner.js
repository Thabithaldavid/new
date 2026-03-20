// ---------------- GLOBAL ----------------
let orders = [];

// ---------------- LOAD ORDERS ----------------
async function loadOrders() {
    const res = await fetch("/owner/get_orders");
    orders = await res.json();
    renderOrders(orders);
    loadChart(); // Refresh chart with new data
}

// ---------------- RENDER ORDERS ----------------
function renderOrders(data) {
    const tbody = document.querySelector("#orderTable tbody");
    tbody.innerHTML = "";

    if (data.length === 0) {
        tbody.innerHTML = "<tr><td colspan='6'>No Orders Yet</td></tr>";
        return;
    }

    data.forEach(o => {
        const tr = document.createElement("tr");
        const status = o.status || 'Pending';
        tr.innerHTML = `
            <td title="${o.customer}">${o.customer || ''}</td>
            <td title="${o.product}">${o.product || ''}</td>
            <td>${o.qty || ''}</td>
            <td title="${o.worker}">${o.worker || ''}</td>
            <td title="${o.brand || ''}">${o.brand || ''}</td>
            <td>${o.layers || ''}</td>
            <td>${o.color || ''}</td>
            <td>${o.size ? o.size + 'L' : ''}</td>
            <td>₹${o.unitPrice || 0}</td>
            <td>₹${o.totalPrice || 0}</td>
            <td title="${o.address || ''}">${o.orderDate || 'N/A'}</td>
            <td>${o.contact || ''}</td>
            <td class="status-cell">${status}</td>
            <td class="actions">
                <button class="btn-pending" data-id="${o.id}">Pending</button>
                <button class="btn-delivered" data-id="${o.id}">Delivered</button>
            </td>
        `;

        // mark initial selected/inactive state based on status
        const deliveredBtn = tr.querySelector('.btn-delivered');
        const pendingBtn = tr.querySelector('.btn-pending');
        const statusCell = tr.querySelector('.status-cell');
        if (status === 'Delivered') {
            deliveredBtn.classList.add('selected');
            pendingBtn.classList.add('inactive');
        } else {
            pendingBtn.classList.add('selected');
            deliveredBtn.classList.add('inactive');
        }

        // attach listeners to the buttons and update UI immediately
        deliveredBtn.addEventListener('click', async (e) => {
            const id = e.target.dataset.id;
            // UI update
            deliveredBtn.classList.add('selected');
            deliveredBtn.classList.remove('inactive');
            pendingBtn.classList.remove('selected');
            pendingBtn.classList.add('inactive');
            if (statusCell) statusCell.innerText = 'Delivered';
            // persist
            await updateOrderStatus(id, 'Delivered');
            // refresh list to ensure consistency
            await loadOrders();
        });

        pendingBtn.addEventListener('click', async (e) => {
            const id = e.target.dataset.id;
            // UI update
            pendingBtn.classList.add('selected');
            pendingBtn.classList.remove('inactive');
            deliveredBtn.classList.remove('selected');
            deliveredBtn.classList.add('inactive');
            if (statusCell) statusCell.innerText = 'Pending';
            // persist
            await updateOrderStatus(id, 'Pending');
            // refresh list to ensure consistency
            await loadOrders();
        });

        tbody.appendChild(tr);
    });
}

async function updateOrderStatus(id, status) {
    try {
        const res = await fetch('/owner/update_status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, status })
        });
        const j = await res.json();
        if (!j.success) console.warn('Update failed', j.error);
    } catch (err) {
        console.error('Failed to update status', err);
    }
}

// ---------------- FILTER BY WORKER ----------------
function filterWorker(name) {
    const filtered = orders.filter(o => o.worker === name);
    showSection("notifications");
    renderOrders(filtered);
}

// ---------------- CHART ----------------
let chartInstance = null;
let chartView = 'daily';

function switchChartView(view) {
    chartView = view;
    
    // Update button styles
    document.getElementById('dailyBtn').style.background = view === 'daily' ? '#1e3c72' : '#ddd';
    document.getElementById('dailyBtn').style.color = view === 'daily' ? 'white' : '#333';
    
    document.getElementById('monthlyBtn').style.background = view === 'monthly' ? '#1e3c72' : '#ddd';
    document.getElementById('monthlyBtn').style.color = view === 'monthly' ? 'white' : '#333';
    
    loadChart();
}

function loadChart() {
    const ctx = document.getElementById("chart");
    
    if (chartInstance) {
        chartInstance.destroy();
    }

    if (chartView === 'daily') {
        // Group orders by date (last 30 days)
        const dateMap = {};
        const last30 = new Date();
        last30.setDate(last30.getDate() - 30);
        
        orders.forEach(order => {
            if (order.created_at) {
                const date = new Date(order.created_at);
                if (date >= last30) {
                    const dateStr = date.toLocaleDateString('en-IN');
                    dateMap[dateStr] = (dateMap[dateStr] || 0) + 1;
                }
            }
        });
        
        // Sort dates and get last 14 days only
        const sortedDates = Object.keys(dateMap).sort((a, b) => new Date(a) - new Date(b)).slice(-14);
        const dailyData = sortedDates.map(d => dateMap[d]);
        
        chartInstance = new Chart(ctx, {
            type: "bar",
            data: {
                labels: sortedDates.length > 0 ? sortedDates : ['No data'],
                datasets: [{
                    label: "Orders per Day",
                    data: dailyData,
                    backgroundColor: "#1e3c72",
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true, max: Math.max(...dailyData, 10) }
                }
            }
        });
    } else {
        // Group orders by month
        const monthMap = {};
        
        orders.forEach(order => {
            if (order.created_at) {
                const date = new Date(order.created_at);
                const monthKey = date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
                monthMap[monthKey] = (monthMap[monthKey] || 0) + 1;
            }
        });
        
        // Sort months
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const sortedMonths = Object.keys(monthMap).sort((a, b) => {
            const [aMonth, aYear] = a.split(' ');
            const [bMonth, bYear] = b.split(' ');
            const aIndex = monthNames.indexOf(aMonth) + (parseInt(aYear) * 12);
            const bIndex = monthNames.indexOf(bMonth) + (parseInt(bYear) * 12);
            return aIndex - bIndex;
        });
        const monthlyData = sortedMonths.map(m => monthMap[m]);
        
        chartInstance = new Chart(ctx, {
            type: "bar",
            data: {
                labels: sortedMonths.length > 0 ? sortedMonths : ['No data'],
                datasets: [{
                    label: "Orders per Month",
                    data: monthlyData,
                    backgroundColor: "#2a5298",
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true, max: Math.max(...monthlyData, 10) }
                }
            }
        });
    }
}

// ---------------- INIT ----------------
loadOrders();
loadChart();
