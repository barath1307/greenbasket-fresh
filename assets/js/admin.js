/* ==========================================================================
   GreenBasket Executive Admin & Business Analytics Logic (MySQL Connected)
   ========================================================================== */

const ADMIN_AUTH_KEY = "greenbasket_admin_logged_in";
const chartInstances = {};

const GB_FALLBACK_IMG =
  typeof FALLBACK_IMAGE !== "undefined"
    ? FALLBACK_IMAGE
    : "https://placehold.co/400x300/ecfdf5/16a34a?text=Fresh+Veg";

// Live state loaded from MySQL via Express APIs
let adminProducts = [];
let adminOrders = [];
let adminInquiries = [];

const VIEW_META = {
  analytics: { title: "Business Analytics", sub: "Real-time sales, category demand & customer performance (MySQL Live)" },
  orders: { title: "Orders Management", sub: "Track, inspect invoices, and manage customer orders" },
  products: { title: "Products & Pricing", sub: "Live MySQL inventory synced directly to storefront" },
  inquiries: { title: "Bulk & Home Inquiries", sub: "Customer messages from Contact & Bulk Orders page" }
};

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(msg) {
  const el = document.getElementById("gbToast");
  const body = document.getElementById("gbToastBody");
  if (!el || !body) return;
  body.textContent = msg;
  bootstrap.Toast.getOrCreateInstance(el, { delay: 2400 }).show();
}

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function getEffectiveStatus(o) {
  if (o.status === "In Progress" && Date.now() >= o.deliverAt) return "Awaiting OTP";
  return o.status;
}

function getFilteredOrdersByRange() {
  const range = document.getElementById("analytics-range")?.value || "7";
  if (range === "all") return adminOrders;
  const days = Number(range);
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return adminOrders.filter(o => (o.createdAt || Date.now()) >= cutoff);
}

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

/* Sidebar Navigation */
function switchView(viewName) {
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  document.querySelectorAll(".sidebar-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  if (VIEW_META[viewName]) {
    document.getElementById("topbar-title").textContent = VIEW_META[viewName].title;
    document.getElementById("topbar-subtitle").textContent = VIEW_META[viewName].sub;
  }

  if (viewName === "analytics") {
    renderAnalytics();
  }
}

/* Load all data from MySQL */
window.refreshAdminData = async function () {
  const [prodRes, ordRes, inqRes] = await Promise.allSettled([
    apiJson("/api/products"),
    apiJson("/api/orders"),
    apiJson("/api/inquiries")
  ]);

  if (prodRes.status === "fulfilled") {
    adminProducts = prodRes.value.products || [];
  } else {
    console.error("Admin /api/products error:", prodRes.reason);
    showToast("Could not load products from MySQL.");
  }

  if (ordRes.status === "fulfilled") {
    adminOrders = ordRes.value.orders || [];
  } else {
    console.error("Admin /api/orders error:", ordRes.reason);
    showToast("Could not load orders from MySQL.");
  }

  if (inqRes.status === "fulfilled") {
    adminInquiries = inqRes.value.inquiries || [];
  } else {
    console.error("Admin /api/inquiries error:", inqRes.reason);
  }

  const lastUpdated = document.getElementById("analytics-last-updated");
  if (lastUpdated) {
    lastUpdated.textContent = `Synced with MySQL · ${new Date().toLocaleTimeString("en-IN")}`;
  }

  renderAnalytics();
  renderOrdersTable();
  const searchVal = document.getElementById("admin-product-search")?.value || "";
  renderProductsTable(searchVal);
  renderInquiriesTable();
};

