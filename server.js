/**
 * GreenBasket Fresh - Express + MySQL Backend Server
 * Handles Products, Categories, Orders (with server-side pricing & OTP verification),
 * Inquiries, Gmail Email OTP, Telegram Admin Alerts, and optional SMS/WhatsApp.
 */

require("dotenv").config();
const crypto = require("crypto");
const express = require("express");
const path = require("path");
const nodemailer = require("nodemailer");
const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;
const DELIVERY_DURATION_MS = 2 * 60 * 1000;

app.use(express.json());

// Block static access to backend/config/SQL files
app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (
    reqPath === "/.env" ||
    reqPath.startsWith("/.env.") ||
    reqPath === "/server.js" ||
    reqPath === "/db.js" ||
    reqPath === "/seed.js" ||
    reqPath === "/schema.sql" ||
    reqPath === "/package.json" ||
    reqPath === "/package-lock.json"
  ) {
    return res.status(403).json({ ok: false, error: "Forbidden" });
  }
  next();
});

app.use(express.static(path.join(__dirname)));

/* ------------------------- Helpers ------------------------- */
function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatIndianPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return "+91" + digits;
  if (digits.length === 11 && digits.startsWith("0")) return "+91" + digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) return "+" + digits;
  return digits ? "+" + digits : "";
}

function parseWeights(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function normalizeProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    desc: row.description || "",
    basePrice: Number(row.base_price),
    weights: parseWeights(row.weights),
    image: row.image || "",
    badge: row.badge || "",
    isOffer: Boolean(row.is_offer),
    featured: Boolean(row.featured),
    stock: Number(row.stock ?? 0)
  };
}

function normalizeOrder(orderRow, itemRows = []) {
  return {
    orderId: orderRow.order_id,
    customerName: orderRow.customer_name,
    phone: orderRow.phone,
    email: orderRow.email || "",
    address: orderRow.address,
    slot: orderRow.slot,
    paymentMode: orderRow.payment_mode,
    couponCode: orderRow.coupon_code || "",
    subtotal: Number(orderRow.subtotal),
    discount: Number(orderRow.discount),
    delivery: Number(orderRow.delivery_fee),
    total: Number(orderRow.total),
    deliveryOtp: String(orderRow.delivery_otp),
    status: orderRow.status,
    arrivedNotified: Boolean(orderRow.arrived_notified),
    createdAt: Number(orderRow.created_at_ms),
    deliverAt: Number(orderRow.deliver_at_ms),
    items: itemRows.map(i => ({
      id: i.product_id,
      name: i.name,
      packLabel: i.pack_label,
      price: Number(i.price),
      image: i.image || "",
      qty: Number(i.qty)
    }))
  };
}

function calculateDiscount(subtotal, couponCode) {
  const code = String(couponCode || "").trim().toUpperCase();
  if (code === "FRESH10") return { code, discount: Math.round(subtotal * 0.1) };
  if (code === "WELCOME20" && subtotal >= 100) return { code, discount: 20 };
  return { code: "", discount: 0 };
}

async function fetchOrderById(orderId) {
  const [orderRows] = await pool.query("SELECT * FROM orders WHERE order_id = ?", [orderId]);
  if (orderRows.length === 0) return null;
  const [itemRows] = await pool.query("SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC", [orderId]);
  return normalizeOrder(orderRows[0], itemRows);
}

