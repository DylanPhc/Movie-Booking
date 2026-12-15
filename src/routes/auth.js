const router = require("express").Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../db");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();
  const password = String(req.body.password || "");
  const full_name = String(req.body.full_name || "").trim();

  if (!email || !password || !full_name) {
    return res
      .status(400)
      .json({ error: "Vui lòng cung cấp đầy đủ email, password và full_name" });
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Email không hợp lệ" });
  }
  // bcrypt chỉ dùng 72 byte đầu của mật khẩu
  if (password.length < 6 || Buffer.byteLength(password) > 72) {
    return res
      .status(400)
      .json({ error: "Mật khẩu phải từ 6 ký tự và không quá 72 byte" });
  }
  if (full_name.length > 100) {
    return res.status(400).json({ error: "Họ tên quá dài (tối đa 100 ký tự)" });
  }

  try {
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
      email,
    ]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "Email đã được sử dụng" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ($1, $2, $3, 'user')
       RETURNING id, email, full_name, role`,
      [email, passwordHash, full_name],
    );
    const user = result.rows[0];

    return res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    // Hai người đăng ký cùng email cùng lúc: UNIQUE(email) chặn người thứ hai
    if (err.code === "23505") {
      return res.status(409).json({ error: "Email đã được sử dụng" });
    }
    console.error("Lỗi register:", err);
    return res.status(500).json({ error: "Lỗi server khi đăng ký" });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();
  const password = String(req.body.password || "");

  if (!email || !password) {
    return res
      .status(400)
      .json({ error: "Vui lòng cung cấp email và password" });
  }

  try {
    const result = await pool.query(
      "SELECT id, email, password_hash, full_name, role FROM users WHERE email = $1",
      [email],
    );

    if (result.rows.length === 0) {
      return res
        .status(401)
        .json({ error: "Email hoặc mật khẩu không chính xác" });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res
        .status(401)
        .json({ error: "Email hoặc mật khẩu không chính xác" });
    }

    return res.status(200).json({
      token: signToken(user),
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Lỗi login:", err);
    return res.status(500).json({ error: "Lỗi server khi đăng nhập" });
  }
});

module.exports = router;