/* Analytics & KPIs */
function renderAnalytics() {
  if (typeof Chart === "undefined") return;

  const rangedOrders = getFilteredOrdersByRange();
  const validOrders = rangedOrders.filter(o => o.status !== "Cancelled");

  const rangeVal = document.getElementById("analytics-range")?.value || "7";
  document.getElementById("chart-range-label").textContent =
    rangeVal === "all" ? "All Time" : `Last ${rangeVal} Days`;

  // Sidebar badges
  document.getElementById("nav-orders-count").textContent = adminOrders.length;
  document.getElementById("nav-products-count").textContent = adminProducts.length;
  document.getElementById("nav-inquiries-count").textContent = adminInquiries.filter(i => i.status !== "Resolved").length;

  // Primary KPIs
  const totalRev = validOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const aov = validOrders.length > 0 ? Math.round(totalRev / validOrders.length) : 0;
  const deliveredCount = rangedOrders.filter(o => getEffectiveStatus(o) === "Delivered").length;
  const fulfillment = rangedOrders.length > 0 ? Math.round((deliveredCount / rangedOrders.length) * 100) : 0;
  const upiCount = validOrders.filter(o => (o.paymentMode || "").toLowerCase().includes("upi")).length;
  const upiShare = validOrders.length > 0 ? Math.round((upiCount / validOrders.length) * 100) : 0;

  const catRevenue = {};
  const prodRevenue = {};
  const customerMap = {};

  validOrders.forEach(o => {
    const cKey = (o.customerName || "Customer").trim();
    if (!customerMap[cKey]) {
      customerMap[cKey] = { name: cKey, orders: 0, spent: 0, payment: o.paymentMode || "UPI" };
    }
    customerMap[cKey].orders += 1;
    customerMap[cKey].spent += Number(o.total) || 0;

    (o.items || []).forEach(item => {
      const lineRev = (Number(item.price) || 0) * (Number(item.qty) || 1);
      const prodObj = adminProducts.find(p => String(p.id) === String(item.id));
      const catName = prodObj ? prodObj.category : "Other";
      catRevenue[catName] = (catRevenue[catName] || 0) + lineRev;
      prodRevenue[item.name] = (prodRevenue[item.name] || 0) + lineRev;
    });
  });

  const sortedCats = Object.entries(catRevenue).sort((a, b) => b[1] - a[1]);
  const topCat = sortedCats.length > 0 ? sortedCats[0][0] : "No sales yet";

  document.getElementById("kpi-revenue").textContent = `₹${totalRev.toLocaleString("en-IN")}`;
  document.getElementById("kpi-orders").textContent = rangedOrders.length;
  document.getElementById("an-aov").textContent = `₹${aov.toLocaleString("en-IN")}`;
  document.getElementById("an-fulfillment").textContent = `${fulfillment}%`;
  document.getElementById("an-upi-share").textContent = `${upiShare}%`;
  document.getElementById("an-top-cat").textContent = topCat;
  document.getElementById("kpi-products").textContent = adminProducts.length;

  // 1. Combo Chart: Revenue (Line) + Orders (Bar)
  const numDays = rangeVal === "30" ? 14 : 7;
  const dayLabels = [];
  const dayRev = [];
  const dayOrders = [];
  const dayKeys = [];

  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dayKeys.push(d.toISOString().slice(0, 10));
    dayLabels.push(d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }));
    dayRev.push(0);
    dayOrders.push(0);
  }

  validOrders.forEach(o => {
    const dKey = new Date(o.createdAt || Date.now()).toISOString().slice(0, 10);
    const idx = dayKeys.indexOf(dKey);
    if (idx !== -1) {
      dayRev[idx] += Number(o.total) || 0;
      dayOrders[idx] += 1;
    }
  });

  destroyChart("revenueTrend");
  chartInstances.revenueTrend = new Chart(document.getElementById("chart-revenue-trend"), {
    type: "bar",
    data: {
      labels: dayLabels,
      datasets: [
        {
          type: "line",
          label: "Revenue (₹)",
          data: dayRev,
          borderColor: "#1F6E43",
          backgroundColor: "rgba(31, 110, 67, 0.12)",
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          yAxisID: "y"
        },
        {
          type: "bar",
          label: "Orders",
          data: dayOrders,
          backgroundColor: "rgba(217, 119, 6, 0.28)",
          borderColor: "#D97706",
          borderWidth: 1,
          borderRadius: 6,
          barThickness: 18,
          yAxisID: "y1"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      scales: {
        y: { type: "linear", position: "left", beginAtZero: true, ticks: { callback: v => "₹" + v } },
        y1: { type: "linear", position: "right", beginAtZero: true, grid: { drawOnChartArea: false }, ticks: { stepSize: 1 } }
      }
    }
  });

  // 2. Category Doughnut
  destroyChart("categorySales");
  chartInstances.categorySales = new Chart(document.getElementById("chart-category-sales"), {
    type: "doughnut",
    data: {
      labels: sortedCats.length ? sortedCats.map(c => c[0]) : ["No Data"],
      datasets: [{
        data: sortedCats.length ? sortedCats.map(c => c[1]) : [1],
        backgroundColor: sortedCats.length ? ["#1F6E43", "#16A34A", "#D97706", "#0D9488", "#2563EB", "#7C3AED"] : ["#E5E7EB"],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "64%",
      plugins: { legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 12 } } } }
    }
  });

  // 3. Top 5 Selling Vegetables
  const topProds = Object.entries(prodRevenue).sort((a, b) => b[1] - a[1]).slice(0, 5);
  destroyChart("topProducts");
  chartInstances.topProducts = new Chart(document.getElementById("chart-top-products"), {
    type: "bar",
    data: {
      labels: topProds.length ? topProds.map(p => p[0].split(" (")[0]) : ["No orders yet"],
      datasets: [{
        label: "Revenue (₹)",
        data: topProds.length ? topProds.map(p => p[1]) : [0],
        backgroundColor: "#1F6E43",
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true, ticks: { callback: v => "₹" + v } } }
    }
  });

  // 4. Top Customers Leaderboard
  const custTbody = document.getElementById("analytics-top-customers");
  const topCusts = Object.values(customerMap).sort((a, b) => b.spent - a.spent).slice(0, 5);
  if (topCusts.length === 0) {
    custTbody.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-muted">No customer orders yet in MySQL. Place an order on the storefront to see live analytics.</td></tr>`;
  } else {
    custTbody.innerHTML = topCusts.map(c => `
      <tr>
        <td class="fw-semibold">${escapeHtml(c.name)}</td>
        <td>${c.orders}</td>
        <td><span class="badge text-bg-light border text-dark">${escapeHtml(c.payment)}</span></td>
        <td class="text-end fw-bold text-success">₹${c.spent.toLocaleString("en-IN")}</td>
      </tr>
    `).join("");
  }
}

