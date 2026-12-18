const CART_KEY = "greenbasket_bs50_cart_v1";
const WISHLIST_KEY = "greenbasket_wishlist_v1";
const COUPON_KEY = "greenbasket_coupon_v1";
const DELIVERY_DURATION_MS = 2 * 60 * 1000; // 2 minutes

const GB_FALLBACK_IMG =
  typeof FALLBACK_IMAGE !== "undefined"
    ? FALLBACK_IMAGE
    : "https://placehold.co/400x300/ecfdf5/16a34a?text=Fresh+Veg";

// Loaded from MySQL via /api/categories and /api/products
let catalogCategories = [];
let catalogProducts = [];

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadges();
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

async function loadCatalog() {
  const [catRes, prodRes] = await Promise.allSettled([
    apiJson("/api/categories"),
    apiJson("/api/products")
  ]);

  if (catRes.status === "fulfilled") {
    catalogCategories = catRes.value.categories || [];
  } else {
    console.error("Failed to load /api/categories:", catRes.reason);
    catalogCategories = [];
  }

  if (prodRes.status === "fulfilled") {
    catalogProducts = prodRes.value.products || [];
  } else {
    console.error("Failed to load /api/products:", prodRes.reason);
    catalogProducts = [];
    showBootstrapToast("Database error loading products. Check MySQL & npm start.");
  }
}

async function fetchOrders() {
  const data = await apiJson("/api/orders");
  return data.orders || [];
}

function notifyToastFromResult(notifications, order) {
  if (!notifications) return;
  const liveEmail = Boolean(notifications.email && notifications.email.sent);
  const liveSms = Boolean(notifications.sms && notifications.sms.sent);
  const liveWa = Boolean(notifications.whatsapp && notifications.whatsapp.sent);
  const liveTelegram = Boolean(notifications.telegram && notifications.telegram.sent);

  if (notifications.email && !notifications.email.sent && notifications.email.error) {
    console.warn("Email OTP failed:", notifications.email.error);
  }

  if (liveEmail || liveSms || liveWa) {
    const channels = [
      liveEmail ? `Email (${order.email})` : "",
      liveSms ? "SMS" : "",
      liveWa ? "WhatsApp" : ""
    ].filter(Boolean).join(" & ");
    showBootstrapToast(`Order saved! Automated ${channels} sent.`);
  } else if (liveTelegram) {
    showBootstrapToast("Order saved in MySQL & Telegram alert sent!");
  } else {
    showBootstrapToast(`Order ${order.orderId} saved in MySQL!`);
  }
}

function buildTrackingMessage(order) {
  const statusText = order.status === "Delivered"
    ? "Order Delivered"
    : (Date.now() >= order.deliverAt ? "Arrived at Doorstep (Waiting for OTP)" : "Out for Delivery (Arriving in 2 mins)");
  return `GreenBasket Fresh - Live Order Update\nOrder ID: ${order.orderId}\nCustomer: ${order.customerName}\nStatus: ${statusText}\nTotal: ₹${order.total} (${order.paymentMode})\nDelivery OTP: ${order.deliveryOtp}\n(Share this OTP with delivery partner to complete delivery)`;
}

