require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const pool = require("./db");

const app = express();
const isProd = process.env.NODE_ENV === "production";

app.set("trust proxy", 1); // Render đứng sau reverse proxy

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: isProd ? [] : null,
      },
    },
  }),
);

// CORS: cùng origin thì không cần. Khai báo thêm bằng CORS_ORIGIN=https://a.com,https://b.com
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      if (
        !isProd &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      )
        return cb(null, true);
      cb(null, false);
    },
  }),
);

app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "../public")));

app.get("/health", async (req, res) => {
  try {
    const r = await pool.query("SELECT NOW() AS now");
    res.json({ status: "ok", dbTime: r.rows[0].now });
  } catch (e) {
    console.error("Health check lỗi:", e.message);
    res
      .status(500)
      .json({ status: "error", message: "Database không phản hồi" });
  }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Quá nhiều lần thử, vui lòng thử lại sau ít phút." },
});

app.use("/api/auth", authLimiter, require("./routes/auth"));
app.use("/api/movies", require("./routes/movies"));
app.use("/api/bookings", require("./routes/bookings"));
app.use("/api/showtimes", require("./routes/showtimes"));

app.use("/api", (req, res) =>
  res.status(404).json({ error: "Không tìm thấy API" }),
);

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ error: "Dữ liệu JSON không hợp lệ" });
  if (err.type === "entity.too.large")
    return res.status(413).json({ error: "Dữ liệu quá lớn" });
  console.error("Lỗi không xử lý:", err);
  res.status(500).json({ error: "Lỗi máy chủ" });
});

if (require.main === module) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    console.error(
      "Thiếu JWT_SECRET (tối thiểu 16 ký tự). Đặt trong .env hoặc biến môi trường.",
    );
    process.exit(1);
  }
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server chạy cổng ${PORT}`));
}

module.exports = app;