/* Orders Table & Invoice Modal */
function renderOrdersTable() {
  const tbody = document.getElementById("admin-orders-tbody");
  const statusFilter = document.getElementById("orders-status-filter")?.value || "all";
  let orders = [...adminOrders];

  if (statusFilter !== "all") {
    orders = orders.filter(o => getEffectiveStatus(o) === statusFilter);
  }

  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No matching orders found in MySQL.</td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(o => {
    const status = getEffectiveStatus(o);
    let badge = "text-bg-warning";
    if (status === "Delivered") badge = "text-bg-success";
    else if (status === "Cancelled") badge = "text-bg-danger";

    const itemsSummary = (o.items || []).map(i => `${i.name} (${i.packLabel} × ${i.qty})`).join(", ");

    return `
      <tr>
        <td>
          <a href="#" class="fw-bold text-success text-decoration-none" onclick="viewOrderInvoice('${escapeHtml(o.orderId)}'); return false;">${escapeHtml(o.orderId)}</a>
          <div class="text-muted" style="font-size:0.78rem;">${new Date(o.createdAt).toLocaleDateString("en-IN")}</div>
        </td>
        <td>
          <div class="fw-semibold">${escapeHtml(o.customerName)}</div>
          <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(o.phone)}</div>
        </td>
        <td style="max-width: 220px;"><div class="text-truncate" title="${escapeHtml(itemsSummary)}">${escapeHtml(itemsSummary)}</div></td>
        <td><strong>₹${o.total}</strong><div class="text-muted" style="font-size:0.78rem;">${escapeHtml(o.paymentMode)}</div></td>
        <td><span class="badge rounded-pill ${badge}">${escapeHtml(status)}</span></td>
        <td class="text-end text-nowrap">
          <button class="btn btn-outline-secondary btn-sm me-1" onclick="viewOrderInvoice('${escapeHtml(o.orderId)}')" title="View Invoice"><i class="bi bi-eye"></i></button>
        </td>
      </tr>
    `;
  }).join("");
}

window.viewOrderInvoice = function (orderId) {
  const o = adminOrders.find(x => x.orderId === orderId);
  if (!o) return;
  document.getElementById("od-title").textContent = `Invoice · ${o.orderId}`;
  const itemsHtml = (o.items || []).map(i => `
    <div class="d-flex justify-content-between py-2 border-bottom small-readable">
      <span>${escapeHtml(i.name)} <span class="text-muted">(${escapeHtml(i.packLabel)} × ${i.qty})</span></span>
      <strong>₹${i.price * i.qty}</strong>
    </div>
  `).join("");

  document.getElementById("od-body").innerHTML = `
    <div class="mb-3 p-3 bg-light rounded border small-readable">
      <div><strong>Customer:</strong> ${escapeHtml(o.customerName)} (${escapeHtml(o.phone)})</div>
      ${o.email ? `<div><strong>Email:</strong> ${escapeHtml(o.email)}</div>` : ""}
      <div><strong>Address:</strong> ${escapeHtml(o.address)}</div>
      <div><strong>Payment:</strong> ${escapeHtml(o.paymentMode)} · <strong>Status:</strong> ${escapeHtml(getEffectiveStatus(o))} · <strong>OTP:</strong> <span class="text-success fw-bold">${escapeHtml(o.deliveryOtp || "N/A")}</span></div>
    </div>
    <div class="mb-3">${itemsHtml}</div>
    <div class="d-flex justify-content-between fs-5 fw-bold">
      <span>Grand Total</span>
      <span class="text-success">₹${o.total}</span>
    </div>
  `;
  new bootstrap.Modal(document.getElementById("orderDetailModal")).show();
};