/* ------------------------- Notification Helpers ------------------------- */
function buildSmsMessage(stage, order) {
  const orderId = order.orderId || "N/A";
  const customerName = order.customerName || "Customer";
  const total = order.total ?? 0;
  const paymentMode = order.paymentMode || "COD";
  const deliveryOtp = order.deliveryOtp || "----";

  if (stage === "placed") {
    return (
      `GreenBasket Fresh: Hi ${customerName}, order ${orderId} (Rs.${total}, ${paymentMode}) CONFIRMED. ` +
      `ETA: 2 mins. Delivery OTP: ${deliveryOtp}. Share with delivery partner.`
    );
  }
  if (stage === "arrived") {
    return (
      `GreenBasket Fresh: Delivery partner arrived for Order ${orderId}. ` +
      `Share OTP: ${deliveryOtp} to complete delivery.`
    );
  }
  if (stage === "delivered") {
    return (
      `GreenBasket Fresh: OTP verified! Order ${orderId} (Rs.${total}) DELIVERED. ` +
      `Thank you, ${customerName}!`
    );
  }
  return `GreenBasket Fresh update for Order ${orderId}. OTP: ${deliveryOtp}`;
}

function buildStageMessage(stage, order) {
  const orderId = order.orderId || "N/A";
  const customerName = order.customerName || "Customer";
  const phone = order.phone || "N/A";
  const email = order.email || "Not provided";
  const total = order.total ?? 0;
  const paymentMode = order.paymentMode || "COD";
  const deliveryOtp = order.deliveryOtp || "----";

  if (stage === "placed") {
    return (
      `🛒 GreenBasket Fresh — Order Confirmed!\n` +
      `Customer: ${customerName} (${phone})\n` +
      `Email: ${email}\n` +
      `Order: ${orderId} (₹${total}, ${paymentMode})\n` +
      `⏱ Delivery ETA: 2 mins\n` +
      `🔐 Delivery OTP: ${deliveryOtp}`
    );
  }
  if (stage === "arrived") {
    return (
      `🛵 GreenBasket Fresh — Partner Arrived!\n` +
      `Order ${orderId} (${customerName}) is at doorstep.\n` +
      `🔐 4-digit OTP: ${deliveryOtp}`
    );
  }
  if (stage === "delivered") {
    return (
      `✅ GreenBasket Fresh — Order Delivered!\n` +
      `OTP Verified! Order ${orderId} (₹${total}) delivered to ${customerName}.`
    );
  }
  return `GreenBasket Fresh update for Order ${orderId}. OTP: ${deliveryOtp}`;
}

