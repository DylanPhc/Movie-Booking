require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");
const bcrypt = require("bcrypt");

const DEMO_EMAIL = "demo@cinecloud.vn";
const DEMO_PASSWORD = "demo1234";

function useSsl() {
  const flag = (process.env.DB_SSL || "").toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV === "production";
}

function readSql(file) {
  const p = path.join(__dirname, "../db", file);
  if (!fs.existsSync(p)) throw new Error(`Không tìm thấy ${p}`);
  return fs.readFileSync(p, "utf8");
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "Thiếu DATABASE_URL. Hãy đặt trong .env hoặc truyền qua biến môi trường.",
    );
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: useSsl() ? { rejectUnauthorized: false } : false,
  });

  try {
    await client.connect();
  } catch (e) {
    throw new Error(
      `Không kết nối được database (${e.message}). ` +
        "Nếu dùng Render từ máy cá nhân, hãy dùng External URL và đặt DB_SSL=true.",
    );
  }

  try {
    await client.query(readSql("schema.sql"));
    console.log("✔ Đã chạy schema.sql");

    if (process.env.SKIP_SEED !== "true") {
      await client.query("BEGIN");
      try {
        await client.query(readSql("seed.sql"));
        await client.query("COMMIT");
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      }
      console.log("✔ Đã chạy seed.sql");
    }

    if (process.env.DEMO_USER !== "false") {
      const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
      const r = await client.query(
        `INSERT INTO users (email, password_hash, full_name, role)
         VALUES ($1, $2, 'Tài khoản Demo', 'user')
         ON CONFLICT (email) DO NOTHING`,
        [DEMO_EMAIL, hash],
      );
      console.log(
        r.rowCount
          ? `✔ Đã tạo tài khoản demo: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`
          : "• Tài khoản demo đã tồn tại",
      );
    }

    const { rows } = await client.query(
      `SELECT (SELECT COUNT(*) FROM movies) AS movies,
              (SELECT COUNT(*) FROM showtimes) AS showtimes,
              (SELECT COUNT(*) FROM theaters) AS theaters`,
    );
    console.log(
      `Xong: ${rows[0].movies} phim, ${rows[0].showtimes} suất chiếu, ${rows[0].theaters} phòng.`,
    );
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error("✘ db:init thất bại:", e.message);
  process.exit(1);
});
