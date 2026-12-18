require("dotenv").config();
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: (process.env.DB_HOST || "localhost").trim(),
  port: Number(process.env.DB_PORT) || 3306,
  user: (process.env.DB_USER || "root").trim(),
  password: (process.env.DB_PASSWORD || "").trim(),
  database: (process.env.DB_NAME || "greenbasket").trim(),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ssl:
    process.env.DB_HOST && process.env.DB_HOST !== "localhost"
      ? { rejectUnauthorized: false }
      : undefined,
});

module.exports = pool;