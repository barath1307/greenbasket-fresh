CREATE DATABASE IF NOT EXISTS greenbasket
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE greenbasket;

CREATE TABLE IF NOT EXISTS categories (
  slug VARCHAR(100) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  subtitle VARCHAR(200) DEFAULT '',
  image TEXT,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(100) NOT NULL,
  description TEXT,
  base_price DECIMAL(10, 2) NOT NULL,
  weights JSON NOT NULL,
  image TEXT,
  badge VARCHAR(60) DEFAULT '',
  is_offer TINYINT(1) NOT NULL DEFAULT 0,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 100,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_products_category (category)
);

CREATE TABLE IF NOT EXISTS orders (
  order_id VARCHAR(32) PRIMARY KEY,
  customer_name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(190) DEFAULT '',
  address TEXT NOT NULL,
  slot VARCHAR(120) NOT NULL,
  payment_mode VARCHAR(60) NOT NULL,
  coupon_code VARCHAR(40) DEFAULT '',
  subtotal DECIMAL(10, 2) NOT NULL,
  discount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  delivery_fee DECIMAL(10, 2) NOT NULL DEFAULT 0,
  total DECIMAL(10, 2) NOT NULL,
  delivery_otp CHAR(4) NOT NULL,
  status ENUM('In Progress', 'Delivered', 'Cancelled') NOT NULL DEFAULT 'In Progress',
  arrived_notified TINYINT(1) NOT NULL DEFAULT 0,
  created_at_ms BIGINT NOT NULL,
  deliver_at_ms BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(32) NOT NULL,
  product_id VARCHAR(64) NOT NULL,
  name VARCHAR(150) NOT NULL,
  pack_label VARCHAR(60) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  image TEXT,
  qty INT NOT NULL,
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(order_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inquiries (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  type VARCHAR(80) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('New', 'In Progress', 'Resolved') NOT NULL DEFAULT 'New',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);