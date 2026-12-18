/* ==========================================================================
   GreenBasket Advanced AI Shopping Assistant (v2.1 - MySQL Connected)
   Features:
   - Multi-turn chat memory across pages (localStorage) + Clear Chat
   - Voice Input (Web Speech API mic button)
   - Real Agentic Cart Actions: "Add 1kg tomato and 500g onion", "Remove onion", "Clear cart"
   - Real MySQL Order Placement via POST /api/orders (triggers Email OTP & Telegram alert)
   - Smart Budget Meal Planner: "Plan ₹300 weekly basket"
   - Health, Nutrition & Storage Advisor (diabetes, iron, weight loss, storage tips)
   - Live 2-min Order Tracking integration from MySQL
   - Optional Gemini API mode with multi-turn memory & auto cart/order actions
   ========================================================================== */

(function () {
  const GEMINI_KEY_STORAGE = "greenbasket_gemini_api_key";
  const CHAT_HISTORY_KEY = "greenbasket_ai_chat_history_v2";
  let lastSuggestedIds = [];
  let checkoutFlow = null; // { step: 'name'|'phone'|'address'|'payment', name, phone, address, payment }

  function getCatalogProducts() {
    if (typeof catalogProducts !== "undefined" && Array.isArray(catalogProducts) && catalogProducts.length > 0) {
      return catalogProducts;
    }
    return typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS) ? PRODUCTS : [];
  }

  async function aiFetchOrders() {
    if (typeof fetchOrders === "function") {
      return await fetchOrders();
    }
    const res = await fetch("/api/orders");
    const data = await res.json().catch(() => ({}));
    return res.ok && data.ok ? (data.orders || []) : [];
  }

  const RECIPE_MAP = [
    {
      keywords: ["sambar", "sambhar", "kuzhambu", "kuzambu"],
      title: "South Indian Sambar Essentials",
      note: "Fresh hand-picked vegetables for authentic home-style sambar:",
      ids: ["sambar-onion", "country-tomato", "ooty-carrot", "brinjal-purple", "white-radish", "curry-leaves"]
    },
    {
      keywords: ["rasam"],
      title: "Fresh Rasam Pack",
      note: "Tangy, aromatic essentials for hot South Indian rasam:",
      ids: ["country-tomato", "coriander-leaves", "curry-leaves", "country-garlic", "green-chili"]
    },
    {
      keywords: ["biryani", "biriyani", "pulao", "pulav"],
      title: "Veg Biryani / Pulao Pack",
      note: "Perfect fresh vegetables and herbs for fragrant veg biryani:",
      ids: ["red-onion", "hybrid-tomato", "ooty-carrot", "french-beans", "green-peas", "mint-leaves", "coriander-leaves"]
    },
    {
      keywords: ["salad", "diet", "weight loss", "keto", "gym", "low calorie"],
      title: "Fresh Salad & Weight-Loss Picks",
      note: "Low-calorie, high-fiber crunchy vegetables for daily salads:",
      ids: ["green-lettuce", "green-cucumber", "green-broccoli", "cherry-tomato", "yellow-bell-pepper", "red-cabbage"]
    },
    {
      keywords: ["poriyal", "stir fry", "roast"],
      title: "Quick Poriyal & Stir-Fry Picks",
      note: "Crisp everyday vegetables ideal for South Indian poriyal:",
      ids: ["ladies-finger", "french-beans", "ooty-carrot", "green-cabbage", "ivy-gourd", "cluster-beans"]
    },
    {
      keywords: ["pasta", "noodles", "pizza", "chinese", "fried rice"],
      title: "Pasta & Fried Rice Veggies",
      note: "Colorful, crunchy vegetables for noodles, pasta, and fried rice:",
      ids: ["green-capsicum", "red-bell-pepper", "yellow-bell-pepper", "button-mushroom", "sweet-corn", "spring-onion"]
    },
    {
      keywords: ["kootu", "masiyal", "keerai"],
      title: "Healthy Keerai & Kootu Picks",
      note: "Morning-harvested greens and gourds for nutritious kootu:",
      ids: ["fresh-spinach", "arai-keerai", "siru-keerai", "methi-leaves", "bottle-gourd", "yellow-pumpkin"]
    }
  ];

  const HEALTH_MAP = [
    {
      keywords: ["diabetes", "diabetic", "sugar", "blood sugar"],
      title: "Diabetes-Friendly Vegetables",
      note: "Low-glycemic, fiber-rich vegetables that help manage blood sugar:",
      ids: ["bitter-gourd", "ladies-finger", "fresh-spinach", "green-broccoli", "bottle-gourd", "green-cucumber"]
    },
    {
      keywords: ["iron", "hemoglobin", "anemia", "blood"],
      title: "Iron-Rich Vegetables",
      note: "Best natural iron-rich picks from our fresh harvest:",
      ids: ["fresh-spinach", "fresh-beetroot", "methi-leaves", "arai-keerai", "green-broccoli"]
    },
    {
      keywords: ["vitamin c", "immunity", "cold", "cough"],
      title: "Immunity & Vitamin C Boosters",
      note: "Fresh picks rich in Vitamin C and natural antioxidants:",
      ids: ["fresh-lemon", "red-bell-pepper", "yellow-bell-pepper", "green-broccoli", "fresh-ginger", "country-garlic"]
    },
    {
      keywords: ["protein", "muscle", "fitness"],
      title: "Plant-Protein Vegetables",
      note: "Higher-protein vegetables to support your daily fitness meals:",
      ids: ["green-peas", "green-broccoli", "button-mushroom", "fresh-spinach", "broad-beans", "sweet-corn"]
    }
  ];

  const SYNONYMS = {
    thakkali: "tomato",
    takali: "tomato",
    vengayam: "onion",
    venkayam: "onion",
    urulaikizhangu: "potato",
    urulai: "potato",
    vendakkai: "ladies finger",
    vendakai: "ladies finger",
    kathirikkai: "brinjal",
    kathirikai: "brinjal",
    mullangi: "radish",
    pavakkai: "bitter gourd",
    pavakai: "bitter gourd",
    sorakkai: "bottle gourd",
    sorakai: "bottle gourd",
    kovakkai: "ivy gourd",
    avarakkai: "broad beans",
    kothavarangai: "cluster beans",
    pudina: "mint",
    karuveppilai: "curry leaves",
    kothamalli: "coriander",
    milagai: "chili",
    elumichai: "lemon",
    inji: "ginger",
    poondu: "garlic",
    pattani: "peas",
    muttaikose: "cabbage",
    vellarikkai: "cucumber",
    parangikkai: "pumpkin",
    kudaimilagai: "capsicum",
    palak: "spinach"
  };

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveHistory(list) {
    localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(list.slice(-24)));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectWidget() {
    if (document.getElementById("gb-ai-fab")) return;

    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
      <button type="button" id="gb-ai-fab" class="ai-fab" aria-label="Open AI Shopping Assistant">
        <i class="bi bi-stars"></i>
        <span>AI Assist</span>
      </button>

      <section id="gb-ai-panel" class="ai-chat-panel" aria-label="GreenBasket AI Shopping Assistant">
        <div class="ai-chat-header">
          <div class="ai-chat-header-title">
            <span class="ai-avatar"><i class="bi bi-stars"></i></span>
            <div>
              <div class="fw-semibold" style="font-size: 0.95rem; line-height: 1.2;">GreenBasket AI Assist</div>
              <div style="font-size: 0.78rem; opacity: 0.88;" id="ai-mode-label">Smart AI Agent · Online</div>
            </div>
          </div>
          <div class="d-flex gap-1">
            <button type="button" class="ai-header-btn" id="ai-clear-btn" title="Clear Chat">
              <i class="bi bi-trash3"></i>
            </button>
            <button type="button" class="ai-header-btn" id="ai-settings-toggle" title="Optional Gemini API Key">
              <i class="bi bi-gear"></i>
            </button>
            <button type="button" class="ai-header-btn" id="ai-close-btn" title="Close">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
        </div>

        <div id="ai-settings-bar" class="ai-settings-bar d-none">
          <div class="fw-semibold mb-1">Connect Gemini API Key</div>
          <p class="mb-2 text-muted" style="font-size: 0.8rem;">
            Paste your Google AI Studio Gemini API key to chat freely with live Gemini AI.
          </p>
          <div class="input-group input-group-sm mb-1">
            <input type="password" id="ai-api-key-input" class="form-control" placeholder="AIzaSy..." />
            <button type="button" class="btn btn-gb" id="ai-save-key-btn">Save &amp; Test</button>
          </div>
          <div id="ai-key-status" style="font-size: 0.78rem;"></div>
        </div>

        <div id="ai-chat-messages" class="ai-chat-messages"></div>

        <div class="ai-quick-chips" id="ai-quick-chips">
          <button type="button" class="ai-chip" data-q="Add 1 kg tomato and 500g onion">Add 1kg tomato &amp; onion</button>
          <button type="button" class="ai-chip" data-q="Plan ₹300 weekly basket">Plan ₹300 basket</button>
          <button type="button" class="ai-chip" data-q="Diabetes friendly veggies">Diabetes friendly</button>
          <button type="button" class="ai-chip" data-q="Track my order">Track order</button>
          <button type="button" class="ai-chip" data-q="My cart">My cart</button>
        </div>

        <form id="ai-chat-form" class="ai-chat-form">
          <button type="button" id="ai-mic-btn" class="ai-mic-btn" title="Voice Input">
            <i class="bi bi-mic-fill"></i>
          </button>
          <input type="text" id="ai-chat-input" placeholder="Try: Add 1kg tomato, Plan ₹300..." autocomplete="off" />
          <button type="submit" class="btn btn-gb btn-sm px-3" aria-label="Send">
            <i class="bi bi-send-fill"></i>
          </button>
        </form>
      </section>
    `;
    document.body.appendChild(wrapper);
  }

  function setQuickChips(chips) {
    const bar = document.getElementById("ai-quick-chips");
    if (!bar || !chips || chips.length === 0) return;
    bar.innerHTML = chips
      .map(c => `<button type="button" class="ai-chip" data-q="${escapeHtml(c.q)}">${escapeHtml(c.label)}</button>`)
      .join("");
    bar.querySelectorAll(".ai-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        window._aiSendMessage(btn.dataset.q);
      });
    });
  }

  function appendMessage(htmlContent, sender = "bot", persist = true) {
    const box = document.getElementById("ai-chat-messages");
    if (!box) return;
    const div = document.createElement("div");
    div.className = `ai-msg ${sender}`;
    div.innerHTML = htmlContent;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;

    if (persist) {
      const history = getHistory();
      history.push({ sender, html: htmlContent });
      saveHistory(history);
    }
  }

  function showTyping() {
    const box = document.getElementById("ai-chat-messages");
    if (!box) return;
    const div = document.createElement("div");
    div.id = "ai-typing-indicator";
    div.className = "ai-msg bot ai-typing";
    div.innerHTML = "<span></span><span></span><span></span>";
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function hideTyping() {
    const el = document.getElementById("ai-typing-indicator");
    if (el) el.remove();
  }

  function renderMiniProducts(items) {
    lastSuggestedIds = items.map(p => p.id);
    const fallback = typeof GB_FALLBACK_IMG !== "undefined" ? GB_FALLBACK_IMG : "https://placehold.co/400x300/ecfdf5/16a34a?text=Fresh+Veg";
    return items
      .map(p => {
        const defaultPack = p.weights[0];
        const price = Math.round(p.basePrice * defaultPack.mult);
        return `
          <div class="ai-mini-product">
            <img src="${p.image}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='${fallback}';" />
            <div class="ai-mini-product-info">
              <div class="ai-mini-product-name" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</div>
              <div class="text-muted" style="font-size: 0.8rem;">${defaultPack.label} · <strong>₹${price}</strong></div>
            </div>
            <button type="button" class="btn btn-gb btn-sm py-1 px-2" style="font-size: 0.78rem;" onclick="aiAddSingle('${p.id}', 0)">
              + Add
            </button>
          </div>
        `;
      })
      .join("");
  }

  function normalizeQuery(text) {
    let q = text.toLowerCase().trim();
    Object.keys(SYNONYMS).forEach(tamilWord => {
      if (q.includes(tamilWord)) {
        q += " " + SYNONYMS[tamilWord];
      }
    });
    return q;
  }

  function findBestProduct(fragment) {
    const prods = getCatalogProducts();
    const norm = normalizeQuery(fragment);
    const words = norm.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(w => w.length >= 3);
    let best = null;
    let bestScore = 0;

    for (const p of prods) {
      const nameLow = p.name.toLowerCase();
      let score = 0;
      for (const w of words) {
        if (nameLow.includes(w)) score += 3;
      }
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    return bestScore >= 3 ? best : null;
  }

  function pickWeightIndex(product, fragment) {
    const f = fragment.toLowerCase();
    let targetLabel = null;
    if (f.includes("2 kg") || f.includes("2kg")) targetLabel = "2 kg";
    else if (f.includes("1 kg") || f.includes("1kg") || f.includes("one kg")) targetLabel = "1 kg";
    else if (f.includes("500 g") || f.includes("500g") || f.includes("half kg") || f.includes("ara kg")) targetLabel = "500 g";
    else if (f.includes("250 g") || f.includes("250g") || f.includes("kal kg")) targetLabel = "250 g";
    else if (f.includes("2 bunch") || f.includes("2 pack")) return product.weights.length > 1 ? 1 : 0;

    if (targetLabel) {
      const idx = product.weights.findIndex(w => w.label.toLowerCase() === targetLabel);
      if (idx !== -1) return idx;
    }
    return 0;
  }

  function refreshCartPageIfOpen() {
    if (document.getElementById("cart-items-list") && typeof initCartPage === "function") {
      initCartPage();
    }
  }

  // Saves AI orders directly to MySQL via POST /api/orders
  async function aiExecutePlaceOrder(customerName, phone, address, paymentMode, email = "") {
    const cart = typeof getCart === "function" ? getCart() : [];
    if (cart.length === 0) {
      return { ok: false, error: "Your cart is empty. Please add vegetables first!" };
    }

    const cleanName = (customerName || "").trim();
    const cleanPhone = (phone || "").replace(/\D/g, "");
    const cleanAddress = (address || "").trim();
    const cleanPayment = (paymentMode || "").trim() || "UPI";
    const cleanEmail = (email || "").trim();

    if (!cleanName || cleanPhone.length < 10 || !cleanAddress) {
      return {
        ok: false,
        error: "Please provide your Name, 10-digit Phone Number, Delivery Address, and Payment Method (UPI or Cash on Delivery)."
      };
    }

    try {
      const payload = {
        customerName: cleanName,
        phone: cleanPhone.slice(-10),
        email: cleanEmail,
        address: cleanAddress,
        slot: "Express (2 mins)",
        paymentMode: cleanPayment,
        couponCode: (localStorage.getItem("greenbasket_coupon_v1") || "").toUpperCase(),
        items: cart.map(i => ({ id: i.id, packLabel: i.packLabel, qty: i.qty }))
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        return { ok: false, error: data.error || `Order failed (${res.status})` };
      }

      const savedOrder = data.order;
      localStorage.removeItem("greenbasket_coupon_v1");
      if (typeof saveCart === "function") saveCart([]);
      refreshCartPageIfOpen();

      if (typeof notifyToastFromResult === "function") {
        notifyToastFromResult(data.notifications, savedOrder);
      } else if (typeof showBootstrapToast === "function") {
        showBootstrapToast(`Order ${savedOrder.orderId} saved in MySQL!`);
      }

      return { ok: true, order: savedOrder };
    } catch (err) {
      console.error("AI order API error:", err);
      return { ok: false, error: `Could not save order to MySQL: ${err.message}` };
    }
  }

  function buildOrderConfirmedCard(order) {
    return `
      <div class="mt-2 p-2 rounded border border-success bg-success-subtle text-dark" style="font-size:0.83rem;">
        <div class="fw-bold text-success mb-1"><i class="bi bi-check-circle-fill me-1"></i> Order Placed: ${escapeHtml(order.orderId)}</div>
        <div><strong>Name:</strong> ${escapeHtml(order.customerName)} · <strong>Phone:</strong> ${escapeHtml(order.phone)}</div>
        <div><strong>Address:</strong> ${escapeHtml(order.address)}</div>
        <div><strong>Payment:</strong> ${escapeHtml(order.paymentMode)} · <strong>Total:</strong> ₹${order.total}</div>
        <div class="text-success fw-semibold mt-1">⏱ Order will deliver in 2 mins! · Delivery OTP: <strong>${escapeHtml(order.deliveryOtp || "----")}</strong></div>
        <a href="track.html?orderId=${encodeURIComponent(order.orderId)}" class="btn btn-gb btn-sm w-100 mt-2">
          <i class="bi bi-geo-alt-fill me-1"></i> Track Live Order
        </a>
      </div>
    `;
  }

  /* Smart Agentic Local Engine */
  async function handleSmartAgentReply(rawText) {
    const q = normalizeQuery(rawText);
    const prods = getCatalogProducts();

    // 0. Active Step-by-Step Checkout Flow (collects real Name, Phone, Address, Payment)
    if (checkoutFlow) {
      if (q === "cancel" || q === "stop" || q === "cancel order") {
        checkoutFlow = null;
        return `Order checkout cancelled. Your items are still safe in your cart.`;
      }

      if (checkoutFlow.step === "name") {
        checkoutFlow.name = rawText.trim();
        checkoutFlow.step = "phone";
        return `Thanks, <strong>${escapeHtml(checkoutFlow.name)}</strong>! 📱<br>Now please enter your <strong>10-digit Mobile Number</strong>:`;
      }

      if (checkoutFlow.step === "phone") {
        const digits = rawText.replace(/\D/g, "");
        if (digits.length !== 10) {
          return `Please enter a valid <strong>10-digit mobile number</strong> (e.g., 9840012345), or type <em>cancel</em>.`;
        }
        checkoutFlow.phone = digits;
        checkoutFlow.step = "address";
        return `Got it! 📍 Now please enter your full <strong>Delivery Address</strong> (Door No, Street, Area, Pincode):`;
      }

      if (checkoutFlow.step === "address") {
        if (rawText.trim().length < 5) {
          return `Please enter your complete <strong>Delivery Address</strong>.`;
        }
        checkoutFlow.address = rawText.trim();
        checkoutFlow.step = "payment";
        setQuickChips([
          { label: "UPI (GPay / PhonePe)", q: "UPI" },
          { label: "Cash on Delivery", q: "Cash on Delivery" },
          { label: "Cancel", q: "cancel" }
        ]);
        return `Almost done! 💳 Choose your <strong>Payment Method</strong>:<br>• Type or tap <strong>UPI</strong><br>• Or <strong>Cash on Delivery</strong>`;
      }

      if (checkoutFlow.step === "payment") {
        const pay = q.includes("cod") || q.includes("cash") ? "Cash on Delivery" : "UPI";
        const res = await aiExecutePlaceOrder(checkoutFlow.name, checkoutFlow.phone, checkoutFlow.address, pay);
        checkoutFlow = null;
        if (!res.ok) {
          return `<span class="text-danger">${escapeHtml(res.error)}</span>`;
        }
        setQuickChips([
          { label: "Track Order", q: "Track my order" },
          { label: "Shop More", q: "Weekly combo" }
        ]);
        return `Your order has been confirmed and saved to MySQL! 🎉` + buildOrderConfirmedCard(res.order);
      }
    }

    // 1. Follow-up: "add all" / "add them"
    if (/^(add all|add them|ellam add|add everything)\b/.test(q) && lastSuggestedIds.length > 0) {
      lastSuggestedIds.forEach(id => addToCart(id, 0));
      refreshCartPageIfOpen();
      setQuickChips([
        { label: "Go to Cart", q: "My cart" },
        { label: "Track Order", q: "Track my order" },
        { label: "Weekly Combo", q: "Weekly combo" }
      ]);
      return `Done! ✅ Added all <strong>${lastSuggestedIds.length} items</strong> to your cart.<div class="mt-2"><a href="cart.html" class="btn btn-gb btn-sm w-100">View Cart &amp; Checkout</a></div>`;
    }

    // 2. Clear Cart Command
    if (q.includes("clear cart") || q.includes("empty cart") || q.includes("cart clear")) {
      saveCart([]);
      refreshCartPageIfOpen();
      return `Your cart has been cleared. 🧹 Tell me what fresh vegetables you'd like to add next!`;
    }

    // 2b. Place Order Command
    if (
      q.includes("place order") ||
      q.includes("place my order") ||
      q.includes("order place") ||
      q.includes("confirm order") ||
      q.includes("checkout now") ||
      q.includes("order pannu") ||
      q.includes("order podu")
    ) {
      const cart = typeof getCart === "function" ? getCart() : [];
      if (cart.length === 0) {
        return `Your cart is empty! First tell me which vegetables you want to add (e.g., <em>"Add 1kg tomato and 500g onion"</em>).`;
      }
      checkoutFlow = { step: "name", name: "", phone: "", address: "", payment: "" };
      return `Sure! Let's place your order. 🛒<br>First, please enter your <strong>Full Name</strong>:`;
    }

    // 3. Remove Item from Cart Command
    if (q.includes("remove ") || q.includes("delete ")) {
      const cart = getCart();
      const targetProd = findBestProduct(q);
      if (targetProd) {
        const before = cart.length;
        const updated = cart.filter(i => i.id !== targetProd.id);
        if (updated.length < before) {
          saveCart(updated);
          refreshCartPageIfOpen();
          return `Removed <strong>${escapeHtml(targetProd.name)}</strong> from your cart. ✅`;
        }
        return `<strong>${escapeHtml(targetProd.name)}</strong> is not in your cart right now.`;
      }
    }

    // 4. Multi-Item "Add X and Y" Natural Language Cart Action
    if (/\b(add|buy|order|put|venum|podu)\b/.test(q) && !q.includes("how to") && !q.includes("track") && !q.includes("status") && !q.includes("plan")) {
      const parts = rawText.split(/\band\b|,|&|\+/i).map(s => s.trim()).filter(Boolean);
      const addedList = [];

      for (const part of parts) {
        const prod = findBestProduct(part);
        if (prod) {
          const wIdx = pickWeightIndex(prod, part);
          addToCart(prod.id, wIdx);
          const pack = prod.weights[wIdx];
          const price = Math.round(prod.basePrice * pack.mult);
          addedList.push(`• <strong>${escapeHtml(prod.name)}</strong> (${pack.label}) — ₹${price}`);
        }
      }

      if (addedList.length > 0) {
        refreshCartPageIfOpen();
        const cart = getCart();
        const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
        setQuickChips([
          { label: "View Cart", q: "My cart" },
          { label: "Add Sambar Veggies", q: "Sambar vegetables" },
          { label: "Clear Cart", q: "Clear cart" }
        ]);
        return `
          <div>Added to your cart! 🛒</div>
          <div class="my-1" style="font-size:0.83rem;">${addedList.join("<br>")}</div>
          <div class="text-success small-readable mt-1">Cart Subtotal: <strong>₹${subtotal}</strong> ${subtotal >= 299 ? "(Free Delivery Unlocked!)" : `(Add ₹${299 - subtotal} for Free Delivery)`}</div>
          <div class="mt-2"><a href="cart.html" class="btn btn-gb btn-sm w-100">Proceed to Checkout</a></div>
        `;
      }
    }

    // 5. Smart Budget Basket Planner
    if (q.includes("plan") || q.includes("suggest basket") || q.includes("budget basket") || q.includes("budget list")) {
      const numMatch = q.match(/(\d{2,4})/);
      const budget = numMatch ? Math.max(100, Number(numMatch[1])) : 300;
      const essentialsOrder = [
        "country-tomato", "red-onion", "ooty-potato", "ooty-carrot", "fresh-spinach",
        "ladies-finger", "french-beans", "coriander-leaves", "curry-leaves", "green-chili",
        "brinjal-purple", "fresh-beetroot", "green-cucumber", "green-cabbage", "fresh-lemon"
      ];
      const picked = [];
      let total = 0;
      for (const id of essentialsOrder) {
        const p = prods.find(x => x.id === id);
        if (!p) continue;
        const unitCost = Math.round(p.basePrice * p.weights[0].mult);
        if (total + unitCost <= budget) {
          picked.push(p);
          total += unitCost;
        }
        if (picked.length >= 6) break;
      }
      const idsJson = JSON.stringify(picked.map(i => i.id)).replace(/"/g, "'");
      setQuickChips([
        { label: "Add All", q: "Add all" },
        { label: "Plan ₹500 basket", q: "Plan ₹500 weekly basket" },
        { label: "My Cart", q: "My cart" }
      ]);
      return `
        <div><strong>Smart ₹${budget} Kitchen Plan</strong> (Total: ₹${total})</div>
        <div class="text-muted mb-1" style="font-size:0.82rem;">Balanced daily essentials curated within your budget:</div>
        ${renderMiniProducts(picked)}
        <button type="button" class="btn btn-gb btn-sm w-100 mt-2" onclick="aiAddMultiple(${idsJson})">
          <i class="bi bi-cart-plus me-1"></i> Add Full ₹${total} Plan to Cart
        </button>
      `;
    }

    // 6. Storage & Freshness Tips
    if (q.includes("store") || (q.includes("fresh") && q.includes("how")) || (q.includes("keep") && q.includes("long"))) {
      return `<strong>Freshness & Storage Tips:</strong><br>• <strong>Coriander & Mint:</strong> Trim roots slightly, wrap loosely in a dry paper towel inside an airtight box (stays crisp 7+ days).<br>• <strong>Tomatoes & Onions:</strong> Store onions in a cool, airy basket (never fridge); keep ripe tomatoes stem-side down.<br>• <strong>Leafy Greens (Keerai):</strong> Wash only right before cooking so leaves don't wilt.`;
    }

    // 7. Health & Nutrition Queries
    for (const h of HEALTH_MAP) {
      if (h.keywords.some(k => q.includes(k))) {
        const items = h.ids.map(id => prods.find(p => p.id === id)).filter(Boolean).slice(0, 4);
        const idsJson = JSON.stringify(items.map(i => i.id)).replace(/"/g, "'");
        return `
          <div><strong>${h.title}</strong></div>
          <div class="text-muted mb-1" style="font-size:0.82rem;">${h.note}</div>
          ${renderMiniProducts(items)}
          <button type="button" class="btn btn-gb-outline btn-sm w-100 mt-2" onclick="aiAddMultiple(${idsJson})">
            <i class="bi bi-cart-plus me-1"></i> Add All ${items.length} Healthy Picks
          </button>
        `;
      }
    }

    // 8. Greeting
    if (/^(hi|hello|hey|vanakkam|hai|hii)\b/.test(q)) {
      return `Vanakkam! 👋 I'm your <strong>GreenBasket AI Agent</strong>. You can:<br>• Say <em>"Add 1kg tomato and 500g onion"</em> (or tap the 🎤 mic)<br>• Ask <em>"Plan ₹300 weekly basket"</em><br>• Ask for <em>"Diabetes friendly"</em> or <em>"Sambar veggies"</em><br>• Check your <strong>live 2-minute order tracking</strong>.`;
    }

    // 9. Order Tracking Status (from MySQL)
    if (q.includes("track") || q.includes("order status") || q.includes("my order") || q.includes("where is") || q.includes("delivered")) {
      const orders = await aiFetchOrders();
      if (orders.length === 0) {
        return `No active orders yet. Add vegetables to your cart and place an order to watch the live 2-minute delivery countdown!<div class="mt-2"><a href="shop.html" class="btn btn-gb btn-sm">Shop Vegetables</a></div>`;
      }
      const latest = orders[0];
      const rem = latest.deliverAt - Date.now();
      const isDelivered = latest.status === "Delivered" || rem <= 0;
      const statusHtml = isDelivered
        ? `<span class="badge text-bg-success">${latest.status === "Delivered" ? "Order Delivered ✓" : "Awaiting OTP"}</span>`
        : `<span class="badge text-bg-warning">Delivering in ${formatCountdown(rem)}</span>`;
      return `
        <div><strong>Latest Order: ${escapeHtml(latest.orderId)}</strong></div>
        <div class="my-1">Status: ${statusHtml}</div>
        <div class="text-muted" style="font-size:0.82rem;">Total: ₹${latest.total} · ${latest.items.length} item(s)</div>
        <div class="mt-2"><a href="track.html?orderId=${encodeURIComponent(latest.orderId)}" class="btn btn-gb btn-sm w-100">Open Live Tracking</a></div>
      `;
    }

    // 10. Cart Summary
    if (q.includes("cart") || q.includes("basket") || q.includes("bill") || q.includes("checkout")) {
      const cart = typeof getCart === "function" ? getCart() : [];
      if (cart.length === 0) {
        return `Your cart is empty. Try saying <em>"Add 1kg tomato and 500g onion"</em> or <em>"Plan ₹300 basket"</em>!`;
      }
      const count = cart.reduce((s, i) => s + i.qty, 0);
      const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
      const freeMsg = subtotal >= 299
        ? "You unlocked <strong>FREE delivery</strong>!"
        : `Add <strong>₹${299 - subtotal}</strong> more for free delivery.`;
      return `
        <div>You have <strong>${count} item(s)</strong> in your cart.</div>
        <div class="my-1">Subtotal: <strong>₹${subtotal}</strong></div>
        <div class="text-success" style="font-size:0.82rem;">${freeMsg}</div>
        <div class="mt-2"><a href="cart.html" class="btn btn-gb btn-sm w-100">Go to Cart &amp; Checkout</a></div>
      `;
    }

    // 11. Budget / Under ₹X filter
    const priceMatch = q.match(/(?:under|below|less than|within|upto|up to|₹|rs\.?)\s*(\d+)/);
    if (priceMatch || q.includes("cheap") || q.includes("budget")) {
      const maxPrice = priceMatch ? Number(priceMatch[1]) : 50;
      const matches = prods.filter(p => Math.round(p.basePrice * p.weights[0].mult) <= maxPrice).slice(0, 4);
      if (matches.length > 0) {
        return `<div>Fresh vegetables available under <strong>₹${maxPrice}</strong>:</div>${renderMiniProducts(matches)}`;
      }
      return `Lowest-priced items start at ₹15 (Curry Leaves) and ₹20 (Coriander).`;
    }

    // 12. Combos
    if (q.includes("combo") || q.includes("offer") || q.includes("discount") || q.includes("weekly")) {
      const combos = prods.filter(p => p.category === "Value Combos");
      return `<div>Here are our best-value combo packs:</div>${renderMiniProducts(combos)}`;
    }

    // 13. Recipe Recommendations
    for (const rec of RECIPE_MAP) {
      if (rec.keywords.some(k => q.includes(k))) {
        const items = rec.ids.map(id => prods.find(p => p.id === id)).filter(Boolean).slice(0, 4);
        const idsJson = JSON.stringify(items.map(i => i.id)).replace(/"/g, "'");
        return `
          <div><strong>${rec.title}</strong></div>
          <div class="text-muted mb-1" style="font-size:0.82rem;">${rec.note}</div>
          ${renderMiniProducts(items)}
          <button type="button" class="btn btn-gb-outline btn-sm w-100 mt-2" onclick="aiAddMultiple(${idsJson})">
            <i class="bi bi-cart-plus me-1"></i> Add All ${items.length} Items
          </button>
        `;
      }
    }

    // 14. Delivery / Store info
    if (q.includes("free delivery") || q.includes("delivery fee") || q.includes("timing") || q.includes("hours")) {
      return `<strong>Delivery & Store Info:</strong><br>• Free delivery above <strong>₹299</strong> (₹30 flat below ₹299)<br>• Live 2-minute delivery countdown on Track Order page<br>• Open daily <strong>6:30 AM – 9:30 PM</strong> (Anna Nagar, Chennai)`;
    }

    // 15. Direct Vegetable Search
    const stopWords = new Set(["what", "is", "the", "price", "of", "for", "cost", "rate", "enna", "evlo", "venum", "show", "me", "find", "fresh", "buy", "add", "vegetable", "vegetables", "veg", "kg", "gram", "please", "pls", "rates"]);
    const tokens = q.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(w => w.length >= 3 && !stopWords.has(w));

    if (tokens.length > 0) {
      const scored = prods.map(p => {
        const hay = `${p.name} ${p.category} ${p.desc}`.toLowerCase();
        let score = 0;
        tokens.forEach(t => {
          if (p.name.toLowerCase().includes(t)) score += 3;
          else if (hay.includes(t)) score += 1;
        });
        return { p, score };
      })
        .filter(x => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map(x => x.p);

      if (scored.length > 0) {
        return `<div>Here's what I found in our fresh stock:</div>${renderMiniProducts(scored)}`;
      }
    }

    return `Try asking me:<br>• <em>"Add 1kg tomato and 500g onion"</em><br>• <em>"Plan ₹300 weekly basket"</em><br>• <em>"Diabetes friendly veggies"</em> or <em>"Sambar veggies"</em><br>• <em>"How to store coriander?"</em> or <em>"Track my order"</em>`;
  }

  /* Real Gemini API with Automatic Model Fallback & MySQL Actions */
  const GEMINI_MODELS = ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash-lite", "gemini-2.0-flash", "gemini-flash-latest"];

  function stripHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return (tmp.textContent || tmp.innerText || "").trim();
  }

  async function callGeminiWithKey(apiKey, userText) {
    const prods = getCatalogProducts();
    const catalogueSummary = prods.map(
      p => `${p.id}|${p.name}|₹${Math.round(p.basePrice * p.weights[0].mult)}/${p.weights[0].label}`
    ).join("; ");

    const cart = typeof getCart === "function" ? getCart() : [];
    const cartText = cart.length ? cart.map(i => `${i.name} (${i.packLabel}) x${i.qty}`).join(", ") : "Empty";
    const orders = await aiFetchOrders();
    const latestOrder = orders.length
      ? `${orders[0].orderId} (${orders[0].status === "Delivered" || Date.now() >= orders[0].deliverAt ? orders[0].status : "Delivering in " + formatCountdown(orders[0].deliverAt - Date.now())})`
      : "None";

    const systemPrompt = `You are GreenBasket AI Assist, a warm, helpful, real conversational shopping agent for GreenBasket Fresh vegetable shop in Chennai.
Reply naturally in the same language the user uses (English, Tamil, or Tanglish). Keep replies concise and friendly.
You can execute REAL store actions by putting these exact tags at the very end of your reply (the app will execute them automatically):
1. Add item to cart: [ADD:product-id] (use exact IDs from catalogue below)
2. Remove item from cart: [REMOVE:product-id]
3. Clear entire cart: [CLEAR_CART]
4. Place the order: [PLACE_ORDER:CustomerName|Phone|Address|PaymentMethod]
  - Example: [PLACE_ORDER:Barath|9840012345|No. 12, 2nd Street, Anna Nagar, Chennai|UPI]
  - STRICT RULE: NEVER invent or use dummy/default values for Name, Phone, Address, or Payment Method!
  - When the user asks to place an order, check if they have already provided ALL 4 details in the conversation:
     (1) Full Name, (2) 10-digit Mobile Number, (3) Full Delivery Address, and (4) Payment Method (UPI or Cash on Delivery).
- If ANY of these 4 details are missing, DO NOT output [PLACE_ORDER:...]. Instead, politely ask the user for the missing details first!
- Only output [PLACE_ORDER:Name|Phone|Address|Payment] AFTER the user has explicitly provided all 4 details.
Store rules: Free delivery above ₹299 (else ₹30), fresh 5 AM harvest, 2-min live order tracking.
Current Cart: ${cartText}.
Latest Order: ${latestOrder}.
Catalogue (id|name|price): ${catalogueSummary}`;

    const recent = getHistory().slice(-8);
    const contents = [];
    for (const msg of recent) {
      const plain = stripHtml(msg.html);
      if (!plain) continue;
      contents.push({
        role: msg.sender === "user" ? "user" : "model",
        parts: [{ text: plain }]
      });
    }
    if (contents.length === 0 || contents[contents.length - 1].role !== "user") {
      contents.push({ role: "user", parts: [{ text: userText }] });
    }

    let lastError = "Unable to connect to Gemini API.";

    for (const model of GEMINI_MODELS) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents
            })
          }
        );

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          const apiErr = data?.error?.message || `HTTP ${res.status}`;
          lastError = `${model}: ${apiErr}`;
          if (res.status === 404 || res.status === 429 || res.status === 500 || res.status === 503) {
            continue;
          }
          return { ok: false, error: lastError };
        }

        let text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          lastError = "Empty response from Gemini.";
          continue;
        }

        const addedNames = [];
        const removedNames = [];
        let cartCleared = false;
        let placeOrderPayload = null;

        text = text.replace(/\[ADD:([a-z0-9-]+)\]/gi, (_, prodId) => {
          const prod = prods.find(p => p.id === prodId);
          if (prod) {
            addToCart(prod.id, 0);
            addedNames.push(prod.name);
          }
          return "";
        });

        text = text.replace(/\[REMOVE:([a-z0-9-]+)\]/gi, (_, prodId) => {
          const prod = prods.find(p => p.id === prodId);
          if (prod) {
            const cart = getCart();
            const updated = cart.filter(i => i.id !== prod.id);
            if (updated.length < cart.length) {
              saveCart(updated);
              removedNames.push(prod.name);
            }
          }
          return "";
        });

        text = text.replace(/\[CLEAR_CART\]/gi, () => {
          saveCart([]);
          cartCleared = true;
          return "";
        });

        text = text.replace(/\[PLACE_ORDER:([^\]]+)\]/gi, (_, payload) => {
          placeOrderPayload = payload.split("|");
          return "";
        });

        let placedOrderRes = null;
        if (placeOrderPayload) {
          placedOrderRes = await aiExecutePlaceOrder(
            placeOrderPayload[0],
            placeOrderPayload[1],
            placeOrderPayload[2],
            placeOrderPayload[3]
          );
        }

        text = text.trim();

        let html = escapeHtml(text)
          .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
          .replace(/\n/g, "<br>");

        if (addedNames.length > 0) {
          refreshCartPageIfOpen();
          html += `<div class="mt-2 p-2 rounded bg-success-subtle text-success small-readable"><i class="bi bi-cart-check-fill me-1"></i> Added to cart: <strong>${escapeHtml(addedNames.join(", "))}</strong></div>`;
        }
        if (removedNames.length > 0) {
          refreshCartPageIfOpen();
          html += `<div class="mt-2 p-2 rounded bg-warning-subtle text-dark small-readable"><i class="bi bi-trash3 me-1"></i> Removed from cart: <strong>${escapeHtml(removedNames.join(", "))}</strong></div>`;
        }
        if (cartCleared) {
          refreshCartPageIfOpen();
          html += `<div class="mt-2 p-2 rounded bg-light border text-muted small-readable"><i class="bi bi-trash3 me-1"></i> Cart cleared.</div>`;
        }
        if (placedOrderRes) {
          if (placedOrderRes.ok) {
            html += buildOrderConfirmedCard(placedOrderRes.order);
          } else {
            html += `<div class="mt-2 p-2 rounded bg-danger-subtle text-danger small-readable">${escapeHtml(placedOrderRes.error)}</div>`;
          }
        }

        return { ok: true, html, model };
      } catch (err) {
        lastError = `Network error: ${err.message}`;
      }
    }

    return { ok: false, error: lastError };
  }

  async function callGeminiIfConfigured(userText) {
    const apiKey = localStorage.getItem(GEMINI_KEY_STORAGE);
    if (!apiKey) return null;
    return await callGeminiWithKey(apiKey, userText);
  }

  window.aiAddSingle = function (id, wIdx) {
    addToCart(id, wIdx);
    refreshCartPageIfOpen();
  };

  window.aiAddMultiple = function (ids) {
    ids.forEach(id => addToCart(id, 0));
    refreshCartPageIfOpen();
    showBootstrapToast(`Added ${ids.length} items to your cart!`);
  };

  function initAssistant() {
    injectWidget();

    const fab = document.getElementById("gb-ai-fab");
    const panel = document.getElementById("gb-ai-panel");
    const closeBtn = document.getElementById("ai-close-btn");
    const clearBtn = document.getElementById("ai-clear-btn");
    const settingsBtn = document.getElementById("ai-settings-toggle");
    const settingsBar = document.getElementById("ai-settings-bar");
    const keyInput = document.getElementById("ai-api-key-input");
    const saveKeyBtn = document.getElementById("ai-save-key-btn");
    const modeLabel = document.getElementById("ai-mode-label");
    const form = document.getElementById("ai-chat-form");
    const input = document.getElementById("ai-chat-input");
    const micBtn = document.getElementById("ai-mic-btn");

    function updateModeBadge() {
      const hasKey = Boolean(localStorage.getItem(GEMINI_KEY_STORAGE));
      modeLabel.textContent = hasKey ? "Gemini AI Agent · Online" : "Smart AI Agent · Online";
    }
    updateModeBadge();

    const saved = getHistory();
    if (saved.length > 0) {
      saved.forEach(m => appendMessage(m.html, m.sender, false));
    } else {
      appendMessage(
        `Vanakkam! 👋 I'm <strong>GreenBasket AI Assist</strong>. Tell me to <em>"Add 1kg tomato and 500g onion"</em>, <em>"Plan ₹300 basket"</em>, ask health/recipe tips, or use the 🎤 mic!`,
        "bot",
        true
      );
    }

    fab.addEventListener("click", () => {
      panel.classList.toggle("open");
      if (panel.classList.contains("open")) input.focus();
    });

    closeBtn.addEventListener("click", () => panel.classList.remove("open"));

    clearBtn.addEventListener("click", () => {
      checkoutFlow = null;
      localStorage.removeItem(CHAT_HISTORY_KEY);
      document.getElementById("ai-chat-messages").innerHTML = "";
      appendMessage(`Chat cleared! How can I help with your fresh vegetables today?`, "bot", true);
    });

    settingsBtn.addEventListener("click", () => {
      settingsBar.classList.toggle("d-none");
      keyInput.value = localStorage.getItem(GEMINI_KEY_STORAGE) || "";
    });

    saveKeyBtn.addEventListener("click", async () => {
      const val = keyInput.value.trim();
      const statusEl = document.getElementById("ai-key-status");
      if (!val) {
        localStorage.removeItem(GEMINI_KEY_STORAGE);
        updateModeBadge();
        statusEl.innerHTML = `<span class="text-muted">Key removed. Using built-in Smart AI Agent.</span>`;
        showBootstrapToast("Switched back to built-in Smart AI Agent.");
        return;
      }

      statusEl.innerHTML = `<span class="text-primary">Testing Gemini API key...</span>`;
      saveKeyBtn.disabled = true;
      const testRes = await callGeminiWithKey(val, "Say Hi in 3 words.");
      saveKeyBtn.disabled = false;

      if (testRes.ok) {
        localStorage.setItem(GEMINI_KEY_STORAGE, val);
        updateModeBadge();
        statusEl.innerHTML = `<span class="text-success fw-semibold"><i class="bi bi-check-circle-fill me-1"></i>Connected (${testRes.model})!</span>`;
        showBootstrapToast("Gemini AI connected successfully!");
        setTimeout(() => settingsBar.classList.add("d-none"), 1200);
      } else {
        statusEl.innerHTML = `<span class="text-danger"><i class="bi bi-exclamation-triangle-fill me-1"></i>${escapeHtml(testRes.error)}</span>`;
      }
    });

    // Voice Input (Web Speech API)
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-IN";
      recognition.interimResults = false;

      micBtn.addEventListener("click", () => {
        if (micBtn.classList.contains("listening")) {
          recognition.stop();
          return;
        }
        try {
          micBtn.classList.add("listening");
          recognition.start();
        } catch {
          micBtn.classList.remove("listening");
        }
      });

      recognition.onresult = event => {
        const transcript = event.results[0][0].transcript;
        input.value = transcript;
        micBtn.classList.remove("listening");
        processUserMessage(transcript);
        input.value = "";
      };

      recognition.onerror = () => micBtn.classList.remove("listening");
      recognition.onend = () => micBtn.classList.remove("listening");
    } else {
      micBtn.title = "Voice input not supported in this browser";
      micBtn.style.opacity = "0.45";
      micBtn.addEventListener("click", () => showBootstrapToast("Voice input works best in Chrome or Edge."));
    }

    async function processUserMessage(text) {
      if (!text || !text.trim()) return;
      appendMessage(escapeHtml(text), "user", true);
      showTyping();

      const hasKey = Boolean(localStorage.getItem(GEMINI_KEY_STORAGE));
      if (hasKey) {
        const aiRes = await callGeminiIfConfigured(text);
        if (aiRes && aiRes.ok) {
          hideTyping();
          appendMessage(aiRes.html, "bot", true);
          return;
        } else if (aiRes && !aiRes.ok) {
          hideTyping();
          const fallbackHtml = await handleSmartAgentReply(text);
          appendMessage(
            `<div class="text-danger mb-2" style="font-size:0.78rem;"><i class="bi bi-exclamation-circle me-1"></i>Gemini API Error: ${escapeHtml(aiRes.error)} (using offline helper)</div>` + fallbackHtml,
            "bot",
            true
          );
          return;
        }
      }

      setTimeout(async () => {
        const localReply = await handleSmartAgentReply(text);
        hideTyping();
        appendMessage(localReply, "bot", true);
      }, 300);
    }

    window._aiSendMessage = processUserMessage;

    form.addEventListener("submit", e => {
      e.preventDefault();
      const text = input.value;
      input.value = "";
      processUserMessage(text);
    });

    document.querySelectorAll(".ai-chip").forEach(chip => {
      chip.addEventListener("click", () => processUserMessage(chip.dataset.q));
    });
  }

  document.addEventListener("DOMContentLoaded", initAssistant);
})();