function buildEmailContent(stage, order) {
  const orderId = escapeHtml(order.orderId || "N/A");
  const customerName = escapeHtml(order.customerName || "Customer");
  const total = escapeHtml(order.total ?? 0);
  const paymentMode = escapeHtml(order.paymentMode || "COD");
  const deliveryOtp = escapeHtml(order.deliveryOtp || "----");

  let subject = `GreenBasket Fresh — Order ${order.orderId || ""} Update`;
  let heading = "Order Update";
  let intro = `Hi ${customerName}, here is the latest update for your order <strong>${orderId}</strong>.`;
  let showOtpBox = true;

  if (stage === "placed") {
    subject = `Order Confirmed (${order.orderId || "GreenBasket"}) — Your Delivery OTP is ${order.deliveryOtp || ""}`;
    heading = "Order Confirmed! 🛒";
    intro = `Hi ${customerName}, your order <strong>${orderId}</strong> (<strong>₹${total}</strong>, ${paymentMode}) is confirmed! Estimated delivery time: <strong>2 mins</strong>.`;
  } else if (stage === "arrived") {
    subject = `Delivery Partner Arrived — OTP for ${order.orderId || "Order"}`;
    heading = "Your Delivery Partner Has Arrived! 🛵";
    intro = `Hi ${customerName}, our delivery partner is at your doorstep for order <strong>${orderId}</strong>. Please share the OTP below to complete delivery.`;
  } else if (stage === "delivered") {
    subject = `Order Delivered (${order.orderId || "GreenBasket"}) — Thank You!`;
    heading = "Order Delivered! ✅";
    intro = `Hi ${customerName}, OTP verified! Your order <strong>${orderId}</strong> (<strong>₹${total}</strong>) has been delivered. Thank you for shopping fresh with us!`;
    showOtpBox = false;
  }

  const otpSection = showOtpBox
    ? `<div style="margin:24px 0;padding:18px;background:#ecfdf5;border:2px dashed #16a34a;border-radius:10px;text-align:center;">
         <div style="font-size:12px;color:#166534;letter-spacing:1px;text-transform:uppercase;font-weight:bold;">Your 4-Digit Delivery OTP</div>
         <div style="font-size:34px;font-weight:bold;color:#14532d;letter-spacing:8px;margin-top:6px;">${deliveryOtp}</div>
         <div style="font-size:12px;color:#4b5563;margin-top:6px;">Share this OTP with our delivery partner at your doorstep.</div>
       </div>`
    : "";

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
    <div style="background:#16a34a;color:#ffffff;padding:18px 24px;">
      <h2 style="margin:0;font-size:20px;">GreenBasket Fresh</h2>
    </div>
    <div style="padding:24px;color:#1f2937;line-height:1.6;">
      <h3 style="margin-top:0;color:#111827;">${heading}</h3>
      <p style="margin:0 0 12px;">${intro}</p>
      ${otpSection}
      <p style="font-size:12px;color:#6b7280;margin-bottom:0;">
        If you did not place this order, you can safely ignore this email.
      </p>
    </div>
  </div>`;

  return { subject, text: buildSmsMessage(stage, order), html };
}

let cachedTransporter = null;
let cachedAuthKey = "";

function getGmailTransporter() {
  const user = (process.env.GMAIL_USER || "").trim();
  const pass = (process.env.GMAIL_APP_PASS || "").replace(/\s+/g, "").trim();
  if (!user || !pass) return null;

  const authKey = `${user}:${pass}`;
  if (!cachedTransporter || cachedAuthKey !== authKey) {
    cachedTransporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    });
    cachedAuthKey = authKey;
  }
  return { transporter: cachedTransporter, user };
}

async function sendEmailOtp(toEmail, stage, order) {
  const cleanEmail = String(toEmail || "").trim();
  if (!cleanEmail) return null;

  const gmail = getGmailTransporter();
  if (!gmail) {
    return { sent: false, mode: "demo", provider: "Gmail", reason: "GMAIL_USER / GMAIL_APP_PASS not set in .env" };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { sent: false, mode: "live", provider: "Gmail", error: `Invalid email address: ${cleanEmail}` };
  }
  try {
    const { subject, text, html } = buildEmailContent(stage, order);
    const info = await gmail.transporter.sendMail({
      from: `"GreenBasket Fresh" <${gmail.user}>`,
      to: cleanEmail,
      subject,
      text,
      html
    });
    return { sent: true, mode: "live", provider: "Gmail", messageId: info.messageId };
  } catch (err) {
    return { sent: false, mode: "live", provider: "Gmail", error: err.message };
  }
}

async function sendTelegramMessage(body) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || "").trim();
  if (!token || !chatId) return null;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: body }),
      signal: AbortSignal.timeout(10000)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { sent: false, mode: "live", error: data.description || `HTTP ${res.status}` };
    }
    return { sent: true, mode: "live", messageId: data.result.message_id };
  } catch (err) {
    return { sent: false, mode: "live", error: err.message };
  }
}

async function sendFast2Sms(phone10, body) {
  const apiKey = (process.env.FAST2SMS_API_KEY || "").trim();
  if (!apiKey) return null;
  if (!/^[6-9]\d{9}$/.test(phone10)) {
    return { sent: false, mode: "live", error: `Invalid 10-digit Indian number: ${phone10}` };
  }
  try {
    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: { authorization: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ route: "q", message: body, language: "english", flash: 0, numbers: phone10 }),
      signal: AbortSignal.timeout(10000)
    });
    const data = await res.json().catch(() => ({}));
    const msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    if (!res.ok || data.return === false) {
      return { sent: false, mode: "live", provider: "Fast2SMS", error: msg || `HTTP ${res.status}` };
    }
    return { sent: true, mode: "live", provider: "Fast2SMS", requestId: data.request_id };
  } catch (err) {
    return { sent: false, mode: "live", provider: "Fast2SMS", error: err.message };
  }
}

async function sendTwilioMessage(to, from, body) {
  const sid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  const cleanFrom = (from || "").trim();
  if (!sid || !token || !cleanFrom) return null;

  try {
    const auth = Buffer.from(`${sid}:${token}`).toString("base64");
    const params = new URLSearchParams({ To: to, From: cleanFrom, Body: body });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(10000)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { sent: false, mode: "live", provider: "Twilio", error: data.message || `HTTP ${res.status}` };
    }
    return { sent: true, mode: "live", provider: "Twilio", sid: data.sid };
  } catch (err) {
    return { sent: false, mode: "live", provider: "Twilio", error: err.message };
  }
}

async function sendMetaWhatsApp(e164Phone, body) {
  const token = (process.env.META_WA_TOKEN || "").trim();
  const phoneId = (process.env.META_WA_PHONE_NUMBER_ID || "").trim();
  if (!token || !phoneId) return null;

  try {
    const cleanTo = e164Phone.replace("+", "");
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: cleanTo, type: "text", text: { body } }),
      signal: AbortSignal.timeout(10000)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { sent: false, mode: "live", provider: "Meta WhatsApp", error: data?.error?.message || `HTTP ${res.status}` };
    }
    return { sent: true, mode: "live", provider: "Meta WhatsApp" };
  } catch (err) {
    return { sent: false, mode: "live", provider: "Meta WhatsApp", error: err.message };
  }
}

async function dispatchNotifications(stage, order) {
  const normalizedStage = String(stage || "update").toLowerCase();
  const customerEmail = String(order.email || "").trim();
  const e164Phone = order.phone ? formatIndianPhone(order.phone) : "";
  const phone10 = e164Phone.startsWith("+91") ? e164Phone.slice(3) : e164Phone.slice(-10);

  const smsMessage = buildSmsMessage(normalizedStage, order);
  const richMessage = buildStageMessage(normalizedStage, { ...order, email: customerEmail });

  const emailResult =
    (await sendEmailOtp(customerEmail, normalizedStage, order)) || {
      sent: false,
      mode: "skipped",
      reason: "No customer email provided"
    };

  const telegramResult =
    (await sendTelegramMessage(richMessage)) || {
      sent: false,
      mode: "skipped",
      reason: "Telegram not configured"
    };

  let smsResult = phone10 ? await sendFast2Sms(phone10, smsMessage) : null;
  if (!smsResult && e164Phone) {
    smsResult = await sendTwilioMessage(e164Phone, process.env.TWILIO_SMS_FROM, smsMessage);
  }
  if (!smsResult) smsResult = { sent: false, mode: "skipped", reason: "SMS gateway not configured" };

  let waResult = e164Phone ? await sendMetaWhatsApp(e164Phone, smsMessage) : null;
  if (!waResult && e164Phone && (process.env.TWILIO_WHATSAPP_FROM || "").trim()) {
    waResult = await sendTwilioMessage(`whatsapp:${e164Phone}`, process.env.TWILIO_WHATSAPP_FROM, smsMessage);
  }
  if (!waResult) waResult = { sent: false, mode: "skipped", reason: "WhatsApp not configured" };

  console.log(`\n[AUTO-NOTIFY | ${normalizedStage.toUpperCase()}] -> ${customerEmail || e164Phone}`);
  console.log("Email:", emailResult);
  if (telegramResult.mode !== "skipped") console.log("Telegram:", telegramResult);
  if (smsResult.mode !== "skipped") console.log("SMS:", smsResult);
  if (waResult.mode !== "skipped") console.log("WhatsApp:", waResult);

  return {
    stage: normalizedStage,
    phone: e164Phone,
    email: emailResult,
    telegram: telegramResult,
    sms: smsResult,
    whatsapp: waResult
  };
}

/* ------------------------- Catalog APIs ------------------------- */
app.get("/api/categories", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT slug, name, subtitle, image FROM categories ORDER BY sort_order ASC, name ASC");
    res.json({ ok: true, categories: rows });
  } catch (err) {
    console.error("GET /api/categories error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/products", async (req, res) => {
  try {
    const { category, q, sort } = req.query;
    const conditions = [];
    const params = [];

    if (category && category !== "All") {
      conditions.push("category = ?");
      params.push(String(category));
    }
    if (q && String(q).trim() !== "") {
      const like = `%${String(q).trim()}%`;
      conditions.push("(name LIKE ? OR description LIKE ? OR category LIKE ?)");
      params.push(like, like, like);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await pool.query(`SELECT * FROM products ${where} ORDER BY featured DESC, name ASC`, params);
    const products = rows.map(normalizeProduct);

    if (sort === "price-asc") {
      products.sort((a, b) => a.basePrice * (a.weights[0]?.mult || 1) - b.basePrice * (b.weights[0]?.mult || 1));
    } else if (sort === "price-desc") {
      products.sort((a, b) => b.basePrice * (b.weights[0]?.mult || 1) - a.basePrice * (a.weights[0]?.mult || 1));
    } else if (sort === "name-asc") {
      products.sort((a, b) => a.name.localeCompare(b.name));
    }

    res.json({ ok: true, products });
  } catch (err) {
    console.error("GET /api/products error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Admin CRUD for products (add auth middleware before deploying live)
app.post("/api/products", async (req, res) => {
  try {
    const { id, name, category, desc = "", basePrice, weights, image = "", badge = "", isOffer = false, featured = false, stock = 100 } = req.body || {};
    if (!name || !category || basePrice === undefined || Number.isNaN(Number(basePrice))) {
      return res.status(400).json({ ok: false, error: "name, category, and valid basePrice are required." });
    }
    const cleanId =
      (id && String(id).trim()) ||
      `${String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${crypto.randomInt(100, 999)}`;
    const cleanWeights = Array.isArray(weights) && weights.length > 0 ? weights : [{ label: "500 g", mult: 1 }];

    await pool.query(
      `INSERT INTO products (id, name, category, description, base_price, weights, image, badge, is_offer, featured, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cleanId, String(name).trim(), String(category).trim(), String(desc), Number(basePrice), JSON.stringify(cleanWeights), String(image), String(badge), isOffer ? 1 : 0, featured ? 1 : 0, Number(stock)]
    );

    const [rows] = await pool.query("SELECT * FROM products WHERE id = ?", [cleanId]);
    res.status(201).json({ ok: true, product: normalizeProduct(rows[0]) });
  } catch (err) {
    console.error("POST /api/products error:", err);
    res.status(err.code === "ER_DUP_ENTRY" ? 409 : 500).json({ ok: false, error: err.message });
  }
});

