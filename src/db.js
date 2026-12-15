require("dotenv").config();
const { Pool, types } = require("pg");
types.setTypeParser(1082, (v) => v); // DATE -> 'YYYY-MM-DD'

function useSsl() {
  const flag = (process.env.DB_SSL || "").toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV === "production";
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSsl() ? { rejectUnauthorized: false } : false,
  max: 10,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});

pool.on("error", (err) => console.error("Lỗi pool Postgres:", err.message));

module.exports = pool;