function getWhatsAppLink(phone, message) {
  const digits = String(phone || "").replace(/\D/g, "");
  const fullPhone = digits.length === 10 ? "91" + digits : digits;
  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`;
}

function getSmsLink(phone, message) {
  const digits = String(phone || "").replace(/\D/g, "");
  return `sms:${digits}?body=${encodeURIComponent(message)}`;
}

function formatCountdown(msRemaining) {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const secs = String(totalSec % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function updateCartBadges() {
  const total = getCart().reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll(".cart-count-badge").forEach(el => {
    el.textContent = total;
  });
}

function showBootstrapToast(message) {
  const toastEl = document.getElementById("gbToast");
  const toastBody = document.getElementById("gbToastBody");
  if (!toastEl || !toastBody) return;
  toastBody.textContent = message;
  const toast = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3000 });
  toast.show();
}

function addToCart(productId, weightIndex = 0) {
  const product = catalogProducts.find(p => String(p.id) === String(productId));
  if (!product) return;

  const pack = product.weights[weightIndex] || product.weights[0];
  const unitPrice = Math.round(product.basePrice * pack.mult);
  const key = `${product.id}__${pack.label}`;

  const cart = getCart();
  const existing = cart.find(i => i.key === key);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      key,
      id: product.id,
      name: product.name,
      packLabel: pack.label,
      price: unitPrice,
      image: product.image,
      qty: 1
    });
  }

  saveCart(cart);
  showBootstrapToast(`Added ${product.name} (${pack.label}) to cart.`);
}

function getWishlist() {
  try {
    return JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];
  } catch {
    return [];
  }
}

function toggleWishlist(productId, btnEl) {
  let list = getWishlist();
  if (list.includes(productId)) {
    list = list.filter(id => id !== productId);
    if (btnEl) {
      btnEl.classList.remove("saved");
      btnEl.innerHTML = '<i class="bi bi-heart"></i>';
    }
    showBootstrapToast("Removed from saved items.");
  } else {
    list.push(productId);
    if (btnEl) {
      btnEl.classList.add("saved");
      btnEl.innerHTML = '<i class="bi bi-heart-fill"></i>';
    }
    showBootstrapToast("Saved to your favourites!");
  }
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(list));
}

function renderProductCard(product) {
  const defaultPrice = Math.round(product.basePrice * (product.weights[0]?.mult || 1));
  const optionsHtml = (product.weights || [])
    .map((w, idx) => `<option value="${idx}">${escapeHtml(w.label)}</option>`)
    .join("");
  const isSaved = getWishlist().includes(product.id);
  const safeId = escapeHtml(product.id);

  return `
    <div class="col-xl-3 col-lg-4 col-md-6">
      <div class="card product-card" data-product-id="${safeId}">
        <div class="product-img-wrap" onclick="openQuickView('${safeId}')">
          <span class="product-badge ${product.isOffer ? "offer" : ""}">${escapeHtml(product.badge)}</span>
          <button type="button" class="wishlist-btn ${isSaved ? "saved" : ""}" onclick="event.stopPropagation(); toggleWishlist('${safeId}', this)" aria-label="Save item">
            <i class="bi ${isSaved ? "bi-heart-fill" : "bi-heart"}"></i>
          </button>
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" onerror="this.onerror=null;this.src=GB_FALLBACK_IMG;" />
        </div>
        <div class="card-body d-flex flex-column">
          <div class="small-readable text-muted mb-1">${escapeHtml(product.category)}</div>
          <h3 class="card-title mb-1" style="cursor:pointer;" onclick="openQuickView('${safeId}')">${escapeHtml(product.name)}</h3>
          <p class="card-text small-readable flex-grow-1 mb-3">${escapeHtml(product.desc)}</p>
          <div class="mt-auto">
            <div class="d-flex align-items-center gap-2 mb-2">
              <select class="form-select form-select-sm" id="select-${safeId}" onchange="updateCardPrice('${safeId}', this.value)" aria-label="Select weight">
                ${optionsHtml}
              </select>
              <span class="product-price text-nowrap" id="price-${safeId}">₹${defaultPrice}</span>
            </div>
            <button type="button" class="btn btn-gb btn-sm w-100" onclick="handleAddClick('${safeId}')">
              <i class="bi bi-plus-lg me-1"></i> Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function updateCardPrice(productId, weightIdx) {
  const product = catalogProducts.find(p => String(p.id) === String(productId));
  if (!product) return;
  const pack = product.weights[Number(weightIdx)];
  const priceEl = document.getElementById(`price-${productId}`);
  if (priceEl && pack) {
    priceEl.textContent = `₹${Math.round(product.basePrice * pack.mult)}`;
  }
}

function handleAddClick(productId) {
  const select = document.getElementById(`select-${productId}`);
  const idx = select ? Number(select.value) : 0;
  addToCart(productId, idx);
}

/* Home Page */
function initHomePage() {
  const catGrid = document.getElementById("home-categories");
  if (catGrid) {
    catGrid.innerHTML = catalogCategories.map(cat => `
      <div class="col">
        <a href="shop.html?category=${encodeURIComponent(cat.slug)}" class="cat-card">
          <img src="${escapeHtml(cat.image)}" alt="${escapeHtml(cat.name)}" loading="lazy" onerror="this.onerror=null;this.src=GB_FALLBACK_IMG;" />
          <div class="p-3 text-center">
            <h3 class="mb-1" style="font-size: 0.95rem;">${escapeHtml(cat.name)}</h3>
            <span class="small-readable text-muted">${escapeHtml(cat.subtitle)}</span>
          </div>
        </a>
      </div>
    `).join("");
  }

  const featuredGrid = document.getElementById("home-featured");
  if (featuredGrid) {
    const featured = catalogProducts.filter(p => p.featured).slice(0, 8);
    featuredGrid.innerHTML = featured.map(renderProductCard).join("");
  }
}

/* Shop Page */
function initShopPage() {
  const grid = document.getElementById("shop-products");
  if (!grid) return;

  let activeCategory = "All";
  let searchQuery = "";
  let sortBy = "featured";

  const params = new URLSearchParams(window.location.search);
  const urlCat = params.get("category");
  const urlQ = params.get("q");
  if (urlCat) {
    activeCategory = urlCat;
    document.querySelectorAll(".filter-pill").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.category === activeCategory);
    });
  }
  if (urlQ) {
    searchQuery = urlQ;
    const sInput = document.getElementById("shop-search");
    if (sInput) sInput.value = urlQ;
  }

  function renderShop() {
    let list = [...catalogProducts];

    if (activeCategory !== "All") {
      list = list.filter(p => p.category === activeCategory);
    }

    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          p.desc.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price-asc") {
      list.sort((a, b) => a.basePrice * (a.weights[0]?.mult || 1) - b.basePrice * (b.weights[0]?.mult || 1));
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => b.basePrice * (b.weights[0]?.mult || 1) - a.basePrice * (a.weights[0]?.mult || 1));
    } else if (sortBy === "name-asc") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    const countEl = document.getElementById("shop-count");
    if (countEl) {
      countEl.innerHTML = `Showing <strong>${list.length}</strong> of <strong>${catalogProducts.length}</strong> fresh vegetables`;
    }

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="p-5 text-center border rounded-3 bg-white">
            <h3>No matching vegetables found</h3>
            <p class="mb-3">Try clearing your search or selecting another category.</p>
          </div>
        </div>
      `;
      return;
    }

    grid.innerHTML = list.map(renderProductCard).join("");
  }

  document.querySelectorAll(".filter-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = btn.dataset.category;
      renderShop();
    });
  });

  const searchInput = document.getElementById("shop-search");
  if (searchInput) {
    searchInput.addEventListener("input", e => {
      searchQuery = e.target.value;
      renderShop();
    });
  }

  const sortSelect = document.getElementById("shop-sort");
  if (sortSelect) {
    sortSelect.addEventListener("change", e => {
      sortBy = e.target.value;
      renderShop();
    });
  }

  renderShop();
}

/* Cart Page */
function initCartPage() {
  const listEl = document.getElementById("cart-items-list");
  if (!listEl) return;

  let modalTimer = null;

  function renderCart() {
    const cart = getCart();
    const emptyBox = document.getElementById("cart-empty");
    const contentRow = document.getElementById("cart-content");

    if (cart.length === 0) {
      emptyBox.classList.remove("d-none");
      contentRow.classList.add("d-none");
      return;
    }

    emptyBox.classList.add("d-none");
    contentRow.classList.remove("d-none");

    listEl.innerHTML = cart.map(item => `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 py-3 border-bottom">
        <div class="d-flex align-items-center gap-3">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="cart-thumb" onerror="this.onerror=null;this.src=GB_FALLBACK_IMG;" />
          <div>
            <h3 class="mb-1" style="font-size: 1rem;">${escapeHtml(item.name)}</h3>
            <div class="small-readable text-muted">${escapeHtml(item.packLabel)} · ₹${item.price} each</div>
            <button type="button" class="btn btn-link btn-sm text-danger p-0 text-decoration-none" onclick="removeCartItem('${escapeHtml(item.key)}')">Remove</button>
          </div>
        </div>
        <div class="d-flex align-items-center gap-3">
          <div class="btn-group btn-group-sm" role="group">
            <button type="button" class="btn btn-outline-secondary" onclick="changeCartQty('${escapeHtml(item.key)}', -1)">-</button>
            <span class="btn btn-light disabled fw-semibold text-dark px-3">${item.qty}</span>
            <button type="button" class="btn btn-outline-secondary" onclick="changeCartQty('${escapeHtml(item.key)}', 1)">+</button>
          </div>
          <strong style="min-width: 65px; text-align: right;">₹${item.price * item.qty}</strong>
        </div>
      </div>
    `).join("");

    const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const delivery = subtotal >= 299 ? 0 : 30;
    const appliedCoupon = (localStorage.getItem(COUPON_KEY) || "").toUpperCase();
    let discount = 0;
    if (appliedCoupon === "FRESH10") discount = Math.round(subtotal * 0.1);
    else if (appliedCoupon === "WELCOME20" && subtotal >= 100) discount = 20;

    const total = Math.max(0, subtotal - discount + delivery);

    document.getElementById("summary-subtotal").textContent = `₹${subtotal}`;
    document.getElementById("summary-delivery").textContent = delivery === 0 ? "FREE" : `₹${delivery}`;
    document.getElementById("summary-total").textContent = `₹${total}`;
    const btnTotalEl = document.getElementById("checkout-btn-total");
    if (btnTotalEl) btnTotalEl.textContent = `₹${total}`;

    const discountRow = document.getElementById("discount-row");
    const discountEl = document.getElementById("summary-discount");
    if (discountRow && discountEl) {
      if (discount > 0) {
        discountRow.classList.remove("d-none");
        discountEl.textContent = `-₹${discount}`;
      } else {
        discountRow.classList.add("d-none");
      }
    }

    const barEl = document.getElementById("free-delivery-bar");
    if (barEl) {
      barEl.style.width = `${Math.min(100, Math.round((subtotal / 299) * 100))}%`;
    }

    const noteEl = document.getElementById("free-delivery-note");
    noteEl.textContent = delivery === 0
      ? "You unlocked free doorstep delivery on this order."
      : `Add ₹${299 - subtotal} more to unlock free delivery.`;
  }

  window.changeCartQty = function (key, delta) {
    const cart = getCart();
    const item = cart.find(i => i.key === key);
    if (!item) return;
    item.qty += delta;
    saveCart(item.qty <= 0 ? cart.filter(i => i.key !== key) : cart);
    renderCart();
  };

  window.removeCartItem = function (key) {
    saveCart(getCart().filter(i => i.key !== key));
    renderCart();
  };

  const checkoutForm = document.getElementById("checkout-form");
  if (checkoutForm && !checkoutForm.dataset.bound) {
    checkoutForm.dataset.bound = "true";
    checkoutForm.addEventListener("submit", async e => {
      e.preventDefault();
      const cart = getCart();
      if (cart.length === 0) return;

      const submitBtn = checkoutForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Placing Order...";
      }

      try {
        const payload = {
          customerName: document.getElementById("cust-name").value.trim(),
          phone: document.getElementById("cust-phone").value.trim(),
          email: (document.getElementById("custEmail")?.value || "").trim(),
          address: document.getElementById("cust-address").value.trim(),
          slot: document.getElementById("delivery-slot").value,
          paymentMode: document.getElementById("payment-mode").value,
          couponCode: (localStorage.getItem(COUPON_KEY) || "").toUpperCase(),
          items: cart.map(i => ({ id: i.id, packLabel: i.packLabel, qty: i.qty }))
        };

        const data = await apiJson("/api/orders", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        const newOrder = data.order;
        notifyToastFromResult(data.notifications, newOrder);

        document.getElementById("modal-order-id").textContent = newOrder.orderId;
        document.getElementById("modal-order-meta").textContent = newOrder.email
          ? `Thank you, ${newOrder.customerName}. Delivery OTP is sent to ${newOrder.email}. Your order will deliver in 2 mins!`
          : `Thank you, ${newOrder.customerName}. Your order will deliver in 2 mins!`;

        const trackBtn = document.getElementById("modal-track-btn");
        if (trackBtn) {
          trackBtn.href = `track.html?orderId=${encodeURIComponent(newOrder.orderId)}`;
        }

        const otpEl = document.getElementById("modal-order-otp");
        if (otpEl) otpEl.textContent = newOrder.deliveryOtp;

        const msgText = buildTrackingMessage(newOrder);
        const waBtn = document.getElementById("modal-wa-btn");
        const smsBtn = document.getElementById("modal-sms-btn");
        if (waBtn) waBtn.href = getWhatsAppLink(newOrder.phone, msgText);
        if (smsBtn) smsBtn.href = getSmsLink(newOrder.phone, msgText);

        const modalCountdownEl = document.getElementById("modal-countdown-text");
        if (modalTimer) clearInterval(modalTimer);
        function tickModal() {
          const rem = newOrder.deliverAt - Date.now();
          if (rem <= 0) {
            modalCountdownEl.innerHTML = `<i class="bi bi-shield-lock-fill me-1"></i> Partner Arrived! Enter OTP on Track Order page.`;
            clearInterval(modalTimer);
          } else {
            modalCountdownEl.textContent = `Order will deliver in ${formatCountdown(rem)}`;
          }
        }
        tickModal();
        modalTimer = setInterval(tickModal, 1000);

        localStorage.removeItem(COUPON_KEY);
        const couponFb = document.getElementById("coupon-feedback");
        if (couponFb) couponFb.textContent = "";
        saveCart([]);
        checkoutForm.reset();

        const modal = new bootstrap.Modal(document.getElementById("orderConfirmModal"));
        modal.show();
      } catch (err) {
        console.error("Order failed:", err);
        showBootstrapToast(`Order failed: ${err.message}`);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Place Order (<span id="checkout-btn-total">₹0</span>)';
        }
        renderCart();
      }
    });
  }

  renderCart();
}

/* Track Order Page (MySQL Orders + Live Countdown + Server-Side OTP Verify) */
function initTrackPage() {
  const trackCard = document.getElementById("track-card");
  if (!trackCard) return;

  let activeTimer = null;
  let currentOrderId = null;

  function renderRecentOrdersList(orders) {
    const wrap = document.getElementById("recent-orders-wrap");
    const listEl = document.getElementById("recent-orders-list");
    if (!wrap || !listEl) return;

    if (!orders || orders.length === 0) {
      wrap.classList.add("d-none");
      return;
    }

    wrap.classList.remove("d-none");
    listEl.innerHTML = orders.map(o => {
      const isDelivered = o.status === "Delivered";
      const isAwaitingOtp = !isDelivered && Date.now() >= o.deliverAt;
      const badgeClass = isDelivered ? "text-bg-success" : (isAwaitingOtp ? "text-bg-primary" : "text-bg-warning");
      const badgeText = isDelivered ? "Order Delivered" : (isAwaitingOtp ? "Awaiting OTP" : "Delivering Soon");
      const isSelected = o.orderId === currentOrderId ? "border-success" : "";
      return `
        <div class="col-md-6 col-lg-4">
          <div class="p-3 bg-white border ${isSelected} rounded-3 h-100 d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-center mb-2">
                <strong>${escapeHtml(o.orderId)}</strong>
                <span class="badge rounded-pill ${badgeClass}">${badgeText}</span>
              </div>
              <p class="small-readable text-muted mb-1">${escapeHtml(o.customerName)} · ${o.items.length} item${o.items.length === 1 ? "" : "s"}</p>
              <p class="small-readable fw-semibold mb-3">Total: ₹${o.total}</p>
            </div>
            <button type="button" class="btn btn-gb-outline btn-sm w-100" onclick="selectTrackedOrder('${escapeHtml(o.orderId)}')">
              View Tracking
            </button>
          </div>
        </div>
      `;
    }).join("");
  }

  async function refreshRecentOrders() {
    try {
      const orders = await fetchOrders();
      renderRecentOrdersList(orders);
      return orders;
    } catch (err) {
      showBootstrapToast("Could not load orders from MySQL.");
      return [];
    }
  }

  function setStepState(stepNum, state) {
    const el = document.getElementById(`step-${stepNum}`);
    if (!el) return;
    el.classList.remove("active", "completed");
    if (state) el.classList.add(state);
  }

  async function loadOrder(orderId) {
    const emptyEl = document.getElementById("track-empty");
    let orders = [];
    let order = null;

    try {
      orders = await fetchOrders();
      if (orders.length === 0) {
        emptyEl.classList.remove("d-none");
        trackCard.classList.add("d-none");
        renderRecentOrdersList([]);
        return;
      }

      if (orderId) {
        order = orders.find(o => o.orderId.toLowerCase() === orderId.toLowerCase()) || null;
        if (!order) {
          showBootstrapToast(`Order ID "${orderId}" not found.`);
          renderRecentOrdersList(orders);
          return;
        }
      } else {
        order = orders[0];
      }
    } catch (err) {
      showBootstrapToast(`Database error: ${err.message}`);
      return;
    }

    currentOrderId = order.orderId;
    emptyEl.classList.add("d-none");
    trackCard.classList.remove("d-none");

    document.getElementById("track-order-id").textContent = order.orderId;
    document.getElementById("track-cust-name").textContent = order.customerName;
    document.getElementById("track-cust-phone").textContent = order.phone;
    document.getElementById("track-cust-address").textContent = order.address;
    document.getElementById("track-payment").textContent = order.paymentMode;
    document.getElementById("track-total").textContent = `₹${order.total}`;

    const itemsListEl = document.getElementById("track-items-list");
    itemsListEl.innerHTML = order.items.map(item => `
      <div class="d-flex align-items-center justify-content-between py-2 border-bottom">
        <div class="d-flex align-items-center gap-3">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="cart-thumb" style="width: 48px; height: 48px;" onerror="this.onerror=null;this.src=GB_FALLBACK_IMG;" />
          <div>
            <div class="fw-semibold small-readable">${escapeHtml(item.name)}</div>
            <div class="small-readable text-muted">${escapeHtml(item.packLabel)} × ${item.qty}</div>
          </div>
        </div>
        <strong class="small-readable">₹${item.price * item.qty}</strong>
      </div>
    `).join("");

    if (activeTimer) clearInterval(activeTimer);

    const bannerEl = document.getElementById("countdown-banner");
    const headlineEl = document.getElementById("countdown-headline");
    const subtextEl = document.getElementById("countdown-subtext");
    const clockEl = document.getElementById("countdown-clock");
    const statusBadge = document.getElementById("track-status-badge");
    const progressBar = document.getElementById("track-progress-bar");
    const step4Sub = document.getElementById("step-4-sub");
    const otpBox = document.getElementById("otp-verify-box");
    const otpDisplay = document.getElementById("track-otp-display");
    const waTrackBtn = document.getElementById("track-wa-btn");
    const smsTrackBtn = document.getElementById("track-sms-btn");
    const alertLogEl = document.getElementById("live-alert-log");
    const otpForm = document.getElementById("otp-verify-form");
    const otpInput = document.getElementById("otp-verify-input");
    const otpErr = document.getElementById("otp-verify-error");

    if (otpDisplay) otpDisplay.textContent = order.deliveryOtp;

    function updateAlertLinks() {
      const msg = buildTrackingMessage(order);
      if (waTrackBtn) waTrackBtn.href = getWhatsAppLink(order.phone, msg);
      if (smsTrackBtn) smsTrackBtn.href = getSmsLink(order.phone, msg);
    }
    updateAlertLinks();

    if (otpForm) {
      otpForm.onsubmit = async e => {
        e.preventDefault();
        const entered = (otpInput.value || "").trim();
        const vBtn = otpForm.querySelector('button[type="submit"]');
        if (vBtn) vBtn.disabled = true;

        try {
          const data = await apiJson(`/api/orders/${encodeURIComponent(order.orderId)}/verify-otp`, {
            method: "POST",
            body: JSON.stringify({ otp: entered })
          });
          otpErr.classList.add("d-none");
          order = data.order;
          otpInput.value = "";
          notifyToastFromResult(data.notifications, order);
          tickTracking();
          updateAlertLinks();
          refreshRecentOrders();
        } catch (err) {
          otpErr.textContent = err.message || "Incorrect OTP. Please try again.";
          otpErr.classList.remove("d-none");
        } finally {
          if (vBtn) vBtn.disabled = false;
        }
      };
    }

    function tickTracking() {
      const now = Date.now();
      const remaining = order.deliverAt - now;
      const elapsed = now - order.createdAt;
      const pct = Math.min(95, Math.max(8, Math.round((elapsed / DELIVERY_DURATION_MS) * 95)));
      const notifyTarget = order.email
        ? `Email OTP (${escapeHtml(order.email)})`
        : `SMS &amp; WhatsApp Alert (${escapeHtml(order.phone)})`;

      if (order.status === "Delivered") {
        bannerEl.classList.add("delivered");
        if (otpBox) otpBox.classList.add("d-none");
        headlineEl.innerHTML = `<i class="bi bi-check-circle-fill text-success me-2"></i>Order Delivered`;
        subtextEl.textContent = "OTP verified! Your fresh vegetables have been handed over at your doorstep.";
        clockEl.innerHTML = `<i class="bi bi-check2-all me-1"></i> Delivered`;

        statusBadge.className = "badge rounded-pill text-bg-success fs-6 px-3 py-2";
        statusBadge.textContent = "Order Delivered";

        progressBar.classList.remove("progress-bar-striped", "progress-bar-animated");
        progressBar.style.width = "100%";

        setStepState(1, "completed");
        setStepState(2, "completed");
        setStepState(3, "completed");
        setStepState(4, "completed");
        step4Sub.textContent = "OTP Verified ✓";

        if (alertLogEl) {
          const deliveredLabel = order.email ? `Email (${escapeHtml(order.email)})` : "SMS &amp; WhatsApp";
          alertLogEl.innerHTML = `<i class="bi bi-check-all text-success me-1"></i><strong>${deliveredLabel} Sent:</strong> Order ${escapeHtml(order.orderId)} delivered successfully after OTP verification.`;
        }
        clearInterval(activeTimer);
      } else if (remaining <= 0) {
        bannerEl.classList.remove("delivered");
        if (otpBox) otpBox.classList.remove("d-none");
        headlineEl.innerHTML = `<i class="bi bi-bell-fill text-warning me-2"></i>Partner Arrived — Waiting for OTP`;
        subtextEl.textContent = `Please enter your 4-digit Delivery OTP (${order.deliveryOtp}) below to complete delivery.`;
        clockEl.textContent = "OTP Required";

        statusBadge.className = "badge rounded-pill text-bg-primary fs-6 px-3 py-2";
        statusBadge.textContent = "Awaiting OTP";

        progressBar.classList.remove("progress-bar-striped", "progress-bar-animated");
        progressBar.style.width = "92%";

        setStepState(1, "completed");
        setStepState(2, "completed");
        setStepState(3, "completed");
        setStepState(4, "active");
        step4Sub.textContent = "Enter OTP to complete";

        if (alertLogEl) {
          alertLogEl.innerHTML = `<i class="bi bi-envelope-check-fill text-success me-1"></i><strong>${notifyTarget}:</strong> "Your GreenBasket partner has arrived! Share OTP <strong>${escapeHtml(order.deliveryOtp)}</strong> to complete delivery."`;
        }

        if (!order.arrivedNotified) {
          order.arrivedNotified = true;
          apiJson(`/api/orders/${encodeURIComponent(order.orderId)}/arrived`, { method: "POST" }).catch(() => {});
        }
        updateAlertLinks();
        clearInterval(activeTimer);
        refreshRecentOrders();
      } else {
        bannerEl.classList.remove("delivered");
        if (otpBox) otpBox.classList.add("d-none");
        const formatted = formatCountdown(remaining);
        headlineEl.textContent = `Order will deliver in 2 mins (${formatted} left)`;
        clockEl.textContent = formatted;
        progressBar.style.width = `${pct}%`;

        statusBadge.className = "badge rounded-pill text-bg-warning fs-6 px-3 py-2";
        progressBar.classList.add("progress-bar-striped", "progress-bar-animated");

        if (elapsed < 30000) {
          statusBadge.textContent = "Packing Fresh";
          subtextEl.textContent = "Our team is hand-sorting and packing your fresh vegetables.";
          setStepState(1, "completed");
          setStepState(2, "active");
          setStepState(3, "");
          setStepState(4, "");
          step4Sub.textContent = "OTP needed at door";
          if (alertLogEl) {
            alertLogEl.innerHTML = `<i class="bi bi-envelope-check-fill text-success me-1"></i><strong>${notifyTarget}:</strong> "Order ${escapeHtml(order.orderId)} confirmed &amp; packing! Keep OTP <strong>${escapeHtml(order.deliveryOtp)}</strong> ready."`;
          }
        } else {
          statusBadge.textContent = "Out for Delivery";
          subtextEl.textContent = "Our delivery partner is on the way to your doorstep.";
          setStepState(1, "completed");
          setStepState(2, "completed");
          setStepState(3, "active");
          setStepState(4, "");
          step4Sub.textContent = "Arriving in " + formatted;
          if (alertLogEl) {
            alertLogEl.innerHTML = `<i class="bi bi-envelope-check-fill text-success me-1"></i><strong>${notifyTarget}:</strong> "Out for delivery! Reaching in ${formatted}. Your Delivery OTP is <strong>${escapeHtml(order.deliveryOtp)}</strong>."`;
          }
        }
      }
    }

    tickTracking();
    activeTimer = setInterval(tickTracking, 1000);
    renderRecentOrdersList(orders);
  }

  window.selectTrackedOrder = function (orderId) {
    loadOrder(orderId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const searchForm = document.getElementById("track-search-form");
  if (searchForm) {
    searchForm.addEventListener("submit", e => {
      e.preventDefault();
      const val = document.getElementById("track-order-input").value.trim();
      if (val) loadOrder(val);
    });
  }

  const params = new URLSearchParams(window.location.search);
  loadOrder(params.get("orderId"));
}

/* Contact Page (Saves Inquiries to MySQL) */
function initContactPage() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      await apiJson("/api/inquiries", {
        method: "POST",
        body: JSON.stringify({
          name: document.getElementById("c-name").value.trim(),
          phone: document.getElementById("c-phone").value.trim(),
          type: document.getElementById("c-type").value,
          message: document.getElementById("c-msg").value.trim()
        })
      });
      showBootstrapToast("Thank you! Your inquiry is saved. Our team will contact you within 2 hours.");
      form.reset();
    } catch (err) {
      showBootstrapToast(`Could not submit inquiry: ${err.message}`);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/* ==========================================================================
   Quick View Modal, Slide-out Mini Cart Drawer & Coupons
   ========================================================================== */
function injectCustomerModals() {
  if (!document.getElementById("quickViewModal")) {
    const div = document.createElement("div");
    div.innerHTML = `
      <div class="modal fade" id="quickViewModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered modal-lg">
          <div class="modal-content overflow-hidden">
            <div class="row g-0">
              <div class="col-md-5 bg-light">
                <img id="qv-img" src="" alt="" style="width:100%;height:100%;min-height:240px;object-fit:cover;" />
              </div>
              <div class="col-md-7 p-4 d-flex flex-column">
                <div class="d-flex justify-content-between align-items-start mb-1">
                  <span class="badge text-bg-success-subtle text-success border border-success-subtle" id="qv-cat"></span>
                  <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <h3 class="h4 mb-2" id="qv-name"></h3>
                <p class="small-readable text-muted mb-3" id="qv-desc"></p>
                <div class="p-2 px-3 bg-light rounded border small-readable mb-3">
                  <i class="bi bi-check-circle-fill text-success me-1"></i> Harvested at 5 AM · Digital scale packed · 4-hour freshness guarantee
                </div>
                <div class="d-flex align-items-center gap-3 mt-auto mb-3">
                  <select id="qv-weight" class="form-select form-select-sm" style="max-width:140px;"></select>
                  <span class="fs-4 fw-bold text-success" id="qv-price">₹0</span>
                </div>
                <button type="button" id="qv-add-btn" class="btn btn-gb w-100 py-2">
                  <i class="bi bi-cart-plus me-1"></i> Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="offcanvas offcanvas-end" tabindex="-1" id="miniCartDrawer" aria-labelledby="miniCartTitle">
        <div class="offcanvas-header border-bottom">
          <h5 class="offcanvas-title fw-bold" id="miniCartTitle"><i class="bi bi-cart3 text-success me-2"></i>Your Basket</h5>
          <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
        </div>
        <div class="offcanvas-body d-flex flex-column">
          <div id="mini-cart-progress" class="mb-3"></div>
          <div id="mini-cart-items" class="flex-grow-1 overflow-auto"></div>
          <div id="mini-cart-footer" class="pt-3 border-top mt-3"></div>
        </div>
      </div>
    `;
    document.body.appendChild(div);
  }
}

window.openQuickView = function (productId) {
  const p = catalogProducts.find(x => String(x.id) === String(productId));
  if (!p) return;
  document.getElementById("qv-img").src = p.image;
  document.getElementById("qv-cat").textContent = p.category;
  document.getElementById("qv-name").textContent = p.name;
  document.getElementById("qv-desc").textContent = p.desc;

  const sel = document.getElementById("qv-weight");
  sel.innerHTML = (p.weights || []).map((w, idx) => `<option value="${idx}">${escapeHtml(w.label)}</option>`).join("");

  const updateQvPrice = () => {
    const w = p.weights[Number(sel.value)] || p.weights[0];
    document.getElementById("qv-price").textContent = `₹${Math.round(p.basePrice * w.mult)}`;
  };
  sel.onchange = updateQvPrice;
  updateQvPrice();

  document.getElementById("qv-add-btn").onclick = () => {
    addToCart(p.id, Number(sel.value));
    bootstrap.Modal.getInstance(document.getElementById("quickViewModal")).hide();
  };

  new bootstrap.Modal(document.getElementById("quickViewModal")).show();
};

function renderMiniCartDrawer() {
  const itemsEl = document.getElementById("mini-cart-items");
  const progEl = document.getElementById("mini-cart-progress");
  const footEl = document.getElementById("mini-cart-footer");
  if (!itemsEl) return;

  const cart = getCart();
  if (cart.length === 0) {
    progEl.innerHTML = "";
    itemsEl.innerHTML = `<div class="text-center py-5 text-muted"><i class="bi bi-basket2 fs-1 d-block mb-2 text-success opacity-50"></i>Your basket is empty.<div class="mt-3"><a href="shop.html" class="btn btn-gb btn-sm">Browse Vegetables</a></div></div>`;
    footEl.innerHTML = "";
    return;
  }

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const pct = Math.min(100, Math.round((subtotal / 299) * 100));
  progEl.innerHTML = `
    <div class="small-readable text-success mb-1">${subtotal >= 299 ? "🎉 Free delivery unlocked!" : `Add ₹${299 - subtotal} more for FREE delivery`}</div>
    <div class="progress" style="height: 6px;"><div class="progress-bar bg-success" style="width:${pct}%"></div></div>
  `;

  itemsEl.innerHTML = cart.map(item => `
    <div class="mini-cart-item">
      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" onerror="this.onerror=null;this.src=GB_FALLBACK_IMG;" />
      <div class="flex-grow-1 min-w-0">
        <div class="fw-semibold small-readable text-truncate">${escapeHtml(item.name)}</div>
        <div class="text-muted" style="font-size:0.8rem;">${escapeHtml(item.packLabel)} · ₹${item.price} × ${item.qty}</div>
      </div>
      <div class="d-flex align-items-center gap-1">
        <button class="btn btn-outline-secondary btn-sm py-0 px-2" onclick="miniCartQty('${escapeHtml(item.key)}', -1)">-</button>
        <button class="btn btn-outline-secondary btn-sm py-0 px-2" onclick="miniCartQty('${escapeHtml(item.key)}', 1)">+</button>
      </div>
    </div>
  `).join("");

  footEl.innerHTML = `
    <div class="d-flex justify-content-between fw-bold mb-3">
      <span>Subtotal</span>
      <span class="text-success">₹${subtotal}</span>
    </div>
    <a href="cart.html" class="btn btn-gb w-100 py-2">Proceed to Checkout</a>
  `;
}

window.miniCartQty = function (key, delta) {
  const cart = getCart();
  const item = cart.find(i => i.key === key);
  if (!item) return;
  item.qty += delta;
  saveCart(item.qty <= 0 ? cart.filter(i => i.key !== key) : cart);
  renderMiniCartDrawer();
  if (document.getElementById("cart-items-list")) initCartPage();
};

document.addEventListener("DOMContentLoaded", async () => {
  injectCustomerModals();
  updateCartBadges();

  if (!window.location.pathname.endsWith("cart.html")) {
    document.querySelectorAll(".cart-pill").forEach(pill => {
      pill.addEventListener("click", e => {
        e.preventDefault();
        renderMiniCartDrawer();
        bootstrap.Offcanvas.getOrCreateInstance(document.getElementById("miniCartDrawer")).show();
      });
    });
  }

  const applyCouponBtn = document.getElementById("apply-coupon-btn");
  if (applyCouponBtn) {
    applyCouponBtn.addEventListener("click", () => {
      const code = (document.getElementById("coupon-input").value || "").trim().toUpperCase();
      const fb = document.getElementById("coupon-feedback");
      if (code === "FRESH10" || code === "WELCOME20") {
        localStorage.setItem(COUPON_KEY, code);
        fb.innerHTML = `<span class="text-success fw-semibold"><i class="bi bi-check-circle-fill me-1"></i>Coupon ${escapeHtml(code)} applied!</span>`;
      } else {
        localStorage.removeItem(COUPON_KEY);
        fb.innerHTML = `<span class="text-danger">Invalid code. Try <strong>FRESH10</strong> or <strong>WELCOME20</strong>.</span>`;
      }
      initCartPage();
    });
  }

  await loadCatalog();
  initHomePage();
  initShopPage();
  initCartPage();
  initTrackPage();
  initContactPage();
});