app.put("/api/products/:id", async (req, res) => {
  try {
    const [existingRows] = await pool.query("SELECT * FROM products WHERE id = ?", [req.params.id]);
    if (existingRows.length === 0) return res.status(404).json({ ok: false, error: "Product not found." });

    const ex = existingRows[0];
    const b = req.body || {};
    const updatedWeights = Array.isArray(b.weights) && b.weights.length > 0 ? b.weights : parseWeights(ex.weights);

    await pool.query(
      `UPDATE products
       SET name = ?, category = ?, description = ?, base_price = ?, weights = ?,
           image = ?, badge = ?, is_offer = ?, featured = ?, stock = ?
       WHERE id = ?`,
      [
        b.name !== undefined ? String(b.name).trim() : ex.name,
        b.category !== undefined ? String(b.category).trim() : ex.category,
        b.desc !== undefined ? String(b.desc) : ex.description,
        b.basePrice !== undefined ? Number(b.basePrice) : Number(ex.base_price),
        JSON.stringify(updatedWeights),
        b.image !== undefined ? String(b.image) : ex.image,
        b.badge !== undefined ? String(b.badge) : ex.badge,
        b.isOffer !== undefined ? (b.isOffer ? 1 : 0) : ex.is_offer,
        b.featured !== undefined ? (b.featured ? 1 : 0) : ex.featured,
        b.stock !== undefined ? Number(b.stock) : Number(ex.stock),
        req.params.id
      ]
    );

    const [rows] = await pool.query("SELECT * FROM products WHERE id = ?", [req.params.id]);
    res.json({ ok: true, product: normalizeProduct(rows[0]) });
  } catch (err) {
    console.error("PUT /api/products/:id error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete("/api/products/:id", async (req, res) => {
  try {
    const [result] = await pool.query("DELETE FROM products WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ ok: false, error: "Product not found." });
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/products/:id error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

/* ------------------------- Orders APIs ------------------------- */
app.get("/api/orders", async (req, res) => {
  try {
    const [orderRows] = await pool.query("SELECT * FROM orders ORDER BY created_at_ms DESC");
    if (orderRows.length === 0) return res.json({ ok: true, orders: [] });

    const orderIds = orderRows.map(r => r.order_id);
    const [itemRows] = await pool.query("SELECT * FROM order_items WHERE order_id IN (?) ORDER BY id ASC", [orderIds]);

    const itemsMap = new Map();
    for (const item of itemRows) {
      if (!itemsMap.has(item.order_id)) itemsMap.set(item.order_id, []);
      itemsMap.get(item.order_id).push(item);
    }

    const orders = orderRows.map(r => normalizeOrder(r, itemsMap.get(r.order_id) || []));
    res.json({ ok: true, orders });
  } catch (err) {
    console.error("GET /api/orders error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/orders/:orderId", async (req, res) => {
  try {
    const order = await fetchOrderById(req.params.orderId);
    if (!order) return res.status(404).json({ ok: false, error: "Order not found." });
    res.json({ ok: true, order });
  } catch (err) {
    console.error("GET /api/orders/:orderId error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/orders", async (req, res) => {
  const { customerName, phone, email = "", address, slot, paymentMode, couponCode = "", items } = req.body || {};
  const cleanName = String(customerName || "").trim();
  const cleanPhone = String(phone || "").replace(/\D/g, "");
  const cleanEmail = String(email || "").trim();
  const cleanAddress = String(address || "").trim();

  if (!cleanName || cleanPhone.length < 10 || !cleanAddress || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ ok: false, error: "Valid name, 10-digit phone, address, and items are required." });
  }

  const conn = await pool.getConnection();
  let createdOrderId = null;

  try {
    await conn.beginTransaction();

    // Calculate authoritative prices from MySQL products table
    const resolvedItems = [];
    let subtotal = 0;

    for (const rawItem of items) {
      const qty = Math.floor(Number(rawItem.qty));
      if (!rawItem.id || !qty || qty < 1 || qty > 100) {
        await conn.rollback();
        return res.status(400).json({ ok: false, error: "Invalid cart item quantity." });
      }

      const [pRows] = await conn.query("SELECT * FROM products WHERE id = ?", [String(rawItem.id)]);
      if (pRows.length === 0) {
        await conn.rollback();
        return res.status(400).json({ ok: false, error: `Product not found: ${rawItem.id}` });
      }

      const prod = pRows[0];
      const weights = parseWeights(prod.weights);
      const pack = weights.find(w => w.label === rawItem.packLabel) || weights[0];
      if (!pack) {
        await conn.rollback();
        return res.status(400).json({ ok: false, error: `Invalid weight option for ${prod.name}.` });
      }

      const unitPrice = Math.round(Number(prod.base_price) * Number(pack.mult));
      subtotal += unitPrice * qty;
      resolvedItems.push({
        productId: prod.id,
        name: prod.name,
        packLabel: pack.label,
        price: unitPrice,
        image: prod.image || "",
        qty
      });
    }

    const { code: appliedCode, discount } = calculateDiscount(subtotal, couponCode);
    const deliveryFee = subtotal >= 299 ? 0 : 30;
    const total = Math.max(0, subtotal - discount + deliveryFee);

    const now = Date.now();
    const deliverAt = now + DELIVERY_DURATION_MS;
    const deliveryOtp = String(crypto.randomInt(1000, 10000));

    for (let attempt = 0; attempt < 3; attempt++) {
      const candidateId = "GB-" + crypto.randomInt(100000, 1000000);
      try {
        await conn.query(
          `INSERT INTO orders
             (order_id, customer_name, phone, email, address, slot, payment_mode, coupon_code,
              subtotal, discount, delivery_fee, total, delivery_otp, status, arrived_notified, created_at_ms, deliver_at_ms)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'In Progress', 0, ?, ?)`,
          [
            candidateId,
            cleanName,
            cleanPhone.slice(-10),
            cleanEmail,
            cleanAddress,
            String(slot || "Morning (7:00 AM – 10:00 AM)"),
            String(paymentMode || "Cash on Delivery"),
            appliedCode,
            subtotal,
            discount,
            deliveryFee,
            total,
            deliveryOtp,
            now,
            deliverAt
          ]
        );
        createdOrderId = candidateId;
        break;
      } catch (err) {
        if (err.code !== "ER_DUP_ENTRY" || attempt === 2) throw err;
      }
    }

    for (const item of resolvedItems) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, name, pack_label, price, image, qty)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [createdOrderId, item.productId, item.name, item.packLabel, item.price, item.image, item.qty]
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    console.error("POST /api/orders error:", err);
    return res.status(500).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }

  const savedOrder = await fetchOrderById(createdOrderId);
  const notifications = await dispatchNotifications("placed", savedOrder);

  res.status(201).json({ ok: true, order: savedOrder, notifications });
});

app.post("/api/orders/:orderId/arrived", async (req, res) => {
  try {
    const order = await fetchOrderById(req.params.orderId);
    if (!order) return res.status(404).json({ ok: false, error: "Order not found." });
    if (order.status === "Delivered" || Date.now() < order.deliverAt) {
      return res.json({ ok: true, triggered: false, order });
    }

    const [result] = await pool.query(
      "UPDATE orders SET arrived_notified = 1 WHERE order_id = ? AND arrived_notified = 0 AND status = 'In Progress'",
      [req.params.orderId]
    );

    if (result.affectedRows === 0) {
      return res.json({ ok: true, triggered: false, order });
    }

    order.arrivedNotified = true;
    const notifications = await dispatchNotifications("arrived", order);
    res.json({ ok: true, triggered: true, order, notifications });
  } catch (err) {
    console.error("POST /api/orders/:orderId/arrived error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/orders/:orderId/verify-otp", async (req, res) => {
  try {
    const enteredOtp = String(req.body?.otp || "").trim();
    const order = await fetchOrderById(req.params.orderId);
    if (!order) return res.status(404).json({ ok: false, error: "Order not found." });

    if (order.status === "Delivered") {
      return res.json({ ok: true, alreadyDelivered: true, order });
    }
    if (enteredOtp !== String(order.deliveryOtp)) {
      return res.status(400).json({ ok: false, error: "Incorrect OTP. Please try again." });
    }

    await pool.query("UPDATE orders SET status = 'Delivered' WHERE order_id = ?", [order.orderId]);
    order.status = "Delivered";
    const notifications = await dispatchNotifications("delivered", order);

    res.json({ ok: true, order, notifications });
  } catch (err) {
    console.error("POST /api/orders/:orderId/verify-otp error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

/* ------------------------- Inquiries APIs ------------------------- */
app.get("/api/inquiries", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM inquiries ORDER BY created_at DESC");
    const inquiries = rows.map(r => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      type: r.type,
      message: r.message,
      status: r.status,
      createdAt: new Date(r.created_at).toLocaleString("en-IN")
    }));
    res.json({ ok: true, inquiries });
  } catch (err) {
    console.error("GET /api/inquiries error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/inquiries", async (req, res) => {
  try {
    const { name, phone, type = "General", message } = req.body || {};
    if (!String(name || "").trim() || !String(phone || "").trim() || !String(message || "").trim()) {
      return res.status(400).json({ ok: false, error: "Name, phone, and message are required." });
    }
    const id = "INQ-" + crypto.randomInt(10000, 100000);
    await pool.query(
      "INSERT INTO inquiries (id, name, phone, type, message, status) VALUES (?, ?, ?, ?, ?, 'New')",
      [id, String(name).trim(), String(phone).trim(), String(type).trim(), String(message).trim()]
    );
    res.status(201).json({ ok: true, id });
  } catch (err) {
    console.error("POST /api/inquiries error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.patch("/api/inquiries/:id", async (req, res) => {
  try {
    const status = String(req.body?.status || "");
    if (!["New", "In Progress", "Resolved"].includes(status)) {
      return res.status(400).json({ ok: false, error: "Invalid status value." });
    }
    const [result] = await pool.query("UPDATE inquiries SET status = ? WHERE id = ?", [status, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ ok: false, error: "Inquiry not found." });
    res.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/inquiries/:id error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

/* ------------------------- Direct Notify & Health ------------------------- */
app.post("/api/notify", async (req, res) => {
  try {
    const { stage = "update", order } = req.body || {};
    if (!order || (!order.phone && !order.email && !req.body?.email)) {
      return res.status(400).json({ ok: false, error: "Order with customer email or phone required." });
    }
    const result = await dispatchNotifications(stage, {
      ...order,
      email: (order.email || req.body?.email || "").trim()
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error("POST /api/notify error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/health", async (req, res) => {
  let dbReady = false;
  let dbError = null;
  try {
    await pool.query("SELECT 1");
    dbReady = true;
  } catch (err) {
    dbError = err.message;
  }

  const emailReady = Boolean((process.env.GMAIL_USER || "").trim() && (process.env.GMAIL_APP_PASS || "").trim());
  const telegramReady = Boolean((process.env.TELEGRAM_BOT_TOKEN || "").trim() && (process.env.TELEGRAM_CHAT_ID || "").trim());
  const fast2smsReady = Boolean((process.env.FAST2SMS_API_KEY || "").trim());

  res.json({ ok: dbReady, dbReady, dbError, emailReady, telegramReady, fast2smsReady });
});

app.listen(PORT, async () => {
  let dbStatus = "Failed";
  try {
    await pool.query("SELECT 1");
    dbStatus = `Connected (${process.env.DB_NAME || "greenbasket"})`;
  } catch (err) {
    dbStatus = `Error — ${err.message}`;
  }

  const emailOn = Boolean((process.env.GMAIL_USER || "").trim() && (process.env.GMAIL_APP_PASS || "").trim());
  const telegramOn = Boolean((process.env.TELEGRAM_BOT_TOKEN || "").trim() && (process.env.TELEGRAM_CHAT_ID || "").trim());

  console.log(`\n✅ GreenBasket Fresh Server running at http://localhost:${PORT}`);
  console.log(`   - Customer Store:  http://localhost:${PORT}/index.html`);
  console.log(`   - Live Tracking:   http://localhost:${PORT}/track.html`);
  console.log(`   - Admin Portal:    http://localhost:${PORT}/admin.html`);
  console.log(`   - MySQL DB:        ${dbStatus}`);
  console.log(`   - Gmail Email OTP: ${emailOn ? "Configured" : "Not set"}`);
  console.log(`   - Telegram Alert:  ${telegramOn ? "Configured" : "Skipped"}\n`);
});