/* Export Orders CSV */
function exportOrdersCSV() {
  if (adminOrders.length === 0) {
    showToast("No orders to export yet.");
    return;
  }
  const headers = ["Order ID", "Date", "Customer Name", "Phone", "Email", "Address", "Payment Method", "Status", "Total (INR)"];
  const rows = adminOrders.map(o => [
    o.orderId,
    new Date(o.createdAt).toLocaleDateString("en-IN"),
    `"${(o.customerName || "").replace(/"/g, '""')}"`,
    o.phone,
    o.email || "",
    `"${(o.address || "").replace(/"/g, '""')}"`,
    o.paymentMode,
    getEffectiveStatus(o),
    o.total
  ]);
  const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `greenbasket-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Orders CSV report downloaded!");
}

/* Products Table (Connected to MySQL) */
function renderProductsTable(filterText = "") {
  const tbody = document.getElementById("admin-products-tbody");
  const q = filterText.trim().toLowerCase();
  const list = q
    ? adminProducts.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
    : adminProducts;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-muted">No matching vegetables found in MySQL.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(p => {
    const safeId = escapeHtml(p.id);
    return `
      <tr>
        <td>
          <div class="d-flex align-items-center gap-2">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="admin-thumb" onerror="this.onerror=null;this.src=GB_FALLBACK_IMG;" />
            <div>
              <div class="fw-semibold">${escapeHtml(p.name)}</div>
              <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(p.badge)}</div>
            </div>
          </div>
        </td>
        <td>${escapeHtml(p.category)}</td>
        <td>
          <div class="input-group input-group-sm" style="width: 120px;">
            <span class="input-group-text">₹</span>
            <input type="number" class="form-control" value="${p.basePrice}" min="1" onchange="updateProductPrice('${safeId}', this.value)" />
          </div>
        </td>
        <td>
          <div class="form-check form-switch">
            <input class="form-check-input" type="checkbox" ${p.featured ? "checked" : ""} onchange="toggleProductFeatured('${safeId}', this.checked)" />
          </div>
        </td>
        <td class="text-end">
          <button class="btn btn-outline-danger btn-sm" onclick="deleteProduct('${safeId}')" title="Delete from MySQL"><i class="bi bi-trash3"></i></button>
        </td>
      </tr>
    `;
  }).join("");
}

window.updateProductPrice = async function (id, val) {
  const price = Math.max(1, Number(val));
  if (isNaN(price)) return;
  try {
    const data = await apiJson(`/api/products/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ basePrice: price })
    });
    const idx = adminProducts.findIndex(p => String(p.id) === String(id));
    if (idx !== -1) adminProducts[idx] = data.product;
    showToast(`Updated ${data.product.name} price to ₹${price} in MySQL.`);
  } catch (err) {
    showToast(`Price update failed: ${err.message}`);
  }
};

