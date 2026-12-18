require("dotenv").config();
const db = require("./db");

async function createTables() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS categories (
        slug VARCHAR(100) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        subtitle VARCHAR(255),
        image TEXT,
        sort_order INT DEFAULT 0
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS products (
        id VARCHAR(120) PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        category VARCHAR(100),
        description TEXT,
        base_price DECIMAL(10,2) NOT NULL,
        weights JSON,
        image TEXT,
        badge VARCHAR(100),
        is_offer TINYINT(1) DEFAULT 0,
        featured TINYINT(1) DEFAULT 0,
        stock INT DEFAULT 100
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS orders (
        order_id VARCHAR(50) PRIMARY KEY,
        customer_name VARCHAR(150),
        phone VARCHAR(20),
        email VARCHAR(150),
        address TEXT,
        slot VARCHAR(50),
        payment_mode VARCHAR(50),
        subtotal DECIMAL(10,2),
        discount DECIMAL(10,2) DEFAULT 0,
        delivery_fee DECIMAL(10,2) DEFAULT 0,
        total DECIMAL(10,2),
        delivery_otp VARCHAR(10),
        status VARCHAR(50) DEFAULT 'In Progress',
        arrived_notified TINYINT(1) DEFAULT 0,
        created_at BIGINT,
        deliver_at BIGINT
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id VARCHAR(50),
        product_id VARCHAR(120),
        name VARCHAR(150),
        pack_label VARCHAR(50),
        price DECIMAL(10,2),
        qty INT,
        FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS inquiries (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(150),
        phone VARCHAR(20),
        type VARCHAR(100),
        message TEXT,
        status VARCHAR(50) DEFAULT 'Open',
        created_at VARCHAR(50)
      )
    `);

    console.log("✅ All 5 tables created in Aiven MySQL!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error creating tables:", err.message);
    process.exit(1);
  }
}

createTables();