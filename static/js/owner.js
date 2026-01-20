// ---------------- GLOBAL ----------------
let orders = [];

// ---------------- LOAD ORDERS ----------------
async function loadOrders() {
    const res = await fetch("/owner/get_orders");
    orders = await res.json();
    renderOrders(orders);
}

// ---------------- RENDER ORDERS ----------------
function renderOrders(data) {
    const tbody = document.querySelector("#orderTable tbody");
    tbody.innerHTML = "";

    if (data.length === 0) {
        tbody.innerHTML = "<tr><td colspan='5'>No Orders Yet</td></tr>";
        return;
    }

    data.forEach(o => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${o.customer}</td>
            <td>${o.product}</td>
            <td>${o.qty}</td>
            <td>${o.worker}</td>
            <td>${o.status || "Pending"}</td>
        `;
        tbody.appendChild(tr);
    });
}

// ---------------- FILTER BY WORKER ----------------
function filterWorker(name) {
    const filtered = orders.filter(o => o.worker === name);
    showSection("notifications");
    renderOrders(filtered);
}

// ---------------- CHART ----------------
function loadChart() {
    const ctx = document.getElementById("chart");

    new Chart(ctx, {
        type: "bar",
        data: {
            labels: ["Mon","Tue","Wed","Thu","Fri","Sat"],
            datasets: [{
                label: "Orders",
                data: [2,4,6,3,5,8],
                backgroundColor: "#1e3c72"
            }]
        },
        options: {
            responsive:true,
            plugins:{
                legend:{ display:false }
            }
        }
    });
}

// ---------------- INIT ----------------
loadOrders();
loadChart();
