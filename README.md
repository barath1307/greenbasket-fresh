# GreenBasket Fresh – Complete Vegetable Shop (Bootstrap 5 + Automated SMS & WhatsApp + AI Assist + Admin Analytics)

## Features
- **Customer Portal (`index.html`, `shop.html`, `cart.html`, `track.html`, `about.html`, `contact.html`):**
  - 50 fresh vegetables with real photos, Quick View Modal, Wishlist, Promo Codes (`FRESH10`, `WELCOME20`), and Slide-Out Mini Cart Drawer.
  - Live 2-minute delivery countdown with **4-digit Delivery OTP verification** (delivery completes only after OTP is verified).
  - **AI Shopping Assistant** (built-in smart agent + live Gemini API key support, Voice Input, step-by-step interactive checkout).
- **Executive Admin Portal (`admin.html`):**
  - Login: `admin` / `admin123`
  - Business Analytics Dashboard (Chart.js dual-axis trends, category doughnut, top 5 vegetables, top customers leaderboard, CSV export, print/PDF).
- **Automated Background SMS & WhatsApp (`server.js`):**
  - Automatically sends real SMS & WhatsApp messages to the customer's phone number when:
    1. Order is placed (with Order ID & 4-digit OTP)
    2. Delivery partner arrives (2-min countdown ends)
    3. Delivery is completed (OTP verified)

## How to Run Automated SMS & WhatsApp Server
1. Open terminal inside the `greenbasket-bootstrap-50` folder and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your free **Twilio** credentials (supports both SMS & WhatsApp):
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_SMS_FROM` (your Twilio phone number)
   - `TWILIO_WHATSAPP_FROM=whatsapp:+14155238886` (join Twilio WhatsApp Sandbox from your phone first)
   *(Alternatively, you can use `FAST2SMS_API_KEY` for India SMS or `META_WA_TOKEN` for Meta WhatsApp Cloud API.)*
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000` in your browser and place an order — automated SMS & WhatsApp alerts will fire automatically!
