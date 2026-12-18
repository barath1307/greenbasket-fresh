/**
 * Imports CATEGORIES & PRODUCTS from assets/js/data.js into MySQL.
 * Run once (or anytime data.js updates): node seed.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const pool = require("./db");

async function runSeed() {
  const dataPath = path.join(__dirname, "assets", "js", "data.js");
  const raw = fs.readFileSync(dataPath, "utf8");

  const extracted = vm.runInNewContext(
    `${raw}\n;({
      categories: typeof CATEGORIES !== "undefined" ? CATEGORIES : [],
      products: typeof PRODUCTS !== "undefined" ? PRODUCTS : []
    });`,
    {},
    { timeout: 2000 }
  );

  const categories = Array.isArray(extracted.categories) ? extracted.categories : [];
  const products = Array.isArray(extracted.products) ? extracted.products : [];

  for (let i = 0; i < categories.length; i++) {
    const c = categories[i];
    await pool.query(
      `INSERT INTO categories (slug, name, subtitle, image, sort_order)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         subtitle = VALUES(subtitle),
         image = VALUES(image),
         sort_order = VALUES(sort_order)`,
      [String(c.slug), String(c.name), String(c.subtitle || ""), String(c.image || ""), i]
    );
  }

  for (const p of products) {
    await pool.query(
      `INSERT INTO products
         (id, name, category, description, base_price, weights, image, badge, is_offer, featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         category = VALUES(category),
         description = VALUES(description),
         base_price = VALUES(base_price),
         weights = VALUES(weights),
         image = VALUES(image),
         badge = VALUES(badge),
         is_offer = VALUES(is_offer),
         featured = VALUES(featured)`,
      [
        String(p.id),
        String(p.name),
        String(p.category),
        String(p.desc || ""),
        Number(p.basePrice || 0),
        JSON.stringify(p.weights || [{ label: "500 g", mult: 1 }]),
        String(p.image || ""),
        String(p.badge || ""),
        p.isOffer ? 1 : 0,
        p.featured ? 1 : 0
      ]
    );
  }

  console.log(`✅ Seeded ${categories.length} categories & ${products.length} products into MySQL.`);
  await pool.end();
}

runSeed().catch(async err => {
  console.error("❌ Seed failed:", err.message);
  await pool.end().catch(() => {});
  process.exit(1);
});