window.toggleProductFeatured = async function (id, isFeatured) {
  try {
    const data = await apiJson(`/api/products/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ featured: Boolean(isFeatured) })
    });
    const idx = adminProducts.findIndex(p => String(p.id) === String(id));
    if (idx !== -1) adminProducts[idx] = data.product;
    showToast(`${data.product.name} ${isFeatured ? "added to" : "removed from"} Featured.`);
  } catch (err) {
    showToast(`Update failed: ${err.message}`);
  }
};

window.deleteProduct = async function (id) {
  const prod = adminProducts.find(p => String(p.id) === String(id));
  const name = prod ? prod.name : id;
  if (!confirm(`Delete "${name}" from MySQL database?`)) return;

  try {
    await apiJson(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" });
    showToast(`Deleted "${name}" from MySQL.`);
    await refreshAdminData();
  } catch (err) {
    showToast(`Delete failed: ${err.message}`);
  }
};

/* Inquiries Table (Connected to MySQL) */
function renderInquiriesTable() {
  const tbody = document.getElementById("admin-inquiries-tbody");
  if (adminInquiries.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No customer inquiries yet in MySQL.</td></tr>`;
    return;
  }

  tbody.innerHTML = adminInquiries.map(inq => `
    <tr>
      <td><strong>${escapeHtml(inq.id)}</strong><div class="text-muted" style="font-size:0.78rem;">${escapeHtml(inq.createdAt)}</div></td>
      <td><div class="fw-semibold">${escapeHtml(inq.name)}</div><div class="text-muted" style="font-size:0.78rem;">${escapeHtml(inq.phone)}</div></td>
      <td>${escapeHtml(inq.type)}</td>
      <td style="max-width: 260px;">${escapeHtml(inq.message)}</td>
      <td><span class="badge rounded-pill ${inq.status === "Resolved" ? "text-bg-success" : "text-bg-primary"}">${escapeHtml(inq.status)}</span></td>
      <td class="text-end text-nowrap">
        ${inq.status !== "Resolved" ? `<button class="btn btn-outline-success btn-sm me-1" onclick="resolveInquiry('${escapeHtml(inq.id)}')">Resolve</button>` : ""}
      </td>
    </tr>
  `).join("");
}

window.resolveInquiry = async function (id) {
  try {
    await apiJson(`/api/inquiries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "Resolved" })
    });
    showToast(`Inquiry ${id} resolved in MySQL.`);
    await refreshAdminData();
  } catch (err) {
    showToast(`Update failed: ${err.message}`);
  }
};

function showDashboard() {
  document.getElementById("admin-login-section").classList.add("d-none");
  document.getElementById("admin-dashboard").classList.remove("d-none");
  refreshAdminData();
}

document.addEventListener("DOMContentLoaded", () => {
  if (sessionStorage.getItem(ADMIN_AUTH_KEY) === "1") {
    showDashboard();
  }

  document.getElementById("admin-login-form").addEventListener("submit", e => {
    e.preventDefault();
    const u = document.getElementById("admin-user").value.trim();
    const p = document.getElementById("admin-pass").value.trim();
    if (u === "admin" && p === "admin123") {
      sessionStorage.setItem(ADMIN_AUTH_KEY, "1");
      document.getElementById("admin-login-err").classList.add("d-none");
      showDashboard();
    } else {
      document.getElementById("admin-login-err").classList.remove("d-none");
    }
  });

  // Sidebar view switching
  document.querySelectorAll(".sidebar-btn[data-view]").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  // Logout
  const doLogout = () => {
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
    location.reload();
  };
  document.getElementById("admin-logout-btn").addEventListener("click", doLogout);
  document.getElementById("mobile-logout-btn").addEventListener("click", doLogout);

  // Filters & Actions
  document.getElementById("analytics-range").addEventListener("change", renderAnalytics);
  document.getElementById("orders-status-filter").addEventListener("change", renderOrdersTable);
  document.getElementById("btn-export-csv").addEventListener("click", exportOrdersCSV);

  const seedBtn = document.getElementById("btn-seed-demo-orders");
  if (seedBtn) {
    seedBtn.addEventListener("click", () => {
      showToast("Place a test order on the storefront to populate live MySQL analytics.");
    });
  }

  document.getElementById("admin-product-search").addEventListener("input", e => {
    renderProductsTable(e.target.value);
  });

  const resetBtn = document.getElementById("admin-reset-products");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      showToast("To reset default 50 products in MySQL, run: node seed.js in terminal.");
    });
  }

  // Add New Vegetable -> Direct MySQL INSERT via POST /api/products
  document.getElementById("add-product-form").addEventListener("submit", async e => {
    e.preventDefault();
    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const name = document.getElementById("np-name").value.trim();
    const category = document.getElementById("np-category").value;
    const basePrice = Number(document.getElementById("np-price").value);
    const image = document.getElementById("np-image").value.trim() || GB_FALLBACK_IMG;
    const desc = document.getElementById("np-desc").value.trim();

    try {
      await apiJson("/api/products", {
        method: "POST",
        body: JSON.stringify({
          name,
          category,
          desc,
          basePrice,
          weights: [
            { label: "500 g", mult: 0.5 },
            { label: "1 kg", mult: 1 },
            { label: "2 kg", mult: 2 }
          ],
          badge: "New Arrival",
          isOffer: false,
          featured: true,
          image
        })
      });

      e.target.reset();
      bootstrap.Modal.getInstance(document.getElementById("addProductModal")).hide();
      showToast(`Added "${name}" to MySQL & Customer Storefront!`);
      await refreshAdminData();
    } catch (err) {
      showToast(`Failed to add vegetable: ${err.message}`);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
});